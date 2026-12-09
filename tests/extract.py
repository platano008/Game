import numpy as np, json
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
B=json.load(open('boxes.json'))
BG={'s1':np.array([248,243,240]),'s2':np.array([246,241,236])}
CELL={'s1':5.0,'s2':4.0}
def split(n,a,box,k):
    x0,y0,x1,y1,_=box
    m=(np.abs(a[y0:y1,x0:x1].astype(int)-BG[n]).sum(2)>40).sum(0).astype(float)
    m=nd.uniform_filter1d(m,5)
    w=x1-x0; cuts=[]
    for i in range(1,k):
        c=int(w*i/k); lo=max(0,c-w//(3*k)); hi=min(w,c+w//(3*k))
        cuts.append(lo+int(np.argmin(m[lo:hi])))
    xs=[0]+cuts+[w]
    return [[x0+xs[i],y0,x0+xs[i+1],y1] for i in range(k)]
spr={}
names={'s2':[('idle',4),('idle',1),('idle',1),('idle',1),('idle',2)]}
s2map=[('idle',1)]*4+[('idle',2)]+[('walk',1)]*7+[('run',1),('run',2),('run',4)]+[('jump',1)]*6+[('hurt',1)]*6+[('sleep',1),('sleep',2),('sleep',1)]
S1N=['front','front34','sideL','back','back2','r34','sideR','happy','love','wave','shy','sit1','sit2','lieback','walkF1','walkF2','walk34','walkside','cheer','lovebub','hold','sitbook','sitknees','sitback','cry','liesad']
crops=[]
for n in ('s1','s2'):
    a=np.asarray(Image.open(n+'.png').convert('RGB'))
    if n=='s1':
        for j,b in enumerate(B[n]): crops.append((n,S1N[j],b[:4],0))
    else:
        cnt={}
        for b,(nm,k) in zip(B[n],s2map):
            for bb in split(n,a,b,k):
                i=cnt.get(nm,0); cnt[nm]=i+1; crops.append((n,f'{nm}{i}',bb,0))
# ground lines for s2 by row label
def cut(n,a,box):
    x0,y0,x1,y1=box; c=a[y0-4:y1+4,x0-4:x1+4].astype(int)
    fg=np.abs(c-BG[n]).sum(2)>40
    lab,k=nd.label(nd.binary_dilation(fg,iterations=1))
    sizes=nd.sum(fg,lab,range(1,k+1)); keep=1+int(np.argmax(sizes))
    fg&=lab==keep
    fg=nd.binary_fill_holes(fg)
    return c,fg,y1+4
out={}; allc=[]
for n,nm,box,_ in crops:
    a=np.asarray(Image.open(n+'.png').convert('RGB'))
    c,fg,bot=cut(n,a,box)
    ys,xs=np.where(fg); ybot=box[1]-4+ys.max(); c=c[ys.min():ys.max()+1, xs.min():xs.max()+1]; fg=fg[ys.min():ys.max()+1, xs.min():xs.max()+1]
    s=CELL[n]; H=int(round(c.shape[0]/s)); W=int(round(c.shape[1]/s))
    sy=c.shape[0]/H; sx=c.shape[1]/W
    rgb=np.zeros((H,W,3)); al=np.zeros((H,W),bool)
    for r in range(H):
        for q in range(W):
            ya,yb=int(r*sy),max(int(r*sy)+1,int((r+1)*sy)); xa,xb=int(q*sx),max(int(q*sx)+1,int((q+1)*sx))
            f=fg[ya:yb,xa:xb]; 
            if f.mean()<0.5: continue
            # central sample
            yc=slice(int(ya+(yb-ya)*0.25),int(ya+(yb-ya)*0.75)+1); xc=slice(int(xa+(xb-xa)*0.25),int(xa+(xb-xa)*0.75)+1)
            pix=c[yc,xc].reshape(-1,3); ff=fg[yc,xc].reshape(-1)
            pix=pix[ff] if ff.any() else pix
            rgb[r,q]=np.median(pix,0); al[r,q]=True
    out[nm]=dict(rgb=rgb,al=al,ybot=int(ybot),bottom=int(box[3]),top=int(box[1]),sheet=n,box=box)
    allc.append(rgb[al])
X=np.vstack(allc).astype(float)
np.random.seed(1)
cent,_=kmeans2(X,40,minit='++',seed=1,iter=30)
cent=np.clip(cent,0,255)
import pickle
for nm,o in out.items():
    r=o['rgb']; al=o['al']; idx=np.full(al.shape,-1)
    px=r[al]; d=((px[:,None,:]-cent[None])**2).sum(2); idx[al]=d.argmin(1)
    o['idx']=idx
pickle.dump(dict(spr=out,pal=cent.astype(np.uint8)),open('sprites.pkl','wb'))
# preview
names=list(out); sc=4
Wt=sum(out[n]['idx'].shape[1]+3 for n in names); 
rows=[names[i:i+16] for i in range(0,len(names),16)]
img=Image.new('RGB',(16*60*sc, len(rows)*72*sc),(200,220,190))
for ri,row in enumerate(rows):
    x=4
    for nm in row:
        o=out[nm]; idx=o['idx']; h,w=idx.shape
        im=np.zeros((h,w,4),np.uint8); im[idx>=0,:3]=cent[idx[idx>=0]].astype(np.uint8); im[idx>=0,3]=255
        p=Image.fromarray(im).resize((w*sc,h*sc),Image.NEAREST)
        img.paste(p,(x*sc, (ri*72+70-h)*sc),p); x+=w+3
img.save('preview.png'); print(len(out), [ (n,out[n]['idx'].shape) for n in names])
