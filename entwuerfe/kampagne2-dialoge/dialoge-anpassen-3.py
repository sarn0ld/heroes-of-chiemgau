# Anpassung 3 (20.12.2026): Vorschläge zu allen Anmerkungen nach der ersten vollständigen Durchsicht des Spielers. Neue Fassungen hinten angehängt.
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json')
K = json.load(open(P, encoding='utf-8')); B = {b['id']: b for k in K for b in k['beats']}
def neu(id, *v):
    for t in v:
        if t not in B[id]['v']: B[id]['v'].append(t)
# III: kein Kartenspiel
neu('c2',
 "Zuzanne: Fenja, wann hast du eigentlich zuletzt was gewonnen?\nFenja: Gestern. Gegen dich. Zapfenweitwurf.\nZuzanne: Das zählt nicht, der Lue hat meinen Zapfen gefressen.\nFenja: Der Kater frisst halt gern.\nZuzanne: Dann jetzt was Richtiges: vierzehn Sägewerke der Gräfin. Wer mehr holt!\nLoni: Ich zähl mit.",
 "Zuzanne: Fenja, wann hast du eigentlich zuletzt was gewonnen?\nFenja: Letzten Sommer. Wer zuerst am Gipfelkreuz ist.\nZuzanne: Da bin ich gestolpert! Über deinen Kater!\nFenja: Der Kamek lag da schon vorher.\nZuzanne: Dann jetzt was Richtiges: vierzehn Sägewerke der Gräfin. Wer mehr holt!\nLoni: Ich zähl mit.")
# IV: warum weniger Raben – sie bleiben bei Laura, um den Berg fliegt keiner mehr
neu('d1',
 "Neun Raben gibt es noch. Aber sie bleiben drüben am Königssee, bei der Heilerin. Um den Berg fliegt keiner mehr.\n\nUnd am Marmortisch wächst der Bart. Ganz langsam.",
 "Neun. Aber nicht hier. Seit der Wald fort ist, kommen sie nicht mehr an den Berg.\n\nIch habe mich heute nicht getraut, ihm zu sagen, dass sie noch fliegen. Er hat sich am Bart gekratzt.")
# IV: Sisi und der Kaiser (sie hält ihn für Karl V., einen Habsburger – er ist aber Karl der Große)
neu('d5',
 "Erzähler: Drei Tropfen. Der Bart zuckt. Er wächst über die Tischkante, einmal herum, und schließt die dritte Runde.\nSisi: Erhebt Euch, Kaiser Karl! Das Haus Habsburg ruft Euch!\nDer Kaiser: … Habs-was?\nSisi: Habsburg. Euer Haus. Ihr seid der Fünfte Eures Namens.\nDer Kaiser: Ich bin der Erste. Und der Einzige. Wer hat Euch in meinen Berg gelassen?\nDer Knappe: Ich nicht. Das möchte ich festgehalten haben.")
# V
neu('e3',
 "Sisi: Wir sind beide Kaiser. Wir könnten teilen.\nDer Kaiser: Ich habe einmal mit meinem Bruder geteilt. Es hat mir nicht gefallen. Ihm auch nicht.")
neu('e4',
 "Fünf Städte. Dann stellte er sich auf das Walserfeld, hängte den Schild an den dürren Birnbaum und wartete auf die letzte Schlacht.\n\nSo steht es in der Sage. Ich hatte gehofft, die Sage irrt sich.")
# VI
neu('f5',
 "Laura: Der Blechritter schickt dich. Geht es ihm gut?\nDavid: Er redet noch von dir.\nLaura: … Die Raben sind bei mir. Ich bring dir bei, wie man sie ruft. Wenn du rufst, kommen alle.\nLaura: Den Schlaf aber hütet die Älteste von uns. Tobis Mutter. Hoch über dem See, wo im Sommer noch Schnee liegt. Und sag nicht „uralt“ zu ihr.",
 "Laura: Grüß den Blechritter von mir.\nDavid: Mach ich. Er wird rot werden.\nLaura: Das wird er. Hör zu: Der Rabenruf ist kein Befehl, er ist eine Bitte. Bitten musst du lernen.\nLaura: Und wenn du's kannst, geh hinauf zu Tobis Mutter. Sie hütet den Bergschlaf. Sei höflich. Und sag bloß nicht „uralt“.")
