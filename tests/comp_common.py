import json
s=open('/home/claude/lsheet/raw.js').read(); RAW=json.loads(s[s.index('{'):s.rindex('}')+1])
PAL=RAW['pal']; CH='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
DARK=set('TKBfFNSJn')
def grid(n):
    f=RAW['f'][n]; w=f['w']; return [list(f['d'][y*w:(y+1)*w]) for y in range(f['h'])]
def eyes(g, r0=8, r1=24):
    h=len(g); w=len(g[0])
    xs=[x for y in range(h) for x in range(w) if g[y][x]!='.']
    cx0=sum(xs)/len(xs)
    pts=[(y,x) for y in range(r0,min(r1,h)) for x in range(w) if g[y][x] in DARK and abs(x-cx0)<11]
    if not pts: return None
    ey=min(p[0] for p in pts); 
    pts2=[p for p in pts if p[0]<=ey+3]
    return ey, sum(p[1] for p in pts2)/len(pts2), pts2
