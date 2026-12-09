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
  const fresh = () => ({ x: 1190, y: 1110, inv: {}, seen: {}, seeds: ["radieschen", "tulpe"], beds: Array.from({ length: 6 }, () => ({ t: null, g: 0, w: 0 })), q: 0, qBase: {}, cnt: {}, flags: {}, tod: 0.1, picked: {}, rainIn: 320, mail: 1 });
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
  const streamX = (y) => 1915 + 25 * Math.sin(y / 170);
  const POND = { x: 2330, y: 1250, rx: 280, ry: 175 };
  const inPond = (x, y) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 < 1;
  const inStream = (x, y) => Math.abs(x - streamX(y)) < 44;
  const DOCK = { x0: 2035, x1: 2168, y0: 1238, y1: 1264 };
  const BRIDGE = { x0: 1850, x1: 1985, y0: 1238, y1: 1294 };
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const BARRIERS = [
    { id: "fenceN1", x0: 960, x1: 1300, y0: 812, y1: 840 }, { id: "fenceN2", x0: 1382, x1: 1885, y0: 812, y1: 840 },
    { id: "hedgeW1", x0: 895, x1: 978, y0: 380, y1: 1222 }, { id: "hedgeW2", x0: 895, x1: 978, y0: 1324, y1: 2120 },
    { id: "bramble", x0: 880, x1: 990, y0: 1218, y1: 1330, flag: "forest" },
    { id: "hedgeS", x0: 960, x1: 1885, y0: 1842, y1: 1880 }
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

  // ---------- Welt aufbauen ----------
  const trees = [], deco = [];
  const freeSpot = (x, y, r) => !E.some((o) => o.foot && Math.abs(o.x - x) < (o.foot[0] / 2 + r) && Math.abs(o.y - y) < (o.foot[1] + r));
  function tree(x, y, kind, v, tapable) {
    const o = add({ kind: "tree", x, y, w: kind === "pine" ? 92 : kind === "bush" ? 96 : 128 * (v === 9 ? 1.2 : 1), foot: kind === "bush" ? [70, 22] : [38, 18], html: () => (kind === "pine" ? WS.pine() : kind === "bush" ? WS.bush(false) : WS.tree(v)), tap: tapable ? () => shakeTree(o) : null });
    trees.push(o); return o;
  }
  // Waldrand rundherum
  for (let x = 40; x < W; x += 92) { tree(x + R() * 30, 70 + R() * 40, R() < 0.4 ? "pine" : "tree", Math.floor(R() * 2)); tree(x + R() * 30, H - 10 - R() * 20, R() < 0.4 ? "pine" : "tree", Math.floor(R() * 2)); }
  for (let y = 160; y < H - 60; y += 96) { tree(40 + R() * 30, y + R() * 30, R() < 0.5 ? "pine" : "tree", 1); tree(W - 40 - R() * 30, y + R() * 30, R() < 0.5 ? "pine" : "tree", 1); }
  // Wald (Westen)
  const CLEAR = { x: 560, y: 1250, r: 190 };
  for (let gx = 150; gx < 880; gx += 105) for (let gy = 260; gy < 2060; gy += 115) {
    const x = gx + R() * 60 - 30, y = gy + R() * 60 - 30;
    if (Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.2) < CLEAR.r + 40) continue;
    if (Math.abs(y - 1255) < 75 && x > 600) continue;
    if (R() < 0.18) continue;
    tree(x, y, R() < 0.35 ? "pine" : "tree", R() < 0.15 ? 3 : Math.floor(R() * 2), true);
  }
  // Wiese (Norden), Teich-Gebiet (Osten), Garten
  [[1010, 260, 2], [1780, 330, 0], [1620, 620, 2], [1100, 640, 1], [1860, 700, 1]].forEach(([x, y, v]) => tree(x, y, "tree", v, true));
  [[2080, 520, 0], [2620, 420, 1], [2680, 900, 0], [2600, 1680, 1], [2140, 1820, 2], [2420, 1950, 0], [2060, 900, 2], [2690, 1320, 1]].forEach(([x, y, v]) => tree(x, y, v === 1 && x > 2600 ? "pine" : "tree", v, true));
  [[1040, 1520, 2], [1800, 1660, 0], [1030, 990, 1]].forEach(([x, y, v]) => tree(x, y, "tree", v, true));
  // Süden (noch zu): Obstbäume als Ausblick
  [[1100, 2010], [1300, 1990], [1520, 2020], [1720, 1995]].forEach(([x, y]) => tree(x, y, "tree", 3));
  // Büsche, Steine
  [[1120, 1700], [1660, 1760], [1900, 980], [2200, 700], [2500, 1580], [1500, 520], [1250, 380]].forEach(([x, y]) => add({ kind: "bush", x, y, w: 92, foot: [64, 20], html: () => WS.bush(false) }));
  [[1290, 1480, 1], [1720, 1480, 0], [2230, 1500, 1], [2520, 1060, 0], [1150, 520, 1], [700, 1400, 0], [420, 1120, 1], [1800, 450, 0]].forEach(([x, y, v]) => add({ kind: "rock", x, y, w: 56, foot: [44, 14], html: () => WS.rock(v) }));
  // Hecken & Zäune
  for (let y = 400; y < 2110; y += 52) if (y < 1210 || y > 1335) add({ kind: "hedge", x: 935 + (Math.floor(y / 52) % 2) * 10, y, w: 96, html: () => WS.hedge() });
  for (let x = 1010; x < 1880; x += 98) if (x < 1290 || x > 1390) add({ kind: "fence", x, y: 838, w: 100, html: () => WS.fence() });
  add({ kind: "gate", x: 1340, y: 840, w: 112, html: () => WS.gate(true) });
  for (let x = 1000; x < 1880; x += 66) if (Math.abs(x - 1400) > 60) add({ kind: "hedge", x, y: 1880 + (Math.floor(x / 66) % 2) * 8, w: 96, html: () => WS.hedge() });
  add({ kind: "gate", x: 1400, y: 1878, w: 112, html: () => WS.gate(false), tap: () => goThen(1400, 1810, () => say("Hier geht es bald weiter … 🌱", 2600)) });
  add({ kind: "sign", x: 1490, y: 1838, w: 74, html: () => WS.sign("BALD MEHR"), foot: [10, 8] });
  const bramble = add({ kind: "bramble", x: 940, y: 1320, w: 150, html: () => WS.bramble(), tap: () => goThen(1010, 1275, () => say("Zu viele Dornen … ich brauche eine Gartenschere.", 3000)) });
  if (G.flags.forest) bramble.hidden = true;
  add({ kind: "sign", x: 1015, y: 1215, w: 70, html: () => WS.sign("← WALD"), foot: [10, 8] });
  add({ kind: "sign", x: 1800, y: 1225, w: 70, html: () => WS.sign("TEICH →"), foot: [10, 8] });
  add({ kind: "sign", x: 1420, y: 800, w: 70, html: () => WS.sign("WIESE ↑"), foot: [10, 8] });

  // Häuschen, Briefkasten, Bank
  const house = add({ kind: "house", x: 1180, y: 1012, w: 280, foot: [244, 78], html: () => WS.house({ vase: G.flags.vase, lights: G.flags.lights }), tap: () => goThen(1180, 1056, houseTap) });
  const mailbox = add({ kind: "mail", x: 1290, y: 1215, w: 40, foot: [16, 10], html: () => WS.mailbox(G.mail), tap: () => goThen(1262, 1238, () => { face(1290); anim("think"); setTimeout(() => { G.mail = 0; draw(mailbox); questSheet(); anim("idle"); }, 700); }) });
  add({ kind: "bench", x: 1600, y: 1330, w: 100, foot: [88, 16], html: () => WS.bench(), tap: () => goThen(1600, 1352, () => { anim("sleep"); hold(6000, () => anim("yawn")); }) });

  // Beete
  const beds = [];
  [[1470, 1060], [1610, 1060], [1750, 1060], [1470, 1185], [1610, 1185], [1750, 1185]].forEach(([x, y], i) => beds.push(add({ kind: "bed", x, y, w: 124, h: 100, foot: [124, 52], cls: "plot", bed: i, html: () => bedHTML(i), tap: () => bedTap(i) })));
  const strl = add({ kind: "lights", x: 1610, y: 990, w: 400, html: () => WS.strlights(), hidden: !G.flags.lights });

  // Lagerfeuer, Teich, Brücke
  const fire = add({ kind: "fire", x: 600, y: 1262, w: 92, foot: [70, 20], html: () => WS.campfire(!!G.flags.fire), tap: () => goThen(536, 1266, campTap) });
  add({ kind: "log", x: 610, y: 1196, w: 74, foot: [64, 14], html: () => WS.logseat() });
  add({ kind: "log", x: 520, y: 1330, w: 74, foot: [64, 14], html: () => WS.logseat() });
  const bridge = add({ kind: "bridge", x: 1917, y: 1266, w: 170, flat: true, z: 2, html: () => WS.bridge(!!G.flags.bridge), tap: () => { if (!G.flags.bridge) goThen(1820, 1268, () => say("Die Brücke ist kaputt. Ich brauche Holz.", 2800)); } });
  add({ kind: "frog", x: 2420, y: 1170, w: 52, flat: true, z: 3, html: () => WS.frog(), tap: () => { if (G.flags.bridge) goThen(2150, 1250, () => { face(2420); say("Quak! 🐸", 1800); anim("wave"); hold(1800); }); } });
  [[2072, 1180], [2085, 1340], [2560, 1110], [2600, 1360], [2230, 1065], [2440, 1430], [2300, 1440]].forEach(([x, y]) => add({ kind: "reed", x, y, w: 40, html: () => WS.reed() }));
  const lanterns = [[1330, 1270], [1700, 1270], [1370, 760], [1040, 1300], [2020, 1300], [1390, 1520]].map(([x, y]) => add({ kind: "lantern", x, y, w: 36, foot: [10, 8], html: () => WS.lantern(), hidden: !G.flags.bridge }));
  const ducks = [0, 1].map((k) => add({ kind: "duck", x: 2330 + (k ? 90 : -60), y: 1250 + (k ? 60 : -30), w: 48, flat: true, z: 4, cls: "duck", html: () => WS.duck(), hidden: !G.flags.ducks }));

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
  const cols = ["rosa", "weiss", "blau", "gelb"];
  for (let i = 0; i < 18; i++) { let x, y, n = 0; do { x = 1000 + R() * 860; y = 200 + R() * 580; n++; } while ((!freeSpot(x, y, 30) || Math.abs(x - 1345) < 40) && n < 40); collectible("wild", x, y, { color: cols[i % 4] }); }
  [[2140, 1520, "gelb"], [2480, 1600, "rosa"], [2560, 800, "blau"], [2240, 860, "weiss"], [1100, 1420, "rosa"], [1760, 1560, "gelb"]].forEach(([x, y, c]) => collectible("wild", x, y, { color: c }));
  function forestSpots(kind, n) { for (let i = 0; i < n; i++) { let x, y, k = 0; do { x = 170 + R() * 690; y = 330 + R() * 1700; k++; } while ((!freeSpot(x, y, 26) || Math.hypot(x - CLEAR.x, y - CLEAR.y) < 120) && k < 60); collectible(kind, x, y); } }
  forestSpots("mush", 9); forestSpots("stick", 11); forestSpots("berry", 6);

  // ---------- Boden (ein großes SVG) ----------
  function smooth(pts) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d;
  }
  const PATHS = [
    [[1180, 1030], [1215, 1140], [1300, 1265], [1360, 1300]],
    [[1360, 1300], [1352, 1120], [1342, 940], [1338, 820], [1330, 640], [1390, 450], [1470, 300]],
    [[1360, 1300], [1560, 1318], [1760, 1296], [1917, 1266], [2045, 1252]],
    [[1360, 1300], [1150, 1330], [960, 1275], [760, 1262], [640, 1262]],
    [[1360, 1300], [1385, 1560], [1400, 1860]]
  ];
  function groundSVG() {
    let s = `<svg class="ground" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#c2caa2"/>`;
    s += `<ellipse cx="520" cy="1200" rx="520" ry="980" fill="#b3bd93"/><ellipse cx="1420" cy="460" rx="560" ry="380" fill="#cdd3ae"/><ellipse cx="1420" cy="1330" rx="560" ry="500" fill="#c8cfa9"/>`;
    for (let i = 0; i < 26; i++) s += `<ellipse cx="${R() * W}" cy="${R() * H}" rx="${80 + R() * 160}" ry="${40 + R() * 80}" fill="${R() < 0.5 ? "#cdd3ae" : "#b8c298"}" opacity=".55"/>`;
    s += `<ellipse cx="${CLEAR.x}" cy="${CLEAR.y}" rx="${CLEAR.r}" ry="${CLEAR.r * 0.8}" fill="#cbbfa2" opacity=".6"/>`;
    // Bach
    let L = "", Rr = "";
    for (let y = 0; y <= H; y += 40) { L += `${y ? "L" : "M"}${streamX(y) - 42} ${y} `; Rr = `L${streamX(y) + 42} ${y} ` + Rr; }
    s += `<path d="${L}${Rr}Z" fill="#9fb8d6" stroke="${LN}" stroke-width="2.4"/>`;
    for (let k = -1; k <= 1; k++) { let d = ""; for (let y = 0; y <= H; y += 40) d += `${y ? "L" : "M"}${streamX(y) + k * 18} ${y} `; s += `<path class="flow" d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="14 46" stroke-linecap="round" opacity=".55" style="animation-delay:${k * 0.7}s"/>`; }
    // Teich
    s += `<ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx + 14}" ry="${POND.ry + 12}" fill="#d6c6b9" stroke="${LN}" stroke-width="2"/><ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx}" ry="${POND.ry}" fill="#9fb8d6" stroke="${LN}" stroke-width="2.4"/><ellipse cx="${POND.x + 20}" cy="${POND.y + 10}" rx="${POND.rx - 40}" ry="${POND.ry - 30}" fill="#8fabcd"/>`;
    s += `<g class="fishshadow"><ellipse cx="2300" cy="1230" rx="16" ry="6" fill="#55647c" opacity=".35"/><path d="M2316 1230 l10 -6 l0 12z" fill="#55647c" opacity=".35"/></g><g class="fishshadow" style="animation-delay:-7s;animation-duration:22s"><ellipse cx="2420" cy="1300" rx="12" ry="5" fill="#55647c" opacity=".3"/></g>`;
    [[2250, 1180], [2470, 1290], [2350, 1340], [2520, 1200]].forEach(([x, y], i) => (s += `<ellipse class="ripple" cx="${x}" cy="${y}" rx="18" ry="6" fill="none" stroke="#fff" stroke-width="1.6" style="animation-delay:${i * 0.9}s"/>`));
    [[2420, 1172, 24], [2260, 1310, 20], [2500, 1340, 18], [2560, 1240, 22]].forEach(([x, y, r], i) => (s += `<path d="M${x} ${y} m${r} 0 a${r} ${r * 0.5} 0 1 1 -${r * 0.4} -${r * 0.45} L${x} ${y}Z" fill="#a5b585" stroke="${LN}" stroke-width="1.6"/>${i === 2 ? `<g transform="translate(${x} ${y - 4})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-5" rx="3.4" ry="5" fill="#f6d3d3" stroke="${LN}" stroke-width="1" transform="rotate(${a})"/>`).join("")}<circle r="2" fill="#f5d77d"/></g>` : ""}`));
    // Wege
    PATHS.forEach((p) => { const d = smooth(p); s += `<path d="${d}" fill="none" stroke="#c9b5a6" stroke-width="66" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#eadfd4" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`; });
    PATHS.forEach((p) => { for (let i = 0; i < p.length - 1; i++) for (let t = 0; t < 1; t += 0.12) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * t + (R() - 0.5) * 36, y = p[i][1] + (p[i + 1][1] - p[i][1]) * t + (R() - 0.5) * 30; s += `<use href="#pebble" x="${x}" y="${y}" width="${8 + R() * 6}" height="${5 + R() * 4}"/>`; } });
    // Trittsteine zur Haustür, Steg
    [[1182, 1040], [1196, 1072]].forEach(([x, y]) => (s += `<ellipse cx="${x}" cy="${y}" rx="22" ry="11" fill="#d6c6b9" stroke="${LN}" stroke-width="1.6"/>`));
    s += `<g><rect x="${DOCK.x0}" y="${DOCK.y0 - 4}" width="${DOCK.x1 - DOCK.x0 + 8}" height="${DOCK.y1 - DOCK.y0 + 8}" rx="3" fill="#c9a98f" stroke="${LN}" stroke-width="2"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${DOCK.x0 + 14 + i * 14} ${DOCK.y0 - 3} L${DOCK.x0 + 14 + i * 14} ${DOCK.y1 + 3}" stroke="${LN}" stroke-width="1" opacity=".4"/>`).join("")}${[DOCK.x0 + 60, DOCK.x1].map((x) => `<circle cx="${x}" cy="${DOCK.y0 - 6}" r="5" fill="#a8817c" stroke="${LN}" stroke-width="1.4"/><circle cx="${x}" cy="${DOCK.y1 + 6}" r="5" fill="#a8817c" stroke="${LN}" stroke-width="1.4"/>`).join("")}</g>`;
    // Gras, Klee, Blümchen
    const mini = ["#eeb6b7", "#fffaf6", "#f5d77d", "#9fb8d6", "#f6d3d3"];
    for (let i = 0; i < 520; i++) { const x = R() * W, y = R() * H; if (inPond(x, y) || inStream(x, y)) continue; s += `<use href="#tuft" x="${x}" y="${y}" width="${22 + R() * 12}" height="18"/>`; }
    for (let i = 0; i < 120; i++) { const x = R() * W, y = R() * H; if (inPond(x, y) || inStream(x, y)) continue; s += `<use href="#clover" x="${x}" y="${y}" width="12" height="12"/>`; }
    for (let i = 0; i < 260; i++) { const meadow = i < 140, x = meadow ? 980 + R() * 900 : R() * W, y = meadow ? 160 + R() * 640 : R() * H; if (inPond(x, y) || inStream(x, y)) continue; s += `<use href="#mini" x="${x}" y="${y}" width="${8 + R() * 5}" height="${8 + R() * 5}" color="${mini[i % 5]}"/>`; }
    return s + `</svg>`;
  }
  world.innerHTML = groundSVG();
  world.appendChild(spritesEl);
  E.forEach((o) => draw(o));

  // Nacht-Schleier und Lichter (über allem in der Welt)
  const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText += `;width:${W}px;height:${H}px;z-index:9000`; world.appendChild(veil);
  const glows = document.createElement("div"); glows.className = "glows"; glows.style.cssText += `;width:${W}px;height:${H}px;z-index:9100`; world.appendChild(glows);
  const fx = document.createElement("div"); fx.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:9200;pointer-events:none`; world.appendChild(fx);
  function renderGlows() {
    let g = `<i style="left:1180px;top:900px;width:340px;height:260px"></i>`;
    if (G.flags.bridge) lanterns.forEach((l) => (g += `<i style="left:${l.x}px;top:${l.y - 80}px;width:200px;height:200px"></i>`));
    if (G.flags.fire) g += `<i style="left:${fire.x}px;top:${fire.y - 30}px;width:360px;height:300px;background:radial-gradient(rgba(255,190,120,.6),rgba(255,190,120,0) 70%)"></i>`;
    if (G.flags.lights) g += `<i style="left:1610px;top:980px;width:520px;height:160px"></i>`;
    glows.innerHTML = g;
  }
  renderGlows();
  fx.insertAdjacentHTML("beforeend", Array.from({ length: 22 }, (_, i) => { const p = i < 10 ? [2100 + R() * 500, 1050 + R() * 420] : i < 17 ? [200 + R() * 650, 600 + R() * 1300] : [1000 + R() * 850, 300 + R() * 450]; return `<i class="ffly" style="left:${p[0]}px;top:${p[1]}px;animation-delay:${-i * 0.7}s;animation-duration:${7 + (i % 5)}s"></i>`; }).join(""));

  // ---------- Raster & Wegfindung ----------
  let grid;
  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    const obs = E.filter((o) => o.foot && !o.hidden).map((o) => ({ x0: o.x - o.foot[0] / 2 - 14, x1: o.x + o.foot[0] / 2 + 14, y0: o.y - o.foot[1] - 8, y1: o.y + 8 }));
    BARRIERS.forEach((b) => { if (!(b.flag && G.flags[b.flag])) obs.push(b); });
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let b = x < 110 || x > W - 110 || y < 150 || y > H - 90;
      if (!b && (inStream(x, y) || inPond(x, y))) b = !(inR(DOCK, x, y) || (G.flags.bridge && inR(BRIDGE, x, y)));
      if (!b && (inR({ x0: POND.x - POND.rx - 16, x1: POND.x + POND.rx + 16, y0: POND.y - POND.ry - 14, y1: POND.y + POND.ry + 14 }, x, y)) && ((x - POND.x) / (POND.rx + 14)) ** 2 + ((y - POND.y) / (POND.ry + 12)) ** 2 < 1 && !inR(DOCK, x, y)) b = true;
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
    P.gen++; P.busy = false; clearTimeout(holdT); manualCam = false;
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
    if (c === "lights") return cinematic(1400, 1000, () => { G.flags.lights = 1; strl.hidden = false; draw(strl, "pop"); draw(house, "pop"); sparks(1610, 960, 16); renderGlows(); }, done);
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
    goThen(DOCK.x1 - 14, 1252, () => {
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
  add({ kind: "dock", x: (DOCK.x0 + DOCK.x1) / 2, y: 1252, w: DOCK.x1 - DOCK.x0, h: 50, flat: true, z: 3, html: () => `<div style="width:100%;height:50px"></div>`, tap: () => (G.flags.bridge ? fishTap() : null) });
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
    const isN = night > 0.5;
    if ($("clock").dataset.n !== String(isN)) { $("clock").dataset.n = isN; $("clock").innerHTML = isN ? `<svg viewBox="0 0 40 40"><path d="M26 6 A15 15 0 1 0 35 27 A12 12 0 1 1 26 6Z" fill="#fbf2d8" stroke="${LN}" stroke-width="2.2" stroke-linejoin="round"/></svg>` : `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#fbe3a6" stroke="${LN}" stroke-width="2.2"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<path d="M20 5 L20 8" stroke="${LN}" stroke-width="2.2" stroke-linecap="round" transform="rotate(${r} 20 20)"/>`).join("")}</svg>`; $("clock").style.background = isN ? "#475469" : ""; }
  }
  $("rain").innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${(i * 1.31) % 104}%;animation-duration:${0.55 + (i % 5) * 0.08}s;animation-delay:${-(i % 13) * 0.07}s"></i>`).join("");
  function startRain() { raining = true; rainLeft = 25; $("rain").classList.add("on"); G.beds.forEach((b, i) => { if (b.t) b.w = 1; bedState(i); }); toast("Es regnet – alle Beete werden gegossen ☔"); }
  function stopRain() { raining = false; $("rain").classList.remove("on"); G.beds.forEach((_, i) => bedState(i)); }

  // ---------- Schmetterlinge, Enten ----------
  const BF = (c) => `<svg viewBox="0 0 30 24"><g class="bob"><g class="wing wl"><path d="M15 12 C9 0 0 2 2 9 C3 13 9 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C9 15 4 20 7 22 C10 24 14 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><g class="wing wr"><path d="M15 12 C21 0 30 2 28 9 C27 13 21 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C21 15 26 20 23 22 C20 24 16 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><ellipse cx="15" cy="13" rx="1.4" ry="5" fill="${LN}"/><path d="M15 8 q-2 -4 -4 -5 M15 8 q2 -4 4 -5" stroke="${LN}" stroke-width=".9" fill="none"/></g></svg>`;
  const bfl = [["#eeb6b7", 1000, 200, 1880, 800], ["#9fb8d6", 1000, 200, 1880, 800], ["#f5d77d", 1000, 880, 1880, 1800], ["#fffaf6", 2000, 800, 2700, 1800], ["#eeb6b7", 1000, 880, 1880, 1800]].map(([c, x0, y0, x1, y1]) => { const el = document.createElement("div"); el.className = "bfly"; el.innerHTML = BF(c); fx.appendChild(el); const b = { el, x: rnd(x0, x1), y: rnd(y0, y1), box: [x0, y0, x1, y1] }; el.style.left = b.x + "px"; el.style.top = b.y + "px"; return b; });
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

  // ---------- Kamera & Eingabe ----------
  const vw = () => view.clientWidth, vh = () => view.clientHeight;
  let S = 1; const cam = { x: P.x, y: P.y - 40 };
  function scale() { S = clamp(Math.min(vw() / 1100, vh() / 780), vw() < 700 ? 0.72 : 0.55, 1.25); }
  function applyCam() {
    const hw = vw() / S / 2, hh = vh() / S / 2;
    cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); cam.y = clamp(cam.y, Math.min(hh, H / 2), Math.max(H - hh, H / 2));
    world.style.transform = `translate3d(${Math.round(vw() / 2 - cam.x * S)}px, ${Math.round(vh() / 2 - cam.y * S)}px, 0) scale(${S})`;
  }
  scale(); addEventListener("resize", () => { scale(); applyCam(); });
  let down = null;
  view.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, id: e.pointerId }; });
  view.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved && Math.hypot(dx, dy) > 10) { down.moved = true; view.classList.add("drag"); try { view.setPointerCapture(e.pointerId); } catch (_) {} }
    if (down.moved) { manualCam = true; camGoal = null; cam.x = down.cx - dx / S; cam.y = down.cy - dy / S; }
  });
  view.addEventListener("pointerup", (e) => {
    if (!down) return; const d = down; down = null; view.classList.remove("drag");
    if (d.moved) return;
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
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.hidden) {
      stepPet(dt);
      // Kamera
      const tgt = camGoal || (!manualCam ? { x: P.x, y: P.y - 40 } : null);
      if (tgt) { const k = Math.min(1, dt * (camGoal ? 2.2 : 3.2)); cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k; }
      applyCam();
      tick(dt);
    }
    requestAnimationFrame(frame);
  }
  let tickAcc = 0;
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
    COLLECT.forEach((o) => { if (G.picked[o.cid] > 0 && (G.picked[o.cid] -= d) <= 0) { delete G.picked[o.cid]; o.hidden = false; draw(o, "respawn"); } });
    // Leerlauf: kleine Animationen
    if (!P.path.length && !P.busy) { P.idle += d; if (P.idle > 9) { P.idle = 0; const a = night > 0.7 ? pick(["sleep", "yawn", "look"]) : pick(["look", "yawn", "think", "hop", "love", "wave", "dance"]); petPlay(pe, a); P.anim = a; setTimeout(() => { if (!P.path.length && !P.busy && P.anim === a) anim("idle"); }, a === "sleep" ? 7000 : 3000); } }
    if ((saveIn -= d) <= 0) { saveIn = 4; save(); }
  }

  // ---------- Start ----------
  placePet(); renderInv(); renderQuest(); skyUpdate(); G.beds.forEach((_, i) => bedState(i)); applyCam();
  anim("wave"); hold(1800);
  if (G.q === 0 && !G.cnt.plant) setTimeout(() => say(`Hallo ${profile.name || ""}! Tipp irgendwo hin, dann laufe ich los.`.replace("  ", " "), 4200), 700);
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) save(); });
  addEventListener("pagehide", save);
  window.__welt = { G, P, cam, goTo, setTod: (t) => { G.tod = t; skyUpdate(); }, startRain, ev, beds, E, buildGrid, save, jump: (x, y) => { P.x = x; P.y = y; placePet(); cam.x = x; cam.y = y; } };
})();
