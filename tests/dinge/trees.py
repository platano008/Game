from px import *
import math
def H3(c): return np.array(hx(c),np.uint8)
def shade_idx(lv, n):  # lv in [-1,1] -> ramp index (0 = hell)
    t=(1-lv)/2; return min(n-1,max(0,int(t*n)))
def blob(P, cx, cy, r, ramp, rng, rough=0.18, tex=True, dark_bias=0.0):
    n=len(ramp); R=r+2
    for y in range(int(cy-R),int(cy+R)+1):
        for x in range(int(cx-R),int(cx+R)+1):
            dx=(x-cx)/r; dy=(y-cy)/r; d=math.hypot(dx,dy)
            ang=math.atan2(dy,dx)
            edge=1+rough*(0.5*math.sin(ang*7+cx)+0.5*math.sin(ang*11+cy*1.3))
            if d>edge: continue
            lv=-(dx*0.55+dy*0.85)/max(d,0.35)*min(1,d*1.3) + (0.35 if d<0.5 else 0) - dark_bias
            if d>edge-0.18 and dy>-0.2: lv-=0.6           # dunkler Rand unten/rechts
            k=shade_idx(max(-1,min(1,lv)),n)
            hsh=((x*73856093)^(y*19349663)^(int(cx)*83492791))&1023
            if tex and hsh<70 and k<n-1: k+=1            # Blattstruktur, unregelmaessig
            P.set(x,y,ramp[k])
    if tex:                                              # kleine Blattbuendel mit Licht und Schatten
        for _ in range(int(r*r*0.12)):
            a=rng.random()*6.283; rr=rng.random()**0.6*r*0.9
            x=round(cx+math.cos(a)*rr); y=round(cy+math.sin(a)*rr)
            lit=(math.cos(a)*0.55+math.sin(a)*0.85)<0
            cur=P.get(x,y)
            if cur is None: continue
            try: k=[hx(c) for c in ramp].index(cur)
            except ValueError: continue
            if lit and k>0:
                P.set(x,y,ramp[k-1]); P.set(x+1,y,ramp[k-1]); P.set(x,y+1,ramp[k])
            elif not lit and k<n-1:
                P.set(x,y,ramp[k+1]); P.set(x-1,y+1,ramp[k+1])
def leafy_crown(P, clusters, ramp, rng, back=None):
    # clusters: list (cx,cy,r); hintere (dunklere) zuerst
    if back:
        for (cx,cy,r) in clusters: blob(P,cx+1,cy+2,r,back,rng,tex=False,dark_bias=0.5)
    for (cx,cy,r) in sorted(clusters,key=lambda c:c[1]+c[2]*0.3):
        blob(P,cx,cy,r,ramp,rng)
