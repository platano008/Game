// Boden der 2D-Welt als Pixelgrafik (von oben): Wasser, Gras mit Büscheln und Blümchen, Wege aus Sand mit Grasrand,
// Steinplatten vor dem Haus, Lichtung im Wald. Ein Kunstpixel = PIX.PX Weltpixel. Alles fest (gleicher Zufall bei jedem Laden).
(function () {
  const PX = 2;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const PAL = {
    water: "#7fc2c6", waterL: "#9ed5d3", waterLL: "#c6ebe4", waterD: "#6eb1b8", waterS: "#64a3ad", glint: "#dcf3ec",
    grass: "#b6cc92", grassL: "#c4d7a2", grassD: "#a7c086", edge: "#93b07e", edgeD: "#7d9d70", tuft: "#86a77a", tuftD: "#6c9168",
    bank: "#c99a6e", bankD: "#a87a58", bankDD: "#7d5a48",
    sand: "#fec691", sandD: "#efb07c", sandDD: "#dc9a6c", sandL: "#ffd8ae",
    stone: "#d9d2c4", stoneL: "#ebe5d8", stoneD: "#b9b0a2", stoneDD: "#968c80",
    clear: "#e5c08c", clearD: "#d2a674", clearL: "#efd2a4"
  };
  const P = {}; for (const k in PAL) P[k] = hex(PAL[k]);
  const FL = ["#fdf7ee", "#f4b3c0", "#f7d46e", "#9fb3ef", "#f08f7a", "#c7a2e8"].map(hex), YEL = hex("#f7d46e");
  const h2 = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, sc, s) => { const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sm = (t) => t * t * (3 - 2 * t), a = h2(ix, iy, s), b = h2(ix + 1, iy, s), c = h2(ix, iy + 1, s), d = h2(ix + 1, iy + 1, s); return a + (b - a) * sm(tx) + (c - a) * sm(ty) + (a - b - c + d) * sm(tx) * sm(ty); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16), dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  function mask(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); g.fillStyle = g.strokeStyle = "#000"; draw(g); const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return m; }
  function dist(m, w, h, lim) { const D = new Uint8Array(w * h).fill(255); let q = []; for (let i = 0; i < m.length; i++) if (m[i]) { D[i] = 0; q.push(i); } for (let d = 1; d <= lim && q.length; d++) { const nq = []; for (const i of q) { const x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < D.length && D[j] === 255) { D[j] = d; nq.push(j); } } q = nq; } return D; }
  const pathOf = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };

  // spec: { W, H, islands:[{poly, kind}], paths:[pts], pathW, clear:{x,y,rx,ry}, drifts:[[cx,cy,rx,ry,colIndex]], patios:[[x,y,w,h]] }
  function ground(spec) {
    const w = Math.round(spec.W / PX), h = Math.round(spec.H / PX);
    const land = mask(w, h, (g) => spec.islands.forEach((o) => { pathOf(g, o.poly); g.closePath(); g.fill(); }));
    const sandM = mask(w, h, (g) => spec.islands.filter((o) => o.kind === "sand").forEach((o) => { pathOf(g, o.poly); g.closePath(); g.fill(); }));
    const forest = mask(w, h, (g) => spec.islands.filter((o) => o.kind === "wald").forEach((o) => { pathOf(g, o.poly); g.closePath(); g.fill(); }));
    const strokeAll = (wd) => mask(w, h, (g) => { g.lineCap = g.lineJoin = "round"; g.lineWidth = wd; spec.paths.forEach((p) => { pathOf(g, p); g.stroke(); }); });
    const pathM = strokeAll(spec.pathW), pathB = strokeAll(spec.pathW + 16);
    const clr = mask(w, h, (g) => { const c = spec.clear; g.beginPath(); g.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2); g.fill(); });
    const patio = mask(w, h, (g) => (spec.patios || []).forEach(([x, y, pw, ph]) => g.fillRect(x, y, pw, ph)));
    const drift = spec.drifts.map((d) => mask(w, h, (g) => { g.beginPath(); g.ellipse(d[0], d[1], d[2] * 1.25, d[3] * 1.25, 0, 0, Math.PI * 2); g.fill(); }));
    const toWater = dist(land.map((v) => 1 - v), w, h, 3), toLand = dist(land, w, h, 8);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"), img = g.createImageData(w, h), D = img.data;
    const put = (i, c) => { D[i * 4] = c[0]; D[i * 4 + 1] = c[1]; D[i * 4 + 2] = c[2]; D[i * 4 + 3] = 255; };
    const BANK = 4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!land[i]) {
        let k = 0; for (let j = 1; j <= BANK + 3; j++) if (y - j >= 0 && land[i - j * w]) { k = j; break; }
        if (k === 1 && h2(x, 3, 1) < 0.55) { put(i, P.edgeD); continue; }
        if (k && k <= BANK) { put(i, k === BANK ? P.bankDD : (x + k) % 6 === 0 ? P.bankD : P.bank); continue; }
        if (k > BANK) { put(i, P.waterS); continue; }
        const d = toLand[i]; let c = P.water;
        if (d <= 2) c = P.waterL; else if (d === 3 && h2(x, y, 4) < 0.45) c = P.waterLL; else if (d === 4 && h2(x, y, 4) < 0.25) c = P.waterL;
        else if (d > 7 && vn(x, y, 46, 11) > 0.7 && dith(x, y) < 0.5) c = P.waterD;
        const gy = y % 11, gx = (x + ((y / 11) | 0) * 17) % 29; if (d > 5 && gy === 0 && gx < 5 && h2((x / 29) | 0, (y / 11) | 0, 6) < 0.35) c = P.glint;
        put(i, c); continue;
      }
      let c = sandM[i] ? P.sand : P.grass;
      if (!sandM[i]) {
        const n = vn(x, y, 30, 2) + (forest[i] ? 0.16 : 0);
        if (n > 0.66 + (dith(x, y) - 0.5) * 0.14) c = P.grassD; else if (n < 0.3 + (dith(x, y) - 0.5) * 0.14) c = P.grassL;
        if (toWater[i] <= 1) c = P.edge; else if (toWater[i] === 2 && h2(x, y, 5) < 0.4) c = P.edge;
      } else if (h2(x, y, 8) < 0.05) c = P.sandD;
      if (clr[i]) { const r = h2(x, y, 12); c = r < 0.07 ? P.clearD : r < 0.1 ? P.clearL : P.clear; if (!clr[i - 1] || !clr[i + 1] || !clr[i - w] || !clr[i + w]) c = dith(x, y) < 0.5 ? P.clear : P.grassD; }
      if (pathB[i] && !pathM[i] && !sandM[i]) c = dith(x, y) < 0.3 ? P.grassD : c;
      if (pathM[i]) { const r = h2(x, y, 13); c = r < 0.05 ? P.sandD : r < 0.07 ? P.sandL : P.sand; if (!pathM[i - 1] || !pathM[i + 1] || !pathM[i - w]) c = P.sandL; if (!pathM[i + w]) c = P.sandD; }
      if (patio[i]) { const tx = x % 10, ty = (y + (((x / 10) | 0) % 2) * 4) % 8; c = tx === 0 || ty === 0 ? P.stoneDD : tx === 1 || ty === 1 ? P.stoneL : h2(x >> 2, y >> 2, 9) < 0.2 ? P.stoneD : P.stone; }
      put(i, c);
    }
    const free = (i) => land[i] && !pathM[i] && !clr[i] && !patio[i] && !sandM[i];
    const stamp = (x, y, rows, cols, onPath) => rows.forEach((r, yy) => [...r].forEach((ch, xx) => { const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= w || Y >= h || ch === ".") return; const i = Y * w + X; if (!land[i] || (!onPath && !free(i))) return; put(i, cols[ch]); }));
    const TUFT = [["a...a", "a.a.a", ".bab."], [".a.a.", "a.b.a", ".bbb."], ["a.a", ".b."], ["..a..", "a.a.a", ".bab."]];
    for (let y = 2; y < h - 4; y += 3) for (let x = 2; x < w - 6; x += 3) {
      const r = h2(x, y, 21), i = y * w + x; if (!free(i)) continue;
      if (r < 0.03) stamp(x, y, TUFT[((r * 1000) | 0) % 4], { a: forest[i] ? P.tuftD : P.tuft, b: P.tuftD });
      else if (r < 0.036) stamp(x, y, [".c.", "cyc", ".c."], { c: FL[(h2(x, y, 22) * FL.length) | 0], y: YEL });
      else if (r < 0.042) stamp(x, y, ["c"], { c: FL[(h2(x, y, 23) * 3) | 0] });
      else if (r < 0.045) stamp(x, y, ["ab", "bb"], { a: P.stoneL, b: P.stoneD });
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!pathM[i] || (pathM[i - 1] && pathM[i + 1] && pathM[i - w] && pathM[i + w]) || patio[i]) continue; if (h2(x, y, 31) < 0.12) stamp(x - 1, y - 1, ["aa.", "a..", "aa."].map((r) => (pathM[i - 1] ? r.split("").reverse().join("") : r)), { a: P.tuft }, true); }
    spec.drifts.forEach((d, n) => { const m = drift[n], col = FL[d[4]]; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = y * w + x; if (!m[i] || !free(i)) continue; const r = h2(x, y, 30 + n); if (r < 0.1) stamp(x, y, [".c.", "cyc", ".c."], { c: r < 0.08 ? col : FL[(r * 60) % FL.length | 0], y: YEL }); else if (r < 0.15) stamp(x, y, ["c"], { c: col }); } });
    g.putImageData(img, 0, 0);
    cv.className = "ground pxg"; cv.style.cssText = `position:absolute;left:0;top:0;width:${spec.W}px;height:${spec.H}px`;
    return cv;
  }
  window.PIX = { PX, PAL, ground };
})();
