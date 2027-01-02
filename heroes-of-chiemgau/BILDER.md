# Eigene Grafiken für Heroes of Chiemgau

Das Spiel nutzt automatisch Bilder aus dem Ordner `img/`, der neben der `index.html` liegt.
Fehlt ein Bild, zeigt es weiter ein Emoji. Du kannst also Bild für Bild nachrüsten.


> **Hinweis:** Im Spiel liegen die Bilder als **WebP** (kleiner, gleiche Qualität). Neue PNGs von Codex werden vor dem Einchecken auf 512 px verkleinert und in WebP umgewandelt.

## Qualität

Ziel ist ein **detailreicher, hochauflösender, gemalter Look**, nicht Pixelgrafik.

- Figuren und Objekte: **PNG mit transparentem Hintergrund**, quadratisch, mindestens **1024×1024**
- Geländetexturen: **nahtlos kachelbar** (seamless), quadratisch, 1024×1024 oder 2048×2048, ohne Transparenz
- Kampfhintergründe: Querformat, z. B. **1920×1080** oder größer

Das Spiel skaliert die Bilder selbst und zeichnet in voller Bildschirmauflösung, also auch auf Retina- und 4K-Displays scharf.

## Stil-Vorgabe (jedem Bild-Prompt voranstellen)

> Hochauflösende, detailreiche digitale Fantasy-Malerei im Stil klassischer Strategiespiel-Artworks:
> gemalt wie Gouache/Öl, feine Texturen, warmes Licht, satte Farben, klare Silhouette, leichte Aufsicht von schräg oben.
> Ein einzelnes Motiv, zentriert, vollständig sichtbar, transparenter Hintergrund, keine Schrift, kein Rahmen, kein Boden.

Für Texturen und Hintergründe gilt dasselbe, aber ohne „transparenter Hintergrund“ und ohne „einzelnes Motiv“.

## Heldenporträts → `img/helden/<name>.png`

Die Helden entstehen aus **Name und Beschreibung** (festgelegt in `DEF_NAMES` in der index.html, Format `Name – Beschreibung`).
Die Beschreibung bestimmt im Spiel auch Klasse und Boni:

| Datei | Prompt-Motiv (Brustbild, Blick leicht zur Seite) | Klasse und Boni im Spiel |
|---|---|---|
| `juli.png` | Juli, bärtiger Holzfäller mit dunklen Haaren und rot-schwarz kariertem Hemd, Axt über der Schulter | Holzfäller: +2 Holz/Tag, Hemd +1 Verteidigung |
| `arne.png` | Arne, blonder Paladin mit langen, vollen Locken und schwarzer Brille, glänzende Rüstung mit Wappenrock | Paladin: +1 Verteidigung, +1 Wissen, Brille +1 Wissen |
| `stefan.png` | Stefan, braunhaariger Barbar mit Schnauzbart, Fellumhang und mächtiger Streitaxt | Barbar: +2 Angriff, Bart +1 Angriff |
| `julebaer.png` | Julebär, drahtiger Druide mit weißblonder Halbglatze, Eichenstab mit Mistelzweig, grüner Umhang aus Moos und Blättern | Druide: +1 Wissen, +1 Holz/Tag, Halbglatze +1 Zaubermacht, drahtig +150 Bewegung |
| `david.png` | David, Magier mit kurzem aschblondem/grauem Haar, Magierrobe, unter dem Arm ein Skateboard mit Runen | Magier: +1 Zaubermacht, Skateboard +300 Bewegung |
| `herzog-tassilo.png` | Herzog Tassilo, stolzer frühmittelalterlicher Ritter-Herzog in Kettenhemd und Krone | Ritter |
| `der-abt-von-seeon.png` | Der Abt von Seeon, finsterer Totenbeschwörer in schwarzer Kutte, grünes Geisterlicht | Nekromant |
| `wildschuetz-jennerwein.png` | Wildschütz Jennerwein, verwegener Wilderer mit Gamsbart am Hut und Stutzen | Jäger |
| `die-salzgraefin.png` | Die Salzgräfin, kühle Zauberin in dunklem Samtkleid, Salzkristalle schweben um ihre Hand | Magierin, +1 Salz/Tag |
| `maerchenkoenig-ludwig.png` | Märchenkönig Ludwig, schwärmerischer König im Hermelinmantel | König: +250 Gold/Tag |
| `graf-vom-inn.png` | Graf vom Inn, Raubritter mit Eisenhelm | Ritter |

Neue Helden trägst du einfach im Spiel ein. Der Dateiname wird dort angezeigt.

## Einheiten → `img/einheiten/<datei>.png`

Wichtig: Kreaturen **blicken nach rechts**, das Spiel spiegelt sie für die Gegenseite.

| Datei | Motiv |
|---|---|
| `spear.png` | Speerträger: bayerischer Landsknecht mit Langspieß und Rundschild, blau-weiße Kleidung |
| `bow.png` | Bogenschütze mit Langbogen, grüner Filzhut mit Feder |
| `eagle.png` | Sturmadler: riesiger Steinadler mit Blitzen im Gefieder, im Flug |
| `sword.png` | Schwertkämpfer in Plattenrüstung mit Zweihänder |
| `monk.png` | Kampfmönch in brauner Kutte, wirft leuchtende heilige Energie |
| `lancer.png` | Lanzenreiter: Ritter zu Pferd mit Lanze, blau-weiße Schabracke |
| `seraph.png` | Seraph: strahlender Engelskrieger mit sechs Flügeln und Flammenschwert |
| `skel.png` | Skelettkrieger mit rostigem Schwert und Schild |
| `ghoul.png` | Ghul: gebeugter, ausgemergelter Untoter mit Klauen |
| `wraith.png` | Schemen: schwebender Geist in zerfetztem Umhang, Sense |
| `vamp.png` | Vampir-Edelmann mit Umhang, rote Augen |
| `lich.png` | Lich: Skelettmagier in Robe mit grün leuchtendem Stab |
| `dread.png` | Todesritter auf skelettiertem Schlachtross |
| `dragon.png` | Knochendrache, untot, grünes Leuchten |
| `wolpi.png` | Wolpertinger: Hase mit Rehgeweih, Entenflügeln und Fangzähnen |
| `haber.png` | Haberfeldtreiber: vermummter bayerischer Bauer mit geschwärztem Gesicht, Dreschflegel und Laterne |
| `tatzel.png` | Tatzelwurm: Alpen-Lindwurm mit Katzenkopf und zwei Vorderbeinen |
| `wolf.png` | Grauer Wolf, knurrend |
| `spider.png` | Riesenspinne |
| `bear.png` | Höhlenbär, aufgerichtet |
| `ogre.png` | Oger mit Keule |
| `unicorn.png` | Weißes Einhorn, aufbäumend |

