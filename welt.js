// Offene Welt: Begleiter läuft per Tippen herum, sammelt, gärtnert, angelt. Aufgaben verändern die Welt.
// Zeit läuft nur, solange gespielt wird (Seite sichtbar).
(function () {
  const $ = (id) => document.getElementById(id);
  const LN = "#5e4131";
  const W = 3200, H = 2600, CELL = 20, GW = W / CELL, GH = H / CELL, DAY = 600;
  const KEY = "game-welt";
  const view = $("view"), world = $("world");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const profile = loadProfile() || { name: "", pet: "hoppel" };
  const myPet = profile.pet || "hoppel";
  const petName = (PETS.find((p) => p.id === myPet) || { label: "Begleiter" }).label;
  const you = profile.name ? profile.name : "du";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const GROW = { radieschen: 25, karotte: 35, tulpe: 40, erdbeere: 55, lavendel: 50, vergissmeinnicht: 60, sonnenblume: 70, kuerbis: 90 };
  const ICON = WS.ICON;
  $("defs").innerHTML = WS.symbols;
  const DROP = `<svg viewBox="0 0 30 36"><path d="M15 3 C9 12 4 18 4 23 A11 11 0 0 0 26 23 C26 18 21 12 15 3Z" fill="#9fc3e8" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M9 23 q0 4 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
  const stageOf = (g) => (g >= 1 ? 4 : g >= 0.7 ? 3 : g >= 0.4 ? 2 : g >= 0.12 ? 1 : 0);
  document.documentElement.style.setProperty("--night", 0);

  // ---------- Spielstand ----------
  const fresh = () => ({ x: 1520, y: 1420, inv: {}, seen: {}, seeds: ["radieschen", "tulpe"], beds: Array.from({ length: 6 }, () => ({ t: null, g: 0, w: 0 })), q: 0, qBase: {}, cnt: {}, flags: {}, tod: 0.1, picked: {}, rainIn: 320, mail: 1 });
  let G = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.beds) return Object.assign(fresh(), s); } catch (e) {} return fresh(); })();
  const save = () => { G.x = P.x; G.y = P.y; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} };

  // ---------- Hilfen: Toast, Sheet ----------
  let toastT;
  function toast(msg, ms) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), ms || 2400); }
  const bg = $("sheetbg"), sheet = $("sheet");
  bg.onclick = (e) => { if (e.target === bg) closeSheet(); };
  function openSheet(html) { sheet.innerHTML = html; bg.classList.add("open"); sheet.querySelectorAll(".x").forEach((x) => (x.onclick = closeSheet)); }
  function closeSheet() { bg.classList.remove("open"); }
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  const head = (t, sub) => `<div class="sheet-head"><h2>${t}</h2><div class="sub">${sub}</div><button class="g-btn x">✕</button></div>`;

  // ---------- Inseln & Begehbarkeit ----------
  function curve(pts, step) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / (step || 12)));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  const ISL = {
    hof: { x: 1600, y: 1330, rx: 450, ry: 330, s: 1 }, wiese: { x: 1560, y: 560, rx: 410, ry: 255, s: 2 }, wald: { x: 640, y: 1340, rx: 420, ry: 560, s: 3 },
    ost: { x: 2580, y: 1300, rx: 380, ry: 330, s: 4 }, obst: { x: 1640, y: 2170, rx: 440, ry: 230, s: 5 }, ruine: { x: 2400, y: 440, rx: 205, ry: 145, s: 6 },
    baum: { x: 900, y: 470, rx: 125, ry: 88, s: 7 }, fels: { x: 2960, y: 2230, rx: 130, ry: 84, s: 8 }, sand: { x: 900, y: 2260, rx: 160, ry: 72, s: 9 }, seerose: { x: 2320, y: 2060, rx: 100, ry: 64, s: 10 }
  };
  const shape = (o, grow) => Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * Math.PI * 2, k = 1 + 0.06 * Math.sin(3 * a + o.s) + 0.04 * Math.sin(5 * a + o.s * 2) + 0.022 * Math.sin(9 * a + o.s * 3); return [o.x + Math.cos(a) * (o.rx * k + (grow || 0)), o.y + Math.sin(a) * (o.ry * k + (grow || 0))]; });
  Object.values(ISL).forEach((o) => { o.poly = shape(o); o.inner = shape(o, -26); });
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
  const inIsl = (o, x, y, inner) => Math.abs(x - o.x) < o.rx * 1.2 && Math.abs(y - o.y) < o.ry * 1.2 && inPoly(inner ? o.inner : o.poly, x, y);
  const onLand = (x, y) => Object.values(ISL).some((o) => inIsl(o, x, y));
  const islandAt = (x, y) => Object.keys(ISL).find((k) => inIsl(ISL[k], x, y));
  const randIn = (o, inner) => { for (let n = 0; n < 60; n++) { const x = o.x + (R() * 2 - 1) * o.rx, y = o.y + (R() * 2 - 1) * o.ry; if (inIsl(o, x, y, true) && (!inner || inIsl(o, x, y, true))) return [x, y]; } return [o.x, o.y]; };
  // Ufer entlang einer Linie finden: von a nach b laufen, bis Insel verlassen
  function shore(o, x, y, dx, dy) { let px = x, py = y; for (let i = 0; i < 400 && inIsl(o, px, py); i++) { px += dx * 4; py += dy * 4; } return [px, py]; }
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  // Brücken (von Ufer zu Ufer), Trittsteine, Steg
  const BR = {};
  (function () {
    const v = (id, x, a, b) => { const top = shore(ISL[a], x, ISL[a].y, 0, 1)[1], bot = shore(ISL[b], x, ISL[b].y, 0, -1)[1]; BR[id] = { dir: "v", x, y0: top - 46, y1: bot + 46, cx: x, cy: (top + bot) / 2, len: bot - top + 92, walk: { x0: x - 24, x1: x + 24, y0: top - 60, y1: bot + 60 } }; };
    const h = (id, y, a, b) => { const l = shore(ISL[a], ISL[a].x, y, 1, 0)[0], r = shore(ISL[b], ISL[b].x, y, -1, 0)[0]; BR[id] = { dir: "h", y, x0: l - 46, x1: r + 46, cx: (l + r) / 2, cy: y, len: r - l + 92, walk: { x0: l - 60, x1: r + 60, y0: y - 22, y1: y + 22 } }; };
    v("nord", 1600, "wiese", "hof"); h("west", 1360, "wald", "hof"); h("ost", 1300, "hof", "ost"); v("sued", 1640, "hof", "obst");
    const s0 = shore(ISL.wiese, ISL.wiese.x, 470, 1, -0.28), s1 = shore(ISL.ruine, ISL.ruine.x, 450, -1, 0.06);
    BR.steine = []; const n = Math.ceil(Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) / 44);
    for (let i = 0; i <= n; i++) BR.steine.push([s0[0] + (s1[0] - s0[0]) * i / n, s0[1] + (s1[1] - s0[1]) * i / n + 4]);
    const d = shore(ISL.ost, 2580, ISL.ost.y, 0, 1); BR.steg = { x: 2580, top: d[1] - 40, bot: d[1] + 130, walk: { x0: 2556, x1: 2604, y0: d[1] - 50, y1: d[1] + 118 } };
  })();
  const DOCKSPOT = { x: 2580, y: BR.steg.bot - 26 };
  const BLOCK = []; // zusätzliche Sperren (z. B. Tor im Süden)

  // ---------- Sprites ----------
  const E = [];
  const spritesEl = document.createElement("div"); spritesEl.style.cssText = "position:absolute;left:0;top:0";
  function add(o) { o.i = E.length; E.push(o); return o; }
  function draw(o, anim) {
    if (!o.el) { o.el = document.createElement("div"); o.el.dataset.i = o.i; spritesEl.appendChild(o.el); }
    const el = o.el;
    el.className = "sp" + (o.flat ? " flat" : "") + (o.tap ? " tap" : "") + (o.cls ? " " + o.cls : "") + (o.hidden ? " gone" : "");
    el.style.left = o.x + "px"; el.style.top = o.y + "px"; el.style.width = o.w + "px";
    if (o.h) el.style.height = o.h + "px";
    el.style.zIndex = o.z != null ? o.z : Math.round(o.y);
    el.innerHTML = o.html();
    if (anim) { el.classList.remove(anim); void el.offsetWidth; el.classList.add(anim); setTimeout(() => el.classList.remove(anim), 800); }
  }
  const S0 = (kind, x, y, w, html, foot, extra) => add(Object.assign({ kind, x, y, w, html, foot }, extra || {}));

  // ---------- Welt ----------
  const trees = [];
  const near = (x, y, pts, d) => pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < d);
  function tree(x, y, kind, v, size) {
    const base = kind === "pine" ? 96 : kind === "birch" ? 76 : kind === "willow" ? 230 : 140;
    const o = add({ kind: "tree", x, y, w: base * (size || 1), foot: kind === "willow" ? [44, 20] : [34, 16], html: () => (kind === "pine" ? WS.pine() : kind === "birch" ? WS.birch() : kind === "willow" ? WS.willow() : WS.tree(v)) });
    o.tap = () => shakeTree(o); trees.push(o); return o;
  }
  const bush = (x, y, k) => S0("bush", x, y, 96, () => WS.bush(false, k), [70, 20]);
  const rock = (x, y, v, w) => S0("rock", x, y, w || (v === 2 ? 52 : 70), () => WS.rock(v), v === 2 ? [40, 14] : [56, 16]);
  // Ufer-Deko: Schilf und Steine knapp im Wasser rund um eine Insel
  function shoreDeco(o, n, kinds) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, p = o.poly[Math.floor((a / (Math.PI * 2)) * o.poly.length)], dx = p[0] - o.x, dy = p[1] - o.y, d = Math.hypot(dx, dy), x = p[0] + (dx / d) * 18, y = p[1] + (dy / d) * 12 + 14; if (Object.values(BR).some((b) => b.walk && inR({ x0: b.walk.x0 - 60, x1: b.walk.x1 + 60, y0: b.walk.y0 - 60, y1: b.walk.y1 + 60 }, x, y))) continue; const k = pick(kinds); if (k === "reed") S0("reed", x, y, 42, () => WS.reed(), null); else S0("stone", x, y - 10, 46 + R() * 20, () => WS.stone(R() < 0.5), null, { flat: true, z: 1 }); } }

  // Brücken
  const bridges = {};
  ["nord", "sued"].forEach((id) => { const b = BR[id]; bridges[id] = add({ kind: "bridge", x: b.cx, y: b.cy, w: 84, flat: true, z: 2, html: () => WS.bridgeV(b.len) }); });
  ["west", "ost"].forEach((id) => { const b = BR[id]; bridges[id] = add({ kind: "bridge", x: b.cx, y: b.cy, w: b.len, flat: true, z: 2, html: () => WS.bridgeH(b.len, id === "west" || !!G.flags.bridge), tap: id === "ost" ? () => { if (!G.flags.bridge) goThen(b.x0 + 30, b.cy + 4, () => say("Die Brücke ist kaputt. Ich brauche Holz.", 2800)); } : null }); });
  const bridge = bridges.ost;
  BR.steine.forEach(([x, y], i) => S0("stone", x, y, 50, () => WS.stone(i % 2), null, { flat: true, z: 2 }));
  S0("steg", BR.steg.x, (BR.steg.top + BR.steg.bot) / 2, 84, () => WS.bridgeV(BR.steg.bot - BR.steg.top), null, { flat: true, z: 2, tap: () => (G.flags.bridge ? fishTap() : null) });
  const bramble = S0("bramble", BR.west.cx, BR.west.cy + 30, 150, () => WS.bramble(), null, { tap: () => goThen(BR.west.x1 - 20, BR.west.cy + 8, () => say("Zu viele Dornen … ich brauche eine Gartenschere.", 3000)) });
  if (G.flags.forest) bramble.hidden = true;
  const southGate = S0("gate", 1640, BR.sued.y0 + 92, 112, () => WS.gate(false), null, { tap: () => goThen(1640, BR.sued.y0 + 40, () => say("Die Obstinsel öffnet bald … 🍎", 2600)) });
  BLOCK.push({ x0: 1590, x1: 1690, y0: BR.sued.y0 + 60, y1: BR.sued.y1 + 80 });
  S0("sign", 1730, BR.sued.y0 + 40, 74, () => WS.sign("OBST · BALD"), [10, 8]);

  // 1 · Hof-Insel
  const house = S0("house", 1420, 1300, 300, () => WS.house({ vase: G.flags.vase, lights: G.flags.lights, roses: true }), [262, 84], { tap: () => goThen(1420, 1338, houseTap) });
  S0("woodpile", 1240, 1318, 84, () => WS.woodpile(), [78, 18], { tap: () => goThen(1240, 1350, () => { face(1240); say("Schön ordentlich gestapelt 🪵", 1800); hold(1800); }) });
  S0("barrel", 1636, 1290, 46, () => WS.barrel(), [40, 14]);
  S0("shed", 1850, 1185, 124, () => WS.shed(), [106, 34], { tap: () => goThen(1850, 1222, () => { anim("walkup"); say("Hier wohnen Rechen und Gießkanne.", 2000); hold(2000); }) });
  S0("clothes", 1650, 1160, 200, () => WS.clothes(), null);
  tree(1290, 1505, "tree", 2, 1.15);
  S0("bench", 1370, 1548, 100, () => WS.bench(), [88, 14], { tap: () => goThen(1370, 1562, () => { anim("sleep"); hold(6000, () => anim("yawn")); }) });
  const beds = [];
  [[1702, 1336], [1824, 1336], [1946, 1336], [1702, 1454], [1824, 1454], [1946, 1454]].forEach(([x, y], i) => beds.push(add({ kind: "bed", x, y, w: 112, h: 92, foot: [112, 50], cls: "plot", bed: i, html: () => bedHTML(i), tap: () => bedTap(i) })));
  const strl = S0("lights", 1824, 1268, 400, () => WS.strlights(), null, { hidden: !G.flags.lights });
  [[1700, 1532], [1822, 1532], [1944, 1528], [1300, 1362], [1530, 1366]].forEach(([x, y], k) => S0("border", x, y, 100, () => WS.border(k), null));
  const mailbox = S0("mail", 1676, 1584, 40, () => WS.mailbox(G.mail), [16, 10], { tap: () => goThen(1652, 1606, () => { face(1676); anim("think"); setTimeout(() => { G.mail = 0; draw(mailbox); questSheet(); anim("idle"); }, 700); }) });
  S0("signpost", 1520, 1592, 124, () => WS.signpost(), [14, 8], { tap: () => goThen(1520, 1620, () => { anim("look"); say("Wiese ↑  Seeinsel →  Wald ←  Obst ↓", 2600); hold(2600); }) });
  tree(1235, 1170, "tree", 1, 1.05); tree(1990, 1215, "tree", 0, 0.9); bush(1215, 1470, true); bush(2000, 1560, false); bush(1460, 1050, true); rock(1180, 1580, 1); rock(2050, 1420, 0, 56);
  shoreDeco(ISL.hof, 14, ["reed", "reed", "stone"]);
  const lanterns = [[BR.nord.x + 52, BR.nord.y1 - 40], [BR.west.x1 - 30, BR.west.cy - 46], [BR.ost.x0 + 30, BR.ost.cy - 46], [BR.ost.x1 - 30, BR.ost.cy - 46], [BR.west.x0 + 40, BR.west.cy - 46], [BR.steg.x - 52, BR.steg.top + 10], [1580, 1470]].map(([x, y]) => S0("lantern", x, y, 36, () => WS.lantern(), [10, 8], { hidden: !G.flags.bridge }));
  // 2 · Wiese
  [[1380, 396], [1440, 386], [1500, 392]].forEach(([x, y]) => S0("hive", x, y, 50, () => WS.hive(), [42, 14], { tap: () => goThen(x, y + 40, () => { anim("look"); say("Summ summ 🐝", 1800); hold(1800); }) }));
  tree(1735, 530, "tree", 1, 1.7);
  S0("picnic", 1836, 610, 130, () => WS.picnic(), null, { flat: true, z: 3, tap: () => goThen(1810, 650, () => { face(1860); anim("love"); say("Picknick mit Aussicht 🧺", 2200); hold(2800, () => { anim("yawn"); hold(2400); }); }) });
  tree(1235, 470, "tree", 2, 0.95); tree(1910, 470, "tree", 0, 0.85); bush(1290, 700, true); rock(1640, 372, 1); rock(1210, 620, 2);
  shoreDeco(ISL.wiese, 12, ["reed", "stone", "reed"]);
  // Ruinen-Inselchen
  const dolmen = S0("dolmen", 2400, 500, 190, () => WS.dolmen(), [150, 24], { tap: () => goThen(2400, 530, () => { anim("dance"); say("Uralte Steine … sie glitzern ✨", 2400); sparks(2400, 420, 10); hold(3000); }) });
  rock(2275, 430, 2); rock(2530, 410, 2); S0("ruinwall", 2330, 560, 140, () => WS.ruinwall(), [124, 20]); bush(2500, 545, true);
  shoreDeco(ISL.ruine, 6, ["stone", "reed"]);
  // Baum-Inselchen mit Nest
  tree(900, 520, "tree", 2, 1.25); S0("nest", 905, 358, 54, () => WS.nest(), null, { z: 900 });
  // 3 · Wald
  const CLEAR = { x: 600, y: 1360, r: 175 };
  const fire = S0("fire", 620, 1372, 92, () => WS.campfire(!!G.flags.fire), [70, 20], { tap: () => goThen(556, 1376, campTap) });
  S0("log", 622, 1300, 74, () => WS.logseat(), [64, 14]); S0("log", 704, 1428, 74, () => WS.logseat(), [64, 14]);
  S0("tent", 470, 1300, 130, () => WS.tent(), [112, 28], { tap: () => goThen(470, 1338, () => { anim("walkup"); say("Mein kleines Zelt ⛺", 1800); hold(1800); }) });
  S0("fairy", 520, 1030, 120, () => WS.fairy(), null, { flat: true, z: 2, tap: () => goThen(520, 1080, () => { anim("dance"); say("Ein Feenring! ✨", 2000); hold(3000); }) });
  S0("log2", 720, 1690, 150, () => WS.log(), [134, 22]);
  [[380, 1200], [770, 1050], [450, 1650], [300, 1480]].forEach(([x, y]) => S0("stump", x, y, 56, () => WS.stump(), [44, 14]));
  const TRAIL = curve([[BR.west.x0, 1360], [900, 1366], [780, 1370], [700, 1366]], 20);
  const forestTrees = [];
  for (let n = 0; n < 1400 && forestTrees.length < 58; n++) {
    const [x, y] = [ISL.wald.x + (R() * 2 - 1) * ISL.wald.rx, ISL.wald.y + (R() * 2 - 1) * ISL.wald.ry];
    if (!inIsl(ISL.wald, x, y, true) || Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.15) < CLEAR.r + 50 || near(x, y, TRAIL, 80) || near(x, y, [[520, 1030], [720, 1690]], 110)) continue;
    if (forestTrees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 100)) continue;
    forestTrees.push([x, y]);
    tree(x, y, R() < 0.3 ? "pine" : "tree", R() < 0.12 ? 3 : R() < 0.6 ? 1 : 0, 0.9 + R() * 0.3);
  }
  for (let i = 0; i < 40; i++) { const [x, y] = randIn(ISL.wald); if (near(x, y, TRAIL, 50) || near(x, y, forestTrees, 40)) continue; S0("fern", x, y, 44 + R() * 18, () => WS.fern(), null); }
  [[700, 1520, 1], [380, 1120, 0], [820, 1780, 2]].forEach(([x, y, v]) => rock(x, y, v));
  shoreDeco(ISL.wald, 16, ["reed", "stone", "reed"]);
  // 4 · Seeinsel (Osten)
  tree(2790, 1170, "willow"); [[2480, 1080], [2600, 1050], [2400, 1160], [2860, 1340], [2720, 1060]].forEach(([x, y]) => tree(x, y, "birch", 0, 0.9 + R() * 0.25));
  tree(2350, 1440, "tree", 3); tree(2800, 1500, "pine"); bush(2460, 1520, true); bush(2700, 1580, false); rock(2900, 1180, 1); rock(2330, 1260, 2);
  S0("bench", 2700, 1440, 100, () => WS.bench(), [88, 14], { tap: () => goThen(2700, 1456, () => { anim("walkdown"); say("Was für ein Ausblick aufs Wasser …", 2400); hold(2600, () => { anim("sleep"); hold(5000); }); }) });
  S0("boat", BR.steg.x + 74, BR.steg.bot - 30, 120, () => WS.boat(), null, { flat: true, z: 3 });
  shoreDeco(ISL.ost, 14, ["reed", "reed", "stone"]);
  const ducks = [0, 1, 2].map((k) => add({ kind: "duck", x: 2580 + (k - 1) * 120, y: BR.steg.bot + 90 + k * 20, w: 48, flat: true, z: 4, cls: "duck", html: () => WS.duck(), hidden: !G.flags.ducks }));
  // 5 · Obstinsel (noch zu)
  for (let row = 0; row < 2; row++) for (let x = 1330 + row * 70; x < 1980; x += 150) tree(x, 2130 + row * 100, "tree", 3, 0.95).tap = null;
  shoreDeco(ISL.obst, 8, ["reed", "stone"]);
  // Kleine Inseln & Wasser
  rock(2930, 2220, 1, 90); rock(3010, 2250, 2); S0("bird", 2985, 2185, 30, () => WS.bird("#e58a4a"), null);
  S0("crab", 860, 2270, 40, () => WS.crab(), null, { cls: "critter" }); [[930, 2280], [990, 2250], [820, 2240]].forEach(([x, y]) => S0("shell", x, y, 24, () => WS.shell(), null));
  S0("lilies", 2320, 2068, 110, () => WS.lilies(5), null, { flat: true, z: 2 }); S0("frog", 2300, 2050, 52, () => WS.frog(), null, { flat: true, z: 3 }); shoreDeco(ISL.seerose, 5, ["reed"]);
  [[1150, 900, 4], [2120, 820, 5], [1180, 1960, 4], [2200, 1660, 3], [2980, 900, 5], [400, 640, 4], [260, 2000, 3], [2050, 2300, 4]].forEach(([x, y, n]) => S0("lilies", x, y, 110, () => WS.lilies(n), null, { flat: true, z: 1 }));
  [[1150, 2050], [2720, 680], [300, 300]].forEach(([x, y]) => S0("driftlog", x, y, 110, () => WS.driftlog(), null, { flat: true, z: 1 }));
  const sail = S0("sail", 2150, 1880, 80, () => WS.sailboat(), null, { flat: true, z: 5 });
  S0("turtle", 2240, 1700, 54, () => WS.turtle(), null, { flat: true, z: 3 });

  // Sammelsachen (wachsen nach)
  const COLLECT = [];
  function collectible(kind, x, y, extra) {
    const id = kind + COLLECT.length;
    const o = add(Object.assign({ kind, cid: id, x, y, w: kind === "berry" ? 96 : kind === "stick" ? 46 : kind === "mush" ? 34 : 30, tap: () => collectTap(o) }, extra));
    o.html = () => (kind === "wild" ? WS.wild(o.color) : kind === "mush" ? WS.mushroom() : kind === "stick" ? WS.stick() : WS.bush(!G.picked[id]));
    if (kind === "berry") o.foot = [66, 20];
    if (kind !== "berry" && G.picked[id]) o.hidden = true;
    COLLECT.push(o); return o;
  }
  const DRIFTS = [[1330, 570, 110, 60, "rosa"], [1500, 710, 90, 40, "gelb"], [1760, 700, 80, 42, "blau"], [1450, 470, 70, 36, "weiss"]];
  DRIFTS.forEach(([cx, cy, rx, ry, c]) => { for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.9; collectible("wild", cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, { color: c }); } });
  [[2520, 1380, "gelb"], [2650, 1250, "rosa"], [2420, 1340, "blau"], [1260, 1420, "rosa"], [2000, 1620, "gelb"], [2380, 380, "weiss"]].forEach(([x, y, c]) => collectible("wild", x, y, { color: c }));
  const nearTree = () => { for (let n = 0; n < 20; n++) { const t = pick(forestTrees), x = t[0] + (R() < 0.5 ? -1 : 1) * (40 + R() * 30), y = t[1] + 10 + R() * 30; if (inIsl(ISL.wald, x, y, true)) return [x, y]; } return [CLEAR.x + 80, CLEAR.y + 140]; };
  for (let i = 0; i < 12; i++) { const [x, y] = nearTree(); collectible("stick", x, y); }
  for (let i = 0; i < 10; i++) { const [x, y] = nearTree(); collectible("mush", x, y); }
  [[800, 1300], [880, 1440], [520, 1560], [400, 1260], [730, 1200], [640, 1580], [330, 1440]].forEach(([x, y]) => collectible("berry", x, y));

  // Tiere, die herumstreifen
  const ANIMALS = [];
  function critter(kind, isl, x, y, w, speed) { const o = S0(kind, x, y, w, () => WS[kind](), null, { cls: "critter" }); ANIMALS.push({ o, isl: ISL[isl], speed, home: [x, y] }); return o; }
  critter("deer", "wiese", 1560, 640, 104, 40); critter("rabbit", "hof", 1550, 1420, 40, 70); critter("rabbit", "ost", 2560, 1400, 40, 70);
  critter("boar", "wald", 420, 1560, 96, 34); critter("deer", "wald", 780, 930, 100, 36); critter("raccoon", "ruine", 2480, 500, 62, 40);
  critter("bird", "hof", 1450, 1460, 28, 60); critter("bird", "wiese", 1300, 460, 28, 60); critter("rabbit", "wald", 640, 1180, 38, 70);

  // ---------- Boden (ein großes SVG) ----------
  const ptsToD = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
  const PATHS = [
    curve([[BR.nord.x, BR.nord.y1 - 50], [1600, 1150], [1590, 1400], [1560, 1520], [1600, 1640]]),
    curve([[BR.west.x1 - 30, 1360], [1250, 1400], [1420, 1420], [1560, 1470]]),
    curve([[1560, 1470], [1800, 1560], [2010, 1420], [BR.ost.x0 + 40, 1300]]),
    curve([[BR.ost.x1 - 40, 1300], [2400, 1310], [2520, 1380], [2580, BR.steg.top + 30]]),
    curve([[BR.nord.x, BR.nord.y0 + 50], [1600, 700], [1700, 620], [1810, 640]]),
    curve([[BR.west.x0 + 30, 1360], [900, 1366], [780, 1370], [700, 1366]])
  ];
  function groundSVG() {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${WS.symbols}${Object.entries(ISL).map(([k, o]) => `<clipPath id="c-${k}"><path d="${ptsToD(o.poly)}Z"/></clipPath>`).join("")}</defs><rect width="${W}" height="${H}" fill="#bfe6f1"/>`, A = "";
    // Wasser: Glanzstriche
    for (let i = 0; i < 520; i++) { const x = R() * W, y = R() * H; if (onLand(x, y)) continue; s += `<path d="M${x} ${y} q${5} ${-3} ${10} 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="${0.5 + R() * 0.4}"/>`; }
    // flaches Wasser ums Ufer, Uferlinien im Wasser
    Object.values(ISL).forEach((o) => { s += `<path d="${ptsToD(shape(o, 34))}Z" fill="#d3f0f7"/>`; });
    Object.values(ISL).forEach((o) => { s += `<path d="${ptsToD(shape(o, 18))}Z" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="16 22" stroke-linecap="round" opacity=".8"/>`; });
    // Inseln
    Object.entries(ISL).forEach(([k, o]) => {
      s += `<path d="${ptsToD(o.poly)}Z" fill="${k === "sand" ? "#efe2b8" : k === "wald" ? "#c9d47e" : "#d4dc8b"}"/>`;
      s += `<g clip-path="url(#c-${k})">`;
      for (let i = 0; i < Math.round(o.rx * o.ry / 9000); i++) { const [x, y] = [o.x + (R() * 2 - 1) * o.rx, o.y + (R() * 2 - 1) * o.ry]; s += `<ellipse cx="${x}" cy="${y}" rx="${50 + R() * 110}" ry="${26 + R() * 50}" fill="${R() < 0.5 ? "#dde49c" : "#c7d27a"}" opacity=".6"/>`; }
      // Uferkante innen etwas dunkler
      s += `<path d="${ptsToD(o.poly)}Z" fill="none" stroke="#bcc96e" stroke-width="22"/>`;
      s += `</g><path d="${ptsToD(o.poly)}Z" fill="none" stroke="${LN}" stroke-width="5" stroke-linejoin="round"/>`;
    });
    s += `<ellipse cx="${CLEAR.x}" cy="${CLEAR.y}" rx="${CLEAR.r}" ry="${CLEAR.r * 0.8}" fill="#e0dca0" opacity=".8"/>`;
    // Wege: weich getrampelt
    PATHS.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#dde39c" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATHS.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#e7eab0" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATHS.forEach((p) => { for (let i = 0; i < p.length; i += 3) if (R() < 0.5) s += `<circle cx="${p[i][0] + (R() - 0.5) * 30}" cy="${p[i][1] + (R() - 0.5) * 24}" r="${1.6 + R() * 1.6}" fill="#c9cf8a"/>`; });
    // Blumenteppiche auf der Wiese
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => (s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.3}" ry="${ry * 1.3}" fill="${{ rosa: "#f3a6b5", gelb: "#f5d77d", blau: "#9fc0e0", weiss: "#fffaf6" }[c]}" opacity=".25"/>`));
    // Trittsiegel im Wald (wie Spuren eines Wildschweins)
    for (let i = 0; i < 9; i++) { const x = 300 + i * 26, y = 1620 - i * 22 + (i % 2) * 10; s += `<g transform="translate(${x} ${y})"><ellipse cx="-3" cy="0" rx="3" ry="5" fill="#5b4a3a" opacity=".55"/><ellipse cx="4" cy="0" rx="3" ry="5" fill="#5b4a3a" opacity=".55"/></g>`; }
    // Gras, Klee, Blümchen, Blättchen
    const mini = ["#e0605a", "#fffaf6", "#f5d77d", "#f3a6b5", "#9fc0e0"];
    Object.entries(ISL).forEach(([k, o]) => {
      const n = Math.round(o.rx * o.ry / 1400);
      for (let i = 0; i < n; i++) { const [x, y] = [o.x + (R() * 2 - 1) * o.rx, o.y + (R() * 2 - 1) * o.ry]; if (!inIsl(o, x, y, true)) continue; const r = R();
        if (r < 0.55) s += `<use xlink:href="#tuft" x="${x}" y="${y}" width="${18 + R() * 10}" height="15"/>`;
        else if (r < 0.75) s += `<use xlink:href="#mini" x="${x}" y="${y}" width="${8 + R() * 4}" height="${8 + R() * 4}" color="${k === "wiese" ? pick(mini) : R() < 0.6 ? "#e0605a" : pick(mini)}"/>`;
        else if (r < 0.88) s += `<use xlink:href="#clover" x="${x}" y="${y}" width="12" height="12"/>`;
        else s += `<use xlink:href="#leafbit" x="${x}" y="${y}" width="10" height="7" color="${pick(["#7c955a", "#93ab6b", "#c9a280"])}"/>`; }
    });
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => { const col = { rosa: "#f3a6b5", gelb: "#f5d77d", blau: "#9fc0e0", weiss: "#fffaf6" }[c]; for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.3; s += `<use xlink:href="#mini" x="${cx + Math.cos(a) * rx * r}" y="${cy + Math.sin(a) * ry * r}" width="${8 + R() * 5}" height="${8 + R() * 5}" color="${R() < 0.8 ? col : pick(mini)}"/>`; } });
    // Animiert (eigene Ebene): Wellenringe um die Inseln
    Object.values(ISL).forEach((o, k) => { for (let i = 0; i < Math.max(2, Math.round(o.rx / 120)); i++) { const p = o.poly[(i * 23 + k * 7) % o.poly.length], dx = p[0] - o.x, dy = p[1] - o.y, d = Math.hypot(dx, dy); A += `<ellipse class="ripple" cx="${p[0] + dx / d * 46}" cy="${p[1] + dy / d * 30}" rx="20" ry="7" fill="none" stroke="#fff" stroke-width="2" style="animation-delay:${(i * 1.3 + k) % 4}s"/>`; } });
    A += `<g class="fishshadow"><ellipse cx="2580" cy="${BR.steg.bot + 70}" rx="16" ry="6" fill="#55647c" opacity=".3"/><path d="M2596 ${BR.steg.bot + 70} l10 -6 l0 12z" fill="#55647c" opacity=".3"/></g><g class="fishshadow" style="animation-delay:-7s;animation-duration:22s"><ellipse cx="1150" cy="980" rx="12" ry="5" fill="#55647c" opacity=".3"/></g><g class="fishshadow" style="animation-delay:-3s;animation-duration:26s"><ellipse cx="2100" cy="2000" rx="14" ry="5" fill="#55647c" opacity=".3"/></g>`;
    return { img: s + `</svg>`, anim: A };
  }
  const gnd = groundSVG();
  world.innerHTML = `<img class="ground" alt="" width="${W}" height="${H}" src="${URL.createObjectURL(new Blob([gnd.img], { type: "image/svg+xml" }))}"><svg class="ground" style="pointer-events:none" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${gnd.anim}</svg>`;
  (function bake() {
    const img = world.querySelector("img.ground");
    const go = () => {
      const q = Math.min(1.5, Math.sqrt(15e6 / (W * H)), (devicePixelRatio || 1) * 1.1), TW = W / 2, TH = H / 2, frag = document.createDocumentFragment();
      try {
        for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
          const c = document.createElement("canvas"); c.width = Math.round(TW * q); c.height = Math.round(TH * q); c.className = "ground";
          c.style.cssText = `position:absolute;left:${tx * TW}px;top:${ty * TH}px;width:${TW}px;height:${TH}px`;
          c.getContext("2d").drawImage(img, tx * TW, ty * TH, TW, TH, 0, 0, c.width, c.height); frag.appendChild(c);
        }
        world.insertBefore(frag, img); img.remove();
      } catch (e) {}
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go);
  })();
  world.appendChild(spritesEl);
  E.forEach((o) => draw(o));

  // Nacht-Schleier und Lichter
  const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText += `;width:${W}px;height:${H}px;z-index:9000`; world.appendChild(veil);
  const glows = document.createElement("div"); glows.className = "glows"; glows.style.cssText += `;width:${W}px;height:${H}px;z-index:9100`; world.appendChild(glows);
  const fx = document.createElement("div"); fx.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:9200;pointer-events:none`; world.appendChild(fx);
  function renderGlows() {
    let g = `<i style="left:${house.x}px;top:${house.y - 90}px;width:380px;height:260px"></i>`;
    if (G.flags.bridge) lanterns.forEach((l) => (g += `<i style="left:${l.x}px;top:${l.y - 80}px;width:200px;height:200px"></i>`));
    if (G.flags.fire) g += `<i style="left:${fire.x}px;top:${fire.y - 30}px;width:380px;height:320px;background:radial-gradient(rgba(255,190,120,.6),rgba(255,190,120,0) 70%)"></i>`;
    if (G.flags.lights) g += `<i style="left:${strl.x}px;top:${strl.y - 20}px;width:520px;height:170px"></i>`;
    g += `<i style="left:2400px;top:430px;width:200px;height:160px;background:radial-gradient(rgba(190,230,255,.5),rgba(190,230,255,0) 70%)"></i>`;
    glows.innerHTML = g;
  }
  renderGlows();
  fx.insertAdjacentHTML("beforeend", Array.from({ length: 30 }, (_, i) => { const o = [ISL.wald, ISL.ost, ISL.wiese, ISL.hof][i % 4], [x, y] = randIn(o); return `<i class="ffly" style="left:${x}px;top:${y - 40}px;animation-delay:${-i * 0.7}s;animation-duration:${7 + (i % 5)}s"></i>`; }).join(""));

  // ---------- Raster & Wegfindung ----------
  let grid;
  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    const obs = E.filter((o) => o.foot && !o.hidden).map((o) => ({ x0: o.x - o.foot[0] / 2 - 14, x1: o.x + o.foot[0] / 2 + 14, y0: o.y - o.foot[1] - 8, y1: o.y + 8 }));
    BLOCK.forEach((b) => obs.push(b));
    const walks = [BR.nord.walk, BR.steg.walk].concat(G.flags.forest ? [BR.west.walk] : []).concat(G.flags.bridge ? [BR.ost.walk] : []);
    const stones = BR.steine;
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let ok = Object.values(ISL).some((o) => inIsl(o, x, y, true)) || walks.some((r) => inR(r, x, y)) || stones.some(([sx, sy]) => Math.hypot(sx - x, (sy - y) * 1.3) < 30);
      if (ok) for (const o of obs) if (x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) { ok = false; break; }
      grid[gy * GW + gx] = ok ? 0 : 1;
    }
  }
  const cellOf = (x, y) => [clamp(Math.floor(x / CELL), 0, GW - 1), clamp(Math.floor(y / CELL), 0, GH - 1)];
  const free = (gx, gy) => gx >= 0 && gy >= 0 && gx < GW && gy < GH && !grid[gy * GW + gx];
  function nearestFree(x, y) {
    const [cx, cy] = cellOf(x, y);
    if (free(cx, cy)) return { x, y };
    for (let r = 1; r < 30; r++) {
      let best = null, bd = 1e9;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(cx + dx, cy + dy)) continue;
        const px = (cx + dx) * CELL + CELL / 2, py = (cy + dy) * CELL + CELL / 2, d = Math.hypot(px - x, py - y);
        if (d < bd) { bd = d; best = { x: px, y: py }; }
      }
      if (best) return best;
    }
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
      const [, i] = pop(); if (closed[i]) continue; closed[i] = 1;
      if (i === t) break;
      const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (!free(nx, ny)) continue;
        if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
        const j = ny * GW + nx, c = gS[i] + (dx && dy ? 1.414 : 1);
        if (c < gS[j]) { gS[j] = c; from[j] = i; push(j, c + h(nx, ny)); }
      }
    }
    if (from[t] < 0 && t !== s) return null;
    const cells = []; for (let i = t; i !== -1 && i !== s; i = from[i]) cells.push(i);
    const pts = cells.reverse().map((i) => ({ x: (i % GW) * CELL + CELL / 2, y: ((i / GW) | 0) * CELL + CELL / 2 }));
    if (pts.length) pts[pts.length - 1] = { x: b.x, y: b.y }; else pts.push({ x: b.x, y: b.y });
    // glätten: direkte Sichtlinien
    const los = (p, q) => { const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(d / 7); for (let k = 1; k < n; k++) { const [gx, gy] = cellOf(p.x + (q.x - p.x) * k / n, p.y + (q.y - p.y) * k / n); if (!free(gx, gy)) return false; } return true; };
    const out = []; let cur = { x: a.x, y: a.y }, k = 0;
    while (k < pts.length) { let j = pts.length - 1; while (j > k && !los(cur, pts[j])) j--; out.push(pts[j]); cur = pts[j]; k = j + 1; }
    return out;
  }

  // ---------- Begleiter ----------
  const petBox = document.createElement("div"); petBox.className = "wpet";
  petBox.innerHTML = petEl(myPet, "idle") + (profile.name ? `<span class="me-tag">${esc(profile.name)}</span>` : "") + `<div class="tool"></div>`;
  spritesEl.appendChild(petBox);
  const pe = petBox.querySelector(".pet");
  const P = { x: G.x, y: G.y, path: [], gen: 0, then: null, anim: "", idle: 0, dust: 0, busy: false };
  function anim(name, flip) { if (P.anim !== name || flip !== P.flip) { petPlay(pe, name); P.anim = name; } P.flip = flip; pe.classList.toggle("flip", !!flip); petBox.classList.toggle("flipT", !!flip); P.idle = 0; }
  function face(x) { anim("side", x < P.x); }
  function placePet() { petBox.style.left = P.x + "px"; petBox.style.top = P.y + "px"; petBox.style.zIndex = Math.round(P.y) + 1; }
  function say(txt, ms) {
    const s = pe.querySelector(".pet-say"); if (!s) return;
    s.textContent = txt; s.style.whiteSpace = txt.length > 24 ? "normal" : "nowrap"; s.style.width = txt.length > 24 ? "200px" : "";
    s.classList.remove("show"); void s.offsetWidth; s.style.animationDuration = (ms || 2000) + "ms"; s.classList.add("show");
  }
  let holdT;
  function hold(ms, fn) { const g = P.gen; P.busy = true; clearTimeout(holdT); holdT = setTimeout(() => { if (g !== P.gen) return; P.busy = false; if (fn) fn(); else anim("idle"); }, ms); }
  function goTo(x, y, then) {
    P.gen++; P.busy = false; clearTimeout(holdT); manualCam = false; vel.x = vel.y = 0;
    const t = nearestFree(x, y), path = findPath({ x: P.x, y: P.y }, t);
    if (!path) { say("Da komme ich nicht hin …", 1800); return; }
    P.path = path; P.then = then || null; P.seg = null;
    $("tool").innerHTML = "";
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
    else { P.x += dx / d * sp; P.y += dy / d * sp; }
    placePet();
    if ((P.dust -= dt) <= 0 && !reduce) { P.dust = 0.32; const u = document.createElement("div"); u.className = "dust"; u.style.left = P.x + rnd(-8, 8) + "px"; u.style.top = P.y - 2 + "px"; fx.appendChild(u); setTimeout(() => u.remove(), 750); }
  }

  // ---------- Effekte ----------
  function floatAt(x, y, html) { const d = document.createElement("div"); d.className = "wfloat"; d.innerHTML = html; d.style.left = x + "px"; d.style.top = y + "px"; fx.appendChild(d); setTimeout(() => d.remove(), 1450); }
  function sparks(x, y, n) { for (let k = 0; k < (n || 8); k++) { const s = document.createElement("div"); s.className = "wspark"; const a = (k / (n || 8)) * Math.PI * 2, r = rnd(30, 70); s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--dx", Math.cos(a) * r + "px"); s.style.setProperty("--dy", Math.sin(a) * r - 24 + "px"); fx.appendChild(s); setTimeout(() => s.remove(), 950); } }
  function waterArc(x0, y0, x1, y1) {
    for (let k = 0; k < 9; k++) {
      const d = document.createElement("div"); d.className = "drop"; fx.appendChild(d);
      const tx = x1 + rnd(-34, 34), ty = y1 + rnd(-8, 8), h = 40, fr = [];
      for (let s = 0; s <= 10; s++) { const t = s / 10; fr.push({ transform: `translate(${x0 + (tx - x0) * t}px, ${y0 + (ty - y0) * t - Math.sin(Math.PI * t) * h}px)`, opacity: s === 10 ? 0 : 1 }); }
      d.animate(fr, { duration: 560, delay: 250 + k * 80, fill: "both" }).onfinish = () => d.remove();
    }
  }
  const CAN = `<svg viewBox="0 0 60 44"><g class="tilt"><path d="M14 14 L42 14 L40 40 L16 40Z" fill="#7d8ca5" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M14 20 h28" stroke="#55647c" stroke-width="2"/><path d="M15 16 Q4 8 8 30" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><path d="M41 30 L56 14" stroke="#7d8ca5" stroke-width="5" stroke-linecap="round"/><ellipse cx="57" cy="13" rx="3.4" ry="2" fill="#55647c" stroke="${LN}" stroke-width="1.4" transform="rotate(-45 57 13)"/><circle cx="22" cy="27" r="3" fill="#eeb6b7" stroke="${LN}" stroke-width="1"/></g></svg>`;

  // ---------- Inventar ----------
  const ITEMS = [["blume", "Wildblumen"], ["holz", "Holz"], ["pilz", "Pilze"], ["beere", "Beeren"], ["fisch", "Fische"], ["ernte", "Ernte"]];
  function renderInv(bump) {
    $("inv").innerHTML = ITEMS.filter(([k]) => G.seen[k]).map(([k, l]) => `<span class="chip${bump === k ? " bump" : ""}" title="${l}">${ICON[k]}${G.inv[k] || 0}</span>`).join("") + (profile.name ? avatarHTML(profile, "2.6rem") : "");
  }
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
    { t: "Am Lagerfeuer", text: "Setz dich ans Lagerfeuer und röste Marshmallows.", goals: [["camp", 1, "Am Lagerfeuer sitzen"]], reward: "Gemütlich! Am Häuschen und über den Beeten hängen jetzt Lichterketten. Und Vergissmeinnicht-Samen!", seeds: ["vergissmeinnicht"], change: "lights" },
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
  function ev(name, n) {
    G.cnt[name] = (G.cnt[name] || 0) + (n || 1); renderQuest();
    const q = Q();
    if (!questBusy && !q.end && q.goals.every((gl) => prog(gl) >= gl[1])) { questBusy = true; setTimeout(questDone, 1300); }
  }
  function questDone() {
    const q = Q();
    openSheet(`<div class="lvup"><div class="sub" style="margin:0">Aufgabe erledigt</div><div class="big" style="font-size:clamp(2rem,6vw,3.2rem)">${q.t}</div><div class="petbox">${petEl(myPet, "cheer")}</div>
      <div class="letter" style="text-align:left">${q.reward}</div><div class="row"><button class="g-btn pink" id="qok">Weiter</button></div></div>`);
    const go = () => { closeSheet(); bg.onclick = (e) => { if (e.target === bg) closeSheet(); }; (q.seeds || []).forEach((s) => { if (!G.seeds.includes(s)) G.seeds.push(s); }); applyChange(q.change, () => { G.q++; startQuest(); G.mail = 1; draw(mailbox, "pop"); renderQuest(true); questBusy = false; save(); toast("Neue Aufgabe! ✉️"); }); };
    $("qok").onclick = go; bg.onclick = (e) => { if (e.target === bg) go(); };
  }
  function questSheet() {
    const q = Q();
    const done = QUESTS.slice(0, G.q).map((x) => `✓ ${x.t}`).join("<br>");
    openSheet(head("Aufgaben", `Brief ${Math.min(G.q + 1, QUESTS.length)} von ${QUESTS.length}`) +
      `<div class="letter"><h3>${q.t}</h3>${q.text}${q.goals.length ? `<div class="goals">${q.goals.map((gl) => `<div>${prog(gl) >= gl[1] ? "✓" : "○"} ${gl[2]}: ${prog(gl)}/${gl[1]}</div>`).join("")}</div>` : ""}</div>` +
      (done ? `<div class="done-list">${done}</div>` : ""));
  }
  $("quest").onclick = questSheet; $("questBtn").onclick = questSheet;

  // Welt verändert sich – Kamera fährt kurz hin
  let manualCam = false, camGoal = null;
  function cinematic(x, y, fn, done) {
    camGoal = { x, y }; manualCam = true;
    setTimeout(() => { fn(); setTimeout(() => { camGoal = null; manualCam = false; if (done) done(); }, 1900); }, 1300);
  }
  function applyChange(c, done) {
    if (!c) return done();
    if (c === "vase") return cinematic(house.x, house.y - 90, () => { G.flags.vase = 1; draw(house, "pop"); sparks(house.x - 90, house.y - 60, 10); sparks(house.x + 30, house.y - 60, 10); }, done);
    if (c === "forest") return cinematic(bramble.x, bramble.y - 40, () => { G.flags.forest = 1; bramble.el.classList.add("poof"); sparks(bramble.x, bramble.y - 40, 14); setTimeout(() => { bramble.hidden = true; draw(bramble); buildGrid(); }, 700); }, done);
    if (c === "bridge") return cinematic(bridge.x, bridge.y, () => { G.inv.holz = Math.max(0, (G.inv.holz || 0) - 6); renderInv(); G.flags.bridge = 1; draw(bridge, "pop"); sparks(bridge.x, bridge.y, 16); lanterns.forEach((l, k) => setTimeout(() => { l.hidden = false; draw(l, "pop"); }, 200 + k * 160)); buildGrid(); renderGlows(); }, done);
    if (c === "ducks") return cinematic(BR.steg.x, BR.steg.bot + 60, () => { G.flags.ducks = 1; ducks.forEach((d) => { d.hidden = false; draw(d, "pop"); }); sparks(BR.steg.x, BR.steg.bot + 80, 12); }, done);
    if (c === "fire") return cinematic(fire.x, fire.y - 30, () => { G.flags.fire = 1; draw(fire, "pop"); sparks(fire.x, fire.y - 30, 14); renderGlows(); }, done);
    if (c === "lights") return cinematic(1640, 1300, () => { G.flags.lights = 1; strl.hidden = false; draw(strl, "pop"); draw(house, "pop"); sparks(strl.x, strl.y - 20, 16); renderGlows(); }, done);
    done();
  }

  // ---------- Beete ----------
  function bedHTML(i) {
    const b = G.beds[i], st = b.t ? stageOf(b.g) : -1, n = b.t === "kuerbis" || b.t === "sonnenblume" ? 2 : 3;
    const plants = b.t ? Array.from({ length: n }, (_, j) => plantSVG(b.t, st).replace("<svg ", `<svg style="transform:translateY(${[0, -3, 2][j]}%) scale(${[0.94, 1.04, 0.97][j]})" `)).join("") : "";
    return `<div class="in"><div class="box"><div class="soil"></div><div class="pbar"><i style="width:${Math.round(b.g * 100)}%"></i></div></div><div class="plants${n === 2 ? " big" : ""}">${plants}</div><div class="thirst">${DROP}</div></div>`;
  }
  function bedState(i) {
    const o = beds[i], b = G.beds[i], el = o.el;
    el.classList.toggle("grow", !!b.t && b.g < 1); el.classList.toggle("ripe", !!b.t && b.g >= 1);
    el.classList.toggle("wet", !!b.w || raining); el.classList.toggle("dry", !(b.w || raining));
    el.classList.toggle("hint", (G.q === 0 && i === G.beds.findIndex((x) => !x.t)) || (G.q === 1 && !!b.t && !b.w));
  }
  function redrawBed(i, pop) { draw(beds[i]); bedState(i); if (pop) { const p = beds[i].el.querySelector(".plants"); p.classList.add("pop"); } }
  function bedStand(i) { const o = beds[i]; return { x: o.x - 6, y: o.y + 34 }; }
  function bedTap(i) {
    const b = G.beds[i], pl = b.t && plantById(b.t), s = bedStand(i), o = beds[i];
    if (!b.t) return seedSheet(i);
    if (b.g >= 1) return goThen(s.x, s.y, () => { anim("hop"); hold(900); setTimeout(() => harvest(i), 350); });
    if (!b.w && !raining) return goThen(s.x, s.y, () => {
      anim("side", false); $("tool").innerHTML = CAN; waterArc(P.x + 34, P.y - 52, o.x, o.y - 30);
      setTimeout(() => { b.w = 1; bedState(i); ev("water"); }, 900);
      hold(1300, () => { $("tool").innerHTML = ""; anim("cheer"); hold(1000); });
    });
    say(`${pl.name}: noch ${Math.ceil((1 - b.g) * GROW[b.t])} s 🌱`, 1800);
  }
  function seedSheet(i) {
    openSheet(head("Was pflanzen?", "Tipp auf einen Samen. " + petName + " läuft dann hin.") + `<div class="cards">${PLANTS.map((p) => { const ok = G.seeds.includes(p.id); return `<button class="card3" data-id="${p.id}" ${ok ? "" : "disabled"}><span class="pic">${plantSVG(p.id, 4)}</span><b class="${p.name.length > 12 ? "long" : ""}">${ok ? p.name : "???"}</b><small>${ok ? `wächst ${GROW[p.id]} s` : "Samen fehlen noch"}</small></button>`; }).join("")}</div>`);
    sheet.querySelectorAll(".card3[data-id]").forEach((c) => (c.onclick = () => {
      closeSheet(); const s = bedStand(i), id = c.dataset.id;
      goThen(s.x, s.y, () => { anim("think"); hold(900, () => { anim("hop"); hold(700); }); setTimeout(() => { if (G.beds[i].t) return; G.beds[i] = { t: id, g: 0, w: raining ? 1 : 0 }; redrawBed(i, true); sparks(beds[i].x, beds[i].y - 30, 8); ev("plant"); save(); }, 600); });
    }));
  }
  function harvest(i) {
    const b = G.beds[i]; if (!b.t || b.g < 1) return;
    const id = b.t; G.beds[i] = { t: null, g: 0, w: 0 };
    const o = beds[i]; redrawBed(i); sparks(o.x, o.y - 40, 12);
    G.inv.ernte = (G.inv.ernte || 0) + 1; G.seen.ernte = 1; renderInv("ernte");
    floatAt(o.x, o.y - 70, `+1 <span style="display:inline-block;width:34px">${plantSVG(id, 4)}</span>`);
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
        else {
          o.el.classList.add("picked");
          setTimeout(() => { o.hidden = true; draw(o); }, 600);
          if (o.kind === "wild") { gain("blume", 1, o.x, o.y - 60); ev("flower"); }
          if (o.kind === "mush") { gain("pilz", 1, o.x, o.y - 50); ev("mushroom"); }
          if (o.kind === "stick") { gain("holz", 1, o.x, o.y - 40); ev("wood"); }
        }
        sparks(o.x, o.y - 20, 6); save();
      }, 350);
      hold(1000);
    });
  }
  function shakeTree(o) {
    goThen(o.x + (P.x < o.x ? -50 : 50), o.y + 18, () => {
      face(o.x); anim("hop");
      const crown = o.el.querySelector(".crown"); if (crown) crown.animate([{ transform: "skewX(0)" }, { transform: "skewX(-6deg)" }, { transform: "skewX(5deg)" }, { transform: "skewX(-3deg)" }, { transform: "skewX(0)" }], { duration: 700 });
      for (let k = 0; k < 4; k++) setTimeout(() => leaf(o.x + rnd(-40, 40), o.y - rnd(90, 130)), k * 120);
      const inForest = islandAt(o.x, o.y) === "wald";
      if (inForest && Math.random() < 0.35) setTimeout(() => { gain("holz", 1, o.x, o.y - 60); ev("wood"); save(); }, 500);
      else if (Math.random() < 0.15) setTimeout(() => say(pick(["Nur Blätter 🍃", "Raschel raschel!", "Ein Vogel? Nein …"]), 1600), 500);
      hold(1200);
    });
  }
  function leaf(x, y) { const l = document.createElement("div"); l.className = "leaf"; l.style.left = x + "px"; l.style.top = y + "px"; if (Math.random() < 0.3) l.style.background = "#eeb6b7"; fx.appendChild(l); setTimeout(() => l.remove(), 7200); }

  // ---------- Teich, Lagerfeuer, Haus ----------
  const FISH = ["Stichling", "Goldfisch", "Forelle", "kleinen Karpfen", "Barsch"];
  function fishTap() {
    goThen(DOCKSPOT.x, DOCKSPOT.y, () => {
      anim("fish", false); P.busy = true;
      hold(7600, () => {
        if (Math.random() < 0.12) { say("Nur ein alter Stiefel 👢", 2200); anim("cry"); hold(2000); return; }
        gain("fisch", 1, P.x, P.y - 90); ev("fish"); say(`Ein ${pick(FISH)}!`, 2000); anim("cheer"); hold(1600); save();
      });
    });
  }
  function campTap() {
    if (!G.flags.fire) { face(fire.x); say("Das Feuer ist aus. Vielleicht später …", 2400); hold(2400); return; }
    anim("camp", false); hold(10000, () => { ev("camp"); anim("love"); hold(1800); save(); });
  }
  function houseTap() {
    anim("walkup");
    if (night > 0.55) {
      say("Gute Nacht … 💤", 1500);
      setTimeout(() => { const f = $("fade"); f.textContent = "Gute Nacht …"; f.classList.add("on"); setTimeout(() => { G.tod = 0.03; skyUpdate(); f.textContent = "Guten Morgen! ☀️"; setTimeout(() => { f.classList.remove("on"); anim("wave"); hold(1800); }, 1200); }, 1600); }, 900);
      return;
    }
    say("Bald kann ich hier rein! 🏡", 2200); hold(2200);
  }
  buildGrid();

  // ---------- Tag & Nacht, Regen ----------
  const SKYN = [[0, 0.25], [0.08, 0], [0.62, 0], [0.7, 0.4], [0.76, 1], [0.95, 1], [1, 0.25]];
  let night = 0, raining = false, rainLeft = 0;
  function skyUpdate() {
    let k = 0; while (SKYN[k + 1][0] < G.tod) k++;
    const a = SKYN[k], b = SKYN[k + 1]; night = a[1] + (b[1] - a[1]) * (G.tod - a[0]) / (b[0] - a[0]);
    document.documentElement.style.setProperty("--night", night.toFixed(3));
    document.documentElement.style.setProperty("--rain", raining ? 1 : 0);
    const dark = night > 0.01 || raining; if (veil.style.display !== (dark ? "" : "none")) { veil.style.display = dark ? "" : "none"; glows.style.display = night > 0.01 ? "" : "none"; }
    const isN = night > 0.5;
    if ($("clock").dataset.n !== String(isN)) { $("clock").dataset.n = isN; $("clock").innerHTML = isN ? `<svg viewBox="0 0 40 40"><path d="M26 6 A15 15 0 1 0 35 27 A12 12 0 1 1 26 6Z" fill="#fbf2d8" stroke="${LN}" stroke-width="2.2" stroke-linejoin="round"/></svg>` : `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#fbe3a6" stroke="${LN}" stroke-width="2.2"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<path d="M20 5 L20 8" stroke="${LN}" stroke-width="2.2" stroke-linecap="round" transform="rotate(${r} 20 20)"/>`).join("")}</svg>`; $("clock").style.background = isN ? "#475469" : ""; }
  }
  $("rain").innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${(i * 1.31) % 104}%;animation-duration:${0.55 + (i % 5) * 0.08}s;animation-delay:${-(i % 13) * 0.07}s"></i>`).join("");
  function startRain() { raining = true; rainLeft = 25; $("rain").classList.add("on"); G.beds.forEach((b, i) => { if (b.t) b.w = 1; bedState(i); }); toast("Es regnet – alle Beete werden gegossen ☔"); }
  function stopRain() { raining = false; $("rain").classList.remove("on"); G.beds.forEach((_, i) => bedState(i)); }

  // ---------- Schmetterlinge, Enten ----------
  const BF = (c) => `<svg viewBox="0 0 30 24"><g class="bob"><g class="wing wl"><path d="M15 12 C9 0 0 2 2 9 C3 13 9 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C9 15 4 20 7 22 C10 24 14 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><g class="wing wr"><path d="M15 12 C21 0 30 2 28 9 C27 13 21 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C21 15 26 20 23 22 C20 24 16 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><ellipse cx="15" cy="13" rx="1.4" ry="5" fill="${LN}"/><path d="M15 8 q-2 -4 -4 -5 M15 8 q2 -4 4 -5" stroke="${LN}" stroke-width=".9" fill="none"/></g></svg>`;
  const bfl = [["#f3a6b5", 1200, 360, 1900, 780], ["#9fc0e0", 1200, 360, 1900, 780], ["#f5d77d", 1250, 1150, 2000, 1600], ["#fffaf6", 2250, 1050, 2900, 1600], ["#f3a6b5", 2250, 1050, 2900, 1600], ["#f5d77d", 2250, 330, 2560, 560]].map(([c, x0, y0, x1, y1]) => { const el = document.createElement("div"); el.className = "bfly"; el.innerHTML = BF(c); fx.appendChild(el); const b = { el, x: rnd(x0, x1), y: rnd(y0, y1), box: [x0, y0, x1, y1] }; el.style.left = b.x + "px"; el.style.top = b.y + "px"; return b; });
  function flutter(b) {
    if (reduce) return;
    const fl = COLLECT.filter((o) => o.kind === "wild" && !o.hidden && o.x > b.box[0] && o.x < b.box[2] && o.y > b.box[1] && o.y < b.box[3]);
    let tx, ty, land = false;
    if (fl.length && Math.random() < 0.4) { const o = pick(fl); tx = o.x; ty = o.y - 34; land = true; } else { tx = rnd(b.box[0], b.box[2]); ty = rnd(b.box[1], b.box[3]); }
    const d = Math.hypot(tx - b.x, ty - b.y), dur = Math.max(2, d / 60);
    b.el.classList.remove("rest"); b.el.classList.toggle("flip", tx < b.x);
    b.el.style.transition = `left ${dur}s ease-in-out, top ${dur}s ease-in-out, opacity 2s`; b.x = tx; b.y = ty; b.el.style.left = tx + "px"; b.el.style.top = ty + "px"; b.el.style.opacity = night > 0.6 ? 0 : 1;
    setTimeout(() => { if (land) b.el.classList.add("rest"); setTimeout(() => flutter(b), land ? rnd(3000, 6000) : rnd(300, 1500)); }, dur * 1000);
  }
  bfl.forEach((b, i) => setTimeout(() => flutter(b), i * 700));
  function waterNear(x, y, r) { for (let n = 0; n < 40; n++) { const a = rnd(0, Math.PI * 2), d = rnd(0, r), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7; if (!onLand(px, py) && !Object.values(ISL).some((o) => inPoly(shape(o, 30), px, py))) return [px, py]; } return [x, y]; }
  function duckSwim() {
    if (G.flags.ducks && !reduce) ducks.forEach((d) => { const [x, y] = waterNear(BR.steg.x, BR.steg.bot + 140, 260); d.el.classList.toggle("flip", x < d.x); d.x = x; d.y = y; d.el.style.left = x + "px"; d.el.style.top = y + "px"; });
    setTimeout(duckSwim, rnd(4500, 7000));
  }
  // Segelboot treibt langsam umher
  function sailAway() { if (!reduce) { const [x, y] = waterNear(2150, 1900, 380); sail.el.style.transition = "left 22s ease-in-out, top 22s ease-in-out"; sail.el.classList.toggle("flipx", x < sail.x); sail.x = x; sail.y = y; sail.el.style.left = x + "px"; sail.el.style.top = y + "px"; } setTimeout(sailAway, 24000); }
  setTimeout(sailAway, 2000);
  // Tiere streifen über ihre Insel
  function roam(a) {
    if (!reduce && a.o.el && !a.o.el.classList.contains("off")) {
      let tx, ty; for (let n = 0; n < 30; n++) { const ang = rnd(0, Math.PI * 2), d = rnd(60, 260); tx = a.o.x + Math.cos(ang) * d; ty = a.o.y + Math.sin(ang) * d * 0.6; if (inIsl(a.isl, tx, ty, true) && Math.hypot(tx - P.x, ty - P.y) > 90) break; tx = null; }
      if (tx != null) {
        const d = Math.hypot(tx - a.o.x, ty - a.o.y), dur = d / a.speed, el = a.o.el;
        const faceLeft = tx < a.o.x; el.classList.toggle("flipx", a.o.kind === "bird" ? faceLeft : !faceLeft);
        el.style.transition = `left ${dur}s linear, top ${dur}s linear`; el.classList.add("moving"); a.o.x = tx; a.o.y = ty; el.style.left = tx + "px"; el.style.top = ty + "px"; el.style.zIndex = Math.round(ty);
        setTimeout(() => { el.classList.remove("moving"); }, dur * 1000);
        setTimeout(() => roam(a), dur * 1000 + rnd(2500, 7000)); return;
      }
    }
    setTimeout(() => roam(a), rnd(3000, 6000));
  }
  ANIMALS.forEach((a, i) => setTimeout(() => roam(a), 1500 + i * 700));
  // Tiere antippen
  ANIMALS.forEach((a) => { a.o.tap = () => { const o = a.o; goThen(o.x + (P.x < o.x ? -70 : 70), o.y + 6, () => { face(o.x); anim("wave"); say({ deer: "Hallo, kleines Reh! 🦌", boar: "Huch, ein Wildschwein!", rabbit: "Hopp hopp 🐰", raccoon: "Was machst du denn hier?", bird: "Piep piep!" }[o.kind] || "Hallo!", 2000); hold(2000); setTimeout(() => roam(a), 400); }); }; draw(a.o); });
  setTimeout(duckSwim, 1500);
  function ambientLeaves() {
    if (!reduce) { const vis = trees.filter((t) => Math.abs(t.x - cam.x) < vw() / S / 2 && Math.abs(t.y - cam.y) < vh() / S / 2); if (vis.length) { const t = pick(vis); leaf(t.x + rnd(-30, 30), t.y - rnd(80, 120)); } }
    setTimeout(ambientLeaves, rnd(3000, 7000));
  }
  setTimeout(ambientLeaves, 3000);
  // Windhauch: eine Welle läuft über den Bildschirm und bewegt Bäume, Büsche und Blumen
  function gust() {
    if (!reduce && !document.hidden) {
      const dir = Math.random() < 0.5 ? 1 : -1, l = cam.x - vw() / S / 2, wdt = vw() / S, k = rnd(0.7, 1.3);
      for (const o of E) {
        if (!o.el || o.hidden || o.el.classList.contains("off")) continue;
        const svg = o.el.firstElementChild; if (!svg || !svg.classList || !(svg.classList.contains("tree") || svg.classList.contains("bush") || svg.classList.contains("flower"))) continue;
        const u = clamp((o.x - l) / wdt, 0, 1), delay = (dir > 0 ? u : 1 - u) * 1400, amp = (svg.classList.contains("flower") ? 7 : svg.classList.contains("bush") ? 2.5 : 2) * k * dir;
        svg.animate([{ transform: "skewX(0)" }, { transform: `skewX(${-amp}deg)` }, { transform: `skewX(${amp * 0.45}deg)` }, { transform: `skewX(${-amp * 0.2}deg)` }, { transform: "skewX(0)" }], { duration: 2200, delay, easing: "ease-in-out" });
      }
    }
    setTimeout(gust, rnd(5000, 9000));
  }
  setTimeout(gust, 2500);

  // ---------- Kamera & Eingabe ----------
  const vw = () => view.clientWidth, vh = () => view.clientHeight;
  let S = 1; const cam = { x: P.x, y: P.y - 40 };
  function scale() { S = clamp(Math.min(vw() / 1100, vh() / 780), vw() < 700 ? 0.72 : 0.55, 1.25); }
  function clampCam() {
    const hw = vw() / S / 2, hh = vh() / S / 2, x = cam.x, y = cam.y;
    cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); cam.y = clamp(cam.y, Math.min(hh, H / 2), Math.max(H - hh, H / 2));
    if (cam.x !== x) vel.x = 0; if (cam.y !== y) vel.y = 0;
  }
  function applyCam() {
    clampCam();
    world.style.transform = `translate3d(${Math.round(vw() / 2 - cam.x * S)}px, ${Math.round(vh() / 2 - cam.y * S)}px, 0) scale(${S})`;
  }
  scale(); addEventListener("resize", () => { scale(); applyCam(); });
  let down = null; const vel = { x: 0, y: 0 }; let samples = [];
  view.addEventListener("pointerdown", (e) => { vel.x = vel.y = 0; samples = [[performance.now(), e.clientX, e.clientY]]; down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, id: e.pointerId }; });
  view.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 10) { down.moved = true; view.classList.add("drag"); try { view.setPointerCapture(e.pointerId); } catch (_) {} }
    if (down.moved) { manualCam = true; camGoal = null; cam.x = down.cx - dx / S; cam.y = down.cy - dy / S; clampCam(); }
    const now = performance.now(); samples.push([now, e.clientX, e.clientY]); while (samples.length > 2 && now - samples[0][0] > 90) samples.shift();
  });
  view.addEventListener("pointerup", (e) => {
    if (!down) return; const d = down; down = null; view.classList.remove("drag");
    if (d.moved) {
      const now = performance.now(), a = samples[0], dt = (now - a[0]) / 1000;
      if (dt > 0.008 && now - samples[samples.length - 1][0] < 60) { vel.x = -(e.clientX - a[1]) / dt / S; vel.y = -(e.clientY - a[2]) / dt / S; const sp = Math.hypot(vel.x, vel.y), mx = 2600; if (sp > mx) { vel.x *= mx / sp; vel.y *= mx / sp; } }
      return;
    }
    if (e.target.closest(".pet")) return;
    const sp = e.target.closest(".sp.tap");
    if (sp) { const o = E[+sp.dataset.i]; if (o && o.tap) { o.tap(); return; } }
    const r = view.getBoundingClientRect(), wx = cam.x + (e.clientX - r.left - vw() / 2) / S, wy = cam.y + (e.clientY - r.top - vh() / 2) / S;
    const m = document.createElement("div"); m.className = "tapmark"; m.style.left = wx + "px"; m.style.top = wy + "px"; fx.appendChild(m); setTimeout(() => m.remove(), 650);
    goTo(wx, wy);
  });
  view.addEventListener("pointercancel", () => { down = null; view.classList.remove("drag"); });
  $("findIcon").innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="7" fill="none" stroke="${LN}" stroke-width="2.2"/><circle cx="12" cy="12" r="2.6" fill="#eeb6b7" stroke="${LN}" stroke-width="1.4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4" stroke="${LN}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  $("findBtn").onclick = () => { manualCam = false; camGoal = null; };

  // ---------- Takt ----------
  let last = performance.now(), saveIn = 4;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden) {
      stepPet(dt);
      // Kamera
      if (manualCam && !down && (vel.x || vel.y)) { cam.x += vel.x * dt; cam.y += vel.y * dt; const k = Math.exp(-dt * 3.2); vel.x *= k; vel.y *= k; if (Math.hypot(vel.x, vel.y) < 8) vel.x = vel.y = 0; }
      const tgt = camGoal || (!manualCam ? { x: P.x, y: P.y - 40 } : null);
      if (tgt) { const k = Math.min(1, dt * (camGoal ? 2.2 : 3.2)); cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k; }
      applyCam();
      tick(dt);
    }
    requestAnimationFrame(frame);
  }
  let tickAcc = 0;
  function cull() {
    const hw = vw() / S / 2 + 260, hh = vh() / S / 2 + 260, l = cam.x - hw, r = cam.x + hw, t = cam.y - hh, b = cam.y + hh + 200;
    for (const o of E) if (o.el) { const on = o.x + o.w / 2 > l && o.x - o.w / 2 < r && o.y > t && o.y - o.w * 1.6 < b; if (o.el.classList.contains("off") === on) o.el.classList.toggle("off", !on); }
  }
  function tick(dt) {
    tickAcc += dt; if (tickAcc < 0.2) return; const d = tickAcc; tickAcc = 0;
    G.tod = (G.tod + d / DAY) % 1; skyUpdate();
    if (!raining) { if ((G.rainIn -= d) <= 0) { G.rainIn = rnd(320, 520); startRain(); } } else if ((rainLeft -= d) <= 0) stopRain();
    G.beds.forEach((b, i) => {
      if (!b.t || b.g >= 1 || !(b.w || raining)) return;
      const st = stageOf(b.g); b.g = Math.min(1, b.g + d / GROW[b.t]);
      if (stageOf(b.g) !== st) { redrawBed(i, true); if (b.g >= 1) sparks(beds[i].x, beds[i].y - 50, 8); }
      else { const bar = beds[i].el.querySelector(".pbar i"); if (bar) bar.style.width = Math.round(b.g * 100) + "%"; }
    });
    cull();
    COLLECT.forEach((o) => { if (G.picked[o.cid] > 0 && (G.picked[o.cid] -= d) <= 0) { delete G.picked[o.cid]; o.hidden = false; draw(o, "respawn"); } });
    // Leerlauf: kleine Animationen
    if (!P.path.length && !P.busy) { P.idle += d; if (P.idle > 9) { P.idle = 0; const a = night > 0.7 ? pick(["sleep", "yawn", "look"]) : pick(["look", "yawn", "think", "hop", "love", "wave", "dance"]); petPlay(pe, a); P.anim = a; setTimeout(() => { if (!P.path.length && !P.busy && P.anim === a) anim("idle"); }, a === "sleep" ? 7000 : 3000); } }
    if ((saveIn -= d) <= 0) { saveIn = 4; save(); }
  }

  // ---------- Start ----------
  placePet(); renderInv(); renderQuest(); skyUpdate(); G.beds.forEach((_, i) => bedState(i)); applyCam(); cull();
  anim("wave"); hold(1800);
  if (G.q === 0 && !G.cnt.plant) setTimeout(() => say(`Hallo ${profile.name || ""}! Tipp irgendwo hin, dann laufe ich los.`.replace("  ", " "), 4200), 700);
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) save(); });
  addEventListener("pagehide", save);
  window.__welt = { grid: () => grid, GW, GH, CELL, G, P, cam, goTo, setTod: (t) => { G.tod = t; skyUpdate(); }, startRain, ev, beds, E, buildGrid, save, jump: (x, y) => { P.x = x; P.y = y; placePet(); cam.x = x; cam.y = y; } };
})();
