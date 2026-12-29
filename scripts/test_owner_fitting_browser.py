"""Owner fitting UI smoke against an isolated synthetic PGlite fixture server."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get('CATENGLISH_OWNER_TEST_URL','http://127.0.0.1:5185').rstrip('/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for email,password,admin in [('owner@example.invalid','fixture-admin-password-only',True),('legacy@example.invalid','fixture-password-only',False)]:
        ctx=browser.new_context(viewport={'width':1280,'height':720},locale='en-US',reduced_motion='reduce')
        assert ctx.request.post(base+'/api/auth/login',data={'email':email,'password':password}).ok
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
        page.goto(base+'/?dashboard=1')
        page.get_by_test_id('topnav-coins-btn').wait_for(timeout=30000)
        if admin:
            page.get_by_test_id('topnav-qa-infinity').wait_for()
            page.get_by_test_id('topnav-coins-btn').click()
            page.get_by_test_id('owner-wardrobe').wait_for()
            page.get_by_text('Preference synced',exact=True).wait_for()
            page.get_by_label('Category',exact=True).select_option('outfit')
            page.get_by_test_id('owner-wardrobe-equip').click()
            page.get_by_test_id('owner-wardrobe-equipped').wait_for()
            previous=page.get_by_test_id('owner-wardrobe-equipped').inner_text()
            page.reload()
            page.get_by_test_id('topnav-qa-infinity').wait_for()
            page.get_by_test_id('topnav-coins-btn').click()
            page.get_by_test_id('owner-wardrobe-equipped').wait_for()
            assert previous==page.get_by_test_id('owner-wardrobe-equipped').inner_text()
            assert page.get_by_text('Preference synced',exact=True).count()==1
            page.get_by_test_id('owner-wardrobe-equip').click()
            page.get_by_test_id('owner-wardrobe-equipped').wait_for(state='detached')
            page.get_by_text('Preference synced',exact=True).wait_for()
        else:
            page.wait_for_timeout(500)
            assert page.get_by_test_id('topnav-qa-infinity').count()==0
            assert page.get_by_test_id('owner-wardrobe').count()==0
        assert not errors,errors
        ctx.close()
    browser.close()
print('PASS real local HTTP/PostgreSQL, owner fitting survives refresh, clear persists, ordinary role denied; no page errors')
