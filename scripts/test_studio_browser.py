"""Studio smoke against production entry server backed only by synthetic PGlite fixtures."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root=Path(os.environ.get('STUDIO_PROOF_DIR','/tmp/catenglish-studio-proof'));root.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CATENGLISH_STUDIO_TEST_URL','http://127.0.0.1:5184').rstrip('/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-webgl'])
 page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('https://**/*',lambda route:route.abort())
 page.goto(base+'/studio');page.get_by_label('Email').fill('owner@example.invalid');page.get_by_label('Password').fill('fixture-admin-password-only');page.get_by_role('button',name='Sign in',exact=True).click()
 page.get_by_test_id('studio-business-overview').wait_for(timeout=30000)
 assert '149' in page.get_by_test_id('studio-business-overview').inner_text()
 assert page.get_by_text('Browser sessions',exact=True).count()>0
 page.screenshot(path=str(root/'overview-desktop.png'),full_page=True)
 # Product target hypotheses must never be mistaken for measured cohorts.
 page.get_by_role('navigation',name='Studio').get_by_role('button',name='Product',exact=True).click()
 product=page.get_by_test_id('studio-product');product.wait_for()
 for metric,target in [('activation',40),('returnD1',25),('returnD7',10)]:
  cell=page.get_by_test_id('studio-learning-'+metric)
  assert f'Target: ≥{target}%' in cell.inner_text()
  assert cell.get_by_label('Actual unavailable').inner_text()=='—'
 assert 'Actual percentages unavailable' in product.inner_text()
 assert 'Private Child' not in product.inner_text()
 page.screenshot(path=str(root/'product-desktop.png'),full_page=True)
 page.get_by_role('navigation',name='Studio').get_by_role('button',name='Payments',exact=True).click();page.get_by_test_id('studio-payments').wait_for();assert page.get_by_text('Confirmed',exact=True).count()>0;assert page.get_by_text('Mini',exact=True).is_visible()
 page.screenshot(path=str(root/'payments-desktop.png'),full_page=True)
 page.get_by_role('navigation',name='Studio').get_by_role('button',name='Analytics',exact=True).click();page.get_by_test_id('studio-audience').wait_for()
 page.get_by_role('navigation',name='Studio').get_by_role('button',name='Users',exact=True).click();assert page.get_by_text('Test Owner',exact=False).count()>0
 page.set_viewport_size({'width':390,'height':844});page.get_by_role('navigation',name='Studio').get_by_role('button',name='Overview',exact=True).click();page.get_by_test_id('studio-business-overview').wait_for()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.screenshot(path=str(root/'overview-mobile.png'),full_page=True)
 page.get_by_role('navigation',name='Studio').get_by_role('button',name='Product',exact=True).click();page.get_by_test_id('studio-product').wait_for()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.screenshot(path=str(root/'product-mobile.png'),full_page=True)
 page.get_by_role('button',name='Exit',exact=True).click();page.get_by_label('Email').wait_for()
 page.get_by_label('Email').fill('legacy@example.invalid');page.get_by_label('Password').fill('fixture-password-only');page.get_by_role('button',name='Sign in',exact=True).click();page.get_by_text('This account has no administrator role.',exact=True).wait_for()
 assert not errors,errors
 print('PASS owner login, database-confirmed synthetic payment, product hypotheses, audience/users, mobile width, logout/ordinary-user denial; no uncaught JS errors',flush=True)
 b.close()
