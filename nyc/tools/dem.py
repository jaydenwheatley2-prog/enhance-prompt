# real ground heights: download USGS-based terrain tiles once, then resample to our grid
from common import *; import io,requests,concurrent.futures as cf,math,time
from PIL import Image
t0=time.time(); Z=14; U='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'
lon0,lat0,lon1,lat1=-74.30,40.46,-73.66,40.95
fx=lambda lo:(lo+180)/360*2**Z; fy=lambda la:(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*2**Z
x0,x1=int(fx(lon0)),int(fx(lon1)); y0,y1=int(fy(lat1)),int(fy(lat0)); S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=4))
def get(p):
    r=S.get(U%(Z,*p),timeout=30); r.raise_for_status(); a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32)
    return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
A=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
with cf.ThreadPoolExecutor(24) as ex:
    for (x,y),a in ex.map(get,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): A[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
np.savez('raw/dem.npz',A=A,x0=x0,y0=y0,z=Z); print(A.shape,'min',A.min(),'max',A.max(),round(time.time()-t0),'s')
