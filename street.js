// Coordinates in metres. +x north, +z east. Photo and satellite modes share the camera.
let solid=true, atlas, aerial3, asphalt, shadows
const scene=program(`
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 tint;
layout(location=3) in float kind;
uniform vec3 eye;
uniform vec4 rot;
uniform vec2 lens;
out vec3 p,c;
out vec2 st;
out float k,dist;
void main(){
 vec3 d=pos-eye;
 float f=dot(d.xz,rot.xy);
 float w=f*rot.z+d.y*rot.w;
 gl_Position=vec4(vec2(dot(d.xz,vec2(-rot.y,rot.x)),d.y*rot.z-f*rot.w)*lens,w*1.00010-.08,w);
 p=pos;c=tint;st=uv;k=kind;dist=length(d);
}`,`
in vec3 p,c;
in vec2 st;
in float k,dist;
uniform sampler2D photos,sat,asphalt,shadows;
uniform vec3 eye;
out vec4 color;
uniform highp sampler2DShadow sun;
uniform float centerZ;
float transmission(vec3 pos,vec3 normal){
 vec3 v=pos+normal*.037;
 vec2 uv=(v.xz+v.y*vec2(.82,.78)-vec2(0.,centerZ))/64.+.5;
 float d=1.-(v.y+.016)*.0625;
 vec2 r=vec2(.54/2048.,0.);
 float s=texture(sun,vec3(uv+r.xy,d))+texture(sun,vec3(uv+r.yx,d))+
         texture(sun,vec3(uv-r.xy,d))+texture(sun,vec3(uv-r.yx,d));
 float edge=smoothstep(.363,.489,max(abs(uv.x-.5),abs(uv.y-.5)));
 return mix(.25*s,1.,edge);
}
float noise(vec2 v){
 vec3 a=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float grain(vec2 v){
 vec2 a=floor(v),b=smoothstep(0.,1.,fract(v));
 return mix(mix(noise(a),noise(a+vec2(1,0)),b.x),mix(noise(a+vec2(0,1)),noise(a+1.),b.x),b.y);
}
void main(){
 vec3 rgb=c; float distanceEye=length(p-eye);
 vec3 ray=normalize(p-eye);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 vec3 light=normalize(vec3(-.82,1.,-.78));
 float sunDot=max(0.,dot(normal,light));
 vec3 haze=vec3(.82,.855,.86);
 if(k>5.5 && k<6.5){
  vec2 q=st*2.-1.;
  float t=grain(p.xz*4.+p.y)+.5*grain(p.xy*15.)+.4*grain(p.zy*42.);
  vec3 leaf=texture(photos,(vec2(c.r>1.5?262.:c.r>.5?131.:1.,322.)+vec2(st.x,1.-st.y)*vec2(123.,110.))/vec2(1024.,512.)).rgb;
  if(length(q)>.52+t*.42 || t<.44)discard;
  if(c.r<1.5 && (leaf.g<leaf.r*.96 || leaf.b>leaf.g*.96))discard;
  rgb=mix(leaf,vec3(.20,.324,.069),.41)*(.41+t*.45+st.y*.54)*c.g;
  if(c.r>1.5){if(leaf.b>leaf.g*.99||leaf.r>leaf.g*1.03)discard;rgb=mix(leaf,rgb,.26);}
  rgb*=.86+.25*st.y+.065*grain(p.xz*4.);
  color=vec4(mix(rgb,haze,smoothstep(30.,180.,distanceEye)),1);return;
 }
 if(k>4.5 && k<5.5){
  vec2 q=ray.xz/max(.04,ray.y);
  float clouds=.58*grain(q*.85)+.27*grain(q*4.)+.15*grain(q*11.);
  rgb=mix(haze,mix(vec3(.285,.596,.864),vec3(.96,.96,.93),smoothstep(.44,.77,clouds)),smoothstep(.0,.55,ray.y));
  color=vec4(rgb,1);return;
 }
 if(k>6.5){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 q=vec2(abs(n.x)>.6?p.z:p.x,p.y);
  float weather=grain(q*1.9)*.1+grain(q*7.)*.044;
  rgb*=.935+grain(q*vec2(.83,.23))*.13;
  if(p.x< -15.25 && p.z< -105.8 && p.z> -129.6){
    rgb*=.86+grain(q*.8)*.16;
    rgb*=1.-.19*smoothstep(110.,117.,-p.z);
  }
  if(k>9.5){
   vec3 refl=reflect(ray,normal);
   float sky=smoothstep(-.03,.22,refl.y+.034*grain(q*3.));
   rgb=mix(vec3(.115,.148,.154),vec3(.48,.57,.62),sky)*(.62+.37*grain(q*.62));
   float curtains=.5+.5*cos(q.x*32.);
   rgb*=.7+.3*curtains;
   rgb+=.14*grain(refl.xz*15.)*sky+.07*step(.91,fract(q.x*8.))*(1.-smoothstep(.05,.4,fwidth(q.x)*8.));
   rgb+=.16*pow(1.-abs(dot(normal,ray)),2.);
  }else if(k>8.5){
   float j=q.x*6.;
   if(distanceEye<9.){
    float warp=grain(q*vec2(8.,2.));
    float fibre=grain(vec2(q.x*153.+warp*2.7,q.y*3.2));
    float cut=.5+.5*sin(q.x*345.+warp*13.);
    rgb*=1.+(.5-fibre)*.43+(.5-cut)*.12;
    rgb+=vec3(.11,.092,.063)*smoothstep(.72,.91,fibre)*(.5+warp);
   }
   rgb*=.72+weather+.21*noise(vec2(floor(j),1.))+.09*grain(q*vec2(34.,1.4))-.22*(1.-smoothstep(.0,.08,fract(j)))*(1.-smoothstep(.1,.8,fwidth(j)));
  }else if(k>7.5){
   vec2 b=q*vec2(3.96,12.);
   b.x+=.5*mod(floor(b.y),2.);
   vec2 gap=min(fract(b),1.-fract(b));
   float mortar=1.-smoothstep(.01,.065,min(gap.x*2.,gap.y));
   rgb=mix(rgb*(.78+weather+.25*noise(floor(b))),vec3(.64,.56,.47),mortar*(1.-smoothstep(.35,1.15,fwidth(b.y))));
  }else{
   float row=q.y*5.45;
   rgb*=.88+weather+.05*fract(row)-.24*(1.-smoothstep(.0,.11,fract(row)))*(1.-smoothstep(.12,.95,fwidth(row)));
  }
  rgb*=.74+.26*smoothstep(.35,2.9,p.y);
 }else if(k<.5){
  vec2 uv=vec2((p.x+10.67)*48./1024.,p.z*48./4096.);
  vec3 base=texture(asphalt,uv).rgb;
  float roadEdge=abs(p.x);
  float junction=min(min(abs(p.z+74.),abs(p.z-46.)),min(abs(p.z+325.),abs(p.z-326.)));
  vec3 crossroad=texture(asphalt,vec2(.5+(junction-1.)*.064,p.x*.013)).rgb;
  float j=1.-smoothstep(2.6,3.55,junction);
  rgb=mix(base,crossroad,j*smoothstep(2.42,3.7,roadEdge));
  vec3 yard=texture(sat,vec2((p.z+360.)/720.,(64.-p.x)/128.)).rgb;
  rgb=mix(rgb,yard,smoothstep(8.15,10.45,roadEdge));
  float forecourt=smoothstep(3.,7.,-p.x)*(1.-smoothstep(6.6,8.6,abs(p.z+108.5)));
  rgb=mix(rgb,texture(asphalt,vec2(.5+sin(p.z*.42)*.12,p.x*.017)).rgb*vec3(.88,.81,.76),forecourt);
  rgb*=1.-.33*(1.-smoothstep(1.,4.7,length(vec2(p.x+12.5,max(0.,abs(p.z+116.)-4.)))));
  if(p.x< -9.&&abs(p.z+116.)<14.)rgb*=.85;
  float strip=(p.z+328.)/164.;
  vec2 lightUV=vec2((floor(strip)+clamp((p.x+12.)/24.,.002,.998))*.25,fract(strip));
  rgb*=mix(1.,textureLod(shadows,lightUV,0.).r,.14);
  rgb*=1.-.27*smoothstep(6.6,8.35,roadEdge)*(1.-smoothstep(8.35,10.,roadEdge));
  if(abs(p.z+109.42)<.65 && p.x>5.85 && p.x<8.1)rgb*=vec3(1.12,.87,.79);
 }else if(k<2.5){
  if(k<1.5)rgb=texture(photos,st/vec2(1024.,512.)).rgb*c;
  else {
   float phase=fract(p.z*6.9);
   // Galvanised fasteners and small runoff marks on corrugated steel.
   vec2 bolt=vec2((fract(p.z*3.45+.40)-.5)/3.45,min(abs(p.y-.29),abs(p.y-1.29)));
   float edge=max(.0006,fwidth(p.y)*.65);
   float closeup=1.-smoothstep(3.,9.,distanceEye);
   float ring=1.-smoothstep(.012,.012+edge,length(bolt));
   rgb=mix(rgb,vec3(.18+.54*smoothstep(.011,.013,.018-length(bolt))),closeup*ring);
   rgb*=1.-.2*(1.-smoothstep(.04,.37,p.y+.13*grain(p.zy*8.)));
   float fluting=smoothstep(.0,.13,phase)-smoothstep(.19,.28,phase);
   float aa=1.-smoothstep(.09,.65,fwidth(p.z)*6.9);
   rgb*=.86+(.22*fluting-.085*sin(phase*6.283))*aa+.14*grain(vec2(p.z*2.,p.y*.5));
   rgb+=.056*pow(1.-abs(ray.x),2.)+.04*grain(p.zy*24.);
  }
 }else if(k<3.5){
  vec3 N=normalize(cross(dFdx(p),dFdy(p)));
  float rib=abs(N.x)>abs(N.z)?p.z:p.x;
  float fade=1.-smoothstep(.024,.141,fwidth(rib));
  float wave=sin(rib*47.);
  rgb*=.89+.10*abs(N.y)+.13*wave*fade+.07*grain(p.xz*4.);
  float glint=pow(max(0.,dot(normal,normalize(light-ray))),14.);
  rgb+=glint*vec3(.27,.26,.23)*(.52+.48*wave*fade);
 }else{
  rgb*=.93+.12*grain(vec2(p.x+p.z,p.y)*5.);
 }
 float lit=transmission(p,normal);
 vec3 indirect=mix(vec3(.68,.725,.816),vec3(.845,.885,.944),max(normal.y,0.));
 vec3 direct=vec3(.675,.603,.482)*lit*sunDot;
 if(k<.5)indirect-=.078;
 if(k<9.5)rgb*=indirect+direct;
 else rgb*=.78+.22*lit;
 rgb*=.64+.36*smoothstep(-.1,.54,p.y+float(k<.5));
 rgb=mix(vec3(dot(rgb,vec3(.299,.587,.114))),rgb,1.12);
 color=vec4(mix(rgb,haze,smoothstep(25.,210.,distanceEye)),1.);
}`)
const sceneLoc=n=>uniform(scene,n),vao=G.createVertexArray(),buffer=G.createBuffer()
G.bindVertexArray(vao);G.bindBuffer(G.ARRAY_BUFFER,buffer)
;[3,2,3,1].forEach((size,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,36,[0,12,20,32][i])})
G.bindVertexArray(null)
// Append triangles straight into fixed-size spatial batches, avoiding a large JS number array.
const chunks=new Map(), triangle=new Float32Array(27)
let used=0,total=0
const verts={push(x,y,z,u,v,r,g,b,m){
 triangle[used++]=x;triangle[used++]=y;triangle[used++]=z
 triangle[used++]=u;triangle[used++]=v;triangle[used++]=r
 triangle[used++]=g;triangle[used++]=b;triangle[used++]=m
 if(used<27)return
 const k=m===5?999:Math.floor((triangle[2]+triangle[11]+triangle[20])/96)
 let parts=chunks.get(k)
 if(!parts)chunks.set(k,parts=[])
 let part=parts[parts.length-1]
 if(!part||part.n===part.arr.length)parts.push(part={arr:new Float32Array(27*2048),n:0})
 part.arr.set(triangle,part.n);part.n+=27;total+=27;used=0
}}
const barriers=[],gates=[],posts=[],metal=[.22,.21,.19],cement=[.59,.55,.49]
const level=(a,b)=>.022*Math.exp(-a*a*.2)+.008*Math.cos(b*.57+a*.45)+.012*Math.sin(1.2*b+a)*smooth((Math.abs(a)-3)/2)
function face(points,col,kind=4,uv=[[0,0],[0,0],[0,0],[0,0]]){
 for(let i of points.length===3?[0,1,2]:[0,1,2,0,2,3])verts.push(...points[i],...uv[i],...col,kind)
}
function box(a,y,b,w,h,d,c){
 const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a+i*w/2,y,b+j*d/2])
 const top=ring.map(([i,v,j])=>[i,v+h,j])
 face(top,c)
 ring.forEach((v,i)=>{let j=(i+1)%4;face([v,ring[j],top[j],top[i]],c.map(t=>t*(i%2?.76:1)))})
}
function wall(a,b,u,v,h,col,block=true){
 face([[a,-.2,b],[u,-.2,v],[u,h,v],[a,h,b]],col)
 if(block)barriers.push([a,b,u,v])
}
function tex(l,t,r,b){return [[l,b],[r,b],[r,t],[l,t]]}
const white=[1.17,1.17,1.17]
for(let j=-330;j<332;j+=.65){
 const row=[-60,-14,-9,-7,-5,-3,-1,1,3,5,7,9,14,60]
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i],pt=(u,v)=>[u,level(u,v),v]
  face([pt(a,j),pt(b,j),pt(b,j+.65),pt(a,j+.65)],white,0)
 }
}
// Blender triangles are packed as centimetres and linear material identifiers.
function loadBuildings(encoded){
 const raw=atob(encoded),i16=i=>((raw.charCodeAt(i)|(raw.charCodeAt(i+1)<<8))<<16)>>16
 for(let i=0;i<raw.length;i+=10)verts.push(i16(i)/100,i16(i+2)/100,i16(i+4)/100,0,0,raw.charCodeAt(i+6)/255,raw.charCodeAt(i+7)/255,raw.charCodeAt(i+8)/255,raw.charCodeAt(i+9))
}
loadBuildings('/*BUILDINGS*/')
// Low kerb and verge, interrupted at the two side streets.
for(let b=-317;b<315;b+=2.5){
 if(Math.abs(b+74)<4.8||Math.abs(b-46)<4.8)continue
 box(4.35,-.054,b,.106,.114,2.482,cement)
 box(5.96,-.061,b,.078,.099,2.489,[.44,.415,.37])
}
const garageList=/*GARAGES*/
// Fronts run from Michurina to Yangelya. Each surveyed length has its own infill,
// height, colour, driveway position and leaf design. Occluded stretches are estimated.
const survey=[
[
 [-320,-303,'sheet','246655',1.78,-311,'ribs'],
 [-303,-281,'point','925d36',1.52,-291,'picket'],
 [-281,-257,'sheet','441e21',2.05,-264,'split'],
 [-257,-237.6,'wine','7a3a31',1.76,-247,'arch'],
 [-237.6,-215.2,'sheet','21572d',1.82,-222.7,'curve'],
 [-215.2,-183.5,'brick','ac5137',1.43,-200,'ribs'],
 [-183.5,-161,'aged','735b47',1.37,-166,'split'],
 [-161,-138,'block','857f72',2.08,-153,'steel'],
 [-138,-119,'sheet','523831',2.04,-122.6,'split'],
 [-119,-116.6,'sheet','453129',2.03],
 [-99,-78.3,'point','594531',1.51,-92,'picket'],
 [-69.3,-39,'sheet','20473f',1.81,-49,'steel'],
 [-39,-20,'aged','734332',1.48,-33,'split'],
 [-20,-2,'rail','452924',1.22,-7,'iron'],
 [-2,19,'sheet','4f2630',2.14,13,'split'],
 [19,41.8,'base','733747',1.89,31,'wicket'],
 [50.3,82,'blue','3762a1',1.95,72,'steel'],
 [82,103,'low','437482',1.02,91,'picket'],
 [103,138,'sheet','999c9e',1.95,118,'slide'],
 [138,161,'point','512c21',1.62,156,'picket'],
 [161,179,'rail','473531',1.23,164,'iron'],
 [179,202,'brick','9f4b39',1.57,193.5,'wicket'],
 [202,222,'brick','97422f',1.77,216,'arch'],
 [222,242,'sheet','154936',1.91,232,'steel'],
 [242,261,'sheet','59212e',2.1,251,'wicket'],
 [261,287,'white','732d38',1.82,277,'slide'],
 [287,318,'sheet','898988',2.12,306,'steel']
],[
 [-319,-290,'brick','965139',1.52,-303,'steel'],
 [-290,-264,'log','755036',1.63,-273,'ribs'],
 [-264,-231,'log','533c2a',1.65,-259,'split'],
 [-231,-208,'site','8c9295',1.55,-222,'steel'],
 [-208,-172,'site','565e64',1.11],
 [-172,-134,'sheet','502521',1.89,-145,'wicket'],
 [-134,-128,'aged','725a49',1.62],
 [-103,-78.4,'sheet','621e24',1.93,-95,'steel'],
 [-69.4,-44,'point','793b2b',1.53,-60,'arch'],
 [-44,-24,'aged','706761',1.59,-32,'wicket'],
 [-24,-2,'rail','9ca49a',1.06,-8,'iron'],
 [-2,20,'aged','6b6154',1.61,12,'split'],
 [20,41.7,'sheet','235449',1.52,22.4,'wicket'],
 [50,79,'aged','807162',1.46,65,'picket'],
 [79,102,'aged','887462',1.58,86,'split'],
 [102,125,'sheet','492826',1.79,113,'slide'],
 [125,145,'point','523523',1.42,137,'picket'],
 [145,163,'sheet','20549d',1.4,159,'steel'],
 [163,181,'aged','6a5641',1.78,174,'split'],
 [181,208,'point','482822',1.67,198,'wicket'],
 [208,221,'base','327578',1.64,212,'slide'],
 [221,242,'aged','72634e',1.68,231,'wicket'],
 [242,258,'sheet','4f2924',1.83,253,'steel'],
 [258,275,'point','755137',1.79,263,'picket'],
 [275,289,'block','898074',1.74,283,'split'],
 [289,313,'sheet','357682',1.94,304,'wicket']
]]
const rgbHex=hex=>[0,2,4].map(q=>parseInt(hex.slice(q,q+2),16)/255)
function blade(a,l,r,y,h,col,m=4){
 face([[a,y,l],[a,y,r],[a,h,r],[a,h,l]],col,m)
}
function pillar(a,q,h,col,w=.37){
 const cap=h+.09
 box(a,0,q,w,h,w,col)
 for(const dir of [-1,1])blade(a+dir*(w*.5+.002),q-w/2,q+w/2,0,h,col,8)
 box(a,h,q,w+.083,.086,w+.083,col)
 const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a+i*(w+.1)*.5,cap,q+j*(w+.1)*.5])
 for(let i=0;i<4;i++)face([p[i],p[(i+1)%4],[a,cap+.192,q]],col.map(v=>v*(.74+.08*i)))
}
function planks(a,l,r,h,c,mode){
 const count=Math.ceil((r-l)/(mode==='aged'?.169:.143))
 for(let i=0;i<count;i++){
  const q=l+(r-l)*(i+.5)/count,b=.415*(r-l)/count
  const variation=Math.sin(q*45.4),H=h+(mode==='aged'?.085*variation:0)
  const tint=c.map(v=>v*(1+.147*variation))
  blade(a,q-b,q+b,.03,H,tint,9)
  if(mode==='point')face([[a,H,q-b],[a,H+.089,q],[a,H,q+b]],tint)
  const back=a+.038*Math.sign(a)
  for(const t of [q-b,q+b])face([[a,.03,t],[back,.03,t],[back,H,t],[a,H,t]],tint.map(v=>v*.68))
  face([[a,H,q-b],[a,H,q+b],[back,H,q+b],[back,H,q-b]],tint)
 }
 for(let y of [h*.22,h*.78])box(a+Math.sign(a)*.058,y,(l+r)*.5,.094,.084,r-l,metal)
}
function panelRun(a,l,r,h,c,mode){
 if(r-l<.035)return
 const s=Math.sign(a),m=(l+r)/2,brick=rgbHex('a44c34')
 if(['point','low','aged'].includes(mode))planks(a,l,r,h,c,mode)
 else if(mode==='log'||mode==='site'){
  for(let y=.04;y<h;y+=.18){
   face([[a,y,l],[a,y,r],[a-s*.057,y+.094,r],[a-s*.057,y+.094,l]],c)
   face([[a-s*.057,y+.094,l],[a-s*.057,y+.094,r],[a,y+.18,r],[a,y+.18,l]],c.map(v=>v*1.23))
  }
 }else if(mode==='rail'){
  for(let q=l;q<r;q+=.195)roundPost(a,q,0,.022,h,c)
  for(let y of [.22,h])box(a,y,m,.057,.056,r-l,c)
 }else{
  blade(a,l,r,-.09,h,c,mode==='brick'?8:2)
  if(['white','base','blue'].includes(mode))box(a,0,m,.19,.246,r-l,cement)
  if(mode==='blue')planks(a-s*.31,l,r,.59,[.8,.82,.77],'point')
  box(a,h,m,mode==='brick'?.25:.072,.048,r-l,c.map(v=>v*.72))
 }
 let count=Math.ceil((r-l)/(mode==='brick'?4.1:3.24))
 for(let i=0;i<=count;i++){
  const q=l+(r-l)*i/count
  if(['brick','white','wine'].includes(mode)||(s<0&&q>=181&&q<=208))pillar(a,q,h+.21,mode==='white'?[.86,.83,.76]:brick)
  else if(mode==='log'||mode==='base'||mode==='aged'||mode==='point')box(a,0,q,.14,h+.085,.13,c.map(v=>v*.67))
  else roundPost(a+s*.039,q,0,.052,h+.063,metal)
 }
}
const zinc=[.65,.66,.63],iron=[.14,.135,.13],brass=[.7,.50,.23]
function bolt(x,y,z,s,col=zinc,r=.013){
 const pt=i=>[x-s*.004,y+r*Math.cos(i*PI/3),z+r*Math.sin(i*PI/3)]
 for(let i=0;i<6;i++)face([pt(i),pt(i+1),[x-s*.011,y,z]],col.map(t=>t*(.82+.24*Math.cos(i))))
}
function latch(x,y,z,s){
 box(x,y-.133,z,.032,.221,.086,iron)
 box(x-s*.042,y,z,.082,.035,.038,zinc)
 box(x-s*.077,y,z+.065,.032,.029,.16,zinc)
 box(x-s*.021,y-.081,z,.019,.043,.033,brass)
 box(x-s*.033,y-.072,z,.009,.021,.006,iron)
}
function gateLeaf({a,g,k,h,c,style,w}){
 const s=Math.sign(a),front=a-s*.072,tip=a-s*.107,left=g-w/2,right=g+w/2
 const rim=style==='arch'?rgbHex('7c3028'):c.map(v=>v*.7)
 const coat=style==='ribs'?[.21,.246,.288]:style==='arch'?[.63,.60,.53]:c
 const H=Math.max(1.62,h+.103)
 if(style==='picket')planks(a,left,right,H,c,'point')
 else if(style==='iron'){
  for(let b=left;b<right;b+=.14)roundPost(a,b,.055,.022,H-.10,c)
 }else if(style==='ribs'){
  for(let q=0;q<15;q++){
   const y=.051+q*(H-.05)/15
   face([[a,y,left],[a,y,right],[front,y+.115,right],[front,y+.115,left]],coat)
  }
 }else blade(a,left,right,.032,H,coat,['split','arch'].includes(style)?4:2)
 const levels=style==='slide'?[.08,.46,1.3,H]:style==='arch'?[.052,.83,H-.35,H]:[.06,H]
 for(let y of levels)box(front,y,g,.075,.06,w,rim)
 for(let q of [left,style==='slide'?left+.18:g,right])box(front,0,q,.091,H,.067,rim)
 if(style==='arch'||style==='curve'||style==='iron'){
  const n=style==='arch'?2:1
  for(let j=0;j<n;j++){
   const start=left+j*w/n
   for(let i=0;i<20;i++){
    const u=i/20,v=u+.05,peak=t=>.045+.31*Math.sin(t*PI),A=start+u*w/n,B=start+v*w/n
    face([[front,H+peak(u),A],[front,H+peak(v),B],[front,H+peak(v)+.037,B],[front,H+peak(u)+.037,A]],rim)
    if(i%3===0)box(front,H,A,.027,peak(u),.028,rim)
   }
  }
  if(style==='arch')for(let sign of [-1,1]){
   const z=g+sign*w*.25
   face([[tip,.6,z],[tip,.83,z-.21],[tip,1.06,z],[tip,.83,z+.21]],rim)
   box(tip,.09,z,.03,.69,.041,rim)
  }
 }
 if(style==='wicket'||style==='curve'){
  const z=g-s*.98
  for(let q of [z-.49,z+.49])box(tip,.03,q,.08,H-.08,.058,rim)
  box(tip,H-.09,z,.08,.066,1.02,rim)
  latch(tip-s*.058,.96,z-.3,s)
 }else if(style==='slide'){
  for(let y of [.82,1.14])box(tip-s*.052,y,left+.18,.115,.041,.045,metal)
  box(tip-s*.113,.82,left+.18,.035,.36,.039,zinc)
 }else latch(tip-s*.014,1.01,g,s)
 if(style!=='slide')for(let t of [-1,1])for(let y of [.26,H-.24]){
  const q=g+t*w*.5
  box(tip-s*.012,y,q-t*.188,.036,.078,.38,rim)
  for(let shift of [.15,.32])bolt(tip-s*.035,y+.04,q-t*shift,s)
 }
 for(let q of [left,right]){
  if(style==='ribs'||style==='wicket'&&k===1)pillar(a,q,H+.12,rgbHex('9d4c36'))
  else roundPost(a,q,.02,.098,H+.085,rim)
  for(let y of [.19,H-.31])roundPost(tip,q,y,.045,.147,metal)
 }
}
for(const [k,rows] of survey.entries()){
 const a=k?-10.4:8.1,s=k?-1:1
 for(const [l,r,mode,hex,h,g,style] of rows){
  const c=rgbHex(hex)
  const spaces=garageList.filter(([side,q,w])=>side===k&&q+w/2>l&&q-w/2<r).map(([,q,w])=>[q-w/2,q+w/2])
  if(k===0&&l===-303)spaces.push([-297.88,-294.03])
  if(k===0&&l===-20)spaces.push([-12.9,-4.65])
  if(g!=null){
   const w=style==='slide'?4.21:style==='ribs'?4.18:style==='wicket'?3.26:style==='iron'?3.02:3.64
   if(!spaces.some(([u,v])=>g+w/2>u&&g-w/2<v)){
    gates.push({a,g,k,h,c,style,w});spaces.push([g-w/2,g+w/2])
   }
  }
  let cursor=l
  for(const [u,v] of spaces.sort((p,q)=>p[0]-q[0])){
   panelRun(a,cursor,Math.min(u,r),h,c,mode)
   cursor=Math.max(cursor,v)
  }
  panelRun(a,cursor,r,h,c,mode)
  barriers.push([a,l,a,r])
  if(!garageList.some(([side,z,w])=>k===side&&Math.abs(z-l)<w/2+.1))wall(a,l,43*s,l,1.66,c.map(v=>v*.76))
  wall(43*s,l,43*s,r,1.84,metal)
 }
}
box(-13.7,0,-103.84,.113,1.34,4.29,[.345,.205,.135])
for(let j=0;j<27;j++)box(-13.7,1.34,-105.9+j*.16,.056,.71,.041,metal)
box(-13.7,2.035,-103.84,.1,.086,4.29,metal)
wall(-13.7,-103,-10.4,-103,1.77,metal)
barriers.push([-10.4,-108,-10.4,-103])
// Short paved aprons are independent of the street mesh.
for(let [k,q,w] of garageList){
 const a=k?-10.48:8.17,b=k?-3.12:3.16
 face([[a,.046,q-w*.48],[a,.046,q+w*.48],[b,.036,q+w*.55],[b,.036,q-w*.55]],[.515,.479,.433])
 for(let j=-1;j<2;j++)box((a+b)*.5,.047,q+j*w*.24,Math.abs(a-b),.006,.019,[.27,.254,.221])
}
// Sheds visible in the satellite strip. Each tuple is centre x,z and extents.
for(let [a,b,w,d] of [[34,-305,7,9],[36,-267,6,13],[32,-221,7,8],[34,-172,8,11],[36,-132,6,7],[32,-94,8,10],[34,-37,7,10],[35,6,6,7],[33,58,8,9],[36,118,6,14],[32,170,7,10],[34,208,8,9],[34,277,8,11],[-36,-181,7,12],[-35,-115,8,9],[-36,-39,6,9],[-36,-6,8,8],[-36,32,8,11],[-37,82,6,11],[-35,151,7,11],[-34,201,7,10],[-35,266,8,9]]){
 box(a,0,b,w,2.85,d,[.44,.36,.29]);box(a,2.85,b,w+.4,.22,d+.4,cement)
 for(let t of [-1,1]){
  barriers.push([a+t*w/2,b-d/2,a+t*w/2,b+d/2],[a-w/2,b+t*d/2,a+w/2,b+t*d/2])
 }
}
for(let s of [1,-1]){
 let prev
 for(let b of (s>0?[-320,-291,-266,-235,-197,-168,-139,-113.25,-77,-48,-15,11,43,76,108,140,170,201,229,263,296,319]:[-314,-283,-246,-205,-172,-143,-108,-80,-43,-15,18,53,92,124,153,181,212,243,272,302])){
  if(b===-108)continue
  const a=s*(s>0?6.65:8.05)+Math.sin(b)*.28
  posts.push([a,b]);box(a,-.2,b,.21,8.5,.21,cement);box(a,0,b,.24,1.35,.24,[.76,.75,.7])
  for(let h of [1.32,1.94]){
   box(a,h,b,.242,.043,.242,metal)
   bolt(a-s*.124,h+.02,b,s)
  }
  if(Math.abs(b)%3===0){
   box(a-s*.18,1.445,b,.14,.373,.265,[.49,.52,.52])
   box(a-s*.253,1.6,b,.015,.091,.16,iron)
   box(a-s*.264,1.621,b,.011,.056,.125,[.28,.37,.38])
   box(a-s*.129,.02,b,.034,1.43,.033,metal)
  }
  box(a,7.88,b,1.55,.09,.1,metal)
  for(let off of [-.61,0,.61]){
   box(a+off,7.96,b,.1,.19,.1,metal)
   if(prev){
    const at=(t,y)=>[prev[0]+(a-prev[0])*t+off,8.1-3.6*t*(1-t)+y,prev[1]+(b-prev[1])*t]
    for(let i=0;i<12;i++){let t=i/12,u=(i+1)/12;face([at(t,0),at(u,0),at(u,.052),at(t,.052)],metal)}
   }
  }
  prev=[a,b]
 }
}
for(let b of [-1,1]){face([[-400,-40,b*400],[400,-40,b*400],[400,400,b*400],[-400,400,b*400]],white,5);face([[b*400,-40,-400],[b*400,-40,400],[b*400,400,400],[b*400,400,-400]],white,5)}
face([[-400,400,-400],[400,400,-400],[400,400,400],[-400,400,400]],white,5)
// Leaf clusters around visible trees and hedges.
for(let [a,b,h] of [[10,-269,8],[10,-173,5],[9,-149,3],[10,-94,4],[9,-66,7],[10,9,8],[10,40,4],[10,105,6],[9,115,4],[10,235,5],[10,262,4],[-12,-147,4],[-12,-127,4],[-13.3,-113.9,7.6],[-13,-117.7,7],[-13.65,-122,5.8],[-12,-92,5],[-11.3,-102.1,5.4],[-13,-69,5],[-12,-37,4],[-12,-18,6],[-13,11,8],[-12,73,4],[-13,175,4],[-13,245,4],[-17,318,10],[16,317,10],[23,320,12],[-24,320,12]]){
 box(a,0,b,.24,h*.76,.24,[.29,.24,.18]);posts.push([a,b])
 for(let i=0;i<25;i++){
  const r=h*.25,u=a+r*.67*Math.sin(i*2.4),v=b+r*.67*Math.cos(i*2.4),y=h*((b< -100&&b> -124?.28:.39)+i*.019)
  const dx=r*Math.sin(i*1.41),dz=r*Math.cos(i*1.41)
  face([[u-dx,y-r,v-dz],[u+dx,y-r,v+dz],[u+dx,y+r,v+dz],[u-dx,y+r,v-dz]],[b===-102.1?2:1,.71+i*.021,.1],6,tex(0,1,1,0))
 }
}
// House 18 has a broken roof slope, a lower right wing and a pedestrian gate.
{
 const wood=[.157,.092,.078],siding=[.69,.58,.41],roof=[.285,.204,.188]
 const a=11.3,l=-117.4,r=-108.3,end=-102.1,b=25.55
 for(let z=-116.6;z< -99;z+=.156){
  const tone=wood.map(t=>t*(1.38+.17*Math.sin(z*26))),h=1.81+.009*Math.sin(z*21)
  blade(8.0575,z-.066,z+.066,.025,h,tone,9)
  blade(8.1225,z-.066,z+.066,.025,h,wood)
  for(const t of [z-.066,z+.066])face([[8.0575,.025,t],[8.1225,.025,t],[8.1225,h,t],[8.0575,h,t]],wood)
  face([[8.0575,h,z-.066],[8.1225,h,z-.066],[8.1225,h,z+.066],[8.0575,h,z+.066]],tone)
 }
 for(let y of [.34,1.49])box(8.17,y,-107.8,.06,.085,17.6,wood)
 for(let z of [-110.04,-108.84])box(8.01,-.06,z,.09,2.1,.09,wood)
 box(8.01,2,-109.44,.09,.08,1.28,wood)
 latch(8.017,1.115,-108.96,1)
 for(let y of [.34,1.49]){
  box(8.023,y,-109.81,.041,.071,.45,iron)
  roundPost(7.965,-110.00,y-.045,.029,.16,metal)
  for(let z=-116.6;z< -99;z+=.156)bolt(8.054,y+.041,z,1,metal,.009)
 }
 // Folded lid, mail slot, cylinder and bottom drain holes.
 box(7.953,1.702,-108.43,.272,.025,.365,iron)
 box(7.864,1.536,-108.43,.016,.042,.25,[.042,.039,.037])
 box(7.863,1.363,-108.43,.021,.134,.277,[.287,.30,.297])
 bolt(7.849,1.445,-108.43,1,brass,.019)
 for(let j=-2;j<=2;j++)box(7.851,1.384,-108.43+.036*j,.006,.014,.021,iron)
 box(7.97,1.31,-108.43,.2,.39,.32,metal)
 box(7.85,1.56,-108.43,.05,.034,.24,cement)
 for(let i=0;i<5;i++)box(7.84-i*.31,.078,-109.44,.29,.052,1.22,[.54,.43,.32])
}
function roundPost(a,b,y,r,h,c){
 const pt=(i,Y)=>[a+r*Math.cos(i*PI/12),Y,b+r*Math.sin(i*PI/12)]
 for(let i=0;i<24;i++){
  face([pt(i,y),pt(i+1,y),pt(i+1,y+h),pt(i,y+h)],c.map(q=>q*(.8+.2*Math.cos(i*PI/12))))
  face([[a,y+h,b],pt(i,y+h),pt(i+1,y+h)],c)
 }
}
// Approximate sidewalk service locations. No surveyed utility coordinates.
{
 const a=4.99,b=-13.6,y=level(a,b)+.092
 roundPost(a,b,y-.22,.39,.22,cement);roundPost(a,b,y,.337,.018,metal)
 for(let i=0;i<24;i++){
  const point=(j,r)=>[a+Math.cos(j*PI/12)*r,y+.021,b+Math.sin(j*PI/12)*r]
  face([point(i,.308),point(i+1,.308),point(i+1,.337),point(i,.337)],[.42,.34,.27])
 }
 for(let i=-4;i<=4;i++)box(a+i*.062,y+.018,b,.018,.009,2*Math.sqrt(.09-(i*.062)**2),[.32,.29,.26])
}
for(let [a,b] of [[-8.5,-74.7],[6.38,118.2]]){
 const blue=[.13,.37,.45]
 posts.push([a,b])
 roundPost(a,b,-.13,.47,.23,cement);roundPost(a,b,.1,.18,.18,metal)
 roundPost(a,b,.24,.108,.97,blue);roundPost(a,b,1.19,.15,.13,blue)
 for(let y of [.24,.84,1.17])roundPost(a,b,y,.128,.045,metal)
 for(let i=0;i<6;i++)roundPost(a+.147*Math.sin(i*PI/3),b+.147*Math.cos(i*PI/3),.28,.017,.024,zinc)
 roundPost(a-.35,b,.773,.063,.029,zinc)
 box(a-.19,.9,b,.41,.095,.105,blue);roundPost(a-.35,b,.79,.055,.15,metal)
 box(a-.16,1.32,b,.54,.055,.06,metal);box(a-.4,1.32,b,.18,.06,.085,blue)
}
for(let [a,b,h] of [[7.19,-115.3,1.52],[7.24,-107,1.86],[7.31,-105.8,1.32],[7.24,-104.5,1.26],[7.33,-103.45,1.13],[7.13,-102.3,1.06],[7.15,-131,1.38],[7,-228,1.52],[7.1,-226,1.24],[7.25,-223.9,1.2],[7.15,-220,1.52],[7.26,188,1.34],[7.14,189,1.01],[-9.65,186,.81],[-9.3,190,.73],[7.2,236,1.7],[7.2,237.8,1.63],[7,-172,1.61],[-9,-101,1.59],[-9,-97,1.32],[7,-155,1.4],[7,38,1.3],[7,117,1.56],[-9,201,1.72],[7,261,1.69]]){
 for(let i=0;i<19;i++){
  const x=a+.37*Math.sin(i*1.7+b),z=b+.56*Math.cos(i*2.7+b),y=h*(.25+i*.024+.13*Math.sin(i*6.8+b)),r=h*(.4+.081*Math.sin(i+b)),dx=r*Math.sin(i),dz=r*Math.cos(i)
  face([[x-dx,y-r,z-dz],[x+dx,y-r,z+dz],[x+dx,y+r,z+dz],[x-dx,y+r,z-dz]],[0,.87+i*.018,0],6,tex(0,1,1,0))
 }
}

