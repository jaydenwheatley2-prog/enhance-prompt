# procedural, seamless PBR layers: albedo + (normal.xy, roughness)
import numpy as np; from PIL import Image
S=512; rg=np.random.default_rng(11); y,x=np.mgrid[0:S,0:S]
fy,fx=np.meshgrid(np.fft.fftfreq(S)*S,np.fft.fftfreq(S)*S,indexing='ij'); fr=np.hypot(fx,fy)+1e-6
def noise(lo,hi,p=1.):
    a=np.where((fr>=lo)&(fr<=hi),fr**-p,0)*np.exp(2j*np.pi*rg.random((S,S))); n=np.fft.ifft2(a).real; return (n-n.mean())/n.std()
def sm(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def grid(w,h,off,j):   # brick/ashlar layout: id, distance to joint (px)
    r=(y//h).astype(int); xx=(x+(r%2)*off)%S; c=(xx//w).astype(int); d=np.minimum.reduce([xx%w,w-1-xx%w,(y%h)*1.,h-1-y%h]); return r*97+c*13,d
def perid(i,s=1.): t=rg.random(20000); return (t[i%20000]-.5)*2*s
def blur(h,s): return np.fft.ifft2(np.fft.fft2(h)*np.exp(-(fr*s/S)**2*20)).real
L=[]
def out(alb,h,ro,k=2.):
    h=blur(h,.7); dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=1/np.sqrt(dx*dx+dy*dy+1)
    L.append((np.clip(alb,0,1),np.dstack([-dx*n*.5+.5,dy*n*.5+.5,np.clip(ro,0,1)])))
G=lambda v,c=(1,1,1):np.dstack([v*k for k in c])
n1,n2,n3,n4=noise(1,6),noise(4,40,.8),noise(30,200,.5),noise(2,14,1.2)
# 0 brick 1.6m: 8 x 24 courses, sooty with lime mortar
i,d=grid(64,64/3,32,2); r_=(y//(64/3)).astype(int); i=r_*97+(((x+(r_%2)*32)%S)//64)*13; yy=y%(64/3); xx=(x+(r_%2)*32)%64; d=np.minimum.reduce([xx,63-xx,yy,64/3-1-yy]); m=sm(.6,2.4,d)
t=.72+perid(i,.17)+n3*.045+n4*.05; hue=perid(i*7+3,.03); b=np.dstack([t*(1+hue),t*(1-.2*hue),t*(1-hue)]); mo=.62+n3*.05
out(b*m[...,None]+G(mo,(1,.98,.94))*(1-m[...,None]),m*3+n3*.28+perid(i*3,.5)*m,.86-.1*m+n2*.03)
# 1 limestone ashlar 3.2m
i,d=grid(256,128,128,2); m=sm(.5,3,d); t=.8+perid(i,.06)+n4*.045+n3*.022-np.clip(n1,0,3)*.025
out(G(t*(.7+.3*m),(1,.97,.91)),m*3+n3*.25+n2*.2,.78+n2*.03)
# 2 board-marked concrete
t=.68+n4*.055+n3*.03+n1*.03; pit=sm(1.7,2.4,noise(20,90,.3)); pd=sm(0,2.5,np.minimum(x%256,255-x%256)*1.); out(G(t*(1-.35*pit)*(.82+.18*pd),(1,.99,.965)),-pit*2.2+n3*.2+pd*1.4,.82+n2*.05)
# 3 asphalt: aggregate, tar patches, cracks
ag=noise(60,250,.1); cr=np.abs(noise(2,9,1.1)); cr=1-sm(.0,.035,cr); cr*=sm(-.2,.6,noise(1,3)); pa=sm(.5,.7,noise(1,4,1))
t=.30+ag*.045+n4*.022-pa*.055; out(G(t*(1-.55*cr),(1,1,1.03)),ag*.55-cr*3,.86-pa*.14+ag*.03,1.6)
# 4 sidewalk flags 3m: 2x2 slabs
d=np.minimum.reduce([x%256,255-x%256,y%256,255-y%256]).astype(float); m=sm(1,4,d); i=(y//256)*7+(x//256)*3; gum=sm(2.55,2.75,noise(8,30,.4))
t=.66+perid(i,.045)+n4*.04+n3*.03-gum*.2; out(G(t*(.55+.45*m),(1,.985,.955)),m*3.2+n3*.3,.84+n2*.04-gum*.2)
# 5 grass
bl=noise(40,220,.4); bl=np.maximum(bl,np.roll(bl,3,0)); cl=noise(3,18,.8); t=.42+bl*.085+cl*.05
out(np.dstack([t*(.74+cl*.04),t*(.92),t*.45]),bl*1.3+cl*.6,.93+0*t,1.6)
# 6 roof membrane and gravel
s_=sm(0,2,np.minimum(y%170,169-y%170)*1.); t=.5+n4*.07+n3*.05-np.clip(n1,0,2)*.04; out(G(t*(.7+.3*s_),(1,.99,.97)),n3*.45+s_*1.2,.9-.12*sm(.4,1,n1))
# 7 clapboard siding 1.6m, 8 boards
v=(y%64)/64; t=.84+n4*.03+perid((y//64).astype(int),.02); out(G(t*(1-.5*sm(.93,1,v))*(1-.12*v),(1,1,.99)),(v)*7+n3*.1,.6+n2*.04,1.4)
# 8 asphalt shingles
r=(y//32).astype(int); xx=(x+(r%2)*32+(r*17)%64)%S; i=r*97+(xx//64)*13; v=(y%32)/32; m=sm(0,2,np.minimum(xx%64,63-xx%64)*1.); t=.5+perid(i,.13)+ag*.05; out(G(t*(.6+.4*m)*(.75+.25*sm(0,.2,v)),(1,.98,.95)),v*3*m+ag*.4,.93+0*t)
# 9 painted riveted steel
d=np.minimum.reduce([x%128,127-x%128,y%128,127-y%128]).astype(float); rv=np.hypot((x%32)-16,((y+0)%128)-8); rv=1-sm(3,5,rv); ru=sm(.8,1.8,n1+n2*.6)
b=G(.66+n4*.03+0*x); ruc=np.dstack([.42+n3*.05,.24+n3*.03,.14+n3*.02]); out(b*(1-ru[...,None]*.8)+ruc*ru[...,None]*.8,sm(0,3,d)*2+rv*2.5+ru*n3*.4,.5+ru*.35)
# 10 sand and bare earth
t=.72+n3*.04+n4*.05; out(G(t,(1,.88,.7)),noise(6,40,.6)*1.1+n3*.3,.95+0*t)
A=np.concatenate([a for a,_ in L]);N=np.concatenate([n for _,n in L]); f=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
f(A).save('web/tex/albedo.jpg',quality=88,subsampling=0); f(N).save('web/tex/normal.jpg',quality=90,subsampling=0)
sh=np.concatenate([np.concatenate([a,n],0) for a,n in L],1)[::3,::3]; f(sh).save('out/texsheet.png'); print(A.shape)
