import json
from pathlib import Path
from math import dist
from fit import fit

doors=json.loads(Path('index.html').read_text().split('const doors=')[1].splitlines()[0])
errors=[]
for n,x,z,p in doors:
    if n in ('17','18') or len(p)!=5:continue
    s=1 if x>0 else -1
    offset=min(abs(a) for a,b in p)
    width,depth,transform=fit(p,s,z,offset)
    front=sorted(sorted(p[:-1], key=lambda q:abs(q[0]))[:2],key=lambda q:q[1]*s)
    for u,point in zip((-width/2,width/2),front):
        a,b,h=transform(u,0,1.3)
        assert h==1.3
        errors.append(dist(point,(s*(offset+b),z+s*a)))
        assert abs(dist(transform(u,0,0),transform(u,depth,0))-depth)<1e-8
assert len(errors)==86 and max(errors)<1e-8
print('43 facade reference lines aligned')