## Aufgerüstete Einheiten → `img/einheiten/<datei>.png`

Wie oben: Kreaturen blicken nach rechts, transparenter Hintergrund. Jede aufgerüstete Fassung soll **erkennbar dieselbe Figur, aber prächtiger, größer und stärker** wirken als die Grundfassung.

| Datei | Motiv |
|---|---|
| `spear2.png` | Hellebardier: bayerischer Landsknecht mit Hellebarde, Brustpanzer und Federbarett, blau-weiß |
| `bow2.png` | Armbrustschütze: schwere Armbrust, Lederwams, grüner Hut mit großer Feder |
| `eagle2.png` | Königsadler: goldener Riesenadler mit Blitzen im Gefieder und kleinem Kronenkamm, im Flug |
| `sword2.png` | Kreuzritter: Plattenrüstung mit blau-weißem Rauten-Wappenrock, Langschwert und Schild |
| `monk2.png` | Zelot: Mönch in weißer Kutte mit goldenem Saum, schleudert heilige Flammen |
| `lancer2.png` | Champion: schwer gepanzerter Ritter auf gepanzertem Schlachtross, lange Lanze, Wimpel |
| `seraph2.png` | Erzengel: strahlender Engel in goldener Rüstung mit großen weißen Flügeln und Flammenschwert |
| `skel2.png` | Skelettwächter: Skelett in rostiger Rüstung mit Hellebarde und Turmschild |
| `ghoul2.png` | Moderghul: massiger, halb verwester Untoter mit Ketten und langen Klauen |
| `wraith2.png` | Todesfee: kreischender Frauengeist in wehenden Fetzen, bläulich leuchtend |
| `vamp2.png` | Vampirfürst: Vampir-Adliger in prächtigem roten Mantel, Fledermausflügel-Kragen |
| `lich2.png` | Erzlich: Skelettmagier mit Krone und dunkler Robe, violett-grüne Magie |
| `dread2.png` | Höllenritter: Ritter in schwarzer Stachelrüstung auf brennendem Skelettross |
| `dragon2.png` | Geisterdrache: durchscheinender, geisterhafter Knochendrache mit blauem Leuchten |

## Orte → `img/orte/<datei>.png`

| Datei | Motiv |
|---|---|
| `wasserburg-am-inn.png` | Wasserburg am Inn: Altstadt auf der Innschleife mit Burg, Brucktor und bunten Inn-Stadt-Fassaden |
| `traunstein.png` | Traunstein: Festungsstadt mit Zwiebelturm, Burg und Fluss; Fahnen und Banner weiß-blaue Rauten wie bei den anderen Städten (12/2026 mit Codex aus dem alten Bild umgefärbt) |
| `rosenheim.png` | Rosenheim: Mittertor und Stadtplatz mit Laubengängen |
| `prien-am-chiemsee.png` | Prien: Marktort am See mit Zwiebelturm-Kirche und Dampfer-Anleger |
| `trostberg.png` | Trostberg: Stadt an der Alz mit Burg auf dem Hügel |
| `ruhpolding.png` | Ruhpolding: Bergdorf mit Barockkirche vor Bergkulisse |
| `burghausen.png` | Burghausen: die gewaltige, langgestreckte Burg auf dem Bergrücken über der Salzach |
| `kloster-gars.png` | Kloster Gars: barocke Klosterkirche mit zwei Zwiebeltürmen am Inn |
| `kufstein.png` | Kufstein: Festung mit rundem Kaiserturm auf dem Felsen über dem Inn |
| `walchsee.png` | Walchsee: Tiroler Dorf mit Kirche am Bergsee |
| `bad-reichenhall.png` | Bad Reichenhall: Salinenstadt mit Alter Saline vor den Bergen |
| `salzburg.png` | Salzburg: Festung Hohensalzburg über der Altstadt mit Domkuppeln |
| `<stadt>-grab.png` | **Grabesbund-Fassung jeder Stadt** (alle 12): gleiche Silhouette wie das Original (als Vorlage mitgeben), aber fahles Mondlicht, violette Banner, Knochenzierrat, Geisterlicht, kahle Bäume. Das Spiel wählt die Fassung nach der Fraktion der Stadt (`townImgKey`). |
| `kingdom.png` / `covenant.png` | allgemeine Burg des Königreichs (hell, blau-weiß) bzw. des Grabesbundes (düster, violett) – für Städte ohne eigenes Bild (Zufallskarten) |

## Kartenobjekte → `img/objekte/<datei>.png`

| Datei | Motiv |
|---|---|
| `held.png` | Held zu Pferd mit wehender Fahne (für die Karte) |
| `tanne.png` / `laubbaum.png` / `berg.png` | einzelne Tanne / einzelner Laubbaum / Alpengipfel mit Schnee (Kartendeko) |
| `gold.png` / `wood.png` / `ore.png` / `salz.png` | Haufen Goldmünzen / Holzstapel / Erzbrocken / Salzsäcke |
| `truhe.png` | Schatztruhe |
| `lagerfeuer.png` / `almhuette.png` | Lagerfeuer / Almhütte aus Holz mit Schindeldach |
| `artefakt.png` | leuchtender Sockel mit magischem Gegenstand |
| `brauerei.png` | bayerische Brauerei mit Sudhaus und Bierfässern |
| `saegewerk.png` | Sägewerk mit Wasserrad |
| `erzmine.png` | Bergwerkseingang mit Lore |
| `saline.png` | Saline (Salzsiederei) mit Sudpfanne und Dampf |
| `brunnen.png` | Heilquelle / Thermalbrunnen |
| `kloster.png` | Kloster oder Wallfahrtskirche mit Zwiebelturm |
| `gipfelkreuz.png` | Gipfelkreuz auf Felsspitze |
| `faehre.png` | Chiemsee-Raddampfer am Holzsteg |
| `schloss.png` | Schloss Herrenchiemsee |

