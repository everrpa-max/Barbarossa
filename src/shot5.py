from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(300)
    def tapT(n):
        q=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(q['x'],q['y']); pg.wait_for_timeout(90)
    def endturn():
        pg.click('#go'); pg.wait_for_timeout(80)
        for i in range(40):
            if pg.query_selector('#snext'): break
            if pg.query_selector('#ball'): pg.click('#ball'); pg.wait_for_timeout(40)
            if pg.query_selector('#bnext'): pg.click('#bnext'); pg.wait_for_timeout(40)
            if pg.is_hidden('#modal'): pg.click('#go'); pg.wait_for_timeout(60)
        pg.click('#snext'); pg.wait_for_timeout(100)
    tapT('Suwalki'); tapT('Grodno'); tapT('Siedlce'); tapT('Brest'); endturn()
    st=pg.evaluate("()=>{const s=window.__dbg.state();return {fuel:s.fuel,g:s.ctrl.Grodno,b:s.ctrl.Brest,left:s.railLeft}}"); print(st, '| toast:', pg.inner_text('#toast') if not pg.is_hidden('#toast') else '-')
    for n in ['Grodno','Brest']:
        tapT(n)
        if pg.query_selector('#conv'): pg.click('#conv'); pg.wait_for_timeout(80)
    tapT('Grodno'); pg.wait_for_timeout(100); pg.screenshot(path='rail1.png'); print('sheet:',pg.inner_text('#sheet').replace('\n',' | ')[:400])
    # tap empty sea area? deselect by new-turn default: show default sheet text
    print(pg.evaluate("()=>{const s=window.__dbg.state();return {rail:Object.keys(s.rail).filter(n=>['Grodno','Brest'].includes(n)),left:s.railLeft,fuel:s.fuel}}"), errs)
    b.close()
