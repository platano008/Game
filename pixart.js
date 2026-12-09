// Pixelgrafik für alle Dinge der Welt, gerade von vorne/oben gesehen (klassisches 2D wie in der Vorlage).
// Jede Zeichnung liefert { c: Leinwand oder [Einzelbilder], w, h, ax, ay } in Kunstpixeln; (ax, ay) ist der Fußpunkt.
// Licht kommt von oben links. Umrisse dunkelbraun, Flächen mit 3–5 Tönen, kleine Details (Maserung, Nägel, Blüten).
(function () {
  // ---------- Malwerkzeug ----------
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const h2 = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function Pt(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); }
  Pt.prototype.set = function (x, y, col) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h || !col) return; this.c[y * this.w + x] = col; };
  Pt.prototype.get = function (x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.c[y * this.w + x]; };
  Pt.prototype.rect = function (x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, typeof col === "function" ? col(x + i, y + j, i, j) : col); };
  Pt.prototype.ell = function (cx, cy, rx, ry, col) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy; if (d <= 1) this.set(x, y, typeof col === "function" ? col(x, y, dx, dy, d) : col); } };
  Pt.prototype.poly = function (pts, col) {
    const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
      xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, typeof col === "function" ? col(x, y) : col); }
  };
  Pt.prototype.line = function (x0, y0, x1, y1, col) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) this.set(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, col); };
  Pt.prototype.stamp = function (x, y, rows, cols) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== "." && cols[ch]) this.set(x + i, y + j, cols[ch]); })); };
  // Umriss: leere Pixel neben Gefülltem (nur außen); col = Farbe oder Funktion(Nachbarfarbe)
  Pt.prototype.outline = function (col, skip) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.get(x, y)) continue; let n = null;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.get(x + dx, y + dy); if (v && v !== SHADOW && !(skip && skip.includes(v))) { n = v; break; } }
      if (n) add.push([x, y, typeof col === "function" ? col(n) : col]); }
    add.forEach(([x, y, c]) => this.set(x, y, c));
  };
  const SHADOW = "rgba(40,58,44,.30)";
  Pt.prototype.shadow = function (cx, cy, rx, ry) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 && !this.get(x, y)) this.set(x, y, SHADOW); };
  Pt.prototype.canvas = function () {
    const cv = document.createElement("canvas"); cv.width = this.w; cv.height = this.h; const g = cv.getContext("2d"), im = g.createImageData(this.w, this.h);
    this.c.forEach((col, i) => { if (!col) return; if (col === SHADOW) { im.data.set([40, 58, 44, 77], i * 4); return; } const [r, gg, b] = hx(col); im.data.set([r, gg, b, 255], i * 4); });
    g.putImageData(im, 0, 0); return cv;
  };
  const dk = (h, k) => { const [r, g, b] = hx(h); return "#" + [r * k + 30 * (1 - k) * 0.4, g * k + 18 * (1 - k) * 0.4, b * k + 26 * (1 - k) * 0.4].map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""); };

  // ---------- Farben (Licht oben links, Schatten leicht lila, Lichter leicht gelb) ----------
  const LN = "#3b2a28";
  const WOOD = ["#4a2f25", "#6e4636", "#8f5a3c", "#b5774c", "#d39568", "#e9b583"];
  const STONE = ["#3f3d48", "#5d5a66", "#7f7b84", "#a39d9c", "#c6bfb6", "#e4ddd0"];
  const WHITE = ["#6f6670", "#a59ba0", "#cfc6c4", "#ece6e0", "#fbf8f3"];
  const ROOF = ["#4a2028", "#7a3036", "#a8473f", "#c96650", "#e38a6a", "#f2ad8a"];
  const LEAF = ["#2d4a40", "#3f6656", "#557a62", "#6f9a6c", "#8fb877", "#b2cf82", "#d8d27a"];
  const SOIL = ["#3a2a26", "#56392e", "#71493a", "#8c5e48"];
  const SOILW = ["#2a1e1c", "#3f2a24", "#54382e", "#6a4637"];
  const FLW = { rosa: ["#b05a78", "#e88aa6", "#ffc4d4"], gelb: ["#b8862c", "#f2c84a", "#fff0a0"], blau: ["#4f5ea8", "#7f9be0", "#c4d6ff"], weiss: ["#9a8f9a", "#e9e4ea", "#ffffff"], rot: ["#8a2a2a", "#d94b46", "#ff8c7a"], lila: ["#5a3f8a", "#9b76d2", "#d2b9f2"] };
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  const out = (p, ax, ay) => ({ c: p.canvas(), w: p.w, h: p.h, ax, ay });
  const frames = (ps, ax, ay) => ({ c: ps.map((p) => p.canvas()), w: ps[0].w, h: ps[0].h, ax, ay });

  // Holzbretter waagerecht (z. B. Bank, Kiste) mit Maserung und Fugen
  function planksH(p, x, y, w, h, ph, ramp, seed) {
    for (let j = 0; j < h; j++) { const row = Math.floor(j / ph), fy = j % ph;
      for (let i = 0; i < w; i++) { let c = fy === 0 ? ramp[5] : fy === ph - 1 ? ramp[2] : ramp[4]; const joint = (i + row * 13 + (seed || 0)) % 23 === 0; if (joint && fy < ph - 1) c = ramp[2]; if (fy > 0 && fy < ph - 1 && h2(x + i, y + row, 5 + (seed || 0)) < 0.06) c = ramp[3]; p.set(x + i, y + j, c); } }
  }
  function planksV(p, x, y, w, h, pw, ramp, seed) {
    for (let i = 0; i < w; i++) { const col = Math.floor(i / pw), fx = i % pw;
      for (let j = 0; j < h; j++) { let c = fx === 0 ? ramp[5] : fx === pw - 1 ? ramp[2] : ramp[4]; if (j === 0) c = ramp[5]; if (fx > 0 && fx < pw - 1 && h2(x + col, y + j, 7 + (seed || 0)) < 0.07) c = ramp[3]; p.set(x + i, y + j, c); } }
  }

  // ---------- Bäume (Krone aus vielen Ballen, gelbe Lichtflecken, dunkler Saum, Stamm mit Wurzeln) ----------
  function canopy(p, circles, pal, seed, blobR, hl) {
    const inC = (x, y) => circles.some(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
    const M = new Uint8Array(p.w * p.h); let top = p.h, bot = 0;
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (inC(x, y)) { M[y * p.w + x] = 1; top = Math.min(top, y); bot = Math.max(bot, y); }
    for (let i = 0; i < M.length; i++) if (M[i]) p.c[i] = pal[2];
    const blobs = [], r0 = blobR || 4.5;
    for (let y = top - 2; y <= bot; y += r0 * 0.95) for (let x = 0; x < p.w; x += r0 * 1.05) { const jx = x + (h2(x | 0, y | 0, seed) - 0.5) * r0, jy = y + (h2(y | 0, x | 0, seed + 1) - 0.5) * r0; if (inC(jx | 0, jy | 0)) blobs.push([jx, jy, r0 * (0.8 + h2(jx | 0, jy | 0, seed + 2) * 0.5)]); }
    blobs.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    for (const [bx, by, r] of blobs) { const v = (by - top) / Math.max(1, bot - top);
      for (let y = Math.floor(by - r); y <= by + r; y++) for (let x = Math.floor(bx - r); x <= bx + r; x++) {
        if (x < 0 || y < 0 || x >= p.w || y >= p.h || !M[y * p.w + x]) continue;
        const dx = (x + 0.5 - bx) / r, dy = (y + 0.5 - by) / r, d = dx * dx + dy * dy; if (d > 1) continue;
        const lit = -(dx * 0.7 + dy * 0.9);
        let c = v > 0.75 ? pal[2] : pal[3];
        if (lit > 0.3) c = v < 0.45 ? pal[5] : pal[4]; else if (lit > -0.15) c = v > 0.7 ? pal[2] : pal[3];
        if (d > 0.72 && lit < -0.3) c = pal[2];
        p.set(x, y, c); } }
    for (const [bx, by, r] of blobs) { const v = (by - top) / Math.max(1, bot - top); if (v < 0.45 && h2(bx | 0, by | 0, seed + 5) < (hl == null ? 0.2 : hl)) for (let y = Math.floor(by - r * 0.6); y <= by; y++) for (let x = Math.floor(bx - r * 0.6); x <= bx + r * 0.2; x++) { if (x < 0 || y < 0 || x >= p.w || !M[y * p.w + x]) continue; if ((x - bx + r * 0.2) ** 2 + (y - by + r * 0.3) ** 2 < r * r * 0.18) p.set(x, y, h2(x, y, 77) < 0.5 ? pal[6] : pal[5]); } }
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x; if (!M[i]) continue; if (y + 1 >= p.h || !M[i + p.w]) { p.c[i] = pal[1]; if (y > 0 && M[i - p.w]) p.c[i - p.w] = pal[2]; } }
    return M;
  }
  function trunkDraw(p, cx, y0, y1, wTop, wBot, flare) {
    const B = ["#4e3024", "#7a4a33", "#a8673f", "#c98653"];
    for (let y = y0; y <= y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0), w = wTop + (wBot - wTop) * k + (k > 0.72 ? (k - 0.72) * flare : 0);
      for (let x = Math.round(cx - w / 2); x < cx + w / 2; x++) { const u = (x - (cx - w / 2)) / w; let c = u < 0.2 ? B[1] : u < 0.5 ? B[3] : u < 0.8 ? B[2] : B[1]; if (u > 0.25 && u < 0.8 && h2(x, y >> 1, 40) < 0.16) c = B[1]; if (u > 0.3 && u < 0.5 && h2(x, y >> 2, 41) < 0.2) c = B[2]; p.set(x, y, c); } }
    // Wurzeln
    p.set(cx - wBot / 2 - flare * 0.25, y1, B[1]); p.set(cx + wBot / 2 + flare * 0.2, y1, B[1]);
  }
  const GREENS = { normal: LEAF, dark: ["#263f37", "#365a4b", "#4a6f5a", "#5f8a64", "#7aa56f", "#9bbd79", "#c4c474"], light: ["#3a5a46", "#4f7a58", "#6a9a66", "#88b673", "#a7cc80", "#c6de8e", "#e6df86"] };
  function tree(kind, v, wArt) {
    return memo("tree" + kind + v + wArt, () => {
      if (kind === "tree") {
        const W = wArt, k = W / 70, H = Math.round(86 * k), p = new Pt(W, H);
        p.shadow(W / 2 + 2 * k, H - 3 * k, 22 * k, 4.5 * k);
        trunkDraw(p, W / 2, 50 * k, H - 3, 7 * k, 8.5 * k, 8 * k);
        const crown = new Pt(W, H), cs = [[35, 23, 17], [20, 31, 13.5], [50, 30, 14.5], [24, 45, 12.5], [46, 45, 13.5], [35, 41, 15], [13, 42, 8.5], [57, 42, 8.5]].map(([x, y, r]) => [x * k, y * k, r * k]);
        const M = canopy(crown, cs, v === 1 ? GREENS.dark : GREENS.normal, 7 + v, Math.max(4.5, 5 * k), 0.12);
        if (v === 2 || v === 3) { const cl = v === 2 ? ["#e892a8", "#f6b8c6", "#fde0e6"] : ["#a83c38", "#d9574d", "#f08070"]; [[16, 33], [41, 26], [52, 40], [28, 42], [33, 15], [22, 23], [39, 49], [50, 32], [30, 30], [44, 38], [12, 44], [58, 44]].forEach(([x, y]) => { const X = Math.round(x * k), Y = Math.round(y * k); if (!M[Y * W + X]) return; crown.set(X, Y + 1, cl[0]); crown.set(X + 1, Y + 1, cl[0]); crown.set(X, Y, cl[1]); crown.set(X + 1, Y, cl[2]); }); }
        crown.outline((n) => dk(n, 0.55));
        return { trunk: p.canvas(), crown: crown.canvas(), w: W, h: H, ax: W / 2, ay: H - 3 };
      }
      if (kind === "pine") {
        const W = wArt, k = W / 48, H = Math.round(84 * k), p = new Pt(W, H);
        p.shadow(W / 2 + 1, H - 3, 13 * k, 3.5 * k); trunkDraw(p, W / 2, 60 * k, H - 3, 4 * k, 5 * k, 4 * k);
        const crown = new Pt(W, H), pal = GREENS.dark;
        [[3, 27, 15], [17, 47, 19], [34, 68, 23]].forEach(([t, b, hw0], ti) => { for (let y = Math.round(t * k); y <= b * k; y++) { const q = (y - t * k) / ((b - t) * k), hw = hw0 * k * (0.15 + 0.85 * q) + (q > 0.85 ? 0 : (h2(y, ti, 3) - 0.5) * 2); for (let x = Math.round(W / 2 - hw); x <= W / 2 + hw; x++) { const u = (x - (W / 2 - hw)) / (2 * hw); let c = u < 0.3 ? pal[4] : u < 0.55 ? pal[3] : u < 0.85 ? pal[2] : pal[1]; if (q < 0.3 && u < 0.45) c = pal[5]; if (q > 0.9) c = pal[1]; if (h2(x, y, 9 + ti) < 0.03 && u < 0.5) c = pal[6]; crown.set(x, y, c); } } });
        crown.outline((n) => dk(n, 0.55));
        return { trunk: p.canvas(), crown: crown.canvas(), w: W, h: H, ax: W / 2, ay: H - 3 };
      }
      if (kind === "birch") {
        const W = wArt, k = W / 40, H = Math.round(90 * k), p = new Pt(W, H);
        p.shadow(W / 2 + 1, H - 3, 11 * k, 3 * k);
        for (let y = Math.round(36 * k); y < H - 2; y++) for (let x = Math.round(W / 2 - 2.5 * k); x < W / 2 + 2.5 * k; x++) { const u = (x - (W / 2 - 2.5 * k)) / (5 * k); p.set(x, y, h2(x >> 1, y >> 1, 50) < 0.13 ? "#3a3633" : u < 0.25 ? "#c9c2b8" : u > 0.75 ? "#a89f96" : "#f4f0e8"); }
        p.outline("#5d5650");
        const crown = new Pt(W, H); canopy(crown, [[20 * k, 27 * k, 13 * k], [14 * k, 38 * k, 9 * k], [27 * k, 37 * k, 9 * k], [20 * k, 15 * k, 9 * k]], GREENS.light, 21, 3, 0.15); crown.outline((n) => dk(n, 0.55));
        return { trunk: p.canvas(), crown: crown.canvas(), w: W, h: H, ax: W / 2, ay: H - 3 };
      }
      if (kind === "willow") {
        const W = wArt, k = W / 110, H = Math.round(104 * k), p = new Pt(W, H);
        p.shadow(W / 2 + 2, H - 4, 36 * k, 5 * k); trunkDraw(p, W / 2, 55 * k, H - 3, 7 * k, 10 * k, 8 * k);
        const crown = new Pt(W, H), pal = GREENS.normal; canopy(crown, [[55 * k, 35 * k, 30 * k], [31 * k, 45 * k, 20 * k], [79 * k, 45 * k, 20 * k], [55 * k, 25 * k, 22 * k]], pal, 31, 3.6, 0.15);
        for (let x = Math.round(12 * k); x < 98 * k; x += 2) { const len = (12 + h2(x, 1, 33) * 24) * k, y0 = 48 * k + Math.sin(x * 0.2) * 3; for (let y = Math.round(y0); y < y0 + len && y < H - 6; y++) crown.set(x, y, y - y0 > len - 3 ? pal[5] : x % 4 ? pal[3] : pal[4]); }
        crown.outline((n) => dk(n, 0.55));
        return { trunk: p.canvas(), crown: crown.canvas(), w: W, h: H, ax: W / 2, ay: H - 3 };
      }
    });
  }
  // Busch: plain | berries | flowers | picked | hortensie-blau/rosa/lila
  function bush(v, wArt) {
    return memo("bush" + v + wArt, () => {
      const W = wArt || 44, k = W / 44, H = Math.round(32 * k), p = new Pt(W, H);
      p.shadow(W / 2 + 1, H - 2.5, 19 * k, 3 * k);
      const cs = [[13, 19, 10], [24, 14, 11], [34, 19, 10], [22, 23, 9.5], [8, 24, 6], [37, 24, 6]].map(([x, y, r]) => [x * k, y * k, r * k]);
      const crown = new Pt(W, H), M = canopy(crown, cs, GREENS.normal, 41 + v.length, 4.2, 0.18);
      const put = (pts, f) => pts.forEach(([x, y]) => { const X = Math.round(x * k), Y = Math.round(y * k); if (M[Y * W + X]) f(X, Y); });
      if (v === "berries") put([[12, 16], [17, 22], [23, 11], [28, 18], [33, 14], [36, 23], [21, 26], [40, 22], [8, 22], [27, 24]], (X, Y) => { crown.stamp(X, Y, ["ab", "bc"], { a: "#d6dcff", b: "#7b86d9", c: "#3f4a8a" }); });
      if (v === "flowers") put([[12, 14], [24, 9], [35, 16], [18, 22], [30, 23], [8, 22], [40, 22]], (X, Y) => crown.stamp(X - 1, Y - 1, [".a.", "aba", ".a."], { a: "#e86f6a", b: "#f7d46e" }));
      if (v.startsWith("hortensie")) { const col = v.endsWith("rosa") ? FLW.rosa : v.endsWith("lila") ? FLW.lila : FLW.blau; put([[12, 15], [25, 10], [35, 17], [20, 22], [30, 23]], (X, Y) => crown.ell(X + 0.5, Y + 0.5, 3.6, 3.2, (x, y, dx, dy) => (h2(x, y, 3) < 0.25 ? col[2] : dx + dy < -0.3 ? col[2] : dx + dy > 0.6 ? col[0] : col[1]))); }
      crown.outline((n) => dk(n, 0.55));
      return { trunk: p.canvas(), crown: crown.canvas(), w: W, h: H, ax: W / 2, ay: H - 2 };
    });
  }

  // ---------- Kleines auf dem Boden ----------
  function flower(col, v) {
    return memo("fl" + col + v, () => {
      const p = new Pt(11, 16), F = FLW[col] || FLW.rosa, G = LEAF;
      p.line(5, 7, 5, 15, G[3]); p.set(4, 11, G[4]); p.set(3, 10, G[4]); p.set(6, 12, G[3]); p.set(7, 11, G[4]);
      if (v === 1) { p.line(8, 9, 8, 15, G[3]); p.stamp(6, 6, [".a.", "aba", ".a."], { a: F[1], b: "#f7d46e" }); }
      p.stamp(2, 1, [".ab.", "abcb", "bccb", ".bb."].map((r) => r), { a: F[2], b: F[1], c: col === "gelb" ? "#c98a2c" : "#f7d46e" });
      p.ell(5, 3, 3.4, 3, (x, y, dx, dy) => (dy < -0.2 && dx < 0.2 ? F[2] : dx > 0.4 || dy > 0.5 ? F[0] : F[1]));
      p.stamp(4, 2, ["ab", "bb"], { a: "#fff6c8", b: col === "gelb" ? "#c27a2a" : "#f2c84a" });
      p.outline((n) => dk(n, 0.5));
      return out(p, 5, 15);
    });
  }
  function sunflower() {
    return memo("sunf", () => {
      const p = new Pt(17, 36), G = LEAF;
      p.line(8, 12, 8, 35, G[2]); p.line(9, 12, 9, 35, G[3]);
      p.poly([[9, 22], [15, 18], [16, 20], [10, 25]], G[4]); p.poly([[8, 27], [2, 24], [1, 26], [7, 30]], G[3]);
      for (let a = 0; a < 12; a++) { const an = (a / 12) * Math.PI * 2; p.ell(8.5 + Math.cos(an) * 5, 8.5 + Math.sin(an) * 5, 2.2, 2.2, a % 2 ? "#f2c84a" : "#e3a62e"); }
      p.ell(8.5, 8.5, 3.6, 3.6, (x, y) => ((x + y) % 2 ? "#6e3f24" : "#8a5530"));
      p.outline((n) => dk(n, 0.5));
      return out(p, 8, 35);
    });
  }
  function lavender() {
    return memo("lav", () => {
      const p = new Pt(18, 18), G = LEAF;
      [[3, 6], [6, 3], [9, 2], [12, 4], [15, 7]].forEach(([x, t], i) => { p.line(x, t + 5, 9, 17, G[3]); for (let y = t; y < t + 6; y++) { p.set(x, y, y % 2 ? "#8a6bc8" : "#b294e8"); if (y % 2) p.set(x + 1, y, "#6f52a8"); } });
      p.ell(9, 16, 6, 2, G[3]);
      p.outline((n) => dk(n, 0.5));
      return out(p, 9, 17);
    });
  }
  function mushroom(v) {
    return memo("mush" + v, () => {
      const p = new Pt(12, 11);
      p.rect(4, 6, 3, 4, (x) => (x === 6 ? "#d9cfc0" : "#fbf4e8"));
      p.ell(5.5, 5, 5.5, 3.6, (x, y, dx, dy) => (dy > 0.4 ? "#b04440" : dx < -0.2 && dy < 0 ? "#f07a6e" : "#d9574d"));
      [[3, 3], [7, 2], [8, 5], [2, 5]].forEach(([x, y]) => p.set(x, y, "#fff6ee"));
      p.outline(LN);
      return out(p, 6, 10);
    });
  }
  function stick() { return memo("stick", () => { const p = new Pt(16, 7); p.line(1, 5, 14, 2, "#8f5a3c"); p.line(2, 6, 14, 3, "#6e4636"); p.line(8, 3, 10, 0, "#8f5a3c"); p.set(11, 1, LEAF[4]); p.outline(LN); return out(p, 8, 6); }); }
  function reeds() {
    return memo("reeds", () => {
      const p = new Pt(16, 30), G = LEAF;
      [[3, 8], [7, 2], [11, 6]].forEach(([x, t]) => { p.line(x + 1, t + 7, 8, 29, G[2]); p.rect(x, t, 3, 7, (xx, yy, i, j) => (i === 0 ? "#9a6a44" : i === 2 ? "#5e3a26" : "#7c4f33")); p.set(x + 1, t - 1, G[3]); });
      p.line(8, 29, 1, 16, G[4]); p.line(8, 29, 15, 15, G[3]); p.line(8, 29, 5, 14, G[3]);
      p.outline((n) => dk(n, 0.5));
      return out(p, 8, 29);
    });
  }
  function fern() {
    return memo("fern", () => {
      const p = new Pt(26, 16), G = LEAF;
      [[-1, 0.5], [-0.5, 0.9], [0, 1], [0.5, 0.9], [1, 0.5]].forEach(([dx, s], i) => { const ex = 13 + dx * 11, ey = 15 - s * 12; for (let k = 0; k <= 10; k++) { const t = k / 10, x = 13 + (ex - 13) * t, y = 15 + (ey - 15) * t - Math.sin(t * Math.PI) * 2; p.set(x, y, G[2]); if (k % 2 && k < 10) { p.set(x - 1, y - 1, G[4]); p.set(x + 1, y - 1, G[3]); } } });
      p.outline((n) => dk(n, 0.55));
      return out(p, 13, 15);
    });
  }
  function rock(v) {
    return memo("rock" + v, () => {
      const S = STONE;
      if (v === "tall") { const p = new Pt(18, 34); p.shadow(10, 31, 9, 2.5); p.poly([[3, 32], [2, 8], [6, 2], [12, 1], [16, 7], [15, 32]], (x, y) => (x < 6 ? S[4] : x > 12 ? S[2] : S[3])); p.line(8, 12, 10, 18, S[2]); p.line(10, 18, 9, 24, S[2]); p.rect(3, 28, 5, 3, LEAF[3]); p.outline(LN); return out(p, 9, 32); }
      const big = v === "big", W = big ? 34 : 22, H = big ? 22 : 15, p = new Pt(W, H);
      p.shadow(W / 2 + 1, H - 2, W / 2 - 1, 2.5);
      p.ell(W / 2, H / 2 + 1, W / 2 - 2, H / 2 - 2, (x, y, dx, dy) => (dy < -0.4 && dx < 0.4 ? S[5] : dx + dy * 1.2 < -0.2 ? S[4] : dx + dy > 0.8 ? S[2] : S[3]));
      p.line(W / 2 + 1, 4, W / 2 + 3, H / 2 + 1, S[2]);
      if (big) { p.ell(W / 2 - 7, 5, 4, 2, LEAF[4]); p.ell(W / 2 - 7, 5.5, 4, 1.5, LEAF[3]); }
      p.outline(LN);
      return out(p, W / 2, H - 2);
    });
  }
  function stepStone(i) { return memo("step" + i, () => { const p = new Pt(18, 11); p.ell(9, 5.5, 8, 4.5, (x, y, dx, dy) => (dy < -0.3 ? STONE[5] : dy > 0.4 ? STONE[2] : STONE[4])); p.line(4 + (i % 3), 5, 7 + (i % 3), 4, STONE[3]); p.outline("#4f5d63"); return out(p, 9, 6); }); }
  function lily(flower) { return memo("lily" + flower, () => { const p = new Pt(18, 10); p.ell(9, 5, 8, 4, (x, y, dx) => (Math.abs(dx) < 0.15 && y > 4 ? null : dx < -0.3 ? "#8fbf74" : "#6fa064")); p.line(9, 5, 9, 9, "#4f7a58"); if (flower) p.stamp(6, 1, [".a.a.", "abcba", ".aaa."], { a: "#f4b3c0", b: "#fde0e6", c: "#f7d46e" }); p.outline("#3f6656"); return out(p, 9, 6); }); }

  // ---------- Haus (Häuschen von vorne: Steinsockel, helle Bretter mit Fachwerk, rotes Ziegeldach) ----------
  // Maße so, dass die Tür etwa so hoch ist wie eine Figur.
  function house(o) {
    o = o || {};
    return memo("house" + JSON.stringify(o), () => {
      const W = 158, H = 148, p = new Pt(W, H), x0 = 12, x1 = 146, wallTop = 72, wallBot = 130, cx = 79;
      p.shadow(cx + 4, 139, 74, 7);
      for (let y = wallTop; y < wallBot; y++) for (let x = x0; x < x1; x++) { const pw = (x - x0) % 7; let c = pw === 0 ? WHITE[2] : pw === 6 ? WHITE[3] : WHITE[4]; if (y < wallTop + 5) c = WHITE[2]; if (h2(x, y >> 2, 3) < 0.03) c = WHITE[3]; p.set(x, y, c); }
      [x0, 52, 106, x1 - 3].forEach((x) => p.rect(x, wallTop, 3, wallBot - wallTop, (xx, yy, i) => (i === 0 ? WOOD[3] : i === 2 ? WOOD[1] : WOOD[2])));
      p.rect(x0, wallTop, x1 - x0, 3, (xx, yy, i, j) => (j === 0 ? WOOD[3] : WOOD[2]));
      p.rect(x0, 101, 40, 2, (xx, yy, i, j) => (j === 0 ? WOOD[3] : WOOD[1])); p.rect(109, 101, 37, 2, (xx, yy, i, j) => (j === 0 ? WOOD[3] : WOOD[1]));
      for (let y = 119; y < 131; y++) for (let x = x0 - 1; x < x1 + 1; x++) { const row = (y - 119) >> 2, bx = (x + (row % 2) * 5) % 10; let c = bx === 0 || (y - 119) % 4 === 3 ? STONE[2] : (y - 119) % 4 === 0 ? STONE[5] : STONE[4]; if (h2(x >> 3, row, 9) < 0.3 && bx !== 0 && (y - 119) % 4 !== 3) c = STONE[3]; p.set(x, y, c); }
      const win = (wx) => {
        p.rect(wx, 78, 6, 30, (x, y, i) => (i === 0 ? "#8fb27a" : i === 5 ? "#5f8256" : "#7a9d6a")); p.rect(wx + 30, 78, 6, 30, (x, y, i) => (i === 0 ? "#8fb27a" : i === 5 ? "#5f8256" : "#7a9d6a"));
        for (let y = 80; y < 108; y += 3) { p.line(wx + 1, y, wx + 4, y, "#4f7048"); p.line(wx + 31, y, wx + 34, y, "#4f7048"); }
        p.rect(wx + 6, 78, 24, 28, WOOD[1]);
        p.rect(wx + 7, 79, 22, 26, (x, y, i, j) => (j < 4 || i < 2 ? "#a8dae6" : (i + j) % 11 === 0 ? "#c8eaf2" : "#6fa7c4"));
        p.rect(wx + 7, 79, 22, 26, (x, y, i, j) => (i === 10 || i === 11 || j === 12 || j === 13 ? WOOD[3] : null));
        p.stamp(wx + 8, 80, ["aaa.", "a...", "a..."], { a: "#ffffff" });
        p.rect(wx + 3, 105, 30, 6, (x, y, i, j) => (j === 0 ? WOOD[4] : j === 5 ? WOOD[1] : i % 6 === 0 ? WOOD[2] : WOOD[3]));
        if (o.vase) { for (let k = 0; k < 9; k++) { const fx = wx + 5 + k * 3, c = [FLW.rosa, FLW.gelb, FLW.blau, FLW.weiss][k % 4]; p.set(fx, 103, LEAF[3]); p.set(fx + 1, 104, LEAF[4]); p.stamp(fx - 1, 100 - (k % 2), [".a.", "aba", ".a."], { a: c[1], b: "#f7d46e" }); } }
        else for (let k = 0; k < 9; k++) { p.set(wx + 5 + k * 3, 104, LEAF[4]); p.set(wx + 6 + k * 3, 103, LEAF[3]); }
      };
      win(16); win(108);
      // Tür mit Bogen, Fensterchen, Klinke, Stufen, Laterne
      p.rect(66, 88, 26, 42, WOOD[1]); p.ell(cx, 89, 13, 9, WOOD[1]);
      p.rect(68, 90, 22, 40, (x, y, i) => (i % 5 === 0 ? WOOD[2] : i % 5 === 4 ? WOOD[3] : WOOD[4])); p.ell(cx, 90, 11, 7, (x, y) => (y < 90 ? ((x - 68) % 5 === 0 ? WOOD[2] : WOOD[4]) : null));
      p.rect(73, 95, 12, 9, "#f6d68a"); p.line(cx, 95, cx, 103, WOOD[2]); p.line(73, 99, 84, 99, WOOD[2]); p.rect(84, 110, 2, 3, "#f2c84a");
      p.rect(62, 130, 34, 3, (x, y, i, j) => (j === 0 ? STONE[5] : STONE[3])); p.rect(59, 133, 40, 3, (x, y, i, j) => (j === 0 ? STONE[4] : STONE[2]));
      p.rect(96, 88, 3, 7, "#3e3a3a"); p.rect(94, 90, 7, 7, o.lights ? "#ffe39a" : "#f6e3b0"); p.set(97, 93, "#fff6d0"); p.rect(93, 89, 9, 2, "#2e2a2e");
      [[x0 - 2], [x1 + 1]].forEach(([rx]) => { for (let y = 78; y < 126; y++) if (h2(rx, y, 2) < 0.7) p.set(rx + Math.round(Math.sin(y * 0.7)), y, y % 3 ? LEAF[3] : LEAF[4]); for (let y = 80; y < 124; y += 8) p.stamp(rx - 1, y, [".a.", "aba", ".a."], { a: "#e46a7c", b: "#ffb0bf" }); });
      // Dach
      const roofTop = 8, eave = 74;
      for (let y = roofTop; y < eave; y++) { const k = (y - roofTop) / (eave - roofTop), half = 24 + k * 56; for (let x = Math.round(cx - half); x < cx + half; x++) { const row = Math.floor((y - roofTop) / 6), fy = (y - roofTop) % 6, sx = (x + (row % 2) * 5) % 10; let c = fy === 5 ? ROOF[1] : fy === 0 ? ROOF[4] : sx === 0 ? ROOF[2] : x < cx - half + 5 ? ROOF[4] : x > cx + half - 6 ? ROOF[2] : ROOF[3]; if (fy > 0 && fy < 5 && h2(x >> 3, row, 6) < 0.12) c = ROOF[2]; if (fy === 1 && sx > 2 && sx < 6 && h2(x >> 2, row, 7) < 0.3) c = ROOF[5]; p.set(x, y, c); } }
      p.rect(18, eave, 122, 3, (x, y, i, j) => (j === 0 ? ROOF[1] : j === 1 ? WOOD[2] : WOOD[1]));
      p.rect(110, 2, 15, 26, (x, y, i, j) => (j < 2 ? STONE[5] : j % 5 === 2 ? STONE[2] : i < 3 ? STONE[4] : STONE[3])); p.rect(109, 0, 17, 3, STONE[2]);
      p.ell(cx, 38, 9, 9, WOOD[2]); p.ell(cx, 38, 7, 7, (x, y, dx, dy) => (dx + dy < -0.3 ? "#a8dae6" : "#6fa7c4")); p.line(cx - 7, 38, cx + 7, 38, WOOD[3]); p.line(cx, 31, cx, 45, WOOD[3]);
      if (o.lights) { for (let k = 0; k < 20; k++) { const x = 18 + k * 6.3, y = 80 + Math.round(Math.sin((k / 19) * Math.PI) * 5); p.set(x, y - 1, LN); p.stamp(x - 1, y, [".a.", "aba"], { a: ["#ffd26a", "#ff9ab0", "#9fd0ff"][k % 3], b: "#fff8d0" }); } }
      p.outline(LN);
      const night = new Pt(W, H);
      [16, 108].forEach((wx) => night.rect(wx + 7, 79, 22, 26, (x, y, i, j) => (i === 10 || i === 11 || j === 12 || j === 13 ? null : j < 4 ? "#fff2b0" : "#ffd77a")));
      night.rect(73, 95, 12, 9, "#ffe9a8"); night.ell(cx, 38, 7, 7, "#ffd77a"); night.rect(94, 90, 7, 7, "#fff2b0");
      return { c: p.canvas(), night: night.canvas(), w: W, h: H, ax: cx, ay: 138 };
    });
  }
  // Rauch aus dem Schornstein (eigene kleine Animation)
  function smoke() { return memo("smoke", () => frames([0, 1, 2, 3].map((f) => { const p = new Pt(16, 26); [0, 1, 2].forEach((k) => { const t = (f / 4 + k / 3) % 1, y = 22 - t * 20, x = 7 + Math.sin(t * 6) * 2, r = 2 + t * 3; if (t > 0.08) p.ell(x, y, r, r * 0.85, (xx, yy, dx, dy) => (dx + dy < -0.3 ? "#ffffff" : "#e4e0ea")); }); p.outline("#a8a3b5"); return p; }), 8, 25)); }

  function shed() {
    return memo("shed", () => {
      const W = 78, H = 78, p = new Pt(W, H);
      p.shadow(41, 71, 36, 5);
      planksV(p, 7, 28, 64, 42, 7, WOOD, 3);
      p.rect(23, 38, 32, 32, WOOD[1]); planksV(p, 24, 39, 30, 31, 6, ["#3a2520", "#5a3a2c", "#7a4f37", "#986444", "#b5794f", "#c98d5c"], 9);
      p.line(24, 39, 53, 69, WOOD[1]); p.line(53, 39, 24, 69, WOOD[1]); p.rect(48, 53, 2, 3, "#d8c27a");
      for (let y = 6; y < 30; y++) { const k = (y - 6) / 24, half = 28 + k * 12; for (let x = Math.round(39 - half); x < 39 + half; x++) { const fy = (y - 6) % 5; p.set(x, y, fy === 4 ? "#4f5d73" : fy === 0 ? "#a9b5c9" : x < 39 - half + 4 ? "#9aa7bd" : "#7d8ca5"); } }
      p.rect(3, 28, 72, 2, (x, y, i, j) => (j ? WOOD[1] : "#4f5d73"));
      p.rect(28, 12, 22, 9, WOOD[1]); pixText(p, "WERK", 39, 19, "middle", "#f4e2c4");
      p.line(11, 38, 11, 70, WOOD[3]); p.rect(8, 35, 7, 3, STONE[2]); for (let i = 0; i < 4; i++) p.set(8 + i * 2, 34, STONE[2]);
      p.rect(58, 60, 11, 10, "#7d8ca5"); p.rect(58, 60, 11, 1, "#a9b5c9"); p.line(69, 63, 73, 58, "#7d8ca5"); p.line(57, 61, 55, 65, "#4f5d73");
      p.outline(LN);
      return out(p, 39, 70);
    });
  }
  function barrel() { return memo("barrel", () => { const p = new Pt(18, 24); p.shadow(10, 21, 8, 2); p.rect(2, 3, 14, 18, (x, y, i, j) => (i < 3 ? WOOD[4] : i > 11 ? WOOD[2] : i % 4 === 0 ? WOOD[2] : WOOD[3])); p.ell(9, 3.5, 7, 2.5, (x, y, dx, dy) => (dy < 0 ? "#7fb8c8" : "#5f98aa")); p.rect(2, 7, 14, 2, STONE[2]); p.rect(2, 16, 14, 2, STONE[2]); p.rect(2, 7, 14, 1, STONE[4]); p.rect(2, 16, 14, 1, STONE[4]); p.outline(LN); return out(p, 9, 21); }); }
  function woodpile() {
    return memo("woodpile", () => {
      const p = new Pt(46, 30); p.shadow(24, 26, 21, 3);
      p.rect(2, 4, 3, 22, WOOD[2]); p.rect(41, 4, 3, 22, WOOD[2]); p.rect(1, 3, 44, 3, (x, y, i, j) => (j ? WOOD[2] : WOOD[4]));
      for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - (r % 2); k++) { const cx = 9 + k * 6 + (r % 2) * 3, cy = 24 - r * 5; p.ell(cx, cy, 3, 2.6, (x, y, dx, dy) => (dx * dx + dy * dy < 0.25 ? "#c98653" : dx * dx + dy * dy < 0.55 ? "#e3b07a" : "#a8673f")); p.set(cx, cy, "#8a5530"); }
      p.outline(LN); return out(p, 23, 26);
    });
  }
  // Hochbeet von vorne-oben: Holzkiste, oben Erde mit Furchen, Pflanzen darauf
  function bed(wet, plant, stage) {
    return memo("bed" + wet + plant + stage, () => {
      const W = 52, H = 48, p = new Pt(W, H), top = 24, S = wet ? SOILW : SOIL;
      p.shadow(27, 44, 25, 3);
      // Erde (von oben)
      for (let y = top; y < top + 12; y++) for (let x = 4; x < 48; x++) { const f = (y - top) % 3; let c = f === 0 ? S[3] : f === 1 ? S[2] : S[1]; if (h2(x, y, 4) < 0.1) c = S[3]; p.set(x, y, c); }
      // Rahmen oben
      p.rect(2, top - 2, 48, 2, (x, y, i, j) => (j ? WOOD[3] : WOOD[5])); p.rect(2, top - 2, 2, 16, (x, y, i) => (i ? WOOD[3] : WOOD[4])); p.rect(48, top - 2, 2, 16, WOOD[2]);
      // Vorderwand
      planksH(p, 2, top + 12, 48, 9, 3, WOOD, 4); p.rect(2, top + 12, 48, 1, WOOD[5]);
      [3, 25, 46].forEach((x) => { p.rect(x, top + 13, 2, 8, WOOD[2]); p.set(x, top + 14, "#d8c27a"); });
      if (wet) for (let k = 0; k < 7; k++) p.set(8 + k * 6, top + 4 + (k % 3) * 3, "#7f9fb8");
      // Pflanzen
      if (plant) { const n = plant === "kuerbis" || plant === "sonnenblume" ? 2 : 3; for (let k = 0; k < n; k++) { const cx = Math.round(4 + (44 * (k + 0.5)) / n), base = top + 7; drawPlant(p, plant, stage, cx, base); } }
      p.outline(LN, [SHADOW]);
      return out(p, 26, 44);
    });
  }
  function drawPlant(p, id, st, cx, by) {
    const G = LEAF, leaf = (x, y, dir, c) => { p.set(x, y, c || G[4]); p.set(x + dir, y - 1, c || G[4]); p.set(x + dir * 2, y - 1, G[3]); };
    if (st === 0) { p.rect(cx - 3, by, 7, 2, "#a8705a"); p.rect(cx - 2, by - 1, 5, 1, "#c48a6c"); p.set(cx, by - 1, "#e8d08a"); return; }
    if (st === 1) { p.line(cx, by, cx, by - 3, G[3]); leaf(cx - 1, by - 3, -1); leaf(cx + 1, by - 3, 1); return; }
    const tall = id === "sonnenblume" ? 1.8 : id === "tulpe" || id === "lavendel" ? 1.2 : 1;
    const h = Math.round((st === 2 ? 6 : st === 3 ? 9 : 11) * tall);
    if (id === "kuerbis") { p.line(cx - 8, by, cx + 8, by - 1, G[2]); leaf(cx - 6, by - 2, -1, G[3]); leaf(cx + 5, by - 2, 1); leaf(cx, by - 3, 1); if (st >= 3) { const r = st === 4 ? 5 : 3; p.ell(cx + 1, by - r + 1, r + 1.5, r, (x, y, dx) => (Math.abs(dx) < 0.15 || Math.abs(Math.abs(dx) - 0.55) < 0.12 ? "#c8662c" : dx < -0.3 ? "#f7a85a" : "#ec8a3c")); p.set(cx + 1, by - r * 2 + 1, G[2]); p.set(cx + 2, by - r * 2, G[3]); } return; }
    if (id === "erdbeere") { for (let k = -1; k <= 1; k++) { p.line(cx + k * 3, by, cx + k * 3, by - h + 3, G[3]); p.ell(cx + k * 3.5, by - h + 3, 2.4, 1.6, G[4]); } if (st >= 3) [[-4, -2], [3, -3], [0, -1]].forEach(([dx, dy]) => p.stamp(cx + dx, by + dy, st === 4 ? ["ab", "bb", ".b"] : ["c", "c"], { a: "#ff9a8a", b: "#d9433f", c: "#f4f0dc" })); return; }
    // Stängel mit Blättern
    p.line(cx, by, cx, by - h, G[3]); leaf(cx - 1, by - 2, -1); leaf(cx + 1, by - Math.round(h / 2), 1); if (h > 7) leaf(cx - 1, by - h + 3, -1, G[5]);
    if (st < 3) return;
    const top = by - h;
    if (id === "radieschen") { if (st === 4) { p.ell(cx, by - 1, 2.6, 2.2, (x, y, dx, dy) => (dx + dy < -0.4 ? "#ff8fa6" : "#d93d66")); p.set(cx, by + 1, "#f4e9e0"); } else p.set(cx, by - 1, "#d93d66"); leaf(cx - 2, top + 2, -1, G[5]); leaf(cx + 2, top + 2, 1, G[5]); return; }
    if (id === "karotte") { for (let k = -2; k <= 2; k++) p.line(cx, by - 2, cx + k * 2, top, k % 2 ? G[4] : G[5]); if (st === 4) p.rect(cx - 1, by - 2, 3, 3, (x, y, i) => (i === 0 ? "#ffb86a" : "#f08a2e")); return; }
    if (id === "tulpe") { const c = st === 4 ? ["#a8243a", "#e2425a", "#ff8a9a"] : ["#6f9a6c", "#8fb877", "#b2cf82"]; p.rect(cx - 2, top - 4, 5, 4, (x, y, i, j) => (i === 0 || j === 0 && i !== 2 ? c[2] : i === 4 ? c[0] : c[1])); p.set(cx - 2, top - 5, c[1]); p.set(cx + 2, top - 5, c[1]); p.set(cx, top - 5, c[2]); return; }
    if (id === "lavendel") { for (let k = -1; k <= 1; k++) for (let y = 0; y < (st === 4 ? 6 : 3); y++) p.set(cx + k * 2, top - y, y % 2 ? "#8a6bc8" : st === 4 ? "#b294e8" : "#9fb87a"); return; }
    if (id === "vergissmeinnicht") { [[-3, 0], [2, -1], [0, -3], [-2, -4], [3, -4]].forEach(([dx, dy]) => p.stamp(cx + dx - 1, top + dy, [".a.", "aba", ".a."], { a: st === 4 ? "#7fa8f0" : "#c4d6ff", b: "#f7d46e" })); return; }
    if (id === "sonnenblume") { const r = st === 4 ? 4 : 2.4; for (let a = 0; a < 10; a++) { const an = (a / 10) * Math.PI * 2; p.set(cx + Math.cos(an) * (r + 1), top - 3 + Math.sin(an) * (r + 1), st === 4 ? (a % 2 ? "#f2c84a" : "#e3a62e") : "#b2cf82"); } p.ell(cx + 0.5, top - 2.5, r * 0.7, r * 0.7, st === 4 ? "#6e3f24" : "#8fb877"); return; }
  }

  // ---------- Möbel & Kleinkram ----------
  function bench() {
    return memo("bench", () => {
      const p = new Pt(48, 30); p.shadow(25, 26, 22, 3);
      p.rect(5, 18, 3, 9, WOOD[1]); p.rect(40, 18, 3, 9, WOOD[1]); p.rect(8, 21, 3, 6, WOOD[2]); p.rect(37, 21, 3, 6, WOOD[2]);
      planksH(p, 3, 2, 42, 8, 4, WOOD, 1); p.rect(6, 10, 2, 7, WOOD[2]); p.rect(40, 10, 2, 7, WOOD[2]); // Lehne
      planksH(p, 2, 15, 44, 5, 5, WOOD, 2); p.rect(2, 19, 44, 2, WOOD[2]);
      p.outline(LN); return out(p, 24, 26);
    });
  }
  // Tisch mit Bank (wie in der Vorlage): Buch, Teekanne, Tassen
  function table() {
    return memo("table", () => {
      const p = new Pt(64, 40); p.shadow(33, 36, 29, 3);
      p.rect(6, 22, 3, 12, WOOD[1]); p.rect(55, 22, 3, 12, WOOD[1]);
      planksH(p, 2, 8, 60, 14, 7, WOOD, 3); p.rect(2, 21, 60, 2, WOOD[1]);
      planksH(p, 4, 29, 56, 4, 4, WOOD, 6); p.rect(8, 33, 2, 3, WOOD[1]); p.rect(54, 33, 2, 3, WOOD[1]);
      // Buch
      p.rect(10, 9, 14, 7, "#fbf4e8"); p.line(17, 9, 17, 15, "#cbbfae"); for (let k = 0; k < 3; k++) { p.line(11, 10 + k * 2, 15, 10 + k * 2, "#a49a8c"); p.line(19, 10 + k * 2, 23, 10 + k * 2, "#a49a8c"); }
      // Teekanne, Tasse, Tuch
      p.rect(36, 10, 22, 9, (x, y, i, j) => ((i + j) % 4 === 0 ? "#ffd9e0" : "#fff8f8")); p.ell(44, 10, 5, 4, (x, y, dx, dy) => (dx + dy < -0.3 ? "#ffffff" : "#e4ecf4")); p.rect(43, 5, 3, 2, "#e4ecf4"); p.line(49, 9, 52, 7, "#e4ecf4"); p.ell(53, 14, 2.5, 2, "#ffffff"); p.set(53, 14, "#b0603c");
      p.stamp(28, 4, [".aa.", "abba", ".aa."], { a: "#5aa7c8", b: "#8fd0e8" }); // Vögelchen
      p.outline(LN); return out(p, 32, 36);
    });
  }
  function picnic() {
    return memo("picnic", () => {
      const p = new Pt(62, 38);
      p.poly([[4, 14], [58, 12], [60, 34], [2, 36]], (x, y) => (((x >> 2) + (y >> 2)) % 2 ? "#f6f0ea" : ((x >> 2) % 2 ? "#e0605a" : "#f0a39a")));
      for (let x = 3; x < 59; x += 2) p.set(x, 36 - (x > 40 ? 1 : 0), "#e0605a");
      // Korb
      p.rect(8, 6, 18, 12, (x, y, i, j) => ((i + j) % 3 === 0 ? "#b5774c" : (i % 3 === 0 ? "#8f5a3c" : "#d39568"))); p.rect(8, 6, 18, 2, "#e9b583"); p.line(10, 6, 12, 0, WOOD[2]); p.line(12, 0, 22, 0, WOOD[2]); p.line(22, 0, 24, 6, WOOD[2]);
      p.ell(13, 5, 3, 2, "#f6f0ea"); p.ell(19, 4, 3, 3, "#f7d46e"); p.set(20, 3, "#fff6c8");
      // Teller, Besteck, Glas mit Saft, Blumen
      p.ell(38, 24, 7, 4.5, (x, y, dx, dy) => (dx * dx + dy * dy < 0.4 ? "#ffffff" : "#d8e4ee")); p.line(48, 20, 48, 28, "#a8b4c0"); p.line(50, 20, 50, 28, "#a8b4c0");
      p.rect(28, 10, 6, 8, (x, y, i, j) => (j < 2 ? "#ffffff" : i === 0 ? "#ffe2a0" : "#f6b74a")); p.rect(33, 4, 5, 10, "#d8ecf0"); p.line(35, 1, 35, 5, LEAF[3]); p.stamp(33, 0, [".a.", "aba"], { a: "#ffffff", b: "#f7d46e" });
      p.outline(LN); return out(p, 31, 30);
    });
  }
  function signpost(labels) {
    return memo("sp" + labels.join(), () => {
      const p = new Pt(60, 52); p.shadow(30, 48, 7, 2);
      p.rect(28, 6, 4, 42, (x, y, i) => (i === 0 ? WOOD[4] : i === 3 ? WOOD[1] : WOOD[2])); p.ell(30, 5, 3, 3, WOOD[3]);
      labels.forEach(([t, dir], k) => { const y = 9 + k * 9, x0 = dir > 0 ? 31 : 4, w = 25; p.poly(dir > 0 ? [[x0, y], [x0 + w, y], [x0 + w + 3, y + 3.5], [x0 + w, y + 7], [x0, y + 7]] : [[x0 + w, y], [x0, y], [x0 - 3, y + 3.5], [x0, y + 7], [x0 + w, y + 7]], (xx, yy) => (yy === y ? WOOD[5] : yy === y + 6 ? WOOD[2] : WOOD[4])); p.text = p.text || []; p.text.push([t, x0 + w / 2, y + 6]); });
      p.outline(LN);
      (p.text || []).forEach(([t, x, y]) => pixText(p, t, x, y, "middle", WOOD[0]));
      return out(p, 30, 48);
    });
  }
  function sign(txt) {
    return memo("sign" + txt, () => {
      const p = new Pt(34, 30); p.shadow(17, 27, 6, 2);
      p.rect(15, 14, 4, 14, WOOD[2]); p.rect(2, 2, 30, 15, (x, y, i, j) => (j === 0 ? WOOD[5] : j === 14 ? WOOD[2] : i === 0 ? WOOD[5] : i === 29 ? WOOD[2] : WOOD[4]));
      p.outline(LN); const lines = String(txt).split("·"); lines.forEach((l, k) => pixText(p, l.trim(), 17, lines.length > 1 ? 9 + k * 6 : 12, "middle", WOOD[0]));
      return out(p, 17, 27);
    });
  }
  function mailbox(flag) {
    return memo("mail" + flag, () => {
      const p = new Pt(18, 30); p.shadow(9, 27, 5, 2);
      p.rect(7, 12, 3, 16, WOOD[2]);
      p.rect(2, 4, 13, 9, (x, y, i, j) => (j === 0 ? "#9fb8d6" : i === 12 ? "#4f6a94" : j === 8 ? "#4f6a94" : "#7a96c2")); p.ell(8, 4.5, 6.5, 3, (x, y, dx, dy) => (dy < 0 ? (dx < 0 ? "#b8cde6" : "#9fb8d6") : null));
      p.rect(4, 7, 6, 3, "#5f7ba8"); p.set(6, 8, "#f6f0e8");
      if (flag) { p.rect(14, 0, 2, 8, "#d94b46"); p.rect(16, 0, 2, 3, "#d94b46"); } else p.rect(14, 6, 2, 5, "#b04440");
      p.outline(LN); return out(p, 8, 27);
    });
  }
  function lantern(on) {
    return memo("lant" + on, () => {
      const p = new Pt(12, 34); p.shadow(6, 31, 4, 1.5);
      p.rect(5, 10, 2, 21, "#4a4448"); p.rect(4, 29, 4, 2, "#4a4448");
      p.rect(2, 2, 8, 9, "#4a4448"); p.rect(3, 4, 6, 6, on ? "#ffe08a" : "#f2e6c8"); if (on) p.set(5, 6, "#fff8d8"); p.rect(1, 1, 10, 2, "#2e2a2e");
      p.outline(LN); return out(p, 6, 31);
    });
  }
  function clothesline() {
    return memo("cl", () => frames([0, 1].map((f) => {
      const p = new Pt(76, 44); p.shadow(6, 41, 3, 1); p.shadow(70, 41, 3, 1);
      p.rect(4, 6, 3, 36, WOOD[2]); p.rect(69, 6, 3, 36, WOOD[2]); p.rect(2, 5, 7, 2, WOOD[3]); p.rect(67, 5, 7, 2, WOOD[3]);
      for (let x = 7; x < 69; x++) p.set(x, 8 + Math.round(Math.sin(((x - 7) / 62) * Math.PI) * 3), "#d8d0c8");
      const sway = f ? 1 : 0;
      const cloth = (x, w, h, col) => { const y = 9 + Math.round(Math.sin(((x - 7) / 62) * Math.PI) * 3); p.rect(x + sway, y, w, h, (xx, yy, i, j) => (j === h - 1 ? col[0] : i === 0 ? col[2] : col[1])); p.set(x + 1, y - 1, WOOD[3]); p.set(x + w - 2, y - 1, WOOD[3]); };
      cloth(12, 10, 11, ["#5f7ba8", "#7f9be0", "#a8c0f0"]); p.rect(12 + sway, 22, 3, 4, "#7f9be0"); p.rect(19 + sway, 22, 3, 4, "#7f9be0");
      cloth(28, 9, 13, ["#c2647a", "#f08aa0", "#ffc0cf"]); cloth(42, 5, 9, ["#c89a3a", "#f2c84a", "#fff0a0"]); cloth(52, 11, 12, ["#bcb4ae", "#f4f0ea", "#ffffff"]);
      p.outline(LN); return p;
    }), 38, 41));
  }
  function stringLights(wArt) { return memo("sl" + wArt, () => frames([0, 1].map((f) => { const p = new Pt(wArt, 14); for (let x = 0; x < wArt; x++) p.set(x, 3 + Math.round(Math.sin((x / wArt) * Math.PI) * 5), "#4a4448"); for (let x = 3; x < wArt - 2; x += 6) { const y = 4 + Math.round(Math.sin((x / wArt) * Math.PI) * 5), c = ["#ffd26a", "#ff9ab0", "#9fd0ff", "#b8f0a0"][((x / 6) | 0) % 4]; p.stamp(x - 1, y, [".a.", "aba", ".a."], { a: c, b: (((x / 6) | 0) + f) % 2 ? "#fffbe0" : c }); } return p; }), wArt / 2, 13)); }
  function fence(len, gate) {
    return memo("fence" + len + gate, () => {
      const p = new Pt(len, 24);
      for (let x = 1; x < len - 1; x += 7) { p.rect(x, 4, 4, 18, (xx, yy, i) => (i === 0 ? WHITE[4] : i === 3 ? WHITE[2] : WHITE[3])); p.set(x + 1, 3, WHITE[3]); p.set(x + 2, 3, WHITE[3]); p.set(x + 1, 2, WHITE[4]); }
      p.rect(0, 9, len, 2, WHITE[2]); p.rect(0, 16, len, 2, WHITE[2]);
      p.outline("#5d5560"); return out(p, len / 2, 22);
    });
  }
  function gate() {
    return memo("gate", () => {
      const p = new Pt(52, 34); p.shadow(26, 31, 24, 2);
      p.rect(1, 4, 5, 28, (x, y, i) => (i === 0 ? WOOD[4] : i === 4 ? WOOD[1] : WOOD[2])); p.rect(46, 4, 5, 28, (x, y, i) => (i === 0 ? WOOD[4] : i === 4 ? WOOD[1] : WOOD[2]));
      for (let x = 7; x < 45; x += 5) p.rect(x, 9, 3, 21, (xx, yy, i) => (i === 0 ? WHITE[4] : i === 2 ? WHITE[2] : WHITE[3]));
      p.rect(6, 12, 40, 2, WHITE[2]); p.rect(6, 24, 40, 2, WHITE[2]); p.line(8, 24, 44, 13, WHITE[2]);
      p.rect(22, 16, 8, 6, "#8a8a92"); p.rect(24, 14, 4, 3, "#5d5d66"); p.set(26, 19, LN);
      p.outline(LN); return out(p, 26, 31);
    });
  }
  function beehive() { return memo("hive", () => { const p = new Pt(20, 28); p.shadow(10, 25, 9, 2); p.rect(3, 22, 3, 4, WOOD[1]); p.rect(14, 22, 3, 4, WOOD[1]); [0, 1, 2].forEach((k) => p.rect(2, 6 + k * 5.5, 16, 5, (x, y, i, j) => (j === 0 ? "#fbe6a8" : j === 4 ? "#c8962e" : i > 13 ? "#d8a83e" : "#f2c84a"))); p.rect(1, 2, 18, 4, (x, y, i, j) => (j === 0 ? ROOF[4] : ROOF[2])); p.rect(8, 19, 4, 2, "#5a3a26"); p.outline(LN); return out(p, 10, 25); }); }
  function tent() {
    return memo("tent", () => {
      const p = new Pt(64, 46); p.shadow(32, 42, 30, 3);
      p.poly([[32, 2], [62, 42], [2, 42]], (x, y) => (x < 32 - (y - 2) * 0.35 ? "#f6b8c6" : x < 32 ? "#e892a8" : "#d27a92"));
      p.poly([[32, 14], [44, 42], [20, 42]], "#6e3f4a"); p.poly([[32, 16], [40, 42], [32, 42]], "#8a4f5c");
      p.line(32, 2, 32, 42, "#b05a78"); p.line(32, 0, 32, 3, WOOD[2]); p.stamp(33, 0, ["aa", "a."], { a: "#f7d46e" });
      p.outline(LN); return out(p, 32, 42);
    });
  }
  function campfire(lit) {
    const base = (p) => { [[4, 15], [9, 17], [15, 18], [21, 17], [26, 15], [7, 12], [24, 12]].forEach(([x, y]) => p.ell(x, y, 3, 2.2, (xx, yy, dx, dy) => (dy < 0 ? STONE[4] : STONE[2]))); p.line(7, 14, 23, 9, WOOD[2]); p.line(8, 10, 23, 15, WOOD[1]); p.line(8, 9, 22, 14, WOOD[3]); };
    if (!lit) return memo("fire0", () => { const p = new Pt(30, 22); base(p); p.outline(LN); return out(p, 15, 18); });
    return memo("fire1", () => frames([0, 1, 2].map((f) => { const p = new Pt(30, 22); base(p); const hgt = [9, 11, 10][f]; p.poly([[15, 13 - hgt], [21, 12], [18, 15], [12, 15], [9, 12]], "#ff8e5a"); p.poly([[15 + (f - 1), 14 - hgt * 0.65], [18, 13], [12, 13]], "#f6c65b"); p.set(15, 12, "#fff6c8"); if (f === 1) p.set(19, 2, "#f6c65b"); p.outline(LN); return p; }), 15, 18));
  }
  function log(len) { return memo("log" + len, () => { const p = new Pt(len, 14); p.shadow(len / 2, 11, len / 2 - 2, 2); p.rect(3, 3, len - 8, 8, (x, y, i, j) => (j === 0 ? WOOD[4] : j === 7 ? WOOD[1] : (h2(x, y, 3) < 0.12 ? WOOD[2] : WOOD[3]))); p.ell(len - 5, 7, 3, 4, (x, y, dx, dy) => (dx * dx + dy * dy < 0.3 ? "#e3b07a" : "#c98653")); p.set(len - 5, 7, "#a8673f"); p.ell(9, 3, 3, 1.5, LEAF[4]); p.outline(LN); return out(p, len / 2, 11); }); }
  function stump() { return memo("stump", () => { const p = new Pt(20, 16); p.shadow(10, 13, 9, 2); p.rect(3, 5, 14, 8, (x, y, i) => (i < 3 ? WOOD[3] : i > 11 ? WOOD[1] : WOOD[2])); p.ell(10, 5, 7, 2.5, (x, y, dx, dy) => (dx * dx + dy * dy < 0.3 ? "#c98653" : "#e3b07a")); p.set(2, 12, WOOD[2]); p.set(17, 12, WOOD[2]); p.outline(LN); return out(p, 10, 13); }); }
  function dolmen() {
    return memo("dolmen", () => {
      const p = new Pt(64, 44), S = STONE; p.shadow(32, 40, 30, 3);
      const block = (x, y, w, h) => p.rect(x, y, w, h, (xx, yy, i, j) => (j === 0 ? S[5] : i < 2 ? S[4] : i > w - 3 ? S[2] : h2(xx >> 1, yy >> 1, 4) < 0.1 ? S[2] : S[3]));
      block(8, 14, 10, 26); block(46, 14, 10, 26); block(3, 6, 58, 10);
      p.line(20, 9, 26, 12, S[2]); p.line(40, 8, 44, 12, S[2]); p.ell(12, 6, 4, 1.5, LEAF[4]);
      [[13, 26], [51, 22]].forEach(([x, y]) => p.stamp(x - 1, y, [".a.", "aba", ".a."], { a: "#9fd8f0", b: "#ffffff" })); // Glitzersteine
      p.outline(LN); return out(p, 32, 40);
    });
  }
  function ruinwall() { return memo("ruin", () => { const p = new Pt(56, 32), S = STONE; p.shadow(28, 28, 26, 2.5); for (let y = 4; y < 29; y++) for (let x = 2; x < 54; x++) { const top = 4 + Math.round(Math.abs(Math.sin(x * 0.3)) * 8 + (x > 30 ? 6 : 0)); if (y < top) continue; const row = (y - 4) >> 2, bx = (x + (row % 2) * 5) % 10; p.set(x, y, bx === 0 || (y - 4) % 4 === 3 ? S[2] : (y - 4) % 4 === 0 ? S[4] : S[3]); } for (let k = 0; k < 9; k++) p.set(6 + k * 5, 26 - (k % 3) * 3, LEAF[4]); p.outline(LN); return out(p, 28, 28); }); }
  function bramble() {
    return memo("bramble", () => {
      const p = new Pt(80, 44); p.shadow(40, 40, 36, 3);
      const crown = new Pt(80, 44); canopy(crown, [[14, 26, 12], [30, 20, 14], [48, 21, 14], [64, 26, 12], [38, 30, 12]], GREENS.dark, 77, 3, 0.05);
      for (let k = 0; k < 9; k++) { const x = 8 + k * 8, y = 14 + (k % 3) * 7; crown.line(x, y, x + 6, y + 3, "#5a3a3a"); crown.set(x + 2, y, "#d8d0c0"); crown.set(x + 4, y + 4, "#d8d0c0"); crown.set(x + 1, y + 2, "#c84a5a"); }
      crown.outline((n) => dk(n, 0.5));
      const g = p.canvas().getContext("2d"); // zusammensetzen
      const c = p.canvas(), cg = c.getContext("2d"); cg.drawImage(crown.canvas(), 0, 0);
      return { c, w: 80, h: 44, ax: 40, ay: 40 };
    });
  }
  function nest() { return memo("nest", () => { const p = new Pt(20, 10); p.ell(10, 6, 9, 4, (x, y) => ((x + y) % 2 ? WOOD[3] : WOOD[2])); p.ell(10, 4, 6, 2, WOOD[1]); [[7, 3], [10, 2], [13, 3]].forEach(([x, y]) => p.ell(x, y, 1.6, 1.4, "#cfe6f0")); p.outline(LN); return out(p, 10, 9); }); }

  // ---------- Wasser ----------
  function boat() { return memo("boat", () => frames([0, 1].map((f) => { const p = new Pt(50, 22); p.ell(25, 16 + f, 24, 4, "#6fb3bb"); p.poly([[2, 8 + f], [48, 8 + f], [42, 18 + f], [8, 18 + f]], (x, y) => (y === 8 + f ? WOOD[5] : y > 15 + f ? WOOD[1] : WOOD[3])); p.rect(4, 9 + f, 42, 4, WOOD[2]); p.rect(16, 9 + f, 3, 4, WOOD[4]); p.rect(30, 9 + f, 3, 4, WOOD[4]); p.line(36, 6 + f, 46, 2 + f, WOOD[3]); p.outline(LN); return p; }), 25, 16)); }
  function sailboat() { return memo("sail", () => frames([0, 1].map((f) => { const p = new Pt(32, 40); p.poly([[2, 30 + f], [30, 30 + f], [26, 36 + f], [6, 36 + f]], (x, y) => (y > 33 + f ? WOOD[1] : WOOD[3])); p.line(16, 4 + f, 16, 30 + f, WOOD[1]); p.poly([[17, 4 + f], [29, 27 + f], [17, 27 + f]], (x, y) => (x > 24 ? WHITE[3] : WHITE[4])); p.poly([[15, 8 + f], [15, 27 + f], [6, 27 + f]], WHITE[3]); p.rect(17, 2 + f, 5, 3, "#e0605a"); p.outline(LN); return p; }), 16, 34)); }
  function driftlog() { return memo("drift", () => { const p = new Pt(36, 12); p.ell(18, 8, 17, 3, "#6fb3bb"); p.rect(3, 3, 30, 5, (x, y, i, j) => (j === 0 ? WOOD[3] : j === 4 ? WOOD[1] : WOOD[2])); p.ell(33, 5.5, 2, 2.6, "#c98653"); p.outline(LN, ["#6fb3bb"]); return out(p, 18, 8); }); }
  function duck() { return memo("duck", () => frames([0, 1].map((f) => { const p = new Pt(16, 13); p.ell(8, 10, 7, 2, "#6fb3bb"); p.ell(7, 8 - f * 0.5, 6, 3.6, (x, y, dx, dy) => (dy < -0.3 ? "#fbf8f3" : "#e4ddd0")); p.ell(12, 4 - f * 0.5, 2.6, 2.6, "#5f8f5a"); p.rect(14, 4 - f, 2, 1, "#f2a03a"); p.set(12, 3 - f, LN); p.line(3, 6, 6, 7, "#cfc6bc"); p.outline(LN, ["#6fb3bb"]); return p; }), 8, 10)); }
  function turtle() { return memo("turtle", () => { const p = new Pt(20, 12); p.ell(10, 9, 9, 2.5, "#6fb3bb"); p.ell(9, 6, 6, 3.5, (x, y) => ((x + y) % 3 ? "#7a9a5a" : "#5f7f48")); p.ell(16, 6, 2, 1.6, "#9fbf74"); p.set(17, 5, LN); p.outline(LN, ["#6fb3bb"]); return out(p, 10, 8); }); }
  function frog() { return memo("frog", () => frames([0, 1].map((f) => { const p = new Pt(14, 10); p.ell(7, 6, 5, 3.4, (x, y, dx, dy) => (dy < -0.2 ? "#a3cc6e" : "#7cad54")); p.ell(4.5, 3, 1.6, 1.6, "#a3cc6e"); p.ell(9.5, 3, 1.6, 1.6, "#a3cc6e"); p.set(4, 3, f ? "#7cad54" : LN); p.set(9, 3, f ? "#7cad54" : LN); p.set(7, 6, "#f2a0a0"); p.outline("#3f5a2e"); return p; }), 7, 8)); }
  function crab() { return memo("crab", () => frames([0, 1].map((f) => { const p = new Pt(16, 10); p.ell(8, 6, 5, 3, "#ef7a5a"); p.stamp(1, 2 - f, ["aa", "a."], { a: "#e0604a" }); p.stamp(13, 2 - f, ["aa", ".a"], { a: "#e0604a" }); p.set(6, 4, LN); p.set(10, 4, LN); for (let k = 0; k < 3; k++) { p.set(3 + k, 8 + (k + f) % 2, "#c0503a"); p.set(11 + k, 8 + (k + f + 1) % 2, "#c0503a"); } p.outline(LN); return p; }), 8, 9)); }
  function shell(v) { return memo("shell" + v, () => { const p = new Pt(9, 7); p.ell(4.5, 4, 4, 3, (x, y) => (x % 2 ? "#f8d8c8" : "#fbe9dc")); p.set(4, 6, "#e0b8a8"); p.outline("#b08a7a"); return out(p, 4, 6); }); }

  // ---------- Tiere (je Bewegung zwei bis vier Bilder) ----------
  function deer(moving) {
    return memo("deer" + moving, () => frames((moving ? [0, 1, 2, 3] : [0, 1]).map((f) => {
      const p = new Pt(40, 34), B2 = ["#6e4630", "#9a6440", "#c08452", "#e0ac78"]; p.shadow(20, 31, 14, 2);
      const lp = moving ? [[0, 1, 0, -1], [1, 0, -1, 0], [0, -1, 0, 1], [-1, 0, 1, 0]][f] : [0, 0, 0, 0];
      [[10, 0], [14, 1], [25, 2], [29, 3]].forEach(([x, k]) => p.rect(x + lp[k], 20, 3, 11, (xx, yy, i) => (i === 2 ? B2[0] : B2[1])));
      p.ell(20, 17, 12, 6, (x, y, dx, dy) => (dy < -0.4 ? B2[3] : dy > 0.4 ? B2[1] : B2[2])); [[15, 14], [20, 13], [25, 15], [18, 17]].forEach(([x, y]) => p.set(x, y, "#fff4e0"));
      const graze = !moving && f === 1, hx2 = graze ? 33 : 32, hy2 = graze ? 22 : 8;
      p.poly([[27, 14], [31, 14], [hx2 + 1, hy2 + 3], [hx2 - 2, hy2 + 4]], B2[2]); p.ell(hx2 + 2, hy2 + 1, 4, 3, B2[2]); p.set(hx2 + 5, hy2 + 2, LN); p.set(hx2 + 3, hy2, LN);
      p.stamp(hx2 - 1, hy2 - 4, ["a.a", ".a.", ".a."], { a: B2[0] }); p.rect(7, 13, 3, 3, "#fff4e0");
      p.outline(LN); return p;
    }), 20, 31));
  }
  function boar(moving) { return memo("boar" + moving, () => frames((moving ? [0, 1] : [0]).map((f) => { const p = new Pt(34, 24), B2 = ["#3e2e2a", "#5e4638", "#7c604c", "#9a7c62"]; p.shadow(17, 21, 13, 2); [[8, f], [12, -f], [21, f], [25, -f]].forEach(([x, d]) => p.rect(x + d, 15, 3, 6, B2[0])); p.ell(17, 12, 11, 6.5, (x, y, dx, dy) => (dy < -0.4 ? B2[3] : dy > 0.4 ? B2[1] : B2[2])); for (let x = 8; x < 26; x += 2) p.set(x, 6 + (x % 4 ? 0 : 1), B2[0]); p.ell(28, 13, 4, 3.5, B2[2]); p.rect(31, 13, 3, 3, "#d8a090"); p.set(29, 11, LN); p.set(31, 16, "#f4ecd8"); p.outline(LN); return p; }), 17, 21)); }
  function rabbit(moving) { return memo("rab" + moving, () => frames((moving ? [0, 1] : [0, 1]).map((f) => { const p = new Pt(16, 16); p.shadow(8, 14, 5, 1.5); const up = moving && f ? 2 : 0; p.ell(7, 10 - up, 5, 4, (x, y, dx, dy) => (dy < -0.3 ? "#ffffff" : "#ece6e0")); p.ell(11, 7 - up, 3, 3, "#fbf8f3"); p.rect(10, 1 - up + (moving ? 0 : f), 2, 5, "#fbf8f3"); p.rect(12, 2 - up, 2, 4, "#ece6e0"); p.set(11, 3 - up, "#f4b3c0"); p.set(12, 7 - up, LN); p.set(14, 8 - up, "#f4b3c0"); p.ell(2.5, 9 - up, 1.8, 1.8, "#ffffff"); p.outline("#6f6670"); return p; }), 8, 14)); }
  function raccoon(moving) { return memo("rac" + moving, () => frames((moving ? [0, 1] : [0]).map((f) => { const p = new Pt(24, 18), G2 = ["#4a4650", "#6f6a76", "#9a94a0", "#c8c2cc"]; p.shadow(12, 16, 9, 1.5); [[6, f], [9, -f], [15, f], [18, -f]].forEach(([x, d]) => p.rect(x + d, 12, 2, 4, G2[0])); p.ell(12, 10, 8, 4.5, (x, y, dx, dy) => (dy < -0.3 ? G2[3] : G2[2])); p.ell(19, 7, 4, 3.5, G2[3]); p.rect(17, 6, 6, 2, G2[0]); p.set(18, 6, "#ffffff"); p.set(21, 6, "#ffffff"); for (let k = 0; k < 4; k++) p.rect(1 + k * 2, 7 + k % 2, 2, 3, k % 2 ? G2[0] : G2[3]); p.outline(LN); return p; }), 12, 16)); }
  function bird(col) { return memo("bird" + col, () => frames([0, 1].map((f) => { const p = new Pt(10, 9); p.ell(5, 5 - f, 3.6, 2.8, (x, y, dx, dy) => (dy < 0 ? col : dk(col, 0.8))); p.ell(7.5, 3 - f, 2, 2, col); p.set(8, 2 - f, LN); p.set(10, 3 - f, "#f2a03a"); p.set(4, 8, LN); p.set(6, 8, LN); p.outline(LN); return p; }), 5, 8)); }

  // ---------- Brücken und Steg ----------
  // waagerechte Brücke: Bretter quer (senkrechte Fugen), Geländer oben und unten
  function bridgeH(len, ok) {
    return memo("bh" + len + ok, () => {
      const W = len, H = 36, p = new Pt(W, H);
      for (let x = 0; x < W; x++) { const k = x % 6, broken = !ok && x > W * 0.35 && x < W * 0.68; for (let y = 10; y < 30; y++) { if (broken && (h2(x >> 2, y >> 3, 3) < 0.6 || (k > 1 && x % 12 < 8))) continue; let c = k === 0 ? WOOD[2] : k === 5 ? WOOD[3] : WOOD[4]; if (y === 10) c = WOOD[5]; if (y === 29) c = WOOD[1]; if (h2(x, y >> 2, 8) < 0.04) c = WOOD[3]; p.set(x, y, c); } }
      for (let x = 2; x < W - 2; x += 22) { p.rect(x, 2, 3, 10, WOOD[1]); p.rect(x, 26, 3, 9, WOOD[1]); }
      for (let x = 0; x < W; x++) if (ok || x < W * 0.35 || x > W * 0.68) { p.set(x, 3, WOOD[4]); p.set(x, 4, WOOD[2]); p.set(x, 27, WOOD[4]); p.set(x, 28, WOOD[2]); }
      p.outline(LN); return out(p, 0, 20);
    });
  }
  // senkrechte Brücke/Steg: Bretter längs (waagerechte Fugen) wie in der Vorlage, Pfosten als Baumstämme an der Seite
  function bridgeV(len, wd, posts) {
    return memo("bv" + len + wd + posts, () => {
      const W = wd + 8, H = len, p = new Pt(W, H);
      for (let y = 0; y < H; y++) { const k = y % 7; for (let x = 4; x < W - 4; x++) { let c = k === 0 ? WOOD[1] : k === 1 ? WOOD[5] : k === 6 ? WOOD[2] : WOOD[4]; if (k > 1 && k < 6 && h2(x >> 2, y, 11) < 0.08) c = WOOD[3]; if (x === 4) c = WOOD[2]; if (x === W - 5) c = WOOD[2]; p.set(x, y, c); } }
      if (posts) for (let y = 4; y < H; y += 26) [1, W - 5].forEach((x) => { p.rect(x, y, 4, 8, (xx, yy, i) => (i === 0 ? WOOD[4] : i === 3 ? WOOD[1] : WOOD[2])); p.ell(x + 2, y, 2, 1.4, "#e3b07a"); });
      p.outline(LN); return out(p, W / 2, 0);
    });
  }

  // ---------- Pixelschrift 3×5 ----------
  const GLYPH = { A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101", I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111", M: "1000111011101011000110001", N: "110101101101101", O: "010101101101010", P: "110101110100100", Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "1000110001101011010101010", X: "101101010101101", Y: "101101010010010", Z: "111001010100111", "!": "010010010000010", " ": "000000000000000", Ü: "101000101101111", Ä: "101010101111101", Ö: "101010101101010" };
  function pixText(p, str, x, y, anchor, col) {
    const s = String(str).toUpperCase(), gw = (ch) => (GLYPH[ch] || GLYPH[" "]).length / 5, w = [...s].reduce((a, ch) => a + gw(ch) + 1, -1);
    let cx = Math.round(anchor === "middle" ? x - w / 2 : x); const y0 = Math.round(y - 5);
    [...s].forEach((ch) => { const g = GLYPH[ch] || GLYPH[" "], n = g.length / 5; for (let j = 0; j < g.length; j++) if (g[j] === "1") p.set(cx + (j % n), y0 + ((j / n) | 0), col); cx += n + 1; });
  }
  // Schmetterling (zwei Flügelbilder)
  function butterfly(col) { return memo("bf" + col, () => frames([0, 1].map((f) => { const p = new Pt(9, 7); const c = FLW[col] || FLW.rosa; if (!f) { p.stamp(0, 0, ["aa...aa", "aba.aba", ".aaaaa.", "..a.a.."], { a: c[1], b: c[2] }); } else p.stamp(1, 1, [".a...a.", ".aa.aa.", "..aaa.."], { a: c[1] }); p.set(3, 2, LN); p.set(3, 3, LN); p.outline(dk(c[0], 0.7)); return p; }), 4, 6)); }

  window.ART = { Pt, tree, bush, flower, sunflower, lavender, mushroom, stick, reeds, fern, rock, stepStone, lily, house, smoke, shed, barrel, woodpile, bed, bench, table, picnic, signpost, sign, mailbox, lantern, clothesline, stringLights, fence, gate, beehive, tent, campfire, log, stump, dolmen, ruinwall, bramble, nest, boat, sailboat, driftlog, duck, turtle, frog, crab, shell, deer, boar, rabbit, raccoon, bird, bridgeH, bridgeV, butterfly, pixText, FLW, LEAF, WOOD, STONE };
})();
