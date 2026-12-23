// The settings behind each place, painted with maths instead of a brush. Not shipped: the game loads the saved pictures.
// To use your own picture instead, replace public/games/earth-is-full/art/<name>.webp (1000 x 1700) and <name>-wide.webp (1700 x 1000).
// p: (0, 0) is the thing you launch from, 1 is the picture's short side. uv: 0 to 1 across the picture, from the bottom left.
export const COMMON = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform float wide;
#define AA 4
#define PI 3.14159265
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+71.7));}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat2 M2=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<8;i++){s+=a*n2(p);p=M2*p*2.03+17.3;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(7.1,3.7,5.3);p.xy=M2*p.xy;a*=.5;}return s;}
float ridge(vec2 p){float a=.5,s=0.,w=1.;for(int i=0;i<8;i++){float n=1.-abs(n2(p)*2.-1.);n*=n*w;w=clamp(n*1.6,0.,1.);s+=a*n;p=M2*p*2.07+9.1;a*=.5;}return s;}
vec3 rgb(int h){return pow(vec3(h>>16&255,h>>8&255,h&255)/255.,vec3(2.2));}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// a lit ball in the sky: xy where, r how big, L where the light is
vec4 orb(vec2 p,vec2 c,float r,vec3 L,vec3 a,vec3 b,float bands,float seed){vec2 q=(p-c)/r;float d=length(q);if(d>1.06)return vec4(0);float z=sqrt(max(0.,1.-d*d));vec3 n=vec3(q,z);vec2 t=rot(-.35)*q;float w=bands>0.?fbm(vec2(t.x*1.2+seed,t.y*bands+fbm(t*3.+seed)*1.2)):fbm(q*2.6/(.5+z*.5)+seed);vec3 c0=mix(a,b,sm(.3,.68,w));float l=sm(-.12,.85,dot(n,normalize(L)));return vec4(c0*(l*1.25+.012)+a*pow(1.-z,4.)*l*.5,sm(1.0,1.0-.012,d));}
`;
export const SCENES = {
// Stained wood for the signs
wood: `
vec3 scene(vec2 p,vec2 uv){vec2 q=uv*vec2(9.,5.2);float k=0.;for(int i=0;i<3;i++){vec2 c=vec2(1.3+h1(float(i)+2.)*6.8,.6+h1(float(i)*3.)*4.);vec2 d=(q-c)*vec2(1.,3.2);k+=exp(-dot(d,d)*2.2);}float y=q.y+k*.34*sign(sin(q.y*9.))+.10*fbm(vec2(q.x*.7,q.y*1.5))*2.;float g=fbm(vec2(q.x*.55,y*17.)),f=fbm(vec2(q.x*2.2,y*70.));float ring=.5+.5*sin(y*34.+g*7.);vec3 c=mix(rgb(0x3a2013),rgb(0x6b3f23),g*.75+ring*.22);c*=.72+.5*f;c*=1.-.45*sm(.60,.74,fbm(vec2(q.x*.9,y*46.)+9.));c=mix(c,rgb(0x20110a),k*.55);return c;}`,
// Northern lights over a frozen lake
earth: `
vec3 aur(vec2 p){vec3 c=vec3(0);for(int i=0;i<5;i++){float f=float(i),k=1.25+f*.42;float x=p.x*k+f*3.7;float warp=(n2(vec2(x*1.3+f*9.,f*2.3))-.5)*2.6;float base=-.02+.145*f+.20*sin(x*2.1+warp*1.2+f*1.9)+.035*sin(x*6.3+warp*2.+f)+p.x*(.34-.16*f);
 float y=p.y-base;float u=x*2.2+warp*1.6;float ray=.35+.65*n2(vec2(u*9.,f*7.));ray*=.5+.7*n2(vec2(u*31.,f*3.+y*.7));float len=.13+.2*n2(vec2(u*2.7,f+40.));
 float a=sm(-.030,.026,y)*exp(-max(y,0.)/len)*ray;float pres=sm(.28,.62,n2(vec2(x*1.15+f*4.1,f*5.7)));float h=max(y,0.)/len;
 vec3 q=mix(vec3(.10,1.,.42),vec3(.05,.62,.62),sm(.3,1.4,h));q=mix(q,vec3(.62,.13,.72),sm(1.1,2.7,h));q+=vec3(.55,.1,.35)*sm(.035,-.01,y)*.6;c+=q*a*pres*(1.15-f*.13);}return c;}
