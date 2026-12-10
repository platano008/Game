# Nahtlose Bodenkacheln 32x32 im Pixelmassstab der Figuren (1 Pixel = 1 Figurenpixel).
# Licht von oben links. Alles wird "um den Rand herum" gezeichnet, damit die Kacheln nahtlos sind.
import numpy as np, random, math, os
from PIL import Image
T=32
import colorsys
PASTELL=dict(sat=0.72,lift=0.40)
def H(c):
    r,g,b=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    h,l,s=colorsys.rgb_to_hls(r,g,b)
    s*=PASTELL['sat']; l=l+(0.86-l)*PASTELL['lift']        # weniger kraeftig, heller, Abstufungen bleiben
    r,g,b=colorsys.hls_to_rgb(h,l,s)
    return np.array([round(r*255),round(g*255),round(b*255),255],np.uint8)
class Tile:
    def __init__(s,base): s.a=np.zeros((T,T,4),np.uint8); s.a[:]=H(base)
    def set(s,x,y,c): s.a[int(y)%T,int(x)%T]=H(c) if isinstance(c,str) else c
    def get(s,x,y): return s.a[int(y)%T,int(x)%T]
def noise_fill(t,cols,weights,rng):
    for y in range(T):
        for x in range(T):
            t.set(x,y,rng.choices(cols,weights)[0])
def smooth(t,rng,passes=1):
    # Flecken statt Rauschen: jedes Pixel nimmt oft die Farbe eines Nachbarn an
    for _ in range(passes):
        b=t.a.copy()
        for y in range(T):
            for x in range(T):
                if rng.random()<0.55:
                    dx,dy=rng.choice(((1,0),(-1,0),(0,1),(0,-1)))
                    b[y,x]=t.a[(y+dy)%T,(x+dx)%T]
        t.a=b
def patches(t,rng,cols,n):
    for _ in range(n):
        cx=rng.uniform(0,T); cy=rng.uniform(0,T); r=rng.uniform(3,7); c=rng.choice(cols)
        for y in range(int(cy-r-1),int(cy+r+2)):
            for x in range(int(cx-r-1),int(cx+r+2)):
                d=math.hypot(x-cx,(y-cy)*1.3)
                if d<r-1 or (d<r+0.5 and (x+y)%2==0): t.set(x,y,c)
