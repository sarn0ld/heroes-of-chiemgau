#!/usr/bin/env python3
"""Baut aus Grobentwurf 4 (grobentwurf4.json, von entwurf4.py) das feste Raster der Spielkarte „Berchtesgadener Land“.

Was dazukommt (Wünsche des Spielers, 18.12.2026):
- Lücken in den Flüssen geschlossen (im Spiel darf man diagonal zwischen zwei Wasserfeldern hindurch),
- zwei Brücken über die Salzach (Salzburg, Hallein),
- Süden dichter bewaldet, vor allem um den Zauberwald, mit schmalen Waldwegen,
- kein begehbares Feld ohne Zugang: zu jeder Lichtung ein Pfad (Erde), kleine Reste werden Wald,
- Insel im Königssee mit zwei Anlegern, feste Orte (Minen, Almen, Hochthron, Birnbaum).

Ausgabe: bgl-raster.json (Zeilen + Orte) und bgl-vorschau.png. Aufruf: python3 raster-bauen.py
Zeichen: . Wiese  , Acker/Erde  p Steig/Waldweg (Erde)  s Sand/Kies  * Schnee  % Moor  R Weg  B Brücke  = Pflaster  ~ Wasser  ^ Gebirge  W Wald
"""
import json, random, heapq, os
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(HIER, 'grobentwurf4.json')))
Z = {'grass': '.', 'dirt': ',', 'sand': 's', 'snow': '*', 'swamp': '%', 'road': 'R', 'bridge': 'B', 'steig': 'p', 'water': '~',
     'mount': '^', 'forest': 'W', 'pflaster': '='}
g = [[Z[c] for c in r] for r in d['g']]
H, W = len(g), len(g[0])
BEG = set('.,ps*%RB=')
D8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
D4 = D8[:4]
def inn(x, y): return 0 <= x < W and 0 <= y < H

STADT = [tuple(s) for s in d['stadt']]
ALM = [tuple(a) for a in d['alm']]
HT = tuple(d['hochthron'])
# Almen auf Wasser (Salet liegt am Obersee) auf das nächste begehbare Feld
def naechst(x, y):
    return min(((xx - x) ** 2 + (yy - y) ** 2, xx, yy) for yy in range(H) for xx in range(W) if Z.get(d['g'][yy][xx]) in set('.,ps*%'))[1:]
ALM = [(nm, x, y) if Z[d['g'][y][x]] in '.,ps*%' else (nm,) + naechst(x, y) for nm, x, y in ALM]

# 1. Flusslücken schließen (diagonal zwischen zwei Wasserfeldern hindurch), je ein Landfeld wird Wasser
for x, y in [(21, 7), (43, 12), (42, 23), (48, 29), (34, 44), (31, 52)]:
    assert g[y][x] in BEG, (x, y, g[y][x]); g[y][x] = '~'

# 2. Brücken drei Felder lang (Wunsch des Spielers, 22.12.2026: zwei Felder über einem ein Feld breiten Fluss sahen schief aus –
#    eine Hälfte lag an Land; mit drei Feldern reicht die Brücke von Ufer zu Ufer. Ein Feld nur für Anleger).
#    Salzachbrücken: Salzburg (Altstadt rechts der Salzach) und Hallein (Ostufer)
for x, y in [(39, 4), (40, 4), (47, 33), (48, 33)]:
    assert g[y][x] in '~=', (x, y, g[y][x]); g[y][x] = 'B'
BRUECKE3 = [(38, 4), (43, 22), (7, 22), (49, 33), (34, 45)]   # je Brücke das dritte Feld (wird ganz am Ende gesetzt, damit das Wegeglätten nichts verschiebt)
g[4][41] = '='                    # Brückenkopf in der Salzburger Altstadt rechts der Salzach
g[23][7] = '~'                    # Bad Reichenhall: einzelnes Brückenfeld neben der Brücke war Fluss
g[53][30] = '~'                   # einzelne Brücke über die Ache südlich von Berchtesgaden ohne Weg: weg

