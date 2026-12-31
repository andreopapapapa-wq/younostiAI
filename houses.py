"""Run in Blender. Local coordinates are facade right, yard depth and elevation (m)."""
import bpy,json,struct,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
import sys
sys.path.insert(0,str(root))
from fit import fit
doors=json.loads((root/'index.html').read_text().split('const doors=')[1].splitlines()[0])
# roof type, eave, peak, cladding, roof, street openings from left to right, upper row, extension
# Observed elevations from the user panoramas. Occluded details and all depths are estimates.
models={
'26':('cross',3.3,4.54,'347d70','green','wwdwd','','trim'),
'1':('barn',3.3,6.83,'pine','coal','wddw','','shedR'),
'1Б':('gable',5.9,7.2,'ochre','brown','dww','www','balL'),
'1А':('cross',3.7,5.6,'pine','wine','gwd','','shedL'),
'2':('barn',3.2,7.3,'log','brown','wdw','v','garageR'),
'2Б':('gable',4.1,7.5,'ivory','tin','www','W','garageL'),
'3':('cross',3.4,5.8,'sand','wine','wwd','','chim'),
'4':('barn',3.2,7.0,'white','wine','wdww','wW','porch'),
'5':('cross',3.1,5.7,'brick','tin','wwd','','shedL'),
'6':('barn',3.7,7.35,'sand','coal','wwW','ww','brick'),
'7':('barn',3.85,7.25,'cream','brown','wdw','ww','porch'),
'8':('barn',3.3,7.8,'wheat','brown','wd','W','garageL'),
'9':('cross',3.4,6.45,'taupe','tin','wwd','','balR'),
'10':('barn',3.4,6.9,'wheat','blue','wwd','ww','garageR'),
'11':('gable',3.45,6.65,'log','green','www','v','trim'),
'12':('gable',3.6,7.8,'taupe','coal','wdw','t','porch'),
'13А':('barn',3.5,7.7,'amber','brown','wwW','T','porch'),
'13':('barn',3.1,6.8,'amber','brown','dww','T','shedL'),
'13Б':('barn',3.7,6.65,'old','brown','ggd','','shedR'),
'14Б':('cross',3.65,5.9,'teal','wine','wwd','','chim'),
'14':('gable',3.45,7.4,'taupe','coal','www','t','plain'),
'15Д':('gable',3.35,6.3,'sage','green','www','s','plain'),
'15Е':('gable',3.17,5.47,'sand','brown','dw','','plain'),
'15Г':('gable',4.35,7.4,'brick','coal','Wdw','t','shop'),
'15В':('gable',3.25,6.2,'sky','blue','wdw','w','trim'),
'15Б':('barn',3.3,6.95,'yellow','green','wdw','ww','shedR'),
'15А':('gable',3.6,7.5,'old','coal','wddw','t','balC'),
'15':('gable',3.13,5.56,'a1a7a4','704a43','wdw','','plain'),
'16Г':('gable',3.51,6.31,'8e402f','544039','wwW','s','garageL'),
'16Д':('gable',3.23,5.84,'896042','534541','ww','','plain'),
'16':('gable',3.31,6.51,'493329','514849','www','','trim'),
'16А':('barn',3.25,6.8,'log','tin','www','w','white'),
'16Е':('barn',3.2,7.15,'brownwood','coal','wWd','t','white'),
'16В':('barn',3.32,6.53,'brownwood','wine','www','ww','plain'),
'16Б':('barn',3.18,6.94,'4a3128','655750','Www','w','balC'),
'17':('flat',3.95,4.25,'masonry','tin','WdW','', 'store'),
'20':('barn',3.03,6.27,'b5a680','245344','ww','','chim'),
'21':('flat',7.1,7.46,'steel','coal','WWWWWW','WWWWWW','frame'),
'22':('cross',5.51,7.74,'b6a997','868279','www','w','dormer'),
'24':('gable',3.5,6.75,'sky','tin','wwd','tw','trim'),
'28':('barn',3.4,7.55,'log','tin','wdw','ww','chim'),
'30':('gable',3.7,8.35,'white','coal','wW','ww','brick'),
'32':('gable',3.65,8.1,'ivory','coal','ww','ww','brick'),
'34':('gable',3.45,7.1,'teal','blue','wdw','W','balR'),
'35':('gable',5.35,7.8,'amber','coal','wdww','www','frame'),
'36А':('gable',2.95,5.6,'old','tin','wd','s','trim'),
'36':('gable',3.05,6.5,'old','tin','www','v','sky')}
# Facade centre bias, roof overhang, trim and gable finish by lot.
# Hidden openings and measurements are estimates. 17/18/21 use custom meshes.
profiles={
 '1':(-.04,.36,'old','a07947'),'1А':(.04,.28,'tin','pine'),'1Б':(-.03,.51,'6a5145','a38265'),
 '2':(-.02,.37,'dark','92633c'),'2Б':(.045,.59,'white','e2dace'),
 '3':(-.07,.6,'cream','b99a72'),'4':(.06,.45,'white','d8d5c6'),
 '5':(.045,.29,'tin','brick'),'6':(.02,.48,'trim','d4be91'),'7':(-.035,.62,'trim','d1c5a5'),
 '8':(.04,.44,'cream','dfcb9e'),'9':(-.04,.31,'old','786457'),'10':(-.05,.63,'trim','c9b797'),
 '11':(.015,.38,'d7d2c3','786656'),'12':(-.01,.36,'old','c5b7a3'),'13':(.03,.44,'dark','ac7b4c'),
 '13А':(-.04,.57,'cream','c88e54'),'13Б':(.06,.22,'old','675748'),'14':(.02,.41,'old','bcb09d'),
 '14Б':(-.05,.36,'trim','36868e'),'15':(.04,.39,'old','584235'),'15А':(-.06,.65,'old','5b5146'),
 '15Б':(.03,.54,'green','e5c454'),'15В':(.07,.38,'white','627993'),'15Г':(-.05,.43,'trim','8f4637'),
 '15Д':(.02,.56,'white','bdc7be'),'15Е':(-.05,.32,'white','d9d4c8'),
 '16':(.01,.47,'old','60483b'),'16А':(.046,.37,'old','604438'),'16В':(-.04,.49,'white','6b5340'),'16Б':(-.035,.42,'old','47352c'),
 '16Г':(-.03,.36,'trim','ac5137'),'16Д':(.03,.36,'cream','bf8657'),'16Е':(-.04,.31,'old','543629'),
 '20':(.05,.46,'old','8b7b63'),'22':(-.04,.38,'trim','b59677'),'24':(.02,.37,'tin','436b87'),
 '26':(-.02,.33,'white','337d70'),'28':(.005,.38,'old','805339'),'30':(-.05,.56,'white','e2e0d9'),
 '32':(.03,.49,'trim','deded3'),'34':(-.04,.69,'blue','287089'),'35':(.04,.3,'pine','aa7147'),
 '36':(.04,.37,'sky','60554d'),'36А':(-.07,.28,'old','655443')}
assert set(profiles)==set(models)-{'17','21'}
colors=dict(pine='bf9055',ochre='b4835a',log='654332',old='726256',brownwood='543734',amber='ad7143',ivory='e1d5bc',sand='cdbb99',wheat='d7bc91',white='dddcd7',brick='ab5037',cream='e5cf9f',taupe='b9a692',sage='b0b99a',sky='6997ad',yellow='debc46',teal='397884',masonry='a98e74',steel='56585a',coal='443f40',tin='8f8b81',brown='66403b',wine='8d3933',blue='325e91',green='36655b',trim='e4e1d6',dark='322c2a',glass='41515b',concrete='807769',rust='815844')
def rgb(c):return tuple(bytes.fromhex(colors.get(c,c)))
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={};out=bytearray();glassCount=0
def mat(c,k):
 if (c,k) not in mats:
  m=bpy.data.materials.new(str(c)+'_'+str(k));m.diffuse_color=tuple((v/255)**2.2 for v in rgb(c))+(1,)
  m['kind']=k;m['color']=c;mats[c,k]=m
 return mats[c,k]
def face(points,c,k=4):
 idx=len(verts);verts.extend(points);faces.append(tuple(range(idx,idx+len(points))))
 parts.append(mat(c,k))
lots={1:[],-1:[]}
def block(x,y,z,w,d,h,c,k=4):
 if min(w,d,h)<.001:return
 p=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 if min(w,d)>1.05 and z<.75 and z+h>1.82 and not n.startswith('Раздел '):
  corners=[transform(*v) for v in p] if transform else p
  lots[s].append([(offset+b,Z+s*a,0) for a,b,_ in corners])
 q=[(a,b,z+h) for a,b,_ in p]
 face(q,c,k);face(p[::-1],c,k)
 for i in range(4):face([p[i-1],p[i],q[i],q[i-1]],c,k)
def rod(p,q,r,c):
 a,b=Vector(p),Vector(q);v=(b-a).normalized()
 x=v.orthogonal().normalized()*r;y=x.cross(v)
 u=[x+y,x-y,-x-y,-x+y]
 for i in range(4):face([a+u[i-1],a+u[i],b+u[i],b+u[i-1]],c)
def window(x,y,z,w,h,style,trim='trim'):
 # Set glass back inside the wall. Independent jambs, transom and flashing.
 if style=='g':
  block(x,y-.04,z,w,.12,h,'coal')
  for j in range(9):block(x,y-.12,z+j*h/9,w-.1,.07,h/9-.016,'brown')
  return
 if n=='17' and style=='d':
  block(x,y-.27,z-.04,w+.19,.55,h+.14,'old')
  y-=.545
 reveal(x,y,z,w,h,style,trim)
def festive(a,b,A,B,y):
 # Sag between hooks along the real roof outline. Seasonal shader strips.
 if n not in ('2','4','7','8','12','13','13А','16А','16Г','18','22','24','28','30','34'):return
 count=max(1,round(abs(b-a)/2.05))
 def point(i):
  t=i/(4*count)
  return (a+(b-a)*t,y-.11,A+(B-A)*t-.157-.084*(1-((i%4)/2-1)**2))
 for j in range(4*count):
  u,v,z=point(j);U,V,Z1=point(j+1)
  face([(u,v,z-.118),(U,V,Z1-.118),(U,V,Z1+.118),(u,v,z+.118)],'f8bb62' if n in ('18','7','12','24','34') else '80ccfa',19)
  if j%4==0:rod((u,v+.08,z+.091),(u,v+.016,z),.012,'steel')
def roof(x,y,w,d,e,h,style,col,clad):
 L=x-w/2;R=x+w/2
 if style=='flat':
  block(x,y+d/2,e,w+.43,d+.42,h-e,col,3);return
 if n=='22' and style=='cross':
  # Sloped hips leave a short ridge, offset behind the timber dormer.
  pts=[(L-.39,y-.53,e),(R+.39,y-.53,e),(R+.39,y+d+.4,e),(L-.39,y+d+.4,e)]
  p=(x-2.27,y+3.46,h+.19);q=(x+2.27,y+3.46,h+.19)
  for poly in [[pts[0],pts[1],q,p],[pts[1],pts[2],q],[pts[2],pts[3],p,q],[pts[3],pts[0],p]]:
   face(poly,col,3)
  for i,v in enumerate(pts):
   rod(v,p if i in (0,3) else q,.051,'918c82')
  for i in range(1,38):
   t=i/38
   rod((L-.39+(w+.78)*t,y-.53,e+.015),(x-2.27+t*4.54,y+3.46,h+.197),.018,'989285')
  block(x,y-.51,e-.186,w+.84,.205,.189,'d9d4c7')
  for u in (-3.82,3.54):
   rod((x+u,2.4,h-.82),(x+u,2.4,h+.49),.062,'48413c')
  return
 if style=='cross':
  for a,b in [(y-.4,y+d*.49),(y+d+.4,y+d*.49)]:
   face([(L-.31,a,e),(R+.31,a,e),(R+.31,b,h),(L-.31,b,h)],col,3)
   block(x,a,e-.14,w+.68,.15,.18,'dark')
  for a in [L,R]:face([(a,y,e),(a,y+d,e),(a,y+d*.49,h)],clad,7)
  return
 bias,lip,trim,finish=profiles.get(n,(0,.52,'trim',clad))
 mainRoof=y==0 and w>=5
 if not mainRoof:lip=.41;finish=clad
 pts=[(L-.24,e-.16),(x,h),(R+.24,e-.16)]
 # No. 24 has a long left roof plane and a high right eave above the paired light.
 if n=='24' and mainRoof:
  pts=[(L-.33,e-.39),(x+w*.237,h+.39),(R+.39,e+1.94)]
  for side,v in [(-1,L),(1,R)]:
   if side>0:block(v-.037,y+d/2,e-.03,.092,d,2.095,'40637a',9)
  for a,A in pts:
   if A>e:rod((a,y-lip,A-.15),(a,y+d+.29,A-.15),.066,'514839')
  for j in range(55):
   a=L+(j+.5)*w/55;top=min(h+.39+(a-x-w*.237)*(h+.39-e+.39)/(w*.737+.33),h+.39-(a-x-w*.237)*(h+.39-e-1.94)/(w*.263+.39))
   if top>e+.22 and not any(abs(a-(x+w*u))<W/2+.1 for u,W,*_ in elevations['24']):
    block(a,-.025,e,.023,.062,top-e-.18,'344f61' if j%5 else '70635b')
 if style=='barn':
  left,right,bend={'28':(.168,.205,.78),'8':(.209,.155,.73),'6':(.14,.11,.73),'7':(.206,.172,.75),'16А':(.11,.127,.58),'2':(.17,.203,.82),'13А':(.19,.18,.69),'4':(.21,.17,.81)}.get(n,(.145,.145,.64))
  pts[1:1]=[(L+w*left,e+(h-e)*bend)]
  pts.insert(-1,(R-w*right,e+(h-e)*bend))
 for (a,A),(b,B) in zip(pts,pts[1:]):
  for v in [y,y+d]:
   face([(a,v,e-.01),(b,v,e-.01),(b,v,B),(a,v,A)],finish,9 if clad in ['old','log','pine','sky','brownwood'] else 7)
  roofpanel(a,b,A,B,y-lip,y+d+.35,col)
  if mainRoof:
   festive(a,b,A,B,y-lip)
   rod((a,y-lip,A-.13),(b,y-lip,B-.13),.04,trim)
   for t in [.12,.4,.68,.96]:
    u=a+(b-a)*t;H=A+(B-A)*t
    block(u,y-lip*.46,H-.173,.067,lip+.04,.07,'old')
  rod((a,y-lip+.05,A),(b,y-lip+.05,B),.085,'trim' if col in ['blue','green'] else 'dark')
  rod((a,y-.31,A-.11),(b,y-.31,B-.11),.072,col)
 for a,A in [pts[0],pts[-1]]:block(a,y+d/2,A-.09,.16,d+.91,.14,'dark')
 peak,H=max(pts,key=lambda pair:pair[1])
 block(peak,y+d*.5,H-.06,.17,d+.93,.145,col)
