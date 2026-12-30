// Coordinates in metres. +x north, +z east. Photo and satellite modes share the camera.
let solid=true, atlas, aerial3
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
uniform sampler2D photos,sat;
uniform vec3 eye;
out vec4 color;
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
 vec3 rgb=c;
 vec3 ray=normalize(p-eye);
 vec3 haze=vec3(.82,.855,.86);
 if(k>5.5){
  vec2 q=st*2.-1.;
  float t=grain(p.xz*4.+p.y)+.5*grain(p.xy*15.)+.4*grain(p.zy*42.);
  vec3 leaf=texture(photos,(vec2(c.r>.5?131.:1.,3969.)+vec2(st.x,1.-st.y)*vec2(123.,110.))/4096.).rgb;
  if(length(q)>.52+t*.42 || t<.44)discard;
  if(leaf.g<leaf.r*.96 || leaf.b>leaf.g*.96)discard;
  rgb=mix(leaf,vec3(.18,.26,.085),.32)*(.35+t*.39+st.y*.51)*c.g;
  color=vec4(mix(rgb,haze,smoothstep(30.,180.,dist)),1);return;
 }
 if(k>4.5){
  vec2 q=ray.xz/max(.04,ray.y);
  float clouds=.58*grain(q*1.4)+.27*grain(q*4.)+.15*grain(q*11.);
  rgb=mix(haze,mix(vec3(.39,.64,.84),vec3(.96,.96,.93),smoothstep(.32,.68,clouds)),smoothstep(.0,.55,ray.y));
  color=vec4(rgb,1);return;
 }
 if(k<.5){
  float g=grain(p.xz*1.7),d=abs(p.x)+g*.22;
  float n=(noise(floor(p.xz*70.))-.5)*max(.12,1.-dist*.065);
  vec3 yard=texture(sat,vec2((p.z+360.)/720.,(64.-p.x)/128.)).rgb;
  vec3 grass=mix(vec3(.23,.29,.12),vec3(.53,.46,.32),g);
  vec3 soil=mix(vec3(.52,.44,.36),grass,smoothstep(4.,8.,d)*smoothstep(.23,.62,grain(p.xz*.53)));
  vec3 road=vec3(.426,.411,.391)+.067*g+.04*grain(p.xz*.27)+.05*grain(p.xz*12.);
  road-=.12*smoothstep(.71,.95,g)*smoothstep(.42,.65,grain(p.xz*.27));
  rgb=mix(road,soil,smoothstep(3.1,3.55,d));
  rgb=mix(rgb,yard,smoothstep(9.,13.,d))+.17*n;
  if(p.x>3.5 && p.x<8.4){
   float edge=abs(p.x-5.15);
   if(edge<.82)rgb=vec3(.456,.409,.36)+n*.16+grain(p.xz*4.)*.044;
   if(abs(edge-.81)<.035)rgb=vec3(.68,.62,.56);
   if(edge>.84 && abs(p.z+110.)<9.)rgb=mix(rgb,grass,.78);
   float shadow=min(length((p.xz-vec2(7.13,-115.3))*vec2(1.,.86)),length(vec2(p.x-7.1,max(0.,abs(p.z+104.75)-2.4))));
   rgb*=.46+.54*smoothstep(.35,1.05,shadow);
   if(abs(p.z+109.42)<.65 && p.x>5.85)rgb=vec3(.48,.39,.31)+n*.18;
  }
  rgb*=1.-.28*smoothstep(6.6,8.35,d)*(1.-smoothstep(8.35,10.,d));
 }else if(k<2.5){
  rgb=texture(photos,st/4096.).rgb*c;
  if(k>1.5)rgb*=.93+.07*sin(p.z*58.)+.08*grain(vec2(p.z*7.,p.y*2.));
 }else if(k<3.5){
  rgb*=.92+.08*sin(p.x*39.)+.045*grain(p.xz*7.);
 }else{
  rgb*=.93+.12*grain(vec2(p.x+p.z,p.y)*5.);
 }
 rgb*=.68+.32*smoothstep(-.1,.42,p.y+float(k<.5));
 color=vec4(mix(rgb,haze,smoothstep(25.,210.,dist)),1.);
}`)
const sceneLoc=n=>uniform(scene,n),vao=G.createVertexArray(),buffer=G.createBuffer()
G.bindVertexArray(vao);G.bindBuffer(G.ARRAY_BUFFER,buffer)
;[3,2,3,1].forEach((size,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,36,[0,12,20,32][i])})
G.bindVertexArray(null)
const verts=[],barriers=[],gates=[],posts=[],metal=[.22,.21,.19],cement=[.59,.55,.49]
const level=(a,b)=>.042*Math.sin(b*.33)+.025*Math.cos(b*1.4+a)+(.011+.029*smooth((Math.abs(a)-3)/3))*Math.sin(b*2.8+a*1.8)*Math.cos(a*2)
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
// The wall ring follows each surveyed footprint. Separate roof and gable allow side views.
doors.forEach(([n,X,Z,poly],i)=>{
 if(n==="18")return
 const s=Math.sign(X),zs=poly.map(p=>p[1]),xs=poly.map(p=>s*p[0])
 const a=Math.min(...xs)*s,b=Math.max(...xs)*s,l=Math.min(...zs),r=Math.max(...zs),m=(l+r)/2
 const [h,f]=profile[i],e=h*(1-f),u=i%8*512+2,v=Math.floor(i/8)*320+2
 const left=s>0?l:r,right=s>0?r:l
 const side=[[.56,.42,.31],[.73,.69,.59],[.5,.36,.29],[.64,.58,.48]][i%4]
 for(let j=1;j<poly.length;j++)wall(...poly[j-1],...poly[j],e,side)
 face([[a-s*.03,-.12,left],[a-s*.03,-.12,right],[a-s*.03,e,right],[a-s*.03,e,left]],white,1,tex(u,v+316*f,u+508,v+316))
 for(let A of [a-s*.03,b])face([[A,e,left],[A,e,right],[A,h,m]],white,1,[[u,v+316*f],[u+508,v+316*f],[u+254,v]])
 for(let q of [l-.24,r+.24]){
  const shade=q<m?.29:.42
  face([[a-s*.34,e,q],[b+s*.34,e,q],[b+s*.34,h,m],[a-s*.34,h,m]],[shade,shade*.94,shade*.93],3)
  for(let t=2;t<Math.abs(b-a)-1;t+=3.8){
   box(a+s*t,1.05,q===l-.24?l:r,1.35,1.47,.1,[.82,.8,.71])
   box(a+s*t,1.14,q===l-.24?l:r,1.17,1.28,.13,[.22,.28,.3])
  }
 }
})
// Parcel edges and driveway centres traced along each side, in local street metres.
const lots=[
 [-320,-302,-281,-255,-238,-218,-189,-160,-139,-119,-99,-79,-69,-44,-21,-3,19,41,51,78,101,135,160,178,198,222,244,263,283,310],
 [-319,-290,-269,-250,-219,-183,-155,-128,-103,-79,-69,-47,-25,-4,17,41,51,79,101,120,143,161,182,202,222,248,275,289,309]]
const drives=[
 [-313,-294,-263,-242,-224,-196,-176,-151,-124,-101,-82,null,-61,-36,-13,13,35,null,72,81,120,155,175,195,216,240,258,278,301],
 [-300,-275,-259,-233,-211,-169,-140,-114,-93,null,-62,-29,-12,12,33,null,60,96,116,137,156,178,189,213,229,258,281,301]]
function fence(side,l,r,gate=false){
 const a=side?-10.4:8.1,h=gate?2.06:1.9
 for(let b=l;b<r-.00001;){
  const u=(b+325)/651*8,j=Math.floor(u+1e-6),v=Math.min(r,(j+1)*651/8-325)
  let t=1920+side*1024+j*128
  face([[a,-.14,b],[a,-.14,v],[a,h,v],[a,h,b]],white,2,tex(Math.max(1,(u-j)*4096),t+2,Math.min(4094,((v+325)/651*8-j)*4096),t+126))
  b=v
 }
 box(a,h,(l+r)/2,.095,.055,r-l,metal)
 if(!gate)barriers.push([a,l,a,r])
}
lots.forEach((row,k)=>{
 const a=k?-10.4:8.1,s=k?-1:1
 for(let i=1;i<row.length;i++){
  const l=row[i-1],r=row[i],g=drives[k][i-1]
  if(g==null)continue
  wall(a,l,43*s,l,1.78,[.39,.33,.28])
  wall(43*s,l,43*s,r,1.84,metal)
  if(i===row.length-1||drives[k][i]==null)wall(a,r,43*s,r,1.78,metal)
  if(k===0&&l===-119){
   fence(0,l,-116.6);barriers.push([a,-116.6,a,r])
   continue
  }
  fence(k,l,g-1.82);fence(k,g+1.82,r)
  gates.push({a,g,k})
  for(let q of [g-1.87,g+1.87])box(a,-.15,q,.25,2.38,.22,metal)
  for(let q=l;q<r;q+=2.6)if(Math.abs(q-g)>2)box(a,-.15,q,.13,2.16,.13,metal)
 }
})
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
  const a=s*(s>0?6.65:8.05)+Math.sin(b)*.28
  posts.push([a,b]);box(a,-.2,b,.21,8.5,.21,cement);box(a,0,b,.24,1.35,.24,[.76,.75,.7])
  box(a,7.88,b,1.55,.09,.1,metal)
  for(let off of [-.61,0,.61]){
   box(a+off,7.96,b,.1,.19,.1,metal)
   if(prev){
    const at=(t,y)=>[prev[0]+(a-prev[0])*t+off,8.1-3.6*t*(1-t)+y,prev[1]+(b-prev[1])*t]
    for(let i=0;i<12;i++){let t=i/12,u=(i+1)/12;face([at(t,0),at(u,0),at(u,.035),at(t,.035)],metal)}
   }
  }
  prev=[a,b]
 }
}
for(let b of [-1,1]){face([[-400,-40,b*400],[400,-40,b*400],[400,400,b*400],[-400,400,b*400]],white,5);face([[b*400,-40,-400],[b*400,-40,400],[b*400,400,400],[b*400,400,-400]],white,5)}
face([[-400,400,-400],[400,400,-400],[400,400,400],[-400,400,400]],white,5)
// Leaf clusters around visible trees and hedges.
for(let [a,b,h] of [[10,-269,8],[10,-173,5],[9,-149,3],[10,-94,4],[9,-66,7],[10,9,8],[10,40,4],[10,105,6],[9,115,4],[10,235,5],[10,262,4],[-12,-147,4],[-12,-127,4],[-12,-110,6],[-12,-92,5],[-13,-69,5],[-12,-37,4],[-12,-18,6],[-13,11,8],[-12,73,4],[-13,175,4],[-13,245,4],[-17,318,10],[16,317,10],[23,320,12],[-24,320,12]]){
 box(a,0,b,.24,h*.76,.24,[.29,.24,.18]);posts.push([a,b])
 for(let i=0;i<25;i++){
  const r=h*.25,u=a+r*.67*Math.sin(i*2.4),v=b+r*.67*Math.cos(i*2.4),y=h*(.42+i*.016)
  const dx=r*Math.sin(i*1.41),dz=r*Math.cos(i*1.41)
  face([[u-dx,y-r,v-dz],[u+dx,y-r,v+dz],[u+dx,y+r,v+dz],[u-dx,y+r,v-dz]],[1,.76+i*.022,.1],6,tex(0,1,1,0))
 }
}
// House 18 has a broken roof slope, a lower right wing and a pedestrian gate.
{
 const wood=[.157,.092,.078],siding=[.69,.58,.41],roof=[.285,.204,.188]
 const a=11.3,l=-117.4,r=-108.3,end=-102.1,b=25.55
 box(18.45,0,-109.75,14.2,3.54,15.3,siding)
 const ridge=[[l,3.54],[l+1.6,5.86],[-112.98,7.53],[r-1.89,6.04],[r,3.54]]
 for(let j=1;j<ridge.length;j++){
  const [u,h]=ridge[j-1],[v,t]=ridge[j]
  const uv=(z,y)=>[3074+508*(z-l)/(r-l),1917-y/7.53*315]
  face([[a,0,u],[a,0,v],[a,t,v],[a,h,u]],white,1,[uv(u,0),uv(v,0),uv(v,t),uv(u,h)])
  face([[a-.28,h,u],[a-.28,t,v],[b,t,v],[b,h,u]],roof,3)
  face([[a-.29,h-.12,u],[a-.29,t-.12,v],[a-.29,t,v],[a-.29,h,u]],wood)
 }
 face([[a,0,r],[a,0,end],[a,3.54,end],[a,3.54,r]],white,1,tex(3586,1602,4093,1917))
 face([[11.04,3.54,r-.1],[11.04,3.54,end+.22],[15,5.98,end+.22],[15,5.98,r-1.65]],roof,3)
 face([[15,5.98,r-1.65],[15,5.98,end+.22],[b,3.54,end+.22],[b,3.54,r-.1]],roof,3)
 box(11.04,3.48,-105.1,.16,.13,6.55,metal)
 for(let z=-116.6;z< -99;z+=.156)box(8.09,.025,z,.065,1.79,.132,wood)
 for(let y of [.34,1.49])box(8.17,y,-107.8,.06,.085,17.6,wood)
 for(let z of [-110.04,-108.84])box(8.01,-.06,z,.09,2.1,.09,wood)
 box(8.01,2,-109.44,.09,.08,1.28,wood)
 box(7.96,1.11,-108.96,.11,.09,.08,cement)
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
 for(let i=-4;i<=4;i++)box(a+i*.062,y+.018,b,.018,.009,2*Math.sqrt(.09-(i*.062)**2),[.32,.29,.26])
}
for(let [a,b] of [[6.37,-81.6],[6.38,118.2]]){
 const blue=[.13,.37,.45]
 posts.push([a,b])
 roundPost(a,b,-.13,.47,.23,cement);roundPost(a,b,.1,.18,.18,metal)
 roundPost(a,b,.24,.108,.97,blue);roundPost(a,b,1.19,.15,.13,blue)
 box(a-.19,.9,b,.41,.095,.105,blue);roundPost(a-.35,b,.79,.055,.15,metal)
 box(a-.16,1.32,b,.54,.055,.06,metal);box(a-.4,1.32,b,.18,.06,.085,blue)
}
for(let [a,b,h] of [[7.19,-115.3,1.52],[7.24,-107,1.86],[7.31,-105.8,1.32],[7.24,-104.5,1.26],[7.33,-103.45,1.13],[7.13,-102.3,1.06],[7.15,-131,1.38],[-9,-101,1.59],[-9,-97,1.32],[7,-155,1.4],[7,38,1.3],[7,117,1.56],[-9,201,1.72],[7,261,1.69]]){
 for(let i=0;i<19;i++){
  const x=a+.29*Math.sin(i*1.7),z=b+.45*Math.cos(i*2.7),y=h*(.25+i*.024),r=h*.42,dx=r*Math.sin(i),dz=r*Math.cos(i)
  face([[x-dx,y-r,z-dz],[x+dx,y-r,z+dz],[x+dx,y+r,z+dz],[x-dx,y+r,z-dz]],[0,.87+i*.018,0],6,tex(0,1,1,0))
 }
}

const staticCount=verts.length
function uploadScene(){
 verts.length=staticCount
 for(let {a,g,k} of gates){
  fence(k,g-1.82,g+1.82,true)
  for(let y of [.14,1.93])box(a,y,g,.14,.065,3.62,metal)
  box(a,0,g,.14,2.07,.065,metal);box(a-Math.sign(a)*.11,1,g+.16,.085,.07,.29,cement)
 }
 G.bindBuffer(G.ARRAY_BUFFER,buffer);G.bufferData(G.ARRAY_BUFFER,new Float32Array(verts),G.STATIC_DRAW)
}
uploadScene()
function streetFree(A,B){
 if(B< -325||B>326||A< -10.13||A>7.83||footprint(A,B))return false
 if(posts.some(([a,b])=>Math.hypot(a-A,b-B)<.39))return false
 if(gates.some(o=>Math.abs(A-o.a)<.34&&Math.abs(B-o.g)<1.86))return false
 return !barriers.some(([a,b,u,v])=>{
  const dx=u-a,dz=v-b,t=clamp(((A-a)*dx+(B-b)*dz)/(dx*dx+dz*dz||1),0,1)
  return (a+dx*t-A)**2+(b+dz*t-B)**2<.34**2
 })
}
function toggleMode(){
 if(yard)return
 solid=!solid
 if(!free(x,z))x=Math.sign(x)*5
 $('mode').textContent=solid?'Фото':'3D'
 $('label').textContent=solid?'БРАТСК / 3D':'БРАТСК / 360°'
 pitch=0;dirty=true
}
$('mode').onclick=toggleMode
Promise.all(['93.jpeg','92.jpeg'].map(fetchImage)).then(([a,b])=>{
 atlas=texture(a,'rgb')
 let t=document.createElement('canvas');t.width=3840;t.height=682;t.getContext('2d').drawImage(b,0,0,t.width,t.height)
 aerial3=texture(t,'rgb');dirty=true
}).catch(()=>fail('Ошибка загрузки текстур'))
function streetDraw(){
 if(!atlas)return
 pitch=clamp(pitch,-1.25,1.25)
 const ratio=canvas.width/canvas.height,sy=zoom*Math.max(1.48,ratio*.84)
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.clearColor(.71,.79,.85,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
 G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.useProgram(scene);G.bindVertexArray(vao)
 bind(0,atlas);bind(1,aerial3)
 G.uniform1i(sceneLoc('photos'),0);G.uniform1i(sceneLoc('sat'),1)
 G.uniform3f(sceneLoc('eye'),x,1.69+level(x,z),z)
 G.uniform4f(sceneLoc('rot'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
 G.uniform2f(sceneLoc('lens'),sy/ratio,sy)
 G.drawArrays(G.TRIANGLES,0,verts.length/9);G.bindVertexArray(null)
 const score=([,a,b])=>Math.hypot(a-x,b-z)-.85*((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))
 const home=doors.reduce((a,b)=>score(a)<score(b)?a:b)
 $('title').textContent='Юности, '+home[0]
 $('pin').textContent=Math.round(z+325)+' м по улице · 3D'
 $('point').style.left=((z+325)/651*100)+'%'
 if(!ready){$('enter').disabled=false;$('enter').textContent='Начать прогулку';ready=true}
 dirty=false
}
