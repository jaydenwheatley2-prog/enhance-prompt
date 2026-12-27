from common import *; import pickle,time,heapq,math,collections
t0=time.time()
g,a=load('segment',['subtype','class','subclass','road_flags','rail_flags','level_rules','names','access_restrictions'])
print('load',round(time.time()-t0),flush=True)
CL={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'unclassified':6,'living_street':6,'unknown':7,'service':7,'pedestrian':8,'footway':9,'path':9,'steps':9,'track':9,'bridleway':9,'cycleway':10}
def rng_at(rules,key,u):
    r=[]
    for x in rules or []:
        b=x.get('between')
        if b is None or (b[0] or 0)<=u<=(1 if b[1] is None else b[1]): r.append(x[key])
    return r
pcs=[]
for i in range(len(g)):
    s,c,sc=a['subtype'][i],a['class'][i],a['subclass'][i]
    if s=='water' or sc=='sidewalk' : continue
    if s=='road': k=11 if sc=='crosswalk' else CL.get(c,7)
    else: k=12
    G=g[i]
    if G is None or G.geom_type!='LineString': continue
    fl=a['road_flags' if s=='road' else 'rail_flags'][i]; lv=a['level_rules'][i]
    cuts={0.,1.}
    for x in (fl or [])+(lv or []):
        for q in x['between'] or []: 
            if q is not None: cuts.add(q)
    cuts=sorted(cuts); 
    ow=0
    for x in a['access_restrictions'][i] or []:
        w=x.get('when') or {}
        if x['access_type']=='denied' and w.get('heading') and not w.get('mode') and not w.get('using') and not w.get('vehicle') : ow=1 if w['heading']=='backward' else 2
    n=(a['names'][i] or {}).get('primary')
    from shapely.ops import substring
    for u,v in zip(cuts,cuts[1:]):
        m=(u+v)/2; fs=set(sum([z or [] for z in rng_at(fl,'values',m)],[])); l=rng_at(lv,'value',m); l=l[-1] if l else 0
        br='is_bridge' in fs
        if 'is_tunnel' in fs or (l<0 and not br) or fs&{'is_abandoned','is_disused','is_under_construction','is_indoor'}: continue
        if k==12 and c=='subway' and not br and l<=0 and 'is_covered' in fs: continue
        G_=G if len(cuts)==2 else substring(G,u,v,normalized=True)
        if G_.geom_type!='LineString' or G_.length<1: continue
        pcs.append((np.round(np.asarray(G_.coords)[:,:2]*10).astype(np.int64),k,br,max(l,1) if br else 0,n,ow,('is_link' in fs) or sc=='link',sc))
print('pieces',len(pcs),round(time.time()-t0),flush=True)
key=lambda p:(p[:,0]+400000)*1000000+(p[:,1]+400000)
# intersections among drivable streets
inc=collections.Counter()
for p in pcs:
    if p[1]<=6:
        k=key(p[0]).tolist(); inc[k[0]]+=1; inc[k[-1]]+=1
        for z in k[1:-1]: inc[z]+=2
E=[]
for p in pcs:
    P=p[0]; k=key(P).tolist(); st=0
    if p[1]<=7:
        d=0
        for j in range(1,len(k)):
            d+=math.hypot(*(P[j]-P[j-1]))/10
            if j==len(k)-1 or inc.get(k[j],0)>=3 or d>420: E.append((P[st:j+1],)+p[1:]); st=j; d=0
    else: E.append(p)
print('edges',len(E),round(time.time()-t0),flush=True)
# densify bridges so ramps and arches are smooth
def dens(P,s):
    o=[P[0]]
    for q in P[1:]:
        d=math.hypot(*(q-o[-1]))/10; n=max(1,math.ceil(d/s)); b=o[-1]
        o+=[np.round(b+(q-b)*(j/n)).astype(np.int64) for j in range(1,n)]+[q]
    return np.array(o)