# Relative front elevations, traced visually on the original street panoramas.
# Each light: centre relative to roof span, width, height, sill and sash.
elevations={
 '1Б':[(-.247,.69,.88,4.12,'fixed'),(.042,1.08,1.58,3.8,'w'),(.323,.92,1.51,3.81,'w')],
 '2':[(-.155,1.21,1.24,3.68,'w'),(.116,1.93,1.24,3.68,'w')],
 '2Б':[(.053,1.82,1.33,4.34,'w')],
 '4':[(-.184,1.35,1.26,3.76,'w'),(.117,2.1,1.26,3.76,'w')],
 '6':[(-.141,1.21,.97,4.02,'w'),(.147,1.26,.97,4.02,'w')],
 '7':[(-.143,1.42,1.47,4.12,'w'),(.126,1.36,1.47,4.12,'fixed')],
 '8':[(-.164,1.36,1.42,4.18,'w'),(.153,1.36,1.42,4.18,'w')],
 '10':[(-.127,1.61,1.22,3.99,'w'),(.116,1.56,1.22,3.99,'w')],
 '12':[(.005,.93,1.93,4.08,'t')],
 '14':[(.005,1.02,2.12,3.94,'t')],
 '13А':[(-.022,1.91,1.96,3.92,'pairT')],
 '13':[(.067,1.47,1.99,3.59,'pairT')],
 '15Д':[(0,1.52,.62,4.03,'w')],
 '15Б':[(-.124,1.26,1.45,3.87,'fixed'),(.091,1.62,1.45,3.87,'pair')],
 '16Г':[(.01,1.52,.54,4.72,'w')],
 '16А':[(.034,1.3,1.28,3.89,'w')],
 '16Е':[(-.14,1.06,1.62,3.87,'t'),(.147,.94,1.63,3.86,'t')],
 '24':[(.014,1.12,1.54,4.27,'t'),(.351,2.21,1.38,4.04,'W')],
 '28':[(-.175,1.18,1.61,3.87,'t'),(.164,1.12,1.61,3.87,'t')],
 '30':[(-.132,1.22,1.4,4.02,'w'),(.163,1.19,1.4,4.02,'w')],
 '32':[(-.145,1.12,1.48,3.94,'w'),(.156,1.22,1.48,3.94,'w')]
}
def fanlight(x,z,r,rise,finish):
 # Cut a recess, fill its upper spandrels, then fit a curved reveal.
 openings.append((0,x-r,x+r,z,z+rise))
 def at(i,y=0):
  a=i*math.pi/20
  return (x+r*math.cos(a),y,z+rise*math.sin(a))
 for i in range(20):
  a,b=at(i),at(i+1)
  face([at(i,-.011),at(i+1,-.011),(b[0],-.011,z+rise),(a[0],-.011,z+rise)],finish,7)
  face([a,b,at(i+1,.14),at(i,.14)],'66574c')
  face([(x,.14,z),at(i,.14),at(i+1,.14)],'glass',10)
  rod(at(i,-.014),at(i+1,-.014),.049,'372d2b')
  if i in (6,10,14):rod((x,.081,z),at(i,.081),.021,'steel')
 block(x,0,z-.061,r*2+.17,.16,.074,'dark')
def row(code,x,w,y,z,upper=False):
 for j,t in enumerate(code):
  a=x+w*((j+.5)/len(code)-.5)*.81
  bias,_,paint,_=profiles.get(n,(0,.4,'trim','old'))
  if y==0:
   a+=bias*w*(-.83 if upper else 1)
   if upper and n=='28':a=x+(-.284 if j==0 else .30)*w
   if upper and n=='30':a=x+(-.23 if j==0 else .31)*w
  W,H={'W':(2.06,1.43),'w':(1.22,1.39),'T':(1.84,1.84),'t':(.94,1.84),'s':(1.38,.54),'v':(.38,.4),'d':(1,2.25),'g':(3,2.46)}[t]
  if upper and n in ['28','4','7','8','30','32']:H={'28':1.48,'30':1.24,'32':1.55}.get(n,1.21)
  if upper and n in ['28','7','32']:W=1.07
  if ext=='frame':W=w/len(code)*.71;H=2.16
  if upper and ext=='balR':a=x+w*.1
  window(a,y,z+(.06 if t in 'dg' else .74 if not upper else .12),min(W,w/len(code)*.8),H,t,paint)
def storefront():
 # Leftmost visible bay, high brick parapet, showroom glazing and grille from panorama 9.
 W=width
 block(0,depth/2+.15,0,W,depth-.3,4.84,'966f58',8)
 block(0,.045,.02,W,.22,.93,'827973',8)
 block(0,.056,3.55,W,.22,.57,'96745d',8)
 block(0,.068,4.12,W,.27,.87,'716c65',8)
 block(0,depth/2,4.85,W+.13,depth+.08,.16,'coal')
 block(0,0,4.96,W+.1,.33,.109,'dark')
 u=-W/2
 for j in range(6):
  v=u+1.79
  block(u+.895,.025,.94,1.79,.27,2.61,'98765f',8)
  for a in [v,v+2.78]:
   block(a,.025,.92,.106,.31,2.69,'694c3b')
  if j!=2:glazing(v+1.39,.3,.97,2.77,2.53,'fixed','steel')
  else:block(v+1.39,.133,.97,2.77,.058,2.53,'2d302f')
  block(v+1.39,-.07,3.51,2.88,.27,.12,'54483e')
  block(v+1.39,-.092,.894,2.93,.36,.117,'756353')
  for t in [.0,1.39,2.78]:block(v+t,.233,.94,.068,.14,2.55,'604c3e')
  block(v+1.39,.233,2.43,2.79,.14,.062,'655549')
  if j==1:
   for q in range(16):block(v+q*.18,-.116,1,.022,.03,2.47,'dark')
   for q in range(10):block(v+1.4,-.127,1+q*.25,2.8,.028,.022,'dark')
  if j==2:
   def arch(i,Y):
    angle=math.pi*i/16
    return (v+1.04+1.57*math.cos(angle),Y,3.04+.72*math.sin(angle))
   for i in range(16):
    face([arch(i,-1.72),arch(i+1,-1.72),arch(i+1,0),arch(i,0)],'74695b')
    for Y in [-1.72,-.85,0]:rod(arch(i,Y),arch(i+1,Y),.031,'dark')
    if i%4==0:rod(arch(i,0),arch(i,-1.72),.024,'dark')
   block(v+1.04,-1.72,3,3.16,.06,.055,'dark')
   for sx in (v-.39,v+2.42):
    pipe([(sx,-1.49,.02),(sx,-1.49,3.05)],.057,'steel')
    pipe([(sx,-2.64,.04),(sx,-2.64,.88),(sx,-.32,1.12)],.038,'steel')
   window(v+.71,-.25,.25,1.25,2.55,'d','steel')
   for q in range(3):block(v+.64,-.52-q*.34,0,2.42,.64,.31-.091*q,'concrete')
  u=v+2.78
  if j==4:break
 block((u+W*.5)/2,.023,.94,W*.5-u,.27,2.6,'98765f',8)
 for x in [-W/2,W/2]:
  pipe([(x,.14,4.99),(x,-.27,4.86),(x,-.27,.49),(x,-.5,.18)],.095,'56463b')
  for az in [.76,2.4,4.36]:pipe([(x,-.27,az),(x,-.27,az+.066)],.109,'steel')
def clip(poly,axis,t,direction):
 out=[]
 for a,b in zip(poly[-1:]+poly[:-1],poly):
  u=(a[axis]-t)*direction;v=(b[axis]-t)*direction
  if (u>=0)!=(v>=0):
   out.append(tuple(a[j]+(b[j]-a[j])*u/(u-v) for j in range(3)))
  if v>=0:out.append(b)
 return out
# Joinery family, finish, bar width (mm) and projection of the drip edge (cm).
# Estimated construction details based on the individual elevation and wall finish.
joinery={
 '1':('board','846449',86,14),'1А':('board','745544',79,12),'1Б':('cap','694f43',73,19),
 '2':('log','ad895f',103,17),'2Б':('fold','d8d6ca',51,12),'3':('fold','bbae8e',64,16),
 '4':('cap','dedacf',83,15),'5':('brick','784738',68,16),'6':('brick','a87559',84,14),
 '7':('cap','f0e4c9',67,17),'8':('fold','c6bda8',54,12),'9':('board','806c58',80,15),
 '10':('fold','d9d4c6',59,14),'11':('log','d6d4c7',97,19),'12':('cap','786151',77,16),
 '13':('board','775239',82,11),'13А':('cap','c99c68',63,17),'13Б':('board','635042',76,10),
 '14':('fold','b1aa9c',47,11),'14Б':('fold','578e89',52,16),'15':('fold','a9aba3',41,13),
 '15А':('log','7b6250',94,17),'15Б':('cap','637d5a',72,14),'15В':('cap','c1cbd2',81,18),
 '15Г':('brick','8b4e39',79,16),'15Д':('fold','e2ded1',54,14),'15Е':('fold','d7cdb5',59,11),
 '16':('log','806752',86,13),'16А':('log','886145',90,16),'16Б':('board','806953',88,17),
 '16В':('board','ada188',83,11),'16Г':('brick','89422d',81,14),'16Д':('board','956844',77,16),
 '16Е':('cap','bdb09d',71,13),'17':('store','65564e',65,24),'18':('fold','746754',33,11),
 '20':('fold','9c9076',54,12),'21':('frame','846a4e',76,15),'22':('fold','d6d2c8',45,15),
 '24':('board','5a5043',58,13),'26':('cap','dad8ca',78,14),'28':('log','976f4d',98,17),
 '30':('brick','9b725a',76,18),'32':('brick','b98763',69,14),'34':('cap','537692',83,16),
 '35':('shop','78614f',72,14),'36':('board','728697',94,16),'36А':('board','907256',90,14)}