// Small loose stones and flowering weeds along unpaved edges.
for(let i=1;i<=2800;i++){
 const b=-318+633*((i*.75487766)%1),s=i%2?1:-1
 if(Math.abs(b+74)<4||Math.abs(b-46)<4)continue
 const a=s*(3.28+.86*(.5+.5*Math.sin(i*5.7))),y=level(a,b)+.004,r=.014+.032*(1+Math.cos(i*2.35))
 const q=[[a-r,y,b],[a,y,b+r*.7],[a+r*.92,y,b+r*.31],[a+r*.18,y,b-r*.61]]
 const v=.38+.12*Math.sin(i)
 for(let j=0;j<4;j++)face([q[j],q[(j+1)%4],[a,y+r*.48,b]],[v+j*.035,v+j*.032,v*.9+j*.03])
}
for(const [a,b] of [[6.4,-107.9],[6.68,-113],[6.42,-226.8],[-9,-101],[6.4,189],[-7,132],[6.6,-254],[-9,233],[6.7,96]]){
 for(let i=0;i<43;i++){
  const x=a+.31*Math.cos(i*2.61),z=b+.87*Math.sin(i*4.91),h=.14+.084*Math.sin(i*2.37)
  face([[x,.0,z-.01],[x,.0,z+.01],[x+.037,h,z]],[.33,.44,.12])
  for(let j=0;j<5;j++){
   const petal=t=>[x+.037+.023*Math.cos(t*PI*.4),h+.009,z+.023*Math.sin(t*PI*.4)]
   face([[x+.037,h,z],petal(j),petal(j+1)],i%3?[.96,.75,.16]:[.97,.94,.85])
  }
 }
}
// Concrete approach and low railing outside the shop.
for(let b=-124;b< -111;b+=2)box(-10.8,0,b,.06,.85,.063,metal)
for(let y of [.36,.81])box(-10.8,y,-118,.063,.049,12,metal)
barriers.push([-10.8,-124,-10.8,-112])
// Gate numbers and the two small wall plates across from each other.
for(let i=0;i<doors.length;i++){
 const [n,X,Z]=doors[i],s=Math.sign(X),g=gates.filter(o=>Math.sign(o.a)===s).sort((a,b)=>Math.abs(a.g-Z)-Math.abs(b.g-Z))[0]
 if(n!=='18'&&n!=='17'&&(!g||Math.abs(g.g-Z)>12||g.number))continue
 if(n!=='18'&&n!=='17')g.number=n
 const a=n==='18'?11.21:n==='17'?-15.445:g.a-s*.15,b=n==='18'?-116.87:n==='17'?-106.34:g.g-s*.94
 const h=n==='18'?2.31:n==='17'?2.16:Math.min(1.46,g.h-.38),u=i%8*128,v=Math.floor(i/8)*48
 face([[a,h,b-.32*s],[a,h,b+.32*s],[a,h+.24,b+.32*s],[a,h+.24,b-.32*s]],white,1,tex(u+1,v+1,u+126,v+46))
}
// Group triangles once by distance along the street, then submit nearby sections only.
let bounds=[]
// Verge tufts grouped along the shoulders, with gaps at driveways.
for(let i=0;i<2150;i++){
 const b=-318+628*((i*.618034)%1),side=i%2?-1:1
 if(garageList.some(([k,q,w])=>(k?-1:1)===side&&Math.abs(q-b)<w*.61)||gates.some(o=>Math.sign(o.a)===side&&Math.abs(o.g-b)<2.06)||Math.abs(b+74)<4||Math.abs(b-46)<4||side<0&&Math.abs(b+110)<11)continue
 const a=side*(side>0?6.28+.86*(1+Math.sin(i*3.88)):6.84+1.66*(1+Math.sin(i*2.17)))
 for(let j=0;j<4;j++){
  const X=a+.16*Math.cos(j+i),B=b+.24*Math.sin(i+j),H=.098+.162*(1.+Math.cos(i*4.68+j))
  face([[X,-.02,B-.059],[X+.031,-.02,B+.072],[X+.17*Math.sin(i),H,B+.13*Math.cos(j)]],[.32+.073*Math.cos(j),.421+.061*Math.cos(i),.129])
 }
}
for(const gate of gates)gateLeaf(gate)
G.bindBuffer(G.ARRAY_BUFFER,buffer)
G.bufferData(G.ARRAY_BUFFER,total*4,G.STATIC_DRAW)
let cursor=0
for(const [k,parts] of chunks){
 const first=cursor
 for(const {arr,n} of parts){
  G.bufferSubData(G.ARRAY_BUFFER,cursor*4,arr.subarray(0,n))
  cursor+=n
 }
 bounds.push([k,first/9,(cursor-first)/9])
}
chunks.clear()
function streetFree(A,B){
 if(B< -325||B>326||A< ((B< -108.36&&B> -127.64)?-15.15:-10.13)||A>7.83||footprint(A,B))return false
 if(posts.some(([a,b])=>Math.hypot(a-A,b-B)<.39))return false
 if(gates.some(o=>Math.abs(A-o.a)<.34&&Math.abs(B-o.g)<o.w/2+.025))return false
 return !barriers.some(([a,b,u,v])=>{
  const dx=u-a,dz=v-b,t=clamp(((A-a)*dx+(B-b)*dz)/(dx*dx+dz*dz||1),0,1)
  return (a+dx*t-A)**2+(b+dz*t-B)**2<.34**2
 })
}
function toggleMode(){
 if(yard)return
 solid=!solid
 if(solid&&!streetFree(x,z))x=Math.sign(x)*5
 $('mode').textContent=solid?'Фото':'3D'
 $('label').textContent=solid?'БРАТСК / 3D':'БРАТСК / 360°'
 pitch=0;dirty=true
}
$('mode').onclick=toggleMode
Promise.all(['93.jpeg','92.jpeg','94.jpeg','95.jpeg'].map(fetchImage)).then(([a,b,r,l])=>{
 asphalt=texture(r,"rgb");shadows=texture(l,"rgb");G.bindTexture(G.TEXTURE_2D,asphalt);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.REPEAT)
 const ext=G.getExtension("EXT_texture_filter_anisotropic");if(ext)G.texParameterf(G.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,G.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
 atlas=texture(a,'rgb')
 if(compact){aerial3=texture(b,'rgb');dirty=true;return}
 let t=document.createElement('canvas');t.width=3840;t.height=682;t.getContext('2d').drawImage(b,0,0,t.width,t.height)
 aerial3=texture(t,'rgb');dirty=true
}).catch(()=>fail('Ошибка загрузки текстур'))
// Orthographic light view, snapped to an eight metre grid to prevent shimmer.
const sunlight=program(`
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=3) in float kind;
uniform float centerZ;
out vec2 st;
out float k;
void main(){
 st=uv;k=kind;
 vec2 ground=pos.xz+pos.y*vec2(.82,.78)-vec2(0.,centerZ);
 gl_Position=vec4(ground/32.,1.-pos.y*.125,1.);
}`,`
in vec2 st;
in float k;
void main(){
 if(k<.5 || (k>4.5 && k<5.5))discard;
 if(k>5.5 && k<6.5 && length(st-.5)>.39)discard;
}`)
const sunDepth=G.createTexture(),sunFbo=G.createFramebuffer()
G.bindTexture(G.TEXTURE_2D,sunDepth)
G.texStorage2D(G.TEXTURE_2D,1,G.DEPTH_COMPONENT24,2048,2048)
for(const name of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,name,G.LINEAR)
G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_MODE,G.COMPARE_REF_TO_TEXTURE)
G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_FUNC,G.LEQUAL)
G.bindFramebuffer(G.FRAMEBUFFER,sunFbo)
G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,sunDepth,0)
G.drawBuffers([G.NONE]);G.readBuffer(G.NONE)
G.bindFramebuffer(G.FRAMEBUFFER,null)
let sunZ=Infinity
function updateLighting(){
 const target=Math.round(z/8)*8
 if(sunZ===target)return
 sunZ=target
 G.bindFramebuffer(G.FRAMEBUFFER,sunFbo);G.viewport(0,0,2048,2048)
 G.clear(G.DEPTH_BUFFER_BIT);G.enable(G.DEPTH_TEST)
 G.useProgram(sunlight);G.uniform1f(uniform(sunlight,'centerZ'),sunZ)
 G.bindVertexArray(vao)
 for(const [k,start,count] of bounds)if(Math.abs(k*32+16-sunZ)<72)G.drawArrays(G.TRIANGLES,start,count)
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.viewport(0,0,canvas.width,canvas.height)
}

