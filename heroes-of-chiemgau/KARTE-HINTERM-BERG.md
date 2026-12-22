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
- Die Mitte ist ein rundlicher Kessel (`hbKessel`, etwa ±9 Felder) und **ganz verschneit** (Wunsch des Spielers 12/2026; vorher nur ein
  Schneefeld um die Festung, dessen Rand immer kantig aussah). Auch die Festung und das Passstück hinter jedem Boss liegen im Schnee.
  Schnee kostet mehr Bewegung (150), liegt aber drehsymmetrisch und nur in der Mitte. Der Wald um den Kessel wird als **Winterwald**
  gezeichnet (`hbWinter`: Wald bis drei Felder neben Schnee und höchstens 15 Felder von der Festung → Schneeboden und `o_schneetanne`;
  nur Darstellung, je Spielstand einmal berechnet, das Bild wird nur auf dieser Karte geladen).
  Je Viertel drei Nischen am Rand (Artefakt, Goldmine, Schatz), dazu Alm und drei Rohstoffhaufen (2000 Gold, 8 Kristall, 12 Holz) –
  in jedem Viertel genau dasselbe, nur Artefakt und Schatzname unterscheiden sich.
- Zwischen den Tälern Bergwald und Fels (beides unpassierbar). Erde ist nur Zierde (gleiche Wegkosten wie Wiese).
- **Fluss, See, Sumpf (Wünsche des Spielers 12/2026):** `HB.fluss` entspringt in der Kartenecke im Fels, fließt durchs ganze Tal und mündet
  in den See (`HB.see`), der gleich neben der Stadt zum Pass hin liegt. Um den See kommt man außen herum (Ufer ringsum begehbar, stellenweise
  Sumpf, Wegkosten 175); Sumpf liegt auch dort, wo der Fluss aus dem Fels auf die Wiese trifft. Drei Brücken (`HB.bruecke`: direkt unter dem
  See beim Pass, Talmitte, Talende) mit einem Stück Weg an jedem Brückenkopf; jede Brücke muss auf einem geraden Flussstück liegen
  (`HB.dbg.steg` zählt die gültigen). Der sichere Weg Stadt → Pass rührt Wasser nicht an (sonst entstünde eine Furt). Fundplätze liegen nie
  auf oder neben Brücken (`steg` in `landmarksHB`). Alles steht in der Vorlage und wird mitgedreht – jeder Fluss fließt in eine andere
  Himmelsrichtung.
- **Besondere Orte je Tal (Wünsche des Spielers 12/2026), feste Plätze in der Vorlage:** Aussichtskanzel am Talrand zur Mitte hin
  (`HB.kanzel`, `view:18`, deckt Pass, Boss und den Rand der Mitte auf; Bild der Schönen Aussicht von Wasserburg), „Die drei Linden“ ganz im Norden direkt am Bergrand
  (`HB.linden`, Schrein mit eigenem Bild, lehrt einen der starken Zauber der Stufe 2 – je Partie ausgelost, in allen Tälern derselbe, Wächter
  Stufe 5), am Talende hinter der letzten Brücke der Einödhof (`HB.hof`, wie der Burgstallhof: 5000 Gold und Krone der Könige, Wächter Stufe 6)
  und am anderen Ufer eine Erzmine (`HB.mine`, Wächter Stufe 4; Erz statt Gold, damit der Aufbau nicht schneller wird).
- Talnamen stehen nicht mehr auf der Karte, Ortsnamen sind vom Wasser weggerückt.
- Vorsicht bei Änderungen an `HB.pass`: der Passanfang muss im Tal liegen. Sonst ist der Pass nicht verbunden und `fixReach` in `genWorld`
  schlägt still einen Weg frei (dann ist `HB.dbg.weg` leer – der Test prüft das).

**So wird die Karte fair** (alles beim Erzeugen, festes Gelände über `HB.seed`):

