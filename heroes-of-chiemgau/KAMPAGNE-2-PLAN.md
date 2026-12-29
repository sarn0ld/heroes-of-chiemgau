# Kampagne 2 – ausgearbeiteter Plan („Die Raben vom Untersberg“)

Stand 21.12.2026. **Das ist der gültige Plan.** Geschichte, Dialoge, Heldinnen, Einheiten, Orte und Gebäude sind vom Spieler festgelegt; **der Bau läuft seit 21.12.2026**
(Volk, Karte, Gerüst, Prolog und Kapitel I stehen – technischer Plan und Stand: `KAMPAGNE-2-TECHNIK.md`). `KAMPAGNE-2.md` ist das Protokoll aller Entscheidungen in zeitlicher Reihenfolge (bei Widerspruch gilt
dieser Plan bzw. der jüngste Eintrag dort).

## 0. Übergabe für eine neue Sitzung – wo was liegt

| Was | Wo |
|---|---|
| Dieser Plan (gültig) | `heroes-of-chiemgau/KAMPAGNE-2-PLAN.md` |
| Protokoll der Entscheidungen | `heroes-of-chiemgau/KAMPAGNE-2.md` |
| **Gewählte Dialoge (gültige Texte, Rollentausch Leo/Lina eingearbeitet; offen nur g9)** | `entwuerfe/kampagne2-dialoge/GEWAEHLT.md`; Tausch-Seite mit g9: https://claude.ai/artifact/2fG9xE6hUvKUVs6PwrjDc7 (`entwuerfe/kampagne2-dialoge/tausch/`) |
| Technischer Umsetzungsplan und Baustand | `heroes-of-chiemgau/KAMPAGNE-2-TECHNIK.md` |
| Rahmen, Spannungsbogen, ältere Textentwürfe | `heroes-of-chiemgau/KAMPAGNE-2-TEXTE.md` (Texte dort sind überholt, es gilt `GEWAEHLT.md`) |
| Alle Dialogfassungen und Auswahlseite | `entwuerfe/kampagne2-dialoge/` (`dialoge.json`, `index.html`, Anpassungsskripte); Seite: https://claude.ai/artifact/475mcgY4CEgAXLxyfyctTg (nur für den Spieler; Datenbank-Sammlung `auswahl`, je Stelle `w` = Nummer der Fassung ab 0 oder `"e"` mit eigenem Text `t`, Anmerkung `n`) |
| Bildentwürfe (WebP 512 px, zugeschnitten wie im Spiel) | `entwuerfe/bergelfen/<einheiten|helden|orte|gebaeude|objekte|zauber>/`; Übersichtsblätter `entwuerfe/bergelfen/*.jpg` |
| Codex-Aufträge und Werkzeuge | `entwuerfe/bergelfen/auftraege/*.txt`, `entwuerfe/bergelfen/werkzeug/` (`los.sh` schickt einen Auftrag, `sammeln.py` sammelt die PNGs ein und wandelt sie) – Anmeldung bei Codex siehe `MESSUNGEN.md` Abschnitt 3; die Originale (PNG) liegen nur im Container und sind nach einem Neustart weg |
| Karte „Berchtesgadener Land“ (Planung) | `entwuerfe/karte-berchtesgadener-land/` (freigegeben: Grobentwurf 4) |

**Regeln, die beim Bau gelten:** die erste Kampagne („Die Maibäume des Schicksals“), freies Spiel und Online dürfen nichts merken (`CAMP_FP`-Test, eigene
Funktionen, alte Karten unverändert); neue Kampagnen bekommen die KI-Regeln Umweg und Zielabsprache (`aiSmart`). Bilder vor dem Einbau mit
`tools/bild-einbau.py` und danach `tools/bilder-klein.py`. Auf dem Sitzungs-Zweig arbeiten, nach `develop` erst Fertiges.

## 1. Überblick

| | |
|---|---|
| Titel | Arbeitstitel „Die Raben vom Untersberg“ |
| Umfang | Prolog und sieben Kapitel, zusammen etwa 4 Stunden (erste Kampagne: 2,5 Stunden in fünf Kapiteln) |
| Stufengrenze | **für alle Helden 7** (Wunsch des Spielers, 20.12.2026) – so kommen im Finale alle etwa gleich stark an |
| Schwierigkeit | wie die erste Kampagne: durchgehend „schwer“, im Finale der Kaiser „brutal“; von Hand je Kapitel abgestimmt |
| Verhältnis | fünfmal normal aufbauen, kämpfen, erobern; zweimal ohne Stadt (Prolog, Kapitel VI) |
| Rahmen | Der Knappe des Kaisers erzählt und zählt am Anfang jedes Kapitels die Raben (24 → 9 → 0 → 24) |
| Neues Volk | Bergelfen; zuerst nur in der Kampagne, nach geschaffter Kampagne im Einzelspiel und online wählbar |
| Dialoglänge | wie in der ersten Kampagne (Briefe drei bis fünf kurze Absätze, Wortwechsel wenige Zeilen) |

