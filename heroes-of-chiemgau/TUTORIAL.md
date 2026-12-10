# Tutorial – Stand und Aufbau

Stand 12/2026: **gebaut** (sieben Lektionen: sechs nach dem Plakat, dazwischen die Kampfschule), auf `develop` in der Vorschau, noch nicht veröffentlicht. Dieses Dokument hält fest, warum es das Tutorial gibt (Abschnitt 1), was es lehrt (2–3), wie es im Code sitzt (4), was es bewusst nicht anfasst (5) und was offen ist (6).

Das Tutorial ist eine eigene, sehr einfache kleine Kampagne (`CAMP.tut`) mit eigenem Knopf im Hauptmenü, direkt über „Kampagne“. Sieben kurze Lektionen, jede mit drei bis sieben kleinen Aufgaben, jede Aufgabe mit einer Anleitung in ein bis drei Sätzen. Lehrer ist Julebär, Schüler ist Juli, Ort ist Wasserburg. Die Reihenfolge folgt dem Plakat `promo/spickzettel-gruenschnaebel.jpg` („Spickzettel für Grünschnäbel“, acht Regeln).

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
5. Bewegen, Aufsammeln und „Zug beenden“ kann er. Lektion 1 darf also kurz sein.

**Rahmen (Entscheidung des Spielers, 10.12.2026):** Hilfen im normalen Spiel – etwa gekaufte Truppen automatisch zum Helden oder ein Hinweis beim Rundenende – wurden abgelehnt: „Das muss man schon selbst rausfinden.“ Das Tutorial ist deshalb ein eigener, freiwilliger Bereich. Am freien Spiel, an den Online-Partien und an der Kampagne ändert es nichts; Heinz bleibt, wie er ist.

Die Anleitung im Menü (`A.help`) hilft ihm nicht: eine lange Textseite, für Maus und Tastatur geschrieben („Doppelklick“, „Leertaste“). Am Handy liest das niemand vor dem ersten Zug.

## 2. Die acht Regeln und ihre Lektionen

Die Lektionen gehen die Regeln in der Reihenfolge des Plakats durch. Dazwischen steht – auf Wunsch des Spielers (10.12.2026) – eine Kampfschule: Nach „Erst Stärke vergleichen!“ führt der Spieler einmal selbst einen Kampf.

| Lektion | Name | Regel des Plakats | Fehler in den Berichten |
|---|---|---|---|
| 1 | Truppen kaufen! | 1 Truppen kaufen! | Kapitel I: in sieben Tagen nichts gekauft |
| 2 | Ab zum Helden! | 2 Ab zum Helden! | freie Partie: 23 Mann bleiben in der Garnison |
| 3 | Gold ausgeben, jeden Tag bauen! | 3 Gold ausgeben, nicht horten! · 4 Jeden Tag bauen! | 14 060 bzw. 16 100 Gold ungenutzt, kein Gebäude |
| 4 | Erst Stärke vergleichen! | 5 Erst Stärke vergleichen! | Angriff auf „tödlich“ kostet Held und Armee |
| 5 | Im Kampf | – (Kampfschule, nicht auf dem Plakat) | – (bis dahin laufen alle Kämpfe per Auto-Kampf) |
| 6 | Minen erobern, zweiten Helden anheuern! | 6 Minen erobern · 7 Zweiten Helden anheuern! | eine Mine gegen vier; drei Tage ohne Held |
| 7 | Zug beenden! Und dann: Heinz | 8 Zug beenden! | – (Abschluss: alles zusammen gegen Heinz vom Stein) |

## 3. Aufbau

### 3.1 Grundsätze

