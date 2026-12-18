# Karte „Teams hinterm Berg“

Stand und Messungen der zweiten Bergkarte (12/2026). Kartenschlüssel `'teamberg'`. Code: Abschnitt „Karte ‚Teams hinterm Berg‘“ in
`index.html` (`TB`, `tbRot`, `tbSp`, `tbKessel`, `tbSitze`, `terrTeamberg`, `landmarksTB`, `tbFestung`), Talgruppen der Einrichtung
(`tbGruppen`, `tbMark`, `TB_FARBE`), gemeinsame Regeln beider Bergkarten über `bergKarte()`. Tests `teams hinterm berg: …` und
`ki: teams hinterm berg …` in `tests/run.js`, Messung `tests/fairness-tb.js`. Die Vorlage und ihre Lehren stehen in
`KARTE-HINTERM-BERG.md` – zuerst lesen.

## Entscheidungen des Spielers (12/2026)

- Wie „Hinterm Berg“ (vier gleiche, gedrehte Täler um eine umkämpfte Mitte), aber **8 Startorte, zwei je Tal**; gedacht für
  4 Teams zu zweit, ein Team startet im selben Tal. Etwa so groß wie „Riesig“: 113×113 (ungerade, Festung genau in der Mitte).
- **Keine Einschränkung bei der Aufteilung:** auch allein, zu zweit oder zu acht jeder gegen jeden.
- **Startorte gespiegelt, ein Pass:** jedes Tal ist in sich spiegelgleich, ein Startort je Talhälfte, dazwischen der Fluss,
  der Pass mit einem Boss genau auf der Achse.
- **Bewachte Brücken:** der Fluss trennt die Talhälften; hinüber (und zum Pass) geht es nur an einem Wächter vorbei.
- **Boss wie bei „Hinterm Berg“** (`HB_BOSS`, `HB_BOSS_WOCHEN`, dieselben vier Bosse).
- **Mitte stärker:** besetzte Festung und mehr Beute.
- In der Einrichtung zeigen Rahmen und Schild „Tal A“–„Tal D“, wer zusammen in einem Tal startet.

## Aufbau

**Fair durch Bauweise:** Es gibt nur eine halbe Vorlage – die Nordhälfte des Westtals. Die Südhälfte ist ihr Spiegelbild
(Achse = Zeile 56), die anderen drei Täler sind Vierteldrehungen. Alle 8 Startorte sind dadurch Feld für Feld und Objekt für
Objekt gleich (4 Drehungen × Spiegelung); unterscheiden dürfen sich nur Namen, die Boss-Art und die Art der Artefakte in der Mitte.

- `terrTeamberg` baut das Westtal wie `terrHinterm` (Ellipsen `TB.form` mit verrauschtem Rand, `cand`/`zone` lassen Grate
  stehen), liest Rauschen aber nur über die gefaltete Zeile, rechnet reihenfolgeabhängige Schritte (sicherer Weg Stadt → Tor)
  nur für die Nordhälfte und spiegelt. `TB.dbg.spiegel` und `TB.dbg.konflikt` müssen 0 sein.
- `TB.own`: −1 nichts, 0–3 Tal, 4 Mitte, 5+ Pass. `TB.halb`: Sitz 0–7 (= Tal×2+Hälfte) je Talfeld, Achsfelder −1.
  Jedes begehbare Feld hat `own ≥ 0` (auch Brücken).
- **Fluss** auf der Achse vom Kartenrand bis zum See vor dem Pass (`TB.arm`: je Spalte, wie weit der Arm von der Achse
  abweicht; Arm plus Spiegelbild = Wildfluss mit bewaldeten Inseln). Jede Spalte ist vom Arm bis zum Spiegelarm durchgehend
  unbegehbar – niemand schlüpft schräg durch. Zwei **Brücken** (`TB.bruecke`, Spalten auf geraden, ein Feld breiten Stücken).
- **Tor:** Der Pass ist ein gerader, ein Feld breiter Gang auf der Achse. Sein erstes Feld (`TB.tor`) ist von jeder Talhälfte
  nur schräg über ein Uferfeld zu erreichen. Der sichere Weg Stadt → Tor (`TB.pfad`) bleibt frei von Funden und Sperrzonen.
- **Achswächter** (`wache:1`): auf jeder Brücke und auf dem Tor steht ein Wächter; er sperrt das Feld selbst. Wie die Bosse
  schließen sie sich nie an und fliehen nie (`monMood`) – ohne Kampf erreicht keine Talhälfte die andere. In der Mitte des
  Passes steht der Boss.
- **Inventar je Talhälfte = ein ganzes Tal von „Hinterm Berg“** (gemeinsame Liste `HB_INV`, 4 Gipfelkreuze, 2 Almen,
  Aussichtskanzel, die drei Linden, Einödhof, Erzmine). `landmarksTB` sucht Plätze nur in der Nordhälfte der Vorlage und setzt
  jedes Objekt über `put` in alle 8 Lagen.
