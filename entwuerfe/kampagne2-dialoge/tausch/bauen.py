#!/usr/bin/env python3
"""Variante „Leo und Lina tauschen“, zweite Fassung (Wunsch des Spielers, 21.12.2026):
- Lina: die herzliche Diplomatin der Bergelfen, rund 300 Jahre (für Elfen jung, kein Kind mehr), neugierig auf Fremde und fremde Kulturen,
  hat sich vor 40 Jahren in Julebär verliebt. Spielt Kapitel II und VII.
- Leo: etwa Mitte vierzig, dunkle Kleidung, tätowierter Streifen über den Augen, bezauberndes Lächeln, wild und ein wenig zum Fürchten.
  Lehrt den Rabenruf (wohnt im Zauberwald, dort sind nach Kapitel II die neun Raben) und schreibt den Brief in Kapitel II.
- Laura (Aussehen bleibt): lehrt den Wurzelgriff auf der Insel im Königssee.
- Reihenfolge der Lehrmeisterinnen in Kapitel VI: Laura, Leo, Tobis Mutter. Lina kommt in Kapitel VI nicht vor: Arnes Brief schickt zu Laura, Laura zu Leo (Rückmeldung 21.12.2026).
- Schon gewählt (Datenbank der Seite): b2 eigene Fassung, b3 2, b4 2, b5 1, b6 1, b7 1, c1 1, f2 eigene Fassung – diese Stellen nicht mehr ändern.
- Zweite Runde (21.12.2026): f2 und f4 eigene Fassung (Arnes Brief am zweiten Tag), f5 Fassung 2, g5 Fassung 1; f7 (Watschn) fällt weg; f9 fünf neue, kürzere Vorschläge.
Nur die Stellen, die sich gegenüber GEWAEHLT.md ändern. Fassung 1 bleibt so nah wie möglich an der bisherigen Wahl.
Erzeugt dialoge.json für die Auswahlseite in diesem Ordner."""
import json, os
K = [
 {"id": "kap2", "nr": "II", "titel": "Lina und der Holzfäller", "spielt": "Lina, mit einem Elfenort", "ziel": "Schlage Juli, bevor das Heer der Gräfin eintrifft.", "beats": [
  {"id": "b2", "wann": "gleich danach", "art": "Brief", "wer": "Leo", "v": [
   "Lina,\n\ndie Alten streiten noch, ob wir uns einmischen dürfen. Bis die fertig sind, steht am Untersberg kein Baum mehr.\n\nDu redest doch so gern mit Fremden. Am Untersberg steht einer mit einer Axt. Er lernt bei deinem Julebär, sagt man. Kein schlechter Kerl, nur schwer von Begriff.\n\nRed mit ihm. Wenn du fertig bist, rede ich mit ihm. Das willst du nicht.\n\nLeo",
   "Lina,\n\nam Untersberg fällt einer unseren Wald. Ein Mensch, du magst doch Menschen.\n\nEr ist Julebärs Schüler. Ja, dein Julebär. Geh hin, lächle, frag ihn nach seinem Hut. Du kannst das.\n\nDie Raben schick zu mir, falls es schiefgeht.\n\nLeo",
   "Lina,\n\nich könnte den Holzfäller verjagen. Aber dann kommt der nächste, und der hat keinen Julebär.\n\nDu bist die Freundliche von uns. Geh und sei freundlich. Ich warte im Zauberwald und bin es nicht.\n\nLeo"]},
  {"id": "b3", "wann": "Lina antwortet", "art": "Dialog", "wer": "Lina", "v": [
   "Lina: Schwer von Begriff. Na, das krieg ich hin.",
   "Lina: Ein Fremder mit Axt. Endlich mal wieder Besuch.",
   "Lina: Julebärs Schüler! Dann kann er so schlimm nicht sein. Höchstens stur."]},
  {"id": "b4", "wann": "an einem Rabenbaum (Raben schließen sich an)", "art": "Dialog", "wer": "Lina", "v": [
   "Lina: Kommt doch mit, ihr schönen Raben. Hier wird es ungemütlich.",
   "Lina: Kommt mit, ihr Schwarzen. Ich bring euch zu Leo, da seid ihr sicher."]},
  {"id": "b5", "wann": "das Heer der Gräfin kommt in Sicht", "art": "Erzähler", "wer": "Erzähler", "v": [
   "Staub über der Straße von Reichenhall. So viele Lanzen hat Lina in dreihundert Jahren nicht gesehen. Wenn die hier sind, ist es vorbei. Bis dahin muss der Holzfäller zuhören."]},
  {"id": "b6", "wann": "Juli ist geschlagen", "art": "Dialog", "wer": "Lina und Juli", "v": [
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Du bist wohl der Juli. Du fällst gerade unseren Wald.\nJuli: Ich fäll, was man mir anschafft. Das ist ein ehrliches Handwerk.\nLina: Das glaub ich dir. Du machst es sogar sehr gut. Schau, der da war vierhundert Jahre alt.\nJuli: …\nLina: Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen.\nJuli: … Der hat mir geschrieben. Ich hab's nicht fertig gelesen.",
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Und du bist der Juli! Ist das ein echter Seppelhut? Darf ich mal?\nJuli: … Nein.\nLina: Schade. Du fällst gerade unseren Wald, weißt du. Schau, der da war vierhundert Jahre alt. Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen. Und richt ihm einen Gruß aus. Von der Lina.\nJuli: … Woher kennst du den Julebär?\nLina: Das soll er dir selber erzählen.",
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Du fällst gerade unseren Wald.\nJuli: Rote Kapuze … Die Lina? Der Julebär hat ein Bild von dir überm Ofen hängen.\nLina: Immer noch? … Das erzählst du mir später. Schau, der Baum da war vierhundert Jahre alt. Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen.\nJuli: … Der hat mir geschrieben. Ich hab's nicht fertig gelesen."]},
  {"id": "b7", "wann": "Abschluss", "art": "Erzähler", "wer": "Der Knappe", "v": [
   "Juli legte die Axt weg. Doch es war zu spät. Am nächsten Morgen kam das Heer der Gräfin, und Holzfäller gibt es wie Sand am Inn.\n\nAm Abend stand am Untersberg kein Wald mehr. Neun Raben flogen in den Zauberwald, zu einer Elfe, vor der sich sogar die Gräfin gefürchtet hätte.\n\nNeun übrig. Ich bin wieder hinuntergestiegen und habe gesagt: „Majestät, sie fliegen noch.“ Gelogen war das nicht.",
   "Juli legte die Axt weg. Doch es war zu spät. Am nächsten Morgen kam das Heer der Gräfin, und Holzfäller gibt es wie Sand am Inn.\n\nAm Abend stand am Untersberg kein Wald mehr. Neun Raben saßen bei Lina und sahen zu. In der Nacht brachte sie sie in den Zauberwald, zu Leo.\n\nNeun übrig. Ich bin wieder hinuntergestiegen und habe gesagt: „Majestät, sie fliegen noch.“ Gelogen war das nicht."]},
 ]},
 {"id": "kap3", "nr": "III", "titel": "Die Wette", "spielt": "Zuzanne und Fenja, dazu Loni", "ziel": "Nehmt Bad Reichenhall ein. Dazu die Wette: Wer besetzt mehr Sägewerke?", "beats": [
  {"id": "c1", "wann": "Missionsbeginn", "art": "Erzähler", "wer": "Der Knappe", "v": [
   "Neun. Sie fliegen nicht mehr um den Berg, nur noch drüben über dem Zauberwald, wo die Elfe sie hingebracht hat. Zum Glück ist der Bart erst zweimal herum.",
   "Neun. Sie fliegen nicht mehr um den Berg. Sie kreisen über dem Zauberwald, bei der mit dem schwarzen Streifen über den Augen. Ich frage sie lieber nicht, ob sie sie zurückgibt. Zum Glück ist der Bart erst zweimal herum."]},
 ]},
 {"id": "kap6", "nr": "VI", "titel": "Davids Lehre", "spielt": "David und Julebär, ohne Stadt", "ziel": "Gewinne die drei Lehrmeisterinnen und lerne Wurzelgriff (Laura), Rabenruf (Leo) und Bergschlaf (Tobis Mutter).", "beats": [
  {"id": "f2", "wann": "Missionsbeginn, nach dem Kaiser", "art": "Dialog", "wer": "Julebär und David", "v": [
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: Keine Ahnung. Aber ich kenn eine, die weiß es. Gut sogar.\nDavid: Dann los. Ich nehm das Brett.",
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: In der Schönen Au wohnt die Lina. Die kennt jeden.\nDavid: Die Lina, von der Juli erzählt hat?\nJulebär: Nimm das Brett und sei still."]},
  {"id": "f4", "wann": "gleich nach Julebär (Lina kommt in Kapitel VI nicht mehr vor)", "art": "Brief", "wer": "Arne", "v": [
   "David,\n\nStefan sagt, ihr sucht Zauberinnen. Ich kenne eine. Sie hat mir einmal das Leben gerettet. Ich habe danach drei Wochen von ihr gesprochen, behauptet Stefan.\n\nInsel im Königssee. Laura. Seid höflich.\n\nArne",
   "David,\n\nStefan sagt, Julebär kennt eine, die Bescheid weiß. Ich kenne eine, die näher wohnt. Sie hat mir einmal das Leben gerettet. Ich habe danach drei Wochen von ihr gesprochen, behauptet Stefan.\n\nInsel im Königssee. Laura. Seid höflich.\n\nArne",
   "David,\n\nStefan sagt, ihr sucht Zauberinnen. Fangt bei Laura an, auf der Insel im Königssee. Sie hat mir einmal das Leben gerettet. Ich habe danach drei Wochen von ihr gesprochen, behauptet Stefan.\n\nSagt ihr, dass der Blechritter euch schickt. Dann lässt sie euch an Land. Und seid höflich.\n\nArne"]},
  {"id": "f5", "wann": "auf der Insel: Laura (Wurzelgriff)", "art": "Dialog", "wer": "Laura und David", "v": [
   "Laura: Der Blechritter schickt dich. Geht es ihm gut?\nDavid: Er redet noch von dir.\nLaura: … Dann bring ich dir die Wurzeln bei. Du bittest den Boden, festzuhalten. Er hält, solange du ihn höflich bittest.\nLaura: Die Raben aber sind bei Leo im Zauberwald. Und wenn sie dich anlächelt, lächel zurück.",
   "Laura: Der Blechritter schickt dich. Geht es ihm gut?\nDavid: Er redet noch von dir.\nLaura: … Gut. Komm, setz dich ins Gras. Die Wurzeln hier sind älter als der Kaiser, die hören dir zu.\nLaura: Für die Raben musst du zu Leo. Sie sieht schlimmer aus, als sie ist. Meistens."]},
  {"id": "f9", "wann": "im Zauberwald: Leo (Rabenruf), fünf neue Vorschläge", "art": "Dialog", "wer": "Leo, David, Julebär", "v": [
   "Ein Ast knackt. Zwanzig Raben fliegen auf, David landet rückwärts im Moos.\nLeo: (lacht hell auf) Oh, das war schön. Gleich noch mal?\nDavid: Lieber nicht.\nLeo: Steh auf, Bub. Wer so hinfällt und wieder aufsteht, zu dem kommen auch die Raben.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Sag nicht „uralt“ zu ihr.",
   "Leo: Ein Bär und ein Bub in meinem Wald. Laura schickt euch.\nJulebär: Woher weißt du das?\nLeo: (lächelt) Die Raben tratschen.\nLeo: Und pfeif nicht, Bub. Raben sind keine Hunde. Ruf sie wie alte Freunde.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Sag nicht „uralt“ zu ihr.",
   "Leo: Halt den Arm still.\nEin Rabe landet auf Davids Arm und hackt ihm in den Ärmel.\nDavid: Au!\nLeo: (lacht schadenfroh) Er mag dich. Wen er nicht mag, dem hackt er in die Nase. Jetzt ruf ihn. Leise.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Sag nicht „uralt“ zu ihr.",
   "Julebär: (leise) Sei freundlich, David. Die ist gefährlicher als der Kaiser.\nLeo: Ich hör dich, Bär.\nJulebär: Ich weiß.\nLeo: (lächelt) Gut. Dann lernt der Bub jetzt den Rabenruf, und du hältst den Mund.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Sag nicht „uralt“ zu ihr.",
   "Im Zauberwald wird es still. Kein Vogel singt. Dann sitzen auf jedem Ast Raben.\nLeo: Die haben euch den ganzen Weg begleitet. Ihr habt es nur nicht gemerkt.\nDavid: … Alle?\nLeo: (lächelt) Alle. Komm, ich zeig dir, wie man sie ruft.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Sag nicht „uralt“ zu ihr."]},
 ]},
 {"id": "kap7", "nr": "VII", "titel": "Die Schlacht am Birnbaum", "spielt": "Lina, Zuzanne, Fenja, Juli, David, Julebär (verbündet: Loni, Leo, Laura, Tobis Mutter, Arne, Stefan)", "ziel": "Schläfere den Kaiser am Birnbaum ein: Wurzelgriff, Rabenruf, Bergschlaf.", "beats": [
  {"id": "g9", "wann": "neu: Wiedersehen von Lina und Julebär – gleich nach der Besprechung der Sechs (g2), Kamera erst auf Lina, dann auf Julebär", "art": "Dialog", "wer": "Lina und Julebär", "v": [
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.",
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nDavid: Vierzig Jahre Kräuter?\nJulebär: David. Schau nach vorn. Da steht ein Kaiser.",
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Vierzig? Ich war nur kurz hinter den Bergen. Die Leute dort reden so langsam.",
   "Juli: Das ist sie, Julebär. Die mit der roten Kapuze.\nJulebär: Ich seh's, Juli.\nLina: Julebär! Du bist alt geworden.\nJulebär: Und du kein bisschen. Das ist ungerecht.\nLina: Ich war nur kurz Kräuter holen.",
   "Lina: Du hast nie geschrieben.\nJulebär: Du hast nie gesagt, wohin.\nLina: … Stimmt. Nach der Schlacht sag ich's dir.",
   "Julebär: Lina.\nLina: Julebär! Du brummst ja immer noch, wenn du verlegen bist.\nJulebär: Ich brumm nicht.\nLina: Doch. Seit vierzig Jahren. Ich hab's vermisst."]},
  {"id": "g5", "wann": "vor dem Kaiser", "art": "Dialog", "wer": "Der Kaiser, Lina, Zuzanne", "v": [
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Du musst leider noch ein bisschen weiterschlafen.\nDer Kaiser: Weiterschlafen? Ich bin gerade erst aufgestanden!\nZuzanne: Kenne ich … Es hilft nichts.",
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Tausend Jahre! Dann habt Ihr ja gar nichts mitbekommen. Es gibt jetzt Kartoffeln, Majestät, und Brezen.\nDer Kaiser: … Brezen?\nLina: Ich erzähl Euch alles. Aber erst müsst Ihr noch ein bisschen weiterschlafen.\nZuzanne: Kenne ich … Es hilft nichts."]},
 ]},
]
json.dump(K, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json'), 'w'), ensure_ascii=False, indent=1)
print(sum(len(k['beats']) for k in K), 'Stellen')