## Gelände → `img/gelaende/<datei>.png` (nahtlose Texturen, Draufsicht)

`grass.png` (Almwiese), `dirt.png` (Ackerboden), `sand.png`, `snow.png`, `swamp.png` (Moor/Filz), `water.png` (Seewasser),
`forest.png` (Waldboden mit Moos), `mount.png` (Felsgrund).
Prompt-Zusatz: *„nahtlos kachelbare Textur in Draufsicht, ohne Schatten von Objekten, gleichmäßige Beleuchtung“.*

## Kampfhintergründe → `img/kampf/<datei>.png` (Querformat)

`standard.png` (Wiese mit Bergen am Horizont) sowie optional je Gelände: `grass.png`, `dirt.png`, `sand.png`, `snow.png`,
`swamp.png`, `forest.png`, `mount.png`, `road.png`. Blick leicht von oben auf ein offenes Schlachtfeld, die Mitte frei von Objekten.

Belagerung (Kampf gegen eine Stadt-Garnison), gleiche Perspektive, oben am Horizont die Stadtmauer, das Schlachtfeld davor frei:
- `burg_kingdom.png`: bayerische Stadtmauer mit Tortürmen, blau-weißen Fahnen und Zwiebelturm dahinter, Wiese davor
- `burg_covenant.png`: düstere Festungsmauer aus schwarzem Stein mit Knochenzinnen, grünem Geisterlicht und kahlem Boden davor
- `burg_elves.webp`: Stadt der Bergelfen – Mauer aus verflochtenem, lebendem Holz zwischen hellen Steinsockeln, geschnitztes Tor, grüne Banner mit silbernem Stern, dahinter Zirben, Morgendunst und Schneegipfel; Bergwiese davor (Entwurf `burg_elves_b`, vom Spieler am 26.12.2026 gewählt; Auftrag `entwuerfe/bergelfen/auftraege/x20_burg_elves.txt`; Variante a mit Steinmauer liegt unter `entwuerfe/bergelfen/kampf/`)

## Neue Kartenorte → `img/objekte/<datei>.png`

- `kapelle.png`: kleine weiße bayerische Wallfahrtskirche mit Zwiebelturm (gibt Moral)
- `maibaum.png`: bayerischer Maibaum, blau-weiß gestreift, mit Kranz und Zunftschildern (gibt Glück)
- `maibaum-alt.webp` (Kampagne, Kapitel I): derselbe Maibaum alt und morsch, abgeblätterte Streifen, vertrockneter Kranz (Codex, Vorlage `maibaum`)
- `img/kampagne/<name>.webp` (Kampagne): Bilder der Erzähler-Dialoge, vollflächige gemalte Szenen 512 px (Codex, Vorlagen `orte/kloster-gars` + Motiv): `prolog-maibaeume`, `prolog-sage`, `prolog-abt`, `maibaumfest` (Kapitel I), `tatort`, `gars-sieg`, `gars-durchsucht` (II), `amulett-versteck`, `zwei-wipfel` (IV: Abt hält den Chieminger und den Ameranger Wipfel), `zwei-wipfel-e` (dasselbe mit dem Eggstätter Wipfel; Auswahl über `imgBy`) (III), `zwei-wipfel`, `ritual`, `zu-spaet` (IV), `feldzug`, `abt-ende`, `epilog` (V; Wipfel aus `artefakte/wipfel_a` eingesetzt und vom Kranz überdeckt, Juli, Axt und Arnes Gesicht per Ausschnitt-Bearbeitung korrigiert), `prolog-wipfel` (Vorlage für die Wipfel), `finale` (Siegerbild am Ende der Kampagne statt der Porträtreihe, `winPic`: die fünf Freunde Arm in Arm auf dem Hochfelln, 768×512 im Querformat; Vorlage `vorlage-fuenf` aus den Heldenporträts, Wipfel nach `artefakte/wipfel_*` nachgebessert); ein Dialogschritt nutzt sein Bild über `img`. `tut-sieg` (Siegerbild für das Ende des Tutorials, Gegenstück zu `finale`: Juli und Julebär stoßen vor Wasserburg mit Maßkrügen an, Speerträger und Bogenschütze jubeln, ein Sturmadler segelt fern am Himmel, Heinz trottet davon – bewusst ohne Axt und Stab; 768×512 im Querformat, Codex, Vorlagen Heldenporträts, Einheiten, Wasserburg und `finale`; eingebunden über `winPic:'tut-sieg'` an der Mission „Julebärs Schule“: im Sieg-Dialog und oben auf der Tutorialseite, sobald das Tutorial geschafft ist). **Jeder Maibaum trägt oben den geschnitzten Wipfel, unten mit hohler Glocke über der Stammspitze – klein, kaum breiter als der Stamm** (Wunsch des Spielers; Vorlage `prolog-wipfel` nur für die Form mitgeben). Auch `objekte/maibaum` und `maibaum-alt` tragen ihn
- `img/artefakte/siegel.webp`: goldenes Siegelamulett mit dem Zeichen des Abts (Kreuz mit Totenkopf, wie auf seiner Brust und seinen Bannern), Codex; passt zum Erzählerbild `amulett-versteck`
- `img/artefakte/wipfel_a|e|c.webp`: die drei Glückswipfel (Ameranger: Edelweiß und Rautenwappen, Eggstätter: Hirsch, Chieminger: Breze, Hopfen, Maßkrug), Codex nach `kampagne/prolog-wipfel`
- `img/ui/ziel.webp`: bayerische Schützenscheibe mit Pfeil (Codex, Vorlage `ui/schriftrolle`), Emoji 🎯 für Missionsziele
- `img/ui/brief.webp`: versiegelter Brief (Codex, Vorlage `ui/schriftrolle`), Emoji ✉ in Brief-Dialogen
- `maibaum-leer.webp` (Kampagne, Kapitel II): leerer Maibaumständer nach dem Diebstahl, Sockel wie beim Maibaum (Codex, Vorlage `maibaum`); ein Objekt nutzt beide über `o.img`

