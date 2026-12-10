import numpy as np, json, os
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
OUT='/home/claude/game/figur/dinge/baeume2'; os.makedirs(OUT,exist_ok=True)
def fit(p, lo, hi):
    n=len(p); best=(-1,0,0)
    for cs in np.arange(lo,hi,0.01):
        for ph in np.arange(0,cs,0.25):
            pos=np.round(np.arange(ph,n,cs)).astype(int); pos=pos[(pos>0)&(pos<n)]
            if len(pos)<4: continue
            sc=p[pos].mean()/(p.mean()+1e-9)
            if sc>best[0]: best=(sc,cs,ph)
    return best
def regrid(crop, fg, csy, phy, csx, phx):
    by=np.round(np.arange(phy,crop.shape[0]+csy,csy)).astype(int).clip(0,crop.shape[0])
    bx=np.round(np.arange(phx,crop.shape[1]+csx,csx)).astype(int).clip(0,crop.shape[1])
    by=np.unique(by); bx=np.unique(bx)
    out=np.zeros((len(by)-1,len(bx)-1,4),np.uint8)
    for r in range(len(by)-1):
        for c in range(len(bx)-1):
            y0,y1,x0,x1=by[r],by[r+1],bx[c],bx[c+1]
            if fg[y0:y1,x0:x1].mean()<0.5: continue
            px=crop[y0+(y1-y0)//3:y1-(y1-y0)//3 or y1, x0+(x1-x0)//3:x1-(x1-x0)//3 or x1].reshape(-1,3)
            if not len(px): px=crop[y0:y1,x0:x1].reshape(-1,3)
            out[r,c,:3]=np.median(px,0); out[r,c,3]=255
    return out
names={'stufen':['Setzling','Baeumchen','Junger Baum','Baum','Alte Eiche'],
       'sorten':['Laubbaum','Apfelbaum','Birke','Fichte','Obstbaeumchen','Trauerweide']}
info=[]
for src,nl in names.items():
    a=np.asarray(Image.open(f'ref/{src}.jpg').convert('RGB')).astype(int)
    bg=np.median(a[5:40,5:200].reshape(-1,3),0)
    d=np.abs(a-bg).sum(2); m=d>22
    lab,n=nd.label(nd.binary_dilation(m,iterations=4)); sz=nd.sum(m,lab,range(1,n+1))
    objs=nd.find_objects(lab)
    big=sorted([i+1 for i,s in enumerate(sz) if s>1500],key=lambda i:objs[i-1][1].start)
    print(src,len(big),bg)
    for name,i in zip(nl,big):
        ys,xs=objs[i-1]; crop=a[ys,xs]; fg=(lab[ys,xs]==i)&m[ys,xs]; fg=nd.binary_fill_holes(nd.binary_closing(fg,iterations=2))
        g=np.abs(np.diff(crop,axis=0)).sum(2).sum(1); h=np.abs(np.diff(crop,axis=1)).sum(2).sum(0)
        py=np.r_[0,g]; px=np.r_[0,h]
        cs=2.9
        fy=fit(py,cs-0.12,cs+0.12); fx=fit(px,cs-0.12,cs+0.12)
        art=regrid(crop,fg,fy[1],fy[2],fx[1],fx[2])
        # Schatten (grau, ungesaettigt, etwas dunkler als Hintergrund) -> halbdurchsichtiger Schatten
        for _ in range(3):   # helle Hintergrundreste am Rand weg
            al_=art[...,3]>0; P=np.pad(al_,1); inner=P[2:,1:-1]&P[:-2,1:-1]&P[1:-1,2:]&P[1:-1,:-2]
            near=np.abs(art[...,:3].astype(int)-bg).sum(2)<48
            art[al_&~inner&near]=0
        if name!='Birke':
            hole=(art[...,3]>0)&(np.abs(art[...,:3].astype(int)-bg).sum(2)<36); art[hole]=0
        rgb=art[...,:3].astype(int); sat=rgb.max(2)-rgb.min(2); L=rgb.mean(2)
        rows=np.arange(art.shape[0])[:,None]>=art.shape[0]*0.72
        sh=(art[...,3]>0)&(sat<42)&(L>135)&(L<bg.mean()-5)&rows
        al=art[...,3]>0
        X=rgb[al&~sh].astype(float)
        k=min(28,max(8,len(X)//40))
        cent,_=kmeans2(X,k,minit='++',seed=1,iter=25)
        idx=((X[:,None]-cent[None])**2).sum(2).argmin(1)
        q=art.copy(); q[al&~sh,:3]=np.clip(cent[idx],0,255).astype(np.uint8)
        q[sh]=(26,40,30,90)
        # einzelne helle Hintergrundreste am Rand weg
        Image.fromarray(q).save(f"{OUT}/{name.lower().replace(' ','_')}.png")
        info.append((name,q.shape,round(fy[1],2),round(fx[1],2)))
for i in info: print(i)
