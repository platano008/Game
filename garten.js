// Garten: säen, gießen, ernten. Zeit läuft nur, solange gespielt wird (Seite sichtbar).
(function () {
  const $ = (id) => document.getElementById(id);
  const LN = "#5e4131";
  const KEY = "game-garten";
  const LV = [0, 0, 20, 60, 130, 240, 400, 620, 900, 1250, 1700, 2250, 2900];
  const PLOT_COST = [0, 0, 0, 0, 20, 35, 55, 80, 110, 145, 185, 230];
  const NPLOTS = 12, DAY = 480, WATER = 25;
  const field = $("field"), bedsEl = $("beds"), fx = $("fx");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const profile = loadProfile() || { name: "", pet: "hoppel" };
  const myPet = profile.pet || "hoppel";
  const petName = (PETS.find((p) => p.id === myPet) || { label: "Begleiter" }).label;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Icons ----------
  const COIN = `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#f5d77d" stroke="${LN}" stroke-width="2"/><circle cx="15" cy="15" r="9.5" fill="none" stroke="#d9ad4f" stroke-width="1.4"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="15" cy="10.6" rx="2.6" ry="3.4" fill="#eeb6b7" stroke="${LN}" stroke-width="1" transform="rotate(${r} 15 15)"/>`).join("")}<circle cx="15" cy="15" r="2.2" fill="#fff6d8" stroke="${LN}" stroke-width="1"/></svg>`;
  const BOOK = `<svg viewBox="0 0 24 24"><path d="M3 5 Q7 3 12 5 Q17 3 21 5 L21 19 Q17 17 12 19 Q7 17 3 19Z" fill="#c29d9a" stroke="${LN}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5 L12 19" stroke="${LN}" stroke-width="1.6"/><circle cx="7.5" cy="10" r="1.8" fill="#a5b585" stroke="${LN}" stroke-width="1"/></svg>`;
  const SHOP = `<svg viewBox="0 0 24 24"><path d="M3 9 L5 4 L19 4 L21 9Z" fill="#f6d3d3" stroke="${LN}" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 9 L4 20 L20 20 L20 9" fill="#fff" stroke="${LN}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 20 L9.5 14 L14.5 14 L14.5 20" fill="#c29d9a" stroke="${LN}" stroke-width="1.6"/></svg>`;
  const DROP = `<svg viewBox="0 0 30 36"><path d="M15 3 C9 12 4 18 4 23 A11 11 0 0 0 26 23 C26 18 21 12 15 3Z" fill="#9fc3e8" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M9 23 q0 4 4 5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
  const CAN = `<svg viewBox="0 0 60 44"><g class="tilt"><path d="M14 14 L42 14 L40 40 L16 40Z" fill="#7d8ca5" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M14 20 h28" stroke="#55647c" stroke-width="2"/><path d="M15 16 Q4 8 8 30" fill="none" stroke="${LN}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M41 30 L56 14" stroke="#7d8ca5" stroke-width="5" stroke-linecap="round"/><path d="M41 30 L56 14" stroke="${LN}" stroke-width="1" fill="none" opacity=".5"/><ellipse cx="57" cy="13" rx="3.4" ry="2" fill="#55647c" stroke="${LN}" stroke-width="1.4" transform="rotate(-45 57 13)"/><circle cx="22" cy="27" r="3" fill="#eeb6b7" stroke="${LN}" stroke-width="1"/></g></svg>`;
  $("coinicon").innerHTML = COIN; $("bookicon").innerHTML = BOOK; $("shopicon").innerHTML = SHOP;
  if (profile.name) $("av").innerHTML = avatarHTML(profile, "2.3rem");

  // ---------- Spielstand ----------
  const fresh = () => ({ coins: 20, xp: 0, open: 4, plots: Array.from({ length: NPLOTS }, () => ({ t: null, g: 0, w: 0 })), deco: [], book: {}, tod: 0.1, rainIn: 240, tips: {}, giftIn: 200 });
  let G = (() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && Array.isArray(s.plots)) { const f = fresh(); Object.assign(f, s); f.plots = f.plots.slice(0, NPLOTS); while (f.plots.length < NPLOTS) f.plots.push({ t: null, g: 0, w: 0 }); return f; }
    } catch (e) {}
    return fresh();
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} };
  const levelOf = (xp) => { let l = 1; while ((LV[l + 1] !== undefined ? LV[l + 1] : LV[LV.length - 1] + (l + 2 - LV.length) * 700) <= xp) l++; return l; };
  const need = (l) => (LV[l] !== undefined ? LV[l] : LV[LV.length - 1] + (l + 1 - LV.length) * 700);
  let level = levelOf(G.xp);

  // ---------- Toast ----------
  let toastT;
  function toast(msg, ms) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), ms || 2200); }

  // ---------- Kopfzeile ----------
  let shownCoins = G.coins;
  function hud(bump) {
    $("lvl").textContent = level;
    const a = need(level), b = need(level + 1);
    $("xpbar").style.width = Math.round(clamp((G.xp - a) / (b - a), 0, 1) * 100) + "%";
    const from = shownCoins, to = G.coins, t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 500); shownCoins = Math.round(from + (to - from) * k); $("coins").textContent = shownCoins; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    if (bump) { const c = $("coinbox"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
  }

  // ---------- Szene: Himmel, Hügel, Baum, Gras ----------
  $("hills").innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M0 60 Q120 10 260 46 Q400 80 520 34 Q660 0 800 40 Q900 64 1000 30 L1000 100 L0 100Z" fill="#b9c39c"/><path d="M0 80 Q160 40 320 70 Q480 96 640 58 Q820 30 1000 66 L1000 100 L0 100Z" fill="#a5b585" stroke="${LN}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  $("tree").innerHTML = `<svg viewBox="0 0 120 150"><path d="M54 150 L56 92 Q50 80 40 76 M57 100 Q66 84 78 80 L60 96 L64 150Z" fill="#a8817c" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/>
    <g class="crown"><circle cx="38" cy="60" r="28" fill="#8a9c6b" stroke="${LN}" stroke-width="2"/><circle cx="82" cy="58" r="30" fill="#8a9c6b" stroke="${LN}" stroke-width="2"/><circle cx="60" cy="36" r="32" fill="#a5b585" stroke="${LN}" stroke-width="2"/><circle cx="60" cy="70" r="24" fill="#a5b585"/>
    <path d="M44 28 q8 -8 18 -6" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>${[[30, 52], [76, 44], [92, 66], [52, 66], [64, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#eeb6b7" stroke="${LN}" stroke-width="1.2"/>`).join("")}</g></svg>`;
  $("moon").innerHTML = `<svg viewBox="0 0 40 40"><path d="M26 4 A16 16 0 1 0 36 28 A13 13 0 1 1 26 4Z" fill="#fbf2d8" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="22" r="2" fill="#e8dcc0"/></svg>`;
  $("stars").innerHTML = Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 85}%;animation-delay:${(i % 7) * 0.4}s"></i>`).join("");
  const CLOUD = `<svg viewBox="0 0 120 50"><path d="M20 44 Q4 44 6 32 Q8 22 22 24 Q24 8 44 10 Q56 0 70 10 Q86 4 92 20 Q112 18 112 34 Q112 44 98 44Z" fill="#fffaf6" stroke="${LN}" stroke-width="2" stroke-linejoin="round"/><path d="M30 34 q10 4 20 0" stroke="#e8dcd6" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  $("clouds").innerHTML = [[8, 90, -10], [40, 130, -70], [22, 110, -45]].map(([top, dur, del], i) => `<div class="cloud" style="top:${top}%;animation-duration:${dur}s;animation-delay:${del}s;scale:${[1, .7, .85][i]}">${CLOUD}</div>`).join("");
  $("rainbow").innerHTML = `<svg viewBox="0 0 200 100">${["#eeb6b7", "#f5d77d", "#c7d8a8", "#9fb8d6", "#a597c8"].map((c, i) => `<path d="M${10 + i * 7} 100 A${90 - i * 7} ${90 - i * 7} 0 0 1 ${190 - i * 7} 100" fill="none" stroke="${c}" stroke-width="7"/>`).join("")}</svg>`;
  // Grasbüschel und Wiesenblümchen (fest verteilt, nur auf Rasenflächen)
  (function tufts() {
    const cols = ["#eeb6b7", "#fffaf6", "#f5d77d", "#9fb8d6"];
    let s = "", seed = 7;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) {
      const side = i % 2, x = side ? 88 + r() * 11 : 1 + r() * 11, y = 30 + r() * 52, fl = r() < 0.45;
      s += `<div class="tuft" style="left:${x}%;top:${y}%"><svg viewBox="0 0 30 24"><g style="animation-delay:${-r() * 4}s"><path d="M6 24 Q4 12 2 8 M12 24 Q12 10 13 4 M18 24 Q20 12 25 9 M15 24 Q16 14 19 12" stroke="#7f9163" stroke-width="2" fill="none" stroke-linecap="round"/>${fl ? `<circle cx="13" cy="5" r="3" fill="${cols[i % 4]}" stroke="${LN}" stroke-width="1"/><circle cx="13" cy="5" r="1" fill="#f5d77d"/>` : ""}</g></svg></div>`;
    }
    for (let i = 0; i < 9; i++) s += `<div class="tuft" style="left:${4 + i * 11.5 + r() * 4}%;top:${88 + r() * 9}%"><svg viewBox="0 0 30 24"><g style="animation-delay:${-r() * 4}s"><path d="M8 24 Q7 14 4 10 M14 24 Q14 12 15 7 M20 24 Q22 15 26 12" stroke="#8a9c6b" stroke-width="2" fill="none" stroke-linecap="round"/></g></svg></div>`;
    $("tufts").innerHTML = s;
  })();

  // ---------- Beete ----------
  const GRASS = `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M5 40 Q4 22 0 14 M14 40 Q15 20 18 10 M24 40 Q22 24 26 16 M36 40 Q38 18 34 8 M48 40 Q47 22 52 12 M60 40 Q62 20 58 10 M72 40 Q70 24 76 14 M84 40 Q86 20 82 8 M95 40 Q94 24 99 14" stroke="#7f9163" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  const plotEls = [];
  for (let i = 0; i < NPLOTS; i++) {
    const b = document.createElement("button");
    b.className = "plot"; b.setAttribute("aria-label", "Beet " + (i + 1));
    b.innerHTML = `<div class="in"><div class="box"><div class="soil"></div><div class="pbar"><i></i></div></div><div class="lockgrass">${GRASS}</div><div class="sign"><b>${COIN}<span></span></b><i></i></div><div class="plants"></div><div class="thirst">${DROP}</div></div>`;
    b.onclick = () => tapPlot(i);
    bedsEl.appendChild(b); plotEls.push(b);
  }
  const stageOf = (g) => (g >= 1 ? 4 : g >= 0.7 ? 3 : g >= 0.4 ? 2 : g >= 0.12 ? 1 : 0);
  function renderPlot(i, pop) {
    const el = plotEls[i], p = G.plots[i], locked = i >= G.open;
    el.classList.toggle("lock", locked); el.classList.toggle("next", locked && i === G.open);
    const plantsEl = el.querySelector(".plants");
    if (locked) { plantsEl.innerHTML = ""; el.dataset.k = ""; el.querySelector(".sign span").textContent = PLOT_COST[i]; el.className = "plot lock" + (i === G.open ? " next" : ""); return; }
    const st = p.t ? stageOf(p.g) : -1;
    el.classList.toggle("grow", !!p.t && p.g < 1); el.classList.toggle("ripe", !!p.t && p.g >= 1);
    el.classList.toggle("wet", p.w > 0 || raining); el.classList.toggle("dry", !(p.w > 0 || raining));
    el.querySelector(".pbar i").style.width = Math.round(clamp(p.g, 0, 1) * 100) + "%";
    const k = p.t ? p.t + ":" + st : "";
    if (el.dataset.k !== k) {
      el.dataset.k = k;
      const pl = p.t ? plantById(p.t) : null;
      const n = pl && (pl.id === "kuerbis" || pl.id === "sonnenblume") ? 2 : 3;
      plantsEl.className = "plants" + (n === 2 ? " big" : "");
      plantsEl.innerHTML = pl ? Array.from({ length: n }, () => plantSVG(pl.id, st)).join("") : "";
      if (pl && st > 0) [...plantsEl.children].forEach((s, j) => { s.style.transform = `translateY(${[0, -3, 2][j] || 0}%) scale(${[0.94, 1.04, 0.97][j] || 1})`; });
      if (pop && pl) { plantsEl.classList.remove("pop"); void plantsEl.offsetWidth; plantsEl.classList.add("pop"); }
      bees(i, pl && st === 4 && ["tulpe", "lavendel", "sonnenblume", "vergissmeinnicht", "erdbeere"].includes(pl.id));
    }
  }
  function bees(i, on) {
    const old = plotEls[i].querySelector(".bee"); if (old) old.remove();
    if (!on || reduce) return;
    const b = document.createElement("div"); b.className = "bee"; b.style.animationDelay = -rnd(0, 4) + "s";
    b.innerHTML = `<svg viewBox="0 0 20 16"><g class="bw"><ellipse cx="8" cy="4" rx="3.4" ry="4" fill="#fff" opacity=".85" stroke="${LN}" stroke-width=".9"/><ellipse cx="12" cy="4.5" rx="3" ry="3.6" fill="#fff" opacity=".85" stroke="${LN}" stroke-width=".9"/></g><ellipse cx="10" cy="10" rx="7" ry="5" fill="#f5d77d" stroke="${LN}" stroke-width="1.2"/><path d="M8 5.5 L8 14.5 M12 5.5 L12 14.5" stroke="${LN}" stroke-width="2"/><circle cx="15" cy="9" r=".9" fill="${LN}"/></svg>`;
    plotEls[i].querySelector(".in").appendChild(b);
  }
  const renderAll = () => G.plots.forEach((_, i) => renderPlot(i));

  // ---------- Geometrie ----------
  function rel(el) { const f = field.getBoundingClientRect(), r = el.getBoundingClientRect(); return { l: r.left - f.left, t: r.top - f.top, r: r.right - f.left, b: r.bottom - f.top, w: r.width, h: r.height, cx: r.left - f.left + r.width / 2, cy: r.top - f.top + r.height / 2 }; }
  const soilPoint = (i) => { const r = rel(plotEls[i].querySelector(".soil")); return { x: r.cx, y: r.cy }; };

  // ---------- Effekte ----------
  function floatText(x, y, txt) { const d = document.createElement("div"); d.className = "float"; d.textContent = txt; d.style.left = x + "px"; d.style.top = y + "px"; fx.appendChild(d); setTimeout(() => d.remove(), 1300); }
  function sparks(x, y, n) {
    for (let k = 0; k < (n || 8); k++) {
      const s = document.createElement("div"); s.className = "spark";
      const a = (k / (n || 8)) * Math.PI * 2, d = rnd(30, 60);
      s.style.left = x + "px"; s.style.top = y + "px"; s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d - 20 + "px");
      fx.appendChild(s); setTimeout(() => s.remove(), 900);
    }
  }
  // Wasser von (x0,y0) im Bogen auf (x1,y1)
  function waterArc(x0, y0, x1, y1, n) {
    for (let k = 0; k < (n || 9); k++) {
      const d = document.createElement("div"); d.className = "drop"; fx.appendChild(d);
      const tx = x1 + rnd(-24, 24), ty = y1 + rnd(-6, 8), h = Math.max(30, (y0 - ty) * 0.4 + 40), frames = [];
      for (let s = 0; s <= 10; s++) { const t = s / 10; frames.push({ transform: `translate(${x0 + (tx - x0) * t}px, ${y0 + (ty - y0) * t - Math.sin(Math.PI * t) * h}px)`, opacity: s === 10 ? 0 : 1 }); }
      d.style.left = "0"; d.style.top = "0";
      d.animate(frames, { duration: 620, delay: k * 70, easing: "linear", fill: "both" }).onfinish = () => d.remove();
    }
  }
  function canPour(x, y, flip) {
    const c = document.createElement("div"); c.className = "can"; c.innerHTML = CAN; c.style.left = x + "px"; c.style.top = y + "px";
    if (flip) c.style.transform = "translate(-50%,-50%) scaleX(-1)";
    fx.appendChild(c); setTimeout(() => c.remove(), 1150); return c;
  }
  function flyToCoins(fromEl, svg) {
    const r = fromEl.getBoundingClientRect(), to = $("coinbox").getBoundingClientRect();
    const f = document.createElement("div"); f.className = "flyer"; f.innerHTML = svg;
    f.style.left = r.left + r.width / 2 - 20 + "px"; f.style.top = r.top + r.height * 0.2 + "px";
    document.body.appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = to.left + 4 + "px"; f.style.top = to.top - 4 + "px"; f.style.transform = "scale(.45)"; f.style.opacity = "0"; }));
    setTimeout(() => { f.remove(); hud(true); }, 800);
  }

  // ---------- Aktionen ----------
  function tapPlot(i) {
    if (i >= G.open) {
      if (i !== G.open) return toast("Schalte erst das Beet davor frei.");
      return buyPlotSheet();
    }
    const p = G.plots[i];
    if (!p.t) return seedSheet(i);
    if (p.g >= 1) return harvest(i);
    if (p.w < WATER - 3 && !raining) return water(i, false);
    const pl = plantById(p.t), left = Math.ceil((1 - p.g) * pl.grow);
    toast(`${pl.name}: ${Math.floor(p.g * 100)} % · noch ca. ${left} s`);
  }
  function water(i, byPet) {
    const p = G.plots[i]; if (!p.t) return;
    const s = soilPoint(i);
    if (!byPet) { canPour(s.x + 34, s.y - 46); setTimeout(() => waterArc(s.x + 52, s.y - 56, s.x, s.y, 7), 280); }
    setTimeout(() => { p.w = WATER; renderPlot(i); }, byPet ? 650 : 700);
    plotEls[i].classList.remove("hint");
    if (!G.tips.watered) { G.tips.watered = 1; setTimeout(() => say("Jetzt wächst es! Wenn die Erde trocken wird, gieß nochmal.", 4200), 900); }
  }
  function plant(i, id) {
    const pl = plantById(id);
    if (G.coins < pl.cost) return toast("Dafür reichen die Blüten-Taler noch nicht.");
    G.coins -= pl.cost; G.plots[i] = { t: id, g: 0, w: 0 };
    closeSheet(); renderPlot(i, true); hud(); save();
    const s = soilPoint(i); sparks(s.x, s.y, 6);
    plotEls.forEach((e) => e.classList.remove("hint"));
    if (!G.tips.planted) { G.tips.planted = 1; plotEls[i].classList.add("hint"); say("Super! Tipp nochmal aufs Beet zum Gießen.", 3800); }
  }
  function harvest(i) {
    const p = G.plots[i], pl = plantById(p.t);
    const svg = plantSVG(pl.id, 4);
    const s = soilPoint(i);
    flyToCoins(plotEls[i].querySelector(".plants") || plotEls[i], svg);
    sparks(s.x, s.y - 20, 10); floatText(s.x, s.y - 40, "+" + pl.sell);
    G.coins += pl.sell; G.xp += pl.xp; G.book[pl.id] = (G.book[pl.id] || 0) + 1;
    const first = G.book[pl.id] === 1;
    G.plots[i] = { t: null, g: 0, w: 0 };
    renderPlot(i); save();
    petCheer();
    const nl = levelOf(G.xp);
    if (nl > level) { const old = level; level = nl; hud(); setTimeout(() => levelUp(old + 1, nl), 900); }
    else { hud(); if (first) setTimeout(() => toast(`Neu im Sammelbuch: ${pl.name}!`), 700); }
    if (!G.tips.harvested) { G.tips.harvested = 1; setTimeout(() => say("Geerntet! Mit den Talern kannst du im Laden Neues kaufen.", 4200), 1000); }
  }

  // ---------- Sheets ----------
  const bg = $("sheetbg"), sheet = $("sheet");
  bg.onclick = (e) => { if (e.target === bg) closeSheet(); };
  function openSheet(html) { sheet.innerHTML = html; bg.classList.add("open"); const x = sheet.querySelector(".x"); if (x) x.onclick = closeSheet; }
  function closeSheet() { bg.classList.remove("open"); }
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  const price = (n) => `<span class="price">${COIN}${n}</span>`;
  const head = (t, sub) => `<div class="sheet-head"><h2>${t}</h2><div class="sub">${sub}</div><button class="g-btn x">✕</button></div>`;

  function seedSheet(i) {
    openSheet(head("Was pflanzen?", `Du hast ${G.coins} Blüten-Taler. Alles wächst nur, solange du spielst.`) +
      `<div class="cards">${PLANTS.map((p) => {
        const locked = p.lvl > level, poor = G.coins < p.cost;
        return `<button class="card3${poor ? " poor" : ""}" data-id="${p.id}" ${locked ? "disabled" : ""}><span class="pic">${plantSVG(p.id, 4)}</span><b class="${p.name.length > 12 ? "long" : ""}">${p.name}</b><small>${locked ? "ab Level " + p.lvl : `wächst ${p.grow} s · bringt ${p.sell}`}</small>${locked ? "" : price(p.cost)}</button>`;
      }).join("")}</div>`);
    sheet.querySelectorAll(".card3[data-id]").forEach((b) => (b.onclick = () => plant(i, b.dataset.id)));
  }
  function buyPlotSheet() {
    const c = PLOT_COST[G.open];
    openSheet(head("Neues Beet", "Mehr Platz für mehr Pflanzen.") +
      `<div class="cards" style="grid-template-columns:minmax(12rem,16rem);justify-content:center"><button class="card3${G.coins < c ? " poor" : ""}" id="buyplot"><span class="pic"><svg viewBox="0 0 120 60"><rect x="4" y="16" width="112" height="40" rx="9" fill="#c9a98f" stroke="${LN}" stroke-width="2.4"/><rect x="11" y="21" width="98" height="24" rx="6" fill="#7d5e52" stroke="${LN}" stroke-width="1.8"/></svg></span><b>Beet ${G.open + 1}</b><small>Hochbeet aus Holz</small>${price(c)}</button></div>`);
    $("buyplot").onclick = () => {
      if (G.coins < c) return toast("Dafür reichen die Blüten-Taler noch nicht.");
      G.coins -= c; G.open++; closeSheet(); renderAll(); hud(); save();
      const s = soilPoint(G.open - 1); sparks(s.x, s.y, 12); toast("Neues Beet! 🌱");
    };
  }
  function shopSheet(tab) {
    tab = tab || "deko";
    const deko = DECOS.map((d) => {
      const own = G.deco.includes(d.id), locked = d.lvl > level, poor = G.coins < d.cost;
      return `<button class="card3${own ? " owned" : poor ? " poor" : ""}" data-d="${d.id}" ${locked || own ? "disabled" : ""}><span class="pic">${decoSVG(d.id) || fenceIcon(d.id)}</span><b>${d.name}</b><small>${locked ? "ab Level " + d.lvl : own ? "steht im Garten ✓" : d.text}</small>${locked || own ? "" : price(d.cost)}</button>`;
    }).join("");
    const nextPlot = G.open < NPLOTS ? `<button class="card3${G.coins < PLOT_COST[G.open] ? " poor" : ""}" id="shopplot"><span class="pic"><svg viewBox="0 0 120 60"><rect x="4" y="16" width="112" height="40" rx="9" fill="#c9a98f" stroke="${LN}" stroke-width="2.4"/><rect x="11" y="21" width="98" height="24" rx="6" fill="#7d5e52" stroke="${LN}" stroke-width="1.8"/></svg></span><b>Beet ${G.open + 1}</b><small>${G.open} von ${NPLOTS} Beeten</small>${price(PLOT_COST[G.open])}</button>` : `<button class="card3 owned" disabled><b>Alle Beete</b><small>Dein Garten ist voll ausgebaut.</small></button>`;
    openSheet(head("Laden", `Du hast ${G.coins} Blüten-Taler.`) +
      `<div class="tabs"><button class="g-btn ${tab === "deko" ? "pink" : ""}" data-t="deko">Deko</button><button class="g-btn ${tab === "beete" ? "pink" : ""}" data-t="beete">Beete</button></div>
       <div class="cards">${tab === "deko" ? deko : nextPlot}</div>`);
    sheet.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => shopSheet(b.dataset.t)));
    sheet.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => buyDeco(b.dataset.d)));
    const sp = $("shopplot"); if (sp) sp.onclick = () => { closeSheet(); setTimeout(buyPlotSheet, 250); };
  }
  function fenceIcon(id) { return `<svg viewBox="0 0 200 60" style="width:9rem;height:auto"><rect x="0" y="22" width="200" height="8" fill="#f3e6d8" stroke="${LN}" stroke-width="1.6"/>${[20, 60, 100, 140, 180].map((x) => `<path d="M${x - 7} 60 L${x - 7} 14 L${x} 6 L${x + 7} 14 L${x + 7} 60Z" fill="#fbf4ec" stroke="${LN}" stroke-width="1.6"/>`).join("")}<g transform="scale(.2 1)">${fenceDeco(id)}</g></svg>`; }
  function buyDeco(id) {
    const d = decoById(id);
    if (G.coins < d.cost) return toast("Dafür reichen die Blüten-Taler noch nicht.");
    G.coins -= d.cost; G.deco.push(id); save(); hud(); closeSheet();
    renderDecos(id); toast(`${d.name} steht jetzt im Garten!`);
  }
  function bookSheet() {
    const n = PLANTS.filter((p) => G.book[p.id]).length;
    openSheet(head("Sammelbuch", `${n} von ${PLANTS.length} Pflanzen geerntet.`) +
      `<div class="cards">${PLANTS.map((p) => { const c = G.book[p.id] || 0; return `<div class="card3${c ? "" : " unknown"}" style="cursor:default"><span class="pic">${plantSVG(p.id, 4)}</span><b class="${p.name.length > 12 ? "long" : ""}">${c ? p.name : "???"}</b><small>${c ? p.text : p.lvl > level ? "ab Level " + p.lvl : "Noch nicht geerntet"}</small>${c ? `<span class="price">${c}× geerntet</span>` : ""}</div>`; }).join("")}</div>`);
  }
  function levelUp(from, to) {
    const news = [];
    for (let l = from; l <= to; l++) {
      PLANTS.filter((p) => p.lvl === l).forEach((p) => news.push(`<span>${plantSVG(p.id, 4)}${p.name}</span>`));
      DECOS.filter((d) => d.lvl === l).forEach((d) => news.push(`<span>${d.name}</span>`));
      if (l === 2) news.push(`<span>${petName} hilft beim Gießen</span>`);
    }
    openSheet(`<div class="lvup"><div class="sub" style="margin:0">Dein Garten wächst</div><div class="big">Level ${to}</div><div class="petbox">${petEl(myPet, "cheer")}</div>
      ${news.length ? `<div class="newlist">${news.join("")}</div>` : `<div class="sub">Weiter so!</div>`}<div class="row"><button class="g-btn pink" id="lvok">Weiter</button></div></div>`);
    $("lvok").onclick = closeSheet;
    const s = rel(sheet); for (let k = 0; k < 3; k++) setTimeout(() => sparks(s.cx + rnd(-120, 120), s.t + 60, 10), k * 250);
  }
  $("shopBtn").onclick = () => shopSheet();
  $("bookBtn").onclick = bookSheet;

  // ---------- Deko ----------
  const decoEls = {};
  function renderDecos(newId) {
    const fenceIds = G.deco.filter((id) => decoById(id) && decoById(id).fence);
    $("fencedeco").innerHTML = fenceIds.length ? `<svg viewBox="0 0 1000 60" preserveAspectRatio="none">${fenceIds.map(fenceDeco).join("")}</svg>` : "";
    let glow = "";
    G.deco.forEach((id) => {
      const d = decoById(id); if (!d || d.fence) return;
      let el = decoEls[id];
      if (!el) { el = document.createElement("div"); el.className = "deco"; el.innerHTML = decoSVG(id); $("decos").appendChild(el); decoEls[id] = el; }
      el.style.left = d.x + "%"; el.style.top = d.y + "%"; el.style.width = `clamp(${d.w * 0.6}rem, ${d.w * 1.25}vw, ${d.w * 1.15}rem)`; el.style.zIndex = 30 + Math.round(d.y);
      if (id === newId) { el.classList.remove("new"); void el.offsetWidth; el.classList.add("new"); setTimeout(() => { const r = rel(el); sparks(r.cx, r.cy, 12); }, 200); }
      if (id === "laterne") glow += `<i style="left:${d.x}%;top:${d.y - 6}%;width:9rem;height:9rem"></i>`;
      if (id === "pilze") glow += `<i style="left:${d.x}%;top:${d.y - 3}%;width:6rem;height:6rem;background:radial-gradient(rgba(246,194,204,.5),rgba(246,194,204,0) 70%)"></i>`;
    });
    if (fenceIds.includes("lichterkette")) glow += `<i style="left:50%;top:calc(var(--fence) - 3%);width:110%;height:4rem;border-radius:40%;background:radial-gradient(rgba(255,226,160,.35),rgba(255,226,160,0) 70%)"></i>`;
    $("glows").innerHTML = glow;
  }
  const decoPos = (id) => { const d = decoById(id); return { x: field.clientWidth * d.x / 100, y: field.clientHeight * d.y / 100 }; };

  // ---------- Begleiter ----------
  const petBox = document.createElement("div"); petBox.className = "gpet";
  petBox.innerHTML = petEl(myPet, "idle") + (profile.name ? `<span class="me-tag">${esc(profile.name)}</span>` : "");
  field.appendChild(petBox);
  const pe = petBox.querySelector(".pet");
  const P = { x: 0, y: 0, busy: false, t: 0, walking: false, gen: 0 };
  const pw = () => pe.offsetWidth || 64, ph = () => pe.offsetHeight || 70;
  function zones() {
    const W = field.clientWidth, H = field.clientHeight, b = rel(bedsEl), m = pw() / 2 + 6, z = [];
    z.push({ n: "f", x0: m, x1: W - m, y0: Math.min(H - 10, b.b + 34), y1: H - 8 });
    if (b.l - pw() / 2 - 4 > m + 4) z.push({ n: "l", x0: m, x1: b.l - pw() / 2 - 4, y0: b.t + ph() * 0.75, y1: H - 8 });
    if (W - b.r - pw() / 2 - 4 > m + 4) z.push({ n: "r", x0: b.r + pw() / 2 + 4, x1: W - m, y0: b.t + ph() * 0.75, y1: H - 8 });
    return z;
  }
  const inZ = (z, p) => p.x >= z.x0 - 1 && p.x <= z.x1 + 1 && p.y >= z.y0 - 1 && p.y <= z.y1 + 1;
  const front = () => zones()[0];
  function randPoint() {
    const zs = zones(), area = zs.map((z) => (z.x1 - z.x0) * (z.y1 - z.y0)), tot = area.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot, z = zs[0];
    for (let k = 0; k < zs.length; k++) { if ((r -= area[k]) <= 0) { z = zs[k]; break; } }
    return { x: rnd(z.x0, z.x1), y: rnd(z.y0, z.y1) };
  }
  function nearestFree(p) {
    let best = null, bd = 1e9;
    zones().forEach((z) => { const q = { x: clamp(p.x, z.x0, z.x1), y: clamp(p.y, z.y0, z.y1) }, d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } });
    return best;
  }
  function route(a, b) {
    const zs = zones();
    if (zs.some((z) => inZ(z, a) && inZ(z, b))) return [b];
    const f = zs[0], fy = inZ(f, a) ? a.y : inZ(f, b) ? b.y : rnd(f.y0, f.y1);
    return [{ x: a.x, y: fy }, { x: b.x, y: fy }, b];
  }
  function place() { petBox.style.left = P.x + "px"; petBox.style.top = P.y + "px"; petBox.style.zIndex = 30 + Math.round(P.y / field.clientHeight * 100); }
  function anim(name, flip) { petPlay(pe, name); pe.classList.toggle("flip", !!flip); petBox.classList.toggle("zz", name === "sleep"); }
  function walkTo(target) {
    const gen = ++P.gen;
    const pts = route({ x: P.x, y: P.y }, target);
    return new Promise((res) => {
      const next = () => {
        if (gen !== P.gen) return res(false);
        const q = pts.shift(); if (!q) { P.walking = false; anim("idle"); return res(true); }
        const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy);
        if (d < 3) return next();
        P.walking = true;
        if (Math.abs(dx) > Math.abs(dy) * 0.9) anim("walk", dx < 0); else anim(dy > 0 ? "walkdown" : "walkup");
        const dur = Math.max(0.35, d / 72);
        petBox.style.transition = `left ${dur}s linear, top ${dur}s linear`;
        P.x = q.x; P.y = q.y; place();
        P.t = setTimeout(next, dur * 1000);
      };
      next();
    });
  }
  function stopWalk() {
    P.gen++; clearTimeout(P.t);
    const cs = getComputedStyle(petBox); P.x = parseFloat(cs.left); P.y = parseFloat(cs.top);
    petBox.style.transition = "none"; place(); P.walking = false;
  }
  const wait = (ms) => new Promise((r) => (P.t = setTimeout(r, ms)));
  function say(txt, ms) {
    const s = pe.querySelector(".pet-say"); if (!s) return;
    petBox.classList.toggle("edge-l", P.x < 130); petBox.classList.toggle("edge-r", P.x > field.clientWidth - 130);
    s.textContent = txt; s.style.whiteSpace = txt.length > 26 ? "normal" : "nowrap"; s.style.width = txt.length > 26 ? "13rem" : "";
    s.classList.remove("show"); void s.offsetWidth; s.style.animationDuration = (ms || 2000) + "ms"; s.classList.add("show");
  }
  function petCheer() {
    if (P.busy) return;
    stopWalk(); clearTimeout(P.loop);
    petReact(pe, true, true);
    P.loop = setTimeout(brain, 2300);
  }
  pe.onclick = (e) => {
    e.stopPropagation();
    if (P.busy) return;
    stopWalk(); clearTimeout(P.loop);
    const a = pick(["wave", "love", "hop", "dance"]); anim(a);
    say(pick(["Hallo! 👋", "Schön hier!", "🌱🌱🌱", "Ich mag den Garten!", "Hihi!", "♡"]));
    for (let k = 0; k < 5; k++) { const h = document.createElement("span"); h.className = "pet-fx"; h.textContent = "❤"; h.style.setProperty("--dx", rnd(-3, 3) + "rem"); h.style.setProperty("--dy", -rnd(2.5, 5) + "rem"); h.style.animationDelay = k * 70 + "ms"; pe.appendChild(h); setTimeout(() => h.remove(), 1400); }
    P.loop = setTimeout(brain, 2600);
  };
  // Begleiter gießt ein Beet
  async function petWater(i) {
    P.busy = true; clearTimeout(P.loop);
    const s = soilPoint(i), r = rel(plotEls[i]);
    const target = nearestFree({ x: s.x, y: r.b + 40 });
    const ok = await walkTo(target);
    if (ok && G.plots[i].t && G.plots[i].g < 1) {
      const right = s.x >= P.x;
      anim("side", !right);
      const cx = P.x + (right ? 22 : -22), cy = P.y - ph() * 0.45;
      canPour(cx, cy, !right);
      setTimeout(() => waterArc(cx + (right ? 18 : -18), cy - 10, s.x, s.y, 8), 300);
      water(i, true);
      await wait(1300);
      anim("cheer"); await wait(1200);
    }
    P.busy = false; anim("idle"); P.loop = setTimeout(brain, 900);
  }
  async function brain() {
    clearTimeout(P.loop);
    if (P.busy || bg.classList.contains("open") && false) return;
    const night = nightAmt;
    const r = Math.random();
    if (G.giftIn <= 0) {
      G.giftIn = rnd(240, 420); P.busy = true;
      anim("gift"); await wait(6000);
      const n = Math.round(rnd(3, 8)); G.coins += n; hud(true); save();
      floatText(P.x, P.y - ph(), "+" + n); toast(`${petName} hat ein Geschenk für dich gefunden: ${n} Taler!`);
      anim("cheer"); await wait(1500); P.busy = false; anim("idle");
    } else if (night > 0.7 && r < 0.3) { anim("sleep"); await wait(9000); anim("yawn"); await wait(2500); }
    else if (night > 0.7 && r < 0.45) { await walkTo(randPoint()); anim("camp", P.x + pw() * 1.2 > field.clientWidth); await wait(10000); }
    else if (G.deco.includes("bank") && r < 0.6 && r > 0.48) {
      const b = decoPos("bank"); await walkTo(nearestFree({ x: b.x, y: b.y + 6 })); anim("yawn"); await wait(3000); anim("sleep"); await wait(6000);
    } else if (r < 0.72) { await walkTo(randPoint()); anim(pick(["idle", "look", "idle", "side"]), Math.random() < 0.5); await wait(rnd(1200, 3200)); }
    else { const a = pick(["look", "hop", "dance", "think", "yawn", "love", "wave"]); anim(a); await wait({ dance: 3800, yawn: 3000, think: 3500, love: 3000, hop: 2600, look: 3200 }[a] || 2200); }
    if (!P.busy) { anim("idle"); P.loop = setTimeout(brain, rnd(400, 1600)); }
  }

  // ---------- Schmetterlinge, Vögel, Blätter, Glühwürmchen ----------
  const BFLY = (c) => `<svg viewBox="0 0 30 24"><g class="bob"><g class="wing wl"><path d="M15 12 C9 0 0 2 2 9 C3 13 9 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C9 15 4 20 7 22 C10 24 14 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><g class="wing wr"><path d="M15 12 C21 0 30 2 28 9 C27 13 21 14 15 12Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/><path d="M15 13 C21 15 26 20 23 22 C20 24 16 18 15 13Z" fill="${c}" stroke="${LN}" stroke-width="1.2"/></g><ellipse cx="15" cy="13" rx="1.4" ry="5" fill="${LN}"/><path d="M15 8 q-2 -4 -4 -5 M15 8 q2 -4 4 -5" stroke="${LN}" stroke-width=".9" fill="none"/></g></svg>`;
  const bflies = [];
  function makeBfly(c) {
    const el = document.createElement("div"); el.className = "bfly"; el.innerHTML = BFLY(c); $("critters").appendChild(el);
    const b = { el, x: rnd(0.2, 0.8) * field.clientWidth, y: rnd(0.3, 0.7) * field.clientHeight };
    el.style.left = b.x + "px"; el.style.top = b.y + "px"; bflies.push(b); flutter(b);
  }
  function flutter(b) {
    if (reduce) return;
    const flowers = G.plots.map((p, i) => (p.t && p.g >= 1 && ["tulpe", "lavendel", "sonnenblume", "vergissmeinnicht", "erdbeere"].includes(p.t) ? i : -1)).filter((i) => i >= 0);
    let tx, ty, land = false;
    if (flowers.length && Math.random() < 0.45) { const i = pick(flowers), r = rel(plotEls[i].querySelector(".plants")); tx = r.l + rnd(0.2, 0.8) * r.w; ty = r.t + r.h * rnd(0.05, 0.35); land = true; }
    else { tx = rnd(0.05, 0.95) * field.clientWidth; ty = rnd(0.12, 0.85) * field.clientHeight; }
    const d = Math.hypot(tx - b.x, ty - b.y), dur = Math.max(1.5, d / 55);
    b.el.classList.remove("rest"); b.el.classList.toggle("flip", tx < b.x);
    b.el.style.transition = `left ${dur}s ease-in-out, top ${dur}s ease-in-out, opacity 2s`;
    b.x = tx; b.y = ty; b.el.style.left = tx + "px"; b.el.style.top = ty + "px";
    b.el.style.opacity = nightAmt > 0.6 ? 0 : 1;
    setTimeout(() => { if (land) b.el.classList.add("rest"); setTimeout(() => flutter(b), land ? rnd(3000, 6000) : rnd(200, 1500)); }, dur * 1000);
  }
  const BIRD = `<svg viewBox="0 0 30 26"><g class="bbody"><path d="M4 16 L0 13 L5 12Z" fill="#55647c" stroke="${LN}" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="15" cy="15" rx="10" ry="8" fill="#7d8ca5" stroke="${LN}" stroke-width="1.5"/><ellipse cx="17" cy="18" rx="6" ry="4" fill="#f6d3d3"/><circle cx="21" cy="11" r="1.3" fill="${LN}"/><path d="M25 12 L29 13.5 L25 15Z" fill="#f5c45f" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/><circle cx="20" cy="15" r="1.6" fill="#eeb6b7" opacity=".8"/></g><g class="bwing"><path d="M9 13 Q14 4 19 12 Q14 15 9 13Z" fill="#55647c" stroke="${LN}" stroke-width="1.2"/></g><path d="M13 23 v3 M17 23 v3" stroke="${LN}" stroke-width="1.2"/></svg>`;
  function birdVisit() {
    if (reduce || nightAmt > 0.6 || raining) return setTimeout(birdVisit, 20000);
    const W = field.clientWidth, fenceTop = rel(document.querySelector(".fence")).t + 6;
    let tx, ty;
    if (G.deco.includes("vogelhaus") && Math.random() < 0.6) { const p = decoPos("vogelhaus"), d = rel(decoEls.vogelhaus); tx = p.x + rnd(-6, 6); ty = d.t + d.h * 0.4; }
    else { tx = rnd(0.25, 0.9) * W; ty = fenceTop + 8; }
    const el = document.createElement("div"); el.className = "bird fly"; el.innerHTML = BIRD; $("critters").appendChild(el);
    const fromX = tx < W / 2 ? -40 : W + 40, left = fromX > tx;
    el.classList.toggle("flip", left);
    el.style.left = fromX + "px"; el.style.top = -20 + "px"; el.style.zIndex = 40;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = "left 2.2s ease-out, top 2.2s cubic-bezier(.3,.6,.4,1)"; el.style.left = tx + "px"; el.style.top = ty + "px"; }));
    setTimeout(() => { el.classList.remove("fly"); el.classList.add("peck"); }, 2250);
    const stay = rnd(6000, 11000);
    setTimeout(() => { el.classList.remove("peck"); el.classList.add("fly"); el.classList.toggle("flip", !left); el.style.transition = "left 2s ease-in, top 2s ease-in"; el.style.left = (left ? W + 40 : -40) + "px"; el.style.top = -30 + "px"; }, 2250 + stay);
    setTimeout(() => el.remove(), 4500 + stay);
    setTimeout(birdVisit, rnd(25000, 50000) * (G.deco.includes("vogelhaus") ? 0.6 : 1));
  }
  function leafFall() {
    if (!reduce) {
      const t = rel($("tree")), l = document.createElement("div"); l.className = "leaf";
      l.style.left = t.l + t.w * rnd(0.25, 0.7) + "px"; l.style.top = t.t + t.h * rnd(0.3, 0.5) + "px";
      if (Math.random() < 0.3) l.style.background = "#eeb6b7";
      $("critters").appendChild(l); setTimeout(() => l.remove(), 7200);
    }
    setTimeout(leafFall, rnd(9000, 20000));
  }
  $("fireflies").innerHTML = Array.from({ length: 12 }, (_, i) => `<i class="ffly" style="left:${5 + (i * 41) % 90}%;top:${30 + (i * 29) % 62}%;animation-delay:${-i * 0.8}s;animation-duration:${7 + (i % 4)}s"></i>`).join("");

  // ---------- Regen ----------
  let raining = false, rainLeft = 0;
  $("rain").innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 1.47) % 104}%;animation-duration:${0.55 + (i % 5) * 0.08}s;animation-delay:${-(i % 13) * 0.07}s"></i>`).join("");
  function startRain() {
    raining = true; rainLeft = 24; $("rain").classList.add("on"); renderAll();
    toast("Es regnet – alle Beete werden gegossen. ☔");
    if (!P.busy) { stopWalk(); clearTimeout(P.loop); anim("look"); P.loop = setTimeout(brain, 2500); }
  }
  function stopRain() {
    raining = false; $("rain").classList.remove("on");
    G.plots.forEach((p) => { if (p.t && p.g < 1) p.w = WATER; });
    renderAll();
    if (nightAmt < 0.4) { $("rainbow").classList.add("on"); setTimeout(() => $("rainbow").classList.remove("on"), 14000); }
  }

  // ---------- Tag und Nacht ----------
  const SKY = [
    [0.00, "#f3c9c4", "#f8e4d8", 0.3], [0.08, "#c9d3e3", "#f6dcd6", 0], [0.3, "#aebfd8", "#e9ecef", 0], [0.55, "#b8c3d8", "#f3dcd2", 0],
    [0.65, "#d99aa0", "#f4c6a8", 0.12], [0.73, "#6f6f92", "#c99aa3", 0.55], [0.8, "#2f3550", "#475469", 1], [0.95, "#2f3550", "#55647c", 1], [1, "#f3c9c4", "#f8e4d8", 0.3]
  ];
  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const mix = (a, b, t) => "rgb(" + hex(a).map((v, k) => Math.round(v + (hex(b)[k] - v) * t)).join(",") + ")";
  let nightAmt = 0;
  function sky() {
    const t = G.tod; let k = 0; while (SKY[k + 1][0] < t) k++;
    const a = SKY[k], b = SKY[k + 1], u = (t - a[0]) / (b[0] - a[0]);
    field.style.setProperty("--sky1", mix(a[1], b[1], u)); field.style.setProperty("--sky2", mix(a[2], b[2], u));
    nightAmt = a[3] + (b[3] - a[3]) * u;
    field.style.setProperty("--night", nightAmt.toFixed(3)); field.style.setProperty("--rain", raining ? 1 : 0);
    const su = (t - 0.02) / 0.7, sun = $("sun");
    if (su > 0 && su < 1) { sun.style.display = ""; sun.style.left = 6 + su * 88 + "%"; sun.style.top = 92 - Math.sin(Math.PI * su) * 70 + "%"; } else sun.style.display = "none";
    const mu = ((t - 0.72 + 1) % 1) / 0.32, moon = $("moon");
    if (mu > 0 && mu < 1) { moon.style.display = ""; moon.style.left = 8 + mu * 84 + "%"; moon.style.top = 88 - Math.sin(Math.PI * mu) * 62 + "%"; } else moon.style.display = "none";
  }

  // ---------- Spiel-Takt (läuft nur bei sichtbarer Seite) ----------
  let last = performance.now(), saveIn = 3, helpIn = 12;
  function tick() {
    const now = performance.now(), dt = Math.min(0.5, (now - last) / 1000); last = now;
    if (document.hidden) return;
    G.tod = (G.tod + dt / DAY) % 1; G.giftIn -= dt;
    if (!raining) { G.rainIn -= dt; if (G.rainIn <= 0) { G.rainIn = rnd(260, 420); startRain(); } }
    else if ((rainLeft -= dt) <= 0) stopRain();
    G.plots.forEach((p, i) => {
      if (!p.t || i >= G.open) return;
      if (p.g < 1 && (p.w > 0 || raining)) {
        const pl = plantById(p.t), st = stageOf(p.g), wasWet = p.w > 0;
        p.g = Math.min(1, p.g + dt / pl.grow);
        if (!raining) p.w = Math.max(0, p.w - dt);
        const ns = stageOf(p.g);
        if (ns !== st || (wasWet && p.w <= 0)) { renderPlot(i, ns !== st); if (ns === 4) { const s = soilPoint(i); sparks(s.x, s.y - 30, 8); } }
        else plotEls[i].querySelector(".pbar i").style.width = Math.round(p.g * 100) + "%";
      }
    });
    sky();
    if (level >= 2 && !P.busy && (helpIn -= dt) <= 0) {
      helpIn = rnd(14, 24);
      const dry = G.plots.map((p, i) => (p.t && p.g < 1 && p.w <= 0 && !raining && i < G.open ? i : -1)).filter((i) => i >= 0);
      if (dry.length) { stopWalk(); petWater(pick(dry)); }
    }
    if ((saveIn -= dt) <= 0) { saveIn = 3; save(); }
  }

  // ---------- Start ----------
  renderAll(); renderDecos(); hud(); sky();
  requestAnimationFrame(() => {
    const f = front(); P.x = field.clientWidth * 0.5; P.y = (f.y0 + f.y1) / 2; petBox.style.transition = "none"; place();
    anim("wave");
    if (!G.tips.planted) { setTimeout(() => say("Hallo! Tipp auf ein Beet und pflanz etwas.", 4200), 600); const e = G.plots.findIndex((p) => !p.t); if (e >= 0) plotEls[e].classList.add("hint"); }
    P.loop = setTimeout(brain, 2600);
    if (!reduce) { makeBfly("#eeb6b7"); setTimeout(() => makeBfly("#9fb8d6"), 3000); setTimeout(() => makeBfly("#f5d77d"), 7000); }
    setTimeout(birdVisit, 9000); setTimeout(leafFall, 5000);
  });
  setInterval(tick, 200);
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) save(); });
  addEventListener("pagehide", save);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { stopWalk(); const n = nearestFree({ x: P.x, y: P.y }); P.x = n.x; P.y = n.y; place(); renderDecos(); }, 200); });
  window.__garten = { G, save, startRain, setTod: (t) => { G.tod = t; sky(); }, renderAll, levelUp: () => levelUp(2, 3) };
})();
