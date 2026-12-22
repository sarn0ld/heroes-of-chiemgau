# Zweite Runde (Wünsche des Spielers vom 19.12.2026, nachts): überarbeitete und neue Einheiten in der Farbfassung „hell mit Grün“,
# Watschn neu, neue Orte wiedererkennbar (mit Fotos und Websuche) in allen vier Fassungen, vorhandene Städte als Bergelfen-Fassung.
# Schreibt die Auftragsdateien nach auftraege/ und die Liste „Auftrag Vorlagen…“ nach vorlagen.txt (SUCHE = Codex darf im Netz suchen).
import os, re
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'auftraege'); RF = os.path.join(H, 'refs')
REPO = '/home/user/heroes-of-chiemgau'; E = REPO + '/entwuerfe/bergelfen/'; IMG = REPO + '/heroes-of-chiemgau/img/'
src = open(os.path.join(H, 'auftraege.py'), encoding='utf-8').read()
STIL = re.search(r'STIL = """(.*?)"""', src, re.S).group(1).split('\n\n')[0]
ELFORT = re.search(r'ELFORT = "(.*?)"\n', src).group(1)
ANF = "Erzeuge mit deinem Bildgenerierungs-Werkzeug die unten genannten Bilder für ein Fantasy-Strategiespiel. Jedes Bild einzeln erzeugen, als PNG, quadratisch (mindestens 1024×1024), mit transparentem Hintergrund. Ändere keine Dateien, schreibe keinen Code.\n\n"
ENDE = "\n\nNenne am Ende für jedes Bild den Pfad der PNG-Datei, je eine Zeile genau im Format NAME: PFAD (NAME wie oben).\n"
BANNER = "Wo ein Banner, eine Fahne oder ein Wappen der Bergelfen vorkommt, sieht es überall gleich aus: tannengrünes Tuch mit einem silbernen Edelweiß in der Mitte."
FREI = "Die Bergelfen sind keine uniformierte Armee: Jede Figur darf individuell gekleidet sein, die meisten tragen weder Banner noch Wappen."
FARBE = ("Farben der Bergelfen (verbindlich): Gewänder in Naturweiß und hellem Silbergrau, dazu deutlich sichtbares Tannen- und Moosgrün – etwa ein Drittel der Kleidung "
         "(Umhang, Weste, Kapuze oder Waffenrock) ist grün; Akzente und alle Magie in leuchtendem Bergsee-Türkis; Schmuck aus Silber und Bergkristall. Kein Blau-Weiß-Rautenmuster. "
         "Die Figur soll auf einer grünen Wiese hell hervorstechen und sich klar von blau-weißen Rittern, dunkelroten Untoten und braun-orangen Orks unterscheiden. " + FREI + " " + BANNER)
EINH = ("Einheiten der Bergelfen (schlanke, stolze Elfen mit spitzen Ohren im Berggewand; Sagentiere mit spürbarer Magie): Ganzkörper, Blick und Bewegung nach rechts, anatomisch korrekt, "
        "klare, unverwechselbare Silhouette, die Figur füllt etwa 85 % der Bildhöhe. Die beigefügten Bilder sind bisherige Entwürfe desselben Volkes: gleicher Malstil, gleiche Größe im Bild.")
VL = []   # (auftrag, [vorlagen], suche)
def ref(quelle, name):
    z = os.path.join(RF, name)
    if not os.path.exists(z): Image.open(quelle).convert('RGBA').save(z)
    return name
BANNERBILD = "\n\nGanz am Ende ist zusätzlich ein Bild des Banners der Bergelfen beigefügt (grünes Tuch mit silbernem Edelweiß). Genau so sehen ihre Banner und Wappen aus; es zählt nicht zu den oben genannten Vorlagen."
def auftrag(datei, kopf, bilder, vorlagen, suche=False, banner=None):
    if banner is None: banner = datei[:2] in ('ov', 'oe', 'gb')
    if banner: kopf = kopf + BANNERBILD; vorlagen = list(vorlagen) + ['banner.png']
    t = ANF + STIL + "\n\n" + kopf + "\n\nBilder:\n" + "\n".join(f"{i + 1}. {n} — {b}" for i, (n, b) in enumerate(bilder)) + ENDE
    open(os.path.join(A, datei + '.txt'), 'w', encoding='utf-8').write(t); VL.append((datei, vorlagen, suche))
