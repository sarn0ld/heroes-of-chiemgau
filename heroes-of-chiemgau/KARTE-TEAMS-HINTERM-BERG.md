# Karte „Teams hinterm Berg“

Stand und Messungen der zweiten Bergkarte (12/2026). Kartenschlüssel `'teamberg'`. Code: Abschnitt „Karte ‚Teams hinterm Berg‘“ in
`index.html` (`TB`, `tbRot`, `tbSp`, `tbKessel`, `tbSitze`, `terrTeamberg`, `landmarksTB`, `tbFestung`), Talgruppen der Einrichtung
(`tbGruppen`, `tbSitze` mit `tal`), gemeinsame Regeln beider Bergkarten über `bergKarte()`. Tests `teams hinterm berg: …` und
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
- **Einrichtung:** vier feste, einheitliche Rahmen = vier Täler mit je zwei Startorten: Platz 1+5 (Blau, Türkis), 2+6 (Rot,
  Rosa), 3+7 (Gelb, Orange), 4+8 (Grün, Lila) – Farben siehe „Eigene Farbfolge der Plätze“. **Wer im selben Rahmen steht, startet im selben Tal** – keine automatische
  Verteilung, die Zeilen wandern nie; Teams sind frei (Verbündete in verschiedenen Tälern, Gegner im selben Tal erlaubt).
  „Verbündete starten zusammen“ ist nur noch die Voreinstellung (Teams 1,2,3,4,1,2,3,4). Ein leerer Platz („—“) bleibt im
  Spiel eine bewachte neutrale Stadt. In der Zeile steht die Spielerfarbe („● Rot“) statt „Spieler n“, Zugreihenfolge
  unverändert; kein Schild „Tal …“, keine Talfarben. Welches echte Tal ein Rahmen wird und welche Hälfte jeder, wird beim
  Start ausgelost. (Verlauf: zuerst bunte Rahmen mit Schild, dann nach `tbGruppen` sortierte, wandernde Rahmen – beides
  vom Spieler verworfen.) Technisch: der Start gibt jedem Spieler `tal` (0–3) mit, `tbSitze` setzt danach.
- **Eigene Farbfolge der Plätze** (Wunsch des Spielers): Platz 1 Blau, 2 Rot, 3 Gelb, 4 Grün, 5 Türkis, 6 Rosa, 7 Orange,
  8 Lila (`TB_FARBEN`, Indizes in `PCOL`) – so stehen in den Rahmen Blau+Türkis, Rot+Rosa, Gelb+Orange, Grün+Lila. Nur die
  Farben sind anders; Rahmen (Platz k und k+4), Zugreihenfolge und Voreinstellung 1,2,3,4,1,2,3,4 bleiben. Der Start gibt je Spieler `farbe` (Farbe der Dialogzeile) mit, weil leere
  Plätze wegfallen und die Spielernummern aufrücken; `genWorld` nimmt sie für Farbe und „Computer (…)“. Alle Stellen lesen
  die Farbe über `platzFarbe`/`platzFarbName`; im Spiel gilt die gespeicherte `G.players[i].color` (vorher angefangene
  Spiele behalten ihre alten Farben, die Farbnamen folgen der gespeicherten Farbe).
- **Startstädte nur mit vorhandenen Stadtbildern** (statt neuer Orte ohne Bild): Westtal Prien am Chiemsee (Nordhälfte) und
  Aschau im Chiemgau (Süd), Nordtal Marquartstein (West) und Traunstein (Ost), Osttal Ruhpolding (Nord) und Bad Reichenhall
  (Süd), Südtal Kufstein (West) und Walchsee (Ost). Alle haben Bilder für alle drei Fraktionen (`TOWN_IMG`).
- **Wächter auf Brücken und am Tor verhalten sich wie normale Kreaturen:** sie können fliehen oder sich anschließen
  (vorher wie die Bosse weder noch). Die Bosse verhandeln weiter nie.

## Aufbau

**Fair durch Bauweise:** Es gibt nur eine halbe Vorlage – die Nordhälfte des Westtals. Die Südhälfte ist ihr Spiegelbild
(Achse = Zeile 56), die anderen drei Täler sind Vierteldrehungen. Alle 8 Startorte sind dadurch Feld für Feld und Objekt für
Objekt gleich (4 Drehungen × Spiegelung); unterscheiden dürfen sich nur Namen, die Boss-Art, die Art der Artefakte in der Mitte
und – nur in der Spiegelung – die Einheit der vier Wachen vor Goldminen und Artefakten in der Mitte (Einhorn Stufe 6, Seraph,
  Behemoth, Knochendrache Stufe 7; am Start gleich stark, in der Drehung gleich).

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
- **Achswächter** (`wache:1`): auf jeder Brücke und auf dem Tor steht ein Wächter; er sperrt das Feld selbst. Das Merkmal dient
  nur zum Erkennen (Tests, Messskript): im Spiel verhalten sie sich wie normale Kreaturen (`monMood`), fliehen also vor großer
  Übermacht oder schließen sich an – ohne Kampf, Flucht oder Anschluss erreicht keine Talhälfte die andere. In der Mitte des
  Passes steht der Boss (verhandelt nie).
- **Inventar je Talhälfte = ein ganzes Tal von „Hinterm Berg“** (gemeinsame Liste `HB_INV`, 4 Gipfelkreuze, 2 Almen,
  Aussichtskanzel, die drei Linden, Einödhof, Erzmine) **plus die Zugabe `TB_MEHR`** (seit 12/2026, siehe unten) **plus Ecke und
  Diagonale** (Alm und bewachtes Artefakt in der Bucht der Kartenecke, Aussichtsplattform am Grat; siehe „Ecken und Diagonalen“). `landmarksTB`
  sucht Plätze nur in der Nordhälfte der Vorlage und setzt jedes Objekt über `put` in alle 8 Lagen. `HB_INV` bleibt unverändert,
  „Hinterm Berg“ entsteht bitgleich wie vorher.
- **Zierde (Wünsche des Spielers 12/2026):** Täler mit Seitental und Ausläufer zum Kessel hin, verrauschter Rand, Felsköpfe im
  Tal. Welche unbegehbaren Felder Wald und welche Fels sind, ist **nicht** gespiegelt (jedes Tal sieht anders aus; im Spiel
  hängt nichts davon ab): Fels in Stöcken und Kämmen (`TB_FELS`), zur Mitte hin mehr, am Talrand ein Waldsaum – außer auf dem
  Grat der Diagonalen und in den Kartenecken, die in allen Tälern Fels sind (`fels`, siehe „Ecken und Diagonalen“). Fels in einem
  welligen Gürtel um den Kessel (etwa Kessel + 10) wird als Schneeberg gezeichnet (`tbSchneeMaske`, `tbSchneeberg`, Maske
  `hbWinterM` mit 1 = Winterwald, 2 = Schneeberg, auch in der Kachel-Werkstatt). Die Aussichtskanzel steht am Ende des
  Ausläufers am Waldrand (Westtal Nordhälfte auf 34,48), 23,4 Felder von der Festung: mit Sichtweite 18 deckt sie Tor, Pass
  (alle 10 Felder), Boss und 163 Felder der Mitte auf (nachgemessen 12/2026 mit der Regel von `reveal`, dx²+dy² ≤ r²+1; streng
  im Kreis r = 18 wären es 158), die Festung nicht (so gewollt).
- **Mitte:** Kessel `tbKessel` (Radius 15, ganz verschneit, dreh- und spiegelsymmetrisch, im ersten Achtel gerechnet).
  Je Viertel in Randnischen: zwei Goldminen, zwei Artefakte (eines die Krone der Könige); auf jeder Diagonale eine
  Doppelnische Venedigermandl → benannte Schatztruhe → Kristallmine. Frei liegend je Viertel 2× 3000 Gold, 2× 10 Kristall,
  2× 12 Holz, 2× 12 Erz, auf jeder Diagonale eine Alm. Wachen der Mitte: je Viertel fünf verschiedene Einheiten – vor
  Goldminen und Artefakten Einhorn, Seraph, Behemoth, Knochendrache (`TB_KESSEL7`, fest, gleich stark), auf der Diagonale das
  Venedigermandl; sie wachsen nur jede zweite Woche (Merkmal `kessel`, `TB_KESSEL_WOCHEN`) – siehe „Zweite Runde“ unter „Rückmeldung nach der Partie mit Diplomatie“.
- **Festung Reit im Winkl:** neutral, Zitadelle, Taverne, Behausungen 1–5, Garnison aus den Einheiten 1–6 ihrer Fraktion
  (`tbFestung`), `TB_FESTUNG` (1,75) × Start-Boss × Monsterfaktor der Stufe – auf „normal“ rund 25 800 Stärke (bis 12/2026 mit 2: 29 400),
  je Fraktion gleich.
  Die Garnison wächst nicht.
- **Startorte** (`tbSitze`): mit `tal` je Spieler (aus der Einrichtung; 0–3, höchstens zwei je Tal) genau diese Talgruppen.
  Ohne gültiges `tal` (Tests, `tests/fairness-tb.js`, alte Aufrufe) gilt die Regel `tbGruppen(teams)` (ohne Zufall): Teams in der Reihenfolge ihres ersten Platzes; solange ein Team zwei Unplatzierte hat und ein Tal ganz
  frei ist, kommen beide ins selbe Tal; die Übrigen einzeln zuerst in ein leeres Tal, sonst neben einen Verbündeten, sonst in
  die erste freie Hälfte. Welches Tal und welche Hälfte, wird ausgelost (`HB_FEST=1`: der Reihe nach). Unbesetzte Startorte
  sind bewachte neutrale Städte.
- **Stellschrauben** (`let`, Messungen setzen sie über `SET=…`): `TB_WACHE=[[4,1.2],[4,1.5],[5,2.2]]` (Stufe und Faktor für
  Brücke am Talende, Brücke zur Talmitte, Tor), `TB_FESTUNG=1.75`, `TB_MITTE=[3,3,4]` (Wächter vor Goldmine, Artefakt,
  Schatz mit Kristallmine), `TB_KESSEL_WOCHEN=2` (Kreaturen der Mitte wachsen nur alle so viele Wochen), `TB_FELS=.555` (Anteil Wald zu Fels; höher = mehr Wald), `TB_LUECKEN=8` (höchstens so viele Lücken
  zwischen den Buchten je Hälfte), `TB_LUECKE_MIN=5` (nur wo der Weg außen herum mindestens so viele Schritte länger ist),
  `TB_SPERRE=0` (so viele Felder darf eine Kreatur oder ein bleibendes Objekt vom Weg ohne Kampf abschneiden), `TB_NISCHE=250`
  (bewachte Dinge eher in Nischen: Abzug je neu gesperrtem Feld, in Hundertsteln eines Schritts), `TB_PLATTFORM=12` (Sichtweite
  der Aussichtsplattformen), `TB_ECKFELS=20` (Fels in den Kartenecken bis etwa x+y ≤ so viel). Die Zugabe selbst steht in
  der Liste `TB_MEHR` (`const`), Bucht, Steig, Pfad und Plattform als Felder der Vorlage in `TB` (`bucht`, `steig`, `eckAlm`,
  `eckArt`, `sichtWeg`, `platt`).

