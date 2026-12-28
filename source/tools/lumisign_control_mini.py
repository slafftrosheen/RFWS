"""Exercise the actual projected R2 controls without sending any requests to hardware."""
from math import sin, cos
import os
from playwright.sync_api import sync_playwright

url = os.getenv('RF_BASE', 'http://127.0.0.1:8431').rstrip('/') + '/lumisign-control/#try-r10'
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    for width in [1366, 390]:
        mobile = width == 390
        p = browser.new_page(viewport={'width': width, 'height': 850}, reduced_motion='reduce', has_touch=mobile)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(url, wait_until='networkidle')
        p.locator('[data-family=mini]').click()
        p.wait_for_selector('#r2-3d .lg-ready', timeout=45000)
        p.locator('#try-r10').evaluate('e=>e.scrollIntoView()')
        cv = p.locator('#r2-3d canvas')
        level = p.locator('[data-r2-level]')
        sign = p.locator('.lg-sign canvas')
        frame = lambda: sign.evaluate('c=>c.toDataURL()')
        selected = lambda: int(p.locator('[data-r2-key][aria-pressed=true]').get_attribute('data-r2-key'))
        press = p.touchscreen.tap if mobile else p.mouse.click
        rect = cv.bounding_box()
        def project(x, y, z):
            # Home pose, orthographic camera looking down the front panel normal.
            a, b, c = -.09, -.105, -.035
            u, v = x*cos(c)-y*sin(c), x*sin(c)+y*cos(c)
            k = min(rect['height'],rect['width']/.73)/123
            return (rect['x']+rect['width']/2+k*(u*cos(b)+(v*sin(a)+(z-5)*cos(a))*sin(b)),
                    rect['y']+rect['height']/2-k*(v*cos(a)-(z-5)*sin(a)))
        def drag(pt, dx):
            x,y = pt
            if mobile:
                session = p.context.new_cdp_session(p)
                for typ,offset in [('touchStart',0),('touchMove',dx/2),('touchMove',dx),('touchEnd',None)]:
                    session.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[] if offset is None else [{'x':x+offset,'y':y}]})
                session.detach()
            else:
                p.mouse.move(x,y)
                p.mouse.down()
                p.mouse.move(x+dx,y,steps=3)
                p.mouse.up()
        a1,p1,dial=project(-21,-15,12.43),project(21,-15,12.43),project(0,-15,26.56)
        start=frame()
        press(*p1)
        assert selected()==1 and level.input_value()=='58'
        press(*dial)
        assert frame()!=start
        press(*dial)
        assert frame()==start
        drag(dial,35)
        assert level.input_value()=='68' and frame()!=start
        press(*a1)
        assert selected()==0 and level.input_value()=='76'
        drag(dial,-35)
        assert level.input_value()=='66'
        colors=set()
        before=frame()
        for i in range(4):
            press(*dial)
            colors.add(frame())
        assert len(colors)==4 and frame()==before
        if mobile:
            session=p.context.new_cdp_session(p)
            points=[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate([a1,p1])]
            for event,touches in [('touchStart',points[:1]),('touchStart',points),('touchEnd',[])]:
                session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':touches})
            session.detach()
            assert p.locator('[data-r2-key] b').all_text_contents()==['0%','0%']
            p.locator('[data-r2-reset]').click()
            assert frame()==start
        before=frame()
        p.locator('[data-family=compact]').click()
        assert p.locator('[data-channel]:visible').count()==10
        assert p.locator('[name=lg_model]').input_value()=='pair'
        p.locator('[data-try-mini]').click()
        assert frame()==before and p.locator('[name=lg_model]').input_value()=='mini'
        p.locator('[data-lettering]').fill('CAFE')
        assert frame()!=before
        with p.expect_download() as save:
            p.locator('[data-png]').click()
        assert save.value.path().read_bytes().startswith(bytes.fromhex('89504e470d0a1a0a'))
        for ident in ['#r2-3d','#m1b-3d','#r2-3d-inspect']:
            box=p.locator(ident)
            box.scroll_into_view_if_needed()
            box.locator('.lg-ready').wait_for()
            box.locator('[data-tool=enlarge]').click()
            dialog=p.locator('dialog.lg-immersive')
            assert dialog.locator('.lg-sign').count()==int(ident=='#r2-3d')
            cv=dialog.locator('canvas.lg-orbit')
            closed=cv.screenshot()
            cv.press('ArrowRight')
            assert cv.screenshot()!=closed
            dialog.locator('[data-tool=split]').click()
            assert dialog.locator('input').input_value()=='100'
            assert cv.screenshot()!=closed
            dialog.locator('[data-tool=resetView]').click()
            p.keyboard.press('Escape')
            box.locator('.lg-ready').wait_for()
        assert p.locator('.lg-sign canvas').count()==1
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not p.locator('a[href*="github.com"]').count()
        assert not errors,errors
        print(width,'R2 dial, mute, colour, mode switch, PNG and Mini model tests passed')
        p.close()
    p=browser.new_page(reduced_motion='reduce')
    p.add_init_script('window.WebGL2RenderingContext=undefined')
    p.goto(url,wait_until='networkidle')
    p.locator('[data-family=mini]').click()
    level=p.locator('[data-r2-level]')
    level.press('ArrowRight')
    assert level.input_value()=='78'
    p.locator('[data-r2-off]').click()
    assert p.locator('[data-r2-key] b').all_text_contents()==['0%','0%']
    assert p.locator('#r2-3d img').is_visible()
    print('Mini keyboard controls and poster fallback passed')
    browser.close()