## Karte „Hinterm Berg“

- `img/objekte/schneetanne.webp`: tief verschneite Tanne (Codex, Vorlage `tanne`) für den Winterwald um die verschneite Mitte; wird nur auf dieser Karte geladen (`o_schneetanne`, gezeichnet über `hbWinter`)
- `img/objekte/hb-einoedhof.webp`: oberbayerischer Bergbauernhof mit Hoflinde, Brunnentrog und halb ausgegrabener Schatztruhe (Codex, Vorlagen `wbg-burgstallhof` + `almhuette`); Schatz am Talende (`type:'castle'`, `hof:1`)
- `img/objekte/hb-drei-linden.webp`: drei uralte Linden mit Bildstock und Bank (Codex, Vorlagen `wbg-burgstallhof` + `hb-einoedhof`); Schrein „Die drei Linden“, lehrt einen starken Zauber
- Die Aussichtskanzel nutzt `wbg-schoene-aussicht`.

## Karte „Wasserburg“ (nur dort geladen)

- `img/gelaende/pflaster.webp`, `leite.webp` (Innleite) und die Wasserburger Fassungen `wbg-grass`, `wbg-water`, `wbg-forest`, `wbg-road` (abgestimmt auf die Häuser)
- `img/objekte/dachhaus1–4.webp`: Altstadthäuser aus der Vogelperspektive; Gelände „Häuser“ (`dach`) zeichnet je Feld eines davon auf Pflaster
- Objektbilder dieser Karte liegen mit 256 px vor (das Spiel verkleinert ohnehin auf 256 px); Kampfhintergründe werden erst beim Kampf geladen (`wbgLoadK`)
- `img/objekte/wbg-*.webp`: Minen (Bäckerei, Brauerei, Schmiede, Stahlbau, Holzlager, Holzhandel, Sägewerk), Schatz Burgstallhof (drei Weiden, nach Fotos recherchiert), `wbg-baum` (Kosaklinde und Eichen am Burgstallhof, Zierde) und Wahrzeichen (Brucktor, Burg, Hungerturm, Rathaus, St. Jakob, Badria, Schöne Aussicht); ein Objekt nutzt sein Bild über `o.img`
- `img/orte/<bar>.webp` und `-grab.webp`: die acht Bars als Stadtbilder (Codex mit Internetsuche nach der echten Außenansicht, ohne Logos und Schrift)
- `img/objekte/wbg-h-*.webp`: Hindernisse im Stadtkampf (Bierfässer, Marktstand, Brunnen, Handkarren, Biertisch, Blumenkübel, Litfaßsäule, Holzstapel) im Stil von Fels/Baum
- `img/ui/innschleife.webp`: Symbol der Karte in der Kartenauswahl (Emoji 🏘)
- `img/kampf/wbg_<gelände>.webp`: Kampfhintergründe (Pflaster, Wiese, Innleite, Wald, Weg, Brücke, Belagerung Königreich/Grabesbund) ohne Alpen am Horizont

## Bilder ins Spiel bringen

Lege die PNGs in die Ordner oben und lade die Seite neu. Alternativ lädst du sie hier im Chat hoch und ich sortiere sie ein.
Oder ich erzeuge sie direkt per Codex CLI mit deinem ChatGPT-Konto.

## Karte „Hinterm Berg“ (12/2026, mit Codex)

- `img/einheiten/hb_riese.webp` (Bergriese: halb Fels, bemoost, Fichtenstamm als Keule), `hb_jagd.webp` (Wilde Jagd: Geisterjäger mit Hirschgeweih-Helm auf schwarzem Ross, Hunde, Raben),
  `hb_drache.webp` (Seedrache: türkisgrüner Wasserdrache ohne Flügel), `hb_kaser.webp` (Kasermandl: knorriger Almgeist mit Käsekelle und grüner Laterne) – die vier Pass-Bosse
- `img/einheiten/gams.webp` (Weiße Gams), `percht.webp` (Schiachpercht mit Glocken und Rute), `vened.webp` (Venedigermandl mit Bergspiegel, Spitzhacke und Goldsack) – Kreaturen nur auf dieser Karte (`hb:1`)
- `img/orte/aschau-im-chiemgau.webp` (Schloss Hohenaschau über dem Dorf, Kampenwand, Kirche mit zwei Zwiebeltürmen), `marquartstein.webp` (Burg über der Tiroler Ache),
  `reit-im-winkl.webp` (verschneites Bergdorf als Festung mit Ringmauer); jeweils auch `-grab` und `-ork` (Vorlage: das eigene Original plus Ruhpolding in der jeweiligen Fassung)
- Vorlagen für den Stil: Einheiten `tatzel`, `haber`, `behe`, `wolpi`; Städte `ruhpolding`, `walchsee`, `kufstein`. Aufträge je Bild einzeln und parallel (16 Bilder in zwei Stufen, etwa 5 Minuten).

## Laden und Speicher (vor allem ältere iPhones)

