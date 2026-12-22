# Zweiter Grobentwurf der Karte „Berchtesgadener Land“ als Spielfeld-Raster (nur Planungsbild, kein Spielcode).
# Echte Höhen (Mapzen/SRTM) und Flächen (OpenStreetMap-Kacheln), dazu von Hand: Flüsse, Wege, Moor, Stadtboden, breiterer See.
# Aufruf: python3 entwurf.py <ziel.jpg>
import math, os, sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util
HIER = os.path.dirname(os.path.abspath(__file__)); CACHE = os.path.join(HIER, 'kacheln')

def tx(lon, z): return (lon + 180) / 360 * 2 ** z
def ty(lat, z):
    r = math.radians(lat); return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z
def mosaik(art, z, n, s, w, o):
    x0, x1, y0, y1 = int(tx(w, z)), int(tx(o, z)), int(ty(n, z)), int(ty(s, z))
    im = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            im.paste(Image.open(os.path.join(CACHE, f'{art}_{z}_{x}_{y}.png')).convert('RGB'), ((x - x0) * 256, (y - y0) * 256))
    return im, (lambda lat, lon: ((tx(lon, z) - x0) * 256, (ty(lat, z) - y0) * 256))
def font(px, fett=True):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans' + ('-Bold' if fett else '') + '.ttf', px)
    except OSError: return ImageFont.load_default()
