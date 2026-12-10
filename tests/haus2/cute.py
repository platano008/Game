import numpy as np, random, math, os
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
def H(h): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),255)
def pal(*hs): return [H(h) for h in hs]
OUT=H('#6e4a44')
WOOD =pal('#f0cfa6','#e2b68a','#cf9d74','#b5815e','#8c5f48')
DWOOD=pal('#d9a47e','#c48b68','#ab7357','#8e5c47','#6e4a44')
TILE =pal('#ffc2b0','#f7a594','#e88b7c','#cf7067','#a65756')
THAT =pal('#fff0bb','#f8dc96','#ecc677','#d6aa5f','#ad8649')
STONE=pal('#f1ede6','#e0d9cf','#cbc2b6','#ada398','#867c74')
PLAST=pal('#fff8ea','#f8ecd6','#ecdcc2')
MET  =pal('#d9e6f2','#c2d3e6','#a9bfd8','#8ea6c4','#6c82a2')
GLASS=pal('#f4fdff','#d6f1f7','#bde5ef','#a2d4e3','#86bcd0')
BRICK=pal('#f6b8a2','#e99e88','#d48471','#b46a5d')
LEAF =pal('#d4efae','#b6e090','#97cb77','#7bb062','#5f8f52')
FLW  =[pal('#ffd1e1','#ff9fc0','#e9779e'),pal('#fff1a8','#ffd966','#e6b84a'),pal('#e7dcff','#c8b2f0','#a58fd6'),pal('#ffe0cc','#ffb38f','#f08f6a')]
SMOKE=(250,250,252,200)
class C:
    def __init__(s,W,Hh): s.W,s.H=W,Hh; s.a=np.zeros((Hh,W,4),np.uint8)
    def set(s,x,y,c):
        x=int(round(x)); y=int(round(y))
        if 0<=x<s.W and 0<=y<s.H: s.a[y,x]=c
    def mask_poly(s,pts):
        im=Image.new('L',(s.W,s.H),0); ImageDraw.Draw(im).polygon([(round(x),round(y)) for x,y in pts],fill=1); return np.array(im,bool)
    def mask_rect(s,x0,y0,x1,y1):
        m=np.zeros((s.H,s.W),bool); m[max(0,y0):y1+1,max(0,x0):x1+1]=True; return m
    def mask_ell(s,cx,cy,rx,ry):
        yy,xx=np.mgrid[0:s.H,0:s.W]; return ((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1
    def paint(s,m,fn,edge=None):
        ys,xs=np.nonzero(m)
        for y,x in zip(ys,xs):
            c=fn(x,y)
            if c is not None: s.a[y,x]=c
        if edge is not None:
            b=m & ~ndi.binary_erosion(m)
            s.a[b]=edge
    def shadow(s,m):
        sel=m & (s.a[...,3]==0); s.a[sel]=(80,90,70,60)
def chev(cx,yA,xL,yE):
    s=(yE-yA)/(cx-xL); return lambda x: yA+s*abs(x-cx)
def roof(Cv,cx,yA,xL,yE,D,band,mat,kind,edgec,trim,rng,moss=False):
    xR=2*cx-xL; f=chev(cx,yA,xL,yE)
    pts=[(xL,yE+band),(cx,yA+band),(xR,yE+band),(xR,yE-D),(cx,yA-D),(xL,yE-D)]
    m=Cv.mask_poly(pts)
    def col(x,y):
        v=f(x)-y                      # Abstand ueber Traufkante (Tiefe nach hinten)
        left=x<cx; L=0 if left else 1
        if v<0:                       # Stirnbrett / dicke Traufkante
            if kind=='thatch':
                k=2+L if (x//3+int(-v))%4 else 3+L//1
                if -v>band-2: k=min(4,3+L)
                return mat[min(4,k)]
            return trim[2+L] if -v<band-1 else trim[3+L]
        if abs(x-cx)<=1+ (1 if kind=='thatch' else 0):   # First
            return mat[0] if x<=cx else mat[1+L]
        if kind=='tile':
            row=int(v)//6; vv=int(v)%6; u=(x+(row%2)*4)%8
            k=1+L
            if vv==0 or (vv==1 and (u==0 or u==7)): k=3+L
            elif vv>=4 and 2<=u<=5: k=0+L
            if moss and rng.random()<0.0 : pass
            return mat[min(4,k)]
        if kind=='metal':
            u=x%6; k=1+L
            if u==0: k=0+L
            elif u==4: k=2+L
            elif u==5: k=3+L
            if int(v)%30==0: k=3+L
            return mat[min(4,k)]
        if kind=='thatch':
            row=int(v)//8; vv=int(v)%8; wob=int(1.5*math.sin(x*0.7+row))
            k=1+L
            if vv+wob<=0: k=3+L
            elif vv+wob<=1: k=2+L
            elif (x*3+row*5)%7==0 and vv>2: k=2+L
            elif vv>=6 and (x+row)%5==0: k=0+L
            return mat[min(4,k)]
        if kind=='glass':
            row=int(v)//14; vv=int(v)%14; u=(x-cx)%16
            if vv==0 or u==0: return WOOD[2+L]
            g=GLASS[1+L]
            if (x-int(v))%23<2: g=GLASS[0]
            return g
    Cv.paint(m,col,edge=edgec)
    if moss:
        for _ in range(7):
            mx=rng.randint(int(xL)+10,int(xR)-10); mv=rng.randint(4,D-4)
            for _ in range(14):
                x=mx+rng.randint(-5,5); y=f(x)-mv+rng.randint(-2,2)
                if 0<=int(y)<Cv.H and m[int(y),int(x)] and f(x)-y>1: Cv.set(x,y,LEAF[rng.randint(1,3)])
    return f,m
def wall_mask(Cv,xl,xr,cx,f,gy): return Cv.mask_poly([(xl,gy),(xl,f(xl)),(cx,f(cx)),(xr,f(xr)),(xr,gy)])
def planks(mat,bw=8,seed=0):
    rr=random.Random(seed); knots={(rr.randint(0,400),rr.randint(0,400)) for _ in range(60)}
    def fn(x,y):
        u=x%bw
        if u==bw-1: return mat[3]
        k=1 if u==0 else 2 if u>=bw-3 else 1
        if (x//bw*7+y)%41==0: k=3
        if ((x//2)*2 % 400,(y//2)*2 % 400) in knots: return mat[4]
        return mat[k if u else 0]
    return fn
def stones(mat,w=12,h=7):
    def fn(x,y):
        r=y//h; vv=y%h; u=(x+(r%2)*(w//2)+ (r*5)%3)%w
        if vv==h-1 or u==w-1: return mat[3]
        if (vv==h-2 and u>w-4) or (u==w-2 and vv>1): return mat[2]
        if vv==0 and u<w-3 or u==0: return mat[0]
        return mat[1]
    return fn
def eave_shade(Cv,wm,f,depth=3):
    ys,xs=np.nonzero(wm)
    for y,x in zip(ys,xs):
        d=y-f(x)
        if 0<=d<depth and Cv.a[y,x,3]:
            c=Cv.a[y,x].astype(int); Cv.a[y,x]=(int(c[0]*.86),int(c[1]*.84),int(c[2]*.86),255)
def door(Cv,x0,yb,w,h,mat,rng,arch=True,win='round',z=False):
    m=Cv.mask_rect(x0,yb-h+1,x0+w-1,yb)
    if arch:
        r=w//2; m&=~((np.mgrid[0:Cv.H,0:Cv.W][0]<yb-h+1+r) & ~Cv.mask_ell(x0+(w-1)/2,yb-h+r,r+0.3,r+0.3))
    fr=Cv.mask_rect(x0-3,yb-h-2,x0+w+2,yb)
    if arch:
        r=w//2+3; fr&=~((np.mgrid[0:Cv.H,0:Cv.W][0]<yb-h+r-2) & ~Cv.mask_ell(x0+(w-1)/2,yb-h+r-3,r+0.3,r+0.3))
    Cv.paint(fr,lambda x,y:DWOOD[1] if x<x0+w//2 else DWOOD[2],edge=OUT)
    Cv.paint(m,planks(mat,bw=7,seed=3),edge=OUT)
    for yy in (yb-h+int(h*0.28),yb-int(h*0.2)):          # Beschlaege
        for x in range(x0+1,x0+w//2+2): Cv.set(x,yy,MET[3]); Cv.set(x,yy+1,MET[4])
        Cv.set(x0+w//2+2,yy,MET[2])
    if z:
        for i in range(w-4): Cv.set(x0+2+i,yb-int(h*0.2)-2-i*(h*0.5)/(w-4),mat[3]); Cv.set(x0+3+i,yb-int(h*0.2)-2-i*(h*0.5)/(w-4),mat[3])
    kx,ky=x0+w-6,yb-int(h*0.45)                          # runder Knauf
    for (dx,dy,c) in ((0,0,H('#f5d77a')),(1,0,H('#e0b24f')),(0,1,H('#e0b24f')),(1,1,H('#b98a3a')),(-1,0,OUT),(2,0,OUT),(0,-1,OUT),(1,-1,OUT),(0,2,OUT),(1,2,OUT),(-1,1,OUT),(2,1,OUT)):
        Cv.set(kx+dx,ky+dy,c)
    if win=='round':
        cx,cy=x0+(w-1)/2,yb-h+w//2+3; wm=Cv.mask_ell(cx,cy,5.6,5.6)
        Cv.paint(wm,lambda x,y:GLASS[0] if (x-cx)+(y-cy)<-3 else GLASS[2] if y>cy else GLASS[1],edge=OUT)
        for t in range(-5,6): Cv.set(cx,cy+t,DWOOD[2]) if abs(t)<5 else None; Cv.set(cx+t,cy,DWOOD[2]) if abs(t)<5 else None
    elif win=='heart':
        hx,hy=x0+w//2-3,yb-h+12
        for r,row in enumerate([".oo.oo.","oPPoPPo","oPPPPPo",".oPPPo.","..oPo..","...o..."]):
            for c,ch in enumerate(row):
                if ch=='o': Cv.set(hx+c,hy+r,OUT)
                if ch=='P': Cv.set(hx+c,hy+r,FLW[0][1])
def window(Cv,x0,y0,w,h,frame=WOOD,shut=None,box=True,rng=None,arch=False,cross=True,curtain=True):
    fm=Cv.mask_rect(x0-2,y0-2,x0+w+1,y0+h+1)
    if arch:
        r=w//2+2; top=np.mgrid[0:Cv.H,0:Cv.W][0]<y0-2+r
        fm&=~(top & ~Cv.mask_ell(x0+(w-1)/2,y0-2+r,r+0.3,r+0.3))
    Cv.paint(fm,lambda x,y:H('#fffaf2') if x<x0+w//2 else H('#efe6d8'),edge=OUT)
    gm=Cv.mask_rect(x0,y0,x0+w-1,y0+h-1)
    if arch:
        r=w//2; top=np.mgrid[0:Cv.H,0:Cv.W][0]<y0+r; gm&=~(top & ~Cv.mask_ell(x0+(w-1)/2,y0+r,r+0.3,r+0.3))
    def g(x,y):
        d=(x-x0)+(y-y0)
        if curtain and (x-x0<3 or x0+w-1-x<3) and y-y0<h*0.7: return FLW[0][0] if (x+y)%3 else FLW[0][1]
        if 3<=d<=4 or 7<=d<=7: return GLASS[0]
        return GLASS[2] if y>y0+h*0.55 else GLASS[1]
    Cv.paint(gm,g)
    if cross:
        cx=x0+w//2; cy=y0+h//2
        for y in range(y0,y0+h):
            if gm[y,cx]: Cv.set(cx,y,H('#fffaf2')); Cv.set(cx-1,y,H('#efe6d8'))
        for x in range(x0,x0+w): Cv.set(x,cy,H('#fffaf2')); Cv.set(x,cy+1,H('#efe6d8'))
    if shut:
        for sx in (x0-2-8,x0+w+2):
            sm=Cv.mask_rect(sx,y0-2,sx+7,y0+h+1)
            Cv.paint(sm,lambda x,y:shut[1] if (y-y0)%5 else shut[2],edge=OUT)
            for yy in (y0+h//3,y0+2*h//3): Cv.set(sx+3,yy,shut[3]); Cv.set(sx+4,yy,shut[3])
    if box:
        bm=Cv.mask_rect(x0-3,y0+h+2,x0+w+2,y0+h+6)
        Cv.paint(bm,lambda x,y:WOOD[1] if y==y0+h+2 else WOOD[2] if y<y0+h+5 else WOOD[3],edge=OUT)
        rr=rng or random.Random(1)
        for x in range(x0-2,x0+w+2,1):                           # Blaetter
            for t in range(rr.randint(2,4)): Cv.set(x,y0+h+1-t,LEAF[rr.randint(1,4)])
        for x in range(x0-1,x0+w+1,4):                           # Blueten
            fl=rr.choice(FLW); y=y0+h-rr.randint(1,3)
            Cv.set(x,y,fl[1]);Cv.set(x+1,y,fl[1]);Cv.set(x,y-1,fl[0]);Cv.set(x+1,y+1,fl[2]);Cv.set(x+1,y-1,fl[1]);Cv.set(x,y+1,fl[2])
            Cv.set(x+.5,y,H('#fff1a8'))
def tufts(Cv,xs,gy,rng):
    for x0 in xs:
        for i in range(rng.randint(4,7)):
            x=x0+rng.randint(-5,5); hgt=rng.randint(2,5)
            for t in range(hgt): Cv.set(x,gy-t,LEAF[1+min(3,t)] if t else LEAF[3])
        if rng.random()<0.6:
            fl=rng.choice(FLW); x=x0+rng.randint(-3,3); Cv.set(x,gy-5,fl[1]); Cv.set(x+1,gy-5,fl[0]); Cv.set(x,gy-4,fl[2])
def puff(Cv,cx,cy,r):
    m=Cv.mask_ell(cx,cy,r,r)
    Cv.paint(m,lambda x,y:(255,255,255,215) if (x-cx)+(y-cy)<0 else (232,234,242,215),edge=(196,200,214,215))
def outline_all(Cv,col=OUT):
    al=Cv.a[...,3]>100; b=ndi.binary_dilation(al)&~al
    Cv.a[b]=col
