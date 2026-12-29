"""Two real browser clients against isolated real HTTP/WebSocket/PGlite fixture, not production."""
import os,json,time
from playwright.sync_api import sync_playwright
base=os.environ.get('CATENGLISH_MOD_TEST_URL','http://127.0.0.1:5186').rstrip('/')
room='qa-mod-browser'
hub=os.environ.get('CATENGLISH_MOD_TEST_MODE')=='hub'
def seed(ctx,static):
    data={'track':'adults','onboardingConfirmed':True,'xp':1,'voiceEnabled':False,'soundEnabled':False,'reducedMotion':True,'staticSceneMode':static}
    ctx.add_init_script(f"""if(!localStorage.getItem('catenglish_progress_v2'))localStorage.setItem('catenglish_progress_v2',{json.dumps(json.dumps(data))});""")
def ws_capture(page):
    frames={'sent':[],'received':[],'open':0,'closed':0}
    def parsed(bucket,payload):
        try:frames[bucket].append(json.loads(payload))
        except Exception:pass
    def accept(ws):
        if '/ws/multiplayer' not in ws.url:return
        frames['open']+=1
        ws.on('framesent',lambda payload:parsed('sent',payload))
        ws.on('framereceived',lambda payload:parsed('received',payload))
        ws.on('close',lambda:frames.__setitem__('closed',frames['closed']+1))
    page.on('websocket',accept)
    return frames
def await_frame(page,frames,predicate,timeout=20000):
    until=time.monotonic()+timeout/1000
    while time.monotonic()<until:
        for frame in reversed(frames):
            if predicate(frame):return frame
        page.wait_for_timeout(100)
    raise AssertionError('Missing frame: '+str([f.get('type') for f in frames[-20:]]))
