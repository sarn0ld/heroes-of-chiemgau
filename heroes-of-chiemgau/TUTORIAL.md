# Tutorial – Stand und Aufbau

Stand 12/2026: **gebaut** als **ein Kapitel mit sechs Abschnitten**, die ohne Unterbrechung ineinander übergehen; auf `develop` in der Vorschau, noch nicht veröffentlicht. Dieses Dokument hält fest, warum es das Tutorial gibt (Abschnitt 1), was es lehrt (2–3), wie es im Code sitzt (4), was es bewusst nicht anfasst (5) und was offen ist (6).

Das Tutorial ist eine eigene, sehr einfache kleine Kampagne (`CAMP.tut`, eine Mission „Julebärs Schule“) mit eigenem Knopf im Hauptmenü, direkt über „Kampagne“. Lehrer ist Julebär, Schüler ist Juli, Ort ist Wasserburg. Am Ende stehen die acht Regeln des Plakats `promo/spickzettel-gruenschnaebel.jpg` („Spickzettel für Grünschnäbel“). Dauer: etwa zehn Minuten.

**Geschichte:** Zuerst waren es sieben einzelne Lektionen mit je eigenem Start und Endbildschirm. Nach dem Probedurchlauf des Spielers (10.12.2026, 12 Minuten für alle sieben, einmal aus der Kampfschule geflohen und damit die Lektion verloren) wurde umgebaut: Es störte, dass die Stadt in jeder Lektion von vorn anfing; Laufen und Einsammeln sollte der Anfang sein; der erste Kampf sollte gleich die Kampfschule sein; die Stärke steht schon nach dem ersten Antippen in der Statuszeile. Alle Texte hat der Spieler danach einzeln abgesegnet (meist die kürzere Fassung).

## 1. Warum: so spielt ein Anfänger

Ausgewertet sind die Berichte eines Testers, der das Spiel neu kennengelernt hat (Zuordnung in der Umgebungsvariable `TESTER`; Namen stehen nicht im Repo). 14 Berichte vom 06. bis 10.12.2026: zwei freie Partien, fünf Anläufe auf Kapitel I.

**Freie Partie (Chiemgau, Königreich gegen Horde auf „normal“), Stand an Tag 3:**

- 14 060 Gold auf dem Konto, kein einziges Gebäude gebaut (Wasserburg wie am Start).
- 14 Speerträger und 9 Bogenschützen gekauft – sie stehen in der Garnison. Der Held läuft mit der Startarmee herum (18 Speerträger, 7 Bogenschützen, 5 Sturmadler).
- Eine Mine erobert; der Computer hat schon vier.

**Kapitel I, der längste Anlauf (7 Tage):**

| Tag | Gold | Was passiert |
|---|---|---|
| 1–2 | 7 000 → 8 600 | Juli läuft los. Nichts gekauft, nichts gebaut. In Wasserburg warten 14 Speerträger und 9 Bogenschützen (zusammen 1 740 Gold). |
| 3 | 11 500 | Zwei Kämpfe, die das Spiel als „ebenbürtig“ anzeigt (18 Wölfe, 9 Riesenspinnen). Beide gewonnen, aber ein Fünftel der Armee ist weg. |
| 4 | 13 100 | Angriff auf 15 Sturmadler – Anzeige „tödlich“. Juli fällt, die Armee ist weg. |
| 5–7 | 14 100 → 16 100 | Drei Tage lang nur „Zug beenden“. Kein Held, und Wasserburg hat in Kapitel I keine Taverne: Er hätte erst die Taverne bauen (500 Gold, 5 Holz) und Juli dann für 2 500 Gold zurückholen müssen. Heinz nimmt derweil drei Minen und heuert einen zweiten Helden an. Abbruch an Tag 7. |

Die anderen vier Anläufe enden an Tag 1 oder 2, jedes Mal mit der unveränderten Startarmee. Vom letzten Start (10.12.) gibt es noch keinen weiteren Bericht.