# 2b. Straßen: keine zwei nebeneinander. Unter Salzburg zweigt der Weg nach Hallein erst über Fürstenbrunn ab (die zweite Straße
#     daneben fällt weg); bei Berchtesgaden dünnt 2c den Klumpen aus.
def land(x, y):
    nb = [g[y + dy][x + dx] for dx, dy in D8 if inn(x + dx, y + dy) and g[y + dy][x + dx] in '.,s%']
    return max(set(nb), key=nb.count) if nb else '.'
for x, y in [(39, 7), (39, 8), (39, 9), (39, 10), (40, 10), (40, 11), (40, 12), (40, 13), (41, 14), (41, 15), (41, 16), (41, 17), (42, 17)]:
    assert g[y][x] == 'R', (x, y, g[y][x]); g[y][x] = land(x, y)
for x in range(38, 42):
    g[18][x] = 'R'

# 2c. Wege glätten: ein Wegfeld in einer Ecke (seine Wegnachbarn hängen auch ohne es zusammen) fällt weg – aus Treppen werden
#     Schrägen, aus Doppelstraßen eine. Städte, Brücken und Felder gerade vor einer Brücke bleiben.
ORTE = set((x, y) for _, x, y, _a in STADT)
def wegfeld(x, y): return inn(x, y) and g[y][x] in 'RB'
for runde in range(10):
    weg = 0
    for y in range(H):
        for x in range(W):
            if g[y][x] != 'R' or (x, y) in ORTE: continue
            if any(inn(x + dx, y + dy) and g[y + dy][x + dx] == 'B' for dx, dy in D4): continue
            nb = [(x + dx, y + dy) for dx, dy in D8 if wegfeld(x + dx, y + dy)]
            if len(nb) < 2: continue
            # zusammenhängend ohne dieses Feld?
            st = [nb[0]]; gs = {nb[0]}
            while st:
                a, b2 = st.pop()
                for q in nb:
                    if q not in gs and max(abs(q[0] - a), abs(q[1] - b2)) == 1: gs.add(q); st.append(q)
            if len(gs) == len(nb): g[y][x] = land(x, y); weg += 1
    if not weg: break

# 3. Insel im Königssee (Christlieger): drei Felder – Anleger, Landeplatz, Heiligtum
for x, y in [(27, 61), (28, 61)]:
    assert g[y][x] == '~'; g[y][x] = '.'
INSEL = [(27, 62), (27, 61), (28, 61)]

# 4. Süden dichter bewalden: geglättetes Rauschen, um den Zauberwald dichter
rnd = np.random.RandomState(17)
n = rnd.rand(H + 8, W + 8)
for _ in range(3):  # weichzeichnen → Flecken statt Pfeffer
    n = (n + np.roll(n, 1, 0) + np.roll(n, -1, 0) + np.roll(n, 1, 1) + np.roll(n, -1, 1)) / 5
n = n[4:-4, 4:-4]; n = (n - n.min()) / (n.max() - n.min())
frei = set()
for _, x, y, _a in STADT:
    for yy in range(y - 2, y + 3):
        for xx in range(x - 2, x + 3): frei.add((xx, yy))
for _, x, y in ALM + [('Hochthron',) + HT]:
    for dx, dy in D8 + [(0, 0)]: frei.add((x + dx, y + dy))
for p in INSEL: frei.add(p)
zw = next((x, y) for nm, x, y, _a in STADT if nm == 'Zauberwald')
for y in range(H):
    for x in range(W):
        if g[y][x] not in '.,' or (x, y) in frei: continue
        # nicht direkt an Wege, Steige, Brücken, Wasser (Ufer bleiben offen)
        if any(inn(x + dx, y + dy) and g[y + dy][x + dx] in 'RBp=~' for dx, dy in D4): continue
        dz = ((x - zw[0]) ** 2 + (y - zw[1]) ** 2) ** .5
        if y < 38 and dz > 12: continue
        schwelle = 0.22 if dz <= 10 else 0.42 if y >= 44 else 0.55
        if n[y][x] > schwelle: g[y][x] = 'W'

