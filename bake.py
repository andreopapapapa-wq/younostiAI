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
atlas=Image.new('RGB',(2048,1024))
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
# Rectify the sidewalk insert in panorama 9, following its curved edges.
import numpy as np
v,u=np.mgrid[0:184,0:608]/np.array([183,607])[:,None,None]
px=(1-v)*(399+351*u)+v*(370+420*u)
py=315+(1-v)*(253-20*u+24*u*(1-u))+v*(301-24*u+56*u*(1-u))
patch=np.asarray(photo.convert('RGB'))[np.rint(py).astype(int),np.rint(px).astype(int)]
atlas.paste(Image.fromarray(patch),(408,324))
for l,r,label in [(0,245,"ПРОДУКТЫ"),(255,638,"СОЦИАЛЬНЫЙ   •   ПРОДУКТЫ"),(646,888,"ПАВИЛЬОН")]:
    draw.rectangle((l,288,r,320),fill='#efe3c9')
    draw.text(((l+r)//2,304),label,anchor="mm",fill='#913c27' if l<600 else '#247284',font=ImageFont.truetype("DejaVuSans-Bold.ttf",20))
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
# Surface microcontrast from uncluttered parts of the local panoramas.
# These are material samples only, never full facades or window frames.
def sample(column,i,quad,contrast):
    patch=pano(i).transform((256,120),Image.Transform.QUAD,quad,Image.Resampling.BICUBIC)
    a=np.asarray(patch,'f')
    a=(a-a.mean(axis=(0,1)))*contrast+128
    atlas.paste(Image.fromarray(a.clip(39,218).astype('uint8')),(column*256,902))
sample(0,9,(338,267,338,326,440,324,440,264),2.15)
sample(1,9,(636,210,666,296,828,297,802,212),1.69)
sample(2,15,(1963,212,1963,238,2019,231,2019,213),1.25)
sample(3,9,(388,203,388,219,410,219,410,203),1.45)
rectified(26,(2035,264,2035,287,2206,296,2206,279),(255,288,383,33))
rectified(26,(1926,269,1926,290,2034,287,2034,264),(892,288,130,33))
rectified(23,(358,341,358,389,629,390,629,342),(5,438,380,71))
rectified(22,(2118,264,2118,296,2191,295,2191,265),(905,519,113,54))
# Corner shop printed panels from the original panorama.
rectified(22,(2231,339,2227,447,2398,461,2401,326),(843,691,178,152))
rectified(22,(2155,316,2155,349,2210,351,2211,316),(905,585,114,70))
rectified(22,(2429,305,2429,341,2496,343,2496,305),(842,849,105,49))
# Additional sign faces kept separate from the corrugation, trim and awnings.
rectified(23,(2983,290,2983,316,3034,313,3034,286),(1040,12,298,140))
rectified(23,(3041,286,3041,313,3096,317,3096,290),(1360,12,298,140))
rectified(23,(2944,337,2944,354,3009,356,3009,339),(1040,180,411,104))
rectified(23,(3065,337,3066,360,3105,358,3105,336),(1480,180,222,128))
rectified(22,(2475,330,2475,454,2497,454,2497,330),(1728,12,81,314))
rectified(22,(2500,350,2500,463,2560,470,2560,357),(1820,12,196,356))
rectified(22,(2562,382,2562,473,2653,481,2653,386),(1040,352,246,242))
rectified(26,(2035,264,2035,287,2206,296,2206,279),(1040,624,970,120))
rectified(26,(1926,269,1926,290,2034,287,2034,264),(1040,764,614,122))
rectified(26,(847,309,847,323,899,321,899,306),(1320,379,322,92))
rectified(8,(1928,290,1928,302,1952,300,1952,288),(1676,767,320,154))
# Redraw legible lettering in the photographed bands. Small unreadable notices
# (including the red board under the arch) retain their original pixels.
def lettering(text,x,y,w,h,ink):
    f=ImageFont.truetype("DejaVuSans-Bold.ttf",96)
    tile=Image.new("L",(len(text)*124,154))
    ImageDraw.Draw(tile).text((4,4),text,font=f,fill=255)
    mask=tile.crop(tile.getbbox()).resize((w,h),Image.Resampling.LANCZOS)
    atlas.paste(ink,(x,y,x+w,y+h),mask)
for x in [1040,1360]:
    for j in range(298):
        draw.line((x+j,12,x+j,151),fill=(156-int(j*.26),47+int(j*.025),93+int(j*.14)))
    lettering('WILDBERRIES',x+14,51,269,41,'#f8e9df')
    lettering('ИНТЕРНЕТ-МАГАЗИН',x+41,102,216,17,'#e9d8db')
draw.rectangle((1040,180,1450,283),fill='#24202b')
lettering('WILDBERRIES',1048,202,335,54,'#edf6ff')
lettering('WB',1395,231,45,24,'#edc3ec')
draw.rectangle((1480,180,1701,307),fill='#552337')
lettering('WILDBERRIES',1515,196,154,17,'#efcfde')
lettering('МЫ ОТКРЫЛИСЬ',1492,227,196,24,'#f5e1ed')
for x,y,w in [(1140,624,790),(1136,764,437)]:
    draw.rectangle((x,y+3,x+w,y+115),fill='#dfcdab')
    lettering('СОЦИАЛЬНЫЙ',x+16,y+29,402,62,'#922f27')
lettering('МАГАЗИН',1664,643,174,27,'#794331')
lettering('ПРОДОВОЛЬСТВЕННЫЙ',1573,686,346,32,'#794331')
# Small poster fragments from the shelter. No invented services or timetable.
rectified(26,(1026,339,1026,366,1045,365,1045,338),(1320,483,114,122))
rectified(26,(1075,337,1075,361,1118,361,1118,337),(1447,490,197,112))
rectified(26,(1139,338,1139,363,1156,363,1156,337),(1653,390,108,207))
rectified(19,(1893,360,1893,408,2060,417,2060,370),(1771,401,264,114))
draw.rectangle((1040,922,1460,1018),fill='#212d5d',outline='#adb5ca',width=4)
lettering('Телецентр',1100,946,300,49,'#eee9df')
draw.rectangle((1479,916,1555,1019),fill='#215fa9')
draw.rectangle((1488,931,1546,988),fill='#e8f1ef')
draw.rounded_rectangle((1495,945,1539,974),radius=4,fill='#23242b')
for i in range(4):draw.rectangle((1499+10*i,949,1506+10*i,959),fill='#ecedea')
for i in (1504,1530):draw.ellipse((i-5,968,i+5,979),fill='#171922')
atlas.save(dest/'93.jpeg',quality=94,subsampling=0)
packed=Path("houses.bin").read_bytes()
ground.bake(dest,packed,nodes)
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
# Optional standalone desktop edition. No fetch(), localhost or auxiliary folder.
if '--desktop' in sys.argv[3:]:
    target=Path(sys.argv[sys.argv.index('--desktop')+1])
    images={f.name:'data:image/jpeg;base64,'+base64.b64encode(f.read_bytes()).decode('ascii')
            for f in dest.glob('*.jpeg') if f.stem.isdigit()}
    offline=(dest/'index.html').read_text().replace('const asset=name=>name',
        'const embedded='+json.dumps(images)+';\nconst asset=name=>embedded[name]')
    target.write_text(offline,encoding='utf-8')
