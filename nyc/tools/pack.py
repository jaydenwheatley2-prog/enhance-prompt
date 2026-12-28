from common import *; import pickle,json,os,struct,glob
P=lambda n:pickle.load(open(f'out/{n}.pkl','rb')); S=[P(n) for n in('roads','poly','bld','props','signs')]
for f in glob.glob('web/data/*.bin'): os.remove(f)
idx=[];tot=0;packs={}
for py in range(NP):
    for px in range(NP):
        h=bytearray();d=bytearray();any_=0
        for j in range(PT):
            for i in range(PT):
                t=(py*PT+j)*NT+px*PT+i
                for k,s in enumerate(S): b=s.get(t,b''); h+=struct.pack('<I',len(b)); d+=b; any_+=len(b) if k!=1 else 0
        if any_: packs[px,py]=bytes(h+d); idx.append(py*NP+px); tot+=len(h)+len(d)
# packs under 500 kB share a file with their neighbours, so a phone makes fewer requests
grp={}; where={}
for (px,py),b in packs.items(): grp.setdefault((f'g{px//2}_{py//2}' if len(b)<5e5 else f'p{px}_{py}'),[]).append((py*NP+px,b))
for n,l in grp.items():
    o=0
    for i,b in l: where[i]=[n,o,len(b)]; o+=len(b)
    open(f'web/data/{n}.bin','wb').write(b''.join(b for _,b in l))
import shutil; shutil.copy('out/height.bin','web/data/height.bin'); print('pack files',len(grp))
sk=P('sky'); b=bytearray()
for t in sorted(sk): b+=struct.pack('<HI',t,len(sk[t]))+sk[t]
open('web/data/sky.bin','wb').write(b)
L=np.concatenate([np.load('out/lights.npy'),np.c_[(h:=np.load('out/hlight.npy')[::2])[:,:2],np.full(len(h),4.5),h[:,2]]]); x=(L[:,0]-X0);y=(L[:,1]-Y0); m=(x>0)&(y>0)&(x<NT*TS)&(y<NT*TS); L=L[m];x=x[m];y=y[m]
o=np.zeros(len(L),dtype=[('x','<u2'),('y','<u2'),('z','u1'),('k','u1')]); o['x']=x;o['y']=y;o['z']=np.clip(L[:,2]*2,0,255);o['k']=L[:,3]; o=o[np.lexsort((o['x']//3000,o['y']//3000))]; open('web/data/lights.bin','wb').write(o.tobytes())
# far raster
from PIL import Image,ImageDraw; Image.MAX_IMAGE_PIXELS=None
W=8192; sc=W/(NT*TS); im=Image.open('out/far0.png'); D=ImageDraw.Draw(im)
for X,hw,k in P('farroads'): D.line([(float((a-X0)*sc),float(W-(b-Y0)*sc)) for a,b in X],fill=(255,20,0),width=max(1,round(hw*2*sc)) if k<5 else 1)
im=np.asarray(im.resize((4096,4096),Image.BOX)).astype(np.float32)
Image.fromarray(im.astype(np.uint8)).save('web/tex/city.webp',quality=82,method=4)
# places index and the borough map
d,a=load('division_area',['names','subtype','class']); dn=nm(a['names']); B=['Manhattan','The Bronx','Brooklyn','Queens','Staten Island']; box=shapely.box(X0,Y0,X0+NT*TS,Y0+NT*TS)
w,wa=load('water',['subtype']); w=w[np.isin(wa['subtype'].astype(str),['ocean','river','lake','water','canal'])]; w=w[(shapely.get_type_id(w)%3==0)&(shapely.area(w)>40000)]; W_=shapely.union_all(shapely.simplify(shapely.make_valid(w),8))
def path(G,tol=25,mn=20000):
    r=[]
    for p in shapely.get_parts(shapely.simplify(G,tol)):
        if p.geom_type=='Polygon' and p.area>mn: r.append([int(v) for c in np.asarray(p.exterior.coords)[:,:2] for v in c])
    return r
mp={}; bg=[]
for n in B: q=shapely.union_all(d[(dn==n)&(a['subtype']=='locality')]); bg.append(q); mp[n.replace('The ','')]=path(shapely.difference(q,W_))
mp['']=path(shapely.difference(box,shapely.union_all([W_]+bg)),40,100000)
v,va=load('division',['names','subtype']); vn=nm(va['names']); nb=[]
for g,n,s in zip(v,vn,va['subtype']):
    if s in('neighborhood','macrohood','microhood','locality') and n:
        b=next((i+1 for i,q in enumerate(bg) if q.contains(g)),0)
        if box.contains(g) and n not in('New York',): nb.append([n,round(g.x),round(g.y),b])
lm=[[n,round(x),round(y),round(h),b] for n,x,y,h,b in P('lm')]
c={'origin':[X0,Y0],'tile':TS,'tiles':NT,'pack':PT,'packs':idx,'files':where,'map':mp,'hoods':nb,'landmarks':lm}
open('web/data/city.json','w').write(json.dumps(c,ensure_ascii=False,separators=(',',':')))
print('packs',len(idx),'MB',tot/1e6,'lights',len(o)); 
