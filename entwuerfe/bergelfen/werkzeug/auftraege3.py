# Dritte Runde (Rückmeldung des Spielers vom 19.12.2026 morgens): Heldinnen nachbessern, Eulenreiterin, Königreich-Fassungen mit blau-weißem Zeichen,
# Gebäude der Bergelfen natürlicher mit weißem Kristall, die acht fehlenden Bergelfen-Fassungen alter Städte (übernommene Stadt statt Elfenbau).
import glob, os, re, shutil
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'auftraege'); RF = os.path.join(H, 'refs')
E = '/home/user/heroes-of-chiemgau/entwuerfe/bergelfen/'; IMG = '/home/user/heroes-of-chiemgau/heroes-of-chiemgau/img/'
src = open(os.path.join(H, 'auftraege.py'), encoding='utf-8').read(); STIL = re.search(r'STIL = """(.*?)"""', src, re.S).group(1).split('\n\n')[0]
s2 = open(os.path.join(H, 'auftraege2.py'), encoding='utf-8').read(); FARBE = eval(re.search(r'FARBE = (\(.*?\))\nEINH', s2, re.S).group(1), {'BANNER': '', 'FREI': 'Die Bergelfen sind keine uniformierte Armee: Jede Figur darf individuell gekleidet sein.'})
ANF = "Erzeuge mit deinem Bildgenerierungs-Werkzeug die unten genannten Bilder für ein Fantasy-Strategiespiel. Jedes Bild einzeln erzeugen, als PNG, quadratisch (mindestens 1024×1024), mit transparentem Hintergrund. Ändere keine Dateien, schreibe keinen Code.\n\n"
ENDE = "\n\nNenne am Ende für jedes Bild den Pfad der PNG-Datei, je eine Zeile genau im Format NAME: PFAD (NAME wie oben).\n"
orig = {}
for log in sorted(glob.glob(os.path.join(H, 'logs', '*.log'))):
    for n, p in re.findall(r'^[\s\-*`]*([a-z0-9_]+)`?\s*:\s*`?(/[^\s`]*generated_images[^\s`]*\.png)', open(log, encoding='utf-8', errors='replace').read(), re.M):
        if os.path.exists(p): orig[n] = p
def ref(name, ordner):
    z = os.path.join(RF, 'r3-' + name + '.png')
    if not os.path.exists(z):
        if name in orig: shutil.copy(orig[name], z)
        else: Image.open(E + ordner + '/' + name + '.webp').convert('RGBA').save(z)
    return 'r3-' + name + '.png'
VL = []
def auftrag(datei, kopf, bilder, vorlagen):
    open(os.path.join(A, datei + '.txt'), 'w', encoding='utf-8').write(ANF + STIL + "\n\n" + kopf + "\n\nBilder:\n" + "\n".join(f"{i + 1}. {n} — {b}" for i, (n, b) in enumerate(bilder)) + ENDE)
    VL.append(datei + ' - ' + ' '.join(vorlagen))
