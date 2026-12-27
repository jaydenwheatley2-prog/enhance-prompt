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
