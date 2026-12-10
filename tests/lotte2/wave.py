# Lotte winkt (von vorne) – Arm als ein Stueck, Schulter waechst in die Bluse, Hand aus Pauls Bild.
import numpy as np, math, json
from PIL import Image
from limb import *
FR=np.array(Image.open('ref/front_q.png').convert('RGBA')); H_=FR.shape[0]
# Hand (zeigt in Armrichtung nach unten), in Pauls Hautfarben: Handflaeche, Daumen rechts, Umriss orange
HT=[".ooo..",
    "oSSSo.",
    "oSSSSo",
    "oSSsSo",
    "oSSsso",
    ".oSso.",
    "..oo.."]
HC={'S':H('#fdddc7'),'s':H('#faad92'),'o':H('#ca6a39')}
hand=np.zeros((len(HT),6,4),np.uint8)
for y,r in enumerate(HT):
    for x,ch in enumerate(r):
        if ch in HC: hand[y,x]=HC[ch]
HP=(2.5,0)
body=FR.copy()
BL=[H('#fef8f1'),H('#dcd6d1'),H('#9f8b8e')]; SKD=[H('#484454'),H('#383341'),H('#261e2a')]
for y in range(29,60):
    for x in range(30,FR.shape[1]):
        p=FR[y,x]
        if not p[3]: continue
        r,g,b=int(p[0]),int(p[1]),int(p[2]); L=(r+g+b)/3; sat=max(r,g,b)-min(r,g,b)
        armpx=(L>140 and sat<50) or (r>170 and r-b>35)
        if y<44:
            edge=32+(y-30)//7
            if x<=edge: body[y,x]=BL[0] if x<edge-1 else BL[1] if x<edge else BL[2]
            else: body[y,x]=0
        else:
            edge=34 if y<58 else 33
            if armpx or x>edge:
                if x<edge: body[y,x]=SKD[0]
                elif x==edge: body[y,x]=SKD[2]
                else: body[y,x]=0
CW,CH=64,100; OXF=(CW-FR.shape[1])//2; OY=CH-H_
SH=(OXF+30.5,OY+33)
def frame(ang,elb):
    P=16; C=np.zeros((CH+2*P,CW+2*P,4),np.uint8)
    B=np.zeros_like(C); B[P+OY:P+OY+H_,P+OXF:P+OXF+FR.shape[1]]=body
    C[B[...,3]>0]=B[B[...,3]>0]
    attach=B[...,3]>0
    sh=(SH[0]+P,SH[1]+P)
    a1=math.radians(ang); a2=math.radians(ang+elb)
    el=(sh[0]+11*math.sin(a1),sh[1]+11*math.cos(a1))
    wr=(el[0]+10*math.sin(a2),el[1]+10*math.cos(a2))
    # Schulter-Ansatz etwas im Koerper, damit es hineinwaechst
    s0=(sh[0]-1.5*math.sin(a1),sh[1]-1.5*math.cos(a1))
    limb(C,[(s0,el,8.5,7.5,'sleeve'),(el,wr,7.5,7,'sleeve')],attach=attach,
         crease=(el[0],el[1],2.2) if elb>25 else None)
    # Manschette als Band quer zum Unterarm
    for k in range(-4,5):
        for dd in (1.2,2.0):
            x=wr[0]-dd*math.sin(a2)+k*math.cos(a2)*0.5; y=wr[1]-dd*math.cos(a2)-k*math.sin(a2)*0.5
            X,Y=round(x),round(y)
            if C[Y,X,3] and tuple(C[Y,X,:3])!=tuple(MAT['sleeve']['line'][:3]): C[Y,X]=MAT['sleeve']['cols'][3] if dd<1.5 else MAT['sleeve']['cols'][2]
    # Hand aus der Vorlage, in Richtung des Unterarms gedreht
    paste_rot(C,hand,HP,(wr[0]-0.5*math.sin(a2),wr[1]-0.5*math.cos(a2)),-(ang+elb))
    return C[P:P+CH,P:P+CW]
seq=[(6,4),(40,20),(75,45),(100,68)]
for i in range(8): seq.append((104,76+26*math.sin(2*math.pi*i/4)))
seq+=[(100,68),(75,45),(40,20),(6,4)]
frames=[frame(a,e) for a,e in seq]
D='/home/claude/game/figur/lotte'; I=json.load(open(D+'/frames.json'))
I['wave']=[]
for i,A in enumerate(frames):
    Image.fromarray(A).save(f'{D}/wave{i}.png'); I['wave'].append(dict(w=CW,h=CH,ax=CW//2,dy=0))
json.dump(I,open(D+'/frames.json','w')); print(len(frames))
