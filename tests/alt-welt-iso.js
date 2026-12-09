// Schrägansicht von der Ecke (isometrisch) für Gebäude und Gegenstände.
// Figuren, Tiere, Gras und Blumen bleiben in der Vorderansicht (welt-sprites.js).
(function () {
  const LN = "#3f3329";
  const S = `stroke="${LN}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"`;
  const S1 = `stroke="${LN}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
  const C = 0.894, Sn = 0.447;
  const UA = [C, Sn], UB = [-C, Sn];
  const ad = (p, q) => [p[0] + q[0], p[1] + q[1]], mu = (v, k) => [v[0] * k, v[1] * k], up = (p, h) => [p[0], p[1] - h];
  const pt = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  const poly = (ps, fill, st) => `<polygon points="${ps.map(pt).join(" ")}" fill="${fill}" ${st || S}/>`;
  const line = (a, b, col, w) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${col || LN}" stroke-width="${w || 1.8}" stroke-linecap="round"/>`;
  // Kiste: o = hintere Bodenecke, la entlang UA (nach rechts unten), lb entlang UB (nach links unten)
  function box(o, la, lb, h) {
    const R = ad(o, mu(UA, la)), L = ad(o, mu(UB, lb)), F = ad(R, mu(UB, lb));
    return { o, R, L, F, oT: up(o, h), RT: up(R, h), LT: up(L, h), FT: up(F, h), la, lb, h };
  }
  const drawBox = (b, top, left, right, st) => poly([b.L, b.F, b.FT, b.LT], left, st) + poly([b.F, b.R, b.RT, b.FT], right, st) + poly([b.oT, b.RT, b.FT, b.LT], top, st);
  // Punkt auf der linken Seite (L→F) bzw. rechten Seite (F→R): u entlang, v nach oben (0..1)
  const fl = (b, u, v) => up(ad(b.L, mu(UA, b.la * u)), b.h * v);
  const fr = (b, u, v) => up(ad(b.F, mu(UB, -b.lb * u)), b.h * v);
  const winL = (b, u0, u1, v0, v1, fill, cls) => `<polygon class="${cls || ""}" points="${[fl(b, u0, v0), fl(b, u1, v0), fl(b, u1, v1), fl(b, u0, v1)].map(pt).join(" ")}" fill="${fill}" ${S1}/>`;
  const winR = (b, u0, u1, v0, v1, fill, cls) => `<polygon class="${cls || ""}" points="${[fr(b, u0, v0), fr(b, u1, v0), fr(b, u1, v1), fr(b, u0, v1)].map(pt).join(" ")}" fill="${fill}" ${S1}/>`;
  const shadowD = (b, k) => { const c = mu(ad(b.o, b.F), 0.5); return `<ellipse cx="${c[0] + 8}" cy="${c[1] + 4}" rx="${(b.la + b.lb) * C * 0.52 * (k || 1)}" ry="${(b.la + b.lb) * Sn * 0.52 * (k || 1)}" fill="#29201b" opacity=".13"/>`; };
  // Rahmen: liefert Ursprung und SVG-Maße, damit die Fußecke unten liegt
  const DIMS = {};
  function frame(id, la, lb, top, pad) { pad = pad || 10; const w = (la + lb) * C + 2 * pad, h = (la + lb) * Sn + top + 2 * pad; DIMS[id] = I.last = { la, lb, top, pad, w, h }; return { o: [pad + lb * C, pad + top], w, h }; }
  const svg = (f, inner, cls) => `<svg viewBox="0 0 ${f.w.toFixed(1)} ${f.h.toFixed(1)}" class="${cls || ""}" aria-hidden="true">${inner}</svg>`;
  const I = {};

  // ---------- Häuschen ----------
  I.house = (o) => {
    const la = 210, lb = 150, h = 96, rh = 82, f = frame("house", la, lb, h + rh + 50, 14), b = box(f.o, la, lb, h);
    const mid = (p, q) => mu(ad(p, q), 0.5), rs = up(mid(b.oT, b.LT), rh), re = up(mid(b.RT, b.FT), rh);
    const ov = (p, dir, k) => ad(p, mu(dir, k));
    const eL = [ov(ov(b.LT, UB, 12), UA, -14), ov(ov(b.FT, UB, 12), UA, 14)], eB = [ov(ov(b.oT, UB, -12), UA, -14), ov(ov(b.RT, UB, -12), UA, 14)];
    const rS = ov(rs, UA, -14), rE = ov(re, UA, 14);
    let s = shadowD(b, 1.05);
    // Wände
    s += poly([b.L, b.F, b.FT, b.LT], "#f6efe2") + poly([b.F, b.R, b.RT, b.FT], "#e7dccb") + poly([b.FT, b.RT, re], "#e7dccb");
    // Wände wie in der Stube: oben helle Streifen, unten Holzvertäfelung
    for (let k = 1; k < 22; k++) s += line(fl(b, k / 22, 0.3), fl(b, k / 22, 1), "#e8dcc4", 1.4);
    for (let k = 1; k < 16; k++) s += line(fr(b, k / 16, 0.3), fr(b, k / 16, 1), "#d8c9b0", 1.4);
    s += winL(b, 0, 1, 0, 0.3, "#c9a27e") + winR(b, 0, 1, 0, 0.3, "#b38c69");
    for (let k = 1; k < 12; k++) s += line(fl(b, k / 12, 0.02), fl(b, k / 12, 0.28), "#ad8663", 1.3);
    for (let k = 1; k < 9; k++) s += line(fr(b, k / 9, 0.02), fr(b, k / 9, 0.28), "#987253", 1.3);
    s += line(fl(b, 0, 0.3), fl(b, 1, 0.3), "#8f6c4d", 3) + line(fr(b, 0, 0.3), fr(b, 1, 0.3), "#7d5d43", 3);
    // Fenster links (Glas leuchtet nachts), Blumenkästen
    [[0.12, 0.34], [0.64, 0.86]].forEach(([u0, u1]) => {
      s += winL(b, u0 - 0.02, u1 + 0.02, 0.36, 0.84, "#55647c") + winL(b, u0, u1, 0.4, 0.8, "#fbe3a6", "win") + line(fl(b, (u0 + u1) / 2, 0.4), fl(b, (u0 + u1) / 2, 0.8)) + line(fl(b, u0, 0.6), fl(b, u1, 0.6));
      s += winL(b, u0 - 0.04, u1 + 0.04, 0.28, 0.36, "#a8825f");
      const cols = o && o.vase ? ["#f3a6b5", "#fffaf6", "#9fc0e0", "#f5d77d"] : ["#93ab6b", "#93ab6b", "#93ab6b"];
      cols.forEach((c, k) => { const p = fl(b, u0 + (u1 - u0) * (k + 0.5) / cols.length, 0.38); s += `<circle cx="${p[0]}" cy="${p[1] - 2}" r="${o && o.vase ? 4.2 : 3.6}" fill="${c}" ${S1}/>`; });
    });
    // Tür im Giebel rechts, Stufe, Lampe
    s += poly([fr(b, 0.34, 0), fr(b, 0.66, 0), fr(b, 0.66, 0.6), fr(b, 0.5, 0.72), fr(b, 0.34, 0.6)], "#8f6c4d") + `<circle cx="${fr(b, 0.6, 0.3)[0]}" cy="${fr(b, 0.6, 0.3)[1]}" r="2.6" fill="#f5d77d" ${S1}/>`;
    s += poly([ad(fr(b, 0.3, 0), [0, 0]), ad(fr(b, 0.7, 0), [0, 0]), ad(fr(b, 0.7, 0), mu(UA, 16)), ad(fr(b, 0.3, 0), mu(UA, 16))], "#cfc2bb", S1);
    const gw = mu(ad(ad(b.FT, b.RT), up([0, 0], rh * 0.9)), 0.5); s += `<ellipse cx="${gw[0]}" cy="${gw[1] + rh * 0.35}" rx="10" ry="11" fill="#55647c" ${S1}/><ellipse class="win" cx="${gw[0]}" cy="${gw[1] + rh * 0.35}" rx="7" ry="8" fill="#fbe3a6"/>`;
    // Kletterrosen an der vorderen Ecke
    if (o && o.roses) [[b.L, 1], [b.F, -1]].forEach(([p, d]) => { for (let k = 0; k < 6; k++) { const q = up(ad(p, mu(UA, d * (4 + (k % 2) * 8))), 10 + k * 14); s += `<ellipse cx="${q[0]}" cy="${q[1]}" rx="5" ry="3.4" fill="#93ab6b" ${S1}/>${k % 2 ? `<circle cx="${q[0] + 3}" cy="${q[1] - 3}" r="4" fill="#f3a6b5" ${S1}/>` : ""}`; } });
    // Schornstein auf der Rückseite, dann Dach
    const ch = box(up(ad(ad(rs, mu(UA, 50)), mu(UB, -12)), -(rh * 12 / (lb / 2) + 6)), 24, 24, 64); // sitzt auf dem First, Fuß steckt im Dach
    s += poly([ad(b.oT, mu(UA, -14)), ad(b.RT, mu(UA, 14)), rE, rS], "#b37670");
    s += poly([ch.L, ch.F, ch.FT, ch.LT], "#b37670") + poly([ch.F, ch.R, ch.RT, ch.FT], "#9c625d") + poly([ch.oT, ch.RT, ch.FT, ch.LT], "#c98b84");
    s += `<g class="smoke">${[0, 1, 2].map((k) => `<circle class="puff p${k}" cx="${(ch.oT[0] + ch.FT[0]) / 2}" cy="${(ch.oT[1] + ch.FT[1]) / 2 - 10}" r="${8 + k * 2}" fill="#f3ece8" ${S1}/>`).join("")}</g>`;
    s += poly([eL[0], eL[1], rE, rS], "#c98b84");
    for (let k = 1; k < 5; k++) s += line(ad(eL[0], mu(ad(rS, mu(eL[0], -1)), k / 5)), ad(eL[1], mu(ad(rE, mu(eL[1], -1)), k / 5)), "#b37670", 2);
    s += line(rS, rE, LN, 3.4);
    if (o && o.lights) { const n = 12; for (let k = 0; k <= n; k++) { const p = ad(eL[0], mu(ad(eL[1], mu(eL[0], -1)), k / n)), y = p[1] + 7 + Math.sin((k / n) * Math.PI) * 6; s += `<circle class="bulb" style="animation-delay:${(k * 0.4) % 2.4}s" cx="${p[0]}" cy="${y}" r="3.6" fill="${["#f5d77d", "#f3a6b5", "#9fc0e0"][k % 3]}" stroke="#3a3230" stroke-width="1"/>`; } }
    return svg(f, s);
  };
  // ---------- Schuppen ----------
  I.shed = () => {
    const la = 96, lb = 82, h = 70, rh = 44, f = frame("shed", la, lb, h + rh + 14, 10), b = box(f.o, la, lb, h);
    const rs = up(mu(ad(b.oT, b.LT), 0.5), rh), re = up(mu(ad(b.RT, b.FT), 0.5), rh);
    let s = shadowD(b) + poly([b.L, b.F, b.FT, b.LT], "#c9a280") + poly([b.F, b.R, b.RT, b.FT], "#a8825f") + poly([b.FT, b.RT, re], "#a8825f");
    for (let k = 1; k < 6; k++) s += line(fl(b, k / 6, 0), fl(b, k / 6, 1), "#a8825f", 1.6);
    s += winR(b, 0.28, 0.72, 0, 0.78, "#8f6c4d") + line(fr(b, 0.28, 0), fr(b, 0.72, 0.78), LN, 1.4) + line(fr(b, 0.72, 0), fr(b, 0.28, 0.78), LN, 1.4);
    s += poly([up(b.oT, -2), up(b.RT, -2), re, rs], "#55647c") + poly([ad(b.LT, mu(UB, 8)), ad(b.FT, mu(UB, 8)), re, rs], "#7d8ca5") + line(rs, re, LN, 3);
    const r = fl(b, 0.9, 0); s += line(r, up(ad(r, mu(UA, 8)), 80), "#8a6a4e", 3) + line(up(ad(r, mu(UA, 2)), 78), up(ad(r, mu(UA, 16)), 74), "#55647c", 3);
    return svg(f, s);
  };
  // ---------- Hochbeet (Erde oben, Pflanzen kommen per HTML darüber) ----------
  I.bed = () => {
    const la = 118, lb = 64, h = 22, f = frame("bed", la, lb, h, 8), b = box(f.o, la, lb, h);
    const inn = box(ad(ad(b.oT, mu(UA, 8)), mu(UB, 8)), la - 16, lb - 16, 0);
    let s = shadowD(b) + drawBox(b, "#c9a280", "#a8825f", "#8f6c4d") + `<polygon class="soil" points="${[inn.o, inn.R, inn.F, inn.L].map(pt).join(" ")}" fill="#7d5e52" ${S1}/>`;
    for (let k = 1; k < 4; k++) s += line(fl(b, k / 4, 0), fl(b, k / 4, 1), "#8f6c4d", 1.4);
    for (let k = 0; k < 14; k++) { const p = ad(ad(inn.o, mu(UA, (inn.la * ((k * 37) % 100)) / 100)), mu(UB, (inn.lb * ((k * 61) % 100)) / 100)); s += `<circle cx="${p[0]}" cy="${p[1]}" r="1.3" fill="#fff" opacity=".18"/>`; }
    return svg(f, s);
  };
  // ---------- Brücke / Steg (lange Seite entlang UA oder UB) ----------
  I.bridge = (len, ok, axis, wd) => {
    wd = wd || 58; const la = axis === "a" ? len : wd, lb = axis === "a" ? wd : len, h = 9, f = frame("bridge" + axis + len, la, lb, 34, 10), b = box(f.o, la, lb, h);
    let s = "";
    if (ok) {
      s += drawBox(b, "#c9a280", "#a8825f", "#8f6c4d");
      const n = Math.floor(len / 17);
      for (let k = 1; k < n; k++) { const t = k / n; s += axis === "a" ? line(ad(b.oT, mu(UA, la * t)), ad(b.LT, mu(UA, la * t)), "#8f6c4d", 1.6) : line(ad(b.oT, mu(UB, lb * t)), ad(b.RT, mu(UB, lb * t)), "#8f6c4d", 1.6); }
      const sides = axis === "a" ? [[b.oT, b.RT], [b.LT, b.FT]] : [[b.oT, b.LT], [b.RT, b.FT]];
      sides.forEach(([p, q]) => { const P1 = up(p, 22), Q1 = up(q, 22); [0, 0.5, 1].forEach((t) => { const a = ad(p, mu(ad(q, mu(p, -1)), t)); s += line(a, up(a, 22), "#8a6a4e", 5) + line(a, up(a, 22), LN, 1.2); }); s += line(P1, Q1, "#8a6a4e", 6) + line(P1, Q1, LN, 1.4); });
    } else {
      [0.08, 0.2, 0.78, 0.9].forEach((t, k) => { const c = axis === "a" ? ad(b.oT, mu(UA, la * t)) : ad(b.oT, mu(UB, lb * t)), d = axis === "a" ? ad(b.LT, mu(UA, la * t)) : ad(b.RT, mu(UB, lb * t)); s += poly([c, d, ad(d, mu(axis === "a" ? UA : UB, 11)), ad(c, mu(axis === "a" ? UA : UB, 11))], "#c9a280", S1); });
      [b.oT, b.RT, b.LT, b.FT].forEach((p) => (s += line(p, up(p, 22), "#8a6a4e", 5)));
    }
    return svg(f, s);
  };
  // ---------- Kleinkram ----------
  I.bench = () => {
    const f = frame("bench", 96, 30, 44, 8), seat = box(ad(f.o, [0, 0]), 96, 30, 0), b = box(up(f.o, -0), 96, 30, 20);
    let s = shadowD(b);
    [[0.06, 0.15], [0.94, 0.15], [0.06, 0.85], [0.94, 0.85]].forEach(([u, v]) => { const p = ad(ad(b.o, mu(UA, 96 * u)), mu(UB, 30 * v)); s += line(p, up(p, 20), "#55647c", 4); });
    const st = box(up(b.o, 20), 96, 30, 5); s += drawBox(st, "#c9a280", "#a8825f", "#8f6c4d");
    const bk = box(up(b.o, 25), 96, 6, 26); s += drawBox(bk, "#c9a280", "#b08a68", "#8f6c4d");
    const hp = up(ad(st.oT, mu(UA, 70)), 14); s += `<path d="M${hp[0]} ${hp[1] + 5} c-4 -4 0 -9 4 -5 c4 -4 8 1 4 5 l-4 4z" fill="#f3a6b5" ${S1}/>`;
    return svg(f, s);
  };
  I.mailbox = (flag) => {
    const f = frame("mailbox", 30, 22, 76, 6), post = ad(f.o, mu(ad(UA, UB), 11)); const b = box(up(f.o, 46), 30, 22, 22);
    let s = `<ellipse cx="${post[0] + 4}" cy="${post[1] + 2}" rx="12" ry="5" fill="#29201b" opacity=".13"/>` + line(post, up(post, 48), "#8a6a4e", 6) + line(post, up(post, 48), LN, 1.2);
    s += poly([b.L, b.F, b.FT, b.LT], "#7d8ca5") + poly([b.F, b.R, b.RT, b.FT], "#55647c") + poly([b.oT, b.RT, b.FT, b.LT], "#9fb0c8");
    const c = fr(b, 0.5, 0.5); s += `<circle cx="${c[0]}" cy="${c[1]}" r="4" fill="#f3a6b5" ${S1}/>`;
    const fp = fl(b, 0.85, 0.9); s += `<g class="mflag ${flag ? "up" : ""}">${line(fp, up(fp, 22), "#e0605a", 3.4)}<polygon points="${pt(up(fp, 22))} ${pt(up(ad(fp, mu(UA, 12)), 20))} ${pt(up(fp, 15))}" fill="#e0605a" ${S1}/></g>`;
    return svg(f, s);
  };
  I.hive = () => {
    const f = frame("hive", 40, 40, 66, 6), b0 = box(f.o, 40, 40, 12), b1 = box(up(f.o, 12), 40, 40, 18), b2 = box(up(f.o, 30), 40, 40, 18);
    let s = shadowD(b0) + drawBox(b0, "#a8825f", "#8f6c4d", "#7a5a44") + drawBox(b1, "#fbe6a8", "#f5d77d", "#e3bf5c") + drawBox(b2, "#fbe6a8", "#fbe6a8", "#f0d48a");
    const r = box(up(ad(f.o, [0, -4]), 48), 40, 40, 0); s += poly([ad(r.o, [0, -12]), ad(r.R, mu(UA, 4)), ad(r.F, [0, 4]), ad(r.L, mu(UB, 4))], "#c98b84");
    const e = fr(b1, 0.5, 0.2); s += `<ellipse cx="${e[0]}" cy="${e[1]}" rx="5" ry="2.4" fill="${LN}"/>` + [0, 1, 2].map((k) => `<g class="beeo" style="animation-delay:${-k * 1.3}s"><ellipse cx="${e[0]}" cy="${e[1] - 6}" rx="2.8" ry="2.1" fill="#f5d77d" stroke="${LN}" stroke-width=".9"/></g>`).join("");
    return svg(f, s);
  };
  I.woodpile = () => {
    const f = frame("woodpile", 34, 92, 40, 6), b = box(f.o, 34, 92, 36);
    let s = shadowD(b) + poly([b.oT, b.RT, b.FT, b.LT], "#a8825f") + poly([b.L, b.F, b.FT, b.LT], "#8f6c4d");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - (r % 2); k++) { const p = fl(b, 0, 0); const q = up(ad(b.L, mu(UB, -(k + 0.5 + (r % 2) * 0.5) * 15)), 6 + r * 11); const c = ad(q, mu(UA, 34)); s += `<ellipse cx="${c[0]}" cy="${c[1]}" rx="7" ry="6.4" fill="#d9b48f" ${S1}/><ellipse cx="${c[0]}" cy="${c[1]}" rx="3" ry="2.6" fill="none" stroke="#a8825f" stroke-width="1.2"/>`; }
    return svg(f, s);
  };
  I.rock = (v) => {
    const la = v === 2 ? 26 : 46, lb = v === 2 ? 22 : 34, h = v === 2 ? 70 : 26, f = frame("rock" + v, la, lb, h + 10, 6), b = box(f.o, la, lb, h);
    const j = (p, dx, dy) => [p[0] + dx, p[1] + dy];
    let s = shadowD(b) + poly([b.L, b.F, j(b.FT, 0, 3), j(b.LT, 2, 6)], "#c7baa5") + poly([b.F, b.R, j(b.RT, -2, 5), j(b.FT, 0, 3)], "#b0a28d") + poly([j(b.oT, 0, 4), j(b.RT, -2, 5), j(b.FT, 0, 3), j(b.LT, 2, 6)], "#ddd3c1");
    s += line(fl(b, 0.4, 0.2), fl(b, 0.5, 0.6), LN, 1.6) + line(fr(b, 0.6, 0.1), fr(b, 0.5, 0.5), LN, 1.6);
    if (v === 1) { const p = ad(b.oT, mu(UA, la * 0.3)); s += `<path d="M${p[0] - 8} ${p[1] + 8} q8 -8 18 -2" fill="#93ab6b" ${S1}/>`; }
    return svg(f, s);
  };
  I.slab = (k) => { const f = frame("slab" + k, 34, 28, 8, 4), b = box(f.o, 34, 28, 6); return svg(f, drawBox(b, k ? "#e6dccb" : "#ddd3c1", "#c7baa5", "#b0a28d")); };
  I.dolmen = () => {
    const f = frame("dolmen", 150, 50, 128, 12), o = f.o;
    const u1 = box(ad(o, mu(UA, 8)), 30, 34, 92), u2 = box(ad(o, mu(UA, 108)), 30, 34, 92), cap = box(up(ad(o, mu(UB, -4)), 92), 152, 44, 22);
    let s = shadowD(box(o, 150, 50, 0)) + drawBox(u1, "#ddd3c1", "#c7baa5", "#b0a28d") + drawBox(u2, "#ddd3c1", "#c7baa5", "#b0a28d") + drawBox(cap, "#ddd3c1", "#c7baa5", "#b0a28d");
    const m = ad(cap.oT, mu(UA, 50)); s += `<path d="M${m[0] - 14} ${m[1] + 10} q12 -12 26 -4 q8 -6 16 2" fill="#93ab6b" ${S1}/>`;
    const g = ad(ad(o, mu(UA, 76)), mu(UB, 22)); s += `<circle class="glint" cx="${g[0]}" cy="${g[1] - 14}" r="7" fill="#f5d77d" ${S1}/>`;
    return svg(f, s);
  };
  I.ruinwall = () => {
    const f = frame("ruinwall", 150, 26, 74, 8); let s = shadowD(box(f.o, 150, 26, 0));
    [[0, 30, 58], [30, 30, 40], [60, 30, 66], [90, 30, 30], [120, 30, 48]].forEach(([a, l, h]) => { s += drawBox(box(ad(f.o, mu(UA, a)), l, 26, h), "#ddd3c1", "#c7baa5", "#b0a28d"); });
    const m = up(ad(f.o, mu(UA, 62)), 66); s += `<path d="M${m[0]} ${m[1] + 6} q10 -10 22 -2" fill="#93ab6b" ${S1}/>`;
    return svg(f, s);
  };
  I.tent = () => {
    const la = 104, lb = 74, rh = 78, f = frame("tent", la, lb, rh + 12, 10), b = box(f.o, la, lb, 0);
    const rs = up(mu(ad(b.o, b.L), 0.5), rh), re = up(mu(ad(b.R, b.F), 0.5), rh);
    let s = shadowD(b) + poly([b.o, b.R, re, rs], "#d98d9a") + poly([b.L, b.F, re, rs], "#f3a6b5") + poly([b.F, b.R, re], "#e598a6");
    const door = [ad(b.F, mu(UB, -lb * 0.25)), ad(b.F, mu(UB, -lb * 0.75)), up(mu(ad(b.R, b.F), 0.5), rh * 0.62)]; s += poly(door, "#8f6c4d", S1);
    s += line(rs, re, LN, 3) + line(re, up(re, 14), LN, 2) + `<polygon points="${pt(up(re, 14))} ${pt(up(ad(re, mu(UA, 14)), 11))} ${pt(up(re, 8))}" fill="#f5d77d" ${S1}/>`;
    return svg(f, s);
  };
  I.picnic = () => {
    const f = frame("picnic", 110, 76, 30, 6), b = box(f.o, 110, 76, 0);
    let s = poly([b.o, b.R, b.F, b.L], "#fffaf6");
    for (let i = 0; i < 6; i++) { if (i % 2) continue; const a0 = ad(b.o, mu(UA, 110 * i / 6)), a1 = ad(b.o, mu(UA, 110 * (i + 1) / 6)); s += poly([a0, a1, ad(a1, mu(UB, 76)), ad(a0, mu(UB, 76))], "#f3a6b5", "stroke=\"none\" opacity=\".75\""); }
    for (let i = 0; i < 4; i++) { if (i % 2) continue; const a0 = ad(b.o, mu(UB, 76 * i / 4)), a1 = ad(b.o, mu(UB, 76 * (i + 1) / 4)); s += poly([a0, a1, ad(a1, mu(UA, 110)), ad(a0, mu(UA, 110))], "#f3a6b5", "stroke=\"none\" opacity=\".55\""); }
    s += poly([b.o, b.R, b.F, b.L], "none");
    const bk = box(ad(ad(b.o, mu(UA, 30)), mu(UB, 20)), 30, 22, 18); s += drawBox(bk, "#c9a280", "#a8825f", "#8f6c4d") + `<path d="M${bk.LT[0]} ${bk.LT[1]} Q${(bk.LT[0] + bk.RT[0]) / 2} ${bk.oT[1] - 22} ${bk.RT[0]} ${bk.RT[1]}" fill="none" ${S1}/>`;
    const c = ad(ad(b.o, mu(UA, 80)), mu(UB, 50)); s += `<ellipse cx="${c[0]}" cy="${c[1]}" rx="9" ry="5" fill="#fffaf6" ${S1}/><circle cx="${c[0]}" cy="${c[1] - 2}" r="3.4" fill="#e0605a"/>`;
    return svg(f, s);
  };
  I.clothes = () => {
    const f = frame("clothes", 200, 10, 104, 8), p0 = ad(f.o, mu(UB, 5)), p1 = ad(p0, mu(UA, 200));
    let s = `<ellipse cx="${p0[0] + 4}" cy="${p0[1] + 2}" rx="10" ry="4" fill="#29201b" opacity=".13"/><ellipse cx="${p1[0] + 4}" cy="${p1[1] + 2}" rx="10" ry="4" fill="#29201b" opacity=".13"/>`;
    [p0, p1].forEach((p) => (s += line(p, up(p, 96), "#8a6a4e", 6) + line(p, up(p, 96), LN, 1.2) + line(up(ad(p, mu(UB, -10)), 92), up(ad(p, mu(UB, 10)), 92), "#8a6a4e", 5)));
    const a = up(p0, 92), c = up(p1, 92);
    s += `<path d="M${a[0]} ${a[1]} Q${(a[0] + c[0]) / 2} ${(a[1] + c[1]) / 2 + 22} ${c[0]} ${c[1]}" fill="none" stroke="${LN}" stroke-width="1.6"/>`;
    const at = (t) => { const x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t + 22 * 4 * t * (1 - t) * 0.5; return [x, y]; };
    const items = [[0.2, "#9fc0e0", "shirt"], [0.42, "#f3a6b5", "towel"], [0.62, "#f5d77d", "sock"], [0.8, "#fffaf6", "towel"]];
    items.forEach(([t, col, k], i) => { const [x, y] = at(t); const d = k === "shirt" ? `M${x - 12} ${y} L${x + 12} ${y + 5} L${x + 15} ${y + 15} L${x + 8} ${y + 15} L${x + 8} ${y + 34} L${x - 10} ${y + 30} L${x - 10} ${y + 12} L${x - 16} ${y + 10}Z` : k === "sock" ? `M${x - 4} ${y} L${x + 5} ${y + 2} L${x + 5} ${y + 20} L${x + 12} ${y + 26} Q${x + 12} ${y + 32} ${x + 4} ${y + 30} L${x - 4} ${y + 22}Z` : `M${x - 11} ${y - 2} L${x + 11} ${y + 4} L${x + 11} ${y + 36} L${x - 11} ${y + 30}Z`; s += `<g class="laundry" style="transform-origin:${x}px ${y}px;animation-delay:${-i * 0.7}s"><path d="${d}" fill="${col}" ${S1}/></g>`; });
    return svg(f, s);
  };
  I.strlights = () => {
    const f = frame("strlights", 380, 10, 90, 8), p0 = ad(f.o, mu(UB, 5)), p1 = ad(p0, mu(UA, 380));
    let s = "";
    [p0, p1].forEach((p) => (s += line(p, up(p, 80), "#8a6a4e", 5) + line(p, up(p, 80), LN, 1.2)));
    const a = up(p0, 78), c = up(p1, 78);
    s += `<path d="M${a[0]} ${a[1]} Q${(a[0] + c[0]) / 2} ${(a[1] + c[1]) / 2 + 40} ${c[0]} ${c[1]}" fill="none" stroke="#3a3230" stroke-width="1.6"/>`;
    for (let k = 1; k < 20; k++) { const t = k / 20, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t + 40 * 2 * t * (1 - t), col = ["#f5d77d", "#f3a6b5", "#9fc0e0"][k % 3]; s += `<g class="bulb" style="animation-delay:${(k * 0.37) % 2.4}s"><circle cx="${x}" cy="${y + 4}" r="9" fill="${col}" opacity=".35"/><circle cx="${x}" cy="${y + 4}" r="3.8" fill="${col}" stroke="#3a3230" stroke-width="1"/></g>`; }
    return svg(f, s);
  };
  I.gate = (axis) => {
    const la = axis === "b" ? 8 : 80, lb = axis === "b" ? 80 : 8, f = frame("gate" + axis, la, lb, 60, 8), b = box(f.o, la, lb, 0);
    const p0 = axis === "b" ? b.o : b.o, p1 = axis === "b" ? b.L : b.R;
    let s = "";
    [p0, p1].forEach((p) => (s += line(p, up(p, 56), "#c9a280", 9) + line(p, up(p, 56), LN, 1.4) + `<circle cx="${p[0]}" cy="${p[1] - 58}" r="6" fill="#f3a6b5" ${S1}/>`));
    for (let k = 1; k < 7; k++) { const p = ad(p0, mu(ad(p1, mu(p0, -1)), k / 7)); s += `<path d="M${p[0] - 4} ${p[1]} L${p[0] - 4} ${p[1] - 40} L${p[0]} ${p[1] - 46} L${p[0] + 4} ${p[1] - 40} L${p[0] + 4} ${p[1]}Z" fill="#fbf4ec" ${S1}/>`; }
    s += line(up(p0, 14), up(p1, 14), "#fbf4ec", 5) + line(up(p0, 32), up(p1, 32), "#fbf4ec", 5);
    return svg(f, s);
  };
  I.log = (len) => {
    len = len || 80; const f = frame("log" + len, len, 24, 26, 6), b = box(f.o, len, 24, 20), e = mu(ad(b.R, b.F), 0.5), st = mu(ad(b.o, b.L), 0.5);
    let s = shadowD(b, 0.9) + `<path d="M${up(st, 20)[0]} ${up(st, 20)[1]} L${up(e, 20)[0]} ${up(e, 20)[1]} L${e[0]} ${e[1]} L${st[0]} ${st[1]}Z" fill="#8a6a4e" ${S}/>`;
    s += `<ellipse cx="${e[0]}" cy="${e[1] - 10}" rx="9" ry="11" fill="#d9b48f" ${S1}/><ellipse cx="${e[0]}" cy="${e[1] - 10}" rx="4" ry="5" fill="none" stroke="#a8825f" stroke-width="1.2"/>`;
    const m = up(ad(st, mu(UA, len * 0.4)), 20); s += `<path d="M${m[0] - 10} ${m[1] + 2} q10 -10 22 0" fill="#93ab6b" ${S1}/>`;
    return svg(f, s);
  };
  I.dims = (id) => DIMS[id];
  I.C = C; I.Sn = Sn;
  window.ISO = I;
})();
