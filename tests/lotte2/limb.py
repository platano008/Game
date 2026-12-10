# Gliedmassen aus einem Stueck: alle Segmente bilden eine gemeinsame Form mit einem Umriss.
# Keine Naehte an Ellenbogen/Knie, an der Schulter (attach) kein Umriss -> waechst in den Koerper.
import numpy as np, math
from PIL import Image
def H(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)]+[255],np.uint8)
MAT={
 'sleeve':dict(cols=[H('#fef8f1'),H('#f3ede6'),H('#dcd6d1'),H('#c2b6b7')],line=H('#9f8b8e'),fold=H('#dcd6d1')),
 'skin':  dict(cols=[H('#fdddc7'),H('#fdddc7'),H('#faad92'),H('#f7a57a')],line=H('#ca6a39'),fold=None),
 'sock':  dict(cols=[H('#555063'),H('#484454'),H('#3f3b4a'),H('#383341')],line=H('#261e2a'),fold=None),
}
def limb(C, segs, attach=None, dark=0, crease=None):
    """segs: [(p0,p1,w0,w1,mat)], Breiten in Pixeln. attach: bool-Maske (Koerper), dort kein Umriss."""
    h,w,_=C.shape
    xs=[s[0][0] for s in segs]+[s[1][0] for s in segs]; ys=[s[0][1] for s in segs]+[s[1][1] for s in segs]
    pad=max(max(s[2],s[3]) for s in segs)+2
    X0,X1=int(min(xs)-pad),int(max(xs)+pad); Y0,Y1=int(min(ys)-pad),int(max(ys)+pad)
    inside={}; 
    for y in range(Y0,Y1+1):
        for x in range(X0,X1+1):
            best=None
            for si,(p0,p1,w0,w1,mat) in enumerate(segs):
                vx,vy=p1[0]-p0[0],p1[1]-p0[1]; L2=vx*vx+vy*vy or 1
                t=max(0,min(1,((x-p0[0])*vx+(y-p0[1])*vy)/L2))
                px,py=p0[0]+vx*t,p0[1]+vy*t; ww=(w0+(w1-w0)*t)/2
                d=math.hypot(x-px,y-py)/ww
                if best is None or d<best[0]:
                    L=math.sqrt(L2); nx,ny=-vy/L,vx/L
                    side=((x-px)*nx+(y-py)*ny)/ww
                    # Seite so drehen, dass "rechts unten" dunkel ist (Licht oben links)
                    if nx*0.6+ny*0.8<0: side=-side
                    best=(d,mat,side,si,t)
            if best[0]<=1.0: inside[(x,y)]=best
    for (x,y),(d,mat,side,si,t) in inside.items():
        M=MAT[mat]; k=0 if side<-0.35 else 1 if side<0.3 else 2 if side<0.7 else 3
        k=min(3,k+dark)
        c=M['cols'][k]
        if M['fold'] is not None and 0.25<side<0.45: c=M['fold']      # durchgehende Ärmelfalte
        if 0<=x<w and 0<=y<h: C[y,x]=c
    if crease:
        cx,cy,r=crease
        for (x,y),(d,mat,side,si,t) in inside.items():
            if math.hypot(x-cx,y-cy)<r and side>0.1 and 0<=x<w and 0<=y<h: C[y,x]=MAT[mat]['cols'][3]
    # Umriss der ganzen Form
    keys=set(inside)
    for (x,y),(d,mat,side,si,t) in inside.items():
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+dx,y+dy)
            if q in keys: continue
            qx,qy=q
            if not(0<=qx<w and 0<=qy<h): continue
            if attach is not None and attach[qy,qx]: continue
            C[qy,qx]=MAT[mat]['line']
    return inside
def paste_rot(C, tpl, piv, at, ang):
    """Vorlage um piv drehen (naechster Nachbar) und mit piv auf 'at' setzen."""
    a=math.radians(ang); ca,sa=math.cos(a),math.sin(a); th,tw,_=tpl.shape; R=int(math.hypot(th,tw))+2
    for y in range(-R,R+1):
        for x in range(-R,R+1):
            sx=round(piv[0]+x*ca+y*sa); sy=round(piv[1]-x*sa+y*ca)
            if 0<=sx<tw and 0<=sy<th and tpl[sy,sx,3]:
                X,Y=round(at[0]+x),round(at[1]+y)
                if 0<=X<C.shape[1] and 0<=Y<C.shape[0]: C[Y,X]=tpl[sy,sx]
