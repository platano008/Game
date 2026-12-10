# Lotte winkt (von vorne): Arm hoch, Hand schwingt hin und her, Arm wieder runter.
import numpy as np, math, json
from PIL import Image
src=open('walkrig.py').read().split('# ---------- Laufzyklus')[0]
src=src.replace("SD=np.array(Image.open('ref/side_q.png').convert('RGBA'))","SD=np.array(Image.open('ref/side_q.png').convert('RGBA'))")
exec(src)            # Farben, capsule(), arm_draw()
FR=np.array(Image.open('ref/front_q.png').convert('RGBA'))
H_=FR.shape[0]
body=FR.copy()
# rechten Arm (Bildseite rechts) entfernen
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
CW,CH=54,100; OXF=(CW-FR.shape[1])//2; OY=CH-H_
SH=(OXF+31,OY+32)
def frame(ang,elb,blink=0):
    C=np.zeros((CH,CW,4),np.uint8)
    C[OY:OY+H_,OXF:OXF+FR.shape[1]][body[...,3]>0]=body[body[...,3]>0]
    A=np.zeros((CH+20,CW+20,4),np.uint8); arm_draw(A,(SH[0]+10,SH[1]+10),ang,elb)
    A=A[10:10+CH,10:10+CW]
    C[A[...,3]>0]=A[A[...,3]>0]
    return C
seq=[(10,0),(40,20),(75,45),(100,68)]
for i in range(8):
    seq.append((104,76+26*math.sin(2*math.pi*i/4)))
seq+= [(100,68),(75,45),(40,20),(10,0)]
frames=[frame(a,e) for a,e in seq]
D='/home/claude/game/figur/lotte'; I=json.load(open(D+'/frames.json'))
I['wave']=[]
for i,A in enumerate(frames):
    Image.fromarray(A).save(f'{D}/wave{i}.png'); I['wave'].append(dict(w=CW,h=CH,ax=CW//2,dy=0))
json.dump(I,open(D+'/frames.json','w')); print(len(frames))
