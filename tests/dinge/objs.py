from px import *
R=random.Random(7)
def ramp_col(i,w,hl=0.3):
    # Zylinder-Schattierung: Licht von links oben
    t=(i+0.5)/w
    d=abs(t-hl)
    if t<hl: return 1 if d>0.18 else 0
    return 0 if d<0.08 else 1 if d<0.25 else 2 if d<0.45 else 3 if d<0.62 else 4
# ---------------- Giesskanne (Zink)
def giesskanne():
    P=Pix(27,21); Z=['#f6f9f8','#d4dbdc','#a8b3b7','#7b878e','#525d67']; O='#2c3440'
    x0,x1,y0,y1=10,21,7,19
    for x in range(x0,x1+1):
        k=ramp_col(x-x0,x1-x0+1)
        for y in range(y0,y1+1): P.set(x,y,Z[k])
        for sy in (11,16):     # gerollte Naehte
            P.set(x,sy,Z[min(4,k+1)]); P.set(x,sy-1,Z[max(0,k-1)])
        P.set(x,y1,Z[min(4,k+2)])
    for x in (12,19): P.set(x,11,'#3b4550')       # Nieten
    P.set(15,13,Z[3]); P.set(16,13,Z[3]); P.set(16,14,Z[2]); P.set(15,14,Z[1])   # kleine Delle
    P.set(20,8,'#c98b5e'); P.set(20,9,'#a86a45')  # Rostfleck
    # Oeffnung oben
    for x in range(x0,x1+1): P.set(x,y0,Z[0] if x<x1-3 else Z[1])
    P.hline(x0+2,x1-2,y0+1,'#3c464f'); P.hline(x0+3,x1-3,y0+1,'#26303a')
    # Tuelle
    for i in range(0,9):
        x=x0-1-i; y=round(16-i*1.25)
        P.set(x,y,Z[1]); P.set(x,y+1,Z[2]); P.set(x,y+2,Z[3])
        if i%3==0: P.set(x,y+1,Z[0])
    # Brause
    for y in range(2,8): P.set(0,y,Z[3]); P.set(1,y,Z[2])
    P.set(1,2,Z[1]); P.set(1,3,Z[0]); P.set(2,4,Z[1]); P.set(2,5,Z[2])
    for y in (3,5,7): P.set(0,y,'#3c464f')
    # Griff oben
    for x in range(13,21): P.set(x,2,Z[1]); P.set(x,3,Z[3])
    P.set(14,2,Z[0]); P.set(15,2,Z[0])
    for y in range(3,7): P.set(13,y,Z[2]); P.set(14,y,Z[3])
    for y in range(3,12): P.set(22,y,Z[2]); P.set(23,y,Z[4])
    P.set(21,2,Z[2]); P.set(22,2,Z[3])
    # Wassertropfen
    P.set(0,10,'#8fd3e8'); P.set(0,11,'#5fb3d4'); P.set(2,13,'#8fd3e8')
    P.outline(O)
    return P
