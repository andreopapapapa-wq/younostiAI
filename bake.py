"""Bake local photo textures from the original Yunosti.apk. Requires Pillow and NumPy."""
import base64,ground
import json, sys, zipfile, io
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps
root=Path(__file__).resolve().parent
offline=sys.argv[1]=="--offline"
src=None if offline else zipfile.ZipFile(sys.argv[1])
dest=Path(sys.argv[2] if len(sys.argv)>2 else 'web')
dest.mkdir(exist_ok=True,parents=True)
html=(root/'index.html').read_text()
def table(name):
    return json.loads(html.split('const '+name+'=')[1].splitlines()[0])
houses=table('doors')
nodes=table('data')
for item in (src.namelist() if src else []):
    if item.startswith('assets/') and item.split('/')[-1].split('.')[0].isdigit():
        (dest/Path(item).name).write_bytes(src.read(item))
atlas=Image.new('RGB',(1024,1024))
def pano(i):
    return Image.open(dest/f'{i}.jpeg')
if not offline:
    photo=pano(9)
    atlas.paste(photo.crop((96,378,222,491)),(0,321))
    atlas.paste(pano(4).crop((407,199,533,323)),(130,321))
    atlas.paste(photo.crop((1940,191,2066,306)),(260,321))
from PIL import ImageFont,ImageDraw
draw=ImageDraw.Draw(atlas)
font=ImageFont.truetype("DejaVuSans-Bold.ttf",31)
small=ImageFont.truetype("DejaVuSans-Bold.ttf",12)
for i,(number,*_) in enumerate(houses):
    u,v=i%8*128,i//8*48
    draw.rectangle((u,v,u+127,v+47),fill='#1d4676',outline='#e3e3da',width=3)
    draw.text((u+33,v+24),'ЮНОСТИ',fill='white',font=small,anchor='mm')
    draw.text((u+94,v+22),number,fill='white',font=font,anchor='mm')
if not offline:
    # Rectify the sidewalk insert in panorama 9, following its curved edges.
    import numpy as np
    v,u=np.mgrid[0:184,0:608]/np.array([183,607])[:,None,None]
    px=(1-v)*(399+351*u)+v*(370+420*u)
    py=315+(1-v)*(253-20*u+24*u*(1-u))+v*(301-24*u+56*u*(1-u))
    patch=np.asarray(photo.convert('RGB'))[np.rint(py).astype(int),np.rint(px).astype(int)]
    atlas.paste(Image.fromarray(patch),(408,324))
for l,r,label in [(0,245,"ПРОДУКТЫ"),(255,638,"СОЦИАЛЬНЫЙ   •   ПРОДУКТЫ"),(646,888,"САДОВНИЦА")]:
    draw.rectangle((l,288,r,320),fill='#efe3c9')
    draw.text(((l+r)//2,304),label,anchor="mm",fill='#913c27' if l<600 else '#247284',font=ImageFont.truetype("DejaVuSans-Bold.ttf",20))
if not offline:
    # Extract lettering only from the provided panoramas, correcting perspective.
    def rectified(i,corners,box):
        x,y,w,h=box
        patch=pano(i).transform((w,h),Image.Transform.QUAD,corners,Image.Resampling.BICUBIC)
        atlas.paste(patch,(x,y))
    v,u=np.mgrid[0:180,0:732]/np.array([179,731])[:,None,None]
    source=np.array(pano(12))
    banner=source[np.rint(322-(1-v)*(83-46*u)).astype(int),np.rint(2459+349*u).astype(int)]
    atlas.paste(Image.fromarray(banner),(4,517))
    rectified(12,(2481,327,2481,379,2525,379,2525,327),(751,517,148,147))
    rectified(8,(1928,291,1928,302,1953,299,1953,288),(4,721,316,109))
    rectified(15,(2745,389,2745,430,2835,427,2835,390),(338,721,496,171))
packed=Path("houses.bin").read_bytes()
if offline:
    from offline import materials
    materials(dest,atlas,packed)
    nodes=[]
    html=html.replace('const offline=false','const offline=true')
# Weathered front and end boards at Yangel 103B.
draw.rectangle((1,896,409,1013),fill='#d5d6cd',outline='#92958e',width=6)
for dx,dy,col in [(2,3,'#696967'),(0,0,'#93918b')]:
    draw.text((205+dx,951+dy),'Садовница',font=ImageFont.truetype('DejaVuSerif-Bold.ttf',57),anchor='mm',fill=col)
for a in [11,396]:
    for j in range(13):
        b=a+int(4*np.sin(j));v=906+7*j
        draw.ellipse((b-3,v-3,b+3,v+4),fill='#78786f')
draw.rectangle((412,899,629,960),fill='#283859')
draw.text((456,930),'Янгеля',font=small,fill='white',anchor='mm')
draw.text((555,929),'103Б',font=font,fill='white',anchor='mm')
atlas.save(dest/'93.jpeg',quality=94,subsampling=0)
ground.bake(dest,packed,nodes)
if "--lite" in sys.argv[3:]:
    html=html.replace("const compact=false","const compact=true")
    for path in dest.glob("*.jpeg"):
        if path.stem=="93":continue
        with Image.open(path) as im:
            im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
            im.save(path,quality=89)
code=(root/'street.js').read_text().replace('/*IMPACT*/',(root/'impact.js').read_text()).replace('/*PLAYERS*/',(root/'players.js').read_text()).replace('/*GARAGES*/',Path('frontages.json').read_text()).replace('/*BUILDINGS*/',base64.b64encode(packed).decode())
if "--lite" in sys.argv[3:]:
    code=code.replace("2048,2048","1024,1024").replace(".54/2048.",".54/1024.")
if offline:
    names=['plan.jpeg','92.jpeg','93.jpeg','94.jpeg','95.jpeg']
    embedded={k:'data:image/jpeg;base64,'+base64.b64encode((dest/k).read_bytes()).decode() for k in names}
    html=html.replace('const assets={}', 'const assets='+json.dumps(embedded))
(dest/'index.html').write_text(html.replace('/*MODEL*/',code))
