// Coordinates in metres, Y up. One dynamic mesh for both walkers.
const add3=(a,b,t=1)=>a.map((v,i)=>v+t*b[i]), sub3=(a,b)=>add3(a,b,-1)
const cross3=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
const unit3=a=>a.map(v=>v/(Math.hypot(...a)||1))
const actor=(X,Z)=>({x:X,z:Z,yaw:0,phase:0,speed:0,down:false,joints:[],prev:[],time:0})
const hero=actor(x,z),mate=actor(x,z+1.5)
const network=typeof location!=='undefined'&&location.pathname.startsWith('/walk/')&&location.protocol==='http:'
let split=false,remote=false,slot=0,peer=null
function pose(a){
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw),t=a.phase,w=Math.min(a.speed/1.6,1)
 const floor=level(a.x,a.z),bob=.035*w*Math.cos(2*t)
 const point=(u,y,v)=>[a.x+c*u-s*v,floor+y,a.z+s*u+c*v]
 const j=[point(0,.92+bob,0),point(.035,1.42+bob,0),point(.052,1.641+bob,0)]
 for(const side of [-1,1]){
  const swing=side*w*Math.sin(t),lift=Math.max(0,-side*Math.cos(t))*w
  const foot=.34*swing,ankle=.086+.188*lift
  const bend=Math.sqrt(Math.max(.001,.442**2-((.92+bob-ankle)**2+foot*foot)*.25))
  j.push(point(0,.92+bob,side*.112),point(foot*.5+bend,(.92+bob+ankle)*.5+bend*foot/.84,side*.123),
   point(foot,ankle,side*.128),point(foot+.172,ankle-.024-.04*lift,side*.128),
   point(.028,1.395+bob,side*.206),point(-.052-.14*swing,1.116+bob+.04*swing*swing,side*.27),
   point(.051-.28*swing,.889+bob+.13*swing*swing,side*.29))
 }
 return j
}
const bones=[[0,1],[1,2],[3,10],[7,14],[3,14],[7,10],[0,7],[0,14],[1,3],[1,10],[2,7],[2,14]]
for(const i of [3,10])bones.push([0,i],[1,i+4],[i,i+1],[i+1,i+2],[i+2,i+3],[i+1,i+3],[i+4,i+5],[i+5,i+6])
const radius=[.145,.165,.135,.1,.079,.077,.055,.089,.065,.06,.1,.079,.077,.055,.089,.065,.06]
function fall(a){
 if(a.down){
  const [u,,v]=a.joints[0]
  if(streetFree(u,v)){a.x=u;a.z=v}
  a.down=false;a.speed=0;a.joints=pose(a);return
 }
 const j=a.joints=pose(a)
 a.down=true;a.time=0
 a.prev=j.map(([u,h,v],i)=>{
  const speed=a.speed*.72+(h>1.3?1.86:.31)
  return [u-speed*Math.cos(a.yaw)/90,h-.003,v-speed*Math.sin(a.yaw)/90-(i%3-1)*.002]
 })
 a.links=bones.map(([l,r])=>[l,r,Math.hypot(...sub3(j[l],j[r]))])
 // Joint travel limits keep knees and elbows from folding through the body.
 for(const i of [3,10])a.links.push([i,i+2,.36,.887],[i+4,i+6,.22,.59],[i+1,0,.39,.51],[i+5,1,.26,.45])
 a.links.push([0,2,.61,.76],[4,11,.16,.99],[5,12,.14,1.5])
}
function simulate(a,dt){
 if(!a.down){a.phase+=Math.min(13,a.speed*5.45)*dt;a.joints=pose(a);return}
 const j=a.joints
 a.time+=dt
 while(a.time>=1/90){
  a.time-=1/90
  for(let i=0;i<j.length;i++){
   const p=j[i],q=add3(p,sub3(p,a.prev[i]),.993)
   q[1]-=9.81/8100;a.prev[i]=p;j[i]=q
  }
  for(let pass=0;pass<8;pass++){
   for(const [l,r,min,max=min] of a.links){
    const d=sub3(j[r],j[l]),len=Math.hypot(...d)||1e-8
    const pull=(1-clamp(len,min,max)/len)*.5
    j[l]=add3(j[l],d,pull);j[r]=add3(j[r],d,-pull)
   }
   for(let i=0;i<j.length;i++){
    const p=j[i],q=a.prev[i],h=level(p[0],p[2])+radius[i]
    if(p[1]<h){
     p[1]=h;q[1]=h
     for(const axis of [0,2])q[axis]+=.32*(p[axis]-q[axis])
    }
    if(pass===7&&!streetFree(p[0],p[2])){p[0]=q[0];p[2]=q[2]}
   }
  }
 }
}
const personVAO=G.createVertexArray(),personBuffer=G.createBuffer()
G.bindVertexArray(personVAO);G.bindBuffer(G.ARRAY_BUFFER,personBuffer)
;[3,2,3,1].forEach((size,i)=>{G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,36,[0,12,20,32][i])})
G.bindVertexArray(null)
function person(a,blue){
 const j=a.joints
 if(j.length!==17)return
 const cloth=blue?[.112,.368,.52]:[.78,.282,.088],pants=[.125,.154,.192],skin=[.696,.486,.359],dark=[.088,.095,.113],trim=[.84,.81,.74]
 const mesh=[]
 function tri(A,B,C,col){for(const p of [A,B,C])mesh.push(...p,0,0,...col,4)}
 function limb(A,B,r,R,col){
  const axis=unit3(sub3(B,A)),right=unit3(cross3(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),up=cross3(axis,right)
  let l,h
  for(let i=0;i<=10;i++){
   const t=i*Math.PI/5,v=add3(right.map(q=>q*Math.cos(t)),up,Math.sin(t))
   const L=add3(A,v,r),H=add3(B,v,R)
   if(i){tri(l,L,H,col);tri(l,H,h,col);tri(A,L,l,col);tri(B,h,H,col)}
   l=L;h=H
  }
 }
 function ball(p,r,col){
  for(let k=-2;k<2;k++){
   const ring=t=>add3(p,[0,1,0],r*Math.sin(t*Math.PI/4))
   limb(ring(k),ring(k+1),r*Math.cos(k*Math.PI/4),r*Math.cos((k+1)*Math.PI/4),col)
  }
 }
 limb(j[0],j[1],.165,.212,cloth);ball(j[0],.158,pants)
 limb(j[1],j[2],.085,.087,skin);ball(j[2],.131,skin)
 const top=unit3(sub3(j[2],j[1])),forward=unit3(cross3(top,sub3(j[14],j[7])))
 limb(add3(j[2],top,.041),add3(j[2],top,.151),.144,.109,dark)
 limb(add3(j[2],top,.032),add3(j[2],top,.063),.147,.147,cloth)
 const side=unit3(sub3(j[14],j[7]))
 const facePoint=(u,v,d)=>add3(add3(add3(j[2],forward,d),side,u),top,v)
 for(const s of [-1,1]){
  ball(facePoint(.126*s,-.013,.002),.027,skin)
  limb(facePoint(.032*s,.003,.126),facePoint(.062*s,.003,.113),.009,.008,dark)
  limb(facePoint(.028*s,.026,.13),facePoint(.071*s,.021,.111),.007,.006,dark)
 }
 limb(facePoint(-.029,-.059,.115),facePoint(.029,-.059,.115),.005,.005,[.31,.153,.107])
 ball(facePoint(0,-.021,.121),.023,skin)
 const back=add3(j[1],forward,-.164)
 limb(add3(add3(j[0],forward,-.157),top,.061),back,.124,.14,blue?[.114,.161,.192]:[.22,.142,.094])
 limb(add3(back,top,-.039),add3(back,top,-.01),.144,.145,trim)
 for(const i of [3,10]){
  const knee=j[i+1],foot=j[i+2],arm=j[i+4],elbow=j[i+5]
  limb(j[i],knee,.103,.08,pants);ball(knee,.08,pants);limb(knee,foot,.081,.057,pants)
  limb(foot,j[i+3],.084,.062,dark);limb(add3(foot,[0,-.045,0]),add3(j[i+3],[0,-.035,0]),.043,.034,trim)
  limb(j[1],arm,.12,.099,cloth);ball(arm,.096,cloth);limb(arm,elbow,.092,.068,cloth)
  ball(elbow,.07,cloth);limb(elbow,j[i+6],.072,.048,cloth);ball(j[i+6],.061,skin)
  limb(add3(arm,sub3(elbow,arm),.45),add3(arm,sub3(elbow,arm),.57),.086,.084,trim)
 }
 G.bindVertexArray(personVAO);G.bindBuffer(G.ARRAY_BUFFER,personBuffer)
 G.bufferData(G.ARRAY_BUFFER,new Float32Array(mesh),G.DYNAMIC_DRAW)
 G.drawArrays(G.TRIANGLES,0,mesh.length/9)
}
function cameraFor(a){
 if(!a.down){
  const x=a.x,z=a.z
  const y=(4*level(x,z)+level(x+.16,z)+level(x-.16,z)+level(x,z+.16)+level(x,z-.16))/8
  return [x,(a.eyeY??y)+1.69,z]
 }
 const [u,h,v]=a.joints[2]
 return [u,Math.max(h,level(u,v)+.17),v]
}
function regroup(){
 mate.x=x;mate.z=z;mate.yaw=yaw
 for(const d of [1.5,-1.5,1,-1])if(streetFree(x,z+d)){mate.z+=d;break}
 mate.down=false;mate.joints=pose(mate)
}
function updatePlayers(dt,now){
 if(hero.down){x=hero.x;z=hero.z;velX=velZ=0}
 Object.assign(hero,{x,z,yaw,speed:Math.hypot(velX,velZ)})
 simulate(hero,dt)
 if(split){
  const key=k=>keys[k]||0
  secondPitch=clamp(secondPitch+dt*(key("PageUp")-key("PageDown")),-1.2,1.2)
  mate.yaw+=dt*2.15*(key('ArrowRight')-key('ArrowLeft'))
  mate.speed=mate.down?0:strideScale(mate.x,mate.z)*(key('ArrowUp')-key('ArrowDown'))*(key('ShiftRight')?5.4:1.75)
  const X=mate.x+dt*mate.speed*Math.cos(mate.yaw),Z=mate.z+dt*mate.speed*Math.sin(mate.yaw)
  if(streetFree(X,mate.z))mate.x=X
  if(streetFree(mate.x,Z))mate.z=Z
  mate.speed=Math.abs(mate.speed);simulate(mate,dt)
 }
 for(const actor of split?[hero,mate]:[hero]){
  if(actor.down){actor.eyeY=undefined;continue}
  const ground=level(actor.x,actor.z)
  const old=actor.eyeY??ground
  actor.eyeY=Math.abs(old-ground)>.48?ground:old+(ground-old)*(1-Math.exp(-dt*13))
  if(Math.abs(old-actor.eyeY)>.0001)dirty=true
 }
 if(network)syncPeer(now,dt)
 if(hero.down||split||network)dirty=true
}
let sending=false,lastSend=-100
function syncPeer(now,dt){
 if(peer){
  const f=1-Math.exp(-dt*20)
  if(!mate.joints.length||Math.hypot(mate.x-peer.x,mate.z-peer.z)>4)mate.joints=peer.joints
  mate.joints=mate.joints.map((p,i)=>add3(p,sub3(peer.joints[i],p),f))
  const travel=Math.hypot(peer.x-mate.x,peer.z-mate.z)
  mate.speed=travel<1?Math.min(6,travel/Math.max(.016,dt)):0
  if(travel<1)mate.phase+=travel*5.45
  Object.assign(mate,{x:peer.x,z:peer.z,yaw:peer.yaw,down:peer.down})
 }
 if(sending||now-lastSend<50)return
 sending=true;lastSend=now
 const packet={x,z,yaw,down:hero.down,joints:hero.joints}
 if(lastLaunch)packet.shot=lastLaunch
 if(active&&solid&&!yard&&!hero.down&&keys.KeyU)packet.flow=pitch
 if(penEvents.length)packet.ink=penEvents
 fetch('state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:clientId,packet})})
 .then(r=>r.ok?r.json():Promise.reject()).then(reply=>{
  if(!remote&&reply.peer&&Math.hypot(x-reply.peer.x,z-reply.peer.z)<.35&&reply.slot===1&&streetFree(x,z+1.5))z+=1.5
  if(!reply.peer)remoteSeq=0
  for(const event of reply.peer?.ink||[]){
   if(event[0]<=remoteSeq)continue
   remoteSeq=event[0]
   writeLine(event.slice(1,4),event.slice(4,7),event.slice(7,10),event[10])
  }
  if(reply.peer?.shot)receiveLaunch(reply.slot,reply.peer.shot)
  slot=reply.slot;peer=reply.peer;remote=!!peer
  $('credits').textContent=remote?'Друг в игре · '+Math.round(Math.hypot(x-peer.x,z-peer.z))+' м':'Ждём друга в локальной сети'
 }).catch(()=>{remote=false;peer=null;$('credits').textContent='Нет связи или оба места заняты'}).finally(()=>sending=false)
}
const clientId=network?Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'):''
