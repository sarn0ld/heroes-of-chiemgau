#!/usr/bin/env python3
"""Variante „Leo und Lina tauschen“, zweite Fassung (Wunsch des Spielers, 21.12.2026):
- Lina: die herzliche Diplomatin der Bergelfen, rund 300 Jahre (für Elfen jung, kein Kind mehr), neugierig auf Fremde und fremde Kulturen,
  hat sich vor 40 Jahren in Julebär verliebt. Spielt Kapitel II und VII.
- Leo: etwa Mitte vierzig, dunkle Kleidung, tätowierter Streifen über den Augen, bezauberndes Lächeln, wild und ein wenig zum Fürchten.
  Lehrt den Rabenruf (wohnt im Zauberwald, dort sind nach Kapitel II die neun Raben) und schreibt den Brief in Kapitel II.
- Laura (Aussehen bleibt): lehrt den Wurzelgriff auf der Insel im Königssee.
- Reihenfolge der Lehrmeisterinnen in Kapitel VI: Laura, Leo, Tobis Mutter.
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
  {"id": "f2", "wann": "gleich danach", "art": "Dialog", "wer": "Julebär und David", "v": [
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: Keine Ahnung. Aber ich kenn eine, die weiß es. Gut sogar.\nDavid: Dann los. Ich nehm das Brett.",
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: In der Schönen Au wohnt die Lina. Die kennt jeden.\nDavid: Die Lina, von der Juli erzählt hat?\nJulebär: Nimm das Brett und sei still."]},
  {"id": "f3", "wann": "in der Schönen Au: Lina", "art": "Dialog", "wer": "Lina, Julebär, David", "v": [
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nLina: Die Wurzeln kann die Laura. Aber auf ihre Insel lässt sie nicht jeden.",
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nDavid: Vierzig Jahre Kräuter?\nLina: Es gibt sehr viele Kräuter. Und sehr viele Länder. Und du bist bestimmt David! Erzähl, wie ist es bei euch am Chiemsee?\nJulebär: Lina. Die Zauberinnen.\nLina: Ach so. Zuerst zu Laura auf die Insel.",
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nLina: Die Erste ist Laura, draußen auf der Insel. Die Zweite ist Leo. Vor der fürchtet ihr euch bitte nicht. Sie freut sich, wenn man sich nicht fürchtet."]},
  {"id": "f4", "wann": "nach Lina", "art": "Brief", "wer": "Arne", "v": [
   "David,\n\nStefan sagt, ihr sucht Zauberinnen. Ich kenne eine. Sie hat mir einmal das Leben gerettet. Ich habe danach drei Wochen von ihr gesprochen, behauptet Stefan.\n\nInsel im Königssee. Laura. Seid höflich.\n\nArne",
   "David,\n\nStefan sagt, ihr wollt zu Laura auf die Insel. Sie hat mir einmal das Leben gerettet. Ich habe danach drei Wochen von ihr gesprochen, behauptet Stefan.\n\nSagt ihr, dass der Blechritter euch schickt. Dann lässt sie euch an Land. Und seid höflich.\n\nArne"]},
  {"id": "f5", "wann": "auf der Insel: Laura (Wurzelgriff)", "art": "Dialog", "wer": "Laura und David", "v": [
   "Laura: Der Blechritter schickt dich. Geht es ihm gut?\nDavid: Er redet noch von dir.\nLaura: … Dann bring ich dir die Wurzeln bei. Du bittest den Boden, festzuhalten. Er hält, solange du ihn höflich bittest.\nLaura: Die Raben aber sind bei Leo im Zauberwald. Und wenn sie dich anlächelt, lächel zurück.",
   "Laura: Der Blechritter schickt dich. Geht es ihm gut?\nDavid: Er redet noch von dir.\nLaura: … Gut. Komm, setz dich ins Gras. Die Wurzeln hier sind älter als der Kaiser, die hören dir zu.\nLaura: Für die Raben musst du zu Leo. Sie sieht schlimmer aus, als sie ist. Meistens."]},
  {"id": "f7", "wann": "Davids eigener Zauber (bei Laura)", "art": "Dialog", "wer": "Laura und David", "v": [
   "Laura: Der Wurzelgriff ist kein Angriff. Du bittest den Wald festzuhalten. Ganz ruhig.\nDavid: Und wenn's schnell gehen muss?\nLaura: Dann geht es nicht.\nDavid: Dann erfind ich was für schnell. Schau: So. (es klatscht)\nLaura: Das ist kein Zauber. Das ist eine Ohrfeige.\nDavid: Wirkt aber.",
   "Laura: Der Wurzelgriff ist kein Angriff. Du bittest den Wald festzuhalten. Ganz ruhig.\nDavid: Und wenn's schnell gehen muss?\nLaura: Dann geht es nicht.\nDavid: Dann erfind ich was für schnell. Schau: So. (es klatscht)\nLaura: Das ist kein Zauber. Das ist eine Ohrfeige. … Erzähl das bloß nicht Arne."]},
  {"id": "f9", "wann": "im Zauberwald: Leo (Rabenruf) – neue Stelle", "art": "Dialog", "wer": "Leo, David, Julebär", "v": [
   "Leo: Ein Bär und ein Bub. Habt ihr euch verlaufen?\nDavid: Wir … wir suchen die Raben.\nLeo: Die Raben suchen niemanden. Sie kommen, wenn sie gerufen werden. (sie lächelt) Und wenn sie wollen.\nLeo: Streck die Hand aus. Nicht zittern. Raben merken das.\nLeo: Den Schlaf hütet Tobis Mutter. Hoch über dem See, wo im Sommer noch Schnee liegt. Und sag nicht „uralt“ zu ihr.",
   "David: Entschuldigung, sind Sie die Leo?\nLeo: Kommt drauf an, wer fragt.\nJulebär: Lina schickt uns.\nLeo: (lächelt) Dann seid ihr willkommen. Die Raben haben schon erzählt, dass ein Bär kommt.\nLeo: Ruf sie nicht wie Hühner, Bub. Ruf sie wie Freunde, die du lange nicht gesehen hast.\nLeo: Für den Schlaf geht ihr zu Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Und sag nicht „uralt“ zu ihr.",
   "Leo: Ihr seid laut. Der ganze Wald weiß, dass ihr kommt.\nDavid: Wir wollen den Rabenruf lernen.\nLeo: Wollen. (sie lächelt, und das ist schlimmer als der Streifen) Gut. Wer keine Angst vor mir hat, hat auch keine vor Raben.\nDavid: Ich hab keine Angst.\nLeo: Doch. Aber du bleibst stehen. Das reicht.\nLeo: Den Schlaf hütet Tobis Mutter, hoch über dem See, wo im Sommer noch Schnee liegt. Und sag nicht „uralt“ zu ihr."]},
 ]},
 {"id": "kap7", "nr": "VII", "titel": "Die Schlacht am Birnbaum", "spielt": "Lina, Zuzanne, Fenja, Juli, David, Julebär (verbündet: Loni, Leo, Laura, Tobis Mutter, Arne, Stefan)", "ziel": "Schläfere den Kaiser am Birnbaum ein: Wurzelgriff, Rabenruf, Bergschlaf.", "beats": [
  {"id": "g5", "wann": "vor dem Kaiser", "art": "Dialog", "wer": "Der Kaiser, Lina, Zuzanne", "v": [
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Du musst leider noch ein bisschen weiterschlafen.\nDer Kaiser: Weiterschlafen? Ich bin gerade erst aufgestanden!\nZuzanne: Kenne ich … Es hilft nichts.",
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Tausend Jahre! Dann habt Ihr ja gar nichts mitbekommen. Es gibt jetzt Kartoffeln, Majestät, und Brezen.\nDer Kaiser: … Brezen?\nLina: Ich erzähl Euch alles. Aber erst müsst Ihr noch ein bisschen weiterschlafen.\nZuzanne: Kenne ich … Es hilft nichts."]},
 ]},
]
json.dump(K, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json'), 'w'), ensure_ascii=False, indent=1)
print(sum(len(k['beats']) for k in K), 'Stellen')
