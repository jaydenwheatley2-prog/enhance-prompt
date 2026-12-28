# real street furniture, trees, parked-car bays
from common import *; import pickle
g,a=load('infrastructure',['class']); c=a['class']; t,b=load('land',['class']); out={}
K={'street_lamp':1,'traffic_signals':2,'fire_hydrant':3,'bench':4,'bus_stop':5,'subway_station':6,'waste_basket':7,'power_pole':8,'utility_pole':8,'post_box':9,'lighting':10}
def put(pts,k,ex=None):
    xy=shapely.get_coordinates(shapely.centroid(pts)); tx,ty=tile(xy[:,0],xy[:,1])
    for i,(x,y,u,v) in enumerate(zip(xy[:,0].tolist(),xy[:,1].tolist(),tx.tolist(),ty.tolist())):
        if not(0<=u<NT and 0<=v<NT): continue
        qx,qy=int((x-X0-u*TS)/TS*4095),int((y-Y0-v*TS)/TS*4095); o=out.setdefault(v*NT+u,{}).setdefault(k,bytearray())
        o+=bytes([qx&255,qx>>8|(qy&15)<<4,qy>>4]); 
        if ex is not None:o.append(ex[i])
for n,k in K.items(): put(g[c==n],k)
put(t[b['class']=='tree'],0)
p=g[c=='parking_space']; p=p[shapely.get_type_id(p)==3]; ob=shapely.oriented_envelope(p); ob_=np.array([np.asarray(o.exterior.coords)[:3] if o.geom_type=='Polygon' else np.zeros((3,2)) for o in ob])
e1,e2=ob_[:,1]-ob_[:,0],ob_[:,2]-ob_[:,1]; l=np.where((np.hypot(*e1.T)>np.hypot(*e2.T))[:,None],e1,e2); an=(np.arctan2(l[:,1],l[:,0])%np.pi/np.pi*255).astype(int)
put(p,11,an.tolist())
r={}
for t_,d in out.items():
    o=bytearray([len(d)])
    for k,v in d.items(): o.append(k); vi(o,len(v)//(4 if k==11 else 3)); o+=v
    r[t_]=bytes(o)
pickle.dump(r,open('out/props.pkl','wb')); print(sum(map(len,r.values())),len(r))
