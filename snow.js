// Schneefall über den ganzen Bildschirm (Klicks gehen durch). In Übungen, Test und Quiz (.game) aus.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.className = "snow";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50;transition:opacity .6s";
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1, flakes = [], on = true, raf = 0, last = 0;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(30, (W * H) / 14000)));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }
  function make(anyY) {
    const big = Math.random() < 0.22;
    return {
      x: Math.random() * W, y: anyY ? Math.random() * H : -10,
      r: big ? 4.2 + Math.random() * 2.4 : 2.2 + Math.random() * 2,
      star: big && Math.random() < 0.7,
      vy: 18 + Math.random() * 26, sway: 10 + Math.random() * 18, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 0.9,
      a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.6, o: 0.8 + Math.random() * 0.2
    };
  }
  function draw(f) {
    ctx.globalAlpha = f.o;
    if (f.star) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a);
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(85,100,124,.5)"; ctx.lineWidth = 3.4; arms(f.r * 1.5);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.7; arms(f.r * 1.5);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fillStyle = "#fff"; ctx.fill();
      ctx.lineWidth = 1.1; ctx.strokeStyle = "rgba(85,100,124,.45)"; ctx.stroke();
    }
  }
  function arms(r) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); }
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), k = r * 0.6, b = r * 0.28;
      ctx.moveTo(c * k, s * k); ctx.lineTo(c * k + Math.cos(a + 0.8) * b, s * k + Math.sin(a + 0.8) * b);
      ctx.moveTo(c * k, s * k); ctx.lineTo(c * k + Math.cos(a - 0.8) * b, s * k + Math.sin(a - 0.8) * b); }
    ctx.stroke();
  }
  function frame(t) {
    raf = 0;
    if (!on) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.ph += f.sp * dt; f.y += f.vy * dt; f.a += f.va * dt;
      const x = f.x + Math.sin(f.ph) * f.sway * 0.5;
      if (f.y - f.r * 2 > H) Object.assign(f, make(false));
      const ox = f.x; f.x = x; draw(f); f.x = ox;
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  function set(v) {
    if (v === on) return;
    on = v; cv.style.opacity = v ? "1" : "0";
    if (v && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function start() {
    document.body.appendChild(cv);
    size(); addEventListener("resize", size);
    raf = requestAnimationFrame(frame);
    const check = () => set(!document.querySelector(".game"));
    new MutationObserver(check).observe(document.body, { childList: true, subtree: true });
    check();
    document.addEventListener("visibilitychange", () => set(!document.hidden && !document.querySelector(".game")));
  }
  window.snowfall = { set };
  if (document.body) start(); else addEventListener("DOMContentLoaded", start);
})();
