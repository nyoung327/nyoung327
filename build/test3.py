import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':800}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='/home/claude/shots/h2.png')
        for d in (900,6750,7000):
            await pg.evaluate(f"__pk.Scene.debugJump({d})"); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'/home/claude/shots/e{d}.png')
        await pg.evaluate("__pk.Scene.debugJump(-70)"); await pg.wait_for_timeout(300)
        await pg.click('#packBtn'); await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/shots/packs.png')
        await pg.click('[data-pack=go]'); await pg.wait_for_timeout(4300); print(await pg.inner_text('#prompt'))
        print(errs); await b.close()
asyncio.run(main())