assert set(joinery)=={q[0] for q in doors}
finished=set()
def detail_front():
 family,paint,mm,cm=joinery[n]
 t=mm*.001;lip=cm*.01
 first=len(faces)
 # The front of a folded flashing has a return and two end dams.
 for y,l,r,b,h in openings:
  if y>1.16 or b<.6 or h-b<.62 or r-l<.51:continue
  C=(l+r)/2;W=r-l
  if family in ('board','cap','log'):
   for side,u in [(-1,l),(1,r)]:
    block(u+side*t*.52,y-.086,b-.056,t,.067,h-b+.112,paint,9)
    block(u+side*t*.9,y-.127,b-.029,.017,.024,h-b+.047,'504239')
   block(C,y-.102,h+.019,W+3*t,.089,t,paint,9)
   if family=='cap':
    block(C,y-.137,h+t+.016,W+4*t,.169,.035,'b5afa2')
   if family=='log':
    for u in (l-t*.63,r+t*.63):block(u,y-.124,h-.126,t+.039,.088,.166,paint,9)
  if family=='brick':
   # Soldier course set proud of the running bond.
   count=round((W+.23)/.132)
   for i in range(count):
    u=l-.115+(i+.5)*(W+.23)/count
    face([(u-.06,y-.059,h+.026),(u+.06,y-.059,h+.026),(u+.06,y-.059,h+.201),(u-.06,y-.059,h+.201)],paint if i%4 else '794937')
  if family=='fold':
   for u in (l-t*.51,r+t*.51):block(u,y-.041,b-.05,t,.074,h-b+.104,paint)
   block(C,y-.047,h+.04,W+2*t,.104,.029,paint)
  if family not in ('frame','store'):
   block(C,y-lip*.54,b-.067,W+.14,lip+.067,.027,'aca99e')
   block(C,y-lip-.031,b-.086,W+.14,.023,.042,'726c60')
   for u in (l-.054,r+.054):block(u,y-lip*.5,b-.052,.021,lip+.062,.052,'bdbbb2')
 if n=='13Б':
  for sign in (-1,1):
   for j in range(3):
    u=6.39+sign*(.39+j*.682)
    block(u,-2.433,.09,.028,.041,2.25,'666464')
   for v in (.23,2.13):
    block(6.39+sign*2.236,-2.48,v,.068,.081,.217,'3c3934')
  block(6.39,-2.459,.762,.403,.068,.058,'4a4b49')
  block(6.39,-2.511,.688,.079,.062,.141,'373430')
 if family=='store':
  for j in range(13):
   u=-width/2+(j+.5)*width/13
   block(u,-.108,4.964,width/13-.019,.206,.066,'98938a')
   block(u-width/26,-.124,4.81,.041,.19,.228,'50483b')
 if family=='frame':
  for j in range(1,round(width/1.26),2):
   u=-width/2+width*j/round(width/1.26)
   for b in (1.32,3.53,5.93):block(u,-.51,b-.067,.107,.101,.142,'595654')
   rod((u,-.489,3.53),(u+1.23,-.489,5.93),.026,'73583b')
 if family=='shop':
  for j in range(8):
   for u in (11,16.7):block(u,-.227,.29+j*.37,.365,.071,.087,'292b2e')
  for u in (13.66,14.04):block(u,-.27,1.31,.048,.119,.351,'steel')
 if n=='18':
  # Narrow horizontal laps under the two slopes, clipped clear of both windows.
  for j in range(18):
   z=3.62+j*.207
   a=-7.76+(z-3.42)*.68 if z<5.96 else -6.03+(z-5.96)*1.76
   v=1.24-(z-3.42)*.72 if z<6.12 else -.704-(z-6.12)*1.99
   spans=[(a,v)] if not 3.92<z<5.94 else [(a,-6.18),(-4.32,-2.75),(-.89,v)]
   for l,r in spans:
    if r>l:face([(l,.5,z),(r,.5,z),(r,.474,z+.026),(l,.474,z+.026)],'b3a176')
  rod((-7.09,.42,4.47),(-7.09,.42,4.96),.012,'dark')
  block(-7.09,.387,4.47,.063,.078,.099,'dark')
  block(-.9,.441,2.617,1.37,.132,.066,'372a25')
 if n=='22':
  for u in (-2.69,.06):block(u,-.046,3.42,.068,.102,1.96,'d3cec2')
  for u in (-1.52,-1.06):block(u,-.301,6.04,.046,.09,.612,'886549')
  block(-1.29,-.318,5.997,.563,.132,.075,'80644e')
 if n=='24':
  rod((4.67,-.13,4.66),(5.09,-.13,5.32),.053,'685141')
  block(4.88,-.124,5.32,.68,.193,.068,'594639')
  for j in range(10):
   u=.16+j*.438
   for k in range(4):
    def pt(i):return (u+.1095*i,-.126,3.41-.117*math.sin(math.pi*i/4))
    rod(pt(k),pt(k+1),.01,'514941')
 if n=='20':
  for u in [-3.24,-.72,1.8]:
   for z in [1.96,3.61,5.29]:block(u,-.843,z-.048,.12,.074,.096,'4c4a46')
  for j in (0,1):
   a=-3.24+j*2.52
   rod((a,-.837,3.63),(a+2.52,-.837,5.27),.019,'464549')
   rod((a,-.837,5.27),(a+2.52,-.837,3.63),.019,'464549')
 if n=='26':
  for i in range(8):
   u=-5.4+1.46*i
   block(u,-.372,3.224,.043,.039,.693,'385348')
 assert len(faces)>first,(n,'missing elevation')
 finished.add(n)

def cut_openings():
 # Subtract rectangular openings from each coplanar cladding polygon.
 old=[([verts[i] for i in f],m) for f,m in zip(faces,parts)]
 faces.clear();verts.clear();parts.clear()
 for poly,m in old:
  polys=[poly]
  if m['kind'] in (7,8,9):
   for normal,cuts in [(0,sideOpenings),(1,openings)]:
    y=poly[0][normal]
    if not all(abs(p[normal]-y)<.0001 for p in poly):continue
    u=1-normal
    for cy,l,r,b,t in cuts:
     if abs(cy-y)>.006:continue
     nextpolys=[]
     for pp in polys:
      if max(p[u] for p in pp)<=l or min(p[u] for p in pp)>=r or max(p[2] for p in pp)<=b or min(p[2] for p in pp)>=t:
       nextpolys.append(pp);continue
      for axis,edge,side in [(u,l,1),(u,r,-1),(2,b,1),(2,t,-1)]:
       outside=clip(pp,axis,edge,-side)
       if len(outside)>2:nextpolys.append(outside)
       pp=clip(pp,axis,edge,side)
       if len(pp)<3:break
     polys=nextpolys
  for pp in polys:
   clean=[]
   for pt in pp:
    if not clean or (Vector(pt)-Vector(clean[-1])).length>.0001:clean.append(pt)
   if len(clean)>2:face(clean,m['color'],m['kind'])
def pipe(points,r,c,sides=8):
 # Connected rings at the elbow bisectors keep the bends closed.
 pts=list(map(Vector,points));loops=[]
 for i,p in enumerate(pts):
  v=(pts[min(i+1,len(pts)-1)]-p).normalized()+(p-pts[max(i-1,0)]).normalized()
  v.normalize()
  if not loops:
   x=v.orthogonal().normalized()
  else:x=(x-v*v.dot(x)).normalized()
  y=v.cross(x)
  loops.append([p+r*(math.cos(j*2*math.pi/sides)*x+math.sin(j*2*math.pi/sides)*y) for j in range(sides)])
 for a,b in zip(loops,loops[1:]):
  for j in range(sides):face([a[j-1],a[j],b[j],b[j-1]],c)
 face(loops[-1],'dark')
def gutter(x,y,w,d,e,style,rc):
 if style=='flat':return
 metal='b7b6ac' if rc in ['green','blue','tin'] else '6b5046' if rc in ['wine','brown'] else '777776'
 if n in ['18','30','34','10','22']:metal='5b4741' if n=='18' else 'bfc2bd'
 for side in (-1,1):
  a=x+side*(w/2+.29);z=e-.245
  if style=='cross':
   if side==1:continue
   start=(a,y-.53,z+.13);end=(x+w/2+.29,y-.53,z+.17)
  else:start=(a,y-.56,z);end=(a,y+d+.4,z+.08)
  pipe([start,end],.099,metal)
  for j in range(1,round((Vector(end)-Vector(start)).length/1.45)):
   p=Vector(start).lerp(Vector(end),j*1.45/(Vector(end)-Vector(start)).length)
   block(p.x,p.y,p.z-.114,.055 if style=='cross' else .2,.2 if style=='cross' else .055,.047,metal)
def glazing(x,y,z,w,h,style,trim,outside=0):
 # Local normal points into the room. Glazing is one plane 14 cm behind siding.
 global glassCount
 if outside:
  sideOpenings.append((x,y-w/2,y+w/2,z,z+h))
 else:openings.append((y,x-w/2,x+w/2,z,z+h))
 def P(u,d,v):
  return (x-outside*d,y+u,z+v) if outside else (x+u,y+d,z+v)
 def plane(l,r,lo,hi,d,col,k=4):
  face([P(l,d,lo),P(r,d,lo),P(r,d,hi),P(l,d,hi)],col,k)
 def jamb(a,b,c,d,paint):
  face([P(*a),P(*b),P(*c),P(*d)],paint)
 L=-w/2;R=w/2;r=.14
 for a in [L,R]:
  jamb((a,0,0),(a,r,0),(a,r,h),(a,0,h),'968a7e')
 for v in [0,h]:
  jamb((L,0,v),(R,0,v),(R,r,v),(L,r,v),'6b6156')
 # The frame, narrow rubber seal, and muntins all stay inside the cut.
 bars=[] if style in ('s','v','fixed') or w<=.67 else ([-.167*w,.167*w] if w>1.55 and style not in ['pair','pairT'] else [0.])
 if n=='18' and not outside:bars=[-.108*w]
 if n=='24' and not outside and z>3.7:bars=[-.077*w] if w<1.6 else [-.147*w,.07*w,.275*w]
 transom=style in ('t','T','W','pairT')
 splits=[]
 for j,(l,t) in enumerate(zip([L]+[a+.015 for a in bars],[a-.015 for a in bars]+[R])):
  cross=.65 if transom else 0
  if n=='18':cross=.51 if z<3 and j==1 else 0
  if n=='24' and z>3.7:cross=.69 if (w<1.6 and j==0 or w>1.6 and j==1) else 0
  if cross:splits.append((l,t,h*cross))
  for lo,hi in ([(0,h*cross+.01),(h*cross+.034,h)] if cross else [(0,h)]):
   plane(l,t,lo,hi,r,'glass',10)
 glassCount+=1
 def rail(l,t,b,u):
  plane(l-.011,t+.011,b,u,.116,'3c3a36')
  plane(l,t,b,u,.081,trim)
  for a in [l,t]:jamb((a,.081,b),(a,.117,b),(a,.117,u),(a,.081,u),'857e71')
 for a in [L,R-.061]:rail(a,a+.061,0,h)
 for b in [0,h-.069]:
  plane(L+.06,R-.06,b,b+.069,.07,trim)
 for a in bars:rail(a-.025,a+.025,.063,h-.063)
 for l,t,v in splits:plane(l,t,v,v+.045,.061,trim)
 if outside==0 and w>.85:
  if n in ('18','22','24','7','16Г','4','16А','28','30') and bars:
   # Turn handle, mounting plate and hinge caps on the casement.
   t=bars[-1]+.014
   block(x+t,y+.063,z+h*.47,.041,.039,.127,'b5afa4')
   block(x+t,y+.027,z+h*.47,.023,.052,.086,'dfdcd2')
   for dz in [.126,h-.211]:block(x+R-.034,y+.054,z+dz,.032,.054,.084,'bdb8ae')
  # Narrow external flashing, not a deep shelf.
  jamb((L-.023,-.038,-.012),(R+.023,-.038,-.012),(R+.023,.074,.009),(L-.023,.074,.009),'tin')
  plane(L-.023,R+.023,-.031,-.012,-.038,'928b80')
  if ext=='trim' or n in ['18','7','24','11']:
   plane(L-.041,R+.041,h,h+.047,-.014,trim)
   for a in [L-.04,R]:plane(a,a+.04,0,h,-.014,trim)
def rear_glass(x,y,z,w,h):
 # Mirror the inset inward from the rear wall, preserving the opening.
 start=len(verts)
 glazing(x,y,z,w,h,'w','bfb8a5')
 for i in range(start,len(verts)):
  X,Y,H=verts[i]
  verts[i]=(X,2*y-Y,H)
def reveal(x,y,z,w,h,style,trim):
 if style!='d':
  glazing(x,y,z,w,h,style,trim)
  return
 openings.append((y,x-w/2,x+w/2,z,z+h))
 for a in [x-w/2,x+w/2]:block(a,y+.074,z,.072,.178,h,'62564a')
 block(x,y+.077,z+h-.042,w,.18,.069,trim)
 block(x,y+.191,z,w-.025,.082,h,'482926')
 for v in [.22,1.115]:block(x,y+.124,z+v,w*.78,.041,.77,'593831')
 block(x+w*.33,y+.06,z+.95,.17,.123,.048,'tin')
def cladding_ribs(x,y,w,e,c):
 for j in range(1,int((e-.35)/.217)):
  v=.36+j*.217
  spans=[(x-w*.5,x+w*.5)]
  for cy,l,r,b,t in openings:
   if abs(y-cy)>.006 or not b-.11<v<t+.08:continue
   spans=[(a,b) for A,B in spans for a,b in [(A,min(B,l-.065)),(max(A,r+.065),B)] if b-a>.015]
  for a,b in spans:
   face([(a,y,v),(a,y-.024,v+.029),(b,y-.024,v+.029),(b,y,v)],c)
