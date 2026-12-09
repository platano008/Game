# Design-Code für die Welt

Diese Regeln gelten für jede Änderung an der Karte, den Figuren und allem, was darauf steht.
**Stil: 2D-Pixelspiel**, gerade von oben/vorne gesehen (wie die Vorlage mit Bank, Picknick, Steg und Hortensien, IMG_5742).
Offene Welt: man läuft frei über die Inseln.

Nach jeder Änderung prüfen: `python3 tests/check.py` (Karte), `python3 tests/det.py` (Karte bleibt gleich),
Bilder anschauen. Galerien: `tests/galerie-dinge.html?set=a…e`, `tests/galerie-figuren.html?f=mira:idle:0,…`.

## 0. Vorher überlegen

Bevor etwas gezeichnet oder gebaut wird: Wie sieht es in echt aus? Von welcher Seite sehen wir es? Welche Teile hat es
(z. B. Haus: Sockel, Wand, Balken, Fenster mit Läden, Blumenkasten, Tür mit Bogen, Treppe, Lampe, Dach mit Ziegeln, Schornstein)?
Wie groß ist es neben der Figur? Erst dann zeichnen.

## 1. Pixel

- Ein Kunstpixel = **2 Weltpixel** (`PIX.PX`). Alles hat dieselbe Pixelgröße: Boden, Dinge, Figuren. Nie Bilder vergrößern oder mischen.
- Alles ist echte Pixelgrafik ohne Kantenglättung: Dinge in `pixart.js`, Figuren in `pixchar.js`, Boden in `welt-pixel.js`.
- Die Kamera skaliert so, dass ein Kunstpixel immer ganze Bildschirmpixel hat.
- Bewegtes läuft in wenigen Einzelbildern (Figuren 8/s, Feuer, Rauch, Wäsche, Enten, Tiere 2–4 Bilder).
- Schrift: Pixelschrift 3×5, Wörter kurz.

## 2. Zeichenstil

- Licht kommt von **oben links**: oben/links hell, unten/rechts dunkel, 3–5 Töne pro Fläche.
- Umrisse dunkelbraun `#3b2a28` bei Gebautem, bei Pflanzen eine dunklere Grünstufe, bei Figuren getönt (Haar dunkelrot, Haut warm, Stoff grau).
- Jedes Ding hat Details: Holz mit Brettern, Fugen, Maserung, Nägeln; Steine mit Fugen und Moos; Kronen aus vielen Ballen mit
  einzelnen gelben Lichtflecken; Wäsche, Bücher, Tassen, Blüten.
- Farben aus der Vorlage: Gras `#b6cc92`, Wasser `#7fc2c6`, Weg `#fec691`, Holz `#d39568`, Dach `#c96650`.
- Ufer: Grasrand, schmale Erdkante unten, Schatten im Wasser, heller Wasserrand, Glitzerstriche.

## 3. Größen

- Figur: 40×57 Kunstpixel. Türen sind etwa so hoch wie die Figur, Bäume deutlich höher (Baum ~84 breit), Bank/Tisch etwas breiter als die Figur.

## 4. Ebenen

- Jedes Ding hat einen **Fußpunkt** (`x`, `y`) dort, wo es den Boden berührt; die Zeichnung endet genau dort (`ax`, `ay` in der Zeichnung).
- Was weiter unten steht, ist vorne (Ebene = `y`). Flaches am Boden (Brücken, Decke, Seerosen, Trittsteine) liegt immer unten.
- Tiere wechseln die Ebene laufend, während sie gehen.

## 5. Untergrund und Platz

- Landiges steht auf Land, mit Abstand zum Ufer. Im Wasser nur Schilf, Seerosen, Boote, Enten, Treibholz, Trittsteine.
- Nichts schwebt: Schornstein sitzt auf dem Dach, Kästen hängen am Fenster, Laternen stehen auf dem Boden.
- Feste Dinge haben eine Fußfläche (`foot`) und überlappen sich nicht.
- Brücken und Wege bleiben frei: Bäume mindestens 110 px weg von Brücken, nichts Hohes direkt davor.
  Absicht: Tor und Schild an der Obst-Brücke, Dornenhecke auf der Wald-Brücke, Laternen an den Enden.

## 6. Gleich bei jedem Laden

- Beim Aufbau nur den festen Zufall `R()` / `pickR()` benutzen, nie `Math.random()`.
  Zufall nur für Lebendiges (Tiere laufen, Blätter fallen, Fang beim Angeln).

## Figuren

- **Mira**: rote Bob-Frisur mit Pony, Augen zu (zufrieden), Kopfhörer um den Hals, weites weißes Hängerkleid mit Glockenärmeln
  und Stern, schwarze Söckchen, rosa Schuhe.
- **Lotte**: hellblonde, zipfelige Zöpfe mit rosa Schleifen, große dunkelblaue Augen, weiße Bluse, rote Schleife, Jeans-Latzkleid
  mit Tasche, dunkler Faltenrock, Kniestrümpfe, rote Schuhe.
- Arme sind ein Stück (Ärmel mit Kante, Hand in Hautfarbe), nie über dem Kopf.
