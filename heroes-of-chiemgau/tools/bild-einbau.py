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
  a=im.split()[3];w,h=a.size  # Warnung, wenn die Figur im Original am Bildrand abgeschnitten ist
  rand=[n for n,pts in (('links',[(0,y) for y in range(0,h,2)]),('rechts',[(w-1,y) for y in range(0,h,2)]),('oben',[(x,0) for x in range(0,w,2)])) if sum(a.getpixel(q)>40 for q in pts)>3]
  if rand:print('WARNUNG',k,'berührt den Bildrand:',', '.join(rand),'– wahrscheinlich abgeschnitten, neu malen lassen')
  im=im.crop(a.point(lambda v:255 if v>40 else 0).getbbox())  # Zuschnitt ohne feinen Schleier am Rand
  s=min(512/im.width,506/im.height)
  im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
  c=Image.new('RGBA',(512,512),(0,0,0,0));c.paste(im,((512-im.width)//2,506-im.height),im)
  out='img/%s/%s.webp'%(ordner,k);c.save(out,'WEBP',quality=85,method=6);print(out,c.getbbox())
# verkleinerte Fassung (img/klein) gleich mit erzeugen, sonst schlägt der Test „bilder: verkleinerte Fassungen …“ fehl
import subprocess, pathlib
subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name('bilder-klein.py'))], check=True)
