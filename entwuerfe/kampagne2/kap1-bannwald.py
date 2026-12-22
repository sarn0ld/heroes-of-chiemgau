#!/usr/bin/env python3
"""Kapitel I „Holz für die Gräfin“: Raster des Bannwalds (Weltkoordinaten der großen Karte, x 51..72, y 49..63).
Alles Wald; darin das Waldlager der Elfen in der Mitte, Elfenpfade (Erde) zu sechs Sägewerken, jedes in einer Sackgasse:
davor steht eine Wächterin (Heldin) oder ein Trupp Kreaturen. Vom Tal aus führt nur ein Steig zum ersten Sägewerk (Zuzanne).
Wird ein Sägewerk besetzt, fällt der Wald im Umkreis 3 (campFell) – erst das öffnet den Weg ins Innere.
Ausgabe: die Zeilen für CAMP.raben.ms[1].raster und die Orte. Aufruf: python3 kap1-bannwald.py"""
X0, Y0, X1, Y1 = 51, 49, 72, 63
g = {(x, y): 'W' for x in range(X0, X1 + 1) for y in range(Y0, Y1 + 1)}
g[(51, 49)] = g[(51, 50)] = ' '          # dort fließt die Traun
T = (62, 56)                             # Waldlager
SAEGE = {1: (57, 52), 2: (63, 51), 3: (68, 52), 4: (69, 58), 5: (64, 61), 6: (57, 60)}
VOR = {1: (57, 51), 2: (63, 52), 3: (67, 53), 4: (68, 57), 5: (64, 60), 6: (58, 59)}   # einziges begehbares Nachbarfeld
PFAD = {1: [(61, 55), (60, 55)],                          # endet vor dem Wald, den Sägewerk 1 fällt
        2: [(62, 55), (62, 54), (63, 53)],
        3: [(63, 55), (64, 54), (65, 54), (66, 54)],
        4: [(63, 56), (64, 56), (65, 56), (66, 56), (67, 56)],
        5: [(62, 57), (62, 58), (63, 59)],
        6: [(61, 57), (60, 58), (59, 58)]}
for dx in (-1, 0, 1):
    for dy in (-1, 0, 1): g[(T[0] + dx, T[1] + dy)] = '.'
for k, p in PFAD.items():
    for q in p: g[q] = ',' if g[q] == 'W' else g[q]
for k in SAEGE: g[SAEGE[k]] = '.'; g[VOR[k]] = '.'
for q in ((57, 49), (57, 50)): g[q] = ','   # Steig vom Tal herauf
rows = [''.join(g[(x, y)] for x in range(X0, X1 + 1)) for y in range(Y0, Y1 + 1)]
# Prüfungen: jedes Sägewerk hat genau ein begehbares Nachbarfeld; das Innere ist vom Steig aus nur über Sägewerk 1 erreichbar
def frei(q): return g.get(q, 'W') not in 'W '
for k, (x, y) in SAEGE.items():
    nb = [(x + dx, y + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and frei((x + dx, y + dy))]
    assert nb == [VOR[k]], (k, nb)
def flut(start, sperre):
    seen, st = {start}, [start]
    while st:
        x, y = st.pop()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                q = (x + dx, y + dy)
                if q in seen or q in sperre or not frei(q): continue
                seen.add(q); st.append(q)
    return seen
aussen = flut((57, 49), set())
assert T not in aussen and all(SAEGE[k] not in aussen for k in (2, 3, 4, 5, 6)), 'Inneres ist schon offen'
innen = flut(T, set(VOR.values()))
assert all(PFAD[k][-1] in innen for k in PFAD), 'Pfad hängt nicht am Lager'
# nach dem Fällen um Sägewerk 1 (Umkreis 3) hängt das Innere am Steig
import math
for (x, y) in list(g):
    if g[(x, y)] == 'W' and math.hypot(x - 57, y - 52) <= 3.3: g[(x, y)] = '.'
assert T in flut((57, 49), set()), 'Fällen öffnet den Weg nicht'
print("raster:{at:[%d,%d],rows:[%s]}," % (X0, Y0, ','.join("'%s'" % r for r in rows)))
for r in rows: print(r)
print('Sägewerke', SAEGE, 'davor', VOR, 'Lager', T)
