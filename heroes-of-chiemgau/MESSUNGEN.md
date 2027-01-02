# Messungen, Analysen und Bilder mit Codex

Diese Datei beschreibt, wie wir am Spiel messen, wie wir Spielverläufe und Fehler auswerten und wie Codex (ChatGPT) Bilder für das Spiel erzeugt.
Alle Skripte laufen im Ordner `heroes-of-chiemgau/` und brauchen Playwright mit Chromium.

## 1. Messungen

### Grundprinzip

- Die Skripte öffnen das Spiel in einem Browser ohne Fenster (Playwright).
  - Sie lassen ganze Partien **Computer gegen Computer** spielen, mit `UI.sim = true`: ohne Zeichnen, Dialoge und Ton.
  - Spieler 0 spielt dabei mit derselben KI-Logik wie die Gegner.
- Gerechnet wird in 4 Browser-Tabs gleichzeitig.
  - Die Skripte warten auf das Rundenende (Promise von `endTurn()`), nicht auf ein Zeitlimit.
  - Eine Partie auf der großen Karte dauert etwa 1 s.
- **Höchstens 5 Minuten am Stück** messen. Längere Messungen laufen in Etappen, dazwischen auf Nachrichten des Spielers achten.
  - Vorher sagen, wie lange es dauert.
- Unter etwa 100 Partien je Stufe streuen die Ergebnisse stark.
  - Mit kleinen Läufen (12–24 Partien) Tendenzen suchen, dann groß bestätigen.
- **Gemessen wird immer über Haiku-Subagenten im Hintergrund**, nie im eigenen Vordergrund – egal wie klein die Messung ist. Je Subagent 100–150 Partien (in Läufen zu höchstens 100), mehrere parallel.
- **Reihenfolge:** zuerst den Lauf rechnen, auf den es ankommt (der neue Stand), erst danach die Vergleichsläufe (alter Stand, ohne Änderung) und dem Spieler jedes Ergebnis sofort als Zwischenstand nennen (Wunsch des Spielers, 12/2026). Dafür **je Lauf einen eigenen Subagenten** starten (ein Subagent meldet sich erst am Ende aller seiner Läufe), den entscheidenden zuerst. Der Rechner hat nur 4 Kerne: höchstens zwei Läufe gleichzeitig, sonst dauert jeder fünfmal so lange.
  - Grund: Claude bleibt für den Spieler jederzeit ansprechbar. Nur Kurzprüfungen unter etwa 10 Sekunden (z. B. ob ein Skript überhaupt startet) dürfen direkt laufen. Die Subagenten führen nur die Befehle aus und melden die `ERGEBNIS`-Zeilen; Claude zählt zusammen.
  - Die Maschine hat 4 Kerne: Parallele Subagenten teilen sie sich, schneller wird es dadurch insgesamt nicht.
- **Vorher/Nachher-Vergleich:** Den alten Stand als eigenen Arbeitsbaum ablegen (`git worktree add --detach <ordner> <commit>`) und dort messen, nicht dieselbe `index.html` während der Messung ändern (jede neue Messung lädt die Datei neu).
- **Schalter für Messungen:** `SET="<javascript>" node tests/schwierigkeit.js …` führt den Code vor den Partien im Spiel aus, z. B. `SET="AI_SAFE_D=['hard','brutal']"` (sicherer Haltepunkt nur auf schwer/brutal). Dafür veränderliche Werte im Spiel mit `let` statt `const` anlegen.

### Die Skripte

| Skript | Misst | Dauer |
|---|---|---|
| `node tests/schwierigkeit.js 200 300 200` | Siegquote je Stufe (leicht/normal/schwer), Fraktionen zufällig | ≈ 2,5 min |
| `node tests/schwierigkeit.js 0 0 0 chiemgau 100` | Stufe „brutal“ (fünfte Zahl) | ≈ 1 min |
| `JE=2 node tests/schwierigkeit.js 0 0 50 wasserburg 50` | Teams: du mit Computer-Partnern gegen gleich viele Computer (Wasserburg 2, `hh` bis 3 je Seite), Siege des Teams | Wasserburg ≈ 1 min, `hh` 3 gegen 3 ≈ 4 min je 75 |
| `MENSCH=6,0.7 FAC=kingdom node tests/schwierigkeit.js 0 0 100` | wie oben, aber Spieler 0 spielt **wie ein Mensch** (Menschen-Modell, siehe unten); zählt auch Spaziergänge (Sieg bis Tag 12) | ≈ 2–3 min je 100 (mit `TABS=2` mehrere Läufe parallel) |
| `node tests/fairness-hh.js 12 30` | große Karte Nord gegen Süd (1:1, 3:3), Stärke je Startort und Held an Tag 15/30 | 1–3 min |
| `node tests/fairness-wbg.js 400 200` | Wasserburg Altstadt gegen Süden | ≈ 1,5 min |
| `SAAT=1000 node tests/startgold.js hh 3 normal 0 50` | Startgold des Südens ausprobieren (`hh` 1–3, `wbg` 1–2 Spieler je Seite, alle Stufen, `heute` = Wert im Spiel), Computer mit Startmitteln ihrer Stufe; gleiche Saat = gleicher Anfang | 50–75 Partien: Wasserburg ≈ 0,5 min, große Karte 1,5–3 min |
| `node tests/fairness-ffa.js 12 16 80` | jeder gegen jeden: Siege je Startort | ≈ 1 min |
| `node tests/fairness-bgl.js 100 [zu dritt] [zu viert] [2 gegen 2]` | „Berchtesgadener Land“ im freien Spiel: Siege je Startort und Sitzplatz (Startorte wandern durch die Sitzplätze), Stärke, Städte und Minen an Tag 7/15/30; `karte` zeigt Städte und Minen, `auswerten <Ausgaben>` zählt Läufe zusammen, `OFFSET=` für weitere Etappen, `SET="BGL_GOLD[4].Hallein=-6000"` bzw. `SET="BGL_FFA[2]=['Bad Reichenhall','Hallein']"` für Vergleichsläufe, `VOLK="elves,alt"` gibt das Volk je Sitzplatz vor (auch Bergelfen) | ≈ 30–50 s je 100 |
| `node tests/fairness-bgl.js 2+1+1 100` (auch `2v1`, `1v2`, `3v1`, `1v3`) | dieselbe Karte mit ungleich großen Teams: Siege je Partei (= Startorte des Teams), je Sitzverteilung und danach, ob die Partei Platz 1 hat; Stärke, Städte, Minen je Startort an Tag 7/15/30. Die Teams wandern durch alle Sitzverteilungen, die Orte tauschen innerhalb der Teams und zwischen gleich großen Teams. Vergleichsläufe: `SET="BGL_TEAMS['2+1+1'].orte=[['Salzburg','Hallein'],['Zauberwald'],['Schöne Au']]"`, Gold: `SET="BGL_TEAMS['2+1'].gold={'Schöne Au':5000}"` | ≈ 35–45 s je 100 |
| `node tests/bgl-umfeld.js [Aufbauten]` · `node tests/bgl-umfeld.js verlauf <2\|3\|4\|t> <Partien>` | Ursachensuche dazu: Umfeld je Startort (Minen, Funde, Kreaturen, neutrale Städte, Gegner in Tagesmärschen über die Wegsuche des Spiels) bzw. Verlauf je Startort (Stärke, Städte, Minen, Gold je Tag, erste weitere Stadt, Kämpfe aus dem Kampfprotokoll) | ≈ 10 s · ≈ 30 s je 60 |
| `node tests/duell.js 25 "" stronghold-kingdom,kingdom-stronghold` | Fraktionen gegeneinander in ganzen Partien (Chiemgau, normal), Siege je Paarung. Vergleichsläufe: `SET="<JavaScript>"` (Stellschraube vor den Partien), `SAAT=1000` (gleiche Karte und Helden in jedem Lauf – Varianten paarweise vergleichbar), `TABS=2` | ≈ 75 s je 100 Partien bei zwei Läufen nebeneinander |
| `SAAT=1000 node tests/voelker-verlauf.js 16 covenant-kingdom,kingdom-covenant,…` | ganze Partien wie `duell.js` (gleiche Saat = gleiche Partie), dazu der Verlauf je Volk: Stärke, Städte, Minen, Einkommen an Tag 8/15/22/29, Kämpfe gegen Kreaturen und deren Verluste, erweckte Skelette, Gebäudetage (`AUS=<datei.json>`). Andere Spielweise je Volk `ST='{"covenant":{"jagd":[5,1500,0.4]}}'` (Liste in `tests/voelker-strategie.js`), `ST_NUR=0` nur für Platz 1; andere Werte `U_SET="U.ogrk.grow=3"`; `STUFE=brutal` beide Seiten als Computer dieser Stufe; `SEITE=` andere Fassung | ≈ 70 s je 96 Partien bei zwei Läufen nebeneinander |
| `SAAT=1000 node tests/voelker-berg.js 64 normal` | alle vier Völker in einer Partie auf „Hinterm Berg“ (normal oder brutal, bis Tag 100): Siege, Anteil an der Stärke aller je Woche, Skelette, Tag des Pass-Bosses; Partienzahl am besten 64 (Völker, Helden, Täler reihum), `U_SET=` wie oben; 64 Partien ≈ 2–3 min. `KARTE=s` (x, s, m, l …): stattdessen Zufallskarten, jede viermal mit gewechselten Plätzen (Partienzahl durch 4 teilbar, 96 Partien bis Tag 80 ≈ 1,5 min) |
| `node tests/voelker-kampf.js 100 [Phasen] [Paare]` | Kampfkraft der Völker je Gold, je Woche Nachwuchs und je angezeigter Stärke, ohne Karte, Aufbau, Zauber und Nekromantie (Phasen `start,früh,mittel,spät`; `ST`, `U_SET` wie oben) | ≈ 20–60 s |
| `node tests/kriegsgeschrei.js kampf 400 [Phasen] [Gegner]` · `node tests/kriegsgeschrei.js partien 100` | Kriegsgeschrei der Horde mit 0, 1, 2, 3 Runden oder im ganzen Kampf: reine Kampfduelle bei gleich guten Helden (Siege, Wert des Bonus in Truppen) bzw. Schaden je Einheit und Runde in ganzen Partien. Ändert das Spiel nicht | ≈ 3 min · ≈ 1 min |
| `node tests/kampagne-stefan.js 100 <2\|3\|5\|raben> [Runden]` | Kampagnenkapitel mit Stefan samt Zielen (Tatort und Gars, Amulett und Trostberg, Finale beider Kampagnen); jeder Kampf mit einer Horden-Seite wird zusätzlich mit 1 und 2 Runden Kriegsgeschrei nachgekämpft. `SAAT=`, `SET=` | ≈ 20–80 s |
| `node tests/kampagne-stefan-echt.js <ordner> <maibaum:1\|maibaum:2\|maibaum:4\|raben:7> 60 [Teil/Teile]` | dasselbe mit echten Aufstellungen: Ordner mit Spielständen aus den Berichten (`<id>.json`, `liste.json`), nie ins Repo legen | ≈ 30–120 s |
| `node tests/kampagne-finale.js <ordner> 100 <id,id,…>` | Finale der ersten Kampagne ab echten Anfangsständen, gespielt wie die echten Sieger; `SEITE=<index.html>` misst eine andere Fassung (Bilderordner daneben verlinken), `ZIT=0`, `KRIEG=1\|2`, schwächeres Modell `REF=0 WEG=2` | ≈ 60–120 s |
| `node tests/zitadelle-echt.js <ordner> 40 [Teil/Teile]` | was der Mauerbonus für den Helden in der Stadt ausmacht, mit echten Armeen aus dem Finale | ≈ 130 s |
| `node tests/helden.js 100 Juli [Volk]` | Stärke eines Helden: nur der Held variiert (Chiemgau, normal, gleiche Zufallssaat, Gegner ohne Eigenheiten); `boni` zeigt alle Eigenheiten, `auswerten <Ausgaben>` die Tabelle | ≈ 35 s je Held |
| `node tests/helge.js partien 50 freund,helge-heer hard` · `node tests/helge.js kampf 300` | Helge (geheimer Gast der Taverne) gegen einen der fünf Freunde als zweiter Held: dieselben Partien (Chiemgau, Menschen-Modell), nur der angeheuerte Held ist ein anderer; Fälle `freund`, `freund-heer`, `helge`, `helge-heer`, `helga-heer`, `freund-spaet`, `helge-spaet` (Erklärung im Kopf des Skripts), `SAAT=<n>` Startnummer, `auswerten <Ausgaben>` · Einzelkämpfe: wie viele Truppen seine Eigenheiten wert sind | ≈ 45 s je 100 Partien · ≈ 35 s |
| `node tests/fairness-hb.js 64 normal 100 dreh` | „Hinterm Berg“: Siege je Tal und je Sitzplatz, Boss- und Festungstag, Stärke an Tag 14/21/28; mit `MENSCH=6,0.7,3` davor spielen alle vier nach dem Menschen-Modell (`MENSCH_ALLE`, dritte Zahl = Übermacht gegen den Boss) | 64 Partien ≈ 1 min allein, ≈ 4 min bei sechs Läufen nebeneinander |
| `node tests/anschluss.js 24` | wie oft sich Kreaturen anschließen oder fliehen (nach Stärkeverhältnis und Woche) | ≈ 1–2 min |
| `node tools/kampf-groessen.js <ordner>` | Bild: Größen aller Einheiten einer Fraktion im Kampf neben anderen Fraktionen | wenige s |
| `node tools/canvas-speicher.js [karte]` | Speicher aller Zeichenflächen nach Herkunft (nachgeahmtes iPhone mini: Start, dann Zoomen und Scrollen); Safari-Grenze älterer iPhones etwa 224–384 MB, Stand 12/2026 in `IDEEN.md` (A) | ≈ 30 s |
| Test „tempo: …“ in `tests/run.js` | Bildrate beim Scrollen/Zoomen, auch mit 4-facher CPU-Drosselung (CDP `Emulation.setCPUThrottlingRate`) | Teil der Tests |

### Zielwerte

- **Leere Magiergilde in Wasserburg, erste Kampagne Kapitel IV (28.12.2026) – gemessen und WIEDER ZURÜCKGENOMMEN:** Wasserburg gehört dort der Computer-Heldin Juli; mit der
  Behebung bekäme die Gilde I 3 der 5 Zauber der Stufe 1. Weil das nur den Computergegner beträfe, will der Spieler die erste Kampagne so lassen (Commit zurückgenommen;
  `gildeNachholen` gilt weiter nicht für `maibaum`). Gemessen hatte ein Subagent mit einem dafür ergänzten `kampagne-iv-sim.js` (ebenfalls zurückgenommen). Mit `DEV=tests/kampagne-dev-iv-arne.json`, je 2×100 Partien: Ritual geschafft 4 → 1, Graf
  geschlagen 33 → 41, Abt gefallen 196 → 199, Abt gewinnt 1 → 1 – alles innerhalb der Streuung zweier gleicher Läufe (4/0 und 1/0). Mit dieser Entwicklung kann Juli alle fünf Zauber
  schon; mit einer Juli ohne Zauber (Zusatzmessung): Ritual 10 → 5, Abt gefallen 190 → 195, ebenfalls nicht belastbar. Einschränkung: der Abt gewinnt in dieser Simulation fast nie,
  sie taugt für kleine Unterschiede wenig. Ausgaben: Arbeitsordner der Sitzung `gilde1/`.
- **Zitadelle wirkt auch für den Helden in der Stadt (`sd.burg`, 12/2026, Wunsch des Spielers – Probestand auf dem Zweig `claude/zitadelle-held`, gemessen 27.12.2026, Ergebnis im Unterpunkt):** Bisher gab `sDef` die +3 Verteidigung der Zitadelle nur der Garnison ohne Helden (`sd.town`); ein Held, der in der Stadt angegriffen wird, kämpft als Heldenseite und hatte nichts davon. Jetzt merkt `combat` beim verteidigenden Helden die Stadt, auf deren Feld er steht, wenn sie ihm oder einem Verbündeten gehört (`d.burg`), und `sDef` rechnet die Zitadelle für `town` und `burg` gleich. Kein Bonus für den Angreifer (auch nicht aus der Stadt heraus), keiner im Freien oder ohne Zitadelle; gilt überall (freies Spiel, Online, Kampagnen), für Menschen und Computer. Die Seite bleibt eine Heldenseite (Protokoll, Beute, Flucht, Wiedergabe unverändert). **Schätzungen unverändert:** `foeStr`/`strVs` und die KI (`objValue`, `aiBundleGoal`, `aiHeimatZiel`) rechnen die Garnison jeder Stadt pauschal mal 1,15 – unabhängig davon, ob eine Zitadelle steht – und den Helden darin ohne Zuschlag; greift die KI den Helden selbst an (`consider` in `aiHeroTurn`, `aiBundleGoal`), zählt nur dessen Armee. Die Anzeige „Stärke“ und die Angriffsschwellen der KI unterschätzen einen Helden hinter Mauern also um die Wirkung von +3 Verteidigung (je nach Angriffswert etwa 8–15 % weniger Schaden). **Noch zu messen** (vorher → nachher): Schwierigkeit Chiemgau alle Stufen, „Haberer & Habsburger“ (Salzburg, Traunstein und Rosenheim starten mit Zitadelle), beide Kampagnen (`kampagne-sim.js`, `kampagne-iv-sim.js`, `kampagne2-sim.js` – dort stehen Gegner oft in befestigten Städten: `campFortify`, `B_ABT`, Salzburg in Kapitel V), Bergkarten (Festung Reit im Winkl). Erste Zählung (keine Messung der Siegquote, 40 Partien Computer gegen Computer auf dem Chiemgau, je 20 normal/schwer, mit der Änderung): von 136 Kämpfen Held gegen Held stand der Verteidiger 85-mal in der eigenen Stadt, 49-mal davon mit Zitadelle (in 27 von 40 Partien mindestens einmal, im Mittel um Tag 20); der Verteidiger gewann davon 2 – die KI greift nur mit deutlicher Übermacht an, der Bonus kostet den Angreifer dort vor allem mehr Truppen. Computer bauen die Zitadelle früh (`PRIO`, fünftes Gebäude); am Ende hatten 141 von 220 Städten in Spielerhand eine.
  - **Gemessen (27.12.2026, alter Stand `bb0c005` gegen `97e6f8d`, je Lauf 100 Partien, Haiku-Subagenten):** Chiemgau leicht 183/200 → 179/200, **normal 291/500 (58,2 %) → 323/500 (64,6 %)**,
    schwer 33/350 → 33/350 (je 9,4 %), brutal 4/200 → 1/200; „Haberer & Habsburger“ leicht 58 → 63, normal 38 → 46, schwer 11 → 10 (je 100). Fraktionsduelle (je 100 je Paarung) im Mittel 61 % → 60 %;
    Wasserburg 1:1 51:48 → 46:54, 2:2 59:41 → 62:38; Hinterm Berg Siege je Tal 33/20/22/25 → 31/23/22/23 %; große Karte 3:3 Bayern:Österreich 10:18 → 10:17. Kampagne 1 (`kampagne-sim.js` 0/1/2/4,
    `kampagne-iv-sim.js`): unverändert (Finale 99 → 98 von 100 – **Zählfehler, am 1.1.2027 gefunden:** das waren Niederlagen des Modells, `kampagne-sim.js` zählte den Untergang des Spielers als „Gegner ausgeschaltet“; inzwischen behoben). Kampagne 2 mit je 300 Partien: Kapitel I 206 → 205 Siege, III 4/87 → 6/84 (Sieg/Niederlage), IV (`STADT=1`, `dev4`) 11/8 → 4/1
    (mehr offene Partien: 281 → 295), Finale 0/16 → 0/15; die ersten 100er-Läufe hatten bei I (75 → 61) und VII (2 → 8 Niederlagen) Ausreißer gezeigt. **Fazit:** kein belegbarer Einfluss außer
    möglicherweise „normal“ auf dem Chiemgau (+6 Punkte für den Spieler, am Rand der Streuung, näher am Zielwert 5/8) und Kapitel IV der zweiten Kampagne (zäher, mehr Unentschieden).