vec3 sky(vec2 p){float y=p.y+.62;vec3 c=mix(vec3(.010,.050,.075),vec3(.003,.007,.030),sm(-.0,1.25,y));c+=vec3(.012,.05,.05)*exp(-max(y,0.)*3.6);c+=aur(p)*.50;return c;}
float hill(float x,float s){float m=1.-abs(fract(x*.62+h1(s)*.9)*2.-1.);return ridge(vec2(x*1.9+s,s*1.7))*.20+pow(m,1.25)*.24*(.6+.4*h1(s+2.))+ridge(vec2(x*7.1+s*2.,s))*.045;}
vec3 land(vec2 p,out float hit){vec3 c=vec3(0);hit=0.;for(int i=0;i<4;i++){float f=float(i),s=3.1+f*7.7,x=p.x*(1.15-f*.12);float base=-.535-f*.026,h=base+hill(x,s)*(.92-f*.2);if(p.y<h){float e=.006;float gx=(hill(x+e,s)-hill(x-e,s))/(2.*e);float d=(h-p.y);vec2 q=vec2(x*7.+s,p.y*7.);vec2 dg=rot(.62*sign(gx+.001))*q;float rock=ridge(dg*vec2(1.5,.7)+fbm(q)*.5);float slope=fbm(q*2.3+rock)*1.1-rock*.72+gx*.2;float snow=sm(.10,.34,slope+.22-d*1.05);vec3 lit=vec3(.11,.27,.27)*(.35+.95*sm(.25,-.45,gx*.8+rock-.55));vec3 r=vec3(.010,.022,.032);vec3 g=mix(r,lit,snow*.85);c=mix(g,vec3(.012,.05,.06),.62-f*.19);hit=1.;}}return c;}
float pines(vec2 p,float den,float hgt,float s){float m=0.;for(int k=-1;k<=1;k++){float c=floor(p.x*den)+float(k),r=h1(c+s),x=(c+.5+(h1(c*3.1+s)-.5)*.8)/den,H=hgt*(.45+.75*r),y=p.y/H;if(y>0.&&y<1.){float t=fract(y*7.);float w=(1.-y)*(.17+.1*(1.-t))*H*(1.+.3*n2(vec2(p.x*300.,p.y*400.)));m=max(m,sm(w,w*.75,abs(p.x-x)));}}return m;}
vec3 scene(vec2 p,vec2 uv){p=mix(p,p*1.36-vec2(0.,.20),wide);float shore=-.60;vec3 c;if(p.y>shore){c=sky(p);float h;vec3 l=land(p,h);c=mix(c,l,h);}
 else{float d=shore-p.y;float w=(fbm(vec2(p.x*5.,d*60./(1.+d*7.)))-.5);vec2 q=vec2(p.x+w*.05*(1.+d*4.),shore+d*1.25+w*.03);float h;c=sky(q);vec3 l=land(q,h);c=mix(c,l,h)*vec3(.55,.68,.72);float ice=sm(.48,.7,fbm(vec2(p.x*3.,d*22./(1.+d*3.))));c=mix(c,vec3(.05,.15,.16)+aur(q)*.25,ice*.5);float cr=ridge(vec2(p.x*3.4,d*15./(1.+d*4.))+4.);c+=vec3(.08,.2,.2)*sm(.62,.9,cr)*.6;}
 float t=pines(vec2(p.x,p.y-shore+.008-.02*n2(vec2(p.x*3.,1.))),26.,.085,1.);c=mix(c,vec3(.004,.012,.017),t);
 float edge=sm(.12,.52,abs(p.x)/(.5+wide*.42));float fy=-.80+.10*edge+.02*fbm(vec2(p.x*4.,3.));t=pines(vec2(p.x,p.y-fy),9.,.12+.19*edge,8.);float g=sm(fy+.012,fy,p.y+.02*n2(vec2(p.x*20.,2.)));vec3 sn=mix(vec3(.012,.05,.055),vec3(.07,.19,.18),fbm(p*vec2(5.,14.)));c=mix(c,vec3(.003,.009,.013),t);c=mix(c,sn,g);return c;}`,
// Between the cloud decks of Jupiter
jupiter: `
float deck(vec2 p,float s){float x=p.x;float b=0.,a=.5;vec2 q=vec2(x*1.7+s*3.1,s*5.3);for(int i=0;i<7;i++){float n=n2(q);n=1.-abs(n*2.-1.);b+=a*(1.-n*n*.9);q=M2*q*2.1+3.3;a*=.48;}return b;}
float puff(vec2 p,float s){vec2 q=p*3.4+s*11.;q+=vec2(fbm(q*.8),fbm(q*.8+9.))*1.1;float a=.5,v=0.;for(int i=0;i<7;i++){v+=a*(1.-abs(n2(q)*2.-1.));q=M2*q*2.07+5.;a*=.52;}return v;}
vec3 scene(vec2 p,vec2 uv){float y=uv.y;vec3 hi=rgb(0x2a1420),mid=rgb(0x8e4630),low=rgb(0xe39a5c);vec3 c=mix(low,mid,sm(.30,.62,y));c=mix(c,hi,sm(.52,1.02,y));vec2 sun=vec2(.17+wide*.3,.02);float ds=length((p-sun)*vec2(1.,1.25));c+=rgb(0xffcf8a)*exp(-ds*5.2)*.55;
 float st=fbm(vec2(p.x*1.1+fbm(p*2.)*.8,p.y*9.));c=mix(c,mix(rgb(0xf0b98a),rgb(0x6d3040),y)*.8,sm(.5,.74,st)*.4*sm(.42,.6,y));
 vec4 m=orb(p,vec2(-.29-wide*.35,.56-wide*.26),.052,vec3(1.,-.55,.35),rgb(0xe8d9b8),rgb(0xa08a63),0.,4.);c=mix(c,m.rgb*.9+mid*.12,m.a*.9);m=orb(p,vec2(.33+wide*.38,.66-wide*.3),.022,vec3(-.4,-.8,.4),rgb(0xc9b7a0),rgb(0x8d6f58),0.,9.);c=mix(c,m.rgb*.8+hi*.2,m.a*.85);
 for(int i=0;i<7;i++){float f=float(i),k=f/6.;float sc=.75+k*.75;vec2 q=vec2(p.x/sc+f*2.3,p.y/sc);float base=mix(.44,.02,pow(k,.85));float side=(.10+.16*k)*sm(.05,.5,abs(p.x)/(1.+wide*.9));float h=base+side-.14+deck(q,f)*(.13+.11*k)-.03;float pf=puff(q,f);float d=(h-y)+(pf-.5)*.055*(1.+k);
  float a=sm(0.,.012+.016*(1.-k),d);vec2 e=vec2(.022,.03);float pl=puff(q+e,f);float light=clamp(.5+(pf-pl)*2.6,0.,1.);float rim=exp(-max(d,0.)*(16.-k*5.));
  vec3 lit=mix(rgb(0xffd9a6),rgb(0xd98a55),k),sh=mix(rgb(0xb0644a),rgb(0x33131c),pow(k,.8));vec3 g=mix(sh,lit,light*(.30+.62*rim));g+=rgb(0xffe6bd)*rim*light*.22*(1.-k*.5);g=mix(g,rgb(0xe9a56c),(1.-k)*.42);g*=1.-.28*sm(0.,.5,d)*k;c=mix(c,g,a);}
 return c*.86;}`,
// Out in the solar system, lit by the Sun you are launching from
solar: `
float rock(vec2 p,vec2 c,float r,float s,out vec3 n){vec2 q=(p-c)/r;float a=atan(q.y,q.x);float R=.78+.32*n2(vec2(cos(a),sin(a))*1.3+s*7.);float d=length(q)/R;float z=sqrt(max(0.,1.-d*d));vec2 b=vec2(fbm(q*3.+s)-fbm(q*3.+s+vec2(.12,0)),fbm(q*3.+s)-fbm(q*3.+s+vec2(0,.12)));n=normalize(vec3(q/R,z)+vec3(b,0.)*5.);return sm(1.,.93,d);}
vec3 scene(vec2 p,vec2 uv){float r=length(p);vec3 c=mix(vec3(.010,.012,.030),vec3(.003,.004,.014),sm(.2,1.,r));float neb=fbm(p*1.6+fbm(p*2.4)*1.1+3.);c+=mix(vec3(.03,.02,.07),vec3(.0,.05,.07),n2(p*1.3+4.))*sm(.42,.85,neb)*.8;
 float a=atan(p.y,p.x);vec2 dir=p/max(r,1e-4);float ray=.62+.55*fbm(dir*1.7+vec2(r*1.1,4.))+.35*(fbm(dir*4.2+vec2(3.,r*.8))-.5);c+=vec3(1.,.40,.09)*exp(-r*6.4)*1.05*ray;c+=vec3(.75,.22,.05)*exp(-r*2.7)*.085*ray;
 vec2 sp=mix(vec2(.27,.50),vec2(.60,.27),wide);float sr=mix(.115,.135,wide);mat2 T=rot(.42);vec2 q=T*(p-sp)/sr;float ry=q.y/.27,rr=length(vec2(q.x,ry));vec3 L=normalize(vec3(-sp,.22));
 float ring=sm(1.32,1.36,rr)*sm(2.32,2.27,rr)*(1.-.85*sm(.03,.0,abs(rr-1.93)));float gr=.45+.55*n2(vec2(rr*26.,1.))*n2(vec2(rr*71.,4.)+.3);vec3 rc=mix(rgb(0xcaa77c),rgb(0xf0dcb4),n2(vec2(rr*9.,2.)))*gr*.62;float shd=sm(.8,1.05,length(q-dot(q,normalize(T*(sp)))*normalize(T*(sp))))+step(dot(q,T*sp),0.);rc*=clamp(shd,.05,1.);
 if(q.y>0.)c=mix(c,rc,ring*.92);vec4 b=orb(p,sp,sr,L,rgb(0xf3d8a4),rgb(0xb7824f),7.,3.);c=mix(c,b.rgb,b.a);if(q.y<=0.)c=mix(c,rc,ring*.92);
 vec2 e=mix(vec2(-.42,-.72),vec2(-.80,-.40),wide);b=orb(p,e,mix(.30,.34,wide),normalize(vec3(-e,.16)),rgb(0x1f4f98),rgb(0x9fc3dc),5.,12.);c=mix(c,b.rgb*.62,b.a);float ed=length(p-e)/mix(.30,.34,wide);c+=vec3(.1,.35,.8)*exp(-max(ed-1.,0.)*26.)*step(1.,ed)*sm(-.2,.9,dot(normalize(p-e),normalize(-e)))*.30;
 e=mix(vec2(-.33,.36),vec2(-.52,.30),wide);b=orb(p,e,.030,normalize(vec3(-e,.25)),rgb(0xd96a3c),rgb(0x8a3522),0.,5.);c=mix(c,b.rgb,b.a);e=mix(vec2(.36,-.33),vec2(.44,-.17),wide);b=orb(p,e,.022,normalize(vec3(-e,.25)),rgb(0xd8d2c4),rgb(0x8f8778),0.,8.);c=mix(c,b.rgb,b.a);
 for(int i=0;i<150;i++){float f=float(i),u=h1(f+.5)*2.-1.;float d=h1(f*1.7+3.);vec2 q=vec2(u*(.62+wide*.5),-.52+wide*.16+u*(.13+.05*wide)*-1.+(h1(f*2.3)+h1(f*5.1)-1.)*(.09+.08*d));float s=.0022+.0045*d+pow(h1(f*7.7),9.)*.034;if(length(p-q)<s*1.5){vec3 n;float m=rock(p,q,s,f,n);vec3 l=normalize(vec3(-q,.25));vec3 k=mix(rgb(0x9a7c66),rgb(0x6d6470),h1(f*3.))*(sm(-.1,.9,dot(n,l))*1.1+.015);c=mix(c,k,m);}}
 return c;}`,
// A star nursery: towers of dust with new stars switching on
nursery: `
float tower(vec3 q){float d=9.;for(int i=0;i<4;i++){float f=float(i);vec2 b=i==0?vec2(-.36-wide*.30,.10):i==1?vec2(-.15-wide*.42,-.32):i==2?vec2(.40+wide*.28,-.06):vec2(.20+wide*.42,-.40);float w=i==0?.105:i==1?.075:i==2?.12:.07;float y=q.y-b.y;float bend=b.x+.05*sin(q.y*4.+f*2.)+(fbm(vec2(q.y*3.,f*5.))-.5)*.13+y*.06*(f<2.?1.:-1.);float r=w*(1.+max(-y,0.)*1.25);float e=length(vec2(q.x-bend,q.z*.8))-r;e=max(e,y-.0+length(q.xz-vec2(bend,0.))*.7);d=min(d,e);}return min(d,(q.y+.66+wide*.16)*.9);}
float dens(vec3 q){vec3 w=q*3.3;w+=vec3(fbm3(w*.7),fbm3(w*.7+5.),fbm3(w*.7+9.))*1.5;float n=fbm3(w)+.35*(fbm3(w*3.1)-.5);return clamp(-(tower(q)*9.)+(n-.5)*4.6,0.,1.);}
vec3 scene(vec2 p,vec2 uv){p=mix(p,p*1.34-vec2(0.,.17),wide);vec2 q=p*1.5;q+=vec2(fbm(q+3.),fbm(q+8.))*.9;float a=fbm(q*1.3),b=fbm(q*2.1+7.);vec3 c=mix(vec3(.004,.030,.050),vec3(.012,.13,.15),sm(.28,.78,a));c+=vec3(.02,.26,.24)*pow(sm(.35,.85,b),2.)*.8;c+=vec3(.36,.10,.12)*pow(sm(.42,.9,fbm(q*1.7+21.)),2.)*.8;c*=.34+.52*sm(-.7,.55,p.y);vec2 g=mix(vec2(.2,.72),vec2(.5,.45),wide);c+=vec3(.10,.42,.50)*exp(-length(p-g)*2.7)*.45;
 float T=1.;vec3 S=vec3(0);vec3 L=normalize(vec3(g-vec2(0.,-.1),.42));for(int i=0;i<46;i++){vec3 r=vec3(p,.34-float(i)*.0155);float d=dens(r);if(d>.01){float s=0.;for(int k=1;k<=5;k++)s+=dens(r+L*float(k)*.026);float l=exp(-s*2.5);float up=sm(-.75,.35,p.y);vec3 k=mix(vec3(.030,.011,.016),vec3(.95,.40,.15),l*(.25+.75*up));k+=vec3(.10,.42,.44)*pow(l,3.)*.55*up;k+=vec3(.10,.03,.03)*(1.-l)*up*.5;float t=exp(-d*.62);S+=T*k*(1.-t);T*=t;if(T<.02)break;}}
 c=c*T+S*.72;for(int i=0;i<9;i++){float f=float(i);vec2 s=vec2((h1(f+2.)-.5)*(1.+wide*.9),-.55+h1(f*3.1+1.)*1.35);float d=length(p-s),z=.0016+.0026*h1(f*5.);vec2 e=abs(p-s);c+=mix(vec3(.6,.85,1.),vec3(1.,.8,.55),h1(f*9.))*(z*z/(d*d+z*z*.3)*.22+exp(-e.x*420.)*exp(-e.y*34.)*.4+exp(-e.y*420.)*exp(-e.x*34.)*.4);}
 return c;}`,
// Looking along the disc of our own galaxy
galaxy: `
vec3 scene(vec2 p,vec2 uv){vec2 q=rot(mix(.95,.30,wide))*p;float w=fbm(q*2.1+4.)-.5;float y=q.y+w*.16;float core=exp(-dot(q*vec2(.95,1.9),q*vec2(.95,1.9))*3.4);float band=exp(-y*y*(26.-13.*core));
 vec3 c=vec3(.002,.002,.010);c+=vec3(.008,.009,.030)*fbm(p*2.);float cl=fbm(q*vec2(3.2,5.)+w*2.);float fine=fbm(q*17.+cl*3.);vec3 warm=mix(vec3(.24,.20,.36),vec3(.95,.58,.30),core);c+=warm*band*(.05+1.15*cl*cl)*(.45+.95*fine)*.50;c+=vec3(1.,.66,.36)*core*core*band*.20;
 vec2 d=q*vec2(2.1,4.6);d+=vec2(fbm(d*1.1+2.),fbm(d*1.1+7.))*1.7;float du=ridge(d*.72+3.)*.8+fbm(d*2.2)*.62;float lane=sm(.40,.72,du)*exp(-y*y*52.)*1.3;float wisps=sm(.55,.95,ridge(d*1.4+11.))*exp(-y*y*17.)*.55;c*=1.-clamp(lane+wisps,0.,.95);c+=vec3(.10,.030,.012)*lane*band*.22;
 for(int i=0;i<9;i++){float f=float(i);vec2 s=vec2((h1(f+4.)-.5)*(1.7+wide*.5),(h1(f*2.7)-.5)*.17);float r=length((q-s)*vec2(1.,1.3))+(fbm(q*16.+f)-.5)*.045;c+=vec3(.85,.10,.24)*sm(.026+.012*h1(f*6.),.0,r)*.30;}
 for(int k=0;k<3;k++){float g=k==0?230.:k==1?140.:70.;vec2 i=floor(q*g),fr=fract(q*g)-.5;float r=h2(i+float(k)*31.);float th=mix(.985,.55,band*(1.-clamp(lane*1.2,0.,1.)))+float(k)*.012;vec2 off=(h22(i+3.)-.5)*.6;float s=sm(.26-.05*float(k),0.,length(fr-off));c+=mix(vec3(.65,.78,1.),vec3(1.,.78,.52),h2(i+9.))*s*step(th,r)*(.10+.42*pow(h2(i+5.),6.))*(1.+float(k)*.5);}
 return c;}`,
// The deep field: every smudge is a galaxy
universe: `
vec3 gal(vec2 p,vec2 id,float cell,float s,float th){vec3 c=vec3(0);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=id+vec2(a,b);float r=h2(g+s);if(r<th)continue;vec2 o=(g+.5+(h22(g+s+3.)-.5)*.8)*cell;vec2 q=rot(h2(g+s+5.)*6.3)*(p-o);float t=.22+.78*h2(g+s+7.);q.y/=t;float R=cell*(.07+.24*pow(h2(g+s+11.),3.));float d=length(q)/R;if(d>4.)continue;float kind=h2(g+s+13.);vec3 k=kind<.42?vec3(1.,.60,.32):kind<.8?vec3(.50,.70,1.):vec3(1.,.86,.72);float core=exp(-d*3.6)*1.5;float disc=exp(-d*1.5);if(kind>.42){float an=atan(q.y,q.x);float arm=.5+.5*cos(an*2.-log(d+.08)*4.6+h2(g+s+17.)*6.);disc*=mix(.28,1.25,arm*sm(.1,.5,d))*(.6+.8*fbm(q/R*3.2+r*40.));}else disc*=.42;c+=(k*disc*.62+vec3(1.,.82,.6)*core*.75)*(.35+.65*h2(g+s+19.));}return c;}
vec3 scene(vec2 p,vec2 uv){vec2 q=p*1.35;q+=vec2(fbm(q*1.2+1.),fbm(q*1.2+6.))*.8;float f=ridge(q*1.15+2.),g=ridge(q*2.6+9.);vec3 c=vec3(.006,.004,.020);float web=sm(.34,.95,f)*.8+sm(.5,1.,g)*.3;c+=mix(vec3(.13,.03,.22),vec3(.03,.10,.26),n2(p*1.6+3.))*web*.72;c+=vec3(.55,.20,.40)*pow(sm(.55,1.05,f),3.)*.42;
 c+=gal(p,floor(p/.34),.34,1.,.40);c+=gal(p,floor(p/.15),.15,40.,.38)*.72;c+=gal(p,floor(p/.066),.066,80.,.42)*.6;c+=gal(p,floor(p/.03),.03,120.,.55)*.5;
 return c;}`,
// Every bubble is another universe
everything: `
vec3 film(float t){return .5+.5*cos(6.28318*(t*vec3(1.,1.22,1.48)+vec3(0.,.33,.62)));}
vec3 bub(vec3 c,vec2 p,vec2 o,float r,float s){vec2 q=(p-o)/r;float d=length(q);if(d>1.)return c;float z=sqrt(1.-d*d),f=pow(1.-z,2.1);vec2 w=q*1.4+vec2(fbm(q*1.6+s),fbm(q*1.6+s+5.))*1.5;float t=.55+1.5*f+.95*fbm(w+s)+q.y*.55;vec3 i=film(t);c=mix(c,c*.82,sm(1.,.9,d));c+=i*(f*.70+.055)*sm(1.,.985,d);c+=i*exp(-pow((d-.965)/.022,2.))*.5;
 vec2 h=(q-vec2(-.40,.50))*rot(.7);float win=sm(.17,.11,abs(h.x))*sm(.27,.18,abs(h.y+h.x*h.x*1.4));c+=vec3(1.,.93,.86)*win*.55*(.6+.4*z);h=(q-vec2(.46,-.55))*rot(.7);win=sm(.10,.04,abs(h.x))*sm(.20,.10,abs(h.y));c+=vec3(1.,.72,.6)*win*.28;return c;}
