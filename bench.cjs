const fs=require('fs')
let body=fs.readFileSync((process.argv[2]||'web')+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
global.atob=global.atob||require('buffer').atob;let gl=new Proxy({},{get:(t,k)=>k==='drawArrays'?((...a)=>global.recordDraw?.(...a)):k==='bufferData'?((target,data)=>{if(typeof data==='number')global.geom=new Float32Array(data/4)}):k==='bufferSubData'?((target,offset,data)=>geom.set(data,offset/4)):()=>true})
let el={getContext:()=>gl,append(){},style:{},classList:{add(){}}}
Object.assign(global,{document:{getElementById:()=>el,createElement:()=>({...el})},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:960,innerHeight:540,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null,fs})
new Function(body+`
atlas=asphalt=shadows=aerial3=true;active=true
const tests=[[-3.3,-110,0,.135],[5,-109.4,0,-.12],[4.8,-116,1.3,0],[0,20,Math.PI,0],[1,311.8,1.593,.437],[2,-240,-1.57,0],[2,148,0,0],[3,80,0,-.76]]
let totalTris=0
for(const [X,Z,A,P] of tests){
 x=X;z=Z;yaw=A;pitch=P;sunZ=Math.round(z/8)*8
 let tris=0,calls=0
 // Proxy used by the headless harness returns a stub for every GL operation.
 global.recordDraw=(mode,offset,count)=>{tris+=count/3;calls++}
 streetDraw()
 console.log(Z,Math.round(tris),calls)
 totalTris+=tris
}
console.log("average triangles submitted",Math.round(totalTris/tests.length))
`)()
