"""Static surface maps in world coordinates, mipmapped on the device."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import random,math
def bake(dest,packed,nodes):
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
    # Static contact darkening only. Long shadows are cast by the current sun.
    img=Image.new('L',(2400,4096),255);draw=ImageDraw.Draw(img)
    records=np.frombuffer(packed,dtype=[('v','<i2',3),('t','u1',4)])
    a=records['v'][records['t'][:,3]<20].reshape(-1,3,3)/100
    a=a[(a[:,:,1].min(axis=1)<.25)&(np.abs(a[:,:,0]).min(axis=1)<12)]
    for tri in a:
        j=int((tri[:,2].mean()+328)//164)
        if not 0<=j<4:continue
        draw.polygon([(max(j*600,min(j*600+599,(x+12)*25+j*600)),(z+328-j*164)*25) for x,y,z in tri],fill=91)
    # G stores road wear by station, once for the full street.
    shade=img.filter(ImageFilter.GaussianBlur(2.4)).resize((2048,4096))
    wear=Image.new("L",shade.size,128)
    for strip in range(4):
        tile=Image.new('L',(512,4096),128)
        d=ImageDraw.Draw(tile)
        def xy(x,z):return ((12+x)*512/24,(z+328-164*strip)*4096/164)
        r=random.Random(870)
        for start,end,count,repairs in [(-319,-230,43,6),(-230,-170,12,2),(-170,-80,21,4),(-80,10,37,8),(10,95,67,26),(95,180,28,8),(180,316,37,6)]:
            for i in range(count):
                x=r.uniform(-2.87,2.86);z=r.uniform(start,end)
                pts=jag(xy(x,z),xy(max(-2.98,min(2.98,x+r.uniform(-1.6,1.6))),z+r.uniform(.33,3.8)),7)
                d.line(pts,fill=96,width=2);d.line(pts,fill=51,width=1)
                if i%2:
                    a=pts[len(pts)//2]
                    d.line(jag(a,(a[0]-12,a[1]+18),4),fill=68)
            for i in range(repairs):
                x=r.uniform(-2.56,2.56);z=r.uniform(start,end)
                rx=r.uniform(.09,.44);rz=r.uniform(.21,.98)
                line=[xy(x+math.cos(t)*rx*r.uniform(.67,1.24),z+math.sin(t)*rz*r.uniform(.77,1.18)) for t in np.arange(0,6.28,.29)]
                d.polygon(line,fill=r.choice([94,107,153,167]),outline=59,width=2)
        for z in [-298,-277,-205,-178,-140,-114,-89,-58,-31,-12,4,36,68,101,149,181,212,259,272,298]:
            d.line(jag(xy(4.37,z),xy(5.96,z+r.uniform(-.72,.72)),4),fill=89,width=2)
        for z in [-296.4,-296.23,-296.14,-199.1,-110.9,-36.4,65,191]:
            x=r.uniform(4.53,5.63)
            d.ellipse([xy(x-.09,z-.088),xy(x+.13,z+.094)],fill=73)
        # Register high-frequency luminance from the supplied road panoramas.
        # Only the central carriageway is sampled, excluding the camera footprint.
        pixels=np.array(tile,dtype='f')
        weight=np.zeros((4096,128),'f')
        detail=weight.copy()
        for station in nodes:
            if station['x']:continue
            base=station['z']+328-strip*164
            lo=max(0,int((base-14)*4096/164));hi=min(4096,int((base+14)*4096/164))
            if lo>=hi:continue
            img=np.asarray(Image.open(dest/station['jpg']).convert('L'))
            z=np.arange(lo,hi)[:,None]*164/4096-base
            x=(np.arange(128)[None,:]-64)*24/512
            radius=np.maximum(.1,np.hypot(x,z))
            u=np.rint(512+651.899*np.arctan2(z,x)).astype(int)%4096
            v=np.minimum(767,np.rint(336+651.899*1.69/radius).astype(int))
            scale=np.clip((radius-3.1)/1.8,0,1)*np.clip((14-radius)/5,0,1)*np.clip((2.83-abs(x))/.48,0,1)
            surface=img[v,u].astype('f')
            trend=np.asarray(Image.fromarray(surface.astype('uint8')).filter(ImageFilter.GaussianBlur(12)))
            detail[lo:hi]+=scale*np.clip((surface-trend)*1.32,-49,48)
            weight[lo:hi]+=scale
        pixels[:,192:320]+=detail/np.maximum(weight,1)
        tile=Image.fromarray(np.clip(pixels,0,255).astype('uint8'))
        wear.paste(tile,(512*strip,0))
    Image.merge("RGB",(shade,wear,wear)).save(dest/'95.jpeg',quality=95,subsampling=0)