function streetDraw(){
 if(!atlas)return
 updateLighting()
 pitch=clamp(pitch,-1.25,1.25)
 const ratio=canvas.width/canvas.height,sy=zoom*Math.max(1.48,ratio*.84)
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.clearColor(.71,.79,.85,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
 G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.useProgram(scene);G.bindVertexArray(vao)
 bind(0,atlas);bind(1,aerial3);bind(2,asphalt);bind(3,shadows);bind(4,sunDepth)
 G.uniform1i(sceneLoc("sun"),4);G.uniform1f(sceneLoc("centerZ"),sunZ)
 G.uniform1i(sceneLoc("asphalt"),2);G.uniform1i(sceneLoc("shadows"),3)
 G.uniform1i(sceneLoc('photos'),0);G.uniform1i(sceneLoc('sat'),1)
 G.uniform3f(sceneLoc('eye'),x,1.69,z)
 G.uniform4f(sceneLoc('rot'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
 G.uniform2f(sceneLoc('lens'),sy/ratio,sy)
 for(const [k,start,count] of bounds){
  if(k===999 || Math.abs(k*32+16-z)<(compact?145:245))G.drawArrays(G.TRIANGLES,start,count)
 }
 G.bindVertexArray(null)
 const score=([,a,b])=>Math.abs((b-z)*Math.cos(yaw)-(a-x)*Math.sin(yaw))+.2*Math.hypot(a-x,b-z)+(((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))<0?75:0)
 const home=doors.reduce((a,b)=>score(a)<score(b)?a:b)
 $('title').textContent='Юности, '+home[0]
 $('pin').textContent=Math.round(z+325)+' м по улице · 3D'
 $('point').style.left=((z+325)/651*100)+'%'
 if(!ready){$('enter').disabled=false;$('enter').textContent='Начать прогулку';ready=true}
 dirty=false
}
