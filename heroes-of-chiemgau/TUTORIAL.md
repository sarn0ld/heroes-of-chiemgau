# Tutorial „Grünschnabel-Schule“ – Plan

Stand 12/2026, geprüft am Code von `develop` (896ae29). **Noch nichts davon ist gebaut.** Dieses Dokument ist der Plan: was Anfänger falsch machen (Abschnitt 1), was das Tutorial lehrt (2–3), wie es im Code entsteht (4), in welchen Etappen (5) und was der Spieler vorher entscheiden muss (6).

Arbeitstitel „Grünschnabel-Schule“ (nach dem Plakat `promo/spickzettel-gruenschnaebel.jpg`, „Spickzettel für Grünschnäbel“). Das Tutorial ist eine eigene, sehr einfache Mini-Kampagne vor Kapitel I: sechs kurze Lektionen, jede mit zwei bis vier kleinen Aufgaben, jede Aufgabe mit einer Anleitung in ein bis drei Sätzen. Am Ende steht der Spickzettel und der Satz „Und jetzt: Pfiat di, Heinz!“ – dann geht es in Kapitel I.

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
3. Er liest die Stärke-Anzeige nicht. Sie steht nur klein in der Statuszeile, wenn man ein Monster antippt; vor einem aussichtslosen Angriff fragt das Spiel nicht nach.
4. Ohne Held weiß er nicht weiter. Dass man eine Taverne braucht und Helden dort zurückholt, sagt ihm niemand.
5. Bewegen, Aufsammeln und „Zug beenden“ kann er. Lektion 1 darf also kurz sein.

**Rahmen (Entscheidung des Spielers, 10.12.2026):** Hilfen im normalen Spiel – etwa gekaufte Truppen automatisch zum Helden oder ein Hinweis beim Rundenende – wurden abgelehnt: „Das muss man schon selbst rausfinden.“ Das Tutorial ist deshalb ein eigener, freiwilliger Bereich. Am freien Spiel, an den Online-Partien und an der Kampagne ändert es nichts; Heinz bleibt, wie er ist.

Die Anleitung im Menü (`A.help`) hilft ihm nicht: eine lange Textseite, für Maus und Tastatur geschrieben („Doppelklick“, „Leertaste“). Am Handy liest das niemand vor dem ersten Zug.

## 2. Die acht Regeln des Spickzettels

Das Tutorial bringt genau diese acht Regeln bei – dieselben, die der Tester schon als Plakat bekommen hat. Jede Lektion endet mit ihrer Regel als Merksatz, mit dem passenden Bildfeld des Plakats.

| Nr. | Regel | Lektion | Fehler in den Berichten |
|---|---|---|---|
| 1 | Truppen kaufen! | 2 | Kapitel I: in sieben Tagen nichts gekauft |
| 2 | Ab zum Helden! Truppen gehören zum Helden | 2 | freie Partie: 23 Mann bleiben in der Garnison |
| 3 | Gold ausgeben, nicht horten! | 2, 4 | 14 060 bzw. 16 100 Gold ungenutzt |
| 4 | Jeden Tag bauen! | 4 | kein Gebäude in beiden Partien |
| 5 | Erst Stärke vergleichen! | 3 | Angriff auf „tödlich“ kostet Held und Armee |
| 6 | Minen erobern = mehr Gold | 4 | eine Mine gegen vier des Computers |
| 7 | Zweiten Helden anheuern! | 5 | drei Tage ohne Held |
| 8 | Zug beenden! | 1 | kann er; Lektion zeigt, was über Nacht passiert |

## 3. Aufbau

### 3.1 Grundsätze

