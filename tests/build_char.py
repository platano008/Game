# Mira ganz aus Pauls Bild (vorne + Seite, 1 Pixel = 1 Kunst-Pixel). Bewegungen entstehen,
# indem Kopf, Kleid und Beine als Teile verschoben werden – die Pixel selbst bleiben seine.
import numpy as np, json, os
from PIL import Image
import sys
CFG=json.load(open(sys.argv[1]))
OUT=CFG['out']
os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT): os.remove(os.path.join(OUT,f))
FR=np.array(Image.open(CFG['front']).convert('RGBA'))
SD=np.array(Image.open(CFG['side']).convert('RGBA'))
HIP=CFG['hip']
# Seite unten buendig auf Hoehe der Vorderansicht
if SD.shape[0]<FR.shape[0]: SD=np.concatenate([np.zeros((FR.shape[0]-SD.shape[0],)+SD.shape[1:],np.uint8),SD])
def H(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)]+[255],np.uint8)
SKIN=H(CFG['skin']); LINE=H(CFG['line']); DRESS=H(CFG['dress'])
CW,CH=CFG.get('cw',48),CFG.get('ch',100)          # stehende Bilder: 48 breit, 100 hoch, Füße in der untersten Zeile
def canvas(w=CW,h=CH): return np.zeros((h,w,4),np.uint8)
def put(C,A,oy,ox,mask=None):
    ys,xs=np.where(A[...,3]>0 if mask is None else mask)
    yy=ys+oy; xx=xs+ox; ok=(yy>=0)&(yy<C.shape[0])&(xx>=0)&(xx<C.shape[1])
    C[yy[ok],xx[ok]]=A[ys[ok],xs[ok]]
def parts(A, split):
    up=A.copy(); up[HIP:]=0
    L=A.copy(); L[:HIP]=0; L[:,split:]=0
    R=A.copy(); R[:HIP]=0; R[:,:split]=0
    return up,L,R
def leg(C, Lg, oy, ox, shear=0, lift=0):
    # Bein: oben am Huefte fest, unten um 'shear' verschoben, Fuss um 'lift' angehoben
    h=Lg.shape[0]
    for y in range(HIP,h):
        t=(y-HIP)/(h-1-HIP); dx=int(round(shear*t)); dy=-int(round(lift*t))
        row=Lg[y]
        for x in np.where(row[:,3]>0)[0]:
            yy,xx=y+oy+dy,x+ox+dx
            if 0<=yy<C.shape[0] and 0<=xx<C.shape[1]: C[yy,xx]=row[x]
def HAIRP(p): return eval(CFG['hair_test'])
def closed_front(A):
    A=A.copy()
    y0e,y1e,yl=CFG['eye_rows']
    for (x0,x1) in CFG['eyes_front']:
        for y in range(y0e,y1e):
            for x in range(x0,x1+1):
                p=A[y,x]
                if p[3] and not HAIRP(p): A[y,x]=SKIN
        for x in range(x0+1,x1): A[yl,x]=LINE
        A[yl-1,x0]=LINE; A[yl-1,x1]=LINE
    return A
def closed_side(A):
    A=A.copy()
    y0e,y1e,yl=CFG['eye_rows']; x0,x1=CFG['eye_side']
    for y in range(y0e,y1e):
        for x in range(x0,x1+1):
            p=A[y,x]
            if p[3] and not HAIRP(p): A[y,x]=SKIN
    for x in range(x0+1,x1): A[yl,x]=LINE
    A[yl-1,x0+1]=LINE
    return A
FR_UP,FR_L,FR_R=parts(FR,CFG['split_front'])
SD_UP,SD_A,SD_B=parts(SD,CFG['split_side'])
if 'side_b_rects' in CFG:
    Lg=SD.copy(); Lg[:HIP]=0; Bm=np.zeros(SD.shape[:2],bool)
    for (y0,y1,x0,x1) in CFG['side_b_rects']: Bm[y0:y1,x0:x1]=True
    SD_B=Lg.copy(); SD_B[~Bm]=0; SD_A=Lg.copy(); SD_A[Bm]=0
