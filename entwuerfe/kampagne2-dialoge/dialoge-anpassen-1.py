# Anpassung 1 (20.12.2026) nach den ersten Rückmeldungen auf der Auswahlseite: Katernamen Lue und Kamek, „Keine Fragen“,
# Ersatz für „schwer von Begriff“, neue Fassungen zu den Anmerkungen (a3, a4, b2, b3, p4), zwei neue Stellen im Prolog (Enzian, Marmor).
# Bestehende Fassungen werden nur in Stellen geändert, die der Spieler noch nicht bearbeitet hat; neue Fassungen werden hinten angehängt,
# damit die schon gewählten Nummern gültig bleiben.
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dialoge.json')
K = json.load(open(P, encoding='utf-8'))
B = {b['id']: b for k in K for b in k['beats']}
def neu(id, *v):
    for t in v:
        if t not in B[id]['v']: B[id]['v'].append(t)
def ersetze(id, alt, neu_):
    B[id]['v'] = [t.replace(alt, neu_) for t in B[id]['v']]
# Prolog
neu('p4', "Fenja: Schau, Lue, ein Gerippe mit Hut. Erst pflückt er unseren Enzian, und jetzt will er auch noch was von unserer Gams?\nParacelsus: Nur ein paar Haare, gnädige Frau. Für die Wissenschaft.\nFenja: Die Gams sagt nein. Der Lue und der Kamek sagen auch nein. Ich bin die Freundliche von uns vieren.")
for k in K:
    if k['id'] == 'prolog':
        i = [b['id'] for b in k['beats']].index('p4')
        k['beats'][i:i] = [
          dict(id='p6', wann='beim Gelben Enzian (vor der Gams)', art='Dialog', wer='Paracelsus', v=[
            "Paracelsus: Gelber Enzian. Die Bauern brennen Schnaps daraus. Ich brenne Wissenschaft daraus. Der Unterschied ist das Etikett.",
            "Paracelsus: Eine Wurzel, so lang wie mein Arm. Wenn das hier jemand sieht, glaubt er, ich hätte es auf den Schnaps abgesehen.\nDer Knappe: Hat er auch. Er hat nur noch keinen Magen dafür.",
            "Paracelsus: Enzian. Bitter wie meine Studenten in Basel. Einpacken."]),
          dict(id='p7', wann='am Marmorbruch (Fürstenbrunn)', art='Dialog', wer='Paracelsus, dann der Knappe', v=[
            "Paracelsus: Untersberger Marmor. Aus dem Stein ist der Tisch gemacht, um den der Bart wächst. Das sagt man jedenfalls.\nDer Knappe: Das sagt man nicht nur.",
            "Paracelsus: Ein Splitter Marmor. Ausgerechnet vom Untersberg. Die Tinktur soll wohl wissen, wo sie hingehört.",
            "Paracelsus: Hier haben sie Kirchen und Kaiserbrunnen herausgeschlagen. Ich brauche nur ein Stück so groß wie ein Daumen. Bescheidenheit ist eine Tugend der Toten."])]
# Kapitel I
neu('a3', "Juli: Keine Fragen. Passt mir. Ich hau sowieso lieber erst und frag dann.",
          "Juli: Erst hauen, dann fragen. Wobei – fragen soll ich ja gar nicht. Umso besser.")
neu('a4', "Juli,\n\neine Gräfin! Trägst du jetzt Samthandschuhe beim Holzhacken? Und einen Hut mit Gamsbart, damit man dich im Wald schon von Weitem sieht?\n\nPass gut auf den Hut auf. So ein Hut zieht Ärger an.\n\nStefan",
          "Juli, Arne sagt, du hackst jetzt für eine Gräfin. Mit Samthandschuhen und einem Hut mit Gamsbart. Ich hab gelacht, bis mir der Met aus der Nase kam. Schick mir ein Bild. Stefan")
