import numpy as np, json, sys
from PIL import Image
from scipy import ndimage as nd
D='/home/claude/game/figur/lotte'
F=json.load(open(D+'/frames.json'))
# Materialklassen
T,OUT,WHITE,DENIM,NAVY,SKIN,RED,HAIR=0,1,2,3,4,5,6,7
def cls(p):
    if p[3]==0: return T
    r,g,b=[int(v) for v in p[:3]]; L=0.3*r+0.59*g+0.11*b
    if L<52: return OUT
    if r-g>45 and r>110 and b<=g+25 and L<140: return RED
    if b>=r-4 and L<150: return DENIM if (b-r>=8 and L>=84) else NAVY
    if L>=205 and r-b<45: return SKIN if (r-b>=14 and g-b>=8) else WHITE
    if L>=150 and abs(r-b)<35: return WHITE
    if r-b>=30: return HAIR if L<205 else SKIN
    if L<110: return NAVY
    return WHITE
def classmap(a):
    h,w,_=a.shape; C=np.zeros((h,w),int)
    for y in range(h):
        for x in range(w): C[y,x]=cls(a[y,x])
    return C
def smooth(C, keep):
    # Mehrheitsfilter 3x3 fuer Materialklassen, Umriss/transparent bleibt
    h,w=C.shape; S=C.copy()
    for y in range(h):
        for x in range(w):
            if not keep[y,x] or C[y,x] in (T,OUT): continue
            win=C[max(0,y-1):y+2,max(0,x-1):x+2].ravel()
            win=win[(win!=T)&(win!=OUT)]
            vals,cnt=np.unique(win,return_counts=True)
            k=vals[cnt.argmax()]
            if cnt.max()>=5 and k!=C[y,x]: S[y,x]=k
    return S
LINE={WHITE:(124,107,104),DENIM:(64,57,67),NAVY:(42,34,37),SKIN:(196,138,122),RED:(100,40,44),HAIR:(138,76,63)}
PRI={WHITE:6,SKIN:5,DENIM:4,RED:3,NAVY:2,HAIR:1}
TONES={WHITE:[(251,250,248),(225,213,208),(182,167,162)],
       DENIM:[(118,130,156),(97,107,133),(80,84,106)],
       NAVY:[(84,79,95),(66,59,70),(52,45,52)],
       SKIN:[(250,232,217),(246,214,196),(226,190,174)],
       RED:[(178,78,80),(155,62,66),(128,46,52)]}
OUTC=(42,34,37)
def L_(c): return 0.3*c[0]+0.59*c[1]+0.11*c[2]
def process(a, neck):
    h,w,_=a.shape; C=classmap(a); body=np.zeros((h,w),bool); body[neck:]=True
    C[neck+4:][C[neck+4:]==HAIR]=SKIN
    C=smooth(smooth(C,body),body)
    if h>=50:
        leg=C[h-19:]; m=(leg==WHITE); leg[m]=T; a=a.copy(); a[h-19:][m]=0
    out=a.copy()
    out[C==T]=0
    # 1) Flaechen sauber: jede Materialflaeche bekommt 3 feste Toene (hell/mittel/Schatten)
    for y in range(neck,h):
        for x in range(w):
            c=C[y,x]
            if c in TONES:
                lv=L_(a[y,x]); t=TONES[c]
                k=int(np.argmin([abs(lv-L_(q)) for q in t]))
                out[y,x,:3]=t[k]; out[y,x,3]=255
    # 2) Linien zwischen verschiedenen Teilen, auf der helleren Seite
    o2=out.copy()
    for y in range(neck,h):
        for x in range(w):
            c=C[y,x]
            if c in (T,OUT,HAIR): continue
            for dy,dx in ((1,0),(0,1),(-1,0),(0,-1)):
                yy,xx=y+dy,x+dx
                if not(0<=yy<h and 0<=xx<w) or yy<neck: continue
                d=C[yy,xx]
                if d in (T,OUT,HAIR) or d==c: continue
                if PRI[c]>PRI[d]:
                    o2[y,x,:3]=LINE[c]; o2[y,x,3]=255; break
    # 3) Aussen-Umriss: durchsichtige Pixel direkt neben dem Koerper werden dunkel
    o3=o2.copy()
    for y in range(neck,h):
        for x in range(w):
            if a[y,x,3]>0: continue
            for dy,dx in ((1,0),(0,1),(-1,0),(0,-1)):
                yy,xx=y+dy,x+dx
                if 0<=yy<h and 0<=xx<w and yy>=neck and C[yy,xx] in TONES:
                    o3[y,x,:3]=OUTC; o3[y,x,3]=255; break
    return o2, C
if __name__=='__main__':
    for nm,fr in F.items():
        for i,f in enumerate(fr):
            if f.get('neck') is None: continue
            p=f'{D}/{nm}{i}.png'; a=np.array(Image.open(p).convert('RGBA'))
            o,_=process(a,f['neck']); Image.fromarray(o).save(p)
