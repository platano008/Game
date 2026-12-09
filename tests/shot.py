# Aufruf: shot.py name:x,y [name:x,y ...]  (Figur dorthin setzen, Kamera folgt)
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); page = await b.new_page(viewport={"width":1180,"height":820}); errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.route("**/*", lambda r: r.abort() if not r.request.url.startswith("http://localhost") else r.continue_())
        await page.goto("http://localhost:8765/index.html")
        await page.evaluate("localStorage.clear();localStorage.setItem('game-profil',JSON.stringify({name:'Paul',frame:'kugel',pet:'mieze'}))")
        await page.goto("http://localhost:8765/welt.html"); await page.wait_for_timeout(1500)
        await page.evaluate("document.querySelectorAll('.pet-say,#quest').forEach(e=>e.style.display='none')")
        for a in sys.argv[1:]:
            n, xy = a.split(":"); x, y = xy.split(",")
            await page.evaluate(f"__welt.jump({x},{y})"); await page.wait_for_timeout(700)
            await page.screenshot(path=f"/home/claude/shots/{n}.png")
        print(errs); await b.close()
asyncio.run(main())
