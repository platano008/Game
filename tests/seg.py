import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
out={}
for n in ['s1','s2']:
    im=Image.open(n+'.png').convert('RGB'); a=np.asarray(im).astype(int)
    h,w,_=a.shape
    bg=np.array([246,241,236]) if n=='s2' else np.array([248,243,240])
    # sample corners-ish interior
    d=np.abs(a-bg).sum(2)
    m=d>40
    # remove frame border for s1
    m[:12,:]=0; m[-12:,:]=0; m[:,:12]=0; m[:,-12:]=0
    md=nd.binary_dilation(m,iterations=1)
    lab,k=nd.label(md)
    boxes=[]
    for i,sl in enumerate(nd.find_objects(lab)):
        ys,xs=sl; hh=ys.stop-ys.start; ww=xs.stop-xs.start
        if (hh>70 and ww>50) or (ww>120 and hh>40): boxes.append([xs.start,ys.start,xs.stop,ys.stop,int((m[sl]&(lab[sl]==i+1)).sum())])
    boxes.sort(key=lambda b:(round(b[1]/150),b[0]))
    out[n]=boxes
    vis=im.copy(); dr=ImageDraw.Draw(vis)
    for j,b in enumerate(boxes):
        dr.rectangle(b[:4],outline=(255,0,0),width=2); dr.text((b[0]+3,b[1]+3),str(j),fill=(255,0,0))
    vis.save(n+'_boxes.png'); print(n,len(boxes)); print(bg)
json.dump(out,open('boxes.json','w'))
