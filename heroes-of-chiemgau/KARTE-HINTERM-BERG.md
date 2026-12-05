# Karte „Hinterm Berg“

Plan und Stand der Karte in den Chiemgauer Alpen. Code: Abschnitt „Karte ‚Hinterm Berg‘“ in `index.html`
(`HB`, `terrHinterm`, `landmarksHB`, `hbDist`), Test `hinterm berg: …` in `tests/run.js`, Messung `tests/fairness-hb.js`.

**Stand 12/2026: nur auf dem Sitzungs-Zweig, noch nicht auf `develop`.** Beim Übernehmen nach `develop`: Changelog-Eintrag ergänzen.

## Idee (Wunsch des Spielers)

- Vier voneinander getrennte Täler; jedes erreicht die Mitte nur über **einen schmalen Pass**, den ein sehr starker **Boss** bewacht.
  Keine Querverbindungen: alles läuft über die Mitte.
- In der Mitte liegen viele Schätze und die **leere Festung Reit im Winkl** (wer zuerst durchbricht, nimmt sie).
- Erst aufbauen: im eigenen Tal gibt es viel zu sammeln. Durchbruch **nach etwa drei Wochen**, wenn man die höchsten Einheiten bauen kann;
  der Boss ist ungefähr so stark wie eine Handvoll Seraphim, man soll dabei nicht die ganze Armee verlieren.
- Geografie nur ungefähr (Freunde sollen die Berge wiedererkennen), **Fairness geht vor**: alle Täler gleich groß, gleiches Inventar,
  gleich viele und gleich starke Monster. Keine zweite neutrale Stadt je Tal. Fraktionen frei wählbar.
- 2 bis 4 Spieler (gedacht für 4); unbesetzte Täler behalten eine bewachte neutrale Stadt. Computergegner sollen erst aufbauen und dann durchbrechen.
- Größe 72×72. Name vom Spieler: „Hinterm Berg“.

## Aufbau

| Tal | Startstadt | Pass | Boss | Gipfelkreuze | Almen |
|---|---|---|---|---|---|
| West – Priental | Aschau | Klobenstein | Bergriese | Kampenwand, Hochries, Heuberg, Geigelstein | Käseralm, Priener Hütte |
| Ost – Trauntal | Ruhpolding | Dreiseengebiet | Seedrache | Hochfelln, Rauschberg, Sonntagshorn, Dürrnbachhorn | Brander Alm, Röthelmoosalm |
| Nord – Achental | Marquartstein | Masererpass | Wilde Jagd | Hochplatte, Hochgern, Rudersburg, Hochlerch | Piesenhausener Hochalm, Staudacher Alm |
| Süd – Tirol | Walchsee | Eggenalm | Kasermandl | Heuberg, Unterberghorn, Fellhorn, Steinplatte | Gwirchtalm, Stallenalm |

Reihenfolge der Täler = Reihenfolge der Spieler (zu zweit: West gegen Ost). Die Gwirchtalm liegt südlich vom Walchsee (Angabe des Spielers).

**So wird die Karte fair** (alles beim Erzeugen, festes Gelände über `HB.seed`):

- Gleich viele begehbare Felder je Tal: die größeren Täler wachsen am Rand zu, bis alle gleich sind (`HB.dbg.felder`).
- Gleich langer Weg Startstadt → Festung: die Stadt wird nahe am gewünschten Ort so gesetzt, dass die Wegkosten `HB.weg` treffen;
  Nord- und Südpass haben dafür Kehren (`HB.dbg.weg`, Abweichung unter einem Feld).
- Alles Begehbare kostet gleich viel (Wiese/Erde, keine Straßen, kein Schnee).
- Inventar `INV` in `landmarksHB`: jedes Tal bekommt dasselbe in derselben Wegentfernung zur Stadt; Monsterarten, Artefakte und der Zauber
  werden je Partie einmal ausgelost und gelten für alle vier Täler. Nur Gipfelkreuze und Almen stehen an ihrem geografischen Ort.
- Die Mitte ist drehsymmetrisch um die Festung bestückt; Minen, Artefakte und Schätze liegen in Nischen, in die man nur am Wächter vorbei kommt.
- Pässe sind ein Feld breit, der Boss steht mitten darauf. Bosse schließen sich nie an und fliehen nie (`boss:1`).

## Offen

- **Bilder:** die vier Bosse haben noch keine (`noimg:1`, Emoji als Ersatz); Stadtbilder fehlen für Aschau, Marquartstein und Reit im Winkl
  (Ruhpolding und Walchsee gibt es schon). Codex war in der Sitzung nicht verfügbar.
- **Neue normale Monster** (vom Spieler gewünscht): Perchten, Venedigermandl (Schatzhüter der Mitte), Weiße Gams.
- **Stärke der Bosse** (`HB_BOSS`) und Menge im Tal nach Messung einstellen: Durchbruch um Tag 21–28.
- **KI:** bricht schon von selbst durch, wenn sie stark genug ist; noch nicht gegen Menschen gemessen (`tests/schwierigkeit.js` kennt die Karte noch nicht).
- Passnamen sagen dem Spieler nichts (nicht schlimm); Alternative: nach den Bossen benennen.
- Eigener Text am Spielende, eigene Schatztexte (`CHEST_TXT`) für die vier Schätze der Mitte.
- Online-Spiel auf der Karte prüfen. Bergbahnen (je Tal eine) hat der Spieler vorerst zurückgestellt.
