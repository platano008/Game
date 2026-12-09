# Prüft die 2D-Karte nach DESIGN.md: Untergrund, Brücken frei, keine Überschneidungen von festen Dingen
import asyncio
from playwright.async_api import async_playwright
JS = r"""
(() => {
  const W = __welt, E = W.E, out = [];
  const WATER = new Set(["reed","stone","lilies","drift","sail","turtle","boat","duck","bridge","frog","nest","lights","bird","smoke","bramble","gate","sign"]);
  const bridges = Object.values(W.BR).filter((b) => b.a && (b.v || b.h));
  const bd = (x, y) => Math.min(...bridges.map((b) => W.segDist(x, y, b.a, b.b)));
  for (const o of E) {
    if (o.hidden || WATER.has(o.kind) || (o.z != null && o.z < 10)) continue;
    if (!W.onLandInner(o.x, o.y, o.kind === "tree" ? 12 : 2)) out.push(["wasser", o.kind, Math.round(o.x), Math.round(o.y)]);
    if (!["lantern"].includes(o.kind) && bd(o.x, o.y) < (o.kind === "tree" ? 110 : 60)) out.push(["bruecke", o.kind, Math.round(o.x), Math.round(o.y), Math.round(bd(o.x, o.y))]);
  }
  // Hohes vor einer Brücke verdeckt sie
  for (const b of bridges) for (let t = 0; t <= 1; t += 0.1) { const px = b.a[0] + (b.b[0] - b.a[0]) * t, py = b.a[1] + (b.b[1] - b.a[1]) * t;
    for (const o of E) { if (o.hidden || WATER.has(o.kind) || !o.el || (o.z != null && o.z < 10)) continue; const x0 = o.x - o.w * 0.35, x1 = o.x + o.w * 0.35, y0 = o.y - o.hh * 0.9; if (px > x0 && px < x1 && py > y0 && py < o.y && o.y > py) { out.push(["verdeckt", o.kind, Math.round(o.x), Math.round(o.y)]); break; } } }
  // feste Dinge überlappen sich nicht (Fußflächen)
  const S = E.filter((o) => !o.hidden && o.foot);
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i], b = S[j];
    const ax0 = a.x - a.foot[0] / 2, ax1 = a.x + a.foot[0] / 2, ay0 = a.y - a.foot[1], bx0 = b.x - b.foot[0] / 2, bx1 = b.x + b.foot[0] / 2, by0 = b.y - b.foot[1];
    if (ax0 < bx1 && bx0 < ax1 && ay0 < b.y && by0 < a.y) out.push(["eng", a.kind, b.kind, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y)]); }
  // jedes antippbare Ding ist erreichbar
  return [...new Set(out.map((r) => JSON.stringify(r)))].map((r) => JSON.parse(r));
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); page = await b.new_page(viewport={"width":900,"height":700}); errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.route("**/*", lambda r: r.abort() if not r.request.url.startswith("http://localhost") else r.continue_())
        await page.goto("http://localhost:8765/welt.html"); await page.wait_for_timeout(1500)
        res = await page.evaluate(JS)
        for r in res: print(r)
        print(len(res), "Probleme", errs); await b.close()
asyncio.run(main())