- Karte, Symbole und Emojis laden die verkleinerte Fassung `img/klein/…` (höchstens 256 px, `tools/bilder-klein.py`), nur große Anzeigen (Porträts, Siegbild) das Original.
- Jede Bildadresse trägt beim Veröffentlichen eine Prüfsumme (`…webp?h=…`, über `imgV`). Der Service Worker liefert solche Bilder nur noch aus seinem Speicher, Cloudflare schickt sie mit 30 Tagen Gültigkeit (`_headers` aus `tools/seite-bauen.sh`). Ein geändertes Bild bekommt eine neue Prüfsumme und wird dadurch sofort neu geladen.
- Safari begrenzt den Speicher aller Zeichenflächen (Canvas). Deshalb entsteht die 256er-Zeichenfläche eines Symbols (`IMG[key]`) und seine Umrandung (`IMGO[key]`) erst beim ersten Zeichnen auf Karte oder im Kampf; beim Start lädt das Spiel nur die Bilder.
- Ist der Speicher trotzdem voll (iPhone X), zeigt Safari statt Bildern ein Fragezeichen, Leisten verschwinden, die Karte bleibt schwarz. Weitere Sparmöglichkeiten, falls nötig: Umrandungen (je 320×320) und Kachelspeicher (`CHUNK_MAX`) auf Apple-Geräten verkleinern.

## Moral, Glück und Fähigkeiten

- `img/symbole/moral.webp` (goldene Fanfare mit blau-weißem Wimpel), `img/symbole/glueck.webp` (vierblättriges Kleeblatt)
- `img/faehigkeiten/<fähigkeit>.webp` – je ein Symbol für jede Helden-Fähigkeit (Schlüssel wie in `SK` in der index.html: logistik, pfadfinder, aufklaerung, angriff, schiessen, ruestung, fuehrung, glueck, zauberei, intelligenz, landbesitz, diplomatie, feldscher)

## Oberflächen-Symbole → `img/ui/<name>.webp`

Emojis im Text werden automatisch durch Bilder ersetzt (Tabelle `EMOI` in der index.html: Emoji → Bildpfad).
Fehlt ein Bild, bleibt das Emoji stehen. Neue Symbole: Bild nach `img/ui/` legen und in `EMOI` eintragen.
Vorhanden u. a.: brille, hemd, bart, glatze, skateboard, drahtig, krone, freunde, linkzettel, schriftrolle, kalender, burg, sanduhr, stern,
pferdekopf, zauberbuch, teilen (✂, Spielfiguren mit goldener Trennlinie: Trupp halbieren), hammer, weiter, speichern, laden, zurueck, kaefer, ausbau, runter, haken, schloss, weltkugel,
glocke, kette, automat, fahne, flucht, totenkopf, herz, pokal, ente, pfote, fluegel, blutstropfen, spross, winken,
augen, angst, warnung, aktualisieren, handy, installieren, teilen, karte, berge, wuerfel, leicht, schwer, sonnenaufgang, menue, ton, stumm, muelleimer (🗑, Eisen-Mülleimer mit Deckel: aus der Liste entfernen), verteilen (🔀, Haufen Spielfiguren → Reihe einzelner Figuren: Trupp verteilen), wiederholung (⏪, Rückwärtspfeil um Sanduhr), Rückblick-Knöpfe play (⏵), pause (⏸), anfang (⏮), schritt-zurueck (◀), schritt-vor (⏩, gespiegelt), rueckblick (🎬, Chronik-Rolle mit Karte), beute (🎁, Lederbeutel mit Krone, Ring und Münzen – erbeutete Artefakte), einstellungen (⚙️, Messing-Zahnrad mit Schraubenschlüssel), selbst (✋, erhobener Panzerhandschuh – Automatik im Kampf abbrechen).

- `img/helden/unbekannt.webp`: unbekannter Held (Kapuze, goldenes Fragezeichen) – Platzhalter, bis ein Online-Mitspieler seinen Helden wählt

## Untote Österreicher (Karte „Haberer & Habsburger“) → `img/helden/<name>.webp`

Gleicher Stil wie die übrigen Heldenporträts, aber untot (fahle Haut, leuchtende Augen, Grabesnebel – mit Witz):
`sisi` (Geisterkaiserin im weißen Sternenkleid), `andreas-hofer` (Tiroler Geisterhauptmann mit Rauschebart und Stutzen),
`sennerin-von-der-gwirchtalm` (Almhexe mit Butterfass), `wolferl-mozart` (Werwolf mit Perücke und Geige),
`paracelsus` (untoter Alchemist mit Elixier), `sepp-der-gamsjaeger` (Skelettjäger mit Gamsbart).

## Fraktion „Horde“ (Goblins, Orks, Ungeheuer)

- `img/einheiten/`: `gob`, `gob2` (Goblin, Goblin-Plünderer), `wolfr`, `wolfr2` (Wolfsreiter, Wolfsräuber), `orca`, `orca2` (Ork-Axtwerfer, Ork-Kriegsherr), `ogrk`, `ogrk2` (Ogerkrieger, Ogerschamane), `thund`, `thund2` (Donnervogel, Sturmvogel), `cyc`, `cyc2` (Zyklop, Zyklopenkönig), `behe`, `behe2` (Behemoth, Urbehemoth) – eigene Gestaltung, Blick nach rechts
- `img/orte/stronghold.webp`: Stadtbild der Horde (Palisaden, Fellzelte, Schädeltürme); `img/orte/<stadt>-ork.webp`: jede benannte Stadt als Horde-Fassung (gleiche Ansicht, von Orks übernommen und heruntergekommen: Palisaden, rote Banner, Zelte, kaputte Fenster, fehlende Ziegel); `img/ui/kriegsgeschrei.webp` (📯, brüllender Orkkopf mit Kriegshorn); `img/kampf/burg_stronghold.webp`: Kampfhintergrund vor der Palisade (Banner mit Hörnerschädel wie in den Hordenstädten – bewusst kein bekanntes Logo)

## Stadtgebäude je Fraktion → `img/gebaeude/<id>_<fraktion>.webp`

Grabesbund (`_covenant`): Gruftrat (hall2), Knochenkapitol (hall3), Schattenzitadelle (citadel), Totenschenke (tavern), Nekromantengilde I/II (mage1/mage2), Knochenmarkt (market) – schwarzer Stein, violette Lichter, Knochen.
Horde (`_stronghold`): Häuptlingshütte, Kriegshäuptlingshalle, Palisadenburg, Grogstube, Schamanenzelt, Tauschplatz – Holz, Fell, Hörnerschädel-Banner. Namen in `BLD_F` (index.html).