- **Raubzug (`aiRaid`, `AI_RAID`, 12/2026, Wunsch des Spielers):** Ein Computer-Held, der vor einem Stärkeren in der eigenen Stadt ausharrt, nimmt eine unbewachte fremde Mine, die er hin und zurück im selben Zug schafft, und kehrt zurück (ab normal). Menschen-Modell (`MENSCH=6,0.7`), je 200 Partien Chiemgau, ohne → mit: normal 88,0 % → 91,0 %, schwer 41,0 % → 47,5 % – kein messbarer Vorteil für den Computer (Unterschiede im Rauschen, eher leichter); bleibt wegen des Spielgefühls an. Erweitert auf den Rückzug unterwegs (Rückweg genau gerechnet): normal 92,0 %, schwer 40,5 % (je 200) – unverändert im Rahmen. Kampagne Kapitel I: Heinz zieht in etwa jeder fünften Partie los, nimmt die Mine und ist wieder in Trostberg.
- **Umweg und Zielabsprache (`aiDetour`, `aiClaim`, `AI_UMWEG_D=['hard','brutal']`, `AI_UMWEG=0.2`, `AI_CLAIM_F=0.3`, 12/2026, Wunsch des Spielers):** Anlass: Partie des Spielers (Chiemgau, verbündeter Computer auf brutal), der Computer ließ Truhen, Rohstoffe und ein Artefakt direkt neben dem Weg liegen und schickte alle Helden zur selben Stadt (Trostberg, dann Prien). Jetzt nimmt ein Held auf dem Weg zu einem heute nicht erreichbaren Ziel mit, was höchstens 20 % seiner Bewegung als Umweg kostet (unbewacht, sicher); eine ferne Stadt oder ein Feindheld, auf die schon ein anderer eigener Held zuläuft, zählt für die übrigen nur 30 % (Haupt-Held ausgenommen). Nur gegen Menschen (`bot`). Am Spielstand des Spielers ab Tag 1 (7 Tage, je 4 Läufe): Orange sammelt 22 statt 12 Dinge ein. Messung je Seite, ohne → mit: KI gegen KI schwer 14,0 % → 9,7 % (je 300 Partien, 1,6 Standardfehler – Tendenz: Computer etwas stärker); Menschen-Modell schwer 43 % → 41 % (je 100), brutal 4 % → 5 % (je 100) – kein messbarer Unterschied. **Kampagne (je 100 Partien, `tests/kampagne-sim.js`/`kampagne-iv-sim.js`, ohne → mit):** Kapitel I: Juli erreicht 99 Holz 18 % → 5 %, verliert Wasserburg 87 % → 97 %, Heinz ausgeschaltet 18 % → 7 %; II und III unverändert; IV: Stärke Juli an Tag 14 91 000 → 108 000, Abt schlägt den Grafen 17 % → 6 %; V: Sieg 100 % → 98 % (Median Tag 11 → 12), Abt an Tag 14 35 000 → 41 000. **Entscheidung des Spielers (12/2026): Die bestehenden Kampagnen (Maibäume, Tutorial) sind ausgenommen** (`AI_UMWEG_OHNE` in `aiSmart`) – die Kapitel sind probegespielt; **neue Kampagnen bekommen die Regel** (nicht in `AI_UMWEG_OHNE` eintragen). Ein Test prüft beides.
- **Sicherer Haltepunkt (`aiSafeStop`, 12/2026, je 150 Partien, ohne → mit):** normal 64 % → 59 %, schwer 13,1 % → 14,7 % (ohne: 350 Partien), brutal 3,1 % → 0,7 % (ohne: 350 Partien). In der Simulation kaum Wirkung, gedacht gegen Menschen (Computer-Helden fielen dort meist, weil sie unterwegs in Reichweite stehen blieben).
- **Computer ohne Stadt greift an (`AI_HEIMATLOS`=7, 12/2026, alle Stufen, nicht in Kampagnen/Tutorial; Wunsch des Spielers):** Anlass: Partie auf „Teams hinterm Berg“ (schwer), ein Computer lebte nach dem Verlust der letzten Stadt noch 23 Tage weiter, seine Helden versteckten sich auf einer Alm. Ursache: Alle Ziele lagen in Reichweite stärkerer Feinde (`aiThreats` in `consider`) oder der Weg dorthin (`aiSafeStop`) – ohne Ziel bleibt ein Held stehen. Regel: `P.ohneStadt` zählt die Tageswechsel ohne Stadt; ab 7 greifen alle seine Helden die nächste leere Stadt an, sonst die am schwächsten verteidigte, ohne Rücksicht auf Stärke und Gefahr (`aiHeimatZiel`, `aiHeimatZug`); ist keine Stadt frei erreichbar, den nächsten feindlichen Helden, sonst die Wächter auf dem Weg. Ab `AI_HEIMAT_FEST`=14 Tagen bleibt jeder Held bei seinem Ziel, auch wenn dort inzwischen jemand steht (sonst kehrte er immer wieder um). Stehen sich dabei zwei eigene Helden im ein Feld breiten Pass gegenüber, übernimmt nach einem Tag ohne Bewegung der eine das Ziel des anderen (`h.heimWart`; vorher blieben beide stehen, konstruierter Fall aus dem Code-Review, keine Partien-Messung dazu). Die Schonfrist (`townGrace`) gilt weiter. Abschalten für Messungen: `SET="AI_HEIMATLOS=9999"`. **Schwierigkeit nachgemessen** (12/2026, `node tests/schwierigkeit.js 100 100 100`, Chiemgau): leicht 87, normal 62, schwer 9 von je 100 – wie zuvor (88–90 / 62–66 / 8–10 %); die Regel greift erst, wenn ein Computer schon keine Stadt mehr hat. „Teams hinterm Berg“ (`node tests/fairness-tb.js 96 normal 100 teams`): 71 von 96 Partien bis Tag 100 beendet (in den vier Läufen davor 58–66), Ø 79 Tage; je Tal 25/26/29/20 %, Stärke je Startort Tag 14: 94–105 %, Pass-Boss Ø Tag 29, Festung Ø Tag 40 – Fairness und Tempo unverändert. Nicht gemessen: schwer/brutal auf den Bergkarten, eine Partie mit Mensch nach der Regel.
- **Pass-Boss der Bergkarten ab 2,1-facher Stärke (`AI_BOSS_F`, 12/2026 2,0 → 2,1, Wunsch des Spielers; zuerst 2,2, dann nur ein kleiner Schritt, weil es auch für das veröffentlichte „Hinterm Berg“ gilt):** der Boss kämpft gemessen etwa 1,4-mal so stark wie seine Stärkezahl; bei genau doppelter Stärke gewann der Computer im Probekampf 78 % und verlor 73 % der Armee. Verluste sollen bleiben. Mit 2,1 auf „Hinterm Berg“ nachgemessen (zweimal 64 Partien): Boss fällt Ø Tag 31–33, verlorene Boss-Angriffe 0,02–0,09 je Partie; „Teams hinterm Berg“ mit 2,1 folgt nach dem Umbau der Ecken. Davor gemessen mit 2,2 (je 64 bzw. 96 Partien, vier bzw. acht Computer normal): Boss fällt auf „Hinterm Berg“ Ø Tag 30 → 32–33, auf „Teams hinterm Berg“ 26 → 30; verlorene Boss-Angriffe 0,06–0,14 → 0,00–0,06 je Partie (Zahlen in `KARTE-HINTERM-BERG.md` und `KARTE-TEAMS-HINTERM-BERG.md`); gegen einen Menschen nicht neu gemessen.
  - **Stand 12/2026 (Spieler):** normal fühlt sich gut an, schwer ist „schwer genug“ – dort nichts mehr verbessern. Erst ein paar Partien abwarten.
  - **Falls brutal noch stärker werden soll (offene Ideen, nur für brutal einschalten):**
    - **Rückzug kürzen:** Hintergrund: `aiHeroTurn` wählt je Held das beste Ziel (`consider`, nur Ziele außerhalb der Reichweite übermächtiger Feinde laut `aiThreats`/`aiReachMap`) und läuft dann so weit, wie die Bewegungspunkte reichen. `aiSafeStop` kürzt diesen Weg auf das letzte sichere Feld (Stufen in `AI_SAFE_D`). **Ausgenommen** sind bisher die Flucht (`key==='flucht'`) und der Rückzug eines bedrohten Helden in eine eigene Stadt (`key` = `'r'`+Stadt-Id). Der Rückzugsweg kann aber auf den Feind zuführen (Chiemgau: von Prien nach Traunstein führt der Weg um den See herum an Wasserburg vorbei; so fiel Heinz vom Stein in einer Partie auf schwer). Umsetzung: in `aiSafeStop` die Ausnahme `key[0]==='r'` für brutal streichen – ohne sicheres Feld liefert es `null`, dann greift die vorhandene Flucht (sicherstes erreichbares Feld, möglichst weit weg). Eigener Schalter je Stufe wie `AI_SAFE_D`. War einmal fertig gebaut, auf Wunsch des Spielers verworfen (schwer sollte nicht noch schwerer werden).
    - **Kampf-KI** (`aiStack`): Computer verliert bei gleicher Überlegenheit etwa doppelt so viel wie ein Mensch (Nahkämpfer laufen sofort los, Schützen ungeschützt, kein „Warten“). Größter Hebel, wirkt aber auf allen Stufen – also nur für brutal schalten.
    - **Menschen vorsichtiger einschätzen:** gegen Menschen erst ab etwa 1,3–1,5-facher Stärke angreifen, Patt-Angriff (`AI_PATT`) gegen Menschen aus.
    - **Garnison halten** (`aiGarGuard`) mit der Reichweite des Menschen über 2 Tage; **keine schwachen Helden** in diese Reichweite schicken, nach einem Fall lieber Garnison rekrutieren statt neu anheuern.
    - **Hinter den Linien:** Nebenhelden nehmen Minen und schwach besetzte Städte des Menschen, wenn dessen Hauptheld weit weg ist.
    - **Rückzug/Kapitulation im Kampf**, damit Held und Artefakte nicht beim Menschen landen.
    - Grundlage: Auswertung aller Spielverläufe 12/2026 (Menschen greifen Monster erst bei etwa 9-facher, Helden bei 4-facher Stärke an; Computer bei 3–5- bzw. 1,4–2-facher).

- **Siegquote** (Spieler gegen Computer, `tests/schwierigkeit.js`):

  | Stufe | Ziel |
  |---|---|
  | leicht | ≈ 7/8 |
  | normal | ≈ 5/8 |
  | schwer | ≈ 1/8 |
  | brutal | 1–3 % (mind. 400 Partien) |

- **Wasserburg schwer (Nr. 109, `WBG_AI.hard`):** Faktor 1,00 → 17 %, 1,12 → 15,3 % (300), 1,18 → 10,9 % (1.400; Horde 11,2 %, Grabesbund 10,8 %, Königreich 10,8 %), 1,25 → 9,4 % (1.800). Gewählt 1,15. Gemessen mit Haiku-Subagenten parallel, je 100 Partien, `FAC=<fraktion> TABS=1 node tests/schwierigkeit.js 0 0 100 wasserburg`.
- **Aufholhilfe schwer (`aiBehind`, 12/2026):** Ab Tag 5, wenn der stärkste Gegner mehr als 1,75-mal so stark ist (`AI_BEHIND_F`, `AI_BEHIND_DAY`; zuerst 2-fach gemessen, dann auf Wunsch des Spielers 1,75), darf der Computer auf schwer einen Helden mehr haben. Anlass: zwei Partien des Spielers gegen Grabesbund auf schwer – eine mit höchstens 1,5-fachem Vorsprung (Computer gewann, Regel greift nie), eine mit 2–3-fachem ab Tag 4 (Spaziergang bis Tag 10). Messung je 100 Partien, Königreich: schwer normal 22/200 (11 %, vorher 23/200); „starker Mensch“ (Armee und Gold der eigenen Seite ×2,5) ohne Regel 51 %, mit Regel 46 %, Siege bis Tag 14 aber gleich (21 gegen 21). Die Regel greift in der Simulation (38 von 100 mit zweitem Held an Tag 8), verhindert schnelle Siege aber kaum. Mit 1,75: schwer normal 22/200 (11 %); starker Mensch 47 %, Siege bis Tag 12: 12 (ohne Regel 18), bis Tag 14: 18 (ohne 21) – Tendenz in die richtige Richtung, bei 100 Partien aber noch im Rauschen.
- **Zuflucht besetzt (brutal, `aiShelterSwap`, `AI_SHELTER`, 12/2026):** Anlass: Partie des Spielers (Königreich gegen Horde brutal), ein Computer-Held konnte nicht in die eigene Stadt fliehen, weil dort schon ein eigener Held stand. Jetzt bleibt der Stärkere (oder der, der nicht mehr laufen kann) mit der ganzen Garnison in der Stadt, der andere lässt seine Truppen dort und flieht. Menschen-Modell, brutal, je 200 Partien: ohne 5,0 % Siege des Menschen, mit 2,5 % (Tendenz, 1,3 Standardfehler; die Lage ist selten).
- **Bündeln für neutrale Städte vorsichtiger (brutal, `AI_BUNDLE_NT=[1,1.2]`, 12/2026):** Wunsch des Spielers: nicht alle neutralen Städte sofort holen und danach nicht ausgedünnt dastehen. Gebündelt wird nicht am selben Tag wie die letzte eingenommene neutrale Stadt (`players[p].ntDay`; zuerst 3 Tage, auf Wunsch des Spielers auf 1 Tag verkürzt) und erst mit 1,2-facher Stärke der Garnison (vorher 1,0, kein Abstand). Allein angreifen bleibt wie bisher. Mit beidem (Zuflucht + vorsichtiger): 4,7 % (14 von 300 Partien); mit 1 Tag Abstand: 6,0 % (12 von 200 Partien, ebenfalls im Rauschen) – im Rahmen des Rauschens, etwas leichter als nur Zuflucht, wie erwartet.
  - **Bestätigung (je 300 Partien, starker Mensch, 1,75, nur Menschen zählen):** mit Regel gewinnt der Mensch **52 %** (bis Tag 12: 43, bis Tag 14: 56), ohne Regel **41 %** (37 / 47). Die Regel schadet dem Computer also. Zweiter Held vor Tag 10 in 156/300 Partien, aber er nimmt nur in 14 davon vor Tag 12 eine neutrale Stadt; neutrale Städte nimmt fast immer der Haupt-Held (141 von 182 Eroberungen vor Tag 12, ohne Regel 152 von 185). Ein zweiter Held holt die Stadt also nicht von selbst, er teilt nur Gold und Truppen. Weitere Versuche (je 300 Partien starker Mensch, Vergleich ohne Regel 41 %, bis Tag 12: 37):
    - Haupt-Held holt bei Rückstand und nur einer Stadt die ganze Garnison und nimmt die nächste schlagbare neutrale Stadt (Angriff ab 1,5-facher Wache wie sonst): **41 %** (bis Tag 12: 38) – wirkungslos. Greift selten: Der Computer nimmt in der Simulation meist schon an Tag 4–6 von selbst eine neutrale Stadt; in der Partie des Spielers hätte die Kraft (≈ 6 900 mit Garnison gegen Ruhpolding 4 022 × 1,5) kaum gereicht.
    - Dasselbe, aber mutiger (Angriff ab 1,15-facher Wache, wie brutal): **47 %** (bis Tag 12: 54) – schadet. Greift in 173/300 Partien (im Schnitt ab Tag 8), nimmt danach in 57 von 132 Fällen eine neutrale Stadt, verliert dabei aber Truppen bzw. lässt die Heimatstadt leer.
    - **Menschen-Modell für die Simulation (12/2026):** Echte Spielverläufe (28 Partien 1:1) zeigen: Menschen greifen Monster/Städte bis Tag 12 im Median bei 5,8-facher Übermacht an (Computer 3,0) und verlieren je Kampf im Mittel 5 % (Computer 21 %, auch bei gleicher Übermacht etwa die Hälfte). Ihr Vorsprung wächst (Median Mensch:KI Tag 5/8/10: 1,1/1,5/1,5), in der alten Simulation schrumpft er (0,8/0,6/0,5). Echte Partien auf schwer: der Mensch gewann 4 von 7 – weit über dem gemessenen 1/8. Modell (nur Mess-Skript, Spieler 0): Monster erst ab 6-facher Übermacht, 70 % der Verluste nach gewonnenem Kampf zurück, ab Tag 2 bis zu 2 Helden, ohne den Gold-Zuschlag für „schwer“. Ergibt Tag 5/8 Median 1,4/1,6 (über 1,75: 28 %/42 %), Mensch gewinnt 42 % – nah an echten Partien. Die Aufholregel greift dort in rund einem Drittel der Partien.
    - **Bestätigung (weitere je 300 Partien):** ohne 42,7 % / Spaziergänge 8,3 %, Garnison + Stadt 48,0 % / 8,0 % – kein Unterschied. Zusammen (je 600): ohne 43,7 % / 10,2 %, Garnison + Stadt 45,5 % / 7,8 % (1,4 Standardfehler). Alte Simulation schwer mit Garnison + Stadt: 20/200 (10 %). **Gewählt: Garnison + Stadt** (schadet nicht, Tendenz zu weniger Spaziergängen; Wunsch des Spielers).
    - **Vergleich mit Menschen-Modell (je 300 Partien, Königreich gegen schwer):** ohne Regel: Mensch gewinnt 44,7 %, Spaziergang (Sieg bis Tag 12) 12,0 %; zweiter Held 47,3 % / 10,7 %; Garnison + Stadt 43,0 % / **7,7 %**; mutig 46,7 % / 8,3 %; Truppen-Bonus (+50 % neue Truppen zum Wochenbeginn) 48,0 % / **7,0 %**. Unterschied der Spaziergänge (12 % gegen 7–8 %) etwa 2 Standardfehler.
    - **Fazit der alten Simulation (überholt):** Verhaltensregeln für einen weit zurückliegenden Computer helfen nicht – entweder greifen sie nicht oder sie schwächen ihn. Normal-schwer blieb dabei jeweils bei 11–14 %.
    Mess-Skript mit Eroberungen je Held: Erweiterung von `schwierigkeit.js` um `BOOST` (Armee/Gold der eigenen Seite) und Eroberungsliste (nächster Computer-Held zur Stadt).
- **Messung Nr. 108 (alle drei Fraktionen, Schonfrist brutal 7 Tage):** Chiemgau normal 191/300 (64 %), schwer 35/300 (12 %), brutal 8/400 (2,0 %); Wasserburg schwer 78/450 (17 %), brutal 12/600 (2,0 %). Bis Nr. 107 hat `schwierigkeit.js` die Horde nie gespielt (Fraktionsliste nicht gefunden) – ältere Werte gelten nur für Königreich und Grabesbund. Das Skript zeigt jetzt die Siege je Fraktion (`DEINE FRAKTION`, `NACH FRAKTION`).
- **Letzte Messung brutal (Nr. 104/105, Bündeln und fünfter Held nur bei Nutzen):** Chiemgau 14/700 (2,0 %), Haberer & Habsburger 4/60.
- **Messung Nr. 102 (Chiemgau):** normal 119/200, schwer 42/300 (14 %), brutal 3/120. Getestet: dritter Held auf „schwer“ schon ab 10 000 Gold → nur 4 % Siege (zu stark), ab 20 000 Gold → 14 %.

- **Fairness:**
  - Nord gegen Süd etwa 50:50.
  - An Tag 15 hat jeder Startort etwa 100 % des Teamdurchschnitts.
  - Ungleiche Teams (z. B. 4:2) dürfen unfair sein.
- **Anschluss von Kreaturen** (`tests/anschluss.js`, Stand Nr. 94):
  - etwa 6 % der Begegnungen enden mit Anschluss, etwa 19 % mit Flucht.
  - Vorher waren es 19 % bzw. 31 %. Der Spieler fand das zu häufig.
- **Nach jeder Balance-Änderung** die Schwierigkeit messen (mindestens 200/300/200 Partien).
  - Bei Abweichungen über das KI-Einkommen nachsteuern: `AIF(p)`, `WBG_AI`, `BRUTAL_GOLD`.

**Computer losen weitere Helden aus (18.12.2026, Entscheidung des Spielers):** Bis dahin heuerten alle Computer aus derselben
Namensliste in fester Reihenfolge an; wer als Zweiter anheuerte, bekam fast immer Märchenkönig Ludwig (+350 Gold pro Tag) und
war damit rund 40 % stärker als die anderen (gefunden bei „Teams hinterm Berg“, `KARTE-TEAMS-HINTERM-BERG.md`). Jetzt wird
unter den freien Namen gelost (nicht in Kampagnen, Ludwigs Gold bleibt). Kontrolle `node tests/schwierigkeit.js` auf dem
Chiemgau, vorher → nachher, Siege des Spielers: leicht 179 → 177 von 200, normal 124 → 133 von 200, schwer 31 → 24 von 300
(10 % → 8 %) – alles im Zufallsbereich. Ältere Messungen je Sitzplatz (alle Karten mit drei oder mehr Computern) enthalten
die feste Reihenfolge und sind dort nicht mehr vergleichbar.

