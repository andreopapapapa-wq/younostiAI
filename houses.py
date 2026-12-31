"""Run in Blender. Local coordinates are facade right, yard depth and elevation (m)."""
import bpy,json,struct,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
doors=json.loads((root/'index.html').read_text().split('const doors=')[1].splitlines()[0])
# roof type, eave, peak, cladding, roof, street openings from left to right, upper row, extension
# Observed elevations from the user panoramas. Occluded details and all depths are estimates.
models={
'26':('cross',3.3,4.54,'347d70','green','wwdwd','','trim'),
'1':('barn',3.3,6.83,'pine','coal','wddw','','shedR'),
'1Б':('gable',5.9,7.2,'ochre','brown','dww','www','plain'),
'1А':('cross',3.7,5.6,'pine','wine','gwd','','shedL'),
'2':('barn',3.2,7.3,'log','brown','wdw','','garageR'),
'2Б':('gable',4.1,7.5,'ivory','tin','www','W','garageL'),
'3':('cross',3.4,5.8,'sand','wine','wwd','','chim'),
'4':('barn',3.2,7.0,'white','wine','wwww','wW','plain'),
'5':('gable',4.93,6.88,'b97437','743e2f','wwd','w','shedL'),
'6':('barn',3.7,7.35,'sand','coal','wwW','ww','brick'),
'7':('barn',3.49,6.96,'cream','brown','wdw','ww','plain'),
'8':('barn',3.48,7.94,'wheat','brown','ww','ww','garageL'),
'9':('cross',3.4,6.45,'taupe','tin','wwd','','balR'),
'10':('barn',3.4,6.9,'wheat','blue','wwd','ww','garageR'),
'11':('gable',3.45,6.65,'log','green','www','v','trim'),
'12':('gable',3.6,7.8,'taupe','coal','www','t','plain'),
'13А':('barn',3.28,7.82,'amber','brown','wwww','T','plain'),
'13':('barn',3.1,6.8,'amber','brown','dww','T','shedL'),
'13Б':('barn',3.7,6.65,'old','brown','ggd','','shedR'),
'14Б':('cross',3.65,5.9,'teal','wine','wwd','','chim'),
'14':('gable',3.45,7.4,'taupe','coal','wdw','t','bay'),
'15Д':('gable',3.35,6.3,'sage','green','www','s','plain'),
'15Е':('gable',3.17,5.47,'sand','brown','dw','','plain'),
'15Г':('gable',4.35,7.4,'brick','coal','Wdw','t','shop'),
'15В':('gable',3.25,6.2,'sky','blue','wdw','w','trim'),
'15Б':('barn',3.3,6.95,'yellow','green','wdw','ww','shedR'),
'15А':('gable',3.36,6.92,'old','coal','wwww','t','balC'),
'15':('cross',3.0,5.3,'log','brown','wdw','','shedL'),
'16Г':('gable',3.65,6.6,'brick','brown','wwW','s','garageL'),
'16Д':('gable',3.36,6.51,'amber','brown','ww','','plain'),
'16':('gable',3.22,6.84,'49372f','744632','www','','trim'),
'16А':('barn',3.25,6.8,'log','tin','www','w','white'),
'16Е':('barn',3.2,7.15,'brownwood','752e3b','www','t','white'),
'16В':('barn',3.32,6.53,'brownwood','wine','www','ww','plain'),
'16Б':('gable',3.18,7.23,'log','tin','Www','w','balC'),
'17':('flat',3.95,4.25,'masonry','tin','WdW','', 'store'),
'20':('barn',3.12,7.18,'old','green','ww','','chim'),
'21':('flat',7.1,7.46,'steel','coal','WWWWWW','WWWWWW','frame'),
'22':('cross',5.62,8.71,'ivory','tin','www','w','dormer'),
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
 '2':(-.02,.49,'dark','49352c'),'2Б':(.045,.59,'white','e2dace'),
 '3':(-.07,.6,'cream','b99a72'),'4':(.06,.45,'white','d8d5c6'),
 '5':(.045,.29,'tin','brick'),'6':(.02,.48,'trim','d4be91'),'7':(-.035,.62,'trim','d1c5a5'),
 '8':(.04,.44,'cream','dfcb9e'),'9':(-.04,.31,'old','786457'),'10':(-.05,.63,'trim','c9b797'),
 '11':(.015,.38,'d7d2c3','786656'),'12':(-.01,.36,'old','c5b7a3'),'13':(.03,.44,'dark','ac7b4c'),
 '13А':(-.04,.57,'cream','c88e54'),'13Б':(.06,.22,'old','675748'),'14':(.02,.41,'old','bcb09d'),
 '14Б':(-.05,.36,'trim','36868e'),'15':(.04,.39,'old','584235'),'15А':(-.06,.65,'old','5b5146'),
 '15Б':(.03,.54,'green','e5c454'),'15В':(.07,.38,'white','627993'),'15Г':(-.05,.43,'trim','8f4637'),
 '15Д':(.02,.56,'white','bdc7be'),'15Е':(-.05,.32,'white','d9d4c8'),
 '16':(.01,.57,'old','43352f'),'16А':(.046,.42,'old','432c26'),'16В':(-.04,.49,'white','6b5340'),'16Б':(-.035,.42,'old','47352c'),
 '16Г':(-.03,.36,'trim','ac5137'),'16Д':(.03,.36,'cream','bf8657'),'16Е':(-.04,.42,'old','392b27'),
 '20':(.05,.46,'old','8b7b63'),'22':(-.04,.38,'trim','b59677'),'24':(.02,.24,'tin','7594a6'),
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
def block(x,y,z,w,d,h,c,k=4):
 if min(w,d,h)<.001:return
 p=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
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
def roof(x,y,w,d,e,h,style,col,clad):
 L=x-w/2;R=x+w/2
 if style=='flat':
  block(x,y+d/2,e,w+.43,d+.42,h-e,col,3);return
 if n=='22' and y==0 and style=='cross':
  ridge=d*.49
  # Hipped fibre-cement roof, cut back at each end of the ridge.
  a=(L-.29,-.39,e);b=(R+.29,-.39,e);c=(R+.29,d+.33,e);f=(L-.29,d+.33,e)
  u=(x-1.42,ridge,h);v=(x+1.42,ridge,h)
  for ring in [[a,b,v,u],[b,c,v],[c,f,u,v],[f,a,u]]:face(ring,'938a79',3)
  for i,j in [(a,u),(f,u),(b,v),(c,v),(u,v)]:rod(i,j,.074,'a9a292')
  block(x,-.37,e-.137,w+.63,.133,.182,'c1bbb0')
  # Photo 8: pale riser by left eave, slender pipe behind dormer and dark right stack.
  for X,Y,H,r,col in [(L+.069,.32,7.23,.104,'c3c0b9'),(x-2.17,4.61,8.94,.081,'544f4a'),(R-1.12,3.72,8.52,.146,'463c37')]:
   pipe([(X,Y,e-.09),(X,Y,H)],r,col,12)
   pipe([(X,Y,H-.051),(X,Y,H)],r+.022,col,12)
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
 if n=='24' and mainRoof:pts[1]=(x+w*.177,h)
 if mainRoof and n in ['16Б','15А','34','1Б']:
  pts[1]=(x+w*{'16Б':.124,'15А':-.041,'34':.077,'1Б':.127}[n],h)
 if style=='barn':
  left,right,bend={'16Е':(.129,.133,.694),'28':(.168,.205,.78),'8':(.162,.16,.66),'6':(.14,.11,.73),'7':(.139,.134,.782),'16А':(.11,.127,.58),'2':(.154,.187,.81),'20':(.186,.187,.74),'13А':(.221,.211,.71),'4':(.21,.17,.81)}.get(n,(.145,.145,.64))
  pts[1:1]=[(L+w*left,e+(h-e)*bend)]
  pts.insert(-1,(R-w*right,e+(h-e)*bend))
 for (a,A),(b,B) in zip(pts,pts[1:]):
  for v in [y,y+d]:
   face([(a,v,e-.01),(b,v,e-.01),(b,v,B),(a,v,A)],finish,9 if clad in ['old','log','pine','sky','brownwood'] else 7)
  roofpanel(a,b,A,B,y-lip,y+d+.35,col)
  if mainRoof:
   # Visible end grain of rafters and returned, folded rake flashing.
   span=math.hypot(b-a,B-A)
   for i in range(math.ceil(span/.78)):
    t=(i+.5)/math.ceil(span/.78)
    v=a+(b-a)*t;hh=A+(B-A)*t
    rod((v,-lip-.028,hh-.084),(v,-lip-.046,hh-.084),.014,'a29b86')
   rod((a,-lip-.037,A-.013),(b,-lip-.037,B-.013),.017,'817567')
  if mainRoof:
   # Underside and fascia return, with a second board under the rake.
   face([(a,y-lip,A-.139),(b,y-lip,B-.139),(b,y,B-.139),(a,y,A-.139)],'5b493d')
   face([(a,y-lip-.022,A-.161),(b,y-lip-.022,B-.161),(b,y-lip-.022,B-.029),(a,y-lip-.022,A-.029)],trim)
   for i in range(1,4):
    Y=y-lip*i/4
    rod((a,Y,A-.154),(b,Y,B-.154),.013,'3d322d')
  if mainRoof:
   rod((a,y-lip,A-.13),(b,y-lip,B-.13),.04,trim)
   for t in [.12,.4,.68,.96]:
    u=a+(b-a)*t;H=A+(B-A)*t
    block(u,y-lip*.46,H-.173,.067,lip+.04,.07,'old')
  rod((a,y-lip+.05,A),(b,y-lip+.05,B),.085,'trim' if col in ['blue','green'] else 'dark')
  rod((a,y-.31,A-.11),(b,y-.31,B-.11),.072,col)
 for a in [L-.24,R+.24]:block(a,y+d/2,e-.25,.16,d+.91,.14,'dark')
 block(pts[len(pts)//2][0],y+d*.5,h-.06,.17,d+.93,.145,col)
# Relative front elevations, traced visually on the original street panoramas.
# Each light: centre relative to roof span, width, height, sill and sash.
elevations={
 '1Б':[(-.247,.69,.88,4.12,'fixed'),(.042,1.08,1.58,3.8,'w'),(.323,.92,1.51,3.81,'w')],
 '2':[(-.155,1.21,1.24,3.68,'w'),(.116,1.93,1.24,3.68,'w')],
 '2Б':[(.053,1.82,1.33,4.34,'w')],
 '4':[(-.184,1.35,1.26,3.76,'w'),(.117,2.1,1.26,3.76,'w')],
 '6':[(-.141,1.21,.97,4.02,'w'),(.147,1.26,.97,4.02,'w')],
 '5':[(.07,1.52,1.5,3.18,'fixed')],
 '7':[(-.143,1.42,1.47,4.12,'w'),(.139,1.46,1.47,4.12,'pair')],
 '8':[(-.155,1.31,1.38,4.31,'w'),(.156,1.75,1.42,4.29,'pair')],
 '10':[(-.144,1.34,1.41,4.01,'pair'),(.137,1.48,1.41,4.01,'pair')],
 '12':[(.016,1.33,1.62,4.24,'pairT')],
 '14':[(.005,1.02,2.12,3.94,'t')],
 '13А':[(-.011,1.96,2.08,3.96,'T')],
 '13':[(.067,1.47,1.99,3.59,'pairT')],
 '15Д':[(0,1.52,.62,4.03,'w')],
 '15Б':[(-.124,1.26,1.45,3.87,'fixed'),(.091,1.62,1.45,3.87,'pair')],
 '16Г':[(.029,1.28,.78,4.63,'w')],
 '16А':[(.034,1.3,1.28,3.89,'w')],
 '16Е':[(-.137,.94,1.74,3.91,'t'),(.145,.83,1.78,3.87,'t')],
 '24':[(-.018,1.13,1.39,4.17,'t'),(.293,1.72,1.14,3.73,'w')],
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
  if j!=4:glazing(v+1.39,.3,.97,2.77,2.53,'fixed','steel')
  else:block(v+1.39,.133,.97,2.77,.058,2.53,'2d302f')
  block(v+1.39,-.07,3.51,2.88,.27,.12,'54483e')
  block(v+1.39,-.092,.894,2.93,.36,.117,'756353')
  for t in [.0,1.39,2.78]:block(v+t,.233,.94,.068,.14,2.55,'604c3e')
  block(v+1.39,.233,2.43,2.79,.14,.062,'655549')
  if j in (1,2,3):
   for q in range(16):block(v+q*.18,-.116,1,.022,.03,2.47,'dark')
   for q in range(10):block(v+1.4,-.127,1+q*.25,2.8,.028,.022,'dark')
  if j==4:
   def arch(i,Y):
    angle=math.pi*i/16
    return (v+1.47+1.57*math.cos(angle),Y,3.04+.72*math.sin(angle))
   for i in range(16):
    face([arch(i,-1.72),arch(i+1,-1.72),arch(i+1,0),arch(i,0)],'74695b')
    for Y in [-1.72,-.85,0]:rod(arch(i,Y),arch(i+1,Y),.031,'dark')
    if i%4==0:rod(arch(i,0),arch(i,-1.72),.024,'dark')
   block(v+1.47,-1.72,3,3.16,.06,.055,'dark')
   for sx in (v+.07,v+2.87):
    pipe([(sx,-1.49,.02),(sx,-1.49,3.05)],.057,'steel')
    pipe([(sx,-2.64,.04),(sx,-2.64,.88),(sx,-.32,1.12)],.038,'steel')
   # Recessed paired timber leaves, centre joint, pull, light and notice board.
   D=v+1.47
   block(D,-.029,.11,2.94,.27,2.88,'a47e65',8)
   for side in (-1,1):
    a=D+side*.52
    block(a,-.187,.224,1.024,.122,2.52,'68402a',9)
    for dz in (.38,1.49):
     block(a,-.257,dz,.85,.042,.974,'764931',9)
    block(D+side*1.07,-.24,.19,.082,.14,2.68,'492d24')
    block(D+side*.112,-.336,1.14,.043,.083,.32,'steel')
   block(D,-.222,2.732,2.22,.184,.128,'453026')
   block(D,-.36,2.93,.285,.337,.137,'cream')
   block(D+.54,-.304,1.46,.454,.058,.686,'483b32')
   block(D+.54,-.347,1.55,.384,.047,.455,'c4aa69')
   block(D,-1.69,3.073,1.318,.086,.546,'422721')
   for dx in [-.47,.47]:rod((D+dx,-1.67,3.47),(D+dx,-1.67,3.69),.022,'dark')
   block(D,-1.48,0,2.76,.66,.099,'concrete')
   for q in range(2):block(D,-.52-q*.34,0,2.73,.63,.24-.071*q,'concrete')
  u=v+2.78
  if j==4:break
 block((u+W*.5)/2,.023,.94,W*.5-u,.27,2.6,'98765f',8)
 # Sun-faded repairs and a ladder along the return at the right edge.
 for j in range(28):
  block(-W/2+.427+j*.85,-.083,4.93,.844,.22,.076,'534f49')
 for j in range(2):
  a=3.12+j*.54
  pipe([(W/2+.12,a,.32),(W/2+.12,a,5.31),(W/2-.24,a,5.31)],.031,'dark')
 for j in range(15):rod((W/2+.12,3.12,.42+.333*j),(W/2+.12,3.66,.42+.333*j),.025,'dark')
 for x in [W/2]:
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
# Only visible runs. Sides refer to a viewer facing the house from the road.
# A roof edge need not have a downpipe. Side returns in blind areas are omitted.
runs={
 '12':(-1,1),'16Г':(-1,), '24':(1,), '30':(1,), '6':(1,),
 '15Е':(-1,), '10':(-1,), '8':(1,), '4':(-1,), '13А':(1,)
}
def gutter(x,y,w,d,e,style,rc):
 if y!=0 or n not in runs:return
 metal='413333' if n in ('12','16Г','13А','8','4') else '98968e'
 for side in runs[n]:
  a=x+side*(w/2+.24)
  z=e-.229
  lip=profiles[n][1]
  start=(a,-lip+.032,z);end=(a,d+.26,z+.046)
  pipe([start,end],.073,metal)
  for j in range(1,round(d/1.26)):
   block(a-side*.057,j*1.26,z-.068,.227,.044,.036,metal)
  if n not in ['12','16Г','24','8']:continue
  # Return to the front corner under the rake. Keep the final bend above grade.
  X=x+side*(w*.5-.061)
  pipe([(a,-lip+.14,z),(a,-lip+.14,z-.156),(X,-.11,z-.53),
        (X,-.11,.38),(X,-.217,.25),(X,-.44,.163)],.056,metal,12)
  pipe([(a,-lip+.14,z+.031),(a,-lip+.14,z-.127)],.086,metal)
  for height in (.57,1.76,z-.63):
   block(X,-.062,height,.15,.13,.034,metal)
   pipe([(X,-.11,height),(X,-.11,height+.041)],.067,'635950')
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
 plane(L,R,0,h,r,'glass',10)
 glassCount+=1
 def rail(l,t,b,u):
  plane(l-.011,t+.011,b,u,.116,'3c3a36')
  plane(l,t,b,u,.081,trim)
  for a in [l,t]:jamb((a,.081,b),(a,.117,b),(a,.117,u),(a,.081,u),'857e71')
 for a in [L,R-.061]:rail(a,a+.061,0,h)
 for b in [0,h-.069]:
  plane(L+.06,R-.06,b,b+.069,.07,trim)
 if style not in ('s','v','fixed') and w>.67:
  for a in ([-.167,.167] if w>1.55 and style not in ['pair','pairT'] else [0.]):rail(w*a-.025,w*a+.025,.063,h-.063)
 if style in ('t','T','W','pairT'):
  divider=.406 if n=='13А' else .65
  plane(L+.06,R-.06,h*divider,h*divider+.057,.061,trim)
 if w>.69 and h>1 and style not in ('fixed','s','v'):
  # Recessed handles, short hinge caps and a folded drip edge.
  u=(-.039 if w<1.56 or style in ['pair','pairT'] else -.167*w-.038)
  hand='ada597' if trim in ['old','dark','514339'] else 'ece7d9'
  plane(u-.014,u+.014,.42*h,.42*h+.11,.057,'746e64')
  jamb((u-.013,.054,h*.42+.078),(u+.013,.054,h*.42+.078),(u+.013,.026,h*.42+.078),(u-.013,.026,h*.42+.078),hand)
  plane(u-.012,u+.012,.42*h-.047,.42*h+.081,.026,hand)
  for t in (.15,h-.21):plane(L+.038,L+.074,t,t+.077,.052,hand)
  jamb((L-.024,-.042,-.028),(R+.024,-.042,-.028),(R+.024,-.035,-.057),(L-.024,-.035,-.057),'736f67')
 if outside==0 and w>.85:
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
def garageBay(x,y,w,d,e,wallc,gate,roofc,kind=8):
 # Street end is open in the wall mesh, with separate closed steel leaves.
 L=x-w/2;R=x+w/2
 g=min(3.21,w-.51)
 for a in [L+.086,R-.086]:
  block(a,y+d/2,-.04,.172,d,e+.04,wallc,kind)
  face([(a,y,e),(a,y+d,e),(a,y+d,e+.39)],wallc,kind)
 block(x,y+d-.08,0,w,.16,e+.39,wallc,kind)
 for side in (-1,1):
  block(x+side*(w+g)/4,y+.126,0,(w-g)/2,.252,e,wallc,kind)
  block(x+side*(w+g)/4,y+.094,0,(w-g)/2+.05,.269,.18,'concrete')
 block(x,y+.13,e-.31,g,.26,.31,wallc,kind)
 block(x,y+.031,.015,g+.12,.41,.068,'concrete')
 for side in [-1,1]:
  a=x+side*g*.25
  block(a,y+.112,.098,g*.5-.021,.088,e-.454,gate,4)
  for b in [a-g/4+.031,a+g/4-.031]:block(b,y+.047,.098,.052,.054,e-.453,'352a26')
  for z in [.13,e-.394]:block(a,y+.038,z,g/2-.022,.061,.041,'463630')
  for z in [.35,e-.69]:
   block(a+side*(g*.25-.16),y+.013,z,.31,.05,.058,'dark')
   b=a+side*(g*.25-.021)
   pipe([(b,y-.021,z-.052),(b,y-.021,z+.118)],.029,'steel')
  block(x+side*.12,y-.012,1.11,.037,.09,.221,'steel')
 block(x,y-.009,1.02,.37,.056,.055,'dark')
 block(x+.15,y-.064,.96,.073,.05,.106,'tin')
 face([(L-.12,y-.29,e),(R+.13,y-.29,e),(R+.13,y+d+.18,e+.417),(L-.12,y+d+.18,e+.417)],roofc,3)
 for i in range(1,10):
  a=L+i*w*.1
  rod((a,y-.29,e+.012),(a,y+d+.18,e+.431),.011,'8c7970')
 block(x,y-.28,e-.083,w+.28,.08,.096,'716860')
 pipe([(L-.12,y-.32,e-.104),(R+.11,y-.32,e-.092)],.056,'steel')
 pipe([(R-.08,y-.31,e-.112),(R-.08,y-.31,e-.31),(R-.08,y-.101,e-.55),(R-.08,y-.101,.32),(R-.08,y-.34,.17)],.048,'steel')
 for z in [.48,1.61]:block(R-.08,y-.096,z,.147,.147,.036,'tin')

def veranda16():
 # Glazed return under the long side of the weathered red roof.
 L=-7.88;R=-5.32;y=.21;d=9.95
 block((L+R)/2,y+d/2,-.05,R-L,d,.32,'concrete')
 block((L+R)/2,y+d/2,.27,R-L,d,2.38,'623d2e',9)
 for a in [-7.21,-6]:
  glazing(a,y,1.17,1.03,1.17,'t','a78455')
 for j in range(4):glazing(L,y+1.01+j*1.24,1.17,1.094,1.17,'t','a78455',-1)
 for z in [.32,1.09,2.36,2.58]:
  block(L-.046,y+d/2,z,.113,d,.076,'795139')
  block((L+R)/2,y-.042,z,R-L,.103,.071,'795139')
 for side in [y,y+d]:
  face([(L,side,2.65),(R,side,2.65),(R,side,3.07),(L,side,2.74)],'log',9)
 face([(L-.25,y-.38,2.71),(R+.19,y-.38,3.13),(R+.19,y+d+.29,3.13),(L-.25,y+d+.29,2.71)],'928a80',3)
 for j in range(12):
  Y=y-.35+j*.89
  rod((L-.25,Y,2.716),(R+.19,Y,3.14),.018,'tin')
 pipe([(L-.25,y-.41,2.65),(L-.25,y+d+.32,2.65)],.073,'tin')
 for a in [-.79,.79]:block(a,-.415,3.23,.118,.121,1.94,'old')
 for j in range(10):block(-.764+j*.17,-.417,3.22,.072,.077,.736,'old')
 block(0,-.418,3.96,1.72,.123,.082,'old')
 block(0,-.19,3.184,1.81,.59,.071,'log')
 for h in [3.43,3.92]:block(0,-.225,h,1.63,.042,.032,'old')
 # Rungs on the left slope and dish mounted under the eave.
 for v in [4.57,5.08]:rod((-5.38,v,3.34),(0,v,6.6),.033,'old')
 for i in range(15):
  t=(i+.45)/15
  rod((-5.38+5.38*t,4.52,3.371+3.26*t),(-5.38+5.38*t,5.14,3.371+3.26*t),.035,'tin')
 rod((-4.44,0,1.6),(-4.44,-.64,2.12),.048,'steel')
 def dish(i):
  t=i*math.pi/12
  return (-4.44+.426*math.cos(t),-.73+.107*math.sin(t),2.13+.425*math.sin(t))
 for i in range(24):
  face([dish(i),dish(i+1),(-4.44,-.624,2.13)],'c8c8bc')
  rod(dish(i),dish(i+1),.012,'tin')
 rod(dish(18),(-4.44,-1.192,2.08),.018,'steel')
 block(-4.44,-1.19,2.07,.096,.082,.071,'cream')
def mansard():
 global ext
 ext='mansard'
 # Two offset wings, each with a closed roof, its own rainwater run and flashing.
 front=.5;right=1.30;L=-7.8;end=6.49;back=14.75
 e=3.56;c='bcab86';rc='503738'
 block(-3.25,7.625,-.08,9.1,14.25,.44,'concrete')
 block(-3.25,7.625,.36,9.1,14.25,e-.36,c,7)
 ridge=[(L-.25,3.44),(-6.49,6.08),(-3.43,7.68),(-.34,6.12),(right+.25,3.44)]
 for (u,H),(v,T) in zip(ridge,ridge[1:]):
  for Y in [front,back]:
   face([(u,Y,3.42),(v,Y,3.42),(v,Y,T),(u,Y,H)],c,7)
  roofpanel(u,v,H,T,-.11,back+.4,rc)
  rod((u,-.11,H),(v,-.11,T),.073,'dark')
  rod((u,.04,H-.13),(v,.04,T-.13),.06,rc)
 wing=1.14
 block((right+end)/2,(wing+back)/2,-.08,end-right,back-wing,.44,'concrete')
 block((right+end)/2,(wing+back)/2,.36,end-right,back-wing,e-.36,'b8a67e',7)
 # Panorama 10: transverse mansard with a pointed end, not a flat top.
 profile=[(.57,3.46),(2.77,6.11),(7.81,7.36),(12.71,6.12),(15.2,3.46)]
 for (a,A),(b,B) in zip(profile,profile[1:]):
  # Lower courses stop at the valley formed by the other roof.
  def start(height):
   return 1.55-(height-3.44)*1.89/2.68 if height<6.12 else -.34-(height-6.12)*3.09/1.56
  leftA=start(A);leftB=start(B)
  face([(leftA,a,A),(end+.32,a,A),(end+.32,b,B),(leftB,b,B)],rc,3)
  face([(end,a,3.48),(end,b,3.48),(end,b,B),(end,a,A)],c,7)
  face([(end,a,A-.13),(end+.32,a,A-.13),(end+.32,b,B-.13),(end,b,B-.13)],'7a6852')
  rod((end+.32,a,A),(end+.32,b,B),.081,'493136')
  rod((leftA,a,A+.035),(leftB,b,B+.035),.076,'563a36')
  for j in range(13):
   q=6.56-j*.412
   rod((q,a,A+.017),(q,b,B+.017),.019,'65433f')
 pipe([(end+.34,7.81,7.36),(-2.78,7.81,7.36)],.081,rc)
 for x,z,w,h in [(-5.47,3.99,1.46,1.68),(-1.99,4.03,1.45,1.68),(2.12,1.19,1.27,1.55),(5.3,1.19,1.29,1.55)]:
  reveal(x,front if x<0 else wing,z,w,h,'w' if x<0 else 't','d6ceba')
  for side in [-1,1]:block(x+side*(w/2+.054),(front if x<0 else wing)-.021,z-.06,.063,.046,h+.12,'635548')
  block(x,(front if x<0 else wing)-.026,z+h+.033,w+.17,.06,.062,'635548')
  block(x,(front if x<0 else wing)-.033,z-.064,w+.19,.098,.048,'e0d9c8')
 reveal(-.9,front,.28,1.29,2.34,'d','dark')
 for a in [-4.26,-2.76]:
  block(a,.472,6.17,.19,.076,.175,'dark')
  for j in range(3):block(a,.425,6.2+j*.042,.177,.024,.014,'steel')
 block(-3.48,.46,0,.037,.074,7.18,'b8a77c')
 for t in [-5.47,-1.99]:
  block(t,.41,3.926,1.69,.184,.051,'b8b2a1')
  for d in [-.73,.73]:block(t+d,.382,3.88,.071,.139,.151,'826947')
 cladding_ribs(-3.25,front,9.1,e,c);cladding_ribs(3.895,wing,5.19,e,'b8a67e')
 for X in [-5.64,-2.36,3.53]:rear_glass(X,back,1.21,1.31,1.41)
 # Continuous trough across the lower east wing, one outlet on its right.
 pipe([(1.12,.583,3.396),(6.66,.583,3.37)],.074,'392a26',12)
 for a in [1.32,2.14,3.19,4.23,5.35,6.42]:block(a,.651,3.307,.043,.19,.04,'49332b')
 pipe([(6.41,.61,3.412),(6.41,.61,3.249)],.099,'382824')
 pipe([(6.41,.61,3.43),(6.41,.61,3.15),(6.41,1,2.83),(6.41,1,.41),(6.41,.66,.13)],.071,'dark')
 for z in [.63,1.75,2.71]:
  block(6.41,1.027,z,.182,.194,.049,'tin')
  block(6.41,1.1,z,.257,.076,.056,'dark')
 for u in [-7.8,1.3,6.49]:
  block(u,front if u<2 else wing,.35,.092,.11,3.14,'9f895f')
 # Long wall by no.20 is blind. Opposite return has two attic lights.
 for y0,z0,w0,h0 in [(3.01,1.08,1.04,1.52),(5.77,1.1,1.41,1.56),(5.42,4.23,1.32,1.61),(10.17,4.23,1.24,1.57)]:
  glazing(end,y0,z0,w0,h0,'pair','dcd9c8',1)
  for t in [-1,1]:block(end+.026,y0+t*(w0/2+.037),z0-.057,.059,.071,h0+.114,'66574a')
  block(end+.077,y0,z0-.067,.176,w0+.182,.06,'d3cec1')
  block(end+.029,y0,z0+h0,.076,w0+.147,.061,'66574a')
 for v in [4.23,9.12]:
  block(L-.017,v,.369,.052,.059,3.03,'b7a577')
 block(L-.028,7.625,.394,.071,14.23,.055,'796651')
 for t in [-1,1]:
  block(end+.036,7.81+t*1.25,6.185,.071,.192,.172,'40332c')
  for j in range(3):block(end+.076,7.81+t*1.25,6.205+j*.046,.021,.167,.017,'766e61')
 # Clear passage at the right gate. The long roof is at the far end of the plot.
 for A in [L-.24]:
  pipe([(A,.66,3.32),(A,back+.19,3.29)],.063,'655953')
  for j in range(10):block(A,.86+j*1.48,3.27,.168,.044,.135,'88776a')
 for a in [L+.13,end-.09]:
  pipe([(a,back+.3,3.32),(a,back+.12,2.95),(a,back+.12,.29),(a,back+.45,.15)],.058,'645853')
  for z0 in [.46,1.66,2.82]:block(a,back+.09,z0,.17,.168,.039,'tin')
 # Fascia and soffit on the back of the mansard.
 for (u,H),(v,T) in zip(ridge,ridge[1:]):
  rod((u,back+.38,H-.06),(v,back+.38,T-.06),.073,'4b3734')
  face([(u,back,H-.14),(u,back+.36,H-.14),(v,back+.36,T-.14),(v,back,T-.14)],'786953')
 for a in [-5.64,-2.36,3.53]:
  block(a,back+.05,1.14,1.54,.18,.069,'b6b3a5')
  block(a,back+.02,2.62,1.47,.062,.07,'685646')
 for a in [L+.21,right-.27,end-.24]:
  block(a,back+.069,.144,.264,.063,.133,'423e37')
  for i in range(3):block(a,back+.115,.157+.047*i,.241,.027,.014,'817b6e')
 for a in [-7.43,-3.54,.91,6.11]:block(a,back+.015,.32,.068,.065,3.11,'b7a481')
 block(-.9,-.35,.043,1.5,1.65,.094,'concrete')
 for p in range(5):block(-.35,-1.34-p*.253,.021,1.07,.235,.082,'846e54',9)
 for j in range(10):
  x0=-7.55+.598*j
  block(x0,-.55,.006,.56,1.49,.065,'b2a497')
 block(1.82,-.78,.008,2.14,.86,.16,'875735',9)
 block(1.82,-.78,.156,2.04,.77,.041,'473327')
 for j in range(7):
  u=.97+j*.263
  for t in (-1,1):
   rod((u,-.78,.16),(u+.07*t,-.78+.18*t,.38+.082*math.sin(j)),.036,'556833')
 for u in [-7.69,1.25,6.43]:
  block(u,.46 if u<2 else 1.105,.376,.094,.111,3.032,'dcc397')

 for x0 in [-7.7,-3.48,1.2]:
  block(x0,.439,.41,.063,.071,3.09,'cdb689')
 for a in [-6.6,-4.11,-1.97]:
  block(a,.449,.145,.384,.112,.156,'dark')
  for i in range(3):block(a,.383,.166+.043*i,.375,.039,.017,'steel')
 block(-7.12,.366,1.73,.326,.219,.46,'b8b6aa')
 block(-7.12,.246,1.98,.213,.047,.117,'steel')
 pipe([(-7.12,.29,2.16),(-7.12,.31,3.47),(-7.51,.27,3.89)],.021,'dark')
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
 '8':[(183.35,5.75,'slope','b6a384','34333a','wicket')],
 '7':[(201.72,4.65,'flat','brick','503533','split')],
 '16Е':[(-62.14,4.78,'gable','old','583627','split')],
 '6':[(206.06,4.38,'slope','brick','262529','split')],
 '4':[(220.88,4.49,'raw','514e48','383634','rolling'),(225.25,4.25,'gable','brick','355673','split')],
 '2Б':[(266.1,4.58,'gable','ivory','683434','rolling')],
 '16Г':[(-16.15,4.06,'gable','brick','432e28','rolling')],
 '15Е':[(-54.6,4.56,'flat','d3c8b7','2b2729','split')],
 '13Б':[(98.67,4.45,'slope','old','8b918e','wicket')],
 '9':[(166.15,3.98,'flat','old','787e77','split')],
 '15Б':[(38.76,5.08,'flat','cream','287465','split'),(33.50,5.44,'flat','cream','306959','wicket'),(27.5,6.56,'flat','cream','246653','split')]}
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
 y=(8.1 if s>0 else 10.4)+setback-offset
 x=s*(z-Z);d=min(6.6,max(2.4,-y+2.6))
 if n=='16Е':d=depth-y-.36
 if n=='4' and style=='raw':opening=3.41;H=2.44;e=2.84
 if n=='15Б':
  opening,shift,H={38.76:(2.86,-.11,2.43),33.5:(3.38,-.24,2.52),27.5:(3.12,-.64,2.24)}[z]
  wallc='b6ad98'
  if z==27.5:
   block(x+2.49,y-.06,1.01,.52,.139,.95,'245145')
   block(x+2.49,y-.141,1.929,.59,.19,.04,'514439')
   block(x+2.31,y-.148,1.48,.104,.044,.036,'tin')
 trim='423027' if n=='16Е' else '555251' if style!='gable' else 'afaaa0'
 wc=8 if wallc in ['brick','8f826e','514e48'] else 9 if wallc=='old' else 7
 centre=x+shift;L=centre-opening/2;R=centre+opening/2
 for l,r in [(x-w/2,L),(R,x+w/2)]:
  block((l+r)/2,y+d*.5,-.05,r-l,d,e+.05,wallc,wc)
 block(x,y+d-.08,0,w,.16,e,wallc,wc)
 block(x,y+d*.5,H,w,d,e-H,wallc,wc)
 for q in [L,R]:block(q,y+.081,.01,.088,.21,H,trim)
 block(centre,y+.014,H-.04,opening+.18,.155,.112,trim)
 block(centre,y+.31,.028,opening,.094,H-.024,'dark')
 if kind=='rolling':
  rows={'16Г':15,'34':10,'10':12,'2Б':8}.get(n,11)
  for j in range(rows):
   block(centre,y+.207,.034+j*(H-.062)/rows,opening-.08,.085,(H-.062)/rows-.013,gate)
  block(centre,y+.139,.143,.32,.071,.047,'steel')
  block(centre,y+.126,.033,opening-.06,.029,.063,'dark')
 else:
  for t in [-1,1]:
   u=centre+t*opening*.25
   block(u,y+.185,.04,opening/2-.022,.11,H-.084,gate)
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
 elif n=='16Е':
  # Continuous low shed along the left wall, under the burgundy eaves.
  a=x-w/2;b=x+w/2
  for Y in [y,y+d]:
   face([(a,Y,e-.01),(b,Y,e-.01),(b,Y,e+.62),(a,Y,e+.03)],'442f25',9)
  roofpanel(a-.23,b+.07,e,e+.62,y-.35,y+d,'71343b')
  rod((a-.23,y-.36,e),(b+.07,y-.36,e+.62),.079,'462b24')
  for j in range(20):
   u=(j+.5)/20
   block(a+w*u,y-.119,H+.12,.036,.048,e-H-.14+.59*u,'38291f')
  for Y in [y+.09+j*1.72 for j in range(int(d/1.72)+1)]:
   block(a-.034,Y,0,.097,.126,e,'3c291f')
  pipe([(a-.23,y+d,e-.08),(a-.23,y-.25,e-.08),(a-.1,y-.25,e-.32),(a-.1,y-.25,.28),(a-.21,y-.4,.17)],.063,'55423a')
 elif n=='16Г':
  roof(x,y,w,d,e,e+1.09,'cross','5b4943',wallc)
  for j in range(13):
   A=x+(j-6)*.33
   rod((A,y-.4,e+.015),(A,y+d*.49,e+1.113),.018,'75615a')
  pipe([(x-w/2-.23,y-.43,e-.09),(x+w/2+.21,y-.43,e-.09),(x+w/2-.04,y-.17,e-.39),(x+w/2-.04,y-.17,.3),(x+w/2-.04,y-.51,.18)],.058,'48352e')
 elif style=='gable':
  roof(x,y,w,d,e,e+(1.15 if n=='2Б' else .83),'gable','blue' if n=='34' else 'coal' if n=='16Г' else 'tin',wallc)
 elif style=='slope':
  face([(x-w/2,y,e),(x+w/2,y,e),(x+w/2,y,e+1.86)],wallc,wc)
  roofpanel(x-w/2-.2,x+w/2+.24,e,e+1.89,y-.25,y+d,'coal')
  rod((x-w/2-.2,y-.26,e),(x+w/2+.24,y-.26,e+1.89),.061,'dark')
 else:
  block(x,y+d*.5,e,w+.31,d+.47,.14,'green' if n=='15Б' else 'tin',3)
  if n=='15Б':
   block(x,y-.05,e,w,.22,.77,'green',9);block(x,y-.095,e+.79,w+.05,.25,.07,'wheat')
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
  for y in ([0] if side<0 else [d]):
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
  for j in range(5):block(X,(j+.5)*d/5,3.55,.24,d/5-.48,2.65,'b4a07c' if stage=='shell' else 'steel')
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
# Stacks by visible roof, not a common ridge offset. u,v are fractions of span/depth.
stacks={
 '6':[(.224,.29,-.44,'metal')], '9':[(-.184,.38,-.16,'brown')],
 '10':[(-.201,.44,-.56,'metal')], '11':[(-.187,.27,-.15,'white')],
 '15Е':[(-.192,.264,.14,'brown')], '16А':[(-.15,.42,-.19,'brown')],
 '28':[(-.212,.34,-.29,'black')], '30':[(.21,.43,-.61,'metal')],
 '32':[(-.122,.38,-.18,'brown')]
}
def stove(x,y,h,style):
 if style in ('white','brown'):
  color='c3bdb3' if style=='white' else '503d36'
  block(x,y,h-2.45,.448,.545,3.013,color,8)
  for z in [.363,.514]:block(x,y,h+z,.515,.614,.069,color,8)
  block(x,y,h+.575,.545,.648,.061,'coal')
  for a in [-.199,.199]:block(x+a,y,h+.63,.026,.072,.118,'steel')
  block(x,y,h+.754,.612,.72,.043,'steel')
 else:
  c='302c2a' if style=='black' else '989895'
  pipe([(x,y,h-2.51),(x,y,h+.843)],.111,c,12)
  for z in [.14,.59]:pipe([(x,y,h+z),(x,y,h+z+.047)],.128,'57544e')
  for a in [-.113,.113]:block(x+a,y,h+.81,.021,.022,.184,c)
  for j in range(12):
   a=j*math.pi/6;b=(j+1)*math.pi/6
   face([(x+.193*math.cos(a),y+.193*math.sin(a),h+.971),(x+.193*math.cos(b),y+.193*math.sin(b),h+.971),(x,y,h+1.079)],'494541')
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
 if n=='13А':w=9.63;x=-.37
 if n=='16Б':w=10.6;x=-1.38
 if n in ['30','22','26','28','34','14Б','15А','16А','1Б','7','11','24','32','35']:
  w,x={'30':(10.27,-1.92),'22':(11.9,-1.29),'26':(12.28,.46),'28':(10.51,.59),'34':(10.27,-1.02),'14Б':(11.97,.2),'15А':(10.34,.74),'16А':(9.36,.41),'1Б':(11.62,.42),'7':(9.71,-.06),'11':(9.45,-.4),'24':(10.4,-.54),'32':(10.1,.13),'35':(16.7,-.4)}[n]
 base='brick' if n=='8' else 'white' if n=='34' else {'brick':'brick','white':'white','redwing':'brick','sky':'sky'}.get(ext,clad)
 k=8 if base in ['brick','masonry'] else 9 if base in ['old','pine','log'] else 7
 block(x,d/2,-.12,w+.12,d+.12,.54,'concrete')
 block(x,d/2,.42,w,d,e-.42,base,k)
 roof(x,0,w,d,e,h,typ,rc,clad)
 gutter(x,0,w,d,e,typ,rc)
 if n=='26':
  for a,t,W in [(-.363,'w',1.43),(-.094,'w',1.45),(.106,'d',.94),(.244,'w',1.31),(.426,'d',.92)]:
   window(x+a*w,0,.33 if t=='d' else 1.07,W,2.38 if t=='d' else 1.64,t,'trim')
 elif n=='22':
  for a in [-4.02,-.58,2.7]:glazing(x+a,0,3.39,1.42,1.52,'w','white')
  for a in [-4.31,-.85]:glazing(x+a,0,1.09,1.24,1.22,'w','trim')
 elif n=='8':
  glazing(x+2.42,0,1.05,2.14,1.49,'pair','ddd7ca')
  for a in [-1,1]:block(x+2.42+a*1.115,-.042,1.01,.087,.089,1.63,'bcad98')
  block(x+2.42,-.038,2.53,2.31,.104,.118,'c7b9aa')
  # Three small lights under the low roof connecting the left bay to the brick house.
  block(-2.51,-.71,.03,3.91,1.42,2.44,'763f32',8)
  for a in [-3.61,-2.51,-1.41]:
   glazing(a,-1.42,1.17,.98,1.16,'pair','c4b8a5')
   block(a-.52,-1.46,1.09,.061,.084,1.38,'bba994')
  block(-2.51,-1.48,1.09,3.71,.21,.076,'b6ac93')
  face([(-4.64,-1.76,2.51),(-.32,-1.76,2.51),(-.32,.08,2.91),(-4.64,.08,2.91)],'736863',3)
  block(-2.48,-1.748,2.401,4.35,.098,.124,'604d44')
 elif n=='16Г':
  for u,W in [(-2.87,.88),(-.72,.87),(2.02,2.24)]:
   glazing(x+u,0,1.03,W,1.6,'W' if W>2 else 'w','white')
   block(x+u,-.031,2.66,W+.24,.112,.118,'894732',8)
 elif n=='16Д':
  for u in [-2.49,.89]:
   glazing(x+u,0,.97,1.37,1.61,'t','white')
   for t in [-1,1]:block(x+u+t*.74,-.032,.91,.084,.093,1.76,'865133')
  block(x,-.17,2.99,w+.12,.38,.126,'694635')
  for a in [-4.94,-2.31,.48,3.21,5.21]:rod((a,-.06,2.73),(a,-.32,2.99),.042,'795036')
 else:row(lower,x,w,0,.32)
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
 if typ!='cross':
  block(x,-.065,e-.08,w+.12,.14,.088,trim)
  if n in ['1','2','9','11','13','13А','13Б','15А','16','16А','16Е','28','36','36А']:
   for j in [-1,1]:
    for q in range(1,5):
     A=x+j*w*(.31+q*.029)
     block(A,-.058,e,.039,.096,(h-e)*(.95-2*(.31+q*.029)),finish)
  if h-e>2.91 and n in ['4','6','7','8','12','14','20','28']:
   block(x,-.04,h-.86,.404,.18,.267,trim)
   for v in range(4):block(x,-.142,h-.821+.058*v,.317,.036,.03,'dark')
 if n=='24':
  # Painted vertical planks cut to both unequal slopes and around the two windows.
  for j in range(56):
   u=(j+.5)/56; A=x+w*(u-.5)
   top=e-.16+(h-e+.16)*min((w*u+.24)/(.677*w+.24),(w*(1-u)+.24)/(.323*w+.24))-.15
   cuts=[(e+.015,top)]
   for center,W,H,B,T in elevations[n]:
    if abs(A-x-w*center)<W/2+.102:cuts=[(e+.015,B-.04),(B+H+.06,top)]
   for z0,z1 in cuts:
    if z1<=z0:continue
    paint=['617e91','608299','658ba1','617d8b','658397','7192a1','64869a'][j*3%7]
    block(A,-.013,z0,w/56-.007,.027,z1-z0,paint)
 if n in ['16','16В','20','11','5','15А','9','2Б']:
  X=x+w*.39
  rod((X,1.21,e-.4),(X,1.21,h+1.17),.019,'steel')
  for z0,d0 in [(.75,.49),(.94,.35),(1.13,.22)]:block(X,1.21,h+z0,d0,.037,.036,'tin')
 if n in ['6','8','10','22','26','7','16Г','15Г']:
  block(x,-.204,e-.25,w+.3,.515,.092,rc,3)
  block(x,-.44,e-.33,w+.36,.079,.087,trim)
 if k==7:cladding_ribs(x,0,w,e,base)
 if ext=='dormer':
  # Narrow triangular attic opening projecting through the front slope.
  X=x-1.09
  block(X,1.61,e,2.52,3.82,.33,'60564a',9)
  roof(X,-.31,2.52,4.27,e+.33,h-.32,'gable','827562','524636')
  window(X,-.31,e+.34,.81,1.08,'fixed','old')
  for a in [-1,1]:rod((X+a*1.41,-.77,e+.18),(X,-.77,h-.29),.064,'887d6f')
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
   if n=='16Е' and a==-1:continue
   if n=='16' and a==-1 and y<10.4:continue
   if n=='22' and a==1 and y<2.8:continue
   if n=='16Б' and a==1 and y<9:continue
   if j==0 and (n,a) in [('16Г',-1),('34',1),('13Б',-1)]:continue
   if wing and n not in garages and a==sign and y<d*.74:continue
   glazing(side,y,1.09,1.48,1.5,'w',trim,a)
 if wing and n not in garages:
  ax=sign*w/2;front=-min(.86,max(.16,offset-(8.5 if s>0 else 10.8)))
  block(ax,d*.37+front,0,aw,d*.74,3.16,base,k)
  gutter(ax,front,aw,d*.74,3.16,"gable" if ext.startswith("garage") else "cross",rc)
  roof(ax,front,aw,d*.74,3.16,4.48,'gable' if ext.startswith('garage') else 'cross',rc,clad)
  row('g' if ext.startswith('garage') else 'Wd' if ext=='shop' else 'ww',ax,aw,front,.12)
 if n=='9':
  # A recessed loggia in the right-hand dormer, with enclosed cheeks.
  a=x+.27*w
  block(a,-.52,3.19,3.16,1.34,.19,'544234')
  for t in [-1,1]:
   X=a+t*1.51
   face([(X,-1.16,3.34),(X,0,3.34),(X,d*.31,5.12),(X,-1.16,5.12)],'736353',9)
   block(X,-1.18,3.33,.12,.13,1.82,'45382f')
  block(a,.055,3.36,3.02,.11,1.79,'4f4036',9)
  reveal(a,0,3.41,1.82,1.56,'t','98877a')
  openings.append((.11,a-.91,a+.91,3.41,4.97))
  for j in range(16):block(a+(j-7.5)*.181,-1.17,3.35,.094,.084,.82,'625143')
  for z0 in [3.39,4.14]:block(a,-1.18,z0,3.09,.135,.086,'483930')
  roof(a,-1.19,3.12,d*.51,5.12,6.36,'gable','827a72','69594b')
 elif ext.startswith('bal'):
  a=0 if n=='16Б' else x+w*.077 if n=='34' else x+({'balL':-.285,'balR':.27,'balC':0}[ext])*w
  b=1.77 if n=='15А' else min(3.1,w*.35)
  block(a,-.75,3.19,b,1.6,.18,'log')
  block(a,-1.47,4.28,b,.115,.118,'old')
  for j in range(14):block(a+(j/13-.5)*b,-1.47,3.35,.087,.09,.96,'old')
  for A in [a-b/2,a+b/2]:block(A,-1.4,.08,.14,.15,4.25,'log')
  for A in [a-b/2,a+b/2]:block(A,-1.4,4.25,.12,.12,.97,'log')
  if n=='34':
   for j in range(21):block(a+(j-10)*b/21,-1.616,3.32,.031,.048,.951,'36768a')
   for side in [-1,1]:
    block(a+side*b*.5,-.74,3.33,.092,1.57,.96,'teal',9)
    block(a+side*b*.5,-.74,4.29,.135,1.69,.062,'blue')
   block(a,-1.612,4.29,b+.14,.147,.069,'blue')
   # The open balcony is tucked under the main ridge, with no second peak.
   for side in (-1,1):
    U=a+side*1.77
    H=7.1-3.81*1.77/(w*(.5-side*.077)+.24)
    if side<0:roofpanel(U,a,H,7.1,-1.86,-.56,'295685')
    else:roofpanel(a,U,7.1,H,-1.86,-.56,'295685')
    rod((U,-1.866,H-.081),(a,-1.866,7.019),.073,'225066')
    block(a+side*1.49,-1.46,5.12,.128,.139,H-5.09,'2d656c')
   for u in [-1,1]:
    block(a+u*(b*.5-.047),-.71,4.29,.109,1.53,.89,'246060',9)
    rod((a+u*.88,-1.576,4.38),(a+u*1.49,-1.576,4.96),.037,'376066')
   block(a,.05,3.41,b,.25,1.75,'teal',9)
   window(a,-.075,3.62,1.74,1.36,'w')
   openings.extend([(plane,a-.87,a+.87,3.62,4.98) for plane in [0,.175]])
   block(a,-1.53,3.31,b,.126,.98,'teal',9)
   block(x-w*.27,-.88,2.88,w*.53,1.94,.18,'blue')
  elif n=='15А':
   block(a,-1.52,3.29,b,.131,1.01,'514134',9)
   for j in range(10):block(a+(j-4.5)*.167,-1.608,3.29,.041,.045,1,'786554')
   roof(a,-1.69,b,2.31,5.35,6.73,'gable',rc,'544434')
   rod((a,-2.16,6.56),(a,-2.16,7.16),.027,'steel')
  elif n=='16Б':
   roof(a,-1.57,b,3.98,5.15,6.92,'gable',rc,'4e372b')
   for j in range(16):block(-1.43+j*.19,-1.55,3.37,.166,.057,.83,'594236',9)
   block(0,-1.53,5.08,3.16,.183,.118,'705548')
  else:roof(a,-1.57,b,1.8,5.15,6.28,'gable',rc,clad)
 if ext in ['porch','bay','trim','store','shop','white'] and n not in ['16','15Г','26','11','24','36','16А','36А','16Е']:
  a=x if 'd' not in lower else x+w*(((lower.index('d')+.5)/len(lower)-.5)*.81+profiles[n][0])
  if ext=='bay':
   block(a,-.58,0,2.69,1.22,2.93,clad,7);window(a,-1.19,1,1.97,1.48,'W')
  else:
   for j in range(3):block(a,-.38-j*.36,0,1.86,.8,.42-.12*j,'concrete')
   for A in [a-.94,a+.94]:block(A,-1.15,0,.115,.115,2.92,'log')
  roof(a,-1.46,2.38,1.65,2.86,3.55,'gable',rc,clad)
 if ext=='frame':
  for j in range(1+round(w/1.82)):
   a=x-w/2+j*w/round(w/1.82)
   block(a,-.63,0,.107,.107,h+.13,'pine')
   if j%2==0:rod((a,-1.34,.1),(a+1,-.62,3.65),.058,'pine')
  for z in [1.12,3.3,5.68,6.81]:block(x,-.64,z,w,.17,.112,'pine')
 for u,v,dh,material in stacks.get(n,[]):
  stove(x+w*u,d*v,h+dh,material)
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
 1:[(-319,-319,1.8,'green'),(-312,-311.9,1.72,'old'),(-300.28,-299.8,1.84,'brown'),(-281,-279,1.73,'pine'),(-257,-258,1.97,'wine'),(-236.65,-236.6,1.8,'brick'),(-215.2,-214,1.9,'green'),(-183.5,-182,1.52,'old'),(-161,-160,1.71,'concrete'),(-138,-138.9,1.87,'old'),(-119,-118.4,1.91,'brown'),(-99,-98,1.81,'888780'),(-78.3,-78.3,1.65,'old'),(-69.3,-69.3,1.66,'old'),(-39,-42.2,1.67,'steel'),(-20,-20.4,1.83,'brown'),(-2,-2.5,1.61,'old'),(19.77,19.74,1.78,'wine'),(41.8,41.8,1.76,'wine'),(50.3,50.3,1.74,'blue'),(78.4,79,1.66,'pine'),(103,104,1.43,'old'),(138,138.9,1.72,'steel'),(160,159.8,1.34,'log'),(179,177,1.87,'brick'),(202,202.4,1.76,'brick'),(217.87,218.15,1.8,'wine'),(242,241,1.89,'green'),(261.85,262,1.77,'log'),(287,286.1,1.93,'white'),(314.47,314.47,1.86,'tin')],
 -1:[(-319,-319,1.85,'concrete'),(-287.51,-287.51,1.79,'log'),(-254,-255,1.87,'steel'),(-208,-208,1.68,'old'),(-172,-171,1.72,'tin'),(-134,-133,1.8,'wine'),(-103,-103,1.91,'brown'),(-78.4,-78.4,1.75,'wine'),(-69.4,-69.4,1.79,'old'),(-44,-44.3,1.47,'brick'),(-24,-23,1.87,'log'),(-2,-2.4,1.48,'old'),(12.7,15,1.86,'green'),(41.7,41.7,1.67,'green'),(50,50,1.62,'old'),(79,78,1.76,'old'),(101.29,102.2,1.87,'steel'),(119.4,120.8,1.77,'brown'),(145,144.1,1.48,'blue'),(163,162.6,1.69,'old'),(181,182,1.7,'green'),(204.55,204,1.66,'brick'),(221,220,1.53,'blue'),(242,242.6,1.76,'old'),(258,257,1.78,'brown'),(275,273.9,1.82,'log'),(288.2,287.9,1.74,'steel'),(313,313,1.31,'green')]
}
for side,edges in lotEdges.items():
 for name,X,Z,p in doors:
  if X*side<=0:continue
  # Each address must occupy its own interval, including on the rear line.
  for end in (0,1):
   assert any(a[end]<Z<b[end] for a,b in zip(edges,edges[1:])),name
def rearDepth(z):
 return 37 if s>0 and z==314.47 else 47 if s<0 and z in (-287.51,-254) else 43
def divider(z0,z1,h,matName):
 global Z,offset
 Z=z0;offset=8.1 if s==1 else 20.25 if z0==313 else 10.4
 length=rearDepth(z0)-offset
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
# Roof centres in the same grid as 92.jpeg (6 px/m). Use secondary strips
# only where an outline is unclear. Roof pitches and doors are estimates.
yardRoofs=[
 (36.41,-109.31,17.1,7.44,3.27,'adafaa','long18'),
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
 block(x+.32,-.103,.94,.13,.06,.044,'tin')
 if w>=4.25:glazing(w*.207,0,1.01,min(w*.27,1.6),.86,'w','b6b4a2')
 if shape=='hip':
  glazing(w*.5,d*.45,1.07,1.5,1.46,'w','trim',1)
  glazing(-w*.5,d*.5,1.07,1.5,1.46,'w','trim',-1)

def long_building18():
 # Outline from the Yandex strip. The owner confirmed a single covered building.
 # The wall openings and the fall of the roof cannot be measured from above.
 L,R=-8.55,8.55
 wall='4b3230'
 def bay(l,r,y,d,e,rise,color):
  w=r-l;x=(l+r)/2
  block(x,y+d/2,-.06,w+.06,d+.06,.31,'concrete')
  block(x,y+d/2,.25,w,d,e-.25,wall,9)
  block(x,y+d-.045,e,w,.09,rise,wall,9)
  for a in [l,r]:
   face([(a,y,e),(a,y+d,e),(a,y+d,e+rise)],wall,9)
  y0=y-.31;y1=y+d+.19
  def edge(a,b):return (a,b,e+.021+rise*(b-y)/d)
  face([edge(l-.18,y0),edge(r+.18,y0),edge(r+.18,y1),edge(l-.18,y1)],color,3)
  for j in range(round(w/.78)+1):
   a=l+w*j/round(w/.78)
   rod(edge(a,y0),edge(a,y1),.019,'aaa9a1')
  for a in [l-.18,r+.18]:rod(edge(a,y0),edge(a,y1),.067,'737573')
  # Deep shadow under the folded lip and visible purlins under the light sheet.
  block(x,y-.127,e-.139,w+.31,.34,.087,'302625')
  block(x,y-.036,.25,w,.088,.14,'312724')
  for j in range(round(w/1.94)):
   u=l+.53+j*1.94
   block(u,y-.073,e-.42,.127,.148,.326,'43302b')
  for j in range(3):
   block(x,y-.021,e-.26-.145*j,w,.051,.041,'392a28')
  block(x,y0,e-.154,w+.4,.102,.164,'686156')
  pipe([(l-.15,y0-.04,e-.15),(r+.11,y0-.04,e-.15)],.068,'98948a')
  for j in range(round(w/.84)):
   u=l+.32+j*.84
   rod((u,y,e-.32),(u,y0,e-.18),.038,'665b50')
  a=l+.11
  pipe([(a,y0,e-.14),(a,y-.11,e-.46),(a,y-.11,.32),(a,y-.39,.14)],.058,'807c74')
  for z in [.53,1.97]:block(a,y-.096,z,.167,.16,.041,'554c43')
 bay(L,R,0,7.44,3.27,.78,'adafaa')
 bay(1.46,7.42,-2.06,2.06,2.84,.32,'a0a29b')
 for a in [-8.28,-5.77,-2.87,.94,7.84]:block(a,-.045,.24,.113,.128,2.882,'352b28')
 for a,y in [(-4.46,0),(3.36,-2.06)]:
  reveal(a,y,.13,1.07,2.05,'d','625243')
  block(a,y-.29,.02,1.31,.62,.137,'8d887d')
  for z in [.48,1.91]:block(a-.39,y-.015,z,.21,.052,.044,'413934')
 for a,y in [(-6.96,0),(-.94,0),(5.65,-2.06)]:
  glazing(a,y,1.12,1.31,.89,'pair','8c8375')
  block(a,y-.055,1.065,1.45,.16,.059,'888577')
def broadcast():
 # Silhouette ratios estimated from panoramas 11, 16, 21 and 26.
 red,white='a22a23','efe9d9'
 def corner(i,y):
  r=max(1.47,9.3-.066*y)
  a,b=[(-1,-1),(1,-1),(1,1),(-1,1)][i%4]
  return a*r,b*r,y
 for i in range(4):
  x,y,_=corner(i,0)
  block(x,y,0,2.4,2.4,1.56,'concrete')
 for j in range(18):
  y=j*7
  c=red if j//2%2==0 else white
  for i in range(4):
   a,b=corner(i,y),corner(i+1,y)
   u,v=corner(i,y+7),corner(i+1,y+7)
   rod(a,u,.28-.007*j,c);rod(a,b,.136,c)
   rod(a,v,.087,c);rod(b,u,.087,c)
   if j<10:
    rod(tuple((k+l)*.5 for k,l in zip(a,b)),tuple((k+l)*.5 for k,l in zip(u,v)),.086,c)
  for t in [-.42,.42]:rod((t,0,y),(t,0,y+7),.067,c)
  for l in range(14):rod((-.42,0,y+l*.5),(.42,0,y+l*.5),.041,c)
 for y in [28,35,63,77,119,126]:
  c=red if y in (28,35,63,119) else white
  r=abs(corner(0,y)[0])+1.12
  for i in range(4):
   def rail(i,h):
    a,b,_=corner(i,y)
    return math.copysign(r,a),math.copysign(r,b),y+h
   for h in [0,.38,1.54]:rod(rail(i,h),rail(i+1,h),.159 if h<1 else .068,c)
   for j in range(6):
    x,z,_=[a+(b-a)*j/6 for a,b in zip(rail(i,0),rail(i+1,0))]
    rod((x,z,y),(x,z,y+1.54),.066,c)
   if y in [63,77,119]:
    x,z,_=rail(i,0);block(x,z,y+.6,.62,.65,2.51,'dddaca')
 for j in range(5):
  c=[white,red,white,red,white][j]
  y=126+j*7
  for i in range(4):
   def point(i,h):
    x,z,_=corner(i,126)
    return x*.67,z*.67,y+h
   rod(point(i,0),point(i,7),.15,c)
   rod(point(i,0),point(i+1,7),.093,c)
   for h in [0,2.3,4.6]:rod(point(i,h),point(i+1,h),.091,c)
 rod((0,0,125),(0,0,166),.32,red)
 rod((0,0,166),(0,0,171),.148,white)
 for h in [63,119,161,171]:block(0,0,h,.71,.71,.54,red,13)

for n,X,Z,poly in doors+[('Телебашня',1,368,[(0,365),(1,371)]),('Каркас у Янгеля',17.6,299.5,[(12.4,294.3),(24.9,304.7)])]+[('Раздел '+str(t)+' / '+str(item[0]),t,item[0],[(0,0),(1,1)]) for t in lotEdges for item in lotEdges[t]]+[
 ('Двор '+str(i),a,b,[(abs(a)-d/2,b-w/2),(abs(a)+d/2,b+w/2)]) for i,(a,b,w,d,*_) in enumerate(yardRoofs)]:

 s=1 if X>0 else -1
 offset=min(abs(a) for a,b in poly);depth=max(abs(a) for a,b in poly)-offset
 width=max(b for a,b in poly)-min(b for a,b in poly)
 if n=='22':offset+=3.11;depth-=3.11
 if n=='13Б':width-=1.65;Z-=.825
 if n=='36А':width-=.24;Z-=.07
 if n=="34":offset+=1.46
 verts=[];faces=[];parts=[];openings=[];sideOpenings=[];ext=""
 if n.startswith('Раздел '):
  edges=lotEdges[s]
  idx=next(i for i,item in enumerate(edges) if item[0]==Z)
  divider(*edges[idx])
  if idx+1<len(edges) and not (-79<Z<-75 or (s>0 and 40<Z<45)):
   # Rear run between actual divider ends, independent of the front openings.
   start,end=edges[idx][1],edges[idx+1][1]
   a=s*(start-Z);b=s*(end-Z);y=rearDepth(Z)-offset;Y=rearDepth(edges[idx+1][0])-offset
   col=edges[idx][3]
   timber=col in ['old','pine','log','brown']
   h=edges[idx][2]-.06
   face([(a,y,-.02),(b,Y,-.02),(b,Y,h),(a,y,h)],col,9 if timber else 8 if col in ['brick','concrete'] else 2)
   rod((a,y,h),(b,Y,h),.036,'dark')
   N=math.ceil((end-start)/3)
   for j in range(1,N):
    t=a+(b-a)*j/N
    block(t,y+(Y-y)*j/N,-.01,.108,.122,h+.1,'old' if timber else 'steel')
 elif n.startswith('Двор ') and abs(Z+109.31)<.01:long_building18()
 elif n.startswith('Двор ') and abs(Z+122.7)<.01 and s==1:
  garageBay(0,0,width,depth,2.69,'805a41','4b3935','6f4740',9)
  for j in range(3):block(-2.5,depth*(j+.5)/3,.06,.12,.137,2.74,'old')
 elif n.startswith('Двор '):yardbuilding(*yardRoofs[int(n.split()[-1])][2:])
 elif n=='Телебашня':broadcast()
 elif n=='Каркас у Янгеля':worksite()
 elif n=='21':frame_building(width,depth,7.42,'form')
 elif n=="17":storefront()
 elif n=="18":mansard()
 else:make()
 if n=='5':
  # Red window surround and the recessed side addition in panorama 19.
  A=.825+.07*(width-1.65)
  for t in [-1,1]:
   block(A+t*.872,-.053,3,.196,.146,1.84,'692535')
  for H in [3,4.69]:block(A,-.059,H,1.92,.17,.146,'67232c')
  block(-3.06,-.88,2.52,3.64,1.82,.122,'5e3a32')
  for t in [-4.78,-1.34]:block(t,-1.66,.08,.102,.136,2.46,'533330')
  face([(-4.99,-1.96,2.68),(-1.11,-1.96,2.68),(-1.11,.03,3.19),(-4.99,.03,3.19)],'763f37',3)
 if n=='7':
  block(0,-.8,.02,1.74,1.57,2.61,'d0bfa4',7)
  reveal(0,-1.585,.12,1.19,2.35,'d','brown')
  roof(0,-1.58,1.78,1.61,2.63,3.53,'gable','7a4930','b99772')
  for t in [-.848,.848]:block(t,-1.59,.01,.096,.156,2.64,'723d2c')
 if n=='4':
  # Recessed passage beneath the smaller roof between garage and house.
  roof(-5.46,-.89,2.42,4.05,2.72,3.69,'cross','78343a','714c39')
  for A in [-6.57,-4.42]:
   block(A,-.84,.01,.124,.147,2.74,'513d31')
   rod((A,-.84,2.22),(A+(.43 if A<-5 else -.43),-.84,2.7),.053,'684838')
  block(-5.46,2.95,0,2.26,.17,2.75,'513829',9)
  block(-5.46,-.84,2.51,2.31,.157,.21,'614537')
 if n=='16':
  # Chamfered trim follows the dark attic opening.
  for u in [-1,1]:
   block(u*.795,-.053,3.33,.142,.13,1.39,'867c68')
   for j in range(4):block(u*(.795-j*.067),-.062,4.71+j*.083,.185,.147,.089,'948a7b')
   for i in range(15):
    A=1.02+i*.247
    rod((u*A,-.043,3.32),(u*(A-.46),-.043,3.71+(4.5-A)*.44),.029,'665849')
  block(0,-.045,5.018,1.25,.134,.125,'837c68')
  face([(-5.57,-.76,3.047),(5.57,-.76,3.047),(5.57,0,3.256),(-5.57,0,3.256)],'6c5142',3)
  # Narrow guard bars and projecting hood under the attic ridge.
  for u in [-.56,-.28,0,.28,.56]:block(u,-.19,3.19,.042,.053,.84,'9b9285')
  block(0,-.19,4.02,1.68,.084,.085,'9b9285')
  for i in [-1,1]:
   rod((0,-.26,5.64),(i*.97,-.26,4.87),.086,'806f5e')
   rod((i*.97,-.26,4.87),(i*.81,-.26,4.65),.058,'806f5e')
  # Blue sheet-metal box visible beside the veranda in panoramas 9 and 10.
  # The use of this object is unknown. Its base is hidden by the fence.
  u=-9.06;v=5.52;w=1.84;d=3.63
  block(u,v+d/2,.055,w,d,1.815,'405e70',2)
  block(u,v-.03,.22,w-.16,.091,1.61,'243c49')
  for z0 in [.16,1.06,1.81]:block(u,v-.084,z0,w,.066,.059,'415264')
  for k0 in [-1,1]:
   X=u+k0*w/2
   block(X,v+d/2,.138,.049,d,.097,'364856')
   for j in range(4):block(X,v+j*d/3,.111,.063,.071,1.772,'506978')
  def hood(a,b,z0):
   return (u+a*(.988-.263*z0),v-.114+b*(d+.228)+(.643-b*1.286)*z0,1.89+.873*z0)
  for j in range(9):
   t=-1+2*j/9;T=t+2/9
   tone=['825236','bc9a74','ab7751','986145','406584','597988','9a6141','a9784b','794329'][j]
   for f in [0,1]:face([hood(t,f,0),hood(T,f,0),hood(T,f,1),hood(t,f,1)],tone,3)
   face([hood(t,0,1),hood(T,0,1),hood(T,1,1),hood(t,1,1)],tone,3)
   rod(hood(t,0,0),hood(t,0,1),.012,'634b3b')
  for k0 in [-1,1]:
   face([hood(k0,0,0),hood(k0,1,0),hood(k0,1,1),hood(k0,0,1)],'456982',3)
   for h0 in [0,1]:rod(hood(k0,0,h0),hood(k0,1,h0),.033,'424e51')
   rod(hood(k0,0,0),hood(k0,0,1),.026,'684535')
  for j in range(15):
   x0=u-.86+j*.119
   height=.08+.21*math.cos(j*2.18)**2
   face([(x0,v-.098,1.88),(x0+.067,v-.098,1.88),(x0+.03,v-.098,1.88-height)],'7e5137')
  veranda16()
  glazing(0,0,3.23,1.41,1.73,'fixed','old')

  for u in [-.33,.33]:block(u,.054,3.23,.055,.049,1.73,'old')
  block(0,.047,4.7,1.36,.06,.053,'old')
 if n=='22':
  for a in [-6.6,-4.01,-1.34,.9]:
   block(a,-1.7,2.68,.125,3.6,.137,'old')
  face([(-7.13,-3.47,2.76),(2.07,-3.47,2.76),(2.07,.04,3.151),(-7.13,.04,3.151)],'8e8272',3)
  garageBay(4.59,-3.57,5.13,5.8,3.21,'a29a8c','44362e','aaa69c')
  block(-2.51,-3.29,.01,9.03,.22,2.63,'9b8872',8)
  for j in range(3):
   for t in range(27):
    a=-6.93+t*.326+.157*(j%2)
    block(a,-3.405,.012+j*.109,.32,.053,.101,'894933' if (t+j)%3 else '774531')
  for j in range(6):
   block(-4.55,-3.68-j*.086,.05+j*.053,2.16+.13*j,.23,.048,'594739')
  block(1.34,-3.59,.05,.59,.131,1.05,'664635')
  for a in [-5.13,-1.29]:
   block(a,-3.43,.57,2.61,.07,1.54,'7d7670',8)
   block(a,-3.47,2.114,2.81,.12,.17,'806b5b')
  # Exposed, wavy sheet edges over the blocked wall and the garage.
  for l,r,y,e,peak in [(-7.23,2.07,-3.72,2.84,3.291),(1.857,7.38,-3.99,3.34,3.955)]:
   count=round((r-l)/.164)*4
   for j in range(count):
    def pt(i,b):
     return (l+(r-l)*i/count,b,e+(peak-e)*(b-y)/(-y)+.023*math.sin(i*math.pi/2))
    face([pt(j,y),pt(j+1,y),pt(j+1,.1),pt(j,.1)],'898174',3)
    a,b=pt(j,y),pt(j+1,y)
    face([a,b,(b[0],y,b[2]-.043),(a[0],y,a[2]-.043)],'514b40')
  block(-2.49,-3.3,2.64,9.24,.74,.114,'565145',3)
 if n=='16Б':
  # Low asymmetric right volume and enclosed gable balcony.
  block(5.52,4.37,.1,3.22,8.74,2.84,'817668',8)
  face([(3.81,-.32,4.18),(7.52,-.32,3.04),(7.52,9,3.04),(3.81,9,4.18)],'tin',3)
  face([(3.91,0,2.94),(7.14,0,2.94),(7.14,0,3.05),(3.91,0,4.11)],'old',9)
  glazing(5.72,0,1.19,1.35,1.25,'w','trim')
  for a in [-1.46,1.46]:block(a,-.81,3.37,.085,1.48,.93,'log',9)
  for a in [-1.46,1.46]:block(a,-.72,4.3,.09,1.49,.86,'4e392e',9)
  for j in range(3):glazing(-.85+.85*j,-1.47,4.39,.82,.71,'fixed','old')
  for j in range(7):block(-1.287+j*.429,-1.491,4.27,.042,.069,.86,'old')
 if n=='15Е':
  # Slim black stack emerging from the light gable roof.
  pipe([(-2.43,3.42,3.91),(-2.43,3.42,5.93)],.112,'413b39')
  pipe([(-2.43,3.42,5.76),(-2.43,3.42,5.946)],.147,'56514d')
  block(-2.43,3.42,6.03,.389,.39,.056,'373431')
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
 if n=='18':
  for j in range(3):block(-.91,.307-j*.33,.04,1.47,.37,.247-.058*j,'concrete')
 if n=='15А':
  for u in [-3.61,-1.23,1.23,3.61]:
   for t in [-1,1]:block(u+t*.68,-.168,1.01,.31,.061,1.53,'655346',9)
 if n in ['26','28','16А','24']:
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
 if n=='2':
  # Blank, weathered timber end above the deep front shadow.
  for j in range(48):
   u=(j+.5)/48
   section=width-6.2
   u0=-3.1+(u-.5)*section
   z1=3.08+min(1,u/.17,(1-u)/.203)*3.34
   block(u0,-.015,3.22,section/48-.008,.034,z1-3.22,['483527','584339','513a2e','4d372c'][j%4])
 if n=='20':
  # Scaffold against the unfinished gable.
  for u in [-3.86,-1.31,1.21,3.78]:
   block(u,-.76,.04,.067,.067,5.07,'steel')
   for z in [2.41,4.62]:rod((u,-.76,z),(u,-.046,z+.14),.035,'steel')
  for z in [2.41,4.62]:
   block(0,-.42,z,7.86,.73,.079,'old')
   block(0,-.803,z+.57,7.86,.061,.057,'steel')
  for a in [-3.86,1.22]:rod((a,-.77,.16),(a+2.55,-.77,2.42),.023,'steel')
  # Exposed sheathing on the unfinished mansard facing the street.
  for j in range(7):
   z=3.21+.42*j;span=width*(.96-.087*j)
   block(0,-.077,z,span,.08,.033,'dark')
  for a in [-2.6,-1.34,.3,1.8]:
   block(a,-.127,3.21,.041,.046,2.63-.15*abs(a),'steel')
 if n in ['24','16Д','15Г','15А','13Б','11']:
  # Projecting lean-tos, with independent eaves, walls and posts.
  dx,w,d,h,style={
   '22':(2.6,6.43,.78,3.02,'block'),'24':(2.92,4.14,2.65,3.04,'plank'),
   '16Д':(-5.41,4.92,1.9,2.76,'open'),'15Г':(1.47,6.64,6.38,2.68,'green'),
   '15А':(4.26,4.54,2.35,2.86,'plank'),'16':(-3.06,5.09,2.07,2.69,'open'),
   '13Б':(6.39,5.41,2.26,3.19,'plank'),'11':(4.29,3.37,2.81,2.54,'open')}[n]
  left=dx-w/2;right=dx+w/2
  paint={'block':'918675','plank':'776353','doors':'573b2c','green':'21503d','open':'654432'}[style]
  if n=='24':paint='b6aea0'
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
  if style!='green':
   for a in [left,right]:
    block(a,-d-.04,0,.139,.18,h+.082,'old' if style!='green' else 'green')
    face([(a,-d,h),(a,0,h),(a,0,h+.66)],paint,9)
   face([(left-.2,-d-.36,h),(right+.2,-d-.36,h),(right+.2,.21,h+.78),(left-.2,.21,h+.78)],'green' if style=='green' else 'tin',3)
   block(dx,-d-.35,h-.1,w+.41,.18,.16,'green' if style=='green' else 'dark')
  if n=='24':
   reveal(2.48,-d,1.12,1.87,1.2,'w','b6b0a1')
   for j in range(6):block(4.21,-d-.046,.34+j*.395,.68,.093,.063,'514437')
  if n=='16Д':
   for A in [left+.11,right-.11]:
    rod((A,-d,2.17),(A+(.52 if A<dx else -.52),-d,2.72),.048,'66432d')
   for j in range(12):block(left+.18+j*.24,-d,.26,.125,.06,1.04,'835738')
   block(left+1.5,-d,1.29,3.04,.136,.096,'503425')
  if n=='15А':
   for u in [3.15,4.39]:
    reveal(u,-d,1.02,1.08,1.44,'w','786656')
    for t in [-1,1]:block(u+t*.566,-d-.073,.87,.074,.125,1.66,'54473c')
   block(3.77,-d-.101,.888,2.57,.156,.085,'49372e')
   for j in range(7):block(5.96,-d-.068,.21+j*.358,.834,.092,.064,'453a31')
  if style=='doors':
   for j in [-1,1]:
    block(dx+j*1.14,-d-.09,.06,2.21,.1,2.46,'6a5b4b')
    for l in [.74,1.89]:block(dx+j*1.14,-d-.158,l,2.06,.08,.94,'98896e')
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
  # The glass bay rises into a gable. The lower wings have separate eaves.
  C=X-1.6
  for sign in [-1,1]:
   roofpanel(C,C+sign*5.58,10.06,6.65,-.99,13.63,'665650')
   for y in [-.63,13.43]:
    rod((C,y,10),(C+sign*5.58,y,6.61),.129,'dad6c8')
    rod((C,y,9.73),(C+sign*5.53,y,6.35),.061,'55473d')
   end=X+sign*(w*.5+.32)
   face([(C+sign*5.1,-.48,6.69),(end,-.48,6.69),(end,13.47,7.36),(C+sign*5.1,13.47,7.36)],'52443c',3)
   rod((C+sign*5.1,-.48,6.69),(end,-.48,6.69),.093,'b2aba0')
   face([(C,-.04,9.76),(C+sign*3.16,-.04,7.82),(C+sign*3.16,-.04,6.4),(C,-.04,6.4)],'glass',10)
   face([(C+sign*3.16,0,6.4),(C+sign*3.16,0,7.82),(C+sign*5.47,0,6.4)],'624833',9)
   face([(C,13.2,6.4),(C+sign*5.55,13.2,6.4),(C,13.2,9.95)],'795740',9)
   for j in range(11):
    u=C+sign*(3.28+j*.2)
    block(u,-.077,6.44,.05,.083,1.42-.122*j,'a07550')
  for j in range(-3,4):
   u=C+j*1.049
   block(u,-.101,.09,.062,.1,9.64-.639*abs(j),'b6b5ab')
  for z in [6.43,7.58,8.7]:
   block(C,-.115,z,min(6.32,(9.75-z)*3.24),.108,.061,'bebeb3')
  for j in range(15):
   a=X+(j-7)*2.22
   if abs(a-C)<3.15:continue
   block(a,-.9,.05,.101,.1,7.72,'pine')
   if j%2==0:rod((a,-1.36,.1),(a+1.71,-.92,3.41),.047,'pine')
  for v in [2.78,4.45,6.34]:
   for lo,hi in [(X-w/2,C-3.18),(C+3.18,X+w/2)]:
    block((lo+hi)/2,-.85,v,hi-lo,.59,.081,'old')
    for j in range(2):block((lo+hi)/2,-1.147,v+.43+j*.36,hi-lo,.055,.107,'8b7257')
 if n=='35':
  # Narrow cream entry building next to the workshop (panorama 3).
  A=s*(-299.08-Z);B=10.52-offset
  block(A,B+1.44,.02,4.42,2.88,5.02,'d3c395',7)
  roof(A,B,4.42,2.88,5.04,6.97,'cross','465534','d3c395')
  block(A,B-.39,4.92,4.98,.18,.15,'e4ded0')
  for a,w in [(-1.85,.49),(.24,.95)]:reveal(A+a,B,3.58,w,1.12,'fixed','white')
  for i in range(46):
   u=i*.096-2.16
   block(A+u,B-.012,.05,.018,.033,3.39 if u<.83 else 4.92,'baac85')
  C=A-.82
  block(C,B-.42,.04,2.12,.86,2.46,'d4c494',7)
  reveal(C,B-.85,.13,.99,2.34,'d','6c5d49')
  block(C,B-1.08,.01,1.72,.63,.141,'8a8075')
  roof(C,B-.86,2.12,.86,2.5,3.64,'gable','465534','465534')
  block(C,B-1.22,2.41,2.78,.157,.116,'eee5db')
  pipe([(A+2.07,B-.37,5.01),(A+2.07,B-.09,4.65),(A+2.07,B-.09,.31),(A+2.07,B-.28,.17)],.048,'60594a')
  for h in [.83,2.94,4.39]:block(A+2.07,B-.089,h,.154,.14,.044,'steel')
  # Low green roof above the moulded enclosure toward the junction.
  T=s*(-310.3-Z)
  block(T,B+2.7,0,16.22,5.13,2.09,'655748',9)
  roof(T,B+.14,16.22,5.13,2.09,3.19,'cross','265546','455345')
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
  # Recessed loggia and vertical burgundy skirting at the corner.
  block(-3.2,-1.505,3.17,3.03,.156,1.07,'703b40',9)
  for j in range(17):block(-4.64+j*.179,-1.609,3.17,.029,.045,1.07,'492f32')
  for u in [-4.71,-1.71]:block(u,-.76,3.17,.134,1.55,1.06,'703b40',9)
  block(-3.21,-.77,3.04,3.28,1.68,.153,'493631')
  block(-3.21,-.77,5.79,3.38,1.78,.148,'51352c')
  for a in [-4.71,-1.71]:
   block(a,-1.5,.03,.148,.16,5.8,'603b34')
   block(a,-1.49,0,.27,.28,.36,'concrete')
  block(-3.21,-1.55,4.21,3.2,.17,.078,'47292b')
  block(-3.21,-.78,5.94,3.41,1.94,.07,'brown',3)
  for a in [-.96,1.61]:
   block(a,-.065,4.38,.073,.143,.27,'dark')
   for v in [4.42,4.56]:block(a,-.16,v,.104,.094,.079,'cream')
  for i in range(12):
   def line(t):return (-.96+2.57*t,-.217,4.53-.43*t*(1-t))
   rod(line(i/12),line((i+1)/12),.013,'dark')
  # Chamfered entrance, hipped corrugated roof and dormer, panoramas 22/23.
  L,R=-14.42,-6.86
  F,B=-.92,5.68
  cut=1.36
  poly=[(L+cut,F),(R,F),(R,B),(L,B),(L,F+cut)]
  for i,(a,b) in enumerate(poly):
   c,d=poly[i-1]
   face([(c,d,.01),(a,b,.01),(a,b,3.12),(c,d,3.12)],'b58583' if i in (0,1) else '988673',4)
  peak=(-10.7,2.38,5.18)
  corners=[(L-.51,F-.56,3.09),(R+.37,F-.56,3.09),(R+.37,B+.28,3.09),(L-.51,B+.28,3.09)]
  for i,P in enumerate(corners):
   Q=corners[i-1]
   face([P,Q,peak],'39796b',3)
   rod(P,Q,.056,'28453c');rod(P,peak,.053,'517761')
   for j in range(1,38):
    V=Vector(P).lerp(Vector(Q),j/38)
    rod(V,V.lerp(Vector(peak),.97),.013,'4e7965')
  a=L-.02
  face([(a,1.84,3.43),(a,3.08,3.43),(a,2.46,4.33)],'232426')
  for t in [1.84,3.08]:
   face([(a,t,3.43),(a,2.46,4.33),(L+2.33,2.46,4.53),(L+1.53,t,3.96)],'316351',3)
   rod((a,t,3.43),(a,2.46,4.33),.047,'547566')
  # Entrance faces both roads. Local u follows the diagonal, d points out.
  def corner(u,d,z):
   return (L+cut/2+(u-d)*.7071,F+cut/2-(u+d)*.7071,z)
  def panel(lo,hi,z,h,d,col,k=4):
   face([corner(lo,d,z),corner(hi,d,z),corner(hi,d,h),corner(lo,d,h)],col,k)
  panel(-.77,.77,.14,2.55,.037,'d8d1c1')
  panel(-.44,.59,.79,2.22,.054,'glass',10)
  panel(-.65,-.5,.4,2.23,.054,'glass',10)
  for u in [-.74,-.47,.64,.74]:rod(corner(u,.082,.16),corner(u,.082,2.43),.034,'white')
  rod(corner(-.31,.148,1),corner(-.31,.148,1.4),.026,'steel')
  for h,col in [(.02,'24445b'),(.172,'717573')]:
   face([corner(u,d,h) for u,d in [(-1,0),(1,0),(1,.92),(-1,.92)]],col)
  for u in [-1,1]:face([corner(u,d,h) for d,h in [(0,0),(.92,0),(.92,.172),(0,.172)]],'24445b')
  panel(-1,1,0,.172,.92,'264d70')
  for j in range(23):
   block(-12.4,F-.067,.73+j*.072,1.18,.108,.068,'bbb6ac')
   block(L-.073,1.12,.68+j*.074,.116,1.2,.069,'aaa69e')
  block(-12.4,F-.123,2.37,1.28,.222,.174,'ded7ca')
  block(L-.133,1.12,2.35,.24,1.28,.156,'d1cac0')
  for a in [-11.72,-8.19]:block(a,F-.068,.06,.098,.156,2.92,'563d37')
  for Y in [2.77,4.98]:
   block(L-.241,Y,2.04,.49,.79,.69,'afaba1')
   for j in range(13):block(L-.498,Y-.293+j*.049,2.12,.027,.02,.51,'706f66')
   pipe([(L-.22,Y+.38,2.29),(L-.22,Y+.46,1.8),(L-.12,Y+.46,.41)],.028,'steel')
  block(-7.49,-1.57,.06,1.32,.83,2.94,'967985')
  block(-7.49,-1.66,2.97,1.49,1.12,.112,'524654')
  for j in range(28):block(-7.49,-2.002,.15+.083*j,1.19,.066,.077,'bbb4ac')
  block(-7.49,-2.23,.014,1.54,.58,.124,'6d6257')
 if n=='26':
  block(-15.3,3.55,.09,4.3,5.6,4.9,'9b7361',8)
  roof(-15.3,.75,4.3,5.6,4.99,6.92,'gable','green','green')
  reveal(-15.3,.75,2.57,1.11,1.75,'t','white')
  glazing(-13.15,3.21,2.6,1.85,1.56,'fixed','trim',1)
  gutter(-15.3,.75,4.3,5.6,4.99,'gable','green')
 if n=='15Б':
  for a in [-11.6,-7.36,-1.43,5.46]:
   block(a,10.34-offset,.05,.106,.126,2.63,'81735d')
  Y=10.47-offset
  for x0 in [-11.6,-7.36,-1.43,5.46]:
   for i in range(4):block(x0,Y-.123,.31+.57*i,.172,.051,.054,'82796d')
  for j in range(89):
   a=-11.47+j*.188
   block(a,Y-.177,2.755,.031,.067,.71,'285044' if j%3 else '244438')
  block(-3.06,Y-.192,3.46,17.23,.179,.093,'b39761')
  block(-3.06,Y-.187,2.68,17.24,.148,.073,'a88852')
  face([(-11.82,Y-.38,3.58),(5.63,Y-.38,3.58),(5.63,Y+6.84,3.12),(-11.82,Y+6.84,3.12)],'646359',3)
  for i in range(56):
   A=-11.67+i*.31
   rod((A,Y-.38,3.589),(A,Y+6.84,3.129),.016,'807b69')

 if n=='13А':
  X=6.565
  Y=10.63-offset
  block(X,Y+2.34,0,3.36,4.68,2.48,'674b37',9)
  for i in [-1,1]:
   u=X+i*.799
   block(u,Y-.065,.062,1.571,.135,2.202,'828178')
   for t in [-.74,.74]:block(u+t,Y-.148,.061,.042,.054,2.226,'494945')
   for z in [.109,2.221]:block(u,Y-.148,z,1.522,.063,.045,'524d45')
   for z in [.236,1.862]:pipe([(u+i*.77,Y-.207,z),(u+i*.77,Y-.207,z+.152)],.031,'47382d')
  block(X,Y-.227,1.061,.497,.055,.047,'473931')
  for v in [Y,Y+4.68]:face([(X-1.68,v,2.47),(X+1.68,v,2.47),(X+1.68,v,3.87),(X-1.68,v,2.52)],'655041',9)
  roofpanel(X-1.8,X+1.84,2.56,3.986,Y-.36,Y+5.06,'6a5a51')
  pipe([(X+1.39,Y+.123,3.59),(X+1.39,Y+.123,4.29)],.067,'tin')
  block(X+1.39,Y+.123,4.35,.245,.21,.044,'steel')
  for a in (-1.63,.88):block(a,-.045,6.34,.142,.118,.123,'342923')
  for a in [-4.83,4.03]:block(a,-.066,.12,.086,.128,3.15,'4a3228')
 for spec in garages.get(n,[]):garage(*spec)
 cut_openings()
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
   out.extend(struct.pack('<hhhBBBB',round(s*(offset+v)*100),round(y*100),round((Z+s*u-(368 if n=="Телебашня" else 0))*100),*tint,k+(20 if n=="Телебашня" else 0)))
assert len(models)==len(doors)-1
print('Recessed glazing:',glassCount)
Path('houses.bin').write_bytes(out)
Path('frontages.json').write_text(json.dumps([[1 if X<0 else 0,z,w,n] for n,X,Z,p in doors for z,w,*_ in garages.get(n,[])]+[[1,103.335,3.38,'13А']],ensure_ascii=False))
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.color_type='MATERIAL';view.shading.show_cavity=True
   view.region_3d.view_location=(0,-110,2)
   view.region_3d.view_distance=55
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Yunosti-v17.blend').resolve()),compress=True)

def audit_scene():
 # Compare separate buildings, yards and boundaries. Adjacent fence ends meet.
 from mathutils.bvhtree import BVHTree
 bpy.context.view_layer.update()
 # No tall geometry may remain in the approach from the closed right gate.
 home=bpy.data.objects['Юности 18']
 panes18=[f.center for f in home.data.polygons if home.data.materials[f.material_index]['kind']==10]
 assert all(q.x>-7.5 for q in panes18), 'blind wall on no.20 side'
 assert len([q for q in panes18 if q.x>6 and q.z>4])==2
 assert not any(v.co.x>7.05 and v.co.y<6.4 and v.co.z>.48 for v in home.data.vertices)
 rear=bpy.data.objects['Юности Двор 0']
 assert rear.dimensions.x>17 and rear.dimensions.y>9 and rear.location.x>30
 trees={}
 panes=0
 for obj in bpy.context.scene.objects:
  mesh=obj.data
  points=[obj.matrix_world@v.co for v in mesh.vertices]
  tree=BVHTree.FromPolygons(points,[list(p.vertices) for p in mesh.polygons])
  for other,prev in trees.items():
   if all(name.startswith('Юности Раздел ') for name in (obj.name,other)):continue
   if tree.overlap(prev):raise ValueError(('intersection',obj.name,other))
  trees[obj.name]=tree
  kinds=[m['kind'] for m in mesh.materials]
  walls=[list(p.vertices) for p in mesh.polygons if kinds[p.material_index] in (7,8,9)]
  if not walls:continue
  cladding=BVHTree.FromPolygons([v.co for v in mesh.vertices],walls)
  for p in mesh.polygons:
   if kinds[p.material_index]!=10:continue
   panes+=1
   for sign in (-1,1):
    if cladding.ray_cast(p.center,p.normal*sign,.168)[0] is not None:
     raise ValueError(('blocked pane',obj.name,p.center))
 # Cast from the road through all materials, including untextured walls.
 obj=bpy.data.objects['Юности 35']
 for station in (-297.23,-299.32):
  _,_,index,_=trees[obj.name].ray_cast(Vector((-5,station,4.29)),Vector((-1,0,0)))
  if index is None or obj.data.materials[obj.data.polygons[index].material_index]['kind']!=10:
   raise ValueError(('entry window',station))
 print('Checked',len(trees),'objects and',panes,'panes')

if '--audit' in __import__('sys').argv:audit_scene()