**Was daraus folgt:**

1. Er weiß nicht, dass man Truppen kaufen muss – oder dass gekaufte Truppen erst zum Helden müssen. Das Spiel legt Gekauftes in die Garnison, auch wenn der Held in der Stadt steht (`A.recruit`); mitnehmen geht nur über „Alle zum Helden“.
2. Er baut nie. Gold sammelt sich an (bis 16 100), während ein Gebäude und einmal Anheuern zusammen etwa 10 000 kosten.
3. Er liest die Stärke-Anzeige nicht – oder weiß nicht, was sie bedeutet. Das Spiel zeigt sie vor jedem Angriff auf Kreaturen im Fenster an (`askFight0`: „Geschätzt: … – Stärke: tödlich“, mit „Angreifen“, „Auto-Kampf“, „Nicht kämpfen“). Er hat trotzdem angegriffen.
4. Ohne Held weiß er nicht weiter. Dass man eine Taverne braucht und Helden dort zurückholt, sagt ihm niemand.
5. Bewegen, Aufsammeln und „Zug beenden“ kann er. Der erste Abschnitt darf also kurz sein.

**Rahmen (Entscheidung des Spielers, 10.12.2026):** Hilfen im normalen Spiel – etwa gekaufte Truppen automatisch zum Helden oder ein Hinweis beim Rundenende – wurden abgelehnt: „Das muss man schon selbst rausfinden.“ Das Tutorial ist deshalb ein eigener, freiwilliger Bereich. Am freien Spiel, an den Online-Partien und an der Kampagne ändert es nichts; Heinz bleibt, wie er ist.

Die Anleitung im Menü (`A.help`) hilft ihm nicht: eine lange Textseite, für Maus und Tastatur geschrieben („Doppelklick“, „Leertaste“). Am Handy liest das niemand vor dem ersten Zug.

## 2. Die sechs Abschnitte

| Abschnitt | Name | Aufgaben | Regeln des Plakats |
|---|---|---|---|
| 1 | Loslaufen und einsammeln | Holz aufheben · Schatztruhe öffnen · nach Wasserburg gehen | – (Bedienung: einmal tippen zeigt, noch einmal tippen läuft) |
| 2 | Truppen kaufen, ab zum Helden! | Stadt öffnen · alle Speerträger kaufen · alle Bogenschützen kaufen · „Alle zum Helden“ | 1 Truppen kaufen · 2 Ab zum Helden |
| 3 | Minen erobern, zweiten Helden anheuern! | Sägewerk erobern · Taverne bauen · zweiten Helden anheuern · mit dem Neuen die Erzmine erobern | 6 Minen erobern · 7 Zweiten Helden anheuern |
| 4 | Gold ausgeben, jeden Tag bauen! | Zug beenden (heute ist schon gebaut) · Behausung der Sturmadler bauen · alle Sturmadler kaufen · mit Juli abholen | 3 Gold ausgeben · 4 Jeden Tag bauen · 8 Zug beenden |
| 5 | Im Kampf (Kampfschule) | Höhlenbären angreifen · im Kampf in freier Reihenfolge: warten · vorgehen · schießen · angreifen · zaubern · dann gewinnen | – (erster Kampf überhaupt, ohne Auto-Kampf) |
| 6 | Erst Stärke vergleichen – dann Heinz | Wölfe einmal antippen · Wölfe schlagen · Heinz einmal antippen · Verstärkung holen · Truppen des zweiten Helden holen (Heldentausch) · Heinz besiegen | 5 Erst Stärke vergleichen |

Danach: Heinz und Juli, Julebärs Merksatz, Julebärs Brief mit fünf weiteren Kniffen (Schützen brauchen Abstand, Magiergilde und Schreine, Marktplatz, Kapitulieren, in der ersten Woche ist die Stadt meist sicher – statt die acht Regeln zu wiederholen; Wunsch des Spielers), Endbildschirm „Tutorial geschafft“ mit „Zur Kampagne“. Der Endbildschirm zeigt das Siegbild `img/kampagne/tut-sieg.webp` (`winPic` an der Mission, wie bei der Kampagne); dasselbe Bild steht oben auf der Tutorialseite, sobald das Tutorial geschafft ist.