- **Mitte:** Kessel `tbKessel` (Radius 15, ganz verschneit, dreh- und spiegelsymmetrisch, im ersten Achtel gerechnet).
  Je Viertel in Randnischen: zwei Goldminen, zwei Artefakte (eines die Krone der Könige); auf jeder Diagonale eine
  Doppelnische Venedigermandl → benannte Schatztruhe → Kristallmine. Frei liegend je Viertel 2× 3000 Gold, 2× 10 Kristall,
  2× 12 Holz, 2× 12 Erz, auf jeder Diagonale eine Alm.
- **Festung Reit im Winkl:** neutral, Zitadelle, Taverne, Behausungen 1–5, Garnison aus den Einheiten 1–6 ihrer Fraktion
  (`tbFestung`), `TB_FESTUNG` × Start-Boss × Monsterfaktor der Stufe – auf „normal“ rund 29 400 Stärke, je Fraktion gleich.
  Die Garnison wächst nicht.
- **Startorte** (`tbSitze`): Die Regel steht einmal in `tbGruppen(teams)` (ohne Zufall; färbt auch die Zeilen im
  Mitspieler-Dialog): Teams in der Reihenfolge ihres ersten Platzes; solange ein Team zwei Unplatzierte hat und ein Tal ganz
  frei ist, kommen beide ins selbe Tal; die Übrigen einzeln zuerst in ein leeres Tal, sonst neben einen Verbündeten, sonst in
  die erste freie Hälfte. Welches Tal und welche Hälfte, wird ausgelost (`HB_FEST=1`: der Reihe nach). Unbesetzte Startorte
  sind bewachte neutrale Städte.
- **Stellschrauben** (`let`, Messungen setzen sie über `SET=…`): `TB_WACHE=[[4,1.2],[4,1.5],[5,2.2]]` (Stufe und Faktor für
  Brücke am Talende, Brücke zur Talmitte, Tor), `TB_FESTUNG=2`, `TB_MITTE=[3,3,4]` (Wächter vor Goldmine, Artefakt,
  Schatz mit Kristallmine).

**Kennzahlen** (`TB.dbg`): begehbare Felder je Talhälfte 574 (ein Tal von „Hinterm Berg“: 555), Weg Stadt → Festung 5520
(dort 4058), fernster Punkt der Hälfte 3455 (dort 4054 – die Hälfte ist kompakter, die Funde liegen dichter).

**KI:** `aiHbHire`, `aiHeroCap` (zweiter Held ab Tag 2), `aiPassBoss`, Winterwald und die brutale Startgarnison gelten für
beide Bergkarten. `aiPassBoss` greift erst, wenn der Torwächter gefallen ist (vorher gibt es keinen Weg zum Boss).

## Messung

`node tests/fairness-tb.js <Partien> [Stufe] [Höchsttag] [teams|ffa|zwei|solo]` – `teams` = 4 Teams × 2 abwechselnd ziehend
(wie die Voreinstellung), `ffa` = zu acht jeder gegen jeden, `zwei` = 2 Teams × 2, `solo` = 4 Einzelne. `MENSCH=6,0.7,3` davor:
alle nach dem Menschen-Modell; `SET="…"` für Stellschrauben; `JOBS=2` für weniger Seiten zugleich. Sinnvoll sind Vielfache von
24 Partien (96 Partien: eine Siegquote je Tal schwankt um etwa ±4 Punkte). 96 Partien `teams` bis Tag 100 dauern allein etwa
8 Minuten.

**Wie entzerrt wird:** Tal und Hälfte lost das Spiel aus (das Skript liest sie am Ort der Hauptstadt aus `TB.halb`), Fraktionen
wandern je Partie einen Platz weiter, acht verschiedene Starthelden werden je Block von 8 Partien neu gemischt und rücken darin
je Partie einen Platz weiter. Einschränkung: Platz i und Platz i+4 teilen sich wegen `tbGruppen` immer ein Tal – ein Vorteil der
Zugreihenfolge lässt sich nicht vom Talpaar trennen.

**Messwerte:** noch nicht eingetragen – die ersten Läufe (je 96 Partien `teams`, `ffa` und `teams` nach dem Menschen-Modell) rechnen noch.

## Offen

- **Wächter fallen in zwei Wellen:** Die Stärke der Computer springt mit dem Rekrutieren an Tag 8; ein Achswächter fällt
  deshalb entweder an Tag 2–5 oder erst danach. Enger an „Ende der ersten Woche“ ginge es nur über die KI.
- **Fraktion „automatisch“:** alle Verbündeten spielen die Fraktion des Spielers, alle Gegner zusammen eine andere (wie auf
  den Zufallskarten). Bei vier Teams wäre je Team eine eigene stimmiger – nicht entschieden.
- **Stadtbilder** für Sachrang, Unterwössen, Ruhpolding, Inzell, Walchsee, Kössen fehlen (`TOWN_IMG`), dort erscheint das
  Bild der Fraktion.
- Online-Spiel auf der Karte ist nicht ausprobiert (Server nimmt bis 10 Plätze, keine Kartenliste).
- Eine Partie mit einem Menschen ist nur angespielt, nicht durchgespielt.
