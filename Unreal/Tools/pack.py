"""python Tools/pack.py ../web  (Node, numpy, Pillow)"""
from pathlib import Path
import numpy as np, struct, sys, subprocess, tempfile
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1])
out=root/'Content/Street'
out.mkdir(parents=True,exist_ok=True)
tex=root/'Tools/Maps'
tex.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as d:
    raw=Path(d)/'triangles'
    subprocess.run(['node',root/'Tools/export.cjs',src,raw],check=True)
    g=np.fromfile(raw,'<f4').reshape(-1,3,9)
k=g[:,0,8].astype(int)
g=g[~np.isin(k,[5,15,24,25]) & ~((k==0)&(g[:,0,4]<0))]
p=np.rint(g[:,:,[0,2,1]]*1000).astype(np.int32)
def face(a):
    t=a.astype(float)
    return np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
n=face(p)
keep=(n!=0).any(1)
g,p,n=g[keep],p[keep],n[keep]
k=g[:,0,8].astype(int)
# UE clockwise front faces. Walkable surfaces should be visible from above.
flip=(n[:,2]>0)&np.isin(k,[0,12,20])
p[flip]=p[flip,::-1]
g[flip]=g[flip,::-1]
x,y,z=p.mean(1).T/1000
road=np.minimum.reduce([abs(x),abs(y+325),abs(y-326),abs(y+74),np.where(x>0,abs(y-46),999)])
k[(k==0)&(road<3.22)]=26
k[(k==0)&(abs(x)>4.34)&(abs(x)<5.97)]=27
# Match glass by the shared diagonal, even across a source batch boundary.
glass=np.where(k==10)[0]
edges={}
pairs=[]
for i in glass:
    corners=list(map(tuple,p[i]))
    if np.ptp(p[i,:,2])<180:continue
    for j in range(3):
        v,w=corners[j],corners[j-1]
        if v[2]==w[2] or v[:2]==w[:2]:continue
        edge=tuple(sorted((v,w)))
        edges.setdefault(edge,[]).append(i)
seen=set()
for ids in edges.values():
    if len(ids)!=2 or seen.intersection(ids):continue
    if len(set(map(tuple,p[ids].reshape(-1,3))))!=4:continue
    pairs.append(ids)
    seen.update(ids)
panes=np.array(pairs)
print('Breakable panes',len(panes))
k[glass]=14
centres=p[panes].mean((1,2))/1000
px,py=centres[:,:2].T
dark=(np.sin(np.floor(py/9)*3.1+np.sign(px))<-.42)&(abs(py+110)>8)
k[panes]=10
k[panes[dark]]=28
a=np.empty(p.shape[:2],dtype=[('xyz','<i4',3),('uv','<f4',2),('rgba','u1',4)])
a['xyz']=p
uv=a['uv']
axis=np.argmax(abs(n),axis=1)
uv[:,:,0]=np.where((axis==0)[:,None],p[:,:,1],p[:,:,0])/2000
uv[:,:,1]=np.where((axis==2)[:,None],p[:,:,1],-p[:,:,2])/2000
# Align grain to the sawn face on both leaves and the adjacent wicket.
timber=(k==9)&(axis==0)&(abs(x-8.1)<.12)&(z<1.6)
door=timber&(abs(y+95.28)<.46)
uv[door]=uv[door,:,::-1]
gate=timber&(abs(y+97.23)<1.36)
side=np.sign(y[gate,None]+97.23)
across=p[gate,:,1]+97230
height=p[gate,:,2]
uv[gate,:,0]=(height+side*across)/2828.427
uv[gate,:,1]=(across-side*height)/2828.427
assert door.any() and gate.any()
for m in [1,6,10,19,21,22,28]:
    uv[k==m]=g[k==m,:,3:5]
uv[k==1]/=1024
uv[k==22,:,0]/=24
uv[k==22,:,1]=1-uv[k==22,:,1]
uv[k==10,:,1]=1-uv[k==10,:,1]
uv[k==26,:,0]=(g[k==26,:,3]+10.67)*48/1024
uv[k==26,:,1]=p[k==26,:,1]*.048/4096
col=g[:,:,5:8].copy()
col[k==6]=g[k==6,:,6:7]
col[k==10]=1
col[k==28]=[.23,.32,.4]
col[k==27]=[.72,.74,.77]
col[k==26]=[.86,.89,.92]
col[k==0]=[.86,.9,.98]
col[k==3]=.55+col[k==3]*.43
# Dirt at the base of walls and timber fences
idx=np.isin(k,[2,7,8,9,11,18])
col[idx]*=(.68+.32*np.clip(p[idx,:,2:3]/490,0,1))
a['rgba'][:,:,:3]=np.rint(np.clip(col,0,1)**2.2*255)
a['rgba'][:,:,3]=255
assert a.itemsize==24 and np.isfinite(uv).all()
sec=np.floor(y/40).astype(int)
sec[panes]=np.floor(py[:,None]/40).astype(int)
rank=np.arange(len(k))
rank[panes]=np.arange(panes.size).reshape(-1,2)
small=np.isin(k,[4,17]) & (np.ptp(p,axis=1).max(axis=1)<290)
order=np.lexsort((rank,small,k,sec))
groups=np.split(order,np.where(np.diff(((sec*100+k)*2+small)[order]))[0]+1)
with (out/'Yunosti.bin').open('wb') as f:
    f.write(struct.pack('<4sI',b'YUN1',len(groups)))
    for ix in groups:
        f.write(struct.pack('<iiI',sec[ix[0]],k[ix[0]],3*len(ix)))
        f.write(a[ix].tobytes())
