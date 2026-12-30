"""Run in Blender. Local coordinates are facade right, yard depth and elevation (m)."""
import bpy,json,struct,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
doors=json.loads((root/'index.html').read_text().split('const doors=')[1].splitlines()[0])
# roof type, eave, peak, cladding, roof, street openings from left to right, upper row, extension
# Observed elevations from the user panoramas. Occluded details and all depths are estimates.
models={
'26':('cross',3.3,4.54,'347d70','green','wWdww','','trim'),
'1':('barn',3.3,7.2,'pine','coal','wddw','v','shedR'),
'1Б':('gable',5.9,7.2,'ochre','brown','dww','www','balL'),
'1А':('cross',3.7,5.6,'pine','wine','gwd','','shedL'),
'2':('barn',3.2,7.3,'log','brown','wdw','v','garageR'),
'2Б':('gable',4.1,7.5,'ivory','tin','www','W','garageL'),
'3':('cross',3.4,5.8,'sand','wine','wwd','','chim'),
'4':('barn',3.2,7.0,'white','wine','wdww','wW','porch'),
'5':('cross',3.1,5.7,'brick','tin','wwd','','shedL'),
'6':('barn',3.7,7.35,'sand','coal','wwW','ww','brick'),
'7':('barn',3.85,7.25,'cream','brown','wwd','ww','porch'),
'8':('barn',3.3,7.8,'wheat','brown','wd','W','garageL'),
'9':('gable',3.4,6.45,'old','tin','wwd','W','balR'),
'10':('barn',3.4,6.9,'wheat','blue','wwd','ww','garageR'),
'11':('gable',3.45,6.65,'log','green','www','v','trim'),
'12':('gable',3.6,7.8,'taupe','coal','wdw','t','porch'),
'13А':('barn',3.5,7.7,'amber','brown','wwW','T','porch'),
'13':('barn',3.1,6.8,'amber','brown','dww','T','shedL'),
'13Б':('barn',3.7,6.65,'old','brown','ggd','','shedR'),
'14Б':('cross',3.65,5.9,'teal','wine','wwd','','chim'),
'14':('gable',3.45,7.4,'taupe','coal','wdw','t','bay'),
'15Д':('gable',3.4,6.2,'white','tin','wdw','v','trim'),
'15Е':('gable',3.35,6.3,'sage','green','www','s','shedR'),
'15Г':('gable',4.35,7.4,'brick','coal','Wdw','t','shop'),
'15В':('gable',3.25,6.2,'sky','blue','wdw','w','trim'),
'15Б':('barn',3.3,6.95,'yellow','green','wdw','ww','shedR'),
'15А':('gable',3.6,7.5,'old','coal','wddw','t','balC'),
'15':('cross',3.0,5.3,'log','brown','wdw','','shedL'),
'16Г':('gable',3.65,6.6,'brick','brown','wwW','s','garageL'),
'16Д':('gable',3.4,6.5,'amber','wine','wdw','v','shedL'),
'16':('gable',3.15,6.6,'log','tin','www','t','balC'),
'16А':('barn',3.25,6.8,'log','tin','www','w','white'),
'16Е':('barn',3.2,7.15,'brownwood','coal','wWd','wt','white'),
'16В':('gable',3.6,6.9,'old','green','wdw','w','porch'),
'17':('flat',3.95,4.25,'masonry','tin','WdW','', 'store'),
'20':('gable',3.3,6.35,'wheat','green','www','s','chim'),
'21':('flat',7.1,7.46,'steel','coal','WWWWWW','WWWWWW','frame'),
'22':('cross',3.7,7.3,'ivory','tin','www','w','dormer'),
'24':('gable',3.5,6.75,'sky','tin','wwd','tw','trim'),
'28':('barn',3.4,7.55,'log','tin','wdw','ww','chim'),
'30':('gable',3.7,8.35,'white','coal','wW','ww','redwing'),
'32':('gable',3.65,8.1,'ivory','coal','ww','ww','brick'),
'34':('gable',3.45,7.1,'teal','blue','wdw','W','balR'),
'35':('gable',5.35,7.8,'amber','coal','wdww','www','frame'),
'36А':('gable',2.95,5.6,'old','tin','wd','s','trim'),
'36':('gable',3.05,6.5,'old','tin','www','v','sky')}
colors=dict(pine='bf9055',ochre='b4835a',log='654332',old='726256',brownwood='543734',amber='ad7143',ivory='e1d5bc',sand='cdbb99',wheat='d7bc91',white='dddcd7',brick='ab5037',cream='e5cf9f',taupe='b9a692',sage='b0b99a',sky='6997ad',yellow='debc46',teal='397884',masonry='a98e74',steel='56585a',coal='443f40',tin='8f8b81',brown='66403b',wine='8d3933',blue='325e91',green='36655b',trim='e4e1d6',dark='322c2a',glass='41515b',concrete='807769',rust='815844')
def rgb(c):return tuple(bytes.fromhex(colors.get(c,c)))
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={};out=bytearray()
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
 # Set glass back inside a projecting reveal. Independent jambs, transom and flashing.
 if style=='g':
  block(x,y-.04,z,w,.12,h,'coal')
  for j in range(9):block(x,y-.12,z+j*h/9,w-.1,.07,h/9-.016,'brown')
  return
 if n=='17' or y<-.08 and style!='g':
  block(x,y-.27,z-.04,w+.19,.55,h+.14,'old')
  y-=.545
 reveal(x,y,z,w,h,style,trim)
