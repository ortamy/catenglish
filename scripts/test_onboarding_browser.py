"""Onboarding browser acceptance. Only launch against the local isolated fixture.
CATENGLISH_PREVIEW_URL=http://127.0.0.1:5189 CHROMIUM_PATH=/usr/bin/chromium python scripts/test_onboarding_browser.py
"""
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os
from pathlib import Path

base=os.environ.get('CATENGLISH_PREVIEW_URL','http://127.0.0.1:5189').rstrip('/')
assert urlparse(base).hostname in ('127.0.0.1','localhost'), 'Local isolated fixture only'
proof=Path(os.environ.get('ONBOARDING_PROOF_DIR','/tmp/ce-onboarding-proof'))
proof.mkdir(exist_ok=True)
errors=[]

def open_page(browser,width=390,height=844,locale='en-US',path=''):
    context=browser.new_context(viewport={'width':width,'height':height},locale=locale,reduced_motion='reduce')
    context.route('https://**/*',lambda route:route.abort())
    page=context.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/'+path,wait_until='domcontentloaded')
    return context,page

def fit(page):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'horizontal overflow'
def start(page,via='landing-hero-cta'):
    page.get_by_test_id('landing-view').wait_for(timeout=30000)
    page.get_by_test_id(via).click()
    page.get_by_test_id('onboarding-preview').wait_for(timeout=20000)
    fit(page)
def choose(page,track='adults',goal='travel',level='A1'):
    page.get_by_test_id('onboarding-track-'+track).click()
    page.get_by_test_id('onboarding-goal-'+goal).click()
    page.get_by_test_id('onboarding-level-'+level).click()
    page.get_by_test_id('onboarding-confirm-btn').click()
def check_dashboard(page,level,focus=None):
    page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
    rec=page.get_by_test_id('dashboard-recommended-lesson')
    assert rec.get_attribute('data-level')==level
    assert rec.get_attribute('data-lesson-id')
    assert level in page.get_by_test_id('dashboard-audience').inner_text()
    if focus: assert page.get_by_test_id('dashboard-quick-link-games').get_attribute('data-audience-focus')==focus
    assert page.get_by_test_id('dashboard-primary-cta').is_visible()
    fit(page)

