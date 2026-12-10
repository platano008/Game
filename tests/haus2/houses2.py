from cute import *
def base(Cv,xl,xr,gy,h=6):
    m=Cv.mask_rect(xl-2,gy-h,xr+2,gy); Cv.paint(m,stones(STONE,10,h//2+1 if h<6 else 3),edge=OUT)
def ground_shadow(Cv,xl,xr,gy,top):
    m=Cv.mask_ell((xl+xr)/2+8,gy+1,(xr-xl)/2+12,6)|Cv.mask_poly([(xr,top),(xr+12,top+10),(xr+12,gy),(xr,gy)])
    return m
# ---------------- Schuppen
def schuppen():
    rng=random.Random(1); Cv=C(150,190); cx=72; xl,xr=38,106; gy=178
    yA=48; xL=26; yE=86; D=22
    f=chev(cx,yA,xL,yE)
    sh=ground_shadow(Cv,xl,xr,gy,int(f(xr)))
    wm=wall_mask(Cv,xl,xr,cx,lambda x:f(x)+4,gy)
    Cv.paint(wm,planks(WOOD,8,1),edge=OUT); eave_shade(Cv,wm,lambda x:f(x)+4,4)
    base(Cv,xl,xr,gy,5)
    door(Cv,cx-15,gy-6,30,88,DWOOD,rng,arch=False,win=None,z=True)
    window(Cv,cx-6,int(f(cx))+14,12,10,box=False,cross=True,curtain=False)
    roof(Cv,cx,yA,xL,yE,D,4,MET,'metal',OUT,WOOD,rng)
    # Besen links
    for y in range(gy-58,gy-8): Cv.set(xl-8+(y-(gy-58))//14,y,WOOD[1]); Cv.set(xl-7+(y-(gy-58))//14,y,WOOD[3])
    bm=Cv.mask_poly([(xl-6,gy-12),(xl-1,gy-12),(xl+3,gy),(xl-10,gy)])
    Cv.paint(bm,lambda x,y:THAT[1] if (x+y)%3 else THAT[3],edge=OUT)
    for x in range(xl-6,xl): Cv.set(x,gy-11,H('#f7a8c4'))
    # Rechen rechts
    for y in range(gy-66,gy-2): Cv.set(xr+7-(y-(gy-66))//16,y,WOOD[1]); Cv.set(xr+8-(y-(gy-66))//16,y,WOOD[3])
    for x in range(xr+2,xr+14): Cv.set(x,gy-67,MET[2]); Cv.set(x,gy-68,MET[0])
    for x in range(xr+2,xr+14,2): Cv.set(x,gy-66,MET[3]); Cv.set(x,gy-65,MET[3])
    # Giesskanne
    gm=Cv.mask_rect(xr+14,gy-12,xr+25,gy); Cv.paint(gm,lambda x,y:MET[1] if x<xr+19 else MET[2],edge=OUT)
    for i in range(7): Cv.set(xr+25+i,gy-8-i,MET[3]); Cv.set(xr+25+i,gy-7-i,OUT)
    tufts(Cv,(xl-14,xl+4,xr-4,xr+30),gy,rng)
    outline_all(Cv); Cv.a[sh&(Cv.a[...,3]==0)]=(90,100,80,55); return Cv
# ---------------- Fachwerkhaus
def fachwerk():
    rng=random.Random(2); Cv=C(230,250); cx=108; xl,xr=48,168; gy=236
    yA=56; xL=32; yE=112; D=34
    f=chev(cx,yA,xL,yE); fw=lambda x:f(x)+4
    sh=ground_shadow(Cv,xl,xr,gy,int(f(xr)))
    wm=wall_mask(Cv,xl,xr,cx,fw,gy)
    Cv.paint(wm,lambda x,y:PLAST[0] if (x*7+y*13)%29 else PLAST[1],edge=OUT)
    # Balken
    B=lambda m: Cv.paint(m,lambda x,y:DWOOD[1] if (x+y)%9 else DWOOD[2],edge=OUT)
    yb=int(fw(xl))+2; mid=yb+44
    for x in (xl,xl+38,xr-41,xr-3):
        B(Cv.mask_rect(x,int(fw(x+2)),x+3,gy-8)&wm)
    B(Cv.mask_rect(xl,yb-2,xr,yb+1)&wm); B(Cv.mask_rect(xl,mid,xr,mid+3)&wm)
    for (a,b_) in (((xl+3,yb+2),(xl+37,mid)),((xr-4,yb+2),(xr-38,mid)),((xl+3,mid+4),(xl+37,gy-9)),((xr-4,mid+4),(xr-38,gy-9))):
        ax,ay=a; bx,by=b_
        B(Cv.mask_poly([(ax,ay),(ax+3*(1 if bx>ax else -1),ay),(bx,by),(bx-3*(1 if bx>ax else -1),by)])&wm)
    # Giebel: Balken + X
    gy0=yb-2
    B(Cv.mask_rect(cx-2,int(fw(cx)),cx+1,gy0)&wm)
    B(Cv.mask_poly([(cx-22,gy0),(cx-17,gy0),(cx+2,int(fw(cx))+12),(cx-2,int(fw(cx))+12)])&wm)
    B(Cv.mask_poly([(cx+22,gy0),(cx+17,gy0),(cx-2,int(fw(cx))+12),(cx+2,int(fw(cx))+12)])&wm)
    eave_shade(Cv,wm,fw,4)
    base(Cv,xl,xr,gy,8)
    window(Cv,xl+11,yb+12,18,18,shut=pal('#cfe8d8','#a9d3bd','#87b89f','#6b9a83'),rng=rng)
    window(Cv,xr-29,yb+12,18,18,shut=pal('#cfe8d8','#a9d3bd','#87b89f','#6b9a83'),rng=rng)
    window(Cv,xr-29,mid+16,18,18,shut=pal('#cfe8d8','#a9d3bd','#87b89f','#6b9a83'),rng=rng)
    window(Cv,cx-6,int(fw(cx))+16,12,12,box=False,arch=True,curtain=False)
    door(Cv,cx-16,gy-9,32,92,WOOD,rng,arch=True,win='heart')
    # Stufen
    for i,(dx,y0) in enumerate(((2,gy-8),(5,gy-4))):
        Cv.paint(Cv.mask_rect(cx-20-dx,y0,cx+19+dx,y0+3),lambda x,y:STONE[0] if y==y0 else STONE[2],edge=OUT)
    roof(Cv,cx,yA,xL,yE,D,4,TILE,'tile',OUT,WOOD,rng,moss=True)
    # Blechschornstein auf rechter Flaeche
    chx=cx+30; cyb=int(f(chx))-14
    cm=Cv.mask_rect(chx,cyb-26,chx+7,cyb); Cv.paint(cm,lambda x,y:MET[0] if x<chx+2 else MET[1] if x<chx+5 else MET[3],edge=OUT)
    Cv.paint(Cv.mask_rect(chx-2,cyb-30,chx+9,cyb-26),lambda x,y:MET[0] if y==cyb-30 else MET[2],edge=OUT)
    puff(Cv,chx+5,cyb-37,4); puff(Cv,chx+11,cyb-45,5); puff(Cv,chx+6,cyb-54,3.5)
    # Regenrinne + Fallrohr + Tonne
    for y in range(int(f(xr))+6,gy-14): Cv.set(xr+4,y,MET[1]); Cv.set(xr+5,y,MET[2]); Cv.set(xr+6,y,MET[3]); Cv.set(xr+3,y,OUT); Cv.set(xr+7,y,OUT)
    tm=Cv.mask_ell(xr+12,gy-11,10,12)&Cv.mask_rect(xr+2,gy-22,xr+22,gy)
    Cv.paint(tm,lambda x,y:MET[3] if (y-(gy-22))%9 in (2,3) else WOOD[1] if x<xr+9 else WOOD[2] if x<xr+16 else WOOD[3],edge=OUT)
    for x in range(xr+5,xr+20): Cv.set(x,gy-22,GLASS[2])
    tufts(Cv,(xl-6,xl+16,xr-10,xr+26),gy,rng)
    outline_all(Cv); Cv.a[sh&(Cv.a[...,3]==0)]=(90,100,80,55); return Cv
# ---------------- Gewaechshaus
def gewaechshaus():
    rng=random.Random(3); Cv=C(220,220); cx=104; xl,xr=40,168; gy=206
    yA=54; xL=30; yE=96; D=40
    f=chev(cx,yA,xL,yE); fw=lambda x:f(x)+4
    sh=ground_shadow(Cv,xl,xr,gy,int(f(xr)))
    wm=wall_mask(Cv,xl,xr,cx,fw,gy)
    # Innenleben: Pflanzen auf Tischen
    inner=C(Cv.W,Cv.H)
    inner.paint(wm,lambda x,y:H('#e4f3ea') if y<gy-60 else H('#d6eadc'))
    for ty in (gy-46,):
        inner.paint(inner.mask_rect(xl+4,ty,xr-4,ty+3),lambda x,y:WOOD[1] if y==ty else WOOD[3])
        for lx in (xl+8,xr-10):
            for y in range(ty+4,gy-16): inner.set(lx,y,WOOD[3])
        x=xl+8
        while x<xr-16:
            if abs(x+6-cx)<20: x+=14; continue
            pot=inner.mask_poly([(x,ty-8),(x+10,ty-8),(x+9,ty-1),(x+1,ty-1)])
            inner.paint(pot,lambda xx,yy:BRICK[1] if xx<x+5 else BRICK[2],edge=BRICK[3])
            pl=inner.mask_ell(x+5,ty-15,8,8)
            inner.paint(pl,lambda xx,yy:LEAF[1] if (xx-x-5)+(yy-ty+15)<-2 else LEAF[2] if (xx*3+yy)%5 else LEAF[3],edge=LEAF[4])
            k=rng.random()
            for _ in range(4):
                px_,py=x+5+rng.randint(-5,5),ty-15+rng.randint(-5,4)
                if k<0.4: inner.set(px_,py,H('#ff8f8f')); inner.set(px_+1,py,H('#e86f6f')); inner.set(px_,py-1,H('#ffd0d0'))
                elif k<0.75: fl=rng.choice(FLW); inner.set(px_,py,fl[1]); inner.set(px_+1,py,fl[0])
            x+=16
    al=inner.a[...,3]>0; Cv.a[al]=inner.a[al]
    # Glas-Toenung + Spiegelung
    ys,xs=np.nonzero(wm)
    for y,x in zip(ys,xs):
        c=Cv.a[y,x].astype(float); g=np.array(GLASS[1][:3],float)
        c3=c[:3]*0.65+g*0.35
        if (x-y)%31<2 or (x-y)%31==4: c3=c3*0.5+255*0.5
        Cv.a[y,x]=(int(c3[0]),int(c3[1]),int(c3[2]),255)
    # Rahmen
    F=lambda m: Cv.paint(m,lambda x,y:H('#fffaf2') if (x+y)%7 else H('#efe6d8'),edge=OUT)
    for x in list(range(xl,xr-1,21))+[xr-3]:
        F(Cv.mask_rect(x,int(fw(x+1)),x+3,gy-16)&wm)
    F(Cv.mask_rect(xl,int(fw(xl))-2,xr,int(fw(xl))+1)&wm); F(Cv.mask_rect(xl,gy-62,xr,gy-60)&wm)
    F(Cv.mask_rect(cx-1,int(fw(cx)),cx+1,int(fw(xl)))&wm)
    # Ziegelsockel
    bm=Cv.mask_rect(xl-2,gy-15,xr+2,gy)
    Cv.paint(bm,lambda x,y:(BRICK[3] if (y-gy)%5==0 or (x+((y-gy)//5%2)*5)%10==0 else BRICK[0] if (y-gy)%5==1 else BRICK[1]),edge=OUT)
    # Glastuer
    dx0=cx-15; dm=Cv.mask_rect(dx0,gy-15-90,dx0+30,gy-16)
    fr=dm&~Cv.mask_rect(dx0+4,gy-15-86,dx0+26,gy-20)
    Cv.paint(fr,lambda x,y:H('#fffaf2') if x<cx else H('#efe6d8'),edge=OUT)
    for x in range(dx0+4,dx0+27): Cv.set(x,gy-60,H('#fffaf2')); Cv.set(x,gy-59,OUT)
    Cv.set(dx0+23,gy-62,H('#f5d77a')); Cv.set(dx0+24,gy-62,H('#b98a3a'))
    roof(Cv,cx,yA,xL,yE,D,4,GLASS,'glass',OUT,pal('#fffaf2','#fffaf2','#fffaf2','#efe6d8','#e2d6c4'),rng)
    # Dachfenster offen (linke Flaeche)
    ox=cx-34; oy=int(f(ox))-30
    om=Cv.mask_poly([(ox,oy),(ox+18,oy-9),(ox+18,oy+5),(ox,oy+14)])
    Cv.paint(om,lambda x,y:GLASS[0] if (x+y)%9<2 else GLASS[2],edge=OUT)
    for x in range(ox,ox+19): Cv.set(x,oy+14-(x-ox)*0.5+1,(60,70,70,90))
    tufts(Cv,(xl-6,xl+20,xr-20,xr+8),gy,rng)
    # Topf vor der Tuer
    pm=Cv.mask_poly([(xr+6,gy-10),(xr+18,gy-10),(xr+16,gy),(xr+8,gy)]); Cv.paint(pm,lambda x,y:BRICK[1] if x<xr+12 else BRICK[2],edge=OUT)
    Cv.paint(Cv.mask_ell(xr+12,gy-16,8,7),lambda x,y:LEAF[1] if x+y<xr+12+gy-18 else LEAF[2],edge=OUT)
    for (a,b_) in ((-3,-18),(2,-14),(4,-19)): fl=FLW[0]; Cv.set(xr+12+a,gy+b_,fl[1]); Cv.set(xr+13+a,gy+b_,fl[0])
    outline_all(Cv); Cv.a[sh&(Cv.a[...,3]==0)]=(90,100,80,55); return Cv
# ---------------- Cottage
def cottage():
    rng=random.Random(5); Cv=C(250,260); cx=112; xl,xr=48,176; gy=246
    yA=62; xL=26; yE=128; D=44
    f=chev(cx,yA,xL,yE); fw=lambda x:f(x)+8
    sh=ground_shadow(Cv,xl,xr,gy,int(f(xr)))
    wm=wall_mask(Cv,xl,xr,cx,fw,gy)
    Cv.paint(wm,stones(STONE,13,8),edge=OUT)
    # Giebel aus Holz
    gm=wm&(np.mgrid[0:Cv.H,0:Cv.W][0]<int(fw(xl))+4)
    Cv.paint(gm,planks(WOOD,6,4),edge=OUT)
    Cv.paint(Cv.mask_rect(xl,int(fw(xl))+2,xr,int(fw(xl))+5),lambda x,y:DWOOD[1] if y<int(fw(xl))+4 else DWOOD[3],edge=OUT)
    eave_shade(Cv,wm,fw,6)
    window(Cv,cx-8,int(fw(cx))+12,16,16,box=False,arch=True,cross=True,curtain=False)
    window(Cv,xl+12,int(fw(xl))+20,18,18,rng=rng)
    window(Cv,xr-30,int(fw(xl))+20,18,18,rng=rng)
    door(Cv,cx-15,gy-2,30,90,pal('#cfe8d8','#b4dcc6','#97c6ad','#7aa991','#5e8a76'),rng,arch=True,win='round')
    roof(Cv,cx,yA,xL,yE,D,7,THAT,'thatch',OUT,THAT,rng)
    # Vordach ueber der Tuer (Mini-Giebel)
    pcx=cx; pyA=gy-112; pxL=cx-30; pyE=gy-92
    pf=chev(pcx,pyA,pxL,pyE)
    for px_ in (pxL+5,2*pcx-pxL-9):
        Cv.paint(Cv.mask_rect(px_,int(pf(px_))+2,px_+3,gy-1),lambda x,y:WOOD[1] if x<px_+2 else WOOD[3],edge=OUT)
    roof(Cv,pcx,pyA,pxL,pyE,10,3,WOOD,'tile',OUT,DWOOD,rng)
    # Schornstein + Rauch (linke Flaeche)
    chx=cx-46; cyb=int(f(chx))-10
    Cv.paint(Cv.mask_rect(chx,cyb-26,chx+13,cyb),stones(STONE,7,5),edge=OUT)
    Cv.paint(Cv.mask_rect(chx-2,cyb-30,chx+15,cyb-26),lambda x,y:STONE[0] if y<cyb-28 else STONE[2],edge=OUT)
    puff(Cv,chx+7,cyb-37,5); puff(Cv,chx+13,cyb-47,6); puff(Cv,chx+8,cyb-58,4.5)
    # Busch + Blumen
    for bx in (xl+2,xr-4):
        Cv.paint(Cv.mask_ell(bx,gy-9,11,9),lambda x,y:LEAF[1] if (x-bx)+(y-gy+9)<-3 else LEAF[2] if (x*5+y*3)%7 else LEAF[3],edge=OUT)
        for _ in range(6):
            fl=rng.choice(FLW[:2]); x=bx+rng.randint(-7,7); y=gy-9+rng.randint(-6,4); Cv.set(x,y,fl[1]); Cv.set(x+1,y,fl[0]); Cv.set(x,y+1,fl[2])
    tufts(Cv,(xl-14,cx-26,cx+26,xr+14),gy,rng)
    outline_all(Cv); Cv.a[sh&(Cv.a[...,3]==0)]=(90,100,80,55); return Cv
ALL=[('schuppen',schuppen),('fachwerkhaus',fachwerk),('gewaechshaus',gewaechshaus),('cottage',cottage)]
if __name__=='__main__':
    OUTD='/home/claude/game/figur/dinge/haeuser'; os.makedirs(OUTD,exist_ok=True)
    ims=[]
    for n,fn in ALL:
        a=fn().a; al=np.nonzero(a[...,3]); a=a[max(0,al[0].min()-2):al[0].max()+3, max(0,al[1].min()-2):al[1].max()+3]
        im=Image.fromarray(a); im.save(f'{OUTD}/{n}.png'); ims.append(im)
    lotte=Image.open('/home/claude/game/figur/lotte/idle0.png')
    ims=[lotte]+ims; sc=3; gap=8; base_=max(i.height for i in ims)
    Wd=sum(i.width+gap for i in ims)+gap
    c=Image.new('RGBA',(Wd*sc,(base_+8)*sc),(222,234,206,255)); x=gap
    for i in ims:
        c.alpha_composite(i.resize((i.width*sc,i.height*sc),Image.NEAREST),(x*sc,(base_+4)*sc-i.height*sc)); x+=i.width+gap
    c.save('/home/claude/shots/Haeuser-suess.png'); print(c.size)
