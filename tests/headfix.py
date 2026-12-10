import numpy as np, json
from PIL import Image
from scipy import ndimage as nd
SRC='/home/claude/game/figur/lotte-raster'; DST='/home/claude/game/figur/lotte'
F=json.load(open(SRC+'/frames.json'))
def load(n): return np.array(Image.open(f'{SRC}/{n}.png').convert('RGBA'))
def hairish(p):
    r,g,b=int(p[0]),int(p[1]),int(p[2])
    return p[3]>0 and r-b>=30 and g>b+3 and r>110
def lum(p): return 0.3*p[0]+0.59*p[1]+0.11*p[2]
def eye_anchor(a, side=False):
    h,w,_=a.shape; al=a[...,3]>0
    L=0.3*a[...,0]+0.59*a[...,1]+0.11*a[...,2]
    dark=al&(L<115)
    dark[:8]=0; dark[int(h*0.5):]=0
    lab,n=nd.label(dark)
    cl=[]
    for i in range(1,n+1):
        ys,xs=np.where(lab==i)
        if len(ys)<3: continue
        # must be surrounded by face/hair (not at sprite edge)
        cl.append((len(ys),ys.min(),xs.mean(),ys,xs))
    if not cl: return None
    cl.sort(key=lambda c:-c[0])
    top=cl[:1] if side else cl[:2]
    ey=min(c[1] for c in top); ex=np.mean([c[2] for c in top])
    return int(ey), float(ex)
CAN={}
def make_canon(name, view):
    a=load(name); h,w,_=a.shape
    if view=='B':
        ey,ex=nape(a); chin=ey
    else:
        ey,ex=eye_anchor(a, side=(view=='S')); chin=ey+6
    H=np.zeros_like(a)
    for y in range(h):
        for x in range(w):
            p=a[y,x]
            if p[3]==0: continue
            if y<=chin: H[y,x]=p
            elif y<=chin+4 and hairish(p):
                if (view=='F' and abs(x-ex)>7) or (view=='S' and x<ex-6) or (view=='B' and abs(x-ex)>7): H[y,x]=p
    CAN[view]=dict(H=H,ey=ey,ex=ex)
def nape(a):
    h,w,_=a.shape; ys,xs=np.where(a[int(h*.5):int(h*.75),:,3]>0); cx=int(round(xs.mean()))
    for y in range(8,h):
        if a[y,cx,3]>0 and not hairish(a[y,cx]): return y-1, cx
def closed(view, eyes, fillbox):
    c=CAN[view]; H=c['H'].copy()
    y0,y1,x0,x1=fillbox
    face=H[y0:y1+1,x0:x1+1].reshape(-1,4)
    L=0.3*face[:,0]+0.59*face[:,1]+0.11*face[:,2]
    cand=face[(L>215)&(face[:,3]>0)]
    from collections import Counter
    skin=np.array(Counter(map(tuple,cand)).most_common(1)[0][0],np.uint8)
    line=np.array([64,57,67,255],np.uint8)
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if H[y,x,3]>0 and not hairish(H[y,x]): H[y,x]=skin
    for (yy,xa,xb) in eyes:
        H[yy,xa+1:xb]=line; H[yy+1,xa]=line; H[yy+1,xb]=line
    CAN[view+'c']=dict(H=H,ey=c['ey'],ex=c['ex'])
make_canon('idle0','F'); make_canon('walk3','S'); make_canon('pose_a3','B')

def hx(c): return np.array([int(c[i:i+2],16) for i in (0,2,4)]+[255],np.uint8)
def put(view, pts):
    H=CAN[view]['H']
    for (y,x,c) in pts: H[y,x]=hx(c)
SK,SH,OL='fae8d9','f8dcca','b86255'; D='8a4c3f'
# Kinn vorne (Koordinaten wie idle0): runde Wange, kleiner Mund, klare Linie unter dem Kinn
D='8a4c3f'
put('F', [(20,13,'e4c3b4'),(20,21,'e4c3b4')]
        +[(21,13,D)]+[(21,x,SK) for x in range(14,21)]+[(21,21,D),(21,14,SH),(21,20,SH),(21,17,'e3957b')]
        +[(22,14,D)]+[(22,x,SK) for x in range(15,20)]+[(22,15,SH),(22,19,SH),(22,20,D)]
        +[(23,15,D),(23,19,D)]+[(23,x,SK) for x in range(16,19)]
        +[(24,x,D) for x in range(16,19)]+[(25,x,'e4c3b4') for x in range(16,19)])
# Kinn seitlich (Koordinaten wie walk3)
put('S', [(21,19,SK),(21,20,D)]+[(22,x,SK) for x in range(16,20)]+[(22,20,D)]
        +[(23,x,D) for x in range(16,20)]+[(23,15,'e4c3b4'),(24,15,'e4c3b4'),(24,16,'e4c3b4')])
