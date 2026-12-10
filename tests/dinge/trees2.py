# Baeume in Schraegansicht von oben (wie im Referenzbild): grosse Krone von oben, kurzer Stamm,
# Wurzeln auf dem Boden, Schatten. Licht oben links, Schatten blaeulich, Umriss farbig dunkel.
from px import *
import math
def ramp_i(lv,n): return min(n-1,max(0,int((1-lv)/2*n)))
def clump(P,cx,cy,r,R,rng,squash=0.85,rim=True):
    n=len(R)
    for y in range(int(cy-r-2),int(cy+r+3)):
        for x in range(int(cx-r-2),int(cx+r+3)):
            dx=(x-cx)/r; dy=(y-cy)/(r*squash); d=math.hypot(dx,dy)
            a=math.atan2(dy,dx)
            edge=1+0.05*math.sin(a*9+cx*0.7)+0.04*math.sin(a*14+cy)+0.03*math.sin(a*23+cx)
            if d>edge: continue
            lv=0.9-1.1*(d*0.6+ (dx*0.45+dy*0.9)*0.55+0.25)
            if dy<-0.2 and d<0.75: lv+=0.25                  # Licht oben auf dem Buschel
            k=ramp_i(max(-1,min(1,lv)),n)
            if rim and d>edge-0.2 and dy>0.15: k=n-1          # dunkle Unterkante trennt die Buschel
            h=((x*73856093)^(y*19349663)^(int(cx*7)*83492791))&1023
            if h<60 and k<n-1: k+=1
            P.set(x,y,R[k])
    # Blattbuendel / Glanz
    for _ in range(int(r*r*0.14)):
        a=rng.random()*6.283; rr=rng.random()**0.7*r*0.85
        x=round(cx+math.cos(a)*rr); y=round(cy+math.sin(a)*rr*squash)
        cur=P.get(x,y)
        if not cur: continue
        try: k=[hx(c) for c in R].index(cur)
        except ValueError: continue
        if math.sin(a)<-0.1 and k>0: P.set(x,y,R[k-1]); P.set(x+1,y,R[k-1])
        elif math.sin(a)>0.3 and k<n-1: P.set(x,y,R[k+1]); P.set(x-1,y+1,R[k+1])
def shadow(P,cx,cy,rx,ry,col=(26,40,30,90)):
    for y in range(int(cy-ry-1),int(cy+ry+2)):
        for x in range(int(cx-rx-1),int(cx+rx+2)):
            if ((x-cx)/(rx+.5))**2+((y-cy)/(ry+.5))**2<=1 and 0<=x<P.w and 0<=y<P.h and P.a[y,x,3]==0:
                P.a[y,x]=col
