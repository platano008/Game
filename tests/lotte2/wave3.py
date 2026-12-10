# Winken, Bild fuer Bild: Koerper unter dem Arm rekonstruiert (Bluse + Rock gehen weiter),
# Pauls Original-Arm wird mit RotSprite (8x hochrechnen, drehen, runterrechnen) bewegt.
import numpy as np, math, json
from PIL import Image
FR=np.array(Image.open('ref/front_q.png').convert('RGBA')); Hh,Ww=FR.shape[:2]
def H(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)]+[255],np.uint8)
WHITE,FOLD,GREY=H('#fef8f1'),H('#dcd6d1'),H('#9f8b8e'); SK_OL=H('#261e2a')
def torso_edge(y):   # rechte Koerperkante (Bluse) je Zeile, unter dem Arm verborgen
    return {28:29,29:29,30:30,31:30,32:31}.get(y,32)
def arm_left(y): return 31 if y<34 else 32
SKIRT={44:33,45:33,46:34,47:34,48:35,49:35,50:36,51:36,52:36,53:36,54:36,55:36,56:35,57:34}
# ---- Arm-Maske aus dem Original
arm=np.zeros((Hh,Ww),bool)
for y in range(28,59):
    for x in range(30,Ww):
        p=FR[y,x]
        if not p[3]: continue
        r,g,b=[int(v) for v in p[:3]]; L=(r+g+b)/3
        dark_skirt = (L<90 and y>=44 and x<=SKIRT.get(y,0))
        sat=max(r,g,b)-min(r,g,b)
        cloth=(L>120 and sat<48)
        handpx=(y>=50 and r-b>40 and L>120)
        if y<44 and x>=arm_left(y) and cloth: arm[y,x]=True
        elif y>=44 and not dark_skirt and (cloth or handpx): arm[y,x]=True
ARM=FR.copy(); ARM[~arm]=0
# ---- Koerper ohne Arm
body=FR.copy(); body[arm]=0
for y in range(28,44):
    e=torso_edge(y)
    for x in range(20,e+1):
        if body[y,x,3]==0 or x>=e-1:
            body[y,x]= GREY if x==e else FOLD if x==e-1 else (body[y,x] if body[y,x,3] else WHITE)
    for x in range(e+1,Ww): body[y,x]=0 if not (y<31 and FR[y,x,3] and not arm[y,x]) else body[y,x]
for y,e in SKIRT.items():
    for x in range(20,e+1):
        if x==e: body[y,x]=SK_OL
        elif body[y,x,3]==0 or arm[y,x]:
            src=FR[y,x-6] if FR[y,x-6,3] and not arm[y,x-6] else body[y,x-6]
            body[y,x]=src
    for x in range(e+1,Ww): body[y,x]=0
for x in range(20,35): body[57,x]=SK_OL if x<=34 else body[57,x]
# ---- RotSprite
def scale2x(A):
    h,w,_=A.shape; P=np.pad(A,((1,1),(1,1),(0,0)),mode='edge')
    K=(P[...,0].astype(np.int64)<<24)|(P[...,1].astype(np.int64)<<16)|(P[...,2].astype(np.int64)<<8)|P[...,3]
    B,D,E,F,Hc=K[:-2,1:-1],K[1:-1,:-2],K[1:-1,1:-1],K[1:-1,2:],K[2:,1:-1]
    out=np.repeat(np.repeat(A,2,0),2,1)
    cond=(B!=Hc)&(D!=F)
    for (dy,dx,m,src) in ((0,0,cond&(D==B),P[1:-1,:-2]),(0,1,cond&(B==F),P[1:-1,2:]),(1,0,cond&(D==Hc),P[1:-1,:-2]),(1,1,cond&(Hc==F),P[1:-1,2:])):
        o=out[dy::2,dx::2]; o[m]=src[m]; out[dy::2,dx::2]=o
    return out
