# Kampagne 2 „Die Raben vom Untersberg“ – technischer Umsetzungsplan

Stand 21.12.2026. Inhalt und Geschichte: `KAMPAGNE-2-PLAN.md` (gültig), Texte: `entwuerfe/kampagne2-dialoge/GEWAEHLT.md` (Rollentausch Leo/Lina eingearbeitet).
Dieses Dokument sagt, **wie** gebaut wird und was schon steht. Gegenstück zur ersten Kampagne: `KAMPAGNE-TECHNIK.md`.

## 1. Grundsätze

- **Die erste Kampagne, das Tutorial, freies Spiel und Online merken nichts.** Alles Neue hängt an neuen Feldern der Missionsdaten oder an `G.camp.c==='raben'`;
  bestehende Felder behalten ihr Verhalten. Wächter: `CAMP_FP` (Karten der ersten Kampagne) und die vorhandenen Kampagnen-/Tutorial-Tests bleiben unverändert grün.
- **Gleiche Maschine wie bisher:** `CAMP.raben` in derselben Form wie `CAMP.maibaum` (`ms[]` mit `pl`, `ev`, `goals`, `h`, `towns`, `add`, `set` …), aufgebaut von
  `campBuild` → `campSetup`, Ereignisse über `campEv`/`campMatch`, Dialoge über `campSay`, Fortschritt in `kk_camp` (`c.raben`), Stand in `kk_cs_raben`.
- **KI:** Umweg und Zielabsprache (`aiSmart`) gelten automatisch (nur `maibaum` und `tut` stehen in `AI_UMWEG_OHNE`).
- **Sichtbarkeit – Schalter `KAMPAGNE2`** (in `index.html` bei `campSichtbar`): `'aus'` = nirgends, `'vorschau'` = nur auf der Vorschau und lokal, `'an'` = überall. Er gilt für alles mit `hid` (`CAMP.raben`).
  Auf der Hauptadresse lässt sich die Kampagne dann weder öffnen noch starten noch fortsetzen (`campGesperrt` in `campStart`, `campPage`, `campMissionPage`, `A.campResume`). Der Test „raben: Schalter …“ hält `'vorschau'` fest –
  wer veröffentlichen will, muss Schalter und Test bewusst ändern (Wunsch des Spielers, 22.12.2026: nicht versehentlich veröffentlichen).
  Unfertige Kapitel tragen `todo:1` (im Menü „folgt“, nicht startbar).
- Arbeit auf dem Sitzungs-Zweig; nach `develop` erst spielbare, gemessene Kapitel.

## 2. Was sich am Gerüst ändert (einmalig)

| Stelle | Änderung |
|---|---|
| `campBuild` | Karte je Mission: `genWorld({map:M.map\|\|'hh',…})`. `bgl` baut `bglStart` schon nach `town` der Spieler auf. Zuschnitt `rect` und fester Saatwert wie bisher. `campUnpack` baut über `campBuild` und bekommt die Karte damit von selbst. |
| Hauptmenü | Knopf „Kampagne“ öffnet bei mehr als einer sichtbaren Kampagne eine Auswahl (`campListe`), sonst wie bisher direkt die Maibäume. Untertitel zeigt die laufende Kampagne. |
| Kapitelnamen | `CAMP_ROM[i]` → `campKap(c,i)`: je Kampagne eigene Liste (`rom:['Prolog','I',…,'VII']`), Text „Prolog“ statt „Kapitel Prolog“. Bilder der Kapitelliste je Kampagne (`pic`), sonst `CAMP_PIC`. |
| Taverne | Für Bergelfen (`tavNur` der Kampagne): links nur die Heldinnen, die man zu diesem Zeitpunkt schon kennt (`tav` der Mission), rechts niemand, kein Ersatzname – der Platz bleibt leer (`campNurBekannte`). Computer-Elfen heuern nur zurück, wer in ihrer Taverne wartet. Andere Völker wie in der ersten Kampagne (Bösewichte ohne Rolle, nie Figuren der Geschichte). Spieler, 22.12.2026: keine namenlosen Hüterinnen. |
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
| III Der Wald wehrt sich | `bgl` Westen (`rect:[0,16,35,56]`) | `wette:{a,b,kind}` mit `on:'wette'` (`vorn`/`um`, `gleich`, `alle`), Zahlwörter `{Vorn}`/`{hinten}`, Zielanzeige `{wette}`, `hold` + `wake` | **gebaut 22.12.2026** (Abschnitt „Kapitel III“) |
| IV Der Bart des Kaisers | `bgl` Norden (`rect:[0,0,49,48]`) | zwei Ziele nacheinander, Wächterin Loni (`stay`, `meet`), `on:'visit'` mit `after`/`missAfter` und `noHero`/`missHero` | **gebaut 22.12.2026** (Abschnitt „Kapitel IV“) |
| V Der Kaiser räumt auf | `bgl` ganz | `on:'towns'` + `{staedte}`, `must`/`mustSay`, `ohneAnwerben`, `on:'nah'`, Einheit `bergritter`, Held „Der Kaiser“ (`KAISER_NAMEN`) | **gebaut 22.12.2026** (Abschnitt „Kapitel V“) |
| VI Die alten Zauber | `bgl` Süden (`rect:[0,40,49,76]`) | Orte `type:'lehre'`, `learn`, `gib`, `mon` am Ereignis, `wenn`, `{Held}`, `must`, `pals` | **gebaut 22.12.2026** (Abschnitt „Kapitel VI“) |
| VII Die Schlacht am Birnbaum | `bgl` ganz | sechs Helden, zwei verbündete Computerparteien, Kampfregel `kaiser`, `on:'kzauber'`, `keineStadt`, `sp` am Helden, Epilog im Schlussdialog | **gebaut 22.12.2026** (Abschnitt „Kapitel VII“) |

## 5. Tests und Messung

- `tests/run.js`, neue Gruppe `raben:` – je Kapitel: Aufbau (Fingerabdruck `CAMP_FP2`), Ziele erreichbar, jedes Ereignis feuert, Laden stellt geändertes Gelände wieder her,
  alle Dialoge am kleinen iPhone ohne Überlappung (wie der vorhandene Dialogtest, über `CAMP.raben`).
- Wächter: erste Kampagne und Tutorial unverändert (`CAMP_FP`, vorhandene Tests), Kampagne 2 im Menü nur auf Vorschau/lokal.
- `tests/kampagne-sim.js` bekommt `KAMP=raben` (Kampagne wählbar); je Kapitel mit dem Menschen-Modell messen, Zielwert wie in der ersten Kampagne
  (Kapitel I gut schaffbar, später knapper). Messungen laufen über Haiku-Subagenten in 100er-Etappen.

## 6. Reihenfolge und Stand

1. **Gerüst – gebaut (21.12.2026).** `CAMP.raben` (versteckt: `hid`, nur Vorschau/lokal), Auswahl zweier Kampagnen (`campListe`, `campIds`, `campSichtbar`),
   Kapitelnamen je Kampagne (`campRom`, `campKap`), ungebaute Kapitel `todo` („folgt“), Karte je Mission (`M.map`), Taverne der Elfen mit den namenlosen
   bekannten Heldinnen (`tav`, `tavNur`), Wolpi und Helge überspringen versteckte Kampagnen.
2. **Kapitel I „Holz für die Gräfin“ – gebaut und gemessen.** Ausschnitt `[40,44,72,63]` der großen Karte; der Bannwald ist von Hand gemalt
   (`raster`, erzeugt von `entwuerfe/kampagne2/kap1-bannwald.py`): Waldlager der Elfen in der Mitte, Elfenpfade zu sechs Sägewerken, jedes in einer Sackgasse hinter
   einer Wächterin (Zuzanne, Loni, Fenja; `stay`, Dialog über `meet`) oder Tieren (`hueter`). Vom Tal führt nur ein Steig zu Zuzanne; besetzt Juli ein Sägewerk,
   fällt der Wald im Umkreis 3 (`fell`) – erst das öffnet den Weg ins Innere und lässt die Elfen heraus. Die Elfen (Computer, „normal“, wenig Startmittel) holen
   Sägewerke zurück, verlassen den Bannwald aber nie (`aiZone`) – Ruhpolding ist sicher. Sieg: alle sechs zugleich (`on:'hold'`).
   Messung (`node tests/kampagne2-sim.js 100 1 45`, Menschen-Modell): Sieg 90 %, keine Niederlage, 10 % bis Tag 45 offen; Sieg im Median an Tag 25
   (frühestens 18); Zuzanne fällt um Tag 5, Loni 9, Fenja 14, das Waldlager meist um Tag 10. Das Modell ist vorsichtiger als ein Mensch (greift Tiere erst
   bei sechsfacher Übermacht an) – im Probespiel dürfte es schneller gehen.
3. **Prolog „Drei Zutaten“ – gebaut.** Karte „Berchtesgadener Land“, Ausschnitt `[24,10,49,54]` (Osten: Fürstenbrunn, Marktschellenberg, Hallein, Rossfeld,
   Ahornalm). Paracelsus ohne Stadt mit fester Truppe (40 Skelette, 18 Ghule, 8 Schemen), kein Anschluss von Kreaturen (`noJoin`), Städte verschlossen (`zu`).
   Enzian am Rossfeld (Wölfe), Marmor am Bruch Fürstenbrunn (Haberfeldtreiber), Gamsbart hinter Fenja an der Ahornalm (einziger Weg). Sieg: alle drei im Besitz
   (`on:'have'`). Gemessen mit Auto-Kämpfen: Paracelsus gewinnt alle drei Kämpfe nacheinander in 30 von 30 Durchgängen, im Median bleiben 60 % der Truppe
   (mindestens 43 %). Das Menschen-Modell taugt hier nicht (läuft nicht zielgerichtet).
4. **Kapitel II „Lina und der Holzfäller“ – gebaut, Balance vorläufig.** Karte „Berchtesgadener Land“, Ausschnitt `[5,17,36,50]` (Bad Reichenhall, Pass Hallthurm,
   Untersberg, Bischofswiesen, Berchtesgaden). Lina in Berchtesgaden baut nur Stufe 1–3 und Gilde I (`bauMax`), die drei Hüterzauber gibt es noch nicht
   (`noSpells` der Kampagne). Sechs Rabenschwärme schließen sich nur ihr kostenlos an (`pals`, `nur:0`; Dialog über `on:'join'`). Juli (Computer „normal“, mit
   seiner Entwicklung aus Kapitel I, sonst Stufe 5) sitzt im Holzfällerlager am Pass (Stadt per `add`), bleibt in seinem Gebiet (`aiZone`) und fällt an Tag 3, 6, 9, 12
   sichtbar Wald (`fell` mit `fellAt`). Das Heer der Gräfin steht als übermächtiger, stehender Held bei Bad Reichenhall und rückt ab Tag 9 jeden Tag einen
   Wegpunkt auf der Straße vor (`marsch`); an Tag 15 ist es am Lager, an Tag 16 ist die Mission verloren (`days`, `lateSay` – neuer Satz des Knappen, noch nicht
   abgesegnet). Sieg: Juli geschlagen (`on:'beat'`, auch als Verteidiger). Bad Reichenhall ist verschlossen, Bischofswiesen neutral und einnehmbar.
   Messung (`node tests/kampagne2-sim.js 100 2 30`): Sieg 48 %, sonst Frist abgelaufen; Sieg im Median an Tag 10. Das Modell läuft schwach in Julis Gebiet
   und wird dort geschlagen – ein Mensch, der erst Raben und Truppen sammelt, sollte deutlich besser abschneiden. Die Mission reagiert stark auf Julis Startarmee
   (26 Speerträger, 13 Schützen, 2 Adler; mit 30/14/4 gewann das Modell nur noch 6 %, mit 20/10/0 schon 96 %). **Im Probespiel festlegen.**
   Alle Kapitel stehen (22.12.2026); als Nächstes Probespiel des Spielers, danach Feinschliff, Freischaltung der Bergelfen, Titelbild.
5. Bilder nach Bedarf je Kapitel (Erzählbilder, Kaiser, Titelbild) – Liste in `KAMPAGNE-2-PLAN.md` Abschnitt 8. Neu dazugekommen (Entwürfe, noch nicht freigegeben):
   der Knappe in karolingischer Tracht (`der-knappe` = Entwurf c, d liegt in `entwuerfe/bergelfen/helden/`; a und b mit Reichsadler verworfen – zu Karls Zeit gab es keine Wappen), die drei Zutaten (`img/artefakte/gamsbart|enzian|marmor`).
6. Freischaltung, Wolpi/Helge, Veröffentlichung – nur auf Wunsch des Spielers.

**Nach dem ersten Probespiel des Spielers (22.12.2026):**
- **Taverne ohne Hüterinnen** (siehe Abschnitt 2). Kapitel I: Die Elfen haben anfangs keine umherziehende Heldin (sie sind ohnehin hinter dem Wald eingeschlossen). Eine geschlagene
  Wächterin flieht ins Waldlager, verliert „bleibt stehen“ (`wiederkehr`), die Elfen heuern sie für 2500 Gold wieder an (Truppe aus `respawn`, wächst mit den Tagen) – sie holt die
  Sägewerke zurück. Fällt das Waldlager, kommt keine mehr wieder. Kapitel II: in Linas Taverne Zuzanne, Loni und Fenja (`tav`); Zuzanne und Fenja nehmen ihre Stufe nach Kapitel III mit (`dev`).
  Kapitel III bekommt `tav:['Lina']`, Kapitel VII keine (alle stehen auf der Karte).
- **Prolog:** Ausschnitt verkleinert auf `[24,13,48,53]` (25×41; die Spalte östlich der Salzach ist weg, die Brücke bei Hallein per `raster` entfernt). Auf der Karte stehen nur wilde
  Kreaturen (`monNur:'neutral'`: Untote und Truppen des Königreichs werden gleich stark in Wölfe, Haberer, Bären … umgerechnet). Der aufgedeckte Fleck am oberen Rand war der Rest der Sicht
  um den weggeschnittenen Startort Salzburg – `campBuild` leert jetzt den Nebel von Parteien, deren Startort beim Zuschneiden wegfällt. Tippt man eine verschlossene Stadt an, steht in der
  Infozeile „die Tore bleiben verschlossen“ statt „neutral – Stärke …“.
- **Erzählbilder für den Knappen** (Wunsch des Spielers): der Anfang des Prologs in drei Bildern (`raben-kaiser`, `raben-berg`, `raben-meldung`), der erste Satz von Kapitel I und II mit `raben-berg`;
  Schritte mit Bild stehen immer vor Schwarz. Für die späteren Kapitel fehlen noch Fassungen mit neun und ohne Raben.
- **Der Knappe spricht vor dem Untersberg** (`erz` der Kampagne): seine Schritte bekommen die Kamera auf den Hochthron (Umkreis 4 wird aufgedeckt); liegt der Berg nicht im Ausschnitt
  (Kapitel I), steht der Dialog vor Schwarz (`#modal.saydunkel`) statt vor der Startstadt. Porträt: karolingische Tracht (Entwurf c).
- **Fehler behoben: Sieg blieb aus, wenn die letzte Zutat der Gamsbart war.** `campEv('have')` lief nur als Folge eines anderen Ereignisses; der Gamsbart hat keines. Jetzt prüft das Aufheben
  jedes Gegenstands selbst (`interact`, `case 'art'`). Der Test hebt die letzte Zutat wirklich auf. Neben dem Gamsbart steht jetzt die weiße Gams (8 Gämsen, `monSet` mit `t`) statt eines zufälligen Bären.
- **Kapitel I neu gemessen** (Wächterinnen kehren zurück statt Hüterin; `node tests/kampagne2-sim.js 100 1 45`): Sieg 87 %, keine Niederlage, 13 % bis Tag 45 offen; Sieg im Median an Tag 26
  (frühestens 14); Loni fällt um Tag 9, Zuzanne 14, Fenja 17; Waldlager um Tag 13. Praktisch wie vorher (90 %, Tag 25).
- **Zweite Runde Rückmeldung zum Prolog (22.12.2026):** Hallein gehört dem unbekannten Auftraggeber – eine befreundete, untätige Partei des Grabesbunds ohne Helden (`pl[2]` mit `name`,
  ihre Heldin wird per `remove` entfernt); Berchtesgaden gehört den Elfen (Fenjas Partei, `idle`), bleibt aber verschlossen. An neutralen und fremden Städten sagt Paracelsus beim ersten
  Mal, warum er nicht hineingeht (`zuSay`, danach `zuText` als Hinweis und in der Infozeile) – **der Satz ist neu und noch nicht abgesegnet.** Das Ostufer der Salzach ist im Prolog ganz
  zugewachsen (`wald`, `campZuwachsen`), auch das Brückenende: hinter der Brücke bei Hallein steht Wald. Der Marmor liegt am Fuß des Untersbergs, wo der Nordsteig beginnt (30/22),
  neben dem Gamsbart steht die weiße Gams (`frei` räumt zufällige Kreaturen weg). Auto-Kämpfe der Reihe nach (Haberer, Wölfe, Fenja, Gams): 29 von 30 gewonnen, im Median bleiben 69 % der Truppe.
- **Brücken der Karte „Berchtesgadener Land“ sind drei Felder lang** (`raster-bauen.py`, `BRUECKE3`; Spieler: nicht entfernen, lieber von Ufer zu Ufer). Dabei hat das Skript fünf Felder
  Acker/Sand/Wiese anders verteilt als im alten Raster (ohne Wirkung aufs Spiel). Fingerabdrücke von Prolog und Kapitel II neu.
- **Taverne, dritte Fassung (22.12.2026, Wunsch des Spielers):** rechts stehen bei den Elfen zwei Sagengestalten der Gegend – **König Watzmann** und **Lazarus Gitschner**
  (`SAGEN_BGL`, `CAMP.raben.tavRechts`; nur in dieser Kampagne, noch nicht im freien Spiel). Dazu zwei neue Elfenhelden ohne Rolle in der Geschichte: **Patrick** (Krieger mit
  Kristallgleve) und **Tobi** (Magier mit runder Brille, Sohn der Uralten) – in `FAC.elves.names`, in Kapitel II links in der Taverne (`tav`), in späteren Elfen-Kapiteln ebenso eintragen.
  Alle vier mit 3 Punkten wie die Heldinnen (Test). Porträts: `patrick_g` (ernst, schwarze glatte Haare, Vollbart, Doppelgleve) und `tobi_g` (Buch, kleine schwarze Brille, gezwirbelter Schnurrbart) vom Spieler gewählt, `watzmann_a`, `gitschner_a` eingebaut; alle anderen Fassungen liegen in `entwuerfe/bergelfen/helden/`.
- **Erzählbilder, zweite Runde:** Kaiser neu (ein Bartstrang, zweimal um den Tisch: `erz_kaiser2`), Meldung passend dazu (`erz_meldung2`), je Kapitel ein eigenes Rabenbild
  (`raben-berg` Prolog, `raben-berg-1` Kapitel I mit Rauch, `raben-berg-2` Kapitel II düsterer mit Kahlschlag); der Knappe steht jedes Mal anders. So weitermachen: je Kapitel ein Bild,
  weniger Raben, dunklerer Himmel (Aufträge `n2`–`n4` als Vorlage).
- **Fehler behoben:** gerufene Raben konnten nach einem Sieg als „Verwundete“ in die Armee kommen (Feldscher-Regel zählte beschworene Stapel mit).
- **Kapitel III „Der Wald wehrt sich“ (bis 29.12.2026 „Die Wette“; gebaut 22.12.2026):** Zuzanne (Berchtesgaden), Fenja (Zauberwald) und Loni gehören dem Spieler; in der Taverne Lina, Patrick, Tobi. Vierzehn Sägewerke
  der Gräfin, je Seite sieben mit derselben Wächterfolge (Westen = Fenjas Seite, Osten = Zuzannes; Wege ab Start 3–30 gegen 4–26 Felder, Reichenhall für beide 24). Die zwei Sägewerke der
  Karte werden per `clear` entfernt und mit eigenem Wächter neu gesetzt. **Wette:** `campMine` merkt in `vars.capBy`, wer ein Sägewerk als Erste geholt hat; `campWette()` zählt,
  Ereignisse `on:'wette'`; Loni und Angeheuerte zählen für keine. Zwischenstände: Fenja vorn mit zwei (c3, Zahlen echt), Gleichstand ab zwei (Loni), letztes Sägewerk (c5: bei
  Gleichstand sagt Zuzanne den Satz mit der Stadt, sonst die Unterlegene). **Neu und nicht abgesegnet:** das Spiegelbild von c3, falls Zuzanne führt („Fenja, ich wink dir von vorn!“ /
  „Ich hab nur kurz den Kamek gesucht.“). **Hauptheer:** die Partei der Gräfin hat `hold`, das fünfte Sägewerk weckt sie (c4); die Gräfin selbst bleibt als Wächterin (`stay`) im
  befestigten Bad Reichenhall, das Hauptheer führt der Graf vom Inn (ohne Text). Sieg: `on:'town'` Bad Reichenhall (c6: Erzähltext, Brief mit Sternsiegel, Knappe).
  **Messung (100 Partien, Modell):** 77 % Siege, Median Tag 26 (16–60), 21 Niederlagen, Heer geweckt im Median an Tag 11; das Modell holt fast alles mit Fenja (Wette 2 zu 11 – Eigenheit
  des Modells, die Wege sind gleich). Stellschrauben: Armee des Grafen (`h[4]`, mit 36/24/14/8 statt 60/40/20/10/6 gewann das Modell 16 von 16 an Tag 22; stärker als die Gräfin: 19 %),
  Stufe der Gräfin-KI (`diff:'normal'`; mit `hard` 0 von 16). Offen: Vorteil für die Siegerin der Wette im Finale (Plan: Vorschlag), Bild der Kapitelseite.
- **Kapitel IV „Der Bart des Kaisers“ (gebaut 22.12.2026):** Sisi (Salzburg) und Paracelsus (Hallein, mit seiner Entwicklung aus dem Prolog) gegen die Elfen: Zuzanne (Berchtesgaden),
  Fenja (in Bad Reichenhall), Lina (bei Bischofswiesen) mit ihren Entwicklungen aus II/III (`use`), in deren Taverne Patrick und Tobi. Bad Reichenhall bleibt eine Salzstadt des Königreichs
  (`fac:'kingdom'`), nur die Garnison sind Elfen. **Hochthron:** West-, Ost- und Südsteig sind per `raster` verschüttet – hinauf geht es nur über den Nordsteig, auf dem Loni steht
  (29/23, `stay`; ein Test prüft, dass es ohne sie einen Weg gibt und mit ihr keinen). Ablauf: `hall` (`on:'town'`, d3, neues Ziel) → `loni` (`on:'meet'`, d4) → `sieg` (`on:'visit'`
  Hochthron, `after:'hall'` mit Hinweis `missAfter`, `noHero:'Loni'` mit `missHero`; d5). Neue Bilder: `raben-berg-4` (Dämmerung, kein Rabe), `raben-bart` (drei Tropfen, dritte Windung),
  Porträt `der-kaiser` (`kaiser_a`, verschlafen; `kaiser_b` zornig liegt für Kapitel V bereit). **Messung (100 Partien, Modell; Sieg = Stadt einmal erobert und Loni geschlagen):**
  86 % Siege, Median Tag 31 (19–54), 8 Niederlagen, 6 offen bis Tag 60; Bad Reichenhall im Median an Tag 12. Sehr empfindlich: Elfen-Armeen +16 % → 75 %, +40 % oder KI „schwer“ → 6 %.
- **Kapitel V „Der Kaiser räumt auf“ (gebaut 22.12.2026):** ganze Karte. Der Kaiser (Stufe 12, Krieger; `KAISER_NAMEN`, steht in keiner Taverne) startet am Hochthron mit einem festen Heer:
  60 **Ritter des Berges** (neue Einheit `bergritter`, neutral, Stufe 5, `el` = nie ausgelost; Bild `einheiten/bergritter`), dazu Kreuzritter, Champions, Armbrustschützen, Zeloten.
  Er hat keine Stadt (Startort Marktschellenberg wird wieder neutral), **baut, kauft und heuert nichts** (`ohneAnwerben`, `campSperre` in `A.build`/`recruit`/`hire`), niemand schließt sich an
  (`noJoin` alle Völker). Fällt er, ist verloren (`must`, `campMust` nach jedem Kampf; `mustSay` – **der Satz des Knappen ist neu und nicht abgesegnet**). Gegner: Sisi (Salzburg, Hallein,
  Bad Reichenhall) und die Elfen (Berchtesgaden, Zauberwald, Schöne Au) als getrennte Computer, dazu zwei neutrale Städte; jede Stadt hat eine feste Besatzung (`keep:1`).
  Sieg: fünf Städte gleichzeitig (`on:'towns',n:5`, Zähler `{staedte}` im Ziel). e2 kommt, wenn der Kaiser zum ersten Mal dicht vor einer fremden Stadt steht (`on:'nah'`), e3 wenn Sisi
  in Sicht kommt. Bilder: `raben-wach` (Anfang), `raben-birnbaum` (Ende). **Messung (100 Partien, Modell mit `MON=2.5`):** 90 % Siege, Median Tag 29 (21–29), 10-mal fällt der Kaiser;
  sein Heer schrumpft von 81 600 auf im Median 59 800. Sehr steile Kante: Besatzungen ×4/Helden ×2,75 statt ×3,5/×2,5 → 38 %; mit den ersten kleinen Besatzungen verlor er gar nichts.