closed('F',[(18,12,16),(18,19,23)],(15,20,11,24)); closed('S',[(17,14,18)],(15,19,14,19))
CAN['SL']=dict(H=CAN['S']['H'][:,::-1].copy(),ey=CAN['S']['ey'],ex=CAN['S']['H'].shape[1]-1-CAN['S']['ex'])
V={}
for n in ['idle0','idle1','idle2','idle3','idle4','idle5','hurt0','hurt4','hurt5','sleep0','pose_a0','pose_a1','pose_b1','pose_b2','pose_b3','pose_c0','pose_c1','pose_c5','pose_d0','pose_d1']: V[n]='F'
for n in ['hurt1','hurt2','hurt3','pose_b0','pose_c2','pose_c4','pose_d2','pose_d4']: V[n]='Fc'
for n in [f'walk{i}' for i in range(7)]+[f'run{i}' for i in range(7)]+['jump0','jump1','jump2','jump4','jump5','pose_a5','pose_a6','pose_b4','pose_c3']: V[n]='S'
for n in ['jump3','pose_b5']: V[n]='Sc'
V['pose_a2']='SL'
for n in ['pose_a3','pose_a4','pose_d3']: V[n]='B'
PROTECT={'pose_b2':[(11,17,31,40),(14,24,27,33)],'pose_c4':[(10,22,0,4),(14,22,30,40)]}
log={}
def hairmask(A):
    r=A[...,0].astype(int); g=A[...,1].astype(int); b=A[...,2].astype(int)
    return (A[...,3]>0)&(r-b>=30)&(g>b+3)&(r>110)
def match(a, C):
    H=C['H']; MM=hairmask(H); ys,xs=np.where(MM)
    h,w,_=a.shape; best=(1e9,0,0)
    ta=a.astype(int)
    for oy in range(-12,14):
        for ox in range(-20,w-H.shape[1]+20):
            ty=ys+oy; tx=xs+ox
            ok=(ty>=0)&(ty<h)&(tx>=0)&(tx<w)
            d=np.full(len(ys),220.0)
            tyo,txo=ty[ok],tx[ok]
            op=ta[tyo,txo,3]>0
            dd=np.abs(ta[tyo,txo,:3]-H[ys[ok],xs[ok],:3].astype(int)).sum(1)
            d[np.where(ok)[0][op]]=np.minimum(dd[op],220)
            sc=d.mean()
            if sc<best[0]: best=(sc,oy,ox)
    return best
def fix(n, v):
    a=load(n); h,w,_=a.shape
    C=CAN[v]; H=C['H']
    sc,oy,ox=match(a, CAN[v.rstrip('c')] if v!='SL' else C)
    log[n]=(round(sc,1),oy,ox)
    ex=ox+C['ex']; chin=oy+(C['ey'] if v[0]=='B' else C['ey']+6)
    prot=[(y,x,a[y,x].copy()) for (y0,y1,x0,x1) in PROTECT.get(n,[]) for y in range(y0,min(h,y1)) for x in range(x0,min(w,x1)) if a[y,x,3]>0]
    hm=hairmask(a)
    hy,hx=np.where(hm[:max(0,chin+1)])
    x0,x1=(hx.min(),hx.max()) if len(hx) else (0,-1)
    if v[0]=='S': x1=max(x1,int(ex)+12)
    if v=='SL': x0=min(x0,int(ex)-12)
    for y in range(0,min(h,chin+9)):
        for x in range(w):
            if a[y,x,3]==0: continue
            if y<=chin and x0<=x<=x1: a[y,x]=0
            elif hm[y,x] and (y<=chin+2 or abs(x-ex)>6): a[y,x]=0
    t=max(0,-oy); l=max(0,-ox); r_=max(0,ox+H.shape[1]-w)
    A=np.zeros((h+t,w+l+r_,4),np.uint8); A[t:t+h,l:l+w]=a
    m=H[...,3]>0; ys,xs=np.where(m); A[ys+oy+t,xs+ox+l]=H[ys,xs]
    for (y,x,p) in prot: A[y+t,x+l]=p
    al=A[...,3]>0; lab,k=nd.label(al,structure=np.ones((3,3))); sz=nd.sum(al,lab,range(1,k+1))
    for i,s_ in enumerate(sz):
        if s_<6: A[lab==i+1]=0
    return A,(t,l)
out=json.load(open(SRC+'/frames.json'))
for nm,fr in F.items():
    for i,f in enumerate(fr):
        n=f'{nm}{i}'
        if n in V:
            A,sh=fix(n,V[n])
            if sh:
                out[nm][i]['h']=A.shape[0]; out[nm][i]['w']=A.shape[1]; out[nm][i]['ax']=f['ax']+sh[1]
            else: print('no eyes',n); A=load(n)
        else: A=load(n)
        Image.fromarray(A).save(f'{DST}/{n}.png')
json.dump(out,open(DST+'/frames.json','w'))
print(log)
