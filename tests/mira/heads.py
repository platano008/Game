import numpy as np
from PIL import Image
P={'o':'#44191e','h':'#b83030','H':'#e15757','s':'#901c1b','S':'#551211','k':'#fad0bd','K':'#f2b9a4','b':'#ff95b2',
   'e':'#240c14','l':'#ba631d','m':'#77353d','p':'#a86862','c':'#b1c5c6','n':'#e9b49a','d':'#1c0d00','w':'#fcfefa'}
SIDE='''
........oooooooo........
.....ooohHHhhhhhoo......
....ohhhhhhHHhhhhhho....
...ohhhhhhhhhhhhhhhhho..
..oshhhhhhhhhhhhhhhhhho.
..oshhhhhhhhhhhhhhhhhho.
.osshhHHHHHHHHHhhhhhhho.
.osshhhHHHHHHHHHhhhhhho.
.ossshhhhhhhhhhhhhhhhho.
.osshshhhhshhhhhhhhhhho.
.ossshhhhshhhhshhhhhhho.
.osshshhshhhhhshhhhhhho.
.ossshhhshhhhshhhhshhhho
.osshshhshhhhshhhsshshho
.ossshhshhhhshhhsosKkhKo
.osshshshhhhshhhsokeeekl
.ossshhshhhshhhsokkkkkkkl
.osshshshhhshhhsokkkkbbl.
..osssshshhshhsshokkkkl..
...oshsoshhosssholll.....
....ooosssssssshoknk.....
.......ooooooddoknk......
..........dmpmdkknk......
.........dmcmmmdkkn......
.........dmmmmmd.........
..........dmmmd..........
'''
BACK='''
........oooooooo........
.....ooohHHhhhhhhoo.....
...oohhhhhhhhhhhhhhhoo..
..ohhhhhhhhhhhhhhhhhhso.
.ohhhhhhhhhhhhhhhhhhshso
.ohhhhhhhhhhhhhhhhhhhsso
.ohhhHHHHHHHHHHHHhhhhsso
.ohhhhHHHHHHHHHHHHhhshso
.ohhhhhhhhhhhhhhhhhhhsso
.ohhhhhhhhhhhhhhhhhhshso
.ohhhhhhhhhhhhhhhhhhhsso
.ohhhhhhhhhhhhhhhhhhshso
.ohhhhhhshhhhhhshhhhhsso
.ohhhhhhshhhhhhshhhhshso
.ohhhhhsshhhhhhsshhhhsso
.ohhhhhshhhhhhhhshhhshso
.oshhhshhhhhhhhhhshhhsso
..osssssshhhhhhssssssso.
..ohoosssohssohssooho...
.......oookkkkkkooo.....
...dmmd.dkkkkkkd.dmmd...
..dmcmmddmmmmmmmddmmcmd.
..dmmmd..dddddddd.dmmmd.
...ddd............ddd...
'''
def draw(t):
    rows=[r for r in t.strip('\n').split('\n')]
    w=max(len(r) for r in rows); A=np.zeros((len(rows),w,4),np.uint8)
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.': c=P[ch]; A[y,x]=[int(c[1:3],16),int(c[3:5],16),int(c[5:7],16),255]
    return A
if __name__=='__main__':
    ims=[draw(SIDE),draw(BACK)]
    fr=np.array(Image.open('/home/claude/stand/Mira-stehend_1x.png').convert('RGBA'))[0:27]
    ims=[fr]+ims
    sc=14; W=sum(i.shape[1]*sc+30 for i in ims); H=max(i.shape[0] for i in ims)*sc
    c=Image.new('RGBA',(W,H),(140,190,120,255)); x=0
    for i in ims:
        b=Image.fromarray(i).resize((i.shape[1]*sc,i.shape[0]*sc),Image.NEAREST); c.alpha_composite(b,(x,0)); x+=b.width+30
    c.save('/home/claude/shots/heads.png')
