# Übersichtsbild für die Kampagnenplanung: echte Karte der Gegend (OpenTopoMap) mit vorgeschlagenem Kartenrahmen.
# Aufruf: python3 karte.py <ziel.png> [kapitel]
import math, os, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFont

Z = 12
ANSICHT = dict(n=47.862, s=47.452, w=12.735, o=13.165)   # was das Bild zeigt
RAHMEN = dict(n=47.815, s=47.505, w=12.815, o=13.090)    # vorgeschlagene Spielkarte
HIER = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HIER, 'kacheln')
os.makedirs(CACHE, exist_ok=True)

def tx(lon): return (lon + 180) / 360 * 2 ** Z
def ty(lat):
    r = math.radians(lat)
    return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** Z

x0, x1 = int(tx(ANSICHT['w'])), int(tx(ANSICHT['o']))
y0, y1 = int(ty(ANSICHT['n'])), int(ty(ANSICHT['s']))
bild = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
for x in range(x0, x1 + 1):
    for y in range(y0, y1 + 1):
        f = os.path.join(CACHE, f'{Z}_{x}_{y}.png')
        if not os.path.exists(f) or os.path.getsize(f) < 500:
            u = f'https://{"abc"[(x + y) % 3]}.tile.opentopomap.org/{Z}/{x}/{y}.png'
            subprocess.run(['curl', '-s', '-m', '30', '-A', 'kartenskizze/1.0', '-o', f, u], check=False)
            time.sleep(0.25)
        bild.paste(Image.open(f).convert('RGB'), ((x - x0) * 256, (y - y0) * 256))

def P(lat, lon): return ((tx(lon) - x0) * 256, (ty(lat) - y0) * 256)

# auf die Ansicht zuschneiden
l, o_ = P(ANSICHT['n'], ANSICHT['w']); r, u_ = P(ANSICHT['s'], ANSICHT['o'])
l, o_, r, u_ = int(l), int(o_), int(r), int(u_)
bild = bild.crop((l, o_, r, u_))
def Q(lat, lon):
    a, b = P(lat, lon); return (a - l, b - o_)
SK = 2  # doppelt so groß zeichnen, damit Schrift am Handy lesbar bleibt
bild = bild.resize((bild.width * SK, bild.height * SK), Image.LANCZOS)
def R(lat, lon):
    a, b = Q(lat, lon); return (a * SK, b * SK)

W, H = bild.size
rl, ro = R(RAHMEN['n'], RAHMEN['w']); rr, ru = R(RAHMEN['s'], RAHMEN['o'])
# außen abdunkeln (= wird abgeschnitten), innen leicht aufhellen
dunkel = Image.new('RGB', (W, H), (40, 30, 30)); maske = Image.new('L', (W, H), 150)
ImageDraw.Draw(maske).rectangle((rl, ro, rr, ru), fill=0)
bild = Image.composite(dunkel, bild, maske)
hell = Image.new('RGB', (W, H), (255, 255, 255)); m2 = Image.new('L', (W, H), 0)
ImageDraw.Draw(m2).rectangle((rl, ro, rr, ru), fill=70)
bild = Image.composite(hell, bild, m2)
d = ImageDraw.Draw(bild, 'RGBA')

def font(px, fett=True):
    for n in (['DejaVuSans-Bold.ttf'] if fett else ['DejaVuSans.ttf']) + ['DejaVuSans.ttf']:
        for ord_ in ('/usr/share/fonts/truetype/dejavu/', '/usr/share/fonts/dejavu/', ''):
            try: return ImageFont.truetype(ord_ + n, px)
            except OSError: pass
    return ImageFont.load_default()