def roof(x,y,w,d,e,h,style,col,clad):
 L=x-w/2;R=x+w/2
 if style=='flat':
  block(x,y+d/2,e,w+.43,d+.42,h-e,col,3);return
 if style=='cross':
  for a,b in [(y-.4,y+d*.49),(y+d+.4,y+d*.49)]:
   face([(L-.31,a,e),(R+.31,a,e),(R+.31,b,h),(L-.31,b,h)],col,3)
   block(x,a,e-.14,w+.68,.15,.18,'dark')
  for a in [L,R]:face([(a,y,e),(a,y+d,e),(a,y+d*.49,h)],clad,7)
  return
 pts=[(L-.24,e-.16),(x,h),(R+.24,e-.16)]
 if style=='barn':
  pts[1:1]=[(L+w*.145,e+(h-e)*.64)]
  pts.insert(-1,(R-w*.145,e+(h-e)*.64))
 for (a,A),(b,B) in zip(pts,pts[1:]):
  for v in [y,y+d]:
   face([(a,v,e-.01),(b,v,e-.01),(b,v,B),(a,v,A)],clad,9 if clad in ['old','log','pine','sky'] else 7)
  roofpanel(a,b,A,B,y-.52,y+d+.35,col)
  rod((a,y-.47,A),(b,y-.47,B),.085,'trim' if col in ['blue','green'] else 'dark')
  rod((a,y-.31,A-.11),(b,y-.31,B-.11),.072,col)
 for a in [L-.24,R+.24]:block(a,y+d/2,e-.25,.16,d+.91,.14,'dark')
 block(x,y+d*.5,h-.06,.17,d+.93,.145,col)
