// Fixed-step projectiles, local glass fragments and original Web Audio effects.
let soundContext
function enableEffects(){
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext
 if(!Context)return
 try{
  soundContext??=new Context()
  if(soundContext.state==='suspended')soundContext.resume().catch(()=>{})
 }catch{}
}
function impactSound(p,type,volume=1){
 const glass=type==='glass',metalHit=type==='metal'||type==='mail'
 const ctx=soundContext
 if(!ctx||ctx.state!=='running')return
 const t=ctx.currentTime,dx=p[0]-x,dz=p[2]-z
 const pan=ctx.createStereoPanner()
 pan.pan.value=clamp((dz*Math.cos(yaw)-dx*Math.sin(yaw))/Math.max(1,Math.hypot(dx,dz)),-1,1)
 const out=ctx.createGain()
 out.gain.value=volume*.77/(1+.061*Math.hypot(dx,dz))
 out.connect(pan);pan.connect(ctx.destination)
 const duration=glass?1.56:metalHit?1.1:.24,sr=ctx.sampleRate
 const sample=ctx.createBuffer(1,Math.ceil(duration*sr),sr),a=sample.getChannelData(0)
 const burst=(start,freq,decay,amp,amount)=>{
  let old=0
  for(let i=0,k=Math.floor(sr*start);i<sr*decay*6&&k<a.length;i++,k++){
   const u=i/sr,n=Math.random()*2-1
   a[k]+=amp*Math.exp(-u/decay)*(Math.sin(2*PI*freq*u)+amount*(n-old*.68))
   old=n
  }
 }
 burst(0,glass?632:175,.023,.17,.84)
 if(metalHit){
  const pitch=type==='mail'?1.68:1
  for(const f of [171,339,573,937,1693])burst(.002,f*pitch,.083+Math.random()*.107,.123,.057)
  if(type==='mail')for(const t of [.079,.148,.49,.617])burst(t,714+t*831,.039,.096,.45)
 }else if(glass){
  for(const f of [987,1831,3257,4528,7011])burst(.004,f,.066,.094,.36)
  const fall=Math.sqrt(2*Math.max(.2,p[1])/9.81)
  for(let i=0;i<38;i++){
   const delay=i<15?.009+.23*Math.random():fall*(.72+Math.random()*.73)
   const f=1370+Math.random()*4900
   burst(delay,f,.019+.055*Math.random(),.048,.18)
   burst(delay+.018,f*1.41,.031,.021,.12)
  }
 }
 for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i])
 const source=ctx.createBufferSource()
 source.buffer=sample;source.connect(out)
 source.onended=()=>{source.disconnect();out.disconnect();pan.disconnect()}
 source.start(t)
}
const dents=[],lids=new Map()
const stones=[],shards=[],broken=new Set()
let launchId=0,lastLaunch=null,seenLaunch='',secondPitch=.12
function launch(a){
 if(a.down||!active||!solid||yard||raised||a.cooldown>0)return
 enableEffects()
 a.cooldown=.42
 const r=a===hero?pitch:secondPitch,q=a.yaw,p=cameraFor(a)
 // Range the centre of the view so an aimed throw clears the nearer part of its arc.
 const ray=[Math.cos(q)*Math.cos(r),Math.sin(r),Math.sin(q)*Math.cos(r)]
 let range=12
 for(let j=0;j<28;j++){
  const hit=collide(add3(p,ray,j),ray)
  if(hit){range=Math.hypot(...sub3(hit.p,p));break}
 }
 const v=ray.map(n=>22*n)
 v[1]+=4.905*range/22
 stones.push({p,v,life:0})
 if(network)lastLaunch=[++launchId,...p,...v]
 dirty=true
}
function receiveLaunch(id,shot){
 if(!shot||seenLaunch===id+':'+shot[0])return
 seenLaunch=id+':'+shot[0]
 stones.push({p:shot.slice(1,4),v:shot.slice(4),life:0})
}
function collide(p,d){
 let best=1.00001,hit=-1
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cells=new Set([cellKey(p[0],p[2]),cellKey(p[0]+d[0],p[2]),cellKey(p[0],p[2]+d[2]),cellKey(p[0]+d[0],p[2]+d[2])])
 for(const key of cells)for(const i of collisionCells.get(key)||[]){
  if(broken.has(i)&&!glassRemains.has(panes.get(i)))continue
  const a=vertexAt(i),b=sub3(vertexAt(i+1),a),c=sub3(vertexAt(i+2),a)
  const h=cross3(d,c),det=dot(b,h)
  if(Math.abs(det)<.0000001)continue
  const s=sub3(p,a),u=dot(s,h)/det
  if(u<0||u>1)continue
  const q=cross3(s,b),v=dot(d,q)/det
  if(v<0||u+v>1)continue
  const t=dot(c,q)/det
  if(t>0&&t<best&&(!broken.has(i)||onRim(i,add3(p,d,t)))){best=t;hit=i}
 }
 return hit<0?null:{i:hit,p:add3(p,d,best)}
}
// Clip the actual pane in local coordinates into irregular cells around the impact.
const glassRemains=new Map()
function fracture(i,p){
 if(!panes.has(i))return
 const parts=panes.get(i),N=unit3(cross3(sub3(vertexAt(i+1),vertexAt(i)),sub3(vertexAt(i+2),vertexAt(i))))
 const U=unit3([N[2],0,-N[0]])
 const project=v=>[(v[0]-p[0])*U[0]+(v[2]-p[2])*U[2],v[1]-p[1]]
 const world=([u,h])=>[p[0]+u*U[0],p[1]+h,p[2]+u*U[2]]
 const points=parts.flatMap(j=>[0,1,2].map(n=>project(vertexAt(j+n))))
 const L=Math.min(...points.map(q=>q[0])),R=Math.max(...points.map(q=>q[0]))
 const B=Math.min(...points.map(q=>q[1])),T=Math.max(...points.map(q=>q[1]))
 const area=(R-L)*(T-B)
 let seed=(parts[0]+13993)|0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function detach(poly){
  const center=poly.reduce((q,a)=>add3(q,a,1/poly.length),[0,0,0])
  const v=add3(sub3(center,p),N,rand()*3-1.5)
  v[1]=rand()*1.7-.41
  shards.push({p:center,v,poly:poly.map(q=>sub3(q,center)),r:.04,t:rand()*6.28,age:0,spin:5+rand()*12})
 }
 const existing=glassRemains.get(parts)
 if(existing){
  for(const poly of existing)detach(poly)
  glassRemains.delete(parts)
  return
 }
 const seeds=[[0,0]]
 for(let j=0;j<20;j++){
  const t=2*PI*j/20,r=.031+rand()*.16
  seeds.push([Math.cos(t)*r,Math.sin(t)*r])
 }
 for(let j=0;j<Math.min(89,22+area*26);j++)seeds.push([L+rand()*(R-L),B+rand()*(T-B)])
 const keep=[]
 const outline=points.filter((a,j)=>!points.slice(0,j).some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<.001))
 const mid=[(L+R)/2,(B+T)/2]
 outline.sort((a,b)=>Math.atan2(a[1]-mid[1],a[0]-mid[0])-Math.atan2(b[1]-mid[1],b[0]-mid[0]))
 for(const a of seeds){
  let cell=outline
  for(const b of seeds){
   if(a===b||!cell.length)continue
   const D=q=>(q[0]-(a[0]+b[0])*.5)*(b[0]-a[0])+(q[1]-(a[1]+b[1])*.5)*(b[1]-a[1])
   const clipped=[]
   for(let j=0;j<cell.length;j++){
    const u=cell[j],v=cell[(j+1)%cell.length],d=D(u),e=D(v)
    if(d<=0)clipped.push(u)
    if((d<=0)!==(e<=0))clipped.push(add3(u,sub3(v,u),d/(d-e)))
   }
   cell=clipped
  }
  if(cell.length<3)continue
  const touches=cell.some(([u,h])=>Math.min(u-L,R-u,h-B,T-h)<.004)
  const poly=cell.map(q=>world(add3(q,sub3(a,q),.009)))
  if(touches&&Math.hypot(...a)>.21&&rand()>.21)keep.push(poly)
  else detach(poly)
 }
 glassRemains.set(parts,keep)
 G.bindBuffer(G.ARRAY_BUFFER,buffer)
 for(const j of parts){
  broken.add(j)
  const src=[]
  for(let n=j;n<j+3;n++)src.push(...vertexAt(n),0,0,.042,.049,.057,16)
  G.bufferSubData(G.ARRAY_BUFFER,j*36,new Float32Array(src))
 }
 if(shards.length>420)shards.splice(0,shards.length-420)
 dirty=true
}
function onRim(i,q){
 const pieces=glassRemains.get(panes.get(i))
 if(!pieces?.length)return false
 const N=cross3(sub3(vertexAt(i+1),vertexAt(i)),sub3(vertexAt(i+2),vertexAt(i)))
 return pieces.some(poly=>{
  let sign=0
  for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length],n=cross3(sub3(b,a),sub3(q,a))
   const t=Math.sign(n[0]*N[0]+n[1]*N[1]+n[2]*N[2])
   if(t&&sign&&sign!==t)return false
   if(t)sign=t
  }
  return true
 })
}
function applyHit(hit){
 if(!hit)return 'ground'
 const {i,p}=hit
 if(panes.has(i)){fracture(i,p);return 'glass'}
 const box=mailboxes.find(([u,y,v,h,w])=>Math.abs(p[0]-u)<.22&&p[1]>y-.02&&p[1]<y+h+.067&&Math.abs(v-p[2])<w*.57)
 if(box&&!lids.has(box)){
  lids.set(box,0)
  for(let n=0;n<12;n++){
   const v=[-Math.sign(p[0])*(.41+Math.random()),Math.random()*1.27,Math.random()*1.8-.9]
   shards.push({p,v,r:.012+Math.random()*.018,t:n,age:0})
  }
 }
 const k=materials[i/3]
 if(box||[2,3,13,17].includes(k)){
  if(dents.length===24)dents.shift()
  dents.push(p)
  return box?'mail':'metal'
 }
 return 'solid'
}
function advanceImpacts(dt){
 advanceTools(dt)
 for(const [box,t] of lids)if(t<1.1){lids.set(box,t+dt);dirty=true}

 for(const a of [hero,mate])a.cooldown=Math.max(0,(a.cooldown||0)-dt)
 if(!stones.length&&!shards.length)return
 dirty=true
 for(let l=stones.length-1;l>=0;l--){
  const s=stones[l]
  for(let left=dt;left>0;){
   const h=Math.min(left,1/120);left-=h
   const d=s.v.map(v=>v*h);d[1]-=4.905*h*h;s.v[1]-=9.81*h;s.life+=h
   const hit=collide(s.p,d)
   s.p=hit?hit.p:add3(s.p,d)
   if(hit||s.p[1]<=level(s.p[0],s.p[2])+.044||s.life>3){
    if(s.life<=3)impactSound(s.p,applyHit(hit))
    stones.splice(l,1);break
   }
  }
 }
 for(let i=shards.length-1;i>=0;i--){
  const s=shards[i];s.age+=dt;s.v[1]-=9.81*dt;s.p=add3(s.p,s.v,dt)
  if(s.age>(s.poly?11:1.92)){shards.splice(i,1);continue}
  const floor=level(s.p[0],s.p[2])+.012
  if(s.p[1]<floor){
   s.p[1]=floor
   s.v[1]*=-.29;s.v[0]*=.67;s.v[2]*=.67
   if(s.v[1]<.19)s.rest=true
  }
 }
}
function drawImpacts(){
 const vertices=[]
 const tri=(a,b,c,t)=>{for(const p of [a,b,c])vertices.push(...p,0,0,...t,4)}
 for(const box of mailboxes){
  const [u,y,v,h,w]=box
  if(Math.abs(v-z)>150&&(!split||Math.abs(v-mate.z)>150))continue
  if(v===-108.43&&!lids.has(box))continue
  const side=Math.sign(u),t=lids.get(box)||0,floor=level(u-side*.54,v)+.028
  const hit=(.81+Math.sqrt(.81*.81+19.62*Math.max(0,y+h+.014-floor)))/9.81
  const bounce=Math.max(0,t-hit)
  const hop=Math.max(0,bounce*(1.16-4.905*bounce))
  const Y=Math.max(floor,y+h+.014+t*.81-4.905*t*t)+hop
  const angle=Math.min(1,t/hit)*PI*2+side*hop*6
  const point=(a,b,c)=>[u-side*(.033+.415*Math.min(1,t/hit)+.095*(1-Math.exp(-9*bounce)))+a*Math.cos(angle)-c*Math.sin(angle),Y+a*Math.sin(angle)+c*Math.cos(angle),v+b]
  const layer=c=>[point(-.125,-w*.58,c),point(.125,-w*.58,c),point(.125,w*.58,c),point(-.125,w*.58,c)]
  const A=layer(.016),B=layer(-.016)
  for(const r of [A,B]){tri(r[0],r[1],r[2],metal);tri(r[0],r[2],r[3],metal)}
  for(let j=0;j<4;j++){const k=(j+1)%4;tri(A[j],B[j],B[k],iron);tri(A[j],B[k],A[k],iron)}
 }
 for(const {p} of stones){
  const ring=i=>add3(p,[.071*Math.sin(i*PI/4),.012*Math.cos(i*PI/2),.061*Math.cos(i*PI/4)])
  for(let i=0;i<8;i++)for(const s of [-1,1])tri(ring(i),ring(i+1),add3(p,[.009,.055*s,.004]),[.304+.064*Math.sin(i),.273,.229])
 }
 function glassPiece(poly,tint){
  const n=poly.length
  for(let j=1;j<n-1;j++)tri(poly[0],poly[j],poly[j+1],tint)
  for(let j=0;j<n;j++){
   const a=poly[j],b=poly[(j+1)%n],c=poly[(j+2)%n]
   const edge=add3(b,unit3(sub3(c,b)),.007)
   tri(a,edge,b,[.71,.834,.873])
  }
 }
 for(const pieces of glassRemains.values())for(const poly of pieces){
  if(Math.abs(poly[0][2]-z)>100)continue
  const t=.192+.147*Math.abs(Math.sin(poly[0][1]*33))
  glassPiece(poly.map(v=>add3(v,[-Math.sign(v[0])*.005,0,0])),[t*.85,t,t*1.17])
 }
 for(const {p,r,age,t,poly,spin,rest} of shards){
  const a=t+age*(spin||12),v=[r*Math.cos(a),r*Math.sin(a),r*.41],u=[-v[1]*.54,v[2],v[0]]
  const f=.356+.831*Math.pow(Math.abs(Math.cos(a*1.3)),8)
  if(poly){
   const verts=poly.map(([x,y,z])=>{
    const d=Math.hypot(x,z)*Math.sign(x||z)
    const w=d*Math.cos(t)-y*Math.sin(t),h=y*Math.cos(t)+d*Math.sin(t)
    return add3(p,[w,rest?.001:h*Math.sin(a),rest?h:h*Math.cos(a)])
   })
   glassPiece(verts,[f*.75,f*.93,f])
  }else tri(add3(p,v),add3(p,v,-.72),add3(p,u),[f*.84,f,f*1.075])
 }
 if(weatherMode===4)snowTracks((a,b,c,t)=>{for(const p of [a,b,c])vertices.push(...p,0,0,...t,25)})
 renderTools(tri,weatherMode===4?(a,b,c,t)=>{for(const p of [a,b,c])vertices.push(...p,0,0,...t,25)}:tri)
 G.bindVertexArray(personVAO);G.bindBuffer(G.ARRAY_BUFFER,personBuffer)
 G.bufferData(G.ARRAY_BUFFER,new Float32Array(vertices),G.DYNAMIC_DRAW)
 G.drawArrays(G.TRIANGLES,0,vertices.length/9)
}
// Temporary water, wet spots and surface ink. Coordinates are shared with the collision mesh.
const ink=[],spray=[],wetSpots=[],jets=new Map(),pens=new Map()
const colours=[[.051,.045,.055],[.75,.074,.042],[.083,.219,.696],[.99,.92,.699]]
let penMode=false,penDown=false,inkIndex=0,inkSeq=0,remoteSeq=0,waterAudio=null
const surfaceNormal=i=>unit3(cross3(sub3(vertexAt(i+1),vertexAt(i)),sub3(vertexAt(i+2),vertexAt(i))))
function writeLine(a,b,n,c){
 ink.push({a,b,n,c})
 if(ink.length>2400)ink.shift()
 dirty=true
}
function stroke(a,down,r){
 if(!down){pens.delete(a);return}
 const p=cameraFor(a),dir=[Math.cos(r)*Math.cos(a.yaw),Math.sin(r),Math.cos(r)*Math.sin(a.yaw)]
 let hit
 for(let j=0;j<3&&!hit;j++)hit=collide(add3(p,dir,j),dir)
 if(!hit){pens.delete(a);return}
 const n=surfaceNormal(hit.i)
 if(n.reduce((q,x,i)=>q+x*dir[i],0)>0)for(let k=0;k<3;k++)n[k]*=-1
 const q=add3(hit.p,n,.009),last=pens.get(a)
 const dist=last?Math.hypot(...sub3(q,last.p)):10
 if(dist<.008)return
 const prev=last&&dist<.36&&Math.hypot(...sub3(n,last.n))<.32?q.map((_,j)=>last.p[j]):q
 writeLine(prev,q,n,inkIndex)
 pens.set(a,{p:q,n})
 if(network&&a===hero){
  penEvents.push([++inkSeq,...prev,...q,...n,inkIndex])
  if(penEvents.length>14)penEvents.shift()
 }
}
const penEvents=[]
function waterSound(on){
 if(!on&&waterAudio){
  const [ctx,src,g]=waterAudio
  g.gain.setTargetAtTime(0,ctx.currentTime,.061)
  src.stop(ctx.currentTime+.36);waterAudio=null
 }
 const ctx=soundContext
 if(!on||waterAudio||!ctx?.createBiquadFilter)return
 const src=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter()
 const wave=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=wave.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(.51+.22*Math.sin(i*.004)+.15*Math.sin(i*.001))
 filter.type='bandpass';filter.frequency.value=2140;filter.Q.value=.49
 g.gain.value=.153;src.buffer=wave;src.loop=true
 src.connect(filter);filter.connect(g);g.connect(ctx.destination);src.start()
 waterAudio=[ctx,src,g]
}
// A world-space stain mask. Only occupied 4 m tiles live on the CPU.
// Each viewport caches its own 16 m square, including both sides of tile seams.
const stains=new Map(),lastDrop=new Map(),snowViews=[]
const tileKey=(x,z)=>x+z*1024
let stainVersion=0
function snowDab(x,z,amount){
 const X=x*32-.5,Z=z*32-.5
 for(let j=Math.floor(Z)-2;j<=Z+3;j++)for(let i=Math.floor(X)-2;i<=X+3;i++){
  const falloff=1-((i-X)**2+(j-Z)**2)/6.76
  if(falloff<=0)continue
  const key=tileKey(Math.floor(i/128),Math.floor(j/128))
  let tile=stains.get(key)
  if(!tile){
   if(stains.size>=256)stains.delete(stains.keys().next().value)
   tile={pixels:new Uint8Array(16384)}
   stains.set(key,tile)
  }
  const pos=(i&127)+128*(j&127)
  tile.pixels[pos]=Math.min(255,tile.pixels[pos]+Math.round(amount*falloff*falloff))
  tile.version=++stainVersion
 }
}
function snowStroke(actor,p){
 const old=lastDrop.get(actor),dist=old?Math.hypot(...sub3(p,old)):Infinity
 if(dist<.64){
  const n=Math.ceil(dist*40)
  for(let i=1;i<n;i++)snowDab(old[0]+(p[0]-old[0])*i/n,old[2]+(p[2]-old[2])*i/n,138)
 }
 snowDab(p[0],p[2],dist<.018?59:186)
 lastDrop.set(actor,p)
}
const blankTile=new Uint8Array(16384)
function uploadStains(view,x,z){
 let cache=snowViews[view]
 if(!cache){
  cache=snowViews[view]={tex:G.createTexture(),versions:[]}
  bind(5,cache.tex)
  G.texImage2D(G.TEXTURE_2D,0,G.R8,512,512,0,G.RED,G.UNSIGNED_BYTE,null)
  for(const param of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,param,G.LINEAR)
  for(const param of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,param,G.CLAMP_TO_EDGE)
 }else bind(5,cache.tex)
 const X=Math.floor(x/4)-2,Z=Math.floor(z/4)-2
 G.uniform1i(sceneLoc('stainMap'),5)
 G.uniform2f(sceneLoc('stainBase'),X*4,Z*4)
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const tile=stains.get(tileKey(X+i,Z+j)),slot=j*4+i,version=tile?.version||0
  if((cache.versions[slot]||0)===version)continue
  G.texSubImage2D(G.TEXTURE_2D,0,128*i,128*j,128,128,G.RED,G.UNSIGNED_BYTE,tile?.pixels||blankTile)
  cache.versions[slot]=version
 }
}
function emitWater(a,r){
 const v=clamp(r+(weatherMode===4?.38:.18),-.78,.53),c=Math.cos(a.yaw),s=Math.sin(a.yaw)
 const start=[a.x+.265*c,level(a.x,a.z)+.921,a.z+.265*s]
 const speed=4.36+.039*Math.sin(flowTime*18)
 const point=t=>[start[0]+c*speed*Math.cos(v)*t,start[1]+speed*Math.sin(v)*t-4.905*t*t,start[2]+s*speed*Math.cos(v)*t]
 const path=[start]
 let normal=[0,1,0],end=start,onSnow=false
 for(let j=1;j<=27;j++){
  const prev=end;end=point(j*.033)
  const hit=collide(prev,sub3(end,prev))
  // Test the snow before a wall behind it. Bisect at first contact to avoid
  // skipping from one side of a ridge to the other at low frame rates.
  const limit=hit?hit.p:end
  if(limit[1]<=level(limit[0],limit[2])+.009){
   let lo=prev,hi=limit
   for(let i=0;i<8;i++){
    const m=add3(lo,sub3(hi,lo),.5)
    if(m[1]>level(m[0],m[2])+.009)lo=m
    else hi=m
   }
   end=hi
   const [x,,z]=end
   normal=unit3([level(x-.02,z)-level(x+.02,z),.04,level(x,z-.02)-level(x,z+.02)])
   onSnow=weatherMode===4&&snowHeight(x,z)>baseLevel(x,z)+.003
   path.push(end);break
  }
  if(hit){
   normal=surfaceNormal(hit.i)
   if(normal[0]*c+normal[2]*s>0)normal=normal.map(t=>-t)
   end=add3(hit.p,normal,.012)
   path.push(end);break
  }
  path.push(end)
 }
 if(onSnow)snowStroke(a,end)
 else lastDrop.delete(a)
 jets.set(a,path)
 const spot=wetSpots.find(b=>b.onSnow===onSnow&&Math.hypot(...sub3(end,b.p))<.094)
 if(spot){spot.age=0;spot.r=Math.min(.29,spot.r+.006)}
 else wetSpots.push({p:end,n:normal,r:.055,age:0,onSnow})
 if(wetSpots.length>112)wetSpots.shift()
 for(let j=0;j<3;j++){
  const velocity=add3([Math.random()-.5,.33+Math.random(),Math.random()-.5],normal,.38)
  spray.push({p:end,v:velocity,t:0})
 }
}
let flowTime=0,jetStep=0
function advanceTools(dt){
 const play=active&&solid&&!raised&&!yard
 const left=play&&!hero.down,right=play&&split&&!mate.down
 footstep(hero,left)
 if(split||remote)footstep(mate,play&&!mate.down)
 stroke(hero,left&&penMode&&(penDown||keys.KeyK),pitch)
 stroke(mate,right&&keys.KeyI,secondPitch)
 const opts=[[hero,left&&keys.KeyU,pitch],[mate,right&&keys.KeyY||play&&remote&&peer?.flow!=null&&!mate.down,split?secondPitch:peer?.flow]]
 flowTime+=dt;jetStep+=dt
 const step=jetStep>=1/40
 if(step)jetStep%=1/40
 for(const [a,run,r] of opts){
  if(run&&step)emitWater(a,r)
  if(!run){lastDrop.delete(a);if(jets.delete(a))dirty=true}
 }
 waterSound(jets.size>0)
 if(spray.length||wetSpots.length||jets.size)dirty=true
 for(let i=spray.length-1;i>=0;i--){
  const s=spray[i];s.t+=dt;s.v[1]-=9.81*dt;s.p=add3(s.p,s.v,dt)
  if(s.t>.41||s.p[1]<level(s.p[0],s.p[2]))spray.splice(i,1)
 }
 for(let i=wetSpots.length-1;i>=0;i--)if((wetSpots[i].age+=dt)>15)wetSpots.splice(i,1)
}
function renderTools(tri,liquid){
 const basis=n=>unit3(cross3(n,Math.abs(n[1])>.8?[1,0,0]:[0,1,0]))
 function disk(p,n,r,c,count,wet=false){
  const u=basis(n),v=cross3(u,n)
  const at=t=>{
   const R=wet?r*(1+.11*Math.cos(5*t+p[2])+.07*Math.sin(9*t+p[0])):r
   return add3(add3(p,u,R*Math.sin(t)),v,R*Math.cos(t))
  }
  for(let i=0;i<count;i++)tri(p,at(i*PI*2/count),at((i+1)*PI*2/count),c)
 }
 for(const {a,b,n,c} of ink){
  if(Math.abs(b[2]-z)>55&&(!split||Math.abs(b[2]-mate.z)>55))continue
  const side=unit3(cross3(sub3(a,b),n)),colour=colours[c]
  const l=add3(a,side,.016),r=add3(a,side,-.016),L=add3(b,side,.016),R=add3(b,side,-.016)
  tri(l,r,R,colour);tri(l,R,L,colour);disk(b,n,.016,colour,6)
 }
 for(const {p,n,r,age,onSnow} of wetSpots)if(!onSnow)disk(p,n,r*Math.min(1,(15-age)/4),[.394,.32,.151],23,true)
 for(const path of jets.values()){
  const u=unit3(cross3(sub3(path[1],path[0]),[0,1,0]))
  let ring
  for(let i=0;i<path.length;i++){
   const p=path[i],v=unit3(cross3(u,sub3(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)])))
   const radius=(.012-.00021*i)*(1+.13*Math.sin(i*1.6-flowTime*30))
   const next=Array.from({length:7},(_,j)=>add3(add3(p,u,radius*Math.cos(j*2*PI/7)),v,radius*Math.sin(j*2*PI/7)))
   if(ring)for(let j=0;j<7;j++){
    const k=(j+1)%7,c=j===3?[1,.963,.517]:[.91,.713,.118]
    liquid(ring[j],next[j],ring[k],c);liquid(next[j],next[k],ring[k],c)
   }
   ring=next
  }
 }
 for(const {p} of spray)liquid(add3(p,[.011,0,.009]),add3(p,[-.011,0,-.009]),add3(p,[0,.03,0]),[1,.837,.292])
}