- **Eine Aufgabe, ein Handgriff.** Unten steht eine Leiste „🎯 Aufgabe 2/3 – Kaufe alle Speerträger“ mit der Anleitung darunter. Sie bleibt stehen, bis die Aufgabe erledigt ist.
- **Das Ziel leuchtet.** Der Knopf, der dran ist, pulsiert golden („Stadt“, „Alle 14“, „Alle zum Helden“, „Bauen“, „Anheuern“, „✖“, „Zug Ende“); auf der Karte liegt ein pulsierender Ring auf dem Ziel, die Karte springt einmal dorthin.
- **Julebär hält von aussichtslosen Kämpfen ab.** Zeigt das Kampffenster „stark“ oder „tödlich“, kommt statt der drei Knöpfe nur „↩ Lieber nicht“ mit einem Satz von Julebär. So lernt man die Anzeige zu lesen, ohne den Helden zu verlieren.
- **Man kann kaum verlieren.** Geht der Held doch verloren und ist kein Ersatz möglich, tröstet Julebär und die Lektion beginnt von vorn.
- **Müder Held:** Kann kein Held mehr laufen und die Aufgabe liegt auf der Karte, zeigt die Leiste „Tippe auf Zug Ende“ und der Knopf leuchtet.
- **Kurz.** Eine Lektion dauert ein bis drei Minuten. Alle Lektionen sind von Anfang an frei wählbar und wiederholbar.
- **Gleicher Held, gleiche Gegend, gleiche Zahlen wie Kapitel I:** Juli um Wasserburg, Startarmee 22 Speerträger, 10 Bogenschützen, 5 Sturmadler, in der Stadt 14 Speerträger und 9 Bogenschützen.
- **Juli redet mit.** Juli antwortet auf Julebärs Briefe und Schlussworte (eigener Dialog nach dem Brief), ruft nach manchen Aufgaben dazwischen (Feld `ju` an der Aufgabe: kleine Meldung mit seinem Kopf, `tutJu`) und gibt einen wechselnden Satz ab, wenn Julebär einen Angriff verbietet (`TUT_JU`). Ton: trockener Holzfäller, der eigentlich bloß Holz machen wollte. Im Kampf gibt es keine Zwischenrufe (dort stören Meldungen).
- **Kein Hinweis in der Kampagne.** Kapitel I weist nicht auf das Tutorial hin (Entscheidung des Spielers).

### 3.2 Die Lektionen

| Lektion | Aufgaben | Besonderheit |
|---|---|---|
| 1 | nach Wasserburg gehen · alle Speerträger kaufen · alle Bogenschützen kaufen | Julebär am Ende: „Hast du gesehen, wo deine Neuen stehen? In der Stadt.“ |
| 2 | Stadt öffnen · „Alle zum Helden“ · Wegelagerer vertreiben | 18 Haberfeldtreiber an der Brücke: ohne Garnisonstruppen „stark“ (Julebär hält ab), mit ihnen „schwach“ |
| 3 | Behausung der Sturmadler bauen · alle Sturmadler kaufen · mitnehmen · Zug beenden · am nächsten Tag wieder bauen | zeigt: ein Gebäude pro Tag, über Nacht kommt Gold |
| 4 | Wölfe schlagen · Sturmadler ansehen · Verstärkung holen · Sturmadler schlagen | 8 Wölfe „sehr schwach“; 17 Sturmadler erst „tödlich“ (Julebär hält ab), nach dem Einkauf „schwach“ |
| 5 | Wolpertinger angreifen · im Kampf in beliebiger Reihenfolge: schießen · vorrücken · im Nahkampf angreifen · abwehren oder warten · zaubern · dann den Kampf gewinnen | 28 Wolpertinger („schwach“); das Kampffenster bietet hier keinen Auto-Kampf; Julebär steckt Juli ein Zauberbüchl mit dem Magischen Pfeil zu; siehe 3.3 |
| 6 | Sägewerk erobern · Taverne bauen · zweiten Helden anheuern · mit dem Neuen die Erzmine erobern | an einem Tag machbar; Julebär: „Fällt dein Held, wartet er in der Taverne.“ |
| 7 | rüsten (kaufen, mitnehmen, bauen) · Zug beenden · Heinz vom Stein besiegen | Heinz steht fest, bekommt bis Tag 10 täglich einen Speerträger; am ersten Tag höchstens „stark“, ab dem zweiten mit Bauen und Kaufen „ebenbürtig“ |

