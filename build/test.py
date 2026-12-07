import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':1280,'height':800})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/home/claude/shots/1home.png')
        await pg.click('#unlBtn')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path='/home/claude/shots/2preview.png')
        await pg.wait_for_timeout(2600)
        q = await pg.inner_text('#prompt'); print('Q:',q)
        # find an answer: pick a rare one from data
        ans = await pg.evaluate("""()=>{return null}""")
        await pg.fill('#ans','zzzzqq'); await pg.press('#ans','Enter'); await pg.wait_for_timeout(300)
        print('fb1', await pg.inner_text('#fb'))
        await pg.fill('#ans','pikachu'); await pg.press('#ans','Enter'); await pg.wait_for_timeout(300)
        print('fb2', await pg.inner_text('#fb'))
        await pg.screenshot(path='/home/claude/shots/3answer.png')
        await pg.click('#pass')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/home/claude/shots/4miss.png')
        for i in range(6):
            await pg.click('#next'); await pg.wait_for_timeout(4400)
            print('Q:', await pg.inner_text('#prompt'))
            # answer with the last (rarest) answer via page data
            await pg.evaluate("window.__x=1")
            await pg.click('#pass') if i%3==2 else None
            if i%3!=2:
                await pg.fill('#ans', await pg.evaluate("document.querySelector('#pCount').dataset.ans||''"))
            await pg.wait_for_timeout(300)
            if i%3!=2:
                print('fb', await pg.inner_text('#fb'))
                await pg.click('#pass')
            await pg.wait_for_timeout(2500)
            if i==1: await pg.screenshot(path='/home/claude/shots/5mid.png')
        await pg.click('#next'); await pg.wait_for_timeout(3500)
        await pg.screenshot(path='/home/claude/shots/6results.png')
        print('ERRORS', errs[:20])
        await b.close()
asyncio.run(main())
