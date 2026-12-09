import json, numpy as np
from PIL import Image
from scipy import ndimage as nd
from comp_common import *
PALA=np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in PAL])
def rgb(c): return PALA[CH.index(c)]
def is_hair(c):
    if c=='.' or c in 'WOL': return False
    if c in 'ClUbZMdj': return True
    r,g,b=rgb(c); return r>140 and r-b>35 and not (r<200 and g<110)
def is_skin(c): return c in 'WO'
def blank(h,w): return [['.']*w for _ in range(h)]
# ---- back head re-extract at bigger cell (s2 scale)
def reextract(box, cell, bg=np.array([248,243,240])):
    a=np.asarray(Image.open('s1.png').convert('RGB')).astype(int)
    x0,y0,x1,y1=box; c=a[y0-4:y1+4,x0-4:x1+4]; fg=np.abs(c-bg).sum(2)>40
    lab,k=nd.label(nd.binary_dilation(fg)); sz=nd.sum(fg,lab,range(1,k+1)); fg&=lab==1+int(np.argmax(sz)); fg=nd.binary_fill_holes(fg)
    ys,xs=np.where(fg); c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]; fg=fg[ys.min():ys.max()+1,xs.min():xs.max()+1]
    H=int(round(c.shape[0]/cell)); W=int(round(c.shape[1]/cell)); sy=c.shape[0]/H; sx=c.shape[1]/W
    g=blank(H,W)
    for r in range(H):
        for q in range(W):
            ya,yb=int(r*sy),int((r+1)*sy); xa,xb=int(q*sx),int((q+1)*sx)
            if fg[ya:yb,xa:xb].mean()<0.5: continue
            yc=slice(int(ya+(yb-ya)*.25),int(ya+(yb-ya)*.75)+1); xc=slice(int(xa+(xb-xa)*.25),int(xa+(xb-xa)*.75)+1)
            px=c[yc,xc].reshape(-1,3)[fg[yc,xc].reshape(-1)]
            if not len(px): continue
            m=np.median(px,0); g[r][q]=CH[int(((PALA-m)**2).sum(1).argmin())]
    return g
# ---- canonical heads
def head_from(g, ey, ex, chin, tail_dx=7, tail_rows=7, side=False):
    h=len(g); w=len(g[0]); H=blank(h,w)
    for y in range(0,chin+1):
        for x in range(w):
            if g[y][x]!='.': H[y][x]=g[y][x]
    for y in range(chin+1,min(h,chin+1+tail_rows)):
        for x in range(w):
            far = (x<ex-tail_dx) if side else abs(x-ex)>tail_dx
            if far and is_hair(g[y][x]): H[y][x]=g[y][x]
    return H
def eye_boxes(H, ey, ex):
    pts=[(y,x) for y in range(ey,ey+4) for x in range(len(H[0])) if H[y][x] in DARK|set('GIicm') and abs(x-ex)<9]
    L=[p for p in pts if p[1]<ex]; R=[p for p in pts if p[1]>=ex]
    out=[]
    for P in (L,R):
        if len(P)<3: continue
        ys=[p[0] for p in P]; xs=[p[1] for p in P]; out.append((min(ys),max(ys),min(xs),max(xs)))
    return out
def closed(H, ey, ex):
    H=[r[:] for r in H]
    for (y0,y1,x0,x1) in eye_boxes(H,ey,ex):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                if not is_hair(H[y][x]) or y>y0: H[y][x]='W'
        yl=y0+2
        H[yl][x0]='S'; H[yl][x1]='S'
        for x in range(x0+1,x1): H[yl-1][x]='S'
    return H
SRC={}
def setup():
    g=grid('idle1'); e=eyes(g); ey,ex=e[0],e[1]
    SRC['F']=dict(H=head_from(g,ey,ex,ey+8),ey=ey,ex=ex)
    SRC['Fc']=dict(H=closed(SRC['F']['H'],ey,ex),ey=ey,ex=ex)
    g=grid('walk3'); e=eyes(g); ey,ex=e[0],e[1]
    SRC['S']=dict(H=head_from(g,ey,ex,ey+8,tail_dx=4,side=True),ey=ey,ex=ex)
    SRC['Sc']=dict(H=closed(SRC['S']['H'],ey,ex-6),ey=ey,ex=ex)
    gb=reextract(json.load(open('boxes.json'))['s1'][3][:4],5.7)
    # nape: first row where center col is not hair
    w=len(gb[0]); xs=[x for y in range(len(gb)) for x in range(w) if gb[y][x]!='.']; cx=round(sum(xs)/len(xs))
    nape=next(y for y in range(8,len(gb)) if not is_hair(gb[y][cx]) and gb[y][cx]!='.')
    H=blank(len(gb),w)
    for y in range(len(gb)):
        for x in range(w):
            if is_hair(gb[y][x]) and (y<nape or abs(x-cx)>6) and y<nape+8: H[y][x]=gb[y][x]
    SRC['B']=dict(H=H,ey=nape,ex=cx)
