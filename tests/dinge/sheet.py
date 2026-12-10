import sys, os
from PIL import Image, ImageDraw
import importlib, objs
importlib.reload(objs)
OUT='/home/claude/game/figur/dinge'; os.makedirs(OUT,exist_ok=True)
items=[(n,f()) for n,f in objs.ALL]
fig=Image.open('/home/claude/game/figur/lotte/idle0.png')
sc=int(sys.argv[1]) if len(sys.argv)>1 else 4
ims=[('Lotte',fig)]+[(n,Image.fromarray(p.a)) for n,p in items]
for n,p in items: Image.fromarray(p.a).save(f"{OUT}/{n.lower().replace(' ','_')}.png")
gap=10
W=sum(i.width*sc+gap*sc for _,i in ims)+gap*sc; base=max(i.height for _,i in ims)
H=(base+14)*sc
c=Image.new('RGBA',(W,H),(214,226,190,255)); d=ImageDraw.Draw(c); x=gap*sc
for n,i in ims:
    b=i.resize((i.width*sc,i.height*sc),Image.NEAREST); c.alpha_composite(b,(x,(base+4)*sc-b.height))
    d.text((x,(base+6)*sc),n,fill=(60,50,50)); x+=b.width+gap*sc
c.save('/home/claude/shots/Garten-Teil1.png'); print(c.size)
