from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    # served over http so localStorage works
    pg.goto('http://127.0.0.1:8765/index.html'); pg.wait_for_timeout(300)
    def tapT(n):
        q=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(q['x'],q['y']); pg.wait_for_timeout(80)
    tapT('Suwalki'); tapT('Grodno')
    pg.reload(); pg.wait_for_timeout(300); print('after reload battles:',pg.evaluate("()=>Object.keys(window.__dbg.state().battles)"))
    # play 9 turns by just ending moves, to reach mud and see reports
    for t in range(9):
        pg.click('#go'); pg.wait_for_timeout(80)
        for i in range(30):
            if pg.query_selector('#snext'): break
            if pg.query_selector('#ball'): pg.click('#ball'); pg.wait_for_timeout(40)
            if pg.query_selector('#bnext'): pg.click('#bnext'); pg.wait_for_timeout(40)
            if pg.is_hidden('#modal') : pg.click('#go'); pg.wait_for_timeout(60)
        if t==4: pg.screenshot(path='t5_soviet.png')
        pg.click('#snext'); pg.wait_for_timeout(80)
    print('header:',pg.inner_text('#date'),'| toast:',pg.inner_text('#toast') if not pg.is_hidden('#toast') else '-'); pg.wait_for_timeout(200); pg.screenshot(path='t10_map.png')
    pg.click('#newgame'); print(pg.inner_text('#newgame')); pg.click('#newgame'); print('new:',pg.inner_text('#date'), errs)
    b.close()