- **Kapitel VI „Die alten Zauber“ (bis 29.12.2026 „Davids Lehre“; gebaut 22.12.2026):** Süden der Karte (`rect:[0,40,49,76]`). David und Julebär ohne Stadt (`must` beide, `ohneAnwerben`, `noJoin` alle Völker);
  nur Bären, Wolpertinger und Gämsen schließen sich an, und nur Julebär (`pals`). Gegenpartei ist der Kaiser, untätig, mit Berchtesgaden (verschlossen) – er selbst steht nicht auf der Karte.
  **Lehrmeisterinnen sind Orte** (`type:'lehre'` mit Porträt als Bild `objekte/lehre-…`, kein Held: keine KI, keine geteilte Sicht): Laura auf der Insel (nur per Fähre), Leo beim Zauberwald,
  Tobis Mutter auf dem Schneefeld im Osten (Zugang nur über den Steig bei 42/50). Besuch (`on:'visit',obj`) → `learn` (alle eigenen Helden lernen den Zauber), `gib` (Truppen an den
  Besucher), nächstes Ziel; die Reihenfolge ist frei, die Hinweise führen Laura → Leo → Tobis Mutter. `{Held}` im Text = wer gerade dort steht (f9). Sieg: `wenn:['laura','leo','mutter']` (alle diese Ereignisse waren).
  **Zugänge:** an Tag 8/15/22 setzt `mon` Ritter des Berges auf den Steig (14), vor Leo (28), an den Anleger (46) – jeweils nur, solange die Lehrmeisterin dahinter noch nicht besucht ist;
  Stärke so gewählt, dass Julebär mit dem bis dahin Erreichbaren etwa die Hälfte der automatischen Kämpfe gewinnt (Start gegen 16: 6/12; +12 Bären und Lauras Truppen gegen 30: 10/12;
  +30 Bären und zwei Geschenke gegen 50: 7/12). **Keine Messung mit dem Modell** (es kennt die Ziele nicht) – das Kapitel hat keinen aktiven Gegner; das Probespiel entscheidet.
  Neu und nicht abgesegnet: `mustSay` des Knappen, die drei Hinweise beim Besetzen (Toast), der Text an den verschlossenen Städten. Offen aus den Anmerkungen: f6 „ohne Prüfung“.
- **Kapitel VII „Die Schlacht am Birnbaum“ (gebaut 22.12.2026):** ganze Karte, fünf Parteien: Spieler (Lina, Zuzanne, Fenja, Juli, David, Julebär mit ihren Entwicklungen; Berchtesgaden,
  Zauberwald, Schöne Au), verbündete Elfen (Loni, Leo, Laura, Tobis Mutter; Bischofswiesen als Elfenort), verbündet Arne und Stefan (Marktschellenberg, `hold` bis Tag 2, g3),
  der Kaiser (ohne Stadt, „brutal“; er selbst `stay` am Birnbaum mit 125 000 Stärke, dazu Herzog Tassilo und Graf vom Inn als umherziehende Rittertrupps) und Sisi mit Paracelsus
  (Salzburg, Hallein, „schwer“). Kaiser und Sisi sind auch untereinander Feinde. **Kampfregel `kaiser:{hero,seq}`:** nur im Kampf des Spielers gegen den Kaiser (`campKaiserRunde`,
  `C.kaiser`): seine gefallenen Trupps stehen zu jedem Rundenbeginn wieder auf, seine Seite gilt nie als geschlagen (`cWinner`); wirkt der Spieler im selben Kampf Wurzelgriff, dann
  Rabenruf, dann Bergschlaf (`campKaiserZauber`, falsche Reihenfolge fängt von vorn an, Meldung im Kampfprotokoll), schläft er ein und der Kampf ist gewonnen → `on:'beat'` → g7, g8,
  Epilog h1, Sieg. Nach 60 Runden gewinnt der Kaiser. Computer greifen ihn nie an (`campKaiserHeld` im Schrittcode). g6 kommt im Kampf, sobald der zweite Zauber sitzt (`on:'kzauber',n:2`).
  David und Julebär kennen die drei Zauber sicher (`sp` an der Heldenvorgabe, `alleZauber:1`); Davids Mana auf Stufe 7 reicht genau (30 = 6+12+12) – vorher nicht verzaubern.
  Niederlage: kein eigener Ort mehr (`on:'day',keineStadt:1`; **Satz des Knappen neu, nicht abgesegnet**). **Gemessen:** David mit Drehbuch gegen den Kaiser – kleines Heer (10 600)
  0/10, mittleres (23 000) 7/10 mit 39 % Rest, großes (44 500) 10/10 mit 61 % Rest. 12 Partien mit dem Modell (das die Zauberfolge nicht kennt) bis Tag 40: keine Niederlage,
  in 5 ging zwischendurch ein Ort verloren, die eigene Stärke wächst von 100 000 auf 145 000. Offen: Freischaltung der Bergelfen nach dem Sieg, Siegerbild der Kampagne, Titelbild,
  ob die Karte für 17 Helden zu eng ist (Probespiel), Vorteil für die Siegerin der Wette.
- **Dritte Runde Rückmeldung zum Prolog (22.12.2026, nach zwei verlorenen Probespielen):** Beide Partien gingen gegen Fenja verloren (Tag 9 und 12, Paracelsus mit 2000–2800 gegen
  3965) – davor ein teurer Kampf gegen 11 Bären neben dem Gipfelkreuz am Hochthron (Stärke 4250 → 930) und ohne Angriffszauber (er kennt nur „Eile“). Geändert: der Bär ist weg
  (`clear`), das **Gipfelkreuz am Hochthron gibt auf der ganzen Karte Weitblick und je Held einmal 1000 Erfahrung** (`xp` am Objekt, `landmarksBGL`), zwei Schreine ohne Wächter im
  Norden (Magischer Pfeil bei 42/27, Blitzschlag bei 35/19), ein dritter versteckt im Südosten (Inferno, 48/47), ein Brunnen im Süden (Gamsbrunnen, 40/48), die Brücke bei Hallein
  führt drei Felder weit bis in den Wald am Ostufer. Truppen unverändert (der Vorschlag „mehr Ghule“ bleibt in Reserve).
- **Vorschau:** In einer versteckten Kampagne ist auf der Vorschau jedes gebaute Kapitel direkt offen (`campOffen`; Wunsch des Spielers); auf der Hauptadresse und in der ersten Kampagne gilt die Reihenfolge.
- **Vierte Runde Rückmeldung (22.12.2026):** Prolog: alle Kreaturen der Karte stehen wieder (auch der Bär am Gipfelkreuz; Spieler: sonst zu leicht), im Norden nur noch der Magische
  Pfeil (Blitzschlag gibt es unten links von der Karte, Inferno unten rechts, Brunnen im Süden). p4: Fenja sagt jetzt „Wie könnte ich da ja sagen?“; a2 (Stefans Brief): „Lass den
  Hofmaler ein Bild malen.“ – beides in `GEWAEHLT.md` nachgezogen. **Weg bis zum Wächter** (`wegSperre`, überall im Spiel): tippt man ein Ziel an, das nur hinter Kreaturen oder einem
  feindlichen Helden liegt, führt der Weg zum ersten, der ihn versperrt, mit Hinweis; „Dorthin führt kein Weg“ bleibt für wirklich Unerreichbares. **Brückenköpfe** (`raster-bauen.py`):
  Brücke ist nur noch, was quer Wasser neben sich hat; Enden an Land sind Weg/Pflaster, dahinter Erde, wo nichts anschloss (alle Fingerabdrücke der Karte neu). **Kapitel I:** bei
  Siegsdorf fällt ein Wegfeld weg (kein Viereck mehr; nur per `raster` in der Mission), **Juli trägt im Porträt den Hut der Gräfin, bis Loni ihn herunterschießt** (`bild:{Juli:{pic,bis}}`,
  `campBild`, Bild `helden/juli-hut`).
- **Fünfte Runde Rückmeldung (22.12.2026), Kapitel I:** Das **Waldlager liegt jetzt in der Südostecke** (70/61, Pfad vom Weg nach Weißbach; vorher in der Mitte bei 62/56 – geschlagene
  Wächterinnen standen sofort wieder da). **Niemand schließt sich an** (`noJoin` alle Völker): im Probespiel des Spielers verdoppelten drei Anschlüsse Julis Heer bis Tag 6.
  **Wächterinnen sprechen schon beim Danebenstehen** (`CAMP.raben.meetNah`, Schritt-Haken neben `see`; die erste Kampagne bleibt beim Gespräch vor dem Kampf); beim Angriff kommt danach
  nur die normale Kampffrage. „Mein Hut!“ mit Bild `raben-hut` (zweite Fassung: Pfeil aus Lonis Richtung, normale Axt); Porträt `juli-hut` zweite Fassung (Hut in der Perspektive
  des Kopfes, Axt wie im Original). **Messung danach (100 Partien, Modell):** 96 % Siege, Median Tag 22 (19–42), keine Niederlage, 4 offen; Waldlager fällt in 85 Partien (Median Tag 21).
  Das Modell hat es damit leichter als vorher (87 %, Tag 26) – der Spieler war im Probespiel ohnehin weit stärker als das Modell; falls es zu leicht ist: Wächterinnen verstärken.
- **Sechste Runde (22.12.2026):** Elfen-Wächterinnen (`stay`, Volk Bergelfen) greifen nach dem Gespräch **ohne Kampffrage** an, sobald ein Held des Spielers neben ihnen stehen bleibt
  (`campWacheKampf`; Spieler: „wer so nah herankommt, hat Pech gehabt“) – auch beim direkten Antippen entfällt die Frage. Der Kaiser und die Gräfin (kein Elfenvolk) fragen weiter.
  Kapitel I: Anschlüsse wieder erlaubt, aber **nur Kreaturen des Königreichs** (`noJoin` für die anderen; Spieler: ein paar sind in Ordnung, so viele nicht). **Messung danach (100 Partien, Modell):** 91 % Siege, Median Tag 22 (17–43), keine Niederlage, 9 offen bis Tag 45; Loni fällt im Median an Tag 8, Fenja 13, Zuzanne 21; Waldlager erobert in 79 Partien (Median Tag 20).
  Porträt `juli-hut` = erste Fassung (`juli_hut_a`, Wahl des Spielers), Bild `raben-hut` = `raben_hut3` (Loni weiter hinten).
- **Kapitel I, Wächterinnen stärker (22.12.2026, Wunsch des Spielers):** Heere der drei Wächterinnen und ihre Rückkehr-Heere (`respawn`) ×1,2. Kleine Läufe davor: +15 % 88 % Siege
  (Tag 21), +20 % 81 % (Tag 27), +30 % 63 %, +50 % 46 % – ab +30 % kippt es. **Bestätigt mit 100 Partien:** 77 % Siege, Median Tag 28 (18–44), keine Niederlage, 23 offen bis Tag 45;
  Loni fällt im Median an Tag 8, Fenja 20, Zuzanne 28; Waldlager erobert in 81 Partien (Median Tag 25).
- **Prolog abgenommen (22.12.2026):** Der Spieler hat ihn zweimal durchgespielt – „Schwierigkeit ist gut so“. Danach: die Brücke bei Hallein reicht links wieder bis ans Pflaster
  (am Stadtpflaster bleibt ein Brückenfeld an Land Brücke, `raster-bauen.py`), und über dem ersten Erzählbild steht groß „Prolog“ (`kopf` am Dialogschritt, `.saykopf`).
  Der Spieler überlegt, ob doch noch ein Kapitel dazwischen kommt – erst spielt er alles durch.
- **Siebte Runde (22.12.2026):** **Brückenkopf auf Pflaster:** ein Brückenfeld ohne Wasser daneben, aber mit Pflaster, wird mit Pflaster statt Wasser darunter gezeichnet
  (`texKey`, auch in der Werkstatt; nur dieser Fall, andere Karten unverändert). „Die Säge kreischt“ kommt bei jedem Sägewerk (`each`, `rep`). „Mein Hut!“ zeigt das Bild groß
  über dem Text (`as` statt `s`). Kapitel I: drei einzelne Wegfelder am oberen Rand entfernt (Reste abgeschnittener Wege); ein Test prüft für alle acht Teile, dass kein Wegfeld
  ohne Anschluss bleibt. **Titelbilder** für beide Kampagnen in der Auswahl (`img/kampagne/titel-<kampagne>.webp`, Auftrag `n12`).
- **Achte Runde (22.12.2026):** **Fällen ohne Flackern:** `campFell` verwarf über `renderTerrain` alle Kacheln – kurz standen nur Farbflächen. Jetzt malt `campFellBild` nur die
  Kacheln um das Sägewerk sofort neu (alle Zoomstufen, die es gibt), die übrigen bleiben; die Werkstatt bekommt das neue Gelände beim nächsten Auftrag (Test „nach dem Fällen“).
  Nach Julebärs Brief (a9) sagt Juli: „Fragen? Die sehen nicht aus, als würden sie reden wollen.“ (**neu, auf Wunsch des Spielers**, damit man nicht zum Waldlager läuft, um zu reden).
  Titelbild Maibäume = erstes Bild der Kampagne (`prolog-maibaeume`), Titelbild Raben abgenommen.
- **Neunte Runde (22.12.2026), Kapitel I – Waldlager hält:** Stadt und Sägewerk Weißbach getauscht: das Waldlager liegt am Pfad (69/58), das Sägewerk in der Ecke dahinter (70/61,
  der Bär bewacht es). **Große feste Besatzung** (90 Zirbenschützinnen, 45 Wetterruferinnen, 36 Klingentänzerinnen, 18 Mooshüter, 9 Eulenreiterinnen; `keep:1`: Heldinnen nehmen
  nichts mit), **nicht** befestigt (mit `fort` wuchsen die Elfen zu stark: 50 % Siege). **Jede Wächterin kehrt höchstens einmal zurück** (`wiederkehr:1` zählt jetzt je Heldin,
  `vars.wk`). Messung: das Modell lässt die Stadt wie ein Mensch stehen (in `kampagne2-sim.js`: Städte mit `keep:1` sind fürs Modell verschlossen, kein Nachstürmen; `STADT=1` schaltet
  das ab – vorher rannte es hinein und verlor Juli). **100 Partien bis Tag 60:** 90 % Siege, Median Tag 33 (20–59), keine Niederlage, Waldlager fällt nie.
  Briefe heißen oben „Brief von …“ (`as`). Zuzanne-Porträt neu (`zuzanne_k`: blasser, größere Augen, ohne Schönheitsflecken, freundlicheres Lächeln; `zuzanne_l` lächelt breiter).
- **Kapitel II – Ziele in drei Schritten (Wunsch des Spielers):** Start „Sprich mit dem Holzfäller am Untersberg“ ohne Frist (`tageAb:'heer'` blendet die Tage aus); kommt Lina auf
  vier Felder an Juli heran (`on:'see'` mit `r`), ruft sie, er hört nicht → „Der Holzfäller hört nicht zu – schlage ihn“; an Tag 9 kommt das Heer in Sicht → „Schlage Juli, bevor das
  Heer … (in 7 Tagen)“. Linas Schlusssatz dort („Na gut. Dann auf die harte Tour.“) hat der Spieler gewählt, die zwei Zeilen davor (`says.TAUB`) sind neu und nicht einzeln abgesegnet.
- **Brückenenden am Ufer (22.12.2026, nach einem Spielstand des Spielers):** Auf der Karte „Berchtesgadener Land“ bekommt ein Brückenfeld, unter dem das Wasser nicht hindurchfließt
  (keine zwei Wasser-Nachbarn auf gegenüberliegenden Seiten), Erde statt Wasser als Untergrund, am Stadtpflaster Pflaster (`texKey`; andere Karten: nur der Pflaster-Fall).
  Zuzanne-Porträt endgültig `zuzanne_m` (Lächeln ohne Zähne, kleinere Ohren; Wahl des Spielers – die Fassung mit schwarzen Lippen `zuzanne_n` nicht).
- **Kapitel II umgebaut (22.12.2026, nach dem ersten Probespiel des Spielers):** Er gewann an Tag 6 von 15 in elf Minuten, bevor das Heer überhaupt in Sicht kam; Julis Lager fiel leer,
  Juli erschlug zwei Rabenschwärme, die Dörfer standen nur im Weg, die Osthälfte der Karte war ungenutzt. Jetzt: Ausschnitt `rect:[5,10,43,50]` (39×41), **Holzfällerlager am Nordostfuß des
  Untersbergs** (38/20, `keep:1`), Juli bleibt in `aiZone` [32,14,43,26] (rund sechs Felder ums Lager) und sammelt dort, **Bischofswiesen und Marktschellenberg entfernt** (`clear`),
  sechs Rabenschwärme entlang beider Wege nach Norden, das Heer marschiert ab Tag 9 die Nordseite des Bergs entlang. Computer kämpfen nicht mehr gegen Kreaturen mit `nur` (Linas Raben).
  Julis Startheer ×1,75 (46 Speerträger, 23 Bogenschützen, 4 Sturmadler) – steile Kante: ×1,6 = 100 % Siege an Tag 8, ×2 = 21 %. **100 Partien: 70 % Siege, Median Tag 12 (6–15),
  30 Niederlagen durch das Zeitlimit.** Schluss des Knappen in drei Schritten mit Bildern (`raben-heer`, `raben-neun`, `raben-meldung`), Text unverändert.
- **Kapitel II, zweites Probespiel (23.12.2026):** Sieg an Tag 3 – der Spieler heuerte zwei Heldinnen an (jede bringt ein volles Startheer mit: Lina 3 000 → mit Käufen 5 000, mit zwei
  Angeheuerten 10 600 gegen Julis 8 600) und schlug Juli im Lager. **Fehler behoben:** nach dem Sieg lief noch der Sturm auf die Besatzung (`townAssault` bricht bei `G.over` ab).
  **Das Heer kommt früher:** `heer` an Tag 3, oder schon vorher beim Besuch des Gipfelkreuzes (`kreuz`, `on:'visit'`, `als:'heer'` – neues Feld: das Ereignis gilt zugleich als ein
  anderes); der Marsch läuft von Tag 3 bis 15 über dreizehn Wegpunkte. **Juli steht vor dem Lager** (`vorStadt:['Juli']`, `campVorStadt` setzt ihn am Zugende auf ein Nachbarfeld).
  Modell (32 Partien): 63 % Siege, Median Tag 13 – wie vorher. **Offen:** der Helden-Trick; Vorschläge an den Spieler (kleines Geleit für Angeheuerte, Juli nimmt die Besatzung mit).
  Schlussbilder: `raben-heer` neu ohne Axt (`raben_heer_f`), drittes Bild `raben-sorge` (besorgter Knappe mit Rabenfeder) statt der Wiederholung aus dem Prolog.
- **Kapitel II, Juli geschützt (23.12.2026, Entscheidung des Spielers: angeheuerte Helden bleiben, dafür Raben als Bedingung und Holzknechte):** `days:10` (Heer von Tag 3 bis 10,
  acht Wegpunkte). **108 Raben** in sechs Schwärmen (14, 14 nahe Berchtesgaden; 18, 18 am Ostweg; 20 im Westen; 24 im Nordwesten am Weg des Heers). **Drei Trupps Holzknechte**
  (`hueter:1`: 34 Speerträger im Süden auf (38/21) – sperrt den Südzugang ganz –, 20 Bogenschützen auf der Weststraße, 30 Speerträger auf der Nordstraße; `noJoin:['kingdom']`);
  Computer kämpfen nicht gegen `hueter`-Kreaturen ihrer Partei, auch nicht im Vorbeigehen. **Juli ist friedlich** (`friedlich:['Juli']`, `campFriedlich`: greift keine Helden an)
  und hat 98 Speerträger, 48 Bogenschützen, 9 Sturmadler (Stärke 18 300). Kampfproben mit dem Computer auf beiden Seiten (je 4–6 Kämpfe): bei 14 000 schlug Lina (10 600 mit zwei
  angeheuerten Heldinnen) Juli noch ohne Raben in 4 von 6; bei 18 300: ohne Raben 0/4, mit 46 Raben 2/4, mit 64 Raben 4/4; ohne Angeheuerte mit allen 108 Raben 0/4, mit Zuwachs der
  zweiten Woche 4/4; bei 21 400 reichten erst 84–108 Raben. Die Stärkezahl unterschätzt Linas Fernkämpfer deutlich. **Das Spielermodell taugt hier nicht:** es heuert nicht an und
  sammelt kaum Raben (0 von 32 Siegen) – Kapitel II wird über die Kampfproben und das Probespiel abgestimmt.
- **Kapitel II, vierzehn Raben statt 108 (23.12.2026, Wahl des Spielers – „wie passen 108 Raben zu den übrigen neun?“):** neue Einheit **`untersbergrabe` „Rabe vom Untersberg“**
  (am Ende von `U`, `el:1`, Stufe 5, Angriff 13, Abwehr 10, Schaden 11–17, 60 Leben, Tempo 10, fliegt; Bild `einheiten/untersbergrabe`, Auftrag `eu16`, Fassung a). Am Anfang kreisen 23,
  am Ende sind neun übrig – genau die **vierzehn** dazwischen stehen an sechs Stellen (2, 2, 2, 3, 2, 3; zusammen so stark wie vorher 108 aus Schwärmen) und schließen sich nur Lina an
  (`pals`, Ereignis `raben` hört auf `untersbergrabe`). Die einzelnen starken Raben kämpfen besser als die Schwärme, deshalb **Juli 106 Speerträger, 52 Bogenschützen, 10 Sturmadler
  (19 900)**. Kampfproben (je 6): Lina mit zwei Angeheuerten und 0 oder 6 Raben 0/6, mit 8 Raben 3/6, mit 11 Raben 6/6; ohne Angeheuerte mit 14 Raben 0/6, mit Zuwachs der zweiten
  Woche 6/6. Steile Kante: bei 18 300 reichten 6 Raben (4/4), bei 21 000 erst 11.
- **Keine Baugrenze mehr (23.12.2026, Wunsch des Spielers: „von Anfang an alles freischalten“):** `bauMax` aus Kapitel II (vorher Stufe 1–3, Gilde I) und III (vorher bis Stufe 5,
  Gilde II) entfernt; die drei Hüterzauber bleiben über `noSpells` gesperrt (sie kommen in Kapitel VI). Juli deshalb 111 Speerträger, 55 Bogenschützen, 11 Sturmadler (20 900);
  Proben mit zwei Angeheuerten (je 6): 8 Raben ohne Ausbau 1/6, 8 Raben mit 4 Mooshütern und 3 Eulenreiterinnen 5/6, 11 Raben 6/6; ohne Angeheuerte mit 14 Raben, Ausbau und zweiter
  Woche 5/6. Kapitel III ist danach nicht neu gemessen. Zieltexte (Wortlaut des Spielers): „Der Holzfäller hört nicht zu – hau ihm auf die Mütze, dann merkt er es schon“ und
  „Bring Juli dazu zuzuhören, bevor das Heer der Gräfin sein Lager erreicht (in … Tagen)“.
- **Feste Farben in der ganzen Kampagne (23.12.2026, Vorgabe des Spielers):** Rot Juli, Blau die Salzgräfin, Lila Sisi und Paracelsus, Grün die Elfen, Türkis der Kaiser
  (`CAMP.raben.farben`, `campFarben` setzt `G.players[i].color` nach dem Starthelden der Partei, sonst nach dem Volk `'@elves'`). Ergänzt, weil nicht vorgegeben: Orange für die
  Freunde (David in Kapitel VI, Arne im Finale). Im Finale ist die Partei des Spielers (Lina, die Hüterinnen, Juli, David, Julebär) Rot und die Alten um Loni Grün (`farben` der Mission, Wunsch des Spielers). Laufende Missionsstände behalten ihre alten Farben bis zum Neustart.
  Weitere Wünsche: Bad Reichenhall in Kapitel II nicht mehr verschlossen, sondern mit riesiger Besatzung (400 Speerträger, 300 Bogenschützen, 160 Schwertkämpfer, 60 Lanzenreiter – alle
  aufgewertet –, 10 Seraphim, `keep:1`); Linas Satz „Na gut. Dann auf die harte Tour.“; Fenja in Kapitel III: „Letzte Woche. Ich war zuerst am Gipfelkreuz. Weißt du noch?“
