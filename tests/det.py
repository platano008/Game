import asyncio, hashlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); hs=[]
        for i in range(2):
            pg=await b.new_page(viewport={"width":900,"height":700})
            await pg.route("**/*", lambda r: r.abort() if "localhost" not in r.request.url else r.continue_())
            await pg.goto("http://localhost:8765/welt.html"); await pg.wait_for_timeout(800)
            s=await pg.evaluate("__welt.E.filter(o=>o.cls!=='critter'&&o.kind!=='duck'&&o.kind!=='sail').map(o=>o.kind+Math.round(o.x)+','+Math.round(o.y)+(o.color||'')).join('|')")
            hs.append(hashlib.md5(s.encode()).hexdigest()); await pg.close()
        print(hs, hs[0]==hs[1]); await b.close()
asyncio.run(main())