def text(xy, t, px, farbe, rand=(255, 255, 255, 255), anker='mm', fett=True):
    d.text(xy, t, font=font(px, fett), fill=farbe, stroke_width=max(3, px // 7), stroke_fill=rand, anchor=anker)

KAP = len(sys.argv) > 2 and sys.argv[2] == 'kapitel'

# Rahmen
d.rectangle((rl, ro, rr, ru), outline=(200, 20, 20, 255), width=10)

STADT = [  # (Name, Breite, Länge, Versatz x, y, Anker)
 ('Salzburg', 47.799, 13.045, 0, -52, 'mm'),
 ('Grödig', 47.738, 13.037, 0, 50, 'mm'),
 ('Bad Reichenhall', 47.725, 12.877, 0, -52, 'mm'),
 ('Marktschellenberg', 47.676, 13.045, -10, 50, 'mm'),
 ('Bischofswiesen', 47.648, 12.957, -20, -50, 'mm'),
 ('Berchtesgaden', 47.631, 13.002, 30, 54, 'mm'),
 ('Ramsau', 47.607, 12.898, 0, -50, 'mm'),
 ('Schönau', 47.592, 12.988, 0, -50, 'mm'),
 ('Großgmain', 47.724, 12.910, 70, 50, 'mm'),
]
ORT = [
 ('Walserfeld · Birnbaum', 47.787, 12.975, 0, -40, 'mm'),
 ('UNTERSBERG', 47.706, 12.985, 0, -6, 'mm'),
 ('Hochthron (Kaiser)', 47.697, 12.990, 0, 46, 'mm'),
 ('Eishöhle', 47.713, 13.004, 60, -34, 'lm'),
 ('Fürstenbrunn (Marmor)', 47.742, 13.000, -30, -38, 'mm'),
 ('Alte Saline', 47.722, 12.879, -40, 44, 'mm'),
 ('Pass Hallthurm', 47.693, 12.930, -40, 40, 'rm'),
 ('Schlafende Hexe', 47.697, 12.905, -30, -40, 'mm'),
 ('Schwarzbachwacht', 47.640, 12.855, 0, -40, 'mm'),
 ('Zauberwald · Hintersee', 47.605, 12.858, 0, 54, 'mm'),
 ('Salzbergwerk', 47.638, 13.016, 40, -34, 'lm'),
 ('WATZMANN', 47.554, 12.922, 0, 0, 'mm'),
 ('St. Bartholomä', 47.546, 12.972, 40, 0, 'lm'),
 ('KÖNIGSSEE', 47.566, 12.978, 50, -10, 'lm'),
 ('Jenner', 47.578, 13.022, 28, 0, 'lm'),
 ('Hoher Göll', 47.594, 13.067, -10, 44, 'mm'),
 ('Hangender Stein', 47.706, 13.045, 40, 0, 'lm'),
 ('Wimbachklamm', 47.596, 12.915, 30, 12, 'lm'),
]
WEG = [  # außerhalb des Rahmens
 ('Freilassing', 47.840, 12.977), ('Hallein', 47.683, 13.118), ('Gaisberg', 47.805, 13.125),
 ('Thumsee', 47.717, 12.778), ('Reiteralpe', 47.640, 12.775), ('Funtensee', 47.478, 12.938),
 ('Steinernes Meer', 47.468, 12.99), ('Hochstaufen', 47.757, 12.770), ('Schneizlreuth', 47.688, 12.770),
 ('Hochkalter', 47.565, 12.776), ('Hagengebirge', 47.520, 13.125),
]

if not KAP:
    for n, la, lo, dx, dy, an in ORT:
        x, y = R(la, lo)
        gross = n.isupper()
        if not gross:
            d.regular_polygon((x, y, 15), 4, rotation=45, fill=(250, 200, 0, 255), outline=(60, 40, 0, 255), width=3)
        text((x + dx, y + dy), n, 46 if gross else 33, (70, 45, 0, 255) if not gross else (40, 40, 40, 255), anker=an)
    for n, la, lo, dx, dy, an in STADT:
        x, y = R(la, lo)
        d.ellipse((x - 20, y - 20, x + 20, y + 20), fill=(200, 20, 20, 255), outline=(255, 255, 255, 255), width=5)
        text((x + dx, y + dy), n, 42, (150, 0, 0, 255), anker=an)
    for n, la, lo in WEG:
        x, y = R(la, lo)
        text((x, y), n, 34, (255, 235, 200, 255), rand=(40, 20, 20, 255))
    text(((rl + rr) / 2, ro - 34), 'Vorschlag Kartenrahmen · etwa 46 × 77 Felder, hochkant', 38, (255, 255, 255, 255), rand=(160, 0, 0, 255))
    # Legende
    lx, ly = 24, H - 250
    d.rectangle((lx - 10, ly - 20, lx + 760, ly + 190), fill=(255, 255, 255, 235), outline=(0, 0, 0, 255), width=3)
    d.ellipse((lx + 6, ly, lx + 46, ly + 40), fill=(200, 20, 20, 255), outline=(255, 255, 255, 255), width=5)
    text((lx + 64, ly + 20), 'Stadt im Spiel (9)', 34, (150, 0, 0, 255), anker='lm')
    d.regular_polygon((lx + 26, ly + 76, 15), 4, rotation=45, fill=(250, 200, 0, 255), outline=(60, 40, 0, 255), width=3)
    text((lx + 64, ly + 76), 'Ort der Geschichte', 34, (70, 45, 0, 255), anker='lm')
    d.rectangle((lx + 6, ly + 112, lx + 46, ly + 152), fill=(60, 45, 45, 255))
    text((lx + 64, ly + 132), 'dunkel = abgeschnitten', 34, (40, 40, 40, 255), anker='lm')
else:
    KAPITEL = [  # (Titel, n, s, w, o, Farbe)
     ('I  Juli · Westseite', 47.775, 47.660, 12.830, 12.990, (200, 120, 0)),
     ('II  Bergelfen · Südseite', 47.720, 47.600, 12.905, 13.075, (0, 130, 60)),
     ('III  Wettstreit · zwei Pässe', 47.750, 47.590, 12.825, 13.020, (0, 110, 200)),
     ('IV  Sisi · Ostseite', 47.812, 47.650, 12.950, 13.082, (130, 40, 170)),
     ('V  David · Süden', 47.730, 47.508, 12.835, 13.080, (200, 30, 90)),
    ]
    for i, (t, n, s, w, o, c) in enumerate(KAPITEL):
        a, b = R(n, w); e, f = R(s, o)
        d.rectangle((a, b, e, f), outline=c + (255,), width=9)
        d.rectangle((a, b, e, f), fill=c + (28,))
        text((a + 16, b + 14 + (0 if i != 2 else 60)), t, 36, c + (255,), anker='la')
    for n, la, lo, dx, dy, an in STADT:
        x, y = R(la, lo)
        d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(200, 20, 20, 255), outline=(255, 255, 255, 255), width=4)
        text((x + dx * .7, y + dy * .7), n, 30, (150, 0, 0, 255), anker=an)
    text(R(47.706, 12.985), 'UNTERSBERG', 42, (40, 40, 40, 255))
    text(((rl + rr) / 2, ro - 34), 'VI  Finale: die ganze Karte', 40, (255, 255, 255, 255), rand=(160, 0, 0, 255))

text((W - 16, H - 16), 'Kartendaten © OpenStreetMap-Mitwirkende, SRTM · Darstellung © OpenTopoMap (CC-BY-SA)', 24, (255, 255, 255, 255), rand=(0, 0, 0, 255), anker='rd', fett=False)
bild.save(sys.argv[1], quality=84) if sys.argv[1].endswith('.jpg') else bild.save(sys.argv[1])
print(bild.size, 'Kacheln', (x1 - x0 + 1) * (y1 - y0 + 1))
