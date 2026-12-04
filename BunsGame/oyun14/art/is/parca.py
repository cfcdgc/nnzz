import sys; sys.path.insert(0,'art')
from kes import *
from PIL import ImageDraw
OUT='art/is/'
M1=['bas','govde','gaga','kapakL','kapakR','kapak','govde_uzgun']
M2=['ustkol','onkol','onkol_yelpaze','uyluk','incik','zincir','kuyruk_tuy','salincak']
for sheet,names in (('m1_govde',M1),('m2_uzuv',M2)):
    im=load(sheet); lab,out=comps(im,6)
    for k,o in enumerate(out):
        if k>=len(names): print('extra',sheet,k,o); continue
        p,b=take(im,lab,[o['id']]); p.save(OUT+names[k]+'.png'); print(names[k],p.size,b)
