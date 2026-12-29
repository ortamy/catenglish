"""Local-only real guest Compass Atoll voyage and ferry visual proof.
Run against Vite/static preview: CE_URL=http://127.0.0.1:4874 CE_PROOF=/tmp/ce-storybook-proof CHROMIUM_PATH=/usr/bin/chromium python scripts/test_storybook_browser.py
The draw-call samples instrument the browser WebGL API (not renderer.info),
include software renderer identification and are not a hardware FPS claim.
"""
from pathlib import Path
from urllib.parse import urlparse
import os, json, time
from playwright.sync_api import sync_playwright
base=os.environ['CE_URL']
assert urlparse(base).hostname in ('127.0.0.1','localhost')
proof=Path(os.environ['CE_PROOF']);proof.mkdir(parents=True,exist_ok=True)
widths=[int(x) for x in os.environ.get('CE_WIDTHS','1280,390').split(',')]
init="""(() => {
  let prev=performance.now(), draws=0, triangles=0;
  const info={samples:[],renderer:null};
  const wrap=(p,name,nIndex,instancesIndex)=>{
    if(!Object.prototype.hasOwnProperty.call(p,name)) return;
    const orig=p[name]; if(typeof orig!=='function')return;
    p[name]=function(...a){
      if(this.canvas?.closest?.('[data-testid="cat-town-stage"]')){
        draws++; const mult=instancesIndex==null?1:a[instancesIndex];
        if(a[0]===4) triangles+=Math.floor(a[nIndex]/3)*mult;
        if(!info.renderer) {const e=this.getExtension('WEBGL_debug_renderer_info'); info.renderer=e?this.getParameter(e.UNMASKED_RENDERER_WEBGL):this.getParameter(this.RENDERER);}
      } return orig.apply(this,a);
    }
  };
  for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]) if(C){
    wrap(C.prototype,'drawArrays',2,null);wrap(C.prototype,'drawElements',1,null);wrap(C.prototype,'drawArraysInstanced',2,3);wrap(C.prototype,'drawElementsInstanced',1,4);
  }
  function tick(t){if(draws>0)info.samples.push({dt:t-prev,draws,triangles}); if(info.samples.length>1200)info.samples.shift();draws=0;triangles=0;prev=t;requestAnimationFrame(tick);}
  requestAnimationFrame(tick);window.__cePerf=info;
})()"""
with sync_playwright() as p:
  for w in widths:
    h=720 if w>=500 else 844
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    context=browser.new_context(viewport={'width':w,'height':h},locale='en-US',reduced_motion='no-preference' if w>=500 else 'reduce',is_mobile=w<500,has_touch=w<500)
    context.add_init_script(init)
    context.route('**/*',lambda r:r.fulfill(status=200,content_type='application/json',body='{}') if r.request.url.startswith(base+'/api/') else r.continue_() if r.request.url.startswith((base+'/','data:','blob:')) else r.abort())
    page=context.new_page(); page.set_default_timeout(40000)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    click=lambda loc:loc.tap() if w<500 else loc.click()
    page.goto(base+'/',wait_until='domcontentloaded')
    page.get_by_test_id('landing-view').wait_for(timeout=60000)
    click(page.get_by_test_id('landing-hero-cta'))
    page.get_by_test_id('dashboard-onboarding-card').wait_for(timeout=30000)
    for name in ['onboarding-track-adults','onboarding-goal-travel','onboarding-level-A1','onboarding-confirm-btn']:
      click(page.get_by_test_id(name))
    page.get_by_test_id('dashboard-view').wait_for(timeout=30000)
    click(page.get_by_test_id('topnav-burger-btn'));click(page.get_by_test_id('topnav-settings-btn'))
    click(page.get_by_test_id('settings-tab-audio-3d'))
    reduced=page.get_by_test_id('settings-reduced-motion-toggle')
    want='true' if w<500 else 'false'
    if reduced.get_attribute('aria-pressed')!=want:click(reduced)
    assert reduced.get_attribute('aria-pressed')==want
    click(page.get_by_test_id('settings-modal-close-btn'));click(page.get_by_text('Meowland',exact=True).last)
    page.get_by_test_id('town-enter-grand-world').wait_for(timeout=30000);click(page.get_by_test_id('town-enter-grand-world'))
    page.locator('[data-testid="cat-town-stage"] canvas').wait_for(timeout=60000)
    print(w,'GrandWorld',flush=True)
    page.wait_for_timeout(1800);page.screenshot(path=str(proof/f'{w}-port.png'),timeout=45000)
    click(page.get_by_test_id('town-voyage-toggle')); modal=page.get_by_test_id('archipelago-voyage-modal');modal.wait_for()
    click(page.get_by_test_id('archipelago-sail-compass-atoll'))
    page.wait_for_timeout(350 if w>=500 else 100)
    page.screenshot(path=str(proof/f'{w}-departure.png'),timeout=45000)
    if w>=500:
      page.wait_for_timeout(1800)
      page.screenshot(path=str(proof/f'{w}-approach.png'),timeout=45000)
    back=page.get_by_test_id('town-return-by-boat-btn-fs');back.wait_for(timeout=120000)
    assert 'Compass Atoll' in page.locator('body').inner_text()
    page.get_by_test_id('town-boat-prompt').wait_for(timeout=40000)
    page.screenshot(path=str(proof/f'{w}-compass-docked.png'),timeout=45000)
    print(w,'arrived Compass Atoll',flush=True)
    click(back);page.get_by_test_id('town-sail-to-island-btn-fs').wait_for(timeout=120000)
    page.screenshot(path=str(proof/f'{w}-return-port.png'),timeout=45000)
    perf=page.evaluate('window.__cePerf'); (proof/f'{w}-perf.json').write_text(json.dumps(perf))
    print(w,'returned', 'renderer',perf['renderer'],'draw samples',len(perf['samples']),'errors',errors,flush=True)
    assert not errors
    context.close();browser.close()
