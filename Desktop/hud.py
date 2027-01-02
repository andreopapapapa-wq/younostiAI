"""Pack high-resolution Russian controls into one transparent runtime atlas."""
import os,struct,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
atlas=Image.new('RGBA',(2048,2048))
d=ImageDraw.Draw(atlas)
pos={}
def font(n,bold=False):
    if os.name=='nt': name='C:/Windows/Fonts/'+('segoeuib.ttf' if bold else 'segoeui.ttf')
    else:name='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
    return ImageFont.truetype(name,n)
ink='#f6fafc';mint='#98eed1';soft='#c4d2df';bg=(10,21,34,229)
def panel(key,x,y,w,h,fill=bg,r=24):
    pos[key]=[x,y,w,h]
    d.rounded_rectangle((x,y,x+w-1,y+h-1),radius=r,fill=fill)
def line(x,y,s,n=26,c=ink,b=False):
    d.text((x,y),s,font=font(n,b),anchor='lm',fill=c)
panel('menu',0,0,840,1152,(10,22,36,239),42)
line(58,72,'Б Р А Т С К     /     5 6 °  С. Ш.',24,mint,True)
line(52,164,'Юности',96,ink,True)
line(58,252,'Вид от первого лица',32,soft)
for j,(k,t) in enumerate([('WASD','Ходьба'),('Мышь','Обзор  •  колесо — ближе'),('Shift','Бег'),('ЛКМ','Бросок или рисунок'),('M / C','Маркер / сменить цвет'),('U / G','Струя / упасть и встать'),('B / P','Сезон / второй игрок'),('F / F2','Во весь экран / графика'),('1 / J / N / Z','Дом 18 / гараж / остановка / вышка')]):
    y=468+j*61
    line(60,y,k,27,mint,True);line(295,y,t,25)
d.line((58,1006,782,1006),fill='#3a5060',width=2)
line(58,1080,'Esc   Пауза',26,soft)
line(310,1080,'H   Интерфейс',26,soft)
for j,label in enumerate(['Начать прогулку','Продолжить']):
    y=1160+j*104
    panel('go'+str(j),0,y,724,94,mint,22)
    line(32,y+46,label,33,'#0b292c',True);line(578,y+46,'Enter',29,'#235b55',True)
panel('exit',0,1370,192,78,'#344656',18);line(28,1409,'Выйти',30,ink,True)
for j,s in enumerate(['Юности  •  Братск','Юности  •  дом 18','Юности  •  дом 16','Юности  •  дом 16А','Мичурина','Янгеля','Остановка','Телевышка']):
    y=6+j*94;panel('place'+str(j),850,y,560,86);line(877,y+43,s,32,ink,True)
for j,s in enumerate(['День','Закат','После дождя','Вечер','Новый год']):
    y=760+j*80;panel('season'+str(j),850,y,422,72);line(874,y+36,'B    '+s,28,mint,True)
for j,s in enumerate(['Авто','Быстро','Качество']):
    y=1165+j*84;panel('quality'+str(j),850,y,416,76);line(874,y+38,'F2    '+s,28,ink,True)
for j,s in enumerate(['ЛКМ    Камень','ЛКМ    Чёрный маркер','ЛКМ    Красный маркер','ЛКМ    Синий маркер','ЛКМ    Белый маркер','U    Струя']):
    y=1460+j*94;panel('tool'+str(j),0,y,640,86);line(28,y+43,s,30,mint,True)
panel('keys',660,1430,1050,86);line(689,1473,'M  Маркер      G  Падение      P  Вдвоём      Esc  Меню',30,ink,True)
panel('duo',660,1528,1340,86);line(687,1571,'Игрок 2     Стрелки   •   Shift  Бег   •   O  Камень   •   L  Падение   •   P  Выход',28,ink,True)
for j,c in enumerate('0123456789'):
    panel('num'+c,660+54*j,1630,52,68,bg,0);line(674+j*54,1664,c,34,mint,True)
panel('fps',1200,1630,100,68,bg,0);line(1213,1664,'FPS',30,ink,True)
for j,s in enumerate(['Начать прогулку','Продолжить']):
    y=1720+j*104
    panel('hot'+str(j),660,y,724,94,'#e1fff6',22);line(692,y+46,s,33,'#0b292c',True);line(1238,y+46,'Enter',29,'#235b55',True)
Path('hud.rgba').write_bytes(struct.pack('<II',*atlas.size)+atlas.tobytes())
Path('hud.json').write_text(json.dumps(pos))
