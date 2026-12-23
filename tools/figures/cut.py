# Cuts the two drawn hooded children (art/small-2, art/older-2) from their green background into public/figures/, with the lantern's glass as its own mask.
#   python3 -I tools/figures/cut.py      (from the repository's root)
import numpy as np
from PIL import Image, ImageFilter
out='public/figures/'
for src,name,box,hem in (('small-2','child-small',(.39,.63,.61,.80),.905),('older-2','child-older',(.39,.55,.61,.72),.90)):
    a=np.asarray(Image.open(f'art/{src}.webp').convert('RGB')).astype(float); H,W,_=a.shape
    bg=np.median(a[:60].reshape(-1,3),0); r,g,b=a[...,0],a[...,1],a[...,2]
    over=g-np.maximum(r,b); al=1-np.clip((over-6)/((bg[1]-max(bg[0],bg[2]))*.8),0,1)
    c=(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.05); c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2])); c=np.clip(c,0,255)
    im=np.dstack([c,al*255]).astype('uint8')[:int(H*hem)]
    ys,xs=np.where(im[...,3]>128); top=ys.min(); h=im.shape[0]-top; k=900/h
    cx=(xs.min()+xs.max())/2
    I=Image.fromarray(im).resize((round(W*k),round(im.shape[0]*k)),Image.LANCZOS)
    C=Image.new('RGBA',(640,936)); C.paste(I,(round(320-cx*k),936-I.height))
    C.save(out+name+'.webp',quality=90)
    lum=c.max(2); m=np.zeros((H,W)); x0,y0,x1,y1=[int(v) for v in (box[0]*W,box[1]*H,box[2]*W,box[3]*H)]
    # glass: blue-grey, not gold and not violet cloth
    m[y0:y1,x0:x1]=((c[...,0]-c[...,2]<6)&(lum<150)&(c[...,1]>=c[...,0]-3))[y0:y1,x0:x1]*255
    M=Image.fromarray(m[:int(H*hem)].astype('uint8')).filter(ImageFilter.MedianFilter(5)).resize(I.size,Image.LANCZOS)
    G=Image.new('L',(640,936)); G.paste(M,(round(320-cx*k),936-I.height)); Image.merge('RGBA',[Image.new('L',G.size,255)]*3+[G]).save(out+name+'-glass.webp',quality=90)
    g=np.asarray(G)>128; yy,xx=np.where(g); print(name,'glass centre',xx.mean(),yy.mean(),xx.min(),xx.max(),yy.min(),yy.max(),'hood',C.getbbox())