def trunk(P,xc,ytop,ybot,w,B,rng,roots=True):
    n=len(B)
    for y in range(ytop,ybot+1):
        t=(y-ytop)/max(1,ybot-ytop); ww=w*(0.85+0.15*t)
        x0=round(xc-ww/2); x1=round(xc+ww/2)
        for x in range(x0,x1+1):
            u=(x-x0)/max(1,x1-x0)
            k=1 if u<0.2 else 0 if u<0.3 else 2 if u<0.55 else 3 if u<0.8 else 4
            if ((x*7)^(y//2*3))%6==0 and k<n-1: k+=1
            P.set(x,y,B[min(n-1,k)])
    if roots:
        for (dx,ln,dy) in ((-1,1.0,0),(1,1.0,0),(-0.45,0.7,2),(0.5,0.7,2)):
            for i in range(int(w*0.9*ln)):
                t=i/(w*0.9*ln); th=max(1,round((w*0.35)*(1-t)))
                x=xc+dx*(w*0.4+i); y=ybot-th+round(t*3)+dy
                for k in range(th+1):
                    P.set(round(x),y+k,B[1] if k==0 else B[3] if k<th else B[4])
def finish(P,O):
    # Umriss nur um deckende Pixel (Schatten bleibt ohne Umriss)
    m=P.a[...,3]==255; Pm=np.pad(m,1)
    ring=(~m)&(Pm[2:,1:-1]|Pm[:-2,1:-1]|Pm[1:-1,2:]|Pm[1:-1,:-2])
    for y,x in zip(*np.where(ring)): P.a[y,x]=hx(O)
    return P
BARK=['#c49464','#a0714a','#7e5538','#5e3d2b','#40291f']
def crown(P,cl,R,rng):
    for (cx,cy,r) in sorted(cl,key=lambda c:c[1]): clump(P,cx,cy,r,R,rng)
def laubbaum(seed,W,Hh,R,cl,trunk_w,trunk_top,extras=None,bark=BARK,O='#173328'):
    rng=random.Random(seed); P=Pix(W,Hh)
    shadow(P,W/2,Hh-8,W*0.36,7)
    trunk(P,W//2,trunk_top,Hh-9,trunk_w,bark,rng)
    crown(P,cl,R,rng)
    if extras: extras(P,rng)
    return finish(P,O)
GREEN=['#d8ef8a','#a9d65f','#76b44c','#4f8e45','#36694a','#24474a']
def apfelbaum():
    cl=[(35,48,16),(60,40,18),(84,48,16),(46,62,17),(74,62,17),(60,24,14),(28,68,12),(92,68,12),(60,72,16)]
    def ex(P,rng):
        for (x,y) in [(34,44),(52,36),(70,38),(86,50),(44,60),(66,58),(58,70),(30,64),(78,68),(90,62),(62,24),(48,72)]:
            for dy,r in enumerate(['abb','bbc','.cd']):
                for dx,ch in enumerate(r):
                    if ch!='.': P.set(x+dx,y+dy,{'a':'#ffb4a2','b':'#e8473f','c':'#b92b2e','d':'#7e1d24'}[ch])
            P.set(x+1,y-1,'#5a3a22')
        for (x,y) in ((40,112),(80,113)): P.set(x,y,'#e8473f'); P.set(x+1,y,'#b92b2e')
    return laubbaum(1,120,118,GREEN,cl,14,70,ex)
def eiche():
    R=['#c6e07a','#97c257','#6c9c45','#4b7b41','#335a45','#213f40']
    cl=[(40,60,22),(78,46,26),(116,60,22),(56,86,22),(100,86,22),(78,26,20),(24,84,15),(132,84,15),(78,96,22),(50,36,16),(106,36,16)]
    def ex(P,rng):
        for (x,y) in ((60,140),(66,141),(100,142)): P.set(x,y,'#8a5a2c'); P.set(x,y-1,'#c08a4a')
        P.ell(84,124,1.5,2,'#2e1f18')
    return laubbaum(2,156,150,R,cl,22,96,ex,O='#152b25')
def kirschbaum():
    R=['#fff2f6','#ffcfdf','#f7a3c0','#e27aa2','#b95b88','#7f416c']
    cl=[(34,46,15),(58,38,17),(82,46,15),(44,60,16),(72,60,16),(58,22,13),(26,64,11),(90,64,11),(58,70,15)]
    DB=['#7a5560','#62444f','#4c3540','#3a2832','#2a1c25']
    def ex(P,rng):
        for _ in range(70):
            x=rng.randint(12,104); y=rng.randint(10,84)
            if P.get(x,y) and P.a[y,x,3]==255: P.set(x,y,'#ffffff' if rng.random()<0.45 else '#ff86ad')
        for _ in range(22):
            x=rng.randint(10,106); y=rng.randint(92,112)
            if P.a[y,x,3]<255: P.set(x,y,'#ffc2d4'); P.set(x+1,y,'#f59ab9')
    return laubbaum(5,116,116,R,cl,12,68,ex,bark=DB,O='#4a2636')
def ahorn():
    R=['#ffe792','#ffc24e','#f6963a','#dd6a2e','#b04a2c','#7a3526']
    cl=[(34,46,15),(58,38,17),(82,46,15),(44,60,16),(72,60,16),(58,22,13),(26,64,11),(90,64,11),(58,70,15)]
    def ex(P,rng):
        for _ in range(28):
            x=rng.randint(14,102); y=rng.randint(12,84)
            if P.a[y,x,3]==255: P.set(x,y,'#d9402b' if rng.random()<0.5 else '#fff0a0')
        for _ in range(30):
            x=rng.randint(16,100); y=rng.randint(100,112)
            if P.a[y,x,3]<255: P.set(x,y,rng.choice(['#f6963a','#dd6a2e','#ffc24e','#b04a2c']))
    return laubbaum(8,116,116,R,cl,12,68,ex,O='#3a2216')
def birke():
    R=['#ecf6a8','#c6e47e','#9bc960','#73a84c','#527f45','#3a5e44']
    W=['#fbfaf4','#e9e5da','#cfc8ba','#a7a092','#7d776c']
    cl=[(32,44,12),(54,36,13),(76,44,12),(42,58,12),(66,58,12),(54,20,11),(24,60,9),(84,60,9),(54,70,11)]
    def ex(P,rng):
        for y in range(76,104,5):
            x=50+((y*7)%5); P.set(x,y,'#2a2426'); P.set(x+1,y,'#2a2426'); P.set(x+2,y,'#5a5456')
        for _ in range(30):
            x=rng.randint(14,94); y=rng.randint(8,80)
            if P.a[y,x,3]==255 and rng.random()<0.6: P.a[y,x]=0
    return laubbaum(4,108,112,R,cl,9,66,ex,bark=W,O='#283a28')
def trauerweide():
    rng=random.Random(6); P=Pix(150,150)
    R=['#dcef90','#b2d86c','#87b955','#629746','#467645','#2f5644']
    shadow(P,75,141,56,8)
    trunk(P,75,74,141,20,BARK,rng)
    crown(P,[(48,52,22),(102,52,22),(75,36,24),(34,70,15),(116,70,15),(75,64,20)],R,rng)
    for i in range(70):
        x=rng.randint(14,136); y0=rng.randint(50,80); ln=rng.randint(30,62)
        if abs(x-75)<10 and rng.random()<0.75: continue
        ci=rng.randint(1,4)
        for y in range(y0,min(138,y0+ln)):
            xx=x+round(math.sin(y*0.08+i)*1.2)
            P.set(xx,y,R[ci])
            if (y+i)%4==0: P.set(xx+1,y,R[min(5,ci+1)])
            if (y+i)%5==0: P.set(xx-1,y,R[max(0,ci-1)])
        P.set(x,min(137,y0+ln),R[5])
    return finish(P,'#1d3322')
def fichte():
    # von oben: Etagen aus strahlenfoermigen, nach unten haengenden Zweigen (unten breit, oben klein)
    rng=random.Random(3); P=Pix(116,156)
    N=['#c4e3a0','#96c482','#6ba370','#4c8262','#346256','#22434a']
    shadow(P,58,147,40,7)
    trunk(P,58,120,147,11,BARK,rng)
    tiers=6
    for i in range(tiers):                       # unterste Etage zuerst
        t=1-i/(tiers-1); cy=24+(tiers-1-i)*17; R=14+t*40; ry=0.42
        nf=9+round(t*8)
        fr=[(j/nf*6.283+i*0.4) for j in range(nf)]
        fr.sort(key=lambda a: math.sin(a))      # hintere Zweige zuerst
        for a in fr:
            ca,sa=math.cos(a),math.sin(a)
            L=R*(0.85+0.15*rng.random())
            lit = (ca*0.5+sa*0.85)<0.1
            for q in range(0,int(L)+1):
                u=q/L; w=max(1,round((1-u)*R*0.22+1))
                droop=round(u*u*7)
                x=58+ca*q; y=cy+sa*q*ry+droop
                for k in range(-w,w+1):
                    px=round(x-sa*k*0.9); py=round(y+ca*k*0.4)
                    edge=abs(k)>=w-0
                    lv=(0.55 if lit else -0.2)+(0.35 if k<0 else -0.25)-u*0.35
                    if edge: lv-=0.55
                    if sa>0.3 and u>0.5: lv-=0.25
                    kk=ramp_i(max(-1,min(1,lv)),len(N))
                    h=((px*73856093)^(py*19349663))&1023
                    if h<80 and kk<5: kk+=1
                    P.set(px,py,N[kk])
            # Spitze hell
            tx=round(58+ca*L); ty=round(cy+sa*L*ry+7)
            P.set(tx,ty,N[1] if lit else N[3])
        # Mitte der Etage etwas dunkler (Schatten der Etage darueber)
        if i<tiers-1: P.ell(58,cy+2,R*0.28,R*0.1,N[4])
    for (x,y) in ((38,78),(76,96),(48,112),(84,66)):
        P.set(x,y,'#8a5a36'); P.set(x,y+1,'#6b4229'); P.set(x+1,y+1,'#4e301f')
    for y in range(14,22): P.set(58,y,N[1] if y<18 else N[2]); P.set(57,y+2,N[2])
    return finish(P,'#112630')
def baumstumpf():
    rng=random.Random(11); P=Pix(40,32)
    shadow(P,20,26,16,4)
    trunk(P,20,10,26,20,BARK,rng)
    # Schnittflaeche von oben mit Jahresringen
    for y in range(4,15):
        for x in range(8,33):
            d=math.hypot((x-20)/11.5,(y-9.5)/5)
            if d<=1:
                ring=int(d*5)
                c=['#f2d29a','#e2bb80','#d4a86c','#c49460','#a87a4a'][ring]
                if d>0.88: c='#7e5538'
                P.set(x,y,c)
    P.set(20,9,'#b98a58'); P.set(21,9,'#b98a58'); P.hline(14,17,8,'#c99b63')
    for (x,y) in ((12,20),(13,22),(27,18),(28,21)): P.set(x,y,'#6f8f42')
    return finish(P,'#2e1e15')
ALL=[('Apfelbaum',apfelbaum),('Eiche',eiche),('Fichte',fichte),('Birke',birke),('Kirschbaum',kirschbaum),('Trauerweide',trauerweide),('Ahorn im Herbst',ahorn),('Baumstumpf',baumstumpf)]
