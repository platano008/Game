# Cottage mit Strohdach, 3/4-Ansicht (Front + Seite nach hinten), nach ANLEITUNG-PIXELART.md
import numpy as np, random, math, os
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
def H(h): h=h.lstrip('#'); return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),255)
def ramp(*hs): return [H(h) for h in hs]
THAT =ramp('#fff4c2','#f9df98','#efc677','#d9a865','#b88459','#8f6152','#6a4549')
PLAS =ramp('#fffaf0','#f6ecda','#e8d9c4','#cdb9a8','#a8929a','#7b6576')
STON =ramp('#eef0ec','#d8d8d4','#bdbac0','#9d97a6','#7c7488','#5c5468')
WOOD =ramp('#f1c99c','#d9a47a','#bb8163','#94615c','#704a51','#563a44')
DOOR =ramp('#dff3e6','#b6dfca','#8fc5b0','#6ea0a0','#557a8a','#435a6e')
GLAS =ramp('#ffffff','#d9f1f7','#b3dcec','#8fbedd','#6d93bf','#566d9a')
LEAF =ramp('#e1f5b0','#b9e28e','#8ec777','#66a36c','#4b7f66','#3b5b56')
PINK =ramp('#ffe0ec','#ffb3cf','#f088ae','#c76490','#9a4f78')
YELL =ramp('#fff8c8','#ffe27a','#f2bf55','#c98f4a','#9a6a46')
LAV  =ramp('#f1e8ff','#d4c2f5','#b29ee3','#8c7cc2','#6a5e9a')
RED  =ramp('#ffd6cc','#ff9c8a','#e8705f','#b9525a','#8a3f50')
MATS=[THAT,PLAS,STON,WOOD,DOOR,GLAS,LEAF,PINK,YELL,LAV,RED]
MI={id(m):i for i,m in enumerate(MATS)}
W_,H_=270,282
M=np.full((H_,W_),-1,int); T=np.zeros((H_,W_),int); SPEC=np.zeros((H_,W_,4),np.uint8)  # SPEC: Rauch/Schatten
rng=random.Random(11)
class Surf:
    """Flaeche in eigenen (u,h)-Koordinaten; h=0 unten. mapping -> Bildschirm."""
    def __init__(s,w,h,mapf,shade=0): s.w,s.h=w,h; s.m=np.full((h,w),-1,int); s.t=np.zeros((h,w),int); s.map=mapf; s.sh=shade
    def px(s,u,h,mat,tone):
        u=int(round(u)); h=int(round(h))
        if 0<=u<s.w and 0<=h<s.h: s.m[h,u]=MI[id(mat)]; s.t[h,u]=tone
    def get(s,u,h): 
        return (s.m[h,u],s.t[h,u]) if 0<=u<s.w and 0<=h<s.h else (-1,0)
    def rect(s,u0,h0,u1,h1,mat,fn):
        for h in range(h0,h1+1):
            for u in range(u0,u1+1): s.px(u,h,mat,fn(u,h) if callable(fn) else fn)
    def blit(s,clip=None):
        for h in range(s.h):
            for u in range(s.w):
                if s.m[h,u]<0: continue
                if clip is not None and not clip(u,h): continue
                x,y=s.map(u,h)
                if 0<=x<W_ and 0<=y<H_:
                    R=MATS[s.m[h,u]]; M[y,x]=s.m[h,u]; T[y,x]=min(len(R)-2,s.t[h,u]+s.sh)
def sput(x,y,mat,tone):
    x=int(round(x)); y=int(round(y))
    if 0<=x<W_ and 0<=y<H_: M[y,x]=MI[id(mat)]; T[y,x]=tone
def darken(x,y,k=1):
    if 0<=x<W_ and 0<=y<H_ and M[y,x]>=0: T[y,x]=min(len(MATS[M[y,x]])-2,T[y,x]+k)
