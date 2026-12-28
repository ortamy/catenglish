from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
from io import BytesIO
from pathlib import Path
import os
root=Path(__file__).resolve().parent.parent/'public/kids-frames'
root.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':640,'height':480},device_scale_factor=1)
 page.on('pageerror',lambda err: print('PAGE ERROR',err,flush=True))
 page.goto(os.environ.get('CATENGLISH_PREVIEW_URL','http://127.0.0.1:5183').rstrip('/')+'/scripts/kids-frame-preview/index.html',wait_until='networkidle')
 page.wait_for_function('window.kidsSceneIds?.length===30')
 ids=page.evaluate('window.kidsSceneIds')
 only=os.environ.get('KIDS_FRAME_IDS')
 if only: ids=[id for id in ids if id in only.split(',')]
 for id in ids:
  page.evaluate('(id)=>window.renderKidsScene(id)',id)
  page.locator('#render canvas').wait_for(timeout=12000)
  page.wait_for_timeout(300)
  png=page.locator('#render').screenshot()
  im=Image.open(BytesIO(png)).convert('RGB')
  if len(im.getcolors(640*480))<20: raise RuntimeError('blank '+id)
  im.resize((480,360),Image.Resampling.LANCZOS).save(root/(id+'.webp'),quality=86)
  print(id,flush=True)
 b.close()