- **Eine Aufgabe, ein Handgriff.** Jede Aufgabe verlangt genau eine Sache („Kaufe alle Speerträger“), nie zwei.
- **Anleitung in ein bis drei kurzen Sätzen**, in der Sprache des Handys („tippe“, nie „klicke“). Sie erscheint einmal als Dialog und bleibt danach über die Aufgabenleiste abrufbar. Die Anleitungen unten sind Entwürfe: Beim Bau wird jeder Satz am Handy-Bild gegen die echten Knöpfe geprüft („Alle 14“, „⬇ Alle zum Helden“ gibt es schon so).
- **Das Ziel leuchtet.** Der Knopf oder das Kartenfeld, das als Nächstes dran ist, pulsiert golden. Der Spieler soll nie suchen müssen.
- **Man kann nicht verlieren.** Bis zum Gesellenstück gibt es keinen Gegner und kein Zeitlimit. Geht ein Kampf verloren, sagt der Lehrer einen Satz dazu und die Aufgabe beginnt neu.
- **Kurz.** Eine Lektion dauert zwei bis vier Minuten, alles zusammen etwa 20 Minuten. Jede Lektion ist einzeln wiederholbar.
- **Gleicher Held, gleiche Gegend wie Kapitel I.** Juli rund um Wasserburg. Wer danach Kapitel I startet, kennt Held, Stadt und Umgebung schon.
- **Gleiche Zahlen wie Kapitel I**, wo es geht: 7 000 Gold, Startarmee 22 Speerträger, 10 Bogenschützen, 5 Sturmadler, in der Stadt 14 Speerträger und 9 Bogenschützen. Die Anleitungen nennen echte Zahlen.
- **Lehrer: Julebär**, per Brief – wie am Anfang von Kapitel I („Servus Juli, …“). Ton: trocken, bairisch gefärbt, nie belehrend. (Entscheidung 3.)

### 3.2 Die Lektionen

Jede Aufgabe ist ein Ziel in der bestehenden Kampagnen-Technik; „erfüllt, wenn“ nennt den Auslöser.

**Lektion 1 – „Raus aus der Stadt“** (Regel 8)
Juli steht vor Wasserburg. In Sichtweite liegt Gold, hinter dem Wald eine Truhe – weiter weg als ein Tagesmarsch.

| Aufgabe | Anleitung | erfüllt, wenn |
|---|---|---|
| Hol das Gold | Tippe auf das Gold: der Weg erscheint. Tippe noch einmal: Juli läuft los. | Gold aufgenommen |
| Lauf zur Truhe | Grüner Weg = heute zu schaffen. Der Rest muss bis morgen warten – Juli läuft, so weit er kommt. | Bewegungspunkte verbraucht |
| Beende den Zug | Tippe auf die Sanduhr. Über Nacht ruhen deine Helden aus und die Stadt zahlt Steuern. | neuer Tag |
| Öffne die Truhe | Gold oder Erfahrung – nimm, was du brauchst. | Truhe geöffnet |

Merksatz: „Erst alle Helden ziehen, dann die Sanduhr.“

**Lektion 2 – „Truppen kaufen – und mitnehmen!“** (Regeln 1, 2, 3)
Juli steht in Wasserburg, 7 000 Gold. Auf der Innbrücke lungern Wegelagerer: mit der Startarmee „ebenbürtig“, mit Verstärkung „schwach“.

| Aufgabe | Anleitung | erfüllt, wenn |
|---|---|---|
| Geh in deine Stadt | Tippe auf Wasserburg, bis sich die Stadt öffnet. | Stadt geöffnet |
| Kaufe alle Speerträger und Bogenschützen | Tippe bei jeder Truppe auf „Alle …“. Das kostet 1 740 Gold – du hast 7 000. | nichts mehr zu kaufen |
| Schick sie zum Helden | Die Neuen stehen noch in der Garnison. Tippe auf „⬇ Alle zum Helden“, sonst bleiben sie daheim. | Garnison leer, Held trägt sie |
| Vertreib die Wegelagerer | Tippe sie an und lies die Stärke: jetzt „schwach“. Dann drauf. | Kampf gewonnen |

