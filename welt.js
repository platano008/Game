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
  const myPet = window.petIsPixel && petIsPixel(profile.pet) ? profile.pet : "mira"; // in der Pixelwelt nur Pixel-Figuren
  const petName = (PETS.find((p) => p.id === myPet) || { label: "Begleiter" }).label;
  const you = profile.name ? profile.name : "du";
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pickR = (l) => l[Math.floor(R() * l.length)]; // fester Zufall: die Karte sieht bei jedem Laden gleich aus
  // Farbstil wie in der gemütlichen Stube: warme braune Linien, sanfte, leicht entsättigte Farben
  const LINE2 = "#6a4a3a", TC = new Map(), SC = new Map();
  function toneHex(h) {
    if (TC.has(h)) return TC.get(h);
    let x = h.slice(1); if (x.length === 3) x = x.split("").map((c) => c + c).join("");
    let r = parseInt(x.slice(0, 2), 16) / 255, g = parseInt(x.slice(2, 4), 16) / 255, b = parseInt(x.slice(4, 6), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let hh = 0, ss = 0;
    if (d) { ss = d / (1 - Math.abs(2 * l - 1)); hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; }
    let out;
    if (l < 0.3 && ss < 0.45) out = LINE2; // Linien
    else {
      ss *= 0.66; const L = 0.86 * l + 0.1;
      const c = (1 - Math.abs(2 * L - 1)) * ss, X = c * (1 - Math.abs(((hh / 60) % 2) - 1)), m = L - c / 2;
      const [a, bb, cc] = hh < 60 ? [c, X, 0] : hh < 120 ? [X, c, 0] : hh < 180 ? [0, c, X] : hh < 240 ? [0, X, c] : hh < 300 ? [X, 0, c] : [c, 0, X];
      const w = (v, k) => Math.round(Math.min(255, (v + m) * 255 * 0.95 + k)); // ganz leicht ins Warme
      out = "#" + [w(a, 12), w(bb, 8), w(cc, 2)].map((v) => v.toString(16).padStart(2, "0")).join("");
    }
    TC.set(h, out); return out;
  }
  const TONE = (str) => { let o = SC.get(str); if (o == null) { o = str.replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, toneHex); if (SC.size > 800) SC.clear(); SC.set(str, o); } return o; };
  // Zeichenstil (siehe DESIGN.md): alle Umrisse gleich dick in Weltpixeln, Detaillinien dünner, heller und an den Enden offen,
  // Umrisse mit kleinen Lücken wie von Hand gezeichnet
  const LW = 2.6, LD = 2.2, LDC = "#8f6d58"; // Pixel-Stil: Umriss gut ein Kunstpixel
  const hsh = (t) => { let h = 7; for (let i = 0; i < t.length; i += 3) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); };
  function lineStyle(chunk, sc) {
    return chunk.replace(/<(path|line|polygon|polyline|circle|ellipse|rect)\b([^>]*?)(\/?)>/g, (m, tag, at, sl) => {
      const sm = at.match(/\sstroke="([^"]+)"/); if (!sm || sm[1] === "none" || /stroke-dasharray/.test(at)) return m;
      const wm = at.match(/\sstroke-width="([\d.]+)"/), w = wm ? +wm[1] : 1, px = w * sc;
      const open = tag === "line" || /\sfill="none"/.test(at), isLn = sm[1].toLowerCase() === LINE2;
      let tw, extra = "";
      if (isLn) {
        if (px > 4.8 && tag !== "circle" && tag !== "ellipse") return m; // Unterlage für dicke Formen (Kreise der Baumkronen werden normal)
        if (open || px < 1.45) { tw = LD; at = at.replace(sm[0], ` stroke="${LDC}"`); extra = ` pathLength="100" stroke-dasharray="86 14" stroke-dashoffset="-7"`; }
        else { tw = LW; }
      } else { if (!open || px > 3.2) return m; tw = LD; }
      const nw = ` stroke-width="${(tw / sc).toFixed(2)}"`;
      at = wm ? at.replace(wm[0], nw) : at + nw;
      return `<${tag}${at}${extra}${sl}>`;
    });
  }
  const STC = new Map();
  function STYLE(html, w) {
    const key = w + "|" + html; let out = STC.get(key); if (out != null) return out;
    let first = true;
    out = TONE(html).split(/(?=<svg[\s>])/).map((ch) => {
      if (!ch.startsWith("<svg")) return ch;
      const vb = ch.match(/^<svg[^>]*viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/), sw = ch.match(/^<svg[^>]*width:\s*([\d.]+)px/);
      const rw = sw ? +sw[1] : first ? w : null; first = false;
      return lineStyle(ch, vb && rw ? rw / +vb[1] : 1);
    }).join("");
    if (STC.size > 600) STC.clear(); STC.set(key, out); return out;
  }
  const GROW = { radieschen: 25, karotte: 35, tulpe: 40, erdbeere: 55, lavendel: 50, vergissmeinnicht: 60, sonnenblume: 70, kuerbis: 90 };
  const ICON = WS.ICON;
  $("defs").innerHTML = lineStyle(TONE(WS.symbols), 1);
  const DROP = `<svg viewBox="0 0 30 36"><path d="M15 3 C9 12 4 18 4 23 A11 11 0 0 0 26 23 C26 18 21 12 15 3Z" fill="#9fc3e8" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M9 23 q0 4 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
  const stageOf = (g) => (g >= 1 ? 4 : g >= 0.7 ? 3 : g >= 0.4 ? 2 : g >= 0.12 ? 1 : 0);
  document.documentElement.style.setProperty("--night", 0);

  // ---------- Spielstand ----------
  const fresh = () => ({ x: 1560, y: 1420, inv: {}, seen: {}, seeds: ["radieschen", "tulpe"], beds: Array.from({ length: 6 }, () => ({ t: null, g: 0, w: 0 })), q: 0, qBase: {}, cnt: {}, flags: {}, tod: 0.1, picked: {}, rainIn: 320, mail: 1 });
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

  // ---------- Inseln & Begehbarkeit (diagonal angeordnet, Blick von der Ecke) ----------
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
  const IC = ISO.C, IS = ISO.Sn, UA = [IC, IS], UB = [-IC, IS];
  const T = 430; // Abstand der Inseln entlang der Diagonalen
  const ISL = {
    hof: { x: 1600, y: 1300, rx: 470, ry: 330, s: 1 },
    wiese: { x: 1600 - 2 * T, y: 1300 - T, rx: 430, ry: 270, s: 2 }, ost: { x: 1600 + 2 * T, y: 1300 - T, rx: 410, ry: 280, s: 4 },
    wald: { x: 1600 - 2 * T, y: 1300 + T, rx: 470, ry: 380, s: 3 }, obst: { x: 1600 + 2 * T, y: 1300 + T, rx: 420, ry: 270, s: 5 },
    ruine: { x: 1600, y: 470, rx: 210, ry: 135, s: 6 }, baum: { x: 300, y: 360, rx: 125, ry: 82, s: 7 }, fels: { x: 2980, y: 1320, rx: 120, ry: 80, s: 8 },
    sand: { x: 1600, y: 2230, rx: 180, ry: 72, s: 9 }, seerose: { x: 300, y: 2270, rx: 100, ry: 62, s: 10 }
  };
  const shape = (o, grow) => Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * Math.PI * 2, k = 1 + 0.06 * Math.sin(3 * a + o.s) + 0.04 * Math.sin(5 * a + o.s * 2) + 0.022 * Math.sin(9 * a + o.s * 3); return [o.x + Math.cos(a) * (o.rx * k + (grow || 0)), o.y + Math.sin(a) * (o.ry * k + (grow || 0))]; });
  Object.values(ISL).forEach((o) => { o.poly = shape(o); o.inner = shape(o, -26); });
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
  const inIsl = (o, x, y, inner) => Math.abs(x - o.x) < o.rx * 1.2 && Math.abs(y - o.y) < o.ry * 1.2 && inPoly(inner ? o.inner : o.poly, x, y);
  const onLand = (x, y) => Object.values(ISL).some((o) => inIsl(o, x, y));
  const islandAt = (x, y) => Object.keys(ISL).find((k) => inIsl(ISL[k], x, y));
  const randIn = (o) => { for (let n = 0; n < 60; n++) { const x = o.x + (R() * 2 - 1) * o.rx, y = o.y + (R() * 2 - 1) * o.ry; if (inIsl(o, x, y, true)) return [x, y]; } return [o.x, o.y]; };
  function shore(o, x, y, dx, dy) { let px = x, py = y; for (let i = 0; i < 600 && inIsl(o, px, py); i++) { px += dx * 3; py += dy * 3; } return [px, py]; }
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const segDist = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); };
  // Brücken entlang der Diagonalen: von Ufer zu Ufer, 40 px in jedes Land hinein
  const BR = {};
  function mkBridge(id, from, to, d) {
    const A = ISL[from], B = ISL[to], s0 = shore(A, A.x, A.y, d[0], d[1]), s1 = shore(B, B.x, B.y, -d[0], -d[1]);
    const a = [s0[0] - d[0] * 44, s0[1] - d[1] * 44], b = [s1[0] + d[0] * 44, s1[1] + d[1] * 44];
    BR[id] = { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]), axis: d[0] * d[1] > 0 ? "a" : "b", land: [s0[0] - d[0] * 70, s0[1] - d[1] * 70] };
  }
  mkBridge("nord", "hof", "wiese", [-IC, -IS]); mkBridge("sued", "hof", "obst", [IC, IS]); mkBridge("west", "hof", "wald", [-IC, IS]); mkBridge("ost", "hof", "ost", [IC, -IS]);
  (function () {
    const d = [IC, -IS], s0 = shore(ISL.wiese, ISL.wiese.x, ISL.wiese.y, d[0], d[1]), s1 = shore(ISL.ruine, ISL.ruine.x, ISL.ruine.y, -d[0], -d[1]);
    BR.steine = []; const n = Math.ceil(Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) / 42);
    for (let i = 0; i <= n; i++) BR.steine.push([s0[0] + (s1[0] - s0[0]) * i / n, s0[1] + (s1[1] - s0[1]) * i / n + 6]);
    BR.stweg = { a: [s0[0] - d[0] * 50, s0[1] - d[1] * 50 + 6], b: [s1[0] + d[0] * 50, s1[1] + d[1] * 50 + 6] };
    const e = shore(ISL.ost, ISL.ost.x, ISL.ost.y, IC, -IS);
    BR.steg = { a: [e[0] - IC * 50, e[1] + IS * 50], b: [e[0] + IC * 140, e[1] - IS * 140] }; BR.steg.len = Math.hypot(BR.steg.b[0] - BR.steg.a[0], BR.steg.b[1] - BR.steg.a[1]);
  })();
  const DOCKSPOT = { x: BR.steg.b[0] - IC * 26, y: BR.steg.b[1] + IS * 26 + 8 };
  const BLOCK = [];

  // ---------- Sprites ----------
  const E = [];
  const spritesEl = document.createElement("div"); spritesEl.style.cssText = "position:absolute;left:0;top:0";
  function add(o) { o.i = E.length; E.push(o); return o; }
  function draw(o, anim) {
    if (!o.el) { o.el = document.createElement("div"); o.el.dataset.i = o.i; spritesEl.appendChild(o.el); }
    const el = o.el;
    el.className = "sp" + (o.flat ? " flat" : "") + (o.tl ? " tl" : "") + (o.tap ? " tap" : "") + (o.cls ? " " + o.cls : "") + (o.hidden ? " gone" : "");
    if (o.tl) { el.style.left = o.tl[0] + "px"; el.style.top = o.tl[1] + "px"; } else { el.style.left = o.x + "px"; el.style.top = o.y + "px"; }
    el.style.width = o.w + "px";
    if (o.h) el.style.height = o.h + "px";
    el.style.zIndex = o.z != null ? o.z : o.dz != null ? o.dz : Math.round(o.y);
    if (o.pxTree) { const q = typeof o.pxTree === "function" ? o.pxTree() : o.pxTree; o.hh = PIX.putTree(el, PIX.tree(q.kind, q.v, o.w), o.w, q.kind === "bush" ? "bush" : "tree"); }
    else {
    el.innerHTML = STYLE(o.html(), o.w);
    if (!o.iso && !o.tl) { const vb = el.innerHTML.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)/); o.hh = vb ? (o.w * vb[2]) / vb[1] : o.w; }
    PIX.pixelate(el, { w: o.w, critter: o.cls === "critter", extraCss: o.pxWet ? ".soil{fill:#553f35}" : "" });
    }
    if (anim) { el.classList.remove(anim); void el.offsetWidth; el.classList.add(anim); setTimeout(() => el.classList.remove(anim), 800); }
  }
  const S0 = (kind, x, y, w, html, foot, extra) => add(Object.assign({ kind, x, y, w, html, foot }, extra || {}));
  // Schräg gezeichnete Dinge: Platz über die Mitte der Grundfläche (cx, cy)
  function isoPut(kind, cx, cy, fn, extra) {
    fn(); const d = ISO.last, gx = d.pad + d.lb * IC + IC * (d.la - d.lb) / 2, gy = d.pad + d.top + IS * (d.la + d.lb) / 2;
    const o = add(Object.assign({ kind, x: cx - (gx - d.w / 2), y: cy - (gy - d.h), w: d.w, html: fn, iso: d, gc: [cx, cy], z: Math.round(cy + IS * (d.la + d.lb) / 2 - 6) }, extra || {}));
    return o;
  }
  // Punkt auf der Grundfläche: u entlang la (nach rechts unten), v entlang lb (nach links unten), 0..1
  const gp = (o, u, v, grow) => { const d = o.iso, la = d.la + (grow || 0), lb = d.lb + (grow || 0); return [o.gc[0] + IC * la * (u - 0.5) - IC * lb * (v - 0.5), o.gc[1] + IS * la * (u - 0.5) + IS * lb * (v - 0.5)]; };

  // ---------- Welt ----------
  const trees = [];
  const near = (x, y, pts, d) => pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < d);
  function tree(x, y, kind, v, size) {
    const base = kind === "pine" ? 96 : kind === "birch" ? 76 : kind === "willow" ? 230 : 140;
    const o = add({ kind: "tree", x, y, w: base * (size || 1), foot: kind === "willow" ? [44, 20] : [34, 16], html: () => (kind === "pine" ? WS.pine() : kind === "birch" ? WS.birch() : kind === "willow" ? WS.willow() : WS.tree(v)) });
    o.pxTree = { kind, v: v || 0 }; o.tap = () => shakeTree(o); trees.push(o); return o;
  }
  const bush = (x, y, k) => S0("bush", x, y, 96, () => WS.bush(false, k), [70, 20], { pxTree: { kind: "bush", v: k ? "flowers" : "" } });
  const rock = (x, y, v, extra) => isoPut("rock", x, y, () => ISO.rock(v), Object.assign({ block: 1 }, extra || {}));
  function shoreDeco(o, n, kinds) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, p = o.poly[Math.floor((a / (Math.PI * 2)) * o.poly.length)], dx = p[0] - o.x, dy = p[1] - o.y, d = Math.hypot(dx, dy), x = p[0] + (dx / d) * 18, y = p[1] + (dy / d) * 12 + 14; if (Object.values(BR).some((b) => b.a && segDist(x, y, b.a, b.b) < 90) || near(x, y, BR.steine, 70) || E.some((q) => q.iso && q.block && Math.hypot(q.gc[0] - x, q.gc[1] - y) < 170)) continue; const k = pickR(kinds); if (k === "reed") S0("reed", x, y, 42, () => WS.reed(), null); else isoPut("slab", x, y - 6, () => ISO.slab(R() < 0.5), { z: 1 }); } }

  // Brücken & Steg (schräg)
  const bridges = {};
  function bridgeSprite(id, ok, wd) {
    const b = BR[id], ax = b.axis; const svgOf = () => ISO.bridge(b.len, typeof ok === "function" ? ok() : ok, ax, wd); svgOf();
    const d = ISO.last, o0 = [d.pad + d.lb * IC, d.pad + d.top];
    const startLocal = ax === "a" ? [o0[0] + UB[0] * d.lb / 2, o0[1] + UB[1] * d.lb / 2] : [o0[0] + UA[0] * d.la / 2, o0[1] + UA[1] * d.la / 2];
    const top = b.a[1] < b.b[1] ? b.a : b.b;
    return add({ kind: "bridge", tl: [top[0] - startLocal[0], top[1] - startLocal[1]], x: (b.a[0] + b.b[0]) / 2, y: (b.a[1] + b.b[1]) / 2, w: d.w, z: 2, html: svgOf });
  }
  ["nord", "sued", "west"].forEach((id) => (bridges[id] = bridgeSprite(id, true)));
  bridges.ost = bridgeSprite("ost", () => !!G.flags.bridge); bridges.ost.tap = () => { if (!G.flags.bridge) goThen(BR.ost.land[0], BR.ost.land[1], () => say("Die Brücke ist kaputt. Ich brauche Holz.", 2800)); };
  const bridge = bridges.ost;
  BR.steg.axis = "b"; const steg = bridgeSprite("steg", true, 50); steg.tap = () => (G.flags.bridge ? fishTap() : null);
  BR.steine.forEach(([x, y], i) => isoPut("stone", x, y, () => ISO.slab(i % 2), { z: 2 }));
  const bramble = S0("bramble", (BR.west.a[0] + BR.west.b[0]) / 2, (BR.west.a[1] + BR.west.b[1]) / 2 + 34, 150, () => WS.bramble(), null, { tap: () => goThen(BR.west.land[0], BR.west.land[1], () => say("Zu viele Dornen … ich brauche eine Gartenschere.", 3000)) });
  if (G.flags.forest) bramble.hidden = true;
  const gpos = [BR.sued.a[0] + IC * 70, BR.sued.a[1] + IS * 70];
  isoPut("gate", gpos[0], gpos[1], () => ISO.gate("b"), { tap: () => goThen(gpos[0] - IC * 70, gpos[1] - IS * 70, () => say("Die Obstinsel öffnet bald … 🍎", 2600)) });
  BLOCK.push({ seg: [BR.sued.a, BR.sued.b] });
  S0("sign", gpos[0] - 90, gpos[1] - 10, 74, () => WS.sign("OBST · BALD"), [10, 8]);

  // 1 · Hof-Insel
  const H0 = ISL.hof;
  const house = isoPut("house", H0.x, H0.y - 190, () => ISO.house({ vase: G.flags.vase, lights: G.flags.lights, roses: true }), { block: 1 });
  const door = gp(house, 1.22, 0.5);
  house.tap = () => goThen(door[0], door[1], houseTap);
  isoPut("woodpile", H0.x - 250, H0.y - 120, () => ISO.woodpile(), { block: 1, tap: () => goThen(H0.x - 220, H0.y - 60, () => { face(H0.x - 250); say("Schön ordentlich gestapelt 🪵", 1800); hold(1800); }) });
  const shed = isoPut("shed", H0.x + 230, H0.y - 220, () => ISO.shed(), { block: 1 }); const shedDoor = gp(shed, 1.3, 0.5); shed.tap = () => goThen(shedDoor[0], shedDoor[1], () => { anim("walkup"); say("Hier wohnen Rechen und Gießkanne.", 2000); hold(2000); });
  S0("barrel", H0.x + 120, H0.y - 60, 46, () => WS.barrel(), [40, 14]);
  const beds = [], BED0 = [H0.x + 230, H0.y - 10];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const cx = BED0[0] + UA[0] * 150 * c + UB[0] * 104 * r, cy = BED0[1] + UA[1] * 150 * c + UB[1] * 104 * r, i = beds.length; beds.push(isoPut("bed", cx, cy, () => bedHTML(i), { cls: "plot ibed", bed: i, block: 1, tap: () => bedTap(i) })); }
  const strl = isoPut("lights", BED0[0] + 20, BED0[1] - 60, () => ISO.strlights(), { hidden: !G.flags.lights, z: Math.round(BED0[1] - 40) });
  isoPut("clothes", H0.x - 60, H0.y + 230, () => ISO.clothes(), {});
  tree(H0.x - 300, H0.y + 120, "tree", 2, 1.1);
  isoPut("bench", H0.x - 220, H0.y + 190, () => ISO.bench(), { block: 1, tap: () => { const p = gp(E.find((o) => o.kind === "bench"), 0.5, 1.6); goThen(p[0], p[1], () => { anim("sleep"); hold(6000, () => anim("yawn")); }); } });
  const plaza = [H0.x - 40, H0.y + 70];
  const mailbox = isoPut("mail", plaza[0] + 70, plaza[1] - 10, () => ISO.mailbox(G.mail), { tap: () => goThen(plaza[0] + 50, plaza[1] + 20, () => { face(plaza[0] + 70); anim("think"); setTimeout(() => { G.mail = 0; draw(mailbox); questSheet(); anim("idle"); }, 700); }) });
  S0("signpost", plaza[0] - 50, plaza[1] - 10, 124, () => WS.signpost(), [14, 8], { tap: () => goThen(plaza[0] - 50, plaza[1] + 20, () => { anim("look"); say("Wiese ↖  Seeinsel ↗  Wald ↙  Obst ↘", 2600); hold(2600); }) });
  [[H0.x - 80, H0.y - 40], [H0.x + 300, H0.y + 230]].forEach(([x, y], k) => S0("border", x, y, 100, () => WS.border(k), null));
  bush(H0.x + 120, H0.y + 260, true); bush(H0.x - 400, H0.y + 120, false); rock(H0.x + 40, H0.y + 290, 1);
  shoreDeco(H0, 12, ["reed", "reed", "reed", "stone"]);
  const lanterns = ["nord", "sued", "west", "ost"].map((id) => { const b = BR[id], p = [b.land[0] + (b.axis === "a" ? -IC : IC) * 0 + 40 * (id === "nord" || id === "west" ? 1 : -1) * 0, b.land[1] - 26]; return S0("lantern", p[0] + 38, p[1], 36, () => WS.lantern(), [10, 8], { hidden: !G.flags.bridge }); }).concat([S0("lantern", BR.steg.a[0] + 30, BR.steg.a[1] - 30, 36, () => WS.lantern(), [10, 8], { hidden: !G.flags.bridge }), S0("lantern", plaza[0], plaza[1] - 50, 36, () => WS.lantern(), [10, 8], { hidden: !G.flags.bridge })]);
  // 2 · Wiese
  const WI = ISL.wiese;
  [[-200, -140], [-140, -160], [-80, -170]].forEach(([dx, dy]) => isoPut("hive", WI.x + dx, WI.y + dy, () => ISO.hive(), { block: 1, tap: () => goThen(WI.x + dx, WI.y + dy + 50, () => { anim("look"); say("Summ summ 🐝", 1800); hold(1800); }) }));
  tree(WI.x + 130, WI.y - 60, "tree", 1, 1.7);
  const picnic = isoPut("picnic", WI.x + 250, WI.y + 30, () => ISO.picnic(), { z: 3 }); picnic.tap = () => { const p = gp(picnic, 0.5, 1.4); goThen(p[0], p[1], () => { face(picnic.gc[0]); anim("love"); say("Picknick mit Aussicht 🧺", 2200); hold(2800, () => { anim("yawn"); hold(2400); }); }); };
  tree(WI.x - 320, WI.y - 20, "tree", 2, 0.95); bush(WI.x - 260, WI.y + 150, true); rock(WI.x + 60, WI.y - 210, 1); rock(WI.x - 340, WI.y + 70, 2);
  shoreDeco(WI, 10, ["reed", "stone", "reed", "reed"]);
  // Ruinen-Inselchen
  const RU = ISL.ruine;
  const dolmen = isoPut("dolmen", RU.x + 10, RU.y + 10, () => ISO.dolmen(), { block: 1 }); dolmen.tap = () => { const p = gp(dolmen, 0.5, 1.5); goThen(p[0], p[1], () => { anim("dance"); say("Uralte Steine … sie glitzern ✨", 2400); sparks(RU.x, RU.y - 60, 10); hold(3000); }); };
  rock(RU.x - 130, RU.y - 20, 2); rock(RU.x + 140, RU.y - 40, 2); isoPut("ruinwall", RU.x - 60, RU.y + 80, () => ISO.ruinwall(), { block: 1 }); bush(RU.x + 120, RU.y + 80, true);
  shoreDeco(RU, 6, ["stone", "reed"]);
  // Baum-Inselchen mit Nest
  tree(ISL.baum.x, ISL.baum.y + 40, "tree", 2, 1.25); S0("nest", ISL.baum.x + 5, ISL.baum.y - 118, 54, () => WS.nest(), null, { z: 900 });
  // 3 · Wald
  const WA = ISL.wald, CLEAR = { x: WA.x + 60, y: WA.y - 20, r: 170 };
  const fire = S0("fire", CLEAR.x + 20, CLEAR.y + 12, 92, () => WS.campfire(!!G.flags.fire), [70, 20], { tap: () => goThen(CLEAR.x - 44, CLEAR.y + 16, campTap) });
  isoPut("log", CLEAR.x + 10, CLEAR.y - 70, () => ISO.log(80), { block: 1 }); isoPut("log", CLEAR.x + 110, CLEAR.y + 60, () => ISO.log(70), { block: 1 });
  const tent = isoPut("tent", CLEAR.x - 140, CLEAR.y - 70, () => ISO.tent(), { block: 1 }); tent.tap = () => { const p = gp(tent, 1.35, 0.5); goThen(p[0], p[1], () => { anim("walkup"); say("Mein kleines Zelt ⛺", 1800); hold(1800); }); };
  S0("fairy", WA.x - 160, WA.y - 230, 120, () => WS.fairy(), null, { flat: true, z: 2, tap: () => goThen(WA.x - 160, WA.y - 180, () => { anim("dance"); say("Ein Feenring! ✨", 2000); hold(3000); }) });
  isoPut("log2", WA.x + 120, WA.y + 230, () => ISO.log(140), { block: 1 });
  const TRAIL = curve([BR.west.b, [WA.x + 300, WA.y - 70], [CLEAR.x + 90, CLEAR.y - 10]], 20);
  const forestTrees = [];
  const BERRY = [[160, -150], [240, 40], [-80, 170], [-250, -60], [40, -220], [-200, 160], [-350, 40]].map(([dx, dy]) => [CLEAR.x + dx, CLEAR.y + dy]);
  const LOGS = [[CLEAR.x + 10, CLEAR.y - 70], [CLEAR.x + 110, CLEAR.y + 60], [WA.x + 120, WA.y + 230], [CLEAR.x - 140, CLEAR.y - 70]];
  for (let n = 0; n < 1600 && forestTrees.length < 52; n++) {
    const [x, y] = [WA.x + (R() * 2 - 1) * WA.rx, WA.y + (R() * 2 - 1) * WA.ry];
    if (!inIsl(WA, x, y, true) || Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.2) < CLEAR.r + 60 || near(x, y, TRAIL, 80) || near(x, y, [[WA.x - 160, WA.y - 230], [WA.x + 120, WA.y + 230]], 110) || near(x, y, BERRY, 80) || near(x, y, LOGS, 110)) continue;
    if (forestTrees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 100)) continue; if (["west", "nord", "sued", "ost"].some((k) => segDist(x, y, BR[k].a, BR[k].b) < 150 || [0, 0.25, 0.5, 0.75, 1].some((t) => { const px = BR[k].a[0] + (BR[k].b[0] - BR[k].a[0]) * t, py = BR[k].a[1] + (BR[k].b[1] - BR[k].a[1]) * t; return Math.abs(x - px) < 75 && y > py && y - py < 210; }))) continue;
    forestTrees.push([x, y]);
    tree(x, y, R() < 0.3 ? "pine" : "tree", R() < 0.12 ? 3 : R() < 0.6 ? 1 : 0, 0.9 + R() * 0.3);
  }
  const ferns = []; for (let i = 0; i < 36; i++) { const [x, y] = randIn(WA); if (near(x, y, TRAIL, 50) || near(x, y, forestTrees, 40) || near(x, y, ferns, 50) || Math.hypot(x - CLEAR.x, (y - CLEAR.y) * 1.2) < CLEAR.r + 20 || near(x, y, BERRY, 60) || near(x, y, LOGS, 90)) continue; ferns.push([x, y]); S0("fern", x, y, 44 + R() * 18, () => WS.fern(), null); }
  rock(WA.x - 300, WA.y + 60, 1); rock(WA.x + 280, WA.y + 150, 0); rock(WA.x - 60, WA.y + 300, 2);
  shoreDeco(WA, 12, ["reed", "stone", "reed", "reed"]);
  // 4 · Seeinsel
  const OS = ISL.ost;
  tree(OS.x + 150, OS.y - 150, "willow"); [[-160, -110], [-50, -170], [-250, -20], [250, 60], [80, -200]].forEach(([dx, dy]) => tree(OS.x + dx, OS.y + dy, "birch", 0, 0.9 + R() * 0.25));
  tree(OS.x - 130, OS.y + 190, "tree", 3); tree(OS.x + 80, OS.y + 200, "pine"); bush(OS.x - 60, OS.y + 210, true); bush(OS.x + 240, OS.y + 130, false); rock(OS.x - 300, OS.y + 60, 1); rock(OS.x - 120, OS.y - 30, 2);
  const obench = isoPut("bench", OS.x + 60, OS.y + 60, () => ISO.bench(), { block: 1 }); obench.tap = () => { const p = gp(obench, 0.5, 1.7); goThen(p[0], p[1], () => { anim("walkup"); say("Was für ein Ausblick aufs Wasser …", 2400); hold(2600, () => { anim("sleep"); hold(5000); }); }); };
  S0("boat", BR.steg.b[0] + 10, BR.steg.b[1] + 70, 120, () => WS.boat(), null, { flat: true, z: 3 });
  shoreDeco(OS, 12, ["reed", "reed", "reed", "stone"]);
  const ducks = [0, 1, 2].map((k) => add({ kind: "duck", x: BR.steg.b[0] + 80 + k * 60, y: BR.steg.b[1] + 40 + k * 30, w: 48, flat: true, z: 4, cls: "duck", html: () => WS.duck(), hidden: !G.flags.ducks }));
  // 5 · Obstinsel (noch zu): Apfelbäume in schrägen Reihen
  const OB = ISL.obst;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = OB.x - 230 + UA[0] * 120 * c + UB[0] * 110 * r + 120, y = OB.y - 150 + UA[1] * 120 * c + UB[1] * 110 * r; if (inIsl(OB, x, y, true) && segDist(x, y, BR.sued.a, BR.sued.b) > 110) tree(x, y, "tree", 3, 0.9).tap = null; }
  shoreDeco(OB, 8, ["reed", "stone"]);
  // Kleine Inseln & Wasser
  rock(ISL.fels.x - 20, ISL.fels.y + 10, 1); rock(ISL.fels.x + 60, ISL.fels.y + 20, 2); S0("bird", ISL.fels.x + 20, ISL.fels.y - 40, 30, () => WS.bird("#e58a4a"), null);
  S0("crab", ISL.sand.x - 40, ISL.sand.y + 10, 40, () => WS.crab(), null); [[30, 20], [90, -10], [-110, -20]].forEach(([dx, dy]) => S0("shell", ISL.sand.x + dx, ISL.sand.y + dy, 24, () => WS.shell(), null));
  S0("lilies", ISL.seerose.x, ISL.seerose.y + 8, 110, () => WS.lilies(5), null, { flat: true, z: 2 }); S0("frog", ISL.seerose.x - 20, ISL.seerose.y - 10, 52, () => WS.frog(), null, { flat: true, z: 3 }); shoreDeco(ISL.seerose, 5, ["reed"]);
  [[1600, 860, 4], [700, 1300, 5], [2500, 1300, 4], [1600, 1760, 3], [2900, 600, 5], [300, 900, 4], [2300, 2200, 3], [900, 2300, 4]].forEach(([x, y, n]) => S0("lilies", x, y, 110, () => WS.lilies(n), null, { flat: true, z: 1 }));
  [[1150, 2050], [2650, 400], [500, 640]].forEach(([x, y]) => S0("driftlog", x, y, 110, () => WS.driftlog(), null, { flat: true, z: 1 }));
  const sail = S0("sail", 2200, 2200, 80, () => WS.sailboat(), null, { flat: true, z: 5 });
  S0("turtle", 1220, 1760, 54, () => WS.turtle(), null, { flat: true, z: 3 });

  // Sammelsachen (wachsen nach)
  const COLLECT = [];
  function collectible(kind, x, y, extra) {
    const id = kind + COLLECT.length;
    const o = add(Object.assign({ kind, cid: id, x, y, w: kind === "berry" ? 96 : kind === "stick" ? 46 : kind === "mush" ? 34 : 30, tap: () => collectTap(o) }, extra));
    o.html = () => (kind === "wild" ? WS.wild(o.color) : kind === "mush" ? WS.mushroom() : kind === "stick" ? WS.stick() : WS.bush(!G.picked[id]));
    if (kind === "berry") { o.foot = [66, 20]; o.pxTree = () => ({ kind: "bush", v: G.picked[id] ? "" : "berries" }); }
    if (kind !== "berry" && G.picked[id]) o.hidden = true;
    COLLECT.push(o); return o;
  }
  const DRIFTS = [[WI.x - 220, WI.y + 10, 110, 60, "rosa"], [WI.x - 40, WI.y + 140, 90, 40, "gelb"], [WI.x + 160, WI.y + 140, 80, 42, "blau"], [WI.x - 60, WI.y - 80, 70, 36, "weiss"]];
  DRIFTS.forEach(([cx, cy, rx, ry, c]) => { for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.9; collectible("wild", cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, { color: c }); } });
  [[OS.x - 60, OS.y + 100, "gelb"], [OS.x + 200, OS.y - 20, "rosa"], [OS.x - 200, OS.y + 80, "blau"], [H0.x - 300, H0.y + 30, "rosa"], [H0.x + 400, H0.y + 20, "gelb"], [RU.x - 60, RU.y - 70, "weiss"]].forEach(([x, y, c]) => collectible("wild", x, y, { color: c }));
  const nearTree = () => { for (let n = 0; n < 20; n++) { const t = pickR(forestTrees), x = t[0] + (R() < 0.5 ? -1 : 1) * (40 + R() * 30), y = t[1] + 10 + R() * 30; if (inIsl(WA, x, y, true)) return [x, y]; } return [CLEAR.x + 80, CLEAR.y + 140]; };
  for (let i = 0; i < 12; i++) { const [x, y] = nearTree(); collectible("stick", x, y); }
  for (let i = 0; i < 10; i++) { const [x, y] = nearTree(); collectible("mush", x, y); }
  BERRY.forEach(([x, y]) => { if (inIsl(WA, x, y, true)) collectible("berry", x, y); });

  // Tiere
  const ANIMALS = [];
  function critter(kind, isl, x, y, w, speed) { const o = S0(kind, x, y, w, () => WS[kind](), null, { cls: "critter" }); ANIMALS.push({ o, isl: ISL[isl], speed }); return o; }
  critter("deer", "wiese", WI.x + 20, WI.y + 60, 104, 40); critter("rabbit", "hof", H0.x + 60, H0.y + 180, 40, 70); critter("rabbit", "ost", OS.x - 40, OS.y + 120, 40, 70);
  critter("boar", "wald", WA.x - 200, WA.y + 180, 96, 34); critter("deer", "wald", WA.x + 220, WA.y - 220, 100, 36); critter("raccoon", "ruine", RU.x + 90, RU.y + 50, 62, 40);
  critter("bird", "hof", H0.x - 150, H0.y + 120, 28, 60); critter("bird", "wiese", WI.x - 200, WI.y - 60, 28, 60); critter("rabbit", "wald", CLEAR.x - 40, CLEAR.y - 160, 38, 70);

  // ---------- Boden ----------
  const ptsToD = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
  const PATHS = [
    curve([BR.nord.land, [H0.x - 200, H0.y - 20], plaza]), curve([BR.west.land, [H0.x - 220, H0.y + 120], plaza]), curve([plaza, [H0.x + 120, H0.y + 160], BR.sued.land]), curve([plaza, [H0.x + 60, H0.y - 40], [H0.x + 220, H0.y - 130], BR.ost.land]),
    curve([plaza, [door[0] - 10, door[1] + 20]]),
    curve([BR.ost.b, [OS.x - 160, OS.y + 60], [OS.x, OS.y + 40], BR.steg.a]), curve([BR.nord.b, [WI.x + 80, WI.y + 90], [WI.x + 220, WI.y + 70]]), TRAIL
  ];
  function groundSVG() {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${TONE(WS.symbols)}${Object.entries(ISL).map(([k, o]) => `<clipPath id="c-${k}"><path d="${ptsToD(o.poly)}Z"/></clipPath>`).join("")}</defs><rect width="${W}" height="${H}" fill="#cfe2dc"/>`, A = "";
    // Wasser wie Karopapier
    for (let x = 0; x <= W; x += 48) s += `<path d="M${x} 0 V${H}" stroke="#bfd6d0" stroke-width="1.3"/>`;
    for (let y = 0; y <= H; y += 48) s += `<path d="M0 ${y} H${W}" stroke="#bfd6d0" stroke-width="1.3"/>`;
    for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H; if (onLand(x, y)) continue; s += `<path d="M${x} ${y} q6 -3.4 12 0" stroke="#f3f7f1" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="${0.55 + R() * 0.35}"/>`; }
    Object.values(ISL).forEach((o) => { s += `<path d="${ptsToD(shape(o, 36))}Z" fill="#dcebe4"/>`; });
    Object.values(ISL).forEach((o) => { s += `<path d="${ptsToD(shape(o, 20))}Z" fill="none" stroke="#f6f8f0" stroke-width="2.4" stroke-dasharray="14 20" stroke-linecap="round" opacity=".9"/>`; });
    // Inseln wie dicke Bodenplatten: helle und dunkle Kante unten
    Object.entries(ISL).forEach(([k, o]) => {
      s += `<path d="${ptsToD(o.poly.map(([x, y]) => [x, y + 22]))}Z" fill="#a97d5d" stroke="${LINE2}" stroke-width="2.4" stroke-linejoin="round"/>`;
      s += `<path d="${ptsToD(o.poly.map(([x, y]) => [x, y + 10]))}Z" fill="#c69d78"/>`;
      s += `<path d="${ptsToD(o.poly)}Z" fill="${k === "sand" ? "#efdfba" : k === "wald" ? "#b9ca8f" : "#c4d39d"}"/>`;
      s += `<g clip-path="url(#c-${k})">`;
      for (let i = 0; i < Math.round(o.rx * o.ry / 14000); i++) { const [x, y] = [o.x + (R() * 2 - 1) * o.rx, o.y + (R() * 2 - 1) * o.ry]; s += `<ellipse cx="${x}" cy="${y}" rx="${60 + R() * 100}" ry="${30 + R() * 46}" fill="${R() < 0.5 ? "#cddaa8" : "#b8c98f"}" opacity=".55"/>`; }
      s += `<path d="${ptsToD(o.poly)}Z" fill="none" stroke="#b2c486" stroke-width="20"/>`;
      s += `</g><path d="${ptsToD(o.poly)}Z" fill="none" stroke="${LINE2}" stroke-width="2.4" stroke-linejoin="round"/>`;
    });
    s += `<ellipse cx="${CLEAR.x}" cy="${CLEAR.y}" rx="${CLEAR.r}" ry="${CLEAR.r * 0.6}" fill="#e4d5ad" opacity=".85"/>`;
    PATHS.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#d8c29d" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATHS.forEach((p) => (s += `<path d="${ptsToD(p)}" fill="none" stroke="#ecdcbb" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>`));
    PATHS.forEach((p) => { for (let i = 0; i < p.length; i += 3) if (R() < 0.5) s += `<circle cx="${p[i][0] + (R() - 0.5) * 26}" cy="${p[i][1] + (R() - 0.5) * 20}" r="${1.6 + R() * 1.4}" fill="#cdb28d"/>`; });
    // Holzterrasse am Hof, gebaut wie ein Dielenboden
    (function deck() {
      const la = 180, lb = 150, th = 9, c = [plaza[0] - 60, plaza[1] + 18], o = [c[0] - IC * la / 2 + IC * lb / 2, c[1] - IS * la / 2 - IS * lb / 2];
      const P = (u, v) => [o[0] + IC * u - IC * v, o[1] + IS * u + IS * v], pts = (a) => a.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ");
      const Lc = P(0, lb), Fc = P(la, lb), Rc = P(la, 0), dn = (q) => [q[0], q[1] + th];
      s += `<polygon points="${pts([Lc, Fc, dn(Fc), dn(Lc)])}" fill="#bd9470" stroke="${LINE2}" stroke-width="2" stroke-linejoin="round"/>`;
      s += `<polygon points="${pts([Fc, Rc, dn(Rc), dn(Fc)])}" fill="#a57d5c" stroke="${LINE2}" stroke-width="2" stroke-linejoin="round"/>`;
      s += `<polygon points="${pts([o, Rc, Fc, Lc])}" fill="#e6c49f" stroke="${LINE2}" stroke-width="2" stroke-linejoin="round"/>`;
      const n = Math.round(lb / 17);
      for (let k = 1; k < n; k++) { const v = (lb * k) / n, a = P(0, v), b = P(la, v); s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#c99f7b" stroke-width="1.35"/>`; }
      for (let k = 0; k < n; k++) { const v0 = (lb * k) / n, v1 = (lb * (k + 1)) / n; [0.22, 0.58, 0.9].forEach((u0, j) => { const u = la * ((u0 + (k % 3) * 0.13) % 1); if (u < 12 || u > la - 12) return; const a = P(u, v0), b = P(u, v1); s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#c99f7b" stroke-width="1.35"/>`; const d = P(u + 7, (v0 + v1) / 2); if (j !== 1) s += `<circle cx="${d[0]}" cy="${d[1]}" r="1.6" fill="#b48a66"/>`; }); }
    })();
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => (s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.3}" ry="${ry * 1.3}" fill="${toneHex({ rosa: "#f3a6b5", gelb: "#f5d77d", blau: "#9fc0e0", weiss: "#fffaf6" }[c])}" opacity=".22"/>`));
    for (let i = 0; i < 9; i++) { const x = WA.x - 260 + i * 26, y = WA.y + 240 - i * 22 + (i % 2) * 10; s += `<g transform="translate(${x} ${y})"><ellipse cx="-3" cy="0" rx="3" ry="5" fill="#5b4a3a" opacity=".55"/><ellipse cx="4" cy="0" rx="3" ry="5" fill="#5b4a3a" opacity=".55"/></g>`; }
    const mini = ["#e0605a", "#fffaf6", "#f5d77d", "#f3a6b5", "#9fc0e0"].map(toneHex);
    Object.entries(ISL).forEach(([k, o]) => {
      const n = Math.round(o.rx * o.ry / 2600);
      for (let i = 0; i < n; i++) { const [x, y] = [o.x + (R() * 2 - 1) * o.rx, o.y + (R() * 2 - 1) * o.ry]; if (!inIsl(o, x, y, true)) continue; const r = R();
        if (r < 0.55) s += `<use xlink:href="#tuft" x="${x}" y="${y}" width="${18 + R() * 10}" height="15"/>`;
        else if (r < 0.75) s += `<use xlink:href="#mini" x="${x}" y="${y}" width="${8 + R() * 4}" height="${8 + R() * 4}" color="${k === "wiese" ? pickR(mini) : R() < 0.6 ? mini[0] : pickR(mini)}"/>`;
        else if (r < 0.88) s += `<use xlink:href="#clover" x="${x}" y="${y}" width="12" height="12"/>`;
        else s += `<use xlink:href="#leafbit" x="${x}" y="${y}" width="10" height="7" color="${pickR(["#7c955a", "#93ab6b", "#c9a280"].map(toneHex))}"/>`; }
    });
    DRIFTS.forEach(([cx, cy, rx, ry, c]) => { const col = toneHex({ rosa: "#f3a6b5", gelb: "#f5d77d", blau: "#9fc0e0", weiss: "#fffaf6" }[c]); for (let i = 0; i < 60; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.3; s += `<use xlink:href="#mini" x="${cx + Math.cos(a) * rx * r}" y="${cy + Math.sin(a) * ry * r}" width="${8 + R() * 5}" height="${8 + R() * 5}" color="${R() < 0.8 ? col : pickR(mini)}"/>`; } });
    Object.values(ISL).forEach((o, k) => { for (let i = 0; i < Math.max(2, Math.round(o.rx / 120)); i++) { const p = o.poly[(i * 23 + k * 7) % o.poly.length], dx = p[0] - o.x, dy = p[1] - o.y, d = Math.hypot(dx, dy); A += `<ellipse class="ripple" cx="${p[0] + dx / d * 46}" cy="${p[1] + dy / d * 30}" rx="20" ry="7" fill="none" stroke="#fff" stroke-width="2" style="animation-delay:${(i * 1.3 + k) % 4}s"/>`; } });
    A += `<g class="fishshadow"><ellipse cx="${BR.steg.b[0] + 60}" cy="${BR.steg.b[1] + 40}" rx="16" ry="6" fill="#55647c" opacity=".3"/></g><g class="fishshadow" style="animation-delay:-7s;animation-duration:22s"><ellipse cx="1600" cy="900" rx="12" ry="5" fill="#55647c" opacity=".3"/></g><g class="fishshadow" style="animation-delay:-3s;animation-duration:26s"><ellipse cx="1600" cy="1900" rx="14" ry="5" fill="#55647c" opacity=".3"/></g>`;
    return { img: s + `</svg>`, anim: A };
  }
  // Boden als Pixelgrafik (welt-pixel.js)
  world.innerHTML = "";
  world.appendChild(PIX.ground({
    W, H, islands: Object.entries(ISL).map(([k, o]) => ({ poly: o.poly, kind: k })), paths: PATHS, pathW: 40,
    clear: { x: CLEAR.x, y: CLEAR.y, rx: CLEAR.r, ry: CLEAR.r * 0.6 },
    drifts: DRIFTS.map(([cx, cy, rx, ry, c]) => [cx, cy, rx, ry, { weiss: 0, rosa: 1, gelb: 2, blau: 3 }[c]]),
    deck: (() => { const la = 180, lb = 150, c = [plaza[0] - 60, plaza[1] + 18]; return { o: [c[0] - IC * la / 2 + IC * lb / 2, c[1] - IS * la / 2 - IS * lb / 2], la, lb, IC, IS }; })()
  }));
  world.appendChild(spritesEl);
  E.forEach((o) => draw(o));
  // ---------- Ebenen (siehe DESIGN.md) ----------
  // Feste Dinge in Schrägansicht sind Kisten mit Grundfläche. Ein Punkt steht davor, wenn er vor einer der beiden vorderen Seiten liegt.
  const BOXES = E.filter((o) => o.iso && o.block && !o.flat);
  BOXES.forEach((b) => { b.z = Math.round(b.gc[1]); b.rect = [b.x - b.w / 2, b.y - b.iso.h, b.x + b.w / 2, b.y]; if (b.el) b.el.style.zIndex = b.z; });
  const inFront = (b, x, y) => { const dx = x - b.gc[0], dy = y - b.gc[1], u = (dx / IC + dy / IS) / 2, v = (dy / IS - dx / IC) / 2; return u > b.iso.la / 2 - 3 || v > b.iso.lb / 2 - 3; };
  function depthZ(x, y, r, base) {
    let z = base != null ? base : Math.round(y);
    for (const b of BOXES) {
      if (b.hidden || r[2] < b.rect[0] || r[0] > b.rect[2] || r[3] < b.rect[1] || r[1] > b.rect[3]) continue;
      if (inFront(b, x, y)) { if (z <= b.z) z = b.z + 1; } else if (z >= b.z) z = b.z - 1;
    }
    return z;
  }
  const spriteRect = (o, x, y) => [x - o.w / 2, y - (o.hh || o.w), x + o.w / 2, y];
  E.forEach((o) => { if (o.z == null && !o.iso && !o.flat && o.el) { o.dz = depthZ(o.x, o.y, spriteRect(o, o.x, o.y)); o.el.style.zIndex = o.dz; } });

  const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText += `;width:${W}px;height:${H}px;z-index:9000`; world.appendChild(veil);
  const glows = document.createElement("div"); glows.className = "glows"; glows.style.cssText += `;width:${W}px;height:${H}px;z-index:9100`; world.appendChild(glows);
  const fx = document.createElement("div"); fx.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:9200;pointer-events:none`; world.appendChild(fx);
  function renderGlows() {
    let g = `<i style="left:${house.gc[0]}px;top:${house.gc[1] - 40}px;width:420px;height:280px"></i>`;
    if (G.flags.bridge) lanterns.forEach((l) => (g += `<i style="left:${l.x}px;top:${l.y - 80}px;width:200px;height:200px"></i>`));
    if (G.flags.fire) g += `<i style="left:${fire.x}px;top:${fire.y - 30}px;width:380px;height:320px;background:radial-gradient(rgba(255,190,120,.6),rgba(255,190,120,0) 70%)"></i>`;
    if (G.flags.lights) g += `<i style="left:${BED0[0] + 60}px;top:${BED0[1] + 40}px;width:520px;height:260px"></i>`;
    g += `<i style="left:${RU.x}px;top:${RU.y - 20}px;width:220px;height:170px;background:radial-gradient(rgba(190,230,255,.5),rgba(190,230,255,0) 70%)"></i>`;
    glows.innerHTML = g;
  }
  renderGlows();
  fx.insertAdjacentHTML("beforeend", Array.from({ length: 30 }, (_, i) => { const o = [ISL.wald, ISL.ost, ISL.wiese, ISL.hof][i % 4], [x, y] = randIn(o); return `<i class="ffly" style="left:${x}px;top:${y - 40}px;animation-delay:${-i * 0.7}s;animation-duration:${7 + (i % 5)}s"></i>`; }).join(""));

  // ---------- Raster & Wegfindung ----------
  let grid;
  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    const obs = E.filter((o) => o.foot && !o.hidden && !o.iso).map((o) => ({ x0: o.x - o.foot[0] / 2 - 14, x1: o.x + o.foot[0] / 2 + 14, y0: o.y - o.foot[1] - 8, y1: o.y + 8 }));
    const dia = E.filter((o) => o.iso && o.block && !o.hidden).map((o) => { const p = [gp(o, 0, 0, 28), gp(o, 1, 0, 28), gp(o, 1, 1, 28), gp(o, 0, 1, 28)], xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { p, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
    const walks = [BR.nord, BR.steg].concat(G.flags.forest ? [BR.west] : []).concat(G.flags.bridge ? [BR.ost] : []);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let ok = Object.values(ISL).some((o) => inIsl(o, x, y, true)) || walks.some((b) => segDist(x, y, b.a, b.b) < 24) || segDist(x, y, BR.stweg.a, BR.stweg.b) < 22;
      if (ok) for (const o of obs) if (x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) { ok = false; break; }
      if (ok) for (const d of dia) if (x >= d.x0 && x <= d.x1 && y >= d.y0 && y <= d.y1 && inPoly(d.p, x, y)) { ok = false; break; }
      if (ok && segDist(x, y, gpos, BR.sued.b) < 30) ok = false;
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
  function placePet() { petBox.style.left = P.x + "px"; petBox.style.top = P.y + "px"; const z = depthZ(P.x, P.y, [P.x - 30, P.y - 76, P.x + 30, P.y], Math.round(P.y) + 1); if (P.z !== z) { P.z = z; petBox.style.zIndex = z; } }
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
    if (c === "vase") return cinematic(house.gc[0], house.gc[1] - 60, () => { G.flags.vase = 1; draw(house, "pop"); sparks(house.gc[0] - 90, house.gc[1] - 40, 10); sparks(house.gc[0] + 30, house.gc[1] - 40, 10); }, done);
    if (c === "forest") return cinematic(bramble.x, bramble.y - 40, () => { G.flags.forest = 1; bramble.el.classList.add("poof"); sparks(bramble.x, bramble.y - 40, 14); setTimeout(() => { bramble.hidden = true; draw(bramble); buildGrid(); }, 700); }, done);
    if (c === "bridge") return cinematic(bridge.x, bridge.y, () => { G.inv.holz = Math.max(0, (G.inv.holz || 0) - 6); renderInv(); G.flags.bridge = 1; draw(bridge, "pop"); sparks(bridge.x, bridge.y, 16); lanterns.forEach((l, k) => setTimeout(() => { l.hidden = false; draw(l, "pop"); }, 200 + k * 160)); buildGrid(); renderGlows(); }, done);
    if (c === "ducks") return cinematic(BR.steg.b[0] + 60, BR.steg.b[1] + 40, () => { G.flags.ducks = 1; ducks.forEach((d) => { d.hidden = false; draw(d, "pop"); }); sparks(BR.steg.b[0] + 60, BR.steg.b[1] + 50, 12); }, done);
    if (c === "fire") return cinematic(fire.x, fire.y - 30, () => { G.flags.fire = 1; draw(fire, "pop"); sparks(fire.x, fire.y - 30, 14); renderGlows(); }, done);
    if (c === "lights") return cinematic(BED0[0], BED0[1], () => { G.flags.lights = 1; strl.hidden = false; draw(strl, "pop"); draw(house, "pop"); sparks(BED0[0] + 60, BED0[1] - 60, 16); renderGlows(); }, done);
    done();
  }

  // ---------- Beete ----------
  function bedHTML(i) {
    const b = G.beds[i], st = b.t ? stageOf(b.g) : -1, n = b.t === "kuerbis" || b.t === "sonnenblume" ? 2 : 3;
    const svgS = ISO.bed(), d = ISO.last, o = [d.pad + d.lb * IC, d.pad + d.top], h = 22;
    const at = (u, v) => [o[0] + UA[0] * d.la * u + UB[0] * d.lb * v, o[1] + UA[1] * d.la * u + UB[1] * d.lb * v - h];
    const pw = n === 2 ? 72 : 56, ph = pw * 84 / 60;
    let pl = "";
    if (b.t) for (let j = 0; j < n; j++) { const [px, py] = at((j + 0.5) / n, 0.5); pl += plantSVG(b.t, st).replace("<svg ", `<svg style="position:absolute;left:${(px - pw / 2).toFixed(1)}px;top:${(py - ph * 0.86).toFixed(1)}px;width:${pw}px;height:${ph.toFixed(1)}px;overflow:visible" `); }
    const R = at(1, 0), F = at(1, 1);
    return svgS + `<div class="iplants">${pl}</div><div class="thirst" style="left:${R[0] - 14}px;top:${R[1] - 52}px;right:auto">${DROP}</div><div class="pbar" style="left:${F[0] - 30}px;top:${F[1] + h + 8}px;width:60px;right:auto;bottom:auto"><i style="width:${Math.round(b.g * 100)}%"></i></div>`;
  }
  function bedState(i) {
    const o = beds[i], b = G.beds[i], wet = !!b.w || raining;
    if (o.pxWet !== wet) { o.pxWet = wet; draw(o); }
    const el = o.el;
    el.classList.toggle("grow", !!b.t && b.g < 1); el.classList.toggle("ripe", !!b.t && b.g >= 1);
    el.classList.toggle("wet", !!b.w || raining); el.classList.toggle("dry", !(b.w || raining));
    el.classList.toggle("hint", (G.q === 0 && i === G.beds.findIndex((x) => !x.t)) || (G.q === 1 && !!b.t && !b.w));
  }
  function redrawBed(i, pop) { draw(beds[i]); bedState(i); if (pop) { const p = beds[i].el.querySelector(".iplants"); p.classList.add("pop"); } }
  function bedStand(i) { const p = gp(beds[i], 0.5, 1.6); return { x: p[0], y: p[1] }; }
  function bedTap(i) {
    const b = G.beds[i], pl = b.t && plantById(b.t), s = bedStand(i), o = beds[i];
    if (!b.t) return seedSheet(i);
    if (b.g >= 1) return goThen(s.x, s.y, () => { anim("hop"); hold(900); setTimeout(() => harvest(i), 350); });
    if (!b.w && !raining) return goThen(s.x, s.y, () => {
      face(o.gc[0] + 1); anim("side", P.x > o.gc[0]); $("tool").innerHTML = CAN; waterArc(P.x + (P.x > o.gc[0] ? -34 : 34), P.y - 52, o.gc[0], o.gc[1] - 22);
      setTimeout(() => { b.w = 1; bedState(i); ev("water"); }, 900);
      hold(1300, () => { $("tool").innerHTML = ""; anim("cheer"); hold(1000); });
    });
    say(`${pl.name}: noch ${Math.ceil((1 - b.g) * GROW[b.t])} s 🌱`, 1800);
  }
  function seedSheet(i) {
    openSheet(head("Was pflanzen?", "Tipp auf einen Samen. " + petName + " läuft dann hin.") + `<div class="cards">${PLANTS.map((p) => { const ok = G.seeds.includes(p.id); return `<button class="card3" data-id="${p.id}" ${ok ? "" : "disabled"}><span class="pic">${plantSVG(p.id, 4)}</span><b class="${p.name.length > 12 ? "long" : ""}">${ok ? p.name : "???"}</b><small>${ok ? `wächst ${GROW[p.id]} s` : "Samen fehlen noch"}</small></button>`; }).join("")}</div>`);
    sheet.querySelectorAll(".card3[data-id]").forEach((c) => (c.onclick = () => {
      closeSheet(); const s = bedStand(i), id = c.dataset.id;
      goThen(s.x, s.y, () => { anim("think"); hold(900, () => { anim("hop"); hold(700); }); setTimeout(() => { if (G.beds[i].t) return; G.beds[i] = { t: id, g: 0, w: raining ? 1 : 0 }; redrawBed(i, true); sparks(beds[i].gc[0], beds[i].gc[1] - 30, 8); ev("plant"); save(); }, 600); });
    }));
  }
  function harvest(i) {
    const b = G.beds[i]; if (!b.t || b.g < 1) return;
    const id = b.t; G.beds[i] = { t: null, g: 0, w: 0 };
    const o = beds[i]; redrawBed(i); sparks(o.gc[0], o.gc[1] - 40, 12);
    G.inv.ernte = (G.inv.ernte || 0) + 1; G.seen.ernte = 1; renderInv("ernte");
    floatAt(o.gc[0], o.gc[1] - 70, `+1 <span style="display:inline-block;width:34px">${plantSVG(id, 4)}</span>`);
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
  const bfl = [["#f3a6b5", "wiese"], ["#9fc0e0", "wiese"], ["#f5d77d", "hof"], ["#fffaf6", "ost"], ["#f3a6b5", "ost"], ["#f5d77d", "ruine"]].map(([c, k]) => { const o = ISL[k]; return [c, o.x - o.rx * 0.8, o.y - o.ry * 0.8, o.x + o.rx * 0.8, o.y + o.ry * 0.6]; }).map(([c, x0, y0, x1, y1]) => { const el = document.createElement("div"); el.className = "bfly"; el.innerHTML = BF(c); fx.appendChild(el); const b = { el, x: rnd(x0, x1), y: rnd(y0, y1), box: [x0, y0, x1, y1] }; el.style.left = b.x + "px"; el.style.top = b.y + "px"; return b; });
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
    if (G.flags.ducks && !reduce) ducks.forEach((d) => { const [x, y] = waterNear(BR.steg.b[0] + 80, BR.steg.b[1] + 60, 220); d.el.classList.toggle("flip", x < d.x); d.x = x; d.y = y; d.el.style.left = x + "px"; d.el.style.top = y + "px"; });
    setTimeout(duckSwim, rnd(4500, 7000));
  }
  // Segelboot treibt langsam umher
  function sailAway() { if (!reduce) { const [x, y] = waterNear(2200, 2150, 380); sail.el.style.transition = "left 22s ease-in-out, top 22s ease-in-out"; sail.el.classList.toggle("flipx", x < sail.x); sail.x = x; sail.y = y; sail.el.style.left = x + "px"; sail.el.style.top = y + "px"; } setTimeout(sailAway, 24000); }
  setTimeout(sailAway, 2000);
  // Tiere streifen über ihre Insel
  function roam(a) {
    if (!reduce && a.o.el && !a.o.el.classList.contains("off")) {
      let tx, ty; for (let n = 0; n < 30; n++) { const ang = rnd(0, Math.PI * 2), d = rnd(60, 260); tx = a.o.x + Math.cos(ang) * d; ty = a.o.y + Math.sin(ang) * d * 0.6; if (inIsl(a.isl, tx, ty, true) && Math.hypot(tx - P.x, ty - P.y) > 90) break; tx = null; }
      if (tx != null) {
        const d = Math.hypot(tx - a.o.x, ty - a.o.y), dur = d / a.speed, el = a.o.el;
        const faceLeft = tx < a.o.x; el.classList.toggle("flipx", a.o.kind === "bird" ? faceLeft : !faceLeft);
        el.style.transition = `left ${dur}s linear, top ${dur}s linear`; el.classList.add("moving"); a.mv = { t0: performance.now(), dur: dur * 1000, x0: a.o.x, y0: a.o.y, x1: tx, y1: ty }; a.o.x = tx; a.o.y = ty; el.style.left = tx + "px"; el.style.top = ty + "px";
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
  // Kamera folgt immer dem Begleiter. Rauszoomen geht (zwei Finger / Mausrad), danach zoomt sie von selbst wieder rein.
  const vw = () => view.clientWidth, vh = () => view.clientHeight;
  let S = 1, BASE = 1, Z = 1, zBackT = 0; const cam = { x: P.x, y: P.y - 40 };
  const vel = { x: 0, y: 0 };
  function scale() { const b = clamp(Math.min(vw() / 720, vh() / 520), 0.95, 1.9), dpr = devicePixelRatio || 1, n = Math.max(1, Math.round(PIX.PX * b * dpr)); BASE = n / (PIX.PX * dpr); S = BASE * Z; } // ganze Bildschirmpixel pro Kunstpixel: scharfe Pixel
  function clampCam() {
    const hw = vw() / S / 2, hh = vh() / S / 2;
    cam.x = clamp(cam.x, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); cam.y = clamp(cam.y, Math.min(hh, H / 2), Math.max(H - hh, H / 2));
  }
  function applyCam() {
    clampCam();
    world.style.transform = `translate3d(${Math.round(vw() / 2 - cam.x * S)}px, ${Math.round(vh() / 2 - cam.y * S)}px, 0) scale(${S.toFixed(4)})`;
  }
  function setZoom(z) { Z = clamp(z, 0.38, 1.35); zBackT = 1.3; scale(); }
  scale(); addEventListener("resize", () => { scale(); applyCam(); });
  const ptrs = new Map(); let down = null, pinch = null;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  view.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; pinch = { d: dist(a, b) || 1, z: Z }; down = null; }
    else down = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  view.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * dist(a, b) / pinch.d); return; }
    if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) down.moved = true;
  });
  function endPtr(e, cancel) {
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) { pinch = null; down = null; } return; }
    if (!down || down.id !== e.pointerId) return; const d = down; down = null;
    if (cancel || d.moved) return;
    if (e.target.closest(".pet")) return;
    const sp = e.target.closest(".sp.tap");
    if (sp) { const o = E[+sp.dataset.i]; if (o && o.tap) { o.tap(); return; } }
    const r = view.getBoundingClientRect(), wx = cam.x + (e.clientX - r.left - vw() / 2) / S, wy = cam.y + (e.clientY - r.top - vh() / 2) / S;
    const m = document.createElement("div"); m.className = "tapmark"; m.style.left = wx + "px"; m.style.top = wy + "px"; fx.appendChild(m); setTimeout(() => m.remove(), 650);
    goTo(wx, wy);
  }
  view.addEventListener("pointerup", (e) => endPtr(e));
  view.addEventListener("pointercancel", (e) => endPtr(e, true));
  view.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(Z * Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
  // Doppeltippen soll nie die ganze Seite zoomen
  let lastTouchEnd = 0;
  document.addEventListener("touchend", (e) => { const now = Date.now(); if (now - lastTouchEnd < 350 && !e.target.closest(".sheet")) e.preventDefault(); lastTouchEnd = now; }, { passive: false });
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 || e.scale && e.scale !== 1) e.preventDefault(); }, { passive: false });

  // Steuerkreuz & Pfeiltasten
  const keys = { up: 0, down: 0, left: 0, right: 0 };
  const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
  const sheetOpen = () => bg.classList.contains("open");
  addEventListener("keydown", (e) => {
    if (sheetOpen()) return;
    if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = 1; e.preventDefault(); }
    else if ((e.key === " " || e.key === "Enter" || e.key === "e") && !e.repeat) { e.preventDefault(); act(); }
  });
  addEventListener("keyup", (e) => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = 0; });
  addEventListener("blur", () => Object.keys(keys).forEach((k) => (keys[k] = 0)));
  document.querySelectorAll("#dpad [data-k]").forEach((btn) => {
    const k = btn.dataset.k, on = (e) => { e.preventDefault(); keys[k] = 1; btn.classList.add("on"); try { btn.setPointerCapture(e.pointerId); } catch (_) {} }, off = () => { keys[k] = 0; btn.classList.remove("on"); };
    btn.addEventListener("pointerdown", on); btn.addEventListener("pointerup", off); btn.addEventListener("pointercancel", off); btn.addEventListener("lostpointercapture", off);
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  // Anfassen: nächstes Ding in Reichweite benutzen
  function act() {
    let best = null, bd = 140;
    for (const o of E) { if (!o.tap || o.hidden || !o.el || o.el.classList.contains("off")) continue; const p = o.gc || [o.x, o.y], d = Math.hypot(p[0] - P.x, (p[1] - P.y) * 1.3); if (d < bd) { bd = d; best = o; } }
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
    anim(a, a === "walk" && dx < 0); keyWalk = true; placePet();
    if ((P.dust -= dt) <= 0 && !reduce) { P.dust = 0.32; const u = document.createElement("div"); u.className = "dust"; u.style.left = P.x + rnd(-8, 8) + "px"; u.style.top = P.y - 2 + "px"; fx.appendChild(u); setTimeout(() => u.remove(), 750); }
    return true;
  }

  // ---------- Takt ----------
  let last = performance.now(), saveIn = 4;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!document.hidden) {
      if (!moveByKeys(dt)) stepPet(dt);
      // Zoom kehrt von selbst zurück
      if (zBackT > 0) zBackT -= dt; else if (Z !== 1 && !pinch) { Z += (1 - Z) * Math.min(1, dt * 2.6); if (Math.abs(1 - Z) < 0.003) Z = 1; scale(); }
      // Kamera klebt am Begleiter (außer kurz bei Welt-Veränderungen)
      const tgt = camGoal || { x: P.x, y: P.y - 40 };
      const k = Math.min(1, dt * (camGoal ? 2.2 : 6)); cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k;
      applyCam();
      // Tiere wechseln die Ebene laufend, während sie gehen
      for (const a of ANIMALS) { const m = a.mv; if (!m || !a.o.el) continue; const k = Math.min(1, (now - m.t0) / m.dur), x = m.x0 + (m.x1 - m.x0) * k, y = m.y0 + (m.y1 - m.y0) * k, z = depthZ(x, y, spriteRect(a.o, x, y)); if (a.o.dz !== z) { a.o.dz = z; a.o.el.style.zIndex = z; } if (k >= 1) a.mv = null; }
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
      if (stageOf(b.g) !== st) { redrawBed(i, true); if (b.g >= 1) sparks(beds[i].gc[0], beds[i].gc[1] - 50, 8); }
      else { const bar = beds[i].el.querySelector(".pbar i"); if (bar) bar.style.width = Math.round(b.g * 100) + "%"; }
    });
    cull();
    COLLECT.forEach((o) => { if (G.picked[o.cid] > 0 && (G.picked[o.cid] -= d) <= 0) { delete G.picked[o.cid]; o.hidden = false; draw(o, "respawn"); } });
    // Leerlauf: kleine Animationen
    if (!P.path.length && !P.busy) { P.idle += d; if (P.idle > 9) { P.idle = 0; const a = night > 0.7 ? pick(["sleep", "yawn", "look"]) : pick(["look", "yawn", "think", "hop", "love", "wave", "dance"]); petPlay(pe, a); P.anim = a; setTimeout(() => { if (!P.path.length && !P.busy && P.anim === a) anim("idle"); }, a === "sleep" ? 7000 : 3000); } }
    if ((saveIn -= d) <= 0) { saveIn = 4; save(); }
  }

  // ---------- Start ----------
  { const [cx, cy] = cellOf(P.x, P.y); if (!free(cx, cy)) { const f = fresh(); P.x = f.x; P.y = f.y; cam.x = P.x; cam.y = P.y - 40; } }
  placePet(); renderInv(); renderQuest(); skyUpdate(); G.beds.forEach((_, i) => bedState(i)); applyCam(); cull();
  anim("wave"); hold(1800);
  if (G.q === 0 && !G.cnt.plant) setTimeout(() => say(`Hallo ${profile.name || ""}! Tipp irgendwo hin, dann laufe ich los.`.replace("  ", " "), 4200), 700);
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) save(); });
  addEventListener("pagehide", save);
  window.__welt = { BR, ISL, onLandInner: (x, y, m) => Object.values(ISL).some((o) => inPoly(shape(o, -m), x, y)), bridgeDist: (x, y) => Math.min(...["nord", "sued", "west", "ost", "steg", "stweg"].map((k) => segDist(x, y, BR[k].a, BR[k].b))), grid: () => grid, GW, GH, CELL, G, P, cam, goTo, setTod: (t) => { G.tod = t; skyUpdate(); }, startRain, ev, beds, E, buildGrid, save, jump: (x, y) => { P.x = x; P.y = y; placePet(); cam.x = x; cam.y = y; } };
})();
