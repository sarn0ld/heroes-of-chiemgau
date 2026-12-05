# Karte „Hinterm Berg“

Plan und Stand der Karte in den Chiemgauer Alpen. Code: Abschnitt „Karte ‚Hinterm Berg‘“ in `index.html`
(`HB`, `terrHinterm`, `hbRot`, `hbKessel`, `hbSchnee`, `landmarksHB`, `hbDist`), Test `hinterm berg: …` in `tests/run.js`, Messung `tests/fairness-hb.js`.

## Idee (Wunsch des Spielers)

- Vier voneinander getrennte Täler; jedes erreicht die Mitte nur über **einen schmalen Pass**, den ein sehr starker **Boss** bewacht.
  Keine Querverbindungen: alles läuft über die Mitte.
- In der Mitte liegen viele Schätze und die **leere Festung Reit im Winkl** (wer zuerst durchbricht, nimmt sie).
- Erst aufbauen: im eigenen Tal gibt es viel zu sammeln. Durchbruch **nach etwa drei Wochen**, wenn man die höchsten Einheiten bauen kann;
  der Boss ist ungefähr so stark wie eine Handvoll Seraphim, man soll dabei nicht die ganze Armee verlieren.
- Geografie nur ungefähr (Freunde sollen die Berge wiedererkennen), **Fairness geht vor**: alle Täler gleich groß, gleiches Inventar,
  gleich viele und gleich starke Monster. Keine zweite neutrale Stadt je Tal. Fraktionen frei wählbar.
- 2 bis 4 Spieler (gedacht für 4); unbesetzte Täler behalten eine bewachte neutrale Stadt. Computergegner sollen erst aufbauen und dann durchbrechen.
- Größe 73×73 (ungerade, damit die Festung genau in der Mitte steht). Name vom Spieler: „Hinterm Berg“.

## Aufbau

| Tal | Startstadt | Pass | Boss | Gipfelkreuze | Almen |
|---|---|---|---|---|---|
| West – Priental | Aschau | Klobenstein | Bergriese | Kampenwand, Hochries, Heuberg, Geigelstein | Käseralm, Priener Hütte |
| Ost – Trauntal | Ruhpolding | Dreiseengebiet | Seedrache | Hochfelln, Rauschberg, Sonntagshorn, Dürrnbachhorn | Brander Alm, Röthelmoosalm |
| Nord – Achental | Marquartstein | Masererpass | Wilde Jagd | Hochplatte, Hochgern, Rudersburg, Hochlerch | Piesenhausener Hochalm, Staudacher Alm |
| Süd – Tirol | Walchsee | Eggenalm | Kasermandl | Heuberg, Pyramidenspitze, Steinplatte, Fellhorn | Gwirchtalm, Stallenalm |

Reihenfolge der Täler = Reihenfolge der Spieler (zu zweit: West gegen Ost). Die Gwirchtalm liegt südlich vom Walchsee (Angabe des Spielers).

**Windrad (zweiter Umbau 12/2026): alle vier Täler sind dasselbe Tal, jeweils um eine Vierteldrehung um die Festung gedreht.**

Warum: Die erste „organische“ Fassung (jedes Tal eine eigene Form, gleiche Felderzahl, gleicher Weg zur Festung, gleiches Inventar in gleicher
Wegentfernung) war in der Messung **nicht fair** – siehe „Messung“. Schon leicht verschiedene Formen verschieben den Aufbau um 10–20 %
und die Siegquoten um rund 20 Punkte; Nachstellen je Tal hätte kein Ende gefunden. Darum gibt es nur noch **ein Vorlagental** (West):

- `HB.form` (überlagerte Ellipsen mit verrauschtem Rand), `HB.stadt`, `HB.pass`, `HB.see`, `HB.gipfel`, `HB.alm` beschreiben nur das Westtal.
  `hbRot(x,y,q)` dreht ein Feld q-mal im Uhrzeigersinn um die Kartenmitte; `HB.reg[r].q` ist die Drehlage (West 0, Nord 1, Ost 2, Süd 3).
- `terrHinterm` baut das Westtal und kopiert es Feld für Feld in die drei anderen Lagen (auch Wald, Fels und See); wo sich zwei Lagen oder
  Tal und Mitte zu nahe kämen, bleibt ein Grat stehen (`zone`). `HB.dbg.konflikt` muss 0 sein.
- `landmarksHB` sucht jeden Platz nur im Westtal (`platz`, `nah`, `wacht`) und setzt dasselbe Objekt über `put` in alle vier Täler.
  Die Funde werden mit festem Zufall je Feld gestreut (`streu`), sonst lägen sie in einer Reihe genau in Zeile und Spalte der Stadt,
  und bis ans Talende verteilt (`stauch` bis 1,2).
- Damit sind Felderzahl, Weg Stadt → Boss → Festung, Lage jedes Fundes und jedes Wächters in allen Tälern **genau** gleich; nur Namen
  (Gipfel, Almen, Dörfer, Minen) und der Boss unterscheiden sich. Der Test prüft die Vierteldrehung Feld für Feld und Objekt für Objekt.
