# Anpassung 2 (20.12.2026): drei neue Fassungen für c2 (liebevoll neckend, Loni noch knapper), c3 mit vertauschten Rollen (Fenja vorn) und kürzerer Loni.
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json')
K = json.load(open(P, encoding='utf-8')); B = {b['id']: b for k in K for b in k['beats']}
def neu(id, *v):
    for t in v:
        if t not in B[id]['v']: B[id]['v'].append(t)
neu('c2',
 "Zuzanne: Fenja, Herzerl! Sitzt du schon wieder in der Sonn und kraulst deine zwei Kater?\nFenja: Der Kamek hat's im Kreuz. Und du hast's im Mundwerk.\nZuzanne: Die Leo hat einen Holzfäller umgedreht, und wir zwei schauen zu. Ich hol mir mehr Sägewerke zurück als du. Mit verbundenen Augen.\nFenja: Mit deiner Brille siehst du doch eh nix.\nZuzanne: Um was wetten wir?\nFenja: Wer verliert, kocht den ganzen Winter. Für alle.\nZuzanne: Du kochst doch eh besser.\nFenja: Eben. Drum gewinn ich.\nLoni: Ich zähl.",
 "Fenja: Zuzanne. Steh auf, du Faulpelz.\nZuzanne: Ich lieg nicht faul, ich lieg strategisch.\nFenja: Die Gräfin hat vierzehn Sägewerke. Ich hol mir mehr als du.\nZuzanne: Du? Mit dem Lue auf der Schulter und dem Kamek im Arm? Du kommst ja nicht mal den Hang rauf, Schätzchen.\nFenja: Die zwei tragen mich, wenn's sein muss.\nZuzanne: Na gut. Wer verliert, trägt die andere einen Tag lang huckepack.\nFenja: Ich bin leichter als du.\nZuzanne: Das war gemein. Und wahr. Abgemacht.\nLoni: Mitgezählt.",
 "Zuzanne: Fenja, wann hast du eigentlich zuletzt was gewonnen?\nFenja: Gestern. Gegen dich. Beim Kartenspielen.\nZuzanne: Das zählt nicht, du hast den Lue in meine Karten schauen lassen.\nFenja: Der Lue spielt halt gut.\nZuzanne: Dann jetzt was Richtiges: vierzehn Sägewerke der Gräfin. Wer mehr holt, hat ein Jahr lang das letzte Wort.\nFenja: Du hast doch eh immer das letzte Wort.\nZuzanne: Dann gewinn ich ja nur, was ich schon hab. Ist doch lieb von mir.\nLoni: Zähl ich.")
neu('c3',
 "Fenja: Drei zu eins! Zuzanne, ich wink dir von vorn!\nZuzanne: Ich hab nur kurz die Brille geputzt.\nLoni: Vier zu vier.",
 "Zuzanne: Zwei zu drei. Für mich.\nFenja: Das war meins! Ich war zuerst da, der Kamek hat nur kurz gemaunzt!\nZuzanne: Maunzen zählt nicht.\nLoni: Zählt nicht.")
json.dump(K, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(B['c2']['v']), len(B['c3']['v']))
