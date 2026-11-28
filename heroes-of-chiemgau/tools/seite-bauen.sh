#!/usr/bin/env bash
# Stellt die Website zum Veröffentlichen zusammen (genutzt von .gitlab-ci.yml und beim Veröffentlichen von Hand).
#   tools/seite-bauen.sh <zielordner> [version]
# Version: kurzer Commit-Hash für den Update-Hinweis im Spiel (Standard: aktueller HEAD, 7 Zeichen).
# Kopiert nur, was die Spieler brauchen (keine Tests, kein Server).
set -euo pipefail
cd "$(dirname "$0")/.."            # Ordner heroes-of-chiemgau/
ZIEL=${1:?Zielordner fehlt}
VER=${2:-$(git rev-parse --short=7 HEAD)}

# Ein Syntaxfehler würde das Spiel für alle lahmlegen – dann lieber nicht veröffentlichen
node -e "const s=require('fs').readFileSync('index.html','utf8');const vm=require('vm');for(const m of s.matchAll(/<script>([\\s\\S]*?)<\\/script>/g))new vm.Script(m[1]);console.log('Spielcode ok')"

rm -rf "$ZIEL"; mkdir -p "$ZIEL"
cp index.html sw.js manifest.webmanifest ./*.png "$ZIEL"/
cp -r img "$ZIEL"/

# Versionsnummer für den Update-Hinweis im Spiel (Platzhalter __BUILD__ nicht ändern)
sed -i "s/const APP_VER='__BUILD__'/const APP_VER='${VER}'/" "$ZIEL/index.html"
grep -q "const APP_VER='${VER}'" "$ZIEL/index.html"

# Prüfsumme je Bild in die Seite schreiben: geänderte Bilder bekommen eine neue Adresse (…webp?h=…) und werden sofort neu geladen
python3 - "$ZIEL" <<'PY'
import hashlib, json, pathlib, sys
z = pathlib.Path(sys.argv[1])
h = {str(f.relative_to(z / 'img'))[:-5]: hashlib.md5(f.read_bytes()).hexdigest()[:8] for f in sorted((z / 'img').rglob('*.webp'))}
p = z / 'index.html'; s = p.read_text()
m = '/*IMGHASH*/{}/*IMGHASH-ENDE*/'
assert s.count(m) == 1, 'IMGHASH-Platzhalter fehlt'
p.write_text(s.replace(m, '/*IMGHASH*/' + json.dumps(h, separators=(',', ':')) + '/*IMGHASH-ENDE*/'))
print(len(h), 'Bilder mit Prüfsumme')
PY
echo "Seite in $ZIEL, APP_VER=$VER"
