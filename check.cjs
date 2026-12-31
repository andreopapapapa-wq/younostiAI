const fs=require('fs')
const entry=process.argv[2]||'web'
let body=fs.readFileSync(entry.endsWith('.html')?entry:entry+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
global.atob=global.atob||require('buffer').atob;let gl=new Proxy({},{get:(t,k)=>k==='bufferData'?((target,data)=>{if(typeof data==='number')global.geom=new Float32Array(data/4)}):k==='bufferSubData'?((target,offset,data)=>geom.set(data,offset/4)):()=>true})
let el={getContext:()=>gl,append(){},style:{},setPointerCapture(){},classList:{add(){},remove(){},toggle(){}}}
const mockNodes={}
Object.assign(global,{document:{getElementById:id=>mockNodes[id]??={...el,style:{}},createElement:()=>({...el})},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:960,innerHeight:540,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null,fs})
new Function(body+`
if(typeof embedded!=='undefined'){
 for(let name of [...data.map(p=>p.jpg),...layers.map(p=>p[1]),'93.jpeg','94.jpeg','95.jpeg']){
  let uri=asset(name)
  if(!uri?.startsWith('data:image/jpeg;base64,/9j/'))throw Error(name)
 }
 console.log('Offline images',Object.keys(embedded).length)
}
console.log(geom.length,gates.length,posts.length,barriers.length)
if(used||cursor!==geom.length||chunks.size)throw Error("vertex upload")
if(!geom.every(Number.isFinite))throw Error('NaN')
for(const a of [0,5.14])for(const dir of [-1,1])for(let i=-3170;i<=3160;i++)if(!streetFree(a,dir*i/10))throw Error("blocked route "+a+" "+dir*i/10)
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
 const a=k?-10.4:8.1
 if(streetFree(a,q)||!streetFree(a-Math.sign(a)*.5,q))throw Error('entry '+q)
}
for(const [k,q,w] of spansBySide){
 const xEnd=k?-9.9:7.59
 let hit
 for(let b=q-w/2+.24;b<=q+w/2-.24;b+=.11)for(let a=k?-3.8:3.8;k?a>=xEnd:a<=xEnd;a+=k?-.11:.11){
  if(!streetFree(a,b))hit=[q,a,b]
 }
 if(hit)throw Error('blocked '+hit)
}

for(const [a,b,u,v] of [[-4,-127.34,-13.49,-127.34],[-12.55,316,-12.55,309.92],[-10.48,335,-10.48,336.75]]){
 for(let j=0;j<=96;j++)if(!streetFree(a+(u-a)*j/96,b+(v-b)*j/96))throw Error("shop approach "+b+" "+j)
}
for(const [a,b] of [[-14,-127.34],[-13,308],[-10.48,337.5]])if(streetFree(a,b))throw Error("shop wall "+b)
const green=survey[0].find(([l,r,m,c])=>l>-74&&m==='sheet'&&c==='205346')
if(!green||Math.abs(green[0]-(-62.14+4.78/2))>.01||cabinetZ-.543<green[0]||cabinetZ+.543>green[0]+2.3)throw Error('first green panel')
for(const [a,b,u,v] of [[5.14,cabinetZ,6.08,cabinetZ],[7.92,332,7.92,337.08],[34.05,322,34.05,316.94]]){
 for(let j=0;j<=96;j++)if(!streetFree(a+(u-a)*j/96,b+(v-b)*j/96))throw Error('stop approach '+b+' '+j)
}
for(const [a,b] of [[6.79,cabinetZ],[7.21,337.64],[34.85,316.39]])if(streetFree(a,b))throw Error('cabinet / seat '+b)
if(gates.some(o=>o.g===-60&&!o.k))throw Error('duplicate gate near 16E')
atlas=asphalt=shadows=aerial3=true
active=true
for(let i=0;i<doors.length;i++){
 jump(i+data.length);draw()
 if(!streetFree(x,z))throw Error('invalid spawn '+i)
}
for(let i=ends;i<patchStop;i++){
 jump(i);draw()
 if(!streetFree(x,z))throw Error('viewpoint')
 const roadZ=[326,-325,-74,46][i-ends]
 if(roadZ===46&&streetFree(-15,46))throw Error('garage barrier')
 for(let j=roadZ===46?-9:-32;j<=32;j++)if(!streetFree(j,roadZ))throw Error('junction '+j+' '+z)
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
jump(0);toggleMode();draw();keys.KeyW=1;frame(20)
if(!solid||x<=-3.3)throw Error('mode or movement')
keys.KeyW=0;let start=x;frame(50)
if(x!==start)throw Error('coast')
if(doors.length!==48||!doors.some(d=>d[0]==='16Б'))throw Error('16Б')
for(const [a,b,w,d,h] of scars)if(rut(a,b)>-.8*h)throw Error('road wear')
if(!gates.some(g=>g.g===-101.86))throw Error('18 gate')
if(streetFree(8.1,-101.86)||!streetFree(7.5,-101.86)||!streetFree(7.46,-109.44))throw Error('18 approach')
if(gates.some(o=>o.k===0&&o.g> -155.2&&o.g< -141))throw Error('22 double gate')
for(let a=0;a<4;a++)for(let b=0;b<5;b++){climate(a,b);draw();if(season!==a||hour!==b||sunHour!==b)throw Error('climate')}
for(let i=patchStop+1;i<all.length;i++){jump(i);draw();if(all[i][5]){
  if(!raised||!yard||flightHeight!==all[i][5]||x!==all[i][1]||!free(x+.2,z))throw Error('rear camera')
  switchView()
  if(!streetFree(x,z)||raised||yard)throw Error('return to street')
 }else if(!streetFree(x,z))throw Error('landmark')}
if(!streetFree(all[sideStop][1],all[sideStop][0]))throw Error('side viewpoint')
if(!bounds.some(([k])=>k===998))throw Error('tower')
onkeydown({target:{},code:'KeyT'});onkeydown({target:{},code:'KeyY'})
if(hour!==0||season!==0)throw Error('desktop climate shortcuts')
for(const [k,q,w] of spansBySide){
 if(k===1&&fenceStuds.some(z=>Math.abs(z-q)<w/2+.065))throw Error('stud at '+q)
 if(posts.some(([a,b])=>(a<0?1:0)===k&&Math.abs(a)<(k?10.4:8.1)&&Math.abs(b-q)<w/2+.39))throw Error('post at entrance '+q)
}
for(const [a,b,r,h] of collars)if(h>.4&&streetFree(a,b))throw Error('service cover')
// Tool input uses the same scene geometry as the street walk.
jump(gateStop)
const mouse={button:0,pointerId:9,clientX:480,clientY:270}
if(!surfaceGrid.hit([4.61,1.23,-101.86],[4,0,0]))throw Error('missing gate geometry')
if(!surfaceGrid.hit([0,2,-110],[0,-3,0]))throw Error('road geometry')
tools3D.key('KeyB');canvas.onpointerdown(mouse)
for(let i=0;i<20;i++){canvas.onpointermove({...mouse,clientX:456+i*3});tools3D.tick(1/60)}
canvas.onpointerup(mouse);draw()
const count=tools3D.stats()[0]
if(count<8||tools3D.stats()[3]===0)throw Error('no spray stroke')
tools3D.tick(.08)
if(tools3D.stats()[0]!==count)throw Error('spray still running')
tools3D.key('KeyZ')
if(tools3D.stats()[0])throw Error('undo')
tools3D.key('KeyG');canvas.onpointerdown(mouse)
for(let i=0;i<68;i++)tools3D.tick(1/60)
canvas.onpointerup(mouse);draw()
if(!tools3D.stats()[1]||!tools3D.stats()[2])throw Error('jet impact')
for(let i=0;i<145;i++)tools3D.tick(1/60)
if(tools3D.stats()[2])throw Error('jet still running')
tools3D.key('KeyX')
if(tools3D.mode)throw Error('tool exit')
console.log('paint, undo, water, release OK')
console.log('checked approaches',spansBySide.length)
console.log('48 spawns, photo transition, walk and stop OK')
`)()