def row(code,x,w,y,z,upper=False):
 for j,t in enumerate(code):
  a=x+w*((j+.5)/len(code)-.5)*.81
  W,H={'W':(2.06,1.43),'w':(1.22,1.39),'T':(1.84,1.84),'t':(.94,1.84),'s':(1.38,.54),'v':(.38,.4),'d':(1,2.25),'g':(3,2.46)}[t]
  if ext=='frame':W=w/len(code)*.71;H=2.16
  if upper and ext=='balR':a=x+w*.1
  window(a,y,z+(.06 if t in 'dg' else .74 if not upper else .12),min(W,w/len(code)*.8),H,t,'old' if clad in ['old','log'] and ext!='trim' else 'trim')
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
  block(v+1.39,.133,.97,2.77,.058,2.53,'2d302f')
  block(v+1.39,-.07,3.51,2.88,.27,.12,'54483e')
  block(v+1.39,-.092,.894,2.93,.36,.117,'756353')
  for t in [.0,1.39,2.78]:block(v+t,.02,.94,.068,.14,2.55,'604c3e')
  block(v+1.39,.02,2.43,2.79,.14,.062,'655549')
  if j==1:
   for q in range(16):block(v+q*.18,-.116,1,.022,.03,2.47,'dark')
   for q in range(10):block(v+1.4,-.127,1+q*.25,2.8,.028,.022,'dark')
  if j==2:
   block(v+1.04,-.83,3.04,3.14,1.78,.17,'steel')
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
def cut_openings():
 # Subtract rectangular openings from each coplanar cladding polygon.
 old=[([verts[i] for i in f],m) for f,m in zip(faces,parts)]
 faces.clear();verts.clear();parts.clear()
 for poly,m in old:
  polys=[poly]
  if m['kind'] in (7,8,9):
   y=poly[0][1]
   if all(abs(p[1]-y)<.0001 for p in poly):
    for cy,l,r,b,t in openings:
     if abs(cy-y)>.006:continue
     nextpolys=[]
     for pp in polys:
      if max(p[0] for p in pp)<=l or min(p[0] for p in pp)>=r or max(p[2] for p in pp)<=b or min(p[2] for p in pp)>=t:
       nextpolys.append(pp);continue
      for axis,edge,side in [(0,l,1),(0,r,-1),(2,b,1),(2,t,-1)]:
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
  if side==1 and n in ['36А','13Б','5','15','11','24','9','3','1','15А','16','35']:continue
  if style=='cross':z+=.13
  top=(x+side*(w/2-.2),y-.53,z) if style=='cross' else (a,y-.43,z)
  low=(x+side*(w/2-.2),y-.135,z-.68)
  X0,Y0,_=low
  pipe([top,(top[0],top[1],z-.21),low,(X0,Y0,.45),(X0,Y0-.19,.25),(X0,Y0-.43,.195)],.068,metal)
  pipe([(top[0],top[1],z+.02),(top[0],top[1],z-.16)],.117,metal)
  for Z0 in [.66,(z-.1)*.52,z-.82]:
   if Z0<.45:continue
   block(X0,Y0+.069,Z0,.065,.199,.044,'dark')
   pipe([(X0,Y0,Z0),(X0,Y0,Z0+.054)],.085,'65605c')
  block(X0,Y0-.36,.015,.39,.66,.07,'concrete')
