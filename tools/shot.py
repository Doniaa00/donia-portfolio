"""Dev helper: screenshot sections with exact 3D frames. python tools/shot.py out_dir WxH [selector ...]"""
import sys, pathlib, subprocess, time
from playwright.sync_api import sync_playwright
out, size, sels = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
out.mkdir(parents=True, exist_ok=True)
w, h = map(int, size.split('x'))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900, is_mobile=w < 900)
        pg.on('console', lambda m: print('console', m.type, m.text[:600]))
        pg.on('pageerror', lambda e: print('pageerror', e))
        pg.goto('http://localhost:8123/index.html')
        pg.wait_for_function('window.__stage', timeout=60000)
        pg.evaluate('__stage.renderAt(0, 3)')
        for s in sels:
            pg.evaluate('''async s => { const e=document.querySelector(s); const pn=(e.classList.contains('stage')&&innerWidth>=900)?e.querySelector('.panel'):e;
              const r=pn.getBoundingClientRect(); let y=r.top+scrollY-(pn!==e?Math.max(84,(innerHeight-r.height)/2):(e.classList.contains('stage')?0:0));
              scrollTo({top:y,behavior:'instant'}); await new Promise(r=>setTimeout(r,350));
              const els=[...document.querySelectorAll('[data-scene]')].filter(e=>!e.hidden); let p=0;
              els.slice(1).forEach(e=>{const t=e.getBoundingClientRect().top/innerHeight; p+=Math.min(1,Math.max(0,(.88-t)/.6))});
              __stage.renderAt(p,2.4); }''', s)
            pg.wait_for_timeout(1100)
            pg.screenshot(path=str(out / f"{s.strip('#')}-{w}.jpg"), type='jpeg', quality=82)
        print('overflow', pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
        b.close()
finally:
    srv.kill()
