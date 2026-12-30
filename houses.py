"""Run in Blender. Local coordinates are facade right, yard depth and elevation (m)."""
import bpy,json,struct,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
doors=json.loads((root/'index.html').read_text().split('const doors=')[1].splitlines()[0])
# roof type, eave, peak, cladding, roof, street openings from left to right, upper row, extension
# Observed elevations from the user panoramas. Occluded details and all depths are estimates.
models={
'1':('barn',3.3,7.2,'pine','coal','wddw','v','shedR'),
'1Б':('gable',5.9,7.2,'ochre','brown','dww','www','balL'),
'1А':('cross',3.7,5.6,'pine','wine','gwd','','shedL'),
'2':('barn',3.2,7.3,'log','brown','wdw','v','garageR'),
'2Б':('gable',4.1,7.5,'ivory','tin','www','W','garageL'),
'3':('cross',3.4,5.8,'sand','wine','wwd','','chim'),
'4':('barn',3.2,7.0,'white','wine','wdww','wW','porch'),
'5':('cross',3.1,5.7,'brick','tin','wwd','','shedL'),
'6':('barn',3.7,7.35,'sand','coal','wwW','ww','brick'),
'7':('barn',3.85,7.25,'cream','brown','wdw','ww','porch'),
'8':('barn',3.3,7.8,'wheat','brown','wdg','W','garageL'),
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
 door=style=='d'
 block(x,y-.03,z,w+.14,.12,h+.12,'dark')
 block(x,y-.102,z+.05,w-.06,.04,h-.045,'brown' if door else 'glass',4 if door else 10)
 for a in [-1,1]:block(x+a*w/2,y-.135,z,.086,.16,h+.08,trim)
 for a in [0,h]:block(x,y-.14,z+a,w+.12,.18,.078,trim)
 if door:
  for a in [.18,1.05]:block(x,y-.14,z+a,w*.78,.055,.73,'log')
  block(x+w*.34,y-.21,z+.96,.16,.08,.04,'tin')
 else:
  for a in ([-.167,.167] if w>1.55 else [0]):block(x+a*w,y-.14,z+.03,.048,.062,h,trim)
  if style in 'TtW':block(x,y-.141,z+h*.63,w,.065,.044,trim)
  block(x,y-.16,z-.04,w+.27,.31,.069,trim)
  if ext=='trim':block(x,y-.17,z+h+.08,w+.32,.19,.12,trim)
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
   face([(a,v,e-.18),(b,v,e-.18),(b,v,B),(a,v,A)],clad,9 if clad in ['old','log','pine','sky'] else 7)
  face([(a,y-.47,A),(b,y-.47,B),(b,y+d+.35,B),(a,y+d+.35,A)],col,3)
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
   window(v+.71,-.25,.25,1.25,2.55,'d','steel')
   for q in range(3):block(v+.64,-.52-q*.34,0,2.42,.64,.31-.091*q,'concrete')
  u=v+2.78
  if j==4:break
 block((u+W*.5)/2,.023,.94,W*.5-u,.27,2.6,'98765f',8)
 for x in [-W/2,W/2]:
  block(x,-.1,.19,.076,.11,4.76,'56463b')
def eighteen():
 # Additional solid details aligned to the custom mansard in the street mesh.
 for x,z,w,h in [(-5.65,4.08,1.53,1.44),(-2.13,4.12,1.51,1.45),(2.12,1.26,1.27,1.55),(5.38,1.26,1.29,1.55)]:
  window(x,.395,z,w,h,'w','c1bba8')
 window(-.9,.38,.28,1.29,2.34,'d','dark')
 for x in [-4.26,-2.76]:block(x,.394,6.17,.155,.14,.155,'dark')
 block(-3.48,.413,0,.045,.099,7.18,'c0ac88')
 block(1.21,.41,0,.121,.137,3.54,'dark')

def make():
 global clad,ext
 typ,e,h,clad,rc,lower,upper,ext=models[n]
 wing=ext in ['garageL','garageR','shedL','shedR','redwing','shop']
 aw=min(5.15,width*.34) if wing else 0
 sign=-1 if ext.endswith('L') else 1
 w=width-aw;x=-sign*aw/2;d=depth
 base={'brick':'brick','white':'white','redwing':'brick','sky':'sky'}.get(ext,clad)
 k=8 if base in ['brick','masonry'] else 9 if base in ['old','pine','log'] else 7
 block(x,d/2,-.12,w+.12,d+.12,.54,'concrete')
 block(x,d/2,.42,w,d,e-.42,base,k)
 roof(x,0,w,d,e,h,typ,rc,clad)
 row(lower,x,w,0,.32)
 if upper and ext!='dormer' and n!='34':
  row(upper,x,w*(.57 if typ=='gable' else .7 if typ=='barn' else 1),0,e-.04 if e<4.6 else 3.64,True)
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
  block(side+a*.135,.22,.21,.091,.1,e-.3,'tin')
  for j in range(max(2,round(d/4))):
   y=2.1+j*3.7
   if y>d-.7:continue
   block(side+a*.04,y,1.09,.12,1.48,1.5,'trim')
   block(side+a*.12,y,1.19,.07,1.29,1.31,'glass',10)
   block(side+a*.18,y,1.18,.06,.065,1.32,'trim')
 if wing:
  ax=sign*w/2;front=-min(.86,max(.16,offset-(8.5 if s>0 else 10.8)))
  block(ax,d*.37+front,0,aw,d*.74,3.16,base,k)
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
 if ext in ['porch','bay','trim','store','shop','white'] and n not in ['11','24','36','16А','36А','16Е']:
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
 if ext=='chim' or n in ['11','22','30','36','15А','16','28']:
  a=x+w*.19
  block(a,d*.39,e,.54,.67,h-e+.35,'brick',8)
  block(a,d*.39,h+.35,.71,.83,.14,'coal')
for n,X,Z,poly in doors:

 s=1 if X>0 else -1
 offset=min(abs(a) for a,b in poly);depth=max(abs(a) for a,b in poly)-offset
 width=max(b for a,b in poly)-min(b for a,b in poly)
 verts=[];faces=[];parts=[]
 if n=="17":storefront()
 elif n=="18":eighteen()
 else:make()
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
  light=.73+.29*abs(normal.z)+.16*abs(normal.y)+.08*s*normal.x
  tint=[min(255,round(i*light)) for i in color]
  for j in tri.vertices:
   u,v,y=mesh.vertices[j].co
   out.extend(struct.pack('<hhhBBBB',round(s*(offset+v)*100),round(y*100),round((Z+s*u)*100),*tint,k))
assert len(models)==len(doors)-1
Path('houses.bin').write_bytes(out)
# The runtime retains the hand-built shell of #18. Include it in the editable scene too.
verts=[];faces=[];parts=[]
ridge=[(-7.8,3.54),(-6.2,5.86),(-3.38,7.53),(-.59,6.04),(1.3,3.54)]
block(-.15,7.52,0,15.3,14.2,3.54,'b39a70',7)
for (u,h),(v,t) in zip(ridge,ridge[1:]):
 for y in [.49,14.75]:
  face([(u,y,3.5),(v,y,3.5),(v,y,t),(u,y,h)],'b39a70',7)
 face([(u,.22,h),(v,.22,t),(v,14.75,t),(u,14.75,h)],'brown',3)
face([(1.2,.24,3.54),(7.72,.24,3.54),(7.72,4.2,5.98),(-.35,4.2,5.98)],'brown',3)
face([(-.35,4.2,5.98),(7.72,4.2,5.98),(7.72,14.75,3.54),(1.2,14.75,3.54)],'brown',3)
mesh=bpy.data.meshes.new('18 shell');mesh.from_pydata(verts,[],faces);mesh.update()
ob=bpy.data.objects.new('Юности 18 • корпус',mesh);bpy.context.collection.objects.link(ob)
ob.location=(10.8,-109.6,0);ob.rotation_euler.z=math.pi/2;ob.scale.y=-1
slots=list(dict.fromkeys(parts))
for m in slots:mesh.materials.append(m)
for poly,m in zip(mesh.polygons,parts):poly.material_index=slots.index(m)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.color_type='MATERIAL';view.shading.show_cavity=True
   view.region_3d.view_location=(0,-110,2)
   view.region_3d.view_distance=55
bpy.ops.wm.save_as_mainfile(filepath=str(Path('Yunosti-buildings.blend').resolve()),compress=True)