**Kennzahlen** (`TB.dbg`): begehbare Felder je Talhälfte 731 (vor Ecke und Diagonale 683, vor den Lücken 670; ein Tal von
„Hinterm Berg“: 555), Weg Stadt → Festung 5579 (dort 4058), fernster Punkt der Hälfte für das Inventar 3121 (ohne die neuen
Felder gemessen; dort 4054 – die Hälfte ist kompakter, die Funde liegen dichter; die Bucht der Ecke liegt 4911 entfernt),
`luecken` = Felder je geöffneter Lücke (4, 4, 2, 3), `locker` = aufgelockerte Waldfelder (13), `ecke` = Entfernung,
Stufe, Faktor und Einheit der Wache am Artefakt der Ecke, `sicher` = ohne Kampf erreichbare Felder / alle (592/731).
Gelände der ganzen Karte: 52 % begehbar, 24 % Wald, 21 % Fels, 3 % Wasser (vor Ecke und Diagonale 49/29/19/3).

## Rückmeldung nach dem Probespielen (12/2026): Lücken, mehr Funde, mehr Kreaturen

Wörtlich vom Spieler: „Der Wald bildet Buchten. Es wäre schön, wenn man zwischen den Buchten auch hin und her kommt. Also wenn
ein paar Lücken zwischen den Waldstücken wären, damit man nicht überall einen Helden mit Einheiten braucht, um weiterzukommen.“
Und: „Mir kommt sehr wenig vor, was da rumliegt und wie viele neutrale Einheiten rumstehen. Ist das bei der anderen Karte auch
so wenig? Ist ja richtig schwierig, da was aufzubauen.“ (Im Umkreis von 20 Schritten um die Startstadt lagen je 100 Felder
2,6 Funde und 3,5 Kreaturen; „Hinterm Berg“ 3,5/3,3, Chiemgau, Haberer & Habsburger und Zufallskarten rund 5 und 4–4,5.)

**Befund:** Die Talhälfte war schon fast ein einziges offenes Gebiet mit Waldzungen – abgeschlossene Kessel gab es kaum. Der
Eindruck „überall braucht man eine Armee“ kam von den Kreaturen: Die frei stehenden aus `HB_INV` landeten oft genau in den
Engstellen zwischen zwei Waldzungen, die Wächter der Funde standen auf der Seite zur Stadt, also im Durchgang. Ohne Kampf
erreichte man von der Stadt aus 458 von 670 Feldern (68 %); 5 Kreaturen sperrten einen Durchgang (die obere Bucht an der
Kampenwand war nur über eine Kette von Wächtern zu erreichen).

**Geändert (nur `teamberg`):**
- **Lücken** (`terrTeamberg`, nach dem Zuwachsen abgeschnittener Flecken): Wo zwei Stellen der Nordhälfte nur durch einen
  dünnen Riegel (1–4 Felder Wald oder Fels) getrennt sind, der Weg außen herum aber mindestens `TB_LUECKE_MIN` Schritte länger
  ist, wird der Riegel 2–3 Felder breit geöffnet (größte Abkürzung zuerst, mindestens 7 Felder von einer früheren Lücke, Breite
  nach dem gefalteten Rauschen unregelmäßig; schräge Lücken als Treppe mit geraden Nachbarn, damit kein Schachbrett entsteht).
  Geöffnet wird nur im Dreieck x < y−2, mindestens 2 Felder weg von Mitte, Pass und den Ansprüchen der anderen Drehlagen, nicht
  in den letzten 4 Zeilen vor dem Fluss und nicht in Felsen mit fester Bedeutung (Gipfel, Pass, Nischen, Fluss) – die Hälfte
  bleibt nach außen dicht. Ohne Zufallszahlen, gespiegelt. Ergebnis: 4 Lücken mit 13 Feldern je Hälfte (u. a. eine zweite
  Verbindung von der Kampenwand-Bucht ins Tal); mehr fand der Algorithmus nicht, weil es kaum lange Umwege gibt. Die Felder der
  Lücken merkt sich `TB.luecke`; dort und daneben stellt `landmarksTB` keine Wächter und kein Ding hin.
- **Kreaturen bewachen Dinge, keine Durchgänge** (`landmarksTB`): `R0` = von der Stadt ohne Kampf erreichbare Felder der
  Vorlage-Hälfte (gesperrt sind Felder neben Kreaturen und bleibende Objekte; die Felder neben den Achswächtern von Anfang an).
  Jeder Wächter und jedes bleibende Objekt darf davon außer den Feldern, die es selbst belegt oder bewacht, höchstens
  `TB_SPERRE` (= 0) abschneiden; Wachplätze ohne anderes Objekt daneben, nicht neben einer anderen Kreatur, nicht am
  Brückenkopf. Bewachte Dinge suchen eher Nischen (kleinere Wachzone, `TB_NISCHE`). Die acht frei stehenden Kreaturen aus
  `HB_INV` stellen sich an ein unbewachtes Ding (Truhe, starker Haufen, Brunnen, Kapelle, Maibaum; nicht näher als 5 Schritte
  an der Stadt), dessen Entfernung zu ihrer passt; kleine Haufen (Gold < 800, Kristall < 5, Holz/Erz < 10) bleiben frei.
- **Zugabe `TB_MEHR`** (14 Funde, 7 davon mit Wächter, keine Minen, höchstens ein Artefakt): frei nahe der Stadt 5 Holz, 5 Erz,
  500 Gold, eine Truhe, 6 Holz, 3 Kristall, 600 Gold; bewacht weiter weg 12 Erz (Stufe 3), Truhe (3 ×1,2), 1500 Gold (4),
  7 Kristall (4 ×1,2), Truhe (4 ×1,3), 15 Holz (5), ein Artefakt (5 ×1,3). Gemischt mit `HB_INV` nach Entfernung gesetzt.
- Die Mitte (Kessel, Festung, Nischen) ist unverändert.

**Zahlen je Talhälfte (alle 8 gleich), vorher → nachher:**

| | vorher | nachher |
|---|---|---|
| begehbare Felder | 670 | 683 |
| ohne Kampf erreichbar (Felder neben Kreaturen gesperrt; unbewachte Gebäude zählen als besuchbar) | 458 (68,4 %) | 546 (79,9 %) |
| davon außerhalb der Wachzonen | 86 % | 100 % |
| Funde (Haufen, Truhen, Artefakte) | 21 (13 Haufen, 6 Truhen, 2 Artefakte) | 35 (23 Haufen: 7 Gold, 6 Holz, 5 Erz, 5 Kristall; 9 Truhen; 3 Artefakte) |
| davon unbewacht / bis 8 Felder um die Stadt | 15 / 6 | 18 / 12 |
| Kreaturen | 20 | 27 |
| davon neben einem Ding / sperren einen Durchgang | 12 / 5 | 27 / 0 |
| Minen | 6 | 6 |

Der Richtwert des Auftrags (85 % ohne Kampf erreichbar) ist mit 26–28 Kreaturen nicht zu schaffen, wenn die Felder neben den
Kreaturen mitzählen: jede sperrt im Mittel etwa 4–5 begehbare Felder (gemessen 137 von 683 Feldern in Wachzonen, also höchstens
80 %). Außerhalb der Wachzonen ist jetzt alles ohne Kampf erreichbar. Tests: „Funde … 33–35 und Kreaturen 26–28“ und „ohne
Kampf erreicht man … mindestens 78 %“ (beide gegen den alten Stand rot: 21 Funde bzw. 68,4 %).

**Fairness und Tempo** nach der Änderung: Kontrolllauf im Abschnitt „Messung“ („Nach ‚Lücken, mehr Funde, mehr Kreaturen‘“;
nicht neu gemessen: jeder gegen jeden, zu zweit im Tal, Menschen-Modell, schwer/brutal). Die Erzeugung der Karte dauert etwas länger (gemessen am Rechner etwa 90–180 statt 50–110 ms,
die Suche nach Wach- und Lückenplätzen).

**KI:** `aiHbHire`, `aiHeroCap` (zweiter Held ab Tag 2), `aiPassBoss`, Winterwald und die brutale Startgarnison gelten für
beide Bergkarten. `aiPassBoss` greift erst, wenn der Torwächter gefallen ist (vorher gibt es keinen Weg zum Boss).

## Rückmeldung nach der Partie mit Diplomatie (12/2026): Wachen der Mitte

> **Überholt:** Dieser Abschnitt beschreibt den Zwischenstand der ersten Runde (Kreaturen der Mitte wachsen nicht, zwei
> Behemoths, Test „Kreaturen der Mitte wachsen nicht …“). Gültig ist „Zweite Runde“ weiter unten: fünf verschiedene
> Einheiten, Wachstum jede zweite Woche, Test „Kreaturen der Mitte wachsen nur jede zweite Woche …“.

**Was passiert war:** Der Spieler spielte Königreich mit einem Helden mit Diplomatie 3. Damals loste `landmarksTB` je Partie
**eine** Stufe-7-Einheit für alle acht Goldminen-Wachen und eine für alle acht Artefakt-Wachen aus (auch aufgewertete Formen).
In seiner Partie waren beide Seraphen – alle 16 Stapel schlossen sich ihm kampflos an (rund 135 Seraphen; wer schon Seraphen
führt, bekommt +25 % Anschlusschance), seine Stärke sprang in fünf Tagen von 111 000 auf 590 000. Die Computer waren ab Tag 13 in
der Mitte, hatten aber bis Tag 21 keine Mine der Mitte genommen; die Wachen wuchsen jede Woche um 8 % mit.

