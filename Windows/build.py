"""Cross-build Win64 using GNU binutils with i386pep support. Run after bake.py."""
import subprocess,os,zipfile
from pathlib import Path
base=Path(__file__).resolve().parent
root=base.parent
build=base/'build'
build.mkdir(exist_ok=True)
os.chdir(build)
def call(*args):
    subprocess.run(args,check=True)
libs=[]
for name,symbols in dict(kernel32=['GetModuleFileNameW','GetFileAttributesW','ExitProcess'],shell32=['ShellExecuteW'],user32=['MessageBoxW'],shlwapi=['UrlCreateFromPathW']).items():
    # Build import libraries only. The temporary export stubs are never shipped.
    Path('api.s').write_text('.text\n'+''.join(f'.globl {s}\n{s}: ret\n' for s in symbols))
    Path('api.def').write_text('LIBRARY '+name+'.dll\nEXPORTS\n'+'\n'.join(symbols)+'\n')
    call('as','api.s','-o','api.o')
    call('objcopy','-O','pe-x86-64','api.o','api.obj')
    libs.append(name+'.lib')
    call('ld','-mi386pep','--dll','api.def','api.obj','-o','api.dll','--out-implib',libs[-1])
call('gcc','-O2','-Wall','-Werror','-ffreestanding','-fshort-wchar','-mabi=ms','-mno-red-zone','-fno-asynchronous-unwind-tables','-fno-merge-constants','-fno-pie','-mcmodel=large','-c',base/'Launcher.c','-o','game.o')
call('objcopy','-R','.comment','-R','.note.GNU-stack','game.o','game.obj')
call('ld','-mi386pep','--dynamicbase','--nxcompat','--subsystem','windows','--no-insert-timestamp','-e','start','game.obj',*libs,'-o','Yunosti.exe')
info=subprocess.check_output(['objdump','-p','Yunosti.exe'],text=True)
assert 'Windows GUI' in info and 'DIR64' in info and info.count('DLL Name:')==4
with zipfile.ZipFile('Yunosti-Windows.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    z.write('Yunosti.exe')
    z.write(root/'web/index.html','Game.html')
    z.write(base/'README.md','Readme.txt')
    controls=(root/'PLAY-PC.txt').read_text()
    z.writestr('Controls.txt',controls[controls.index('Нажмите'):].replace('Yunosti-PC.html','Game.html'))
    z.write(root/'LAN.cmd','LAN.cmd')
    z.writestr('lan.py',(root/'lan.py').read_text().replace('Yunosti-PC.html','Game.html'))
with zipfile.ZipFile('Yunosti-Windows.zip') as z:assert z.testzip() is None