## 3. Aufbau

### 3.1 Grundsätze

- **Alles bleibt.** Was der Spieler kauft, baut und erobert, steht bis zum Schluss: Juli beginnt mit acht Speerträgern und 7 000 Gold, kauft in Abschnitt 2 dazu (22 Speerträger, 9 Bogenschützen), baut in Abschnitt 4 den Adlerhorst (7 Sturmadler) und zieht so in die Kampfschule und gegen Heinz.
- **Eine Aufgabe, ein Handgriff.** Unten steht eine Leiste: klein „🎯 Abschnitt 2/6 · Aufgabe 2/4“, darunter fett „Kaufe alle Speerträger“ und die Anleitung (im Kampf nur „Aufgabe 2/7“, damit die Leiste schmal bleibt). Sie bleibt stehen, bis die Aufgabe erledigt ist.
- **Das Ziel leuchtet.** Der Knopf, der dran ist, pulsiert golden („Stadt“, „Alle 14“, „Alle zum Helden“, „Bauen“, „Anheuern“, „Held“, „✖“, „Zug Ende“); auf der Karte liegt ein pulsierender Ring auf dem Ziel, die Karte springt einmal dorthin.
- **Zwischen den Abschnitten** gibt es keinen Endbildschirm: Julebär sagt einen Merksatz („Merk dir: …“), Juli antwortet, dann kommt der Brief zum nächsten Abschnitt mit Julis Antwort. Erst dann erscheinen die Gegner und Orte des neuen Abschnitts (Minen in 3, Bären in 5, Wölfe und Heinz in 6) – vorher kann niemand hineinlaufen.
- **Stärke lesen:** Einmal antippen genügt, die Stärke steht in der Statuszeile („… – Stärke: tödlich · nochmal tippen = losgehen“). Die Aufgaben „Tippe … einmal an“ zählen genau das (`tutSah`). Greift man trotz „stark“ oder „tödlich“ an, kommt statt der Kampfknöpfe nur „↩ Lieber nicht“ mit einem Satz von Julebär und einer wechselnden Antwort von Juli (`tutFight`, `TUT_JU`).
- **Verlieren kann man nicht – aber auch nicht alles.** Zu Beginn jedes Abschnitts entsteht ein Rücksetzpunkt (`kk_cp_tut`). Fällt oder flieht Juli, tröstet Julebär, und es geht am Anfang dieses Abschnitts weiter (Brief erneut, Stadt und zweiter Held bleiben). Im Seitenmenü: „Abschnitt neu starten“.
- **Hilfen, wenn etwas gerade nicht geht:** müder Held („Zug Ende“ leuchtet), heute schon gebaut (`tutBau`), Knopf gesperrt, Juli steht nicht in der Stadt (`tutHol`: erst mit „Held“ zu Juli wechseln, dann die Stadt antippen und „Juli hingehen“).
- **Damit kein Abschnitt stockt:** Zu Beginn eines Abschnitts sind die Helden ausgeruht, und der Vorrat wird still auf das Nötige aufgefüllt (`min` am Abschnitt; greift im normalen Verlauf nicht, weil 7 000 Gold reichen).
- **Juli redet mit.** Er antwortet auf Briefe und Merksätze, ruft nach manchen Aufgaben dazwischen (Feld `ju`, als eigener Dialog mit seinem Bild – Meldungen waren dem Spieler zu schnell weg; in der Stadt wartet der Spruch, bis sie zu ist, `vars.jq`, `tutJuSagt`; `juIf` = nur unter einer Bedingung) – trockener Holzfäller, der Brezen dabeihat. Im Kampf gibt es keine Zwischenrufe.
- **Kein Hinweis in der Kampagne.** Kapitel I weist nicht auf das Tutorial hin (Entscheidung des Spielers).

