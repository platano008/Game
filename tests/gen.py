import pickle, numpy as np, json
d=pickle.load(open('sprites.pkl','rb')); pal=d['pal'].astype(int); S=d['spr']
BG=np.array([247,242,238])
CH='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
USE=['idle0','idle1','idle2','idle3','idle4','idle5','walk0','walk1','walk2','walk3','walk4','walk5','walk6',
 'jump0','jump1','jump2','jump3','jump4','jump5','sleep0','sleep1',
 'front','front34','back','back2','sideR','happy','love','wave','shy','sit1','walkF1','walkF2','cheer','hold','cry','lovebub']
ground_jump=max(S[f'jump{i}']['ybot'] for i in range(6))
fr={}
for nm in USE:
    idx=S[nm]['idx'].copy(); h,w=idx.shape
    for _ in range(2):
        tr=np.pad(idx<0,1,constant_values=True)
        for r in range(h):
            for c in range(w):
                if idx[r,c]<0: continue
                col=pal[idx[r,c]]
                ntr=tr[r,c+1]+tr[r+2,c+1]+tr[r+1,c]+tr[r+1,c+2]
                if ntr>=1 and np.abs(col-BG).sum()<45: idx[r,c]=-1
    # drop isolated single pixels
    tr=np.pad(idx<0,1,constant_values=True)
    for r in range(h):
        for c in range(w):
            if idx[r,c]>=0 and tr[r,c+1]+tr[r+2,c+1]+tr[r+1,c]+tr[r+1,c+2]>=4: idx[r,c]=-1
    ys,xs=np.where(idx>=0); idx=idx[ys.min():ys.max()+1, xs.min():xs.max()+1]; h,w=idx.shape
    lo,hi=int(h*0.35),int(h*0.65); _,xx=np.where(idx[lo:hi]>=0); ax=int(round(xx.mean()))
    dy=0
    if nm.startswith('jump'): dy=-int(round((ground_jump-S[nm]['ybot'])/4.0))
    fr[nm]=dict(w=int(w),h=int(h),ax=ax,dy=dy,d=''.join('.' if v<0 else CH[v] for v in idx.flatten()))
js="// Lotte als Pixel-Sprites, aus Pauls Sprite-Sheets ausgeschnitten (gen.py). Füße = unterste Zeile, ax = Körpermitte.\nwindow.LOTTE_SPR = "+json.dumps(dict(pal=['#%02x%02x%02x'%tuple(c) for c in pal],f=fr),separators=(',',':'))+";\n"
open('/home/claude/game/lotte-sprites.js','w').write(js); print(len(js)); print({k:(v['w'],v['h'],v['dy']) for k,v in fr.items()})