def ent(n): return ref(E + 'einheiten/' + n + '.webp', 'entwurf-' + n + '.png')

# ---------- Einheiten: Überarbeitungen ----------
K = EINH + "\n\n" + FARBE
auftrag('eu1_silberdistel', K, [
 ('silberdistel_speer_a', 'Silberdistel-Wache mit Speer (Fußtruppe): dieselbe Figur wie im beigefügten Bild (Brustpanzer aus getriebenem Silber, Helm mit Federn, Schild in Form einer Silberdistel), aber statt des Schwertes ein gerader Speer mit Kristallspitze, stoßbereit nach rechts gesenkt.'),
 ('silberdistel_speer_b', 'Silberdistel-Wache mit Speer (andere Haltung): gleiche Ausrüstung, fester Stand, der gerade Speer aufrecht in der rechten Hand, der Distelschild vor dem Körper, kurzer tannengrüner Umhang über einer Schulter.'),
], [ent('silberdistel_hell')])
auftrag('eu2_raben', K, [
 ('rabenschwarm_c', 'Rabenschwarm vom Untersberg, gut erkennbar: fünf große Kolkraben in klarer Keilformation im Flug nach rechts; jeder Vogel einzeln deutlich zu sehen mit klarem Umriss (Kopf, Schnabel, ausgebreitete Schwingen), kein Nebel und keine Schleier, die die Vögel verdecken; schwarzes Gefieder mit türkis-silbernem Schimmer nur an den Flügelspitzen, Augen leuchten hell.'),
 ('rabenschwarm_d', 'Rabenschwarm vom Untersberg (andere Fassung): drei sehr große Raben dicht gestaffelt im Sturzflug nach rechts, Krallen voraus, weit geöffnete Schnäbel, klare schwarze Silhouetten, hell leuchtende Augen, wenige türkis-silberne Lichtfunken hinter den Schwingen.'),
], [ent('rabenschwarm_b')])
auftrag('eu3_reiter_wetter', K, [
 ('hirschreiter_c', 'Hirschreiter wie im ERSTEN beigefügten Bild (gleiche Figur, gleicher Rothirsch, gleiche Haltung) – aber die Lanze ist vollkommen gerade: ein gerader, langer, starrer Schaft ohne jede Biegung mit Kristallspitze; Kleidung mit deutlich mehr Grün.'),
 ('wetterruferin_c', 'Wetterruferin wie im ZWEITEN beigefügten Bild (gleiche Figur und Haltung: hoch erhobener Stab mit Bergkristall und Gewitterwolke, Blitz in der anderen Hand) – in den neuen Farben: weißes Gewand, tannengrüner Mantel, Blitze und Leuchten in Türkis-Weiß.'),
], [ent('hirschreiter_hell'), ent('wetterruferin_a')])
auftrag('eu4_schuetzin', K, [
 ('zirbenschuetzin_c', 'Zirbenschützin wie im beigefügten Bild (gleiche Figur, gleiche Haltung, gleicher Bogen) – der Kapuzenumhang jetzt tannengrün mit silberner Stickerei, das Gewand darunter bleibt naturweiß, türkise Akzente bleiben.'),
 ('kraeuterzauberin_c', 'Kräuterzauberin der Bergelfen (Heilerin), deutlich anders im Umriss als die Wetterruferin: kniet halb oder beugt sich vor und hält mit beiden Händen eine flache Schale aus Bergkristall, aus der türkis-weißes Heillicht und Blütenblätter aufsteigen; weites weißes Gewand, grüne Kräuterschürze, großer Kräuterkorb auf dem Rücken.'),
], [ent('zirbenschuetzin_hell')])
# ---------- Einheiten: neue Ideen ----------
auftrag('eu5_neu_flug', K, [
 ('schneeeule', 'Schnee-Uhu der Bergelfen (Flieger): riesige weiße Eule mit grauen Sprenkeln, lautloser Gleitflug nach rechts, weit gespreizte Schwingen, Fänge vorgestreckt, große Augen leuchten türkis, feine Schneekristalle im Luftzug.'),
 ('adlerreiterin', 'Adlerreiterin der Bergelfen (fliegende Schützin): Elfe mit gespanntem Bogen reitet auf einem mächtigen Steinadler im Flug nach rechts, weißes Gewand, grüner flatternder Umhang, Zaumzeug aus Silber.'),
], [ent('zirbenschuetzin_hell'), ref(IMG + 'einheiten/eagle.webp', 'einheiten-eagle.png')])
auftrag('eu6_neu_klingen', K, [
 ('kristallwaechterin', 'Kristallwächterin der Bergelfen (Nahkampf-Elite): hochgewachsene Elfe in heller Rüstung aus Silber und geschliffenem Bergkristall, lange Glefe mit einer Klinge aus Bergkristall, grüner Waffenrock, ruhige, drohende Haltung.'),
 ('klingentaenzerin', 'Klingentänzerin der Bergelfen (schneller Nahkampf): Elfe im Sprung mit zwei schlanken, leicht gebogenen Klingen, wirbelnde weiße und grüne Stoffbahnen, Haare im Schwung, türkise Lichtspur hinter den Klingen.'),
], [ent('silberdistel_hell')])
auftrag('eu7_neu_tiere', K, [
 ('gletscherwolf', 'Gletscherwolf (Sagentier): sehr großer weißer Wolf im Lauf nach rechts, Eiskristalle wachsen aus dem Rückenfell, Atem als türkis-weißer Frosthauch, helle leuchtende Augen; würdevoll und gefährlich.'),
 ('quelljungfer', 'Quelljungfer vom Bergsee (Sagengestalt, Fernkampf mit Magie): Wasserfee, deren Körper ab der Hüfte in eine aufsteigende Wassersäule übergeht, langes Haar wie fließendes Wasser, schleudert einen Speer aus türkisem Wasser nach rechts, Seerosen und Tropfen wirbeln um sie.'),
], [ref(E + 'einheiten/goldhorn.webp', 'entwurf-goldhorn.png'), ent('zirbenschuetzin_hell')])
# ---------- Einheiten: aufgerüstete Fassungen der Favoriten ----------
AUF = K + "\n\nAufgerüstete Fassungen: erkennbar dieselbe Figur wie im beigefügten Bild, aber prächtiger, größer und stärker (mehr Schmuck, mächtigere Waffe, mehr Leuchten)."
auftrag('eu8_auf1', AUF, [
 ('zirbenschuetzin_2', 'Meisterschützin (aufgerüstete Zirbenschützin, erstes Bild): größerer Bogen mit eingelassenen Bergkristallen, Mantel mit Federbesatz, zwei Pfeile zugleich auf der Sehne, die Pfeilspitzen leuchten türkis.'),
 ('mooshueter_2', 'Moosältester (aufgerüsteter Mooshüter, zweites Bild): größer und breiter, mächtiges ausladendes Geweih, in Rinde und Brust leuchten Bergkristalle türkis-weiß, Bart aus Flechten, kleine Blumen und Pilze auf den Schultern.'),
], [ent('zirbenschuetzin_hell'), ent('mooshueter')])
auftrag('eu9_auf2', AUF, [
 ('kronenhirsch_2', 'Sternenhirsch (aufgerüsteter Kronenhirsch, erstes Bild): noch größer, das Geweih ganz aus leuchtendem Kristall, zwischen den Stangen eine Krone aus mehreren Sternen, Fell mit silbernem Glanz, wo er auftritt wachsen Blumen.'),
 ('wetterruferin_2', 'Sturmruferin (aufgerüstete Wetterruferin, zweites Bild): schwebt über dem Boden, Stab mit großem Kristall, um den ein ganzer Gewitterring kreist, Krone aus Blitzen, Mantel wie eine Sturmwolke; Gewand weiß, Mantel tannengrün.'),
], [ent('kronenhirsch'), ent('wetterruferin_a')])
auftrag('eu10_auf3', AUF, [
 ('berggeist_2', 'Bergkönig (aufgerüsteter Berggeist, erstes Bild): noch gewaltiger, Schultern und Geweih mit Schnee und Eis bedeckt, breitere Kristalladern, die türkis-weiß glühen, eine Krone aus Felszacken, kleine Lawinen rieseln von den Armen.'),
 ('silberdistel_speer_2', 'Distelgarde (aufgerüstete Silberdistel-Wache, zweites Bild): prächtigere Silberrüstung mit Kristallbesatz, Flügelspeer mit langer Klinge, größerer Distelschild mit Bergkristall in der Mitte, langer tannengrüner Umhang, hoher Federbusch.'),
], [ref(E + 'einheiten/berggeist_a.webp', 'entwurf-berggeist_a.png'), ent('silberdistel_hell')])
# ---------- Banner (zuerst malen, dann überall als Vorlage mitgeben) ----------
auftrag('kb_banner', "Ein einzelner Gegenstand, gerade von vorn gesehen, transparenter Hintergrund, keine Schrift.", [
 ('banner_bergelfen', 'Das Banner der Bergelfen: hochformatiges Banner, das an einer Querstange aus hellem Holz hängt; tannengrünes Tuch mit schmaler silberner Borte, in der Mitte groß ein silbernes Edelweiß (klar und einfach, auch sehr klein erkennbar), unten läuft das Tuch in zwei Zipfeln aus; an den Enden der Stange kleine Bergkristalle.'),
], ['objekte-gipfelkreuz.png'], banner=False)
# ---------- Watschn ----------
auftrag('zw_watschn', "Zaubersymbol wie das beigefügte Symbol (gleiche Art, gleiche Größe, kräftige Farben, auch sehr klein erkennbar), transparenter Hintergrund, keine Schrift.", [
 ('watschn_b', 'Watschn: eine große offene Hand von der Seite gesehen, die kräftig von links nach rechts schlägt. Die Handfläche zeigt nach rechts. Der helle Knall-Stern sitzt RECHTS, direkt vor der Handfläche, dort wo sie auftrifft. Die Bewegungslinien liegen LINKS hinter dem Handrücken.'),
 ('watschn_c', 'Watschn (andere Fassung): dieselbe Hand wie im beigefügten Bild, aber der Knall-Stern sitzt auf der Seite der Handfläche in Schlagrichtung, die Bewegungslinien auf der gegenüberliegenden Seite hinter der Hand.'),
], [ref(E + 'zauber/watschn.webp', 'entwurf-watschn.png'), 'symbole-bolt.png'])
# ---------- Neue Orte: wiedererkennbar, Fassung Königreich (Stufe 1) ----------
ORT = ("Stadtbilder: eine Siedlung als rundliche Insel-Vignette von schräg oben, rundum weich auslaufend, transparenter Hintergrund, viele liebevolle Details, keine Menschen im Vordergrund, keine Schrift. "
       "Das LETZTE beigefügte Bild zeigt Malstil und Art des Ausschnitts (so sehen die Stadtbilder des Spiels aus). Die übrigen beigefügten Bilder sind Fotos des echten Ortes – nur als Vorlage. "
       "Suche zusätzlich im Netz nach Fotos des echten Ortes und seiner Wahrzeichen und nutze sie als Vorlage. Wer den Ort kennt, soll ihn sofort wiedererkennen.")
