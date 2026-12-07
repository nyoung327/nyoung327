import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        m = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True, is_mobile=True); errs=[]
        m.on('pageerror', lambda e: errs.append(str(e)))
        await m.goto('http://localhost:8765/index.html'); await m.wait_for_timeout(1500)
        await m.mouse.click(200,400); await m.wait_for_timeout(1200)
        await m.screenshot(path='/home/claude/shots/m2_home.png')
        await m.click('#unlBtn'); await m.wait_for_timeout(4300)
        await m.fill('#ans','char'); await m.dispatch_event('#ans','input'); await m.wait_for_timeout(300)
        await m.screenshot(path='/home/claude/shots/m2_play.png')
        await m.click('#pass'); await m.wait_for_timeout(2500); await m.screenshot(path='/home/claude/shots/m2_miss.png')
        await m.click('#homeBtn') if await m.is_visible('#homeBtn') else None
        await m.goto('http://localhost:8765/index.html'); await m.wait_for_timeout(2000)
        await m.click('#partyBtn'); await m.wait_for_timeout(600); await m.screenshot(path='/home/claude/shots/m2_partymenu.png')
        await m.click('#pBots'); await m.click('#lGo'); await m.wait_for_timeout(1500); await m.screenshot(path='/home/claude/shots/m2_party.png')
        await m.click('#qLeave'); await m.wait_for_timeout(500)
        await m.click('#shopBtn'); await m.wait_for_timeout(500); await m.screenshot(path='/home/claude/shots/m2_shop.png')
        print(errs); await b.close()
asyncio.run(main())
