"""Private two-player room for a trusted local network. No directory serving."""
import json, secrets, socket, time, threading, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer

base='/walk/'+secrets.token_urlsafe(16)+'/'
players={}
lock=threading.Lock()
def valid(p):
    def number(x):return type(x) in (float,int) and -500<x<500
    return (isinstance(p,dict) and set(p)-{'shot','ink','flow'}=={'x','z','yaw','down','joints'}
        and ('flow' not in p or (number(p['flow']) and abs(p['flow'])<1.6))
        and ('ink' not in p or (isinstance(p['ink'],list) and len(p['ink'])<=14 and
             all(isinstance(e,list) and len(e)==11 and type(e[0])==int and 0<e[0]<100000000
                 and all(map(number,e[1:10])) and max(abs(v) for v in e[7:10])<=1.01
                 and sum((e[j]-e[j+3])**2 for j in [1,2,3])<.14
                 and type(e[10])==int and e[10] in range(4) for e in p['ink'])))
        and ('shot' not in p or (isinstance(p['shot'],list) and len(p['shot'])==7
            and type(p['shot'][0])==int and 0<p['shot'][0]<10000000
            and all(map(number,p['shot'][1:])) and all(abs(v)<35 for v in p['shot'][4:])))
        and number(p['x']) and number(p['z']) and type(p['yaw']) in (int,float)
        and abs(p['yaw'])<1e8 and isinstance(p['down'],bool)
        and isinstance(p['joints'],list) and len(p['joints'])==17
        and all(isinstance(q,list) and len(q)==3 and all(map(number,q)) for q in p['joints']))
class Room(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,b,typ):
        self.send_response(200)
        self.send_header('Content-Type',typ)
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Length',str(len(b)))
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        if self.path!=base:return self.send_error(404)
        self.reply(page,'text/html; charset=utf-8')
    def do_POST(self):
        if self.path!=base+'state':return self.send_error(404)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<8192 or self.headers.get_content_type()!='application/json':raise ValueError
            data=json.loads(self.rfile.read(n))
            key,p=data['id'],data['packet']
            if not isinstance(key,str) or not 1<=len(key)<=70 or not valid(p):raise ValueError
        except (ValueError,TypeError,KeyError,RecursionError):return self.send_error(400)
        with lock:
            now=time.monotonic()
            for k in list(players):
                if now-players[k][0]>8:del players[k]
            if key not in players and len(players)>=2:reply=None
            else:
                other=next((v for k,v in players.items() if k!=key),None)
                slot=1-other[1] if other else players.get(key,(0,0))[1]
                players[key]=(now,slot,p)
                reply={'slot':slot,'peer':other[2] if other else None}
        if reply is None:return self.send_error(409)
        self.reply(json.dumps(reply).encode(),'application/json')
if __name__=='__main__':
    root=Path(__file__).parent
    file=root/'Yunosti-PC.html'
    page=(file if file.exists() else root/'web/index.html').read_bytes()
    server=ThreadingHTTPServer(('',0),Room)
    port=server.server_port
    for ip in sorted(set(socket.gethostbyname_ex(socket.gethostname())[2])|{'127.0.0.1'}):
        print('http://'+ip+':'+str(port)+base,flush=True)
    webbrowser.open('http://127.0.0.1:'+str(port)+base)
    try:server.serve_forever()
    except KeyboardInterrupt:server.server_close()
