#!/usr/bin/env python3
"""Alternative: Leo und Lina tauschen die Plätze. Lina spielt Kapitel II und VII, Leo ist die Lehrmeisterin im Zauberwald (VI)
und schreibt den Brief in II. Lina bleibt Julebärs alte Freundin. Fassung 1 ist jeweils die gewählte Fassung mit getauschten Namen.
Erzeugt dialoge.json für die Auswahlseite in diesem Ordner."""
import json, os
K = [
 {"id": "kap2", "nr": "II", "titel": "Lina und der Holzfäller", "spielt": "Lina, mit einem Elfenort", "ziel": "Schlage Juli, bevor das Heer der Gräfin eintrifft.", "beats": [
  {"id": "b2", "wann": "gleich danach", "art": "Brief", "wer": "Leo", "v": [
   "Lina,\n\ndie Alten streiten noch, ob wir uns einmischen dürfen. Bis die fertig sind, steht am Untersberg kein Baum mehr.\n\nDu kannst den Wald nicht halten. Aber red mit dem Holzfäller. Er lernt bei deinem alten Freund Julebär. Kein schlechter Kerl, sagt man, nur schwer von Begriff.\n\nLeo",
   "Lina,\n\nder Holzfäller am Untersberg ist Julebärs Schüler. Du kennst Julebär besser als wir alle, also geh du. Für den Wald kommst du zu spät. Für den Burschen vielleicht nicht.\n\nLeo",
   "Lina,\n\nder Bursche mit der Axt lernt bei deinem Julebär. Ja, bei dem. Vielleicht hört er auf dich, wenn du ihm sagst, wer du bist. Ich würde selbst gehen, aber für Streit bin ich zu langsam geworden.\n\nLeo"]},
  {"id": "b3", "wann": "Lina antwortet", "art": "Dialog", "wer": "Lina", "v": [
   "Lina: Schwer von Begriff. Na, das krieg ich hin.",
   "Lina: Julebärs Schüler. Dann ist er sicher stur.",
   "Lina: Vierzig Jahre hab ich nichts von ihm gehört. Und jetzt fällt sein Schüler unseren Wald."]},
  {"id": "b4", "wann": "an einem Rabenbaum (Raben schließen sich an)", "art": "Dialog", "wer": "Lina", "v": [
   "Lina: Kommt doch mit, ihr schönen Raben. Hier wird es ungemütlich.",
   "Lina: Kommt mit, ihr Schwarzen. Unter meiner Kapuze ist noch Platz."]},
  {"id": "b5", "wann": "das Heer der Gräfin kommt in Sicht", "art": "Erzähler", "wer": "Erzähler", "v": [
   "Staub über der Straße von Reichenhall. So viele Lanzen hat Lina in dreihundert Jahren nicht gesehen. Wenn die hier sind, ist es vorbei. Bis dahin muss der Holzfäller zuhören."]},
  {"id": "b6", "wann": "Juli ist geschlagen", "art": "Dialog", "wer": "Lina und Juli", "v": [
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Du bist wohl der Juli. Du fällst gerade unseren Wald.\nJuli: Ich fäll, was man mir anschafft. Das ist ein ehrliches Handwerk.\nLina: Das glaub ich dir. Du machst es sogar sehr gut. Schau, der da war vierhundert Jahre alt.\nJuli: …\nLina: Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen.\nJuli: … Der hat mir geschrieben. Ich hab's nicht fertig gelesen.",
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Du bist wohl der Juli. Du fällst gerade unseren Wald.\nJuli: Ich fäll, was man mir anschafft. Das ist ein ehrliches Handwerk.\nLina: Das glaub ich dir. Du machst es sogar sehr gut. Schau, der da war vierhundert Jahre alt. Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen. Und richt ihm einen Gruß aus. Von der Lina.\nJuli: … Woher kennst du den Julebär?\nLina: Das soll er dir selber erzählen.",
   "Juli: Aua! Halt. Wer bist jetzt du?\nLina: Ich bin die Lina. Du fällst gerade unseren Wald.\nJuli: Rote Kapuze … Die Lina? Der Julebär hat ein Bild von dir überm Ofen hängen.\nLina: Ein Bild? … Das erzählst du mir später. Schau, der Baum da war vierhundert Jahre alt. Der daneben sechshundert. In dem Wald nisten die Raben vom Untersberg. Alle vierundzwanzig.\nJuli: Raben. Wegen Raben das ganze Theater?\nLina: Frag deinen Julebär, was passiert, wenn sie nicht mehr fliegen.\nJuli: … Der hat mir geschrieben. Ich hab's nicht fertig gelesen."]},
  {"id": "b7", "wann": "Abschluss", "art": "Erzähler", "wer": "Der Knappe", "v": [
   "Juli legte die Axt weg. Doch es war zu spät. Am nächsten Morgen kam das Heer der Gräfin, und Holzfäller gibt es wie Sand am Inn.\n\nAm Abend stand am Untersberg kein Wald mehr. Neun Raben saßen bei einer Elfe mit roter Kapuze und sahen zu.\n\nNeun übrig. Ich bin wieder hinuntergestiegen und habe gesagt: „Majestät, sie fliegen noch.“ Gelogen war das nicht.",
   "Juli legte die Axt weg. Doch es war zu spät. Am nächsten Morgen kam das Heer der Gräfin, und Holzfäller gibt es wie Sand am Inn.\n\nAm Abend stand am Untersberg kein Wald mehr. Neun Raben saßen bei Lina und sahen zu.\n\nNeun übrig. Ich bin wieder hinuntergestiegen und habe gesagt: „Majestät, sie fliegen noch.“ Gelogen war das nicht."]},
 ]},
 {"id": "kap6", "nr": "VI", "titel": "Davids Lehre", "spielt": "David und Julebär, ohne Stadt", "ziel": "Gewinne die drei Lehrmeisterinnen und lerne Wurzelgriff, Rabenruf und Bergschlaf.", "beats": [
  {"id": "f2", "wann": "gleich danach", "art": "Dialog", "wer": "Julebär und David", "v": [
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: Keine Ahnung. Aber ich kenn eine, die weiß es. Gut sogar.\nDavid: Dann los. Ich nehm das Brett.",
   "Julebär: Draufhauen hilft bei dem nicht. Der steht wieder auf. Den haben vor tausend Jahren drei Zauber eingeschläfert, und die drei, die sie können, leben noch.\nDavid: Wo?\nJulebär: Im Zauberwald wohnt die Lina. Die kennt sie alle.\nDavid: Die Lina, von der Juli erzählt hat?\nJulebär: Nimm das Brett und sei still."]},
  {"id": "f3", "wann": "im Zauberwald: Lina und Leo", "art": "Dialog", "wer": "Lina, Julebär, Leo, David", "v": [
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nLina: Den Wurzelgriff kann ich nicht. Aber die Leo. Leo, das ist er.\nLeo: Ich weiß. Sie redet seit vierzig Jahren von ihm.",
   "Lina: Julebär! Du bist alt geworden.\nJulebär: Es sind vierzig Jahre, Lina.\nLina: Ja eben. Ich war nur kurz Kräuter holen.\nLeo: Ihr zwei könnt nachher weiterreden. Wer von euch will den Wurzelgriff lernen?\nDavid: Ich!",
   "Leo: Ihr seid also Julebär. Lina hat gesagt, Ihr kommt irgendwann.\nJulebär: Wo ist sie?\nLeo: Kräuter holen. Schon länger.\nJulebär: Das hat sie vor vierzig Jahren auch gesagt."]},
  {"id": "f7", "wann": "Davids eigener Zauber", "art": "Dialog", "wer": "Leo und David", "v": [
   "Leo: Der Wurzelgriff ist kein Angriff. Du bittest den Wald festzuhalten. Ganz ruhig.\nDavid: Und wenn's schnell gehen muss?\nLeo: Dann geht es nicht.\nDavid: Dann erfind ich was für schnell. Schau: So. (es klatscht)\nLeo: Das ist kein Zauber. Das ist eine Ohrfeige.\nDavid: Wirkt aber.",
   "Leo: Der Wurzelgriff ist kein Angriff. Du bittest den Wald festzuhalten. Ganz ruhig.\nDavid: Und wenn's schnell gehen muss?\nLeo: Dann geht es nicht.\nDavid: Dann erfind ich was für schnell. Schau: So. (es klatscht)\nLeo: Das ist kein Zauber. Das ist eine Ohrfeige.\nLina: Das hat er von Julebär. Der hat auch nie warten können."]},
 ]},
 {"id": "kap7", "nr": "VII", "titel": "Die Schlacht am Birnbaum", "spielt": "Lina, Zuzanne, Fenja, Juli, David, Julebär (verbündet: Loni, Leo, Laura, Tobis Mutter, Arne, Stefan)", "ziel": "Schläfere den Kaiser am Birnbaum ein: Wurzelgriff, Rabenruf, Bergschlaf.", "beats": [
  {"id": "g5", "wann": "vor dem Kaiser", "art": "Dialog", "wer": "Der Kaiser, Lina, Zuzanne", "v": [
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Du musst leider noch ein bisschen weiterschlafen.\nDer Kaiser: Weiterschlafen? Ich bin gerade erst aufgestanden!\nZuzanne: Kenne ich … Es hilft nichts.",
   "Der Kaiser: Tausend Jahre habe ich geschlafen, um diese Schlacht zu schlagen.\nLina: Du musst leider noch ein bisschen weiterschlafen.\nDer Kaiser: Weiterschlafen? Ich bin gerade erst aufgestanden!\nJulebär: Glaub mir, Majestät. Mit dem Aufwachen ist es nichts Besonderes. Ich hab's vierzig Jahre probiert.\nLina: … Julebär."]},
 ]},
]
json.dump(K, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json'), 'w'), ensure_ascii=False, indent=1)
print(sum(len(k['beats']) for k in K), 'Stellen')
