# ground heights on a 25 m grid, tied to real shorelines, packed small enough for a phone
from common import *; import math,time
from scipy import ndimage as N
from PIL import Image,ImageDraw
t0=time.time(); d=np.load('raw/dem.npz'); A=d['A']; ox,oy,Z=int(d['x0']),int(d['y0']),int(d['z'])
A=np.where(A<-4,-4,A); A=N.uniform_filter(A,3)       # about 22 m across: one grid cell
G=25.; M=int(NT*TS/G)+1; inv=Transformer.from_crs(T.target_crs,4326,always_xy=True)
xs=X0+np.arange(M)*G; ys=Y0+np.arange(M)*G; X,Y=np.meshgrid(xs,ys)
lo,la=inv.transform(X.ravel(),Y.ravel())
fx=((np.asarray(lo)+180)/360*2**Z-ox)*256-.5; fy=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*2**Z-oy)*256-.5
H=N.map_coordinates(A,[fy,fx],order=1,mode='nearest').reshape(M,M); print('resampled',M,round(time.time()-t0))
# tidal water is a flat sheet at zero; land climbs from it, as steeply as the cliffs need
w,wa=load('water',['subtype','class']); print(sorted(set(map(str,wa['subtype'])))[:20])
S=5.; W=int(NT*TS/S); im=Image.new('1',(W,W)); D=ImageDraw.Draw(im)
def draw(g,v):
    for p in shapely.get_parts(g):
        if p.geom_type!='Polygon': continue
        D.polygon([((x-X0)/S,(y-Y0)/S) for x,y in np.asarray(p.exterior.coords)[:,:2]],fill=v)
        for r in p.interiors: D.polygon([((x-X0)/S,(y-Y0)/S) for x,y in np.asarray(r.coords)[:,:2]],fill=0)
big=np.argsort(-shapely.area(w))
for i in big: 
    if shapely.area(w[i])>300: draw(w[i],1)
wet=np.array(im); lab,n=ndi=N.label(wet)
# a water body is tidal if it is big and low
hs=H[np.clip((np.arange(W)*S/G+.5).astype(int),0,M-1)][:,np.clip((np.arange(W)*S/G+.5).astype(int),0,M-1)]
sz=np.bincount(lab.ravel(),minlength=n+1); med=N.median(hs[::3,::3],lab[::3,::3],np.arange(n+1)); med=np.nan_to_num(med)
tidal=(med<2.2)&(sz*S*S>20000); tidal[0]=False; sea=tidal[lab]; print('water bodies',n,'tidal',tidal.sum())
dist=N.distance_transform_edt(~sea)*S; k=np.arange(M)*G/S; ds=N.map_coordinates(dist,np.meshgrid(k,k,indexing='ij'),order=1,mode='nearest')
H=np.minimum(np.maximum(H,0),np.maximum(0,ds-27)*1.1)
# ponds and lakes: level with their own shore, never a slope
for i in np.flatnonzero(~tidal&(sz*S*S>1200)):
    if i==0: continue
objs=N.find_objects(lab)
c=0
for i,o in enumerate(objs,1):
    if o is None or tidal[i] or sz[i]*S*S<1200: continue
    m=lab[o]==i; j0,i0=o[0].start*S/G,o[1].start*S/G; j1,i1=o[0].stop*S/G,o[1].stop*S/G
    a,b=int(math.floor(j0))-1,int(math.ceil(j1))+2; e,f=int(math.floor(i0))-1,int(math.ceil(i1))+2; a=max(a,0);e=max(e,0)
    mm=np.zeros((o[0].stop-o[0].start+int(2*G/S)*2,)*1+(o[1].stop-o[1].start+int(2*G/S)*2,),bool); q=int(2*G/S); mm[q:-q,q:-q]=m; mm=N.binary_dilation(mm,iterations=int(G/S)+1)
    sub=H[a:b,e:f]; jj,ii=np.mgrid[a:a+sub.shape[0],e:e+sub.shape[1]]
    r=(jj*G/S-o[0].start+q).astype(int); t=(ii*G/S-o[1].start+q).astype(int); ok=(r>=0)&(t>=0)&(r<mm.shape[0])&(t<mm.shape[1]); hit=np.zeros_like(ok); hit[ok]=mm[r[ok],t[ok]]
    if hit.any(): v=np.percentile(sub[hit],20); sub[hit]=v; c+=1
print('lakes levelled',c,round(time.time()-t0))
H=np.round(H*16)/16; H=np.where(H>=128,np.round(H*8)/8,H).astype(np.float32); np.save('out/height.npy',H)
# pack: 2D prediction, zigzag varints, runs of zeros
q=np.round(H*16).astype(np.int32); p=q.copy(); p[1:,1:]-=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]; p[0,1:]-=q[0,:-1]; p[1:,0]-=q[:-1,0]
v=((p<<1)^(p>>31)).ravel(); b=bytearray(); nz=np.flatnonzero(v); last=-1
for i in nz.tolist():
    run=i-last-1; x=int(v[i])
    # a zero byte starts a run and its length follows; other values are stored as varints
    if run==1: b.append(0); b.append(1)
    elif run>1: b.append(0); vi(b,run)
    vi(b,x); last=i
if last<len(v)-1: b.append(0); vi(b,len(v)-1-last)
open('out/height.bin','wb').write(bytes(np.array([M],np.uint16).tobytes())+bytes(b)); print('height.bin MB',len(b)/1e6,'max',H.max(),'zero',(H==0).mean().round(2),round(time.time()-t0))