OXF=(CW-FR.shape[1])//2; OXS=(CW-SD.shape[1])//2; OY=CH-FR.shape[0]
frames={}
back_up=FR_UP.copy()
for (y0,y1,x0,x1) in CFG.get('back_clear',[]):        # Schleife/Stern vorne weg
    for y in range(y0,y1):
        for x in range(x0,x1):
            if back_up[y,x,3]: back_up[y,x]=DRESS
HB=H(CFG['hair_base']); HS=H(CFG['hair_shade']); HO=H(CFG['hair_line'])
hy=CFG['head_bottom']
for y in range(0,hy+1):
    xs=[x for x in range(FR.shape[1]) if FR[y,x,3] and HAIRP(FR[y,x])]
    if not xs: continue
    for x in range(min(xs),max(xs)+1):
        p=back_up[y,x]
        if not (p[3] and HAIRP(p)) or (y>=CFG['crown'] and CFG['face_x'][0]<=x<=CFG['face_x'][1]): back_up[y,x]=HB
for x in range(FR.shape[1]):
    ys=[y for y in range(0,hy+1) if back_up[y,x,3] and HAIRP(back_up[y,x])]
    if ys and ys[-1]>=CFG['crown']: back_up[max(ys),x]=HO
for sx in CFG['strands']:
    for y in range(CFG['crown']+3,hy-1):
        if back_up[y,sx,3] and tuple(back_up[y,sx])==tuple(HB): back_up[y,sx]=HS

import math
NECK_F=CFG.get('neck_front',27); NECK_S=CFG.get('neck_side',27)
def lid(A, boxes, rows, frac):
    # Augenlid: frac 0 = offen, 0.5 = halb, 1 = zu
    if frac<=0: return A
    A=A.copy(); y0e,y1e,yl=rows
    if frac>=1:
        for (x0,x1) in boxes:
            for y in range(y0e,y1e):
                for x in range(x0,x1+1):
                    if A[y,x,3] and not HAIRP(A[y,x]): A[y,x]=SKIN
            for x in range(x0+1,x1): A[yl,x]=LINE
            A[yl-1,x0]=LINE; A[yl-1,x1]=LINE
        return A
    ym=y0e+int((yl-y0e)*frac)+1
    for (x0,x1) in boxes:
        for y in range(y0e,ym):
            for x in range(x0,x1+1):
                if A[y,x,3] and not HAIRP(A[y,x]): A[y,x]=SKIN
        for x in range(x0,x1+1):
            if A[ym,x,3] and not HAIRP(A[ym,x]): A[ym,x]=LINE
    return A
def sway(A, rects, dxs):
    # Zoepfe: Haarpixel im Rechteck nach unten zunehmend verschieben
    if not rects: return A
    A=A.copy()
    for (y0,y1,x0,x1),dx in zip(rects,dxs):
        if dx==0: continue
        sub=A[y0:y1,x0:x1].copy(); m=np.zeros(sub.shape[:2],bool)
        for y in range(sub.shape[0]):
            for x in range(sub.shape[1]):
                if sub[y,x,3] and HAIRP(sub[y,x]) or (sub[y,x,3] and sub[y,x,0]>200 and sub[y,x,0]-sub[y,x,2]>40): m[y,x]=True
        for y in range(sub.shape[0]):
            t=y/max(1,sub.shape[0]-1); sh=int(round(dx*t))
            if sh==0: continue
            row=sub[y]; mm=m[y]
            for x in range(sub.shape[1]):
                if mm[x]:
                    xx=x0+x+sh
                    if 0<=xx<A.shape[1]: A[y0+y,xx]=row[x]
    return A
