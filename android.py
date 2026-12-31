"""Small offline Android Activity for the compact build. No SDK or external WebView template."""
import sys,io,zipfile,struct,hashlib,zlib
from pathlib import Path
from package_apk import sign,u,read
PACKAGE='ru.yunosti.bratsk.walk18'
URI='http://schemas.android.com/apk/res/android'
URL='file:///android_asset/index.html'
NONE=0xffffffff
def h(*v):return struct.pack('<'+'H'*len(v),*v)
def words(*v):return b''.join(map(u,v))
def align(b):return b+bytes(-len(b)%4)
def leb(v):
    assert v>=0
    return bytes([v]) if v<128 else bytes([128|(v&127)])+leb(v>>7)

def manifest():
    # Android string pool, resource attributes and binary XML chunks.
    attrs={'theme':0x01010000,'label':0x01010001,'name':0x01010003,'exported':0x01010010,
           'screenOrientation':0x0101001e,'minSdkVersion':0x0101020c,'versionCode':0x0101021b,
           'versionName':0x0101021c,'targetSdkVersion':0x01010270,'hardwareAccelerated':0x010102d3}
    pool=list(attrs)
    def ix(s):
        if s not in pool:pool.append(s)
        return pool.index(s)
    def chunk(t,head,rest):
        return h(t,8+len(head))+u(8+len(head)+len(rest))+head+rest
    nodes=[]
    def node(t,d):nodes.append(chunk(t,words(1,NONE),d))
    ns=words(ix('android'),ix(URI))
    node(0x100,ns)
    def start(tag,**kw):
        items=b''
        for key,val in sorted(kw.items(),key=lambda x:attrs.get(x[0],NONE)):
            kind,value=(3,ix(val)) if isinstance(val,str) else val
            items+=words(ix(URI) if key in attrs else NONE,ix(key),value if kind==3 else NONE,8+(kind<<24),value)
        node(0x102,words(NONE,ix(tag))+h(20,20,len(kw),0,0,0)+items)
    def end(tag):node(0x103,words(NONE,ix(tag)))
    start('manifest',package=PACKAGE,versionCode=(16,18),versionName='18.0')
    start('uses-sdk',minSdkVersion=(16,26),targetSdkVersion=(16,34));end('uses-sdk')
    start('application',theme=(1,0x01030007),label='Юности XVIII',hardwareAccelerated=(18,NONE))
    start('activity',name=PACKAGE+'.Walk',exported=(18,NONE),screenOrientation=(16,6))
    start('intent-filter')
    for tag,val in [('action','MAIN'),('category','LAUNCHER')]:
        start(tag,name='android.intent.'+tag+'.'+val);end(tag)
    for tag in ['intent-filter','activity','application','manifest']:end(tag)
    node(0x101,ns)
    offsets=data=b''
    for text in pool:
        offsets+=u(len(data));data+=h(len(text))+text.encode('utf-16le')+h(0)
    strings=chunk(1,words(len(pool),0,0,28+len(offsets),0),offsets+align(data))
    return chunk(3,b'',strings+chunk(0x180,b'',words(*attrs.values()))+b''.join(nodes))

