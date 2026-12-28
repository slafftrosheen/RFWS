"""Exercise the actual projected R10 controls without sending any requests to hardware."""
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
        p.wait_for_selector('#r10-3d .lg-ready', timeout=45000)
        p.locator('#try-r10').evaluate('e=>e.scrollIntoView()')
        cv = p.locator('#r10-3d canvas')
        level = p.locator('[data-level]')
        sign = p.locator('.lg-sign canvas')
        frame = lambda: sign.evaluate('c=>c.toDataURL()')
        selected = lambda: int(p.locator('[data-channel][aria-pressed=true]').get_attribute('data-channel'))
        press = p.touchscreen.tap if mobile else p.mouse.click
        rect = cv.bounding_box()
        def project(x, y, z):
            # Home pose, orthographic camera looking down the front panel normal.
            a, b, c = -.09, -.105, -.035
            u, v = x*cos(c)-y*sin(c), x*sin(c)+y*cos(c)
            k = rect['height']/128
            return (rect['x']+rect['width']/2+k*(u*cos(b)+(v*sin(a)+(z-5)*cos(a))*sin(b)),
                    rect['y']+rect['height']/2-k*(v*cos(a)-(z-5)*sin(a)))
        left = project(-23, -2.5, 26.56)
        right = project(23, -2.5, 26.56)
        def key(i):
            press(*project(-30+15*(i%5), -17.5 if i<5 else -29.5, 12.43))
            assert selected()==i, (width,i,selected())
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
        for i in [*range(1,10),0]:
            key(i)
            original = frame()
            press(*left)
            assert level.input_value()=='0' and frame()!=original, (i,'mute')
            press(*left)
            assert frame()==original, (i,'restore')
        print(width,'ten model keys, mute and restore verified against actual pixels')
        before=frame()
        drag(left,-35)
        assert level.input_value()=='700'
        assert before!=frame()
        key(9)
        drag(right,35)
        assert level.input_value()=='645'
        press(*right)
        drag(right,35)
        assert level.input_value()=='695'
        key(0)
        assert level.input_value()=='700'
        before=frame()
        drag(right,14)
        assert frame()!=before
        press(*right)
        assert p.locator('[data-mode]').inner_text()=='Hue'
        before=frame()
        drag(right,35)
        assert frame()!=before
        press(*right)
        assert p.locator('[data-mode]').inner_text()=='Saturation'
        drag(right,-42)
        assert p.locator('[data-adjust]').input_value()=='87'
        press(*right)
        assert p.locator('[data-mode]').inner_text()=='Effect'
        p.mouse.move(*left)
        p.mouse.down()
        p.wait_for_timeout(1150)
        p.mouse.up()
        assert level.input_value()=='800'
        key(9)
        assert level.input_value()=='695'
        p.locator('#r10-3d [data-tool=enlarge]').click()
        p.wait_for_selector('dialog[open] .lg-sign canvas')
        rect=p.locator('dialog .lg-orbit').bounding_box()
        key(2)
        press(*project(-23,-2.5,26.56))
        assert level.input_value()=='0'
        p.keyboard.press('Escape')
        p.wait_for_selector('#try-r10 .lg-sign canvas')
        assert not errors,errors
        print(width,'both encoders, press modes, per-channel state, long press, fullscreen and reduced motion passed')
        p.close()
    p=browser.new_page()
    p.add_init_script('window.WebGL2RenderingContext=undefined')
    p.goto(url,wait_until='networkidle')
    cv=p.locator('.lg-sign canvas')
    still=lambda:cv.evaluate('c=>c.toDataURL()')
    s=still()
    p.wait_for_timeout(500)
    assert s!=still()
    p.locator('.mo-hero').evaluate('e=>e.click()')
    p.wait_for_timeout(150)
    s=still()
    p.wait_for_timeout(340)
    assert s==still()
    p.locator('[data-channel="7"]').press('Enter')
    p.locator('[data-mute]').press('Space')
    assert s!=still()
    p.locator('[data-reset-sign]').press('Enter')
    assert p.locator('[data-level]').input_value()=='800'
    print('Animation, pause, keyboard and WebGL fallback passed')
    assert p.locator('[data-lg-stage]').count()==1
    p.locator('[data-lettering]').fill('HELLO')
    p.locator('[data-scene=iceFx]').click()
    assert p.locator('[data-fx=sparkle]').get_attribute('aria-pressed')=='true'
    p.locator('[data-channel="1"]').click()
    p.locator('[data-fx=gradient]').click()
    p.locator('[data-pal="6"]').click()
    p.locator('[data-lg-speed]').press('End')
    s=still()
    p.locator('[data-channel="9"]').click()
    assert p.locator('[data-fx=rainbow]').is_disabled()
    p.locator('[data-fx=breathe]').click()
    p.locator('[data-channel="1"]').click()
    assert p.locator('[data-lg-speed]').input_value()=='100'
    assert p.locator('[data-fx=gradient]').get_attribute('aria-pressed')=='true'
    assert p.locator('[data-pal="6"]').get_attribute('aria-pressed')=='true'
    assert still()!=s
    with p.expect_download() as download:
        p.locator('[data-png]').click()
    assert download.value.path().read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
    print('Shared sign, scene, per-channel effects, PWM filtering, speed, palette and export passed')
    browser.close()
