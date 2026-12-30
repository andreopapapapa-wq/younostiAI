"""Fit rectangular houses in facade coordinates, leaving fence garages fixed."""
from math import hypot

def fit(poly,side,center,offset):
    near=sorted(poly[:-1], key=lambda p:abs(p[0]))
    def local(p):
        return side*(p[1]-center),side*p[0]-offset
    a,b=sorted(map(local,near[:2]))
    c,d=sorted(map(local,near[2:]))
    width=hypot(b[0]-a[0], b[1]-a[1])
    cs,sn=(b[0]-a[0])/width,(b[1]-a[1])/width
    u0,v0=(a[0]+b[0])/2,(a[1]+b[1])/2
    depth=cs*((c[1]+d[1])/2-v0)-sn*((c[0]+d[0])/2-u0)
    assert depth>0 and cs>.98
    def transform(u,v,h):
        return u0+cs*u-sn*v,v0+sn*u+cs*v,h
    return width,depth,transform
