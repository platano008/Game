import numpy as np, random
from PIL import Image
def hx(c): return (int(c[1:3],16),int(c[3:5],16),int(c[5:7],16),255)
class Pix:
    def __init__(s,w,h): s.w,s.h=w,h; s.a=np.zeros((h,w,4),np.uint8)
    def set(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=hx(c) if isinstance(c,str) else c
    def get(s,x,y):
        if 0<=x<s.w and 0<=y<s.h and s.a[y,x,3]: return tuple(s.a[y,x])
        return None
    def rect(s,x0,y0,x1,y1,c):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1): s.set(x,y,c)
    def hline(s,x0,x1,y,c):
        for x in range(x0,x1+1): s.set(x,y,c)
    def vline(s,x,y0,y1,c):
        for y in range(y0,y1+1): s.set(x,y,c)
    def ell(s,cx,cy,rx,ry,c):
        for y in range(int(cy-ry-1),int(cy+ry+2)):
            for x in range(int(cx-rx-1),int(cx+rx+2)):
                if ((x-cx)/(rx+0.5))**2+((y-cy)/(ry+0.5))**2<=1: s.set(x,y,c)
    def outline(s,c,only_empty=True):
        m=s.a[...,3]>0; P=np.pad(m,1)
        ring=(~m)&(P[2:,1:-1]|P[:-2,1:-1]|P[1:-1,2:]|P[1:-1,:-2])
        for y,x in zip(*np.where(ring)): s.set(x,y,c)
    def save(s,p): Image.fromarray(s.a).save(p)
def line(P,x0,y0,x1,y1,c):
    n=max(abs(x1-x0),abs(y1-y0),1)
    for i in range(n+1):
        P.set(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),c)