// Use the same stride phase as the character animation.
const prints=[],lastSteps=new WeakMap()
function stamp(a,stride){
 const side=stride%2?1:-1,cos=Math.cos(a.yaw),sin=Math.sin(a.yaw)
 const X=a.x-side*.102*sin,Z=a.z+side*.102*cos
 if(prints.length>=72)prints.shift()
 const points=[]
 for(const [u,v] of [[-.14,-.04],[-.14,.04],[-.039,.044],[-.039,-.044],[-.018,-.052],[-.018,.052],[.092,.056],[.139,.028],[.139,-.028],[.092,-.056]]){
  const x=X+cos*u-sin*v,z=Z+sin*u+cos*v
  points.push([x,level(x,z)+.014,z])
 }
 prints.push({points,time:clockTime,X,Z,depth:1-strideScale(X,Z)})
}
function snowTracks(tri){
 while(prints.length&&clockTime-prints[0].time>48)prints.shift()
 for(const {points:p,time,X,Z,depth} of prints){
  const age=clockTime-time
  if(age<.39){
   for(let j=0;j<6+depth*18;j++){
    const theta=j*2.39+X
    const radius=.066+age*(.39+depth+.21*Math.cos(j))
    const x=X+radius*Math.cos(theta),z=Z+radius*Math.sin(theta)
    const y=p[1][1]+age*(.69+.49*Math.sin(12.3*j)+depth*1.35-4.9*age)
    if(y<=p[1][1])continue
    tri([x-.013,y,z],[x+.013,y,z+.016],[x,y+.025,z-.012],[.96,.98,1])
   }
  }
  const fade=smooth((clockTime-time-26)/22)
  const ink=[.271+.18*fade,.356+.19*fade,.49+.18*fade]
  for(const [a,b] of [[0,3],[4,9]])for(let i=a+1;i<b;i++)tri(p[a],p[i],p[i+1],ink)
  for(const u of [.16,.42,.68]){
   const edge=(a,b,t)=>p[a].map((v,j)=>v+(p[b][j]-v)*t+(j===1?.003:0))
   const A=edge(4,9,u),B=edge(5,6,u+.08),C=edge(5,6,u+.18),D=edge(4,9,u+.1)
   tri(A,B,C,[.48,.57,.72]);tri(C,D,A,[.48,.57,.72])
  }
 }
}