def rotsprite(A,ang,piv,canvas,at):
    S=scale2x(scale2x(scale2x(A))); k=8
    a=math.radians(ang); ca,sa=math.cos(a),math.sin(a)
    out=np.zeros(canvas,np.uint8)
    for Y in range(canvas[0]):
        for X in range(canvas[1]):
            # Zielpixel-Mitte -> Quelle (Pixel-Mitte)
            dx=X+0.5-at[0]; dy=Y+0.5-at[1]
            sx=(piv[0]+dx*ca-dy*sa)*k; sy=(piv[1]+dx*sa+dy*ca)*k
            ix,iy=int(sx),int(sy)
            if 0<=ix<S.shape[1] and 0<=iy<S.shape[0] and S[iy,ix,3]: out[Y,X]=S[iy,ix]
    return out
SHP=(31.5,31.0); ELB=(35.5,43.0)
upper=ARM.copy(); upper[44:]=0
fore=ARM.copy(); fore[:41]=0
# Hand aus dem Unterarm nehmen (wird pro Bild sauber eingesetzt)
for y in range(41,Hh):
    for x in range(Ww):
        p=fore[y,x]
        if p[3] and int(p[0])>150 and int(p[0])-int(p[2])>35: fore[y,x]=0
HT=[".ooo..","oSSSo.","oSSSSo","oSSsSo","oSSsso",".oSso.","..oo.."]
HCOL={'S':H('#fdddc7'),'s':H('#faad92'),'o':H('#ca6a39')}
HAND=np.zeros((len(HT),6,4),np.uint8)
for y,r in enumerate(HT):
    for x,ch in enumerate(r):
        if ch in HCOL: HAND[y,x]=HCOL[ch]
