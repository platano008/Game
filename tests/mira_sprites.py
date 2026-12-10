# Mira aus Lottes aufgeraeumten Bildern: gleiche Posen, Miras Kopf (aus Pauls Zeichnung), rote Bob-Haare,
# Kopfhoerer, weisses Kleid mit Stern, orange Beine, graue Socken, rosa Schuhe.
import numpy as np, json, os
from PIL import Image
from scipy import ndimage as nd
src=open('/home/claude/lsheet/headfix.py').read().split("V={}")[0]
exec(src)                       # liefert CAN (Lottes feste Koepfe)
import bodyline as BL
LD='/home/claude/game/figur/lotte'; MD='/home/claude/game/figur/mira'; os.makedirs(MD,exist_ok=True)
F=json.load(open(LD+'/frames.json'))
def H(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)],np.uint8)
def Lum(p): return 0.3*float(p[0])+0.59*float(p[1])+0.11*float(p[2])
HAIR=[H('#551211'),H('#901c1b'),H('#b83030'),H('#e15757')]
SKINF=H('#fad0bd'); BLUSH=H('#ff95b2'); EYE=H('#240c14'); OUTL=H('#1c0d00')
DRESS=[H('#858a8c'),H('#cbc5c2'),H('#fff2e4'),H('#fcfefa')]
LEG=[H('#ba631d'),H('#e9ac80'),H('#faa869'),H('#ffcda4')]
SOCK=[H('#1c0d00'),H('#3c3536'),H('#494243'),H('#5e5657')]
SHOE=[H('#813422'),H('#b15141'),H('#d5785b'),H('#f99888')]
PH=[H('#77353d'),H('#a86862'),H('#b1c5c6')]
def tone(T,l,lo=60,hi=245):
    k=int(np.clip((l-lo)/(hi-lo)*len(T),0,len(T)-1)); return T[k]
# ---------- Miras Koepfe
mira=np.array(Image.open('/home/claude/stand/Mira-stehend_1x.png').convert('RGBA'))
def front_head():
    h=np.zeros((27,mira.shape[1],4),np.uint8)
    for y in range(27):
        for x in range(mira.shape[1]):
            p=mira[y,x]
            if p[3]==0: continue
            if y<=21: h[y,x]=p
            else:
                r,g,b=int(p[0]),int(p[1]),int(p[2])
                if not (Lum(p)>200 and abs(r-b)<40): h[y,x]=p   # Kopfhoerer/Hals, kein Kleid
    return h, 21, 20.0
