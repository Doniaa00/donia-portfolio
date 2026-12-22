"""Renders the still images used when WebGL is unavailable, and the social preview.
Usage: python tools/capture.py   (needs: pip install playwright pillow)"""
import base64, io, pathlib, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/stills'; OUT.mkdir(exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8124'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for theme in ('light', 'dark'):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            pg.add_init_script(f"localStorage.setItem('theme','{theme}')")
            pg.goto('http://localhost:8124/index.html')
            pg.wait_for_function('window.__stage', timeout=60000)
            for k in ['hero', 'accent', 'terrain', 'customers', 'shelves', 'face', 'network']:
                if k == 'terrain' and theme == 'light': continue  # that section is navy in both themes
                pg.evaluate('k => __stage.still([k], 1.2)', k)
                url = pg.evaluate("k => document.querySelector(`[data-view=${k}]`).toDataURL('image/png')", k)
                im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1])))
                f = OUT / f'{k}-{theme}.webp'; im.save(f, quality=78, method=5)
                print(f.name, im.size, f.stat().st_size // 1024, 'KB')
            if theme == 'light':
                pg.set_viewport_size({'width': 1200, 'height': 630})
                pg.add_style_tag(content='''.top,.hero-text,.avail{display:none!important}.hero{min-height:630px!important;height:630px;padding:0 60px!important;justify-content:center}
                  h1{font-size:74px!important}h1 span{white-space:normal!important}.hero-view{mask-image:none!important;width:640px!important;right:-40px!important}''')
                pg.evaluate('''() => { scrollTo(0,0); const h=document.querySelector('h1'); h.innerHTML='Donia Mabrouk';
                  const q=document.createElement('p'); q.style.cssText='font-size:28px;line-height:1.4;margin-top:22px'; q.innerHTML='AI Engineer<br>Machine learning, deep learning<br>and AI for cybersecurity'; h.after(q); }''')
                pg.wait_for_timeout(1200)
                pg.evaluate("__stage.still(['hero'], 1.2)")
                pg.screenshot(path=str(ROOT / 'assets/social-preview.jpg'), type='jpeg', quality=88)
            pg.close()
        b.close()
finally:
    srv.kill()
