"""Local browser regression for centered landing header and SOL copy.
CATENGLISH_PREVIEW_URL=http://127.0.0.1:5190 python scripts/test_landing_header_browser.py
"""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('CATENGLISH_PREVIEW_URL', 'http://127.0.0.1:5190').rstrip('/')
assert urlparse(base).hostname in ('127.0.0.1', 'localhost'), 'Local fixture only'
proof = Path(os.environ.get('HEADER_PROOF_DIR', '/tmp/ce-header-proof'))
proof.mkdir(exist_ok=True)
address = '2xDKi2QdqGfsGEA76B57F1skKkDjpqT5rAxk8AeWhdRV'

def bounds(locator):
    return locator.bounding_box()

def same_box(a, b):
    assert all(abs(a[k] - b[k]) < 1 for k in ('x', 'y', 'width', 'height')), (a, b)

with sync_playwright() as p:
    for width in (320, 390, 430, 640, 768, 1920):
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
            args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-webgl', '--no-zygote'])
        context = browser.new_context(viewport={'width': width, 'height': 850}, reduced_motion='reduce',
            permissions=['clipboard-read', 'clipboard-write'])
        def route_local(route):
            if not route.request.url.startswith(base + '/'):
                return route.abort()
            if '/api/' in route.request.url:
                return route.fulfill(status=200, content_type='application/json', body='{}')
            return route.continue_()
        context.route('**/*', route_local)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base, wait_until='domcontentloaded')
        print(f'Checking {width}px', flush=True)
        header = page.get_by_test_id('landing-header')
        expect(header).to_be_visible(timeout=30000)
        brand = page.get_by_test_id('landing-brand')
        social = page.get_by_test_id('landing-header-official-links')
        wallet = page.locator('#crypto-support-sol-btn')
        symbol = page.get_by_test_id('landing-sol-symbol')
        expect(social.locator('a')).to_have_count(5)
        page.evaluate('Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 2000))])')
        h, b, s, w, icon = map(bounds, (header, brand, social, wallet, symbol))
        assert abs((b['x'] + b['width']/2) - (h['x'] + h['width']/2)) < 1, (width, h, b)
        if width >= 640:
            assert s['x'] + s['width'] <= b['x'] and b['x'] + b['width'] <= w['x']
        else:
            assert b['y'] + b['height'] <= s['y'] and b['y'] + b['height'] <= w['y']
        assert all(box['x'] >= 0 and box['x'] + box['width'] <= width for box in (b, s, w))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        path = symbol.locator('path').get_attribute('d')
        wallet.click()
        expect(wallet).to_have_attribute('data-copy-status', 'copied')
        assert page.evaluate('navigator.clipboard.readText()') == address
        same_box(w, bounds(wallet)); same_box(icon, bounds(symbol))
        assert symbol.locator('path').get_attribute('d') == path
        wallet.click()
        expect(wallet).to_have_attribute('data-copy-status', 'copied')
        same_box(w, bounds(wallet))
        header.screenshot(path=str(proof/f'header-{width}-copied.png'))
        expect(wallet).to_have_attribute('data-copy-status', 'idle', timeout=8000)
        same_box(w, bounds(wallet)); same_box(icon, bounds(symbol))
        assert symbol.locator('path').get_attribute('d') == path
        assert not errors, errors
        header.screenshot(path=str(proof/f'header-{width}-idle.png'))
        if width == 640:
            # Simulate a denied modern API and a successful legacy clipboard fallback.
            page.evaluate("""() => {
                Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: () => Promise.reject(new Error('denied')) });
                document.execCommand = name => { window.__copied = document.activeElement?.value; return name === 'copy'; };
            }""")
            wallet.click()
            expect(wallet).to_have_attribute('data-copy-status', 'copied')
            assert page.evaluate('window.__copied') == address
            same_box(w, bounds(wallet))
            # If both copying methods fail, never claim it was copied.
            page.evaluate('document.execCommand = () => false')
            wallet.click()
            expect(wallet).to_have_attribute('data-copy-status', 'failed')
            same_box(w, bounds(wallet)); same_box(icon, bounds(symbol))
        print(f'PASS {width}px: centered brand, stable wallet and original SOL symbol; clipboard matches full address', flush=True)
        context.close()
        browser.close()
