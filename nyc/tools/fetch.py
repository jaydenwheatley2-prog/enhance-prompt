import sys,os,time,re,requests,io,concurrent.futures as cf
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
B="https://overturemaps-us-west-2.s3.amazonaws.com/"; R="release/2026-12-16.0/"
X0,Y0,X1,Y1=-74.28,40.48,-73.68,40.93
S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=64,max_retries=5))
def ls(p):
    out=[];tok=None
    while 1:
        q={'list-type':'2','prefix':p}
        if tok:q['continuation-token']=tok
        t=S.get(B,params=q).text
        out+=[(k,int(s)) for k,s in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>',t,re.S)]
        m=re.search(r'<NextContinuationToken>(.*?)<',t)
        if not m:return out
        tok=m[1]
class F(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0; s.tail=None
    def readable(s):return True
    def seekable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p={0:o,1:s.p+o,2:s.n+o}[w];return s.p
    def get(s,a,b):
        for i in range(6):
            try:
                r=S.get(B+s.k,headers={'Range':f'bytes={a}-{b-1}'},timeout=120)
                if r.status_code==206 and len(r.content)==b-a:return r.content
            except Exception as e: err=e
            time.sleep(1+i)
        raise IOError(s.k)
    def read(s,n=-1):
        if n is None or n<0:n=s.n-s.p
        a=s.p;b=min(s.n,a+n)
        if b<=a:return b''
        T=max(0,s.n-(1<<20))
        if a>=T:
            if s.tail is None:s.tail=s.get(T,s.n)
            d=s.tail[a-T:b-T]
        else:d=s.get(a,b)
        s.p=b;return d
    def readinto(s,b):
        d=s.read(len(b));b[:len(d)]=d;return len(d)
def one(a):
    k,n,cols=a
    f=pq.ParquetFile(F(k,n),pre_buffer=True);md=f.metadata
    ix={md.schema.column(i).path:i for i in range(md.num_columns)}
    rg=[]
    for g in range(md.num_row_groups):
        G=md.row_group(g);st=lambda c:G.column(ix['bbox.'+c]).statistics
        if st('xmin').min<=X1 and st('xmax').max>=X0 and st('ymin').min<=Y1 and st('ymax').max>=Y0: rg.append(g)
    if not rg:return None
    c=[x for x in cols if x in f.schema_arrow.names]
    t=f.read_row_groups(rg,columns=c+['bbox']);b=t['bbox'].combine_chunks()
    if isinstance(b,pa.ChunkedArray): b=pa.concat_arrays(b.chunks)
    g=lambda n:pc.struct_field(b,n)
    m=pc.and_(pc.and_(pc.less_equal(g('xmin'),X1),pc.greater_equal(g('xmax'),X0)),pc.and_(pc.less_equal(g('ymin'),Y1),pc.greater_equal(g('ymax'),Y0)))
    t=t.filter(m); return t if t.num_rows else None
JOBS={
'building':('buildings','id geometry names subtype class height num_floors min_height roof_shape roof_height roof_direction facade_color facade_material roof_color has_parts is_underground'),
'building_part':('buildings','id geometry building_id names height num_floors min_height roof_shape roof_height roof_direction facade_color facade_material roof_color is_underground'),
'segment':('transportation','id geometry names subtype class subclass road_flags rail_flags width_rules level_rules road_surface speed_limits access_restrictions'),
'water':('base','id geometry names subtype class'),
'land':('base','id geometry names subtype class'),
'land_use':('base','id geometry names subtype class'),
'infrastructure':('base','id geometry names subtype class height'),
'division_area':('divisions','id geometry names subtype class region country admin_level'),
'place':('places','id geometry names categories taxonomy basic_category confidence operating_status'),
'division':('divisions','id geometry names subtype class population'),
}
for t in sys.argv[1:] or JOBS:
    th,c=JOBS[t];t0=time.time();fs=[x for x in ls(f'{R}theme={th}/type={t}/') if x[0].endswith('.parquet')]
    with cf.ThreadPoolExecutor(24) as ex: r=[x for x in ex.map(one,[(k,n,c.split()) for k,n in fs]) if x is not None]
    T=pa.concat_tables(r,promote_options='permissive');pq.write_table(T,f'raw/{t}.parquet')
    print(t,len(fs),T.num_rows,round(time.time()-t0),'s',flush=True)
