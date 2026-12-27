# land use, water, piers -> per-tile clipped polygons
from common import *; import pickle,time
t0=time.time(); L=[]  # (order kind) geometries
def add(g,m,k,buf=0):
    q=g[m]; ty=shapely.get_type_id(q); q=q[(ty==3)|(ty==6)]; L.append((k,q))
g,a=load('land_use',['subtype','class']); s,c=a['subtype'],a['class']; I=lambda v,*k:np.isin(np.array([str(x) for x in v]),k)
add(g,I(s,'park','golf','cemetery','protected')|I(c,'grass','garden','recreation_ground','meadow','rough','fairway','allotments','grave_yard','flowerbed'),1)
rail=g[I(c,'railway')]
G,A=load('land',['subtype','class'])
add(G,I(A['subtype'],'forest','shrub'),2); add(G,I(A['subtype'],'wetland','grass'),1); add(G,I(A['subtype'],'sand'),3); add(g,I(c,'bunker'),3)
add(g,I(c,'pitch','green','tee'),4); add(g,I(c,'track','playground'),5); add(g,I(s,'pedestrian'),6)
i,ia=load('infrastructure',['subtype','class']); add(i,I(ia['class'],'parking','apron','bus_station'),7)
w,wa=load('water',['subtype','class'])
add(w,~I(wa['subtype'],'human_made','physical')&~I(wa['class'],'wastewater','fairway'),8); add(w,I(wa['class'],'reflecting_pool'),8)
add(i,I(ia['class'],'pier','quay','boardwalk'),9)
tm={}
from shapely import STRtree
bx=np.array([shapely.box(X0+tx*TS,Y0+ty*TS,X0+tx*TS+TS,Y0+ty*TS+TS) for ty in range(NT) for tx in range(NT)],dtype=object)
bt=STRtree(bx); out={}
for k,q in L:
    q=shapely.make_valid(shapely.simplify(q,.5)); v=shapely.area(q)>(20 if k in(4,5,6,9) else 60); q=q[v]
    if k==8: 
        big=shapely.area(q)>2e6; parts=[]
    ii,tt=bt.query(q,predicate='intersects')
    inside=shapely.contains(q[ii],bx[tt]) if len(ii)<4e5 else np.zeros(len(ii),bool)
    cl=np.where(inside,bx[tt],shapely.intersection(q[ii],bx[tt],grid_size=Q)) 
    for z,t in zip(cl,tt.tolist()):
        for P in shapely.get_parts(shapely.get_parts([z])):
            if P.geom_type!='Polygon' or P.area<8: continue
            o=out.setdefault(t,[0,bytearray(),0.]); o[0]+=1; b=o[1]; b.append(k); rs=[P.exterior]+[r for r in P.interiors if shapely.Polygon(r).area>15]; vi(b,len(rs)); px=py=0
            if k in(1,2): o[2]+=P.area
            tx,ty=t%NT,t//NT
            for r in rs:
                e=np.round((np.asarray(r.coords)[:-1,:2]-[X0+tx*TS,Y0+ty*TS])/Q).astype(int).tolist(); vi(b,len(e))
                for x,y in e: zz(b,x-px); zz(b,y-py); px,py=x,y
    print(k,len(q),round(time.time()-t0),flush=True)
r={}
for t,(n,b,_) in out.items(): h=bytearray(); vi(h,n); r[t]=bytes(h+b)
pickle.dump(r,open('out/poly.pkl','wb')); print('bytes',sum(map(len,r.values())))
# city-wide raster: R asphalt/paved, G built, B vegetation; black = water
from PIL import Image,ImageDraw
W=8192; sc=W/(NT*TS); im=Image.new('RGB',(W,W),(70,60,60)); D=ImageDraw.Draw(im)
C={1:(20,10,200),2:(0,0,255),3:(130,110,40),4:(30,10,170),5:(150,60,20),6:(200,60,0),7:(230,0,0),8:(0,0,0),9:(150,90,0)}
for k,q in L:
    q=q[shapely.area(q)>250]
    for P in shapely.get_parts(q):
        D.polygon([(float((x-X0)*sc),float(W-(y-Y0)*sc)) for x,y in np.asarray(P.exterior.coords)[:,:2]],fill=C[k])
        if k==8:
            for h in P.interiors: D.polygon([(float((x-X0)*sc),float(W-(y-Y0)*sc)) for x,y in np.asarray(h.coords)[:,:2]],fill=(90,70,40))
im.save('out/far0.png'); print('done',round(time.time()-t0))
