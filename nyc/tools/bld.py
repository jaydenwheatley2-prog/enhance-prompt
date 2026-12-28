# buildings + building parts -> per-tile records, skyline LOD
from common import *; import pickle,time,sys
t0=time.time()
g,a=load('building',['id','subtype','class','height','num_floors','min_height','roof_shape','roof_height','roof_direction','facade_color','facade_material','has_parts','is_underground','names'])
p,b=load('building_part',['building_id','height','num_floors','min_height','roof_shape','roof_height','roof_direction','facade_color','facade_material','is_underground'])
f=lambda v:np.array([np.nan if x is None else float(x) for x in v])
isn=lambda v:np.array([x is True for x in v])
N,M=len(g),len(p)
area=shapely.area(g); H=f(a['height']); F=f(a['num_floors']); PH=f(b['height']); PF=f(b['num_floors'])
ix={k:i for i,(k,hp) in enumerate(zip(a['id'],a['has_parts'])) if hp}
par=np.array([ix.get(k,-1) for k in b['building_id']]); pa_=shapely.area(p)
cov=np.zeros(N); ok=par>=0; np.add.at(cov,par[ok],pa_[ok])
pmh=np.nan_to_num(f(b['min_height'])); gcov=np.zeros(N); lo=ok&(pmh<3); np.add.at(gcov,par[lo],pa_[lo]); base=np.full(N,np.inf); hi=ok&(pmh>=3); np.minimum.at(base,par[hi],pmh[hi])
drop=isn(a['is_underground'])|(area<12)|((cov/np.maximum(area,1))>.5)
H=np.where(np.isnan(H),F*3.4,H); PH=np.where(np.isnan(PH),PF*3.4,PH); PH=np.where(np.isnan(PH)&ok,H[par],PH)
rng=np.random.default_rng(7); cl=a['class'].astype(object)
isc=lambda *k:np.isin(np.array([str(x) for x in cl]),k)
garage=isc('garage','garages','shed','carport','roof','hut')
H=np.where(np.isnan(H),np.where(garage,3,np.where(area<260,6.5+rng.random(N)*3,8+rng.random(N)*5)),H); PH=np.where(np.isnan(PH),12,PH)
H=np.maximum(H,2.4)
nb=(cov/np.maximum(area,1)>.5)&(gcov/np.maximum(area,1)<=.5)&np.isfinite(base)   # parts only describe the upper floors: keep the outline as their base
PH0=H.copy(); H[nb]=np.minimum(H[nb],base[nb]); drop[nb&~isn(a['is_underground'])&(area>=12)]=False; print('outlines kept as bases',nb.sum())
# borough
d,da=load('division_area',['names','subtype','class']); dn=nm(da['names']); bor=np.zeros(N,int); ct=shapely.get_coordinates(shapely.centroid(g))
for i,n in enumerate(['Manhattan','The Bronx','Brooklyn','Queens','Staten Island']):
    q=shapely.union_all(d[(dn==n)&(da['subtype']=='locality')]); shapely.prepare(q); bor[shapely.contains_xy(q,ct[:,0],ct[:,1])]=i+1
# shops from real places
pl,pa=load('place',['basic_category','confidence','operating_status','names'])
K='restaurant casual_eatery fast_food_restaurant bar coffee_shop cafe fashion_and_apparel_store food_and_beverage_store electronics_store pharmacy_and_drug_store convenience_store flowers_and_gifts_store personal_care_and_beauty_store specialty_store shopping laundry_service bank_or_credit_union gym hardware_home_and_garden_store personal_or_beauty_service hotel bakery grocery_store deli theater movie_theater music_venue department_store'.split()
kc={k:i for i,k in enumerate(K)}; cat=np.array([kc.get(x,-1) for x in pa['basic_category']]); conf=f(pa['confidence']); pn=nm(pa['names'])
op=np.array([x in(None,'open') for x in pa['operating_status']])
s=np.where((cat>=0)&(conf>.72)&op)[0]
tr=shapely.STRtree(g); q=tr.query_nearest(pl[s],max_distance=9,all_matches=False)
shop=np.zeros(N,bool); shop[q[1]]=True; shop&=(area>45)
sg={}
for i,bi in zip(s[q[0]],q[1]):
    x,y=pl[i].x,pl[i].y; tx,ty=tile(x,y); n=(pn[i] or '')[:26].strip()
    if 0<=tx<NT and 0<=ty<NT and n: sg.setdefault((int(ty)*NT+int(tx)),[]).append((x-X0-tx*TS,y-Y0-ty*TS,int(cat[i]),n))
