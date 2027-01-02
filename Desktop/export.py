import io,base64,json,re,struct,zipfile,sys
from pathlib import Path
from PIL import Image
if 'shots' in sys.argv:
    for name in ['Menu','Turn','Winter','Wood','Rain','Home']:
        pic=Image.frombytes("RGBA",(960,540),Path(name+'.raw').read_bytes())
        assert max(hi-lo for lo,hi in pic.getextrema()[:3])>48, name+' is blank'
        pic.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(name+'.jpg',quality=95)
    exit()
with zipfile.ZipFile('../PC/Yunosti-Windows.zip') as archive:
    body=archive.read('Game.html').decode().split('<script>')[1].split('</script>')[0]
assets=json.loads(body.split('const assets=')[1].splitlines()[0])
for n in range(92,96):
    im=Image.open(io.BytesIO(base64.b64decode(assets[str(n)+'.jpeg'].split(',')[1]))).convert('RGBA')
    if n==92: im=im.resize((3840,682))
    Path(str(n)+'.rgba').write_bytes(struct.pack('<II',*im.size)+im.tobytes())
body=re.sub('const assets=.*','const assets={}',body)
street=Path('../street.js').read_text()
for tag,prefix in [('/*GARAGES*/','const garageList='),("loadBuildings('/*BUILDINGS*/')","loadBuildings('")]:
    line=next(l for l in body.splitlines() if l.startswith(prefix))
    street=street.replace('const garageList='+tag if prefix.startswith('const') else tag,line)
street=street.replace('/*PLAYERS*/\n/*IMPACT*/',body[body.index('// Coordinates in metres, Y up.'):body.index('// Exact clip inequalities')])
body=body[:body.index('// Coordinates in metres.')]+street+'\n'+body[body.index('if(!touch){\n $(\'desktop\')'):]
body=body[:body.index("Promise.all(['93.jpeg'")]+"""
asphalt=texture(loadTex(94),'rgb')
G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.REPEAT)
shadows=texture(loadTex(95),'rgb')
atlas=texture(loadTex(93),'rgb')
aerial3=texture(loadTex(92),'rgb')
"""+body[body.index('// Orthographic light view'):]
# The desktop build has no panorama or 2D plan. V goes directly back to walking.
body=body.replace("if(e.code==='KeyV'){garageView=false;toggleMode()}",
                  "if(e.code==='KeyV'){if(yard)switchView();else{switchView();toggleMode()}}")
# Render at the actual client size first. Use a smaller buffer only on sustained load.
body=body.replace('(touch?1600:1920)/innerWidth','(touch?1600:Math.max(innerWidth,1920))/innerWidth')
body=body.replace("frameBudget>=2.4","frameBudget>=1.6").replace("avgFrame>25?-.1:avgFrame<17.5?.05:0),.65","avgFrame>28?-.05:avgFrame<18?.05:0),.88")
body=body.replace("resolution=renderMode===1?.71:1","resolution=renderMode===1?.8:1")
body=body.replace("if(!f&&!r)velX=velZ=0","if(!f&&!r&&Math.hypot(velX,velZ)<.02)velX=velZ=0")
start=body.index("   let X=x+velX*dt,Z=z+velZ*dt")
end=body.index("   dirty=true",start)
body=body[:start]+"""
   const steps=Math.max(1,Math.ceil(Math.hypot(velX,velZ)*dt/.055))
   for(let j=0;j<steps;j++){
    const X=x+velX*dt/steps,Z=z+velZ*dt/steps
    if(free(X,z))x=X;else velX=0
    if(free(x,Z))z=Z;else velZ=0
   }
"""+body[end:]
start=body.index('   if(hit||s.p[1]<=level(')
end=body.index('\n  }\n }\n for(let i=shards',start)
body=body[:start]+Path('physics.inc').read_text(encoding="utf-8")+body[end:]
body=body.replace("s.age+=dt;s.v[1]-=9.81*dt;s.p=add3(s.p,s.v,dt)","s.age+=dt;if(!s.rest){s.v[1]-=9.81*dt;s.p=add3(s.p,s.v,dt)}")
body=body.replace('Юности XXII','Юности XXIV')
body=body.replace('if(!touch)scale*=resolution','if(!touch)scale*=resolution*(renderMode===2?Math.max(1,Math.min(1.33,2560/innerWidth,1440/innerHeight)):1)')
Path('world.js').write_text(body,encoding='utf-8')
import hud