- Vier genaue Kopien eines Tals (siehe oben); Monsterarten, Artefakte und der Zauber werden je Partie einmal ausgelost und gelten für alle Täler.
- Die Mitte ist drehsymmetrisch um die Festung bestückt; Minen, Artefakte und Schätze liegen in Nischen, in die man nur am Wächter vorbei kommt.
- Pässe sind ein Feld breit, der Boss steht mitten darauf. Bosse schließen sich nie an und fliehen nie (`boss:1`).
- Was bleibt, ist nicht die Karte: Zugreihenfolge, Fraktion und Startheld.

## Messung (12/2026, `tests/fairness-hb.js`, jeder gegen jeden, höchstens 100 Tage)

**Wie messen:** Fraktionen (je Partie), Starthelden (alle 4 Partien) und – mit `dreh` – die Täler (alle 16 Partien) wandern durch die
Sitzplätze; mit `dreh` deshalb Vielfache von 64 Partien. Vier „Menschen“: `MENSCH=6,0.7,3 node tests/fairness-hb.js 64 hard 100 dreh`
(Menschen-Modell für alle vier, dritte Zahl = nötige Übermacht gegen den Boss). Das Skript nennt Siege je Tal und je Sitzplatz,
wer die Festung zuerst nimmt und wann die Bosse fallen.

**Drei Fallen, in die diese Sitzung getappt ist** (alle sahen wie ein Vorteil eines Tals aus):

1. *Held statt Tal:* ohne wandernde Helden gewann der Platz mit dem Abt von Seeon 35–46 %. Auch im alten `dreh` (Täler wanderten
   im selben Takt wie die Helden) hatte jedes Tal immer denselben Helden – „Nord 46 %“ war der Abt.
2. *Sitzplatz statt Tal:* ohne `dreh` ist Tal = Sitzplatz. Die Computer wählten unter genau gleich guten Zielen immer das erste der Liste,
   auf dieser Karte also die Stadt von Spieler 1 (von der Festung aus sind alle vier Städte genau gleich weit). Platz 1 verlor in 56 %
   der Partien als Erster seine Stadt; Siege je Platz 17 / 23 / 28 / 32 % (256 Partien). Behoben in `aiHeroTurn` (`consider`):
   genau gleich gute Ziele werden ausgelost. Danach erstes Opfer 30 / 19 / 27 / 24 %, Siege 23 / 22 / 27 / 28 % (448 Partien, im Zufallsbereich).
3. *Mitte nicht ganz gleich:* abwechselnd Gold- und Kristallmine und Goldhaufen nur vor zwei Pässen. Jetzt in jedem Viertel dasselbe.

**Erste Fassung mit vier verschieden geformten Tälern (verworfen):** Stärke an Tag 14 West 87–90 %, Ost 103–107 %, Nord 107–110 %,
Süd 95–99 % des Durchschnitts (vier Menschen, 4 × 96 Partien) – der Aufbau lief je Tal verschieden schnell. Die damals gemessenen
Siegquoten (West 22 %, Ost 14 %, Nord 35 %, Süd 29 %) enthalten zusätzlich die Fallen 1 und 2.

**Stand jetzt (Windrad, Mitte gleich, Ziele ausgelost):**

| Messung | Partien | Täler West/Ost/Nord/Süd | Sitzplätze 1–4 | Stärke Tag 14/21/28 | Boss fällt | Festung fällt |
|---|---|---|---|---|---|---|
| vier Menschen (`MENSCH=6,0.7,3`, hard) | 256 | 24 / 25 / 22 / 29 % | 22 / 20 / 30 / 28 % | alle Täler 96–104 % | Tag 36–38 | Tag 33–34 |
| dazu Sitzplatz-Diagnose | 192 | – | 24 / 25 / 22 / 28 % | – | Tag 36–38 | – |
| vier Computer normal | 64 | 31 / 16 / 28 / 25 % | 25 / 28 / 22 / 25 % | 91–108 % | Tag 24–27 | Tag 20 |
| vier Computer schwer | 64 | 34 / 13 / 27 / 27 % | 22 / 34 / 27 / 17 % | 95–103 % | Tag 34–37 | Tag 31 |
| vier Computer brutal (vor der Auslosung) | 64 | 25 / 33 / 22 / 20 % | 25 / 27 / 28 / 20 % | 96–107 % | Tag 35–37 | Tag 29 |