# major crossings: towers from surveyed footprints, deck and approach grade from published figures
BR=[('brooklyn',(140,-303),(477,-654),41,.032),('manhattan',(719,-131),(892,-542),41,.032),('williamsburg',(2127,488),(2580,306),41,.03),('queensboro',(3451,5428),(4190,5005),40,.034),
('rfk',(6293,7557),(6082,7921),44,.03),('hellgate',(6467,8175),(6701,7943),41,.011),('whitestone',(14521,9921),(14212,10550),45,.035),('throgsneck',(17413,10320),(17418,9771),46,.035),
('verrazzano',(-3247,-11257),(-4443,-11763),69,.04),('gwb',(3476,15866),(4508,15600),65,.035),('bayonne',(-11950,-7302),(-12112,-7813),66,.045),('goethals',(-16804,-8180),(-16580,-8337),42,.04),
('outerbridge',(-20907,-20534),(-21135,-20550),44,.04),('henryhudson',(6676,18735),(6481,18564),43,.03),('kosciuszko',(5918,2060),(6030,1870),30,.035),('marine',(9680,-15080),(9762,-15224),17,.02)]
hb=collections.defaultdict(float); edges=[]; adj=collections.defaultdict(list)
need=[]
# decks are solved in real heights: a street over a cutting stays level with its banks, one over level ground is lifted
from scipy import ndimage as nd_
Hg=np.load('out/height.npy'); disc=np.hypot(*np.mgrid[-2:3,-2:3])<2.3; HD=nd_.maximum_filter(Hg,footprint=disc); HC=nd_.maximum_filter(HD-Hg,footprint=disc)
def samp(A,X): return nd_.map_coordinates(A,[(X[:,1]-Y0)/25,(X[:,0]-X0)/25],order=1,mode='nearest')
for e in E:
    P=e[0]; 
    if e[2]: P=dens(P,22)
    edges.append((P,)+e[1:])
for ei,(P,k,br,l,n,ow,ln,sc) in enumerate(edges):
    K=key(P).tolist(); 
    if br:
        base=l*(7.2 if k==12 else 5.8)
        X=P/10.; d=(X[-1]-X[0]); dl=math.hypot(*d)+1e-6; hh=samp(HD,X)+np.maximum(0,base-samp(HC,X))
        for nme,A,B,Hh,sl in BR:
            A=np.array(A,float);B=np.array(B,float); ax=B-A; L=math.hypot(*ax); ax/=L
            r=X-A; t=r@ax; pd=np.abs(r@np.array([-ax[1],ax[0]])); out_=np.maximum(np.maximum(-t,t-L),0)
            m=(pd<36+out_*.22)&(out_<2600)
            if m.any() and abs(d@ax)/dl>.8:
                arch=1.5*(1-((t/L-.5)*2)**2).clip(0); hh=np.where(m,np.maximum(hh,Hh+arch-out_*sl),hh)
        for q,h in zip(K,hh): hb[q]=max(hb.get(q,-9),h)
        # short street overpasses touch down at their ends
        LL=sum(math.hypot(*(X[j+1]-X[j])) for j in range(len(X)-1))
    for j in range(len(K)-1): 
        d=math.hypot(*(P[j+1]-P[j]))/10; adj[K[j]].append((K[j+1],d,k)); adj[K[j+1]].append((K[j],d,k))
SL={0:.05,1:.06,2:.075,3:.08,4:.09,5:.1,6:.1,7:.1,8:.1,9:.16,10:.12,11:.2,12:.03}
KP=np.unique(np.concatenate([np.asarray(e[0]) for e in edges]),axis=0); GH=dict(zip(key(KP).tolist(),ground(KP[:,0]/10.,KP[:,1]/10.).tolist()))
pq_=[(-h,q) for q,h in hb.items()]; heapq.heapify(pq_); Z=dict(hb)
while pq_:
    h,q=heapq.heappop(pq_); h=-h
    if h<Z.get(q,-9)-1e-6: continue
    for w,d,k in adj[q]:
        x=h-SL[k]*d
        if x>GH[w]+.25 and x>Z.get(w,-9)+1e-3: Z[w]=x; heapq.heappush(pq_,(-x,w))