# ---------------- Geometrie
OX,OY=60,-30                         # Tiefe nach hinten: 2:1 nach rechts oben
xl,xr=34,164; FW=xr-xl
gy=262; WH=104; wt=gy-WH              # Wandhoehe 104, Tuer 92
G=66
apexY=wt+OY//2-G
# ---------------- Wand-Textur (gemeinsam fuer Front und Seite)
def wall_tex(S,W,Hh,seed,quoin_l=True,quoin_r=True):
    r=random.Random(seed)
    S.rect(0,0,W-1,Hh-1,PLAS,1)
    # Putz-Steine in Clustern (unregelmaessig, Licht oben links)
    clusters=[(r.randint(14,W-20),r.randint(16,Hh-24)) for _ in range(3)]
    for (cu,ch) in clusters:
        for _ in range(r.randint(3,5)):
            su=cu+r.randint(-10,10); sh=ch+r.randint(-8,8); w=r.randint(6,10); hh=r.randint(4,5)
            for u in range(su,su+w):
                for h in range(sh,sh+hh):
                    if (u-su in (0,w-1)) and (h-sh in (0,hh-1)): continue
                    if S.get(u,h)[0]!=MI[id(PLAS)]: continue
                    k=2
                    if h==sh+hh-1 or u==su: k=1
                    if h==sh or u==su+w-1: k=3
                    S.px(u,h,PLAS,k)
    # Sockel: grobe, unterschiedliche Steine
    h=0; row=0
    while h<13:
        hh=r.randint(5,7); u=-r.randint(0,6)
        while u<W:
            w=r.randint(8,15)
            for uu in range(u,u+w):
                for k in range(h,min(13,h+hh)):
                    t=2
                    if k==min(12,h+hh-1) or uu==u: t=1
                    if k==h or uu==u+w-1: t=4
                    if (uu+k*3)%11==0 and t==2: t=3
                    if 0<=uu<W: S.px(uu,k,STON,t)
            if r.random()<0.35:                       # Moos
                for _ in range(4): S.px(u+r.randint(1,w-2),h+r.randint(0,2),LEAF,r.randint(2,3))
            u+=w
        h+=hh; row+=1
    # Eckquader
    def quo(u0,right):
        h=13; i=0
        while h<Hh-2:
            hh=9; w=14 if i%2==0 else 9
            ua=u0 if not right else u0-w+1
            for uu in range(ua,ua+w):
                for k in range(h,min(Hh,h+hh)):
                    t=1
                    if k==h+hh-1 or uu==ua: t=0
                    if k==h or uu==ua+w-1: t=3
                    if t==1 and (uu*5+k*3)%13==0: t=2
                    S.px(uu,k,STON,t)
            h+=hh; i+=1
    if quoin_l: quo(0,False)
    if quoin_r: quo(W-1,True)
