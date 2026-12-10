# Lotte Laufzyklus von der Seite, mit Gelenken: Oberschenkel, Knie, Unterschenkel (Socke), Schuh, Arm mit Ellenbogen.
# Oberkoerper und Kopf sind Pauls Pixel; Beine und Arm werden in seinen Farben pro Bild neu gezeichnet.
import numpy as np, math, json, sys, os
from limb import limb, paste_rot, MAT
from PIL import Image
SD=np.array(Image.open('ref/side_q.png').convert('RGBA'))
def H(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)]+[255],np.uint8)
SK=[H('#fdddc7'),H('#faad92'),H('#ca6a39')]          # Haut hell, Schatten, Umriss
SO=[H('#555063'),H('#484454'),H('#383341'),H('#261e2a')]   # Socke Glanz, Grund, Schatten, Umriss
SL=[H('#fef8f1'),H('#dcd6d1'),H('#c2b6b7'),H('#9f8b8e')]   # Aermel
HIP_Y=58
# ---------- Oberkoerper ohne Arm und ohne Beine
up=SD.copy(); up[HIP_Y:]=0
arm=np.zeros(SD.shape[:2],bool)
for y in range(29,58):
    for x in range(13,26):
        p=SD[y,x]; r,g,b=int(p[0]),int(p[1]),int(p[2]); L=(r+g+b)/3
        if p[3] and ((L>150 and max(r,g,b)-min(r,g,b)<45) or (y>=52 and r>170 and r-b>35)): arm[y,x]=True
# Luecke fuellen: oben Bluse (weiss), Mitte Tasche (blau), unten Rock
BL=[H('#fef8f1'),H('#dcd6d1')]; BG=[H('#6b7da0'),H('#536182')]; RK=H('#383341')
for y in range(29,58):
    xs=[x for x in range(13,26) if arm[y,x]]
    for x in xs:
        if y<43: up[y,x]=BL[0] if x<20 else BL[1]
        elif y<54: up[y,x]=BG[0] if (x+y)%5 else BG[1]
        else: up[y,x]=RK
# Schuh-Vorlage aus dem Bild (vorderer Schuh)
shoe=np.zeros((7,14,4),np.uint8)
for y in range(78,85):
    for x in range(17,31):
        p=SD[y,x]
        if p[3] and int(p[0])>60 and int(p[0])-int(p[2])>25: shoe[y-78,x-17]=p
        elif p[3] and y>=80 and x<29 and (int(p[0])+int(p[1])+int(p[2]))<200: shoe[y-78,x-17]=p
ANK=(4,1)   # Knoechel-Punkt in der Schuh-Vorlage (x,y)
# ---------- Zeichenhilfen
def capsule(C,p0,p1,w,cols,dark=0):
    (x0,y0),(x1,y1)=p0,p1; vx,vy=x1-x0,y1-y0; L2=vx*vx+vy*vy or 1
    nx,ny=-vy,vx; nl=math.hypot(nx,ny) or 1
    for y in range(int(min(y0,y1)-w),int(max(y0,y1)+w)+1):
        for x in range(int(min(x0,x1)-w),int(max(x0,x1)+w)+1):
            t=max(0,min(1,((x-x0)*vx+(y-y0)*vy)/L2)); px,py=x0+vx*t,y0+vy*t
            dd=math.hypot(x-px,y-py)
            if dd<=w/2:
                side=((x-px)*nx+(y-py)*ny)/nl     # >0 = rechte/vordere Seite
                k=0 if side<-0.6 else 1 if side<w/2-1.6 else 2
                k=min(len(cols)-2,k+dark)
                if 0<=y<C.shape[0] and 0<=x<C.shape[1]: C[y,x]=cols[k]
def outline_mask(C,mask,col):
    P=np.pad(mask,1); ring=(~mask)&(P[2:,1:-1]|P[:-2,1:-1]|P[1:-1,2:]|P[1:-1,:-2])
    C[ring&(C[...,3]==0)]=col
def rot(img,ang,piv):
    # Pixel-Drehung (naechster Nachbar) um piv
    h,w,_=img.shape; out=np.zeros((h+8,w+8,4),np.uint8); a=math.radians(ang); ca,sa=math.cos(a),math.sin(a)
    for y in range(-4,h+4):
        for x in range(-4,w+4):
            dx,dy=x-piv[0],y-piv[1]; sx=round(piv[0]+dx*ca+dy*sa); sy=round(piv[1]-dx*sa+dy*ca)
            if 0<=sx<w and 0<=sy<h and img[sy,sx,3]: out[y+4,x+4]=img[sy,sx]
    return out,(piv[0]+4,piv[1]+4)
def leg(C,hip,thigh,bend,dark=0,TL=11,SLn=11):
    a1=math.radians(thigh); a2=math.radians(thigh-bend)
    knee=(hip[0]+TL*math.sin(a1),hip[1]+TL*math.cos(a1))
    ank=(knee[0]+SLn*math.sin(a2),knee[1]+SLn*math.cos(a2))
    L=np.zeros_like(C)
    # ein Stueck: Oberschenkel (Haut) geht am Knie ohne Naht in den Unterschenkel (Socke) ueber
    sock_start=(knee[0]+1.5*math.sin(a2),knee[1]+1.5*math.cos(a2))
    limb(L,[(hip,knee,7.2,6.6,'skin'),(sock_start,ank,6.6,6.0,'sock')],dark=dark,
         crease=(knee[0],knee[1],1.6) if bend>25 else None)
    sang=max(-35,min(30,(thigh-bend)*0.9)) if bend>8 else 0
    s,piv=rot(shoe,-sang,ANK)
    ox=round(ank[0]-piv[0]); oy=round(ank[1]-piv[1])
    ys,xs=np.where(s[...,3]>0)
    for y,x in zip(ys,xs):
        yy,xx=y+oy,x+ox
        if 0<=yy<C.shape[0] and 0<=xx<C.shape[1]:
            q=s[y,x].copy()
            if dark: q[:3]=(q[:3]*0.82).astype(np.uint8)
            L[yy,xx]=q
    C[L[...,3]>0]=L[L[...,3]>0]
    return max(np.where(L[...,3]>0)[0])
