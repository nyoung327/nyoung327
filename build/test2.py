import asyncio, json
from playwright.async_api import async_playwright
D=json.load(open('/home/claude/site/data.json'))
M={m[0]:m[1] for m in D['mons']}
def answers(q):
    for c in D['cats']:
        if c['q']==q: return [(x[0][0] if c.get('x') else M[x[0]], x[1]) for x in c['a']]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':800})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2000)
        await pg.click('#dailyBtn'); await pg.wait_for_timeout(4300)
        want=[0,2,3,4,5,1,5]
        for i in range(7):
            q=await pg.inner_text('#prompt'); A=answers(q)
            ans=[a for a,t in A if t==want[i]] or [A[-1][0]]
            print(i,q,'->',ans[0],want[i])
            await pg.fill('#ans',ans[0]); await pg.press('#ans','Enter')
            if i==3: await pg.wait_for_timeout(1700); await pg.screenshot(path='/home/claude/shots/r_mid.png')
            await pg.wait_for_timeout(3600)
            if i in (0,4): await pg.screenshot(path=f'/home/claude/shots/r{i}.png')
            await pg.click('#next')
            if i==1: await pg.wait_for_timeout(350); await pg.screenshot(path='/home/claude/shots/sweep.png')
            await pg.wait_for_timeout(4400 if i<6 else 3500)
        await pg.screenshot(path='/home/claude/shots/res.png')
        for d in (1500,3800,6600,7000):
            await pg.evaluate(f"__pk.Scene.debugJump({d})"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'/home/claude/shots/d{d}.png')
        # mobile
        m = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
        await m.goto('http://localhost:8765/index.html'); await m.wait_for_timeout(2000)
        await m.screenshot(path='/home/claude/shots/m_home.png')
        await m.click('#unlBtn'); await m.wait_for_timeout(4300)
        q=await m.inner_text('#prompt'); A=answers(q); await m.fill('#ans',A[len(A)//2][0]); await m.press('#ans','Enter'); await m.wait_for_timeout(4000)
        await m.screenshot(path='/home/claude/shots/m_rev.png')
        print('ERR',errs)
        await b.close()
asyncio.run(main())
