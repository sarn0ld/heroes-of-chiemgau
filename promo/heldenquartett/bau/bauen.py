#!/usr/bin/env python3
"""Heldenquartett bauen: setzt die Karten aus dem gemalten Rahmen, den Porträts
aus dem Spiel und den Werten in HELDEN und EINHEITEN zusammen.

Aufruf (aus dem Repo):  python3 promo/heldenquartett/bau/bauen.py
Die Karten landen eine Ebene höher in promo/heldenquartett/.
Schriften: Cinzel und Alegreya (SIL Open Font License), Ordner schrift/.
Beschreibung und „Im Spiel“-Zeile der Helden stammen aus index.html
(DEF_NAMES, TRAITS → helden.json), die Werte der Einheiten aus U (→ einheiten.json);
beide Dateien schreibt daten-holen.js neu.
"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HIER = os.path.dirname(os.path.abspath(__file__))
SPIEL = os.environ.get('SPIEL', os.path.join(HIER, '..', '..', '..', 'heroes-of-chiemgau'))
AUS = os.environ.get('AUS', os.path.join(HIER, '..'))
F = os.path.join(HIER, 'schrift')
W, H = 1024, 1536
# Innenfläche des Rahmens (Pergament), aus rahmen.png gemessen
IN = tuple(int(v) for v in os.environ.get('INNEN', '100,102,928,1436').split(','))

def font(name, size):
    return ImageFont.truetype(os.path.join(F, name + '.woff'), size)

GRUPPEN = {
    1: ('Axt & Schwert', (150, 44, 34)),
    2: ('Wald & Berg', (58, 110, 52)),
    3: ('Krone & Wappen', (38, 78, 150)),
    4: ('Zauber & Alchemie', (98, 58, 140)),
    5: ('Spuk & Sagen', (36, 112, 110)),
    6: ('Die Passwächter', (78, 100, 118)),
    7: ('Kleinvieh', (158, 110, 30)),
    8: ('Schwere Brocken', (64, 58, 70)),
}
WERTE = [('Stärke', 100, ''), ('Zauberkraft', 100, ''), ('Sturheit', 100, ''), ('Bierdurst', 10, ' Maß'), ('Tempo', 100, '')]
# Helden: Kennung, Name, Bild, [Stärke, Zauberkraft, Sturheit, Bierdurst, Tempo] – frei vergeben, lose nach den Eigenschaften im Spiel
HELDEN = [
    ('1A', 'Juli', 'juli', [88, 12, 80, 7, 55]),
    ('1B', 'Arne', 'arne', [82, 35, 70, 6, 60]),
    ('1C', 'Stefan', 'stefan', [95, 5, 85, 9, 65]),
    ('1D', 'Heinz vom Stein', 'heinz-vom-stein', [84, 8, 97, 10, 40]),
    ('2A', 'Julebär', 'julebaer', [60, 78, 66, 4, 78]),
    ('2B', 'Wildschütz Jennerwein', 'wildschuetz-jennerwein', [64, 10, 75, 6, 88]),
    ('2C', 'Sepp der Gamsjäger', 'sepp-der-gamsjaeger', [58, 30, 72, 0, 85]),
    ('2D', 'Sennerin von der Gwirchtalm', 'sennerin-von-der-gwirchtalm', [35, 80, 68, 3, 45]),
    ('3A', 'Herzog Tassilo', 'herzog-tassilo', [80, 15, 82, 5, 50]),
    ('3B', 'Märchenkönig Ludwig', 'maerchenkoenig-ludwig', [30, 55, 60, 2, 35]),
    ('3C', 'Sisi', 'sisi', [28, 74, 77, 1, 70]),
    ('3D', 'Graf vom Inn', 'graf-vom-inn', [78, 10, 65, 6, 72]),
    ('4A', 'David', 'david', [40, 92, 50, 5, 100]),
    ('4B', 'Die Salzgräfin', 'die-salzgraefin', [25, 88, 79, 2, 48]),
    ('4C', 'Paracelsus', 'paracelsus', [22, 90, 83, 1, 30]),
    ('4D', 'Der Abt von Seeon', 'der-abt-von-seeon', [30, 96, 90, 8, 38]),
    ('5A', 'Wolferl Mozart', 'wolferl-mozart', [70, 62, 45, 4, 80]),
    ('5B', 'Andreas Hofer', 'andreas-hofer', [76, 20, 94, 7, 74]),
]
# Einheiten: Kennung, Schlüssel in U, Zauberkraft, Bierdurst (beide frei vergeben), Beschreibung.
# Stärke, Sturheit und Tempo werden aus den echten Werten im Spiel berechnet (einheit_werte).
EINHEITEN = [
    ('5C', 'percht', 40, 3, 'die zottige Schreckgestalt der Rauhnächte mit Glocken und Rute'),
    ('5D', 'vened', 75, 1, 'der Schatzsucher aus dem Süden mit Bergspiegel, Spitzhacke und Goldsack'),
    ('6A', 'hb_riese', 10, 10, 'halb Fels, halb Moos – mit einem Fichtenstamm als Keule'),
    ('6B', 'hb_jagd', 85, 0, 'der Geisterjäger mit Hirschgeweih auf schwarzem Ross, mit Hunden und Raben'),
    ('6C', 'hb_drache', 55, 0, 'der türkisgrüne Wasserdrache aus dem Bergsee'),
    ('6D', 'hb_kaser', 70, 0, 'der knorrige Almgeist mit Käsekelle und grüner Laterne'),
    ('7A', 'spear', 0, 4, 'der brave Fußsoldat in Weiß-Blau mit Rautenschild'),
    ('7B', 'skel', 15, 0, 'das klapprige Gerippe mit rostigem Schwert'),
    ('7C', 'gob', 2, 5, 'der freche Grünling mit Speer und Flickenschild'),
    ('7D', 'wolpi', 20, 1, 'der Hase mit Rehgeweih, Entenflügeln und Fangzähnen'),
    ('8A', 'seraph', 90, 0, 'der sechsflügelige Himmelsbote mit Flammenschwert'),
    ('8B', 'dragon', 60, 0, 'das fliegende Drachengerippe mit grünem Leuchten'),
    ('8C', 'behe', 5, 6, 'das gehörnte Ungetüm mit Pranken wie Mühlsteine'),
    ('8D', 'tatzel', 35, 0, 'der Alpen-Lindwurm mit Katzenkopf und zwei Vorderbeinen'),
]
FRAKTION = {'kingdom': 'Königreich', 'covenant': 'Grabesbund', 'stronghold': 'Horde'}

def einheit_werte(u):
    """Stärke aus Angriff + mittlerem Schaden, Sturheit aus Verteidigung und Leben, Tempo aus dem Kampftempo."""
    st = min(99, round(12 * (u['att'] + (u['min'] + u['max']) / 2) ** .5))
    zaeh = min(99, round(100 * ((2 * u['def'] + u['hp']) / 350) ** .5))
    return st, zaeh, round(u['spd'] / 15 * 100)

def einheit_karte(e, U):
    kid, key, zauber, bier, desc = e
    u = U[key]; st, zaeh, tempo = einheit_werte(u)
    wo = 'Passwächter, Hinterm Berg' if u['boss'] else 'Hinterm Berg' if u['hb'] else FRAKTION.get(u['f'], 'wilde Kreatur')
    schaden = str(u['min']) if u['min'] == u['max'] else f"{u['min']}–{u['max']}"
    spiel = f"Im Spiel ({wo}): Angriff\u00a0{u['att']} · Verteidigung\u00a0{u['def']} · Schaden\u00a0{schaden} · Leben\u00a0{u['hp']} · Tempo\u00a0{u['spd']}"
    return (kid, u['n'], 'einheiten/' + key, [st, zauber, zaeh, bier, tempo], (desc, spiel))

def karten():
    U = json.load(open(os.path.join(HIER, 'einheiten.json'), encoding='utf8'))
    k = [(a, b, 'helden/' + c, d) for a, b, c, d in HELDEN] + [einheit_karte(e, U) for e in EINHEITEN]
    return sorted(k, key=lambda x: x[0])

BRAUN = (62, 40, 22)
GOLD = (232, 190, 96)

def slug(s):
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')):
        s = s.replace(a, b)
    return ''.join(c if c.isalnum() else '-' for c in s.lower()).strip('-').replace('--', '-')

def fit(d, text, name, size, maxw, minsize=20):
    while size > minsize and d.textlength(text, font=font(name, size)) > maxw:
        size -= 2
    return font(name, size)

def wrap(d, text, ft, maxw):
    out, cur = [], ''
    for w in text.split(' '):                     # geschützte Leerzeichen halten Wert und Bezeichnung zusammen
        t = (cur + ' ' + w).strip()
        if cur and d.textlength(t, font=ft) > maxw:
            out.append(cur); cur = w
        else:
            cur = t
    return out + [cur]

def radial(size, innen, aussen):
    """Hintergrund des Bildfensters: heller Kern, dunkler Rand."""
    w, h = size
    k = Image.radial_gradient('L').resize((int(w * 1.5), int(h * 1.7)))
    k = k.crop(((k.width - w) // 2, int(k.height * 0.16), (k.width - w) // 2 + w, int(k.height * 0.16) + h))
    return Image.composite(Image.new('RGB', size, aussen), Image.new('RGB', size, innen), k)

def mix(a, b, t):
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))

def karte(rahmen, helden, k):
    kid, name, bild, werte = k[:4]
    gname, farbe = GRUPPEN[int(kid[0])]
    if len(k) > 4:
        desc, spiel = k[4]
    else:
        desc, spiel = helden[name]['d'], ' · '.join(helden[name]['list'])
    im = rahmen.copy(); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = IN
    cx = (x0 + x1) // 2
    # Kopfzeile: Gruppe
    ft = font('cinzel-latin-700-normal', 34)
    d.text((cx, y0 + 40), gname.upper(), font=ft, fill=farbe, anchor='mm')
    tw = d.textlength(gname.upper(), font=ft)
    for s in (-1, 1):
        xa = cx + s * (tw / 2 + 24); xb = x0 + 150 if s < 0 else x1 - 40
        d.line((xa, y0 + 40, xb, y0 + 40), fill=mix(farbe, (255, 255, 255), .25), width=3)
    # Bildfenster
    px0, py0, px1, py1 = x0 + 34, y0 + 78, x1 - 34, y0 + 78 + 604
    bg = radial((px1 - px0, py1 - py0), mix(farbe, (255, 240, 200), .55), mix(farbe, (10, 8, 6), .72))
    p = Image.open(os.path.join(SPIEL, 'img', bild + '.webp')).convert('RGBA')
    box = p.getbbox(); p = p.crop(box)
    hero = bild.startswith('helden/')
    zh = (py1 - py0) - (6 if hero else 70)          # Helden bis zum Fensterrand, Figuren mit Luft
    f = min(zh / p.height, (px1 - px0 - (0 if hero else 80)) / p.width)
    p = p.resize((round(p.width * f), round(p.height * f)), Image.LANCZOS)
    # weicher Schatten hinter der Figur
    sch = Image.new('L', bg.size, 0)
    pos = ((bg.width - p.width) // 2, bg.height - p.height - (0 if hero else 46))
    sch.paste(p.getchannel('A'), (pos[0] + 10, pos[1] + 12))
    sch = sch.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .55))
    bg = Image.composite(Image.new('RGB', bg.size, (0, 0, 0)), bg, sch)
    bg.paste(p, pos, p)
    im.paste(bg, (px0, py0))
    d.rectangle((px0 - 4, py0 - 4, px1 + 3, py1 + 3), outline=BRAUN, width=4)
    d.rectangle((px0, py0, px1 - 1, py1 - 1), outline=GOLD, width=3)
    # Kennung
    r = 50; kx, ky = x0 + 70, y0 + 62
    d.ellipse((kx - r - 5, ky - r - 5, kx + r + 5, ky + r + 5), fill=BRAUN)
    d.ellipse((kx - r, ky - r, kx + r, ky + r), fill=farbe, outline=GOLD, width=4)
    d.text((kx, ky - 2), kid, font=font('cinzel-latin-900-normal', 44), fill=(255, 244, 214), anchor='mm')
    # Namensband über der Unterkante des Bildfensters
    by0, by1 = py1 - 52, py1 + 44
    d.rectangle((x0 + 14, by0, x1 - 14, by1), fill=mix(farbe, (0, 0, 0), .45), outline=GOLD, width=4)
    d.rectangle((x0 + 22, by0 + 8, x1 - 22, by1 - 8), outline=mix(GOLD, (0, 0, 0), .35), width=1)
    ft = fit(d, name.upper(), 'cinzel-latin-900-normal', 62, x1 - x0 - 90)
    d.text((cx + 2, (by0 + by1) // 2 + 2), name.upper(), font=ft, fill=(20, 12, 6), anchor='mm')
    d.text((cx, (by0 + by1) // 2), name.upper(), font=ft, fill=(255, 226, 150), anchor='mm')
    # Beschreibung
    ft = font('alegreya-latin-400-italic', 33)
    zl = wrap(d, desc, ft, x1 - x0 - 110)
    if len(zl) > 2:
        ft = font('alegreya-latin-400-italic', 29); zl = wrap(d, desc, ft, x1 - x0 - 90)
    y = by1 + 26 + (0 if len(zl) > 1 else 18)
    for z in zl:
        d.text((cx, y), z, font=ft, fill=BRAUN, anchor='mt'); y += ft.size + 4
    # Werte
    ty0 = by1 + 112; zh = 66
    fl, fw = font('alegreya-latin-700-normal', 40), font('alegreya-latin-900-normal', 46)
    lx, rx = x0 + 52, x1 - 52
    bx0, bx1 = lx + 250, rx - 170
    for i, ((lab, mx, einh), v) in enumerate(zip(WERTE, werte)):
        yy = ty0 + i * zh
        if i % 2 == 0:
            d.rounded_rectangle((lx - 18, yy + 4, rx + 18, yy + zh - 4), radius=12, fill=mix((244, 228, 190), farbe, .10))
        my = yy + zh // 2
        d.text((lx, my), lab, font=fl, fill=BRAUN, anchor='lm')
        d.rounded_rectangle((bx0, my - 9, bx1, my + 9), radius=9, fill=(214, 194, 152), outline=mix(BRAUN, (255, 255, 255), .3), width=1)
        bw = max(18, round((bx1 - bx0) * v / mx)) if v else 0
        if bw:
            d.rounded_rectangle((bx0, my - 9, bx0 + bw, my + 9), radius=9, fill=farbe)
        zf = mix(farbe, (0, 0, 0), .35); xe = rx
        if einh:
            fe = font('alegreya-latin-700-normal', 30)
            d.text((rx, my + 4), einh.strip(), font=fe, fill=zf, anchor='rm'); xe = rx - d.textlength(einh, font=fe) - 2
        d.text((xe, my), str(v), font=fw, fill=zf, anchor='rm', features=['lnum'])
    # Im Spiel
    fy = ty0 + 5 * zh + 12
    d.line((lx, fy, rx, fy), fill=mix(BRAUN, (255, 255, 255), .45), width=2)
    ft = font('alegreya-latin-400-normal', 29)
    spiel = spiel if spiel.startswith('Im Spiel') else 'Im Spiel: ' + spiel
    zl = wrap(d, spiel, ft, rx - lx)
    if len(zl) > 2:
        ft = font('alegreya-latin-400-normal', 26); zl = wrap(d, spiel, ft, rx - lx + 20)
    y = fy + 14
    for z in zl:
        d.text((cx, y), z, font=ft, fill=BRAUN, anchor='mt', features=['lnum']); y += ft.size + 3
    d.text((cx, y1 - 20), 'Heroes of Chiemgau · Heldenquartett', font=font('cinzel-latin-700-normal', 18), fill=mix(BRAUN, (255, 255, 255), .25), anchor='mm')
    return im

def main():
    rahmen = Image.open(os.path.join(HIER, 'rahmen.png')).convert('RGB').resize((W, H), Image.LANCZOS)
    helden = json.load(open(os.path.join(HIER, 'helden.json'), encoding='utf8'))
    import glob, re
    for f in glob.glob(os.path.join(AUS, '*.jpg')):            # alte Karten weg (Kennungen können sich ändern)
        if re.match(r'^[1-9][a-d]-', os.path.basename(f)):
            os.remove(f)
    alle = []
    for k in karten():
        im = karte(rahmen, helden, k); alle.append(im)
        im.save(os.path.join(AUS, f'{k[0].lower()}-{slug(k[1])}.jpg'), quality=90)
    # Übersicht aller Karten: je Zeile eine Gruppe
    s = 320; r = 14; n = (len(alle) + 3) // 4
    ub = Image.new('RGB', (4 * s + 5 * r, n * (s * 3 // 2) + (n + 1) * r), (40, 28, 18))
    for i, im in enumerate(alle):
        ub.paste(im.resize((s, s * 3 // 2), Image.LANCZOS), (r + (i % 4) * (s + r), r + (i // 4) * (s * 3 // 2 + r)))
    ub.save(os.path.join(AUS, 'uebersicht.jpg'), quality=86)
    print(len(alle), 'Karten')

if __name__ == '__main__':
    main()
