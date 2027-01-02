const fs=require('fs')
let body=fs.readFileSync(__dirname+"/world.js","utf8");global.loadTex=()=>({})
global.atob=global.atob||require('buffer').atob;let gl=new Proxy({},{get:(t,k)=>k==='bufferData'?((target,data)=>{if(typeof data==='number')global.geom=new Float32Array(data/4)}):k==='bufferSubData'?((target,offset,data)=>geom.set(data,offset/4)):()=>true})
let el={getContext:()=>gl,append(){},style:{},classList:{add(){}}}
Object.assign(global,{document:{getElementById:()=>el,createElement:()=>({...el})},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:960,innerHeight:540,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null,fs})
new Function(body+`
console.log(geom.length,gates.length,posts.length,barriers.length)
if(used||cursor!==geom.length||chunks.size)throw Error("vertex upload")
if(!geom.every(Number.isFinite))throw Error('NaN')
for(let i=-325;i<=326;i++)if(!streetFree(0,i))throw Error('road')
for(let o of gates){if(streetFree(o.a,o.g)||!streetFree(o.a-Math.sign(o.a)*.36,o.g))throw Error('gate '+o.g)}
const spansBySide=[...garageList,...gates.map(({k,g,w})=>[k,g,w]),...portals.map(([k,z,w])=>[k,z,w])]
for(let k of [0,1]){
 const ordered=spansBySide.filter(r=>r[0]===k).sort((a,b)=>a[1]-b[1])
 for(let i=1;i<ordered.length;i++){
  const [,q,w]=ordered[i], [,p,d]=ordered[i-1]
  if(q-p<(d+w)/2-.001)throw Error('overlap '+k+' '+q+' '+p)
 }
}
for(const [k,q] of [...portals,...garageList,[0,-109.44]]){
 const a=frontageX(k,q)
 if(streetFree(a,q)||!streetFree(a-Math.sign(a)*.5,q))throw Error('entry '+q)
}
for(let cell=-17;cell<=16;cell++)for(let d of [32,52,89])for(let x=-325;x<=326;x+=3){
 for(let band=0;band<8;band++)
  if(chooseBatch(2000+8*cell+band,x,d,0)===chooseBatch(3000+cell,x,d,0))throw Error('road LOD')
 if(chooseBatch(5000+cell,x,d,4))throw Error('winter grass')
}
if(!portals.some(p=>p[1]===-95.28))throw Error('wicket 16')
atlas=asphalt=shadows=aerial3=true
active=true
for(let i=0;i<doors.length;i++){
 jump(i+data.length);draw()
 if(!streetFree(x,z))throw Error('invalid spawn '+i)
}
for(const [k,rows] of survey.entries())for(const [l,r] of rows){
 for(let q=l;q<r;q+=.1)if(streetFree(frontageX(k,q),q))throw Error('fence gap '+k+' '+q)
}
for(const [a,q] of [[6.46,72],[6.46,97],[6.52,-175],[10.12,108],[8.1,136]])if(streetFree(a,q)||!streetFree(a-.56,q))throw Error('picket alignment '+q)
for(let q=-204;q< -174;q+=.4)if(!streetFree(-10.4,q))throw Error('open apron '+q)
if(!streetFree(8.1,108))throw Error('recessed frontage')
// A motion test alone cannot detect an invisible wall. Probe the actual rendered triangles.
for(const [a,q] of [[6.46,72],[6.46,97],[6.52,-175],[10.12,108],[8.1,136]]){
 const ray=(y,z)=>collide([a-.32,y,z],[.68,0,0])
 let count=0
 for(let j=0;j<20;j++){
  const z=q+j*.022
  if(ray(.345,z))count++
  if(a<7&&ray(1.19,z))throw Error('tall panel over pickets '+q)
 }
 if(count<4)throw Error('missing boards '+q)
}
for(const q of [-201,-194,-189,-185,-181,-177])if(collide([-9.91,.54,q],[-.81,0,0]))throw Error('rail across worksite '+q)
for(let i=ends;i<patchStop;i++){
 jump(i);draw()
 if(!streetFree(x,z))throw Error('viewpoint')
 const roadZ=[326,-325,-74,46][i-ends]
 for(let j=-32;j<=32;j++)if(streetFree(j,roadZ)!==(roadZ!==46||j>=-10))throw Error('junction '+j+' '+z)
}
jump(patchStop);draw()
if(!streetFree(x,z)||Math.abs(z+109.46)>.01||pitch>=0)throw Error('sidewalk')
switchView();toggleMode()
if(!raised||!yard)throw Error('yard camera')
for(let i=0;i<doors.length;i++){
 jump(i+data.length);draw()
 if(!raised||!streetFree(x,z))throw Error('overview '+i)
}
toggleMode()
if(raised||!yard)throw Error('satellite return')
jump(patchStop)
if(yard||!solid)throw Error('map')
jump(0);if(!offline)toggleMode();draw();keys.KeyW=1;frame(20)
if(!solid||x<=-3.3)throw Error('mode or movement')
keys.KeyW=0;let start=x;frame(50)
if(Math.abs(x-start)>.1)throw Error('coast');console.log('Coast distance',x-start)
if(doors.length!==48||!doors.some(d=>d[0]==='16Б'))throw Error('16Б')
for(const [a,b,w,d,h] of scars)if(rut(a,b)>-.8*h)throw Error('road wear')
if(!gates.some(g=>g.g===-101.86))throw Error('18 gate')
console.log('48 spawns, walk and stop OK')
for(let i=patchStop+1;i<all.length;i++){jump(i);if(!streetFree(x,z))throw Error('site')}
for(let i=streetDetails;i<all.length;i++){
 jump(i);draw()
 if(!streetFree(x,z)||pitch!==all[i][4])throw Error('street detail '+i)
}
for(let z=-316;z<=315;z+=.2){
 const [l,r,h]=walkSection(z)
 if(!streetFree((l+r)/2,z)||l>=r||!Number.isFinite(level(l,z)))throw Error('blocked walkway '+z)
 if(h>.025&&baseLevel(l,z)<baseLevel(l-.18,z))throw Error('buried kerb '+z)
}
for(const [a,b,r,h] of serviceCovers)if(Math.abs(baseLevel(a,b)-surface(a,b)-h)>.001)throw Error('cover')
if(streetFree(...pump)||!streetFree(pump[0]+.65,pump[1]))throw Error('pump approach')
if(level(5,-109.44)<.077||level(7.5,-109.44)<.11)throw Error('18 step')
console.log('Pavement, covers, pump and detail views OK')
jump(0)
const press=code=>onkeydown({code,target:{tagName:'BODY'},preventDefault(){}})
press('KeyP')
if(!split)throw Error('split')
let before=mate.x
keys.ArrowUp=1;frame(85);keys.ArrowUp=0
if(mate.x<=before)throw Error('player 2')
press('KeyL');press('KeyG')
for(let i=0;i<120;i++)updatePlayers(1/60,100+i*16)
for(const a of [hero,mate]){
 const eye=cameraFor(a)
 if(eye[0]!==a.joints[2][0]||eye[2]!==a.joints[2][2]||eye[1]>.61)throw Error('head camera')
 if(!a.down||a.joints[2][1]>.6||!a.joints.flat().every(Number.isFinite))throw Error('fall')
 for(const [l,r,lo,hi=lo] of a.links){
  let d=Math.hypot(...sub3(a.joints[l],a.joints[r]))
  if(d<lo-.05||d>hi+.05)throw Error('joint '+l+' '+r+' '+d)
 }
}
draw();press('KeyL');press('KeyG')
if(hero.down||mate.down||!streetFree(x,z))throw Error('recovery')
press('KeyT');press('KeyP')
if(split||[hero,mate].some(a=>cameraFor(a)[0]!==a.x||cameraFor(a)[2]!==a.z))throw Error('camera')
console.log('Two players, fall and recovery OK')
press('KeyJ');if(raised||yard||x<26||!streetFree(x,z)||streetFree(30.4,z)||streetFree(25.3,z))throw Error('garage walk')
press('KeyJ');if(x>0)throw Error('return')
for(let b=338.98;b<344.17;b+=.08)if(!streetFree(13.96,b))throw Error('shop path '+b)
if(streetFree(15.56,342.2)||level(14.92,342.2)!==.155||level(20,339.13)>.05)throw Error('shop step')
if(streetFree(...pump5)||!streetFree(-7.93,218))throw Error('pump 5')
for(const [A,B,C,D] of aprons){
 const y=level((A[0]+C[0])/2,(A[2]+C[2])/2)
 if(y<(A[1]+C[1])/2-.001)throw Error('below slab '+A)
}
if(level(-9,201.72)-level(-4,201.72)<.105)throw Error('garage ramp')
for(const [k,q,w] of spansBySide){
 if(posts.some(([a,b])=>Math.sign(a)===(k?-1:1)&&Math.abs(b-q)<w*.5+.15&&Math.abs(a)<(k?10.4:8.1)))throw Error('obstructed entrance '+q)
}
jump(gardenShop)
if(!streetFree(x,z)||streetFree(22.84,337.49)||streetFree(20,339.58)||!streetFree(25.33,341))throw Error('shop access')
for(const [origin,delta,kind] of [[[17.2,1.43,339],[0,0,1],10],[[25,1.43,343.22],[-1,0,0],10],[[23,1.43,339],[0,0,1],18]]){
 const hit=collide(origin,delta)
 if(!hit||materials[hit.i/3]!==kind)throw Error('shop panel '+origin+' got '+(hit&&materials[hit.i/3]))
}
press('KeyN');if(z<328)throw Error('stop shortcut')
for(const [a,b,d] of [[10.6,338.38,1],[41.8,314.07,-1]]){
 for(let q=1;q<11;q+=.1)if(!streetFree(a,b-q*d))throw Error('shelter blocked '+q)
 if(streetFree(a,b-.41*d)||streetFree(a+2.17*d,b-d))throw Error('shelter collision')
}
onkeydown({code:'KeyJ',shiftKey:true,target:{tagName:'BODY'},preventDefault(){}});if(!raised||!yard)throw Error('rear garage view')
press('Digit1');if(yard||raised)throw Error('return to street')
jump(0)
if(weatherMode!==4||level(3.71,80)<.12)throw Error('winter')
if(strideScale(0,80)!==1||strideScale(3.71,80)>=1)throw Error('drift speed')
for(const bank of banks)if(!bank.heights.every(Number.isFinite))throw Error('bank sample')
press('KeyZ')
if(z!==all[winterTower][0]||!streetFree(x,z))throw Error('tower')
jump(0)
setWeather(3)
if(level(3.71,80)>.06)throw Error('summer snow')
for(let i=0;i<5;i++){press('KeyB');draw()}
if(weatherMode!==3)throw Error('light cycle')
for(const [a,b] of parked)if(streetFree(a,b)||!streetFree(5.1,b))throw Error('parked car')
const sounds=[]
soundContext={state:'running',currentTime:0,sampleRate:44100,destination:{},
 createBuffer:(n,size,sr)=>{const a=new Float32Array(size);sounds.push(a);return {getChannelData:()=>a}},
 createBufferSource:()=>({connect(){},start(){}}),createGain:()=>({gain:{},connect(){}}),
 createStereoPanner:()=>({pan:{},connect(){}})}
function trial(A,B,Y,Z,X){
 x=A;z=B;hero.x=A;hero.z=B;hero.down=false
 yaw=hero.yaw=Math.atan2(Z-B,X-A)
 pitch=Math.atan2(Y-cameraFor(hero)[1],Math.hypot(X-A,Z-B))
 press('KeyK')
 for(let j=0;j<90;j++)advanceImpacts(1/60)
}
trial(-3.3,-110,4.7,-111.93,11.44)
if(broken.size!==2||!shards.length)throw Error('glass pane')
trial(4.92,-108.43,1.44,-108.43,7.88)
if(lids.size!==1||dents.length!==1)throw Error('mailbox')
trial(4.92,21,1.3,21,8.1)
if(dents.length!==2)throw Error('metal')
trial(4,-109.4,1.27,-109.4,8.1)
if(broken.size!==2||dents.length!==2)throw Error('solid')
const hitSounds=sounds.length;if(sounds.length<4||sounds.some(a=>!a.every(Number.isFinite)||!a.some(x=>Math.abs(x)>.01)))throw Error('sound')
hero.x=x=6;hero.z=z=20.7;hero.yaw=yaw=0;pitch=-.13
press('KeyM');keys.KeyK=1
for(let n=0;n<10;n++){hero.yaw=yaw=.01*n;advanceImpacts(.03)}
keys.KeyK=0;press('KeyM');advanceImpacts(.03)
if(ink.length<5||penMode)throw Error('marker')
soundContext.createBiquadFilter=()=>({connect(){},frequency:{},Q:{}})
soundContext.createGain=()=>({gain:{setTargetAtTime(){}},connect(){}})
soundContext.createBufferSource=()=>({connect(){},start(){},stop(){}})
for(let i=0;i<3;i++)footstep({x:[1,3.8,7][i],z:2,speed:1.75,phase:100+i*4},true)
hero.x=x=1;hero.z=z=-110;hero.yaw=yaw=0;pitch=-.54;keys.KeyU=1
for(let n=0;n<8;n++)advanceImpacts(.03)
if(!wetSpots.length||!jets.has(hero)||!spray.length)throw Error('water')
draw()
keys.KeyU=0;advanceImpacts(.05)
if(jets.size||waterAudio||sounds.length!==hitSounds+4||sounds.slice(hitSounds).some(s=>!s.every(Number.isFinite)||!s.some(v=>Math.abs(v)>.01)))throw Error('steps or water audio')
setWeather(4)
// Sweep an actual jet across two tiles of the sloped snowbank.
stains.clear()
hero.x=x=2.17;hero.z=z=80;hero.speed=0
keys.KeyU=1
for(let j=0;j<=96;j++){
 hero.yaw=yaw=(j-48)*.011;pitch=-.716+.132*Math.cos(j*.17)
 advanceImpacts(.03)
 const end=jets.get(hero).at(-1)
 if(!lastDrop.has(hero)||Math.abs(end[1]-snowHeight(end[0],end[2]))>.014)throw Error('missed snow '+j)
}
if(stains.size<2||![...stains.values()].every(t=>t.pixels.some(c=>c>142)))throw Error('stain density')
keys.KeyU=0;advanceImpacts(.03)
if(lastDrop.size)throw Error('water stroke release')
const saved=stainVersion
for(let i=0;i<320;i++)advanceImpacts(.05)
if(!stains.size||stainVersion!==saved)throw Error('lost snow drawing')
uploadStains(0,2,80);uploadStains(1,2,-200)
if(!snowViews[0].versions.some(v=>v>0)||snowViews[1].versions.some(v=>v>0))throw Error('split texture')
setWeather(3)
if(stains.size)throw Error('summer drawing')
setWeather(4)
for(let i=0;i<4;i++){
 const a=towerCorner(i,0,24,4),b=towerCorner(i,1,24,4)
 if(Math.hypot(a[0]-b[0],a[2]-b[2])!==8||a[0]!==b[0]&&a[2]!==b[2])throw Error('tower profile')
}
console.log('Sloped snow, stroke persistence, split view and square trusses OK')
const printCount=prints.length
for(const actor of [hero,mate])for(let i=1;i<=3;i++){actor.phase=PI*(400+i);actor.speed=1.5;footstep(actor,true)}
if(prints.length!==printCount+6||!sounds.at(-1).some(v=>Math.abs(v)>.04))throw Error('snow steps')
draw()
reset();jump(0);active=true
if(!gates.some(g=>g.g===-117.62&&g.w===2.04)||!survey[0].some(r=>r[2]==='square'))throw Error('west gate')
if(!batchExtents.size||[...batchExtents.values()].some(b=>!b.every(Number.isFinite)))throw Error('culling bounds')
const angleBefore=yaw
document.pointerLockElement=canvas
canvas.onpointermove({movementX:1400,movementY:-1000})
if(mouseX||mouseY)throw Error('mouse spike')
canvas.onpointermove({movementX:100,movementY:0})
for(let i=0;i<16;i++)frame(last+1000/120)
if(Math.abs(yaw-angleBefore-.205)>1e-5)throw Error('mouse response')
const height=cameraFor(hero)[1];hero.phase+=1.3;hero.speed=4
if(cameraFor(hero)[1]!==height)throw Error('camera bob')
press('F2');if(renderMode!==1||resolution!==.8||canvas.width!==768)throw Error('fast')
press('F2');if(renderMode!==2||resolution!==1||canvas.width!==Math.round(960*1.33))throw Error('high')
press('F2');press('F3');if(renderMode||showStats)throw Error('auto')
// Generate visible points in camera space for oblique, split and overhead views.
for(let i=0;i<800;i++){
 const yaw=i*.271,pitch=1.47*Math.sin(i*.071),lx=i%2?1.056:1.88,ly=1.74
 const eye=[2,1.69,-110],planes=viewPlanes(yaw,pitch,lx,ly)
 const z=1+i%90,side=z*Math.sin(i)/lx,up=z*Math.cos(3*i)/ly
 const f=z*Math.cos(pitch)-up*Math.sin(pitch)
 const X=eye[0]+f*Math.cos(yaw)-side*Math.sin(yaw)
 const Y=eye[1]+z*Math.sin(pitch)+up*Math.cos(pitch)
 const Z=eye[2]+f*Math.sin(yaw)+side*Math.cos(yaw)
 if(!inView([X-.01,X+.01,Z-.01,Z+.01,Y-.01,Y+.01],planes,eye))throw Error('visible point rejected '+i)
}
console.log('800 camera samples and graphics modes OK')
console.log('Gate layout, culling bounds, mouse filtering and stable eye OK')
console.log('Marker, flow, throw, glass, mailbox, dents, sound synthesis and five lighting modes OK')

stones.length=0
setWeather(0)
stones.push({p:[0,1.2,-110],v:[0,-2,0],life:0})
let bounced=false
for(let n=0;n<100;n++){advanceImpacts(.01);if(stones.some(s=>s.v[1]>0))bounced=true}
if(!bounced)throw Error('no rebound')
stones.length=0
setWeather(4)
stones.push({p:[0,1.2,-110],v:[0,-2,0],life:0})
for(let n=0;n<50;n++)advanceImpacts(.01)
if(stones.length)throw Error('snow did not catch stone')
console.log('Stone rebound and snow absorption OK')
`)()
