import numpy as np, pyarrow.parquet as pq, shapely
from pyproj import Transformer
T=Transformer.from_crs(4326,'+proj=tmerc +lat_0=40.71 +lon_0=-74.0 +k=1 +x_0=0 +y_0=0 +ellps=GRS80 +units=m',always_xy=True)
X0,Y0=-22500.,-25500.; TS=500.; NT=102; PT=6; NP=17; Q=0.2
def proj(g): return shapely.transform(g,lambda c:np.stack(T.transform(c[:,0],c[:,1]),1))
def load(f,cols):
    t=pq.read_table(f'raw/{f}.parquet',columns=['geometry']+[c for c in cols if c!='geometry'])
    g=proj(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)))
    return g,{c:np.array(t[c].to_pylist()+[None],dtype=object)[:-1] for c in cols}
def nm(a): return np.array([(n or {}).get('primary') for n in a]+[None],dtype=object)[:-1]
def tile(x,y): return np.floor((x-X0)/TS).astype(int),np.floor((y-Y0)/TS).astype(int)
def vi(b,v):
    while v>127: b.append(v&127|128); v>>=7
    b.append(v)
def zz(b,v): vi(b,(v<<1)^(v>>63))
_H=None
def ground(x,y):
    # height of the 25 m terrain surface, split into the same triangles the renderer draws
    global _H
    if _H is None: _H=np.load('out/height.npy')
    fx=np.clip((np.asarray(x,float)-X0)/25,0,_H.shape[1]-1.001); fy=np.clip((np.asarray(y,float)-Y0)/25,0,_H.shape[0]-1.001)
    i=fx.astype(int); j=fy.astype(int); u=fx-i; v=fy-j; a,b,c,d=_H[j,i],_H[j,i+1],_H[j+1,i],_H[j+1,i+1]
    return np.where(u>=v,a+(b-a)*u+(d-b)*v,a+(c-a)*v+(d-c)*u)