**Entscheidungen des Spielers:** „Ich würde in der Mitte verschiedene Wachen aufstellen. Vielleicht von jedem Volk welche? Dann
ist es fairer verteilt und es schließen sich nicht alle direkt an.“ – „Die Computer sollen die Mitte einnehmen. […] Ich würde
dort lieber die Garnison nicht anwachsen lassen, damit der Computer sich traut.“ (Die Festungsgarnison wuchs schon vorher nicht;
gemeint und gebaut ist: die Kreaturen der Mitte wachsen nicht.) Diplomatie als Taktik bleibt erlaubt, die Regel zum Anschließen
(`monMood`) und die KI sind unverändert.

**Was gebaut war (Zwischenstand, überholt):**
- **Feste Wachen verschiedener Völker** (`TB_KESSEL7`, in jedem Viertel gleich, gleiche Drehrichtung wie vorher; s<0 = erste
  Nische eines Paars, bei den Artefakten die mit der Krone):

  | Nische | Einheit (Volk) | Stück normal / schwer | Stärke normal / schwer |
  |---|---|---|---|
  | Goldmine 1 | Seraph (Königreich) | 5 / 6 | 13 410 / 16 092 |
  | Goldmine 2 | Behemoth (Horde) | 7 / 10 | 12 530 / 17 900 |
  | Artefakt 1 (Krone) | Behemoth (Horde) | 7 / 10 | 12 530 / 17 900 |
  | Artefakt 2 | Knochendrache (Grabesbund) | 7 / 9 | 12 901 / 16 587 |

  Grundformen, nicht aufgewertet. Eine Stufe-7-Einheit ohne Volk gibt es nicht (die übrigen Stufe-7-Einheiten sind die
  aufgewerteten Formen und die Pass-Bosse), deshalb steht ein Volk doppelt: die Horde – nicht das Königreich, das in der Partie
  des Spielers profitiert hatte; der Behemoth fliegt nicht und ist der langsamste der drei. Die Horde bewacht eine Goldmine und
  eine Krone; jede Talhälfte blickt damit auf einen Behemoth und eine andere Einheit (im Westviertel Nordseite Seraph +
  Behemoth, Südseite Behemoth + Knochendrache, die anderen Viertel gedreht). Zielstärke je Stapel = so stark wie ein Seraphen-Stapel nach der alten Formel
  (`NM[7]·Monsterfaktor·TB_MITTE·aiv(Seraph)`), Stückzahl = Zielstärke / `aiv` der Einheit, gerundet (`n7` in `landmarksTB`).
  Vorher lag die Stärke je nach Los zwischen 8 950 (Behemoth) und 19 455 (aufgewerteter Seraph) auf „normal“.
  Gespiegelt stehen in einem Viertel jetzt verschiedene Einheiten (Seraph ↔ Behemoth, Behemoth ↔ Knochendrache) – die Mitte ist
  nur noch in der Drehung Einheit für Einheit gleich, in der Spiegelung gleich stark; mit drei Völkern auf vier Plätzen geht es
  nicht anders (spiegelgleich wären nur zwei Einheiten je Viertel).
- **Zufallsfolge unverändert:** Statt der zwei Auslosungen werden weiter zwei Zufallszahlen gezogen – Täler, Festung, Helden
  und alles danach entstehen mit gleicher Saat genau wie vorher (geprüft: mit festem Zufall sind bei „Teams hinterm Berg“ alle
  Objekte, Gelände und Helden gleich, nur Art und Zahl der Stufe-7-Wachen nicht; „Hinterm Berg“, Chiemgau, Haberer & Habsburger,
  Wasserburg und eine Zufallskarte bitgleich).
- **Die Kreaturen der Mitte wuchsen nicht** (überholt, jetzt jede zweite Woche): die vier Stufe-7-Stapel und das Venedigermandl jedes Viertels tragen `kessel:1`;
  `newDay` lässt Kreaturen mit diesem Merkmal beim Wochenwechsel aus. Kreaturen in den Tälern, Achswächter und Pass-Bosse wachsen
  wie bisher; „Hinterm Berg“ setzt das Merkmal nicht. Alte Spielstände ohne das Merkmal wachsen weiter wie vorher.
- Tests damals: „Wachen der Mitte …“ (vier Stapel je Viertel, mindestens drei Völker, gleich stark bis auf eine Einheit, in allen vier
  Vierteln gleich, doppeltes Volk vor Mine und Artefakt; normal und schwer) und „Kreaturen der Mitte wachsen nicht …“ (auch
  Gegenprobe „Hinterm Berg“ und alter Stand ohne Merkmal; beide seit der zweiten Runde umgebaut, siehe dort).

**Neue Ausgaben des Messskripts** (`tests/fairness-tb.js`, nach der Festung): wann die erste Mine der Mitte (Gold und Kristall,
12 Stück) fällt und in wie viel Prozent der Partien; zu Beginn von Tag 21/28/35/50, wie viele dieser Minen einem Spieler gehören
und wie viele der 20 Wachen der Mitte (ohne Bosse) weg sind, getrennt nach „per Kampf“ und „anders (Flucht/Anschluss)“ – nur
Partien, die den Tag erreichen (`n`). Beispiel (8 Partien, 4 Teams × 2, normal, bis Tag 40 – nur Probe, keine Messung):

```
Mitte (12 Minen Gold und Kristall, 20 Wachen ohne Bosse): erste Mine fällt in 100 %, Ø Tag 23, frühestens 19
  Tag 21  Minen im Besitz Ø 0.4 von 12 (mindestens eine in  25 %);  Wachen weg Ø 1.1 von 20: per Kampf 0.5, anders (Flucht/Anschluss) 0.6   n=8
  Tag 28  Minen im Besitz Ø 2.8 von 12 (mindestens eine in 100 %);  Wachen weg Ø 6.6 von 20: per Kampf 5.3, anders (Flucht/Anschluss) 1.4   n=8
  Tag 35  Minen im Besitz Ø 7.0 von 12 (mindestens eine in 100 %);  Wachen weg Ø 15.9 von 20: per Kampf 13.9, anders (Flucht/Anschluss) 2.0   n=8
  Tag 50: keine Partie so lang
```

Offen: die große Messung mit den neuen Wachen (Mitte, Siege je Fraktion, Menschen-Modell mit Diplomatie) steht noch aus.

### Zweite Runde (12/2026): fünf verschiedene Einheiten, langsames Wachstum, leichtere Festung, Boss ab 2,2 (jetzt 2,1)

**Entscheidungen des Spielers** (wörtlich):
1. „Es müssen nur möglichst viele verschiedene Einheiten in der Mitte stehen. Also maximal 4 gleiche wegen der Symmetrie. Die
   Armee ist dann schnell voll und es schließen sich keine neuen Einheiten an.“ – Diplomatie bleibt so stark wie auf allen
   Karten, an `monMood` ändert sich nichts.
2. „Lass die Kreaturen der Mitte langsam wachsen. Ganz stoppen würde ich es nicht.“
3. „Die Garnison machen wir dann einen Ticken leichter bewaffnet.“
4. „Boss ab 2,2 angreifen wäre ok. Aber die sollen dort ruhig Verluste haben.“

**Was gebaut ist:**
- **Fünf verschiedene Einheiten je Viertel** (`TB_KESSEL7={gold:['unicorn','seraph'],art:['behe','dragon']}` plus das
  Venedigermandl auf der Diagonale): jede Einheit steht damit genau viermal in der Mitte (einmal je Viertel, wegen der
  Drehung geht es nicht seltener). Statt des zweiten Behemoth bewacht jetzt das **Einhorn** eine Goldmine: die stärkste Kreatur
  ohne Volk, die kein Boss und nicht das Venedigermandl ist (Stärke je Stück 804, sogar mehr als das Venedigermandl mit 750; Tatzelwurm 525, Oger 444, Percht 291 als
  stärkste Bergkreatur danach). Der Tatzelwurm hätte gut 1,5-mal, die Percht fast dreimal so viele Stück gebraucht – eine
  größere Zahl schwächerer Einheiten füllt mit Diplomatie zwar keinen Platz mehr, macht den Stapel aber zäher; aufgewertete Formen der Völker zählen als „gleiche Einheit“ und scheiden aus. Die Krone bewacht weiter der
  Behemoth (Stufe 7), nicht das Einhorn (Stufe 6, der niedrigste der vier Stapel). Je Viertel blickt die Nordseite des
  Westviertels (s<0) auf Einhorn (Goldmine) + Behemoth (Krone), die Südseite auf Seraph (Goldmine) + Knochendrache (Artefakt),
  die anderen Viertel gedreht.

  | Nische | Einheit (Volk) | Stück normal / schwer | Stärke normal / schwer |
  |---|---|---|---|
  | Goldmine 1 | Einhorn (ohne) | 16 / 22 | 12 864 / 17 688 |
  | Goldmine 2 | Seraph (Königreich) | 5 / 6 | 13 410 / 16 092 |
  | Artefakt 1 (Krone) | Behemoth (Horde) | 7 / 10 | 12 530 / 17 900 |
  | Artefakt 2 | Knochendrache (Grabesbund) | 7 / 9 | 12 901 / 16 587 |
  | Diagonale (Schatz, Kristallmine) | Venedigermandl (ohne) | 9 / 12 | 6 750 / 9 000 |

  „Brutal“ hat dieselben Zahlen wie „schwer“. Stückzahl wie bisher über `n7` (Zielstärke eines Seraphen-Stapels / `aiv`).
- **Wachstum nur jede zweite Woche:** Kreaturen mit `kessel` wachsen beim Wochenwechsel nur, wenn
  `⌊(Tag−1)/7⌋ % TB_KESSEL_WOCHEN = 0` – also an Tag 15, 29, 43 …, nie an Tag 8, 22, 36 (wie die Pass-Bosse mit
  `HB_BOSS_WOCHEN`). Jedes Mal +8 % aufgerundet, bei 5–10 Stück also +1. Täler, Achswächter wachsen weiter jede Woche, Bosse jede
  zweite; „Hinterm Berg“ setzt das Merkmal nicht (Mitte wächst dort jede Woche); alte Spielstände ohne Merkmal wachsen jede Woche.

  | Wache | normal Tag 1 / 15 / 29 / 43 | schwer Tag 1 / 15 / 29 / 43 |
  |---|---|---|
  | Einhorn | 16 / 18 / 20 / 22 | 22 / 24 / 26 / 29 |
  | Seraph | 5 / 6 / 7 / 8 | 6 / 7 / 8 / 9 |
  | Behemoth | 7 / 8 / 9 / 10 | 10 / 11 / 12 / 13 |
  | Knochendrache | 7 / 8 / 9 / 10 | 9 / 10 / 11 / 12 |
  | Venedigermandl | 9 / 10 / 11 / 12 | 12 / 13 / 15 / 17 |