def foto(n): return ref(os.path.join(H, 'fotos', n + '.png'), 'foto-' + n + '.png')
STILORT = ref(IMG + 'orte/ruhpolding.webp', 'orte-ruhpolding.png')
NEU = {
 'berchtesgaden': ('Berchtesgaden', 'der Doppelgipfel des Watzmann im Hintergrund; die Stiftskirche mit zwei schlanken spitzen Türmen neben dem rosafarbenen Königlichen Schloss; der Marktplatz mit bemalten Bürgerhäusern und Arkaden; Lage auf einer Anhöhe im Talkessel.', ['berchtesgaden']),
 'hallein': ('Hallein', 'die Altstadt beiderseits der Salzach mit der Pernerinsel und den langen Gebäuden der alten Saline; die Stadtpfarrkirche mit hohem Turm; dicht gedrängte hohe Bürgerhäuser; dahinter die zwei auffälligen Felszähne der Barmsteine.', ['hallein']),
 'bischofswiesen': ('Bischofswiesen', 'die weiße Kirche mit schlankem, spitzem dunklem Turm; verstreute breite Bauernhöfe in einem weiten, offenen Wiesental; dahinter die Felswand des Untersbergs und in der Ferne der Watzmann.', ['bischofswiesen2']),
 'marktschellenberg': ('Marktschellenberg', 'die weiße Pfarrkirche mit hohem spitzem dunklem Turm direkt am Fluss (Berchtesgadener Ache); bunte Markthäuser in einer Reihe; eine Brücke; sehr enge Tallage zwischen steilen Waldhängen.', ['marktschellenberg2', 'marktschellenberg']),
 'schoene_au': ('Schönau am Königssee (im Spiel „Schöne Au“)', 'die Seelände am Nordufer des Königssees mit den hölzernen Bootshütten; der fjordartige, tiefgrüne See zwischen sehr steilen Felswänden; in der Ferne am Ufer die Wallfahrtskirche St. Bartholomä mit roten Zwiebelkuppeln vor der Watzmann-Ostwand.', ['schoenau', 'bartholomae']),
 'zauberwald': ('Ramsau mit Hintersee und Zauberwald (im Spiel „Zauberwald“)', 'die kleine Pfarrkirche St. Sebastian mit der Holzbrücke über den Bach davor und den Felsbergen der Reiteralpe dahinter (das berühmte Postkartenmotiv); daneben der Hintersee mit bewaldeten Felsblöcken im Wasser und der moosige Zauberwald.', ['ramsau', 'hintersee']),
}
for k, (name, merk, fotos) in NEU.items():
    auftrag('on_' + k, ORT + "\n\nFassung des Königreichs: gepflegter bayerisch-alpenländischer Ort mit Schindel- und Ziegeldächern, Blumenbalkonen, freundlich und hell.", [
     (k + '_koenig', f'{name}. Unbedingt erkennbar: {merk}')], [foto(f) for f in fotos] + [STILORT], True)