- **Drittes Probespiel von Kapitel II (23.12.2026, Sieg am letzten Tag 10):** Lina griff an Tag 8 mit 13 100 gegen Julis 16 400 an und verlor (Juli blieb mit 9 700), wurde in der
  Taverne neu angeheuert und gewann an Tag 10 mit 12 700 gegen 11 600. Gefunden und behoben: **Juli erschlug am ersten Tag den Trupp Holzknechte im Süden** (nicht nachstellbar in
  34 Probeläufen; `fightMonster` bricht jetzt für Computer bei `hueter` der eigenen Partei und fremdem `nur` immer ab) und **die Raben wuchsen mit dem Wochenwechsel** (4 statt 3;
  Kreaturen mit `nur` wachsen nicht mehr). Offen: Lina kann fallen und neu angeheuert werden – der alte Plan sah „Heldin fällt = verloren“ vor (`must` gibt es nur in V und VI).
- **Kapitel III umgebaut (23.12.2026, Wünsche des Spielers):** Ausschnitt `[0,16,44,66]` (45×51, vorher 36×41: nach Osten bis an die Salzach, nach Süden bis an den Königssee);
  Bischofswiesen, Marktschellenberg und die Schöne Au entfernt (`clear`); **Startheere halbiert** (Zuzanne/Fenja 20 Zirbenschützinnen, 10 Wetterruferinnen, 6 Klingentänzerinnen,
  2 Mooshüter; Loni 10/5), Wächter der Sägewerke halbiert, Gräfin und Graf vom Inn auf 70 % (bei 50 % gewann das Modell 24/24 an Tag 21). **Die Bekanntmachung kommt beim fünften
  Sägewerk, das Hauptheer rückt erst beim sechsten aus** (`abmarsch`). Vorläufe mit je 24 Partien: 83 % / Tag 26 vor der Erweiterung, 75 % / Tag 26 danach (6 offen an Tag 45).
- **Messung nach dem Umbau (23.12.2026, je 100 Partien bis Tag 45):** Kapitel III 72 % Siege, Median Tag 22 (16–43), 11 Niederlagen, 17 offen (vorher 77 % / Tag 26 / 21 Niederlagen);
  Hauptheer geweckt im Median an Tag 15. Kapitel IV 87 % Siege, Median Tag 27, 1 Niederlage, 12 offen (vorher 86 % / Tag 31).
- **Probespiel von Kapitel III (23.12.2026, noch der alte Stand mit großen Heeren; Sieg an Tag 33, 52 Minuten):** fünf Sägewerke an Tag 3, am selben Tag schlug der Graf vom Inn
  (36 600) Fenja (20 600), an Tag 7 Loni – beide kamen nicht wieder, die Wette stand ab da (Ende 10:4). Der Graf jagte Tag 8–14 wilde Kreaturen im Norden, holte an Tag 15
  Bischofswiesen und fiel an Tag 16 gegen Zuzanne (46 400 gegen 39 300). Danach 17 Tage ohne Gegner im Feld, bis Zuzanne (107 000) die Gräfin (75 600) in der Stadt schlug.
  Entscheidung des Spielers: Lina in Kapitel II darf fallen und neu angeheuert werden (kein `must`).
- **Kapitel III, Nacharbeit:** **der Graf vom Inn kehrt wieder** (`respawn` mit `respawnTage:6`, `wiederkehr:3`: frühestens sechs Tage nach seiner Niederlage, bis zu dreimal, Heer
  10/7/4/2 × (1+Tag/10); steht in der einzigen Stadt die Gräfin, tritt er daneben an). **Die Wette zählt zurück** (`campWette` zählt nur, was der Spieler noch hält; wer zurückerobert,
  dem zählt es). Brief beginnt mit „Werte Salzgräfin,“. Schlussbild `raben-briefe` (die Elfen in der Schreibstube mit den Briefen). Vorlauf 32 Partien: 69 %, Median Tag 21.
  Satz des Knappen am Schluss (Wahl des Spielers): „Ich kenne die Handschrift und den Stern auch. Solche Sterne trägt nur eine im Haar: Sisi.“ **Dialog beim zehnten Sägewerk**
  (`on:'mine',count:10`, eine von sieben Fassungen über die neuen Bedingungen `lebt`/`fehlt`/`wvorn` und `gruppe:'zehn'` – nur eine kommt, nur einmal): alle drei im Feld
  (Fenja vorn, Zuzanne vorn, Gleichstand), nur Zuzanne oder nur Fenja mit Loni, nur Loni, ohne Loni (es spricht, wer das Sägewerk geholt hat).
- **Sternseherin erst mit Magiergilde II (23.12.2026, Wunsch des Spielers):** die Behausung der Stufe 6 der Bergelfen verlangt zusätzlich `mage2` (`townBuilds`, nur `elves`). Computer mit Bergelfen bauen Gilde II und die Behausung weiterhin (Probe über 40 Tage).
- **Zweites Probespiel von Kapitel III (23.12.2026, neuer Stand mit 70 % Gegner): Sieg an Tag 19 in 48 Minuten, 30 Kämpfe, keiner verloren.** Fünftes Sägewerk Tag 6, sechstes Tag 9,
  zehntes Tag 11, alle Tag 15 (11:3 für Zuzanne). Zuzanne schlug den Grafen an Tag 13 mit 56 300 gegen 22 900 (er kam bis Tag 19 nicht wieder) und die Gräfin an Tag 19 mit 91 600
  gegen 37 100. Das Modell hatte 72 % gemeldet – der Spieler bündelt alles auf eine Heldin und ist viel stärker. **Danach (Entscheidungen des Spielers):** Gräfin und Graf wieder in
  voller Stärke (50/36/18/10/6 und 60/40/20/10/6), der Graf kehrt schon nach vier Tagen zurück (`respawnTage:4`) und mit einem Heer wie beim ersten Mal (26/17/9/4/3 × (1+Tag/10)),
  Zauberwald ohne Startbesatzung (`garX:0`). **Das Modell taugt hier nicht mehr:** 9 % Siege (32 Partien; ohne Rückkehr 31 %), es holt das sechste Sägewerk erst um Tag 23 –
  Kapitel III wird wie II über das Probespiel abgestimmt. Schreine: Inferno, Wiederbelebung, Blitzschlag (`spSet`). Entfernte Städte hinterlassen Weg statt Lücke.
- **Entwicklung je Kapitel gespeichert (`devM`, 23.12.2026):** bisher gab es je Held nur einen Stand, der überschrieben wurde – wer ein Kapitel noch einmal spielte, begann mit dem
  Stand von dessen Ende (Zuzanne startete die Wette beim zweiten Probespiel mit Stufe 7, Inferno, Lawine, Versteinern; das hat den Durchlauf an Tag 19 mit erleichtert).
  Bei `devAlle` merkt `campFinish` den Stand zusätzlich je Kapitel, `campDevFor` nimmt den vom letzten Kapitel **davor**. Alter Fortschritt ohne `devM` gilt nur für Kapitel, die noch
  nicht geschafft sind. Die erste Kampagne ist unverändert. Startzauber allgemein: Magier beginnen mit einem ausgelosten Zauber (Bergelfen: Bergnebel oder Arnika, sonst Magischer
  Pfeil, Segen, Eile, Steinhaut, Verlangsamen), Krieger ohne.
- **Drittes Probespiel von Kapitel III (23.12.2026, Sieg an Tag 19, kein Kampf verloren):** der Spieler nahm nur fünf Sägewerke und kein sechstes – das Hauptheer rückte nie aus, der
  Graf stand bis zum Schluss mit vollem Heer neben der Stadt, Loni (87 400) schlug an Tag 19 die Gräfin (46 500). Die Wette endete 4:0, neun Sägewerke blieben bei der Gräfin.
  Die Heldinnen starteten noch mit Stufe 7 (Beginn vor der `devM`-Korrektur). **Offen (Vorschlag an den Spieler):** Hauptheer rückt spätestens an einem festen Tag aus, der Graf
  greift ein, wenn sich jemand der Stadt nähert, Bad Reichenhall erst angreifbar nach zehn Sägewerken.
- **Kapitel III, der Graf als Torwache (23.12.2026, Entscheidung des Spielers nach dem dritten Probespiel):** die Partei der Gräfin bleibt immer auf `hold`, das Ereignis `abmarsch`
  entfällt. Neue Regel `zurueck:{hero:'Graf vom Inn',stadt:'Bad Reichenhall',nah:4,heim:[12,23],kind:'wood',nach:'heer',tage:2}`: der Graf schläft vor der Stadt; betritt ein Held
  des Spielers ein Feld im Umkreis von vier Feldern um die Stadt, greift der Graf sofort an (`campTorwache` in `moveHero`, der Marsch endet davor) – nur wenn er selbst an der
  Stadt steht. Ab zwei Tagen nach der Bekanntmachung holt er in seinem Zug Sägewerke zurück, die der Spieler hält, und sonst nichts (`campZurueckZug`); hält der Spieler keine
  mehr, geht er heim. Die Bekanntmachung fährt nicht mehr zur Stadt (kein `cam`). Die Wiederkehr nach vier Tagen bleibt. Das Spielermodell kommt damit gar nicht mehr durch
  (0 von 24 bis Tag 45, es greift die Torwache nie an) – Abstimmung nur noch über das Probespiel.
- **Kapitel III, Korrektur der Torwache (23.12.2026, Klarstellung des Spielers):** (1) das Aufwecken über Sägewerke bleibt zusätzlich – **ab dem siebten** wacht die Partei auf
  (`abmarsch`, `count:7`, `wake:[1]`), der Graf zieht dann als gewöhnlicher Gegner aus und greift an; die Regel `zurueck` gilt nur, solange die Partei auf `hold` steht.
  (2) **Der Graf unterbricht den Zug des Spielers nicht mehr**, wenn man nur in seine Nähe oder in Sicht der Stadt kommt: in seinem eigenen Zug greift er an, wer auf vier Felder
  an der Stadt steht; wer die Stadt selbst angreift, muss zuerst an ihm vorbei (`campTorwache` nur noch für das Stadtfeld, mit Kampffrage; danach geht der Angriff auf die Stadt
  weiter). (3) **Spielermodell:** `kampagne2-sim.js` bündelt bei `zurueck` alle Truppen auf die stärkste Heldin und greift an, sobald sie `MODELL_FAKTOR` (Standard 1,2) mal so stark
  ist wie Graf, Gräfin und Besatzung zusammen. Vorläufe mit je 24 Partien bis Tag 45: Faktor 1,0 → 17 % Siege (Angriff im Median an Tag 31), Faktor 1,2 → 8 %, 8–9 Niederlagen,
  meist gegen den ab Tag 23–25 geweckten Grafen. Der Spieler gewann dreimal ohne verlorenen Kampf – das Modell bleibt deutlich schwächer als er.
  Kapitel IV: Sisi sagt am Ende des Intros „Doch zuerst holen wir uns Bad Reichenhall zurück.“ (Wortlaut des Spielers).
- **Städte des Spielers beginnen leer (`leereStaedte:1`, 23.12.2026):** der Spieler fand in Kapitel IV wieder eine Startbesatzung (Hallein: 26 Skelette, 15 Ghule, 5 Geister) und will
  das nicht je Kapitel prüfen müssen. In der ganzen zweiten Kampagne beginnt jede Stadt, die dem Spieler am Anfang gehört, ohne Besatzung, außer das Kapitel legt sie mit
  `garAdd`/`garX` ausdrücklich fest. Betraf noch Hallein (IV) sowie Zauberwald und Schöne Au (VII). Hallein ist außerdem klein (`ohne:['d3']`: zwei Behausungen und Taverne).
  Ein Test geht alle Kapitel durch. **Ausnahme Finale (`mitBesatzung:1`, Entscheidung des Spielers):** Zauberwald und Schöne Au behalten ihre Besatzung, und die drei Städte sind ein
  wenig ausgebaut (Berchtesgaden: dritte Behausung, Taverne, Magiergilde I; Zauberwald: Rathaus; Schöne Au: Magiergilde I).
- **Kapitel IV, Sackgasse im Süden (24.12.2026, Spielstand des Spielers):** der Steig von der Saalachstraße herüber (um 16–19/44–48) trifft erst in Reihe 49 auf die Straße nach
  Berchtesgaden; der Ausschnitt endete bei 48, Sisi stand am Ostende fest. Ausschnitt jetzt `[0,0,49,50]` (50×51), Test prüft den Durchgang nach Ost und West.
  Offen (Vorschlag an den Spieler): die verschütteten Steige am Untersberg wieder öffnen und Loni am Hochthron selbst wachen lassen.
- **Kapitel IV umgebaut (24.12.2026, Entscheidung des Spielers):** einziges Ziel **„Besteige den Hochthron am Untersberg“** (Bad Reichenhall ist freiwillig, Sisis Satz dort bleibt;
  der gestern ergänzte Intro-Satz „Doch zuerst holen wir uns Bad Reichenhall zurück.“ ist wieder entfernt). **Alle vier Steige offen** (die drei Felsriegel `raster` sind weg), an jedem
  ein Trupp Elfen (`hueter:1`: Nord 10 Mooshüter 29/23, West 6 Eulenreiterinnen 26/27, Ost 24 Klingentänzerinnen 33/26, Süd 26 Wetterruferinnen 28/30), **Loni am Gipfelkreuz**
  (28/26); gewonnen wird weiter nur, wenn Loni geschlagen ist (`noHero`). **Nur wilde Kreaturen und Elfen** im Westen, Süden und am Untersberg (`monNur:'neutral'` mit neuem
  `monNurZone`, Elfen bleiben; `noJoin:['elves']`). Vorlauf Modell (24 Partien): 54 % Siege, Median Tag 31 (vorher 87 % / Tag 27 – ohne Stadtziel, Hallein leer).
  **Messung mit 100 Partien bis Tag 45: 38 % Siege, Median Tag 33, 29 Niederlagen (alle Helden und Städte verloren), 33 offen; in 80 Partien ging die Startstadt verloren.**
  Der Spieler gewann den alten Stand an Tag 20 mit 28 von 29 Kämpfen – das Modell ist hier wieder deutlich schwächer als er (leere Städte treffen es härter).
- **Kapitel IV, Besatzungen (Entscheidung des Spielers):** Fenja und Zuzanne ziehen weiter umher, lassen aber die Hälfte der Besatzung zurück (`keep:0.5` für Bad Reichenhall und Berchtesgaden; Berchtesgaden bekommt dieselbe Besatzung 40/20/10). Vorlauf Modell (24 Partien): 17 % Siege, 11 Niederlagen – für das Modell jetzt hart, der Spieler gewann den alten Stand an Tag 20 mit dreifacher Übermacht.
- **Probespiel von Kapitel V (24.12.2026): verloren an Tag 5 nach drei Minuten.** Bischofswiesen (Tag 2) und Bad Reichenhall (Tag 3, 81 600 → 66 900) genommen, dann vor
  Berchtesgaden Zuzanne geschlagen (45 500) und ohne Pause gegen die Besatzung (62 100) gefallen. **Ursache: die Kampffrage nannte vor einer Stadt mit Held nur die Stärke des Helden**
  (allgemeiner Mangel, jetzt behoben: `foeStr(o)` = Held und Garnison zusammen, Changelog 170).
- **Kapitel V umgebaut (24.12.2026, Entscheidungen des Spielers):** (1) **zwei eigene Einheiten**: neu `bergschuetze` „Schütze des Berges“ (Stufe 4, Fernkämpfer, `el:1`, Bild
  `einheiten/bergschuetze`); alle Heere des Kaisers bestehen nur noch aus Rittern und Schützen des Berges, gleich stark wie vorher (V: 69/45, Besatzung Berchtesgaden in VI: 32/21,
  Finale: Kaiser 106/70, Tassilo 24/16, Graf vom Inn 27/18). (2) **Nachschub statt Anheuern** (`nachschub:[['bergritter',6],['bergschuetze',5]]`, `campNachschub` zum Wochenbeginn
  in jede Stadt des Spielers); **die Städte öffnen sich nicht** (`openTown` bricht bei `ohneAnwerben` mit Hinweis ab), der Nachschub geht beim Betreten von selbst ins Heer.
  (3) **Bischofswiesen und Marktschellenberg entfernt**, der Kaiser startet am Hochthron; **vier von sechs Städten** statt fünf von acht (Text des Knappen: „Vier Städte.“).
  Im Finale sind die beiden Dörfer ebenfalls weg: die Alten um Loni und die Freunde um Arne rücken ohne eigene Stadt an. Offen: der Kaiser als eigene Figur auf dem Schlachtfeld
  (ändert die Regel des Finales) – als nächster Schritt.
- **Finale: der Kaiser steht selbst auf dem Schlachtfeld (24.12.2026, Wunsch des Spielers):** neue Einheit `kaiser` „Der Kaiser“ (ein Trupp aus einem Mann, so groß wie ein Drache
  `sz:1.45`, Bild `einheiten/kaiser`), als erster Trupp in seinem Heer im Finale. **Wurzelgriff und Bergschlaf zählen nur, wenn sie ihn selbst treffen** (`campKaiserZauber(sp,tg)`,
  sonst „… muss den Kaiser selbst treffen“); Rabenruf wie bisher. Er fällt und steht wie die anderen Trupps wieder auf. Im Kaiserkapitel (V), wo man ihn selbst führt, steht er
  nicht auf dem Feld.
- **Messung Kapitel V nach dem Umbau:** das Modell darf Städte mit fester Besatzung nur mit `STADT=1` angreifen (ohne: 0 von 100, alle offen – Messfehler, nicht das Kapitel).
  Mit `STADT=1 MON=2.5`, 24 Partien: 24 Siege, Median Tag 24, Heer des Kaisers wächst durch den Nachschub (81 000 → 99 000 an Tag 28). Vorher (fünf von acht, ohne Nachschub):
  90 %, Tag 29, 81 600 → 59 800. Das Kapitel ist für das Modell leichter geworden; Nachschub notfalls kleiner.
- **Paracelsus ohne Prolog-Stand (24.12.2026):** der Spieler startete Kapitel IV neu, Paracelsus kam mit Stufe 4. Sein Prolog-Stand lag nur im alten Einzelstand und wurde beim Sieg
  in IV überschrieben; `devM[0]` gab es noch nicht. Näherung: war ein Held in einem früheren, geschafften Kapitel schon eigener Held und fehlt ein Stand von davor, gilt der letzte
  bekannte (`campFrueherEigen`). Neue Durchläufe speichern je Kapitel und sind genau.
  Der Ersatzstand wird beim ersten Verwenden als Stand jenes früheren Kapitels eingefroren (`devM[k0]`) – sonst hätte jeder weitere Sieg im selben Kapitel den Helden für den
  nächsten Neustart besser gemacht (Hinweis des Spielers). Im Normalfall gibt es diese Lücke nicht: ein Kapitel beginnt immer mit dem Stand vom Ende des Kapitels davor.
  **OFFEN – wieder ausbauen:** dieser Behelf (zweiter Fall in `campDevFor`, `campFrueherEigen`, Test „Paracelsus aus dem Prolog“/„eingefroren“) soll raus, sobald der Spieler
  Kapitel IV fertig getestet hat (seine Bitte vom 24.12.2026). Danach gilt nur noch: Stand vom letzten Kapitel davor, sonst der Startwert des Kapitels.
- **Elfen verlassen den Bannwald auch unterwegs nicht (24.12.2026):** der Test „Kapitel I – Computer spielt beide Seiten“ schlug in etwa einem von 76 Läufen an (einmal im Vorschau-Lauf): Loni stand auf dem Weg zu einem Ziel im Gebiet eine Reihe außerhalb. `findPaths` lässt Computerhelden mit `aiZone` jetzt keine Felder außerhalb betreten (wer schon draußen steht, darf zurück). 110 Probeläufe ohne Fall; Kapitel I im Vorlauf (24 Partien) 83 %, Median Tag 31.
- **Zweites Probespiel von Kapitel IV (24.12.2026, neuer Stand): Sieg an Tag 7, neun Kämpfe, keiner verloren – „zu einfach“ (Spieler).** Paracelsus legte beide Startheere
  zusammen (37 900 an Tag 6), nahm den Nordsteig (10 Mooshüter, 2 950) und schlug Loni (26 900). Die drei Elfenheldinnen und beide Städte kamen nie ins Spiel, drei Steigwachen
  blieben unberührt. **Danach:** Loni doppelt so stark (120 Meisterschützinnen, 60 Sturmruferinnen, 36/20/10 – 57 700), Steigwachen dreifach (je etwa 9 000). Startheere: Sisi
  11 100, Paracelsus 5 300. Nicht neu gemessen (das Modell kam schon vorher nur auf 17 %).
- **Schwierigkeit der Computergegner (24.12.2026, Entscheidung des Spielers):** Kapitel IV (Elfen) und Kapitel V (Sisi und Elfen) `hard` statt `normal`; im Finale Sisi `brutal` wie der Kaiser (vorher `hard`). Übrige Kapitel `normal`. Das Kaiserkapitel hat jetzt ein Bild in der Kapitelübersicht (`pic[5]` = Porträt des Kaisers). Nicht neu gemessen.
- **Bedienung im Kaiserkapitel (24.12.2026, Rückmeldungen des Spielers):** lange Meldungen bleiben länger stehen (`toastDauer`: 3,4 s bis etwa 36 Zeichen, dann 55 ms je Zeichen, höchstens 9 s – gilt im ganzen Spiel, Changelog 171); der Knopf „Stadt“ zeigt den Hinweis auch ohne eigene Stadt (`A.townBtn`); „Bauen“ in der Leiste ist ausgegraut (`nextTarget` und `nextBuildTown` nennen bei `ohneAnwerben` keine Stadt).
- **Nachschub als Dialog (24.12.2026):** der Hinweis zum Wochenbeginn im Kaiserkapitel war dem Spieler als Meldung „viel zu kurz“. `campNachschub` merkt den Text in `G.camp.vars.nach`, `campTurn` zeigt ihn zu Beginn des eigenen Zugs als Dialog (Bild Ritter des Berges, Titel „Nachschub aus dem Berg“, nennt die Städte beim Namen). Mehrzahl über `U[k].pl` („Schützen des Berges“). Text von mir, noch nicht abgesegnet.
- **Drittes Probespiel von Kapitel IV (26.12.2026, Elfen auf „schwer“, Loni doppelt): verloren an Tag 10.** Zuzanne schlug Paracelsus an Tag 3 (26 100 gegen 10 600) und an Tag 6
  (36 200 gegen 24 600), nahm Salzburg (Tag 8) und Hallein (Tag 10); Loni und die Steige wurden nie erreicht. **Messungen (je 100 Partien bis Tag 60, `DEV` = Stand des Spielers):**
  schwer + Loni doppelt 1 % (92 Niederlagen), schwer + Loni alt 0 % (93), normal + Loni doppelt 36 % (Median Tag 46, 11 Niederlagen) – die Stufe entscheidet, nicht Loni.
  Kurztests (24 Partien, schwer): nur halbe Startheere 0 %, nur warten bis Tag 8 8 %, bis Tag 15 4 %, beides zusammen 33 %. **Gebaut:** die Elfen warten die erste Woche
  (`hold:1`, Ereignis `auf` an Tag 8 mit `wake:[1]`), Startheere von Zuzanne, Fenja und Lina halbiert (27/14/9/5, 22/11/8/3, 15/8/4). **Messung mit 100 Partien: 17 % Siege
  (Median Tag 51), 42 Niederlagen, 41 offen, Startstadt in 98 verloren** – für das Modell so hart wie der Stand vom 24.12., den der Spieler an Tag 7 gewann.
- **Kapitel IV, Vorschlag des Spielers (26.12.2026, ersetzt das Warten bis Tag 8):** halbe Startheere bleiben, die Elfen ziehen wieder ab Tag 1 los (`hold` und Ereignis `auf`
  wieder entfernt – „Tag 8 ist arg spät“), dafür bleibt die **ganze** Besatzung in Bad Reichenhall und Berchtesgaden (`keep:1` statt 0,5; die Heldinnen nehmen nichts mit).
  Kurztests (24 Partien, `STADT=1`): 25 % Siege, 0 Niederlagen; zusätzliches Warten bis Tag 4/5 brachte nichts (21 % / 13 %). **Messung mit 100 Partien (`STADT=1`, bis Tag 60):
  34 % Siege (Median Tag 44), 0 Niederlagen, 66 offen, Startstadt in 26 verloren (vorher 98).** Messen dieses Kapitels ab jetzt immer mit `STADT=1` (Städte haben `keep:1`).
