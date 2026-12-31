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
down();up()
if(!stones.length)throw Error('touch throw')
$('tool').onclick();$('swatch').onclick();down()
if(!penDown||!penMode||inkIndex!==1)throw Error('pen')
up()
if(penDown)throw Error('cancel')
$('tool').onclick();down();advanceImpacts(.04)
if(!jets.size||penMode)throw Error('flow')
up();advanceImpacts(.04)
if(jets.size)throw Error('release')
$('rag').onclick();if(!hero.down)throw Error('fall')
$('rag').onclick();$('light').onclick()
if(hero.down||weatherMode===3)throw Error('stand or lighting')
for(const i of [garageWalk,busStop]){
 const target=$('where');target.value=String(i);target.onchange({target})
 if(!streetFree(x,z)||z!==all[i][0])throw Error('jump')
}
console.log('Touch actions, release and location menu OK')
`)()
