"""Regression test for Meowland's voyage chart. Run against local static preview only.
CATENGLISH_PREVIEW_URL=http://127.0.0.1:4873 CHROMIUM_PATH=/usr/bin/chromium python scripts/test_archipelago_layout_browser.py
"""
from pathlib import Path
from urllib.parse import urlparse
import os
from playwright.sync_api import sync_playwright

base = os.environ.get('CATENGLISH_PREVIEW_URL', 'http://127.0.0.1:4873').rstrip('/')
assert urlparse(base).hostname in ('127.0.0.1', 'localhost'), 'Local isolated fixture only'
proof = Path(os.environ.get('ARCHIPELAGO_PROOF_DIR', '/tmp/ce-archipelago-proof'))
proof.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    for width, height in [(1080, 760), (390, 844)]:
        browser = p.chromium.launch(
            executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
            headless=True, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
                                 '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        context = browser.new_context(
            viewport={'width': width, 'height': height}, locale='en-US',
            reduced_motion='reduce', is_mobile=width < 500, has_touch=width < 500)
        # Local frontend only: no credentials, production API calls or outside analytics.
        context.route('**/*', lambda route:
            route.fulfill(status=200, content_type='application/json', body='{}')
            if route.request.url.startswith(base + '/api/') else
            route.continue_() if route.request.url.startswith((base + '/', 'data:', 'blob:'))
            else route.abort())
        page = context.new_page()
        page.set_default_timeout(40000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        click = lambda locator: locator.tap() if width < 500 else locator.click()
        page.goto(base+'/', wait_until='domcontentloaded')
        page.get_by_test_id('landing-view').wait_for(timeout=60000)
        click(page.get_by_test_id('landing-hero-cta'))
        page.get_by_test_id('dashboard-onboarding-card').wait_for(timeout=30000)
        for name in ['onboarding-track-adults', 'onboarding-goal-travel',
                     'onboarding-level-A1', 'onboarding-confirm-btn']:
            click(page.get_by_test_id(name))
        page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
        # Enable the real in-product reduced-motion setting to keep software-rendered
        # browser runs deterministic. No direct progress/storage mutations.
        click(page.get_by_test_id('topnav-burger-btn'))
        click(page.get_by_test_id('topnav-settings-btn'))
        click(page.get_by_test_id('settings-tab-audio-3d'))
        reduced = page.get_by_test_id('settings-reduced-motion-toggle')
        if reduced.get_attribute('aria-pressed') != 'true':
            click(reduced)
        assert reduced.get_attribute('aria-pressed') == 'true'
        click(page.get_by_test_id('settings-modal-close-btn'))
        click(page.get_by_text('Meowland', exact=True).last)
        page.get_by_test_id('town-enter-grand-world').wait_for(timeout=30000)
        launcher_label = page.get_by_test_id('town-grand-world-hero').inner_text()
        click(page.get_by_test_id('town-enter-grand-world'))
        page.locator('[data-testid="cat-town-stage"] canvas').wait_for(timeout=60000)
        click(page.get_by_test_id('town-voyage-toggle'))
        modal = page.get_by_test_id('archipelago-voyage-modal')
        modal.wait_for(timeout=30000)
        island_count = modal.locator('[data-testid^="archipelago-sail-"]').count()
        assert f'{island_count} Islands' in launcher_label, (island_count, launcher_label)
        assert 'Mainland · Lighthouse Port departures' in modal.inner_text()
        def fit():
            measurements = modal.evaluate("""root => Array.from(root.querySelectorAll('div'))
              .filter(el => el.classList.contains('overflow-y-auto') || el.classList.contains('max-w-4xl'))
              .map(el => ({width:el.clientWidth, scroll:el.scrollWidth, x:el.scrollLeft}))""")
            assert measurements, 'No scroll body found'
            assert all(m['scroll'] <= m['width']+1 and m['x'] == 0 for m in measurements), measurements
            return measurements
        print(width, 'opening', fit(), flush=True)
        page.screenshot(path=str(proof/f'chart-{width}.png'), timeout=45000)
        click(page.get_by_test_id('archipelago-option-0'))
        page.get_by_test_id('archipelago-challenge-feedback').wait_for(timeout=30000)
        assert '+18 XP' in modal.inner_text(), 'Correct-answer feedback missing'
        print(width, 'after selecting answer', fit(), flush=True)
        page.screenshot(path=str(proof/f'quiz-{width}.png'), timeout=45000)
        click(page.get_by_test_id('archipelago-modal-close-btn'))
        # Repeated voyages in one mounted game were broken by resetting request
        # nonce to 1 after completion. Confirm actual destination and return.
        for island_id, island_name in [('lantern-cove', 'Lantern Cove'), ('oasis-dunes', 'Sun-Dune Oasis')]:
            click(page.get_by_test_id('town-voyage-toggle'))
            click(page.get_by_test_id('archipelago-sail-'+island_id))
            back = page.get_by_test_id('town-return-by-boat-btn-fs')
            back.wait_for(timeout=90000)
            assert island_name in page.locator('body').inner_text(), 'No arrival: '+island_name
            prompt = page.get_by_test_id('town-boat-prompt')
            prompt.wait_for(timeout=30000)
            dock = page.get_by_test_id('town-bottom-dock')
            pbox, dbox = prompt.bounding_box(), dock.bounding_box()
            assert pbox and dbox and pbox['y'] + pbox['height'] <= dbox['y'], (pbox, dbox)
            assert prompt.evaluate("""e => {const r=e.getBoundingClientRect();
               return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}"""), 'Board button is covered'
            page.screenshot(path=str(proof/f'{island_id}-{width}.png'), timeout=45000)
            click(back)
            page.get_by_test_id('town-sail-to-island-btn-fs').wait_for(timeout=90000)
            print(width, 'returned from', island_name, flush=True)
        click(page.get_by_test_id('town-exit-fullscreen-btn'))
        page.get_by_test_id('town-enter-grand-world').wait_for(timeout=60000)
        click(page.get_by_test_id('town-enter-grand-world'))
        page.locator('[data-testid="cat-town-stage"] canvas').wait_for(timeout=60000)
        page.get_by_test_id('town-sail-to-island-btn-fs').wait_for(timeout=30000)
        page.screenshot(path=str(proof/f'reentry-{width}.png'), timeout=45000)
        print(width, 'exit and reentry passed', flush=True)
        assert not errors, errors
        context.close()
        browser.close()