## 2. Wer mitspielt

**Bergelfen-Heldinnen (Porträt = gewählte Datei in `entwuerfe/bergelfen/helden/`):**

| Heldin | Porträt | Art | Auftritt | Vorschlag Eigenheit |
|---|---|---|---|---|
| Leo | `leo_i` | Zauberin, Mitte vierzig, tätowierter Streifen über den Augen, bezauberndes Lächeln, düstere Rabenzauberin mit schadenfrohem Lachen; wohnt im Zauberwald, pflegt die neun Raben | Brief II; Lehrmeisterin VI (Rabenruf); Verbündete VII | – |
| Zuzanne | `zuzanne_g` | Kriegerin, groß, frech, Hornbrille, dunkelblond-brünett | Wächterin I; spielbar III und VII | Kriegerin; Brille: +2 Wissen (vorhanden) |
| Fenja | `fenja_f` | Wildhüterin, klein, kräftig, tätowiert, Kater Lue und Kamek | Wächterin Prolog und I; spielbar III und VII | Jägerin; Kater: Sagentiere schließen sich eher an |
| Loni | `loni_c` | Bogenschützin, ernst, wortkarg | Wächterin I (schießt Juli den Hut weg), III, IV (Nordsteig); Verbündete VII; Schlusswort g8 | Jägerin (vorhanden) |
| Lina | `lina_w` (lina_t, Taille aus lina_r, Lücken neben der Taille gefüllt) | herzliche Diplomatin, rund 300 (für Elfen jung), neugierig auf Fremde und fremde Kulturen; vor 40 Jahren in Julebär verliebt; hell rotblond, rote Kapuzenrobe | spielbar II und VII | Magierin (+1 Zaubermacht), Kapuzengewand +1 Verteidigung, neugierig +150 Bewegung |
| Laura | `laura_c` | Heilerin auf der Insel im Königssee (Wurzelgriff) | Lehrmeisterin VI; Verbündete VII | – |
| Tobis Mutter | `tobis_mutter_c` | die Uralte, hütet den Bergschlaf | Lehrmeisterin VI; Verbündete VII (die Alten greifen endlich ein) | – |

**Rollentausch (Spieler, 21.12.2026):** Leo und Lina tauschen die Plätze – Lina spielt II und VII, Leo lehrt den Rabenruf, Laura den Wurzelgriff; Reihenfolge in VI Laura → Leo → Tobis Mutter, Lina kommt in VI nicht vor. Dialoge: `entwuerfe/kampagne2-dialoge/tausch/GEWAEHLT-TAUSCH.md`.

**Freunde:** Juli (spielbar I und VII, Computergegner in II), David und Julebär (spielbar VI und VII), Arne und Stefan (Briefe; kommen im Finale an Tag 2
**persönlich** als verbündete Computerpartei mit Rittern und Ogern).
**Gegenseite:** die Salzgräfin (bis Kapitel III; mit Sisis Satz „Werkzeuge gehen kaputt“ verabschiedet), Sisi mit Paracelsus (Auftraggeberin ab dem Prolog,
sichtbar ab III), der Kaiser (Karl der Große; Sisi hält ihn für Karl V., einen Habsburger) mit seinem Knappen, dem Erzähler.
**Erzähler:** der Knappe des Kaisers (braucht noch ein Bild).
Falls es Romantik braucht: Lina und Julebär, Zuzanne und Juli, Laura und Arne, Fenja und David, Leo und Stefan.

## 3. Das Volk der Bergelfen

- **Wesen:** stolz und zornig, aber auch sanft und weltfremd; keine uniformierte Armee. Der Witz entsteht aus dem Zusammenprall mit Julis Welt.
- **Farben:** Naturweiß und Silber, dazu deutlich Tannen- und Moosgrün, Magie türkis (ältere Einheiten) bzw. weiß (neuere). Banner überall gleich: grün mit silbernem Edelweiß (`objekte/banner_bergelfen`). Gebäude natürlich gewachsen (lebende Bäume, Wurzeln, Fels, Moosdächer, weiße Kristalle; `gebaeude/geb_*_c`, `ort_bergelfen_c`). Städte der Bergelfen sind übernommene normale Städte mit mehr Grün und dem Banner (`orte/<stadt>_elf`).
- **Spielweise:** zerbrechlich im Nahkampf, stark aus der Ferne und mit Magie; als einziges Volk Magiergilde bis Stufe III.
- **Einheiten (festgelegt 20.12.2026; viel Fernkampf und Magie, bewusst zerbrechlich und schwierig zu spielen):**

