"""Real browser admin + authenticated ordinary player; isolated fixture only."""
import os,json,time,signal
from playwright.sync_api import sync_playwright
base=os.environ.get('CATENGLISH_MOD_TEST_URL','http://127.0.0.1:5187').rstrip('/')
hub=os.environ.get('CATENGLISH_MOD_TEST_MODE')=='hub'
url=base+('/?multiplayer=1' if hub else '/?room=qa-ban-browser')
def seed(ctx):
    data={'track':'adults','onboardingConfirmed':True,'xp':1,'voiceEnabled':False,'soundEnabled':False,'reducedMotion':True,'staticSceneMode':True}
    ctx.add_init_script(f"""if(!localStorage.getItem('catenglish_progress_v2'))localStorage.setItem('catenglish_progress_v2',{json.dumps(json.dumps(data))});""")
def auth(ctx,owner):
    login=ctx.request.post(base+'/api/auth/login',data={'email':'owner@example.invalid' if owner else 'legacy@example.invalid','password':'fixture-admin-password-only' if owner else 'fixture-password-only'})
    assert login.ok
    a=login.json()
    progress={**a['progress'],'track':'adults','onboardingConfirmed':True,'voiceEnabled':False,'soundEnabled':False,'reducedMotion':True,'staticSceneMode':True}
    assert ctx.request.post(base+'/api/auth/sync',headers={'Authorization':'Bearer '+a['token']},data={'progress':progress,'expectedAccount':{'email':a['account']['email'],'playerId':a['account']['playerId']}}).ok
    return a
def capture(page):
    frames={'received':[],'open':0}
    def accept(ws):
        if '/ws/multiplayer' not in ws.url:return
        frames['open']+=1
        def recv(payload):
            try:frames['received'].append(json.loads(payload))
            except Exception:pass
        ws.on('framereceived',recv)
    page.on('websocket',accept)
    return frames
def frame(page,events,predicate):
    deadline=time.monotonic()+45
    while time.monotonic()<deadline:
        for event in reversed(events):
            if predicate(event):return event
        page.wait_for_timeout(100)
    raise AssertionError('missing event: '+str([f.get('type') for f in events[-20:]]))
def join(page):
    page.goto(url)
    if hub:page.get_by_test_id('meowhub-cinema-chip-quick-join').click(timeout=45000)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    owner=browser.new_context(viewport={'width':1280,'height':800},locale='en-US',reduced_motion='reduce')
    user=browser.new_context(viewport={'width':1280,'height':800},locale='en-US',reduced_motion='reduce')
    seed(owner);seed(user);auth(owner,True);ordinary=auth(user,False)
    a=owner.new_page();g=user.new_page();errors=[]
    for page in [a,g]:
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
    af=capture(a);gf=capture(g)
    join(a);a.get_by_test_id('moderation-panel-open').wait_for(timeout=45000)
    join(g);welcome=frame(g,gf['received'],lambda f:f.get('type')=='room:welcome')
    target=welcome['selfPlayerId']
    assert next(p for p in welcome['players'] if p['playerId']==target)['isAccountLinked']
    assert not g.get_by_test_id('moderation-panel-open').count()
    for page in [a,g]:
        if page.get_by_role('dialog').count():page.keyboard.press('Escape');page.get_by_role('dialog').wait_for(state='detached')
    a.get_by_test_id('moderation-panel-open').click()
    a.get_by_test_id('account-ban-expand').click()
    a.get_by_test_id('account-ban-target').select_option(target)
    a.get_by_test_id('account-ban-duration').select_option('permanent')
    a.get_by_test_id('account-ban-reason').fill('Synthetic ban browser test')
    assert not a.get_by_test_id('account-ban-submit').is_enabled()
    a.get_by_test_id('account-ban-confirm').check()
    a.get_by_test_id('account-ban-submit').click()
    g.get_by_test_id('account-ban-notice').get_by_text('Synthetic ban browser test',exact=True).wait_for(timeout=20000)
    a.get_by_test_id('account-ban-list').get_by_text('Synthetic ban browser test',exact=True).wait_for(timeout=20000)
    opened=gf['open'];g.wait_for_timeout(4500);assert gf['open']==opened
    # A fresh login and fresh room join must still be denied, while /me works.
    ordinary=auth(user,False);gf['received'].clear();join(g)
    assert frame(g,gf['received'],lambda f:f.get('type')=='ban:notice')['untilMs'] is None
    assert not any(f.get('type')=='room:welcome' for f in gf['received'])
    assert user.request.get(base+'/api/auth/me',headers={'Authorization':'Bearer '+ordinary['token']}).ok
    a.get_by_test_id('account-ban-list').get_by_role('radio').check()
    a.get_by_test_id('account-ban-reason').fill('Synthetic browser release')
    a.get_by_test_id('account-ban-revoke').click()
    a.get_by_test_id('account-ban-list').get_by_role('radio').wait_for(state='detached',timeout=20000)
    gf['received'].clear();join(g)
    assert frame(g,gf['received'],lambda f:f.get('type')=='room:welcome')['selfPlayerId']
    # A fresh DB-role revocation while the administrator cookie is still
    # valid is tested against the explicitly enabled synthetic fixture process.
    # The normal app has no test-only endpoint, socket command, or role bypass.
    fixture_pid=os.environ.get('CATENGLISH_TEST_FIXTURE_PID')
    if fixture_pid:
        assert base.startswith('http://127.0.0.1:'), 'local fixture only'
        os.kill(int(fixture_pid),signal.SIGUSR2)
        a.get_by_test_id('moderation-panel-open').wait_for(state='detached',timeout=20000)
        assert owner.request.get(base+'/api/auth/me').ok
        assert owner.request.get(base+'/api/admin/studio').status==403
    else:
        assert owner.request.post(base+'/api/auth/logout',headers={'X-Requested-With':'CatenglishApp'},data={}).ok
        a.get_by_test_id('moderation-panel-open').wait_for(state='detached',timeout=15000)
    assert not a.get_by_test_id('account-ban-controls').count()
    assert not errors,errors
    print('PASS real browser '+('Meowhub' if hub else 'Grand World')+': explicit permanent confirm; private notice; no reconnect; fresh signed-in login blocked; learning /me intact; unban; new room welcome; owner authority revocation clears controls; no page errors',flush=True)
    owner.close();user.close();browser.close()