## Bergelfen und Kampagne 2 „Die Raben vom Untersberg“ (12/2026, mit Codex)

Entwürfe, Aufträge und Werkzeuge liegen unter `entwuerfe/bergelfen/` (`auftraege/*.txt`, `werkzeug/los.sh` schickt einen Auftrag, `werkzeug/sammeln.py` sammelt die PNGs ein;
je Gruppe ein Ordner mit WebP 512 px). Ins Spiel übernommen: Einheiten, Gebäude und Zaubersymbole der Bergelfen, Stadtbilder der neuen Orte in vier Fassungen
(`img/orte/<ort>`, `-grab`, `-ork`, `-elf`), Elfen-Fassung aller alten Städte (`-elf`), Heldinnen (`img/helden/leo`, `lina`, `laura`, `loni`, `zuzanne`, `fenja`, `tobis-mutter`),
dazu für die Kampagne: der Knappe als Erzähler in karolingischer Tracht (`img/helden/der-knappe`; zu Karls Zeit gab es keine Wappen), Erzählbilder `img/kampagne/raben-kaiser` (der schlafende Kaiser, der Bart liegt als Spirale auf dem Marmortisch), `raben-berg` (Untersberg mit kreisenden Raben, der Knappe zählt) und `raben-meldung` (der Knappe meldet dem Schlafenden) – Auftrag `entwuerfe/bergelfen/auftraege/n1_erzaehlbilder.txt`, Vorlagen `kampagne/prolog-sage` und der Knappe und die drei Zutaten des Prologs (`img/artefakte/gamsbart`, `enzian`, `marmor`). Porträts sind mittig eingepasst (wie `sammeln.py` sie ablegt),
Artefakte wie die vorhandenen (512 px, ein Gegenstand).

## Verkleinerte Fassungen

Das Spiel lädt Symbole und Kartenbilder aus `img/klein/` (höchstens 256 px, schneller beim Start). Nach jedem neuen oder geänderten Bild:

```bash
python3 tools/bilder-klein.py
```

