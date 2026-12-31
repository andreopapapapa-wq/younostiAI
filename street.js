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
uniform float breeze;
uniform vec2 climate;
out vec3 p,c;
out vec2 st;
out float k,dist;
void main(){
 vec3 world=pos;
 if(kind==6.||kind==15.){
  float wind=sin(pos.z*.73+pos.x*.46+breeze*1.67)+.37*sin(pos.z*3.1+pos.y*3.8+breeze*2.7);
  world.xz+=vec2(.72,.42)*wind*(kind==6.?.047*uv.y:.028*uv.x);
 }
 if(kind==14.){
  float t=breeze*(.75+tint.y*.57);
  vec3 velocity=climate.x==2.?vec3(.39,-.92,.17):climate.x==1.?vec3(.31,-.68,.17):vec3(.16,-.11,.075);
  vec3 drift=velocity*t+vec3(.32*sin(t+tint.z*64.),.19*sin(t*.82+tint.y*46.),.41*cos(t*.81+tint.x*64.));
  world=eye+mod(pos+drift-eye+vec3(16.,6.,16.),vec3(32.,12.,32.))-vec3(16.,6.,16.);
  float r=(.007+tint.y*.014)*(climate.x==1.?1.74:1.);
  world+=vec3(-rot.y*uv.x,uv.y,rot.x*uv.x)*r;
 }
 vec3 d=world-eye;
 float f=dot(d.xz,rot.xy);
 float w=f*rot.z+d.y*rot.w;
 gl_Position=vec4(vec2(dot(d.xz,vec2(-rot.y,rot.x)),d.y*rot.z-f*rot.w)*lens,w*1.00010-.08,w);
 if(kind==5.)gl_Position.z=gl_Position.w*.999991;
 p=world;c=tint;st=uv;k=kind;dist=length(d);
}`,`
in vec3 p,c;
in vec2 st;
in float k,dist;
uniform sampler2D photos,sat,asphalt,shadows,reflection;
uniform float breeze;
uniform vec2 resolution;
uniform bool mirrored;
uniform vec3 eye;
out vec4 color;
uniform highp sampler2DShadow sun;
uniform float centerZ;
uniform vec2 climate;
vec2 sunSlope(){return climate.y==4.?vec2(2.46,1.52):climate.y==1.?vec2(.84,4.52):climate.y==3.?vec2(.74,-3.3):vec2(1.34,.88);}
float transmission(vec3 pos,vec3 normal){
 vec3 v=pos+normal*.037;
 vec2 uv=(v.xz+v.y*sunSlope()-vec2(0.,centerZ))/112.+.5;
 float d=1.-(v.y+.016)*.0625;
 vec2 r=vec2(.79/float(textureSize(sun,0).x),0.);
 float s=texture(sun,vec3(uv+r.xy,d))+texture(sun,vec3(uv+r.yx,d))+
         texture(sun,vec3(uv-r.xy,d))+texture(sun,vec3(uv-r.yx,d));
 float edge=smoothstep(.363,.489,max(abs(uv.x-.5),abs(uv.y-.5)));
 if(edge<1.){
  vec2 dr=vec2(r.x)*1.32;
  s+=texture(sun,vec3(uv+dr,d))+texture(sun,vec3(uv-dr,d));
  dr.y=-dr.y;
  s+=texture(sun,vec3(uv+dr,d))+texture(sun,vec3(uv-dr,d));
 }
 return mix(.125*s,1.,edge);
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
// Reflected repeat of small rectified material swatches in the local atlas.
// Derivatives are taken before reflection so mip level stays stable at seams.
vec3 swatch(vec2 uv,float column){
 vec2 a=abs(mod(uv,2.)-1.);
 vec2 span=vec2(244.,108.)/vec2(2048.,1024.);
 return textureGrad(photos,vec2(column*256.+6.,907.)/vec2(2048.,1024.)+span*a,dFdx(uv)*span,dFdy(uv)*span).rgb;
}
// Closest mounted lantern, shared by illumination, halos and specular highlights.
vec2 lamp(vec2 q){
 if(q.y>325.)return vec2(-99.+19.*clamp(round((q.x+99.)/19.),0.,10.),331.1);
 const float row[22]=float[22](-320.,-293.32,-261.31,-235.,-195.74,-170.27,-139.,-113.49,-77.,-58.92,-13.36,11.,43.,76.,108.,140.,173.46,201.,229.59,263.,296.,319.);
 int j=clamp(int(round((q.y+320.)/30.7)),1,20);
 float b=row[j];
 if(abs(q.y-row[j-1])<abs(q.y-b))b=row[j-1];
 if(abs(q.y-row[j+1])<abs(q.y-b))b=row[j+1];
 return vec2(4.37,b);
}
float cloudMass(vec2 q){
 mat2 R=mat2(1.59,1.21,-1.21,1.59);
 float f=.52*grain(q);
 q=R*q+43.1;f+=.254*grain(q);
 q=R*q+19.7;f+=.132*grain(q);
 q=R*q+95.4;f+=.065*grain(q);
 return f+.029*grain(R*q);
}
void main(){
 if(mirrored && (p.y<.068 || k<.5 || k>13.5))discard;
 vec3 rgb=c; float distanceEye=length(p-eye);
 vec3 ray=normalize(p-eye);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 vec3 light=normalize(vec3(-sunSlope().x,1.,-sunSlope().y));
 bool winter=climate.x==2.,fall=climate.x==1.,spring=climate.x==3.;
 bool late=climate.y==4.;
 bool night=climate.y==2.,evening=climate.y==1.,morning=climate.y==3.;
 vec3 ambient=night?vec3(.236,.326,.488):evening?vec3(.94,.817,.801):morning?vec3(.963,.878,.855):vec3(1.);
 if(late)ambient=vec3(1.,.945,.907);
 vec3 amber=vec3(1.,.452,.108);
 float glow=0.;
 if(night||evening){
  float t=(6.86-eye.y)/((abs(ray.y)<.001)?.001:ray.y);
  if(t>0.&&t<distanceEye+1.){
   vec3 at=eye+t*ray;
   vec2 loc=lamp(at.xz);
   vec3 bulbDir=vec3(loc.x,loc.y>325.?7.64:6.86,loc.y)-eye;
   float gap=length(cross(ray,bulbDir))*.19;
   glow=.69/(1.+gap*gap*156.)*(1.-smoothstep(.26,.7,gap));
  }
 }
 float sunDot=max(0.,dot(normal,light));
 vec3 haze=night?vec3(.092,.122,.201):evening?vec3(.985,.716,.509):morning?vec3(1.,.854,.735):vec3(.799,.857,.913);
 if(late)haze=vec3(.949,.804,.647);
 float alignment=max(0.,dot(ray,light));
 float warmth=pow(alignment,8.);
 if(evening||morning)haze=mix(vec3(.639,.647,.752),haze,.27+.73*warmth);
 if(k>13.5&&k<14.5){
  if(eye.y>6.||p.y<.075||distanceEye>14.7||distanceEye<.65||(!winter&&c.x>(fall?.089:.14)))discard;
  vec2 q=st;
  if(fall){
   float a=breeze*1.87+c.y*13.;
   q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;q.x*=1.83;
  }
  if(dot(q,q)>.87)discard;
  vec3 dust=fall?mix(vec3(.85,.345,.056),vec3(.987,.721,.193),c.z):vec3(.99,.961,.835);
  if(winter)dust=mix(vec3(.779,.854,.95),vec3(1.),c.z);
  rgb=dust*ambient;
  if(night||evening)rgb+=amber*(1.-smoothstep(0.,7.,length(lamp(p.xz)-p.xz)))*.56;
  color=vec4(mix(rgb,haze,smoothstep(7.,15.,distanceEye)),1);return;
 }
 if(k>14.5){
  if(winter)discard;
  float back=pow(max(0.,dot(light,ray)),4.);
  vec3 herb=fall?mix(c,vec3(.671,.398,.118),.64):c;
  rgb=herb*(.46+.65*st.x)*(.75+.48*transmission(p,vec3(0,1,0)))+vec3(.23,.18,.039)*back*st.x;
  color=vec4(mix(rgb*ambient,haze,smoothstep(25.,136.,distanceEye)),1);return;
 }
 if(k>12.5){
  color=vec4((night||evening)?(c.r>.95?vec3(1.,.849,.442):vec3(1.,.083,.022)):c*.86,1.);
  return;
 }
 if(k>5.5 && k<6.5){
  vec2 q=st*2.-1.;
  float t=grain(p.xz*4.+p.y)+.5*grain(p.xy*15.)+.4*grain(p.zy*42.);
  vec3 leaf=texture(photos,(vec2(c.r>1.5?262.:c.r>.5?131.:1.,322.)+vec2(st.x,1.-st.y)*vec2(123.,110.))/vec2(2048.,1024.)).rgb;
  float edge=.49+t*.42+.07*sin(atan(q.y,q.x)*9.);
  if(length(q)>edge || t<.492)discard;
  if(c.r<1.5 && (leaf.g<leaf.r*.96 || leaf.b>leaf.g*.96))discard;
  rgb=mix(leaf,vec3(.20,.324,.069),.41)*(.41+t*.45+st.y*.54)*c.g;
  if(c.r>1.5){if(leaf.b>leaf.g*.99||leaf.r>leaf.g*1.03)discard;rgb=mix(leaf,rgb,.26);}
  float flicker=grain(p.xz*11.+p.y*vec2(4.,13.));
  rgb*=.86+flicker*.32;
  float veins=grain(vec2(p.x+p.z,p.y)*36.);
  rgb*=.81+.23*st.y+.11*grain(p.xz*4.)+.18*(veins-.5);
  rgb=mix(rgb,vec3(.19,.198,.081),.105);
  rgb*=.73+.27*smoothstep(.02,1.41,p.y);
  if(late)rgb+=vec3(.101,.056,.016)*smoothstep(.58,.93,t)*st.y;
  float hue=grain(p.xz*.25+vec2(.4,p.y*.19));
  float back=pow(alignment,3.);
  vec3 canopy=normalize(vec3(q.x,.48+q.y,q.y*.66+.5));
  float scatter=clamp(.45+.46*dot(canopy,light),.05,1.);
  float sunlit=transmission(p+vec3(0,.27,0),light);
  rgb*=mix(vec3(.72,.956,.93),vec3(1.21,1.07,.75),hue);
  if(fall)rgb=mix(vec3(.65,.172,.037),vec3(1.32,.964,.15),smoothstep(.2,.82,hue))*(.32+rgb.g);
  rgb*=.47+.44*scatter+.52*sunlit;
  if(late)rgb*=mix(vec3(.86,.939,1.04),vec3(1.34,1.045,.72),sunlit);
  if(!winter)rgb+=vec3(.14,.11,.041)*back*sunlit*st.y;
  rgb+=vec3(.419,.286,.043)*back*(.17+.83*sunlit)*(.31+flicker);
  if(spring&&c.r>1.5)rgb=mix(rgb,vec3(.951,.854,.766),smoothstep(.55,.78,flicker));
  if(spring)rgb*=vec3(1.32,1.15,.85);
  if(winter){
   if(t<.93)discard;
   rgb=mix(vec3(.184,.164,.149),vec3(.802,.84,.888),smoothstep(.88,1.24,t));
  }
  color=vec4(mix(rgb*ambient,haze,smoothstep(30.,180.,distanceEye))+glow*amber,1);return;
 }
 if(k>4.5 && k<5.5){
  vec2 q=ray.xz/(max(.0,ray.y)+.122)+vec2(.0031,-.0017)*breeze;
  q*=vec2(1.31,.91);
  float clouds=cloudMass(q+vec2(7.138,2.44));
  float cover=smoothstep(.455,.622,clouds);
  float shine=alignment;
  float high=smoothstep(.0,.69,ray.y);
  vec3 zenith=evening?vec3(.206,.303,.527):morning?vec3(.309,.531,.755):vec3(.221,.489,.752);
  if(late)zenith=vec3(.279,.484,.694);
  vec3 base=mix(haze,zenith,pow(high,.48));
  vec3 silver=mix(vec3(.965,.978,1.),vec3(.526,.608,.708),smoothstep(.529,.79,clouds));
  if(evening||morning)silver=mix(vec3(.998,.664,.43),vec3(.384,.398,.58),smoothstep(.475,.72,clouds));
  if(late)silver=mix(vec3(1.,.886,.711),vec3(.491,.529,.621),smoothstep(.475,.72,clouds));
  float rim=clamp((clouds-cloudMass(q+vec2(7.138,2.44)+light.xz*.082))*5.,0.,1.);
  silver+=vec3(.46,.29,.097)*rim;
  rgb=mix(base,silver,cover*smoothstep(.017,.19,ray.y)*.88);
  vec3 beam=evening?vec3(1.,.51,.151):morning?vec3(1.,.724,.462):vec3(.941,.849,.655);
  if(late){
   beam=vec3(1.,.698,.354);
   rgb+=vec3(.23,.129,.061)*pow(alignment,14.)*(1.-cover*.77);
  }
  rgb+=beam*(.222*warmth+.428*pow(shine,85.)+.56*pow(shine,650.))*(1.-cover*.68);
  rgb+=vec3(1.,.99,.85)*smoothstep(.99984,.99992,shine);
  if(night){
   rgb=mix(haze,vec3(.018,.031,.087),smoothstep(.02,.6,ray.y))+.069*clouds;
   vec2 stars=ray.xz/max(.01,ray.y+.35)*360.;
   rgb+=smoothstep(.995,1.,noise(floor(stars)))*(1.-smoothstep(.04,.31,length(fract(stars)-.5)))*smoothstep(.06,.48,ray.y);
   float moon=max(0.,dot(ray,normalize(vec3(-.27,.45,1.))));
   rgb+=.129*pow(moon,190.)+.81*smoothstep(.99969,.99978,moon);
  }
  color=vec4(rgb+glow*amber,1);return;
 }
 if(k>10.5){
  float fine=grain(p.xz*89.);
  rgb*=.73+.24*fine+.21*grain(p.xz*4.2)+.11*grain(p.xz*16.);
  if(st.y>.5&&k<11.5){
   float side=abs(st.x), variation=grain(p.xz*6.)-.5;
   float rim=side+variation*.23+(fine-.5)*.15;
   if(rim>1.)discard;
   float track=abs(side*st.y-.79+variation*.07);
   float dust=grain(p.xz*vec2(.91,4.7));
   float worn=1.-smoothstep(.068,.27,track+.11*variation);
   rgb*=.96-.19*worn+.23*(dust-.39);
   rgb+=.15*smoothstep(.68,.85,grain(p.xz*31.));
   float grass=smoothstep(.65,1.,rim)+.63*(1.-smoothstep(.06,.52,side))*smoothstep(.24,.74,dust);
   rgb=mix(rgb,vec3(.301,.321,.151)*(.55+fine),clamp(grass+.14*variation,0.,1.));
  }
  if(k>11.5){
   vec2 tile=p.xz*vec2(4.,8.);
   tile.x+=mod(floor(tile.y),2.)*.5;
   vec2 gap=min(fract(tile),1.-fract(tile));
   rgb*=.88+.23*noise(floor(tile))-.28*(1.-smoothstep(.012,.065,min(gap.x,gap.y)));
  }
 }else if(k>6.5){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 q=vec2(abs(n.x)>.6?p.z:p.x,p.y);
  float weather=grain(q*1.9)*.1+grain(q*7.)*.044;
  // World-space grain and rain streaks stay fixed while walking.
  if(k<9.5){
   float grime=grain(q*vec2(4.37,.66))*.6+grain(q*vec2(22.,1.31))*.4;
   rgb*=1.-vec3(.29,.32,.36)*(1.-smoothstep(.21,.89,p.y+.5*(grime-.5)));
   rgb*=1.025-.139*smoothstep(.57,.94,grime);
  }
  rgb*=.935+grain(q*vec2(.83,.23))*.13;
  if(p.x< -15.25 && p.z< -105.8 && p.z> -129.6){
    rgb*=.86+grain(q*.8)*.16;
    rgb*=1.-.19*smoothstep(110.,117.,-p.z);
  }
  if(k>9.5){
   vec3 refl=reflect(ray,normal);
   float sky=smoothstep(-.03,.22,refl.y+.034*grain(q*3.));
   float fresnelGlass=pow(clamp(1.-abs(dot(normal,ray)),0.,1.),3.);
   rgb=mix(vec3(.115,.148,.154),vec3(.412,.486,.528),sky)*(.62+.37*grain(q*.62));
   float curtains=.5+.5*cos(q.x*27.+.84*sin(2.6*q.y+q.x*.64)+.18*grain(q*6.));
   vec3 lace=swatch(q*vec2(.81,.71),3.);
   rgb*=.74+.49*lace;
   float clouds=smoothstep(.33,.86,grain(refl.xz*4.2));
   rgb+=vec3(.043,.047,.05)*clouds;
   rgb=mix(rgb,vec3(.082,.117,.13),.18*(1.-sky));
   float hem=smoothstep(.35,.76,grain(q*vec2(.71,.094)));
   curtains=mix(.55,curtains,hem);
   rgb*=vec3(.86,.87,.91)+.15*grain(floor(q*vec2(.45,.32)));
   rgb+=vec3(.084,.097,.083)*smoothstep(.62,.85,grain(refl.xz*9.))*sky;
   // Angular reflection of the opposite tree line; pane imperfections are fixed in the wall.
   float az=dot(refl.xz,vec2(.73,.97))+.0015*(grain(q*5.)-.5);
   float canopy=.027+.099*grain(vec2(az*9.,1.))+.047*grain(vec2(az*48.,refl.y*21.));
   float land=1.-smoothstep(canopy-.014,canopy+.014,refl.y);
   rgb=mix(rgb,rgb*vec3(.54,.65,.49),land*smoothstep(-.046,.054,refl.y)*.86);
   rgb+=vec3(.053,.065,.076)*smoothstep(.12,.48,refl.y);
   float privacy=grain(floor(q*vec2(.21,.32))+floor(p.xz*.08));
   rgb*=.72+.28*curtains;
   if(privacy<.42)rgb*=vec3(.69,.694,.657);
   if(privacy>.632)rgb+=vec3(.103,.087,.07)*curtains;
   rgb+=.14*grain(refl.xz*15.)*sky+.07*step(.91,fract(q.x*8.))*(1.-smoothstep(.05,.4,fwidth(q.x)*8.));
   if((p.x< -6.6&&p.x> -17.25&&p.z>336.9&&p.z<339.)||
      (p.x< -11.&&p.x> -20.&&p.z>302.&&p.z<310.)){
    rgb=mix(vec3(.135,.132,.122),vec3(.445,.501,.522),.26+.54*sky);
    rgb+=.069*grain(refl.xz*4.)+.06*pow(1.-abs(dot(normal,ray)),4.);
   }
   rgb+=.064*pow(1.-abs(dot(normal,ray)),2.);
   if(!night){
    float facing=clamp(dot(refl,light),0.,1.);
    vec3 mirroredSky=mix(haze,vec3(.344,.521,.69),smoothstep(.08,.57,refl.y));
    rgb=mix(rgb,mirroredSky,sky*(.094+.52*fresnelGlass));
    rgb+=(late||evening?vec3(1.,.64,.261):vec3(.867,.918,.96))*(.21*pow(facing,42.)+.79*pow(facing,331.));
   }
  }else if(k>8.5){
   float j=q.x*6.;
   vec3 timber=swatch(q*vec2(.34,.43),2.);
   rgb*=.71+.57*timber;
   vec2 woodUV=vec2(q.x*6.,q.y*.77);
   vec2 cell=floor(woodUV);
   vec2 off=fract(woodUV)-vec2(.5,.5);
   float knot=length(off*vec2(1.,3.3));
   float hasKnot=step(.803,noise(cell));
   float rings=sin(62.*knot+2.*grain(q*33.));
   rgb*=1.-hasKnot*(1.-smoothstep(.046,.307,knot))*(.33+.21*rings)*(1.-smoothstep(8.,18.,distanceEye));
   rgb*=.948+.12*grain(vec2(q.x*62.,q.y*2.7));
   if(distanceEye<14.){
    float board=noise(vec2(floor(q.x*6.),floor(p.y*.28)));
    float bleach=grain(q*vec2(23.,.77));
    rgb=mix(rgb,vec3(.497,.438,.375),.29*smoothstep(.48,.92,bleach)*board);
    rgb*=1.-.14*smoothstep(.57,.84,grain(q*vec2(8.,1.4)));
   }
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
   if(p.x>8.3&&p.x<9.25&&p.z> -156.&&p.z< -140.)b=q*vec2(2.40,5.);
   rgb*=.9+.2*grain(q*vec2(53.,63.));
   b.x+=.5*mod(floor(b.y),2.);
   vec2 gap=min(fract(b),1.-fract(b));
   float aaBrick=1.-smoothstep(.29,.92,fwidth(b.y));
   float toe=grain(q*36.)*.029;
   float mortar=1.-smoothstep(.014,.081,min(gap.x*2.,gap.y)+toe);
   float rowFace=fract(b.y),brickFace=fract(b.x);
   float chamfer=smoothstep(.04,.081,rowFace)*(1.-smoothstep(.081,.16,rowFace));
   float shoulder=smoothstep(.84,.923,rowFace)*(1.-smoothstep(.923,.98,rowFace));
   rgb*=1.+aaBrick*(.18*shoulder-.19*chamfer+.078*(brickFace-.5));
   rgb*=1.-.134*smoothstep(.64,.89,grain(q*vec2(4.3,2.8))+.17*noise(floor(b)));
   rgb=mix(rgb*(.78+weather+.25*noise(floor(b))),vec3(.64,.56,.47),mortar*(1.-smoothstep(.35,1.15,fwidth(b.y))));
  }else{
   float course=p.x>10.&&p.x<26.&&p.z> -118.&&p.z< -102.4?6.28:p.x< -14.&&p.z>103.&&p.z<116.?6.48:4.61;
   float row=(q.y-.36)*course;
   vec3 clap=swatch(vec2(q.x*.345,row/10.),0.);
   rgb*=.646+.701*clap;
   float t=fract(row);
   float lip=(1.-smoothstep(.04,.24,t))*(1.-smoothstep(.21,.85,fwidth(row)));
   rgb*=1.-.145*lip+.072*smoothstep(.76,1.,t);
   rgb+=.016*(noise(vec2(floor(row),0.))-.5);
   rgb*=.878+weather+.062*fract(row)-.24*(1.-smoothstep(.0,.11,fract(row)))*(1.-smoothstep(.12,.95,fwidth(row)));
  }
  rgb*=.74+.26*smoothstep(.35,2.9,p.y);
  if(k<9.5){
   float weathering=grain(q*vec2(7.23,.57))*.57+grain(q*vec2(36.5,2.41))*.43;
   rgb*=1.-.15*smoothstep(.57,.91,weathering);
   rgb*=1.-.164*exp(-abs(p.y-.42)*6.);
  }
 }else if(k<.5){
  vec2 uv=vec2((p.x+10.67)*48./1024.,p.z*48./4096.);
  vec3 base=texture(asphalt,uv).rgb;
  float roadEdge=abs(p.x);
  float junction=min(min(abs(p.z+74.),(p.x<0.?500.:abs(p.z-46.))),min(abs(p.z+325.),abs(p.z-326.)));
  vec3 crossroad=texture(asphalt,vec2(.5+(junction-1.)*.064,p.x*.013)).rgb;
  float j=1.-smoothstep(2.6,3.55,junction);
  rgb=mix(base,crossroad,j*smoothstep(2.42,3.7,roadEdge));
  vec3 yard=texture(sat,vec2((p.z+360.)/720.,(64.-p.x)/128.)).rgb;
  // Preserve the yard palette without projecting roof images onto the ground.
  float grass=clamp(.24+(yard.g-yard.r)*3.+.54*grain(p.xz*.61),0.,1.);
  vec3 garden=mix(vec3(.44,.366,.269),vec3(.286,.394,.153),grass)*(.68+.46*grain(p.xz*4.8)+.22*grain(p.xz*31.));
  if(roadEdge>10.){
   float coarse=grain(p.xz*.19);
   float tips=grain(p.xz*vec2(29.,21.));
   garden*=.92+.19*coarse+.24*(tips-.5);
   if(p.x>8.1&&p.z> -118.55&&p.z< -98.98){
    float foundation=min(abs(p.x-25.56),abs(p.x-(p.z> -107.85?30.63:32.69)));
    garden*=1.-.33*(1.-smoothstep(.16,1.34,foundation));
   }
  }
  rgb=mix(rgb,garden,smoothstep(8.15,10.45,roadEdge));
  if(p.z>316.){
   float lane=abs(p.z-326.);
   vec3 path=texture(asphalt,vec2(.5+sin(p.z*.71)*.098,p.x*.012)).rgb;
   vec3 lawn=texture(asphalt,vec2(.835+.055*sin(p.z*.3),p.x*.009)).rgb;
   rgb=mix(path,lawn,smoothstep(7.23,7.88,lane));
   if(p.z<321.)rgb=mix(base,rgb,smoothstep(318.9,320.8,p.z));
   if(p.z>333.&&p.z<345.&&abs(p.x)<24.)rgb=path*1.14;
  }
  if(p.z< -318.||abs(p.x)>8.1&&min(abs(p.z+74.),(p.x<0.?500.:abs(p.z-46.)))<7.){
   float axis=p.z< -318.?abs(p.z+325.):min(abs(p.z+74.),(p.x<0.?500.:abs(p.z-46.)));
   float r=p.z< -318.?min(axis,abs(p.x)):axis;
   vec2 cut=vec2(.5+min(8.,r)*.048,(abs(p.x)>axis?p.x:p.z)*.0117);
   rgb=texture(asphalt,cut).rgb;
  }
  float forecourt=smoothstep(3.,7.,-p.x)*(1.-smoothstep(6.6,8.6,abs(p.z+108.5)));
  rgb=mix(rgb,texture(asphalt,vec2(.5+sin(p.z*.42)*.12,p.x*.017)).rgb*vec3(.88,.81,.76),forecourt);
  rgb*=1.-.33*(1.-smoothstep(1.,4.7,length(vec2(p.x+12.5,max(0.,abs(p.z+116.)-4.)))));
  if(p.x< -9.&&abs(p.z+116.)<14.)rgb*=.85;
  float strip=clamp((p.z+328.)/164.,0.,3.999);
  vec2 lightUV=vec2((floor(strip)+clamp((p.x+12.)/24.,.002,.998))*.25,fract(strip));
  vec2 plan=textureLod(shadows,lightUV,0.).rg;
  if(abs(p.z)<319.&&abs(p.x)<10.)rgb*=mix(1.,plan.r,.14)*clamp(1.+(plan.g-.502)*1.62,.49,1.35);
  if(roadEdge<3.1){
   float pit=smoothstep(.004,.054,-p.y+.008*(grain(p.xz*15.)-.5));
   rgb=mix(rgb,rgb*vec3(.46,.416,.355)+vec3(.079)*grain(p.xz*53.),pit);
  }
  float verge=smoothstep(2.84,3.38,roadEdge)*(1.-smoothstep(3.96,4.35,roadEdge));
  rgb*=mix(vec3(1.),vec3(.95,.86,.81),verge*(.7+.3*sin(p.z*.066)));
  if(distanceEye<17.)rgb*=.86+.18*grain(p.xz*87.)+.1*grain(p.xz*31.);
  if(abs(p.x)>6.1&&abs(p.x)<10.5){
   float edge=p.x>0.?8.12:10.4;
   float ao=1.-smoothstep(.0,.93,abs(abs(p.x)-edge));
   if(junction>3.7)rgb*=1.-.33*ao;
  }
  if(p.x>4.36&&p.x<5.96&&junction>3.7){
   float crack=abs(fract((p.z+.09*grain(p.xz*9.)+.2*p.x)/4.553)-.5)*4.553;
   float chip=grain(p.xz*14.)+.24*grain(p.xz*41.);
   rgb*=.84+.13*grain(p.xz*2.7)+.13*chip;
   rgb*=1.-.49*(1.-smoothstep(.004,.012+fwidth(p.z),crack))*(1.-smoothstep(.03,.13,fwidth(p.z)));
   rgb*=1.-.28*smoothstep(.72,.86,abs(p.x-5.16)+.15*chip);
  }
  rgb*=1.-.27*smoothstep(6.6,8.35,roadEdge)*(1.-smoothstep(8.35,10.,roadEdge));
  if(abs(p.z+109.42)<.65 && p.x>5.85 && p.x<8.1)rgb*=vec3(1.12,.87,.79);
 }else if(k<2.5){
  if(k<1.5)rgb=texture(photos,st/vec2(2048.,1024.)).rgb*c;
  else {
   float along=abs(normal.x)>.5?p.z:p.x;
   float phase=fract(along*6.9);
   float seam=fract(along*.918);
   float metalFade=1.-smoothstep(.025,.083,fwidth(along));
   float panel=noise(vec2(floor(along*.918),floor(abs(normal.x)>.5?p.x:p.z)));
   rgb*=.935+panel*.119;
   float wetMark=grain(vec2(along*43.,p.y*.81));
   rgb*=1.-.16*smoothstep(.59,.89,wetMark)*metalFade;
   rgb+=vec3(.051,.042,.034)*metalFade*smoothstep(.977,.999,seam);
   // Galvanised fasteners and small runoff marks on corrugated steel.
   vec2 bolt=vec2((fract(along*3.45+.40)-.5)/3.45,min(abs(p.y-.29),abs(p.y-1.29)));
   float edge=max(.0006,fwidth(p.y)*.65);
   float closeup=1.-smoothstep(3.,9.,distanceEye);
   float ring=1.-smoothstep(.012,.012+edge,length(bolt));
   rgb=mix(rgb,vec3(.18+.54*smoothstep(.011,.013,.018-length(bolt))),closeup*ring);
   rgb*=1.-.2*(1.-smoothstep(.04,.37,p.y+.13*grain(p.zy*8.)));
   float fluting=smoothstep(.0,.13,phase)-smoothstep(.19,.28,phase);
   float aa=1.-smoothstep(.09,.65,fwidth(along)*6.9);
   float rust=smoothstep(.57,.82,grain(p.zy*vec2(43.,2.8))+.19*grain(p.zy*8.));
   rgb=mix(rgb,vec3(.402,.232,.145),rust*.57*(1.-smoothstep(.02,.46,p.y)));
   rgb*=.86+(.22*fluting-.085*sin(phase*6.283))*aa+.14*grain(vec2(p.z*2.,p.y*.5));
   rgb+=.056*pow(1.-abs(ray.x),2.)+.04*grain(p.zy*24.);
  }
 }else if(k<3.5){
  vec3 N=normalize(cross(dFdx(p),dFdy(p)));
  float rib=abs(N.x)>abs(N.z)?p.z:p.x;
  float fade=1.-smoothstep(.024,.141,fwidth(rib));
  float wave=sin(rib*47.);
  vec3 patina=swatch(vec2(rib*.28,p.y*.46),1.);
  rgb*=.66+.675*patina;
  float ridge=fract(rib*7.48);
  float crease=(1.-smoothstep(.014,.075,min(ridge,1.-ridge)))*fade;
  float oxidation=grain(p.xz*vec2(1.8,1.42))*.62+grain(p.xz*vec2(9.,6.))*.38;
  rgb*=1.-.17*crease;
  rgb=mix(rgb,vec3(.44,.248,.154),smoothstep(.62,.86,oxidation)*(c.r>c.g*1.22?.54:.14));
  rgb*=.959+.089*grain(p.xz*43.);
  rgb*=.89+.10*abs(N.y)+.13*wave*fade+.07*grain(p.xz*4.);
  float sheet=fract(rib*1.032);
  float nail=fract(p.y*2.7+.047*grain(p.xz*4.));
  rgb*=1.-.175*(1.-smoothstep(.004,.027,sheet))*fade;
  rgb+=.084*smoothstep(.977,.999,sheet)*fade;
  rgb*=.96+.071*noise(vec2(floor(rib*1.032),floor(p.y*.135)));
  rgb*=1.-.16*(1.-smoothstep(.01,.064,length(vec2((sheet-.07)*2.,nail-.4))))*fade;
  float glint=pow(max(0.,dot(normal,normalize(light-ray))),14.);
  rgb+=glint*vec3(.149,.142,.133)*(.52+.48*wave*fade);
 }else{
  vec2 panelUV=vec2(p.x+p.z,p.y);
  rgb*=.93+.12*grain(panelUV*5.);
  if(abs(normal.y)<.22&&distanceEye<22.&&p.y<3.25){
   float streaks=grain(panelUV*vec2(29.,2.7));
   float patinaMask=grain(panelUV*vec2(5.2,1.2));
   float flake=grain(panelUV*97.);
   float rust=smoothstep(.71,.95,.43*patinaMask+.39*streaks+.18*flake+.19*(1.-smoothstep(.0,.37,p.y)));
   float shadow=1.-smoothstep(.03,.41,p.y+.13*(patinaMask-.5));
   rgb*=.91+.119*streaks+.087*patinaMask-.29*shadow;
   rgb=mix(rgb,vec3(.368,.218,.148),.53*rust);
   rgb+=.041*(flake-.5)*(1.-smoothstep(.003,.028,fwidth(panelUV.x)));
  }
 }
 float lit=transmission(p,normal);
 vec3 indirect=mix(vec3(.56,.632,.728),vec3(.72,.802,.919),max(normal.y,0.));
 vec3 direct=(evening?vec3(1.32,.778,.361):vec3(.818,.728,.549))*lit*sunDot;
 // Broad shifts in cloud cover are fixed to the street, including the shadow pass.
 float overcast=cloudMass(p.xz*.014+vec2(2.61,8.92));
 float beamFactor=1.-.26*smoothstep(.42,.71,overcast);
 if(late){
  indirect=mix(vec3(.465,.527,.631),vec3(.68,.738,.822),max(normal.y,0.));
  direct=vec3(1.044,.737,.399)*lit*sunDot;
  indirect+=vec3(.081,.051,.022)*(1.-max(normal.y,0.))*smoothstep(.04,1.9,p.y);
 }
 direct*=beamFactor;
 if(night){direct*=.14;indirect+=.12;}
 if(evening||morning)indirect+=vec3(.024,.043,.073);
 if(winter&&k>3.5&&k<4.5&&p.y<.36&&c.g>c.r*1.12)rgb=mix(rgb,vec3(.69,.71,.74),.88);
 if(fall&&k<.5&&abs(p.x)>3.15){
  vec2 seed=p.xz*vec2(8.,11.);
  float leaf=noise(floor(seed));
  if(leaf>.924&&length((fract(seed)-.5)*vec2(2.,1.))<.39)rgb=mix(rgb,vec3(.785,.446,.09),.77);
 }
 if(winter&&normal.y>.45&&(p.y<.28||k>2.5&&k<4.5)){
  float tire=abs(abs(p.x)-1.51+.07*sin(p.z*.49));
  float snow=clamp(.65+.34*grain(p.xz*1.41)+.11*grain(p.xz*34.),0.,1.);
  if(p.y<.28&&abs(p.x)<3.15)snow*=.23+.62*smoothstep(.21,.57,tire);
  if(p.y<.28&&abs(p.x-5.15)<.67)snow*=.63;
  rgb=mix(rgb,vec3(.778,.834,.904),snow);
 }
 if(k<.5)indirect-=.103;
 if(k>6.5&&k<9.5)indirect-=.041;
 if(k<.5&&abs(p.x)>6.12&&abs(p.x)<10.3&&p.z<317.){
  float moss=grain(p.xz*vec2(.88,1.73));
  rgb=mix(rgb,rgb*vec3(.696,.814,.496),smoothstep(.31,.77,moss));
 }
 if(k<9.5||k>10.5)rgb*=indirect+direct;
 else rgb*=.78+.22*lit;
 rgb*=.64+.36*smoothstep(-.1,.54,p.y+float(k<.5));
 rgb=mix(vec3(dot(rgb,vec3(.299,.587,.114))),rgb,1.041);
 rgb*=ambient;
 if(late){
  float backscatter=pow(alignment,5.);
  rgb+=vec3(.172,.092,.032)*backscatter*smoothstep(2.,33.,distanceEye);
  rgb=rgb/(vec3(.981)+max(rgb-.73,vec3(0.))*.54);
 }
 if(evening){
  float backlight=pow(max(0.,dot(ray,light)),7.);
  rgb+=vec3(.166,.094,.038)*backlight*smoothstep(1.,35.,distanceEye);
  rgb=mix(rgb,vec3(.145,.119,.149),.16*(1.-smoothstep(.03,.44,max(rgb.r,rgb.g))));
 }
 if(evening||night){
  if(k>.5&&k<1.5&&st.x>1030.&&st.y<323.)rgb+=.44*c*texture(photos,st/vec2(2048.,1024.)).rgb;
  if(p.z>310.){
   vec3 stopLamp=p.x>22.?vec3(34.85,2.4,316.64):vec3(7.21,2.4,337.16);
   vec3 delta=stopLamp-p;
   rgb+=vec3(.923,.864,.725)*(.17+rgb)*(.15+max(0.,dot(normal,normalize(delta))))*exp(-.235*dot(delta,delta));
  }
  vec3 entrance=p.z<0.?vec3(-15.13,2.95,-127.34):p.z<323.?vec3(-12.15,2.81,308.92):vec3(-10.47,2.65,337.36);
  vec3 toward=entrance-p;
  rgb+=vec3(1.,.693,.396)*(.075+rgb)*max(0.,dot(normal,normalize(toward)))*exp(-.173*dot(toward,toward));
  vec3 bulb=vec3(4.37,6.86,0.);
  bulb.xz=lamp(p.xz);
  if(p.z>325.)bulb.y=7.64;
  vec3 l=bulb-p;
  float pool=1.-smoothstep(1.,13.4,length(l.xz));
  rgb+=amber*(rgb+.116)*pool*max(0.,dot(normal,normalize(l)))*(night?1.82:.84);
  if(k>9.5&&k<10.5){
   float room=noise(floor(vec2(p.z*.23+p.x*.15,p.y*.31)));
   vec2 source=lamp(p.xz);
   vec3 toLamp=normalize(vec3(source.x,6.86,source.y)-p);
   rgb+=amber*.87*pow(max(0.,dot(reflect(ray,normal),toLamp)),154.);
   if(room>.46)rgb+=vec3(1.,.636,.27)*(.26+.52*room)*(.82+.18*cos((p.x+p.z)*23.));
  }
  if(k>6.5&&k<9.5){
   float roomFalloff=exp(-abs(p.y-1.42)*1.71);
   rgb+=vec3(.043,.023,.009)*roomFalloff*max(0.,dot(normal,normalize(l)))*pool;
  }
  if(p.y<.27&&normal.y>.77){
   float wet=.21+.71*smoothstep(.33,.72,grain(p.xz*.94)+.11*grain(p.xz*24.));
   vec3 r=reflect(ray,vec3(0.,1.,0.));
   vec3 target=p+r*(bulb.y-p.y)/max(.04,r.y);
   vec2 src=lamp(target.xz);
   vec2 d=src-p.xz;
   vec2 f=normalize(r.xz+vec2(.0001));
   float lateral=dot(d,vec2(f.y,-f.x));
   float streak=exp(-lateral*lateral*2.35-abs(dot(d,f)-length(target.xz-p.xz))*.12);
   rgb+=amber*streak*wet*(.21+.75*grain(p.xz*vec2(31.,124.)));
   rgb+=haze*.18*wet*pow(1.-abs(ray.y),4.);
  }
 }
 if(spring&&!mirrored&&k<.5&&eye.y<5.&&abs(p.x)<4.03&&p.y<.056){
  float water=grain(p.xz*vec2(1.07,.66))*.37+grain(p.xz*3.18)*.126-p.y*4.6;
  float wet=smoothstep(.32,.425,water);
  vec2 uv=gl_FragCoord.xy/resolution;
  uv.y=1.-uv.y+.012*(grain(p.xz*11.)-.5)+.004*sin(39.*p.z+breeze*3.);
  vec3 image=textureLod(reflection,uv,.74+1.6*grain(p.xz*5.)).rgb;
  float fresnel=.28+.64*pow(1.-abs(ray.y),3.);
  rgb=mix(rgb*.84,mix(rgb*.47,image,fresnel),wet);
 }
 float fog=p.z>335.?smoothstep(38.,610.,distanceEye)*.91:smoothstep(19.,242.,distanceEye);
 if(evening||morning){
  float sunSheen=pow(max(0.,dot(reflect(ray,vec3(0.,1.,0.)),light)),76.);
  if(k<.5)rgb+=vec3(.252,.137,.061)*sunSheen*(.18+grain(p.xz*32.));
  rgb=rgb/(vec3(.93)+max(rgb-.69,vec3(0.))*.44);
 }
 float mist=(late?.0046:morning?.006:evening?.0049:night?.0023:.0035)*(winter?1.46:1.);
 fog=max(fog,1.-exp(-distanceEye*mist));
 if(!night){
  float scatter=0.;
  if(warmth>.055){
   float span=min(32.,distanceEye);
   for(int i=0;i<7;i++){
    vec3 loc=eye+ray*span*(float(i)+.51)/7.;
    scatter+=transmission(loc,light);
   }
   scatter*=span/224.;
  }
  rgb+=vec3(1.,.677,.347)*warmth*(.038+.139*scatter);
 }
 color=vec4(mix(rgb,haze,fog)+glow*amber*1.24,1.);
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
 triangle[used++]=g;triangle[used++]=b;triangle[used++]=m>=20?m-20:m
 if(used<27)return
 const k=m===5||m===14?999:m>=20?998:Math.floor((triangle[2]+triangle[11]+triangle[20])/96)
 let parts=chunks.get(k)
 if(!parts)chunks.set(k,parts=[])
 let part=parts[parts.length-1]
 if(!part||part.n===part.arr.length)parts.push(part={arr:new Float32Array(27*2048),n:0})
 part.arr.set(triangle,part.n);part.n+=27;total+=27;used=0
}}
const barriers=[],gates=[],posts=[],metal=[.22,.21,.19],cement=[.59,.55,.49]
const shoulder=(a,b)=>smooth((a-4.18)/.21)*smooth((6.13-a)/.21)*smooth((Math.min(Math.abs(b+74),Math.abs(b-46),322-Math.abs(b))-3.6)/1.4)
// Wheel tracks and local depressions estimated from the panorama road strips.
const scars=[[-1.42,-259,.39,.69,.038],[1.44,-188,.48,.96,.057],[-.17,-137,.74,.85,.042],[1.36,-108,.46,.81,.049],[-1.59,-77,.48,.7,.045],[1.47,44,.55,.72,.041],[1.47,95,.47,1.03,.047],[-1.39,226,.54,.8,.046],[.8,295,.76,.88,.042],[-.8,-307,.61,1.3,.048],[.25,-282,.91,.72,.041],[1.2,-205,.49,1.06,.039],[-.65,-120,.56,.82,.038],[.6,-54,.8,1.52,.047],[-.68,-8,.81,.94,.062],[-.96,.1,.76,1.24,.058],[.77,51,.93,1.37,.054],[.11,53.35,.8,1.61,.062],[-.27,60.9,1.07,1.83,.069],[-.88,121,.68,1.1,.05],[-.64,124.4,1.01,1.26,.049],[.53,154.6,.59,1.08,.044],[.21,187,.79,1.37,.052],[-.49,281,.63,.94,.043]]
function rut(a,b){
 if(Math.abs(a)>3.15)return 0
 let y=-.021*Math.exp(-(((Math.abs(a)-1.54)/.45)**2))*(1+.43*Math.cos(b*.34))
 for(const [x,z,w,d,h] of scars){
  if(Math.abs(z-b)>d)continue
  let q=((x-a)/w)**2+((z-b)/d)**2+.049*Math.sin(a*19+b*7)
  if(q<1)y-=h*(1-smooth((q-.14)/.86))
 }
 return y
}
const swell=b=>Math.abs(b+109.5)<2.1?-.012:.019*Math.sin(.82*b)+.012*Math.sin(2.35*b)+.013*Math.tanh(3*Math.sin(b*.69))-.017*Math.cos(.18*b)
const level=(a,b)=>rut(a,b)+(.058+swell(b)+.014*(a-5.2)*Math.cos(b))*shoulder(a,b)+.022*Math.exp(-a*a*.2)+.008*Math.cos(b*.57+a*.45)+.012*Math.sin(1.2*b+a)*smooth((Math.abs(a)-3)/2)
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
const rows=[-155,-60,-14,-9,-7,-5,-3.18,-2.14,-1.53,-.94,0,.94,1.53,2.14,3.18,4.18,4.39,5.12,5.91,6.13,7,9,14,60,155]
for(let j=-408;j<414;){
 const fine=scars.some(([x,z,w,d])=>Math.abs(j-z)<d+.77),next=j+(fine?.176:.65)
 const row=fine?[...rows.slice(0,7),...Array.from({length:31},(_,i)=>(i-15)*.2),...rows.slice(14)]:rows
 const pt=(u,v)=>[u,level(u,v),v]
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i]
  face([pt(a,j),pt(b,j),pt(b,next),pt(a,next)],white,0)
 }
 j=next
}
// Blender triangles are packed as centimetres and linear material identifiers.
function loadBuildings(encoded){
 const raw=atob(encoded),i16=i=>((raw.charCodeAt(i)|(raw.charCodeAt(i+1)<<8))<<16)>>16
 for(let i=0;i<raw.length;i+=10)verts.push(i16(i)/100,i16(i+2)/100,i16(i+4)/100+(raw.charCodeAt(i+9)>=20?368:0),0,0,raw.charCodeAt(i+6)/255,raw.charCodeAt(i+7)/255,raw.charCodeAt(i+8)/255,raw.charCodeAt(i+9))
}
loadBuildings('/*BUILDINGS*/')
// Build after gates and garage cutouts have been registered.
function pathEdges(){
 const cuts=[...gates.filter(o=>!o.k).map(o=>[o.g,o.w]),...garageList.filter(o=>!o[0]).map(o=>[o[1],o[2]]),[-143.46,3.53]]
 for(let side of [-1,1]){
  const edge=(z,t)=>{
   const narrow=(z> -119&&z< -99)||(z>52&&z<106)
   const buried=z> -99&&z< -79||z>98&&z<141||z> -178&&z< -162
   const w=narrow?.048:buried?.066:.091
   const a=5.15+side*.798+.014*Math.sin(z*.85)+.009*Math.sin(z*1.82)
   const h=level(5.15+side*.745,z)
   const y=h+(narrow?.004:buried?-.012:.014)+.005*Math.sin(z*4.74)
   return [a+w*t*.5,y-.009*(t*side>0?1:0),z]
  }
  for(let z=-317;z<315;){
   const d=.91+.36*Math.sin(z*1.71)**2
   const b=z+d*.5
   if(Math.min(Math.abs(b+74),Math.abs(b-46))>4.5&&!cuts.some(([q,w])=>Math.abs(b-q)<w*.5+.33)){
    const c=cement.map(t=>t*(.87+.1*Math.cos(z*1.18)))
    const top=[edge(z,-1),edge(z,1),edge(z+d-.012,1),edge(z+d-.012,-1)]
    face(top,c,11)
    for(let i=0;i<4;i++){
     const a=top[i],u=top[(i+1)%4]
     face([a,u,[u[0],-.08,u[2]],[a[0],-.08,a[2]]],c.map(v=>v*.76))
    }
   }
   z+=d
  }
 }
}
// At no. 18 the concrete insert crosses the path at a slight angle.
const corners18=[[5.91,.083,-111.12],[5.91,.083,-107.91],[4.4,.077,-107.98],[4.4,.077,-111.08]]
face(corners18,[1.47,1.49,1.52],1,[[412,327],[1011,327],[1011,504],[412,504]])
for(let i=0;i<4;i++){
 const a=corners18[i],b=corners18[(i+1)%4]
 face([a,b,[b[0],.014,b[2]],[a[0],.014,a[2]]],[.37,.336,.28])
}
for(const z of [-173.8,-171.3,-168.8,-198.3,-296.6,-294.1]){
 box(5.15,.016,z,1.496,.061,2.469,[.64,.581,.49])
}
const garageList=/*GARAGES*/
// Fronts run from Michurina to Yangelya. Each surveyed length has its own infill,
// height, colour, driveway position and leaf design. Occluded stretches are estimated.
const survey=[
[
 [-320,-315,'sheet','442926',1.77],[-315,-303,'sheet','43231f',1.83,-311,'split'],
 [-303,-294.03,'sheet','482422',1.87],[-294.03,-281,'point','95603a',1.45,-291,'picket'],
 [-281,-257,'sheet','441e21',2.05,-264,'split'],
 [-257,-237.6,'wine','7a3a31',1.76,-247,'arch'],
 [-237.6,-231,'sheet','7c382d',1.85],[-231,-226.8,'sheet','8e8782',1.93],[-226.8,-215.2,'sheet','1d5132',1.85,-222.7,'curve'],
 [-215.2,-183.5,'brick','ac5137',1.43,-200,'ribs'],
 [-183.5,-178,'aged','705947',1.61],[-178,-170,'low','716554',.82],[-170,-161,'aged','807061',1.43,-166,'split'],
 [-161,-155.23,'block','928c7b',1.71],[-140.89,-138,'aged','594634',1.47],
 [-138,-119.55,'aged','45312a',1.32],
 [-119.55,-116.6,'sheet','453129',1.84,-117.37,'oxide'],
 [-103.18,-99,'sheet','4b2b21',1.54,-101.86,'oxide'],[-99,-91.13,'aged','4f342b',1.58,-97.23,'timber'],[-91.13,-78.3,'aged','594533',1.46],
 [-69.3,-64.53,'log','4c3627',2.24],[-59.75,-44.12,'sheet','205346',1.58,-49,'steel'],[-44.12,-39,'wire','554634',1.32],
 [-39,-20,'point','663c2d',1.45,-33,'split'],
 [-20,-2,'rail','452924',1.22,-7,'iron'],
 [-2,11,'sheet','382c2a',1.94,5,'ribs'],[11,19,'edged','552634',1.82,15,'split'],
 [19,35.8,'edged','48222c',1.82,31,'split'],[35.8,39.82,'edged','472831',1.79],
 [50.3,76.4,'blue','395890',1.87,72,'steel'],[76.4,82,'low','9eaba2',.64],
 [82,95.3,'low','537c89',.84,91,'picket'],[95.3,103,'low','79a1ac',.91],
 [103,127.6,'sheet','7d848a',1.98,118,'slide'],[127.6,138,'aged','54392c',1.52],
 [138,161,'point','512c21',1.62,156,'picket'],
 [161,179,'slim','4e3932',1.12,164,'iron'],
 [179,202,'brick','934431',1.57,193.5,'wicket'],
 [202,222,'sheet','742d34',1.53,215,'wicket'],
 [222,242,'sheet','154936',1.91,232,'steel'],
 [242,261,'aged','542a27',1.86,251,'wicket'],
 [261,287,'white','732d38',1.82,277,'slide'],
 [287,314.47,'sheet','898988',2.12,306,'steel']
],[
 [-319,-290,'block','8d735a',1.98,-294.03,'steel'],
 [-290,-272,'log','694532',1.86,-275,'ribs'],[-272,-264,'sheet','665245',1.87],
 [-264,-254,'log','554334',1.58,-259,'split'],[-254,-231,'site','8b8178',1.85],
 [-231,-208,'site','8c9295',1.55,-222,'steel'],
 [-208,-206,'sheet','858589',1.95],[-172.8,-172,'site','817874',1.15],
 [-172,-134,'sheet','502521',1.89,-145,'wicket'],
 [-134,-130.21,'aged','725a49',1.62],
 [-103,-91.32,'sheet','6c2529',1.74,-95,'steel'],[-91.32,-78.4,'sheet','632028',1.58],
 [-69.4,-53,'point','733927',1.61,-60,'slats'],[-53,-44,'aged','5b4638',1.37],
 [-44,-24,'aged','706761',1.59,-32,'wicket'],
 [-24,-21.06,'aged','685241',1.43],[-10.07,-2,'tube','c3c4b8',1.12,-8,'iron'],
 [-2,12,'aged','716452',1.74,7,'split'],[12,20,'sheet','1f4239',2.14,16,'wicket'],
 [20,41.7,'sheet','235449',1.52,22.4,'wicket'],
 [41.7,46.6,'sheet','286053',1.97],[46.6,50,'point','63523a',1.49],
 [50,61,'aged','605348',1.66],[61,79,'spaced','796c5b',1.52,65,'weathered'],
 [79,102,'sheet','8c8981',1.79,86,'split'],
 [102,125,'sheet','472524',1.64,119.72,'slide'],
 [125,145,'sheet','26458c',1.34,137,'split'],
 [145,153.6,'aged','837969',1.56],[153.6,163,'aged','746c61',1.58,159,'steel'],
 [163,171.56,'sheet','264136',1.73],[171.56,176.1,'sheet','264136',1.73,174,'split'],[176.1,181,'low','d2cbb7',.61],
 [181,208,'point','482822',1.67,198,'wicket'],
 [208,214.12,'sheet','246c77',1.64,212,'slide'],[214.12,221,'sheet','468285',1.53],
 [221,229,'sheet','33838c',1.84],[229,242,'aged','5d5041',1.79,231,'wicket'],
 [242,258,'point','5b402c',1.5,253,'split'],
 [258,268.65,'aged','655443',1.76,263,'picket'],[268.65,275,'sheet','462524',1.94],
 [275,289,'block','898074',1.74,283,'split'],
 [289,298,'sheet','548f9d',1.52,294,'wicket'],[298,301.55,'sheet','528b9d',1.46]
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
 const count=Math.ceil((r-l)/(mode==='aged'?(a<0&&l>50&&r<80?.117:.158):mode==='low'?.162:.128))
 for(let i=0;i<count;i++){
  const q=l+(r-l)*(i+.5)/count,b=.415*(r-l)/count
  const variation=Math.sin(q*45.4),H=h+(mode==='aged'?.081*variation+.075*Math.sin(q*1.46):0)
  const tint=c.map(v=>v*(1+.147*variation+.074*Math.sin(4.09*q)))
  const drift=mode==='aged'?.055*Math.sin(q*.83)+.021*variation:mode==='low'?.016*Math.cos(q*2.35):0
  face([[a,.03,q-b],[a,.03,q+b],[a,H,q+b+drift],[a,H,q-b+drift]],tint,9)
  if(mode==='point')face([[a,H,q-b],[a,H+.089,q],[a,H,q+b]],tint)
  const back=a+.038*Math.sign(a)
  for(const t of [q-b,q+b])face([[a,.03,t],[back,.03,t],[back,H,t+drift],[a,H,t+drift]],tint.map(v=>v*.68))
  if(mode==='aged'&&i%3===0)for(let y of [h*.22,h*.78])bolt(a,y,q+drift*y/H,Math.sign(a),[.22,.19,.16],.012)
  if(mode==='aged'&&i%7===1){
   const z=q+drift
   face([[a-.002*Math.sign(a),H,z-.014],[a-.002*Math.sign(a),H,z+.002],[a-.002*Math.sign(a),H-.16-.08*variation,z+.011]],tint.map(t=>t*.34))
  }
  face([[a,H,q-b+drift],[a,H,q+b+drift],[back,H,q+b+drift],[back,H,q-b+drift]],tint)
 }
 for(let y of [h*.22,h*.78])box(a+Math.sign(a)*.058,y,(l+r)*.5,.094,.084,r-l,metal)
}
// Recessed sections with returns, independent of the closed gate jambs.
function panelRun(a,l,r,h,c,mode){
 if(r-l<.035)return
 const side=Math.sign(a),m=(l+r)/2
 const recess=mode==='aged'?(.24+.32*(.5+.5*Math.sin(m*1.41))):mode==='rail'?.27:mode==='point'?.144:mode==='sheet'&&r-l>5?.12:0
 const bays=Math.ceil((r-l)/4.3)
 if(!recess||r-l<1.46)return flatPanel(a,l,r,h,c,mode)
 let prev=a
 for(let i=0;i<bays;i++){
  const u=l+i*(r-l)/bays,v=l+(i+1)*(r-l)/bays
  const x=a+side*recess*(.86+.25*Math.sin(u))
  const H=h+(mode==='aged'?.119:.044)*Math.cos(.76*u)
  wall(prev,u,x,u,H,c,false)
  flatPanel(x,u,v,H,c,mode)
  prev=x
 }
 wall(prev,r,a,r,h,c,false)
}
function flatPanel(a,l,r,h,c,mode){
 if(r-l<.035)return
 const s=Math.sign(a),m=(l+r)/2,brick=rgbHex('a44c34')
 if(['wire','tube','spaced','slim'].includes(mode)){
  const N=Math.ceil((r-l)/2.37)
  for(let i=0;i<=N;i++)box(a,.02,l+i*(r-l)/N,.069,h+.056,.069,c)
  if(mode==='wire'){
   for(let q=l;q<r;q+=.127)box(a,.06,q,.008,h-.07,.008,c)
   for(let y=.085;y<h;y+=.139)box(a,y,m,.009,.009,r-l,c)
  }else if(mode==='tube'){
   for(const y of [.15,.63,h])box(a,y,m,.048,.045,r-l,c)
  }else{
   const wood=mode==='spaced'
   for(let q=l+.06;q<r;q+=wood?.119:.136){
    const H=h+.046*Math.cos(q*47)+.035*Math.sin(q*2.15),w=wood?.081:.022
    const d=wood?.047*Math.cos(q*6):0
    face([[a,.02,q-w/2],[a,.02,q+w/2],[a,H,q+w/2+d],[a,H,q-w/2+d]],c.map(t=>t*(.86+.16*Math.cos(q*7))),wood?9:4)
    if(!wood)box(a,0,q,.023,H,.019,c)
   }
   for(let y of [.218,h-.179])box(a+s*.031,y,m,.046,.048,r-l,c)
  }
  return
 }
 if(mode==='site'&&a<0){
  for(let i=0;i<Math.ceil((r-l)/3.2);i++){
   const lo=l+i*3.2,hi=Math.min(r,lo+3.2),H=h+.077*Math.cos(lo)
   for(let j=0;j<19;j++){
    const y=H*j/19,u=a+.045*Math.cos(j*PI)
    face([[u,y,lo],[u,y,hi],[2*a-u,y+H/19,hi],[2*a-u,y+H/19,lo]],c.map(t=>t*(.71+.108*Math.cos(j*PI))))
   }
   box(a,0,lo,.113,H+.061,.091,rgbHex('684832'))
  }
  return
 }
 if(mode==='block'){
  const N=Math.ceil((r-l)/2.76),d=(r-l)/N
  for(let i=0;i<N;i++){
   const z=l+(i+.5)*d
   box(a,-.08,z,.142,h+.08,d-.014,c)
   for(let j=0;j<3;j++){
    const y=h*j/3
    box(a-s*.092,y,z,.052,.04,d-.03,c.map(v=>v*.7))
    blade(a-s*.078,z-d*.46,z+d*.46,y+.061,y+h/3-.055,c.map(v=>v*.9),8)
   }
   box(a,0,z-d*.5,.221,h+.09,.167,c.map(v=>v*.85))
  }
  box(a,h,m,.229,.072,r-l,c);return
 }else if(mode==='edged'){
  blade(a,l,r,.01,h,c,2)
  let N=Math.ceil((r-l)/3.35)
  for(let i=0;i<=N;i++)box(a,.02,l+i*(r-l)/N,.13,h,.086,cement)
  box(a,h,m,.151,.049,r-l,cement);return
 }else if(['point','low','aged'].includes(mode))planks(a,l,r,h,c,mode)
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
  if(mode==='blue'&&r>54){
   // White garden fence is a separate, much lower run outside the blue sheet.
   const lo=Math.max(l,54.1)+.26
   if(r>lo+.26){
    planks(a-s*.69,lo,r-.26,.619,[.84,.85,.793],'point')
    barriers.push([a-s*.69,lo,a-s*.69,r-.26])
   }
  }
  if(mode!=='brick'){
   for(let y of [.29,h-.25])box(a+s*.039,y,m,.063,.074,r-l,c.map(t=>t*.53))
   for(let z=l+.12;z<r-.09;z+=1.098){
    const base=.042+.032*Math.sin(1.33*z)
    const cover=a-s*.029
    face([[a,base,z-.03],[cover,base,z-.012],[cover,h-.02,z-.012],[a,h-.02,z-.03]],c.map(v=>v*.67))
    blade(cover,z-.012,z+.012,base,h-.02,c.map(v=>v*.95))
    face([[cover,base,z+.012],[a,base,z+.03],[a,h-.02,z+.03],[cover,h-.02,z+.012]],c.map(v=>v*1.1))
    for(let y of [.29,1.29])if(y<h-.07)bolt(cover,y,z,s,zinc,.012)
   }
  }
  box(a,h,m,mode==='brick'?.25:.072,.048,r-l,c.map(v=>v*.72))
 }
 let count=Math.ceil((r-l)/(mode==='brick'?4.1:3.24))
 for(let i=0;i<=count;i++){
  const q=l+(r-l)*i/count
  if(mode==='brick')pillar(a,q,h+.21,c,.386)
  else if((s<0&&q>=-69.4&&q<=-53)||['white','wine'].includes(mode)||(s<0&&q>=181&&q<=208))pillar(a,q,h+.21,mode==='white'?[.86,.83,.76]:brick)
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
// Street openings are independent of parcel boundaries. Pedestrian doors
// have their own clear opening rather than a handle on the driveway leaf.
const portals=[
 // side, centre, span, top, finish, infill, head
 [0,-298.89,1.07,1.87,'452c26','plank','rail'],
 [0,-288.92,.93,1.59,'9b6437','pale','plain'],
 [0,-267.26,1.06,2.01,'431f19','sheet','plain'],
 [0,-244.11,1.06,1.79,'807a70','arch','bow'],
 [0,-217.06,1.08,1.91,'1e5534','sheet','rail'],
 [0,-197.01,1.03,1.77,'303643','slat','plain'],
 [0,-168.87,.94,1.64,'736552','plank','plain'],
 [0,-157.09,1.1,1.87,'694c3b','sheet','hood'],
 [0,-119.03,.96,1.55,'53362f','solid','plain'],
 [0,-88.73,.92,1.59,'62442f','pale','rail'],
 [0,-51.87,.94,1.91,'184441','sheet','plain'],
 [0,-29.65,.96,1.75,'603d29','plank','hood'],
 [0,2.35,.96,1.8,'3a2a27','solid','rail'],
 [0,68.71,1.02,1.89,'2f548a','sheet','plain'],
 [0,87.36,.95,1.18,'4f8380','pale','plain'],
 [0,122.11,.98,1.85,'8b8b85','sheet','plain'],
 [0,152.26,1.13,1.61,'492e23','pale','plain'],
 [0,166.92,1.01,1.84,'292724','bar','bow'],
 [0,187.43,1.07,1.86,'242322','solid','bow'],
 [0,208.98,1.02,1.74,'221f20','solid','plain'],
 [0,228.18,1.05,1.91,'173e32','sheet','hood'],
 [0,255.06,.95,1.72,'502e27','plank','rail'],
 [0,272.31,1.19,1.79,'643334','slat','hood'],
 [1,-307.38,1.08,1.85,'483934','plank','plain'],
 [1,-278.8,1.21,1.91,'704628','plank','rail'],
 [1,-148.31,1.02,1.93,'602f28','sheet','plain'],
 [1,-91.94,.97,1.93,'661c28','sheet','plain'],
 [1,-50.84,1.13,1.61,'773624','pale','plain'],
 [1,-37.66,1.04,1.68,'695841','plank','rail'],
 [1,3.54,.99,1.78,'776757','plank','plain'],
 [1,19.1,1.03,2,'234536','solid','plain'],
 [1,69.49,1.13,1.52,'786f5c','aged','plain'],
 [1,89.41,1.01,1.89,'7e7d74','sheet','plain'],
 [1,116.67,1.01,1.82,'502726','sheet','hood'],
 [1,133.7,.98,1.42,'2d519b','sheet','plain'],
 [1,155.33,1.11,1.71,'837961','solid','hood'],
 [1,170.84,1.07,1.78,'28463a','sheet','rail'],
 [1,194.44,1.08,1.78,'422822','plank','hood'],
 [1,215.76,1.02,1.49,'3e768e','sheet','rail'],
 [1,234.86,1.06,1.68,'736049','plank','plain'],
 [1,249.73,1.02,1.66,'593927','pale','plain'],
 [1,267.89,1.12,1.82,'735137','plank','rail'],
 [1,279.9,.98,1.86,'7e7364','sheet','plain']
]
function pedestrian([k,z,w,H,hex,mode,cap]){
 const s=k?-1:1,a=k?-10.4:8.1,l=z-w/2,r=z+w/2,c=rgbHex(hex),rim=mode==='arch'?rgbHex('74372b'):c.map(v=>v*.68)
 const f=a-s*.059
 if(mode==='aged')planks(a,l+.023,r-.023,H,c,'aged')
 else if(mode==='pale')planks(a,l+.023,r-.023,H,c,'point')
 else if(mode==='slat')for(let j=0;j<14;j++)box(a,.045+(H-.045)*j/14,z,.083,(H-.045)/14-.008,w-.038,c)
 else if(mode==='bar')for(let j=0;j<9;j++)box(a,0,l+.08+j*(w-.16)/8,.031,H,.033,rim)
 else blade(a,l+.019,r-.019,.034,H,c,mode==='plank'?9:mode==='sheet'?2:4)
 for(let b of [l,r]){
  if([187.43,208.98,-50.84,194.44,-244.11].includes(z))pillar(a,b,H+.06,rgbHex('954a34'),.26)
  else box(a,0,b,.119,H+.07,.093,rim)
  box(f,.041,b+(b===l?1:-1)*.067,.049,H-.041,.041,rim)
 }
 for(let y of [.05,H-.044])box(f,y,z,.052,.044,w-.087,rim)
 for(let y of [.21,H-.31]){
  const q=z-s*(w*.5-.041)
  roundPost(f-s*.043,q,y,.019,.13,iron)
  box(f,y+.03,q+s*.104,.061,.063,.221,rim)
  bolt(f-s*.032,y+.061,q+s*.167,s)
 }
 if(cap==='bow')for(let j=0;j<14;j++){
  const h=t=>H+.047+.215*Math.sin(t*PI/14)
  face([[a,h(j),l+j*w/14],[a,h(j+1),l+(j+1)*w/14],[a,h(j+1)+.038,l+(j+1)*w/14],[a,h(j)+.038,l+j*w/14]],rim)
  if(j%2===0)box(a,H,l+j*w/14,.023,h(j)-H,.021,rim)
 }
 if(cap==='rail')box(a,H+.042,z,.095,.07,w+.113,rim)
 if(z===194.44){
  for(let j=-4;j<=4;j++)box(f-s*.024,.12,z+j*.096,.035,H-.18,.07,c.map(t=>t*(.82+.13*Math.cos(j))))
  for(let t of [-1,1])box(a,1.86,z+t*.42,.068,.36,.065,metal)
 }
 if(z===228.18||z===116.67||z===170.84){
  const u=z+(z===228.18?-.28:.22)
  box(f-s*.076,1.14,u,.139,.29,.298,z===170.84?rgbHex('315c7b'):iron)
  box(f-s*.156,1.338,u,.022,.021,.193,zinc)
  box(f-s*.087,1.426,u,.214,.032,.334,metal)
  bolt(f-s*.151,1.243,u,s,brass,.019)
 }
 if(cap==='hood'&&z===116.67){
  for(let j=0;j<20;j++){
   const pt=(u,i)=>[a+u*.536,H+.046+.314*Math.sin(i*PI/20),z+.757*Math.cos(i*PI/20)]
   face([pt(-1,j),pt(1,j),pt(1,j+1),pt(-1,j+1)],rgbHex('593934'),3)
   face([pt(1,j),pt(1,j+1),pt(1,j+1).map((v,i)=>i===1?v-.046:v),pt(1,j).map((v,i)=>i===1?v-.046:v)],iron)
  }
 }else if(cap==='hood'){
  for(let t of [-1,1]){
   const b=z+t*(w*.5+.29)
   face([[a-.53,H+.04,b],[a+.53,H+.04,b],[a+.53,H+.451,z],[a-.53,H+.451,z]],rim,3)
   box(a,H,l+(t+1)*w/2,.081,.217,.088,rim)
  }
 }
 latch(f-s*.028,Math.min(.997,H*.61),z+s*(w*.5-.188),s)
 if(['hood','rail'].includes(cap)&&w>1&&![116.67,228.18,170.84,194.44].includes(z)){
  const u=z-s*.165
  box(f-s*.045,H-.56,u,.093,.237,.32,rim)
  box(f-s*.084,H-.324,u,.166,.032,.362,metal)
  box(f-s*.101,H-.397,u,.027,.023,.24,iron)
 }
}

function gateLeaf({a,g,k,h,c,style,w}){
 const s=Math.sign(a),front=a-s*.072,tip=a-s*.107,left=g-w/2,right=g+w/2
 const rim=style==='arch'?rgbHex('7c3028'):c.map(v=>v*.7)
 const coat=g===-294.03?[.177,.133,.102]:style==='ribs'?[.21,.246,.288]:style==='arch'?[.63,.60,.53]:c
 const H=['weathered','picket'].includes(style)?h+.026:Math.max(1.54,h+.051)
 if(g===-8&&k===1){
  for(let z of [left,g,right])roundPost(a,z,.02,.031,1.14,c)
  for(let y of [.146,.62,1.14])box(a,y,g,.05,.05,w,c)
  latch(front,.61,g,s)
  return
 }
 if(style==='oxide'||style==='timber'||style==='slats'){
  if(g===-101.86){
   for(const t of [-1,1]){
    const z=g+t*w*.25
    for(const y of [.194,H-.173])box(a+s*.051,y,z,.077,.071,w*.5-.07,iron)
    face([[a+s*.086,.2,z-t*.55],[a+s*.086,.28,z-t*.55],[a+s*.086,H-.16,z+t*.55],[a+s*.086,H-.24,z+t*.55]],iron)
    roundPost(a+s*.087,g+t*.118,.05,.016,.495,zinc)
    for(let y of [.122,.364])box(a+s*.076,y,g+t*.118,.077,.043,.1,iron)
   }
  }
  const brown=rgbHex(g===-117.37?'58403a':'513330')
  for(const t of [-1,1]){
   const q=g+t*w*.25,d=w*.5-.024,top=H-.033+t*.016
   if(style==='slats'){
    planks(a,q-d/2,q+d/2,top,c,'point')
    for(let b of [q-d*.44,q+d*.44])for(let y of [.22,top-.24])bolt(front-.042*s,y,b,s,rim)
   }
   else if(style==='timber'){
    {
     // diagonal boards clipped by the frame
     const span=top-.081,bend=t*.85,step=d/13
     for(let j=-13;j<27;j++){
      const lo=j*step,hi=lo+step*.94
      const poly=[[lo,0],[hi,0],[hi+bend,span],[lo+bend,span]]
      let points=poly
      for(const [cut,dir] of [[0,1],[d,-1]]){
       let next=[]
       for(let n=0;n<points.length;n++){
        const [u,v]=points[n],[U,V]=points[(n+1)%points.length]
        if((u-cut)*dir>=0)next.push([u,v])
        if((u-cut)*(U-cut)<0)next.push([cut,v+(V-v)*(cut-u)/(U-u)])
       }
       points=next
      }
      const P=([u,v])=>[a,.053+v,q-d/2+u]
      for(let n=2;n<points.length;n++)face([P(points[0]),P(points[n-1]),P(points[n])],c.map(v=>v*(1.09+.19*Math.sin(13*j))),9)
     }
    }
   }else {
    const tone=brown.map(v=>v*(1+t*.035))
    box(a,.042,q,.042,top-.042,d,tone)
    for(let y of [.22,top-.24]){
     for(let v of [.047,.19])bolt(tip-s*.033,y+.028,q+t*(d*.5-v),s,metal,.014)
     box(tip-s*.027,y-.031,q+t*(d*.5-.11),.014,.028,.206,iron)
    }
    for(let j=0;j<6;j++){
     let z=q+(j-2.5)*d*.157
     blade(a-s*.023,z-.026,z+.016,.047,.061+.081*Math.sin(j+g)**2,rgbHex('684431'))
    }
    const a0=q-t*(d*.5-.082)
    box(a-s*.052,.084,a0,.087,.067,.135,iron)
    bolt(a-s*.098,.115,a0,s,metal,.016)
   }
   for(let b of [q-d/2,q+d/2])box(front,.045,b,.054,top-.036,.045,rim)
   for(let y of [.065,top-.034,...(g===-117.37?[.84]:[])])box(front,y,q,.056,.046,d,rim)
   for(let y of [.22,top-.24]){
    box(tip,y,q+t*(d/2-.121),.054,.054,.264,iron)
    roundPost(tip,q+t*d/2,y-.053,.034,.166,iron)
   }
   if(style!=='oxide'){
    let u=q-t*d*.46,v=q+t*d*.46
    face([[front,.141,u],[front,.239,u],[front,top-.13,v],[front,top-.225,v]],rim)
   }
   if(style==='slats')pillar(a,g+t*w/2,H+.035,rgbHex('9a4832'))
   else box(a,0,g+t*w/2,.132,H+.095,.117,rim)
  }
  latch(tip,.87,g,s)
  return
 }
 if(g===119.72||g===174||g===137||g===232||g===118||g===215){
  const slide=style==='slide',frame=rgbHex(g===137?'776041':g===119.72?'865c36':'34332e')
  for(let j=0;j<(slide?1:2);j++){
   const width=slide?w:w*.5,z=slide?g:left+(j+.5)*width
   const l=z-width*.5+.026,r=z+width*.5-.026
   blade(a,l,r,.091,H-.041,c,2)
   for(let y of [.162,H*.49,H-.114])box(a+s*.039,y,z,.076,.059,width-.054,frame)
   for(let edge of [l,r])box(a,.054,edge,.077,H-.051,.044,frame)
   for(let b=l+.11;b<r-.03;b+=.29)for(let y of [.162,H-.114])bolt(a-s*.006,y,b,s,zinc,.009)
   if(!slide)for(let y of [.32,H-.4])roundPost(a-s*.059,j?r:l,y,.027,.154,iron)
  }
  for(const z of [left,right])box(a,-.05,z,.124,H+.159,.113,frame)
  if(slide){
   box(a,.044,g,.156,.085,w+.17,frame)
   box(front,.93,left+.24,.056,.302,.038,iron)
   for(let y of [.93,1.2])box(a-s*.036,y,left+.24,.117,.037,.039,iron)
  }else{
   box(front,.877,g,.072,.062,.361,frame)
   bolt(tip,.897,g,s,zinc,.021)
  }
  return
 }
 if([-32,7,-259,283].includes(g)){
  for(const t of [-1,1]){
   const b=g+t*w*.25
   box(a,.041,b,.063,H-.07,w*.5-.029,c)
   box(front,H*.52,b,.071,.055,w*.5-.047,rim)
   for(let y of [.079,H*.52+.061])blade(front-s*.019,b-w*.25+.087,b+w*.25-.087,y,y+H*.406,c.map(v=>v*1.14),4)
  }
 }else
 if(style==='weathered')planks(a,left,right,H,c,'aged')
 else if(style==='picket')planks(a,left,right,H,c,'point')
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
 if([251,156].includes(g)){
  const top=H+.2
  for(const z of [left,right])box(a,H,z,.11,.24,.1,rim)
  box(a,top,g,.139,.064,w+.19,rim)
  if(g===251){
   for(const t of [-1,1])face([[a-s*.39,top+.02,g+t*w*.55],[a+s*.39,top+.02,g+t*w*.55],[a+s*.39,top+.42,g],[a-s*.39,top+.42,g]],rim,3)
  }
 }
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
 if([-92,91,156,263,137,231,65].includes(g)){
  for(const t of [-1,1]){
   const A=g+t*.1,B=g+t*(w*.5-.09)
   blade(a+s*.039,Math.min(A,B),Math.max(A,B),.18,.27,rim)
   face([[a+s*.031,.18,A],[a+s*.031,H-.27,B],[a+s*.031,H-.18,B],[a+s*.031,.27,A]],rim)
  }
 }
 if((style==='wicket'||style==='curve')&&!portals.some(([side,b])=>side===k&&Math.abs(b-g)<6)){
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
  if(g===-200||style==='wicket'&&k===1)pillar(a,q,H+.12,rgbHex('9d4c36'))
  else roundPost(a,q,.02,.098,H+.085,rim)
  for(let y of [.19,H-.31])roundPost(tip,q,y,.045,.147,metal)
 }
}
const spans=new Map([[-311,3.12],[-291,2.81],[-264,3.98],[-247,3.23],[-222.7,4.36],[-200,3.73],[-166,3.33],[-117.37,1.96],[-101.86,2.52],[-97.23,2.72],[-60,3.32],[-49,3.38],[-33,3.51],[-7,2.85],[5,3.57],[15,3.28],[31,3.96],[72,4.07],[91,2.71],[118,4.53],[156,3.31],[164,3.02],[193.5,4.02],[215,3.33],[232,3.97],[251,3.15],[277,4.44],[306,4.56],[-294.03,5.44],[-275,3.72],[-259,3.85],[-222,4.16],[-145,3.74],[-95,3.92],[-32,3.19],[-8,2.86],[7,3.71],[16,3.73],[22.4,3.01],[65,3.28],[86,3.91],[119.72,3.98],[137,3.11],[159,3.95],[174,3.62],[198,3.11],[212,4.03],[231,3.31],[253,3.63],[263,3.59],[283,3.39],[294,3.99]])
for(const [k,rows] of survey.entries()){
 const a=k?-10.4:8.1,s=k?-1:1
 for(const [l,r,mode,hex,h,g,style] of rows){
  const c=rgbHex(hex)
  const spaces=garageList.filter(([side,q,w])=>side===k&&q+w/2>l&&q-w/2<r).map(([,q,w])=>[q-w/2,q+w/2])
  for(const [side,q,w] of portals)if(side===k&&q+w/2>l&&q-w/2<r)spaces.push([q-w/2,q+w/2])
  if(k===1&&l===-319)spaces.push([-301.29,-296.87])
  if(k===0&&l===-303)spaces.push([-297.88,-294.03])
  if(k===0&&l===-20)spaces.push([-12.9,-4.65])
  
  if(g!=null){
   const w=spans.get(g)
   if(!w)throw Error('Missing gate '+g)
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


 }
}
pathEdges()
// Garden returns stop short of the gate and the footway at the corner.
for(const [a,b,end,h,col] of [[7.31,54.39,8.1,.62,'cfcdc0'],[7.31,68,8.1,.62,'cfcdc0'],[-7.17,176.34,-10.4,.61,'c7c7b9'],[-7.17,181,-10.4,.59,'c7c7b9']]){
 for(let t=0;t<Math.abs(end-a);t+=.136)box(a+t*Math.sign(end-a),0,b,.069,h+.028*Math.cos(t*7),.041,rgbHex(col))
 for(let y of [.14,h-.13])box((a+end)*.5,y,b,Math.abs(end-a),.045,.04,metal)
 barriers.push([a,b,end,b])
}
planks(-7.17,176.34,181,.618,rgbHex('dedac7'),'low')
barriers.push([-7.17,176.34,-7.17,181])
for(const portal of portals)pedestrian(portal)
box(-13.7,0,-103.84,.113,1.34,4.29,[.345,.205,.135])
for(let j=0;j<27;j++)box(-13.7,1.34,-105.9+j*.16,.056,.71,.041,metal)
box(-13.7,2.035,-103.84,.1,.086,4.29,metal)
wall(-13.7,-103,-10.4,-103,1.77,metal)
barriers.push([-10.4,-108,-10.4,-103])
// Individual street approaches. The sidewalk stays visible through the crossings.
const paving=new Map([
 [-311,'slab'],[-291,'slab'],[-264,'dirt'],[-247,'gravel'],[-222.7,'slab'],[-200,'gravel'],[-166,'brick'],[-153,'brick'],[-117.37,'gravel'],[-101.86,'dirt'],[-97.23,'gravel'],[-49,'brick'],[-33,'dirt'],[-7,'gravel'],[13,'slab'],[31,'brick'],[72,'dirt'],[91,'gravel'],[118,'slab'],[156,'dirt'],[164,'gravel'],[193.5,'brick'],[216,'slab'],[232,'gravel'],[251,'slab'],[277,'slab'],[306,'dirt'],
 [-294.03,'slab'],[-275,'gravel'],[-259,'dirt'],[-222,'gravel'],[-145,'dirt'],[-95,'gravel'],[-60,'slab'],[-32,'dirt'],[-8,'gravel'],[12,'dirt'],[22.4,'gravel'],[65,'dirt'],[86,'gravel'],[113,'slab'],[137,'slab'],[159,'slab'],[174,'gravel'],[198,'dirt'],[212,'slab'],[231,'dirt'],[253,'slab'],[263,'dirt'],[283,'slab'],[294,'gravel']
])
function approach(k,q,w,mode){
 const col={slab:[.59,.55,.49],brick:[.64,.49,.39],gravel:[.44,.415,.376],dirt:[.515,.402,.304]}[mode]
 const delta=.18*Math.sin(q*.44)
 for(const [a,b] of (k?[[-10.39,-3.18]]:[[8.1,6.04],[4.28,3.12]])){
  const y=k?.034:.041,offset=b===6.04?0:delta
  const rough=mode==='gravel'||mode==='dirt'
  const steps=Math.ceil(Math.abs(a-b)/.24)
  function section(i){
   const t=i/steps,x=a+(b-a)*t
   const centre=q+offset*t+.09*Math.sin(q+4*t)*Math.sin(PI*t)
   const half=w*(.49+.056*t)
   return [-1,1].map(dir=>{
    const z=centre+dir*(half+(rough?.153:.024)*Math.sin(i*1.75+q*dir)*Math.sin(t*PI))
    const H=y+(.033-y)*t
    return [x,H+(rough?.011*Math.sin(x*4+z)*Math.sin(t*PI):0),z]
   })
  }
  for(let i=0;i<steps;i++){
   const [u,v]=section(i),[U,V]=section(i+1)
   face([u,v,V,U],col,mode==='brick'?12:11,rough?[[-1,w/2],[1,w/2],[1,w/2],[-1,w/2]]:undefined)
  }
  if(mode==='slab'){
   const point=(t,d)=>[a+t*(b-a),y*(1-t)+.033*t+.002,q+offset*t+d]
   face([point(0,-.008),point(0,.008),point(1,.008),point(1,-.008)],[.26,.24,.21])
  }
 }
}
for(const [k,q,w,H,hex,mode,cap] of portals){
 const a=k?-10.31:8.03,x=k?-5.1:6.06
 if(mode==='pale'&&cap==='plain')continue
 const count=k?9:4
 for(let i=0;i<count;i++){
  const b=a+(i+.5)*(x-a)/count
  const shade=.46+.034*Math.sin(i+q)
  box(b,-.032,q+.039*Math.sin(i),Math.abs(x-a)/count-.019,.078,w*.92,[shade,shade*.92,shade*.833])
 }
}
approach(1,-298.26,1.68,'slab')
for(const {k,g,w} of gates)approach(k,g,w,paving.get(g)||'gravel')
for(const [k,q,w] of garageList)if(q!==-16.15)approach(k,q,w,'slab')
// Side returns enclose recessed entrances. Stacks near the unfinished section.
for(const [a,b,x,h] of [[-10.4,-19.84,-13,1.21],[-10.4,-10.07,-13,1.29],[8.1,-12.9,10.22,.84],[8.1,-4.65,10.22,.84]]){
 for(let y of [.26,h])box((x+a)/2,y,b,Math.abs(x-a),.044,.05,cement)
 for(let i=0;i<5;i++)box(a+(x-a)*i/4,.01,b,.045,h,.051,cement)
}
for(const [z,count] of [[-151,2],[-149.62,2],[-148.24,2],[-146.86,1],[-145.48,1]]){
 for(let i=0;i<count;i++){
  const y=1.09*i
  box(-11.28,y,z,1.17,.109,1.29,[.51,.39,.29])
  box(-11.28,y+.109,z,1.13,.97,1.26,[.71,.70,.674])
  for(let t of [-.38,.38])box(-11.28,y+.118,z+t,1.154,.974,.03,metal)
  box(-11.28,y+.951,z,1.149,.068,1.265,[.71,.35,.226])
 }
}
// Surfaces behind the fences follow the light and dark areas of the aerial strips.
// Plant species and the contents of roofed structures cannot be resolved.
function yardPad(x,z,w,d,c,y=.028,mat=11){
 face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,mat)
}
const gravel6=[.545,.486,.403],slab6=[.616,.583,.537],earth6=[.318,.245,.178]
for(const [a,b,w,d,type] of [
 [16,-314,13,3,1],[32,-291,4,14,0],[22,-280,21,3.8,1],[15,-278,10,3.3,1],
 [31,-267,5.3,12,0],[19,-256,22,3.6,0],[17,-237.8,17,2.4,1],[28,-219,25,5.7,0],
 [18.1,-201,18,8.35,1],[26.5,-185,15,4,0],[33.5,-169,5,11,0],[29,-150,8,14,1],
 [14.9,-123,12,6,0],[28.94,-106.14,4.27,8.57,0],[18.66,-101.25,16.98,2.93,0],
 [12.41,-96.86,8,2.72,0],[34,-55,5.46,4.3,0],[28,-29,7,9,0],
 [21,15,23,3.1,1],[26,37,14,4.6,1],[29,65,6,13.4,0],[19,118,20,7.63,0],
 [32,182,7,7,1],[21,215.28,24,3.29,1],[28,250,3.1,12,0],[25,282.7,29,4.2,0],
 [-26,-309,30,18.4,0],[-23,-263.2,23,14.18,0],[-22.4,-150.2,11,17,1],[-32,-116,6.1,20,0],
 [-21,-96,19.5,3.1,1],[-28,-48.52,25,4.84,0],[-24,-2.61,18,5,1],
 [-24,21,24,4,1],[-33,34,4,12,1],[-27,76,15,3.9,0],[-20,142,18,4,0],
 [-31,171,4,10,0],[-18,181.6,13,4,1],[-31,209,5.7,9,0],[-29,298,2,18.4,1]
])yardPad(a,b,w,d,type?slab6:gravel6)
for(const [k,q,w] of portals){
 const s=k?-1:1,edge=k?10.43:8.14
 let depth=5.1
 for(const [,X,Z,p] of doors){
  if(Math.sign(X)!==s||q<Math.min(...p.map(v=>v[1]))||q>Math.max(...p.map(v=>v[1])))continue
  depth=clamp(Math.min(...p.map(v=>Math.abs(v[0])))-edge,.2,6)
 }
 yardPad(s*(edge+depth/2),q,depth,w*.889,gravel6,.038)
}
yardPad(9.4,-109.62,2.55,1.14,slab6,.041)
// An unroofed strip runs along the side wall behind the closed right gate.
yardPad(29.35,-115.69,6.46,1.13,gravel6,.037)
for(let t of [-1,1]){
 for(let j=0;j<13;j++){
  const x=11.04+j*1.41,z=-101.85+t*.758+.038*j
  yardPad(x,z,1.39,.403+.036*Math.sin(j),[.533,.497,.451],.044+.002*Math.cos(j+t))
 }
}
for(let j=0;j<11;j++){
 yardPad(26.74,-116.27+j*1.23,.963,1.192,[.534,.511,.472].map(t=>t+.029*Math.cos(j)),.054)
}
for(const [x,z,len] of [[11.01,-113.18,7.26],[11.68,-105.63,4.72],[25.96,-109.86,14.31]]){
 yardPad(x,z,.56,len,[.406,.394,.364],.062)
 for(let b=z-len/2+.63;b<z+len/2;b+=1.13)yardPad(x,b,.538,.014,iron,.066)
}
for(const [k,z,w] of garageList)yardPad((k?-10.68:8.38),z,.75,w*.87,slab6,.04)
for(const {k,g,w} of gates){
 const a=k?-10.4:8.1,s=k?-1:1
 for(let t of [-1,1])yardPad(a+s*2.83,g+t*.85,5.67,.473,gravel6,.035)
}
// Visible narrow cultivated strips. Raised timbers, soil, alternating foliage.
for(const [x,z,len,rows] of [
 [38.6,-316,4,2],[36,-248,6,3],[30.7,-233,5.6,4],[32,-221,4.7,3],
 [33,-199,6,4],[36,-188,7,4],[30.8,-141,6,3],[32.6,-95,7,3],
 [31.3,-53,5,4],[36,-33,8,5],[31,-12,6,5],[31,6,6,4],
 [31.98,69,4.7,5],[30,96,10,4],[31,132,9.1,5],[31.1,141.09,9,2],[32,163.7,6.6,4],
 [30,196,4.9,3],[32,237.5,6.6,3],[36,247,6.1,4],[32,269,8,5],
 [-33,-82.4,6,4],[-34,-25.5,5.6,2],[-32,6,4.8,5],[-33,62,7.5,4],[-35,105.8,6,3],
 [-36,134.5,7.7,4],[-35,167.1,9.6,5],[-32,192,6,4],[-38,236.7,5.2,4],[-34,268,7.1,5]
]){
 yardPad(x,z,len+.77,rows*1.12,[.425,.36,.25],.045)
 for(let j=0;j<rows;j++){
  const Z=z+(j-(rows-1)/2)*1.12
  yardPad(x,Z,len,.83,earth6,.078)
  for(let t of [-1,1])box(x,.028,Z+.42*t,len,.104,.036,[.45,.35,.246])
  for(let i=0;i<Math.floor(len/.32);i++){
   const X=x-len/2+.21+i*.32,H=.19+.12*Math.sin(3.21*i+j)+.09*(j%2)
   const leaf=[.225+.067*Math.cos(i),.371+.102*Math.cos(j+z),.1]
   for(let u of [-1,1])face([[X-.21,.08,Z],[X+.195,.08,Z],[X+.08,H+.1,Z+u*.318]],leaf)
  }
 }
}
// Arched light roofs on narrow footprints, shown as polycarbonate frames.
for(const [x,z,w,d] of [[37,-263,7.4,2.85],[29.3,-158.3,5.91,2.55],[36,-24.4,7.6,2.8],[36,77.4,6,2.7],[33,149.8,6.4,2.9],[-32,91,7,2.8],[-34,141.5,6.4,2.72],[-36,222.21,6,1.82]]){
 const at=(i,t)=>[x+t,.086+2.18*Math.sin(i*PI/14),z+.5*d*Math.cos(i*PI/14)]
 for(let i=0;i<14;i++){
  const c=[.667,.74,.724].map(v=>v*(.8+.15*Math.sin(i*PI/14)))
  face([at(i,-w/2),at(i,w/2),at(i+1,w/2),at(i+1,-w/2)],c)
  for(let t of [-w/2,w/2])face([at(i,t),at(i+1,t),[x+t,.081,z]],c)
  for(let j=0;j<=6;j++){
   const t=w*(j/6-.5),p=(i,t)=>{let a=at(i,t);a[1]+=.024;return a}
   face([p(i,t),p(i+1,t),p(i+1,t+.047),p(i,t+.047)],metal)
  }
 }
 for(let t of [-1,1]){
  const X=x+t*(w/2+.03)
  for(let b of [-.42,.42])box(X,.05,z+b,.06,1.71,.053,metal)
  box(X,1.72,z,.06,.048,.87,metal)
 }
}
// Secondary roofs beyond the rear boundaries. Approximate outlines from the
// outer 21 m of the Yandex strip. Visible roof colours, estimated wall heights.
for(const [x,z,d,w,h,paint,metallic] of [
 [53.35,-154.1,16.3,11.38,3.46,'917868','65534b'],[51.2,-141.47,13.2,4.35,2.38,'826756','b4b1ac'],
 [60.2,-128.8,6.03,13.4,2.7,'867260','b8b5ae'],[52.79,-129.3,9.3,9.7,3.26,'624b3a','726456'],
 [46.02,-131.4,3.93,6.32,2.24,'8e7563','aaa9a1'],[60.34,-97.42,6.88,16.36,3.21,'907962','b1afaa'],
 [53.44,-95.48,3.91,12.41,2.65,'785b4d','504a48'],[47.24,-92.89,5.64,13.54,2.74,'816a55','89877e'],
 [60.13,-54.4,6.43,6.07,2.94,'795d48','6c6361'],
 [-49.9,-157.84,10.96,4.37,2.64,'786051','bcb6af'],[-59.47,-151.82,5.98,9.55,3.3,'9a7958','73665d'],
 [-55.73,-142.87,8.06,5.18,2.54,'704e3c','907566'],[-52.6,-133.7,10.2,7.58,2.65,'907966','72645d'],
 [-47.48,-123.9,5.4,5.3,2.4,'98745e','938e84'],[-47.7,-112.39,4.21,14.18,2.46,'917a67','b4b3ad'],
 [-59.36,-108.14,8.48,9.2,3.64,'96775d','858889'],[-56.22,-88.96,9.96,13.85,3.2,'675044','736962']
]){
 const r=rgbHex(metallic),wallColor=rgbHex(paint),side=Math.sign(x),a=x-d*.5-.24,b=x+d*.5+.24,l=z-w*.5-.22,u=z+w*.5+.22,peak=h+Math.min(2.6,.184*d)
 box(x,0,z,d,h,w,wallColor)
 for(let t of [a,b]){
  face([[t,h,l],[x,peak,l],[x,peak,u],[t,h,u]],r,3)
  for(let q of [l,u])face([[t,h,q],[x,peak,q],[x,h,q]],wallColor,9)
 }
 box(x,peak-.033,z,.152,.093,w+.51,metal)
 const near=x-side*d*.5
 for(let j=0;j<Math.floor(w/3.2);j++){
  const q=z+(j-(Math.floor(w/3.2)-1)*.5)*3.2
  blade(near-side*.024,q-.71,q+.71,.91,2.12,cement)
  blade(near-side*.039,q-.64,q+.64,.97,2.06,metal,10)
  box(near-side*.047,.99,q,.055,1.08,.054,cement)
 }
}
// Broken woodland skyline outside the imagery. Never block the cross streets.
const distantCrowns=[]
for(const side of [-1,1])for(let i=0;i<165;i++){
 let z=-313+i*3.77+1.61*Math.sin(i*1.828+side)
 if(Math.abs(z+74)<15||Math.abs(z-46)<15)continue
 const x=side*(74+19*Math.sin(i*1.94+side)**2+15*Math.cos(i*.151)**2)
 distantCrowns.push([x,z,6.3+7.82*Math.sin(i*1.42+side)**2+3.03*Math.sin(i*.22)])
}
// Crown positions, not individual surveyed trees.
for(const [x,z,h] of [
 ...distantCrowns,[47,-120.57,5.13],[51.8,-119.34,6.66],[57.33,-116.52,4.21],[46.9,-101.25,4.81],
 [-52.48,-99.13,5.6],[-54.52,-100.88,6.92],[-51.23,-128.5,4.52],[45,-135.3,3.49],
 [41.6,-317.8,5.2],[32,-301,3.7],[31,-282,6],[31,-265,4.1],[33,-255,4.2],[32,-230,6.4],
 [31,-213,5.3],[27,-207,4.5],[28,-184,6.6],[15,-181,5.44],[34,-166,3.8],[36,-137,4],
 [29,-118,4.2],[29.63,-92.24,4.7],[29,-81,5.6],[35,-68,4.7],[35.8,-49.4,3.4],
 [26,-40,4],[28,-22.3,5.4],[32,-4,4],[32.44,14.9,6.5],[33,41,4.8],[30,55,3.2],[26,73,3],
 [33,86,4.8],[31,100,4],[34,105,6],[27,136.9,3],[36,159,5],[30,173,3.75],[31,203,4.6],
 [28,216,3.4],[30,235,5.5],[31,249,3.07],[33,257,4],[29,278,3.6],
 [-30,-94,4.6],[-33,-78,5.7],[-34,-65,4.6],[-32,-51,3.64],[-32,-45,4.45],
 [-34,-15,4.5],[-34,11,5.37],[-35,23,5],[-32,51,3.53],[-31,74,4.93],[-32,83,3.2],
 [-30,104.7,3.9],[-37,119,4],[-31,131,3.66],[-34,149,5],[-34,175,5.93],[-33,183,5.4],
 [-33,203,4.29],[-30,214,3.6],[-38,227,4.65],[-33,243,5.34],[-32,261,3.61],[-33,277.1,3.8]
]){
 box(x,.02,z,.166,h*.8,.159,[.32,.224,.165])
 for(let i=0;i<14;i++){
  const X=x+h*.2*Math.sin(i*5.7+z),Z=z+h*.203*Math.cos(i*3.1),y=h*(.41+i*.032),u=h*.31*Math.cos(i),v=h*.31*Math.sin(i)
  face([[X-u,y-h*.29,Z-v],[X+u,y-h*.29,Z+v],[X+u,y+h*.29,Z+v],[X-u,y+h*.29,Z-v]],[i%2,.87+.19*Math.cos(i*1.33+x),0],6,tex(0,1,1,0))
 }
}
function luminaire(a,y,b){
 box(a,y+.042,b,.82,.16,.39,iron)
 const ring=(x,z,v)=>[a+x*.366,y+v,b+z*.168]
 for(let t of [-1,1])face([ring(-1,t,.05),ring(1,t,.05),ring(1,t,-.068),ring(-1,t,-.068)],white,13)
 face([ring(-1,-1,-.068),ring(-1,1,-.068),ring(1,1,-.068),ring(1,-1,-.068)],white,13)
}
for(let s of [1,-1]){
 let prev
 for(let b of (s>0?[-320,-293.32,-261.31,-235,-195.74,-170.27,-139,-113.49,-77,-58.92,-13.36,11,43,76,108,140,173.46,201,229.59,263,296,319]:[-314,-283,-246,-205,-172,-142.22,-108,-80,-43,-19.28,20.36,53,92,124,153,181,209.16,243,272,297.55])){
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
  if(b===-77||b===43||b===296){
   const foot=b-2.46
   posts.push([a,foot])
   for(let j=0;j<8;j++){
    const pt=(t,i)=>[a+.106*Math.sin(PI*i/4),7.61*t,foot+2.46*t+.106*Math.cos(PI*i/4)]
    face([pt(0,j),pt(1,j),pt(1,j+1),pt(0,j+1)],cement.map(v=>v*(.76+.15*Math.sin(j))))
   }
   for(let h of [6.97,7.23])box(a,h,b-.12,.31,.053,.59,iron)
  }
  if(b===-113.49){
   box(a-.134,1.59,b,.08,.381,.255,rgbHex('827765'))
   for(let j=0;j<3;j++)box(a-.18,1.84-j*.063,b,.02,.036,.197,rgbHex('cbc09e'))
   roundPost(a-.126,b-.12,1.56,.014,5.37,iron)
  }
  if(s>0){
   box((a+4.37)*.5,6.98,b,a-4.37,.078,.079,metal)
   face([[a,6.35,b],[a,6.45,b],[4.92,7.04,b],[4.92,6.94,b]],metal)
   luminaire(4.37,6.86,b)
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
for(let [a,b,h] of [[10.56,-51.03,4.52],[9.46,-57.12,3.8],[9.33,-68.41,5.75],[10.23,-79.64,5.65],[-10.88,-86.34,6.33],[-11.65,-67.31,3.71],[-9.05,179.1,2.7],[-8.75,177.1,2.08],[7.38,64.5,1.41],[7.53,56.31,1.09],[-16.33,309.92,1.58],[-17.01,309.77,1.15],[-15.72,309.75,.79],[-18.6,342,10],[-24,340,9],[-8.41,349,12],[10.28,342,11],[14.12,347,10],[-10.08,-81.69,5.25],[-10.1,-84,3.8],[7.19,-271.1,6.18],[7.25,-269,7.11],[9.78,-269,8],[7.22,-174.36,2.52],[7.13,-171.79,2.73],[7.23,-45.68,3.54],[7.32,-65.91,3.13],[7.11,101.99,3.02],[7.19,261.19,3.12],[7.31,217.67,3.04],[7.32,198.26,3.61],[-9.18,169.1,3.22],[-9.08,228.37,3.13],[-9.13,9.78,3.98],[10,-173,5],[9.85,-156.48,2.77],[10.61,-81.36,5.1],[9,-66,7],[9.56,8.78,8.23],[10,40,4],[10.76,86.2,5.48],[10.23,88.39,4.15],[9.78,94.96,5.65],[10.11,97.86,5.17],[10,105,6],[9,115,4],[10,238.7,2.28],[10,262,4],[-12,-147,4],[-12.36,-121.35,4.53],[-11.46,-118.22,5.35],[-12.37,-116.6,5.37],[-13.3,-112.2,5.96],[-13,-114.95,5.16],[-13.65,-123.04,3.63],[-12,-92,5],[-11.3,-102.1,5.4],[-11.53,-89.2,4.31],[-11.39,-87.66,4.49],[-12.52,-85.91,3.8],[-13,-69,5],[-12,-37,4],[-13,-10.65,5.25],[-12.36,9.34,6.53],[-12.09,10.96,5.89],[-12,73,4],[-13,175,4],[-13,245,4],[-17,318,10],[16,317,10],[23,320,12],[-24,320,12]]){
 box(a,0,b,.18,h*.76,.18,[.29,.24,.18]);posts.push([a,b])
 if(b===8.78||b===-269||b===73){
  roundPost(a,b,.05,.156,h*.63,[.716,.683,.597])
  for(let i=0;i<24;i++){
   const Y=.17+i*h*.023
   blade(a-.159*Math.sign(a),b-.07+.04*Math.sin(i),b+.056+.06*Math.sin(i),Y,Y+.019+.021*Math.cos(i*.77),iron)
  }
 }
 for(let j=0;j<7;j++){
  const u=h*.191*Math.sin(j*2.7),v=h*.214*Math.cos(j*2.7),y=h*(.26+.041*j)
  face([[a-.066,y,b-.05],[a+.066,y,b+.05],[a+u,y+.215*h,b+v]],[.245,.19,.15])
 }
 for(let i=0;i<35;i++){
  const t=i/35,f=1-.74*t*t
  const r=h*(.207+.027*Math.sin(i*2+b))*f,u=a+h*.211*f*Math.sin(i*2.4),v=b+h*.258*f*Math.cos(i*2.4),y=h*((b< -100&&b> -124?.31:.38)+t*.579+.048*Math.cos(i))
  const dx=r*Math.sin(i*1.41),dz=r*Math.cos(i*1.41)
  face([[u-dx,y-r,v-dz],[u+dx,y-r,v+dz],[u+dx,y+r,v+dz],[u-dx,y+r,v-dz]],[b===-102.1?2:1,.71+i*.021,.1],6,tex(0,1,1,0))
 }
}
// House 18 has a broken roof slope, a lower right wing and a pedestrian gate.
{
 const wood=[.157,.092,.078],siding=[.69,.58,.41],roof=[.285,.204,.188]
 const a=11.3,l=-117.4,r=-108.3,end=-102.1,b=25.55
 // Short grass follows the board line, leaving the gate and the concrete patch clear.
 for(let j=0;j<720;j++){
  const q=-116.56+13.3*((.61803398875*j)%1),x=7.97-.76*Math.sin(j*4.183)**2
  if(q> -110.19&&q< -108.71)continue
  const y=level(x,q),h=.053+.16*Math.sin(q*2.7)**2+.066*Math.sin(j)**2
  for(let u of [-1,1]){
   const k=.061*Math.cos(j+u),v=.065*Math.sin(j+u)
   face([[x-.012,y,q],[x+.013,y,q+.014],[x+k,y+h,q+v]],j%6?[.259,.338,.095]:[.535,.466,.206])
  }
 }
 for(let j=0;j<188;j++){
  const q=-117.69+17.61*((j*.61803398875)%1),x=32.49-(q> -107.85&&q< -101.89?2.06:0)-.12*Math.sin(j)**2
  if(Math.abs(q+113.77)<.87||Math.abs(q+105.95)<.87)continue
  face([[x-.027,.013,q],[x+.016,.012,q+.035],[x-.15,.125+.123*Math.sin(j)**2,q+.08*Math.cos(j)]],[.278,.316,.131])
 }
 for(let z=-116.6;z< -103.23;z+=.156){
  if(z> -110.074&&z< -108.805)continue
  const tone=wood.map(t=>t*(1.38+.17*Math.sin(z*26))),h=1.79+.012*Math.sin(z*21)+.095*smooth((z+109)/5)
  blade(8.0575,z-.061,z+.061,.025,h,tone,9)
  blade(8.0895,z-.061,z+.061,.025,h,wood)
  for(const t of [z-.061,z+.061])face([[8.0575,.025,t],[8.0895,.025,t],[8.0895,h,t],[8.0575,h,t]],wood)
  face([[8.0575,h,z-.061],[8.0895,h,z-.061],[8.0895,h,z+.061],[8.0575,h,z+.061]],tone)
 }
 // The low angled concrete piece by the utility pole.
 const curbEnd=(a,z,y)=>[a,y,z]
 const curb=[curbEnd(6.26,-115.52,.04),curbEnd(6.45,-115.64,.04),curbEnd(7.85,-114.6,.035),curbEnd(7.68,-114.45,.035)]
 const top=curb.map(([x,y,z],i)=>[x,y+(i<2?.135:.264),z])
 face(top,cement)
 for(let i=0;i<4;i++)face([curb[i],curb[(i+1)%4],top[(i+1)%4],top[i]],[.44,.415,.37])
 for(let j=0;j<4;j++)box(9.26,.012,-101.86+(j-1.5)*.696,2.17,.064,.677,[.57,.52,.45])
 for(let q of [-116.53,-114.12,-112.2,-110.04,-108.84,-106.14,-103.27])box(8.169,.01,q,.105,1.79,.112,wood)
 for(let y of [.34,1.49])for(let [l,r] of [[-116.6,-110.04],[-108.84,-103.18]])box(8.17,y,(l+r)*.5,.06,.085,r-l,wood)
 for(let t of [-1,1]){
  const z=-109.44+t*.6
  roundPost(8.01,z,-.06,.038,2.025,wood)
  const pt=(j,r)=>[7.975,1.965+r*Math.sin(j*PI/16),-109.44+t*(.49+r*Math.cos(j*PI/16))]
  for(let i=0;i<8;i++)face([pt(i,.074),pt(i,.147),pt(i+1,.147),pt(i+1,.074)],wood)
 }
 box(8.01,2.039,-109.44,.071,.071,.98,wood)
 for(const [l,r] of [[-110.152,-110.056],[-108.82,-108.728]])blade(8.066,l,r,.028,1.802,wood,9)
 for(let j=0;j<9;j++){
  const z=-109.996+j*.124
  const tone=wood.map(v=>v*(1.23+.151*Math.sin(j*39)))
  box(8.062,.026,z+.061,.052,1.793,.111,tone)
  blade(8.034,z+.006,z+.116,.026,1.819,tone,9)
  for(const y of [.35,1.59])bolt(8.032,y,z+.064,1,metal,.009)
 }
 for(const y of [.31,1.55])box(8.114,y,-109.44,.054,.077,1.145,wood)
 // Small circular knob seen from the road.
 for(let i=0;i<12;i++){
  const p=t=>[7.929,1.089+.041*Math.cos(t*PI/6),-108.946+.041*Math.sin(t*PI/6)]
  face([p(i),p(i+1),[7.904,1.089,-108.946]],rgbHex('c3b38b'))
 }
 box(8.01,1.787,-109.44,.095,.044,1.21,iron)
 box(7.974,1.071,-108.946,.118,.036,.034,iron)
 for(let y of [.34,1.49]){
  box(8.011,y,-109.81,.041,.071,.45,iron)
  roundPost(7.965,-110.00,y-.045,.029,.16,metal)
  for(let z=-116.6;z< -103.23;z+=.156)if(z< -110.11||z> -108.77)bolt(8.054,y+.041,z,1,metal,.009)
 }
 // Folded lid, mail slot, cylinder and bottom drain holes.
 box(7.953,1.702,-108.43,.272,.025,.365,iron)
 box(7.864,1.536,-108.43,.016,.042,.25,[.042,.039,.037])
 box(7.863,1.363,-108.43,.021,.134,.277,[.287,.30,.297])
 bolt(7.849,1.445,-108.43,1,brass,.019)
 for(let j=-2;j<=2;j++)box(7.851,1.384,-108.43+.036*j,.006,.014,.021,iron)
 box(7.97,1.31,-108.43,.2,.39,.32,metal)
 box(7.85,1.56,-108.43,.05,.034,.24,cement)
 for(let i=0;i<5;i++){
  const a=7.88-i*.235,y=.175-i*.023
  box(a,-.017,-109.44+.022*Math.sin(i*2),.221,y+.017,1.21-.034*i,[.54,.484,.413].map(c=>c*(.87+.13*Math.cos(i*1.6))))
  for(let t of [-1,1])roundPost(a,-109.44+t*.411,y,.011,.004,metal)
 }
 box(6.41,.016,-109.44,.39,.046,.83,[.48,.46,.39])
 box(8.044,.015,-107.4,.092,.146,2.72,[.45,.29,.206])
 box(8.044,.015,-110.54,.092,.146,1.02,cement)
}
function roundPost(a,b,y,r,h,c){
 const steps=r<.06?8:r<.115?12:24,pt=(i,Y)=>[a+r*Math.cos(i*2*PI/steps),Y,b+r*Math.sin(i*2*PI/steps)]
 for(let i=0;i<steps;i++){
  face([pt(i,y),pt(i+1,y),pt(i+1,y+h),pt(i,y+h)],c.map(q=>q*(.8+.2*Math.cos(i*2*PI/steps))))
  face([[a,y+h,b],pt(i,y+h),pt(i+1,y+h)],c)
 }
}
// Raised service collars visible in panoramas 8, 16 and 21. Buried services unknown.
const collars=[[6.82,-150.25,.408,.193,'rust'],[-7.43,110.54,.357,.76,'ochre'],[-8.23,262.27,.461,.219,'stone']]
for(const [a,b,r,h,finish] of collars){
 const rust=finish==='rust',high=finish==='ochre'
 const base=rgbHex(high?'ac704c':rust?'765044':'9b8b79')
 const cap=rgbHex(high?'536057':rust?'4f392e':'837d74')
 const y=level(a,b)
 if(high)posts.push([a,b])
 roundPost(a,b,y-.092,r+.064,.148,cement)
 roundPost(a,b,y+.021,r,h-.026,base)
 roundPost(a,b,y+h-.014,r+.008,.026,base.map(v=>v*1.14))
 roundPost(a,b,y+h+.012,r*.886,.027,cap)
 for(let j=0;j<32;j++){
  const t=j*PI/16,pt=(d,Y,R)=>[a+Math.cos(t+d)*R,y+Y,b+Math.sin(t+d)*R]
  const stain=h*(.12+.51*Math.sin(13*j)**2)
  face([pt(0,.034,r+.003),pt(.059,.034,r+.003),pt(.023,stain,r+.003)],base.map(v=>v*.59))
  if(rust&&j%2===0)face([pt(0,.041,r+.057),pt(.113,.041,r+.057),pt(.09,h,r+.002),pt(.02,h,r+.002)],rgbHex('654433'))
  face([pt(0,h+.041,r*.79),pt(PI/16,h+.041,r*.79),pt(PI/16,h+.041,r*.846),pt(0,h+.041,r*.846)],iron)
 }
 if(high){
  box(a-1.6,.01,b-.79,.62,.103,.75,[.389,.36,.33])
  box(a-1.6,.114,b-.79,.54,.026,.64,metal)
  for(let t of [-1,1])box(a+t*.176,y+h+.044,b,.064,.017,.155,iron)
 }
}
const fenceStuds=[105.45,107.8,110.19,112.45,114.81,116.1]
for(const z of fenceStuds){
 box(-10.316,0,z,.116,1.682,.098,rgbHex('885937'))
 box(-10.316,1.679,z,.135,.039,.127,rgbHex('b89468'))
}
// Two stacks of pale blocks on timber skids opposite no.22.
for(const [a,b,rows] of [[-8.74,-154.13,2],[-8.72,-152.8,2],[-8.73,-140.2,2],[-8.72,-138.86,2],[-8.7,-137.52,1]]){
 barriers.push([a-.59,b-.6,a-.59,b+.6],[a+.59,b-.6,a+.59,b+.6],[a-.59,b-.6,a+.59,b-.6],[a-.59,b+.6,a+.59,b+.6])
 for(let j=0;j<rows;j++){
  const y=j*1.058
  for(let t of [-.49,0,.49])box(a,y,b+t,1.26,.105,.112,rgbHex('856441'))
  for(let v=0;v<4;v++)for(let q=-1;q<=1;q++){
   const k=.711+.048*Math.cos(q*2.7+v+b)
   box(a,y+.109+v*.232,b+q*.409,1.226,.229,.403,[k,k-.012,k-.039])
  }
  for(let t of [-.33,.33])box(a+.617,y+.063,b+t,.016,.978,.023,metal)
  for(let l of [.869,.963])box(a+.619,y+l,b,.023,.039,1.229,rgbHex('ad4923'))
 }
}
// Thin bent grasses and dry seed heads, concentrated at the service covers.
for(const [a,b,r] of [...collars,[-8.75,112.82,.33],[-8.56,109.64,.24],[-8.85,107.16,.33],[6.88,-111.83,.21],[7.12,-106.14,.28],[7.34,-113.73,.19],[7.35,-82.41,.2],[-8.81,72.3,.33],[-8.26,107.41,.31]]){
 for(let j=0;j<149;j++){
  let t=j*2.39996,u=r+.07+.811*(j/149),X=a+u*Math.cos(t),Z=b+1.24*u*Math.sin(t)
  if(X>4&&X<6.12||collars.some(([a,b,r])=>Math.hypot(X-a,Z-b)<r+.04))continue
  const H=.116+.266*Math.sin(j*3.14+b+j*.49)**2,dx=.105*Math.sin(t*7),dz=.119*Math.cos(j)
  const c=j%7?[.292+.07*Math.cos(j),.346,.115]:[.622,.536,.302]
  for(let s of [-1,1]){
   const A=[X+s*.017,-.021,Z],B=[X+s*.01+dx*.27,H*.69,Z+dz*.23]
   if(s===1)face([A,[X-.017,-.021,Z],[B[0]-.02,B[1],B[2]],B],c)
   else face([B,[B[0]+.02,B[1],B[2]],[X+dx,H,Z+dz]],c)
  }
 }
}

// Approximate sidewalk service locations. No surveyed utility coordinates.
{
 for(const [a,b] of [[4.99,-13.6],[3.96,-196.5]]){
 const y=level(a,b)+.041
 roundPost(a,b,y-.22,.39,.22,cement);roundPost(a,b,y,.337,.018,metal)
 for(let i=0;i<24;i++){
  const point=(j,r)=>[a+Math.cos(j*PI/12)*r,y+.021,b+Math.sin(j*PI/12)*r]
  face([point(i,.308),point(i+1,.308),point(i+1,.337),point(i,.337)],[.42,.34,.27])
 }
 for(let i=-4;i<=4;i++)box(a+i*.062,y+.018,b,.018,.009,2*Math.sqrt(.09-(i*.062)**2),[.32,.29,.26])
}}
for(let [a,b] of [[-8.51,-82.31],[6.96,100.6]]){
 const dir=a<0?-1:1
 const blue=a<0?[.275,.206,.154]:[.18,.34,.362]
 box(a,-.08,b,1.67,.158,2.1,[.474,.442,.404])
 box(a,.078,b-.54,1.65,.006,.02,metal)
 posts.push([a,b])
 roundPost(a,b,-.13,.47,.23,cement);roundPost(a,b,.1,.18,.18,metal)
 roundPost(a,b,.24,.079,.97,blue);roundPost(a,b,1.19,.15,.13,blue)
 for(let y of [.24,.84,1.17])roundPost(a,b,y,.128,.045,metal)
 for(let i=0;i<6;i++)roundPost(a+.147*Math.sin(i*PI/3),b+.147*Math.cos(i*PI/3),.28,.017,.024,zinc)
 roundPost(a-dir*.35,b,.773,.063,.029,zinc)
 box(a-dir*.19,.9,b,.41,.095,.105,blue);roundPost(a-dir*.35,b,.79,.055,.15,metal)
 box(a-dir*.16,1.32,b,.54,.055,.06,metal);box(a-dir*.4,1.32,b,.18,.06,.085,blue)
 roundPost(a-dir*.35,b,.66,.041,.117,metal)
}
for(let [a,b,h] of [[7.64,-115.3,.91],[7.38,-114.41,1.14],[7.54,-116.33,1.28],[7.42,-105.19,1.31],[7.46,-103.86,1.18],
 [7.46,-162.48,1.2],[7.54,-163.53,1.35],[7.49,-161.25,1.03],
 [-9.47,236.62,1.89],[-9.65,238.13,2.31],[-9.41,239.45,2.04],[-9.97,240.81,1.96],
 [7.48,81.89,1.59],[7.46,83.29,1.66],[7.44,85.04,1.32],[7.38,87.29,1.62],
 [7.3,245.69,2.14],[7.26,246.77,2.23],[7.41,247.86,2.18],[7.22,248.95,1.99],
 [7.27,-159.91,1.68],[7.36,-158.62,1.69],[7.33,-156.03,1.36],[7.43,-154.81,1.14],
 [-9.58,168.35,1.76],[-9.67,167.29,1.83],[-9.73,165.97,1.57],
 [-10.49,-87.62,2.18],[-10.67,-85.67,2.33],[-10.81,-90.46,2.12],
 [-11.23,-115.65,2.28],[-11.48,-113.56,2.78],[-11.23,-117.74,2.54],[-11.71,-119.27,2.51],[7.38,238.7,1.92],[7.44,240.3,2.1],[7.48,242,1.86],[7.4,243.5,1.89],[7.36,245,2.13],[7.45,-174,1.76],[7.42,-171.3,1.99],[-9.65,176.8,2],[-9.58,178.5,1.81],[7.24,-106.98,1.69],[7.31,-105.93,1.08],[7.24,-104.65,.91],[7.33,-103.77,.77],[7.15,-131,1.38],[7,-228,1.52],[7.1,-226,1.24],[7.25,-225.83,1.2],[7.15,-220,1.52],[7.29,189.16,1.04],[7.24,190.24,1.13],[-9.65,186,.81],[-9.3,190,.73],[7.14,234.94,1.15],[7.2,236,1.7],[7.2,237.8,1.63],[7,-172,1.61],[-9,-101,1.59],[-9,-97,1.32],[7,-155,1.4],[7,38,1.3],[7,114.56,1.53],[-9,201,1.72],[7,261,1.69]]){
 if(gates.some(o=>Math.sign(o.a)===Math.sign(a)&&Math.abs(o.g-b)<o.w/2+.24)||portals.some(([k,q,w])=>(k?-1:1)===Math.sign(a)&&Math.abs(q-b)<w*.5+.26))continue
 for(let j=0;j<7;j++){
  const dx=.34*Math.sin(j*2.4),dz=.37*Math.cos(j*2.4)
  face([[a-.023,0,b],[a+.021,0,b+.03],[a+dx,.65*h,b+dz]],rgbHex('624939'))
 }
 for(let i=0;i<19;i++){
  const x=a+.39*Math.sin(i*1.7+b),z=b+.58*Math.cos(i*2.7+b),y=h*(.234+i*.025+.102*Math.sin(i*6.8+b)),r=h*(.363+.11*Math.sin(i+b)),dx=r*Math.sin(i),dz=r*Math.cos(i)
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
// Irregular verge clumps, arching blades and thin seed heads away from entrances.
for(let i=1;i<5100;i++){
 const b=-317+631*((i*.754877666)%1),side=i%2?1:-1
 if(Math.abs(b+74)<5||Math.abs(b-46)<5||side<0&&(b>300||b< -289||Math.abs(b+117)<14||Math.abs(b+15)<6)||side>0&&Math.abs(b+109.46)<1.17)continue
 if(portals.some(([k,q])=>side===(k?-1:1)&&Math.abs(b-q)<.81)||garageList.some(([k,q,w])=>side===(k?-1:1)&&Math.abs(q-b)<w*.61)||gates.some(o=>Math.sign(o.a)===side&&Math.abs(o.g-b)<o.w*.59))continue
 const a=side>0?(i%3?6.27+1.54*((i*.382)%1):4.035):-(4.36+5.73*((i*.618034)%1))
 const tall=.085+.198*(.5+.5*Math.sin(b*1.361+i*.18))
 for(let j=0;j<7;j++){
  const t=i*.38+j*2.399,X=a+.104*Math.cos(t),Z=b+.233*Math.sin(t)
  const Y=level(X,Z)-.017,H=tall*(.61+.56*Math.sin(t*7.9)**2)
  const dx=.79*H*Math.cos(t),dz=.79*H*Math.sin(t),u=.015*Math.sin(t),v=-.015*Math.cos(t)
  const root=[X-u,Y,Z-v],other=[X+u,Y,Z+v],m=[X+.26*dx,H*.7+Y,Z+.26*dz]
  const tint=[.347+.116*Math.cos(t*2),.43+.097*Math.sin(t),.127]
  const l=[m[0]-u*.61,m[1],m[2]-v*.61],r=[m[0]+u*.61,m[1],m[2]+v*.61]
  face([root,other,r,l],tint,15,[[0,0],[0,0],[.5,0],[.5,0]])
  face([l,r,[X+dx,Y+H,Z+dz]],tint,15,[[.5,0],[.5,0],[1,0]])
  if(!j&&H>.16)face([l,r,[X+.36*dx,Y+H*1.77,Z+.36*dz]],[.78,.612,.292],15,[[.5,0],[.5,0],[1,0]])
 }
}
// Weathered utility cabinet alongside the cable pole, panoramas 10 and 11.
const cabinetZ=-58.14
{
 const X=6.79,Z=cabinetZ,tin=rgbHex('97958b'),rust=rgbHex('74513b')
 box(X,.005,Z,.714,.193,1.086,cement)
 box(X,.173,Z,.552,1.643,.933,rust)
 box(X-.292,.202,Z,.065,1.566,.893,tin)
 for(const t of [-1,1]){
  const b=Z+t*.222
  box(X-.344,.243,b,.041,1.482,.426,rgbHex(t<0?'a7a399':'b5aa93'))
  for(let j=0;j<6;j++)box(X-.37,.368+.047*j,b,.026,.016,.281,rust)
  for(const y of [.353,1.459])roundPost(X-.375,b+t*.198,y,.018,.117,rust)
  box(X-.379,1.094,b-t*.153,.029,.153,.022,iron)
  for(let j=0;j<15;j++){
   const u=b+.177*Math.cos(j*2.56),h=.039+.087*Math.sin(j*4)**2
   face([[X-.366,.244,u-.017],[X-.366,.244,u+.012],[X-.366,.244+h,u]],rust)
  }
 }
 for(const s of [-1,1]){
  const a=X+s*.423
  face([[a,1.816,Z-.618],[a,1.816,Z+.618],[X,1.958,Z+.618],[X,1.958,Z-.618]],tin,3)
  for(const t of [-1,1]){
   const b=Z+t*.595
   face([[a,1.814,b],[X,1.954,b],[X,1.814,b]],tin)
  }
  box(a,1.772,Z,.038,.057,1.244,rust)
 }
 const warning=(u,y)=>[X-.382,y,Z+u]
 face([warning(-.35,1.27),warning(-.093,1.27),warning(-.22,1.511)],rgbHex('dbb439'))
 face([warning(-.218,1.45),warning(-.255,1.337),warning(-.206,1.36)],iron)
 face([warning(-.21,1.293),warning(-.184,1.393),warning(-.231,1.373)],iron)
 for(const [b,y,w,h] of [[.217,1.48,.21,.159],[.159,1.25,.148,.176],[-.16,.842,.151,.213]])box(X-.371,y,Z+b,.011,h,w,rgbHex('d1c6a9'))
 const P=6.65+.28*Math.sin(-58.92)
 for(let j=0;j<28;j++){
  const p=(i,t)=>[P-.163,4.74+(.512+t)*Math.sin(i*PI/14),-58.92+(.344+t)*Math.cos(i*PI/14)]
  face([p(j,0),p(j,.051),p(j+1,.051),p(j+1,0)],iron)
 }
 for(let j=0;j<4;j++)box(P-.143,1.09+j*.96,-58.88,.085,.043,.094,tin)
 for(let j=0;j<5;j++)box(8.044,.045,-59.69+j*1.98,.081,1.566,.061,rgbHex('183931'))
 box(P-.143,1.085,-58.88,.052,3.29,.061,iron)
 box(P-.083,1.11,-58.716,.242,.24,.084,rgbHex('beb4a3'))
 barriers.push([X-.26,Z-.48,X-.26,Z+.48],[X+.26,Z-.48,X+.26,Z+.48],[X-.26,Z-.48,X+.26,Z-.48],[X-.26,Z+.48,X+.26,Z+.48])
}

// The shop can be approached between the trees and the pallets.
for(let z=-129.84;z< -124.3;z+=.91){
 face([[-15.46,.045,z],[-15.46,.045,z+.9],[-3.13,.027,z+.9],[-3.13,.027,z]],[.44,.394,.349],11)
}
barriers.push([-14.04,-128.8,-12.95,-128.8],[-14.04,-125.94,-12.95,-125.94],[-14,-128.8,-14,-125.94])
barriers.push([-11,-19.84,-11,-10.07],[-10.4,-19.84,-11,-19.84],[-10.4,-10.07,-11,-10.07])
// Shop fascias map only the source sign, not an entire wall.
function fascia(x,z,w,y,L,R,u,v,U,V){
 face([[x,y,z+w/2],[x,y,z-w/2],[x,R,z-w/2],[x,L,z+w/2]],white,1,tex(u,v,U,V))
}
// Preserve a straight baseline on the tapering fascia.
for(let i=0;i<32;i++){
 const a=i/32,b=(i+1)/32
 const pt=(t,top)=>[-10.68,top?4.23-1.17*t:2.68,-11.90-6.64*t]
 face([pt(a,0),pt(b,0),pt(b,1),pt(a,1)],white,1,tex(5+729*a,518,5+729*b,695))
}
fascia(-10.94,-12.38,.93,1.7,2.64,2.64,753,519,897,662)
fascia(-13.851,-127.34,1.29,3.082,3.605,3.605,1679,770,1993,918)
// Nail the two boards onto fixed boards clear of the leaves.
box(-10.24, .763,61.98,.183,.801,2.041,rgbHex('684832'))
// Painted lake and tree line on the sheets in front of no.5.
fascia(-10.326,217.505,6.72,.085,1.524,1.524,1774,404,2032,511)
for(let z=214.18;z<220.9;z+=.129)box(-10.316,.064,z,.016,1.461,.009,rgbHex('344b50'))
fascia(-10.144,61.98,1.96,.79,1.52,1.52,340,723,832,890)
// The pale gravel pile and chipped apron between the tyre shop and 15D.
for(let i=0;i<18;i++){
 const toe=j=>[-7.42+1.12*Math.cos(j*PI/9),.012,-24.3+1.49*Math.sin(j*PI/9)]
 face([toe(i),toe(i+1),[-7.54,.72,-24.25]],[.32,.314,.3].map(v=>v+.038*Math.cos(i*13.4)),11)
}
for(let j=0;j<5;j++)box(-10.15,.011,-12.4-j*1.41,1.66,.038,1.39,[.48,.438,.388])
// Gate numbers and the two small wall plates across from each other.
for(let i=0;i<doors.length;i++){
 const [n,X,Z]=doors[i],s=Math.sign(X),g=gates.filter(o=>Math.sign(o.a)===s&&o.g!==-101.86&&o.g!==-117.37).sort((a,b)=>Math.abs(a.g-Z)-Math.abs(b.g-Z))[0]
 if(n!=='18'&&n!=='17'&&(!g||Math.abs(g.g-Z)>12||g.number))continue
 if(n!=='18'&&n!=='17')g.number=n
 if(['15А','16','13А','8','6','21','15Е','16Г','10','4'].includes(n))continue
 const a=n==='18'?11.21:n==='17'?-15.445:g.a-s*.15,b=n==='18'?-116.87:n==='17'?-106.34:g.g-s*.94
 const h=n==='18'?2.31:n==='17'?2.16:Math.min(1.46,g.h-.38),u=i%8*128,v=Math.floor(i/8)*48
 face([[a,h,b-.32*s],[a,h,b+.32*s],[a,h+.24,b+.32*s],[a,h+.24,b-.32*s]],white,1,tex(u+1,v+1,u+126,v+46))
}
// Group triangles once by distance along the street, then submit nearby sections only.
let bounds=[]
// Verge tufts grouped along the shoulders, with gaps at driveways.
for(let i=0;i<3800;i++){
 const b=-318+628*((i*.618034)%1),side=i%2?-1:1
 if(side>0&&Math.abs(b+143.46)<1.9||side>0&&Math.abs(b+109.44)<.81||side<0&&Math.abs(b+15.2)<4.4)continue
 if(garageList.some(([k,q,w])=>(k?-1:1)===side&&Math.abs(q-b)<w*.61)||gates.some(o=>Math.sign(o.a)===side&&Math.abs(o.g-b)<2.06)||Math.abs(b+74)<4||Math.abs(b-46)<4||side<0&&Math.abs(b+110)<11)continue
 if(portals.some(([k,q])=>side===(k?-1:1)&&Math.abs(b-q)<.74))continue
 const a=side*(side>0?6.28+.86*(1+Math.sin(i*3.88)):6.84+1.66*(1+Math.sin(i*2.17)))
 if(side<0&&(Math.abs(b+127.34)<3.05||b>301.32||Math.abs(b+298.26)<1.03))continue
 if(side<0&&b> -206&&b< -172)continue
 for(let j=0;j<9;j++){
  const t=i*.382+j*2.39,X=a+.179*Math.cos(t),B=b+.222*Math.sin(t),H=.074+.073*(1.+Math.cos(i*4.68+j))
  const d=.007+.004*Math.sin(t*7),dx=Math.sin(t),dz=Math.cos(t)
  face([[X-d*dx,-.02,B-d*dz],[X+d*dx,-.02,B+d*dz],[X+.098*dz,H,B-.093*dx]],[.293+.061*Math.cos(j),.384+.067*Math.cos(i),.114])
 }
}
// Recessed masonry and garage frontage at 22, no fence over the door.
barriers.push([8.31,-155.23,8.31,-140.89])
approach(0,-143.46,3.34,'brick')
// Offset square slabs extending across the footpath at 16G.
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const a=3.485+i*.609,b=-18.24+j*.583
 const c=.529+.079*Math.sin(i*1.43+j*7.53)
 box(a,-.059,b,.596,.179+.003*Math.cos(i*.51+j),.571,[c,c*.901,c*.776])
}
for(const z of [-155.23,-140.89])wall(8.1,z,8.86,z,1.62,metal)
// The cross streets use the same metre grid. Elevations behind the first row
// are silhouettes inferred from the limited approach views.
{
 const ash=rgbHex('807c72'),pale=rgbHex('dedccd'),red=rgbHex('9a3423'),yellow=rgbHex('e2a632')
 function across(x,z,width,y,H,col,m=4){
  face([[x-width/2,y,z],[x+width/2,y,z],[x+width/2,H,z],[x-width/2,H,z]],col,m)
 }
 function sign(x,z,w,y,h,u,v){
  face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],white,1,tex(v,290,u,319))
 }
 function road(x,z,w,d,y,col,m=11){
  face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],col,m)
 }
 function facade(x,z,s,w,h,d,paint,roof,type){
  const c=rgbHex(paint),r=rgbHex(roof)
  box(x,0,z+s*d/2,w,h,d,c)
  across(x,z-s*.01,w,.18,h,c,type==='barn'?9:7)
  const l=x-w*.5-.26,b=x+w*.5+.26,Z=z-s*.49,T=z+s*(d+.31)
  if(type==='flat'){
   box(x,h,z+s*d/2,w+.48,.19,d+.55,r)
  }else{
   const peak=h+(type==='barn'?3.74:type==='hip'?1.76:2.86)
   const profile=type==='barn'?[[l,h],[l+w*.19,peak-.98],[x,peak],[b-w*.19,peak-.98],[b,h]]:[[l,h],[x,peak],[b,h]]
   for(let j=1;j<profile.length;j++){
    const [a,A]=profile[j-1],[u,U]=profile[j]
    face([[a,A,Z],[u,U,Z],[u,U,T],[a,A,T]],r,3)
    for(let edge of [z,z+s*d])face([[a,h,edge],[u,h,edge],[u,U,edge],[a,A,edge]],c,9)
    face([[a,A,Z],[u,U,Z],[u,U-.13,Z],[a,A-.13,Z]],metal)
   }
   if(type!=='hip'){
    box(x,h+.22,z-s*.012,1.42,1.25,.027,pale)
    across(x,z-s*.031,1.23,h+.32,h+1.37,metal,10)
    box(x,h+.25,z-s*.041,.065,1.14,.02,pale)
   }
  }
  for(let j of [-1,0,1]){
   const X=x+j*w*.29
   if(!j){box(X,.02,z-s*.095,1.22,2.38,.22,metal);box(X,.12,z-s*.225,1.04,2.16,.061,r);box(X,.98,z-s*.28,.14,.065,.09,pale);continue}
   box(X,.83,z-s*.015,1.68,1.61,.025,pale)
   across(X,z-s*.033,1.48,.926,2.32,metal,10)
   box(X,.92,z-s*.041,.06,1.41,.022,pale)
   box(X,.81,z-s*.039,1.74,.033,.075,pale)
  }
  for(let a of [l+.31,b-.31])box(a,.02,z-s*.115,.105,h,.106,ash)
  box(x,.02,z-s*.4,1.71,.155,.86,ash)
 }
 // Michurina, the approach lane and the staggered housing around the junction.
 for(const spec of [
  [-9,-332,-1,9.3,3.22,11,'724536','713233','barn'],[9.7,-333,-1,9.45,3.32,12,'865a45','463636','barn'],
  [22,-336,-1,9.5,3.34,11,'a47355','733d33','gable'],[37,-332,-1,11,3.14,9,'684230','65443d','barn'],
  [55,-334,-1,9.8,3.75,9,'936755','31443e','gable'],[-24,-334,-1,11,3.54,10,'815641','6f3334','gable'],
  [-42,-337,-1,10.36,3.16,11,'ac8452','386e5b','gable'],
  [48,-317,1,11,3.3,12,'866652','305647','gable'],
  [-32,-316,1,11,4.76,9,'a5947b','4a7855','gable'],
  [-52,-318,1,10,3.6,10,'604331','81614a','barn'],[-8.8,-360,-1,9.8,3.4,8,'864c32','595148','gable'],
  [8.4,-358,-1,10.1,3.5,10,'c8ac85','514535','barn'],[0,-382,-1,13,4.6,12,'94624b','5b5744','gable'],
  [48,-82,-1,12,3.22,10,'865e42','712d36','gable'],[55,-66,1,10,3.4,9,'846447','52555e','barn'],
  [-49,-83,-1,11,3.1,12,'b8aa87','4c6651','gable'],[-53,-66,1,9,3.32,11,'8a6743','5c4034','gable'],
  [49,38,-1,10.5,3.72,10,'715241','574438','barn'],[56,56,1,12,3.1,10,'a87c59','8b3a36','gable'],
  [-52,37,-1,11,3.66,9,'695341','687774','gable'],[-49,56,1,10.32,3.4,9,'904b36','6a4940','barn']
 ])facade(...spec)

 for(const [a,b,z,h,clr] of [[-60,-3.9,-330,1.85,'532622'],[3.8,59,-330,1.9,'492d29'],[17,59,-319,1.81,'305648'],[-63,-22,-319,2,'867252'],[10,46,41.8,1.82,'572733'],[10,43,50.34,1.73,'3355a4'],[10,47,-78.38,1.57,'503626'],[-51,-10,-78.5,1.67,'662525'],[-45,-10,-69.4,1.8,'3f4938']]){
  across((a+b)/2,z,b-a,0,h,rgbHex(clr),9)
  for(let X=a;X<b;X+=3.28)box(X,0,z,.124,h+.07,.142,metal)
 }
 for(let s of [-1,1])wall(s*4,-330,s*4,-377,1.74,rgbHex(s>0?'56342c':'45292b'))
 for(const [x,z] of [[-22,-371],[-54,-355],[52,-368]]){
  for(const t of [-1,1]){
   const X=y=>x+t*(2.15-y*.086)
   for(let j=0;j<8;j++){
    const y=j*2
    face([[X(y),y,z],[X(y)+.11,y,z],[X(y+2)+.11,y+2,z],[X(y+2),y+2,z]],metal)
    face([[X(y),y,z],[X(y),y+.066,z],[2*x-X(y+2),y+2.07,z],[2*x-X(y+2),y+2,z]],metal)
   }
  }
  for(let y of [12,14,16])box(x,y,z,8-(y-12)*.78,.138,.26,metal)
 }
 // Yangel arterial and crossings. All paint is fixed to the asphalt.
 const paint=[.84,.832,.76]
 for(let x=-144;x<145;x+=6){
  if(Math.abs(x)<12||Math.abs(x+19.42)<5.05)continue
  for(let t of [-1,1]){
   road(x,326+t*.125,6,.092,.057,paint)
   road(x,326+t*3.59,2.55,.113,.057,paint)
  }
 }
 for(let i=0;i<15;i++)road(-19.42,319.66+i*.9,4.05,.44,.062,paint)
 for(const x of [-17.42,10.3]){
  for(const z of [317.66,334.32]){
   roundPost(x,z,0,.053,3.53,ash);posts.push([x,z])
   box(x,2.52,z,.078,.92,.92,yellow)
   for(const t of [-1,1]){
    let a=x+t*.047
    blade(a,z-.39,z+.39,2.59,3.37,[.07,.25,.54])
    face([[a+t*.006,2.66,z-.329],[a+t*.006,2.66,z+.329],[a+t*.006,3.31,z]],pale)
    box(a+t*.013,2.9,z,.018,.172,.07,metal)
    for(let u of [-1,1])face([[a+t*.02,2.92,z],[a+t*.02,2.71,z+u*.145],[a+t*.02,2.71,z+u*.078]],metal)
    box(a+t*.017,3.086,z,.02,.062,.059,metal)
   }
  }
 }
 for(const s of [-1,1]){
  road(s*75,316.98,120,2.95,.069,[.52,.49,.43])
  road(s*66,335.19,132,2.91,.068,[.55,.51,.45])
  for(let x=14;x<140;x+=4){
   box(s*x,.011,333.78,3.98,.11,.14,cement);box(s*x,.011,318.55,3.98,.11,.14,cement)
  }
 }
 // Red and yellow shop, turquoise kiosk and stop shelter opposite Yunosti.
 box(-12,0,342.11,10.15,3.37,6.55,rgbHex('923420'))
 const rows=[0,.66,1.13,2.37,2.84,3.34]
 for(let j=0;j<5;j++){
  const tile=i=>j===2?rgbHex('e5b335'):j===0?red:j===1?rgbHex('d45622'):(i+j)%2?red:rgbHex('cc481d')
  for(let i=0;i<24;i++)box(-17.075+(i+.5)*10.15/24,rows[j],338.78,.417,rows[j+1]-rows[j]-.006,.152,tile(i))
  for(let i=0;i<16;i++)for(let t of [-1,1])box(-12+t*5.113,rows[j],338.73+(i+.5)*.416,.105,rows[j+1]-rows[j]-.006,.411,tile(i))
 }
 box(-12,3.346,342,10.38,.816,6.96,pale)
 face([[-17.13,3.36,338.494],[-6.87,3.36,338.494],[-6.87,4.146,338.494],[-17.13,4.146,338.494]],white,1,tex(2006,627,1044,741))
 for(const t of [-1,1]){
  const X=-12+t*5.204
  face([[X,3.36,338.54],[X,3.36,345.46],[X,4.146,345.46],[X,4.146,338.54]],white,1,tex(t>0?1650:1044,767,t>0?1044:1650,883))
  box(X,.04,338.67,.074,3.34,.073,yellow)
 }
 for(let x of [-12.13,-8.81]){
  box(x,.8,338.59,1.072,1.711,.22,pale)
  across(x,338.46,.824,.948,2.37,metal,10)
  box(x,2.476,338.46,1.2,.157,.337,pale)
  box(x,.764,338.45,1.19,.085,.38,pale)
 }
 const D=-10.474
 box(D,.042,338.03,2.04,.135,1.69,ash)
 box(D,.179,338.67,1.74,2.41,.138,metal)
 for(const t of [-1,1]){
  const X=D+t*.933
  for(const z of [337.362,338.55])box(X,.164,z,.092,2.48,.104,pale)
  face([[X,.236,338.56],[X,.236,337.374],[X,2.57,337.374],[X,2.57,338.56]],metal,10)
  for(const y of [.18,1.05,2.544])box(X,y,337.956,.096,.07,1.193,pale)
  across(D+t*.453,337.364,.868,.237,2.57,metal,10)
 }
 for(let y of [.18,.87,2.24,2.55])box(D,y,337.306,1.89,.077,.089,pale)
 box(D,.191,337.283,.078,2.42,.09,pale)
 box(D+.138,1.02,337.212,.049,.428,.071,metal)
 box(D,2.627,337.929,2.16,.172,1.69,pale)
 box(D,2.84,338.04,2.63,.092,1.928,yellow)
 for(const x of [-16.74,-8.14])box(x,2.764,338.41,.231,.211,.32,pale)
 facade(.6,346,1,17.4,6.69,11,'dcc893','884930','gable')
 for(let j=-5;j<=5;j++){
  box(.6+j*1.16,3.69,345.92,1.16,2.52,.17,pale)
  across(.6+j*1.16,345.82,1.05,3.82,6.08,metal,10)
  box(.6+j*1.16,5.4,345.79,1.08,.08,.08,pale)
 }
 box(1.1,3.17,342.76,13.4,.32,6.9,ash)
 box(-2.87,.02,341.6,4.68,3.22,4.26,pale)
 for(let x=-.22;x<7.8;x+=1.48)box(x,.02,339.48,.117,3.21,.122,metal)
 for(let x=-27;x<31;x+=.21)box(x,.03,346.23,.043,2.18,.053,iron)
 for(let y of [.36,1.92])box(2,y,346.23,58,.077,.07,iron)
 facade(17.2,339.7,1,8.48,3.1,7.36,'71b4bf','255668','flat')
 for(let a of [13.16,21.21])box(a,0,339.59,.22,3.17,.23,pale)
 face([[15.7,2.47,339.46],[18.7,2.47,339.46],[18.7,3.06,339.46],[15.7,3.06,339.46]],white,1,tex(1639,382,1323,468))
 facade(-24,315.12,-1,8.35,3.14,8,'d4c8a9','34557b','flat')
 facade(43,314,-1,10.5,4.7,11,'c1a47a','41382c','gable')
 // Telecentre stops on Yangel. Coordinates u and v run rightwards and into the shelter.
 function shelter(X,Z,s,wide){
  const paint=rgbHex('317880'),rim=rgbHex('29626a'),legs=rgbHex('264248'),zinc=rgbHex('8d9288')
  const B=(u,y,v,w,h,d,c)=>box(X-s*u,y,Z+s*v,w,h,d,c)
  function poster(u,v,w,y,h,l,t,r,b){
   const P=(i,j)=>[X-s*(u+i*w),y+j*h,Z+s*v]
   face([P(-.5,0),P(.5,0),P(.5,1),P(-.5,1)],white,1,tex(l,t,r,b))
  }
  B(0,.01,0,6.09,.097,3.01,ash)
  for(const u of [-2.27,.39,2.27]){
   for(const v of [-.79,.89]){
    if(u===2.27&&v<0&&!wide)continue
    B(u,.074,v,.075,2.47,.075,paint)
    B(u,.109,v,.132,.179,.132,legs)
   }
  }
  for(let i=0;i<36;i++){
   const u=-2.21+i*.126
   B(u,.49,.904,.125,1.93,.032,i%2?paint:rim)
   B(u,.49,.877,.02,1.93,.049,paint)
  }
  for(let i=0;i<14;i++)B(-2.27,.49,-.743+i*.122,.043,1.92,.124,i%2?rim:paint)
  for(const y of [.48,.91,2.33,2.444]){
   B(0,y,.843,4.59,.061,.071,rim)
   B(-2.23,y,.066,.059,.061,1.75,paint)
  }
  for(let i=0;i<40;i++){
   const u=-2.63+i*.134
   B(u,2.51+(i%2)*.036,0,.137,.049,2.34,zinc)
  }
  for(const v of [-.84,.85])B(0,2.398,v,5.08,.111,.099,legs)
  for(let i=-2;i<=2;i++)B(i,2.433,0,.082,.084,2.28,rim)
  for(const u of [-1.97,-.8,.5,1.83]){
   B(u,.101,.462,.056,.412,.062,legs)
   B(u,.435,.462,.072,.062,.547,legs)
  }
  for(let i=0;i<4;i++)B(-.055,.491,.261+.113*i,4.31,.048,.104,i%2?rgbHex('786049'):rgbHex('846749'))
  for(let i=0;i<2;i++)B(-.055,.76+.12*i,.76,4.31,.098,.054,paint)
  B(-1.6,1.15,.758,.817,1.015,.095,legs)
  poster(-1.6,.702,.8,1.166,.989,1323,486,1431,602)
  poster(.204,.788,1.84,1.18,.921,1450,493,1641,599)
  B(1.778,1.05,-.744,.717,1.202,.074,zinc)
  poster(1.778,-.793,.674,1.088,1.126,1656,393,1758,594)
  B(-.945,2.173,-.877,1.43,.321,.083,legs)
  poster(-.945,-.926,1.403,2.185,.301,1043,925,1457,1015)
  B(.44,2.341,-1.018,.619,.836,.076,rgbHex('22599b'))
  poster(.44,-1.069,.597,2.353,.812,1482,919,1552,1016)
  B(0,2.389,0,1.29,.082,.248,legs)
  const L=(x,z)=>[X+x,2.381,Z+z]
  face([L(-.61,-.094),L(.61,-.094),L(.61,.094),L(-.61,.094)],white,13)
  // Waste basket on two pivot brackets at the kerb.
  for(const t of [-1,1])B(.894+t*.218,.093,-1.243,.031,.525,.035,rim)
  for(let i=0;i<9;i++)B(.894,.21+.045*i,-1.243,.312+.009*i,.046,.312+.009*i,i%2?paint:rim)
  B(.894,.618,-1.243,.344,.008,.342,legs)
  barriers.push([X-2.27,Z+s*.25,X+2.27,Z+s*.25],[X+s*2.27,Z-s*.79,X+s*2.27,Z+s*.89])
  posts.push([X-s*.39,Z-s*.79],[X-s*.894,Z-s*1.243])
  if(wide)posts.push([X-s*2.27,Z-s*.79])
 }
 shelter(7.21,337.27,1,true)
 shelter(34.85,316.76,-1,false)
 // Closed gate and slim vertical fence behind the stop. Leave the shelter entrance clear.
 for(let x=-.45;x<13.02;x+=.143)box(x,.056,341.57,.026,1.99,.031,iron)
 for(let y of [.17,1.72,2.023])box(6.23,y,341.57,13.43,.044,.052,iron)
 for(let i=0;i<6;i++)box(-.45+i*2.674,.01,341.57,.093,2.17,.094,iron)
 box(-2.87,.17,339.423,4.66,2.97,.062,rgbHex('dad7cf'))
 box(-2.87,3.15,341.61,4.87,.129,4.59,zinc)
 box(-1.4,.11,339.37,.996,2.289,.085,rgbHex('928e88'))
 box(-1.4,.148,339.32,.904,2.19,.04,pale)
 box(-1.741,1.13,339.26,.15,.046,.078,metal)
 for(let j=0;j<7;j++)box(-4.38,2.08+j*.068,339.373,.703,.039,.096,ash)
 for(const [x,z,w,h] of [[-114,309,20,29],[-143,345,24,32],[77,368,27,17],[118,306,25,24],[-4,376,28,8]]){
  box(x,0,z,w,h,13,[.68,.64,.59])
  for(const t of [-1,1])for(let y=1.6;y<h-1;y+=2.87){
   for(let j=-w/2+1.8;j<w*.5-1;j+=3.14)across(x+j,z+t*6.53,1.69,y,y+1.5,[.24,.31,.36],10)
   blade(x-t*(w*.5+.01),z-3,z+2,y,y+1.46,metal,10)
  }
 }
 // Far bends and vegetation break up the horizon beyond the mapped blocks.
 for(const s of [-1,1])for(const axis of [-325,-74,46]){
  if(axis===46&&s<0)continue
  for(let j=0;j<4;j++){
   const x=s*(71+j*18),side=j%2?1:-1,z=axis+side*(7.6+j*.68)
   facade(x,z,side,9.12+j*.89,3.37+.24*j,9.82,['ad734f','967354','734b3e','c8b38f'][j],['6b4d42','506654','4c5453','7a3d3c'][j],j%2?'gable':'barn')
   across(x,axis+side*5,17,.03,1.52,[.29,.223,.181],9)
  }
  for(const dist of [19,39,62,85,110]){
   const X=s*dist,Z=axis+(s>0?3.96:-4.7)
   box(X,-.09,Z,.175,7.26,.178,ash)
   box(X,6.6,Z,.12,.086,1.58,metal)
   for(let dz of [-.54,0,.54]){
    let edge=dist===19?8:dist-20
    const at=(t,h)=>[s*(edge+(dist-edge)*t),6.79-t*(1-t)*2.22+h,Z+dz]
    for(let i=0;i<9;i++)face([at(i/9,0),at((i+1)/9,0),at((i+1)/9,.033),at(i/9,.033)],metal)
   }
  }
 }
 for(const t of [-1,1])for(const z of [-337,-347,-363]){
  const X=t*4.05
  box(X,-.04,z,.134,6.32,.154,cement)
  for(const Y of [5.67,6.14])blade(X,z,z+14,Y,Y+.029,metal)
 }
 for(const side of [-1,1])for(const j of [0,1]){
  if(j&&side<0)continue
  const z=j?46:-74
  for(let i=0;i<26;i++){
   const X=side*(i<9?12+i*4.54:127+9*Math.sin(i)),Z=z+(i<9?(i%2?1:-1)*(5.44+.39*Math.cos(i)):21*Math.sin(i*4.13))
   const h=i<9?2.36+1.6*Math.cos(i*2.7):8+3*Math.sin(i*3.18)
   if(h>4)box(X,0,Z,.142,h*.68,.14,metal)
   for(let n=0;n<10;n++){
    const u=X+.16*h*Math.sin(i+n),v=Z+.17*h*Math.cos(i-n),r=h*.346,dx=r*Math.sin(n),dz=r*Math.cos(n),y=h*(.41+n*.044)
    face([[u-dx,y-r,v-dz],[u+dx,y-r,v+dz],[u+dx,y+r,v+dz],[u-dx,y+r,v-dz]],[i%2,.89+.12*Math.cos(n+i),0],6,tex(0,1,1,0))
   }
  }
 }
 for(const [x,z,h] of [[6,-331,6.2],[11,-329.6,4.52],[-5.7,-348,7.4],[5.3,-353,5.9],[-14,-329,3.25],[23,-329,5.9],[5,-372,7.4],[-23,-329,4.6],[7,-340,5.3],[10,-318.2,3.74]]){
  box(x,0,z,.17,h*.72,.17,metal)
  for(let i=0;i<18;i++){
   const a=x+h*.2*Math.cos(i*4.23),b=z+h*.21*Math.sin(i*3.66),y=h*(.39+i*.027),r=h*.29,u=r*Math.cos(i*4.72),v=r*Math.sin(i*4.72)
   face([[a-u,y-r,b-v],[a+u,y-r,b+v],[a+u,y+r,b+v],[a-u,y+r,b-v]],[i%2,.81+.18*Math.cos(i),0],6,tex(0,1,1,0))
  }
 }
 for(let i=0;i<83;i++){
  const x=-76+(i*17.23)%151,z=348+18*Math.sin(i*.47)**2,h=7+6*Math.cos(i*1.73)**2
  box(x,0,z,.24,h*.63,.24,metal)
  for(let j=0;j<9;j++){
   const X=x+1.8*Math.sin(i+j),Z=z+1.79*Math.cos(i+j),r=2.53+j*.17,d=r*Math.cos(j),e=r*Math.sin(j),y=h*(.51+j*.055)
   face([[X-d,y-r,Z-e],[X+d,y-r,Z+e],[X+d,y+r,Z+e],[X-d,y+r,Z-e]],[1,.81+.13*Math.cos(j+i),0],6,tex(0,1,1,0))
  }
 }
 for(let i=0;i<11;i++){
  const X=-99+i*19
  box(X,-.1,334.19,.175,8.1,.175,ash)
  box(X,7.79,332.77,.11,.124,3.02,metal)
  luminaire(X,7.64,331.1)
  if(i<10)for(let Z of [322,324,328,330])face([[X,6,Z],[X+19,6,Z],[X+19,6.026,Z],[X,6.026,Z]],metal)
 }
}

// Sign boards and the shop awning at the Yangel end.
fascia(7.965,313.31,4.35,.67,2.02,2.02,384,439,6,507)
for(let z of [311.25,315.37])box(8.012,.03,z,.085,2.04,.086,metal)
for(let i=0;i<6;i++){
 const b=301.58+i*1.36
 face([[-12.48,.048,b],[-12.48,.048,b+1.349],[-3.14,.033,b+1.349],[-3.14,.033,b]],[.483+.017*Math.cos(i),.429,.378],11)
}
// Two distinct roof signs meeting at the hip. The door faces the junction.
function endBoard(x,z,w,y,h,u,v,U,V){
 face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],white,1,tex(u,v,U,V))
}
box(-11.795,3.32,308.7,.126,.794,1.73,rgbHex('52344c'))
box(-12.61,3.32,309.547,1.758,.794,.126,rgbHex('52344c'))
fascia(-11.721,308.7,1.702,3.33,4.107,4.107,1363,15,1655,149)
endBoard(-12.61,309.621,1.74,3.33,.777,1043,15,1335,149)
for(let t of [0,1.5]){
 box(-11.83,3.04,309.42-t,.068,.37,.067,metal)
 box(-11.83-t,3.04,309.45,.068,.37,.067,metal)
}
box(-12.238,2.52,307.19,.25,.503,1.24,rgbHex('653647'))
fascia(-12.106,307.19,1.22,2.53,3.015,3.015,1483,183,1699,305)
box(-13.93,2.59,309.35,1.98,.439,.252,iron)
endBoard(-13.93,309.49,1.97,2.594,.43,1043,183,1448,281)
box(-12.314,.066,304.752,.113,2.96,3.42,rgbHex('745349'))
fascia(-12.245,304.752,3.399,.093,3.01,3.01,845,693,1019,841)
fascia(-11.248,302.29,1.32,2.48,3.076,3.076,844,851,945,896)
box(-11.33,2.45,302.29,.13,.631,1.38,[.35,.38,.45])
box(-11.688,.063,301.21,.163,2.77,.853,rgbHex('a47686'))
fascia(-11.595,301.21,.838,.081,2.824,2.824,1823,15,2013,365)
endBoard(-11.014,301.61,1.18,.065,1.381,1043,355,1283,591)
box(-11.014,.016,301.55,1.19,1.44,.101,metal)
face([[-18.72,.046,309.25],[-11.4,.046,309.25],[-10.21,.036,316.72],[-18.72,.036,316.72]],[.443,.39,.33],11)
// Service pipes and planter below the side-wall condensers.
for(let x of [-18.16,-17.87,-17.56]){
 box(x,.02,309.38,.064,1.11,.082,rgbHex('806148'))
 box(x,1.08,309.52,.092,.071,.48,metal)
}
for(let j=0;j<4;j++)box(-16.43,.052+j*.106,309.81,1.81,.094,.502,rgbHex(j%2?'695142':'806145'))
for(let i=0;i<18;i++){
 const x=-17.22+i*.092
 box(x,.443,310.01,.028,.098+.066*Math.sin(i),.027,rgbHex('365429'))
}
barriers.push([-17.4,310.08,-15.52,310.08])
// One recessed bulb per entrance, with the lamp under the canopy.
for(const [x,y,z] of [[-15.13,2.937,-127.34],[-12.21,2.946,308.94],[-10.47,2.611,337.74]]){
 box(x,y,z,.32,.068,.216,iron)
 face([[x-.132,y-.004,z-.075],[x+.132,y-.004,z-.075],[x+.132,y-.004,z+.075],[x-.132,y-.004,z+.075]],white,13)
}
for(const gate of gates)gateLeaf(gate)
// Drift in a world-space cell, wrapped outside the visible radius.
for(let i=1;i<=1280;i++){
 const at=[32*((i*.75487766)%1),12*((i*.438447187)%1),32*((i*.56984029)%1)]
 const tint=[(i*.618034)%1,(i*.31347)%1,(i*.7712)%1]
 face([at,at,at,at],tint,14,tex(-1,-1,1,1))
}
G.bindBuffer(G.ARRAY_BUFFER,buffer)
G.bufferData(G.ARRAY_BUFFER,total*4,G.STATIC_DRAW)
const surfaceGrid=collisionGrid(total/9)
let cursor=0
for(const [k,parts] of chunks){
 const first=cursor
 for(const {arr,n} of parts){
  G.bufferSubData(G.ARRAY_BUFFER,cursor*4,arr.subarray(0,n))
  surfaceGrid.add(arr,n)
  cursor+=n
 }
 bounds.push([k,first/9,(cursor-first)/9])
}
chunks.clear()
function streetFree(A,B){
 if(B>314.08&&B<314.85&&A>8&&A<37.13)return false
 const stopZone=(B>334&&B<338.97&&A>3.64&&A<10.77)||(B>315.21&&B<318.11&&A>31.37&&A<38.31)
 const storefronts=stopZone||(B>334&&B<336.86&&A> -17.5&&A< -6.5)||(B>301.65&&B<317.4&&A> -10.84&&A< -3)||(B>309.79&&B<317.4&&A> -19.33&&A< -9)
 const junction=storefronts||(Math.abs(B+325)<3.87&&Math.abs(A)<46)||(Math.abs(B-326)<9.15&&Math.abs(A)<49)||(Math.abs(A)<37&&Math.min(Math.abs(B+74),A<0?500:Math.abs(B-46))<3.51)||(B< -325&&B> -353&&Math.abs(A)<3.55)
 if(!junction&&(B< -325||B>326||A< (B> -19.84&&B< -10.07?-10.62:(B< -108.36&&B> -129.92)?-15.15:-10.13)||A>7.83||footprint(A,B)))return false
 if(B>301.65&&B<309.79&&A< -10.86&&A> -19.3)return false
 if(A< -8.84&&Math.abs(B+298.26)<1.27)return false
 if(posts.some(([a,b])=>Math.hypot(a-A,b-B)<.39))return false
 if(gates.some(o=>Math.abs(A-o.a)<.34&&Math.abs(B-o.g)<o.w/2+.025))return false
 return !barriers.some(([a,b,u,v])=>{
  const dx=u-a,dz=v-b,t=clamp(((A-a)*dx+(B-b)*dz)/(dx*dx+dz*dz||1),0,1)
  return (a+dx*t-A)**2+(b+dz*t-B)**2<.34**2
 })
}
function toggleMode(){
 tools3D.stop()
 if(yard){
  raised=!raised;overhead.hidden=raised;$('source').hidden=raised
  $('mode').textContent=raised?'Спутник':'Дворы 3D'
  $('label').textContent=raised?'БРАТСК / ДВОРЫ 3D':'БРАТСК / СПУТНИК'
  dirty=true;return
 }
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
uniform vec2 climate;
vec2 sunSlope(){return climate.y==4.?vec2(2.46,1.52):climate.y==1.?vec2(.84,4.52):climate.y==3.?vec2(.74,-3.3):vec2(1.34,.88);}
out vec2 st;
out float k;
void main(){
 st=uv;k=kind;
 vec2 ground=pos.xz+pos.y*sunSlope()-vec2(0.,centerZ);
 gl_Position=vec4(ground/56.,1.-pos.y*.125,1.);
}`,`
in vec2 st;
in float k;
uniform vec2 climate;
void main(){
 if(k>13.5 || k<.5 || (k>4.5 && k<5.5))discard;
 if(k>5.5 && k<6.5 && length(st-.5)>(climate.x==2.?.185:.363))discard;
}`)
const shadowSide=G.getParameter(G.MAX_TEXTURE_SIZE)>=4096?4096:2048
const sunDepth=G.createTexture(),sunFbo=G.createFramebuffer()
G.bindTexture(G.TEXTURE_2D,sunDepth)
G.texStorage2D(G.TEXTURE_2D,1,G.DEPTH_COMPONENT24,shadowSide,shadowSide)
for(const name of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,name,G.LINEAR)
G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_MODE,G.COMPARE_REF_TO_TEXTURE)
G.texParameteri(G.TEXTURE_2D,G.TEXTURE_COMPARE_FUNC,G.LEQUAL)
G.bindFramebuffer(G.FRAMEBUFFER,sunFbo)
G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,sunDepth,0)
G.drawBuffers([G.NONE]);G.readBuffer(G.NONE)
G.bindFramebuffer(G.FRAMEBUFFER,null)
let sunZ=Infinity,sunHour=-1,sunSeason=-1
function updateLighting(){
 const target=Math.round(z/8)*8
 if(sunZ===target&&hour===sunHour&&season===sunSeason)return
 sunSeason=season
 sunHour=hour
 sunZ=target
 G.bindFramebuffer(G.FRAMEBUFFER,sunFbo);G.viewport(0,0,shadowSide,shadowSide)
 G.clear(G.DEPTH_BUFFER_BIT);G.enable(G.DEPTH_TEST)
 G.useProgram(sunlight);G.uniform2f(uniform(sunlight,"climate"),season,hour);G.uniform1f(uniform(sunlight,'centerZ'),sunZ)
 G.bindVertexArray(vao)
 for(const [k,start,count] of bounds)if((k===998&&sunZ>292)||Math.abs(k*32+16-sunZ)<(hour===1?143:121))G.drawArrays(G.TRIANGLES,start,count)
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.viewport(0,0,canvas.width,canvas.height)
}

function walkingHeight(a,b){
 let y=level(a,b)
 for(const [x,z] of [[7.21,337.27],[34.85,316.76]]){
  const q=Math.min(3.045-Math.abs(a-x),1.505-Math.abs(b-z))
  y+=Math.max(0,.107-y)*smooth((q+.15)/.36)
 }
 if(a>3.1&&a<8.19&&b> -18.7&&b< -13.46)y+=Math.max(0,.12-y)*smooth(Math.min(a-3.1,8.19-a,b+18.7,-13.46-b)/.45)
 if(a>4.18&&a<6.14&&Math.abs(b+109.5)<1.9)y+=Math.max(0,.08-y)*smooth(Math.min(a-4.18,6.14-a,1.9-Math.abs(b+109.5))/.38)
 if(a>6.36&&Math.abs(b+109.44)<.81)y+=Math.max(0,.056+.087*(a-6.36)-y)*smooth((.81-Math.abs(b+109.44))/.4)*smooth((a-6.36)/.39)
 return y
}
// Colour and depth stay in linear screen coordinates until the final pass.
const finish=program(`
out vec2 uv;
void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`,`
in vec2 uv;
out vec4 color;
uniform sampler2D frameTex;
uniform highp sampler2D depthTex;
uniform vec2 climate;
float rangeAt(vec2 q){
 return .04/max(.00005,1.00005-texture(depthTex,q).r);
}
float luma(vec3 x){return dot(x,vec3(.25,.65,.1));}
void main(){
 vec2 res=vec2(textureSize(frameTex,0)),px=1./res;
 vec3 c=textureLod(frameTex,uv,0.).rgb;
 float d=rangeAt(uv);
 vec3 a=textureLod(frameTex,uv-px*.55,0.).rgb,b=textureLod(frameTex,uv+px*.55,0.).rgb;
 vec3 e=textureLod(frameTex,uv+px*vec2(-.55,.55),0.).rgb,f=textureLod(frameTex,uv+px*vec2(.55,-.55),0.).rgb;
 float edge=abs(luma(a-b))+abs(luma(e-f));
 c=mix(c,(a+b+e+f)*.25,.67*smoothstep(.096,.42,edge));
 float shade=0.;
 if(d<48.){
  float radius=clamp(res.y*.225/d,2.,51.);
  // Opposed samples cancel the slope of flat walls and roads.
  for(int i=0;i<9;i++){
   float t=float(i)*2.39996;
   vec2 r=vec2(cos(t),sin(t))*radius*(.105+float(i)*.113)*px;
   float x=d-rangeAt(uv+r),y=d-rangeAt(uv-r);
   float limit=.035+d*.003;
   shade+=max(0.,smoothstep(.012,limit+.045,x+y))*(1.-smoothstep(.25,.87,max(abs(x),abs(y))));
  }
 }
 c*=1.-.044*shade*(1.-smoothstep(23.,48.,d));
 bool night=climate.y==2.,sunset=climate.y==1.;
 vec3 halo=vec3(0.);
 for(int i=0;i<4;i++){
  vec3 sampleColor=textureLod(frameTex,uv,2.+float(i)).rgb;
  halo+=sampleColor*smoothstep(night?.187:.62,night?.56:.947,max(sampleColor.r,sampleColor.g));
 }
 c+=halo*(night?.124:sunset?.046:.029)*(1.-c*.61);
 float y=luma(c);
 c=mix(vec3(y),c,night?1.04:sunset?1.043:.94);
 if(climate.y==4.){
  c+=vec3(.023,.011,.002)*(1.-smoothstep(.141,.643,y));
  c+=vec3(.014,.007,.002)*smoothstep(.41,.83,y);
 }
 c+=vec3(.007,.017,.031)*(1.-smoothstep(.056,.36,y));
 c+=.128*c*(1.-c)*(2.*c-.83);
 vec2 p=uv*2.-1.;
 c*=1.018-.118*smoothstep(.36,1.89,dot(p,p));
 color=vec4(c,1.);
}`)
function offscreen(previous,w,h){
 if(previous&&previous.w===w&&previous.h===h)return previous
 if(previous){
  G.deleteTexture(previous.rgb);G.deleteTexture(previous.depth)
  G.deleteFramebuffer(previous.target)
 }
 const target=G.createFramebuffer()
 G.bindFramebuffer(G.FRAMEBUFFER,target)
 function attachment(isDepth){
  const t=G.createTexture()
  G.bindTexture(G.TEXTURE_2D,t)
  G.texStorage2D(G.TEXTURE_2D,isDepth?1:1+Math.floor(Math.log2(Math.max(w,h))),isDepth?G.DEPTH_COMPONENT24:G.RGBA8,w,h)
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,isDepth?G.NEAREST:G.LINEAR_MIPMAP_LINEAR)
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,isDepth?G.NEAREST:G.LINEAR)
  for(const name of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,name,G.CLAMP_TO_EDGE)
  G.framebufferTexture2D(G.FRAMEBUFFER,isDepth?G.DEPTH_ATTACHMENT:G.COLOR_ATTACHMENT0,G.TEXTURE_2D,t,0)
  return t
 }
 const rgb=attachment(false),depth=attachment(true)
 return {w,h,target,rgb,depth}
}
let mainView,waterView,breezeTime=0

function streetDraw(){
 if(!atlas)return
 updateLighting()
 pitch=clamp(pitch,-1.25,1.25)
 const viewPitch=raised?elevation:pitch
 const ratio=canvas.width/canvas.height,sy=zoom*Math.max(1.58,ratio*1.056)
 const W=canvas.width,H=canvas.height
 if(!W||!H)return
 mainView=offscreen(mainView,W,H)
 const wet=season===3&&!raised
 if(wet)waterView=offscreen(waterView,Math.ceil(W*.5),Math.ceil(H*.5))
 G.clearColor(.71,.79,.85,1)
 G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.useProgram(scene);G.bindVertexArray(vao)
 bind(0,atlas);bind(1,aerial3);bind(2,asphalt);bind(3,shadows);bind(4,sunDepth)
 G.uniform2f(sceneLoc("climate"),season,hour);G.uniform1i(sceneLoc("sun"),4);G.uniform1f(sceneLoc("centerZ"),sunZ)
 G.uniform1i(sceneLoc("asphalt"),2);G.uniform1i(sceneLoc("shadows"),3)
 G.uniform1i(sceneLoc('photos'),0);G.uniform1i(sceneLoc('sat'),1)
 G.uniform1f(sceneLoc('breeze'),breezeTime)
 G.uniform2f(sceneLoc('resolution'),W,H)
 G.uniform1i(sceneLoc('reflection'),5)
 G.uniform2f(sceneLoc('lens'),sy/ratio,sy)
 const height=raised?flightHeight:1.69+walkingHeight(x,z)
 function renderTo(view,mirror){
  G.bindFramebuffer(G.FRAMEBUFFER,view.target)
  G.viewport(0,0,view.w,view.h)
  G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
  bind(5,mirror||!wet?atlas:waterView.rgb)
  G.uniform1i(sceneLoc('mirrored'),mirror?1:0)
  G.uniform3f(sceneLoc('eye'),x,mirror?-height:height,z)
  G.uniform4f(sceneLoc('rot'),Math.cos(yaw),Math.sin(yaw),Math.cos(viewPitch),Math.sin(mirror?-viewPitch:viewPitch))
  for(const [k,start,count] of bounds){
   if(k>=10||Math.abs(k*32+16-z)<(mirror?138:306))G.drawArrays(G.TRIANGLES,start,count)
  }
  if(!mirror){
   const F=[Math.cos(yaw)*Math.cos(viewPitch),Math.sin(viewPitch),Math.sin(yaw)*Math.cos(viewPitch)]
   const R=[-Math.sin(yaw),0,Math.cos(yaw)]
   const U=[-Math.cos(yaw)*Math.sin(viewPitch),Math.cos(viewPitch),-Math.sin(yaw)*Math.sin(viewPitch)]
   tools3D.draw([x,height,z],F,R,U,sy/ratio,sy)
  }
  G.bindFramebuffer(G.FRAMEBUFFER,null)
  bind(5,view.rgb);G.generateMipmap(G.TEXTURE_2D)
 }
 if(wet)renderTo(waterView,true)
 renderTo(mainView,false)
 G.bindVertexArray(null);G.disable(G.DEPTH_TEST)
 G.useProgram(finish)
 bind(0,mainView.rgb);bind(1,mainView.depth)
 G.uniform1i(uniform(finish,'frameTex'),0)
 G.uniform1i(uniform(finish,'depthTex'),1)
 G.uniform2f(uniform(finish,'climate'),season,hour)
 G.drawArrays(G.TRIANGLES,0,3)
 const score=([,a,b])=>Math.abs((b-z)*Math.cos(yaw)-(a-x)*Math.sin(yaw))+.2*Math.hypot(a-x,b-z)+(((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))<0?75:0)
 const home=raised&&z>-119&&z< -99&&x>10?doors.find(v=>v[0]==='18'):doors.reduce((a,b)=>score(a)<score(b)?a:b)
 const atStop=Math.hypot(x-7.21,z-337.27)<6.5||Math.hypot(x-34.85,z-316.76)<6.5
 $('title').textContent=atStop?'Остановка «Телецентр»':'Юности, '+home[0]
 $('pin').textContent=Math.round(clamp(z+325,0,651))+(raised?' м · вид сверху':' м по улице · 3D')
 $('point').style.left=(clamp((z+325)/651,0,1)*100)+'%'
 if(!ready){$('enter').disabled=false;$('enter').textContent='Начать прогулку';ready=true}
 dirty=false
}

// Dynamic tools. Store triangle positions separately from the immutable render buffer.
// Broad phase in horizontal metre cells, exact segment/triangle test in each cell.
function collisionGrid(maxVertices){
 const data=new Float32Array(maxVertices*3),bins=new Map()
 let used=0
 function add(a,n){
  for(let i=0;i<n;i+=27){
   const k=a[i+8]
   if(k===5||k===6||k>=13)continue
   const x=a[i],y=a[i+1],z=a[i+2],x1=a[i+9],y1=a[i+10],z1=a[i+11],x2=a[i+18],y2=a[i+19],z2=a[i+20]
   if(Math.min(y,y1,y2)>10||Math.max(y,y1,y2)<-.15)continue
   const b=used
   data[used++]=x;data[used++]=y;data[used++]=z
   data[used++]=x1-x;data[used++]=y1-y;data[used++]=z1-z
   data[used++]=x2-x;data[used++]=y2-y;data[used++]=z2-z
   for(let u=Math.floor(Math.min(x,x1,x2));u<=Math.max(x,x1,x2);u++)
    for(let v=Math.floor(Math.min(z,z1,z2));v<=Math.max(z,z1,z2);v++){
     const id=u*2048+v
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push(b)
    }
  }
 }
 function hit(o,d){
  const [x,y,z]=o,[dx,dy,dz]=d
  let best=1.000001,index=-1
  for(let a=Math.floor(Math.min(x,x+dx));a<=Math.max(x,x+dx);a++)
  for(let b=Math.floor(Math.min(z,z+dz));b<=Math.max(z,z+dz);b++){
   const list=bins.get(a*2048+b);if(!list)continue
   for(let j=0;j<list.length;j++){
    const i=list[j],ax=data[i+3],ay=data[i+4],az=data[i+5],bx=data[i+6],by=data[i+7],bz=data[i+8]
    const hx=dy*bz-dz*by,hy=dz*bx-dx*bz,hz=dx*by-dy*bx
    const det=ax*hx+ay*hy+az*hz
    if(Math.abs(det)<1e-10)continue
    const sx=x-data[i],sy=y-data[i+1],sz=z-data[i+2],u=(sx*hx+sy*hy+sz*hz)/det
    if(u<0||u>1)continue
    const qx=sy*az-sz*ay,qy=sz*ax-sx*az,qz=sx*ay-sy*ax
    const v=(dx*qx+dy*qy+dz*qz)/det
    if(v<0||v+u>1)continue
    const t=(bx*qx+by*qy+bz*qz)/det
    if(t>1e-6&&t<best){best=t;index=i}
   }
  }
  if(index<0)return null
  const i=index,ax=data[i+3],ay=data[i+4],az=data[i+5],bx=data[i+6],by=data[i+7],bz=data[i+8]
  let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
  const m=(nx*dx+ny*dy+nz*dz>0?-1:1)/Math.hypot(nx,ny,nz)
  return {p:[x+dx*best,y+dy*best,z+dz*best],n:[nx*m,ny*m,nz*m],t:best}
 }
 return {add,hit}
}

function createTools(grid){
 const shaderFX=program(`
 layout(location=0) in vec3 position;
 layout(location=1) in vec2 uv;
 layout(location=2) in vec4 tint;
 layout(location=3) in float kind;
 uniform vec3 eye;
 uniform vec4 rot;
 uniform vec2 lens;
 out vec2 q;
 out vec4 paint;
 flat out float mode;
 void main(){
  vec3 d=position-eye;
  float f=dot(d.xz,rot.xy),w=f*rot.z+d.y*rot.w;
  vec2 projected=vec2(dot(d.xz,vec2(-rot.y,rot.x)),d.y*rot.z-f*rot.w)*lens;
  gl_Position=vec4(projected,w*1.0001-.08,w);
  q=uv;paint=tint;mode=kind;
 }`,`
 in vec2 q;
 in vec4 paint;
 flat in float mode;
 uniform float exposure;
 uniform highp sampler2D solidDepth;
 out vec4 color;
 void main(){
  // Keep the paint on the receiving wall, even along gaps in a picket fence.
  if(mode!=4.){
   float zScene=texelFetch(solidDepth,ivec2(gl_FragCoord.xy),0).r;
   float dz=gl_FragCoord.z-zScene;
   if(dz>.0000003)discard;
   if(mode<1.5){
    float zEye=.04/max(.00005,1.00005-gl_FragCoord.z);
    if(-dz*zEye*zEye>.04*(.014+.001*zEye))discard;
   }
  }
  float a=paint.a;
  vec3 c=paint.rgb;
  if(mode>4.5){
   a*=1.-smoothstep(.72,1.,abs(q.x));
   c=mix(c,vec3(1.,.992,.784),.72*exp(-38.*pow(abs(q.x+.34),2.)));
  }
  if(mode<3.5){
   float d=length(q);
   if(d>=1.)discard;
   if(mode<.5){
    float fleck=fract(sin(dot(floor(q*64.),vec2(12.9898,78.233)))*43758.545);
    a*=1.-smoothstep(.24,.92+.08*fleck,d);
    a*=.85+.15*fleck;
   }else if(mode<1.5){
    a*=1.-smoothstep(.55,1.,d);
    c+=vec3(.39,.36,.19)*exp(-59.*dot(q-vec2(.21,.31),q-vec2(.21,.31)));
   }else if(mode<2.5){
    a*=1.-smoothstep(.67,1.,d);
    c=mix(c,vec3(1.,.992,.784),.76*exp(-38.*pow(abs(q.x+.34),2.)));
    c+=vec3(.19,.14,.01)*(1.-d);
   }else a*=1.-smoothstep(.0,1.,d);
  }
  color=vec4(c*exposure,a);
 }`)
 const va=G.createVertexArray(),buf=G.createBuffer()
 G.bindVertexArray(va);G.bindBuffer(G.ARRAY_BUFFER,buf)
 ;[3,2,4,1].forEach((size,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,40,[0,12,20,36][i])})
 G.bindVertexArray(null)
 const palette=['ff4737','ffd248','25b875','439aff','d889fa','fff5e0','1a1721']
 const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]]
 const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=a=>mul(a,1/(Math.hypot(...a)||1))
 const up=[0,1,0],yellow=[.99,.763,.051]
 const rand=()=>Math.random()*2-1
 let tool=0,color=0,held=null,mx=0,my=0,stroke=0,clock=0,credit=0
 let marks=[],drops=[],mist=[],wet=[],previous=null,serial=0,pressure=0
 const cap=7200,slot='bratsk.yunosti17.paint'
 try{
  const saved=JSON.parse(localStorage.getItem(slot)||'[]')
  if(Array.isArray(saved))marks=saved.slice(-cap).filter(m=>m&&[m.p,m.n,m.c].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))&&Number.isFinite(m.r)&&Number.isFinite(m.id))
  stroke=marks.at(-1)?.id||0
 }catch{}
 function persist(){
  try{localStorage.setItem(slot,JSON.stringify(marks,(k,v)=>typeof v==='number'?Math.round(v*100000)/100000:v))}catch{}
 }
 function stop(){
  if(held!==null&&tool===1)persist()
  held=null;previous=null;pressure=0;credit=0
 }
 function ui(){
  $('spray').classList[tool===1?'add':'remove']('chosen')
  $('water').classList[tool===2?'add':'remove']('chosen')
  $('ink').style.background='#'+palette[color]
  $('ink').hidden=tool!==1;$('undo').hidden=tool!==1
  $('toolHint').textContent=tool?'ЛКМ — '+(tool===1?'рисовать':'струя')+' · ПКМ — обзор · X — убрать':''
  canvas.style.cursor=tool?'crosshair':'grab'
  dirty=true
 }
 function select(id){
  stop()
  if(id&&yard)switchView()
  if(id&&!solid)toggleMode()
  tool=tool===id?0:id;mx=my=0;ui()
 }
 function undo(){
  stop();const id=marks.at(-1)?.id
  marks=marks.filter(m=>m.id!==id);persist();dirty=true
 }
 function cycleColor(){stop();color=(color+1)%palette.length;ui()}
 $('spray').onclick=()=>select(1);$('water').onclick=()=>select(2)
 $('ink').onclick=cycleColor;$('undo').onclick=undo
 function key(k){
  if(k==='KeyB')select(1)
  if(k==='KeyG')select(2)
  if(k==='KeyX')select(0)
  if(k==='KeyC'&&tool===1)cycleColor()
  if(k==='KeyZ'&&tool===1)undo()
 }
 function aim(e){
  if(document.pointerLockElement){mx=my=0;return}
  mx=e.clientX/innerWidth*2-1;my=1-2*e.clientY/innerHeight
 }
 function press(e){
  if(!active||!tool||!solid||yard||e.button!==0)return false
  if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
  aim(e);held=e.pointerId;stroke++;previous=null;credit=0
  step(1/120);dirty=true;return true
 }
 function move(e){
  if(!tool||!solid||yard||document.pointerLockElement||points.has(e.pointerId))return false
  aim(e);dirty=true;return true
 }
 function release(e){if(held===e.pointerId)stop()}
 function basis(){
  const ratio=canvas.width/canvas.height||1,sy=zoom*Math.max(1.58,ratio*1.056)
  const F=[Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch)],R=[-Math.sin(yaw),0,Math.cos(yaw)],U=cross(R,F)
  const O=[x,1.69+walkingHeight(x,z),z]
  const at=(d,u,v)=>add(add(add(O,F,d),R,d*u*ratio/sy),U,d*v/sy)
  return {O,F,R,U,at,sy,ratio,D:norm(add(at(1,document.pointerLockElement?0:mx,document.pointerLockElement?0:my),O,-1))}
 }
 function dotMark(h,r,c,alpha){
  const p=add(h.p,h.n,.0027)
  const m={p,n:h.n,r,c,alpha,id:stroke}
  marks.push(m)
  if(marks.length>cap)marks.splice(0,240)
 }
 function spray(b){
  const {O,D,R,U,at}=b,ink=rgbHex(palette[color])
  const h=grid.hit(O,mul(D,3.8))
  const reach=h?h.t*3.8:3.8
  const nozzle=at(.244,.414,-.456-pressure*.015)
  const target=add(O,D,reach)
  if(h){
   const radius=.019+.046*reach
   const dist=previous?Math.hypot(...add(h.p,previous.p,-1)):0
   const count=dist<.72&&previous&&dot(h.n,previous.n)>.89?Math.min(16,Math.max(1,Math.ceil(dist/(radius*.37)))):1
   const opacity=.93/(1+.24*reach*reach)
   for(let j=1;j<count;j++){
    const point=add(previous.p,add(h.p,previous.p,-1),j/count)
    const test=grid.hit(O,mul(add(point,O,-1),1.01))
    if(test&&Math.hypot(...add(point,test.p,-1))<.035)dotMark(test,radius,ink,opacity)
   }
   if(!previous||dist>radius*.11||serial%6===0)dotMark(h,radius,ink,opacity)
   if(serial%3===0){
    const t=Math.random()*6.283,r=radius*(.54+Math.random()*.77)
    const tip=add(add(h.p,R,r*Math.cos(t)),U,r*Math.sin(t))
    const spatter=grid.hit(O,mul(add(tip,O,-1),1.03))
    if(spatter&&Math.hypot(...add(tip,spatter.p,-1))<.08)dotMark(spatter,.003+.011*Math.random(),ink,.56)
   }
  }
  previous=h
  for(let i=0;i<3;i++){
   const v=add(add(add(target,nozzle,-1),R,rand()*.064*reach),U,rand()*.064*reach)
   const life=Math.min(.23,Math.hypot(...v)/14)
   mist.push({p:nozzle,v:mul(v,1/(life||.001)),life,c:ink})
  }
 }
 function jet(b){
  const {O,D,at}=b
  const start=at(.23,0,-1.055),target=add(O,D,2.74)
  const speed=(4.8+.84*pressure)*(1+.009*Math.sin(clock*10.4)+.003*Math.sin(clock*32.7))
  const v=mul(norm(add(target,start,-1)),speed)
  v[0]+=velX*.83+.036*Math.sin(clock*16.7)+.004*rand()
  v[1]+=.93+.043*Math.sin(clock*12.3)+.008*rand()
  v[2]+=velZ*.83+.026*Math.sin(clock*19.4)+.004*rand()
  drops.push({p:start,v,r:.0093+.0007*rand(),life:2.4,jet:true,id:stroke,num:serial})
 }
 function impact(d,h){
  const p=add(h.p,h.n,.003),strength=-dot(h.n,d.v)
  if(d.jet||Math.random()<.17){
   const r=d.jet?.045+Math.random()*.061:.012+Math.random()*.025
   let pool=null
   for(let i=wet.length-1;i>=Math.max(0,wet.length-58);i--){
    const w=wet[i]
    if(dot(w.n,h.n)>.95&&Math.hypot(...add(w.p,p,-1))<w.r*.54){pool=w;break}
   }
   if(pool){pool.r=Math.min(.238,Math.hypot(pool.r,r*.38));pool.life=18}
   else wet.push({p,n:h.n,r,life:18})
  }
  if(!d.jet)return
  if(h.n[1]<.76&&serial%4===0){
   const downhill=norm(add([0,-1,0],h.n,h.n[1]))
   wet.push({p,n:h.n,r:.018,life:12,slide:downhill,speed:.19})
  }
  for(let i=0;i<(strength>2?3:1);i++){
   const v=add(mul(add(d.v,h.n,strength),.19),[rand(),rand(),rand()],.78)
   const out=add(v,h.n,.29+Math.random()*strength*.27-dot(v,h.n))
   drops.push({p:add(p,h.n,.008),v:out,r:.003+.006*Math.random(),life:.47,jet:false})
  }
 }
 function step(dt){
  clock+=dt;serial++
  if(held!==null){
   pressure=Math.min(1,pressure+dt*9)
   if(tool===1)spray(basis());else if(tool===2)jet(basis())
  }
  for(let i=drops.length-1;i>=0;i--){
   const d=drops[i];d.life-=dt
   const drag=d.jet?.17:1.55
   const old=d.v
   d.v=mul(add(old,up,-9.81*dt),Math.exp(-drag*dt))
   const delta=mul(add(old,d.v),.5*dt)
   const h=grid.hit(d.p,delta)
   if(h||d.life<0||d.p[1]<-.28){
    drops.splice(i,1)
    if(h)impact(d,h)
   }else d.p=add(d.p,delta)
  }
  for(let i=mist.length-1;i>=0;i--){
   const m=mist[i];m.life-=dt
   if(m.life<=0)mist.splice(i,1)
   else {m.p=add(m.p,m.v,dt);m.v=mul(m.v,1-dt*.42)}
  }
  for(let i=wet.length-1;i>=0;i--){
   const w=wet[i];w.life-=dt
   if(w.life<=0){wet.splice(i,1);continue}
   if(w.slide&&w.life>11.4&&serial%3===0){
    w.speed+=.039
    const next=add(w.p,w.slide,w.speed*3*dt)
    const h=grid.hit(add(next,w.n,.025),mul(w.n,-.067))
    if(!h||dot(h.n,w.n)<.85)w.slide=null
    else{wet.push({p:w.p,n:w.n,r:.012,life:6});w.p=add(h.p,h.n,.003)}
   }
  }
  if(wet.length>1000)wet.splice(0,wet.length-1000)
 }
 function tick(dt){
  if(!active||!solid||yard){stop();return}
  if(!drops.length&&!mist.length&&!wet.length&&held===null&&!tool)return
  credit+=dt
  while(credit>=1/120){step(1/120);credit-=1/120}
  dirty=true
 }
 let vertices=new Float32Array(65536),used=0
 function vert(p,u,v,c,a,m){
  if(used+10>vertices.length){const tmp=new Float32Array(vertices.length*2);tmp.set(vertices);vertices=tmp}
  vertices[used++]=p[0];vertices[used++]=p[1];vertices[used++]=p[2]
  vertices[used++]=u;vertices[used++]=v
  vertices[used++]=c[0];vertices[used++]=c[1];vertices[used++]=c[2]
  vertices[used++]=a;vertices[used++]=m
 }
 function quad(l,r,t,b,c,a,m){
  vert(l,-1,-1,c,a,m);vert(r,1,-1,c,a,m);vert(t,1,1,c,a,m)
  vert(l,-1,-1,c,a,m);vert(t,1,1,c,a,m);vert(b,-1,1,c,a,m)
 }
 function disk(p,r,u,c,a,m){
  quad(add(add(p,r,-1),u,-1),add(add(p,r),u,-1),add(add(p,r),u),add(add(p,r,-1),u),c,a,m)
 }
 function can(b){
  const {R,U,F,at,sy}=b
  const base=at(.247,.414,-.456+.008*Math.sin(clock*4)-pressure*.015)
  const point=(u,y,v)=>add(add(add(base,R,u-.145*y),U,y),F,v+.14*y)
  const ink=rgbHex(palette[color])
  function ring(lo,hi,r1,r2,c){
   const p=(j,y,r)=>point(Math.cos(j*Math.PI/14)*r,y,Math.sin(j*Math.PI/14)*r)
   for(let j=0;j<28;j++){
    const s=.68+.22*Math.cos(j*.224+1.24)+.34*Math.exp(-.32*(j-18)**2)
    quad(p(j,lo,r1),p(j+1,lo,r1),p(j+1,hi,r2),p(j,hi,r2),mul(c,s),1,4)
   }
  }
  const steel=[.79,.815,.817],black=[.11,.139,.163],paper=[.942,.917,.82]
  ring(-.19,-.036,.031,.031,black)
  ring(-.089,-.052,.0313,.0313,ink)
  for(let i=0;i<18;i++){
   const a=3.36+i*.14
   const h=.009+.012*(.5+.5*Math.sin(i*1.6))
   const v=(t,y)=>point(.0316*Math.cos(t),y,.0316*Math.sin(t))
   quad(v(a,-.08),v(a+.052,-.08),v(a+.052,-.08+h),v(a,-.08+h),black,1,4)
  }
  ring(-.051,-.047,.0314,.0314,paper)
  ring(-.037,-.033,.032,.0325,steel)
  ring(-.033,-.018,.031,.021,steel)
  ring(-.018,-.015,.021,.014,black)
  ring(-.015,-.012,.014,.014,steel)
  ring(-.012,-.01,.014,.007,steel)
  ring(-.01,.003,.008,.008,ink)
  ring(.003,.004,.008,0,paper)
 }
 function draw(O,F,R,U,lens,height){
  if(!tool&&!drops.length&&!wet.length&&!marks.length&&!mist.length)return
  used=0
  function stain(m,water){
   if(Math.abs(m.p[2]-O[2])>54||Math.abs(m.p[0]-O[0])>56)return
   const t=norm(cross(m.n,Math.abs(m.n[1])>.9?[1,0,0]:up)),u=cross(t,m.n)
   disk(m.p,mul(t,m.r),mul(u,m.r*(water?.83:1)),water?[.68,.499,.048]:m.c,water?.56*Math.min(1,m.life*.19):m.alpha,water?1:0)
  }
  for(const m of marks)stain(m,false)
  for(const w of wet)stain(w,true)
  let last=null
  for(const d of drops){
   if(d.jet){
    if(last&&d.id===last.id&&d.num===last.num+1&&Math.hypot(...add(last.p,d.p,-1))<.145){
     const u=mul(norm(cross(F,add(last.p,d.p,-1))),d.r)
     quad(add(last.p,u,-1),add(last.p,u),add(d.p,u),add(d.p,u,-1),yellow,.71,5)
     const mid=mul(add(d.p,last.p),.5)
     disk(mid,mul(R,d.r),mul(U,d.r),yellow,.61,2)
    }
    last=d
   }
   disk(d.p,mul(R,d.r),mul(U,d.r),yellow,.66,2)
  }
  if(last&&tool===2&&held!==null&&last.id===stroke){
   const start=basis().at(.23,0,-1.055),u=mul(R,.009)
   quad(add(last.p,u,-1),add(last.p,u),add(start,u),add(start,u,-1),yellow,.79,5)
  }
  for(const m of mist){
   const r=.007+.012*Math.abs(Math.sin(m.life*15.3+m.v[1]))
   disk(m.p,mul(R,r),mul(U,r),m.c,.21,3)
  }
  const transparent=used/10
  if(active&&!yard&&tool===1)can(basis())
  if(!used)return
  G.useProgram(shaderFX);G.bindVertexArray(va);G.bindBuffer(G.ARRAY_BUFFER,buf)
  G.bufferData(G.ARRAY_BUFFER,vertices.subarray(0,used),G.STREAM_DRAW)
  G.uniform3f(uniform(shaderFX,'eye'),...O)
  G.uniform4f(uniform(shaderFX,'rot'),Math.cos(yaw),Math.sin(yaw),Math.cos(raised?elevation:pitch),Math.sin(raised?elevation:pitch))
  G.uniform2f(uniform(shaderFX,'lens'),lens,height)
  G.uniform1f(uniform(shaderFX,'exposure'),hour===2?.52:hour===1?.86:1)
  G.enable(G.BLEND);G.blendFuncSeparate(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA,G.ONE,G.ONE_MINUS_SRC_ALPHA)
  // Sample the scene depth without reading from a framebuffer attachment.
  G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,null,0)
  bind(8,mainView.depth)
  G.uniform1i(uniform(shaderFX,'solidDepth'),8)
  G.depthMask(false);G.drawArrays(G.TRIANGLES,0,transparent)
  bind(8,null)
  G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,mainView.depth,0)
  G.depthMask(true);G.disable(G.BLEND)
  if(used/10>transparent){
   G.uniform1i(uniform(shaderFX,'solidDepth'),0)
   G.drawArrays(G.TRIANGLES,transparent,used/10-transparent)
  }
 }
 ui()
 return {draw,press,move,release,tick,key,stop,select,undo,get mode(){return tool},stats:()=>[marks.length,wet.length,drops.length,used]}
}

const tools3D=createTools(surfaceGrid)