- **Weiterspielen immer ganz oben (26.12.2026, Wunsch des Spielers):** `campListe` zeigt für jede Kampagne mit laufendem Kapitel ganz oben einen Knopf „▶ Weiterspielen“ (Kampagne · Kapitel · Tag, `A.campResume`); auf der Kapitelseite (`campPage`) und im Tutorial (`tutPage`) steht er direkt unter der Kopfzeile, über Bild und Beschreibung (`.wspiel`). **Hochthron in Kapitel IV:** solange Loni steht, kommt nur noch die Meldung der Wächterin – `campBewacht(o)` hält Weitblick und Erfahrung zurück (nur Aussichtspunkte; die Maibäume der ersten Kampagne sind nicht betroffen). Läuft genau eine Kampagne, bereitet `menuPrewarm` ihre Karte schon in der Auswahl vor. Die Auswahl gibt es nur bei mehr als einer sichtbaren Kampagne (vor der Veröffentlichung also nur auf der Vorschau). Changelog 172. **Belagerungsbild der Bergelfen:** `img/kampf/burg_elves.webp` (Entwurf b, vom Spieler gewählt).
- **Berichtigung und viertes Probespiel von Kapitel IV (26.12.2026):** das Warten bis Tag 8 (`hold`, Ereignis `auf`) war entgegen dem Eintrag oben **nicht** entfernt worden (die
  Änderung wurde nicht gespeichert); die „34 %“ galten für warten + halbe Heere + `keep:1`. Der Spieler gewann genau diesen Stand an Tag 21 mit 17 Kämpfen ohne Niederlage:
  Paracelsus 40 000 an Tag 8, 63 000 an Tag 15, 86 800 gegen Loni (53 800); die Elfenheldinnen kamen nie über 14 000 und griffen kein einziges Mal an – wieder zu leicht.
  **Jetzt wirklich entfernt** (Test hält es fest). Messung mit 100 Partien (`STADT=1`, sofort los, halbe Heere, `keep:1`): **19 % Siege (Median Tag 42), 0 Niederlagen, 81 offen,
  Startstadt in 43 verloren.** Heere auf drei Viertel, 100 Partien: 5 % Siege, 0 Niederlagen, 95 offen, Startstadt in 74 verloren. Kurztests (24 Partien): Heere auf drei Viertel 0 % / 2 Niederlagen / 22 offen, volle alte Heere ebenso, volle Heere mit `keep:0.75` 20 Niederlagen.
  Der Spieler ist hier etwa doppelt so stark wie das Modell (40 000 gegen 22 000 an Tag 8). **Entscheidung des Spielers: drei Viertel** (Zuzanne 41/21/14/8, Fenja 33/17/12/5, Lina 23/12/6 – genau der gemessene Stand).
- **Kapitel V neu gebaut: „Des Kaisers Zorn“ (26.12.2026).** Entscheidungen in `KAMPAGNE-2.md` (letzter Abschnitt). Man spielt Sisi und Paracelsus (Ausschnitt wie Kapitel IV,
  `rect:[0,0,49,50]`, Fingerabdruck `fd68ae0e`), Salzburg mit Zitadelle, Hallein ausgebaut, Bad Reichenhall ohne Besatzung. Neue Bausteine:
  `halten:{stadt,tage}` + `haltenSay` (Niederlage, sobald die Stadt fällt: `campStadtFall` in der Stadteroberung; Platzhalter `{halten}` = Resttage; Sieg über ein Tagesereignis `day:22`),
  `tabu` am Helden (unangreifbar, nur Hinweis – der Kaiser am Hochthron), `see` mit `town` (Stadt zum ersten Mal sichtbar), **`los`/`losDanach` im Ereignis → `campLos`**: ein
  Computerheld bekommt ein Heer und feste Ziele (`h.befehl`), tritt bei `von` neu an, wenn er gefallen ist, `neben`/`sofort`/`cam` für Auftritte vor den Augen des Spielers;
  `campBefehlZug` zieht ihn jeden Tag (in `aiTurn` vor der `idle`-Prüfung), greift versperrende Helden und Wächter an und bleibt am letzten Ziel stehen. Die Parteien Kaiser
  und Elfen sind `idle` – außer den Befehlen tun sie nichts. Paladine in `KAISER_NAMEN` (Roland, Olivier, Erzbischof Turpin).
  **Ablauf:** Tag 1 Roland überrennt Bad Reichenhall (nach der Eröffnung, kampflos, bleibt dort) · sobald Berchtesgaden in Sicht kommt, erscheint Olivier drei Felder davor, nimmt es
  und bleibt · Tag 4 Roland → Salzburg (20 Ritter/13 Schützen ≈ 22 000) · Tag 8 Turpin vom Berg → Hallein, Salzburg (33/21 ≈ 36 000) · Tag 15 Roland (38/25 ≈ 42 000) und Turpin
  (33/21) · Tag 22 Sieg. **Messung:** `tests/kampagne2-sim.js` spielt Missionen mit `halten` als reinen Verteidiger (kauft nur Truppen, alle Helden in die Stadt, kein Ausbau, keine
  Ausfälle; `SET="window.MODELL_FREI=1"` = altes Modell, `MODELL_BAUT=1` = KI-Stadtzug). 100 Partien: **14 % Siege**, Niederlagen meist an Tag 17–19 (dritte Welle). Kurztests
  (24 Partien): Wellen 30/20 + 34/22 + 30/20 → 54 %, 36/24 + 44/28 + 36/24 → 0 %. Der Verteidiger ist die untere Grenze (sein Heer wächst nur von 33 000 auf 40 000, weil er nichts
  ausbaut). Das alte Kaiserkapitel (Kaiser spielbar, `ohneAnwerben`, `nachschub`, `campNachschub`, `campSperre`) ist als Mission entfernt; die Funktionen stehen noch ungenutzt im
  Code und können weg, sobald das neue Kapitel abgenommen ist (**29.12.2026 aufgeräumt:** `nachschub`/`campNachschub` samt Dialog über `vars.nach`, `tabu` und `bauAb` sind aus dem
  Motor entfernt; `ohneAnwerben` und `campSperre` bleiben, Kapitel VI benutzt sie). **Texte von Claude, noch abzusegnen:** Eröffnung (Sisi/Paracelsus/Knappe), drei Wellen-Sätze, Berchtesgaden,
  Schluss (Paracelsus/Sisi), Niederlage, Davids neuer Satz am Anfang von Kapitel VI, Missionsbeschreibung, Hinweis am Kaiser. Der Satz des Knappen zu den drei Wochen ist vom Spieler gewählt („Drei Wochen, schätze ich. Länger hat sein Zorn noch nie gehalten.“ – die Frist steht nicht in der Sage). Der Glocken-Wortwechsel entfällt, „Wir sind beide Kaiser“ kommt, wenn Sisi dem Hochthron nahe ist (`r:5`).
- **Kapitel V, Feinschliff nach den ersten Rückmeldungen (26.12.2026):** Roland wird in der Eröffnung nur vor Bad Reichenhall gezeigt (`losDanach` ohne `sofort`, Kamera bleibt bei ihm), die Stadt nimmt er erst im Zug des Kaisers am Ende von Tag 1. **Der Untersberg bleibt ganz verdeckt** (`erzDunkel:1`: der Knappe schwenkt in diesem Kapitel nicht auf seinen Berg; die Eröffnung läuft ganz vor den beiden Bildern; die Ansage zu Turpins Aufbruch ohne Kamera). Die Zeile „Raben am Untersberg: n“ steht auf keiner Kapitelseite mehr. Schlussbild `raben-mauer` = Fassung c mit dem Untersberg mittig. Porträts: Olivier b, Turpin d (gerader Streitkolben), Roland a (vorläufig).
- **Kapitel V, erstes Anspielen des Spielers (26.12.2026) – Fehler und Wünsche:** (1) **Roland stand vor Salzburg und griff nicht an:** die Schonfrist `townGrace` (Computer greifen Städte
  des Spielers je nach Stufe erst ab Tag 8/15 an) galt auch für die Paladine – `ohneSchonfrist:1` schaltet sie für die Mission ab. Messung danach (100 Partien, Verteidiger): wieder
  **14 % Siege**, Roland fällt im Median an Tag 8. (2) Hinweis am Kaiser als Dialog des Knappen statt Meldung („war gleich weg“). (3) **Olivier** wird nicht mehr vor die Stadt gesetzt und
  zieht nicht mehr mitten im Zug des Spielers: er bekommt den Befehl, sobald Berchtesgaden in Sicht kommt, und läuft im nächsten Zug des Kaisers den ganzen Weg vom Südsteig herunter
  und nimmt die Stadt (`eil:1`: bis zum ersten Ziel reicht die Bewegung). (4) **Todesritter erst ab Tag 8** (`bauAb:{d6:8}` in `campBauOk`; an Tag 2 ging zu schnell). (5) **Minenwacht**
  (`minenwacht:[28,25]`, `campMinenwacht`/`campAuftragZug`): nimmt der Spieler das Goldloch neben dem Kaiser, holt es der nächste freie Paladin zurück und kehrt auf seinen Posten zurück
  (`h.auftrag`; ein Befehl geht vor).
- **Kapitel V, zweite Runde nach dem ersten ganzen Durchlauf des Spielers (26.12.2026; verloren an Tag 16):** Verlauf: Tag 8 Roland (21 400) an Sisi in Salzburg (50 600) zerschellt,
  Tag 9 Ausfall gegen Turpin (44 400 gegen 36 200, Rest 26 600), Tag 10 Hochthron und Goldloch, Tag 12 Sisi (37 400) und danach Paracelsus (7 300) greifen Olivier in Berchtesgaden an
  (43 800) und fallen beide; Tag 16 nimmt Roland (42 200) Salzburg gegen 16 400 Besatzung. Die Wellen 1 und 2 waren zu schaffen, verloren hat der Ausfall gegen Olivier.
  **Geändert:** (1) gefallene Paladine treten **immer am Berg** neu an (`von:[27,27]` für Roland statt vor Bad Reichenhall). (2) **Todesritter nicht sperren** (`bauAb` wieder raus, die
  Funktion bleibt), stattdessen startet Salzburg kleiner: Zitadelle, Markt, Taverne, drei Behausungen, **ohne** Vampire, Magiergilde, Liche – zum Todesritter fehlen vier Bautage,
  12 500 Gold und mehr Holz/Erz/Kristall (20/30/8), als man hat (15/15/4); Hallein wie in Kapitel IV klein. (3) Wellen dazu leicht gesenkt: Tag 8 Turpin 30/20, Tag 15 Roland 34/22 und
  Turpin 30/20. Der Verteidiger im Messskript baut jetzt nach dem Anwerben ein Gebäude je Tag. **Messung (100 Partien): 9 % Siege**, Verteidiger 33 800 / 39 100 / 34 800 an Tag 4/10/17
  (der Spieler hatte an Tag 8 schon 50 600). (4) **Der Kaiser ist angreifbar** (kein `tabu`, kein Hinweis mehr), dafür 300 Ritter und 200 Schützen (über 300 000), und wer ihn
  schlägt, sieht ihn sofort wieder aufstehen (Ereignis `steht`, `rep`, `losDanach` mit `bleib`; `ruht` hält ihn aus der Minenwacht). (5) **Bilder statt Schwarz:** Eröffnung mit drei
  verschiedenen Bildern (Erwachen, Landkarte, Schwert), Turpins Aufbruch, „Jetzt kommen sie beide“, Niederlage – kein Satz des Knappen steht mehr vor Schwarz.
- **Kapitel V, dritte Runde (26.12.2026):** Roland startet am Rand der Sicht von Bad Reichenhall (`at:[15,26]`, auf der Straße vom Berg). Eröffnung mit vier verschiedenen Bildern
  (`raben-karte-weit` beim Satz des Kaisers, `raben-karte` nah beim Satz des Knappen). **Heere des Kaisers verteilt** (`breit:[1]` → `campBreit`: alle sieben Plätze, Ritter und Schützen
  im Wechsel, der Kaiser in der Mitte; Kopfzahl gleich). **Todesritter erst nach dem ersten Angriff – ausdrücklich ohne Sperre** („Keine Sperre! Einfach nicht genug Ressourcen und Zeit!“): `bauAb` ist wieder
  draußen. Salzburg und Hallein beginnen nur mit Skeletten und Ghulen (Salzburg dazu Zitadelle, Markt, Taverne); bis zum Todesritter fehlen fünf Gebäude (frühestens Tag 5, Roland greift
  am Ende von Tag 5 an) und 14 000 Gold, 25 Holz, 35 Erz, 8 Kristall bei Startmitteln 5 000/10/5/0 (`pl[0].res`). In der Nähe liegen etwa 45 Holz, 18 Erz, 15 Kristall; Erz am Markt kostet 250 Gold.
  **Verteilung und Messung (Entscheidung des Spielers: nicht alle sieben Plätze, nur beim Kaiser; etwas mehr Truppen):** `breitPlaetze:4` – Paladine in vier Trupps, der Kaiser (`ruht`) in sieben.
  Je 100 Partien mit dem Verteidiger (kleiner Start, knappe Mittel): Truppen unverändert 32 %, **+5 % 16 %**, +10 % 2 %, +15 % 2 %, +30 % 0 %, +50 % 0 % – die Schwelle ist scharf.
  Eingetragen +5 %: Roland 21/14 (Start und Tag 4), Turpin 32/21 (Tag 8 und 15), Roland 36/23 (Tag 15); Olivier unverändert 40/26.
  Davor – mit den auf sieben Plätze verteilten Heeren gewann der Verteidiger 100 von 100 (verteilte Trupps sind im Sturm auf die Zitadelle viel schwächer: Roland 38 700 gegen 41 600 in
  Salzburg gewinnt mit zwei Trupps und verliert mit sieben); die Wellen müssen dafür größer werden. Sieben Trupps für alle lagen nur auf dem Sitzungs-Zweig. Die vorläufigen Bilder (Karte, Turpin, beide, gefallen) sind vom Spieler bestätigt.
  Der Online-Test „Wiederholen“ (Zeitmessung) läuft jetzt einzeln (`serial`); Lehren für Tests stehen in `CLAUDE.md`.
- **Kapitel V, zweiter ganzer Durchlauf des Spielers (26./27.12.2026): Sieg an Tag 22, 9 Kämpfe, keiner verloren – „macht Spaß, man hat ein bisschen Angst vor den Paladinen“, aber „etwas zu schwach“.**
  Alles Heer auf Paracelsus: Tag 6 Roland auf offenem Feld abgefangen (41 300 gegen 22 700), Tag 11 Turpin an Salzburg zerschellt (35 500 gegen 50 100), Tag 15 Turpin gleich am Berg
  gestellt (51 900 gegen 37 800, Rest 36 000), Tag 16 Roland an Salzburg (40 800 gegen 50 600, Rest 24 800). Holz und Erz waren die ganze Zeit knapp (Tag 8: 0 Holz, 3 Erz), Liche erst
  an Tag 15, Todesritter an Tag 22 – „gar keine Zeit und Ressourcen mehr, sie zu nutzen“. **Geändert (27.12.2026):** Paladine +15 % (Roland 24/16, Turpin 37/24); **vier Wellen statt drei:**
  Tag 4 Roland, Tag 8 Turpin, **Tag 12 Roland noch einmal** (38/25, er sagt es selbst an), **Tag 17 der große Schlussangriff** (Roland und Turpin je 46/30, Bild „beide“). Ausbau: Salzburg und
  Hallein wieder mit drei Behausungen, **jede Stadt mit Rathaus** (Hallein, Bad Reichenhall neu); Startmittel bleiben 5 000/10/5/0, keine Sperre.
  Messung (100 Partien, Verteidiger): **0 %** – er fällt meist an Tag 12–15. Der Verteidiger (33 000–38 000, sammelt nichts, macht keine Ausfälle) taugt hier nicht mehr als Maß: der Spieler
  hatte 41 000–52 000 und fing zwei Wellen im Feld ab; Maßstab ist jetzt sein Probespiel. Eröffnung: Paracelsus sagt „Er ist zornig, Majestät. Die Frage ist nur, wie lange.“ (vom Spieler gewählt),
  neu von Claude und noch abzusegnen: „Roland steht schon vor Bad Reichenhall.“ (Knappe), „Noch einmal, Kaiserin. Diesmal bringe ich mehr mit.“ (Roland, Tag 12).
- **Kapitel V, dritter und vierter Durchlauf des Spielers (27.12.2026, Stand mit vier Wellen):** erst **verloren an Tag 13** (Paracelsus stand weit im Osten, als Roland einen Tag nach seiner
  Ansage vor dem leeren Salzburg ankam), dann **Sieg an Tag 22 mit 17 Kämpfen ohne Niederlage:** Tag 6 Roland im Feld abgefangen (46 600 gegen 25 900), Tag 11 Turpin an Salzburg (44 000
  gegen 61 900, Rest 45 600), Tag 13 Roland (43 600 gegen 52 400, Rest 36 800), Tag 19 der Schlussangriff: Roland 52 600 gegen 73 500 (Rest 55 300), gleich danach Turpin 54 900 gegen
  60 200 (Rest 18 700). Todesritter an Tag 8 (nach dem ersten Angriff), Erz und Holz reichten diesmal. Ein angeheuerter Held nahm an Tag 19 das leere Berchtesgaden – Olivier war zur
  Minenwacht an den Berg gezogen. **Geändert:** der Schlussangriff bricht einen Tag später auf (Tag 18, Ankunft um Tag 20; Wunsch des Spielers).
  Dazu (Idee des Spielers, von Claude empfohlen und gebaut, noch nicht bestätigt): **Paladine greifen einen feindlichen Helden an, der auf ihrem Weg oder direkt daneben steht** (nicht in Städten),
  und ziehen danach weiter (`campBefehlZug`); zwei Felder neben dem Weg bleibt man unbehelligt. Die Alternative des Spielers wäre ein Satz gewesen, warum der Paladin nicht angreift.
- **Kapitel V, fünfter Durchlauf des Spielers (27.12.2026, Stand mit Angriff am Weg): verloren an Tag 13.** Tag 6 Roland an Salzburg (25 900 gegen 45 700, Rest 32 800); **Tag 9 greift
  Turpin Paracelsus auf offenem Feld an** (neue Regel, er stand an Turpins Weg): 40 100 gegen 44 600, gewonnen, aber nur 22 800 übrig – ohne Zitadelle doppelt so teuer wie im Sieg davor.
  Tag 11 nimmt Sisi das leere Berchtesgaden (Olivier war zur Minenwacht am Berg), Tag 12 holt Olivier es zurück. Tag 13: Roland (46 300) schlägt Paracelsus in Salzburg (39 900) und
  behält 7 200. Erz war wieder knapp (Tag 8: 2), Todesritter erst an Tag 13. Bilanz mit vier Wellen: ein knapper Sieg (Rest 18 700), zwei Niederlagen an Tag 13 – die dritte Welle
  kommt vier Tage nach der zweiten und trifft den Spieler vor der Erholung. Vorschlag an den Spieler (offen): dritte Welle etwas kleiner oder einen Tag später.
- **Kapitel V, sechster und siebter Durchlauf (27.12.2026, Stand 9e287fd): verloren an Tag 20 und an Tag 21** (der siebte nach einmal Neuladen von Tag 17, einen Tag vor dem Ziel:
  Roland 50 900 gegen 47 200 abgewehrt, Rest 9 100; tags darauf Turpin 52 600 gegen 30 100). **Nachstellung des Siegs vom Vormittag (Wunsch des Spielers):** die 16 Stände des
  gewonnenen Spiels in die jetzige Fassung geladen, Paracelsus mit seinem Heer (auf die im Kampfprotokoll vermerkte Stärke gebracht), Paladin frisch über `campLos`, Kampf vom Computer
  für beide Seiten. Eichung: der Rest stimmt mit dem des Spielers überein (Tag 11: 47 600 statt 45 600, Tag 13: 38 200 statt 36 800, Tag 19: 53 600 statt 55 300). Mit der neuen Regel
  greift Turpin Paracelsus an Tag 9 neben Hallein im Freien an (damals lief er vorbei). Kette mit denselben Käufen (Stärkezuwachs zwischen den Kämpfen wie im Sieg): **28 von 30 gewonnen,
  streng (Rest nach Tag 6 wie beim Spieler) 25 von 30**; verloren wird fast nur der letzte Kampf gegen Turpin. **Dieselbe Rechnung für das verlorene Spiel:** mit dem Heer des Spielers
  behält der Computer an Tag 11 im Mittel 40 300 (Spieler 26 400), an Tag 13 25 100 (Spieler 10 400) – beide Male lag der Spieler unter dem schlechtesten von 14 Läufen; Tag 20: 12 400,
  nur 8 von 14 gewonnen (Spieler 9 100). Die Wellen sind also schaffbar; entschieden haben zwei teure Kämpfe. Skripte nur im Scratch (`sieg_sim.js`, `verl_sim.js`), Ablauf hier beschrieben.
  **Nebenbefund:** Ein Held, der in einer Stadt steht, hat im Kampf nichts von der Zitadelle – `sDef` gibt die +3 Verteidigung nur der Garnison ohne Helden (`sd.town`); dem Spieler am
  27.12. fälschlich anders gesagt und berichtigt. Ob der Held den Bonus bekommen soll, ist eine Frage an den Spieler (gälte im ganzen Spiel).
- **Kapitel V, Berichtigung zur Nachrechnung (27.12.2026 abends): die Paladine sind je Spiel sehr verschieden stark, und die angezeigte Stärke zeigt es nicht.** `campLos` gibt jedem
  Paladin seine Stufe über gewöhnliche Aufstiege, die Fähigkeiten werden dabei ausgelost; `armyStr` rechnet nur Angriff, Verteidigung und Zauberkraft ein, nicht Angriffskunst (+30 %
  Nahkampf), Schießkunst (+50 % Fernkampf) oder Glück. Im Sieg des Spielers hatten die Paladine fast nur harmlose Fähigkeiten (Schluss-Roland: Aufklärung, Diplomatie, Intelligenz;
  Schluss-Turpin: Zauberei, Logistik, Feldscher), in den Niederlagen starke (Turpin Tag 9: Schießkunst 3 + Angriffskunst 3; Schluss-Roland einmal Schießkunst 3 + Angriffskunst 3, einmal
  Glück 3 + Angriffskunst 3). Mit dem echten Paladin aus dem Stand nachgerechnet (Skript `echt_sim.js`/`vgl_sim.js` im Scratch): gegen den Schluss-Roland des letzten Versuchs (52 560)
  gewinnt das Heer des Spielers (48 646) 1 von 24, gegen frisch ausgeloste Rolands gleicher angezeigter Stärke 3 bis 5 von 8. Die Aussage „der Spieler kämpft schlechter als der
  Computer“ im Eintrag darüber stimmt so nicht – sie verglich mit Durchschnitts-Paladinen. **Vorschlag an den Spieler (offen): feste Fähigkeiten je Paladin**, damit jede Welle in
  jedem Spiel gleich stark ist; danach Wellenstärken neu eichen.
- **Kapitel V: feste Fähigkeiten und Werte für die Paladine (27.12.2026, Entscheidung des Spielers: nur Führung und Wirkungsloses, Truppen unverändert).** Missionsschlüssel
  `fest:{wer:[Roland, Olivier, Erzbischof Turpin],sk:{fuehrung:3,landbesitz:3,aufklaerung:3},werte:{9:[5,6,1,2],10:[5,7,1,2]}}`, angewendet von `campFest(h,M)` in `campSetup`
  (nach den Aufstiegen) und in `campLos` (neu angetretene Paladine). Angriff/Verteidigung sind der Durchschnitt der bisher ausgelosten Werte. Ohne Logistik laufen alle gleich schnell:
  ohne Gegenwehr gemessen (`q64.js` im Scratch) greift Roland an Tag 6, Turpin an Tag 12 (Hallein Tag 9), Roland an Tag 14 und im Schlussangriff Turpin an Tag 19 bzw. über Hallein
  später, Roland an Tag 20 an. Angezeigte Stärken: 26 800 · 40 900 · 44 000 · 2×53 000, Olivier 44 200. Der Kaiser selbst behält seine ausgelosten Fähigkeiten. Test „raben: Kapitel V –
  die Paladine haben feste Fähigkeiten …“ (schlägt auf dem alten Stand an).
- **Kapitel V, erster Durchlauf mit festen Paladinen (27.12.2026, Stand 9a19175): Sieg an Tag 22, Urteil des Spielers „deutlicher Unterschied, Schwierigkeit gut so“.** Alle Paladin-Kämpfe
  im Freien, keiner an Salzburg: Tag 5 Roland greift Paracelsus am Weg an (26 800 gegen 40 800, Rest 35 500) · Tag 11 Paracelsus schlägt Turpin (58 700 gegen 40 900, Rest 47 500) · Tag 13
  schlägt Roland (62 300 gegen 43 600, Rest 46 000) · Tag 18 Turpin greift an (52 600 gegen 73 900, Rest 57 700) · Tag 19 Paracelsus schlägt Roland (64 800 gegen 52 600, Rest 31 300) ·
  Tag 20 schlägt Olivier (43 400 gegen 41 900, Rest 11 300), Berchtesgaden genommen – am Ende alle vier Städte. Verluste je Kampf 13–26 %, nur bei knappem Verhältnis (1,2 : 1) 52 %.
  14 800 Gold und volle Kasernen blieben übrig. Wellenstärken bleiben, wie sie sind.
