// GLSL for the whole renderer. Every surface shares one lighting model so night, rain and fog stay consistent.
export const COMMON = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform float uTime, uWet, uNight, uRefl, uLit;
uniform vec3 uSkyT, uSkyH, uSunDir, uSunC, uAmbS, uAmbG, uLMc, uCloud;
uniform sampler2D tLM, tNoise;
uniform sampler2DArray tAlb, tNrm;
uniform vec3 cameraPosition;
uniform sampler2D tHt;
float GH=0.; // ground height under this fragment, in the same frame as the position passed to lit()
// smooth ground height at a world position, for lighting and fog
float hgt(vec2 xz){
  return texture(tHt,(vec2(xz.x+22500.,25500.-xz.y)/25.+.5)/2041.).r;
}
// exact ground height: the same triangles the land mesh and Terrain.at() use
float hgtExact(vec2 xz){
  vec2 g=clamp(vec2(xz.x+22500.,25500.-xz.y)/25.,0.,2039.99),f=fract(g);
  ivec2 i=ivec2(g);
  float a=texelFetch(tHt,i,0).r,d=texelFetch(tHt,i+1,0).r,b=texelFetch(tHt,i+ivec2(1,0),0).r,c=texelFetch(tHt,i+ivec2(0,1),0).r;
  return f.x>=f.y?a+(b-a)*f.x+(d-b)*f.y:a+(c-a)*f.y+(d-c)*f.x;
}
vec3 hillNormal(vec2 xz){
  return normalize(vec3(hgt(xz-vec2(9.,0.))-hgt(xz+vec2(9.,0.)),18.,hgt(xz-vec2(0.,9.))-hgt(xz+vec2(0.,9.))));
}
// floodlight colours, picked by a material's style number
vec3 flood(int k){
  return k==1?vec3(.8,.92,1.):k==2?vec3(1.,.72,.3):k==3?vec3(1.,.16,.12):k==4?vec3(.2,1.,.45):k==5?vec3(.25,.45,1.):k==6?vec3(.7,.3,1.):vec3(1.,.86,.62);
}
float h11(float p){
  p=fract(p*.1031);
  p*=p+33.33;
  p*=p+p;
  return fract(p);
}
float h21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec2 h22(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy);
}
float sat(float x){
  return clamp(x,0.,1.);
}
float fbm(vec2 p){
  return texture(tNoise,p).r*.55+texture(tNoise,p*2.13+.31).g*.28+texture(tNoise,p*4.7+.77).b*.17;
}
vec3 sky(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uSkyH,uSkyT,pow(h,.42));
  vec2 q=d.xz/(h+.12)*.055+uTime*.0012;
  float cl=smoothstep(.36,.68,fbm(q));
  c=mix(c,uCloud*(.55+.7*fbm(q*1.7+.4)),cl*smoothstep(.0,.25,h)*.75);
  float s=max(dot(d,uSunDir),0.);
  return c+uSunC*(pow(s,6.)*.10+pow(s,60.)*.25);
}
vec3 lightmap(vec2 xz){
  vec2 u=(xz-uLMc.xy)/uLMc.z;
  vec2 e=1.-smoothstep(.42,.5,abs(u));
  return texture(tLM,vec2(u.x+.5,.5-u.y)).rgb*e.x*e.y;
}
// what a facade mirrors: sky above, a dim skyline and street glow below
vec3 env(vec3 r){
  float a=atan(r.z,r.x+1e-5)*2.6, sil=.10+.30*texture(tNoise,vec2(a*.11,.3)).r*step(.35,texture(tNoise,vec2(floor(a*7.)/7.*.09,.6)).g+.1);
  vec3 low=mix(uAmbG*1.6,uSkyH*.55,sat(r.y*2.+.4));
  return mix(low,sky(vec3(r.x,abs(r.y),r.z)),smoothstep(sil-.02,sil+.05,r.y));
}
vec3 lit(vec3 alb,vec3 N,vec3 V,float ro,float me,vec3 wp,float ao){
  float nv=clamp(dot(N,V),.02,1.);
  vec3 lm=lightmap(wp.xz)*exp(-max(wp.y-GH-1.5,0.)*.115);
  vec3 up=lightmap(wp.xz+N.xz*7.)*(exp(-max(wp.y-GH,0.)*.045)*.30)*(1.-abs(N.y));
  vec3 dif=mix(uAmbG,uAmbS,N.y*.5+.5)*ao+uSunC*max(dot(N,uSunDir),0.)+lm*(.55+.45*max(-N.y*.3+.7,0.))+up;
  vec3 f0=mix(vec3(.04),alb,me), F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
  vec3 H=normalize(V+uSunDir);
  float a2=max(ro*ro*ro*ro,.0005), nh=max(dot(N,H),0.), dd=nh*nh*(a2-1.)+1.;
  vec3 sp=env(reflect(-V,N))*F*ao*(1.-ro*.55)+uSunC*F*min(a2/(3.14*dd*dd),20.)*max(dot(N,uSunDir),0.)*.25;
  return alb*(1.-me)*dif+sp+lm*F*(1.-ro)*.8;
}
vec3 nrm(float layer,vec2 uv,vec3 T,vec3 B,vec3 N,out float ro){
  vec3 n=texture(tNrm,vec3(uv,layer)).xyz;
  ro=n.z;
  n.xy=n.xy*2.-1.;
  return normalize(N+T*n.x*.9+B*n.y*.9);
}
float bar(float x,float c,float hw,float w){
  return sat((hw-abs(x-c))/max(w,1e-4)+.5);
}
// painted lane lines, stop bars and continental crosswalks. x white, y yellow
vec2 paint(float al,float ac,float te,float hw,float lanes,float oneway,vec2 ends,float w){
  vec2 r=vec2(0.);
  if(hw<3.2) return r;
  float d=min(ends.x>.5?al:1e3,ends.y>.5?te:1e3);
  w=max(w,.012);
  if(d>-3.3&&d<.0){
    float z=bar(d,-1.65,1.35,w)*bar(fract(ac/1.15),.5,.27,w/1.15)*step(abs(ac),hw-.35);
    return vec2(z,0.);
  }
  if(d<.0) return r;
  float stop=((oneway>.5||(al<te?ac>0.:ac<0.))?1.:0.)*bar(d,1.6,.24,w)*step(abs(ac),hw-.3);
  r.x=stop;
  if(d<2.) return r;
  float lw=oneway>.5?2.*hw/lanes:hw/lanes, dash=bar(fract(al/9.),.5,.17,w/9.);
  if(oneway>.5){
    float k=(ac+hw)/lw,q=fract(k+.5)-.5;
    if(k>.5&&k<lanes-.5) r.x+=bar(q*lw,0.,.07,w)*dash;
    if(lanes>2.5){
      r.x+=bar(abs(ac),hw-.35,.06,w)*.8;
    }
  }
  else {
    r.y+=bar(abs(ac),.17,.06,w)*step(4.4,hw);
    float k=abs(ac)/lw,q=fract(k+.5)-.5;
    if(k>.5&&k<lanes-.5) r.x+=bar(q*lw,0.,.07,w)*dash;
  }
  return min(r,1.);
}
`;

const SOLID_IO = /* glsl */ `
vec3 P;
vec3 N;
vec3 T;
vec3 B;
`;

export const solidVert = /* glsl */ `
in vec4 aP,aU,aN,aC,aS;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
#ifdef SKYLINE
uniform sampler2D tMask;
uniform vec2 uPack;
#endif
out vec3 vW,vN;
out float vU;
flat out vec4 vC;
flat out vec3 vLBT;
flat out vec3 vKSF;
flat out float vG;
out float vAc;
void main(){
  vG=aP.w*.1*modelMatrix[1][1];
  vec4 w=modelMatrix*vec4(aP.xyz*.1,1.);
  w.y+=vG;
  vW=w.xyz;
  vN=aN.xyz;
  vC=aC;
  vU=aU.x*.05;
  vLBT=vec3(aU.y*.05,aU.zw*.1);
  vAc=aU.y*.05;
  vKSF=vec3(floor(aN.w*127.+.5),aS.xy);
  gl_Position=projectionMatrix*viewMatrix*w;
#ifdef SKYLINE
  if(texelFetch(tMask,ivec2(uPack+aS.zw+.5),0).r>.5) gl_Position=vec4(2.,2.,2.,1.);
#endif
}
`;

export const solidFrag = /* glsl */ `
in vec3 vW,vN;
in float vU,vAc;
flat in vec4 vC;
flat in vec3 vLBT;
flat in vec3 vKSF;
flat in float vG;
out vec4 o;
${SOLID_IO}
vec3 warm(float h){
  return h<.62?mix(vec3(1.,.62,.28),vec3(1.,.78,.5),h*1.6):h<.975?vec3(.86,.93,1.):mix(vec3(.5,.66,1.),vec3(1.,.5,.6),step(.99,h));
}
// a furnished room behind the glass: floor, ceiling light, back wall, all found with one ray/box test
vec3 room(vec2 f,vec3 rd,float h,vec3 lc){
  vec3 p=vec3(f-.5,0.),t3=(mix(vec3(-.5),vec3(.5,.5,1.),step(0.,rd))-p)/(rd+sign(rd)*1e-4+1e-5);
  float t=min(min(abs(t3.x),abs(t3.y)),abs(t3.z));
  vec3 q=p+rd*t;
  vec3 c=mix(vec3(.62,.55,.46),vec3(.42,.5,.56),step(.5,h));
  if(q.y>.485) c=vec3(.8)+3.*step(max(abs(q.x),abs(q.z-.45)),.14);
  else if(q.y<-.485) c*=.45;
  else if(q.z>.97){
    c*=.9;
    float fx=floor(q.x*5.+h*9.);
    c*=.55+.6*step(.35,h21(vec2(fx,h*77.)))*step(-.2,q.y)+.25;
  } else c*=.7;
  float furn=step(q.y,-.18+.22*h11(floor(q.x*4.+h*31.)))*step(.5,q.z);
  return c*(1.-.6*furn)*lc;
}
vec3 shopRoom(vec2 f,vec3 rd,float h,vec3 lc,float cel){
  vec3 q;
  float w=cel,z=5.;
  vec2 m=vec2((f.x-.5)*w,(f.y-.13)*4.3);
  vec3 d=vec3(rd.x*w,rd.y*4.3,rd.z*7.);
  d/=max(d.z,.05);
  vec3 c=vec3(0.);
  vec2 b=m+d.xy*z;
  float hall=step(abs(b.x),w*.62);
  if(b.y<0.){
    float t=-m.y/min(d.y,-1e-3);
    vec2 g=vec2(m.x+d.x*t,t);
    c=mix(vec3(.30,.24,.19),vec3(.42),step(.5,h))*(.75+.25*step(.5,fract(g.x*.8))*step(.5,fract(g.y*.8)))*(.5+.5/(1.+t*.3));
  }
  else if(b.y>3.1){
    float t=(3.1-m.y)/max(d.y,1e-3);
    vec2 g=vec2(m.x+d.x*t,t);
    c=vec3(.5)+2.6*step(abs(fract(g.y*.55)-.5),.07)*step(abs(fract(g.x*.35+.5)-.5),.38);
  }
  else {
    vec2 s=vec2(b.x*7.+h*7.,b.y*2.3),k=floor(s),e=fract(s);
    float it=h21(k+h*31.),gp=h21(vec2(floor(k.x/5.),k.y)+h*17.);
    vec3 cc=.5+.5*cos(6.283*(vec3(0.,.33,.67)+gp*2.+it*.12));
    float bay=step(.06,abs(fract(b.x*.55+h)-.5)*2.);
    c=mix(vec3(.17,.13,.10),mix(cc*cc,vec3(.5,.42,.33),.5)*(.30+.35*it),step(.10,e.x)*step(e.y,.42+.42*gp+.1*it)*step(b.y,2.35)*bay);
    c+=vec3(.16,.13,.10)*step(.9,e.y)+vec3(.20)*step(2.45,b.y);
    c=mix(c,vec3(.42,.36,.3),step(h,.3)*step(1.15,b.y));
  }
  // counters, racks and shoppers in front
  vec2 r=m+d.xy*2.6;
  float cu=floor(r.x/1.15+h*5.),cf=(fract(r.x/1.15+h*5.)-.5)*1.15,hc=h21(vec2(cu,h*53.));
  if(hc<.42&&r.y<.95&&r.y>0.&&abs(cf)<.5) c=mix(vec3(.34,.25,.17),.5+.5*cos(6.283*(vec3(0.,.3,.6)+hc*9.)),.14)*(.28+.45*step(.84,r.y)+.12*step(.5,fract(cf*4.)));
  else if(hc>.80){
    float body=(1.-smoothstep(.22,.27,abs(cf)+max(0.,r.y-1.25)*.9))*step(r.y,1.46)*step(0.,r.y),head=1.-smoothstep(.115,.14,length(vec2(cf,r.y-1.6)));
    c=mix(c,(.10+.25*vec3(hc*4.-3.2,.35,1.-hc))*.5,max(body,head));
  }
  return c*lc;
}
void main(){
  int kind=int(vKSF.x+.5),st=int(vKSF.y+.5),fl=int(vKSF.z+.5);
  // P is measured from the ground floor of this building, so facades are laid out the same on any hill
  P=vec3(vW.x,vW.y-vG,vW.z);
  GH=hgt(vW.xz)-vG;
  N=dot(vN,vN)<.05?normalize(cross(dFdx(vW),dFdy(vW))+vec3(0.,1e-6,0.)):normalize(vN);
  vec3 V=normalize(cameraPosition-vW);
  float dist=length(cameraPosition-vW);
  if(kind!=4&&dot(N,V)<0.&&!gl_FrontFacing) N=-N;
  float seed=vC.a*255.,len=vLBT.x;
  vec3 tint=pow(vC.rgb,vec3(2.2));
  T=abs(N.y)>.98?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N));
  B=cross(N,T);
  vec3 alb=tint,em=vec3(0.),n=N;
  float ro=.8,me=0.,ao=1.,lay=-1.,sc=3.;
  vec2 uv=vec2(dot(P,T),dot(P,B));
  vec2 g0=vec2(vU,P.y),fwm=fwidth(g0);
  bool near=uRefl<.5&&dist<420.;
  if(kind==0){
    float cw=2.6,ch=3.;
    vec2 wf=vec2(.5);
    lay=0.;
    sc=1.6;
    if(st==0){
      cw=1.55;
      ch=3.95;
      wf=vec2(.93,.8);
      lay=9.;
      sc=4.;
    } else if(st==1){
      cw=2.35;
      ch=3.75;
      wf=vec2(.5,.6);
      lay=1.;
      sc=3.2;
    } else if(st==2){
      cw=2.7;
      ch=3.02;
      wf=vec2(.5,.52);
    }
    else if(st==3){
      cw=2.05;
      ch=3.35;
      wf=vec2(.48,.58);
    } else if(st==4){
      cw=2.9;
      ch=2.9;
      wf=vec2(.34,.46);
      lay=7.;
    } else if(st==5){
      cw=4.2;
      ch=4.7;
      wf=vec2(.68,.46);
    } else if(st==6){
      cw=3.1;
      ch=3.6;
      wf=vec2(.84,.52);
      lay=2.;
      sc=3.;
    }
    else if(st==7){
      cw=1e4;
      lay=vC.a<.5?0.:2.;
    } else if(st==8){
      cw=2.4;
      ch=4.;
      wf=vec2(.3,.7);
      lay=9.;
    } else {
      cw=4.4;
      ch=6.4;
      wf=vec2(.34,.6);
      lay=1.;
      sc=3.2;
    }
    uv=g0;
    bool ground=vLBT.y<.5&&P.y<4.3, shop=(fl&1)==1&&ground;
    if(near){
      vec3 t=texture(tAlb,vec3(uv/sc,lay)).rgb;
      float r;
      n=nrm(lay,uv/sc,T,vec3(0.,1.,0.),N,r);
      ro=r;
      alb=tint*(lay==9.?mix(vec3(.75),t,.4):t*1.35);
    } else alb=tint*.78;
    alb*=.82+.18*sat(P.y*.12)+.10*(texture(tNoise,vec2(vU*.013+seed*.17,P.y*.006)).r-.5)*2.;
    ao=.55+.45*sat((P.y-vLBT.y)*.09+.25);
    float cnt=max(1.,floor((shop?len/5.5:len/cw)+.5)),cel=len/cnt;
    bool wn=len>1.3&&cw<1e3&&cel>.9;
    if(shop){
      ch=4.3;
      wf=vec2(.86,.6);
    }
    float topc=vLBT.z-P.y;
    if(wn&&st!=0&&topc<.9&&!shop) wn=false;
    if(wn){
      vec2 g=vec2(vU/cel,P.y/ch),id=floor(g),f=fract(g),fw=fwm/vec2(cel,ch)+1e-4;
      float c0=st==0?.5:.53;
      if(shop) c0=.43;
      float hs=h21(id+vec2(seed*3.1,seed*7.7)),hv=h21(id.yx*1.7+seed);
      if(st==4&&hs>.68) wf=vec2(0.);
      if(st==1&&vLBT.z>60.) wf.y=.66;
      float lod=sat(max(fw.x,fw.y)*2.2-.55),win=bar(f.x,.5,wf.x*.5,fw.x)*bar(f.y,c0,wf.y*.5,fw.y);
      win=mix(win,wf.x*wf.y,lod);
      float vt=dot(V,T),vn=max(dot(V,N),.08),dep=st==0?.05:shop?.35:.2;
      vec2 f2=f-vec2(vt/cel,V.y/ch)*dep/vn;
      float in2=win*(uRefl>.5||dist>180.?1.:step(abs(f2.x-.5),wf.x*.5)*step(abs(f2.y-c0),wf.y*.5));
      in2=mix(in2,win,lod);
      // lit windows: offices light by the floor, homes one by one, fewer after midnight
      float off=(st==0||st==6||(st==1&&vLBT.z>45.))?1.:0.,fr=uLit*(off>.5?.50*smoothstep(.2,.8,h21(vec2(id.y,seed*5.)))*(.45+.8*h11(seed*2.7))+.05:.36),on=step(shop?hv*.8:hs,shop?uNight*.92+.35:fr);
      float grp=exp2(floor(log2(max(max(fw.x,fw.y)*1.4,1.))));
      float hg=h21(floor(g/grp)*1.37+seed*2.9),onf=mix(on,fr*.45+.95*smoothstep(1.-fr*.75,1.,hg),lod);
      float tv=off>.5?h11(seed*1.3)*.78+hv*.2:hv*.93;
      vec3 lc=warm(shop?h11(hv*91.+seed)*.95:tv)*(shop?1.5:.35+.95*h11(hs*77.));
      vec3 R=reflect(-V,normalize(N+(vec3(h22(id+seed)-.5,0.).xzy)*.012));
      float F=.05+.95*pow(1.-sat(dot(N,V)),5.);
      if(st==0) F=max(F,.2);
      vec3 gl=mix(vec3(.012,.018,.022),tint*.10,st==0?.8:.2)*(uAmbS+uSunC*.3)+env(R)*F*(st==0?1.25:1.);
      vec3 inside=vec3(0.);
      if(on>.01||lod>.0){
        if(near&&dist<130.&&lod<.6){
          vec3 rd=vec3(-vt/cel,-V.y/ch,vn/(shop?7.:4.5));
          inside=shop?shopRoom(f2,rd,hv,lc,cel)*1.15:room(f2,rd,hv,lc)*.95;
          float bl=h11(hs*31.);
          if(!shop&&bl<.55&&f2.y>c0+wf.y*(.5-bl*1.4)) inside=lc*.55*(.85+.15*sin(f2.y*ch*60.));
        }
        else inside=lc*(shop?.62:.62+.5*sat(dist/900.));
      }
      vec3 pane=gl+inside*onf*(shop?1.1:1.45);
      if(near&&dist<140.){
        float fx=min(abs(f2.x-.5+wf.x*.5),abs(f2.x-.5-wf.x*.5))*cel,fy=min(abs(f2.y-c0+wf.y*.5),abs(f2.y-c0-wf.y*.5))*ch,mid=(st==1||st==2||st==3||st==4)?abs(f2.y-c0)*ch:st==5?min(abs(fract(f2.x*4.)-.5)*cel*.25,abs(fract(f2.y*4.)-.5)*ch*.25):shop?abs(fract(f2.x*2.)-.5)*cel*.5:1.;
        float fr_=1.-smoothstep(.035,.035+fwm.x+.012,min(min(fx,fy),mid));
        vec3 fc=lit(st==4||(st==3&&vC.a>.5)?vec3(.55):vec3(.05,.052,.055),N,V,.45,0.,P,ao);
        pane=mix(pane,fc,fr_);
      }
      // stone sills and lintels
      if(st>=1&&st<=3&&!shop){
        float sl=bar(f.x,.5,wf.x*.58,fw.x)*(bar(f.y,c0-wf.y*.5-.035,.03,fw.y)+bar(f.y,c0+wf.y*.5+.045,.045,fw.y));
        alb=mix(alb,vec3(.42,.39,.34),sat(sl)*(1.-lod)*.75);
      }
      if(shop){
        float sb=bar(f.y,.86,.095,fw.y);
        alb=mix(alb,mix(vec3(.05),pow(warm(hv).bgr,vec3(2.))*.25,.6),sb);
        em+=sb*warm(h11(seed+id.x*3.))*.10*uNight;
        float sh=step(.86,hs)*(1.-step(hv,.3));
        pane=mix(pane,lit(vec3(.24)*(1.+.3*sin(P.y*45.)),N,V,.5,.3,P,ao),sh);
      }
      if(uWet>0.) ro=mix(ro,.42,uWet*.6);
      alb*=1.-.28*uWet;
      if((st==1||st==8)&&vLBT.z>170.) em+=tint*mix(vec3(1.,.82,.55),h11(seed)<.3?vec3(.45,.7,1.2):vec3(1.),step(.5,h11(seed*3.)))*uNight*.55*smoothstep(vLBT.z*.72,vLBT.z,P.y);
      if(fl>15) em+=alb*flood(0)*uNight*float(fl>>4)*.16;
      vec3 wall=lit(alb,n,V,ro,me,P,ao)+em;
      vec3 rev=wall*.38;
      vec3 c=mix(wall,rev,sat(win-in2));
      c=mix(c,pane,in2);
      o=vec4(c,1.);
      return;
    }
    if(ground&&len>1.3) alb*=.9;
  } else if(kind==1){
    lay=6.;
    sc=5.;
    uv=P.xz;
    alb=mix(vec3(.16),vec3(.42,.41,.39),h11(seed*.7));
    if(st==4) alb=vec3(.2);
  }
  else if(kind==2){
    lay=8.;
    sc=2.6;
    alb=mix(vec3(.3,.29,.29),vec3(.36,.24,.19),step(.7,vC.a))*(.6+.6*h11(seed));
  }
  else if(kind==3){
    lay=st==4?7.:1.;
    sc=3.2;
    alb=tint*.95;
  } else if(kind==5){
    lay=7.;
    sc=1.2;
    uv=uv.yx;
  } else if(kind==6){
    lay=9.;
    sc=2.;
    me=.35;
  }
  else if(kind==4){
    float bw=fwm.x*7.2;
    vec2 q=vec2(fract(vU*7.2),P.y-vLBT.y);
    bool solid=q.x<.2||q.y>.93||q.y<.06;
    if(bw>.8) solid=h21(gl_FragCoord.xy)<.3;
    if(!solid) discard;
    ro=.6;
  }
  else if(kind==7){
    alb=tint*(.8+.35*step(.5,fract(vU*1.4))*step(.5,vC.a));
    ro=.75;
  }
  else if(kind==8){
    o=vec4(tint*(1.2+uNight*4.),1.);
    return;
  }
  // LED screens
  else if(kind==9){
    vec2 q=vec2(vU/len,(P.y-vLBT.y)/(vLBT.z-vLBT.y)),qa=vec2(q.x*len/(vLBT.z-vLBT.y),q.y);
    float s=h11(seed*1.7),t=uTime*.35+seed;
    float cut=floor(t*.3);
    s=h11(s*17.+cut);
    vec3 a=.5+.5*cos(6.283*(vec3(0.,.33,.67)+s)),b=.5+.5*cos(6.283*(vec3(0.,.33,.67)+s+.4));
    vec3 c;
    if(s<.25) c=mix(a,b,smoothstep(.0,1.,q.y+.3*sin(q.x*3.+t)))+(1.-smoothstep(.0,.02,abs(length(qa-vec2(.5*len/(vLBT.z-vLBT.y),.5))-.28-.05*sin(t))))*1.5;
    else if(s<.5) c=mix(a*.12,b,step(fract(qa.x*1.5+qa.y*1.5-t*.35),.42));
    else if(s<.75){
      vec2 k=floor(vec2(q.x*9.,q.y*5.));
      c=mix(a*.2,vec3(1.),step(.45,h21(k+cut))*step(.22,fract(q.y*5.))*step(.12,fract(q.x*9.))*step(abs(q.y-.5),.32));
    }
    else {
      float f=fbm(qa*.22+t*.02);
      c=mix(a,b,smoothstep(.35,.65,f))*(.4+f);
      c=mix(c,vec3(1.),step(.9,1.-abs(q.y-.18)*9.)*step(fract(q.x*7.),.72)*.8);
    }
    float px=near?.72+.28*smoothstep(.1,.35,min(fract(vU*14.),fract(P.y*14.))):1.;
    if(fwm.x*14.>.6) px=.85;
    float bd=step(.012,min(q.x,1.-q.x))*step(.012,min(q.y,1.-q.y));
    if(!gl_FrontFacing){
      o=vec4(vec3(.01),1.);
      return;
    }
    o=vec4(c*px*bd*(.7+1.35*uNight),1.);
    return;
  }
  // elevated roadway
  else if(kind==10){
    lay=3.;
    sc=4.;
    uv=P.xz;
    alb=vec3(1.);
    float hw=vLBT.y,ac=vAc-hw;
    vec2 pt=(fl&2)==2?vec2(0.):paint(vU+50.,ac,500.,hw-.5,vKSF.y,float(fl&1),vec2(0.),max(fwm.x,length(fwidth(vAc))));
    vec3 t=uRefl<.5?texture(tAlb,vec3(uv/sc,(fl&2)==2?2.:3.)).rgb:vec3(.3);
    float r=.8;
    if(near) n=nrm(3.,uv/sc,vec3(1.,0.,0.),vec3(0.,0.,-1.),N,r);
    alb=mix(t*.42,vec3(.62),pt.x*.85);
    alb=mix(alb,vec3(.6,.38,.04),pt.y*.85);
    alb*=1.-.4*uWet;
    r=mix(r,.24,uWet);
    float pl=(fract(vU/36.)-.5)*36./10.;
    em=alb*vec3(1.,.68,.36)*uNight*1.3*exp(-pl*pl);
    vec3 c=lit(alb,n,V,r,0.,P,1.);
    o=vec4(c+em+env(reflect(-V,n))*uWet*.35*pow(1.-sat(dot(N,V)),3.),1.);
    return;
  }
  else if(kind==13){
    float ac=vAc-vLBT.y;
    float tie=step(fract(vU/.62),.4)*step(abs(ac),1.35),rl=step(abs(abs(ac)-.72),.05+fwm.x*.3);
    alb=mix(vec3(.07),mix(vec3(.13,.1,.08),vec3(.5),rl),max(tie,rl));
    ro=mix(.9,.3,rl);
    me=rl*.8;
  }
  else if(kind==11){
    lay=2.;
    sc=3.;
  } else if(kind==12){
    lay=9.;
    sc=2.4;
    me=.15;
    em=tint*vec3(1.,.86,.66)*uNight*.42*smoothstep(24.,60.,P.y-GH);
  } else if(kind==14){
    lay=1.;
    sc=2.4;
    em=tint*vec3(1.,.8,.55)*uNight*float(fl&1)*(.30*exp(-abs(P.y-44.)*.03));
  } else if(kind==15){
    lay=9.;
    sc=5.;
    alb=tint*1.2;
    em=tint*uNight*(.50+.35*N.y*-1.)*vec3(.85,1.,.95);
  } else if(kind==16){
    ro=.5;
    me=.3;
  }
  if(lay>=0.&&uRefl<.5&&dist<900.){
    vec3 t=texture(tAlb,vec3(uv/sc,lay)).rgb;
    float r;
    vec3 a=kind==1?vec3(1.,0.,0.):T,b=kind==1?vec3(0.,0.,-1.):B;
    n=nrm(lay,uv/sc,a,b,N,r);
    ro=r;
    alb*=lay==9.?mix(vec3(.8),t,.6):t*1.35;
  }
  if(kind==1&&uWet>0.){
    float pd=smoothstep(.5,.62,fbm(P.xz*.03+seed))*uWet;
    n=normalize(mix(n,N,pd));
    ro=mix(ro,.06,pd);
    alb*=1.-.45*pd;
  }
  alb*=1.-.28*uWet;
  ro=mix(ro,ro*.6,uWet);
  if(fl>15) em+=alb*flood(st)*uNight*float(fl>>4)*.16*(.65+.35*n.y*-1.);
  o=vec4(lit(alb,n,V,ro,me,P,ao)+em,1.);
}
`;

// ---- ground buffer: which surface is under each pixel, plus paint
export const idVert = /* glsl */ `
in vec4 aP,aQ,aK;
uniform mat4 modelViewMatrix,projectionMatrix;
out vec4 vQ;
flat out vec4 vK;
void main(){
  vQ=vec4(aQ.x*.1,aQ.y*.02,aQ.z*.1,aQ.w*.02);
  vK=aK;
  vec4 p=modelViewMatrix*vec4(aP.x*.05,aP.z*.01,-aP.y*.05,1.);
  gl_Position=projectionMatrix*p;
  // lift the map a little towards the eye so the land under it never cuts through
  gl_Position.z+=projectionMatrix[3][2]*(.006+.05/(max(-p.z,0.)+2.));
}
`;
export const idFrag = /* glsl */ `
in vec4 vQ;
flat in vec4 vK;
layout(location=0) out vec4 w;
layout(location=1) out vec4 p;
void main(){
  int k=int(vK.x+.5),f=int(vK.y+.5);
  p=vec4(0.,0.,0.,1.);
  w=vec4(0.);
  float fw=fwidth(vQ.y);
  if(k==0){
    w=mix(vec4(.25,.75,0.,0.),vec4(.0,.22,.62,.16),vK.y/255.);
    return;
  }
  // polygons
  if(k<20&&vK.w<.5&&vQ.w<.01){
    if(k==1) w.z=1.;
    else if(k==2) w=vec4(0.,0.,.8,.2);
    else if(k==3) w.w=1.;
    else if(k==4){
      w.z=1.;
      p.rgb=vec3(.02,.09,.02);
    } else if(k==5){
      w=vec4(.3,0.,0.,.7);
      p.rgb=vec3(.16,.05,.035);
    } else if(k==6) w=vec4(.1,.9,0.,0.);
    else if(k==7) w=vec4(1.,0.,0.,0.);
    else if(k==8) w=vec4(0.);
    else if(k==9) w=vec4(0.,.8,0.,.2);
    else if(k==12) w=vec4(.4,0.,0.,.6);
    return;
  }
  if(k==20){
    w.y=1.;
    float c=abs(abs(vQ.y)-vQ.w-.09);
    if((f&128)==0) p.rgb=vec3(.10)*(1.-smoothstep(.09,.09+fw,c));
    return;
  }
  if(k==8){
    w.y=1.;
    return;
  }
  if(k==9){
    w=vec4(.35,.65,0.,0.);
    return;
  }
  if(k==10){
    w.x=1.;
    p.rgb=vec3(.02,.16,.06)*step(fw,.8);
    return;
  }
  w.x=1.;
  if((f&128)!=0) return;
  float ed=fw>1.2?0.:1.;
  if(k==13){
    float a=fract(vQ.x/60.);
    p.rgb=vec3(.7)*bar(vQ.y,0.,.45,fw)*step(a,.55)+vec3(.7)*bar(abs(vQ.y),vQ.w-1.2,.45,fw);
    return;
  }
  if(k==14){
    p.rgb=vec3(.75,.5,.03)*bar(vQ.y,0.,.12,fw);
    return;
  }
  if(k==7||(f&8)!=0) return;
  vec2 q=paint(vQ.x,vQ.y,vQ.z,vQ.w,vK.z,float(f&1),vec2(float((f>>1)&1),float((f>>2)&1)),max(fw,fwidth(vQ.x)*.35))*ed;
  p.rgb=vec3(.78)*q.x+vec3(.8,.5,.04)*q.y;
}
`;

export const groundVert = /* glsl */ `
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec2 uSnap;
out vec3 vW;
float node(ivec2 g){
  return texelFetch(tHt,clamp(g,ivec2(0),ivec2(2040)),0).r;
}
void main(){
  // position.xy counts 25 m grid nodes; position.z marks the rim of a ring, whose in-between points sit on the coarser edge outside it
  ivec2 g=ivec2(uSnap+position.xy);
  int s=int(position.z);
  float h;
  if(s>0){
    ivec2 q=ivec2(position.xy)/s;
    ivec2 e=ivec2(q.x&1,q.y&1)*s;
    h=.5*(node(g-e)+node(g+e));
  }
  else h=node(g);
  vW=vec3(-22500.+float(g.x)*25.,h,25500.-float(g.y)*25.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}
`;
// the land as seen in the mirror: broad colours only
export const landMirror = /* glsl */ `
in vec3 vW;
out vec4 o;
uniform sampler2D tFar;
void main(){
  vec2 u=vec2((vW.x+22500.)/51000.,(-vW.z+25500.)/51000.);
  vec3 f=texture(tFar,vec2(u.x,1.-u.y)).rgb;
  float l=f.r+f.g+f.b;
  if(l<.25||vW.y<.4) discard;
  vec3 alb=mix(vec3(.10),mix(vec3(.16),vec3(.05,.07,.02),f.b/l),1.-f.r/l);
  vec3 N=hillNormal(vW.xz);
  o=vec4(alb*(mix(uAmbG,uAmbS,N.y*.5+.5)+uSunC*max(dot(N,uSunDir),0.)+lightmap(vW.xz)),1.);
}
`;
export const groundFrag = /* glsl */ `
in vec3 vW;
out vec4 o;
uniform sampler2D tW,tP,tRef,tFar;
uniform vec2 uRes;
uniform mat4 uTM;
uniform float uRefOn,uPlane;
vec2 ripple(vec2 p,float s){
  vec2 r=vec2(0.);
  for(int k=0;k<2;k++){
    vec2 q=p*(3.2+float(k)*1.7)+float(k)*13.7,c=floor(q),f=fract(q)-.5;
    vec2 h=h22(c+s);
    float t=fract(uTime*(.9+h.x*.5)+h.y);
    vec2 d=f-(h-.5)*.55;
    float l=length(d),w=t*.42;
    r+=d/max(l,.02)*sin((l-w)*46.)*(1.-smoothstep(.0,.09,abs(l-w)))*(1.-t)*(1.-t);
  }
  return r;
}
void main(){
  vec3 V=cameraPosition-vW;
  float dist=length(V);
  V/=dist;
  vec2 xz=vW.xz,su=gl_FragCoord.xy/uRes;
  vec4 w=texture(tW,su),p=texture(tP,su);
  vec2 fu=vec2((xz.x+22500.)/51000.,(-xz.y+25500.)/51000.);
  float farK=1.-p.a;
  if(farK>.01){
    vec4 fw=vec4(0.);
    if(all(greaterThan(fu,vec2(0.)))&&all(lessThan(fu,vec2(1.)))){
      vec3 f=texture(tFar,vec2(fu.x,1.-fu.y)).rgb;
      fw=vec4(f.r,f.g,f.b*.9,.08*step(.02,f.r+f.g+f.b));
      fw/=max(1.,dot(fw,vec4(1.)));
    }
    w=mix(fw,w,p.a);
  }
  float land=sat(dot(w,vec4(1.))),wat=1.-land;
  vec3 alb=vec3(0.);
  float ro=0.;
  vec2 nn=vec2(0.);
  vec3 t,m;
  float fade=1.-smoothstep(120.,900.,dist);
  GH=vW.y;
  vec3 Ng=normalize(mix(hillNormal(xz),vec3(0.,1.,0.),wat));
  if(w.x>.01){
    vec2 u=xz/4.2;
    t=texture(tAlb,vec3(u,3.)).rgb;
    m=texture(tNrm,vec3(u,3.)).xyz;
    float big=.8+.45*texture(tNoise,xz*.004).r;
    alb+=t*w.x*.42*big;
    ro+=m.z*w.x;
    nn+=(m.xy*2.-1.)*w.x;
  }
  if(w.y>.01){
    vec2 u=xz/3.05;
    t=texture(tAlb,vec3(u,4.)).rgb;
    m=texture(tNrm,vec3(u,4.)).xyz;
    alb+=t*w.y*.5*(.85+.3*texture(tNoise,xz*.006).g);
    ro+=m.z*w.y;
    nn+=(m.xy*2.-1.)*w.y;
  }
  if(w.z>.01){
    vec2 u=xz/2.6;
    t=texture(tAlb,vec3(u,5.)).rgb;
    m=texture(tNrm,vec3(u,5.)).xyz;
    t=mix(t*t*.75,vec3(.055,.075,.022),smoothstep(60.,400.,dist));
    t*=.65+.8*texture(tNoise,xz*.0031).b;
    alb+=t*w.z;
    ro+=.95*w.z;
    nn+=(m.xy*2.-1.)*w.z*.8;
  }
  if(w.w>.01){
    vec2 u=xz/3.;
    t=texture(tAlb,vec3(u,10.)).rgb;
    m=texture(tNrm,vec3(u,10.)).xyz;
    alb+=t*t*w.w*.62;
    ro+=.95*w.w;
    nn+=(m.xy*2.-1.)*w.w;
  }
  alb/=max(land,.05);
  ro/=max(land,.05);
  float pa=sat(max(p.r,max(p.g,p.b))*1.45)*p.a;
  alb=mix(alb,p.rgb/max(p.a,.01)*.8,pa*(.72+.28*texture(tNoise,xz*.12).r));
  ro=mix(ro,.55,pa);
  // rain: a dark sheen everywhere paved, standing water in the hollows
  float paved=sat(w.x+w.y*.8)/max(land,.05),pud=mix(.30,smoothstep(.50,.60,fbm(xz*.021)+.03*(w.x-w.y)),exp(-dist*dist/22000.))*uWet*paved*land;
  alb*=1.-uWet*(.42*paved+.2);
  ro=mix(ro,mix(ro,.3,paved),uWet);
  ro=mix(ro,.035,pud);
  nn*=fade*(1.-pud)*(1.-.45*uWet);
  vec2 rp=vec2(0.);
  if(uWet>.05&&dist<60.) rp=ripple(xz,0.)*(1.-smoothstep(20.,60.,dist))*uWet;
  vec2 wv=vec2(0.);
  if(wat>.01){
    float k1=1.-smoothstep(300.,3500.,dist);
    vec2 a=xz*.011+uTime*.006,b=xz*.031-uTime*vec2(.011,.007),c=xz*.13+uTime*vec2(.03,-.02);
    wv=(texture(tNoise,a).rg-.5)*.16+(texture(tNoise,b).gb-.5)*.17+(texture(tNoise,c).br-.5)*.14*(1.-smoothstep(40.,400.,dist));
    wv*=mix(.25,1.,k1);
  }
  vec3 N=normalize(Ng+vec3(nn.x*.8,0.,-nn.y*.8)+vec3(rp.x,0.,rp.y)*(.16+.3*pud));
  N=normalize(mix(N,normalize(vec3(wv.x+rp.x*.12,1.,wv.y+rp.y*.12)),wat));
  float R=mix(ro,.10,wat);
  float nv=sat(dot(N,V)),gz=sat(dot(Ng,V)),F=mix(.02+.98*pow(1.-gz,5.),.02+.98*pow(1.-mix(nv,gz,.5),5.),wat);
  vec3 lm=lightmap(xz);
  vec3 c=lit(alb,N,V,max(R,.3),0.,vW,1.)*land;
  c+=wat*(mix(vec3(.006,.016,.018),vec3(.02,.045,.045),.35)*(uAmbS*1.6+uSunC*.5)+vec3(.02,.03,.03)*lm);
  // planar reflection, smeared vertically by roughness the way wet asphalt does it
  float film=mix(uWet*paved*mix(.62,1.,pud)+.03,1.,wat);
  // the mirror is one level plane: on ground above, below or tilted from it, follow the reflected ray to where it would land
  float flatK=uRefOn*exp(-max(abs(vW.y-uPlane)-2.,0.)*.12)*(1.-smoothstep(.10,.30,length(Ng.xz)));
  if(film>.02&&flatK<.99) c+=env(reflect(-V,N))*F*film*.8*(1.-flatK);
  if(film>.02&&flatK>.01){
    vec4 q=uTM*vec4(vW+reflect(-V,Ng)*24.,1.);
    vec2 ru=q.xy/q.w;
    float k=1./(1.+dist*.012);
    vec2 off=(N.xz-Ng.xz)*vec2(.5,.9)*mix(.10,.16,wat)*(.25+k);
    float st=mix(R*.11,.03+.05*sat(dist/900.),wat),lod=mix(R*7.5,1.2,wat);
    vec3 r=vec3(0.);
    float ws=0.,j=h21(gl_FragCoord.xy)-.5;
    for(int i=-2;i<=2;i++){
      float a=(float(i)+j)*.5,g=1.-abs(a)*.6;
      r+=min(textureLod(tRef,ru+off+vec2(0.,a*st),lod).rgb,vec3(14.))*g;
      ws+=g;
    }
    r/=ws;
    float Fr=mix(sat(F*1.0+.05*uWet+.32*pow(1.-gz,2.2)*(1.-R)),F,wat);
    c+=r*Fr*film*mix(1.-R*.55,1.,wat)*flatK;
  }
  o=vec4(c,1.);
}
`;

export const skyVert = /* glsl */ `
in vec3 position;
uniform mat4 viewMatrix,projectionMatrix;
out vec3 vD;
void main(){
  mat4 i=inverse(projectionMatrix*mat4(mat3(viewMatrix)));
  vec4 a=i*vec4(position.xy,1.,1.);
  vD=a.xyz/a.w;
  gl_Position=vec4(position.xy,1.,1.);
}
`;
export const skyFrag = /* glsl */ `
in vec3 vD;
out vec4 o;
void main(){
  vec3 d=normalize(vD);
  o=vec4(sky(vec3(d.x,abs(d.y),d.z)),1.);
}
`;

// ---- instanced street furniture, cars, signals
export const propVert = /* glsl */ `
in vec3 position,normal;
in vec4 color;
in vec4 iA,iB;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vW,vN,vL;
out vec3 vC;
flat out float vPart;
flat out vec4 vI;
void main(){
  vec3 p=position;
  float c=cos(iA.w),s=sin(iA.w);
  vPart=floor(color.a*255.+.5);
  vI=iB;
#ifdef CAR
  if(vPart==6.&&abs(iB.w-2.)>.5) p*=0.;
  if(iB.w>2.5){
    p.y*=1.22;
    p.z*=1.06;
  }
#endif
#ifdef SIGNAL
  if(p.z<-2.) p.z=p.z+4.5-iB.x;
#endif
  /*VERTEX*/
  vL=p;
  vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
  vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c);
  vec4 w=modelMatrix*vec4(q+iA.xyz,1.);
  vW=w.xyz;
  vC=color.rgb;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;
export const propFrag = /* glsl */ `
in vec3 vW,vN,vL,vC;
flat in float vPart;
flat in vec4 vI;
out vec4 o;
uniform float uOn;
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW),alb=pow(vC,vec3(2.2)),em=vec3(0.);
  float ro=.6,me=0.;
  int k=int(vPart+.5);
#ifdef CAR
  if(k==0){
    alb=vI.rgb;
    ro=mix(.28,.16,uWet);
    me=.25;
  } else if(k==1){
    alb=vec3(.012);
    ro=.05;
  } else if(k==2){
    alb=vec3(.02);
    ro=.85;
  }
  else if(k==3){
    em=vec3(1.,.93,.8)*mix(.15,9.,uOn*(.25+.75*uNight));
  } else if(k==4){
    alb=vec3(.2,.01,.01);
    em=vec3(1.,.03,.02)*mix(.0,3.2+vI.w*0.,uOn*(.4+.6*uNight));
  } else if(k==6){
    em=vec3(1.,.75,.35)*2.*uOn;
  } else if(k==8){ // flashing beacon: red half, blue half
    float f=step(.5,fract(uTime*2.2+(vL.z>0.?.5:0.)));
    em=(vL.z>0.?vec3(1.,.05,.03):vec3(.05,.15,1.))*f*7.*uOn;
  } else if(k==9) em=vec3(1.,.9,.74)*mix(.25,1.5,uNight)*uOn; // lit cabin
  else if(k==10) em=vec3(1.,.45,.08)*mix(1.,2.6,uNight)*uOn; // amber sign
#elif defined(SIGNAL)
  if(k>=1&&k<=3){
    float ns=abs(sin(vI.y))>.7?0.:.5,ph=fract(uTime/36.+ns);
    int on=ph<.44?3:ph<.49?2:1;
    vec3 c=k==1?vec3(1.,.05,.03):k==2?vec3(1.,.6,.05):vec3(.08,1.,.5);
    em=k==on?c*6.:c*.02;
    alb=vec3(.02);
  }
#else
  if(k==1) em=vec3(1.,.70,.38)*mix(.05,11.,uNight);
  else if(k==2) em=vec3(1.,.82,.58)*mix(.1,6.,uNight);
  else if(k==3){
    alb=vec3(.3);
    ro=.4;
    me=.5;
  } else if(k==4) em=vec3(.75,.88,1.)*mix(.2,1.6,uNight);
  else if(k==5) em=vec3(.1,1.,.4)*mix(.2,3.,uNight);
#endif
  /*FRAGMENT*/
  GH=hgt(vW.xz);
  vec3 c=lit(alb*(1.-.2*uWet),N,V,ro,me,vW,1.)+em;
  o=vec4(c,1.);
}
`;

// soft round puffs: steam, spray, exhaust
export const puffVert = /* glsl */ `
in vec3 position;
in vec4 iA;
in vec2 iB;
uniform mat4 viewMatrix,projectionMatrix;
out vec2 vT;
out vec3 vW;
flat out vec2 vI;
void main(){
  vec4 v=viewMatrix*vec4(iA.xyz,1.);
  v.xy+=position.xy*iA.w;
  vT=position.xy;
  vW=iA.xyz+vec3(0.,position.y*iA.w,0.);
  vI=iB;
  gl_Position=projectionMatrix*v;
}
`;
export const puffFrag = /* glsl */ `
in vec2 vT;
in vec3 vW;
flat in vec2 vI;
out vec4 o;
uniform vec3 uTint;
void main(){
  float r=dot(vT,vT);
  if(r>1.) discard;
  float n=fbm(vT*.09+vI.y*.37+vec2(0.,-uTime*.012)),a=vI.x*(1.-r)*(1.-r)*smoothstep(.25,.75,n+.18*(1.-r));
  float h=max(vW.y-hgt(vW.xz),0.);
  vec3 L=mix(uSkyH,uAmbS,.4)+uSunC*.3+lightmap(vW.xz)*exp(-h*.10)*1.6;
  o=vec4(L*uTint*a,a);
}
`;

export const treeVert = /* glsl */ `
in vec3 position,normal;
in vec2 uv;
in float leaf;
in vec4 iA;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vW,vN;
out vec2 vT;
flat out float vLf,vSd;
void main(){
  float s=fract(iA.w)*4.,sd=floor(iA.w)/1023.,a=sd*40.; // size and seed share one number
  mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
  vec3 p=position*s*vec3(1.,.9+sd*.3,1.);
  p.xz=r*p.xz;
  p.xz+=sin(uTime*1.4+iA.x+position.y*.6)*.02*position.y*leaf*vec2(1.,.6);
  vN=normal;
  vN.xz=r*vN.xz;
  vec4 w=modelMatrix*vec4(p+iA.xyz,1.);
  vW=w.xyz;
  vT=uv;
  vLf=leaf;
  vSd=sd;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;
export const treeFrag = /* glsl */ `
in vec3 vW,vN;
in vec2 vT;
flat in float vLf,vSd;
out vec4 o;
uniform sampler2D tLeaf;
void main(){
  vec3 alb=vec3(.07,.055,.045),N=normalize(vN),V=normalize(cameraPosition-vW);
  float ao=1.;
  if(vLf>.5){
    vec4 t=texture(tLeaf,vT);
    if(t.a<.42) discard;
    vec3 c=vSd<.62?mix(vec3(.05,.085,.022),vec3(.09,.115,.03),h11(vSd*91.)):vSd<.82?vec3(.20,.12,.025):vSd<.93?vec3(.19,.055,.02):vec3(.13,.07,.03);
    alb=c*(.45+1.1*t.r);
    ao=t.g;
    N=normalize(N+vec3(0.,.35,0.));
  }
  GH=hgt(vW.xz);
  vec3 c=lit(alb*(1.-.2*uWet),N,V,.7,0.,vW,ao);
  if(vLf>.5) c+=alb*lightmap(vW.xz)*exp(-max(vW.y-GH-7.,0.)*.2)*.8;
  o=vec4(c,1.);
}
`;

// ---- shop signs
export const signVert = /* glsl */ `
in vec3 position;
in vec2 uv;
in vec4 aCol;
uniform mat4 viewMatrix,projectionMatrix;
out vec2 vT;
out vec4 vC;
out vec3 vW;
void main(){
  vT=uv;
  vC=aCol;
  vW=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`;
export const signFrag = /* glsl */ `
in vec2 vT;
in vec4 vC;
in vec3 vW;
out vec4 o;
uniform sampler2D tAtlas;
void main(){
  float a=texture(tAtlas,vT).r;
  vec3 bg=vC.a>.5?vC.rgb*.75:vec3(.018),fg=vC.a>.5?vec3(1.):vC.rgb*1.5+.12;
  vec3 c=mix(bg,fg,a)*mix(.35,vC.a>.5?1.15:2.1,uNight);
  if(!gl_FrontFacing) c=vec3(.01);
  o=vec4(c+uAmbS*.05,1.);
}
`;

// ---- far city lights, and halos
export const ptsVert = /* glsl */ `
in vec2 aXY;
in vec2 aZK;
uniform mat4 viewMatrix,projectionMatrix;
uniform float uPx;
out vec4 vC;
void main(){
  vec3 p=vec3(aXY.x-22500.,aZK.x*.5,-(aXY.y-25500.));
  p.y+=hgt(p.xz);
  vec4 v=viewMatrix*vec4(p,1.);
  float d=-v.z,k=aZK.y;
  gl_Position=projectionMatrix*v;
  float sz=uPx*(k>2.5&&k<3.5?1.6:3.2)/max(d,1.);
  gl_PointSize=clamp(sz,1.6,7.);
  float at=min(1.,sz/1.6);
  vec3 c=k<.5?vec3(1.,.66,.34):k<1.5?vec3(1.,.62,.28):k<2.5?vec3(.82,.92,1.):k<3.5?vec3(.35,.6,1.):vec3(1.,.72,.42)*.5;
  float f=k>2.5&&k<3.5?1.:smoothstep(260.,520.,d);
  vC=vec4(c*3.2*pow(at,1.15)*f*uNight*clamp(1500./d,.03,1.),1.);
  if(f*uNight<.01) gl_Position=vec4(2.,2.,2.,1.);
}
`;
export const ptsFrag = /* glsl */ `
in vec4 vC;
out vec4 o;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float a=max(0.,1.-dot(p,p));
  o=vec4(vC.rgb*a*a,0.);
}
`;
export const strVert = /* glsl */ `
in vec3 position;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
uniform float uPx;
out float vA;
void main(){
  vec4 v=viewMatrix*modelMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*v;
  float s=uPx*1.1/max(-v.z,1.);
  gl_PointSize=clamp(s,2.,9.);
  vA=min(1.,s/2.)*uNight;
}
`;
export const strFrag = /* glsl */ `
in float vA;
out vec4 o;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float a=max(0.,1.-dot(p,p));
  o=vec4(vec3(.8,.9,1.)*a*a*vA*4.,0.);
}
`;

// ---- street light map: every lamp, shopfront, screen and headlight splatted top-down around the camera
export const lmVert = /* glsl */ `
in vec3 position;
in vec3 iP;
in vec3 iC;
uniform vec3 uC;
out vec2 q;
out vec3 c;
void main(){
  q=position.xy;
  c=iC;
  vec2 w=iP.xy+position.xy*iP.z;
  vec2 u=(w-uC.xy)/uC.z*2.;
  gl_Position=vec4(u.x,-u.y,0.,1.);
}
`;
export const lmFrag = /* glsl */ `
precision highp float;
in vec2 q;
in vec3 c;
out vec4 o;
void main(){
  float d=dot(q,q);
  float a=max(0.,1.-d);
  o=vec4(c*a*a/(1.+5.*d)*1.5,1.);
}
`;

// ---- rain
export const rainVert = /* glsl */ `
in vec3 position;
in vec4 iS;
uniform mat4 viewMatrix,projectionMatrix;
uniform vec3 uVel;
out float vA;
out vec3 vL;
out float vX;
void main(){
  vec3 bx=vec3(34.,26.,34.),v=vec3(1.6,-13.5-iS.w*3.,.7);
  vec3 p=fract(iS.xyz+(v*uTime-cameraPosition)/bx)*bx-bx*.5+cameraPosition;
  float d=distance(p,cameraPosition);
  vec3 dir=normalize(v-uVel*.6),to=normalize(p-cameraPosition),s=normalize(cross(dir,to));
  float L=.55+iS.w*.35;
  p+=dir*position.y*L+s*position.x*max(.004,d*.0013);
  vX=position.x;
  vA=smoothstep(.6,2.5,d)*(1.-smoothstep(9.,17.,d))*step(hgt(p.xz),p.y);
  vL=uAmbS*1.1+uSkyH*.35+lightmap(p.xz)*exp(-max(p.y-hgt(p.xz)-6.,0.)*.12)*.75;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`;
export const rainFrag = /* glsl */ `
in float vA,vX;
in vec3 vL;
out vec4 o;
uniform float uRain;
void main(){
  o=vec4(vL*vA*(1.-abs(vX))*(.35+.65*uRain)*.85,0.);
}
`;

// ---- post
export const fsVert = /* glsl */ `
in vec3 position;
out vec2 v;
void main(){
  v=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}
`;
export const fogFrag = /* glsl */ `
in vec2 v;
out vec4 o;
uniform sampler2D tDepth;
uniform mat4 uIVP;
uniform vec3 uCamW;
uniform float uFog,uFrame;
float dens(vec3 p){
  float n=texture(tNoise,p.xz*.0032+vec2(uTime*.004,p.y*.006)).r*.65+texture(tNoise,p.xz*.011-vec2(uTime*.007,-p.y*.017)).g*.35;
  return uFog*(exp(-max(p.y-GH*.85,0.)/26.)*smoothstep(.22,.78,n)*1.7+.20*exp(-max(p.y,0.)/170.)*(.55+.9*n)+.022*exp(-max(p.y,0.)/900.));
}
void main(){
  float z=texture(tDepth,v).r;
  vec4 a=uIVP*vec4(v*2.-1.,z*2.-1.,1.);
  vec3 e=a.xyz/a.w-uCamW;
  float D=z>=1.?30000.:length(e);
  vec3 d=normalize(e);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float mu=dot(d,uSunDir),ph=.6+.9*pow(max(mu,0.),5.);
  vec3 amb=mix(uSkyH,uAmbS,.3)*mix(.92,.78,uNight)+uSunC*ph*.22;
  vec3 S=vec3(0.);
  float Tr=1.,M=min(D,1400.),t0=0.;
  const int Nn=STEPS;
  for(int i=0;i<Nn;i++){
    float t1=M*pow(float(i+1)/float(Nn),2.1),dt=t1-t0,t=t0+dt*j;
    vec3 p=uCamW+d*t;
    GH=hgt(p.xz);
    float s=dens(p);
    vec3 L=amb+lightmap(p.xz)*(exp(-max(p.y-GH,0.)*.10)*2.4);
    float tr=exp(-s*dt);
    S+=Tr*(1.-tr)*L;
    Tr*=tr;
    t0=t1;
    if(Tr<.01) break;
  }
  if(D>M&&Tr>.01){
    vec3 p=uCamW+d*M;
    float H=170.,k=abs(d.y)<1e-3?(D-M):(1.-exp(-clamp(d.y*(D-M)/H,-30.,30.)))/d.y*H,h=900.,q=abs(d.y)<1e-3?(D-M):(1.-exp(-clamp(d.y*(D-M)/h,-30.,30.)))/d.y*h;
    float od=uFog*(.20*exp(-max(p.y,0.)/H)*max(k,0.)+.022*exp(-max(p.y,0.)/h)*max(q,0.));
    float tr=exp(-od);
    S+=Tr*(1.-tr)*amb;
    Tr*=tr;
  }
  o=vec4(S,Tr);
}
`;
export const downFrag = /* glsl */ `
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D t;
uniform vec2 px;
uniform float uT;
uniform sampler2D tF;
uniform float uF;
vec3 g(vec2 u){
  vec3 c=texture(t,u).rgb;
  if(any(isnan(c))||any(isinf(c))) c=vec3(0.);
  c=clamp(c,0.,24.);
  if(uF>.5) c*=texture(tF,u).a;
  return c;
}
vec3 k(vec3 c){
  if(uT<=0.) return c;
  float b=max(c.r,max(c.g,c.b));
  return c*max(b-uT,0.)/max(b,1e-4);
}
void main(){
  vec3 c=k(g(v))*.25;
  for(int i=0;i<4;i++){
    vec2 s=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);
    c+=k(g(v+px*s))*.125+k(g(v+px*s*vec2(2.,0.)*vec2(i<2?1.:1.,1.)*(((i&1)==0)?1.:0.)+px*s*vec2(0.,2.)*(((i&1)==1)?1.:0.)))*.0625;
  }
  o=vec4(max(c,0.),1.);
}
`;
export const upFrag = /* glsl */ `
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D t;
uniform vec2 px;
uniform float uK;
void main(){
  vec3 c=texture(t,v).rgb*4.;
  c+=(texture(t,v+px*vec2(1.,0.)).rgb+texture(t,v-px*vec2(1.,0.)).rgb+texture(t,v+px*vec2(0.,1.)).rgb+texture(t,v-px*vec2(0.,1.)).rgb)*2.;
  c+=texture(t,v+px).rgb+texture(t,v-px).rgb+texture(t,v+px*vec2(1.,-1.)).rgb+texture(t,v+px*vec2(-1.,1.)).rgb;
  o=vec4(c/16.*uK,1.);
}
`;
export const finalFrag = /* glsl */ `
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D t,tF,tB,tNoise;
uniform float uTime,uExp,uBloom,uFogOn,uDrops,uSat,uCon,uVig,uGrain,uAsp;
uniform vec3 uLift,uGamma,uGain,uShad,uHigh;
uniform vec2 px;
float h(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 aces(vec3 x){
  x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;
  x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);
}
vec2 drops(vec2 u){
  vec2 r=vec2(0.);
  for(int k=0;k<2;k++){
    float s=k==0?7.:13.;
    vec2 g=vec2(u.x*uAsp,u.y)*s;
    g.y+=uTime*.05*float(k+1)*.4;
    vec2 c=floor(g),f=fract(g)-.5;
    float a=h(c+float(k)*17.),l=fract(uTime*.09+a*7.);
    if(a>.86){
      vec2 d=f-(vec2(h(c+3.),h(c+9.))-.5)*.5;
      float q=length(d*vec2(1.,.8)),rad=.05+.09*fract(a*31.);
      r+=d*(1.-smoothstep(rad*.4,rad,q))*(1.-l)*-1.1/s;
    }
  }
  return r;
}
vec3 scene(vec2 u){
  vec3 c=texture(t,u).rgb;
  if(any(isnan(c))) c=vec3(0.);
  if(uFogOn>.5){
    vec4 f=texture(tF,u);
    f=f*.4+.15*(texture(tF,u+px*vec2(1.5,.5))+texture(tF,u+px*vec2(-.5,1.5))+texture(tF,u+px*vec2(-1.5,-.5))+texture(tF,u+px*vec2(.5,-1.5)));
    c=c*f.a+f.rgb;
  }
  return c;
}
void main(){
  vec2 u=v;
  if(uDrops>.01) u+=drops(v)*uDrops;
  vec2 q=v-.5;
  vec3 c=scene(u);
  float ca=dot(q,q)*.0035;
  c.r=mix(c.r,scene(u+q*ca).r,.8);
  c.b=mix(c.b,scene(u-q*ca).b,.8);
  c+=texture(tB,u).rgb*uBloom;
  c*=uExp;
  c=aces(c);
  c=pow(c,vec3(1./2.2));
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,c*(uShad*2.),(1.-smoothstep(0.,.55,l))*.5);
  c=mix(c,c*(uHigh*2.),smoothstep(.35,1.,l)*.5);
  c=pow(max(c*uGain+uLift*(1.-c),0.),1./uGamma);
  l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,uSat);
  c=mix(vec3(.42),c,uCon);
  c*=1.-uVig*smoothstep(.18,.85,length(q*vec2(1.,.85)))*.9;
  c+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)*(uGrain*(1.-l*.6)+.004);
  o=vec4(clamp(c,0.,1.),1.);
}
`;