def recolor_head(Hd, trim_y=None, cx=None, side=False):
    Hd=Hd.copy(); h,w,_=Hd.shape
    for y in range(h):
        for x in range(w):
            p=Hd[y,x]
            if p[3]==0: continue
            r,g,b=int(p[0]),int(p[1]),int(p[2]); l=Lum(p)
            if hairish(p) and not (l>222 and r-b<45):
                Hd[y,x,:3]=HAIR[0] if l<150 else HAIR[1] if l<196 else HAIR[2] if l<226 else HAIR[3]
            elif l>200: Hd[y,x,:3]=SKINF
            elif l<120: Hd[y,x,:3]=EYE
    if trim_y is not None:
        # Bob: Haare enden auf Kinnhoehe, Zoepfe weg
        for y in range(trim_y+1,h):
            for x in range(w):
                if Hd[y,x,3] and hairish(Hd[y,x]) or (Hd[y,x,3] and tuple(Hd[y,x,:3]) in [tuple(c) for c in HAIR]):
                    Hd[y,x]=0
        if cx is not None:
            for y in range(h):
                for x in range(w):
                    if not Hd[y,x,3]: continue
                    if not side and abs(x-cx)>12: Hd[y,x]=0
                    if side:
                        back=(cx-6)-x
                        if x<cx-14 or (back>0 and y>trim_y-back//2): Hd[y,x]=0
        # neuer Rand unten/aussen dunkel
        al=Hd[...,3]>0; P=np.pad(al,1)
        edge=al&~(P[2:,1:-1]&P[:-2,1:-1]&P[1:-1,2:]&P[1:-1,:-2])
        for y,x in zip(*np.where(edge)):
            if tuple(Hd[y,x,:3]) in [tuple(c) for c in HAIR[1:]]: Hd[y,x,:3]=HAIR[0]
    return Hd
FH,FCY,FCX=front_head()
MC={}
for v in ('S','Sc','SL','B'):
    C=CAN[v]; ey=C['ey']; chin=ey+6 if v!='B' else ey
    Hd=recolor_head(C['H'], trim_y=chin-1 if v!='B' else chin, cx=C['ex'], side=v!='B')
    MC[v]=Hd
def blush_side(Hd,ey,ex,flip=False):
    y=ey+4; x=int(round(ex))+(-1 if flip else 1)
    if 0<=y<Hd.shape[0] and 0<=x<Hd.shape[1] and Hd[y,x,3]: Hd[y,x,:3]=BLUSH
blush_side(MC['S'],CAN['S']['ey'],CAN['S']['ex']-2); blush_side(MC['Sc'],CAN['S']['ey'],CAN['S']['ex']-2)

# ---------- runde Seiten- und Rueckenkoepfe aus Miras Vorderkopf (gleiche Bob-Form)
def is_hair_px(p): return p[3]>0 and int(p[0])>120 and int(p[1])<110 and int(p[0])-int(p[2])>40
def back_head():
    Hd=FH.copy(); h,w,_=Hd.shape
    for y in range(0,22):
        row=[x for x in range(w) if Hd[y,x,3]]
        if not row: continue
        x0,x1=min(row),max(row)
        for x in range(x0+1,x1):
            p=Hd[y,x]
            if not is_hair_px(p) or y>=13:
                Hd[y,x,:3]=HAIR[1] if x>=27 else HAIR[2]; Hd[y,x,3]=255
        Hd[y,x0,:3]=HAIR[0]; Hd[y,x1,:3]=HAIR[0]
    # unterer Haarrand dunkel
    for x in range(w):
        ys=[y for y in range(0,22) if Hd[y,x,3]]
        if ys: Hd[max(ys),x,:3]=HAIR[0]
    # Nacken + Kopfhoerer-Buegel von hinten
    for y in range(22,27):
        for x in range(w):
            p=Hd[y,x]
            if p[3] and Lum(p)>150: Hd[y,x,:3]=SKINF
    return Hd
def side_head():
    Hd=back_head(); h,w,_=Hd.shape
    SKO=H('#ba631d')
    # Gesicht vorne rechts
    for y in range(13,21):
        for x in range(25,32):
            if Hd[y,x,3]: Hd[y,x,:3]=SKINF
    for y in range(13,21): Hd[y,32,:3]=SKO; Hd[y,32,3]=255
    for x in range(26,32): Hd[21,x,:3]=SKO; Hd[21,x,3]=255
    Hd[20,32,3]=0; Hd[21,31,3]=0
    # Pony ueber dem Gesicht, Strähne an der Wange
    for x in range(24,33): Hd[13,x,:3]=HAIR[2]; Hd[12,x,:3]=HAIR[2]; Hd[12,x,3]=Hd[13,x,3]=255
    Hd[12,32,:3]=HAIR[0]; Hd[13,32,:3]=HAIR[0]
    for y in range(13,20): Hd[y,25,:3]=HAIR[2]; Hd[y,24,:3]=HAIR[0]
    # Auge zu + Wange
    for x in (28,29,30): Hd[16,x,:3]=EYE
    Hd[15,27,:3]=EYE; Hd[17,30,:3]=BLUSH; Hd[17,31,:3]=BLUSH
    return Hd
import sys; sys.path.insert(0,'/home/claude/mira'); import heads as HH


# ---------- Miras Koepfe aus Pauls neuem Bild (vorne + Seite, Raster 9 px)
def head_from(path, chin):
    A=np.array(Image.open(path).convert('RGBA'))[:35].copy()
    for y in range(chin+1,A.shape[0]):
        for x in range(A.shape[1]):
            p=A[y,x]
            if not p[3]: continue
            r,g,b=int(p[0]),int(p[1]),int(p[2])
            if Lum(p)>175 and not (r-b>45 and g<200): A[y,x]=0     # Kleid/Stern weg
    al=A[...,3]>0; lab,k=nd.label(al,structure=np.ones((3,3)))
    if k>1:
        sz=nd.sum(al,lab,range(1,k+1)); A[lab!=1+int(np.argmax(sz))]=0
    return A
FH=head_from('/home/claude/mira/ref/front_9.png',26); FCY,FCX=26,20.0
MS=head_from('/home/claude/mira/ref/side_9.png',26); SEX,SCY=21.0,26
def back_from_front():
    Hd=FH[:27].copy(); h,w,_=Hd.shape
    for y in range(8,h):
        xs=[x for x in range(w) if Hd[y,x,3]]
        if not xs: continue
        for x in range(min(xs),max(xs)+1):
            p=Hd[y,x]
            if not (p[3] and int(p[0])>110 and int(p[1])<90 and int(p[0])-int(p[2])>40):
                Hd[y,x,:3]=HAIR[2]; Hd[y,x,3]=255
    for x in range(w):
        ys=[y for y in range(h) if Hd[y,x,3]]
        if ys: Hd[max(ys),x,:3]=H('#44191e')
    # Strähnen
    for sx in (13,20,27):
        for y in range(15,25):
            if Hd[y,sx,3]: Hd[y,sx,:3]=HAIR[1]
    ph=HH.draw(HH.BACK)[19:]
    B=np.zeros((h+ph.shape[0]-1,w,4),np.uint8); B[:h]=Hd
    ox=int(round(20-12))
    for y in range(ph.shape[0]):
        for x in range(ph.shape[1]):
            if ph[y,x,3] and 0<=x+ox<w and not B[h-1+y,x+ox,3]: B[h-1+y,x+ox]=ph[y,x]
    return B
# ---------- Koerper umfaerben
MB=back_from_front()
def body_recolor(a, neck, view):
    h,w,_=a.shape; C=BL.classmap(a)
    out=a.copy()
    dn=((C==BL.DENIM)|(C==BL.NAVY)); dn[:max(0,neck-2)]=False
    lab,n=nd.label(dn)
    dress=np.zeros_like(dn)
    for i in range(1,n+1):
        ys,_=np.where(lab==i)
        if ys.min()<neck+14: dress|=lab==i
    if neck>0 and h>=40: dress[h-13:]=False
    dressreg=nd.binary_dilation(dress|((C==BL.WHITE)&(np.arange(h)[:,None]>=neck-1)),iterations=1)
    al=a[...,3]>0; P=np.pad(al,1); inner=P[2:,1:-1]&P[:-2,1:-1]&P[1:-1,2:]&P[1:-1,:-2]
    for y in range(max(0,neck-2),h):
        for x in range(w):
            p=a[y,x]
            if p[3]==0: continue
            c=C[y,x]; l=Lum(p)
            if dress[y,x] or c==BL.WHITE:
                if dress[y,x]: out[y,x,:3]=DRESS[1] if l<62 else DRESS[3] if l<95 else DRESS[2]
                else: out[y,x,:3]=DRESS[1] if l<190 else DRESS[3]
            elif c in (BL.DENIM,BL.NAVY): out[y,x,:3]=tone(SOCK,l,30,110)
            elif c in (BL.SKIN,BL.HAIR): out[y,x,:3]=tone(LEG,l,120,250)
            elif c==BL.RED: out[y,x,:3]=tone(SHOE,l,30,125) if y>h*0.6 else H('#eabb98')
            elif c==BL.OUT or l<70:
                out[y,x,:3]=OUTL if (not inner[y,x] or not dressreg[y,x]) else DRESS[0]
            else:
                out[y,x,:3]=tone(DRESS,l,90,250) if dressreg[y,x] else out[y,x,:3]
    return out
def star(o,y,x):
    S=['..a..','.aba.','abbba','.aba.','a...a']
    for dy,r in enumerate(S):
        for dx,ch in enumerate(r):
            yy,xx=y+dy,x+dx-2
            if ch!='.' and 0<=yy<o.shape[0] and 0<=xx<o.shape[1] and o[yy,xx,3]:
                o[yy,xx,:3]=H('#c69472') if ch=='a' else H('#eabb98')
def paste(A,Hd,oy,ox):
    h,w,_=A.shape; t=max(0,-oy); l=max(0,-ox); r=max(0,ox+Hd.shape[1]-w); bt=max(0,oy+Hd.shape[0]-h)
    B=np.zeros((h+t+bt,w+l+r,4),np.uint8); B[t:t+h,l:l+w]=A
    ys,xs=np.where(Hd[...,3]>0); B[ys+oy+t,xs+ox+l]=Hd[ys,xs]
    return B,t,l
out=json.loads(json.dumps(F))
for nm,fr in F.items():
    for i,f in enumerate(fr):
        a=np.array(Image.open(f'{LD}/{nm}{i}.png').convert('RGBA'))
        hd=f.get('head')
        if not hd:
            # liegende Bilder: nur umfaerben (Haare rot, Kleid weiss)
            hm=np.zeros(a.shape[:2],bool)
            for y in range(a.shape[0]):
                for x in range(a.shape[1]):
                    p=a[y,x]
                    if p[3] and hairish(p) and Lum(p)<=232: hm[y,x]=True
            # Beine/Hände sind klein und liegen unten rechts: nur grosse Haar-Flaeche nehmen
            lab,k=nd.label(hm); 
            if k: sz=nd.sum(hm,lab,range(1,k+1)); hm=lab==1+int(np.argmax(sz))
            o=body_recolor(a.copy(),0,'L')
            for y,x in zip(*np.where(hm)):
                l=Lum(a[y,x]); o[y,x,:3]=HAIR[0] if l<150 else HAIR[1] if l<196 else HAIR[2] if l<226 else HAIR[3]
            Image.fromarray(o).save(f'{MD}/{nm}{i}.png'); continue
        v=hd['view']; Cn=CAN[v]
        # Lottes Kopf entfernen
        ys,xs=np.where(Cn['H'][...,3]>0)
        yy=ys+hd['hy']; xx=xs+hd['hx']; ok=(yy>=0)&(yy<a.shape[0])&(xx>=0)&(xx<a.shape[1])
        o=a.copy(); o[yy[ok],xx[ok]]=0
        o=body_recolor(o,f['neck'],v)
        if v.startswith('F'):
            chin_y=hd['hy']+Cn['ey']+7; chin_x=hd['hx']+Cn['ex']
            star(o,f['neck']+2,int(round(chin_x)))
            o,t,l=paste(o,FH,int(chin_y-FCY),int(round(chin_x-FCX)))
        else:
            if v=='B':
                ny=hd['hy']+Cn['ey']; nx=hd['hx']+Cn['ex']
                o,t,l=paste(o,MB,int(ny-26),int(round(nx-20)))
            else:
                Hd=MS if v!='SL' else MS[:,::-1].copy()
                fx=SEX if v!='SL' else MS.shape[1]-1-SEX
                cy=hd['hy']+Cn['ey']+7; ex=hd['hx']+Cn['ex']
                o,t,l=paste(o,Hd,int(cy-SCY),int(round(ex-fx)))
        al=o[...,3]>0; lab,k=nd.label(al,structure=np.ones((3,3))); sz=nd.sum(al,lab,range(1,k+1))
        for j,s_ in enumerate(sz):
            if s_<8: o[lab==j+1]=0
        # leere Ecken oben abschneiden
        al=o[...,3]>0; ys_,xs_=np.where(al); y0,x0=ys_.min(),xs_.min()
        o=o[y0:ys_.max()+1, x0:xs_.max()+1]
        out[nm][i].update(w=int(o.shape[1]),h=int(o.shape[0]),ax=int(f['ax']+(l if 'l' in dir() else 0)-x0))
        Image.fromarray(o).save(f'{MD}/{nm}{i}.png')
for k in out:
    for f in out[k]: f.pop('head',None); f.pop('neck',None)
json.dump(out,open(MD+'/frames.json','w'))
print('ok')
