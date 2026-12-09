// Pets im Kawaii-Stil mit „Skelett“ (Kopf, Körper, Arme, Beine, Schwanz) – Vorder- und Seitenansicht.
// Animationen (CSS-Klassen am .pet-Element): a-idle, a-wave, a-cheer, a-cry, a-side, a-walk
(function () {
  const LN = "#5e4131";
  const S = `stroke="${LN}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const S1 = `stroke="${LN}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"`;
  const g = (cls, ox, oy, inner) => `<g class="${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;
  const HEAD = "M13 42 C13 22 31 15 50 15 C69 15 87 22 87 42 C87 58 72 66 50 66 C28 66 13 58 13 42 Z";

  // ---------- Figuren-Beschreibungen ----------
  const C = {
    hoppel: { fur: "#fffaf6", shirt: "#f6c2cc", head: "#fffaf6", ears: "bunny", inner: "#f6c2cc", nose: ["dot", "#f09aa9"], extra: "goggles" },
    kruemel: { fur: "#f4cf9f", shirt: "#c7d4ea", head: "#f4cf9f", ears: "round", earR: 7, earXY: [25, 21], inner: "#f6c2cc", nose: ["dot", "#e79a8a"], muzzle: "#fff6ea", muzzleBig: true, deco: "flask" },
    brummi: { fur: "#d2a985", shirt: "#ffffff", head: "#d2a985", ears: "round", earR: 8.5, earXY: [22, 22], inner: "#f0d6bd", nose: ["dark"], muzzle: "#f3dcc6", deco: "coat" },
    flocke: { fur: "#596a87", shirt: "#596a87", head: "#596a87", ears: "none", nose: ["beak", "#f4b065"], mask: "#fffaf6", feet: "#f4b065", deco: "tux" },
    woelkchen: { fur: "#e3d3cb", shirt: "#d6b3af", head: "#f8ede8", ears: "sheep", nose: ["dot", "#e9a3a8"], extra: "wool" },
    mieze: { fur: "#d9b3ae", shirt: "#c7d4ea", head: "#d9b3ae", ears: "cat", inner: "#f6c2cc", nose: ["tri", "#ec8fa3"], extra: "stripes", tail: true, deco: "tube" }
  };

  // ---------- Gesicht ----------
  function faceFront(c) {
    const n = c.nose[0], nc = c.nose[1];
    const nose = n === "dark" ? `<ellipse cx="0" cy="4.6" rx="2.8" ry="2" fill="${LN}"/>`
      : n === "tri" ? `<path d="M-2.6 3 h5.2 l-2.6 3z" fill="${nc}" ${S1}/>`
      : n === "beak" ? `<path d="M-3 3 h6 l-3 3.6z" fill="${nc}" ${S1}/>`
      : `<ellipse cx="0" cy="4.2" rx="2.3" ry="1.6" fill="${nc}" stroke="${LN}" stroke-width="1.2"/>`;
    const drops = (x) => [0, 1, 2].map((k) => `<path class="drop d${k}" d="M${x} 3 q2 3.2 0 4.6 q-2 -1.4 0 -4.6z" fill="#8fc4ef"/>`).join("");
    return `<g class="pet-face" transform="translate(50 45)">
      <g class="look"><g class="eyes"><ellipse cx="-16" cy="0" rx="2.6" ry="3.5" fill="${LN}"/><ellipse cx="16" cy="0" rx="2.6" ry="3.5" fill="${LN}"/></g></g>
      <g class="sleep-eyes"><path d="M-19.5 0 q3.5 3.4 7 0 M12.5 0 q3.5 3.4 7 0" stroke="${LN}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
      <g class="joy-eyes"><path d="M-19.5 1.5 q3.5 -5 7 0 M12.5 1.5 q3.5 -5 7 0" stroke="${LN}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
      <g class="cry-eyes"><path d="M-19.5 -2.2 l5.5 2.2 l-5.5 2.2 M19.5 -2.2 l-5.5 2.2 l5.5 2.2" stroke="${LN}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
      <ellipse cx="-24" cy="6.5" rx="4" ry="2.4" fill="#f6b8c2" opacity=".75"/><ellipse cx="24" cy="6.5" rx="4" ry="2.4" fill="#f6b8c2" opacity=".75"/>
      ${nose}
      <path class="m-neutral" d="M-2.5 8.4 q2.5 2 5 0" stroke="${LN}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <path class="m-happy" d="M-3.6 7.8 q3.6 5.6 7.2 0 z" fill="${LN}"/>
      <ellipse class="m-cry" cx="0" cy="10" rx="2.4" ry="1.8" fill="${LN}"/>
      <ellipse class="m-o" cx="0" cy="10.5" rx="3" ry="3.8" fill="${LN}"/>
      <g class="tears">${drops(-16)}${drops(16)}</g>
    </g>`;
  }
  function faceSide(c) {
    const n = c.nose[0], nc = c.nose[1];
    const nose = n === "dark" ? `<ellipse cx="84.2" cy="48.4" rx="2.4" ry="1.9" fill="${LN}"/>`
      : n === "tri" ? `<path d="M82.6 46.8 l3 1.7 l-3 1.7z" fill="${nc}" ${S1}/>`
      : n === "beak" ? `<path d="M82 45.6 l8 2.8 l-8 2.8z" fill="${nc}" ${S1}/>`
      : `<ellipse cx="84.6" cy="48.2" rx="1.9" ry="1.5" fill="${nc}" stroke="${LN}" stroke-width="1.1"/>`;
    const drops = [0, 1, 2].map((k) => `<path class="drop d${k}" d="M66 48 q2 3.2 0 4.6 q-2 -1.4 0 -4.6z" fill="#8fc4ef"/>`).join("");
    return `<g class="pet-face">
      <g class="eyes"><ellipse cx="66" cy="45" rx="2.4" ry="3.5" fill="${LN}"/></g>
      <g class="joy-eyes"><path d="M62.6 46.5 q3.4 -5 6.8 0" stroke="${LN}" stroke-width="2" fill="none" stroke-linecap="round"/></g>
      <g class="cry-eyes"><path d="M63.4 42.8 l5 2.2 l-5 2.2" stroke="${LN}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
      <ellipse cx="73" cy="51.5" rx="3.6" ry="2.2" fill="#f6b8c2" opacity=".75"/>
      ${nose}
      <path class="m-neutral" d="M78.6 53.2 q1.8 1.6 3.6 0" stroke="${LN}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <path class="m-happy" d="M78 52.6 q2.6 4.6 5.2 0 z" fill="${LN}"/>
      <ellipse class="m-cry" cx="80.4" cy="54.4" rx="1.8" ry="1.5" fill="${LN}"/>
      <g class="tears">${drops}</g>
    </g>`;
  }

  // ---------- Ohren & Kopf-Extras ----------
  function earsFront(c) {
    if (c.ears === "bunny") return `
      <path d="M33 22 C27 4 31 -6 37 -5 C43 -4 45 8 42 20" fill="${c.fur}" ${S}/><path d="M35 16 C32 6 34 0 37 0 C40 1 41 8 39.5 15" fill="${c.inner}"/>
      <path d="M67 22 C73 4 69 -6 63 -5 C57 -4 55 8 58 20" fill="${c.fur}" ${S}/><path d="M65 16 C68 6 66 0 63 0 C60 1 59 8 60.5 15" fill="${c.inner}"/>`;
    if (c.ears === "round") { const [x, y] = c.earXY, r = c.earR;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.fur}" ${S}/><circle cx="${x}" cy="${y}" r="${r * 0.48}" fill="${c.inner}"/>
        <circle cx="${100 - x}" cy="${y}" r="${r}" fill="${c.fur}" ${S}/><circle cx="${100 - x}" cy="${y}" r="${r * 0.48}" fill="${c.inner}"/>`; }
    if (c.ears === "cat") return `<path d="M18 30 L19 8 L39 19 Z" fill="${c.fur}" ${S}/><path d="M22 25 L22.5 14 L32 19.5 Z" fill="${c.inner}"/>
        <path d="M82 30 L81 8 L61 19 Z" fill="${c.fur}" ${S}/><path d="M78 25 L77.5 14 L68 19.5 Z" fill="${c.inner}"/>`;
    if (c.ears === "sheep") return `<ellipse cx="13" cy="40" rx="7" ry="4" fill="${c.fur}" ${S} transform="rotate(-20 13 40)"/><ellipse cx="87" cy="40" rx="7" ry="4" fill="${c.fur}" ${S} transform="rotate(20 87 40)"/>`;
    return "";
  }
  function earsSide(c) {
    if (c.ears === "bunny") return `
      <g transform="rotate(-24 40 22)"><path d="M34 22 C28 4 32 -6 38 -5 C44 -4 46 8 43 20" fill="${c.fur}" ${S}/></g>
      <g transform="rotate(-12 52 20)"><path d="M46 21 C40 3 44 -7 50 -6 C56 -5 58 7 55 19" fill="${c.fur}" ${S}/><path d="M48 15 C45 5 47 -1 50 -1 C53 0 54 7 52.5 14" fill="${c.inner}"/></g>`;
    if (c.ears === "round") { const r = c.earR;
      return `<circle cx="28" cy="23" r="${r}" fill="${c.fur}" ${S}/><circle cx="44" cy="17" r="${r}" fill="${c.fur}" ${S}/><circle cx="44" cy="17" r="${r * 0.48}" fill="${c.inner}"/>`; }
    if (c.ears === "cat") return `<path d="M30 26 L33 6 L48 17 Z" fill="${c.fur}" ${S}/><path d="M48 19 L56 2 L68 19 Z" fill="${c.fur}" ${S}/><path d="M52 16 L56.5 8 L62 16 Z" fill="${c.inner}"/>`;
    if (c.ears === "sheep") return `<ellipse cx="26" cy="42" rx="7" ry="4" fill="${c.fur}" ${S} transform="rotate(-30 26 42)"/>`;
    return "";
  }
  function headExtrasFront(c) {
    let s = "";
    if (c.muzzle && c.muzzleBig) s += `<path d="M30 50 q20 -16 40 0 q-4 13 -20 13 q-16 0 -20 -13z" fill="${c.muzzle}"/>`;
    else if (c.muzzle) s += `<ellipse cx="50" cy="52" rx="10" ry="7" fill="${c.muzzle}"/>`;
    if (c.mask) s += `<path d="M22 46 C22 30 36 26 42 32 C46 36 48 37 50 37 C52 37 54 36 58 32 C64 26 78 30 78 46 C78 58 66 63 50 63 C34 63 22 58 22 46Z" fill="${c.mask}"/>`;
    if (c.extra === "goggles") s += `<path d="M26 23 q24 -8 48 0" stroke="#7d8ca5" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="20" r="5" fill="#dcebf8" ${S}/><circle cx="60" cy="20" r="5" fill="#dcebf8" ${S}/>`;
    if (c.extra === "wool") s += `<path d="M18 33 q-4 -10 6 -13 q2 -9 12 -7 q5 -7 14 -3 q9 -4 14 3 q10 -2 12 7 q10 3 6 13 q-8 4 -16 0 q-6 5 -16 2 q-10 3 -16 -2 q-8 4 -16 0z" fill="#fffdfb" ${S}/>`;
    if (c.extra === "stripes") s += `<path d="M44 17 q1.5 5 0 8 M50 16 v9 M56 17 q-1.5 5 0 8" stroke="#a57c76" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return s;
  }
  function headExtrasSide(c) {
    let s = "";
    if (c.muzzle && c.muzzleBig) s += `<path d="M58 52 q12 -12 26 -4 q0 12 -14 14 q-10 0 -12 -10z" fill="${c.muzzle}"/>`;
    else if (c.muzzle) s += `<ellipse cx="78" cy="51" rx="7" ry="5.6" fill="${c.muzzle}"/>`;
    if (c.mask) s += `<path d="M50 44 C50 30 60 27 66 32 C72 28 84 33 85 44 C86 56 76 62 66 62 C56 62 50 55 50 44Z" fill="${c.mask}"/>`;
    if (c.extra === "goggles") s += `<path d="M22 30 q24 -14 50 -10" stroke="#7d8ca5" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="66" cy="20" r="5" fill="#dcebf8" ${S}/>`;
    if (c.extra === "wool") s += `<path d="M18 33 q-4 -10 6 -13 q2 -9 12 -7 q5 -7 14 -3 q9 -4 14 3 q10 -2 12 7 q10 3 6 13 q-8 4 -16 0 q-6 5 -16 2 q-10 3 -16 -2 q-8 4 -16 0z" fill="#fffdfb" ${S}/>`;
    if (c.extra === "stripes") s += `<path d="M46 16.5 q1.5 5 0 8 M53 16 v9 M60 17 q-1.5 5 0 8" stroke="#a57c76" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return s;
  }

  // ---------- Körper-Deko ----------
  function decoFront(c) {
    if (c.deco === "flask") return `<path d="M47.5 70 h5 v4 l5 8 q1 3 -2 3 h-11 q-3 0 -2 -3 l5 -8z" fill="#fff" ${S}/><path d="M44 81 h12 l1.4 2.2 q0 1.8 -1.8 1.8 h-11.2 q-1.8 0 -1.8 -1.8z" fill="#f6c2cc"/>`;
    if (c.deco === "coat") return `<path d="M44.5 65 l5.5 8 l5.5 -8" fill="none" ${S}/><path d="M50 73 v13" ${S}/><circle cx="46" cy="78" r="1" fill="${LN}"/><circle cx="46" cy="83" r="1" fill="${LN}"/>`;
    if (c.deco === "tux") return `<path d="M43 64 q7 5 14 0 l-1 22 h-12z" fill="#fffaf6"/><path d="M45 67 l5 2.5 l5 -2.5 v5 l-5 -2.5 l-5 2.5z" fill="#f6c2cc" ${S}/>`;
    if (c.deco === "tube") return `<rect x="57" y="70" width="6" height="14" rx="3" fill="#fff" ${S}/><rect x="57.6" y="77" width="4.8" height="6.4" rx="2.4" fill="#bfe59a"/>`;
    return "";
  }
  function decoSide(c) {
    if (c.deco === "flask") return `<path d="M56 70 h4 v3 l4 7 q1 2.4 -1.6 2.4 h-9 q-2.4 0 -1.6 -2.4 l4 -7z" fill="#fff" ${S1}/>`;
    if (c.deco === "coat") return `<path d="M58 65 v21" ${S}/><circle cx="61" cy="74" r="1" fill="${LN}"/><circle cx="61" cy="80" r="1" fill="${LN}"/>`;
    if (c.deco === "tux") return `<path d="M54 64.5 q9 4 10 6 v16 h-8z" fill="#fffaf6"/><path d="M58 66 l4 2 v-3.6z" fill="#f6c2cc" ${S1}/>`;
    if (c.deco === "tube") return `<rect x="57" y="70" width="5" height="12" rx="2.5" fill="#fff" ${S1}/><rect x="57.5" y="76" width="4" height="5.5" rx="2" fill="#bfe59a"/>`;
    return "";
  }

  // ---------- Vorderansicht ----------
  function front(c) {
    const feet = (x) => (c.feet ? `<ellipse cx="${x}" cy="98" rx="6.6" ry="2.6" fill="${c.feet}" ${S1}/>` : "");
    const armL = `<path d="M29 72 q-5 3 -4 9 q1 4 5 3 l4 -2" fill="${c.fur}" ${S}/>`;
    const armR = `<path d="M71 72 q5 3 4 9 q-1 4 -5 3 l-4 -2" fill="${c.fur}" ${S}/>`;
    const tail = c.tail ? g("p-tail", 66, 93, `<path d="M66 93 q18 1 16 -13 q-1 -8 -7 -5" fill="none" stroke="${LN}" stroke-width="6.4" stroke-linecap="round"/><path d="M66 93 q18 1 16 -13 q-1 -8 -7 -5" fill="none" stroke="${c.fur}" stroke-width="3" stroke-linecap="round"/>`) : "";
    // Arme in der vorderen Ebene (über dem Kopf): zum Augenreiben und zum Hochheben
    const rubL = `<path d="M31 69 q-2.6 -10 -2.4 -17 q0.2 -5.6 5.4 -5.6 q5 0 4.8 5.6 q-0.4 8 -2.2 17z" fill="${c.fur}" ${S}/>`;
    const rubR = `<path d="M69 69 q2.6 -10 2.4 -17 q-0.2 -5.6 -5.4 -5.6 q-5 0 -4.8 5.6 q0.4 8 2.2 17z" fill="${c.fur}" ${S}/>`;
    const upL = `<path d="M37 71 q-9 -3 -15 -12 q-3 -5 -7.5 -2 q-3.5 3 0 7.5 q6 8.5 17 11z" fill="${c.fur}" ${S}/>`;
    const upR = `<path d="M63 71 q9 -3 15 -12 q3 -5 7.5 -2 q3.5 3 0 7.5 q-6 8.5 -17 11z" fill="${c.fur}" ${S}/>`;
    return `<ellipse class="p-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".08"/><g class="p-all v-front" style="transform-origin:50px 99px">
      ${tail}
      ${g("p-legL", 42, 86, `<path d="M34 86 v9 q0 4 4 4 h12 v-13z" fill="${c.fur}" ${S}/>${feet(42)}`)}
      ${g("p-legR", 58, 86, `<path d="M66 86 v9 q0 4 -4 4 h-12 v-13z" fill="${c.fur}" ${S}/>${feet(58)}`)}
      ${g("p-armL", 33, 71, armL)}${g("p-armR", 67, 71, armR)}
      ${g("p-torso", 50, 86, `<path d="M36 64 q-6 2 -7 8 l3 6 l3 -2 v12 h30 v-12 l3 2 l3 -6 q-1 -6 -7 -8 z" fill="${c.shirt}" ${S}/><path d="M44 64.5 q6 4 12 0" fill="none" ${S}/>${decoFront(c)}`)}
      ${g("p-head", 50, 64, `${g("p-ears", 50, 24, earsFront(c))}<path d="${HEAD}" fill="${c.head}" ${S}/>${headExtrasFront(c)}${faceFront(c)}`)}
      ${g("p-rubL", 33, 69, rubL)}${g("p-rubR", 67, 69, rubR)}
      ${g("p-upL", 34, 70, upL)}${g("p-upR", 66, 70, upR)}
      ${g("p-sit", 50, 97, `<ellipse cx="38.5" cy="96.6" rx="8.4" ry="5.6" fill="${c.feet || c.fur}" ${S}/><ellipse cx="61.5" cy="96.6" rx="8.4" ry="5.6" fill="${c.feet || c.fur}" ${S}/>${c.feet ? "" : `<ellipse cx="38.5" cy="97.4" rx="3.8" ry="2.6" fill="${c.inner || "#f6c2cc"}"/><ellipse cx="61.5" cy="97.4" rx="3.8" ry="2.6" fill="${c.inner || "#f6c2cc"}"/>`}`)}
      <g class="p-gift">
        ${g("p-prize", 50, 86, `<path d="M50 79 l2.5 5.2 l5.7 .7 l-4.2 3.9 l1.1 5.6 l-5.1 -2.7 l-5.1 2.7 l1.1 -5.6 l-4.2 -3.9 l5.7 -.7z" fill="#f6c65b" ${S1}/><path d="M48.2 84.6 l1.2 -2.4" stroke="#fff6d6" stroke-width="1.3" stroke-linecap="round"/>`)}
        <rect x="31" y="84" width="38" height="17" rx="2" fill="#c7d4ea" ${S}/><path d="M31.6 92.5 h36.8" stroke="#aebfdc" stroke-width="1.2"/><rect x="47" y="84" width="6" height="17" fill="#e0607e" ${S1}/>
        <path d="M33.5 87 h11" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
        ${g("p-lid", 50, 82, `<rect x="29" y="78.4" width="42" height="7" rx="1.6" fill="#d6e1f2" ${S}/><rect x="47" y="78.4" width="6" height="7" fill="#e0607e" ${S1}/><path d="M31.5 80.6 h12" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
          <path d="M50 78.6 c-3.4 -7.6 -13 -7.2 -10.2 -1.4 c1.2 2.2 6 2.2 10.2 1.4z M50 78.6 c3.4 -7.6 13 -7.2 10.2 -1.4 c-1.2 2.2 -6 2.2 -10.2 1.4z" fill="#e0607e" ${S1}/>
          <path d="M48 78.6 l-4 6 M52 78.6 l4 6" stroke="#e0607e" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="78" r="2.4" fill="#e9798f" ${S1}/>`)}
      <g class="p-spark">${[[30, 74, 3.2], [70, 72, 3.6], [38, 66, 2.4], [63, 64, 2.8]].map(([x, y, k]) => `<path d="M${x} ${y - k} Q${x + k * 0.2} ${y - k * 0.2} ${x + k} ${y} Q${x + k * 0.2} ${y + k * 0.2} ${x} ${y + k} Q${x - k * 0.2} ${y + k * 0.2} ${x - k} ${y} Q${x - k * 0.2} ${y - k * 0.2} ${x} ${y - k}Z" fill="#f6c65b"/>`).join("")}</g>
      </g>

      <g class="p-lab">
        <ellipse cx="114" cy="99.4" rx="24" ry="2.6" fill="#000" opacity=".08"/>
        <rect x="120" y="96.6" width="18" height="3.4" rx="1.2" fill="#7d8ca5" ${S1}/><path d="M129 97 V34" stroke="${LN}" stroke-width="3.4" stroke-linecap="round"/><path d="M129 97 V34" stroke="#a9b5cc" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M129 50 H116" stroke="${LN}" stroke-width="2.6" stroke-linecap="round"/><rect x="112.5" y="47.6" width="7" height="5" rx="1.2" fill="#c29d9a" ${S1}/>
        <path d="M105.6 40 h8.8 v26 a4.4 4.4 0 0 1 -8.8 0z" fill="rgba(255,255,255,.65)" ${S}/>
        <path class="p-liq" d="M106.6 54 h6.8 v12 a3.4 3.4 0 0 1 -6.8 0z" fill="#5b8fe0"/>
        <path d="M107.4 42 v20" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>
        <g class="p-lbub"><circle cx="109" cy="66" r="1.1" fill="#fff" opacity=".8"/><circle cx="111.6" cy="64" r=".9" fill="#fff" opacity=".8"/><circle cx="110.2" cy="62" r=".8" fill="#fff" opacity=".8"/></g>
        <g class="p-steam"><path d="M108 36 q-2 -4 0 -8 q2 -4 0 -8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/><path d="M112.6 37 q2 -4 0 -7 q-2 -3 0 -6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/></g>
        <ellipse cx="110" cy="98.6" rx="8.6" ry="2.2" fill="#8e95a1" ${S1}/><rect x="107.4" y="82" width="5.2" height="16.4" rx="1" fill="#b9bec8" ${S1}/><rect x="106.6" y="90" width="6.8" height="2.6" rx="1" fill="#7f8693" ${S1}/>
        <g class="p-bflame"><path d="M110 70 C106.4 75 106.8 80 107.8 82 H112.2 C113.2 80 113.6 75 110 70z" fill="#8fb4ff" ${S1}/><path d="M110 74.6 C108.6 77 108.8 80 109.2 82 H110.8 C111.2 80 111.4 77 110 74.6z" fill="#e8f0ff"/></g>
      </g>
      <g class="p-flask">
        <path d="M45.6 58 h8.8 v8 l9 21 q1.6 5 -3.4 5 h-20 q-5 0 -3.4 -5 l9 -21z" fill="rgba(255,255,255,.7)" ${S}/>
        <path class="p-fliq" d="M43.4 79 h13.2 l4.6 10 q.6 2 -1.6 2 h-19.2 q-2.2 0 -1.6 -2z" fill="#8bd17c"/>
        <path d="M44.6 57.6 h10.8" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><path d="M47.4 62 v6 M41.6 84 l2 -5" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>
        <g class="p-fbub"><circle cx="48" cy="84" r="1.4" fill="#fff" opacity=".85"/><circle cx="52.6" cy="86" r="1.1" fill="#fff" opacity=".85"/><circle cx="50" cy="56" r="2.2" fill="#8bd17c" ${S1}/><circle cx="53" cy="50" r="1.6" fill="#8bd17c" ${S1}/></g>
      </g>
      <g class="p-soot"><ellipse cx="29" cy="49" rx="6" ry="3.4" fill="#4a3b36" opacity=".55"/><ellipse cx="70" cy="46" rx="5" ry="3" fill="#4a3b36" opacity=".5"/><ellipse cx="44" cy="28" rx="7" ry="3.4" fill="#4a3b36" opacity=".4"/><ellipse cx="60" cy="58" rx="4" ry="2.2" fill="#4a3b36" opacity=".45"/>
        <g class="p-cough"><circle cx="58" cy="60" r="3" fill="#d9d2ce"/><circle cx="62" cy="56" r="2.2" fill="#d9d2ce"/><circle cx="64" cy="52" r="1.6" fill="#d9d2ce"/></g></g>
      <g class="p-boom">
        ${[[50, 40, 30], [26, 52, 20], [74, 50, 21], [36, 24, 18], [66, 24, 19], [50, 70, 18], [18, 34, 14], [82, 32, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e9e4e1" ${S}/>`).join("")}
        ${[[50, 40, 22], [28, 50, 13], [72, 48, 14], [40, 28, 11], [62, 28, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f8f6f4"/>`).join("")}
        <path d="M50 2 l3 9 l9 -5 l-4 9 l10 2 l-10 3 l5 8 l-9 -4 l-3 9 l-3 -9 l-9 4 l5 -8 l-10 -3 l10 -2 l-4 -9 l9 5z" fill="#f6c65b" ${S1}/>
      </g>
      <g class="p-mol">
        <g class="p-bonds"><path d="M50 -6 L28 -20 M50 -6 L28 8" stroke="${LN}" stroke-width="3.6" stroke-linecap="round"/><path d="M50 -6 L28 -20 M50 -6 L28 8" stroke="#d9cfae" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M50 -9.4 H74 M50 -2.6 H74" stroke="${LN}" stroke-width="3.2" stroke-linecap="round"/><path d="M50 -9.4 H74 M50 -2.6 H74" stroke="#d9cfae" stroke-width="1.4" stroke-linecap="round"/></g>
        <g class="at at-h1"><circle cx="28" cy="-20" r="5.4" fill="#fff" ${S}/><text x="28" y="-17.4" text-anchor="middle" font-family="Archivo Black,Inter Tight,sans-serif" font-size="6.6" fill="${LN}">H</text></g>
        <g class="at at-h2"><circle cx="28" cy="8" r="5.4" fill="#fff" ${S}/><text x="28" y="10.6" text-anchor="middle" font-family="Archivo Black,Inter Tight,sans-serif" font-size="6.6" fill="${LN}">H</text></g>
        <g class="at at-o"><circle cx="74" cy="-6" r="7.4" fill="#e0607e" ${S}/><path d="M70.6 -9.6 a3.6 3.6 0 0 1 4 -1.4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/><text x="74" y="-2.8" text-anchor="middle" font-family="Archivo Black,Inter Tight,sans-serif" font-size="8" fill="#fff">O</text></g>
        <g class="at at-c"><circle cx="50" cy="-6" r="8" fill="#55647c" ${S}/><path d="M46.4 -10.2 a4 4 0 0 1 4.4 -1.6" stroke="#a9b5cc" stroke-width="1.4" fill="none" stroke-linecap="round"/><text x="50" y="-2.6" text-anchor="middle" font-family="Archivo Black,Inter Tight,sans-serif" font-size="8.6" fill="#fff">C</text></g>
        <g class="p-mspark">${[[20, -30], [82, -24], [60, 14], [14, 0]].map(([x, y]) => `<path d="M${x} ${y - 3} l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1z" fill="#f6c65b"/>`).join("")}</g>
      </g>
      <g class="p-fx">
        <g class="fx-z"><text x="70" y="8" font-family="Archivo Black,Inter Tight,sans-serif" font-size="11" fill="${LN}">z</text><text x="78" y="-2" font-family="Archivo Black,Inter Tight,sans-serif" font-size="14" fill="${LN}">z</text><text x="88" y="-14" font-family="Archivo Black,Inter Tight,sans-serif" font-size="17" fill="${LN}">Z</text></g>
        <g class="fx-note"><path d="M16 4 v-12 l8 -2 v12" fill="none" ${S}/><circle cx="14" cy="5" r="3" fill="${LN}"/><circle cx="22" cy="3" r="3" fill="${LN}"/></g>
        <g class="fx-note n2"><path d="M80 0 v-11" fill="none" ${S}/><path d="M80 -11 q5 2 5 7" fill="none" ${S}/><circle cx="78" cy="1" r="3" fill="${LN}"/></g>
        <g class="fx-q"><circle cx="80" cy="-4" r="11" fill="#fff" ${S}/><path d="M76.4 -7.5 q0 -4 3.8 -4 q3.8 0 3.8 3.6 q0 2.4 -3.8 3.8 v2" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><circle cx="80.2" cy="3" r="1.4" fill="${LN}"/></g>
        <g class="fx-h"><path d="M20 2 c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4z" fill="#f08aa3" ${S1}/></g>
        <g class="fx-h h2"><path d="M80 -4 c-2.4 -3.2 -7.2 -.8 -4.8 3.2 l4.8 4.8 l4.8 -4.8 c2.4 -4 -2.4 -6.4 -4.8 -3.2z" fill="#f08aa3" ${S1}/></g>
      </g>
    </g>`;
  }
  // ---------- Seitenansicht (schaut nach rechts) ----------
  function side(c) {
    const leg = (cls, shade) => `<g transform="translate(${shade ? -4 : 1} 0)">` + g(cls, 50, 86, `<path d="M44 85 v11 q0 3 3 3 h7 q4 0 4 -3 v-11z" fill="${c.fur}" ${S} ${shade ? 'style="filter:brightness(.88)"' : ""}/>${c.feet ? `<path d="M45 97.5 q0 2 2 2 h9 q4 0 4 -2.4 q-1 -1.6 -4 -1.6 h-9 q-2 0 -2 2z" fill="${c.feet}" ${S1}/>` : ""}<path d="M47 96 h7" stroke="${LN}" stroke-width="1" opacity=".35"/>`) + `</g>`;
    const arm = (cls, shade) => g(cls, 51, 68, `<path d="M48 66.5 q-3.4 7.5 -1.6 14.5 q1.8 3.4 5 1.2 q1.4 -7.6 -0.6 -15.7z" fill="${c.fur}" ${S} ${shade ? 'style="filter:brightness(.9)"' : ""}/>`);
    const tail = c.tail ? g("p-tail", 37, 84, `<path d="M38 84 q-17 2 -16 -12 q1 -8 7 -5" fill="none" stroke="${LN}" stroke-width="6.4" stroke-linecap="round"/><path d="M38 84 q-17 2 -16 -12 q1 -8 7 -5" fill="none" stroke="${c.fur}" stroke-width="3" stroke-linecap="round"/>`) : "";
    return `<ellipse class="p-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".08"/><g class="p-pond" style="transform-origin:131px 99px">
        <ellipse cx="131" cy="99" rx="27" ry="7.6" fill="#c3eef4" ${S}/>
        <path d="M113 98.6 q3 -1.6 6 0 M135 101.6 q3 -1.6 6 0 M126 96.4 q2.4 -1.3 4.8 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <path d="M151 95 q1 -6 -1 -10 M154 96 q0 -4 2 -7" stroke="#738650" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <ellipse class="p-ring r1" cx="126" cy="97" rx="5" ry="1.6" fill="none" stroke="#fff" stroke-width="1.3"/>
        <ellipse class="p-ring r2" cx="126" cy="97" rx="5" ry="1.6" fill="none" stroke="#fff" stroke-width="1.3"/>
      </g><g class="p-camp">
        <circle class="p-glow" cx="112" cy="86" r="26" fill="url(#cglow)"/>
        <defs><radialGradient id="cglow"><stop offset="0" stop-color="#ffb36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient></defs>
        <g class="p-logs" style="transform-origin:112px 98px">
          <ellipse cx="112" cy="99.4" rx="18" ry="2.6" fill="#000" opacity=".1"/>
          <rect x="97" y="93" width="30" height="5.6" rx="2.8" fill="#a16854" ${S1} transform="rotate(13 112 96)"/><rect x="97" y="93" width="30" height="5.6" rx="2.8" fill="#8c5a48" ${S1} transform="rotate(-13 112 96)"/>
          <circle cx="98.6" cy="99" r="1.6" fill="#d9a98a" ${S1}/><circle cx="125.4" cy="99" r="1.6" fill="#d9a98a" ${S1}/>
          ${[[94, 98.4, 4.4, 3], [130, 98.4, 4.4, 3], [100.6, 100, 3.6, 2.4], [123.4, 100, 3.6, 2.4]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#9aa5a6" ${S1}/>`).join("")}
        </g>
        <g class="p-flames" style="transform-origin:112px 96px">
          <path class="fl1" d="M112 68 C103 78 99 88 104 95 H120 C125 88 121 78 112 68z" fill="#ff8e5a" ${S1}/>
          <path class="fl2" d="M112 76 C106.6 83 105 90 108 95 H116 C119 90 117.4 83 112 76z" fill="#f6c65b"/>
          <path class="fl3" d="M112 84 C109.6 88 109.4 92 110.6 95 H113.4 C114.6 92 114.4 88 112 84z" fill="#fff3c4"/>
        </g>
        <g class="p-sparks"><circle cx="108" cy="70" r="1" fill="#f6c65b"/><circle cx="116" cy="66" r=".8" fill="#ff8e5a"/><circle cx="112" cy="62" r=".9" fill="#f6c65b"/></g>
        <g class="p-smoke"><circle cx="112" cy="86" r="4" fill="#cfc8c4"/><circle cx="114" cy="78" r="3" fill="#d9d2ce"/><circle cx="111" cy="70" r="2.2" fill="#e3dcd8"/></g>
      </g><g class="p-all v-side" style="transform-origin:50px 99px">
      ${tail}
      ${arm("p-armB", true)}${leg("p-legB", true)}${leg("p-legF")}
      
      ${g("p-torso", 50, 86, `<path d="M41 63.5 q-6 1 -6 7 v16.5 h30 v-16.5 q0 -6 -6 -7z" fill="${c.shirt}" ${S}/><path d="M51 64 q5 3.4 10 0.6" fill="none" ${S}/>${decoSide(c)}`)}
      ${g("p-sitS", 50, 92, `<path d="M42 87 h18 q5 0 5 4.6 q0 4.6 -5 4.6 h-18z" fill="${c.fur}" ${S} style="filter:brightness(.9)" transform="translate(-3 -1.4)"/><path d="M42 89 h20 q5 0 5 4.6 q0 4.6 -5 4.6 h-20z" fill="${c.fur}" ${S}/>${c.feet ? `<ellipse cx="66.4" cy="93.6" rx="2.6" ry="4.4" fill="${c.feet}" ${S1}/>` : `<ellipse cx="66" cy="93.6" rx="1.8" ry="2.8" fill="${c.inner || "#f6c2cc"}"/>`}`)}
      ${arm("p-armF")}
      ${g("p-head", 50, 64, `${g("p-ears", 45, 24, earsSide(c))}<path d="${HEAD}" fill="${c.head}" ${S}/>${headExtrasSide(c)}${faceSide(c)}`)}
      ${g("p-rubF", 51, 68, `<path d="M49 68 q5 -12 12.5 -19.5 q4 -4 7 -1 q2.6 3 -0.6 6.4 q-7 7 -11 16z" fill="${c.fur}" ${S}/>`)}
      ${g("p-upF", 51, 68, `<path d="M49 67 q8 -6 12 -16 q2.4 -5 6.6 -3.4 q3.6 2 1.6 6.6 q-4.6 10 -14 16z" fill="${c.fur}" ${S}/>`)}
    </g><g class="p-stick" style="transform-origin:62.6px 83.9px">
        <path d="M62.6 83.9 L108 66" stroke="${LN}" stroke-width="3" stroke-linecap="round"/><path d="M62.6 83.9 L108 66" stroke="#b9806a" stroke-width="1.4" stroke-linecap="round"/>
        <g transform="rotate(-21.6 108.6 65.6)"><rect class="p-mm1" x="105" y="62.6" width="8" height="6.4" rx="2.4" fill="#fffaf0" ${S1}/><path class="p-mmtop" d="M106 63.6 h6" stroke="#b77a4a" stroke-width="1.4" stroke-linecap="round"/></g>
        <path class="p-mmsteam" d="M108 58 q-2 -3 0 -6 q2 -3 0 -6" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      </g>
      <g class="p-mm2" style="transform-origin:73px 64px"><rect x="69" y="60.8" width="8" height="6.4" rx="2.4" fill="#e3b27a" ${S1}/><path d="M70 62 h6" stroke="#a8693c" stroke-width="1.3" stroke-linecap="round"/></g>
      <g class="p-yum"><path d="M84 6 c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4z" fill="#f08aa3" ${S1}/></g><g class="p-fishing">
        <g class="p-rod" style="transform-origin:64px 74px">
          <path d="M64 74 L126 34" stroke="${LN}" stroke-width="3.6" stroke-linecap="round"/><path d="M64 74 L126 34" stroke="#a16854" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M64 74 L74 67.6" stroke="${LN}" stroke-width="4.6" stroke-linecap="round"/>
          <circle cx="70" cy="70.2" r="2.6" fill="#d9cfae" ${S1}/>
          <path class="p-line1" d="M126 34 V96" stroke="${LN}" stroke-width=".9" fill="none" pathLength="1" stroke-dasharray="1 1"/>
          <g class="p-bob"><path d="M126 92 a3 3 0 0 1 0 6 a3 3 0 0 1 0 -6z" fill="#fff" ${S1}/><path d="M123 95 a3 3 0 0 1 6 0z" fill="#e0607e"/><path d="M123 95 h6" stroke="${LN}" stroke-width="1"/></g>
        </g>
        <path class="p-line2" d="M111.6 11.8 V49" stroke="${LN}" stroke-width=".9"/>
        <g class="p-fish" style="transform-origin:111.6px 49px">
          <path d="M111.6 49 q5.4 5 0 15.6 q-5.4 -10.6 0 -15.6z" fill="#ff9a6b" ${S1}/>
          <path d="M111.6 63.4 l-4 5 h8z" fill="#ff9a6b" ${S1}/>
          <path d="M109 57 q2.6 1.6 5.2 0" stroke="${LN}" stroke-width=".9" fill="none" opacity=".6"/>
          <circle cx="110" cy="52.4" r=".9" fill="${LN}"/>
          <g class="p-fspark"><path d="M121 50 l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1z" fill="#f6c65b"/><path d="M100 58 l.7 -2 l.7 2 l2 .7 l-2 .7 l-.7 2 l-.7 -2 l-2 -.7z" fill="#f6c65b"/></g>
        </g>
        <g class="p-alert"><circle cx="72" cy="-6" r="7.4" fill="#fff" ${S}/><path d="M72 -10.2 v4.6" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><circle cx="72" cy="-1.8" r="1.3" fill="${LN}"/></g>
      </g>`;
  }

  // ---------- Rückansicht (läuft vom Betrachter weg) ----------
  function back(c) {
    const feet = (x) => (c.feet ? `<ellipse cx="${x}" cy="98" rx="6.6" ry="2.6" fill="${c.feet}" ${S1}/>` : "");
    const armL = `<path d="M29 72 q-5 3 -4 9 q1 4 5 3 l4 -2" fill="${c.fur}" ${S}/>`;
    const armR = `<path d="M71 72 q5 3 4 9 q-1 4 -5 3 l-4 -2" fill="${c.fur}" ${S}/>`;
    let hx = "";
    if (c.extra === "goggles") hx += `<path d="M14 40 q36 12 72 0" stroke="#7d8ca5" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    if (c.extra === "wool") hx += `<path d="M16 40 q-6 -14 6 -20 q4 -10 14 -7 q6 -6 14 -2 q8 -4 14 2 q10 -3 14 7 q12 6 6 20 q-6 8 -16 6 q-8 6 -18 4 q-10 2 -18 -4 q-10 2 -16 -6z" fill="#fffdfb" ${S}/>`;
    if (c.extra === "stripes") hx += `<path d="M40 18 q2 8 0 14 M50 16 v16 M60 18 q-2 8 0 14 M30 30 q4 4 3 9 M70 30 q-4 4 -3 9" stroke="#a57c76" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    if (c.mask) hx += `<path d="M46 60 q4 3 8 0" stroke="${LN}" stroke-width="1.4" fill="none" opacity=".4"/>`;
    const tail = c.tail ? g("p-tail", 50, 86, `<path d="M50 86 q16 -2 15 -18 q-1 -9 -8 -6" fill="none" stroke="${LN}" stroke-width="6.4" stroke-linecap="round"/><path d="M50 86 q16 -2 15 -18 q-1 -9 -8 -6" fill="none" stroke="${c.fur}" stroke-width="3" stroke-linecap="round"/>`)
      : c.ears === "bunny" || c.ears === "sheep" ? g("p-tail", 50, 84, `<circle cx="50" cy="84" r="5" fill="${c.fur}" ${S}/>`) : "";
    return `<ellipse class="p-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".08"/><g class="p-all v-back" style="transform-origin:50px 99px">
      ${g("p-legL", 42, 86, `<path d="M34 86 v9 q0 4 4 4 h12 v-13z" fill="${c.fur}" ${S}/>${feet(42)}`)}
      ${g("p-legR", 58, 86, `<path d="M66 86 v9 q0 4 -4 4 h-12 v-13z" fill="${c.fur}" ${S}/>${feet(58)}`)}
      ${g("p-armL", 33, 71, armL)}${g("p-armR", 67, 71, armR)}
      ${g("p-torso", 50, 86, `<path d="M36 64 q-6 2 -7 8 l3 6 l3 -2 v12 h30 v-12 l3 2 l3 -6 q-1 -6 -7 -8 z" fill="${c.shirt}" ${S}/><path d="M44 64.5 q6 -2 12 0" fill="none" ${S1}/><path d="M50 68 v16" stroke="${LN}" stroke-width="1.2" opacity=".3"/>`)}
      ${tail}
      ${g("p-head", 50, 64, `${g("p-ears", 50, 24, earsFront(c))}<path d="${HEAD}" fill="${c.mask ? c.fur : c.head}" ${S}/>${hx}`)}
    </g>`;
  }

  window.PETS = [
    { id: "hoppel", label: "Hoppel" },
    { id: "kruemel", label: "Krümel" },
    { id: "brummi", label: "Brummi" },
    { id: "flocke", label: "Flocke" },
    { id: "woelkchen", label: "Wölkchen" },
    { id: "mieze", label: "Mieze" }
  ];
  window.PET_ANIMS = [
    { id: "idle", label: "Stehen" }, { id: "wave", label: "Winken" }, { id: "cheer", label: "Jubeln" },
    { id: "cry", label: "Weinen" }, { id: "side", label: "Seitlich" }, { id: "walk", label: "Laufen (Seite)" },
    { id: "walkdown", label: "Laufen (nach vorne)" }, { id: "walkup", label: "Laufen (nach hinten)" },
    { id: "hop", label: "Hüpfen" }, { id: "dance", label: "Tanzen" }, { id: "sleep", label: "Schlafen" }, { id: "yawn", label: "Gähnen" },
    { id: "think", label: "Nachdenken" }, { id: "look", label: "Umschauen" }, { id: "love", label: "Verliebt" },
    { id: "gift", label: "Geschenk auspacken" }, { id: "fish", label: "Angeln" },
    { id: "camp", label: "Lagerfeuer & Marshmallow" }, { id: "fehling", label: "Fehling-Probe" }, { id: "boom", label: "Experiment geht schief" }, { id: "molekuel", label: "Molekül bauen" }
  ];
  window.petSVG = (id, view) => (C[id] ? `<svg viewBox="0 -8 100 110" aria-hidden="true">${view === "side" ? side(C[id]) : view === "back" ? back(C[id]) : front(C[id])}</svg>` : "");

  const viewOf = (a) => (a === "side" || a === "walk" || a === "fish" || a === "camp" ? "side" : a === "walkup" ? "back" : "front");
  // Animation setzen: el = .pet (mit data-pet), name aus PET_ANIMS
  window.petPlay = function (el, name) {
    const id = el.dataset.pet;
    const view = viewOf(name);
    if (id && el.dataset.view !== view) {
      const old = el.querySelector("svg"); if (old) old.remove();
      el.insertAdjacentHTML("afterbegin", petSVG(id, view));
      el.dataset.view = view;
    }
    PET_ANIMS.forEach((a) => el.classList.remove("a-" + a.id));
    el.classList.add("a-" + name);
  };
  // fertiges Pet-Element als HTML
  window.petEl = function (id, anim, extraClass) {
    const v = viewOf(anim);
    return `<div class="pet ${extraClass || ""} a-${anim || "idle"}" data-pet="${id}" data-view="${v}">${petSVG(id, v)}<div class="pet-say"></div></div>`;
  };

  // Begleiter laufen frei über eine Fläche und weichen Elementen aus (avoid = Selektor)
  // list: [{ id, name? }] – mit name bekommt der Begleiter ein Namensschild
  window.petRoam = function (box, list, avoid) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const IDLE = ["idle", "idle", "side", "side", "look", "look", "hop", "dance", "think", "yawn", "love", "wave", "cheer", "sleep", "gift", "fish", "camp", "fehling", "boom", "molekuel"];
    const HOLD = { sleep: 6500, dance: 3800, yawn: 3000, think: 3500, love: 3000, hop: 2600, look: 3200, gift: 6000, fish: 8000, camp: 10000, fehling: 7000, boom: 5000, molekuel: 6000 };
    const area = () => { const r = box.getBoundingClientRect(); return { w: r.width, h: r.height }; };
    const walkers = list.map((m) => {
      const el = document.createElement("div"); el.className = "roam";
      el.innerHTML = petEl(m.id, "idle") + (m.name ? `<span class="me-tag">${String(m.name).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";")}</span>` : "");
      box.appendChild(el);
      const o = { el, pe: el.querySelector(".pet"), x: 0, y: 0, t: 0, own: !!m.name };
      o.pe.onclick = (e) => {
        e.stopPropagation(); clearTimeout(o.t);
        const cs = getComputedStyle(o.el); o.x = parseFloat(cs.left); o.y = parseFloat(cs.top); o.moving = false;
        o.el.style.transition = "none"; put(o); o.pe.classList.remove("flip");
        petPlay(o.pe, ["wave", "cheer", "love", "dance", "hop"][Math.floor(Math.random() * 5)]);
        o.t = setTimeout(() => { petPlay(o.pe, "idle"); o.t = setTimeout(() => go(o), 1500); }, 2200);
      };
      return o;
    });
    const pw = () => (walkers[0] ? walkers[0].pe.offsetWidth : 60), ph = () => (walkers[0] ? walkers[0].pe.offsetHeight : 66);
    const blocks = () => { const b = box.getBoundingClientRect(), pad = 8; return [...document.querySelectorAll(avoid)].map((e) => { const m = e.getBoundingClientRect(); return { l: m.left - b.left - pad, r: m.right - b.left + pad, t: m.top - b.top - pad, b: m.bottom - b.top + pad }; }); };
    const hit1 = (x, y, k) => { const w = pw() / 2, h = ph(); return x + w > k.l && x - w < k.r && y > k.t && y - h < k.b; };
    const hits = (x, y, ks) => ks.some((k) => hit1(x, y, k));
    const free = (x0, y0, x1, y1, ks) => { const n = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12)); for (let i = 1; i <= n; i++) { const t = i / n; if (hits(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, ks)) return false; } return true; };
    const randAny = () => { const a = area(), m = pw() / 2 + 6; return [m + Math.random() * Math.max(1, a.w - 2 * m), ph() + 10 + Math.random() * Math.max(1, a.h - ph() - 16)]; };
    // Abstand halten: Ziele weit weg von den anderen, Wege kreuzen sich nicht
    const segDist = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1; const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l)); return Math.hypot(px - ax - t * vx, py - ay - t * vy); };
    const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
    const rand = (o) => {
      const ks = blocks(), others = walkers.filter((q) => q !== o && q.placed);
      let best = null, bestScore = -1;
      for (let i = 0; i < 90; i++) {
        const [x, y] = randAny();
        if (hits(x, y, ks) || (o && o.placed && !free(o.x, o.y, x, y, ks))) continue;
        let score = 9999;
        for (const q of others) {
          score = Math.min(score, Math.hypot(x - q.x, (y - q.y) * 1.4));
          if (o && o.placed) {
            score = Math.min(score, segDist(q.x, q.y, o.x, o.y, x, y) * 1.2);
            if (q.moving && cross([o.x, o.y], [x, y], [q.sx, q.sy], [q.x, q.y])) score = Math.min(score, 1);
          }
        }
        if (score > bestScore) { bestScore = score; best = [x, y]; }
        if (score > pw() * 3) break;
      }
      return best || (o && o.placed ? [o.x, o.y] : randAny());
    };
    function put(o) { o.el.style.left = o.x + "px"; o.el.style.top = o.y + "px"; o.el.style.zIndex = Math.round(o.y) + (o.own ? 2000 : 0); }
    function rest(o) {
      o.pe.classList.remove("flip");
      const a = IDLE[Math.floor(Math.random() * IDLE.length)];
      petPlay(o.pe, a);
      if (a === "side" && Math.random() < 0.5) o.pe.classList.add("flip");
      if ((a === "fish" || a === "camp" || a === "fehling") && o.x + pw() * 1.15 > area().w) o.pe.classList.add("flip");
      o.t = setTimeout(() => { if (HOLD[a]) petPlay(o.pe, "idle"); o.t = setTimeout(() => go(o), HOLD[a] ? 600 : 0); }, HOLD[a] || 1500 + Math.random() * 3000);
    }
    function go(o) {
      if (!document.body.contains(o.el)) return;
      const [tx, ty] = rand(o), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
      if (d < 20) return rest(o);
      const dur = Math.max(0.8, d / 60);
      if (Math.abs(dx) > Math.abs(dy) * 0.9) { petPlay(o.pe, "walk"); o.pe.classList.toggle("flip", dx < 0); }
      else { o.pe.classList.remove("flip"); petPlay(o.pe, dy > 0 ? "walkdown" : "walkup"); }
      o.el.style.transition = `left ${dur}s linear, top ${dur}s linear`;
      o.sx = o.x; o.sy = o.y; o.moving = true;
      o.x = tx; o.y = ty; put(o);
      o.t = setTimeout(() => { o.moving = false; rest(o); }, dur * 1000);
    }
    requestAnimationFrame(() => walkers.forEach((o, i) => {
      [o.x, o.y] = rand(); o.placed = true; o.el.style.transition = "none"; put(o);
      if (o.own) { petPlay(o.pe, "wave"); o.t = setTimeout(() => { petPlay(o.pe, "idle"); if (!reduce) o.t = setTimeout(() => go(o), 800); }, 2000); }
      else if (!reduce) o.t = setTimeout(() => go(o), 400 + i * 500);
    }));
    let last = area();
    const ro = new ResizeObserver(() => {
      if (!document.body.contains(box)) { walkers.forEach((o) => clearTimeout(o.t)); return ro.disconnect(); }
      const a = area(); if (Math.abs(a.w - last.w) + Math.abs(a.h - last.h) < 4) return; last = a;
      walkers.forEach((o) => (o.placed = false));
      walkers.forEach((o) => { clearTimeout(o.t); o.moving = false; [o.x, o.y] = rand(); o.placed = true; o.el.style.transition = "none"; o.pe.classList.remove("flip"); petPlay(o.pe, "idle"); put(o); if (!reduce) o.t = setTimeout(() => go(o), 800 + Math.random() * 1500); });
    });
    ro.observe(box);
    return { stop() { walkers.forEach((o) => clearTimeout(o.t)); ro.disconnect(); } };
  };

  const SAY_OK = ["Super!", "Yay! 🎉", "Richtig!", "Stark!", "Weiter so!"];
  const SAY_NO = ["Oh nein …", "Nicht schlimm!", "Knapp daneben", "Nächstes Mal!", "Hmm …"];
  // Reaktion auf Antworten: jubeln oder weinen, danach zurück
  window.petReact = function (el, ok, quiet) {
    if (!el) return;
    const back = el.dataset.rest || "idle";
    petPlay(el, ok ? "cheer" : "cry");
    clearTimeout(el._t);
    el._t = setTimeout(() => { petPlay(el, back); el.dispatchEvent(new Event("petdone")); }, ok ? 1900 : 2900);
    if (!quiet) {
      const say = el.querySelector(".pet-say");
      if (say) {
        const list = ok ? SAY_OK : SAY_NO;
        say.textContent = list[Math.floor(Math.random() * list.length)];
        say.classList.remove("show"); void say.offsetWidth; say.classList.add("show");
      }
    }
    if (ok) for (let i = 0; i < 6; i++) {
      const h = document.createElement("span");
      h.className = "pet-fx";
      h.textContent = ["❤", "✦", "❤", "✧"][i % 4];
      h.style.setProperty("--dx", (Math.random() * 2 - 1) * 3 + "rem");
      h.style.setProperty("--dy", -(2.5 + Math.random() * 2.5) + "rem");
      h.style.animationDelay = i * 60 + "ms";
      el.appendChild(h);
      setTimeout(() => h.remove(), 1300);
    }
  };
})();
