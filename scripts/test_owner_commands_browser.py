"""Run only against a local synthetic PGlite fixture (never a production account)."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('CATENGLISH_OWNER_TEST_URL', 'http://127.0.0.1:5185').rstrip('/')
assert urlparse(base).hostname in ('127.0.0.1', 'localhost'), 'Local fixture only'
proof = Path(os.environ.get('OWNER_COMMAND_PROOF_DIR', '/tmp/ce-owner-command-proof'))
proof.mkdir(exist_ok=True)
with sync_playwright() as p:
    def launch():
        return p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for width, height in [(1365,900), (390,844)]:
        browser=launch()
        ctx=browser.new_context(viewport={'width':width,'height':height},locale='en-US',reduced_motion='reduce')
        login=ctx.request.post(base+'/api/auth/login',data={'email':'owner@example.invalid','password':'fixture-admin-password-only'})
        assert login.ok
        before=login.json()['progress']
        page=ctx.new_page();errors=[];requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:requests.append((r.method,r.url)))
        page.route('https://**/*',lambda r:r.abort())
        def profile():
            page.goto(base+'/?dashboard=1',wait_until='domcontentloaded')
            if width<768:page.get_by_test_id('mobile-nav-tab-progress').click()
            else:
                page.get_by_test_id('topnav-burger-btn').click()
                page.get_by_test_id('topnav-profile-btn').click()
            page.get_by_test_id('owner-command-center').wait_for(timeout=30000)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        profile()
        page.get_by_test_id('owner-command-center').screenshot(path=str(proof/f'profile-{width}.png'))
        if width==1365:
            page.get_by_test_id('owner-command-rooms').click()
            page.get_by_test_id('mode-detail-view-multiplayer').wait_for(timeout=30000)
            page.get_by_test_id('mode-detail-play-btn').click()
            page.locator('[data-testid=meowhub-cinema-hub], [data-testid=multiplayer-lobby]').wait_for(timeout=30000)
            assert page.get_by_test_id('moderation-panel-open').count()==0  # entering the room launcher/lobby grants no room authority
            profile()
        if width==390:
            page.get_by_test_id('owner-command-shop').click()
            page.get_by_test_id('owner-unified-access').wait_for(timeout=30000)
            assert page.get_by_test_id('cat-outfit-shop-view').count()==1 and page.get_by_test_id('owner-wardrobe').count()==0
            profile()
        page.get_by_test_id('owner-command-studio').click()
        page.get_by_test_id('studio-business-overview').wait_for(timeout=30000)
        page.get_by_test_id('owner-command-center').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.get_by_test_id('owner-command-payments').click()
        page.get_by_test_id('studio-payments').wait_for(timeout=30000)
        assert 'tab=payments' in page.url
        page.route('**/api/admin/studio?**',lambda route:route.fulfill(status=403,json={'authorized':False}))
        page.evaluate('window.dispatchEvent(new Event("focus"))')
        page.get_by_text('This account has no administrator role.',exact=True).wait_for(timeout=30000)
        assert page.get_by_test_id('studio-payments').count()==0
        page.unroute('**/api/admin/studio?**')
        profile()
        requests.clear()
        page.get_by_test_id('owner-command-lessons').click()
        page.get_by_test_id('owner-qa-lessons').wait_for(timeout=30000)
        page.get_by_label('Track').select_option('adults')
        page.get_by_test_id('qa-lesson-level').select_option('B2' if width==1365 else 'A1')
        page.get_by_test_id('qa-lesson-start').click()
        page.get_by_test_id('lesson-player').wait_for(timeout=30000)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.get_by_test_id('qa-lesson-reset').click()
        page.get_by_test_id('lesson-player').wait_for(timeout=30000)
        assert not [url for method,url in requests if method!='GET' and '/api/' in url],requests
        after=ctx.request.get(base+'/api/auth/me').json()['progress']
        assert after['xp']==before['xp'] and after['coins']==before['coins']
        if width==1365:
            page.get_by_role('navigation',name='Owner QA').get_by_role('button',name='Games').click()
            page.get_by_role('button',name='Arcade ✓',exact=True).click()
            page.get_by_test_id('arcade-mode-view').wait_for(timeout=30000)
            page.get_by_role('navigation',name='Owner QA').get_by_role('button',name='Lessons').click()
            page.get_by_test_id('owner-qa-lessons').wait_for(timeout=30000)
            page.get_by_test_id('qa-lesson-start').click()
            page.get_by_test_id('lesson-player').wait_for(timeout=30000)
            assert not [url for method,url in requests if method!='GET' and '/api/' in url],requests
        # Role revoke drops the sandbox itself and all local lesson state.
        page.route('**/api/admin/qa-capability',lambda route:route.fulfill(status=403,json={'authorized':False}))
        page.evaluate('window.dispatchEvent(new Event("focus"))')
        page.get_by_text('Administrator account required.',exact=True).wait_for(timeout=30000)
        assert page.get_by_test_id('lesson-player').count()==0
        page.goto(base+'/?dashboard=1')
        if width<768:page.get_by_test_id('mobile-nav-tab-progress').click()
        else:
            page.get_by_test_id('topnav-burger-btn').click();page.get_by_test_id('topnav-profile-btn').click()
        page.get_by_test_id('profile-view').wait_for(timeout=30000)
        assert page.get_by_test_id('owner-command-center').count()==0
        assert not errors,errors
        print('PASS',width,'owner profile, real Studio/payments, isolated lesson/reset, revoke, zero mutations/errors',flush=True)
        ctx.close();browser.close()
    for ordinary in [True,False]:
        browser=launch();ctx=browser.new_context(viewport={'width':390,'height':844},locale='en-US',reduced_motion='reduce')
        if ordinary:assert ctx.request.post(base+'/api/auth/login',data={'email':'legacy@example.invalid','password':'fixture-password-only'}).ok
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('https://**/*',lambda r:r.abort())
        page.goto(base+'/owner-qa?tab=lessons')
        page.get_by_text('Administrator account required.',exact=True).wait_for(timeout=30000)
        assert page.get_by_test_id('owner-qa-lessons').count()==0
        page.goto(base+'/studio')
        page.get_by_text('This account has no administrator role.' if ordinary else 'Sign in with your administrator account.',exact=True).wait_for(timeout=30000)
        assert page.get_by_test_id('owner-command-center').count()==0
        assert not errors,errors
        print('PASS', 'ordinary' if ordinary else 'guest', 'direct QA and Studio denied',flush=True)
        ctx.close();browser.close()