# 4b. Schmale Waldwege durch den Zauberwald (von Hand gelegt, 4er-Nachbarschaft, nur Wald wird Weg)
WALDWEGE = [
    [(8, 45), (12, 44), (15, 46), (19, 47)],            # vom Weg am Hochkalter quer durch den Wald nach Osten
    [(11, 52), (13, 53), (15, 54), (17, 56)],           # Zauberwald – Falzalm
    [(16, 46), (17, 49)],                               # Abzweig hinunter zum Weg
    [(4, 52), (6, 54), (9, 54)],                        # Hintersee-Seite
]
for weg in WALDWEGE:
    for (x0, y0), (x1, y1) in zip(weg, weg[1:]):
        x, y = x0, y0
        while (x, y) != (x1, y1):
            if g[y][x] == 'W': g[y][x] = 'p'
            if abs(x1 - x) >= abs(y1 - y): x += 1 if x1 > x else -1
            else: y += 1 if y1 > y else -1
        if g[y][x] == 'W': g[y][x] = 'p'

# 4c. Sand nur am Wasser (Regel des Spielers, sonst passt der Kampfhintergrund nicht): der Wimbach am Ostrand des Wimbachgries,
#     nur aus Wald/Fels, begehbare Felder bleiben
for x, y in [(16, 57), (16, 58), (15, 59), (14, 60), (14, 61), (13, 62)]:
    assert g[y][x] in 'W^', (x, y, g[y][x]); g[y][x] = '~'

# 4d. Südosten: Schneegrat über den Hohen Göll von der Ahornalm zur Priesbergalm und ein verschneiter Höhenweg übers Hagengebirge
#     hinüber zur Gotzenalm (Wunsch des Spielers: weniger leeres Gebirge); nur Fels/Wald wird Schnee
GRATE = [
    [(42, 52), (41, 54), (43, 56), (44, 58), (42, 60), (41, 61)],
    [(42, 62), (44, 64), (46, 67), (45, 71), (41, 72), (38, 69)],
]
for weg in GRATE:
    for (x0, y0), (x1, y1) in zip(weg, weg[1:]):
        x, y = x0, y0
        while (x, y) != (x1, y1):
            if g[y][x] in 'W^': g[y][x] = '*'
            if abs(x1 - x) >= abs(y1 - y): x += 1 if x1 > x else -1
            else: y += 1 if y1 > y else -1
        if g[y][x] in 'W^': g[y][x] = '*'
for cx, cy in [(46, 68), (43, 72)]:          # zwei kleine Schneefelder als Rastplatz
    for dx, dy in D8:
        if g[cy + dy][cx + dx] == '^': g[cy + dy][cx + dx] = '*'

# 5. Zusammenhang: Erreichbar von Bad Reichenhall (D8 wie im Spiel). Größere Reste bekommen einen schmalen Pfad (4er-Nachbarschaft,
#    durch Wald billig, durch Fels teuer), kleine Reste (< 4 Felder, ohne festen Ort) werden zugewachsen.
def komponenten():
    seen = {}; comps = []
    for y in range(H):
        for x in range(W):
            if g[y][x] in BEG and (x, y) not in seen:
                c = []; st = [(x, y)]; seen[(x, y)] = len(comps)
                while st:
                    a, b = st.pop(); c.append((a, b))
                    for dx, dy in D8:
                        q = (a + dx, b + dy)
                        if inn(*q) and q not in seen and g[q[1]][q[0]] in BEG: seen[q] = len(comps); st.append(q)
                comps.append(c)
    return seen, comps
