# Durchsicht der Kampagne „Die Raben vom Untersberg“

Eine Seite, auf der der Spieler die ganze zweite Kampagne durchsieht: von jedem Dialogschritt ein Bild, so wie er im Spiel am Handy aussieht (Dialogfenster, dahinter die Karte), dazu der Text, ein Haken „passt“ und ein Kommentarfeld.

## Dateien

- `aufnehmen.js` – nimmt die Bilder auf und baut `daten.json` (Playwright, Chromium; Pillow für WebP).
- `index.html` – die Seite. Sie lädt `daten.json` und die Bilder aus `bilder/` daneben. Haken und Kommentare stehen in der Datenbank der Seite (Sammlung `durchsicht`, ein Dokument je Eintrag), zusätzlich im Browser.

Die Ausgabe liegt nicht im Repo, sie ist zu groß: im Ordner `AUS` stehen `index.html` (Kopie), `daten.json` und `bilder/` – genau das wird veröffentlicht. Zwischenstände (Rohbilder als PNG, Teile je Kapitel) liegen daneben in `<AUS>-zwischen`.

## Neu aufnehmen

```bash
cd entwuerfe/kampagne2-dialoge/durchsicht
AUS=/pfad/zur/ausgabe node aufnehmen.js          # alle Kapitel, etwa 2 Minuten (4 Prozesse zugleich)
AUS=/pfad/zur/ausgabe node aufnehmen.js 2 7      # nur Kapitel II und das Finale, danach neu zusammenbauen
AUS=/pfad/zur/ausgabe node aufnehmen.js --bauen  # nur daten.json und WebP aus den vorhandenen Teilen
```

Am Ende zählt das Skript nach: Einträge je Kapitel und Art, Dialogschritte im Quelltext gegen aufgenommene, fehlende und verwaiste Bilder, Seitenfehler.

## Wie aufgenommen wird

- Format: 390×760, 1,5-fache Pixeldichte, als WebP (Qualität 72).
- Jedes Kapitel startet echt (`campStart`, Startdialoge übersprungen). Danach zeigt `campSay` jeden Dialog wie im Spiel; vor jedem „Weiter“ entsteht ein Bild.
- Vor jedem Ereignis wird die Lage nachgestellt: Held neben den Ort oder Gegner, geschlagene Helden von der Karte, eroberte Sägewerke und Städte in der Farbe des Spielers, gefällter Wald, Zielzeile und Spieltag. Die Spieltage sind frei gewählt (Tabelle `LAGE`).
- `nurDa`/`nurWeg`: jede Zeile wird gezeigt, die Bedingung steht in Worten bei „wann“.
- Gemeinsame Dialoge (`says`) stehen einmal, mit Hinweis, wo sie noch vorkommen.
- Nur als Text: Meldungen (`toast`, `missHero`, `zuText`, `warnung`), Kampfprotokoll gegen den Kaiser, Namen von Parteien, Beschriftungen der Lehrmeisterinnen.

## Kennungen

`k<Kapitel>-<Ereignis>-<Schritt>`, zum Beispiel `k3-zehnF-1`. Daran hängen Haken und Kommentare; sie bleiben nach einem Neubau gleich, solange Ereignis-Ids und die Reihenfolge der Schritte im Spiel gleich bleiben. Wird mitten in einem Dialog eine Zeile eingefügt, rücken die Haken der folgenden Zeilen um eins.

Beschreibungen „wann“ stehen von Hand in der Tabelle `WANN`; für neue Ereignisse baut `wannAuto()` einen einfachen Satz.