def mansard():
 global ext
 ext='mansard'
 # Two offset wings, each with a closed roof, its own rainwater run and flashing.
 front=.5;right=1.30;L=-7.8;end=7.52;back=14.75
 e=3.56;c='cab887';rc='473838'
 block(-3.25,7.625,-.08,9.1,14.25,.44,'concrete')
 block(-3.25,7.625,.36,9.1,14.25,e-.36,c,7)
 ridge=[(L-.25,3.44),(-6.31,5.98),(-3.43,7.54),(-.62,6.12),(right+.25,3.44)]
 for (u,H),(v,T) in zip(ridge,ridge[1:]):
  for Y in [front,back]:
   face([(u,Y,3.42),(v,Y,3.42),(v,Y,T),(u,Y,H)],c,7)
  roofpanel(u,v,H,T,-.11,back+.4,rc)
  festive(u,v,H,T,-.11)
  rod((u,-.11,H),(v,-.11,T),.073,'dark')
  rod((u,.04,H-.13),(v,.04,T-.13),.06,rc)
 festive(1.42,7.77,3.54,3.54,.56)
 wing=1.14
 block((right+end)/2,(wing+back)/2,-.08,end-right,back-wing,.44,'concrete')
 block((right+end)/2,(wing+back)/2,.36,end-right,back-wing,e-.36,'af976d',7)
 for a,A,b,B in [(.57,3.5,2.4,5.6),(2.4,5.6,4.76,6.13),(4.76,6.13,10.5,6.13),(10.5,6.13,15.2,3.5)]:
  face([(right-1.6,a,A),(end+.32,a,A),(end+.32,b,B),(right-1.6,b,B)],rc,3)
  face([(end,a,3.48),(end,b,3.48),(end,b,B),(end,a,A)],'b39a70',7)
  rod((end+.32,a,A),(end+.32,b,B),.081,'dark')
  for j in range(1,36):
   X0=right-.15+j*.189
   rod((X0,a,A+.017),(X0,b,B+.017),.014,'574440')
 for x,z,w,h in [(-5.25,4.04,1.61,1.77),(-1.82,4.04,1.61,1.77),(2.12,1.11,1.36,1.59),(5.38,1.11,1.36,1.59)]:
  reveal(x,front if x<0 else wing,z,w,h,'w' if x<0 else 't','d6ceba')
  for side in [-1,1]:block(x+side*(w/2+.054),(front if x<0 else wing)-.021,z-.06,.063,.046,h+.12,'635548')
  block(x,(front if x<0 else wing)-.026,z+h+.033,w+.17,.06,.062,'635548')
  block(x,(front if x<0 else wing)-.033,z-.064,w+.19,.098,.048,'e0d9c8')
 reveal(-.9,front,.28,1.29,2.34,'d','dark')
 for a in [-4.26,-2.76]:
  block(a,.472,6.17,.19,.076,.175,'dark')
  for j in range(3):block(a,.425,6.2+j*.042,.177,.024,.014,'steel')
 # Continuous siding between the loft windows.
 cladding_ribs(-3.25,front,9.1,e,c);cladding_ribs(4.41,wing,6.22,e,'af976d')
 block(-3.48,.473,.36,.069,.084,7.065,'e2d4b8')
 block(-7.09,.397,1.51,.343,.215,.465,'676260')
 block(-7.09,.274,1.55,.305,.04,.388,'999790')
 block(-7.09,.248,1.807,.18,.018,.068,'dark')
 rod((-7.09,.399,1.97),(-7.09,.399,4.52),.019,'dark')
 gutter(-3.25,front,9.1,14.25,e,'barn',rc)
 gutter(4.41,wing,6.22,13.61,e,'cross',rc)
 pipe([(1.35,.04,3.43),(1.35,.04,3.15),(1.35,.436,2.83),(1.35,.436,.41),(1.35,.14,.13)],.071,rc)
 for z in [.63,1.75,2.71]:
  block(1.35,.436,z,.16,.164,.036,'5c4740')
 for u in [-7.8,1.3,7.52]:
  block(u,front if u<2 else wing,.35,.092,.11,3.14,'9f895f')
def roofpanel(a,b,A,B,y,Y,col):
 # Solid roof edges with a visible underside and standing seams
 face([(a,y,A),(b,y,B),(b,Y,B),(a,Y,A)],col,3)
 face([(a,y,A-.125),(b,y,B-.125),(b,Y,B-.125),(a,Y,A-.125)],'463831')
 for v in [y,Y]:face([(a,v,A),(b,v,B),(b,v,B-.125),(a,v,A-.125)],col)
 for j in range(1,int((Y-y)/.67)):
  v=y+.67*j
  face([(a,v,A),(b,v,B),(b,v+.041,B+.036),(a,v+.041,A+.036)],col)
# Street-facing garage inventory. Street axis, width, header, wall finish and gate.
# Locations are estimates from the visible frontage, not surveyed parcel boundaries.
garages={
 '34':[(-286.1,4.35,'gable','white','dedbd4','rolling')],
 '30':[(-239.9,4.6,'raw','8f826e','848485','split')],
 '10':[(170.45,4.37,'flat','brick','5e3a32','rolling')],
 '8':[(183.35,5.75,'slope','wheat','34333a','wicket')],
 '7':[(201.72,4.65,'flat','brick','503533','split')],
 '16Е':[(-54.94,4.78,'flat','old','583627','split')],
 '6':[(206.06,4.38,'slope','brick','262529','split')],
 '4':[(220.88,4.49,'raw','514e48','383634','rolling'),(225.25,4.25,'gable','brick','355673','split')],
 '2Б':[(266.1,4.58,'gable','ivory','683434','rolling')],
 '16Г':[(-16.15,4.06,'gable','brick','432e28','rolling')],
 '15Е':[(-54.6,4.56,'flat','d3c8b7','2b2729','split')],
 '13Б':[(98.8,4.6,'slope','old','8b918e','wicket')],
 '9':[(166.15,3.98,'flat','old','787e77','split')],
 '15Б':[(31.6,3.8,'flat','b5a796','416b53','split'),(37.8,8.6,'flat','b5a796','214e3c','split'),(45.1,6,'flat','b5a796','2e6552','split'),(50.5,4.8,'flat','b5a796','285948','split')]}
frontages=[]
def garage(z,w,style,wallc,gate,kind):
 # Setbacks, clear opening, wall height and door height differ by bay.
 setback,opening,e,H,shift={
 '34':(.13,3.04,3.22,2.52,-.14),'30':(.43,3.18,2.83,2.41,.03),
 '10':(.21,3.03,3.14,2.23,-.14),'8':(.47,3.51,2.86,2.39,-.27),
 '7':(.16,3.47,2.88,2.29,.17),'6':(.27,3.33,2.89,2.32,0),
 '4':(.11,2.91,2.68,2.15,.04),'2Б':(.28,3.02,2.81,2.14,-.07),
 '16Г':(.14,2.85,3.18,2.51,.1),'15Е':(.23,2.93,3.35,2.28,.03),
 '13Б':(.16,3.71,2.62,2.14,.11),'9':(.19,3.15,2.75,2.18,-.02),
 '15Б':(.07,3.24,2.73,2.3,.04),'16Е':(.31,3.63,2.81,2.37,0)
 }[n]
 if n=='15Б':
  opening,e,H,shift,setback={31.6:(3.08,2.38,2.12,0,.23),37.8:(3.64,2.94,2.59,1.01,.08),45.1:(3.48,2.94,2.8,-.25,.08),50.5:(3.08,2.94,2.65,0,.08)}[z]
 frontages.append([int(s<0),z,w,n,setback])
 y=(8.1 if s>0 else 10.4)+setback-offset
 x=s*(z-Z);d=min(6.6,max(2.4,-y+2.6))
 lots[s].append([(offset+y+v,z+u,0) for v,u in [(0,-w/2),(0,w/2),(d,w/2),(d,-w/2)]])
 if n=='4' and style=='raw':opening=3.41;H=2.44;e=2.84
 if n=='15Б' and z==37.8:
  block(x+3.03,y-.05,1.08,.57,.085,.89,'215143')
  block(x+3.04,y-.105,1.46,.57,.031,.034,'steel')
 trim='555251' if style!='gable' else 'afaaa0'
 wc=8 if wallc in ['brick','8f826e','514e48'] else 9 if wallc=='old' else 7
 centre=x+shift;L=centre-opening/2;R=centre+opening/2
 for l,r in [(x-w/2,L),(R,x+w/2)]:
  block((l+r)/2,y+d*.5,-.05,r-l,d,e+.05,wallc,wc)
 block(x,y+d-.08,0,w,.16,e,wallc,wc)
 block(x,y+d*.5,H,w,d,e-H,wallc,wc)
 for q in [L,R]:block(q,y+.081,.01,.088,.21,H,trim)
 block(centre,y+.014,H-.04,opening+.18,.155,.112,trim)
 block(centre,y+.31,.028,opening,.094,H-.024,'dark')
 # Recessed guides, sill angle and the turned lip above the opening.
 block(centre,y-.038,H+.078,opening+.247,.238,.033,'736f65')
 block(centre,y-.152,H+.043,opening+.247,.033,.052,'494844')
 block(centre,y+.023,.068,opening+.084,.185,.049,'47413a')
 for t in (-1,1):
  A=centre+t*(opening/2-.071)
  block(A,y+.064,.083,.045,.086,H-.13,'413b34')
  if kind=='rolling':
   for j in range(4):block(A,y+.011,.31+(H-.54)*j/3,.024,.021,.022,'aeaba4')
  else:
   for j in (.274,H-.456):
    for k in (.074,.193):block(A-t*k,y+.052,j,.027,.02,.031,'918679')
 if kind!='rolling':
  block(centre,y+.031,.787,.269,.046,.054,'443e37')
  block(centre+.016,y-.006,.731,.069,.038,.099,'7c7870')
 if kind=='rolling':
  rows={'16Г':15,'34':10,'10':12,'2Б':8}.get(n,11)
  for j in range(rows):
   block(centre,y+.207,.034+j*(H-.062)/rows,opening-.08,.085,(H-.062)/rows-.013,gate,17)
  block(centre,y+.139,.143,.32,.071,.047,'steel')
  block(centre,y+.126,.033,opening-.06,.029,.063,'dark')
 else:
  for t in [-1,1]:
   u=centre+t*opening*.25
   block(u,y+.185,.04,opening/2-.022,.11,H-.084,gate,2 if n in ('6','7','16Е') else 17)
   for v in [.053,H-.106]:block(u,y+.114,v,opening*.5-.042,.048,.045,trim)
   for j in [.22,H-.51]:
    A=centre+t*(opening*.5-.081)
    pipe([(A,y+.06,j),(A,y+.06,j+.19)],.037,'dark')
    block(A-t*.115,y+.077,j+.054,.271,.034,.064,'steel')
   pipe([(centre+.082*t,y+.104,.94),(centre+.082*t,y+.015,.99),(centre+.082*t,y+.015,1.2),(centre+.082*t,y+.104,1.24)],.017,'steel')
   if n in ['15Б','16Е','4','13Б']:
    block(u,y+.091,H*.47,opening*.5-.049,.039,.037,gate)
    for v in [.19,H*.47+.12]:block(u,y+.112,v,.032,.04,H*.37,gate)
  block(centre,y+.091,.03,.049,.048,H-.064,trim)
  if kind=='wicket':
   block(centre-.69,y+.059,.063,1.07,.062,2.06,trim)
   block(centre-.69,y+.019,.104,.986,.051,1.96,gate)
   block(centre-.34,y-.029,1.03,.128,.09,.04,'tin')
 if n in ['15Е','16Е']:
  block(x,y-.05,H+.09,w,.17,e-H-.09,'644736',9)
  for t in [-1,1]:rod((x+t*w*.41,y-.08,H+.14),(x+t*w*.41,y-.58,e-.06),.033,'dark')
 if n=='30':
  for j in range(5):block(x-w*.5-.05,y-.12,j*.51,.32,.18,.21,'766959',8)
 if n=='4':
  # The two bays share an asymmetric ridge instead of two gables.
  a=x-w/2; b=x+w/2
  A,B=(2.84,3.54) if style=='raw' else (3.54,2.68)
  face([(a,y,min(A,B)-.02),(b,y,min(A,B)-.02),(b,y,B),(a,y,A)],wallc,wc)
  roofpanel(a,b,A,B,y-.34,y+d,'steel')
  rod((a,y-.343,A),(b,y-.343,B),.062,'dark')
 elif n=='6':
  top=e+.86 if n=='4' else e+.48
  high=x+(.32*w if style=='raw' else -.41*w)
  for A in [x-w*.5-.09,x+w*.5+.09]:
   face([(A,y,e),(high,y,e),(high,y,top)],wallc,wc)
   roofpanel(A,high,e,top,y-.29,y+d,'steel')
   rod((A,y-.29,e),(high,y-.29,top),.043,'dark')
 elif style=='gable':
  roof(x,y,w,d,e,e+(.46 if n=='16Г' else 1.15 if n=='2Б' else .83),'gable','blue' if n=='34' else 'coal' if n=='16Г' else 'tin',wallc)
 elif style=='slope':
  face([(x-w/2,y,e),(x+w/2,y,e),(x+w/2,y,e+1.86)],wallc,wc)
  roofpanel(x-w/2-.2,x+w/2+.24,e,e+1.89,y-.25,y+d,'coal')
  rod((x-w/2-.2,y-.26,e),(x+w/2+.24,y-.26,e+1.89),.061,'dark')
 else:
  block(x,y+d*.5,e,w+.31,d+.47,.14,'green' if n=='15Б' else 'tin',3)
  if n=='15Б':
   block(x,y-.05,e,w,.19,1.04,'203f32')
   for j in range(round(w/.13)):
    u=x-w/2+.065+j*.13
    block(u,y-.158,e,.119,.052,1.04,'244936' if j%4 else '264531')
   for h0 in (e,e+1.01):block(x,y-.164,h0,w,.11,.092,'826337')
   block(x,y+d*.5,e+1.104,w,d+.42,.091,'coal',3)
  if style=='raw' and n=='30':
   for i in range(7):
    block(x-w*.5+.115+i*.29,y+.12,e+.11,.27,.25,.15,'8e8477',8)
   pipe([(x+w/2,y-.2,3.08),(x+w/2+.24,y-.2,2.99),(x+w/2+.69,y-.07,.15)],.063,'tin')
 block(x,y-.25,.005,w,.74,.089,'concrete')
