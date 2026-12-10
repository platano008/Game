# Cottage mit Strohdach, nach ANLEITUNG-PIXELART.md
import numpy as np, random, math, os, sys
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
def H(h): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),255)
def ramp(*hs): return [H(h) for h in hs]
# Rampen mit Hue-Shift: Licht warm/gelb, Schatten violett/blau. Index 0 = hellster Ton, letzter = Umriss
THAT =ramp('#fff4c2','#f9df98','#efc677','#d9a865','#b88459','#8f6152','#6a4549')
PLAS =ramp('#fffaf0','#f6ecda','#e8d9c4','#cdb9a8','#a8929a','#7b6576')
STON =ramp('#eef0ec','#d8d8d4','#bdbac0','#9d97a6','#7c7488','#5c5468')
WOOD =ramp('#f1c99c','#d9a47a','#bb8163','#94615c','#704a51','#563a44')
DOOR =ramp('#dff3e6','#b6dfca','#8fc5b0','#6ea0a0','#557a8a','#435a6e')
GLAS =ramp('#ffffff','#d9f1f7','#b3dcec','#8fbedd','#6d93bf','#566d9a')
LEAF =ramp('#e1f5b0','#b9e28e','#8ec777','#66a36c','#4b7f66','#3b5b56')
PINK =ramp('#ffe0ec','#ffb3cf','#f088ae','#c76490')
YELL =ramp('#fff8c8','#ffe27a','#f2bf55','#c98f4a')
SMOK =[(255,255,255,210),(238,240,248,200),(214,218,232,190)]
SHAD =(84,78,110,70)
W_,H_=230,272
OFF=24
img=np.zeros((H_,W_,4),np.uint8); mat=np.full((H_,W_),-1,int)
MATS=[THAT,PLAS,STON,WOOD,DOOR,GLAS,LEAF,PINK,YELL]
def mid(m): return MATS.index(m)
def put(x,y,c,m=None):
    x=int(round(x)); y=int(round(y))
    if 0<=x<W_ and 0<=y<H_:
        img[y,x]=c
        if m is not None: mat[y,x]=mid(m)
def poly(pts):
    im=Image.new('L',(W_,H_),0); ImageDraw.Draw(im).polygon([(round(a),round(b)) for a,b in pts],fill=1); return np.array(im,bool)
def rect(x0,y0,x1,y1):
    m=np.zeros((H_,W_),bool); m[y0:y1+1,x0:x1+1]=True; return m
YY,XX=np.mgrid[0:H_,0:W_]
def ell(cx,cy,rx,ry): return ((XX-cx)/rx)**2+((YY-cy)/ry)**2<=1
def fill(m,fn,M):
    for y,x in zip(*np.nonzero(m)):
        c=fn(x,y)
        if c is not None: put(x,y,c,M)
def inner_line(m,M,k=-2,sides='all'):
    """Innenkontur: dunklerer Ton des eigenen Materials"""
    e=m&~ndi.binary_erosion(m)
    for y,x in zip(*np.nonzero(e)): put(x,y,M[k],M)
def shade(m,steps=1,M=None):
    """einen Ton dunkler in der eigenen Rampe"""
    for y,x in zip(*np.nonzero(m)):
        mi=mat[y,x]
        if mi<0: continue
        R=MATS[mi]; c=tuple(img[y,x])
        try: i=R.index(c)
        except ValueError: continue
        img[y,x]=R[min(len(R)-2,i+steps)]
rng=random.Random(7)
gy=232+OFF                 # Boden
xl,xr=34,176               # Vorderwand
side=14                    # Seitenwand rechts
wt=124+OFF                 # Wandoberkante (unter der Traufe)
# ---------- 1. Seitenwand (Giebelseite, im Schatten)
sw=poly([(xr,gy),(xr,wt-30),(xr+side,wt-22),(xr+side,gy-2)])
fill(sw,lambda x,y: PLAS[3] if (x*5+y*7)%61 else PLAS[4],PLAS)
for y in range(wt-26,gy-1):              # Balken an der Seitenwand
    put(xr+side-1,y,WOOD[3],WOOD)