- **Kapitel VI, erste Rückmeldung des Spielers (27.12.2026): „In den Städten, wo der Kaiser herrscht, sollte eine starke Garnison stehen – so stark, dass man sich nicht traut.“**
  Berchtesgaden 240 Ritter + 160 Schützen des Berges (172 700 statt 22 900). Zauberwald und Schöne Au bleiben neutrale Elfenstädte (im Finale gehören alle drei Elfenorte den Elfen;
  Nachfrage des Spielers), ihre Elfen-Besatzung ist 25-fach (`garX:25`, rund 125 000), und sie haben einen eigenen Hinweis (`zuText` je Stadt: „die Elfen haben die Tore geschlossen“,
  Satz von Claude, noch abzusegnen) statt „hier herrscht jetzt der Kaiser“. Alle drei bleiben verschlossen (`zu`) – am Ablauf ändert sich nichts. Test angepasst.
- **Kapitel VI, zweite Rückmeldung des Spielers (27.12.2026 abends):** (1) **Fehler „Der Anleger ist belegt“:** die Insel Christlieger hat drei Felder (Anleger, Bildstock, Landefeld); Laura
  wich vom Feld des Bildstocks aufs Landefeld aus. Jetzt `clear:[{name:'Insel Christlieger'}]` – Laura steht an der Stelle des Bildstocks, das Landefeld ist frei (Test prüft beide Anleger).
  (2) **Lehrmeisterinnen als Heldenmarken in Grün** (`lehreMarke`, `LEHRE_FARBE`, Porträt aus `img/helden`, geladen in `loadGameImgs`). (3) Leo heißt **„die Rabenruferin“** (Ort und
  Heldenbeschreibung; dort „die Rabenruferin, eine Zauberin …“, weil `perksOf` die Klasse am Wort „Zauber“ erkennt). (4) **Leo an der Blaueisalm** (`at:[9,56]`, Sackgasse südlich des
  Zauberwalds; die Ritter von Tag 15 stehen am Eingang `[9,54]`). (5) **Tobis Mutter an der Gotzenalm** (`at:[38,67]`, vom Schneefeld aus nicht zu sehen; zwei Zugänge: unter den Schuhen am
  Höhlenbären vorbei, von Süden übers Schneefeld). `CAMP_FP2[6]` = `4c5c5b2a`. **Offen (Fragen an den Spieler):** Reihenfolge, wenn man zuerst zu Leo geht (heute lernt man den Rabenruf
  sofort, Lauras Hinweis auf Leo passt dann nicht mehr) – Vorschlag: Reihenfolge erzwingen oder die Hinweise in die Folge-Ereignisse `zuLeo`/`zuMutter` verlegen; und ob Berchtesgaden im
  Finale dem Kaiser gehören soll (heute Startstadt des Spielers).
- **Kapitel VI und Finale, dritte Rückmeldung des Spielers (27.12.2026 spät):** (1) **Reihenfolge erzwungen** (Laura → Leo → Tobis Mutter; `after` an `leo`/`zuMutter`/`mutter`, Abfuhren
  `leoWeg`/`mutterWeg` mit `rep:1`, Ziel „Laura“ über `leoZiel` nur einmal). Sätze von Claude, noch abzusegnen: Leo „Haut ab. Erst die Wurzeln, dann die Raben. Laura, Insel, Königssee.“,
  Tobis Mutter „Ihr riecht nicht nach Raben. Kommt wieder, wenn Leo mit euch fertig ist.“ (2) **Karte geöffnet** (neuer Missionsschlüssel `oeffne:[[x,y],…]` in Weltkoordinaten, macht
  einzelne Wald-/Felsfelder zu Erde): `[32,58]` Nordostecke des Sees, `[32,62]`,`[31,63]` Ostufer, `[22,69]` Südwestecke, `[11,67]`,`[12,68]` vom Zauberwald nach Süden. Damit Rundweg um
  den Königssee und vom Zauberwald geradewegs zum Seeende (22 Schritte; vorher nur über das Gebirge im Osten). (3) **Tobis Mutter ganz im Südosten** (`at:[44,73]`, Ende des Schneefelds),
  die Ritter von Tag 8 stehen direkt vor ihr (`[43,73]`). Leo bleibt an der Blaueisalm. (4) **Ziele decken nichts mehr auf** (`goalAt` entfernt); Laura sagt „zu Leo, südlich vom
  Zauberwald“, Ziel „Suche Leo südlich vom Zauberwald“. (5) **Beschreibung** berichtigt: vor tausend Jahren war nur die Uralte dabei („… die drei Lehrmeisterinnen, die die alten Zauber
  noch können, mit denen er einst eingeschläfert wurde“). `CAMP_FP2[6]` = `1be484d2`. (6) **Finale: Berchtesgaden gehört dem Kaiser** (Startstadt des Kaisers, er baut und wirbt
  uneingeschränkt; Olivier steht mit festen Fähigkeiten und 27 Rittern/18 Schützen als Wache darin). Lina startet im Zauberwald (Taverne, Magiergilde, Besatzung), Fenja daneben, Zuzanne
  und Juli bei der Schönen Au. Bad Reichenhall bleibt neutral mit derselben Besatzung (`garX:0` + `garAdd`). `CAMP_FP2[7]` = `ae0ac39d`. Nebenbei: Helden mit vorgegebenen Zaubern (`sp`)
  bekommen so viel Wissen, dass das Mana für alle hintereinander reicht (David ohne mitgebrachte Entwicklung hatte nur 20 von 30). **Finale noch nicht neu gemessen und nie probegespielt.**
  (7) Drei Erzählbilder in Auftrag (`n35`–`n37`: Laura, Leo und Tobis Mutter lehren David und Julebär).
- **Kapitel VI, vierte Rückmeldung (27.12.2026 nachts):** Leo sagt vor Laura nur „Haut ab.“ (kein Hinweis, kein Ziel). **Gelehrt wird nur, wenn David und Julebär beide in der Nähe sind**
  (`beide:4`/`allein:4` in `campMatch`, `campBeide`: alle `must`-Helden im Umkreis 4 um den Ort – bei Laura reicht der Anleger am Ufer; in Messungen `UI.sim` immer erfüllt); sonst
  „Wo ist der andere? Ich erkläre das nicht zweimal.“ (vom Spieler gutgeheißen). Die Ritter von Tag 8 stehen nicht mehr vor Tobis Mutter, sondern an den beiden Zugängen zum Schneefeld
  (`[44,64]` Engstelle von Norden, `[38,70]` von Westen; zusammen sperren sie den Weg, Test). Am Start liegt der Magische Pfeil, der Blitzschlag an der Gotzenalm. Lehr-Bilder gewählt:
  Laura 1, Leo 1, Tobis Mutter 2. **Mehr Verstecktes:** sechs stärkere Wächter (je rund 4 000: Haberfeldtreiber am Blitzschlag, Schemen am Inferno, Spinnen an der Nordostecke des Sees,
  Wölfe an der Südwestecke, Tatzelwürmer im Schneefeld, Oger im Schneewinkel hinter der Blaueisalm), zwei bewachte Artefakte (Helm der Weisheit, Schild der Wacht), vier Truhen. Dichte
  danach je 100 begehbare Felder: Gegner 6,3 (vorher 5,2; andere Kapitel 3,4–5,9), Truhen 1,9 (1,3; sonst 0,4–1,9), Artefakte 0,9 (0,6; sonst 0,3–1,0). `CAMP_FP2[6]` = `f9060e84`.
  Offen: Tobis Mutters Abfuhr (Vorschläge beim Spieler), ob die Wochen-Ritter ganz entfallen.
- **Finale, Aufstellung nach Wunsch des Spielers (27.12.2026 nachts):** Lina und Juli im Zauberwald, David und Julebär an der Schönen Au, Zuzanne `[16,50]` und Fenja `[19,49]` an der
  Straße dazwischen. Die Alten dort, wo man sie in Kapitel VI fand: Leo an der Blaueisalm `[9,56]`, Loni bei ihr `[9,55]`, Tobis Mutter im Schneefeld `[44,73]`, Laura am Ufer vor ihrer
  Insel `[24,61]` (von der Insel selbst fand `findPaths` für eine Computerheldin keinen Weg zum Festland – nicht weiter untersucht). Arne `[13,2]` und Stefan `[14,1]` kommen von Nordwesten
  (Richtung Chiemsee); dort ist keine Straße, und Tassilo steht nur rund zwölf Felder entfernt. Dieselben `oeffne`-Felder wie in Kapitel VI. `CAMP_FP2[7]` = `2646d9d9`. Alle Helden im
  Süden sind zu Beginn von Kreaturen eingeschlossen (37–62 Felder ohne Kampf erreichbar) – wie in Kapitel VI muss man sich den Weg freikämpfen. Nicht gemessen, nie probegespielt.
- **Kapitel VI: Insel vergrößert, Tobis Mutter schläft (27.12.2026 nachts, Wortlaut des Spielers).** `oeffne` nimmt ein drittes Element (Gelände): drei Wiesenfelder an der Insel
  Christlieger (`[28,62]` zweites Landefeld am Anleger, `[29,61]`, `[28,60]`), in Kapitel VI und im Finale – David und Julebär setzen beide über (geprüft: 28/22 und 27/21). Wer zu früh
  zu Tobis Mutter kommt: „Tss, tss, tss.“ / „Sie schläft.“ `CAMP_FP2[6]` = `2445c2f7`, `[7]` = `222a1b10`. Die Wochen-Ritter stehen weiter an den Zugängen (Frage an den Spieler offen).
- **Leo umgezogen, Loni und Arne im Finale (27.12.2026 nachts, Plätze vom Spieler an der Rasterkarte gewählt):** Leo steht in Kapitel VI an der neuen **Schapbachalm** `[8,62]` auf
  `[7,63]`, tief im Schneewinkel südlich der Blaueisalm; ringsum sechs Wiesenfelder, der Fels `[5,64]` ist geöffnet (weiter nach Südwesten). `oeffne` setzt ein angegebenes Gelände jetzt
  immer. Die Ritter von Tag 15 stehen an beiden Zugängen (`[9,54]` Blaueisalm, `[4,66]` Südwesten; zusammen gesperrt, geprüft). Der Helm der Weisheit liegt an der Blaueisalm. Im Finale:
  dieselben Felder und die Alm, Leo dort, **Loni auf `[18,50]`**, **Arne und Stefan auf der Straße am linken Kartenrand** (`[1,24]`/`[0,24]`; die Straße führt über eine Brücke bis Bad
  Reichenhall, gibt es auf allen Karten), Satz „Von Nordwesten her blitzt es auf der Straße“. `CAMP_FP2[6]` = `63e2a1a3`, `[7]` = `e6f2c54a`.
- **Kapitel VI, fünfte Rückmeldung (27.12.2026 nachts):** (1) **Tipp noch einmal:** wer nach der Lektion wieder zu Laura oder Leo geht, hört den Hinweis auf die nächste noch einmal
  (`lauraNochmal`/`leoNochmal`, `rep:1`, `after:'zuLeo'`/`'zuMutter'` und in der Liste davor – so kommt er beim ersten Besuch nicht doppelt). (2) **Grüne Fähnchen** an Zauberwald und
  Schöne Au über die neue Stadt-Angabe `farbe` (nur das Fähnchen; die Städte bleiben ohne Besitzer). Eine eigene Elfen-Partei als Besitzer war ausprobiert: sie würfelt die ganze Karte neu
  aus (Kreaturen, Truhen, Artefakte an anderen Stellen, Schuhe weg) – verworfen. (3) **Zwei leichte Posten von Anfang an:** 3 Ritter am Anleger bei der Schönen Au `[25,59]`, 5 am
  Zugang zu Leo `[9,54]` (in `add` nach den Artefakten, deren `frei` sonst den Umkreis räumt). **Zeitplan der Ritter des Berges:** Start 3 + 5 · Tag 8: 2×14 an den Zugängen zum
  Schneefeld (solange Tobis Mutter fehlt) · Tag 15: 2×28 an Leos Zugängen (solange Leo fehlt) · Tag 22: 46 am Anleger (solange Laura fehlt). Die Reihenfolge läuft der festen
  Besuchsfolge entgegen: der späteste Posten trifft die erste Lehrmeisterin und kommt praktisch nie zum Tragen – dem Spieler gemeldet. `CAMP_FP2[6]` = `331a3948`.
- **Probespiel Finale und Kapitel VI, sechste Rückmeldung (27.12.2026 nachts):** **Kapitel VI gewonnen an Tag 12** (Stand 226444a: Laura Tag 1, Leo Tag 3, Tobis Mutter Tag 12).
  **Finale (Stand 9a64fa3, noch alte Aufstellung), abgebrochen an Tag 6:** Tag 2 schlägt Fenja mit dem zusammengelegten Heer (63 500) Olivier (33 600) und nimmt Berchtesgaden; Tag 4
  nimmt der Graf vom Inn Bad Reichenhall, Tag 5 schlägt David ihn dort (30 500 gegen 21 000); Tag 6 greift David (65 300) den Kaiser (136 500) an und fällt – er hatte nur 4 von 30 Mana,
  weil er am Vortag gezaubert hatte und 30 genau die Kosten der drei Zauber sind. **Behoben:** `campKaiserMana` füllt dem Helden des Spielers im Kaiserkampf zu Beginn jeder Runde das
  Mana auf die Kosten der drei Hüterzauber auf (nur wenn er alle drei kennt). **Kaiserkampf:** immer ein Baum (Birnbaum) in der Feldmitte, der Kaiser steht ganz rechts (seine Figur
  schaut nach links), seine Truppen über sieben Plätze verteilt (35/24/36/23/35/23 + Kaiser), und er ist sehr langsam (`lahm:1`: ein Feld je Zug, `spd:1`: zuletzt dran).
  **Ritter in Kapitel VI umgedreht und halbiert:** Tag 4 Anleger (14), Tag 8 Leos Zugänge (2×20), Tag 11 Zugänge zum Schneefeld (2×28) – Stärken von Claude gewählt (vorher 14/28/46).
  **Kapitelübersicht** (`picAlle`, `campHeldenBild`, `koepfe` je Kapitel): Prolog, I, II ein Kopf; III Zuzanne, Loni (hinten), Fenja ineinander; IV Sisi; V der Kaiser; VI David und
  Julebär ineinander; VII vorläufig sechs Köpfe, ein Symbol (Birnbaum mit Schild und Rabe, Auftrag `u20`, `bildSym`) ist in Arbeit – wie die Bierkrüge im Finale der ersten Kampagne.
- **Kapitel VI: Lehrmeisterinnen geben keine Truppen mehr mit (27.12.2026 nachts, Spieler: „Wieso haben die Helden plötzlich Elfen dabei?“).** `gib` bei `laura`/`leo`/`mutter`
  entfernt; David und Julebär bleiben bei ihren eigenen Truppen (rund 6 800 und 7 600) plus Sagentieren bei Julebär. Die Ritter sind inzwischen halbiert (7 / 10 / 14 = 3 300 / 4 700 /
  6 500). Olivier im Finale bleibt unverändert (Wunsch des Spielers). **Offen fürs Finale:** Gegner aggressiver – Vorschlag: `ohneSchonfrist` (sonst greifen Computer auf „brutal“
  Städte des Spielers erst ab Tag 8 an; der Spieler stand an Tag 6 schon beim Kaiser) und feste Marschbefehle für Tassilo und den Grafen vom Inn; Frage an den Spieler gestellt.
- **Finale: Schonfrist für den Kaiser abgeschaltet (27.12.2026 nachts, Entscheidung des Spielers „1 beim Kaiser“).** `ohneSchonfrist` nimmt jetzt auch eine Liste von Parteien;
  im Finale `[3]`: Tassilo, der Graf vom Inn und was der Kaiser in Berchtesgaden anwirbt, greifen die Städte des Spielers vom ersten Tag an, Sisi wartet wie üblich bis Tag 8.
  Feste Marschbefehle (Stufe 2) und „erst die Paladine“ (Stufe 3) sind nicht gebaut. Nicht gemessen, nicht probegespielt.
- **Finale: Paladine statt der alten Helden (27.12.2026 nachts, Wunsch des Spielers).** Roland `[24,10]` (24 Ritter, 16 Schützen) und Erzbischof Turpin `[29,10]` (27/18) ersetzen
  Herzog Tassilo und den Grafen vom Inn, beide Stufe 9 mit den festen Fähigkeiten aus Kapitel V (`fest.wer` um beide ergänzt; angezeigt 26 800 und 30 100). Kapitelseite warnt bei
  `ohneSchonfrist`: „⚔️ Keine Schonfrist: Der Kaiser greift deine Städte vom ersten Tag an“ (Kapitel V und Finale).
- **Finale: Bären schließen sich Julebär an (28.12.2026, Fehler aus dem Probespiel).** `pals` für Julebär (Bär, Wolpertinger, Gams) stand nur in Kapitel VI; im Finale entschied der
  Zufall (von acht Bärentrupps flohen vier, zwei kämpften). Jetzt dieselbe Regel im Finale, Test dazu. In Kapitel VI hackt Leos Rabe immer in Davids Arm (wie im Bild).
- **Finale, zweites Probespiel und Umbau (28.12.2026):** Sieg an Tag 6 (Stand 7baa455/179104c): Tag 1 schlägt Fenja mit dem zusammengelegten Heer (81 300) Olivier, Tag 1 nimmt
  Turpin Salzburg (die abgeschaltete Schonfrist traf Sisi statt den Spieler), Tag 6 David (74 300) gegen den Kaiser (135 900): Sieg mit 2 950 Rest – Urteil des Spielers: „genau richtig“.
  Die Paladine hat er nie gesehen. **Neu nach seiner Idee:** Roland und Turpin stehen mit `stay` beim Kaiser; Ereignis `letzte` (`on:'day'`, neue Bedingung `stark:50000` = ein Held des
  Spielers führt so viel) schickt Roland mit `jagd` dem stärksten Helden entgegen (`campJagdZug`) und Turpin auf Zauberwald und Schöne Au; `gnadeWeg:[4]` hebt Sisis Schonfrist auf
  (`G.camp.vars.ohneGnade`, in `townGrace`). Helden mit Befehl bekommen keinen gewöhnlichen KI-Zug mehr; `campBefehlZug` greift bei versperrtem Weg nur noch Helden des Spielers an (Turpin
  ging sonst zuerst auf Sisi los). Probelauf: Roland erreicht die Heldin im dritten Kaiserzug (67 100 → 61 000), Turpin trifft sie im vierten (→ 52 400). Sätze von Claude (abzusegnen):
  Knappe „Er hat euer Heer gesehen. ‚Das ist sie‘, sagt er. ‚Die letzte Schlacht.‘ Roland reitet euch entgegen, der Erzbischof zu euren Städten.“, Sisi „Jetzt sind sie beschäftigt.
  Jetzt hole ich mir, was übrig bleibt.“ Kapitelseite: eigene `warnung`. **Bilder:** nach jedem der drei Zauber eines (`wurzeln` n:1, `raben` n:2, `bergschlaf` n:3; Knappe-Sätze von
  Claude), Enddialog mit `raben-frage` und `raben-schlaf`, Loni sagt nur noch „So einfach.“ Der Birnbaum ersetzt auf der Karte die Kirche (`img:'birnbaum'` am Ort „Birnbaum am
  Walserfeld“) und steht im Kaiserkampf als eigenes Hindernis. `CAMP_FP2[7]` = `e6f2c54a`.
- **Finale: Stefan und Arne reiten gegen den Kaiser (28.12.2026, Idee des Spielers):** Sind Roland und Turpin gefallen (neue Bedingungen `tot`/`da` in `campMatch`: Helden gleich
  welcher Partei stehen nicht mehr/noch auf der Karte; Olivier in Berchtesgaden zählt nicht), reitet am nächsten Morgen Stefan los (`stefanLos`, Befehl `held:'Der Kaiser'` in `campLos` →
  `campJagdZug`), einen Tag später Arne (`arneLos`, `afterDays`; ohne Stefan gleich: `arneAllein`). Die Sperre „Computer lassen den Kaiser stehen“ in `moveHero` gilt nicht für Helden mit
  genau diesem Befehl. Gegen Computer ist es ein gewöhnlicher Kampf (`C.kaiser` bleibt leer): beide fallen, der Kaiser verliert dabei wenig (Probe mit Startheeren: 133 500 → 130 700);
  fallen sie, sagen sie noch einen Satz (`stefanFaellt`/`arneFaellt`, `on:'beat'` mit neuem `von`). Arnes Partei hat keine Stadt und scheidet danach aus. Sätze (vom Spieler abgesegnet 28.12.2026):
  Stefan „Keiner mehr im Weg? Dann schau ich jetzt, was der große Prügel taugt.“ / „Der Prügel war nicht groß genug.“, Arne „Stefan ist schon los? Ohne mich? Sattelt die Pferde – wir
  reiten zum Birnbaum!“ – Arne lässt Stefan den Vortritt (`nach:'Stefan'`: wartet ein Feld vor dem Kaiser, bis der gefallen ist; sonst griff er am selben Tag zuerst an) (ohne Stefan: „Die Paladine sind gefallen. Sattelt die Pferde – wir reiten zum Birnbaum!“) / „Gut. Draufhauen hilft wirklich nicht. Jetzt seid ihr dran.“
  **Im echten Ablauf geprüft** (Skript `echt_finale.js` im Arbeitsordner der Sitzung, Handy-Format, ohne `UI.sim`, 11 Tage mit Klicks): Tag 2 Ansage und Abmarsch, Roland und Turpin
  ziehen Tag für Tag, nach ihrem Ende Stefan (nächster Morgen) und Arne (Tag darauf), beide fallen am Birnbaum mit Spruch, Kaiser 134 000 → 128 000, keine Fehler. Drei Fallen beim
  Schreiben solcher Skripte: `C` bleibt nach schnellen Computerkämpfen stehen (kein Zeichen für einen laufenden Kampf), `endTurn()` nicht per `evaluate` abwarten (Dialoge im Computerzug
  warten auf einen Klick), und vor „Zug Ende“ kurz warten, bis die Tagesdialoge aufgegangen sind.
- **Finale: Sisi kommt heraus (28.12.2026):** Sie blieb das ganze Finale in Salzburg, obwohl sie auf „brutal“ steht: `aiThreats` zählte den Kaiser (134 000) und die Paladine auf ihren
  Posten als Gefahr, und wer in der eigenen Stadt in Gefahr ist, bleibt dort – auch dreifach verstärkt (gemessen). Geändert: `postenRuhen:1` (wer mit `stay` ohne Befehl auf seinem Posten
  steht, bedroht keinen Computer, in `campSteht`); Sisi steht jetzt im Lager des Kaisers (`team:2` – als eigene Partei nahm ihr Turpin Salzburg, und verstärkt holte sie sich Berchtesgaden
  von Olivier); ihr Heer anderthalbfach (180 Skelette, 75 Ghule, 36 Geister, 18 Vampire, etwa 28 000); mit dem Ereignis `letzte` marschiert sie auf Schöne Au und Zauberwald (frei
  entscheidend kam sie in elf Tagen nie in den Süden: Bad Reichenhall und Kreaturen im Norden). Probelauf mit untätigem Spieler (alle Heere bei Fenja, Kämpfe automatisch): Roland und
  Turpin fallen an Tag 5 gegen Fenja (67 000 → 49 000), Sisi nimmt an Tag 5 die leere Schöne Au und fällt an Tag 6 (Fenja danach 38 000). Noch nicht vom Spieler probegespielt.
  **Am selben Abend zurückgenommen (Entscheidung des Spielers: „jeder gegen jeden“, Sisi und der Kaiser dürfen sich die Städte nehmen, Sisi soll nur bevorzugt den Spieler angreifen):**
  Sisi ist wieder eine eigene Partei (`team:3`) und hat keinen Marschbefehl mehr. Dafür `lieberSpieler:{4:8}` (`campLieber` in `consider`): Städte, Minen und Helden des Spielers zählen
  für sie achtfach. `postenRuhen` und das anderthalbfache Heer bleiben. Fünf Probeläufe mit untätigem Spieler: sie zieht jedes Mal in den Süden und nimmt zwischen Tag 8 und 13 Zauberwald,
  Schöne Au oder beide (zweimal war damit die Mission verloren); Berchtesgaden hat sie dabei nicht angegriffen. Mit Faktor 30 blieb sie in einem Lauf im Norden hängen (Zufall, nicht
  weiter verfolgt).