def window(S,u0,h0,w=22,hh=24,shut=None,box=True,curtain=PINK,seed=1):
    """h0 = Unterkante des Glases"""
    r=random.Random(seed)
    S.rect(u0-3,h0+hh+1,u0+w+2,h0+hh+4,STON,lambda u,h: 0 if h==h0+hh+4 else 1 if h>h0+hh+1 else 3)     # Sturz
    S.rect(u0-1,h0,u0+w,h0+hh,WOOD,lambda u,h: 2 if u<u0+w//2 else 3)                                 # Rahmen
    for u in range(u0+2,u0+w-2):
        for h in range(h0+2,h0+hh-2):
            k=2 if h>h0+hh*0.45 else 3
            if h>h0+hh-5 or u<u0+4: k=4                           # Nische oben/links
            elif 6<=(u-u0)+(h0+hh-h)<=8 or (u-u0)+(h0+hh-h)==11: k=1
            S.px(u,h,GLAS,k)
            if curtain and (u<u0+5 or u>u0+w-6) and h>h0+hh*0.35 and h<h0+hh-4: S.px(u,h,curtain,1 if (u+h)%3 else 2)
    for h in range(h0+2,h0+hh-2): S.px(u0+w//2,h,WOOD,1); S.px(u0+w//2-1,h,WOOD,2)
    for u in range(u0+2,u0+w-2): S.px(u,h0+hh//2,WOOD,1); S.px(u,h0+hh//2-1,WOOD,3)
    if r.random()<0.6:                                            # Topfpflanze innen
        pu=u0+w-8
        for (du,dh,m,t) in ((0,3,RED,2),(1,3,RED,3),(2,3,RED,3),(0,4,RED,1),(1,4,RED,2),(2,4,RED,2),(1,5,LEAF,2),(0,6,LEAF,1),(2,6,LEAF,3),(1,7,LEAF,2),(-1,7,LEAF,2),(3,7,LEAF,3)):
            S.px(pu+du,h0+dh,m,t)
    S.rect(u0-3,h0-3,u0+w+2,h0-1,STON,lambda u,h: 0 if h==h0-1 else 2 if h==h0-2 else 4)            # Bank
    if shut:
        for su in (u0-11,u0+w+2):
            S.rect(su,h0,su+8,h0+hh,shut,lambda u,h: 3 if u in (su,su+8) or h in (h0,h0+hh) else (1 if (h-h0)%5 else 2))
            for h in (h0+hh//3,h0+2*hh//3): S.px(su+(8 if su<u0 else 0),h,STON,4)
    if box:
        b0=h0-11
        S.rect(u0-3,b0,u0+w+2,b0+6,WOOD,lambda u,h: 1 if h==b0+6 else 3 if h==b0 else (2 if (u-u0)%9 else 3))
        for u in range(u0-4,u0+w+4):
            for t in range(r.randint(1,4)): S.px(u,b0+7+t,LEAF,1+min(3,t+r.randint(0,1)))
            if r.random()<0.3:
                for t in range(r.randint(2,5)): S.px(u,b0+5-t,LEAF,2+r.randint(0,1))   # Ranken
        cols=[PINK,YELL,LAV,PINK,RED]
        for k,u in enumerate(range(u0-2,u0+w+2,4)):
            F=cols[(k+seed)%len(cols)]; h=b0+9+r.randint(0,3)
            for (du,dh,t) in ((0,1,1),(-1,0,1),(1,0,2),(0,-1,2),(0,0,0)): S.px(u+du,h+dh,F,t)
# ---------------- Seitenwand (Giebelseite rechts), Bildschirm: x=xr+u, y=gy-h-u/2
SW=OX; SH=WH+G+OY//2*-1+4
side=Surf(SW+1,WH+G+20,lambda u,h:(xr+u,gy-h-u//2),shade=2)
wall_tex(side,SW+1,WH,5,quoin_l=False,quoin_r=True)
# Giebeldreieck: Fachwerk in Holz + Putz
apexH=(gy-OX//2//1)-apexY- (0)            # h der Spitze bei u=30
apexH=(gy-30)-apexY
for u in range(SW+1):
    top=WH+(apexH-WH)*(1-abs(u-30)/30)
    for h in range(WH,int(top)+1): side.px(u,h,PLAS,1)
for u in range(SW+1): 
    for h in range(WH-3,WH+1): side.px(u,h,WOOD,2 if h>WH-2 else 3)              # Schwelle
for u in (29,30,31): 
    for h in range(WH,apexH): side.px(u,h,WOOD,2 if u<31 else 3)
for t in range(26):                                                          # Streben
    for k in range(3):
        side.px(29-t*0.95-k,WH+1+t*0.9,WOOD,2+(k==2)); side.px(31+t*0.95+k,WH+1+t*0.9,WOOD,2+(k==2))
window(side,36,WH+14,12,14,box=False,curtain=None,seed=4)   # kleines Giebelfenster
window(side,18,40,22,22,shut=DOOR,box=True,seed=7)
# ---------------- Front
front=Surf(FW+1,WH,lambda u,h:(xl+u,gy-h),shade=0)
wall_tex(front,FW+1,WH,9)
window(front,18,44,22,24,box=True,seed=2)
window(front,54,44,22,24,box=True,seed=3)
# Tuer mit Steinbogen
du0,dw,dh=FW-44,30,92
def inarch(u,h,u0,w,top):
    r=w/2; 
    if h<top-r: return u0<=u<u0+w
    return (u-(u0+(w-1)/2))**2+(h-(top-r))**2<=r*r and h<=top
for u in range(du0-5,du0+dw+5):
    for h in range(3,dh+8):
        if inarch(u,h,du0-5,dw+10,dh+6):
            ang=math.atan2(h-(dh-10),u-(du0+dw/2)); k=1 if int(ang*6)%2 else 2
            if not inarch(u,h,du0-4,dw+8,dh+5): k=4
            front.px(u,h,STON,k)
for u in range(du0,du0+dw):
    for h in range(3,dh+1):
        if inarch(u,h,du0,dw,dh):
            uu=u-du0; k=2 if uu%7<5 else 1
            if uu%7==6: k=3
            if u<du0+2 or h>dh-3 and not inarch(u,h+3,du0,dw,dh): k=4
            if not inarch(u,h,du0+1,dw-2,dh-1): k=4
            front.px(u,h,DOOR,k)
for hh in (dh-26,20):
    for u in range(du0+1,du0+19): front.px(u,hh,STON,4); front.px(u,hh-1,STON,3)
    front.px(du0+19,hh,STON,3); front.px(du0+19,hh-1,STON,4)
for r_,row in enumerate(["oooooooo","oGGoGGGo","oGGoGGGo","oooooooo","oGGoGGGo","oooooooo"]):
    for c_,ch in enumerate(row): front.px(du0+11+c_,dh-14-r_,DOOR if ch=='o' else GLAS,4 if ch=='o' else (1 if c_<4 else 2))
for r_,row in enumerate([".oo.","oYyo","oyyo",".oo."]):
    for c_,ch in enumerate(row):
        if ch!='.': front.px(du0+dw-8+c_,44-r_,YELL,{'o':3,'Y':1,'y':2}[ch])
# Efeu an der linken Ecke
rr=random.Random(21); vine=[(2,4)]
for i in range(70):
    u,h=vine[-1]; nu=max(0,min(20,u+rr.choice((-1,0,0,1)))); nh=h+1
    vine.append((nu,nh))
for (u,h) in vine:
    front.px(u,h,LEAF,4)
    if rr.random()<0.55:
        for (du_,dh_,t) in ((1,0,2),(2,0,2),(1,1,1),(2,1,2),(1,-1,3),(3,0,3)): front.px(u+du_*(1 if rr.random()<.5 else -1),h+dh_,LEAF,t)
# Laterne neben der Tuer
LAN=["..oo..",".oYYo.","oYyyYo","oyYYyo","oyyyyo",".oooo.","..oo.."]
lu,lh=7,70
for c in range(-3,3): side.px(lu+c,lh+2,STON,4)
for r_,row in enumerate(LAN):
    for c_,ch in enumerate(row):
        if ch!='.': side.px(lu-3+c_,lh-r_,WOOD if ch=='o' else YELL,{'o':5,'Y':0,'y':1}[ch]-(2 if ch!='o' else 0))
# ---------------- Ecklinie Front/Seite (Kante)
side.blit(); front.blit()
for y in range(wt-1,gy): sput(xr,y,STON,4)
# ---------------- Dach: vordere Flaeche als Ebene (a,b), b=0 Traufe, b=RH First
o=12; eaveY=wt+6
RH=eaveY-apexY; RW=FW+2*o
shx=lambda b: round(b*(OX/2)/RH)
roof=Surf(RW+1,RH+1,lambda a,b:(xl-o+a+shx(b),eaveY-b),shade=0)
def thatch_tone(a,b):
    wob=round(1.6*math.sin(a*0.22+b*0.05))
    for ly in (26,52):
        d=b-ly-wob
        if 0<=d<=2: return 1
        if -3<=d<0: return 4 if d==-1 else 3
    c=1 if b>RH-30 else 2
    if a<5: c=max(0,c-1)
    if a>RW-14: c+=1
    if a>RW-5: c+=1
    return min(5,c)
for b in range(RH+1):
    for a in range(RW+1):
        # weiche Ecken oben
        if b>RH-9 and (a<9-(RH-b) or a>RW-9+(RH-b)): 
            if (a-9)**2+(b-(RH-9))**2>81 and a<9: continue
            if (a-(RW-9))**2+(b-(RH-9))**2>81 and a>RW-9: continue
        roof.px(a,b,THAT,thatch_tone(a,b))
# Traufe: dicke, wellige Unterkante
for a in range(RW+1):
    wv=round(1.2*math.sin(a*0.45))+(1 if (a//5)%3==0 else 0)
    for b in range(0,6+wv):
        roof.px(a,b,THAT,5 if b==0 else 4 if b<3 else 3)
    if wv>0: roof.px(a,-1,THAT,5)
# Halme in Clustern (folgen der Dachneigung)
for _ in range(260):
    a=rng.randint(2,RW-2); b=rng.randint(8,RH-12)
    m,t=roof.get(a,b)
    if m<0: continue
    L=rng.randint(2,4); k=min(5,t+1) if rng.random()<0.6 else max(0,t-1)
    for i in range(L): roof.px(a,b-i,THAT,k)
# Moosflecken
for (ma,mb) in ((30,14),(112,40),(70,8)):
    for _ in range(16): roof.px(ma+rng.randint(-5,5),mb+rng.randint(-2,3),LEAF,rng.randint(2,4))
# Firstwulst mit Rautenmuster (Liggers)
for a in range(4,RW-3):
    for b in range(RH-10,RH+1):
        m,_=roof.get(a,b)
        if m<0: continue
        k=1 if b>RH-3 else 2
        if b==RH-10 or b==RH-9: k=4 if b==RH-10 else 3
        dd=(a+ (b-(RH-10)))%10; ee=(a-(b-(RH-10)))%10
        if (dd==0 or ee==0) and RH-8<=b<=RH-2: k=4
        roof.px(a,b,THAT,k)
    sc=a%10
    if sc in (4,5,6): roof.px(a,RH-11,THAT,3); roof.px(a,RH-12,THAT,5)
roof.blit()
# ---------------- hintere Dachkante ueber dem Giebel (Dachdicke)
A=(xl-o+RW+shx(RH)+1,apexY-1)                 # rechtes Firstende
B=(xr+OX+o, wt+OY+6)                          # hintere Traufecke
gap=(xr+OX/2,apexY+2)                        # Giebelspitze
for i in range(0,101):
    t=i/100
    x=A[0]+(B[0]-A[0])*t; y=A[1]+(B[1]-A[1])*t
    # Dicke senkrecht zur Kante
    for k in range(0,16):
        px_=x-k*0.85; py=y+k*0.5
        tone=1 if k<3 else 2 if k<7 else 3 if k<12 else 4
        if k==15: tone=5
        if t>0.92 and k>8: continue
        sput(px_,py,THAT,tone)
    if i%6==0:
        for k in range(4,9): sput(x-k*0.85+0.5,y+k*0.5-1,THAT,3)
# Traufe hinten
for x in range(int(B[0])-14,int(B[0])+1):
    for y in range(int(B[1])-1,int(B[1])+5): 
        if M[y,x]<0 or M[y,x]==MI[id(THAT)]: sput(x,y,THAT,4 if y<B[1]+3 else 5)
# Schatten der Traufe auf den Waenden
for x in range(xl,xr+OX+1):
    ys=[y for y in range(wt-50,gy) if M[y,x]==MI[id(THAT)]]
    if not ys: continue
    yb=max(ys)
    for t in range(1,6):
        if yb+t<H_ and M[yb+t,x]>=0 and M[yb+t,x]!=MI[id(THAT)]: darken(x,yb+t,2 if t<3 else 1)
# ---------------- Gaube mit Augenbrauen-Bogen
ga,gb=60,46; gw,gh=26,20
cxs,cys=roof.map(ga+gw//2,gb)
gx=int(cxs-gw/2); gyy=int(cys-gh)
for x in range(gx-2,gx+gw+2):
    for y in range(gyy,gyy+gh+2): sput(x,y,PLAS,1 if x<gx+gw//2 else 2)
for x in range(gx,gx+gw):
    for y in range(gyy+3,gyy+gh):
        k=2
        if x in (gx,gx+gw-1) or y in (gyy+3,gyy+gh-1): sput(x,y,WOOD,2); continue
        if y<gyy+6 or x<gx+3: k=4
        elif 5<=(x-gx)+(y-gyy-3)<=7: k=1
        elif y>gyy+12: k=3
        sput(x,y,GLAS,k)
for y in range(gyy+4,gyy+gh-1): sput(gx+gw//2,y,WOOD,1)
for x in range(gx+1,gx+gw-1): sput(x,gyy+11,WOOD,1)
bcx,bcy=gx+gw/2,gyy+9
YY,XX=np.mgrid[0:H_,0:W_]
brow=(((XX-bcx)/(gw/2+15))**2+((YY-bcy)/21)**2<=1)&~(((XX-bcx)/(gw/2+2))**2+((YY-bcy-3)/13)**2<=1)&(YY<gyy+gh+2)
for y,x in zip(*np.nonzero(brow)):
    k=0 if (y<bcy-14 and x<bcx) else 1 if y<bcy-8 else 2 if x<bcx+gw/2 else 3
    if not brow[y-1,x]: k=1 if x<bcx+6 else 2
    if not brow[min(H_-1,y+1),x]: k=5
    sput(x,y,THAT,k)
for y,x in zip(*np.nonzero(brow)):
    if x>bcx:
        for t in (1,2):
            if not brow[y+t,x+t] and M[y+t,x+t]==MI[id(THAT)] and y+t<gyy+gh+2: darken(x+t,y+t,2)
for x in range(gx,gx+gw):
    for y in range(gyy,gyy+gh):
        if not brow[y,x] and brow[y-1,x]: darken(x,y,2); darken(x,y+1,1); break
for x in range(gx-3,gx+gw+3): sput(x,gyy+gh+2,THAT,4); sput(x,gyy+gh+3,THAT,5)
# ---------------- Schornstein (auf dem First links) + Rauch
cha=26; chx,chyb=roof.map(cha,RH-6); chx=int(chx); chyb=int(chyb)
chy=chyb-30; cw=16; cd=6
for x in range(chx,chx+cw):
    for y in range(chy,chyb+1):
        r_=(y-chy)//5; k=1
        if (y-chy)%5==4: k=3
        elif (x-chx+r_*4)%8==7: k=3
        elif (y-chy)%5==0: k=0
        sput(x,y,STON,k)
for i in range(cd):                                 # Seitenflaeche des Schornsteins
    for y in range(chy-i//2,chyb-i//2+1):
        k=3 if (y-chy)%5!=4 else 4
        sput(chx+cw+i,y,STON,k)
for x in range(chx-2,chx+cw+cd+1):
    for y in range(chy-5,chy):
        if x>chx+cw and y<chy-5+(x-chx-cw)//2*0: pass
        sput(x,y,STON,0 if y==chy-5 else 1 if y<chy-2 else 4)
for x in range(chx+3,chx+cw-3): sput(x,chy-5,STON,5); sput(x,chy-4,STON,4)
for x in range(chx-3,chx+cw+cd+2):                 # Strohkragen
    y=chyb+round(1.2*math.sin(x))
    sput(x,y,THAT,1); sput(x,y+1,THAT,3); sput(x,y+2,THAT,5)
def puff(cx_,cy_,r):
    for y in range(int(cy_-r-1),int(cy_+r+2)):
        for x in range(int(cx_-r-1),int(cx_+r+2)):
            if 0<=y<H_ and (x-cx_)**2+(y-cy_)**2<=r*r:
                d=(x-cx_)+(y-cy_)
                SPEC[y,x]=(255,255,255,215) if d<-1.5 else (238,240,248,205) if d<2.5 else (214,218,232,195)
for (px_,py0,r) in ((chx+9,chy-11,4.5),(chx+15,chy-19,5.5),(chx+11,chy-28,4.3),(chx+18,chy-35,3.4),(chx+14,chy-41,2.4)): puff(px_,py0,r)
# ---------------- Vordach ueber der Tuer (Holz, ragt nach vorn)
dxs0=xl+du0; pa,pb_=dxs0-2,dxs0+dw+22; py=gy-dh-12
depth=14
for x in range(pa,pb_+1):
    for k in range(depth):               # Brettflaeche von oben, ragt nach vorn-links
        X=x-k; Y=py+k//2+2
        tone=1 if (x-pa)%8<4 else 2
        if (x-pa)%8==7: tone=3
        if k==0: tone=3
        sput(X,Y,WOOD,tone)
    sput(x-depth,py+depth//2+2,WOOD,4); sput(x-depth,py+depth//2+3,WOOD,4); sput(x-depth,py+depth//2+4,WOOD,5)
for k in range(depth): 
    for t in range(3): sput(pb_-k,py+k//2+2+t+1,WOOD,4)
for (pxp) in (pa-depth+2,pb_-depth-2):        # Pfosten bis zum Boden vor der Wand
    for y in range(py+depth//2+5,gy+depth//2):
        for t in range(3): sput(pxp+t,y,WOOD,1 if t==0 else 2 if t==1 else 3)
    for t in range(5): sput(pxp+3+t,py+depth//2+5+t,WOOD,3)
for x in range(pa-depth,pb_):                  # Schatten unter dem Vordach
    for t in (5,6,7):
        y=py+depth//2+t
        if M[y,x] in (MI[id(STON)],MI[id(DOOR)],MI[id(PLAS)]): darken(x,y,1)
# ---------------- Boden-Details: Stufe, Fussmatte, Weg, Holzstapel, Giesskanne, Blumen
for x in range(dxs0-6,dxs0+dw+6):
    for y in range(gy-3,gy+3): sput(x,y,STON,0 if y==gy-3 else 1 if y<gy+1 else 3)
for x in range(dxs0+4,dxs0+dw-4):
    for y in range(gy+3,gy+6): sput(x-2,y,RED,2 if (x+y)%2 else 3)
for (sx,sy,w) in ((dxs0+6,gy+9,12),(dxs0-4,gy+15,11),(dxs0+8,gy+18,10)):
    for x in range(sx,sx+w):
        for y in range(sy,sy+4):
            if (x in (sx,sx+w-1)) and y in (sy,sy+3): continue
            sput(x,y,STON,1 if y==sy else 2 if y<sy+3 else 4)
# Regentonne an der Ecke
tx0,tw=xr+4,18; tb=gy-1
for x in range(tx0,tx0+tw):
    u=(x-tx0)/tw
    for y in range(tb-24,tb+1):
        k=0 if u<0.2 else 1 if u<0.5 else 2 if u<0.8 else 3
        if (tb-y) in (4,5,18,19): sput(x,y,STON,k+1); continue
        sput(x,y,WOOD,k+1)
for x in range(tx0+1,tx0+tw-1):
    for y in range(tb-27,tb-23): sput(x,y,GLAS,1 if y==tb-27 else 2)
for x in range(tx0,tx0+tw): sput(x,tb-28,WOOD,1)
# Giesskanne + Blumenbeet vorn links
gx0,gy0=xl+6,gy+6
for x in range(gx0,gx0+12):
    for y in range(gy0-11,gy0): sput(x,y,GLAS,2 if x<gx0+4 else 3 if x<gx0+9 else 4)
for i in range(8): sput(gx0+12+i,gy0-6-i,GLAS,3); sput(gx0+12+i,gy0-5-i,GLAS,4)
for x in range(gx0+2,gx0+10): sput(x,gy0-14,GLAS,3) if x in (gx0+2,gx0+9) else sput(x,gy0-15,GLAS,3)
for (bx,by,F) in ((xl+40,gy+6,PINK),(xl+56,gy+8,LAV),(xr+8,gy+2,YELL),(xr+36,gy-14,PINK)):
    for _ in range(18):
        x=bx+rng.randint(-8,8); y=by+rng.randint(-5,2)
        for t in range(rng.randint(2,4)): sput(x,y-t,LEAF,1+min(3,t))
    for _ in range(6):
        x=bx+rng.randint(-7,7); y=by+rng.randint(-8,-3)
        for (dx,dy,t) in ((0,-1,1),(-1,0,1),(1,0,2),(0,1,2),(0,0,0)): sput(x+dx,y+dy,F,t)
for x0 in (xl-10,xl+80,xr+56):
    for i in range(6):
        x=x0+rng.randint(-5,5); yb=gy if x<xr else gy-(x-xr)//2
        for t in range(rng.randint(2,4)): sput(x,yb-t+2,LEAF,2+min(2,t))
# ---------------- Farben setzen, Konturen, Schatten
img=np.zeros((H_,W_,4),np.uint8)
for y,x in zip(*np.nonzero(M>=0)): img[y,x]=MATS[M[y,x]][T[y,x]]
al=img[...,3]>0
outl=ndi.binary_dilation(al)&~al
for y,x in zip(*np.nonzero(outl)):
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
        yy,xx=y+dy,x+dx
        if 0<=yy<H_ and 0<=xx<W_ and M[yy,xx]>=0: img[y,x]=MATS[M[yy,xx]][-1]; break
# Bodenschatten (nach rechts unten)
sh=np.zeros((H_,W_),bool)
for x in range(xl-6,xr+OX+22):
    yb=gy+3 if x<xr else gy+3-(x-xr)//2
    for y in range(yb-2,yb+8):
        if 0<=y<H_ and (x<xr+OX+16): sh[y,x]=True
sh&=img[...,3]==0
img[sh]=(84,78,110,64)
sp=SPEC[...,3]>0; img[sp]=SPEC[sp]
ys,xs=np.nonzero(img[...,3]); out=img[max(0,ys.min()-1):ys.max()+2, max(0,xs.min()-1):xs.max()+2]
os.makedirs('/home/claude/game/figur/dinge/haeuser',exist_ok=True)
Image.fromarray(out).save('/home/claude/game/figur/dinge/haeuser/cottage.png')
lot=Image.open('/home/claude/game/figur/lotte/idle0.png'); hs=Image.fromarray(out); sc=3
Wd=lot.width+hs.width+30; Hd=max(lot.height,hs.height)+12
cv=Image.new('RGBA',(Wd*sc,Hd*sc),(222,236,204,255))
cv.alpha_composite(hs.resize((hs.width*sc,hs.height*sc),Image.NEAREST),(8*sc,(Hd-4)*sc-hs.height*sc))
cv.alpha_composite(lot.resize((lot.width*sc,lot.height*sc),Image.NEAREST),((hs.width+18)*sc,(Hd-4)*sc-lot.height*sc))
cv.save('/home/claude/shots/Cottage-3d.png')
g=Image.open('/home/claude/game/figur/boden/gras_0.png').convert('RGBA')
bg=Image.new('RGBA',(Wd+20,Hd+20))
for yy in range(0,bg.height,32):
    for xx in range(0,bg.width,32): bg.alpha_composite(g,(xx,yy))
bg.alpha_composite(hs,(10,bg.height-hs.height-8)); bg.alpha_composite(lot,(hs.width+22,bg.height-lot.height-10))
bg.save('/home/claude/shots/Cottage-3d-1x.png')
print(out.shape)