### Lazarett 10 % statt 30 %, Feldscher +20/35/50 % (1./2.1.2027, Wunsch des Spielers)

**Anlass:** Partie des Spielers (Chiemgau, drei Computer „brutal“), Tag 12: Helge (17 721) greift den Abt von Seeon (18 676) an und verliert. Dem Abt bleiben rechnerisch 6 Skelette (Stärke 386), das Lazarett
bringt ihm 35 Gefallene zurück – danach 5 733. Regel jetzt: `LAZ=[10,30,45,60]` (Prozent ohne Feldscher, dann je Stufe; vorher 30/40/50/60), gerechnet je Trupp und abgerundet, also ohne Feldscher erst ab
10 Gefallenen. Verworfen vom Spieler: Rückkehr nur bis zur Stärke der Überlebenden, nur für Trupps, von denen noch jemand steht.

**Echte Partien** (gut 100 freie Partien aus den Berichten, Verlust je gewonnenem Kampf mit Held, gewichtet): Spieler selbst 1,9 %, andere Menschen 3,2 %, Computer 11,8 % der Armee – das Lazarett nützt also vor
allem den Computern. Siege mit mehr als 77 % Verlust: Computer 32 von 3 660, Menschen 4 von 2 061.

**Freie Partien** (Chiemgau 1 gegen 1, `tests/schwierigkeit.js`, alt und neu über `SET="LAZ.splice(0,4,…)"` in derselben Datei; Siege von Spieler 0, letzte Spalte Prozentpunkte ± Standardfehler; noch mit einer
Runde Kriegsgeschrei):

| Stufe | alt | neu | Unterschied |
|---|---|---|---|
| leicht | 86/100 (86,0 %) | 88/100 (88,0 %) | +2,0 ± 4,8 |
| normal | 178/300 (59,3 %) | 190/300 (63,3 %) | +4,0 ± 4,0 |
| schwer | 32/300 (10,7 %) | 32/300 (10,7 %) | +0,0 ± 2,5 |
| brutal | 4/300 (1,3 %) | 0/300 (0,0 %) | −1,3 ± 0,7 |
| normal, Menschen-Modell | 89/100 (89,0 %) | 92/100 (92,0 %) | +3,0 ± 4,1 |
| schwer, Menschen-Modell | 66/200 (33,0 %) | 75/200 (37,5 %) | +4,5 ± 4,8 |
| brutal, Menschen-Modell | 12/200 (6,0 %) | 12/200 (6,0 %) | +0,0 ± 2,4 |

**Kampagnen** (je Stand 100 Partien, Menschen-Modell):
- Maibäume I: Gegner an Tag 14 etwa 11 % schwächer, Stadt 87 → 80-mal verloren. II (`kampagne-stefan.js`, 300 je Stand): 69 → 80 Siege, im Rauschen (erster Lauf 22 → 31, danach 25 → 24 und 22 → 25).
  III: 100 → 100 von 100. IV: Abt gewinnt 1 → 0, unverändert. V: Modell verliert immer, Stärke gleich (Spieler an Tag 7: 46 800 → 47 400) – mit dem besseren Modell nachgemessen: nicht schwerer (Abschnitt „Finale … neu gemessen“).
- Raben I: 63 → 66 Siege. II, III, IV, VI: kein Unterschied (das Modell gewinnt oder verliert dort fast immer). VII: Gegner etwa 8 % schwächer, Spieler gleich.
- **Raben V „Des Kaisers Zorn“ wird schwerer:** Das Modell verliert dort immer, aber die Stadt fällt schon vor Tag 20 in 27 → **97 von 300** Partien (drei Läufe: 6 → 23, 13 → 41, 8 → 33) – zwischen den Wellen
  kommen weniger Gefallene zurück. Nichts nachgestellt: Der Spieler hat
  das Kapitel am 2.1.2027 mit dem neuen Lazarett gespielt und gewonnen – es bleibt so. Das Lazarett ist seit 2.1.2027 veröffentlicht (einzeln, ohne den übrigen Stand von `develop`).

### Kriegsgeschrei der Horde länger als eine Runde? (1.1.2027, gemessen am Stand `7e235d9`; danach auf **zwei Runden** umgestellt)

**Entscheidung des Spielers (1.1.2027): zwei Runden** („Oger sind gefühlt eh so stark“). Die Zahl der Runden steht in `FAC.stronghold.warcry`. In diesem Abschnitt heißt „heute“ noch: eine Runde.

Anlass: Anmerkung des Spielers, mit nur einer Runde bringe der Bonus „für fast keine Einheit was“. Computer gegen Computer, Läufe zu höchstens 100 Partien.

- **Regel heute** (`sAtt`, `sideFac`; im Spiel nachgeprüft): +2 Angriff in Kampfrunde 1, für **alle** Trupps der Seite, wenn das **Volk des Helden** die Horde ist – auch für
  Trupps anderer Völker, als Angreifer, Verteidiger und beim Zurückschlagen. Horde-Einheiten bei einem Helden eines anderen Volks und wilde Horde-Kreaturen bekommen nichts.
  Ohne Helden zählt das Volk der Stadt (Garnison). Das Volk eines Helden ist das der Stadt, in der er angeheuert wird (`hireHero`).
- **Wer hat etwas davon?** (`kriegsgeschrei.js partien 100`, 2682 Kämpfe von Hordenhelden; Mehrschaden über den ganzen Kampf durch +2 Angriff)

  | Einheit | Schaden in Runde 1 | heute | 2 Runden | 3 Runden | ganzer Kampf |
  |---|---|---|---|---|---|
  | Zyklop | 45 % | +3,1 % | +5,2 % | +6,1 % | +7,0 % |
  | Ork-Axtwerfer | 38 % | +3,0 % | +5,3 % | +6,6 % | +7,8 % |
  | Donnervogel | 37 % | +2,8 % | +6,3 % | +7,3 % | +7,6 % |
  | Wolfsreiter | 29 % | +2,2 % | +5,8 % | +7,2 % | +7,7 % |
  | Goblin | 16 % | +1,2 % | +5,1 % | +6,8 % | +7,5 % |
  | Behemoth | 11 % | +0,7 % | +4,1 % | +5,5 % | +6,6 % |
  | Ogerkrieger | 9 % | +0,7 % | +3,6 % | +5,7 % | +7,4 % |
  | ganze Armee | 26 % | +1,9 % | +5,0 % | +6,5 % | +7,5 % |

  Der meiste Schaden fällt in Runde 2 (41 %). Kämpfe dauern im Mittel 3,2 Runden (Kreaturen 3,1, Städte 2,8, Helden 4,3); 68 % sind nach drei Runden vorbei.
- **Reine Kampfduelle** (`kriegsgeschrei.js kampf 400 früh,mittel,spät kingdom,covenant,elves`; gleich gute Helden, keine Zauber, Kräfte so, dass es heute 50:50 steht):

  | | kein Bonus | heute | 2 Runden | 3 Runden | ganzer Kampf |
  |---|---|---|---|---|---|
  | Siege der Horde, Mittel | 44 % | 50 % | 57 % | 61 % | 67 % |
  | früh / mittel / spät | 46 / 44 / 42 | 50 | 56 / 60 / 56 | 62 / 64 / 58 | 69 / 70 / 61 |
  | so viel wert wie mehr Truppen | – | 0,9 % | 2,1 % | 2,7 % | 3,7 % |
- **Ganze Partien** (`duell.js`, Horde gegen Königreich und Grabesbund in beide Richtungen, je Variante 400 Partien mit denselben Saaten 1000/2000/3000/4000; offene Partien zählen halb):

  | | heute | 2 Runden | 3 Runden | ganzer Kampf |
  |---|---|---|---|---|
  | Siege der Horde (±4,7) | 53,3 % | 49,8 % | 53,6 % | 54,4 % |
  | gegen Königreich / Grabesbund | 54 / 53 | 52 / 48 | 55 / 53 | 53 / 56 |
  | gegen heute, gleiche Partien (±5,6) | – | −3,5 | +0,4 | +1,1 |

  Umgeschaltet (am alten Stand; seit der Umstellung genügt `SET="FAC.stronghold.warcry=1"`) mit `SET="window.__o=sAtt;window.__N=3;sAtt=s=>{const w=(FAC[sideFac(s.side)]||{}).warcry;return __o(s)+(w&&C.round>1&&C.round<=__N?2:0)}"`.
  Zum Vergleich Königreich gegen Grabesbund (100 Partien): 54 % für das Königreich.
- **Fazit:** Das Kräfteverhältnis verschiebt sich in ganzen Partien bei keiner Variante messbar; eine Verschiebung bis etwa 6 Punkte ist mit 400 Partien nicht auszuschließen. In knappen
  Kämpfen ist der Bonus dagegen spürbar. Nicht gemessen: Schwierigkeit, Menschen-Modell. Kampagnen: nächster Abschnitt.

### Völker gegeneinander: alle vier vollständig (2.1.2027, nur gemessen; Stand `ac1b1ba`)

Chiemgau, 1 gegen 1, normal, `duell.js`, mit neuem Lazarett und zwei Runden Kriegsgeschrei (beides seit 2.1.2027 live). 2 400 Partien, jede Paarung 400: 200 je Richtung (ein Volk mit
Spieler-Logik, das andere als Computer), Saaten 1000/2000/3000/4000 zu je 50, gleiche Karten und Helden in allen Paarungen. Offene Partien (Tag 60; 197) zählen halb, ± = 95 %.

| Sieganteil | gegen Bergelfen | gegen Königreich | gegen Grabesbund | gegen Horde | **gegen alle drei** | mit Spieler-Logik | als Computer |
|---|---|---|---|---|---|---|---|
| Horde | 55 % | 54 % | 57 % | – | **55,0 % ±2,4** | 69 % | 42 % |
| Bergelfen | – | 51 % | 57 % | 45 % | **51,2 % ±2,5** | 66 % | 37 % |
| Königreich | 49 % | – | 54 % | 47 % | **49,5 % ±2,7** | 65 % | 34 % |
| Grabesbund | 43 % | 47 % | – | 43 % | **44,2 % ±2,5** | 57 % | 32 % |

(Einzelne Paarung je ±4–5.)

- **Fazit:** Die Horde ist leicht am stärksten, der Grabesbund leicht am schwächsten, beides ist größer als der Zufall. Bergelfen und Königreich liegen in der Mitte; die Bergelfen sind also nicht zu
  stark (am 28.12. schien es +7 Unterschied in den Siegen, je Paarung ±14). Der Grabesbund bleibt mit Spieler-Logik und als Computer zurück, es liegt also nicht nur am Computer.
- Deutlicher ist die Schwäche des Grabesbunds auf „Berchtesgadener Land“ (zu viert 13 % statt 25, siehe unten) und im Menschen-Modell gegen „schwer“ (24 % gegen 43 und 46 %, je nur 100 Partien).
- **Woran der Vorsprung der Horde liegt:** an den günstigen Truppen, siehe nächster Abschnitt. Dieselben 400 Partien der Horde vom 1.1. mit altem Lazarett: eine Runde Kriegsgeschrei 53,3 %, zwei Runden 49,8 %, jetzt 54,5 % – das neue
  Lazarett brächte ihr danach +4,8 ±5,8, also nicht belegt. Das Kriegsgeschrei ist als Ursache nicht erkennbar (eine → zwei Runden −3,5 ±5,6). Eine Runde mit neuem Lazarett ist nicht gemessen.
- **Grenzen:** nur normal, nur Chiemgau, nur 1 gegen 1, beide Seiten gesteuert vom Computer; die Bergelfen spielen hier mit den fünf Freunden als Starthelden, nicht mit Elfen-Heldinnen, wenn sie die Spieler-Logik haben.
- Die Meldung „Non-origin-clean ImageBitmap cannot be transferred“ in den Läufen kommt nur vom Öffnen als lokale Datei (Kachel-Werkstatt) und berührt die Partien nicht.

### Ausgleich der Völker: Ursachen und Vorschläge (2.1.2027, nur gemessen, am Spiel nichts geändert; Stand `ac1b1ba`)

Skripte `tests/voelker-verlauf.js`, `tests/voelker-kampf.js`, `tests/voelker-strategie.js`; Chiemgau, 1 gegen 1, normal, Saaten 1000–4000 wie oben. Jede Variante wird mit **denselben Partien** von heute
verglichen (gleiche Saat = gleiche Karte und Helden). Offene Partien zählen halb, ± = 95 %.

**Woran es liegt**
- **Kampfkraft je Gold** (reine Kämpfe, gleich gute Helden, ohne Nekromantie; 100 = Schnitt; Start/früh/mittel/spät): Horde 129/116/111/122, Königreich 104/104/106/110, Bergelfen 93/96/90/92,
  Grabesbund 80/87/94/81. Der Vorsprung der Horde kommt von günstigen Truppen (Oger, Donnervogel, Goblins), **nicht vom Kriegsgeschrei**: 24,9 % ohne, 25,9 % mit einer, 27,5 % mit zwei Runden.
- **Grabesbund im Verlauf** (192 Werte): schwächstes Startheer, an Tag 8 Stärke 5 389 (Königreich 6 352, Horde 6 669, Bergelfen 7 214), 1,8 statt 2,1–2,2 Städte; den Rückstand holt er nicht auf.
  Gegen Kreaturen verliert er je besiegter Stärke am meisten (0,38 gegen 0,28–0,34). Nekromantie bringt rund 7 200 Stärke (~150 Skelette) je Partie.

**Liegt es an der Spielweise des Computers?** Kaum:
- Andere Kampfweisen: Grabesbund höchstens +0,5 %. Abwarten vor dem Vorrücken hilft früh der Horde (+6–9 %) und den Bergelfen (+10 %).
- Kapitol vor Magiergilde und Stufe 5 hilft allen etwa gleich (im Schnitt rund +6 ±4,5). Spielen alle vier mit besserem Aufbau und Abwarten, bleibt die Reihenfolge: Horde 62, Königreich 51, Bergelfen 46,
  Grabesbund 41 % (384 Partien, ±7).
- **Skelettjagd** (Hinweis des Spielers: „möglichst alle schwachen Kreaturen angreifen“). Der Computer kennt das nicht: `objValue` bewertet Kreaturen für alle Völker gleich (ab 1,6-facher Übermacht 400 + 0,4 × Stärke,
  eine Truhe 1 200). Je 384 Partien:

  | Grabesbund | Kämpfe gegen Kreaturen | Skelette (Stärke) | Minen Tag 15 | Siege | dieselben Partien heute |
  |---|---|---|---|---|---|
  | wie heute | 14,5 | 7 200 | 4,0 | – | – |
  | nur ab 5-facher Übermacht, knapp vor Truhen (`jagd:[5,1500,0.4]`) | 21 | 8 300 | 4,4 | 48,2 % | 42,7 % (+5,5 ±5,6) |
  | ab 3-facher Übermacht, so viel wert wie Minen (`jagd:3`) | 35 | 11 200 | 3,1 | 32,8 % | 42,7 % (−9,9 ±6,1) |

  Der Hinweis stimmt also, aber nur für wirklich schwache Trupps; der Gewinn kommt fast ganz aus den Partien gegen das Königreich (+14). Dem Königreich selbst bringt dieselbe Jagd nichts (−0,5 ±10,7, 96 Partien).

**Stellschrauben einzeln** (Siege gegen alle drei anderen):

| Änderung | Partien | heute | damit | Unterschied |
|---|---|---|---|---|
| Grabesbund: Nekromantie 16 statt 12 % | 384 | 42,7 % | **51,7 %** | +9,0 ±5,9 (gegen alle drei ähnlich) |
| Grabesbund: Nekromantie 20 % | 384 | 42,7 % | 57,8 % | +15,1 ±5,6, zu viel |
| Grabesbund: Skelett, Skelettwächter, Ghul, Schemen zäher | 384 | 42,7 % | 54,7 % | +12,0 ±5,8, gegen das Königreich 60 % |
| Grabesbund: frühe Truppen billiger | 192 | 42,4 % | 45,3 % | +2,9 ±7,6 |
| Grabesbund: 16 % **und** vorsichtige Jagd | 96 | 42,7 % | 54,2 % | +11,5 ±12,6 (16 % allein in diesen Partien 53,6 %) |
| Horde: 3 statt 4 Oger je Woche (Idee des Spielers) | 192 | 54,7 % | **48,7 %** | −6,0 ±7,7 |
| Horde: Oger 360/500 statt 320/450 Gold | 288 | 55,6 % | 49,3 % | −6,2 ±6,0 |
| Horde: 2 Oger weniger nur beim Bau der Behausung | 192 | 54,7 % | 53,4 % | −1,3 ±8,1 |

**Paket: Nekromantie 16 % und 3 Oger je Woche** (alle Paarungen, 768 Partien, je Volk 384):

| Volk | heute, dieselben Partien | Paket | alle Läufe zusammen* |
|---|---|---|---|
| Königreich | 51,7 % | 54,3 % ±4,7 | 52–53 % |
| Grabesbund | 42,7 % | 51,3 % ±4,8 | 51 % |
| Horde | 54,6 % | 48,3 % ±4,8 | 48 % |
| Bergelfen | 51,0 % | 46,1 % ±4,8 | 48 % |

\* Dazu die Einzelläufe derselben Regel (Königreich und Bergelfen gegen den Grabesbund mit 16 %, gegen die Horde mit 3 Ogern) und für Königreich gegen Bergelfen die 400 Partien von oben: Diese Paarung berührt das Paket
nicht, fiel in den 128 Partien aber zufällig 57:43 aus. Abstand zwischen stärkstem und schwächstem Volk damit rund 4–5 statt 11 Punkte.

**Auf „brutal“ und mit den Werten des Spielers** (15 % Nekromantie; 3 statt 4 Oger je Woche, mit Zitadelle 5 statt 6). „Brutal“ heißt hier: beide Seiten sind Computer dieser Stufe mit Startgold, Zusatztruppen
und Einkommen (`STUFE=brutal`), 480 Partien je Fassung, dieselben Karten:

| Volk | normal heute | normal, neue Werte (384) | brutal heute | brutal, neue Werte | brutal heute ohne die Partien mit Bergelfen |
|---|---|---|---|---|---|
| Königreich | 50 % | 48 % ±7 | 51 % ±6 | 51 % ±6 | 56 % ±8 |
| Grabesbund | 41 % | 52 % ±7 | 40 % ±6 | 41 % ±6 | 51 % ±8 |
| Horde | 56 % | 54 % ±7 | 48 % ±6 | 45 % ±6 | 43 % ±8 |
| Bergelfen | 53 % | 46 % ±7 | 61 % ±6 | 63 % ±6 | – |

- Gepaart: Grabesbund normal +10,7 ±9,0, brutal +0,8 ±7,3; Horde normal −1,6 ±7,8, brutal −2,1 ±7,7.
- **Die Horde ist auf „brutal“ nicht zu stark**, unter den drei veröffentlichten Völkern eher das schwächste. Partien dauern dort 20 statt 33 Tage; Gold ist reichlich da, der günstige Preis ihrer Truppen zählt weniger.
- **Schwach ist der Grabesbund auf „brutal“ nur gegen die Bergelfen** (19:81, mit neuen Werten 25:75), gegen Königreich und Horde steht er bei 49 und 54 %. Die Bergelfen sind dort das stärkste Volk; woran das liegt, ist offen.
- Nicht die Ursache: die Zusatztruppen auf „brutal“ (für alle 30/14/3 Stück der Stufen 1/2/4, Stärke Grabesbund 3 390, Horde 3 810, Königreich 3 930, Bergelfen 4 470). Mit gleich starken Zusatztruppen (384 Partien)
  bleiben die Bergelfen bei 60 %, der Grabesbund bei 38 %.
- 3/5 Oger wirken auf „normal“ kaum, weil die Computer die Zitadelle früh bauen (5 statt 6 sind nur ein Sechstel weniger).

**Nur die Nekromantie, Oger unverändert** (normal; Partien mit Grabesbund aus dem Lauf mit 16 %, die anderen Paarungen aus den 2 400 von oben, die berührt die Regel nicht):
Königreich 48,6 ±3,5, Grabesbund 51,7 ±4,7, Horde 51,9 ±3,5, Bergelfen 47,7 ±3,5 %. Der stärkere Grabesbund holt die Horde schon allein zurück.

