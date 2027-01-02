'use strict'
const fs=require('fs'),K=require('koffi')
const win=process.platform==='win32', test=process.argv.includes('--test')
const sdl=K.load(win?__dirname+'/SDL2.dll':'libSDL2-2.0.so.0')
const S=(name,ret,...args)=>sdl.func('SDL_'+name,ret,args)
const i='int',p='void *',v='void',str='const char *',f='float'
function check(value){if(!value)throw Error(S('GetError',str)());return value}
check(S('Init',i,i)(0x20)===0)
const attr=S('GL_SetAttribute',i,i,i)
attr(17,3);attr(18,3);attr(21,1);attr(5,1);attr(6,24)
let W=test?960:1280,H=test?540:720
const wnd=check(S('CreateWindow',p,str,i,i,i,i,i)('Yunosti | Loading...',0x2fff0000,0x2fff0000,W,H,34))
const context=check(S('GL_CreateContext',p,p)(wnd))
S('GL_SetSwapInterval',i,i)(test?0:1)
const proc=S('GL_GetProcAddress',p,str)
const gl=(name,ret,...args)=>{
 const ptr=proc('gl'+name)
 if(!ptr)throw Error('Missing OpenGL function '+name)
 const proto=K.proto("P"+name,ret,args)
 return (...a)=>K.call(ptr,proto,...a)
}
const G={ARRAY_BUFFER:34962,STATIC_DRAW:35044,DYNAMIC_DRAW:35048,FLOAT:5126,TRIANGLES:4,UNSIGNED_BYTE:5121,
 TEXTURE_2D:3553,TEXTURE0:33984,TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,TEXTURE_MIN_FILTER:10241,TEXTURE_MAG_FILTER:10240,
 TEXTURE_COMPARE_MODE:34892,TEXTURE_COMPARE_FUNC:34893,COMPARE_REF_TO_TEXTURE:34894,
 LINEAR:9729,LINEAR_MIPMAP_LINEAR:9987,NEAREST:9728,REPEAT:10497,CLAMP_TO_EDGE:33071,RGBA:6408,RED:6403,R8:33321,NONE:0,
 DEPTH_COMPONENT24:33190,FRAMEBUFFER:36160,COLOR_ATTACHMENT0:36064,DEPTH_ATTACHMENT:36096,FRAMEBUFFER_COMPLETE:36053,
 DEPTH_TEST:2929,LEQUAL:515,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,
 COMPILE_STATUS:35713,LINK_STATUS:35714,pixelStorei(){},getExtension(){return null}}
