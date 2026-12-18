# Schreibt die Auftragsdateien für Codex (Bergelfen: Einheiten, Helden, Orte, Objekte, Zauber). Nur Entwürfe – eingebaut wird nichts.
import os
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'auftraege'); os.makedirs(A, exist_ok=True)

STIL = """Stil (für alle Bilder gleich): Hochauflösende, detailreiche digitale Fantasy-Malerei im Stil klassischer Strategiespiel-Artworks: gemalt wie Gouache/Öl, feine Texturen, warmes Licht, satte Farben, klare Silhouette, leichte Aufsicht von schräg oben. Ein einzelnes Motiv, zentriert, vollständig sichtbar (nichts abgeschnitten, ringsum etwas Rand), transparenter Hintergrund, keine Schrift, kein Rahmen, kein Boden, kein Bodenschatten.

Die beigefügten Bilder stammen aus demselben Spiel. Übernimm von ihnen NUR Malstil, Detailtiefe, Lichtstimmung und die Größe des Motivs im Bild – nicht Kleidung, Farben oder Figur."""

VOLK = """Das Volk der Bergelfen (gilt für alle Bergelfen-Bilder): schlanke, stolze Elfen mit spitzen Ohren aus den bayerischen Alpen, im Berggewand: Loden und Leinen in Moosgrün, Steingrau und Naturweiß, Hirschhornknöpfe, gestickte Edelweiß- und Enzianblüten, Schmuck aus Silber und Bergkristall (kein Gold), dazu Federn, Flechten, Moos und Rinde. Einzelne Akzente in Enzianblau. Ernst und würdevoll, zornig entschlossen, nicht niedlich, nicht verspielt. Keine blau-weißen Rauten, keine Wappen, keine Lederhosen-Folklore. Magie zeigt sich als silbrig-weißes Leuchten wie Mondlicht auf Schnee."""

EINHEIT = "Einheiten: Ganzkörper von Kopf bis Fuß, Blick und Bewegung nach rechts, anatomisch korrekt (zwei Arme, zwei Beine, fünf Finger je Hand), dynamische, gut lesbare Haltung, die Figur füllt etwa 85 % der Bildhöhe."
TIER = "Sagentiere: ganzes Tier, Blick und Bewegung nach rechts, anatomisch korrekt (richtige Zahl der Beine), kraftvoll und würdevoll, nicht niedlich. Man soll die Magie sofort spüren: silbrig-weißes Leuchten, feine Lichtfunken wie Schneekristalle, kein Comic."
ENDE = "Nenne am Ende für jedes Bild den Pfad der PNG-Datei, je eine Zeile genau im Format NAME: PFAD (NAME wie oben)."

def auftrag(datei, kopf, bilder, extra=''):
    t = "Erzeuge mit deinem Bildgenerierungs-Werkzeug die unten genannten Bilder für ein Fantasy-Strategiespiel. Jedes Bild einzeln erzeugen, als PNG, quadratisch (mindestens 1024×1024), mit transparentem Hintergrund. Ändere keine Dateien, schreibe keinen Code.\n\n"
    t += kopf + "\n\n" + (extra + "\n\n" if extra else '') + "Bilder:\n" + "\n".join(f"{i + 1}. {n} — {b}" for i, (n, b) in enumerate(bilder)) + "\n\n" + ENDE + "\n"
    open(os.path.join(A, datei + '.txt'), 'w', encoding='utf-8').write(t)

K_ELF = STIL + "\n\n" + VOLK + "\n\n" + EINHEIT
K_TIER = STIL + "\n\n" + VOLK + "\n\n" + TIER

