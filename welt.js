// Offene Welt: Begleiter läuft per Tippen herum, sammelt, gärtnert, angelt. Aufgaben verändern die Welt.
// Zeit läuft nur, solange gespielt wird (Seite sichtbar).
(function () {
  const $ = (id) => document.getElementById(id);
  const LN = "#5e4131";
  const W = 2800, H = 2200, CELL = 20, GW = W / CELL, GH = H / CELL, DAY = 600;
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
  const fresh = () => ({ x: 1220, y: 1160, inv: {}, seen: {}, seeds: ["radieschen", "tulpe"], beds: Array.from({ length: 6 }, () => ({ t: null, g: 0, w: 0 })), q: 0, qBase: {}, cnt: {}, flags: {}, tod: 0.1, picked: {}, rainIn: 320, mail: 1 });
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

  // ---------- Wasser & Begehbarkeit ----------
  // Catmull-Rom: weiche Linie durch Punkte (für Bach und Wege)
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
  const STREAM = curve([[2000, 60], [1985, 300], [1950, 520], [1920, 760], [1936, 980], [1925, 1200], [1918, 1450], [1935, 1660], [1952, 1900], [1938, 2220]], 10);
  const streamX = (y) => { for (let i = 1; i < STREAM.length; i++) if (STREAM[i][1] >= y) { const a = STREAM[i - 1], b = STREAM[i], t = (y - a[1]) / (b[1] - a[1] || 1); return a[0] + (b[0] - a[0]) * t; } return STREAM[STREAM.length - 1][0]; };
  const CHANNEL = curve([[1935, 1560], [2010, 1500], [2080, 1440], [2140, 1395]], 8);
  const POND = { x: 2360, y: 1300, rx: 270, ry: 170 };
  const inPond = (x, y) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 < 1;
  const inStream = (x, y) => Math.abs(x - streamX(y)) < 42 || CHANNEL.some((p) => Math.hypot(p[0] - x, p[1] - y) < 28);
  const DOCK = { x0: 2095, x1: 2232, y0: 1318, y1: 1344 };
  const DOCKW = { x0: 2040, x1: 2232, y0: 1316, y1: 1346 };
  const BRIDGE = { x0: 1858, x1: 1980, y0: 1430, y1: 1476 };
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const BARRIERS = [
    { x0: 960, x1: 1372, y0: 850, y1: 886 }, { x0: 1428, x1: 1890, y0: 850, y1: 886 }, // Steinmauer mit Tritt
    { x0: 1040, x1: 1298, y0: 1314, y1: 1346 }, { x0: 1374, x1: 1852, y0: 1314, y1: 1346 }, // Hofzaun Süd mit Tor
    { x0: 1026, x1: 1054, y0: 880, y1: 1346 }, { x0: 1826, x1: 1854, y0: 880, y1: 1346 }, // Hofzaun West/Ost
    { x0: 895, x1: 992, y0: 120, y1: 1418 }, { x0: 895, x1: 992, y0: 1528, y1: 2140 }, // Waldrand
    { x0: 880, x1: 1000, y0: 1410, y1: 1536, flag: "forest" }, // Dornen
    { x0: 960, x1: 1915, y0: 1866, y1: 1904 } // Hecke vor der Obstwiese
  ];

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

  // ---------- Welt nach Plan ----------
  const trees = [];
  const near = (x, y, pts, d) => pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < d);
  function tree(x, y, kind, v, size) {
    const base = kind === "pine" ? 92 : kind === "birch" ? 76 : kind === "willow" ? 230 : 128;
    const o = add({ kind: "tree", x, y, w: base * (size || 1), foot: kind === "willow" ? [44, 20] : [36, 16], html: () => (kind === "pine" ? WS.pine() : kind === "birch" ? WS.birch() : kind === "willow" ? WS.willow() : WS.tree(v)) });
    o.tap = () => shakeTree(o); trees.push(o); return o;
  }
  const blossom = () => (R() < 0.5 ? 0 : R() < 0.5 ? 1 : 2);

  // 1 · Hof
  const house = S0("house", 1190, 1082, 300, () => WS.house({ vase: G.flags.vase, lights: G.flags.lights, roses: true }), [262, 84], { tap: () => goThen(1190, 1118, houseTap) });
  S0("woodpile", 1072, 1098, 84, () => WS.woodpile(), [78, 18], { tap: () => goThen(1072, 1130, () => { face(1072); say("Schön ordentlich gestapelt 🪵", 1800); hold(1800); }) });
  S0("barrel", 1452, 1108, 46, () => WS.barrel(), [40, 14]);
  S0("shed", 1772, 968, 124, () => WS.shed(), [106, 34], { tap: () => goThen(1772, 1005, () => { anim("walkup"); say("Hier wohnen Rechen und Gießkanne.", 2000); hold(2000); }) });
  S0("clothes", 1596, 962, 210, () => WS.clothes(), null);
  const shade = tree(1095, 1232, "tree", 2, 1.3);
  S0("bench", 1172, 1288, 100, () => WS.bench(), [88, 14], { tap: () => goThen(1172, 1300, () => { anim("sleep"); hold(6000, () => anim("yawn")); }) });
  [1100, 1214, 1432, 1546, 1660, 1772].forEach((x, k) => S0("border", x, 1318, 110, () => WS.border(k), null));
  [[1095, 900], [1180, 900], [1640, 890]].forEach(([x, y], k) => S0("border", x, y + 14, 90, () => WS.border(k + 3), null));
  // Zaun rundherum, Tor im Süden
  for (let x = 1090; x < 1300; x += 98) S0("fence", x, 1340, 100, () => WS.fence(), null);
  for (let x = 1422; x < 1850; x += 98) S0("fence", Math.min(x, 1802), 1340, 100, () => WS.fence(), null);
  S0("gate", 1336, 1342, 112, () => WS.gate(true), null);
  for (let y = 920; y <= 1300; y += 40) { S0("fencev", 1040, y, 22, () => WS.fencev(), null); S0("fencev", 1840, y, 22, () => WS.fencev(), null); }
  // Steinmauer zur Wiese mit Holztritt
  for (let x = 1000; x < 1890; x += 104) if (Math.abs(x - 1400) > 60) S0("wall", x, 884, 110, () => WS.wall((x / 104) % 2 > 1), null);
  S0("stile", 1400, 886, 96, () => WS.stile(), null);
  // Beete
  const beds = [];
  [[1520, 1140], [1645, 1140], [1770, 1140], [1520, 1258], [1645, 1258], [1770, 1258]].forEach(([x, y], i) => beds.push(add({ kind: "bed", x, y, w: 116, h: 94, foot: [116, 50], cls: "plot", bed: i, html: () => bedHTML(i), tap: () => bedTap(i) })));
  const strl = S0("lights", 1645, 1078, 400, () => WS.strlights(), null, { hidden: !G.flags.lights });
  // 2 · Wegkreuz
  const mailbox = S0("mail", 1406, 1376, 40, () => WS.mailbox(G.mail), [16, 10], { tap: () => goThen(1384, 1400, () => { face(1406); anim("think"); setTimeout(() => { G.mail = 0; draw(mailbox); questSheet(); anim("idle"); }, 700); }) });
  S0("signpost", 1252, 1482, 124, () => WS.signpost(), [14, 8], { tap: () => goThen(1252, 1510, () => { anim("look"); say("Wiese ↑  Teich →  Wald ←  Obst ↓", 2600); hold(2600); }) });
  tree(1110, 1660, "tree", 2, 1.1); tree(1660, 1705, "tree", 0); tree(1830, 1580, "tree", 1, 0.9); tree(1010, 1820, "tree", 1);
  S0("rock", 1500, 1640, 58, () => WS.rock(1), [46, 14]); S0("bush", 1210, 1790, 92, () => WS.bush(false), [64, 20]); S0("bush", 1590, 1810, 92, () => WS.bush(false), [64, 20]);
  // 3 · Blumenwiese
  [[1048, 252], [1110, 264], [1172, 250]].forEach(([x, y]) => S0("hive", x, y, 50, () => WS.hive(), [42, 14], { tap: () => goThen(x, y + 40, () => { anim("look"); say("Summ summ 🐝", 1800); hold(1800); }) }));
  const oldTree = tree(1560, 410, "tree", 1, 1.75);
  const picnic = S0("picnic", 1672, 480, 130, () => WS.picnic(), null, { flat: true, z: 3, tap: () => goThen(1646, 520, () => { face(1700); anim("love"); say("Picknick mit Aussicht 🧺", 2200); hold(2800, () => { anim("yawn"); hold(2400); }); }) });
  tree(1840, 560, "tree", 0); tree(1010, 640, "tree", 2, 0.95); tree(1860, 240, "tree", 1, 0.9);
  S0("bush", 1260, 330, 92, () => WS.bush(false), [64, 20]); S0("bush", 1730, 800, 92, () => WS.bush(false), [64, 20]);
  S0("rock", 1480, 730, 58, () => WS.rock(0), [46, 14]); S0("rock", 1100, 770, 58, () => WS.rock(1), [46, 14]);
  // 4 · Wald: Waldrand, Lichtung, Bäume in Gruppen
  const CLEAR = { x: 540, y: 1352, r: 215 };
  const TRAIL = curve([[1330, 1500], [1150, 1525], [990, 1472], [830, 1420], [680, 1385], [590, 1360]], 20);
  for (let y = 150; y < 2130; y += 46) {
    if (y > 1405 && y < 1540) continue;
    const x = 944 + Math.sin(y / 140) * 18 + (R() - 0.5) * 16, r = R();
    if (r < 0.55) S0("hedge", x, y, 96 + R() * 20, () => WS.hedge(), null);
    else if (r < 0.8) tree(x - 10, y, R() < 0.5 ? "pine" : "tree", 1, 0.9);
    else S0("fern", x + 10, y, 54, () => WS.fern(), null);
  }
  const bramble = S0("bramble", 948, 1520, 150, () => WS.bramble(), null, { tap: () => goThen(1030, 1490, () => say("Zu viele Dornen … ich brauche eine Gartenschere.", 3000)) });
  if (G.flags.forest) bramble.hidden = true;
  const fire = S0("fire", 562, 1362, 92, () => WS.campfire(!!G.flags.fire), [70, 20], { tap: () => goThen(498, 1366, campTap) });
  S0("log", 564, 1290, 74, () => WS.logseat(), [64, 14]); S0("log", 640, 1418, 74, () => WS.logseat(), [64, 14]);
  S0("tent", 410, 1280, 130, () => WS.tent(), [112, 28], { tap: () => goThen(410, 1318, () => { anim("walkup"); say("Mein kleines Zelt ⛺", 1800); hold(1800); }) });
  S0("fairy", 300, 980, 120, () => WS.fairy(), null, { flat: true, z: 2, tap: () => goThen(300, 1030, () => { anim("dance"); say("Ein Feenring! ✨", 2000); hold(3000); }) });
  S0("log2", 650, 830, 150, () => WS.log(), [134, 22]);
  [[250, 1200], [700, 1660], [420, 640], [180, 1720]].forEach(([x, y]) => S0("stump", x, y, 56, () => WS.stump(), [44, 14]));
  const keep = [[CLEAR.x, CLEAR.y], [300, 980], [650, 830]];
  const forestTrees = [];
  for (let n = 0; n < 900 && forestTrees.length < 70; n++) {
    const x = 130 + R() * 740, y = 180 + R() * 1930;
    if (R() > 0.45 + (900 - x) / 1300) continue;
    if (Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.15) < CLEAR.r + 50 || near(x, y, TRAIL, 85) || near(x, y, keep.slice(1), 110)) continue;
    if (forestTrees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 98)) continue;
    forestTrees.push([x, y]);
    tree(x, y, R() < 0.38 ? "pine" : "tree", R() < 0.1 ? 3 : R() < 0.7 ? 1 : 0, 0.9 + R() * 0.35);
  }
  for (let i = 0; i < 46; i++) { const x = 130 + R() * 760, y = 200 + R() * 1900; if (near(x, y, TRAIL, 50) || near(x, y, forestTrees, 40)) continue; S0("fern", x, y, 44 + R() * 18, () => WS.fern(), null); }
  [[700, 1500, 1], [380, 1120, 0], [160, 400, 1], [800, 1900, 0]].forEach(([x, y, v]) => S0("rock", x, y, 58, () => WS.rock(v), [46, 14]));
  // 5 · Bach mit Quelle und Brücke
  S0("spring", 2000, 150, 160, () => WS.spring(), null);
  const bridge = add({ kind: "bridge", x: 1918, y: 1453, w: 170, flat: true, z: 2, html: () => WS.bridge(!!G.flags.bridge), tap: () => { if (!G.flags.bridge) goThen(1820, 1460, () => say("Die Brücke ist kaputt. Ich brauche Holz.", 2800)); } });
  // 6 · Teich
  tree(2600, 1105, "willow"); [[2200, 650], [2300, 730], [2140, 800], [2430, 610], [2530, 700], [2360, 520]].forEach(([x, y]) => tree(x, y, "birch", 0, 0.9 + R() * 0.25));
  [[2120, 1232], [2180, 1460], [2560, 1440], [2650, 1330], [2420, 1140], [2300, 1484], [2470, 1470]].forEach(([x, y]) => S0("reed", x, y, 40, () => WS.reed(), null));
  S0("frog", 2470, 1250, 52, () => WS.frog(), null, { flat: true, z: 3, tap: () => goThen(DOCK.x1 - 14, 1332, () => { face(2470); say("Quak! 🐸", 1800); anim("wave"); hold(1800); }) });
  S0("boat", 2262, 1374, 120, () => WS.boat(), null, { flat: true, z: 3 });
  S0("bench", 2420, 1556, 100, () => WS.bench(), [88, 14], { tap: () => goThen(2420, 1574, () => { anim("walkup"); say("Was für ein Ausblick …", 2200); hold(2600, () => { anim("sleep"); hold(5000); }); }) });
  [[2560, 1580, 0], [2200, 1660, 1], [2660, 900, 1]].forEach(([x, y, v]) => S0("rock", x, y, 58, () => WS.rock(v), [46, 14]));
  [[2080, 940, 2], [2650, 1700, 0], [2150, 1860, 1], [2440, 1960, 2], [2700, 1500, 1]].forEach(([x, y, v]) => tree(x, y, v === 1 ? "pine" : "tree", v));
  const lanterns = [[1282, 1364], [1396, 1528], [1836, 1414], [2004, 1498], [1452, 892], [1016, 1402], [2100, 1300]].map(([x, y]) => S0("lantern", x, y, 36, () => WS.lantern(), [10, 8], { hidden: !G.flags.bridge }));
  const ducks = [0, 1].map((k) => add({ kind: "duck", x: 2360 + (k ? 90 : -60), y: 1300 + (k ? 50 : -40), w: 48, flat: true, z: 4, cls: "duck", html: () => WS.duck(), hidden: !G.flags.ducks }));
  // 7 · Obstwiese (noch zu)
  for (let x = 1000; x < 1900; x += 62) if (Math.abs(x - 1350) > 64) S0("hedge", x, 1898 + (Math.floor(x / 62) % 2) * 6, 96, () => WS.hedge(), null);
  S0("gate", 1350, 1900, 112, () => WS.gate(false), null, { tap: () => goThen(1350, 1836, () => say("Hier geht es bald weiter … 🍎", 2600)) });
  S0("sign", 1446, 1852, 74, () => WS.sign("OBST · BALD"), [10, 8]);
  for (let row = 0; row < 2; row++) for (let x = 1060 + row * 70; x < 1840; x += 150) tree(x, 2000 + row * 100, "tree", 3, 0.95).tap = null;
  // Rand der Welt: Bäume oben und rechts
  for (let x = 980; x < 2760; x += 86) if (Math.abs(x - 2000) > 110) tree(x + R() * 30, 64 + R() * 50, R() < 0.35 ? "pine" : "tree", 1, 0.95);
  for (let y = 180; y < 2160; y += 92) tree(2742 + R() * 30, y, R() < 0.5 ? "pine" : "tree", 1);
  for (let x = 1990; x < 2720; x += 96) tree(x + R() * 30, 2150 + R() * 30, R() < 0.4 ? "pine" : "tree", R() < 0.5 ? 1 : 0);

  // Sammelsachen (wachsen nach)
  const COLLECT = [];
  function collectible(kind, x, y, extra) {
    const id = kind + COLLECT.length;
    const o = add(Object.assign({ kind, cid: id, x, y, w: kind === "berry" ? 92 : kind === "stick" ? 46 : kind === "mush" ? 34 : 30, tap: () => collectTap(o) }, extra));
    o.html = () => (kind === "wild" ? WS.wild(o.color) : kind === "mush" ? WS.mushroom() : kind === "stick" ? WS.stick() : WS.bush(!G.picked[id]));
    if (kind === "berry") o.foot = [66, 20];
    if (kind !== "berry" && G.picked[id]) o.hidden = true;
    COLLECT.push(o); return o;
  }
  const DRIFTS = [[1180, 480, 140, 80, "rosa"], [1720, 680, 120, 70, "gelb"], [1260, 740, 120, 60, "blau"], [1770, 300, 100, 60, "weiss"]];
  DRIFTS.forEach(([cx, cy, rx, ry, c]) => { for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.9; collectible("wild", cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, { color: c }); } });
  [[2250, 1580, "gelb"], [2500, 1660, "rosa"], [2620, 820, "blau"], [2300, 880, "weiss"], [2180, 1010, "rosa"], [1110, 1560, "rosa"], [1760, 1650, "gelb"]].forEach(([x, y, c]) => collectible("wild", x, y, { color: c }));
  const nearTree = () => { const t = pick(forestTrees); return [t[0] + (R() < 0.5 ? -1 : 1) * (40 + R() * 30), t[1] + 10 + R() * 30]; };
  for (let i = 0; i < 12; i++) { const [x, y] = nearTree(); collectible("stick", x, y); }
  for (let i = 0; i < 10; i++) { const [x, y] = nearTree(); collectible("mush", x, y); }
  [[760, 1330], [860, 1500], [470, 1560], [330, 1180], [690, 1180], [600, 1580], [250, 1450]].forEach(([x, y]) => collectible("berry", x, y));

  // ---------- Boden (ein großes SVG) ----------
  const ptsToD = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
  const PATH_GRAVEL = [
    curve([[1336, 1330], [1333, 1420], [1330, 1500]]),
    curve([[1400, 880], [1396, 990], [1380, 1150], [1345, 1260], [1336, 1340]]),
    curve([[1330, 1500], [1560, 1530], [1770, 1475], [1918, 1452], [2010, 1420], [2070, 1360], [2100, 1332]]),
    curve([[1330, 1500], [1342, 1700], [1350, 1880]]),
    curve([[1330, 1500], [1150, 1525], [990, 1472]])
  ];
  const PATH_EARTH = [curve([[990, 1472], [830, 1420], [680, 1385], [590, 1360]])];
  const PATH_TRAMPLE = [curve([[1400, 860], [1428, 720], [1500, 560], [1560, 470], [1630, 492]])];
  function groundSVG() {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${WS.symbols}</defs><rect width="${W}" height="${H}" fill="#c2caa2"/>`, A = "";
    // Zonen
    let fe = "M0 0 L960 0"; for (let y = 0; y <= H; y += 40) fe += ` L${960 + Math.sin(y / 140) * 22} ${y}`; s += `<path d="${fe} L0 ${H}Z" fill="#a9b689"/>`;
    s += `<rect x="960" y="100" width="${1900 - 960}" height="780" rx="60" fill="#cfd5ae"/>`;
    s += `<rect x="1040" y="880" width="800" height="455" fill="#c9d1a6"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${1040 + i * 80}" y="880" width="40" height="455" fill="#fff" opacity=".05"/>`).join("")}`;
    s += `<rect x="960" y="1900" width="960" height="300" fill="#b7c394"/>`;
    for (let i = 0; i < 30; i++) { const x = R() * W, y = R() * H; s += `<ellipse cx="${x}" cy="${y}" rx="${80 + R() * 150}" ry="${40 + R() * 70}" fill="${x < 940 ? "#9fad80" : R() < 0.5 ? "#cdd3ae" : "#b8c298"}" opacity=".5"/>`; }
    s += `<ellipse cx="${CLEAR.x}" cy="${CLEAR.y}" rx="${CLEAR.r}" ry="${CLEAR.r * 0.82}" fill="#c9bf9f" opacity=".75"/><ellipse cx="${CLEAR.x}" cy="${CLEAR.y}" rx="${CLEAR.r * 0.7}" ry="${CLEAR.r * 0.55}" fill="#d4c9aa" opacity=".6"/>`;
    // Blumenteppiche
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => (s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.25}" ry="${ry * 1.25}" fill="${{ rosa: "#eeb6b7", gelb: "#f5d77d", blau: "#9fb8d6", weiss: "#fffaf6" }[c]}" opacity=".22"/>`));
    // Laub im Wald
    const lc = ["#8a9c6b", "#c9a98f", "#a8817c", "#b9c39c", "#d6b49a"];
    for (let i = 0; i < 420; i++) { const x = 40 + R() * 900, y = 60 + R() * 2100; if (x > 930) continue; s += `<use href="#leafbit" x="${x}" y="${y}" width="10" height="7" color="${lc[i % 5]}"/>`; }
    // Bach mit Ufer, Teich mit Sandufer
    const bankL = STREAM.map((p) => [p[0] - 54, p[1]]), bankR = STREAM.map((p) => [p[0] + 54, p[1]]).reverse();
    s += `<path d="${ptsToD(bankL.concat(bankR))}Z" fill="#e3d6c3"/><path d="${ptsToD(CHANNEL)}" stroke="#e3d6c3" stroke-width="80" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx + 34}" ry="${POND.ry + 28}" fill="#e3d6c3"/><ellipse cx="${POND.x + 10}" cy="${POND.y + 6}" rx="${POND.rx + 20}" ry="${POND.ry + 16}" fill="#d8c8b2"/>`;
    const wl = STREAM.map((p) => [p[0] - 42, p[1]]), wr = STREAM.map((p) => [p[0] + 42, p[1]]).reverse();
    s += `<path d="${ptsToD(CHANNEL)}" stroke="${LN}" stroke-width="58" fill="none" stroke-linecap="round"/><path d="${ptsToD(CHANNEL)}" stroke="#9fb8d6" stroke-width="53" fill="none" stroke-linecap="round"/>`;
    s += `<path d="${ptsToD(wl.concat(wr))}Z" fill="#9fb8d6" stroke="${LN}" stroke-width="2.4"/>`;
    s += `<ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx}" ry="${POND.ry}" fill="#9fb8d6" stroke="${LN}" stroke-width="2.4"/><ellipse cx="${POND.x + 22}" cy="${POND.y + 14}" rx="${POND.rx - 46}" ry="${POND.ry - 36}" fill="#8fabcd"/>`;
    s += `<path d="${ptsToD(CHANNEL.slice(2, -1))}" stroke="#9fb8d6" stroke-width="50" fill="none"/>`;
    for (let k = -1; k <= 1; k++) A += `<path class="flow" d="${ptsToD(STREAM.map((p) => [p[0] + k * 17, p[1]]))}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="14 46" stroke-linecap="round" opacity=".55" style="animation-delay:${k * 0.7}s"/>`;
    A += `<path class="flow" d="${ptsToD(CHANNEL)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="12 40" opacity=".5"/>`;
    [[1928, 640], [1908, 1060], [1950, 1760], [1960, 2000]].forEach(([x, y]) => (s += `<ellipse cx="${x}" cy="${y}" rx="11" ry="7" fill="#bdb0a9" stroke="${LN}" stroke-width="1.4"/><path d="M${x - 16} ${y + 6} q16 6 32 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7"/>`));
    A += `<g class="fishshadow"><ellipse cx="2330" cy="1280" rx="16" ry="6" fill="#55647c" opacity=".35"/><path d="M2346 1280 l10 -6 l0 12z" fill="#55647c" opacity=".35"/></g><g class="fishshadow" style="animation-delay:-7s;animation-duration:22s"><ellipse cx="2450" cy="1350" rx="12" ry="5" fill="#55647c" opacity=".3"/></g>`;
    [[2280, 1230], [2500, 1340], [2380, 1390], [2540, 1250]].forEach(([x, y], i) => (A += `<ellipse class="ripple" cx="${x}" cy="${y}" rx="18" ry="6" fill="none" stroke="#fff" stroke-width="1.6" style="animation-delay:${i * 0.9}s"/>`));
    [[2470, 1222, 24], [2290, 1360, 20], [2530, 1390, 18], [2590, 1290, 22], [2400, 1200, 16]].forEach(([x, y, r], i) => (s += `<path d="M${x} ${y} m${r} 0 a${r} ${r * 0.5} 0 1 1 -${r * 0.4} -${r * 0.45} L${x} ${y}Z" fill="#a5b585" stroke="${LN}" stroke-width="1.6"/>${i === 2 || i === 4 ? `<g transform="translate(${x} ${y - 4})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-5" rx="3.4" ry="5" fill="#f6d3d3" stroke="${LN}" stroke-width="1" transform="rotate(${a})"/>`).join("")}<circle r="2" fill="#f5d77d"/></g>` : ""}`));
    // Wege: Kies mit Randsteinen, Waldweg aus Erde, Trampelpfad
    PATH_TRAMPLE.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#dfe0c0" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/><path d="${ptsToD(p)}" fill="none" stroke="#e8e2cc" stroke-width="18" stroke-dasharray="26 18" stroke-linecap="round"/>`));
    PATH_EARTH.forEach((p) => { s += `<path d="${ptsToD(p)}" fill="none" stroke="#a88f78" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/><path d="${ptsToD(p)}" fill="none" stroke="#c4a88e" stroke-width="54" stroke-linecap="round" stroke-linejoin="round"/>`; for (let i = 6; i < p.length - 4; i += 9) { const [x, y] = p[i]; s += `<path d="M${x - 22} ${y - 18} q12 14 8 34" stroke="#8a6248" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>`; } });
    PATH_GRAVEL.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#c9b5a6" stroke-width="62" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATH_GRAVEL.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#eadfd4" stroke-width="52" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATH_GRAVEL.forEach((p) => { for (let i = 0; i < p.length; i += 2) { const [x, y] = p[i], q = p[Math.min(i + 1, p.length - 1)], a = Math.atan2(q[1] - y, q[0] - x) + Math.PI / 2; for (const side of [-1, 1]) s += `<use href="#pebble" x="${x + Math.cos(a) * 29 * side - 6}" y="${y + Math.sin(a) * 29 * side - 3}" width="12" height="7"/>`; if (R() < 0.7) s += `<circle cx="${x + (R() - 0.5) * 34}" cy="${y + (R() - 0.5) * 30}" r="${1.4 + R() * 1.6}" fill="#d6c6b9"/>`; } });
    [[1190, 1132], [1232, 1168], [1278, 1202], [1318, 1228]].forEach(([x, y]) => (s += `<ellipse cx="${x}" cy="${y}" rx="22" ry="11" fill="#d6c6b9" stroke="${LN}" stroke-width="1.6"/><path d="M${x - 10} ${y - 3} q8 -3 14 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".6"/>`));
    // Steg
    s += `<g><rect x="${DOCK.x0}" y="${DOCK.y0 - 4}" width="${DOCK.x1 - DOCK.x0 + 8}" height="${DOCK.y1 - DOCK.y0 + 8}" rx="3" fill="#c9a98f" stroke="${LN}" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${DOCK.x0 + 14 + i * 14} ${DOCK.y0 - 3} L${DOCK.x0 + 14 + i * 14} ${DOCK.y1 + 3}" stroke="${LN}" stroke-width="1" opacity=".4"/>`).join("")}${[DOCK.x0 + 60, DOCK.x1].map((x) => `<circle cx="${x}" cy="${DOCK.y0 - 6}" r="5" fill="#a8817c" stroke="${LN}" stroke-width="1.4"/><circle cx="${x}" cy="${DOCK.y1 + 6}" r="5" fill="#a8817c" stroke="${LN}" stroke-width="1.4"/>`).join("")}</g>`;
    // Gras, Klee, Blümchen – Wiese dichter, Wald mit Klee
    const mini = ["#eeb6b7", "#fffaf6", "#f5d77d", "#9fb8d6", "#f6d3d3"], onPath = (x, y) => PATH_GRAVEL.some((p) => near(x, y, p, 36));
    for (let i = 0; i < 560; i++) { const x = R() * W, y = R() * H; if (inPond(x, y) || inStream(x, y) || onPath(x, y)) continue; s += `<use href="#tuft" x="${x}" y="${y}" width="${22 + R() * 12}" height="18"/>`; }
    for (let i = 0; i < 160; i++) { const x = R() * 940, y = R() * H; s += `<use href="#clover" x="${x}" y="${y}" width="12" height="12"/>`; }
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => { const col = { rosa: "#eeb6b7", gelb: "#f5d77d", blau: "#9fb8d6", weiss: "#fffaf6" }[c]; for (let i = 0; i < 70; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.25; s += `<use href="#mini" x="${cx + Math.cos(a) * rx * r}" y="${cy + Math.sin(a) * ry * r}" width="${8 + R() * 5}" height="${8 + R() * 5}" color="${R() < 0.8 ? col : pick(mini)}"/>`; } });
    for (let i = 0; i < 160; i++) { const x = 980 + R() * 1800, y = 160 + R() * 1900; if (inPond(x, y) || inStream(x, y) || onPath(x, y) || inR({ x0: 1040, x1: 1840, y0: 880, y1: 1340 }, x, y)) continue; s += `<use href="#mini" x="${x}" y="${y}" width="${8 + R() * 4}" height="${8 + R() * 4}" color="${mini[i % 5]}"/>`; }
    return { img: (s + `</svg>`).replace(/href="#/g, 'href="#').replace(/<use href=/g, "<use xlink:href="), anim: A };
  }
  const gnd = groundSVG();
  world.innerHTML = `<img class="ground" alt="" width="${W}" height="${H}" src="${URL.createObjectURL(new Blob([gnd.img], { type: "image/svg+xml" }))}"><svg class="ground" style="pointer-events:none" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${gnd.anim}</svg>`;
  // Boden einmal in Kacheln vormalen (Bitmap statt SVG = flüssiges Schieben)
  (function bake() {
    const img = world.querySelector("img.ground");
    const go = () => {
      const q = Math.min(1.6, Math.sqrt(15e6 / (W * H)) , (devicePixelRatio || 1) * 1.1), TW = W / 2, TH = H / 2, frag = document.createDocumentFragment();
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

  // Nacht-Schleier und Lichter (über allem in der Welt)
  const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText += `;width:${W}px;height:${H}px;z-index:9000`; world.appendChild(veil);
  const glows = document.createElement("div"); glows.className = "glows"; glows.style.cssText += `;width:${W}px;height:${H}px;z-index:9100`; world.appendChild(glows);
  const fx = document.createElement("div"); fx.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:9200;pointer-events:none`; world.appendChild(fx);
  function renderGlows() {
    let g = `<i style="left:1190px;top:990px;width:380px;height:260px"></i>`;
    if (G.flags.bridge) lanterns.forEach((l) => (g += `<i style="left:${l.x}px;top:${l.y - 80}px;width:200px;height:200px"></i>`));
    if (G.flags.fire) g += `<i style="left:${fire.x}px;top:${fire.y - 30}px;width:380px;height:320px;background:radial-gradient(rgba(255,190,120,.6),rgba(255,190,120,0) 70%)"></i>`;
    if (G.flags.lights) g += `<i style="left:1645px;top:1060px;width:520px;height:170px"></i>`;
    glows.innerHTML = g;
  }
  renderGlows();
  fx.insertAdjacentHTML("beforeend", Array.from({ length: 26 }, (_, i) => { const p = i < 10 ? [2100 + R() * 520, 1100 + R() * 450] : i < 19 ? [200 + R() * 650, 600 + R() * 1300] : [1000 + R() * 850, 300 + R() * 500]; return `<i class="ffly" style="left:${p[0]}px;top:${p[1]}px;animation-delay:${-i * 0.7}s;animation-duration:${7 + (i % 5)}s"></i>`; }).join(""));

  // ---------- Raster & Wegfindung ----------
  let grid;
  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    const obs = E.filter((o) => o.foot && !o.hidden).map((o) => ({ x0: o.x - o.foot[0] / 2 - 14, x1: o.x + o.foot[0] / 2 + 14, y0: o.y - o.foot[1] - 8, y1: o.y + 8 }));
    BARRIERS.forEach((b) => { if (!(b.flag && G.flags[b.flag])) obs.push(b); });
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let b = x < 110 || x > W - 110 || y < 150 || y > H - 90;
      if (!b && (inStream(x, y) || inPond(x, y))) b = !(inR(DOCKW, x, y) || (G.flags.bridge && inR(BRIDGE, x, y)));
      if (!b && (inR({ x0: POND.x - POND.rx - 16, x1: POND.x + POND.rx + 16, y0: POND.y - POND.ry - 14, y1: POND.y + POND.ry + 14 }, x, y)) && ((x - POND.x) / (POND.rx + 14)) ** 2 + ((y - POND.y) / (POND.ry + 12)) ** 2 < 1 && !inR(DOCKW, x, y)) b = true;
      if (!b) for (const o of obs) if (x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) { b = true; break; }
      grid[gy * GW + gx] = b ? 1 : 0;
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
    if (c === "ducks") return cinematic(POND.x, POND.y, () => { G.flags.ducks = 1; ducks.forEach((d) => { d.hidden = false; draw(d, "pop"); }); sparks(POND.x, POND.y, 12); }, done);
    if (c === "fire") return cinematic(fire.x, fire.y - 30, () => { G.flags.fire = 1; draw(fire, "pop"); sparks(fire.x, fire.y - 30, 14); renderGlows(); }, done);
    if (c === "lights") return cinematic(1500, 1060, () => { G.flags.lights = 1; strl.hidden = false; draw(strl, "pop"); draw(house, "pop"); sparks(1645, 1050, 16); renderGlows(); }, done);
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
      const inForest = o.x < 900;
      if (inForest && Math.random() < 0.35) setTimeout(() => { gain("holz", 1, o.x, o.y - 60); ev("wood"); save(); }, 500);
      else if (Math.random() < 0.15) setTimeout(() => say(pick(["Nur Blätter 🍃", "Raschel raschel!", "Ein Vogel? Nein …"]), 1600), 500);
      hold(1200);
    });
  }
  function leaf(x, y) { const l = document.createElement("div"); l.className = "leaf"; l.style.left = x + "px"; l.style.top = y + "px"; if (Math.random() < 0.3) l.style.background = "#eeb6b7"; fx.appendChild(l); setTimeout(() => l.remove(), 7200); }

  // ---------- Teich, Lagerfeuer, Haus ----------
  const FISH = ["Stichling", "Goldfisch", "Forelle", "kleinen Karpfen", "Barsch"];
  function fishTap() {
    goThen(DOCK.x1 - 14, 1331, () => {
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
  // Steg als unsichtbarer Tipp-Bereich
  add({ kind: "dock", x: (DOCK.x0 + DOCK.x1) / 2, y: 1331, w: DOCK.x1 - DOCK.x0, h: 50, flat: true, z: 3, html: () => `<div style="width:100%;height:50px"></div>`, tap: () => (G.flags.bridge ? fishTap() : null) });
  draw(E[E.length - 1]);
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
  const bfl = [["#eeb6b7", 1000, 200, 1860, 820], ["#9fb8d6", 1000, 200, 1860, 820], ["#f5d77d", 1060, 900, 1820, 1300], ["#fffaf6", 2000, 800, 2700, 1700], ["#eeb6b7", 1000, 1550, 1850, 1850], ["#f6d3d3", 2050, 500, 2650, 1000]].map(([c, x0, y0, x1, y1]) => { const el = document.createElement("div"); el.className = "bfly"; el.innerHTML = BF(c); fx.appendChild(el); const b = { el, x: rnd(x0, x1), y: rnd(y0, y1), box: [x0, y0, x1, y1] }; el.style.left = b.x + "px"; el.style.top = b.y + "px"; return b; });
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
  function duckSwim() {
    if (G.flags.ducks && !reduce) ducks.forEach((d) => { const a = rnd(0, Math.PI * 2), r = rnd(0.2, 0.7), x = POND.x + Math.cos(a) * POND.rx * r, y = POND.y + Math.sin(a) * POND.ry * r; d.el.classList.toggle("flip", x < d.x); d.x = x; d.y = y; d.el.style.left = x + "px"; d.el.style.top = y + "px"; });
    setTimeout(duckSwim, rnd(4500, 7000));
  }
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