def frame_building(w,d,e,stage):
 # Open bays, independent slab edges, visible inner beams and temporary diagonal braces.
 count=3 if stage=='shell' else 8
 for height in (.08,e*.485,e-.23):
  block(0,d/2,height,w,d,.22,'9a9589')
 for j in range(count+1):
  a=(j/count-.5)*(w-.32)
  for y in [.17,d*.49,d-.17]:
   block(a,y,.04,.32,.32,e,'a29782')
 for side in (-1,1):
  X=side*(w*.5-.16)
  for j in range(1,5):block(X,d*j/5,0,.31,.32,e,'concrete')
  for y in [0,d]:
   for k in range(count):
    x=w*((k+.5)/count-.5);span=w/count
    if stage=='shell':
     block(x,y,5.99,span,.17,1.07,'c9b48c',9)
     block(x,y,3.55,span,.17,.56,'c9b48c',9)
     for b in (-1,1):block(x+span*.387*b,y,4.1,.225*span,.17,1.9,'c9b48c',9)
    else:
     for z in [.26,3.74]:block(x,y,z,span,.18,2.46,'393b3e')
    block(x,y,2.99,span,.224,.47,'67564a')
  block(X,d*.5,3.11,.25,d,.39,'steel')
  if stage=='shell':
   block(X,d*.5,6.12,.278,d,.91,'baa783',9)
   for j in range(18):block(X+side*.151,(j+.5)*d/18,6.1,.059,.074,.96,'554c40')
   for j in range(4):block(X+side*.215,(j+.5)*d/4,.01,.063,.071,6.58,'525565')
  else:
   for j in range(5):block(X,(j+.5)*d/5,3.55,.24,d/5-.48,2.65,'steel')
  if stage=='form':
   for j in range(7):block(X,(j+.5)*d/7,.12,.19,d/7-.1,3.05,'steel')
 for j in range(1+round(w/1.26)):
  a=-w*.5+w*j/round(w/1.26)
  block(a,-.42,0,.082,.084,e+.14,'pine')
  if stage=='form' and j%2==0:
   rod((a,-2.14,.12),(a+.32,-.44,4.62),.057,'pine')
   rod((a,-1.44,.05),(a+1.51,-.42,2.9),.041,'ochre')
 for z in [1.32,3.53,5.93,e-.28]:block(0,-.441,z,w+.6,.116,.093,'pine')
 if stage=='form':block(0,d*.5,e,w+.3,d+.47,.18,'coal',3)
def stove(x,y,h,style):
 if style=='brick':
  block(x,y,h-2.4,.51,.68,3.12,'brick',8)
  for v in [.35,.58]:block(x,y,h+v,.62,.77,.1,'a05d43',8)
  block(x,y,h+.72,.72,.84,.09,'coal')
  for a in [-.21,.21]:block(x+a,y,h+.8,.036,.13,.26,'steel')
  block(x,y,h+1.06,.87,.94,.055,'steel')
 else:
  pipe([(x,y,h-2.48),(x,y,h+.98)],.123,'707574')
  for z in [.34,.83]:pipe([(x,y,h+z),(x,y,h+z+.054)],.146,'dark')
  for j in range(10):
   a=j*math.pi/5;b=(j+1)*math.pi/5
   face([(x+.244*math.cos(a),y+.244*math.sin(a),h+1.05),(x+.244*math.cos(b),y+.244*math.sin(b),h+1.05),(x,y,h+1.204)],'steel')
def worksite():
 global s,offset,Z,width,depth,verts,faces,parts
 s=1;Z=299.5;offset=12.4;width=10.4;depth=12.5
 frame_building(width,depth,7.23,'shell')

def make():
 global clad,ext
 typ,e,h,clad,rc,lower,upper,ext=models[n]
 wing=ext in ['garageL','garageR','shedL','shedR','redwing','shop']
 # Separate measured frontage from the main roof span. Joined garages
 # must not subtract a full wing again from a narrow house.
 aw=min(5.15,width*.34) if wing else 0
 aw={'1':1.26,'1А':2.85,'2':6.2,'5':1.65,'8':7.62,'9':0,'10':2.36,'13':2.35,'13Б':7.86,'15Г':1.59,'15Е':0,'16Г':3.88,'16Д':0,'36А':0}.get(n,aw)
 sign=-1 if ext.endswith('L') else 1
 w=width-aw;x=-sign*aw/2;d=depth
 if n=='16Б':w=10.6;x=-1.38
 if n in ['30','22','26','28','34','14Б','15А','16А','1Б','7','11','24','32','35']:
  w,x={'30':(10.27,-1.92),'22':(11.9,-1.29),'26':(12.28,.46),'28':(10.51,.59),'34':(10.27,-1.02),'14Б':(11.97,.2),'15А':(10.34,.74),'16А':(9.36,.41),'1Б':(11.62,.42),'7':(9.71,-.06),'11':(9.45,-.4),'24':(10.4,-.54),'32':(10.1,.13),'35':(16.7,-.4)}[n]
 base='white' if n=='34' else {'brick':'brick','white':'white','redwing':'brick','sky':'sky'}.get(ext,clad)
 if n=='24':base='bbb3a0'
 k=8 if base in ['brick','masonry'] or n=='16Г' else 9 if base in ['old','pine','log'] or n in ('16','16Б') else 7
 block(x,d/2,-.12,w+.12,d+.12,.54,'concrete')
 block(x,d/2,.42,w,d,e-.42,base,k)
 roof(x,0,w,d,e,h,typ,rc,clad)
 if n not in ['24','26']:gutter(x,0,w,d,e,typ,rc)
 if n=='26':
  block(x,-.147,e-.22,w+.28,.34,.86,'30695e',9)
  block(x,-.17,e+.63,w+.36,.401,.071,'26423e')
  for j in range(32):block(x-w*.5+w*j/31,-.325,e-.22,.028,.032,.827,'385b53')
  for a,t,W in [(-.363,'w',1.43),(-.094,'w',1.45),(.106,'d',.94),(.244,'w',1.31),(.426,'d',.92)]:
   window(x+a*w,0,.33 if t=='d' else 1.07,W,2.38 if t=='d' else 1.64,t,'trim')
 elif n=='20':
  for j in [-2.49,.07,2.61]:glazing(x+j,0,1.21,.86,.65,'fixed','49382b')
 elif n=='22':
  for j in [-.304,0,.304]:
   glazing(x+w*j,0,3.54,1.48,1.59,'w','e1dfd1')
   block(x+w*j,-.08,3.5,1.66,.25,.081,'trim')
   for u in [-.812,.812]:block(x+w*j+u,-.05,3.51,.093,.132,1.69,'e2dece')
   block(x+w*j,-.057,5.17,1.73,.14,.089,'dedcca')
 elif n=='16Г':
  for j,W in [(-.329,1.02),(-.109,.99),(.203,2.52)]:
   glazing(x+w*j,0,1.07,W,1.63,'w' if W<2 else 'W','e0dcd2')
   block(x+w*j,-.046,2.76,W+.31,.11,.14,'74362b',8)
  for a in [-.44,-.218,-.006,.418]:block(x+w*a,-.048,.37,.14,.12,2.73,'88402e',8)
  block(x,-.041,3.04,w,.131,.112,'71312a')
 else:row(lower,x,w,0,.32)
 if n=='16':
  for t in [-1,1]:
   for i in range(6):
    Y=.48+i*.48
    block(x+t*(w*.5-.19),-.081,Y,.33,.13,.177,'493529',9)
  # Recessed loft opening, chamfered timber surround and narrow balustrade.
  glazing(x,0,3.58,1.73,1.63,'fixed','51453b')
  block(x,-.024,3.59,1.64,.048,1.55,'211e1a')
  block(x,-.297,3.47,2.01,.71,.12,'504537')
  for j in range(10):block(x-.86+j*.191,-.602,3.55,.043,.053,.71,'86735d')
  for y in (3.59,4.27):block(x,-.603,y,1.89,.089,.059,'735d48')
  for sign0 in [-1,1]:
   u=x+sign0*.93
   block(u,-.064,3.53,.125,.11,1.4,'918572')
   rod((u,-.069,4.93),(x+sign0*.64,-.069,5.27),.083,'918572')
   rod((u,-.6,4.29),(u,0,4.29),.033,'776451')
  block(x,-.072,5.24,1.37,.115,.118,'938775')
  for j in range(7):
   for a in [-1,1]:
    rod((x+a*(.99+.12*j),-.107,3.64),(x+a*(1.46+.12*j),-.107,4.47),.019,'756859')
  for j in range(-18,19):
   u=j*.243
   if abs(u)<1.07:continue
   top=h-.16-abs(u)*2*(h-e)/w
   if top>e:rod((x+u,-.06,e),(x+u+.15,-.06,top),.026,'756857')
  # White dish mounted between side porch and window.
  for j in range(20):
   def edge(t):return (x-3.23+.251*math.cos(t),-.39+.14*math.cos(t),1.87+.34*math.sin(t))
   face([(x-3.23,-.33,1.87),edge(j*math.pi/10),edge((j+1)*math.pi/10)],'cecabe')
  rod((x-3.23,-.33,1.87),(x-3.23,0,1.51),.031,'steel')
 if n not in ['35','13Б']:
  for a in [-.24,.24]:rear_glass(x+a*w,d,1.12,1.33,1.35)
 if upper and ext!='dormer' and n!='34':
  if n in elevations:
   for u,W,H,B,T in elevations[n]:
    trim='514339' if n in ['4','7','8','12','14','16Е','28','30','32'] else 'trim'
    window(x+w*u,0,B,W,H,T,trim)
    if n in ['4','7','8','12','14','15Б','16Е','28','30','32']:
     for side in (-1,1):block(x+w*u+side*(W/2+.033),-.016,B-.056,.067,.053,H+.112,trim)
     for top in [B-.062,B+H]:block(x+w*u,-.019,top,W+.133,.058,.068,trim)
  else:row(upper,x,w*(.57 if typ=='gable' else .7 if typ=='barn' else 1),0,e-.04 if e<4.6 else 3.64,True)
 # Plinth, water table flashing, vent grilles and varied gable construction.
 bias,lip,trim,finish=profiles[n]
 block(x,-.071,.406,w+.09,.167,.046,'tin' if trim in ['trim','white'] else 'steel')
 for j in [-1,1]:
  A=x+j*w*.366
  block(A,-.079,.156,.41,.061,.16,'dark')
  for l in range(3):block(A,-.123,.17+.048*l,.423,.04,.019,'steel')
 if n in ('1','13Б','16Д'):
  for j in range(-16,17):
   f=j/34
   height=(h-e)*(1-2*abs(f))-.26
   if height>.12:block(x+f*w,-.037,e,.038,.06,height,'68523c' if n=='1' else '594539')
 if typ!='cross':
  block(x,-.065,e-.08,w+.12,.14,.088,trim)
  if n in ['1','2','9','11','13','13А','13Б','15А','16','16А','16Е','24','28','36','36А']:
   for j in [-1,1]:
    for q in range(1,5):
     A=x+j*w*(.31+q*.029)
     block(A,-.058,e,.039,.096,(h-e)*(.95-2*(.31+q*.029)),finish)
  if h-e>2.91 and n in ['4','6','7','8','12','14','16Г','28']:
   block(x,-.04,h-.86,.404,.18,.267,trim)
   for v in range(4):block(x,-.142,h-.821+.058*v,.317,.036,.03,'dark')
 if n in ['16','16В','20','11','24','5','15А','9','2Б']:
  X=x+w*.39
  rod((X,1.21,e-.4),(X,1.21,h+1.17),.019,'steel')
  for z0,d0 in [(.75,.49),(.94,.35),(1.13,.22)]:block(X,1.21,h+z0,d0,.037,.036,'tin')
 if n in ['6','8','10','22','26','7','16Г','15Г']:
  block(x,-.204,e-.25,w+.3,.515,.092,rc,3)
  block(x,-.44,e-.33,w+.36,.079,.087,trim)
 if k==7:cladding_ribs(x,0,w,e,base)
 if ext=='dormer':
  # Deep shadow behind the fascia, with timber ends under the dormer.
  block(x,-.34,e-.18,w+.72,.21,.115,'675947')
  for i in range(18):block(x-w*.5+i*w/17,-.264,e-.29,.069,.51,.133,'715d49')
  # Inset timber attic opening above the three light windows.
  for u in [-1,1]:
   face([(x,-.21,h+.03),(x+u*1.39,-.21,e),(x,4.76,e+1.66)],'817f78',3)
   rod((x,-.21,h+.03),(x+u*1.39,-.21,e),.063,'tin')
  face([(x-1.39,-.2,e),(x+1.39,-.2,e),(x,-.2,h+.03)],'594739',9)
  block(x,-.239,e+.29,1.02,.064,1.04,'221e1c')
  for u in [-.55,.55]:block(x+u,-.28,e+.27,.066,.094,1.11,'573e2e')
  for a in [.27,1.37]:block(x,-.28,e+a,1.14,.092,.057,'644936')
 if n in ['30','32']:
  # arched garage lintel, masonry piers, projecting eaves
  for j in range(14):
   a=math.pi*j/14;b=math.pi*(j+1)/14
   rod((x+w*.21+.86*math.cos(a),-.19,2.33+.54*math.sin(a)),(x+w*.21+.86*math.cos(b),-.19,2.33+.54*math.sin(b)),.077,'dark')
  block(x,-.139,e-.07,w,.206,.149,'coal')
 if n in ['30','32','6','12','10','4','7','24','11','22','34','28','16','16А']:
  for a in [x-w*.49,x+w*.49]:block(a,-.12,.4,.148,.23,e-.48,'trim' if n not in ['28','16'] else 'old')
 if n in ['30','32']:fanlight(x,h-2.23,.86,.92,finish)
 for a in [-1,1]:
  side=x+a*w/2
  block(side,-.045,.4,.131,.15,e-.45,'trim' if base!='old' else 'old')
  block(side+a*.03,d-.04,.28,.13,.11,e-.33,'concrete')
  for j in range(max(2,round(d/4))):
   y=2.1+j*3.7
   if y>d-.7:continue
   if n=='16Б' and a==1 and y<9:continue
   if j==0 and (n,a) in [('16Г',-1),('34',1)]:continue
   if wing and n not in garages and a==sign and y<d*.74:continue
   glazing(side,y,1.09,1.48,1.5,'w',trim,a)
 if wing and n not in garages:
  ax=sign*w/2;front=-min(.86,max(.16,offset-(8.5 if s>0 else 10.8)))
  block(ax,d*.37+front,0,aw,d*.74,3.16,base,k)
  roof(ax,front,aw,d*.74,3.16,4.48,'gable' if ext.startswith('garage') else 'cross',rc,clad)
  # Exposed return where the smaller wing meets the main wall.
  for u in (-1,1):block(ax+u*(aw*.5-.037),front-.042,.19,.082,.118,2.947,'736657')
  block(ax,front-.069,.187,aw+.1,.194,.079,'857c70')
  block(ax,front-.116,3.012,aw+.22,.264,.071,'62554b')
  row('g' if ext.startswith('garage') else 'Wd' if ext=='shop' else 'ww',ax,aw,front,.12)
 if ext.startswith('bal'):
  a=0 if n=='16Б' else x+({'balL':-.285,'balR':.27,'balC':0}[ext])*w
  b=min(3.1,w*.35)
  block(a,-.75,3.19,b,1.6,.18,'log')
  block(a,-1.47,4.28,b,.115,.118,'old')
  for j in range(14):block(a+(j/13-.5)*b,-1.47,3.35,.087,.09,.96,'old')
  for A in [a-b/2,a+b/2]:
   block(A,-1.4,.08,.14,.15,4.25,'log')
   rod((A,-1.4,2.59),(A,-.781,3.16),.046,'614838')
   block(A,-1.4,.022,.211,.216,.139,'70665b')
  block(a,-1.587,3.162,b+.126,.093,.087,'55412f')
  for A in [a-b/2,a+b/2]:block(A,-1.4,4.25,.12,.12,.97,'log')
  if n=='34':
   for j in range(21):block(a+(j-10)*b/21,-1.616,3.32,.031,.048,.951,'36768a')
   for side in [-1,1]:
    block(a+side*b*.5,-.74,3.33,.092,1.57,.96,'teal',9)
    block(a+side*b*.5,-.74,4.29,.135,1.69,.062,'blue')
   block(a,-1.612,4.29,b+.14,.147,.069,'blue')
   block(a,-.73,5.16,b+.24,1.96,.14,'blue')
   block(a,.05,3.41,b,.25,1.75,'teal',9)
   window(a,-.075,3.62,1.74,1.36,'w')
   openings.extend([(plane,a-.87,a+.87,3.62,4.98) for plane in [0,.175]])
   block(a,-1.53,3.31,b,.126,.98,'teal',9)
   block(x-w*.27,-.88,2.88,w*.53,1.94,.18,'blue')
  else:roof(a,-1.57,b,1.8,5.15,6.28,'gable',rc,clad)
 if ext in ['porch','bay','trim','store','shop','white'] and n not in ['16','15Г','26','11','24','36','16А','36А','16Е']:
  a=x if 'd' not in lower else x+w*(((lower.index('d')+.5)/len(lower)-.5)*.81+profiles[n][0])
  if ext=='bay':
   block(a,-.58,0,2.69,1.22,2.93,clad,7);window(a,-1.19,1,1.97,1.48,'W')
  else:
   for j in range(3):block(a,-.38-j*.36,0,1.86,.8,.42-.12*j,'concrete')
   for side in (-1,1):
    A=a+side*.94
    block(A,-1.15,0,.115,.115,2.92,'log')
    rod((A,-1.15,2.28),(A-side*.49,-1.15,2.778),.043,'775039')
    block(A,-1.15,.016,.174,.181,.272,'60534b')
   for j in range(3):block(a,-.761-j*.36,.394-.12*j,1.868,.068,.031,'8c8375')
   block(a,-1.17,2.744,2.03,.168,.132,'674634')
  roof(a,-1.46,2.38,1.65,2.86,3.55,'gable',rc,clad)
 if ext=='frame':
  for j in range(1+round(w/1.82)):
   a=x-w/2+j*w/round(w/1.82)
   block(a,-.63,0,.107,.107,h+.13,'pine')
   if j%2==0:rod((a,-1.34,.1),(a+1,-.62,3.65),.058,'pine')
  for z in [1.12,3.3,5.68,6.81]:block(x,-.64,z,w,.17,.112,'pine')
 if n in ['11','30','36','15А','16','28','15Е','3','14Б','24','9','16А','6','20','32','1Б']:
  stove(x+w*(.14 if n in ['11','24','32','9'] else -.14),d*.48,h-.17,'brick' if n in ['9','11','22','36','15Д','6','16А'] else 'flue')
 if n in ['30','32']:
  # Projecting cross dormer, recessed window, return walls over the brick storey.
  X=x+w*.37
  block(X,d*.38,e-.1,w*.26,3.3,1.92,clad,7)
  face([(X+w*.13,d*.38-1.65,e+1.82),(X+w*.13,d*.38+1.65,e+1.82),(X+w*.13,d*.38,e+3.1)],clad,7)
  for sign in (-1,1):
   Y=d*.38+sign*1.93
   face([(X-w*.22,Y,e+1.67),(X+w*.17,Y,e+1.67),(X+w*.17,d*.38,e+3.15),(X-w*.22,d*.38,e+3.15)],rc,3)
   rod((X+w*.17,Y,e+1.67),(X+w*.17,d*.38,e+3.15),.067,'dark')
  glazing(X+.13*w,d*.38,e+.31,1.42,1.33,'w','trim',1)
 if n=='34':
  for j in range(5):
   v=.72+j*1.52
   for side in [-1,1]:
    face([(x+side*(w/2+.24),v,e-.071),(x,v,h+.092),(x,v+.49,h+.092),(x+side*(w/2+.24),v+.49,e-.071)],'dddcd4' if j!=2 else '9e6d5f',3)
  block(-3.64,-.83,0,3.78,1.66,2.85,'white',7)
  reveal(-3.56,-1.66,.08,1.04,2.43,'d','dark')
  for j in range(4):glazing(-5.53,-1.43+.37*j,1.44,.31,1.05,'fixed','trim',-1)
 if n=='35':
  block(-1.4,-.83,.1,4.6,1.6,6.17,'6c625d',9)
  glazing(-1.4,-1.63,.19,4.48,6.03,'fixed','steel')
  for a in range(6):block(-3.68+.91*a,-1.67,0,.059,.08,6.45,'trim')
  for h0 in [2.28,4.41,6.3]:block(-1.4,-1.58,h0,4.7,.1,.065,'trim')
  roof(-1.4,-1.76,4.73,3.55,6.29,7.83,'gable','coal','log')
  for side in [-1,1]:
   for j in range(7):block(side*(width/2+.46),j*1.69,0,.085,.081,5.9,'pine')
   for z in [1.89,3.62,5.39]:block(side*(width/2+.46),depth/2,z,.085,depth,.08,'pine')
