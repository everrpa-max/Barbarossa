from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(800)
    for sel in ['[data-m="close"]','#railok']:
        if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(150)
    pg.click('#th'); pg.wait_for_timeout(300); pg.screenshot(path='af1.png')
    pg.evaluate("()=>window.__dbg.tapAf('Sollum')"); pg.wait_for_timeout(200); pg.screenshot(path='af2.png')
    pg.click('#fit'); pg.wait_for_timeout(200); pg.screenshot(path='af3.png')
    pg.click('#th'); pg.wait_for_timeout(300); pg.screenshot(path='af4.png')
    print('phase', pg.inner_text('#phase'), '| go disabled', pg.is_disabled('#go'), '| af in save', pg.evaluate("()=>!!window.__dbg.state().af && Object.keys(window.__dbg.state().af.units).length"), errs)