**Wird der Grabesbund später stark?** (Frage des Spielers, 2.1.2027) Chiemgau, die 2 400 Partien auf „normal“ mit heutigen Regeln, Siege je nach Länge der Partie:

| Ende an Tag | Grabesbund | Horde | Königreich | Bergelfen |
|---|---|---|---|---|
| bis 17 | 23 % | 72 % | 55 % | 53 % |
| 18–24 | 36 % | 57 % | 54 % | 54 % |
| 25–35 | 47 % | 52 % | 50 % | 51 % |
| 36–59 | 52 % | 54 % | 45 % | 49 % |

**„Hinterm Berg“** (`tests/voelker-berg.js`; alle vier Völker in einer Partie, jeder gegen jeden, bis Tag 100; 128 Partien je Zelle, Saaten 1000 und 2000, ±8). Siege, in offenen Partien zählt der Stärkste am Ende; fair sind 25 %:

| Volk | normal heute | normal 15 % | brutal heute | brutal 15 % |
|---|---|---|---|---|
| Königreich | 29 % | 24 % | 24 % | 23 % |
| Grabesbund | 30 % | 28 % | 26 % | 25 % |
| Horde | 23 % | 24 % | 23 % | 26 % |
| Bergelfen | 18 % | 23 % | 27 % | 27 % |

- **Seine Schwäche ist der Anfang.** In allen vier Messungen hat er an Tag 7 den kleinsten Anteil an der Stärke aller (21–22 %, Bergelfen 27–30 %) und holt bis etwa Tag 35–49 zum Durchschnitt auf. Auf „Hinterm Berg“, wo die Pässe
  frühe Angriffe verhindern, ist er schon heute ausgeglichen; auf der offenen Chiemgau-Karte verliert er vor allem kurze Partien.
- **Ob er spät klar davonzieht, ist nicht belegt.** Anteil an Tag 56: 25 und 34 % (heute, normal und brutal), 27 und 25 % (15 %). Die 34 % wiederholen sich mit mehr Skeletten nicht, und so spät laufen auf „brutal“ nur noch gut 50 von 128 Partien.
- Mehr Skelette ändern auf „Hinterm Berg“ nichts Messbares (gepaart −1,6 ±7,4 Punkte, 256 Partien), machen ihn dort also auch nicht zu stark (gilt für 15 %; 17 % siehe unten).
- Auf Chiemgau (normal) helfen sie auch früh: Anteil an der Stärke beider Seiten an Tag 8 44 → 47 %, Siege in Partien bis Tag 24 etwa 34 → 43 %. Zähere Skelette, Ghule und Schemen (Leben 6/15/18 → 8/18/21, aufgewertet ähnlich) treffen den
  Anfang genauer (Tag 8 49 %, Siege in jeder Länge 54–56 %), ändern aber auch die untoten Kreaturen auf allen Karten und damit die Kampagnen.

**17 % Nekromantie, mit Kampagnen (2.1.2027) – NICHT eingebaut.** Vorgabe des Spielers: live nur, wenn die Kampagnen weder messbar leichter noch schwerer werden. Siege des Grabesbunds, Oger unverändert:

| Karte, Stufe | heute (12 %) | 17 % | Unterschied in denselben Partien |
|---|---|---|---|
| Chiemgau 1 gegen 1, normal | 43 % | 53 % | +10,0 ±6,0 (384) |
| Chiemgau 1 gegen 1, brutal | 43 % | 45 % | +2,1 ±7,5 (240) |
| „Hinterm Berg“, normal (fair 25 %) | 30 % | 36 % | +6,8 ±8,8 (192) |
| „Hinterm Berg“, brutal (fair 25 %) | 26 % | 23 % | −3,1 ±9,5 (128) |

| Kampagne (veröffentlichte Fassung, Stand `3852ebb`) | 12 % | 17 % | Unterschied |
|---|---|---|---|
| „Des Abtes Segen“ (Spieler = Abt, Ritual bis Tag 15) | 163 von 500 | 229 von 500 | **+13,2 ±5,6: messbar leichter** |
| „Fünf gegen das Schicksal“, geübt | 278 von 400 | 262 von 400 | −4,0 ±5,6 |
| „Fünf gegen das Schicksal“, schwächer | 93 von 200 | 80 von 200 | −6,5 ±8,3 (beide zusammen −4,8 ±4,6, Grenzfall) |

- „Des Abtes Segen“: `SAAT=1000 SEITE=… SET="const P0=CAMP.maibaum.ms[3].pl[0];P0.res={...(P0.res||{}),gold:15000,wood:20,ore:20}" node tests/kampagne-iv-sim.js 100 1.1`, Saaten 1000–5000. 15 000 statt 7 000 Startgold,
  damit das Modell etwa so oft gewinnt wie die Spieler (6 von 18 beendeten echten Partien, davon 11 von einem Gerät). Die Richtung ist verlässlich, die Größe nicht.
- Nur Kapitel mit Helden des Grabesbunds sind betroffen: diese beiden und in der zweiten Kampagne Prolog, „Der Bart des Kaisers“, „Des Kaisers Zorn“ und das Finale (nicht gemessen, das Modell gewinnt dort nie).
- In echten Partien gäbe es mit 17 % im Mittel etwa 5–10 % mehr Armee (Überschlag aus den Kampfprotokollen, ohne Folgewirkungen).
- **Unabhängig nachgerechnet** (eigener Subagent, nur Rohdaten): Zahlen bestätigt, 17 % nicht live stellen ist richtig. Seine Hinweise, am Code geprüft:
  - **Wasserburg und „Haberer & Habsburger“:** Dort spielen Gegner von selbst bevorzugt den Grabesbund, und der Ausgleich für den Süden (`WBG_SUED`, `HH_SUED`) ist mit 12 % geeicht. Vor jeder Erhöhung im freien Spiel
    `tests/fairness-wbg.js` und `tests/fairness-hh.js` laufen lassen.
  - Das Menschen-Modell gibt Verluste zurück und rechnet erweckte Skelette dagegen (`tests/mensch-modell.js`) – der Effekt für einen Menschen ist eher größer als gemessen.
  - 15 % allein (ohne weniger Oger) ist auf Chiemgau nicht gemessen, nur 16, 17 und 20 %.
  - Die Paarung über gleiche Saaten spart kaum Streuung (nur der erste Tag ist gleich), die Intervalle stimmen.

**Erst faire Karten, dann der Rest** (Vorgehen mit dem Spieler abgestimmt, 2.1.2027): Zuerst muss der Grabesbund dort stimmen, wo kein Startplatz bevorzugt ist, danach werden Wasserburg und „Haberer & Habsburger“ ausgeglichen, zuletzt
die Schwierigkeit gemessen. Die Völker wechseln auf allen drei Karten die Startplätze; die Zufallskarten (`KARTE=s`, Klein 48×48, vier Völker, bis Tag 80) spielt jede Karte viermal, jedes Volk einmal auf jedem Platz. „Start“ = zusätzliche
Skelette im Startheer (Startheer heute, Stärke: Grabesbund 2 370, Horde 2 450, Königreich und Bergelfen 2 870; mit 12 Skeletten mehr 2 930), „Kombi“ = 15 % und 12 Skelette mehr. Siege des Grabesbunds, normal:

| | fair | heute | nur 15 % | nur 17 % | nur Start +12 | nur Start +24 | Kombi |
|---|---|---|---|---|---|---|---|
| Chiemgau, 1 gegen 1 | 50 % | 43 % | 50,5 ±4,8 (384) | 52,7 ±4,8 (384) | 49,7 ±6,8 (192) | 49,5 ±6,8 (192) | 51,8 ±6,9 (192) |
| „Hinterm Berg“ | 25 % | 30 ±6 (192) | 30 ±6 (192) | 36 ±7 (192) | – | – | 27 ±6 (192) |
| Zufallskarten, klein | 25 % | 17 ±5 (192) | 20 ±4 (384) | 19 ±6 (192) | 13 ±5 (192) | 19 ±6 (192) | 23 ±4 (384) |

- **15 % und Kombi passen beide**, die Kombi liegt auf allen drei Karten innerhalb von gut 2 Punkten am fairen Wert. Belegt ist ihr Vorsprung vor 15 % allein nicht (Zufallskarten, dieselben 384 Partien: +2,6 ±5,5; „Hinterm Berg“ −2,6 ±8,9).
- Das Startheer allein reicht nicht (Zufallskarten 13 und 19 %).
- Chiemgau mit der Kombi je Gegner: Königreich 49, Horde 52, Bergelfen 55 %. Zufallskarten, heute → Kombi: Königreich 16 → 20, Horde 33 → 26, Bergelfen 34 → 31 %.
- **Auf kleinen Zufallskarten ist auch das Königreich zu schwach** (16–22 %), Horde und Bergelfen sind stark – dort fällt die Entscheidung früh. Eigenes Thema, nichts geändert.

**Unfaire Karten mit 15 % allein** (Stand `3852ebb`, Kampagnen 12 %; vor dem Ausgleich mit dem gewählten Wert neu messen). Siege der Seite, die von selbst meist den Grabesbund spielt:

| | 12 % | 15 % |
|---|---|---|
| Wasserburg 1 gegen 1, Süden | 138 von 300 (46 %) | 174 von 300 (58 %) |
| Wasserburg 2 gegen 2, Süden | 61 von 150 (41 %) | 65 von 150 (43 %) |
| „Haberer & Habsburger“ 1 gegen 1, Bayern : Österreich (offen) | 128 : 76 (66) | 114 : 94 (62) |
| „Haberer & Habsburger“ 3 gegen 3, Bayern : Österreich (offen) | 57 : 57 (6) | 41 : 75 (4) |

- **Ziel auf „Haberer & Habsburger“ (Spieler, 2.1.2027):** Bayern soll leicht vorn bleiben, aber weniger als heute im 1 gegen 1 – etwa 55 : 45 der entschiedenen Partien. Stellschraube: Startgold des Südens (`HH_SUED`), auf Wasserburg `WBG_SUED` (Ziel etwa 50 : 50).

**Startgold des Südens mit 15 % auf allen Stufen** (2.1.2027, Stand `3852ebb` mit `killed*(G.camp?0.12:0.15)`, `tests/startgold.js`, Saat 1000, beide Seiten Computer derselben Stufe mit deren Startmitteln und Zusatztruppen; Wasserburg und
1 gegen 1 je 75 Partien ±11, 3 gegen 3 je 50 Partien ±14). Siege des **Nordens** in %, offene Partien zählen für die am Ende stärkere Seite:

| Startgold Süd | leicht | normal | schwer | brutal |
|---|---|---|---|---|
| Wasserburg 1 gegen 1: −5000 / 0 / 2500 (heute) | – / 57 / 45 | 55 / 37 / 36 | 44 / 31 / 27 | 51 / 35 / 32 |
| Wasserburg 2 gegen 2: 0 / 2500 (heute) / 5000 | 79 / 60 / 41 | 61 / 52 / – | 65 / 51 / – | 88 / 88 / – |
| „Haberer & Habsburger“ 1 gegen 1: 0 / 2500 (heute) / 7500 | 80 / 76 / 72 | 68 / 71 / 63 | 47 / 47 / – | 63 / 56 / – |
| „Haberer & Habsburger“ 3 gegen 3: −2500 / 0 / 2500 (heute) | 80 / – / 46 | 70 / 54 / 36 | 52 / 44 / 36 | 68 / – / 60 |

- Ein gemeinsamer Wert für beide Formate passt auf keiner der beiden Karten. Wasserburg (Ziel 50): 1 gegen 1 etwa −5000 ab normal und +1500 auf leicht, 2 gegen 2 bleibt bei 2500 (leicht eher 4000).
- „Haberer & Habsburger“ (Ziel 55 für Bayern): 3 gegen 3 etwa 1500 / 0 / −2500 / 2500 je Stufe, ein Wert für alle Stufen wäre 0. Im 1 gegen 1 wirkt Startgold kaum (je 2500 Gold +3,7 ±4,3 Punkte) – dort 2500 lassen.
- Wasserburg 2 gegen 2 auf brutal (88 %) lässt sich mit Startgold nicht ausgleichen. Die Startheere liegen dort weit auseinander (Stärke je Held 9 100 gegen 6 900, auf normal 3 800 gegen 2 800), die Partie ist im Mittel an Tag 14 vorbei; ob das die
  Ursache ist, ist nicht geprüft (im 1 gegen 1 gewinnt auf brutal der Süden trotz schwächerem Startheer).
- Nicht gemessen: „Haberer & Habsburger“ 2 gegen 2 und ungleiche Teams (4 gegen 2 wird gespielt). `fairness-hh.js` und `fairness-wbg.js` geben den Computern ohne Menschen die Startmittel ihrer Stufe nicht – für andere Stufen als normal `startgold.js` nehmen.

**Eingebaut auf dem Sitzungs-Zweig und Schwierigkeit gemessen** (2.1.2027, noch nicht live): Nekromantie `killed*(G.camp?0.12:0.15)`; `WBG_SUED1` (Wasserburg 1 gegen 1: leicht +1500, sonst −5000, Abzug nur für Computer – ein Mensch im Süden
bekommt ab normal 0); `HH_SUED.gold33` = 0 im 3 gegen 3, alle anderen Aufstellungen weiter 2500. 3 150 Partien mit `tests/schwierigkeit.js` (Spieler 0 im Norden mit Computerlogik, Fraktionen zufällig; `JE=2`/`JE=3`: mit Computer-Partnern derselben
Stufe, Siege des ganzen Teams). „alt“ = derselbe Stand mit 12 % und dem früheren Startgold. Siege / Partien:

| 1 gegen 1 | leicht | normal | schwer | brutal |
|---|---|---|---|---|
| Chiemgau neu | 55/60 (92 %) | 102/150 (68 %) | 13/120 (11 %) | 3/120 (2,5 %) |
| Wasserburg alt | 20/20 | 45/80 (56 %) | 6/100 (6 %) | 2/100 (2 %) |
| Wasserburg neu | 58/60 (97 %) | 83/120 (69 %) | 14/120 (12 %) | 7/150 (4,7 %) |
| „Haberer & Habsburger“ alt | – | 14/40 (35 %, 12 offen) | 9/80 (11 %, 16 offen) | 2/30 (6 offen) |
| „Haberer & Habsburger“ neu | 26/40 (65 %, 7 offen) | 37/80 (46 %, 17 offen) | 31/200 (15,5 %, 20 offen) | 3/100 (3 %, 14 offen) |

| mit Computer-Partnern | leicht | normal | schwer | brutal |
|---|---|---|---|---|
| Wasserburg 2 gegen 2 alt | 13/15 | 11/20 | 12/55 (22 %) | 21/60 (35 %) |
| Wasserburg 2 gegen 2 neu | 15/15 | 10/20 | 15/100 (15 %) | 31/100 (31 %) |
| „Haberer & Habsburger“ 3 gegen 3 alt | 10/10 | 15/30 | 8/35 (23 %) | 17/35 (49 %) |
| „Haberer & Habsburger“ 3 gegen 3 neu | 10/10 | 16/30 | 42/135 (31 %) | 11/35 (31 %) |

- Im 1 gegen 1 bleiben alle Stufen klar getrennt und nahe an den Zielen. Wasserburg wird etwas leichter (normal +13, schwer +6, brutal +3 Punkte; einzeln nicht gesichert, aber alle in dieselbe Richtung – der Computer hat 7 500 Gold weniger als vorher).
- **Mit Computer-Partnern ist brutal nicht schwerer als schwer** (Wasserburg 2 gegen 2: 31 gegen 15 %, gesichert; 3 gegen 3 derselbe Trend). Das war schon vorher so. Grund: Auch die Partner bekommen Startmittel und Zusatztruppen der Stufe, und gleich
  viele Zusatztruppen sind beim Königreich mehr wert (Startheer Partner 8 700, Gegner 7 400 und 7 800). Proben mit mehr Zusatztruppen für die Gegner auf brutal: Wasserburg 2 gegen 2 +25 % → 10/75 (13 %), +50 % → 8/75
  (11 %), +100 % → 1/75 (1 %); „Haberer & Habsburger“ 3 gegen 3 +50 % → 16/150 (11 %; die ersten 50 Partien hatten nur 3 Siege), +100 % → 1/50 (2 %).
- **Eingebaut: +40 % (`BRUTAL_TEAM`=0.4, Wunsch des Spielers; je Gegner 12/6/3/1 Einheiten mehr), nur auf brutal, nur Wasserburg 2 gegen 2 und „Haberer & Habsburger“ 3 gegen 3 und nur, wenn ein Mensch mit Computer-Partnern im Norden gegen lauter Computer spielt.**
  Nachgemessen: Wasserburg 9/150 (6 %, schwer 15 %), „Haberer & Habsburger“ 20/100 (20 %, schwer 31 %) – brutal ist damit auf beiden Karten wieder die schwerste Stufe.

**Alle Rohdaten noch einmal von vorne** (2.1.2027, auf Wunsch des Spielers, ohne neue Partien; Abstand = mittlere Abweichung vom fairen Wert über alle drei Karten, Unsicherheit durch Ziehen ganzer Partieblöcke):
- **Nur die direkt verglichenen Partien:** Abstand heute 6,8, 15 % 4,0, Kombi 3,2, 17 % 7,9. Die Kombi liegt in 65 % der Ziehungen näher an fair als 15 % – so gut wie unentschieden. 17 % ist zu viel („Hinterm Berg“ 36 %).
- **Alle Fassungen zusammen** (logistisches Modell, Grundwert je Karte und Saat, gut 5 600 Partien): Je Prozentpunkt Nekromantie gut 1,5 Punkte Siege im Duell (sicher), 12 Startskelette knapp 3 Punkte. Am nächsten an fair liegt 15 % ohne Startskelette
  (50 / 30 / 19 %), die Kombi kommt auf 53 / 33 / 21 %, etwa wie 16–17 %. Das Modell nimmt auf allen Karten dieselbe Wirkung an.
- **Kein Wert passt überall:** Mehr Skelette helfen auf den Zufallskarten und verschieben „Hinterm Berg“ weiter über fair. 15 % ist der Kompromiss; die kleinen Zufallskarten bleiben mit etwa 20 % zu schwach.

**Unabhängig geprüft** (2.1.2027, Subagent nur mit den einzelnen Partien und einer neutralen Beschreibung, ohne frühere Schlüsse): dieselbe Empfehlung, 15 % ohne Startskelette.
- Bester Wert über die drei Karten 15,2 % (95-%-Bereich 14,1–16,7); 14, 15 und 16 % sind praktisch nicht zu unterscheiden. „Etwa 15 statt 12 %“ hält die Prüfung für zu 90–95 % sicher, 17 % für zu viel auf „Hinterm Berg“, 20 % für zu viel auf Chiemgau.
- Kombi gegen 15 %: kaum mehr als ein Münzwurf. Die Rohwerte sprechen für die Kombi (zweitbeste Fassung), dass sie zu stark wäre, ist nicht gezeigt. Für die Entscheidung wären 1 500–3 000 Partien je Karte und Fassung nötig, das lohnt sich nicht.
- Auf „brutal“ ist keine Wirkung der Nekromantie nachweisbar. Dort schlagen auf Chiemgau nur die Bergelfen den Grabesbund deutlich, gegen Königreich und Horde ist er ausgeglichen – nicht über die Nekromantie lösen.

- **Empfehlung:** 15 % Nekromantie ohne zusätzliche Startskelette, nur im freien Spiel und online (Kampagnen bleiben, wie sie sind), die Oger lassen. Noch nicht eingebaut, das entscheidet der Spieler. Frühere Fassung (nur Nekromantie auf 15–16 %): Auf „normal“ liegen dann alle vier zwischen 48 und 52 %, auf „brutal“ ändert sich fast nichts, und die Horde wird dort nicht weiter geschwächt.
  Die Werte der Einheiten bleiben gleich (also auch Stärkeanzeige und Kreaturen auf der Karte). Die Bergelfen auf „brutal“ vor ihrer Veröffentlichung getrennt ansehen.
- **Kampagnen:** Alle 14 Kapitel (beide Kampagnen, Tutorial) entstehen mit 3 Ogern gleich, nur in Kapitel II der ersten Kampagne stehen zu Beginn in Gars 3 statt 4 Oger zum Anwerben. Die Nekromantie wirkt dort während des
  Spiels (Gegner vom Grabesbund). **Vor dem Veröffentlichen messen:** Kampagnen (`kampagne-sim.js`, `kampagne-finale.js`, `kampagne-stefan.js`, `kampagne2-sim.js`) und Schwierigkeit (`schwierigkeit.js`).