def command(page,action,reason,duration=30):
    panel=page.get_by_test_id('moderation-panel')
    panel.get_by_test_id('moderation-action').select_option(action)
    panel.get_by_test_id('moderation-reason').fill(reason)
    if action in ['jail','mute']:panel.get_by_test_id('moderation-duration').fill(str(duration))
    panel.get_by_test_id('moderation-submit').click(timeout=15000)
    page.get_by_test_id('moderation-receipts').get_by_text(reason,exact=True).wait_for(timeout=15000)
    print(action,'receipt',flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    owner=browser.new_context(viewport={'width':1000,'height':700},locale='en-US',reduced_motion='reduce')
    guest=browser.new_context(viewport={'width':1000,'height':700},locale='en-US',reduced_motion='reduce')
    seed(owner,True);seed(guest,False)
    login=owner.request.post(base+'/api/auth/login',data={'email':'owner@example.invalid','password':'fixture-admin-password-only'})
    assert login.ok
    account=login.json();progress={**account['progress'],'track':'adults','onboardingConfirmed':True,'voiceEnabled':False,'soundEnabled':False,'reducedMotion':True,'staticSceneMode':True}
    assert owner.request.post(base+'/api/auth/sync',headers={'Authorization':'Bearer '+account['token']},data={'progress':progress,'expectedAccount':{'email':account['account']['email'],'playerId':account['account']['playerId']}}).ok
    assert owner.request.put(base+'/api/admin/owner-fitting',headers={'Authorization':'Bearer '+account['token']},data={'descriptor':{'kind':'outfit','id':'owner-architect'}}).ok
    a=owner.new_page();g=guest.new_page();errors=[]
    for page in [a,g]:
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
    af=ws_capture(a);gf=ws_capture(g)
    url=base+('/?multiplayer=1' if hub else '/?room='+room)
    a.goto(url)
    if hub:a.get_by_test_id('meowhub-cinema-chip-quick-join').click(timeout=45000)
    a.get_by_test_id('moderation-panel-open').wait_for(timeout=45000)
    g.goto(url)
    if hub:g.get_by_test_id('meowhub-cinema-chip-quick-join').click(timeout=45000)
    guest_welcome=await_frame(g,gf['received'],lambda f:f.get('type')=='room:welcome',45000)
    guest_id=guest_welcome['selfPlayerId']
    owner_player=lambda p:p.get('isVerifiedAdmin') is True and p.get('equippedOutfits')==['owner-architect']
    if not any(owner_player(p) for p in guest_welcome['players']):
        await_frame(g,gf['received'],lambda f:f.get('type')=='player:updated' and owner_player(f.get('player',{})),20000)
    assert not guest_welcome['players'][next(i for i,p in enumerate(guest_welcome['players']) if p['playerId']==guest_id)].get('isVerifiedAdmin')
    assert not g.get_by_test_id('moderation-panel-open').count()
    for page in [a,g]:
        if page.get_by_role('dialog').count():
            page.keyboard.press('Escape');page.get_by_role('dialog').wait_for(state='detached')
    a.get_by_test_id('moderation-panel-open').click()
    a.get_by_test_id('moderation-target').select_option(guest_id)
    command(a,'warn','Fixture warning')
    g.get_by_test_id('moderation-notice').get_by_text('Fixture warning',exact=True).wait_for()
    command(a,'mute','Fixture mute',25)
    g.get_by_test_id('moderation-muted').wait_for()
    command(a,'unmute','Fixture unmute')
    g.get_by_test_id('moderation-muted').wait_for(state='detached')
    command(a,'jail','Fixture jail',30)
    g.get_by_test_id('moderation-jailed').wait_for()
    jail=await_frame(g,gf['received'],lambda f:f.get('type')=='moderation:state' and f.get('effect')=='jail' and f.get('untilMs') is not None)
    anchor=jail['anchor']
    # Position readback comes from actual CatTownStage renderer; no client claim.
    stage=g.locator('[data-local-jail-anchor]') if hub else g.get_by_test_id('cat-town-stage')
    stage.wait_for()
    expected=','.join(f"{anchor[axis]:.2f}" for axis in ('x','y','z'))
    selector='[data-local-jail-anchor]' if hub else '[data-testid=cat-town-stage]'
    attr='data-local-jail-anchor' if hub else 'data-player-coords'
    g.wait_for_function("([selector,attr,expected])=>document.querySelector(selector)?.getAttribute(attr)===expected",arg=[selector,attr,expected],timeout=20000)
    prior=len([f for f in gf['sent'] if f.get('type')=='player:move'])
    g.keyboard.down('w');g.wait_for_timeout(1500);g.keyboard.press('Space');g.keyboard.up('w')
    assert stage.get_attribute(attr)==expected
    assert len([f for f in gf['sent'] if f.get('type')=='player:move'])==prior
    command(a,'unjail','Fixture release')
    g.get_by_test_id('moderation-jailed').wait_for(state='detached')
    command(a,'jail','Fixture expiry',5)
    g.get_by_test_id('moderation-jailed').wait_for()
    g.get_by_test_id('moderation-jailed').wait_for(state='detached',timeout=12000)
    command(a,'kick','Fixture kick')
    g.get_by_test_id('moderation-notice').get_by_text('Fixture kick',exact=True).wait_for()
    closed=gf['closed'];opened=gf['open']
    g.wait_for_timeout(4500)
    assert gf['closed']>=closed and gf['open']==opened,'kicked guest silently rejoined'
    assert not g.get_by_test_id('moderation-panel-open').count()
    assert owner.request.post(base+'/api/auth/logout',headers={'X-Requested-With':'CatenglishApp'},data={}).ok
    a.get_by_test_id('moderation-panel-open').wait_for(state='detached',timeout=15000)
    assert not errors,errors
    print('PASS two real clients '+('Meowhub' if hub else 'Grand World')+': verified admin/guest + saved role-only Architect, private warning, mute/unmute, jail anchored/no movement, release/expiry/kick/no reconnect, logout revocation; no uncaught page errors',flush=True)
    owner.close();guest.close();browser.close()
