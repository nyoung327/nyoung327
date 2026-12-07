import asyncio, json
from playwright.async_api import async_playwright
D=json.load(open('/home/claude/site/data.json')); M={m[0]:m[1] for m in D['mons']}
def ans(q, tier):
    for c in D['cats']:
        if c['q']==q:
            L=[(x[0][0] if c.get('x') else M[x[0]], x[1]) for x in c['a']]
            return ([a for a,t in L if t==tier] or [L[-1][0]])[0]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':1280,'height':800}); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2200)
        await pg.screenshot(path='/home/claude/shots/v2_intro1.png')
        await pg.wait_for_timeout(1200); await pg.screenshot(path='/home/claude/shots/v2_intro2.png')
        await pg.wait_for_timeout(2500); await pg.screenshot(path='/home/claude/shots/v2_home.png')
        await pg.click('#dailyBtn'); await pg.wait_for_timeout(4300)
        for i in range(7):
            q=await pg.inner_text('#prompt'); a=ans(q,[0,3,5,2,4,1,5][i])
            if i==1: a=a[:-1]+('z' if a[-1]!='z' else 'q')  # typo test
            await pg.fill('#ans',a); await pg.press('#ans','Enter'); await pg.wait_for_timeout(3700)
            if i==1: print('interp:', await pg.inner_text('#rvLabel'), '|', await pg.inner_text('#why'), '|', await pg.inner_text('#fb'))
            if i==2: await pg.screenshot(path='/home/claude/shots/v2_reveal.png')
            await pg.click('#next'); await pg.wait_for_timeout(4400 if i<6 else 3200)
        await pg.screenshot(path='/home/claude/shots/v2_results.png')
        print('extra:', (await pg.inner_text('#rExtra'))[:300])
        await pg.click('#rHome'); await pg.wait_for_timeout(800)
        await pg.click('#dexOpen'); await pg.wait_for_timeout(800); await pg.screenshot(path='/home/claude/shots/v2_dex.png')
        await pg.fill('#dexQ','lanturn'); await pg.wait_for_timeout(300); await pg.click('.dexcell'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/home/claude/shots/v2_dexd.png')
        await pg.keyboard.press('Escape')
        await pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('pokrillion:v1'));s.pearls=2000;localStorage.setItem('pokrillion:v1',JSON.stringify(s))})()")
        await pg.click('#shopBtn'); await pg.wait_for_timeout(500)
        await pg.click('[data-item="skin:aurora"]'); await pg.wait_for_timeout(400)
        await pg.click('[data-tab=avatar]'); await pg.click('[data-item="avatar:a131"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/home/claude/shots/v2_shop.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/shots/v2_aurora.png')
        await pg.click('#statsBtn'); await pg.wait_for_timeout(500); await pg.screenshot(path='/home/claude/shots/v2_stats.png'); await pg.keyboard.press('Escape')
        # party vs bots
        await pg.click('#partyBtn'); await pg.wait_for_timeout(700); await pg.click('#pBots'); await pg.wait_for_timeout(300); await pg.click('#lGo'); await pg.wait_for_timeout(1500)
        for k in range(10):
            dis = await pg.is_disabled('#qAns')
            if not dis:
                q=await pg.inner_text('#qPrompt'); 
                c=[c for c in D['cats'] if c['q']==q][0]
                import random
                x=random.choice(c['a']); a=(x[0][0] if c.get('x') else M[x[0]])
                await pg.fill('#qAns',a); await pg.press('#qAns','Enter')
            await pg.wait_for_timeout(2500)
            if k==3: await pg.screenshot(path='/home/claude/shots/v2_party.png')
        print('party fb:', await pg.inner_text('#qFb'))
        await pg.click('#qLeave'); await pg.wait_for_timeout(600)
        await pg.click('#battleBtn'); await pg.wait_for_timeout(600); await pg.screenshot(path='/home/claude/shots/v2_battle.png')
        await pg.click('#dQuick'); await pg.wait_for_timeout(4300)
        await pg.fill('#ans','pikachu'); await pg.press('#ans','Enter'); await pg.wait_for_timeout(1500)
        await pg.click('#pass'); await pg.wait_for_timeout(3000); await pg.screenshot(path='/home/claude/shots/v2_duel.png')
        print('ERR', errs[:10]); await b.close()
asyncio.run(main())
