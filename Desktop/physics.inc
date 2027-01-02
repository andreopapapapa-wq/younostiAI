   const ground=level(s.p[0],s.p[2])+.044
   if(s.life>5){stones.splice(l,1);break}
   if(hit||s.p[1]<=ground){
    const speed=Math.hypot(...s.v)
    const type=applyHit(hit)
    if(speed>1.3)impactSound(s.p,type,Math.min(1,speed/10))
    if(type==='glass'){
     s.p=add3(s.p,unit3(s.v),.059)
     s.v=s.v.map(v=>v*.58)
     continue
    }
    const snow=!hit&&weatherMode===4
    if(!hit)s.p[1]=ground
    if(snow||speed<1.6||(s.hits||0)>=4){stones.splice(l,1);break}
    const [u,,w]=s.p
    const normal=hit?surfaceNormal(hit.i):unit3([level(u-.05,w)-level(u+.05,w),.1,level(u,w-.05)-level(u,w+.05)])
    const dot=s.v.reduce((total,x,j)=>total+x*normal[j],0)
    const metal=type==='metal'||type==='mail'
    const hard=hit||Math.abs(u)<3.15
    const restitution=metal?.44:hard?.32:.13,slide=metal?.78:hard?.68:.39
    s.v=s.v.map((v,j)=>slide*(v-dot*normal[j])-restitution*dot*normal[j])
    s.p=add3(s.p,normal,(dot>0?-1:1)*(hit?.045:.002))
    s.hits=(s.hits||0)+1
   }