# ---------------- Terrakotta-Topf mit Geranie
def topf_geranie():
    P=Pix(24,31); T=['#f7c6a0','#ea9a6c','#d0764a','#a95737','#7c3d28']; O='#45211a'
    L=['#c8ea8e','#95cb60','#64a548','#40793a','#29512f']; F=['#ffd6df','#ff92aa','#ea5d80','#b73a5e']
    # Topfkoerper
    for y in range(21,30):
        t=(y-21)/8; xa=round(3+2*t); xb=round(20-2*t)
        for x in range(xa,xb+1):
            k=ramp_col(x-xa,xb-xa+1)
            if y==21: k=min(4,k+1)          # Schatten unter dem Rand
            P.set(x,y,T[k])
    for y in range(18,21):                   # Rand
        for x in range(2,22):
            k=ramp_col(x-2,20)
            if y==18: k=max(0,k-1)
            if y==20: k=min(4,k+1)
            P.set(x,y,T[k])
    P.set(6,18,T[3]); P.set(7,18,T[2])       # Macke im Rand
    for _ in range(14):                       # Tonstruktur
        x=R.randint(4,19); y=R.randint(22,29)
        if P.get(x,y): P.set(x,y,T[max(0,min(4,[0,1,2,3,4].index(next(i for i,c in enumerate(T) if hx(c)==P.get(x,y)) if False else 2)+R.choice([-1,1])))])
    for x in range(6,18):                     # Kalk-/Wasserrand unten
        if R.random()<0.5: P.set(x,28,'#b58a72')
    # Erde
    P.ell(12,18,8.5,0.8,'#5a3a2a'); P.hline(5,18,18,'#4a2f22'); P.hline(7,16,17,'#6b4532')
    # Blaetter
    leaves=[(6,14,3.2,2.2),(17,14,3.2,2.2),(11,15,3,2),(4,11,2.6,2),(19,11,2.6,2),(9,11,3,2),(15,11,3,2),(12,9,2.5,1.8)]
    for (cx,cy,rx,ry) in leaves:
        for y in range(int(cy-ry-1),int(cy+ry+2)):
            for x in range(int(cx-rx-1),int(cx+rx+2)):
                d=((x-cx)/(rx+.5))**2+((y-cy)/(ry+.5))**2
                if d<=1:
                    k=1 if (x-cx)+(y-cy)<-1 else 2 if d<0.55 else 3
                    if d>0.8 and (y-cy)>0: k=4
                    P.set(x,y,L[k])
        P.set(cx,cy,L[3]); P.set(cx-1,cy-1,L[0])     # Blattader + Glanz
    # Stiele
    for (x,y0,y1) in ((8,5,10),(12,3,9),(16,6,10)):
        P.vline(x,y0,y1,L[3])
    # Blueten-Dolden
    for (cx,cy) in ((8,4),(12,2),(16,5)):
        for (dx,dy) in ((0,0),(-1,0),(1,0),(0,-1),(0,1),(-2,1),(2,1),(-1,-1),(1,-1),(-2,-1),(2,-1),(-1,1),(1,1),(0,2)):
            k=0 if (dx,dy) in ((-1,-1),(0,-1)) else 1 if dy<=0 else 2
            P.set(cx+dx,cy+dy,F[k])
        P.set(cx+1,cy+1,F[3]); P.set(cx,cy,'#fff0a8')
    P.outline(O)
    return P
# ---------------- Holzbank
def bank():
    P=Pix(54,33); W=['#f2c993','#dba468','#b98048','#906033','#664024']; O='#3b2416'
    def slat(x0,x1,y0,y1,top=True):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                k=1 if y==y0 else 3 if y==y1 else 2
                P.set(x,y,W[k])
        # Maserung
        y=y0+(y1-y0)//2 if y1>y0 else y0
        x=x0+R.randint(1,4)
        while x<x1-2:
            n=R.randint(3,7)
            for i in range(n):
                if x+i<x1: P.set(x+i,y + (1 if (i==n-1 and y<y1) else 0),W[3] if y<y1 else W[4])
            x+=n+R.randint(3,8)
        # Ast
        kx=R.randint(x0+6,x1-6); ky=min(y1,y0+1)
        P.set(kx,ky,W[4]); P.set(kx+1,ky,W[3]); P.set(kx-1,ky,W[2])
        # abgenutzte Kanten
        for x in range(x0,x1+1):
            if R.random()<0.18: P.set(x,y0,W[0])
        # Naegel
        P.set(x0+1,y0+(y1-y0)//2,'#8c949c'); P.set(x1-1,y0+(y1-y0)//2,'#8c949c')
    def post(x0,x1,y0,y1):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1): P.set(x,y,W[2] if x==x0 else W[3] if x<x1 else W[4])
        P.set(x0,y0,W[1])
    post(5,7,1,31); post(46,48,1,31)          # hintere Pfosten
    for (y0,y1) in ((3,5),(7,9),(11,13)): slat(4,49,y0,y1)
    post(4,6,22,31); post(47,49,22,31)        # vordere Beine
    # Sitz (von oben schraeg): zwei Latten + Vorderkante
    slat(2,51,17,18); slat(2,51,19,20)
    for x in range(2,52): P.set(x,21,W[3]); P.set(x,22,W[4])
    P.hline(3,50,21,W[3])
    # Armlehnen
    for (x0,x1) in ((0,8),(45,53)):
        for x in range(x0,x1+1): P.set(x,14,W[1]); P.set(x,15,W[3])
        P.set(x0,14,W[0])
    post(1,3,16,31); post(50,52,16,31)
    # Schatten unter dem Sitz zwischen den Beinen
    P.outline(O)
    return P