| Stufe | Einheit | aufgerüstet | Rolle | Bilder (`entwuerfe/bergelfen/einheiten/`) |
|---|---|---|---|---|
| 1 | Zirbenschützin | Meisterschützin | Fernkampf | `zirbenschuetzin_c` / `zirbenschuetzin_2` |
| 2 | Wetterruferin | Sturmruferin | Fernkampf mit Magie, Blitz springt über | `wetterruferin_c` / `wetterruferin_2` |
| 3 | Klingentänzerin | Klingenmeisterin | schneller Nahkampf, schlägt zweimal zu | `klingentaenzerin` / `klingentaenzerin_2` |
| 4 | Mooshüter | Moosältester | zäher Block, heilt sich etwas | `mooshueter` / `mooshueter_2` |
| 5 | Eulenreiterin | Eulenkönigin | fliegt, greift nur mit Magie an | `eulenreiterin_c` / `eulenreiterin_2` |
| 6 | Sternseherin (uralt, graues Haar) | Sternenmeisterin | stärkste Zauberin, teuer: Lichtsplitter auf mehrere Gegner, durchschlagen einen Teil der Verteidigung | `sternseherin_c` / `sternseherin_2c` |
| 7 | Berggeist | Bergkönig | der Größte, langsam | `berggeist_a` / `berggeist_2` |

  **Raben** (`rabenschwarm_c`, Fassung `rabenschwarm_d` als Alternative): freies Sagentier am Untersberg, gehören zu keinem Volk; schließen sich in Kapitel II
  Lina an und kommen mit dem Rabenruf. Gestrichen: Kräuterzauberin, Gletscherwolf, Silberdistel-Wache (gefiel, aber kein Platz), Almhüter. Fraglich bzw. Reserve:
  Hirschreiter, Kronenhirsch/Sternenhirsch, Quelljungfer, Kristallwächterin, Goldhorn, Geisterluchs, Bartgeier, Schnee-Uhu. Magie der bestehenden Einheiten türkis,
  der neueren weiß. Vier Fernkämpferinnen machen das Volk sehr zerbrechlich – so gewollt; Werte und Paarungen sorgfältig messen (`tests/duell.js`).
  Heer des Kaisers: `kaiser_einheit`, `schlafender_ritter` (Entwürfe, nicht ausdrücklich bewertet).
- **Zauber (nur Kampfzauber; Zauber auf der Karte sind zurückgestellt):**

| Stufe | Zauber | Wirkung |
|---|---|---|
| I | Bergnebel | gegnerische Schützen treffen nur halb so hart |
| I | Wurzelgriff | ein gegnerischer Trupp kann nicht laufen |
| I | Arnika | heilt einen Trupp, belebt niemanden |
| II | Rabenruf | ruft einen Schwarm Raben aufs Feld |
| II | Bergschlaf | ein gegnerischer Trupp schläft, bis er getroffen wird |
| II | Föhn | eigene Truppen schneller, Gegner schlechtere Moral |
| III | Lawine | Schaden auf eine ganze Reihe, auf Schnee stärker |
| III | Versteinern | ein gegnerischer Trupp ist zwei Runden lang Stein |
| III | Alpenglühen | alle eigenen Truppen treffen eine Runde mit voller Wucht |

  Symbole: `entwuerfe/bergelfen/zauber/`. Vorschlag: In der Kampagne lehren die Gilden der Elfen nur die übrigen Zauber. **Wurzelgriff, Rabenruf und Bergschlaf** sind die drei alten Hüterzauber
  und kommen erst in Kapitel VI von den Lehrmeisterinnen. Im freien Spiel stehen sie später normal in der Gilde. „Echo“ ist gestrichen.

## 4. Karten

