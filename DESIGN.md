# Design-Code für die Welt

Diese Regeln gelten für jede Änderung an der Karte, den Figuren und allem, was darauf steht.
Vorbild ist die gezeichnete Stube in Schrägansicht (IMG_5739): ruhige Pastellfarben, braune Linien, die überall gleich dick sind, Details nur angedeutet.

Nach jeder Änderung `python3 tests/check.py` laufen lassen (Karte), dazu `tests/det.py` (Karte bleibt gleich) und Bilder anschauen.

## 1. Linien

- **Gleiche Dicke überall**, gemessen in Weltpixeln, egal wie groß eine Zeichnung skaliert ist:
  - Umrisse: **2,0 px**, Farbe `#6a4a3a`.
  - Detaillinien (Bretter, Fugen, Holzmaserung, Falten): **1,35 px**, heller `#8f6d58`.
- Das macht `lineStyle()` in `welt.js` automatisch beim Zeichnen. Neue Zeichnungen deshalb einfach mit der Linienfarbe `LN` zeichnen und keine Dicken von Hand ausgleichen.
- Figuren (`pets.js`) bekommen in der Welt `PET_LINE`, damit ihre Umrisse genauso dick sind wie die Karte.
- Inseln und Terrasse im Boden: Umriss 2,0–2,4 px, keine dickeren Ränder.

## 2. Zeichenstil: wie von Hand

- Detaillinien hören vor dem Rand auf (an beiden Enden offen), sie sind nur angedeutet.
- Umrisse haben zwei kleine Lücken, wie bei einem Strich mit dem Stift.
- Flächen sind flach gefüllt, ohne Verläufe. Schrägansicht: oben hell, linke Seite mittel, rechte Seite dunkel.
- Holz bekommt Bretter mit versetzten Fugen und kleine Nagelpunkte.
- Farben gehen durch `TONE()`: etwas weniger Sättigung, etwas heller, leicht warm. Keine knalligen Farben dazumalen.
- Wenig Kleinkram auf dem Boden. Lieber wenige, gut gesetzte Details.

## 3. Ebenen (was ist vorne, was hinten)

- Jedes Ding hat einen **Fußpunkt**: der Punkt, an dem es den Boden berührt. Die Zeichnung muss mit ihrer Unterkante genau dort enden (Baumstamm, Füße, Pfosten).
  - Keine CSS-Regel darf die Zeichnung im Sprite verschieben. (Fehler gefunden: `.tree` aus `garten.css` hat Bäume um ihre ganze Höhe nach unten gerückt.)
- Dinge in Vorderansicht (Bäume, Tiere, Blumen, Figur): weiter unten auf dem Bildschirm heißt weiter vorne.
- Feste Dinge in Schrägansicht (Haus, Schuppen, Beete, Steine …) sind Kisten mit Grundfläche. Etwas steht davor, wenn es **vor einer der beiden vorderen Seiten** steht (`inFront()`), sonst dahinter. Das gilt für die Figur, Tiere und alles Feste. Erledigt `depthZ()`.
- Was sich bewegt (Figur, Tiere), wechselt die Ebene laufend während der Bewegung, nicht erst am Ziel.
- Flaches am Boden (Picknickdecke, Seerosen, Brücken, Trittsteine) liegt immer unter allem anderen.

## 4. Untergrund

- Alles Landige steht auf Land, mit Abstand zum Ufer (Bäume mindestens 14 px Stamm-Abstand). Im Wasser stehen nur Schilf, Seerosen, Boote, Enten, Treibholz, Trittsteine.
- Aufgesetzte Teile sitzen fest: der Schornstein steckt im Dach, Blumenkästen hängen am Fenster, nichts schwebt.

## 5. Wege und Brücken freihalten

- Auf und vor Brücken steht nichts, was sie verdeckt oder blockiert. Bäume halten mindestens 90 px Abstand zur Brücke, und kein Baum steht so davor, dass seine Krone die Brücke verdeckt.
- Ausnahmen mit Absicht: Tor, Schild, Laternen, Dornenhecke (das ist das Rätsel).
- Wege bleiben begehbar. Feste Dinge stehen nicht auf dem Weg oder dicht an einem Hauseingang.

## 6. Platz

- Feste Dinge überlappen sich nicht (Kisten, Bäume, Steine, Büsche). Zufällig verteilte Dinge (Wald, Farne, Pilze) prüfen beim Setzen Abstand zu allem, was schon steht.
- Nichts Hohes direkt hinter einem Gebäude, das über das Dach ragt.

## 7. Gleich bei jedem Laden

- Beim Aufbau der Welt nur den festen Zufall `R()` und `pickR()` benutzen, nie `Math.random()`. Zufall ist nur für Lebendiges erlaubt (Tiere laufen, Blätter fallen, Fang beim Angeln).