- **Finale, drittes Probespiel (28.12.2026, Stand 2bdeb20): Sieg an Tag 5.** Tag 1 Fenja (81 200) schlägt Olivier, Tag 2 nimmt Arne Bad Reichenhall, Tag 5 David (71 700) schlägt
  Turpin an dessen Posten und schläfert den Kaiser ein (Rest 28 900; beim letzten Mal 2 950 von 74 300). Die Ansage `letzte` kam erst am Morgen von Tag 5 – am Stand von Tag 4 führte David
  71 700 und sie war noch nicht gefeuert: die Bedingung `stark` sah nur auf den Morgen, und über Nacht führte kein einzelner Held das große Heer. Roland stand am Ende noch auf seinem
  Posten, Stefan und Arne ritten nie los, Sisi war an Tag 4 draußen (33,8) und an Tag 5 wieder in Salzburg. **Behoben:** `campStarkMerken` hält die größte je geführte Heeresstärke fest
  (bei jedem Kampf und am Zugende, `G.camp.vars.maxStark`); `stark` vergleicht damit. In diesem Spiel wäre die Ansage am Morgen von Tag 2 gekommen.
  **Wieder ausgebaut (Spieler, gleicher Abend):** Das Aufteilen über Nacht war Absicht, um den Kaiser noch nicht zu wecken, und soll möglich bleiben. `stark` sieht wieder nur auf den
  Morgen; dazu `day:3` – vor dem dritten Tag kommt die Ansage nie (sein Wunsch). **Der Birnbaum füllt Mana** (sein Wunsch): der Ort „Birnbaum am Walserfeld“ ist jetzt ein Brunnen
  (`type:'well'`, `img:'birnbaum'`, eigener Satz „hat dir heute schon Kraft gegeben“), und `campKaiserMana` schreibt „🌳 Der Birnbaum füllt dein Mana auf.“ in den Kampfbericht – das
  erklärt das volle Mana im Kaiserkampf. Fingerabdrücke der Kapitel IV, V und VII neu (`CAMP_FP2`: nur die Art dieses einen Objekts).
  **Sisis Vorliebe gilt auch den Verbündeten des Spielers (sein Wunsch, 28.12.2026 abends):** `campLieber` zählt Ziele von Arne und Loni (Elfen) genauso achtfach. Drei Probeläufe mit
  untätigem Spieler, alle gleich: Tag 4 nimmt Arne Bad Reichenhall, bis Tag 6 nimmt Sisi es ihm ab und schlägt Arne und Stefan, bis Tag 8 fällt Loni, ab Tag 10 steht Sisi (37 000–46 000)
  im Süden vor Zauberwald. Folge: Stefans und Arnes Ritt gegen den Kaiser findet dann nicht statt (sie leben nicht mehr, wenn die Paladine fallen) – dem Spieler gemeldet.
  **Stefan mit 55 statt 14 Ogerkriegern** (etwa 43 000; Wunsch des Spielers: Sisi ein bisschen abschrecken – sie greift Helden an, wenn sie mehr als 95 % ihrer Stärke hat, und führt
  nach dem ersten Tag etwa 41 000). Probeläufe mit untätigem Spieler: mit 30 Ogern fiel Stefan weiter in beiden Läufen, mit 45 in einem von zwei; mit 55 überlebte er Sisi in allen vier
  Läufen und ritt gegen den Kaiser (der dabei 2 000 bis 9 000 verliert: 134 000 → 125 000–132 000). Arne fiel in drei von vier Läufen an Sisi, sein Ritt kam einmal.
  **Nachgestellt (Spieler, gleicher Abend): Stefan 50 Ogerkrieger** (etwa 40 600, „ein bisschen Zufall“) **und Arne ein Fünftel stärker** (60 Pikeniere, 24 Schwertkämpfer, 10 Reiter,
  etwa 30 300). Je acht Läufe mit untätigem Spieler über 16 Tage (`sisi.js` im Arbeitsordner der Sitzung): Arne mit Faktor 1,2 → sein Ritt in 7 von 8, Stefans in 7 von 8, Sisi lebt
  am Ende in 5; mit Faktor 1,4 → Arnes Ritt in 6 von 8 (also kein Gewinn durch mehr Truppen, Streuung). Der Kaiser steht nach beiden Ritten bei 127 000 bis 133 000.
  **Sprüche direkt vor dem Losreiten (Wunsch des Spielers, 28.12.2026):** neue Ereignisart `on:'zug',p:<partei>` – `aiTurn` ruft zu Beginn des Zuges einer Computerpartei
  `campEv('zug',{p})`. Am Morgen merkt nur noch der stille `paladineWeg` (`on:'day'`), dass Roland und Turpin gefallen sind; `stefanLos`, `arneLos` und `arneAllein` hängen an Arnes Zug
  (`p:2`). Im echten Ablauf geprüft: Spruch, dann zieht der Held sofort.
  **Die verbündeten Elfen gegen Sisi (Wunsch des Spielers, 28.12.2026):** `elfenJagd` (`on:'zug',p:1,day:8`, solange Sisi lebt): Loni bekommt `held:'Sisi'`, Leo dasselbe mit
  `nach:'Loni'`; in der ersten Woche sammeln sie frei ein (das gefiel dem Spieler), nach Sisis Ende sind sie wieder frei. Ohne Spruch. Acht Läufe mit untätigem Spieler über 18 Tage:
  der Befehl kam in allen acht; Sisi am Ende dreimal gefallen, viermal auf 6 000–21 000 geschwächt, einmal noch bei 34 000; Loni fiel in sieben, Leo in sechs Läufen (ohne den Befehl
  fiel Loni ebenfalls regelmäßig an Sisi, nur ohne ihr zu schaden). Arnes Ritt in 8 von 8, Stefans in 6 von 8.
  **Alle vier Elfen gegen Sisis Partei, ohne Reihenfolge (Wunsch des Spielers, 28.12.2026 nachts):** `elfenJagd` gibt Loni, Leo, Laura und Tobis Mutter den neuen Befehl `gegen:4`
  (`campJagdZug`: Ziele sind Helden und Städte dieser Partei, jede nimmt das nächste erreichbare; ohne Ziele endet der Befehl). Acht Läufe mit untätigem Spieler über 18 Tage: Salzburg
  nehmen die Elfen in 7 von 8, Hallein in 3 von 4 (nur in der zweiten Hälfte mitgeschrieben); Sisi gefallen in 5, mit höchstens 1 000 übrig in 2, einmal bei 20 000; Loni fällt in 8
  von 8, Leo in 6 von 8, Laura in 3 von 4, Tobis Mutter in 1 von 4; Stefans und Arnes Ritt in 7 von 8. Dazu am selben Abend: Zeilen mit `nurDa:'<Held>'` entfallen im Dialog, wenn der
  Held nicht mehr steht (Lonis „So einfach.“ im Enddialog); im Kaiserkampf ruft der Rabenruf genau 24 Raben; der Birnbaum im Kampf ist kleiner (1,75 statt 2,1 Feldradien); letztes
  Bild `raben-berg-gruen`; Schlusssatz „Und er sagt nichts, weil er schläft.“ wie im Prolog.
  **Sisis Partei gestärkt (Wunsch des Spielers nach der Messung, 28.12.2026):** Sisi 180 Skelette, 95 Ghule, 37 Geister, 26 Vampire (etwa 36 600 statt 31 600), Paracelsus 100/45/24
  (etwa 14 600 statt 9 500); Salzburg zusätzlich die Behausung der Geister (`d3`, 7 sofort anwerbbar), Hallein die der Vampire (`d4`, 4 sofort anwerbbar). Die Elfen bleiben, wie sie
  sind (Loni fällt meist – so gewollt). **Danach gemessen (je 8 Läufe, untätiger Spieler):** über 13 Tage fällt Stefan in 2 von 8 vor seinem Ritt (Tag 6; vorher 1 von 8), Arnes
  Ritt 8 von 8, Sisi an Tag 13 in 6 von 8 bei höchstens 5 000. Über 18 Tage ist das Bild gekippt: alle vier Elfen fallen in 8 von 8, sie halten keine Stadt mehr (vorher Salzburg in 7
  von 8); Sisis Partei hat 3–5 Helden und hält Salzburg, Hallein, meist Bad Reichenhall, dazu Zauberwald (7 von 8) und Schöne Au (4 von 8) des untätigen Spielers. Dem Spieler gemeldet
  mit dem Vorschlag, die zwei Gebäude wieder herauszunehmen. **Seine Entscheidung:** Sisi zurück auf 31 600 (180/75/36/18), Paracelsus (14 600) und die zwei Gebäude bleiben. **Gemessen (8 Läufe, 18 Tage,
  untätiger Spieler):** die Elfen nehmen Salzburg in 4 von 8 (in 2 davon ist Sisis Partei ganz ausgeschieden), in den anderen 4 fallen alle vier Elfen und Sisi behält ihre Städte; Sisi
  selbst fällt in 4 Läufen zwischen Tag 10 und 13. Stefan fällt jetzt in 6 von 8 Läufen an Tag 5 vor seinem Ritt (vor Paracelsus’ Verstärkung und den Gebäuden: 1 von 8) – vermutlich,
  weil Sisi mit den sofort anwerbbaren Geistern über seine Stärke kommt; Arnes Ritt 8 von 8. Dem Spieler gemeldet. **Darauf der Spieler:** Stefan bekommt einen vierten Trupp – 50 Ogerkrieger, zweimal 20 Ork-Axtwerfer (statt einmal 30), 60 Goblins, zusammen etwa 43 200. Gemessen (8 Läufe, 14 Tage): Stefan fällt weiter in 7 von 8 vor seinem Ritt.
  **Ursache gefunden (Kämpfe mitgeschrieben, 3 Läufe, alle gleich) – die Vermutung mit den Geistern war falsch:** Seit Paracelsus stärker ist, sammelt Sisis Partei ihr Heer bei ihm
  (Paracelsus an Tag 4: 45 000, Sisi nur noch 11 000–12 000). An Tag 4 greift Stefan (43 000) den losgerittenen Roland (27 000) an und gewinnt, hat danach 31 000–36 000 – und wird am
  selben Tag von Paracelsus geschlagen. Arne schlägt an Tag 5 die schwache Sisi und reitet an Tag 7 gegen den Kaiser. **Darauf der Spieler:** Paracelsus 4 000 weniger (80/32/16, etwa 10 700), die Gebäude bleiben. Gemessen mit mitgeschriebenen Kämpfen (8 Läufe, 14 Tage): Stefan
  schlägt Roland in 8 von 8 an Tag 4 (am Tag nach der Ansage, sobald Roland losreitet; Stefan greift Helden an, die er um das Anderthalbfache übertrifft – Turpin und Olivier mit 30 100
  nicht). Paracelsus führt weiterhin Sisis Hauptheer (41 000) und greift Stefan noch am selben Tag an (7 von 8), verliert aber jetzt meist: Stefan gewinnt 6 dieser Kämpfe und reitet mit
  12 000–16 000 Rest an Tag 7 gegen den Kaiser (6 von 8; je einmal fällt er vorher bzw. unterwegs an Paracelsus). Arnes Ritt 8 von 8. Sisi fällt in 5 von 8 bis Tag 12. Elfen: alle
  vier leben in 3, alle gefallen in 3, teils in 2 Läufen.
  **Stefan und Arne schonen die Helden des Kaisers (Wunsch des Spielers, 28.12.2026 nachts):** `schont:{2:[3]}` → `campSchont` in `consider`: Arnes Partei wählt von sich aus kein
  Ziel, auf dem ein Held des Kaisers steht (auch Olivier in Berchtesgaden nicht). Ihr Ritt gegen den Kaiser läuft über den festen Befehl und ist davon nicht berührt. **Ziel des
  Spielers für das Finale insgesamt:** es soll chaotisch zugehen, und was der Spieler tut, soll beeinflussen, welche der anderen Parteien gewinnen oder verlieren.
  Gemessen (8 Läufe, 14 Tage, Kämpfe mitgeschrieben): Stefan greift Roland nicht mehr an; stattdessen nimmt er an Tag 4/5 Bad Reichenhall (Besatzung 14 000, danach 37 000–38 000) und
  wird am selben Tag von Paracelsus (41 000) angegriffen – Stefan gewinnt 7 von 8 und reitet mit 16 000–22 000 an Tag 7/8 gegen den Kaiser (7 von 8), Arne 8 von 8. Die Paladine fallen
  in diesen Läufen am großen Heer des untätigen Spielers. Elfen: alle vier leben in 4 von 8, Sisi fällt in 2 von 8.
  **Stefan und Arne kommen wieder (Wunsch des Spielers, 28.12.2026 nachts):** Fallen sie im Kampf, stehen sie ohnehin in der Taverne ihrer Partei (`P.tav`) und werden vor jedem
  Ersatzhelden wieder angeheuert, sobald die Partei eine Stadt mit Taverne hält (Bad Reichenhall) – eine frühere Auskunft an den Spieler („kommen nicht zurück“) war falsch, weil der
  Versuch sie von Hand entfernt hatte statt im Kampf fallen zu lassen. Neu: `heldenMin:{2:2}` (`aiHeroCap`), damit auch der zweite gleich zurückkommt (sonst erst ab Tag 10), und
  `rehireHero` löscht den Marschbefehl (sonst ritte Stefan mit etwa 400 Stärke sofort wieder gegen den Kaiser). Versuch: beide fallen am Kaiser, Arne ist am nächsten Tag zurück, Stefan
  am übernächsten (je 2 500 Gold, mit einer Handvoll Truppen).
- **Finale, viertes Probespiel (28.12.2026 abends, Stand 27d5796/fc5388b): Sieg an Tag 9, Urteil des Spielers: „passt jetzt einigermaßen“** – er spielt als Nächstes die ganze
  Kampagne durch. Verlauf: Tag 1 David (72 600) schlägt Olivier; Tag 2 Arne nimmt Bad Reichenhall; Tag 3 Sisi (49 400) schlägt Stefan (43 200) direkt beim Kaiser und behält 13 900;
  Tag 6 David (82 100) schlägt Roland und Turpin auf ihren Posten (zusammen etwa 7 000 Verlust), die Ansage kam erst am Morgen danach (inzwischen behoben); Tag 7 der wieder angeheuerte
  Stefan reitet mit 7 Goblins (348) gegen den Kaiser und fällt, Arne schlägt Paracelsus; Tag 8 Elfen-Befehl und Arnes Ritt (bis zum Ende noch unterwegs); Tag 9 David (101 100) gegen
  den Kaiser, Rest 68 100. Danach auf Wunsch: **die Elfen ziehen schon ab Tag 6 gegen Sisi** (`elfenJagd`, `day:6`). Dass der wieder angeheuerte Stefan auch mit einer Handvoll Goblins gegen den Kaiser reitet, passt dem Spieler so (keine Mindeststärke einbauen).
- **Bischofswiesen und Marktschellenberg in keinem Kapitel (Spieler, 28.12.2026 nachts):** Im Prolog stand Marktschellenberg noch (als verschlossene neutrale Stadt). Jetzt
  `CAMP.raben.ohneOrte` – `campSetup` entfernt diese Orte in jedem Kapitel wie ein `clear`-Eintrag (die Straße läuft durch); die `clear`-Einträge der Kapitel bleiben daneben stehen.
  Als Startort-Anker (`pl.town`) bleiben die Namen in Kapitel V und im Finale nötig – die Stadt verschwindet danach. Paracelsus’ Satz am verschlossenen Tor kommt im Prolog jetzt nur
  noch an Berchtesgaden. `CAMP_FP2[0]` = `2f117488`, die anderen unverändert. Das „Sägewerk Bischofswiesen“ darf so heißen (Spieler).
- **Zweiter Durchgang des Spielers durch die ganze Kampagne (ab 28.12.2026, 21 Uhr; „bis jetzt macht es großen Spaß“):** Prolog Sieg an Tag 8 (8 Kämpfe ohne Niederlage, Paracelsus
  5 200 → 3 700; gegen Fenja 3 780 gegen 3 965, Rest 2 920). Kapitel I Sieg an Tag 13 (11 Kämpfe ohne Niederlage; Zuzanne an Tag 6 leicht, Fenja an Tag 11 der schwerste Kampf:
  15 500 gegen 10 300, Rest 7 100; Loni an Tag 12: 9 400 gegen 6 400, Rest 6 700).
- **Kapitel IV, zweiter Durchgang des Spielers (28.12.2026): Sieg an Tag 23, drei Niederlagen gegen Loni davor (jeweils neu geladen).** Tag 11 zweimal 50 400 gegen 52 100 (Loni
  behält 27 800/32 300), Tag 18 67 300 gegen 52 100 (Loni behält 25 400), Tag 22 88 000 gegen 52 100 (Rest 58 500). **Ursache untersucht:** Loni bringt über `devAlle` ihre Entwicklung
  aus Kapitel III mit – bei ihm Bogenschießen 3, Zauberei 3, Angriffskunst und sechs Zauber (Arnika, Bergnebel, Föhn, Inferno, Blitzschlag, Wiederbelebung); die Stärkeanzeige zählt
  das nicht. Mit seinen echten Ständen je 12-mal automatisch gekämpft: Tag 11 wie gespielt 0/12 (auch ohne alles Mitgebrachte nur 0–2/12 – der Angriff war zu früh, ihr Heer aus
  Fernkämpferinnen schlägt sein Skelettheer bei gleicher Anzeige); Tag 18 wie gespielt 5/12, ohne ihre Zauber 11/12, ohne Zauberei 8/12, ohne Bogenschießen 12/12, nur Kapitel-Vorgabe
  10/12. **Entscheidung des Spielers: so lassen** – wer Loni in Kapitel III groß macht, bekommt sie in Kapitel IV entsprechend stark zurück.
- **Kapitel VI, zweiter Durchgang des Spielers (29.12.2026): Sieg an Tag 17, 24 Kämpfe, alle gewonnen, fast ohne Verluste** (gespielt noch auf dem Stand vor „Ritter fliehen nie“
  und vor der Meldung zum Lehrbild). Laura an Tag 2 (Posten `pass3` kam deshalb nie), Leo an Tag 8, Tobis Mutter an Tag 17 – Julebär stand schon an Tag 13 bei ihr, David kam erst
  vier Tage später nach (`mutterAllein` zweimal). Die Posten des Kaisers waren kein Hindernis: 3 und 5 Ritter flohen, 10/10/14 Ritter (4 650/4 650/6 510) gegen 25 000–38 000,
  Verluste je Kampf 0,5–3 %. Heer von 14 500 auf 39 000 gewachsen.
- **Finale, zweiter Durchgang des Spielers (29.12.2026): Sieg an Tag 5** (noch ohne die Änderung an Stefan und den Elfen). Tag 1 alles auf David (70 200), Olivier in Berchtesgaden
  geschlagen (30 100, Rest 65 600); über den Nordsteig nach Norden; Tag 3 Ansage; Tag 4 Roland (26 800) und Turpin (30 100) geschlagen (66 400 → 55 800); Tag 5 Kaiser
  (63 500 → 26 900). Stefan, Arne und die Elfen spielten keine Rolle. Stärke der Elfenpartei über die Tage: 39/38/37/37/37 Tausend – **sie werden bis Tag 6 nicht stärker** (keine
  Stadt, nur Erfahrung; die frühere Aussage „an Tag 3 deutlich schwächer“ war falsch).
- **Wächter am Nordsteig (Vorschlag des Spielers, 50 Ritter) – gemessen, noch nicht gebaut:** Der Nordsteig ist keine Abkürzung: Berchtesgaden → Kaiser ohne Kreaturen über den
  Steig 2,16 Tage, außen im Westen 1,95, über die Straße im Osten 2,02. Zwei weitere Wächter mit Sperrkreis verlängern den Weg höchstens auf 2,19 Tage (offenes Walserfeld) – ein
  Wächter am Steig kostet also kein Tempo. Davids Heer von Tag 5 (58 000) automatisch je 10-mal gegen einen Trupp: 30 Ritter 2 % Verlust, 50 Ritter 3 %, 70 Ritter 11 %,
  100 Ritter 40 %, 60 Schützen 4 %, 90 Schützen 9 %.
- **Changelog beim Veröffentlichen der zweiten Kampagne – Wortlaut des Spielers (29.12.2026), genau EIN Eintrag, der nichts verrät:** „Neue Kampagne: 'Die Raben vom
  Untersberg' mit neuer Karte, neuem Volk und neuen Helden“. Kein eigener Eintrag zur Freischaltung. Vom Spieler vorgegeben sind auch die Texte der Einrichtung:
  „Fernkämpferinnen und Berggeister – eigene Zauber“, „Berchtesgadener Land (bis 4 Spieler: Salzstädte gegen Bergdörfer rund um den Untersberg)“, Überschrift „Die 5 Freunde“.
- **Berchtesgadener Land, jede Aufteilung in Teams (29.12.2026, Subagent, Commit `17907cc`):** Wunsch des Spielers „jede Kombination von Spielern und Teams“. Startorte nach
  Teamgrößen (`BGL_TEAMS`, `bglForm`, `bglTeamOrte`), Sperre in `A.ngPlayersNext` entfernt; Zahlen in `MESSUNGEN.md`. **Der Spieler hat bestätigt, dass die Verbündeten bei
  2 gegen 1 gegen 1 weit getrennt starten dürfen** (Hallein und Zauberwald; beisammen gewänne das Team 75–96 %). Symbole der Freischaltung (Kater b, Watzmann, Stadtbild der
  Bergelfen) und der Wortlaut „Freigeschaltet: Bergelfen und die Karte Berchtesgadener Land“ sind vom Spieler gewählt bzw. abgesegnet.
- **Freischaltung und Startort-Ausgleich zusammengeführt (29.12.2026):** zwei Subagenten in eigenen Arbeitskopien (Commits `061db9c` Startorte, `51eaab4` Freischaltung), ohne
  Konflikt übernommen. Der Spieler hat die neuen Startorte bestätigt (Tabelle `BGL_FFA`, Zahlen in `MESSUNGEN.md`). Auf dem zusammengeführten Stand schlug der Test
  „freischaltung: online“ an: Er ersetzte `A.startWith` und ließ `A.start` 120-mal `createOnline()` ins Leere laufen; die Fehlermeldungen kamen an, als `G` schon `null` war
  (`G.online=null` im Fehlerzweig). Behoben im Spiel (`if(G)G.online=null` – trifft auch, wer vor der Fehlermeldung ins Menü zurückgeht) und im Test (`createOnline` dort
  ersetzt, `nosw`). Offen: Wortlaut der Zeile unter dem Siegbild und der neuen Texte der Einrichtung (Spieler), 2 gegen 2 (Bad Reichenhall an Tag 15 bei 73 %).
- **Spieldauer, zweiter Durchgang des Spielers (28./29.12.2026, aus den Berichten: Start bis Ende je Kapitel):** Prolog 7 min, I 9 min, II 27 min (ein Neustart davor, 6 min),
  III 35 min (zwei Neustarts davor, 26 min – währenddessen kam die Änderung an der Schönen Au), IV 44 min (drei Mal neu geladen), V 41 min (davor ein verlorener Versuch, 14 min:
  Salzburg fiel an Tag 6 – in der Auswertung von V oben fehlte dieser Versuch), VI 14 min, Finale 53 min (mit Pausen, ohne etwa 32 min). Siegläufe zusammen 3 h 50 min, mit
  Fehlversuchen und Neustarts 4 h 40 min an zwei Sitzungen. Er kennt die Kampagne; für neue Spieler geschätzt 6–9 Stunden (nicht gemessen).
- **Finale: 70 Ritter des Berges am Nordsteig (Entscheidung des Spielers 29.12.2026 nach der Messung oben):** `add` der Mission, Feld 29/24 – die engste Stelle (ein Feld breit,
  dahinter liegt bei 29/23 ein Fund). Fliehen nicht (`treu`). `CAMP_FP2[7]` neu `4823dd23`. Vier Probeläufe bis Tag 12 (alles auf Fenja, Spieler passiv): die Wache steht 4/4, kein
  Computerheld greift sie an (wächst in der zweiten Woche auf 76).
- **Finale, Elfen ab der Entdeckung statt ab Tag 6 – Nebenwirkung gemessen (29.12.2026, je Lauf alles auf Fenja, Spieler passiv, bis Tag 12):** mit `after:'letzte'` (Entdeckung an
  Tag 3) fallen **alle vier Elfen in 8/8 Läufen**, Sisi lebt 8/8 und hält alle drei Salzstädte, Arne fällt in 7/8 an Tag 7 vor seinem Ritt. Zum Vergleich nur ab Tag 6 (4 Läufe):
  Sisi fällt 2/4, alle vier Elfen leben 1/4, mindestens eine 3/4, Arnes Ritt 4/4. Die Elfen werden bis Tag 6 nicht stärker (Partei 39 → 37 Tausend) – der Unterschied liegt an
  Sisis Seite, die an Tag 3–5 noch unverbraucht ist. Danach auf Wunsch „zwei Tage nach der Entdeckung, frühestens Tag 5“ probiert: alle vier Elfen fallen 12/12, Sisi lebt
  12/12, Arnes Ritt 11/12; Gegenprobe Tag 6 mit weiteren vier Läufen (zusammen 8): Sisi fällt 5/8, mindestens eine Elfe überlebt 5/8, alle vier fallen 3/8. **Entscheidung des
  Spielers: wieder fest ab Tag 6** (`elfenJagd` wie am 28.12., `elfenJagdSpaet` entfernt). Stefans früherer Ritt bleibt.
