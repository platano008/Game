// Offene 2D-Pixelwelt (gerade von oben/vorne, wie klassische Pixelspiele): Figur läuft per Tippen oder Steuerkreuz,
// sammelt, gärtnert, angelt. Aufgaben verändern die Welt. Zeit läuft nur, solange gespielt wird.
// Zeichnungen: pixart.js (Dinge), pixchar.js (Figuren), welt-pixel.js (Boden). Regeln: DESIGN.md.
(function () {
  const $ = (id) => document.getElementById(id);
  const LN = "#3b2a28";
  const W = 3200, H = 2600, CELL = 20, GW = W / CELL, GH = H / CELL, DAY = 600, PXW = PIX.PX;
  const KEY = "game-welt";
  const view = $("view"), world = $("world");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const profile = loadProfile() || { name: "", pet: "mira" };
  const myPet = window.petIsPixel && petIsPixel(profile.pet) ? profile.pet : "mira";
  const petName = (PETS.find((p) => p.id === myPet) || { label: "Begleiter" }).label;
  const you = profile.name ? profile.name : "du";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pickR = (l) => l[Math.floor(R() * l.length)];
  const GROW = { radieschen: 25, karotte: 35, tulpe: 40, erdbeere: 55, lavendel: 50, vergissmeinnicht: 60, sonnenblume: 70, kuerbis: 90 };
  const ICON = WS.ICON;
  const DROP = `<svg viewBox="0 0 30 36"><path d="M15 3 C9 12 4 18 4 23 A11 11 0 0 0 26 23 C26 18 21 12 15 3Z" fill="#9fc3e8" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M9 23 q0 4 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
  const stageOf = (g) => (g >= 1 ? 4 : g >= 0.7 ? 3 : g >= 0.4 ? 2 : g >= 0.12 ? 1 : 0);
  document.documentElement.style.setProperty("--night", 0);
  let night = 0, raining = false, rainLeft = 0, lampsOn = null;

  // ---------- Spielstand ----------
  const fresh = () => ({ x: 1600, y: 1200, inv: {}, seen: {}, seeds: ["radieschen", "tulpe"], beds: Array.from({ length: 6 }, () => ({ t: null, g: 0, w: 0 })), q: 0, qBase: {}, cnt: {}, flags: {}, tod: 0.1, picked: {}, rainIn: 320, mail: 1 });
  let G = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.beds) return Object.assign(fresh(), s, s.v2 ? {} : { x: 1600, y: 1200, picked: {} }); } catch (e) {} return fresh(); })();
  G.v2 = 1;
  const save = () => { G.x = P.x; G.y = P.y; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} };

  // ---------- Hilfen ----------
  let toastT;
  function toast(msg, ms) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), ms || 2400); }
  const bg = $("sheetbg"), sheet = $("sheet");
  bg.onclick = (e) => { if (e.target === bg) closeSheet(); };
  function openSheet(html) { sheet.innerHTML = html; bg.classList.add("open"); sheet.querySelectorAll(".x").forEach((x) => (x.onclick = closeSheet)); }
  function closeSheet() { bg.classList.remove("open"); }
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  const head = (t, sub) => `<div class="sheet-head"><h2>${t}</h2><div class="sub">${sub}</div><button class="g-btn x">✕</button></div>`;

  // ---------- Karte: Inseln, Brücken, Wege ----------
  function curve(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (step || 12)));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  const ISL = {
    hof: { x: 1600, y: 1250, rx: 560, ry: 380, s: 1 },
    wiese: { x: 1300, y: 430, rx: 520, ry: 240, s: 2 },
    ruine: { x: 420, y: 330, rx: 210, ry: 140, s: 6 },
    baum: { x: 2360, y: 330, rx: 140, ry: 95, s: 7 },
    see: { x: 2700, y: 1200, rx: 400, ry: 360, s: 4 },
    wald: { x: 500, y: 1320, rx: 420, ry: 480, s: 3 },
    obst: { x: 1600, y: 2180, rx: 480, ry: 260, s: 5 },
    sand: { x: 430, y: 2260, rx: 180, ry: 80, s: 9 },
    fels: { x: 2860, y: 2220, rx: 130, ry: 85, s: 8 },
    seerose: { x: 2380, y: 2360, rx: 110, ry: 65, s: 10 }
  };
  const shape = (o, grow) => Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2, k = 1 + 0.05 * Math.sin(3 * a + o.s) + 0.035 * Math.sin(5 * a + o.s * 2) + 0.018 * Math.sin(9 * a + o.s * 3); return [o.x + Math.cos(a) * (o.rx * k + (grow || 0)), o.y + Math.sin(a) * (o.ry * k + (grow || 0))]; });
  Object.values(ISL).forEach((o) => { o.poly = shape(o); o.inner = shape(o, -24); });
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
  const inIsl = (o, x, y, inner) => Math.abs(x - o.x) < o.rx * 1.2 && Math.abs(y - o.y) < o.ry * 1.2 && inPoly(inner ? o.inner : o.poly, x, y);
  const onLand = (x, y) => Object.values(ISL).some((o) => inIsl(o, x, y));
  const islandAt = (x, y) => Object.keys(ISL).find((k) => inIsl(ISL[k], x, y));
  const randIn = (o) => { for (let n = 0; n < 60; n++) { const x = o.x + (R() * 2 - 1) * o.rx, y = o.y + (R() * 2 - 1) * o.ry; if (inIsl(o, x, y, true)) return [x, y]; } return [o.x, o.y]; };
  const edge = (o, x, y, dx, dy) => { let px = x, py = y; for (let i = 0; i < 800 && inIsl(o, px, py); i++) { px += dx * 2; py += dy * 2; } return [px, py]; };
  const segDist = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1); return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); };
  // Brücken: gerade, senkrecht (v) oder waagerecht (h), 30 px ins Land hinein
  const BR = {};
  function vBridge(id, x, top, bot) { const y0 = edge(ISL[top], x, ISL[top].y, 0, 1)[1] - 34, y1 = edge(ISL[bot], x, ISL[bot].y, 0, -1)[1] + 34; BR[id] = { v: 1, x, y0, y1, a: [x, y0], b: [x, y1] }; }
  function hBridge(id, y, left, right) { const x0 = edge(ISL[left], ISL[left].x, y, 1, 0)[0] - 34, x1 = edge(ISL[right], ISL[right].x, y, -1, 0)[0] + 34; BR[id] = { h: 1, y, x0, x1, a: [x0, y], b: [x1, y] }; }
  vBridge("nord", 1250, "wiese", "hof"); hBridge("west", 1300, "wald", "hof"); hBridge("ost", 1180, "hof", "see"); vBridge("sued", 1600, "hof", "obst");
  { const y0 = edge(ISL.see, 2780, ISL.see.y, 0, 1)[1] - 30; BR.steg = { v: 1, x: 2780, y0, y1: y0 + 230, a: [2780, y0], b: [2780, y0 + 230] }; }
  { const a = edge(ISL.wiese, ISL.wiese.x, 410, -1, 0), b = edge(ISL.ruine, ISL.ruine.x, 360, 1, 0); BR.steine = []; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 44); for (let i = 0; i <= n; i++) BR.steine.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); BR.stweg = { a: [a[0] + 40, a[1]], b: [b[0] - 40, b[1]] }; }
  const DOCKSPOT = { x: BR.steg.x, y: BR.steg.y1 - 18 };
  const inBridge = (b, x, y) => (b.v ? Math.abs(x - b.x) < 22 && y > b.y0 && y < b.y1 : Math.abs(y - b.y) < 18 && x > b.x0 && x < b.x1);

  // ---------- Dinge ----------
  const E = [];
  const spritesEl = document.createElement("div"); spritesEl.style.cssText = "position:absolute;left:0;top:0";
  function add(o) { o.i = E.length; E.push(o); return o; }
  function draw(o, anim) {
    if (!o.el) { o.el = document.createElement("div"); o.el.dataset.i = o.i; spritesEl.appendChild(o.el); }
    const el = o.el, a = o.art(), w = a.w * PXW, h = a.h * PXW;
    o.a = a; o.w = w; o.hh = h;
    el.className = "sp px" + (o.tap ? " tap" : "") + (o.cls ? " " + o.cls : "") + (o.hidden ? " gone" : "") + (o.flipx ? " flipx" : "") + (a.trunk ? " tree" : "");
    const ax = o.flipx ? a.w - a.ax : a.ax;
    el.style.left = o.x - ax * PXW + "px"; el.style.top = o.y - a.ay * PXW + "px"; el.style.width = w + "px"; el.style.height = h + "px";
    el.style.zIndex = o.z != null ? o.z : Math.round(o.y);
    el.innerHTML = "";
    const put = (src, cls) => { const c = src.cloneNode(); c.getContext("2d").drawImage(src, 0, 0); if (cls) c.className = cls; el.appendChild(c); return c; };
    if (a.trunk) { put(a.trunk); put(a.crown, "crown"); }
    else { const fr = Array.isArray(a.c) ? a.c : [a.c]; fr.forEach((f, k) => { const c = put(f); if (k) c.style.visibility = "hidden"; }); if (fr.length > 1) el.classList.add("pxa"); }
    if (a.night) put(a.night, "pxwin");
    if (o.overlay) el.insertAdjacentHTML("beforeend", o.overlay());
    if (anim) { el.classList.remove(anim); void el.offsetWidth; el.classList.add(anim); setTimeout(() => el.classList.remove(anim), 800); }
  }
  // Einzelbilder im Takt (wie echte Pixelspiele)
  let tickF = 0;
  setInterval(() => { tickF++; for (const el of spritesEl.querySelectorAll(".sp.pxa:not(.off)")) { const cs = [...el.children].filter((c) => c.tagName === "CANVAS" && !c.classList.contains("pxwin")), k = tickF % cs.length; cs.forEach((c, i) => { const v = i === k ? "visible" : "hidden"; if (c.style.visibility !== v) c.style.visibility = v; }); } }, 210);
  const S0 = (kind, x, y, art, foot, extra) => add(Object.assign({ kind, x, y, art, foot }, extra || {}));

  // ---------- Welt bauen ----------
  const trees = [];
  const near = (x, y, pts, d) => pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < d);
  function tree(x, y, kind, v, size) {
    const base = { tree: 84, pine: 56, birch: 48, willow: 120 }[kind], wArt = Math.round(base * (size || 1));
    const o = add({ kind: "tree", x, y, art: () => ART.tree(kind, v || 0, wArt), foot: kind === "willow" ? [60, 18] : [34, 14] });
    o.tap = () => shakeTree(o); trees.push(o); return o;
  }
  const bush = (x, y, v) => S0("bush", x, y, () => ART.bush(v || "plain", 44), [70, 18]);
  const rock = (x, y, v) => S0("rock", x, y, () => ART.rock(v), v === "big" ? [60, 18] : v === "tall" ? [28, 12] : [38, 12]);
  const deco = (kind, x, y, art) => S0(kind, x, y, art, null);

  // Brücken & Steg
  const bridges = {};
  function bridgeSprite(id, ok) {
    const b = BR[id];
    if (b.v) return add({ kind: "bridge", x: b.x, y: b.y0, z: 2, art: () => ART.bridgeV(Math.round((b.y1 - b.y0) / PXW), 24, id === "steg") });
    return add({ kind: "bridge", x: b.x0, y: b.y, z: 2, art: () => ART.bridgeH(Math.round((b.x1 - b.x0) / PXW), typeof ok === "function" ? ok() : ok) });
  }
  ["nord", "west", "sued"].forEach((id) => (bridges[id] = bridgeSprite(id, true)));
  bridges.ost = bridgeSprite("ost", () => !!G.flags.bridge); bridges.ost.tap = () => { if (!G.flags.bridge) goThen(BR.ost.x0 - 10, BR.ost.y, () => say("Die Brücke ist kaputt. Ich brauche Holz.", 2800)); };
  const bridge = bridges.ost; bridge.cx = (BR.ost.x0 + BR.ost.x1) / 2;
  const steg = bridgeSprite("steg", true); steg.tap = () => fishTap();
  BR.steine.forEach(([x, y], i) => add({ kind: "stone", x, y, z: 2, art: () => ART.stepStone(i) }));
  const bramble = S0("bramble", (BR.west.x0 + BR.west.x1) / 2, BR.west.y + 22, () => ART.bramble(), null, { tap: () => goThen(BR.west.x1 - 20, BR.west.y, () => say("Zu viele Dornen … ich brauche eine Gartenschere.", 3000)) });
  if (G.flags.forest) bramble.hidden = true;
  const gpos = [BR.sued.x, BR.sued.y0 + 40];
  S0("gate", gpos[0], gpos[1], () => ART.gate(), [104, 14], { tap: () => goThen(gpos[0], gpos[1] - 50, () => say("Die Obstinsel öffnet bald … 🍎", 2600)) });
  S0("sign", gpos[0] + 90, gpos[1] - 16, () => ART.sign("OBST·BALD"), [16, 8]);

  // 1 · Hof
  const H0 = ISL.hof;
  const house = S0("house", 1600, 1060, () => ART.house({ vase: G.flags.vase, lights: G.flags.lights }), [270, 60]);
  const door = [1600, 1092];
  house.tap = () => goThen(door[0], door[1], houseTap);
  const smoke = add({ kind: "smoke", x: house.x + 76, y: house.y - 270, z: 1061, art: () => ART.smoke() });
  const patio = [1530, 1070, 140, 60];
  S0("woodpile", 1360, 1060, () => ART.woodpile(), [86, 20], { tap: () => goThen(1360, 1090, () => { face(1360); say("Schön ordentlich gestapelt 🪵", 1800); hold(1800); }) });
  S0("barrel", 1795, 1075, () => ART.barrel(), [28, 12]);
  const shed = S0("shed", 1910, 1090, () => ART.shed(), [146, 40]); shed.tap = () => goThen(1910, 1115, () => { anim("walkup"); say("Hier wohnen Rechen und Gießkanne.", 2000); hold(2000); });
  S0("bush", 1455, 1105, () => ART.bush("hortensie-blau", 44), [64, 16]); S0("bush", 1745, 1112, () => ART.bush("hortensie-rosa", 44), [64, 16]);
  deco("sunf", 2010, 1120, () => ART.sunflower()); deco("sunf", 2035, 1126, () => ART.sunflower()); deco("sunf", 1995, 1134, () => ART.sunflower());
  const beds = [], BEDXY = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) BEDXY.push([1770 + c * 122, 1330 + r * 118]);
  BEDXY.forEach(([x, y], i) => beds.push(S0("bed", x, y, () => { const b = G.beds[i]; return ART.bed(beds[i] && beds[i].pxWet ? 1 : 0, b.t, b.t ? stageOf(b.g) : 0); }, [100, 44], { bed: i, cls: "plot ibed", tap: () => bedTap(i), overlay: () => bedOverlay(i) })));
  const fenceO = S0("fence", 1892, 1240, () => ART.fence(184), [368, 10]);
  const strl = add({ kind: "lights", x: 1892, y: 1214, z: 1241, art: () => ART.stringLights(184), hidden: !G.flags.lights });
  S0("lav", 1700, 1500, () => ART.lavender(), null); S0("lav", 1730, 1508, () => ART.lavender(), null);
  const plaza = [1600, 1260];
  const mailbox = S0("mail", 1690, 1128, () => ART.mailbox(G.mail), [16, 8], { tap: () => goThen(1670, 1140, () => { face(1688); anim("think"); setTimeout(() => { G.mail = 0; draw(mailbox); questSheet(); anim("idle"); }, 700); }) });
  S0("signpost", 1530, 1262, () => ART.signpost([["WIESE", -1], ["TEICH", 1], ["WALD", -1], ["OBST", 1]]), [16, 8], { tap: () => goThen(1530, 1290, () => { anim("look"); say("Wiese ↑  Teich →  Wald ←  Obst ↓", 2600); hold(2600); }) });
  const benchO = S0("bench", 1340, 1360, () => ART.bench(), [86, 14], { tap: () => goThen(1340, 1380, () => { anim("sleep"); hold(6000, () => anim("yawn")); }) });
  S0("cl", 1430, 1490, () => ART.clothesline(), [10, 8]);
  tree(1170, 1170, "tree", 0, 1.05); tree(1320, 1560, "tree", 3, 0.9);
  bush(1150, 1430, "flowers"); bush(1880, 1560, "plain"); rock(1500, 1585, "big");
  const lanterns = [[BR.nord.x + 44, BR.nord.y1 - 6], [BR.west.x1 + 6, BR.west.y - 34], [BR.ost.x0 - 6, BR.ost.y - 34], [BR.steg.x + 40, BR.steg.y0 + 20], [plaza[0] + 56, plaza[1] - 4]]
    .map(([x, y]) => S0("lantern", x, y, () => ART.lantern(night > 0.3), [10, 8], { hidden: !G.flags.bridge }));
  // Schilf am Ufer, nicht an Brücken oder Gebäuden
  function shoreReeds(o, n) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, p = o.poly[Math.floor((a / (Math.PI * 2)) * o.poly.length)], dx = p[0] - o.x, dy = p[1] - o.y, d = Math.hypot(dx, dy), x = p[0] + (dx / d) * 10, y = p[1] + (dy / d) * 8 + 10; if (Object.values(BR).some((b) => b.a && segDist(x, y, b.a, b.b) < 110) || (BR.steine && near(x, y, BR.steine, 80)) || E.some((q) => q.foot && q.foot[0] > 80 && Math.hypot(q.x - x, q.y - y) < 160)) continue; deco("reed", x, y, () => ART.reeds()); } }
  shoreReeds(H0, 10);
  // 2 · Wiese (Picknick, Tisch wie in der Vorlage, Bienen, Blumen)
  const WI = ISL.wiese;
  [[980, 330], [1030, 318], [1080, 330]].forEach(([x, y]) => S0("hive", x, y, () => ART.beehive(), [30, 12], { tap: () => goThen(x, y + 40, () => { anim("look"); say("Summ summ 🐝", 1800); hold(1800); }) }));
  tree(1560, 360, "tree", 0, 1.35);
  const picnic = add({ kind: "picnic", x: 1380, y: 520, z: 3, art: () => ART.picnic() }); picnic.tap = () => goThen(1380, 560, () => { anim("love"); say("Picknick mit Aussicht 🧺", 2200); hold(2800, () => { anim("yawn"); hold(2400); }); });
  S0("table", 1640, 540, () => ART.table(), [124, 22], { tap: () => goThen(1640, 570, () => { anim("think"); say("Ein Buch und Tee … gemütlich ☕", 2200); hold(2200); }) });
  S0("bush", 1760, 380, () => ART.bush("hortensie-lila", 44), [64, 16]); S0("bush", 900, 470, () => ART.bush("hortensie-blau", 44), [64, 16]); S0("bush", 1800, 470, () => ART.bush("hortensie-blau", 44), [64, 16]);
  [[1700, 300], [1725, 306], [1680, 312]].forEach(([x, y]) => deco("sunf", x, y, () => ART.sunflower()));
  tree(870, 330, "tree", 2, 0.9); rock(1180, 270, "big"); rock(950, 540);
  shoreReeds(WI, 9);
  // Ruinen-Inselchen
  const RU = ISL.ruine;
  const dolmen = S0("dolmen", RU.x + 20, RU.y + 10, () => ART.dolmen(), [110, 20]); dolmen.tap = () => goThen(RU.x + 20, RU.y + 50, () => { anim("dance"); say("Uralte Steine … sie glitzern ✨", 2400); sparks(RU.x + 20, RU.y - 50, 10); hold(3000); });
  rock(RU.x - 120, RU.y - 30, "tall"); rock(RU.x + 150, RU.y - 40, "tall"); S0("ruin", RU.x - 80, RU.y + 90, () => ART.ruinwall(), [100, 16]); bush(RU.x + 120, RU.y + 80, "flowers");
  shoreReeds(RU, 5);
  // Baum-Inselchen mit Nest
  tree(ISL.baum.x, ISL.baum.y + 50, "tree", 2, 1.2); add({ kind: "nest", x: ISL.baum.x + 10, y: ISL.baum.y - 70, z: 2000, art: () => ART.nest() });
  // 3 · Wald mit Lichtung
  const WA = ISL.wald, CLEAR = { x: 560, y: 1260, r: 170 };
  const fire = S0("fire", CLEAR.x, CLEAR.y, () => ART.campfire(!!G.flags.fire), [50, 16], { tap: () => goThen(CLEAR.x - 70, CLEAR.y + 6, campTap) });
  S0("log", CLEAR.x - 10, CLEAR.y - 70, () => ART.log(40), [70, 14]); S0("log", CLEAR.x + 110, CLEAR.y + 50, () => ART.log(36), [64, 14]);
  const tent = S0("tent", CLEAR.x - 160, CLEAR.y - 90, () => ART.tent(), [110, 26]); tent.tap = () => goThen(CLEAR.x - 160, CLEAR.y - 50, () => { anim("walkup"); say("Mein kleines Zelt ⛺", 1800); hold(1800); });
  S0("stump", 380, 1560, () => ART.stump(), [34, 12]); S0("log", 640, 1620, () => ART.log(56), [100, 14]);
  const TRAIL = curve([[BR.west.x0 + 20, BR.west.y], [760, 1300], [CLEAR.x + 120, CLEAR.y + 10]], 20);
  const BERRY = [[CLEAR.x + 170, CLEAR.y - 130], [CLEAR.x + 230, CLEAR.y + 120], [CLEAR.x - 80, CLEAR.y + 190], [CLEAR.x - 250, CLEAR.y + 40], [CLEAR.x + 20, CLEAR.y - 220], [CLEAR.x - 230, CLEAR.y + 200]];
  const LOGS = [[CLEAR.x - 10, CLEAR.y - 70], [CLEAR.x + 110, CLEAR.y + 50], [640, 1620], [CLEAR.x - 160, CLEAR.y - 90], [380, 1560]];
  const forestTrees = [];
  for (let n = 0; n < 2000 && forestTrees.length < 46; n++) {
    const x = WA.x + (R() * 2 - 1) * WA.rx, y = WA.y + (R() * 2 - 1) * WA.ry;
    if (!inIsl(WA, x, y, true) || Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.2) < CLEAR.r + 130 || near(x, y, TRAIL, 70) || near(x, y, BERRY, 70) || near(x, y, LOGS, 100)) continue;
    if (forestTrees.some((t) => Math.hypot(t[0] - x, (t[1] - y) * 1.3) < 90)) continue;
    if (segDist(x, y, BR.west.a, BR.west.b) < 170) continue;
    forestTrees.push([x, y]);
    tree(x, y, R() < 0.4 ? "pine" : "tree", R() < 0.5 ? 1 : 0, 0.85 + R() * 0.3);
  }
  const ferns = []; for (let i = 0; i < 30; i++) { const [x, y] = randIn(WA); if (near(x, y, TRAIL, 40) || near(x, y, forestTrees, 36) || near(x, y, ferns, 50) || Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.2) < CLEAR.r + 20 || near(x, y, BERRY, 60) || near(x, y, LOGS, 80)) continue; ferns.push([x, y]); deco("fern", x, y, () => ART.fern()); }
  rock(300, 1180, "big"); rock(720, 1480);
  shoreReeds(WA, 10);
  // 4 · Seeinsel mit Steg
  const OS = ISL.see;
  tree(2840, 1050, "willow", 0, 1); [[2500, 1060], [2590, 980], [2920, 1260], [2440, 1240]].forEach(([x, y], k) => tree(x, y, "birch", 0, 0.95 + k * 0.05));
  tree(2560, 1400, "tree", 1, 1); bush(2650, 1420, "hortensie-rosa"); bush(2960, 1120, "berries"); rock(2400, 1120); rock(2970, 1380, "big");
  const obench = S0("bench", 2690, 1310, () => ART.bench(), [86, 14]); obench.tap = () => goThen(2690, 1330, () => { anim("walkup"); say("Was für ein Ausblick aufs Wasser …", 2400); hold(2600, () => { anim("sleep"); hold(5000); }); });
  const boatO = add({ kind: "boat", x: BR.steg.x + 70, y: BR.steg.y1 - 40, z: 3, art: () => ART.boat() });
  shoreReeds(OS, 10);
  const ducks = [0, 1, 2].map((k) => add({ kind: "duck", x: BR.steg.x + 120 + k * 50, y: BR.steg.y1 + 20 + k * 26, z: 4, cls: "duck", art: () => ART.duck(), hidden: !G.flags.ducks }));
  // 5 · Obstinsel (noch zu)
  const OB = ISL.obst;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = OB.x - 300 + c * 150 + (r % 2) * 50, y = OB.y - 120 + r * 120; if (inIsl(OB, x, y, true) && segDist(x, y, BR.sued.a, BR.sued.b) > 130) tree(x, y, "tree", 3, 0.85).tap = null; }
  shoreReeds(OB, 6);
  // Kleine Inseln & Wasser
  rock(ISL.fels.x - 20, ISL.fels.y + 10, "big"); rock(ISL.fels.x + 60, ISL.fels.y + 20, "tall"); deco("bird", ISL.fels.x + 10, ISL.fels.y - 20, () => ART.bird("#e58a4a"));
  deco("crab", ISL.sand.x - 40, ISL.sand.y + 10, () => ART.crab()); [[30, 20], [90, -10], [-110, -20]].forEach(([dx, dy], k) => deco("shell", ISL.sand.x + dx, ISL.sand.y + dy, () => ART.shell(k)));
  add({ kind: "drift", x: ISL.sand.x + 60, y: ISL.sand.y + 70, z: 1, art: () => ART.driftlog() });
  add({ kind: "frog", x: ISL.seerose.x - 20, y: ISL.seerose.y - 6, art: () => ART.frog() }); shoreReeds(ISL.seerose, 5);
  [[1600, 760], [700, 860], [2300, 760], [2200, 1660], [2950, 600], [250, 820], [2350, 2150], [950, 2250], [1100, 1700], [2050, 1900], [3050, 1700]].forEach(([x, y], k) => add({ kind: "lilies", x, y, z: 1, art: () => ART.lily(k % 3 === 0) }));
  [[1150, 2050], [2650, 400], [500, 640]].forEach(([x, y]) => add({ kind: "drift", x, y, z: 1, art: () => ART.driftlog() }));
  const sail = add({ kind: "sail", x: 2200, y: 2200, z: 5, art: () => ART.sailboat() });
  add({ kind: "turtle", x: 1220, y: 1760, z: 3, art: () => ART.turtle() });

  // Sammelsachen (wachsen nach)
  const COLLECT = [];
  function collectible(kind, x, y, extra) {
    const id = kind + COLLECT.length;
    const o = add(Object.assign({ kind, cid: id, x, y, tap: () => collectTap(o) }, extra));
    o.art = () => (kind === "wild" ? ART.flower(o.color, (COLLECT.indexOf(o) % 3) === 0 ? 1 : 0) : kind === "mush" ? ART.mushroom() : kind === "stick" ? ART.stick() : ART.bush(G.picked[id] ? "plain" : "berries", 44));
    if (kind === "berry") o.foot = [66, 18];
    if (kind !== "berry" && G.picked[id]) o.hidden = true;
    COLLECT.push(o); return o;
  }
  const DRIFTS = [[WI.x - 260, WI.y + 30, 110, 60, "rosa"], [WI.x - 300, WI.y + 150, 80, 34, "gelb"], [WI.x + 150, WI.y - 120, 80, 42, "blau"], [WI.x - 80, WI.y - 90, 70, 36, "weiss"]];
  DRIFTS.forEach(([cx, cy, rx, ry, c]) => { for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.9; collectible("wild", cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, { color: c }); } });
  [[OS.x - 60, OS.y + 100, "gelb"], [OS.x + 200, OS.y - 20, "rosa"], [OS.x - 200, OS.y + 60, "blau"], [H0.x - 300, H0.y + 40, "rosa"], [H0.x + 430, H0.y - 60, "gelb"], [RU.x - 60, RU.y - 70, "weiss"]].forEach(([x, y, c]) => collectible("wild", x, y, { color: c }));
  const nearTree = () => { for (let n = 0; n < 30; n++) { const t = pickR(forestTrees), x = t[0] + (R() < 0.5 ? -1 : 1) * (36 + R() * 30), y = t[1] + 12 + R() * 26; if (inIsl(WA, x, y, true) && !near(x, y, forestTrees, 30)) return [x, y]; } return [CLEAR.x + 80, CLEAR.y + 140]; };
  for (let i = 0; i < 12; i++) { const [x, y] = nearTree(); collectible("stick", x, y); }
  for (let i = 0; i < 10; i++) { const [x, y] = nearTree(); collectible("mush", x, y); }
  BERRY.forEach(([x, y]) => { if (inIsl(WA, x, y, true)) collectible("berry", x, y); });

  // Tiere
  const ANIMALS = [];
  function critter(kind, isl, x, y, speed, artFn) { const o = S0(kind, x, y, null, null, { cls: "critter" }); o.art = () => artFn(!!o.moving); ANIMALS.push({ o, isl: ISL[isl], speed }); return o; }
  critter("deer", "wiese", WI.x + 120, WI.y + 40, 40, (m) => ART.deer(m)); critter("rabbit", "hof", H0.x - 160, H0.y + 230, 70, (m) => ART.rabbit(m)); critter("rabbit", "see", OS.x - 40, OS.y + 160, 70, (m) => ART.rabbit(m));
  critter("boar", "wald", WA.x - 200, WA.y + 220, 34, (m) => ART.boar(m)); critter("deer", "wald", WA.x + 200, WA.y - 260, 36, (m) => ART.deer(m)); critter("raccoon", "ruine", RU.x + 90, RU.y + 50, 40, (m) => ART.raccoon(m));
  critter("bird", "hof", H0.x - 200, H0.y + 120, 60, () => ART.bird("#7a9ad6")); critter("bird", "wiese", WI.x - 200, WI.y - 60, 60, () => ART.bird("#e58a4a")); critter("rabbit", "wald", CLEAR.x - 40, CLEAR.y - 170, 70, (m) => ART.rabbit(m));

  // ---------- Boden ----------
  const PATHS = [
    curve([[BR.nord.x, BR.nord.y1 - 10], [1280, 1150], [1450, 1250], plaza]), curve([[BR.west.x1 - 10, BR.west.y], [1250, 1300], [1450, 1280], plaza]),
    curve([plaza, [1600, 1420], [BR.sued.x, BR.sued.y0 + 10]]), curve([[1600, 1126], [1600, 1180], plaza]),
    curve([plaza, [1720, 1190], [1900, 1170], [BR.ost.x0 + 10, BR.ost.y]]),
    curve([[BR.ost.x1 - 10, BR.ost.y], [2500, 1200], [2700, 1250], [BR.steg.x, BR.steg.y0 + 10]]),
    curve([[BR.nord.x, BR.nord.y0 + 10], [1290, 580], [1380, 560], [1560, 590]]), curve([[1290, 580], [1150, 460], [BR.stweg.a[0], BR.stweg.a[1]]]), TRAIL
  ];
  world.innerHTML = "";
  world.appendChild(PIX.ground({ W, H, islands: Object.entries(ISL).map(([k, o]) => ({ poly: o.poly, kind: k })), paths: PATHS, pathW: 40, clear: { x: CLEAR.x, y: CLEAR.y, rx: CLEAR.r, ry: CLEAR.r * 0.62 }, drifts: DRIFTS.map(([cx, cy, rx, ry, c]) => [cx, cy, rx, ry, { weiss: 0, rosa: 1, gelb: 2, blau: 3 }[c]]), patios: [patio] }));
  world.appendChild(spritesEl);
  E.forEach((o) => draw(o));

  const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText += `;width:${W}px;height:${H}px;z-index:9000`; world.appendChild(veil);
  const glows = document.createElement("div"); glows.className = "glows"; glows.style.cssText += `;width:${W}px;height:${H}px;z-index:9100`; world.appendChild(glows);
  const fx = document.createElement("div"); fx.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:9200;pointer-events:none`; world.appendChild(fx);
  function renderGlows() {
    let g = `<i style="left:${house.x}px;top:${house.y - 80}px;width:440px;height:300px"></i>`;
    if (G.flags.bridge) lanterns.forEach((l) => (g += `<i style="left:${l.x}px;top:${l.y - 50}px;width:200px;height:200px"></i>`));
    if (G.flags.fire) g += `<i style="left:${fire.x}px;top:${fire.y - 20}px;width:380px;height:320px;background:radial-gradient(rgba(255,190,120,.6),rgba(255,190,120,0) 70%)"></i>`;
    if (G.flags.lights) g += `<i style="left:${strl.x}px;top:${strl.y}px;width:520px;height:200px"></i>`;
    g += `<i style="left:${dolmen.x}px;top:${dolmen.y - 40}px;width:220px;height:170px;background:radial-gradient(rgba(190,230,255,.5),rgba(190,230,255,0) 70%)"></i>`;
    glows.innerHTML = g;
  }
  renderGlows();
  fx.insertAdjacentHTML("beforeend", Array.from({ length: 30 }, (_, i) => { const o = [ISL.wald, ISL.see, ISL.wiese, ISL.hof][i % 4], [x, y] = randIn(o); return `<i class="ffly" style="left:${x}px;top:${y - 40}px;animation-delay:${-i * 0.7}s;animation-duration:${7 + (i % 5)}s"></i>`; }).join(""));

  // ---------- Raster & Wegfindung ----------
  let grid;
  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    const obs = E.filter((o) => o.foot && !o.hidden).map((o) => ({ x0: o.x - o.foot[0] / 2 - 10, x1: o.x + o.foot[0] / 2 + 10, y0: o.y - o.foot[1] - 6, y1: o.y + 6 }));
    const walks = [BR.nord, BR.steg].concat(G.flags.forest ? [BR.west] : []).concat(G.flags.bridge ? [BR.ost] : []);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let ok = Object.values(ISL).some((o) => inIsl(o, x, y, true)) || walks.some((b) => inBridge(b, x, y)) || segDist(x, y, BR.stweg.a, BR.stweg.b) < 22;
      if (ok) for (const o of obs) if (x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) { ok = false; break; }
      if (ok && inIsl(ISL.obst, x, y)) ok = false; // Obstinsel noch zu
      grid[gy * GW + gx] = ok ? 0 : 1;
    }
  }
  const cellOf = (x, y) => [clamp(Math.floor(x / CELL), 0, GW - 1), clamp(Math.floor(y / CELL), 0, GH - 1)];
  const free = (gx, gy) => gx >= 0 && gy >= 0 && gx < GW && gy < GH && !grid[gy * GW + gx];
  function nearestFree(x, y) {
    const [cx, cy] = cellOf(x, y); if (free(cx, cy)) return { x, y };
    for (let r = 1; r < 30; r++) { let best = null, bd = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(cx + dx, cy + dy)) continue; const px = (cx + dx) * CELL + CELL / 2, py = (cy + dy) * CELL + CELL / 2, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
      if (best) return best; }
    return { x: P.x, y: P.y };
  }
  function findPath(a, b) {
    const [sx, sy] = cellOf(a.x, a.y), [tx, ty] = cellOf(b.x, b.y);
    const N = GW * GH, gS = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = [], push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    const s = sy * GW + sx, t = ty * GW + tx; gS[s] = 0; push(s, h(sx, sy));
    let n = 0;
    while (heap.length && n++ < 40000) {
      const [, i] = pop(); if (closed[i]) continue; closed[i] = 1; if (i === t) break;
      const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!free(nx, ny)) continue; if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue; const j = ny * GW + nx, c = gS[i] + (dx && dy ? 1.414 : 1); if (c < gS[j]) { gS[j] = c; from[j] = i; push(j, c + h(nx, ny)); } }
    }
    if (from[t] < 0 && t !== s) return null;
    const cells = []; for (let i = t; i !== -1 && i !== s; i = from[i]) cells.push(i);
    const pts = cells.reverse().map((i) => ({ x: (i % GW) * CELL + CELL / 2, y: ((i / GW) | 0) * CELL + CELL / 2 }));
    if (pts.length) pts[pts.length - 1] = { x: b.x, y: b.y }; else pts.push({ x: b.x, y: b.y });
    const los = (p, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(d / 7); for (let k = 1; k < n; k++) { const [gx, gy] = cellOf(p.x + ((q.x - p.x) * k) / n, p.y + ((q.y - p.y) * k) / n); if (!free(gx, gy)) return false; } return true; };
    const out = []; let cur = { x: a.x, y: a.y }, k = 0;
    while (k < pts.length) { let j = pts.length - 1; while (j > k && !los(cur, pts[j])) j--; out.push(pts[j]); cur = pts[j]; k = j + 1; }
    return out;
  }

  // ---------- Figur ----------
  const petBox = document.createElement("div"); petBox.className = "wpet";
  petBox.innerHTML = petEl(myPet, "idle") + (profile.name ? `<span class="me-tag">${esc(profile.name)}</span>` : "") + `<div class="tool"></div>`;
  spritesEl.appendChild(petBox);
  const pe = petBox.querySelector(".pet");
  const P = { x: G.x, y: G.y, path: [], gen: 0, then: null, anim: "", idle: 0, dust: 0, busy: false };
  function anim(name, flip) { if (P.anim !== name || flip !== P.flip) { petPlay(pe, name); P.anim = name; } P.flip = flip; pe.classList.toggle("flip", !!flip); petBox.classList.toggle("flipT", !!flip); P.idle = 0; }
  function face(x) { anim("side", x < P.x); }
  function placePet() { petBox.style.left = P.x + "px"; petBox.style.top = P.y + "px"; const z = Math.round(P.y) + 1; if (P.z !== z) { P.z = z; petBox.style.zIndex = z; } }
  function say(txt, ms) { const s = pe.querySelector(".pet-say"); if (!s) return; s.textContent = txt; s.style.whiteSpace = txt.length > 24 ? "normal" : "nowrap"; s.style.width = txt.length > 24 ? "200px" : ""; s.classList.remove("show"); void s.offsetWidth; s.style.animationDuration = (ms || 2000) + "ms"; s.classList.add("show"); }
  let holdT;
  function hold(ms, fn) { const g = P.gen; P.busy = true; clearTimeout(holdT); holdT = setTimeout(() => { if (g !== P.gen) return; P.busy = false; if (fn) fn(); else anim("idle"); }, ms); }
  function goTo(x, y, then) {
    P.gen++; P.busy = false; clearTimeout(holdT); vel.x = vel.y = 0;
    const t = nearestFree(x, y), path = findPath({ x: P.x, y: P.y }, t);
    if (!path) { say("Da komme ich nicht hin …", 1800); return; }
    P.path = path; P.then = then || null; P.seg = null; $("tool").innerHTML = "";
  }
  const goThen = (x, y, fn) => goTo(x, y, fn);
  petBox.querySelector(".tool").id = "tool";
  pe.addEventListener("click", (e) => {
    e.stopPropagation(); if (P.path.length) return;
    P.gen++; anim(pick(["wave", "love", "hop", "dance"])); say(pick(["Hallo! 👋", "Schön hier!", "Hihi!", "♡", "Lass uns was erleben!"]));
    for (let k = 0; k < 5; k++) { const h = document.createElement("span"); h.className = "pet-fx"; h.textContent = "❤"; h.style.setProperty("--dx", rnd(-3, 3) + "rem"); h.style.setProperty("--dy", -rnd(2.5, 5) + "rem"); h.style.animationDelay = k * 70 + "ms"; pe.appendChild(h); setTimeout(() => h.remove(), 1400); }
    hold(2400);
  });
  function stepPet(dt) {
    if (!P.path.length) return;
    const q = P.path[0], dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy), sp = 125 * dt;
    if (P.seg !== q) { P.seg = q; if (Math.abs(dx) > Math.abs(dy) * 0.8) anim("walk", dx < 0); else anim(dy > 0 ? "walkdown" : "walkup"); }
    if (d <= sp) { P.x = q.x; P.y = q.y; P.path.shift(); if (!P.path.length) { anim("idle"); const f = P.then; P.then = null; if (f) f(); } }
    else { P.x += (dx / d) * sp; P.y += (dy / d) * sp; }
    placePet(); dust(dt);
  }
  function dust(dt) { if ((P.dust -= dt) <= 0 && !reduce) { P.dust = 0.32; const u = document.createElement("div"); u.className = "dust"; u.style.left = P.x + rnd(-8, 8) + "px"; u.style.top = P.y - 2 + "px"; fx.appendChild(u); setTimeout(() => u.remove(), 750); } }

  // ---------- Effekte ----------
  function floatAt(x, y, html) { const d = document.createElement("div"); d.className = "wfloat"; d.innerHTML = html; d.style.left = x + "px"; d.style.top = y + "px"; fx.appendChild(d); setTimeout(() => d.remove(), 1450); }
  function sparks(x, y, n) { for (let k = 0; k < (n || 8); k++) { const s = document.createElement("div"); s.className = "wspark"; const a = (k / (n || 8)) * Math.PI * 2, r = rnd(30, 70); s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--dx", Math.cos(a) * r + "px"); s.style.setProperty("--dy", Math.sin(a) * r - 24 + "px"); fx.appendChild(s); setTimeout(() => s.remove(), 950); } }
  function waterArc(x0, y0, x1, y1) { for (let k = 0; k < 9; k++) { const d = document.createElement("div"); d.className = "drop"; fx.appendChild(d); const tx = x1 + rnd(-34, 34), ty = y1 + rnd(-8, 8), fr = []; for (let s = 0; s <= 10; s++) { const t = s / 10; fr.push({ transform: `translate(${x0 + (tx - x0) * t}px, ${y0 + (ty - y0) * t - Math.sin(Math.PI * t) * 40}px)`, opacity: s === 10 ? 0 : 1 }); } d.animate(fr, { duration: 560, delay: 250 + k * 80, fill: "both" }).onfinish = () => d.remove(); } }
  const CAN = `<svg viewBox="0 0 60 44"><g class="tilt"><path d="M14 14 L42 14 L40 40 L16 40Z" fill="#7d8ca5" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M14 20 h28" stroke="#55647c" stroke-width="2"/><path d="M15 16 Q4 8 8 30" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><path d="M41 30 L56 14" stroke="#7d8ca5" stroke-width="5" stroke-linecap="round"/></g></svg>`;

  // ---------- Inventar ----------
  const ITEMS = [["blume", "Wildblumen"], ["holz", "Holz"], ["pilz", "Pilze"], ["beere", "Beeren"], ["fisch", "Fische"], ["ernte", "Ernte"]];
  function renderInv(bump) { $("inv").innerHTML = ITEMS.filter(([k]) => G.seen[k]).map(([k, l]) => `<span class="chip${bump === k ? " bump" : ""}" title="${l}">${ICON[k]}${G.inv[k] || 0}</span>`).join("") + (profile.name ? avatarHTML(profile, "2.6rem") : ""); }
  function gain(k, n, x, y) { G.inv[k] = (G.inv[k] || 0) + n; G.seen[k] = 1; renderInv(k); floatAt(x, y, `+${n}${ICON[k]}`); }

  // ---------- Aufgaben ----------
  const QUESTS = [
    { t: "Ein neuer Anfang", text: `Willkommen in deinem kleinen Garten, ${you}! Neben dem Häuschen sind Beete. Tipp auf eins und pflanz etwas.`, goals: [["plant", 1, "Etwas pflanzen"]], reward: `Schön! Jetzt braucht die Pflanze noch Wasser.` },
    { t: "Wasser marsch", text: `Tipp nochmal aufs Beet, dann holt ${petName} die Gießkanne.`, goals: [["water", 1, "Ein Beet gießen"]], reward: "Jetzt wächst es von ganz allein. Schau dich solange um!" },
    { t: "Blumen für die Fenster", text: "Oben auf der Wiese blühen Wildblumen. Pflück ein paar für die Blumenkästen am Häuschen.", goals: [["flower", 5, "Wildblumen pflücken"]], reward: "Wie hübsch! Dafür gibt es Karotten-Samen.", seeds: ["karotte"], change: "vase" },
    { t: "Erste Ernte", text: "Ernte dreimal etwas aus deinen Beeten.", goals: [["harvest", 3, "Im Garten ernten"]], reward: "Du hast eine Gartenschere gefunden! Damit ist der Weg in den Wald frei.", change: "forest" },
    { t: "Holz für die Brücke", text: "Die Brücke zum Teich ist kaputt. Im Wald liegen Äste. Auch wenn du an Bäumen rüttelst, fällt manchmal einer runter.", goals: [["wood", 6, "Äste sammeln"]], reward: "Die Brücke ist repariert! Und an den Wegen leuchten jetzt Laternen.", change: "bridge" },
    { t: "Angelglück", text: "Am Teich gibt es einen kleinen Steg. Probier mal zu angeln!", goals: [["fish", 3, "Fische angeln"]], reward: "Petri Heil! Hier sind Sonnenblumen- und Erdbeer-Samen. Und schau mal auf den Teich …", seeds: ["sonnenblume", "erdbeere"], change: "ducks" },
    { t: "Waldpicknick", text: "Für ein Picknick brauchst du Beeren und Pilze aus dem Wald.", goals: [["berry", 5, "Beeren pflücken"], ["mushroom", 3, "Pilze sammeln"]], reward: "Das Lagerfeuer im Wald brennt jetzt. Lavendel-Samen gibt es auch!", seeds: ["lavendel"], change: "fire" },
    { t: "Am Lagerfeuer", text: "Setz dich ans Lagerfeuer und röste Marshmallows.", goals: [["camp", 1, "Am Lagerfeuer sitzen"]], reward: "Gemütlich! Am Häuschen und am Gartenzaun hängen jetzt Lichterketten. Und Vergissmeinnicht-Samen!", seeds: ["vergissmeinnicht"], change: "lights" },
    { t: "Sonnenschein", text: "Pflanze eine Sonnenblume und ernte sie.", goals: [["harvest_sonnenblume", 1, "Sonnenblume ernten"]], reward: "Strahlend! Hier sind Kürbis-Samen.", seeds: ["kuerbis"] },
    { t: "Fortsetzung folgt", text: "Im Süden ist das Tor noch zu. Dahinter wartet eine Obstwiese … bald geht es weiter!", goals: [], end: true }
  ];
  const Q = () => QUESTS[Math.min(G.q, QUESTS.length - 1)];
  const prog = (gl) => Math.min(gl[1], (G.cnt[gl[0]] || 0) - (G.qBase[gl[0]] || 0));
  function startQuest() { G.qBase = {}; Q().goals.forEach((gl) => (G.qBase[gl[0]] = G.cnt[gl[0]] || 0)); }
  if (!Object.keys(G.qBase).length && G.q === 0 && !G.cnt.plant) startQuest();
  function renderQuest(isNew) {
    const q = Q(), el = $("quest");
    el.innerHTML = `<div class="k">${q.end ? "Bald" : "Aufgabe"}</div><h3>${q.t}</h3>` + (q.goals.length ? q.goals.map((gl) => { const p = prog(gl); return `<div class="goal${p >= gl[1] ? " done" : ""}"><span>${gl[2]}</span><span class="bar"><i style="width:${(p / gl[1]) * 100}%"></i></span><span>${p}/${gl[1]}</span></div>`; }).join("") : `<div class="goal">${q.text}</div>`);
    if (isNew) { el.classList.remove("new"); void el.offsetWidth; el.classList.add("new"); }
  }
  let questBusy = false;
  function ev(name, n) { G.cnt[name] = (G.cnt[name] || 0) + (n || 1); renderQuest(); const q = Q(); if (!questBusy && !q.end && q.goals.every((gl) => prog(gl) >= gl[1])) { questBusy = true; setTimeout(questDone, 1300); } }
  function questDone() {
    const q = Q();
    openSheet(`<div class="lvup"><div class="sub" style="margin:0">Aufgabe erledigt</div><div class="big" style="font-size:clamp(2rem,6vw,3.2rem)">${q.t}</div><div class="petbox">${petEl(myPet, "cheer")}</div><div class="letter" style="text-align:left">${q.reward}</div><div class="row"><button class="g-btn pink" id="qok">Weiter</button></div></div>`);
    const go = () => { closeSheet(); bg.onclick = (e) => { if (e.target === bg) closeSheet(); }; (q.seeds || []).forEach((s) => { if (!G.seeds.includes(s)) G.seeds.push(s); }); applyChange(q.change, () => { G.q++; startQuest(); G.mail = 1; draw(mailbox, "pop"); renderQuest(true); questBusy = false; save(); toast("Neue Aufgabe! ✉️"); }); };
    $("qok").onclick = go; bg.onclick = (e) => { if (e.target === bg) go(); };
  }
  function questSheet() {
    const q = Q(), done = QUESTS.slice(0, G.q).map((x) => `✓ ${x.t}`).join("<br>");
    openSheet(head("Aufgaben", `Brief ${Math.min(G.q + 1, QUESTS.length)} von ${QUESTS.length}`) + `<div class="letter"><h3>${q.t}</h3>${q.text}${q.goals.length ? `<div class="goals">${q.goals.map((gl) => `<div>${prog(gl) >= gl[1] ? "✓" : "○"} ${gl[2]}: ${prog(gl)}/${gl[1]}</div>`).join("")}</div>` : ""}</div>` + (done ? `<div class="done-list">${done}</div>` : ""));
  }
  $("quest").onclick = questSheet; $("questBtn").onclick = questSheet;
  let camGoal = null;
  function cinematic(x, y, fn, done) { camGoal = { x, y }; setTimeout(() => { fn(); setTimeout(() => { camGoal = null; if (done) done(); }, 1900); }, 1300); }
  function applyChange(c, done) {
    if (!c) return done();
    if (c === "vase") return cinematic(house.x, house.y - 80, () => { G.flags.vase = 1; draw(house, "pop"); sparks(house.x - 90, house.y - 70, 10); sparks(house.x + 90, house.y - 70, 10); }, done);
    if (c === "forest") return cinematic(bramble.x, bramble.y - 30, () => { G.flags.forest = 1; bramble.el.classList.add("poof"); sparks(bramble.x, bramble.y - 30, 14); setTimeout(() => { bramble.hidden = true; draw(bramble); buildGrid(); }, 700); }, done);
    if (c === "bridge") return cinematic(bridge.cx, BR.ost.y, () => { G.inv.holz = Math.max(0, (G.inv.holz || 0) - 6); renderInv(); G.flags.bridge = 1; draw(bridge, "pop"); sparks(bridge.cx, BR.ost.y, 16); lanterns.forEach((l, k) => setTimeout(() => { l.hidden = false; draw(l, "pop"); }, 200 + k * 160)); buildGrid(); renderGlows(); }, done);
    if (c === "ducks") return cinematic(BR.steg.x + 120, BR.steg.y1, () => { G.flags.ducks = 1; ducks.forEach((d) => { d.hidden = false; draw(d, "pop"); }); sparks(BR.steg.x + 120, BR.steg.y1 + 20, 12); }, done);
    if (c === "fire") return cinematic(fire.x, fire.y - 30, () => { G.flags.fire = 1; draw(fire, "pop"); sparks(fire.x, fire.y - 30, 14); renderGlows(); }, done);
    if (c === "lights") return cinematic(strl.x, strl.y, () => { G.flags.lights = 1; strl.hidden = false; draw(strl, "pop"); draw(house, "pop"); sparks(strl.x, strl.y - 20, 16); renderGlows(); }, done);
    done();
  }

  // ---------- Beete ----------
  function bedOverlay(i) { const b = G.beds[i]; return `<div class="thirst" style="left:76px;top:-6px;right:auto">${DROP}</div><div class="pbar" style="left:22px;top:${92}px;width:60px;right:auto;bottom:auto"><i style="width:${Math.round(b.g * 100)}%"></i></div>`; }
  function bedState(i) {
    const o = beds[i], b = G.beds[i], wet = !!b.w || raining;
    if (o.pxWet !== wet) { o.pxWet = wet; draw(o); }
    const el = o.el;
    el.classList.toggle("grow", !!b.t && b.g < 1); el.classList.toggle("ripe", !!b.t && b.g >= 1);
    el.classList.toggle("wet", wet); el.classList.toggle("dry", !wet);
    el.classList.toggle("hint", (G.q === 0 && i === G.beds.findIndex((x) => !x.t)) || (G.q === 1 && !!b.t && !b.w));
  }
  function redrawBed(i, pop) { const o = beds[i]; o.pxWet = undefined; bedState(i); if (pop) draw(o, "pop"); }
  const bedStand = (i) => ({ x: beds[i].x, y: beds[i].y + 26 });
  function bedTap(i) {
    const b = G.beds[i], pl = b.t && plantById(b.t), s = bedStand(i), o = beds[i];
    if (!b.t) return seedSheet(i);
    if (b.g >= 1) return goThen(s.x, s.y, () => { anim("hop"); hold(900); setTimeout(() => harvest(i), 350); });
    if (!b.w && !raining) return goThen(s.x, s.y, () => {
      anim("walkup"); $("tool").innerHTML = CAN; waterArc(P.x + 20, P.y - 70, o.x, o.y - 50);
      setTimeout(() => { b.w = 1; bedState(i); ev("water"); }, 900);
      hold(1300, () => { $("tool").innerHTML = ""; anim("cheer"); hold(1000); });
    });
    say(`${pl.name}: noch ${Math.ceil((1 - b.g) * GROW[b.t])} s 🌱`, 1800);
  }
  function seedSheet(i) {
    openSheet(head("Was pflanzen?", "Tipp auf einen Samen. " + petName + " läuft dann hin.") + `<div class="cards">${PLANTS.map((p) => { const ok = G.seeds.includes(p.id); return `<button class="card3" data-id="${p.id}" ${ok ? "" : "disabled"}><span class="pic">${plantSVG(p.id, 4)}</span><b class="${p.name.length > 12 ? "long" : ""}">${ok ? p.name : "???"}</b><small>${ok ? `wächst ${GROW[p.id]} s` : "Samen fehlen noch"}</small></button>`; }).join("")}</div>`);
    sheet.querySelectorAll(".card3[data-id]").forEach((c) => (c.onclick = () => { closeSheet(); const s = bedStand(i), id = c.dataset.id; goThen(s.x, s.y, () => { anim("think"); hold(900, () => { anim("hop"); hold(700); }); setTimeout(() => { if (G.beds[i].t) return; G.beds[i] = { t: id, g: 0, w: raining ? 1 : 0 }; redrawBed(i, true); sparks(beds[i].x, beds[i].y - 40, 8); ev("plant"); save(); }, 600); }); }));
  }
  function harvest(i) {
    const b = G.beds[i]; if (!b.t || b.g < 1) return;
    const id = b.t; G.beds[i] = { t: null, g: 0, w: 0 }; const o = beds[i]; redrawBed(i); sparks(o.x, o.y - 50, 12);
    G.inv.ernte = (G.inv.ernte || 0) + 1; G.seen.ernte = 1; renderInv("ernte");
    floatAt(o.x, o.y - 90, `+1 <span style="display:inline-block;width:34px">${plantSVG(id, 4)}</span>`);
    ev("harvest"); ev("harvest_" + id); save();
  }

  // ---------- Sammeln ----------
  const RESPAWN = { wild: [45, 80], mush: [60, 100], stick: [50, 90], berry: [50, 80] };
  function collectTap(o) {
    if (o.kind === "berry" && G.picked[o.cid]) { goThen(o.x - 50, o.y + 10, () => { face(o.x); say("Die Beeren wachsen noch nach …", 2000); hold(2000); }); return; }
    const sx = o.x + (P.x < o.x ? -1 : 1) * (o.kind === "berry" ? 56 : 30);
    goThen(sx, o.y + 6, () => {
      face(o.x); anim("hop");
      setTimeout(() => {
        if (G.picked[o.cid] && o.kind !== "berry") return;
        G.picked[o.cid] = rnd(...RESPAWN[o.kind]);
        if (o.kind === "berry") { draw(o); gain("beere", 3, o.x, o.y - 70); ev("berry", 3); }
        else { o.el.classList.add("picked"); setTimeout(() => { o.hidden = true; draw(o); }, 600); if (o.kind === "wild") { gain("blume", 1, o.x, o.y - 60); ev("flower"); } if (o.kind === "mush") { gain("pilz", 1, o.x, o.y - 50); ev("mushroom"); } if (o.kind === "stick") { gain("holz", 1, o.x, o.y - 40); ev("wood"); } }
        sparks(o.x, o.y - 20, 6); save();
      }, 350);
      hold(1000);
    });
  }
  function shakeTree(o) {
    goThen(o.x + (P.x < o.x ? -50 : 50), o.y + 18, () => {
      face(o.x); anim("hop");
      const crown = o.el.querySelector(".crown"); if (crown) crown.animate([{ transform: "skewX(0)" }, { transform: "skewX(-5deg)" }, { transform: "skewX(4deg)" }, { transform: "skewX(-2deg)" }, { transform: "skewX(0)" }], { duration: 700 });
      for (let k = 0; k < 4; k++) setTimeout(() => leaf(o.x + rnd(-40, 40), o.y - rnd(90, 140)), k * 120);
      if (islandAt(o.x, o.y) === "wald" && Math.random() < 0.35) setTimeout(() => { gain("holz", 1, o.x, o.y - 60); ev("wood"); save(); }, 500);
      else if (Math.random() < 0.15) setTimeout(() => say(pick(["Nur Blätter 🍃", "Raschel raschel!", "Ein Vogel? Nein …"]), 1600), 500);
      hold(1200);
    });
  }
  function leaf(x, y) { const l = document.createElement("div"); l.className = "leaf"; l.style.left = x + "px"; l.style.top = y + "px"; if (Math.random() < 0.3) l.style.background = "#eeb6b7"; fx.appendChild(l); setTimeout(() => l.remove(), 7200); }

  // ---------- Steg, Lagerfeuer, Haus ----------
  const FISH = ["Stichling", "Goldfisch", "Forelle", "kleinen Karpfen", "Barsch"];
  function fishTap() {
    if (!G.flags.bridge && islandAt(P.x, P.y) !== "see") { say("Zum Steg komme ich erst, wenn die Brücke heil ist.", 2400); return; }
    goThen(DOCKSPOT.x, DOCKSPOT.y, () => { anim("fish", false); P.busy = true; hold(7600, () => { if (Math.random() < 0.12) { say("Nur ein alter Stiefel 👢", 2200); anim("cry"); hold(2000); return; } gain("fisch", 1, P.x, P.y - 110); ev("fish"); say(`Ein ${pick(FISH)}!`, 2000); anim("cheer"); hold(1600); save(); }); });
  }
  function campTap() { if (!G.flags.fire) { face(fire.x); say("Das Feuer ist aus. Vielleicht später …", 2400); hold(2400); return; } anim("camp", false); hold(10000, () => { ev("camp"); anim("love"); hold(1800); save(); }); }
  function houseTap() {
    anim("walkup");
    if (night > 0.55) { say("Gute Nacht … 💤", 1500); setTimeout(() => { const f = $("fade"); f.textContent = "Gute Nacht …"; f.classList.add("on"); setTimeout(() => { G.tod = 0.03; skyUpdate(); f.textContent = "Guten Morgen! ☀️"; setTimeout(() => { f.classList.remove("on"); anim("wave"); hold(1800); }, 1200); }, 1600); }, 900); return; }
    say("Bald kann ich hier rein! 🏡", 2200); hold(2200);
  }
  buildGrid();

  // ---------- Tag & Nacht, Regen ----------
  const SKYN = [[0, 0.25], [0.08, 0], [0.62, 0], [0.7, 0.4], [0.76, 1], [0.95, 1], [1, 0.25]];
  function skyUpdate() {
    let k = 0; while (SKYN[k + 1][0] < G.tod) k++;
    const a = SKYN[k], b = SKYN[k + 1]; night = a[1] + ((b[1] - a[1]) * (G.tod - a[0])) / (b[0] - a[0]);
    document.documentElement.style.setProperty("--night", night.toFixed(3)); document.documentElement.style.setProperty("--rain", raining ? 1 : 0);
    const dark = night > 0.01 || raining; if (veil.style.display !== (dark ? "" : "none")) { veil.style.display = dark ? "" : "none"; glows.style.display = night > 0.01 ? "" : "none"; }
    const on = night > 0.3; if (lampsOn !== on) { lampsOn = on; lanterns.forEach((l) => l.el && draw(l)); }
    const isN = night > 0.5;
    if ($("clock").dataset.n !== String(isN)) { $("clock").dataset.n = isN; $("clock").innerHTML = isN ? `<svg viewBox="0 0 40 40"><path d="M26 6 A15 15 0 1 0 35 27 A12 12 0 1 1 26 6Z" fill="#fbf2d8" stroke="${LN}" stroke-width="2.2" stroke-linejoin="round"/></svg>` : `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#fbe3a6" stroke="${LN}" stroke-width="2.2"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<path d="M20 5 L20 8" stroke="${LN}" stroke-width="2.2" stroke-linecap="round" transform="rotate(${r} 20 20)"/>`).join("")}</svg>`; $("clock").style.background = isN ? "#475469" : ""; }
  }
  $("rain").innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${(i * 1.31) % 104}%;animation-duration:${0.55 + (i % 5) * 0.08}s;animation-delay:${-(i % 13) * 0.07}s"></i>`).join("");
  function startRain() { raining = true; rainLeft = 25; $("rain").classList.add("on"); G.beds.forEach((b, i) => { if (b.t) b.w = 1; bedState(i); }); toast("Es regnet – alle Beete werden gegossen ☔"); }
  function stopRain() { raining = false; $("rain").classList.remove("on"); G.beds.forEach((_, i) => bedState(i)); }

  // ---------- Schmetterlinge, Enten, Boot, Tiere ----------
  const bfl = [["rosa", "wiese"], ["blau", "wiese"], ["gelb", "hof"], ["weiss", "see"], ["rosa", "see"], ["gelb", "ruine"]].map(([c, k]) => { const o = ISL[k], box = [o.x - o.rx * 0.8, o.y - o.ry * 0.8, o.x + o.rx * 0.8, o.y + o.ry * 0.6]; const el = document.createElement("div"); el.className = "bfly px pxa"; const a = ART.butterfly(c); a.c.forEach((f, i) => { const cv = f.cloneNode(); cv.getContext("2d").drawImage(f, 0, 0); if (i) cv.style.visibility = "hidden"; el.appendChild(cv); }); fx.appendChild(el); const b = { el, x: rnd(box[0], box[2]), y: rnd(box[1], box[3]), box }; el.style.left = b.x + "px"; el.style.top = b.y + "px"; return b; });
  setInterval(() => bfl.forEach((b) => { const cs = b.el.children, k = tickF % 2; cs[0].style.visibility = k ? "hidden" : "visible"; cs[1].style.visibility = k ? "visible" : "hidden"; }), 160);
  function flutter(b) {
    if (reduce) return;
    const fl = COLLECT.filter((o) => o.kind === "wild" && !o.hidden && o.x > b.box[0] && o.x < b.box[2] && o.y > b.box[1] && o.y < b.box[3]);
    let tx, ty, land = false;
    if (fl.length && Math.random() < 0.4) { const o = pick(fl); tx = o.x; ty = o.y - 30; land = true; } else { tx = rnd(b.box[0], b.box[2]); ty = rnd(b.box[1], b.box[3]); }
    const d = Math.hypot(tx - b.x, ty - b.y), dur = Math.max(2, d / 60);
    b.el.classList.toggle("flip", tx < b.x); b.el.style.transition = `left ${dur}s ease-in-out, top ${dur}s ease-in-out, opacity 2s`; b.x = tx; b.y = ty; b.el.style.left = tx + "px"; b.el.style.top = ty + "px"; b.el.style.opacity = night > 0.6 ? 0 : 1;
    setTimeout(() => setTimeout(() => flutter(b), land ? rnd(3000, 6000) : rnd(300, 1500)), dur * 1000);
  }
  bfl.forEach((b, i) => setTimeout(() => flutter(b), i * 700));
  function waterNear(x, y, r) { for (let n = 0; n < 40; n++) { const a = rnd(0, Math.PI * 2), d = rnd(0, r), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7; if (!Object.values(ISL).some((o) => inPoly(shape(o, 40), px, py)) && !(Math.abs(px - BR.steg.x) < 50 && py < BR.steg.y1 + 30)) return [px, py]; } return [x, y]; }
  function duckSwim() { if (G.flags.ducks && !reduce) ducks.forEach((d) => { const [x, y] = waterNear(BR.steg.x + 140, BR.steg.y1, 200); d.flipx = x < d.x; d.x = x; d.y = y; draw(d); }); setTimeout(duckSwim, rnd(4500, 7000)); }
  setTimeout(duckSwim, 1500);
  function sailAway() { if (!reduce) { const [x, y] = waterNear(2150, 2150, 380); sail.el.style.transition = "left 22s ease-in-out, top 22s ease-in-out"; sail.flipx = x < sail.x; sail.x = x; sail.y = y; draw(sail); } setTimeout(sailAway, 24000); }
  setTimeout(sailAway, 2000);
  function roam(a) {
    if (!reduce && a.o.el && !a.o.el.classList.contains("off")) {
      let tx, ty; for (let n = 0; n < 30; n++) { const ang = rnd(0, Math.PI * 2), d = rnd(60, 240); tx = a.o.x + Math.cos(ang) * d; ty = a.o.y + Math.sin(ang) * d * 0.6; const [cx, cy] = cellOf(tx, ty); if (inIsl(a.isl, tx, ty, true) && free(cx, cy) && Math.hypot(tx - P.x, ty - P.y) > 90) break; tx = null; }
      if (tx != null) {
        const d = Math.hypot(tx - a.o.x, ty - a.o.y), dur = d / a.speed, el = a.o.el;
        a.o.flipx = tx < a.o.x; a.o.moving = true; a.mv = { t0: performance.now(), dur: dur * 1000, y0: a.o.y, y1: ty };
        el.style.transition = `left ${dur}s linear, top ${dur}s linear`; a.o.x = tx; a.o.y = ty; draw(a.o); el.style.zIndex = Math.round(a.mv.y0);
        setTimeout(() => { a.o.moving = false; a.mv = null; el.style.transition = "none"; draw(a.o); }, dur * 1000);
        setTimeout(() => roam(a), dur * 1000 + rnd(2500, 7000)); return;
      }
    }
    setTimeout(() => roam(a), rnd(3000, 6000));
  }
  ANIMALS.forEach((a, i) => setTimeout(() => roam(a), 1500 + i * 700));
  ANIMALS.forEach((a) => { a.o.tap = () => { const o = a.o; goThen(o.x + (P.x < o.x ? -70 : 70), o.y + 6, () => { face(o.x); anim("wave"); say({ deer: "Hallo, kleines Reh! 🦌", boar: "Huch, ein Wildschwein!", rabbit: "Hopp hopp 🐰", raccoon: "Was machst du denn hier?", bird: "Piep piep!" }[o.kind] || "Hallo!", 2000); hold(2000); }); }; draw(a.o); });
  function ambientLeaves() { if (!reduce) { const vis = trees.filter((t) => Math.abs(t.x - cam.x) < vw() / S / 2 && Math.abs(t.y - cam.y) < vh() / S / 2); if (vis.length) { const t = pick(vis); leaf(t.x + rnd(-30, 30), t.y - rnd(90, 140)); } } setTimeout(ambientLeaves, rnd(3000, 7000)); }
  setTimeout(ambientLeaves, 3000);
  // Windhauch: Kronen wiegen sich nacheinander
  function gust() {
    if (!reduce && !document.hidden) { const dir = Math.random() < 0.5 ? 1 : -1, l = cam.x - vw() / S / 2, wdt = vw() / S, k = rnd(0.7, 1.3);
      for (const o of trees.concat(E.filter((q) => q.kind === "bush" || q.kind === "berry"))) { if (!o.el || o.hidden || o.el.classList.contains("off")) continue; const crown = o.el.querySelector(".crown"); if (!crown) continue; const u = clamp((o.x - l) / wdt, 0, 1), delay = (dir > 0 ? u : 1 - u) * 1400, amp = 2.2 * k * dir; crown.animate([{ transform: "skewX(0)" }, { transform: `skewX(${-amp}deg)` }, { transform: `skewX(${amp * 0.45}deg)` }, { transform: "skewX(0)" }], { duration: 2200, delay, easing: "ease-in-out" }); } }
    setTimeout(gust, rnd(5000, 9000));
  }
  setTimeout(gust, 2500);

  // ---------- Kamera & Eingabe ----------
  const vw = () => view.clientWidth, vh = () => view.clientHeight;
  let S = 1, BASE = 1, Z = 1, zBackT = 0; const cam = { x: P.x, y: P.y - 50 };
  const vel = { x: 0, y: 0 };
  function scale() { const b = clamp(Math.min(vw() / 720, vh() / 520), 0.95, 1.9), dpr = devicePixelRatio || 1, n = Math.max(1, Math.round(PXW * b * dpr)); BASE = n / (PXW * dpr); S = BASE * Z; }
  function clampCam() { const hw = vw() / S / 2, hh = vh() / S / 2; cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); cam.y = clamp(cam.y, Math.min(hh, H / 2), Math.max(H - hh, H / 2)); }
  function applyCam() { clampCam(); world.style.transform = `translate3d(${Math.round(vw() / 2 - cam.x * S)}px, ${Math.round(vh() / 2 - cam.y * S)}px, 0) scale(${S.toFixed(4)})`; }
  function setZoom(z) { Z = clamp(z, 0.38, 1.35); zBackT = 1.3; scale(); }
  scale(); addEventListener("resize", () => { scale(); applyCam(); });
  const ptrs = new Map(); let down = null, pinch = null;
  const pd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  view.addEventListener("pointerdown", (e) => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; pinch = { d: pd(a, b) || 1, z: Z }; down = null; } else down = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }; });
  view.addEventListener("pointermove", (e) => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom((pinch.z * pd(a, b)) / pinch.d); return; } if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) down.moved = true; });
  function endPtr(e, cancel) {
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) { pinch = null; down = null; } return; }
    if (!down || down.id !== e.pointerId) return; const d = down; down = null;
    if (cancel || d.moved || e.target.closest(".pet")) return;
    const sp = e.target.closest(".sp.tap"); if (sp) { const o = E[+sp.dataset.i]; if (o && o.tap) { o.tap(); return; } }
    const r = view.getBoundingClientRect(), wx = cam.x + (e.clientX - r.left - vw() / 2) / S, wy = cam.y + (e.clientY - r.top - vh() / 2) / S;
    const m = document.createElement("div"); m.className = "tapmark"; m.style.left = wx + "px"; m.style.top = wy + "px"; fx.appendChild(m); setTimeout(() => m.remove(), 650);
    goTo(wx, wy);
  }
  view.addEventListener("pointerup", (e) => endPtr(e)); view.addEventListener("pointercancel", (e) => endPtr(e, true));
  view.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(Z * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  let lastTouchEnd = 0;
  document.addEventListener("touchend", (e) => { const now = Date.now(); if (now - lastTouchEnd < 350 && !e.target.closest(".sheet")) e.preventDefault(); lastTouchEnd = now; }, { passive: false });
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });
  const keys = { up: 0, down: 0, left: 0, right: 0 };
  const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
  const sheetOpen = () => bg.classList.contains("open");
  addEventListener("keydown", (e) => { if (sheetOpen()) return; if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = 1; e.preventDefault(); } else if ((e.key === " " || e.key === "Enter" || e.key === "e") && !e.repeat) { e.preventDefault(); act(); } });
  addEventListener("keyup", (e) => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = 0; });
  addEventListener("blur", () => Object.keys(keys).forEach((k) => (keys[k] = 0)));
  document.querySelectorAll("#dpad [data-k]").forEach((btn) => { const k = btn.dataset.k, on = (e) => { e.preventDefault(); keys[k] = 1; btn.classList.add("on"); try { btn.setPointerCapture(e.pointerId); } catch (_) {} }, off = () => { keys[k] = 0; btn.classList.remove("on"); }; btn.addEventListener("pointerdown", on); btn.addEventListener("pointerup", off); btn.addEventListener("pointercancel", off); btn.addEventListener("lostpointercapture", off); btn.addEventListener("contextmenu", (e) => e.preventDefault()); });
  function act() {
    let best = null, bd = 140;
    for (const o of E) { if (!o.tap || o.hidden || !o.el || o.el.classList.contains("off")) continue; const d = Math.hypot(o.x - P.x, (o.y - P.y) * 1.3); if (d < bd) { bd = d; best = o; } }
    if (best) best.tap(); else { anim(pick(["look", "hop", "think"])); say(pick(["Hier ist nichts …", "Hm?", "🤔"]), 1400); hold(1400); }
  }
  $("actBtn").addEventListener("click", act);
  let keyWalk = false;
  function moveByKeys(dt) {
    const dx = keys.right - keys.left, dy = keys.down - keys.up;
    if (!dx && !dy) { if (keyWalk) { keyWalk = false; anim("idle"); } return false; }
    if (P.path.length || P.busy || !keyWalk) { P.path = []; P.then = null; P.gen++; P.busy = false; clearTimeout(holdT); $("tool").innerHTML = ""; }
    const len = Math.hypot(dx, dy), sp = 140 * dt, nx = P.x + (dx / len) * sp, ny = P.y + (dy / len) * sp;
    const ok = (x, y) => { const [cx, cy] = cellOf(x, y); return free(cx, cy); };
    if (ok(nx, ny)) { P.x = nx; P.y = ny; } else if (dx && ok(nx, P.y)) P.x = nx; else if (dy && ok(P.x, ny)) P.y = ny;
    const a = Math.abs(dx) >= Math.abs(dy) ? "walk" : dy > 0 ? "walkdown" : "walkup";
    anim(a, a === "walk" && dx < 0); keyWalk = true; placePet(); dust(dt);
    return true;
  }

  // ---------- Takt ----------
  let last = performance.now(), saveIn = 4;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden) {
      if (!moveByKeys(dt)) stepPet(dt);
      if (zBackT > 0) zBackT -= dt; else if (Z !== 1 && !pinch) { Z += (1 - Z) * Math.min(1, dt * 2.6); if (Math.abs(1 - Z) < 0.003) Z = 1; scale(); }
      const tgt = camGoal || { x: P.x, y: P.y - 50 }, k = Math.min(1, dt * (camGoal ? 2.2 : 6)); cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k;
      applyCam();
      for (const a of ANIMALS) { const m = a.mv; if (!m || !a.o.el) continue; const t = Math.min(1, (now - m.t0) / m.dur), z = Math.round(m.y0 + (m.y1 - m.y0) * t); if (a.o.el.style.zIndex !== String(z)) a.o.el.style.zIndex = z; }
      tick(dt);
    }
    requestAnimationFrame(frame);
  }
  let tickAcc = 0;
  function cull() { const hw = vw() / S / 2 + 260, hh = vh() / S / 2 + 260, l = cam.x - hw, r = cam.x + hw, t = cam.y - hh, b = cam.y + hh + 200; for (const o of E) if (o.el) { const on = o.x + o.w > l && o.x - o.w < r && o.y + 60 > t && o.y - (o.hh || 100) < b; if (o.el.classList.contains("off") === on) o.el.classList.toggle("off", !on); } }
  function tick(dt) {
    tickAcc += dt; if (tickAcc < 0.2) return; const d = tickAcc; tickAcc = 0;
    G.tod = (G.tod + d / DAY) % 1; skyUpdate();
    if (!raining) { if ((G.rainIn -= d) <= 0) { G.rainIn = rnd(320, 520); startRain(); } } else if ((rainLeft -= d) <= 0) stopRain();
    G.beds.forEach((b, i) => { if (!b.t || b.g >= 1 || !(b.w || raining)) return; const st = stageOf(b.g); b.g = Math.min(1, b.g + d / GROW[b.t]); if (stageOf(b.g) !== st) { redrawBed(i, true); if (b.g >= 1) sparks(beds[i].x, beds[i].y - 60, 8); } else { const bar = beds[i].el.querySelector(".pbar i"); if (bar) bar.style.width = Math.round(b.g * 100) + "%"; } });
    cull();
    COLLECT.forEach((o) => { if (G.picked[o.cid] > 0 && (G.picked[o.cid] -= d) <= 0) { delete G.picked[o.cid]; o.hidden = false; draw(o, "respawn"); } });
    if (!P.path.length && !P.busy) { P.idle += d; if (P.idle > 9) { P.idle = 0; const a = night > 0.7 ? pick(["sleep", "yawn", "look"]) : pick(["look", "yawn", "think", "hop", "love", "wave", "dance"]); petPlay(pe, a); P.anim = a; setTimeout(() => { if (!P.path.length && !P.busy && P.anim === a) anim("idle"); }, a === "sleep" ? 7000 : 3000); } }
    if ((saveIn -= d) <= 0) { saveIn = 4; save(); }
  }

  // ---------- Start ----------
  { const [cx, cy] = cellOf(P.x, P.y); if (!free(cx, cy)) { const f = fresh(); P.x = f.x; P.y = f.y; cam.x = P.x; cam.y = P.y - 50; } }
  placePet(); renderInv(); renderQuest(); skyUpdate(); G.beds.forEach((_, i) => bedState(i)); applyCam(); cull();
  anim("wave"); hold(1800);
  if (G.q === 0 && !G.cnt.plant) setTimeout(() => say(`Hallo ${profile.name || ""}! Tipp irgendwo hin, dann laufe ich los.`.replace("  ", " "), 4200), 700);
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) save(); });
  addEventListener("pagehide", save);
  window.__welt = { BR, ISL, inBridge, segDist, onLandInner: (x, y, m) => Object.values(ISL).some((o) => inPoly(shape(o, -m), x, y)), grid: () => grid, GW, GH, CELL, G, P, cam, goTo, setTod: (t) => { G.tod = t; skyUpdate(); }, startRain, ev, beds, E, buildGrid, save, jump: (x, y) => { P.x = x; P.y = y; placePet(); cam.x = x; cam.y = y - 50; } };
})();
