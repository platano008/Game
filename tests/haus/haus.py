# Haeuser frontal leicht von oben (Vorderwand gerade, Dach von oben sichtbar), Pastell, Pixelmassstab der Figuren.
import numpy as np, random, math, colorsys, os
from PIL import Image
def P_(c, sat=0.75, lift=0.32):
    r,g,b=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    h,l,s=colorsys.rgb_to_hls(r,g,b); s*=sat; l=l+(0.86-l)*lift
    r,g,b=colorsys.hls_to_rgb(h,l,s); return (round(r*255),round(g*255),round(b*255),255)
class Pix:
    def __init__(s,w,h): s.w,s.h=w,h; s.a=np.zeros((h,w,4),np.uint8)
    def set(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=c
    def rect(s,x0,y0,x1,y1,c):
        s.a[max(0,y0):min(s.h,y1+1),max(0,x0):min(s.w,x1+1)]=c
    def hline(s,x0,x1,y,c): s.rect(x0,y,x1,y,c)
    def vline(s,x,y0,y1,c): s.rect(x,y0,x,y1,c)
    def line(s,x0,y0,x1,y1,c):
        n=max(abs(x1-x0),abs(y1-y0),1)
        for i in range(n+1): s.set(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),c)
    def outline(s,c):
        m=s.a[...,3]==255; Pm=np.pad(m,1); ring=(~m)&(Pm[2:,1:-1]|Pm[:-2,1:-1]|Pm[1:-1,2:]|Pm[1:-1,:-2])
        s.a[ring&(s.a[...,3]==0)]=c
