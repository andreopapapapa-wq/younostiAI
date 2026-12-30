"""Generate local materials and a plan when the original APK is absent."""
import ast
from pathlib import Path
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
    # Hand-set lettering read on the 2024 street view. No panorama pixels.
    def lettering(x,y,label,size):
        d.text((x,y),label,anchor='mm',font=ImageFont.truetype('DejaVuSans-Bold.ttf',size),fill='#e8e7d8')
    for y in range(514,701):
        v=(y-514)/186
        d.line((0,y,738,y),fill=(int(34+50*v),int(69+39*v),int(38+37*v)))
    lettering(368,589,'МАГАЗИН',39)
    lettering(377,642,'Автошин и Дисков',40)
    lettering(94,669,'Green Tire',26)
    for r,c in [(57,'#252823'),(44,'#c7c9bd'),(36,'#49504b'),(11,'#cccec5')]:
        d.ellipse((91-r,588-r,91+r,588+r),fill=c)
    for t in np.arange(0,6.28,2*np.pi/7):
        d.line((91,588,91+37*np.cos(t),588+37*np.sin(t)),fill='#c7c9bd',width=7)
    d.rectangle((746,514,901,668),fill='#234e2d')
    for y,label,size in [(539,'МАГАЗИН',17),(566,'Green Tire',22),(598,'Режим работы',15),(627,'9:00 – 21:00',16)]:
        lettering(822,y,label,size)
    # Invert the canopy taper so the lettering baseline stays horizontal.
    src=np.array(atlas)[518:696,5:735]
    v,u=np.mgrid[0:178,0:730]
    t=u/729
    y=np.rint(177-(177-v)*(1.55-1.17*t)/1.04).astype(int)
    patch=src[y.clip(0,177),u]
    patch[y<0]=[34,69,38]
    atlas.paste(Image.fromarray(patch),(5,518))
    grass=field(2880,512,[100,113,64])
    grass.save(dest/'92.jpeg',quality=84)
    plan=Image.new('RGB',(4320,768),'#a6b690')
    d=ImageDraw.Draw(plan)
    def pt(x,z):return (round(6*(360+z)),round(6*(64-x)))
    for z in (-325,-74,46,326):
        d.line([pt(0 if z==46 else -64,z),pt(64,z)],'#e5decc',112 if z==326 else 54)
    d.line([pt(0,-360),pt(0,326)],'#d7c8ac',98)
    d.line([pt(0,-360),pt(0,326)],'#faf5e8',38)
    d.line([pt(5.2,-320),pt(5.2,316)],'#fff9e6',9)
    # Reuse the frontage station intervals from the street mesh.
    source=Path(__file__).with_name('street.js').read_text()
    survey=ast.literal_eval(source.split('const survey=',1)[1].split('const rgbHex',1)[0].strip())
    for x,rows in zip((8.1,-10.4),survey):
        for l,r,mode,shade,*_ in rows:
            spans=[(l,-297.88),(-294.03,r)] if x>0 and l==-303 else [(l,r)]
            for u,v in spans:
                d.line([pt(x,u),pt(x,v)],'#'+shade,2)
    d.line([pt(8.1,-116.6),pt(8.1,-103.18)],'#523624',2)
    tris=np.frombuffer(packed,dtype=[('v','<i2',3),('t','u1',4)])['v'].reshape(-1,3,3)/100
    for tri in tris[np.argsort(tris[:,:,1].mean(axis=1))]:
        a,b,c=[pt(x,z) for x,h,z in tri]
        if max(v[1] for v in tri)<1:continue
        if abs((a[0]-b[0])*(c[1]-b[1])-(c[0]-b[0])*(a[1]-b[1]))<2:
            d.line([a,b,c],'#75826b')
        else:d.polygon([a,b,c],'#56686a')
    plan.save(dest/'plan.jpeg',quality=92)