- **Festung leichter:** `TB_FESTUNG` 2 → 1,75. Garnison (Stärke ohne Held) normal 29 422 → 25 784, schwer und brutal
  39 740 → 34 764 (Pass-Boss zu Beginn: normal 22 077, schwer/brutal 26 983).
- **Boss ab 2,2, inzwischen 2,1:** `AI_BOSS_F` 2,0 → 2,2 (gilt für beide Bergkarten, siehe `KARTE-HINTERM-BERG.md`). Danach auf
  Wunsch des Spielers auf 2,1 gesenkt – die Schwelle gilt auch für das veröffentlichte „Hinterm Berg“, deshalb nur ein kleiner
  Schritt. Die Messungen der „Wachen der Mitte“ sind mit 2,2 gerechnet; mit 2,1 ist nach dem Umbau der Ecken gemessen (Abschnitt „Messung“). Sonst an der KI nichts.
- **Zufallsfolge unverändert:** mit festem Zufall sind Täler, Gelände, Helden und alle Objekte außerhalb der Mitte sowie die
  Plätze in der Mitte gleich wie vorher (geprüft auf normal, schwer, brutal); `CAMP_FP` und die anderen Karten unberührt.
- Tests: „Wachen der Mitte …“ (fünf verschiedene Einheiten je Viertel, jede höchstens viermal, vier Wachen gleich stark bis auf
  eine Einheit, Krone nicht beim Stapel der niedrigsten Stufe, Drehung), „Kreaturen der Mitte wachsen nur jede zweite Woche …“
  (Tag 8/15/22/29 einzeln geprüft), Festung 1,75-fach, KI-Test „Pass-Boss erst ab 2,2-facher Stärke“ (2,05-fach kein Angriff,
  2,25-fach Angriff; jetzt „ab 2,1-facher Stärke“: 1,97–2,05-fach kein Angriff, 2,15–2,3-fach Angriff). Gegen den alten Stand
  waren alle vier rot. Seit dem Code-Review prüft „Wachen der Mitte“ je Stapel genau die Stückzahl aus der Bezugsstärke.

Offen: Messung mit den neuen Werten (Mitte, Festung, Boss-Zeitpunkte und Verluste) steht noch aus.

## Ecken und Diagonalen (12/2026): alles aufdeckbar, Berggrat, Bucht mit Steig, Aussichtsplattform

**Befund:** Wer jedes begehbare Feld betrat (Heldensicht 5, `reveal` deckt dx²+dy² ≤ r²+1 auf) und alle acht Kanzeln besuchte,
ließ 816 Felder schwarz: jede Kartenecke 188 Felder (etwa 14×14) und auf jeder Diagonale ein Fleck von 16 Feldern auf halber
Strecke zwischen Ecke und Mitte (Schwerpunkte 24,24 usw.).

**Wünsche des Spielers** (wörtlich):
- „Kann man mit normaler Sicht alle Kacheln aufdecken, wenn man jedes begehbare Feld betritt? […] falls Kacheln schwarz
  bleiben, würde ich vorschlagen, dass wir die Täler etwas ausweiten, sodass man diese Ecken auch noch erreichen kann. Dort
  könnten ruhig noch Artefakte liegen. Und vielleicht eine Alm.“
- „Mach vielleicht in den Diagonalen nochmal eine Aussichtsplattform ganz an den Rand, also direkt in den Wald. Zusätzlich
  dazu, dass wir den Wald ein bisschen auflockern, sodass man dort noch hingehen kann. Vielleicht nur einen schmalen Pfad in
  den Wald bis zur Aussichtsplattform.“
- „Ein Stück ins Nachbartal schauen ist ok. Es ist sogar ganz gut, weil […] sich die Helden der unterlegenen Computergegner
  gerne verstecken und dann muss man sie nicht so endlos lange suchen.“
- „Die Karte heißt ja hinterm Berg. Deswegen ist es vielleicht gar nicht so gut, dass wir so viel Wald haben. Ein dünner Grat
  von Berg sollte vielleicht auch bei den Diagonalen und auch in den Ecken auf jeden Fall stehen bleiben, damit der Name
  gerechtfertigt bleibt.“
- „In den Ecken, in den Bergreihen könnte ein schmaler Steig sein, der zu allem führt. Den würde ich mit der Textur von Erde
  belegen.“

**Was gebaut ist** (`terrTeamberg` nach den Lücken, `landmarksTB` nach dem Inventar; alles nur in der Vorlage, gespiegelt und
gedreht wie der Rest – jede Talhälfte hat ihre eigene Bucht und Plattform, die beiden an einer Diagonale liegen spiegelbildlich
links und rechts des Grats):
- **Grat:** Auf jeder Diagonale (Grenze zwischen zwei Nachbartälern) bleibt von der Kartenecke bis an die Mitte durchgehend Fels
  stehen: je Zeile die drei Felder y−x = −1, 0, 1 (quer gemessen gut zwei Felder). Das Tal darf bis y−x = 2 heran, das
  Nachbartal bis x−y = 2 – zwei begehbare Felder beider Seiten berühren sich so nie, auch nicht schräg. Nahe der Mitte liegt
  der Grat im Schneeberg-Gürtel und wird als Schneeberg gezeichnet (`tbSchneeMaske`, unverändert). Die Felder tragen `fels`:
  die Zierde macht daraus keinen Wald, in allen Tälern gleich (sonst ist Wald/Fels je Tal verschieden).
- **Ecken:** bis etwa x+y ≤ `TB_ECKFELS` (20, Rand ± 3 nach dem gefalteten Rauschen) ist alles Unbegehbare Fels, auch der früher
  zugewachsene Talfleck (Wald mit `own` 0) dort.
- **Bucht in der Ecke** (`TB.bucht`, 20 Felder Wiese, ein Streifen entlang des Grats von 2,4 bis 8,10): an ihrer Spitze an der
  Ecke das Artefakt (2,4) mit Wache, am anderen Ende die Alm (8,10). **Einziger Zugang ist der Steig** (`TB.steig`, 9 Felder
  Erde, leicht gewunden von 4,18 über 3,15/4,13/3,11 nach 4,10), der vom Nordende des Tals (5,19) durch die Bergreihen hinaufführt.
  Steig und Alm sind ohne Kampf erreichbar; die Wache steht am Artefakt (Wachplatz wie alle, `wacht`) und schneidet nur ihre
  eigene Zone ab (Spitze der Bucht). Name der Alm je Talhälfte `TB.reg[r].ea`.
- **Wache des Artefakts nach dem vorhandenen Schema:** Stufe, Faktor und Einheit des bewachten Inventars (`HB_INV`, `TB_MEHR`),
  dessen Platzentfernung am besten zur Entfernung des Artefakts passt – die Bucht liegt mit 4911 hinter dem fernsten Inventar
  (3121), es ist die Truhe der Entfernung 28 (Stufe 5, Faktor 1); auf „normal“ etwa 4 Stück Stufe 5. Kein neuer Zufall.
- **Artefakt:** `artK[2]`. Es gibt nur sieben Arten ohne Krone und Kampagnenstücke; die Hälfte hat schon drei (`artK[0]`,
  `artK[1]`, `artK[6]`), die Mitte belegt je Viertel eine weitere (`artK[2..5]`). In der Hälfte liegen jetzt vier verschiedene,
  das der Ecke liegt auch in einer Nische der Mitte (im Westviertel). Der Inventartest verlangt: vier verschiedene je Hälfte,
  genau eins davon wie in der Mitte, und das ist das der Ecke.
- **Pfad und Aussichtsplattform:** von der Talbucht bei 16,22 ein Pfad aus Erde (`TB.sichtWeg`: 17,22 → 18,23 → 19,23 → 20,24
  → 21,24), ein Feld breit durch den Wald, bis zur Plattform 22,24 direkt am Grat (`TB.platt`). Objekt wie die Kanzel (`stone`,
  Bild `wbg-schoene-aussicht`), Sichtweite `TB_PLATTFORM` = 12, Name „Aussichtsplattform “ + Flurname je Talhälfte
  (`TB.reg[r].pl`: Gedererwand, Riesenkopf, Predigtstuhl, Zwiesel, Bründling, Schnappenkirche, Pendling, Kranzhorn).
- **Wald aufgelockert:** Waldfelder der Vorlage zur Diagonale hin (2 < y−x ≤ 12, nicht in der Ecke, nicht nahe der Mitte, nicht
  neben Pfad, Steig, Bucht), die schon mindestens vier begehbare Nachbarn haben, werden einmal Wiese: 13 Felder je Hälfte
  (`TB.dbg.locker`).
- **Inventar bleibt, wo es war, soweit es geht:** Die neuen Felder (`TB.neu`) bekommen nichts aus dem Inventar, und die
  Entfernung „fernster Punkt“ (`far`) wird ohne sie gemessen. Trotzdem rücken 14 Dinge und Kreaturen der Hälfte um einige Felder:
  die aufgelockerten Felder ändern Nachbarzahlen und Wege, und keine Wache darf Steig oder Pfad abschneiden. Zahl und Art bleiben.
- Pfad und Steig werden nur angelegt, wenn sie ans Tal anschließen (`TB.mitPlatt`, `TB.mitEcke`) – die Felder gelten für
  `TB.seed`; mit anderer Geländesaat lieber gar nichts als ein Weg, den `fixReach` durch den Grat schlüge.

**Zahlen je Talhälfte (alle 8 gleich), vorher → nachher:**

| | vorher | nachher |
|---|---|---|
| begehbare Felder | 683 | 731 (+13 aufgelockert, +5 Pfad, +1 Plattform, +9 Steig, +20 Bucht) |
| ohne Kampf erreichbar | 546 (79,9 %) | 592 (81,0 %) |
| Funde (Haufen, Truhen, Artefakte) | 35 | 36 |
| Kreaturen | 27 | 28 |
| Artefakte | 3 | 4 |
| Almen | 2 | 3 |
| Aussichtsorte | Kanzel (18) | Kanzel (18), Plattform (12) |
| schwarz nach „alles betreten + alle Aussichtsorte“ (ganze Karte) | 816 | 0 (nur mit Sicht 5, ohne Aussichtsorte: 24) |

**Blick ins Nachbartal:** Die Plattform (22,24) deckt mit Sicht 12 insgesamt 457 Felder auf, davon 82 begehbare der Nachbarhälfte
jenseits des Grats (11 % von 731) und 137 der eigenen. Die Nachbarstadt (Marquartstein, 22,4 Felder entfernt) sieht man nicht.

