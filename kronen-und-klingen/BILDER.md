# Eigene Grafiken für Kronen & Klingen

Das Spiel nutzt automatisch Bilder aus dem Ordner `img/`, der neben der `index.html` liegt.
Fehlt ein Bild, zeigt es wie bisher ein Emoji. Du kannst also Bild für Bild nachrüsten.

**Format:** PNG, quadratisch (z. B. 1024×1024), **transparenter Hintergrund**. Die Größe passt das Spiel selbst an.

## Stil-Vorgabe (bei jedem Bild in ChatGPT voranstellen)

> Erstelle ein quadratisches PNG mit transparentem Hintergrund im Stil einer handgemalten Fantasy-Strategiespiel-Grafik
> (Gouache/Ölfarbe, warme satte Farben, klare dunkle Konturen, leichte Aufsicht von schräg oben, gut lesbar auch in sehr kleiner Größe).
> Ein einzelnes Motiv, zentriert, ganzer Körper sichtbar, keine Schrift, kein Rahmen, kein Boden-Hintergrund.

Tipp: Erstelle alle Bilder im selben Chat, damit der Stil einheitlich bleibt („gleicher Stil wie vorher“).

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
| `wolpi.png` | Wolpertinger: Hase mit Rehgeweih, Entenflügeln und Fangzähnen (bayerisches Fabelwesen) |
| `haber.png` | Haberfeldtreiber: vermummter bayerischer Bauer mit geschwärztem Gesicht, Dreschflegel und Laterne |
| `tatzel.png` | Tatzelwurm: Alpen-Lindwurm mit Katzenkopf und zwei Vorderbeinen |
| `wolf.png` | Grauer Wolf, knurrend |
| `spider.png` | Riesenspinne |
| `bear.png` | Höhlenbär, aufgerichtet |
| `ogre.png` | Oger mit Keule |
| `unicorn.png` | Weißes Einhorn, aufbäumend |

## Orte → `img/orte/<datei>.png`

| Datei | Motiv |
|---|---|
| `wasserburg-am-inn.png` | Wasserburg am Inn: Altstadt auf der Innschleife mit Burg, Brucktor und bunten Inn-Stadt-Fassaden |
| `traunstein.png` | Traunstein: Stadtplatz mit Brunnen, Lindl-Kirche und Kirchturm, als dunkle Feindesfestung |
| `rosenheim.png` | Rosenheim: Mittertor und Stadtplatz mit Laubengängen |
| `prien-am-chiemsee.png` | Prien: Marktort am See mit Zwiebelturm-Kirche und Dampfer-Anleger |
| `trostberg.png` | Trostberg: Stadt an der Alz mit Burg auf dem Hügel |
| `ruhpolding.png` | Ruhpolding: Bergdorf mit Barockkirche vor Bergkulisse |
| `kingdom.png` / `covenant.png` | allgemeine Burg des Königreichs (hell, blau-weiß) bzw. des Grabesbundes (düster, violett) |

## Kartenobjekte → `img/objekte/<datei>.png`

| Datei | Motiv |
|---|---|
| `held.png` | Held zu Pferd mit wehender Fahne (für die Karte) |
| `gold.png` / `wood.png` / `ore.png` / `salz.png` | Haufen Goldmünzen / Holzstapel / Erzbrocken / Salzsäcke |
| `truhe.png` | Schatztruhe |
| `lagerfeuer.png` / `almhuette.png` | Lagerfeuer / Almhütte aus Holz mit Schindeldach |
| `artefakt.png` | Leuchtender Sockel mit magischem Gegenstand |
| `brauerei.png` | Bayerische Brauerei mit Sudhaus und Bierfässern |
| `saegewerk.png` | Sägewerk mit Wasserrad |
| `erzmine.png` | Bergwerkseingang mit Lore |
| `saline.png` | Saline (Salzsiederei) mit Sudpfanne und Dampf |
| `brunnen.png` | Heilquelle / Thermalbrunnen |
| `kloster.png` | Kloster mit Zwiebelturm |
| `gipfelkreuz.png` | Gipfelkreuz auf Felsspitze |
| `faehre.png` | Chiemsee-Raddampfer am Holzsteg |
| `schloss.png` | Schloss Herrenchiemsee |

## Heldenporträts → `img/helden/<name>.png`

Die Dateinamen siehst du im Spiel unter **Menü → 👥 Heldennamen** (z. B. „Maxi Müller“ → `maxi-mueller.png`).
Für Porträts von Freunden kannst du in ChatGPT ein Foto hochladen (natürlich nur mit deren Einverständnis) und schreiben:

> Erstelle aus diesem Foto ein Fantasy-Heldenporträt (Brustbild) im obigen Stil, als bayerischer Ritter/Magier/… mit transparentem Hintergrund.

## Bilder ins Spiel bringen

Lege die PNGs in die Ordner oben (z. B. `kronen-und-klingen/img/einheiten/spear.png`) und lade die Seite neu.
Alternativ lädst du sie hier im Chat hoch und ich sortiere sie ein.