`tools/bild-einbau.py` ruft das automatisch auf. Der Test „bilder: verkleinerte Fassungen …“ schlägt fehl, wenn eine Fassung fehlt oder veraltet ist.
- Kampagne 2 (22.12.2026): Helden `patrick`, `tobi`, `koenig-watzmann`, `lazarus-gitschner` (Aufträge `hk30`, `hk31`) – `patrick` seit 2.1.2027 unten bei 88 % gerade abgeschnitten, damit er den Rahmen wie die anderen ausfüllt (Wunsch des Spielers; ungeschnitten: `entwuerfe/bergelfen/helden/patrick_g.webp`); Erzählbilder `kampagne/raben-kaiser` (neu, Bart um den Tisch), `raben-meldung` (neu), `raben-berg-1`, `raben-berg-2` (Aufträge `n2`–`n4` in `entwuerfe/bergelfen/auftraege/`).
- Kampagne 2, Kapitel III: Erzählbild `kampagne/raben-berg-3` (kein Rabe mehr am Berg, neun fern über dem Zauberwald; Auftrag `n5`).
- Kampagne 2, Kapitel IV: Erzählbilder `kampagne/raben-berg-4`, `kampagne/raben-bart` (Auftrag `n6`), Porträt `helden/der-kaiser` (Auftrag `hk36`, Fassung a).
- Kampagne 2, Kapitel V neu („Des Kaisers Zorn“, 26.12.2026): Porträts der drei Paladine `helden/roland` (Auftrag `hp1`, Fassung a mit Helm und Horn Olifant – am 29.12.2026 vom Spieler bestätigt), `helden/olivier` (Auftrag `hp2`, Fassung b ohne Helm, Schwert mit Kristallknauf – vom Spieler gewählt), `helden/erzbischof-turpin` (Auftrag `hp4`, Fassung d: gerader Streitkolben wie ein Bischofsstab – vom Spieler gewählt; im ersten Auftrag `hp3` war der Schaft verbogen); Schlussbild `kampagne/raben-mauer` (Auftrag `n24`, Fassung c, vom Spieler gewählt: Sisi und Paracelsus von schräg hinten auf der Mauer von Salzburg, in der Ebene Birnbaum und Heer, mittig am Horizont der Untersberg; frühere Fassungen a/b aus `n23` ohne Berg, d mit dem Berg rechts).
- Siegerbild der zweiten Kampagne (28.12.2026, Wunsch des Spielers): `kampagne/raben-sieg` (768×512 wie `finale`, Auftrag `n41`, eingebaut ist Auftrag `n44`, Fassung g: die Nachbesserung von e nach den Anmerkungen des Spielers (Lonis Kinn weicher, Fenjas Ohr kleiner, Leos Lächeln feiner und Gesicht schmäler, ihr Arm liegt auf Stefans Schulter, Arne mit Unterkörper, Juli ohne Axt mit gereckter Faust; h = zweiter Versuch). Davor Auftrag `n43`, Fassung e: wie c, aber jedes Paar tut etwas anderes (Lina liest aus den Briefen vor, der Rabe zupft an Stefans Schnurrbart, Laura setzt Arne einen Blütenkranz auf, Fenjas Katze sitzt auf Davids Kopf, Juli und Zuzanne jubeln) – Wunsch des Spielers: nicht alle sollen sich verliebt ansehen; Fassung f lockerer gestellt. Davor Auftrag `n42`, Fassung c: alle elf in zwei Reihen, die fünf Paare beisammen – Julebär+Lina, Stefan+Leo, Arne+Laura, David+Fenja, Juli+Zuzanne, dazu Loni am Stamm (Wunsch des Spielers; ausdrücklicher Zusatz zu Anatomie und Händen); Fassung d dieselben in einer Reihe, a/b die ersten Entwürfe ohne Leo und Laura, alle unter `entwuerfe/bergelfen/erzaehlbilder/raben_sieg_*`). Eingebunden über `winPic` am letzten Kapitel. Codex nimmt höchstens 5 Vorlagenbilder je Auftrag – die neun Porträts deshalb als zwei beschriftete Figurenblätter mitgegeben.
- `kampagne/raben-einsicht` neu (29.12.2026, Auftrag `n51`, Fassung b – Wahl des Spielers): der Kaiser trägt seinen Umhang, der Knappe legt zusätzlich eine Decke in derselben Farbe über ihn.
- Nach der Durchsicht des Spielers (29.12.2026): `artefakte/gamsbart` neu (Auftrag `a40`, Fassung a: ganz weiß, nur mit Lederband, ohne Silberhülse) und `kampagne/raben-zutaten` neu (Auftrag `n50`, Fassung a: weißer Gamsbart, Wurzel vom Gelben Enzian, Marmor – kein Stein mit Bart mehr).
- Freischaltung (29.12.2026, Auftrag `s30`, Wahl des Spielers): `ui/kater` (Fenjas Kater Lue und Kamek, Fassung b; `EMOI` 🐈) und `ui/bgl` (Kartensymbol „Berchtesgadener Land“: Watzmann über dem Königssee, Fassung a; `EMOI` 🏞). Die Zeile „Freigeschaltet …“ unter dem Siegbild zeigt das Stadtbild `orte/elves` wie die Fraktionswahl. Nicht gewählt: `bgl_b` (Untersberg), `bergelfen_a`/`_b` (Entwürfe in `entwuerfe/bergelfen/symbole/`).
- `kampagne/raben-heer` noch einmal (29.12.2026, Auftrag `n48`, Fassung c – Wahl des Spielers): Juli kleiner und mit kürzeren Beinen.
- Kein Rabe mehr, solange der Kaiser wach ist (29.12.2026, Wunsch des Spielers): neues Porträt `helden/der-knappe-ohne` (Auftrag `hk37`, Fassung a) – in Kapitel V, VI und im Finale bis zum Rabenruf über `bild` der Mission statt `der-knappe`; dazu die drei Bilder aus Kapitel V ohne den Raben beim Knappen: `kampagne/raben-wach`, `raben-erwacht`, `raben-karte` (Auftrag `n49`, die alten Fassungen stehen in der Versionsgeschichte).
- `kampagne/raben-heer` nachgebessert (28.12.2026, Wunsch des Spielers: Juli so muskulös wie auf den anderen Bildern; Auftrag `n47`, Fassung a, b als zweiter Versuch unter `entwuerfe/bergelfen/erzaehlbilder/raben_heer_juli_*`).
- Letztes Bild des Enddialogs (28.12.2026, Wunsch des Spielers: nur das erste Grün, kein Wald): `kampagne/raben-berg-gruen` (Auftrag `n46`, Fassung a: kahle Hänge mit Gras, Moos, Schösslingen und Baumstümpfen; b noch kahler) statt `raben-berg`, das im Prolog bleibt.
- Enddialog des Finales mit vier verschiedenen Bildern für die vier Zeilen (28.12.2026, Wunsch des Spielers): `raben-frage` (Kaiser fragt), `raben-zahl` (= Fassung b von `n40`: weit, der Rabenkreis), `raben-einsicht` (Auftrag `n45`, Fassung a: dem Kaiser fallen die Augen zu, der Knappe hält den Mantel bereit; b weiter gefasst), `raben-schlaf` (Mantel liegt über ihm).
- Drei Bilder für das Finale (28.12.2026, Wunsch des Spielers: nach jedem Zauber ein Bild, im Enddialog nicht viermal dasselbe; vorläufig je Fassung a, Fassung b unter `entwuerfe/bergelfen/erzaehlbilder/`): `kampagne/raben-wurzeln` (Auftrag `n38`: Wurzelgriff), `kampagne/raben-bergschlaf` (`n39`: Nebel mit Sichelmond, das Schwert fällt), `kampagne/raben-frage` (`n40`: der Knappe zählt die Raben, für die ersten zwei Sätze des Enddialogs). Der Birnbaum auf der Karte nutzt `objekte/birnbaum` an der Stelle der Kirche („Birnbaum am Walserfeld“, in allen Kapiteln).
- Der dürre Birnbaum als Hindernis im Kaiserkampf (28.12.2026, Wunsch des Spielers): `objekte/birnbaum` (Auftrag `o20`, Fassung a: kahl, mit dem roten Schild; Fassung b mit welken Blättern und Rabe unter `entwuerfe/bergelfen/symbole/`). Wird erst beim Kaiserkampf geladen (`o_birnbaum`), bis dahin steht der Laubbaum; größer gezeichnet als die anderen Hindernisse.
- Symbol für das Finale in der Kapitelübersicht (27.12.2026): `ui/raben-birnbaum` (Auftrag `u20`, Fassung a: der dürre Birnbaum mit Schild und Rabe, freigestellt; Fassung b mit ersten Blättern unter `entwuerfe/bergelfen/symbole/`).
- Drei Lehr-Bilder für Kapitel VI (27.12.2026, Wunsch des Spielers; gewählt vom Spieler: Laura a, Leo a, Tobis Mutter b; die anderen Fassungen unter `entwuerfe/bergelfen/erzaehlbilder/`): `kampagne/raben-lehre-laura` (Auftrag `n35`: Wurzelgriff auf der Insel), `kampagne/raben-lehre-leo` (`n36`: der Rabe auf Davids Arm, Leo lacht), `kampagne/raben-lehre-mutter` (`n37`: Bergschlaf als Nebel mit Sichelmond, Julebär gähnt) – je bei dem Satz, mit dem die Lehrmeisterin den Zauber weitergibt.
- Fünf Erzählbilder für Stellen ohne passendes Bild (27.12.2026, Wunsch des Spielers; je Fassung a vom Spieler bestätigt, Fassung b unter `entwuerfe/bergelfen/erzaehlbilder/`; `raben-schlaf` neu gemalt als Fassung c aus Auftrag `n34` (vom Spieler bestätigt) – in a und b war ein Rabe auf den Schild gemalt, der Schild ist sonst schlicht; jetzt sitzt ein echter Rabe auf dem Schildrand, Fassung d: auf dem Ast): `kampagne/raben-zutaten` (Auftrag `n29`: Paracelsus mit Gamsbart, Enzian, Marmor und dem bärtigen Kiesel – Ende Prolog), `kampagne/raben-bannwald` (`n30`: Juli auf dem Holzstapel in der Rodung, Blick zum Untersberg – Ende Kapitel I, bei Julis Antwort), `kampagne/raben-dreizauber` (`n31`: David mit Wurzel, Rabenfeder und Sichelmond, Julebär daneben – Ende Kapitel VI, statt noch einmal `raben-still`), `kampagne/raben-himmel` (`n32`: der Kaiser sieht in den Rabenwirbel – Rabenruf im Finale), `kampagne/raben-schlaf` (`n33`: der Kaiser schläft am Birnbaum ein, der Knappe deckt ihn zu – Schluss des Finales, vor `raben-berg`).
- Kapitel V, weitere Erzählbilder (26.12.2026, vom Spieler bestätigt; die andere liegt unter `entwuerfe/bergelfen/erzaehlbilder/`): `kampagne/raben-karte-weit` (Auftrag `n25`, Fassung a: Tisch und Landkarte von schräg oben – Eröffnung, Satz 2) und `kampagne/raben-karte` (Fassung b: Landkarte und Gesichter nah – Satz 3), `kampagne/raben-turpin` (`n26`, a: Turpin reitet segnend aus dem Felsentor – Tag 8), `kampagne/raben-beide` (`n27`, a: Roland bläst das Horn, Turpin hebt den Streitkolben – Tag 15), `kampagne/raben-gefallen` (`n28`, a: Banner des Kaisers über der Festung – Niederlage).
- Kampagne 2, Kapitel V: Einheit `einheiten/bergritter` (Ritter des Berges, Auftrag `eu15`, Fassung a mit Flügellanze), Erzählbilder `kampagne/raben-wach`, `kampagne/raben-birnbaum` (Auftrag `n7`). Dazu `kampagne/raben-erwacht` (Auftrag `n21`, Fassung d **gespiegelt**, vom Spieler am 26.12.2026 gewählt: der Kaiser stemmt sich links vom Tisch hoch, der Bart dreimal um den Tischsockel, der entsetzte Knappe stolpert rechts zurück, ohne Adler auf der Tunika – gespiegelt, damit Kaiser links und Knappe rechts stehen wie auf `raben-wach`; Korrekturen des Spielers am ersten Versuch `n20`) für den ersten Satz „Er ist wach“; `raben-wach` (Schwert) steht seitdem beim letzten Satz. Weitere Fassungen (a, b, d) unter `entwuerfe/bergelfen/erzaehlbilder/`. `kampagne/raben-still` (Kapitel VI) seit 26.12.2026 ohne Frost (Auftrag `n22`, Fassung c, vom Spieler gewählt: Herbstnebel, bleigrauer Himmel, warme Erdfarben – dem Spieler war das erste Bild „zu weihnachtlich“; das alte liegt als `erz_still.webp` bei den Entwürfen).
- Kampagne 2, Kapitel VI: Erzählbild `kampagne/raben-still` (Auftrag `n8`); Lehrmeisterinnen als Kartenobjekte `objekte/lehre-laura|leo|mutter` (Kopien der Porträts).
- Kampagne 2, Kapitel I: `helden/juli-hut` (Juli mit Trachtenhut und Gamsbart, Auftrag `hk37`, Fassung a) – nur als Porträt in Kapitel I, bis Loni den Hut herunterschießt.
- Titelbilder der Kampagnen (Auswahl im Menü): `kampagne/titel-maibaum` = Kopie von `prolog-maibaeume` (das erste Bild der Kampagne; Wunsch des Spielers – das eigens gemalte passte nicht), `kampagne/titel-raben` (Auftrag `n12`, vom Spieler abgenommen); `kampagne/raben-hut` (dritte Fassung, Loni weiter hinten).
- Kampagne 2 (22.12.2026, Schluss von Kapitel II): Erzählbilder `kampagne/raben-heer` (das Heer der Gräfin rückt am Morgen ins Holzfällerlager ein, Juli und Lina sehen zu) und `kampagne/raben-neun` (kahler Hang, neun Raben fliegen zum Zauberwald), Auftrag `n13_kap2_ende`. Heldin `zuzanne` neu (`zuzanne_m`, Aufträge `hk39`, `hk40`).
- Kampagne 2 (23.12.2026): `kampagne/raben-heer` ersetzt (`raben_heer_f`: Heer im Tal, Juli ohne Axt – Aufträge `n16`, `n18`), neu `kampagne/raben-sorge` (der Knappe geht besorgt aus der Halle, Rabenfeder in der Hand; Aufträge `n15`, `n17`).
- Kampagne 2, Kapitel II (23.12.2026): Einheit `einheiten/untersbergrabe` (Rabe vom Untersberg: ein einzelner großer Kolkrabe mit Goldreif am Bein, Auftrag `eu16`, Fassung a im Angriffsflug; b im Gleitflug liegt als Entwurf vor).
- Kampagne 2, Kapitel III (23.12.2026): Erzählbild `kampagne/raben-briefe` (Zuzanne, Fenja und Loni in der Schreibstube der Gräfin, Briefe mit Sternsiegel; Auftrag `n19`, Fassung a; b weiter gefasst liegt als Entwurf vor).
- Kampagne 2 (24.12.2026): Einheit `einheiten/bergschuetze` (Schütze des Berges: fränkischer Langbogenschütze aus dem Untersberg, zweite eigene Einheit des Kaisers; Auftrag `eu17`, Fassung a mit gespanntem Bogen, b zieht einen Pfeil).
- Kampagne 2, Finale (24.12.2026): Einheit `einheiten/kaiser` (der Kaiser als ganze Figur auf dem Schlachtfeld; Auftrag `eu18`, Fassung b mit vorgestrecktem Schwert, a mit erhobenem Schwert).