def trunk(P, xc, ybot, ytop, wbot, wtop, ramp, rng, root=4, marks=None):
    n=len(ramp)
    for y in range(ytop,ybot+1):
        t=(y-ytop)/max(1,ybot-ytop); w=wtop+(wbot-wtop)*t
        if y>ybot-root: w+= (root-(ybot-y))*1.2          # Wurzelansatz
        x0=round(xc-w/2); x1=round(xc+w/2)
        for x in range(x0,x1+1):
            u=(x-x0)/max(1,x1-x0)
            k=1 if u<0.25 else 0 if u<0.35 else 2 if u<0.6 else 3 if u<0.85 else 4
            k=min(n-1,k)
            # Rindenstreifen
            if (x*7+ (y//3)*3)%5==0 and k<n-1: k+=1
            P.set(x,y,ramp[k])
    if marks: marks(P)
def branch(P,x0,y0,x1,y1,w,ramp):
    steps=max(abs(x1-x0),abs(y1-y0),1)
    for i in range(steps+1):
        t=i/steps; x=x0+(x1-x0)*t; y=y0+(y1-y0)*t; ww=w*(1-t*0.6)
        for k in range(int(-ww/2),int(ww/2)+1):
            P.set(round(x+k),round(y),ramp[1 if k<0 else 3 if k>0 else 2])
def fruits(P, pts, cols):
    # Apfel 3x3: Glanzpunkt oben links, Schatten unten rechts, Stiel
    for (x,y) in pts:
        pat=['.ab','abc','bcd'] if False else ['abb','bbc','.cd']
        C={'a':cols[0],'b':cols[1],'c':cols[2],'d':cols[3]}
        for dy,r in enumerate(pat):
            for dx,ch in enumerate(r):
                if ch!='.': P.set(x+dx,y+dy,C[ch])
        P.set(x+1,y-1,'#5a3a22')
def finish(P,O): P.outline(O); return P
BARK=['#b58a62','#93694a','#76523a','#5c3f2e','#432d22']
# ---------- Apfelbaum
def apfelbaum():
    r=random.Random(1); P=Pix(110,150)
    L=['#cdeb8b','#9fd162','#71ad49','#4f8a3d','#376932','#264a2a']
    trunk(P,55,149,80,13,8,BARK,r,root=6)
    branch(P,55,92,34,70,5,BARK); branch(P,56,88,78,66,5,BARK); branch(P,55,84,57,55,5,BARK)
    cl=[(30,62,17),(55,48,22),(80,60,18),(42,40,16),(70,38,15),(56,26,15),(22,78,12),(88,78,12),(55,74,18),(38,80,13),(73,80,13)]
    leafy_crown(P,cl,L,r,back=L[3:])
    branch(P,52,88,44,80,3,BARK); branch(P,60,86,66,79,3,BARK)
    pts=[(30,58),(44,68),(62,50),(76,64),(50,34),(84,74),(24,76),(66,30),(40,48),(58,72),(90,58),(34,84),(70,84)]
    fruits(P,pts,['#ffb0a0','#e8473f','#b92b2e','#8a1d22'])
    for (x,y) in ((47,147),(63,148),(70,146)): P.set(x,y,'#d9473f'); P.set(x+1,y,'#a82c2c')   # Fallobst
    return finish(P,'#22341f')
# ---------- Eiche
def eiche():
    r=random.Random(2); P=Pix(150,210)
    L=['#bfd97a','#8fbb55','#679840','#4a7934','#355c2b','#233f22']
    trunk(P,75,209,110,22,13,BARK,r,root=9)
    branch(P,72,130,38,96,8,BARK); branch(P,78,124,112,92,8,BARK); branch(P,75,118,70,70,7,BARK); branch(P,76,120,96,74,6,BARK)
    cl=[(35,92,22),(70,70,28),(108,88,24),(52,52,22),(92,50,22),(72,32,20),(22,112,15),(126,110,15),(48,112,20),(98,112,20),(74,104,22),(40,70,18),(112,66,18)]
    leafy_crown(P,cl,L,r,back=L[3:])
    for (a,b,c,d) in ((60,118,48,108),(88,116,100,106)): branch(P,a,b,c,d,4,BARK)
    # Astloch + Moos
    P.ell(80,160,2,3,'#2e1f18'); P.set(79,158,'#7a5a42')
    for y in range(178,206,2): P.set(64,y,'#6f8f42'); P.set(65,y+1,'#55753a')
    for (x,y) in ((40,200),(46,201),(108,203)): P.set(x,y,'#8a5a2c'); P.set(x,y-1,'#c08a4a')   # Eicheln
    return finish(P,'#1f2e1b')
# ---------- Fichte
def fichte():
    r=random.Random(3); P=Pix(100,220)
    N=['#9fc98a','#6fa56a','#4d8455','#356446','#244a37','#183229']
    trunk(P,50,219,170,9,6,BARK,r,root=4)
    tiers=14
    for i in range(tiers):
        t=i/(tiers-1); ytop=6+i*11; h=22; half=4+t*44
        for y in range(ytop,ytop+h):
            u=(y-ytop)/h; w=half*(0.25+0.75*u)
            # haengende Zweigspitzen
            for x in range(round(50-w),round(50+w)+1):
                rel=(x-50)/max(1,w)
                droop= (abs(rel)**2)*3
                if y>ytop+h-2+droop: continue
                lv=-rel*0.7 - (u-0.4)*1.2
                k=shade_idx(max(-1,min(1,lv)),len(N))
                if (x+y*2)%5==0 and k<5: k+=1
                if (x*3+y)%9==0 and k>0: k-=1
                P.set(x,y+int(droop),N[k])
    # Zapfen
    for (x,y) in ((30,120),(66,150),(42,175),(72,110),(26,160)):
        P.set(x,y,'#8a5a36'); P.set(x,y+1,'#6b4229'); P.set(x+1,y+1,'#4e301f'); P.set(x,y+2,'#6b4229')
    P.set(50,2,N[1]); P.set(50,3,N[2]); P.set(50,4,N[2]); P.set(49,5,N[1])
    return finish(P,'#122219')
# ---------- Birke
def birke():
    r=random.Random(4); P=Pix(100,210)
    L=['#e3f2a0','#bde07a','#93c45c','#6ea248','#4e7f3a','#355c2e']
    W=['#fbfaf4','#e9e5da','#cfc8ba','#a7a092','#7d776c']
    trunk(P,50,209,60,8,5,W,r,root=4)
    for y in range(64,206,7):          # schwarze Rindenzeichen
        x=46+((y*7)%6); P.set(x,y,'#2a2426'); P.set(x+1,y,'#2a2426'); P.set(x+2,y,'#4a4446')
        if y%3==0: P.set(x+3,y+1,'#2a2426')
    for y in (190,198,203): P.hline(45,55,y,'#3a3436')
    branch(P,50,110,28,86,3,W); branch(P,51,100,74,78,3,W); branch(P,50,80,40,56,2,W)
    cl=[(30,78,13),(72,74,13),(48,58,15),(36,44,11),(64,40,12),(52,26,11),(24,96,10),(78,94,10),(50,86,12),(40,108,9),(62,106,9)]
    for c in cl:
        blob(P,c[0],c[1],c[2],L,r,rough=0.32)
    # luftige Luecken
    for _ in range(40):
        x=r.randint(14,86); y=r.randint(16,112)
        if P.get(x,y) and r.random()<0.5: P.set(x,y,(0,0,0,0))
    branch(P,50,96,42,90,2,W)
    for (x,y) in ((44,70),(58,66),(60,90)): P.set(x,y,'#4a4446')
    return finish(P,'#2a3a22')
# ---------- Kirschbaum in Bluete
def kirschbaum():
    r=random.Random(5); P=Pix(120,160)
    B=['#fff1f5','#ffd0de','#f9a8c3','#e57fa6','#c25d86','#93426a']
    DB=['#6e4a52','#5a3a44','#47303a','#36252d','#2a1d24']
    trunk(P,60,159,92,12,7,DB,r,root=6)
    branch(P,59,104,30,80,5,DB); branch(P,61,100,92,76,5,DB); branch(P,60,96,62,62,4,DB); branch(P,60,104,42,92,3,DB)
    cl=[(30,72,16),(60,54,21),(90,70,16),(44,44,15),(78,42,15),(60,30,14),(22,90,11),(98,88,11),(60,82,16),(42,88,12),(80,88,12)]
    leafy_crown(P,cl,B,r,back=B[3:])
    for _ in range(60):                 # einzelne Bluetenpunkte
        x=r.randint(10,110); y=r.randint(18,100)
        if P.get(x,y): P.set(x,y,'#ffffff' if r.random()<0.4 else '#ff86ad')
    for _ in range(18):                 # fallende Blaetter
        x=r.randint(8,112); y=r.randint(106,158)
        if not P.get(x,y): P.set(x,y,'#ffc2d4'); P.set(x+1,y,'#f59ab9')
    branch(P,56,100,48,94,2,DB)
    return finish(P,'#4a2636')
# ---------- Trauerweide
def trauerweide():
    r=random.Random(6); P=Pix(150,190)
    L=['#d6ea8c','#acd36a','#82b552','#5f9443','#447336','#2f552b']
    trunk(P,75,189,90,20,12,BARK,r,root=8)
    branch(P,73,112,44,84,7,BARK); branch(P,78,108,108,82,7,BARK)
    cl=[(50,70,22),(100,70,22),(75,52,24),(32,90,15),(118,90,15),(75,82,18)]
    leafy_crown(P,cl,L,r,back=L[3:])
    # haengende Zweige
    for i in range(60):
        x=r.randint(12,138); y0=r.randint(60,100); ln=r.randint(35,85)
        if abs(x-75)<11 and r.random()<0.7: continue
        col=L[r.randint(1,4)]
        for y in range(y0,min(186,y0+ln)):
            xx=x+round(math.sin(y*0.07+i)*1.2)
            P.set(xx,y,col)
            if (y+i)%4==0: P.set(xx+1,y,L[min(5,L.index(col)+1)])
            if (y+i)%6==0: P.set(xx-1,y,L[max(0,L.index(col)-1)])
    return finish(P,'#1f3320')
# ---------- Ahorn im Herbst
def ahorn():
    r=random.Random(8); P=Pix(110,150)
    A=['#ffe08a','#ffbf4a','#f6943a','#df6a2c','#b84a26','#86331f']
    trunk(P,55,149,84,12,7,BARK,r,root=6)
    branch(P,54,100,30,78,5,BARK); branch(P,56,96,82,74,5,BARK); branch(P,55,92,55,60,4,BARK)
    cl=[(30,70,16),(55,52,21),(82,68,16),(40,40,14),(70,38,14),(56,24,13),(24,86,11),(88,86,11),(55,80,16)]
    leafy_crown(P,cl,A,r,back=A[3:])
    for _ in range(30):
        x=r.randint(10,100); y=r.randint(14,96)
        if P.get(x,y): P.set(x,y,'#d9402b' if r.random()<0.5 else '#ffd36a')
    for _ in range(26):                 # Laub am Boden
        x=r.randint(14,96); y=r.randint(143,149)
        if not P.get(x,y): P.set(x,y,r.choice(['#f6943a','#df6a2c','#ffbf4a','#b84a26']))
    return finish(P,'#3a2216')
# ---------- Zypresse
def zypresse():
    r=random.Random(9); P=Pix(50,190)
    L=['#a7c98a','#78a866','#55874f','#3d6a40','#2a4f32','#1c3826']
    trunk(P,25,189,172,6,5,BARK,r,root=3)
    for i in range(26):
        t=i/25; y=12+i*6.4; w=4+math.sin(t*math.pi)**0.7*15
        blob(P,25+r.randint(-2,2),y,w*0.75,L,r,rough=0.25)
    P.set(25,3,L[1]); P.set(25,4,L[2]); P.set(24,5,L[2]); P.set(26,6,L[3])
    return finish(P,'#14261b')
ALL=[('Apfelbaum',apfelbaum),('Eiche',eiche),('Fichte',fichte),('Birke',birke),('Kirschbaum',kirschbaum),('Trauerweide',trauerweide),('Ahorn im Herbst',ahorn),('Zypresse',zypresse)]