- **Beim Umsetzen anpassen:** `killed*0.12` in `battle()`, `grow` von `ogrk`/`ogrk2`, dazu Helges Nachschlagewerk (`helge-bot/nachschlagewerk.js` sucht `killed*0.12`) und sein Wissen neu bauen. Wolpis Daten enthalten beides nicht.
- **Grenzen:** nur normal und brutal, nur Chiemgau 1 gegen 1 und „Hinterm Berg“ zu viert, alle Seiten vom Computer gespielt. Ein Mensch, der gezielt Skelette sammelt, könnte vom Zuschlag mehr haben als der Computer; im Lauf mit Jagd und 16 % (96 Partien) war das nicht zu sehen.

### Kampagnen mit Stefan: Kriegsgeschrei eine gegen zwei Runden (1.1.2027, nach der Umstellung)

Stefan führt die Horde in vier Kapiteln. Zwei Wege: ganze Kapitel mit Zieltreiber (`tests/kampagne-stefan.js`, gleiche Saaten alt und neu) und echte Aufstellungen aus den
Berichten der Spieler (`tests/kampagne-stefan-echt.js`: Spielstände mit Stefan auf der Karte, je Aufstellung und Regel 60 Autokämpfe).

- **Ganze Kapitel, eine → zwei Runden:**

  | Kapitel | Stefan ist | Ergebnis |
  |---|---|---|
  | 1. Kampagne, II „Der Frevel von Chieming“ | Gegner | Siege für Arne 66 → 69 von 300; gleiche Partien gegeneinander +1,0 ± 4,0 Punkte; Siegtag 18 → 18 |
  | 1. Kampagne, III „Spurensuche mit der Axt“ | Held des Spielers | 100 → 100 von 100, Tag 8 → 8, Stärke mit Amulett 17 837 → 17 863 |
  | 1. Kampagne, Finale | einer der Fünf | dieses Modell verliert 100 von 100 – sagt nichts aus; mit dem besseren Modell neu gemessen im nächsten Abschnitt |
  | 2. Kampagne, Finale | verbündeter Computerheld | Ritt gegen den Kaiser 100 → 100 von 100, nimmt ihm 7 500 → 8 300 von 133 500 (Median); Stefan fällt dabei immer |

- **Echte Aufstellungen, eine → zwei Runden** („knapp“ = Stefan gewinnt mit einer Runde zwischen 10 und 90 % der Kämpfe):

  | Kapitel | Aufstellungen (Partien) | Siege Stefans | davon knappe | genau 50:50 wird zu | so viel wert wie |
  |---|---|---|---|---|---|
  | II, gegen Arne | 104 (24) | 82,2 → 82,4 % | 2: zu wenige | 58 % | 1,5 % mehr Truppen |
  | III, gegen Kreaturen und Besatzungen | 726 (23) | 92,8 → 93,2 % | 49: 79 → 82 % | – | – |
  | Finale, gegen den Abt und seine Helden | 186 (24) | 16,9 → 17,8 % | 24: 51 → 57 % | 58 % | 1,4 % mehr Truppen |
  | 2. Kampagne, Finale, gegen Sisi, Paracelsus, Kaiser | 118 (8) | 44,2 → 45,6 % | 16: 50 → 57 % | 57 % | 1,3 % mehr Truppen |

- **Fazit:** In keinem Kapitel messbar leichter oder schwerer, nichts nachzustellen. Nur genau ausgeglichene Kämpfe kippen etwas öfter zu Stefan (in Kapitel II gegen den Spieler, sonst für ihn).
- **Grenzen:** Autokampf ohne das Können eines Menschen. Das Modell gewinnt Kapitel II nur in 22 %, die Spieler in 5 von 11 zu Ende gespielten echten Partien; es bekommt dafür schon
  2 000 Gold je Tag extra. Im Finale der zweiten Kampagne bleibt der Spieler untätig, die Paladine nimmt das Skript an Tag 5 vom Feld (ohne das heuert der Kaiser sie einzeln wieder an und Stefan
  reitet nie los). Die echten Stände sind Momentaufnahmen, auch aus Tagen, an denen sich die beiden gar nicht begegnet sind.

### Finale „Fünf gegen das Schicksal“ neu gemessen: Zitadelle, Kriegsgeschrei, Lazarett (2.1.2027)

Anlass: Zwei Mitspieler sitzen gerade im Finale, und die frühere Messung war durch den Zählfehler wertlos. Gemessen wurden vier echte Fassungen der Seite: **vorher** (Stand direkt vor
`45daf31`, Zitadelle hilft nur der Besatzung), **live** (`644590c`, Zitadelle auch für den Helden in der Stadt) und **+ Kriegsgeschrei** (`49d928a`, dazu zwei Runden)
und **+ Lazarett** (`9b1aaa8`, dazu 10 statt 30 % Rückkehrer).

- **Neues Modell** (`tests/kampagne-finale.js`): startet aus echten Anfangsständen von vier Spielern und spielt wie die echten Sieger (Truppen bei einem Helden bündeln, ab 50 000 ein zweites Heer).
  Stärke Freunde:Abt an Tag 4 rund 80:102 Tausend, an Tag 10 rund 92:65; Sieg im Median an Tag 14–16 (echte Siege: Tag 10–15). Dazu ein schwächeres Modell (`REF=0 WEG=2`: keine Truppen zurück, Nachschub zwei Tage unterwegs).

  | Siege der Freunde | vorher | live | + Kriegsgeschrei | + Lazarett |
  |---|---|---|---|---|
  | geübt | 131 von 200 (66 %) | 128 von 200 (64 %) | 137 von 200 (68 %) | 147 von 200 (74 %) |
  | schwächer | 187 von 400 (47 %) | 172 von 400 (43 %) | 136 von 300 (45 %) | 140 von 300 (47 %) |

  Gleiche Partien gegeneinander: Zitadelle (vorher → live) −1,5 ± 7,0 Punkte geübt, −3,8 ± 5,1 schwächer; Kriegsgeschrei +4,5 ± 5,1 geübt, +0,7 ± 4,4 schwächer;
  Lazarett +5,0 ± 8,3 geübt, +1,3 ± 7,1 schwächer. Live gegen alles zusammen: +9,5 ± 8,3 geübt, +2,0 ± 6,9 schwächer.
- **Echte Armeen hinter Mauern** (`tests/zitadelle-echt.js`, 39 echte Stände, je 75 Aufstellungen und Richtung): Greift einer der Freunde einen Helden des Abts in der Stadt an, braucht er mit Mauerbonus 6 % mehr
  Truppen (aus 50:50 werden 18 %). Bei 1,5-facher Stärke gewinnt er weiter immer, ihm bleiben 63 statt 68 % der Armee, bei doppelter 81 statt 83 %. Umgekehrt braucht der Abt 5 % mehr.
- **Fazit:** Kein belegbarer Unterschied; die Zitadelle macht es höchstens ein paar Punkte schwerer, Kriegsgeschrei und Lazarett machen es nicht schwerer, eher etwas leichter. Nichts nachgestellt.
- **Was in den echten Partien den Ausschlag gibt:** die gebündelte Armee. Fast alle Sieger hatten an Tag 3–5 einen Helden mit 50 000–90 000 Stärke; in den verlorenen und abgebrochenen Partien war sie meist auf
  drei bis fünf Helden mit 5 000–35 000 verteilt. Die Heldenstufen beim Start sind nicht entscheidend: Aus dem Stand mit den schwächsten Helden (Juli 3, Stefan 2) gewinnt das Modell so oft wie im Schnitt.
- **Grenzen:** Autokampf; das Modell ist an wenigen echten Partien ausgerichtet; Partien, die an Tag 40 noch laufen (13–20 %), zählen nicht als Sieg.

### Helge im freien Spiel (2.1.2027, nur gemessen, nichts geändert; Stand `9b1aaa8`)

Anlass: Wunsch des Spielers, Helge anzuheuern darf ein freies Spiel nicht komplett entscheiden. Dazu die Frage, wie stark eine „Helga“ werden dürfte (`IDEEN.md`, „Helges Geschichte“).

- **Aufbau** (`tests/helge.js`): Chiemgau, 1 gegen 1, Spieler 0 nach dem Menschen-Modell (6/0,7), Völker reihum, Startheld einer der fünf Freunde. Partie n hat in jedem Fall dieselbe Saat,
  nur der erste in der Taverne angeheuerte Held ist ein anderer. „Heer“: Der Neue bekommt das Hauptheer, sobald beide höchstens 12 Felder auseinander sind (bei Helge in der Hälfte der
  Partien, beim Freund in drei Vierteln). „Ab Tag 10“: Der geprüfte Held kommt zusätzlich als dritter. Offene Partien (Tag 70) zählen halb. Läufe zu höchstens 100 Partien, keine Fehler.
- **Siege** (± = 95 %; Unterschied aus denselben Partien):

  | Stufe, Zeitpunkt | Freund | Freund mit Heer | Helge mit Heer | Unterschied Helge – Freund mit Heer | Partien je Fall |
  |---|---|---|---|---|---|
  | normal, um Tag 3 | 89 % ±7 | – | 98 % ±3 | +9 ±7 (gegen Freund ohne Heer) | 75 |
  | schwer, um Tag 3 | 38 % ±6 | 37 % ±6 | 71 % ±5 | **+34 ±7** | 300 |
  | schwer, ab Tag 10 | – | 37 % ±8 | 55 % ±8 | **+18 ±8** | 150 |
  | brutal, um Tag 3 | 2 % ±2 | 3 % ±2 | 16 % ±5 | **+13 ±6** | 225 (Freund mit Heer 200) |

  Die Heer-Übergabe allein bringt nichts (−1 ±5), der Vorsprung kommt von Helges Eigenheiten. Ab Tag 10 wurde in 129 der 150 Partien wirklich angeheuert (die übrigen waren vorher vorbei); nur
  dort: 38 % → 59 %. Auf „schwer“ siegt Helge auch früher (Median Tag 16 statt 22); Siege bis Tag 12: 67 von 300 Partien statt 17.
- **Nach Volk** (schwer, je 100 Partien, Freund → Helge mit Heer): Königreich 43 % → 69 %, Grabesbund 24 % → 70 %, Horde 46 % → 74 %.
- **Gedachte „Helga“** (Magierin mit allen zehn Elfen-Eigenheiten, 11 Punkte; schwer, um Tag 3, 200 Partien): 51 % ±7, das sind +16 ±8 gegen einen Freund mit Heer und −20 ±8 gegen Helge.
- **Faustregel:** Helge hat 18 Punkte, Helga 11, ein Freund 3 (1 Punkt = +1 auf einen Wert oder +150 Bewegung). Das sind in beiden Fällen gut 2 Prozentpunkte Siege je Zusatzpunkt auf „schwer“.
- **Einzelkämpfe** (`kampf 300`, gleiches Heer aus dem Wochenwachstum): Helge ist gegenüber einem Freund so viel wert wie 20 % mehr Truppen auf Stufe 1, 36 % auf Stufe 5, 28 % auf Stufe 10
  (ab Stufe 5 beide mit denselben vier Zaubern).
- **Wie oft kommt er?** `HELGE_P` = 0,5 % je Tavernenplatz, zwei Plätze, neues Angebot jede Woche: rund 1 % pro Woche, rund 4 % in vier Wochen. Im Schnitt aller Partien fällt er damit nicht ins Gewicht.
- **Nicht gemessen:** andere Karten, mehr als zwei Spieler, Helge und Helga zusammen, Helge mit weiteren Eigenheiten.
- **Nachmessung (2.1.2027): Helge mit +1 statt +2 Angriff als Echsenwesen (17 Punkte) und Helga mit 14 Eigenheiten und 17 Punkten** (dazu Brille, Bart, vom Inn, Skateboard;
  `HELGA` in `tests/helge.js`), schwer, um Tag 3, Saaten 0–198, je 199 Partien:

  | | Siege | gegen Freund mit Heer (gleiche Saaten) | Siege bis Tag 12 |
  |---|---|---|---|
  | Freund mit Heer | 35 % ±7 | – | 11 |
  | Helge, früher (+2; `ECHSE=2`) | 71 % ±6 | – | – |
  | Helge, neu (+1) | 65 % ±7 | +29 ±8 | 47 |
  | Helga (17 Punkte) | 67 % ±7 | +32 ±8 | 45 |

  Helga und Helge sind gleich stark (+2 ±8), Helge ist durch die Änderung um etwa 6 Punkte schwächer (−6 ±7, für sich allein knapp nicht gesichert). Nach Volk (Helge neu / Helga): Königreich 64 / 72 %,
  Grabesbund 60 / 56 %, Horde 70 / 73 %. Eine Partie des alten Werts meldete einen Werkstatt-Fehler („Non-origin-clean ImageBitmap“, nur beim Öffnen als Datei), sie lief trotzdem zu Ende.

### Freischaltung: „Berchtesgadener Land“, Bergelfen, Helden (28.12.2026, nur gemessen, nichts nachgestellt; Stand `005da80`)

Alle Läufe höchstens 100 Partien, normal, Computer gegen Computer.

- **Startorte „Berchtesgadener Land“** (`fairness-bgl.js`, Völker Königreich/Grabesbund/Horde und Helden je Partie ausgelost): **nicht fair.**
  - 1 gegen 1 (500 Partien): Bad Reichenhall 32 %, Berchtesgaden 67 % (±4); Stärke Tag 15: 82 % / 118 %.
  - Zu dritt (400): Reichenhall 18 %, Hallein 37 %, Schöne Au 44 % (fair 33); Tag 15: 78 / 98 / 124 %.
  - Zu viert (400): Reichenhall 18 %, Hallein 27 %, Salzburg 18 %, Schöne Au 37 % (fair 25); Tag 15: 94 / 101 / 69 / 135 %.
  - 2 gegen 2 (200): Salzstädte 66 %, Elfenorte 34 % (±7; das Team von Platz 1 startet immer in den Salzstädten); Tag 15: Reichenhall 77, Salzburg 147, Berchtesgaden 82, Schöne Au 95 %.
  - Städte im freien Spiel: Salzburg, Bad Reichenhall, Hallein, Berchtesgaden, Zauberwald, Schöne Au; elf Minen ohne Besitzer; Bischofswiesen und Marktschellenberg fehlen als Städte.
- **Bergelfen** (`FS=kingdom,covenant,stronghold,elves node tests/duell.js 100 "" <paarung>`, je Richtung 100; Siege als Bergelfen gegen Computer / Siege des anderen Volks gegen Bergelfen-Computer):
  Königreich 58 % / 48 % (+10; am 21.12. 68 / 60), Grabesbund 71 % / 62 % (+9; 61 / 54), Horde 63 % / 62 % (+1; 57 / 59) – im Schnitt +7 (vorher +4), innerhalb der Streuung (je Paarung Unterschied ±14).
- **Helden** (`helden.js`, je 100 Partien, ±10): Mit Königreich liegen alle 27 zwischen 54 % und 74 % (Mittel 65 %); Freunde 65,4 %, Elfen 65,2 %, Bösewichte 64,7 %, Österreicher 64,5 % – als Gruppen gleich, die Einzelunterschiede sind als Ganzes nicht belegbar (χ² 29 bei 23 Freiheitsgraden).
  Als Anführer der Bergelfen: Freunde 64 %, Elfen 59 % (nicht belegbar); Einzelne streuen mehr als Zufall (χ² 25 bei 12, p ≈ 0,02): Julebär 74 % oben, Tobi/Tobis Mutter 51 %, Laura 52 %, Leo 53 % unten.
  Für 10 Punkte Unterschied zwischen zwei Helden braucht es etwa 350 Partien je Held (bei vielen Vergleichen eher 700), für 5 Punkte etwa 1400.

### Startorte „Berchtesgadener Land“ im freien Spiel ausgeglichen (29.12.2026; gemessen auf `22e5ef5` und `50021a3` + Ausgleich)

Alle Läufe höchstens 100 Partien, normal, Computer gegen Computer, Völker (Königreich, Grabesbund, Horde) und Helden je Partie ausgelost, die Startorte wandern
durch alle Sitzplätze (`fairness-bgl.js`). Ziel wie bei den anderen Karten: 1 gegen 1 45–55 %, zu dritt je 33 % ± 7, zu viert je 25 % ± 7, Stärke an Tag 15 je Startort 100 % ± 10.

**Vorher** (alte Startorte; eigene Nachmessung, dahinter die Messung vom 28.12.):

| Aufstellung | Siege je Startort | Stärke Tag 15 | Partien |
|---|---|---|---|
| 1 gegen 1 | Bad Reichenhall 33 % · Berchtesgaden 68 % | 83 · 117 % | 200 (28.12.: 32 / 67 aus 500) |
| zu dritt | Bad Reichenhall 18 % · Hallein 40 % · Schöne Au 39 % | 83 · 102 · 115 % | 200 (28.12.: 18 / 37 / 44 aus 400) |
| zu viert | Bad Reichenhall 18 % · Hallein 25 % · Salzburg 15 % · Schöne Au 41 % | 82 · 98 · 68 · 152 % | 100 (28.12.: 18 / 27 / 18 / 37 aus 400) |
| 2 gegen 2 | Salzstädte 70 % · Elfenorte 30 % | Reichenhall 96 · Salzburg 124 · Berchtesgaden 80 · Schöne Au 100 % | 100 (28.12.: 66 / 34 aus 200) |

**Ursache: die Lage der Städte, nicht die Ausstattung.** `tests/bgl-umfeld.js` (Entfernungen über die Wegsuche des Spiels, 1 Tagesmarsch = 1500 Punkte):
- Bad Reichenhall, der schwächste Startort, hat am meisten in der Nähe: 9 der 11 Minen und Funde im Wert von rund 75 000 Gold binnen zwei Tagesmärschen
  (Hallein und Schöne Au: 5 Minen, rund 36 000–39 000). Minen, Funde und Wächter erklären die Unterschiede also nicht.
- Die drei Orte im Süden liegen dicht beisammen (Berchtesgaden – Schöne Au 0,8, Berchtesgaden – Zauberwald 1,1, Schöne Au – Zauberwald 1,2 Tagesmärsche),
  die drei im Norden weit auseinander (Reichenhall – Salzburg 1,7, Salzburg – Hallein 1,7, Reichenhall – Hallein 2,7). Wer im Süden allein startet, hat zwei
  neutrale Städte vor der Tür; Reichenhalls nächste freie Stadt ist 1,6–1,7 Tagesmärsche weg.
- Verlauf 1 gegen 1 (60 Partien, `bgl-umfeld.js verlauf`): Beide haben an Tag 7 zwei Städte. Reichenhall holt aber meist Salzburg (erste weitere Stadt in 47 von 60 Partien, Angriff im Mittel an Tag 3,4)
  und steht damit weit weg von daheim; Berchtesgaden holt Schöne Au (Tag 2,4) oder den Zauberwald, alles beisammen, und fängt Reichenhalls Helden dann bei Salzburg ab
  (39 solche Kämpfe in 60 Partien, um Tag 14). Stärke Tag 7 95 : 105 %, Tag 20 85 : 115 %.
- Zu viert stand Salzburg zwischen Reichenhall und Hallein (je 1,7) eingeklemmt, die Schöne Au hatte Berchtesgaden und den Zauberwald für sich allein.

**Gold allein hilft kaum** (1 gegen 1 Reichenhall gegen Berchtesgaden, je 100 Partien, Sieganteil Reichenhall): +3000 Gold 29 %, +6000 42 %, +10 000 47 %,
+5000/−5000 48 %. In den ersten Tagen ist nicht das Gold knapp (an Tag 3 liegen noch rund 7000 herum), sondern Kreaturen und Bautage. Ebenfalls je 100 Partien:
Schöne Au als Festung 32 %, Schöne Au und Zauberwald als Festung 40 %, Zitadelle für Reichenhall 40 %, beides zusammen 45 %. Erst ein Unterschied von 10 000 Gold
(das ganze Startgold) gleicht aus – das verzerrt jede Schwierigkeitsstufe.

