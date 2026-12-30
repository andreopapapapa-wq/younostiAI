"""Repackage the supplied WebView shell as a separate Android 8+ test app."""
import sys, io, zipfile, struct, datetime, hashlib
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding,rsa
from cryptography.x509.oid import NameOID
def u(n): return struct.pack('<I',n)
def long64(n): return struct.pack('<Q',n)
def read(b,i): return struct.unpack_from('<I',b,i)[0]
def lp(b): return u(len(b))+b
def manifest(data,lite):
    assert read(data,16)==40 and read(data,28)==188
    pool=bytearray(data[:196])
    for i in range(40):
        start=196+read(data,36+4*i)
        n=struct.unpack_from('<H',data,start)[0]
        text=data[start+2:start+2+2*n].decode('utf-16le')
        text={'ru.yunosti.bratsk.prism':'ru.yunosti.bratsk.walkv8lite' if lite else 'ru.yunosti.bratsk.walkv8','.Walk':'ru.yunosti.bratsk.prism.Walk','Юности 360':'Юности VIII 32' if lite else 'Юности 3D VIII'}.get(text,text)
        struct.pack_into('<I',pool,36+4*i,len(pool)-196)
        pool.extend(struct.pack('<H',len(text))+text.encode('utf-16le')+bytes(2))
    pool.extend(bytes(-len(pool)%4))
    struct.pack_into('<I',pool,12,len(pool)-8)
    pool.extend(data[8+read(data,12):])
    struct.pack_into('<I',pool,4,len(pool))
    return pool
def digest(parts):
    out=[]
    for part in parts:
        for i in range(0,len(part),1048576):
            out.append(hashlib.sha256(b'\xa5'+lp(part[i:i+1048576])).digest())
    return hashlib.sha256(b'\x5a'+u(len(out))+b''.join(out)).digest()
def sign(raw):
    # APK Signature Scheme v2, RSA PKCS#1 v1.5 with SHA-256. Ephemeral test key.
    key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
    name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'Yunosti 3D local test')])
    cert=(x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
        .serial_number(x509.random_serial_number()).not_valid_before(datetime.datetime(2025,1,1))
        .not_valid_after(datetime.datetime(2055,1,1)).sign(key,hashes.SHA256()))
    der=serialization.Encoding.DER
    end=raw[-22:];offset=read(end,16)
    a,b=raw[:offset],raw[offset:-22]
    alg=u(0x0103)
    signed=lp(lp(alg+lp(digest([a,b,end]))))+lp(lp(cert.public_bytes(der)))+lp(b'')
    sig=key.sign(signed,padding.PKCS1v15(),hashes.SHA256())
    pub=key.public_key().public_bytes(der,serialization.PublicFormat.SubjectPublicKeyInfo)
    value=lp(lp(lp(signed)+lp(lp(alg+lp(sig)))+lp(pub)))
    pair=long64(len(value)+4)+u(0x7109871a)+value
    size=long64(len(pair)+24)
    block=size+pair+size+b'APK Sig Block 42'
    return a+block+b+end[:16]+u(offset+len(block))+end[20:]
def build(source,web,target):
    buf=io.BytesIO()
    with zipfile.ZipFile(source) as src,zipfile.ZipFile(buf,'w') as out:
        for path in src.namelist()+['assets/93.jpeg','assets/94.jpeg','assets/95.jpeg']:
            if path.startswith('META-INF/'):continue
            data=(Path(web)/Path(path).name).read_bytes() if path.startswith('assets/') else src.read(path)
            if path=='AndroidManifest.xml':data=manifest(data,'const compact=true' in (Path(web)/'index.html').read_text())
            info=zipfile.ZipInfo(path)
            pad=(-(buf.tell()+30+len(path)))%4
            if pad:info.extra=struct.pack('<HH',0xcafe,pad)+bytes(pad)
            out.writestr(info,data)
    result=sign(buf.getvalue())
    with zipfile.ZipFile(io.BytesIO(result)) as z:
        assert z.testzip() is None
        assert all((i.header_offset+30+len(i.filename)+len(i.extra))%4==0 for i in z.infolist())
    Path(target).write_bytes(result)
if __name__=='__main__':build(*sys.argv[1:])
