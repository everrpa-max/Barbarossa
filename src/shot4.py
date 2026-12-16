from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(300)
    def tapT(n):
        q=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(q['x'],q['y']); pg.wait_for_timeout(100)
    print(pg.inner_text('#next'))
    tapT('Suwalki'); tapT('Grodno'); tapT('Warsaw'); pg.click('.st[data-k="G_inf"][data-d="-1"]'); pg.click('.st[data-k="G_inf"][data-d="-1"]'); tapT('Siedlce')
    pg.click('#next'); pg.wait_for_timeout(150); print('sel:',pg.inner_text('#sheet h2'),'|',pg.inner_text('#next'))
    pg.screenshot(path='free.png'); print(errs)
    b.close()