- Bei 64 Partien schwankt eine Siegquote um ±5 Punkte (eine Standardabweichung), bei 256 um ±3. Die Täler sind Feld für Feld gleich;
  was bleibt, ist Zufall, Zugreihenfolge, Fraktion und Held.
- Etwa zwei Drittel der Partien sind nach 100 Tagen entschieden (sonst zählt, wer die meisten Städte hat).
- **Bosse** (`HB_BOSS=4` – Entscheidung des Spielers nach seinem ersten Spiel: **so lassen**). Das ist nur der Grundwert:
  je Stufe mal Monster-Faktor (leicht 0,65 → 3, normal 4, schwer/brutal 1,35 → 5), und wie alle Kreaturen wächst die Gruppe jede Woche
  um 8 %, aufgerundet – bei so kleinen Gruppen also jede Woche einer mehr (schwer: 5 → 6 → 7 → 8 an Tag 22 → 9 an Tag 29).
  Im Kampf teilt das Spiel jede Monstergruppe auf bis zu drei Einheiten auf, auch die Bosse.
- **Wann fällt der Boss** (je 64 Partien, `BOSS=n node tests/fairness-hb.js …`; Boss fällt / Festung fällt):

  | Grundwert | vier „Menschen“ (Modell) | Computer normal |
  |---|---|---|
  | 1 (wächst auf 2 an Tag 8, 3 an Tag 15) | Tag 14 / Tag 11 | Tag 12 / Tag 10 |
  | 2 | Tag 27–29 / Tag 20 | Tag 16–18 / Tag 11 |
  | 4 | Tag 36–38 / Tag 32–34 | Tag 24–27 / Tag 18–20 |

  Computer auf schwer und brutal (Grundwert 4): Tag 34–37.
- **Echtes Spiel des Spielers** (12/2026, schwer, Königreich gegen Horde und zweimal Grabesbund, Stand vom Server): Durchbruch an
  **Tag 22** gegen 8 Bergriesen, Stärke 62.000 gegen 19.600 (3,2-fach), 15 % Verlust – genau das Ziel „etwa drei Wochen, ohne die ganze
  Armee zu verlieren“. Die Computer brachen an Tag 30, 32 und 34 durch (je 9 Bosse; passt zur Messung). An Tag 22 waren alle vier
  praktisch gleich stark (62.400 / 64.000 / 65.000 / 61.000). **Das Menschen-Modell lag hier zwei Wochen daneben** (Tag 36–38): ein
  echter Spieler baut schneller auf, als es annimmt – für den Zeitpunkt des Durchbruchs zählt das echte Spiel, nicht das Modell.
- **Helden:** der Abt von Seeon gewinnt als Computer 31–46 % (fair wären 25 %). Mit den Helden der Spieler (Juli, Arne, Stefan,
  David) im Menschen-Modell ist nichts auffällig. Kein Thema der Karte, noch offen.
- **Fraktionen** (Siegquote je Platz): vier „Menschen“ Horde 22 %, Königreich 27 %, Grabesbund 25 % (896 Partien, Aufbau der Horde
  100–107 % des Durchschnitts) – kaum ein Unterschied. Nur unter Computern auf **normal** liegt die Horde zurück: 14 % Siege (288
  Partien), Truppenstärke 86 / 78 / 77 % an Tag 14 / 21 / 28 (Königreich 105–108 %). Auf schwer und brutal uneinheitlich (17–31 %).
  Im echten Spiel des Spielers (schwer) war die Horde die stärkste Partei: ab Tag 14 108–126 % des Durchschnitts, schlug ihn an Tag 34,
  nahm die Festung und warf den Abt hinaus; danach rieb sie sich in 18 Kämpfen gegen alle auf. Ein Ausgleich für die Horde käme also
  höchstens für Computer auf „normal“ in Frage (nie für Menschen, die wären dann bevorzugt) – noch nicht entschieden. Erst prüfen, ob
  die Horde als Computer auf „normal“ auch auf anderen Karten langsamer aufbaut (dann ist es ein KI-Thema, kein Kartenthema).