with sync_playwright() as p:
  def launch_browser():
    # A headless software WebGL renderer can retain memory across closed
    # contexts. Every independent scenario gets a fresh browser process.
    return p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),
      headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  browser=launch_browser()
  for i,level in enumerate(['A1','A2','B1','B2','C1','C2']):
    c,page=open_page(browser,375 if i%2==0 else 1365,812 if i%2==0 else 900,path='?utm_source=youtube')
    start(page)
    if i==0:
      page.get_by_test_id('onboarding-preview-on').click()
      assert 'inside' in page.get_by_test_id('onboarding-preview').inner_text()
      page.get_by_test_id('onboarding-preview-in').click()
      assert 'Yes!' in page.get_by_test_id('onboarding-preview').inner_text()
      page.get_by_test_id('onboarding-preview').locator('canvas').wait_for(timeout=20000)
      page.wait_for_timeout(300)
      page.screenshot(path=str(proof/'live-preview-mobile.png'))
    track='teens' if i%2==0 else 'adults'
    goal='speak' if track=='teens' else 'travel'
    choose(page,track,goal,level)
    check_dashboard(page,level,'cinema' if track=='teens' else 'talk')
    if level in ['A1','C2']:
      page.get_by_test_id('dashboard-primary-cta').click()
      page.get_by_test_id('lesson-player').wait_for(timeout=30000)
      fit(page)
      page.screenshot(path=str(proof/('lesson-'+level+'.png')))
    page.reload(wait_until='domcontentloaded')
    check_dashboard(page,level)
    print('PASS explicit',track,level,'actual recommendation and returning guest',flush=True)
    c.close();browser.close();browser=launch_browser()
  # Protected kids on incoming adult deep link. Complete actual first lesson then return.
  c,page=open_page(browser,path='?multiplayer=1')
  start(page)
  page.get_by_test_id('onboarding-track-kids').click()
  page.get_by_test_id('kids-experience').wait_for(timeout=30000)
  assert not page.locator('[data-active-tab="multiplayer"]').count()
  page.get_by_role('button',name='Start',exact=True).click()
  page.get_by_test_id('kids-session').wait_for(timeout=30000)
  assert page.locator('.ce-kids-instruction').inner_text()=='eat'
  fit(page)
  page.screenshot(path=str(proof/'kids-first-scene.png'))
  c.close();browser.close();browser=launch_browser()
  c,page=open_page(browser,path='?shop=1')
  start(page)
  page.get_by_test_id('onboarding-who-child').click()
  page.get_by_test_id('kids-experience').wait_for(timeout=30000)
  assert not page.get_by_text('Crypto Store',exact=True).count()
  page.get_by_role('button',name='Parents',exact=True).click()
  nums=page.locator('label[for=parent-answer]').inner_text().split()
  page.locator('#parent-answer').fill(str(int(nums[0])+int(nums[2])))
  page.get_by_role('dialog',name='For grown-ups').get_by_role('button',name='Continue',exact=True).click()
  page.get_by_role('button',name='Full course',exact=True).click()
  page.get_by_test_id('dashboard-onboarding-card').wait_for(timeout=30000)
  page.get_by_test_id('onboarding-close-btn').click()
  page.get_by_test_id('kids-experience').wait_for()
  assert not page.locator('[data-active-tab="shop"]').count()
  c.close();browser.close();browser=launch_browser()
  print('PASS kids and parent safe route, real first scene, parent-gated path revisit',flush=True)
  # Teacher and optional path. Close/reopen should retain current draft, not force re-answer.
  c,page=open_page(browser,390,844)
  start(page)
  page.get_by_test_id('onboarding-who-students').click()
  page.get_by_test_id('onboarding-goal-skip').click()
  page.get_by_test_id('onboarding-level-unsure').click()
  page.get_by_test_id('onboarding-close-btn').click()
  page.get_by_test_id('landing-hero-cta').click()
  assert page.get_by_test_id('onboarding-level-unsure').get_attribute('aria-pressed')=='true'
  page.get_by_test_id('onboarding-confirm-btn').click()
  check_dashboard(page,'A1','dictionary')
  assert 'Teaching path' in page.get_by_test_id('dashboard-audience').inner_text()
  page.get_by_test_id('dashboard-reopen-onboarding').click()
  page.get_by_test_id('onboarding-track-adults').click()
  page.get_by_test_id('onboarding-dismiss-btn').click()
  check_dashboard(page,'A1')
  c.close();browser.close();browser=launch_browser()
  print('PASS teacher, optional goal, unsure, draft reopen, skip and track change',flush=True)
  # Fresh learning deep link and explicit game-card intent.
  c,page=open_page(browser,path='?cinema=1&utm_source=youtube')
  start(page);choose(page,'adults','speak','A2')
  page.locator('[data-active-tab="cinema"]').wait_for(timeout=30000)
  c.close();browser.close();browser=launch_browser()
  c,page=open_page(browser,1365,900)
  start(page,'landing-game-card-detective');choose(page,'adults','school','B1')
  page.locator('[data-active-tab="detective"]').wait_for(timeout=30000)
  c.close();browser.close();browser=launch_browser()
  c,page=open_page(browser,path='?shop=1')
  start(page);choose(page,'teens','school','A1');check_dashboard(page,'A1')
  c.close();browser.close();browser=launch_browser()
  print('PASS external learning deep link, explicit landing card, no auto checkout',flush=True)
  # Real fixture account: sign in with a synthetic account through the normal API.
  # Test uses the local PGlite test fixture only; never a production account.
  if os.environ.get('CATENGLISH_ONBOARDING_SQL_FIXTURE')=='1':
    c=browser.new_context(viewport={'width':1365,'height':900},reduced_motion='reduce')
    c.route('https://**/*',lambda route:route.abort())
    response=c.request.post(base+'/api/auth/login',data={'email':'legacy@example.invalid','password':'fixture-password-only'})
    assert response.status==200
    before=response.json()['progress']
    page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/',wait_until='domcontentloaded')
    page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
    page.get_by_test_id('dashboard-reopen-onboarding').click()
    choose(page,'adults','travel','C1')
    # Mature account may prioritize an existing review; verify actual preference + cloud progress.
    assert 'C1' in page.get_by_test_id('dashboard-audience').inner_text()
    page.wait_for_timeout(3500)
    after=c.request.get(base+'/api/auth/me').json()['progress']
    assert after['preferredCefrLevel']=='C1'
    assert after['xp']==before['xp']
    page.reload(wait_until='domcontentloaded');page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
    assert 'C1' in page.get_by_test_id('dashboard-audience').inner_text()
    c.close();browser.close();browser=launch_browser()
    print('PASS authenticated returning account with real isolated SQL save and preserved XP',flush=True)
  # Actual EN/RU/ES first-lesson UI: no raw physics/schema jargon in the default view.
  import re
  forbidden=re.compile(r'Actor Anchor|Action Vector|Domino Chain|Object Packaging|Launch Vector|\[to →\]',re.I)
  copy_checks=[
    ('en','teens',375,'Watch the cat and build a simple English sentence.','Eats fish','Who does what?'),
    ('ru','teens',390,'Посмотри, что делает кот, и собери английское предложение.','Ест рыбу','Кто что делает?'),
    ('es','adults',1365,'Mira qué hace el gato y construye una frase en inglés.','Come pescado','¿Quién hace qué?'),
  ]
  for language,track,width,subtitle,label,rule in copy_checks:
    c,page=open_page(browser,width,844 if width<400 else 900)
    start(page)
    page.get_by_test_id('onboarding-language').select_option(language)
    choose(page,track,'school','A1')
    check_dashboard(page,'A1')
    assert subtitle in page.get_by_test_id('dashboard-recommended-lesson').inner_text()
    page.get_by_test_id('dashboard-primary-cta').click()
    lesson=page.get_by_test_id('lesson-player');lesson.wait_for(timeout=30000)
    assert label in lesson.inner_text()
    assert 'The cat eats fish.' in lesson.inner_text()
    assert not forbidden.search(lesson.inner_text()), lesson.inner_text()
    page.screenshot(path=str(proof/('first-copy-'+language+'.png')))
    page.get_by_test_id('lesson-explore-continue-btn').click()
    assert rule in lesson.inner_text()
    assert not forbidden.search(lesson.inner_text()),lesson.inner_text()
    fit(page);c.close();browser.close();browser=launch_browser()
    print('PASS plain first lesson and localized dashboard',language,track,flush=True)
  c,page=open_page(browser,375,812)
  start(page);page.get_by_test_id('onboarding-language').select_option('es')
  page.get_by_test_id('onboarding-track-kids').click()
  page.get_by_test_id('kids-experience').wait_for(timeout=30000)
  assert '¡Hola, explorador!' in page.get_by_test_id('kids-experience').inner_text()
  page.get_by_role('button',name='Empezar',exact=True).click()
  page.get_by_test_id('kids-session').wait_for(timeout=30000)
  assert page.locator('.ce-kids-instruction').inner_text()=='eat'
  fit(page);c.close()
  print('PASS localized protected child first visual scene',flush=True)
  assert not errors,errors
  browser.close()
print('PASS no uncaught browser errors',flush=True)
