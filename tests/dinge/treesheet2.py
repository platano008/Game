import os, trees2 as trees
from PIL import Image, ImageDraw
OUT='/home/claude/game/figur/dinge/baeume'; os.makedirs(OUT,exist_ok=True)
items=[(n,Image.fromarray(f().a)) for n,f in trees.ALL]
for n,i in items: i.save(f"{OUT}/{n.lower().replace(' ','_')}.png")
fig=Image.open('/home/claude/game/figur/lotte/idle0.png'); mira=Image.open('/home/claude/game/figur/mira/idle0.png')
ims=[('Lotte',fig)]+items+[('Mira',mira)]
sc=2; gap=8
W=sum(i.width*sc+gap*sc for _,i in ims)+gap*sc; base=max(i.height for _,i in ims)
c=Image.new('RGBA',(W,(base+16)*sc),(214,226,190,255)); d=ImageDraw.Draw(c); x=gap*sc
for n,i in ims:
    b=i.resize((i.width*sc,i.height*sc),Image.NEAREST); c.alpha_composite(b,(x,(base+4)*sc-b.height))
    d.text((x,(base+7)*sc),n,fill=(60,50,50)); x+=b.width+gap*sc
c.save('/home/claude/shots/Baeume-von-oben.png'); print(c.size)
