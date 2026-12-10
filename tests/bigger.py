# Lotte auf Miras Groesse (x1.5): Scale3x (Kanten werden weitergezeichnet) und dann jedes 2x2 zu einem Pixel.
import numpy as np, json, sys
from PIL import Image
SRC='/home/claude/game/figur/lotte-klein'; DST='/home/claude/game/figur/lotte'
def key(A): return (A[...,0].astype(np.int64)<<24)|(A[...,1].astype(np.int64)<<16)|(A[...,2].astype(np.int64)<<8)|A[...,3]
def scale3x(A):
    h,w,_=A.shape; P=np.pad(A,((1,1),(1,1),(0,0)),mode='edge'); K=key(P)
    a,b,c=K[:-2,:-2],K[:-2,1:-1],K[:-2,2:]
    d,e,f=K[1:-1,:-2],K[1:-1,1:-1],K[1:-1,2:]
    g,hh,i=K[2:,:-2],K[2:,1:-1],K[2:,2:]
    pa=lambda sl: P[sl]
    E=A; D=P[1:-1,:-2]; F=P[1:-1,2:]; B=P[:-2,1:-1]; H=P[2:,1:-1]
    out=np.repeat(np.repeat(A,3,0),3,1).copy()
    cond=(b!=hh)&(d!=f)
    def setp(dy,dx,mask,src):
        o=out[dy::3,dx::3]; o[mask]=src[mask]; out[dy::3,dx::3]=o
    setp(0,0,cond&(d==b),D)
    setp(0,2,cond&(b==f),F)
    setp(2,0,cond&(d==hh),D)
    setp(2,2,cond&(hh==f),F)
    setp(0,1,cond&(((d==b)&(e!=c))|((b==f)&(e!=a))),B)
    setp(1,0,cond&(((d==b)&(e!=g))|((d==hh)&(e!=a))),D)
    setp(1,2,cond&(((b==f)&(e!=i))|((hh==f)&(e!=c))),F)
    setp(2,1,cond&(((d==hh)&(e!=i))|((hh==f)&(e!=g))),H)
    return out
def down2(A):
    h,w,_=A.shape; h-=h%2; w-=w%2; A=A[:h,:w]
    blocks=[A[0::2,0::2],A[0::2,1::2],A[1::2,0::2],A[1::2,1::2]]
    L=[0.3*b[...,0].astype(float)+0.59*b[...,1]+0.11*b[...,2]+(b[...,3]==0)*999 for b in blocks]
    out=blocks[0].copy()
    # dunkle Umrisse bleiben erhalten: nimm das dunkelste Pixel, wenn es eine Linie ist
    Lm=np.min(np.stack(L),0); idx=np.argmin(np.stack(L),0)
    dark=Lm<75
    for k,b in enumerate(blocks):
        m=dark&(idx==k); out[m]=b[m]
    # Deckkraft: Pixel ist sichtbar, wenn mindestens 2 von 4 sichtbar sind
    vis=sum((b[...,3]>0).astype(int) for b in blocks)
    for k,b in enumerate(blocks):
        m=(out[...,3]==0)&(vis>=2)&(b[...,3]>0); out[m]=b[m]
    out[vis<2]=0
    return out
F=json.load(open(SRC+'/frames.json'))
for nm,fr in F.items():
    for i,f in enumerate(fr):
        A=np.array(Image.open(f'{SRC}/{nm}{i}.png').convert('RGBA'))
        B=down2(scale3x(A))
        Image.fromarray(B).save(f'{DST}/{nm}{i}.png')
        f['w']=int(B.shape[1]); f['h']=int(B.shape[0]); f['ax']=int(round(f['ax']*1.5)); f['dy']=int(round(f.get('dy',0)*1.5))
        f.pop('head',None); f.pop('neck',None)
json.dump(F,open(DST+'/frames.json','w'))
print('ok')
# ---- an Miras Stil anpassen: einzelne Sprenkel weg, sauberer 1-Pixel-Umriss aussen
def despeckle(A):
    h,w,_=A.shape; K=key(A); out=A.copy()
    for y in range(1,h-1):
        for x in range(1,w-1):
            if A[y,x,3]==0: continue
            win=K[y-1:y+2,x-1:x+2].ravel()
            vals,cnt=np.unique(win,return_counts=True)
            j=cnt.argmax()
            if cnt[j]>=6 and vals[j]!=K[y,x] and (vals[j]&255)>0:
                yy,xx=np.argwhere(K[y-1:y+2,x-1:x+2]==vals[j])[0]; out[y,x]=A[y-1+yy,x-1+xx]
    return out
def outline(A):
    al=A[...,3]>0; P=np.pad(al,1); edge=al&~(P[2:,1:-1]&P[:-2,1:-1]&P[1:-1,2:]&P[1:-1,:-2])
    out=A.copy()
    for y,x in zip(*np.where(edge)):
        r,g,b=[int(v) for v in A[y,x,:3]]
        hair = r-b>=30 and g>b+3 and r>110
        out[y,x,:3]=(138,76,63) if hair else (58,42,48)
    return out
for nm,fr in F.items():
    for i,f in enumerate(fr):
        p=f'{DST}/{nm}{i}.png'; A=np.array(Image.open(p).convert('RGBA'))
        Image.fromarray(outline(despeckle(A))).save(p)
print('stil ok')
