#!/usr/bin/env bash
# Stellt die Website zum Veröffentlichen zusammen (genutzt vom GitHub-Workflow und beim Veröffentlichen von Hand).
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
node - "$ZIEL" <<'JS'
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const z=process.argv[2],root=path.join(z,'img'),h={};
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0).forEach(e=>{const f=path.join(d,e.name);if(e.isDirectory())walk(f);else if(f.endsWith('.webp'))h[path.relative(root,f).split(path.sep).join('/').slice(0,-5)]=crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0,8)});
walk(root);
const p=path.join(z,'index.html'),s=fs.readFileSync(p,'utf8'),m='/*IMGHASH*/{}/*IMGHASH-ENDE*/';
if(s.split(m).length!==2)throw new Error('IMGHASH-Platzhalter fehlt');
/* Reihenfolge wie früher in Python: Dateipfade samt Endung, Teil für Teil verglichen */
const cmp=(a,b)=>{const x=(a+'.webp').split('/'),y=(b+'.webp').split('/');for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]<y[i]?-1:1;return x.length-y.length};
const o={};Object.keys(h).sort(cmp).forEach(k=>o[k]=h[k]);
fs.writeFileSync(p,s.replace(m,()=>'/*IMGHASH*/'+JSON.stringify(o)+'/*IMGHASH-ENDE*/'));
console.log(Object.keys(o).length,'Bilder mit Prüfsumme');
JS
# Bilder lange zwischenspeichern (Cloudflare schickt sonst „max-age=0, must-revalidate“: Safari fragt ohne Service Worker
# für jedes Bild einzeln nach). Geänderte Bilder bekommen über ?h=… ohnehin eine neue Adresse.
printf '/img/*\n  Cache-Control: public, max-age=2592000\n' > "$ZIEL/_headers"
echo "Seite in $ZIEL, APP_VER=$VER"
