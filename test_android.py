"""Static checks of the Android package, V2 signature, launch activity and asset."""
import hashlib,struct,zlib,sys,zipfile
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding

def val(b,i):return struct.unpack_from('<I',b,i)[0]
def short(b,i):return struct.unpack_from('<H',b,i)[0]
def take(b):
    n=val(b,0)
    assert n<=len(b)-4
    return b[4:4+n],b[4+n:]
def only(b):
    a,b=take(b)
    assert not b
    return a
def signature(b):
    e=b[-22:];assert e.startswith(b'PK\x05\x06')
    cd=val(e,16)
    assert b[cd-16:cd]==b'APK Sig Block 42'
    size=struct.unpack_from('<Q',b,cd-24)[0]
    start=cd-size-8
    assert struct.unpack_from('<QQI',b,start)==(size,size-32,0x7109871a)
    signed,rem=take(only(only(b[start+20:cd-24])))
    sig,pub=take(rem);sig=only(sig)
    ds,rem=take(signed);cert,attrs=take(rem);assert only(attrs)==b''
    key=x509.load_der_x509_certificate(only(cert)).public_key()
    assert key.public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)==only(pub)
    ds=only(ds);assert val(sig,0)==val(ds,0)==259
    key.verify(only(sig[4:]),signed,padding.PKCS1v15(),hashes.SHA256())
    pack=lambda n:struct.pack('<I',n)
    chunks=[]
    for part in (b[:start],b[cd:-22],e[:16]+pack(start)+e[20:]):
        while part:
            x,part=part[:1048576],part[1048576:]
            chunks.append(hashlib.sha256(b'\xa5'+pack(len(x))+x).digest())
    assert only(ds[4:])==hashlib.sha256(b'\x5a'+pack(len(chunks))+b''.join(chunks)).digest()
def check_manifest(b):
    assert val(b,4)==len(b)
    pool=8;strings=[]
    for i in range(val(b,pool+8)):
        p=pool+val(b,pool+20)+val(b,pool+28+4*i)
        strings.append(b[p+2:p+2+short(b,p)*2].decode('utf-16le'))
    p=pool+val(b,pool+4)
    stack=[];tags={}
    while p<len(b):
        k=short(b,p);n=val(b,p+4);assert n>=8
        if k==258:
            tag=strings[val(b,p+20)];stack.append(tag);tags[tag]={}
            for i in range(short(b,p+28)):
                off=p+36+20*i;v=val(b,off+16)
                tags[tag][strings[val(b,off+4)]]=strings[v] if b[off+15]==3 else v
        if k==259:assert stack.pop()==strings[val(b,p+20)]
        p+=n
    assert not stack and p==len(b)
    assert tags['activity']['name']==tags['manifest']['package']+'.Walk'
    assert tags['action']['name']=='android.intent.action.MAIN'
    assert tags['category']['name']=='android.intent.category.LAUNCHER'
    assert tags['activity']['exported'] and 'uses-permission' not in tags
    print(tags['manifest'],tags['uses-sdk'])
    return 'L'+tags['activity']['name'].replace('.','/')+';'
def check_dex(d,activity):
    assert d[:8]==b'dex\n035\0' and len(d)==val(d,32)
    assert hashlib.sha1(d[32:]).digest()==d[12:32] and zlib.adler32(d[12:])==val(d,8)
    def table(i,width):
        size,start=struct.unpack_from('<II',d,i)
        return range(start,start+width*size,width)
    strings=[d[val(d,p)+1:].split(b'\0')[0].decode() for p in table(56,4)]
    types=[strings[val(d,p)] for p in table(64,4)]
    methods=[(short(d,p),val(d,p+4),short(d,p+2)) for p in table(88,8)]
    assert strings==sorted(set(strings)) and types==sorted(set(types)) and methods==sorted(set(methods))
    cls,=table(96,32)
    assert types[val(d,cls)]==activity and types[val(d,cls+8)]=='Landroid/app/Activity;'
    p=val(d,cls+24)
    def leb():
        nonlocal p
        n=shift=0
        while True:
            x=d[p];p+=1;n|=(x&127)<<shift
            if x<128:return n
            shift+=7
    assert [leb() for _ in range(4)]==[0,0,1,1]
    calls=[]
    for name in ['<init>','onCreate']:
        method,flags,off=leb(),leb(),leb()
        assert strings[methods[method][1]]==name and off%4==0
        pc=off+16;end=pc+2*val(d,off+12)
        while pc<end:
            op=d[pc]
            if op in [0x70,0x6f,0x6e]:
                calls.append(strings[methods[short(d,pc+2)][1]])
            if op==0x1a:assert strings[short(d,pc+2)]=='file:///android_asset/index.html'
            pc+=2*{112:3,111:3,110:3,34:2,12:1,18:1,26:2,14:1}[op]
        assert pc==end and op==14
    assert calls==['<init>','onCreate','<init>','getSettings','setJavaScriptEnabled','setContentView','loadUrl']
    print('DEX entry points and WebView calls OK')
if __name__=='__main__':
    apk=Path(sys.argv[1])
    signature(apk.read_bytes())
    with zipfile.ZipFile(apk) as z:
        assert z.testzip() is None
        check_dex(z.read('classes.dex'),check_manifest(z.read('AndroidManifest.xml')))
        assert z.read('assets/index.html')==Path('web32/index.html').read_bytes()
        print('V2 signature, ZIP and Android game asset OK')