**Erzeugungszeit** (`genWorld` am Rechner, je 30 Läufe): vorher Median 59–67 ms, nachher 64–75 ms – im Rauschen der Messung,
höchstens etwa 10 ms mehr.

**Zufallsfolge:** Andere Karten entstehen bitgleich (Chiemgau, Haberer & Habsburger, Wasserburg, Hinterm Berg, zwei Zufallskarten
mit festem Zufall alt gegen neu; `CAMP_FP` grün). Auf dieser Karte verschiebt sich die Zufallsfolge nach dem Gelände, weil
`genWorld` die begehbaren Felder mischt (48 Felder je Hälfte mehr = 384 Zufallszahlen mehr) – mit gleicher Saat bekommen die
Helden dort andere Startarmeen. Das Gelände selbst ist fest (`TB.seed`).

**Tests:** „wer jedes erreichbare Feld betritt … kein Feld bleibt schwarz“ (mit dem echten `reveal`), „auf allen vier Diagonalen
… durchgehender Berggrat … Kartenecken sind Fels“ (drei Welten mit festem Zufall, dazu die Geländesaaten 7 und 99), „je Talhälfte
eine Aussichtsplattform … Bucht mit Alm und bewachtem Artefakt … nur über einen schmalen Steig aus Erde“ (für jede der acht
Hälften einzeln: Plattform am Grat mit Sicht 12 am Ende eines Pfads aus Felder mit genau zwei begehbaren Nachbarn; Alm hinter
mindestens sechs Feldern, von denen jedes allein den Zugang sperrt, alle Erde; Steig und Alm ohne Kampf, Artefakt nur mit
Kampf; sonst nichts in der Bucht). Alle drei waren gegen den alten Stand rot (816 schwarze Felder; Wald auf Grat und Ecke;
keine Plattform, keine Alm hinter einem Steig). Angepasst: Inventartest (Zugabe um Alm, Artefakt, Wache, Plattform erweitert;
vier Artefakte), Funde 34–36 und Kreaturen 27–29. Der Trennungstest der Talhälften blieb unverändert grün.

## Bodenarten (12/2026): Sand, Erde und Sumpf in kleinen Flecken

**Wunsch des Spielers:** „Sand- und Stadttexturen verteilen, wie wir es bei der großen Zufallskarte auch haben“ (gemeint: die
Bodenarten neben Wiese), und nachgeschoben: „natürlicher … durch so kleine Texturen, beziehungsweise kleine Feldarten, wie bei der
großen Karte“ – also viele kleine, unregelmäßige Flecken statt großer Zonen. Vorher waren die Täler fast nur Wiese (Sand 0, Erde nur
als ungespiegelte Zierde, Sumpf nur am See).

**Regel** (`terrTeamberg`, ganz am Ende, nach der Zierde): nur die Vorlage (Nordhälfte des Westtals) wird bestimmt und in alle acht
Lagen übertragen; umgefärbt wird nur Wiese, die Begehbarkeit bleibt, Wegkosten sind in allen Hälften gleich (`TB.dbg.konflikt`/
`spiegel` = 0). Je Bodenart ein eigenes Rauschen (`noise` mit Maßstab 4 – ganzzahlig, sonst entstehen Streifen in Zeilen und Spalten
–, dann mit den acht Nachbarn geglättet, das dämpft Einzelfelder). Sand bekommt am Fluss einen Zuschlag (Kiesbänke), Sumpf an See
und Fluss, Erde am Waldrand. Je Art werden die Felder mit dem höchsten Wert genommen, bis der Anteil erreicht ist (Sumpf
einschließlich des Seeufers, Erde einschließlich Steig und Pfad) – so stimmen die Anteile unabhängig vom Rauschen. Bleiben: Mitte,
Pass, Brücken, Straßen, Steig, Pfad, Plattform, Bucht (Wiese), ein Feld Wiese um jede Stadt; kein Sumpf auf dem sicheren Weg
`TB.pfad` und im Torzugang. Die fünf Sumpffelder des Seeufers, über die `TB.pfad` vorher lief, sind jetzt Erde (ein Erdpfad durchs
Sumpfufer). Die alte Erd-Zierde (ungespiegelt, Rauschen `n3`) ist weg. Zufallszahlen werden erst nach allem anderen gezogen –
Gelände, Zierde und Objekte davor bleiben gleich, andere Karten entstehen bitgleich.

**Inventar bleibt, wo es war:** `landmarksTB` misst die Entfernungen ab der Stadt mit den Wegkosten vor dem Umfärben (`TB.boden` =
alte Kosten je umgefärbtem Feld, `hbDist(s,ok,kost)`). Begründung: Inventar und Wächter sind nach Entfernungsbändern verteilt und so
gemessen (Fairness, Funde je Hälfte); mit den neuen Kosten wären Dinge gerückt, ohne dass die Karte dadurch besser würde. Ergebnis:
mit festem Zufall sind alle Objekte bitgleich zum Stand davor (0 gerückt).

**Anteile je Talhälfte** (731 begehbare Felder, alle acht gleich): vorher Wiese 85–93 %, Sand 0, Erde 3,6–12,3 % (je Hälfte
verschieden), Sumpf 3,7 %; jetzt Wiese 69,2 %, Sand 10,9 % (80), Erde 13 % (95), Sumpf 6,6 % (48). **Flecken** der umgefärbten Felder
(über Kanten zusammenhängend, je Art): 58 je Hälfte, typisch 1–4 Felder (Median 3; schräg aneinanderstoßende zählen getrennt), einige
6–11, einer 32 (Erde südlich der Stadt). Zum Vergleich Haberer & Habsburger: Erdflecken meist 1–3 Felder, größter 8–10.

**Wege** (echte Kosten, Hundertstel Schritte): Stadt → Torzugang 1837 → 1531 (das Seeufer auf dem sicheren Weg ist jetzt Erde statt
Sumpf), Stadt → fernster Punkt ohne Bucht 3121 → 3197, mit Bucht 4911 → 4911; Stadt → Festung 5579 → 5273.

**Stellschrauben:** `TB_BODEN = {sand, dirt, swamp}` (Anteile), `sc` (Maßstab des Rauschens; ganzzahlig lassen), `glatt` (0–1,
rundere Flecken), `streu` (feste Streuung je Feld, zerrissenere Ränder), `rand` (Zuschlag für Erde am Waldrand).

**Test:** „Bodenarten – Sand, Erde und Sumpf in vielen kleinen Flecken …“ (Anteile, Feld für Feld gleich in allen acht Lagen,
Stadtring, `TB.pfad` ohne Sumpf, Steig/Pfad Erde, Bucht Wiese, mindestens 40 Flecken, Median 2–6, größter ≤ 40) – gegen den alten
Stand rot. Bestehende Tests unverändert grün.

### Sand nur am Wasser (12/2026)

**Wunsch des Spielers:** „Dort, wo Sand ist, muss auch irgendwo in der Nähe rundherum angrenzend 1 oder 2 Felder Wasser sein. Oder 3
oder 4. Sonst passen die Kampfhintergründe nicht.“ (Ein Kampf auf Sand zeigt den Ufer-Hintergrund `k_sand`, gewählt nach dem Feld
des Angreifers in `battleBg`.) Vorher lagen 13 der 15 Sandflecken je Hälfte ohne Wasser in der Wiese oder am Waldrand.

**Regel** (im Bodenarten-Block von `terrTeamberg`): Jeder Sandfleck (über Kanten oder Ecken zusammenhängend) berührt Wasser.
Die Begehbarkeit bleibt: Wasser entsteht nur aus unbegehbaren Feldern, deren acht Bilder (Drehungen × Spiegelung) alle umwandelbar
sind (`umw`): Wald oder Fels, nicht `fels` (Grat, Eckfels, Pass und sein Fels, Brücken-/Flussfels, Gipfel, Kesselnischen), nicht
Mitte/Pass (`own` ≥ 4) und nicht näher als `TB.rad`+8 an der Festung, keine Flussinsel, nicht am Kartenrand, nicht neben einer
Gipfel-Beschriftung. 1. Sand wird nur noch höchstens zwei Felder von Wasser oder einem umwandelbaren Feld gewählt; ein Fleck bleibt
nur, wenn er schon Wasser berührt oder Platz für mindestens die Hälfte seines Tümpels hat – sonst entfällt er und weitere Felder
werden nachgezogen (in kleinen Schritten), bis der Anteil steht. 2. Jeder Fleck ohne Wasser bekommt einen Tümpel: bis 2 Sandfelder
1 Wasserfeld, bis 5 zwei, bis 9 drei, sonst vier; Kern ist das umwandelbare Nachbarfeld mit den meisten Sandnachbarn (Wald vor Fels
– Felsbilder verdecken ein einzelnes Wasserfeld fast ganz), dann wächst er über Kanten (kompakt, nah am Sand). Liegt ein Fleck
schon an einem eben angelegten Tümpel, bekommt er keinen eigenen. Alles in der Vorlage bestimmt und in alle acht Lagen gesetzt
(Tümpel stehen also überall an derselben Stelle, auch wo die Zierde Wald/Fels sonst je Tal verschieden ist); keine Zufallszahlen.
Die Tümpel werden ganz am Ende angelegt, nach Sumpf, Erde und Pflaster – sie ziehen keinen Sumpf, Sand oder Erde nach sich und
zählen nicht als Fluss oder See. `TB.tuempel` = Felder je Tümpel in der Vorlage, `TB.tuempelM` = alle Tümpelfelder.

**Ergebnis** (Saat der Karte, je Hälfte, alle acht gleich): Sand 80 Felder = 10,9 % wie vorher (die meisten Wiesenfelder liegen
ohnehin höchstens zwei Felder vom Waldrand), 13 Sandflecken (vorher 15; 8er-Nachbarschaft, Größen 1–17, Median 4): 2 am Fluss/See,
11 an einem Tümpel. 10 Tümpel mit zusammen 22 Wasserfeldern (Größen 1, 1, 1, 2, 2, 2, 2, 3, 4, 4), über alle acht Lagen 175 aus
Wald, eines aus Fels. Begehbare Felder je Hälfte unverändert 731; mit festem Zufall sind alle Objekte und Beschriftungen bitgleich zu vorher,
die anderen Karten ebenso.

