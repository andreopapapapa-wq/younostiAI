import numpy as np, struct
from pathlib import Path
points=[(-330,-11000),(2636,-11617),(921,32933),(112,31180),(-330,-10870)]
points.extend((0,y) for y in range(-31800,32500,100))
floor=np.full(len(points),-100.)
counts={}
with open('Content/Street/Yunosti.bin','rb') as f:
    magic,groups=struct.unpack('<4sI',f.read(8))
    assert magic==b'YUN1'
    for _ in range(groups):
        cell,m,n=struct.unpack('<iiI',f.read(12))
        a=np.fromfile(f,'<i4',n*6).reshape(-1,3,6)[:,:,:3]*.1
        counts[m]=counts.get(m,0)+len(a)
        if m in (10,28):
            assert n%6==0
            for pane in a.reshape(-1,6,3):
                assert len(set(map(tuple,pane)))==4
                assert len(set(map(tuple,pane[:3]))&set(map(tuple,pane[3:])))==2
        if m in (6,19,21,22):continue
        lo=a.min(1)
        hi=a.max(1)
        for i,(x,y) in enumerate(points):
            if abs(y-4000*cell-2000)>6000:continue
            t=a[(lo[:,0]<=x+32)&(hi[:,0]>=x-32)&(lo[:,1]<=y+32)&(hi[:,1]>=y-32)]
            if not len(t):continue
            if i<5 and ((t[:,:,2].max(1)>67)&(t[:,:,2].min(1)<243)).any():
                print('check obstruction',i,m)
            v=t[:,:,:2]-[x,y]
            b=np.roll(v,-1,axis=1)
            w=v[:,:,0]*b[:,:,1]-v[:,:,1]*b[:,:,0]
            idx=(w.max(1)<=0)&(w.sum(1)<0)
            if idx.any():
                z=(np.roll(w[idx],1,axis=1)*t[idx,:,2]).sum(1)/w[idx].sum(1)
                floor[i]=max(floor[i],z[z<60].max(initial=-100))
    assert not f.read(1)
assert (counts[10]+counts[28])//2==2107
print('floor cm',floor[:5], 'road',floor[5:].min(),floor[5:].max())
assert floor.min()>-50
assert all((Path('Tools/Maps')/('T'+str(m)+'.png')).exists() for m in [0,2,4,6,7,8,9,10,11,19,22])
