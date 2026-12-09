// Spielerische Übungsarten: Ziehen & Ablegen (funktioniert mit Finger, Stift und Maus – Antippen geht auch)
//   luecke    – Elemente aus dem Mini-Periodensystem in die Lücken einer Strukturformel ziehen
//   namen     – den Namen aus Silben-Kärtchen zusammensetzen
//   sortieren – Moleküle in die Kisten „Aldehyd“ / „Keton“ werfen
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const shake = (el) => { el.classList.remove("g-shake"); void el.offsetWidth; el.classList.add("g-shake"); };

  // ---------- Ziehen & Ablegen (mit Tipp-Alternative) ----------
  function dragKit(root, { onDrop, canDrag }) {
    let sel = null;
    const clearSel = () => { if (sel) sel.classList.remove("g-sel"); sel = null; root.classList.remove("g-picking"); };
    root.addEventListener("pointerdown", (e) => {
      const t = e.target.closest("[data-tile]");
      if (!t || !root.contains(t) || (canDrag && !canDrag(t))) return;
      e.preventDefault();
      const r = t.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
      let ghost = null, over = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        if (!ghost) {
          clearSel();
          ghost = t.cloneNode(true); ghost.classList.add("g-ghost");
          ghost.style.width = r.width + "px"; ghost.style.height = r.height + "px";
          document.body.appendChild(ghost); t.classList.add("g-lift");
        }
        ghost.style.transform = `translate(${ev.clientX - r.width / 2}px, ${ev.clientY - r.height / 2}px) rotate(-4deg) scale(1.08)`;
        ghost.style.visibility = "hidden";
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        ghost.style.visibility = "";
        const d = under && under.closest("[data-drop]");
        const nd = d && root.contains(d) ? d : null;
        if (nd !== over) { if (over) over.classList.remove("g-over"); over = nd; if (over) over.classList.add("g-over"); }
      };
      const up = () => {
        removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
        t.classList.remove("g-lift");
        if (over) over.classList.remove("g-over");
        if (ghost) { ghost.remove(); if (over) onDrop(t, over); return; }
        // Antippen: auswählen, danach Ziel antippen
        if (sel === t) return clearSel();
        clearSel(); sel = t; t.classList.add("g-sel"); root.classList.add("g-picking");
      };
      addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    });
    root.addEventListener("click", (e) => {
      const d = e.target.closest("[data-drop]");
      if (sel && d && root.contains(d) && !e.target.closest("[data-tile]")) { const t = sel; clearSel(); onDrop(t, d); }
    });
    return { clearSel };
  }

  // ---------- Mini-Periodensystem ----------
  const PSE = [
    ["H", 1, 1, "nm"], ["He", 1, 8, "ed"],
    ["Li", 2, 1, "am"], ["Be", 2, 2, "ea"], ["B", 2, 3, "hm"], ["C", 2, 4, "nm"], ["N", 2, 5, "nm"], ["O", 2, 6, "nm"], ["F", 2, 7, "ha"], ["Ne", 2, 8, "ed"],
    ["Na", 3, 1, "am"], ["Mg", 3, 2, "ea"], ["Al", 3, 3, "me"], ["Si", 3, 4, "hm"], ["P", 3, 5, "nm"], ["S", 3, 6, "nm"], ["Cl", 3, 7, "ha"], ["Ar", 3, 8, "ed"]
  ];
  const NR = { H: 1, He: 2, Li: 3, Be: 4, B: 5, C: 6, N: 7, O: 8, F: 9, Ne: 10, Na: 11, Mg: 12, Al: 13, Si: 14, P: 15, S: 16, Cl: 17, Ar: 18 };

  // a.formel: Zeilen aus Zellen; Zelle = Text oder { slot: "O" }
  function luecke(el, a, done) {
    let mistakes = 0;
    const cols = Math.max(...a.formel.map((r) => r.length));
    el.innerHTML = `<div class="g-wrap g-luecke">
      <div class="g-formel" style="grid-template-columns:repeat(${cols},auto)">${a.formel.map((row) => row.concat(Array(cols - row.length).fill(" ")).map((c) =>
        typeof c === "object" ? `<span class="g-slot" data-drop data-want="${esc(c.slot)}"></span>` : `<span class="g-cell">${esc(c).replace(/ /g, "&nbsp;")}</span>`).join("")).join("")}</div>
      <div class="g-pse">${PSE.map(([s, r, c, k]) => `<span class="g-el k-${k}" data-tile data-v="${s}" style="grid-row:${r};grid-column:${c}"><small>${NR[s]}</small>${s}</span>`).join("")}</div>
      <p class="g-hint">Zieh die Elemente aus dem Periodensystem in die Lücken – oder tipp erst ein Element und dann die Lücke an.</p></div>`;
    const slots = [...el.querySelectorAll(".g-slot")];
    dragKit(el, {
      onDrop(t, d) {
        if (!d.classList.contains("g-slot") || d.classList.contains("g-done")) return;
        const v = t.dataset.v;
        d.textContent = v;
        if (v === d.dataset.want) { d.classList.add("g-done", "g-pop"); if (slots.every((s) => s.classList.contains("g-done"))) setTimeout(() => done(mistakes === 0, mistakes), 450); }
        else { mistakes++; d.classList.add("g-bad"); shake(d); setTimeout(() => { d.textContent = ""; d.classList.remove("g-bad"); }, 650); }
      }
    });
  }

  // a.loesung: ["Prop", "an", "al"], a.extra: Ablenker, a.formel: Text der Strukturformel
  function namen(el, a, done) {
    let mistakes = 0;
    const tiles = shuffle(a.loesung.concat(a.extra || []));
    el.innerHTML = `<div class="g-wrap g-namen">
      <div class="g-struct">${esc(a.formel)}</div>
      <div class="g-slots">${a.loesung.map((_, i) => `<span class="g-slot wide" data-drop data-i="${i}"></span>`).join("")}</div>
      <div class="g-tiles">${tiles.map((x, i) => `<span class="g-tile" data-tile data-v="${esc(x)}" data-k="${i}">${esc(x)}</span>`).join("")}</div>
      <p class="g-hint">Zieh die Silben in die Kästchen – oder tipp sie der Reihe nach an. Antippen eines Kästchens nimmt die Silbe wieder raus.</p></div>`;
    const slots = [...el.querySelectorAll(".g-slot")];
    const put = (t, d) => {
      if (d.dataset.k) { const old = el.querySelector(`.g-tile[data-k="${d.dataset.k}"]`); if (old) old.classList.remove("g-used"); }
      d.textContent = t.dataset.v; d.dataset.k = t.dataset.k; d.classList.add("g-filled", "g-pop"); setTimeout(() => d.classList.remove("g-pop"), 300);
      t.classList.add("g-used");
      if (slots.every((s) => s.dataset.k)) check();
    };
    const take = (d) => { const old = el.querySelector(`.g-tile[data-k="${d.dataset.k}"]`); if (old) old.classList.remove("g-used"); d.textContent = ""; delete d.dataset.k; d.classList.remove("g-filled", "g-bad"); };
    function check() {
      const wrong = slots.filter((s, i) => s.textContent !== a.loesung[i]);
      if (!wrong.length) { slots.forEach((s) => s.classList.add("g-done")); el.querySelector(".g-struct").classList.add("g-win"); el.querySelector(".g-slots").insertAdjacentHTML("afterend", `<div class="g-name">${esc(a.loesung.join(""))}</div>`); return setTimeout(() => done(mistakes === 0, mistakes), 500); }
      mistakes++;
      wrong.forEach((s) => { s.classList.add("g-bad"); shake(s); });
      setTimeout(() => wrong.forEach(take), 700);
    }
    const kit = dragKit(el, {
      canDrag: (t) => !t.classList.contains("g-used"),
      onDrop(t, d) { if (d.classList.contains("g-slot") && !d.classList.contains("g-done")) put(t, d); }
    });
    // Antippen einer Silbe ohne Ziel → ins nächste freie Kästchen; Antippen eines Kästchens → leeren
    el.addEventListener("click", (e) => {
      const s = e.target.closest(".g-slot");
      if (s && s.dataset.k && !s.classList.contains("g-done") && !el.classList.contains("g-picking")) return take(s);
      const t = e.target.closest(".g-tile.g-sel");
      if (t) { const free = slots.find((x) => !x.dataset.k); if (free) { kit.clearSel(); put(t, free); } }
    });
  }

  // a.karten: [{ f: "CH₃–CHO", n: "Ethanal", z: "aldehyd" }, …]
  function sortieren(el, a, done) {
    let mistakes = 0, left = a.karten.length;
    el.innerHTML = `<div class="g-wrap g-sort">
      <div class="g-cards">${shuffle(a.karten).map((k, i) => `<span class="g-card" data-tile data-z="${k.z}"><b>${esc(k.f)}</b><small>${esc(k.n)}</small></span>`).join("")}</div>
      <div class="g-bins"><div class="g-bin b-al" data-drop data-z="aldehyd"><span class="g-binlbl">Aldehyd<small>–CHO am Kettenende</small></span><div class="g-in"></div></div>
        <div class="g-bin b-ke" data-drop data-z="keton"><span class="g-binlbl">Keton<small>C=O in der Kette</small></span><div class="g-in"></div></div></div>
      <p class="g-hint">Wirf jedes Molekül in die richtige Kiste – ziehen oder erst Karte, dann Kiste antippen.</p></div>`;
    dragKit(el, {
      canDrag: (t) => !t.classList.contains("g-sorted"),
      onDrop(t, d) {
        if (!d.classList.contains("g-bin")) return;
        if (t.dataset.z === d.dataset.z) {
          t.classList.add("g-sorted"); d.querySelector(".g-in").appendChild(t); t.classList.add("g-pop");
          d.classList.add("g-yes"); setTimeout(() => d.classList.remove("g-yes"), 500);
          if (--left === 0) setTimeout(() => done(mistakes === 0, mistakes), 500);
        } else { mistakes++; shake(t); d.classList.add("g-no"); setTimeout(() => d.classList.remove("g-no"), 500); }
      }
    });
  }

  window.MINIGAMES = { luecke, namen, sortieren };
})();