**Gewählter Ausgleich (nur freies Spiel):** andere Startorte je Spielerzahl (`BGL_FFA`), dazu wenig Startgold (`BGL_GOLD`, `bglAusgleich()` in `A.startWith`).
Übersicht über alle Kombinationen (je 60–100 Partien, Rohausgaben nicht im Repo): fair sind nur Aufstellungen, in denen jeder etwa gleich viele freie Städte in der Nähe hat.
1 gegen 1 waren auch Reichenhall – Hallein (99 : 99 aus 200), Hallein – Salzburg und Hallein – Schöne Au (je 51 : 48 aus 100) ausgeglichen; zu viert kam sonst nur
Hallein – Salzburg – Schöne Au – Zauberwald in die Nähe (34 / 23 / 21 / 21 aus 168); wer allein in einer Kartenhälfte startet, gewann bis zu 72 %.

| Aufstellung | Startorte (Platz 1, 2, …) | Startgold | Siege je Startort | Stärke Tag 15 | Partien |
|---|---|---|---|---|---|
| 1 gegen 1 | Salzburg, Berchtesgaden | Salzburg −1500, Berchtesgaden +1500 | Salzburg 49 % · Berchtesgaden 51 % (±3) | 95 · 105 % | 1400 |
| zu dritt | Bad Reichenhall, Berchtesgaden, Zauberwald | – | 32 % · 35 % · 32 % (±4) | 102 · 95 · 103 % | 540 |
| zu viert | Bad Reichenhall, Hallein, Berchtesgaden, Zauberwald | Hallein −4000 | Reichenhall 20 % · Hallein 26 % · Berchtesgaden 24 % · Zauberwald 28 % (±4) | 99 · 93 · 100 · 107 % | 480 |
| 2 gegen 2 | unverändert (Reichenhall + Salzburg gegen Berchtesgaden + Schöne Au) | Salzburg −4000, Berchtesgaden +3000, Schöne Au +3000 | Salzstädte 47 % · Elfenorte 53 % (±5) | Reichenhall 73 · Salzburg 110 · Berchtesgaden 102 · Schöne Au 115 % | 400 |

Zwischenschritte: 1 gegen 1 Salzburg – Berchtesgaden ohne Gold 55 : 44 (500), mit ±1000 54 : 46 (1400), mit ±1500 49 : 51 (1400). Vorsicht bei kleinen Schritten:
mit ±1000 ergaben die ersten 600 Partien 51 : 49, die nächsten 800 dann 56 : 43 – einzelne 100er-Läufe streuen um ±10, für Unterschiede von 5 Punkten braucht es über 1000 Partien. Zu viert ohne Gold Hallein 31–32 %,
Stärke Tag 15 rund 108 % (430 Partien; Hallein liegt allein im Osten und holt Salzburg in 52 von 72 Partien); Hallein −3000: 30 % (192), −4000: 26 % (480), −6000: 23 %, Stärke 80 % (192);
Salzburg als Festung machte es schlimmer (Hallein 44 %, 192). 2 gegen 2: je ±2000 für alle vier 48 : 52, aber Reichenhall 73 %, Salzburg 125 % (200); Salzburg −4000 /
Berchtesgaden +4000 55 : 45 (200), ±5000 49 : 51 (200); Hallein als Festung ohne Wirkung (71 : 29, 100).

**Offen / zu wissen:**
- Zu viert liegt Bad Reichenhall mit 20 % am unteren Rand (Ziel 18–32 %); an Tag 30 ist Hallein wieder vorn (119 %). Nicht weiter gedreht: der Abzug für Hallein ist schon groß
  (auf „schwer“ bleiben einem Menschen dort 3000 Gold).
- 2 gegen 2 ist nach Teams ausgeglichen, aber Bad Reichenhall steht an der Front und fällt früh zurück (Tag 15: 73 %). Das Team von Platz 1 startet immer in den Salzstädten
  und zieht zuerst (so legt es `bglStart` fest) – Startort und Zugreihenfolge sind dort nicht getrennt gemessen.
- Andere Aufstellungen (3 gegen 1, 2 gegen 1 gegen 1, 1 gegen 2): **erledigt am 29.12.2026, siehe nächsten Abschnitt** (vorher bekam ein drittes Team nach `bglStart`
  die Dörfer Bischofswiesen/Marktschellenberg, die `bglOhneDoerfer` gleich wieder entfernt – Spieler ohne Stadt; die Einrichtung lehnte drei Teams zu viert deshalb ab).
- Volk: der Grabesbund gewinnt auf dieser Karte seltener (Sieganteil je Spieler zu dritt 27 % statt 33, zu viert 19 % statt 25, 2 gegen 2 41 %; 1 gegen 1 46 %) – nicht nachgestellt.
- Mit Bergelfen als Volk und gegen Menschen ist nicht gemessen. Die Kampagne ist unberührt (`CAMP_FP2` unverändert; Test „bgl: Startorte und Startgold …“).
- Wer lieber bei Bad Reichenhall gegen Berchtesgaden bleibt: dafür bräuchte es ±5000 Gold (48 : 52 aus 100 Partien).

### „Berchtesgadener Land“: jede Aufteilung in Teams (29.12.2026; gemessen auf `a306fa6` + dieser Änderung)

Wunsch des Spielers: Im freien Spiel soll jede Kombination von Spielern und Teams gehen. Neu sind die Formen mit ungleich großen Teams: 2 gegen 1 (zu dritt),
3 gegen 1 und 2 gegen 1 gegen 1 (zu viert). Die Sperre in der Einrichtung („zu viert nur zwei Teams oder jeder gegen jeden“) ist weg. Die vier schon gemessenen
Aufstellungen (1 gegen 1, zu dritt, zu viert, 2 gegen 2) sind unverändert (`BGL_FFA`, `BGL_GOLD`; Tests halten Orte und Gold fest).

**Regel (`BGL_TEAMS`, `bglForm`, `bglTeamOrte` in `bglStart`):** Die Startorte hängen nur von der Form ab – den Teamgrößen, größtes Team zuerst, gleich große Teams in
Sitzreihenfolge, darin die Mitglieder in Sitzreihenfolge. Welcher Platz in welchem Team sitzt, welche Teamnummer er hat und ob Mensch oder Computer, ändert die Orte
nicht („2 gegen 1“ und „1 gegen 2“ sind dieselbe Aufstellung). Die Kampagne läuft weiter über `town` je Platz; alle Karten der beiden Kampagnen und des Tutorials sind
vorher/nachher Zeichen für Zeichen gleich (ganzer Stand verglichen, 14 Karten), `CAMP_FP`/`CAMP_FP2` unverändert.

Alle Läufe höchstens 100 Partien, normal, Computer gegen Computer, Völker (Königreich, Grabesbund, Horde) und Helden je Partie ausgelost; die Teams wandern durch alle
Sitzverteilungen, die Orte tauschen innerhalb der Teams und zwischen gleich großen Teams (`node tests/fairness-bgl.js <Form> <Partien>`). Maßstab: Ungleich große Teams
dürfen unfair sein, gleich große Parteien sollen untereinander gleiche Chancen haben.

| Aufstellung | Startorte | Startgold | Siege je Partei | Stärke Tag 15 | Partien |
|---|---|---|---|---|---|
| 2 gegen 1 gegen 1 | Zweierteam: Hallein, Zauberwald · Einzelne (in Sitzreihenfolge): Salzburg, Schöne Au | – | Zweierteam 62 % (±5) · Salzburg 18 % · Schöne Au 19 % (je ±4) | Hallein 114 · Zauberwald 100 · Salzburg 95 · Schöne Au 91 % | 348 |
| 2 gegen 1 (= 1 gegen 2) | Zweierteam: Hallein, Zauberwald · Einzelner: Schöne Au | – | Zweierteam 84 % · Einzelner 16 % (±4) | Hallein 128 · Zauberwald 94 · Schöne Au 78 % | 348 |
| 3 gegen 1 (= 1 gegen 3) | Dreierteam: Berchtesgaden, Schöne Au, Zauberwald · Einzelner: Salzburg | – | Dreierteam 96 % · Einzelner 3 % (±2) | Berchtesgaden 108 · Schöne Au 106 · Zauberwald 107 · Salzburg 79 % | 348 |

**Sitzreihenfolge** (dieselben Partien, je Sitzverteilung): 2 gegen 1 – Zweierteam auf Platz 1+2 86 %, 1+3 82 %, 2+3 84 % (je 116 Partien); mit Platz 1 84 %, ohne 84 %.
2 gegen 1 gegen 1 – Zweierteam je nach Sitzverteilung 55–67 % (je 58 Partien, ±13), mit Platz 1 61 %, ohne 63 %; die Einzelnen: Salzburg mit Platz 1 12 % (11 von 90), ohne 21 %,
Schöne Au mit Platz 1 23 % (19 von 84), ohne 17 % – im Zufallsbereich. 3 gegen 1 – der Einzelne gewinnt auf Platz 4 in 7 von 87 Partien, auf Platz 1 bis 3 in 2, 0 und 3 von je 87:
klein und nicht gesichert (χ² 8,7 bei 3 Freiheitsgraden), bei 3 % ohnehin ohne Belang.

**Wie die Orte gefunden wurden** (je Variante 48 Partien, wenn nicht anders angegeben; Anteil Zweierteam / Einzelner / Einzelner):
- 2 gegen 1 gegen 1: Startet das Zweierteam beisammen, gewinnt es fast immer – Reichenhall + Salzburg gegen Berchtesgaden, Zauberwald 85 / 10 / 4; Salzburg + Hallein gegen
  Zauberwald, Schöne Au 96 / 2 / 2; gegen Berchtesgaden, Zauberwald 94 / 2 / 4; Reichenhall + Hallein gegen Schöne Au, Zauberwald 92 / 4 / 4; Team im Süden (Zauberwald + Schöne Au)
  gegen Salzburg, Hallein 83 / 8 / 8; Berchtesgaden + Schöne Au gegen Reichenhall, Hallein 75 / 6 / 19. Zwei Einzelne nebeneinander reiben sich gegenseitig auf, das Team hat
  Ruhe. Erst ein getrenntes Team lässt den Einzelnen eine Chance: Hallein + Zauberwald (3,4 Tagesmärsche auseinander) gegen Salzburg, Schöne Au 67 / 17 / 17 → gewählt,
  mit 348 Partien 62 / 18 / 19. Jeder Einzelne hat dort ein Teammitglied und eine freie Stadt als Nachbarn (Salzburg: Hallein 1,7, Reichenhall 1,7; Schöne Au: Zauberwald 1,2,
  Berchtesgaden 0,8), die Einzelnen selbst liegen 3,1 Tagesmärsche auseinander. Ähnlich im Teamanteil, aber ungleich für die Einzelnen: Reichenhall + Zauberwald gegen Hallein,
  Schöne Au 61 / 24 / 15 (148 Partien); Hallein + Zauberwald gegen Salzburg, Berchtesgaden 71 / 8 / 21; Salzburg + Zauberwald gegen Hallein, Schöne Au 67 / 25 / 8;
  Salzburg + Schöne Au gegen Hallein, Zauberwald 73 / 15 / 13.
- 2 gegen 1 (Anteil des Einzelnen): überall einseitig. Team beisammen: Reichenhall + Salzburg gegen Berchtesgaden 8 %, Salzburg + Hallein gegen Berchtesgaden 5 % (148),
  gegen Schöne Au 9 % (148), gegen Zauberwald 8 %, Berchtesgaden + Schöne Au gegen Reichenhall 8 %. Team getrennt: Hallein + Zauberwald gegen Schöne Au 16 % (348, gewählt),
  gegen Berchtesgaden 15 % (248), gegen Salzburg 10 %; die übrigen acht Varianten 6–11 % (je 48–96).
- 3 gegen 1 (Anteil des Einzelnen): Dreierteam in den Salzstädten gegen Berchtesgaden 2 %, gegen Schöne Au 0 %, gegen Zauberwald 2 %; Dreierteam in den Elfenorten gegen
  Salzburg 3 % (348, gewählt), gegen Hallein 3 % (148), gegen Reichenhall 0 %; gemischte Teams 0–2 %. Gewählt ist der Ort, an dem der Einzelne am längsten mithält
  (Stärke Tag 15: 79 % statt 41–50 % in Berchtesgaden, Schöne Au oder Zauberwald; Sieg im Median an Tag 17 statt 15,5–16).
- Startgold (je 100 Partien, gewählte Orte): 2 gegen 1 gegen 1 mit +3000 für beide Einzelnen 71 / 14 / 15 – keine Wirkung; dazu −3000 für beide im Team 46 / 37 / 17
  (Team seltener, aber die Einzelnen ungleich); 2 gegen 1 mit +5000 für den Einzelnen 20 % statt 16 %. Wie bei den Startorten vom Vormittag: Gold wirkt erst in sehr
  großen Schritten. Deshalb kein Startgold (`gold:{}` in `BGL_TEAMS`).

**Offen / zu wissen:**
- 2 gegen 1 und 3 gegen 1 bleiben einseitig (16 % bzw. 3 % für den Einzelnen): zwei oder drei Spieler gegen einen lassen sich auf sechs Städten durch die Lage nicht
  ausgleichen, und Gold in vertretbarer Höhe ändert nichts. Wer das will, wählt es bewusst (ein Mensch mit Computer-Verbündetem hat es leicht, ein Mensch allein gegen ein Team schwer).
- 2 gegen 1 gegen 1: das Zweierteam gewinnt knapp zwei von drei Partien (fair je Spieler wären 50 / 25 / 25). Die beiden Einzelnen sind untereinander gleichauf (18 : 19 %).
  Verbündete starten hier weit auseinander (Hallein im Osten, Zauberwald im Südwesten) – anders als bei 2 gegen 2, wo das Team beisammen in den Salzstädten steht.
- Innerhalb des Zweierteams ist Hallein der bessere Platz (Stärke Tag 15: 114–128 % gegen 94–100 % im Zauberwald) – innerhalb eines Teams nicht ausgeglichen.
- 2 gegen 2 unverändert: das Team des ersten Platzes startet in den Salzstädten; Startort und Zugreihenfolge sind dort weiter nicht getrennt gemessen.
- Mit Bergelfen als Volk, gegen Menschen und auf anderen Stufen als normal ist nichts davon gemessen. Der Grabesbund gewinnt auch hier seltener (2 gegen 1 gegen 1: Anteil je Spieler 34 % statt 43–44 %).
- Im Mitspieler-Dialog steht für diese Karte kein Satz zu den Startorten (anders als bei „Haberer & Habsburger“ und Wasserburg) – es gibt also nichts, was jetzt falsch wäre.
  Die Kartenwahl nennt die Karte weiter „Salzstädte gegen Elfenorte rund um den Untersberg“.
- Rohausgaben der Läufe liegen nicht im Repo.

### „Berchtesgadener Land“ mit Bergelfen (30.12.2026, nur gemessen, nichts geändert; Stand `e120d30`)

Frage des Spielers: Die Startorte sind nur mit Königreich, Grabesbund und Horde gemessen – wie sieht es mit Bergelfen aus? Alle Läufe höchstens 100 Partien, normal,
Computer gegen Computer, Startorte und Startgold wie im Spiel (`BGL_FFA`, `BGL_GOLD`). Neu im Skript: `VOLK="elves,alt"` gibt das Volk je Sitzplatz vor
(`alt` = eines der drei alten Völker, in einer Partie alle verschieden); Bergelfen bekommen eine ausgeloste Elfen-Heldin, die anderen wie bisher Freunde und
Bösewichte. Die Startorte wandern weiter durch die Sitzplätze. Ohne `VOLK` läuft das Skript wie vorher. Kein Lauf mit Fehlern.

**1 gegen 1 (Salzburg gegen Berchtesgaden), Sieganteil der Bergelfen** (je Gegner 400 Partien: je 100 mit Elfen auf Platz 1 und 2 an jedem Startort; ±7 je Startort, ±5 gesamt):

| Gegner | Elfen in Salzburg | Elfen in Berchtesgaden | gesamt | Stärke der Elfen Tag 15 (Salzburg / Berchtesgaden) |
|---|---|---|---|---|
| Königreich | 99/200 = 50 % | 106/200 = 53 % | 205/400 = 51 % | 90 / 103 % |
| Grabesbund | 104/200 = 52 % | 96/200 = 48 % | 200/400 = 50 % | 99 / 107 % |
| Horde | 91/200 = 46 % | 100/200 = 50 % | 191/400 = 48 % | 90 / 104 % |
| alle drei | 294/600 = 49 % | 302/600 = 50 % | 596/1200 = 50 % (±3) | |

- Elfen gegen Elfen (200): Salzburg 113 (57 %), Berchtesgaden 86 (43 %), ±7 – nur 200 Partien; ob der Norden im Spiegelduell wirklich vorn liegt, bräuchte über 1000.
- Vergleich, alte Völker untereinander im selben Lauf (`VOLK=alt,alt`, 200): Salzburg 48 %, Berchtesgaden 53 % (dokumentiert: 49 / 51 aus 1400);
  je Volk Königreich 81/139 = 58 %, Horde 68/141 = 48 %, Grabesbund 51/120 = 43 % (je ±8–9, kleine Zahlen).
- Zugreihenfolge: Elfen auf Platz 1 gewannen 283/600 (47 %), auf Platz 2 313/600 (52 %); am deutlichsten gegen die Horde (83/200 = 42 % zu 108/200 = 54 %, je ±7 – an der Grenze, nicht belegt; ohne Elfen gewann Platz 1 95/200).

**Jeder gegen jeden, ein Elfen-Spieler reihum auf jedem Sitzplatz und Startort, die anderen Plätze mit alten Völkern:**

| Aufstellung | Elfen gesamt | Elfen je Startort (Siege; Stärke Tag 15) | altes Volk am selben Ort (dieselben Läufe) | je Volk | Partien |
|---|---|---|---|---|---|
| zu dritt (fair 33 %) | 191/576 = 33 % (±4) | Bad Reichenhall 56/192 = 29 %; 98 % · Berchtesgaden 60/192 = 31 %; 97 % · Zauberwald 75/192 = 39 %; 113 % (je ±7) | 34 % · 32 % · 33 % (je 384; Stärke 100 / 94 / 102 %) | Horde 41 % · Bergelfen 33 % · Königreich 32 % · Grabesbund 25 % | 576 |
| zu viert (fair 25 %) | 230/768 = 30 % (±3) | Bad Reichenhall 51/192 = 27 %; 110 % · Hallein 61/192 = 32 %; 113 % · Berchtesgaden 62/192 = 32 %; 119 % · Zauberwald 56/192 = 29 %; 108 % (je ±7) | 19 % · 27 % · 19 % · 26 % (je 576; Stärke 95 / 96 / 91 / 102 %) | Bergelfen 30 % · Königreich 29 % · Horde 26 % · Grabesbund 13 % | 768 |

Je Startort sind es 192 Partien (knapp unter 200, ±7). Elfen je Sitzplatz zu dritt 29 / 35 / 36 %, zu viert 29 / 33 / 27 / 31 % – kein belegbarer Unterschied.

**2 gegen 2 (Reichenhall + Salzburg gegen Berchtesgaden + Schöne Au), ein Elfen-Spieler reihum auf jedem Platz, 400 Partien:** Das Team mit dem Elfen gewinnt
226/400 = 57 % (±5). Je Platz (je 100, ±10): Bad Reichenhall 50 %, Berchtesgaden 56 %, Salzburg 61 %, Schöne Au 59 %; Stärke des Elfen an Tag 15: 81 / 91 / 113 / 123 %
(die Orte liegen auch mit alten Völkern so: Reichenhall 73–81, Berchtesgaden 86–102, Salzburg 103–113, Schöne Au 117–125 %). Salzstädte insgesamt 195/400 = 49 %.
Je Volk (eigenes Team gewinnt): Bergelfen 57 %, Königreich 56 %, Horde 50 %, Grabesbund 37 % (je 400, ±5).

**Deutung:**
- **Die Bergelfen sind auf dieser Karte etwa so stark wie Königreich und Horde, nicht stärker.** Im 1 gegen 1 genau 50 % (1200 Partien), zu dritt genau der faire Anteil.
  Zu viert (30 statt 25 %) und 2 gegen 2 (57 %) liegen sie über dem Soll – das Königreich aber genauso (29 % bzw. 56 %): Der Überschuss kommt vom Grabesbund,
  der auf dieser Karte deutlich schwächer ist (13 %, 25 %, 37 %; schon am 29.12. vermerkt) und dessen Anteil sich die anderen teilen. Der Vorsprung aus dem
  allgemeinen Duell auf dem Chiemgau (+7 Punkte) zeigt sich hier im 1 gegen 1 nicht.