# ---------------- Vogeltraenke aus Stein mit Rotkehlchen
def vogeltraenke():
    P=Pix(34,41); S=['#eeeadf','#d1cabb','#aca495','#878073','#615b51']; O='#3b3733'
    Wt=['#dcf4f6','#a8dee7','#79c3d5','#5aa0bd']
    # Fuss
    for y in range(34,40):
        t=(y-34)/5; xa=round(10-2*t); xb=round(24+2*t)
        for x in range(xa,xb+1): P.set(x,y,S[ramp_col(x-xa,xb-xa+1)])
    P.hline(9,25,34,S[0]); P.hline(8,26,39,S[4])
    # Saeule
    for y in range(16,34):
        for x in range(14,21): P.set(x,y,S[ramp_col(x-14,7)])
    for y in (19,30):
        for x in range(13,22): P.set(x,y,S[max(0,ramp_col(x-13,9)-1)]); P.set(x,y+1,S[min(4,ramp_col(x-13,9)+1)])
    # Schale
    for y in range(10,17):
        t=(y-10)/6; xa=round(3+6*t); xb=round(30-6*t)
        for x in range(xa,xb+1): P.set(x,y,S[min(4,ramp_col(x-xa,xb-xa+1)+(1 if y>13 else 0))])
    P.ell(16.5,8.5,14,3.6,S[1])
    for x in range(3,31): 
        if P.get(x,7): P.set(x,6 if False else 7,S[0]) if x<14 else None
    P.ell(16.5,8.8,11.2,2.4,Wt[2])
    P.ell(16.5,9.3,9.5,1.6,Wt[1])
    P.hline(9,14,8,Wt[0]); P.hline(19,22,9,Wt[0])          # Spiegelung
    P.hline(7,26,11,S[3])                                     # Schatten unter dem Rand
    # Moos und Riss
    for (x,y) in ((9,38),(10,38),(11,37),(22,38),(23,38),(15,33),(16,33),(14,32),(6,13),(7,14),(26,13)):
        P.set(x,y,'#7f9c4d' if (x+y)%2 else '#5e7d3a')
    for (x,y) in ((18,22),(18,23),(19,24),(19,25)): P.set(x,y,S[4])
    for _ in range(25):
        x=R.randint(4,29); y=R.randint(10,38)
        if P.get(x,y) and y>11: P.set(x,y,R.choice(S[1:4]))
    # Rotkehlchen auf dem Rand
    bird=['...bb..','..bbbb.','.ebbbbk','oobbbb.','.oob...','..b.b..']
    C={'b':'#8a5a3c','e':'#1c1416','k':'#e9a23b','o':'#f0874a'}
    for y,r in enumerate(bird):
        for x,ch in enumerate(r):
            if ch!='.': P.set(24+x,y,C[ch])
    P.set(27,1,'#a87452'); P.set(28,2,'#6a4430')
    P.outline(O)
    return P