function footstep(a,walking){
 const stride=Math.floor(a.phase/Math.PI),ctx=soundContext
 if(lastSteps.get(a)===stride)return
 lastSteps.set(a,stride)
 if(!walking||a.speed<.24)return
 const snow=weatherMode===4
 if(snow)stamp(a,stride)
 if(!ctx?.createBiquadFilter)return
 const [l,r,h]=walkSection(a.z),d=Math.abs(a.x)
 const hard=d<3||h>0&&a.x>l&&a.x<r
 const grass=!hard&&d>6.25
 const wet=wetSpots.some(s=>Math.hypot(s.p[0]-a.x,s.p[2]-a.z)<.32)
 const hz=ctx.sampleRate,b=ctx.createBuffer(1,Math.floor(hz*.28),hz),samples=b.getChannelData(0)
 let bass=0,grit=0,low=0
 const gain=.54*Math.min(1,.21+a.speed*.21),tone=(grass?76:hard?118:92)+Math.random()*13
 for(let i=0;i<samples.length;i++){
  const t=i/hz,n=Math.random()*2-1
  if(snow){
   low+=.4*(n-low)
   if(Math.random()<.033)grit=Math.random()
   grit*=Math.exp(-970/hz)
   const pressure=Math.exp(-22*t)+.71*Math.exp(-32*Math.abs(t-.108))
   samples[i]=gain*Math.min(1,t*480)*pressure*(low*.67+grit*n*.91+.113*Math.sin(t*524*Math.exp(-t*2.7)))
   continue
  }
  low+=.24*(n-low);bass+=.039*(low-bass)
  if(Math.random()< (wet?.003:hard?.00055:.005))grit=Math.random()
  grit*=Math.exp(-310/hz)
  const sole=Math.exp(-21*t)+.53*Math.exp(-42*Math.abs(t-.084))
  const heel=.19*Math.sin(6.283*t*(tone-91*t))*Math.exp(-38*t)
  samples[i]=gain*Math.min(1,t*820)*(heel+sole*(1.9*bass+low*(grass?.46:hard?.12:.29)+grit*n*(wet?.58:hard?.089:.33)))
 }
 const src=ctx.createBufferSource();src.buffer=b;src.connect(ctx.destination);src.start()
}