- **Kapitel I:** Ausschnitt der großen Karte „Haberer & Habsburger“, Ecke unten rechts: gerade noch Ruhpolding, nach Osten bis Bad Reichenhall.
- **Prolog und Kapitel II bis VII:** neue Karte **„Berchtesgadener Land“**, hochkant, etwa 50 × 77 Felder, nach echten Höhen- und Flächendaten mit Freiheiten
  (Grobentwurf 4, Einzelheiten in `KAMPAGNE-2.md`): Salzstädte Salzburg, Hallein, Bad Reichenhall · Elfenorte Berchtesgaden, Zauberwald, Schöne Au ·
  Bauerndörfer Bischofswiesen, Marktschellenberg · Untersberg mit vier Steigen zum Hochthron · Königssee mit Insel · Walserfeld mit Birnbaum.
- Stadtbilder der neuen Orte in allen vier Fassungen: `orte/<ort>_koenig_b` (mit blau-weißem Zeichen), `_grab`, `_ork`, `_elf` für berchtesgaden, hallein, bischofswiesen, marktschellenberg, schoene_au, zauberwald; Bergelfen-Fassung aller 23 alten Städte `orte/<stadt>_elf` – alle freigegeben.
- Planungsbilder und Skripte: `entwuerfe/karte-berchtesgadener-land/`.
- Für den Bau noch offen: Süden dichter bewalden mit schmalen Wegen, zwei Brücken über die Salzach, kein begehbares Feld ohne Zugang.

| Teil | Ausschnitt der neuen Karte (Vorschlag) |
|---|---|
| Prolog | Süden: Berchtesgaden, Almen, Untersberg-Südseite (ohne Städte nutzbar) |
| II | Mitte und Westen: ein Elfenort, Pass Hallthurm, Julis Lager, Straße von Bad Reichenhall |
| III | Westen und Süden: Berchtesgaden, Zauberwald, beide Pässe, Bad Reichenhall |
| IV | Norden und Osten: Salzburg, Hallein, Bad Reichenhall, Untersberg mit Nordsteig |
| V | ganze Karte |
| VI | Süden: Zauberwald, Königssee mit Insel, Almen, Südsteig |
| VII | ganze Karte |

## 5. Die Teile im Einzelnen

Die Kennungen in Klammern (p1, a5 …) sind die Stellen aus `entwuerfe/kampagne2-dialoge/dialoge.json`.

### Prolog – Drei Zutaten (etwa 10 Minuten)
- **Man spielt** Paracelsus ohne Stadt mit fester kleiner Truppe (Untote). Kein Nachschub.
- **Sieg:** Gamsbart, Enzianwurzel und Marmorsplitter im Besitz (drei Quest-Gegenstände, wie die Wipfel der ersten Kampagne). **Niederlage:** Paracelsus fällt.
- **Gegner:** Wächter an den Fundorten; an der weißen Gams steht Fenja als fester Wächter mit Dialog (p4). Keine Partei mit Stadt.
- **Texte:** p1 Knappe (Wunsch des Spielers: in zwei bis drei Erzählschritte mit je einem Bild aufteilen), p2 Brief mit Sternsiegel, p3, p6 Enzian, p4 Gams (Fenja mit ihren Katern Lue und Kamek), p7 Marmor, p5. Der Auftraggeber bleibt unbekannt – Auflösung in Kapitel IV.

### Kapitel I – Holz für die Gräfin (etwa 25 Minuten)
- **Man spielt** Juli mit Ruhpolding (Königreich). Die Elfen haben ein Waldlager als Stadt (Computer) und drei feste Wächterinnen an Sägewerken:
  Zuzanne (a5), Loni (a6), Fenja (a7).
- **Sieg:** alle sechs Sägewerke gleichzeitig besetzt. **Niederlage:** regulär.
- **Besonders:** Wird ein Sägewerk besetzt, werden die Waldfelder ringsum zu Wiese (a8) und geben den Weg zum nächsten frei; Elfentrupps holen Sägewerke zurück.
- **Übernahme:** Julis Entwicklung wird gespeichert (er ist in Kapitel II der Gegner). Stufengrenze 7.
- **Texte:** a1 bis a10. Am Ende kündigt die Gräfin den Wald am Untersberg an.

### Kapitel II – Lina und der Holzfäller (etwa 25 Minuten)
- **Man spielt** Lina mit einem kleinen Elfenort; alle Einheiten und Gilden sind baubar (seit 23.12.2026, Wunsch des Spielers; vorher nur Stufe 1 bis 3 und Gilde I).
- **Sieg:** Juli schlagen (Computer mit seiner Entwicklung aus I, eigenes Lager). **Niederlage:** regulär oder Tageslimit – dann ist das Heer der Gräfin da.
- **Besonders:** Rabenschwärme an den Rabenbäumen schließen sich Lina kostenlos an (b4). Das Heer der Gräfin steht als übermächtiger, langsam nachrückender
  Gegner auf der Karte (b5) – ausweichen, nicht schlagen.
