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
            for k in ['hero', 'terrain', 'meters', 'papers', 'shelves', 'face']:
                if k == 'terrain' and theme == 'light': continue  # that section is navy in both themes
                setter, choices = {'terrain': ('setClip', 3), 'meters': ('setFraud', 2), 'papers': ('setQuestion', 3)}.get(k, (None, 1))
                for i in range(choices):  # one still per button, so the picture matches the text
                    if setter: pg.evaluate('([f, i]) => __stage[f](i)', [setter, i])
                    pg.evaluate('k => __stage.still([k], 1.2)', k)
                    url = pg.evaluate("k => document.querySelector(`[data-view=${k}]`).toDataURL('image/png')", k)
                    im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1])))
                    f = OUT / f"{k}{i or ''}-{theme}.webp"; im.save(f, quality=78, method=5)
                    print(f.name, im.size, f.stat().st_size // 1024, 'KB')
                if setter: pg.evaluate('f => __stage[f](0)', setter)
            if theme == 'light':
                pg.set_viewport_size({'width': 1200, 'height': 630})
                pg.add_style_tag(content='''.top,.hero-side,.hero .lede,.hero .actions{display:none!important}.hero{height:630px!important}
                  .hero-in{grid-template-columns:1fr!important;padding:0 0 56px 60px!important;max-width:none!important;margin:0!important}.cutout{left:73%!important;height:93%!important}.hero .view{left:73%!important;top:44%!important;width:600px!important}
                  .giant{font-size:330px!important;top:8%!important}.hero h1{font-size:84px!important}.og{font-size:29px;line-height:1.35;margin-top:18px}''')
                pg.evaluate('''() => { scrollTo(0,0); const h=document.querySelector('h1'); h.innerHTML='Donia Mabrouk<br><em>AI Engineer</em>';
                  const q=document.createElement('p'); q.className='og'; q.innerHTML='Machine learning, deep learning<br>and AI for cybersecurity'; h.after(q); }''')
                pg.wait_for_timeout(1200)
                pg.evaluate("__stage.still(['hero'], 1.2)")
                pg.screenshot(path=str(ROOT / 'assets/social-preview.jpg'), type='jpeg', quality=88)
            pg.close()
        b.close()
finally:
    srv.kill()