S={}
for k,v in sg.items():
    seen=set(); o=bytearray(); c=0
    for x,y,ca,n in v:
        z=(int(x//5),int(y//5))
        if z in seen: continue
        seen.add(z); u=n.encode()[:40]
        while True:
            try: u.decode(); break
            except UnicodeDecodeError: u=u[:-1]
        o+=int(x/Q).to_bytes(2,'little')+int(y/Q).to_bytes(2,'little')+bytes([ca,len(u)])+u; c+=1
    h=bytearray(); vi(h,c); S[k]=bytes(h+o)
pickle.dump(S,open('out/signs.pkl','wb')); print('signs',sum(map(len,S.values())),shop.sum(),round(time.time()-t0),flush=True)
# styles
mat=np.array([str(x) for x in a['facade_material']]); r=rng.random(N)
st=np.full(N,6)
det=isc('house','detached','semidetached_house','bungalow','cabin'); low=H<13; small=area<240
urb=np.isin(bor,[1,2,3])
st[(H>=13)]=2
st[(H>=13)&(H<40)&(bor==1)&(r<.35)]=1; st[(H>=40)&(H<95)]=np.where(r<.42,1,np.where(r<.72,2,np.where(r<.85,6,0)))[(H>=40)&(H<95)]
st[H>=95]=np.where(r<.52,0,np.where(r<.85,1,6))[H>=95]
st[low]=np.where(area>900,5,3)[low]; house=low&small&(det|~urb|((bor!=1)&(H<9)&(area<130)))
st[house]=4; st[isc('industrial','warehouse','hangar','manufacture')]=5; st[garage]=7
st[isc('church','cathedral','museum','library','university','government','train_station','synagogue','temple','courthouse')]=9
st[(mat=='glass')]=0; st[(mat=='stone')]=1; st[(mat=='brick')&~low]=2
pst=np.where(ok,st[par],6); pst=np.where(PH>150,np.where(ok&(st[par]==4),0,pst),pst)
pm=np.array([str(x) for x in b['facade_material']]); pst[pm=='glass']=0; pst[pm=='stone']=1; pst[pm=='brick']=2; pst[pm=='metal']=8
names=nm(a['names']); 
ov={'Empire State Building':1,'Chrysler Building':1,'One World Trade Center':0,'Woolworth Building':1,'30 Hudson Yards':0,'One Vanderbilt':0,'432 Park Avenue':6,'Central Park Tower':0,'Bank of America Tower':0,'United Nations Secretariat Building':0,'Seagram Building':0,'Rockefeller Center':1,'30 Rockefeller Plaza':1,'Citigroup Center':6,'MetLife Building':6,'270 Park Avenue':0,'Flatiron Building':1,'Steinway Tower':0}
for i in np.where(names!=None)[0]:
    if names[i] in ov: st[i]=ov[names[i]]
po=np.array([ov.get(names[k],-1) if k>=0 else -1 for k in par]); pst=np.where(po>=0,po,pst)
chry=np.array([k>=0 and names[k]=='Chrysler Building' for k in par]); pst[chry&(PH>210)]=8
# geometry simplification; houses become clean rectangles so they can take pitched roofs
keep=np.where(~drop)[0]
hs=keep[(st[keep]==4)|(st[keep]==7)]; ob=shapely.oriented_envelope(g[hs]); sq=area[hs]/np.maximum(shapely.area(ob),1)>.78; g[hs[sq]]=ob[sq]
rs=np.setdiff1d(keep,hs[sq]); g[rs]=shapely.simplify(g[rs],.45)
print('geom',len(keep),round(time.time()-t0),flush=True)
R={None:0,'flat':0,'pyramidal':1,'dome':2,'onion':2,'skillion':3,'gabled':4,'hipped':4,'half_hipped':4,'gambrel':4,'mansard':4,'round':5,'saltbox':4}
def col(v):
    if v is None or not str(v).startswith('#') or len(v)!=7: return None
    r_,g_,b_=[int(v[i:i+2],16) for i in(1,3,5)]; return (r_>>3)<<11|(g_>>2)<<5|b_>>3
out={}; sky={}; cnt=0
def plot(G):
    # floor level for a whole building, so all its parts share one: the higher part of the plot, as on the page
    q=np.concatenate([np.asarray(P.exterior.coords)[:,:2] for P in (G.geoms if G.geom_type=='MultiPolygon' else [G])]); h=ground(q[:,0],q[:,1]); return float(h.min()+(h.max()-h.min())*.6)
def rec(gm,h,mh,sty,shp,rh,rd,fc,sh,part,seed,gr=None):
    global cnt
    for P in (gm.geoms if gm.geom_type=='MultiPolygon' else [gm]):
        if P.geom_type!='Polygon' or P.is_empty: continue
        rings=[np.asarray(P.exterior.coords)[:-1,:2]]
        if P.area>500: rings+=[np.asarray(q.coords)[:-1,:2] for q in P.interiors if shapely.Polygon(q).area>40]
        e=rings[0]
        if len(e)<3: continue
        if ((e[:,0]*np.roll(e[:,1],-1)-np.roll(e[:,0],-1)*e[:,1]).sum())<0: rings[0]=e[::-1]
        for k in range(1,len(rings)):
            e=rings[k]
            if ((e[:,0]*np.roll(e[:,1],-1)-np.roll(e[:,0],-1)*e[:,1]).sum())>0: rings[k]=e[::-1]
        c=rings[0].mean(0); tx,ty=int((c[0]-X0)//TS),int((c[1]-Y0)//TS)
        if not(0<=tx<NT and 0<=ty<NT): continue
        o=bytearray(); fl=(mh>0)|(shp>0)<<1|(fc is not None)<<2|(len(rings)>1)<<3|part<<4|bool(sh)<<5|(gr is not None)<<6
        o.append(int(fl)); o.append(int(sty)|(seed&15)<<4); vi(o,max(1,int(round(h*2))))
        if mh>0: vi(o,int(round(mh*2)))
        if shp>0: o.append(shp); vi(o,int(round(rh*2))); o.append(int(rd/360*256)&255)
        if fc is not None: o+=fc.to_bytes(2,'little')
        if gr is not None: o+=int(round(max(gr,0)*16)).to_bytes(2,'little')
        if len(rings)>1: vi(o,len(rings))
        px=py=0
        for e in rings:
            z=np.round((e-[X0+tx*TS,Y0+ty*TS])/Q).astype(int)
            z=z[np.any(z!=np.roll(z,1,0),1)]
            if len(z)<3: z=np.round((e-[X0+tx*TS,Y0+ty*TS])/Q).astype(int)
            vi(o,len(z))
            for x,y in z.tolist(): zz(o,x-px); zz(o,y-py); px,py=x,y
        k=ty*NT+tx; l=out.setdefault(k,[0,bytearray()]); l[0]+=1; l[1]+=o; cnt+=1
        if h>=34 and not(P.area<60 and h<120): l=sky.setdefault(k,[0,bytearray()]); l[0]+=1; l[1]+=o
RH=f(a['roof_height']);RD=np.nan_to_num(f(a['roof_direction']));MH=np.nan_to_num(f(a['min_height']))
rsh=np.array([R.get(x,0) for x in a['roof_shape']]); fc=[col(x) for x in a['facade_color']]
sd=rng.integers(0,16,N)
kids=set(par[par>=0].tolist())
for i in keep.tolist():
    if rsh[i]==0 and st[i]==4 and shapely.get_num_coordinates(g[i])==5: sp,rh=4,min(3.2,H[i]*.35)
    else: sp=int(rsh[i]); rh=RH[i] if RH[i]==RH[i] else min(H[i]*.3,6)
    rec(g[i],H[i],min(MH[i],H[i]-.5),st[i],sp,min(rh,H[i]-MH[i]),RD[i],fc[i],shop[i],0,int(sd[i]),plot(g[i]) if i in kids else None)
print('bld',cnt,round(time.time()-t0),flush=True)
RH=f(b['roof_height']);RD=np.nan_to_num(f(b['roof_direction']));MH=np.nan_to_num(f(b['min_height'])); ug=isn(b['is_underground'])
# a raised part with nothing below it and nothing beside it to hang from is a gap in the map data: run it down to whatever is there
live=np.where(~ug&(pa_>=1)&(PH>MH))[0]; sol=np.r_[g[keep],p[live]]; sh_=np.r_[H[keep],PH[live]]; sm=np.r_[np.zeros(len(keep)),MH[live]]; T_=shapely.STRtree(sol)
up=live[MH[live]>2]; q=T_.query(p[up],predicate='dwithin',distance=.6); low_=sm[q[1]]<MH[up][q[0]]-.1; q=q[:,low_]
ia=shapely.area(shapely.intersection(shapely.make_valid(p[up][q[0]]),shapely.make_valid(sol[q[1]]))); top=sh_[q[1]]; m0=MH[up][q[0]]; pau=pa_[up][q[0]]
sup=np.zeros(len(up)); np.add.at(sup,q[0],np.where(top>=m0-1.5,ia,0)); side=np.zeros(len(up),bool); side[q[0][(ia<.05*pau)&(top>m0+1)]]=True
und=np.zeros(len(up)); np.maximum.at(und,q[0],np.where((ia>.3*pau)&(top<m0),top,0)); fl_=(sup<.08*pa_[up])&~side
MH[up[fl_]]=und[fl_]; print('raised parts',len(up),'hanging from a neighbour',int(((sup<.08*pa_[up])&side).sum()),'extended down',int(fl_.sum()),flush=True)
for i in range(M):
    if ug[i] or pa_[i]<1 or PH[i]<=MH[i]: continue
    sp=R.get(b['roof_shape'][i],0); rh=RH[i] if RH[i]==RH[i] else min((PH[i]-MH[i])*.4,8)
    rec(shapely.simplify(p[i],.15),PH[i],MH[i],int(pst[i]),sp,min(rh,PH[i]-MH[i]),RD[i],col(b['facade_color'][i]),ok[i] and shop[par[i]] and MH[i]<1,1,int(par[i])&15,plot(g[par[i]]) if ok[i] else plot(p[i]))
def fin(D):
    r={}
    for k,(c,o) in D.items(): h=bytearray(); vi(h,c); r[k]=bytes(h+o)
    return r
pickle.dump(fin(out),open('out/bld.pkl','wb')); pickle.dump(fin(sky),open('out/sky.pkl','wb'))
s=np.where((st==4)&(rng.random(N)<.16)|(rng.random(N)<.05))[0]; np.save('out/hlight.npy',np.c_[ct[s],np.full(len(s),4)])
# named landmarks for search
i=np.where((names!=None)&((H>150)|((area>6000)&(bor==1))))[0]; i=i[np.argsort(-H[i])][:500]
pickle.dump([(names[k],float(ct[k,0]),float(ct[k,1]),float(H[k]),int(bor[k])) for k in i],open('out/lm.pkl','wb'))
print('done',cnt,'bytes',sum(len(v[1]) for v in out.values()),'sky',sum(v[0] for v in sky.values()),sum(len(v[1]) for v in sky.values()),round(time.time()-t0))