Nach Lektion 7: Brief von Julebär mit den acht Regeln, dann „Zur Kampagne“.

### 3.3 Die Kampfschule (Lektion 5)

- **Leiste oben.** Im Kampf steht die Aufgabenleiste unter der Kopfzeile (unten stehen am Handy die eigenen Truppen), kleiner gesetzt (`.tutk`), höchstens zwei Zeilen Anleitung. Am Handy hochkant passt sie in den freien Streifen über dem Feld; quer und im Browser rückt das Kampffeld um die Leistenhöhe nach unten (`UI.tutCH`, einzige Stelle in `geo()`, nur bei `tutOn()`).
- **Freie Reihenfolge.** Die fünf Kampfaufgaben (`frei:1`) dürfen in jeder Reihenfolge erledigt werden. Die Leiste zeigt immer die erste offene Aufgabe, die mit der Einheit am Zug geht (`can()`); geht keine, sagt sie, was diese Einheit stattdessen tun kann („Am Zug: Speerträger, noch zu weit weg. Rück vor …“).
- **Ring und Leuchten im Kampf.** Der Ring liegt auf dem Feld bzw. Gegner (`mark()` liefert `{hex}`), es leuchten „Abwehr“/„Warten“, „Zauber“ und am Schluss „Auto“. Nach der Zauberwahl zeigt die Leiste „Jetzt das Ziel“ mit Ring auf dem größten Stapel.
- **Gezählt wird nur, was der Spieler selbst tut** (`tutKampfSpur`: verbrauchte Schüsse, Stellungswechsel, Zeilen im Kampfprotokoll; nichts davon im Auto-Kampf).
- **Nachschub.** Ist der Kampf vorbei, aber noch nicht alles ausprobiert (zu früh „Auto“, oder die Wolpertinger standen sofort vor den Schützen), schickt Julebär neue Wolpertinger; Armee und Mana sind wieder voll (`tutNochmal`, über `watch` der Lektion).
- **Zauberbüchl.** `zb:['arrow']` an der Lektion; `tutTick` legt es Juli einmal ins Gepäck. Andere Lektionen, das freie Spiel und die Kampagne bekommen nichts davon.

## 4. Technik

Alles steht in `index.html` im Abschnitt direkt vor „Online-Spiel“ (Funktionen `tut…`, Daten `CAMP.tut`).