- **Am Startort hängt es nicht erkennbar.** Im 1 gegen 1 Norden 49 %, Süden 50 % (je 600). Zu dritt und zu viert liegen alle Unterschiede zwischen den Orten in der Streuung (±7);
  am ehesten auffällig: zu dritt im Zauberwald 39 % und Stärke 113 % (altes Volk dort 33 %, 102 %), zu viert in Berchtesgaden und Bad Reichenhall mehr Siege als alte Völker dort
  (32 und 27 % gegen je 19 %) – wobei „altes Volk dort“ zu einem Drittel der schwache Grabesbund ist.
- In der Stärke an Tag 15 liegen die Elfen zu viert an jedem Ort über dem Durchschnitt (108–119 %), im 1 gegen 1 nicht (Salzburg 90–99 %, Berchtesgaden 103–107 %, wie die alten Völker dort: 95 / 105 %).

**Offen / nicht gemessen:** gegen Menschen bzw. mit dem Menschen-Modell; andere Stufen als normal; zwei oder mehr Elfen-Spieler in Partien zu dritt/zu viert/2 gegen 2;
ungleich große Teams (2 gegen 1, 3 gegen 1, 2 gegen 1 gegen 1) mit Elfen; einzelne Elfen-Heldinnen (ausgelost, nicht ausgewertet); Elfen gegen Elfen nur 200 Partien.
Die Schwäche des Grabesbunds auf dieser Karte ist weiter nicht nachgestellt. Der Spieler hat die Messung so abgenommen (30.12.2026); um einen Ausgleich für den Grabesbund im Allgemeinen (nicht nur auf dieser Karte) kümmert sich eventuell eine andere Sitzung – hier nichts je Karte nachstellen.
Aufrufe: `VOLK=elves,kingdom node tests/fairness-bgl.js 100` (und `kingdom,elves`, `OFFSET=100`), `VOLK=elves,alt,alt node tests/fairness-bgl.js 0 96`,
`VOLK=alt,elves,alt,alt node tests/fairness-bgl.js 0 0 96`, `VOLK=alt,alt,elves,alt node tests/fairness-bgl.js 0 0 0 100`.

### Menschlichere Messung (Menschen-Modell, ab 12/2026)

- **Warum:** In `tests/schwierigkeit.js` spielt Spieler 0 sonst mit der KI-Logik. Echte Spieler spielen anders, deshalb taugt KI gegen KI nur für Vergleiche unter Computern.
  - Echte Spielverläufe (28 Partien 1:1, Stand 12/2026): Menschen greifen Monster und Städte bis Tag 12 im Median erst bei **5,8-facher** Übermacht an (Computer: 3,0) und verlieren je Kampf im Mittel **5 %** ihrer Stärke (Computer: 21 %; auch bei gleicher Übermacht nur etwa die Hälfte). Sie haben ab Tag 5 im Schnitt 1,6 Helden und an Tag 10 rund 2 Städte.
  - Dadurch wächst ihr Vorsprung: Median Mensch:Computer an Tag 5/8/10 = 1,1/1,5/1,5. In der KI-gegen-KI-Simulation schrumpft er (0,8/0,6/0,5).
- **Modell** (`tests/mensch-modell.js`, nur in Messungen, wird mit `MENSCH=<vorsicht>,<rückgabe>` geladen; verändert das Spiel selbst nicht):
  - Spieler 0 greift Monster erst ab `<vorsicht>`-facher Übermacht an (`MENSCH_MON`).
  - Nach einem gewonnenen Kampf bekommt er `<rückgabe>` seiner Verluste zurück (`MENSCH_REF`, steht für geschickteres Kämpfen).
  - Ab Tag 2 bis zu 2 Helden; kein Gold-Zuschlag der Stufe (Spieler 0 gilt in der Simulation als Computer).
- **Eichung:** `MENSCH=6,0.7` passt am besten zu den echten Partien auf schwer (Tag 5/8 Median 1,4/1,6, über 1,75-fach 28 %/42 %; echt: Median 1,5, 43–57 %). Neu eichen, wenn sich das Spiel stark ändert: Verläufe aus den Berichten (`hist[d].s`, `hist[d].g`, `blog`) mit `ki`-Schnappschüssen der Messung vergleichen.
- **Ergebnis je Stufe** (Königreich, Chiemgau, Menschen-Modell; 12/2026) und echte Partien der Spieler (beendete 1:1-Partien bis 3.12.2026):

  | Stufe | Menschen-Modell: Mensch gewinnt | echte Partien: Mensch gewinnt | bisheriges Ziel (KI gegen KI) |
  |---|---|---|---|
  | leicht | 96 % (100 Partien) | 100 % (1 Partie) | ≈ 88 % |
  | normal | 92 % (100) | 90 % (10) | ≈ 63 % |
  | schwer | 44–46 % (1 200) | 67 % (6) | ≈ 13 % |
  | brutal | 5 % (100) | 50 % (4) | 1–3 % |

  Die bisherigen Zielwerte gelten für KI gegen KI und sind weiter gültig, um Änderungen zu vergleichen. **Für Menschen sind alle Stufen deutlich leichter.** **Vorläufige Richtwerte für das Menschen-Modell** (12/2026, wegen der wenigen echten Partien noch nicht festgelegt): normal ≈ 85 %, schwer wie jetzt (≈ 45 %), brutal ≈ 10 %. Siegquoten immer einheitlich in Prozent angeben, keine Brüche.
- **Gleichmäßigkeit:** Neben der Siegquote die **Spaziergänge** zählen (Mensch gewinnt bis Tag 12; Skript gibt sie aus). Auf schwer: ohne Aufholhilfe 10,2 %, mit Aufholhilfe (Garnison + Stadt) 7,8 % (je 600 Partien; 1,4 Standardfehler, also nur eine Tendenz).

### Was man bei „jeder gegen jeden“ auseinanderhalten muss (gelernt an „Hinterm Berg“, 12/2026)

Ein scheinbarer Vorteil eines Startorts kann drei andere Ursachen haben – erst ausschließen, dann an der Karte drehen:

- **Held:** Starthelden müssen durch die Plätze wandern (der Abt von Seeon gewinnt als Computer 31–46 %). Wandern zwei Dinge im
  selben Takt (z. B. Täler und Helden), misst man wieder nur eines davon – jede Größe braucht ihren eigenen Takt (Fraktion je Partie,
  Held alle 4, Tal alle 16 → Vielfache von 64 Partien).
- **Sitzplatz (Zugreihenfolge):** ohne Tausch der Startorte ist Startort = Sitzplatz. Immer auch „Siege je Sitzplatz“ ausgeben.
  Die KI nahm unter genau gleich guten Zielen stets das erste der Liste (Spieler 1); seit 12/2026 wird ausgelost (`consider` in `aiHeroTurn`).
- **Abfragen statt Mitschreiben:** wer „zuerst“ etwas tut, nicht alle 10 ms abfragen (in der Zeit ziehen oft mehrere Spieler),
  sondern nach jedem Zug festhalten (`aiTurn` umhüllen, siehe `tests/fairness-hb.js`).

Kurze Diagnose statt langer Messung: `battle` umhüllen und Angreifer → Ziel zählen, dazu „wer verliert als Erster seine Stadt“ –
32 Partien zeigten den Fehler sofort (Platz 1 in 56 % der Partien das erste Opfer).

**Das Menschen-Modell taugt nicht für Zeitpunkte.** Auf „Hinterm Berg“ sagte es den Durchbruch am Pass-Boss für Tag 36–38 voraus,
der Spieler war im echten Spiel an Tag 22 durch (bei gleicher Übermacht von gut 3-fach – er baut nur schneller auf). Für Siegquoten
und Vergleiche zwischen Startorten ist es brauchbar, für „wann passiert etwas“ den Spielstand eines echten Spiels ansehen
(Berichte → `kind:'save'` der Partie, `blog` = alle Kämpfe mit Tag und Stärke, `hist[].s` = Stärke je Spieler und Tag).

### Wie ein Mess-Skript gebaut ist

Neue Messungen nach dem Muster von `tests/anschluss.js` bauen:

1. **Partie starten**
   - `A.startWith({diff, map, players:[{ai:true, fac, hero, name}, …]})` legt die Partie an.
   - Danach `UI.sim = true` und `UI.autoplay = true` setzen.
2. **Mitschreiben**
   - Die interessante Funktion umhüllen, z. B. `window.monMood = function(h, m){ const o = orig(h, m); rec.push(…); return o }`.
   - Alle Funktionen sind global, deshalb ersetzt die Zuweisung sie für alle Aufrufer.
   - Am Ende die alte Funktion zurücksetzen.
3. **Laufen lassen**
   - `endTurn()` anstoßen.
   - Warten, bis `G.over` gesetzt ist, ein Tageslimit erreicht ist oder 30 s vergangen sind.
4. **Auswerten**
   - Die Ergebnisse als JSON aus dem Browser holen.
   - In Node zusammenfassen (Anteile, Gruppen nach Woche/Stärke).

## 2. Analysen

### Spielverläufe der Spieler (Berichte)

- **Immer an:** Seit 12/2026 gibt es keinen Schalter mehr (keine personenbezogenen Daten); die Einstellungen zeigen nur einen Hinweis. Alte Einträge `kk_report` in localStorage werden ignoriert.
- **Offline-Partien:** Sie melden sich still beim Server (`autoReport(win, kind, stand)`).
  - Alle Berichte sind gleich aufgebaut (`repMeta(stand, kind, win, extra)`): `kind`, Geräteangaben aus `devInfo()` (`app`, `dev`, `m`, `br`, `os`, `scr`, `v`, `uid`), `gid`, `map`, `day`, `win`, `diff`, `pl` (Name, Computer, Stufe, Fraktion, Team), `ver`, `at`; in der Kampagne zusätzlich `camp`/`cs`/`prog` (am Ende `why`/`sum`). Dazu der ganze Spielstand.
  - `kind:'start'`: beim Spielbeginn (Tag 1).
  - `kind:'ende'`: am Spielende (`win` gesetzt). Ältere Berichte (vor 12/2026) haben hier gar kein `kind`.
  - `kind:'save'`: bei jedem Speichern in einen Speicherplatz (`slot`).
  - `kind:'abort'`: Wird ein neues Spiel begonnen, während im Autosave (`kk_auto`) noch ein unbeendetes Offline-Spiel liegt, geht dessen letzter Stand vorher als Abbruch an den Server. So sieht man aufgegebene Partien (Tag, Lage). Kampagnen-Abbrüche tragen im Stand zusätzlich `kprog` (geschaffte Kapitel, Heldenentwicklung); `meta.nur:1` heißt: zwischen zwei Kapiteln neu begonnen, es gibt nur den Fortschritt, keine Karte (seit 01/2027, für „Verlorene Spiele“).
  - `meta.gid` (8 Hex-Zeichen, `G.gid`, beim Spielbeginn vergeben) verbindet alle Berichte einer Partie. Ältere Partien haben `gid:null`. Ein `start` ohne späteres Ende/`abort` heißt: Partie läuft noch oder die App wurde einfach nicht mehr geöffnet.
  - Der Server behält die letzten 100 000 Einträge (seit 12/2026, vorher 5000; `REP_MAX` in `server/worker.js`, je Eintrag ein eigener Schlüssel `r:<zeit>:…`; bis 12/2026 waren es 300 in einer einzigen Liste). `GET /reports?k=…` liefert die neuesten 1000, `&n=` bis 20000 je Abruf (`REP_PAGE`), `&since=<t>` nur Einträge nach Zeitpunkt `t` (ms), `&until=<t>` nur Einträge davor (zum Blättern); dazu `total`. Berichte schicken ihren Stand seit 12/2026 gzip-gepackt (`statez`, ~10 statt ~130 KB); der Server speichert ihn gepackt und liefert ihn beim Lesen entpackt als `state`. Einzelspiele und Online-Partien schicken auch bei `stadt`/`held` den ganzen Stand.
- **Wer spielt? (ab 12/2026):** `meta.uid` ist eine feste, zufällige Kennung je Gerät/Browser (`playerUid()`, localStorage `kk_uid`, kein Name). Alle Berichte mit derselben `uid` stammen vom selben Spieler. Sie steht in jedem Bericht (auch Speichern, Messungen `quota`) und in den Online-Geräteangaben `devs`.
- **Welche Kennung gehört welchem Tester?** Steht nicht im Repo (öffentlich), sondern in der Umgebungsvariable `TESTER` der Cloud-Umgebung (`echo "$TESTER"`; Form `kennung=Name, Gerät; …`). Namen der Tester nie ins Repo, in Commits oder in Berichte an den Server schreiben – in Auswertungen für den Spieler dürfen sie stehen. Neue Zuordnungen nennt der Spieler; dann die Variable über die Umgebungs-Einstellungen ergänzen (ganzen Wert neu setzen). Fehlt die Variable, den Spieler fragen.
- **Gerät des Spielers selbst (Projektinhaber, Stand 12/2026):** Samsung Galaxy S21 Ultra (`m:'SM-G998B'`, `scr:'412x915@3.5'`, Chrome, `dev:'android'`). Darauf laufen zwei Kennungen, weil App und Browser getrennten Speicher haben:
  - `uid:'cfkj33y3mf'` = installierte App (`app:true`) auf der Live-Adresse – sicher seins (die Hinterm-Berg-Partie `gid 9837e62a`, die er zur Auswertung genannt hat).
  - `uid:'bhozkk3c9a'` = Chrome ohne Installation (`app:false`) = seine Vorschau (vom Spieler bestätigt, 12/2026), viele Zwischenversionen und Kampagnen-Tests.
  - **Die Vorschau-Adresse nutzt nur er.** Jeder Bericht, dessen `ver` nur auf `develop` gebaut wurde (nie auf `main`), stammt also von ihm – egal von welchem Gerät. Prüfen: `ver` gegen die Commits der Workflow-Läufe halten (`gh api "repos/sarn0ld/heroes-of-chiemgau/actions/runs?branch=main&per_page=100"` bzw. `branch=develop`, jeweils `head_sha[0:7]`).
  - **Sein zweites Testgerät ist das iPhone mit iOS 16.7** (`scr:'375x812@3'`, Safari 16.6; vom Spieler bestätigt, 12/2026 – das iPhone X aus `CLAUDE.md`): `uid:'265zohaded'` = installierte App, `uid:'mynppp8udn'` = dasselbe Gerät in Safari, `uid:'ecor1besw9'` = dasselbe Gerät als installierte App der Vorschau (nur Vorschau-Versionen, 12/2026). Das andere iPhone (`uid:'wvkt9xxkxe'`, iOS 18.7, Safari 26) gehört einem Mitspieler.
  - Ältere Berichte des Samsung-Modells ohne `uid` (vor 12/2026) gehören vermutlich ebenfalls dazu. In Auswertungen „wie spielen die Spieler“ diese Kennungen getrennt ausweisen oder weglassen: er testet viel und bricht Partien ab. Mitspieler sind bisher das iPhone mit iOS 18.7 (`uid:'wvkt9xxkxe'`) und das Pixel 8 (`uid:'frsvh22ght'`).
- **Kampagne:** Berichte einer Mission tragen `meta.camp` (`<kampagne>:<mission>`, Mission ab 0), `meta.cs` (genauer Missionsstand: `fired` = ausgelöste Ereignisse, `goal` = offene Ziele, `done` = erreichte Ziele) und `meta.prog` (geschaffte Kapitel `done` und Stufe je Held `lv`).
  - `kind:'start'` beim Missionsstart, `kind:'camp:<ereignis>'` bei **jedem** ausgelösten Ereignis der Mission (seit 12/2026 auch Briefe, Wächter-Begegnungen, einzelne Wipfel – vorher nur bei neuen oder erreichten Zielen), `kind:'camp:wipfel'`, wenn ein Wipfel durch einen Kampf den Besitzer wechselt, `kind:'ende'` am Missionsende (`win` = Index des Siegers), `kind:'abort'` mit dem letzten Stand, wenn eine unbeendete Mission neu gestartet oder durch ein anderes Kapitel ersetzt wird (`campAbortReport`, seit 12/2026; vorher ging dieser Stand verloren).
  - Gibt es Glückswipfel im Spiel, trägt jeder Kampagnenbericht `wf` (Wipfel der Menschen) und `wfai` (Wipfel der Computer).
  - Wendepunkte (seit 12/2026): `kind:'camp:held'`, wenn ein eigener Held geschlagen wird (`held`, `how` = fall/flee/surrender, `by` = Sieger oder `monster`/`town`), `kind:'camp:stadt'`, wenn eine Stadt zu oder von einem Menschen wechselt (`stadt`, `von`/`an` = Spielerindex, -1 neutral, `held`; Stand vor der Übergabe). „Kampagne neu beginnen“ meldet eine laufende Mission ebenfalls als `abort`.
  - **Wie die Mission endete** (nur im Endbericht): `meta.why` = `Ziel erreicht: <ereignis>`, `Gegner ausgeschaltet`, `Zeitlimit`, `alle Helden und Städte verloren` oder `Ereignis: <ereignis>`; `meta.win` = Index des Siegers (auch bei Niederlage gesetzt: dann der Computer). `meta.sum` = `str` (Stärke je Spieler am Ende), `kw`/`kl` (eigene Kämpfe gewonnen/verloren), `last` (letzte drei eigene Kämpfe: `[Tag, Seite A, Seite B, gewonnen 1/0, [Stärke A vorher, nachher, B vorher, nachher]]`). Den ganzen Verlauf liefern Stand → `hist` (Stärke und Gold je Tag) und `blog` (jeder Kampf).
  - Überblick je Spieler: `curl -s ".../reports?k=$REPORT_KEY" | python3 -c "import json,sys;[print(r['meta'].get('uid'),r['meta'].get('camp'),r['meta'].get('kind'),r['meta'].get('day'),r['meta'].get('win')) for r in json.load(sys.stdin) if r['meta'].get('camp')]"`
- **Online-Partien:** Der Server trägt sie beim Anlegen selbst ein (`kind:'online'`).
  - Mit jedem Zug kommt das Gerät je Platz mit (`devs`, gleiche Felder wie `devInfo()`, also auch `uid`). Seit 12/2026 schickt der Anlegende sein Gerät schon beim Anlegen mit: der Eintrag `kind:'online'` trägt dann `devInfo()`-Felder (auch `uid`), `map`, `ver` und je Platz `f`/`team`/`diff`; ältere Einträge nur Namen.
  - Der Server merkt sich je Platz nur das **zuletzt** benutzte Gerät. Deshalb melden sich Online-Partien seit 12/2026 zusätzlich wie Einzelspiele: jedes Gerät schickt nach seinem ersten eigenen Zug einmal `kind:'start'` und beim Spielende einmal `kind:'ende'` (mit `uid`, `online` = Partie, `slot` = Platz, `gid` = Partie-Id; Stand ohne Zugangsschlüssel; doppelt verhindert `kk_onrep_<id>`). So lassen sich Online- und Offline-Partien einheitlich nach `uid` zählen.
  - Außerdem (online wie im Einzelspiel, seit 12/2026): `kind:'stadt'`, wenn eine Stadt zu oder von einem Menschen wechselt, und `kind:'held'`, wenn ein menschlicher Held geschlagen wird – gleiche Felder wie `camp:stadt`/`camp:held`, mit ganzem Stand (gepackt). Entfernt jemand eine Online-Partie aus seiner Liste, kommt `kind:'abort'` mit `del:1`, `online`, `slot`, `day` (ohne Stand; die Partie selbst liest man über `/games/<id>?k=`).
  - Bei `ende` und `abort` hat jetzt jede Partie (nicht nur die Kampagne) `sum`: Stärke je Spieler (`str`), Kämpfe mit Menschenbeteiligung gewonnen/verloren (`kw`/`kl`, nur offline – online gibt es kein Kampfprotokoll) und die letzten drei Kämpfe (`last`).