Merksatz: „Truppen in der Stadt kämpfen nicht. Gold auf dem Konto auch nicht.“

**Lektion 3 – „Erst schauen, dann hauen“** (Regel 5)
Zwei Monstergruppen: ein paar Wölfe vor einem Goldhaufen, 15 Sturmadler vor einem Artefakt – genau die Gruppe, an der Juli in Kapitel I gefallen ist.

| Aufgabe | Anleitung | erfüllt, wenn |
|---|---|---|
| Schau dir die Wölfe an | Tippe sie einmal an. Unten steht ihre Stärke: „sehr schwach“ heißt kaum Verluste. | Monster angetippt, Anzeige gesehen |
| Schau dir die Adler an | „Tödlich“ heißt: Finger weg. Dein Held und die ganze Armee wären verloren. | Monster angetippt |
| Schlag die Wölfe | Im Kampf: Gegner antippen = angreifen. Oder „Auto-Kampf“ und zuschauen. | Kampf gewonnen |
| Hol Verstärkung und komm wieder | In Wasserburg sind neue Truppen eingetroffen. Kaufen, zum Helden, dann die Adler noch einmal antippen. | Adler besiegt |

Die Stufen einmal als Liste: sehr schwach · schwach · ebenbürtig · stark · tödlich – mit dem, was sie bedeuten (kaum Verluste · spürbare · schwere · Niederlage wahrscheinlich · sicher verloren). Ein Angriff auf „tödlich“ ist in dieser Lektion gesperrt („Lieber nicht!“ – das Schild vom Plakat).

Merksatz: „Zu stark? Truppen holen, wiederkommen.“

**Lektion 4 – „Jeden Tag bauen“** (Regeln 3, 4, 6)
Wasserburg, 10 000 Gold. Nebenan ein Sägewerk und eine Erzgrube, beide leicht bewacht.

| Aufgabe | Anleitung | erfüllt, wenn |
|---|---|---|
| Bau etwas | In der Stadt auf „Bauen“. Pro Tag geht genau ein Gebäude – ein Tag ohne Bau ist verschenkt. | ein Gebäude errichtet |
| Erobere das Sägewerk | Lauf hin, vertreib die Wächter, die Fahne gehört dir. Ab jetzt bringt es jeden Tag Holz. | Sägewerk gehört dem Spieler |
| Beende den Zug und bau wieder | Neuer Tag, neues Gebäude. Mit der nächsten Behausung gibt es Sturmadler zu kaufen. | zweites Gebäude an einem neuen Tag |
| Erobere die Erzgrube | Wie beim Sägewerk. Dein Einkommen wächst mit jeder Mine. | Erzgrube gehört dem Spieler |

Die Lektion schlägt bei „Bau etwas“ das Rathaus vor (1 000 statt 500 Gold am Tag) und erklärt in einem Satz die Reihenfolge: erst Einkommen, dann Behausungen.

Merksatz: „Jeden Tag ein Gebäude. Jede Mine ist Geld, das von allein kommt.“

**Lektion 5 – „Zu zweit geht's besser“** (Regel 7)
Wasserburg ohne Taverne – wie in Kapitel I.

| Aufgabe | Anleitung | erfüllt, wenn |
|---|---|---|
| Bau die Taverne | 500 Gold und 5 Holz. Ohne Taverne kein neuer Held. | Taverne steht |
| Heuere einen zweiten Helden an | Juli muss erst aus der Stadt heraus. Dann in der Taverne anheuern (2 500 Gold). | zwei eigene Helden |
| Lass den Neuen einsammeln | Wechsle zum neuen Helden. Er holt Holz und Gold, während Juli kämpft. | zweiter Held hat etwas aufgenommen |
| Gib Truppen weiter | Lauf mit dem einen Helden zum anderen: ihr könnt Truppen tauschen. | Truppen getauscht |

Dazu ein Satz, der in Kapitel I gefehlt hat: „Fällt dein Held, wartet er in der Taverne. Für 2 500 Gold ist er wieder da.“

