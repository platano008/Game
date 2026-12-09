// Verbindung zwischen Beamer (Host) und Handys (Spieler).
// Normal: PeerJS (WebRTC). Testmodus mit ?local=1: BroadcastChannel (mehrere Tabs im selben Browser).

const PEER_PREFIX = "game-pw-";
const PEER_OPTS = {
  config: {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:global.stun.twilio.com:3478" },
      {
        urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turns:openrelay.metered.ca:443?transport=tcp"],
        username: "openrelayproject",
        credential: "openrelayproject"
      }
    ]
  }
};
const LOCAL_MODE = new URLSearchParams(location.search).has("local");

function makeConn(sendFn) {
  return { send: sendFn, _on: {}, on(ev, f) { this._on[ev] = f; }, emit(ev, d) { if (this._on[ev]) this._on[ev](d); } };
}

// ---------- HOST ----------
function hostListen(code, h) {
  if (LOCAL_MODE) {
    const bc = new BroadcastChannel("game-rz-" + code);
    const conns = {};
    bc.onmessage = (e) => {
      const m = e.data;
      if (m.to !== "host") return;
      if (m.type === "open") {
        const c = makeConn((d) => bc.postMessage({ to: m.from, from: "host", type: "data", data: d }));
        conns[m.from] = c;
        bc.postMessage({ to: m.from, from: "host", type: "open" });
        h.join(c);
        return;
      }
      const c = conns[m.from];
      if (!c) return;
      if (m.type === "data") c.emit("data", m.data);
      if (m.type === "close") c.emit("close");
    };
    setTimeout(() => h.ready(code), 0);
    return;
  }
  if (typeof Peer === "undefined") { h.error({ type: "no-peerjs" }); return; }
  const peer = new Peer(PEER_PREFIX + code, PEER_OPTS);
  peer.on("open", () => h.ready(code));
  peer.on("error", (e) => h.error(e, peer));
  peer.on("disconnected", () => { try { peer.reconnect(); } catch (e) {} });
  peer.on("connection", (conn) => {
    const c = makeConn((d) => { try { conn.send(d); } catch (e) {} });
    conn.on("open", () => h.join(c));
    conn.on("data", (d) => c.emit("data", d));
    conn.on("close", () => c.emit("close"));
    conn.on("error", () => c.emit("close"));
  });
}

// ---------- SPIELER ----------
function joinHost(code, h) {
  if (LOCAL_MODE) {
    const id = "p" + Math.random().toString(36).slice(2, 9);
    const bc = new BroadcastChannel("game-rz-" + code);
    const c = makeConn((d) => bc.postMessage({ to: "host", from: id, type: "data", data: d }));
    let opened = false;
    bc.onmessage = (e) => {
      const m = e.data;
      if (m.to !== id) return;
      if (m.type === "open") { opened = true; h.open(c); }
      else if (m.type === "data") c.emit("data", m.data);
    };
    bc.postMessage({ to: "host", from: id, type: "open" });
    window.addEventListener("beforeunload", () => bc.postMessage({ to: "host", from: id, type: "close" }));
    setTimeout(() => { if (!opened) h.error({ type: "peer-unavailable" }); }, 2500);
    return { close() { bc.postMessage({ to: "host", from: id, type: "close" }); bc.close(); } };
  }
  if (typeof Peer === "undefined") { h.error({ type: "no-peerjs" }); return { close() {} }; }
  const peer = new Peer(undefined, PEER_OPTS);
  let opened = false;
  peer.on("open", () => {
    const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
    const c = makeConn((d) => { try { conn.send(d); } catch (e) {} });
    conn.on("open", () => { opened = true; h.open(c); });
    conn.on("data", (d) => c.emit("data", d));
    conn.on("close", () => c.emit("close"));
    conn.on("error", () => c.emit("close"));
  });
  peer.on("error", (e) => { if (!opened) h.error(e); });
  let closed = false;
  setTimeout(() => { if (!opened && !closed) h.error({ type: "timeout" }); }, 15000);
  return { close() { closed = true; try { peer.destroy(); } catch (e) {} } };
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

const ANSWER_TAGS = [
  { sym: "H", cls: "a0" },
  { sym: "C", cls: "a1" },
  { sym: "N", cls: "a2" },
  { sym: "O", cls: "a3" }
];

// Quiz mit Themen in eine flache Fragenliste umwandeln.
function flattenQuiz(q) {
  const themen = q.themen || [{ thema: q.thema || "Quiz", lernzettel: "lernzettel.html", fragen: q.fragen }];
  const out = [];
  themen.forEach((t, ti) => t.fragen.forEach((f, fi) => out.push(Object.assign({}, f, {
    thema: t.thema, lernzettel: t.lernzettel || "lernzettel.html", ti, tCount: themen.length, tqi: fi, tTotal: t.fragen.length
  }))));
  return out;
}