- Im Computer-gegen-Computer-Lauf schlägt Platz 1 seinen Boss etwa zwei Tage später als die anderen (27 statt 24–25, „normal“).
  Ursache unbekannt, wirkt sich auf die Siege nicht aus; im Menschen-Modell nicht zu sehen.

### Nach dem Umbau mit Fluss, See, Sumpf und verschneiter Mitte (12/2026)

Gemessen ohne die drei Linden und mit Sichtweite 14 der Kanzel, je 128 Partien (eine Kontrolle mit Linden und Sichtweite 18, je 64 Partien, ergab dasselbe: Boss Tag 25–27 bzw. 36–38, Festung Tag 19 bzw. 32):

| Messung | Täler West/Ost/Nord/Süd | Stärke Tag 14/21/28 | Boss fällt | Festung fällt | beendet bis Tag 100 |
|---|---|---|---|---|---|
| vier Computer normal | 24 / 25 / 32 / 19 % | 92–109 % | Tag 24–27 | Tag 18–19 | 78 von 128, Ø 78 Tage |
| vier Menschen (`MENSCH=6,0.7,3`, hard) | 27 / 26 / 27 / 20 % | 96–104 % | Tag 35–39 | Tag 31 | 92 von 128, Ø 79 Tage |

Durchbruch und Aufbau sind unverändert gegenüber der Karte ohne Fluss (Boss Tag 24–27 bzw. 36–38). Die Täler sind genaue Kopien,
die Unterschiede in den Siegquoten sind Streuung (bei 128 Partien etwa ±4 Punkte je Tal).

- **Täler zufällig (07.12.2026, Wunsch des Spielers):** Bis dahin bekam Spieler 1 immer das linke Tal (Aschau). Jetzt lost `genWorld` die Täler aus; `HB_FEST=1` stellt die feste Reihenfolge wieder her (Test, `tests/fairness-hb.js` mit „dreh“).

### KI auf dieser Karte (13.12.2026, nach Arnes Partien)

**Anlass:** In Arnes Partien (Königreich gegen dreimal Grabesbund, normal; einmal mit Juli als Starthelden auf brutal) kam auf normal kein Computer
und auf brutal nur einer von drei in die Mitte, und die Täler der Computer blieben halb voll (Minen, Haufen, Truhen). Ausgewertet (Stände vom Server):
- Jeder Computer hatte auf normal bis Tag 17 nur **einen Helden** (zweiter erst ab Tag 10 und mit 3500 Gold, das Gold war aber jeden Tag verbaut).
- Auf normal griff die KI den Boss schon mit 1,6-facher Stärke an (Bosse haben Angriff/Verteidigung 22, ihr Wert unterschätzt sie) und verlor
  in fünf Partien fünfmal die ganze Armee.
- Auf brutal saßen fünf Helden mit zusammen ~100 000 Stärke tagelang tatenlos im leer geräumten Tal: allein schaffte keiner den Boss, gebündelt wurde nur für Städte und Helden.
- Wer zuerst in der Mitte steht, sperrt die anderen aus (die KI zieht nicht in Reichweite eines übermächtigen Feindes). Arne war auf normal
  zweimal an Tag 4–5 durch (der Boss hat dort erst 4 Mann). Nicht geändert.