- **Gold richtig einordnen:** Ein paar tausend Gold sind nicht viel. Ein Gebäude und einmal Anheuern kosten zusammen schon etwa 10 000. Hat der Computer 3 000–10 000 Gold übrig, ist das kein „Horten“ und kein Fehler; erst deutlich darüber lohnt es sich, nach ungenutztem Geld zu fragen.
- **Felder richtig lesen:**
  - `meta.win` ist der **Index des Siegers** in `meta.pl` (nicht „Mensch hat gewonnen“). `win:0` heißt also: Spieler 0 hat gewonnen, meist der Mensch; `win:1` heißt: der Computer auf Platz 1 hat gewonnen. `null` bei Speicherständen (`kind:'save'`).
  - Gegenprobe im Stand: `players[i].out===true` für die Verlierer.
  - Fraktion je Spieler: `meta.pl[i].f` (bzw. `players[i].f` im Stand): `kingdom` = Königreich, `covenant` = Grabesbund, `stronghold` = Horde. **In jeder Auswertung von Einzel- und Online-Spielen die Fraktionen aller Teilnehmer mit angeben – immer mit den Namen aus dem Spiel, nie mit den internen Schlüsseln.** In der Kampagne (`meta.camp`) Fraktion und Schwierigkeit (`diff`) nicht erwähnen: beides legt das Kapitel fest, der Spieler wählt es nicht (Wunsch des Spielers, 12/2026).
  - Gerät: `meta.m` (Modell), `br`, `os`, `scr`. Chrome meldet als System immer „Android 10“ – das sagt nichts.
  - Im Stand: `hist[d].h` = je Held `[id, besitzer, feld]` (Feld = y*W+x), `hist[d].s` = Stärke je Spieler, `hist[d].g` = Gold je Spieler am Tagesende (ab 12/2026), `hist[d].o` = Besitzer der Objekte aus `histO` (zuerst die Städte), `blog` = Kämpfe (`w:0` = Angreifer gewinnt), `evlog` = gefallene Helden und ausgeschiedene Spieler.
- Liste und einzelne Partie abrufen:
  ```bash
  curl "https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/reports?k=$REPORT_KEY"
  curl "https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/games/<id>?k=$REPORT_KEY"
  ```
- **Schlüssel:** `REPORT_KEY` liegt nur als Umgebungsvariable in den Einstellungen der Cloud-Umgebung.
  - Er steht nie im Repo, in Commits oder Dateien.
  - Fehlt er, den Spieler bitten, ihn dort einzutragen.
- **Datenschutz:** Spielstände von Freunden bleiben auf unserem Server. Sie werden nicht an andere Dienste oder KIs weitergegeben (auch nicht an Codex).

### Fehlersuche mit einem Spielstand

1. **Code holen:** Der Spieler wählt im Menü „Spielstand zur Fehlersuche senden“ und bekommt einen Code `id-token`.
   - Der Spielername enthält die App-Version (`debug <version>`).
   - Die Version lässt sich in den Einstellungen antippen, dann wird sie kopiert.
2. **Stand abrufen:**
   ```bash
   curl "https://heroes-of-chiemgau.heroes-of-chiemgau.workers.dev/games/<id>?t=<token>"
   ```
3. **Stand nachstellen:** Im Browser (Playwright) `localStorage.setItem('kk_auto', <stand>)` setzen, dann `A.resume()`.
   - Danach lässt sich die Situation Schritt für Schritt nachspielen.
4. **Kampfprotokoll lesen:** `G.blog` (nur offline).
   - Pro Kampf stehen dort Tag, Ort, Seiten, Sieger und die Stärke beider Seiten vorher und nachher.
   - Damit lässt sich jede Niederlage nachvollziehen.
5. **Rückblick ansehen:** `G.hist` enthält Positionen, Besitzer und Stärke je Tag.

### Bildschirmfotos zum Prüfen

- Das Spiel wird **zuerst im Handy-Format** geprüft, in Playwright mit `devices['iPhone 13']` oder `devices['Pixel 7']`.
- Lokaler Webserver: `python3 -m http.server 8000` im Ordner `heroes-of-chiemgau/`.
- Für Vergleichsbilder (jetzt / neu je Einheit) setzt ein kleines Pillow-Skript die Bilder nebeneinander, mit Beschriftung darunter.

## 3. Bilder mit Codex (ChatGPT)

### Wie der Zugriff eingerichtet wurde

Codex ist das Kommandozeilen-Werkzeug von OpenAI. Es läuft mit dem **ChatGPT-Konto des Spielers**, Bilder verbrauchen dessen Kontingent.

1. **Installieren** (im Cloud-Container):
   ```bash
   npm install -g @openai/codex
   ```
2. **Anmeldung starten** (Claude, im Hintergrund, damit der Befehl weiterläuft):
   ```bash
   codex login > codex-login.log 2>&1 &
   ```
   - Codex startet im Container einen kleinen Empfangs-Server auf `localhost:1455`.
   - Ins Log schreibt Codex eine Anmelde-URL (`https://auth.openai.com/…`).
   - Claude gibt diese URL an den Spieler weiter – **sofort, als anklickbaren Link und als letzte Nachricht der Antwort** (dazu einmal als Text zum Kopieren).
     Zwischentexte während laufender Arbeit gehen leicht unter; der Spieler musste 12/2026 nachfragen.
   - **In dieser Zeit nichts anderes tun:** nach dem Link die Antwort beenden und auf die Callback-URL warten. Die Anmeldung läuft schnell ab
     (Anmelde-URL und der einmalige Code gelten nur wenige Minuten). Andere Arbeit erst danach beginnen oder vorher in einen Hintergrundauftrag geben.
   - Kommt die Callback-URL, sie **als Erstes** mit `curl` aufrufen (vor allem anderen), dann mit `codex login status` prüfen.
3. **Spieler meldet sich an und schickt die Callback-URL zurück:**
   - Der Spieler öffnet die URL auf Handy oder PC und meldet sich bei ChatGPT an.
   - Danach leitet der Browser auf `http://localhost:1455/auth/callback?code=…` weiter. Die Seite lädt dort nicht, weil `localhost` auf dem Gerät des Spielers liegt, nicht im Container. Das ist gewollt.
   - Der Spieler kopiert diese komplette Adresse aus der Adresszeile und schickt sie Claude.
   - Claude ruft sie im Container auf: `curl "<callback-url>"`. Damit kommt sie beim wartenden `codex login` an, und Codex holt sich selbst das Token.
   - Die Callback-URL gilt nur einmal und nur kurz. Sie wird nirgends gespeichert. Das Passwort geht nie über Claude.
   - Ist die Zeit abgelaufen, `codex login` neu starten und mit einer frischen URL wiederholen.
4. **Wo die Anmeldung liegt:** Die Anmeldedaten liegen danach nur im Container unter `~/.codex/auth.json`.
   - Sie kommen nie ins Repo.
   - Wird der Container neu aufgesetzt (neue Sitzung), müssen Schritt 1 bis 3 wiederholt werden.
5. **Kontingent:** Bilder verbrauchen das Codex-Kontingent etwa 3- bis 5-mal schneller als Textanfragen.
   - Bei sehr vielen Bildern kann ein Plus-Abo an sein Limit kommen.

### Wie Bilder erzeugt werden

- **Aufruf:**
  ```bash
  codex exec --skip-git-repo-check --image vorlage1.png --image vorlage2.png -- "Auftrag …" < /dev/null > auftrag.log 2>&1 &
  ```
  - Mehrere Aufträge laufen parallel im Hintergrund.
  - `< /dev/null` verhindert, dass Codex auf Eingaben wartet.
  - Fertig ist ein Auftrag, wenn kein `codex exec` mehr läuft (`pgrep -fc "codex exec"`).
- **Ausgabe:**
  - Codex läuft schreibgeschützt und kann nicht ins Projekt schreiben.
  - Die PNGs landen unter `~/.codex/generated_images/<sitzung>/exec-….png`.
  - Codex nennt die Pfade am Ende des Logs. Darum im Auftrag immer verlangen: „Nenne am Ende die PNG-Pfade im Format NAME: PFAD“.
- **Stil:** Die Vorgaben stehen in `BILDER.md` und `tools/codex-bilder-prompt.md`.
  - Figuren blicken nach rechts.
  - Hintergrund transparent, quadratisch, keine Schrift.
  - „anatomisch korrekt“ ausdrücklich verlangen (sonst verdrehte Arme).
- **Bewährte Techniken:**
  - **Stil + Form:** Zwei Vorlagen mitgeben.
    - Das erste Bild liefert Malstil, Farben und Ausrüstung (das bisherige Bild).
    - Das zweite liefert Haltung und Umriss (z. B. ein Entwurf oder eine andere Einheit wie der Armbrustschütze).
    - So entstehen neue Posen im gleichen Stil.
  - **Bearbeiten:** Das bisherige Bild mitgeben und nur eine Änderung verlangen, z. B. „die Axt brennt“ oder „keine Ketten/Schädel“.
  - **Vergleich vor dem Einbau:** Erst ein Vergleichsbild (jetzt / neu) zeigen. Eingebaut wird nur, was der Spieler freigibt.
- **Skripte:** `python3 tools/bild-vergleich.py <aus.png> einheiten NAME=PFAD.png …` erzeugt das Vergleichsbild, `python3 tools/bild-einbau.py einheiten NAME=PFAD.png …` baut die Bilder ein.
- **Einbauen** (Pillow):
  1. Fast durchsichtige Pixel entfernen.
  2. Auf den Inhalt zuschneiden.
  3. In 512×512 einpassen, mittig, Füße 6 px über dem Rand.
  4. Als WebP speichern: Symbole 256 px, Stadtbilder Qualität 72.
  - Danach bei Bedarf die Kampfgröße `sz` in `U` anpassen und mit `tools/kampf-groessen.js` prüfen.
  - Die Behausungen in der Stadt staffeln die Bilder automatisch nach `sz`.
- **Aktualisieren auf den Geräten:**
  - `tools/seite-bauen.sh` schreibt beim Veröffentlichen eine Prüfsumme je Bild in die Seite (`IMG_H`).
  - Die Bildadressen lauten dann `….webp?h=<prüfsumme>`.
  - Geänderte Bilder werden so sofort neu geladen, unveränderte kommen weiter aus dem Speicher.

## 4. Veröffentlichen und überwachen (GitHub Actions)

Veröffentlicht wird seit 12/2026 über GitHub (`.github/workflows/spiel-veroeffentlichen.yml`): Tests, dann Cloudflare Pages (GitHub Pages ist seit 12/2026 abgeschaltet). GitLab ist nur noch Sicherung ohne Pipeline. Die Regeln stehen in `CLAUDE.md` („Veröffentlichen“).

1. **Vor dem Push:** beide Remotes holen und auf den neuesten Stand setzen (Befehle in `CLAUDE.md`).
2. **Veröffentlichen:** `git push https://github.com/sarn0ld/heroes-of-chiemgau.git develop:main` (Zwischenstände vorher auf `develop`, Vorschau unter https://develop.heroes-of-chiemgau.pages.dev). Die Sicherung nach GitLab macht der Workflow `gitlab-sicherung.yml` selbst. Danach mit `git ls-remote` prüfen, dass der Commit angekommen ist.
   - Die Meldung „push negotiation failed; proceeding anyway“ ist harmlos.
3. **Warten, ohne zu blockieren:** `gh run list --repo sarn0ld/heroes-of-chiemgau --limit 1` liefert die Lauf-ID, `gh run watch <id> --repo … --exit-status` im Hintergrund wartet auf das Ende.
4. **Grün:** Erst „live“ melden, wenn https://heroes-of-chiemgau.pages.dev die neue `APP_VER` liefert (`curl -s "<adresse>?v=$(date +%s)" | grep -o "const APP_VER='[0-9a-f]*'"`). Der Job `cloudflare` prüft selbst (`tools/live-pruefen.js`) die eindeutige Adresse der Veröffentlichung; die Hauptadresse zieht manchmal 1–2 Minuten nach.
5. **Rot:** `gh run view <id> --repo … --log-failed` zeigt, welcher Test fehlgeschlagen ist. Test lokal wiederholen (`node tests/run.js "<teil des namens>"`), bei echtem Fehler beheben und neu pushen, sonst nur die fehlgeschlagenen Jobs neu starten (`gh run rerun <id> --failed`).
6. **Zurücknehmen:** laufenden Lauf abbrechen: `gh run cancel <id> --repo …`.

## 5. Was nur im Container liegt (geht bei einer neuen Sitzung verloren)

- **Codex-Anmeldung** (`~/.codex/auth.json`): Neu anmelden wie oben beschrieben (Anmelde-URL hin, Callback-URL zurück).
- **Cloudflare-Anmeldung** für `npx wrangler deploy` (`~/.config/.wrangler`).
  - Neu anmelden mit `npx wrangler login`, genauso wie bei Codex: Anmelde-URL an den Spieler geben, er schickt die Callback-URL (`http://localhost:8976/…`) zurück, Claude ruft sie mit `curl` im Container auf. Siehe auch `server/README.md`.
  - Die Geheimnisse des Servers (`REPORT_KEY`, VAPID-Schlüssel) liegen bei Cloudflare und bleiben erhalten.
- **Originale der Codex-Bilder:** Das sind PNGs in 1254 px unter `~/.codex/generated_images/`.
  - Im Repo liegen nur die verkleinerten WebP (512 px).
  - Die Originale werden bewusst nicht gesichert (Entscheidung des Spielers). Wer ein Bild später neu zuschneiden oder als Vorlage nehmen will, nimmt das WebP aus `img/`. Als Vorlage für Codex reicht das.


## Grafik wie am Handy messen (12/2026)

`node tools/gpu-messung.js 3 [datei]` startet Chromium mit GPU-Prozess über SwiftShader (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-gpu-rasterization`, `channel:'chromium'`, in dieser Umgebung zusätzlich `CHROMIUM_KEEP_GL_SWITCHES=1`, sonst entfernt der Wrapper die Schalter). Ohne das zeichnet das Test-Chromium alles in Software, und die Hänger vom Handy sind nicht zu sehen. Ablauf mit fester Zufallssaat: Start (mit Schieben), Laufen (Held durch Nebel), Schieben (90 Bilder), Zoomen. Ausgabe je Abschnitt: lange Bilder > 50 ms, längstes, Spielcode darin und „Blockade“ (Zeit, die der Hauptthread nach dem Bild auf die GPU wartet – Chromes Canvas-Bremse). Zum Vergleich eine alte Fassung angeben: `git show <commit>:heroes-of-chiemgau/index.html > /tmp/alt.html`.

Gemessen 12/2026 (2 Läufe, Median), vor/nach „Minikarte nur bei offenem Seitenmenü“: Start 26/15 lange Bilder (Blockade 3261/103 ms), Laufen 16/14 (2608/37 ms), Schieben 25/0 (1767/37 ms), Zoomen 17/5 (1033/29 ms). Übrige lange Bilder bei Start, Laufen und Zoomen sind echte GPU-Arbeit von SwiftShader (Hauptthread frei); wie viel davon am Gerät bleibt, zeigt das Grafik-Protokoll (Feld 10 = Blockade).

Einzelmessung der Verbesserungen dieser Sitzung (12/2026, `tools/gpu-messung.js`, je 3–5 Läufe, Median, je eine Verbesserung abgeschaltet; lange Bilder Start/Laufen/Schieben/Zoomen): aktuell 9–10/13/0/4. Ohne Minikarten-Fix 23/16/26/19 (Blockade 1,3–2,7 s je Abschnitt) – der große Brocken. Ohne Nebel-/Objektflicken Laufen 18 statt 13 (2,9 statt 2,1 s). Ohne Kachel-Werkstatt, ohne halbscharfe erste Kacheln, ohne Umrechnen nach dem Zoomen, ohne Wiederverwendung schärferer Kacheln: im Rauschen (hier rechnen SwiftShader und Werkstatt auf denselben 4 Kernen; die Werkstatt senkt aber den Spielcode in langen Bildern beim Start von ~100 auf ~35 ms). Diese wirken vor allem auf „Texturen schneller da“ und „Schieben gleich nach dem Zoomen“ (früher mit CPU-Drosselung gemessen), was dieser Ablauf nicht erfasst. Erster Lauf einer Reihe ist kalt (Startwerte schlechter) – Reihenfolge mischen.

## Kachelzeit in der Werkstatt messen (12/2026)

`node tools/kachel-profil.js [maßstab=2] [datei=index.html]` baut wie das Spiel einen Worker aus `wkSrc()`, malt je Karte (Zufallskarte 84, Haberer & Habsburger) 36 Kacheln viermal und nennt die Zeit je Kachel: „kalt“ (erster Durchgang, Texturen und Übergangsstücke entstehen) und „warm“ (bester der drei weiteren). Dazu je eine Fassung ohne Grundtextur, Übergänge, Bäume/Berge, Wege, Abdunkeln – der Unterschied zu „ganz“ ist der Anteil dieses Teils. Etwa 15 s je Karte. Alten Stand vergleichen: `git show <commit>:heroes-of-chiemgau/index.html > index-alt.html` und als Datei angeben (danach wieder löschen). Gemessen wird ohne Apple-Kennung, also Werkstatt auf dem Prozessor wie am Android-Handy; am iPhone malt sie auf der Grafikkarte, dort ist Skalieren billiger und der Gewinn kleiner.

Gemessen 12/2026 (Maßstab 2 = Handy bei Zoom 1, warm, je Kachel):

| Stand | Zufallskarte 84 | Haberer & Habsburger |
|---|---|---|
| Speicher der Übergangsstücke 1,2 Mio. Pixel (alt) | etwa 20 ms | etwa 12 ms |
| Stücke zugeschnitten, Speicher 2,5/4 Mio. | 8,3–9,5 ms | 9,0–9,6 ms |
| dazu Grundtextur ohne Zugabe, Bäume/Berge auf ganzen Pixeln, nur Felder auf der Fläche | 4,2 ms | 4,2 ms |

Anteile danach (Zufallskarte): Grundtextur etwa 1,5 ms, Übergänge 0,7, Wege 0,4–0,9, Bäume/Berge 0,3, Abdunkeln 0,15, Zeichenfläche und Übergabe 0,5. Kalt bleiben etwa 8–10 ms, davon rund 5 ms für den Bau der Übergangsstücke. Probiert und ohne Wirkung: Wege nur in Kacheln mit Wegen, Wegstriche zu einem Pfad bündeln. Offene Ideen: vorbereitete Masken für die Übergangsstücke (schnelleres erstes Malen, kostet Speicher); nach dem Hineinzoomen alte Kacheln früher aufräumen (Spitze 71 MB bei 40 MB Grenze – das bestimmt den Wert des Speicherwächters).

## Grafik-Protokoll: Zeit nach einem Tipp (12/2026)

In den Protokollen vom Galaxy blieben nach den schnelleren Kacheln lange Bildabstände (um 100 ms) übrig, mit fast keiner Arbeit im Bild und ohne Blockade – meist direkt nach einem Tipp oder nach einem Schritt des Helden. Das Protokoll hält deshalb jetzt auch fest, was außerhalb der Bilder läuft (`perfLausch`): `speichern`, `wegsuche`, `seitenmenue`, `werkstattAnkunft` (Dauer ab 4 ms), `tippDauer` (eigene Behandlung von pointerdown/pointerup/click ab 8 ms, mit Ziel), `langeAufgabe` (Browser, ab 50 ms) und `eingabe` (Wartezeit, Behandlung, Zeit bis zum nächsten Bild; ab 64 ms) – die letzten beiden nur in Chrome. `info` nennt jetzt auch Kartengröße (`W`, `H`) und Spielerzahl (`pl`).

Verdacht (am Rechner mit 4-facher Drosselung gemessen, `autoSave` läuft nach jeder Bewegung und nach jeder Aktion): Spielstand 182 KB (Zufall 84, 6 Spieler) → 29 ms; 649 KB (Gigantisch, 10 Spieler) → 94 ms, davon Packen 63 ms und `stateStr` 26 ms; Haberer & Habsburger 24 ms. Wegsuche 1–4 ms, Nebelbild 5–11 ms. Noch nicht am Gerät bestätigt.

Am Galaxy bestätigt (Protokoll 12/2026, gigantische Karte, 10 Spieler): `speichern` 64 und 75 ms, `wegsuche` 13–21 ms (beim Heldenwechsel teils doppelt), Tipp auf „Held“ 20–42 ms (einmal 111 ms mit Speichern), „Stadt“ 13–24 ms, „Menü“ 54 ms; vom Tipp bis zum geänderten Bild 72–272 ms. Sichtbares Ruckeln war das nicht.

Danach gebaut: Speichern im Hintergrund (`autoSaveSpaeter`) und Wegsuche nur einmal je Aufruf. Am Rechner mit 4-facher Drosselung, Zeit im Hauptstrang je Speichern: Haberer & Habsburger 25,8 → 6,4 ms, Zufall 84 33,4 → 8,3 ms, Gigantisch 96,8 → 33,6 ms (übrig bleibt das Umwandeln in Text); doppelte Wegsuche auf Gigantisch 4,8 → 2,1 ms.

