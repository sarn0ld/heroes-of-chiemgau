# Vergleichsbild „jetzt | NEU“ je Bild, zum Zeigen vor dem Einbau.
# Aufruf: python3 tools/bild-vergleich.py <ausgabe.png> <ordner> NAME=PFAD.png [NAME=PFAD.png …]
#   jetzt = img/<ordner>/<NAME>.webp, NEU = PFAD.png; eine Zeile je Bild.
import sys,os
from PIL import Image,ImageDraw,ImageFont
out,ordner=sys.argv[1],sys.argv[2];items=[a.split('=',1) for a in sys.argv[3:]]
C=240;H=30
try:f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
except OSError:f=ImageFont.load_default()
W=Image.new('RGB',(2*C,len(items)*(C+H)+36),(40,32,24));d=ImageDraw.Draw(W)
for i,t in enumerate(['jetzt','NEU']):d.text((i*C+C//2,8),t,fill=(240,200,120),font=f,anchor='mt')
for r,(k,p) in enumerate(items):
  y=36+r*(C+H)
  for c,src in enumerate(['img/%s/%s.webp'%(ordner,k),p]):
    d.rectangle([c*C+2,y,c*C+C-2,y+C],fill=(58,48,36) if c==0 else (70,60,40))
    if os.path.exists(src):
      im=Image.open(src).convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((C-10,C-10))
      W.paste(im,(c*C+(C-im.width)//2,y+C-5-im.height),im)
  d.text((C,y+C+4),k,fill=(230,220,200),font=f,anchor='mt')
W.save(out);print(out)
