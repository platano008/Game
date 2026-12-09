# Prüft die Karte nach DESIGN.md: Untergrund, Brücken frei, keine Überschneidungen von festen Dingen
import asyncio, json
from playwright.async_api import async_playwright
JS = r"""
(() => {
  const W = __welt, E = W.E, out = [];
  const WATER = new Set(["reed","stone","lilies","driftlog","sail","turtle","boat","duck","bridge","slab","frog","nest","lights","bird"]);
  const solid = (o) => o.iso ? !!o.block : ["tree","bush","berry","rock","barrel","signpost","sign","lantern","fire","mail","border","fern"].includes(o.kind);
  const foot = (o) => o.gc || [o.x, o.y];
  for (const o of E) {
    if (o.hidden || WATER.has(o.kind) || o.flat || o.tl || o.kind === "bramble" || o.kind === "gate") continue;
    const [x, y] = foot(o);
    if (!W.onLandInner(x, y, o.kind === "tree" ? 14 : 4)) out.push(["wasser", o.kind, Math.round(x), Math.round(y)]);
    if (!["gate","sign","lantern","bramble"].includes(o.kind)) { const d = W.bridgeDist(x, y); if (d < (o.kind === "tree" ? 90 : 60)) out.push(["bruecke", o.kind, Math.round(x), Math.round(y), Math.round(d)]); }
  }
  // Nichts Hohes darf vor einer Brücke stehen und sie verdecken
  for (const k of ["nord","sued","west","ost","steg"]) { const br = W.BR[k]; for (let t = 0; t <= 1; t += 0.1) { const px = br.a[0] + (br.b[0] - br.a[0]) * t, py = br.a[1] + (br.b[1] - br.a[1]) * t;
    for (const o of E) { if (o.hidden || o.flat || o.tl || WATER.has(o.kind) || ["gate","sign","lantern","bramble"].includes(o.kind)) continue; const h = o.iso ? o.iso.h : (o.hh || o.w), x0 = o.x - o.w * 0.38, x1 = o.x + o.w * 0.38, y0 = o.y - h * 0.9, y1 = o.y;
      if (px > x0 && px < x1 && py > y0 && py < y1 && o.y > py) { out.push(["verdeckt", k, o.kind, Math.round(o.x), Math.round(o.y)]); o.__rep = 1; } } } }
  const S = E.filter((o) => !o.hidden && solid(o) && !o.flat);
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j], [ax, ay] = foot(a), [bx, by] = foot(b);
    const ra = a.iso ? Math.max(a.iso.la, a.iso.lb) * 0.5 : a.kind === "tree" ? 34 : 20, rb = b.iso ? Math.max(b.iso.la, b.iso.lb) * 0.5 : b.kind === "tree" ? 34 : 20;
    const d = Math.hypot((ax - bx) * 0.7, ay - by);
    if (d < (ra + rb) * 0.55) out.push(["eng", a.kind, b.kind, Math.round(ax), Math.round(ay), Math.round(bx), Math.round(by)]);
  }
  return out;
})()
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); page = await b.new_page(viewport={"width":900,"height":700}); errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.route("**/*", lambda r: r.abort() if not r.request.url.startswith("http://localhost") else r.continue_())
        await page.goto("http://localhost:8765/welt.html"); await page.wait_for_timeout(1200)
        res = await page.evaluate(JS)
        for r in res: print(r)
        print(len(res), "Probleme", errs); await b.close()
asyncio.run(main())