FEST = set((x, y) for _, x, y, _a in STADT) | set((x, y) for _, x, y in ALM) | {HT}
def pfad(comp, haupt):
    """kürzester 4er-Pfad von comp zu haupt durch Wald (1) und Fels (4); Wasser nur über Insel-Anleger (nie)"""
    dist = {p: 0 for p in comp}; prev = {}; hp = [(0, p) for p in comp]; heapq.heapify(hp)
    while hp:
        dd, u = heapq.heappop(hp)
        if dd > dist[u]: continue
        if u in haupt:
            while u in prev:
                if g[u[1]][u[0]] in 'W^': g[u[1]][u[0]] = 'p'
                u = prev[u]
            return True
        for dx, dy in D4:
            v = (u[0] + dx, u[1] + dy)
            if not inn(*v): continue
            t = g[v[1]][v[0]]
            if t == '~': continue
            c = 1 if t == 'W' else 4 if t == '^' else 0.5
            if dd + c < dist.get(v, 1e9): dist[v] = dd + c; prev[v] = u; heapq.heappush(hp, (dd + c, v))
    return False
start = next((x, y) for nm, x, y, _a in STADT if nm == 'Bad Reichenhall')
for runde in range(40):
    seen, comps = komponenten()
    haupt = set(comps[seen[start]])
    rest = [c for i, c in enumerate(comps) if i != seen[start] and not (set(c) & set(INSEL))]
    if not rest: break
    rest.sort(key=len)
    c = rest[-1] if any(len(r) >= 4 or set(r) & FEST for r in rest) else rest[0]
    if len(c) < 4 and not set(c) & FEST:
        for x, y in c:  # zuwachsen lassen: Wald, wenn ringsum mehr Wald als Fels
            nb = [g[y + dy][x + dx] for dx, dy in D8 if inn(x + dx, y + dy)]
            g[y][x] = 'W' if nb.count('W') >= nb.count('^') else '^'
        continue
    big = [r for r in rest if len(r) >= 4 or set(r) & FEST]
    assert pfad(big[-1], haupt), big[-1][:3]
seen, comps = komponenten()
haupt = set(comps[seen[start]])
unerr = [p for c in comps for p in c if p not in haupt and p not in INSEL]
assert not unerr, unerr
for nm, x, y, _a in STADT: assert (x, y) in haupt, nm
for nm, x, y in ALM: assert (x, y) in haupt, nm

# 6. Feste Orte: Minen (nächstes freies begehbares Feld, nicht auf Weg/Brücke, Abstand zu allem), Anleger, Wahrzeichen
belegt = set(FEST) | set(INSEL)
def platz(tx, ty, r=6):
    best = None
    for y in range(ty - r, ty + r + 1):
        for x in range(tx - r, tx + r + 1):
            if not inn(x, y) or (x, y) not in haupt or g[y][x] in 'RB=': continue
            if any((x + dx, y + dy) in belegt for dx, dy in D8 + [(0, 0)]): continue
            if any(max(abs(x - sx), abs(y - sy)) <= 2 for _, sx, sy, _a in STADT): continue
            # rundherum genug Platz für eine Wache (mind. 5 begehbare Nachbarn)
            if sum(1 for dx, dy in D8 if inn(x + dx, y + dy) and g[y + dy][x + dx] in BEG) < 5: continue
            dd = (x - tx) ** 2 + (y - ty) ** 2
            if best is None or dd < best[0]: best = (dd, x, y)
    assert best, (tx, ty)
    belegt.add(best[1:]); return best[1:]