# Parcel edges are independent of changes in street fence material.
# z at frontage, z at rear, height, finish. Back lines are approximate.
lotEdges={
 1:[(-319,-319,1.8,'green'),(-312,-311.9,1.72,'old'),(-300.28,-299.8,1.84,'brown'),(-281,-279,1.73,'pine'),(-257,-258,1.97,'wine'),(-236.65,-236.6,1.8,'brick'),(-215.2,-214,1.9,'green'),(-183.5,-182,1.52,'old'),(-161,-160,1.71,'concrete'),(-138,-138.9,1.87,'old'),(-119.55,-118.4,1.91,'brown'),(-99,-98,1.64,'log'),(-78.3,-78.3,1.65,'old'),(-69.3,-69.3,1.66,'old'),(-39,-42.2,1.67,'steel'),(-20,-20.4,1.83,'brown'),(-2,-2.5,1.61,'old'),(19.77,19.74,1.78,'wine'),(41.8,41.8,1.76,'wine'),(50.3,50.3,1.74,'blue'),(78.4,79,1.66,'pine'),(103,104,1.43,'old'),(138,138.9,1.72,'steel'),(160,159.8,1.34,'log'),(179,177,1.87,'brick'),(202,202.4,1.76,'brick'),(217.87,218.15,1.8,'wine'),(242,241,1.89,'green'),(261.85,262,1.77,'log'),(287,286.1,1.93,'white'),(306.2,306.2,1.86,'tin')],
 -1:[(-319,-319,1.85,'concrete'),(-287.51,-287.51,1.79,'log'),(-251,-250,1.87,'steel'),(-208,-208,1.68,'old'),(-172,-171,1.72,'tin'),(-134,-133,1.8,'wine'),(-103,-103,1.91,'brown'),(-78.4,-78.4,1.75,'wine'),(-69.4,-69.4,1.79,'old'),(-44,-44.3,1.47,'brick'),(-24,-23,1.87,'log'),(-2,-2.4,1.48,'old'),(12,14,1.86,'green'),(53,53,1.62,'old'),(79,78,1.76,'old'),(102.82,103.26,1.87,'steel'),(119.4,120.8,1.77,'brown'),(145,144.1,1.48,'blue'),(163,162.6,1.69,'old'),(181,182,1.7,'green'),(204.55,204,1.66,'brick'),(221,220,1.53,'blue'),(242,242.6,1.76,'old'),(258,257,1.78,'brown'),(275,273.9,1.82,'log'),(288.2,287.9,1.74,'steel'),(313,313,1.31,'green')]
}
for side,edges in lotEdges.items():
 for name,X,Z,p in doors:
  if X*side<=0:continue
  # Each address must occupy its own interval, including on the rear line.
  for end in (0,1):
   assert any(a[end]<Z<b[end] for a,b in zip(edges,edges[1:])),name
def trim_divider(z0,z1,length):
 # Intersect the divider with solid building footprints. Trim rails, panels and posts together.
 cuts=[]
 for footprint in lots[s]:
  section=[(x-offset,z-z0-(z1-z0)*(x-offset)/length,0) for x,z,_ in footprint]
  cross=clip(clip(section,1,-.002,1),1,.002,-1)
  if cross:
   left=min(p[0] for p in cross);right=max(p[0] for p in cross)
   if right-left>.025:cuts.append((left+.01,right-.01))
 if not cuts:return
 old=[([verts[i] for i in f],m) for f,m in zip(faces,parts)]
 faces.clear();verts.clear();parts.clear()
 for poly,m in old:
  pieces=[poly]
  for l,r in cuts:
   pieces=[part for pp in pieces for part in (clip(pp,1,l,-1),clip(pp,1,r,1)) if len(part)>=3]
  for pp in pieces:face(pp,m['color'],m['kind'])
def divider(z0,z1,h,matName):
 global Z,offset
 Z=z0;offset=8.1 if s==1 else 10.4
 length=43-offset
 def axis(t):
  return s*(z1-z0)*t/length + (.076 if matName in ['old','log','pine'] else .022)*math.sin(t*.6+z0)*math.sin(math.pi*t/length)
 cnt=math.ceil(length/(2.52 if matName in ['old','pine','log'] else 3.13))
 timber=matName in ['old','pine','log']
 stone=matName in ['brick','white','concrete']
 paint={'white':'cfcabe','steel':'797572','brown':'573932','wine':'602630','green':'365242','blue':'315283'}.get(matName,matName)
 for i in range(cnt+1):
  t=length*i/cnt;a=axis(t)
  h0=h
  h+=.065*math.sin(z0+i*.83) if timber else .022*math.cos(z0+i*.73)
  b=h+.045
  w=.237 if stone else .096
  block(a,t,-.03,w,w,b,paint if stone or timber else 'steel')
  block(a,t,b-.026,w+.04,w+.04,.047,'tin' if stone else 'dark')
  if i==cnt:break
  T=length*(i+1)/cnt;A=axis(T)
  def panel(y,Y,shade,k):
   face([(a,t,y),(A,T,y),(A,T,Y),(a,t,Y)],shade,k)
  if stone:
   panel(-.04,h,paint,8)
   rod((a,t,h),(A,T,h),.054,'tin')
  elif timber:
   for y in [.29,h-.26]:rod((a,t,y),(A,T,y),.038,'log')
   if t<14:
    for j in range(16):
     l=t+(T-t)*j/16;r=l+(T-t)*.056
     H=h+.041*math.sin(4.1*j+z0) if matName=='old' else h
     face([(axis(l),l,.03),(axis(r),r,.03),(axis(r),r,H),(axis(l),l,H)],paint,9)
   else:panel(.02,h,paint,9)
  else:
   panel(-.02,h,paint,2)
   rod((a,t,h),(A,T,h),.028,'steel')
   for y in [.26,h-.29]:
    face([(a+.026,t,y),(A+.026,T,y),(A+.026,T,y+.05),(a+.026,t,y+.05)],'steel')

  h=h0
 trim_divider(z0,z1,length)
