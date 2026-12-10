import numpy as np, json, os
from PIL import Image
SRC='/home/claude/game/figur/lotte-original'; DST='/home/claude/game/figur/lotte'
F=json.load(open(SRC+'/frames.json'))
NOM={'s2':4.0,'s1':5.25}
def bounds(p, s):
    n=len(p); best=(-1,s,0)
    for cs in np.arange(s*0.9,s*1.1,0.01):
        for ph in np.arange(0,cs,0.2):
            pos=np.round(np.arange(ph,n,cs)).astype(int); pos=pos[(pos>0)&(pos<n)]
            if len(pos)<3: continue
            sc=p[pos].mean()/(p.mean()+1e-9)
            if sc>best[0]: best=(sc,cs,ph)
    _,cs,ph=best
    b=sorted(set(np.round(np.arange(ph,n+cs,cs)).astype(int).clip(0,n)))
    return b
def regrid(im, s):
    a=np.asarray(im).astype(float); rgb=a[...,:3]; al=a[...,3]>127
    # pad to give room
    H,W=al.shape
    dy=np.abs(np.diff(rgb,axis=0)).sum(2); dx=np.abs(np.diff(rgb,axis=1)).sum(2)
    dy=dy*(al[1:]|al[:-1]); dx=dx*(al[:,1:]|al[:,:-1])
    py=np.r_[0,dy.sum(1)]; px=np.r_[0,dx.sum(0)]  # p[i]=edge between i-1 and i
    by=bounds(py,s); bx=bounds(px,s)
    if by[0]>0: by=[0]+by
    if bx[0]>0: bx=[0]+bx
    if by[-1]<H: by.append(H)
    if bx[-1]<W: bx.append(W)
    h=len(by)-1; w=len(bx)-1
    out=np.zeros((h,w,4),np.uint8)
    for r in range(h):
        y0,y1=by[r],by[r+1]
        if y1-y0<1: continue
        for c in range(w):
            x0,x1=bx[c],bx[c+1]
            m=al[y0:y1,x0:x1]
            if m.mean()<0.5: continue
            yc0=y0+(y1-y0)//4; yc1=max(yc0+1,y1-(y1-y0)//4); xc0=x0+(x1-x0)//4; xc1=max(xc0+1,x1-(x1-x0)//4)
            pc=rgb[yc0:yc1,xc0:xc1][al[yc0:yc1,xc0:xc1]]
            if not len(pc): pc=rgb[y0:y1,x0:x1][m]
            out[r,c,:3]=np.median(pc,0); out[r,c,3]=255
    return out, by, bx
res={}; allpx=[]; arts={}
for nm,fr in F.items():
    s=NOM['s1' if nm.startswith('pose') else 's2']; res[nm]=[]
    for i,f in enumerate(fr):
        im=Image.open(f'{SRC}/{nm}{i}.png').convert('RGBA')
        art,by,bx=regrid(im,s); arts[(nm,i)]=art
        allpx.append(art[art[...,3]>0][:,:3])
        # anchor convert
        ax=int(np.searchsorted(bx,f['ax'],side='right')-1)
        res[nm].append(dict(w=art.shape[1],h=art.shape[0],ax=ax,dy=int(round(f['dy']/s))))
# palette cleanup
from scipy.cluster.vq import kmeans2
X=np.vstack(allpx).astype(float)
cent,_=kmeans2(X,48,minit='++',seed=2,iter=25)
for (nm,i),art in arts.items():
    m=art[...,3]>0; px=art[m][:,:3].astype(float)
    k=((px[:,None]-cent[None])**2).sum(2).argmin(1); art[m,:3]=np.clip(cent[k],0,255).astype(np.uint8)
    Image.fromarray(art).save(f'{DST}/{nm}{i}.png')
json.dump(res,open(DST+'/frames.json','w'))
print({k:[(f['w'],f['h']) for f in v][:3] for k,v in res.items()})
# Rand säubern: helle Hintergrund-Reste am Rand und einzelne lose Pixel weg
BGC=np.array([246,241,236])
for (nm,i) in arts:
    art=np.array(Image.open(f'{DST}/{nm}{i}.png'))
    for _ in range(2):
        al=art[...,3]>0; P=np.pad(al,1)
        nb=P[:-2,1:-1].astype(int)+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:]
        near=np.abs(art[...,:3].astype(int)-BGC).sum(2)<45
        kill=al&(nb<4)&near | al&(nb<=1)
        art[kill]=0
    ys,xs=np.where(art[...,3]>0); 
    Image.fromarray(art).save(f'{DST}/{nm}{i}.png')