const cap=s=>s[0].toUpperCase()+s.slice(1)
for(const [name,n] of Object.entries({activeTexture:1,attachShader:2,bindBuffer:2,bindFramebuffer:2,bindTexture:2,bindVertexArray:1,clear:1,compileShader:1,depthFunc:1,disable:1,drawArrays:3,enable:1,enableVertexAttribArray:1,framebufferTexture2D:5,generateMipmap:1,linkProgram:1,readBuffer:1,texParameteri:3,uniform1i:2,useProgram:1,viewport:4,scissor:4})){
 const fn=gl(cap(name),v,...Array(n).fill(i))
 G[name]=(...a)=>fn(...a.map(x=>x??0))
}
for(const type of ['Texture','Buffer','VertexArray','Framebuffer']){
 const gen=gl('Gen'+type+'s',v,i,p),del=gl('Delete'+type+'s',v,i,p)
 G['create'+type]=()=>{let a=new Uint32Array(1);gen(1,a);return a[0]}
 G['delete'+type]=id=>del(1,new Uint32Array([id]))
}
for(const type of ['Shader','Program']){
 const get=gl('Get'+type+'iv',v,i,i,p),log=gl('Get'+type+'InfoLog',v,i,i,p,p)
 G['create'+type]=gl('Create'+type,i,...(type==='Shader'?[i]:[]))
 G['get'+type+'Parameter']=(id,key)=>{let a=new Int32Array(1);get(id,key,a);return a[0]}
 G['get'+type+'InfoLog']=id=>{let b=Buffer.alloc(8192);log(id,b.length,null,b);return b.toString().split('\0')[0]}
}
// Unlike WebGL, the desktop core profile requires a VAO for gl_VertexID draws.
const emptyVAO=G.createVertexArray(),bindVAO=G.bindVertexArray
G.bindVertexArray=id=>bindVAO(id??emptyVAO)
const source=gl('ShaderSource',v,i,i,'const char **',p)
G.shaderSource=(id,s)=>source(id,1,[s.replace('#version 300 es','#version 330 core').replace(/precision highp float;|\bhighp\b/g,'')],null)
G.clearColor=gl('ClearColor',v,f,f,f,f)
G.getUniformLocation=gl('GetUniformLocation',i,i,str)
G.checkFramebufferStatus=gl('CheckFramebufferStatus',i,i)
for(let n=1;n<=4;n++)G['uniform'+n+'f']=gl('Uniform'+n+'f',v,i,...Array(n).fill(f))
const u3=gl('Uniform3fv',v,i,i,p)
G.uniform3fv=(loc,data)=>u3(loc,data.length/3,data)
const attrib=gl('VertexAttribPointer',v,i,i,i,'uint8_t',i,'intptr_t')
G.vertexAttribPointer=(a,b,c,d,e,o)=>attrib(a,b,c,+d,e,o)
const data=gl('BufferData',v,i,'intptr_t',p,i),sub=gl('BufferSubData',v,i,'intptr_t','intptr_t',p)
G.bufferData=(t,a,h)=>data(t,a.byteLength??a,typeof a==='number'?null:a,h)
G.bufferSubData=(t,o,a)=>sub(t,o,a.byteLength,a)
const img=gl('TexImage2D',v,i,i,i,i,i,i,i,i,p)
G.texImage2D=(...a)=>{if(a.length===6){let [t,l,b,c,d,x]=a;img(t,l,b,x.width,x.height,0,c,d,x.data)}else{if(a[2]===33321&&!a[8])a[8]=Buffer.alloc(a[3]*a[4]);img(...a)}}
G.texSubImage2D=gl('TexSubImage2D',v,i,i,i,i,i,i,i,i,p)
G.texStorage2D=(t,l,b,w,h)=>img(t,0,b,w,h,0,6402,5125,null)
G.drawBuffers=a=>gl('DrawBuffers',v,i,p)(a.length,new Uint32Array(a))
const error=gl('GetError',i),swap=S('GL_SwapWindow',v,p)
const bindFrame=G.bindFramebuffer,blit=gl('BlitFramebuffer',v,...Array(10).fill(i))
let screen=0,sw=0,sh=0,depth=0,colour=0
G.bindFramebuffer=(t,id)=>{
 if(id!=null)return bindFrame(t,id)
 const {width:w,height:h}=elements.view
 if(sw!==w||sh!==h){
  if(screen){G.deleteFramebuffer(screen);G.deleteTexture(colour);G.deleteTexture(depth)}
  sw=w;sh=h;screen=G.createFramebuffer();bindFrame(t,screen)
  colour=G.createTexture();depth=G.createTexture()
  for(const [tex,point] of [[colour,36064],[depth,36096]]){
   G.bindTexture(3553,tex)
   if(tex===depth)G.texStorage2D(3553,1,33190,w,h)
   else img(3553,0,32856,w,h,0,6408,5121,null)
   G.texParameteri(3553,10241,9728);G.texParameteri(3553,10240,9728)
   G.framebufferTexture2D(t,point,3553,tex,0)
  }
  if(G.checkFramebufferStatus(t)!==36053)throw Error('Frame buffer incomplete')
 }
 bindFrame(t,screen)
}
function present(split,pen){
 bindFrame(36008,screen);bindFrame(36009,0)
 blit(0,0,sw,sh,0,0,W,H,16384,9729)
 if(!test){
  G.enable(3089)
  for(const cx of split?[.25,.75]:[.5])for(let r of [3,2]){
   G.scissor(Math.floor(cx*W)-r,(H>>1)-r,2*r,2*r)
   G.clearColor(...(r===3?[.08,.08,.08,1]:pen?[1,.5,.1,1]:[1,1,1,1]));G.clear(16384)
  }
  G.disable(3089)
 }
 if(!test)swap(wnd)
}
const voices=[]
let audioDevice=0
const queued=S('GetQueuedAudioSize',i,i),enqueue=S('QueueAudio',i,i,p,i)
if(!test&&S('InitSubSystem',i,i)(16)===0){
 const spec=Buffer.alloc(32);spec.writeInt32LE(44100);spec.writeUInt16LE(0x8120,4);spec[6]=2;spec.writeUInt16LE(512,8)
 audioDevice=S('OpenAudioDevice',i,p,i,p,p,i)(null,0,spec,null,0)
 if(audioDevice)S('PauseAudioDevice',v,i,i)(audioDevice,0)
}
class Bus{
 gain={value:1,setTargetAtTime:x=>this.gain.value=x}
 pan={value:0};frequency={};Q={};pos=0
 connect(b){this.next=b}
 disconnect(){this.next=null}
 start(){if(audioDevice)voices.push(this)}
 stop(){this.done=true}
}
class AudioContext{
 state='running';sampleRate=44100;currentTime=0
 createGain(){return new Bus()}
 createStereoPanner(){return new Bus()}
 createBiquadFilter(){return new Bus()}
 createBufferSource(){return new Bus()}
 createBuffer(c,n){const wave=new Float32Array(n);return {wave,getChannelData:()=>wave}}
}
function mix(){
 if(!audioDevice||!voices.length)return
 const n=3072-queued(audioDevice)/8
 if(n<=0)return
 const out=new Float32Array(2*n)
 for(let k=voices.length-1;k>=0;k--){
  const a=voices[k],w=a.buffer.wave
  let gain=.64,pan=0
  for(let bus=a.next;bus;bus=bus.next){gain*=bus.gain.value;pan+=bus.pan.value}
  for(let j=0;j<n&&!a.done;j++){
   const s=w[a.pos++]*gain
   out[2*j]+=s*(1-pan);out[2*j+1]+=s*(1+pan)
   if(a.pos===w.length){a.pos=0;if(!a.loop)a.done=true}
  }
  if(a.done){voices.splice(k,1);a.onended?.()}
 }
 enqueue(audioDevice,out,out.byteLength)
}
const elements={}
function el(){return {getContext:()=>G,style:{},classList:{add(){},remove(){},toggle(){}},append(){}}}
Object.assign(globalThis,{AudioContext,document:{body:el(),getElementById:id=>elements[id]??=el(),createElement:el},Image:class{},Option:class{},matchMedia:()=>({}),requestAnimationFrame(){},innerWidth:W,innerHeight:H,devicePixelRatio:1,onresize:null,onblur:null,onkeydown:null,onkeyup:null})
const loadTex=name=>{const b=fs.readFileSync(name+'.rgba');return {width:b.readUInt32LE(0),height:b.readUInt32LE(4),data:b.subarray(8)}}
const game=new Function('loadTex',fs.readFileSync('world.js','utf8')+`
active=true;enableEffects();resolution=.88;resize()
return {
 step(t){dirty=true;frame(t);return [split,penMode,renderMode,showStats]},
 motion(dx,dy){mouseX+=dx;mouseY+=dy},
 fire(d){if(!d)penDown=false;else if(penMode)penDown=true;else launch(hero)},
 reset,shot(X,Z,A,P,L,B){x=X;z=Z;yaw=A;pitch=P;zoom=L;setWeather(B);renderMode=2;resolution=1;resize();clockTime=7.36;streetDraw()},
 wheel(n){zoom=clamp(zoom*Math.exp(.12*n),1,2.4);dirty=true}
}`)(loadTex)
const read=gl('ReadPixels',v,i,i,i,i,i,i,p),title=S('SetWindowTitle',v,p,str),full=S('SetWindowFullscreen',i,p,i)
function capture(name){
 const pixels=Buffer.alloc(W*H*4)
 read(0,0,W,H,6408,5121,pixels)
 fs.writeFileSync(name+'.raw',pixels)
}
function validate(label='frame'){const e=error();if(e)throw Error(label+' OpenGL '+e)}
if(test)for(const [name,fn] of Object.entries(G)){
 if(typeof fn==='function')G[name]=(...a)=>{const r=fn(...a);validate(name);return r}
}
const keys={30:'Digit1',31:'Digit2',32:'Digit3',47:'BracketLeft',48:'BracketRight',59:'F2',60:'F3',75:'PageUp',78:'PageDown',79:'ArrowRight',80:'ArrowLeft',81:'ArrowDown',82:'ArrowUp',225:'ShiftLeft',229:'ShiftRight'}
for(let k=4;k<=29;k++)keys[k]='Key'+String.fromCharCode(k+61)
const key=(code,down=true,shift=false)=>(down?onkeydown:onkeyup)({code,shiftKey:shift,target:{},preventDefault(){}})
const poll=S('PollEvent',i,p),relative=S('SetRelativeMouseMode',i,i),sleep=S('Delay',v,i)
const event=Buffer.alloc(64)
let focused=true,fullscreen=false
function run(){
 validate()
 if(test){
  for(const [name,...args] of [['Winter',1.65,-111.37,.252,.18,1,4],['Wood',4,-96.8,0,-.14,1.25,0],['Rain',4.2,-116,1.23,.015,1,2],['Home',4.66,-109.09,0,-.185,1.12,3]]){
   game.shot(...args);validate(name);present(false,false);validate("blit");capture(name);validate("read")
  }
  key('F2');key('KeyP');key('KeyW');game.motion(6,5);game.fire(true)
  game.step(100);present(true,false);validate()
  key('KeyP');key('F2');game.step(133);present(false,false);validate()
  key('KeyW',false)
  for(const code of ['KeyV','KeyV','KeyJ','Digit1','KeyN','KeyZ']){
   key(code);game.step(performance.now());validate(code)
  }
  console.log('Native rendering OK');return
 }
 relative(1)
 let last=performance.now(),frames=0
 for(;;){
  const t=performance.now()
  while(poll(event)){
   const type=event.readUInt32LE(),code=event.readInt32LE(16)
   if(type===256||type===512&&event[12]===14)return
   if(type===512){
    if(event[12]===6){W=innerWidth=Math.max(1,code);H=innerHeight=Math.max(1,event.readInt32LE(20));onresize()}
    if([12,13].includes(event[12])){focused=event[12]===12;relative(+focused);game.reset()}
   }
   if(!focused)continue
   if(type===768&&!event[13]){
    if(code===41)return
    if(code===9){fullscreen=!fullscreen;full(wnd,fullscreen?4097:0)}
    else if(keys[code]&&!['KeyE','KeyQ'].includes(keys[code]))key(keys[code],true,!!(event.readUInt16LE(24)&3))
   }
   if(type===769&&keys[code])key(keys[code],false)
   if(type===1024)game.motion(event.readInt32LE(28),event.readInt32LE(32))
   if((type===1025||type===1026)&&event[16]===1)game.fire(type===1025)
   if(type===1027)game.wheel(event.readInt32LE(20))
  }
  if(!focused){sleep(40);continue}
  const [split,pen,mode,stats]=game.step(t)
  mix();present(split,pen);frames++
  if(t-last>750){
   title(wnd,'Юности • Братск   |   '+elements.title.textContent+'   |   '+['Авто','Быстро','Качество'][mode]+(stats?'   '+Math.round(frames*1000/(t-last))+' FPS   '+sw+'×'+sh:'')+'   |   F2 / F3 / Esc')
   frames=0;last=t
  }
  const delay=1000/120-(performance.now()-t)
  if(delay>=1)sleep(Math.floor(delay))
 }
}
setImmediate(()=>{try{run()}finally{S('Quit',v)()}})