EYES_F=CFG['eyes_front']; ROWS=CFG['eye_rows']; EYE_S=[CFG['eye_side']]
def compose_front(up, legs, hb=0, tb=0, dx=0, eyes=0.0, tails=(0,0), legL=(0,0), legR=(0,0), squat=0):
    C=canvas()
    U=lid(up,EYES_F,ROWS,eyes)
    U=sway(U,CFG.get('tails_front',[]),tails)
    torso=U.copy(); torso[:NECK_F]=0
    head=U.copy(); hm=np.zeros(U.shape[:2],bool); hm[:NECK_F+2]=True
    for (y0,y1,x0,x1) in CFG.get('tails_front',[]):
        sub=U[y0:y1,x0:x1]; hm[y0:y1,x0:x1]|=np.array([[sub[y,x,3]>0 and HAIRP(sub[y,x]) for x in range(sub.shape[1])] for y in range(sub.shape[0])],bool)
    head[~hm]=0
    Lg,Rg=legs
    leg(C,Lg,OY,OXF+dx,shear=legL[0],lift=legL[1]+squat)
    leg(C,Rg,OY,OXF+dx,shear=legR[0],lift=legR[1]+squat)
    put(C,torso,OY+tb+squat,OXF+dx)
    put(C,head,OY+hb+squat,OXF+dx)
    return C
def compose_side(hb=0,tb=0,sa=0,la=0,sb=0,lb=0,lean=0,up=0,squat=0,eyes=0.0,tail=0,img=None):
    C=canvas(); U=lid(SD_UP if img is None else img,EYE_S,ROWS,eyes)
    U=sway(U,[CFG['tail_side']] if 'tail_side' in CFG else [],[tail])
    torso=U.copy(); torso[:NECK_S]=0; head=U.copy(); hm=np.zeros(U.shape[:2],bool); hm[:NECK_S+2]=True
    if 'tail_side' in CFG:
        y0,y1,x0,x1=CFG['tail_side']; sub=U[y0:y1,x0:x1]
        hm[y0:y1,x0:x1]|=np.array([[sub[y,x,3]>0 and HAIRP(sub[y,x]) for x in range(sub.shape[1])] for y in range(sub.shape[0])],bool)
    head[~hm]=0
    leg(C,SD_B,OY-up,OXS,shear=sb,lift=lb+squat)
    put(C,torso,OY-up+tb+squat,OXS+lean)
    put(C,head,OY-up+hb+squat,OXS+lean+(1 if lean>1 else 0))
    leg(C,SD_A,OY-up,OXS,shear=sa,lift=la+squat)
    return C
def lag(seq,i,k=1): return seq[(i-k)%len(seq)]
# ---- Stehen: 16 Bilder, Atmen (Koerper, dann Kopf), Zoepfe schwingen nach, Blinzeln mit Zwischenbild
N=16; breath=[0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0]
tl=[0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0]
blink={12:0.5,13:1,14:0.5}
frames['idle']=[compose_front(FR_UP,(FR_L,FR_R),tb=breath[i],hb=lag(breath,i),eyes=blink.get(i,0),tails=(-lag(tl,i),lag(tl,i))) for i in range(N)]
# ---- Laufen seitlich: 12 Bilder, Beine als Sinus, Koerper tief bei weitem Schritt, Kopf und Zopf verzoegert
N=12; walk=[]
bobs=[]
for i in range(N):
    p=2*math.pi*i/N; s_=math.sin(p)
    bobs.append(1 if abs(s_)>0.75 else 0)
for i in range(N):
    p=2*math.pi*i/N; s_=math.sin(p); c_=math.cos(p)
    sa=round(3*s_); sb=-round(2*s_); la=max(0,round(2.2*c_)); lb=max(0,round(-2.2*c_))
    walk.append(compose_side(tb=bobs[i],hb=lag(bobs,i),sa=sa,la=la,sb=sb,lb=lb,tail=min(0,round(-1.4*math.sin(p-1.2)))))
frames['walk']=walk
# ---- Rennen: 10 Bilder, weite Schritte, nach vorn gelehnt
N=10; run=[]; rb=[]
for i in range(N):
    p=2*math.pi*i/N; rb.append(1 if abs(math.sin(p))>0.7 else (0 if abs(math.sin(p))>0.3 else -1))
for i in range(N):
    p=2*math.pi*i/N; s_=math.sin(p); c_=math.cos(p)
    sa=round(5*s_); sb=-sa; la=max(0,round(4*c_)); lb=max(0,round(-4*c_))
    run.append(compose_side(tb=rb[i],hb=lag(rb,i),sa=sa,la=la,sb=round(sb*0.7),lb=lb,lean=1,tail=min(0,round(-2*math.sin(p-1.2))-1)))