def tuft(t,x,y,cols,rng,h=None):
    # Buschel aus 3 Halmen: Mitte hoch, Seiten kuerzer und geneigt; Fuss dunkel
    h=h or rng.choice((3,4,4,5))
    t.set(x-1,y+1,cols[0]); t.set(x,y+1,cols[0]); t.set(x+1,y+1,cols[0])
    for i in range(h): t.set(x,y-i,cols[2] if i<h-1 else cols[3])
    for i in range(h-2): t.set(x-1-(i//2),y-i,cols[1] if i<h-3 else cols[2])
    for i in range(h-1): t.set(x+1+(i//2),y-i,cols[1] if i<h-2 else cols[2])
# ---------------- Gras
G=['#3f7a3a','#4b8c3f','#58a046','#69b24e','#86c65e','#a8d977']
def gras(seed):
    rng=random.Random(seed); t=Tile(G[2])
    patches(t,rng,[G[1],G[3]],7)
    # Grashalme: kleine Buschel mit hellem Spitzenlicht und dunklem Fuss
    for _ in range(9):
        tuft(t,rng.randrange(T),rng.randrange(T),[G[0],G[2],G[3],G[4]],rng)
    for _ in range(14):     # einzelne kurze Halme
        x=rng.randrange(T); y=rng.randrange(T); t.set(x,y,G[3]); t.set(x,y-1,G[4]); t.set(x,y+1,G[1])
    for _ in range(10):                      # Lichtreflexe
        x=rng.randrange(T); y=rng.randrange(T); t.set(x,y,G[5])
    for _ in range(6):                       # dunkle Stellen
        x=rng.randrange(T); y=rng.randrange(T); t.set(x,y,G[0]); t.set(x+1,y,G[1])
    return t
# ---------------- bewachsen (dichter, Klee, Bluemchen)
B=['#2f5f33','#3b7238','#478540','#56994a','#71b05a','#9bcf72']
def bewachsen(seed):
    rng=random.Random(seed); t=Tile(B[2])
    patches(t,rng,[B[1],B[3],B[1]],9)
    for _ in range(16):
        tuft(t,rng.randrange(T),rng.randrange(T),[B[0],B[2],B[3],B[4]],rng,h=rng.choice((4,5,6)))
    # Kleeblaetter
    for _ in range(3):
        cx=rng.randrange(T); cy=rng.randrange(T)
        for (dx,dy) in ((0,-1),(-1,0),(1,0)):
            t.set(cx+dx,cy+dy,B[4]); t.set(cx+dx*2,cy+dy*2 if dy else cy,B[3]) if False else None
            t.set(cx+dx+ (1 if dx>=0 else 0),cy+dy,B[4])
        t.set(cx,cy,B[1]); t.set(cx,cy+1,B[0])
    # Bluemchen: Gaensebluemchen weiss/gelb, Butterblume gelb
    for _ in range(rng.choice((2,3,3))):
        x=rng.randrange(T); y=rng.randrange(T)
        if rng.random()<0.6:
            for (dx,dy) in ((0,-1),(-1,0),(1,0),(0,1)): t.set(x+dx,y+dy,'#fbf7ee')
            t.set(x+1,y+1,'#d8d2c4'); t.set(x,y,'#f2c23a'); t.set(x,y+2,B[1])
        else:
            t.set(x,y,'#f6d44a'); t.set(x+1,y,'#e2b230'); t.set(x,y-1,'#ffe98a'); t.set(x,y+1,B[1])
    for _ in range(8): t.set(rng.randrange(T),rng.randrange(T),B[5])
    return t
# ---------------- Holzdielen
W=['#3e2a1e','#6b4a31','#7e5838','#94693f','#a97b4b','#c49660']
def holz(seed):
    rng=random.Random(seed); t=Tile(W[3])
    ph=8; off=rng.randrange(T)
    for row in range(T//ph):
        y0=row*ph; shift=(off+row*13)%T
        tone=rng.choice((0,0,1,-1))
        for y in range(y0,y0+ph):
            for x in range(T):
                k=3+tone
                if y==y0: k=5 if tone>=0 else 4          # Oberkante hell
                elif y==y0+1: k=4+ (0 if tone>=0 else -1)
                elif y==y0+ph-2: k=2+ (1 if tone>0 else 0)
                elif y==y0+ph-1: k=0                  # Fuge
                t.set(x,y,W[max(0,min(5,k))])
        # Maserung: lange, leicht wellige Linien
        for _ in range(3):
            gy=y0+rng.randint(2,ph-3); x=rng.randrange(T); ln=rng.randint(8,20)
            for i in range(ln):
                yy=gy+(1 if math.sin((x+i)*0.35+row)>0.85 else 0)
                t.set(x+i,yy,W[2])
                if i%5==0: t.set(x+i,yy-1,W[4])
        # Ast
        if rng.random()<0.6:
            kx=rng.randrange(T); ky=y0+rng.randint(2,ph-4)
            t.set(kx,ky,W[1]); t.set(kx+1,ky,W[1]); t.set(kx,ky+1,W[2]); t.set(kx+1,ky+1,W[1]); t.set(kx-1,ky,W[2]); t.set(kx+2,ky+1,W[2]); t.set(kx,ky-1,W[4])
        # Stoss der Bretter (Fuge senkrecht) mit Naegeln
        for sx in (shift,):
            for y in range(y0,y0+ph-1): t.set(sx,y,W[0])
            t.set(sx+1,y0+2,W[5]); t.set(sx-1,y0+2,'#4a3a33'); t.set(sx+2,y0+2,'#b8b4ac'); t.set(sx-2,y0+ph-3,'#b8b4ac')
            for y in range(y0+1,y0+ph-1): t.set(sx+1,y,W[4]) if y%3 else None
        # Abnutzung
        for _ in range(4): t.set(rng.randrange(T),y0+rng.randint(1,ph-3),W[4])
    return t
# ---------------- Steinpflaster (unregelmaessige Steine, Voronoi auf dem Torus)
S=['#3a3833','#5e5a52','#7a756a','#938d80','#aaa497','#c6c0b2','#dcd7ca']
def stein(seed):
    rng=random.Random(seed); t=Tile(S[1])
    pts=[(rng.uniform(0,T),rng.uniform(0,T)) for _ in range(5)]
    tone=[rng.choice((0,0,1,-1)) for _ in pts]
    def near(x,y):
        best=[]; 
        for i,(px,py) in enumerate(pts):
            dx=min(abs(x-px),T-abs(x-px)); dy=min(abs(y-py),T-abs(y-py))
            best.append((dx*dx*0.8+dy*dy*1.25,i))
        best.sort(); return best
    lab=np.zeros((T,T),int); edge=np.zeros((T,T))
    for y in range(T):
        for x in range(T):
            b=near(x+0.5,y+0.5); lab[y,x]=b[0][1]; e1=math.sqrt(b[1][0])-math.sqrt(b[0][0]); e2=math.sqrt(b[2][0])-math.sqrt(b[0][0])
            edge[y,x]=e1 - max(0,1.15-0.45*(e1+e2))   # Ecken abrunden
    for y in range(T):
        for x in range(T):
            i=lab[y,x]; e=edge[y,x]
            if e<0.75: t.set(x,y,S[0]); continue          # Fuge
            # Licht oben links: pruefe, ob Nachbar oben/links Fuge ist
            up=edge[(y-1)%T,x]<0.75 or edge[y,(x-1)%T]<0.75
            dn=edge[(y+1)%T,x]<0.75 or edge[y,(x+1)%T]<0.75
            k=4+tone[i]
            if up: k=6+min(0,tone[i])
            elif dn: k=2+max(0,tone[i])
            elif e>3.2 and ((x*7+y*13+i*5)%11==0): k=3+tone[i]   # Struktur im Stein
            elif e<2.0 and not up: k=3+tone[i]            # Rundung zum Rand
            t.set(x,y,S[max(1,min(6,k))])
    # Moos in den Fugen, Kiesel, Risse
    for _ in range(14):
        x=rng.randrange(T); y=rng.randrange(T)
        if edge[y,x]<0.75: t.set(x,y,rng.choice(['#4f7a3a','#5f8c45','#3e6631']))
    for _ in range(3):
        x=rng.randrange(T); y=rng.randrange(T)
        if edge[y,x]>3:
            for i in range(3): t.set(x+i,y+(i//2),S[1])
    return t
SETS={'gras':gras,'bewachsen':bewachsen,'holz':holz,'stein':stein}
OUT='/home/claude/game/figur/boden'; os.makedirs(OUT,exist_ok=True)
tiles={}
for name,f in SETS.items():
    tiles[name]=[f(i*101+7) for i in range(3)]
    for i,t in enumerate(tiles[name]): Image.fromarray(t.a).save(f'{OUT}/{name}_{i}.png')
# Vorschau: jede Bodenart als Flaeche 5x4 Kacheln (zufaellig gemischt), Lotte darauf
lotte=Image.open('/home/claude/game/figur/lotte/idle0.png')
sc=3; cols=5; rows=4; gap=6
W_=len(SETS)*(cols*T+gap)-gap; H_=rows*T
prev=Image.new('RGBA',(W_,H_),(0,0,0,255)); rr=random.Random(3)
for j,name in enumerate(SETS):
    for r in range(rows):
        for c in range(cols):
            prev.paste(Image.fromarray(rr.choice(tiles[name]).a),(j*(cols*T+gap)+c*T,r*T))
    prev.alpha_composite(lotte,(j*(cols*T+gap)+cols*T//2-27,H_-100-8))
prev=prev.resize((W_*sc,H_*sc),Image.NEAREST)
prev.save('/home/claude/shots/Boden-Pastell-Vorschau.png')
# Einzelkacheln gross
big=Image.new('RGBA',(len(SETS)*3*(T*6+10),T*6),(255,255,255,255)); x=0
for name in SETS:
    for t in tiles[name]:
        big.paste(Image.fromarray(t.a).resize((T*6,T*6),Image.NEAREST),(x,0)); x+=T*6+10
big.save('/home/claude/shots/Boden-Pastell-Kacheln.png')
print('ok')
