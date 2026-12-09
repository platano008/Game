// Verschlüsselt die Quizfragen für die Seite /leiten/.
// Aufruf:  PASSWORT="..." node tools/verschluesseln.mjs pfad/zu/fragen.json
// Die unverschlüsselte fragen.json NIE ins Repo hochladen!
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";

const [, , file] = process.argv;
const pw = process.env.PASSWORT;
if (!file || !pw) { console.error('Aufruf: PASSWORT="..." node tools/verschluesseln.mjs fragen.json'); process.exit(1); }

const quiz = JSON.parse(readFileSync(file, "utf8"));
const themen = quiz.themen || [{ thema: "Quiz", fragen: quiz.fragen }];
let count = 0;
for (const t of themen) {
  if (!t.thema || !Array.isArray(t.fragen) || !t.fragen.length) throw new Error("Jedes Thema braucht thema und fragen.");
  for (const [i, q] of t.fragen.entries()) {
    if (!q.frage || !Array.isArray(q.antworten) || q.antworten.length !== 4 || !(q.richtig >= 0 && q.richtig < 4))
      throw new Error(`${t.thema}, Frage ${i + 1} ist unvollständig (frage, 4 antworten, richtig 0–3).`);
    count++;
  }
}
const iter = 250000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(quiz)));
const b64 = (u) => Buffer.from(u).toString("base64");
writeFileSync(new URL("../leiten/fragen.enc.js", import.meta.url),
  `// Verschlüsselte Quizfragen – nur mit dem Passwort lesbar.\nwindow.QUIZ_ENC = ${JSON.stringify({ iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) })};\n`);
console.log(`OK: ${themen.length} Themen, ${count} Fragen verschlüsselt -> leiten/fragen.enc.js`);