**Wasser wird sonst nirgends anders behandelt als Wald/Fels**, geprüft: `landmarksTB` (nur `pas`, Brücken, Straßen), Wegsuche
und `hbDist` (nur begehbar), `reveal`/Kanzel/Plattform (Sicht ohne Gelände), Winter- und Schneemaske (`hbWinter` nur Wald am
Schnee, `tbSchneeMaske` nur Fels – Tümpel liegen weit weg vom Kessel), `fixReach` (rechnet Wasser teurer, greift aber nur bei
abgeschnittenen Gebieten, und es bleibt alles erreichbar), `genWorld` (kein Freischlagen auf Bergkarten). Im Bodenarten-Block
selbst fragen `flussW`/`seeW`/`wald` nur vor dem Anlegen der Tümpel.

**Test:** „Sand nur am Wasser – …“ (jeder Sandfleck jeder Hälfte berührt Wasser, Tümpel 1–4 Felder, achtmal so viele
Tümpelfelder wie in der Vorlage und Feld für Feld in allen acht Lagen, keiner auf Grat/Eckfels/Pass/Mitte/Rand, jeder am Sand,
731 begehbare Felder je Hälfte, kein Objekt auf Wasser) – gegen den alten Stand rot (13 von 15 Flecken je Hälfte ohne Wasser).
Zielbereich Sand im Bodenarten-Test 9–14 → 7–12 % (Sand nur am Wasser; lieber weniger Sand als Sand ohne Wasser).

### Pflaster um die Städte (12/2026)

Wunsch des Spielers: Steinplatten um die Städte wie auf den Zufallskarten („das würde hübsch aussehen“). Um jede Talstadt sind die
vier Felder an den Kanten Pflaster, die Ecken nur zum Teil (rundlich, fest je Feld) – in der Vorlage bestimmt und in alle acht
Hälften übertragen (im Bodenarten-Block von `terrTeamberg`). Wegkosten wie Wiese. Die Festung in der Mitte bleibt im Schnee. Die
Textur wird für diese Karte geladen und an die Kachel-Werkstatt geschickt (`wkSync`). Auf Wunsch des Spielers nicht nachgemessen
und nicht im Code-Review.

## Zweite Probepartie des Spielers (12/2026): Verstecken in der Eckbucht, Computer ohne Stadt

Partie auf dem Stand mit Ecken, Bodenarten, Pflaster und Tümpeln: der Spieler (Königreich, Kufstein) mit einem verbündeten
Computer gegen sechs Computer, alle „schwer“; Sieg an Tag 68, 43 Kämpfe gewonnen, 3 verloren.

- **Aufbau:** an Tag 15 gleichauf mit den Computern (48 000 gegen 24 000–47 000), Tag 24: 106 000 gegen höchstens 90 000;
  Pass-Boss an Tag 25 (5,2-fach überlegen), Festung an Tag 27 (Garnison 34 763, 9 % Verlust).
- **Mitte:** Die Computer nahmen sie selbst – erste Wache an Tag 15, 12 der 20 Wachen fielen im Kampf gegen Computer, 6
  verschwanden ohne Kampf, 2 standen am Ende noch. Keine Einheit der Mitte in den Armeen des Spielers (kein Held mit Diplomatie).
- **Boss-Schwelle 2,1:** drei Computer griffen ihren Boss mit 2,26- bis 2,40-facher Stärke an, alle gewannen, Verlust 44–66 %.
- **Problem:** Ab Tag 45 war die Partie entschieden, dauerte aber bis Tag 68. Ein Computer hatte ab Tag 45 keine Stadt mehr;
  seine zwei Helden saßen ab Tag 42 in der Eckbucht der Nordwest-Ecke (einer mit rund 88 000 Stärke 21 Tage reglos auf der
  Alm, der andere pendelte auf dem Steig). Die Aussichtsplattform reicht nicht bis in die Bucht (rund 20 Felder entfernt,
  Sicht 12). Ein weiterer Computer lief mit einem letzten Helden (662 Stärke) bis Tag 54 herum.
- **Entscheidung des Spielers:** „Der Computer ohne Stadt soll nach 7 Tagen eine Stadt angreifen. Wenn verfügbar eine leere.“
  Kampagnen und Tutorial ausgenommen („ist richtig“). Gebaut als KI-Regel für alle freien Karten und Stufen (`AI_HEIMATLOS`,
  `AI_HEIMAT_FEST`, Zähler `P.ohneStadt`; Beschreibung und Messung in `MESSUNGEN.md` → „Sicherer Haltepunkt“). An der Karte
  selbst wurde dafür nichts geändert.

## Messung

`node tests/fairness-tb.js <Partien> [Stufe] [Höchsttag] [teams|ffa|zwei|solo]` – `teams` = 4 Teams × 2 abwechselnd ziehend
(wie die Voreinstellung), `ffa` = zu acht jeder gegen jeden, `zwei` = 2 Teams × 2, `solo` = 4 Einzelne. `MENSCH=6,0.7,3` davor:
alle nach dem Menschen-Modell; `SET="…"` für Stellschrauben; `JOBS=2` für weniger Seiten zugleich; `LOS=1` lost Helden und
Fraktionen je Partie aus (sonst wandern sie fest durch die Plätze); `TAVERNE=fest` stellt die frühere feste Tavernenreihenfolge der Computer wieder her.
Das Skript nennt Siege, Stärke und Minen je Tal, je Startort (alle acht), je Talhälfte und je Sitzplatz. Sinnvoll sind Vielfache von
24 Partien (96 Partien: eine Siegquote je Tal schwankt um etwa ±4 Punkte). 96 Partien `teams` bis Tag 100 dauern allein etwa
8 Minuten.

**Wie entzerrt wird:** Tal und Hälfte lost das Spiel aus (das Skript liest sie am Ort der Hauptstadt aus `TB.halb`), Fraktionen
wandern je Partie einen Platz weiter, acht verschiedene Starthelden werden je Block von 8 Partien neu gemischt und rücken darin
je Partie einen Platz weiter. Einschränkung: Platz i und Platz i+4 teilen sich wegen `tbGruppen` immer ein Tal – ein Vorteil der
Zugreihenfolge lässt sich nicht vom Talpaar trennen.

**Drei Fallen, in die diese Sitzung getappt ist** (keine lag an der Karte):

1. *Held statt Platz, über die Taverne:* Computer heuerten alle aus derselben Namensliste in fester Reihenfolge an.
   Wer als Zweiter anheuerte, bekam fast immer Märchenkönig Ludwig (+350 Gold pro Tag) und stand an Tag 14 bei 130–140 %
   Truppenstärke, der davor die Salzgräfin (83–88 %). **Seit 12/2026 losen Computer im Spiel aus, welchen weiteren Helden sie
   anheuern** (Entscheidung des Spielers; nicht in Kampagnen; Ludwigs Gold bleibt) – Kontrolle mit 48 Partien: der auffällige
   Platz 132 % → 98 %. `TAVERNE=fest` stellt für Vergleiche die alte Reihenfolge wieder her. Die Läufe in der Tabelle unten
   sind vor dieser Änderung gerechnet; die „bereinigten“ losten die Reihenfolge schon im Skript aus. Im Menschen-Modell trat es
   nie auf (Menschen heuern aus der Freundesliste an).
2. *Ablesen mitten im Zug:* Die Stärke wurde alle 10 ms abgefragt, ein Computerzug dauert etwa so lange. Jetzt wird am
   Tagesanfang abgelesen, bevor der erste Spieler zieht. (`tests/fairness-hb.js` fragt noch auf die alte Art ab – Werte je Tal
   sind davon nicht betroffen, weil die Täler dort durch die Plätze wandern.)
3. *Platz 1 verliert Tag 1:* `endTurn()` beendet seinen ersten Zug ungespielt. Das Skript lässt ihn jetzt zuerst ziehen.
   Dazu loste der einfache Zufall der ersten Fassung ungleich (Stefan kam in 96 Partien nur 2-mal auf Platz 7).

**Ergebnisse (12/2026, je Lauf 96 Partien bis Tag 100, wenn nicht anders angegeben; `LOS=1` = Helden und Fraktionen je Partie
ausgelost; Stärke = Truppenstärke in % des Partie-Durchschnitts):**

| Lauf | Siege je Tal W/O/N/S | Stärke je Tal Tag 14 | Talhälften: Siege, Stärke Tag 14 | Nachbarn erreichen sich | Boss fällt | Festung fällt |
|---|---|---|---|---|---|---|
| 4 Teams × 2, Computer normal, alte Talform | 23 / 22 / 23 / 32 % | 98–102 % | 25 : 25 %, 99 : 101 % | Tag 7 | Tag 28 | Tag 52 (100 %) |
| 8 jeder gegen jeden, normal, alte Talform | 10 / 14 / 12 / 15 % | 96–103 % | 11 : 14 %, 100 : 100 % | Tag 7 | Tag 35 | Tag 57 (83 %) |
| 4 Teams × 2, Menschen-Modell schwer, alte Talform | 22 / 23 / 24 / 31 % | 99–101 % | 25 : 25 %, 102 : 98 % | Tag 12 | Tag 38 | Tag 34 (100 %) |
| 4 Teams × 2, normal, neue Talform | 26 / 24 / 25 / 25 % | 99–102 % | 25 : 25 %, 102 : 98 % | Tag 9 | Tag 30 | Tag 53 (100 %) |
| 8 jeder gegen jeden, normal, neue Talform | 14 / 10 / 13 / 14 % | 96–105 % | 14 : 11 %, 106 : 94 % | Tag 9 | Tag 34 | Tag 53 (90 %) |
| 4 Teams × 2, Menschen-Modell schwer, neue Talform | 23 / 33 / 25 / 19 % | 97–102 % | 25 : 25 %, 101 : 99 % | Tag 12 | Tag 37 | Tag 31 (100 %) |
| **4 Teams × 2, normal, bereinigtes Skript** | 31 / 25 / 29 / 15 % | 98–102 % | 25 : 25 %, 100 : 100 % | Tag 8 | Tag 30 | Tag 51 (99 %) |
| **8 jeder gegen jeden, normal, bereinigt** | 13 / 12 / 13 / 12 % | 93–106 % | 13 : 12 %, 102 : 98 % | Tag 9 | Tag 33 | Tag 51 (93 %) |
| **4 Einzelne, normal, bereinigt (drei Etappen, 384 Partien)** | 23 / 24 / 31 / 23 % | 94–107 % | 25 : 25 %, 99 : 101 % | – | Tag 27 | Tag 46 (93 %) |
| **2 Teams × 2, normal, bereinigt (48 Partien)** | 41 / 54 / 54 / 50 % (fair 50) | 96–107 % | 50 : 50 %, 98 : 102 % | Tag 8 | Tag 30 | Tag 61 (81 %) |

