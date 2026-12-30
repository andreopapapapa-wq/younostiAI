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
 vec3 haze=vec3(.82,.855,.86);
 if(k>5.5 && k<6.5){
  vec2 q=st*2.-1.;
  float t=grain(p.xz*4.+p.y)+.5*grain(p.xy*15.)+.4*grain(p.zy*42.);
  vec3 leaf=texture(photos,(vec2(c.r>1.5?262.:c.r>.5?131.:1.,322.)+vec2(st.x,1.-st.y)*vec2(123.,110.))/vec2(1024.,512.)).rgb;
  if(length(q)>.52+t*.42 || t<.44)discard;
  if(c.r<1.5 && (leaf.g<leaf.r*.96 || leaf.b>leaf.g*.96))discard;
  rgb=mix(leaf,vec3(.18,.26,.085),.32)*(.35+t*.39+st.y*.51)*c.g;
  if(c.r>1.5){if(leaf.b>leaf.g*.99||leaf.r>leaf.g*1.03)discard;rgb=mix(leaf,rgb,.26);}
  color=vec4(mix(rgb,haze,smoothstep(30.,180.,distanceEye)),1);return;
 }
 if(k>4.5 && k<5.5){
  vec2 q=ray.xz/max(.04,ray.y);
  float clouds=.58*grain(q*.85)+.27*grain(q*4.)+.15*grain(q*11.);
  rgb=mix(haze,mix(vec3(.49,.65,.76),vec3(.96,.96,.93),smoothstep(.32,.68,clouds)),smoothstep(.0,.55,ray.y));
  color=vec4(rgb,1);return;
 }
 if(k>6.5){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 q=vec2(abs(n.x)>.6?p.z:p.x,p.y);
  float weather=grain(q*1.9)*.1+grain(q*7.)*.044;
  if(p.x< -15.25 && p.z< -105.8 && p.z> -129.6){
    rgb*=.86+grain(q*.8)*.16;
    rgb*=1.-.19*smoothstep(110.,117.,-p.z);
  }
  if(k>9.5){
   float sky=smoothstep(-.06,.27,ray.y+.034*grain(q*3.));
   rgb=mix(vec3(.115,.148,.154),vec3(.48,.57,.62),sky)*(.62+.37*grain(q*.62));
   rgb+=.07*step(.91,fract(q.x*8.))*(1.-smoothstep(.05,.4,fwidth(q.x)*8.));
  }else if(k>8.5){
   float j=q.x*6.;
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
  rgb*=textureLod(shadows,lightUV,0.).r;
  rgb*=1.-.27*smoothstep(6.6,8.35,roadEdge)*(1.-smoothstep(8.35,10.,roadEdge));
  if(abs(p.z+109.42)<.65 && p.x>5.85 && p.x<8.1)rgb*=vec3(1.12,.87,.79);
 }else if(k<2.5){
  if(k<1.5)rgb=texture(photos,st/vec2(1024.,512.)).rgb*c;
  else {
   float phase=fract(p.z*6.9);
   float fluting=smoothstep(.0,.13,phase)-smoothstep(.19,.28,phase);
   float aa=1.-smoothstep(.09,.65,fwidth(p.z)*6.9);
   rgb*=.86+(.22*fluting-.085*sin(phase*6.283))*aa+.14*grain(vec2(p.z*2.,p.y*.5));
   rgb+=.056*pow(1.-abs(ray.x),2.)+.04*grain(p.zy*24.);
  }
 }else if(k<3.5){
  vec3 N=normalize(cross(dFdx(p),dFdy(p)));
  float rib=abs(N.x)>abs(N.z)?p.z:p.x;
  rgb*=.85+.11*abs(N.y)+.07*sin(rib*39.)*(1.-smoothstep(.025,.16,fwidth(rib)))+.055*grain(p.xz*4.);
 }else{
  rgb*=.93+.12*grain(vec2(p.x+p.z,p.y)*5.);
 }
 rgb*=.68+.32*smoothstep(-.1,.42,p.y+float(k<.5));
 color=vec4(mix(rgb,haze,smoothstep(25.,210.,distanceEye)),1.);
}`)
const sceneLoc=n=>uniform(scene,n),vao=G.createVertexArray(),buffer=G.createBuffer()
G.bindVertexArray(vao);G.bindBuffer(G.ARRAY_BUFFER,buffer)
;[3,2,3,1].forEach((size,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,36,[0,12,20,32][i])})
G.bindVertexArray(null)
const verts=[],barriers=[],gates=[],posts=[],metal=[.22,.21,.19],cement=[.59,.55,.49]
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
// Parcel edges and driveway centres traced along each side, in local street metres.
const lots=[
 [-320,-302,-281,-255,-238,-218,-189,-160,-139,-119,-99,-79,-69,-44,-21,-3,19,41,51,78,101,135,160,178,198,222,244,263,283,310],
 [-319,-290,-269,-250,-219,-183,-155,-128,-103,-79,-69,-47,-25,-4,17,41,51,79,101,120,143,161,182,202,222,248,275,289,309]]
const drives=[
 [-313,-294,-263,-242,-224,-196,-176,-151,-124,-101,-82,null,-61,-36,-13,13,35,null,72,81,120,155,175,195,216,240,258,278,301],
 [-300,-275,-259,-233,-211,-169,-140,-114,-93,null,-62,-29,-12,12,33,null,60,96,116,137,156,178,189,213,229,258,281,301]]
// Panel finishes by lot, ordered from Michurina to Yangelya.
const finishes=[
 '6b3631 49322c 57342b 804534 254937 884134 463c32 554039 564039 3a2920 4c3830 0 274236 67412b 633f31 4f2b29 573334 0 396486 496655 858581 4d3025 77422b 893c2c 6b2820 244c36 442022 722c2b 686763',
 '6f4638 806b51 715849 5b5e5e 505254 4d2922 522923 56362b 5c2425 0 6c4434 474b36 263727 274433 48796c 0 7c766b 53372a 49302b 284b78 645344 20493f 5a392d 396870 68584b 59402c 734832 296573'].map(a=>a.split(' '))
function fence(side,l,r,gate=false){
 const a=side?-10.4:8.1,s=side?-1:1,mid=(l+r)/2
 const parcel=lots[side].findIndex(t=>t>mid)-1
 const hex=finishes[side][parcel]||'603934'
 const col=[0,2,4].map(q=>parseInt(hex.slice(q,q+2),16)/255)
 const timber=(side?[2,7,18,19,24]:[1,6,9,10,19,21]).includes(parcel)
 const h=gate?2.06:1.75+.22*Math.cos(parcel*4.63+side)
 const masonry=(side?[0,1,14]:[5,7,14,23,24,27]).includes(parcel)
 const panel=(z,b,color,k)=>face([[a,-.06,z],[a,-.06,b],[a,h,b],[a,h,z]],color,k)
 if(timber&&!gate){
  for(let z=l;z<r;z+=.156)panel(z,Math.min(z+.135,r),col,9)
  for(let y of [.36,1.42])box(a+s*.068,y,mid,.13,.104,r-l,metal)
 }else panel(l,r,col,2)
 if(masonry&&!gate){
  box(a,.02,mid,.22,.26,r-l,[.4,.285,.23])
  for(let z=l;z<r-.15;z+=3.8){
   box(a,-.08,z,.35,h+.26,.36,[.56,.265,.17])
   box(a,h+.17,z,.42,.092,.43,metal)
  }
 }
 box(a,h,mid,.095,.055,r-l,metal)
 if(!gate)barriers.push([a,l,a,r])
}
lots.forEach((row,k)=>{
 const a=k?-10.4:8.1,s=k?-1:1
 for(let i=1;i<row.length;i++){
  const l=row[i-1],r=row[i],g=drives[k][i-1]
  if(g==null)continue
  if(k===1&&l===-128){
   box(-13.7,0,-103.84,.113,1.34,4.29,[.345,.205,.135])
   for(let j=0;j<27;j++)box(-13.7,1.34,-105.9+j*.16,.056,.71,.041,metal)
   box(-13.7,2.035,-103.84,.1,.086,4.29,metal)
   wall(-13.7,-103,-10.4,-103,1.77,metal)
   barriers.push([a,-108,a,-103])
   continue
  }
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
  if(b===-108)continue
  const a=s*(s>0?6.65:8.05)+Math.sin(b)*.28
  posts.push([a,b]);box(a,-.2,b,.21,8.5,.21,cement);box(a,0,b,.24,1.35,.24,[.76,.75,.7])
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
 box(18.45,0,-109.75,14.2,3.54,15.3,siding)
 const ridge=[[l,3.54],[l+1.6,5.86],[-112.98,7.53],[r-1.89,6.04],[r,3.54]]
 for(let j=1;j<ridge.length;j++){
  const [u,h]=ridge[j-1],[v,t]=ridge[j]
  const uv=(z,y)=>[2+508*(z-l)/(r-l),317-y/7.53*315]
  face([[a,0,u],[a,0,v],[a,t,v],[a,h,u]],siding,7,[uv(u,0),uv(v,0),uv(v,t),uv(u,h)])
  face([[a-.28,h,u],[a-.28,t,v],[b,t,v],[b,h,u]],roof,3)
  face([[a-.29,h-.12,u],[a-.29,t-.12,v],[a-.29,t,v],[a-.29,h,u]],wood)
 }
 face([[a,0,r],[a,0,end],[a,3.54,end],[a,3.54,r]],[.63,.536,.397],7,tex(514,2,1021,317))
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
for(let [a,b] of [[-8.5,-74.7],[6.38,118.2]]){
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

// Concrete approach and low railing outside the shop.
for(let b=-124;b< -111;b+=2)box(-10.8,0,b,.06,.85,.063,metal)
for(let y of [.36,.81])box(-10.8,y,-118,.063,.049,12,metal)
barriers.push([-10.8,-124,-10.8,-112])
// Gate numbers and the two small wall plates across from each other.
for(let i=0;i<doors.length;i++){
 const [n,X,Z]=doors[i],s=Math.sign(X),g=gates.filter(o=>Math.sign(o.a)===s).sort((a,b)=>Math.abs(a.g-Z)-Math.abs(b.g-Z))[0]
 if(n!=='18'&&n!=='17'&&(!g||Math.abs(g.g-Z)>12||g.number))continue
 if(n!=='18'&&n!=='17')g.number=n
 const a=n==='18'?11.252:n==='17'?-15.445:g.a-s*.102,b=n==='18'?-116.87:n==='17'?-106.34:g.g-s*1.17
 const h=n==='18'?2.31:n==='17'?2.16:1.55,u=i%8*128,v=Math.floor(i/8)*48
 face([[a,h,b-.32*s],[a,h,b+.32*s],[a,h+.24,b+.32*s],[a,h+.24,b-.32*s]],white,1,tex(u+1,v+1,u+126,v+46))
}
// Group triangles once by distance along the street, then submit nearby sections only.
let bounds=[]
const staticCount=verts.length
function uploadScene(){
 verts.length=staticCount
 for(let {a,g,k} of gates){
  fence(k,g-1.82,g+1.82,true)
  for(let y of [.14,1.93])box(a,y,g,.14,.065,3.62,metal)
  box(a,0,g,.14,2.07,.065,metal);box(a-Math.sign(a)*.11,1,g+.16,.085,.07,.29,cement)
 }
 const buckets=new Map()
 for(let i=0;i<verts.length;i+=27){
  const k=verts[i+8]===5?999:Math.floor((verts[i+2]+verts[i+11]+verts[i+20])/96)
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push(i)
 }
 const packed=new Float32Array(verts.length)
 let ptr=0
 for(const [k,starts] of buckets){
  bounds.push([k,ptr/9,starts.length*3])
  for(const start of starts)for(let i=0;i<27;i++)packed[ptr++]=verts[start+i]
 }
 G.bindBuffer(G.ARRAY_BUFFER,buffer);G.bufferData(G.ARRAY_BUFFER,packed,G.STATIC_DRAW)
}
uploadScene()
verts.length=0
function streetFree(A,B){
 if(B< -325||B>326||A< ((B< -108.36&&B> -127.64)?-15.15:-10.13)||A>7.83||footprint(A,B))return false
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
 let t=document.createElement('canvas');t.width=3840;t.height=682;t.getContext('2d').drawImage(b,0,0,t.width,t.height)
 aerial3=texture(t,'rgb');dirty=true
}).catch(()=>fail('Ошибка загрузки текстур'))
function streetDraw(){
 if(!atlas)return
 pitch=clamp(pitch,-1.25,1.25)
 const ratio=canvas.width/canvas.height,sy=zoom*Math.max(1.48,ratio*.84)
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.clearColor(.71,.79,.85,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
 G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.useProgram(scene);G.bindVertexArray(vao)
 bind(0,atlas);bind(1,aerial3);bind(2,asphalt);bind(3,shadows)
 G.uniform1i(sceneLoc("asphalt"),2);G.uniform1i(sceneLoc("shadows"),3)
 G.uniform1i(sceneLoc('photos'),0);G.uniform1i(sceneLoc('sat'),1)
 G.uniform3f(sceneLoc('eye'),x,1.69,z)
 G.uniform4f(sceneLoc('rot'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
 G.uniform2f(sceneLoc('lens'),sy/ratio,sy)
 for(const [k,start,count] of bounds){
  if(k===999 || Math.abs(k*32+16-z)<245)G.drawArrays(G.TRIANGLES,start,count)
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