P = "Es geht um das Porträt einer Heldin: eine erwachsene Frau der Bergelfen mit spitzen Ohren, Brustbild bis etwa zur Taille, Blick leicht nach rechts, anatomisch korrekt, geschmackvoll. Das beigefügte Bild ist der bisherige Entwurf: gleicher Malstil, gleiche Größe im Bild, gleiche Haltung, soweit unten nichts anderes steht."
auftrag('hk5_lina', P, [('lina_d', 'Lina, Magierin und Lehrmeisterin, wie im beigefügten Bild (schlichte rote Filzrobe ohne Schmuck, Buch im Arm, volle Figur). Änderungen: die blonden Haare kürzer – glatt, knapp über der Schulter abgeschnitten, mit geradem Pony über der Stirn; der Blick lieber und wärmer, freundliches Lächeln; das Gesicht bleibt rund und voll, das Kinn aber weich und rund statt spitz; die Haut deutlich blasser, mit vielen Sommersprossen auf Nase und Wangen.')], [ref('lina_c', 'helden')])
auftrag('hk6_zuzanne', P, [('zuzanne_d', 'Zuzanne, Kriegerin, genau wie im beigefügten Bild. Änderungen: die Haare glatter – glatter Pferdeschwanz und glatter Pony statt Locken – und einheitlich aschblond mit deutlich weniger weißen Strähnen und Glanzlichtern. Alles andere bleibt (Hornbrille, freches Grinsen, Rüstung, Speer, Schild).')], [ref('zuzanne_c', 'helden')])
auftrag('hk7_fenja', P.replace('Das beigefügte Bild ist der bisherige Entwurf', 'Die zwei beigefügten Bilder sind bisherige Entwürfe derselben Heldin'), [('fenja_c', 'Fenja, Wildhüterin. Haltung, Bildausschnitt und Gesichtsausdruck aus dem ERSTEN Bild (beide Arme vor dem Körper, breites freundliches Grinsen). Kleidung aus dem ZWEITEN Bild (Lederoberteil mit Fellbesatz, Lodenumhang über einer Schulter). Kein Stab. Die Katzen getauscht: Auf der Schulter sitzt die schwarz-weiße Katze, etwas schlanker. Im Arm liegt die orange-weiße Katze, etwas dicker und rundlicher. Die Tätowierungen bleiben wie gehabt.')], [ref('fenja_a', 'helden'), ref('fenja_b', 'helden')])
auftrag('hk8_tobis_mutter', P, [('tobis_mutter_c', 'Tobis Mutter, die Uralte der Bergelfen, wie im beigefügten Bild (hochgestecktes silbernes Haar, weißes Gewand mit Moosbesatz, Rabe, schwebendes Bild eines Berges über der Hand). Änderungen: Sie soll viel älter aussehen – eine sehr alte, aber immer noch schöne und anziehende Frau mit stolzer Haltung: deutliche Falten um Augen, Mund und Stirn, Lachfalten, ganz weißes Haar, wissender, überlegener Blick. Der Ausschnitt des Gewands etwas tiefer, geschmackvoll.')], [ref('tobis_mutter_b', 'helden')])
K = "Einheiten der Bergelfen: Ganzkörper, Blick und Bewegung nach rechts, anatomisch korrekt, klare Silhouette, das Motiv füllt etwa 85 % des Bildes. Die beigefügten Bilder sind bisherige Entwürfe desselben Volkes: gleicher Malstil, gleiche Größe im Bild.\n\n" + FARBE
auftrag('eu11_eulenreiterin', K, [
 ('eulenreiterin_a', 'Eulenreiterin der Bergelfen (fliegende Zauberin): eine Elfe reitet auf einem riesigen weißen Schnee-Uhu wie im zweiten beigefügten Bild, im lautlosen Gleitflug nach rechts. Kein Bogen: Sie hält sich mit einer Hand am Geschirr fest und schleudert mit der anderen einen Speer aus hellem Licht. Weißes Gewand, grüner flatternder Umhang.'),
 ('eulenreiterin_b', 'Eulenreiterin der Bergelfen (fliegende Lanzenreiterin): eine Elfe reitet auf einem riesigen weißen Schnee-Uhu im Sturzflug nach rechts, eine lange, vollkommen gerade Lanze mit Kristallspitze unter den Arm geklemmt, die Fänge der Eule vorgestreckt. Kein Bogen. Leichte Rüstung aus Silber, grüner Umhang.'),
], [ref('adlerreiterin', 'einheiten'), ref('schneeeule', 'einheiten')])
KR = ("Stadtbilder als rundliche Insel-Vignette von schräg oben, transparenter Hintergrund, keine Schrift. Die ersten beiden beigefügten Bilder zeigen zwei Orte in der Fassung des Königreichs, das dritte ist ein Beispiel "
      "für eine andere Stadt des Königreichs aus dem Spiel. Male jedes der beiden Stadtbilder noch einmal, sonst unverändert (gleiche Häuser, gleiche Lage, gleiche Wahrzeichen) – einzige Änderung: ein kleines, gut sichtbares "
      "blau-weißes Erkennungszeichen des Königreichs, wie es die anderen Städte des Spiels haben: eine weiß-blaue Rautenfahne auf dem Kirchturm oder Rathaus und ein Maibaum oder Wimpel in Weiß-Blau. Sparsam – nicht alles voller Flaggen.")
ORTE = ['berchtesgaden', 'hallein', 'bischofswiesen', 'marktschellenberg', 'schoene_au', 'zauberwald']
if not os.path.exists(os.path.join(RF, 'orte-bad-reichenhall.png')): Image.open(IMG + 'orte/bad-reichenhall.webp').convert('RGBA').save(os.path.join(RF, 'orte-bad-reichenhall.png'))
for i in range(0, 6, 2):
    auftrag(f'ok{i // 2 + 1}_koenig', KR, [(o + '_koenig_b', f'der Ort aus dem {["ersten", "zweiten"][j]} beigefügten Bild mit dem blau-weißen Zeichen.') for j, o in enumerate(ORTE[i:i + 2])],
            [ref(o + '_koenig', 'orte') for o in ORTE[i:i + 2]] + ['orte-bad-reichenhall.png'])
NATUR = ("Baustil der Bergelfen (verbindlich): natürlich gewachsen statt gebaut – Gebäude aus lebenden Bäumen, mächtigen Wurzeln, Fels und Moos; Dächer aus Rinde, Holzschindeln, Grassoden und Moos mit schlichten, geraden Firsten. "
         "Keine geschwungenen oder pagodenartigen Dächer, keine Zierspitzen, keine Schnitzgiebel. Fenster wie Astlöcher mit warmem Licht. Große weiße Bergkristalle, die silbrig-weiß leuchten (kein Türkis). "
         "An jedem Gebäude gut sichtbar das Banner der Bergelfen wie im letzten beigefügten Bild: grünes Tuch mit silbernem Edelweiß.")
