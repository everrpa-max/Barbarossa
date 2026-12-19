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
        pg.click('#snext'); pg.wait_for_timeout(120)
        if pg.query_selector('[data-m="close"]'):
            for o in pg.query_selector_all('#card .item'):
                b=o.query_selector_all('.opt'); b and b[-1].click(); pg.wait_for_timeout(40)
            pg.click('[data-m="close"]'); pg.wait_for_timeout(100)
    # turn 1: centre pincer then exploit toward Baranovichi
    tapT('Suwalki'); tapT('Grodno'); tapT('Siedlce'); tapT('Brest'); pg.click('#go'); pg.wait_for_timeout(80); fight()
    for src in ['Grodno','Brest']:
        tapT(src); tapT('Baranovichi')
    endturn()
    print('phase:',pg.inner_text('#phase'),'| go:',pg.inner_text('#go')); pg.screenshot(path='log1.png')
    print(pg.inner_text('#sheet').replace('\n',' | ')[:520])
    pg.click('[data-prio="C"]'); pg.click('[data-line="N"][data-d="-1"]'); print('after:',[pg.inner_text('.row.ln:nth-child(%d) .q'%i) for i in (1,2,3)])
    pg.click('#signoff'); pg.wait_for_timeout(100)
    # turn 2: push on to Minsk to see forecast dots
    src=pg.evaluate("()=>{const s=window.__dbg.state();return Object.keys(s.units).find(n=>s.units[n].some(u=>u.type==='G_pz')&&['Baranovichi','Grodno','Brest'].includes(n))}")
    tapT(src); pg.wait_for_timeout(120); pg.screenshot(path='log2.png'); print('sel',src,'|',pg.inner_text('#sheet p').replace('\n',' ')[:200])
    for t in range(3):
        endturn(); 
        if pg.query_selector('#signoff'): pg.click('#signoff'); pg.wait_for_timeout(60)
    print('later:',pg.inner_text('#date'), errs)
    b.close()