- **Übernahme:** Linas Entwicklung. Stufengrenze 7.
- **Texte:** b1 bis b7. Der Abschluss erzählt, dass die Gräfin den Wald trotzdem nimmt; neun Raben bleiben und fliegen zu Leo in den Zauberwald.

### Kapitel III – Der Wald wehrt sich (bis 29.12.2026 „Die Wette“) (etwa 35 Minuten)
- **Man spielt** Zuzanne (Berchtesgaden) und Fenja (Zauberwald); Loni steht als Wächterin in Berchtesgaden. Alle Einheiten und Gilden baubar (seit 23.12.2026; vorher bis Stufe 5, Gilde II).
- **Sieg:** Bad Reichenhall einnehmen. **Niederlage:** regulär.
- **Besonders:** Zähler in der Zielanzeige, wer von beiden mehr Sägewerke und Behausungen besetzt hat (c3); ab dem fünften rückt das Hauptheer der Gräfin aus (c4).
  Der Wettlauf ist der Witz des Kapitels und entscheidet nichts über Sieg oder Niederlage; die Siegerin bekommt einen kleinen Vorteil fürs Finale (Vorschlag).
- **Übernahme:** beide Entwicklungen. Stufengrenze 7.
- **Texte:** c1 bis c6. Am Ende die Briefe mit dem Sternsiegel – Sisi tritt hervor.

### Kapitel IV – Der Bart des Kaisers (etwa 35 Minuten)
- **Man spielt** Sisi mit Salzburg und Hallein (Grabesbund), Paracelsus als zweiter Held.
- **Sieg:** erst Bad Reichenhall zurückerobern, dann die Wächterin am Nordsteig schlagen (Loni, d4) und den Hochthron erreichen. **Niederlage:** regulär.
- **Gegner:** die Bergelfen als Computer mit den Entwicklungen aus II und III.
- **Übernahme:** Sisis Entwicklung. Stufengrenze 7.
- **Texte:** d1 bis d5. Am Hochthron erwacht der Kaiser und gehorcht nicht.

### Kapitel V – Des Kaisers Zorn (neu seit 26.12.2026)

> **Überholt:** Der folgende Plan („Der Kaiser räumt auf“, man spielt den Kaiser) war gebaut und dem Spieler nach zwei Durchläufen zu langweilig. Seit 26.12.2026 spielt man **Sisi** und hält Salzburg drei Wochen gegen die Paladine des Kaisers (Roland, Olivier, Erzbischof Turpin). Entscheidungen: `KAMPAGNE-2.md`, letzter Abschnitt; Umsetzung und Messung: `KAMPAGNE-2-TECHNIK.md`.

Alter Plan (Der Kaiser räumt auf, etwa 25 Minuten):
- **Man spielt** den Kaiser: hohe feste Stufe, sehr großes Heer aus Rittern des Berges, **keine Stadt, kein Anwerben** – was fällt, ist weg.
- **Sieg:** fünf beliebige der acht Städte einnehmen. **Niederlage:** der Kaiser fällt.
- **Gegner:** Sisi und die Bergelfen, beide als Computer, die sich auch gegenseitig bekämpfen.
- **Texte:** e1 bis e4. Am Ende stellt er sich an den Birnbaum auf dem Walserfeld.

### Kapitel VI – Die alten Zauber (bis 29.12.2026 „Davids Lehre“) (etwa 30 Minuten, darf länger sein als Stefans Kapitel)
- **Man spielt** David und Julebär ohne Stadt. Truppen nur von Sagentieren, die sich Julebär anschließen, und von den Lehrmeisterinnen.
- **Sieg:** Wurzelgriff (Laura auf der Insel; Arnes Brief f4 kommt am zweiten Tag und weist den Weg, f5), Rabenruf (Leo im Zauberwald, f9; Laura schickt zu ihr,
  Leo gibt den Hinweis auf Tobis Mutter) und Bergschlaf (Tobis Mutter hoch am Berg, ohne Prüfung nach Davids verstottertem Kompliment, f6). Reihenfolge der
  Zauber laut Tobis Mutter und Knappe (f8): erst die Wurzeln, dann die Raben, dann der Schlaf. **Niederlage:** David oder Julebär fällt.
