from playwright.sync_api import sync_playwright
import random
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.set_default_timeout(5000)
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(500)
    pg.screenshot(path='f1.png')
    pg.click('#go'); pg.wait_for_timeout(300)
    for i in range(6):
        ph=pg.inner_text('#phase').lower()
        if pg.is_visible('#snext'): pg.click('#snext'); pg.wait_for_timeout(400); break
        pg.click('#go'); pg.wait_for_timeout(400)
    print('phase:',pg.inner_text('#phase'))
    pg.screenshot(path='f0.png')
    if pg.locator('.opt').count(): pg.click('.opt >> nth=1'); pg.wait_for_timeout(80)
    for i in range(4):
        if pg.locator('[data-m="close"]').is_disabled(): pg.click('[data-m="alloc"][data-k="inf"][data-d="-1"]'); pg.wait_for_timeout(60)
    pg.eval_on_selector('#card','e=>e.scrollTop=e.scrollHeight'); pg.click('[data-m="close"]'); pg.wait_for_timeout(300)
    n=pg.locator('[data-recon][data-d="1"]').count(); print('recon rows:',n)
    for i in range(n): pg.locator('[data-recon][data-d="1"]').nth(i).click(); pg.wait_for_timeout(80)
    pg.eval_on_selector('#sheet','e=>e.scrollTop=e.scrollHeight'); pg.screenshot(path='f2.png')
    pg.click('#fit'); pg.wait_for_timeout(300); pg.screenshot(path='f3.png')
    print(pg.evaluate("()=>{const s=window.__dbg.state();return JSON.stringify(s.fho)}"), errs)
    b.close()
import cv2,numpy as np
cv2.imwrite('fogc.png',np.hstack([cv2.resize(cv2.imread(f),(390,800),interpolation=cv2.INTER_AREA) for f in ['f1.png','f2.png','f3.png']]))