**Geändert (nur diese Karte, nicht leicht):** Pass-Boss erst ab doppelter Stärke (`AI_BOSS_F=2.0`, seit 12/2026 2,1 – siehe unten; Rohwert `aiv` ohne Bedrohungsfaktor), dann aber wichtigstes Ziel
(`AI_BOSS_V`); `aiPassBoss`: reicht keiner allein, aber alle Helden und Garnisonen zusammen (90 %), bringen die anderen Helden dem stärksten ihre Truppen;
zweiter Held ab Tag 2, die Stadt mit Taverne hält dafür 2500 Gold zurück (`aiHbHire`, `aiHeroCap`).

**Boss-Schwelle 2,1 (12/2026, Wunsch des Spielers):** `AI_BOSS_F` 2,0 → 2,1, für beide Bergkarten. Zuerst war 2,2 gesetzt (die Nachmessung unten gilt für 2,2);
weil die Schwelle auch für das veröffentlichte „Hinterm Berg“ gilt, wurde daraus nur ein kleiner Schritt auf 2,1 – **mit 2,1 nachgemessen** (12/2026, zweimal `node tests/fairness-hb.js 64 normal 100 dreh`, vier Computer): Boss fällt Ø Tag 31–33 (2,0: 30; 2,2: 32–33), verlorene Boss-Angriffe je Partie und Computer 0,02–0,09 (2,0: 0,06–0,14; 2,2: 0,00–0,06), selbst durch den Pass 81–94 %, Festung fällt Ø Tag 27 (2,0: 26). Siege je Tal in den fünf Läufen dieser Runde zusammen (320 Partien, Schwellen 2,0–2,2): West 24, Ost 24, Nord 28, Süd 25 % – einzelne Läufe mit 64 Partien schwanken stark (ein Lauf Nord 47 %). Ein Mensch gegen drei Computer nicht neu gemessen. Grund: Gemessen kämpft der Boss
etwa 1,4-mal so stark, wie seine Stärkezahl sagt; bei genau doppelter Stärke gewann der Computer im Probekampf 78 % und verlor
dabei 73 % seiner Armee. „Die sollen dort ruhig Verluste haben“ – deshalb nicht mehr.
**Veröffentlichter Stand nachgemessen (12/2026, Boss ab 2,1 und Regel „Computer ohne Stadt“, `node tests/fairness-hb.js 64 <stufe> 100 dreh`, vier Computer):**
normal (64 Partien): Täler 23/25/27/25 %, Sitzplätze 23/28/27/22 %, Boss Ø Tag 30–32, Festung Ø Tag 27, verlorene Boss-Angriffe 0,02–0,05.
Schwer (6 Läufe, 384 Partien): Boss Ø Tag 31–33, Festung Ø Tag 27, Täler je Lauf 19–31 % ohne festes Muster; **Sitzplätze 20 / 26 / 26 / 28 %** –
Platz 1 liegt als Computer etwas hinten (einzelne Läufe 11–30 %). An der Regel für Computer ohne Stadt liegt es nicht: Gegenläufe mit
`SET="AI_HEIMATLOS=9999"` (4 Läufe, 256 Partien) 23 / 27 / 25 / 26 %, der Unterschied zu „mit Regel“ liegt im Zufallsbereich. Beide zusammen
(640 Partien) Platz 1 bei 21 % – knapp außerhalb des Zufallsbereichs, Ursache nicht gesucht (auf „normal“ nicht zu sehen; im echten Spiel sitzt
auf Platz 1 der Mensch, betroffen wäre nur ein Computer auf Platz 1).

**Nachgemessen mit 2,2** (12/2026, derselbe Stand, `node tests/fairness-hb.js 64 normal 100 dreh`, vier Computer; 2,0 über `SET='AI_BOSS_F=2.0'`, ein Lauf; 2,2 zwei Läufe):
Boss fällt Ø Tag 30 → 32–33, verlorene Boss-Angriffe je Partie und Computer 0,06–0,14 → 0,00–0,06, selbst durch den Pass 89–94 % → 83–98 %,
Festung fällt Ø Tag 26 → 27–28. Täler 22/25/28/25 % (2,0) bzw. 36/19/20/25 % und 27/28/17/28 % (2,2) – je 64 Partien, Schwankung.
Nicht neu gemessen: ein Mensch gegen drei Computer (früher 52 % Siege bei 2,0, 47 % bei 2,2 – Tabelle unten).