- Die Geografie stimmt dadurch nur noch grob: Aschau im Westen mit dem Tal nach Süden (Sachrang), Marquartstein im Norden, Ruhpolding im
  Osten (Inzell im Nordosten), Walchsee im Süden mit Kössen und Waidring östlich davon. Fairness geht vor (Entscheidung des Spielers).
- Die Mitte ist ein rundlicher Kessel (`hbKessel`, etwa ±9 Felder) mit **Schneefeld um die Festung** (`hbSchnee`; das Stadtbild von
  Reit im Winkl ist verschneit – Wunsch des Spielers). Schnee kostet mehr Bewegung, liegt aber drehsymmetrisch und nur in der Mitte.
  Je Viertel drei Nischen am Rand (Artefakt, Mine, Schatz), dazu Alm und drei Rohstoffhaufen.
- Zwischen den Tälern Bergwald und Fels (beides unpassierbar). Erde ist nur Zierde (gleiche Wegkosten wie Wiese).
- Vorsicht bei Änderungen an `HB.pass`: der Passanfang muss im Tal liegen. Sonst ist der Pass nicht verbunden und `fixReach` in `genWorld`
  schlägt still einen Weg frei (dann ist `HB.dbg.weg` leer – der Test prüft das).

**So wird die Karte fair** (alles beim Erzeugen, festes Gelände über `HB.seed`):

- Vier genaue Kopien eines Tals (siehe oben); Monsterarten, Artefakte und der Zauber werden je Partie einmal ausgelost und gelten für alle Täler.
- Die Mitte ist drehsymmetrisch um die Festung bestückt; Minen, Artefakte und Schätze liegen in Nischen, in die man nur am Wächter vorbei kommt.
- Pässe sind ein Feld breit, der Boss steht mitten darauf. Bosse schließen sich nie an und fliehen nie (`boss:1`).
- Was bleibt, ist nicht die Karte: Zugreihenfolge, Fraktion und Startheld.

## Messung (12/2026, **vor dem Umbau der Talformen** – nach dem Umbau neu messen; `tests/fairness-hb.js`, vier Computer auf „normal“, jeder gegen jeden, höchstens 100 Tage)

- **Wichtig beim Messen:** Fraktionen *und* Starthelden müssen durch die Täler wandern (macht das Skript). Ohne das bekam jeder Sitzplatz
  immer denselben Helden, und der Platz mit dem Abt von Seeon (Magier) gewann 35–45 % – das sah zuerst wie ein Vorteil des Nordtals aus.
- **Täler** (384 Partien, Helden und Fraktionen wandern): West 21 %, Ost 26 %, Nord 29 %, Süd 24 % (fair wären 25 %, Zufallsschwankung etwa ±2 Punkte).
  Ein kleiner Nachteil für West und Vorteil für Nord ist möglich, aber nicht gesichert. Nur etwa die Hälfte der Partien ist nach 100 Tagen entschieden
  (sonst zählt, wer die meisten Städte hat).
- **Bosse:** mit 5 je Pass fällt der Boss im Schnitt an Tag 30, mit 4 an Tag 26, mit 3 an Tag 23 → `HB_BOSS=4`. Auf „schwer“ (5 Bosse) Tag 38–43.
  Die Festung fällt etwa 4 Tage vor dem Durchschnitt der Bosse (wer zuerst durchbricht, nimmt sie).
- **Fraktionen auf dieser Karte:** Königreich gewinnt etwa 33 %, Grabesbund 20 %, Horde 13 % (je Platz; fair wären 25 %) – noch offen.
- **Nach dem Umbau** bisher nur eine Probe mit 16 Partien (keine Aussage über Fairness): Boss fällt um Tag 22–27, Festung um Tag 18,
  11 von 16 Partien waren nach 100 Tagen entschieden (Ø 77 Tage). Große Messung steht aus.

## Offen

- **Bilder:** die vier Bosse haben noch keine (`noimg:1`, Emoji als Ersatz); Stadtbilder fehlen für Aschau, Marquartstein und Reit im Winkl
  (Ruhpolding und Walchsee gibt es schon). Codex war in der Sitzung nicht verfügbar.
- **Neue normale Monster** (vom Spieler gewünscht): Perchten, Venedigermandl (Schatzhüter der Mitte), Weiße Gams.
- **Messung nach dem Umbau der Talformen** (Täler, Bosse, „schwer“) steht aus.
- **Stärke der Bosse:** steht auf 4 (Computer auf „normal“ brachen vor dem Umbau um Tag 26 durch); mit dem Spieler am echten Spiel prüfen. „Schwer“ ist mit Tag 38–43 spät.
- **Fraktionen** sind auf dieser Karte ungleich (Königreich vorn), ebenso die Starthelden (Abt von Seeon) – untersuchen.
- **KI:** bricht schon von selbst durch, wenn sie stark genug ist; noch nicht gegen Menschen gemessen (`tests/schwierigkeit.js` kennt die Karte noch nicht).
- Passnamen sagen dem Spieler nichts (nicht schlimm); Alternative: nach den Bossen benennen.
- Eigener Text am Spielende, eigene Schatztexte (`CHEST_TXT`) für die vier Schätze der Mitte.
- Online-Spiel auf der Karte prüfen. Bergbahnen (je Tal eine) hat der Spieler vorerst zurückgestellt.
