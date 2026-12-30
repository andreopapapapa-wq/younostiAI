const fs=require('fs')
let body=fs.readFileSync('web/index.html','utf8').split('<script>')[1].split('</script>')[0]
global.atob=global.atob||require('buffer').atob;let gl=new Proxy({},{get:(t,k)=>k==='bufferData'?((target,data)=>{if(data.length>100000)global.geom=data}):()=>true})
let el={getContext:()=>gl,append(){},style:{},classList:{add(){}}}
Object.assign(global,{document:{getElementById:()=>el,createElement:()=>({...el})},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:960,innerHeight:540,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null,fs})
new Function(body+`
lots.forEach((v,k)=>v.slice(1).forEach((r,i)=>{const g=drives[k][i];if(g!=null&&(g<v[i]+2||g>r-2))console.log(v[i],g,r)}))
console.log(geom.length,gates.length,posts.length,barriers.length)
if(!geom.every(Number.isFinite))throw Error('NaN')
for(let i=-325;i<=326;i++)if(!streetFree(0,i))throw Error('road')
for(let o of gates){if(streetFree(o.a,o.g)||!streetFree(o.a-Math.sign(o.a)*.36,o.g))throw Error('gate '+o.g)}
atlas=asphalt=shadows=aerial3=true
active=true
for(let i=0;i<doors.length;i++){
 jump(i+data.length);draw()
 if(!streetFree(x,z))throw Error('invalid spawn '+i)
}
jump(0);toggleMode();draw();keys.KeyW=1;frame(20)
if(!solid||x<=-3.3)throw Error('mode or movement')
keys.KeyW=0;let start=x;frame(50)
if(x!==start)throw Error('coast')
console.log('46 spawns, photo transition, walk and stop OK')
`)()
