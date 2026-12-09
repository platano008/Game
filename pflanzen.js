// Pflanzen für den Garten: Daten + SVG-Zeichnungen in 5 Stufen (0 Samen … 4 reif)
(function () {
  const LN = "#5e4131";
  const S = `stroke="${LN}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const S1 = `stroke="${LN}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"`;
  const LEAF = "#a5b585", LEAF2 = "#8a9c6b", STEM = "#8fa06f";

  // Blatt von (x,y) in Richtung a (Grad), Länge l, Breite w
  const leaf = (x, y, a, l, w, f) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 Q${l * 0.45} ${-w} ${l} 0 Q${l * 0.45} ${w} 0 0Z" fill="${f || LEAF}" ${S}/><path d="M2 0 L${l * 0.8} 0" stroke="${LN}" stroke-width=".8" opacity=".45" fill="none"/></g>`;
  const round = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || LEAF}" ${S}/><path d="M${x} ${y + r * 0.7} L${x} ${y - r * 0.3}" stroke="${LN}" stroke-width=".8" opacity=".4"/>`;
  const stem = (y1, y2, x2, c) => `<path d="M30 ${y1} Q${30 + (x2 - 30) * 0.2} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${c || STEM}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 ${y1} Q${30 + (x2 - 30) * 0.2} ${(y1 + y2) / 2} ${x2} ${y2}" stroke="${LN}" stroke-width=".8" fill="none" opacity=".35"/>`;
  const sparkle = (x, y, s) => `<path class="pl-spark" d="M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28}Z" fill="#fff6d8" stroke="${LN}" stroke-width=".7"/>`;
  const face = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})"><ellipse cx="-3.2" cy="0" rx=".9" ry="1.2" fill="${LN}"/><ellipse cx="3.2" cy="0" rx=".9" ry="1.2" fill="${LN}"/><path d="M-1.3 1.8 q1.3 1.2 2.6 0" stroke="${LN}" stroke-width=".9" fill="none" stroke-linecap="round"/><ellipse cx="-5.2" cy="1.8" rx="1.3" ry=".8" fill="#f2a2ae" opacity=".8"/><ellipse cx="5.2" cy="1.8" rx="1.3" ry=".8" fill="#f2a2ae" opacity=".8"/></g>`;

  // Gemeinsame Stufen
  const st0 = (p) => `<ellipse cx="30" cy="72" rx="11" ry="3.6" fill="#6b4e42" ${S1}/><ellipse cx="26" cy="70.6" rx="1.6" ry="1.1" fill="#e8d2b8" ${S1}/><ellipse cx="33" cy="71" rx="1.4" ry="1" fill="#e8d2b8" ${S1}/>
    <g class="pl-sign"><rect x="40" y="56" width="2.4" height="17" rx="1" fill="#c9a98f" ${S1}/><rect x="35.5" y="52" width="11.5" height="8" rx="1.6" fill="#f3e6d8" ${S1}/><circle cx="41.2" cy="56" r="2.2" fill="${p.color}" ${S1}/></g>`;
  const st1 = () => `${stem(72, 62, 30)}${leaf(30, 63, -150, 9, 4.2)}${leaf(30, 63, -30, 9, 4.2)}`;
  const st2 = (p) => p.leaf === "long" ? `${stem(72, 50, 30)}${leaf(30, 70, -115, 20, 4)}${leaf(30, 70, -65, 20, 4)}${leaf(30, 60, -150, 12, 3.5, LEAF2)}${leaf(30, 58, -30, 12, 3.5, LEAF2)}`
    : p.leaf === "feather" ? feather(72, 46, 3)
    : `${stem(72, 56, 30)}${leaf(30, 68, -160, 13, 6)}${leaf(30, 68, -20, 13, 6)}${leaf(30, 60, -125, 11, 5.5, LEAF2)}${leaf(30, 60, -55, 11, 5.5, LEAF2)}`;
  const bud = (p, y) => `${st2(p)}${stem(60, y, 30)}<path d="M30 ${y - 7} C24 ${y - 4} 25 ${y + 2} 30 ${y + 2} C35 ${y + 2} 36 ${y - 4} 30 ${y - 7}Z" fill="${p.color}" ${S}/><path d="M26 ${y + 1} L30 ${y - 2} L34 ${y + 1}" fill="${LEAF}" ${S1}/>`;
  function feather(y0, y1, n) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = 30 + (i - (n - 1) / 2) * 7, top = y1 + Math.abs(i - (n - 1) / 2) * 6;
      s += `<path d="M30 ${y0} Q${(30 + x) / 2} ${(y0 + top) / 2 + 4} ${x} ${top}" stroke="${STEM}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
      for (let k = 1; k <= 4; k++) { const t = k / 5, xx = 30 + (x - 30) * t, yy = y0 + (top - y0) * t; s += `<ellipse cx="${xx - 3}" cy="${yy}" rx="3" ry="1.6" fill="${LEAF}" ${S1}/><ellipse cx="${xx + 3}" cy="${yy - 1}" rx="3" ry="1.6" fill="${LEAF2}" ${S1}/>`; }
      s += `<ellipse cx="${x}" cy="${top - 1}" rx="2" ry="2.6" fill="${LEAF}" ${S1}/>`;
    }
    return s;
  }

  // Reife Pflanzen
  const ripe = {
    radieschen: (p) => `${leaf(30, 62, -150, 15, 7)}${leaf(30, 62, -30, 15, 7)}${leaf(30, 60, -100, 14, 6.5, LEAF2)}${leaf(30, 60, -78, 13, 6, LEAF)}${stem(66, 59, 30)}
      <path d="M30 79 L30 83" stroke="${LN}" stroke-width="1.2"/><circle cx="30" cy="70" r="9.5" fill="#e07c8c" ${S}/><path d="M24 66 q2 -3 5 -3.4" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6" stroke-linecap="round"/>${face(30, 72, 0.9)}`,
    karotte: (p) => `${feather(66, 34, 3)}<path d="M22 64 Q30 61 38 64 L33 80 Q30 84 27 80Z" fill="#e8995d" ${S}/><path d="M25 69 h4 M31 73 h4 M26 76 h3" stroke="${LN}" stroke-width=".9" opacity=".5"/>${face(30, 68, 0.8)}`,
    tulpe: (p) => `${stem(72, 22, 30)}${leaf(30, 71, -112, 30, 5.5)}${leaf(30, 71, -68, 26, 5.5, LEAF2)}
      <path d="M21 14 L24 24 Q30 31 36 24 L39 14 L34 19 L30 11 L26 19Z" fill="#eeb6b7" ${S}/><path d="M30 11 L30 27 M26 19 Q27 25 30 27 M34 19 Q33 25 30 27" stroke="#d48892" stroke-width="1" fill="none"/>`,
    erdbeere: (p) => {
      const berry = (x, y) => `<path d="M${x} ${y - 1} C${x - 6} ${y - 1} ${x - 6} ${y + 6} ${x} ${y + 10} C${x + 6} ${y + 6} ${x + 6} ${y - 1} ${x} ${y - 1}Z" fill="#e06a73" ${S1}/><path d="M${x - 3} ${y - 1} l1.5 -2 l1.5 1.5 l1.5 -1.5 l1.5 2" fill="${LEAF}" ${S1}/>${[[-2, 3], [2, 3], [0, 6], [-1.5, 8], [1.5, 8]].map(([a, b]) => `<ellipse cx="${x + a}" cy="${y + b}" rx=".5" ry=".8" fill="#fbe3b0"/>`).join("")}`;
      const tri = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${[-26, 0, 26].map((r) => `<g transform="rotate(${r})"><path d="M0 0 C-5 -4 -4 -11 0 -12 C4 -11 5 -4 0 0Z" fill="${LEAF}" ${S1}/></g>`).join("")}</g>`;
      return `${stem(72, 50, 22)}${stem(72, 48, 38)}${tri(22, 52, -20)}${tri(38, 50, 25)}${tri(30, 58, 0)}${berry(16, 62)}${berry(43, 60)}${berry(30, 64)}
        <g transform="translate(36 42)">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-3" rx="2" ry="2.6" fill="#fffaf6" transform="rotate(${r})" ${S1}/>`).join("")}<circle r="1.6" fill="#f1c95f"/></g>`;
    },
    lavendel: (p) => {
      let s = "";
      [[18, 20, -14], [30, 12, 0], [42, 20, 14], [24, 26, -6], [36, 26, 7]].forEach(([x, y]) => {
        s += `<path d="M30 72 Q${(30 + x) / 2} ${(72 + y) / 2} ${x} ${y + 12}" stroke="${STEM}" stroke-width="1.6" fill="none"/>`;
        for (let k = 0; k < 5; k++) s += `<ellipse cx="${x + (k % 2 ? 1.6 : -1.6)}" cy="${y + k * 3}" rx="2.2" ry="1.8" fill="${k % 2 ? "#a597c8" : "#8e7fb8"}" ${S1}/>`;
      });
      return `${leaf(30, 72, -160, 12, 2.6)}${leaf(30, 72, -20, 12, 2.6)}${leaf(30, 70, -135, 10, 2.4, LEAF2)}${leaf(30, 70, -45, 10, 2.4, LEAF2)}${s}`;
    },
    vergissmeinnicht: (p) => {
      const fl = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${[0, 72, 144, 216, 288].map((r) => `<circle cx="0" cy="-3" r="2.5" fill="#8ea6d0" transform="rotate(${r})" ${S1}/>`).join("")}<circle r="1.5" fill="#f4d77a" ${S1}/></g>`;
      return `${st2({ leaf: "round" })}${stem(64, 40, 20)}${stem(64, 36, 40)}${stem(64, 32, 30)}${fl(20, 40, 1)}${fl(40, 36, 1)}${fl(30, 32, 1.1)}${fl(14, 48, .8)}${fl(46, 46, .85)}${fl(25, 44, .7)}${fl(36, 44, .75)}`;
    },
    sonnenblume: (p) => {
      let pet = "";
      for (let i = 0; i < 14; i++) pet += `<ellipse cx="0" cy="-12" rx="3.4" ry="6" fill="${i % 2 ? "#f1c95f" : "#f5d77d"}" transform="rotate(${i * 360 / 14})" ${S1}/>`;
      return `${stem(72, 16, 30)}<path d="M30 52 C18 44 10 50 12 56 C18 58 26 56 30 52Z" fill="${LEAF}" ${S}/><path d="M30 40 C42 32 50 38 48 44 C42 46 34 44 30 40Z" fill="${LEAF2}" ${S}/>
        <g transform="translate(30 12)">${pet}<circle r="8" fill="#8a6248" ${S}/>${face(0, 0, 0.95)}</g>`;
    },
    kuerbis: (p) => `<path d="M30 60 C40 52 52 56 50 44 M50 44 c-3 -3 -7 0 -4 3" stroke="${STEM}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M44 40 C38 30 50 24 56 30 C62 26 66 36 58 40 C60 46 48 48 44 40Z" fill="${LEAF2}" ${S}/>
      <ellipse cx="30" cy="66" rx="19" ry="13" fill="#e49a5b" ${S}/><path d="M30 53 C24 58 24 74 30 79 M30 53 C36 58 36 74 30 79 M18 58 C14 66 16 74 22 77 M42 58 C46 66 44 74 38 77" stroke="#c97a40" stroke-width="1.3" fill="none"/>
      <path d="M28 54 L29 47 Q31 45 33 47 L32 54" fill="#8a7a5a" ${S1}/>${face(30, 67, 1.1)}`
  };

  window.PLANTS = [
    { id: "radieschen", name: "Radieschen", color: "#e07c8c", grow: 30, cost: 2, sell: 6, xp: 3, lvl: 1, leaf: "round", text: "Klein, rund und superschnell. Perfekt für den Anfang." },
    { id: "karotte", name: "Karotte", color: "#e8995d", grow: 45, cost: 4, sell: 11, xp: 5, lvl: 1, leaf: "feather", text: "Wächst gemütlich unter der Erde. Oben nur das fedrige Grün." },
    { id: "tulpe", name: "Tulpe", color: "#eeb6b7", grow: 60, cost: 6, sell: 16, xp: 8, lvl: 2, leaf: "long", text: "Rosa Kelch, gerader Stiel. Bienen lieben sie." },
    { id: "erdbeere", name: "Erdbeere", color: "#e06a73", grow: 80, cost: 9, sell: 23, xp: 11, lvl: 3, leaf: "round", text: "Erst kleine weiße Blüten, dann süße rote Beeren." },
    { id: "lavendel", name: "Lavendel", color: "#a597c8", grow: 70, cost: 8, sell: 20, xp: 10, lvl: 3, leaf: "long", text: "Duftet nach Sommer. Schmetterlinge landen gern darauf." },
    { id: "vergissmeinnicht", name: "Vergissmeinnicht", color: "#8ea6d0", grow: 90, cost: 12, sell: 29, xp: 14, lvl: 4, leaf: "round", text: "Ganz viele winzige blaue Blüten mit gelbem Herz." },
    { id: "sonnenblume", name: "Sonnenblume", color: "#f1c95f", grow: 110, cost: 15, sell: 36, xp: 18, lvl: 4, leaf: "round", text: "Wird riesig und lächelt dich an." },
    { id: "kuerbis", name: "Kürbis", color: "#e49a5b", grow: 150, cost: 22, sell: 55, xp: 26, lvl: 5, leaf: "round", text: "Braucht Geduld. Dafür ist er der Größte im Garten." }
  ];
  const byId = {}; PLANTS.forEach((p) => (byId[p.id] = p));
  window.plantById = (id) => byId[id];

  window.plantSVG = function (id, stage, cls) {
    const p = byId[id]; if (!p) return "";
    const body = stage <= 0 ? st0(p) : stage === 1 ? st1(p) : stage === 2 ? st2(p) : stage === 3 ? bud(p, p.id === "sonnenblume" || p.id === "tulpe" ? 26 : 44) : ripe[p.id](p) + sparkle(50, 14, 4) + sparkle(9, 30, 3);
    return `<svg class="${cls || ""}" viewBox="0 0 60 84" aria-hidden="true"><g class="pl-sway">${body}</g></svg>`;
  };
})();