- **Finale: Stefan reitet noch am selben Tag, die Elfen ziehen los, sobald der Kaiser das Heer entdeckt hat (Spieler, 29.12.2026, sein Stand von Tag 5):** Er hatte Roland und
  Turpin an Tag 4 geschlagen; `paladineWeg` war ein Morgen-Ereignis (Tag 5), `stefanLos` kam erst zu Beginn von Arnes Zug danach – also zwei Computerrunden später („Warum hat Stefan
  jetzt nicht angegriffen?“). `paladineWeg` ist jetzt `on:'zug',p:2`: Fallen die Paladine im Zug des Spielers, kommen Merker, Spruch und Befehl in derselben Runde; Arne weiter einen
  Tag später. `elfenJagd` hat `after:'letzte'` (auch über `letzteR`/`letzteT`), `elfenJagdSpaet` bleibt als Auslöser an Tag 6 (`als:'elfenJagd'`). Mit seinem Stand nachgespielt: nach
  dem Ende von Tag 5 hat Stefan den Befehl und steht bei 32/5, alle vier Elfen haben `gegen:4`.
- **Kapitel VI: Posten des Kaisers 1,5-mal so stark (Entscheidung des Spielers nach seinem zweiten Durchgang, 29.12.2026: „ein bisschen mehr kosten, aber das Kapitel bleibt
  leicht“):** von Anfang an 5 und 8 Ritter (vorher 3 und 5), `pass3` 11 (7), `pass2` 15+15 (10+10), `pass1` 21+21 (14+14) – also 7 000 und 9 800 statt 4 650 und 6 510.
- **Meldung „… gelernt“ zum Lehrbild (Spieler, 29.12.2026, Kapitel VI):** Dialogschritt mit `gelernt:'<zauber>'` zeigt beim Erscheinen `spellIcon` + Name + „gelernt“ als Meldung
  (5 s) – an den drei Lehrbildern `raben-lehre-laura` (Wurzelgriff), `-leo` (Rabenruf), `-mutter` (Bergschlaf). Gelernt wird weiter über `learn` des Ereignisses.
- **Ritter und Schützen des Berges fliehen nie und schließen sich niemandem an (Spieler, 29.12.2026, Kapitel VI):** Merkmal `treu:1` an `bergritter`/`bergschuetze`, `monMood`
  liefert dafür wie bei Bossen `{kind:null}`. Anlass: Der Posten am Anleger (3 Ritter, 1 400) floh an Tag 2 vor Julebär (14 800).
- **Kapitel V, zweiter Durchgang des Spielers (29.12.2026): Sieg an Tag 22, ohne Niederlage.** Paracelsus schlug alle fünf Angriffe der Paladine in Salzburg ab (Roland 26 800 an Tag 6,
  Turpin 40 900 an Tag 9, Roland 43 600 an Tag 13 und 52 600 an Tag 19, Turpin 53 200 an Tag 20; er selbst 49 400–84 100, Verluste je Kampf 10–23 %). Sisi floh an Tag 12 vor Olivier,
  Hallein fiel an Tag 19 an Turpin und kam an Tag 20 zurück. 25 Kämpfe gegen Kreaturen, keiner verloren.
- **„Laden“ nach einer verlorenen Mission (Spieler, 29.12.2026):** `campEndScreen(false)` zeigt neben „Nochmal“ den Knopf „Laden (Tag n)“, wenn einer der fünf Spielstände zu
  genau diesem Kapitel gehört (`campSaveSlot(c,m)` über `kk_savem_<n>`.camp, der neueste gewinnt); er ruft `A.loadFrom(n)`. Gilt für alle Kampagnen (auch die erste), nicht fürs
  Tutorial (eigener Endbildschirm mit Rücksetzpunkt). Changelog 173.
- **Der Knappe ohne Raben, solange der Kaiser wach ist (Spieler, 29.12.2026):** `bild:{'Der Knappe':{pic:'der-knappe-ohne'}}` an Kapitel V, VI und am Finale (dort `bis:'raben'`:
  nach dem Rabenruf wieder das Porträt mit Rabe, auch im Enddialog); `campBild` greift auch für `as`. Die drei Erzählbilder aus Kapitel V mit Rabe beim Knappen (`raben-wach`,
  `raben-erwacht`, `raben-karte`) sind ohne Vogel neu gemalt.
- **Gefallene Sisi spricht nicht mehr mitten im Kapitel (Spieler, 29.12.2026):** `nurDa:'Sisi'` an ihren Zeilen in Kapitel IV (`loni`: „Kind, ich war Kaiserin. Für mich geht es
  immer weiter.“, `hall`: „Drei Salzstädte …“) und Kapitel V (`sisi` vor dem Kaiser, `olivier`). Die Startdialoge und der Schlussdialog von Kapitel V bleiben vollständig (dort
  führt ihr Satz ins nächste Kapitel).
- **Brückenenden auf Pflaster (Spieler, 28.12.2026, Salzburg):** Die Bohlen wurden nur von Feldmitte zu Feldmitte zwischen Weg- und Brückenfeldern gezeichnet; grenzt das
  Brückenende an Pflaster ohne Weg, endete die Brücke mitten im Wasserfeld. `drawTerrainRegion` zieht die Bohlen jetzt in Laufrichtung der Brücke 0,62 Feldbreiten weit aufs Ufer, wenn
  dort begehbares Land ohne Weg liegt und der Weg auf dieser Seite auch nicht schräg ankommt. Betroffen sind nur Brücken der Karte „Berchtesgadener Land“ (gezählt: Prolog 1, II 2,
  III 1, IV 4 Uferstücke); auf Chiemgau, Haberer & Habsburger, Wasserburg, beiden Bergkarten und in allen Kapiteln der ersten Kampagne 0.
- **Kapitel III bleibt, wie es ist** (Spieler nach seinem zweiten Durchgang, Sieg an Tag 26: „hat sich gut angefühlt“) – der lange ruhige Aufbau zwischen Bekanntmachung und siebtem
  Sägewerk ist gewollt.
- **Siegbildschirm: nur Helden, die man später wieder führt – die Taverne zählt nicht mehr (Spieler, 28.12.2026):** Patrick und Tobi standen dort, wenn man sie angeheuert hatte,
  weil sie im Finale wieder in der Taverne stehen. `campSpaeterEigen` zählt jetzt nur noch Starthelden eigener Parteien und eigene Helden späterer Kapitel. Je Kapitel können damit
  stehen: Prolog Paracelsus · I Juli · II Lina, Zuzanne, Loni, Fenja · III Zuzanne, Fenja (und Lina, falls angeheuert) · IV Sisi, Paracelsus · V niemand · VI David, Julebär ·
  Finale niemand. Die Entwicklung nehmen Patrick und Tobi weiter mit (`devAlle`).
- **Kapitel III: Zielzeile mit Loni, „Zehn. Noch vier.“ nach dem Bestand (Spieler, 28.12.2026):** In seinem Spiel (Tag 24) stand oben „Zuzanne 3 · Fenja 5“ und die Ansage
  „Zehn. Noch vier.“ kam trotzdem: zehn Sägewerke waren je erobert worden (Zuzanne 3, Fenja 6, Loni 1), eines hatte die Gräfin zurückgeholt. Jetzt nennt `{wette}` auch, wer sonst
  welche hält (`campWette().sonst`, z. B. „· Loni 1“), und die sieben `zehn…`-Ereignisse zählen mit `gehalten:1`, was der Spieler gerade hält (`campMatch`, `on:'mine'`); der Abmarsch
  des Grafen (`count:7`) zählt weiter „je erobert“.
- **Kapitel III: geschlagene Heldinnen sagen den Stand der Wette nicht mehr an (Spieler, 28.12.2026):** Loni war gefallen und sagte danach „Zwei zu zwei.“ Alle Zeilen von
  Zuzanne, Fenja und Loni in den `wette`-Ereignissen tragen jetzt `nurDa:<Sprecherin>` (11 Zeilen: `gleich`, `letztes`, `letztesF`, `letztesZ`, `fenjavorn`, `zuzannevorn`); die beiden
  „…vorn“-Ereignisse kommen nur, wenn die Führende auf der Karte steht (`lebt`). Die „Zehn. Noch vier.“-Ereignisse hatten das schon.
- **Kapitel III: die Schöne Au steht wieder da, verschlossen (Spieler, 28.12.2026):** Entfernt wirkte sie auf ihn „verschwunden“. Verschieben und die Karte kürzen hätte die
  Grundkarte für alle Kapitel geändert (Stadt vier Felder nach Süden) – verworfen. Jetzt `towns['Schöne Au']={fac:'elves',zu:1,garX:25,farbe:'#1f6b3a',zuText:'die Alten haben sich
  hier zur Beratung zurückgezogen'}`: niemandem gehörend, nicht betretbar, Besatzung 109 000 (kein Computer nimmt sie), dunkelgrünes Fähnchen (das helle Grün ist dort die Farbe des
  Spielers). `CAMP_FP2[3]` = `b3a5d6c3`.
- **Wunsch des Spielers (28.12.2026): mit den Bergelfen wird nach geschaffter Kampagne auch die Karte „Berchtesgadener Land“ freigeschaltet.** Seine Antworten auf die fünf Fragen:
  (1) online darf, wer die Bergelfen freigeschaltet hat, sie auch gegen Mitspieler ohne Freischaltung spielen; (2) Computergegner sind vor der Freischaltung nie Bergelfen; (3) Startorte
  der Karte erst messen, dann ausgleichen; (4) Stärke der Bergelfen: NICHT nachstellen, die Duelle wiederholen (Stand 21.12. in `KAMPAGNE-2-PLAN.md`), dazu messen, dass die
  Elfenheldinnen etwa so stark sind wie die fünf Freunde – Freunde und Heldinnen dürfen minimal stärker sein als die Bösewichte, untereinander ausgeglichen; (5) Meldung: eine Zeile
  unter dem Siegbild (Wortlaut vorlegen). Auf der Karte fehlen auch im freien Spiel Bischofswiesen und Marktschellenberg (`bglOhneDoerfer()` in `A.startWith`). Die Messungen
  rechnet ein Subagent (Skripte `tests/fairness-bgl.js`, `tests/helden.js`). **Die Freischaltung ist gebaut (29.12.2026) – siehe Abschnitt 6a.**
- **Ansage des Knappen (Spieler, 28.12.2026 nachts):** Sie nennt nur noch die Paladine, die stehen (gemeinsamer Dialog `says.LETZTE` mit `nurDa`/`nurWeg` je Zeile: beide, nur
  Roland, nur Turpin, keiner; Sisis Zeile nur, wenn sie lebt) – im Probespiel kam an Tag 7 „Roland reitet euch entgegen …“, als beide schon geschlagen waren. Und sie kommt sofort, wenn
  der Spieler Roland oder Turpin schlägt, bevor sie gefeuert hat (`letzteR`/`letzteT`, `on:'beat'`, `als:'letzte'`): der andere reitet los, Sisi verliert die Schonfrist. Olivier zählt
  nicht (sonst käme sie an Tag 1; der Spieler will sie frühestens an Tag 3). Die drei gekürzten Fassungen des Satzes sind von Claude aus dem abgesegneten Satz gebildet.
- **Fehler: leere Sternkammer (vom Spieler gefunden, 28.12.2026):** Städte, die ihre Magiergilde über `towns.b` der Mission haben, bekamen nie Zauber dieser Stufe (`t.gs` leer) –
  ausgelost wurde nur beim Bauen. Betroffen: im Finale Zauberwald und Schöne Au (Sternkammer I), sonst kein Kapitel der zweiten Kampagne; dazu **Kapitel IV der ersten Kampagne**
  (Wasserburg, Magiergilde I) – dort bewusst NICHT geändert (veröffentlicht, nur auf Wunsch des Spielers). Behebung: `gildeFuellen(t,id)` (aus dem Baucode herausgezogen) und
  `gildeNachholen()` zu jedem Zugbeginn (`campTurn`) und beim Öffnen der Stadt – so auch für laufende Spielstände; nicht beim Einrichten, weil `campM()` dort noch fehlt und die
  gesperrten Hüterzauber sonst nicht ausgeschlossen würden.
- **Kapitelseiten durchgesehen (26.12.2026, Hinweis des Spielers: in Kapitel V standen noch 9 Raben, „obwohl er doch wach ist“):** `raben` in Kapitel V jetzt 0 (Reihe 24, 24, 23, 9, 9, 0, 0, 0); Beschreibung von Kapitel V nennt die drei Wochen, die Seite zeigt „Salzburg halten: 21 Tage“ (`M.halten`); Kapitel II verrät das Heer der Gräfin nicht mehr („– bevor das Heer der Gräfin kommt“ gestrichen) und zeigt die Frist nicht vorab (`days` mit `tageAb` wird auf der Seite ausgelassen). Die übrigen Beschreibungen passen zum Stand. Offen: die Zeile heißt „Raben am Untersberg: 9“, der Knappe sagt in Kapitel III aber, sie flögen nur noch über dem Zauberwald.
- **Probespiel von Kapitel IV (24.12.2026, alter Stand): Sieg an Tag 20 in 42 Minuten, 28 von 29 Kämpfen gewonnen.** Fenja (in Bad Reichenhall) zog an Tag 1 aus, verlor gegen wilde
  Kreaturen im Westen 21 100 → 0 und fiel an Tag 2 gegen einen Seraph; sie hatte die Besatzung mitgenommen, die Stadt fiel an Tag 3 gegen 700. Sisi schlug Lina an Tag 11, nahm
  Berchtesgaden an Tag 13; Paracelsus schlug Loni an Tag 20 mit 82 700 gegen 26 900. Offen (Vorschlag): Fenja bleibt in der Stadt, Loni deutlich stärker.
- **Bad Reichenhall bleibt am Anfang verdeckt (Kapitel III und IV, Wunsch des Spielers):** kein `goalAt` mehr für die Stadt (das deckte sie beim ersten Ziel auf); in III zeigt sie erst
  die Bekanntmachung der Gräfin beim fünften Sägewerk (`cam`).
- **Kapitel III, Anfang:** Loni sagt vor der Wette, worum es geht (Wortlaut des Spielers): „Der Wald ist gerodet. Nur neun Raben sind übrig. … Wir holen uns ihre vierzehn Sägewerke, und dann holen wir uns ihren Kopf!“ Rückkehrheer des Grafen auf drei Viertel (20/13/7/3/2 × (1+Tag/10)).
- **Alle Helden nehmen ihre Entwicklung mit (`devAlle:1`, Wunsch des Spielers 23.12.2026):** beim Sieg werden alle eigenen Helden gespeichert (auch gefallene in der Taverne), jedes
  spätere Kapitel wendet jede gespeicherte Entwicklung an – auch auf Gegner und Wächterinnen – und hebt den Helden danach **mindestens auf die Stufe, die das Kapitel vorsieht**
  (`lv`; Mindeststufe für Nichtspieler, Vorschlag des Spielers). Im Siegbildschirm stehen nur Helden, die man später wieder selbst führt (`campSpaeterEigen`: Startheld, eigener
  Held der Mission oder Taverne der eigenen Elfen) – Loni nach Kapitel III also nicht. Die erste Kampagne speichert weiter nur `dev`.
- **Kahlschlag am Untersberg (`kahl:[27,27,10]`):** ab Kapitel III (III, IV, V, VII) ist der Wald im Umkreis von zehn Feldern um den Berg Erde – am Ende von Kapitel II fällt er.
  Kapitel IV ohne die beiden Dörfer (`clear`). In V und VII bleiben Bischofswiesen und Marktschellenberg: dort sind sie Startorte und Eroberungsziele (Kaiser, Loni, Arne).
- **Elfen bleiben auch auf der Flucht im Bannwald** (`aiFleeTile` beachtet `aiZone`; vorher lief eine heimatlose Heldin bis Ruhpolding).

**Was beim Bau anders wurde als in Abschnitt 3 geplant:** statt `terr`-Rechtecken ein Raster je Mission (`raster`, auch mehrere); statt `on:'hold'` mit
Namensliste gilt „alle Minen einer Art“ (`kind`); Zähler im Zieltext sind `{minen:<art>}` und `{haben:a,b,c}`; Städte einer Mission entstehen über
`add` mit `type:'town'` (`campAddTown`) – so bekommen Parteien eine Stadt, die es auf der Karte nicht gibt (Startort außerhalb des Ausschnitts wählen, der fällt
beim Zuschneiden weg). Missionen mit verschlossenem Wald tragen `zu:1`: `fixReach` schlägt dort nichts frei (auch nicht beim Laden). Gefällter Wald steht in
`G.camp.vars.fell` und wird in `campUnpack` wieder eingespielt; beim Fällen bekommt `G.terr` eine neue Liste, damit Kartenbild und Werkstatt es merken (`mapKey`).
`campHum(p)` = der Spieler der Kampagne, auch wenn ihn in Messungen der Computer führt.
Seit Kapitel II dazu: Ereignisse `on:'beat'` (Held geschlagen) und `on:'join'` (Kreaturen schließen sich an), `marsch`, `bauMax`, `noSpells`/`alleZauber`, `nur`
(Kreaturen nur für einen Spieler ein Ziel), `zu` an Städten; das stehende Heer und Gegner mit `aiZone` gelten außerhalb ihres Gebiets nicht als Bedrohung (`aiThreats`, `aiDanger`).
`tests/kampagne2-sim.js`: `MON=<Übermacht>` für Missionen ohne Nachschub; das Modell holt Kreaturen, die sich ihm sicher anschließen.

**Tests:** `node tests/run.js raben` (Menü, Prolog, Kapitel I: Aufbau, Ereignisse, Laden, Sieg, Computer gegen Computer, Dialoge am kleinen iPhone);
Fingerabdrücke `CAMP_FP2`. Bilder des Ablaufs am Handy macht man mit einem kleinen Playwright-Skript (Start über `campStart('raben',m)`, Dialoge über `#sayGo`).

- **Durchsicht des Spielers, 29.12.2026 (alle Dialoge mit Bild durchgesehen und kommentiert; eingearbeitet am selben Tag):**
  - *Kapitelnamen:* III heißt „Der Wald wehrt sich“ (bisher „Die Wette“), VI „Die alten Zauber“ (bisher „Davids Lehre“). Kein Code benutzt die Namen als Schlüssel
    (Kapitel laufen über den Index); das Ziel in Kapitel III nennt weiter „Die Wette: …“ (das ist der Wettstand, nicht der Kapitelname).
  - *Wortlaute des Spielers:* Prolog – Kapitelseite „… soll im Geheimen drei Zutaten beschaffen“, Fenja „Die Gams sagt nein. Die Katzen sagen nein. Wie sollte ich da ja sagen?“;
    Kapitel I – Brief „man sagt, Ihr seid der beste Holzfäller des Chiemgau.“; Kapitel V – Kaiser ohne „Ihm auch nicht.“; Kapitel VI – `mutterWeg` ein Schritt
    „Tz, tz, tz … (sie schläft)“, `mutter` „Ihr bekommt den Bergschlaf ohne Prüfung.“, die drei Meldungen der Ritter (`pass3`/`pass2`/`pass1`, `toast`) entfallen – die Posten
    erscheinen weiter; Finale – Juli „Das ist sie, Julebär! Die mit der roten Kapuze …“, Arne „Wir haben den Brief bekommen. Ihr wolltet doch nicht ohne uns loslegen?“,
    `arneFaellt` „Gut … Draufhauen hilft wirklich nicht … Ihr seid dran!“.
  - *Endbildschirme (`endGleich:1` an `CAMP.raben`, `campEndPics`):* ab zwei gezeigten Helden stehen alle gleich groß in einem mittigen Raster (`.endpic.endgl`): 2–3 in einer
    Reihe, 4–8 in zwei, 9 in drei; Porträts überlappen seitlich um ein Fünftel, unten weich ausgeblendet. Ein Held allein bleibt groß, das gemalte Siegbild (`winPic`) bleibt.
    Das Verkleinern in `campEndScreen` (passt nicht alles auf den Bildschirm) greift weiter, weil der Rahmen `.endpic` heißt und seine Höhe mit der Breite schrumpft. Erste
    Kampagne und Tutorial unverändert (kein `endGleich`). Fehlt ein Porträt als Bild, gibt es die einfache Reihe aus `heroIcon` (gleich groß).
  - *Zauber-Bilder im Kaiserkampf:* `campSay` stellt den Erzähler mit Bild nicht mehr vor Schwarz, solange ein Kampf mit dem Menschen angezeigt wird
    (`G.mode==='combat'&&C&&C.human` – `C` allein bleibt nach schnellen Computerkämpfen stehen); das Kampffeld bleibt dahinter sichtbar, so wie die Karte hinter gewöhnlichen
    Erzähldialogen (deren Hintergrund ist durchsichtig, nicht abgedunkelt). Betrifft die drei `kzauber`-Dialoge des Finales; alle anderen bleiben wie bisher.
  - *Kapitel VI, Berchtesgaden offen (Entscheidung des Spielers):* kein `zu` mehr, der Missionstext „hier herrscht jetzt der Kaiser“ ist entfallen. Wer die Stadt antippt,
    bekommt die gewöhnliche Kampffrage („Die Garnison verteidigt die Stadt von Der Kaiser. Stärke: tödlich“; 240 Ritter + 160 Schützen des Berges, Stärke rund 172 700 gegen
    Davids rund 6 800 am Start). Die Partei des Kaisers bleibt `idle`. Fällt die Stadt doch, scheidet die Partei des Kaisers aus, das Kapitel läuft weiter (kein `elim`); die Stadt
    öffnet sich dann wie jede andere (`ohneAnwerben` ist seit 30.12.2026 entfernt, siehe Nacharbeit unten). `CAMP_FP2[6]` unverändert (`zu` steht nicht im Fingerabdruck).
  - *Finale, verloren erst ohne Stadt und ohne Helden (Entscheidung des Spielers):* das Ereignis `verloren` (`on:'day'`, `keineStadt`, `lose`) ist entfernt; der Satz des Knappen
    (seit 30.12.2026 „Die Bergelfen sind gefallen. …“) ist jetzt `loseSay` des Kapitels – `campEnd` zeigt ihn einmal vor dem Niederlage-Bildschirm, wenn `campCheckEnd` das Ende
    feststellt (kein Held und keine Stadt mehr). Die Bedingung `keineStadt` gibt es im Motor weiter, sie wird von keinem Kapitel mehr benutzt.
  - *Fehler behoben:* Im Prolog stand beim Antippen von Hallein „Stadt von Sisi“ (`allyOwner` nahm den Starthelden der Partei). Trägt die Partei im Kapitel einen eigenen
    Namen (`pl[i].name`: „Unbekannter Auftraggeber“, in Kapitel V „Die Bergelfen“), steht jetzt der da.
  - *Im echten Ablauf nachgesehen (Handy-Format, ohne `UI.sim`, Klicks):* Kaiserkampf im Finale mit Wurzelgriff → Rabenruf → Bergschlaf über die Knöpfe; Kampffrage vor
    Berchtesgaden; Finale drei Tage ohne Stadt, dann ohne Helden; Prolog: `zuSay` kommt beim ersten Versuch, Berchtesgaden zu betreten (danach die Meldung
    „Paracelsus will kein Aufsehen erregen“); Kapitel V: der geschlagene Kaiser steht nach `steht` wieder auf demselben Feld (28/26) mit 300 Rittern, 200 Schützen und sich selbst.
  - *Tests:* `raben: kleines iPhone … Endbildschirme …` (auch Safari nachgeahmt), `raben: Finale – die Bilder des Knappen …`, `raben: Kapitel VI – Berchtesgaden ist offen …`,
    `raben: Prolog – die Stadt des Auftraggebers …`; der Finale-Test prüft „verloren erst ohne Stadt und ohne Helden“.
  - `entwuerfe/kampagne2-dialoge/durchsicht/aufnehmen.js`: Eintrag `7:verloren` entfernt (der Satz läuft dort jetzt über `loseSay`, „Nach der Niederlage“); nicht neu aufgenommen.
