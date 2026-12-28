"""Run with RF_BASE set to a local site or a hosted deployment. Read only."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('RF_BASE', 'http://127.0.0.1:8431').rstrip('/') + '/lumisign-control/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for width in [1366, 390]:
        errors = []
        p = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=width < 600)
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.goto(url, wait_until='networkidle')
        p.wait_for_selector('.lg-traces.is-on')
        p.locator('#system').scroll_into_view_if_needed()
        p.wait_for_function("document.querySelectorAll('.lg-illustration.is-on').length===4")
        assert p.locator('.lg-illustration').evaluate_all("els=>els.every(e=>e.querySelectorAll('path').length>20)")
        p.locator('.mo-hero').evaluate('el=>el.click()')
        p.wait_for_timeout(200)
        frames = lambda: p.locator('[data-lg-art]').evaluate_all('els=>els.map(e=>e._a.currentFrame)')
        f = frames()
        p.wait_for_timeout(300)
        assert f == frames()
        p.locator('.mo-hero').evaluate('el=>el.click()')
        p.wait_for_timeout(350)
        assert f != frames()
        p.locator('.lg-jump').click()
        for model in ['RevE', 'R10']:
            box = p.locator('[data-model='+model+']')
            box.scroll_into_view_if_needed()
            box.locator('.lg-ready').wait_for(timeout=40000)
            cv = box.locator('canvas')
            assert cv.evaluate("c=>c.width>160 && c.height>180 && !!c.getContext('webgl2')")
            p.wait_for_timeout(1450)
            a = cv.screenshot()
            rect = cv.bounding_box()
            x, y = rect['x'] + rect['width']/2, rect['y'] + rect['height']/2
            if width < 600:
                client = p.context.new_cdp_session(p)
                for typ, dx in [('touchStart',0),('touchMove',30),('touchMove',80),('touchEnd',None)]:
                    client.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[] if dx is None else [{'x':x+dx,'y':y}]})
            else:
                p.mouse.move(x, y)
                p.mouse.down()
                p.mouse.move(x+95, y+17, steps=4)
                p.mouse.up()
            p.wait_for_timeout(400)
            assert a != cv.screenshot(), model+' drag'
            cv.press('ArrowLeft')
            box.locator('[data-tool=split]').click()
            slider = box.locator('input')
            assert slider.input_value() == '100'
            p.wait_for_timeout(1300)
            assert float(box.locator('.lg-studio').evaluate("e=>e.style.getPropertyValue('--open')")) > .88
            slider.press('ArrowLeft')
            assert slider.input_value() == '99'
            box.locator('[data-tool=enlarge]').click()
            dialog = p.locator('dialog.lg-immersive[open]')
            dialog.locator('.lg-orbit').wait_for()
            dialog.locator('[data-tool=resetView]').click()
            assert dialog.locator('input').input_value() == '0'
            if width < 600:
                dialog.locator('[data-tool=closeView]').tap()
            else:
                p.keyboard.press('Escape')
            box.locator('.lg-ready').wait_for()
            print('PASS', width, model, 'rotation, split, spacing, immersive view and reset')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors[:4]
        p.close()
    for test in ('no-webgl', 'reduced-motion'):
        p = browser.new_page(reduced_motion='reduce')
        if test == 'no-webgl':
            p.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(t,...opts){return t==='webgl2'?null:context.call(this,t,...opts)};""")
        p.goto(url,wait_until='networkidle')
        p.locator('.lg-jump').click()
        box = p.locator('[data-model=RevE]')
        if test == 'no-webgl':
            box.locator('img').evaluate('i=>i.decode()')
            assert box.locator('img').is_visible() and not box.locator('.lg-tools').is_visible()
        else:
            box.locator('.lg-ready').wait_for()
            box.locator('[data-tool=split]').click()
            p.wait_for_timeout(450)
            assert box.locator('.lg-studio').evaluate("e=>+e.style.getPropertyValue('--open')===1")
        assert p.locator('.lg-traces').evaluate('e=>e._a.isPaused')
        print('PASS', test)
        p.close()
    browser.close()