neu('f6',
 "David: Entschuldigung, sind Sie die Uralte?\nTobis Mutter: Sehe ich uralt aus?\nDavid: Nein! Gar nicht! Im Gegenteil, also –\nJulebär: David. Hör auf zu reden.\nTobis Mutter: Lass ihn. Seit dreihundert Jahren hat mir keiner mehr ein Kompliment verstottert. Für ihn mache ich eine Ausnahme: Er bekommt den Bergschlaf ohne Prüfung.")
neu('f7',
 "Lina: Der Wurzelgriff ist kein Angriff. Du bittest den Wald festzuhalten. Ganz ruhig.\nDavid: Und wenn's schnell gehen muss?\nLina: Dann geht es nicht.\nDavid: Dann erfind ich was für schnell. Schau: So. (es klatscht)\nLina: Das ist kein Zauber. Das ist eine Ohrfeige.\nDavid: Wirkt aber.")
# VII
neu('g2',
 "Leo: Sechs gegen einen Kaiser.\nJuli: Letztes Jahr waren's fünf gegen einen Abt. Wir werden mehr.\nZuzanne: Und er wird älter. Das gleicht sich aus.\nFenja: Der Lue und der Kamek sind auch dabei. Also acht.\nDavid: Wurzeln, Raben, Schlaf. Wurzeln, Raben, Schlaf.\nJulebär: Er kann's. Lasst ihn in Ruhe murmeln.",
 "Juli: Ich hab mit dem Ganzen angefangen. Dann hör ich auch damit auf.\nLeo: Du hörst nicht auf. Du hilfst. Das ist was anderes.\nZuzanne: Wer zuerst am Birnbaum ist!\nFenja: Nicht schon wieder.\nDavid: Ich bleib hinten, bis ihr mich ruft. Ich bin gern hinten.\nJulebär: Keiner haut ihn tot. Das geht nicht. Wir legen ihn schlafen.",
 "Julebär: Er steht am Birnbaum und wartet. Zwischen uns und ihm stehen seine Ritter. Und daneben sitzt die Kaiserin in Salzburg und wartet, wer übrig bleibt.\nLeo: Dann bleiben wir übrig.\nJuli: So einfach?\nLeo: So einfach.")
neu('g3',
 "Erzähler: Von Norden her blitzt es auf der Straße. Ritter in Blau und Weiß, und dahinter, viel zu laut, eine Horde Oger.\nArne: Wir haben den Brief bekommen.\nStefan: Ich hab ihn vorgelesen bekommen. Arne liest so langsam.\nArne: Ich lese gründlich.\nStefan: Wo ist der Kaiser? Ich hab extra den großen Prügel mitgenommen.",
 "Stefan: Juli! Du lebst! Und du hast den Hut verloren!\nJuli: Erschossen. Von einer Elfe.\nStefan: Respekt.\nArne: Wir sind da, um zu helfen. Wo sollen wir hin?\nJulebär: Haltet uns die Ritter vom Leib. Den Kaiser machen wir.")
neu('g5',
 "Der Kaiser: Wer von euch hat die Raben vertrieben?\nJuli: Ich. Mit der Axt. Ich wusst's nicht besser.\nDer Kaiser: Dann bist du der Einzige hier, der die Wahrheit sagt.\nLeo: Er hat's wieder gutgemacht. Jetzt bist du dran.",
 "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLeo: Dann tut's uns leid. Aber du musst noch ein bisschen weiterschlafen.\nDer Kaiser: Weiterschlafen? Ich bin gerade erst aufgestanden!\nZuzanne: Kennen wir. Es hilft nichts.")
# Epilog kürzer, ohne Pflanzen
neu('h1',
 "Vierundzwanzig. Ich habe dreimal nachgezählt.\n\nDer Bart ist ab. Lue und Kamek schlafen jetzt darauf.\n\nIch steige hinunter und sage: „Majestät, sie fliegen wieder.“ Er sagt nichts, weil er schläft.\n\nGute Nacht.",
 "Vierundzwanzig Raben fliegen um den Untersberg. Am Hang wächst schon wieder das erste Grün.\n\nIch steige hinunter und sage: „Majestät, sie fliegen wieder.“ Er sagt nichts. Das ist die ganze Arbeit.\n\nGute Nacht.")
json.dump(K, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok')
# Nachtrag: Rabenzählung schlüssig gemacht (c1, d1, f1, g1, g7), Lonis Schlusswort als neue Stelle g8; eigene Fassungen von b2 und c2
# als Fassung erhalten, dann 17 Stellen mit überholter Wahl in der Datenbank abgewählt (w = null), damit der Spieler sie leicht findet.
