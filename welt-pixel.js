// Pixel-Stil für die Welt: Boden als echte Pixelgrafik, Zeichnungen ohne Kantenglättung in Pixel umgewandelt.
// Ein Kunstpixel = PIX.PX Weltpixel. Alles bleibt fest (gleicher Zufall bei jedem Laden).
(function () {
  const PX = 2;
  const PAL = {
    water: "#7fc2c6", waterL: "#9bd3d2", waterLL: "#c3e8e2", waterD: "#6fb3bb", glint: "#d9f2ec",
    grass: "#b5cb92", grassL: "#c4d6a2", grassD: "#a2bd84", tuft: "#83a57f", tuftD: "#659277", edge: "#8eac90",
    sand: "#fec691", sandD: "#efb07c", sandDD: "#dc9a6c", sandL: "#ffd6aa",
    dirt: "#cf9074", dirtD: "#a8705a", dirtDD: "#7f5648", dirtL: "#dca484",
    wood: "#d39568", woodL: "#e2aa7c", woodD: "#a96f4f", woodDD: "#6e4636", line: "#4e3f35",
    clear: "#e8c28e", clearD: "#d6ab78",
    flowers: ["#fdf7ee", "#f4b3c0", "#f7d46e", "#9fb3ef", "#f08f7a", "#c7a2e8"]
  };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const P = {}; for (const k in PAL) if (typeof PAL[k] === "string") P[k] = hex(PAL[k]);
  const FL = PAL.flowers.map(hex);
  // fester Zufall pro Pixel
  const h2 = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // weiches Rauschen für Flecken
  const vn = (x, y, sc, s) => {
    const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const sm = (t) => t * t * (3 - 2 * t), a = h2(ix, iy, s), b = h2(ix + 1, iy, s), c = h2(ix, iy + 1, s), d = h2(ix + 1, iy + 1, s);
    return a + (b - a) * sm(tx) + (c - a) * sm(ty) + (a - b - c + d) * sm(tx) * sm(ty);
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  function mask(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    g.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); draw(g);
    const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return m;
  }
  // Abstand zur nächsten 1 in der Maske (nur bis lim)
  function dist(m, w, h, lim) {
    const D = new Uint8Array(w * h).fill(255); let q = [];
    for (let i = 0; i < m.length; i++) if (m[i]) { D[i] = 0; q.push(i); }
    for (let d = 1; d <= lim && q.length; d++) {
      const nq = [];
      for (const i of q) { const x = i % w, y = (i / w) | 0; const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]; for (const j of nb) if (j >= 0 && D[j] === 255) { D[j] = d; nq.push(j); } }
      q = nq;
    }
    return D;
  }

  // ---------- Boden ----------
  // spec: { W, H, islands:[{poly, kind}], paths:[pts], pathW, clear:{x,y,rx,ry}, drifts:[[cx,cy,rx,ry,colIndex]], deck:{o,la,lb,IC,IS} }
  function ground(spec) {
    const w = Math.round(spec.W / PX), h = Math.round(spec.H / PX);
    const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
    const land = mask(w, h, (g) => { g.fillStyle = "#000"; spec.islands.forEach((o) => { path(g, o.poly); g.closePath(); g.fill(); }); });
    const sandM = mask(w, h, (g) => { g.fillStyle = "#000"; spec.islands.filter((o) => o.kind === "sand").forEach((o) => { path(g, o.poly); g.closePath(); g.fill(); }); });
    const forest = mask(w, h, (g) => { g.fillStyle = "#000"; spec.islands.filter((o) => o.kind === "wald").forEach((o) => { path(g, o.poly); g.closePath(); g.fill(); }); });
    const strokeAll = (wd) => mask(w, h, (g) => { g.strokeStyle = "#000"; g.lineCap = g.lineJoin = "round"; g.lineWidth = wd; spec.paths.forEach((p) => { path(g, p); g.stroke(); }); });
    const pathM = strokeAll(spec.pathW), pathB = strokeAll(spec.pathW + 14);
    const clr = mask(w, h, (g) => { const c = spec.clear; g.fillStyle = "#000"; g.beginPath(); g.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2); g.fill(); });
    const drift = spec.drifts.map((d) => mask(w, h, (g) => { g.fillStyle = "#000"; g.beginPath(); g.ellipse(d[0], d[1], d[2] * 1.25, d[3] * 1.25, 0, 0, Math.PI * 2); g.fill(); }));
    const dk = spec.deck, deckPts = [[0, 0], [dk.la, 0], [dk.la, dk.lb], [0, dk.lb]].map(([u, v]) => [dk.o[0] + dk.IC * u - dk.IC * v, dk.o[1] + dk.IS * u + dk.IS * v]);
    const deck = mask(w, h, (g) => { g.fillStyle = "#000"; path(g, deckPts); g.closePath(); g.fill(); });
    const toWater = dist(land.map((v) => 1 - v), w, h, 4); // innen: Abstand zum Wasser
    const toLand = dist(land, w, h, 9); // außen: Abstand zum Land
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d");
    const img = g.createImageData(w, h), D = img.data;
    const put = (i, c) => { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; D[i * 4 + 3] = 255; };
    const CL = 7; // Höhe der Uferkante in Pixeln
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!land[i]) {
        // Uferkante unter dem Land (Schrägansicht)
        let k = 0; for (let j = 1; j <= CL; j++) if (y - j >= 0 && land[i - j * w]) { k = j; break; }
        const fr = h2(x, 7, 3) < 0.5 ? 1 : 2; // ausgefranste Grasnarbe
        if (k && k <= fr) { put(i, P.edge); continue; }
        if (k && k < CL) { put(i, k === CL - 1 ? P.dirtDD : (k + (x >> 2)) % 5 === 0 && h2(x, y, 5) < 0.6 ? P.dirtD : k <= 2 ? P.dirtL : P.dirt); continue; }
        if (k === CL) { put(i, P.dirtDD); continue; }
        // Wasser
        const d = toLand[i];
        let c = P.water;
        if (d <= 2 || (k === 0 && y > 0 && land[i - (CL + 1) * w] && h2(x, 1, 9) < 0.7)) c = P.waterL;
        else if (d === 3 && h2(x, y, 4) < 0.5) c = P.waterL;
        else if (d > 8 && vn(x, y, 40, 11) > 0.72 && dith(x, y) < 0.5) c = P.waterD;
        // Glitzer: kurze helle Striche
        const gy = y % 9, gx = (x + ((y / 9) | 0) * 17) % 23;
        if (d > 4 && gy === 0 && gx < 4 && h2((x / 23) | 0, (y / 9) | 0, 6) < 0.32) c = P.glint;
        put(i, c); continue;
      }
      // Land
      const sand = sandM[i];
      let c = sand ? P.sand : P.grass;
      if (!sand) {
        const n = vn(x, y, 26, 2) + (forest[i] ? 0.18 : 0);
        if (n > 0.66 + (dith(x, y) - 0.5) * 0.12) c = P.grassD; else if (n < 0.28 + (dith(x, y) - 0.5) * 0.12) c = P.grassL;
        if (toWater[i] <= 1) c = P.edge;
      } else if (h2(x, y, 8) < 0.05) c = P.sandD;
      if (clr[i]) { c = h2(x, y, 12) < 0.08 ? P.clearD : P.clear; if (!clr[i - 1] || !clr[i + 1] || !clr[i - w] || !clr[i + w]) c = dith(x, y) < 0.5 ? P.clear : P.grass; }
      if (pathB[i] && !pathM[i] && !sand) c = dith(x, y) < 0.35 ? P.tuft : c;
      if (pathM[i]) { c = P.sand; const r = h2(x, y, 13); if (r < 0.05) c = P.sandD; else if (r < 0.065) c = P.sandL; if (!pathM[i - 1] || !pathM[i + 1] || !pathM[i - w] || !pathM[i + w]) c = P.sandD; }
      put(i, c);
    }
    // kleine Stempel: Grasbüschel, Blumen, Steinchen
    const stamp = (x, y, rows, cols) => rows.forEach((r, yy) => [...r].forEach((ch, xx) => { const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= w || Y >= h || ch === ".") return; const i = Y * w + X; if (!land[i] || pathM[i] || deck[i] || clr[i]) return; put(i, cols[ch]); }));
    const TUFT = [["a.a.a", ".a.a.", "..b.."], ["a...a", ".a.a.", ".bab."], [".a.", "aba"]];
    for (let y = 2; y < h - 4; y += 3) for (let x = 2; x < w - 4; x += 3) {
      const r = h2(x, y, 21), i = y * w + x; if (!land[i] || sandM[i]) continue;
      if (r < 0.035) stamp(x, y, TUFT[((r * 1000) | 0) % 3], { a: forest[i] ? P.tuftD : P.tuft, b: P.tuftD });
      else if (r < 0.042) { const col = FL[(h2(x, y, 22) * FL.length) | 0]; stamp(x, y, [".c.", "cyc", ".c."], { c: col, y: hex("#f7d46e") }); }
      else if (r < 0.05) stamp(x, y, ["c"], { c: FL[(h2(x, y, 23) * 3) | 0] });
    }
    // Blumenwiesen
    spec.drifts.forEach((d, n) => { const m = drift[n], col = FL[d[4]]; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = y * w + x; if (!m[i]) continue; const r = h2(x, y, 30 + n); if (r < 0.1) stamp(x, y, [".c.", "cyc", ".c."], { c: r < 0.08 ? col : FL[(r * 60) % FL.length | 0], y: hex("#f7d46e") }); else if (r < 0.16) stamp(x, y, ["c"], { c: col }); } });
    // Terrasse: Dielen in Schrägansicht
    const IC = dk.IC, IS = dk.IS;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, wx = x * PX + 1, wy = y * PX + 1;
      if (deck[i]) {
        const dx = wx - dk.o[0], dy = wy - dk.o[1], u = (dx / IC + dy / IS) / 2, v = (dy / IS - dx / IC) / 2;
        const row = Math.floor(v / 17), fv = v - row * 17, j = ((u + row * 53) % 76 + 76) % 76;
        let c = P.wood;
        if (fv < 2.2) c = P.woodDD; else if (fv < 4.4) c = P.woodL; else if (fv > 15) c = P.woodD;
        if (j < 2.2 && fv >= 2.2) c = P.woodDD;
        if (j > 5 && j < 7.2 && (fv > 7 && fv < 9.4 || fv > 11 && fv < 13.4)) c = P.woodDD;
        if (!deck[i - 1] || !deck[i + 1] || !deck[i - w]) c = P.line;
        put(i, c);
      } else {
        for (let k = 1; k <= 4; k++) if (y - k >= 0 && deck[i - k * w]) { put(i, k === 4 ? P.line : k === 1 ? P.woodD : P.woodDD); break; }
      }
    }
    g.putImageData(img, 0, 0);
    cv.className = "ground pxg"; cv.style.cssText = `position:absolute;left:0;top:0;width:${spec.W}px;height:${spec.H}px`;
    return cv;
  }



  // ---------- Bäume als echte Pixelgrafik ----------
  // Krone aus vielen kleinen Ballen, Licht von oben links, gelbe Lichtflecken, dunkler Saum unten; Stamm mit Rinde
  const TG = { d2: "#3d6152", d1: "#557a62", m: "#679477", l1: "#86a77d", l2: "#a8c47f", h: "#cfc46a", hh: "#ecd27a" };
  const TGD = { d2: "#36594b", d1: "#4b6f59", m: "#5b8669", l1: "#769a70", l2: "#93b472", h: "#b9b862", hh: "#d8c870" };
  const TPN = { d2: "#3a5a4c", d1: "#4b705c", m: "#5d8668", l1: "#789f74", l2: "#97b97b", h: "#b8bd68", hh: "#cfcb79" };
  const BARK = { d: "#5e3a2a", m: "#8d5b3d", l: "#b87447", h: "#d9955e" };
  function cnv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function canopy(g, cw, chh, circles, pal, seed, opt) {
    const W = cw, H = chh, M = new Uint8Array(W * H);
    const inC = (x, y) => circles.some(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
    let top = H, bot = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inC(x, y)) { M[y * W + x] = 1; top = Math.min(top, y); bot = Math.max(bot, y); }
    const col = new Array(W * H).fill(null);
    for (let i = 0; i < M.length; i++) if (M[i]) col[i] = pal.d1;
    // Ballen: von hinten unten nach vorne oben
    const blobs = [], r0 = opt && opt.blob || 4.2;
    for (let y = top - 2; y <= bot; y += r0 * 0.95) for (let x = 0; x < W; x += r0 * 1.05) { const jx = x + (h2(x | 0, y | 0, seed) - 0.5) * r0, jy = y + (h2(y | 0, x | 0, seed + 1) - 0.5) * r0; if (inC(jx | 0, jy | 0)) blobs.push([jx, jy, r0 * (0.8 + h2(jx | 0, jy | 0, seed + 2) * 0.5)]); }
    blobs.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [bx, by, r] of blobs) {
      const v = (by - top) / Math.max(1, bot - top); // 0 oben, 1 unten
      for (let y = Math.floor(by - r); y <= by + r; y++) for (let x = Math.floor(bx - r); x <= bx + r; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || !M[y * W + x]) continue;
        const dx = (x + 0.5 - bx) / r, dy = (y + 0.5 - by) / r, d = dx * dx + dy * dy; if (d > 1) continue;
        const lit = -(dx * 0.7 + dy * 0.9);
        let c = v > 0.78 ? pal.d1 : pal.m;
        if (lit > 0.25) c = v < 0.45 ? pal.l2 : pal.l1; else if (lit > -0.2) c = v > 0.7 ? pal.d1 : pal.m;
        if (d > 0.7 && lit < -0.3) c = pal.d1;
        col[y * W + x] = c;
      }
    }
    // Lichtflecken oben
    for (const [bx, by, r] of blobs) { const v = (by - top) / Math.max(1, bot - top); if (v < 0.45 && h2(bx | 0, by | 0, seed + 5) < (opt && opt.hl != null ? opt.hl : 0.22)) for (let y = Math.floor(by - r * 0.6); y <= by; y++) for (let x = Math.floor(bx - r * 0.6); x <= bx + r * 0.2; x++) { if (x < 0 || y < 0 || x >= W || !M[y * W + x]) continue; if ((x - bx + r * 0.2) ** 2 + (y - by + r * 0.3) ** 2 < r * r * 0.3) col[y * W + x] = h2(x, y, seed + 6) < 0.3 ? pal.hh : pal.h; } }
    // dunkler Saum unten und Umriss
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!M[i]) continue; if (y + 1 >= H || !M[i + W]) { col[i] = pal.d2; if (y - 1 >= 0 && M[i - W]) col[i - W] = pal.d1; } if (x === 0 || !M[i - 1] || x === W - 1 || !M[i + 1] || y === 0 || !M[i - W]) col[i] = pal.d2; }
    const im = g.getImageData(0, 0, W, H); col.forEach((c, i) => { if (!c) return; const [r, gg, b] = hex(c); im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; }); g.putImageData(im, 0, 0);
    return { M, top, bot };
  }
  function trunk(g, x0, y0, x1, y1, wTop, wBot, flare) {
    for (let y = y0; y <= y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0), w = wTop + (wBot - wTop) * k + (k > 0.7 ? (k - 0.7) * flare : 0), cx = x0 + (x1 - x0) * k;
      for (let x = Math.round(cx - w / 2); x < cx + w / 2; x++) { const u = (x - (cx - w / 2)) / w; let c = u < 0.18 ? BARK.d : u < 0.45 ? BARK.l : u < 0.6 ? BARK.h : u < 0.85 ? BARK.m : BARK.d; if (u > 0.2 && u < 0.85 && h2(x, y >> 1, 40) < 0.18) c = BARK.m; g.fillStyle = c; g.fillRect(x, y, 1, 1); } }
  }
  function shadowPx(g, cx, cy, rx, ry) { g.fillStyle = "rgba(48,70,52,.28)"; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) g.fillRect(x, y, 1, 1); }
  const tcache = new Map();
  function tree(kind, v, wWorld) {
    const key = kind + v + "|" + wWorld; if (tcache.has(key)) return tcache.get(key);
    let out;
    if (kind === "tree") {
      const W = Math.round(wWorld / PX), k = W / 140, H = Math.round(172 * k), c = cnv(W, H), g = c.getContext("2d");
      shadowPx(g, 72 * k, 166 * k, 42 * k, 9 * k);
      trunk(g, 70 * k, 108 * k, 70 * k, 170 * k - 1, 12 * k, 15 * k, 14 * k);
      g.fillStyle = BARK.d; g.fillRect(Math.round(52 * k), Math.round(104 * k), Math.round(10 * k), Math.max(2, Math.round(4 * k))); // Ast
      const cs = [[70, 46, 34], [40, 62, 27], [101, 60, 29], [48, 90, 25], [92, 90, 27], [70, 82, 30], [26, 84, 17], [114, 84, 17]].map(([x, y, r]) => [x * k, y * k, r * k]);
      const crown = cnv(W, H); canopy(crown.getContext("2d"), W, H, cs, v === 1 ? TGD : TG, 7 + v, { blob: Math.max(3, 4.4 * k * 1.4) });
      const cg = crown.getContext("2d");
      if (v === 2 || v === 3) { const cols = v === 2 ? ["#f6b8c6", "#fde0e6", "#e892a8"] : ["#d9574d", "#f08070", "#a83c38"]; [[32, 66], [82, 52], [104, 80], [56, 84], [66, 30], [44, 46], [78, 98], [100, 64], [60, 60], [88, 76]].forEach(([x, y], i) => { const X = Math.round(x * k), Y = Math.round(y * k); cg.fillStyle = cols[2]; cg.fillRect(X, Y, 2, 2); cg.fillStyle = cols[0]; cg.fillRect(X, Y, 2, 1); cg.fillStyle = cols[1]; cg.fillRect(X, Y, 1, 1); }); }
      out = { trunk: c, crown, w: W, h: H };
    } else if (kind === "pine") {
      const W = Math.round(wWorld / PX), k = W / 96, H = Math.round(168 * k), c = cnv(W, H), g = c.getContext("2d");
      shadowPx(g, 50 * k, 162 * k, 26 * k, 6 * k); trunk(g, 48 * k, 120 * k, 48 * k, 166 * k - 1, 8 * k, 10 * k, 6 * k);
      const crown = cnv(W, H), cg = crown.getContext("2d"), pal = TPN;
      const tiers = [[48, 6, 30, 54], [48, 34, 38, 94], [48, 68, 46, 136]];
      const col = new Array(W * H).fill(null), M = new Uint8Array(W * H);
      tiers.forEach(([x, t, w, b], ti) => { for (let y = Math.round(t * k); y <= b * k; y++) { const q = (y - t * k) / ((b - t) * k), hw = w * k * (0.12 + 0.88 * q) + (q > 0.85 ? 0 : (h2(y, ti, 3) - 0.5) * 2); for (let xx = Math.round(x * k - hw); xx <= x * k + hw; xx++) { const u = (xx - (x * k - hw)) / (2 * hw); const i = y * W + xx; if (xx < 0 || xx >= W) continue; M[i] = 1; let cc = u < 0.3 ? pal.l1 : u < 0.55 ? pal.m : u < 0.85 ? pal.d1 : pal.d2; if (q < 0.25 && u < 0.45) cc = pal.l2; if (q > 0.9) cc = pal.d2; if (h2(xx, y, 9 + ti) < 0.025 && u < 0.5) cc = pal.h; col[i] = cc; } } });
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (M[i] && (x === 0 || !M[i - 1] || !M[i + 1] || !M[i - W])) col[i] = pal.d2; }
      const im = cg.getImageData(0, 0, W, H); col.forEach((cc, i) => { if (!cc) return; const [r, gg, b] = hex(cc); im.data.set([r, gg, b, 255], i * 4); }); cg.putImageData(im, 0, 0);
      out = { trunk: c, crown, w: W, h: H };
    } else if (kind === "birch") {
      const W = Math.round(wWorld / PX), k = W / 80, H = Math.round(180 * k), c = cnv(W, H), g = c.getContext("2d");
      shadowPx(g, 42 * k, 175 * k, 20 * k, 5 * k);
      for (let y = Math.round(70 * k); y < 178 * k; y++) for (let x = Math.round(37 * k); x < 43 * k; x++) { const u = (x - 37 * k) / (6 * k); g.fillStyle = u < 0.25 ? "#c9c2b8" : u > 0.8 ? "#a89f96" : "#f4f0e8"; if (h2(x >> 1, y >> 1, 50) < 0.12) g.fillStyle = "#3a3633"; g.fillRect(x, y, 1, 1); }
      const crown = cnv(W, H); canopy(crown.getContext("2d"), W, H, [[40 * k, 52 * k, 26 * k], [30 * k, 74 * k, 18 * k], [52 * k, 72 * k, 18 * k], [40 * k, 30 * k, 18 * k]], { d2: "#4e7058", d1: "#6a8f68", m: "#86a873", l1: "#a3c07f", l2: "#c2d68e", h: "#dcd77c", hh: "#ece38f" }, 21, { blob: 3.4 });
      out = { trunk: c, crown, w: W, h: H };
    } else if (kind === "willow") {
      const W = Math.round(wWorld / PX), k = W / 220, H = Math.round(210 * k), c = cnv(W, H), g = c.getContext("2d");
      shadowPx(g, 112 * k, 204 * k, 70 * k, 10 * k); trunk(g, 110 * k, 110 * k, 108 * k, 206 * k - 1, 14 * k, 20 * k, 16 * k);
      const crown = cnv(W, H), cg = crown.getContext("2d");
      const r = canopy(cg, W, H, [[110 * k, 70 * k, 60 * k], [62 * k, 90 * k, 40 * k], [158 * k, 90 * k, 40 * k], [110 * k, 50 * k, 44 * k]], TG, 31, { blob: 4.6 });
      // hängende Zweige
      for (let x = Math.round(24 * k); x < 196 * k; x += 2) { const len = (20 + h2(x, 1, 33) * 40) * k, y0 = 100 * k + Math.sin(x * 0.2) * 4; for (let y = Math.round(y0); y < y0 + len && y < H - 4; y++) { cg.fillStyle = (y - y0) > len - 3 ? TG.l2 : x % 4 ? TG.m : TG.l1; cg.fillRect(x, y, 1, 1); } }
      out = { trunk: c, crown, w: W, h: H };
    } else if (kind === "bush") {
      const W = Math.round(wWorld / PX), k = W / 100, H = Math.round(70 * k), c = cnv(W, H), g = c.getContext("2d");
      shadowPx(g, 50 * k, 64 * k, 40 * k, 6 * k);
      const crown = cnv(W, H); canopy(crown.getContext("2d"), W, H, [[30, 42, 21], [52, 33, 23], [75, 41, 21], [50, 51, 20], [18, 53, 13], [84, 53, 13]].map(([x, y, r]) => [x * k, y * k, r * k]), TG, 41 + v.length, { blob: 3.6, hl: 0.1 });
      const cg = crown.getContext("2d");
      if (v === "berries") [[26, 36], [36, 48], [48, 26], [58, 40], [70, 30], [76, 50], [44, 56], [86, 48]].forEach(([x, y]) => { const X = Math.round(x * k), Y = Math.round(y * k); cg.fillStyle = "#3f4a8a"; cg.fillRect(X, Y, 3, 3); cg.fillStyle = "#7b86d9"; cg.fillRect(X, Y, 2, 2); cg.fillStyle = "#d6dcff"; cg.fillRect(X, Y, 1, 1); });
      if (v === "flowers") [[28, 30], [54, 22], [76, 36], [40, 50], [66, 52]].forEach(([x, y]) => { const X = Math.round(x * k), Y = Math.round(y * k); cg.fillStyle = "#e0605a"; cg.fillRect(X - 1, Y, 3, 1); cg.fillRect(X, Y - 1, 1, 3); cg.fillStyle = "#f7d46e"; cg.fillRect(X, Y, 1, 1); });
      out = { trunk: c, crown, w: W, h: H };
    }
    tcache.set(key, out); return out;
  }
  // in ein Sprite-Element einsetzen: Stamm und Krone (Krone wiegt sich im Wind)
  function putTree(el, t, wWorld, cls) {
    const hh = (t.h / t.w) * wWorld, box = document.createElement("div"); box.className = "pxs " + (cls || "tree"); box.style.width = wWorld + "px"; box.style.height = hh + "px";
    [t.trunk, t.crown].forEach((src, i) => { const c = src.cloneNode(); c.getContext("2d").drawImage(src, 0, 0); if (i) c.className = "crown"; box.appendChild(c); });
    el.innerHTML = ""; el.appendChild(box); return hh;
  }

  // ---------- Pixelschrift 3×5 für Schilder ----------
  const GLYPH = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100",
    G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
    M: "1000111011101011000110001", N: "110101101101101", O: "010101101101010", P: "110101110100100", Q: "010101101110011", R: "110101110101101",
    S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "1000110001101011010101010", X: "101101010101101",
    Y: "101101010010010", Z: "111001010100111", "!": "010010010000010", "·": "000000010000000", "-": "000000111000000", " ": "000000000000000",
    "Ä": "101010101111101", "Ö": "101010101101010", "Ü": "101000101101111"
  };
  function pixText(g, str, x, y, anchor, col) {
    const lines = String(str).toUpperCase().split(/\s*·\s*|\n/);
    lines.forEach((ln, li) => {
      const gw = (ch) => (GLYPH[ch] || GLYPH[" "]).length / 5, w = [...ln].reduce((a, ch) => a + gw(ch) + 1, -1), x0 = Math.round(anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x), y0 = Math.round(y - 5 * lines.length - (lines.length - 1) + li * 6 + (lines.length - 1) * 3);
      g.fillStyle = col;
      let cx = x0; [...ln].forEach((ch) => { const gl = GLYPH[ch] || GLYPH[" "], n = gl.length / 5; for (let j = 0; j < gl.length; j++) if (gl[j] === "1") g.fillRect(cx + (j % n), y0 + ((j / n) | 0), 1, 1); cx += n + 1; });
    });
  }
  // Texte aus dem SVG lesen (Position über die translate-Angaben der Gruppen)
  function textsOf(svgStr) {
    if (!/<text/.test(svgStr)) return [];
    const doc = new DOMParser().parseFromString(svgStr.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"'), "image/svg+xml");
    return [...doc.querySelectorAll("text")].map((t) => {
      let x = +t.getAttribute("x") || 0, y = +t.getAttribute("y") || 0;
      for (let e = t.parentNode; e && e.getAttribute; e = e.parentNode) { const m = (e.getAttribute("transform") || "").match(/translate\(\s*([-\d.]+)[ ,]+([-\d.]+)/); if (m) { x += +m[1]; y += +m[2]; } }
      return { x, y, str: t.textContent, anchor: t.getAttribute("text-anchor") || "start", col: t.getAttribute("fill") || "#4e3f35" };
    });
  }

  // ---------- Zeichnungen verpixeln ----------
  // SVG ohne Kantenglättung: klein rendern, Kanten hart machen, Farben auf die Farben der Zeichnung einrasten.
  const cache = new Map();
  let ANIMCSS = null;
  function animCSS() {
    if (ANIMCSS != null) return ANIMCSS; let s = "";
    for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } for (const r of rules) { const t = r.cssText; if (r.type === 7 || (r.selectorText && /^\.sp[ .:]/.test(r.selectorText) && /animation|transform-box|transform-origin/.test(t))) s += t + "\n"; } }
    return (ANIMCSS = s);
  }
  function colorsOf(str) { const set = new Set(); (str.match(/#[0-9a-fA-F]{6}\b/g) || []).forEach((c) => set.add(c.toLowerCase())); return [...set].map(hex); }
  function rasterize(svgStr, cw, chh, state, t, extra) {
    // state: "" | "moving" | "win" (nur Fenster) | "nowin"
    let css = "";
    if (state !== null) {
      let a = animCSS();
      a = state === "moving" ? a.replace(/\.sp\.moving /g, "").replace(/\.sp:not\(\.moving\) [^{]+\{[^}]*\}/g, "") : a.replace(/\.sp:not\(\.moving\) /g, "").replace(/\.sp\.moving [^{]+\{[^}]*\}/g, "");
      a = a.replace(/\.sp(\.[a-z-]+)* /g, "").replace(/\.sp\s*>\s*/g, "");
      css = a + `*{animation-play-state:paused!important;animation-delay:${-t}s!important;transition:none!important}`;
    }
    if (state === "win") css += "svg *{visibility:hidden}.win,.win *{visibility:visible!important;opacity:1!important}";
    if (state === "nowin" || state === "" || state === "moving") css += ".win{opacity:0!important}";
    css += (extra || "") + "text{display:none}";
    const s = svgStr.replace(/^<svg/, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${cw}" height="${chh}" preserveAspectRatio="none"`).replace(/>/, `><style>${css}</style>`);
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas"); c.width = cw; c.height = chh; const g = c.getContext("2d");
        g.drawImage(im, 0, 0, cw, chh);
        const pal = colorsOf(svgStr), d = g.getImageData(0, 0, cw, chh), a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i + 3] < 120) { a[i + 3] = 0; continue; }
          const al = a[i + 3] / 255; let r = a[i] / al, gg = a[i + 1] / al, b = a[i + 2] / al; // vormultipliziert zurückrechnen
          let best = 0, bd = 1e9; for (let k = 0; k < pal.length; k++) { const p = pal[k], dd = (p[0] - r) ** 2 * 2 + (p[1] - gg) ** 2 * 4 + (p[2] - b) ** 2 * 3; if (dd < bd) { bd = dd; best = k; } }
          if (pal.length) { a[i] = pal[best][0]; a[i + 1] = pal[best][1]; a[i + 2] = pal[best][2]; }
          a[i + 3] = 255;
        }
        g.putImageData(d, 0, 0);
        const vbw = +((svgStr.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/) || [])[1] || cw), k = cw / vbw;
        if (state !== "win") textsOf(svgStr).forEach((t) => pixText(g, t.str, t.x * k, t.y * k + 1, t.anchor, t.col));
        res(c);
      };
      im.onerror = () => res(null);
      im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
    });
  }
  // Ein Sprite-Element: jedes SVG darin durch ein Pixelbild ersetzen. frames: Anzahl Einzelbilder für Bewegtes
  async function pixelate(el, info) {
    const svgs = [...el.children].filter((c) => c.tagName === "svg").concat([...el.querySelectorAll(":scope > .iplants > svg")]);
    for (const sv of svgs) for (const mv of info.critter ? [false, true] : [false]) {
      info.moving = mv;
      const vb = (sv.getAttribute("viewBox") || "0 0 10 10").split(/[ ,]+/).map(Number);
      let wpx = parseFloat(sv.style.width) || info.w, hpx = parseFloat(sv.style.height) || (wpx * vb[3]) / vb[2];
      const cw = Math.max(1, Math.round(wpx / PX)), chh = Math.max(1, Math.round(hpx / PX));
      const src = sv.outerHTML, anim = /class="[^"]*\b(smoke|flame|fl|laundry|frog|feye|mflag|beeo|bulb|dbob|glint|frond|flowv|fireglow|hopbody|legs|head|ripple2|crown)\b/.test(src);
      const hasWin = /class="[^"]*\bwin\b/.test(src);
      const key = cw + "x" + chh + "|" + (info.moving ? "m" : "") + (info.extraCss || "") + src;
      let entry = cache.get(key);
      if (!entry) {
        const N = anim ? 4 : 1, per = 0.35, st = info.moving ? "moving" : "";
        entry = Promise.all(Array.from({ length: N }, (_, k) => rasterize(src, cw, chh, st, k * per, info.extraCss))).then(async (frames) => ({ frames, win: hasWin ? await rasterize(src, cw, chh, "win", 0) : null }));
        cache.set(key, entry);
      }
      const e = await entry; if (!sv.isConnected) continue; if (!e.frames[0]) { sv.style.visibility = "visible"; continue; }
      const box = document.createElement("div"); box.className = "pxs" + (e.frames.length > 1 ? " pxa" : "") + (info.critter ? (mv ? " mov" : " still") : "") + (sv.parentNode === el ? " " + (sv.getAttribute("class") || "") : ""); box.style.cssText = sv.getAttribute("style") || ""; box.style.width = wpx + "px"; box.style.height = hpx + "px";
      e.frames.forEach((f, k) => { const c = f.cloneNode(); c.getContext("2d").drawImage(f, 0, 0); if (k) c.style.visibility = "hidden"; box.appendChild(c); });
      if (e.win) { const c = e.win.cloneNode(); c.getContext("2d").drawImage(e.win, 0, 0); c.className = "pxwin"; box.appendChild(c); }
      if (info.critter && !mv) sv.before(box); else sv.replaceWith(box);
    }
  }
  // Bewegtes im Takt umschalten (wie echte Pixelspiele: wenige Bilder pro Sekunde)
  let tickF = 0;
  setInterval(() => {
    tickF++;
    document.querySelectorAll(".pxa").forEach((b) => { if (b.offsetParent === null) return; const cs = b.children, n = [...cs].filter((c) => !c.classList.contains("pxwin")).length, k = tickF % n; for (let i = 0; i < n; i++) { const v = i === k ? "visible" : "hidden"; if (cs[i].style.visibility !== v) cs[i].style.visibility = v; } });
  }, 220);

  window.PIX = { PX, PAL, ground, pixelate, rasterize, tree, putTree };
})();
