# Codex-PNG ins Spiel übernehmen: Rand entfernen, zuschneiden, in 512×512 einpassen (mittig, Füße 6 px über dem Rand), WebP.
# Aufruf: python3 tools/bild-einbau.py <ordner> NAME=PFAD.png [NAME=PFAD.png …]
#   z. B.  python3 tools/bild-einbau.py einheiten behe=/root/.codex/generated_images/…/exec-….png
# Danach Vergleich zeigen (tools/bild-vergleich.py), erst nach Freigabe committen.
import sys
from PIL import Image
ordner=sys.argv[1]
for arg in sys.argv[2:]:
  k,p=arg.split('=',1)
  im=Image.open(p).convert('RGBA')
  im.putalpha(im.split()[3].point(lambda v:0 if v<12 else v))  # fast durchsichtige Pixel weg
  im=im.crop(im.getbbox());s=min(512/im.width,506/im.height)
  im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
  c=Image.new('RGBA',(512,512),(0,0,0,0));c.paste(im,((512-im.width)//2,506-im.height),im)
  out='img/%s/%s.webp'%(ordner,k);c.save(out,'WEBP',quality=85,method=6);print(out,c.getbbox())
