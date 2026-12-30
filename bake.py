"""Bake local photo textures from the original Yunosti.apk. Requires Pillow and NumPy."""
import base64,ground
import json, sys, zipfile, io
from pathlib import Path
import numpy as np
from PIL import Image,ImageOps
root=Path(__file__).resolve().parent
src=zipfile.ZipFile(sys.argv[1])
dest=Path(sys.argv[2] if len(sys.argv)>2 else 'web')
dest.mkdir(exist_ok=True,parents=True)
html=(root/'index.html').read_text()
def table(name):
    return json.loads(html.split('const '+name+'=')[1].splitlines()[0])
houses=table('doors')
nodes=table('data')
for item in src.namelist():
    if item.startswith('assets/') and item.split('/')[-1].split('.')[0].isdigit():
        (dest/Path(item).name).write_bytes(src.read(item))
atlas=Image.new('RGB',(1024,512))
def pano(i):
    return Image.open(dest/f'{i}.jpeg')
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
atlas.save(dest/'93.jpeg',quality=94,subsampling=0)
packed=Path("houses.bin").read_bytes()
ground.bake(dest,packed)
if "--lite" in sys.argv[3:]:
    html=html.replace("const compact=false","const compact=true")
    for path in dest.glob("*.jpeg"):
        if path.stem=="93":continue
        with Image.open(path) as im:
            im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
            im.save(path,quality=89)
code=(root/'street.js').read_text().replace('/*GARAGES*/',Path('frontages.json').read_text()).replace('/*BUILDINGS*/',base64.b64encode(packed).decode())
if "--lite" in sys.argv[3:]:
    code=code.replace("2048,2048","1024,1024").replace(".54/2048.",".54/1024.")
(dest/'index.html').write_text(html.replace('/*MODEL*/',code))
