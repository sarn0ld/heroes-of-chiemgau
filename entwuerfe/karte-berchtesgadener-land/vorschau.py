# Zwei Planungsbilder: (1) Lage zum Chiemsee, (2) Gelände-Vorschau des Kartenrahmens bei zwei Berg-Höhengrenzen.
# Aufruf: python3 vorschau.py <ordner-für-bilder>
import math, os, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFont
import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HIER, 'kacheln'); os.makedirs(CACHE, exist_ok=True)
ZIEL = sys.argv[1]

def tx(lon, z): return (lon + 180) / 360 * 2 ** z
def ty(lat, z):
    r = math.radians(lat); return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z

def mosaik(art, z, n, s, w, o):
    """Kacheln laden und zusammensetzen; gibt Bild und Funktion (lat,lon)->Pixel zurück."""
    url = {'topo': 'https://a.tile.opentopomap.org/{z}/{x}/{y}.png', 'osm': 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
           'hoehe': 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'}[art]
    x0, x1, y0, y1 = int(tx(w, z)), int(tx(o, z)), int(ty(n, z)), int(ty(s, z))
    im = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            f = os.path.join(CACHE, f'{art}_{z}_{x}_{y}.png')
            if art == 'topo' and os.path.exists(os.path.join(CACHE, f'{z}_{x}_{y}.png')): f = os.path.join(CACHE, f'{z}_{x}_{y}.png')
            if not os.path.exists(f) or os.path.getsize(f) < 300:
                subprocess.run(['curl', '-s', '-m', '30', '-A', 'kartenskizze/1.0', '-o', f, url.format(z=z, x=x, y=y)], check=False); time.sleep(0.2)
            im.paste(Image.open(f).convert('RGB'), ((x - x0) * 256, (y - y0) * 256))
    return im, (lambda lat, lon: ((tx(lon, z) - x0) * 256, (ty(lat, z) - y0) * 256))

def font(px, fett=True):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans' + ('-Bold' if fett else '') + '.ttf', px)
    except OSError: return ImageFont.load_default()
def text(d, xy, t, px, farbe, rand=(255, 255, 255, 255), anker='mm', fett=True):
    d.text(xy, t, font=font(px, fett), fill=farbe, stroke_width=max(3, px // 7), stroke_fill=rand, anchor=anker)
def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * math.cos(math.radians((a[0] + b[0]) / 2)))

RAHMEN = dict(n=47.815, s=47.505, w=12.815, o=13.115)   # Ostrand etwas weiter als im ersten Bild: mit Hallein
CG = dict(n=48.22625, s=47.64, w=12.06, o=12.9271875)    # Chiemgau-Karte des Spiels

# ---------- Bild 1: Lage zum Chiemsee ----------
A = dict(n=48.02, s=47.46, w=12.24, o=13.19)
im, P = mosaik('topo', 10, **A)
l, o_ = map(int, P(A['n'], A['w'])); r, u_ = map(int, P(A['s'], A['o']))
im = im.crop((l, o_, r, u_)); SK = 3
im = im.resize((im.width * SK, im.height * SK), Image.LANCZOS)
def R(lat, lon):
    a, b = P(lat, lon); return ((a - l) * SK, (b - o_) * SK)
hell = Image.new('RGB', im.size, (255, 255, 255)); im = Image.blend(im, hell, 0.25)
d = ImageDraw.Draw(im, 'RGBA')
# Chiemgau-Karte des Spiels (blau) und neue Karte (rot)
a, b = R(min(CG['n'], A['n']), max(CG['w'], A['w'])); c, e = R(CG['s'], CG['o'])
d.rectangle((a - 20, b - 20, c, e), outline=(20, 70, 200, 255), width=9); d.rectangle((a - 20, b - 20, c, e), fill=(20, 70, 200, 22))
text(d, (a + 30, e - 40), 'Chiemgau-Karte im Spiel', 44, (20, 70, 200, 255), anker='ls')
a2, b2 = R(RAHMEN['n'], RAHMEN['w']); c2, e2 = R(RAHMEN['s'], RAHMEN['o'])
d.rectangle((a2, b2, c2, e2), outline=(200, 20, 20, 255), width=9); d.rectangle((a2, b2, c2, e2), fill=(200, 20, 20, 22))
text(d, ((a2 + c2) / 2, e2 + 44), 'neue Karte', 46, (200, 20, 20, 255))
ORTE = {'Chieming': (47.89, 12.548), 'Traunstein': (47.868, 12.643), 'Bad Reichenhall': (47.725, 12.877), 'Berchtesgaden': (47.631, 13.002),
        'Salzburg': (47.799, 13.045), 'Ruhpolding': (47.762, 12.645), 'Inzell': (47.762, 12.75), 'Prien': (47.856, 12.345), 'Siegsdorf': (47.823, 12.643)}
# Soleleitung Reichenhall – Inzell – Siegsdorf – Traunstein
sole = [(47.725, 12.877), (47.716, 12.82), (47.735, 12.775), (47.762, 12.75), (47.80, 12.70), (47.823, 12.643), (47.868, 12.643)]
pts = [R(*p) for p in sole]
for i in range(len(pts) - 1):
    (xa, ya), (xb, yb) = pts[i], pts[i + 1]; n = max(2, int(math.hypot(xb - xa, yb - ya) / 26))
    for k in range(0, n, 2):
        d.line((xa + (xb - xa) * k / n, ya + (yb - ya) * k / n, xa + (xb - xa) * (k + 1) / n, ya + (yb - ya) * (k + 1) / n), fill=(255, 255, 255, 255), width=14)
        d.line((xa + (xb - xa) * k / n, ya + (yb - ya) * k / n, xa + (xb - xa) * (k + 1) / n, ya + (yb - ya) * (k + 1) / n), fill=(120, 60, 160, 255), width=8)
text(d, R(47.800, 12.735), 'Soleleitung 1619', 36, (120, 60, 160, 255), anker='lm')
for n_, (la, lo) in ORTE.items():
    x, y = R(la, lo); d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(30, 30, 30, 255), outline=(255, 255, 255, 255), width=4)
    fern = n_ in ('Bad Reichenhall', 'Berchtesgaden', 'Salzburg')
    text(d, (x, y - 38), n_ + (f' · {km(ORTE["Chieming"], (la, lo)):.0f} km' if fern else ''), 36, (150, 0, 0, 255) if fern else (30, 30, 30, 255))
text(d, R(47.872, 12.44), 'CHIEMSEE', 50, (20, 60, 150, 255))
text(d, R(47.985, 12.60), 'rote Zahlen: Luftlinie vom Chiemsee (Chieming)', 34, (150, 0, 0, 255))
text(d, R(47.706, 12.985), 'Untersberg', 34, (90, 60, 0, 255))
text(d, (im.width - 14, im.height - 12), 'Kartendaten © OpenStreetMap-Mitwirkende, SRTM · Darstellung © OpenTopoMap (CC-BY-SA)', 24, (255, 255, 255, 255), rand=(0, 0, 0, 255), anker='rd', fett=False)
im.save(os.path.join(ZIEL, 'lage-zum-chiemsee.jpg'), quality=84)
print('Bild 1', im.size, 'Westrand neue Karte bis Chieming:', round(km((47.89, 12.548), (47.89, RAHMEN['w']))), 'km')

# ---------- Bild 2: Gelände-Vorschau ----------
GW, GH = 50, 77
hz, oz = 11, 12
him, HP = mosaik('hoehe', hz, **RAHMEN); oim, OP = mosaik('osm', oz, **RAHMEN)
ha = np.asarray(him).astype(np.float64); hoehe = ha[:, :, 0] * 256 + ha[:, :, 1] + ha[:, :, 2] / 256 - 32768
oa = np.asarray(oim).astype(np.int32)
def nah(c, tol): return (np.abs(oa - np.array(c)).sum(axis=2) <= tol)
wasser = nah((170, 211, 223), 18); wald = nah((173, 209, 158), 22) | nah((157, 202, 138), 22)
mittel = np.zeros((GH, GW)); spanne = np.zeros((GH, GW)); fw = np.zeros((GH, GW)); fwald = np.zeros((GH, GW))
for gy in range(GH):
    for gx in range(GW):
        la0 = RAHMEN['n'] - (RAHMEN['n'] - RAHMEN['s']) * gy / GH; la1 = RAHMEN['n'] - (RAHMEN['n'] - RAHMEN['s']) * (gy + 1) / GH
        lo0 = RAHMEN['w'] + (RAHMEN['o'] - RAHMEN['w']) * gx / GW; lo1 = RAHMEN['w'] + (RAHMEN['o'] - RAHMEN['w']) * (gx + 1) / GW
        xa, ya = HP(la0, lo0); xb, yb = HP(la1, lo1); z_ = hoehe[int(ya):max(int(yb), int(ya) + 1), int(xa):max(int(xb), int(xa) + 1)]
        mittel[gy, gx] = z_.mean(); spanne[gy, gx] = z_.max() - z_.min()
        xa, ya = OP(la0, lo0); xb, yb = OP(la1, lo1)
        fw[gy, gx] = wasser[int(ya):int(yb) + 1, int(xa):int(xb) + 1].mean(); fwald[gy, gx] = wald[int(ya):int(yb) + 1, int(xa):int(xb) + 1].mean()

FARBE = {'grass': (79, 143, 58), 'forest': (46, 94, 40), 'mount': (111, 102, 86), 'water': (42, 90, 140), 'snow': (219, 229, 236)}
STAEDTE = [('Salzburg', 47.799, 13.045, 'salz'), ('Bad Reichenhall', 47.725, 12.877, 'salz'), ('Hallein ?', 47.683, 13.097, 'salz'),
           ('Berchtesgaden', 47.631, 13.002, 'elf'), ('Zauberwald', 47.606, 12.870, 'elf'), ('Schöne Au', 47.592, 12.988, 'elf'),
           ('Bischofswiesen', 47.648, 12.957, 'dorf'), ('Marktschellenberg', 47.676, 13.045, 'dorf')]
SF = {'salz': (230, 230, 240), 'elf': (120, 230, 150), 'dorf': (240, 200, 110)}
def raster(T, wald_ab):
    g = np.full((GH, GW), 'grass', dtype=object)
    g[(fwald >= 0.6) & (spanne >= wald_ab)] = 'forest'
    g[(mittel >= T)] = 'mount'
    g[(mittel >= 2150)] = 'snow'
    g[fw >= 0.3] = 'water'
    # Ecke oben links bleibt Wald (Wunsch des Spielers)
    for gy in range(GH):
        for gx in range(GW):
            if gx + gy * 0.9 < 13 and g[gy, gx] == 'grass': g[gy, gx] = 'forest'
    return g
def bild(g, titel):
    K = 22; im = Image.new('RGB', (GW * K, GH * K + 150), (30, 30, 30)); d = ImageDraw.Draw(im, 'RGBA')
    for gy in range(GH):
        for gx in range(GW):
            d.rectangle((gx * K, 150 + gy * K, gx * K + K - 1, 150 + gy * K + K - 1), fill=FARBE[g[gy, gx]])
    frei = np.isin(g, ['grass']).mean() * 100; berg = np.isin(g, ['mount', 'snow']).mean() * 100; wd = (g == 'forest').mean() * 100
    text(d, (GW * K / 2, 44), titel, 40, (255, 255, 255, 255), rand=(0, 0, 0, 255))
    text(d, (GW * K / 2, 104), f'Wiese {frei:.0f} % · Wald {wd:.0f} % · Berg {berg:.0f} %', 34, (255, 235, 170, 255), rand=(0, 0, 0, 255))
    for n_, la, lo, art in STAEDTE:
        x = (lo - RAHMEN['w']) / (RAHMEN['o'] - RAHMEN['w']) * GW * K; y = 150 + (RAHMEN['n'] - la) / (RAHMEN['n'] - RAHMEN['s']) * GH * K
        d.ellipse((x - 13, y - 13, x + 13, y + 13), fill=SF[art] + (255,), outline=(0, 0, 0, 255), width=4)
        an = 'rm' if lo > 13.03 else 'lm'
        text(d, (x + (-20 if an == 'rm' else 20), y - 30), n_, 27, (255, 255, 255, 255), rand=(0, 0, 0, 255), anker=an)
    for n_, la, lo in (('Untersberg', 47.706, 12.985), ('Watzmann', 47.554, 12.922), ('Königssee', 47.555, 12.995), ('Walserfeld', 47.787, 12.975)):
        x = (lo - RAHMEN['w']) / (RAHMEN['o'] - RAHMEN['w']) * GW * K; y = 150 + (RAHMEN['n'] - la) / (RAHMEN['n'] - RAHMEN['s']) * GH * K
        text(d, (x, y), n_, 26, (255, 245, 200, 255), rand=(0, 0, 0, 255), fett=False)
    return im, frei
paare = [(1250, 110, 'Berge ab 1250 m'), (1600, 150, 'Berge ab 1600 m')]
teile = [bild(raster(T, w_), t) for T, w_, t in paare]
B = Image.new('RGB', (teile[0][0].width * 2 + 40, teile[0][0].height + 60), (30, 30, 30))
B.paste(teile[0][0], (0, 0)); B.paste(teile[1][0], (teile[0][0].width + 40, 0))
d = ImageDraw.Draw(B)
text(d, (B.width / 2, B.height - 30), 'Grobe Vorschau aus echten Höhendaten, 50 × 77 Felder – Wege, Flüsse und Feinschliff fehlen noch · Höhen: Mapzen/SRTM, Wald und Seen: © OpenStreetMap', 22, (220, 220, 220, 255), rand=(0, 0, 0, 255), fett=False)
B.save(os.path.join(ZIEL, 'gelaende-vorschau.jpg'), quality=86)
print('Bild 2', B.size, [round(t[1]) for t in teile], 'Höhe min/max', round(hoehe.min()), round(hoehe.max()))
