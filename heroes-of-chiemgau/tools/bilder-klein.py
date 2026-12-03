# Verkleinerte Fassungen (höchstens 256 px) aller Bilder anlegen, die das Spiel als Symbol oder auf der Karte zeichnet.
# Das Spiel lädt dafür img/klein/<ordner>/<name>.webp statt des 512-px-Originals: ein Viertel der Pixel,
# also deutlich schnelleres Dekodieren beim Start (Handy und Tests). Große Porträts nutzen weiter das Original.
# Aufruf (nach jedem neuen oder geänderten Bild, aus dem Ordner heroes-of-chiemgau/):
#   python3 tools/bilder-klein.py
# Ein Test in tests/run.js schlägt fehl, wenn eine Fassung fehlt oder nicht mehr zum Original passt.
import hashlib, io, json, pathlib
from PIL import Image

ORDNER = ['artefakte', 'einheiten', 'faehigkeiten', 'gebaeude', 'helden', 'kampagne', 'objekte', 'orte', 'symbole', 'ui']  # wie KLEIN in index.html
IMG = pathlib.Path(__file__).resolve().parent.parent / 'img'
ZIEL = IMG / 'klein'
LISTE = ZIEL / 'quellen.json'   # Prüfsumme des Originals je Fassung

alt = json.loads(LISTE.read_text()) if LISTE.exists() else {}
neu, erzeugt = {}, 0
for o in ORDNER:
    for f in sorted((IMG / o).glob('*.webp')):
        rel = f'{o}/{f.name}'
        md5 = hashlib.md5(f.read_bytes()).hexdigest()[:12]
        neu[rel] = md5
        out = ZIEL / rel
        if alt.get(rel) == md5 and out.exists():
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        im = Image.open(f)
        if max(im.size) <= 256:
            out.write_bytes(f.read_bytes())          # schon klein genug: unverändert übernehmen
        else:
            im = im.convert('RGBA')
            s = 256 / max(im.size)
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            buf = io.BytesIO(); im.save(buf, 'WEBP', quality=88, method=6); out.write_bytes(buf.getvalue())
        erzeugt += 1

# Fassungen, deren Original es nicht mehr gibt, entfernen
weg = 0
for f in ZIEL.rglob('*.webp'):
    if str(f.relative_to(ZIEL)) not in neu:
        f.unlink(); weg += 1

LISTE.write_text(json.dumps(neu, indent=0, sort_keys=True) + '\n')
print(f'{len(neu)} Bilder, {erzeugt} neu verkleinert, {weg} veraltete entfernt → {ZIEL}')
