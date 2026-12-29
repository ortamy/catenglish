"""Real video playback smoke for the Meowland launcher (no backend/network)."""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = os.environ.get('CATENGLISH_PREVIEW_URL', '').rstrip('/')
server = None
if not base:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass
    server = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 0), functools.partial(Quiet, directory=root / 'dist')
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
proof = Path(os.environ.get('GAME_TEASER_PROOF_DIR', '/tmp/ce-game-teaser-proof'))
proof.mkdir(parents=True, exist_ok=True)

def launch(p):
    return p.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH'),
        headless=True,
        args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-webgl', '--mute-audio'],
    )

def open_launcher(browser, width, height, reduced='no-preference', autoplay_blocked=False):
    ctx = browser.new_context(viewport={'width':width,'height':height}, device_scale_factor=1,
                              locale='en-US', reduced_motion=reduced)
    if autoplay_blocked:
        ctx.add_init_script("""(() => {
          window.__previewAllowPlay=false;
          const native=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
            return this.dataset.testid==='game-teaser-video'&&!window.__previewAllowPlay
              ? Promise.reject(new DOMException('autoplay blocked','NotAllowedError'))
              : native.call(this);
          };
        })()""")
    page = ctx.new_page()
    page.route('**/api/**', lambda r: r.fulfill(status=200,content_type='application/json',body='{"authenticated":false,"ok":true}'))
    page.route('https://**/*', lambda r: r.abort())
    errors = []
    media_requests=[]
    page.on('request',lambda request: media_requests.append(request.url) if '/assets/game-teasers/' in request.url and request.url.endswith(('.webm','.mp4')) else None)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base+'/', wait_until='domcontentloaded')
    page.get_by_test_id('landing-hero-cta').click(timeout=30000)
    page.get_by_test_id('onboarding-track-adults').click()
    page.get_by_test_id('onboarding-who-self').click()
    page.get_by_test_id('onboarding-goal-travel').click()
    page.get_by_test_id('onboarding-level-A1').click()
    page.get_by_test_id('onboarding-confirm-btn').click()
    page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
    if width < 768:
        page.get_by_test_id('mobile-nav-tab-games').click()
    else:
        page.get_by_test_id('topnav-burger-btn').click()
        page.get_by_test_id('nav-tab-games').click()
    page.get_by_test_id('games-open-town').click(timeout=30000)
    carousel = page.get_by_test_id('game-teaser-carousel')
    carousel.wait_for(timeout=30000)
    carousel.scroll_into_view_if_needed()
    assert page.get_by_test_id('town-grand-world-progress').is_visible()
    assert page.get_by_test_id('town-enter-grand-world').is_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    return ctx, page, carousel, errors, media_requests

def expect_playing(page):
    page.wait_for_function("""() => {
      const v=document.querySelector('[data-testid=game-teaser-video]');
      return v&&!v.paused&&v.currentTime>0.08&&v.videoWidth===400&&v.muted;
    }""", timeout=12000)

def expect_paused(page):
    page.wait_for_function("""() => {
      const v=document.querySelector('[data-testid=game-teaser-video]');
      return v&&!v.paused ? false : true;
    }""", timeout=8000)

with sync_playwright() as p:
    for w,h in [(1440,900),(390,844)]:
        browser=launch(p)
        ctx,page,carousel,errors,media_requests=open_launcher(browser,w,h)
        expect_playing(page)
        first=carousel.get_attribute('data-active-clip')
        page.wait_for_function("(id)=>document.querySelector('[data-testid=game-teaser-carousel]').dataset.activeClip!==id", arg=first, timeout=9000)
        expect_playing(page)
        page.get_by_test_id('town-grand-world-hero').screenshot(path=str(proof/f'launcher-{w}.png'))
        page.get_by_test_id('game-teaser-toggle').click()
        expect_paused(page)
        prev=carousel.get_attribute('data-active-clip')
        page.get_by_test_id('game-teaser-next').click()
        assert carousel.get_attribute('data-active-clip') != prev
        expect_paused(page)
        page.get_by_test_id('game-teaser-prev').click()
        assert carousel.get_attribute('data-active-clip') == prev
        page.get_by_test_id('game-teaser-toggle').click()
        expect_playing(page)
        # Document visibility lifecycle is exercised without navigating away.
        page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
        expect_paused(page)
        page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
        expect_playing(page)
        page.get_by_test_id('town-open-neighborhoods-btn').click()
        page.get_by_test_id('town-location-grid').wait_for()
        page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
        expect_paused(page)
        carousel.scroll_into_view_if_needed()
        expect_playing(page)
        assert not errors,errors
        print(f'PASS {w}px: real video decoding, clip-end carousel, manual pause/next/previous, hidden/offscreen pause + resume, no errors', flush=True)
        ctx.close();browser.close()

    browser=launch(p)
    ctx,page,carousel,errors,media_requests=open_launcher(browser,390,844,reduced='reduce')
    assert carousel.get_attribute('data-preview-static')=='true'
    assert page.get_by_test_id('game-teaser-video').count()==0
    assert page.get_by_test_id('game-teaser-toggle').count()==0
    page.get_by_test_id('game-teaser-next').click()
    assert carousel.get_attribute('data-active-clip')=='sail'
    page.wait_for_function("document.querySelector('[data-testid=game-teaser-carousel] img')?.naturalWidth>0")
    assert page.get_by_test_id('game-teaser-video').count()==0
    assert not media_requests,media_requests
    assert not errors,errors
    print('PASS reduced motion: no video element or requests; real poster and manual next', flush=True)
    ctx.close();browser.close()

    browser=launch(p)
    ctx,page,carousel,errors,media_requests=open_launcher(browser,390,844,autoplay_blocked=True)
    page.wait_for_function("document.querySelector('[data-testid=game-teaser-carousel]').dataset.previewBlocked==='true'")
    expect_paused(page)
    page.wait_for_function("document.querySelector('[data-testid=game-teaser-carousel] img')?.naturalWidth>0")
    page.evaluate('window.__previewAllowPlay=true')
    page.get_by_test_id('game-teaser-toggle').click()
    expect_playing(page)
    assert not errors,errors
    print('PASS autoplay refusal: poster remains, manual Play recovers', flush=True)
    ctx.close();browser.close()
if server: server.shutdown()
