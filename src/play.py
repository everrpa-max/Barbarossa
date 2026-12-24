# phone-size run-through: six turns with no orders, handling every dialog; saves pictures of the briefing and the situation sheet
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.set_default_timeout(4000)
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(500)
    shot=set()
    # hand the test a foothold beyond the border, so that a railhead exists when the first new infantry arrives
    pg.evaluate("()=>{const s=window.__dbg.state(); for(const n of ['Grodno','Bialystok','Brest','Baranovichi']){s.units[n]=[];s.ctrl[n]='A';s.cap[n]=1;s.loot[n]=1;} s.units['Grodno'].push(...s.units['Suwalki'].splice(0,2));}")
    for step in range(60):
        if pg.is_visible('[data-m="close"]'):
            if 'meet' not in shot: pg.screenshot(path='p_meet.png'); shot.add('meet')
            if pg.locator('[data-m="close"]').is_disabled(): pg.click('[data-m="pow"] >> nth=0'); pg.wait_for_timeout(100)
            if 'meet2' not in shot: pg.eval_on_selector('#card','e=>e.scrollTop=e.scrollHeight'); pg.screenshot(path='p_meet2.png'); shot.add('meet2')
            pg.click('[data-m="close"]')
        elif pg.is_visible('[data-rail]'):
            if 'rail' not in shot: pg.screenshot(path='p_rail.png'); shot.add('rail'); pg.click('[data-rail] >> nth=0'); pg.wait_for_timeout(250); print('after one sent:', pg.inner_text('#card h2') if pg.is_visible('#railok') else 'prompt closed', '| Grodno now', pg.evaluate("()=>window.__dbg.state().units['Grodno'].length"))
            else: pg.click('#railok')
        elif pg.is_visible('#snext'): pg.click('#snext')
        elif pg.is_visible('#bnext'): pg.click('#bnext')
        elif pg.is_visible('#ball'): pg.click('#ball')
        else:
            t=pg.inner_text('#date')
            if 'JUL' in t and '20' in t and 'sit' not in shot: pg.screenshot(path='p_sit.png'); shot.add('sit')
            if 'AUG' in t and '31' in t: break
            pg.click('#go')
        pg.wait_for_timeout(250)
    print('ended at', pg.inner_text('#date'), '| phase', pg.inner_text('#phase'), '| errors', errs, '| shots', sorted(shot)); b.close()