# Kapitel II: „schwer von Begriff“ zu hart
neu('b2', "Leo,\n\ndie Alten streiten noch, ob wir uns einmischen dürfen. Bis die fertig sind, steht am Untersberg kein Baum mehr.\n\nDu kannst den Wald nicht halten. Aber red mit dem Holzfäller. Mein alter Freund Julebär sagt, er sei kein schlechter Kerl, nur ein rechter Sturkopf.",
          "Leo,\n\ndie Alten streiten noch, ob wir uns einmischen dürfen. Bis die fertig sind, steht am Untersberg kein Baum mehr.\n\nDu kannst den Wald nicht halten. Aber red mit dem Holzfäller. Mein alter Freund Julebär sagt, er habe ein gutes Herz – man müsse es nur erst unter dem Karohemd finden.",
          "Leo,\n\ndie Alten streiten noch, ob wir uns einmischen dürfen. Bis die fertig sind, steht am Untersberg kein Baum mehr.\n\nDu kannst den Wald nicht halten. Aber red mit dem Holzfäller. Mein alter Freund Julebär sagt, er sei kein schlechter Kerl. Er höre nur erst zu, wenn man ihm eins auf den Hut gibt.")
neu('b3', "Leo: Ein Sturkopf. Na, mit denen kenn ich mich aus.",
          "Leo: Ein gutes Herz unterm Karohemd. Dann such ich halt.",
          "Leo: Erst auf den Hut, dann zuhören. Das krieg ich hin.")
# Katernamen in unbearbeiteten Stellen
ersetze('c2', "Die Mimi hat's im Kreuz.", "Der Kamek hat's im Kreuz.")
ersetze('c2', "meine beste Freundin hat's mit der Katz.", "meine beste Freundin hat's mit dem Kater.")
ersetze('c2', "Wer verliert, kämmt einen Winter lang deine Katzen.", "Wer verliert, kämmt einen Winter lang den Lue und den Kamek.")
ersetze('c2', "Die kämm ich doch eh selber.", "Die kämm ich doch eh selber.")
ersetze('c2', "Die Mimi sagt, du redest nur.", "Der Lue sagt, du redest nur.")
ersetze('c2', "Die Katze sagt das. Na warte. Wenn ich gewinn, sagt die Katze ein Jahr lang gar nichts.", "Der Kater sagt das. Na warte. Wenn ich gewinn, sagt der Kater ein Jahr lang gar nichts.")
ersetze('c5', "Dann kämmt ihr die Katzen gemeinsam.", "Dann kämmt ihr den Lue und den Kamek gemeinsam.")
ersetze('c5', "Aber ich krieg die Schwarzweiße, die mag mich.", "Aber ich krieg den Kamek, der mag mich.")
ersetze('c5', "Die mag niemanden. Darum passt ihr ja so gut zusammen.", "Der mag niemanden. Darum passt ihr ja so gut zusammen.")
ersetze('g2', "Dann kämm ich die Katzen eben allein.", "Dann kämm ich den Lue und den Kamek eben allein.")
ersetze('h1', "dann hat ihn jemand zu den Katzen der Wildhüterin gebracht. Sie schlafen jetzt darauf.", "dann hat ihn jemand der Wildhüterin gebracht. Lue und Kamek schlafen jetzt darauf.")
# „Fragt nicht“ → „Keine Fragen“ (wie vom Spieler in a2/a10 umgestellt)
for id in B:
    if id not in ('a2', 'a10', 'p2'): B[id]['v'] = [t.replace('„Fragt nicht, warum.“', '„Keine Fragen.“') for t in B[id]['v']]
json.dump(K, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sum(len(k['beats']) for k in K), 'Stellen,', sum(len(b['v']) for k in K for b in k['beats']), 'Fassungen')
# Nachtrag: alter Katzenname auch in den ursprünglichen Fassungen von p4 und a7 ersetzt (die eigene Fassung des Spielers bleibt unberührt).
