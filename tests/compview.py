import json,sys
from PIL import Image, ImageDraw
from comp_common import PAL,CH
d=json.load(open('comp.json')); names=list(d)
sc=5; cols=9; cw=46*sc; chh=60*sc; rows=(len(names)+cols-1)//cols
img=Image.new('RGB',(cols*cw,rows*chh),(140,190,120)); dr=ImageDraw.Draw(img)
for i,n in enumerate(names):
    g=d[n]; ox=(i%cols)*cw+6; base=(i//cols)*chh+chh-8
    oy=base-len(g)*sc
    for y,r in enumerate(g):
        for x,c in enumerate(r):
            if c!='.': dr.rectangle([ox+x*sc,oy+y*sc,ox+x*sc+sc-1,oy+y*sc+sc-1],fill=PAL[CH.index(c)])
    dr.text((ox,(i//cols)*chh+2),n,fill=(0,0,0))
img.save(sys.argv[1] if len(sys.argv)>1 else 'comp.png')