print(len(groups),len(a),np.unique(k))
atlas=Image.open(src/'93.jpeg')
atlas.save(tex/'T1.jpg',quality=95)
rng=np.random.default_rng(18)
roadmap=np.asarray(Image.open(src/'94.jpeg').convert('RGB').resize((512,2048)),float)
v,u=np.mgrid[:2048,:512]
lane=np.abs(u/24-10.67+.067*np.sin(v*.034)+.094*np.cos(v*.012))
tracks=np.minimum(abs(lane-.67),abs(lane-2.27))
frost=np.clip(.54+.24*np.sin(v*.022+np.sin(u*.63))-.59*np.exp(-(tracks/.215)**2)+rng.normal(0,.15,u.shape)+np.clip(lane-2.7,0,.4),0,.87)[:,:,None]
Image.fromarray(((1-frost)*roadmap+frost*[184,191,202]).astype('uint8')).save(tex/'T26.jpg',quality=86)
Y,X=np.mgrid[:256,:256]/256
def save(i,c,h=None,alpha=None):
    if c.ndim==2:c=np.repeat(c[:,:,None],3,axis=2)
    if alpha is not None:c=np.dstack([c,alpha*255])
    Image.fromarray(c.clip(0,255).astype('uint8')).save(tex/f'T{i}.png')
    if h is not None:
        dy,dx=np.gradient(h)
        v=np.stack([-dx,-dy,np.ones_like(dx)],2)
        Image.fromarray((128+126*v/np.linalg.norm(v,axis=2)[:,:,None]).astype('uint8')).save(tex/f'T{i}_N.png')
d=rng.normal(size=X.shape)
# Tileable wood fibres bending around knots in the surface.
knot=np.zeros_like(X)
curl=np.zeros_like(X)
for x0,y0,scale in [(.15,.23,1.3),(.72,.63,.88),(.43,.88,1.08)]:
    dx=(X-x0+.5)%1-.5
    dy=(Y-y0+.5)%1-.5
    dist=np.hypot(dx*1.72,dy)*scale
    knot+=np.exp(-dist**2*630)*(.62+.38*np.cos(248*dist))
    curl+=np.exp(-dist**2*94)*np.sin(35*dx)
phase=2*np.pi*(37*X+.18*np.sin(4*np.pi*Y)+.36*np.sin(10*np.pi*X)+1.85*curl)
grain=.7*np.sin(phase+.17*d)+.3*np.sin(phase*3+.46*d)
rib=np.clip(np.cos(14*X*6.283)*3,0,1)
bolt=((X*7-.5)%1-.5)**2+(((Y-.145)*2+.5)%1-.5)**2*12<.002
save(2,202+42*rib+d*6-65*bolt,2*rib+d*.03+bolt*.8)
save(9,212+28*grain+d*9-88*knot+9*np.sin(18*np.pi*X),grain*.22+d*.04-knot*.65)
# Oxidation breaks up reflections on ironwork and fasteners.
patina=np.clip(.45*np.cos(8*np.pi*X+np.sin(4*np.pi*Y))+.27*np.sin(22*np.pi*Y)+.25*d-.38,0,1)
save(17,(227+d*8)[:,:,None]-patina[:,:,None]*[44,87,119],d*.05+patina*.47)
save(117,152+patina*101+d*9)
save(109,196+24*grain+23*knot+d*7)
# Weathered siding with long fibres, dark laps and chipped paint.
lap=Y*12%1
fibres=np.sin(2*np.pi*(Y*87+.16*np.sin(2*np.pi*X)+.21*curl)+.32*d)
wear=np.clip(.42*np.sin(12*np.pi*X+5*Y)+.36*fibres+.18*d-.24,0,1)
save(7,(198+42*lap+fibres*9+d*5-36*(lap<.05))[:,:,None]-wear[:,:,None]*[24,40,58],
     1.8*lap+d*.035+fibres*.075-wear*.24)
save(107,201+wear*43+fibres*8)
row=np.floor(Y*24)
brick=((Y*24%1)>.105)&(((X*8+row*.5)%1)>.04)
save(8,169+brick*(54+20*np.sin(row*6+np.floor(X*8+row*.5)*7))+d*10,brick*1.6+d*.105)
save(11,217+d*15,d*.18)
save(0,238+6*d+6*np.cos(23*X+3*np.sin(14*Y)),d*.07)
save(4,231+8*d,d*.062)
leaf=np.asarray(atlas.crop((1,322,124,432)).resize((256,256)),float)
mask=((X-.5)**2+(Y-.5)**2<.194+d*.024)&(leaf[:,:,1]>.95*leaf[:,:,0])
save(6,leaf*.48+np.maximum(0,.55-Y+d*.11)[:,:,None]*278,None,mask)
glow=np.exp(-(((X*4%1-.5)/.106)**2+((Y-.2-.11*np.sin(X*np.pi))/.022)**2))
fold=.53+.13*np.cos(41*X+np.sin(5*Y))+.06*np.sin(93*X)+.05*Y
rim=np.minimum.reduce([X,1-X,Y,1-Y])
ice=np.maximum(0,1-rim*12+.14*d+.17*np.cos(67*X+5*np.sin(Y*13)))
save(10,fold[:,:,None]*[255,164,81]+glow[:,:,None]*[250,270,285]+ice[:,:,None]*[41,79,107])
r=((X*3%1-.5)**2+(Y-.5)**2)
save(19,246*np.exp(-12*r)+11,None,(r<.102)|(abs(Y-.5)<.027))
im=Image.new('RGB',(1024,64))
draw=ImageDraw.Draw(im)
font=ImageFont.truetype(sys.argv[2] if len(sys.argv)>2 else 'DejaVuSans-Bold.ttf',52)
draw.text((512,32),'С НОВЫМ ГОДОМ!   БРАТСК',anchor='mm',font=font,fill=(199,229,255))
im.save(tex/'T22.png')