vec3 scene(vec2 p,vec2 uv){float y=uv.y;vec3 c=mix(rgb(0xb5586a),rgb(0x4d3a7e),sm(.0,.36,y));c=mix(c,rgb(0x172a5a),sm(.3,.72,y));c=mix(c,rgb(0x0b1534),sm(.68,1.05,y));c*=.80;c+=rgb(0xff9f7a)*exp(-length((p-vec2(.1,-.86+wide*.33))*vec2(.8,1.7))*3.)*.42;for(int i=0;i<40;i++){float f=float(i);vec2 o=(h22(vec2(f,3.))-.5)*vec2(1.2+wide*.9,2.-wide*.9);float r=.015+.055*h1(f+7.);float d=length(p-o)/r;c+=film(h1(f*3.))*sm(1.05,.85,d)*.035+film(h1(f*3.)+.2)*exp(-pow((d-.93)/.13,2.))*.05;}
 for(int i=0;i<26;i++){float f=float(i);vec2 o=(h22(vec2(f*1.7,9.))-.5)*vec2(1.1+wide*.95,1.8-wide*.75);float r=.010+.045*pow(h1(f*2.3+1.),2.);if(length(o)>.24)c=bub(c,p,o,r,f*3.);}
 vec2 W=vec2(wide,wide);c=bub(c,p,mix(vec2(-.40,.55),vec2(-.68,.27),wide),mix(.23,.24,wide),2.);c=bub(c,p,mix(vec2(.42,.36),vec2(.70,-.12),wide),mix(.13,.27,wide),5.);c=bub(c,p,mix(vec2(.36,-.60),vec2(.42,.42),wide),mix(.27,.13,wide),9.);c=bub(c,p,mix(vec2(-.38,-.44),vec2(-.50,-.32),wide),mix(.12,.14,wide),14.);c=bub(c,p,mix(vec2(.14,.76),vec2(-.24,.44),wide),.075,17.);c=bub(c,p,mix(vec2(-.14,-.74),vec2(.36,-.42),wide),.09,21.);return c;}`,
// Your bedroom, late, with the lamp on. 1 unit here is 100 in the game.
room: `
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cy(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
vec3 WP=vec3(-3.4,5.0,-6.);
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){vec2 d=vec2(p.y+4.7,1.);d=U(d,vec2(p.z+6.,2.));d=U(d,vec2(bx(p-vec3(0,-4.35,-5.9),vec3(40.,.36,.12),.05),3.));
 d=U(d,vec2(cy(p-vec3(0,-4.68,.2),6.1,.05)-.03,4.));
 float sx=mix(-3.4,-9.2,wide);vec3 w=p-vec3(sx,5.,-6.);float fr=max(bx(w,vec3(2.0,2.55,.16),.04),-bx(w,vec3(1.72,2.27,.5),.02));fr=min(fr,min(bx(w,vec3(.07,2.3,.10),.02),bx(w,vec3(1.8,.07,.10),.02)));fr=min(fr,bx(w-vec3(0,-2.72,.25),vec3(2.3,.12,.42),.05));d=U(d,vec2(fr,3.));
 for(int s=-1;s<=1;s+=2){vec3 c=w-vec3(float(s)*2.25,-.35,.42);c.z+=.14*sin(c.x*9.+c.y*.5);d=U(d,vec2(bx(c,vec3(.62-.05*sin(c.y*1.2),3.25,.05),.04)*.6,5.));}d=U(d,vec2(length(vec2(w.y-3.0,w.z-.45))-.08+max(abs(w.x)-3.1,0.),6.));
 float hx=mix(3.5,9.0,wide);vec3 h=p-vec3(hx,3.6,-5.45);d=U(d,vec2(bx(h,vec3(2.0,.10,.55),.03),6.));d=U(d,vec2(bx(h-vec3(0,-3.,0),vec3(2.0,.10,.55),.03),6.));
 for(int r=0;r<2;r++){vec3 q=h-vec3(0,float(r)*-3.+.1,0.);float i=clamp(floor((q.x+1.75)/.27),0.,8.+float(r)*2.);float k=h1(i+float(r)*20.+3.);vec3 b=q-vec3(-1.75+.135+i*.27,.62+k*.28,.02+.1*k);d=U(d,vec2(bx(b,vec3(.115,.62+k*.28,.36),.02),20.+i+float(r)*20.));}
 d=U(d,vec2(length((h-vec3(1.35,.62,.05))*vec3(1.,1.,1.))-.52,7.));
 float lx=mix(4.6,5.6,wide);vec3 t=p-vec3(lx,-4.7,-4.2);d=U(d,vec2(bx(t-vec3(0,1.25,0),vec3(1.0,1.25,.85),.06),6.));d=U(d,vec2(bx(t-vec3(0,1.75,.86),vec3(.8,.42,.05),.03),3.));d=U(d,vec2(length(t-vec3(0,1.75,.97))-.09,8.));
 d=U(d,vec2(cy(t-vec3(0,2.62,0),.42,.07)-.03,8.));d=U(d,vec2(cy(t-vec3(0,3.05,0),.09,.45),8.));vec3 sh=t-vec3(0,4.0,0);float sr=.78-.28*(sh.y/.6)*.7;d=U(d,vec2(max(abs(length(sh.xz)-sr)-.03,abs(sh.y)-.62)*.8,9.));
 float bd=mix(-5.6,-6.4,wide);vec3 b=p-vec3(bd,-4.7,-3.0);d=U(d,vec2(bx(b-vec3(0,1.0,0),vec3(2.6,.55,2.9),.12),6.));float qu=bx(b-vec3(.1,1.85,.1),vec3(2.72,.52,2.85),.42)-.05*sin(b.x*3.+sin(b.z*2.))-.04*sin(b.z*4.);d=U(d,vec2(qu*.7,10.));d=U(d,vec2(bx(b-vec3(-1.4,2.6,-1.9),vec3(1.1,.4,.7),.38)*.8,11.));
 d=U(d,vec2(length((b-vec3(1.6,2.75,.2))*vec3(1.,1.05,1.))-.62,12.));d=U(d,vec2(length(b-vec3(1.68,3.55,.3))-.46,12.));for(int s=-1;s<=1;s+=2)d=U(d,vec2(length(b-vec3(1.68+float(s)*.38,3.95,.22))-.19,12.));
 return d;}
