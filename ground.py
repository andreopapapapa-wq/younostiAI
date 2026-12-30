"""Static surface maps in world coordinates, mipmapped on the device."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import random,math
def bake(dest,packed):
    rng=np.random.default_rng(42);r=random.Random(18)
    w,h=1024,4096
    def noise(s):
        a=rng.normal(128,28,(h//s,w//s)).clip(0,255).astype('uint8')
        return (np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC),'f')-128)/28
    x=np.arange(w,dtype='f')[None,:]/48-10.67
    coarse=noise(64);mid=noise(12);grain=noise(1)
    edge=abs(x)+coarse*.066+mid*.021+grain*.009
    def mix(a,b,t):
        return a+(b-a)*t.clip(0,1)
    lane=abs(abs(x)-1.51)
    value=114+4*coarse+3*mid+2*noise(4)+grain*9-8*np.exp(-((lane-.72)/.28)**2)
    value+=11*np.exp(-((edge-2.85)/.31)**2)
    road=Image.fromarray(value.clip(0,255).astype('uint8'))
    d=ImageDraw.Draw(road)
    def jag(a,b,amp):
        if math.dist(a,b)<5:return [a,b]
        m=tuple((u+v)*.5+r.uniform(-amp,amp) for u,v in zip(a,b))
        return jag(a,m,amp*.57)[:-1]+jag(m,b,amp*.57)
    for i in range(77):
        a=(r.randint(378,648),r.randrange(h));b=(a[0]+r.randint(-61,61),a[1]+r.randint(15,159))
        pts=jag(a,b,13)
        d.line(pts,fill=94,width=2);d.line(pts,fill=r.randint(52,88))
        if i%2:a=pts[len(pts)//2];d.line(jag(a,(a[0]-32,a[1]+17),7),fill=83)
    for i in range(44):
        u,v=r.randint(386,646),r.randrange(h);rad=r.uniform(5,21)
        p=[(u+math.cos(t)*rad*r.uniform(.65,1.12),v+math.sin(t)*rad*r.uniform(1,2.1)) for t in np.arange(0,6.28,.34)]
        d.polygon(p,fill=r.choice([80,92,102,136,145]),outline=73)
    road=np.asarray(road,'f')+grain*3
    dirt=134+coarse*9+mid*7+grain*14+noise(4)*6
    grass=94+coarse*12+mid*12+grain*21
    pavement=124+grain*11+mid*3+coarse*4
    rgb=[]
    for i in range(3):
        q=mix(road+[3,0,-4][i],dirt+[8,-11,-30][i],(edge-2.96)*6)
        q=mix(q,grass+[0,7,-39][i],(edge-4.1)*.52+coarse*.3+mid*.12)
        q=mix(q,pavement+[5,0,-9][i],(.8-abs(x-5.15))*72)
        rgb.append(q.clip(0,255).astype('uint8'))
    Image.fromarray(np.stack(rgb,-1)).save(dest/'94.jpeg',quality=93)
    # Oblique light projected to ground. Four strips, 164 m long, 24 m wide.
    img=Image.new('L',(2400,4096),255);draw=ImageDraw.Draw(img)
    def paint(p,c):
        for j in range(4):
            q=[((x+12)*25+j*600,(z+328-j*164)*25) for x,z in p]
            if max(b for a,b in q)<0 or min(b for a,b in q)>4096:continue
            if min(a for a,b in q)>=(j+1)*600 or max(a for a,b in q)<j*600:continue
            draw.polygon([(max(j*600,min(j*600+599,a)),b) for a,b in q],fill=c)
    a=np.frombuffer(packed,dtype=[('v','<i2',3),('t','u1',4)])['v'].reshape(-1,3,3)/100
    for tri in a:
        if np.max(tri[:,1])>2.6:paint([(x-y*.89,z+y*.61) for x,y,z in tri],169)
    paint([(11,-117),(4.8,-109),(7,-98),(11,-101)],169)
    for l,end in [(-319,-79),(-69,41),(51,310)]:
        paint([(8.1,l),(6.42,l+1.15),(6.42,end+1.15),(8.1,end)],164)
    for z in [-320,-291,-266,-235,-197,-168,-139,-113.25,-77,-48,-15,11,43,76,108,140,170,201,229,263,296,319]:
        x=6.65+.28*math.sin(z)
        paint([(x,z-.14),(x,z+.14),(x-7.3,z+5.13),(x-7.3,z+4.85)],161)
    for x,z,h in [(10,-269,8),(10,-173,5),(9,-149,3),(10,-94,4),(9,-66,7),(10,9,8),(10,40,4),(10,105,6),(9,115,4),(10,235,5),(10,262,4)]:
        for i in range(52):
            u=x-.7*h+r.uniform(-.22,.22)*h;v=z+.5*h+r.uniform(-.29,.29)*h
            paint([(u+math.cos(t)*.12*h,v+math.sin(t)*.12*h) for t in range(7)],r.randint(130,183))
    img.filter(ImageFilter.GaussianBlur(2.4)).resize((2048,4096)).save(dest/'95.jpeg',quality=93)