- **Spannung:** kein Nachschub; jede Woche besetzen Ritter des Kaisers einen weiteren Pass; zwei Helden, drei weit entfernte Orte.
- **Übernahme:** Davids und Julebärs Entwicklung mit den drei Zaubern. Stufengrenze 7. Beide Helden lernen die drei Zauber. Die Watschn ist gestrichen (Spieler, 21.12.2026: passt nicht dazu) – auch aus dem Spiel entfernt.
- **Texte:** f1, f2, f4, f5, f9, f6, f8 (f3 und f7 entfallen).

### Kapitel VII – Die Schlacht am Birnbaum (etwa 55 Minuten)
- **Man spielt** sechs Helden mit ihrer Entwicklung (Ausnahme von der Fünfergrenze): Lina, Zuzanne, Fenja, Juli, David, Julebär; dazu die drei Elfenorte.
  Alle Einheiten, Gilde III, der Berggeist.
- **Verbündete Computerparteien** (Wunsch des Spielers: alle Helden kommen vor): die Elfen-Partei mit Loni, Leo, Laura und Tobis Mutter (eigener Ort, bleiben eher
  bei ihren Städten); Arne und Stefan kommen an Tag 2 persönlich mit Rittern und Ogern (g3). Teams/`ally()` gibt es schon.
- **Sieg:** nur eines – der Kaiser schläft wieder. Er steht fest am Birnbaum; sein Trupp steht jede Runde wieder auf, bis im selben Kampf nacheinander
  **Wurzelgriff, Rabenruf und Bergschlaf** auf ihn gewirkt werden (David kann alle drei). Sisi muss nicht besiegt werden. **Niederlage:** alle Elfenorte verloren.
- **Gegner:** der Kaiser (ohne Stadt, wenige starke Rittertrupps ziehen vom Birnbaum aus über die Karte, „brutal“) und Sisi (Salzburg, Hallein), die **immer wieder angreift**.
- **Karte:** etwa 16 Helden auf ~2100 begehbaren Feldern (doppelt so dicht wie im Finale der ersten Kampagne) – im Probespiel prüfen, notfalls Karte erweitern.
- **Texte:** g1 bis g8 (g8 Lonis Schlusswort), Epilog h1. Sisi kommt im Epilog vorerst nicht vor (Spieler: eher nicht, später noch einmal überlegen).

## 6. Was dafür neu gebaut werden muss

| Was | Wofür | Einschätzung |
|---|---|---|
| Viertes Volk: Einheiten, Gebäude mit Gilde III, Stadtbilder, Heldinnen, zehn Zauber, Computer nutzt die Zauber | alles | groß; danach Paarungen und Schwierigkeit neu messen |
| Neue Karte „Berchtesgadener Land“ aus festem Raster | Prolog, II bis VII | groß (wie „Wasserburg“); eigene Funktionen, alte Karten und `CAMP_FP` unberührt |
| Gelände ändert sich im Spiel (Wald wird Wiese); beim Laden wiederherstellen | I | klein bis mittel; Kampagnenstände speichern das Gelände bisher nicht |
| Trupps holen Sägewerke zurück | I | klein (Ereignis nach Tagen) |
| Kreaturen einer Art schließen sich einem Helden immer an | II (Raben), VI (Sagentiere) | vorhanden (Bären bei Julebär, Horde bei Stefan) |
| Übermächtiges Heer, das langsam nachrückt | II | klein (fester Computer-Held mit Marschbefehl oder Tageslimit) |
| Zähler für zwei Helden in der Zielanzeige | III | klein (wie der Wipfel-Zähler) |
| Zwei Ziele nacheinander | IV | vorhanden |
| Held ohne Stadt und ohne Anwerben, Ziel „fünf beliebige Städte“ | V | klein |
| Jede Woche wird ein Pass besetzt | VI | klein (Tagesereignis setzt Wächter) |
| Zauber als Belohnung eines besuchten Ortes mit Bedingung | VI | klein |
| Trupp, der wieder aufsteht, bis drei Zauber in Reihenfolge gewirkt sind | VII | mittel (Kampfregel nur für diesen Trupp) |
| Sechs Helden für einen Spieler | VII | klein |
| Zwei verbündete Computerparteien, eine erst ab Tag 2 | VII | klein (Teams vorhanden) |
| Feste Startwerte für nie gespielte Helden (Loni, Lina, Laura, Tobis Mutter, Arne, Stefan) | VII | klein |
| Stufengrenze 7 für alle | alle | vorhanden (`campLvCap`) |
| Erzähler mit eigenem Bild (der Knappe) und Rabenzahl im Kapitelkopf | alle | klein |
| Freischaltung der Bergelfen nach dem Finale | danach | klein; offen, wie es online gilt |

