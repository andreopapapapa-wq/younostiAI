const fs=require('fs')
let body=fs.readFileSync((process.argv[2]||'web')+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
global.atob=global.atob||require('buffer').atob;let gl=new Proxy({},{get:(t,k)=>k==='bufferData'?((target,data)=>{if(typeof data==='number')global.geom=new Float32Array(data/4)}):k==='bufferSubData'?((target,offset,data)=>geom.set(data,offset/4)):()=>true})
let el={getContext:()=>gl,append(){},style:{},classList:{add(){}}}
Object.assign(global,{document:{getElementById:()=>el,createElement:()=>({...el})},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:960,innerHeight:540,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null,fs})
new Function(body+`
if(used||cursor!==geom.length||chunks.size||!geom.every(Number.isFinite)) throw Error('Incomplete geometry')
fs.writeFileSync(process.argv[3],Buffer.from(geom.buffer))
`)()