fill(sw&(YY>gy-14),lambda x,y: STON[3] if ((x+ (y//5)*4)%9) and y%5 else STON[4],STON)
# ---------- 2. Vorderwand: heller Putz, ruhig
wm=rect(xl,wt-6,xr-1,gy-1)
def plaster(x,y):
    c=PLAS[1]
    if ((x*7+y*11)%53==0): c=PLAS[2]
    return c
fill(wm,plaster,PLAS)
# ein paar angedeutete Steine im Putz (Cluster, nicht ueberall)
for (sx,sy,w,h) in ():
    sm=ell(sx+w/2,sy+h/2,w/2,h/2)
    fill(sm,lambda x,y: PLAS[2] if y<sy+h-1 else PLAS[3],PLAS)
    for x in range(sx+1,sx+w-2): put(x,sy,PLAS[0],PLAS)
# Eckquader links + rechts (grau, abwechselnd lang/kurz)
def quoins(x0,right):
    y=gy-12; i=0
    while y>wt-6:
        h=9; w=14 if i%2==0 else 9
        xa=x0 if not right else x0-w+1
        q=rect(xa,y-h+1,xa+w-1,y)
        fill(q,lambda x,yy: STON[0] if yy==y-h+1 or x==xa else STON[1] if x<xa+w-3 else STON[2],STON)
        for x in range(xa,xa+w): put(x,y,STON[4],STON)
        for yy in range(y-h+1,y+1): put(xa+w-1 if not right else xa,yy,STON[4],STON)
        y-=h; i+=1
quoins(xl,False); quoins(xr-1,True)
# Sockel aus groben Steinen
y0=gy-12; x=xl-1; r=random.Random(3)
while x<xr:
    w=r.randint(9,14); sm=rect(x,y0,min(xr-1,x+w-1),gy-1)
    fill(sm,lambda xx,yy: STON[1] if yy<y0+2 or xx<x+2 else STON[2] if xx<x+w-3 else STON[3],STON)
    for yy in range(y0,gy): put(min(xr-1,x+w-1),yy,STON[4],STON)
    x+=w
for x in range(xl,xr): put(x,y0,STON[0],STON); put(x,gy-1,STON[4],STON)
# ---------- 3. Fenster (Nische, Sturz + Bank aus Stein, Blumenkasten)
def window(x0,y0,w=22,h=24):
    lint=rect(x0-3,y0-5,x0+w+2,y0-1)
    fill(lint,lambda x,y: STON[0] if y==y0-5 else STON[1] if y<y0-2 else STON[3],STON)
    fr=rect(x0-1,y0,x0+w,y0+h-1); fill(fr,lambda x,y:WOOD[2] if x<x0+w//2 else WOOD[3],WOOD)
    g=rect(x0+2,y0+2,x0+w-3,y0+h-3)
    def gl(x,y):
        if y<y0+4 or x<x0+4: return GLAS[4]                       # Nischenschatten oben/links
        d=(x-x0)-(y-y0)
        if 6<=x-x0+y-y0<=8 or 11<=x-x0+y-y0<=11: return GLAS[1]
        return GLAS[2] if y<y0+h*0.55 else GLAS[3]
    fill(g,gl,GLAS)
    cx=x0+w//2
    for y in range(y0+2,y0+h-2): put(cx,y,WOOD[1],WOOD); put(cx-1,y,WOOD[2],WOOD)
    for x in range(x0+2,x0+w-2): put(x,y0+h//2,WOOD[1],WOOD); put(x,y0+h//2+1,WOOD[3],WOOD)
    # Fensterbank
    sb=rect(x0-3,y0+h,x0+w+2,y0+h+2); fill(sb,lambda x,y:STON[0] if y==y0+h else STON[2],STON)
    # Blumenkasten
    bx0,by0=x0-2,y0+h+3
    bb=rect(bx0,by0,x0+w+1,by0+6); fill(bb,lambda x,y: WOOD[1] if y==by0 else WOOD[2] if (x-bx0)%8 else WOOD[3],WOOD)
    for x in range(bx0,x0+w+2): put(x,by0+6,WOOD[4],WOOD)
    rr=random.Random(x0)
    for x in range(bx0-1,x0+w+3):                     # Blaetter, teils ueberhaengend
        hgt=rr.randint(2,4)
        for t in range(hgt): put(x,by0-1-t,LEAF[1+min(3,t+rr.randint(0,1))],LEAF)
        if rr.random()<0.25: put(x,by0+1+rr.randint(0,3),LEAF[2],LEAF)
    for k,x in enumerate(range(bx0+1,x0+w,5)):         # Blueten als 3x3-Cluster
        F=PINK if k%3!=1 else YELL; y=by0-4-rr.randint(0,2)
        for (dx,dy,i) in ((0,-1,1),(-1,0,1),(1,0,2),(0,1,2),(0,0,0)): put(x+dx,y+dy,F[i],F)
window(xl+18,wt+22); window(xl+56,wt+22)
# ---------- 4. Tuer mit Steinbogen + Nische
dx0,dw,dh=xr-50,30,92; db=gy-4
arch=lambda w_,top: (rect(dx0-(w_-dw)//2,top,dx0+dw-1+(w_-dw)//2,db))
def archmask(x0,w,top,bot):
    r=w/2; m=rect(x0,int(top+r),x0+w-1,bot)|(ell(x0+(w-1)/2,top+r,r,r)&rect(x0,top,x0+w-1,int(top+r)))
    return m
st=archmask(dx0-5,dw+10,db-dh-5,db)
fill(st,lambda x,y: STON[1] if (int(math.atan2(y-(db-dh+10),x-(dx0+dw/2))*7))%2 else STON[2],STON)
dm=archmask(dx0,dw,db-dh,db)
def door(x,y):
    u=(x-dx0)
    if x<dx0+2 or y<db-dh+2 and u<dw-2: return DOOR[4]          # Nische
    if u%7==6: return DOOR[3]
    return DOOR[1] if u%7<2 else DOOR[2]
fill(dm,door,DOOR)
inner_line(st,STON,-2); inner_line(dm,DOOR,-2)
for yy in (db-dh+24,db-20):                                       # Baender
    for x in range(dx0+1,dx0+18): put(x,yy,STON[4],STON); put(x,yy+1,STON[3],STON)
    put(dx0+18,yy,STON[3],STON)
win=["oooooooo","oGGoGGGo","oGGoGGGo","oooooooo","oGGoGGGo","oooooooo"]
for r_,row in enumerate(win):
    for c_,ch in enumerate(row): put(dx0+11+c_,db-dh+18+r_,DOOR[4] if ch=='o' else (GLAS[1] if c_<4 else GLAS[2]),GLAS if ch=='G' else DOOR)
knob=[".oo.","oYyo","oyyo",".oo."]
for r_,row in enumerate(knob):
    for c_,ch in enumerate(row):
        if ch!='.': put(dx0+dw-8+c_,db-dh*0.45+r_,{'o':YELL[3],'Y':YELL[1],'y':YELL[2]}[ch],YELL)
# Stufe
sm=rect(dx0-6,db,dx0+dw+5,gy+1); fill(sm,lambda x,y:STON[0] if y==db else STON[1] if y<gy else STON[3],STON)
# ---------- 5. Strohdach (Traufseite vorne), gross und bauchig
cx=(xl+xr+side)/2
eaveY=lambda x: wt+5+round(1.3*math.sin(x*0.42))+(1 if (x//5)%3==0 else 0)
ridgeY=lambda x: 34+OFF-round(4*(1-((x-cx)/100)**2))
RX0,RX1=xl-13,xr+side+11
TAP=30
def xedge(y,left):
    t=(y-ridgeY(int(cx)))/(wt+6-ridgeY(int(cx))); t=min(1,max(0,t))
    k=TAP*(1-t)**2
    return RX0+k if left else RX1-k
roofm=(YY<=np.array([eaveY(x) for x in range(W_)])[None,:])&(YY>=np.array([ridgeY(x) for x in range(W_)])[None,:])
for y in range(H_):
    roofm[y,:int(math.ceil(xedge(y,True)))]=False; roofm[y,int(xedge(y,False))+1:]=False
# runde Ecken oben
for (ex,sx) in ((RX0+TAP,1),(RX1-TAP,-1)):
    ey=ridgeY(int(ex)); r=10; ccx,ccy=ex+sx*r,ey+r
    corner=((XX-ex)*sx>=0)&((XX-ex)*sx<r)&(YY>=ey)&(YY<ey+r)&((XX-ccx)**2+(YY-ccy)**2>r*r)
    roofm&=~corner
roofm=ndi.binary_opening(roofm,iterations=2)
def thatch(x,y):
    d=eaveY(x)-y                  # Abstand von Traufe
    if d<=1: return THAT[5] if d<=0 else THAT[4]       # dicke Traufkante, unten dunkel
    if d<=3: return THAT[4] if (x//2)%3==0 else THAT[3]
    if d<=6: return THAT[2]
    top=y-ridgeY(x)
    c=2 if top>30 else 1
    for ly in (24,48):                                  # Wuelste: Schatten unter der Lippe, Licht drauf
        w=ly+round(2*math.sin(x*0.19+ly))
        if 0<=d-w<=2: return THAT[1] if c==1 else THAT[1]
        if -3<=d-w<0: return THAT[4] if d-w==-1 else THAT[3]
    # Rundung an den Seiten
    el=x-xedge(y,True); er=xedge(y,False)-x
    if el<4: c=max(0,c-1)
    if er<16: c+=1
    if er<6: c+=1
    return THAT[min(5,c)]
fill(roofm,thatch,THAT)
# Halm-Striche in Clustern (keine Einzelpixel)
for _ in range(170):
    x=rng.randint(RX0+4,RX1-4); y=rng.randint(ridgeY(x)+12,eaveY(x)-8)
    if not roofm[y,x]: continue
    L=rng.randint(2,4); base=tuple(img[y,x]); i=THAT.index(base) if base in THAT else 2
    k=min(5,i+1) if rng.random()<0.65 else max(0,i-1)
    for t in range(L): put(x,y+t,THAT[k],THAT)
    if rng.random()<0.5: put(x+1,y+L-1,THAT[k],THAT)
# Firstwulst mit Bogen-Muster unten
for x in range(RX0+6,RX1-6):
    r0=ridgeY(x)
    if not roofm[r0+1,x]: continue
    sc=(x-int(RX0))%12; bulge=int(3*math.sin(math.pi*sc/12))
    for y in range(r0,r0+9+bulge):
        if roofm[y,x]:
            k=1 if y<r0+3 else 2
            if y>=r0+7+bulge: k=4
            elif y==r0+6+bulge: k=3
            put(x,y,THAT[k],THAT)
    if sc==0:
        for y in range(r0+3,r0+8): put(x,y,THAT[4],THAT)
# Schattenband unter der Traufe auf der Wand (violett, 5 px)
for x in range(xl-1,xr+side+1):
    for t in range(1,6):
        y=eaveY(x)+t
        if 0<=y<H_ and mat[y,x]>=0 and mat[y,x]!=mid(THAT): shade(rect(x,y,x,y),2 if t<3 else 1)
# ---------- 6. Gaube mit Augenbrauen-Strohbogen
gx,gyy,gw,gh=int(cx)-4,62+OFF,26,20
dorm_wall=rect(gx-3,gyy-2,gx+gw+2,gyy+gh+2)
fill(dorm_wall,lambda x,y:PLAS[1] if x<gx+gw//2 else PLAS[2],PLAS)
for x in range(gx-3,gx+gw+3): put(x,gyy+gh+2,THAT[4],THAT); put(x,gyy+gh+3,THAT[5],THAT)
fr=rect(gx,gyy+2,gx+gw-1,gyy+gh-1); fill(fr,lambda x,y:WOOD[2],WOOD)
g=rect(gx+2,gyy+4,gx+gw-3,gyy+gh-3)
fill(g,lambda x,y: GLAS[4] if y<gyy+6 else GLAS[1] if 5<=(x-gx)+(y-gyy)<=7 else GLAS[2] if y<gyy+11 else GLAS[3],GLAS)
for y in range(gyy+4,gyy+gh-2): put(gx+gw//2,y,WOOD[1],WOOD)
for x in range(gx+2,gx+gw-2): put(x,gyy+gh//2+1,WOOD[1],WOOD)
# Strohbogen darueber
bcx,bcy=gx+gw/2,gyy+6
brow=ell(bcx,bcy+2,gw/2+15,21)&~ell(bcx,bcy+5,gw/2+2,13)&(YY<gyy+gh+3)
fill(brow,lambda x,y: THAT[0] if (y<bcy-14 and x<bcx) else THAT[1] if y<bcy-8 else THAT[2] if x<bcx+gw/2 else THAT[3],THAT)
for y,x in zip(*np.nonzero(brow)):
    if brow[y,x] and not brow[max(0,y-1),x]: put(x,y,THAT[1] if x<bcx+6 else THAT[2],THAT)
for y,x in zip(*np.nonzero(brow)):
    if not brow[min(H_-1,y+1),x]: put(x,y,THAT[5],THAT)
for y,x in zip(*np.nonzero(brow)):                            # Schlagschatten des Bogens aufs Dach
    for t in (1,2):
        if x>bcx and 0<=x+t<W_ and mat[y+t,x+t]==mid(THAT) and not brow[y+t,x+t] and y+t<gyy+gh+3: put(x+t,y+t,THAT[4],THAT)
for x in range(int(bcx-gw/2-2),int(bcx+gw/2+3)):               # Schatten unter dem Bogen auf Fenster
    for y in range(gyy-2,gyy+gh):
        if (not brow[y,x]) and brow[y-1,x]:
            put(x,y,THAT[5] if mat[y,x]==mid(THAT) else (PLAS[4] if mat[y,x]==mid(PLAS) else GLAS[4]),None); break
# ---------- 7. Schornstein aus Stein links, mit Kappe und Rauch
chx,chy=xl+20,14+OFF
cm=rect(chx,chy,chx+15,ridgeY(chx)+34)
fill(cm,lambda x,y: (STON[0] if (y-chy)%6==0 else STON[1]) if x<chx+5 else (STON[2] if x<chx+12 else STON[3]),STON)
for y in range(chy,ridgeY(chx)+34):
    if (y-chy)%6==5: 
        for x in range(chx,chx+16): put(x,y,STON[3],STON)
    put(chx+(7 if ((y-chy)//6)%2 else 3),y,STON[3],STON) if (y-chy)%6!=5 else None
cap=rect(chx-2,chy-4,chx+17,chy-1); fill(cap,lambda x,y:STON[0] if y==chy-4 else STON[2] if y<chy-1 else STON[4],STON)
for x in range(chx+3,chx+13): put(x,chy-4,STON[5],STON)
# Strohkragen am Fuss
for x in range(chx-3,chx+19):
    y=ridgeY(chx)+34+round(1.2*math.sin(x))
    put(x,y,THAT[1],THAT); put(x,y+1,THAT[3],THAT); put(x,y+2,THAT[5],THAT)
# Rauch: weiche, ueberlappende Woelkchen
for (px_,py,r) in ((chx+9,chy-11,4.5),(chx+14,chy-19,5.5),(chx+10,chy-27,4.2),(chx+16,chy-34,3.4)):
    pm=ell(px_,py,r,r)
    for y,x in zip(*np.nonzero(pm)):
        k=0 if (x-px_)+(y-py)<-1.5 else 1 if (x-px_)+(y-py)<2.5 else 2
        if y>=0: img[y,x]=SMOK[k]; mat[y,x]=-2
# ---------- 8. Vordach ueber der Tuer: Holzbretter auf Pfosten (von oben gesehen)
pl,pr=dx0-9,dx0+dw+8; pt,pb=wt+14,wt+28
for px_ in (pl+2,pr-5):
    pm=rect(px_,pb,px_+3,gy); fill(pm,lambda x,y:WOOD[1] if x==px_ else WOOD[2] if x<px_+3 else WOOD[3],WOOD)
    for t in range(6): put(px_+(4+t if px_<dx0 else -1-t),pb+1+t,WOOD[3],WOOD)   # Kopfbaender
roofp=poly([(pl-3,pb+1),(pr+3,pb+1),(pr+1,pt),(pl-1,pt)])
fill(roofp,lambda x,y: WOOD[4] if y>=pb else WOOD[0] if y==pt else (WOOD[1] if (x-pl)%9<5 else WOOD[2]) if (x-pl)%9!=8 else WOOD[3],WOOD)
for x in range(pl-3,pr+4): put(x,pb+2,WOOD[5],WOOD)
for x in range(pl-3,pr+4):                                     # Schatten unter dem Vordach
    for t in (3,4,5):
        if mat[pb+t,x]>=0 and mat[pb+t,x]!=mid(WOOD): shade(rect(x,pb+t,x,pb+t),1)
# ---------- 9. Bank, Laterne, Pflanzen
bx0,bx1,by=xl+16,xl+60,gy-20
for lx in (bx0+3,bx1-5):
    fill(rect(lx,by+3,lx+2,gy-1),lambda x,y:WOOD[2] if x==lx else WOOD[3],WOOD)
fill(rect(bx0,by-1,bx1,by+3),lambda x,y:WOOD[0] if y==by-1 else WOOD[1] if y<by+2 else WOOD[3],WOOD)
for x in range(bx0,bx1+1): put(x,by+4,WOOD[4],WOOD)
fill(rect(bx0+2,by-12,bx1-2,by-9),lambda x,y:WOOD[1] if y==by-12 else WOOD[2],WOOD)
fill(rect(bx0+2,by-7,bx1-2,by-5),lambda x,y:WOOD[1] if y==by-7 else WOOD[2],WOOD)
for lx in (bx0+3,bx1-5): fill(rect(lx,by-12,lx+2,by-1),lambda x,y:WOOD[2] if x==lx else WOOD[3],WOOD)
LAN=["..oo..",".oYYo.","oYyyYo","oyYYyo","oyyyyo",".oooo.","..oo.."]
lx,ly=dx0+dw+10,gy-64
for x in range(lx-3,lx+3): put(x,ly-2,STON[4],STON)
for r_,row in enumerate(LAN):
    for c_,ch in enumerate(row):
        if ch!='.': put(lx-3+c_,ly+r_,{'o':WOOD[5],'Y':YELL[0],'y':YELL[1]}[ch],YELL if ch!='o' else WOOD)

def bush(bx,by,rx,ry,F):
    bm=ell(bx,by,rx,ry)&(YY<=gy)
    fill(bm,lambda x,y: LEAF[1] if (x-bx)+(y-by)<-ry*0.6 else LEAF[2] if (x-bx)+(y-by)<ry*0.5 else LEAF[3],LEAF)
    for (ax,ay) in ((-0.4,-0.3),(0.2,-0.5),(0.45,0.1),(-0.1,0.25),(-0.6,0.2)):
        x,y=bx+ax*rx,by+ay*ry
        for (dx,dy,i) in ((0,-1,1),(-1,0,1),(1,0,2),(0,1,2),(0,0,0)): put(x+dx,y+dy,F[i],F)
bush(xl+2,gy-7,12,9,PINK); bush(xl+96,gy-6,9,7,YELL)
for x0 in (xl-10,xl+50,xr+side+2):
    for i in range(5):
        x=x0+rng.randint(-4,4)
        for t in range(rng.randint(2,4)): put(x,gy-t,LEAF[2+min(2,t)],LEAF)
# ---------- 10. Farbige Aussenkontur (dunkelster Ton des Nachbarmaterials) + Bodenschatten
al=img[...,3]>120
outl=ndi.binary_dilation(al)&~al
for y,x in zip(*np.nonzero(outl)):
    best=None
    for dy in (-1,0,1):
        for dx in (-1,0,1):
            yy,xx=y+dy,x+dx
            if 0<=yy<H_ and 0<=xx<W_ and mat[yy,xx]>=0: best=MATS[mat[yy,xx]][-1]
    if best: img[y,x]=best
# Lichtkante oben links: Kontur auf der Dachoberseite einen Ton heller
for x in range(W_):
    ys=np.nonzero(img[:,x,3]>0)[0]
    if len(ys) and mat[min(H_-1,ys[0]+1),x]==mid(THAT) and x<cx: img[ys[0],x]=THAT[4]
shm=(ell(cx+14,gy+2,(xr-xl)/2+30,7)|rect(xr+side,wt,xr+side+10,gy))&(img[...,3]==0)
img[shm]=SHAD
# Zuschneiden
ys,xs=np.nonzero(img[...,3]); out=img[max(0,ys.min()-1):ys.max()+2, max(0,xs.min()-1):xs.max()+2]
os.makedirs('/home/claude/game/figur/dinge/haeuser',exist_ok=True)
Image.fromarray(out).save('/home/claude/game/figur/dinge/haeuser/cottage.png')
# Vorschau neben Lotte, 3x
lot=Image.open('/home/claude/game/figur/lotte/idle0.png'); hs=Image.fromarray(out); sc=3
Wd=lot.width+hs.width+30; Hd=max(lot.height,hs.height)+12
cv=Image.new('RGBA',(Wd*sc,Hd*sc),(222,236,204,255))
cv.alpha_composite(hs.resize((hs.width*sc,hs.height*sc),Image.NEAREST),(8*sc,(Hd-4)*sc-hs.height*sc))
cv.alpha_composite(lot.resize((lot.width*sc,lot.height*sc),Image.NEAREST),((hs.width+18)*sc,(Hd-4)*sc-lot.height*sc))
cv.save('/home/claude/shots/Cottage-neu.png')
# 1x auf Gras
g=Image.open('/home/claude/game/figur/boden/gras_0.png').convert('RGBA')
bg=Image.new('RGBA',(Wd+20,Hd+20))
for yy in range(0,bg.height,32):
    for xx in range(0,bg.width,32): bg.alpha_composite(g,(xx,yy))
bg.alpha_composite(hs,(10,bg.height-hs.height-8)); bg.alpha_composite(lot,(hs.width+22,bg.height-lot.height-10))
bg.save('/home/claude/shots/Cottage-1x.png')
print(out.shape, len({tuple(p) for p in out.reshape(-1,4) if p[3]>200}),'Farben')