def nape_of(g):
    w=len(g[0]); xs=[x for y in range(len(g)) for x in range(w) if g[y][x]!='.']; cx=round(sum(xs)/len(xs))
    return next(y for y in range(8,len(g)) if not is_hair(g[y][cx]) and g[y][cx]!='.'), cx
def compose(name, view, eyes_='open', protect=(), src=None, dx=0, dy=0):
    g=grid(src or name); h=len(g); w=len(g[0])
    if view=='B':
        ey,ex=nape_of(g); chin=ey
    else:
        e=eyes(g); ey,ex=e[0],e[1]; chin=ey+8
    ex+=dx; ey+=dy
    keep=[(y,x,g[y][x]) for (y0,y1,x0,x1) in protect for y in range(y0,y1+1) for x in range(x0,x1+1) if 0<=y<h and 0<=x<w and g[y][x]!='.']
    # remove original head
    for y in range(0, min(h, chin+9)):
        for x in range(w):
            c=g[y][x]
            if c=='.': continue
            if y<=chin and view!='B' and abs(x-ex)<=9 and (is_hair(c) or is_skin(c) or c in DARK or c in 'GImicY'): g[y][x]='.'
            elif is_hair(c) and (y<=chin or abs(x-ex)>6): g[y][x]='.'
            elif view=='B' and y<chin: g[y][x]='.'
    key={'open':'','closed':'c'}[eyes_]
    S=SRC[view+key if view!='B' else 'B']; H=S['H']
    oy=ey-S['ey']; ox=round(ex-S['ex'])
    # grow canvas if needed
    top=min(0,oy); left=min(0,ox); right=max(w,ox+len(H[0])); 
    G=blank(h-top, right-left)
    for y in range(h):
        for x in range(w):
            if g[y][x]!='.': G[y-top][x-left]=g[y][x]
    for y in range(len(H)):
        for x in range(len(H[0])):
            if H[y][x]!='.': G[y+oy-top][x+ox-left]=H[y][x]
    for (y,x,c) in keep: G[y-top][x-left]=c
    # trim
    ys=[y for y in range(len(G)) if any(c!='.' for c in G[y])]; xs=[x for x in range(len(G[0])) if any(G[y][x]!='.' for y in range(len(G)))]
    G=[r[min(xs):max(xs)+1] for r in G[min(ys):max(ys)+1]]
    return G
setup()
PLAN={
 'idle':('F','open',(),'idle1'), 'idleb':('F','closed',(),'idle1'), 'hip':('F','open',(),'idle4'), 'hipb':('F','closed',(),'idle4'),
 **{f'walk{i}':('S','open',(),None) for i in range(7)},
 **{f'jump{i}':('S','open',(),None) for i in range(6)},
 'sideR':('S','open',(),None), 'sideRb':('S','closed',(),'sideR'), 'sit1':('S','open',(),None),
 'walkF1':('F','open',(),None), 'walkF2':('F','open',(),None),
 'back':('B','open',(),None), 'back2':('B','open',(),None),
 'wave':('F','closed',[(8,22,27,40)],None), 'cheer':('F','closed',[(12,24,0,7),(12,24,28,40)],None),
 'sleep0':('F','closed',(),None), 'love':('F','closed',(),None), 'shy':('F','open',(),None),
 'cry':('F','closed',(),None), 'hold':('F','open',(),None), 'happy':('F','closed',(),None),
}
OUT={}
for n,(v,e,pr,src) in PLAN.items(): OUT[n]=compose(n,v,e,pr,src)
OUT['sleep1']=grid('sleep1')
def stretch(g,k):
    h=len(g); rows=[h-15+round(i*9/max(1,k)) for i in range(k)]
    out=[]
    for y in range(h):
        out.append(g[y][:])
        if y in rows: out.append(g[y][:])
    return out
STR={'happy':3,'love':3,'wave':4,'hold':2,'walkF1':5,'walkF2':5,'shy':4,'cheer':4,'back':3,'back2':2}
for k,v in STR.items(): OUT[k]=stretch(OUT[k],v)
def despeck(g):
    h=len(g); w=len(g[0]); import numpy as np
    m=np.array([[c!='.' for c in r] for r in g]); lab,n=nd.label(m,structure=np.ones((3,3)))
    if n<=1: return g
    sz=nd.sum(m,lab,range(1,n+1)); big=1+int(np.argmax(sz))
    return [[c if lab[y][x]==big or (lab[y][x] and sz[lab[y][x]-1]>6) else '.' for x,c in enumerate(r)] for y,r in enumerate(g)]
OUT={k:despeck(g) for k,g in OUT.items()}
json.dump({k:[''.join(r) for r in g] for k,g in OUT.items()},open('comp.json','w'))
print({k:(len(g[0]),len(g)) for k,g in OUT.items()})
