// Molekül-Baukasten: Atome aus dem Periodensystem ziehen, Bindungen bilden, Molekül prüfen.
(function () {
  const EL = {
    H: { ve: 1, max: 1, fill: "#f8f4f2", ink: "#29201b", name: "Wasserstoff" },
    C: { ve: 4, max: 4, fill: "#29201b", ink: "#eeb6b7", name: "Kohlenstoff" },
    N: { ve: 5, max: 3, fill: "#55647c", ink: "#ffffff", name: "Stickstoff" },
    O: { ve: 6, max: 2, fill: "#eeb6b7", ink: "#29201b", name: "Sauerstoff" }
  };
  const PSE = [
    ["H", "", "", "", "", "", "", "He"],
    ["Li", "Be", "B", "C", "N", "O", "F", "Ne"],
    ["Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar"]
  ];
  const GROUP_VE = [1, 2, 3, 4, 5, 6, 7, 8];
  const PREFIX = ["", "Meth", "Eth", "Prop", "But", "Pent", "Hex", "Hept", "Oct", "Non", "Dec"];
  const R = 23, L = 74, SNAP = 88;
  const deg = (a) => (a * 180) / Math.PI;
  const angDiff = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

  window.moleculeBuilder = function (root, opts) {
    opts = opts || {};
    const st = { atoms: [], bonds: [], nid: 1, drag: null, target: null, W: 400, H: 300 };
    root.innerHTML = `<div class="mb">
      <div class="mb-pse" aria-label="Periodensystem">
        <div class="mb-pse-title">Periodensystem</div>
        <div class="mb-grid">${PSE.map((row) => row.map((s, gi) => {
          if (!s) return `<span class="mb-gap"></span>`;
          const on = !!EL[s];
          return `<button type="button" class="mb-el ${on ? "on" : "off"}" data-el="${s}" ${on ? "" : "disabled"} title="${on ? EL[s].name : "Brauchst du hier nicht"}">
            <b>${s}</b><small>${s === "He" ? 2 : GROUP_VE[gi]} e⁻</small></button>`;
        }).join("")).join("")}</div>
        <div class="mb-trash">Hierher ziehen = löschen</div>
      </div>
      <div class="mb-canvas"><svg class="mb-svg"></svg>
        <div class="mb-hint">Zieh Atome aus dem Periodensystem.<br>Halte ein Atom an ein anderes → <b>Bindung</b>.<br>Tippe auf eine Bindung → <b>Doppelbindung</b>.</div>
      </div>
      <div class="mb-tools"><button type="button" class="btn ghost small" data-a="fill">Mit H auffüllen</button>
        <button type="button" class="btn ghost small" data-a="clear">Leeren</button></div>
    </div>`;
    const svg = root.querySelector(".mb-svg"), canvas = root.querySelector(".mb-canvas"), pse = root.querySelector(".mb-pse"), hint = root.querySelector(".mb-hint");

    // ---------- Modell ----------
    const atom = (id) => st.atoms.find((a) => a.id === id);
    const bondsOf = (id) => st.bonds.filter((b) => b.a === id || b.b === id);
    const used = (id) => bondsOf(id).reduce((s, b) => s + b.order, 0);
    const free = (a) => EL[a.el].max - used(a.id);
    const bondBetween = (x, y) => st.bonds.find((b) => (b.a === x && b.b === y) || (b.a === y && b.b === x));
    const other = (b, id) => (b.a === id ? b.b : b.a);
    function bondAngles(id) {
      const a = atom(id);
      return bondsOf(id).map((b) => { const o = atom(other(b, id)); return (deg(Math.atan2(o.y - a.y, o.x - a.x)) + 360) % 360; });
    }
    function bestAngle(id, wish) {
      const taken = bondAngles(id);
      let best = null, bestScore = Infinity;
      for (let t = 0; t < 360; t += 30) {
        const clear = taken.every((x) => angDiff(x, t) >= 55);
        if (!clear) continue;
        const score = wish == null ? -Math.min(180, ...taken.map((x) => angDiff(x, t))) : angDiff(t, wish);
        if (score < bestScore) { bestScore = score; best = t; }
      }
      return best == null ? (wish || 0) : best;
    }
    function clamp(a) { a.x = Math.max(R + 4, Math.min(st.W - R - 4, a.x)); a.y = Math.max(R + 4, Math.min(st.H - R - 4, a.y)); }
    function addAtom(el, x, y) { const a = { id: st.nid++, el, x, y }; st.atoms.push(a); clamp(a); hint.classList.add("gone"); return a; }
    function connect(a, t) {
      const ex = bondBetween(a.id, t.id);
      if (ex) { if (free(a) > 0 && free(t) > 0 && ex.order < 3) ex.order++; return; }
      if (free(a) < 1 || free(t) < 1) return;
      const wish = (deg(Math.atan2(a.y - t.y, a.x - t.x)) + 360) % 360;
      const ang = (bestAngle(t.id, wish) * Math.PI) / 180;
      const len = a.el === "H" || t.el === "H" ? L * 0.82 : L;
      a.x = t.x + Math.cos(ang) * len; a.y = t.y + Math.sin(ang) * len; clamp(a);
      st.bonds.push({ a: a.id, b: t.id, order: 1 });
    }
    function removeAtom(id) { st.atoms = st.atoms.filter((a) => a.id !== id); st.bonds = st.bonds.filter((b) => b.a !== id && b.b !== id); }
    function findTarget(x, y, selfId, newEl) {
      let best = null, bd = SNAP;
      for (const a of st.atoms) {
        if (a.id === selfId) continue;
        const d = Math.hypot(a.x - x, a.y - y);
        if (d >= bd) continue;
        const me = selfId ? atom(selfId) : { el: newEl, id: -1 };
        const meFree = selfId ? free(me) : EL[newEl].max;
        const ex = selfId ? bondBetween(selfId, a.id) : null;
        if (free(a) < 1 || meFree < 1 || (ex && ex.order >= 3)) continue;
        best = a; bd = d;
      }
      return best;
    }

    // ---------- Zeichnen ----------
    function render() {
      let s = "";
      for (const b of st.bonds) {
        const A = atom(b.a), B = atom(b.b);
        const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
        const offs = b.order === 1 ? [0] : b.order === 2 ? [-4.5, 4.5] : [-7, 0, 7];
        s += `<g class="mb-bond" data-b="${b.a}-${b.b}"><line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="hit"/>`;
        for (const o of offs) s += `<line x1="${A.x + nx * o}" y1="${A.y + ny * o}" x2="${B.x + nx * o}" y2="${B.y + ny * o}" class="ln"/>`;
        s += `</g>`;
      }
      if (st.drag && st.target) {
        const t = st.target, p = st.drag.pos;
        if (p) s += `<line x1="${t.x}" y1="${t.y}" x2="${p.x}" y2="${p.y}" class="mb-preview"/>`;
        s += `<circle cx="${t.x}" cy="${t.y}" r="${R + 9}" class="mb-target"/>`;
      }
      for (const a of st.atoms) {
        const e = EL[a.el], ang = bondAngles(a.id), fe = e.ve - used(a.id);
        s += `<g class="mb-atom" data-id="${a.id}"><circle cx="${a.x}" cy="${a.y}" r="${R}" fill="${e.fill}" class="body"/>
          <text x="${a.x}" y="${a.y}" fill="${e.ink}">${a.el}</text>`;
        if (fe > 0) {
          // Lewis-Schreibweise: ungepaarte Elektronen = freie Bindungen, Rest als freie Elektronenpaare
          const unpaired = Math.max(0, Math.min(fe, e.max - used(a.id))), pairs = Math.max(0, (fe - unpaired) >> 1);
          const need = unpaired + pairs;
          let rot = 0, bestMin = -1;
          for (let r = 0; r < 90; r += 15) { const m = Math.min(180, ...ang.map((x) => Math.min(...[0, 90, 180, 270].map((q) => angDiff(x, q + r))))); if (m > bestMin) { bestMin = m; rot = r; } }
          const cand = [];
          for (let q = 0; q < 360; q += 45) cand.push((q + rot) % 360);
          const dist = (q) => Math.min(180, ...ang.map((x) => angDiff(x, q)));
          cand.sort((p, q) => dist(q) - dist(p) || (p % 90) - (q % 90));
          const picked = [];
          for (const q of cand) { if (picked.length >= need) break; if (picked.every((x) => angDiff(x, q) >= 80)) picked.push(q); }
          for (const q of cand) { if (picked.length >= need) break; if (!picked.includes(q)) picked.push(q); }
          picked.forEach((q, k) => {
            const t = (q * Math.PI) / 180, cx = a.x + Math.cos(t) * (R + 8), cy = a.y + Math.sin(t) * (R + 8), px = -Math.sin(t), py = Math.cos(t);
            if (k < pairs) s += `<circle cx="${cx + px * 4}" cy="${cy + py * 4}" r="3" class="e"/><circle cx="${cx - px * 4}" cy="${cy - py * 4}" r="3" class="e"/>`;
            else s += `<circle cx="${cx}" cy="${cy}" r="3.4" class="e single"/>`;
          });
        }
        s += `</g>`;
      }
      if (st.drag && st.drag.type === "new" && st.drag.pos && st.drag.inCanvas) {
        const e = EL[st.drag.el], p = st.drag.pos;
        s += `<g class="mb-ghost"><circle cx="${p.x}" cy="${p.y}" r="${R}" fill="${e.fill}"/><text x="${p.x}" y="${p.y}" fill="${e.ink}">${st.drag.el}</text></g>`;
      }
      svg.innerHTML = s;
    }
    function fit() {
      const r = canvas.getBoundingClientRect();
      st.W = Math.max(200, r.width); st.H = Math.max(160, r.height);
      svg.setAttribute("viewBox", `0 0 ${st.W} ${st.H}`);
      st.atoms.forEach(clamp);
      render();
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
    fit();

    // ---------- Ziehen ----------
    const local = (ev) => { const r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top, inside: ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom }; };
    const overPse = (ev) => { const r = pse.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; };
    let ghostEl = null;
    function start(ev, d) {
      ev.preventDefault();
      st.drag = Object.assign({ sx: ev.clientX, sy: ev.clientY, moved: false }, d);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    }
    function move(ev) {
      const d = st.drag; if (!d) return;
      if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 6) d.moved = true;
      const p = local(ev);
      d.pos = p; d.inCanvas = p.inside;
      if (d.type === "new") {
        if (!ghostEl) { ghostEl = document.createElement("div"); ghostEl.className = "mb-float"; ghostEl.textContent = d.el; ghostEl.style.background = EL[d.el].fill; ghostEl.style.color = EL[d.el].ink; document.body.appendChild(ghostEl); }
        ghostEl.style.left = ev.clientX + "px"; ghostEl.style.top = ev.clientY + "px";
        ghostEl.style.opacity = p.inside ? 0 : 1;
        st.target = p.inside ? findTarget(p.x, p.y, null, d.el) : null;
      } else if (d.type === "move" && d.moved) {
        const a = atom(d.id); a.x = p.x; a.y = p.y; clamp(a);
        st.target = findTarget(a.x, a.y, a.id);
        root.classList.toggle("mb-del", overPse(ev));
      }
      render();
    }
    function up(ev) {
      const d = st.drag; st.drag = null;
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      if (ghostEl) { ghostEl.remove(); ghostEl = null; }
      root.classList.remove("mb-del");
      const p = local(ev);
      if (d.type === "new" && p.inside) {
        const t = findTarget(p.x, p.y, null, d.el);
        const a = addAtom(d.el, p.x, p.y);
        if (t) connect(a, t);
      } else if (d.type === "move") {
        if (d.moved && overPse(ev)) removeAtom(d.id);
        else if (d.moved) { const a = atom(d.id), t = findTarget(a.x, a.y, a.id); if (t) connect(a, t); }
      } else if (d.type === "bond" && !d.moved) {
        const b = st.bonds.find((x) => x.a === d.a && x.b === d.b);
        if (b) { const A = atom(b.a), B = atom(b.b); if (b.order < 3 && free(A) > 0 && free(B) > 0) b.order++; else st.bonds = st.bonds.filter((x) => x !== b); }
      }
      st.target = null;
      render();
      opts.onChange && opts.onChange();
    }
    root.querySelectorAll(".mb-el.on").forEach((b) => b.addEventListener("pointerdown", (ev) => start(ev, { type: "new", el: b.dataset.el })));
    svg.addEventListener("pointerdown", (ev) => {
      const g = ev.target.closest(".mb-atom"), bg = ev.target.closest(".mb-bond");
      if (g) start(ev, { type: "move", id: +g.dataset.id });
      else if (bg) { const [a, b] = bg.dataset.b.split("-").map(Number); start(ev, { type: "bond", a, b }); }
    });
    root.querySelector('[data-a="fill"]').onclick = () => {
      for (const a of [...st.atoms]) {
        if (a.el === "H") continue;
        while (free(a) > 0) { const h = addAtom("H", a.x, a.y); connect(h, a); }
      }
      render(); opts.onChange && opts.onChange();
    };
    root.querySelector('[data-a="clear"]').onclick = () => { st.atoms = []; st.bonds = []; hint.classList.remove("gone"); render(); opts.onChange && opts.onChange(); };

    // ---------- Prüfen ----------
    function analyse() {
      const as = st.atoms;
      if (!as.length) return { kind: null, msg: "Noch leer – zieh Atome aus dem Periodensystem." };
      const seen = new Set([as[0].id]), stack = [as[0].id];
      while (stack.length) { const id = stack.pop(); bondsOf(id).forEach((b) => { const o = other(b, id); if (!seen.has(o)) { seen.add(o); stack.push(o); } }); }
      if (seen.size !== as.length) return { kind: null, msg: "Alle Atome müssen zu einem Molekül verbunden sein." };
      const open = as.find((a) => free(a) > 0);
      if (open) { const n = free(open); return { kind: null, msg: `Noch nicht fertig: Ein ${EL[open.el].name}-Atom (${open.el}) braucht noch ${n} Bindung${n > 1 ? "en" : ""}. Tipp: „Mit H auffüllen“.` }; }
      const nb = (id) => bondsOf(id).map((b) => ({ at: atom(other(b, id)), order: b.order }));
      const carbonyl = as.filter((a) => a.el === "C" && nb(a.id).some((x) => x.at.el === "O" && x.order === 2));
      if (!carbonyl.length) return { kind: "none", msg: "Da fehlt die C=O-Doppelbindung (Carbonylgruppe). Tippe auf eine C–O-Bindung, um eine Doppelbindung zu machen." };
      const kinds = carbonyl.map((c) => {
        const ns = nb(c.id).filter((x) => !(x.at.el === "O" && x.order === 2));
        const nC = ns.filter((x) => x.at.el === "C").length, nH = ns.filter((x) => x.at.el === "H").length;
        const nO = ns.filter((x) => x.at.el === "O").length, nN = ns.filter((x) => x.at.el === "N").length;
        if (nO) return "carbonsäure";
        if (nN) return "amid";
        if (nH >= 1) return "aldehyd";
        if (nC === 2) return "keton";
        return "other";
      });
      const kind = kinds.includes(opts.target) ? opts.target : kinds[0];
      return { kind, name: nameOf(kind, carbonyl.find((c, i) => kinds[i] === kind)) };
    }
    function nameOf(kind, c) {
      if (!c || (kind !== "aldehyd" && kind !== "keton")) return null;
      const as = st.atoms, Cs = as.filter((a) => a.el === "C"), Os = as.filter((a) => a.el === "O");
      if (Os.length !== 1 || as.some((a) => a.el === "N")) return null;
      const cn = (id) => bondsOf(id).map((b) => atom(other(b, id))).filter((x) => x.el === "C");
      if (Cs.some((x) => cn(x.id).length > 2)) return null; // verzweigt
      const n = Cs.length; if (n > 10) return null;
      if (kind === "aldehyd") return PREFIX[n] + "anal";
      // Position des C=O vom näheren Ende
      const ends = Cs.filter((x) => cn(x.id).length <= 1);
      if (!ends.length) return null;
      const walk = (start) => { const order = [start]; let prev = null, cur = start; while (true) { const nx = cn(cur.id).find((x) => x !== prev); if (!nx) break; prev = cur; cur = nx; order.push(cur); } return order; };
      const chain = walk(ends[0]);
      let pos = chain.indexOf(c) + 1; pos = Math.min(pos, n + 1 - pos);
      if (n <= 4) return PREFIX[n] + "anon";
      return `${PREFIX[n]}an-${pos}-on`;
    }
    return {
      check() {
        const r = analyse();
        const label = { aldehyd: "ein Aldehyd", keton: "ein Keton", "carbonsäure": "eine Carbonsäure", amid: "ein Amid", other: "keine bekannte Stoffklasse", none: "noch kein Aldehyd oder Keton" };
        if (!r.kind) return { ok: false, msg: r.msg };
        if (r.kind === opts.target) return { ok: true, msg: (r.name ? r.name + " – " : "") + "richtig, das ist " + label[r.kind] + "!" };
        if (r.kind === "none") return { ok: false, msg: r.msg };
        const tip = opts.target === "aldehyd" ? "Beim Aldehyd hat das C-Atom mit C=O noch ein H-Atom." : "Beim Keton sitzt das C=O zwischen zwei C-Atomen.";
        return { ok: false, msg: `Das ist ${label[r.kind]}${r.name ? " (" + r.name + ")" : ""}, aber gesucht ist ${label[opts.target]}. ${tip}` };
      },
      count: () => st.atoms.length,
      _state: st
    };
  };
})();
