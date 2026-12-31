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
  if(broken.has(i))continue
  const a=vertexAt(i),b=sub3(vertexAt(i+1),a),c=sub3(vertexAt(i+2),a)
  const h=cross3(d,c),det=dot(b,h)
  if(Math.abs(det)<.0000001)continue
  const s=sub3(p,a),u=dot(s,h)/det
  if(u<0||u>1)continue
  const q=cross3(s,b),v=dot(d,q)/det
  if(v<0||u+v>1)continue
  const t=dot(c,q)/det
  if(t>0&&t<best){best=t;hit=i}
 }
 return hit<0?null:{i:hit,p:add3(p,d,best)}
}
function fracture(i,p){
 if(!panes.has(i)||broken.has(i))return
 const parts=panes.get(i)
 const N=unit3(cross3(sub3(vertexAt(i+1),vertexAt(i)),sub3(vertexAt(i+2),vertexAt(i))))
 const U=unit3([N[2],0,-N[0]])
 G.bindBuffer(G.ARRAY_BUFFER,buffer)
 for(const j of parts){
  broken.add(j)
  const src=[]
  for(let n=j;n<j+3;n++){
   const v=vertexAt(n),w=sub3(v,p)
   src.push(...v,w[0]*U[0]+w[2]*U[2],w[1],.168,.205,.211,16)
  }
  G.bufferSubData(G.ARRAY_BUFFER,j*36,new Float32Array(src))
 }
 for(let n=0;n<53;n++){
  const t=2*PI*Math.random(),r=.035+Math.random()*.198
  const v=add3(U.map(k=>k*Math.cos(t)*r*7),N,(Math.random()-.5)*3.7)
  v[1]=Math.sin(t)*r*6+Math.random()
  shards.push({p:add3(p,U,Math.cos(t)*r),v,r:.014+Math.random()*.066,t,age:0})
 }
 if(shards.length>450)shards.splice(0,shards.length-450)
 dirty=true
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
  if(s.age>1.92){shards.splice(i,1);continue}
  const floor=level(s.p[0],s.p[2])+.012
  if(s.p[1]<floor){s.p[1]=floor;s.v[1]*=-.29;s.v[0]*=.67;s.v[2]*=.67}
 }
}
function drawImpacts(){
 const vertices=[]
 const tri=(a,b,c,t)=>{for(const p of [a,b,c])vertices.push(...p,0,0,...t,4)}
 for(const box of mailboxes){
  const [u,y,v,h,w]=box
  if(Math.abs(v-z)>150&&(!split||Math.abs(v-mate.z)>150))continue
  const side=Math.sign(u),t=lids.get(box)||0,floor=level(u-side*.54,v)+.028
  const Y=Math.max(floor,y+h+.014+t*.81-4.905*t*t)
  const angle=Math.min(1,t/.635)*PI*2
  const point=(a,b,c)=>[u-side*(.033+.51*Math.min(1,t/.62))+a*Math.cos(angle)-c*Math.sin(angle),Y+a*Math.sin(angle)+c*Math.cos(angle),v+b]
  const layer=c=>[point(-.125,-w*.58,c),point(.125,-w*.58,c),point(.125,w*.58,c),point(-.125,w*.58,c)]
  const A=layer(.016),B=layer(-.016)
  for(const r of [A,B]){tri(r[0],r[1],r[2],metal);tri(r[0],r[2],r[3],metal)}
  for(let j=0;j<4;j++){const k=(j+1)%4;tri(A[j],B[j],B[k],iron);tri(A[j],B[k],A[k],iron)}
 }
 for(const {p} of stones){
  const ring=i=>add3(p,[.071*Math.sin(i*PI/4),.012*Math.cos(i*PI/2),.061*Math.cos(i*PI/4)])
  for(let i=0;i<8;i++)for(const s of [-1,1])tri(ring(i),ring(i+1),add3(p,[.009,.055*s,.004]),[.304+.064*Math.sin(i),.273,.229])
 }
 for(const {p,r,age,t} of shards){
  const a=t+age*(11+t),v=[r*Math.cos(a),r*Math.sin(a),r*.41],u=[-v[1]*.54,v[2],v[0]]
  const f=.356+.831*Math.pow(Math.abs(Math.cos(a*1.3)),8)
  tri(add3(p,v),add3(p,v,-.72),add3(p,u),[f*.84,f,f*1.075])
 }
 G.bindVertexArray(personVAO);G.bindBuffer(G.ARRAY_BUFFER,personBuffer)
 G.bufferData(G.ARRAY_BUFFER,new Float32Array(vertices),G.DYNAMIC_DRAW)
 G.drawArrays(G.TRIANGLES,0,vertices.length/9)
}
