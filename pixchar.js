// Pixel-Figuren: Mira (rote Haare, weißes Kleid) und Lotte (blonde Zöpfe, Schuluniform).
// Eigene Pixelgrafik, Bild für Bild gezeichnet: 64×56 Kunstpixel, Figur 32×48 in der Mitte, Füße unten.
// Hängt sich an die Begleiter-Schnittstelle aus pets.js (petEl, petPlay, petSVG).
(function () {
  const CW = 64, CH = 56, OX = 16, OY = 8, FPS = 8;
  const C = {
    mira: { name: "Mira", hair: "#b33b35", hairD: "#7c2522", hairL: "#d8604f", skin: "#fcdcb6", skinD: "#efae86", top: "#fdf8f1", topD: "#ded2c6", topDD: "#bcaea2", dress: true, sock: "#3c3641", sockL: "#5a5260", shoe: "#ea9086", shoeD: "#b9645d", eye: "#3d1d16", blush: "#f4a28c", accent: "#d94b46", eyesDefault: "closed" },
    lotte: { name: "Lotte", hair: "#f6d398", hairD: "#dca763", hairL: "#fff1cf", tie: "#f08aa0", skin: "#fcdcb6", skinD: "#efae86", top: "#fdf8f1", topD: "#ded2c6", topDD: "#bcaea2", pin: "#6f92c6", pinD: "#4f6ea2", skirt: "#3e3c4b", skirtL: "#5a5770", sock: "#3e3c4b", sockL: "#5a5770", shoe: "#c4473e", shoeD: "#88302b", eye: "#3f4766", blush: "#f4a28c", accent: "#c8404a", twin: true, eyesDefault: "open" }
  };
  // ---------- Pixelpuffer ----------
  function Buf() { this.c = new Array(CW * CH).fill(null); }
  Buf.prototype.set = function (x, y, col) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= CW || y >= CH || !col) return; this.c[y * CW + x] = col; };
  Buf.prototype.get = function (x, y) { return x < 0 || y < 0 || x >= CW || y >= CH ? null : this.c[y * CW + x]; };
  Buf.prototype.rect = function (x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col); };
  Buf.prototype.ell = function (cx, cy, rx, ry, col, test) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1 && (!test || test(x, y))) this.set(x, y, col); } };
  Buf.prototype.line = function (x0, y0, x1, y1, col, th) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2)), r = (th || 1) / 2;
    for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; if (r <= 0.5) this.set(x, y, col); else for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i * i + j * j <= r * r + 0.3) this.set(x + i, y + j, col); }
  };
  Buf.prototype.stamp = function (x, y, rows, cols) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") this.set(x + i, y + j, cols[ch]); })); };
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const dark = (h, k) => { const [r, g, b] = hx(h); return toHex(r * k + 40 * (1 - k) * 0.6, g * k + 26 * (1 - k) * 0.6, b * k + 30 * (1 - k) * 0.6); };
  // farbiger Umriss: leere Pixel neben Figur bekommen die abgedunkelte Nachbarfarbe
  Buf.prototype.outline = function () {
    const add = [];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      if (this.get(x, y)) continue; let best = null, bl = 999;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.get(x + dx, y + dy); if (n && n !== "#fx") { const [r, g, b] = hx(n), l = r + g + b; if (l < bl) { bl = l; best = n; } } }
      if (best) add.push([x, y, dark(best, 0.42)]);
    }
    add.forEach(([x, y, c]) => this.set(x, y, c));
  };
  Buf.prototype.toCanvas = function () {
    const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH; const g = cv.getContext("2d"), im = g.createImageData(CW, CH);
    this.c.forEach((col, i) => { if (!col) return; const [r, gg, b] = hx(col); im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; });
    g.putImageData(im, 0, 0); return cv;
  };

  // ---------- Teile (Koordinaten der 32×48-Figur, ox/oy = Verschiebung) ----------
  function figure(B, c, v, p) {
    const X = (x) => OX + x + (p.dx || 0), Y = (y) => OY + y + (p.dy || 0);
    const hX = (x) => X(x) + (p.hdx || 0), hY = (y) => Y(y) + (p.hdy || 0);
    const side = v === "side", back = v === "back";
    const sit = !!p.sit;
    // Haare hinten
    if (c.twin) {
      const sw = p.tail || 0;
      if (!side) { [[4.5, -1], [27.5, 1]].forEach(([tx, s]) => { B.ell(hX(tx + sw * s * 0.5), hY(19), 3.6, 7.5, c.hairD); B.ell(hX(tx + sw * s * 0.5) - 0.5 * s, hY(18), 2.6, 6.5, c.hair); B.set(hX(tx + sw * s) , hY(26), c.hair); }); }
      else { B.ell(hX(7 + sw), hY(19), 3.6, 7.5, c.hairD); B.ell(hX(7.5 + sw), hY(18), 2.6, 6.4, c.hair); }
    }
    if (back || side || !c.twin) {
      if (!c.twin) { B.ell(hX(side ? 14.5 : 16), hY(13), 11.5, 10.5, c.hairD); B.rect(hX(side ? 5 : 5), hY(13), side ? 15 : 23, 10, c.hairD); B.ell(hX(side ? 12 : 16), hY(22), side ? 7.5 : 11.5, 2.5, c.hairD); }
      else B.ell(hX(16), hY(13), 11, 10.5, c.hairD);
    }
    // Beine
    const legs = () => {
      if (sit) {
        if (side) { B.rect(X(15), Y(42), 9, 3, c.dress ? c.skin : c.sock); B.rect(X(24), Y(41), 3, 5, c.shoe); B.rect(X(24), Y(45), 3, 1, c.shoeD); }
        else { [[11, -1], [18, 1]].forEach(([lx]) => { B.rect(X(lx), Y(43), 3, 2, c.sock); B.rect(X(lx - 0.5), Y(45), 4, 2, c.shoe); B.rect(X(lx - 0.5), Y(46), 4, 1, c.shoeD); }); }
        return;
      }
      const L = p.legL || { dx: 0, dy: 0 }, R = p.legR || { dx: 0, dy: 0 };
      const one = (lx, q, col) => {
        const top = 35, x = lx + (q.dx || 0), lift = q.dy || 0;
        B.rect(X(x), Y(top), 3, 5 - lift, c.dress ? c.skin : c.sock); if (!c.dress) B.rect(X(x), Y(top + 1), 3, 2 - Math.min(1, lift), c.skin);
        B.rect(X(x), Y(40 - lift), 3, 5, c.sock); B.set(X(x), Y(40 - lift), c.sockL);
        B.rect(X(x - (side ? 0 : 0.5)), Y(45 - lift), side ? 4 : 4, 2, col || c.shoe); B.rect(X(x - (side ? 0 : 0.5)), Y(46 - lift), side ? 4 : 4, 1, c.shoeD);
      };
      if (side) { one(14.5, L, dark(c.shoe, 0.85)); one(15.5, R); } else { one(12, L); one(17, R); }
    };
    legs();
    // Arme hinter dem Körper (Seite: der hintere Arm)
    // Arm: Ärmel mit dunklerer Kante, darin hell, Hand in Hautfarbe
    const arm = (sx, sy, h, col, front) => {
      B.line(X(sx), Y(sy), X(h[0]), Y(h[1]), front ? c.topDD : dark(c.topDD, 0.85), 4);
      B.line(X(sx), Y(sy), X(h[0] + (sx < h[0] ? -0.6 : 0.6) * 0), Y(h[1] - 1), front ? col : c.topD, 2);
      B.ell(X(h[0]) + 0.5, Y(h[1]) + 0.5, 1.7, 1.7, c.skinD); B.ell(X(h[0]) + 0.5, Y(h[1]) + 0.2, 1.2, 1.2, c.skin);
    };
    if (side) arm(15, 25, p.handB || [14, 32], c.topD, false);
    // Körper
    const by = sit ? 2 : 0;
    if (c.dress) {
      for (let y = 24; y <= 36; y++) { const hw = (side ? 3.4 : 4.2) + (y - 24) * (side ? 0.38 : 0.46), cx = side ? 16 : 16; for (let x = Math.floor(cx - hw); x < cx + hw; x++) B.set(X(x), Y(y + by), x > cx + hw - 3 ? c.topD : c.top); }
      for (let x = 6; x < 26; x++) if (B.get(X(x), Y(36 + by)) === c.top || B.get(X(x), Y(36 + by)) === c.topD) B.set(X(x), Y(36 + by), c.topDD);
      if (!back) { B.set(X(side ? 19 : 15), Y(25 + by), c.accent); B.set(X(side ? 20 : 16), Y(25 + by), c.accent); B.set(X(side ? 19 : 16), Y(26 + by), dark(c.accent, 0.7)); }
      if (!side) for (const fx of [12, 16, 20]) B.set(X(fx), Y(33 + by), c.topD);
    } else {
      for (let y = 24; y <= 29; y++) { const hw = side ? 3.6 : 4.8; for (let x = Math.floor(16 - hw); x < 16 + hw; x++) B.set(X(x), Y(y + by), x > 16 + hw - 2 ? c.topD : c.top); }
      for (let y = 30; y <= 36; y++) { const hw = (side ? 3.8 : 5.2) + (y - 30) * (side ? 0.4 : 0.55); for (let x = Math.floor(16 - hw); x < 16 + hw; x++) B.set(X(x), Y(y + by), (x - Math.floor(16 - hw)) % 3 === 2 ? c.skirtL : c.skirt); }
      if (!back) { // Latzkleid und Schleife
        for (let y = 26; y <= 31; y++) { const hw = y < 29 ? (side ? 2 : 3) : side ? 3.8 : 5; for (let x = Math.floor((side ? 17 : 16) - hw); x < (side ? 17 : 16) + hw; x++) B.set(X(x), Y(y + by), x >= (side ? 17 : 16) + hw - 1.5 ? c.pinD : c.pin); }
        if (!side) { B.set(X(13), Y(26 + by), c.pinD); B.set(X(18), Y(26 + by), c.pinD); }
        B.stamp(X(side ? 18 : 14), Y(24 + by), side ? ["aa", ".b"] : ["a.a", ".b.", "a.a"].slice(0, 2), { a: c.accent, b: dark(c.accent, 0.7) });
      } else { B.line(X(12), Y(25 + by), X(15), Y(31 + by), c.pin, 1); B.line(X(20), Y(25 + by), X(17), Y(31 + by), c.pin, 1); }
    }
    // Arme vorne
    if (!side) {
      arm(back ? 20.5 : 11.5, 25.5 + by, p.handL || [9.5, 32 + by], c.dress ? c.top : c.top, true);
      arm(back ? 11.5 : 20.5, 25.5 + by, p.handR || [22.5, 32 + by], c.dress ? c.topD : c.topD, true);
    }
    // Kopf
    if (!back) {
      const fx = side ? 18.5 : 16;
      B.ell(hX(fx), hY(16.5), side ? 7 : 8.2, 7.4, c.skin);
      if (!side) { B.set(hX(9), hY(17), c.skinD); B.set(hX(23), hY(17), c.skinD); }
      face(B, c, side, p, hX, hY);
    }
    // Haare vorne / oben
    const HX = side ? 15 : 16;
    if (back) { B.ell(hX(16), hY(12.5), 11, 10, c.hair); for (let x = 11; x < 21; x++) if (x % 3) B.set(hX(x), hY(5 + Math.abs(x - 16) * 0.25), c.hairL); if (!c.twin) { B.rect(hX(5), hY(12), 23, 10, c.hair); B.ell(hX(16), hY(22), 11.5, 2.2, c.hair); for (const x of [11, 16, 21]) B.line(hX(x), hY(17), hX(x), hY(22), c.hairD, 1); } else { B.line(hX(16), hY(4), hX(16), hY(9), c.hairD, 1); } }
    else {
      B.ell(hX(HX), hY(11), side ? 10 : 10.8, 8.2, c.hair, (x, y) => {
        const lx = x - hX(0), ly = y - hY(0); if (side && lx < 11) return true;
        const fringe = 11 + [0, 1, 2, 1, 0, 1, 2, 2, 1, 0][((lx % 10) + 10) % 10] * 0.6;
        return ly < fringe || lx < (side ? 0 : 8) || lx > (side ? 30 : 23);
      });
      // Seitensträhnen
      if (!side) { B.rect(hX(7), hY(12), 2, c.twin ? 8 : 11, c.hair); B.rect(hX(23), hY(12), 2, c.twin ? 8 : 11, c.hair); if (!c.twin) { B.set(hX(7), hY(23), c.hairD); B.set(hX(24), hY(23), c.hairD); } }
      else { B.rect(hX(6), hY(12), 6, c.twin ? 9 : 11, c.hair); B.rect(hX(12), hY(12), 2, c.twin ? 6 : 9, c.hair); }
      // Glanz
      for (let x = 10; x < 21; x++) if ((x + 1) % 3 !== 0) B.set(hX(x + (side ? -2 : 0)), hY(5 + (x > 15 ? 1 : 0) - (x < 12 ? -1 : 0)), c.hairL);
      if (c.twin) { const t = c.tie; if (!side) { B.rect(hX(6), hY(8), 2, 2, t); B.rect(hX(24), hY(8), 2, 2, t); } else B.rect(hX(7), hY(8), 2, 2, t); }
    }
  }
  function face(B, c, side, p, hX, hY) {
    const eyes = p.eyes || c.eyesDefault, lk = p.look || 0, ey = 17;
    const one = (x) => {
      x += lk;
      if (eyes === "open") { B.rect(hX(x), hY(ey - 1), 2, 3, c.eye); B.set(hX(x + 1), hY(ey - 1), "#ffffff"); B.set(hX(x), hY(ey + 2), dark(c.eye, 0.8)); }
      else if (eyes === "happy") { B.set(hX(x - 0.5), hY(ey + 1), c.eye); B.set(hX(x + 0.5), hY(ey), c.eye); B.set(hX(x + 1.5), hY(ey + 1), c.eye); }
      else if (eyes === "wide") { B.rect(hX(x), hY(ey - 2), 2, 4, c.eye); B.set(hX(x + 1), hY(ey - 2), "#ffffff"); B.set(hX(x), hY(ey), "#ffffff"); }
      else if (eyes === "x") { B.set(hX(x - 0.5), hY(ey - 1), c.eye); B.set(hX(x + 0.5), hY(ey), c.eye); B.set(hX(x - 0.5), hY(ey + 1), c.eye); B.set(hX(x + 1.5), hY(ey), c.eye); }
      else { B.set(hX(x - 0.5), hY(ey), c.eye); B.set(hX(x + 0.5), hY(ey + 1), c.eye); B.set(hX(x + 1.5), hY(ey + 1), c.eye); B.set(hX(x + 2.5), hY(ey), c.eye); } // geschlossen, zufrieden
    };
    if (side) { one(21); B.rect(hX(22), hY(19), 2, 1, c.blush); }
    else { one(11); one(19); B.rect(hX(10), hY(19), 2, 1, c.blush); B.rect(hX(21), hY(19), 2, 1, c.blush); }
    const mx = side ? 24 : 16, my = 20, m = p.mouth || "smile";
    if (m === "smile") { B.set(hX(mx - (side ? 0 : 0.5)), hY(my), dark(c.skin, 0.55)); if (!side) B.set(hX(mx + 0.5), hY(my), dark(c.skin, 0.55)); }
    else if (m === "open") { B.rect(hX(mx - (side ? 0 : 1)), hY(my), side ? 1 : 2, 2, "#b5534f"); B.set(hX(mx - (side ? 0 : 0.5)), hY(my + 1), "#f08f8f"); }
    else if (m === "o") { B.rect(hX(mx - (side ? 0 : 0.5)), hY(my), 1, 2, "#8a3b3a"); }
    else if (m === "sad") { B.set(hX(mx - 1), hY(my + 1), dark(c.skin, 0.55)); B.set(hX(mx), hY(my), dark(c.skin, 0.55)); B.set(hX(mx + 1), hY(my + 1), dark(c.skin, 0.55)); }
    else if (m === "chew") { B.set(hX(mx - 1), hY(my), dark(c.skin, 0.55)); B.set(hX(mx + 1), hY(my), dark(c.skin, 0.55)); B.set(hX(mx), hY(my + 1), dark(c.skin, 0.55)); }
  }
  // ---------- Effekte (eigene Umrisse) ----------
  const FX = {
    heart: (B, x, y) => B.stamp(x, y, [".a.a.", "abbba", "abbba", ".aba.", "..a.."], { a: "#b0465c", b: "#f27f98" }),
    z: (B, x, y, s) => B.stamp(x, y, s ? ["aaaa", "..a.", ".a..", "aaaa"] : ["aaa", ".a.", "aaa"], { a: "#5a5a8a" }),
    note: (B, x, y) => B.stamp(x, y, [".aaa", ".a.a", ".a.a", "aa.a", "aaaa", "aa.."], { a: "#4e3f35" }),
    q: (B, x, y) => B.stamp(x, y, [".ooooo.", "obbbbbo", "obaaabo", "obbbabo", "obbabbo", "obbbbbo", "obbabbo", ".ooooo."], { a: "#4e3f35", b: "#fdf8f1", o: "#8a7a70" }),
    tear: (B, x, y) => B.stamp(x, y, ["a", "b"], { a: "#9fd0f0", b: "#6fa8d8" }),
    spark: (B, x, y) => B.stamp(x, y, [".a.", "aba", ".a."], { a: "#f7c84e", b: "#fff6c8" }),
    drop: (B, x, y) => B.stamp(x, y, [".a.", "aba", ".a."], { a: "#9fd0f0", b: "#e8f6ff" })
  };

  // ---------- Bewegungen ----------
  const sn = Math.sin, PI = Math.PI;
  function pose(id, a, t, blink) {
    const c = C[id], p = { eyes: blink ? (c.eyesDefault === "open" ? "closed" : "closed") : null, fx: [] };
    const f = Math.floor(t * FPS), cyc = (n) => f % n;
    const breathe = () => { const k = cyc(16); p.dy = k >= 8 && k < 14 ? 1 : 0; p.hdy = 0; p.tail = k >= 6 && k < 12 ? 1 : 0; };
    if (a === "idle" || a === "side") {
      breathe();
      // ab und zu etwas Eigenes: Mira summt, Lotte schwingt die Zöpfe
      const k = Math.floor(t / 7) % 3, u = t % 7;
      if (t > 3 && u > 4.6 && u < 6.4) {
        if (id === "mira") { p.eyes = "closed"; p.mouth = "o"; p.hdx = cyc(8) < 4 ? -1 : 0; if (u > 5) p.fx.push(["note", 44, 6 - Math.floor((u - 5) * 6)]); }
        else { p.tail = cyc(4) < 2 ? -2 : 2; p.hdx = cyc(8) < 4 ? -1 : 1; p.eyes = "happy"; p.mouth = "open"; }
      }
      if (a === "side") { p.handF = [17, 32]; p.handB = [14, 32]; }
    } else if (a === "walk") {
      const k = cyc(4); // Seite
      const s = [1, 0, -1, 0][k];
      p.legL = { dx: -2 * s, dy: s > 0 ? 1 : 0 }; p.legR = { dx: 2 * s, dy: s < 0 ? 1 : 0 };
      p.dy = k % 2 ? -1 : 0; p.handF = [16 - 3 * s, 32]; p.handB = [14 + 3 * s, 32]; p.tail = -s;
    } else if (a === "walkdown" || a === "walkup") {
      const k = cyc(4), s = [1, 0, -1, 0][k];
      p.legL = { dy: s > 0 ? 2 : 0 }; p.legR = { dy: s < 0 ? 2 : 0 }; p.dy = k % 2 ? -1 : 0;
      p.handL = [9.5, 31 - (s < 0 ? 2 : 0)]; p.handR = [22.5, 31 - (s > 0 ? 2 : 0)]; p.tail = s;
    } else if (a === "wave") {
      const k = cyc(4); p.handR = [27, k < 2 ? 20 : 22]; p.handL = [9.5, 31]; p.eyes = "happy"; p.mouth = "open"; p.hdx = k < 2 ? 0 : 1; p.tail = k < 2 ? 1 : -1;
    } else if (a === "cheer" || a === "hop") {
      const k = cyc(6), up = [0, 3, 5, 5, 3, 0][k];
      p.dy = -up; p.tail = up > 3 ? -2 : 1;
      if (a === "cheer") { p.handL = [5, k % 2 ? 19 : 21]; p.handR = [27, k % 2 ? 21 : 19]; p.eyes = "happy"; p.mouth = "open"; p.fx.push(["spark", 8 + (k * 7) % 40, 4 + (k * 5) % 10]); }
      else { p.handL = [6, 28]; p.handR = [26, 28]; p.mouth = up ? "open" : "smile"; if (!up) p.dy = 1; }
    } else if (a === "dance") {
      const k = cyc(8), s = k < 4 ? -1 : 1;
      p.dx = s; p.hdx = s; p.dy = k % 2 ? -1 : 0; p.handL = [6, s < 0 ? 22 : 28]; p.handR = [26, s > 0 ? 22 : 28]; p.legL = { dy: s < 0 ? 2 : 0 }; p.legR = { dy: s > 0 ? 2 : 0 };
      p.eyes = "happy"; p.mouth = "open"; p.tail = -2 * s; p.fx.push(["note", 4 + (k % 4), 4 - (k % 4)], ["note", 46 - (k % 4), 10 - (k % 4)]);
    } else if (a === "sleep") {
      const k = cyc(16); p.sit = t > 0.5; p.dy = p.sit ? 4 : 0; p.hdy = p.sit ? 1 : 0; p.hdx = p.sit ? 1 : 0;
      p.handL = [12, 33]; p.handR = [20, 33]; p.eyes = "closed"; p.mouth = k < 8 ? "o" : "smile";
      if (t > 1.2) { p.fx.push(["z", 40, 10 - (k % 8) / 2, false]); if (k >= 6) p.fx.push(["z", 44, 4 - (k % 8) / 2, true]); }
    } else if (a === "yawn") {
      const up = t > 0.4 && t < 2.2; p.handL = up ? [2, 24] : [9.5, 32]; p.handR = up ? [30, 24] : [22.5, 32]; p.dy = up ? -1 : 0;
      p.eyes = up || t < 2.8 ? "closed" : null; p.mouth = up ? "open" : "smile";
    } else if (a === "think") {
      breathe(); p.handR = [18, 23]; p.handL = [10, 31]; p.look = 1; p.eyes = blink ? "closed" : "open"; p.mouth = "chew"; p.hdx = 1;
      if (t > 0.5) p.fx.push(["q", 42, 1 + (cyc(8) < 4 ? 0 : 1)]);
    } else if (a === "look") {
      breathe(); const k = Math.floor(t / 0.9) % 4; p.look = [-1, 0, 1, 0][k]; p.hdx = p.look; p.eyes = blink ? "closed" : "open";
    } else if (a === "love") {
      const k = cyc(8); p.handL = [14, 29]; p.handR = [18, 29]; p.dy = k < 4 ? 0 : -1; p.eyes = "happy"; p.mouth = "smile"; p.tail = k < 4 ? 1 : -1;
      p.fx.push(["heart", 8 + (k % 2), 10 - k], ["heart", 42 - (k % 2), 14 - k]);
    } else if (a === "cry") {
      const k = cyc(4); p.handL = [13, 25]; p.handR = [19, 25]; p.dx = k % 2 ? 1 : 0; p.eyes = "x"; p.mouth = k < 2 ? "open" : "sad";
      p.fx.push(["tear", OX + 10, OY + 20 + (k % 4) * 2], ["tear", OX + 22, OY + 21 + ((k + 2) % 4) * 2]);
    } else if (a === "gift") {
      const k = cyc(6); p.handL = [12, 30]; p.handR = [20, 30];
      if (t < 2) { p.eyes = "wide"; p.mouth = "o"; } else { p.eyes = "happy"; p.mouth = "open"; p.dy = [0, -2, -3, -2, 0, 0][k]; p.fx.push(["spark", 10 + k * 4, 6], ["spark", 40 - k * 3, 10]); }
    } else if (a === "fish") {
      // Seite: auswerfen, warten, Biss, einholen, Fisch zeigen
      p.rod = true; p.handF = [21, 30]; p.handB = [19, 30];
      if (t < 0.5) { p.rodTip = [12, 8]; p.bob = null; }
      else if (t < 5.2) { p.rodTip = [36, 12]; p.bob = [46, 45 + (cyc(8) < 4 ? 0 : 1)]; p.eyes = blink ? "closed" : "open"; }
      else if (t < 5.6) { p.rodTip = [36, 14]; p.bob = [46, 47]; p.eyes = "wide"; p.mouth = "o"; p.fx.push(["drop", 44, 40]); }
      else if (t < 6.2) { p.rodTip = [26, 4]; p.fish = [30, 14 + cyc(2)]; p.eyes = "happy"; p.mouth = "open"; }
      else { p.rod = false; p.handF = [24, 22]; p.fish = [25, 14 + cyc(2)]; p.eyes = "happy"; p.mouth = "open"; p.dy = cyc(4) < 2 ? -1 : 0; p.fx.push(["spark", 36, 6 + cyc(3)]); }
    } else if (a === "camp") {
      p.sit = t > 0.4; p.dy = p.sit ? 4 : 0; p.stick = t > 0.8; p.handF = [22, 30]; p.handB = [20, 31];
      const toast = Math.min(1, Math.max(0, (t - 1.5) / 4.5));
      p.mm = t < 7.4 ? (toast < 0.5 ? "#fffaf0" : toast < 0.85 ? "#f2d199" : "#d79b5a") : null;
      if (t > 6.4 && t < 8.2) { p.stickEnd = [29, 20]; p.handF = [21, 27]; p.mouth = t > 7.4 ? (cyc(2) ? "chew" : "smile") : "o"; p.eyes = "happy"; }
      else p.stickEnd = [40, 31 + (cyc(8) < 4 ? 0 : 1)];
      if (t > 7.6) { p.eyes = "happy"; p.fx.push(["heart", 40, 8 - (cyc(8) % 8)]); }
    } else breathe();
    return p;
  }

  function render(id, view, a, t, blink) {
    const c = C[id], p = pose(id, a, t, blink), B = new Buf();
    if (view === "side" && (p.handF || p.handB)) p.handB = p.handB || [14, 32];
    figure(B, c, view, p);
    if (view === "side") {
      // vorderer Arm, Angel, Stock
      const by = p.sit ? 2 : 0, hf = p.handF || [17, 32];
      if (p.rod) { const tip = p.rodTip; B.line(OX + hf[0], OY + hf[1] + (p.dy || 0), OX + tip[0], OY + tip[1], "#8a5a3c", 1); }
      if (p.stick) { const e = p.stickEnd; B.line(OX + hf[0], OY + hf[1] + (p.dy || 0), OX + e[0], OY + e[1], "#9a6a48", 1); if (p.mm) B.rect(OX + e[0] - 1, OY + e[1] - 2, 3, 3, p.mm); }
      const c0 = C[id], ax = OX + 16 + (p.dx || 0), ay = OY + 25 + (p.dy || 0) + by, hx2 = OX + hf[0], hy2 = OY + hf[1] + (p.dy || 0);
      B.line(ax, ay, hx2, hy2, c0.topDD, 4); B.line(ax, ay, hx2, hy2 - 1, c0.top, 2); B.ell(hx2 + 0.5, hy2 + 0.5, 1.7, 1.7, c0.skinD); B.ell(hx2 + 0.5, hy2 + 0.2, 1.2, 1.2, c0.skin);
      if (p.fish) B.stamp(OX + p.fish[0] - 3, OY + p.fish[1] - 2, [".aa..b", "aaaaab", "acaaa.", ".aa..b"], { a: "#ff9a6b", b: "#e0704a", c: "#4e3f35" });
    }
    B.outline();
    if (view === "side" && p.rod && p.bob) { const tip = p.rodTip; B.line(OX + tip[0], OY + tip[1], OX + p.bob[0], OY + p.bob[1] - 1, "#e8e2d8", 1); B.stamp(OX + p.bob[0] - 1, OY + p.bob[1] - 1, ["aa", "bb"], { a: "#e8505a", b: "#fdf8f1" }); }
    for (const [k, x, y, s] of p.fx) FX[k](B, Math.round(x), Math.round(y), s);
    return B.toCanvas();
  }

  // ---------- Anbindung an die Begleiter ----------
  const ids = Object.keys(C);
  const cache = new Map();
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
  function loop(now) {
    const T = now / 1000;
    document.querySelectorAll(".pet.pix").forEach((el) => {
      const cv = el.querySelector("canvas.pxc"); if (!cv || el.offsetParent === null) return;
      if (el._anim == null) { const m = el.className.match(/\ba-([a-z]+)/); el._anim = m ? m[1] : "idle"; el._t0 = T - Math.random() * 3; }
      if (el._blinkAt == null) el._blinkAt = T + 1 + Math.random() * 3;
      if (T > el._blinkAt + 0.14) el._blinkAt = T + 2.4 + Math.random() * 3.5;
      const blink = T > el._blinkAt, a = el._anim, t = T - el._t0, view = viewOf(a);
      const tq = Math.floor(t * FPS) / FPS, key = el.dataset.pet + "|" + view + "|" + a + "|" + (a === "idle" || a === "side" || a === "think" || a === "look" ? (tq % 21).toFixed(3) : tq.toFixed(3)) + "|" + (blink ? 1 : 0);
      if (el._key === key) return; el._key = key;
      let fr = cache.get(key); if (!fr) { fr = render(el.dataset.pet, view, a, a === "idle" || a === "side" || a === "think" || a === "look" ? tq % 21 : tq, blink); if (cache.size > 900) cache.clear(); cache.set(key, fr); }
      const g = cv.getContext("2d"); g.clearRect(0, 0, CW, CH); g.drawImage(fr, 0, 0);
    });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.PIXCHAR = { render, C, CW, CH };
})();