**Messung normal** (`EIN=1 TEAM=1 MENSCH=6,0.7,1.7 node tests/fairness-hb.js 100 normal 50`: ein „Mensch“ mit Königreich gegen drei verbündete Computer, je 100 Partien;
und `node tests/fairness-hb.js 64 normal 100 dreh`: vier Computer). Je Computer: selbst durch den Pass / verlorene Boss-Angriffe je Partie / Minen Tag 14:

| Boss-Faktor | 1 gegen 3: Pass | Boss verloren | Minen T14 | Helden T7 | Mensch gewinnt | 4 Computer: Pass (Tag) | Boss verloren | Festung fällt |
|---|---|---|---|---|---|---|---|---|
| vorher (1,6) | 86–89 % (Tag 28–30) | 0,5–0,6 | 4,0–4,2 | 1,0 | 68 % | 97–100 % (24–27) | 0,7–0,8 | Tag 20 |
| 2,6 | 58–80 % (28–33) | 0,0 | 4,5–5,4 | 2,0 | 37 % | 77–86 % (31–37) | 0,0 | Tag 29 |
| 2,2 | 73–91 % (20–30) | 0,0–0,15 | 4,6–5,3 | 2,0 | 47 % | 78–92 % (25–32) | 0,0–0,1 | Tag 24 |
| **2,0 (gewählt)** | 75–93 % (21–27) | 0,1–0,3 | 4,5–4,9 | 2,0 | 52 % | 88–94 % (25–30) | 0,1–0,2 | Tag 23 |

Mit 2,6 wartet die KI zu lange (früher schwächten ihre verlorenen Angriffe den Boss, der nächste klappte dann). 2,0 kommt fast so oft durch wie vorher,
verliert dabei kaum noch Armeen, hat doppelt so viele Helden und mehr Minen. Die Simulation bildet einen Menschen, der wie Arne an Tag 4 durchbricht,
nicht nach – sie zeigt nur, ob die Computer klüger aufbauen.

**Messung brutal** (gleiche Aufrufe mit `brutal`): 1 gegen 3 – Computer durch den Pass vorher 76–85 % an Tag 24–25, jetzt 78–84 % an Tag 15–16,
der „Mensch“ gewinnt vorher 3 %, jetzt 0 % (Partie im Schnitt an Tag 26 vorbei). Vier Computer – vorher 88–97 % an Tag 35–37, jetzt 84–92 % an Tag 25–29,
Festung vorher Tag 30, jetzt Tag 21. Brutal bricht also gut eine Woche früher durch.

**Nachtrag 14.12.2026 (Wunsch des Spielers):** Pass-Bosse starten mit 6 statt 4 Mann und wachsen nur jede zweite Woche um 8 % (`HB_BOSS=6`, `HB_BOSS_WOCHEN=2`).
Die Reichweite eines Feindes endet am Boss (`aiReachMap`): wer hinter dem Boss wartet, gilt als sicher, weil der Feind erst den Boss schlagen müsste.
Schnee rechnet die Reichweite schon immer mit (`tcost`). Auf **brutal** bündelt der Computer sofort: nur der stärkste Held kämpft,
die anderen sammeln ein und bringen Truppen (`AI_HB_EINER`). Zum Ausgleich bekommt der brutale Computer zu Beginn mehr Truppen in die Garnison
(`HB_BRUTAL_GAR`, etwa 3700–4400 Stärke; die Behausungen wachsen nicht schneller).

**„Super-Arne“** (`ARNE=1` in `tests/mensch-modell.js`): kauft an Tag 1–2 eine Taverne und bis zu drei weitere Helden, bündelt alles beim Haupthelden
und kämpft 30 % besser (`MENSCH=3,0.7,1.3`). Messung `ARNE=1 EIN=1 TEAM=1 MENSCH=3,0.7,1.3 node tests/fairness-hb.js 100 brutal 50`, je 100 Partien:

| brutal, Arne gegen 3 verbündete Computer | Computer durch den Pass | Arne durch den Pass | Arne verliert am Boss | Festung fällt | Arne gewinnt |
|---|---|---|---|---|---|
| ohne Bündeln und Garnison | 64–78 % (Tag 19–20) | 83 % (Tag 15) | 0,56 | Tag 16 | 20 % |
| **mit (gewählt)** | 87–92 % (Tag 13) | 57 % (Tag 14) | 0,43 | Tag 13 | 15 % |

Auf normal (Boss 4 wöchentlich → 6 alle zwei Wochen): Arne durch an Tag 12 → 13, Computer durch den Pass 55–59 % → 37–51 %, Arne gewinnt 71 % → 89 %.

### „Weiterspielen“ behält die vorab gemalte Karte (22.12.2026)

Die Schneetanne wurde erst nach „Weiterspielen“ geladen. Beim Laden selbst fiel das nicht auf; sobald beim ersten Schieben eine neue Kachel nötig war,
ging das Bild an die Werkstatt und verwarf alle im Menü gemalten Kacheln samt Übersicht. Jetzt lädt das Menü sie vorher (`KARTEN_EXTRA`).
Gemessen (je 3 Läufe, nachgeahmtes iPhone 13, ungedrosselt, Westtal; ein Stück zur Kartenmitte geschoben):

| | verworfen | vorbereitete Kacheln weg | Karte steht nach „Weiterspielen“ | Karte steht nach dem ersten Schieben |
|---|---|---|---|---|
| vorher | 1× | 15 von 15 | 452–475 ms | 1364–1410 ms |
| jetzt | 0× | 0 von 15 | 461–478 ms | 1026–1038 ms |

## Offen

- **Horde als Computer auf „normal“** baut hier langsamer auf (siehe Messung) – Ursache und andere Karten prüfen, bevor etwas ausgeglichen wird.
- **Abt von Seeon** gewinnt als Computer zu oft – untersuchen, betrifft vermutlich alle Karten mit langem Aufbau.
- **KI gegen Menschen** auf dieser Karte nicht gemessen (`tests/schwierigkeit.js` kennt die Karte noch nicht).
- Aussehen: die Täler sind Drehkopien und sehen dem echten Gebirge kaum ähnlich. Deshalb stehen die **Talnamen** (Priental, Achental,
  Trauntal, Tirol) seit 12/2026 nicht mehr auf der Karte (Wunsch des Spielers; `R.n` bleibt nur als Bezeichnung im Code und in dieser
  Datei, der Test prüft, dass sie nicht als Beschriftung auftauchen). Orte, Gipfel, Almen, Seen und Pässe bleiben benannt.
  Beschriftungen liegen im Spielstand (`G.labels`) – laufende Partien behalten die Namen. Die frühere Fassung mit vier eigenen Formen
  steht im Git (`574afb6`).
- **Fluss** (Frage des Spielers, nicht gebaut): fair geht nur im Vorlagental – `terrHinterm` kopiert ihn dann in alle vier Täler
  (jeder Fluss fließt um eine Vierteldrehung gedreht, also in vier verschiedene Himmelsrichtungen). Wasser ist unpassierbar, also
  braucht er ein bis zwei Brücken (`bridge`) oder muss am Rand entlang; er teilt das Tal und verlängert Wege, die Fundplätze rechnet
  `landmarksHB` dann neu (weiter in allen Tälern gleich). Danach Durchbruchstag neu messen.
- Passnamen sagen dem Spieler nichts (nicht schlimm); Alternative: nach den Bossen benennen.
- Eigener Text am Spielende, eigene Schatztexte (`CHEST_TXT`) für die vier Schätze der Mitte.
- Online-Spiel auf der Karte prüfen. Bergbahnen (je Tal eine) hat der Spieler vorerst zurückgestellt.