- **Nacharbeit zur Durchsicht, 30.12.2026 (Entscheidungen des Spielers):**
  - *Endbildschirme:* `endGleich:1` steht nicht mehr an der Kampagne, sondern nur an Kapitel III, VI und am Finale (`campEndPics` fragt `campM().endGleich`). Prolog, I, II, IV und V
    sehen wieder aus wie vor dem 29.12. (Hauptheld groß, weitere eigene Helden klein davor – „bei Sisi hat es gut so ausgeschaut“). Das Siegbild des Finales (`winPic`) bleibt.
  - *Zauber-Bilder im Kaiserkampf mittig:* steht der Erzähler mit Bild vor einem angezeigten Kampf, bekommt `#modal` zusätzlich die Klasse `saymitte` (Fenster in der
    Bildschirmmitte, ohne den Abstand zur Leiste). Betrifft nur die drei `kzauber`-Dialoge; `closeModal` nimmt die Klasse wieder weg. Gemessen 390×760: oben/unten je 139–161 px,
    375×635: je 95–117 px, „Weiter“ im Bild.
  - *König Watzmann und Lazarus Gitschner im freien Spiel:* nach der Freischaltung (`elfenFrei()`) genau dort wählbar, wo auch die Bösewichte und die Österreicher stehen – im
    Mitspieler-Dialog (`heroOpts`, für Mensch und Computer) und online bei „wählt selbst“ (`pickDialog`), je als eigene Gruppe **„Sagengestalten“** hinter „Bergelfen“. In der
    eigenen Heldenwahl (`ngHero`) stehen sie nicht – dort stehen auch die Bösewichte nicht. Volk: Held und Volk bleiben unabhängig; steht die Fraktion auf „automatisch“, werden
    es die Bergelfen (`sagenName` in `elfH`, wie bei den Elfen-Heldinnen). Weitere Helden der Partei: `sagenListe()` = die andere Sagengestalt, dann die Bergelfen
    (`listOf` in `genWorld`, `applyPick`); `FAC.elves.names` ist unverändert, kein ausgeloster Computer und keine Taverne des freien Spiels bekommt die beiden von selbst
    (die rechte Tavernenseite des freien Spiels: siehe „Nacharbeit 2“ unten). Punkte wie bisher je 3 (Test `raben: … Punkte der Sagengestalten`).
  - *Kapitel VI, Knopf „Stadt“:* in der zweiten Kampagne (`stadtGrau:1` an `CAMP.raben`, `actBtns`) ist der Knopf ausgegraut, solange dem Spieler keine Stadt gehört; die
    Meldung „Hier wird nichts angeworben und nichts gebaut.“ gibt es nicht mehr. **`ohneAnwerben` und `campSperre` sind vollständig entfernt** (Schalter an Kapitel VI, Funktion,
    Auswertungen in `openTown`, `A.townBtn`, `A.build`/`recruit`/`hire`, `visitTown`, `nextBuildTown`, `nextTarget`, `actBtns`, `aiTownTurn`): Der Spieler hat in Kapitel VI keine
    Stadt, Zauberwald und Schöne Au sind neutral und zu (`zu`), Berchtesgaden ist rechnerisch nicht zu erobern – fiele es doch, öffnet es sich wie jede Stadt (bauen, anwerben),
    das Kapitel läuft weiter. `CAMP_FP2` unverändert. Erste Kampagne, Tutorial und freies Spiel: Knopf wie bisher (kein `stadtGrau`).
  - *Finale, Abschlusssatz der Niederlage (`loseSay`), Wortlaut des Spielers:* „Die Bergelfen sind gefallen. Jetzt ist niemand mehr da, der ihn einschläfern könnte.“
  - *Tests:* `raben: kleines iPhone … Endbildschirme …` (jetzt auch IV, V, II mit drei Helden: kein Raster), `raben: Finale – die Bilder des Knappen …` (mittig, 390×760 und
    375×635), `raben: Kapitel VI – Berchtesgaden ist offen …` (Knopf grau, keine Meldung, eroberte Stadt öffnet sich), `freischaltung: Sagengestalten …`.
  - *Im echten Ablauf nachgesehen (Handy-Format, Tipps):* Kaiserkampf mit den drei Zaubern in beiden Größen; Kapitel VI: Knopf grau, Tipp ohne Wirkung, nach (erzwungener)
    Eroberung öffnet der Knopf Berchtesgaden und ein Gebäude lässt sich bauen; freies Spiel über die Einrichtung mit König Watzmann und Lazarus Gitschner als Computer, fünf Tage.
- **Nacharbeit 2, 30.12.2026 (Wünsche des Spielers):**
  - *Endbildschirm mit Angeheuerten (Kapitel mit `endGleich`: III, VI, Finale):* „Die angeworbenen sollen kleiner sein und eher vor als unter den 3 Elfinnen stehen. Also ähnlich
    zu den Bildschirmen mit großem Haupthelden.“ `campEndPics` unterscheidet **Starthelden** (Hauptheld `M.pl[0].hero` und eigene Helden aus `M.h`, `owner:0`, ohne `remove`) von
    allen übrigen eigenen Helden (angeheuert). Starthelden stehen wie bisher gleich groß im Raster; Angeheuerte (höchstens 6) kleiner (78 % der Großen, höchstens 110 px; bei drei
    Starthelden 100 px bei 390 Breite, 97 px bei 375) in einer Reihe davor, die den unteren Teil der untersten Startreihe überlappt (Kasten `.endvor`, kleine Bilder `.endkl`,
    Gesichter frei: sie beginnen unterhalb der halben Höhe). Ohne Angeheuerte ist das HTML unverändert (der Test hält den Aufbau fest) – also III ohne Anheuern, VI (zwei
    Starthelden, keine Taverne) und die Niederlage im Finale (3+3, alles Starthelden) wie vorher. Der Dialog schrumpft das Bild weiter über `.endpic`, bis nichts gescrollt
    werden muss. **Bekannte Grenze (schon vorher, auch in Kapiteln ohne `endGleich`):** mit fünf eigenen Helden *und* Heldeninfo-Karten (Sieg mit Entwicklung) passt der
    Siegbildschirm am kleinen iPhone (375×635) nicht ohne Scrollen – die Karten sind zu hoch, nicht das Bild.
  - *Sagengestalten in der Taverne:* „Nach der Freischaltung sollen die Sagen-Helden rechts auch dabei sein.“ Die Taverne der Menschen (`tavOffer`) berechnet ihr Angebot auf dem
    Gerät dessen, der sie öffnet, und merkt es eine Woche im Spielstand (`P.tavOff`). `elfenFrei()` gilt nur je Gerät – deshalb steht beim Start (`A.startWith`, nie in Kampagnen
    oder im Tutorial) der Vermerk **`G.sagen=1`** im Spielstand, wenn das startende Gerät freigeschaltet hat; `tavOffer` hängt dann `SAGEN_BGL` an die rechte Liste
    (Freunde anderer, Bösewichte, Österreicher). Online gilt der Vermerk des Gastgebers für alle: auch ein Mitspieler ohne Freischaltung bekommt die beiden angeboten, und umgekehrt
    zeigt eine Partie ohne Vermerk sie niemandem. Ohne Vermerk ist die Liste dieselbe wie vorher und es gibt keinen Zufallsaufruf mehr oder weniger (auch mit Vermerk bleibt die
    Zahl der Aufrufe gleich: ein `pick` je Platz) – frühere Messungen ohne Freischaltung bleiben vergleichbar. Laufende Partien (ohne Vermerk) ändern sich nicht. **Computer** heuern
    wie bisher nur aus ihrer eigenen Liste (`heroCandidates`) – die rechte Seite der Taverne gibt es für sie nicht, sie bekommen die beiden also nur als gewählten Startheld bzw.
    über `sagenListe()`. Wer schon im Spiel ist (`G.heroes`, `usedNames`), steht nicht im Angebot. Mitgebrachte Truppe wie bei allen Tavernenhelden nach dem Volk der Stadt.
  - *Tests:* `raben: kleines iPhone … Endbildschirme …` (III mit +1/+2/+6, VI mit zwei, Finale mit drei Zusätzlichen; gegen den alten Stand gegengeprüft),
    `freischaltung: Sagengestalten in der Taverne …` (gegengeprüft mit drei eingebauten Fehlern: ohne Kampagnensperre, `elfenFrei()` statt Vermerk, ganz ohne).
  - *Im echten Ablauf nachgesehen (390×760, Tipps, ohne `UI.sim`):* Neues Spiel → Allein → Weiter → Weiter → Los geht’s, Stadt → Taverne (Angebot für die Probe so lange neu
    ausgelost, bis rechts eine Sagengestalt stand; Taverne und Gold gesetzt), „Anheuern“ getippt (König Watzmann bzw. Lazarus Gitschner schließt sich an), fünf Tage „Zug Ende“.

## 6·Ü. Übergabe – Stand 30.12.2026 (zuerst lesen)

**Wo wir stehen:** Die Kampagne ist fertig gebaut, der Spieler hat sie zweimal durchgespielt und alle Dialoge durchgesehen (34 Kommentare, eingearbeitet). Freischaltung, Startorte
und alle Team-Aufstellungen der Karte „Berchtesgadener Land“ sind gebaut und gemessen. Alles liegt auf `develop` (Vorschau), nichts davon auf `main`.
**Plan des Spielers:** noch zweimal alles durchspielen, dann zur Veröffentlichung freigeben.

**Läuft noch (Subagent in eigener Arbeitskopie, Auftrag vom 30.12.2026; Ergebnis ansehen, per cherry-pick übernehmen, testen, auf `develop` schieben, dem Spieler zeigen):**
1. `endGleich` (alle Helden gleich groß im Endbildschirm) nur noch an Kapitel III, VI und Finale (Index 3, 6, 7) – in den anderen Kapiteln wieder ein Held groß („bei Sisi hat es
   gut so ausgeschaut“).
2. Zauber-Dialoge im Kaiserkampf vertikal mittig.
3. König Watzmann und Lazarus Gitschner nach der Freischaltung im freien Spiel wählbar, dort und so wie die anderen Gegner (Vorschlag Überschrift „Sagengestalten“ – Wortlaut dem
   Spieler nennen).
4. Kapitel VI: Knopf „Stadt“ ausgegraut, Meldung „Hier wird nichts angeworben …“ weg (ggf. `ohneAnwerben`/`campSperre` ganz entfernen).
5. Finale, Abschlusssatz der Niederlage, Wortlaut des Spielers: „Die Bergelfen sind gefallen. Jetzt ist niemand mehr da, der ihn einschläfern könnte.“
6. **Der Spieler will danach alle Endbildschirme sehen** (je Kapitel Sieg und Niederlage, auch mit zusätzlich angeheuerten Helden): Übersichten in
   `/tmp/claude-0/s/433661026353/scratchpad/nacharbeit/ende/` – ihm schicken.

**Entschieden am 29./30.12.2026 (nicht noch einmal fragen):** Sisis Porträt auf der Kampagnenseite bleibt; Ziel in Kapitel III bleibt mit der Wette; getrennte Verbündete bei
2 gegen 1 gegen 1 bleiben; Rolands Porträt (Fassung a) bleibt; Durchsicht-Seite ist gelöscht; Texte der Einrichtung und der Freischaltung sind abgesegnet (siehe oben).

**Läuft außerdem (zweiter Subagent, nur Messung):** Karte `bgl` mit Bergelfen als Volk (1 gegen 1, zu dritt, zu viert, 2 gegen 2), Ergebnis kommt als Abschnitt in `MESSUNGEN.md` – nichts nachstellen, dem Spieler berichten.

**Vom Spieler erledigt/entschieden (30.12.2026):** Bad Reichenhall in Kapitel V lässt sich nicht halten – „das passt so“; dass Bad Reichenhall im 2 gegen 2 schwächer ist, ist in Ordnung.

**Vom Spieler erledigt/entschieden (2.1.2027):** Kapitel V „Des Kaisers Zorn“ mit dem neuen Lazarett (10 % statt 30 %) probegespielt und gewonnen (Salzburg hält bis Tag 22) – **bleibt, wie es ist**, kein Ausgleich. Eine Niederlage an Tag 13 lag nicht am Lazarett: Roland kam in das leere Salzburg, Paracelsus stand mit dem Hauptheer noch südlich davon; nach dem Laden von Tag 12 war er rechtzeitig da. Die fünf Angriffe kosteten 14–22 % der Stärke, zusammen kamen grob 10 000 Stärke weniger zurück als nach der alten Regel; an Tag 13 war das Heer trotzdem so stark wie in den Siegen vom 29. und 31.12. (rund 63 000 gegen 61 700 und 62 900).

**Offen beim Spieler:** Probespiel von Kapitel VI (stärkere Posten, offenes Berchtesgaden) und Finale (Wache am Nordsteig, Stefan reitet am selben Tag, Niederlage erst ohne Helden).

**Beim Veröffentlichen (erst auf sein Wort):** `KAMPAGNE2` auf `'an'` (Test anpassen); genau EIN Changelog-Eintrag mit seinem Wortlaut „Neue Kampagne: 'Die Raben vom Untersberg' mit
neuer Karte, neuem Volk und neuen Helden“; `node telegram-bot/daten-bauen.js` und `node helge-bot/wissen-bauen.js` (Wolpi/Helge kennen Elfen, Karte und Kapitel noch nicht; Helges
Wissensdatei enthält noch drei entfernte Funktionen); `CLAUDE.md`-Absatz „Zweite Kampagne“ auf „veröffentlicht“ stellen; vorher `git log gh/main..gh/develop -- heroes-of-chiemgau`
ansehen. 

## 6a. Freischaltung nach der Kampagne (gebaut 29.12.2026)

Entscheidungen des Spielers: Abschnitt 6, Eintrag vom 28.12.2026. Gebaut in `index.html`, Tests `node tests/run.js freischaltung` (7 Tests) und `node tests/server.js freischaltung`.
Gegengeprüft: ohne Freischaltung sind die Dialoge der Einrichtung (Heldenwahl, Kartenwahl, Mitspieler je Karte, „wählt selbst“, Endbildschirme) Zeichen für Zeichen wie vorher und
acht Welten mit fester Zufallsfolge gleich; 15 absichtlich eingebaute Fehler finden die Tests (einen erst, nachdem der Test geschärft war).

- **Auslöser `elfenFrei()`:** wahr, wenn der Kampagnenfortschritt (`kk_camp`, gelesen über `campProg()` wie der Haken „geschafft“) das letzte Kapitel von `raben` enthält – oder
  `kk_camp.frei.elves` gesetzt ist: das schreibt „Kampagne neu beginnen“ (`A.campReset`), damit die Freischaltung den Neubeginn überlebt (eigene Entscheidung beim Bau, eine Zeile).
  Solange die Kampagne gesperrt ist (`campGesperrt('raben')`, Schalter `KAMPAGNE2`), ist nichts frei – auf der Hauptadresse also erst mit `'an'`. Auf der Vorschau lässt sich jedes
  Kapitel direkt anspielen (`campOffen`): dort genügt ein Sieg im Finale.
- **Was die Einrichtung dann zeigt** (nur dort wird gefragt; ohne Freischaltung ist das HTML der Dialoge unverändert): Heldenwahl `ngHero` mit zwei Gruppen „Freunde“ und „Bergelfen“
  (alle neun aus `FAC.elves.names`); wer eine Elfen-Heldin wählt, bekommt die Bergelfen als Volk vorgeschlagen (`A.ngHeroNext`, Merker `N.facEl`; in der Kartenwahl änderbar, Held und
  Volk bleiben wie bisher unabhängig). Kartenwahl `ngMap`: Karte „Berchtesgadener Land“ (`bgl`, bis 4 Plätze) und die Volkskarte Bergelfen (`facsFrei()`, Text `FAC_D.elves`, „Zufall:
  eine der vier“). Mitspieler `ngPlayers`/`heroOpts`: Gruppe „Bergelfen“ bei den Helden, „Bergelfen“ bei den Fraktionen. Online „wählt selbst“ (`pickDialog`, `A.pickDone`,
  `applyPick`): dasselbe für den, der an seinem Gerät freigeschaltet hat. Der Platzhalter für „Fraktion: wählt selbst“ ist nie Bergelfen (`A.start`) – sonst bekäme ein Mitspieler
  ohne Freischaltung sie ungefragt, weil seine Auswahl sie nicht zeigt; fest zugeteilte Bergelfen („Fraktion: Bergelfen“ vom Gastgeber) bleiben.
- **Computer:** `A.start` lost Völker aus `facsFrei()` (vorher `FACS`, also nie Bergelfen); „Fraktion: automatisch“ mit gewählter Elfen-Heldin ergibt Bergelfen. In `genWorld`
  bekommt ein Computer mit `fac:'elves'` ohne festen Helden die Elfenliste als Heldenliste (nicht in Kampagnen: `!o.camp`) – Startheldin und alle später angeheuerten Helden kommen
  daraus (`makeHero` ohne `want`), mehrere Elfen-Computer beginnen mit verschiedenen Heldinnen. **Das gilt auch für Messungen:** `tests/duell.js` und alle Skripte mit
  `{ai:true,fac:'elves'}` ohne Held sahen bisher Bösewichte (Heinz vom Stein …) als Elfen-Helden, jetzt Heldinnen (Leo zuerst) – Duelle vor und nach dem 29.12.2026 sind deshalb nicht
  genau vergleichbar.
- **Kartenerzeugung bleibt ohne Elfen:** `FACS` ist unverändert die Liste für neutrale Städte (`FACS[i%3]`) und für „Volk ohne Angabe“ (`pick(FACS)`); wilde Kreaturen (`el`) und
  Kartenzauber (`SPK()`) wie bisher. Der Test prüft 18 Welten mit Freischaltung (Zufallskarten und alle festen Karten, mit und ohne Elfen-Spieler).
- **Berchtesgadener Land zu viert mit drei Teams** (2+1+1) lässt die Einrichtung nicht zu (Hinweis in `A.ngPlayersNext`): `bglStart` stellt das dritte Team in die Dörfer, die
  `bglOhneDoerfer` im freien Spiel entfernt – zwei Spieler stünden ohne Stadt da (nachgestellt). Fällt weg, sobald `bglStart` für ein drittes Team andere Orte kennt.
- **Meldung:** `elfenFreiZeile(c,fin)` setzt im Siegbildschirm (`campEndScreen`) unter Kopf und Kapitelzeile die Zeile „🌲 Freigeschaltet: Bergelfen und die Karte Berchtesgadener
  Land“ – nur nach gewonnenem letzten Kapitel von `raben`. **Wortlaut ist ein Platzhalter und noch nicht abgesegnet.** Am kleinen iPhone bricht er auf zwei Zeilen um.
- **Online:** Der Server prüft weder Volk noch Karte, Einheiten oder Zauber (der Stand ist Text; `cleanPl` und `registerOnline` lassen `elves` und `bgl` durch) – **an `worker.js`
  war nichts zu ändern**, es gibt also auch nichts hochzuladen; `tests/server.js` hält das fest. Ein Mitspieler mit aktueller Fassung, aber ohne Freischaltung übernimmt eine Partie
  mit Elfen unverändert (`stateKnown` wahr, `sanitizeState` ändert nichts, Zug, Kaufen und mehrere Tage im Test) – im laufenden Spiel fragt nichts nach der Freischaltung.
  **Ältere Fassungen (Stand `main` vom 27.12.2026, kennt weder Elfen noch Karte, nachgestellt):** eine Partie mit Bergelfen zeigt „Neue Version nötig“ (`stateKnown`); eine Partie
  auf „Berchtesgadener Land“ ganz ohne Elfen wird dagegen geöffnet und läuft (8 Tage ohne Fehler), aber mit einfarbigem Pflaster und ohne Bild für Birnbaum und die neuen Orte –
  der Versionsschutz erkennt eine unbekannte Karte nicht.
- **Beim Veröffentlichen der zweiten Kampagne nachtragen:** `KAMPAGNE2='an'` (erst damit wird auf der Hauptadresse überhaupt etwas frei), Changelog-Eintrag (bewusst noch keiner:
  auf der veröffentlichten Seite kann niemand die Kampagne spielen), Wolpi (`node telegram-bot/daten-bauen.js`, Volksname „Bergelfen“ und Karte in den Berichten) und Helge
  (`node helge-bot/wissen-bauen.js`), `CLAUDE.md` (dort steht noch „noch nicht wählbar“), Wortlaut der Zeile, Fairness der Startorte (läuft getrennt).

## 7. Offene Fragen an den Spieler

- ~~g9~~ gewählt (22.12.2026): Juli erkennt Lina, „Ich war nur kurz Kräuter holen“ – steht in `GEWAEHLT.md`.
- Lina ist einfache Magierin (Spieler, 22.12.2026: Diplomatie wäre zu stark). **Heldinnen und Freunde gleich stark** (Vorgabe des Spielers): Maßstab sind die fünf Freunde mit je drei Punkten
  (1 Punkt = +1 auf einen Wert oder +150 Bewegung, +1 Rohstoff am Tag = ½). Vorschlag, gebaut und per Test geprüft: Leo Magierin +1 Zaubermacht, Enzian +1 Wissen, tätowierter Streifen +1 Zaubermacht ·
  Zuzanne Kriegerin +1 Angriff (vorher +1/+1), Brille +2 Wissen · Fenja Jägerin +1 Angriff, +150 Bewegung, Kater · Loni Jägerin +1 Angriff, +150 Bewegung, wortkarg +1 Verteidigung ·
  Lina Magierin +1 Zaubermacht, Kapuzengewand +1 Verteidigung, neugierig +150 Bewegung · Laura Heilerin +1 Wissen, goldener Schmuck +1 Zaubermacht, weißes Gewand +1 Verteidigung ·
  Tobis Mutter Magierin +1 Zaubermacht, uralt +2 Wissen. Die Werte hängen wie überall an Wörtern der Beschreibung (`TRAITS`).
- ~~Hüterinnen~~ gestrichen (22.12.2026). In der Taverne von Juli stehen wie in der ersten Kampagne Bösewichte ohne Rolle (Tassilo, Jennerwein, Ludwig …), nicht mehr Heinz und der Abt.
- Prolog: Hallein als befreundete Stadt zeigen? Brücke bei Hallein auch auf der ganzen Karte entfernen (drüben ist nur eine Spalte bis zum Kartenrand)?
- Kapitel I: Der Satz „Die Säge kreischt …“ (a8) kommt nur beim ersten Sägewerk als Dialog; bei den weiteren sieht man nur den Wald fallen. Die Elfen verlassen den Bannwald nicht (Ruhpolding kann nicht fallen) – vom Spieler am 24.12.2026 bestätigt („in Kapitel 1 ok“).
- Prolog: Sieg, sobald alle drei Zutaten im Besitz sind (nicht erst in Hallein, wie der Brief sagt) – so steht es im Plan.
- Der Knappe: karolingisch neu gemalt (Spieler, 22.12.2026); eingebaut ist Entwurf c, d ist die Alternative.
- Kapitel II: Frist 15 Tage und Julis Stärke nach dem Probespiel; der Satz des Knappen bei abgelaufener Frist ist neu („Das Heer der Gräfin ist da. Am Abend steht am Untersberg kein Baum mehr, und kein Rabe ist geblieben.“). Bischofswiesen darf Lina einnehmen – recht so?
- ~~Freischaltung der Bergelfen online~~ beantwortet (28.12.2026) und gebaut: je Gerät; freigeschaltet sein muss nur, wer Elfen oder die Karte auswählt (Abschnitt 6a). Offen: Wortlaut der Zeile unter dem Siegbild.
- Soll die zweite Kampagne erst nach der ersten wählbar sein? (Vorschlag: nein, frei wählbar.)

## Paladine weichen Kreaturen nicht aus (31.12.2026)

Wunsch des Spielers (in Kapitel V): „Die Paladine sollen auch neutralen Kreaturen auf der Karte nicht ausweichen. Was in ihrem Weg liegt, wird angegriffen.“
`campBefehlZug` (Befehle mit Ziel-Städten, also Kapitel V und Turpin im Finale; nicht `jagd`) fragt nach dem Helden am Weg jetzt `campWegKreatur(h,ziel,P)`:
der Weg wird einmal ohne Kreaturen gerechnet (`findPaths(h,meet,ohneMon)` – Kreaturen und ihre Sperrfelder zählen nicht); die erste erreichbare Kreatur auf
diesem Weg oder direkt daneben wird angegriffen, danach geht es weiter. Vorher umgingen die Paladine jede Kreatur (Roland nach Salzburg 3318 statt 2961
Wegpunkte, Olivier nach Berchtesgaden 4109 statt 1583). Am Weg der ersten Welle liegen nur kleine Trupps (10 Höhlenbären, 8 Ork-Axtwerfer, 18 Wolpertinger).
Test in „Kapitel V“ (`wegKreatur`, schlägt auf dem alten Stand an). Vergleich vorher/nachher: `SET="campWegKreatur=function(){return -1}"` stellt das alte Verhalten her.

