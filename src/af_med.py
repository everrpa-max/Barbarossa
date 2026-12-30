from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/barbarossa/index.html'); pg.wait_for_timeout(800)
    for sel in ['[data-m="close"]','#railok']:
        if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(150)
    d=lambda js: pg.evaluate(js); af=lambda k: d("()=>window.__dbg.state().af."+k)
    pg.click('#th'); pg.wait_for_timeout(300); pg.screenshot(path='med1.png')
    print('phase:',pg.inner_text('#phase'),'| supply',af('sup'),'malta',af('malta'))
    pg.click('[data-sic="1"]'); pg.wait_for_timeout(100); print('Sicily:',af('sicily.length'),'| Derna:',af("units.Derna.length"))
    pg.click('#undo'); pg.wait_for_timeout(100); print('after undo Sicily:',af('sicily.length'))
    pg.click('[data-sic="1"]'); pg.wait_for_timeout(100); pg.screenshot(path='med2.png')
    # all-in on Tobruk: supply should stop the fifth piece
    for frm in ['Sollum','Bir el Gubi','Gazala']:
        pg.evaluate("(f)=>{const g=window.__dbg; g.tapAf(f); g.tapAf('Tobruk'); g.tapAf(null)}", frm)
    print('attackers on Tobruk:',af('battles.Tobruk.length'),'| supply left',af('sup'))
    pg.click('#go'); pg.wait_for_timeout(700); pg.click('#broll'); pg.wait_for_timeout(200); pg.screenshot(path='med3.png'); print('result:',pg.inner_text('.res'))
    pg.click('#bnext'); pg.wait_for_timeout(500)
    if not pg.is_disabled('#go'): pg.click('#go'); pg.wait_for_timeout(300)
    pg.click('#th'); pg.wait_for_timeout(300)
    for i in range(8):
        if pg.is_visible('#snext'): break
        for sel in ['#ball','#bnext','[data-m="close"]']:
            if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(200)
        if pg.is_visible('#snext'): break
        if pg.get_attribute('#modal','hidden') is not None: pg.click('#go'); pg.wait_for_timeout(900)
    pg.wait_for_timeout(1500); pg.locator('#card').evaluate("e=>e.scrollTop=e.scrollHeight"); pg.screenshot(path='med4.png')
    print('British reply:', pg.inner_text('#card').split('BRITISH REPLY')[-1][:300].replace('\n',' | '))
    pg.click('#snext'); pg.wait_for_timeout(500); pg.screenshot(path='med5.png')
    for sel in ['[data-m="close"]','#railok']:
        if pg.is_visible(sel): pg.click(sel); pg.wait_for_timeout(150)
    print('turn 2: supply',af('sup'),'malta',af('malta'),'last convoy',d("()=>JSON.stringify(window.__dbg.state().af.last)"),'| errors',errs)
