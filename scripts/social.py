"""Generate a 1200x630 PNG social preview with Python standard library only."""
import math, random, struct, zlib
from pathlib import Path
W,H=1200,630
img=bytearray(W*H*3)
for y in range(H):
    for x in range(W):
        r=math.hypot((x-910)/880,(y-280)/600)
        glow=max(0,1-r)*7
        i=(y*W+x)*3
        img[i:i+3]=bytes((int(21+glow),int(20+glow*.4),int(17+glow*.2)))
def pixel(x,y,color,a=1):
    if 0<=x<W and 0<=y<H:
        i=(y*W+x)*3
        for k in range(3): img[i+k]=round(img[i+k]*(1-a)+color[k]*a)
def line(x0,y0,x1,y1,color,a=1):
    steps=max(1,int(max(abs(x1-x0),abs(y1-y0))))
    for j in range(steps+1):
        t=j/steps
        x=x0+(x1-x0)*t;y=y0+(y1-y0)*t
        ix,iy=int(x),int(y);fx,fy=x-ix,y-iy
        for dx,dy,w in [(0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)]:pixel(ix+dx,iy+dy,color,a*w)
def disk(x,y,r,color,a=1):
    for j in range(-r,r+1):
        for i in range(-r,r+1):
            if i*i+j*j<=r*r:pixel(x+i,y+j,color,a)
iv=(236,228,208);red=(237,109,88);muted=(160,151,132)
for x in range(26,W-20,24):
    for y in range(26,H-20,24):pixel(x,y,muted,.18)
for x1,y1,x2,y2 in [(36,36,1164,36),(36,594,1164,594),(36,36,36,594),(1164,36,1164,594)]:line(x1,y1,x2,y2,muted,.4)
rng=random.Random(51)
layers=[]
for i,n in enumerate([3,6,8,10,8,5,2]):
    layer=[]
    for j in range(n):
        x=622+i*80+rng.uniform(-13,13)
        y=312+(j/(n-1)-.5)*[94,208,330,420,340,220,70][i]+rng.uniform(-12,12)
        layer.append((round(x),round(y)))
    layers.append(layer)
for k in range(len(layers)-1):
    for a in layers[k]:
        for b in sorted(layers[k+1],key=lambda v:abs(v[1]-a[1]))[:3]:
            prev=a
            for j in range(1,26):
                t=j/25
                p=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+math.sin(math.pi*t)*14)
                line(*prev,*p,red if k<3 else iv,.45 if k<3 else .28);prev=p
for k,layer in enumerate(layers):
    for x,y in layer:
        if k<4:
            for r in range(16,3,-1):disk(x,y,r,red,.025)
        disk(x,y,4,red if k<4 else iv,.95)
# Hand-crafted geometric identity mark, independent of installed fonts.
for j in range(17):
    prev=None
    for x in range(79,521,3):
        y=250+j*10+26*math.sin(x/75+j*.11)-47*math.exp(-((x-349)/88)**2)*math.sin(j*.22)
        if prev:line(*prev,x,y,iv,.24)
        prev=(x,y)
prev=None
for x in range(79,521,2):
    y=367+18*math.sin(x/65)-75*math.exp(-((x-349)/80)**2)
    if prev:line(*prev,x,y,red,.95)
    prev=(x,y)
# SSN. as a simple monoline signature.
def glyph(points,x,y,s):
    for a,b in zip(points,points[1:]): 
        for shift in range(3):line(x+a[0]*s+shift,y+a[1]*s,x+b[0]*s+shift,y+b[1]*s,iv,.95)
S=[(1,0),(0,0),(0,.45),(1,.55),(1,1),(0,1)]
N=[(0,1),(0,0),(1,1),(1,0)]
glyph(S,83,100,54);glyph(S,155,100,54);glyph(N,227,100,54);disk(306,151,4,red)
line(84,181,512,181,muted,.55)
def chunk(kind,data):
    return struct.pack(">I",len(data))+kind+data+struct.pack(">I",zlib.crc32(kind+data)&0xffffffff)
raw=b"".join(b"\x00"+img[y*W*3:(y+1)*W*3] for y in range(H))
png=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",W,H,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(raw,9))+chunk(b"IEND",b"")
Path("assets/social.png").write_bytes(png)
print("Generated social preview",W,H,len(png))