# ---------------- Gartenlaterne auf Pfahl
def laterne():
    P=Pix(18,58); M=['#9aa6b2','#6a7581','#4a535e','#30373f']; O='#1e2329'
    G=['#fff8d4','#ffe58e','#f7bd52','#d98b34']
    # Pfahl
    for y in range(24,54):
        P.set(7,y,M[0]); P.set(8,y,M[1]); P.set(9,y,M[2]); P.set(10,y,M[3])
    for (y) in (26,40): 
        for x in range(6,12): P.set(x,y,M[1] if x<9 else M[2])
    for y in range(53,57):
        for x in range(4,14): P.set(x,y,M[min(3,1+(x>8)+(y==56))])
    for (x,y) in ((9,33),(9,34),(10,45),(8,48)): P.set(x,y,'#8a5a3c')     # Rost
    # Bodenplatte der Laterne
    for x in range(3,15): P.set(x,22,M[1]); P.set(x,23,M[2])
    # Glas
    for y in range(9,22):
        for x in range(4,14):
            d=abs(x-8.5)/5+abs(y-15)/7
            P.set(x,y,G[0] if d<0.35 else G[1] if d<0.7 else G[2] if d<1.05 else G[3])
    # Rahmen
    for y in range(8,23): P.set(3,y,M[1]); P.set(14,y,M[3]); P.set(8,y,M[2]); P.set(9,y,M[2])
    for x in range(3,15): P.set(x,8,M[1]); P.set(x,15,M[2])
    # Kerze
    P.set(8,17,'#fffdf2'); P.set(9,17,'#fffdf2'); P.set(8,18,'#f4e9d2'); P.set(9,18,'#e5d6b8'); P.set(8,16,'#ffb347')
    # Dach
    for y in range(3,8):
        w=1+ (y-3)*2
        for x in range(9-w,9+w): P.set(x,y,M[0] if x<8 else M[1] if x<11 else M[2])
    P.hline(1,16,7,M[2]); P.set(1,7,M[1])
    P.set(8,0,M[0]); P.set(9,0,M[1]); P.set(8,1,M[1]); P.set(9,1,M[2]); P.set(8,2,M[1]); P.set(9,2,M[2])
    # Haken
    P.set(15,10,M[1]); P.set(16,11,M[2]); P.set(16,12,M[2])
    P.outline(O)
    return P
# ---------------- Rosenstrauch
def rosenstrauch():
    P=Pix(38,31); L=['#bfe37f','#8cc35b','#5d9b45','#3d7438','#28502d']; O='#1b3320'
    blobs=[(8,20,7,6),(19,18,9,8),(30,20,7,6),(13,11,6,5),(25,11,6,5),(19,7,5,4),(5,26,4,3),(33,26,4,3),(19,25,10,4)]
    for (cx,cy,rx,ry) in blobs:
        for y in range(int(cy-ry-1),int(cy+ry+2)):
            for x in range(int(cx-rx-1),int(cx+rx+2)):
                d=((x-cx)/(rx+.5))**2+((y-cy)/(ry+.5))**2
                if d<=1:
                    k=1 if (x-cx)*0.7+(y-cy)<-ry*0.5 else 2 if d<0.5 else 3 if (y-cy)<ry*0.4 else 4
                    P.set(x,y,L[k])
    # einzelne Blaetter als kleine Spitzen
    for _ in range(46):
        x=R.randint(2,35); y=R.randint(3,28)
        if P.get(x,y):
            P.set(x,y,L[1]); P.set(x+1,y+1,L[2]); P.set(x+1,y,L[3])
    for _ in range(5):
        x=R.randint(4,34); y=R.randint(10,27)
        if P.get(x,y): P.set(x,y,'#c9b84a')          # gelbes Blatt
    rose=['.ab.','abca','acba','.aa.']; C={'a':'#9c1f33','b':'#df4559','c':'#ff8e9a'}
    for (rx,ry) in ((9,14),(18,4),(26,9),(31,17),(14,20),(23,17),(6,22)):
        for y,r in enumerate(rose):
            for x,ch in enumerate(r):
                if ch!='.': P.set(rx+x,ry+y,C[ch])
    for (bx,by) in ((12,8),(29,13),(20,12)):
        P.set(bx,by,'#c22e45'); P.set(bx,by+1,'#5d9b45')
    # Stiele mit Dornen unten
    for x in (14,19,24):
        for y in range(27,31): P.set(x,y,'#4f6a33')
        P.set(x+1,28,'#7a5a3a')
    P.outline(O)
    return P
ALL=[('Giesskanne',giesskanne),('Blumentopf mit Geranie',topf_geranie),('Gartenbank',bank),('Vogeltraenke',vogeltraenke),('Gartenlaterne',laterne),('Rosenstrauch',rosenstrauch)]
