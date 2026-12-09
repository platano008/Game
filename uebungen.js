// Übungen für den Lernpfad (öffentlich, zum Üben – mit Lernzettel, ohne Punkte).
// typ "mc" = Multiple Choice, typ "bauen" = Molekül im Baukasten bauen (ziel: "aldehyd" oder "keton")
// typ "luecke" = Elemente aus dem Periodensystem in Lücken ziehen, "namen" = Namens-Puzzle, "sortieren" = Aldehyd/Keton-Kisten (siehe games.js)
window.UEBUNGEN = {
  u1: {
    titel: "Übung 1",
    thema: "Aldehyde",
    lernzettel: "lernzettel-aldehyde.html",
    aufgaben: [
      { typ: "mc", frage: "Woran erkennst du ein Aldehyd?", antworten: ["An der –OH-Gruppe", "An der –CHO-Gruppe am Kettenende", "An einer C=C-Doppelbindung", "An der –COOH-Gruppe"], richtig: 1 },
      { typ: "mc", frage: "Wie heißt CH₃–CHO?", antworten: ["Ethanol", "Ethanon", "Ethanal", "Ethansäure"], richtig: 2 },
      { typ: "luecke", frage: "Vervollständige Ethanal: Welche Elemente fehlen?", formel: [["", "", { slot: "O" }, "", ""], ["", "", "‖", "", ""], ["H₃C", "–", { slot: "C" }, "–", { slot: "H" }]] },
      { typ: "bauen", ziel: "aldehyd", frage: "Bau ein Aldehyd, zum Beispiel Ethanal!", tipp: "Das C-Atom der Aldehydgruppe hat eine Doppelbindung zum O und ein H-Atom." },
      { typ: "namen", frage: "Wie heißt dieses Aldehyd? Setz den Namen zusammen!", formel: "CH₃–CH₂–CHO", loesung: ["Prop", "an", "al"], extra: ["Eth", "But", "on", "ol"] },
      { typ: "mc", frage: "Ein Aldehyd entsteht durch Oxidation eines …", antworten: ["primären Alkohols", "sekundären Alkohols", "tertiären Alkohols", "Alkans"], richtig: 0 },
      { typ: "mc", frage: "Was zeigt die Fehling-Probe bei einem Aldehyd?", antworten: ["Nichts passiert", "Ziegelroter Niederschlag", "Die Lösung wird grün", "Es entsteht ein Gas"], richtig: 1 }
    ]
  },
  u2: {
    titel: "Übung 2",
    thema: "Ketone",
    lernzettel: "lernzettel-ketone.html",
    aufgaben: [
      { typ: "mc", frage: "Wie heißt CH₃–CO–CH₃?", antworten: ["Propanal", "Propanon", "Propanol", "Propansäure"], richtig: 1 },
      { typ: "mc", frage: "Was ist typisch für ein Keton?", antworten: ["C=O am Kettenende mit H-Atom", "C=O zwischen zwei C-Atomen", "Eine –OH-Gruppe", "Eine C≡C-Dreifachbindung"], richtig: 1 },
      { typ: "sortieren", frage: "Aldehyd oder Keton? Sortiere die Moleküle!", karten: [
        { f: "CH₃–CHO", n: "Ethanal", z: "aldehyd" }, { f: "CH₃–CO–CH₃", n: "Propanon", z: "keton" }, { f: "HCHO", n: "Methanal", z: "aldehyd" },
        { f: "CH₃–CO–CH₂–CH₃", n: "Butanon", z: "keton" }, { f: "CH₃–CH₂–CH₂–CHO", n: "Butanal", z: "aldehyd" }, { f: "C₂H₅–CO–C₂H₅", n: "Pentan-3-on", z: "keton" }] },
      { typ: "bauen", ziel: "keton", frage: "Bau ein Keton, zum Beispiel Propanon (Aceton)!", tipp: "Das C=O muss zwischen zwei C-Atomen sitzen – kein H-Atom an diesem C." },
      { typ: "luecke", frage: "Vervollständige Propanon: Welche Elemente fehlen?", formel: [["", "", { slot: "O" }, "", ""], ["", "", "‖", "", ""], ["H₃C", "–", { slot: "C" }, "–", "CH₃"]] },
      { typ: "namen", frage: "Wie heißt dieses Keton? Setz den Namen zusammen!", formel: "CH₃–CO–CH₂–CH₃", loesung: ["But", "an", "on"], extra: ["Prop", "Pent", "al", "ol"] },
      { typ: "mc", frage: "Aus welchem Alkohol entsteht Propanon durch Oxidation?", antworten: ["Propan-1-ol", "Propan-2-ol", "Methanol", "Ethanol"], richtig: 1 },
      { typ: "mc", frage: "Warum ist die Fehling-Probe bei Ketonen negativ?", antworten: ["Ketone sind Gase", "Ketone lassen sich nicht einfach weiter oxidieren", "Ketone enthalten keinen Sauerstoff", "Ketone sind Säuren"], richtig: 1 }
    ]
  }
};
