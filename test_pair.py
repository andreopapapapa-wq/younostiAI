"""Test the browser simulation twice against a local two-player room after baking web."""
import lan,threading,subprocess
from pathlib import Path
lan.page=Path('web/index.html').read_bytes()
srv=lan.ThreadingHTTPServer(('127.0.0.1',0),lan.Room)
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)+lan.base
src=open('check.cjs').read().split('new Function(body')[0]+"""
global.location=new URL('BASE')
global.crypto=require('crypto').webcrypto
const f=global.fetch
global.fetch=(p,o)=>f(new URL(p,location),o)
new Function(body+\x60
active=true
let n=0, fired=false
let timer=setInterval(()=>{
 updatePlayers(.05,n*51)
 advanceImpacts(.05)
 if(remote&&slot===0&&!fired){fired=true;hero.x=x=4.92;hero.z=z=-108.43;yaw=hero.yaw=0;pitch=-.083;launch(hero)}
 if(remote&&slot===0&&fired&&n>13){hero.x=x=5.94;hero.z=z=-107.44;penMode=true;penDown=true;keys.KeyU=1}
 if(n++===32){
   clearInterval(timer)
   if(!remote||!peer||mate.joints.length!==17)process.exit(1)
   console.log(slot,peer.x,peer.z,lids.size,dents.length);if(lids.size!==1||dents.length!==1||!ink.length||!jets.size)process.exit(2)
   process.exit(0)
 }
},50)
\x60)()
"""
clients=[subprocess.Popen(['node','-e',src.replace('BASE',url)]) for _ in range(2)]
assert [c.wait() for c in clients]==[0,0]
srv.shutdown()