### 3.2 Die Kampfschule (Abschnitt 5)

- **Gegner:** fünf Höhlenbären an der Innbrücke („schwach“). Sie sind langsamer als die Sturmadler und schneller als Speerträger und Schützen; damit ergibt sich von selbst die Folge Sturmadler warten → Speerträger gehen vor → Bogenschützen schießen → Zauber → Sturmadler greifen an. Wolpertinger waren zu schnell: Sie standen oft schon in Runde 1 vor den Schützen.
- **Kein Auto-Kampf im Fenster** vor diesem Kampf (`selbst:1` am Abschnitt); „Auto“ leuchtet erst, wenn alles ausprobiert ist.
- **Leiste oben.** Im Kampf steht die Aufgabenleiste unter der Kopfzeile, kleiner gesetzt (`.tutk`). Am Handy hochkant passt sie in den freien Streifen über dem Feld; quer und im Browser rückt das Kampffeld um die Leistenhöhe nach unten (`UI.tutCH`, einzige Stelle in `geo()`, nur bei `tutOn()`).
- **Freie Reihenfolge.** Die fünf Kampfaufgaben (`frei:1`) dürfen in jeder Reihenfolge erledigt werden. Die Leiste zeigt die erste offene Aufgabe, die mit der Einheit am Zug geht (`can()`); geht keine, sagt sie, was diese Einheit stattdessen tun kann.
- **Gehen ist kein Angreifen.** „Geh vor“ zeigt mit dem Ring auf ein freies Feld, das möglichst nicht neben einem Gegner liegt (`tutKVor`); „Greif an“ und „Schieß“ legen den Ring auf den Gegner selbst – angegriffen wird, indem man den Gegner antippt, nicht das Feld davor.
- **Gezählt wird nur, was der Spieler selbst tut** (`tutKampfSpur`; nichts davon im Auto-Kampf).
- **Nachschub.** Ist der Kampf vorbei, aber noch nicht alles ausprobiert, schickt Julebär neue Bären (`tutNochmal`).
- **Niemand stirbt richtig.** Vor dem Kampf merkt sich das Tutorial Julis Armee (`vars.arm`); nach jedem Übungskampf und am Ende der Schule ist sie wieder vollzählig, das Mana voll (`tutHeil`). Julebär sagt das auch. `tutHeil` füllt nur auf und nimmt nie etwas weg, der Merkzettel gilt für einen Kampf: Im Probespiel des Spielers (10.12., 36 Tage in der Kampfschule „Quatsch gemacht“) flohen die Bären vor der großen Armee, der Merkzettel von Tag 2 blieb liegen, und beim nächsten Nachschub waren 100 Speerträger weg. Deshalb fliehen Übungsgegner im Tutorial auch nicht mehr (`monMood`, nur bei `tutOn()` und Objekten mit `tag`).
- **Zauberbüchl.** `zb:['arrow']` am Abschnitt: Juli bekommt den Magischen Pfeil, wenn der Abschnitt beginnt.

### 3.3 Heinz (Abschnitt 6)

Heinz vom Stein gibt es bis dahin nicht auf der Karte (`remove` in der Mission); `tutHeinzKommt` stellt ihn an die Straße nach Amerang und rechnet mit der Armee, die der Spieler wirklich hat: Heinz wird so stark, dass er „tödlich“ ist (etwa gleich stark wie Juli), und in Wasserburg liegt so viel Verstärkung samt Gold bereit, dass er danach – zusammen mit den Truppen, die der zweite Held abgibt (Aufgabe `tausch`: „Alle zu Juli“ im Tauschfenster, der erste Trupp bleibt beim anderen Helden; `tutH2`) – „schwach“ ist. Hat kein anderer Held mehr als einen Trupp, entfällt der Tausch. Er steht fest und wächst nicht mehr. Die acht Wölfe an der Straße nach Süden sind „sehr schwach“ – der erste Kampf, in dem „Auto-Kampf“ erlaubt ist.

