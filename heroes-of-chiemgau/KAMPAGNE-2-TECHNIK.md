# Kampagne 2 „Die Raben vom Untersberg“ – technischer Umsetzungsplan

Stand 21.12.2026. Inhalt und Geschichte: `KAMPAGNE-2-PLAN.md` (gültig), Texte: `entwuerfe/kampagne2-dialoge/GEWAEHLT.md` (Rollentausch Leo/Lina eingearbeitet).
Dieses Dokument sagt, **wie** gebaut wird und was schon steht. Gegenstück zur ersten Kampagne: `KAMPAGNE-TECHNIK.md`.

## 1. Grundsätze

- **Die erste Kampagne, das Tutorial, freies Spiel und Online merken nichts.** Alles Neue hängt an neuen Feldern der Missionsdaten oder an `G.camp.c==='raben'`;
  bestehende Felder behalten ihr Verhalten. Wächter: `CAMP_FP` (Karten der ersten Kampagne) und die vorhandenen Kampagnen-/Tutorial-Tests bleiben unverändert grün.
- **Gleiche Maschine wie bisher:** `CAMP.raben` in derselben Form wie `CAMP.maibaum` (`ms[]` mit `pl`, `ev`, `goals`, `h`, `towns`, `add`, `set` …), aufgebaut von
  `campBuild` → `campSetup`, Ereignisse über `campEv`/`campMatch`, Dialoge über `campSay`, Fortschritt in `kk_camp` (`c.raben`), Stand in `kk_cs_raben`.
- **KI:** Umweg und Zielabsprache (`aiSmart`) gelten automatisch (nur `maibaum` und `tut` stehen in `AI_UMWEG_OHNE`).
- **Sichtbarkeit:** `CAMP.raben.hid` – die Kampagne erscheint im Menü nur auf der Vorschau und lokal (`campSichtbar(c)`), bis der Spieler sie freigibt.
  Unfertige Kapitel tragen `todo:1` (im Menü „folgt“, nicht startbar).
- Arbeit auf dem Sitzungs-Zweig; nach `develop` erst spielbare, gemessene Kapitel.

## 2. Was sich am Gerüst ändert (einmalig)

| Stelle | Änderung |
|---|---|
| `campBuild` | Karte je Mission: `genWorld({map:M.map\|\|'hh',…})`. `bgl` baut `bglStart` schon nach `town` der Spieler auf. Zuschnitt `rect` und fester Saatwert wie bisher. `campUnpack` baut über `campBuild` und bekommt die Karte damit von selbst. |
| Hauptmenü | Knopf „Kampagne“ öffnet bei mehr als einer sichtbaren Kampagne eine Auswahl (`campListe`), sonst wie bisher direkt die Maibäume. Untertitel zeigt die laufende Kampagne. |
| Kapitelnamen | `CAMP_ROM[i]` → `campKap(c,i)`: je Kampagne eigene Liste (`rom:['Prolog','I',…,'VII']`), Text „Prolog“ statt „Kapitel Prolog“. Bilder der Kapitelliste je Kampagne (`pic`), sonst `CAMP_PIC`. |
| Taverne | In der neuen Kampagne bietet die Taverne nur Helden der eigenen Art an, keine Figuren der Geschichte (`cast`); für Bergelfen-Spieler eine eigene Namensliste je Mission (`tav`), sonst fremde Helden mit Elfenheer. |
| Heldinnen | `FAC.elves.names`: Beschreibung von Leo (Rabenzauberin) und Lina (Diplomatin) neu – daraus entstehen Titel und Eigenheiten (`perksOf`). Porträts `leo_i` → `img/helden/leo.webp`, `lina_w` → `img/helden/lina.webp`. |
| Berichte | `meta.camp='raben:<m>'` entsteht von selbst. Wolpi: `KAP_C='maibaum'` in `telegram-bot/worker.mjs` verallgemeinern und `daten-bauen.js` laufen lassen – erst zur Veröffentlichung. |

