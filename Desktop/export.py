import io,base64,json,re,struct,zipfile,sys
from pathlib import Path
from PIL import Image
if 'shots' in sys.argv:
    for name in ['Winter','Wood','Rain','Home']:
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
body=body.replace("frameBudget>=2.4","frameBudget>=1.2").replace("avgFrame>25?-.1:avgFrame<17.5?.05:0","avgFrame>36?-.16:avgFrame>23?-.07:avgFrame<16.95?.035:0")
body=body.replace("resolution=renderMode===1?.71:1","resolution=renderMode===1?.65:renderMode===2?1:.88")
body=body.replace('Юности XXII','Юности XXIII')
Path('world.js').write_text(body,encoding='utf-8')