- **Täler:** Über die fünf Team-Läufe gewinnt jedes Tal 22–27 % (West 25, Ost 25, Nord 25, Süd 24 %); mal liegt eines vorn,
  mal dasselbe hinten. Bei 96 Partien schwankt eine Quote um ±4 Punkte.
- **Vier Einzelne, Etappen einzeln:** Täler 26/21/27/26, 23/17/41/20 und 22/28/27/23 % – das Nordtal lag in der zweiten Etappe
  weit vorn (41 %), in der dritten (192 Partien) wieder bei 27 %: Ausreißer. Talhälften 20 : 31, 28 : 22 und 27 : 23 %.
- **Startorte im Duell** (192 Partien jeder gegen jeden bis Tag 40): Hälften 98 : 102 % Stärke, Hauptstadt des Nachbarn erobert
  495- gegen 503-mal; die Süd-Hälften lagen einmal 115 : 83, im nächsten Lauf 90 : 108 % – kein fester Vorteil.
- **Startorte im Aufbau** (192 Partien bis Tag 15, vier Teams): alle acht bei 97–103 % Stärke und 5,5–5,6 Minen, Hälften
  100 : 100 %. Im bereinigten Team-Lauf an Tag 21 alle acht bei 98–102 %.
- **Talhälften im Duell** (jeder gegen jeden): Hauptstadt des Talnachbarn erobert 762-mal von der einen, 719-mal von der anderen
  Hälfte (drei Läufe) – im Zufallsbereich. Die 106 : 94 % eines Laufs entstehen erst durch die Duelle.
- **Zugreihenfolge im Duell:** Wer von zwei Gegnern im selben Tal früher zieht, gewinnt öfter (Plätze 1–4 an Tag 28 bei
  116 %, 5–8 bei 84 %; 59 % der Siege; im Lauf bis Tag 40 an Tag 21 104–125 gegen 78–91 %, ausgeschieden 41–46 gegen
  50–60 %). Kommt aus der Reihenfolge, nicht aus dem Gelände; betrifft nur Computer gegeneinander im selben Tal.
- **Zugreihenfolge der Teams:** über fünf Team-Läufe (480 Partien) gewinnen die Teams auf den Plätzen 1/5 und 3/7 rund 27 und
  30 %, die auf 2/6 und 4/8 je rund 21 % – knapp außerhalb des Zufallsbereichs, nicht geklärt (zwei der Läufe enthielten noch
  die feste Taverne; bei unbeendeten Partien gewinnt bei Gleichstand an Städten das Team mit der kleineren Nummer).
- **Achswächter:** Mit Torwächter ×1,3 fiel das Tor im Mittel an Tag 7, oft an Tag 2–5 (der Startheld eines Computers ist dann
  schon doppelt so stark); mit ×2,2 fällt es an Tag 11–13 (Teams) bzw. 17–21 (jeder gegen jeden), Brücken an Tag 10–11 bzw.
  13–20. Der erste Wächter eines Tals fällt im Mittel an Tag 7–9, frühestens an Tag 3; im Menschen-Modell an Tag 12. Kein
  Wächter verschwindet ohne Kampf. (Gemessen, als die Wächter noch weder flohen noch sich anschlossen; seitdem nicht neu
  gemessen.)
- **Tempo:** Größere Täler (574 → 670 Felder) haben nichts verschoben (Boss Tag 28–30 → 30, Menschen-Modell 38 → 37).
  Das Menschen-Modell lag bei „Hinterm Berg“ zwei Wochen hinter dem echten Spiel – für den Zeitpunkt zählt das echte Spiel.
- **Festung** (Garnison = 2 × Start-Boss): Computer nehmen sie in 81–100 % der Partien, im Mittel um Tag 46–61 (drei Wochen
  nach dem Boss); im Menschen-Modell an Tag 31–34. Wer sie nimmt, gewinnt in 51–77 % (Computer) bzw. 20–32 % (Modell).
- **Fraktionen:** im Team-Spiel ausgeglichen (Siege 23–26 %). Zu acht jeder gegen jeden baut der Grabesbund als Computer auf
  „normal“ langsamer auf (75–86 % Stärke an Tag 14, zuerst ausgeschieden 26–36 %) – Thema der KI, nicht der Karte.
- **Nach „Lücken, mehr Funde, mehr Kreaturen“** (Kontrolllauf, 96 Partien, 4 Teams × 2, Computer normal, bis Tag 100):
  Talhälften 25 : 25 %, Stärke je Startort an Tag 14 zwischen 93 und 103 %, Minen an Tag 14 überall 5,4–5,6; je Tal
  21/27/31/21 % (bei 96 Partien ±4 Punkte, nur ein Lauf). Tempo etwas schneller: Talnachbarn erreichen sich an Tag 6
  (vorher 8–9), Boss fällt um Tag 26 (vorher 30), Festung um Tag 50 (vorher 51). Achswächter fallen zu 92–98 % im Kampf,
  2–8 % fliehen oder schließen sich an. Nicht neu gemessen: jeder gegen jeden, zu zweit im Tal, Menschen-Modell,
  schwer/brutal.
- **Nach „Wachen der Mitte“** (je 96 Partien, 4 Teams × 2, Computer normal, bis Tag 100; Zwischenstand = gemischte, gleich starke
  Wachen ohne Wachstum, Garnison 2, Boss ab 2,0; Endstand = fünf Einheiten, Wachstum jede zweite Woche, Garnison 1,75, Boss ab 2,2 – gemessen mit 2,2; 2,1 wird noch nachgemessen):

  | | vorher | Zwischenstand | Endstand |
  |---|---|---|---|
  | Pass-Boss fällt (Ø Tag) | 26 | 26 | 30 |
  | Festung fällt (Ø Tag, frühestens) | 50 (25) | 39 (17) | 39 (29) |
  | erste Mine der Mitte (Ø Tag) | – | 23 | 25 |
  | Minen der Mitte Tag 28 / 35 / 50 (von 12) | – | 2,8 / 6,3 / 8,6 | 1,8 / 4,8 / 8,6 |
  | Wachen der Mitte weg Tag 35 / 50 (von 20), davon ohne Kampf | – | 14,0 / 18,9 (1,0 / 1,1) | 11,1 / 19,0 (0,5 / 0,8) |
  | Talhälften | 25 : 25 % | 25 : 25 % | 25 : 25 % |
  | je Tal West/Ost/Nord/Süd | 21/27/31/21 % | 26/20/26/28 % | 26/22/31/21 % |
  | Stärke je Startort Tag 14 | 93–103 % | 94–105 % | 94–106 % |

  Völker im Endstand je 25 % Siege. Nicht neu gemessen: jeder gegen jeden, zu zweit im Tal, Menschen-Modell, schwer/brutal,
  ein Held mit Diplomatie.

- **Veröffentlichter Stand nachgemessen** (12/2026, Stand c5de90c: Ecken, Bodenarten, Pflaster, Tümpel, Boss ab 2,1, Regel für
  Computer ohne Stadt; je 96 Partien bis Tag 100, `JOBS=2 node tests/fairness-tb.js 96 <stufe> 100 <modus>`):

  | Modus | beendet | Talhälften Siege | Hälften Stärke Tag 14 | je Tal West/Ost/Nord/Süd | Boss fällt (Ø Tag) | Festung fällt | erste Mine der Mitte | Minen der Mitte Tag 50 |
  |---|---|---|---|---|---|---|---|---|
  | 8 jeder gegen jeden, normal | 23 | 13 : 12 % | 98 : 102 % | 14/14/11/11 % | 33 (in 89 %) | 70 %, Tag 47 | Tag 30 | 3,5 |
  | 2 Teams × 2, normal (1. Lauf) | 86 | 50 : 50 % | 104 : 96 % | 34/44/55/67 % | 29 | 88 %, Tag 44 | Tag 28 | 7,1 |
  | 2 Teams × 2, normal (2. Lauf) | 78 | 50 : 50 % | 98 : 102 % | 42/54/54/53 % | 29 | 93 %, Tag 43 | Tag 28 | 7,4 |
  | 4 Einzelne, je allein im Tal, normal | 37 | 24 : 26 % | 100 : 100 % | 24/32/24/20 % | 26 | 90 %, Tag 37 | Tag 24 | 5,5 |
  | 4 Teams × 2, schwer | 73 | 25 : 25 % | 98 : 102 % | 26/18/26/30 % | 27 | 99 %, Tag 46 | Tag 27 | 5,1 |
  | 4 Teams × 2, brutal | 82 | 25 : 25 % | 99 : 101 % | 23/30/23/24 % | 26 | 100 %, Tag 30 | Tag 31 | 2,9 |
  | 4 Teams × 2, Menschen-Modell (`MENSCH=6,0.7,3`, schwer) | 62 | 25 : 25 % | 98 : 102 % | 26/29/16/29 % | 43 | 100 %, Tag 35 | Tag 65 (in 86 %) | 0,2 |

  - **Talhälften und Startorte:** in jedem Modus gleich (Siege 50 : 50 bzw. 25 : 25, Stärke 96–104 %).
  - **Siege je Tal** schwanken von Lauf zu Lauf, das vorn liegende Tal wechselt (Nord 16–31 %, Süd 20–30 % in den Team-Läufen).
    Zu zweit je Seite sind nur zwei Täler besetzt (je Tal rund 50 Partien, ±7 Punkte): beide Läufe zusammen West 39 %,
    Ost 49 %, Nord 55 %, Süd 60 % – West liegt in beiden Läufen hinten (34 und 42 %), am Rand des Zufallsbereichs. Die Täler sind
    Feld für Feld gleich; wenn es kein Zufall ist, liegt es an der Himmelsrichtung, in der die Computer suchen, nicht am Gelände.
    Nicht weiter verfolgt.
  - **Jeder gegen jeden:** Nur ein Viertel der Partien endet bis Tag 100; die Festung fällt in 70 % (frühere Stände: 83–93 %).
    An der Regel für Computer ohne Stadt liegt es nicht (Gegenlauf mit `SET="AI_HEIMATLOS=9999"`: 76 %, Tag 47, 22 beendet –
    im Zufallsbereich) und auch nicht an der Boss-Schwelle (zusätzlich `AI_BOSS_F=2.0`: 75 %, Tag 47, 21 beendet) –
    der Unterschied stammt also aus einem früheren Umbau (Wachen der Mitte, mehr Funde) oder ist Zufall; nicht weiter verfolgt. Die vorderen Plätze der Zugreihenfolge gewinnen öfter (Plätze 1–4 zusammen 56–62 % in den drei
    Läufen; drei Viertel der Partien sind unbeendet, dort entscheidet bei Gleichstand an Städten die kleinere Nummer – wie vorher,
    siehe „Zugreihenfolge“). Der Grabesbund baut als Computer weiter langsam auf (79 % Stärke an Tag 14).
  - **Brutal:** Die Computer nehmen die Festung früh (Tag 30, frühestens 12) und lassen die Minen der Mitte länger liegen
    (2,9 von 12 an Tag 50; normal 7–9).
  - **Menschen-Modell:** Boss erst um Tag 43 (das Modell verlangt dreifache Übermacht), die Minen der Mitte fasst es kaum an
    (0,2 von 12 an Tag 50). In der echten Partie des Spielers fiel der Boss an Tag 25 – für das Tempo zählt das echte Spiel.
  - **Fraktionen:** im Team-Spiel 21–29 % Siege auf jeder Stufe, ohne festes Muster.

