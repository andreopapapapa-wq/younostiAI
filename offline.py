"""Generate local materials and a plan when the original APK is absent."""
import numpy as np
from PIL import Image,ImageDraw,ImageFont

def materials(dest,atlas,packed):
    rng=np.random.default_rng(18)
    def field(w,h,colors):
        a=np.zeros((h,w),'f')
        for s,gain in [(32,.28),(9,.21),(3,.23),(1,.19)]:
            v=rng.normal(size=(max(h//s,1),max(w//s,1))).astype('f')
            a+=np.asarray(Image.fromarray(v).resize((w,h),Image.Resampling.BICUBIC))*gain
        return Image.fromarray(np.clip((1+a[...,None])*colors,0,255).astype('uint8'))
    for i,c in enumerate([(65,87,44),(80,96,55),(49,74,40)]):
        atlas.paste(field(128,126,c),(130*i,322))
    slab=np.array(field(610,185,[33,32,31]))
    atlas.paste(Image.fromarray(np.clip(slab.astype(int)+[126,122,115],0,255).astype('uint8')),(408,324))
    d=ImageDraw.Draw(atlas)
    for box,label,size,bg in [((0,514,738,700),'ШИНЫ',92,'#234055'),((745,514,901,668),'',54,'#333738'),((0,715,322,833),'МАГАЗИН',52,'#833832'),((330,715,840,899),'',42,'#625f55')]:
        x,y,X,Y=box
        d.rectangle(box,fill=bg,outline='#c7bfa7',width=7)
        d.text(((x+X)/2,(y+Y)/2),label,anchor='mm',font=ImageFont.truetype('DejaVuSans-Bold.ttf',size),fill='#fdf2d2')
    grass=field(2880,512,[100,113,64])
    grass.save(dest/'92.jpeg',quality=84)
    plan=Image.new('RGB',(4320,768),'#a6b690')
    d=ImageDraw.Draw(plan)
    def pt(x,z):return (round(6*(360+z)),round(6*(64-x)))
    for z in (-325,-74,46,326):
        d.line([pt(-64,z),pt(64,z)],'#e5decc',112 if z==326 else 54)
    d.line([pt(0,-360),pt(0,326)],'#d7c8ac',98)
    d.line([pt(0,-360),pt(0,326)],'#faf5e8',38)
    d.line([pt(5.2,-320),pt(5.2,316)],'#fff9e6',9)
    tris=np.frombuffer(packed,dtype=[('v','<i2',3),('t','u1',4)])['v'].reshape(-1,3,3)/100
    for tri in tris[np.argsort(tris[:,:,1].mean(axis=1))]:
        a,b,c=[pt(x,z) for x,h,z in tri]
        if max(v[1] for v in tri)<1:continue
        if abs((a[0]-b[0])*(c[1]-b[1])-(c[0]-b[0])*(a[1]-b[1]))<2:
            d.line([a,b,c],'#75826b')
        else:d.polygon([a,b,c],'#56686a')
    plan.save(dest/'plan.jpeg',quality=92)
