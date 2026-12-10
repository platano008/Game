import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
a=np.asarray(Image.open('ref/mira2.jpg').convert('RGB')).astype(int)
bg=np.array([252,252,252])
m=np.abs(a-bg).sum(2)>45
lab,n=nd.label(nd.binary_dilation(m,iterations=3)); sz=nd.sum(m,lab,range(1,n+1))
big=sorted([i+1 for i,s in enumerate(sz) if s>20000], key=lambda i: nd.find_objects(lab)[i-1][1].start)
print([nd.find_objects(lab)[i-1] for i in big])
def grid_sample(crop, fg, cell, oy=0, ox=0):
    H=int((crop.shape[0]-oy)//cell); W=int((crop.shape[1]-ox)//cell)
    out=np.zeros((H,W,4),np.uint8)
    for r in range(H):
        for c in range(W):
            y0=oy+r*cell; x0=ox+c*cell; y1=y0+cell; x1=x0+cell
            f=fg[int(y0):int(y1),int(x0):int(x1)]
            if f.mean()<0.5: continue
            yc=slice(int(y0+cell*.3),int(y1-cell*.3)+1); xc=slice(int(x0+cell*.3),int(x1-cell*.3)+1)
            px=crop[yc,xc].reshape(-1,3); out[r,c,:3]=np.median(px,0); out[r,c,3]=255
    return out
import json
res={}
for k,i in zip(('front','side'),big):
    ys,xs=nd.find_objects(lab)[i-1]
    crop=a[ys,xs]; fg=(lab[ys,xs]==i)&m[ys,xs]
    fg=nd.binary_fill_holes(fg)
    for cell in (9.0,11.0):
        # best phase
        best=None
        for oy in (np.arange(0,cell,1.0) if cell==9 else [3*11/9]):
            for ox in (np.arange(0,cell,1.0) if cell==9 else [4*11/9]):
                d=np.abs(np.diff(crop,axis=0)).sum(2).sum(1); e=np.abs(np.diff(crop,axis=1)).sum(2).sum(0)
                py=np.round(np.arange(oy,len(d),cell)).astype(int); px_=np.round(np.arange(ox,len(e),cell)).astype(int)
                py=py[(py>0)&(py<len(d))]-1; px_=px_[(px_>0)&(px_<len(e))]-1
                sc=d[py].mean()+e[px_].mean()
                if best is None or sc>best[0]: best=(sc,oy,ox)
        art=grid_sample(crop,fg,cell,best[1],best[2])
        Image.fromarray(art).save(f'ref/{k}_{int(cell)}.png'); print(k,art.shape,best)