vec3 nor(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shd(vec3 p,vec3 l,float m,float k){float r=1.,t=.05;for(int i=0;i<46;i++){float h=map(p+l*t).x;r=min(r,k*h/t);t+=clamp(h,.03,.5);if(r<.01||t>m)break;}return clamp(r,0.,1.);}
vec3 scene(vec2 p,vec2 uv){float H=mix(27.5,23.5,wide);vec2 f=(uv-vec2(.5,.47))*vec2(H*R.x/R.y,H);vec3 ro=vec3(0.,1.2,34.),rd=normalize(vec3(f.x,f.y,-6.)*vec3(1.,1.,1.)-ro);
 float t=20.;vec2 h;for(int i=0;i<150;i++){h=map(ro+rd*t);if(h.x<.002*t*.2||t>60.)break;t+=h.x*.85;}vec3 q=ro+rd*t,n=nor(q);float m=h.y;float sx=mix(-3.4,-9.2,wide);vec2 w=q.xy-vec2(sx,5.);
 vec3 a=vec3(.3);if(m==1.){vec2 g=vec2(q.x,q.z);float b=floor(g.x/.85);float gr=fbm(vec2(g.x*7.,g.y*.7+b*9.));a=mix(rgb(0x6b3d22),rgb(0x9c6236),gr)*(.75+.4*h1(b+3.));a*=.35+.65*sm(0.,.035,abs(fract(g.x/.85)-.0)*.85)*sm(0.,.035,abs(1.-fract(g.x/.85))*.85);}
 else if(m==2.){a=rgb(0x5d7d92);float s=fract(q.x/1.1);a=mix(a,rgb(0x6d8fa3),sm(.02,.0,abs(s-.5)-.24));vec2 c=vec2(floor(q.x/1.1),floor(q.y/1.1));vec2 o=fract(vec2(q.x,q.y+.55*mod(c.x,2.))/1.1)-.5;o.x=fract(q.x/1.1)-.5;a=mix(a,rgb(0xc9c08f),sm(.10,.07,length(o)+.035*cos(atan(o.y,o.x)*5.))*.55);
  vec2 po=q.xy-vec2(mix(3.4,3.9,wide),8.6-wide*2.2);if(abs(po.x)<1.45&&abs(po.y)<1.85){a=rgb(0xe9ddc0);if(abs(po.x)<1.28&&abs(po.y)<1.68){a=mix(rgb(0x17324f),rgb(0xc4553a),sm(1.2,-1.6,po.y));float d=length(po-vec2(0,.25));a=mix(a,rgb(0xf0c36a),sm(.72,.70,d));float ri=length(vec2(po.x*.94+(po.y-.25)*.34,((po.y-.25)-po.x*.34)*4.));a=mix(a,rgb(0xe9ddc0),sm(.06,.03,abs(ri-1.12))*step(.0,.7-d+step(po.y-.25,po.x*.34)));a=mix(a,rgb(0x12222f),step(po.y,-1.0+.18*sin(po.x*3.)));}}}
 else if(m==3.)a=rgb(0xd9d2c2);else if(m==4.){float r=length(q.xz-vec2(0.,.2));a=r>5.5?rgb(0xb8483a):r>4.9?rgb(0xe8d6b0):r>3.4?rgb(0x355c6b):r>3.0?rgb(0xe8d6b0):rgb(0xb8483a);a*=.75+.5*n2(q.xz*22.);}
 else if(m==5.)a=rgb(0xb0533c);else if(m==6.)a=mix(rgb(0x8a5a34),rgb(0xb07a48),fbm(vec2(q.x*1.2,q.y*9.+q.z*9.)));else if(m==7.){a=mix(rgb(0x2f6da8),rgb(0x5f9a55),sm(.5,.54,fbm(q.xy*2.6+3.)));}else if(m==8.)a=rgb(0xc99a45);else if(m==9.)a=rgb(0xf6e2b8);else if(m==10.){vec2 g=floor(q.xz/.95);a=mod(g.x+g.y,2.)<.5?rgb(0x3f6f8f):rgb(0xd8cdb2);if(mod(g.x,3.)<.5)a=rgb(0xc8853a);}else if(m==11.)a=rgb(0xe6e0d2);else if(m==12.)a=rgb(0xa8743f)*(.7+.5*n2(q.xy*30.));else{float k=h1(m*3.7);a=k<.2?rgb(0xb23b2e):k<.4?rgb(0x2f5f86):k<.6?rgb(0xd2a13f):k<.8?rgb(0x4f7a52):rgb(0xd8cbb0);float hh=fract(q.y*1.3);a*=hh>.42&&hh<.5?1.5:1.;}
 vec3 L=vec3(mix(4.6,5.6,wide),-.75,-4.2)-vec3(0,0.,0.);vec3 l=L-q;float d=length(l);l/=d;float s=shd(q+n*.02,l,d-1.05,9.);float up=sm(.15,.95,abs(l.y)+.12);vec3 c=a*vec3(1.,.55,.22)*max(dot(n,l),0.)*s*46./(d*d+3.)*mix(.45,1.,up);
 vec3 fl=normalize(vec3(-.25,.55,.8));c+=a*vec3(.09,.13,.24)*(.55+.45*dot(n,fl))*1.25;vec3 ml=normalize(vec3(sx,7.,-9.)-q);c+=a*vec3(.2,.32,.6)*max(dot(n,ml),0.)*.25;float ao=clamp(map(q+n*.35).x/.35,0.,1.)*.55+.45;c*=ao;c+=a*vec3(1.,.5,.2)*.045*exp(-d*.12);
 if(m==9.)c=vec3(1.,.70,.34)*(.75+.5*sm(.9,-.7,abs(q.y+.7)));
 if(m==2.&&abs(w.x)<1.74&&abs(w.y)<2.29){c=mix(vec3(.03,.075,.16),vec3(.006,.014,.05),sm(-2.,2.4,w.y));c+=vec3(.8,.9,1.)*step(.9965,h2(floor(w*26.)))*.6;float md=length(w-vec2(.75,1.15));c+=vec3(.95,.95,.85)*(sm(.40,.38,md)*(.75+.3*fbm(w*4.))+exp(-md*2.4)*.12);float hl=-1.25+.35*fbm(vec2(w.x*1.4,2.));c=mix(c,vec3(.006,.012,.025),sm(hl+.03,hl,w.y));vec2 hh=floor(w*4.2);if(w.y<-1.5&&h2(hh+4.)>.7&&length(fract(w*4.2)-.5)<.22)c=vec3(.9,.55,.2);}
 return pow(c,vec3(.93));}`,
// Snowy village at blue hour
globe: `
float tri(vec2 p,float w,float h){return max(abs(p.x)/w+p.y/h-1.,-p.y);}
vec4 pine(vec2 p,float h,float s){float y=p.y/h;if(y<0.||y>1.||abs(p.x)>h*.4)return vec4(0);float t=fract(y*6.);float w=(1.-y)*(.20+.13*(1.-t))*h*(.9+.25*n2(vec2(p.x*200./h*.2,y*60.)));float m=sm(w,w*.88,abs(p.x));float sn=sm(.35,.9,t+.5*n2(p*90./h*.2+s)-.12)*sm(.2,-.6,p.x/w-.4);vec3 c=mix(vec3(.010,.035,.055),vec3(.32,.46,.66),sn*.8);return vec4(c,m);}
vec4 house(vec2 p,float w,float s){float h=w*(.62+.25*h1(s)),r=w*.72;vec4 o=vec4(0);if(abs(p.x)<w*.5&&p.y>-w&&p.y<h){vec3 k=h1(s*3.)<.4?rgb(0x6d3b34):h1(s*3.)<.7?rgb(0x4a5668):rgb(0x7a6a55);o=vec4(k*.34*(.85+.25*step(.5,fract(p.y/w*13.))),1);vec2 g=vec2(p.x/w*3.+1.5,p.y/w*2.6-.35);vec2 i=floor(g),f=fract(g)-.5;if(i.y>=0.&&i.y<=1.&&i.x>=0.&&i.x<=2.&&h1(s*7.+i.x+i.y*3.)>.18){float wd=max(abs(f.x)-.24,abs(f.y)-.30);if(wd<.05)o.rgb=vec3(.42,.50,.62)*.6;if(wd<0.)o.rgb=vec3(1.35,.72,.24)*(1.-.35*length(f))*(min(abs(f.x),abs(f.y))<.025?.35:1.);}}
 float rf=tri(p-vec2(0,h),w*.62,r);if(rf<0.){float sn=tri(p-vec2(0,h),w*.62,r)+.0;o=vec4(mix(vec3(.30,.42,.62),vec3(.52,.62,.80),sm(-.5,0.,rf)*.6+.4*n2(p*40./w*.1)),1);if(p.y-h<w*.05)o.rgb*=.55;}
 if(abs(p.x-w*.24)<w*.07&&p.y>h&&p.y<h+r*.92&&rf>0.)o=vec4(p.y>h+r*.85?vec3(.5,.6,.78):vec3(.06,.05,.06),1);return o;}
vec3 scene(vec2 p,vec2 uv){p*=1.+wide*.32;float Y=p.y-wide*.20;vec3 c=mix(rgb(0xd99a8c),rgb(0x5f6fa6),sm(-.52,-.22,Y));c=mix(c,rgb(0x22386f),sm(-.30,.32,Y));c=mix(c,rgb(0x0c1738),sm(.2,1.,Y));c*=.62;float cl=fbm(vec2(p.x*1.5,p.y*4.6)+fbm(p*2.)*.8);c=mix(c,mix(rgb(0x8f86b0),rgb(0x1c2c58),sm(-.4,.5,Y))*.62,sm(.46,.8,cl)*.6);
 for(int i=0;i<3;i++){float f=float(i);float h=-.40-f*.035+.17*fbm(vec2(p.x*(1.5+f*.6)+f*7.,f*3.));if(Y<h){float t=fbm(p*vec2(18.,26.)+f);float tr=sm(.42,.62,fbm(p*vec2(46.,30.)+f*8.)+(h-Y)*1.2-.05*f);vec3 s=mix(vec3(.20,.27,.45),vec3(.10,.16,.31),f*.4)*(.8+.35*t);c=mix(s,vec3(.020,.042,.085),tr*.75);c=mix(c,vec3(.20,.22,.36),.42-f*.16);}}
 for(int k=0;k<2;k++){float kk=float(k),n=5.+kk*-1.,gy=-.485-kk*.085;float sx=.215+kk*.07;for(int i=-6;i<=6;i++){float f=float(i),s=f+kk*17.+30.;float x=f*sx+(h1(s)-.5)*sx*.35+kk*.09;float w=sx*(.52+.2*h1(s*2.));if(k==1&&abs(x)<.13+wide*.05)continue;float y0=gy+.02*sin(x*5.+kk*2.);if(h1(s*5.)>.34){vec4 H=house(vec2(p.x-x,Y-y0),w,s);c=mix(c,H.rgb*(k==0?.85:1.),H.a);}else{vec4 P=pine(vec2(p.x-x,Y-y0+.01),sx*(1.15+.5*h1(s*9.)),s);c=mix(c,P.rgb,P.a);}vec4 P=pine(vec2(p.x-x-sx*.5,Y-y0+.012),sx*(.75+.45*h1(s*4.)),s);c=mix(c,P.rgb,P.a);}
  float g=gy+.018*sin(p.x*5.+kk*2.)+.012*fbm(vec2(p.x*9.,kk));if(Y<g){float d=g-Y;vec3 s=mix(vec3(.30,.40,.62),vec3(.15,.22,.42),sm(0.,.16,d))*(.86+.25*fbm(vec2(p.x*7.,d*30.)));float gl=0.;for(int i=-6;i<=6;i++){float f=float(i),q=f+kk*17.+30.;float x=f*sx+(h1(q)-.5)*sx*.35+kk*.09;if(h1(q*5.)>.34&&!(k==1&&abs(x)<.13+wide*.05))gl+=exp(-pow((p.x-x)/(sx*.30),2.)-d*22.);}s+=vec3(.95,.42,.10)*gl*.42;c=s;}}
 float g=-.70+.05*cos(p.x*3.2)+.09*sm(.15,.6,abs(p.x)/(1.+wide*.8))+.012*fbm(vec2(p.x*7.,3.));if(Y<g){float d=g-Y;c=mix(vec3(.36,.46,.68),vec3(.10,.15,.32),sm(0.,.26,d))*(.85+.28*fbm(vec2(p.x*5.,d*14.)+2.));float pth=abs(p.x+.05*sin(d*20.))-.035-d*.34;c=mix(c,c*vec3(.66,.70,.80),sm(.02,-.02,pth)*.7);}
 for(int i=0;i<2;i++){float f=float(i),x=(f*2.-1.)*(.43+wide*.42);vec4 P=pine(vec2(p.x-x,Y+.80),.52+.09*f,f+60.);c=mix(c,P.rgb,P.a);}
 return c;}`,
// Go outside: the sea at sunset
phone: `
vec3 sky(vec2 p,float hz,vec2 s){float y=p.y-hz;vec3 c=mix(rgb(0xffb35a),rgb(0xe8604f),sm(.0,.20,y));c=mix(c,rgb(0x8a3f6e),sm(.13,.44,y));c=mix(c,rgb(0x2e2a63),sm(.36,.80,y));c=mix(c,rgb(0x12163c),sm(.7,1.25,y));c*=.74;float d=length((p-s)*vec2(1.,1.12));c+=rgb(0xffc56a)*exp(-d*4.8)*.62;
 for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(p.x*(1.1+f*.5),y*(3.4-f*.7))*1.25+f*9.;q+=vec2(fbm(q*1.1+f),fbm(q*1.1+4.))*1.0;float a=fbm(q),b=fbm(q+vec2(.0,.16)+(s-p)*.12);float m=sm(.47,.74,a)*sm(.02,.12,y)*(1.-.25*f);float l=clamp(.5+(a-b)*4.2,0.,1.);vec3 k=mix(mix(rgb(0x6b2f55),rgb(0x1e1c49),sm(.1,.75,y)),mix(rgb(0xffb15e),rgb(0xc8506a),sm(.05,.65,y)),l*exp(-y*.55));c=mix(c,k*.86,m*.86);}
 return c+rgb(0xfff0c0)*sm(.047,.043,d)*1.2;}
