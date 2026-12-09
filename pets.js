// Begleiter mit Skelett: Knochen (Kopf, Rumpf, Ober-/Unterarme, Beine, Ohren, Schwanz, Mütze, Schal, Tasche),
// Federn für Nachschwingen, Blinzeln, Blickrichtung und eigene Bewegungen je Figur.
// Ansichten: vorne, Seite (schaut nach rechts, .flip spiegelt), hinten.
// Öffentlich: PETS, PET_ANIMS, petSVG, petEl, petPlay, petRoam, petReact.
(function () {
  const LN = "#4a3428";
  const st = (w) => `stroke="${LN}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const S = st(2.2), S1 = st(1.5), S2 = st(1.1);
  const B = (name, px, py, inner) => `<g class="b-${name}" data-p="${px},${py}">${inner}</g>`;
  const F = (name, inner, attrs) => `<g class="f-${name}" ${attrs || ""}>${inner}</g>`;
  const circ = (cs, fill, sw) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${st(sw)}/>`).join("") + cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - sw / 2}" fill="${fill}"/>`).join("");
  const thick = (d, col, w) => `<path d="${d}" fill="none" stroke="${LN}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // ---------- Figuren (Farben nach Vorlage) ----------
  const C = {
    hoppel: { fur: "#fffaf6", shade: "#ece0da", inner: "#f6b3c0", body: "#fffaf6", sleeve: "#f5b6c4", arm: "#fffaf6", fore: "#fffaf6", leg: "#fffaf6", shoe: "#f29db2", eye: [12.5, 45], my: 54, nose: "#f19aab", ears: "bunny", prop: "carrot", puff: true },
    kruemel: { fur: "#f2c991", shade: "#e2b47a", inner: "#f3c3ad", muzzle: "#fbe8cc", body: "#f2c991", sleeve: "#f2c991", fore: "#f2c991", leg: "#f2c991", eye: [12, 44.5], my: 54.5, nose: "#5a3a2c", ears: "bear", prop: "cookie", prop2: "cookie" },
    brummi: { fur: "#b98b61", shade: "#a47650", inner: "#e4c39e", muzzle: "#ecd3b3", body: "#efe2cc", sleeve: "#fbfaf6", fore: "#fbfaf6", leg: "#9b7454", shoe: "#6e4c36", eye: [11.5, 44.5], my: 54.5, nose: "#4a3428", ears: "bear", prop: "clip", prop2: "flask" },
    flocke: { fur: "#3f5e8f", shade: "#33507c", body: "#3f5e8f", sleeve: "#3f5e8f", fore: "#3f5e8f", leg: "#3f5e8f", feet: "#f3a24c", eye: [10.5, 44.5], my: 54, ears: "none", beak: "#f3a24c", prop: "mug", flipper: true },
    woelkchen: { fur: "#fcf2ea", shade: "#eee0d6", inner: "#f4b8c0", body: "#d9a8ae", sleeve: "#d9a8ae", fore: "#fcf2ea", leg: "#fcf2ea", hoof: "#bba79c", eye: [10, 48], my: 56, nose: "#f19aab", ears: "sheep", prop: "daisy", puff: true },
    mieze: { fur: "#dcb68c", shade: "#c9a178", inner: "#f4b0b8", muzzle: "#f7e8d5", body: "#dcb68c", sleeve: "#dcb68c", fore: "#dcb68c", leg: "#dcb68c", stripe: "#a87c53", eye: [12.5, 45], my: 54, nose: "#ef8fa0", ears: "cat", prop: "milk", tail: true }
  };
  const HEAD = "M50 18 C72 18 86 29 86 45 C86 61 71 69 50 69 C29 69 14 61 14 45 C14 29 28 18 50 18Z";
  const HEADS = "M50 27 C68 27 79 36 79 49 C79 62 67 69 50 69 C33 69 21 62 21 49 C21 36 32 27 50 27Z"; // Schafgesicht
  const headPath = (c) => (c.ears === "sheep" ? HEADS : HEAD);

  // ---------- Dinge in der Hand ----------
  function prop(kind, x, y, side) {
    const t = (inner, r) => `<g transform="translate(${x} ${y}) rotate(${r || 0})">${inner}</g>`;
    if (kind === "carrot") return t(`<path d="M-3.4 -1 Q0 -3 3.4 -1 L0.6 13 Q0 14.4 -0.6 13Z" fill="#f28c3e" ${S1}/><path d="M-1.6 3 h2.4 M-1 7 h1.8" stroke="${LN}" stroke-width="1" opacity=".5"/><path d="M0 -1.6 Q-4 -7 -6 -6 M0 -1.6 Q0 -8 2 -8.4 M0 -1.6 Q4 -6 6.4 -5" stroke="#7aa25a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, 150);
    if (kind === "cookie") return t(`<circle r="5.4" fill="#d99b58" ${S1}/><circle r="3.8" fill="none" stroke="#c4843f" stroke-width=".8" opacity=".6"/><circle cx="-2" cy="-1.4" r="1" fill="#5a3826"/><circle cx="1.8" cy="-2" r=".9" fill="#5a3826"/><circle cx=".6" cy="2" r="1" fill="#5a3826"/><circle cx="-2.4" cy="2.2" r=".7" fill="#5a3826"/>`, 0);
    if (kind === "clip") return t(`<rect x="-6" y="-8" width="12" height="15" rx="1.6" fill="#a8774f" ${S1}/><rect x="-4.4" y="-5.6" width="8.8" height="11" rx=".8" fill="#fffaf2"/><rect x="-2.4" y="-9.4" width="4.8" height="3" rx="1" fill="#9aa4ad" ${S2}/><path d="M-3 -2.6 h6 M-3 0 h6 M-3 2.6 h4" stroke="#9fb0c4" stroke-width=".9"/><path d="M1.6 3.6 l1 1 l2 -2.4" stroke="#7aa25a" stroke-width="1.1" fill="none"/>`, side === "s" ? 0 : -8);
    if (kind === "flask") return t(`<path d="M-1.8 -9 h3.6 v4 l4.6 9 q1 3 -2 3 h-8.8 q-3 0 -2 -3 l4.6 -9z" fill="rgba(255,255,255,.75)" ${S1}/><path d="M-5.8 3 q5.8 -2 11.6 0 l.6 1.4 q.6 2.6 -2 2.6 h-8.8 q-2.6 0 -2 -2.6z" fill="#7ccf72"/><circle cx="-1" cy="4" r=".9" fill="#fff"/><circle cx="1.6" cy="2" r=".7" fill="#fff"/>${F("fbub", `<circle cx="0" cy="-11" r="1.2" fill="#9be08f" ${S2}/><circle cx="1.6" cy="-15" r=".9" fill="#9be08f" ${S2}/>`)}`, 0);
    if (kind === "mug") return t(`<path d="M-5 -6 h10 v9 q0 4 -4 4 h-2 q-4 0 -4 -4z" fill="#fffaf6" ${S1}/><path d="M5 -3.6 q4 0 4 3 q0 3 -4 3" fill="none" ${S1}/><ellipse cx="0" cy="-6" rx="5" ry="1.4" fill="#8a5a3c" ${S2}/><path d="M-3 -1 h6" stroke="#f29db2" stroke-width="2"/>${F("steam", `<path d="M-1.6 -9 q-1.6 -2.4 0 -4.8 q1.6 -2.4 0 -4.8 M2 -9.4 q1.4 -2 0 -4 q-1.4 -2 0 -4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/>`)}`, 0);
    if (kind === "daisy") return t(`<path d="M0 6 Q1 -2 0 -10" stroke="#6f9a50" stroke-width="1.8" fill="none"/><path d="M0 0 q-4 -1 -5 -4 q3 0 5 3" fill="#8fbf6a" ${S2}/><g transform="translate(0 -11)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="0" cy="-3.6" rx="1.8" ry="3" fill="#fffdf9" stroke="${LN}" stroke-width=".8" transform="rotate(${a})"/>`).join("")}<circle r="2" fill="#f5c94e" ${S2}/></g>`, -10);
    if (kind === "milk") return t(`<path d="M-4.6 -6 L0 -10 L4.6 -6 V7 Q4.6 8 3.6 8 H-3.6 Q-4.6 8 -4.6 7Z" fill="#f7c3d0" ${S1}/><path d="M-4.6 -6 L0 -10 L4.6 -6Z" fill="#fff4f6" ${S2}/><rect x="-3.4" y="-3" width="6.8" height="7" rx="1.4" fill="#fff"/><path d="M0 -1.6 q-2.4 0 -2 2.4 q.4 2.2 2 3 q1.6 -.8 2 -3 q.4 -2.4 -2 -2.4z" fill="#e2545f"/><path d="M-.8 -1.8 l.8 -1 l.8 1" stroke="#6f9a50" stroke-width=".9" fill="none"/><path d="M1.4 -9 L3.8 -15" stroke="#e2545f" stroke-width="1.6" stroke-linecap="round"/>`, 0);
    return "";
  }

  // ---------- Gesichter ----------
  const MOUTHS = ["smile", "open", "o", "sad", "chew"];
  function faceF(c) {
    const [dx, ey] = c.eye, my = c.my, L = 50 - dx, R = 50 + dx;
    const eye = (x) => `<ellipse cx="${x}" cy="${ey}" rx="3.4" ry="4.4" fill="${LN}"/><circle cx="${x + 1.2}" cy="${ey - 1.7}" r="1.35" fill="#fff"/><circle cx="${x - 1.1}" cy="${ey + 1.7}" r=".6" fill="#fff" opacity=".85"/>`;
    let s = `<ellipse cx="${L - 8.5}" cy="${ey + 8}" rx="4.8" ry="2.8" fill="#f5a6b4" opacity=".7"/><ellipse cx="${R + 8.5}" cy="${ey + 8}" rx="4.8" ry="2.8" fill="#f5a6b4" opacity=".7"/>`;
    s += F("eyes", `<g class="f-pupils">${eye(L)}${eye(R)}</g>`, `data-c="50,${ey}"`);
    s += F("eh", `<path d="M${L - 4} ${ey + 1.6} q4 -6 8 0 M${R - 4} ${ey + 1.6} q4 -6 8 0" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    s += F("ec", `<path d="M${L - 4} ${ey} q4 3.6 8 0 M${R - 4} ${ey} q4 3.6 8 0" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    s += F("ex", `<path d="M${L - 3.6} ${ey - 2.8} l6 2.8 l-6 2.8 M${R + 3.6} ${ey - 2.8} l-6 2.8 l6 2.8" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (c.beak) {
      s += F("m-smile", `<path d="M44.4 ${my - 5.6} Q50 ${my - 8.4} 55.6 ${my - 5.6} Q52.6 ${my + 0.6} 50 ${my + 1.2} Q47.4 ${my + 0.6} 44.4 ${my - 5.6}Z" fill="${c.beak}" ${S1}/><path d="M47 ${my - 5.6} q3 -1.2 6 0" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/>`);
      const open = (h) => `<path d="M44.4 ${my - 3} Q50 ${my + h} 55.6 ${my - 3}Z" fill="${c.beak}" ${S1}/><path d="M46 ${my - 3} Q50 ${my + h - 3} 54 ${my - 3}Z" fill="#a8434f"/><path d="M44.4 ${my - 6} Q50 ${my - 9} 55.6 ${my - 6} Q52 ${my - 3} 50 ${my - 2.6} Q48 ${my - 3} 44.4 ${my - 6}Z" fill="${c.beak}" ${S1}/>`;
      s += F("m-open", open(6)) + F("m-o", open(4)) + F("m-sad", open(1.6)) + F("m-chew", open(2.4));
    } else {
      s += `<path d="M47.4 ${my - 5.2} h5.2 q0 2.8 -2.6 3.4 q-2.6 -.6 -2.6 -3.4z" fill="${c.nose}" ${st(1.2)}/>`;
      s += F("m-smile", `<path d="M45.4 ${my - 0.8} q2.3 2.8 4.6 0 q2.3 2.8 4.6 0" stroke="${LN}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`);
      s += F("m-open", `<path d="M44.6 ${my - 1} q5.4 9 10.8 0z" fill="#7b3a3c" ${S1}/><path d="M47 ${my + 3.4} q3 -2.4 6 0 q-3 2.8 -6 0z" fill="#f2919f"/>`);
      s += F("m-o", `<ellipse cx="50" cy="${my + 1.6}" rx="2.8" ry="3.6" fill="#7b3a3c" ${S1}/>`);
      s += F("m-sad", `<path d="M46 ${my + 2.6} q4 -3.8 8 0" stroke="${LN}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
      s += F("m-chew", `<path d="M45.6 ${my + 0.4} q2.2 -2 4.4 0 q2.2 2 4.4 0" stroke="${LN}" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="44" cy="${my - 1}" rx="2.6" ry="2" fill="${c.muzzle || c.fur}" opacity=".9"/>`);
    }
    return s;
  }
  function faceS(c) {
    const ey = c.eye[1], my = c.my, ex = 66;
    let s = `<ellipse cx="${ex + 7}" cy="${ey + 8}" rx="4.2" ry="2.6" fill="#f5a6b4" opacity=".7"/>`;
    s += F("eyes", `<g class="f-pupils"><ellipse cx="${ex}" cy="${ey}" rx="3.1" ry="4.4" fill="${LN}"/><circle cx="${ex + 1.2}" cy="${ey - 1.7}" r="1.3" fill="#fff"/></g>`, `data-c="${ex},${ey}"`);
    s += F("eh", `<path d="M${ex - 3.6} ${ey + 1.6} q3.6 -6 7.2 0" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    s += F("ec", `<path d="M${ex - 3.6} ${ey} q3.6 3.6 7.2 0" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
    s += F("ex", `<path d="M${ex - 3} ${ey - 2.8} l6 2.8 l-6 2.8" stroke="${LN}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (c.beak) {
      s += F("m-smile", `<path d="M79 ${my - 7} Q90 ${my - 5.6} 94 ${my - 2.6} Q88 ${my + 0.6} 79 ${my}Z" fill="${c.beak}" ${S1}/>`);
      const open = (a) => `<path d="M79 ${my - 8} Q90 ${my - 7.6 - a} 94 ${my - 5 - a} Q88 ${my - 3} 79 ${my - 2.6}Z" fill="${c.beak}" ${S1}/><path d="M79 ${my - 1.6} Q88 ${my - 1} 92 ${my + 1 + a * 0.4} Q86 ${my + 3 + a * 0.3} 79 ${my + 2}Z" fill="${c.beak}" ${S1}/>`;
      s += F("m-open", open(3)) + F("m-o", open(2)) + F("m-sad", open(0.4)) + F("m-chew", open(1));
    } else {
      s += `<path d="M85.6 ${my - 6.4} q2.6 .6 2.4 2.8 q-.4 1.6 -2.6 1.4z" fill="${c.nose}" ${st(1.2)}/>`;
      s += F("m-smile", `<path d="M80.6 ${my - 0.6} q2 2.4 4 0" stroke="${LN}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
      s += F("m-open", `<path d="M79.6 ${my - 1} q3.4 7.6 7 0z" fill="#7b3a3c" ${S1}/>`);
      s += F("m-o", `<ellipse cx="83" cy="${my + 1}" rx="2.2" ry="3" fill="#7b3a3c" ${S1}/>`);
      s += F("m-sad", `<path d="M80 ${my + 2} q2.6 -2.8 5.2 0" stroke="${LN}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`);
      s += F("m-chew", `<path d="M80 ${my} q1.6 -1.6 3.2 0 q1.6 1.6 3.2 0" stroke="${LN}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`);
    }
    return s;
  }

  // ---------- Köpfe ----------
  function earsF(c) {
    if (c.ears === "bunny") return B("earL", 41, 24, `<path d="M36.4 26 C30.6 8 32.6 -5.6 39.4 -6.6 C46.4 -7.4 47.8 7 45.2 25Z" fill="${c.fur}" ${S}/><path d="M38.6 22 C35.4 9 36.8 -.6 39.8 -1.2 C43 -1.6 43.6 9 42.6 21Z" fill="${c.inner}"/>`)
      + B("earR", 59, 24, `<path d="M54.6 25.4 C53 12 55 3 61 2.6 C67 2.2 67.6 13 64.6 25.4Z" fill="${c.fur}" ${S}/><path d="M57 21 C56 12 57.4 6.4 60.6 6.2 C63.8 6 64 13 62.6 21Z" fill="${c.inner}"/>`
        + B("earR2", 61, 5, `<path d="M56.6 6.6 C55 -5 59 -12 64.6 -11.6 C70 -11 69.6 -2 65.6 6.6Z" fill="${c.fur}" ${S}/><path d="M59 4 C58.4 -4 60.8 -8.4 63.8 -8 C66.8 -7.6 66.4 -2 64.6 4Z" fill="${c.inner}"/><path d="M56.8 6.4 h8.8" stroke="${c.fur}" stroke-width="3"/>`));
    if (c.ears === "bear") return B("earL", 31, 30, `<circle cx="26.6" cy="25.6" r="9.6" fill="${c.fur}" ${S}/><circle cx="26.6" cy="25.6" r="4.8" fill="${c.inner}"/>`) + B("earR", 69, 30, `<circle cx="73.4" cy="25.6" r="9.6" fill="${c.fur}" ${S}/><circle cx="73.4" cy="25.6" r="4.8" fill="${c.inner}"/>`);
    if (c.ears === "cat") return B("earL", 31, 29, `<path d="M18.6 34 L21 8 L42 21.6Z" fill="${c.fur}" ${S}/><path d="M23.2 28.6 L24.6 15 L35.4 22Z" fill="${c.inner}"/>`) + B("earR", 69, 29, `<path d="M81.4 34 L79 8 L58 21.6Z" fill="${c.fur}" ${S}/><path d="M76.8 28.6 L75.4 15 L64.6 22Z" fill="${c.inner}"/>`);
    if (c.ears === "sheep") return B("earL", 22, 44, `<ellipse cx="13" cy="46.6" rx="9.6" ry="4.6" fill="${c.fur}" ${S} transform="rotate(-14 13 46.6)"/><ellipse cx="12.4" cy="46.8" rx="5.4" ry="2.2" fill="${c.inner}" transform="rotate(-14 12.4 46.8)"/>`) + B("earR", 78, 44, `<ellipse cx="87" cy="46.6" rx="9.6" ry="4.6" fill="${c.fur}" ${S} transform="rotate(14 87 46.6)"/><ellipse cx="87.6" cy="46.8" rx="5.4" ry="2.2" fill="${c.inner}" transform="rotate(14 87.6 46.8)"/>`);
    return "";
  }
  function woolBack(front) { return circ(front ? [[27, 33, 11], [36, 22, 12], [50, 17.6, 13], [64, 22, 12], [73, 33, 11], [19, 46, 8.6], [81, 46, 8.6], [22, 57, 7], [78, 57, 7]] : [[27, 33, 12], [36, 22, 12.6], [50, 17.6, 13.6], [64, 22, 12.6], [73, 33, 12], [19, 46, 10], [81, 46, 10], [24, 58, 9], [76, 58, 9], [50, 50, 22], [36, 62, 8], [64, 62, 8], [50, 64, 9]], "#fffefc", 2.2); }
  function crown(y, xs) { return xs.map((x, i) => `<g transform="translate(${x} ${y + (i % 2) * 1.4})"><path d="M-3 2 q3 2.6 6 0" fill="#8fbf6a" ${S2}/>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-2.6" rx="1.5" ry="2.6" fill="#fffdf9" stroke="${LN}" stroke-width=".8" transform="rotate(${a})"/>`).join("")}<circle r="1.7" fill="#f5c94e" ${S2}/></g>`).join(""); }
  function headF(c, id) {
    let back = earsF(c), over = "", top = "";
    if (c.ears === "sheep") back = earsF(c) + woolBack(true);
    if (c.muzzle) over += `<ellipse cx="50" cy="${c.my - 1}" rx="${id === "mieze" ? 10 : 11.6}" ry="${id === "mieze" ? 7 : 8.4}" fill="${c.muzzle}"/>`;
    if (id === "flocke") over += `<path d="M50 31 C44 24.6 27 26.6 25.6 42 C24.4 57 36 65.4 50 65.4 C64 65.4 75.6 57 74.4 42 C73 26.6 56 24.6 50 31Z" fill="#fbfaf7"/>`;
    if (id === "mieze") over += `<path d="M44 21.6 q1.2 5 0 8.4 M50 20.6 v9.4 M56 21.6 q-1.2 5 0 8.4" stroke="${c.stripe}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M15.6 44 h7 M16.4 49.4 h6 M84.4 44 h-7 M83.6 49.4 h-6" stroke="${c.stripe}" stroke-width="2.4" stroke-linecap="round"/>`;
    if (id === "woelkchen") top += circ([[39, 29, 6.4], [50, 26.6, 7.4], [61, 29, 6.4]], "#fffefc", 2) + B("hat", 50, 22, crown(16, [30, 39.4, 50, 60.6, 70]));
    if (id === "hoppel") top += `<path d="M16.4 36 Q50 20 83.6 36" stroke="${LN}" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M16.4 36 Q50 20 83.6 36" stroke="#6e8f98" stroke-width="4" fill="none" stroke-linecap="round"/>`
      + [39, 61].map((x) => `<circle cx="${x}" cy="29" r="7.6" fill="#a6dfdc" ${st(2.4)}/><circle cx="${x}" cy="29" r="5.2" fill="#c8eeea" stroke="#6e8f98" stroke-width="1.2"/><path d="M${x - 3.4} 27 q2 -2.6 5 -2.4" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>`).join("") + `<path d="M46.4 29 q3.6 -2 7.2 0" stroke="#6e8f98" stroke-width="2.6" fill="none"/>`;
    if (id === "kruemel") top += B("hat", 50, 22, `<rect x="37" y="13" width="26" height="10" rx="2.4" fill="#fffdf9" ${S}/>${circ([[40.4, 8.6, 7.4], [50, 4.4, 8.6], [59.6, 8.6, 7.4]], "#fffdf9", 2.2)}<path d="M37.8 18 h24.4" stroke="#ece6de" stroke-width="1.6"/>`);
    if (id === "brummi") top += B("hat", 50, 20, `<path d="M42.6 21 q1 -9 6 -7 q.6 -7.6 6 -3.4 q4.6 -4 5 3 q-1 4.6 -6 5.6 q-6 2 -11 1.8z" fill="${c.fur}" ${S}/>`)
      + [50 - c.eye[0], 50 + c.eye[0]].map((x) => `<circle cx="${x}" cy="${c.eye[1]}" r="8.2" fill="rgba(255,255,255,.22)" stroke="#6b4632" stroke-width="2.6"/>`).join("") + `<path d="M${50 - c.eye[0] + 8} ${c.eye[1] - 1} q${c.eye[0] - 8} -3 ${2 * (c.eye[0] - 8)} 0" stroke="#6b4632" stroke-width="2.4" fill="none"/><path d="M${50 - c.eye[0] - 8} ${c.eye[1] - 1} l-6 -2 M${50 + c.eye[0] + 8} ${c.eye[1] - 1} l6 -2" stroke="#6b4632" stroke-width="2.2" stroke-linecap="round"/>`;
    if (id === "flocke") top += `<path d="M17 46 C14 14 86 14 83 46" stroke="${LN}" stroke-width="6.6" fill="none" stroke-linecap="round"/><path d="M17 46 C14 14 86 14 83 46" stroke="#a7b1bc" stroke-width="4.2" fill="none" stroke-linecap="round"/>` + B("earL", 17, 46, circ([[15, 46, 8.4], [12, 40, 4.4], [11, 50, 4.2], [18, 53, 4]], "#fbf8f4", 2)) + B("earR", 83, 46, circ([[85, 46, 8.4], [88, 40, 4.4], [89, 50, 4.2], [82, 53, 4]], "#fbf8f4", 2));
    let chin = "";
    if (id === "mieze") chin = `<path d="M27 54 l-12.6 -2.4 M27 57.4 l-12.6 2 M73 54 l12.6 -2.4 M73 57.4 l12.6 2" stroke="${LN}" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><path d="M33 66.6 Q50 74 67 66.6" stroke="${LN}" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M33 66.6 Q50 74 67 66.6" stroke="#d8514c" stroke-width="3.4" fill="none" stroke-linecap="round"/>` + B("bell", 50, 70.6, `<circle cx="50" cy="73.6" r="3.4" fill="#f2c14e" ${S1}/><path d="M47.2 73 h5.6 M50 74.6 v2" stroke="${LN}" stroke-width=".9"/>`);
    if (id === "brummi") chin = `<path d="M50 69.4 l-6.6 -3.4 v7 z M50 69.4 l6.6 -3.4 v7z" fill="#8a5a3c" ${S1}/><circle cx="50" cy="69.4" r="2" fill="#7a4c31" ${S1}/>`;
    if (id === "flocke") chin = `<path d="M33.6 63 Q50 72 66.4 63 L66 69 Q50 78 34 69Z" fill="#e05a4f" ${S}/><path d="M40 66.4 l1 5 M47 68 l.4 5.4 M54 68 l-.4 5.4 M60.6 66.4 l-1 5" stroke="#fbfaf7" stroke-width="1.6"/>` + B("scarf", 38, 69, `<path d="M35.4 68 L32.4 86 L40.4 87 L41.6 69Z" fill="#e05a4f" ${S}/><path d="M34.2 74 l6.6 .8 M33.4 80 l6.8 .8" stroke="#fbfaf7" stroke-width="1.6"/><path d="M33 86.6 l-.6 2.6 M35.6 86.8 l-.4 2.6 M38.2 87 l-.2 2.6" stroke="${LN}" stroke-width="1.1"/>`);
    return `${back}<path d="${headPath(c)}" fill="${id === "flocke" ? c.fur : c.fur}" ${S}/>${over}${faceF(c)}${top}${chin}`;
  }
  function headS(c, id) {
    let back = "", over = "", top = "", chin = "";
    if (c.ears === "bunny") back += B("earB", 44, 24, `<path d="M38 26 C30 9 31 -4 37.6 -5 C44.6 -6 46 8 45 25Z" fill="${c.shade}" ${S}/>`);
    if (c.ears === "bear") back += B("earB", 42, 26, `<circle cx="36" cy="22" r="9.2" fill="${c.shade}" ${S}/>`);
    if (c.ears === "cat") back += B("earB", 40, 26, `<path d="M28 30 L32.6 7.6 L48 20Z" fill="${c.shade}" ${S}/>`);
    if (c.ears === "sheep") back += woolBack(false).replace(/cx="(\d+(\.\d+)?)"/g, (m, x) => `cx="${(+x * 0.86 + 4).toFixed(1)}"`);
    let front = "";
    if (c.ears === "bunny") front = B("earF", 54, 24, `<path d="M48.6 25 C46 8 50 -4 57 -4.6 C64 -5 64.6 10 60 25Z" fill="${c.fur}" ${S}/><path d="M51.6 21 C50 9 52.6 0 56.6 -.2 C60.6 -.4 60.6 10 58 21Z" fill="${c.inner}"/>`);
    if (c.ears === "bear") front = B("earF", 50, 26, `<circle cx="51" cy="20.6" r="9.6" fill="${c.fur}" ${S}/><circle cx="51" cy="20.6" r="4.8" fill="${c.inner}"/>`);
    if (c.ears === "cat") front = B("earF", 58, 25, `<path d="M45 23 L58.6 4 L69 23Z" fill="${c.fur}" ${S}/><path d="M50.4 21 L58.4 10 L64.4 21Z" fill="${c.inner}"/>`);
    if (c.ears === "sheep") front = B("earF", 30, 46, `<ellipse cx="24" cy="49" rx="9" ry="4.6" fill="${c.fur}" ${S} transform="rotate(24 24 49)"/><ellipse cx="23.4" cy="49" rx="5" ry="2.2" fill="${c.inner}" transform="rotate(24 23.4 49)"/>`);
    if (c.muzzle) over += `<ellipse cx="${id === "mieze" ? 80 : 79}" cy="${c.my - 1.6}" rx="${id === "mieze" ? 8 : 9}" ry="${id === "mieze" ? 6.4 : 7.4}" fill="${c.muzzle}"/>`;
    if (id === "flocke") over += `<path d="M58 30 C66 24 84 28 85.6 44 C87 58 76 65.6 64 65.6 C55 65.6 50 58 52 46 C53 38 54 34 58 30Z" fill="#fbfaf7"/>`;
    if (id === "mieze") over += `<path d="M46 20.6 q1.4 5 0 8.4 M53 20 v9.4 M60 21 q-1.2 5 0 8.4 M22 42 h7 M22.6 48 h6" stroke="${c.stripe}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    if (id === "woelkchen") top += circ([[56, 29, 6.4], [66, 27.6, 7], [76, 32, 5.6]], "#fffefc", 2) + B("hat", 52, 20, crown(16, [36, 46, 56, 66, 74]));
    if (id === "hoppel") top += `<path d="M16 38 Q40 22 84 30" stroke="${LN}" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M16 38 Q40 22 84 30" stroke="#6e8f98" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="72" cy="28" r="7.6" fill="#a6dfdc" ${st(2.4)}/><circle cx="72" cy="28" r="5.2" fill="#c8eeea" stroke="#6e8f98" stroke-width="1.2"/><path d="M68.6 26 q2 -2.6 5 -2.4" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    if (id === "kruemel") top += B("hat", 52, 22, `<rect x="38" y="13" width="26" height="10" rx="2.4" fill="#fffdf9" ${S}/>${circ([[42, 8.6, 7.4], [51, 4.4, 8.6], [60, 8.6, 7.4]], "#fffdf9", 2.2)}`);
    if (id === "brummi") top += B("hat", 52, 20, `<path d="M44 21 q1 -9 6 -7 q.6 -7.6 6 -3.4 q4.6 -4 5 3 q-1 4.6 -6 5.6 q-6 2 -11 1.8z" fill="${c.fur}" ${S}/>`) + `<circle cx="66" cy="${c.eye[1]}" r="8" fill="rgba(255,255,255,.22)" stroke="#6b4632" stroke-width="2.6"/><path d="M58 ${c.eye[1] - 1} L40 ${c.eye[1] - 4}" stroke="#6b4632" stroke-width="2.2" stroke-linecap="round"/>`;
    if (id === "flocke") top += `<path d="M30 48 C30 16 66 14 70 22" stroke="${LN}" stroke-width="6.6" fill="none" stroke-linecap="round"/><path d="M30 48 C30 16 66 14 70 22" stroke="#a7b1bc" stroke-width="4.2" fill="none" stroke-linecap="round"/>` + B("earF", 31, 48, circ([[31, 48, 8.6], [27, 42, 4.4], [26, 52, 4.2], [34, 55, 4]], "#fbf8f4", 2));
    if (id === "mieze") chin = `<path d="M74 56 l12 -1.4 M74 58.6 l12 1.6" stroke="${LN}" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><path d="M38 66 Q52 74 64 66.6" stroke="${LN}" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M38 66 Q52 74 64 66.6" stroke="#d8514c" stroke-width="3.4" fill="none" stroke-linecap="round"/>` + B("bell", 58, 70, `<circle cx="59" cy="73" r="3.2" fill="#f2c14e" ${S1}/>`);
    if (id === "brummi") chin = `<path d="M58 69 l-5 -3 v6z M58 69 l5 -3 v6z" fill="#8a5a3c" ${S1}/>`;
    if (id === "flocke") chin = `<path d="M38 63 Q54 72 66 63 L66 69 Q54 78 38 69Z" fill="#e05a4f" ${S}/><path d="M44 66.4 l1 5 M52 68 l.4 5.4 M60 66.4 l-1 5" stroke="#fbfaf7" stroke-width="1.6"/>` + B("scarf", 40, 67, `<path d="M41 66 L30 82 L37 85.6 L45 68Z" fill="#e05a4f" ${S}/><path d="M36.4 72.6 l6 2.4 M33 78 l6 2.6" stroke="#fbfaf7" stroke-width="1.6"/>`);
    return `${back}${c.ears === "sheep" ? front : ""}<path d="${headPath(c)}" fill="${c.fur}" ${S}/>${over}${c.ears !== "sheep" ? "" : ""}${faceS(c)}${top}${c.ears !== "sheep" ? front : ""}${chin}`;
  }
  function headB(c, id) {
    let back = earsF(c), top = "";
    if (c.ears === "sheep") back = earsF(c);
    let s = `${back}<path d="${headPath(c)}" fill="${c.fur}" ${S}/>`;
    if (c.ears === "sheep") s += woolBack(false);
    if (id === "mieze") s += `<path d="M40 20 q2 8 0 14 M50 18 v16 M60 20 q-2 8 0 14 M28 32 q4 4 3 9 M72 32 q-4 4 -3 9" stroke="${c.stripe}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M33 66.6 Q50 72 67 66.6" stroke="${LN}" stroke-width="5.6" fill="none" stroke-linecap="round"/><path d="M33 66.6 Q50 72 67 66.6" stroke="#d8514c" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    if (id === "hoppel") s += `<path d="M14.4 42 Q50 56 85.6 42" stroke="${LN}" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M14.4 42 Q50 56 85.6 42" stroke="#6e8f98" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    if (id === "kruemel") s += B("hat", 50, 22, `<rect x="37" y="13" width="26" height="10" rx="2.4" fill="#fffdf9" ${S}/>${circ([[40.4, 8.6, 7.4], [50, 4.4, 8.6], [59.6, 8.6, 7.4]], "#fffdf9", 2.2)}`);
    if (id === "brummi") s += B("hat", 50, 20, `<path d="M42.6 21 q1 -9 6 -7 q.6 -7.6 6 -3.4 q4.6 -4 5 3 q-1 4.6 -6 5.6 q-6 2 -11 1.8z" fill="${c.fur}" ${S}/>`) + `<path d="M14.6 42 l6 -1 M85.4 42 l-6 -1" stroke="#6b4632" stroke-width="2.2" stroke-linecap="round"/>`;
    if (id === "woelkchen") s += B("hat", 50, 22, crown(16, [30, 39.4, 50, 60.6, 70]));
    if (id === "flocke") s += `<path d="M17 46 C14 14 86 14 83 46" stroke="${LN}" stroke-width="6.6" fill="none" stroke-linecap="round"/><path d="M17 46 C14 14 86 14 83 46" stroke="#a7b1bc" stroke-width="4.2" fill="none" stroke-linecap="round"/>${circ([[15, 46, 8.4], [85, 46, 8.4]], "#fbf8f4", 2)}<path d="M33.6 63 Q50 72 66.4 63 L66 69 Q50 78 34 69Z" fill="#e05a4f" ${S}/><circle cx="50" cy="72" r="4" fill="#e05a4f" ${S1}/>`;
    return s;
  }

  // ---------- Körper ----------
  const TORSO = "M37 63 Q33 65 33 73 L33 87 Q33 92 38 92 L62 92 Q67 92 67 87 L67 73 Q67 65 63 63Z";
  function torsoF(c, id) {
    let s = `<path d="${TORSO}" fill="${c.body}" ${S}/>`;
    if (id === "hoppel") s += `<path d="M37.6 63 Q33.4 65 33.6 72 L30 88.4 Q29.6 92.6 34 92.6 L66 92.6 Q70.4 92.6 70 88.4 L66.4 72 Q66.6 65 62.4 63Z" fill="${c.sleeve}" ${S}/><path d="M42.4 63.6 Q50 70 57.6 63.6" fill="#fffaf6" ${S1}/><rect x="44" y="77" width="12" height="8" rx="2.4" fill="#e895a8" ${S1}/><path d="M31.4 89.6 h37.2" stroke="#e895a8" stroke-width="1.6"/><path d="M62.6 64 L39.6 83" stroke="${LN}" stroke-width="3.6" stroke-linecap="round"/><path d="M62.6 64 L39.6 83" stroke="#c98b6b" stroke-width="1.9" stroke-linecap="round"/>`
      + B("bag", 39, 82, `<path d="M32 81 h13 v6.4 q0 4 -4 4 h-5 q-4 0 -4 -4z" fill="#f6c88a" ${S1}/><path d="M32 81 h13 q0 4 -6.5 4.4 q-6.5 -.4 -6.5 -4.4z" fill="#eaaa62" ${S2}/><circle cx="38.5" cy="85" r="1" fill="${LN}"/>`);
    if (id === "kruemel") s += `<path d="M40.6 66 h18.8 v11 h-18.8z" fill="#a9c8ea" ${S1}/><path d="M35.6 76 h28.8 l1.2 12.4 q.2 3.6 -3.4 3.6 h-24.4 q-3.6 0 -3.4 -3.6z" fill="#a9c8ea" ${S}/><path d="M40.6 66.6 L37 63.4 M59.4 66.6 L63 63.4" stroke="#a9c8ea" stroke-width="3.2" stroke-linecap="round"/><rect x="45" y="80" width="10" height="6.4" rx="1.6" fill="#93b6dc" ${S1}/><circle cx="42.4" cy="68.6" r="1.2" fill="#fffaf6" ${S2}/><circle cx="57.6" cy="68.6" r="1.2" fill="#fffaf6" ${S2}/>`;
    if (id === "brummi") s += `<path d="M37 63 Q33 65 33 73 L33 89 Q33 92.4 37 92.4 L48.4 92.4 L48.4 74 L44 63Z" fill="${c.sleeve}" ${S}/><path d="M63 63 Q67 65 67 73 L67 89 Q67 92.4 63 92.4 L51.6 92.4 L51.6 74 L56 63Z" fill="${c.sleeve}" ${S}/><path d="M44 63 L48.4 74 L43 69Z M56 63 L51.6 74 L57 69Z" fill="#ece7df" ${S1}/><rect x="56" y="78" width="7.6" height="6.4" rx="1.4" fill="#f4f1ec" ${S1}/><path d="M58.4 79 v-4 M61 79 v-3" stroke="#6aa0d6" stroke-width="1.6" stroke-linecap="round"/><circle cx="46" cy="80" r=".9" fill="${LN}"/><circle cx="46" cy="85" r=".9" fill="${LN}"/>`;
    if (id === "flocke") s += `<path d="M41 65 Q50 61 59 65 L61.6 89 Q50 95 38.4 89Z" fill="#fbfaf7"/><path d="M37 63 Q33 65 33 73 L33 87 Q33 92 38 92 L41.6 92 L42.6 64Z" fill="#2f3542" ${S}/><path d="M63 63 Q67 65 67 73 L67 87 Q67 92 62 92 L58.4 92 L57.4 64Z" fill="#2f3542" ${S}/><circle cx="40" cy="74" r="1.1" fill="#d9c58a"/><circle cx="40" cy="81" r="1.1" fill="#d9c58a"/>`;
    if (id === "woelkchen") s += `<path d="M33.4 87.6 h33.2" stroke="${LN}" stroke-width="1.6"/>${[37, 41, 45, 49, 53, 57, 61].map((x) => `<path d="M${x} 88.6 v2.6" stroke="#c48f96" stroke-width="1.4"/>`).join("")}<path d="M42.4 64.4 Q50 69.6 57.6 64.4" fill="none" stroke="#c48f96" stroke-width="2.2"/>${circ([[44.6, 79.6, 4], [50, 76.6, 5], [55.4, 79.6, 4]], "#fffaf6", 1.4)}<rect x="42" y="79.6" width="16" height="4" rx="2" fill="#fffaf6"/><path d="M35.6 72 q2 2 0 4 M64.4 72 q-2 2 0 4" stroke="#c48f96" stroke-width="1.2" fill="none"/>`;
    if (id === "mieze") s += `<path d="M42 69 Q50 65 58 69 L59.4 88 Q50 92.6 40.6 88Z" fill="${c.muzzle}"/><path d="M34.4 74 l4.6 1 M34 80.4 l4.6 1 M65.6 74 l-4.6 1 M66 80.4 l-4.6 1" stroke="${c.stripe}" stroke-width="2" stroke-linecap="round"/>`;
    return s;
  }
  const TORSO_S = "M41 63 Q36 65 36 73 L36 88 Q36 92 40 92 L60 92 Q64 92 64 88 L64 73 Q64 65 59 63Z";
  function torsoS(c, id) {
    let s = `<path d="${TORSO_S}" fill="${c.body}" ${S}/>`;
    if (id === "hoppel") s += `<path d="M41 63 Q36 65 36 72 L33 89 Q33 92.6 37 92.6 L63 92.6 Q67 92.6 66.6 89 L64 72 Q64 65 59 63Z" fill="${c.sleeve}" ${S}/><path d="M33.6 89.6 h32.4" stroke="#e895a8" stroke-width="1.6"/>` + B("bag", 40, 80, `<path d="M33 80 h11 v6 q0 4 -4 4 h-3 q-4 0 -4 -4z" fill="#f6c88a" ${S1}/>`);
    if (id === "kruemel") s += `<path d="M57 66 h5 v10 h-5z M50 76 h14.4 l.8 12 q.2 4 -3.4 4 h-12z" fill="#a9c8ea" ${S1}/>`;
    if (id === "brummi") s += `<path d="M41 63 Q36 65 36 73 L36 89 Q36 92.4 40 92.4 L60 92.4 Q64 92.4 64 89 L64 73 Q64 65 59 63Z" fill="${c.sleeve}" ${S}/><path d="M58 64 L61 76 L56 92" fill="none" ${S1}/>`;
    if (id === "flocke") s += `<path d="M54 65 Q62 64 64 72 L64 87 Q62 92 56 92Z" fill="#fbfaf7"/><path d="M41 63 Q36 65 36 73 L36 88 Q36 92 40 92 L54 92 L54 64Z" fill="#2f3542" ${S}/>`;
    if (id === "woelkchen") s += `<path d="M36.4 87.6 h27.2" stroke="${LN}" stroke-width="1.6"/>${circ([[56, 78, 3.4], [60, 76, 4]], "#fffaf6", 1.2)}`;
    if (id === "mieze") s += `<path d="M56 68 Q63 70 63 78 L62 88 Q58 91 54 90Z" fill="${c.muzzle}"/><path d="M40 72 l5 1.4 M39.6 79 l5 1.4" stroke="${c.stripe}" stroke-width="2" stroke-linecap="round"/>`;
    return s;
  }
  function torsoB(c, id) {
    let s = `<path d="${TORSO}" fill="${c.body}" ${S}/>`;
    if (id === "hoppel") s += `<path d="M37.6 63 Q33.4 65 33.6 72 L30 88.4 Q29.6 92.6 34 92.6 L66 92.6 Q70.4 92.6 70 88.4 L66.4 72 Q66.6 65 62.4 63Z" fill="${c.sleeve}" ${S}/><path d="M46 76 q-4 -3 -4 0 q0 3 4 0 q4 -3 4 0 q0 3 -4 0" fill="#e895a8" ${S1}/><path d="M37.4 64 L60.4 83" stroke="#c98b6b" stroke-width="2" stroke-linecap="round"/>`;
    if (id === "kruemel") s += `<path d="M37 63.4 L58 80 M63 63.4 L42 80" stroke="#a9c8ea" stroke-width="3.2" stroke-linecap="round"/><path d="M44 81 q6 -4 12 0" stroke="#a9c8ea" stroke-width="2.4" fill="none"/>`;
    if (id === "brummi") s += `<path d="${TORSO}" fill="${c.sleeve}" ${S}/><path d="M50 75 V92" ${S1}/><path d="M38 76 h24" stroke="#ece7df" stroke-width="2"/>`;
    if (id === "flocke") s += `<path d="M38 66 Q50 62 62 66" stroke="#2f3542" stroke-width="3" fill="none"/>` + B("scarf", 50, 66, `<path d="M47 66 L44 84 L52 85 L53 66Z" fill="#e05a4f" ${S}/><path d="M45 72 l7 .6 M44.6 78 l7 .6" stroke="#fbfaf7" stroke-width="1.6"/>`);
    if (id === "woelkchen") s += `<path d="M33.4 87.6 h33.2" stroke="${LN}" stroke-width="1.6"/>${[37, 41, 45, 49, 53, 57, 61].map((x) => `<path d="M${x} 88.6 v2.6" stroke="#c48f96" stroke-width="1.4"/>`).join("")}`;
    if (id === "mieze") s += `<path d="M44 68 q2 4 0 7 M50 67 v9 M56 68 q-2 4 0 7 M40 82 h6 M54 82 h6" stroke="${c.stripe}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return s;
  }
  // ---------- Arme & Beine ----------
  // Arme als ein weicher Schlauch: Schulter → Ellbogen → Pfote, ohne Trennstriche
  const UP = 10, LO = 11;
  function armRig(c, name, sx, sy, prp, extra, shade) {
    const w = c.flipper ? 8.8 : 7.8, col = c.arm || c.sleeve, paw = c.flipper ? null : c.fur;
    const pawC = paw && paw !== col ? `<circle r="${(w / 2).toFixed(2)}" fill="${paw}"/>` : "";
    return `<g class="r-arm" data-n="${name}" data-s="${sx},${sy}" ${shade ? `style="filter:brightness(.9)"` : ""}><path class="r-o" fill="none" stroke="${LN}" stroke-width="${w + 2.8}" stroke-linecap="round" stroke-linejoin="round"/><path class="r-f" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><g class="r-h">${pawC}${prp ? F("prop", prop(prp, 0, 1.8, "f")) : ""}${extra || ""}</g></g>`;
  }
  const armF = (c, side, prp) => armRig(c, side, side === "L" ? 37.6 : 62.4, 67.4, prp);
  function armS(c, which, prp) {
    const extra = which === "F" ? F("rod", `<path d="M0 0 L51 36" stroke="${LN}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 0 L51 36" stroke="#a16854" stroke-width="1.8" stroke-linecap="round"/><path d="M0 0 L7.4 5.2" stroke="${LN}" stroke-width="4.4" stroke-linecap="round"/><circle cx="5" cy="3.6" r="2.4" fill="#d9cfae" ${S1}/>`)
      + F("stick", `<path d="M0 0 L21.3 38.5" stroke="${LN}" stroke-width="3" stroke-linecap="round"/><path d="M0 0 L21.3 38.5" stroke="#b9806a" stroke-width="1.4" stroke-linecap="round"/><g transform="rotate(61 21.3 38.5)">${F("mm", `<rect x="17" y="35.1" width="8.6" height="6.8" rx="2.6" fill="#fffaf0" ${S1}/>`)}</g>`) : "";
    return armRig(c, which, 50, 67.4, prp, extra, which === "B");
  }
  function legF(c, side) {
    const L = side === "L", x = L ? 43 : 57;
    let s = `<path d="M${x - 5.4} 85 V95 Q${x - 5.4} 99 ${x - 1.4} 99 H${x + 1.4} Q${x + 5.4} 99 ${x + 5.4} 95 V85Z" fill="${c.leg}" ${S}/>`;
    if (c.shoe) s += `<path d="M${x - 6.6} 96.4 Q${x - 6.6} 93 ${x - 2.6} 93 H${x + 2.6} Q${x + 6.6} 93 ${x + 6.6} 96.4 Q${x + 6.6} 99.8 ${x + 2.6} 99.8 H${x - 2.6} Q${x - 6.6} 99.8 ${x - 6.6} 96.4Z" fill="${c.shoe}" ${S1}/><path d="M${x - 5.6} 98 h11.2" stroke="#fffaf6" stroke-width="1.3"/>`;
    if (c.feet) s += `<ellipse cx="${x}" cy="98.4" rx="7.4" ry="3" fill="${c.feet}" ${S1}/>`;
    if (c.hoof) s += `<path d="M${x - 5.4} 95.4 h10.8 V95 Q${x + 5.4} 99 ${x + 1.4} 99 H${x - 1.4} Q${x - 5.4} 99 ${x - 5.4} 95Z" fill="${c.hoof}" ${S1}/>`;
    if (c.stripe) s += `<path d="M${x - 5} 90 h4" stroke="${c.stripe}" stroke-width="1.8"/>`;
    return B("leg" + side, x, 87, s);
  }
  function legS(c, which) {
    const shade = which === "B" ? `style="filter:brightness(.88)"` : "";
    let s = `<path d="M44.6 85 V95 Q44.6 99 48.6 99 H55.6 Q59.6 99 59 95.4 L58 85Z" fill="${c.leg}" ${S} ${shade}/>`;
    if (c.shoe) s += `<path d="M44 96 Q44 93 47.4 93 H56 Q60.6 93 60.6 96.6 Q60.6 99.8 57 99.8 H47.4 Q44 99.8 44 96Z" fill="${c.shoe}" ${S1} ${shade}/><path d="M45 98 h14.6" stroke="#fffaf6" stroke-width="1.3"/>`;
    if (c.feet) s += `<path d="M45 99.6 Q45 96 49 96 H58 Q63.6 96.6 63.4 99 Q63 100.4 60 100.4 H48 Q45 100.4 45 99.6Z" fill="${c.feet}" ${S1}/>`;
    if (c.hoof) s += `<path d="M44.6 95.4 H59 Q59.6 99 55.6 99 H48.6 Q44.6 99 44.6 95.4Z" fill="${c.hoof}" ${S1} ${shade}/>`;
    return `<g transform="translate(${which === "B" ? -3.6 : 1.4} 0)">${B("leg" + which, 51, 87, s)}</g>`;
  }
  function tailF(c) {
    if (!c.tail) return "";
    const seg = (x0, y0, x1, y1) => thick(`M${x0} ${y0} L${x1} ${y1}`, c.fur, 4.6) + `<path d="M${(x0 + x1) / 2 - 1.6} ${(y0 + y1) / 2 - 1.6} l3.2 3.2" stroke="${c.stripe}" stroke-width="1.6" stroke-linecap="round"/>`;
    return B("tail1", 62, 88, seg(62, 88, 72, 85) + B("tail2", 72, 85, seg(72, 85, 79, 78) + B("tail3", 79, 78, seg(79, 78, 81, 69) + `<circle cx="81" cy="68.4" r="2.6" fill="${c.stripe}" ${S1}/>`)));
  }
  function tailS(c, back) {
    if (c.tail) { const seg = (x0, y0, x1, y1) => thick(`M${x0} ${y0} L${x1} ${y1}`, c.fur, 4.6) + `<path d="M${(x0 + x1) / 2 - 1.6} ${(y0 + y1) / 2 - 1.6} l3.2 3.2" stroke="${c.stripe}" stroke-width="1.6" stroke-linecap="round"/>`;
      return back ? B("tail1", 50, 86, seg(50, 86, 52, 76) + B("tail2", 52, 76, seg(52, 76, 50, 66) + B("tail3", 50, 66, seg(50, 66, 54, 58) + `<circle cx="54.6" cy="57.4" r="2.6" fill="${c.stripe}" ${S1}/>`)))
        : B("tail1", 38, 86, seg(38, 86, 29, 81) + B("tail2", 29, 81, seg(29, 81, 25, 72) + B("tail3", 25, 72, seg(25, 72, 27, 63) + `<circle cx="27.4" cy="62.4" r="2.6" fill="${c.stripe}" ${S1}/>`))); }
    if (c.puff) return B("tail1", back ? 50 : 37, 84, circ(back ? [[50, 84, 5.4], [47, 82, 3], [53, 82, 3]] : [[36.6, 84, 5.2], [34, 81.6, 3]], c.ears === "sheep" ? "#fffefc" : c.fur, 2));
    return "";
  }

  // ---------- Effekte & Szenen ----------
  const star = (x, y, k, col) => `<path d="M${x} ${y - k} Q${x + k * 0.2} ${y - k * 0.2} ${x + k} ${y} Q${x + k * 0.2} ${y + k * 0.2} ${x} ${y + k} Q${x - k * 0.2} ${y + k * 0.2} ${x - k} ${y} Q${x - k * 0.2} ${y - k * 0.2} ${x} ${y - k}Z" fill="${col || "#f6c65b"}"/>`;
  const heart = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -2 c-3 -4 -9 -1 -6 4 l6 6 l6 -6 c3 -5 -3 -8 -6 -4z" fill="#f08aa3" ${st(1.4 / k)}/>`;
  function fxF(c, id) {
    let s = "";
    s += F("z1", `<text x="70" y="8" font-family="Archivo Black,Inter Tight,sans-serif" font-size="11" fill="${LN}">z</text>`) + F("z2", `<text x="78" y="-2" font-family="Archivo Black,Inter Tight,sans-serif" font-size="14" fill="${LN}">z</text>`) + F("z3", `<text x="87" y="-13" font-family="Archivo Black,Inter Tight,sans-serif" font-size="17" fill="${LN}">Z</text>`);
    s += F("h1", heart(22, 10, 1)) + F("h2", heart(78, 2, 0.8)) + F("h3", heart(60, -6, 0.6));
    s += F("n1", `<path d="M16 4 v-12 l8 -2 v12" fill="none" ${S}/><circle cx="14" cy="5" r="3" fill="${LN}"/><circle cx="22" cy="3" r="3" fill="${LN}"/>`) + F("n2", `<path d="M82 0 v-11 q5 2 5 7" fill="none" ${S}/><circle cx="80" cy="1" r="3" fill="${LN}"/>`);
    s += F("q", `<circle cx="82" cy="-4" r="11" fill="#fff" ${S}/><circle cx="70" cy="9" r="2.6" fill="#fff" ${S1}/><circle cx="66" cy="14" r="1.6" fill="#fff" ${S1}/><path d="M78.4 -7.5 q0 -4 3.8 -4 q3.8 0 3.8 3.6 q0 2.4 -3.8 3.8 v2" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/><circle cx="82.2" cy="3" r="1.4" fill="${LN}"/>`);
    s += F("sp1", star(22, 30, 4)) + F("sp2", star(80, 26, 5)) + F("sp3", star(30, 6, 3)) + F("sp4", star(72, 2, 3.4));
    const [dx, ey] = c.eye;
    [0, 1, 2].forEach((k) => (s += F("tl" + k, `<path d="M${50 - dx} ${ey + 3} q2.4 3.6 0 5.4 q-2.4 -1.8 0 -5.4z" fill="#8fc4ef" ${st(0.8)}/>`) + F("tr" + k, `<path d="M${50 + dx} ${ey + 3} q2.4 3.6 0 5.4 q-2.4 -1.8 0 -5.4z" fill="#8fc4ef" ${st(0.8)}/>`)));
    [0, 1, 2, 3].forEach((k) => (s += F("cr" + k, `<circle cx="${44 + k * 4}" cy="${c.my + 4}" r="${1 + (k % 2) * 0.5}" fill="#d99b58"/>`)));
    s += F("sweat", `<path d="M76 30 q3 4 0 6 q-3 -2 0 -6z" fill="#8fc4ef" ${st(0.8)}/>`);
    // Geschenk vor den Füßen
    s += F("gift", `${F("prize", star(50, 82, 8))}<rect x="31" y="84" width="38" height="16" rx="2" fill="#c7d4ea" ${S}/><rect x="47" y="84" width="6" height="16" fill="#e0607e" ${S1}/>` + F("lid", `<rect x="29" y="78.4" width="42" height="7" rx="1.6" fill="#d6e1f2" ${S}/><rect x="47" y="78.4" width="6" height="7" fill="#e0607e" ${S1}/><path d="M50 78.6 c-3.4 -7.6 -13 -7.2 -10.2 -1.4 c1.2 2.2 6 2.2 10.2 1.4z M50 78.6 c3.4 -7.6 13 -7.2 10.2 -1.4 c-1.2 2.2 -6 2.2 -10.2 1.4z" fill="#e0607e" ${S1}/>`));
    // Sitzende Beine (Schlafen)
    s += "";
    return s;
  }
  function sitF(c) { const col = c.feet || c.shoe || c.hoof || c.leg; return F("sit", `<ellipse cx="38.4" cy="96.4" rx="8.4" ry="5.4" fill="${col}" ${S}/><ellipse cx="61.6" cy="96.4" rx="8.4" ry="5.4" fill="${col}" ${S}/>${!c.feet && !c.shoe && !c.hoof ? `<ellipse cx="38.4" cy="97.2" rx="3.8" ry="2.4" fill="${c.inner || "#f6c2cc"}"/><ellipse cx="61.6" cy="97.2" rx="3.8" ry="2.4" fill="${c.inner || "#f6c2cc"}"/>` : ""}`); }
  function sitS(c) { const col = c.feet || c.shoe || c.hoof || c.leg; return F("sit", `<path d="M40 88 h18 q6 0 6 5 q0 5 -6 5 h-18z" fill="${c.leg}" ${S} style="filter:brightness(.9)" transform="translate(-3 -1.4)"/><path d="M40 90 h20 q6 0 6 4.6 q0 4.6 -6 4.6 h-20z" fill="${c.leg}" ${S}/><ellipse cx="65" cy="94.4" rx="3" ry="4.6" fill="${col}" ${S1}/>`); }
  function fxS() {
    let s = F("pond", `<ellipse cx="128" cy="99" rx="28" ry="7.6" fill="#c3eef4" ${S}/><path d="M110 98.6 q3 -1.6 6 0 M132 101.6 q3 -1.6 6 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M149 95 q1 -6 -1 -10 M152 96 q0 -4 2 -7" stroke="#738650" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);
    s += F("ring", `<ellipse cx="0" cy="0" rx="5" ry="1.6" fill="none" stroke="#fff" stroke-width="1.3"/>`);
    s += `<path class="f-line" d="M0 0 L0 0" stroke="${LN}" stroke-width=".9" fill="none"/>`;
    s += F("bob", `<path d="M0 -3 a3 3 0 0 1 0 6 a3 3 0 0 1 0 -6z" fill="#fff" ${S1}/><path d="M-3 0 a3 3 0 0 1 6 0z" fill="#e0607e"/><path d="M-3 0 h6" stroke="${LN}" stroke-width="1"/>`);
    s += F("fish", `<path d="M0 -8 q5.4 5 0 15.6 q-5.4 -10.6 0 -15.6z" fill="#ff9a6b" ${S1}/><path d="M0 6.4 l-4 5 h8z" fill="#ff9a6b" ${S1}/><circle cx="-1.6" cy="-4.6" r=".9" fill="${LN}"/>${star(10, -4, 3)}${star(-11, 4, 2)}`);
    s += F("camp", `<circle cx="112" cy="86" r="26" fill="url(#cglow2)" class="f-glow"/><defs><radialGradient id="cglow2"><stop offset="0" stop-color="#ffb36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></radialGradient></defs>
      <rect x="97" y="93" width="30" height="5.6" rx="2.8" fill="#a16854" ${S1} transform="rotate(13 112 96)"/><rect x="97" y="93" width="30" height="5.6" rx="2.8" fill="#8c5a48" ${S1} transform="rotate(-13 112 96)"/>
      ${F("flame", `<path d="M112 70 C103 79 99 88 104 95 H120 C125 88 121 79 112 70z" fill="#ff8e5a" ${S1}/><path d="M112 77 C106.6 84 105 90 108 95 H116 C119 90 117.4 84 112 77z" fill="#f6c65b"/>`)}`);
    s += F("yum", heart(84, 8, 1));
    return s;
  }

  // ---------- Zusammenbauen ----------
  function front(c, id) {
    return `<ellipse class="f-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".1"/>` + B("all", 50, 99,
      tailF(c) + B("hips", 50, 90, legF(c, "L") + legF(c, "R") + sitF(c)) + B("torso", 50, 90, torsoF(c, id) + B("head", 50, 66, headF(c, id)) + armF(c, "L", c.prop) + armF(c, "R", c.prop2))) + fxF(c, id);
  }
  function side(c, id) {
    return `<ellipse class="f-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".1"/>` + fxS() + B("all", 50, 99,
      tailS(c) + B("hips", 50, 90, legS(c, "B") + legS(c, "F") + sitS(c)) + B("torso", 50, 90, armS(c, "B") + torsoS(c, id) + B("head", 50, 66, headS(c, id)) + armS(c, "F", c.prop))) + F("yum2", heart(84, 8, 1));
  }
  function back(c, id) {
    return `<ellipse class="f-shadow" cx="50" cy="99.6" rx="22" ry="2.8" fill="#000" opacity=".1"/>` + B("all", 50, 99,
      B("hips", 50, 90, legF(c, "L") + legF(c, "R")) + B("torso", 50, 90, armF(c, "L") + armF(c, "R") + torsoB(c, id) + tailS(c, true) + B("head", 50, 66, headB(c, id))));
  }
  window.PETS = [{ id: "hoppel", label: "Hoppel" }, { id: "kruemel", label: "Krümel" }, { id: "brummi", label: "Brummi" }, { id: "flocke", label: "Flocke" }, { id: "woelkchen", label: "Wölkchen" }, { id: "mieze", label: "Mieze" }];
  window.PET_ANIMS = [
    { id: "idle", label: "Stehen" }, { id: "wave", label: "Winken" }, { id: "cheer", label: "Jubeln" }, { id: "cry", label: "Weinen" },
    { id: "side", label: "Seitlich" }, { id: "walk", label: "Laufen (Seite)" }, { id: "walkdown", label: "Laufen (nach vorne)" }, { id: "walkup", label: "Laufen (nach hinten)" },
    { id: "hop", label: "Hüpfen" }, { id: "dance", label: "Tanzen" }, { id: "sleep", label: "Schlafen" }, { id: "yawn", label: "Gähnen" },
    { id: "think", label: "Nachdenken" }, { id: "look", label: "Umschauen" }, { id: "love", label: "Verliebt" }, { id: "gift", label: "Geschenk auspacken" },
    { id: "fish", label: "Angeln" }, { id: "camp", label: "Lagerfeuer & Marshmallow" }
  ];
  const viewOf = (a) => (a === "side" || a === "walk" || a === "fish" || a === "camp" ? "side" : a === "walkup" ? "back" : "front");
  // Linienstärke anpassen (z. B. in der Welt, wo die Figur kleiner ist): alle Umrisse gleich dick wie die Karte
  const lineK = (str) => { const k = window.PET_LINE || 1; if (k === 1) return str; return str.replace(new RegExp(`stroke="${LN}" stroke-width="([\\d.]+)"`, "g"), (m, w) => `stroke="${LN}" stroke-width="${(+w > 4 ? +w + (k - 1) * 2.4 : +w * k).toFixed(2)}"`); };
  window.petSVG = (id, view) => (C[id] ? lineK(`<svg viewBox="0 -8 100 110" aria-hidden="true" data-v="${view || "front"}">${view === "side" ? side(C[id], id) : view === "back" ? back(C[id], id) : front(C[id], id)}</svg>`) : "");

  // ================= Bewegung =================
  const sn = Math.sin, PI2 = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => cl((t - a) / (b - a), 0, 1), sm = (x) => x * x * (3 - 2 * x);
  const env = (t, a, b, f) => sm(seg(t, a, a + f)) * (1 - sm(seg(t, b - f, b)));
  const mix = (a, b, k) => a + (b - a) * k;
  const BASE = (c) => ({ armL: { r: 14 }, foreL: { r: -34 }, armR: { r: -14 }, foreR: { r: c.prop2 ? 34 : 8 } });
  const SPRING = { earL: [150, 11], earR: [150, 11], earR2: [120, 8], earF: [150, 11], earB: [150, 11], tail1: [70, 7], tail2: [80, 7], tail3: [90, 7], hat: [140, 10], bag: [90, 6], scarf: [90, 6], bell: [120, 6] };
  const SEC = Object.keys(SPRING);
  // Hand zum Mund (vorne, linke Hand von uns aus)
  const toMouth = (p, k) => { p.armL.r = mix(p.armL.r, -140, k); p.foreL.r = mix(p.foreL.r, 30, k); };
  function signature(id, p, k, T) {
    const e = env(k, 0, 1, 0.22), chew = e > 0.8 ? (sn(T * 18) > 0 ? "chew" : "smile") : "smile";
    if (id === "hoppel" || id === "kruemel" || id === "mieze" || id === "flocke") { toMouth(p, e); p.head.r += 4 * e; p.face.eyes = e > 0.7 ? "eh" : "eyes"; p.face.mouth = id === "flocke" ? "smile" : chew; if (id === "kruemel" && e > 0.7) p.fx.crumbs = (T * 1.4) % 1; if (id === "mieze") p.tail1.r = 14 * sn(T * 6) * e; if (id === "flocke") p.fx.steam = 1; p.ears = -6 * e; }
    if (id === "woelkchen") { toMouth(p, e); p.foreL.r -= 8 * e; p.face.eyes = e > 0.6 ? "ec" : "eyes"; p.head.r -= 5 * e; if (e > 0.8) p.fx.h1 = (k - 0.4) * 1.6; }
    if (id === "brummi") { const e1 = env(k, 0, 0.45, 0.15), e2 = env(k, 0.45, 1, 0.18); p.armR.r = mix(p.armR.r, -100, e1); p.foreR.r = mix(p.foreR.r, -40, e1); p.head.r += 5 * e1; p.look = [2 * e1, -0.6 * e1]; p.armL.r = mix(p.armL.r, -28, e2); p.foreL.r = mix(p.foreL.r, -70, e2); p.head.r += 9 * e2; p.head.y += 1.6 * e2; p.look = [-1.2 * e2, 2 * e2]; p.fx.bub = e2; }
  }
  function pose(a, t, T, id, c, R) {
    const p = Object.assign({ all: { x: 0, y: 0, r: 0, sx: 1, sy: 1 }, hips: {}, torso: { r: 0, y: 0 }, head: { r: 0, x: 0, y: 0 }, legL: { r: 0, y: 0 }, legR: { r: 0, y: 0 }, legF: { r: 0, y: 0 }, legB: { r: 0, y: 0 }, armF: { r: 0 }, foreF: { r: -24 }, armB: { r: 0 }, foreB: { r: -10 }, tail1: { r: 0 } }, BASE(c));
    p.face = { eyes: "eyes", mouth: "smile" }; p.fx = {}; p.look = [0, 0]; p.ears = 0; p.props = true; p.sit = false;
    const b = sn(PI2 * t / 3.2);
    const breathe = (amp) => { p.all.sy = 1 + 0.014 * amp * b; p.all.sx = 1 - 0.009 * amp * b; p.head.y -= 0.7 * amp * b; };
    if (a === "idle" || a === "side") {
      breathe(1); p.head.r += 2.4 * sn(PI2 * T / 7.3); p.torso.r += 0.8 * sn(PI2 * T / 6.4);
      p.armL.r += 1.6 * b; p.armR.r -= 1.6 * b; p.armF.r = 4 + 2 * b; p.armB.r = -4 - 2 * b; p.foreF.r = c.prop ? -40 : -18;
      p.look = [1.8 * Math.pow(sn(PI2 * T / 8.5), 5), 0];
      p.tail1.r = 8 * sn(PI2 * T / 2.6);
      if (a === "idle") { const u = (t % 9) - 5.2; if (t > 4 && u > 0 && u < 3) signature(id, p, u / 3, T); }
    }
    else if (a === "walk") {
      const ph = PI2 * t / 0.62, s = sn(ph);
      p.legF.r = 30 * s; p.legB.r = -30 * s; p.legF.y = -2.2 * Math.max(0, -Math.cos(ph)); p.legB.y = -2.2 * Math.max(0, Math.cos(ph));
      p.all.y = -2.4 * (1 - Math.abs(s)); p.torso.r = 4 + 1.2 * sn(2 * ph); p.head.r = 2 - 2 * sn(2 * ph); p.head.y = 0.6 * sn(2 * ph);
      p.armF.r = -26 * s; p.foreF.r = (c.prop ? -40 : -18) - 12 * Math.max(0, s); p.armB.r = 26 * s; p.foreB.r = -14 - 10 * Math.max(0, -s);
      p.tail1.r = 10 * sn(ph); p.all.sy = 1 + 0.02 * Math.abs(s); p.all.sx = 1 - 0.015 * Math.abs(s);
    }
    else if (a === "walkdown" || a === "walkup") {
      const ph = PI2 * t / 0.62, s = sn(ph);
      p.legL.y = -3.2 * Math.max(0, s); p.legL.r = 7 * Math.max(0, s); p.legR.y = -3.2 * Math.max(0, -s); p.legR.r = -7 * Math.max(0, -s);
      p.all.y = -1.8 * Math.abs(s); p.all.r = 2.4 * s; p.torso.r = 1.6 * s; p.head.r = -3 * s; p.head.y = 0.5 * Math.abs(s);
      p.armL.r += 12 * s; p.armR.r += 12 * s; p.foreL.r -= 6 * Math.max(0, s); p.foreR.r += 6 * Math.max(0, -s);
      p.tail1.r = 12 * s;
    }
    else if (a === "wave") {
      breathe(0.6); p.armR.r = -88 + 4 * sn(PI2 * t * 0.8); p.foreR.r = -34 + 26 * sn(PI2 * t * 2.3); p.head.r = -6 + 2 * sn(PI2 * t * 1.1); p.torso.r = -2 + 1.6 * sn(PI2 * t * 1.15);
      p.face.eyes = (t % 1.8) < 1 ? "eh" : "eyes"; p.face.mouth = "open"; p.ears = 4 * sn(PI2 * t * 2.3);
    }
    else if (a === "cheer" || a === "hop") {
      const P = a === "cheer" ? 0.82 : 0.68, ph = (t % P) / P, h = sn(Math.PI * ph);
      p.all.y = -(a === "cheer" ? 10 : 8) * h; const land = ph < 0.12 || ph > 0.9;
      p.all.sy = land ? 0.9 : 1 + 0.06 * h; p.all.sx = land ? 1.08 : 1 - 0.04 * h;
      p.legL.r = -14 * h; p.legR.r = 14 * h; p.legL.y = -1.6 * h; p.legR.y = -1.6 * h;
      if (a === "cheer") { p.armL.r = 94 + 8 * sn(PI2 * t * 2.4); p.armR.r = -94 - 8 * sn(PI2 * t * 2.4); p.foreL.r = 26 + 12 * sn(PI2 * t * 4.8); p.foreR.r = -26 - 12 * sn(PI2 * t * 4.8); p.face.eyes = "eh"; p.face.mouth = "open";
        ["sp1", "sp2", "sp3", "sp4"].forEach((k, i) => (p.fx[k] = ((t * 1.3 + i * 0.25) % 1))); }
      else { p.armL.r = 50 + 20 * h; p.armR.r = -50 - 20 * h; p.foreL.r = -10; p.foreR.r = 10; p.face.mouth = h > 0.4 ? "open" : "smile"; }
      p.head.y = 1.6 * h; p.ears = -10 * (land ? 1 : -0.4);
    }
    else if (a === "cry") {
      p.all.x = 0.7 * sn(PI2 * t * 7); p.head.r = -4 + 3 * sn(PI2 * t * 0.8); p.head.y = 1.4; p.props = false;
      p.armL.r = 8 + 4 * sn(PI2 * t * 3); p.foreL.r = -70 + 6 * sn(PI2 * t * 3); p.armR.r = -8 - 4 * sn(PI2 * t * 3 + 1); p.foreR.r = 70 - 6 * sn(PI2 * t * 3 + 1); p.torso.r = 1.4 * sn(PI2 * t * 3);
      p.face.eyes = "ex"; p.face.mouth = (t % 0.9) < 0.5 ? "o" : "sad"; p.ears = -18;
      [0, 1, 2].forEach((k) => { p.fx["tl" + k] = (t * 1.3 + k / 3) % 1; p.fx["tr" + k] = (t * 1.3 + k / 3 + 0.15) % 1; });
    }
    else if (a === "dance") {
      const s = sn(PI2 * t / 1.2), q = sn(PI2 * t / 0.6);
      p.all.x = 3.6 * s; p.all.y = -2.6 * Math.abs(q); p.torso.r = 7 * s; p.head.r = -9 * s;
      p.armL.r = 60 + 30 * s; p.armR.r = -60 + 30 * s; p.foreL.r = 20 + 14 * s; p.foreR.r = -20 + 14 * s;
      p.legL.y = -3 * Math.max(0, s); p.legR.y = -3 * Math.max(0, -s); p.legL.r = 8 * Math.max(0, s); p.legR.r = -8 * Math.max(0, -s);
      p.face.eyes = "eh"; p.face.mouth = "open"; p.fx.n1 = (t * 0.7) % 1; p.fx.n2 = (t * 0.7 + 0.5) % 1; p.tail1.r = 16 * s;
    }
    else if (a === "sleep") {
      const k = sm(seg(t, 0, 0.8)), sb = sn(PI2 * t / 4);
      p.sit = k > 0.3; p.all.y = 6 * k; p.all.sy = 1 + 0.025 * sb * k; p.all.sx = 1 - 0.015 * sb * k;
      p.head.r = 9 * k + 1.5 * sb; p.head.y = 3 * k; p.torso.r = 2 * k; p.props = false;
      p.armL.r = mix(14, -16, k); p.foreL.r = mix(-34, -46, k); p.armR.r = mix(-14, 16, k); p.foreR.r = mix(8, 46, k);
      p.face.eyes = k > 0.4 ? "ec" : "eyes"; p.face.mouth = sb > 0.6 ? "o" : "smile"; p.ears = -14 * k;
      ["z1", "z2", "z3"].forEach((z, i) => (p.fx[z] = k > 0.9 ? ((t * 0.45 + i / 3) % 1) : 0));
    }
    else if (a === "yawn") {
      const up = env(t, 0, 2, 0.7), rub = env(t, 2, 3, 0.25);
      p.armL.r = mix(14, 92, up); p.armR.r = mix(-14, -92, up); p.foreL.r = mix(-34, 8, up); p.foreR.r = mix(8, -8, up);
      p.all.sy = 1 + 0.05 * up; p.all.sx = 1 - 0.03 * up; p.head.r = -5 * up; p.props = up < 0.3 && rub < 0.3;
      if (rub > 0) { p.all.y += 0.8 * rub; p.head.r += 4 * rub; p.armL.r -= 6 * rub; p.armR.r += 6 * rub; }
      p.face.eyes = up > 0.4 || rub > 0.3 ? "ec" : "eyes"; p.face.mouth = up > 0.25 ? "o" : "smile"; p.ears = -12 * up;
    }
    else if (a === "think") {
      const k = sm(seg(t, 0, 0.5)); breathe(0.6);
      p.armR.r = mix(-14, 112, k); p.foreR.r = mix(8, -78, k); p.head.r = 8 * k + 1.5 * sn(PI2 * t / 1.6); p.look = [1.4 * k, -2 * k];
      p.face.mouth = "chew"; p.fx.q = k > 0.8 ? 1 : 0; p.legR.r = -6 * Math.max(0, sn(PI2 * t * 1.6)) * k; p.legR.y = -1.2 * Math.max(0, sn(PI2 * t * 1.6)) * k;
    }
    else if (a === "look") {
      const s = sn(PI2 * t / 3.2), k = sm(seg(t, 0, 0.4)); breathe(0.6);
      p.head.r = -7 * s * k; p.head.x = 1.8 * s * k; p.look = [2.4 * s * k, -0.6 * k]; p.torso.r = -2.4 * s * k; p.all.x = 1.2 * s * k; p.legL.y = -1.4 * Math.max(0, s) * k; p.legR.y = -1.4 * Math.max(0, -s) * k; p.ears = 6 * s * k;
    }
    else if (a === "love") {
      const s = sn(PI2 * t / 1.6); p.props = false;
      p.armL.r = -48; p.foreL.r = -28; p.armR.r = 48; p.foreR.r = 28; p.torso.r = 4 * s; p.head.r = 7 * s; p.all.y = -1.2 * Math.abs(sn(PI2 * t / 0.8));
      p.face.eyes = "eh"; p.face.mouth = "smile"; p.fx.h1 = (t * 0.6) % 1; p.fx.h2 = (t * 0.6 + 0.33) % 1; p.fx.h3 = (t * 0.6 + 0.66) % 1; p.tail1.r = 12 * s;
    }
    else if (a === "gift") {
      const look = sm(seg(t, 0, 0.6)), open = seg(t, 2.2, 2.8), joy = sm(seg(t, 3, 3.4)); p.props = false; p.fx.gift = 1; p.fx.lid = open; p.fx.prize = seg(t, 2.3, 3.4);
      p.head.r = 6 * look * (1 - joy); p.head.y = 2.6 * look * (1 - joy); p.look = [0, 2.4 * look * (1 - joy)];
      const shake = t > 0.8 && t < 2.2 ? sn(PI2 * t * 6) : 0; p.armL.r = mix(14, -30, look) + 4 * shake; p.foreL.r = mix(-34, -40, look); p.armR.r = mix(-14, 30, look) - 4 * shake; p.foreR.r = mix(8, 40, look);
      if (joy > 0) { const h = sn(Math.PI * (((t - 3) % 0.8) / 0.8)); p.all.y = -7 * h * joy; p.armL.r = mix(p.armL.r, 94, joy); p.armR.r = mix(p.armR.r, -94, joy); p.foreL.r = mix(p.foreL.r, 26, joy); p.foreR.r = mix(p.foreR.r, -26, joy); p.face.eyes = "eh"; p.face.mouth = "open"; }
      else p.face.mouth = t > 2.2 ? "o" : "smile";
    }
    else if (a === "fish") {
      const cast1 = sm(seg(t, 0, 0.35)), cast2 = sm(seg(t, 0.35, 0.75)), bite = seg(t, 5.2, 5.5), jerk = sm(seg(t, 5.5, 5.9)), hold = sm(seg(t, 6.1, 6.6));
      p.props = false; p.fx.rod = 1; p.fx.pond = 1;
      const wait = t > 0.75 && t < 5.2 ? 2 * sn(PI2 * t * 0.5) : 0;
      p.armF.r = mix(mix(mix(-45, -110, cast1), -40, cast2) + wait + 10 * bite * (1 - jerk), -88, jerk) * (1 - hold) + -70 * hold; p.foreF.r = mix(-30, -40, cast1 * (1 - cast2)) + (cast2 ? 10 * cast2 : 0) - 10 * jerk;
      p.armB.r = -40; p.foreB.r = -50; p.torso.r = 3 - 4 * cast1 * (1 - cast2) - 3 * jerk + 2 * hold; p.head.r = 4 * (1 - jerk) - 6 * jerk;
      p.face.eyes = t > 5.2 && t < 5.6 ? "eyes" : jerk > 0.5 ? "eh" : "eyes"; p.face.mouth = jerk > 0.3 ? "open" : t > 5.2 ? "o" : "smile";
      p.fx.bobT = t; p.fx.fishT = t > 5.6 ? t : 0; if (t > 5.2 && t < 5.6) p.fx.alert = 1;
      p.look = [1.4, 1.6 * (1 - jerk)];
    }
    else if (a === "camp") {
      const sit = sm(seg(t, 0, 0.7)), reach = sm(seg(t, 0.6, 1.2)), eat = env(t, 6.4, 8.2, 0.5), after = sm(seg(t, 8.2, 8.8));
      p.props = false; p.sit = sit > 0.4; p.all.y = 6 * sit; p.fx.camp = 1; p.fx.stick = reach > 0.05 ? 1 : 0; p.fx.mm = t < 7.4 ? 1 : 0; p.fx.toast = seg(t, 1.5, 6);
      p.armF.r = mix(mix(0, -62, reach) + 3 * sn(PI2 * t * 0.9), -20, eat); p.foreF.r = mix(mix(-20, -14, reach), -90, eat); p.armB.r = -20; p.foreB.r = -50;
      p.head.r = 4 * reach - 8 * eat + 3 * sn(PI2 * t * 0.5) * after; p.torso.r = 3 * reach;
      p.face.eyes = eat > 0.5 || after > 0 ? "eh" : "eyes"; p.face.mouth = eat > 0.6 ? (sn(t * 18) > 0 ? "chew" : "smile") : t > 6.2 && t < 7 ? "o" : "smile";
      if (t > 7.6) p.fx.yum = ((t - 7.6) * 0.6) % 1;
    }
    else breathe(1);
    return p;
  }

  // Rig aus dem SVG lesen
  function rig(el) {
    const svg = el.querySelector("svg"); if (!svg) return null;
    if (el._rig && el._rig.svg === svg) return el._rig;
    const r = { svg, b: {}, f: {}, sp: {}, last: {}, view: svg.dataset.v || "front", blinkAt: 1 + Math.random() * 3, blink: 0, look: [0, 0], vy: 0, py: 0, hr: 0 };
    svg.querySelectorAll("[class^='b-']").forEach((g) => { const n = g.getAttribute("class").slice(2), [px, py] = g.dataset.p.split(",").map(Number); r.b[n] = { g, px, py }; });
    svg.querySelectorAll("[class^='f-']").forEach((g) => { const n = g.getAttribute("class").split(" ")[0].slice(2); (r.f[n] = r.f[n] || []).push(g); });
    r.arms = [...svg.querySelectorAll('.r-arm')].map((g) => { const [sx, sy] = g.dataset.s.split(',').map(Number); return { n: g.dataset.n, sx, sy, o: g.querySelector('.r-o'), f: g.querySelector('.r-f'), h: g.querySelector('.r-h'), H: [sx, sy + 20], sum: 0 }; });
    el._rig = r; return r;
  }
  const show = (r, name, on) => { const gs = r.f[name]; if (!gs) return; const v = on ? "" : "none"; gs.forEach((g) => { if (g.style.display !== v) g.style.display = v; }); };
  const setT = (g, s) => { if (g.__t !== s) { g.setAttribute("transform", s); g.__t = s; } };
  const fxMove = (r, name, k, dx, dy, s0, s1) => { const gs = r.f[name]; if (!gs) return; const on = k > 0 && k < 1; show(r, name, on); if (!on) return; const o = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1, sc = mix(s0 || 0.6, s1 || 1, k); gs.forEach((g) => { g.style.opacity = o.toFixed(2); const bb = g.__c || (g.__c = (() => { try { const q = g.getBBox(); return [q.x + q.width / 2, q.y + q.height / 2]; } catch (e) { return [50, 50]; } })()); setT(g, `translate(${(dx * k).toFixed(2)} ${(dy * k).toFixed(2)}) translate(${bb[0]} ${bb[1]}) scale(${sc.toFixed(3)}) translate(${-bb[0]} ${-bb[1]})`); }); };
  function apply(el, r, dt, T) {
    const id = el.dataset.pet, c = C[id]; if (!c) return;
    const a = el._anim || "idle", t = T - (el._t0 || 0);
    const p = pose(a, t, T, id, c, r);
    // Federn: Nachschwingen von Ohren, Schwanz, Mütze, Schal, Tasche
    const ay = p.all.y, vy = dt > 0 ? (ay - r.py) / dt : 0; r.py = ay; r.vy = mix(r.vy, vy, 0.3);
    const hv = dt > 0 ? ((p.head.r || 0) - r.hr) / dt : 0; r.hr = p.head.r || 0;
    const tgt = {
      earL: (p.earL && p.earL.r) || 0, earR: 0, earR2: 52, earF: 0, earB: 0, hat: 0, bag: 0, scarf: 0, bell: 0,
      tail1: p.tail1.r || 0, tail2: 0, tail3: 0
    };
    tgt.earL += r.vy * 0.32 - hv * 0.05 - p.ears; tgt.earR += -r.vy * 0.32 - hv * 0.05 + p.ears; tgt.earR2 += -r.vy * 0.5 - hv * 0.08 + p.ears * 0.6;
    tgt.earF += r.vy * 0.25 - hv * 0.05 - p.ears * 0.5; tgt.earB += r.vy * 0.25 - hv * 0.05 - p.ears * 0.5;
    tgt.hat = -hv * 0.04 + r.vy * 0.06; tgt.bag = -r.vy * 0.25 - (p.all.x || 0) * 2; tgt.scarf = -r.vy * 0.3 + (r.view === "side" ? 8 : 0); tgt.bell = -hv * 0.1 - r.vy * 0.2;
    for (const n of SEC) {
      if (!r.b[n]) continue;
      const s = r.sp[n] || (r.sp[n] = { v: tgt[n], w: 0 }), [K, D] = SPRING[n];
      let target = tgt[n];
      if (n === "tail2") target = (r.sp.tail1 ? r.sp.tail1.v : 0) * 0.7; if (n === "tail3") target = (r.sp.tail2 ? r.sp.tail2.v : 0) * 0.7;
      const h = Math.min(dt, 0.033); s.w += ((target - s.v) * K - s.w * D) * h; s.v += s.w * h; s.v = cl(s.v, -70, 120);
      p[n] = { r: s.v };
    }
    // Knochen setzen
    for (const n in r.b) {
      const q = p[n] || {}, bb = r.b[n];
      const x = q.x || 0, y = q.y || 0, rr = q.r || 0, sx = q.sx || 1, sy = q.sy || 1;
      let s = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rr.toFixed(2)} ${bb.px} ${bb.py})`;
      if (sx !== 1 || sy !== 1) s += ` translate(${bb.px} ${bb.py}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-bb.px} ${-bb.py})`;
      setT(bb.g, s);
    }
    for (const A of r.arms) {
      const a = (p["arm" + A.n] || {}).r || 0, f = (p["fore" + A.n] || {}).r || 0, R = Math.PI / 180;
      const E = [A.sx - UP * Math.sin(a * R), A.sy + UP * Math.cos(a * R)], H = [E[0] - LO * Math.sin((a + f) * R), E[1] + LO * Math.cos((a + f) * R)];
      const C = [1.5 * E[0] - (A.sx + H[0]) / 4, 1.5 * E[1] - (A.sy + H[1]) / 4];
      const d = `M${A.sx} ${A.sy} Q${C[0].toFixed(2)} ${C[1].toFixed(2)} ${H[0].toFixed(2)} ${H[1].toFixed(2)}`;
      if (A.d !== d) { A.o.setAttribute("d", d); A.f.setAttribute("d", d); A.d = d; }
      setT(A.h, `translate(${H[0].toFixed(2)} ${H[1].toFixed(2)}) rotate(${(a + f).toFixed(2)})`); A.H = H; A.sum = a + f;
    }
    // Gesicht: Blinzeln, Blick, Ausdruck
    const eyes = p.face.eyes;
    ["eyes", "eh", "ec", "ex"].forEach((k) => show(r, k, k === eyes));
    MOUTHS.forEach((m) => show(r, "m-" + m, m === p.face.mouth));
    if (eyes === "eyes" && r.f.eyes) {
      if (T > r.blinkAt) { r.blink = T; r.blinkAt = T + 2.2 + Math.random() * 3.6; if (Math.random() < 0.2) r.blinkAt = T + 0.32; }
      const k = T - r.blink, sy = k < 0.16 ? 1 - 0.92 * sn(Math.PI * k / 0.16) : 1;
      r.f.eyes.forEach((g) => { const [cx, cy] = g.dataset.c.split(",").map(Number); setT(g, `translate(0 ${cy}) scale(1 ${sy.toFixed(3)}) translate(0 ${-cy})`); });
      r.look[0] = mix(r.look[0], p.look[0], 0.12); r.look[1] = mix(r.look[1], p.look[1], 0.12);
      (r.f.pupils || []).forEach((g) => setT(g, `translate(${r.look[0].toFixed(2)} ${r.look[1].toFixed(2)})`));
    }
    show(r, "prop", p.props); show(r, "sit", p.sit); ["legL", "legR", "legF", "legB"].forEach((n) => { if (r.b[n]) r.b[n].g.style.display = p.sit ? "none" : ""; });
    // Effekte
    ["z1", "z2", "z3"].forEach((z, i) => fxMove(r, z, p.fx[z] || 0, 8 + i * 2, -18, 0.6, 1.2));
    ["h1", "h2", "h3"].forEach((z, i) => fxMove(r, z, p.fx[z] || 0, [-6, 6, 2][i], -26, 0.5, 1.1));
    ["n1", "n2"].forEach((z, i) => fxMove(r, z, p.fx[z] || 0, i ? 8 : -8, -20, 0.6, 1.1));
    ["sp1", "sp2", "sp3", "sp4"].forEach((z, i) => fxMove(r, z, p.fx[z] || 0, [-8, 8, -4, 6][i], -14, 0.4, 1.3));
    [0, 1, 2].forEach((k) => { fxMove(r, "tl" + k, p.fx["tl" + k] || 0, -2, 16, 0.8, 1); fxMove(r, "tr" + k, p.fx["tr" + k] || 0, 2, 16, 0.8, 1); });
    [0, 1, 2, 3].forEach((k) => fxMove(r, "cr" + k, p.fx.crumbs ? (p.fx.crumbs + k * 0.22) % 1 : 0, (k - 1.5) * 3, 30, 1, 1));
    fxMove(r, "yum", p.fx.yum || 0, 0, -20, 0.6, 1.1); fxMove(r, "yum2", p.fx.yum || 0, 0, -20, 0.6, 1.1);
    show(r, "q", !!p.fx.q); show(r, "sweat", !!p.fx.sweat); if (p.fx.q && r.f.q) r.f.q.forEach((g) => setT(g, `translate(0 ${(1.4 * sn(T * 3)).toFixed(2)})`));
    show(r, "steam", true); if (r.f.steam) r.f.steam.forEach((g) => { g.style.opacity = (0.5 + 0.4 * sn(T * 4)).toFixed(2); setT(g, `translate(${(0.6 * sn(T * 5)).toFixed(2)} ${(-1 - ((T * 3) % 2)).toFixed(2)})`); });
    if (r.f.fbub) r.f.fbub.forEach((g) => setT(g, `translate(0 ${(-((T * 4) % 5)).toFixed(2)})`));
    show(r, "gift", !!p.fx.gift); if (r.f.lid) r.f.lid.forEach((g) => { const k = p.fx.lid || 0; setT(g, `translate(${(34 * k).toFixed(2)} ${(-22 * sn(Math.PI * k) + 14 * k).toFixed(2)}) rotate(${(70 * k).toFixed(1)} 50 82)`); });
    show(r, "prize", (p.fx.prize || 0) > 0); if (r.f.prize) r.f.prize.forEach((g) => { const k = sm(p.fx.prize || 0); setT(g, `translate(${(-30 * k).toFixed(2)} ${(-58 * k).toFixed(2)}) translate(50 82) scale(${(0.5 + 0.7 * k).toFixed(2)}) rotate(${(180 * k).toFixed(0)}) translate(-50 -82)`); });
    // Seitenansicht: Angeln, Lagerfeuer
    show(r, "rod", !!p.fx.rod); show(r, "pond", !!p.fx.pond); show(r, "stick", !!p.fx.stick); show(r, "camp", !!p.fx.camp); show(r, "mm", !!p.fx.mm);
    if (r.f.mm && p.fx.stick) { const k = p.fx.toast || 0, col = k < 0.5 ? "#fffaf0" : k < 0.85 ? "#f2d199" : "#d79b5a"; r.f.mm.forEach((g) => { const rr = g.querySelector("rect"); if (rr && rr.getAttribute("fill") !== col) rr.setAttribute("fill", col); }); }
    if (r.f.flame) r.f.flame.forEach((g) => setT(g, `translate(112 95) scale(${(1 + 0.08 * sn(T * 9)).toFixed(3)} ${(1 + 0.12 * sn(T * 11)).toFixed(3)}) translate(-112 -95)`));
    const line = r.svg.querySelector(".f-line");
    if (line) {
      if (p.fx.rod) {
        // Spitze der Angel durch die Knochenkette rechnen
        const rot = (pt, deg, px, py) => { const a = (deg * Math.PI) / 180, x = pt[0] - px, y = pt[1] - py; return [px + x * Math.cos(a) - y * Math.sin(a), py + x * Math.sin(a) + y * Math.cos(a)]; };
        const AF = r.arms.find((q) => q.n === 'F'); let tip = rot([AF.H[0] + 51, AF.H[1] + 36], AF.sum, AF.H[0], AF.H[1]); tip = rot(tip, p.torso.r || 0, 50, 90);
        tip = [50 + (tip[0] - 50) * p.all.sx + (p.all.x || 0), 99 + (tip[1] - 99) * p.all.sy + p.all.y];
        const tt = p.fx.bobT || 0, inW = tt > 0.75, bite = tt > 5.2 && tt < 5.6;
        let bx = 118, by = 96 + (inW ? 0.8 * sn(tt * 3) : 0) + (bite ? 3 : 0);
        if (!inW) { const k = seg(tt, 0.35, 0.75); bx = mix(tip[0], 118, k); by = mix(tip[1], 96, k) - 20 * sn(Math.PI * k); }
        const fishOn = (p.fx.fishT || 0) > 0;
        if (fishOn) { bx = tip[0] + 2; by = tip[1] + 22; }
        line.setAttribute("d", `M${tip[0].toFixed(1)} ${tip[1].toFixed(1)} Q${((tip[0] + bx) / 2).toFixed(1)} ${(Math.max(tip[1], by) + 4).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`); line.style.display = "";
        show(r, "bob", !fishOn); if (r.f.bob) r.f.bob.forEach((g) => setT(g, `translate(${bx.toFixed(1)} ${by.toFixed(1)})`));
        show(r, "fish", fishOn); if (r.f.fish) r.f.fish.forEach((g) => setT(g, `translate(${bx.toFixed(1)} ${(by + 6).toFixed(1)}) rotate(${(10 * sn(T * 14)).toFixed(1)})`));
        show(r, "ring", inW && !fishOn); if (r.f.ring) r.f.ring.forEach((g) => { const k = (tt * 0.8) % 1; g.style.opacity = (1 - k).toFixed(2); setT(g, `translate(118 97) scale(${(0.4 + k * 1.6).toFixed(2)})`); });
      } else { line.style.display = "none"; show(r, "bob", false); show(r, "fish", false); show(r, "ring", false); }
    }
  }

  // Alle Begleiter auf der Seite bewegen
  let list = [], lastScan = 0, lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000), T = now / 1000; lastT = now;
    if (now - lastScan > 400) { list = [...document.querySelectorAll(".pet[data-pet]")]; lastScan = now; }
    if (!document.hidden) for (const el of list) {
      if (!el.isConnected) continue;
      const rc = el.getBoundingClientRect(); if (rc.bottom < -60 || rc.top > innerHeight + 60 || rc.right < -60 || rc.left > innerWidth + 60 || !rc.width) continue;
      if (el._anim == null) { const m = el.className.match(/\ba-([a-z]+)/); el._anim = m ? m[1] : "idle"; el._t0 = T - Math.random() * 3; }
      const r = rig(el); if (r) apply(el, r, dt, T);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.petPlay = function (el, name) {
    const id = el.dataset.pet, view = viewOf(name);
    if (id && el.dataset.view !== view) { const old = el.querySelector("svg"); if (old) old.remove(); el.insertAdjacentHTML("afterbegin", petSVG(id, view)); el.dataset.view = view; el._rig = null; }
    if (el._anim !== name) { el._anim = name; el._t0 = performance.now() / 1000; }
    PET_ANIMS.forEach((a) => el.classList.remove("a-" + a.id)); el.classList.add("a-" + name);
    if (!list.includes(el)) list.push(el);
  };
  window.petEl = function (id, anim, extraClass) {
    const v = viewOf(anim);
    return `<div class="pet ${extraClass || ""} a-${anim || "idle"}" data-pet="${id}" data-view="${v}">${petSVG(id, v)}<div class="pet-say"></div></div>`;
  };
  // Begleiter laufen frei über eine Fläche und weichen Elementen aus (avoid = Selektor)
  // list: [{ id, name? }] – mit name bekommt der Begleiter ein Namensschild
  window.petRoam = function (box, list, avoid) {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const IDLE = ["idle", "idle", "side", "side", "look", "look", "hop", "dance", "think", "yawn", "love", "wave", "cheer", "sleep", "gift", "fish", "camp"];
    const HOLD = { sleep: 6500, dance: 3800, yawn: 3000, think: 3500, love: 3000, hop: 2600, look: 3200, gift: 6000, fish: 8000, camp: 10000 };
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
      if ((a === "fish" || a === "camp") && o.x + pw() * 1.15 > area().w) o.pe.classList.add("flip");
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
