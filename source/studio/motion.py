"""Original vector artwork for the LumiSign Control story. No external fonts or raster assets."""
import json
from pathlib import Path
from math import cos,sin,pi
out=Path(__file__).resolve().parents[2]/'site/assets/lottie'
layers=[]
amber='#ffb555'
ice='#82f4df'
white='#e1ecf5'
steel='#8395a6'
ink='#17222e'
deep='#0e151d'
edge='#495b69'
def prop(k):return dict(a=0,k=k)
def color(c):return prop([round(int(c[i:i+2],16)/255,4) for i in [1,3,5]]+[1])
def keys(seq):
    return {'a':1,'k':[{'t':f,'s':v if isinstance(v,list) else [v],'i':{'x':[.62],'y':[1]},'o':{'x':[.38],'y':[0]}} for f,v in seq]}
def blink(t,low=28):
    return keys([(0,low),(t,low),(t+12,100),(t+34,100),(t+52,low),(150,low)])
def layer(shape,fill=None,line=None,width=2,opacity=100,move=None):
    shapes=[shape]
    if line:shapes.append(dict(ty='st',c=color(line),o=prop(100),w=prop(width),lc=2,lj=2))
    if fill:shapes.append(dict(ty='fl',c=color(fill),o=prop(100),r=1))
    ks=dict(p=move or prop([0,0,0]),o=opacity if isinstance(opacity,dict) else prop(opacity),s=prop([100,100,100]),a=prop([0,0,0]),r=prop(0))
    layers.append(dict(ty=4,sr=1,ddd=0,ip=0,op=151,st=0,ks=ks,shapes=shapes))
def path(pts,stroke=white,w=2,fill=None,**opts):
    zero=[[0,0]]*len(pts)
    layer(dict(ty='sh',ks=prop(dict(v=pts,i=zero,o=zero,c=bool(fill)))),fill,stroke,w,**opts)
def box(x,y,w,h,r=2,fill=ink,line=steel,**opts):
    layer(dict(ty='rc',p=prop([x+w/2,y+h/2]),s=prop([w,h]),r=prop(r)),fill,line,**opts)
def dot(x,y,r,fill,line=None,**opts):
    layer(dict(ty='el',p=prop([x,y]),s=prop([2*r,2*r])),fill,line,**opts)
def beam(pts,col,width=3,opacity=100):
    for w,a in [(width+10,7),(width+5,16),(width,opacity)]:path(pts,col,w,opacity=a)
def export(name,w=280,h=170):
    data=dict(v='5.7.4',fr=30,ip=0,op=150,w=w,h=h,nm='LumiSign Control / '+name,ddd=0,assets=[],layers=[dict(ind=i+1,**v) for i,v in enumerate(reversed(layers))])
    (out/('lg_'+name+'.json')).write_text(json.dumps(data,separators=(',',':'))+'\n')
    layers.clear()
def radio(x,y,t):
    dot(x,y,3,ice)
    for i,r in enumerate([8,15,22]):
        path([[round(x+r*sin(j/10),1),round(y-r*cos(j/10),1)] for j in range(-9,10)],ice,2.4,opacity=blink(t+6*i,45))

# Extruded channel letter, acrylic face and a chasing row of LED modules.
def sign():
    front=[[85,40],[173,28],[173,52],[114,60],[114,78],[163,72],[163,95],[114,102],[114,135],[85,139]]
    back=[[x+22,y+9] for x,y in front]
    path(back,edge,2,deep)
    for i in range(len(front)):
        path([front[i-1],front[i],back[i],back[i-1]],edge,1.3,ink)
    path(front,white,2,'#263543')
    beam([[100,125],[100,51],[161,43]],amber,3,blink(11,58))
    beam([[100,91],[151,84]],amber,3,blink(48,58))
    for j,(x,y) in enumerate([(100,123),(100,107),(100,91),(100,77),(100,63),(100,51),(115,49),(130,47),(145,45),(160,43),(119,89),(134,87),(149,85)]):
        dot(x,y,3.8,white,opacity=blink(2+6*j,38))
    for k in range(3):path([[64-k*10,74],[64-k*10,89]],ice,2,opacity=blink(36+k*7))
    export('sign')