vec3 scene(vec2 p,vec2 uv){float hz=mix(-.44,-.27,wide);vec2 s=vec2(.11+wide*.2,hz+.062);vec3 c;if(p.y>hz){c=sky(p,hz,s);float i=hz+.012+.05*fbm(vec2(p.x*3.+2.,1.))*sm(-.02,-.5,p.x);if(p.y<i&&p.x<-.05)c=mix(rgb(0x4a2a55),rgb(0xc05a58),.25)*.5;}
 else{float d=hz-p.y,z=.055/(d+.004);vec2 w=vec2(p.x*z*9.,z*22.);float h=fbm(w),hx=fbm(w+vec2(.12,0.))-h,hy=fbm(w+vec2(0.,.12))-h;vec2 r=vec2(p.x+hx*.5,hz+d*.9+abs(hy)*1.9+.02);c=sky(r,hz,s)*vec3(.62,.60,.72);c=mix(c,rgb(0x1f2450)*.7,sm(0.,.40,d)*.55);float gl=exp(-pow((p.x-s.x)/(.035+d*.42),2.));float sp=sm(.53,.72,h+gl*.10)*gl;c+=rgb(0xffc877)*sp*(.95-.9*sm(.0,.42,d))+rgb(0xff9a55)*gl*.16;
  float sh=-.785+wide*.355+.035*sin(p.x*3.1+1.)+.014*sin(p.x*9.);sh+=.012*fbm(vec2(p.x*8.,2.));float e=p.y-sh;if(e<.035){float fo=sm(.45,.62,fbm(vec2(p.x*24.,e*70.))+sm(.03,.0,abs(e-.012))*.24);c=mix(c,rgb(0xf3c9b4)*.80,fo*sm(.035,.018,e)*sm(-.012,.004,e));}
  if(e<0.){float dd=-e;vec3 sa=mix(rgb(0x9a6458),rgb(0x4e3040),sm(0.,.2,dd))*(.55+.12*n2(p*420.)+.22*fbm(vec2(p.x*9.,dd*34.)));vec3 wet=sky(vec2(p.x,hz+dd*1.9+.03),hz,s)*.55;sa=mix(sa,wet,sm(.085,.0,dd)*.72);float ln=sm(.010,.0,abs(e+.010+.012*n2(vec2(p.x*13.,1.))));sa+=rgb(0xf3c9b4)*ln*.22;c=sa;}}
 return c;}`,
};