def ramp(*hexes): return [P_(h) for h in hexes]
WOOD=ramp('#e2b07a','#c99258','#a9743f','#87592f','#634023','#3f2717')
DARKW=ramp('#9c6c45','#80563a','#66432d','#4d3122','#36221a')
STONE=ramp('#ece7dc','#d2cbbd','#b3ab9b','#918a7c','#6f695e','#4b4740')
PLAST=ramp('#fbf3e2','#efe3cb','#ddcdb0')
TILE=ramp('#f3a27e','#e08562','#c76a4c','#a3523b','#7a3c2d','#55291f')
METAL=ramp('#d9dee2','#b6bec5','#939ca6','#717b86','#535b66')
THATCH=ramp('#f6dc95','#e8c574','#d3a95a','#b88d45','#946d34','#6b4d25')
BRICK=ramp('#e0907a','#c8735f','#a85a4a','#86463a')
GLASS=ramp('#e9f6f8','#c9e7ee','#a6d3df','#86bccd','#6aa2b6')
LEAF=ramp('#c8e79a','#9fd174','#78b35a','#578f48','#3e6b3d')
FL=[ramp('#ffd7e2','#ff9fb9','#e7759a'),ramp('#fff4bf','#ffe07a','#e9b84a'),ramp('#e7dcff','#c5b2f5','#9d86d8')]
OUT=P_('#3a2a22',0.8,0.0)
R=random.Random(4)
# ---------- Bausteine
def planks_v(P,x0,y0,x1,y1,pal,bw=6,rng=R):
    for x in range(x0,x1+1):
        i=(x-x0)%bw
        for y in range(y0,y1+1):
            k=1 if i==0 else 3 if i==bw-1 else 2
            P.set(x,y,pal[k])
    for b in range(x0,x1,bw):                         # Maserung + Aeste je Brett
        for _ in range((y1-y0)//14):
            gx=b+rng.randint(1,max(1,bw-2)); gy=rng.randint(y0,y1-6)
            for j in range(rng.randint(3,7)): P.set(gx,gy+j,pal[3])
        if bw>=6 and rng.random()<0.5:
            kx=b+rng.randint(2,bw-3); ky=rng.randint(y0+4,y1-4); P.set(kx,ky,pal[4]); P.set(kx,ky+1,pal[3]); P.set(kx-1,ky,pal[1])
    for x in range(x0,x1+1):                          # Abnutzung unten
        if rng.random()<0.4: P.set(x,y1,pal[4])
def stones_wall(P,x0,y0,x1,y1,pal,rng=R,big=(9,6)):
    y=y0; row=0
    while y<=y1:
        h=rng.randint(big[1]-1,big[1]+1); x=x0-rng.randint(0,big[0])
        while x<=x1:
            w=rng.randint(big[0]-3,big[0]+3); tone=rng.choice((0,0,1,-1))
            for yy in range(y,min(y1,y+h-1)+1):
                for xx in range(max(x0,x),min(x1,x+w-1)+1):
                    k=2+tone
                    if yy==y: k=1+max(0,tone)
                    if xx==x: k=min(k,1+max(0,tone)) if yy<y+h-1 else k
                    if yy==y+h-2 or xx==x+w-2: k=3+max(0,tone)
                    if yy==y+h-1 or xx==x+w-1: k=5
                    if ((xx*7+yy*13)%17==0) and k<4: k+=1
                    P.set(xx,yy,pal[max(0,min(5,k))])
            if rng.random()<0.2:                       # Moos
                P.set(x+1,y+h-2,LEAF[3]); P.set(x+2,y+h-2,LEAF[2])
            x+=w
        y+=h; row+=1
def roof_tiles(P,x0,y0,x1,y1,pal,rng=R,moss=True):
    # Ziegelreihen von oben gesehen: jede Reihe 6 hoch, runde Ziegel, unten Schatten, versetzt
    rh=6; tw=7
    for r,y in enumerate(range(y0,y1+1,rh)):
        off=(r%2)*tw//2
        for x in range(x0-off,x1+1,tw):
            tone=rng.choice((0,0,0,1,-1))
            for yy in range(y,min(y1,y+rh-1)+1):
                for xx in range(max(x0,x),min(x1,x+tw-1)+1):
                    u=xx-x; v=yy-y
                    k=2+tone
                    if v==0: k=1+tone
                    if u==0: k=1+tone
                    if u>=tw-2: k=3+tone
                    if v==rh-1: k=5                          # Schattenkante
                    elif v==rh-2: k=4
                    P.set(xx,yy,pal[max(0,min(5,k))])
    if moss:
        for _ in range((x1-x0)*(y1-y0)//160):
            x=rng.randint(x0,x1); y=rng.randint(y0,y1)
            for j in range(rng.randint(2,5)): P.set(x+j,y+(j%2),LEAF[rng.randint(2,4)])
def roof_metal(P,x0,y0,x1,y1,pal,rng=R):
    for x in range(x0,x1+1):
        i=(x-x0)%5; k=[1,0,1,2,3][i]
        for y in range(y0,y1+1): P.set(x,y,pal[k])
    for _ in range(12):                                # Rostflecken
        x=rng.randint(x0,x1); y=rng.randint(y0,y1)
        for j in range(rng.randint(1,3)): P.set(x,y+j,P_('#c98a5e')); P.set(x+1,y+j,P_('#a86a45'))
    for y in range(y0+4,y1,14):                        # Schrauben
        for x in range(x0+2,x1,10): P.set(x,y,pal[4])
def roof_thatch(P,x0,y0,x1,y1,pal,rng=R):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            k=2
            if (x*3+y*7)%5==0: k=1
            if (x*5+y*3)%7==0: k=3
            P.set(x,y,pal[k])
    for _ in range((x1-x0)*(y1-y0)//6):                # Halme
        x=rng.randint(x0,x1); y=rng.randint(y0,y1-4); ln=rng.randint(3,6)
        c=pal[rng.choice((0,1,3))]
        for j in range(ln): P.set(x+(j//3),y+j,c)
    for y in range(y0+10,y1,12):                       # Lagen-Schatten
        for x in range(x0,x1+1):
            if (x+y)%3: P.set(x,y,pal[4])
            P.set(x,y+1,pal[3])
def door(P,x0,y0,w,h,pal,rng=R,window=True):
    planks_v(P,x0,y0,x0+w-1,y0+h-1,pal,bw=5,rng=rng)
    P.rect(x0-2,y0-2,x0+w+1,y0-1,pal[3]); P.vline(x0-2,y0,y0+h-1,pal[3]); P.vline(x0+w+1,y0,y0+h-1,pal[4])
    P.vline(x0-1,y0,y0+h-1,pal[4]); P.hline(x0,x0+w-1,y0,pal[4])
    for yy in (y0+h//5, y0+h*4//5):                    # Querriegel + Scharniere
        P.hline(x0,x0+w-1,yy,pal[1]); P.hline(x0,x0+w-1,yy+1,pal[3]); P.hline(x0,x0+w-1,yy+2,pal[4])
        P.hline(x0,x0+8,yy,METAL[3]); P.hline(x0,x0+8,yy+1,METAL[4]); P.set(x0+2,yy,METAL[1])
    kx=x0+w-5; ky=y0+h//2
    P.set(kx,ky,METAL[1]); P.set(kx+1,ky,METAL[2]); P.set(kx,ky+1,METAL[3]); P.set(kx+1,ky+1,METAL[4]); P.set(kx,ky+3,METAL[4])
    if window:
        wx=x0+w//2-5; wy=y0+8
        window_(P,wx,wy,10,10,pal,panes=(2,2),shutters=False,box=False)
def window_(P,x0,y0,w,h,frame,panes=(2,2),shutters=True,box=True,rng=R):
    P.rect(x0-2,y0-2,x0+w+1,y0+h+1,frame[1]); P.hline(x0-2,x0+w+1,y0+h+1,frame[4]); P.vline(x0+w+1,y0-2,y0+h+1,frame[3])
    P.hline(x0-3,x0+w+2,y0+h+2,frame[2]); P.hline(x0-3,x0+w+2,y0+h+3,frame[4])   # Fensterbank
    for y in range(y0,y0+h):
        for x in range(x0,x0+w):
            t=(x-x0)/w+(y-y0)/h
            k=0 if t<0.45 else 1 if t<0.9 else 2 if t<1.4 else 3
            P.set(x,y,GLASS[k])
    # Spiegelung (diagonale Lichtstreifen)
    for i in range(min(w,h)):
        if 1<i<w-1: P.set(x0+i,y0+h-1-i-2,GLASS[0])
    P.set(x0+1,y0+1,(255,255,255,255)); P.set(x0+2,y0+1,(255,255,255,255)); P.set(x0+1,y0+2,(255,255,255,255))
    # Sprossen
    for i in range(1,panes[0]): P.vline(x0+i*w//panes[0],y0,y0+h-1,frame[2])
    for i in range(1,panes[1]): P.hline(x0,x0+w-1,y0+i*h//panes[1],frame[2])
    # Vorhang innen links
    for y in range(y0,y0+h-2): P.set(x0,y,P_('#f4e4e9')); 
    if shutters:
        for sx in (x0-2-6,x0+w+2):
            planks_v(P,sx,y0-2,sx+5,y0+h+1,frame,bw=3,rng=rng)
            P.hline(sx,sx+5,y0+2,frame[4]); P.hline(sx,sx+5,y0+h-3,frame[4])
    if box:
        bx0,bx1,by=x0-3,x0+w+2,y0+h+4
        P.rect(bx0,by,bx1,by+4,DARKW[1]); P.hline(bx0,bx1,by,DARKW[0]); P.hline(bx0,bx1,by+4,DARKW[3])
        for x in range(bx0,bx1+1,2):                  # Blumen im Kasten
            fl=rng.choice(FL); hh=rng.randint(2,4)
            P.set(x,by-1,LEAF[2]); P.set(x+1,by-1,LEAF[3]); P.set(x,by-2,LEAF[1])
            if rng.random()<0.6: P.set(x,by-hh,fl[1]); P.set(x+1,by-hh,fl[2]); P.set(x,by-hh-1,fl[0])
def shadow(P,x0,y0,x1,y1):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if 0<=x<P.w and 0<=y<P.h and P.a[y,x,3]==0: P.a[y,x]=(30,40,40,70)
def grass_tufts(P,xs,y):
    for x in xs:
        for j,(dx,h) in enumerate(((-1,2),(0,4),(1,3))):
            for i in range(h): P.set(x+dx,y-i,LEAF[2] if i<h-1 else LEAF[1])