# ---------- Neue Orte: die drei anderen Fassungen (Stufe 2, Vorlage ist das Ergebnis von Stufe 1) ----------
GRAB = "Fassung des Grabesbunds (Untote): derselbe Ort, düster und verfallen – eingesunkene Dächer, fahles violettes und giftgrünes Geisterlicht in den Fenstern, kahle schwarze Bäume, Grabsteine und Gruften, Nebel, Raben."
ORK = "Fassung der Horde (Orks und Goblins): derselbe Ort, von der Horde besetzt und überbaut – grobe Palisaden und Wachtürme aus Baumstämmen, Zelte aus Fellen und Leder, Knochen- und Schädelschmuck, Lagerfeuer, zerfetzte rote Banner."
ELF = "Fassung der Bergelfen: derselbe Ort als Elfensiedlung – " + ELFORT + " Helle, freundliche Farben: helles Holz, Moosgrün, Silber, türkises Leuchten. " + BANNER + " Mindestens ein solches Banner ist gut sichtbar."
ref(IMG + 'orte/ruhpolding-grab.webp', 'orte-ruhpolding-grab.png'); ref(IMG + 'orte/ruhpolding-ork.webp', 'orte-ruhpolding-ork.png'); ref(E + 'orte/berchtesgaden_a.webp', 'stil-elfenort.png')
VAR = ("Stadtbilder als rundliche Insel-Vignette von schräg oben, transparenter Hintergrund, keine Schrift. Das ERSTE beigefügte Bild zeigt den Ort in der Fassung des Königreichs. "
       "Male denselben Ort in drei weiteren Fassungen: gleiche Lage, gleicher Blickwinkel, gleiche Berge, gleiches Wasser, die Wahrzeichen an derselben Stelle und weiterhin erkennbar. "
       "Das zweite Bild ist ein Beispiel für eine Stadt des Grabesbunds, das dritte für eine Stadt der Horde, das vierte für eine Stadt der Bergelfen (nur für Stil und Stimmung).")
