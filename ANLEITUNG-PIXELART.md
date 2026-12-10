# Anleitung: Pixel-Art für Pauls Garten-Spiel

Diese Anleitung ist für mich (Claude). Ich lese sie, bevor ich ein neues Objekt, Haus, Tier oder Tile zeichne.

## 0. Was bisher schiefging (Häuser, Dez. 2026)

- **Fassade statt Körper.** Die Häuser waren flache Kästen mit einem Dach, das wie Flügel abstand. Es gab keine sichtbare Tiefe und kein Volumen.
- **Falsche Proportionen.** Die Häuser waren hoch und schmal und das Dach zu klein. Süß wirkt das Gegenteil: breit, gedrungen und mit großem Dach.
- **Tapete statt Handarbeit.** Ziegel, Steine und Bretter kamen aus Formeln und wiederholten sich gleichmäßig. Das sieht wie ein Muster aus, nicht gezeichnet.
- **Nur hell und dunkel.** Die Schatten waren nur dunkler, nicht anders gefärbt. Deshalb wirkte alles stumpf.
- **Gleiche Umrisse überall.** Jede Kante hatte eine 1-Pixel-Linie in derselben Farbe. Das wirkt steif, wie ein Ausmalbild.
- **Kein Abgleich.** Ich habe nicht in gleicher Größe neben das Vorbild gelegt und Punkt für Punkt verglichen.

## 1. Erst das Vorbild, dann zeichnen

1. **Vorbild suchen.** Wenn Paul ein Bild schickt, ist das die Messlatte, nicht meine eigene Idee. Was bei Lotte, Mira und den Bäumen gut funktioniert hat: das Bild direkt als Grundlage nehmen (Pixel entnehmen, Raster säubern).
2. **Vorbild beschreiben.** Bevor ich zeichne, schreibe ich in 5–8 Punkten auf, was das Vorbild süß macht. Das umfasst Form, Proportion, Dachgröße, Farbtemperatur, Umrisse, Details und Abnutzung.
3. **Perspektive festlegen.** Frontal und leicht von oben, wie Stardew Valley:
   - Die Vorderwand sieht man gerade.
   - Die Dachfläche sieht man von oben als große Fläche.
   - Bei Satteldächern mit First parallel zur Front ist die vordere Dachfläche groß und schräg. Links und rechts sieht man die Giebeldreiecke nur schmal.
   - Kleine Gegenstände dürfen 2D bleiben.
4. **Maßstab einhalten.**
   - Lotte ist 85 px hoch.
   - Türen sind 90–100 px hoch.
   - Ein Fenster ist ca. 18–24 px groß.
   - Eine Pixelgröße gilt für alles. Nichts wird skaliert.

## 2. Proportionen für „süß“

- **Gedrungen.** Ein Haus ist breiter als die Wand hoch ist (ca. 1,3–1,6 : 1).
- **Großes Dach.** Das Dach nimmt 45–55 % der Gesamthöhe ein und steht 6–12 px über die Wand über.
- **Weiche Silhouette.** Ecken leicht abgerundet, eine Traufe mit dicker Kante, Strohdach bauchig und weich.
- **Große Einzelteile.** Wenige große Fenster, eine einladende Tür und dicke Rahmen. Lieber wenige große als viele kleine Teile.
- **Leichte Schiefe.** Etwas ungerade Linien wirken handgemacht: ein schiefer Schornstein, ein gebogener Dachfirst, ein Fensterladen leicht schräg.

## 3. Farben

Jedes Material bekommt eine Rampe aus 4–5 Tönen mit **Hue-Shift**:

- Lichter gehen Richtung Gelb/Warm.
- Schatten gehen Richtung Violett/Blau, nicht einfach dunkler.

Weitere Regeln:

- **Pastell, aber mit Kontrast.** Der hellste und der dunkelste Ton einer Rampe müssen klar unterscheidbar sein. Ein blasses Bild ohne Kontrast ist nicht Pastell, sondern matschig.
- **Begrenzte Palette.** Insgesamt höchstens ca. 32 Farben pro Haus. Vor dem Abgeben die Farben zählen.
- **Akzentfarben.** 1–2 kräftigere Akzente pro Objekt (Blumen, Tür, Fensterläden), der Rest ruhig.

## 4. Licht und Volumen

- **Lichtrichtung.** Das Licht kommt immer von links oben.
- **Dachflächen:**
  - Die vordere Fläche ist mittelhell.
  - Der First bekommt eine helle Kante.
  - Unter der Traufe liegt ein dunkler Schattenstreifen von 3–6 px auf der Wand. Das ist das wichtigste Mittel für Tiefe.
- **Vertiefungen.** Tür- und Fensternischen bekommen innen oben und links 1–2 px Schatten (die Wand hat Dicke).
- **Ecken und Boden.** Wo Teile aufeinandertreffen (Wand und Boden, Schornstein und Dach), kommt ein dunklerer Ton hin.
- **Gegenlicht.** An der rechten Kante kommt eine schmale Seitenwand von 6–12 px dazu, einen Ton dunkler. Damit sieht das Haus wie ein Körper aus, nicht wie Pappe.
- **Bodenschatten.** Weich, halbtransparent, nach rechts unten versetzt.

## 5. Umrisse (Sel-out)

