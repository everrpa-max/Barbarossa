from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(300)
    def tapT(n):
        q=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(q['x'],q['y']); pg.wait_for_timeout(90)
    def fight():
        for i in range(40):
            if pg.query_selector('#snext'): return
            if pg.query_selector('#ball'): pg.click('#ball'); pg.wait_for_timeout(40)
            if pg.query_selector('#bnext'): pg.click('#bnext'); pg.wait_for_timeout(40)
            if pg.is_hidden('#modal'):
                if pg.inner_text('#phase').lower().startswith('exploit'): return
                pg.click('#go'); pg.wait_for_timeout(60)
    def endturn():
        pg.click('#go'); pg.wait_for_timeout(80); fight()
        if not pg.query_selector('#snext'): pg.click('#go'); pg.wait_for_timeout(80); fight()
        pg.click('#snext'); pg.wait_for_timeout(150)
    tapT('Suwalki'); tapT('Grodno'); tapT('Siedlce'); tapT('Brest'); endturn()
    print('meeting open:', not pg.is_hidden('#modal'), '|', pg.inner_text('#card h2'))
    pg.screenshot(path='m1.png')
    pg.click('[data-m="alloc"][data-k="air"][data-d="-1"]'); pg.click('[data-m="alloc"][data-k="rep"][data-d="1"]')
    print('close btn:',pg.inner_text('[data-m="close"]'))
    pg.eval_on_selector('#card','e=>e.scrollTop=e.scrollHeight'); pg.wait_for_timeout(100); pg.screenshot(path='m2.png')
    pg.click('.opt >> nth=0'); pg.wait_for_timeout(80); print('close btn:',pg.inner_text('[data-m="close"]')); pg.screenshot(path='m3.png'); pg.click('[data-m="alloc"][data-k="inf"][data-d="-1"]'); pg.click('[data-m="alloc"][data-k="inf"][data-d="-1"]'); print('close btn:',pg.inner_text('[data-m="close"]')); pg.click('[data-m="close"]'); pg.wait_for_timeout(120)
    print('after:',pg.inner_text('#sheet h2'),'|',pg.inner_text('#sheet p')[:120], '| emerg btn:', bool(pg.query_selector('#emerg')))
    st=pg.evaluate("()=>{const t=window.__dbg.state().todt;return {alloc:t.alloc,orders:t.orders.map(o=>o.k+'@'+o.arrive),builds:t.builds,done:t.done,fx:t.fx}}"); print(st)
    pg.click('#signoff'); endturn(); print('turn3 emerg:', bool(pg.query_selector('#emerg')))
    pg.click('#emerg'); pg.wait_for_timeout(100); print(pg.inner_text('#card h2')); pg.click('[data-m="alloc"][data-k="pz"][data-d="-1"]'); pg.click('[data-m="close"]'); pg.wait_for_timeout(80)
    print('penalty:',pg.evaluate("()=>window.__dbg.state().todt.penalty"), errs)
    b.close()