## 7. Vorschlag für die Reihenfolge

1. ~~Bilder auswählen und Dialoge festlegen~~ – erledigt (21.12.2026).
2. Noch fehlende Bilder malen (siehe 8), dann das Volk der Bergelfen als viertes Volk bauen, zuerst nur für Tests sichtbar; Paarungen messen.
   **Stand 21.12.2026: Volk gebaut** (Schlüssel `elves`, `FAC.elves.hid` = noch nicht wählbar; Einheiten `zirbe … geist` mit Ausbau `…2`, `raben`;
   Gilde I–III (`mage3` nur bei `mageMax:3`) lehrt nur die Bergzauber (`SP` mit `el:1`, `SPE(l)`), alle anderen Gilden und Kartenfunde nur die alten (`SPK()`);
   Wirkung in `bergZauber`, KI in `aiBergWert`; Sonderfähigkeiten `chain` (Blitz springt über), `split` (Lichtsplitter), `regen` (Mooshüter), `magic` (Eulenreiterin);
   Heldinnen in `FAC.elves.names` mit Eigenheiten Kriegerin, Heilerin, Enzian, Kater). Wilde Kreaturen und Kartenzauber werden nie aus den Bergelfen ausgelost (`el`),
   damit Zufalls- und Kampagnenkarten gleich bleiben. Tests: `node tests/run.js bergelfen`; Paarungen: `FS=kingdom,covenant,stronghold,elves node tests/duell.js 50 "" elves-kingdom,kingdom-elves`.
   Die Werte sind ein erster Wurf und werden nach den Duellen abgestimmt.
   Erste Duelle (21.12.2026, je Richtung 50 Partien, Chiemgau normal; Siege als Bergelfen gegen Computer / Siege des anderen Volks gegen Bergelfen-Computer):
   Königreich 54 % / 68 % (−14), Grabesbund 60 % / 64 % (−4), Horde 48 % / 58 % (−10) – im Schnitt etwa 9 Punkte schwächer (Streuung bei 50 Partien etwa ±10).
   Nach zäheren Mooshütern (Verteidigung 16/18, Lebenspunkte 62/75; Wunsch des Spielers, „so ist der gedacht“): Königreich 58 % / 58 % (0), Grabesbund 68 % / 46 % (+22),
   Horde 64 % / 58 % (+6) – im Schnitt etwa 9 Punkte stärker; Grabesbund wohl teils Streuung, mit 100er-Läufen bestätigen.
   Bestätigt mit 100 Partien je Richtung: Königreich 68 % / 60 % (+8), Grabesbund 61 % / 54 % (+7), Horde 57 % / 59 % (−2) – im Schnitt +4, also etwa ausgeglichen
   (Streuung je Paarung etwa ±7). Die Mooshüter waren der Hebel (vorher im Schnitt −9).
3. Karte „Berchtesgadener Land“ bauen, je Kapitel ein Bild des Ausschnitts zur Freigabe.
   **Stand 21.12.2026: Karte gebaut** (Schlüssel `bgl`, noch nicht in der Einrichtung wählbar; `__start({map:'bgl'})` in Tests). Raster `BGL` in `index.html`,
   erzeugt von `entwuerfe/karte-berchtesgadener-land/raster-bauen.py` aus Grobentwurf 4 (`grobentwurf4.json`) – Änderungen dort machen und neu einsetzen.
   Dazu gekommen: sechs Flusslücken geschlossen (diagonal zwischen zwei Wasserfeldern hindurch), Salzachbrücken in Salzburg und Hallein, Süden dichter bewaldet
   (um den Zauberwald am dichtesten) mit vier schmalen Waldwegen, Pfade zu allen Lichtungen, Insel im Königssee (drei Felder, Anleger Seelände ↔ Christlieger, Heiligtum).
   Feste Orte (`BGL.pl`): 8 Städte, 12 Almen, Hochthron (Weitblick), 11 Minen mit Wache (Salz = Kristall: Alte Saline Reichenhall, Salzbergwerke Dürrnberg und Berchtesgaden;
   Gold: Goldwäscher an der Salzach, Goldloch im Untersberg; Holz: Grödig, Bischofswiesen, Zauberwald; Erz: Marmorbruch Fürstenbrunn, Erzgrube Hallthurm, Eisenhammer Hintersee),
   Birnbaum am Walserfeld, Wallfahrtskirche Maria Gern. Kreaturen, Schätze, Truhen, Heiligtümer werden wie auf Wasserburg zufällig verteilt (die Kampagne legt sie je Kapitel fest).
   Freies Spiel (falls später gewünscht): bis 4 Spieler, Teams Salzstädte / Elfenorte / Dörfer, jeder gegen jeden `BGL_FFA` (Startorte nach Messung gewählt, dazu Startgold `BGL_GOLD` – nur freies Spiel; Zahlen in `MESSUNGEN.md` → „Startorte ‚Berchtesgadener Land‘ im freien Spiel ausgeglichen“). Bild: `entwuerfe/karte-berchtesgadener-land/bgl-spielkarte.jpg`.
   Nachbesserung nach dem ersten Bild (Wunsch des Spielers): keine zwei Straßen nebeneinander (Weg nach Hallein zweigt bei Fürstenbrunn ab), Wege geglättet
   (Eckfelder fallen weg, Schrägen statt Treppen), Brücken mindestens zwei Felder lang (ein Feld nur für Anleger), Schneegrat Ahornalm – Hoher Göll – Priesbergalm
   und Höhenweg übers Hagengebirge zur Gotzenalm.
   **Vom Spieler freigegeben (21.12.2026).** Muss in einem Kapitel noch etwas platziert werden, darf die Karte dafür leicht angepasst werden (Zusage des Spielers) –
   immer in `raster-bauen.py` ändern, mit `--einsetzen` übernehmen, `node tests/run.js bgl` laufen lassen.
   Tests: `node tests/run.js bgl`. Offen: Ausschnitte je Kapitel (mit den Kapiteln).