# Roof centres in the same grid as 92.jpeg (6 px/m). Use secondary strips
# only where an outline is unclear. Roof pitches and doors are estimates.
yardRoofs=[
 (34.08,-109.49,17.42,7.44,3.54,'868682','garage18'),
 # transverse x, street station z, width along street, depth, eave, roof colour, type
 (37,-304.7,5.9,4.7,2.4,'777c76','lean'),(39,-289,13.7,5.1,2.5,'636b6b','lean'),
 (36.8,-269.1,8.7,5.8,2.36,'87837b','ridge'),(37.8,-253.65,7.3,5.9,2.38,'b7b7aa','lean'),
 (34.9,-242.3,6.45,7.35,2.7,'66504a','ridge'),(37.9,-229,10.8,6,2.31,'738580','lean'),
 (37.4,-210.15,6.58,4.7,2.19,'746557','lean'),(27.5,-194.5,4.61,3.82,2.24,'b9b9af','lean'),
 (37.3,-174.4,8.2,5.2,2.6,'868987','ridge'),(15.7,-164.01,4.41,10.4,2.71,'d2cbc1','lean'),
 (36.1,-157.5,4.59,6.4,2.49,'9a9990','lean'),(38,-144,7.36,5.55,2.35,'716e68','ridge'),
 (36.1,-123.81,6.5,8,2.56,'455c60','ridge'),(25.1,-122.7,5,8.31,2.73,'694940','lean'),
 (34,-88.1,7.51,4.08,2.24,'77594e','lean'),(34.15,-61.44,6.49,4.86,2.34,'944d49','ridge'),
 (29.81,-47.18,5.19,7.04,2.49,'746764','lean'),(38.1,-38.9,4,5.11,2.16,'7d7462','lean'),
 (37.9,-16.43,6.65,5,2.49,'467e61','ridge'),(37,-5.7,6.25,4.83,2.41,'4b8064','ridge'),
 (37.8,9.3,6,4.85,2.37,'7c7b76','lean'),
 (21.5,17.74,3.6,17.41,2.57,'4c7654','lean'),(31.3,36.4,6.5,4.48,2.31,'988e78','lean'),
 (39,58.4,10.56,4.74,2.24,'b1a99c','lean'),(37.4,69.46,9.28,5.28,2.51,'857768','lean'),
 (35,110,10.6,6.1,2.7,'8b989e','ridge'),
 (38.5,89.51,8.68,5.76,2.47,'8d8a85','ridge'),(37.46,115.9,9.82,5.16,2.35,'989784','lean'),
 (33.48,144,3.3,12.32,2.5,'71736a','lean'),(38.7,155,7.15,5.13,2.3,'bfb59c','lean'),
 (38.7,168.25,15.21,4.23,2.45,'777577','lean'),(35.64,191.2,14.7,5.39,2.58,'7b716a','lean'),
 (37.46,210.7,9.5,5.51,2.27,'827975','ridge'),(29.5,221.34,4.88,10.24,2.64,'8c4741','lean'),
 (38,231.7,14.6,3.9,2.38,'76695d','lean'),(38.5,257.6,5.5,5.98,2.61,'bab7a8','lean'),
 (36.5,281.68,5,8.18,2.55,'9c998f','ridge'),
 (-38.3,-261.6,10.18,5.5,2.7,'695d56','lean'),(-37.3,-151.4,9.8,3.41,2.34,'85807a','lean'),
 (-32.49,-87.56,5.24,5.28,2.25,'526d82','ridge'),(-37.5,-39.96,4.78,8.05,2.27,'85746a','lean'),
 (-33.66,-30.21,5.17,4.79,2.43,'916150','ridge'),(-26,-21.06,2.81,27.94,2.74,'9da6ac','lean'),
 (-37.83,-8.59,7.17,7.01,2.56,'3f5576','ridge'),(-39,.49,4.69,5.23,2.19,'b1ab96','lean'),
 (-33.5,17.24,4.31,12.28,2.49,'868882','lean'),(-37.74,33.2,9.35,5.12,2.67,'aca394','ridge'),
 (-39.21,69.15,8.05,4.1,2.54,'887d71','lean'),(-38.4,95.83,6.86,5.67,2.37,'b9b6b0','lean'),
 (-37.92,112.34,8.14,4.64,2.64,'997363','ridge'),(-33.34,125.9,6.1,11.59,2.79,'764c42','ridge'),
 (-35.94,156.93,5.61,7.51,2.16,'7c7e75','lean'),(-32.68,178.32,4.89,12.82,2.27,'aaa496','lean'),
 (-39.34,198.8,9,4.34,2.43,'4d6683','ridge'),(-38.3,217.15,4.7,6.83,2.19,'c4b8a8','lean'),
 (-33.21,228.63,10.78,3.27,2.24,'907d68','lean'),(-21.26,251.12,12.6,12.25,3.21,'62443c','hip'),
 (-18.8,271.98,3.04,12.63,2.9,'c4c0af','lean'),(-33.56,282.7,8.4,4.29,2.35,'766052','ridge'),
 (-31.95,296.56,10.41,7.39,2.86,'424d77','ridge')]
def yardbuilding(w,d,e,roofc,shape):
 # Centre in local x, front at local y=0, facing the house.
 if shape=='garage18':
  # Approximate roof extent from the aerial view. The courtyard elevation is inferred.
  block(0,d/2,-.067,w,d,.354,'concrete')
  block(0,d/2,.287,w,d,e-.287,'a89981',8)
  for a in [-1,1]:
   X=a*w/2
   face([(X,0,e),(X,d,e),(X,d,e+.65)],'867767',9)
   block(X,-.055,.04,.143,.14,e,'736755')
  block(0,d-.046,e,w,.092,.65,'726659')
  for j in range(34):
   l=-w/2-.23+j*(w+.46)/34;r=l+(w+.46)/34
   face([(l,-.36,e),(r,-.36,e),(r,d+.26,e+.69),(l,d+.26,e+.69)],roofc if j%4 else '777977',3)
   rod((l,-.36,e+.02),(l,d+.26,e+.71),.022,'tin')
  block(0,-.331,e-.12,w+.54,.11,.14,'coal')
  for i in range(17):
   u=-8.38+i*1.045
   block(u,-.161,e-.191,.073,.345,.129,'504940')
  for u in (-8.46,-4.25,0,4.23,8.448):
   block(u,-.045,.019,.182,.123,3.244,'867566',8)
   block(u,-.078,.011,.217,.16,.32,'696154')
  block(0,-.389,e-.035,w+.56,.049,.052,'b1a99c')
  # Red gates per resident. Bay count and clearances are estimates.
  for i,X in enumerate([-6.36,-2.14,2.1,6.32]):
   block(X,-.074,.025,3.852,.148,3.137,'392521')
   for a in [-1,1]:
    C=X+a*.926
    paint=['ab3227','9e251d','ad2b20','97291f'][i]
    block(C,-.159,.062,1.825,.091,3.017,paint,2)
    for dz in [.084,1.5,3.004]:block(C,-.221,dz,1.826,.056,.063,'74211a')
    for u in [-.879,.879]:block(C+u,-.218,.066,.059,.067,2.992,'76201d')
    for z in [.38,1.61,2.744]:
     block(X+a*1.737,-.248,z,.304,.072,.087,'4a302c')
     pipe([(X+a*1.85,-.261,z-.117),(X+a*1.85,-.261,z+.117)],.043,'413333')
    for z in [1.06,1.33]:rod((X+a*.166,-.249,z),(X+a*.166,-.342,z),.023,'steel')
    rod((X+a*.166,-.342,1.06),(X+a*.166,-.342,1.33),.023,'steel')
   block(X,-.263,.937,.413,.078,.099,'3b3430')
   block(X,-.312,.846,.097,.049,.112,'steel')
   block(X,-.348,.884,.024,.029,.031,'272421')
   block(X,-.229,.042,3.718,.087,.044,'58352d')
   for side in (-1,1):
    for h in (.42,1.65,2.784):
     for r in (1.63,1.788):block(X+side*r,-.293,h,.032,.029,.029,'836b5b')
   block(X,-.172,3.164,3.98,.31,.149,'807971')
   block(X,-1.403,.002,4.181,2.834,.048,'92897c',11)
   block(X,-.082,3.336,.395,.125,.129,'4b4945')
   for j in range(3):block(X,-.154,3.35+j*.043,.39,.04,.019,'tin')
  return
 stone=shape=='hip' or d>10
 wall='b3a68e' if stone else '89725b' if shape=='ridge' else '756858'
 block(0,d/2,-.08,w+.07,d+.09,.29,'concrete')
 block(0,d/2,.21,w,d,e-.21,wall,7 if stone else 9)
 L=-w/2-.16;R=-L
 if shape=='lean':
  for a in [-w/2,w/2]:face([(a,0,e),(a,d,e),(a,d,e+.53)],wall,9)
  block(0,d-.046,e,w,.092,.53,wall,9)
  face([(L,-.29,e),(R,-.29,e),(R,d+.22,e+.56),(L,d+.22,e+.56)],roofc,3)
  block(0,-.24,e-.101,w+.35,.106,.114,'dark')
 else:
  h=e+min(w*.218,2.68 if stone else 1.53)
  inset=min(w*.24,d*.29) if shape=='hip' else 0
  for a in [L,R]:
   face([(a,-.27,e),(a,d+.24,e),(0,d+.24-inset,h),(0,-.27+inset,h)],roofc,3)
  for b,t in [(0,-.27),(d,d+.24)]:
   if inset:face([(L,t,e),(R,t,e),(0,t+math.copysign(inset,d/2-t),h)],roofc,3)
   else:face([(L,b,e),(R,b,e),(0,b,h)],wall,9)
  block(0,d*.5,h-.041,.099,d+.54-2*inset,.082,roofc)
 x=-w*.225
 block(x,-.032,.04,1.08,.089,1.95,'493b31')
 # Keep eave caps on the actual roof planes. Vary door construction by outbuilding type.
 if shape=='lean':
  for a in [L,R]:rod((a,-.29,e),(a,d+.22,e+.56),.039,'59554f')
 elif shape=='ridge':
  for a in [L,R]:rod((a,-.27,e),(0,-.27,h),.043,'55483e')
 else:
  for a in [L,R]:
   for v,pitch in [(-.27,inset),(d+.24,-inset)]:rod((a,v,e),(0,v+pitch,h),.045,'7e786e')
 if not stone:
  for i in range(7):
   u=x-.528+.151*i
   face([(u,-.082,.071),(u+.143,-.082,.071),(u+.143,-.082,1.965),(u,-.082,1.965)],'604937' if i%3 else '715744',9)
  for q in [.34,1.697]:block(x,-.103,q,1.05,.043,.097,'4b3b31')
  rod((x-.46,-.108,.43),(x+.46,-.108,1.685),.039,'594335')
 else:
  block(x,-.098,.131,.974,.044,1.721,'57524a',17)
 for v in [.286,1.685]:block(x-.451,-.159,v,.23,.041,.067,'35332e')
 block(x+.367,-.157,.923,.158,.066,.047,'a49a85')
 block(x,-.192,.009,1.266,.446,.068,'776d60')
 if w>=4.25:
  a=w*.207;span=min(w*.27,1.6)
  block(a,-.097,.956,span+.174,.224,.069,'a19a8e')
  block(a,-.055,1.87,span+.19,.114,.061,'645c4e')
 for a in [-1,1]:
  block(a*(w*.5-.056),-.05,.14,.12,.097,e-.155,'52483f',9)
  block(x+a*.578,-.087,.07,.07,.065,1.99,'42352a')
 block(x,-.116,2.015,1.253,.269,.079,'4b443c')
 if w>=4.25:glazing(w*.207,0,1.01,min(w*.27,1.6),.86,'w','b6b4a2')
 if shape=='hip':
  glazing(w*.5,d*.45,1.07,1.5,1.46,'w','trim',1)
  glazing(-w*.5,d*.5,1.07,1.5,1.46,'w','trim',-1)