print('elev',len(Z),round(time.time()-t0),flush=True)
# edges touching ramps need densifying as well: linear between vertices is right for a constant grade
# street widths: distance from the centreline to the nearest real building face
bg,ba=load('building',['is_underground']); 
mid=[];mi=[]
for ei,e in enumerate(edges):
    if 1<=e[1]<=6 and not e[2] and not e[6]:
        P=e[0]/10.; 
        for f in(.3,.5,.7):
            s=f*(len(P)-1); j=min(int(s),len(P)-2); mid.append(P[j]+(P[j+1]-P[j])*(s-j)); mi.append(ei)
mid=np.array(mid); mi=np.array(mi)
tr=shapely.STRtree(bg); q,ds=tr.query_nearest(shapely.points(mid),max_distance=24,return_distance=True,all_matches=False)
D=np.full(len(mid),24.); D[q[0]]=ds; W={}
D=np.sort(D.reshape(-1,3),1)[:,1]; W=dict(zip(mi[::3].tolist(),D.tolist()))
print('width',round(time.time()-t0),flush=True)
MX={1:(14,7.5,.68),2:(15.2,6.5,.66),3:(14.5,5.6,.64),4:(12,4.8,.6),5:(9.2,3.7,.565),6:(9.2,3.5,.56)}
FX={0:7.4,7:2.7,8:4,9:1.2,10:1.5,11:1.6,12:1.6}
out={}; lights=[]; rngr=np.random.default_rng(3); SP={0:52,1:52,2:46,3:50,4:56,5:75,6:80}
strs=collections.defaultdict(dict); tot=0
def emit(P,z,k,fl,hw,sw,n,ta,tb):
    global tot
    c=P[len(P)//2]/10. if len(P)>2 else (P[0]+P[-1])/20.; tx,ty=int((c[0]-X0)//TS),int((c[1]-Y0)//TS)
    if not(0<=tx<NT and 0<=ty<NT): return
    t=ty*NT+tx; o=out.setdefault(t,[0,bytearray()]); b=o[1]; o[0]+=1; tot+=1
    hz=z is not None; hn=n is not None and k<=8
    b+=bytes([k|(hz<<4)|(hn<<5),fl,min(255,int(hw*10)),min(255,int(sw*10)),min(255,int(ta*4)),min(255,int(tb*4))])
    if hn: d=strs[t]; vi(b,d.setdefault(n,len(d)))
    e=np.round((P/10.-[X0+tx*TS,Y0+ty*TS])/Q).astype(int).tolist(); vi(b,len(e)); px=py=0
    for x,y in e: zz(b,x-px); zz(b,y-py); px,py=x,y
    if hz: 
        for h in z: b.append(min(255,int(round(h*3))))
nodeW=collections.defaultdict(float); info=[]
for ei,(P,k,br,l,n,ow,ln,sc) in enumerate(edges):
    sw=0
    if k in MX:
        m=MX[k]; w=min(W.get(ei,m[0]),m[0]); hw=max(m[1],w*m[2]); sw=max(w,hw+1.6)
        if ow and k<=3: hw=min(hw,9.6)
        if ln or (br and k<=3): hw=(3.8 if ln else 7.4 if ow else 8.8); sw=0
        if br and not ln: sw=0
    else:
        hw=FX[k]; 
        if k==0 and ln: hw=3.9
        if sc=='driveway': hw=1.6
        if sc=='alley': hw=1.9
    info.append((hw,sw))
    if k<=6:
        K=key(P).tolist()
        for q in(K[0],K[-1]): nodeW[q]=max(nodeW[q],hw)
for ei,(P,k,br,l,n,ow,ln,sc) in enumerate(edges):
    hw,sw=info[ei]; K=key(P).tolist(); g0=[GH[q] for q in K]; za_=[max(Z.get(q,-9),h) for q,h in zip(K,g0)]; z=[a-b for a,b in zip(za_,g0)]; 
    if max(z)<.3: z=None
    elif not br: 
        P2=dens(P,18); 
        if len(P2)>len(P):
            cu=np.r_[0,np.cumsum(np.hypot(*np.diff(P.astype(float),axis=0).T))]; c2=np.r_[0,np.cumsum(np.hypot(*np.diff(P2.astype(float),axis=0).T))]
            s=SL[k]; za,zb=za_[0],za_[-1]; g2=ground(P2[:,0]/10.,P2[:,1]/10.); zi=np.interp(c2*(cu[-1]/max(c2[-1],1)),cu,za_); T_=c2/10; Lm=T_[-1]
            if len(P)==2: zi=np.maximum(za-s*T_,zb-s*(Lm-T_))
            z=np.maximum(zi-g2,0).tolist(); P=P2
    ta=nodeW[K[0]]+3.2 if k<=6 and inc.get(K[0],0)>=3 else 0; tb=nodeW[K[-1]]+3.2 if k<=6 and inc.get(K[-1],0)>=3 else 0
    if ln: ta=min(ta,6); tb=min(tb,6)
    fl=ow|(br<<2)|(ln<<3)|((ta>0)<<4)|((tb>0)<<5)
    emit(P,z,k,fl,hw,sw,n,ta,tb)
    if k<=6:
        X=P/10.; cu=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; s=SP[k]*(.5+rngr.random()*.3); side=1
        while s<cu[-1]:
            j=min(np.searchsorted(cu,s)-1,len(X)-2); f=(s-cu[j])/max(cu[j+1]-cu[j],1e-6); p=X[j]+(X[j+1]-X[j])*f; d=X[j+1]-X[j]; d/=max(np.hypot(*d),1e-6)
            zz_=(z[j]+(z[j+1]-z[j])*f) if z else 0
            lights.append((p[0]-d[1]*side*hw,p[1]+d[0]*side*hw,zz_+8.5,0 if k<=1 else (1 if rngr.random()<.7 else 2))); side=-side; s+=SP[k]
# runways and taxiways
ig,ia=load('infrastructure',['class']); 
for c,k,hw in(('taxiway',14,11),('taxilane',14,8),('runway',13,24)):
    for L in ig[ia['class']==c]:
        if L is not None and L.geom_type=='LineString':
            P=np.round(np.asarray(L.coords)[:,:2]*10).astype(np.int64)
            if k==13:
                D_=dens(P,60).astype(float)/10
                d=D_[-1]-D_[0]; d/=np.hypot(*d); nn=np.array([-d[1],d[0]])
                for q in D_:
                    for u in(-24,24): lights.append((q[0]+nn[0]*u,q[1]+nn[1]*u,.6,3))
            emit(P,None,k,0,hw,0,None,0,0)
r={}
for t,(c,b) in out.items():
    h=bytearray(); S=strs.get(t,{}); vi(h,len(S))
    for s in S: u=s.encode()[:80].decode('utf8','ignore').encode(); vi(h,len(u)); h+=u
    vi(h,c); r[t]=bytes(h+b)
pickle.dump(r,open('out/roads.pkl','wb')); np.save('out/lights.npy',np.array(lights,np.float32))
# paint streets into the city-wide raster input
pickle.dump([(e[0]/10.,info[i][0],e[1]) for i,e in enumerate(edges) if e[1]<=6],open('out/farroads.pkl','wb'))
print('emit',tot,'bytes',sum(map(len,r.values())),'lights',len(lights),'maxz',max(Z.values()),round(time.time()-t0))
