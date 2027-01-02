// Coordinates in metres. +x north, +z east. Photo and satellite modes share the camera.
let solid=true, atlas, aerial3, asphalt, shadows
const scene=program(`
layout(location=0) in vec3 pos;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 tint;
layout(location=3) in float kind;
uniform vec3 eye;
uniform float clockTime,weatherMode;
uniform vec4 rot;
uniform vec2 lens;
out vec3 p,c;
out vec2 st;
out float k,dist;
void main(){
 if(kind>18.5&&kind!=23.&&weatherMode!=4.){
  gl_Position=vec4(0.,0.,2.,1.);p=pos;c=tint;st=uv;k=kind;dist=0.;return;
 }
 vec3 vertex=pos;
 if(kind==6.)vertex.xz+=vec2(.063,.036)*uv.y*min(1.,max(0.,pos.y)*.37)*sin(clockTime*1.52+pos.z*.76+pos.x*.55);
 if(kind>23.5&&kind<24.5){
  float t=clockTime*(.77+.53*fract(pos.x*3.417));
  vertex=eye+mod(pos+vec3(t*.37+sin(t+pos.z)*.32,-t,t*.24)-eye,vec3(24.,15.,24.))-vec3(12.,7.5,12.);
  vertex+=vec3(-rot.y*uv.x,uv.y*1.25,rot.x*uv.x)*(.011+.019*fract(pos.y*7.));
 }
 vec3 d=vertex-eye;
 float f=dot(d.xz,rot.xy);
 float w=f*rot.z+d.y*rot.w;
 gl_Position=vec4(vec2(dot(d.xz,vec2(-rot.y,rot.x)),d.y*rot.z-f*rot.w)*lens,w*1.000065-.08,w);
 p=vertex;c=tint;st=uv;k=kind;dist=length(d);
}`,`
in vec3 p,c;
in vec2 st;
in float k,dist;
uniform sampler2D photos,sat,asphalt,shadows,stainMap;
uniform vec2 stainBase;
uniform vec3 eye;
out vec4 color;
uniform highp sampler2DShadow sun;
uniform float centerZ;
vec2 sunSlope();
uniform int economical;
uniform vec3 windowsNear[6];
uniform int lightCount;
float transmission(vec3 pos,vec3 normal){
 vec3 v=pos+normal*.037;
 vec2 uv=(v.xz+v.y*sunSlope()-vec2(0.,centerZ))/64.+.5;
 float d=1.-(v.y+.016)*.0625;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>=.489)return 1.;
 if(economical==1)return mix(texture(sun,vec3(uv,d)),1.,smoothstep(.38,.489,max(abs(uv.x-.5),abs(uv.y-.5))));
 vec2 r=vec2(.54/2048.,0.);
 float s=texture(sun,vec3(uv+r.xy,d))+texture(sun,vec3(uv+r.yx,d))+
         texture(sun,vec3(uv-r.xy,d))+texture(sun,vec3(uv-r.yx,d));
 float edge=smoothstep(.363,.489,max(abs(uv.x-.5),abs(uv.y-.5)));
 if(s>.01 && s<3.99){
  vec2 k=r.xx*2.35;
  float m=texture(sun,vec3(uv+k,d))+texture(sun,vec3(uv-k,d))+texture(sun,vec3(uv+vec2(k.x,-k.y),d))+texture(sun,vec3(uv-vec2(k.x,-k.y),d));
  s=mix(s,m,.38);
 }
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
uniform float clockTime,weatherMode;
uniform int dentCount;
uniform vec3 dents[24];
uniform vec3 joints[34];
uniform int people;
vec2 sunSlope(){return weatherMode==1.?vec2(1.23,2.1):weatherMode==3.?vec2(.96,1.63):vec2(.82,.78);}
vec3 skyColor(vec3 ray){
 float h=max(.0,ray.y);
 if(weatherMode==4.){
  float cloud=grain(ray.xz/(.12+h)*2.8+clockTime*.004);
  vec3 dusk=mix(vec3(.49,.395,.47),vec3(.048,.115,.246),smoothstep(.0,.78,sqrt(h)));
  float moon=length(ray-normalize(vec3(1.,.51,.44)));
  return dusk+.085*(cloud-.5)+vec3(.79,.88,1.)*(.105*exp(-moon*5.)+.24*exp(-moon*38.)+.81*(1.-smoothstep(.013,.015,moon)));
 }
 vec3 sun=normalize(vec3(-sunSlope().x,1.,-sunSlope().y));
 float facing=max(0.,dot(ray,sun));
 bool evening=weatherMode==1.,wet=weatherMode==2.;
 vec3 rim=evening?vec3(1.,.693,.419):wet?vec3(.733,.791,.838):vec3(.88,.913,.932);
 vec3 zenith=evening?vec3(.157,.261,.464):wet?vec3(.246,.345,.441):vec3(.131,.405,.722);
 if(weatherMode==3.){rim=vec3(1.,.844,.666);zenith=vec3(.17,.359,.552);}
 vec3 blue=mix(rim,zenith,pow(h,.519));
 vec2 q=ray.xz/(.113+h)*1.32+clockTime*vec2(.005,.0013);
 mat2 m=mat2(1.68,1.26,-1.26,1.68);
 float cloud=.51*grain(q)+.265*grain(m*q)+.135*grain(m*m*q)+.067*grain(m*m*m*q)+.033*grain(m*m*m*m*q);
 float cover=smoothstep(wet?.28:.449,wet?.63:.694,cloud)*smoothstep(.0,.118,h);
 vec3 lit=mix(evening?vec3(.57,.393,.388):vec3(.54,.638,.744),evening?vec3(1.,.73,.442):vec3(.994,.984,.96),.96-smoothstep(.52,.81,cloud)*.69);
 if(weatherMode==3.)lit*=mix(vec3(1.04,.831,.662),vec3(.91,.929,1.),smoothstep(.0,.57,h));
 vec3 col=mix(blue,lit,cover);
 vec3 glow=evening?vec3(1.,.594,.251):vec3(1.,.919,.791);
 col+=glow*(.26*pow(facing,6.)+.41*pow(facing,88.)+.72*pow(facing,920.)+smoothstep(.99985,.99996,facing))*(1.-cover*.86);
 if(weatherMode==3.)col+=vec3(.445,.269,.126)*pow(facing,14.);
 return col;
}
float bodyShadow(vec2 point){
 float shade=1.;
 for(int i=0;i<2;i++){
  if(i>=people)break;
  int b=i*17;
  if(distance(joints[b].xz,point)>6.)continue;
  for(int j=0;j<17;j++){
   int k=b+j;
   vec3 a=joints[k],v=joints[j==0?b+1:(j==3||j==10)?b:(j==7||j==14)?b+1:k-1];
   vec2 r=point-a.xz-sunSlope()*a.y;
   vec2 d=v.xz-a.xz+sunSlope()*(v.y-a.y);
   float t=clamp(dot(r,d)/max(.0001,dot(d,d)),0.,1.);
   float height=mix(a.y,v.y,t);
   float size=j<2?.166:j==2?.115:.076;
   float dist=length(r-t*d);
   shade=min(shade,smoothstep(size*.54,size+.087*height+.016,dist));
  }
 }
 return shade;
}
void main(){
 vec3 rgb=c; float distanceEye=length(p-eye);
 vec3 ray=normalize(p-eye);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 vec3 light=normalize(vec3(-sunSlope().x,1.,-sunSlope().y));
 float sunDot=max(0.,dot(normal,light));
 vec3 haze=weatherMode==1.?vec3(.945,.684,.526):vec3(.82,.855,.86);
 if(weatherMode==3.)haze=vec3(.921,.799,.658);
 bool winter=weatherMode==4.;
 if(winter)haze=vec3(.243,.324,.475);
 if(k>18.5){
  if(k>22.5&&k<23.5){color=vec4(c*(winter?.37:.89),1);return;}
  if(!winter)discard;
  if(k>24.5){color=vec4(c,1);return;}
  if(k>23.5){
   float d=length(st);
   if(d>.88||distanceEye<.39)discard;
   color=vec4(vec3(.81,.89,1.)*(.44+.56*(1.-d*d)),1);return;
  }
  if(k>21.5){
   // 5x7 pixel columns, on each flat display: С НОВЫМ ГОДОМ! БРАТСК
   const int letters[144]=int[144](62,65,65,65,34,0,0,0,0,0,0,0,127,8,8,8,127,0,62,65,65,65,62,0,127,73,73,73,54,0,127,72,48,0,127,0,127,2,12,2,127,0,0,0,0,0,0,0,127,1,1,1,1,0,62,65,65,65,62,0,96,63,33,63,96,0,62,65,65,65,62,0,127,2,12,2,127,0,0,0,95,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,127,73,73,73,49,0,127,9,9,9,6,0,126,9,9,9,126,0,1,1,127,1,1,0,62,65,65,65,34,0,127,8,20,34,65,0,0,0,0,0,0,0,0,0,0,0,0,0);
   vec2 px=vec2(st.x*5.25+floor(clockTime*9.),(1.-st.y)*9.-1.);
   int mask=letters[int(mod(floor(px.x),float(144)))];
   float on=px.y<0.||px.y>=7.?0.:float((mask>>int(px.y))&1);
   float dotLed=1.-smoothstep(.21,.64,length(fract(px)-.5));
   color=vec4(vec3(.041,.077,.155)+on*(.55+.67*dotLed)*vec3(.75,.926,1.),1);return;
  }
  if(k>20.5){
   float power=p.y>54.9?.83+.44*sin(3.*clockTime):1.;
   if(p.y<45.5){
    float edge=abs(st.x);
    if(edge>.83)discard;
    power=(.47+.38*pow(.5+.5*cos(p.y*8.-clockTime*3.),3.))*(1.16-1.11*smoothstep(.02,.65,edge));
   }
   color=vec4(c*power+vec3(.072,.083,.131),1);return;
  }
  if(k<19.5){
   float u=st.x*3.,d=length(vec2(fract(u)-.5,(st.y-.5)*.94));
   float flicker=.8+.2*sin(clockTime*2.7+floor(u)*1.8);
   if(d>.486&&abs(st.y-.5)>.033)discard;
   color=vec4(vec3(.092,.074,.073)+flicker*(c*(.72*exp(-d*d*12.)+1.95*exp(-d*d*69.))+vec3(1.,.845,.58)*exp(-d*d*230.)),1);return;
  }
 }
 if(winter&&k>14.5&&k<15.5)discard;
 if(k>5.5 && k<6.5){
  vec2 q=st*2.-1.;
  float t=grain(p.xz*4.+p.y)+.5*grain(p.xy*15.)+.4*grain(p.zy*42.);
  vec3 leaf=texture(photos,(vec2(c.r>1.5?262.:c.r>.5?131.:1.,322.)+vec2(st.x,1.-st.y)*vec2(123.,110.))/vec2(1024.,1024.)).rgb;
  float detail=grain(vec2(p.x+p.z,p.y)*24.);
  if(length(q)>.414+t*.41+.14*detail || t+.38*detail<.692)discard;
  if(c.r<1.5 && (leaf.g<leaf.r*.96 || leaf.b>leaf.g*.96))discard;
  rgb=mix(leaf,vec3(.20,.324,.069),.41)*(.41+t*.45+st.y*.54)*c.g;
  if(c.r>1.5){if(leaf.b>leaf.g*.99||leaf.r>leaf.g*1.03)discard;rgb=mix(leaf,rgb,.26);}
  rgb*=.49+.379*st.y+.112*grain(p.xz*4.);
  rgb*=mix(vec3(.709,.806,.792),vec3(1.46,1.24,.829),detail);
  if(weatherMode==3.)rgb*=vec3(1.19,1.037,.845);
  rgb=mix(vec3(dot(rgb,vec3(.299,.587,.114))),rgb,.81);
  rgb*=mix(vec3(.64,.722,.731),weatherMode==1.?vec3(1.36,.948,.593):vec3(1.12,1.065,.97),transmission(p,normal));
  if(abs(p.z+102.1)<2.33&&p.x< -9.&&t>1.19&&grain(p.zy*12.)>.52)rgb=mix(rgb,vec3(.94,.91,.79),.84);
  if(winter){
   if(t<1.122||p.z>340.&&abs(p.x)<9.&&t<1.265)discard;
   rgb=mix(vec3(.092,.13,.154),vec3(.48,.558,.652),smoothstep(1.14,1.59,t));
   if(p.y<1.95){
    float cap=smoothstep(.22,.82,st.y+.16*(detail-.5));
    rgb=mix(vec3(.074,.093,.119),rgb,cap);
   }
  }
  color=vec4(mix(rgb,haze,smoothstep(30.,180.,distanceEye)),1);return;
 }
 if(k>4.5 && k<5.5){
  rgb=skyColor(ray);
  color=vec4(rgb,1);return;
 }
 if(k>17.5){
  float lip=fract(p.y*8.33);
  float aa=1.-smoothstep(.15,.83,fwidth(p.y)*8.33);
  rgb*=1.-aa*(.23*(1.-smoothstep(.013,.109,lip))+.054*lip);
  rgb*=.923+.128*grain(p.xz*2.7+p.y*.41);
  rgb=mix(rgb,vec3(.39,.335,.263),.37*(1.-smoothstep(.18,.69,p.y+.13*grain(p.xz*6.))));
 }else if(k>16.5){
  vec2 panel=vec2(abs(normal.x)>.65?p.z:p.x,p.y);
  float oxid=grain(panel*vec2(23.,1.16))*.41+grain(panel*vec2(5.,2.))*.38+.21*grain(panel*66.);
  float lip=1.-smoothstep(.06,.48,p.y+.13*(oxid-.5));
  rgb*=.79+.24*grain(panel*27.)+.18*oxid;
  rgb=mix(rgb,vec3(.385,.226,.139),lip*smoothstep(.45,.71,oxid)*.72);
  rgb+=.045*pow(1.-abs(dot(normal,ray)),3.);
 }else if(k>15.5){
  // The missing pieces reveal a recessed dark interior. Remaining glass is drawn separately.
  rgb=vec3(.039,.046,.054)+.026*grain(p.zy*5.);
 }else if(k>14.5){
  float t=1.-st.y;
  float u=st.x*19.+t*t*(1.3*sin(13.*st.x+p.z*2.+clockTime*.92)+.78*cos(37.*st.x+p.z*13.));
  float blade=noise(vec2(floor(u),floor(p.z)));
  if(abs(fract(u)-.5)>.38-.33*t||t>.28+.72*blade)discard;
  rgb*=.39+.65*t+.26*blade;
 }else if(k>12.5){
  vec3 refl=reflect(ray,normal);
  float fres=pow(1.-abs(dot(normal,ray)),4.);
  vec3 env=mix(vec3(.113,.14,.123),skyColor(refl),smoothstep(.04,.31,refl.y+.07*grain(refl.xz*17.)));
  rgb=mix(rgb,env,(k>13.5?.437:.078)+.29*fres);
 }else if(k>10.5){
  vec2 concrete=abs(normal.y)>.6?p.xz:vec2(abs(normal.x)>.6?p.z:p.x,p.y);
  float fine=grain(concrete*89.);
  rgb*=.73+.24*fine+.21*grain(concrete*4.2)+.11*grain(concrete*16.);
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
  float age=grain(q*vec2(1.7,.32))*.54+grain(q*vec2(8.,1.4))*.31+grain(q*46.)*.15;
  if(k<9.5)rgb*=.73+.45*age+.07*grain(q*94.);
  rgb*=.935+grain(q*vec2(.83,.23))*.13;
  if(p.x< -15.25 && p.z< -105.8 && p.z> -129.6){
    rgb*=.86+grain(q*.8)*.16;
    rgb*=1.-.19*smoothstep(110.,117.,-p.z);
  }
  if(k>9.5){
   vec3 refl=reflect(ray,normal);
   float sky=smoothstep(-.03,.22,refl.y+.034*grain(q*3.));
   rgb=mix(vec3(.115,.148,.154),vec3(.48,.57,.62),sky)*(.62+.37*grain(q*.62));
   float room=noise(floor(vec2(q.x*.74,p.y*.312)));
   float curtains=.5+.5*cos(q.x*(24.+room*13.)+1.2*sin(q.x*5.));
   float fabric=smoothstep(.18,.37,abs(st.x-.5)+.055*sin(st.y*3.1+room*4.));
   rgb*=.59+.25*room+.16*curtains*fabric;
   rgb+=vec3(.177,.159,.129)*fabric*(.27+.73*curtains)*room;
   float shade=grain(vec2(q.x*.38, floor(q.y/3.3)));
   rgb*=.71+.41*shade;
   float treeLine=.081*grain(refl.xz*15.)+.04*grain(refl.xz*38.);
   rgb=mix(rgb,vec3(.118,.156,.118),.32*(1.-smoothstep(treeLine-.052,treeLine+.03,refl.y)));
   rgb*=.7+.3*curtains;
   rgb+=.14*grain(refl.xz*15.)*sky+.07*step(.91,fract(q.x*8.))*(1.-smoothstep(.05,.4,fwidth(q.x)*8.));
   rgb+=.064*pow(1.-abs(dot(normal,ray)),2.);
   float fresnel=.14+.74*pow(1.-clamp(abs(dot(normal,ray)),0.,1.),4.);
   rgb=mix(rgb,skyColor(refl),sky*fresnel);
   rgb+=vec3(.86,.74,.54)*pow(max(0.,dot(refl,light)),175.);
  }else if(k>8.5){
   // Avoid painting extra seams on the actual individual boards.
   bool boards=abs(p.x)<10.97&&p.y<2.22;
   if(abs(n.y)>.68)q=p.xz;
   if(abs(p.x-8.1)<.12 && abs(n.x)>.95 && p.y<1.6){
    if(abs(p.z+97.23)<1.36){
     float side=sign(p.z+97.23);
     q=vec2(p.y+side*(p.z+97.23),p.z+97.23-side*p.y)*.707107;
    }else if(abs(p.z+95.28)<.46)q=q.yx;
   }
   float j=q.x*6.;
   if(distanceEye<9. && economical==0){
    float warp=grain(q*vec2(8.,2.));
    if(boards){
     vec2 knots=fract(q*vec2(4.,1.24))-.5;
     knots.x+=.19*sin(floor(q.y*1.24)*17.+floor(q.x*4.));
     float d=length(knots*vec2(.78,2.3));
     warp+=.42*exp(-d*d*39.)*sin(d*52.);
     rgb*=1.-.33*(1.-smoothstep(.028,.12,d));
    }
    float fibre=grain(vec2(q.x*153.+warp*2.7,q.y*3.2));
    float cut=.5+.5*sin(q.x*345.+warp*13.);
    rgb*=1.+(.5-fibre)*.43+(.5-cut)*.12;
    if(p.y<2.1&&abs(p.x)<10.9&&abs(n.y)<.68){
     float rot=grain(q*vec2(9.,2.15))*.48+grain(q*vec2(65.,12.))*.31+fibre*.21;
     float moss=1.-smoothstep(.06,.43,p.y+.54*(rot-.51));
     rgb=mix(rgb,vec3(.187,.155,.095)*(.71+.53*rot),moss*.71);
     rgb=mix(rgb,vec3(.51,.412,.303),smoothstep(.676,.814,rot)*.49);
    }
    rgb+=vec3(.11,.092,.063)*smoothstep(.72,.91,fibre)*(.5+warp);
   }
   rgb*=.72+weather+.21*noise(vec2(floor(j),1.))+.09*grain(q*vec2(34.,1.4))-(boards?0.:.22)*(1.-smoothstep(.0,.08,fract(j)))*(1.-smoothstep(.1,.8,fwidth(j)));
  }else if(k>7.5){
   vec2 b=q*vec2(3.96,12.);
   b.x+=.5*mod(floor(b.y),2.);
   vec2 gap=min(fract(b),1.-fract(b));
   float mortar=1.-smoothstep(.01,.082,min(gap.x*2.,gap.y)+.035*(grain(q*62.)-.5));
   rgb*=.826+.196*noise(floor(b))+.156*grain(q*vec2(53.,77.));
   rgb=mix(rgb*(.78+weather+.25*noise(floor(b))),vec3(.64,.56,.47),mortar*(1.-smoothstep(.35,1.15,fwidth(b.y))));
  }else{
   float row=q.y*4.6083;
   if(p.z< -168.&&p.z> -179.&&p.x>10.9&&p.x<12.5&&p.y>3.54){
    float slat=floor(p.z*6.2);
    float loss=grain(vec2(p.z*27.,p.y*.87))*.7+noise(vec2(slat,0.))*.3;
    rgb=mix(rgb,vec3(.42,.326,.243),.85*smoothstep(.61,.86,loss));
    rgb*=.67+.29*noise(vec2(slat,2.))+.18*grain(p.zy*vec2(52.,3.));
    row=1.5;
   }
   float wash=grain(q*vec2(4.,.66))*.16+grain(q*vec2(38.,3.))*.065;
   rgb*=.86+wash-.17*(1.-smoothstep(.27,.96,p.y+.13*wash));
   rgb*=.787+weather+.11*noise(vec2(floor(row),0.))+.108*fract(row)-.24*(1.-smoothstep(.0,.11,fract(row)))*(1.-smoothstep(.12,.95,fwidth(row)));
  }
  if(k>8.5&&k<9.5&&abs(n.y)>.68)rgb*=1.22;else rgb*=.74+.26*smoothstep(.35,2.9,p.y);
 }else if(k<.5 && winter){
  rgb=vec3(1.); // Snow replaces all underlying asphalt colour.
 }else if(k<.5){
  float wornEdge=smoothstep(2.59,3.3,abs(st.x))*(1.-smoothstep(3.41,4.27,abs(st.x)));
  float laneX=st.x+wornEdge*(.19*sin(p.z*.64)+.25*(grain(p.xz*3.)-.5));
  vec2 uv=vec2((laneX+10.67)*48./1024.,p.z*48./4096.);
  vec3 base=texture(asphalt,uv).rgb;
  float roadEdge=abs(p.x);
  float sideRoad=min(abs(p.z+74.),p.x>0.?abs(p.z-46.):500.);
  float junction=min(sideRoad,min(abs(p.z+325.),abs(p.z-326.)));
  vec3 crossroad=texture(asphalt,vec2(.5+(junction-1.)*.064,p.x*.013)).rgb;
  float j=1.-smoothstep(2.6,3.55,junction);
  rgb=mix(base,crossroad,j*smoothstep(2.42,3.7,roadEdge));
  vec3 yard=texture(sat,vec2((p.z+360.)/720.,(64.-p.x)/128.)).rgb;
  // Preserve the yard palette without projecting roof images onto the ground.
  float grass=clamp(.24+(yard.g-yard.r)*3.+.54*grain(p.xz*.61),0.,1.);
  vec3 garden=mix(vec3(.44,.366,.269),vec3(.286,.394,.153),grass)*(.68+.46*grain(p.xz*4.8)+.22*grain(p.xz*31.));
  rgb=mix(rgb,garden,smoothstep(8.15,10.45,roadEdge));
  if(p.z>316.||p.z>311.&&p.x>32.){
   float lane=abs(p.z-326.);
   vec3 path=texture(asphalt,vec2(.5+sin(p.z*.71)*.098,p.x*.012)).rgb;
   vec3 lawn=texture(asphalt,vec2(.835+.055*sin(p.z*.3),p.x*.009)).rgb;
   rgb=mix(path,lawn,smoothstep(7.23,7.88,lane));
   if(p.z<321.&&abs(p.x)<9.)rgb=mix(base,rgb,smoothstep(318.9,320.8,p.z));
   if(p.z<315.6&&p.x>32.)rgb=garden;
   if(p.z>333.&&p.z<345.&&abs(p.x)<24.)rgb=path*1.14;
  }
  if(p.z< -318.||abs(p.x)>8.1&&sideRoad<7.){
   float axis=p.z< -318.?abs(p.z+325.):sideRoad;
   float r=p.z< -318.?min(axis,abs(p.x)):axis;
   vec2 cut=vec2(.5+min(8.,r)*.048,(abs(p.x)>axis?p.x:p.z)*.0117);
   rgb=texture(asphalt,cut).rgb;
  }
  // Gravel between the road shoulder and the tyre bay.
  float apron=smoothstep(3.1,4.2,-p.x)*(1.-smoothstep(10.5,11.1,-p.x))*(1.-smoothstep(3.14,3.54,abs(p.z+15.2)));
  vec3 gravel=vec3(.397,.355,.304)*(.51+.84*grain(p.xz*73.)+.19*grain(p.xz*4.));
  rgb=mix(rgb,gravel,apron);
  float forecourt=smoothstep(3.,7.,-p.x)*(1.-smoothstep(6.6,8.6,abs(p.z+108.5)));
  rgb=mix(rgb,texture(asphalt,vec2(.5+sin(p.z*.42)*.12,p.x*.017)).rgb*vec3(.88,.81,.76),forecourt);
  rgb*=1.-.33*(1.-smoothstep(1.,4.7,length(vec2(p.x+12.5,max(0.,abs(p.z+116.)-4.)))));
  if(p.x< -9.&&abs(p.z+116.)<14.)rgb*=.85;
  float strip=clamp((p.z+328.)/164.,0.,3.999);
  vec2 lightUV=vec2((floor(strip)+clamp((p.x+12.)/24.,.002,.998))*.25,fract(strip));
  vec3 plan=textureLod(shadows,lightUV,0.).rgb;
  if(abs(p.z)<319.&&abs(p.x)<11.)rgb*=.33+.67*plan.b;
  rgb*=.855+.226*grain(p.xz*vec2(1.8,.29))+.073*grain(p.xz*33.);
  if(p.x>5.9&&p.x<8.13){
   float d=min(abs(p.z-113.78),abs(p.z-132.28));
   rgb*=1.-.78*(1.-smoothstep(1.63,2.29,d))*(1.-smoothstep(.69,1.06,abs(p.x-7.04)));
  }
  if(abs(p.z)<319.&&abs(p.x)<10.)rgb*=mix(1.,plan.r,.14)*clamp(1.+(plan.g-.502)*1.62,.49,1.35);
  if(p.z<318.&&roadEdge<3.1){
   float pit=smoothstep(.004,.054,-p.y+.008*(grain(p.xz*15.)-.5));
   rgb=mix(rgb,rgb*vec3(.46,.416,.355)+vec3(.079)*grain(p.xz*53.),pit);
  }
  float verge=(1.-smoothstep(316.,319.,p.z))*smoothstep(2.84,3.38,roadEdge)*(1.-smoothstep(3.96,4.35,roadEdge));
  rgb*=mix(vec3(1.),vec3(.95,.86,.81),verge*(.7+.3*sin(p.z*.066)));
  if(distanceEye<17.)rgb*=.86+.18*grain(p.xz*87.)+.1*grain(p.xz*31.);
  if(st.x>4.35&&st.x<5.96&&sideRoad>3.55&&abs(p.z)<318.){
   float edge=min(st.x-4.35,5.96-st.x);
   rgb*=vec3(.87,.833,.79)*(.96+.091*grain(p.xz*2.7));
   rgb*=.73+.27*smoothstep(.03,.095,edge);
   float repair=min(length((p.xz-vec2(5.14,-11.78))/vec2(.26,.41)),length((p.xz-vec2(5.2,8.35))/vec2(.48,1.1)));
   rgb=mix(rgb,vec3(.638,.57,.472)*(.72+.42*grain(p.xz*88.)),1.-smoothstep(.93,1.,repair+.16*grain(p.xz*18.)));
  }
  if(p.z<318.&&roadEdge<2.96){
   float worn=smoothstep(.012,.053,-p.y+.006*grain(p.xz*33.));
   float grit=grain(p.xz*65.);
   float drift=.16*(grain(vec2(.1,p.z*.08))-.5);
   float path=abs(abs(roadEdge-1.54+drift)-.77);
   float polish=(1.-smoothstep(.06,.32,path))*(.4+.6*grain(p.xz*vec2(4.,.23)));
   rgb*=1.-.085*polish;
   rgb+=vec3(.076,.071,.062)*smoothstep(.74,.97,grit)*(1.-smoothstep(4.,14.,distanceEye));
   float crumble=smoothstep(2.64,3.04,roadEdge+.29*(grain(p.xz*7.)-.5));
   rgb=mix(rgb,vec3(.49,.435,.352)*(.59+.8*grit),crumble*.68);
   rgb=mix(rgb,vec3(.546,.47,.38)*(.59+.77*grit),worn);
   rgb*=1.-.33*exp(-abs(p.y+.017)*180.);
  }
  rgb*=1.-.27*smoothstep(6.6,8.35,roadEdge)*(1.-smoothstep(8.35,10.,roadEdge));
  if(abs(p.z+109.44)<4.2 && p.x>5.85 && p.x<8.1){
   float weeds=grain(p.xz*4.83)*.6+grain(p.xz*38.)*.4;
   float path=1.-smoothstep(.42,.79,abs(p.z+109.44+.13*sin(p.x*3.))+.38*(weeds-.5));
   vec3 earth=vec3(.447,.359,.278)*(.53+.45*weeds+.47*grain(p.xz*98.));
   rgb=mix(rgb,mix(garden*.92,earth,path),smoothstep(5.96,6.17,p.x));
   rgb*=.59+.41*smoothstep(.66,.93,length(p.xz-vec2(7.49,-109.44)));
  }
 }else if(k<2.5){
  if(k<1.5)rgb=texture(photos,st/vec2(1024.,1024.)).rgb*c;
  else {
   if(p.x>29.9&&p.x<30.4&&abs(p.z+109.49)<8.7){
    float fleck=grain(p.zy*72.);
    float scuff=grain(p.zy*vec2(4.,2.))*.39+.61*fleck;
    float foot=1.-smoothstep(.0,.44,p.y);
    rgb=mix(rgb,vec3(.34,.183,.092),smoothstep(.61,.803,scuff)*(.33+.67*foot));
    rgb*=.8+.23*smoothstep(.04,.63,p.y);
   }
   // Painted lake on the blue metal fence, including reflected tree line.
   if(p.x< -10.&&p.x> -10.7&&p.z>208.3&&p.z<214.1&&p.y>.16&&p.y<1.38){
    float u=p.z-208.3, v=p.y-.722;
    float wave=.049*(grain(vec2(u*3.,v*73.))-.5);
    float a=abs(v)+(v<0.?wave:0.);
    float trees=.076+.153*grain(vec2(u*2.,1.))+.09*noise(vec2(floor(u*25.),1.));
    vec3 sky=mix(vec3(.24,.57,.83),vec3(.87,.914,.92),smoothstep(.42,.72,grain(vec2(u*1.94,a*7.))));
    rgb=mix(vec3(.105,.257,.244)+.086*grain(p.zy*41.),sky,smoothstep(trees,trees+.018,a));
    if(v<0.)rgb=rgb*vec3(.56,.82,.96)+vec3(.045,.1,.17)+wave;
   }
   float phase=fract((abs(normal.x)>.5?p.z:p.x)*6.9);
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
  float sheet=fract(rib*1.12);
  float overlap=1.-smoothstep(.0,.018+fwidth(rib),min(sheet,1.-sheet));
  float dust=grain(vec2(rib*12.,p.y*.83))*.5+grain(p.xz*.87)*.5;
  rgb*=.76+.10*abs(N.y)+.13*wave*fade+.07*grain(p.xz*4.)+.24*dust-.109*overlap*fade;
  if(p.x>10.&&p.x<27.&&p.z> -118.&&p.z< -101.&&p.y>3.)rgb*=vec3(.674,.744,.836);
  float glint=pow(max(0.,dot(normal,normalize(light-ray))),14.);
  rgb+=glint*vec3(.048,.045,.038)*(.52+.48*wave*fade);
 }else{
  rgb*=.93+.12*grain(vec2(p.x+p.z,p.y)*5.);
 }
 if(k>1.5&&k<4.5){
  vec2 plane=vec2(p.x+p.z,p.y+.13*p.x);
  float streak=grain(plane*vec2(17.,.63))*.36+grain(plane*vec2(1.7,.33))*.45+grain(plane*34.)*.19;
  rgb*=.768+.402*streak+.061*grain(plane*65.);
  rgb=mix(rgb,vec3(.392,.295,.206),smoothstep(.53,.79,streak)*.42*(1.-smoothstep(.02,.43,p.y)));
 }
 if(dentCount>0&&distanceEye<32.&&(k==2.||k==3.||k==4.||k==13.||k==17.)){
  for(int j=0;j<24;j++){
   if(j>=dentCount)break;
   vec3 d=p-dents[j];
   float r=length(d);
   if(r<.165){
    float h=r/.165;
    vec3 T=d-dot(d,normal)*normal;
    float edge=exp(-pow(abs(h-.648)*10.,2.));
    normal=normalize(normal+T*(edge*2.3-7.*(1.-h)));
    sunDot=max(0.,dot(normal,light));
    float fold=dot(normal,normalize(light-ray));
    rgb*=.35+.65*smoothstep(.04,.77,h)+.24*edge;
    rgb+=vec3(.39,.335,.268)*pow(max(0.,fold),14.)*(1.-h);
    rgb+=.096*edge*grain(p.zy*173.);
    rgb+=vec3(.39,.363,.321)*(1.-smoothstep(.01,.038,r+.018*grain(p.zy*177.)));
   }
  }
 }
 // Fine relief is view-dependent and fades before its frequency aliases.
 vec3 flatN=normal;
 float spec=0.;
 if(economical==0 && distanceEye<22. && (k<.5||k==2.||k==3.||k==9.||k==17.||k==18.||k==20.)){
  float fade=1.-smoothstep(6.,22.,distanceEye);
  bool road=k<.5||k==20.;
  vec3 T=abs(normal.x)>.67?vec3(0,0,1):vec3(1,0,0);
  T=normalize(T-normal*dot(normal,T));
  vec3 B=cross(normal,T);
  vec2 uv=road?p.xz:vec2(dot(p,T),p.y);
  float ribs=k==2.||k==3.?sin(uv.x*43.35)*.27:0.;
  float lap=k==18.?smoothstep(.68,.99,fract(p.y*8.33))*.35:0.;
  vec2 micro=vec2(grain(uv*vec2(71.,30.)),grain(uv*vec2(21.,58.)))-.5;
  micro*=road?.32:.16;
  normal=normalize(normal+fade*(T*(ribs+micro.x)+B*(lap+micro.y)));
  sunDot=max(0.,dot(normal,light));
  float rough=k==17.?.32:road?.7:.53;
  spec=fade*pow(max(0.,dot(normal,normalize(light-ray))),mix(95.,9.,rough))*(1.-rough)*.24;
 }
 // Join the side lanes to the main carriageway with worn, flared mouths.
 if(k<.5&&!winter&&p.z<316.){
  float axis=min(abs(p.z+325.),min(abs(p.z+74.),p.x>0.?abs(p.z-46.):500.));
  float across=abs(p.x);
  float mouth=1.-smoothstep(2.95,6.65,across);
  float width=(p.z< -318.?3.12:p.z<0.?2.79:2.55)+mouth*mouth*1.72;
  float shoulder=axis-width+.29*(grain(p.xz*2.7)-.5);
  float influence=smoothstep(2.5,3.18,across)*(1.-smoothstep(5.85,7.,axis));
  vec3 lane=texture(asphalt,vec2(.5+axis*.045,p.x*.012)).rgb;
  float gravel=grain(p.xz*55.)*.4+grain(p.xz*6.)*.6;
  vec3 lip=vec3(.39,.347,.281)*(.58+.84*gravel);
  vec3 edge=mix(lip,vec3(.28,.335,.164)*(.6+gravel),smoothstep(.45,2.,shoulder));
  float wheel=abs(axis-1.11-.18*mouth);
  lane*=.97+.1*gravel-.105*(1.-smoothstep(.04,.31,wheel));
  rgb=mix(rgb,mix(lane,edge,smoothstep(-.16,.22,shoulder)),influence);
 }
 float lit=transmission(p,flatN);
 if(k<.5||k>10.5)lit*=bodyShadow(p.xz);
 vec3 indirect=mix(vec3(.68,.725,.816),vec3(.845,.885,.944),max(normal.y,0.));
 vec3 direct=vec3(.675,.603,.482)*lit*sunDot;
 if(weatherMode==3.){
  indirect*=vec3(.786,.781,.813);
  direct*=vec3(1.439,1.146,.84);
 }else if(weatherMode==1.){
  indirect*=vec3(.81,.758,.81);
  direct*=vec3(1.49,1.09,.702);
 }else if(weatherMode==2.){
  indirect*=vec3(.876,.937,1.);
  direct*=.43;
 }
 if(k<.5)indirect-=.078;
 if(k<9.5||k>10.5)rgb*=indirect+direct;
 else rgb*=.78+.22*lit;
 rgb+=lit*spec*vec3(1.,.945,.84);
 rgb*=.64+.36*smoothstep(-.1,.54,p.y+float(k<.5));
 rgb=mix(vec3(dot(rgb,vec3(.299,.587,.114))),rgb,.932);
 if(weatherMode==2.&&k<.5&&abs(p.x)<4.25){
  float wet=1.-smoothstep(2.94,4.21,abs(p.x));
  float pool=smoothstep(.48,.72,grain(p.xz*vec2(1.31,.32))*.83+grain(p.xz*2.7)*.17-p.y*2.);
  vec3 refl=reflect(ray,normalize(vec3(.029*(grain(p.xz*9.)-.5),1.,.024*(grain(p.xz*13.)-.5))));
  rgb=mix(rgb*.72,skyColor(refl)*(.56+.42*lit),wet*(.043+.49*pool)*pow(1.-max(0.,-ray.y),1.75));
 }
 if(winter){
  float grit=grain(p.xz*32.);
  vec3 snow=vec3(.55,.676,.843)*(.76+.14*grain(p.xz*1.52)+.11*grit+.08*grain(p.xz*9.));
  snow*=.72+.28*lit;
  snow*=.82+.18*abs(normal.y)+.21*normal.x+.064*normal.z;
  snow+=vec3(.18,.17,.13)*smoothstep(.903,.97,noise(floor(p.xz*211.)))*max(0.,1.-distanceEye/13.);
  if(k<.5||k>19.5){
   float track=1.-smoothstep(.091,.184,abs(abs(p.x)-1.44+.046*sin(p.z*.64)+.056*(grit-.5)));
   float compacted=(1.-smoothstep(2.77,3.32,abs(p.x)+.31*grit))*(.21+.18*track+.092*grain(p.xz*vec2(8.,1.4)));
   float crossDist=min(abs(p.z+325.),min(abs(p.z+74.),p.x>0.?abs(p.z-46.):500.));
   float turn=1.-smoothstep(3.,6.5,abs(p.x));
   float width=(p.z< -318.?3.12:p.z<0.?2.79:2.55)+turn*turn*1.72;
   float strip=1.-smoothstep(width-.28,width+.22,crossDist+.14*(grit-.5));
   float sideTrack=1.-smoothstep(.093,.218,abs(crossDist-1.14-.2*turn+.037*sin(p.x*1.1)));
   compacted=max(compacted,strip*(.2+.22*sideTrack+.085*grain(p.zx*vec2(8.,1.4))));
   float pools=.105*pow(.5+.5*cos(p.z*.206),5.)*(1.-smoothstep(1.,6.,abs(p.x-3.)));
   if(economical==0&&distanceEye<23.){
    float wind=grain(p.xz*vec2(6.7,1.3)+grit*.15);
    float tyre=smoothstep(.35,.68,fract((p.z+abs(p.x-1.42)*.54)*11.));
    snow*=.89+.19*wind-.10*tyre*track*(1.-smoothstep(4.,12.,distanceEye));
    snow*=1.-.19*smoothstep(2.42,3.38,abs(p.x))*(1.-smoothstep(3.49,4.14,abs(p.x)))*grit;
   }
   float porch=1.-smoothstep(.1,4.2,length((p.xz-vec2(7.85,-109.44))*vec2(.72,1.31)));
   float kiosk=1.-smoothstep(.2,8.,length(p.xz-vec2(12.,336.)));
   rgb=snow*(1.-compacted)*vec3(.83,.88,.97)+vec3(1.,.51,.124)*(pools+(.3*porch+.39*kiosk)*(.73+.34*grit));
   if(k>19.5){
    vec2 uv=(p.xz-stainBase)/16.;
    if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
     float dye=texture(stainMap,uv).r;
     float strength=smoothstep(.044,.69,dye*(.74+.42*grit));
     vec3 yellow=mix(vec3(.926,.834,.315),vec3(.745,.569,.067),dye);
     rgb=mix(rgb,yellow*(.68+.21*lit+.2*grit),strength*.94);
    }
   }
   if(k<.5)rgb*=.73+.27*smoothstep(-.046,.013,p.y);
  }else if(k>9.5&&k<10.5){
   float house=noise(floor(vec2(p.z*.093,p.x*.108)));
   float glow=grain(vec2(p.z*1.47,p.y*.25));
   rgb*=vec3(.48,.54,.67);
   if(house>.28||abs(p.z+110.)<8.){
    float folds=.64+.12*cos((p.x+p.z)*23.)+.19*glow+.071*sin(p.z*3.);
    folds*=.81+.19*smoothstep(.1,.45,abs(st.x-.5));
    // Curtains with a cooler, translucent rim of frost at the frame.
    float rim=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
    vec2 q=vec2(p.x+p.z,p.y);
    float lace=grain(q*vec2(63.,94.))*.65+grain(q*18.)*.35;
    float ice=1.-smoothstep(.0,.13,rim+.125*(lace-.48));
    float shadow=mix(.66,1.,smoothstep(.0,.21,st.y));
    rgb=mix(rgb,vec3(1.34,.752,.302)*folds*shadow,.86);
    rgb=mix(rgb,vec3(.62,.741,.881)*(.65+.45*lace),ice*.58);
    float u=st.x*4.;
    float v=(st.y-.78+.105*sin(st.x*3.14159))*10.;
    float d=length(vec2(fract(u)-.5,v));
    vec3 bulb=mix(vec3(.35,.8,1.),vec3(1.,.4,.148),step(.36,noise(vec2(floor(u),floor(p.z)))));
    rgb+=(.75+.25*sin(clockTime*2.+floor(u)))*bulb*(.72*exp(-d*d*4.)+1.62*exp(-d*d*39.));
   }
  }else{
   float cap=smoothstep(.45,.95,abs(normal.y))*(1.-smoothstep(.06,.32,p.y)*float(k<2.5));
   if(k>2.5&&k<3.5)cap=.93;
   if(k>15.5&&k<16.5)cap=0.;
   rgb=mix(rgb*vec3(.45,.48,.614),snow*.93,cap);
  }
  if(k>1.5&&k<10.&&p.y<4.4){
   float halo=1.-smoothstep(.08,2.1,length((p-vec3(8.05,1.92,-109.44))*vec3(1.35,.86,1.15)));
   rgb+=vec3(.23,.105,.036)*halo;
  }
  // Local spill from actual panes, strongest just below the sill.
  if(lightCount>0&&k!=10.&&distanceEye<24.){
   float radiance=0.;
   for(int i=0;i<6;i++){
    if(i>=lightCount)break;
    vec3 d=windowsNear[i]-p;
    float r2=dot(d,d);
    float a=clamp(1.-r2/15.,0.,1.);
    radiance+=a*a*(.12+max(0.,dot(normal,d))*inversesqrt(.05+r2))/(1.+.62*r2);
   }
   rgb+=vec3(.69,.31,.088)*min(.88,radiance)*(1.-smoothstep(14.,24.,distanceEye));
  }
  rgb=mix(rgb,haze,1.-exp(-distanceEye*.0043));
  rgb+=.026*(noise(gl_FragCoord.xy+floor(clockTime*15.))-.5);
  color=vec4(rgb,1.);return;
 }
 float mist=1.-exp(-max(0.,distanceEye-9.)*(weatherMode==2.?.007:.0033));
 rgb=mix(rgb,haze,mist);
 rgb+=vec3(1.,.683,.367)*pow(max(0.,dot(ray,light)),11.)*(weatherMode==1.?.22:.052);
 if(weatherMode==3.)rgb+=vec3(.243,.138,.057)*pow(max(0.,dot(ray,light)),8.);
 rgb=rgb*(1.073+.115*rgb)/(.996+.335*rgb*rgb);
 rgb=pow(max(vec3(0.),rgb),vec3(1.042,1.047,1.043))+.017;
 color=vec4(rgb,1.);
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
 // Separate the carriageway, each frontage, and distant scenery. Keep
 // moving flakes and the skyline independent of their source positions.
 const cx=(triangle[0]+triangle[9]+triangle[18])/3
 const band=cx< -27?0:cx< -6?1:cx<6?2:cx<27?3:4
 const station=Math.floor((triangle[2]+triangle[11]+triangle[20])/60)
 let k=station*8+band
 if(m===5||m>=21)k=999
 else if(m===0)k=v<0?3000+station:2000+station*8+band
 else if(m===15)k=5000+station
 else if(m===4||m===17){
  const extent=Math.max(Math.abs(triangle[0]-triangle[9]),Math.abs(triangle[0]-triangle[18]),Math.abs(triangle[9]-triangle[18]),
   Math.abs(triangle[1]-triangle[10]),Math.abs(triangle[1]-triangle[19]),Math.abs(triangle[10]-triangle[19]),
   Math.abs(triangle[2]-triangle[11]),Math.abs(triangle[2]-triangle[20]),Math.abs(triangle[11]-triangle[20]))
  if(extent<.29)k+=4000
 }
 let parts=chunks.get(k)
 if(!parts)chunks.set(k,parts=[])
 let part=parts[parts.length-1]
 if(!part||part.n===part.arr.length)parts.push(part={arr:new Float32Array(27*512),n:0})
 part.arr.set(triangle,part.n);part.n+=27;total+=27;used=0
}}
const barriers=[],gates=[],posts=[],metal=[.22,.21,.19],cement=[.59,.55,.49]
// Wheel tracks and local depressions estimated from the panorama road strips.
const garageList=/*GARAGES*/
const crossings=garageList.filter(r=>!r[0]).map(([,q,w])=>[q,w/2])
crossings.push([-200,1.87],[-166,1.67],[-142.87,1.58],[-109.5,1.5],[-49,1.66],[31,2],[118,2.26],[193.5,2],[251,1.58],[277,2.2])
const scars=[
 [-1.22,-260,.31,.51,.041],[1.73,-237,.42,.76,.048],[-.65,-184.8,.34,.69,.038],
 [1.07,-157.4,.31,.43,.037],[1.47,-156.85,.22,.52,.034],[-1.4,-135.2,.26,.81,.039],
 [.87,-95.2,.35,.58,.04],[-1.53,-19.9,.26,.39,.033],[.37,21.6,.33,.79,.05],
 [1.64,83.5,.345,.57,.047],[-1.56,101,.26,.47,.033],[-.91,215.94,.215,.742,.051],
 [-1.21,216.37,.19,.32,.034],[1.49,238,.28,.61,.038],[-.98,260,.38,.42,.045],[.69,308,.29,.8,.034],
 [-.94,-79.2,.19,.28,.036],[-.44,-79.08,.245,.31,.043],[.07,-79.12,.24,.25,.034],
 [-.75,-75.87,.35,.27,.055],[.42,-47.6,.176,.47,.036],[.14,-45.33,.16,.28,.038],
 [-.21,-39.2,.21,.23,.033],[.09,-36.3,.19,.44,.038],[.24,-34.8,.167,.32,.034],
 [1.97,124.4,.31,.36,.065],[1.26,121.95,.36,.47,.044],[-1.68,125.94,.18,.63,.039],
 [-1.34,124.78,.36,.52,.039],[.04,118.3,.22,.48,.034],
 [-.8,-307,.61,1.3,.048],[.25,-282,.91,.72,.041],[1.2,-205,.49,1.06,.039],[-.65,-120,.56,.82,.038],[.6,-54,.8,1.52,.047],[-.68,-8,.81,.94,.062],[-.96,.1,.76,1.24,.058],[.77,51,.93,1.37,.054],[.11,53.35,.8,1.61,.062],[-.27,60.9,1.07,1.83,.069],[-.88,121,.29,.51,.035],[-.64,124.4,.285,.44,.041],[.53,154.6,.59,1.08,.044],[.21,187,.79,1.37,.052],[-.49,281,.63,.94,.043]]
function rut(a,b){
 if(Math.abs(a)>3.15)return 0
 let y=-.021*Math.exp(-(((Math.abs(a)-1.54)/.45)**2))*(1+.43*Math.cos(b*.34))
 for(const [x,z,w,d,h] of scars){
  if(Math.abs(z-b)>d)continue
  let q=((x-a)/w)**2+((z-b)/d)**2+.123*Math.sin(a*19+b*7)+.095*Math.cos(a*11-b*17)
  if(q<1)y-=h*(1-smooth((q-.28)/.72))
 }
 return y
}
// Station along Yunosti, lateral shift, rise, widening on street side.
// Approximate cross sections. Heights in metres, interpolated between observations.
const walkSections=[
 [-320,0,0,0],[-317,0,.07,0],[-292,.04,.067,0],[-263,-.05,.035,.06],
 [-235,.05,.083,0],[-201,0,.066,.03],[-194,.05,.085,0],[-177,.02,.042,0],
 [-156,-.02,.054,.04],[-125,.03,.067,0],[-113,0,.045,0],[-108,0,.052,0],
 [-97,-.035,.051,0],[-85,.02,.073,.02],[-80,.02,.055,.04],[-78.35,0,0,0],
 [-69.4,0,0,0],[-67.8,-.25,.072,.44],[-65.1,-.28,.074,.47],[-62.6,-.13,.061,.17],
 [-61,.02,.058,0],[-51,.02,.025,0],[-32,-.05,.044,.04],[-19,0,.05,0],
 [-13,0,.042,0],[6,.02,.045,0],[22,.055,.035,0],[38.8,0,.064,0],
 [41.65,0,.079,0],[41.95,0,0,0],[50.18,0,0,0],[50.58,.075,.09,.07],
 [53,.06,.076,.04],[66,.08,.028,0],[79,.045,.023,0],[94,-.01,.047,.03],
 [111,.03,.037,0],[128,-.04,.061,.04],[140,.02,.057,0],[163,0,.028,0],
 [192,.05,.084,0],[218,.02,.05,.06],[245,-.04,.069,0],[284,.05,.058,0],
 [309,.01,.091,.03],[317,0,0,0]
]
function walkSection(z){
 let lo=0,hi=walkSections.length-1
 while(hi-lo>1){let m=(lo+hi)>>1;if(walkSections[m][0]<z)lo=m;else hi=m}
 const a=walkSections[lo],b=walkSections[hi],t=clamp((z-a[0])/(b[0]-a[0]),0,1)
 const shift=a[1]+(b[1]-a[1])*t,w=a[3]+(b[3]-a[3])*t
 const rise=a[2]+(b[2]-a[2])*t
 let drop=0
 for(const [q,d] of crossings)drop=Math.max(drop,smooth((d+.93-Math.abs(q-z))/1.21))
 const weave=.027*Math.sin(z*.79)+.014*Math.cos(z*1.86)
 const uneven=.009*Math.sin(z*1.09)+.005*Math.sin(z*2.83)
 return [4.35+shift-w+weave,5.96+shift+weave*.66,rise+Math.min(1,rise*24)*(uneven*(1-drop)+(.024-rise)*drop)]
}
const serviceCovers=[[6.91,-150.2,.39,.163],[3.89,-196.5,.345,.034],[-6.56,67.1,.327,.019],[-6.94,117.8,.35,.027]]
const pump=[-8.16,-85.55],pump5=[-8.55,218]
const spurs=[[-81.32,-79.82,2.77],[39.24,40.86,2.81]]
const insert18=(x,z)=>x>=4.4&&x<=5.91&&z>=-111.08-.04*(x-4.4)/1.51&&z<=-107.98+.07*(x-4.4)/1.51
function surface(x,z,S=walkSection(z)){
 const [l,r,h]=S
 const ax=Math.abs(x)
 const track=.008*Math.cos(z*.57+x*.45)+.012*Math.sin(1.2*z+x)*smooth((ax-3)/2)
 let y=rut(x,z)+.024*Math.exp(-x*x*.23)+track
 if(ax<3.25)y+=.013*Math.sin(z*.89+x*.25)*smooth((3.25-ax)/.67)
 if(x>2.65&&x<6.45&&h>0){
  const k=smooth((x-l+.068)/.136)*smooth((r+.068-x)/.136)
  const slab=h+.013*(x-l)+.0035*Math.sin(z*1.72)+.002*Math.cos(z*4.5)
  y+=(slab-y)*k
 }
 const offset=Math.min(Math.abs(z+325),Math.abs(z+74),x>0?Math.abs(z-46):500)
 if(offset<4.2&&ax>2.65){
  const crown=.025*Math.exp(-offset*offset*.24)+.006*Math.sin(x*1.19)
  y+=(crown-y)*smooth((ax-2.65)/1.31)*smooth((4.2-offset)/1.26)
 }
 return y
}
// Walking, falling and static meshes use the same height references.
let snowReady=false,weatherMode=4
function level(x,z){
 const base=baseLevel(x,z)
 return snowReady&&weatherMode===4?Math.max(base,snowHeight(x,z)):base
}
function baseLevel(x,z){
 if(z<335.78&&Math.abs(x)<49&&z>333.76)return .075
 if(Math.abs(x-10.6)<3.22&&z>335.78&&z<338.72||Math.abs(x-41.8)<3.22&&z>313.73&&z<316.67)return .096
 if(x>26&&x<30.36&&z> -118&&z< -101)return x>27.53?.05:.01
 if(x>14.55&&x<15.76&&z>341.05&&z<343.35)return .155
 if(x>13.29&&x<14.55&&z>338.91&&z<344.24)return .051
 let y=surface(x,z)
 const [l,r,h]=walkSection(z)
 if(h>0&&Math.min(Math.abs(x-l),Math.abs(x-r))<.058)y=Math.max(y,surface(x<5?l+.068:r-.068,z)+.011+.005*Math.cos(z*1.87))
 if(insert18(x,z))y=Math.max(y,.077+.006*(x-4.4)/1.51)
 for(const q of [-173.8,-171.3,-168.8,-198.3,-296.6,-294.1])if(Math.abs(z-q)<1.235&&Math.abs(x-5.15)<.748)y=Math.max(y,.077)
 if([pump,pump5].some(([a,b])=>Math.abs(x-a)<=1.05&&Math.abs(z-b)<=1.23))y=Math.max(y,.079)
 for(const [a,b,r,h] of serviceCovers)if(Math.hypot(x-a,z-b)<r+.053)y=surface(a,b)+h
 for(const [u,v,x0] of spurs)if(z>=u&&z<=v&&x>=x0&&x<=4.36)y=Math.max(y,.022+.028*(x-x0)/(4.36-x0))
 if(Math.hypot((x-7.57)/.79,(z+109.44)/.76)<1&&x<8.1)y=.123+.035*(x-7.57)
 if(x>=-9.78&&x<=-5.45&&z> -81.15&&z< -76.82){
  const r=Math.hypot(x+9.78,z+81.15)
  if(r>=2.7&&r<=4.33)y=.073
 }
 if(x< -9.78&&x>=-32&&z>=-78.45&&z<=-76.82)y=.073
 if(x>6.04&&x<8.1&&z>-18.12&&z<-12.68)y=Math.max(y,.06)
 if(x>=6.02&&x<=8.07&&z>108&&z<117.15)y=Math.max(y,.051)
 return driveLevel(x,z,y)
}
let fenceShape=null
function face(points,col,kind=4,uv=[[0,0],[0,0],[0,0],[0,0]]){
 if(fenceShape)points=points.map(fenceShape)
 for(let i of points.length===3?[0,1,2]:[0,1,2,0,2,3])verts.push(...points[i],...uv[i],...col,kind)
}
function box(a,y,b,w,h,d,c,kind=4){
 const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[a+i*w/2,y,b+j*d/2])
 const top=ring.map(([i,v,j])=>[i,v+h,j])
 face(top,c,kind)
 ring.forEach((v,i)=>{let j=(i+1)%4;face([v,ring[j],top[j],top[i]],c.map(t=>t*(i%2?.76:1)),kind)})
}
function wall(a,b,u,v,h,col,block=true){
 face([[a,-.2,b],[u,-.2,v],[u,h,v],[a,h,b]],col)
 if(block)barriers.push([a,b,u,v])
}
function tex(l,t,r,b){return [[l,b],[r,b],[r,t],[l,t]]}
const white=[1.17,1.17,1.17]
// Texture coordinates follow the same breaks as the pavement geometry.
const stations=new Set(walkSections.map(row=>row[0]))
for(let z=-408;z<=414;z+=.5)stations.add(z)
for(const [,z,,d] of scars)for(let v=z-d-.24;v<z+d+.3;v+=.12)stations.add(+v.toFixed(3))
const cuts=[...stations].sort((a,b)=>a-b)
function stripAt(z){
 const S=walkSection(z),[l,r]=S,pts=[]
 const add=(x,ref=x)=>pts.push([x,surface(x,z,S),z,ref])
 for(const x of [-155,-60,-14,-9,-7,-5,-3.18])add(x)
 const fine=scars.some(([x,q,w,d])=>Math.abs(z-q)<d+.45)
 if(fine){for(let i=-20;i<=20;i++)add(i*.15)}
 else for(const x of [-2.57,-2.14,-1.53,-.94,0,.94,1.53,2.14,2.57])add(x)
 add(3.18)
 for(const t of [-.068,0,.068])add(l+t,4.35+t)
 add((r+l)/2,5.15)
 for(const t of [-.068,0,.068])add(r+t,5.96+t)
 for(const x of [7,9,14,60,155])add(x)
 return pts
}
{
 // Identical cross-sections at every 20 m seam allow any pair of LODs.
 function row(z,far){
  const full=stripAt(z)
  if(!far||z%20===0)return full
  return full.filter(p=>Math.abs(p[3])>=3.18||p[3]===0)
 }
 for(const far of [false,true]){
 let A=row(cuts[0],far)
 for(const z of cuts.slice(1)){
  if(far&&z%2!==0&&z!==cuts[cuts.length-1])continue
  const B=row(z,far)
  // Stitch unequal sample counts at the ends of the high-detail patches.
  let i=0,j=0
  while(i<A.length-1||j<B.length-1){
   const u=A[i+1]?.[3]??Infinity,v=B[j+1]?.[3]??Infinity
   const poly=[A[i]]
   if(u<=v)poly.push(A[++i])
   if(v<=u)poly.push(B[j+1])
   poly.push(B[j])
   if(v<=u)j++
   face(poly.map(p=>p.slice(0,3)),white,0,poly.map(p=>[p[3],far?-1:0]))
  }
  A=B
 }
 }
}
// Blender triangles are packed as centimetres and linear material identifiers.
function loadBuildings(encoded){
 const raw=atob(encoded),i16=i=>((raw.charCodeAt(i)|(raw.charCodeAt(i+1)<<8))<<16)>>16
 // The exporter emits two triangles for each light strip or pane.
 for(let i=0;i<raw.length;){
  const k=raw.charCodeAt(i+9),quad=k===10||k===19
  let lo=Infinity,hi=-Infinity,Y=Infinity,H=-Infinity
  const axis=quad&&Math.abs(i16(i)-i16(i+10))+Math.abs(i16(i)-i16(i+20))>Math.abs(i16(i+4)-i16(i+14))+Math.abs(i16(i+4)-i16(i+24))?0:4
  if(quad)for(let j=i;j<i+60;j+=10){
   const u=i16(j+axis),h=i16(j+2)
   lo=Math.min(lo,u);hi=Math.max(hi,u);Y=Math.min(Y,h);H=Math.max(H,h)
  }
  const end=i+(quad?60:30)
  for(;i<end;i+=10){
   let u=0,v=0
   if(quad){
    u=(i16(i+axis)-lo)/(hi-lo||1)
    if(k===19){
     // The two vertices at each end share the same horizontal position.
     const start=end-60
     let min=Infinity
     for(let j=start;j<end;j+=10)if(i16(j+axis)===i16(i+axis))min=Math.min(min,i16(j+2))
     v=(i16(i+2)-min)/24
    }else v=(i16(i+2)-Y)/(H-Y||1)
   }
   verts.push(i16(i)/100,i16(i+2)/100,i16(i+4)/100,u,v,raw.charCodeAt(i+6)/255,raw.charCodeAt(i+7)/255,raw.charCodeAt(i+8)/255,k)
  }
 }
}
loadBuildings('/*BUILDINGS*/')
// Individual concrete kerbstones, including bevels, joints and occasional broken corners.
function kerb(A,B,n){
 const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz)
 const tint=.87+.093*Math.sin(n*17.4)
 const profile=[[-.057,-.159],[-.057,-.018],[-.041,0],[.045,0],[.057,-.012],[.057,-.159]]
 const end=(p,sign)=>profile.map(([w,h],i)=>{
  const chip=(n%13===2&&sign>0||n%9===4&&sign<0)&&(i===2||i===3)?.041+.023*Math.sin(n):0
  const gap=sign*(.006+chip)
  return [p[0]+(w*dz+gap*dx)/len,p[1]+h-chip*.47+.006*Math.cos(n*5.2+sign),p[2]+(-w*dx+gap*dz)/len]
 })
 const L=end(A,1),R=end(B,-1)
 for(let i=0;i<5;i++)face([L[i],R[i],R[i+1],L[i+1]],cement.map(v=>v*tint*(i===2?1.14:.88)),11)
 for(const e of [L,R])face([e[0],e[2],e[3],e[5]],cement.map(v=>v*.61))
}
for(const [u,v] of [[-319,-78.35],[-69.4,41.73],[50.36,316]]){
 for(let side of [0,1]){
  const pos=z=>{
   const S=walkSection(z),x=S[side]
   return [x,surface(x+(side?-.068:.068),z,S)+.011+.005*Math.cos(z*1.87),z]
  }
  const breaks=[u,...walkSections.map(p=>p[0]).filter(z=>z>u&&z<v),v]
  for(let j=1;j<breaks.length;j++){
   const a=breaks[j-1],d=breaks[j]-a,N=Math.ceil(d/1.49)
   for(let i=0;i<N;i++)kerb(pos(a+i*d/N),pos(a+(i+1)*d/N),Math.round(320+a)+i+side)
  }
 }
}
for(const [u,v,x] of spurs){
 face([[x,.022,u],[4.35,.05,u],[4.35,.05,v],[x,.022,v]],[.44,.385,.329],11)
 for(const z of [u,v])kerb([x,.049,z],[4.31,.073,z],Math.round(z))
}
// Short curved walk on the pump corner, tapering into the side street.
{
 const pt=(i,r,y)=>[-9.78+r*Math.sin(i*PI/24),y,-81.15+r*Math.cos(i*PI/24)]
 face([[-32,.073,-78.45],[-32,.073,-76.82],pt(0,4.33,.073),pt(0,2.7,.073)],[.421,.383,.333],11)
 for(let z of [-78.45,-76.82])for(let i=0;i<16;i++)kerb([-9.78-i*1.39,.111,z],[-9.78-(i+1)*1.39,.111,z],i)
 for(let i=0;i<12;i++){
  face([pt(i,2.7,.073),pt(i,4.33,.073),pt(i+1,4.33,.073),pt(i+1,2.7,.073)],[.421,.383,.333],11)
  for(const r of [2.7,4.33])kerb(pt(i,r,.111),pt(i+1,r,.111),i)
 }
 face([pt(12,2.7,.073),pt(12,4.33,.073),[-5.45,.003,-82.3],[-7.08,.003,-82.3]],[.41,.38,.35],11)
}
// At no. 18 the concrete insert crosses the path at a slight angle.
const corners18=[[5.91,.083,-111.12],[5.91,.083,-107.91],[4.4,.077,-107.98],[4.4,.077,-111.08]]
face(corners18,[.99,.939,.87],1,[[412,327],[1011,327],[1011,504],[412,504]])
for(let i=0;i<4;i++){
 const a=corners18[i],b=corners18[(i+1)%4]
 face([a,b,[b[0],.014,b[2]],[a[0],.014,a[2]]],[.37,.336,.28])
}
for(const z of [-173.8,-171.3,-168.8,-198.3,-296.6,-294.1]){
 box(5.15,.016,z,1.496,.061,2.469,[.64,.581,.49])
}

// Fronts run from Michurina to Yangelya. Each surveyed length has its own infill,
// height, colour, driveway position and leaf design. Occluded stretches are estimated.
const survey=[
[
 [-320,-303,'sheet','285641',1.82,-311,'split'],
 [-303,-281,'point','925d36',1.52,-291,'picket'],
 [-281,-257,'sheet','441e21',2.05,-264,'split'],
 [-257,-237.6,'wine','7a3a31',1.76,-247,'arch'],
 [-237.6,-215.2,'sheet','21572d',1.82,-222.7,'curve'],
 [-215.2,-183.5,'brick','a74d36',1.32,-200,'ribs'],
 [-183.5,-179.9,'aged','817059',1.32],[-179.9,-169.4,'low','837669',.659],[-169.4,-161,'sheet','b5afa0',1.91,-166,'split'],
 [-161,-155.64,'aged','524038',1.53],[-140.3,-138,'aged','45312a',1.36],
 [-138,-119.55,'square','392821',1.48],
 [-119.55,-116.6,'sheet','453129',1.89,-117.62,'oxide'],
 [-103.18,-99,'sheet','4b2b21',1.54,-101.86,'oxide'],[-99,-78.3,'aged','534031',1.51,-97.23,'timber'],
 [-69.3,-53,'aged','573f32',1.51,-60,'split'],[-53,-39,'sheet','254748',1.74,-49,'steel'],
 [-39,-20,'point','663c2d',1.45,-33,'split'],
 [-20,-14.12,'aged','584029',1.55],[-14.12,-2,'forged','282329',1.31,-4.22,'iron'],
 [-2,11,'sheet','382c2a',1.94,5,'ribs'],[11,19,'sheet','402b29',1.88],
 [19,41.8,'edged','48222c',1.85,31,'split'],
 [50.3,82,'blue','31588d',2.03],
 [82,103,'low','70a3a6',.72],
 [103,124.4,'sheet','7c848a',1.94,118,'slide'],
 [124.4,147.2,'point','422821',1.58],[147.2,161,'rail','383334',1.39,156,'iron'],
 [161,179,'rail','473531',1.23,164,'iron'],
 [179,202,'brick','9f4b39',1.57,193.5,'wicket'],
 [202,222,'sheet','742d34',1.53,215,'wicket'],
 [222,242,'sheet','154936',1.91,232,'steel'],
 [242,261,'aged','542a27',1.86,251,'wicket'],
 [261,287,'white','732d38',1.82,277,'slide'],
 [287,306.2,'sheet','898988',2.12,303.4,'steel']
],[
 [-319,-290,'block','8d735a',1.98,-303,'steel'],
 [-290,-272,'log','694532',1.86,-275,'ribs'],[-272,-264,'sheet','665245',1.87],
 [-264,-254,'log','554334',1.58,-259,'split'],[-254,-231,'site','8b8178',1.85],
 [-231,-208,'site','8c9295',1.55,-222,'steel'],
 [-208,-205.9,'sheet','858589',1.95],
 [-172.8,-134,'sheet','492121',1.79,-145,'wicket'],
 [-134,-128,'aged','725a49',1.62],
 [-103,-78.4,'sheet','621e24',1.93,-95,'steel'],
 [-69.4,-53,'point','733927',1.61,-60,'slats'],[-53,-44,'aged','5b4638',1.37],
 [-44,-24,'aged','706761',1.59,-32,'wicket'],
 [-24,-19.84,'aged','685241',1.43],[-10.07,-2,'rail','9ca49a',.84,-8,'iron'],
 [-2,12,'aged','716452',1.74,7,'split'],[12,20,'sheet','1f4239',2.14,16,'wicket'],
 [20,53,'sheet','235449',1.52,22.4,'wicket'],
 [53,58,'sheet','573930',1.66],[58,79,'aged','807162',1.46,65,'picket'],
 [79,102,'sheet','8c8981',1.79,86,'split'],
 [102,125,'sheet','492826',1.79,113,'slide'],
 [125,145,'sheet','26458c',1.34,137,'split'],
 [145,163,'block','948d79',1.73,159,'steel'],
 [163,181,'sheet','264136',1.73,174,'split'],
 [181,208,'point','482822',1.67,198,'wicket'],
 [208,221,'base','3d83a2',1.42,212,'slide'],
 [221,242,'aged','72634e',1.68,231,'wicket'],
 [242,258,'point','5b402c',1.5,253,'split'],
 [258,275,'point','755137',1.79,263,'picket'],
 [275,289,'block','898074',1.74,283,'split'],
 [289,298,'sheet','357682',1.94,294,'wicket'],[298,313,'rail','453937',.38]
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
  const q=l+(r-l)*(i+.5)/count,b=(mode==='aged'?.446+.029*Math.cos(21*q):mode==='low'?.284:.415)*(r-l)/count
  const variation=Math.sin(q*45.4),H=h+(mode==='aged'?.081*variation+.075*Math.sin(q*1.46):0)
  const freeSpace=(r-l)/count*.5-b
  const drift=Math.min(.91*freeSpace,mode==='aged'?.018:mode==='low'?.015:.006)*Math.sin(q*16.754)
  const tint=c.map(v=>v*(1+.147*variation+.066*Math.sin(q*3.71)))
  const bevel=mode==='aged'?.012*Math.sin(61*q):.003
  const back=a+(mode==='low'?.022:.038)*Math.sign(a)
  const P=(x,t,top)=>[x,top?H+t*bevel:.025,q+t*b+(top?drift:0)]
  const front=[P(a,-1,0),P(a,1,0),P(a,1,1),P(a,-1,1)]
  face(front,tint,9)
  if(mode==='point')face([front[3],[a,H+.079,q+drift],front[2]],tint)
  for(const t of [-1,1])face([P(a,t,0),P(back,t,0),P(back,t,1),P(a,t,1)],tint.map(v=>v*.68))
  face([front[3],P(back,-1,1),P(back,1,1),front[2]],tint)
  if(mode==='aged'&&i%3===0){
   const x=a-.003*Math.sign(a),z=q+drift+b*.26
   face([[x,H-.005,z-.005],[x,H-.005,z+.008],[x,H-.118-.093*Math.sin(q),z-.006]],tint.map(t=>t*.38))
  }
  if(mode==='aged'||mode==='low'||mode==='point'||mode==='square')for(const y of [h*.246,h*.802]){
   const v=q+drift*y/H,r=mode==='low'?.008:.011,x=a-.004*Math.sign(a)
   face([[x,y-r,v],[x,y,v+r],[x,y+r,v],[x,y,v-r]],[.17,.145,.114])
  }
 }
 for(let y of [h*.22,h*.78])box(a+Math.sign(a)*.058,y,(l+r)*.5,.065,mode==='low'?.042:.084,r-l,metal)
}
// Approximate offsets, changes in height and lean along the two old timber runs.
const profiles=[
 [1,[[-99,0,0,0],[-95.87,0,0,0],[-95.74,0,0,0],[-94.82,0,0,0],[-93,.09,-.07,-.04],[-91,.22,-.16,.11],[-85,.16,-.09,.08],[-82,.06,.02,-.05],[-80,.13,-.11,.07],[-78.3,0,0,0]]],
 [-1,[[58,0,0,0],[60,.18,-.13,.09],[62,.07,-.04,-.06],[65,0,0,0],[69,0,0,0],[73,.17,-.1,.07],[76,.26,-.04,-.09],[79,0,0,0]]]
]
const shapedPanels=new Set(['aged','point','sheet','low'])
function panelRun(a,l,r,h,c,mode){
 if(r-l<.035)return
 if(!shapedPanels.has(mode))return flatPanel(a,l,r,h,c,mode)
 const side=Math.sign(a),old=mode==='aged'
 const row=profiles.find(([s,P])=>s===side&&l>=P[0][0]&&r<=P[P.length-1][0])
 const at=z=>{
  if(row){
   const P=row[1],j=P.findIndex(p=>p[0]>=z)
   if(j>0)return P[j].slice(1).map((v,i)=>P[j-1][i+1]+(v-P[j-1][i+1])*(z-P[j-1][0])/(P[j][0]-P[j-1][0]))
  }
  return old?[.12+.08*Math.sin(z),.075*Math.cos(z),.054*Math.sin(z*.7)]:[.052+.04*Math.cos(z),.025*Math.sin(z),0]
 }
 const n=Math.ceil((r-l)/2.75)
 for(let i=0;i<n;i++){
  const u=l+i*(r-l)/n,v=l+(i+1)*(r-l)/n
  const sample=z=>at(z).map(d=>d*clamp(Math.min(z-l,r-z)/.72,0,1))
  const A=sample(u),B=sample(v)
  barriers.push([a+side*A[0],u,a+side*B[0],v])
  fenceShape=([x,y,z])=>{
   const t=clamp((z-u)/(v-u),0,1),mix=j=>A[j]*(1-t)+B[j]*t
   return [x+side*(mix(0)+mix(2)*y/h),y*(1+mix(1)/h),z]
  }
  flatPanel(a,u,v,h,c,mode)
  if(row&&side>0&&v-u>1.8&&i===1)face([[a-.02,.27,u],[a-.02,.36,u],[a-.02,1.28,v],[a-.02,1.19,v]],c.map(t=>t*.82),9)
  fenceShape=null
 }
}
function flatPanel(a,l,r,h,c,mode){
 if(r-l<.035)return
 const s=Math.sign(a),m=(l+r)/2,brick=rgbHex('a44c34')
 if(mode==='forged'){
  const N=Math.ceil((r-l)/2.28),d=(r-l)/N
  box(a,-.08,m,.19,.24,r-l,cement)
  for(let i=0;i<=N;i++)box(a,0,l+i*d,.09,h+.14,.09,c)
  for(let i=0;i<N;i++){
   const u=l+i*d,top=t=>h+.18*Math.sin(Math.PI*t)
   for(let j=0;j<14;j++){
    const t=j/14,b=(j+1)/14,z=u+t*d,Z=u+b*d
    face([[a,top(t),z],[a,top(b),Z],[a,top(b)-.04,Z],[a,top(t)-.04,z]],c)
    if(j)box(a,.16,z,.025,top(t)-.09,.025,c)
    if(j%2)for(let k of [-1,1]){
     const q=z+k*d/14
     face([[a,.65,z],[a,.83,q],[a,.87,q],[a,.69,z]],c)
     face([[a,1.05,z],[a,.87,q],[a,.83,q],[a,1.01,z]],c)
    }
   }
   for(const y of [.29,1.15])box(a,y,u+d/2,.048,.036,d,c)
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
 }else if(['point','low','aged','square'].includes(mode))planks(a,l,r,h,c,mode)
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
  if(mode==='sheet'||mode==='blue'||mode==='edged'){
   const panels=Math.max(1,Math.round((r-l)/1.143))
   for(let i=1;i<panels;i++){
    const v=l+i*(r-l)/panels
    box(a-s*.015,.005,v,.032,h-.011,.021,c.map(t=>t*.793),4)
   }
  }
  if(['white','base','blue','edged'].includes(mode))box(a,0,m,.19,.246,r-l,cement)
  
  box(a,h,m,mode==='brick'?.25:.072,.048,r-l,c.map(v=>v*.72))
 }
 let count=Math.ceil((r-l)/(mode==='brick'?4.1:3.24))
 for(let i=0;i<=count;i++){
  const q=l+(r-l)*i/count
  if(mode==='edged')box(a,0,q,.24,h+.12,.235,cement)
  else if((s<0&&q>=-69.4&&q<=-53)||['brick','white','wine'].includes(mode)||(s<0&&q>=181&&q<=208))pillar(a,q,h+.21,mode==='white'?[.86,.83,.76]:brick)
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

 [0,-168.87,.94,1.83,'aea699','sheet','plain'],
 [0,-157.09,1.1,1.87,'694c3b','sheet','hood'],
 [0,-119.09,.9,1.57,'392923','solid','plain'],
 [0,-95.28,.92,1.54,'523a29','plank','rail'],[0,-13.43,1,1.39,'282329','bar','bow'],
 [0,-51.87,.94,1.91,'184441','sheet','plain'],
 [0,-29.65,.96,1.75,'603d29','plank','hood'],
 [0,15.34,1.05,1.88,'3a2a27','solid','plain'],[0,2.35,.96,1.8,'3a2a27','solid','rail'],

 [0,122.11,.98,1.85,'8b8b85','sheet','plain'],
 [0,152.26,1.13,1.43,'403730','bar','plain'],
 [0,166.92,1.01,1.84,'292724','bar','bow'],
 [0,187.43,1.07,1.86,'242322','solid','bow'],
 [0,208.98,1.02,1.74,'221f20','sheet','hood'],
 [0,228.18,1.05,1.94,'1a4030','sheet','rail'],
 [0,255.06,.95,1.72,'502e27','plank','rail'],
 [0,272.31,1.19,1.79,'643334','slat','hood'],
 [1,-299.08,1.06,1.96,'614637','plank','hood'],
 [1,-278.8,1.21,1.91,'704628','plank','rail'],
 [1,-148.31,1.02,1.93,'602f28','sheet','plain'],
 [1,-91.94,.97,1.93,'661c28','sheet','plain'],
 [1,-50.84,1.13,1.61,'773624','pale','plain'],
 [1,-37.66,1.04,1.68,'695841','plank','rail'],
 [1,3.54,.99,1.78,'776757','plank','plain'],
 [1,19.1,1.03,2,'234536','solid','plain'],
 [1,69.49,1.13,1.61,'78634c','pale','rail'],
 [1,89.41,1.01,1.89,'7e7d74','sheet','plain'],
 [1,108.34,1.04,1.82,'5d3b29','plank','bow'],
 [1,133.7,.98,1.42,'2d519b','sheet','plain'],
 [1,155.33,1.11,1.71,'837961','solid','hood'],
 [1,170.84,1.07,1.78,'28463a','sheet','rail'],
 [1,194.44,1.08,1.67,'452c23','pale','hood'],
 [1,215.76,1.02,1.49,'3e768e','sheet','rail'],
 [1,234.86,1.06,1.68,'736049','plank','plain'],
 [1,249.73,1.02,1.66,'593927','pale','plain'],
 [1,267.89,1.12,1.82,'735137','plank','rail'],
 [1,279.9,.98,1.86,'7e7364','sheet','plain']
]
// The short front garden fence sits closer to the pavement than the steel fence.
function frontageX(k,z){
 if(k)return -10.4
 if(z>=82&&z<103)return 6.46
 if(z>=103&&z<124.4)return 10.12
 if(z>=-179.9&&z< -169.4)return 6.52
 return 8.1
}
const mailboxes=[]
function pedestrian([k,z,w,H,hex,mode,cap]){
 const s=k?-1:1,a=frontageX(k,z),l=z-w/2,r=z+w/2,c=rgbHex(hex),rim=mode==='arch'?rgbHex('74372b'):c.map(v=>v*.68)
 const f=a-s*.059
 if(z===-95.28){
  const rail=rgbHex('967250'),pipe=rgbHex('262322')
  for(let i=0;i<12;i++){
   const y=.054+i*.123,tone=c.map(v=>v*(1.15+.18*Math.cos(23*i)))
   box(a,y,z,.043,.118,w-.078,tone,9)
   for(const t of [-1,1])bolt(a-.025,y+.06,z+t*.345,1,iron,.006)
  }
  for(const b of [l,r])box(a,0,b,.084,1.83,.078,pipe,17)
  box(f,.05,r-.085,.045,H-.05,.055,rail,9)
  for(const y of [.23,1.29])roundPost(f,l+.041,y,.018,.12,iron)
  box(f,.91,r-.087,.058,.036,.14,iron,17)
  // Shared overhead pipe across the chevron leaves and pedestrian door.
  for(const b of [-98.59,-95.87])roundPost(a,b,1.6,.035,.23,pipe)
  for(let j=0;j<10;j++){
   const pt=(i,b)=>[a+.04*Math.cos(i*PI/5),1.83+.04*Math.sin(i*PI/5),b]
   face([pt(j,-98.66),pt(j,r+.06),pt(j+1,r+.06),pt(j+1,-98.66)],pipe,17)
  }
  return
 }
 if(z===-119.09){
  box(a,.032,z,.064,H-.032,w-.048,c)
  box(f,.94,z,.032,.285,.283,rim,17)
  box(f-.019,1.142,z,.022,.023,.24,zinc)
  bolt(f-.021,.998,z,1,brass,.016)
 }else if(mode==='pale')planks(a,l+.023,r-.023,H,c,'point')
 else if(mode==='slat')for(let j=0;j<14;j++)box(a,.045+(H-.045)*j/14,z,.083,(H-.045)/14-.008,w-.038,c)
 else if(mode==='bar')for(let j=0;j<9;j++)box(a,0,l+.08+j*(w-.16)/8,.031,H,.033,rim)
 else if(mode==='plank'){
  const N=Math.round((w-.12)/.126),d=(w-.12)/N
  for(let i=0;i<N;i++){
   const u=l+.06+d*(i+.5),tone=c.map(v=>v*(.94+.107*Math.cos(z+i*2.7)))
   box(a,.074,u,.052,H-.102+.005*Math.cos(u*14),d-.006,tone,9)
   for(let y of [.269,H-.259])bolt(a-s*.027,y,u,s,iron,.008)
  }
  for(const y of [.236,H-.292])box(a+s*.052,y,z,.052,.082,w-.14,rim,9)
 }else if(mode==='sheet'){
  blade(a,l+.049,r-.049,.056,H-.023,c,2)
  for(const t of [-1,1]){
   const u=z+t*(w/2-.078)
   box(a-s*.016,.056,u,.045,H-.07,.041,rim,17)
   for(const y of [.143,H/2,H-.138])bolt(a-s*.043,y,u,s,zinc,.011)
  }
 }else box(a,.043,z,.041,H-.058,w-.113,c,17)
 for(let b of [l,r]){
  if([187.43,208.98,-50.84,194.44,-244.11].includes(z))pillar(a,b,H+.06,rgbHex('954a34'),.26)
  else box(a,0,b,.119,H+.07,.093,rim)
  box(f,.041,b+(b===l?1:-1)*.067,.049,H-.041,.041,rim)
 }
 for(let y of [.05,H-.044])box(f,y,z,.052,.044,w-.087,rim)
 for(let y of [.21,H-.31]){
  const q=z-s*(w*.5-.041)
  roundPost(f-s*.043,q,y,.019,.13,iron)
  box(f,y+.03,q+s*.104,.061,.063,.221,rim,17)
  bolt(f-s*.032,y+.061,q+s*.167,s)
 }
 if(cap==='bow')for(let j=0;j<14;j++){
  const h=t=>H+.047+.215*Math.sin(t*PI/14)
  face([[a,h(j),l+j*w/14],[a,h(j+1),l+(j+1)*w/14],[a,h(j+1)+.038,l+(j+1)*w/14],[a,h(j)+.038,l+j*w/14]],rim)
  if(j%2===0)box(a,H,l+j*w/14,.023,h(j)-H,.021,rim)
 }
 if(cap==='rail'){
  box(a,H+.042,z,.095,.07,w+.113,rim,17)
  for(const t of [-1,1])box(a,H+.113,z+t*w/2,.143,.017,.127,iron,17)
 }
 if(cap==='hood'){
  for(let t of [-1,1]){
   const b=z+t*(w*.5+.29)
   face([[a-.53,H+.04,b],[a+.53,H+.04,b],[a+.53,H+.451,z],[a-.53,H+.451,z]],rim,3)
   box(a,H,l+(t+1)*w/2,.081,.217,.088,rim)
   box(a,H+.009,b,1.08,.045,.054,rim,17)
   for(const sign of [-1,1]){
    const x=a+sign*.515
    face([[x,H-.02,b],[x,H+.04,b],[x,H+.451,z],[x,H+.387,z]],rim,17)
   }
  }
 }
 latch(f-s*.028,Math.min(.997,H*.61),z+s*(w*.5-.188),s)
 if(['hood','rail'].includes(cap)&&w>1){
  const u=z-s*.165
  mailboxes.push([f-s*.045,H-.56,u,.237,.32])
  box(f-s*.045,H-.56,u,.093,.237,.32,rim)

  box(f-s*.101,H-.397,u,.027,.023,.24,iron)
 }
}

// Opposed diagonal boards at the entrance next to No. 18. Clip each
// plank against its own frame, keeping the open seams between boards.
function chevron(a,q,width,top,t){
 const L=-width/2,R=-L
 for(let j=-10;j<=21;j++){
  const B=.186*j
  let poly=[[L,.055],[R,.055],[R,top],[L,top]]
  for(let sign of [1,-1]){
   const src=poly;poly=[]
   const dist=([u,y])=>sign*(y+t*u-B-(sign<0?.177:0))
   src.forEach((v,i)=>{
    const w=src[(i+1)%src.length],A=dist(v),D=dist(w)
    if(A>=0)poly.push(v)
    if((A>=0)!==(D>=0))poly.push(v.map((x,k)=>x+(w[k]-x)*A/(A-D)))
   })
  }
  const tone=rgbHex(t>0?'675343':'47382d').map(x=>x*(1+.175*Math.sin(23*j+t)))
  const pts=poly.map(([u,y])=>[a,y,q+u])
  for(let i=2;i<pts.length;i++)face([pts[0],pts[i-1],pts[i]],tone,9)
 }
}
function gateLeaf({a,g,k,h,c,style,w}){
 const s=Math.sign(a),front=a-s*.072,tip=a-s*.107,left=g-w/2,right=g+w/2
 const rim=style==='arch'?rgbHex('7c3028'):c.map(v=>v*.7)
 const coat=style==='ribs'?[.21,.246,.288]:g===193.5?[.132,.124,.121]:style==='arch'?[.63,.60,.53]:c
 const H=style==='picket'?h+.026:Math.max(1.54,h+.051)
 if(style==='oxide'||style==='timber'||style==='slats'){
  const brown=rgbHex(g===-117.62?'795853':'5a3937')
  for(const t of [-1,1]){
   const q=g+t*w*.25,d=w*.5-.024,top=H-.033+t*.016
   if(style==='slats')planks(a,q-d/2,q+d/2,top,c,'point')
   else if(style==='timber'){
    if(g===-97.23){
     chevron(a,q,d,top,t)
     blade(a+.026,q-d/2,q+d/2,.055,top,rgbHex('2c241e'),9)
     box(a-.018,.04,q-t*d*.485,.065,top,.048,rgbHex('977555'))
    }else{
     for(let i=0;i<11;i++){
      const l=q-d/2+i*d/11
      blade(a,l,l+d/11-.009,.045,top,c.map(v=>v*(.8+.21*Math.sin(i*17))),9)
     }
    }
   }else box(a,.042,q,.042,top-.042,d,brown.map(v=>v*(1+t*.035)))
   for(let b of [q-d/2,q+d/2])box(front,.045,b,.054,top-.036,.045,rim)
   for(let y of [.065,top-.034,...(g===-117.62?[.84]:[])])box(front,y,q,.056,.046,d,rim)
   for(let y of [.22,top-.24]){
    box(tip,y,q+t*(d/2-.121),.054,.054,.264,iron)
    roundPost(tip,q+t*d/2,y-.053,.034,.166,iron)
   }
   if(style!=='oxide'&&g!==-97.23){
    let u=q-t*d*.46,v=q+t*d*.46
    face([[front,.141,u],[front,.239,u],[front,top-.13,v],[front,top-.225,v]],rim)
   }
   if(style==='slats')pillar(a,g+t*w/2,H+.035,rgbHex('9a4832'))
   else box(a,0,g+t*w/2,.132,H+.095,.117,rim)
  }
  if(g===-117.62){
   for(const t of [-1,1]){
    const b=g+t*(w*.5-.056),v=b-t*.116
    face([[front,.725,b],[front,.763,b],[front,.878,v],[front,.842,v]],rim)
    for(const y of [.24,1.54])bolt(tip-.036,y+.026,b,1,iron,.016)
   }
  }else if(g===-101.86){
   for(const t of [-1,1])box(a-.026,.078,g+t*w*.25,.029,.035,w*.5-.09,iron)
  }
  if(g!==-97.23)latch(tip,.87,g,s)
  return
 }
 if([-32,7,-259,174,113,283].includes(g)){
  for(const t of [-1,1]){
   const b=g+t*w*.25
   box(a,.041,b,.063,H-.07,w*.5-.029,c)
   box(front,H*.52,b,.071,.055,w*.5-.047,rim)
   for(let y of [.079,H*.52+.061])blade(front-s*.019,b-w*.25+.087,b+w*.25-.087,y,y+H*.406,c.map(v=>v*1.14),4)
  }
 }else
 if(style==='picket')planks(a,left,right,H,c,'point')
 else if(style==='iron'){
  for(let b=left;b<right;b+=.14)roundPost(a,b,.055,.022,H-.10,c)
 }else if(style==='ribs'){
  for(let q=0;q<15;q++){
   const y=.051+q*(H-.05)/15
   face([[a,y,left],[a,y,right],[front,y+.115,right],[front,y+.115,left]],coat)
  }
 }else blade(a,left,right,.032,H,coat,style==='arch'?4:2)
 const levels=style==='slide'?[.08,.46,1.3,H]:style==='arch'?[.052,.83,H-.35,H]:[.06,H]
 for(let y of levels)box(front,y,g,.075,.06,w,rim)
 for(let q of [left,style==='slide'?left+.18:g,right])box(front,0,q,.091,H,.067,rim)
 if([-153,251].includes(g)){
  const top=H+.2
  for(const z of [left,right])box(a,H,z,.11,.24,.1,rim)
  box(a,top,g,.139,.064,w+.19,rim)
  if([193.5,31,-153].includes(g)){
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
const spans=new Map([[-311,3.12],[-291,2.81],[-264,3.98],[-247,3.23],[-222.7,4.36],[-200,3.73],[-166,3.33],[-153,3.93],[-117.62,2.04],[-101.86,2.52],[-97.23,2.72],[-60,3.32],[-49,3.38],[-33,3.51],[-4.22,3.8],[5,3.57],[15,3.28],[31,3.96],[118,4.53],[156,3.31],[164,3.02],[193.5,4.02],[215,3.33],[232,3.97],[251,3.15],[277,4.44],[303.4,4.56],[-303,2.99],[-275,3.72],[-259,3.85],[-222,4.16],[-145,3.74],[-95,3.92],[-32,3.19],[-8,2.86],[7,3.71],[16,3.73],[22.4,3.01],[65,3.28],[86,3.91],[113,4.13],[137,3.11],[159,3.95],[174,3.62],[198,3.11],[212,4.03],[231,3.31],[253,3.63],[263,3.59],[283,3.39],[294,3.99]])
for(const [k,rows] of survey.entries()){
 for(const [l,r,mode,hex,h,g,style] of rows){
  const a=frontageX(k,(l+r)/2)
  const c=rgbHex(hex)
  const spaces=garageList.filter(([side,q,w])=>side===k&&q+w/2>l&&q-w/2<r).map(([,q,w])=>[q-w/2,q+w/2])
  for(const [side,q,w] of portals)if(side===k&&q+w/2>l&&q-w/2<r)spaces.push([q-w/2,q+w/2])
  if(k===0&&l===-303)spaces.push([-297.88,-294.03])

  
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
  if(!shapedPanels.has(mode))barriers.push([a,l,a,r])
  else for(const [u,v] of spaces)barriers.push([a,u,a,v])


 }
}
// Return fence ends to recessed garage jambs, skipping shared party walls.
for(const [k,q,w,,back] of garageList){
 const a=k?-10.4:8.1
 for(const sign of [-1,1]){
  const z=q+sign*w/2
  if(garageList.some(([side,u,d])=>side===k&&Math.abs(u-sign*d/2-z)<.001))continue
  // Turn the actual fence into the reveal, matching the neighbouring panel.
  const row=survey[k].find(([lo,hi])=>z+sign*.01>=lo&&z+sign*.01<hi)
  const height=row?.[4]??1.65,shade=row?rgbHex(row[3]):cement
  const to=a+Math.sign(a)*(back+.05),mid=(a+to)*.5
  const wood=['point','aged','log','low'].includes(row?.[2])
  wall(a,z,to,z,height,shade)
  box(mid,.025,z,back+.05,height-.027,.034,shade,wood?9:row?.[2]==='brick'?8:2)
  box(mid,height-.019,z,back+.081,.04,.067,wood?shade:metal)
  box(a,.003,z,.078,height+.048,.078,wood?shade:metal)
  for(const y of [.23,height-.26])box(mid,y,z-sign*.03,back+.046,.05,.034,metal)
 }
}
for(const portal of portals)pedestrian(portal)
// White pickets in front of the blue sheet fence. Blue pickets continue past the colour change.
panelRun(6.46,50.83,82,.625,[.78,.79,.731],'low')
function picketReturn(z,x,X,h,c){
 const n=Math.ceil((X-x)/.148)
 for(let i=0;i<n;i++)box(x+(i+.5)*(X-x)/n,.017,z,.077,h+.029*Math.sin(i),.046,c,9)
 for(const y of [.18,h-.118])box((x+X)/2,y,z+.035,X-x,.046,.039,c)
 barriers.push([x,z,X,z])
}
picketReturn(50.83,6.46,8.1,.625,[.78,.79,.731])
for(const b of [-179.9,-169.4])picketReturn(b,6.52,8.1,.66,[.45,.386,.34])
wall(8.1,124.4,10.12,124.4,1.62,rgbHex('4c3226'))
// Construction at 21 has an open granular shoulder between the neighbouring sheets.
for(const z of [-205.9,-172.8])wall(-10.4,z,-12.76,z,1.72,rgbHex('51433a'))
for(let i=0;i<31;i++){
 const u=-205.8+i*1.058,v=u+1.062,x=-4.06-.43*Math.sin(i*.35),X=-4.06-.43*Math.sin((i+1)*.35)
 face([[-12.72,.045,u],[x,.038,u],[X,.038,v],[-12.72,.045,v]],[.44,.392,.342],11)
 for(let j=0;j<21;j++){
  const a=-11.66+7.13*((j*.618+i*.317)%1),b=u+((j*.362+i*.771)%1),r=.019+.024*Math.cos(j+i)**2
  face([[a-r,.045,b],[a,.046,b+r],[a+r,.046,b],[a,.057+r*.26,b-r]],[.27+.11*Math.cos(i*j),.264,.24])
 }
}
// Diagonal props at the old timber fence.
for(const b of [-92.43,-86.91,-82.63]){
 const foot=[7.64,.01,b-.46],head=[8.073,1.375,b]
 const p=(a,d)=>[a[0],a[1],a[2]+d]
 face([p(foot,-.054),p(foot,.054),p(head,.054),p(head,-.054)],rgbHex('87735c'),9)
 barriers.push([foot[0],foot[2],head[0],head[2]])
}
box(-13.7,0,-103.84,.113,1.34,4.29,[.345,.205,.135])
for(let j=0;j<27;j++)box(-13.7,1.34,-105.9+j*.16,.056,.71,.041,metal)
box(-13.7,2.035,-103.84,.1,.086,4.29,metal)
// The divider at -103 is already part of the building mesh.
wall(-13.7,-105.96,-15.73,-105.96,2.03,rgbHex('52342d'))
wall(-10.4,-128,-15.72,-128,1.62,rgbHex('725a49'))
for(const x of [-10.4,-12.95,-15.54])box(x,0,-128,.12,1.69,.13,metal)
barriers.push([-10.4,-108,-10.4,-103])
// Individual street approaches. The sidewalk stays visible through the crossings.
const paving=new Map([
 [-311,'slab'],[-291,'slab'],[-264,'dirt'],[-247,'gravel'],[-222.7,'slab'],[-200,'gravel'],[-166,'brick'],[-153,'brick'],[-117.62,'dirt'],[-101.86,'dirt'],[-97.23,'dirt'],[-49,'brick'],[-33,'dirt'],[-4.22,'brick'],[13,'slab'],[31,'brick'],[72,'dirt'],[91,'gravel'],[118,'slab'],[156,'dirt'],[164,'gravel'],[193.5,'brick'],[216,'slab'],[232,'gravel'],[251,'slab'],[277,'slab'],[303.4,'dirt'],
 [-303,'slab'],[-275,'gravel'],[-259,'dirt'],[-222,'gravel'],[-145,'dirt'],[-95,'gravel'],[-60,'slab'],[-32,'dirt'],[-8,'gravel'],[12,'dirt'],[22.4,'gravel'],[65,'dirt'],[86,'gravel'],[113,'slab'],[137,'slab'],[159,'slab'],[174,'gravel'],[198,'dirt'],[212,'slab'],[231,'dirt'],[253,'slab'],[263,'dirt'],[283,'slab'],[294,'gravel']
])
const aprons=[]
function layDrive(k,q,w,mode){
 const rails=mode==='rails',ramp=mode==='ramp',blocks=mode==='brick'
 const tint=ramp?[.669,.629,.567]:blocks?[.62,.46,.39]:mode==='sand'?[.57,.498,.41]:[.559,.535,.489]
 const cols=rails?2:blocks||ramp?1:w>5?4:w>4?3:2
 for(const [a,b,H,L] of (k?[[-10.39,-3.22,ramp?.198:.091,.027]]:[[8.1,6.037,.091,.052],[4.28,3.16,.023,.019]])){
  const rows=blocks?1:ramp?2:k?4:a>6?2:1
  const spread=ramp?.37:k?.113:.018
  for(let i=0;i<rows;i++){
   const t0=i/rows,t1=(i+1)/rows
   const gap=.012/Math.abs(a-b)
   const start=ramp&&i?.283:t0,end=ramp&&!i?.283:t1
   const t=start+gap,u=end-gap
   const x=a+(b-a)*t,X=a+(b-a)*u
   for(let j=0;j<cols;j++){
    const c=rails?(j?1:-1)*.837:(j-(cols-1)/2)*w*.971/cols
    const radius=rails?.343:w*.4855/cols
    const shade=.96+.061*Math.cos(q+i*13+j*3)
    const edge=(f,sign)=>q+c+sign*(radius-.012)+(rails?0:(c+sign*radius)*spread*f/(w*.5))
    const y=f=>H+(L-H)*f+.005*Math.sin(i+3*j+q)
    const A=[x,y(t),edge(t,-1)],B=[x,y(t),edge(t,1)],C=[X,y(u),edge(u,1)],D=[X,y(u),edge(u,-1)]
    face([A,B,C,D],tint.map(v=>v*shade),blocks?12:11)
    for(const [p,r] of [[A,B],[B,C],[C,D],[D,A]])face([p,r,[r[0],-.03,r[2]],[p[0],-.03,p[2]]],tint.map(v=>v*.59),11)
    aprons.push([A,B,C,D])
   }
  }
  if(ramp){
   for(const side of [-1,1]){
    const pt=t=>[a+(b-a)*t,H+.089+(L-H-.074)*t,q+side*(w*.4855+.059+spread*t)]
    for(let i=0;i<6;i++)kerb(pt(i/6),pt((i+1)/6),i+5)
   }
   roundPost(-3.74,q-2.77,-.03,.024,.52,[.31,.155,.09])
   posts.push([-3.74,q-2.77])
  }
 }
}
function driveLevel(x,z,y){
 if(x>4.28&&x<6.037||Math.abs(x)<3.16)return y
 for(const [A,B,C,D] of aprons){
  if(Math.abs(z-A[2])>6||(x-A[0])*(x-C[0])>0)continue
  const t=(x-A[0])/(C[0]-A[0])
  if(z>=A[2]+t*(D[2]-A[2])&&z<=B[2]+t*(C[2]-B[2]))return Math.max(y,A[1]+t*(C[1]-A[1]))
 }
 return y
}
function approach(k,q,w,mode){
 if(!k&&q===-166)return layDrive(k,q,w,'rails')
 if(!k&&q===-200)return layDrive(k,q,w,'sand')
 if(mode==='slab'||mode==='brick')return layDrive(k,q,w,mode)
 const col={slab:[.59,.55,.49],brick:[.64,.49,.39],gravel:[.44,.415,.376],dirt:[.515,.402,.304]}[mode]
 const delta=.18*Math.sin(q*.44)
 for(const [a,b] of (k?[[-10.39,-3.18]]:[[8.1,6.04],[4.28,3.12]])){
  const y=k?.034:.041,offset=b===6.04?0:delta
  face([[a,y,q-w*.49],[a,y,q+w*.49],[b,.033,q+w*.55+offset],[b,.033,q-w*.55+offset]],col,mode==='brick'?12:11)

  if(mode==='gravel'||mode==='dirt')for(let t of [-1,1]){
   const m=q+t*.79
   face([[a,y+.004,m-.136],[a,y+.004,m+.136],[b,.037,m+offset+.17],[b,.037,m+offset-.14]],col.map(v=>v*.83),11)
  }
 }
}
for(const [k,q,w,H,hex,mode,cap] of portals){
 const a=frontageX(k,q)+(k?.09:-.07),x=k?-5.1:6.06
 if(mode==='pale'&&cap==='plain'||q===-13.43||q===-119.09)continue
 const count=k?9:4
 for(let i=0;i<count;i++){
  const b=a+(i+.5)*(x-a)/count
  const shade=.46+.034*Math.sin(i+q)
  box(b,-.032,q+.039*Math.sin(i),Math.abs(x-a)/count-.019,.078,w*.92,[shade,shade*.92,shade*.833])
 }
}
for(const {k,g,w} of gates)if(k||g!==-4.22)approach(k,g,w,paving.get(g)||'gravel')
// Painted tyre planters between the ramp and the blue fence.
for(const [x,z] of [[-8.51,204.94],[-8.23,205.79],[-6.72,205.12]]){
 const profile=[[.26,-.016],[.337,.031],[.343,.157],[.31,.203],[.209,.208],[.19,.137]]
 const ring=(j,i)=>[x+profile[j][0]*Math.cos(i*PI/10),profile[j][1],z+profile[j][0]*Math.sin(i*PI/10)]
 for(let i=0;i<20;i++)for(let j=0;j<5;j++)face([ring(j,i),ring(j,i+1),ring(j+1,i+1),ring(j+1,i)],i===7||i===13?[.244,.231,.175]:[.754,.593,.171],11)
 roundPost(x,z,.002,.205,.152,[.21,.159,.119])
 for(let i=0;i<12;i++){
  const a=x+.136*Math.sin(i*2.7),b=z+.136*Math.cos(i*2.7),h=.236+.058*Math.cos(i)
  face([[x,.15,z],[a-.063,h,b],[a+.046,h+.043,b+.02]],[.252,.384,.075])
  if(i%3)roundPost(a,b,h,.038,.032,i%2?[.845,.379,.14]:[.859,.777,.345])
 }
 posts.push([x,z])
}
for(const [k,q,w,n] of garageList)if(n!=='16Г')layDrive(k,q,w,n==='7'?'ramp':n==='9'||n==='30'?'rails':'slab')
// Staggered concrete slabs up to the garage and wicket of 16G.
for(let i=0;i<3;i++)for(let j=0;j<8;j++){
 const t=Math.sin(i*15+j*37)
 const light=[0,2,4,5,6].includes(j)||i===0&&j===1
 const shade=light?.62:.399
 box(6.39+i*.68,-.031,-17.78+j*.667+.055*i,.664,.091+.005*t,.648,[shade+.037*t,shade*.89,shade*.74])
}

// Side returns enclose recessed entrances. Stacks near the unfinished section.
for(const [a,b,x,h] of [[-10.4,-19.84,-13,1.21],[-10.4,-10.07,-13,1.29],[8.1,-297.88,8.52,1.54],[8.1,-294.03,8.52,1.54]]){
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
 [14.9,-123,12,6,0],[27.92,-111.1,4.2,13.2,1],[29.21,-105,6.38,6.76,0],
 [20,-100.36,22,1.94,1],[16,-95.31,13,3,0],[34,-55,5.46,4.3,0],[28,-29,7,9,0],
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
yardPad(30.17,-115.69,8.49,1.13,gravel6,.037)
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
// Crown positions, not individual surveyed trees.
for(const [x,z,h] of [
 [47,306,6.7],[51,303,7.9],[56,307,5.1],[39,300,6.2],[32,303,5.1],[41.6,-317.8,5.2],[32,-301,3.7],[31,-282,6],[31,-265,4.1],[33,-255,4.2],[32,-230,6.4],
 [31,-213,5.3],[27,-207,4.5],[28,-184,6.6],[15,-181,5.44],[34,-166,3.8],[36,-137,4],
 [29,-118,4.2],[28.46,-100.8,3.7],[29.63,-92.24,4.7],[29,-81,5.6],[35,-68,4.7],[35.8,-49.4,3.4],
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
for(let s of [1,-1]){
 let prev
 for(let b of (s>0?[-320,-293.43,-269.1,-235,-197,-168,-139,-113.25,-77,-46.41,-19.44,18.19,41.72,76,105.6,140,174.1,201,229,263,296,319]:[-314,-283,-246,-205,-172,-141.72,-108,-80,-43,-19.28,12.19,54.44,92,124,153,181,206.68,243,272,302])){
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
for(let [a,b,h] of [[-9.52,-86.73,7.65],[7,38.85,7.6],[7.36,95.82,4.72],[9.46,103.67,4.12],[10,-269,8],[10.33,-175.37,3.54],[9,-149,1.63],[10,-94,4],[9,-66,7],[6.85,10.89,8.48],[10,40,4],[10,105,6],[9,115,4],[10,235,5],[10,262,4],[-12,-147,4],[-12,-127,4],[-13.3,-112.2,6.65],[-13,-114.95,5.76],[-13.65,-124,5.1],[-12,-92,5],[-11.3,-102.1,5.4],[-13,-69,5],[-12,-37,4],[-13,-10.65,5.25],[-13,11,8],[-12,73,4],[-13,175,4],[-13,245,4],[-17,318,10],[16,317,10],[23,320,12],[-24,320,12]]){
 if(b===10.89){
  roundPost(a,b,-.04,.122,5.1,[.728,.711,.638])
  for(let i=0;i<27;i++)roundPost(a,b,.11+i*.177,.124,.012+.013*(1+Math.sin(i*2.41)),[.24,.219,.191])
 }else if(b===-10.65){
  roundPost(-7.28,b,-.06,.067,4.46,[.79,.746,.65])
  for(let i=0;i<14;i++)roundPost(-7.28,b,.2+i*.267,.069,.021+.014*Math.sin(i),[.245,.232,.198])
  a=-7.28
 }else box(a,0,b,.24,h*.76,.24,[.29,.24,.18])
 posts.push([a,b])
 for(let j=0;j<7;j++){
  const u=h*.191*Math.sin(j*2.7),v=h*.214*Math.cos(j*2.7),y=h*(.26+.041*j)
  face([[a-.066,y,b-.05],[a+.066,y,b+.05],[a+u,y+.215*h,b+v]],[.245,.19,.15])
 }
 for(let i=0;i<25;i++){
  const r=h*(b===-10.65?.159:b===-86.73?.162:b< -110&&b> -128?.191:.25),u=a+r*.67*Math.sin(i*2.4),v=b+r*.67*Math.cos(i*2.4),y=h*((b< -100&&b> -124?.28:.39)+i*.019)
  const dx=r*Math.sin(i*1.41),dz=r*Math.cos(i*1.41)
  face([[u-dx,y-r,v-dz],[u+dx,y-r,v+dz],[u+dx,y+r,v+dz],[u-dx,y+r,v-dz]],[b===-102.1?2:1,.71+i*.021,.1],6,tex(0,1,1,0))
 }
}
// House 18 has a broken roof slope, a lower right wing and a pedestrian gate.
{
 const wood=[.157,.092,.078],siding=[.69,.58,.41],roof=[.285,.204,.188]
 barriers.push([8.1,-116.6,8.1,-103.18])
 const a=11.3,l=-117.4,r=-108.3,end=-102.1,b=25.55
 for(const [lo,hi,n] of [[-116.6,-110.09,42],[-108.79,-103.18,36]])for(let j=0;j<n;j++){
  const z=lo+(j+.5)*(hi-lo)/n+.004*Math.sin(7*j)
  for(const y of [.37,1.531])bolt(8.054,y,z,1,iron,.007)
  const tone=wood.map(t=>t*(1.38+.17*Math.sin(z*26))),h=1.79+.012*Math.sin(z*21)+.095*smooth((z+109)/5)
  blade(8.0575,z-.066,z+.066,.025,h,tone,9)
  blade(8.1225,z-.066,z+.066,.025,h,wood)
  for(const t of [z-.066,z+.066])face([[8.0575,.025,t],[8.1225,.025,t],[8.1225,h,t],[8.0575,h,t]],wood)
  face([[8.0575,h,z-.066],[8.1225,h,z-.066],[8.1225,h,z+.066],[8.0575,h,z+.066]],tone)
 }
 for(let y of [.34,1.49])for(let [l,r] of [[-116.6,-110.04],[-108.84,-103.18]])box(8.17,y,(l+r)*.5,.06,.085,r-l,wood)
 // The two radiused hoops are tubes, not a flat arch over a solid door.
 const middle=-109.44,paint=rgbHex('57342d'),frame=rgbHex('39201f')
 function tube(x,z,y,half,r,thick,c){
  const ring=(t,angle,i)=>{
   const u=PI*i/4,R=r+thick*Math.cos(u)
   return [x+thick*Math.sin(u),y+R*Math.sin(angle),z+t*(half-r+R*Math.cos(angle))]
  }
  for(const t of [-1,1]){
   roundPost(x,z+t*half,t===1?.021:.017,thick,y-(t===1?.021:.017),c)
   for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    const pt=(J,I)=>ring(t,J*PI/12,I)
    face([pt(j,i),pt(j+1,i),pt(j+1,i+1),pt(j,i+1)],c,17)
   }
  }
  for(let i=0;i<8;i++){
   const pt=(t,j)=>ring(t,PI/2,j)
   face([pt(-1,i),pt(1,i),pt(1,i+1),pt(-1,i+1)],c,17)
  }
 }
 tube(8.028,middle,1.926,.61,.09,.033,paint)
 tube(8.048,middle,1.902,.548,.046,.017,frame)
 for(let j=0;j<8;j++){
  const z=middle+(j-3.5)*.136
  const shade=wood.map(v=>v*(1.21+.068*Math.sin(j*39)))
  const gap=.124+.002*Math.cos(23*j)
  box(8.018,.097,z,.036,1.693+.003*Math.cos(j),gap,shade,9)
  for(const y of [.338,1.53])bolt(7.997,y,z,1,iron,.006)
 }
 for(const y of [.307,1.51]){
  box(8.066,y,middle,.039,.061,1.116,frame,17)
  roundPost(7.981,-110.013,y-.028,.019,.13,iron)
 }
 // Porcelain pull with metal spindle and separate lock plate.
 const knob=-109.003
 box(7.989,.928,knob,.023,.141,.058,iron,17)
 box(7.954,.984,knob,.07,.022,.021,zinc,17)
 const sphere=(i,j)=>{
  const u=i*PI/6,v=j*PI/6
  return [7.921-.031*Math.cos(v),.996+.041*Math.sin(v)*Math.sin(u),knob+.041*Math.sin(v)*Math.cos(u)]
 }
 for(let i=0;i<12;i++)for(let j=0;j<6;j++)
  face([sphere(i,j),sphere(i+1,j),sphere(i+1,j+1),sphere(i,j+1)],rgbHex('ddd8bc'),17)
 // Peaked post box, brass flap, tapered pocket and rolled newspaper holder.
 const mz=-108.43,black=rgbHex('23232a'),gold=rgbHex('b8946b')
 mailboxes.push([7.95,1.294,mz,.38,.32])
 box(7.963,1.297,mz,.169,.38,.307,black,17)
 face([[7.878,1.677,mz-.154],[7.878,1.677,mz+.154],[7.878,1.773,mz]],black,17)
 for(const t of [-1,1]){
  const R=(x,w)=>[x,1.784-w*.63,mz+t*w]
  face([R(7.83,0),R(8.065,0),R(8.065,.194),R(7.83,.194)],iron,17)
  face([R(7.83,0),R(7.83,.194),[7.83,1.635,mz+t*.194],[7.83,1.757,mz]],black,17)
  bolt(7.869,1.64,mz+t*.136,1,zinc,.006)
 }
 box(7.865,1.667,mz,.013,.028,.091,zinc,17)
 box(7.853,1.597,mz,.047,.046,.236,gold,17)
 box(7.87,1.581,mz,.012,.014,.215,black)
 face([[7.856,1.359,mz-.088],[7.856,1.359,mz+.088],[7.866,1.569,mz+.117],[7.866,1.569,mz-.117]],gold,17)
 bolt(7.853,1.524,mz,1,iron,.011)
 for(let j=-1;j<=1;j++)box(7.854,1.366,mz+j*.049,.009,.009,.034,iron)
 const roll=(i,t)=>[7.931+.054*Math.sin(i*PI/6),1.27+.055*Math.cos(i*PI/6),mz+t*.189]
 for(let i=0;i<12;i++)face([roll(i,-1),roll(i,1),roll(i+1,1),roll(i+1,-1)],black,17)
 // Circular cover, five underlying boards and two horizontal battens.
 roundPost(7.5,middle,-.076,.69,.131,metal)
 for(let j=-2;j<=2;j++){
  const z=middle+j*.263
  for(let i=0;i<5;i++){
   const P=(u,t)=>{
    const v=z+(u/5-.5)*.25
    const a=7.49+t*Math.sqrt(.684**2-(v-middle)**2)
    return [a,.115+.035*(a-7.57),v]
   }
   const tone=[.463+.026*Math.cos(j),.384,.325]
   face([P(i,-1),P(i,1),P(i+1,1),P(i+1,-1)],tone,9)
   for(let t of [-1,1]){
    const L=P(i,t),R=P(i+1,t)
    face([L,R,[R[0],.053,R[2]],[L[0],.053,L[2]]],wood,9)
   }
  }
 }
 for(const x of [7.18,7.81]){
  const y=.115+.035*(x-7.57)
  box(x,y-.004,middle,.112,.029,1.167,rgbHex('80664d'),9)
  for(let j=-2;j<=2;j++)roundPost(x,middle+.263*j,y+.025,.009,.003,iron)
 }
 for(let j=0;j<12;j++){
  const p=(n,t)=>[6.35+.75*t+.13*Math.cos(n*PI/6),.21+.13*Math.sin(n*PI/6),-113.68-1.42*t]
  face([p(j,0),p(j+1,0),p(j+1,1),p(j,1)],[.31,.257,.21])
  face([p(j,0),p(j+1,0),[6.35,.21,-113.68]],[.52,.434,.33])
 }
 box(6.41,-.03,-109.44,.39,.051,.83,[.38,.33,.29])
 box(8.088,.015,-106.018,.137,.251,5.676,[.51,.299,.206],11)
 box(8.088,.015,-113.322,.137,.216,6.556,cement,11)
}
function roundPost(a,b,y,r,h,c){
 const steps=r<.06?8:r<.115?12:24,pt=(i,Y)=>[a+r*Math.cos(i*2*PI/steps),Y,b+r*Math.sin(i*2*PI/steps)]
 for(let i=0;i<steps;i++){
  face([pt(i,y),pt(i+1,y),pt(i+1,y+h),pt(i,y+h)],c.map(q=>q*(.8+.2*Math.cos(i*2*PI/steps))))
  face([[a,y+h,b],pt(i,y+h),pt(i+1,y+h)],c)
 }
}
// The three unverified covers retain the reference model's approximate stations.
for(const [a,b,r,h] of serviceCovers){
 const y=surface(a,b)+h
 roundPost(a,b,y-.23,r+.065,.217,[.506,.46,.39])
 roundPost(a,b,y-.037,r+.025,.034,[.157,.13,.11])
 roundPost(a,b,y-.014,r-.009,.014,[.28,.246,.21])
 for(const R of [r+.008,r-.043,r*.4])for(let i=0;i<36;i++){
  const point=(j,w)=>[a+Math.cos(j*PI/18)*w,y+.005,b+Math.sin(j*PI/18)*w]
  face([point(i,R-.011),point(i+1,R-.011),point(i+1,R),point(i,R)],[.415,.346,.294])
 }
 for(let i=0;i<24;i++){
  const point=(j,w)=>[a+Math.cos(j*PI/12+b)*w,y+.004,b+Math.sin(j*PI/12+b)*w]
  face([point(i,r*.43),point(i+.32,r*.43),point(i+.19,r-.061),point(i,r-.061)],[.382,.339,.288])
 }
 for(const sign of [-1,1])box(a,y+.002,b+sign*.2,.069,.004,.024,[.066,.054,.04])
}
// The standpipe is on a square pad in the shade of the tree, spout towards the road.
for(const site of [pump,pump5]){
 const [a,b]=site,paint=site===pump?[.224,.168,.132]:[.338,.18,.091]
 posts.push(site)
 box(a,-.087,b,2.1,.166,2.46,[.46,.425,.383])
 for(let i=0;i<4;i++)box(a-.75+i*.5,.079,b,.012,.002,2.43,[.28,.259,.22])
 box(a,.08,b,.74,.018,.8,[.246,.212,.176])
 roundPost(a,b,.096,.17,.041,metal)
 roundPost(a,b,.137,.094,.875,paint)
 roundPost(a,b,1.012,.12,.143,metal)
 for(let y of [.172,.781,1.14])roundPost(a,b,y,.119,.028,paint)
 for(let i=0;i<8;i++)roundPost(a+.134*Math.cos(i*PI/4),b+.134*Math.sin(i*PI/4),.137,.014,.026,zinc)
 box(a+.147,.804,b,.33,.083,.086,paint)
 roundPost(a+.296,b,.72,.047,.142,metal)
 roundPost(a+.296,b,.711,.039,.028,zinc)
 roundPost(a,b,1.16,.065,.09,paint)
 box(a+.15,1.21,b,.48,.042,.054,metal)
 box(a+.39,1.201,b,.18,.063,.078,paint)
 for(let i=0;i<7;i++)box(a+.322+i*.023,1.197,b,.008,.072,.088,metal)
 for(let i=0;i<9;i++)box(a+.55,.08,b+(i-4)*.058,.237,.005,.031,[.132,.119,.105])
}
for(let [a,b,h] of [[7.52,-178.76,1.71],[7.49,-176.26,2.21],[7.49,-174.36,2.19],[7.73,-171.79,2.08],[7.19,-155.64,1.84],[7.38,-154.49,1.65],[7.58,-153.57,1.25],[9.38,-10.65,1.55],[9.46,-8.85,1.78],[9.32,-7.2,1.36],[7.2,-85.86,1.58],[7.35,-79.61,1.19],[-9.55,94.08,2.09],[7.22,98.5,2.18],[7.1,101.4,1.35],[7.64,-115.3,.91],[7.38,238.7,1.92],[7.44,240.3,2.1],[7.48,242,1.86],[7.4,243.5,1.89],[7.36,245,2.13],[7.45,-174,1.76],[7.42,-171.3,1.99],[-9.65,176.8,2],[-9.58,178.5,1.81],[7.45,-106.98,1.42],[7.55,-106.46,1.23],[7.46,-105.96,1.59],[7.45,-105.23,.84],[7.15,-131,1.38],[7,-228,1.52],[7.1,-226,1.24],[7.25,-223.9,1.2],[7.15,-220,1.52],[7.29,189.16,1.04],[7.24,190.24,1.13],[-9.65,186,.81],[-9.3,190,.73],[7.14,234.94,1.15],[7.2,236,1.7],[7.2,237.8,1.63],[7,-172,1.61],[-9,-101,1.59],[-9,-97,1.32],[7,-155,1.4],[7,38,1.3],[7.45,127.6,1.96],[7,261,1.69]]){
 // Branches break up the flat silhouette of the front shrubs.
 for(let j=0;j<9;j++){
  const phi=j*2.4+b
  const top=h*(.51+.46*(.5+.5*Math.sin(j*12.3+b)))
  const pt=(t,w)=>[a+.33*t*Math.cos(phi)+w, .03+top*t,b+.44*t*Math.sin(phi)+w*.67]
  face([pt(0,-.013),pt(.56,-.009),pt(.56,.009),pt(0,.013)],rgbHex('514134'),9)
  face([pt(.56,-.009),pt(1,0),pt(.56,.009)],rgbHex('695441'),9)
 }
 for(let i=0;i<19;i++){
  const x=a+.37*Math.sin(i*1.7+b),z=b+.56*Math.cos(i*2.7+b),y=h*(.25+i*.024+.13*Math.sin(i*6.8+b)),r=h*(.4+.081*Math.sin(i+b)),dx=r*Math.sin(i),dz=r*Math.cos(i)
  face([[x-dx,y-r,z-dz],[x+dx,y-r,z+dz],[x+dx,y+r,z+dz],[x-dx,y+r,z-dz]],[0,.87+i*.018,0],6,tex(0,1,1,0))
 }
}

// Small loose stones and flowering weeds along unpaved edges.
for(let i=1;i<=2800;i++){
 const b=-318+633*((i*.75487766)%1),s=i%2?1:-1
 if(Math.abs(b+74)<4||Math.abs(b-46)<4||s>0&&(spurs.some(([u,v])=>b>u-.07&&b<v+.07)||b> -70&&b< -62))continue
 const a=s*(3.28+.86*(.5+.5*Math.sin(i*5.7))),y=level(a,b)+.004,r=.014+.032*(1+Math.cos(i*2.35))
 const q=[[a-r,y,b],[a,y,b+r*.7],[a+r*.92,y,b+r*.31],[a+r*.18,y,b-r*.61]]
 const v=.38+.12*Math.sin(i)
 for(let j=0;j<4;j++)face([q[j],q[(j+1)%4],[a,y+r*.48,b]],[v+j*.035,v+j*.032,v*.9+j*.03])
}
for(const [a,b] of [[-7.55,-12.1],[-7.34,-13.21],[6.61,93.72],[6.56,101.27],[-7.61,124.4],[6.4,-107.9],[6.68,-113],[6.42,-226.8],[-9,-101],[6.4,189],[-7,132],[6.6,-254],[-9,233],[6.7,96]]){
 for(let i=0;i<43;i++){
  const x=a+.31*Math.cos(i*2.61),z=b+.87*Math.sin(i*4.91),h=.14+.084*Math.sin(i*2.37)
  face([[x,.0,z-.01],[x,.0,z+.01],[x+.037,h,z]],[.33,.44,.12])
  for(let j=0;j<5;j++){
   const petal=t=>[x+.037+.029*Math.cos(t*PI*.4),h+.009,z+.029*Math.sin(t*PI*.4)]
   face([[x+.037,h,z],petal(j-.34),petal(j+.34)],i%3?[.96,.75,.16]:[.97,.94,.85])
  }
 }
}
// Gravel apron and the short return where blue pickets meet the sheet fence.
face([[6.02,.051,108],[8.07,.051,107.6],[8.07,.051,117.6],[6.02,.051,117.15]],[.44,.406,.364],11)
for(let i=0;i<420;i++){
 const x=6.1+1.86*((i*.618034)%1),z=108+9*((i*.754878)%1),r=.012+.024*(1+Math.sin(i))
 const c=.42+.17*Math.sin(i*1.75)
 face([[x-r,.053,z],[x,.053,z+r],[x+r,.053,z],[x,.053+r*.49,z-r]],[c,c*.94,c*.87])
}
picketReturn(103,6.46,10.12,.703,[.31,.53,.61])
face([[6.01,.036,103.12],[10.13,.052,103.12],[10.13,.052,124.32],[6.01,.036,124.32]],[.418,.393,.366],11)
// Concrete approach and low railing outside the shop.
for(let b=-124;b< -111;b+=2)box(-10.8,0,b,.06,.85,.063,metal)
for(let y of [.36,.81])box(-10.8,y,-118,.063,.049,12,metal)
barriers.push([-10.8,-124,-10.8,-112])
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
if(!offline)fascia(-13.83,-117.82,1.37,3.075,3.58,3.58,5,722,318,828)
if(!offline)fascia(-10.22,64.1,1.96,.79,1.52,1.52,340,723,832,890)
// The pale gravel pile and chipped apron between the tyre shop and 15D.
for(let i=0;i<18;i++){
 const toe=j=>[-7.42+1.12*Math.cos(j*PI/9),.012,-24.3+1.49*Math.sin(j*PI/9)]
 face([toe(i),toe(i+1),[-7.54,.72,-24.25]],[.32,.314,.3].map(v=>v+.038*Math.cos(i*13.4)),11)
}
for(let j=0;j<5;j++)box(-10.15,.011,-12.4-j*1.41,1.66,.038,1.39,[.48,.438,.388])
// Gate numbers and the two small wall plates across from each other.
for(let i=0;i<doors.length;i++){
 const [n,X,Z]=doors[i],s=Math.sign(X),g=gates.filter(o=>Math.sign(o.a)===s).sort((a,b)=>Math.abs(a.g-Z)-Math.abs(b.g-Z))[0]
 if(n==='24'){
  const u=i%8*128,v=Math.floor(i/8)*48
  face([[11.288,3.71,-169.337],[11.311,3.71,-168.477],[11.311,3.986,-168.477],[11.288,3.986,-169.337]],white,1,tex(u+1,v+1,u+126,v+46))
  continue
 }
 if(n!=='18'&&n!=='17'&&(!g||Math.abs(g.g-Z)>12||g.number))continue
 if(n!=='18'&&n!=='17')g.number=n
 if(n==='16')continue // no number sign across the chevrons in the street view
 const a=n==='18'?11.247:n==='17'?-15.445:g.a-s*.15,b=n==='18'?-116.37:n==='17'?-106.34:g.g-s*.94
 const h=n==='18'?2.683:n==='17'?2.16:Math.min(1.46,g.h-.38),u=i%8*128,v=Math.floor(i/8)*48
 face([[a,h,b-.32*s],[a,h,b+.32*s],[a,h+.24,b+.32*s],[a,h+.24,b-.32*s]],white,1,tex(u+1,v+1,u+126,v+46))
}
// Group triangles once by distance along the street, then submit nearby sections only.
let bounds=[]
// Cars parked parallel to the fence. Dimensions and colours are estimated.
const parked=[[8.24,113.78,1,.05,[.112,.155,.216],false],[6.91,127.68,-1,.012,[.804,.786,.712],true]]
for(const [x,z,dir,base,paint,tall] of parked){
 const point=([a,b,c])=>[x+a*dir,base+b,z+c*dir]
 const panel=(p,c,k=4)=>face(p.map(point),c,k)
 const ink=[.06,.059,.054],trim=[.207,.207,.185],chrome=[.72,.715,.667],glass=[.126,.165,.206]
 const H=tall?1.64:1.43,D=tall?2.176:2.08
 const band=(l,r,b,t,f,g,c)=>{
  const P=[[l,b,f],[r,b,f],[r,t,f],[l,t,f]],Q=P.map(([a,y])=>[a,y,g])
  panel(P,c);panel(Q,c)
  for(let i=0;i<4;i++){const j=(i+1)%4;panel([P[i],P[j],Q[j],Q[i]],c)}
 }
 // Tapered sills, shoulder line and curved bonnet.
 const rings=[[-D,.69,.84],[-D+.18,.811,.963],[-1.42,.842,.965],[-.63,.843,.922],[.99,.84,.884],[1.68,.806,.81],[D-.065,.73,.711],[D,.62,.667]]
 const section=([v,w,h])=>[[-w*.94,.22],[-w,.403],[-w,.71*h],[-w*.98,h-.076],[-w*.881,h],[-w*.57,h+.026],[0,h+.033],[w*.57,h+.026],[w*.881,h],[w*.98,h-.076],[w,.71*h],[w,.403],[w*.94,.22]].map(([u,y])=>[u,y,v])
 let prev
 for(const R of rings){
  const A=section(R)
  if(prev)for(let i=0;i<A.length-1;i++)panel([prev[i],A[i],A[i+1],prev[i+1]],i===0||i===11?trim:paint,13)
  if(R===rings[0]||R===rings[rings.length-1])for(let i=0;i<6;i++)panel([A[i],A[i+1],A[11-i],A[12-i]],paint,13)
  prev=A
 }
 const roof=[[-1.94,.979,.719],[-1.49,H-.105,.655],[-1.23,H-.028,.652],[-.41,H,.659],[.38,H-.049,.64],[1.12,.889,.72]]
 const cap=([v,y,w])=>[[-w,y,v],[-.59*w,y+.039,v],[0,y+.056,v],[.59*w,y+.039,v],[w,y,v]]
 for(let i=1;i<roof.length;i++){
  const A=cap(roof[i-1]),B=cap(roof[i])
  for(let j=0;j<4;j++)panel([A[j],A[j+1],B[j+1],B[j]],i===1||i===5?glass:paint,i===1||i===5?14:13)
 }
 for(const s of [-1,1]){
  const pane=(v,y,u)=>[s*u,y,v]
  const bottom=v=>pane(v,.888-.03*v,.799)
  for(let i=1;i<roof.length;i++){
   const [v,y,w]=roof[i-1],[V,Y,W]=roof[i]
   panel([bottom(v),bottom(V),pane(V,Y,W),pane(v,y,w)],i===1?paint:glass,i===1?13:14)
   panel([bottom(v),bottom(V),pane(V,.864-.03*V,.834),pane(v,.864-.03*v,.834)],ink)
   for(const a of [0,1]){
    const t=a?1-.036/(V-v):0,Z=v+(V-v)*t
    if(i===2&&!a||i===5&&a||i===4&&!a)panel([bottom(Z),bottom(Z+.055),pane(Z+.055,y+t*(Y-y),w+.013+t*(W-w)),pane(Z,y+t*(Y-y),w+.013+t*(W-w))],i===4?ink:paint)
   }
  }
  for(const a of [-1.22,-.32,.904]){
   band(s*.838,s*.848,.319,.856,a,a+.014,trim)
   if(a<.7)band(s*.843,s*.877,.763,.799,a+.093,a+.28,chrome)
  }
  band(s*.74,s*.946,.911,1.005,.695,.871,paint)
  band(s*.824,s*.935,.925,.989,.688,.695,glass)
  for(const axle of [-1.319,1.314]){
   const pt=(i,r,u)=>[s*u,.319+r*Math.cos(i*PI/16),axle+r*Math.sin(i*PI/16)]
   for(let i=0;i<32;i++){
    for(const [a,b,u,v,c] of [[.348,.321,.853,.856,trim],[.321,.285,.856,.878,ink],[.285,.21,.878,.878,ink],[.211,.18,.88,.88,chrome],[.18,.002,.879,.879,trim]]){
     panel([pt(i,a,u),pt(i+1,a,u),pt(i+1,b,v),pt(i,b,v)],c)
    }
    if(i%4===0)panel([pt(i,.043,.884),pt(i+2,.043,.884),pt(i+1,.184,.884),pt(i,.184,.884)],chrome)
    panel([pt(i,.32,.61),pt(i+1,.32,.61),pt(i+1,.32,.854),pt(i,.32,.854)],ink)
   }
  }
  band(s*.405,s*.715,.537,.667,D-.054,D+.008,[.82,.805,.694])
  band(s*.45,s*.698,.575,.79,-D-.008,-D+.014,[.636,.083,.045])
  band(s*.52,s*.657,.642,.683,-D-.012,-D-.009,chrome)
 }
 band(-.382,.382,.37,.617,D,D+.02,ink)
 for(let i=0;i<4;i++)band(-.375,.375,.385+i*.055,.394+i*.055,D+.02,D+.026,trim)
 for(let side of [-1,1])band(-.237,.237,.402,.505,side*(D+.027),side*(D+.033),[.78,.759,.649])
 barriers.push([x-.855,z-D,x-.855,z+D],[x+.855,z-D,x+.855,z+D],[x-.855,z-D,x+.855,z-D],[x-.855,z+D,x+.855,z+D])
}
// Slatted bench below the birch.
for(const v of [10.26,12.81]){
 for(const a of [7.28,7.672])box(a,.01,v,.059,.452,.068,metal)
 box(7.701,.38,v,.058,.548,.055,metal)
 box(7.474,.395,v,.543,.043,.059,metal)
}
for(let i=0;i<4;i++){
 const c=[.376+.048*Math.sin(i),.284,.174]
 box(7.267+.122*i,.445,11.54,.114,.046,3.04,c)
 if(i<3)box(7.657,.535+.14*i,11.54,.041,.108,3.04,c)
}
barriers.push([7.21,10,7.21,13.07],[7.67,10,7.67,13.07])
// Fine verge blades kept off the walking surface, aprons and pad.
for(let i=0;i<5400;i++){
 const b=-318+628*((i*.618034)%1),side=i%3?-1:1
 if(side<0&&(Math.abs(b-pump[1])<1.6||Math.abs(b-pump5[1])<1.5)||side>0&&b>-18.6&&b< -12.06)continue
 if(side>0&&Math.abs(b+150.2)<.82)continue
 if(side>0&&Math.abs(b+109.44)<.81||side<0&&Math.abs(b+15.2)<4.4)continue
 if(garageList.some(([k,q,w])=>(k?-1:1)===side&&Math.abs(q-b)<w*.61)||gates.some(o=>Math.sign(o.a)===side&&Math.abs(o.g-b)<2.06)||Math.abs(b+74)<8.6||Math.abs(b-46)<5||side<0&&Math.abs(b+110)<11)continue
 if(portals.some(([k,q])=>side===(k?-1:1)&&Math.abs(b-q)<.74))continue
 if(side>0&&(b>106&&b<118||b>129&&b<135))continue
 const a=side*(side>0?6.28+.86*(1+Math.sin(i*3.88)):6.84+1.66*(1+Math.sin(i*2.17)))
 if(side>0&&i%4!==0){
  const [l,r,h]=walkSection(b)
  if(h>.06&&Math.sin(.67*b)+Math.cos(b*2.35)>.26){
   const u=l-.117-.05*Math.cos(i),base=level(u,b)-.016
   for(let k=0;k<2;k++){
    const dx=.113*Math.cos(i+k*1.57),dz=.113*Math.sin(i+k*1.57),top=base+.135+.053*Math.sin(i*3)
    face([[u-dx,base,b-dz],[u+dx,base,b+dz],[u+dx+.02,top,b+dz],[u-dx+.02,top,b-dz]],[.44,.463,.17],15,tex(0,0,1,1))
   }
  }
 }
 const strength=.56+.25*Math.sin(b*1.72)+.19*Math.sin(b*.33)
 for(let j=0;j<3;j++){
  const X=a+.14*Math.cos(j+i),B=b+.21*Math.sin(i+j),H=(.09+.18*strength)*(.77+.27*Math.cos(i+j))
  const dx=.198*Math.sin(i+j*2.09),dz=.198*Math.cos(i+j*2.09)
  face([[X-dx,-.018,B-dz],[X+dx,-.018,B+dz],[X+dx+.038,H,B+dz],[X-dx+.038,H,B-dz]],[.436+.063*Math.cos(j),.48+.071*Math.cos(i),.172+.05*Math.sin(b)],15,tex(0,0,1,1))
 }
}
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
 // Yard skyline behind 18. Roofs estimated from satellite, distant planting approximate.
 for(const spec of [
  [51,-151,1,7.2,2.5,9.3,'8c7967','6f7169','gable'],
  [59,-145,1,7.4,2.4,12.4,'716856','7e7364','flat'],
  [51,-132,1,9.4,2.76,9.3,'927762','6c5447','gable'],
  [62,-119,1,10.4,3.8,14.4,'bcb09d','88898a','hip'],
  [48,-114,1,7.4,2.45,12.3,'9a8772','685d50','gable'],
  [49,-99,1,7.5,2.45,5.25,'736656','534b43','flat'],
  [68,-155,1,10,3.7,14,'928268','71443c','gable']
 ])facade(...spec)
 for(const z of [-152,-135,-120,-97])wall(43,z,69,z+.36,1.79,rgbHex('726154'),false)
 road(73,-120,6.6,81,.034,[.395,.356,.309])
 for(let i=0;i<38;i++){
  const X=80+9*Math.sin(i*2.7),Z=-179+i*3.2,H=6+3*Math.sin(i*1.22)
  box(X,0,Z,.23,H*.65,.22,[.32,.233,.17])
  for(let j=0;j<7;j++){
   const dx=Math.cos(j*2.5)*H*.37,dz=Math.sin(j*2.5)*H*.37
   face([[X-dx,H*.26,Z-dz],[X+dx,H*.26,Z+dz],[X+dx,H,Z+dz],[X-dx,H,Z-dz]],[j%2,.87,.1],6,tex(0,1,1,0))
  }
 }
 // Michurina, the approach lane and the staggered housing around the junction.
 for(const spec of [
  [-9,-332,-1,9.3,3.22,11,'724536','713233','barn'],[9.7,-333,-1,9.45,3.32,12,'865a45','463636','barn'],
  [22,-336,-1,9.5,3.34,11,'a47355','733d33','gable'],[37,-332,-1,11,3.14,9,'684230','65443d','barn'],
  [55,-334,-1,9.8,3.75,9,'936755','31443e','gable'],[-24,-334,-1,11,3.54,10,'815641','6f3334','gable'],
  [-42,-337,-1,10.36,3.16,11,'ac8452','386e5b','gable'],[13,-318,1,6.6,3.19,7,'dbcea9','677366','flat'],
  [31,-314,1,9.6,3.47,8,'d5b987','526546','hip'],[48,-317,1,11,3.3,12,'866652','305647','gable'],
  [-17,-317,1,6.6,5.74,9,'e4cda0','44633f','hip'],[-32,-316,1,11,4.76,9,'a5947b','4a7855','gable'],
  [-52,-318,1,10,3.6,10,'604331','81614a','barn'],[-8.8,-360,-1,9.8,3.4,8,'864c32','595148','gable'],
  [8.4,-358,-1,10.1,3.5,10,'c8ac85','514535','barn'],[0,-382,-1,13,4.6,12,'94624b','5b5744','gable'],
  [48,-82,-1,12,3.22,10,'865e42','712d36','gable'],[55,-66,1,10,3.4,9,'846447','52555e','barn'],
  [-49,-83,-1,11,3.1,12,'b8aa87','4c6651','gable'],[-53,-66,1,9,3.32,11,'8a6743','5c4034','gable'],
  [49,38,-1,10.5,3.72,10,'715241','574438','barn'],[56,56,1,12,3.1,10,'a87c59','8b3a36','gable'],

 ])facade(...spec)
 sign(13,-318.3,4.9,2.42,.54,3,242)
 for(const [a,b,z,h,clr] of [[-60,-3.9,-330,1.85,'532622'],[3.8,59,-330,1.9,'492d29']]){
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
 // Low housing along the bend beyond the western shelter.
 facade(56,303,-1,10.58,5.71,10,'dbcca3','554745','gable')
 for(let j=0;j<20;j++)box(48+j*.84,0,312.3,.819,1.71+.035*Math.sin(j),.13,rgbHex('594435'),9)
 // Thresholds at the rear of 18, with rough edges and expansion joints.
 for(const z of [-117.79,-113.74,-109.51,-105.29,-101.09]){
  road(28.927,z,2.786,.026,.054,rgbHex('534e45'))
  for(let i=0;i<8;i++){
   const a=27.71+i*.297,u=z+.012*Math.sin(i*18),h=.077+.038*Math.cos(i)
   face([[a-.038,.051,u],[a+.044,.051,u],[a+.023,h,u+.01]],[.311,.36,.117])
  }
 }
 for(const z of [-116.68,-114.72,-111.1,-108.53,-104.24,-102.42]){
  for(let i=0;i<14;i++){
   const a=26.42+1.018*Math.cos(i*13.8+z),b=z+.39*Math.sin(i*3.23)
   if(a<25.89)continue
   const r=.021+.012*Math.sin(i*39)
   face([[a-r,.04,b],[a,.046,b+r],[a+r,.04,b],[a,.056,b-r]],rgbHex(i%2?'625b4b':'a1947c'),11)
  }
 }
 // Yangel arterial and crossings. All paint is fixed to the asphalt.
 const paint=[.84,.832,.76]
 for(let x=-144;x<145;x+=6){
  if(Math.abs(x)<12)continue
  for(let t of [-1,1]){
   road(x,326+t*.125,6,.092,.057,paint)
   road(x,326+t*3.59,2.55,.113,.057,paint)
  }
 }
 for(let i=0;i<15;i++)road(-10,319.66+i*.9,4.05,.44,.062,paint)
 for(const x of [-10.3,-4.43]){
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
 // Yangel, 2024. The shelters face one another but are staggered along the road.
 const teal=rgbHex('478d92'),frame=rgbHex('356769'),navy=rgbHex('1c4271')
 function shelter(X,Z,S){
  const A=u=>X+u*S,B=v=>Z+v*S
  const part=(u,y,v,w,h,d,c,k)=>box(A(u),y,B(v),w,h,d,c,k)
  const rail=(u,v,l,r)=>barriers.push([A(u),B(v),A(l),B(r)])
  part(0,-.055,-1.13,6.45,.151,2.94,rgbHex('858078'),11)
  for(const u of [-2.99,-1.5,0,1.5,2.99])part(u,.096,-1.12,.014,.003,2.91,ash)
  for(const u of [-2.02,.08,2.17]){
   part(u,.087,0,.082,2.44,.084,frame)
   part(u,.083,0,.16,.09,.16,metal)
  }
  rail(-2.01,-.11,2.17,-.11)
  for(let i=0;i<32;i++){
   const u=-1.928+i*.129
   part(u,.32,0,.13,2.13,.061,i%5?teal:rgbHex('42848b'))
   part(u,.32,-.048,.025,2.14,.033,frame)
  }
  for(const y of [.29,1.02,2.37])part(.075,y,-.089,4.27,.065,.057,frame)
  for(const u of [2.17,-2.61]){
   part(u,.086,-1.68,.077,2.516,.082,teal)
   posts.push([A(u),B(-1.68)])
   part(u,2.425,-.87,.072,.126,1.86,frame)
  }
  rail(2.17,0,2.17,-1.68)
  part(2.17,.32,-.84,.045,2.041,1.6,teal)
  for(let j=1;j<=12;j++)part(2.17,.32,-j*.129,.084,2.04,.023,frame)
  part(-.23,2.476,-.88,5.75,.097,2.33,rgbHex('666964'))
  for(let j=0;j<39;j++)part(-3.018+.147*j,2.561,-.88,.046,.039,2.34,rgbHex('929590'))
  part(-.23,2.432,-2.065,5.78,.108,.053,rgbHex('aaa99a'))
  part(.41,2.177,-2.083,1.93,.268,.036,navy)
  const panel=(u,y,v,w,h,c)=>part(u,y,v,w,h,.015,c)
  // Narrow bench and welded brackets below the back panels.
  for(const u of [-1.76,.02,1.95]){
   part(u,.104,-.37,.063,.428,.059,frame)
   part(u,.456,-.35,.065,.069,.494,frame)
  }
  for(let i=0;i<4;i++)part(.081,.521,-.185-.113*i,3.98,.061,.103,rgbHex(i%2?'55463b':'675443'),9)
  rail(-1.89,-.42,2.08,-.42)
  // Faded posters and the separate information board.
  part(-2.61,1.154,-1.68,.813,1.071,.089,frame)
  const paper=[pale,rgbHex('b4b1a3'),rgbHex('a15d46'),rgbHex('466485')]
  for(let i=0;i<24;i++){
   const u=i<6?-2.79+.352*(i%2):i<21?-1.789+(i%5)*.298:1.55
   const y=i<6?1.235+Math.floor(i/2)*.302:1.09+(i%3)*.301+.086*Math.sin(i)
   const v=i<6?-1.738:-.109-i*.002
   panel(u,y,v,i<21?.266:.485,.278,paper[i%4])
   for(let j=0;j<5;j++)panel(u,y+.053+.039*j,v-.012,.16+.043*Math.sin(i*j),j===4?.029:.009,i%4===3?pale:metal)
  }
  roundPost(A(-.87),B(-2.74),0,.041,3.07,ash)
  posts.push([A(-.87),B(-2.74)])
  panel(-.87,2.182,-2.74,.64,.936,navy)
  for(const k of [-1,1]){
   const v=-2.74+k*.02
   panel(-.87,2.451,v,.529,.566,pale)
   panel(-.87,2.619,v+k*.021,.39,.189,metal)
   for(let j=0;j<4;j++)panel(-1.011+j*.094,2.697,v+k*.042,.075,.088,pale)
   for(const j of [-1,1])panel(-.87+j*.121,2.578,v+k*.042,.063,.069,metal)
  }
  part(-1.31,.176,-2.24,.343,.509,.331,teal)
  part(-1.31,.682,-2.24,.306,.008,.293,metal)
  for(let j of [-1,1])part(-1.31+.193*j,.078,-2.24,.037,.473,.048,frame)
  posts.push([A(-1.31),B(-2.24)])
  for(let i=0;i<8;i++){
   const pt=(j,q)=>[A(-3.1+j*.77),.054,B(-5.06-(j%2)*.66+q)]
   face([pt(i,0),pt(i+1,0),pt(i+1,.101),pt(i,.101)],rgbHex('c3a659'),11)
  }
 }
 shelter(10.6,338.38,1)
 shelter(41.8,314.07,-1)
 // Yangel 103Б. Front faces -Z, the shuttered end faces north.
 {
  const cream=rgbHex('dadcd7'),blue=rgbHex('50849a'),mint=rgbHex('6bafa9')
  const trim=rgbHex('e3e3da'),shutter=rgbHex('439287'),edge=rgbHex('24534f')
  const X=24.24,Z=339.7,back=345.37
  box(20,-.041,342.535,8.48,.327,5.67,ash,11)
  box(20,.252,342.535,8.48,2.246,5.67,cream,18)
  face([[X,2.493,Z-.009],[X,.25,Z-.009],[22.24,.25,Z-.009]],mint,18)
  face([[X+.009,2.493,Z],[X+.009,.205,Z],[X+.009,.205,Z+3.46]],mint,18)
  box(20,2.49,339.48,8.57,1.19,.56,blue,18)
  for(const a of [15.73,24.27]){
   face([[a,2.48,339.19],[a,2.48,back],[a,3.012,back],[a,3.69,339.19]],blue,18)
   box(a,.16,Z,.102,2.348,.092,trim)
   box(a,2.475,339.219,.097,1.217,.092,trim)
  }
  box(20,2.49,back,8.51,.53,.112,blue,18)
  face([[15.55,3.711,339.05],[24.45,3.711,339.05],[24.45,3.022,345.65],[15.55,3.022,345.65]],metal,3)
  box(20,3.528,339.133,8.67,.154,.167,blue)
  box(20,3.683,339.074,8.94,.054,.096,metal)
  box(20,2.461,339.43,8.55,.051,.572,edge)
  for(let i=0;i<56;i++){
   const x=15.56+i*.16
   face([[x,3.709,339.05],[x+.034,3.745,339.05],[x+.034,3.052,345.65],[x,3.015,345.65]],ash,3)
  }
  // Local coordinates along each wall and outward from the siding.
  for(const side of [false,true]){
   const at=(u,y,v)=>side?[X+v,y,342.94-u]:[17.12-u,y,Z-v]
   function piece(u,y,v,w,h,d,c,k=4){
    const [a,b,z]=at(u,y,v)
    box(a,b,z,side?d:w,h,side?w:d,c,k)
   }
   function panel(u,y,v,w,h,c,k,uv){
    face([at(u-w/2,y,v),at(u+w/2,y,v),at(u+w/2,y+h,v),at(u-w/2,y+h,v)],c,k,uv)
   }
   const width=side?1.13:1.28
   piece(0,.847,.051,width+.144,1.39,.116,edge)
   for(let j of [-1,1]){
    panel(j*width/4,.945,.115,width*.5-.065,1.174,white,10)
    piece(j*width/2,.854,.135,.064,1.365,.116,trim)
    piece(0,j>0?2.105:.864,.134,width+.089,.078,.112,trim)
    const closed=side&&j>0
    const center=closed?width*.25:j*(width*.762+.05)
    piece(center,.861,.207,width*.49,1.349,.076,side&&j<0?rgbHex('b4a98b'):shutter)
    for(const y of [.888,2.162])piece(center,y,.256,width*.49,.035,.037,edge)
    for(const y of [1.01,1.931])piece(j*(width*.5+.041),y,.264,.039,.127,.046,metal)
   }
   piece(0,.893,.133,.066,1.26,.102,trim)
   piece(0,.805,.15,width+.19,.058,.311,ash)
   const pos=side?1.754:-2.799,v=side?.066:.55
   piece(pos,2.658,v,2.73,.737,.054,metal)
   panel(pos,2.674,v+.033,2.699,.707,white,1,tex(5,901,404,1008))
   if(!side)panel(.816,2.642,.569,1.101,.258,white,1,tex(416,904,623,954))
  }
  // Closed street shutters. Access is on the short wall by the bus shelter.
  for(let j=0;j<4;j++){
   const x=19.16+j*.971
   box(x,.84,339.62,.965,1.4,.116,shutter,2)
   for(const y of [.84,2.184])box(x,y,339.534,.966,.05,.077,edge)
   for(const y of [1.01,2.03])box(x-.42,y,339.48,.126,.041,.046,metal)
  }
  const doorZ=342.2
  box(15.68,.17,doorZ,.19,2.27,1.365,edge)
  box(15.55,.217,doorZ,.103,2.122,1.107,rgbHex('52342a'),9)
  for(const t of [-1,1]){
   const z=doorZ+1.236*t
   box(15.68,.208,z,.115,2.183,1.108,shutter)
   for(const y of [.23,1.149,2.321])box(15.6,y,z,.057,.044,1.106,edge)
   for(const y of [.424,1.961])box(15.526,y,doorZ+t*.654,.103,.188,.064,metal)
  }
  box(15.436,.973,doorZ+.397,.132,.303,.039,zinc)
  box(15.523,.155,doorZ,.476,.062,1.307,edge)
  for(let j=0;j<3;j++)box(15.156,-.02,341.43+j*.77,1.208,.175,.759,rgbHex(j===1?'928876':'867d70'),11)
  for(let j=0;j<4;j++)box(14.619+j*.065,.155,doorZ,.028,.005,1.123,metal)
  for(let j=0;j<6;j++)box(13.917,-.035,339.35+j*.89,1.244,.086,.876,rgbHex('978a78'),11)
  barriers.push([15.55,339.7,15.55,back],[12.1,341.53,12.1,345.37])
  roundPost(22.84,337.49,0,.115,7.66,rgbHex('79644c'))
  roundPost(22.84,337.49,0,.122,1.28,pale)
  for(const h of [1.277,3.33,4.73,5.75])roundPost(22.84,337.49,h,.13,.039,metal)
  posts.push([22.84,337.49])
  // Fence and unsurfaced strip visible round the end of the shop.
  for(let i=0;i<9;i++){
   const x=24.38+i*2.35
   box(x,0,345.65,.079,2.09,.079,metal)
   for(let j=1;j<15;j++)box(x+j*.156,.115,345.65,.024,1.92,.025,metal)
   for(const y of [.26,1.84])box(x+1.172,y,345.65,2.354,.044,.052,metal)
  }
  road(25.47,342.5,2.42,6.17,.029,rgbHex('80674f'))
  for(let i=0;i<74;i++){
   const x=24.48+1.31*((i*.693)%1),z=339.5+5.88*((i*.417)%1)
   face([[x-.031,.033,z],[x+.027,.033,z-.021],[x+.022,.045,z+.054]],rgbHex(i%2?'625241':'958266'))
  }
  barriers.push([15.76,339.65,24.23,339.65],[24.23,339.65,24.23,345.37])
 }
 // The open building frame is generated by houses.py. Its grey perimeter turns along Yangel.

 box(27.5,0,310.22,.094,1.89,8.1,rgbHex('8d9191'),2)
 for(let i=0;i<18;i++)box(28+i*.54,0,314.25,.515,1.68+.086*Math.cos(i),.085,rgbHex('683f2b'),9)
 for(let i=0;i<28;i++)box(10.35+i*.64,.1,306.101,.027,1.792,.041,ash)
 // Open iron fence and trees behind the eastern platform.
 for(let i=0;i<14;i++){
  const a=-18+i*2.15
  box(a,0,341.53,.088,2.21,.088,metal)
  for(let j=1;j<14;j++)box(a+j*.154,.19,341.53,.025,1.82,.024,metal)
  for(const y of [.33,1.78])box(a+1.075,y,341.55,2.15,.048,.045,metal)
 }
 facade(-5.4,352,1,22.8,7.4,13,'c0b392','665747','flat')
 for(let i=0;i<8;i++)for(let y of [1.01,4.54])across(-15+i*2.76,351.89,1.78,y,y+1.63,navy,10)
 roundPost(2.38,338.27,0,.194,9.3,ash)
 roundPost(2.38,338.27,0,.199,1.49,pale)
 posts.push([2.38,338.27])
 for(const [x,z,w,h] of [[-114,309,20,29],[-143,345,24,32],[77,368,27,17],[118,306,25,24],[-4,376,28,8]]){
  box(x,0,z,w,h,13,[.68,.64,.59])
  for(const t of [-1,1])for(let y=1.6;y<h-1;y+=2.87){
   for(let j=-w/2+1.8;j<w*.5-1;j+=3.14)across(x+j,z+t*6.53,1.69,y,y+1.5,[.24,.31,.36],10)
   blade(x-t*(w*.5+.01),z-3,z+2,y,y+1.46,metal,10)
  }
 }
 // Far bends and vegetation break up the horizon beyond the mapped blocks.
 for(const s of [-1,1])for(const axis of [-325,-74,46]){
  if(s<0&&axis===46)continue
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
  if(side<0&&j)continue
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
 for(const [x,z,h] of [[1,344,11],[6.5,343,9],[12,345,12.4],[13.5,346.2,8.3],[-4,343,12.8],[-13,344,8.6],[30.4,348.6,11.3],[21.5,351,10.6],[6,-331,6.2],[11,-329.6,4.52],[-5.7,-348,7.4],[5.3,-353,5.9],[-14,-329,3.25],[23,-329,5.9],[5,-372,7.4],[-23,-329,4.6],[7,-340,5.3],[10,-318.2,3.74]]){
  box(x,0,z,.17,h*.72,.17,metal)
  for(let i=0;i<18;i++){
   const a=x+h*.2*Math.cos(i*4.23),b=z+h*.21*Math.sin(i*3.66),y=h*(.39+i*.027),r=h*.29,u=r*Math.cos(i*4.72),v=r*Math.sin(i*4.72)
   face([[a-u,y-r,b-v],[a+u,y-r,b+v],[a+u,y+r,b+v],[a-u,y+r,b-v]],[i%2,.81+.18*Math.cos(i),0],6,tex(0,1,1,0))
  }
 }
 for(let i=0;i<83;i++){
  const x=-76+(i*17.23)%151,z=348+18*Math.sin(i*.47)**2,h=7+6*Math.cos(i*1.73)**2
  if(Math.abs(x)<7.8&&z>353)continue
  box(x,0,z,.24,h*.63,.24,metal)
  for(let j=0;j<9;j++){
   const X=x+1.8*Math.sin(i+j),Z=z+1.79*Math.cos(i+j),r=2.53+j*.17,d=r*Math.cos(j),e=r*Math.sin(j),y=h*(.51+j*.055)
   face([[X-d,y-r,Z-e],[X+d,y-r,Z+e],[X+d,y+r,Z+e],[X-d,y+r,Z-e]],[1,.81+.13*Math.cos(j+i),0],6,tex(0,1,1,0))
  }
 }
 for(let i=0;i<11;i++){
  const X=-99+i*19;posts.push([X,334.19])
  box(X,-.1,334.19,.175,8.1,.175,ash)
  box(X,7.79,332.77,.11,.124,3.02,metal)
  box(X,7.72,331.1,.42,.19,.86,pale)
  if(i<10)for(let Z of [322,324,328,330])face([[X,6,Z],[X+19,6,Z],[X+19,6.026,Z],[X,6.026,Z]],metal)
 }
}

// Blockwork and single high bay in front of No.22.
{
 const wallC=[.57,.539,.478],red=[.49,.292,.219]
 for(const [a,b,H] of [[-155.64,-145.1,2.64],[-145.1,-140.3,2.97]]){
  const w=b-a,z=(a+b)/2
  box(8.57,-.03,z,.92,H,w,wallC)
  box(8.1,0,z,.113,.455,w,red)
  for(let j=0;j<Math.floor(H/.218);j++){
   const Y=.023+j*.218
   box(8.036,Y,z,.019,.016,w,[.268,.252,.214])
   for(let v=a+(j%2?.28:.0);v<b;v+=.56)box(8.036,Y+.01,v,.019,.209,.017,[.31,.28,.244])
  }
  face([[7.77,H,a],[7.77,H,b],[9.69,H+.42,b],[9.69,H+.42,a]],[.553,.531,.48],3)
  box(7.797,H-.128,z,.109,.131,w,[.194,.153,.102])
  for(let u=a+.042;u<b;u+=.151)box(7.772,H-.046,u,.08,.056,.084,[.57,.553,.512])
  for(let u=a+.24;u<b;u+=.74)box(7.91,H-.213,u,.33,.079,.084,[.246,.221,.184])
 }
 for(const v of [-151.87,-148.28]){
  box(8.01,.463,v,.036,1.47,2.24,[.236,.221,.209])
  for(let j=0;j<7;j++){
   const off=j%2?.28:0
   for(let q=-1.12-off;q<1.12;q+=.56){
    const l=Math.max(-1.12,q),r=Math.min(1.12,q+.56)
    if(r-l<.02)continue
    const tone=.427+.056*Math.cos(21*q+13*j)
    box(7.988,.465+j*.21,v+(l+r)/2,.022,.197,r-l-.013,[tone,tone*.991,tone*.925])
   }
  }
  box(7.99,1.94,v,.082,.125,2.47,[.252,.207,.167])
 }
 for(let sign of [-1,1])box(8.007,0,-142.87+sign*.736,.132,2.645,1.463,[.233,.173,.147],17)
 box(7.934,2.65,-142.87,.17,.13,3.21,metal)
 for(const side of [-1,1]){
  const z=-142.87+side*1.434
  for(const y of [.37,2.15]){
   roundPost(7.927,z,y,.043,.194,iron)
   box(7.938,y+.089,z-side*.113,.047,.061,.282,[.251,.204,.167])
  }
 }
 latch(7.911,1.08,-142.71,1)
 barriers.push([8.01,-155.64,8.01,-140.3])
 approach(0,-142.87,3.15,'brick')
}
// Individual return kerbs, stopping short of the through lanes.
for(const [axis,opening] of [[-74,4.35],[46,4.14]])for(const t of [-1,1]){
 for(let j=0;j<10;j++){
  const arc=k=>{
   const a=k*Math.PI/20
   const x=6.01+1.09*(1-Math.cos(a)),z=axis+t*(opening+.08-1.09*Math.sin(a))
   return [x,z,.075-.035*k/10]
  }
  const corner=(k,w,h)=>{
   const [x,z,b]=arc(k),a=k*Math.PI/20
   return [x+w*Math.cos(a),surface(x,z)+(h?b:-.024),z+t*w*Math.sin(a)]
  }
  const a=j+.025,b=j+.975,c=rgbHex(j%3?'928c80':'837c70')
  face([corner(a,0,1),corner(b,0,1),corner(b,.13,1),corner(a,.13,1)],c,11)
  for(const w of [0,.13])face([corner(a,w,0),corner(b,w,0),corner(b,w,1),corner(a,w,1)],c,11)
 }
}
for(const gate of gates)gateLeaf(gate)
// Winter surfaces share a sampled profile with walking and ragdolls.
function drift(x,z){
 const side=x<0?-1:1,d=Math.abs(x)
 if(d<3.12||d>10.23||Math.abs(z)>318)return 0
 const taper=smooth((318-Math.abs(z))/5)
 let gap=smooth((Math.abs(z+74)-3.4)/2)
 if(side>0)gap*=smooth((Math.abs(z-46)-3.5)/2)
 for(const [a,q,w] of ploughCuts)if(a===side&&Math.abs(z-q)<w+1.5)gap=Math.min(gap,smooth((Math.abs(z-q)-w)/1.44))
 const peak=(d,c,w)=>Math.max(0,1-((d-c)/w)**2)**2
 const rough=.84+.14*Math.cos(.8*z+side)+.084*Math.sin(2.17*z+d)+.042*Math.cos(4.79*z-d)
 const road=peak(d,3.71+.077*Math.sin(z*.66),.59)*(.37+.106*Math.sin(.31*z))
 const yard=side>0?peak(d,7.24+.17*Math.sin(z*.39),1.16):peak(d,9.12+.22*Math.cos(z*.75),1.09)
 return taper*gap*rough*(road+yard*(.56+.147*Math.sin(.59*z)))
}
const ploughCuts=[...garageList,...portals,...gates.map(g=>[g.k,g.g,g.w]),[0,-109.44,1.3],[0,-142.87,3.2],[1,218,2.4],[1,-85.55,2.5]].map(([k,q,w])=>[k?-1:1,q,w*.5])
const banks=[]
function snowHeight(x,z){
 if(Math.abs(z)>=318||Math.abs(x)<3.1)return -1
 for(const {a,step,heights} of banks){
  const u=(x-a)/step
  if(u<0||u>=8)continue
  const v=z*2+636,i=Math.floor(u),j=Math.floor(v),t=u-i,f=v-j,N=j*9+i
  const A=heights[N],B=heights[N+1],C=heights[N+10],D=heights[N+9]
  return t>f?A+(B-A)*t+(C-B)*f:A+(D-A)*f+(C-D)*t
 }
 return -1
}
function strideScale(x,z){
 if(weatherMode!==4||Math.abs(x)<3.1)return 1
 return 1-.47*smooth((snowHeight(x,z)-baseLevel(x,z))/.49)
}
for(const [a,step] of [[3.1,.16],[-3.1,-.16],[5.98,.32],[-7.66,-.32]]){
 const heights=new Float32Array(1273*9)
 banks.push({a,step,heights})
 let prev
 for(let j=-636;j<=636;j++){
  const z=j*.5,row=[]
  for(let i=0;i<9;i++){
   const x=a+i*step,h=drift(x,z)
   heights[(j+636)*9+i]=level(x,z)+h-.012
   row.push([x,heights[(j+636)*9+i],z,h])
   if(!prev||!i)continue
   const strip=[prev[i-1],prev[i],row[i],row[i-1]]
   if(strip.some(v=>v[3]>.012))face(strip.map(v=>v.slice(0,3)),white,20)
  }
  prev=row
 }
}
// Four planar trusses on the original site. All dimensions below are metres.
const towerCorner=(side,t,y,r)=>{
 const u=(2*t-1)*r
 return [[-u,y,363-r],[-r,y,363+u],[u,y,363+r],[r,y,363-u]][side]
}
{
 const steel=[.19,.188,.207],red=[.63,.092,.072]
 const half=y=>6.13-.106*y
 for(let side=0;side<4;side++){
  const at=(t,y,r=half(y))=>towerCorner(side,t,y,r)
  function panel(y,h,r,R,c,m){
   face([at(0,y,r),at(1,y,r),at(1,y+h,R),at(0,y+h,R)],c,m,[[0,0],[8,0],[8,1],[0,1]])
  }
  for(let j=0;j<14;j++){
   const y=3.25*j,Y=y+3.25,col=j%4<2?red:cement
   for(const t of [0,1]){
    const f=t?-.019:.019
    face([at(t,y),at(t+f,y),at(t+f,Y),at(t,Y)],col,23)
    face([at(t,y+.086),at(1-t,Y),at(1-t,Y-.094),at(t,y)],col,23)
   }
   panel(y,.085,half(y),half(y+.085),steel,23)
  }
  // Slim horizontal LED boards and square service platforms.
  panel(23.62,.24,4.07,4.07,steel,23)
  panel(23.86,1.93,3.98,3.98,white,22)
  panel(25.79,.16,4.07,4.07,steel,23)
  panel(45.4,.33,1.7,1.7,steel,23)
  panel(45.73,1.1,1.56,1.56,[1,.055,.046],21)
  panel(46.83,1.28,1.51,1.28,[1,.95,.89],21)
  panel(48.11,.16,1.32,1.32,steel,23)
  panel(48.27,7.36,.293,.123,cement,23)
  panel(54.97,.64,.29,.26,[1,.11,.08],21)
  // Straight light strands fixed to the edges of each truss.
  for(let j=0;j<8;j++){
   const cable=(y,w)=>at((j+w)/8,y,half(y)+.084)
   for(const [a,b,col] of [[.33,23.62,[.98,.17,.142]],[25.95,37.1,[.215,.39,1]],[37.1,45.4,[.79,.92,1]]]){
    face([cable(a,-.135),cable(a,.135),cable(b,.135),cable(b,-.135)],col,21,[[-1,0],[1,0],[1,1],[-1,1]])
   }
  }
 }
}
// Wind-blown flakes wrap around each viewer in world coordinates.
for(let i=0;i<(compact?680:1470);i++){
 const v=[(i*.618034%1)*24,(i*.75487766%1)*15,(i*.41421356%1)*24]
 face([v,v,v,v],white,24,[[-1,-1],[1,-1],[1,1],[-1,1]])
}

snowReady=true
G.bindBuffer(G.ARRAY_BUFFER,buffer)
G.bufferData(G.ARRAY_BUFFER,total*4,G.STATIC_DRAW)
// Keep only collision positions and GPU indices, binned in 2 m cells.
const collisionCells=new Map(),panes=new Map(),glassEdges=new Map()
const materials=new Uint8Array(total/27)
const positions=new Float32Array(total/3)
const cellKey=(x,z)=>Math.floor(x/2)*1024+Math.floor(z/2)
const vertexAt=i=>[positions[3*i],positions[3*i+1],positions[3*i+2]]
function indexScene(part,base){
 for(let off=0;off<part.n;off+=27){
  const kind=part.arr[off+8]
  if(kind>=19||!kind||kind===5||kind===6||kind===15)continue
  const i=base+off/9
  materials[i/3]=kind
  let L=Infinity,R=-Infinity,A=Infinity,B=-Infinity
  for(let j=0;j<3;j++){
   const n=off+9*j,x=part.arr[n],z=part.arr[n+2],k=3*(i+j)
   positions[k]=x;positions[k+1]=part.arr[n+1];positions[k+2]=z
   L=Math.min(L,x);R=Math.max(R,x);A=Math.min(A,z);B=Math.max(B,z)
  }
  if(kind===10){
   registerPane((L+R)/2,(part.arr[off+1]+part.arr[off+10]+part.arr[off+19])/3,(A+B)/2)
   panes.set(i,[i])
   for(let j=0;j<3;j++){
    const a=vertexAt(i+j).join(','),b=vertexAt(i+(j+1)%3).join(',')
    const edge=a<b?a+'|'+b:b+'|'+a,other=glassEdges.get(edge)
    if(other!=null){
     const group=panes.get(other)
     if(group!==panes.get(i)){
      for(const q of panes.get(i)){group.push(q);panes.set(q,group)}
     }
    }else glassEdges.set(edge,i)
   }
  }
  if(R< -46||L>46)continue
  for(let a=Math.floor(L/2);a<=Math.floor(R/2);a++)for(let b=Math.floor(A/2);b<=Math.floor(B/2);b++){
   const key=a*1024+b
   if(!collisionCells.has(key))collisionCells.set(key,[])
   collisionCells.get(key).push(i)
  }
 }
}
const paneLights=new Map()
function registerPane(cx,cy,cz){
 if(cy<.85||cy>6.8)return
 const group=Math.floor(cz/8)
 if(!paneLights.has(group))paneLights.set(group,new Map())
 const row=paneLights.get(group)
 const key=Math.round(cx)+','+Math.round(cy)+','+Math.round(cz/1.5)
 if(!row.has(key))row.set(key,[cx,cy,cz])
}
function nearbyWindows(camera){
 const group=Math.floor(camera[2]/8),list=[]
 for(let j=group-2;j<=group+2;j++){
  const row=paneLights.get(j)
  if(row)for(const p of row.values()){
   const d=(p[0]-camera[0])**2+(p[2]-camera[2])**2+(p[1]-camera[1])**2
   if(d<256)list.push([d,p])
  }
 }
 return list.sort((a,b)=>a[0]-b[0]).slice(0,6).flatMap(e=>e[1])
}
const batchExtents=new Map()
let cursor=0
for(const [k,parts] of chunks){
 const b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]
 for(const {arr,n} of parts)for(let i=0;i<n;i+=9){
  b[0]=Math.min(b[0],arr[i]);b[1]=Math.max(b[1],arr[i])
  b[2]=Math.min(b[2],arr[i+2]);b[3]=Math.max(b[3],arr[i+2])
  b[4]=Math.min(b[4],arr[i+1]);b[5]=Math.max(b[5],arr[i+1])
 }
 batchExtents.set(k,b)
 const first=cursor
 for(const {arr,n} of parts){
  indexScene({arr,n},cursor/9)
  G.bufferSubData(G.ARRAY_BUFFER,cursor*4,arr.subarray(0,n))
  cursor+=n
 }
 bounds.push([k,first/9,(cursor-first)/9])
}
chunks.clear();glassEdges.clear()
function streetFree(A,B){
 if(A>6.22&&(B>50.83&&B<103||B> -179.9&&B< -169.4))return false
 if(A>25.97&&A<29.61&&B> -116.88&&B< -102.66)return true
 const platform=(A>12.54&&A<15.21&&B>=339&&B<344.19)||(B>=335&&B<339.01&&A> -15&&A<29.2)||(B>313.4&&B<317.3&&A>37.74&&A<47.06)
 const junction=(A>24.97&&A<29.2&&B>=339.01&&B<345.37)||platform||(Math.abs(B+325)<3.87&&Math.abs(A)<46)||(Math.abs(B-326)<9.15&&Math.abs(A)<49)||(Math.abs(A)<37&&(Math.abs(B+74)<3.51||A>0&&Math.abs(B-46)<3.51))||(B< -325&&B> -353&&Math.abs(A)<3.55)
 if(!junction&&(B< -325||B>326||A< (B> -205.9&&B< -172.8?-10.86:B> -19.84&&B< -10.07?-10.62:(B< -108.36&&B> -127.64)?-15.15:-10.13)||A>(B>103&&B<124.4?9.78:7.83)||footprint(A,B)))return false
 if(parked.some(([u,v])=>Math.abs(u-A)<1.02&&Math.abs(v-B)<2.34))return false
 if(posts.some(([a,b])=>Math.hypot(a-A,b-B)<.39))return false
 if(gates.some(o=>Math.abs(A-o.a)<.34&&Math.abs(B-o.g)<o.w/2+.025))return false
 return !barriers.some(([a,b,u,v])=>{
  const dx=u-a,dz=v-b,t=clamp(((A-a)*dx+(B-b)*dz)/(dx*dx+dz*dz||1),0,1)
  return (a+dx*t-A)**2+(b+dz*t-B)**2<.34**2
 })
}
function toggleMode(){
 if(offline&&!yard)switchView()
 if(yard){
  raised=!raised;overhead.hidden=raised;$('source').hidden=offline||raised
  $('mode').textContent=raised?(offline?'План':'Спутник'):'Дворы 3D'
  $('label').textContent=raised?'БРАТСК / ДВОРЫ 3D':offline?'БРАТСК / ПЛАН':'БРАТСК / СПУТНИК'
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
uniform float centerZ,weatherMode;
out vec2 st;
out float k;
void main(){
 st=uv;k=kind;
 vec2 ground=pos.xz+pos.y*(weatherMode==1.?vec2(1.23,2.1):weatherMode==3.?vec2(.96,1.63):vec2(.82,.78))-vec2(0.,centerZ);
 gl_Position=vec4(ground/32.,1.-pos.y*.125,1.);
}`,`
in vec2 st;
in float k;
void main(){
 if(k>18.5||(k>14.5&&k<16.5)||k<.5 || (k>4.5 && k<5.5))discard;
 if(k>5.5&&k<6.5){
  float j=fract(sin(dot(floor(st*61.),vec2(34.4,61.7)))*1459.72);
  if(length(st-.5)>.286+j*.169||j<.24)discard;
 }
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
let sunZ=Infinity,clockTime=0
function updateLighting(){
 const target=Math.round(z/8)*8
 if(sunZ===target)return
 sunZ=target
 G.bindFramebuffer(G.FRAMEBUFFER,sunFbo);G.viewport(0,0,2048,2048)
 G.clear(G.DEPTH_BUFFER_BIT);G.enable(G.DEPTH_TEST)
 G.useProgram(sunlight);G.uniform1f(uniform(sunlight,"weatherMode"),weatherMode);G.uniform1f(uniform(sunlight,'centerZ'),sunZ)
 G.bindVertexArray(vao)
 for(const [key,start,count] of bounds){
  const b=batchExtents.get(key)
  if(key!==999&&(key<1700||key>=3700&&key<4900)&&b[2]<sunZ+36&&b[3]>sunZ-36-2.1*Math.max(0,b[5])&&b[0]<35&&b[1]>-35-1.23*Math.max(0,b[5]))
   G.drawArrays(G.TRIANGLES,start,count)
 }
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.viewport(0,0,canvas.width,canvas.height)
}

/*PLAYERS*/
/*IMPACT*/
// Exact clip inequalities for the vertex shader. Components ordered X,Z,Y.
function viewPlanes(yaw,pitch,lx,ly){
 const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.cos(pitch),u=Math.sin(pitch)
 return [[v*c,v*s,u],[v*c-lx*s,v*s+lx*c,u],[v*c+lx*s,v*s-lx*c,u],
  [(v-ly*u)*c,(v-ly*u)*s,u+ly*v],[(v+ly*u)*c,(v+ly*u)*s,u-ly*v]]
}
function inView(b,planes,eye){
 for(const [x,z,y] of planes){
  // Include swaying branches near the image edge.
  if(x*(b[x>0?1:0]-eye[0])+z*(b[z>0?3:2]-eye[2])+y*(b[y>0?5:4]-eye[1])<-.13*(Math.abs(x)+Math.abs(z)+Math.abs(y)))return false
 }
 return true
}
function chooseBatch(key,station,detail,season){
 if(key<1700)return true
 if(key<3500){
  const far=key>=2500
  const centre=(far?key-3000:Math.floor((key-2000)/8))*20+10
  return far===(Math.abs(station-centre)>detail+10)
 }
 if(key>=4900)return season!==4&&Math.abs((key-5000)*20+10-station)<detail+15
 return Math.abs(Math.floor((key-4000)/8)*20+10-station)<detail+23
}
// Optional full-resolution pass for single view. Lens and depth match scene.
const finish=program(`
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`,`
in vec2 uv;
uniform highp sampler2D imageTex,depthTex;
uniform vec2 pixel;
uniform float lensY,night;
out vec4 result;
float rangeAt(vec2 st){
 return .04/max(.00005,1.0000325-texture(depthTex,st).r);
}
void main(){
 vec3 col=texture(imageTex,uv).rgb;
 float eyeZ=rangeAt(uv);
 float ao=0.;
 if(eyeZ<48.){
  // Opposite tap pairs cancel the linear slope of a flat surface.
  float radius=clamp(.17*lensY/(eyeZ*pixel.y),2.,39.);
  for(int j=0;j<8;j++){
   float t=float(j)+.5;
   vec2 offset=vec2(cos(t*2.4),sin(t*2.4))*pixel*(radius*t*.125);
   vec2 dz=eyeZ-vec2(rangeAt(uv+offset),rangeAt(uv-offset));
   float r=.012+t*.042;
   vec2 w=1.-smoothstep(vec2(r),vec2(r*3.),abs(dz));
   ao+=dot(w,clamp(dz/r,vec2(-1.),vec2(1.)));
  }
 }
 col*=1.-min(.36,.07*max(0.,ao))*(1.-smoothstep(24.,48.,eyeZ));
 // Threshold before filtering so only luminous filaments bloom.
 vec3 bloom=vec3(0.);
 for(int j=0;j<12;j++){
  float t=float(j)+.5;
  vec2 p=uv+vec2(cos(t*2.4),sin(t*2.4))*pixel*t*(1.+.14*t);
  vec3 c=texture(imageTex,p).rgb;
  bloom+=c*smoothstep(.64,.99,max(c.r,max(c.b,c.g)))*(.115-.006*t);
 }
 col+=bloom*(.065+.36*night);
 vec2 d=uv-.5;
 col=mix(col,col*col*(3.-2.*col),.14);
 col*=1.-.295*dot(d,d);
 result=vec4(col,1.);
}`)
let filmTarget=null
function filmBuffer(){
 if(renderMode!==2||split||raised||compact||touch)return null
 const w=canvas.width,h=canvas.height
 if(filmTarget&&filmTarget.w===w&&filmTarget.h===h)return filmTarget
 if(filmTarget){
  G.deleteFramebuffer(filmTarget.fb);G.deleteTexture(filmTarget.image);G.deleteTexture(filmTarget.depth)
 }
 const fb=G.createFramebuffer(),image=texture(null),depth=G.createTexture()
 G.bindTexture(G.TEXTURE_2D,depth)
 G.texStorage2D(G.TEXTURE_2D,1,G.DEPTH_COMPONENT24,w,h)
 for(const p of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,p,G.NEAREST)
 for(const p of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,p,G.CLAMP_TO_EDGE)
 G.bindFramebuffer(G.FRAMEBUFFER,fb)
 G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,G.TEXTURE_2D,image,0)
 G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,depth,0)
 if(G.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE){
  G.bindFramebuffer(G.FRAMEBUFFER,null);G.deleteFramebuffer(fb);G.deleteTexture(image);G.deleteTexture(depth)
  filmTarget=null;renderMode=0;return null
 }
 return filmTarget={fb,image,depth,w,h}
}
function presentFilm(target,sy){
 G.bindFramebuffer(G.FRAMEBUFFER,null)
 G.disable(G.DEPTH_TEST);G.useProgram(finish)
 bind(6,target.image);bind(7,target.depth)
 G.uniform1i(uniform(finish,'imageTex'),6);G.uniform1i(uniform(finish,'depthTex'),7)
 G.uniform2f(uniform(finish,'pixel'),1/target.w,1/target.h)
 G.uniform1f(uniform(finish,'lensY'),sy)
 G.uniform1f(uniform(finish,'night'),weatherMode===4?1:0)
 G.drawArrays(G.TRIANGLES,0,3)
 bind(6,null);bind(7,null)
}

function streetDraw(){
 if(!atlas)return
 updateLighting()
 pitch=clamp(pitch,-1.25,1.25)
 const target=filmBuffer()
 G.bindFramebuffer(G.FRAMEBUFFER,target?.fb||null);G.clearColor(.71,.79,.85,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)
 G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);G.useProgram(scene)
 bind(0,atlas);bind(1,aerial3);bind(2,asphalt);bind(3,shadows);bind(4,sunDepth)
 G.uniform1i(sceneLoc("sun"),4);G.uniform1f(sceneLoc("centerZ"),sunZ)
 G.uniform1i(sceneLoc("asphalt"),2);G.uniform1i(sceneLoc("shadows"),3)
 G.uniform1i(sceneLoc('photos'),0);G.uniform1i(sceneLoc('sat'),1)
 Object.assign(hero,{x,z,yaw})
 if(!hero.down)hero.joints=pose(hero)
 G.uniform1f(sceneLoc('weatherMode'),weatherMode)
 G.uniform1f(sceneLoc('clockTime'),clockTime)
 G.uniform1i(sceneLoc('dentCount'),dents.length)
 if(dents.length)G.uniform3fv(sceneLoc('dents[0]'),new Float32Array(dents.flat()))
 const actors=(split||remote)&&mate.joints.length===17?[hero,mate]:[hero]
 G.uniform1i(sceneLoc('people'),actors.length)
 G.uniform3fv(sceneLoc('joints[0]'),new Float32Array(actors.flatMap(a=>a.joints.flat())))
 const views=split&&!raised?[hero,mate]:[hero]
 const width=Math.floor(canvas.width/views.length),ratio=width/canvas.height
 for(const [index,a] of views.entries()){
  const camera=raised?(garageView?[25.2,6.98,-104]:[x,22,z]):cameraFor(a)
  const angle=a.yaw,viewPitch=raised?elevation:index===1?secondPitch:pitch
  const sy=zoom*Math.max(1.58,ratio*1.056)
  G.viewport(index*width,0,width,canvas.height)
  const cheap=compact||renderMode===1||split||(!renderMode&&resolution<.78)
  G.uniform1i(sceneLoc('economical'),cheap?1:0)
  const lights=weatherMode===4&&!cheap?nearbyWindows(camera):[]
  G.uniform1i(sceneLoc('lightCount'),lights.length/3)
  if(lights.length)G.uniform3fv(sceneLoc('windowsNear[0]'),new Float32Array(lights))
  if(weatherMode===4)uploadStains(index,camera[0],camera[2])
  G.uniform3f(sceneLoc('eye'),...camera)
  G.uniform4f(sceneLoc('rot'),Math.cos(angle),Math.sin(angle),Math.cos(viewPitch),Math.sin(viewPitch))
  G.uniform2f(sceneLoc('lens'),sy/ratio,sy)
  G.bindVertexArray(vao)
  const planes=viewPlanes(angle,viewPitch,sy/ratio,sy)
  const reach=cheap?135:223
  const detail=raised?102:zoom*(cheap?30:renderMode===2?89:52)
  const queue=[]
  for(const entry of bounds){
   const key=entry[0],b=batchExtents.get(key)
   if(key===999){entry[3]=Infinity;queue.push(entry);continue}
   if(!chooseBatch(key,camera[2],detail,weatherMode))continue
   if(b[2]>camera[2]+reach||b[3]<camera[2]-reach||!inView(b,planes,camera))continue
   const dx=Math.max(0,b[0]-camera[0],camera[0]-b[1]),dz=Math.max(0,b[2]-camera[2],camera[2]-b[3])
   entry[3]=dx*dx+dz*dz
   queue.push(entry)
  }
  queue.sort((a,b)=>a[3]-b[3])
  for(const entry of queue)G.drawArrays(G.TRIANGLES,entry[1],entry[2])
  drawImpacts()
  if(raised||index)person(hero,slot===0)
  if((split||remote)&&a!==mate&&Math.hypot(mate.x-camera[0],mate.z-camera[2])<180)person(mate,slot!==0)
 }
 G.viewport(0,0,canvas.width,canvas.height);G.bindVertexArray(null)
 if(target)presentFilm(target,zoom*Math.max(1.58,ratio*1.056))
 const score=([,a,b])=>Math.abs((b-z)*Math.cos(yaw)-(a-x)*Math.sin(yaw))+.2*Math.hypot(a-x,b-z)+(((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))<0?75:0)
 const home=[...doors,...sites].reduce((a,b)=>score(a)<score(b)?a:b)
 $('title').textContent='Юности, '+home[0]
 $('pin').textContent=Math.round(clamp(z+325,0,651))+(raised?' м · вид сверху':' м по улице · 3D')
 $('point').style.left=(clamp((z+325)/651,0,1)*100)+'%'
 if(!ready){$('enter').disabled=false;$('enter').textContent='Начать прогулку';ready=true}
 dirty=false
}