- **Außen.** Die Außenkontur ist dunkel, aber farbig: dunkles Braun bei Holz, dunkles Weinrot beim Ziegeldach. Auf der Lichtseite (oben links) darf sie heller sein.
- **Innen.** Linien zwischen Teilen sind nur ein dunklerer Ton des Materials, kein Schwarz oder Einheitsbraun.
- **Keine Doppellinien.** Wenn zwei Umrisse nebeneinander liegen, bleibt nur einer.
- **Keine Treppchen.** Schräge Linien nur in gleichmäßigen Stufen (1:1, 1:2, 2:1, 1:3), keine zufälligen Sprünge.

## 6. Texturen von Hand, nicht als Formel

- **Flächen ruhig lassen.** Struktur nur an Kanten und in Clustern zeigen: ein paar Ziegel und Steine angedeutet, der Rest Fläche. Weniger ist mehr.
- **Cluster statt Einzelpixel.** Keine verstreuten Einzelpixel als Rauschen. Jedes Detail ist ein bewusster Cluster aus mindestens 2–3 Pixeln.
- **Abwechslung.**
  - Kein Brett, Ziegel oder Stein gleicht dem Nachbarn ganz: andere Breite, ein Ast, eine Kerbe, ein heller Rand.
  - Die Wiederholung wird gebrochen.
- **Wichtige Teile als Pixelvorlage.** Tür, Fenster, Blumenkasten, Schornstein, Knauf und Blumen zeichne ich als ASCII-Pixelvorlage von Hand (wie die Hand-Vorlage beim Winken), nicht per Rechteck-Funktion.
- **Material-Hinweise:**
  - **Stroh:** Weiche, überlappende Wülste mit welliger Unterkante und dicker, runder Traufe. Ein paar einzelne Halme ragen heraus.
  - **Ziegel:** Biberschwanz-Reihen mit runden Unterkanten, Moos nur in 2–3 Flecken nahe der Traufe.
  - **Holz:** Bretter mit unterschiedlicher Breite, Maserung als 2–3 lange Linien pro Brett, Nagelköpfe.
  - **Stein:** Unregelmäßige, rundliche Steine mit heller Oberkante und dunkler Unterkante. Die Fugen sind dunkel, aber nicht schwarz.
  - **Glas:** Hellblau, 1–2 diagonale Spiegelstreifen; innen sieht man Pflanzen gedämpft.

## 7. Arbeitsablauf

1. **Vorbild.** Das Vorbild in der Spielgröße neben Lotte legen, damit der Maßstab passt.
2. **Silhouette.** Erst nur die Silhouette in 1–2 Farben zeichnen. Mit dem Vorbild vergleichen. Ist die Form süß (breit, großes Dach)? Erst dann weiter.
3. **Flächen und Licht.** Grundfarben, dann Schatten unter der Traufe, Seitenwand und Nischen. Wieder vergleichen.
4. **Details.** Fenster, Tür, Blumen, Abnutzung.
5. **Selbstkritik in 3-facher Vergrößerung.** Für jedes Haus 5 konkrete Schwächen aufschreiben und beheben, mindestens 2 Runden. Die Fragen:
   - Sieht es wie ein Körper aus oder wie Pappe?
   - Ist es süß?
   - Gibt es Rauschen?
   - Gibt es harte Einheitslinien?
   - Passen die Farben zu Lotte?
6. **Spielgröße.** Das Objekt in echter Größe (1×) auf einem Gras-Tile ansehen. Wenn es dort nicht klar lesbar ist, vereinfachen.
7. **Abgeben.** Erst wenn ich selbst sagen kann: „Das sieht mindestens so gut aus wie das Vorbild.“ Sonst weiter verbessern oder Paul ehrlich sagen, was noch fehlt.

## 8. Technik

- **Keine Weichzeichnung.** Kein Anti-Aliasing, kein Skalieren mit Glättung (nur NEAREST), keine Halbtransparenz außer bei Schatten, Rauch und Glas.
- **Dateien.**
  - Haus-Sprites liegen in `figur/dinge/haeuser/` mit transparentem Rand, unten am Boden ausgerichtet.
  - Das Skript liegt in `tests/<thema>/`.
- **Vorschau.** Immer neben Lotte, auf hellgrünem Grund, 3× vergrößert.

## 9. Gelernt beim Cottage (Dez. 2026)

- **Dachform.** Ein Strohdach mit rechteckigem Umriss wirkt wie ein Brotlaib. Die Seiten müssen nach oben einlaufen (Trapez mit runder Kurve), damit es wie ein Walmdach aussieht.
- **Rundung durch Schatten.** Den Rand zur rechten Kante hin 1–2 Töne dunkler machen, den linken Rand heller.
- **Keine Andeutungen.** Angedeutete einzelne Steine im Putz sehen wie Fehler aus. Lieber freie Fläche lassen und stattdessen einen Gegenstand davorstellen (Bank, Busch).
- **Vorschau prüfen.** Nach jedem Schritt die Vorschau ansehen und gezielt 5 Punkte verbessern. Drei Runden haben den Unterschied gemacht.
- **Tiefe zeigen (Paul will das so).** Häuser in 3/4-Ansicht: Front gerade, eine Seitenwand geht im 2:1-Winkel nach hinten rechts oben (je 2 px nach rechts 1 px nach oben). Die Seite liegt 2 Töne dunkler. Die Dachfläche wird als eigene schräge Ebene gezeichnet, die Giebelseite mit Fachwerk und einer dicken hinteren Dachkante.
- **Flächen als eigene Raster.** Texturen (Steine, Fenster, Fachwerk) werden in den Koordinaten der jeweiligen Fläche gezeichnet und dann geschert. So bekommen Fenster und Steinreihen auf der Seite automatisch die richtige Schräge.
