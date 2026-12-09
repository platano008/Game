// Pixel-Figuren: Mira (rote Bob-Frisur, weites weißes Hängerkleid mit Glockenärmeln, Kopfhörer um den Hals)
// und Lotte (hellblonde Zöpfe mit rosa Schleifen, weiße Bluse, rote Schleife, Jeans-Latzkleid, dunkler Faltenrock).
// Eigene Pixelgrafik, Bild für Bild aus Teilen gebaut. Leinwand 80×68, Figur 40×57 in der Mitte, Füße auf der untersten Zeile.
// Hängt sich an die Begleiter-Schnittstelle aus pets.js (petEl, petPlay, petSVG).
(function () {
  const CW = 80, CH = 68, OX = 20, OY = 10, FPS = 8;
  const C = {
    mira: {
      name: "Mira", eyesDefault: "closed",
      h: ["#3c1716", "#6e1f1f", "#97292b", "#b8383a", "#d4514d", "#ec7c6c"],
      skin: ["#fff0de", "#fde1c6", "#f4c4a0", "#de9c7c", "#b8735a"], blush: "#f3a09a", eye: "#4a2220", mouth: "#c4625a",
      cloth: ["#fffcf6", "#f4ece2", "#ddd0c3", "#bba899", "#8e7a6e"], emblem: ["#f6c69c", "#e9a06e"],
      sock: ["#26222b", "#3d3744"], shoe: ["#f6aaa0", "#e7887e", "#b65f58"],
      phones: ["#5e1f22", "#8e3431", "#bd5245"], cable: "#a8dcef", dress: true
    },
    lotte: {
      name: "Lotte", eyesDefault: "open", twin: true,
      h: ["#9a6236", "#c98a52", "#e9b277", "#f7d29b", "#fde6bd", "#fff6e2"],
      skin: ["#fff0de", "#fde1c6", "#f4c4a0", "#de9c7c", "#b8735a"], blush: "#f3a09a", eye: "#2c3450", iris: ["#2c3450", "#41558a", "#7c9ad0"], mouth: "#c4625a",
      cloth: ["#fffcf6", "#f4ece2", "#ddd0c3", "#bba899", "#8e7a6e"], bow: ["#e46168", "#c03c48", "#86283a"],
      pin: ["#9cbbe4", "#7299cf", "#557cb3", "#3d5d8e"], skirt: ["#5a5e7c", "#454964", "#33364c", "#22243a"],
      sock: ["#2e2c36", "#47434f"], shoe: ["#e46a5c", "#c3453d", "#86292b"], tie: ["#ffc0cf", "#f08aa0", "#c25a74"]
    }
  };
  function Buf() { this.c = new Array(CW * CH).fill(null); this.tag = new Array(CW * CH).fill(0); }
  Buf.prototype.set = function (x, y, col, tag) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= CW || y >= CH || !col) return; this.c[y * CW + x] = col; this.tag[y * CW + x] = tag || 0; };
  Buf.prototype.get = function (x, y) { return x < 0 || y < 0 || x >= CW || y >= CH ? null : this.c[y * CW + x]; };
  Buf.prototype.rect = function (x, y, w, h, col, tag) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col, tag); };
  Buf.prototype.ell = function (cx, cy, rx, ry, colFn, tag) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy; if (d <= 1) { const col = typeof colFn === "function" ? colFn(x, y, dx, dy, d) : colFn; if (col) this.set(x, y, col, tag); } } };
  Buf.prototype.poly = function (pts, colFn, tag) {
    const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
      xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) { const col = typeof colFn === "function" ? colFn(x, y) : colFn; if (col) this.set(x, y, col, tag); } }
  };
  Buf.prototype.line = function (x0, y0, x1, y1, col) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) this.set(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, col); };
  Buf.prototype.stamp = function (x, y, rows, cols) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== "." && cols[ch]) this.set(x + i, y + j, cols[ch]); })); };
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const dark = (h, k) => { const [r, g, b] = hx(h); return toHex(r * k + 36 * (1 - k) * 0.5, g * k + 20 * (1 - k) * 0.5, b * k + 30 * (1 - k) * 0.5); };
  Buf.prototype.outline = function (map) {
    const add = [];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      if (this.get(x, y)) continue; let best = null, bl = 999, bt = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.get(x + dx, y + dy); if (n) { const [r, g, b] = hx(n), l = r + g + b; if (l < bl) { bl = l; best = n; bt = this.tag[(y + dy) * CW + x + dx]; } } }
      if (best) add.push([x, y, map && map[bt] ? map[bt] : dark(best, 0.32)]);
    }
    add.forEach(([x, y, c]) => this.set(x, y, c, 9));
  };
  Buf.prototype.toCanvas = function () {
    const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const g = cv.getContext("2d"), im = g.createImageData(CW, CH);
    this.c.forEach((col, i) => { if (!col) return; const [r, gg, b] = hx(col); im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; });
    g.putImageData(im, 0, 0); return cv;
  };
  const T = { hair: 1, skin: 2, cloth: 3, dark: 4, shoe: 5 };

  function figure(B, c, v, p) {
    const dX = p.dx || 0, dY = (p.dy || 0) + (p.sit ? 7 : 0), X = (x) => OX + x + dX, Y = (y) => OY + y + dY;
    const hX = (x) => X(x) + (p.hdx || 0), hY = (y) => Y(y) + (p.hdy || 0);
    const side = v === "side", back = v === "back", sit = !!p.sit, H = c.h, S = c.skin, K = c.cloth;
    const sitY = 0;
    if (c.twin) {
      const sw = p.tail || 0;
      const tail = (bx, by, s) => {
        const pts = [[bx, by], [bx + s * 6 + sw * s, by + 4], [bx + s * 10 + sw * s, by + 10], [bx + s * 9 + sw * s, by + 15], [bx + s * 12 + sw * s, by + 20], [bx + s * 8 + sw * s, by + 22], [bx + s * 9 + sw * s * 1.4, by + 27], [bx + s * 4 + sw * s, by + 24], [bx + s * 2, by + 28], [bx - s * 1, by + 19], [bx - s * 2, by + 10]];
        B.poly(pts, (x, y) => { const u = s > 0 ? x - bx : bx - x, k = (y - by) / 28; return u > 7 - k * 2 ? H[2] : (x + y) % 7 === 0 ? H[2] : u < 2 ? H[4] : H[3]; }, T.hair);
        for (let k = 0; k < 4; k++) B.line(bx + s * (2 + k * 2), by + 4 + k * 4, bx + s * (4 + k * 2), by + 14 + k * 3, H[2]);
      };
      if (side) tail(X(9), hY(6), -1);
      else { tail(back ? X(8) : X(7), hY(6), -1); tail(back ? X(32) : X(33), hY(6), 1); }
    }
    if (!c.twin) { if (side) { B.ell(hX(18), hY(15), 14, 13.5, H[2], T.hair); B.ell(hX(12), hY(22), 8, 8, H[2], T.hair); } else { B.ell(hX(20), hY(15), 15.5, 14, H[2], T.hair); B.ell(hX(20), hY(22), 15.5, 8, H[2], T.hair); } }
    else B.ell(hX(side ? 18 : 20), hY(14), 13.5, 13, H[2], T.hair);
    const leg = (lx, q, w, shade) => {
      q = q || {}; const x = lx + (q.dx || 0), lift = q.dy || 0, top = 41, bot = 53 - lift;
      if (sit) {
        if (side) { B.rect(X(x), Y(40), 11, 4, S[shade ? 2 : 1], T.skin); B.rect(X(x + 9), Y(40), 4, 6, c.dress ? S[shade ? 2 : 1] : c.sock[0], c.dress ? T.skin : T.dark); B.rect(X(x + 9), Y(44), 4, 2, c.sock[0], T.dark); B.rect(X(x + 8), Y(46), 6, 3, c.shoe[1], T.shoe); B.rect(X(x + 8), Y(46), 6, 1, c.shoe[0], T.shoe); return; }
        B.rect(X(x), Y(42), w, 2, c.dress ? S[2] : c.sock[0], c.dress ? T.skin : T.dark); B.rect(X(x - (lx < 19 ? 1 : 0)), Y(44), w + 1, 3, c.shoe[1], T.shoe); B.rect(X(x - (lx < 19 ? 1 : 0)), Y(44), w + 1, 1, c.shoe[0], T.shoe); B.rect(X(x - (lx < 19 ? 1 : 0)), Y(46), w + 1, 1, c.shoe[2], T.shoe); return;
      }
      if (c.dress) {
        for (let y = top; y < bot - 2; y++) for (let i = 0; i < w; i++) B.set(X(x + i), Y(y), i === 0 ? S[2] : i === w - 1 ? S[3] : (y === top + 3 && i === 1) ? S[2] : S[1], T.skin);
        B.rect(X(x), Y(bot - 2), w, 2, c.sock[0], T.dark); B.set(X(x + 1), Y(bot - 2), c.sock[1], T.dark);
      } else {
        for (let y = top; y < top + 2; y++) for (let i = 0; i < w; i++) B.set(X(x + i), Y(y), i === w - 1 ? S[3] : S[1], T.skin);
        for (let y = top + 2; y < bot; y++) for (let i = 0; i < w; i++) B.set(X(x + i), Y(y), i === 1 ? c.sock[1] : c.sock[0], T.dark);
      }
      const outer = lx < 19 ? -1 : 0, sx = side ? X(x) : X(x + outer), sw = side ? w + 3 : w + 1;
      B.rect(sx, Y(bot), sw, 4, c.shoe[1], T.shoe); B.rect(sx, Y(bot), sw - 1, 1, c.shoe[0], T.shoe); B.rect(sx + 1, Y(bot + 1), 1, 1, c.shoe[0], T.shoe); B.rect(sx, Y(bot + 3), sw, 1, c.shoe[2], T.shoe);
      if (!c.dress && !side) B.rect(sx, Y(bot + 1), sw, 1, c.shoe[2], T.shoe);
    };
    if (side) { leg(16, p.legL, 4, true); leg(18, p.legR, 4); }
    else { leg(14, p.legL, 5); leg(21, p.legR, 5); }
    const sleeve = (sx, sy, h, front, flip) => {
      const ax = X(sx), ay = Y(sy + sitY), hx2 = X(h[0]), hy2 = Y(h[1] + sitY), dx = hx2 - ax, dy = hy2 - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const w0 = 2.6, w1 = c.dress ? 5.6 : 4.4; // Glockenärmel werden weit
      const pts = [[ax + nx * w0, ay + ny * w0], [hx2 + nx * w1, hy2 + ny * w1], [hx2 - nx * w1, hy2 - ny * w1], [ax - nx * w0, ay - ny * w0]];
      const M = new Set(); B.poly(pts, (x, y) => { M.add(x + "," + y); return null; });
      for (const k of M) { const [x, y] = k.split(",").map(Number), t = ((x - ax) * dx + (y - ay) * dy) / (L * L), sd = ((x - ax) * nx + (y - ay) * ny) * (flip ? -1 : 1);
        const edge = !M.has(x - 1 + "," + y) || !M.has(x + 1 + "," + y) || !M.has(x + "," + (y + 1)) || !M.has(x + "," + (y - 1));
        let col = edge ? K[3] : t > 0.82 ? K[2] : sd > 1.6 ? K[2] : sd < -1.6 ? K[0] : front ? K[1] : K[2];
        if (!edge && t > 0.9) col = K[3];
        B.set(x, y, col, T.cloth); }
      const ex = hx2 + dx / L * 2, ey2 = hy2 + dy / L * 2;
      B.ell(ex, ey2, 2.2, 2.2, (x, y, ddx, ddy) => (ddy > 0.3 || ddx > 0.4 ? S[2] : S[1]), T.skin);
    };
    const by = sitY;
    if (side) sleeve(17, 32, p.handB || [16, 41], false, false);
    if (c.dress) {
      const top = 30, bot = sit ? 41 : 42;
      for (let y = top; y <= bot; y++) { const k = (y - top) / (bot - top), hw = (side ? 5.2 : 7) + k * (side ? 4 : 6.5), cx = side ? 19 : 20;
        for (let x = Math.floor(cx - hw); x < cx + hw; x++) { const u = (x - (cx - hw)) / (2 * hw); let col = u > 0.78 ? K[2] : u < 0.14 ? K[2] : K[1]; if (!side && (x === 17 || x === 23) && y > 36 && (y + x) % 5 !== 0) col = K[2]; if (y === bot) col = K[3]; if (u > 0.9) col = K[3]; B.set(X(x), Y(y + by), col, T.cloth); } }
      if (!back) { const ex = side ? 21 : 18; B.stamp(X(ex), Y(33 + by), side ? [".a", "aba", ".a"] : ["..a..", ".aba.", "abbba", ".aba.", "a...a"], { a: c.emblem[1], b: c.emblem[0] }); }
    } else {
      for (let y = 29; y <= 35; y++) { const hw = side ? 5 : 7, cx = side ? 19 : 20; for (let x = Math.floor(cx - hw); x < cx + hw; x++) B.set(X(x), Y(y + by), x > cx + hw - 2 ? K[2] : K[1], T.cloth); }
      const rt = 36, rb = sit ? 41 : 42;
      for (let y = rt; y <= rb; y++) { const k = (y - rt) / (rb - rt), hw = (side ? 5.5 : 7.5) + k * (side ? 3 : 5), cx = side ? 19 : 20; for (let x = Math.floor(cx - hw); x < cx + hw; x++) { const pl = Math.floor((x - (cx - hw)) / 2.6) % 2; let col = pl ? c.skirt[1] : c.skirt[2]; if (y === rt) col = c.skirt[2]; if (y === rb) col = c.skirt[3]; if (y === rb - 1 && pl) col = c.skirt[0]; B.set(X(x), Y(y + by), col, T.dark); } }
      if (!back) {
        for (let y = 32; y <= 37; y++) { const hw = y < 35 ? (side ? 3 : 4.5) : side ? 5 : 7, cx = 20; for (let x = Math.floor(cx - hw); x < cx + hw; x++) { let col = x > cx + hw - 2 ? c.pin[2] : c.pin[1]; if (y === 32) col = c.pin[2]; B.set(X(x), Y(y + by), col, T.cloth); } }
        if (!side) { B.line(X(15), Y(30 + by), X(16), Y(33 + by), c.pin[2]); B.line(X(25), Y(30 + by), X(24), Y(33 + by), c.pin[2]); B.set(X(16), Y(33 + by), "#f2d77a"); B.set(X(24), Y(33 + by), "#f2d77a"); B.rect(X(18), Y(34 + by), 5, 3, c.pin[0], T.cloth); B.rect(X(18), Y(34 + by), 5, 1, c.pin[2], T.cloth); }
        const bw = c.bow; if (side) B.stamp(X(22), Y(29 + by), ["ab", "bc"], { a: bw[0], b: bw[1], c: bw[2] }); else B.stamp(X(17), Y(29 + by), ["ab.ba", "bbcbb", ".b.b."], { a: bw[0], b: bw[1], c: bw[2] });
      } else { B.line(X(16), Y(30 + by), X(18), Y(37 + by), c.pin[2]); B.line(X(24), Y(30 + by), X(22), Y(37 + by), c.pin[2]); B.rect(X(15), Y(37 + by), 11, 2, c.pin[2], T.cloth); }
    }
    if (!side) { sleeve(14, 31, p.handL || [7, 39], true, true); sleeve(26, 31, p.handR || [33, 39], true, false); }
    if (!back) {
      const fx = side ? 22 : 20;
      B.ell(hX(fx), hY(19.5), side ? 8.5 : 10.4, 9.2, (x, y, dx, dy) => (dy < -0.4 ? S[2] : dx > 0.65 ? S[2] : S[1]), T.skin);
      B.rect(hX(side ? 19 : 18), hY(27), 4, 3, S[2], T.skin);
      face(B, c, side, p, hX, hY);
    }
    hairFront(B, c, side, back, hX, hY);
    if (c.dress) { // Kopfhörer um den Hals, vor den Haarspitzen
      if (!back) { const P2 = c.phones; if (side) { B.rect(X(19), Y(29 + by), 4, 4, P2[1], T.dark); B.rect(X(20), Y(30 + by), 2, 2, P2[2], T.dark); } else { B.rect(X(12), Y(28 + by), 4, 5, P2[1], T.dark); B.rect(X(13), Y(29 + by), 2, 2, P2[2], T.dark); B.rect(X(24), Y(28 + by), 4, 5, P2[1], T.dark); B.rect(X(25), Y(29 + by), 2, 2, P2[2], T.dark); B.line(X(16), Y(31 + by), X(24), Y(31 + by), P2[0]); B.line(X(27), Y(33 + by), X(27), Y(37 + by), c.cable); } }
      else if (back) B.line(X(13), Y(29 + by), X(27), Y(29 + by), c.phones[1]);
    }
  }
  function hairFront(B, c, side, back, hX, hY) {
    const H = c.h;
    const shade = (x, y, dx, dy, d) => {
      const band = dy + 0.18 * dx * dx; // Glanzband folgt der Rundung
      if (d > 0.82 && (dy > -0.2 || Math.abs(dx) > 0.7)) return H[2];
      if (band > -0.5 && band < -0.3) return (x * 3 + y) % 7 === 0 ? H[5] : H[4];
      if (dy < -0.72) return H[4];
      return Math.abs(dx) > 0.62 ? H[2] : H[3];
    };
    if (back) {
      B.ell(hX(20), hY(14), c.twin ? 13.5 : 15.5, 13.5, (x, y, dx, dy, d) => shade(x, y, dx, dy, d), T.hair);
      if (!c.twin) { B.ell(hX(20), hY(21), 15.5, 9, (x, y, dx, dy, d) => (dy > 0.55 ? H[1] : Math.abs(dx) > 0.7 ? H[2] : H[3]), T.hair); for (const x of [10, 15, 20, 25, 30]) B.line(hX(x), hY(20), hX(x + (x < 20 ? -1 : x > 20 ? 1 : 0)), hY(28), H[2]); }
      else { B.line(hX(20), hY(3), hX(20), hY(12), H[2]); B.rect(hX(7), hY(6), 3, 3, c.tie[1]); B.rect(hX(31), hY(6), 3, 3, c.tie[1]); }
      return;
    }
    // Haar als ein runder Helm, das Gesicht schaut durch ein Fenster unter dem Pony heraus
    const cx = side ? 18 : 20, rx = c.twin ? 14.2 : 16, ry = c.twin ? 13.5 : 15.2, cy = c.twin ? 14 : 15.5, bottom = c.twin ? 24 : 29;
    const fringe = (lx) => (c.twin ? 13 + Math.max(0, (lx - 14) * 0.35) : 14.5) + [0, 1, 0, 2, 1, 0, 1, 2, 1, 0][((lx % 10) + 10) % 10] * 0.6;
    const win = (lx, ly) => { if (ly <= fringe(lx)) return false; if (side) return lx > 18.5 - Math.max(0, ly - 22) * 0.4; const half = (c.twin ? 11.5 : 10.5) - Math.max(0, ly - 23) * 0.5; return Math.abs(lx - 20) < half; };
    B.ell(hX(cx), hY(cy), rx, ry, (x, y, dx, dy, d) => {
      const lx = x - hX(0), ly = y - hY(0);
      if (ly > bottom || win(lx, ly)) return null;
      if (!c.twin && ly >= bottom - 1) return H[1]; // Spitzen unten dunkel
      return shade(x, y, dx, dy, d);
    }, T.hair);
    if (!c.twin) {
      if (!side) { B.set(hX(9), hY(29), H[2], T.hair); B.set(hX(31), hY(29), H[2], T.hair); }
      for (const sx of side ? [20, 24, 28] : [10, 15, 21, 26, 30]) B.line(hX(sx), hY(10), hX(sx - (side ? 0 : 1)), hY(15), H[2]);
      for (const sx of side ? [8, 12] : [7, 33]) B.line(hX(sx), hY(18), hX(sx + (sx < 20 ? 1 : -1)), hY(27), H[2]);
    } else {
      for (const sx of side ? [21, 26] : [11, 17, 24, 29]) B.line(hX(sx), hY(8), hX(sx + 2), hY(14), H[2]);
      const tie = (x, y) => B.stamp(x, y, [".ab.", "abbc", ".bc."], { a: c.tie[0], b: c.tie[1], c: c.tie[2] });
      if (!side) { tie(hX(5), hY(5)); tie(hX(31), hY(5)); } else tie(hX(7), hY(5));
    }
  }
  function face(B, c, side, p, hX, hY) {
    const eyes = p.eyes || c.eyesDefault, lk = p.look || 0, ey = 20, E = c.eye;
    const one = (x, mirror) => {
      x += lk;
      if (eyes === "open" || eyes === "wide") {
        const I = c.iris || [E, E, "#6a4a48"];
        B.rect(hX(x - 1), hY(ey - 2), 5, 1, E);
        B.rect(hX(x), hY(ey - 1), 3, eyes === "wide" ? 5 : 4, I[1]); B.rect(hX(x), hY(ey - 1), 3, 1, I[0]);
        B.set(hX(x + 1), hY(ey + 2), I[2]); B.set(hX(x + 2), hY(ey + 1), I[2]);
        B.set(hX(mirror ? x + 2 : x), hY(ey), "#ffffff"); B.set(hX(mirror ? x - 1 : x + 3), hY(ey - 2), E);
      } else if (eyes === "happy") { B.set(hX(x), hY(ey + 1), E); B.set(hX(x + 1), hY(ey), E); B.set(hX(x + 2), hY(ey), E); B.set(hX(x + 3), hY(ey + 1), E); }
      else if (eyes === "x") { B.set(hX(x), hY(ey - 1), E); B.set(hX(x + 1), hY(ey), E); B.set(hX(x + 2), hY(ey), E); B.set(hX(x + 3), hY(ey - 1), E); B.set(hX(x), hY(ey + 1), E); B.set(hX(x + 3), hY(ey + 1), E); }
      else { B.set(hX(x - 1), hY(ey), E); B.set(hX(x), hY(ey + 1), E); B.set(hX(x + 1), hY(ey + 1), E); B.set(hX(x + 2), hY(ey + 1), E); B.set(hX(x + 3), hY(ey), E); B.set(hX(mirror ? x - 1 : x + 3), hY(ey - 1), E); }
    };
    if (side) { one(25, false); B.rect(hX(25), hY(23), 3, 2, c.blush); B.set(hX(26), hY(23), "#f8c0b8"); }
    else { one(13, true); one(24, false); B.rect(hX(12), hY(23), 3, 2, c.blush); B.rect(hX(26), hY(23), 3, 2, c.blush); B.set(hX(13), hY(23), "#f8c0b8"); B.set(hX(27), hY(23), "#f8c0b8"); }
    const mx = side ? 28 : 20, my = 25, m = p.mouth || "smile", M = c.mouth;
    if (m === "smile") { B.set(hX(mx - (side ? 0 : 1)), hY(my), M); if (!side) B.set(hX(mx), hY(my), M); }
    else if (m === "open") { B.rect(hX(mx - (side ? 0 : 1)), hY(my), side ? 2 : 3, 2, "#a8443f"); B.set(hX(mx), hY(my + 1), "#ef8f8a"); }
    else if (m === "o") B.rect(hX(mx), hY(my), 1, 2, "#8a3b3a");
    else if (m === "sad") { B.set(hX(mx - 1), hY(my + 1), M); B.set(hX(mx), hY(my), M); B.set(hX(mx + 1), hY(my + 1), M); }
    else if (m === "chew") { B.set(hX(mx - 1), hY(my), M); B.set(hX(mx + 1), hY(my), M); B.set(hX(mx), hY(my + 1), M); }
  }
  const FX = {
    heart: (B, x, y) => B.stamp(x, y, [".o.o.", "oaoao", "oabbo", ".obo.", "..o.."], { o: "#8e3550", a: "#ffd0dc", b: "#f27f98" }),
    z: (B, x, y, s) => B.stamp(x, y, s ? ["oooo", "..o.", ".o..", "oooo"] : ["ooo", ".o.", "ooo"], { o: "#5a5a8a" }),
    note: (B, x, y) => B.stamp(x, y, [".ooo", ".o.o", ".o.o", "oo.o", "oooo", "oo.."], { o: "#4e3f35" }),
    q: (B, x, y) => B.stamp(x, y, [".ooooo.", "obbbbbo", "obaaabo", "obbbabo", "obbabbo", "obbbbbo", "obbabbo", ".ooooo."], { a: "#4e3f35", b: "#fdf8f1", o: "#8a7a70" }),
    tear: (B, x, y) => B.stamp(x, y, ["a", "b"], { a: "#9fd0f0", b: "#6fa8d8" }),
    spark: (B, x, y) => B.stamp(x, y, [".a.", "aba", ".a."], { a: "#f7c84e", b: "#fff6c8" }),
    drop: (B, x, y) => B.stamp(x, y, [".a.", "aba", ".a."], { a: "#9fd0f0", b: "#e8f6ff" })
  };
  function pose(id, a, t, blink) {
    const p = { eyes: blink ? "closed" : null, fx: [] };
    const f = Math.floor(t * FPS), cyc = (n) => f % n;
    const breathe = () => { const k = cyc(16); p.dy = k >= 8 && k < 14 ? 1 : 0; p.tail = k >= 6 && k < 12 ? 1 : 0; };
    if (a === "idle" || a === "side") {
      breathe();
      const u = t % 7;
      if (t > 3 && u > 4.6 && u < 6.4) {
        if (id === "mira") { p.eyes = "closed"; p.mouth = "o"; p.hdx = cyc(8) < 4 ? -1 : 0; if (u > 5) p.fx.push(["note", 58, 6 - Math.floor((u - 5) * 6)]); }
        else { p.tail = cyc(4) < 2 ? -2 : 2; p.hdx = cyc(8) < 4 ? -1 : 1; p.eyes = "happy"; p.mouth = "open"; }
      }
      if (a === "side") { p.handF = [21, 42]; p.handB = [17, 41]; }
    } else if (a === "walk") {
      const k = cyc(4), s = [1, 0, -1, 0][k];
      p.legL = { dx: -2 * s, dy: s > 0 ? 1 : 0 }; p.legR = { dx: 2 * s, dy: s < 0 ? 1 : 0 };
      p.dy = k % 2 ? -1 : 0; p.handF = [20 - 3 * s, 41]; p.handB = [18 + 3 * s, 41]; p.tail = -s;
    } else if (a === "walkdown" || a === "walkup") {
      const k = cyc(4), s = [1, 0, -1, 0][k];
      p.legL = { dy: s > 0 ? 2 : 0 }; p.legR = { dy: s < 0 ? 2 : 0 }; p.dy = k % 2 ? -1 : 0;
      p.handL = [10, 41 - (s < 0 ? 2 : 0)]; p.handR = [30, 41 - (s > 0 ? 2 : 0)]; p.tail = s;
    } else if (a === "wave") {
      const k = cyc(4); p.handR = [36, k < 2 ? 27 : 30]; p.handL = [10, 41]; p.eyes = "happy"; p.mouth = "open"; p.hdx = k < 2 ? 0 : 1; p.tail = k < 2 ? 1 : -1;
    } else if (a === "cheer" || a === "hop") {
      const k = cyc(6), up = [0, 3, 5, 5, 3, 0][k];
      p.dy = -up; p.tail = up > 3 ? -2 : 1;
      if (a === "cheer") { p.handL = [3, k % 2 ? 27 : 29]; p.handR = [37, k % 2 ? 29 : 27]; p.eyes = "happy"; p.mouth = "open"; p.fx.push(["spark", 12 + (k * 9) % 50, 4 + (k * 5) % 10]); }
      else { p.handL = [5, 37]; p.handR = [35, 37]; p.mouth = up ? "open" : "smile"; if (!up) p.dy = 1; }
    } else if (a === "dance") {
      const k = cyc(8), s = k < 4 ? -1 : 1;
      p.dx = s; p.hdx = s; p.dy = k % 2 ? -1 : 0; p.handL = [4, s < 0 ? 29 : 37]; p.handR = [36, s > 0 ? 29 : 37]; p.legL = { dy: s < 0 ? 2 : 0 }; p.legR = { dy: s > 0 ? 2 : 0 };
      p.eyes = "happy"; p.mouth = "open"; p.tail = -2 * s; p.fx.push(["note", 8 + (k % 4), 6 - (k % 4)], ["note", 64 - (k % 4), 12 - (k % 4)]);
    } else if (a === "sleep") {
      const k = cyc(16); p.sit = t > 0.5; p.hdy = p.sit ? 1 : 0; p.hdx = p.sit ? 1 : 0;
      p.handL = [15, 42]; p.handR = [25, 42]; p.eyes = "closed"; p.mouth = k < 8 ? "o" : "smile";
      if (t > 1.2) { p.fx.push(["z", 58, 12 - (k % 8) / 2, false]); if (k >= 6) p.fx.push(["z", 63, 5 - (k % 8) / 2, true]); }
    } else if (a === "yawn") {
      const up = t > 0.4 && t < 2.2; p.handL = up ? [1, 32] : [10, 42]; p.handR = up ? [39, 32] : [30, 42]; p.dy = up ? -1 : 0;
      p.eyes = up || t < 2.8 ? "closed" : null; p.mouth = up ? "open" : "smile";
    } else if (a === "think") {
      breathe(); p.handR = [23, 30]; p.handL = [12, 40]; p.look = 1; p.eyes = blink ? "closed" : "open"; p.mouth = "chew"; p.hdx = 1;
      if (t > 0.5) p.fx.push(["q", 58, 2 + (cyc(8) < 4 ? 0 : 1)]);
    } else if (a === "look") {
      breathe(); const k = Math.floor(t / 0.9) % 4; p.look = [-1, 0, 1, 0][k]; p.hdx = p.look; p.eyes = blink ? "closed" : "open";
    } else if (a === "love") {
      const k = cyc(8); p.handL = [18, 37]; p.handR = [22, 37]; p.dy = k < 4 ? 0 : -1; p.eyes = "happy"; p.mouth = "smile"; p.tail = k < 4 ? 1 : -1;
      p.fx.push(["heart", 12 + (k % 2), 14 - k], ["heart", 60 - (k % 2), 18 - k]);
    } else if (a === "cry") {
      const k = cyc(4); p.handL = [17, 34]; p.handR = [23, 34]; p.dx = k % 2 ? 1 : 0; p.eyes = "x"; p.mouth = k < 2 ? "open" : "sad";
      p.fx.push(["tear", OX + 13, OY + 23 + (k % 4) * 2], ["tear", OX + 27, OY + 24 + ((k + 2) % 4) * 2]);
    } else if (a === "gift") {
      const k = cyc(6); p.handL = [16, 38]; p.handR = [24, 38];
      if (t < 2) { p.eyes = "wide"; p.mouth = "o"; } else { p.eyes = "happy"; p.mouth = "open"; p.dy = [0, -2, -3, -2, 0, 0][k]; p.fx.push(["spark", 14 + k * 5, 6], ["spark", 58 - k * 4, 12]); }
    } else if (a === "fish") {
      p.rod = true; p.handF = [26, 38]; p.handB = [24, 38];
      if (t < 0.5) p.rodTip = [14, 10];
      else if (t < 5.2) { p.rodTip = [46, 16]; p.bob = [57, 56 + (cyc(8) < 4 ? 0 : 1)]; p.eyes = blink ? "closed" : "open"; }
      else if (t < 5.6) { p.rodTip = [46, 18]; p.bob = [57, 58]; p.eyes = "wide"; p.mouth = "o"; p.fx.push(["drop", 74, 52]); }
      else if (t < 6.2) { p.rodTip = [32, 4]; p.fish = [37, 18 + cyc(2)]; p.eyes = "happy"; p.mouth = "open"; }
      else { p.rod = false; p.handF = [30, 28]; p.fish = [31, 20 + cyc(2)]; p.eyes = "happy"; p.mouth = "open"; p.dy = cyc(4) < 2 ? -1 : 0; p.fx.push(["spark", 58, 8 + cyc(3)]); }
    } else if (a === "camp") {
      p.sit = t > 0.4; p.stick = t > 0.8; p.handF = [27, 39]; p.handB = [25, 40];
      const toast = Math.min(1, Math.max(0, (t - 1.5) / 4.5));
      p.mm = t < 7.4 ? (toast < 0.5 ? "#fffaf0" : toast < 0.85 ? "#f2d199" : "#d79b5a") : null;
      if (t > 6.4 && t < 8.2) { p.stickEnd = [36, 26]; p.handF = [26, 34]; p.mouth = t > 7.4 ? (cyc(2) ? "chew" : "smile") : "o"; p.eyes = "happy"; }
      else p.stickEnd = [50, 40 + (cyc(8) < 4 ? 0 : 1)];
      if (t > 7.6) { p.eyes = "happy"; p.fx.push(["heart", 58, 10 - (cyc(8) % 8)]); }
    } else breathe();
    return p;
  }
  // Lotte aus Pauls Sprite-Sheets (lotte-sprites.js). Jede Animation = Liste von Bildern; "~" am Ende = gespiegelt.
  const SPR_CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  function sprFrame(name) {
    const L = window.LOTTE_SPR, flip = name.endsWith("~"), f = L.f[flip ? name.slice(0, -1) : name];
    return { f, flip };
  }
  function sprPose(a, t) {
    const f = Math.floor(t * FPS), cyc = (n) => f % n, q = { fx: [] };
    const seq = (list, fps) => list[Math.floor(t * fps) % list.length];
    if (a === "idle") {
      const u = t % 7;
      q.n = t > 3 && u > 4.6 && u < 6.4 ? (u < 5.5 ? "idle4" : "idle5") : seq(["idle0", "idle0", "idle1", "idle2", "idle3", "idle3", "idle2", "idle1"], 3);
    } else if (a === "side") { q.n = "sideR"; q.dy = cyc(16) >= 8 && cyc(16) < 14 ? 1 : 0; }
    else if (a === "walk") q.n = seq(["walk0", "walk1", "walk2", "walk3", "walk4", "walk5", "walk6"], 10);
    else if (a === "walkdown") { q.n = seq(["walkF1", "front", "walkF2", "front"], 6); }
    else if (a === "walkup") { const k = Math.floor(t * 6) % 4; q.n = k < 2 ? "back" : "back2"; q.dy = k % 2 ? -1 : 0; q.dx = k < 2 ? 0 : 1; }
    else if (a === "wave") { q.n = "wave"; q.dy = cyc(4) < 2 ? 0 : -1; if (cyc(8) < 4) q.fx.push(["spark", 60, 10]); }
    else if (a === "cheer") { const k = cyc(6); q.n = "cheer"; q.dy = -[0, 3, 5, 5, 3, 0][k]; q.fx.push(["spark", 12 + (k * 9) % 50, 4 + (k * 5) % 10]); }
    else if (a === "hop") { q.n = "jump" + Math.min(5, Math.floor(t * 9) % 8); }
    else if (a === "dance") { q.n = seq(["cheer", "walkF1", "happy", "walkF1~"], 4); q.dy = cyc(2) ? -1 : 0; q.fx.push(["note", 8 + (cyc(8) % 4), 6 - (cyc(8) % 4)], ["note", 64 - (cyc(8) % 4), 12 - (cyc(8) % 4)]); }
    else if (a === "sleep") { const k = cyc(16); q.n = t < 0.9 ? "sleep0" : "sleep1"; q.dy = t >= 0.9 && k >= 8 ? -1 : 0; q.dy2 = 0; if (t > 1.2) { q.fx.push(["z", 58, 30 - (k % 8) / 2, false]); if (k >= 6) q.fx.push(["z", 63, 23 - (k % 8) / 2, true]); } }
    else if (a === "yawn") { const up = t > 0.4 && t < 2.4; q.n = up ? "happy" : "idle0"; q.dy = up ? -1 : 0; }
    else if (a === "think") { q.n = "shy"; if (t > 0.5) q.fx.push(["q", 56, 14 + (cyc(8) < 4 ? 0 : 1)]); }
    else if (a === "look") { q.n = ["front34", "idle0", "front34~", "idle0"][Math.floor(t / 0.9) % 4]; }
    else if (a === "love") { const k = cyc(8); q.n = t % 4 < 2.6 ? "love" : "lovebub"; q.dy = k < 4 ? 0 : -1; q.fx.push(["heart", 12 + (k % 2), 14 - k], ["heart", 62 - (k % 2), 18 - k]); }
    else if (a === "cry") { const k = cyc(4); q.n = "cry"; q.dx = k % 2; q.fx.push(["tear", 30, 44 + (k % 4) * 2], ["tear", 48, 45 + ((k + 2) % 4) * 2]); }
    else if (a === "gift") { const k = cyc(6); if (t < 2) q.n = "hold"; else { q.n = "cheer"; q.dy = [0, -2, -3, -2, 0, 0][k]; q.fx.push(["spark", 14 + k * 5, 6], ["spark", 58 - k * 4, 12]); } }
    else if (a === "fish") { q.n = "sideR"; q.hand = [6, -27]; }
    else if (a === "camp") { q.n = t > 0.4 ? "sit1" : "sideR"; q.hand = t > 0.4 ? [7, -15] : [6, -27]; }
    else q.n = "idle0";
    return q;
  }
  function renderSpr(a, t) {
    const L = window.LOTTE_SPR, q = sprPose(a, t), { f, flip } = sprFrame(q.n), B = new Buf();
    const fx = 40 + (q.dx || 0) - (flip ? f.w - 1 - f.ax : f.ax), fy = CH - f.h + (f.dy || 0) + (q.dy || 0);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const ch = f.d[y * f.w + x]; if (ch === ".") continue;
      B.set(fx + (flip ? f.w - 1 - x : x), fy + y, L.pal[SPR_CH.indexOf(ch)]);
    }
    if (q.hand && (a === "fish" || a === "camp")) {
      const hx = 40 + q.hand[0], hy = CH + q.hand[1];
      if (a === "fish") {
        let tip, bob = null, fish = null;
        if (t < 0.5) tip = [hx - 12, 6]; else if (t < 5.6) { tip = [hx + 18, 8]; bob = [hx + 26, CH - 6 + (t < 5.2 && Math.floor(t * FPS) % 8 < 4 ? 0 : 1)]; } else if (t < 6.2) { tip = [hx + 6, 2]; fish = [hx + 8, 8]; } else { tip = null; fish = [hx, hy - 10]; q.fx.push(["spark", 58, 8]); }
        if (tip) B.line(hx, hy, tip[0], tip[1], "#8a5a3c");
        if (tip && bob) { B.line(tip[0], tip[1], bob[0], bob[1] - 1, "#e8e2d8"); B.stamp(bob[0] - 1, bob[1] - 1, ["aa", "bb"], { a: "#e8505a", b: "#fdf8f1" }); }
        if (fish) B.stamp(fish[0] - 3, fish[1] - 2, [".aa..b", "aaaaab", "acaaa.", ".aa..b"], { a: "#ff9a6b", b: "#e0704a", c: "#4e3f35" });
      } else if (t > 0.8) {
        const toast = Math.min(1, Math.max(0, (t - 1.5) / 4.5)), e = t > 6.4 && t < 8.2 ? [hx + 4, hy - 10] : [hx + 16, hy - 4];
        B.line(hx, hy, e[0], e[1], "#9a6a48");
        if (t < 7.4) B.rect(e[0] - 1, e[1] - 2, 3, 3, toast < 0.5 ? "#fffaf0" : toast < 0.85 ? "#f2d199" : "#d79b5a");
        if (t > 7.6) q.fx.push(["heart", 58, 10 - (Math.floor(t * FPS) % 8)]);
      }
    }
    for (const [k, x, y, s] of q.fx) FX[k](B, Math.round(x), Math.round(y), s);
    return B.toCanvas();
  }
  function render(id, view, a, t, blink) {
    if (id === "lotte" && window.LOTTE_SPR) return renderSpr(a, t);
    const c = C[id], p = pose(id, a, t, blink), B = new Buf();
    figure(B, c, view, p);
    if (view === "side") {
      const sy = p.sit ? 7 : 0, hf = p.handF || [21, 42], D = p.dy || 0, K = c.cloth, S = c.skin;
      if (p.rod) B.line(OX + hf[0], OY + hf[1] + D + sy, OX + p.rodTip[0], OY + p.rodTip[1], "#8a5a3c");
      if (p.stick) { const e = p.stickEnd; B.line(OX + hf[0], OY + hf[1] + D + sy, OX + e[0], OY + e[1] + sy, "#9a6a48"); if (p.mm) B.rect(OX + e[0] - 1, OY + e[1] - 2 + sy, 3, 3, p.mm); }
      const ax = OX + 19 + (p.dx || 0), ay = OY + 31 + D + sy, hx2 = OX + hf[0], hy2 = OY + hf[1] + D + sy, dx = hx2 - ax, dy = hy2 - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w1 = c.dress ? 5 : 4;
      B.poly([[ax + nx * 2.4, ay + ny * 2.4], [hx2 + nx * w1, hy2 + ny * w1], [hx2 - nx * w1, hy2 - ny * w1], [ax - nx * 2.4, ay - ny * 2.4]], (x, y) => (((x - ax) * dx + (y - ay) * dy) / (L * L) > 0.86 ? K[2] : K[1]), T.cloth);
      B.ell(hx2 + dx / L * 1.2, hy2 + dy / L * 1.2, 2, 2, (x, y, ddx, ddy) => (ddy > 0.3 ? S[2] : S[1]), T.skin);
      if (p.fish) B.stamp(OX + p.fish[0] - 3, OY + p.fish[1] - 2, [".aa..b", "aaaaab", "acaaa.", ".aa..b"], { a: "#ff9a6b", b: "#e0704a", c: "#4e3f35" });
    }
    B.outline({ [T.hair]: dark(c.h[0], 0.95), [T.skin]: "#a86a52", [T.cloth]: "#6f5e58", [T.dark]: "#15121a", [T.shoe]: dark(c.shoe[2], 0.6) });
    if (view === "side" && p.rod && p.bob) { const tip = p.rodTip; B.line(OX + tip[0], OY + tip[1], OX + p.bob[0], OY + p.bob[1] - 1, "#e8e2d8"); B.stamp(OX + p.bob[0] - 1, OY + p.bob[1] - 1, ["aa", "bb"], { a: "#e8505a", b: "#fdf8f1" }); }
    for (const [k, x, y, s] of p.fx) FX[k](B, Math.round(x), Math.round(y), s);
    return B.toCanvas();
  }
  const ids = Object.keys(C), cache = new Map();
  const viewOf = (a) => (a === "side" || a === "walk" || a === "fish" || a === "camp" ? "side" : a === "walkup" ? "back" : "front");
  const oSVG = window.petSVG, oEl = window.petEl, oPlay = window.petPlay;
  window.PETS.unshift({ id: "mira", label: "Mira" }, { id: "lotte", label: "Lotte" });
  const PIXIDS = new Set(ids);
  window.petIsPixel = (id) => PIXIDS.has(id);
  window.petSVG = (id, view) => (PIXIDS.has(id) ? `<canvas class="pxc" width="${CW}" height="${CH}" data-v="${view || "front"}"></canvas>` : oSVG(id, view));
  window.petEl = (id, anim, extra) => (PIXIDS.has(id) ? `<div class="pet pix ${extra || ""} a-${anim || "idle"}" data-pet="${id}" data-view="${viewOf(anim)}">${window.petSVG(id, viewOf(anim))}<div class="pet-say"></div></div>` : oEl(id, anim, extra));
  window.petPlay = function (el, name) {
    if (!PIXIDS.has(el.dataset.pet)) return oPlay(el, name);
    if (el._anim !== name) { el._anim = name; el._t0 = performance.now() / 1000; }
    PET_ANIMS.forEach((a) => el.classList.remove("a-" + a.id)); el.classList.add("a-" + name); el.dataset.view = viewOf(name);
  };
  const st = document.createElement("style");
  st.textContent = `.pet.pix canvas.pxc{width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges}.pet.pix.flip canvas.pxc{transform:scaleX(-1)}.pet.pix{aspect-ratio:${CW}/${CH};height:auto}.pet.pix svg{display:none}#meadow .pet.pix{width:10rem}`;
  document.head.appendChild(st);
  const LOOPED = new Set(["idle", "side", "think", "look"]);
  function loop(now) {
    const Tn = now / 1000;
    document.querySelectorAll(".pet.pix").forEach((el) => {
      const cv = el.querySelector("canvas.pxc"); if (!cv || el.offsetParent === null) return;
      if (el._anim == null) { const m = el.className.match(/\ba-([a-z]+)/); el._anim = m ? m[1] : "idle"; el._t0 = Tn - Math.random() * 3; }
      if (el._blinkAt == null) el._blinkAt = Tn + 1 + Math.random() * 3;
      if (Tn > el._blinkAt + 0.14) el._blinkAt = Tn + 2.4 + Math.random() * 3.5;
      const blink = Tn > el._blinkAt, a = el._anim, t = Tn - el._t0, view = viewOf(a);
      const tq = Math.floor(t * FPS) / FPS, tt = LOOPED.has(a) ? tq % 21 : tq, key = el.dataset.pet + "|" + view + "|" + a + "|" + tt.toFixed(3) + "|" + (blink ? 1 : 0);
      if (el._key === key) return; el._key = key;
      let fr = cache.get(key); if (!fr) { fr = render(el.dataset.pet, view, a, tt, blink); if (cache.size > 900) cache.clear(); cache.set(key, fr); }
      const g = cv.getContext("2d"); g.clearRect(0, 0, CW, CH); g.drawImage(fr, 0, 0);
    });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.PIXCHAR = { render, C, CW, CH };
})();