## 3. Neue Bausteine der Missionsdaten

Alle zusätzlich; ohne das Feld passiert nichts.

| Baustein | Feld | Wofür | Umsetzung |
|---|---|---|---|
| Gelände malen | `terr:[[x0,y0,x1,y1,'forest'],…]` (Weltkoordinaten, vor `add`) | Bannwald (I), Lichtungen | in `campSetup` vor den Objekten; Objekte bleiben begehbar (`fixReach`) |
| Ereignis „Mine erobert“ | `on:'mine'`, Filter `kind`, `obj`, `count` (so viele verschiedene besetzt), `each:1` (je Objekt einmal) | a8, a9 (I); Zähler der Wette (III) | Aufruf in `interact` → `case 'mine'`; Zählung in `G.camp.vars.cap` |
| Wald wird Wiese | Aktion `fell:r` am Ereignis | I | Wald im Umkreis r des Objekts wird Wiese; Liste in `G.camp.vars.fell`; `campUnpack` spielt sie nach dem Neuaufbau wieder ein (Kampagnenstände speichern kein Gelände); Kacheln und Wegsuche verwerfen |
| Ziel „alles gleichzeitig halten“ | `on:'hold'`, `objs:[Namen]` oder `kind` | Sieg in I | geprüft nach jeder Eroberung und am Tagesbeginn |
| Zähler im Zieltext | `{n:<variable>}` in `goals`, Variablen in `G.camp.vars` | I (x/6), III (Zuzanne/Fenja) | `campGoalFill` ergänzen; die Wipfel-Sonderfälle bleiben |
| Quest-Gegenstände | `ART` mit `q:1` (wie die Wipfel) + `on:'have'` | Prolog (Gamsbart, Enzianwurzel, Marmorsplitter) | vorhanden; `q`-Artefakte werden nie ausgelost |
| Nachschub im Lauf der Mission | Aktion `add:[…]`, `h:[…]` am Ereignis (gleiche Form wie in der Mission) | Elfentrupps (I), Heer der Gräfin (II), Pässe (VI), Arne und Stefan an Tag 2 (VII) | Einfüge-Schleifen aus `campSetup` in `campAddObj`/`campAddHero` herausziehen und wiederverwenden |
| Ziel „n Städte“ | `on:'towns'`, `n:5` | V | geprüft nach jeder Stadteroberung |
| Held darf nicht fallen | `must:['David','Julebär']` | V, VI, Prolog | in `campCheckEnd` |
| Kein Anwerben | `towns.<x>.noHire` (vorhanden) bzw. Spieler ohne Stadt | Prolog, V, VI | vorhanden |
| Zauber als Belohnung | Aktion `learn:['wurzel']` (alle Helden des Spielers aus `use`/`dev`) | VI | beide Helden lernen (Wunsch des Spielers) |
| Zauber aus der Gilde nehmen | `noSpells:['wurzel','rabenruf','schlaf']` je Kampagne | II–V | in `campSetup` die Gildenzauber der Elfenorte ersetzen |
| Verbündete Kreaturen | `pals` (vorhanden) | Raben bei Lina (II), Sagentiere bei Julebär (VI) | vorhanden |
| Sechs eigene Helden | `h` mit `owner:0` | VII | die Grenze von fünf gilt nur fürs Anwerben |
| Kaiser steht wieder auf | `kaiser:{hero:'Der Kaiser',seq:['wurzel','rabenruf','schlaf']}` | VII | Kampfregel nur für diesen Helden: gefallene Trupps stehen zu Rundenbeginn wieder auf, bis die drei Zauber in Reihenfolge im selben Kampf auf ihn gewirkt sind; dann endet der Kampf als Sieg (`campEv('kaiser')`). Verbündete Computer greifen ihn nicht an. Das Menschen-Modell der Messung muss die drei Zauber wirken. |
| Erzähler | Dialogschritt `s:'Der Knappe'` mit Porträt, Rabenzahl `raben` je Kapitel auf der Kapitelseite | alle | Bild fehlt noch |
| Freischaltung der Bergelfen | `FAC.elves.hid` entfällt, wenn `kk_camp.c.raben` das letzte Kapitel enthält | nach VII | online: Server-Positivliste `okServer` und alte Clients beachten – eigener Schritt mit Test in `tests/server.js` |