## 4. Technik

Alles steht in `index.html` im Abschnitt direkt vor „Online-Spiel“ (Funktionen `tut…`, Daten `CAMP.tut`).

- **Kampagnen-Technik als Unterbau:** feste Karte aus Saat und Ausschnitt (`seed:4101`, `TUT_RECT` – 21×17 Felder um Wasserburg, alles Übrige per `TUT_CLEAR` geleert), Briefe über `campSay`, Stand in `kk_cs_tut`, Fortschritt in `kk_camp` unter `tut` (mit `tv:2` = neuer Aufbau).
- **Abschnitte:** `CAMP.tut.ms[0].parts[]` mit `n`, `rule` (Stichwort, wird nicht mehr angezeigt), `say` (Brief; auch Funktion), `add` (Objekte, die erst jetzt erscheinen), `min` (Mindestvorrat), `init()`, `steps`, `end` (Merksatz), `after()`, `selbst`, `zb`, `watch`. Laufender Abschnitt: `G.camp.vars.part`; `vars.pb` = bis wohin eingerichtet, `vars.intro` = Brief noch offen, `vars.pd` = Tag des Abschnittsbeginns. `tutTeilStart` richtet ein, legt den Rücksetzpunkt an und zeigt den Brief; `tutTeilEnde` zeigt den Merksatz und schaltet weiter bzw. beendet das Tutorial (`campEnd`).
- **Aufgaben sind Zustandsprüfungen, keine Haken im Spiel.** Jede Aufgabe hat eine im ganzen Kapitel eindeutige `id`, `ok()`, dazu `glow()` (leuchtende Knöpfe) und `mark()` (Ring auf der Karte bzw. `{hex}` im Kampf); wahlweise `how` als Funktion, `skip()` (entfällt still), `ju`/`juIf`, `tip` (nur antippen: nie „müde“), `h2` (Aufgabe des zweiten Helden), `kampf`/`frei`/`can`. Erledigte stehen in `G.camp.done`. `tutTick` läuft alle 350 ms, tut außerhalb des Tutorials nichts (`tutOn()`), prüft die Aufgaben, zeichnet die Leiste `#tutbar` (über `setHTML`), setzt `.tutglow` und den Ring `#tutmark`. Aktionen wie `A.recruit` oder `A.build` wurden dafür nicht angefasst.
- **Rücksetzpunkt:** `tutCpSave` schreibt den Stand zu Beginn des Abschnitts nach `kk_cp_tut`, `tutCpLoad` lädt ihn (`tutFail`, „Abschnitt neu starten“ über `A.campRestart`); fehlt er, beginnt das Tutorial von vorn.
- **Berichte:** `meta.camp='tut:0'`, `kind` = `start`, `camp:<aufgabe>`, `camp:teil<n>` (Abschnitt n beginnt), `camp:zurueck` (Rücksetzpunkt geladen), `camp:held` (Juli verloren), `ende` – damit sieht man, an welcher Aufgabe Anfänger hängen bleiben und wie lange ein Abschnitt dauert.
- **Eingriffe in bestehenden Code**, alle hinter `tutOn()`: `askFight0` und der Angriff auf Helden in `moveHero` fragen zuerst `tutFight`; `geo()` rückt das Kampffeld um `UI.tutCH` nach unten; `campEndScreen` reicht an `tutEndScreen` weiter; Beschriftungen im Seitenmenü („Tutorial 3/6: …“, „Abschnitt neu starten“) und bei Spielständen; Knopf im Hauptmenü.
- **Seiten:** `tutPage` (weiterspielen oder beginnen, darunter die sechs Abschnitte als Übersicht – nicht einzeln wählbar), `tutEndScreen` (schreibt kein `kk_last`), `A.tutMenu`, `A.tutGo`. `tutMigrate` verwirft beim Start Stände und Fortschritt des alten Aufbaus mit sieben Lektionen (gab es nur in der Vorschau).
- **Tests** (`node tests/run.js tutorial`, 17 Stück, etwa 45 s): jeder Abschnitt über die echten Aktionen samt Übergang in den nächsten (Helfer `TUT.start(pg,n)` spult bis Abschnitt n vor); Kampfschule nach Anleitung gespielt (bei jedem Zug passt die Leiste zwischen Kopfzeile und Kampffeld – kleines iPhone mit und ohne nachgeahmtes Safari, Handy quer, Browser; gegengeprüft mit zu großer Leiste), Nachschub nach sofortigem „Auto“; Heinz für mehrere Armeen erst „tödlich“, nach der Verstärkung „schwach“; Rücksetzpunkt; freies Spiel und Kampagne unberührt; eigener Fortschritt und Stand, Berichte, `tutMigrate`; kleines iPhone 375×635 mit und ohne nachgeahmtes Safari für alle Dialoge, die Warnung, die Leiste in der Stadt, Endbildschirm und Tutorialseite. Die Prüfungen hängen am Zustand (Abschnitt, Aufgaben-Kennung, `onclick` der leuchtenden Knöpfe), kaum an Wortlauten.
- **Karte:** Das Tutorial hängt wie die Kapitel an `genWorld`, `terrChiemgau` und `landmarksCG`. Verschiebt sich dort etwas, schlagen die Tests an (Wege, Stärken) – dann die Orte (`TUT_HOLZ`, `TUT_SAEGE`, `TUT_BAER`, `TUT_HEINZ` …, Weltkoordinaten) nachziehen. Wölfe und Bären dürfen nicht neben dem Weg zu einem anderen Ziel stehen (Kreaturen bewachen die Nachbarfelder).

