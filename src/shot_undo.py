from playwright.sync_api import sync_playwright
def tapT(pg,n):
    p=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(p['x'],p['y']); pg.wait_for_timeout(100)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(200)
    q="()=>{const s=window.__dbg.state();return [Object.keys(s.battles).join(','),s.units.Suwalki.length,s.units.Siedlce.length]}"
    tapT(pg,'Suwalki'); tapT(pg,'Grodno'); tapT(pg,'Siedlce'); tapT(pg,'Brest'); print(pg.evaluate(q), pg.inner_text('#undo'))
    pg.click('#undo'); print(pg.evaluate(q), pg.inner_text('#undo'), '| sheet:',pg.inner_text('#sheet h2'))
    pg.click('#undo'); print(pg.evaluate(q), pg.inner_text('#undo'), pg.is_disabled('#undo'), errs)
    b.close()
