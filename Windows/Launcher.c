// Windows x64, Unicode. The web game is entirely local. No installer or server.
typedef unsigned short W;
typedef unsigned int DWORD;
typedef long long Handle;
extern DWORD GetModuleFileNameW(Handle,W*,DWORD);
extern DWORD GetFileAttributesW(const W*);
extern void ExitProcess(DWORD) __attribute__((noreturn));
extern int UrlCreateFromPathW(const W*,W*,DWORD*,DWORD);
extern Handle ShellExecuteW(Handle,const W*,const W*,const W*,const W*,int);
extern int MessageBoxW(Handle,const W*,const W*,DWORD);
static W path[4096],url[24576],args[24600];
static void fail(const W* reason){
    MessageBoxW(0,reason,L"Братск · Юности",16);
    ExitProcess(1);
}
static unsigned append(W* dst,unsigned i,const W* src){
    while(*src)dst[i++]=*src++;
    dst[i]=0;
    return i;
}
void start(void){
    DWORD n=GetModuleFileNameW(0,path,4096);
    if(!n||n>4050)fail(L"Распакуйте игру в папку с более коротким путём.");
    while(n&&path[n-1]!=L'\\')n--;
    append(path,n,L"Game.html");
    if(GetFileAttributesW(path)==0xffffffff)fail(L"Распакуйте весь архив. Рядом с Yunosti.exe нужен Game.html.");
    DWORD size=24576;
    if(UrlCreateFromPathW(path,url,&size,0)<0)fail(L"Не удалось открыть путь к игре.");
    unsigned i=append(args,0,L"--app=\"");
    i=append(args,i,url);
    append(args,i,L"\"");
    if(ShellExecuteW(0,L"open",L"msedge.exe",args,0,1)<=32)
        fail(L"Нужен Microsoft Edge. Также можно открыть Game.html в Chrome.");
    ExitProcess(0);
}
