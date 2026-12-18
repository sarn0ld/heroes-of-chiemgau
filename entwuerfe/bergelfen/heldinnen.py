# Aufträge für die fünf Heldinnen der Bergelfen (Wunsch des Spielers, 18.12.2026): je zwei Fassungen als Brustbild.
import os, re
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, 'auftraege')
src = open(os.path.join(H, 'auftraege.py'), encoding='utf-8').read()
STIL = re.search(r'STIL = """(.*?)"""', src, re.S).group(1); VOLK = re.search(r'VOLK = """(.*?)"""', src, re.S).group(1)
KOPF = STIL + "\n\n" + VOLK + """

Heldenporträts: Brustbild bis etwa zur Taille, Blick leicht zur Seite (nach rechts), ausdrucksstarkes Gesicht, anatomisch korrekt, transparenter Hintergrund, wie die beigefügten Porträts (gleiche Größe im Bild).
Alle Heldinnen sind erwachsene Frauen der Bergelfen mit spitzen Ohren: schön, selbstbewusst und anziehend, mit starker Ausstrahlung, figurbetonte Gewänder – geschmackvoll, nicht anzüglich. Jede soll auf den ersten Blick unverwechselbar sein (Haare, Farben, Haltung). Die unten genannten Farben der Gewänder gehen der allgemeinen Farbvorgabe des Volkes vor."""
ENDE = "Nenne am Ende für jedes Bild den Pfad der PNG-Datei, je eine Zeile genau im Format NAME: PFAD (NAME wie oben)."
HELDIN = {
 'hl1_leo': [('leo_a', 'Leo, Zauberin: kleine, zierliche junge Frau, blonde Schönheit mit bezauberndem, warmem Lächeln und blauen Augen, süß und fröhlich; blaue Gewänder in Enzianblau, reich mit Enzianblüten bestickt, silberne Spange; über ihrer Hand schwebt eine kleine blaue Enzianblüte aus Licht.'),
             ('leo_b', 'Leo, Zauberin (andere Fassung): kleine, zierliche junge Frau mit langem offenem blondem Haar, bezauberndes Lächeln, strahlend blaue Augen, den Kopf leicht geneigt; schulterfreies Gewand in tiefem Enzianblau mit gestickten Enzianblüten am Saum und Kragen, ein Kranz aus blauen Enzianblüten im Haar, zarte blaue Lichtfunken um die Finger.')],
 'hl2_zuzanne': [('zuzanne_a', 'Zuzanne, Kriegerin: große, athletische Frau wie eine Amazone, aschblondes Haar mit Pony über einem lustigen Gesicht, freches breites Grinsen, große Hornbrille auf der Stupsnase; Kampfmontur aus Leder, Silber und Rinde, Schulterpanzer, Speer in der Hand, ein Schild auf dem Rücken.'),
                 ('zuzanne_b', 'Zuzanne, Kriegerin (andere Fassung): hochgewachsene, kräftige Amazone, aschblonder Pony und Pferdeschwanz, große runde Hornbrille auf der Stupsnase, verschmitztes freches Grinsen, eine Augenbraue hochgezogen; ärmelloser Brustpanzer aus Silber und Leder über moosgrünem Loden, muskulöse Arme mit Armschienen, lässig ein großes Schwert über der Schulter.')],
 'hl3_lina': [('lina_a', 'Lina, Magierin und Lehrmeisterin: rundliches Gesicht, volle wilde blonde Haarmähne, üppige weibliche Figur, wilder, lachender, herausfordernder Blick; edles Gewand aus rotem Filz und Loden mit Stickerei und Pelzbesatz, tiefer Ausschnitt mit Bergkristall-Kette, in der Hand ein altes Zauberbuch, um sie wirbeln rotgoldene Funken.'),
              ('lina_b', 'Lina, Magierin und Lehrmeisterin (andere Fassung): rundes Gesicht mit roten Wangen, sehr volle blonde Locken, kurvige Figur, wild und stolz, ein Arm in die Hüfte gestemmt; langes Gewand aus edlem dunkelrotem Filz mit hohem Kragen und silbernen Schließen, Umhang mit Federbesatz, sie hebt einen Finger wie eine strenge Lehrerin, daran tanzt eine Flamme aus Licht.')],
 'hl4_loni': [('loni_a', 'Loni, Bogenschützin: dunkles Haar zu einem strengen Zopf gebunden, der schon vorn an der Stirn mit eingeflochtenen Verzierungen aus Silber und schwarzen Perlen beginnt, harter, scharfer Blick aus braunen Augen, markantes schönes Gesicht; grüne Robe, schwarze Accessoires (schwarze Lederarmschienen, schwarzer Halsreif, schwarzer Köcher), Bogen über der Schulter.'),
              ('loni_b', 'Loni, Bogenschützin (andere Fassung): dunkelbraunes Haar, streng zurückgeflochten, der Zopf beginnt vorn als verzierter Flechtkranz, braune Augen, harter prüfender Blick über den gespannten Bogen hinweg; enge grüne Robe mit schwarzem Lederkorsett, schwarze Handschuhe, schwarze Federn am Pfeil, kühl und gefährlich.')],
 'hl5_laura': [('laura_a', 'Laura, Heilerin und Magierin: weißblondes langes Haar, strahlend blaue Augen, alles an ihr strahlt weiß und hell; weißes fließendes Gewand, goldener Schmuck (goldener Stirnreif, goldene Ohrringe, goldene Kette), sanftes, gütiges Lächeln, aus ihren Händen strömt warmes weißes Heillicht.'),
               ('laura_b', 'Laura, Heilerin und Magierin (andere Fassung): weißblondes Haar hochgesteckt mit einzelnen losen Strähnen, leuchtend blaue Augen, ruhiger, klarer Blick; weißes Gewand mit goldener Borte und goldenem Gürtel, goldene Armreife, ein weißer Lichtschein wie ein Heiligenschein hinter ihr, in der Hand ein Zweig mit weißen Blüten, von dem Licht tropft.')],
}
for d, bilder in HELDIN.items():
    t = "Erzeuge mit deinem Bildgenerierungs-Werkzeug die unten genannten Bilder für ein Fantasy-Strategiespiel. Jedes Bild einzeln erzeugen, als PNG, quadratisch (mindestens 1024×1024), mit transparentem Hintergrund. Ändere keine Dateien, schreibe keinen Code.\n\n"
    t += KOPF + "\n\nBilder:\n" + "\n".join(f"{i + 1}. {n} — {b}" for i, (n, b) in enumerate(bilder)) + "\n\n" + ENDE + "\n"
    open(os.path.join(A, d + '.txt'), 'w', encoding='utf-8').write(t)
print(sorted(HELDIN))