WRIST=(37.0,53.0)
def frame(a1,a2,eyes=0):
    P=14; CWp,CHp=Ww+2*P+8,Hh+2*P
    C=np.zeros((CHp,CWp,4),np.uint8)
    C[P:P+Hh,P:P+Ww][body[...,3]>0]=body[body[...,3]>0]
    sh=(SHP[0]+P,SHP[1]+P)
    # Ellenbogen-Position nach Drehung des Oberarms (Bildschirm: positive Winkel = gegen den Uhrzeigersinn)
    r=math.radians(a1); ex=ELB[0]-SHP[0]; ey=ELB[1]-SHP[1]
    el=(sh[0]+ex*math.cos(r)+ey*math.sin(r), sh[1]-ex*math.sin(r)+ey*math.cos(r))
    U=rotsprite(upper,a1,SHP,C.shape,sh)
    F=rotsprite(fore,a1+a2,ELB,C.shape,el)
    A=np.zeros_like(C)
    # Oberarm voller machen: Huelle aus Oberarm + Schulterkuppe + Achsel am Koerper, mit Stoff gefuellt
    from scipy.spatial import ConvexHull
    pts=[(x,y) for y,x in zip(*np.where(U[...,3]>0))]
    if a1>12:
        anchors=[(sh[0]-2.5,sh[1]-2.5),(sh[0]+0.5,sh[1]-3),(P+33.0,P+38.0+min(4,a1/25)),(P+31.5,P+36.0)]
        allp=np.array(pts+anchors,float)
        hull=ConvexHull(allp); eq=hull.equations
        ys,xs=np.mgrid[0:C.shape[0],0:C.shape[1]]
        inside=np.all(eq[:,0][:,None,None]*(xs+0.5)[None]+eq[:,1][:,None,None]*(ys+0.5)[None]+eq[:,2][:,None,None]<=0.3,axis=0)
        # untere Seite (zum Boden) im Schatten
        dirx,diry=math.sin(math.radians(90-a1+90)),0
        for y,x in zip(*np.where(inside)):
            if not U[y,x,3]:
                below=(y+0.5)-(sh[1]+(x+0.5-sh[0])*math.tan(math.radians(max(1,min(89,90-a1+0.0))))) if False else 0
                A[y,x]=WHITE
        # Schattenkante auf der Unterseite der Huelle
        m=inside.copy()
        for y,x in zip(*np.where(m)):
            if y+1<C.shape[0] and not m[y+1,x] and not U[y,x,3]: A[y,x]=FOLD
    for L in (U,F): A[L[...,3]>0]=L[L[...,3]>0]
    # Gelenke fuellen: Schulter und Ellenbogen rund in Ärmelweiss
    for (cx,cy,rr) in ((sh[0],sh[1]+1,3.2),(el[0],el[1],3.3)):
        for y in range(int(cy-4),int(cy+5)):
            for x in range(int(cx-4),int(cx+5)):
                if (x+0.5-cx)**2+(y+0.5-cy)**2<=rr*rr and not (A[y,x,3] and tuple(A[y,x,:3])!=tuple(WHITE[:3]) and (x+0.5-cx)**2+(y+0.5-cy)**2>(rr-1)**2):
                    A[y,x]=WHITE if (x+0.5-cx)<1 else FOLD
    # Hand am Handgelenk, in Richtung des Unterarms
    r2=math.radians(a1+a2); wx=WRIST[0]-ELB[0]; wy=WRIST[1]-ELB[1]
    wr=(el[0]+wx*math.cos(r2)+wy*math.sin(r2), el[1]-wx*math.sin(r2)+wy*math.cos(r2))
    Hn=rotsprite(HAND,a1+a2,(2.5,0.0),A.shape,wr)
    A[Hn[...,3]>0]=Hn[Hn[...,3]>0]
    # graue Linien mitten im Arm (Schnittkanten der Teile) zu Stoff machen
    mA=A[...,3]>0; Pa=np.pad(mA,1)
    inn=mA&Pa[2:,1:-1]&Pa[:-2,1:-1]&Pa[1:-1,2:]&Pa[1:-1,:-2]
    for y,x in zip(*np.where(inn)):
        if tuple(A[y,x,:3])==tuple(GREY[:3]): A[y,x]=FOLD
    # durchgehender Umriss um den ganzen Arm, nicht zum Koerper hin
    m=A[...,3]>0; Pm=np.pad(m,1); ring=(~m)&(Pm[2:,1:-1]|Pm[:-2,1:-1]|Pm[1:-1,2:]|Pm[1:-1,:-2])
    bodym=C[...,3]>0
    # innere Originalkanten an den Schnittstellen entfernen: Graue Pixel tief im Arm -> weiss
    inner=m&Pm[2:,1:-1]&Pm[:-2,1:-1]&Pm[1:-1,2:]&Pm[1:-1,:-2]
    C[m]=A[m]
    for y,x in zip(*np.where(ring)):
        if not bodym[y,x]: C[y,x]=GREY
    return C[P-2:P+Hh, :]
# ---- Sequenz
up_=[(0,0),(16,5),(34,13),(54,24),(74,38),(90,52)]
seq=up_+[(100,62+16*math.sin(2*math.pi*i/4)) for i in range(8)]+up_[::-1][:-1]
frames=[frame(a,b) for a,b in seq]
CW,CH=76,100
D='/home/claude/game/figur/lotte'; I=json.load(open(D+'/frames.json'))
import os
for f in os.listdir(D):
    if f.startswith('wave'): os.remove(os.path.join(D,f))
I['wave']=[]
for i,A in enumerate(frames):
    out=np.zeros((CH,CW,4),np.uint8)
    # unten buendig, mittig
    h,w=A.shape[:2]; P=14
    # Figur steht im Rahmen ab Spalte P; Mitte der Figur = P+Ww/2
    ox=CW//2-int(P+Ww/2); oy=CH-h
    ys,xs=np.where(A[...,3]>0)
    yy=ys+oy; xx=xs+ox; ok=(yy>=0)&(yy<CH)&(xx>=0)&(xx<CW)
    out[yy[ok],xx[ok]]=A[ys[ok],xs[ok]]
    Image.fromarray(out).save(f'{D}/wave{i}.png'); I['wave'].append(dict(w=CW,h=CH,ax=CW//2,dy=0))
json.dump(I,open(D+'/frames.json','w')); print(len(frames))
