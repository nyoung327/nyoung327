import asyncio, json, random
from playwright.async_api import async_playwright
D=json.load(open('/home/claude/site/data.json')); M={m[0]:m[1] for m in D['mons']}
def cat(q): return [c for c in D['cats'] if c['q']==q][0]
def lab(c,x): return x[0][0] if c.get('x') else M[x[0]]
async def newp(b, name):
    ctx = await b.new_context(viewport={'width':1100,'height':760})
    await ctx.add_init_script(f"localStorage.setItem('pokrillion:v1', JSON.stringify({{set:{{intro:false,sound:false}}, name:'{name}'}}))")
    p = await ctx.new_page(); p.errs=[]
    p.on('pageerror', lambda e: p.errs.append(str(e))); p.on('console', lambda m: p.errs.append('C:'+m.text) if m.type=='error' else None)
    await p.goto('http://127.0.0.1:8787/'); await p.wait_for_timeout(2500); return p
async def dive(p, tag):
    await p.wait_for_selector('#play.show', timeout=20000); await p.wait_for_timeout(3600)
    for i in range(7):
        q=await p.inner_text('#prompt'); c=cat(q); x=random.choice(c['a'])
        await p.fill('#ans', lab(c,x)); await p.press('#ans','Enter'); await p.wait_for_timeout(3600)
        if i==3 and tag=='A': await p.screenshot(path='/home/claude/shots/o_duel_mid.png')
        await p.click('#next'); await p.wait_for_timeout(4300 if i<6 else 3000)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        A = await newp(b,'AshK'); B = await newp(b,'MistyW')
        # ---- public duel
        await A.click('#battleBtn'); await A.wait_for_timeout(800); await A.click('#dQuick'); await A.wait_for_timeout(1500)
        await B.click('#battleBtn'); await B.wait_for_timeout(800); await B.click('#dQuick')
        await asyncio.gather(dive(A,'A'), dive(B,'B'))
        print('errsA', A.errs[:5], 'errsB', B.errs[:5])
        print('phase', await A.evaluate("JSON.stringify({phase:G&&G.phase, idx:G&&G.idx, done:G&&G.done, opp:!!Duel.opp, ws:!!Duel.ws})"))
        await A.wait_for_timeout(2500)
        await A.screenshot(path='/home/claude/shots/o_duel_res.png')
        print('A duel:', (await A.inner_text('#rExtra'))[:200].replace('\n',' | '))
        print('B duel:', (await B.inner_text('#rExtra'))[:200].replace('\n',' | '))
        return
        await A.click('#rHome'); await B.click('#rHome'); await A.wait_for_timeout(600)
        await A.click('#partyBtn'); await A.wait_for_timeout(800); await A.click('#pCreate'); await A.wait_for_timeout(1500)
        code=(await A.inner_text('#qCode')).split()[-1]; print('room', code)
        await B.click('#partyBtn'); await B.wait_for_timeout(800); await B.fill('#pCode', code); await B.press('#pCode','Enter'); await B.wait_for_timeout(1500)
        await A.screenshot(path='/home/claude/shots/o_party_lobby.png')
        await A.click('#qStart'); await A.wait_for_timeout(1200)
        for k in range(14):
            for P in (A,B):
                if not await P.is_disabled('#qAns'):
                    q=await P.inner_text('#qPrompt'); c=cat(q); x=random.choice(c['a'])
                    await P.fill('#qAns', lab(c,x)); await P.press('#qAns','Enter')
            await A.wait_for_timeout(random.choice([900,2500,9000]))
            if k==5: await B.screenshot(path='/home/claude/shots/o_party_play.png')
        print('A fb:', await A.inner_text('#qFb')); print('B fb:', await B.inner_text('#qFb'))
        await A.screenshot(path='/home/claude/shots/o_party_end.png')
        print('errs', A.errs, B.errs)
        await b.close()
asyncio.run(main())
