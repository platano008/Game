from haus import *
def mix(a,b,t): return tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3))+(255,)
# ================= Geraeteschuppen
def schuppen():
    rng=random.Random(1); W,H=150,196; P=Pix(W,H)
    x0,x1=16,131; gy=H-12; wt=gy-112
    shadow(P,x1+1,wt+10,x1+10,gy+4); shadow(P,x0+6,gy+1,x1+10,gy+5)
    planks_v(P,x0,wt,x1,gy-8,WOOD,bw=7,rng=rng)
    stones_wall(P,x0-2,gy-7,x1+2,gy,STONE,rng,big=(10,4))
    door(P,x0+60,gy-8-104+2,40,104,DARKW,rng,window=False)
    window_(P,x0+16,wt+30,20,18,DARKW,panes=(2,2),shutters=False,box=False)
    # Dach (Blech) von oben, mit Ueberstand und Traufkante
    ry0=wt-54
    roof_metal(P,x0-8,ry0,x1+8,wt-3,METAL,rng)
    P.hline(x0-8,x1+8,wt-2,METAL[3]); P.hline(x0-8,x1+8,wt-1,METAL[4]); P.hline(x0-6,x1+6,wt,DARKW[4])
    P.hline(x0-8,x1+8,ry0,METAL[0]); P.hline(x0-8,x1+8,ry0+1,METAL[1])    # First
    # Besen und Rechen angelehnt
    for y in range(gy-58,gy-6): P.set(x0+4,y,WOOD[1]); P.set(x0+5,y,WOOD[3])
    for i in range(10):
        for j in range(-3-i//3,4+i//3): P.set(x0+4+j,gy-8+i-4,THATCH[2 if (j+i)%2 else 3])
    for y in range(gy-64,gy-2): P.set(x1-4,y-(y-gy)//12,WOOD[2])
    for j in range(-5,6): P.set(x1-4+j,gy-65,METAL[2]); 
    for j in range(-5,6,2): P.set(x1-4+j,gy-64,METAL[3]); P.set(x1-4+j,gy-63,METAL[4])
    grass_tufts(P,(x0-3,x0+30,x1-20,x1+4),gy)
    P.outline(OUT); return P
# ================= Fachwerkhaus
def fachwerk():
    rng=random.Random(2); W,H=270,320; P=Pix(W,H)
    x0,x1=30,229; gy=H-14; wt=gy-150
    shadow(P,x1+1,wt+12,x1+14,gy+6); shadow(P,x0+8,gy+1,x1+14,gy+6)
    # Putz
    for y in range(wt,gy-10):
        for x in range(x0,x1+1):
            k=0 if (x*7+y*3)%23 else 1
            if (x*13+y*7)%41==0: k=2
            P.set(x,y,PLAST[k])
    # Fachwerk-Balken
    beam=DARKW
    def bv(x,y0_,y1_):
        for y in range(y0_,y1_+1): P.set(x,y,beam[1]); P.set(x+1,y,beam[2]); P.set(x+2,y,beam[2]); P.set(x+3,y,beam[3])
    def bh(y,x0_,x1_):
        for x in range(x0_,x1_+1): P.set(x,y,beam[1]); P.set(x,y+1,beam[2]); P.set(x,y+2,beam[3])
    def bd(xa,ya,xb,yb):
        n=max(abs(xb-xa),abs(yb-ya))
        for i in range(n+1):
            x=round(xa+(xb-xa)*i/n); y=round(ya+(yb-ya)*i/n)
            for k in range(4): P.set(x+k,y,beam[1+min(2,k)])
    bh(wt,x0,x1); bh(wt+70,x0,x1); bh(gy-13,x0,x1)
    for x in (x0,x0+60,x0+120,x1-3): bv(x,wt,gy-11)
    bd(x0+4,wt+3,x0+56,wt+67); bd(x1-60,wt+67,x1-6,wt+3); bd(x0+124,wt+73,x0+176,gy-16)
    stones_wall(P,x0-2,gy-10,x1+2,gy,STONE,rng,big=(11,5))
    door(P,x0+75,gy-10-106+1,40,106,WOOD,rng,window=True)
    # Stufen
    for i,(dx,y) in enumerate(((0,gy-4),(4,gy))):
        P.rect(x0+69-dx,y-3,x0+120+dx,y,STONE[2]); P.hline(x0+69-dx,x0+120+dx,y-3,STONE[0]); P.hline(x0+69-dx,x0+120+dx,y,STONE[4])
    window_(P,x0+18,wt+22,24,22,DARKW,panes=(2,2),shutters=True,box=True,rng=rng)
    window_(P,x1-48,wt+22,24,22,DARKW,panes=(2,2),shutters=True,box=True,rng=rng)
    window_(P,x1-48,wt+92,24,22,DARKW,panes=(2,2),shutters=True,box=True,rng=rng)
    # Dach (Ziegel) von oben mit Moos, Traufe, First
    ry0=wt-108
    roof_tiles(P,x0-10,ry0+4,x1+10,wt-4,TILE,rng)
    P.hline(x0-10,x1+10,wt-3,TILE[4]); P.hline(x0-10,x1+10,wt-2,TILE[5]); P.hline(x0-8,x1+8,wt-1,DARKW[4])
    for x in range(x0-10,x1+11):                                   # Firstziegel
        P.set(x,ry0,TILE[1]); P.set(x,ry0+1,TILE[0] if x%6<3 else TILE[1]); P.set(x,ry0+2,TILE[2]); P.set(x,ry0+3,TILE[4])
    # Regenrinne + Fallrohr rechts
    P.hline(x0-10,x1+10,wt,METAL[2]); P.hline(x0-10,x1+10,wt+1,METAL[4])
    for y in range(wt,gy-6): P.set(x1+6,y,METAL[1]); P.set(x1+7,y,METAL[2]); P.set(x1+8,y,METAL[4])
    # Regentonne
    bx=x1+10; by=gy-26
    for y in range(by,gy+1):
        for x in range(bx,bx+18):
            u=(x-bx)/18; k=0 if u<0.25 else 1 if u<0.55 else 2 if u<0.8 else 3
            P.set(x,y,WOOD[k+1])
    for yy in (by+4,gy-4): P.hline(bx,bx+17,yy,METAL[3]); P.hline(bx,bx+17,yy+1,METAL[4])
    P.hline(bx+1,bx+16,by,GLASS[2]); P.hline(bx+3,bx+8,by,GLASS[0])
    # Schornstein (Blech) mit Rauch
    cx=x1-50; cy=ry0-20
    for y in range(cy,ry0+20):
        for x in range(cx,cx+10): P.set(x,y,METAL[0 if x<cx+3 else 1 if x<cx+6 else 2 if x<cx+8 else 3])
    P.rect(cx-2,cy-4,cx+11,cy-1,METAL[1]); P.hline(cx-2,cx+11,cy-4,METAL[0]); P.hline(cx-2,cx+11,cy-1,METAL[3])
    for (sx,sy,r) in ((cx+5,cy-10,3),(cx+9,cy-17,4),(cx+4,cy-25,3)):
        for y in range(sy-r,sy+r+1):
            for x in range(sx-r,sx+r+1):
                if (x-sx)**2+(y-sy)**2<=r*r and y>=0: P.a[y,x]=(236,236,238,150) if (x+y)%3 else (214,216,222,150)
    grass_tufts(P,(x0-4,x0+40,x1-30,x1+30),gy)
    P.outline(OUT); return P
# ================= Gewaechshaus
def gewaechshaus():
    rng=random.Random(3); W,H=230,240; P=Pix(W,H)
    x0,x1=20,209; gy=H-12; wt=gy-120
    shadow(P,x1+1,wt+10,x1+12,gy+5); shadow(P,x0+6,gy+1,x1+12,gy+5)
    # Innenraum (wird spaeter vom Glas getoent)
    inner=Pix(W,H)
    for y in range(wt-80,gy-18):
        for x in range(x0,x1+1): inner.set(x,y,P_('#cfe0d2') if y<wt else P_('#b9cdbf'))
    for sy in (wt+40,gy-34):                                       # Regalbretter mit Toepfen und Pflanzen
        inner.rect(x0+4,sy,x1-4,sy+3,WOOD[2]); inner.hline(x0+4,x1-4,sy,WOOD[1]); inner.hline(x0+4,x1-4,sy+3,WOOD[4])
        x=x0+10
        while x<x1-14:
            pw=rng.randint(8,11)
            for yy in range(sy-8,sy):
                for xx in range(x,x+pw):
                    inner.set(xx,yy,TILE[1] if xx<x+pw//2 else TILE[3])
            inner.hline(x-1,x+pw,sy-8,TILE[0])
            # Pflanze
            for _ in range(28):
                a=rng.uniform(math.pi,2*math.pi); r=rng.uniform(1,9)
                px_=x+pw//2+math.cos(a)*r; py=sy-9+math.sin(a)*r*1.2
                inner.set(px_,py,LEAF[rng.randint(0,4)])
            if rng.random()<0.45:
                f=rng.choice(FL); inner.set(x+pw//2,sy-16,f[1]); inner.set(x+pw//2+1,sy-16,f[2])
            x+=pw+rng.randint(7,12)
    # Ziegelsockel
    for y in range(gy-17,gy+1):
        r=(y-(gy-17))//4
        for x in range(x0,x1+1):
            u=(x+ (r%2)*5)%10; v=(y-(gy-17))%4
            k=0 if v==0 else 1 if u<8 else 2
            if v==3 or u==9: k=3
            P.set(x,y,BRICK[k])
    P.hline(x0-1,x1+1,gy-18,STONE[0]); P.hline(x0-1,x1+1,gy-17,STONE[3])
    # Glas ueber Innenraum
    for y in range(wt-80,gy-18):
        for x in range(x0,x1+1):
            if inner.a[y,x,3]:
                base=inner.a[y,x]; g=GLASS[1] if y>=wt else GLASS[0]
                c=mix(base,g,0.42)
                if (x-y)%37<3 or (x-y)%37==5: c=mix(c,(255,255,255,255),0.55)   # Spiegelstreifen
                P.set(x,y,c)
    # Rahmen: Wand
    fr=WOOD
    for x in range(x0,x1+1,38):
        for y in range(wt,gy-18): P.set(x,y,fr[1]); P.set(x+1,y,fr[2]); P.set(x+2,y,fr[4])
    for y in (wt,wt+40,gy-20): P.hline(x0,x1,y,fr[1]); P.hline(x0,x1,y+1,fr[3])
    for y in range(wt,gy-18): P.set(x1-2,y,fr[1]); P.set(x1-1,y,fr[2]); P.set(x1,y,fr[4])
    # Tuer (Glas) in der Mitte
    dx0=x0+76; P.rect(dx0,gy-18-104,dx0+38,gy-19,(0,0,0,0)) if False else None
    for y in range(gy-18-104,gy-18):
        for x in range(dx0,dx0+38):
            if x in (dx0,dx0+1,dx0+36,dx0+37) or y in (gy-18-104,gy-18-103,gy-60,gy-59): P.set(x,y,fr[2] if x<dx0+30 else fr[3])
    P.set(dx0+32,gy-62,METAL[1]); P.set(dx0+33,gy-62,METAL[3])
    # Dach (Glas) von oben mit Sprossen, Dachfenster offen
    for x in range(x0-4,x1+5,19):
        for y in range(wt-80,wt): P.set(x,y,fr[1]); P.set(x+1,y,fr[3])
    for y in (wt-80,wt-40,wt-2): P.hline(x0-4,x1+4,y,fr[1]); P.hline(x0-4,x1+4,y+1,fr[3])
    # offenes Dachfenster
    ox,oy=x0+120,wt-78
    P.rect(ox,oy-6,ox+36,oy+30,fr[2]); 
    for y in range(oy-4,oy+28):
        for x in range(ox+2,ox+35): P.set(x,y,GLASS[0] if (x-y)%13<3 else GLASS[1])
    P.hline(ox,ox+36,oy+31,fr[4]); P.hline(ox,ox+36,oy+32,(40,50,50,110))
    for y in range(oy+30,oy+38): P.set(ox+30,y,METAL[2])
    grass_tufts(P,(x0-3,x0+50,x1-40,x1+4),gy)
    P.outline(OUT); return P
# ================= Cottage mit Strohdach
def cottage():
    rng=random.Random(5); W,H=300,300; P=Pix(W,H)
    x0,x1=24,213; gy=H-14; wt=gy-132
    shadow(P,x1+1,wt+12,x1+70,gy+6); shadow(P,x0+8,gy+1,x1+70,gy+6)
    stones_wall(P,x0,wt,x1,gy,STONE,rng,big=(12,7))
    # Fachwerkbalken unter dem Dach
    P.rect(x0,wt,x1,wt+3,DARKW[1]); P.hline(x0,x1,wt+3,DARKW[3])
    window_(P,x0+20,wt+30,24,24,DARKW,panes=(2,2),shutters=False,box=True,rng=rng)
    window_(P,x0+80,wt+30,24,24,DARKW,panes=(2,2),shutters=False,box=True,rng=rng)
    window_(P,x0+140,wt+30,24,24,DARKW,panes=(2,2),shutters=False,box=True,rng=rng)
    # Veranda rechts mit Tuer
    vx0,vx1=x1-4,x1+64
    for y in range(wt+14,gy+1):
        for x in range(vx0+4,vx1-4): 
            if P.a[y,x,3]==0: P.set(x,y,STONE[1] if (x+y)%7 else STONE[2])
    door(P,vx0+16,gy-106,38,106,WOOD,rng,window=True)
    for px_ in (vx0+2,vx1-6):                                          # Pfosten
        for y in range(wt+20,gy+1): P.set(px_,y,WOOD[1]); P.set(px_+1,y,WOOD[2]); P.set(px_+2,y,WOOD[3]); P.set(px_+3,y,WOOD[4])
    # Verandadach (Holzschindeln) von oben
    for y in range(wt-6,wt+20):
        for x in range(vx0-4,vx1+4):
            r=(y-(wt-6))//4; u=(x+(r%2)*4)%8
            k=1 if (y-(wt-6))%4==0 else 2
            if u==7 or (y-(wt-6))%4==3: k=4
            P.set(x,y,WOOD[k])
    P.hline(vx0-4,vx1+3,wt+20,WOOD[4]); P.hline(vx0-4,vx1+3,wt+21,DARKW[4])
    # Strohdach von oben: dick, runde Kanten
    ry0=wt-120
    for y in range(ry0,wt+6):
        for x in range(x0-14,x1+14):
            # abgerundete Ecken
            cx_=min(x-(x0-14),(x1+13)-x); cy_=y-ry0
            if cx_<10 and cy_<10 and (10-cx_)**2+(10-cy_)**2>100: continue
            P.set(x,y,THATCH[2])
    roof_thatch(P,x0-14,ry0,x1+13,wt+5,THATCH,rng)
    for x in range(x0-14,x1+14):                                     # dicke Traufkante
        P.set(x,wt+4,THATCH[3]); P.set(x,wt+5,THATCH[4]); P.set(x,wt+6,THATCH[5])
        if x%3==0: P.set(x,wt+7,THATCH[4])
    for x in range(x0-12,x1+12):
        if (x//3)%2: P.set(x,ry0,THATCH[1]); P.set(x,ry0+1,THATCH[0])
    # Gaube (Dachfenster) im Stroh
    gx=x0+86; gyy=wt-72
    for y in range(gyy-14,gyy+30):
        for x in range(gx-6,gx+38):
            d=((x-(gx+16))/22)**2+((y-gyy)/18)**2
            if d<=1 and y<gyy+30: P.set(x,y,THATCH[1] if y<gyy-6 else THATCH[2])
    window_(P,gx+4,gyy+2,24,18,DARKW,panes=(2,1),shutters=False,box=False,rng=rng)
    # Steinschornstein mit Rauch
    cx=x0+30; cy=ry0-22
    stones_wall(P,cx,cy,cx+20,ry0+30,STONE,rng,big=(6,4))
    P.rect(cx-2,cy-3,cx+22,cy,STONE[1]); P.hline(cx-2,cx+22,cy-3,STONE[0]); P.hline(cx-2,cx+22,cy,STONE[4])
    for (sx,sy,r) in ((cx+10,cy-9,4),(cx+15,cy-18,5),(cx+9,cy-29,4)):
        for y in range(sy-r,sy+r+1):
            for x in range(sx-r,sx+r+1):
                if (x-sx)**2+(y-sy)**2<=r*r and 0<=y<H: P.a[y,x]=(236,236,238,150) if (x+y)%3 else (214,216,222,150)
    grass_tufts(P,(x0-4,x0+60,x1-60,vx1+2),gy)
    P.outline(OUT); return P
ALL=[('Geraeteschuppen',schuppen),('Fachwerkhaus',fachwerk),('Gewaechshaus',gewaechshaus),('Cottage',cottage)]
if __name__=='__main__':
    OUTD='/home/claude/game/figur/dinge/haeuser'; os.makedirs(OUTD,exist_ok=True)
    items=[(n,f()) for n,f in ALL]
    for n,p in items: Image.fromarray(p.a).save(f'{OUTD}/{n.lower()}.png')
    lotte=Image.open('/home/claude/game/figur/lotte/idle0.png')
    ims=[('Lotte',lotte)]+[(n,Image.fromarray(p.a)) for n,p in items]
    sc=2; gap=10; base=max(i.height for _,i in ims)
    Wd=sum(i.width+gap for _,i in ims)+gap
    c=Image.new('RGBA',(Wd*sc,(base+10)*sc),(214,226,200,255)); x=gap
    for n,i in ims:
        c.alpha_composite(i.resize((i.width*sc,i.height*sc),Image.NEAREST),(x*sc,(base+4)*sc-i.height*sc)); x+=i.width+gap
    c.save('/home/claude/shots/Haeuser.png'); print(c.size)
