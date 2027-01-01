// Test the launcher's Unicode path and argument handling with local API doubles.
#include <assert.h>
#include <stdlib.h>
#include "Launcher.c"
static int same(const W* a,const W* b){
    while(*a && *a==*b){a++;b++;}
    return *a==*b;
}
DWORD GetModuleFileNameW(Handle h,W* dst,DWORD size){
    return append(dst,0,L"C:\\Игры ПК\\Юности\\Yunosti.exe");
}
DWORD GetFileAttributesW(const W* p){
    assert(same(p,L"C:\\Игры ПК\\Юности\\Game.html"));return 32;
}
int UrlCreateFromPathW(const W* p,W* out,DWORD* size,DWORD flags){
    append(out,0,L"file:///C:/Игры%20ПК/Юности/Game.html");return 0;
}
Handle ShellExecuteW(Handle h,const W* verb,const W* exe,const W* arg,const W* dir,int show){
    assert(same(exe,L"msedge.exe")&&same(verb,L"open")&&show==1);
    assert(same(arg,L"--app=\"file:///C:/Игры%20ПК/Юности/Game.html\""));return 33;
}
int MessageBoxW(Handle h,const W* msg,const W* title,DWORD flags){abort();}
void ExitProcess(DWORD code){exit(code);}
int main(){start();}
