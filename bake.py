"""Bake local photo textures from the original Yunosti.apk. Requires Pillow and NumPy."""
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
# Panorama, horizontal extents and vertical roof/eave/base marks in quarter-resolution survey sheet.
marks=[
(21,887,986,9,47,63),(22,877,1013,-19,17,64),(21,696,762,5,39,58),
(21,193,294,-12,32,55),(21,345,439,4,43,69),(20,908,961,27,46,57),
(20,320,405,-12,21,55),(19,987,1043,31,47,56),(19,213,325,-19,17,59),
(19,857,948,10,26,68),(18,313,383,0,36,65),(18,954,1016,20,50,68),
(18,193,263,16,36,70),(17,883,966,31,55,70),(17,217,313,1,36,65),
(16,785,874,6,45,63),(17,993,1048,32,51,70),(16,924,1020,14,43,57),
(15,401,463,28,47,62),(17,215,313,1,36,64),
(11,898,993,20,46,60),(11,728,788,18,40,58),(12,777,866,0,20,63),
(13,861,947,5,46,65),(13,710,769,10,32,55),(15,881,984,4,44,65),
(10,989,1034,39,51,66),(12,365,437,12,35,74),(12,187,282,16,48,70),
(10,231,304,14,42,66),(15,198,274,18,44,59),(11,226,315,2,37,62),
(13,207,306,-8,32,62),(9,808,870,22,27,70),(9,256,342,-13,28,69),
(8,362,437,7,32,58),(7,861,1040,-18,-12,79),(8,210,309,0,26,47),
(7,286,391,-3,31,54),(5,337,423,-6,25,51),(5,183,289,-9,41,69),
(4,432,486,8,35,65),(3,350,435,9,42,65),(4,678,766,3,33,54),
(0,421,479,14,43,61),(3,203,278,12,44,61)]
assert len(marks)==len(houses)
atlas=Image.new('RGB',(4096,4096))
def pano(i):
    return Image.open(dest/f'{i}.jpeg')
spec=[]
for k,((n,x,z,p),(i,l,r,t,e,b)) in enumerate(zip(houses,marks)):
    offset=512-310*4 if x>0 else 2560-875*4
    box=(offset+l*4,136+t*4,offset+r*4,136+b*4)
    patch=pano(i).crop(box).resize((512,320))
    atlas.paste(patch,(k%8*512,k//8*320))
    w=max(v for u,v in p)-min(v for u,v in p)
    height=min(10,max(4.3,w*(b-t)/(r-l)*1.12))
    spec.append([round(height,2),round((e-t)/(b-t),3)])
# Unwrap two continuous fence lines, one texel every 2 cm. Negative side is mirrored in world space.
main=[(i,o['z']) for i,o in enumerate(nodes) if not o['x']]
for side in range(2):
    strip=np.empty((128,32768,3),dtype=np.uint8)
    zz=np.linspace(-325,326,32768)
    nearest=np.argmin(abs(zz[:,None]-np.array([z for i,z in main])),axis=1)
    for j,(i,z) in enumerate(main):
        a=np.asarray(pano(i))
        dz=zz[nearest==j]-z
        d=10.6 if side==0 else 12.5
        u=(512+side*2048+(-1)**side*np.arctan(dz/d)*652).astype(int)%4096
        v=(336+np.linspace(.76,2.38,128)[:,None]*652/np.hypot(d,dz)).astype(int)
        strip[:,nearest==j]=a[v,u]
    for j,part in enumerate(np.split(strip,8,axis=1)):
        atlas.paste(Image.fromarray(part),(0,1920+side*1024+j*128))
# Last rows extend the atlas, keep the full height within WebGL2's common 4096 limit.
# Two separate elevations for the mansard and annexe of number 18.
photo=pano(9)
for i,rect in enumerate([(306,93,628,459),(622,308,834,449)]):
    atlas.paste(photo.crop(rect).resize((512,320)),(3072+i*512,1600))
atlas.paste(photo.crop((96,378,222,491)),(0,3968))
atlas.paste(pano(4).crop((407,199,533,323)),(130,3968))
atlas.save(dest/'93.jpeg',quality=94,subsampling=0)
(dest/'index.html').write_text(html.replace('/*MODEL*/', 'const profile='+json.dumps(spec)+';\n'+(root/'street.js').read_text()))