def dex():
    # DEX 035. Walk extends Activity. Only calls Android framework methods.
    owner='L'+PACKAGE.replace('.','/')+'/Walk;'
    activity='Landroid/app/Activity;'
    web='Landroid/webkit/WebView;'
    settings='Landroid/webkit/WebSettings;'
    init=(owner,'<init>','V',())
    create=(owner,'onCreate','V',('Landroid/os/Bundle;',))
    base=(activity,'<init>','V',())
    supercreate=(activity,'onCreate','V',create[3])
    make=(web,'<init>','V',('Landroid/content/Context;',))
    get=(web,'getSettings',settings,())
    js=(settings,'setJavaScriptEnabled','V',('Z',))
    content=(activity,'setContentView','V',('Landroid/view/View;',))
    load=(web,'loadUrl','V',('Ljava/lang/String;',))
    methods=[init,create,base,supercreate,make,get,js,content,load]
    short=lambda proto:''.join(t[0] for t in (proto[0],*proto[1]))
    protos=sorted(set(m[2:] for m in methods))
    types=sorted({t for c,n,r,p in methods for t in (c,r,*p)})
    strings=sorted({URL,*types,*(m[1] for m in methods),*map(short,protos)})
    methods.sort(key=lambda m:(m[0],m[1],protos.index(m[2:])))
    si,ti,mi=strings.index,types.index,methods.index
    S=112;T=S+4*len(strings);P=T+4*len(types);M=P+12*len(protos);C=M+8*len(methods);D=C+32
    buf=bytearray(D)
    sections=[(0,1,0),(1,len(strings),S),(2,len(types),T),(3,len(protos),P),(5,len(methods),M),(6,1,C)]
    def pad():buf.extend(bytes(-len(buf)%4))
    sections.append((0x2002,len(strings),D))
    for i,s in enumerate(strings):
        buf[S+i*4:S+i*4+4]=u(len(buf));buf.extend(leb(len(s))+s.encode('ascii')+b'\0')
    for i,t in enumerate(types):buf[T+i*4:T+i*4+4]=u(si(t))
    pad();params=sorted(set(p for r,p in protos if p));offset={}
    sections.append((0x1001,len(params),len(buf)))
    for p in params:
        offset[p]=len(buf);buf.extend(u(len(p))+h(*map(ti,p)));pad()
    for i,(r,p) in enumerate(protos):
        buf[P+12*i:P+12*i+12]=words(si(short((r,p))),ti(r),offset.get(p,0))
    for i,(c,n,r,p) in enumerate(methods):
        buf[M+i*8:M+i*8+8]=h(ti(c),protos.index((r,p)))+u(si(n))
    def call(op,m,*regs):
        return [op|(len(regs)<<12),mi(m),sum(v<<(4*i) for i,v in enumerate(regs))]
    def code(regs,args,outs,ins):
        pad();off=len(buf)
        buf.extend(h(regs,args,outs,0)+words(0,len(ins))+h(*ins))
        return off
    sections.append((0x2001,2,len(buf)))
    constructor=code(1,1,1,call(0x70,base,0)+[0x0e])
    # v4=this, v5=state. v0=WebView, v1=settings, v2=true, v3=asset URL.
    body=code(6,2,2,call(0x6f,supercreate,4,5)+[0x22,ti(web)]+call(0x70,make,0,4)
        +call(0x6e,get,0)+[0x010c,0x1212]+call(0x6e,js,1,2)
        +call(0x6e,content,4,0)+[0x031a,si(URL)]+call(0x6e,load,0,3)+[0x0e])
    data=len(buf);sections.append((0x2000,1,data))
    buf.extend(b''.join(map(leb,[0,0,1,1,mi(init),0x10001,constructor,mi(create),4,body])))
    buf[C:D]=words(ti(owner),1,ti(activity),0,NONE,0,data,0)
    pad();mp=len(buf);sections.append((0x1000,1,mp))
    buf.extend(u(len(sections))+b''.join(h(k,0)+words(n,off) for k,n,off in sections))
    buf[:8]=b'dex\n035\0'
    buf[32:112]=words(len(buf),112,0x12345678,0,0,mp,len(strings),S,len(types),T,len(protos),P,0,0,len(methods),M,1,C,len(buf)-D,D)
    buf[12:32]=hashlib.sha1(buf[32:]).digest()
    buf[8:12]=u(zlib.adler32(buf[12:]))
    return bytes(buf)

def build(web,target):
    page=Path(web,'index.html').read_bytes()
    assert b'const offline=true' in page and b'const compact=true' in page
    assert b'/*MODEL*/' not in page and b'id="tools"' in page
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for name,raw in [('AndroidManifest.xml',manifest()),('classes.dex',dex()),('assets/index.html',page)]:
            info=zipfile.ZipInfo(name)
            n=(-(out.tell()+30+len(name)))%4
            if n:info.extra=h(0xcafe,n)+bytes(n)
            z.writestr(info,raw,compress_type=zipfile.ZIP_DEFLATED if name.startswith('assets/') else 0)
    Path(target).write_bytes(sign(out.getvalue()))
if __name__=='__main__':build(*sys.argv[1:])