for k, (name, merk, fotos) in NEU.items():
    auftrag('ov_' + k, VAR, [(k + '_grab', f'{name}: {GRAB}'), (k + '_ork', f'{name}: {ORK}'), (k + '_elf', f'{name}: {ELF}')],
            ['gen-' + k + '_koenig.png', 'orte-ruhpolding-grab.png', 'orte-ruhpolding-ork.png', 'stil-elfenort.png'])
# ---------- Vorhandene Städte: Fassung der Bergelfen ----------
ALT = ['wasserburg-am-inn', 'kloster-gars', 'trostberg', 'burghausen', 'prien-am-chiemsee', 'rosenheim', 'traunstein', 'ruhpolding', 'kufstein', 'walchsee', 'bad-reichenhall', 'salzburg',
       'aschau-im-chiemgau', 'marquartstein', 'reit-im-winkl', 'cafe-central', 'queens', 'roter-turm', 'stechl-keller', 'universum', 'achatz', 'kinowerkstatt', 'huberwirt-am-kellerberg']
EALT = ("Stadtbilder als rundliche Insel-Vignette von schräg oben, transparenter Hintergrund, keine Schrift. Die ersten beigefügten Bilder zeigen Orte aus dem Spiel (in der Reihenfolge der Liste unten), "
        "das Bild danach ist ein Beispiel für eine Siedlung der Bergelfen. Male jeden Ort noch einmal als Fassung der Bergelfen: gleiche Lage, gleicher Blickwinkel, gleiche Berge und Gewässer, "
        "das Wahrzeichen des Ortes (Burg, Kirche, Turm, Brücke, besonderes Haus) bleibt an derselben Stelle und erkennbar, ist aber von den Bergelfen umgebaut. " + ELF)