## 4. Kapitel und was sie brauchen

| Kapitel | Karte | Neue Bausteine | Stand |
|---|---|---|---|
| I Holz für die Gräfin | `hh`, Ausschnitt Ruhpolding–Bad Reichenhall | `terr`, `on:'mine'`, `fell`, `on:'hold'`, Zähler | siehe 6 |
| Prolog Drei Zutaten | `bgl` Süden | drei `q`-Artefakte, `must` | offen |
| II Lina und der Holzfäller | `bgl` Mitte/Westen | `pals` Raben, Zeitlimit mit `lateSay`, Heer per `h` am Ereignis, Julis Entwicklung aus I für den Computer | offen |
| III Die Wette | `bgl` Westen/Süden | zwei Zähler, Ereignis ab dem fünften Sägewerk weckt das Hauptheer (`wake`) | offen |
| IV Der Bart des Kaisers | `bgl` Norden/Osten | zwei Ziele nacheinander (vorhanden), Wächterin Loni (`stay`, `meet`) | offen |
| V Der Kaiser räumt auf | `bgl` ganz | `on:'towns'`, `must`, kein Anwerben | offen |
| VI Davids Lehre | `bgl` Süden | `learn`, Wochenereignisse mit `add`, `must`, `pals` | offen |
| VII Die Schlacht am Birnbaum | `bgl` ganz | sechs Helden, zwei verbündete Computerparteien, `kaiser`, Epilog | offen |

## 5. Tests und Messung

- `tests/run.js`, neue Gruppe `raben:` – je Kapitel: Aufbau (Fingerabdruck `CAMP_FP2`), Ziele erreichbar, jedes Ereignis feuert, Laden stellt geändertes Gelände wieder her,
  alle Dialoge am kleinen iPhone ohne Überlappung (wie der vorhandene Dialogtest, über `CAMP.raben`).
- Wächter: erste Kampagne und Tutorial unverändert (`CAMP_FP`, vorhandene Tests), Kampagne 2 im Menü nur auf Vorschau/lokal.
- `tests/kampagne-sim.js` bekommt `KAMP=raben` (Kampagne wählbar); je Kapitel mit dem Menschen-Modell messen, Zielwert wie in der ersten Kampagne
  (Kapitel I gut schaffbar, später knapper). Messungen laufen über Haiku-Subagenten in 100er-Etappen.

## 6. Reihenfolge und Stand

1. **Gerüst** (Abschnitt 2, Bausteine für Kapitel I) – in Arbeit.
2. **Kapitel I** auf der alten Karte, Messung, Probespiel.
3. Prolog, dann II bis VII der Reihe nach; je Kapitel: Ausschnitt als Bild zur Freigabe, bauen, messen, Probespiel.
4. Bilder nach Bedarf je Kapitel (Knappe, Erzählbilder, Zutaten, Kaiser, Titelbild) – Liste in `KAMPAGNE-2-PLAN.md` Abschnitt 8.
5. Freischaltung, Wolpi/Helge, Veröffentlichung – nur auf Wunsch des Spielers.

## 7. Offene Fragen an den Spieler

- g9: Wiedersehen von Lina und Julebär in Kapitel VII (Vorschläge auf der Tausch-Seite).
- Eigenheit von Lina als spielbarer Heldin (Vorschlag: „Diplomatin“ – Kreaturen schließen sich eher an; Leo bleibt „Magierin“).
- Freischaltung der Bergelfen online (je Gerät? müssen alle Mitspieler sie haben?).
- Soll die zweite Kampagne erst nach der ersten wählbar sein? (Vorschlag: nein, frei wählbar.)
