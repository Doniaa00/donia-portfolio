"""Dev helper: exact screenshots. python tools/shot.py out_dir WxH light|dark selector[+offset] ..."""
import pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright
out, size, theme, sels = pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4:]
out.mkdir(parents=True, exist_ok=True)
w, h = map(int, size.split('x'))
root = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900, is_mobile=w < 900)
        pg.add_init_script(f"localStorage.setItem('theme','{theme}')")
        pg.on('console', lambda m: print('console', m.type, m.text[:800]) if 'ReadPixels' not in m.text else None)
        pg.on('pageerror', lambda e: print('pageerror', e))
        pg.goto('http://localhost:8123/index.html')
        pg.wait_for_function('window.__stage', timeout=60000)
        pg.evaluate('__stage.still([], 0)')
        for s in sels:
            sel, _, off = s.partition('+')
            pg.evaluate('''([s,o]) => { const e=document.querySelector(s); scrollTo({top:e.getBoundingClientRect().top+scrollY+o,behavior:'instant'}); }''', [sel, int(off or 0)])
            pg.wait_for_timeout(1300)
            kinds = pg.evaluate('''() => [...document.querySelectorAll('.view')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}).map(e=>e.dataset.view)''')
            pg.evaluate('k => __stage.still(k, 1.2)', kinds)
            pg.wait_for_timeout(150)
            pg.screenshot(path=str(out / f"{sel.strip('#.')}-{w}-{theme}.jpg"), type='jpeg', quality=84)
        print('overflow', pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
        b.close()
finally:
    srv.kill()