KG = "Gebäude für den Stadtbildschirm: ein einzelnes Gebäude auf kleinem Sockel aus Gras, Fels und Wurzeln, von schräg oben wie im ersten beigefügten Bild (gleiche Größe und Blickrichtung), transparenter Hintergrund, keine Menschen, keine Schrift.\n\n" + NATUR
G = [('geb_rathaus_c', 'Rathaus der Bergelfen: eine breite Versammlungshalle zwischen zwei alten Bäumen, das Dach aus Rinde und Moos, eine breite Treppe aus Wurzeln.'),
     ('geb_kapitol_c', 'Kapitol der Bergelfen (prächtigere Stufe des Rathauses): eine große Halle um einen uralten Baum herum, dessen Krone durch das Dach wächst, über dem Eingang ein großer weißer Bergkristall.'),
     ('geb_zitadelle_c', 'Zitadelle der Bergelfen: Wehranlage aus Felsblöcken und dicht verflochtenen lebenden Bäumen und Dornenhecken statt Mauern, Ausgucke in den Baumkronen, ein Tor aus Wurzeln.'),
     ('geb_taverne_c', 'Taverne der Bergelfen: gemütliche Hütte aus dunklem Holz unter einer großen Zirbe, Grassodendach, Tische aus Baumscheiben davor, Kräuterbündel am Vordach.'),
     ('geb_marktplatz_c', 'Marktplatz der Bergelfen: Stände aus Ästen und Leinen mit Moosdächern, Körbe mit Kräutern, Pilzen, Käse, Honig und weißen Bergkristallen, ein Brunnen aus einem hohlen Stamm.'),
     ('ort_bergelfen_c', 'Allgemeines Stadtbild der Bergelfen: kleine Siedlung am Berghang mit einer Halle unter Bäumen, einigen Hütten mit Moosdächern, Stegen und einem Wasserfall, als rundliche Insel-Vignette.'),
     ('geb_magiergilde1_c', 'Magiergilde der Bergelfen, Stufe I: ein Steinkreis aus hüfthohen Felsen unter einem alten Baum, in der Mitte ein einzelner weißer, leuchtender Bergkristall, Kräutergarten ringsum.'),
     ('geb_magiergilde2_c', 'Magiergilde der Bergelfen, Stufe II: der Steinkreis ist größer, daneben ein hohler Baumturm mit Wendeltreppe, drei schwebende weiße Bergkristalle, silberne Lichtbahnen zwischen den Steinen.'),
     ('geb_magiergilde3_c', 'Magiergilde der Bergelfen, Stufe III (die höchste): aus dem Steinkreis wächst ein hoher Felszahn mit einem uralten Baum darauf, um die Spitze kreisen Wolken, Raben und ein Ring großer weißer Bergkristalle, Schnee auf der Spitze.')]
for i in range(0, 9, 3): auftrag(f'gc{i // 3 + 1}_natur', KG, G[i:i + 3], ['gebaeude-hall2.png', 'banner.png'])
UEB = ("Stadtbilder als rundliche Insel-Vignette von schräg oben, transparenter Hintergrund, keine Schrift. Die ersten beigefügten Bilder zeigen Orte aus dem Spiel (in der Reihenfolge der Liste unten), das letzte ist das Banner der Bergelfen. "
       "Male jeden Ort noch einmal als Fassung der Bergelfen. Es ist **derselbe Ort, den die Bergelfen übernommen haben**: gleiche Häuser, gleiche Dächer, gleiche Lage, gleicher Blickwinkel, das Wahrzeichen unverändert an derselben Stelle. "
       "Anders ist nur: deutlich mehr Bäume, Grün, Efeu und Blumen zwischen und an den Häusern, einige Laternen mit weißen Bergkristallen, und gut sichtbar das grüne Banner mit dem silbernen Edelweiß anstelle anderer Fahnen. Sonst kaum verändert.")
ALT = ['cafe-central', 'queens', 'roter-turm', 'stechl-keller', 'universum', 'achatz', 'kinowerkstatt', 'huberwirt-am-kellerberg']
for i, teil in ((6, ALT[0:3]), (7, ALT[3:6]), (8, ALT[6:8])):
    auftrag(f'oe{i}_elf', UEB, [(s.replace('-', '_') + '_elf', f'der Ort aus dem {["ersten", "zweiten", "dritten"][j]} beigefügten Bild, von den Bergelfen übernommen.') for j, s in enumerate(teil)], [f'orte-{s}.png' for s in teil] + ['banner.png'])
open(os.path.join(H, 'vorlagen3.txt'), 'w').write("\n".join(VL) + "\n"); print(len(VL), 'Aufträge'); print("\n".join(v[:110] for v in VL))