def reveal(x,y,z,w,h,style,trim):
 openings.append((y,x-w/2,x+w/2,z,z+h))
 r=.19 if style!='d' else .31
 dark='62564a';pale='b4ab96'
 for sign in (-1,1):
  a=x+sign*(w/2-.022)
  block(a,y+r/2,z,.046,r,h,pale)
  block(a,y-.028,z-.04,.088,.106,h+.1,trim)
 for v in [z,z+h]:
  block(x,y+r/2,v-.029,w,r,.058,dark)
  block(x,y-.035,v-.04,w+.15,.103,.08,trim)
 block(x,y+r+.05,z,w+.02,.07,h,'dark')
 if style=='d':
  block(x,y+r-.012,z,w-.088,.086,h,'482926')
  for v in [.22,1.115]:block(x,y+r-.068,z+v,w*.78,.051,.77,'593831')
  block(x+w*.33,y+r-.145,z+.95,.17,.123,.048,'tin')
 else:
  block(x,y+r-.008,z+.045,w-.09,.04,h-.09,'glass',10)
  for a in ([-.167,.167] if w>1.55 else [0]):block(x+a*w,y+r-.056,z+.03,.062,.092,h-.05,trim)
  if style in 'TtW':block(x,y+r-.056,z+h*.63,w,.11,.053,trim)
  for a in [-1,1]:block(x+a*(w*.5-.071),y+r-.055,z+.02,.059,.081,h-.04,trim)
  block(x,y+.005,z-.073,w+.27,.45,.071,trim)
  # Folded metal drip edge with turned-up ends, sash lever and glazing bead.
  block(x,y-.232,z-.091,w+.27,.031,.048,'tin')
  for sign in [-1,1]:
   block(x+sign*(w/2+.116),y-.113,z-.026,.025,.242,.043,'tin')
  a=x+w*(.167 if w>1.55 else 0)
  block(a,y+r-.115,z+h*.43,.039,.046,.121,'trim')
  block(a,y+r-.147,z+h*.43,.031,.037,.103,'tin')
  block(x,y+r-.04,z+.046,w-.1,.042,.032,'old')
  block(x,y-.13,z+h+.061,w+.23,.27,.046,trim)
  if ext=='trim':
   block(x,y-.09,z+h+.11,w+.37,.19,.115,trim)
   for a in [-1,1]:block(x+a*(w*.5+.09),y-.05,z-.15,.098,.123,h+.34,trim)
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
 e=3.56;c='c4ad7e';rc='603e37'
 block(-3.25,7.625,-.08,9.1,14.25,.44,'concrete')
 block(-3.25,7.625,.36,9.1,14.25,e-.36,c,7)
 ridge=[(L-.25,3.44),(-6.31,5.98),(-3.43,7.54),(-.62,6.12),(right+.25,3.44)]
 for (u,H),(v,T) in zip(ridge,ridge[1:]):
  for Y in [front,back]:
   face([(u,Y,3.42),(v,Y,3.42),(v,Y,T),(u,Y,H)],c,7)
  roofpanel(u,v,H,T,-.11,back+.4,rc)
  rod((u,-.11,H),(v,-.11,T),.073,'dark')
  rod((u,.04,H-.13),(v,.04,T-.13),.06,rc)
 wing=1.14
 block((right+end)/2,(wing+back)/2,-.08,end-right,back-wing,.44,'concrete')
 block((right+end)/2,(wing+back)/2,.36,end-right,back-wing,e-.36,'af976d',7)
 for a,A,b,B in [(.57,3.5,2.4,5.6),(2.4,5.6,4.76,6.13),(4.76,6.13,10.5,6.13),(10.5,6.13,15.2,3.5)]:
  face([(right-1.6,a,A),(end+.32,a,A),(end+.32,b,B),(right-1.6,b,B)],rc,3)
  face([(end,a,3.48),(end,b,3.48),(end,b,B),(end,a,A)],'b39a70',7)
  rod((end+.32,a,A),(end+.32,b,B),.081,'dark')
  for j in range(1,16):
   X0=right-.9+j*.46
   rod((X0,a,A+.017),(X0,b,B+.017),.023,'65433f')
 for x,z,w,h in [(-5.65,4.08,1.53,1.44),(-2.13,4.12,1.51,1.45),(2.12,1.19,1.27,1.55),(5.38,1.19,1.29,1.55)]:
  reveal(x,front if x<0 else wing,z,w,h,'w','c1bba8')
 reveal(-.9,front,.28,1.29,2.34,'d','dark')
 for a in [-4.26,-2.76]:block(a,.425,6.17,.155,.14,.155,'dark')
 block(-3.48,.46,0,.045,.099,7.18,'c0ac88')
 cladding_ribs(-3.25,front,9.1,e,c);cladding_ribs(4.41,wing,6.22,e,'af976d')
 gutter(-3.25,front,9.1,14.25,e,'barn',rc)
 gutter(4.41,wing,6.22,13.61,e,'cross',rc)
 pipe([(7.44,.61,3.43),(7.44,.61,3.15),(7.44,1,2.83),(7.44,1,.41),(7.44,.66,.13)],.071,'dark')
 for z in [.63,1.75,2.71]:
  block(7.44,1.027,z,.182,.194,.049,'tin')
  block(7.44,1.1,z,.257,.076,.056,'dark')
 for u in [-7.8,1.3,7.52]:
  block(u,front if u<2 else wing,.35,.092,.11,3.14,'9f895f')
 for a in [L,end]:
  for j in (3.85,7.8,11.3):
   f=1 if a>0 else -1
   block(a,j,1.22,.21,1.38,1.45,'trim');block(a+f*.115,j,1.29,.061,1.21,1.29,'glass',10)
   block(a+f*.162,j,1.29,.059,.056,1.3,'trim')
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
 '4':[(225.25,4.25,'gable','brick','355673','split')],
 '2Б':[(266.1,4.58,'gable','ivory','683434','rolling')],
 '16Г':[(-16.15,4.06,'gable','brick','432e28','rolling')],
 '15Е':[(-54.6,4.56,'flat','d3c8b7','2b2729','split')],
 '13Б':[(98.8,4.6,'slope','old','8b918e','wicket')],
 '9':[(166.15,3.98,'flat','old','787e77','split')],
 '15Б':[(36.28,4.4,'flat','cream','287465','split'),(31.87,4.36,'flat','cream','306959','wicket'),(27.5,4.32,'flat','cream','246653','split')]}