for i in range(0, len(ALT), 3):
    teil = ALT[i:i + 3]
    auftrag(f'oe{i // 3 + 1}_elf', EALT, [(s.replace('-', '_') + '_elf', f'der Ort aus dem {["ersten", "zweiten", "dritten"][j]} beigefügten Bild als Fassung der Bergelfen.') for j, s in enumerate(teil)],
            [ref(IMG + f'orte/{s}.webp', f'orte-{s}.png') for s in teil] + ['stil-elfenort.png'])
# ---------- Gebäude der Bergelfen: heller, mit dem einheitlichen Banner ----------
GEB = ['geb_rathaus', 'geb_kapitol', 'geb_zitadelle', 'geb_taverne', 'geb_marktplatz', 'ort_bergelfen', 'geb_magiergilde1', 'geb_magiergilde2', 'geb_magiergilde3']
KG = ("Gebäude für den Stadtbildschirm: ein einzelnes Gebäude auf kleinem Sockel, von schräg oben, transparenter Hintergrund, keine Schrift. Die beigefügten Bilder sind bisherige Entwürfe "
      "(in der Reihenfolge der Liste unten). Male jedes noch einmal: gleiche Form, gleicher Blickwinkel, gleiche Größe im Bild – aber in helleren Farben (helles, fast weißes Holz, Silber, Moosgrün, "
      "türkises Leuchten der Kristalle) und mit einem gut sichtbaren Banner. " + BANNER)
for i in range(0, len(GEB), 3):
    teil = GEB[i:i + 3]
    auftrag(f'gb{i // 3 + 1}_hell', KG, [(n + '_b', f'das Gebäude aus dem {["ersten", "zweiten", "dritten"][j]} beigefügten Bild, heller und mit Banner.') for j, n in enumerate(teil)],
            [ref(E + f'gebaeude/{n}.webp', f'entwurf-{n}.png') for n in teil])
open(os.path.join(H, 'vorlagen.txt'), 'w').write("\n".join(f"{d} {'SUCHE' if s else '-'} {' '.join(v)}" for d, v, s in VL) + "\n")
print(len(VL), 'Aufträge:', ' '.join(d for d, v, s in VL)); print('Bilder:', sum(open(os.path.join(A, d + '.txt'), encoding='utf-8').read().count(' — ') for d, v, s in VL))
