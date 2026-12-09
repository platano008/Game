// Deko für den Garten: Daten, Platz (in % der Gartenfläche, Fußpunkt) und SVG
(function () {
  const LN = "#5e4131";
  const S = `stroke="${LN}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const S1 = `stroke="${LN}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"`;
  const WOOD = "#c9a98f", WOOD2 = "#a8817c";

  const svg = {
    laterne: `<svg viewBox="0 0 40 90"><ellipse class="dk-glow" cx="20" cy="22" rx="26" ry="26" fill="url(#lgGlow)"/>
      <rect x="18.5" y="36" width="3" height="50" fill="#55647c" ${S1}/><ellipse cx="20" cy="86" rx="7" ry="2.4" fill="#475469" ${S1}/>
      <path d="M11 12 L29 12 L27 34 L13 34Z" fill="#fff4d6" ${S}/><path class="dk-flame" d="M20 18 C17 23 17 28 20 29 C23 28 23 23 20 18Z" fill="#f5c45f" ${S1}/>
      <path d="M9 12 L20 4 L31 12Z" fill="#55647c" ${S}/><rect x="11" y="33" width="18" height="3.6" rx="1" fill="#55647c" ${S1}/><circle cx="20" cy="3" r="1.8" fill="#55647c" ${S1}/>
      <path d="M20 12 L20 34" stroke="${LN}" stroke-width=".8" opacity=".4"/></svg>`,
    vogelhaus: `<svg viewBox="0 0 50 100"><rect x="22.5" y="40" width="5" height="58" fill="${WOOD2}" ${S1}/>
      <path d="M8 22 L25 8 L42 22 L42 44 L8 44Z" fill="#eeb6b7" ${S}/><path d="M4 24 L25 5 L46 24" fill="none" stroke="#836763" stroke-width="5" stroke-linecap="round"/><path d="M4 24 L25 5 L46 24" fill="none" ${S}/>
      <circle cx="25" cy="27" r="5.5" fill="#3a3230" ${S1}/><rect x="21" y="35" width="8" height="2" rx="1" fill="${WOOD}" ${S1}/><rect x="6" y="43" width="38" height="4" rx="1.5" fill="${WOOD}" ${S1}/>
      <circle cx="16" cy="18" r="1.5" fill="#fff" opacity=".7"/></svg>`,
    bank: `<svg viewBox="0 0 90 56"><rect x="8" y="6" width="74" height="7" rx="2" fill="${WOOD}" ${S1}/><rect x="8" y="15" width="74" height="7" rx="2" fill="${WOOD}" ${S1}/>
      <rect x="4" y="28" width="82" height="7" rx="2" fill="${WOOD}" ${S1}/><path d="M14 13 L14 52 M76 13 L76 52 M22 35 L22 52 M68 35 L68 52" stroke="#55647c" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M14 13 L14 52 M76 13 L76 52 M22 35 L22 52 M68 35 L68 52" stroke="${LN}" stroke-width=".8" opacity=".5"/>
      <path d="M20 9 h10 M44 18 h12 M30 31 h14" stroke="${LN}" stroke-width=".7" opacity=".4"/>
      <g transform="translate(60 22)"><path d="M0 6 C-4 2 0 -3 4 1 C8 -3 12 2 8 6 L4 10Z" fill="#eeb6b7" ${S1}/></g></svg>`,
    vogelbad: `<svg viewBox="0 0 60 70"><path d="M24 30 L22 62 L38 62 L36 30Z" fill="#e3d8d2" ${S}/><ellipse cx="30" cy="63" rx="13" ry="4" fill="#cfc2bb" ${S1}/>
      <path d="M6 24 Q30 40 54 24 Z" fill="#e3d8d2" ${S}/><ellipse cx="30" cy="24" rx="24" ry="6" fill="#e3d8d2" ${S}/><ellipse cx="30" cy="24" rx="19" ry="4" fill="#9fb8d6" ${S1}/>
      <ellipse class="dk-ripple" cx="30" cy="24" rx="6" ry="1.4" fill="none" stroke="#fff" stroke-width="1"/><path d="M18 23 q3 -1.4 6 0" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/></svg>`,
    pilze: `<svg viewBox="0 0 60 50"><ellipse class="dk-glow2" cx="30" cy="30" rx="30" ry="18" fill="url(#lgGlow2)"/>
      <rect x="15" y="26" width="8" height="18" rx="3.5" fill="#fbf2e8" ${S1}/><path d="M5 28 C5 12 33 12 33 28Z" fill="#e07c8c" ${S}/><circle cx="13" cy="21" r="2" fill="#fff"/><circle cx="22" cy="18" r="2.4" fill="#fff"/><circle cx="27" cy="24" r="1.6" fill="#fff"/>
      <rect x="38" y="33" width="6" height="12" rx="3" fill="#fbf2e8" ${S1}/><path d="M31 35 C31 24 51 24 51 35Z" fill="#c29d9a" ${S}/><circle cx="38" cy="30" r="1.4" fill="#fff"/><circle cx="45" cy="31" r="1.6" fill="#fff"/>
      <path d="M2 46 q6 -5 10 0 q5 -6 10 0 q6 -5 12 0 q6 -5 12 0 q5 -4 12 0" fill="#a5b585" ${S1}/></svg>`
  };

  window.DECOS = [
    { id: "laterne", name: "Laterne", cost: 25, lvl: 1, side: "l", x: 7, y: 48, w: 3.2, text: "Leuchtet warm, wenn es dunkel wird." },
    { id: "vogelhaus", name: "Vogelhaus", cost: 40, lvl: 2, side: "r", x: 93, y: 46, w: 3.6, text: "Ab und zu schaut ein kleiner Vogel vorbei." },
    { id: "bank", name: "Gartenbank", cost: 50, lvl: 2, side: "l", x: 8, y: 80, w: 5.8, text: "Dein Begleiter macht hier gern Pause." },
    { id: "lichterkette", name: "Lichterkette", cost: 45, lvl: 3, fence: true, text: "Hängt am Zaun und funkelt abends." },
    { id: "vogelbad", name: "Vogelbad", cost: 60, lvl: 3, side: "r", x: 92, y: 74, w: 4.2, text: "Glitzerndes Wasser zum Planschen." },
    { id: "wimpel", name: "Wimpelkette", cost: 55, lvl: 4, fence: true, text: "Bunte Wimpel, die im Wind wippen." },
    { id: "pilze", name: "Leuchtpilze", cost: 35, lvl: 4, side: "r", x: 93, y: 97, w: 4, text: "Glimmen nachts ganz sanft." }
  ];
  window.decoSVG = (id) => svg[id] || "";
  window.decoById = (id) => DECOS.find((d) => d.id === id);

  // Zaun-Deko als Overlay über die ganze Breite (x 0..1000, y 0..60)
  window.fenceDeco = function (id) {
    if (id === "lichterkette") {
      let s = `<path d="M0 10 Q125 34 250 12 Q375 34 500 12 Q625 34 750 12 Q875 34 1000 10" fill="none" stroke="#3a3230" stroke-width="1.6"/>`;
      const cols = ["#f5d77d", "#eeb6b7", "#9fb8d6", "#f5d77d", "#c7e0b0"];
      for (let i = 0; i < 40; i++) {
        const t = (i + 0.5) / 40, x = t * 1000, seg = Math.floor(t * 4), u = t * 4 - seg, y = 11 + 22 * 4 * u * (1 - u) * (seg === 0 || seg === 3 ? 0.95 : 1);
        s += `<g class="bulb" style="animation-delay:${(i * 0.37) % 2.4}s"><circle cx="${x}" cy="${y + 4}" r="3.4" fill="${cols[i % 5]}" stroke="#3a3230" stroke-width="1"/><circle class="halo" cx="${x}" cy="${y + 4}" r="9" fill="${cols[i % 5]}" opacity=".35"/></g>`;
      }
      return s;
    }
    if (id === "wimpel") {
      let s = `<path d="M0 4 Q250 24 500 6 Q750 24 1000 4" fill="none" stroke="#3a3230" stroke-width="1.6"/>`;
      const cols = ["#eeb6b7", "#7d8ca5", "#f6d3d3", "#c29d9a", "#55647c"];
      for (let i = 0; i < 26; i++) {
        const t = (i + 0.5) / 26, x = t * 1000, h = t < 0.5 ? t * 2 : (t - 0.5) * 2, y = 5 + 18 * 4 * h * (1 - h);
        s += `<g class="flag" style="animation-delay:${-(i * 0.23)}s;transform-origin:${x}px ${y}px"><path d="M${x - 12} ${y} L${x + 12} ${y} L${x} ${y + 22}Z" fill="${cols[i % 5]}" stroke="#3a3230" stroke-width="1.2" stroke-linejoin="round"/></g>`;
      }
      return s;
    }
    return "";
  };
})();