MINEN = [  # Name, Art, Ziel (Feld). Salz = Kristall (Bild „Salz“), wie die Saline Traunstein auf der großen Karte
    ('Alte Saline Reichenhall', 'crystal', (13, 20)), ('Salzbergwerk Dürrnberg', 'crystal', (43, 35)), ('Salzbergwerk Berchtesgaden', 'crystal', (34, 42)),
    ('Goldwäscher an der Salzach', 'gold', (41, 13)), ('Goldloch im Untersberg', 'gold', (24, 26)),
    ('Sägewerk Grödig', 'wood', (31, 12)), ('Sägewerk Bischofswiesen', 'wood', (18, 38)), ('Sägewerk Zauberwald', 'wood', (12, 49)),
    ('Marmorbruch Fürstenbrunn', 'ore', (31, 16)), ('Erzgrube Hallthurm', 'ore', (17, 31)), ('Eisenhammer Hintersee', 'ore', (6, 47)),
]
pl = [[nm, x, y, a] for nm, x, y, a in STADT]
pl += [[nm, x, y, 'alm'] for nm, x, y in ALM]
pl += [['Hochthron', HT[0], HT[1], 'aussicht']]
for nm, k, (tx, ty) in MINEN:
    x, y = platz(tx, ty); pl.append([nm, x, y, 'mine:' + k])
x, y = platz(26, 6, 3); pl.append(['Birnbaum am Walserfeld', x, y, 'birnbaum'])
x, y = platz(29, 40, 4); pl.append(['Wallfahrtskirche Maria Gern', x, y, 'kirche'])
pl.append(['Anleger Seelände', 25, 60, 'faehre']); assert g[60][25] == '.' and g[60][26] == '~'
pl.append(['Anleger Christlieger', 27, 62, 'faehre'])
pl.append(['Insel Christlieger', 28, 61, 'insel'])

for x, y in BRUECKE3:
    assert g[y][x] in 'R=s.,', (x, y, g[y][x]); g[y][x] = 'B'
# Brückenköpfe (Wunsch des Spielers, 22.12.2026): Ein Brückenfeld wird mit Wasser darunter gezeichnet – liegt es an Land, sah die Brücke ringsum „wässrig“ aus.
# Darum bleibt nur Brücke, was quer zur Brücke wirklich Wasser neben sich hat; die Enden an Land werden Weg (in der Stadt Pflaster), und das Feld dahinter
# wird Erde, falls dort noch kein Weg anschließt. Weg und Brücke werden als ein durchgehender Balken gezeichnet: Die Brücke wirkt weiter drei Felder lang.
_bk = [(x, y) for y in range(H) for x in range(W) if g[y][x] == 'B']
for x, y in _bk:
    quer = [(0, -1), (0, 1)] if any(inn(x + d, y) and (x + d, y) in _bk for d in (-1, 1)) else [(-1, 0), (1, 0)]
    if not any(inn(x + dx, y + dy) and g[y + dy][x + dx] == '~' for dx, dy in quer):
        if any(inn(x + dx, y + dy) and g[y + dy][x + dx] == '=' for dx, dy in D4): continue   # am Stadtpflaster bleibt das Feld Brücke: auf Pflaster wird kein Wegbalken gezeichnet, die Brücke wäre dort zu kurz (Spieler, 22.12.2026)
        g[y][x] = 'R'
for x, y in _bk:
    if g[y][x] != 'B': continue
    laengs = [(-1, 0), (1, 0)] if any(inn(x + d, y) and (x + d, y) in _bk for d in (-1, 1)) else [(0, -1), (0, 1)]
    for dx, dy in laengs:
        ex, ey = x + dx, y + dy
        while inn(ex, ey) and (ex, ey) in _bk and g[ey][ex] == 'B': ex += dx; ey += dy
        if inn(ex, ey) and g[ey][ex] in '.s': g[ey][ex] = ','
        elif not (inn(ex, ey) and g[ey][ex] in ',R=p'):      # geradeaus geht es nicht weiter (Wald, Fels, Kartenrand): der Weg knickt ab – dort Erde
            for px, py in ((ex + dy, ey + dx), (ex - dy, ey - dx)):
                if inn(px, py) and g[py][px] in '.s': g[py][px] = ','