## 5. Was sich nicht ändert

Entscheidung des Spielers (10.12.2026): Freies Spiel, Online-Partien und die Kampagne „Die Maibäume des Schicksals“ bleiben unberührt – sie werden gerade gespielt.

- Leiste, Leuchten, Ring, Rücksetzpunkt und Julebärs Warnung gibt es nur, solange `G.camp.c==='tut'` gilt. Ein Test startet nach dem Tutorial ein freies Spiel und ein Kapitel und prüft, dass nichts davon übrig bleibt.
- `genWorld`, `terrChiemgau` und `landmarksCG` sind nicht angefasst; die Fingerabdrücke der Kapitel (`CAMP_FP`) gelten weiter.
- Spielstände: freies Spiel `kk_auto`, Kampagne `kk_cs_maibaum`, Tutorial `kk_cs_tut` (dazu der Rücksetzpunkt `kk_cp_tut`) – getrennt nebeneinander.
- Das Tutorial schaltet keine Kapitel frei und umgekehrt.

## 6. Entscheidungen und Offenes

Entschieden (10.12.2026): Name „Tutorial“; **ein Kapitel statt einzelner Lektionen**; Laufen und Einsammeln zuerst, Minen und zweiter Held gleich nach dem Kaufen; der erste Kampf ist die Kampfschule; Lehrer Julebär; Knopf über der Kampagne; kein Hinweis in Kapitel I; Gegner am Schluss Heinz vom Stein; keine Abhakliste; das Plakat wird nicht gezeigt (dort ist Juli falsch gemalt – Juli ist der bärtige Holzfäller). Bei den Texten wählte der Spieler fast immer die kürzere Fassung; sachlich wichtig war ihm: Gekaufte Truppen verteidigen erst die Stadt (nicht „kämpfen nur bei dir“).

Offen:

- **Einzelne Abschnitte wiederholen** (z. B. nur die Kampfschule) geht nicht mehr; bei Bedarf über vorbereitete Stände.
- **Nach der Veröffentlichung:** Berichte der ersten Anfänger auswerten – an welcher Aufgabe wird abgebrochen, wie lange dauert jeder Abschnitt.
