import json,threading,http.client
import lan
lan.page=b'test'
srv=lan.ThreadingHTTPServer(('127.0.0.1',0),lan.Room)
threading.Thread(target=srv.serve_forever,daemon=True).start()
def state(key,x=1,shot=None):
    c=http.client.HTTPConnection(*srv.server_address,timeout=3)
    packet=dict(x=x,z=1,yaw=0,down=False,joints=[[0,1,2]]*17)
    if shot is not None:packet['shot']=shot
    c.request('POST',lan.base+'state',json.dumps(dict(id=key,packet=packet)),{'Content-type':'application/json'})
    r=c.getresponse()
    return json.loads(r.read()) if r.status==200 else r.status
try:
    assert state('a')==dict(slot=0,peer=None)
    assert state('b',2)['peer']['x']==1
    assert state('a')['peer']['x']==2
    assert state('c')==409
    assert state('a',1000)==400
    assert state('a',shot=[1,0,1,0,100,1,0])==400
    assert state('a',shot=[1,0,1,0,22,1,0])['slot']==0
    assert state('b')['peer']['shot']==[1,0,1,0,22,1,0]
    print('Two clients and room capacity OK')
finally:
    srv.shutdown()
    srv.server_close()