- **Kampagnen-Technik als Unterbau:** feste Karte aus Saat und Ausschnitt (`seed:4101`, `TUT_RECT` – 21×17 Felder um Wasserburg, alles Übrige per `TUT_CLEAR` geleert), Briefe über `campSay`, Fortschritt in `kk_camp` unter `tut`, Stand in `kk_cs_tut`, Berichte mit `meta.camp='tut:<lektion>'` und `kind:'camp:<aufgabe>'` – damit sieht man, an welcher Aufgabe Anfänger hängen bleiben.
- **Aufgaben sind Zustandsprüfungen, keine Haken im Spiel.** Jede Aufgabe hat `ok()` (z. B. „Garnison leer“), dazu `glow()` (leuchtende Knöpfe) und `mark()` (Ring auf der Karte bzw. `{hex}` im Kampf); wahlweise `how` als Funktion, `ju` (Julis Zwischenruf), `kampf`/`frei`/`can` (Kampfaufgaben). Erledigte Aufgaben stehen in `G.camp.done`. `tutTick` läuft alle 350 ms, tut außerhalb des Tutorials nichts (`tutOn()`), prüft die Aufgabe, zeichnet die Leiste `#tutbar` (über `setHTML`), setzt `.tutglow` und den Ring `#tutmark`. Aktionen wie `A.recruit` oder `A.build` wurden dafür nicht angefasst.
- **Eingriffe in bestehenden Code**, alle hinter `tutOn()`: `askFight0` und der Angriff auf Helden in `moveHero` fragen zuerst `tutFight` (Julebärs „Lieber nicht“; in der Kampfschule Dialog ohne Auto-Kampf); `geo()` rückt das Kampffeld um `UI.tutCH` nach unten; `campEndScreen` reicht an `tutEndScreen` weiter; `campSetup` kennt je Stadt `av` (kaufbare Truppen, nur vom Tutorial benutzt); Beschriftungen „Lektion“ statt „Kapitel“ im Seitenmenü und bei Spielständen; Knopf im Hauptmenü.
- **Seiten:** `tutPage` (Lektionsliste), `tutEndScreen` (Ende einer Lektion; schreibt kein `kk_last`), `A.tutMenu`, `A.tutGo`, `A.tutReset`.
- **Tests** (`node tests/run.js tutorial`, 18 Stück, etwa 40 s): Kampfschule nach Anleitung gespielt (Helfer `TUT.schule`/`TUT.zug`: bei jedem Zug passt die Leiste zwischen Kopfzeile und Kampffeld – kleines iPhone mit und ohne nachgeahmtes Safari, Handy quer, Browser; gegengeprüft mit zu großer Leiste und abgeschalteter Verschiebung), Nachschub nach sofortigem „Auto“, Julis Zwischenruf und Satz in der Warnung; jede Lektion von der ersten Aufgabe bis zum Ende über die echten Aktionen; Stärkewörter gegen `strVs` geprüft; freies Spiel und Kampagne unberührt (keine Leiste, Kampffenster wie immer, Endbildschirm wie immer); eigener Fortschritt und Stand; Neubeginn löscht nur das Tutorial; kleines iPhone 375×635 mit und ohne nachgeahmtes Safari (Briefe, Warnung, Endbildschirme, Leiste verdeckt weder Aktionsleiste noch leuchtenden Knopf – gegen eine absichtlich falsch gesetzte Leiste gegengeprüft).
- **Karte:** Die Lektionen hängen wie die Kapitel an `genWorld`, `terrChiemgau` und `landmarksCG`. Verschiebt sich dort etwas, schlagen die Lektionstests an (Wege, Stärken) – dann Orte in `CAMP.tut` nachziehen.

## 5. Was sich nicht ändert

Entscheidung des Spielers (10.12.2026): Freies Spiel, Online-Partien und die Kampagne „Die Maibäume des Schicksals“ bleiben unberührt – sie werden gerade gespielt.

- Leiste, Leuchten, Ring und Julebärs Warnung gibt es nur, solange `G.camp.c==='tut'` gilt. Ein Test startet nach einer Lektion ein freies Spiel und ein Kapitel und prüft, dass nichts davon übrig bleibt.
- `genWorld`, `terrChiemgau` und `landmarksCG` sind nicht angefasst; die Fingerabdrücke der Kapitel (`CAMP_FP`) gelten weiter.
- Spielstände: freies Spiel `kk_auto`, Kampagne `kk_cs_maibaum`, Tutorial `kk_cs_tut` – drei getrennte Stände nebeneinander.
- Das Tutorial schaltet keine Kapitel frei und umgekehrt.

## 6. Entscheidungen und Offenes

Entschieden (10.12.2026): Name „Tutorial“; sechs kurze Lektionen in der Reihenfolge des Plakats, dazu eine Kampfschule mit kleinen Aufgaben im Kampf (auch Zaubern) und lustige Zwischenrufe von Juli; Lehrer Julebär; Knopf über der Kampagne; kein Hinweis in Kapitel I; Gegner am Schluss Heinz vom Stein; keine Abhakliste; die Sturmadler bleiben (Anzahl egal); das Plakat wird nicht gezeigt (dort ist Juli falsch gemalt – Juli ist der bärtige Holzfäller).

Offen:

- **Eigenes Bild zum Abschluss** (statt des Plakats) – bisher zeigt der Endbildschirm Julis Porträt.
- **Texte** mit dem Spieler am Handy durchgehen.
- **Nach der Veröffentlichung:** Berichte der ersten Anfänger auswerten – an welcher Aufgabe wird abgebrochen, wie lange dauert jede Lektion.