rows = [''.join(r) for r in g]
_bs = set()
for y in range(H):
    for x in range(W):
        if g[y][x] == 'B' and (x, y) not in _bs:
            st, comp = [(x, y)], []
            while st:
                q = st.pop()
                if q in _bs: continue
                _bs.add(q); comp.append(q)
                st += [(q[0] + dx, q[1] + dy) for dx, dy in D8 if wegfeld(q[0] + dx, q[1] + dy) and g[q[1] + dy][q[0] + dx] == 'B']
            assert len(comp) >= 1, ('Brücke', sorted(comp))   # Länge über Wasser; mit den Brückenköpfen (Weg) wirkt jede drei Felder lang
sand_seen = set()
for y in range(H):
    for x in range(W):
        if g[y][x] == 's' and (x, y) not in sand_seen:
            c = []; st = [(x, y)]; sand_seen.add((x, y))
            while st:
                a, b = st.pop(); c.append((a, b))
                for dx, dy in D8:
                    q = (a + dx, b + dy)
                    if inn(*q) and q not in sand_seen and g[q[1]][q[0]] == 's': sand_seen.add(q); st.append(q)
            assert any(inn(a + dx, b + dy) and g[b + dy][a + dx] in '~B' for a, b in c for dx, dy in D8), ('Sand ohne Wasser', c[0])
json.dump({'rows': rows, 'pl': pl}, open(os.path.join(HIER, 'bgl-raster.json'), 'w'), ensure_ascii=False, indent=0)

# Kennzahlen und Vorschau
alle = ''.join(rows)
print('begehbar %.0f %%, Wald %.0f %%, Gebirge %.0f %%, Wasser %.0f %%' % tuple(100 * sum(alle.count(c) for c in s) / len(alle) for s in (BEG, 'W', '^', '~')))
print('Pfade/Steige (p):', alle.count('p'), ' Orte:', len(pl))
FARBE = {'.': (79, 143, 58), ',': (134, 104, 58), 'p': (150, 116, 66), 's': (205, 183, 110), '*': (219, 229, 236), '%': (74, 97, 80),
         'R': (190, 160, 100), 'B': (150, 95, 50), '=': (203, 189, 159), '~': (42, 90, 140), '^': (111, 102, 86), 'W': (35, 80, 32)}
S = 10
im = Image.new('RGB', (W * S, H * S))
px = im.load()
for y in range(H):
    for x in range(W):
        c = FARBE[g[y][x]]
        for a in range(S):
            for b in range(S): px[x * S + a, y * S + b] = c
from PIL import ImageDraw
dr = ImageDraw.Draw(im)
for nm, x, y, a in pl:
    col = {'salz': (255, 255, 255), 'elf': (120, 255, 200), 'dorf': (255, 220, 120), 'alm': (255, 140, 60)}.get(a, (255, 60, 60))
    dr.rectangle([x * S + 2, y * S + 2, x * S + S - 3, y * S + S - 3], fill=col, outline=(0, 0, 0))
im.save(os.path.join(HIER, 'bgl-vorschau.png'))

# Einsetzen ins Spiel: python3 raster-bauen.py --einsetzen (ersetzt Zeilen und Orte von BGL in heroes-of-chiemgau/index.html)
import sys, re
if '--einsetzen' in sys.argv:
    p = os.path.join(HIER, '..', '..', 'heroes-of-chiemgau', 'index.html'); s = open(p, encoding='utf-8').read()
    neu = 'const BGL={rows:[' + ',\n '.join(json.dumps(x) for x in rows) + '],\n pl:[' + ', '.join(json.dumps(q, ensure_ascii=False) for q in pl) + ']};'
    s2, k = re.subn(r'const BGL=\{rows:\[.*?\]\};', lambda m: neu, s, count=1, flags=re.S)
    assert k == 1; open(p, 'w', encoding='utf-8').write(s2); print('eingesetzt in', os.path.normpath(p))
