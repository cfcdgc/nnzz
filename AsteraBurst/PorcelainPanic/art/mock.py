"""Scene mock with the recommended stage sizes (1280x720): python mock.py -> qa/mock-scene.jpg"""
import os, json
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); A=os.path.normpath(os.path.join(HERE,'..','game','assets','art'))
import assemble
def L(p): return Image.open(os.path.join(A,p)).convert('RGBA')
def put(S,im,s,x,y,anchor='bl'):
    im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
    if anchor=='bl': y-=im.height
    elif anchor=='c': x-=im.width//2; y-=im.height//2
    elif anchor=='bc': x-=im.width//2; y-=im.height
    elif anchor=='tc': x-=im.width//2
    S.alpha_composite(im,(int(x),int(y)))
def scene(sec, out):
    S=Image.new('RGBA',(1280,720),(0,0,0,255))
    w=Image.open(os.path.join(A,'world','wall-'+sec+'.jpg')).convert('RGBA'); s=0.62
    w=w.resize((round(w.width*s),round(w.height*s)))
    for x in range(0,1280,w.width): S.alpha_composite(w,(x,0))
    f=Image.open(os.path.join(A,'world','floor.jpg')).convert('RGBA'); f=f.resize((round(f.width*0.9),round(f.height*0.9)))
    S.alpha_composite(f,(0,440))
    unit={'teacups':'shelf-teacups','plates':'rack-plates','vases':'pedestal-vases','imperial':'cabinet-imperial'}[sec]
    for x in (60,700): put(S,L('world/'+unit+'.webp'),0.62,x,470)
    if sec=='teacups':
        for i,(n,xx) in enumerate([('item-teacup',100),('item-teapot',150),('item-sugarbowl',215),('item-creamer',260)]):
            put(S,L('items/'+n+'.webp'),0.38,60+0.62*0+xx,470-0.62*(562-230),'bc')
        for n,xx in [('item-teacup',110),('item-teacup',170),('item-teacup',230)]:
            put(S,L('items/'+n+'.webp'),0.38,60+xx,470-0.62*(562-347),'bc')
    put(S,L('props/chandelier.webp'),0.55,640,0,'tc')
    put(S,L('world/arch-'+sec+'.webp'),0.62,1000,600,'bc')
    can,rig,o=assemble.build('bull-head-determined'); put(S,can,0.33,240,655,'bl')
    put(S,L('aunt/aunt-block.webp'),0.5,1080,650,'bc')
    put(S,L('props/golden-vase.webp'),0.3,640,560,'bc')
    put(S,L('props/banana-peel.webp'),0.22,820,650,'bc')
    put(S,L('world/fg-palm.webp'),1.0,-60,760,'bl')
    S.convert('RGB').save(out,quality=84)
if __name__=='__main__':
    scene('teacups',os.path.join(HERE,'qa','mock-scene-teacups.jpg'))
    scene('imperial',os.path.join(HERE,'qa','mock-scene-imperial.jpg'))
    print('ok')

def throne_mock(out, px=768, py=606):
    S=Image.new('RGBA',(1280,720),(0,0,0,255))
    t=L('world/throne-room.webp'); s=720/t.height
    put(S,t,s,0,0,'tl' if False else None) if False else S.alpha_composite(t.resize((round(t.width*s),720)),(0,0))
    put(S,L('props/ming-vase.webp'),0.40,px*s,py*s,'bc')
    can,rig,o=assemble.build('bull-head-joy'); put(S,can,0.33,120,690,'bl')
    S.convert('RGB').save(out,quality=84)
if __name__=='__main__':
    throne_mock(os.path.join(HERE,'qa','mock-throne.jpg'))