Merksatz: „Ein Held kämpft, einer läuft.“

**Lektion 6 – „Gesellenstück“** (alle Regeln)
Die erste richtige kleine Partie: Juli in Wasserburg, ein schwacher Gegner in der Nachbarstadt, der sich erst ab Tag 5 rührt. Kein Schritt-für-Schritt mehr, stattdessen der Spickzettel als Liste zum Abhaken:

- Truppen gekauft und beim Helden ✔
- an 5 Tagen gebaut (3/5)
- zwei Minen erobert (1/2)
- zweiten Helden angeheuert
- kein Kampf gegen „stark“ oder „tödlich“ verloren
- die Stadt des Gegners erobert → Sieg

Vergisst er etwas (Tag ohne Bau, mehr als 5 000 Gold übrig, Truppen in der Garnison), erinnert ihn der Lehrer beim „Zug beenden“ mit einem Satz – nur hier im Tutorial, nicht im normalen Spiel. Am Ende: der Spickzettel als Bild, „Und jetzt: Pfiat di, Heinz!“ und der Knopf „Kapitel I starten“.

### 3.3 Wo es im Spiel steht

- **Hauptmenü:** eigener Knopf „🎓 Grünschnabel-Schule“ ganz oben, solange sie nicht abgeschlossen ist; danach rutscht er unter die Kampagne. (Entscheidung 4.)
- **Vor Kapitel I (nur wenn gewünscht):** Wer das Tutorial nicht gemacht hat und Kapitel I zum ersten Mal startet, wird einmal gefragt: „Zum ersten Mal hier? Die Grünschnabel-Schule dauert 20 Minuten.“ – „Erst die Schule“ / „Gleich los“.
- **Im Spiel:** Aufgabenleiste unter der Kopfzeile: „🎯 2/4 Schick sie zum Helden ❓“. Tippen zeigt die Anleitung noch einmal.

## 4. Technik

Das Tutorial ist eine zweite Kampagne `CAMP.lehre` neben `CAMP.maibaum`. Damit kommt das meiste aus dem Bestand:

| Vorhanden (Kampagne) | Nutzen fürs Tutorial |
|---|---|
| feste Karte aus Saat und Ausschnitt (`campSeeded`, `campCrop`, `campSetup`) | kleine, immer gleiche Lektionskarten rund um Wasserburg |
| Ziele mit Zielzeile (`goals`, `campGoalTxt`), Kamera auf das Ziel (`goalAt`) | jede Aufgabe ist ein Ziel |
| Dialoge mit Porträt und Brief (`campSay`) | Anleitungen und Merksätze |
| Fortschritt je Kampagne (`kk_camp`), Stand je Kampagne (`kk_cs_lehre`) | Lektionen einzeln wiederholbar, nichts kollidiert mit Kampagne oder freiem Spiel |
| Berichte je Ereignis (`kind:'camp:<ereignis>'`, `meta.camp`) | **wir sehen genau, bei welcher Aufgabe Anfänger hängen bleiben oder aufhören** |
| Tests: Dialog-Durchlauf am kleinen iPhone für alles in `CAMP` | neue Dialoge sind automatisch abgedeckt |

**Neu zu bauen:**

