from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(800)
    for sel in ['[data-m="close"]','#railok']:
        if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(150)
    vb=lambda: [round(float(x)) for x in pg.get_attribute('#map','viewBox').split()]
    # clamp check, Russia: drag hard in all four directions
    box=pg.locator('#map').bounding_box(); cx=box['x']+box['width']/2; cy=box['y']+box['height']/2
    def drag(dx,dy):
        pg.mouse.move(cx,cy); pg.mouse.down(); pg.mouse.move(cx+dx/2,cy+dy/2,steps=4); pg.mouse.move(cx+dx,cy+dy,steps=4); pg.mouse.up(); pg.wait_for_timeout(80)
    def edges(tag):
        W,H=pg.evaluate("(t)=>{const M=t==='af'?window.__dbg.DA:window.D; return [M.W,M.H]}", tag)
        out=[]
        for dx,dy in [(0,300)]*8+[(0,-300)]*16+[(300,0)]*12+[(-300,0)]*24:
            drag(dx,dy); v=vb(); out.append(v[0]>=0 and v[1]>=0 and v[0]+v[2]<=W+1 and v[1]+v[3]<=H+1)
        pg.click('#fit'); pg.wait_for_timeout(150); v=vb()
        print(tag,'map',W,H,'| stayed inside on every drag:',all(out),'| whole-map view',v,'inside:',v[0]>=0 and v[1]>=0 and v[0]+v[2]<=W+1 and v[1]+v[3]<=H+1)
    edges('ru')
    pg.click('#th'); pg.wait_for_timeout(300); edges('af'); pg.screenshot(path='afp0.png')
    d=lambda js: pg.evaluate(js)
    # attack Tobruk from Sollum and Bir el Gubi
    d("()=>window.__dbg.tapAf('Sollum')"); pg.wait_for_timeout(150); pg.screenshot(path='afp1.png')
    d("()=>window.__dbg.tapAf('Tobruk')"); d("()=>window.__dbg.tapAf('Sollum')")
    d("()=>window.__dbg.tapAf('Bir el Gubi')"); d("()=>window.__dbg.tapAf('Tobruk')"); pg.wait_for_timeout(150); pg.screenshot(path='afp2.png')
    print('go:',pg.inner_text('#go'),'| phase:',pg.inner_text('#phase'))
    pg.click('#undo'); pg.wait_for_timeout(100); print('after undo, attackers on Tobruk:', d("()=>(window.__dbg.state().af.battles.Tobruk||[]).length"))
    d("()=>window.__dbg.tapAf(null)") if False else None
    d("()=>{const s=window.__dbg; if(s.state().af.units['Bir el Gubi'].length){ s.tapAf('Bir el Gubi'); } }")
    d("()=>window.__dbg.tapAf('Tobruk')"); pg.wait_for_timeout(100)
    pg.click('#go'); pg.wait_for_timeout(700); pg.screenshot(path='afp3.png')
    pg.click('#broll'); pg.wait_for_timeout(200); pg.screenshot(path='afp4.png')
    if pg.is_visible('#ball'): pg.click('#ball'); pg.wait_for_timeout(200)
    pg.screenshot(path='afp5.png'); print('result:', pg.inner_text('.res'))
    pg.click('#bnext'); pg.wait_for_timeout(600); print('phase after battle:', pg.inner_text('#phase'), '| go:', pg.inner_text('#go'))
    if not pg.is_disabled('#go'): pg.click('#go'); pg.wait_for_timeout(300)
    print('phase:', pg.inner_text('#phase'))
    # back to Russia, play the turn out, see both replies
    pg.click('#th'); pg.wait_for_timeout(300)
    for i in range(8):
        if pg.is_visible('#snext'): break
        for sel in ['#ball','#bnext','[data-m="close"]']:
            if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(200)
        if pg.is_visible('#snext'): break
        if not pg.is_visible('#modal') or pg.get_attribute('#modal','hidden') is not None: pg.click('#go'); pg.wait_for_timeout(900)
    pg.wait_for_timeout(1500); pg.screenshot(path='afp6.png'); print('reply card:', pg.is_visible('#snext'), '| has British reply:', 'British reply' in pg.inner_text('#card'))
    if pg.is_visible('#snext'):
        el=pg.locator('#card'); el.evaluate("e=>e.scrollTop=e.scrollHeight"); pg.screenshot(path='afp7.png'); pg.click('#snext'); pg.wait_for_timeout(500)
    for sel in ['[data-m="close"]','#railok']:
        if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(150)
    print('date:', pg.inner_text('#date'), '| Africa phase:', d("()=>window.__dbg.state().af.phase"), '| saved key v4:', d("()=>!!localStorage.getItem('barbarossa.save.v4')"), '| errors', errs)
    pg.click('#th'); pg.wait_for_timeout(300); pg.screenshot(path='afp8.png')
