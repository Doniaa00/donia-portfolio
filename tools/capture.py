"""Renders the still images used when WebGL is unavailable, and the social preview.
Usage: python tools/capture.py   (needs: pip install playwright pillow)"""
import io, pathlib, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/stills'; OUT.mkdir(exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8124'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1600, 'height': 1000})
        pg.goto('http://localhost:8124/index.html')
        pg.wait_for_function('window.__stage', timeout=60000)
        pg.evaluate('__stage.renderAt(0,3)')
        pg.add_style_tag(content='main,.top,.foot,#labels{display:none!important}')
        for name in ['sphere', 'terrain', 'customers', 'shelves', 'face', 'network']:
            pg.evaluate('n => { __stage.setRoute([n]); __stage.renderAt(0, 2.4); }', name)
            pg.wait_for_timeout(600)
            im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
            im = im.crop((0, 60, 800, 940) if name in ('customers', 'face') else (800, 60, 1600, 940))
            im.save(OUT / f'{name}.webp', quality=80, method=5)
            print(name, im.getpixel((2, 2)), (OUT / f'{name}.webp').stat().st_size // 1024, 'KB')
        pg.set_viewport_size({'width': 1200, 'height': 630})
        pg.wait_for_timeout(300)
        pg.evaluate('() => { __stage.setRoute(["sphere"]); __stage.renderAt(0, 2.4); }')
        pg.evaluate('''() => { const d=document.createElement('div');
          d.style.cssText='position:fixed;left:64px;top:0;height:630px;width:600px;z-index:9;display:flex;flex-direction:column;justify-content:center;gap:26px';
          d.innerHTML='<h1 style="font-size:66px">Donia Mabrouk</h1><p style="font-size:27px;line-height:1.35">AI Engineer<br>Machine learning, deep learning<br>and AI for cybersecurity</p>';
          document.body.append(d); }''')
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(ROOT / 'assets/social-preview.jpg'), type='jpeg', quality=86)
        b.close()
finally:
    srv.kill()