- **T1 Mehrere Kampagnen im Menü.** `A.campMenu` ist fest auf `'maibaum'` verdrahtet, `CAMP_ROM`/`CAMP_PIC` gelten nur für die Kapitel. Das Tutorial braucht eine eigene Seite („Lektion 1–6“ statt „Kapitel I–V“) und den Knopf im Hauptmenü.
- **T2 Neue Auslöser** in `campMatch`, je ein Aufruf `campEv(…)` an der Aktion, nur wenn `G.camp` gesetzt ist (freies Spiel und Online bleiben unberührt):

  | Auslöser | Stelle | Bedingungen |
  |---|---|---|
  | `open` | `openTown` | Stadt |
  | `recruit` | `A.recruit` | `all:1` = nichts mehr zu kaufen |
  | `carry` | `A.allToHero` und das Verschieben einzelner Trupps im Stadtdialog | Garnison leer, Held trägt mindestens n |
  | `build` | `A.build` | bestimmtes Gebäude oder irgendeins; `newDay:1` = an einem anderen Tag als das vorige |
  | `hire` | `A.hire` | Zahl eigener Helden |
  | `flag` | Minen-Eroberung in `interact` | Art der Mine |
  | `won` | Kampfende | Art des Gegners |
  | `look` | Statuszeile für ein Monster (`case 'mon'`) | Art des Monsters |
  | `pick` | Aufnehmen in `interact` | welcher Held |
  | `swap` | Heldentausch | – |
  | `spent` | Bewegung | Bewegungspunkte unter Schwelle |

- **T3 Aufgabenkette.** Ein Ereignis darf das nächste Ziel setzen (gibt es: `done`, `goal`, `after`). Neu ist nur der Anleitungstext je Ziel (`how`) und der Zähler „2/4“.
- **T4 Aufgabenleiste** unter der Kopfzeile, befüllt über `setHTML` (Safari), Tipp zeigt die Anleitung erneut. Am kleinen iPhone (375×635) darf sie nichts verdecken.
- **T5 Leuchtmarke.** Für Knöpfe eine CSS-Klasse, die die Aufgabe per Selektor setzt; für Kartenfelder ein pulsierender Ring in `drawDynamic` (dort liegen schon Wegpunkte und Markierung – die statische Ebene bleibt unberührt, `mapSig` muss den Puls kennen).
- **T6 Sicherheitsnetz der Lektionen:** Missionsschalter `safe:1` – verlorener Kampf stellt den Stand vom Beginn der Aufgabe wieder her (ein kompakter Stand je Aufgabe, etwa 15 KB), Angriff auf „tödlich“ wird mit „Lieber nicht!“ abgelehnt.
- **T7 Lektion ohne Gegner.** `campCheckEnd` beendet ohne `elim` nichts von selbst; ob `genWorld` mit nur einer Partei zurechtkommt, ist zu prüfen. Rückfall: zweite Partei mit `idle`, deren Stadt außerhalb des Ausschnitts liegt.
- **T8 Erinnerungen im Gesellenstück** beim „Zug beenden“ (nicht gebaut, Gold übrig, Truppen in der Garnison), nur wenn die Mission sie einschaltet.
- **T9 Abschluss:** Spickzettel als `img/kampagne/spickzettel.webp` (aus `promo/spickzettel-gruenschnaebel.jpg`, über `tools/bild-einbau.py`), Knopf „Kapitel I starten“. Auf dem Plakat ist Juli als Frau gemalt, im Spiel ist Juli der bärtige Holzfäller (Entscheidung 6).
- **T10 Bilder:** je Lektion ein kleines Kartenbild für die Lektionsseite. Die acht Felder des Plakats lassen sich ausschneiden und als Merksatz-Bilder verwenden – dann braucht es keine neuen Bilder.

**Karten:** ein Ausschnitt um Wasserburg aus der großen Karte (Wasserburg liegt dort bei 15/19; Ausschnitt etwa 18×14 Felder), je Lektion eigene Saat und eigene Objekte (`clear`/`add`). Jede Lektion bekommt einen Fingerabdruck in `CAMP_FP`; Änderungen an `genWorld`, `terrChiemgau` oder `landmarksCG` verschieben dann auch die Lektionskarten.

**Tests:**