4. Kapitel der Reihe nach, wie bei der ersten Kampagne: I auf der alten Karte zuerst (braucht die neue Karte nicht), dann Prolog, II, III …
   **Stand 22.12.2026 abends: Prolog und alle sieben Kapitel gebaut** (davor:)
   **Stand 22.12.2026: Gerüst, Prolog, Kapitel I und II gebaut** (versteckt, nur auf der Vorschau sichtbar) – Einzelheiten, Messwerte und offene Fragen in `KAMPAGNE-2-TECHNIK.md` Abschnitt 6 und 7.
5. Jedes Kapitel mit dem Menschen-Modell messen (`tests/kampagne-sim.js` erweitern), dann Probespiel auf der Vorschau.
6. Veröffentlichen und Freischaltung erst, wenn der Spieler es will.

## 8. Noch offen

- **Dialoglänge (vorgemerkt, nicht beschlossen; Spieler, 21.12.2026: „merk es mal so vor“):** Der Spieler empfand die Dialoge als etwas lang. Gezählt: insgesamt
  etwa 1700 Wörter gegen 1600 in der ersten Kampagne, je Stelle eher kürzer (Median 28 gegen 34 Wörter) – aber mehr Unterbrechungen: Prolog 7 Stellen, Kapitel I 10
  (erste Kampagne Kapitel I: 4). Mögliche Kürzung, falls es im Probespiel zu lang wirkt: Kapitel I auf 6 Stellen (a8 nur beim ersten Sägewerk, a3 an den Brief a2
  anhängen, a4 streichen oder an den Anfang von Kapitel II), Prolog auf 4 (p3 an p2 anhängen, p6 und p7 als kurze Meldung beim Aufheben), b6 ein Baumalter
  streichen, b7 und f5 straffen; Kapitel VI und VII so lassen. Ergebnis etwa 1400 Wörter. `GEWAEHLT.md` bleibt bis dahin unverändert gültig.

- **Fehlende Bilder:** der Knappe (Erzähler, mehrere Szenen), Erzählbilder für die Kapitel wie in der ersten Kampagne (u. a. drei für p1), die drei Zutaten
  als Quest-Gegenstände (Gamsbart, Enzianwurzel, Marmorsplitter), Lager der Holzknechte, ein Titelbild der Kampagne. Neue Bilder im Stil der vorhandenen (Vorlagen mitgeben).
- Werte aller Einheiten und Zauber; ob die Hüterzauber vor Kapitel VI in der Gilde fehlen (Vorschlag: ja); ob die Siegerin der Wette einen Vorteil bekommt.
- ~~Freischaltung der Bergelfen online~~ – entschieden und gebaut (29.12.2026): je Gerät; freigeschaltet sein muss nur, wer Elfen oder die Karte auswählt (`KAMPAGNE-2-TECHNIK.md`, Abschnitt 6a). Offen: Wortlaut der Zeile unter dem Siegbild.
- Sisi im Epilog (eher nicht).
- Stufengrenzen und Dauer sind Schätzungen; sie werden wie bei der ersten Kampagne im Probespiel festgelegt.
