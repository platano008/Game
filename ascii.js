// ASCII-Animation: ein rotierendes 3D-Benzolmolekül (C6H6) aus Zeichen,
// mit Licht, Tiefe und funkelnden Hintergrund-Punkten. Füllt seinen Container.
(function () {
  const RAMP = ".,-~:;=!*#$@";

  // ---- Molekül-Modell (einmal berechnen) ----
  const pts = []; // [x,y,z,nx,ny,nz]
  function sphere(cx, cy, cz, r, nT, nP) {
    for (let i = 0; i < nT; i++) {
      const t = (i / nT) * Math.PI * 2;
      for (let j = 1; j < nP; j++) {
        const p = (j / nP) * Math.PI;
        const nx = Math.sin(p) * Math.cos(t), ny = Math.cos(p), nz = Math.sin(p) * Math.sin(t);
        pts.push([cx + r * nx, cy + r * ny, cz + r * nz, nx, ny, nz]);
      }
    }
  }
  function bond(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(d[0], d[1], d[2]), u = d.map((v) => v / L);
    let v = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const wl = Math.hypot(w[0], w[1], w[2]); w = w.map((x) => x / wl);
    v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const steps = Math.max(12, Math.round(L * 40));
    for (let s = 0; s <= steps; s++) {
      const k = s / steps;
      for (let q = 0; q < 10; q++) {
        const ang = (q / 10) * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
        const n = [v[0] * c + w[0] * sn, v[1] * c + w[1] * sn, v[2] * c + w[2] * sn];
        pts.push([a[0] + d[0] * k + n[0] * r, a[1] + d[1] * k + n[1] * r, a[2] + d[2] * k + n[2] * r, n[0], n[1], n[2]]);
      }
    }
  }
  const C = [], H = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    C.push([Math.cos(a), Math.sin(a), 0]);
    H.push([Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0]);
  }
  C.forEach((c) => sphere(c[0], c[1], c[2], 0.3, 44, 22));
  H.forEach((h) => sphere(h[0], h[1], h[2], 0.18, 30, 15));
  for (let i = 0; i < 6; i++) {
    const a = C[i], b = C[(i + 1) % 6];
    bond(a, b, 0.07);
    if (i % 2 === 0) bond([a[0] * 0.78, a[1] * 0.78, 0], [b[0] * 0.78, b[1] * 0.78, 0], 0.05); // Doppelbindung
    bond(C[i], H[i], 0.06);
  }

  function measure(pre) {
    const s = document.createElement("span");
    s.textContent = "MMMMMMMMMM";
    pre.textContent = "";
    pre.appendChild(s);
    const r = s.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(pre).lineHeight);
    pre.removeChild(s);
    return { cw: r.width / 10 || 7, ch: lh || r.height || 12 };
  }

  window.moleculeArt = function (pre, opts) {
    const o = Object.assign({ scale: 0.9, stars: true }, opts || {});
    const box = pre.parentElement;
    let cols = 40, rows = 20, cw = 7, ch = 12, stars = [];
    function fit() {
      const m = measure(pre); cw = m.cw; ch = m.ch;
      const r = box.getBoundingClientRect();
      cols = Math.max(10, Math.floor(r.width / cw));
      rows = Math.max(6, Math.floor(r.height / ch));
      stars = [];
      const n = o.stars ? Math.round(cols * rows * 0.012) : 0;
      for (let i = 0; i < n; i++) stars.push([Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), Math.random() * 6.28]);
    }
    function frame(t) {
      const out = new Array(cols * rows).fill(" ");
      const zb = new Float32Array(cols * rows);
      for (const s of stars) {
        const v = Math.sin(t * 1.3 + s[2]);
        if (v > 0.2) out[s[1] * cols + s[0]] = v > 0.85 ? "+" : v > 0.55 ? "·" : ".";
      }
      const A = 0.8 + 0.38 * Math.sin(t * 0.37), B = 0.32 * Math.sin(t * 0.23), Cz = t * 0.55;
      const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B), cC = Math.cos(Cz), sC = Math.sin(Cz);
      const K2 = 6, aspect = ch / cw;
      const K1 = (Math.min(rows, cols / aspect) * o.scale * K2) / (2 * 2.25);
      const L0 = 0, L1 = 0.6, L2 = -0.8;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const x1 = p[0] * cC - p[1] * sC, y1 = p[0] * sC + p[1] * cC;
        const y2 = y1 * cA - p[2] * sA, z2 = y1 * sA + p[2] * cA;
        const x3 = x1 * cB + z2 * sB, z3 = -x1 * sB + z2 * cB;
        const ooz = 1 / (z3 + K2);
        const xp = Math.floor(cols / 2 + K1 * ooz * x3 * aspect);
        const yp = Math.floor(rows / 2 - K1 * ooz * y2);
        if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;
        const idx = yp * cols + xp;
        if (ooz <= zb[idx]) continue;
        zb[idx] = ooz;
        const nx1 = p[3] * cC - p[4] * sC, ny1 = p[3] * sC + p[4] * cC;
        const ny2 = ny1 * cA - p[5] * sA, nz2 = ny1 * sA + p[5] * cA;
        const nx3 = nx1 * cB + nz2 * sB, nz3 = -nx1 * sB + nz2 * cB;
        const lum = nx3 * L0 + ny2 * L1 + nz3 * L2;
        out[idx] = RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor((lum * 0.5 + 0.5) * RAMP.length)))];
      }
      let s = "";
      for (let r = 0; r < rows; r++) s += out.slice(r * cols, (r + 1) * cols).join("") + "\n";
      pre.textContent = s;
    }
    fit();
    const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = 0.6;
    frame(t);
    if (window.ResizeObserver) new ResizeObserver(() => { fit(); frame(t); }).observe(box);
    if (still) return;
    const id = setInterval(() => {
      if (!document.body.contains(pre)) return clearInterval(id);
      t += 0.05;
      frame(t);
    }, 50);
  };
  window.asciiArt = (pre, opts) => window.moleculeArt(pre, opts);

  window.LOGO_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 86,29 86,71 50,92 14,71 14,29" fill="none" stroke="#eeb6b7" stroke-width="8" stroke-linejoin="round"/><circle cx="50" cy="50" r="20" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="12 6"/></svg>`;
})();