for n,X,Z,poly in doors+[('Каркас у Янгеля',17.6,299.5,[(12.4,294.3),(24.9,304.7)])]+[
 ('Двор '+str(i),a,b,[(abs(a)-d/2,b-w/2),(abs(a)+d/2,b+w/2)]) for i,(a,b,w,d,*_) in enumerate(yardRoofs)]+[('Раздел '+str(t)+' / '+str(item[0]),t,item[0],[(0,0),(1,1)]) for t in lotEdges for item in lotEdges[t]]:

 s=1 if X>0 else -1
 offset=min(abs(a) for a,b in poly);depth=max(abs(a) for a,b in poly)-offset
 width=max(b for a,b in poly)-min(b for a,b in poly)
 transform=None
 if n in models and len(poly)==5 and n not in ("17","18"):
  width,depth,transform=fit(poly,s,Z,offset)
 if n=="34":offset+=1.46
 verts=[];faces=[];parts=[];openings=[];sideOpenings=[];ext=""
 if n.startswith('Раздел '):
  edges=lotEdges[s]
  idx=next(i for i,item in enumerate(edges) if item[0]==Z)
  divider(*edges[idx])
  if idx+1<len(edges) and not (-79<Z<-75 or (s>0 and 40<Z<45)):
   # Rear run between actual divider ends, independent of the front openings.
   start,end=edges[idx][1],edges[idx+1][1]
   a=s*(start-Z);b=s*(end-Z);y=43-offset
   col=edges[idx][3]
   timber=col in ['old','pine','log','brown']
   h=edges[idx][2]-.06
   face([(a,y,-.02),(b,y,-.02),(b,y,h),(a,y,h)],col,9 if timber else 8 if col in ['brick','concrete'] else 2)
   rod((a,y,h),(b,y,h),.036,'dark')
   N=math.ceil((end-start)/3)
   for j in range(1,N):
    t=a+(b-a)*j/N
    block(t,y,-.01,.108,.122,h+.1,'old' if timber else 'steel')
 elif n.startswith('Двор '):yardbuilding(*yardRoofs[int(n.split()[-1])][2:])
 elif n=='Каркас у Янгеля':worksite()
 elif n=='21':frame_building(width,depth,7.42,'form')
 elif n=="17":storefront()
 elif n=="18":
  before=glassCount
  mansard()
  assert glassCount-before==4
 else:make()
 if n=='16Б':
  # Low asymmetric right volume and enclosed gable balcony.
  block(5.52,4.37,.1,3.22,8.74,2.84,'817668',8)
  face([(3.81,-.32,4.18),(7.52,-.32,3.04),(7.52,9,3.04),(3.81,9,4.18)],'tin',3)
  face([(3.91,0,2.94),(7.14,0,2.94),(7.14,0,3.05),(3.91,0,4.11)],'old',9)
  glazing(5.72,0,1.19,1.35,1.25,'w','trim')
  for a in [-1.46,1.46]:block(a,-.81,3.37,.085,1.48,.93,'log',9)
  for j in range(3):glazing(-.85+.85*j,-1.47,4.39,.82,.71,'fixed','old')
  for j in range(7):block(-1.287+j*.429,-1.491,4.27,.042,.069,.86,'old')
 if n=='15Е':
  block(0,-.045,2.67,width,.091,.5,'white',7)
  for t in [-.98,.12]:block(t,-.129,2.38,.14,.123,.14,'tin')
 if n=='30':
  # Small red projecting porch between the arch and the raw garage.
  block(3.43,-.29,.04,2.52,2.12,2.18,'9c4337',9)
  roof(3.43,-1.36,2.52,2.13,2.22,2.69,'gable','a64e3d','bc9f8c')
  block(3.43,-1.45,2.13,2.86,.137,.151,'d1b798')
 if n=='34':
  for j in range(5):block(-5.552,-1.51+j*.335,1.31,.119,.052,1.32,'white')
  block(-3.64,-1.746,2.75,4.06,.39,.093,'trim')
  roof(-3.64,-1.92,3.98,2.21,2.83,3.155,'gable','blue','teal')
 if n in ['18','20','22','16','16А','16Б','16В','16Д','16Е','15А','24','26','28','30','34']:
  for y0,l,r,b,t in list(openings):
   if y0>1.3 or b<.67 or (r-l)<.66:continue
   center=(l+r)/2
   block(center,y0-.087,b-.056,r-l+.176,.215,.039,'878682')
   for a in [l+.073,r-.073]:
    block(a,y0-.086,b-.107,.053,.141,.064,'66635d')
   if n in ['16','16А','16Б','16В','24','28']:
    block(center,y0-.084,t+.068,r-l+.236,.148,.057,'867052',9)
    for a in [l-.061,r+.061]:block(a,y0-.039,b-.101,.097,.097,t-b+.18,'72573d',9)
 if n=='18':
  for j in range(3):block(-.95,.21-j*.28,0,1.49,.62,.27-.068*j,'concrete')
 if n=='15А':
  for u in [-3.61,-1.23,1.23,3.61]:
   for t in [-1,1]:block(u+t*.68,-.168,1.01,.31,.061,1.53,'655346',9)
 if n in ['26','28','16А','24']:
  if n=='24':
   block(7.21,2.71,-.1,4.33,6.17,3.31,'c6bdab',7)
   for a in [6.19,7.99]:glazing(a,-.375,1.29,.81,1.14,'fixed','514435')
   face([(4.98,-.62,3.64),(9.63,-.62,3.22),(9.63,6.11,3.22),(4.98,6.11,3.64)],'695443',3)
   block(7.12,-.406,3.18,4.26,.072,.10,'534037')
  # Projecting surrounds and divided lights on timber fronts.
  for y,x1,x2,z,t in list(openings):
   if y!=0 or z<.55:continue
   x=(x1+x2)/2
   block(x,y-.021,t+.03,x2-x1+.11,.035,.048,'old' if n=='28' else 'trim')
   if n=='26' and z>.8:
    for u in [-1,1]:rod((x1+.069,.036,(z+t)/2+u*(t-z)*.435),(x2-.069,.036,(z+t)/2-u*(t-z)*.435),.014,'steel')
 if n in ['11','36','36А']:
  for y,l,r,b,t in list(openings):
   if y or b<.6 or t>3.32:continue
   a=(l+r)/2
   colour='dedad1' if n=='11' else '786d61'
   for u in [l-.076,r+.076]:
    block(u,-.055,b-.125,.157,.111,t-b+.22,colour)
    block(u,-.076,t-.16,.209,.127,.225,colour)
   block(a,-.063,b-.128,r-l+.46,.17,.12,colour)
   block(a,-.061,t,r-l+.47,.167,.112,colour)
   for sign in (-1,1):
    rod((a,-.096,t+.237),(a+sign*((r-l)/2+.236),-.096,t+.097),.054,colour)
   for j in range(7):block(a+(j-3)*(r-l)/7,-.068,b-.173,.073,.092,.071,colour)
 if n=='20':
  for u in [-3.24,-.72,1.8]:
   block(u,-.799,-.09,.056,.055,5.63,'374656')
   for j in range(3):
    a=1.67*j+.29
    if j==1:rod((u,-.793,a),(u+2.52,-.793,a+1.67),.017,'594e44')

    block(u+1.26,-.799,a,2.57,.087,.074,'574636')
  block(4.32,-.8,0,.062,.059,4.76,'384552')
  # Exposed sheathing on the unfinished mansard facing the street.
  for j in range(7):
   z=3.21+.42*j;span=width*(.96-.087*j)
   block(0,-.077,z,span,.08,.033,'dark')
  for a in [-2.6,-1.34,.3,1.8]:
   block(a,-.127,3.21,.041,.046,2.63-.15*abs(a),'steel')
 if n in ['16Д','15Г','15А','16','13Б','11']:
  # Projecting lean-tos, with independent eaves, walls and posts.
  dx,w,d,h,style={
   '22':(2.6,6.43,.78,3.02,'block'),'24':(2.92,4.14,2.65,3.04,'plank'),
   '16Д':(-5.41,4.92,1.9,2.76,'open'),'15Г':(1.47,6.64,6.38,2.68,'green'),
   '15А':(3.92,4.75,2.35,2.77,'plank'),'16':(-3.06,5.09,2.07,2.69,'open'),
   '13Б':(6.39,5.41,2.26,3.19,'plank'),'11':(4.29,3.37,2.81,2.54,'open')}[n]
  left=dx-w/2;right=dx+w/2
  paint={'block':'918675','plank':'776353','doors':'573b2c','green':'21503d','open':'654432'}[style]
  if style=='green':
   for a in [left+.49,right-.49]:
    block(a,-d/2,.014,.98,d,h,'913e2b',8)
   for j in [-1,1]:
    block(dx+j*1.17,-d-.03,.01,2.32,.132,h,'214720',2)
    for z in [.21,1.23,2.43]:block(dx+j*1.17,-d-.103,z,2.28,.052,.054,'203f20')
    block(dx+j*.114,-d-.165,1.11,.042,.08,.28,'tin')
   def pt(a,Y):return (a,Y,h+.38+1.17*(right-a)/w)
   face([pt(left-.2,-d-.36),pt(right+.2,-d-.36),pt(right+.2,.21),pt(left-.2,.21)],'coal',3)
   rod(pt(left-.2,-d-.36),pt(right+.2,-d-.36),.065,'dark')
   for a in [left,right]:
    face([(a,-d,h),(a,0,h),pt(a,0),pt(a,-d)],'green',9)
   face([(left,-d-.31,h),(right,-d-.31,h),pt(right,-d-.31),pt(left,-d-.31)],'green')
  elif style!='open':
   block(dx,-d/2,.01,w,d,h,paint,8 if style=='block' else 9)
  if style!='green' and n!='13Б':
   for a in [left,right]:
    block(a,-d-.04,0,.139,.18,h+.082,'old' if style!='green' else 'green')
    face([(a,-d,h),(a,0,h),(a,0,h+.66)],paint,9)
   face([(left-.2,-d-.36,h),(right+.2,-d-.36,h),(right+.2,.21,h+.78),(left-.2,.21,h+.78)],'green' if style=='green' else 'tin',3)
   block(dx,-d-.35,h-.1,w+.41,.18,.16,'green' if style=='green' else 'dark')
  if style=='doors':
   for j in [-1,1]:
    block(dx+j*1.14,-d-.09,.06,2.21,.1,2.46,'6a5b4b')
    for l in [.74,1.89]:block(dx+j*1.14,-d-.158,l,2.06,.08,.94,'98896e')
 if n=='13Б':
  # Sloping timber infill above the grey double doors, viewed from the street.
  for j in range(32):
   a=3.72+j*.165
   block(a,-2.324,2.4,.155,.066,.83+.235*(a-3.72),'79624d' if j%3 else '695440',9)
  for j in [-1,1]:
   block(6.39+j*1.17,-2.373,.05,2.32,.09,2.37,'858682')
   for y in [.28,2.17]:block(6.39+j*2.28,-2.441,y,.31,.043,.052,'494844')
   block(6.39+j*.1,-2.462,.97,.039,.065,.205,'514943')
  face([(3.52,-2.65,3.24),(9.24,-2.65,4.59),(9.24,.15,4.59),(3.52,.15,3.24)],'coal',3)
  rod((3.52,-2.65,3.24),(9.24,-2.65,4.59),.051,'tin')
 if n=='21':
  # Second section of the construction frontage: log returns, glazing and scaffold.
  X=35.1;w=31.6
  block(X,6.6,.02,w,13.2,6.47,'604636',9)
  
  for j in range(9):
   t=X+(j-4)*3.27
   if j in [3,4]:continue
   for z in [1.01,3.92]:reveal(t,0,z,1.67,1.58,'w','trim')
  glazing(X-1.6,0,.06,6.3,6.39,'fixed','tin')
  for j in range(6):block(X-4.72+j*1.25,.04,0,.055,.086,6.6,'tin')
  for j in range(6):block(X-1.6,.04,j*1.22,6.33,.092,.057,'tin')
  for j in range(15):
   a=X+(j-7)*2.22
   block(a,-.9,.05,.101,.1,7.72,'pine')
   if j%2==0:rod((a,-1.36,.1),(a+1.71,-.92,3.41),.047,'pine')
  for v in [2.78,4.45,6.34]:block(X,-.85,v,w,.59,.081,'old')
 if n=='35':
  # Shallow light roof on the 21A side of the workshop.
  block(-21.8,5.6,.02,12.4,10.6,3.21,'a29885',8)
  block(-21.8,5.6,3.23,12.88,11.07,.19,'9d9990',3)
  for u in (-24.8,-19.2):
   block(u,.26,.04,4.7,.16,2.71,'746e68',2)
 if n=='21':
  # Low outline in the lot labelled 19, east of 21.
  for j in [-1,1]:
   block(-37.1+j*8,10.4,.01,.34,10.8,.47,'concrete')
   block(-37.1,10.4+j*5.4,.01,16.3,.34,.47,'concrete')
 if n=='35':
  # Barrel roof and ribs on the adjoining workshop.
  X=13.85;rad=5.21
  block(X,6,.01,rad*2,12,1.12,'8b8274')
  def arc(j,t):return (X+rad*math.cos(j*math.pi/28),t,1.13+rad*.82*math.sin(j*math.pi/28))
  for j in range(28):
   face([arc(j,0),arc(j+1,0),arc(j+1,12),arc(j,12)],'a6acaf',3)
   face([arc(j,0),arc(j+1,0),(X,0,1.12)],'8b9091',9)
   for t in [-.04,3,6,9,12]:rod(arc(j,t),arc(j+1,t),.035,'steel')
  block(X,-.09,.02,5.83,.23,3.54,'4a3f34',9)
  block(X,-.24,.02,.1,.11,3.53,'steel')
 if n=='1Б':
  # Low commercial wing near the intersection.
  X=-10.64
  block(X,2.38,.05,7.56,6.6,3.21,'c2acac',7)
  roof(X,-.92,7.56,6.6,3.26,4.76,'cross','green','green')
  for a in [-2.46,2.38]:reveal(X+a,-.92,.68,1.99,1.95,'W','white')
  reveal(X,-.92,.16,1.25,2.45,'d','white')
  block(X,-1.37,2.81,6.97,.94,.33,'804461')
 if n=='26':
  block(-15.3,3.55,.09,4.3,5.6,4.9,'9b7361',8)
  roof(-15.3,.75,4.3,5.6,4.99,6.92,'gable','green','green')
  reveal(-15.3,.75,2.57,1.11,1.75,'t','white')
  glazing(-13.15,3.21,2.6,1.85,1.56,'fixed','trim',1)
  gutter(-15.3,.75,4.3,5.6,4.99,'gable','green')
 if n in joinery:detail_front()
 cut_openings()
 if transform:verts[:]=[transform(*p) for p in verts]
 openings.clear();sideOpenings.clear()
 for spec in garages.get(n,[]):garage(*spec)
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new('Юности '+n,mesh);bpy.context.collection.objects.link(ob)
 ob.location=(s*offset,Z,0);ob.rotation_euler.z=s*math.pi/2
 # Map the local right axis to street direction and depth away from the street.
 ob.scale.y=-1
 slots=list(dict.fromkeys(parts))
 for m in slots:mesh.materials.append(m)
 for p,m in zip(mesh.polygons,parts):p.material_index=slots.index(m)
 mesh.calc_loop_triangles()
 for tri in mesh.loop_triangles:
  m=slots[tri.material_index];k=m['kind'];color=rgb(m['color'])
  normal=tri.normal
  light=.96+.04*abs(normal.z)
  tint=[min(255,round(i*light)) for i in color]
  for j in tri.vertices:
   u,v,y=mesh.vertices[j].co
   out.extend(struct.pack('<hhhBBBB',round(s*(offset+v)*100),round(y*100),round((Z+s*u)*100),*tint,k))
assert finished==set(joinery)
print("Detailed facades:",len(finished))
assert len(models)==len(doors)-1
print('Recessed glazing:',glassCount)
Path('houses.bin').write_bytes(out)
Path('frontages.json').write_text(json.dumps(frontages,ensure_ascii=False))
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.color_type='MATERIAL';view.shading.show_cavity=True
   view.region_3d.view_location=(0,-110,2)
   view.region_3d.view_distance=55
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Yunosti-XIX.blend').resolve()),compress=True)
