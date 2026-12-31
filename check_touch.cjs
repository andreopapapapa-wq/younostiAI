const fs=require('fs')
const body=fs.readFileSync('web32/index.html','utf8').split('<script>')[1].split('</script>')[0]
const gl=new Proxy({},{get:()=>()=>true})
const el=()=>({getContext:()=>gl,append(){},style:{setProperty(){}},classList:{add(){},remove(){}},setPointerCapture(){},blur(){}})
const elements={}
Object.assign(global,{document:{getElementById:id=>elements[id]??=el(),body:el(),createElement:el,addEventListener(){}},
 window:{addEventListener(){}},Image:class{},Option:class{},matchMedia:()=>({matches:true}),requestAnimationFrame(){},innerWidth:812,innerHeight:375,devicePixelRatio:2,onresize:null,onblur:null,onkeydown:null,onkeyup:null})
new Function(body+`
ready=true
$('enter').onclick()
if(!touch||!active||!compact)throw Error('touch startup')
const down=()=> $('fire').onpointerdown({pointerId:5})
const up=()=> $('fire').onpointercancel({pointerId:5})
hero.x=x=-3.3;hero.z=z=-110
yaw=hero.yaw=Math.atan2(-111.93-z,11.44-x)
pitch=Math.atan2(4.7-cameraFor(hero)[1],Math.hypot(11.44-x,-111.93-z))
down();up()
if(!stones.length)throw Error('touch throw')
for(let i=0;i<90;i++)advanceImpacts(1/60)
if(broken.size!==2||!shards.length)throw Error('touch glass')
hero.x=x=6;hero.z=z=20.7;hero.yaw=yaw=0;pitch=-.13
$('tool').onclick();$('swatch').onclick();down()
for(let n=0;n<10;n++){hero.yaw=yaw=.01*n;advanceImpacts(.03)}
if(ink.length<5)throw Error('touch ink')
if(!penDown||!penMode||inkIndex!==1)throw Error('pen')
up()
if(penDown)throw Error('cancel')
hero.x=x=1;hero.z=z=-110;hero.yaw=yaw=0;pitch=-.54
$('tool').onclick();down()
for(let i=0;i<8;i++)advanceImpacts(.03)
if(!wetSpots.length||!spray.length)throw Error('touch spray')
if(!jets.size||penMode)throw Error('flow')
up();advanceImpacts(.04)
if(jets.size)throw Error('release')
jump(all.length-1)
down()
for(let j=0;j<20;j++){yaw=hero.yaw=(j-10)*.02;advanceImpacts(.03)}
up();advanceImpacts(.04)
if(stains.size<2||jets.size||lastDrop.size)throw Error('touch snow drawing')
$('rag').onclick();if(!hero.down)throw Error('fall')
$('rag').onclick();$('light').onclick()
if(hero.down||weatherMode!==0)throw Error('stand or lighting')
for(const i of [garageWalk,busStop,winterTower]){
 const target=$('where');target.value=String(i);target.onchange({target})
 if(!streetFree(x,z)||z!==all[i][0])throw Error('jump')
}
if(weatherMode!==4)throw Error('touch winter')
console.log('Touch actions, release and location menu OK')
`)()