def garage(z,w,style,wallc,gate,kind):
 front=(8.28 if s>0 else 10.58)-offset
 x=s*(z-Z);y=front;d=min(6.6,max(2.4,-front+2.6));e=3.0
 trim='595352' if style!='gable' else 'afaaa0'
 wc=8 if wallc in ['brick','8f826e'] else 9 if wallc=='old' else 7
 opening=min(3.55,w-.8)
 for f in [-1,1]:
  block(x+f*(w+opening)/4,y+d*.5,-.05,(w-opening)/2,d,e+.05,wallc,wc)
  block(x+f*(opening/2-.036),y+.08,0,.098,.25,2.52,trim)
 block(x,y+d-.08,0,w,.16,e,wallc,wc)
 block(x,y+d*.5,2.5,w,d,.5,wallc,wc)
 block(x,y+.22,.04,opening,.14,2.48,gate)
 if kind=='rolling':
  for j in range(1,11):block(x,y+.126,.233*j,opening,.058,.024,'807975')
  block(x,y+.062,.16,.34,.101,.063,'steel')
 else:
  for t in [-.5,0,.5]:block(x+opening*t,y+.09,0,.055,.125,2.5,trim)
  for t in [-.1,.1]:pipe([(x+t,y+.077,1.04),(x+t,y-.01,1.08),(x+t,y-.01,1.27),(x+t,y+.077,1.31)],.018,'steel')
  for u in (-1,1):
   for j in (.3,1.95):pipe([(x+u*opening*.485,y+.04,j),(x+u*opening*.485,y+.04,j+.2)],.033,'dark')
  if kind=='wicket':
   block(x-.69,y+.059,.063,1.07,.062,2.06,trim)
   block(x-.69,y+.019,.104,.986,.051,1.96,gate)
   block(x-.34,y-.029,1.03,.128,.09,.04,'tin')
 if style=='gable':
  roof(x,y,w,d,e,e+.89,'gable','blue' if n=='34' else 'coal' if n=='16Г' else 'tin',wallc)
 elif style=='slope':
  face([(x-w/2,y,e),(x+w/2,y,e),(x+w/2,y,e+1.86)],wallc,wc)
  roofpanel(x-w/2-.2,x+w/2+.24,e,e+1.89,y-.25,y+d,'coal')
  rod((x-w/2-.2,y-.26,e),(x+w/2+.24,y-.26,e+1.89),.061,'dark')
 else:
  block(x,y+d*.5,e,w+.31,d+.47,.14,'green' if n=='15Б' else 'tin',3)
  if n=='15Б':
   block(x,y-.05,e,w,.22,.77,'green',9);block(x,y-.095,e+.79,w+.05,.25,.07,'wheat')
  if style=='raw':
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
 aw=min(5.15,width*.34) if wing else 0
 sign=-1 if ext.endswith('L') else 1
 w=width-aw;x=-sign*aw/2;d=depth
 base='white' if n=='34' else {'brick':'brick','white':'white','redwing':'brick','sky':'sky'}.get(ext,clad)
 k=8 if base in ['brick','masonry'] else 9 if base in ['old','pine','log'] else 7
 block(x,d/2,-.12,w+.12,d+.12,.54,'concrete')
 block(x,d/2,.42,w,d,e-.42,base,k)
 roof(x,0,w,d,e,h,typ,rc,clad)
 gutter(x,0,w,d,e,typ,rc)
 row(lower,x,w,0,.32)
 if upper and ext!='dormer' and n!='34':
  row(upper,x,w*(.57 if typ=='gable' else .7 if typ=='barn' else 1),0,e-.04 if e<4.6 else 3.64,True)
 if k==7:cladding_ribs(x,0,w,e,base)
 if ext=='dormer':
  block(x,1.68,e,w*.32,3.8,.99,'log',9)
  roof(x,-.22,w*.32,4,e+.94,h+.06,'gable','tin','log')
  window(x,-.22,e+.21,1.1,1.47,'t','log')
 if n in ['30','32']:
  # arched garage lintel, masonry piers, projecting eaves
  for j in range(14):
   a=math.pi*j/14;b=math.pi*(j+1)/14
   rod((x+w*.21+.86*math.cos(a),-.19,2.33+.54*math.sin(a)),(x+w*.21+.86*math.cos(b),-.19,2.33+.54*math.sin(b)),.077,'dark')
  block(x,-.139,e-.07,w,.206,.149,'coal')
 if n in ['30','32','6','12','10','4','7','24','11','22','34','28','16','16А']:
  for a in [x-w*.49,x+w*.49]:block(a,-.12,.4,.148,.23,e-.48,'trim' if n not in ['28','16'] else 'old')
 if ext in ['redwing','brick'] and h>8:window(x,0,h-1.6,.79,.43,'s','dark')
 for a in [-1,1]:
  side=x+a*w/2
  block(side,-.045,.4,.131,.15,e-.45,'trim' if base!='old' else 'old')
  block(side+a*.03,d-.04,.28,.13,.11,e-.33,'concrete')
  for j in range(max(2,round(d/4))):
   y=2.1+j*3.7
   if y>d-.7:continue
   block(side+a*.04,y,1.09,.12,1.48,1.5,'trim')
   block(side+a*.12,y,1.19,.07,1.29,1.31,'glass',10)
   block(side+a*.18,y,1.18,.06,.065,1.32,'trim')
 if wing and n not in garages:
  ax=sign*w/2;front=-min(.86,max(.16,offset-(8.5 if s>0 else 10.8)))
  block(ax,d*.37+front,0,aw,d*.74,3.16,base,k)
  gutter(ax,front,aw,d*.74,3.16,"gable" if ext.startswith("garage") else "cross",rc)
  roof(ax,front,aw,d*.74,3.16,4.48,'gable' if ext.startswith('garage') else 'cross',rc,clad)
  row('g' if ext.startswith('garage') else 'Wd' if ext=='shop' else 'ww',ax,aw,front,.12)
 if ext.startswith('bal'):
  a=x+({'balL':-.285,'balR':.27,'balC':0}[ext])*w
  b=min(3.1,w*.35)
  block(a,-.75,3.19,b,1.6,.18,'log')
  block(a,-1.47,4.28,b,.115,.118,'old')
  for j in range(14):block(a+(j/13-.5)*b,-1.47,3.35,.087,.09,.96,'old')
  for A in [a-b/2,a+b/2]:block(A,-1.4,.08,.14,.15,4.25,'log')
  for A in [a-b/2,a+b/2]:block(A,-1.4,4.25,.12,.12,.97,'log')
  if n=='34':
   block(a,-.73,5.16,b+.24,1.96,.14,'blue')
   block(a,.05,3.41,b,.25,1.75,'teal',9)
   window(a,-.14,3.62,1.74,1.36,'w')
   block(a,-1.53,3.31,b,.126,.98,'teal',9)
   block(x-w*.27,-.88,2.88,w*.53,1.94,.18,'blue')
  else:roof(a,-1.57,b,1.8,5.15,6.28,'gable',rc,clad)
 if ext in ['porch','bay','trim','store','shop','white'] and n not in ['26','11','24','36','16А','36А','16Е']:
  a=x if 'd' not in lower else x+w*((lower.index('d')+.5)/len(lower)-.5)*.81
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
 if n in ['11','22','30','36','15А','16','28','15Д','3','14Б','24','9','16А','6','20','32','1Б']:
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
  block(X+.13*w,d*.38,e+.31,.12,1.42,1.33,'trim')
  block(X+.13*w+.08,d*.38,e+.38,.06,1.27,1.19,'glass',10)
 if n=='34':
  for j in range(10):
   v=.46+j*.925
   for side in [-1,1]:
    face([(x+side*(w/2+.24),v,e-.09),(x,v,h+.069),(x,v+.36,h+.069),(x+side*(w/2+.24),v+.36,e-.09)],'d3d5d4' if j%3!=1 else '783b34',3)
  block(-3.64,-.83,0,3.78,1.66,2.85,'white',7)
  reveal(-3.56,-1.66,.08,1.04,2.43,'d','dark')
  for j in range(4):block(-5.54,-1.37+.39*j,1.44,.07,.29,1.05,'glass',10)
 if n=='35':
  block(-1.4,-.83,.1,4.6,1.6,6.17,'glass',10)
  for a in range(6):block(-3.68+.91*a,-1.67,0,.059,.08,6.45,'trim')
  for h0 in [2.28,4.41,6.3]:block(-1.4,-1.69,h0,4.7,.1,.065,'trim')
  roof(-1.4,-1.76,4.73,3.55,6.29,7.83,'gable','coal','log')
  for side in [-1,1]:
   for j in range(7):block(side*(width/2+.46),j*1.69,0,.085,.081,5.9,'pine')
   for z in [1.89,3.62,5.39]:block(side*(width/2+.46),depth/2,z,.085,depth,.08,'pine')
