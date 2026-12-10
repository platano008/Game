import numpy as np, json, os
from PIL import Image
from scipy import ndimage as nd
OUT='/home/claude/game/figur/lotte'; os.makedirs(OUT,exist_ok=True)
def run(sheet,bg,SEC,thr=45):
    img=Image.open(sheet).convert('RGB'); a=np.asarray(img).astype(int)
    d=np.abs(a-bg).sum(2)
    near=d<=16
    lab0,_=nd.label(near)
    border=set(np.unique(np.r_[lab0[0],lab0[-1],lab0[:,0],lab0[:,-1]]))-{0}
    # also big near-bg regions count as background (areas between sprites)
    sizes=nd.sum(near,lab0,range(1,lab0.max()+1))
    bgl=np.zeros(lab0.max()+1,bool)
    for b in border: bgl[b]=True
    bgl[1:]|=sizes>4000
    bgm=bgl[lab0]
    m=~bgm
    m=nd.binary_opening(m,iterations=1)|(m&(d>thr))
    soft=m
    info={}
    for nm,y0,y1,x0,x1,n in SEC:
        sub=m[y0:y1,x0:x1]; lab,k=nd.label(sub,structure=np.ones((3,3)))
        sz=nd.sum(sub,lab,range(1,k+1)); comps=[i+1 for i,s in enumerate(sz) if s>4000]
        objs=nd.find_objects(lab)
        comps.sort(key=lambda i:objs[i-1][1].start)
        base=min(sz[i-1] for i in comps) if len(comps)>1 else sz[comps[0]-1]
        single=np.median([sz[i-1] for i in comps])
        cnt={i:max(1,int(round(sz[i-1]/min(single, 1e9)))) for i in comps}
        # adjust to total n
        while sum(cnt.values())>n: j=max(cnt,key=lambda i:cnt[i]); cnt[j]-=1
        while sum(cnt.values())<n: j=max(comps,key=lambda i:sz[i-1]/cnt[i]); cnt[j]+=1
        frames=[]
        for i in comps:
            cm=lab==i; cols=cm.sum(0); xs=np.where(cols>0)[0]; L,R=xs.min(),xs.max()+1
            c=cnt[i]; cuts=[L]
            for j in range(1,c):
                e=L+(R-L)*j//c; w=(R-L)//(3*c); lo,hi=e-w,e+w
                cuts.append(lo+int(np.argmin(np.convolve(cols[lo:hi],np.ones(3),'same'))))
            cuts.append(R)
            seams=[]
            for j in range(1,c):
                lo=max(L,cuts[j]-25); hi=min(R,cuts[j]+25)
                cost=cm[:,lo:hi].astype(float)*10+1e-3*np.abs(np.arange(lo,hi)-cuts[j])[None,:]
                H=cost.shape[0]; acc=cost.copy(); bk=np.zeros(cost.shape,int)
                for y in range(1,H):
                    prev=np.stack([np.r_[np.inf,acc[y-1,:-1]],acc[y-1],np.r_[acc[y-1,1:],np.inf]])
                    k=prev.argmin(0); bk[y]=k-1; acc[y]+=prev.min(0)
                x=int(acc[-1].argmin()); path=[0]*H
                for y in range(H-1,-1,-1):
                    path[y]=x+lo
                    if y>0: x=min(max(x+bk[y,x],0),hi-lo-1)
                seams.append(path)
            XX=np.arange(cm.shape[1])[None,:]
            for j in range(c):
                fm=cm.copy()
                if j>0: fm&=XX>=np.array(seams[j-1])[:,None]
                if j<c-1: fm&=XX<np.array(seams[j])[:,None]
                frames.append(fm)
        # ground of section
        bots=[np.where(f.any(1))[0].max() for f in frames]; ground=max(bots)
        info[nm]=[]
        for fi,fm in enumerate(frames):
            # include soft edge pixels next to the frame (2px) that belong to no other frame
            others=np.zeros_like(fm)
            for g,o in enumerate(frames):
                if g!=fi: others|=o
            grow=nd.binary_dilation(fm,iterations=2)&soft[y0:y1,x0:x1]&~others
            fm=fm|grow
            ys,xs=np.where(fm); t,b,l,r=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            crop=np.asarray(img)[y0+t:y0+b,x0+l:x0+r]; al=(fm[t:b,l:r]*255).astype(np.uint8)
            Image.fromarray(np.dstack([crop,al])).save(f'{OUT}/{nm}{fi}.png')
            h=b-t; mid=fm[t+int(h*.35):t+int(h*.65),l:r]; _,mx=np.where(mid)
            info[nm].append(dict(w=int(r-l),h=int(h),ax=int(round(mx.mean())),dy=int(b-1-ground)))
        print(nm,len(frames),[ (f['w'],f['h'],f['dy']) for f in info[nm]])
    return info
I=run('s2.png',np.array([246,241,236]),[('idle',72,300,0,775,6),('walk',72,300,775,1536,7),('run',386,600,0,820,7),('jump',386,600,820,1536,6),('hurt',658,890,0,820,6),('sleep',658,890,820,1536,4)])
# sheet 1 poses, one section per row
P=run('s1.png',np.array([248,243,240]),[('pose_a',20,330,10,1300,7),('pose_b',335,610,10,1300,7),('pose_c',612,895,10,1300,6),('pose_d',895,1190,10,1300,6)])
I.update(P)
json.dump(I,open('/home/claude/game/figur/lotte/frames.json','w'))
