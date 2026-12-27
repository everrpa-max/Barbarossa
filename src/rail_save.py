# checks: a rail transfer on the phone page, and saves surviving a reload through the page's store (faked here) with local storage wiped
from playwright.sync_api import sync_playwright
FAKE = """
window.__store = window.__store || {};
window.claude = { use: async (n) => n === 'db' ? { doc: (p) => ({ get: async () => { const v = JSON.parse(sessionStorage.getItem('fake:' + p) || 'null'); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: async (v) => { sessionStorage.setItem('fake:' + p, JSON.stringify(v)); } }) } : null };
"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(FAKE)
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(700)
    pg.evaluate("()=>{const s=window.__dbg.state(); for(const n of ['Grodno','Bialystok','Brest','Baranovichi','Minsk']){s.units[n]=[];s.ctrl[n]='A';s.cap[n]=1;s.loot[n]=1;s.rail[n]=s.rail[n]||'C';}}")
    def tapT(n):
        q=pg.evaluate("n=>window.__dbg.pos(n)",n); pg.mouse.click(q['x'],q['y']); pg.wait_for_timeout(200)
    tapT('Warsaw')
    print('rail button:', pg.inner_text('#rail'), '| disabled', pg.locator('#rail').is_disabled())
    pg.click('#rail'); pg.wait_for_timeout(200)
    n=pg.evaluate("()=>document.querySelectorAll('path.t.nb').length"); print('rail destinations lit:', n)
    pg.screenshot(path='r1.png')
    before=pg.evaluate("()=>window.__dbg.state().units['Minsk'].length")
    tapT('Minsk'); pg.wait_for_timeout(200)
    st=pg.evaluate("()=>{const s=window.__dbg.state(); return {minsk:s.units['Minsk'].map(u=>u.type), debt:s.railDebt, warsaw:s.units['Warsaw'].length}}"); print('after:', st, 'toast:', pg.inner_text('#toast') if pg.is_visible('#toast') else '')
    pg.click('#undo'); pg.wait_for_timeout(200); print('after undo, Minsk has', pg.evaluate("()=>window.__dbg.state().units['Minsk'].length"), 'debt', pg.evaluate("()=>window.__dbg.state().railDebt||null"))
    # play two turns, then reload with local storage wiped
    for step in range(40):
        if pg.is_visible('[data-m="close"]'):
            if pg.locator('[data-m="close"]').is_disabled(): pg.click('[data-m="pow"] >> nth=0'); pg.wait_for_timeout(100)
            pg.click('[data-m="close"]')
        elif pg.is_visible('#railok'): pg.click('#railok')
        elif pg.is_visible('#snext'): pg.click('#snext')
        elif pg.is_visible('#bnext'): pg.click('#bnext')
        elif pg.is_visible('#ball'): pg.click('#ball')
        else:
            if '20 JUL' in pg.inner_text('#date'): break
            pg.click('#go')
        pg.wait_for_timeout(250)
    pg.wait_for_timeout(2500)
    print('before reload:', pg.inner_text('#date'), '| stored turn', pg.evaluate("()=>(JSON.parse(sessionStorage.getItem('fake:saves/game')||'{}')).turn"))
    pg.evaluate("()=>localStorage.clear()"); pg.reload(); pg.wait_for_timeout(1500)
    print('after reload with local save wiped:', pg.inner_text('#date'), '| toast:', pg.inner_text('#toast') if pg.is_visible('#toast') else '', '| errors', errs)
    b.close()