HT=[".ooo..","oSSSo.","oSSSSo","oSSsSo","oSSsso",".oSso.","..oo.."]
HCOL={'S':H('#fdddc7'),'s':H('#faad92'),'o':H('#ca6a39')}
HAND=np.zeros((len(HT),6,4),np.uint8)
for y,r in enumerate(HT):
    for x,ch in enumerate(r):
        if ch in HCOL: HAND[y,x]=HCOL[ch]
def arm_draw(C,sh,ang,elbow,attach=None):
    a1=math.radians(ang); a2=math.radians(ang+elbow)
    el=(sh[0]+11*math.sin(a1),sh[1]+11*math.cos(a1))
    wr=(el[0]+10*math.sin(a2),el[1]+10*math.cos(a2))
    s0=(sh[0]-1.5*math.sin(a1),sh[1]-1.5*math.cos(a1))
    limb(C,[(s0,el,7.5,7,'sleeve'),(el,wr,7,6.5,'sleeve')],attach=attach,crease=(el[0],el[1],1.8) if elbow>15 else None)
    for k in range(-4,5):
        for dd in (1.2,2.0):
            x=wr[0]-dd*math.sin(a2)+k*math.cos(a2)*0.5; y=wr[1]-dd*math.cos(a2)-k*math.sin(a2)*0.5
            X,Y=round(x),round(y)
            if 0<=Y<C.shape[0] and 0<=X<C.shape[1] and C[Y,X,3] and tuple(C[Y,X,:3])!=tuple(MAT['sleeve']['line'][:3]):
                C[Y,X]=MAT['sleeve']['cols'][3] if dd<1.5 else MAT['sleeve']['cols'][2]
    paste_rot(C,HAND,(2.5,0),(wr[0]-0.5*math.sin(a2),wr[1]-0.5*math.cos(a2)),-(ang+elbow))
def sway_tail(img,dx):
    if dx==0: return img
    img=img.copy(); y0,y1,x0,x1=10,34,0,13
    for y in range(y0,y1):
        t=(y-y0)/(y1-y0); sh=int(round(dx*t))
        if not sh: continue
        row=img[y,x0:x1].copy()
        for x in range(x1-x0):
            p=row[x]
            if p[3] and int(p[0])>180 and int(p[0])-int(p[2])>=50:
                xx=x0+x+sh
                if 0<=xx<img.shape[1]: img[y,xx]=p
    return img
# ---------- Laufzyklus: 8 Schluesselbilder (Kontakt, Tief, Passieren, Hoch, gespiegelt)
KEYS=[ # nahes Bein (Winkel, Kniebeuge), fernes Bein, Arm (Winkel, Ellenbogen), Zopf
 ( 26, 2, -24,12, -24, 8, 1),
 ( 16,16, -30,38, -16, 6, 1),
 (  2, 6,   6,72,   0,10, 0),
 (-14, 4,  26,40,  16,18, -1),
 (-24,12,  26, 2,  24,22, -1),
 (-30,38,  16,16,  16,18, -1),
 (  6,72,   2, 6,   0,10, 0),
 ( 26,40, -14, 4, -16, 6, 1),
]
CW,CH=54,100
frames=[]
for (aT,aB,bT,bB,arm_a,arm_e,tl) in KEYS:
    C=np.zeros((CH+20,CW,4),np.uint8); OX=(CW-SD.shape[1])//2; OY=20
    hipA=(OX+21,OY+HIP_Y-1); hipB=(OX+24,OY+HIP_Y-1)
    T=np.zeros_like(C); botB=leg(T,hipB,bT,bB,dark=1)
    T2=np.zeros_like(C); botA=leg(T2,hipA,aT,aB)
    bot=max(botA,botB)
    body=sway_tail(up,-tl if tl>0 else 0)
    U=np.zeros_like(C); U[OY:OY+body.shape[0],OX:OX+body.shape[1]]=body
    F=np.zeros_like(C)
    for L in (T,T2,U): F[L[...,3]>0]=L[L[...,3]>0]
    arm_draw(F,(OX+19,OY+31),arm_a,arm_e,attach=U[...,3]>0)
    # so verschieben, dass der tiefste Fuss auf dem Boden steht
    shift=(CH+19)-bot
    out=np.zeros((CH,CW,4),np.uint8)
    for y in range(CH):
        sy=y+ (bot-(CH-1))
        if 0<=sy<F.shape[0]: out[y]=F[sy]
    frames.append(out)
D='/home/claude/game/figur/lotte'
I=json.load(open(D+'/frames.json'))
for f in os.listdir(D):
    if f.startswith('walk') and f[4:5].isdigit(): os.remove(os.path.join(D,f))
I['walk']=[]
for i,A in enumerate(frames):
    Image.fromarray(A).save(f'{D}/walk{i}.png'); I['walk'].append(dict(w=CW,h=CH,ax=CW//2,dy=0))
json.dump(I,open(D+'/frames.json','w'))
print('ok',len(frames))