# ---- Einheiten: Elfen ----
auftrag('e1_schuetzin', K_ELF, [
 ('zirbenschuetzin_a', 'Zirbenschützin der Bergelfen: junge Elfe spannt einen hohen Langbogen aus hellem Zirbenholz, Pfeil mit Rabenfedern, kurzer moosgrüner Lodenumhang mit Kapuze, Köcher aus Birkenrinde, Edelweiß am Kragen.'),
 ('zirbenschuetzin_b', 'Zirbenschütze der Bergelfen: Elf kniet halb und zielt mit einem geschwungenen Recurvebogen aus Horn und Zirbenholz, grauer Lodenmantel mit Flechtenbesatz, Federn im langen Haar, an der Hüfte ein Bündel Pfeile mit Bergkristallspitzen, die schwach silbrig glimmen.'),
])
auftrag('e2_almhueter', K_ELF, [
 ('almhueter_a', 'Almhüter der Bergelfen (einfache Fußtruppe): junger Elf mit langem Bergstock mit Eisenspitze wie ein Speer, kleiner runder Schild aus Rinde und Leder, schlichter naturweißer Leinenkittel, moosgrüne Lodenweste, Wadenwickel, wachsam vorwärts schreitend.'),
 ('almhueter_b', 'Almhüterin der Bergelfen (einfache Fußtruppe): junge Elfe mit Hirtenstab, an dessen Ende eine gebogene Klinge sitzt, über der Schulter ein Fellumhang aus grauem Loden, Gürtel mit Hirschhornschnalle, kleiner Bergkristall als Anhänger, entschlossen ausschreitend.'),
])
auftrag('e3_kraeuterzauberin', K_ELF, [
 ('kraeuterzauberin_a', 'Kräuterzauberin der Bergelfen (Fernkampf mit Magie, Heilerin): Elfe in langem naturweißem Gewand mit moosgrünem Lodenüberwurf, Kranz aus Arnika und Enzian im Haar, in der erhobenen Hand ein Bündel Bergkräuter, aus dem silbrig-weißes Licht und schwebende Blütenblätter strömen, Kräutertasche an der Hüfte.'),
 ('kraeuterzauberin_b', 'Kräuterzauberin der Bergelfen (Fernkampf mit Magie, Heilerin): Elfe mit geflochtenem silberblondem Haar schleudert mit ausgestrecktem Arm eine leuchtende Kugel aus Pollen und Licht, in der anderen Hand ein Mörser aus Bergkristall, grauer Lodenmantel mit gestickten Edelweiß, Federn und getrocknete Kräuter am Gürtel.'),
])
auftrag('e4_wetterruferin', K_ELF, [
 ('wetterruferin_a', 'Wetterruferin der Bergelfen (mächtige Zauberin, Fernkampf mit Blitzen): hochgewachsene Elfe mit wehendem Haar hebt einen knorrigen Stab aus Zirbenholz mit einem großen Bergkristall, um den Kristall kleine Gewitterwolken und verästelte silberweiße Blitze, langer Lodenmantel in Steingrau mit Enzianblau gefüttert, Federkragen aus Rabenfedern.'),
 ('wetterruferin_b', 'Wetterruferin der Bergelfen (mächtige Zauberin, Fernkampf mit Blitzen): ältere, strenge Elfe mit silbernem Stirnreif schwebt eine Handbreit über dem Boden, beide Hände erhoben, zwischen den Händen ein Wirbel aus Schneekristallen, Föhnwind und Blitzen, weiter Umhang aus Flechten und grauem Loden, der im Sturm flattert.'),
])
auftrag('e5_reiter', K_ELF, [
 ('hirschreiter', 'Hirschreiter der Bergelfen (schwere Reiterei): Elf in leichter Rüstung aus Leder, Silber und Rinde reitet auf einem mächtigen Rothirsch mit ausladendem Geweih, lange Lanze aus Eschenholz mit Kristallspitze, Zaumzeug aus geflochtenem Gras mit Edelweiß, der Hirsch im Sprung nach rechts.'),
 ('steinbockreiterin', 'Steinbockreiterin der Bergelfen (schwere Reiterei): Elfe mit Speer und kleinem Schild reitet auf einem großen, kräftigen Alpensteinbock mit gewaltigen gebogenen Hörnern, der trittsicher über Fels nach rechts stürmt; würdevoll und kriegerisch, nicht komisch; grauer Lodenumhang, Sattel aus Fell.'),
])
auftrag('e6_klingen', K_ELF, [
 ('silberdistel_wache', 'Silberdistel-Wache der Bergelfen (Nahkampf-Elite): Elf mit schlankem Schwert und einem Schild in Form einer Silberdistel, Brustpanzer aus getriebenem Silber über moosgrünem Loden, Helm mit zwei Rabenfedern, fester Stand, Schild vorn.'),
 ('mooshueter', 'Mooshüter (Waldgeist der Bergelfen, Nahkampf): mannshohe Gestalt aus Rinde, Moos und Flechten mit einem kleinen Hirschgeweih, Augen aus silbrigem Licht, Arme wie knorrige Äste mit Krallen aus Wurzeln, aus den Schultern wachsen Farn und kleine Bergblumen; schreitet drohend nach rechts.'),
])
# ---- Einheiten: Sagentiere ----
auftrag('s1_raben', K_TIER, [
 ('rabenschwarm_a', 'Rabenschwarm vom Untersberg: sieben bis neun große Kolkraben im dichten Schwarm, Flug nach rechts, glänzendes schwarzes Gefieder mit silbrigem Schimmer, Augen leuchten silberweiß, zwischen den Vögeln feine Nebelschleier.'),
 ('rabenschwarm_b', 'Rabenschwarm vom Untersberg: ein sehr großer Leitrabe mit ausgebreiteten Schwingen vorn, dahinter fünf kleinere Raben, Flug nach rechts, an den Flügelspitzen lösen sich Federn in silbernen Nebel auf, kleine Bergkristalle in den Krallen.'),
])
auftrag('s2_goldhorn_luchs', K_TIER, [
 ('goldhorn', 'Goldhorn: sagenhafte weiße Gams mit leuchtend goldenen, glatten Hörnern, größer und edler als eine gewöhnliche Gams, springt mit gesenktem Kopf nach rechts, wo die Hufe auftreffen sprießen Edelweiß und Enzian, silbrig-weißes Leuchten im Fell.'),
 ('geisterluchs', 'Geisterluchs: großer Luchs mit Pinselohren im Sprung nach rechts, Fell silbergrau, der hintere Teil des Körpers löst sich in Nebel und Schneetreiben auf, Augen leuchten hell wie Mondlicht, lautlos und unheimlich.'),
])
auftrag('s3_hirsch_geier', K_TIER, [
 ('kronenhirsch', 'Kronenhirsch: riesiger weißer Hirsch mit mächtigem Geweih, zwischen den Stangen schwebt ein Stern aus silberweißem Licht, das Geweih glimmt wie Bergkristall, stolz aufgerichtet im Schritt nach rechts, Moos und Flechten hängen vom Geweih.'),
 ('bartgeier', 'Bartgeier der Bergelfen: riesiger Bartgeier mit rostorangem Brustgefieder und dunklen Schwingen im Sturzflug nach rechts, rote Ringe um die hellen Augen leuchten wie Glut, Fänge vorgestreckt, hinter den Schwingen ein Schleier aus silbrigem Licht.'),
])
auftrag('s4_berggeist', K_TIER, [
 ('berggeist_a', 'Berggeist (stärkste Einheit der Bergelfen – der Berg selbst steht auf): riesige, breitschultrige Gestalt aus grauem Kalkfels, durchzogen von Wurzeln, bewachsen mit Moos, Latschenkiefern und Alpenblumen, auf dem Kopf ein gewaltiges Geweih aus knorrigem Holz, in Brust und Augen leuchten Adern aus Bergkristall silberweiß, kein Gesicht eines Menschen, eher eine Maske aus Stein; schreitet schwer nach rechts. Deutlich anders als ein bärtiger Riese mit Keule: keine Waffe, kein Bart, kein Lendenschurz.'),
 ('berggeist_b', 'Berggeist (stärkste Einheit der Bergelfen – der Berg selbst steht auf): hoch aufragende, hagere Gestalt, halb Fels, halb uralter Baum: Beine und Arme aus verdrehten Wurzeln und Stämmen, Rumpf aus geschichtetem Fels mit einem leuchtenden Bergkristall als Herz, Schultern mit Schnee bedeckt, Kopf wie ein Hirschschädel aus Stein mit weit ausladendem Geweih, um ihn kreisen Raben und Schneekristalle; hebt eine Hand beschwörend nach rechts.'),
])
# ---- Helden ----
K_HELD = STIL + "\n\n" + VOLK + "\n\nHeldenporträts: Brustbild, Blick leicht zur Seite (nach rechts), ausdrucksstarkes Gesicht, anatomisch korrekt, transparenter Hintergrund."
auftrag('h1_helden', K_HELD, [
 ('heldin_bergmagierin', 'Junge Bergmagierin der Bergelfen, übermütig und zornig-entschlossen: spitze Ohren, wildes kastanienbraunes Haar mit eingeflochtenen Arnikablüten und einer Rabenfeder, herausforderndes halbes Lächeln, moosgrüner Lodenumhang mit silberner Distelbrosche, über ihrer offenen Hand tanzt ein silberweißer Blitz.'),
 ('held_hueter', 'Junger Hüter der Bergelfen, tapfer, ruhig und ernst: spitze Ohren, dunkles Haar zum Zopf gebunden, klare enzianblaue Augen, grauer Lodenmantel mit Fellkragen, über der Schulter ein Bogen aus Zirbenholz, auf dem Lederhandschuh sitzt ein kleiner Rabe, am Hals ein Bergkristall.'),
 ('lehrmeisterin_alt', 'Uralte Lehrmeisterin der Bergelfen: sehr alte, würdevolle Elfe mit langem weißem Haar, tiefen Falten und strengem, wissendem Blick, Stirnreif aus Silber mit einem Bergkristall, weißes Gewand mit Flechten und Moos am Saum, auf der Schulter ein Rabe, in der Hand ein Zweig mit Enzian.'),
 ('kaiser_im_berg', 'Der schlafende Kaiser aus dem Untersberg, gerade erwacht (kein Elf, ein Mensch): uralter, mächtiger Kaiser des frühen Mittelalters mit eiserner Bügelkrone, ein sehr langer weißer Bart quillt über die Rüstung, grimmiger, verschlafener Blick, Mantel aus verblichenem Purpur mit Staub und Spinnweben, auf der Schulter Marmorstaub; ernst und bedrohlich, nicht komisch.'),
])
# ---- Orte (Stadtbilder) ----
K_ORT = STIL + "\n\n" + """Stadtbilder: eine kleine Siedlung als rundliche Insel-Vignette von schräg oben gesehen, wie die beigefügten Stadtbilder (gleiche Größe, gleiche Art von Ausschnitt, rundum weich auslaufend, transparenter Hintergrund). Viele liebevolle Details, keine Menschen im Vordergrund, keine Schrift."""
ELFORT = "Baustil der Bergelfen: geschwungene Holzbauten aus Zirbenholz mit Dächern aus Schindeln und Moos, in die Bäume und Felsen hineingebaut, Stege und Brücken, Laternen mit silberweißem Licht, Bergkristalle als Schmuck, Gärten mit Alpenblumen; keine Kirchen, keine Burgmauern aus Stein."
auftrag('o1_berchtesgaden', K_ORT, [
 ('berchtesgaden_a', 'Berchtesgaden als Hauptstadt der Bergelfen: Elfenstadt im grünen Talkessel, im Hintergrund der markante Doppelgipfel des Watzmann, in der Mitte eine hohe Halle aus Holz und Bergkristall. ' + ELFORT),
 ('berchtesgaden_b', 'Berchtesgaden als Hauptstadt der Bergelfen: terrassenförmig an einen bewaldeten Hang gebaute Elfenstadt, ein Wasserfall fließt durch die Mitte, darüber der Doppelgipfel des Watzmann mit Schnee, ein großer alter Baum als Mittelpunkt. ' + ELFORT),
])
auftrag('o2_zauberwald_au', K_ORT, [
 ('zauberwald', 'Zauberwald: verborgener Elfenort in einem dichten, moosigen Bergwald voller bemooster Felsblöcke, an einem kleinen smaragdgrünen See (Hintersee), Baumhäuser und Hängebrücken zwischen alten Fichten, silbrige Lichter schweben zwischen den Stämmen. ' + ELFORT),
 ('schoene_au', 'Schöne Au: Elfenort auf einer blühenden Wiese am Ufer eines tiefgrünen, fjordartigen Bergsees (Königssee) mit steilen Felswänden dahinter, Stege und schlanke Boote am Ufer, Pavillons aus Holz, überall Alpenblumen. ' + ELFORT),
])
auftrag('o3_hallein_doerfer', K_ORT, [
 ('hallein', 'Hallein: alte Salzstadt an einem breiten Fluss (Salzach), dicht gedrängte hohe Bürgerhäuser mit bunten Fassaden, Salzstadel und Sudhaus mit rauchenden Schloten, Salzfässer am Kai, Kirchturm, eine Brücke, dahinter ein bewaldeter Berg mit Stolleneingang.'),
 ('bischofswiesen', 'Bischofswiesen: kleines Bauerndorf in einem weiten Wiesental der Alpen, ein paar breite Bauernhöfe mit flachen Schindeldächern und Blumenbalkonen, Heustadel, Viehweide mit Zaun, kleine Kapelle mit Zwiebelturm, Obstbäume.'),
 ('marktschellenberg', 'Marktschellenberg: kleines Marktdorf in einem engen Bergtal an einem rauschenden Fluss, Häuser dicht am Ufer, ein Marktplatz mit Brunnen, eine überdachte Holzbrücke, Mühle mit Wasserrad, steile Waldhänge dahinter.'),
])
# ---- Kartenobjekte ----
K_OBJ = STIL + "\n\nKartenobjekte: ein einzelnes Objekt für die Landkarte, von schräg oben, wie die beigefügten Objekte (gleiche Größe im Bild), transparenter Hintergrund, kein Boden außer einem kleinen Sockel aus Gras oder Fels."
auftrag('k1_objekte', K_OBJ, [
 ('rabenbaum', 'Rabenbaum: uralte, riesige Bergfichte mit knorrigem Stamm und Flechtenbärten, in der Krone mehrere Rabennester, einige Raben sitzen auf den Ästen, einer fliegt auf.'),
 ('kahlschlag', 'Kahlschlag: drei frische Baumstümpfe mit hellen Schnittflächen, daneben ein Stapel entasteter Stämme, eine Axt steckt in einem Stumpf, Sägespäne, ein einzelner Farn.'),
 ('steinmandl', 'Steinmandl: sorgfältig aufgeschichteter Steinturm aus flachen grauen Kalksteinen als Wegzeichen im Gebirge, oben ein kleiner Bergkristall, der schwach silbrig leuchtet, am Fuß Edelweiß.'),
])
auftrag('k2_objekte', K_OBJ, [
 ('birnbaum', 'Der Birnbaum vom Walserfeld: alter, verdorrter, knorriger Birnbaum ohne Blätter, an einem Ast hängt ein alter eiserner Schild, ein einzelner Zweig treibt frisches Grün.'),
 ('kaisertor', 'Kaisertor im Untersberg: Felswand mit einem hohen, uralten Tor aus hellem Marmor, halb von Wurzeln und Moos überwachsen, davor zwei verwitterte steinerne Ritterfiguren, aus dem Spalt dringt kaltes Licht.'),
 ('jungwald', 'Schonung: eine kleine Gruppe frisch gepflanzter junger Fichten und Tannen in ordentlichen Abständen, jede mit einem Stützpfahl, dazwischen Gras und Bergblumen.'),
])
# ---- Zaubersymbole ----
K_ZAUBER = STIL + "\n\nZaubersymbole: ein klares, einfaches Sinnbild je Zauber, wie die beigefügten Symbole (gleiche Art, gleiche Größe im Bild, kräftige Farben, auch sehr klein noch erkennbar), transparenter Hintergrund, keine Schrift, kein Rahmen."
auftrag('z1_zauber', K_ZAUBER, [
 ('bergnebel', 'Bergnebel: dichte silbergraue Nebelschwaden, die einen dunklen Tannenwipfel halb verhüllen.'),
 ('wurzelgriff', 'Wurzelgriff: knorrige Wurzeln brechen aus der Erde und umschlingen einen Stiefel.'),
 ('arnika', 'Arnika (Heilzauber): leuchtend gelbe Arnikablüte mit grünem Blatt, umgeben von weichem goldgrünem Heillicht.'),
 ('rabenruf', 'Rabenruf: ein schwarzer Rabe mit ausgebreiteten Flügeln und weit geöffnetem Schnabel, von dem silberne Schallringe ausgehen.'),
 ('bergschlaf', 'Bergschlaf: ein geschlossenes Auge aus hellem Stein unter einer Bergsilhouette mit Mondsichel, darüber steigen kleine silberne Schlaf-Sterne auf.'),
])
auftrag('z2_zauber', K_ZAUBER, [
 ('foehn', 'Föhn: warmer Sturmwind als goldorange Windwirbel, die über einen Berggrat fegen und Blätter mitreißen.'),
 ('lawine', 'Lawine: eine gewaltige weiße Schneewand stürzt einen steilen Berghang hinab, vorn wirbelnde Schneebrocken.'),
 ('versteinern', 'Versteinern: eine ausgestreckte Hand, die von den Fingerspitzen her zu grauem Fels wird.'),
 ('alpengluehen', 'Alpenglühen: ein Felsgipfel, der in rotgoldenem Abendlicht aufglüht, mit Strahlenkranz.'),
 ('watschn', 'Watschn: eine große flache Hand im Schwung mit Bewegungslinien und einem hellen Stern am Aufprall.'),
])
print(sorted(os.listdir(A)))
