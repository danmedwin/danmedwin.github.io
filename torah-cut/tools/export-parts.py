"""Writes parts.json for the website's Build it view: the real parts of the full test set, finished size, in mm.
Run: python3 -I export.py  (needs numpy, scipy and shapely)"""
import sys, json, math
sys.path.insert(0,'/mnt/project-files/torah'); sys.dont_write_bytecode=True
import make_full_test as M, make_torah as T
from shapely.geometry import Polygon, box as B
r=lambda p:[[round(float(x),2),round(float(y),2)] for x,y in p]
out={}
def put(n,q): out[n]={"outline":r(q.outline),"holes":[r(h) for h in q.holes]}
P=M.pieces()
for n in("wall","side","stick","wheel","knob","disc"): put(n,P[n][0])
put("shelf",M.shelf()); 
s=T.strip()
mid=T.LS/2
# the scroll's right half, measured from the page's middle; cut into bands so it can bend at the slits
xs=sorted({round(abs(a[0]-mid),3) for a,b in s.slits if a[0]>mid})
half=Polygon(s.outline,[h for h in s.holes]).intersection(B(mid,-1,mid+500,99))
import shapely.affinity as A
half=A.translate(half,-mid,0)
cuts=[0]+sorted({round(x-mid,3) for h in s.holes for x,_ in h if x>mid})+xs+[xs[-1]+2.6,1000]
bands=[]
for a,b in zip(cuts,cuts[1:]):
    g=half.intersection(B(a,-1,b,99))
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon' and q.area>.01: assert not q.interiors; bands.append(r(list(q.exterior.coords)[:-1]))
out["scroll"]={"bands":bands,"slits":[r([(a[0]-mid,a[1]),(b[0]-mid,b[1])]) for a,b in s.slits if a[0]>mid],"height":T.HP,"S":T.S,"LW":T.LW,"LT":T.LT,"slot":[mid and T.SLOT_X[0],T.SLOT_X[1]],"half":T.LS/2}
json.dump(out,open(sys.argv[1] if len(sys.argv)>1 else 'parts.json','w'),separators=(',',':'))
for n,v in out.items():
    if n!='scroll': o=v["outline"];print(n,len(o),[min(p[0] for p in o),min(p[1] for p in o),max(p[0] for p in o),max(p[1] for p in o)],[[min(p[0] for p in h),min(p[1] for p in h),max(p[0] for p in h),max(p[1] for p in h)] for h in v["holes"]])
print(len(bands),xs[:4],xs[-1],{k:v for k,v in out["scroll"].items() if k not in("bands","slits")})