def compact():
    def pt(x,y):return [round(140+x*.98-y*.66,1),round(81+y*.61+x*.35,1)]
    def rect(x,y,w,h,dy=0):
        return [[a,b+dy] for a,b in [pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)]]
    top=rect(-59,-51,118,102)
    path(rect(-59,-51,118,102,17),steel,2,deep)
    for i in [2,3]:
        path([top[i-1],top[i],[top[i][0],top[i][1]+17],[top[i-1][0],top[i-1][1]+17]],steel,1.4,ink)
    path(top,white,2,'#25323e')
    for x in [-42,-30,-18,-6,6,30,42]:
        path(rect(x-4,38,7,5),None,0,deep)
        p,q=pt(x-3,51),pt(x+3,51)
        path([[p[0],p[1]+8],[q[0],q[1]+8]],ice,3,opacity=blink(int(44+x*.85)))
    for i in range(5):
        path(rect(-36+i*12,-40,8,6),None,0,deep)
        for x in [-51,42]:path([pt(x,i*6-12),pt(x+9,i*6-12)],steel,1.5)
    for x in [-12,0]:
        for y in [-10,2]:path(rect(x,y,9,9),None,0,amber,opacity=blink(29+x+y,70))
    x,y=pt(25,-29)
    path([[x,y],[x,y-19]],amber,6)
    radio(x,y-20,48)
    export('compact')
def browser():
    box(52,37,176,108,10,deep,edge)
    box(52,28,176,108,10,ink,white)
    for n,c in enumerate([amber,ice,steel]):dot(65+n*8,39,2,c)
    path([[53,49],[227,49]],edge,1)
    for i in range(14):
        for j,c in enumerate([ice,amber]):
            dot(68+11*i,66+j*11,3.6,c,opacity=blink(3+5*i+13*j,34))
    for j,c in enumerate([amber,ice]):
        y=99+j*18
        path([[68,y],[211,y]],edge,3)
        beam([[68,y],[94,y]],c,3)
        x=101+j*80
        move=keys([(0,[0,0,0]),(22+j*11,[0,0,0]),(62+j*11,[74-j*124,0,0]),(90,[74-j*124,0,0]),(138,[0,0,0]),(150,[0,0,0])])
        dot(x,y,6,c,deep,move=move)
    export('browser')
def network():
    for idx,(x,y) in enumerate([(39,82),(109,54),(179,82)]):
        box(x,y,62,55 if idx!=1 else 83,2,ink,steel)
        box(x-3,y-5,68,16,2,deep,white)
        beam([[x+7,y+3],[x+55,y+3]],amber,4,blink(6+idx*17,40))
        for i in range(3):box(x+7+i*17,y+18,13,137-y-18,1,'#213d45',edge,width=1)
        for i in range(3):box(x+8+i*17,y+19,11,137-y-20,1,ice,None,opacity=blink(24+idx*14+i*6,10))
        if idx==1:radio(140,38,8)
    path([[24,137],[255,137]],white,2)
    for x in [70,210]:path([[x,65],[x,39],[x+(32 if x==70 else -32),39]],ice,1.6,opacity=blink(32,32))
    export('network')
def filaments():
    # Four curved light guides cross behind the two cut-out products.
    for i,c in enumerate([amber,amber,ice,ice]):
        points=[]
        for j in range(65):
            t=j/64
            y=271+89*sin(2*pi*t+.58)+27*sin(4*pi*t-.53)+i*13
            points.append([round(740*t-20,1),round(y,1)])
        path(points,c,7,opacity=9)
        path(points,c,1.3,opacity=48)
        for k in range(2):
            start=2+i*7+k*51
            track=[]
            for j in range(9):
                track.append({'t':start+8*j,'s':points[j*8]+[0],'i':{'x':[.66],'y':[.66]},'o':{'x':[.33],'y':[.33]}})
            for radius,alpha in [(11,14),(6,34),(3,100)]:
                dot(0,0,radius,c,move={'a':1,'k':track},opacity=alpha)
    export('filaments',700,500)


if __name__=='__main__':
    sign()
    compact()
    browser()
    network()
    filaments()
