# Codex-Entwürfe einsammeln: Protokolle nach „NAME: PFAD“ durchsuchen, PNG wie im Spiel zuschneiden (512 px, WebP)
# und nach <repo>/entwuerfe/bergelfen/<gruppe>/ legen; dazu je Gruppe ein Übersichtsbild. Baut nichts ins Spiel ein.
# Aufruf: python3 sammeln.py   (beliebig oft; schon Umgewandeltes wird übersprungen)
import glob, os, re, sys
from PIL import Image, ImageDraw, ImageFont
H = os.environ.get('CODEX_H', '/tmp/claude-0/s/433661026353/scratchpad/codex'); REPO = '/home/user/heroes-of-chiemgau'; ZIEL = os.path.join(REPO, 'entwuerfe', 'bergelfen')
GRUPPE = {'n': 'erzaehlbilder', 'a': 'artefakte', 'e': 'einheiten', 's': 'einheiten', 'h': 'helden', 'o': 'orte', 'k': 'objekte', 'z': 'zauber', 'g': 'gebaeude'}
TITEL = {'einheiten': 'Bergelfen – Einheiten (Entwürfe)', 'helden': 'Bergelfen – Helden und Figuren (Entwürfe)', 'orte': 'Neue Orte (Entwürfe)',
         'objekte': 'Kartenobjekte (Entwürfe)', 'gebaeude': 'Bergelfen – Gebäude (Entwürfe)', 'zauber': 'Zaubersymbole (Entwürfe)'}
funde = {}
for log in sorted(glob.glob(os.path.join(H, 'logs', '*.log'))):
    g = GRUPPE.get(os.path.basename(log)[0], 'sonst'); t = open(log, encoding='utf-8', errors='replace').read()
    for n, p in re.findall(r'^[\s\-*`]*([a-z0-9_]+)`?\s*:\s*`?(/[^\s`]*generated_images[^\s`]*\.png)', t, re.M):
        if os.path.exists(p): funde[(g, n)] = p
neu = 0
for (g, n), p in sorted(funde.items()):
    out = os.path.join(ZIEL, g, n + '.webp'); os.makedirs(os.path.dirname(out), exist_ok=True)
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(p): continue
    im = Image.open(p).convert('RGBA'); im.putalpha(im.split()[3].point(lambda v: 0 if v < 12 else v)); a = im.split()[3]; w, h = a.size
    rand = [s for s, pts in (('links', [(0, y) for y in range(0, h, 2)]), ('rechts', [(w - 1, y) for y in range(0, h, 2)]), ('oben', [(x, 0) for x in range(0, w, 2)])) if sum(a.getpixel(q) > 40 for q in pts) > 3]
    if rand: print('WARNUNG', n, 'berührt den Bildrand:', ', '.join(rand))
    bb = a.point(lambda v: 255 if v > 40 else 0).getbbox()
    if not bb: print('LEER', n, p); continue
    im = im.crop(bb); s = min(512 / im.width, 506 / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    c = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); c.paste(im, ((512 - im.width) // 2, 506 - im.height if g == 'einheiten' else (512 - im.height) // 2), im)
    c.save(out + f'.{os.getpid()}.tmp', 'WEBP', quality=72 if g == 'orte' else 85, method=6); os.replace(out + f'.{os.getpid()}.tmp', out); neu += 1; print('neu:', g, n, 'undurchsichtig' if a.getextrema()[0] > 200 else '')
def font(px):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', px)
    except OSError: return ImageFont.load_default()
for g in sorted(set(k[0] for k in funde)):
    ds = sorted(glob.glob(os.path.join(ZIEL, g, '*.webp')))
    if not ds: continue
    S, SP = 420, 4 if len(ds) > 6 else 3; SP = min(SP, len(ds)); Z = (len(ds) + SP - 1) // SP
    b = Image.new('RGB', (SP * S, Z * (S + 46) + 70), (52, 56, 52)); d = ImageDraw.Draw(b)
    d.text((b.width // 2, 36), TITEL.get(g, g), font=font(34), fill=(255, 255, 255), anchor='mm')
    for i, f in enumerate(ds):
        x, y = (i % SP) * S, 70 + (i // SP) * (S + 46)
        try: a = Image.open(f).convert('RGBA')
        except Exception: print('unlesbar, wird neu erzeugt:', f); os.remove(f); continue
        a.thumbnail((S - 16, S - 16))
        b.paste(a, (x + (S - a.width) // 2, y + (S - a.height) // 2), a)
        d.text((x + S // 2, y + S + 20), os.path.basename(f)[:-5].replace('_', ' '), font=font(26), fill=(255, 236, 170), anchor='mm')
    b.save(os.path.join(ZIEL, f'uebersicht-{g}.jpg'), quality=86)
print(f'{len(funde)} Bilder gefunden, {neu} neu umgewandelt →', ZIEL)
