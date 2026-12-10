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
def front(up=FR_UP,bob=0,dx=0,squat=0,closed=False):
    C=canvas(); U=closed_front(up) if closed else up
    put(C,U,OY+bob+squat,OXF+dx)
    for Lg in (FR_L,FR_R):
        L2=Lg.copy()
        if squat:  # Oberschenkel kuerzer
            L2=np.concatenate([Lg[:HIP],Lg[HIP+squat:],np.zeros((squat,)+Lg.shape[1:],np.uint8)])
            put(C,L2,OY+squat,OXF+dx)
        else: put(C,L2,OY,OXF+dx)
    return C
def side(bob=0,sa=0,la=0,sb=0,lb=0,lean=0,up=0,squat=0,closed=False):
    C=canvas(); U=closed_side(SD_UP) if closed else SD_UP
    # hinteres Bein zuerst
    leg(C,SD_B,OY-up,OXS,shear=sb,lift=lb)
    put(C,U,OY+bob-up+squat,OXS+lean)
    leg(C,SD_A,OY-up,OXS,shear=sa,lift=la)
    return C
# Stehen
frames['idle']=[front(),front(),front(bob=1),front(bob=1),front(),front(closed=True)]
# Laufen (Seite): Beine schwingen gegeneinander
W=[(-2,0,2,0,0),(-1,0,1,2,-1),(1,0,-1,1,0),(2,0,-2,0,0),(1,2,-1,0,-1),(-1,1,1,0,0)]
frames['walk']=[side(bob=b,sa=sa,la=la,sb=sb,lb=lb) for sa,la,sb,lb,b in W]
R=[(-4,0,4,2,0),(-2,1,2,4,-1),(2,2,-2,1,-2),(4,2,-4,0,0),(2,4,-2,1,-1),(-2,1,2,2,-2)]
frames['run']=[side(bob=b,sa=sa,la=la,sb=sb,lb=lb,lean=1) for sa,la,sb,lb,b in R]
# Springen
frames['jump']=[side(squat=3),side(up=6,la=3,lb=2,sa=1,sb=-1),side(up=12,la=4,lb=4,sa=2,sb=-2,closed=True),
                side(up=9,la=2,lb=3),side(up=3,la=1,lb=1),side(squat=2)]
# Aua
frames['hurt']=[front(),front(closed=True,dx=-1),front(closed=True,dx=1),front(closed=True,squat=2),front(closed=True,squat=3),front(closed=True)]
# Schlafen: hinsetzen-artig, dann liegen (Seitenbild um 90 Grad gedreht – verlustfrei)
lie=np.ascontiguousarray(np.rot90(closed_side(SD),k=1))   # Kopf links, Gesicht nach oben, Fuesse rechts
def lying(b=0):
    C=canvas(92,40); put(C,lie,40-lie.shape[0]+b,(92-lie.shape[1])//2); return C
frames['sleep']=[front(closed=True,squat=3),lying(),lying(),lying(-1)]
# Posen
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
def back():
    C=canvas(); put(C,back_up,OY,OXF); put(C,FR_L,OY,OXF); put(C,FR_R,OY,OXF); return C
sdm=side(); sdm=sdm[:,::-1].copy()
frames['pose_a']=[front(),side(),sdm,back(),front(closed=True)]
info={}
for k,L in frames.items():
    info[k]=[]
    for i,A in enumerate(L):
        Image.fromarray(A).save(f'{OUT}/{k}{i}.png')
        info[k].append(dict(w=int(A.shape[1]),h=int(A.shape[0]),ax=int(A.shape[1]//2),dy=0))
json.dump(info,open(OUT+'/frames.json','w'))
print({k:len(v) for k,v in frames.items()})