frames['run']=run
# ---- Laufen nach vorne / nach hinten: 12 Bilder, Beine heben sich abwechselnd
def walk_front(up,legs,eyes=0):
    out=[]; N=12; bb=[]
    for i in range(N):
        p=2*math.pi*i/N; bb.append(1 if abs(math.cos(p))>0.85 else 0)
    for i in range(N):
        p=2*math.pi*i/N
        lL=max(0,round(3*math.sin(p))); lR=max(0,round(-3*math.sin(p)))
        out.append(compose_front(up,legs,tb=bb[i],hb=lag(bb,i),eyes=eyes,legL=(0,lL),legR=(0,lR),
                                 tails=(min(0,round(-1.2*math.sin(p-1))),max(0,round(1.2*math.sin(p-1+math.pi))))))
    return out
frames['walkdown']=walk_front(FR_UP,(FR_L,FR_R))
frames['walkup']=walk_front(back_up,(FR_L,FR_R))
# ---- Springen: 16 Bilder mit Ausholen, Absprung, Flug, Landung
J=[ (0,0,0,0,0),(0,1,0,0,0),(0,2,0,0,0),(0,3,0,0,0),(0,2,0,0,0),(3,0,1,1,0),(8,0,2,2,0),(12,0,3,3,0),
    (14,0,3,3,1),(15,0,3,3,1),(14,0,2,3,1),(11,0,1,2,0),(6,0,0,1,0),(1,0,0,0,0),(0,3,0,0,0),(0,1,0,0,0)]
jump=[]; prev=0
for i,(up,sq,la,lb,cl) in enumerate(J):
    hb=1 if (i>0 and J[i-1][0]>up) else (-0 if up>prev else 0)
    jump.append(compose_side(up=up,squat=sq,la=la,lb=lb,sa=1 if up>4 else 0,sb=-1 if up>4 else 0,
                             eyes=1 if cl else 0,hb=0,tail=(-1 if up!=prev else 0)))
    prev=up
frames['jump']=jump
# ---- Aua: 10 Bilder, zusammenzucken, wackeln, langsam wieder aufrichten
Hs=[(0,0,0),(0,1,1),(-1,2,1),(1,2,1),(-1,2,1),(1,1,1),(0,1,0.5),(0,1,0),(0,0,0),(0,0,0)]
frames['hurt']=[compose_front(FR_UP,(FR_L,FR_R),dx=dx,squat=sq,eyes=e,tails=(min(0,dx),max(0,dx))) for dx,sq,e in Hs]
# ---- Schlafen: 12 Bilder, liegt und atmet (Brust hebt sich), Augen zu
lie=np.ascontiguousarray(np.rot90(lid(SD,EYE_S,ROWS,1),k=1))
def lying(b=0):
    C=canvas(92,40); L=lie.copy()
    if b:
        # Brust/Bauch (mittleres Drittel) eine Zeile anheben
        w=L.shape[1]; x0=int(w*0.35); x1=int(w*0.62)
        seg=L[:,x0:x1].copy(); L[:,x0:x1]=0; L[:-1,x0:x1][seg[1:,:,3]>0]=seg[1:][seg[1:,:,3]>0]
    put(C,L,40-L.shape[0],(92-L.shape[1])//2); return C
br=[0,0,0,1,1,1,1,1,0,0,0,0]
frames['sleep']=[lying(b) for b in br]
def back():
    C=canvas(); put(C,back_up,OY,OXF); put(C,FR_L,OY,OXF); put(C,FR_R,OY,OXF); return C
sdm=compose_side()[:,::-1].copy()
frames['pose_a']=[compose_front(FR_UP,(FR_L,FR_R)),compose_side(),sdm,back(),compose_front(FR_UP,(FR_L,FR_R),eyes=1)]
info={}
for k,L in frames.items():
    info[k]=[]
    for i,A in enumerate(L):
        Image.fromarray(A).save(f'{OUT}/{k}{i}.png')
        info[k].append(dict(w=int(A.shape[1]),h=int(A.shape[0]),ax=int(A.shape[1]//2),dy=0))
json.dump(info,open(OUT+'/frames.json','w'))
print({k:len(v) for k,v in frames.items()})