- je Lektion ein Durchlauf von der ersten Aufgabe bis zum Abschluss über die echten Aktionen (`A.recruit`, `A.allToHero`, `A.build` …);
- jede Aufgabe ist lösbar: das Geld reicht, die Truppen sind da, der Kampf ist mit der vorgesehenen Armee höchstens „schwach“ (gegen `strWord` geprüft, nicht geschätzt);
- im freien Spiel und online löst keiner der neuen Auslöser etwas aus;
- kleines iPhone, auch mit nachgeahmtem Safari: Aufgabenleiste und Anleitungen überlappen nichts (`__ovl()`); gegen einen absichtlich kaputten Stand gegenprüfen;
- Fortschritt des Tutorials und der Kampagne beeinflussen sich nicht.

### 4.1 Was sich nicht ändert

- Alle neuen Auslöser, die Aufgabenleiste, die Leuchtmarke und das Sicherheitsnetz wirken nur in Missionen von `CAMP.lehre`.
- Freies Spiel, Online-Partien und die Kampagne „Die Maibäume des Schicksals“ verhalten sich wie bisher: kein Hinweis, keine Rückfrage, keine Erinnerung (Entscheidung des Spielers vom 10.12.2026, Abschnitt 1).
- `genWorld`, `terrChiemgau` und `landmarksCG` werden nicht angefasst; die Fingerabdrücke der Kapitel bleiben gültig.

## 5. Etappen

| Etappe | Inhalt | Ergebnis zum Ausprobieren |
|---|---|---|
| 1 | T1–T4 (Menü, Auslöser, Aufgabenkette, Aufgabenleiste), Lektion 2 als Erste – sie trifft den häufigsten Fehler | eine spielbare Lektion in der Vorschau |
| 2 | T5–T7 (Leuchtmarke, Sicherheitsnetz, ohne Gegner), Lektionen 1 und 3 | Grundlagen und Kampf |
| 3 | Lektionen 4 und 5 | Bauen, Minen, zweiter Held |
| 4 | T8–T10, Gesellenstück, Abschluss mit Spickzettel | ganzes Tutorial |
| 5 | Texte mit dem Spieler durchgehen, am iPhone prüfen, Changelog, veröffentlichen | live |
| danach | Berichte der ersten Anfänger auswerten: an welcher Aufgabe wird abgebrochen, wie lange dauert jede Lektion | Nachbessern |

Nach jeder Etappe steht ein Stand auf dem Sitzungs-Zweig; nach `develop` geht er erst, wenn die Etappe fertig und getestet ist.

## 6. Entscheidungen des Spielers

Mit Empfehlung; offen, bis der Spieler entschieden hat.

1. **Umfang:** sechs kurze Lektionen wie oben (Empfehlung) – oder eine einzige Mission mit zwölf Aufgaben hintereinander (schneller gebaut, aber nicht einzeln wiederholbar, und wer mittendrin aufhört, fängt vorn an).
2. **Name:** „Grünschnabel-Schule“ (Empfehlung, passt zum Plakat) – oder „Erste Schritte“, „Lehrjahre“.
3. **Lehrer:** Julebär per Brief wie in Kapitel I (Empfehlung) – oder ein Erzähler ohne Figur.
4. **Platz im Menü:** eigener Knopf oben, bis das Tutorial geschafft ist (Empfehlung) – oder nur als „Kapitel 0“ auf der Kampagnenseite. Dazu: Soll Kapitel I beim allerersten Start einmal auf die Schule hinweisen, ja oder nein?
5. **Gegner im Gesellenstück:** ein namenloser, schwacher Räuberhauptmann (Empfehlung; Heinz bleibt Kapitel I vorbehalten) – oder gar kein Gegner, nur eine bewachte neutrale Stadt.
6. **Spickzettel am Ende:** das Plakat so zeigen, wie es ist, mit Juli als Frau (Empfehlung: ja, es ist ein Plakat und kein Spielbild) – oder die Felder mit dem bärtigen Juli neu malen lassen.
7. **Sturmadler-Lektion:** Soll Lektion 3 wirklich die 15 Sturmadler aus Kapitel I zeigen (Empfehlung: ja, als Wiedererkennung) – oder ein anderes Monster?
