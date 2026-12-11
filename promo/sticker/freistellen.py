#!/usr/bin/env python3
# Sticker freistellen: Codex malt den Sticker mit weißem Stanzrand auf einfarbigem Magenta (#FF00FF);
# dieses Skript macht den Hintergrund durchsichtig und bringt das Bild auf 512 px (Telegram-Maß).
# Aufruf: python3 freistellen.py <codex-bild.png> <ziel.png>      (braucht Pillow, numpy, scipy)
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
def frei(src,dst,T0=45,T1=115):
    im=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    h,w,_=im.shape
    rand=np.concatenate([im[:6].reshape(-1,3),im[-6:].reshape(-1,3),im[:,:6].reshape(-1,3),im[:,-6:].reshape(-1,3)])
    bg=np.median(rand,axis=0)
    d=np.sqrt(((im-bg)**2).sum(2))
    lab,n=ndi.label(d<T1)
    keep=np.zeros(n+1,bool)
    for l in np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])): keep[l]=True
    kern=ndi.sum(d<28,lab,index=np.arange(n+1))
    keep|=kern>=12           # eingeschlossene Hintergrundinseln (z. B. zwischen Arm und Körper)
    keep[0]=False
    M=keep[lab]
    a=np.ones((h,w),np.float32)
    a[M]=np.clip((d[M]-T0)/(T1-T0),0,1)
    # magentafarbene Reste nahe am Rand löschen, halbdurchsichtiger Rand wird weiß (Stanzrand)
    mm=(im[...,0]>150)&(im[...,2]>150)&(im[...,1]<125)&(np.abs(im[...,0]-im[...,2])<80)
    a[mm&ndi.binary_dilation(a<0.5,iterations=16)]=0
    # Übergang weißer Stanzrand -> Magenta: Deckkraft aus dem Grünanteil
    sel=ndi.binary_dilation(a<0.5,iterations=5)&(im[...,0]>205)&(im[...,2]>205)
    a[sel]=np.minimum(a[sel],np.clip((im[...,1][sel]-bg[1])/(248-bg[1]),0,1)); weiss=sel.copy()
    # lose Farbreste außerhalb des Stickers entfernen
    l2,n2=ndi.label(a>0.02); gr=ndi.sum(np.ones_like(a),l2,index=np.arange(n2+1))
    weg=(gr<1500); weg[0]=False; rest=int(weg.sum()); a[ndi.binary_dilation(weg[l2],iterations=4)&(a<1)|weg[l2]]=0
    # halbdurchsichtiger Rand ist immer der weiße Stanzrand
    c=np.where(((a<1)|weiss)[...,None],255.0,im)
    # vormultipliziert verkleinern
    ys,xs=np.where(a>0.04); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    pm=np.dstack([c*a[...,None],a[...,None]*255])[y0:y1,x0:x1]
    s=512/max(x1-x0,y1-y0); W,H=max(1,round((x1-x0)*s)),max(1,round((y1-y0)*s))
    ch=[np.asarray(Image.fromarray(pm[...,i].astype(np.float32),'F').resize((W,H),Image.LANCZOS)) for i in range(4)]
    A=np.clip(ch[3],0,255); A[A<14]=0; rgb=[np.clip(ch[i]*255/np.maximum(A,1),0,255) for i in range(3)]
    q=lambda x,b:(np.round(x/255*(2**b-1))*255/(2**b-1))
    out=Image.fromarray(np.dstack([q(c,6) for c in rgb]+[q(A,5)]).astype(np.uint8),'RGBA'); out.save(dst,optimize=True)
    return bg.astype(int).tolist(),out.size,os.path.getsize(dst),int(M.sum()*100/(h*w)),rest
if __name__=='__main__':
    print(frei(sys.argv[1],sys.argv[2]))