def text(d, xy, t, px, farbe, rand=(0, 0, 0, 255), anker='mm', fett=True):
    d.text(xy, t, font=font(px, fett), fill=farbe, stroke_width=max(3, px // 7), stroke_fill=rand, anchor=anker)

R = dict(n=47.815, s=47.505, w=12.815, o=13.115); GW, GH = 50, 77
def zelle(lat, lon): return ((lon - R['w']) / (R['o'] - R['w']) * GW, (R['n'] - lat) / (R['n'] - R['s']) * GH)
def zi(lat, lon):
    x, y = zelle(lat, lon); return (min(GW - 1, max(0, int(x))), min(GH - 1, max(0, int(y))))

him, HP = mosaik('hoehe', 11, **R); oim, OP = mosaik('osm', 12, **R)
ha = np.asarray(him).astype(np.float64); hoehe = ha[:, :, 0] * 256 + ha[:, :, 1] + ha[:, :, 2] / 256 - 32768
oa = np.asarray(oim).astype(np.int32)
def nah(c, tol): return (np.abs(oa - np.array(c)).sum(axis=2) <= tol)
m_wasser = nah((170, 211, 223), 18); m_wald = nah((173, 209, 158), 22) | nah((157, 202, 138), 22)
m_acker = nah((238, 240, 213), 12); m_ort = nah((224, 223, 223), 9) | nah((242, 218, 217), 9) | nah((235, 219, 232), 9)
m_geroell = nah((238, 229, 220), 9)
mittel = np.zeros((GH, GW)); spanne = np.zeros((GH, GW)); f = {k: np.zeros((GH, GW)) for k in ('wasser', 'wald', 'acker', 'ort', 'geroell')}
for gy in range(GH):
    for gx in range(GW):
        la0 = R['n'] - (R['n'] - R['s']) * gy / GH; la1 = R['n'] - (R['n'] - R['s']) * (gy + 1) / GH
        lo0 = R['w'] + (R['o'] - R['w']) * gx / GW; lo1 = R['w'] + (R['o'] - R['w']) * (gx + 1) / GW
        xa, ya = HP(la0, lo0); xb, yb = HP(la1, lo1); z_ = hoehe[int(ya):max(int(yb), int(ya) + 1), int(xa):max(int(xb), int(xa) + 1)]
        mittel[gy, gx] = z_.mean(); spanne[gy, gx] = z_.max() - z_.min()
        xa, ya = OP(la0, lo0); xb, yb = OP(la1, lo1); sl = (slice(int(ya), int(yb) + 1), slice(int(xa), int(xb) + 1))
        for k, m in (('wasser', m_wasser), ('wald', m_wald), ('acker', m_acker), ('ort', m_ort), ('geroell', m_geroell)): f[k][gy, gx] = m[sl].mean()

def h01(x, y, s=0):  # fester „Zufall“ je Feld
    v = math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - math.floor(v)

g = np.full((GH, GW), 'grass', dtype=object)
# Äcker im Flachland (Erde), aufgelockert
for gy in range(GH):
    for gx in range(GW):
        if f['acker'][gy, gx] >= 0.30 and mittel[gy, gx] < 620 and h01(gx // 2, gy // 2, 1) < 0.62: g[gy, gx] = 'dirt'
for gy in range(GH):
    for gx in range(GW):
        if mittel[gy, gx] < 520 and spanne[gy, gx] < 45 and g[gy, gx] == 'grass':
            v = h01(gx // 2, (gy + gx // 5) // 2, 7)
            if v < 0.30: g[gy, gx] = 'dirt'
            elif v > 0.80: g[gy, gx] = 'forest'
# Wald: echte Waldflächen an Hängen, in der Ebene nur große Stücke (Auwald, Högl)
g[(f['wald'] >= 0.6) & (spanne >= 125)] = 'forest'
g[(f['wald'] >= 0.85) & (mittel < 560)] = 'forest'
# Berge: Mittelweg 1400 m, Untersberg bewusst größer (ab 1150 m)
berg = mittel >= 1400
for gy in range(GH):
    for gx in range(GW):
        la = R['n'] - (R['n'] - R['s']) * (gy + .5) / GH; lo = R['w'] + (R['o'] - R['w']) * (gx + .5) / GW
        if 47.668 <= la <= 47.748 and 12.925 <= lo <= 13.035 and mittel[gy, gx] >= 1050: berg[gy, gx] = True
for _ in range(2):   # Löcher und Zacken im Untersberg schließen
    b2 = berg.copy()
    for gy in range(1, GH - 1):
        for gx in range(1, GW - 1):
            la = R['n'] - (R['n'] - R['s']) * (gy + .5) / GH; lo = R['w'] + (R['o'] - R['w']) * (gx + .5) / GW
            if 47.668 <= la <= 47.748 and 12.925 <= lo <= 13.035:
                n4 = int(berg[gy - 1, gx]) + int(berg[gy + 1, gx]) + int(berg[gy, gx - 1]) + int(berg[gy, gx + 1])
                if n4 >= 3: b2[gy, gx] = True
                if n4 <= 1: b2[gy, gx] = False
    berg = b2
UB = berg.copy()
g[berg] = 'mount'; g[mittel >= 2150] = 'snow'
# Seen aus der Karte; Königssee und Hintersee von Hand geweitet
see = f['wasser'] >= 0.3
g[see] = 'water'
def im_see(gx, gy):
    la = R['n'] - (R['n'] - R['s']) * (gy + .5) / GH; lo = R['w'] + (R['o'] - R['w']) * (gx + .5) / GW
    return 47.505 <= la <= 47.60 and 12.94 <= lo <= 13.02
kern = [(gx, gy) for gy in range(GH) for gx in range(GW) if see[gy, gx] and im_see(gx, gy)]
for gx, gy in kern:
    for dx in (-2, -1, 1, 2):
        if 0 <= gx + dx < GW: g[gy, gx + dx] = 'water'
for la, lo in ((47.605, 12.853), (47.603, 12.858), (47.607, 12.848)): g[zi(la, lo)[1], zi(la, lo)[0]] = 'water'
ks = [(gx, gy) for gy in range(GH) for gx in range(GW) if g[gy, gx] == 'water' and im_see(gx, gy)]
# Ufer rund um den Königssee: Wiesen statt Fels, Wald gelichtet
for gy in range(GH):
    for gx in range(GW):
        if g[gy, gx] == 'water': continue
        e = min(max(abs(gx - a_), abs(gy - b_)) for a_, b_ in ks)
        if e <= 2 and g[gy, gx] in ('mount', 'snow'): g[gy, gx] = 'forest' if h01(gx, gy, 11) < 0.2 else 'grass'
        elif e <= 2 and g[gy, gx] == 'forest' and h01(gx, gy, 12) < 0.6: g[gy, gx] = 'grass'
def fleck(la, lo, rad, art='grass'):
    cx, cy = zelle(la, lo)
    for gy in range(GH):
        for gx in range(GW):
            if math.hypot(gx + .5 - cx, gy + .5 - cy) <= rad * (0.8 + 0.4 * h01(gx, gy, 21)) and g[gy, gx] != 'water': g[gy, gx] = art
ALM = [('Gotzenalm', 47.545, 13.043, 1.5), ('Königsbachalm', 47.577, 13.030, 1.3), ('Priesbergalm', 47.563, 13.062, 1.2), ('Kührointalm', 47.570, 12.945, 1.3),
       ('Falzalm', 47.582, 12.925, 1.1), ('Trischübel', 47.531, 12.905, 1.3), ('Salet', 47.519, 12.975, 1.3), ('Rossfeld', 47.626, 13.072, 1.5),
       ('Ahornalm', 47.607, 13.068, 1.1), ('Lattenalm', 47.692, 12.897, 1.3), ('Blaueisalm', 47.586, 12.868, 1.1), ('Reiteralm', 47.640, 12.826, 1.2)]
for n_, la, lo, rad in ALM: fleck(la, lo, rad)
fleck(47.705, 12.986, 1.25, 'snow')   # Hochthron: kleine Hochfläche oben auf dem Untersberg

def linie(pts):
    out = []
    for (a, b), (c, d_) in zip(pts, pts[1:]):
        (x0, y0), (x1, y1) = zelle(a, b), zelle(c, d_); n = max(1, int(math.hypot(x1 - x0, y1 - y0) * 6))
        for i in range(n + 1):
            p = (min(GW - 1, max(0, int(x0 + (x1 - x0) * i / n))), min(GH - 1, max(0, int(y0 + (y1 - y0) * i / n))))
            if not out or out[-1] != p: out.append(p)
    return out
FLUSS = {
 'Salzach': [(47.655, 13.108), (47.683, 13.106), (47.705, 13.100), (47.735, 13.086), (47.765, 13.072), (47.785, 13.060), (47.800, 13.050), (47.815, 13.034)],
 'Saalach': [(47.690, 12.815), (47.698, 12.835), (47.707, 12.853), (47.722, 12.866), (47.745, 12.884), (47.765, 12.904), (47.785, 12.935), (47.800, 12.958), (47.815, 12.972)],
 'Berchtesgadener Ache': [(47.631, 13.011), (47.655, 13.039), (47.676, 13.058), (47.706, 13.059), (47.725, 13.068), (47.741, 13.084)],
 'Königsseer Ache': [(47.592, 12.992), (47.610, 13.004), (47.631, 13.011)],
}
flussfeld = set()
for n_, pts in FLUSS.items():
    for p in linie(pts): flussfeld.add(p); g[p[1], p[0]] = 'water'
# Sand und Kies an den Ufern von Salzach und Saalach (abschnittsweise), Wimbachgries
for n_ in ('Salzach', 'Saalach'):
    for (x, y) in linie(FLUSS[n_]):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = x + dx, y + dy
            if 0 <= a < GW and 0 <= b < GH and g[b, a] in ('grass', 'dirt', 'forest') and h01(a // 3, b // 3, 5) < 0.55: g[b, a] = 'sand'
for (x, y) in linie([(47.548, 12.872), (47.570, 12.890), (47.592, 12.910)]):
    for dx in (0, 1):
        if x + dx < GW and g[y, x + dx] != 'water': g[y, x + dx] = 'sand'
# Moore: Leopoldskroner Moos und Untersberger Moor (zwischen Salzburg und Untersberg)
for la, lo, rad in ((47.772, 13.012, 2.6), (47.754, 12.995, 1.7), (47.800, 12.925, 1.5)):
    cx, cy = zelle(la, lo)
    for gy in range(GH):
        for gx in range(GW):
            if math.hypot(gx + .5 - cx, (gy + .5 - cy)) <= rad * (0.75 + 0.5 * h01(gx, gy, 9)) and g[gy, gx] in ('grass', 'dirt'): g[gy, gx] = 'swamp'
# Lichtungen im Wald
for gy in range(GH):
    for gx in range(GW):
        if g[gy, gx] == 'forest' and ((h01(gx // 2, gy // 2, 31) < 0.27 and h01(gx, gy, 32) < 0.8) or h01(gx // 3, gy // 3, 33) < 0.07): g[gy, gx] = 'grass'
for gy in range(GH):
    for gx in range(GW):
        la = R['n'] - (R['n'] - R['s']) * (gy + .5) / GH; lo = R['w'] + (R['o'] - R['w']) * (gx + .5) / GW
        if 47.640 <= la <= 47.664 and lo >= 13.052 and g[gy, gx] not in ('water',): g[gy, gx] = 'mount' if h01(gx, gy, 41) < 0.4 else 'forest'
for gy in range(GH):
    for gx in range(GW):
        la = R['n'] - (R['n'] - R['s']) * (gy + .5) / GH
        lo = R['w'] + (R['o'] - R['w']) * (gx + .5) / GW; kamm = 47.636 <= la <= 47.668 and lo >= 13.048   # Grenzkamm vor Hallein bleibt zu
        if la < 47.672 and not kamm and g[gy, gx] == 'forest' and mittel[gy, gx] < 1150 and h01(gx // 2, gy // 2, 51) < 0.62: g[gy, gx] = 'grass'
        if la > 47.745 and g[gy, gx] in ('grass', 'dirt') and h01(gx // 3, gy // 2, 52) < 0.17: g[gy, gx] = 'forest'
# Schöne Au: am Westufer des Sees, etwas südlicher als in Wirklichkeit
zy = min(gy for gx, gy in ks) + 2; wx = min(gx for gx, gy in ks if gy == zy)
SA = (R['n'] - (R['n'] - R['s']) * (zy + .5) / GH, R['w'] + (R['o'] - R['w']) * (wx - 1.5) / GW)
# Stadtboden um die Salzstädte, Erde um die Dörfer, Lichtung um die Elfenorte
STADT = [('Salzburg', 47.799, 13.043, 'salz', 3.2), ('Bad Reichenhall', 47.725, 12.879, 'salz', 2.4), ('Hallein', 47.683, 13.090, 'salz', 2.0),
         ('Berchtesgaden', 47.631, 13.000, 'elf', 1.6), ('Zauberwald', 47.606, 12.872, 'elf', 1.3), ('Schöne Au', SA[0], SA[1], 'elf', 1.4),
         ('Bischofswiesen', 47.6705, 12.9455, 'dorf', 1.5), ('Marktschellenberg', 47.7025, 13.046, 'dorf', 1.4)]
for n_, la, lo, art, rad in STADT:
    cx, cy = zelle(la, lo)
    for gy in range(GH):
        for gx in range(GW):
            e = math.hypot(gx + .5 - cx, gy + .5 - cy)
            if e <= rad * (0.8 + 0.4 * h01(gx, gy, 3)) and g[gy, gx] != 'water':
                g[gy, gx] = {'salz': 'pflaster', 'dorf': 'dirt', 'elf': 'grass'}[art]
# Wege entlang der echten Straßen; wo ein Weg Wasser trifft: Brücke
WEG = [
 [(47.799, 13.043), (47.770, 13.044), (47.738, 13.040), (47.706, 13.046), (47.7025, 13.046), (47.676, 13.046), (47.655, 13.026), (47.631, 13.000)],  # Salzburg – Grödig – Marktschellenberg – Berchtesgaden
 [(47.725, 12.879), (47.712, 12.905), (47.693, 12.930), (47.6705, 12.9455), (47.648, 12.957), (47.637, 12.982), (47.631, 13.000)],                    # Reichenhall – Hallthurm – Bischofswiesen – Berchtesgaden
 [(47.725, 12.879), (47.705, 12.873), (47.688, 12.853), (47.665, 12.842), (47.640, 12.855), (47.622, 12.868), (47.606, 12.872), (47.612, 12.920), (47.622, 12.960), (47.631, 13.000)],
 [(47.725, 12.879), (47.742, 12.902), (47.757, 12.927), (47.772, 12.952), (47.786, 12.978), (47.795, 13.010), (47.799, 13.043)],                    # Reichenhall – Walserfeld – Salzburg
 [(47.631, 13.000), (47.614, 12.982), (47.600, 12.962), SA],                                                                                       # Berchtesgaden – Schöne Au
 [(47.799, 13.043), (47.772, 13.056), (47.750, 13.064), (47.722, 13.078), (47.700, 13.088), (47.683, 13.090)],                                      # Salzburg – Hallein (einzige Brücke über die Ache)
 [(47.725, 12.879), (47.722, 12.858), (47.716, 12.835), (47.716, 12.815)],                                                                         # Reichenhall – nach Inzell und Ruhpolding
 [(47.738, 13.040), (47.743, 13.002)],                                                                                                             # Grödig – Fürstenbrunn (Marmorbruch)
]
for pts in WEG:
    for (x, y) in linie(pts):
        if g[y, x] == 'pflaster': continue
        g[y, x] = 'bridge' if (x, y) in flussfeld or g[y, x] == 'water' else 'road'
# Steige: schmale Pfade durchs Gebirge (vier auf den Untersberg, dazu Almwege im Süden)
STEIG = [
 [(47.743, 13.002), (47.726, 12.996), (47.705, 12.986)],                                  # Untersberg von Norden (Fürstenbrunn)
 [(47.7025, 13.046), (47.708, 13.022), (47.706, 13.000), (47.705, 12.986)],               # von Osten (Marktschellenberg, an der Eishöhle vorbei)
 [(47.648, 12.957), (47.660, 12.985), (47.682, 12.990), (47.705, 12.986)],                # von Süden (Berchtesgadener Seite)
 [(47.693, 12.930), (47.702, 12.957), (47.705, 12.986)],                                  # von Westen (Hallthurm)
 [(47.693, 12.930), (47.692, 12.897)],                                                    # Hallthurm – Lattenalm (Schlafende Hexe)
 [(47.600, 12.962), (47.600, 13.002), (47.577, 13.030)],                                  # Seelände – Königsbachalm (Jenner)
 [(47.577, 13.030), (47.563, 13.062)],                                                    # Königsbachalm – Priesbergalm
 [(47.577, 13.030), (47.560, 13.030), (47.545, 13.043)],                                  # Königsbachalm – Gotzenalm
 [(47.545, 13.043), (47.530, 13.020), (47.519, 12.975)],                                  # Gotzenalm – Salet (am Obersee)
 [SA, (47.570, 12.945), (47.548, 12.955)],                                                # Schöne Au – Kühroint – St. Bartholomä
 [(47.570, 12.945), (47.582, 12.925)],                                                    # Kühroint – Falzalm (unterm Watzmann)
 [(47.592, 12.910), (47.570, 12.890), (47.548, 12.872), (47.531, 12.905), (47.540, 12.940), (47.548, 12.955)],  # Wimbachgries – Trischübel – St. Bartholomä
 [(47.606, 12.872), (47.586, 12.868)],                                                    # Zauberwald – Blaueisalm
 [(47.640, 12.855), (47.640, 12.826)],                                                    # Schwarzbachwacht – Reiteralm
 [(47.631, 13.000), (47.630, 13.040), (47.626, 13.072)],                                  # Berchtesgaden – Rossfeld
 [(47.626, 13.072), (47.607, 13.068)],                                                    # Rossfeld – Ahornalm (unterm Hohen Göll)
]
for pts in STEIG:
    for (x, y) in linie(pts):
        if (x, y) in flussfeld: g[y, x] = 'bridge'
        elif g[y, x] in ('mount', 'snow', 'forest', 'grass', 'dirt', 'sand'): g[y, x] = 'steig' if g[y, x] in ('mount', 'snow', 'forest') else g[y, x]
# Insel im Königssee (Christlieger): ein Feld, ringsum Wasser
ziel = (sum(gx for gx, gy in ks if gy == zy + 2) / max(1, sum(1 for gx, gy in ks if gy == zy + 2)) + .5, zy + 2.5); best = None
for gx, gy in ks:
    if all(0 <= gx + a_ < GW and 0 <= gy + b_ < GH and g[gy + b_, gx + a_] == 'water' for a_ in (-1, 0, 1) for b_ in (-1, 0, 1)):
        e = math.hypot(gx + .5 - ziel[0], gy + .5 - ziel[1])
        if best is None or e < best[0]: best = (e, gx, gy)
if best: g[best[2], best[1]] = 'grass'
INSEL = (R['n'] - (R['n'] - R['s']) * (best[2] + .5) / GH, R['w'] + (R['o'] - R['w']) * (best[1] + .5) / GW) if best else (47.57, 12.99)
# Ecke oben links bleibt Wald
for gy in range(GH):
    for gx in range(GW):
        if gx + gy * 0.9 < 12 and g[gy, gx] in ('grass', 'dirt'): g[gy, gx] = 'forest'

FARBE = {'grass': (79, 143, 58), 'dirt': (134, 104, 58), 'sand': (216, 184, 120), 'snow': (219, 229, 236), 'swamp': (74, 97, 80), 'road': (196, 164, 104),
         'bridge': (150, 95, 50), 'steig': (150, 116, 66), 'water': (42, 90, 140), 'mount': (111, 102, 86), 'forest': (46, 94, 40), 'pflaster': (203, 189, 159)}
NAME = {'grass': 'Wiese', 'dirt': 'Erde/Äcker', 'sand': 'Sand, Kies', 'snow': 'Schnee', 'swamp': 'Moor', 'road': 'Weg', 'bridge': 'Brücke', 'steig': 'Steig (Erde)', 'water': 'Wasser',
        'mount': 'Gebirge', 'forest': 'Wald', 'pflaster': 'Stadtboden'}
K = 30; RAND = 470; im = Image.new('RGB', (GW * K + RAND, GH * K + 110), (28, 28, 28)); d = ImageDraw.Draw(im, 'RGBA'); OY = 80
for gy in range(GH):
    for gx in range(GW):
        c = FARBE[g[gy, gx]]; v = int((h01(gx, gy, 2) - .5) * 14); c = tuple(max(0, min(255, k + v)) for k in c)
        d.rectangle((gx * K, OY + gy * K, gx * K + K - 1, OY + gy * K + K - 1), fill=c)
def pix(la, lo):
    x, y = zelle(la, lo); return (x * K, OY + y * K)
SF = {'salz': (240, 240, 250), 'elf': (120, 235, 150), 'dorf': (245, 205, 110)}
VERS = {'Salzburg': (-22, -30, 'rm'), 'Hallein': (-22, -30, 'rm'), 'Marktschellenberg': (-24, 34, 'rm'), 'Berchtesgaden': (22, 30, 'lm'), 'Schöne Au': (-24, -6, 'rm'), 'Bischofswiesen': (24, -6, 'lm')}
for n_, la, lo, art, rad in STADT:
    x, y = pix(la, lo); d.ellipse((x - 17, y - 17, x + 17, y + 17), fill=SF[art] + (255,), outline=(0, 0, 0, 255), width=5)
    dx, dy, an = VERS.get(n_, (22, -30, 'lm')); text(d, (x + dx, y + dy), n_, 34, (255, 255, 255, 255), anker=an)
for n_, la, lo, an in (('Untersberg', 47.722, 12.950, 'mm'), ('Watzmann', 47.554, 12.918, 'mm'), ('Königssee', 47.534, 12.978, 'mm'), ('Walserfeld', 47.789, 12.975, 'mm'),
                       ('Hallthurm', 47.693, 12.922, 'rm'), ('Hochthron', 47.712, 12.986, 'mm'), ('Insel', INSEL[0], INSEL[1] + 0.030, 'lm'), ('Priesbergalm', 47.571, 13.070, 'mm'), ('Falzalm', 47.589, 12.918, 'mm'), ('Blaueisalm', 47.579, 12.862, 'mm'), ('Reiteralm', 47.647, 12.832, 'mm'), ('Lattenalm', 47.699, 12.893, 'mm'), ('Gotzenalm', 47.538, 13.050, 'mm'), ('St. Bartholomä', 47.546, 12.945, 'rm'), ('Wimbachgries', 47.565, 12.872, 'rm'), ('einzige Brücke\nnach Hallein', 47.722, 13.064, 'rm'), ('Marmorbruch', 47.748, 13.000, 'mm'), ('Rossfeld', 47.622, 13.078, 'mm'), ('Schwarzbachwacht', 47.640, 12.862, 'lm'), ('Salzach', 47.752, 13.096, 'lm'), ('Saalach', 47.772, 12.898, 'rm'),
                       ('Hintersee', 47.598, 12.840, 'lm'), ('Moor', 47.772, 13.012, 'mm'), ('nach Inzell,\nRuhpolding', 47.716, 12.820, 'lm')):
    text(d, pix(la, lo), n_, 27, (255, 245, 200, 255), anker=an, fett=False)
text(d, (16, 40), 'Grobentwurf 4 · 50 × 77 Felder · Steige zu Almen, Untersberg geschlossener, mehr Lichtungen', 30, (255, 255, 255, 255), anker='lm')
# Legende mit Anteilen
lx, ly = GW * K + 30, OY + 20
text(d, (lx, ly), 'Gelände', 34, (255, 255, 255, 255), anker='lm'); ly += 56
for k in ('grass', 'dirt', 'forest', 'mount', 'snow', 'water', 'sand', 'swamp', 'pflaster', 'road', 'steig'):
    d.rectangle((lx, ly - 18, lx + 36, ly + 18), fill=FARBE[k], outline=(0, 0, 0, 255), width=2)
    text(d, (lx + 52, ly), f"{NAME[k]}  {(g == k).mean() * 100:.0f} %", 28, (235, 235, 235, 255), anker='lm', fett=False); ly += 52
ly += 30; text(d, (lx, ly), 'Orte', 34, (255, 255, 255, 255), anker='lm'); ly += 56
for art, t in (('salz', 'Salzstadt'), ('elf', 'Elfenort'), ('dorf', 'Bauerndorf')):
    d.ellipse((lx + 2, ly - 16, lx + 34, ly + 16), fill=SF[art] + (255,), outline=(0, 0, 0, 255), width=4); text(d, (lx + 52, ly), t, 28, (235, 235, 235, 255), anker='lm', fett=False); ly += 52
import heapq
KOST = {'grass': 100, 'dirt': 100, 'sand': 150, 'snow': 150, 'swamp': 175, 'road': 70, 'bridge': 70, 'pflaster': 100, 'steig': 100}
def wege(starts):
    D = {}; q = [(0, x, y) for x, y in starts]
    for _, x, y in q: D[(x, y)] = 0
    heapq.heapify(q)
    while q:
        d_, x, y = heapq.heappop(q)
        if d_ > D.get((x, y), 1e18): continue
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                a_, b_ = x + dx, y + dy
                if (dx or dy) and 0 <= a_ < GW and 0 <= b_ < GH and g[b_, a_] in KOST:
                    nd = d_ + KOST[g[b_, a_]] * (1.414 if dx and dy else 1)
                    if nd < D.get((a_, b_), 1e18): D[(a_, b_)] = nd; heapq.heappush(q, (nd, a_, b_))
    return D
ORT = {n_: zi(la, lo) for n_, la, lo, art, rad in STADT}; ORT['Hochthron'] = zi(47.705, 12.986)
DS = wege([ORT[n_] for n_ in ('Salzburg', 'Bad Reichenhall', 'Hallein')]); DE = wege([ORT[n_] for n_ in ('Berchtesgaden', 'Zauberwald', 'Schöne Au')])
frei = [(x, y) for y in range(GH) for x in range(GW) if g[y, x] in KOST]
salz = sum(1 for p in frei if p in DS and DS[p] < DE.get(p, 1e18)); elf = sum(1 for p in frei if p in DE and DE[p] < DS.get(p, 1e18))
insel = sum(1 for p in frei if p not in DS and p not in DE)
print('Gebiet Salz', salz, 'Elfen', elf, 'unerreichbar', insel, 'von', len(frei))
for a_, b_ in (('Bad Reichenhall', 'Bischofswiesen'), ('Berchtesgaden', 'Bischofswiesen'), ('Salzburg', 'Marktschellenberg'), ('Berchtesgaden', 'Marktschellenberg'),
               ('Salzburg', 'Berchtesgaden'), ('Bad Reichenhall', 'Berchtesgaden'), ('Hallein', 'Salzburg'), ('Hallein', 'Berchtesgaden'), ('Bad Reichenhall', 'Salzburg'),
               ('Zauberwald', 'Berchtesgaden'), ('Schöne Au', 'Berchtesgaden'), ('Zauberwald', 'Bad Reichenhall'),
               ('Salzburg', 'Hochthron'), ('Bad Reichenhall', 'Hochthron'), ('Hallein', 'Hochthron'), ('Berchtesgaden', 'Hochthron')):
    D = wege([ORT[a_]]); print(f'  {a_} – {b_}: {D.get(ORT[b_], float("nan")) / 1500:.1f} Tage')
begehbar = np.isin(g, ['grass', 'dirt', 'sand', 'snow', 'swamp', 'road', 'bridge', 'pflaster', 'steig']).mean() * 100
ly += 30; text(d, (lx, ly), f'begehbar: {begehbar:.0f} %', 32, (255, 235, 170, 255), anker='lm')
ly += 60; text(d, (lx, ly), 'näher an …', 28, (235, 235, 235, 255), anker='lm', fett=False)
ly += 46; text(d, (lx, ly), f'Salzstädten: {salz} Felder', 28, (240, 240, 250, 255), anker='lm', fett=False)
ly += 46; text(d, (lx, ly), f'Elfenorten: {elf} Felder', 28, (120, 235, 150, 255), anker='lm', fett=False)
text(d, (im.width / 2, im.height - 16), 'Planungsbild, noch keine Spielkarte · Höhen: Mapzen/SRTM · Flächen: © OpenStreetMap-Mitwirkende', 22, (210, 210, 210, 255), fett=False)
im.save(sys.argv[1], quality=88)
print(im.size, 'begehbar', round(begehbar), {k: round((g == k).mean() * 100) for k in FARBE})
