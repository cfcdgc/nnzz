"""All cut sprites on a contrast checker with labels: python checksheet.py -> qa/check-all.jpg"""
import os, glob
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); A=os.path.normpath(os.path.join(HERE,'..','game','assets','art'))
fs=sorted(glob.glob(os.path.join(A,'*','*.webp')))
C=150; cols=12; rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(cols*C,rows*(C+12)),(25,25,25)); d=ImageDraw.Draw(S)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGBA'); s=min((C-6)/im.width,(C-6)/im.height); im=im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))))
    x,y=(i%cols)*C,(i//cols)*(C+12)
    bg=Image.new('RGBA',(C,C),(230,60,200,255) if (i//cols+i)%2 else (60,210,140,255)); bg.alpha_composite(im,((C-im.width)//2,(C-im.height)//2))
    S.paste(bg.convert('RGB'),(x,y+12)); d.text((x+2,y),os.path.basename(f)[:-5][:22],fill=(255,255,120))
S.save(os.path.join(HERE,'qa','check-all.jpg'),quality=82); print(len(fs),S.size)