for n,X,Z,poly in doors+[('Каркас у Янгеля',17.6,299.5,[(12.4,294.3),(24.9,304.7)])]:

 s=1 if X>0 else -1
 offset=min(abs(a) for a,b in poly);depth=max(abs(a) for a,b in poly)-offset
 width=max(b for a,b in poly)-min(b for a,b in poly)
 if n=="34":offset+=1.46
 verts=[];faces=[];parts=[];openings=[];ext=""
 if n=='Каркас у Янгеля':worksite()
 elif n=='21':frame_building(width,depth,7.42,'form')
 elif n=="17":storefront()
 elif n=="18":mansard()
 else:make()
 if n=='26':
  block(-15.3,3.55,.09,4.3,5.6,4.9,'9b7361',8)
  roof(-15.3,.75,4.3,5.6,4.99,6.92,'gable','green','green')
  reveal(-15.3,.75,2.57,1.11,1.75,'t','white')
  block(-13.13,3.21,2.6,.09,1.85,1.56,'trim')
  block(-13.06,3.21,2.7,.1,1.69,1.37,'glass',10)
  gutter(-15.3,.75,4.3,5.6,4.99,'gable','green')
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
   out.extend(struct.pack('<hhhBBBB',round(s*(offset+v)*100),round(y*100),round((Z+s*u)*100),*tint,k))
assert len(models)==len(doors)-1
Path('houses.bin').write_bytes(out)
Path('frontages.json').write_text(json.dumps([[1 if X<0 else 0,z,w,n] for n,X,Z,p in doors for z,w,*_ in garages.get(n,[])],ensure_ascii=False))
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.color_type='MATERIAL';view.shading.show_cavity=True
   view.region_3d.view_location=(0,-110,2)
   view.region_3d.view_distance=55
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Yunosti-v4.blend').resolve()),compress=True)
