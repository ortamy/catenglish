from playwright.sync_api import sync_playwright
from pathlib import Path
import os
from PIL import Image
root=Path(os.environ.get('KIDS_PROOF_DIR','/tmp/ce-kids-proof'));root.mkdir(exist_ok=True)
url=os.environ.get('CATENGLISH_PREVIEW_URL','http://127.0.0.1:5183').rstrip('/')+'/'
def setup(b, w,h):
 page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
 page.route('**/api/**',lambda route:route.fulfill(status=200,content_type='application/json',body='{"authenticated":false,"ok":true}'))
 page.route('https://**/*',lambda route:route.abort())
 return page
def assert_fit(page):
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'horizontal overflow'
def click_next(page):
 page.get_by_role('button',name='Next',exact=True).click()
def qualify(page, track,who,goal,level='A1'):
 page.get_by_test_id('landing-view').wait_for(timeout=30000)
 page.get_by_test_id('landing-hero-cta').click()
 if who=='child' and track!='kids':
  page.get_by_test_id('onboarding-who-child').click();return
 if who=='students':
  page.get_by_test_id('onboarding-who-students').click()
 else:
  page.get_by_test_id('onboarding-track-'+track).click()
 if track=='kids':return
 page.get_by_test_id('onboarding-goal-'+goal).click()
 page.get_by_test_id('onboarding-level-'+level).click()
 page.get_by_test_id('onboarding-confirm-btn').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=setup(b,375,812);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url,wait_until='domcontentloaded')
 qualify(page,'kids','child','school')
 page.get_by_test_id('kids-experience').wait_for(timeout=30000)
 page.wait_for_timeout(1800);assert_fit(page);page.screenshot(path=str(root/'home-mobile.png'))
 page.get_by_role('button',name='Parents',exact=True).click()
 page.locator('#parent-answer').fill('0');page.get_by_role('dialog',name='For grown-ups').get_by_role('button',name='Continue',exact=True).click();assert page.get_by_role('alert').is_visible()
 nums=page.locator('label[for=parent-answer]').inner_text().split();page.locator('#parent-answer').fill(str(int(nums[0])+int(nums[2])));page.get_by_role('dialog',name='For grown-ups').get_by_role('button',name='Continue',exact=True).click()
 page.get_by_role('button',name='Audio: On',exact=True).click()
 page.get_by_role('button',name='Close',exact=True).click()
 page.get_by_role('button',name='Start',exact=True).click()
 page.get_by_test_id('kids-session').wait_for();page.wait_for_timeout(700);assert_fit(page);page.screenshot(path=str(root/'lesson-mobile.png'))
 for expected in ['eat','sleep','jump']:
  assert page.locator('.ce-kids-instruction').inner_text()==expected
  click_next(page)
 page.get_by_role('button',name='sleep',exact=True).click();assert page.get_by_text('Try again',exact=True).is_visible()
 for answer in ['eat','sleep','jump']:
  page.get_by_role('button',name=answer,exact=True).click();assert page.get_by_text('Yes!',exact=True).is_visible()
  if answer=='eat':page.screenshot(path=str(root/'quiz-mobile.png'))
  click_next(page)
 page.get_by_test_id('kids-done').wait_for();page.screenshot(path=str(root/'done-mobile.png'))
 page.reload(wait_until='domcontentloaded');page.get_by_test_id('kids-experience').wait_for();assert page.locator('.ce-kids-stars').inner_text()=='1'
 page.locator('nav').get_by_role('button',name='Games',exact=True).click();page.wait_for_timeout(300);assert_fit(page);page.screenshot(path=str(root/'games-mobile.png'))
 page.get_by_role('button',name='Find the word',exact=True).click()
 for a in ['The cat sits inside a box.','The cat sits on a table.','The cat hides under the sofa.']:
  page.get_by_role('button',name=a,exact=True).click();click_next(page)
 page.get_by_test_id('kids-done').wait_for();click_next(page)
 page.get_by_role('button',name='Build a word',exact=True).click()
 for a in ['i','o','u']:
  page.get_by_role('button',name=a,exact=True).click();click_next(page)
 page.get_by_test_id('kids-done').wait_for();click_next(page)
 page.get_by_role('button',name='Cat’s story',exact=True).click()
 for a in ['The cat eats a fish.','The cat jumps.','The cat sleeps.']:
  page.get_by_role('button',name=a,exact=True).click();click_next(page)
 page.get_by_test_id('kids-done').wait_for()
 page.goto(url+'?shop=1');page.get_by_test_id('kids-experience').wait_for();assert not page.get_by_text('Crypto Store',exact=True).count();assert page.locator('.ce-kids-stars').inner_text()=='1'
 page.goto(url+'?multiplayer=1');page.get_by_test_id('kids-experience').wait_for()
 page.set_viewport_size({'width':390,'height':844});assert_fit(page)
 page.locator('nav').get_by_role('button',name='Adventures',exact=True).click();page.screenshot(path=str(root/'map-mobile.png'),full_page=True);assert page.locator('.ce-kids-map-card').count()==10;assert_fit(page)
 page.set_viewport_size({'width':1440,'height':900});page.locator('nav').get_by_role('button',name='Home',exact=True).click();page.wait_for_timeout(900);assert_fit(page);page.screenshot(path=str(root/'home-desktop.png'))
 page.get_by_role('button',name='Parents',exact=True).click()
 nums=page.locator('label[for=parent-answer]').inner_text().split();page.locator('#parent-answer').fill(str(int(nums[0])+int(nums[2])));page.get_by_role('dialog',name='For grown-ups').get_by_role('button',name='Continue',exact=True).click()
 page.get_by_role('button',name='Grammar lessons',exact=True).click()
 page.get_by_test_id('kids-grammar').wait_for(timeout=20000)
 page.get_by_role('button',name='Who + Action').click()
 page.locator('[data-kids-mode=true]').wait_for(timeout=30000)
 assert page.get_by_test_id('kids-grammar').is_visible();assert page.locator('nav').count()==0
 page.get_by_role('button',name='Back',exact=True).first.click();page.get_by_test_id('kids-experience').wait_for()
 assert not errors,errors
 print('PASS upstream child grammar route inside safe shell',flush=True)
 teen=setup(b,390,844);teen.goto(url+'?shop=1');qualify(teen,'teens','self','speak','A2')
 teen.get_by_test_id('dashboard-view').wait_for(timeout=30000)
 assert teen.get_by_test_id('dashboard-quick-link-games').get_attribute('data-audience-focus')=='cinema';assert_fit(teen)
 adult=setup(b,1440,900);adult.goto(url);qualify(adult,'adults','self','travel','B1')
 adult.get_by_test_id('dashboard-view').wait_for(timeout=30000)
 assert adult.get_by_test_id('dashboard-quick-link-games').get_attribute('data-audience-focus')=='talk';assert 'B1' in adult.get_by_test_id('dashboard-audience').inner_text()
 print('PASS landing-first qualification, child/teen/adult routing and audience shortcut',flush=True)
 print('PASS mobile 375/390, desktop 1440, lesson, wrong-answer retry, persistence, three games, parent gate, child deep links; no uncaught JS errors',flush=True)
 b.close()
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-webgl','--disable-dev-shm-usage'])
 page=setup(b,390,844);page.goto(url);qualify(page,'adults','child','school');page.get_by_test_id('kids-experience').wait_for(timeout=30000)
 fallback=page.locator('.ce-kids-hero-scene img')
 fallback.wait_for(timeout=15000);assert fallback.evaluate('(img)=>img.complete&&img.naturalWidth>0')
 page.get_by_role('button',name='Start',exact=True).click();fallback=page.locator('.ce-kids-scene img');fallback.wait_for(timeout=15000);assert fallback.evaluate('(img)=>img.complete&&img.naturalWidth>0');page.screenshot(path=str(root/'fallback-mobile.png'))
 print('PASS WebGL-disabled scene uses actual pre-rendered 3D frame',flush=True);b.close()
