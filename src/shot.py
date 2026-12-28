import sys
from playwright.sync_api import sync_playwright
def tapT(pg,n):
    p=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(p['x'],p['y']); pg.wait_for_timeout(120)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True)
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(300); print('title:',pg.inner_text('#sheet h2'),'|',pg.inner_text('#date'))
    tapT(pg,'Suwalki'); pg.screenshot(path='/home/claude/barbarossa/src/s1_select.png')
    tapT(pg,'Grodno'); tapT(pg,'Siedlce'); tapT(pg,'Brest'); tapT(pg,'Warsaw'); 
    pg.click('.st[data-k="G_inf"][data-d="-1"]'); tapT(pg,'Bialystok'); pg.screenshot(path='/home/claude/barbarossa/src/s2_queued.png')
    print('go:',pg.inner_text('#go'))
    pg.click('#go'); pg.wait_for_timeout(150); [pg.click(q) for q in ['.st[data-a="1"]','#broll'] if pg.query_selector(q)]; pg.wait_for_timeout(100); pg.screenshot(path='/home/claude/barbarossa/src/s3_battle.png')
    for i in range(12):
        if pg.is_hidden('#modal'): break
        if pg.query_selector('#ball'): pg.click('#ball')
        pg.wait_for_timeout(80)
        if pg.query_selector('#bnext'): pg.click('#bnext')
        pg.wait_for_timeout(80)
    print('phase:',pg.inner_text('#phase'),'| go:',pg.inner_text('#go'),'| toast hidden:',pg.is_hidden('#toast'))
    st=pg.evaluate("()=>{const s=window.__dbg.state();return {phase:s.phase,ctrlG:s.ctrl.Grodno,ctrlB:s.ctrl.Brest,ex:Object.keys(s.units).filter(n=>s.units[n].some(u=>u.exploit))}}"); print(st)
    for src in st['ex']:
        tapT(pg,src); tapT(pg,'Baranovichi')
    pg.screenshot(path='/home/claude/barbarossa/src/s4_exploit.png')
    if pg.is_hidden('#modal'): pg.click('#go'); pg.wait_for_timeout(150)
    for i in range(40):
        if pg.is_visible('#snext'): break
        if pg.is_visible('#ball'): pg.click('#ball'); pg.wait_for_timeout(80)
        elif pg.is_visible('#bnext'): pg.click('#bnext'); pg.wait_for_timeout(80)
        elif pg.is_hidden('#modal') and pg.is_visible('#go'): print('third move offered:', pg.inner_text('#phase')); pg.click('#go'); pg.wait_for_timeout(150)
    pg.screenshot(path='/home/claude/barbarossa/src/s5_soviet.png'); print(pg.inner_text('#card')[:500].replace('\n',' | '))
    pg.click('#snext'); pg.wait_for_timeout(150); pg.screenshot(path='/home/claude/barbarossa/src/s6_turn2.png')
    print('errors',errs, '| header:',pg.inner_text('header').replace('\n',' | '))
    b.close()