## Code-Review (12/2026, zweite Runde)

**Geprüft und in Ordnung:** 57 Welten anderer Karten (Chiemgau, Haberer & Habsburger, Wasserburg, Hinterm Berg, Zufallskarten,
Kampagnen) entstehen bitgleich wie vorher; 36 Welten `teamberg` symmetrisch (Drehung und Spiegelung) und dicht, auch mit
übertriebenen Stellschrauben; alte Spielstände laden; die Kartenerzeugung dauert am Handy etwa 0,15–0,3 s länger (einmalig beim
Start).

**Behobene Befunde** (nur Tests, Doku, ein Kommentar):
- Wackliger Test „Pass-Boss erst ab …“, Teil „bündeln“: Mit ausgelostem zweitem Helden (Märchenkönig Ludwig, Heldenbonus 1,09)
  lag die Quote bei 0,996 und der Test war in etwa jedem dritten Start rot. Jetzt `army(1.15,2)` für beide Helden: zusammen
  ×0,9 mindestens 2,38-fach auch bei Bonus 1,0, jeder allein höchstens 1,5-fach.
- Taverne: zwei neue Tests – in Kampagnen keine Nachfahren-Regel (Angebot wie `heroCandidates`), und ein gemerktes Angebot mit
  einem Freund-Nachfahren rechts wird rechts neu ausgelost, links bleibt es stehen (beide gegen den veränderten Code rot).
- „Wachen der Mitte“ prüft je Stapel genau die Stückzahl aus der Bezugsstärke (unabhängig nachgerechnet) statt „gleich stark bis
  auf ein Stück“; ein Stück mehr Einhorn fällt auf.
- Inventartest: `TB.dbg.ohneFund` = 0, `TB.dbg.ohneWache` = 0, die drei Artefakte je Talhälfte verschieden und keins wie in der
  Mitte (das Artefakt der Zugabe `TB_MEHR`, `artK[6]`). Seit „Ecken und Diagonalen“ vier Artefakte, genau eins (das der Ecke)
  auch in der Mitte.
- Doku: Aussichtskanzel nachgemessen, Farbpaare, Stufe der Wachen, überholter Zwischenstand gekennzeichnet; Kommentar in
  `landmarksTB` (Mitte nur in den vier Drehungen gleich).
- Boss-Schwelle auf Wunsch des Spielers 2,2 → 2,1 (siehe „Zweite Runde“).

**Bekannte Kleinigkeiten (nicht geändert):**
- Die vier Wachen sind nur am Start gleich stark: Wachstum rundet je Stapel auf, auf „normal“ an Tag 43 Seraph 21 456 gegen
  Einhorn 17 688.
- Sind alle 65 anderen Namen samt Nachfahren vergeben, steht in der Taverne rechts doch ein Freund (praktisch unerreichbar).
- **Nach „Ecken und Diagonalen“, Boss ab 2,1** (zwei Läufe je 96 Partien, 4 Teams × 2, Computer normal, bis Tag 100; der zweite
  mit `LOS=1`): Pass-Boss fällt Ø Tag 28 / 28 (mit 2,2: 30, mit 2,0: 26), Festung Ø Tag 39 / 41 (frühestens 27 / 28), erste Mine
  der Mitte Ø Tag 25 / 25, Minen der Mitte Tag 35: 4,9 / 4,9, Tag 50: 8,1 / 8,3 von 12; Minen im Tal Tag 14: 5,7 (vorher 5,5).
  Je Tal 24/21/27/28 % und 30/22/27/21 %; Stärke je Startort Tag 14: 94–105 % und 96–106 %; Talhälften bei der Stärke Tag 14
  97 : 103 % im ersten und 102 : 98 % im zweiten Lauf (wechselnde Richtung = Zufall; Siege je Hälfte sind im Team-Modus immer
  gleich, weil beide Hälften eines Tals ein Team sind). Völker 25/24/26 % und 27/26/21 % (Königreich/Grabesbund/Horde).
  Innere Brücke fällt jetzt vor der äußeren (Ø Tag 8 und 12, vorher 11 und 8) – nicht untersucht, vermutlich weil im Tal Dinge
  gerückt sind. Nicht gemessen: jeder gegen jeden, zu zweit im Tal, Menschen-Modell, schwer/brutal, ob Computer Bucht und
  Plattform besuchen.
- **Nach „Bodenarten“** (96 Partien, 4 Teams × 2, Computer normal, bis Tag 100): Tempo unverändert – Pass-Boss Ø Tag 28,
  Festung Ø Tag 39 (frühestens 25), erste Mine der Mitte Ø Tag 25, Minen der Mitte Tag 35 / 50: 4,8 / 8,5 von 12, Minen im Tal
  Tag 14: 5,7. Je Tal 31/27/20/22 %, Stärke je Startort Tag 14: 94–103 %, Talhälften 99 : 101 %, Völker 23/27/25 %
  (Königreich/Grabesbund/Horde). Tor fällt Ø Tag 12 (vorher 14), innere Brücke Tag 10, äußere Tag 13.
- **Nach der Regel „Computer ohne Stadt greift an“** (96 Partien, 4 Teams × 2, Computer normal, bis Tag 100): 71 Partien
  beendet (vorher 58–66), Ø 79 Tage; je Tal 25/26/29/20 %, Stärke je Startort Tag 14: 94–105 %, Talhälften 103 : 97 %,
  Pass-Boss Ø Tag 29, Festung Ø Tag 40, erste Mine der Mitte Ø Tag 25; Völker 23/26/26 % (Königreich/Grabesbund/Horde).

## Code-Review (12/2026, dritte Runde)

**Geprüft und in Ordnung:** 0 schwarze Felder, wenn man jedes Feld betritt und alle Aussichtsorte besucht; alle acht Lagen gleich;
die Karte ist dicht; 7 alte Spielstände laden; andere Karten und die KI sonst bitgleich; 22 Partien mit heimatlosen Computern ohne
Fehler.

**Behobene Befunde** (die Karte selbst ist unverändert):
- **„Weiterspielen“:** Das Pflaster (auf Zufallskarten auch Innleite, dazu die Schneetanne) kam erst nach dem Laden und verwarf die im
  Menü vorab gemalten Kacheln samt Übersicht. Jetzt lädt `menuPrewarm` diese Texturen zuerst (`kartenTex`, `UI.preMap`). Gemessen auf
  einem ausgelasteten Rechner (Zeiten grob): vorher 3× `dropChunks` und 18 Kacheln weg, Karte steht nach 1,5–1,9 s (3 Läufe);
  jetzt 0×, 0,6–1,2 s (8 Läufe).
- **Zwei heimatlose Helden im Pass:** Mit entgegengesetzten festen Zielen versperrten sie sich gegenseitig den Weg und blieben stehen.
  Jetzt übernimmt nach einem Tag der eine das Ziel des anderen (`aiHeimatZug`, `h.heimWart`).
- **Testlücken:** Pass-Boss mit Probearmeen dicht unter und über 2,1 (rot bei 2,0, 2,05 und 2,2); Pflaster einer Talstadt aus der
  Kachel-Werkstatt gegen selbst gemalt; Fingerabdruck der Karte bei fester Saat (`TB_FP`, fällt auf, wenn `TB.boden` nicht mehr
  zählt); Stadt des Verbündeten als einzige leere; Losgehen genau am 7. Tag.
- **Helge** nannte für neu vergebene Changelog-Nummern das Datum des ersten Auftretens der Nummer; jetzt das Commit-Datum genau dieses
  Eintrags (Nummer und Text).

**Bekannte Hinweise (nicht geändert):**
- Die Kartenerzeugung dauert 15–45 % länger als vor Ecken, Bodenarten und Pflaster.
- Beim Zeichnen entstehen mehr Übergangsstücke (596 → 829); am iPhone X nicht gemessen.
- Die Regel für Computer ohne Stadt greift nicht, wenn es gar kein Ziel gibt: Schonfrist, ein Verbündeter versperrt den Pass, Blaufeld
  (Wasserburg, nur per Fähre).

## Offen

- **Ecken und Diagonalen** (12/2026): Fairness und Tempo sind nachgemessen (Abschnitt „Messung“); die Bucht liegt weit weg
  (4911), ob Computer sie und die Plattform besuchen, ist nicht geprüft.
- **Wächter fallen in zwei Wellen:** Die Stärke der Computer springt mit dem Rekrutieren an Tag 8; ein Achswächter fällt
  deshalb entweder an Tag 2–5 oder erst danach. Enger an „Ende der ersten Woche“ ginge es nur über die KI.
- **Fraktion „automatisch“** bleibt, wie sie ist (Entscheidung des Spielers 12/2026): Verbündete spielen die Fraktion des
  Spielers, jeder Gegner bekommt einzeln eine der beiden anderen ausgelost.
- **Schneeberge bleiben, wie sie sind** (Entscheidung des Spielers 12/2026): das vorhandene Bergbild auf Schneeboden, aufgehellt
  (`tbSchneeberg`) – „sieht so auch gut aus“. Ein eigenes Bild von Codex ist nicht nötig.
- **Kachel-Werkstatt:** kein Test vergleicht die Schneeberge dieser Karte pixelgenau mit der eigenen Zeichnung.
- Online-Spiel auf der Karte ist nicht ausprobiert (Server nimmt bis 10 Plätze, keine Kartenliste).
- Eine Partie mit einem Menschen ist nur angespielt, nicht durchgespielt.
