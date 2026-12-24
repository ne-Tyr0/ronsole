// A small WebGL2 renderer: painted meshes, one soft studio light, blurred shadows on a coloured backdrop.
import { Toy, ball, box, hex, spin } from './shapes.js';
const LIN = 'vec3 lin(vec3 c){return pow(c,vec3(2.2));}';
const NOISE = `float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float cid;
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.55+noise(p*2.1+3.)*.28+noise(p*4.3+7.)*.17;}
vec4 cells(vec3 p){vec3 i=floor(p),f=fract(p);vec3 best=vec3(0);float d1=9.,d2=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;vec3 o=.5+.38*(vec3(hash(c),hash(c+31.7),hash(c+71.3))*2.-1.);vec3 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;best=r;cid=hash(c+11.1);}else if(d<d2)d2=d;}return vec4(best,sqrt(d2)-sqrt(d1));}`;
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c;
#ifdef MANY
layout(location=3) in vec4 at; layout(location=4) in vec4 tint; layout(location=5) in vec2 tw;
#endif
uniform mat4 M; uniform vec4 V; uniform vec4 G; uniform vec2 drop; uniform float deep;
out vec3 vN; out vec4 vC; out vec3 vP;
void main(){ vP=p; vC=c; vec3 w; 
#ifdef MANY
 float a=tw.x,b=tw.y; mat3 R=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1)*mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b)); w=R*p*at.w+at.xyz; vN=R*n; vC=tint;
#else
 w=(M*vec4(p,1)).xyz; vN=mat3(M)*n;
#endif
 w.xy=w.xy*G.z+G.xy+drop; w.z*=G.w; float d=1.-w.z/deep; gl_Position=vec4(w.x*V.x+V.z*d,w.y*V.y+V.w*d,-w.z/3000.*d,d); }`;
const FS = `#version 300 es
precision highp float; in vec3 vN; in vec4 vC; in vec3 vP; out vec4 o;
uniform vec3 bg; uniform vec4 mixc; uniform int pat; uniform float T; uniform float alpha; uniform sampler2D map;
uniform sampler2D wood,ink; uniform vec4 board,paint; uniform vec3 pen,pen2; uniform float grain,face;
${LIN} ${NOISE}
vec3 pal(float h){h=fract(h)*7.;return h<1.?vec3(.93,.2,.16):h<2.?vec3(1.,.77,.12):h<3.?vec3(.18,.52,.93):h<4.?vec3(.99,.99,.96):h<5.?vec3(.2,.72,.45):h<6.?vec3(1.,.47,.62):vec3(.98,.5,.12);}
void main(){ vec3 n=normalize(vN),q=normalize(vP); vec3 col=vC.rgb; float sh=vC.a; vec3 L=normalize(vec3(-.45,.72,.62)),H=normalize(L+vec3(0,0,1));
 if(pat==1){ float lon=atan(q.x,q.z),lat=asin(clamp(q.y,-1.,1.)); float w=(fbm(q*9.)-.5)*.16; float land=textureLod(map,vec2(lon/6.28318+.5,lat/3.14159+.5),0.).r+w;
  float edge=smoothstep(.46,.5,land); vec3 sea=mix(vec3(.09,.4,.82),vec3(.25,.68,.93),smoothstep(.2,.47,land)); float dry=smoothstep(.45,.62,fbm(q*3.+4.)+.18*(1.-abs(abs(lat)-.4)*3.));
  vec3 g=mix(vec3(.3,.7,.32),vec3(.93,.77,.42),dry); g=mix(g,vec3(.18,.52,.27),smoothstep(.55,.7,fbm(q*6.))); col=mix(sea,g,edge); sh=mix(.7,.1,edge); col=mix(col,vec3(.97,.98,1),smoothstep(1.12,1.18,abs(lat)+w*.8));
  vec3 cq=q; float ca=T*.03; cq.xz=mat2(cos(ca),sin(ca),-sin(ca),cos(ca))*cq.xz; float cl=smoothstep(.56,.62,fbm(cq*vec3(3.,5.5,3.)+9.)); col=mix(col,vec3(1),cl*.94); sh=mix(sh,.1,cl); }
 else if(pat==2){ float a=fbm(q*4.+vec3(0,T*.12,T*.08)); float b=fbm(q*9.+a*3.-T*.1); col=mix(vec3(1.,.55,.06),vec3(1.,.86,.25),smoothstep(.3,.62,b)); col=mix(col,vec3(1.,.97,.72),smoothstep(.62,.78,a+b*.25)); col=mix(col,vec3(.95,.33,.06),smoothstep(.55,1.,1.-n.z)*.8); sh=2.; }
 else if(pat==3){ float r=length(vP.xz),a=atan(vP.z,vP.x); float s=fbm(vec3(cos(a+T*.9/(r*r+.2)+r*4.)*2.5,sin(a+T*.9/(r*r+.2)+r*4.)*2.5,r*9.)); float k=clamp((r-.75)/.72,0.,1.); col=mix(vec3(1.,.95,.75),vec3(1.,.5,.08),smoothstep(0.,.45,k)); col=mix(col,vec3(.8,.14,.1),smoothstep(.45,1.,k)); col*=.72+s*.62; sh=2.; }
 else if(pat==4){ vec4 c=cells(q*3.4); float e=c.w; col=mix(vec3(.13,.1,.3),vec3(.08,.07,.2),q.y*.5+.5); float web=smoothstep(.2,.0,e)*(.45+.75*noise(q*7.)); col+=web*vec3(.95,.5,.75)*.75; vec4 s=cells(q*11.); float si=cid; float m=smoothstep(.2,.09,length(s.xyz)); col=mix(col,mix(pal(si),vec3(1),.45),m*step(.3,si)); vec4 z=cells(q*5.+2.); float zi=cid; float gl=smoothstep(.27,.02,length(z.xyz)); col+=gl*gl*mix(vec3(1.,.8,.5),vec3(.5,.8,1.),zi); sh=.75; }
 else if(pat==5||pat==6){ vec4 c=cells(q*(pat==5?2.9:4.1)); float e=c.w,id=cid; vec3 b=pal(id*3.7); vec3 bn=normalize(n*.55-c.xyz*1.5); float lit=clamp(dot(bn,L)*.5+.55,0.,1.); 
  if(pat==5){ vec3 inn=mix(b,vec3(1),.25); float sw=fbm(q*8.+id*9.+vec3(0,T*.1,0)); inn=mix(inn,pal(id*9.1),smoothstep(.45,.6,sw)*.8); col=inn*(.5+.6*lit)+pow(max(dot(bn,H),0.),40.)*.8; col=mix(col,vec3(.16,.1,.3),smoothstep(.09,.0,e)*.55); }
  else { col=b*(.42+.72*lit)+pow(max(dot(bn,H),0.),30.)*.6; col*=mix(.45,1.,smoothstep(0.,.16,e)); } sh=.6; }
 else if(pat==7){ float la=q.y*1.02,lo=atan(q.x,q.z); vec3 r=q; float band=sin(la*17.+sin(la*7.)*1.6); float sp=T*.05*(.4+.6*sin(la*9.)); r.xz=mat2(cos(sp),sin(sp),-sin(sp),cos(sp))*r.xz; float tu=fbm(vec3(r.x*3.,q.y*15.,r.z*3.)+fbm(r*5.)*1.7); float b=smoothstep(-.9,.9,band+(tu-.5)*2.6); col=mix(vec3(.72,.40,.24),vec3(.98,.88,.72),b); col=mix(col,vec3(.86,.62,.42),smoothstep(.45,.7,fbm(vec3(r.x*6.,q.y*26.,r.z*6.)))*.6); col=mix(col,vec3(.55,.47,.48),smoothstep(.72,1.,abs(la))*.7); vec2 s=vec2((q.x*cos(.35)-q.z*sin(.35))/.26,(q.y+.36)/.15); float sd=length(s)+(fbm(q*14.)-.5)*.2; if(q.z>0.){ col=mix(col,vec3(1.,.92,.8),smoothstep(1.3,1.1,sd)*.7); col=mix(col,mix(vec3(.70,.18,.10),vec3(.90,.42,.26),smoothstep(.2,.8,fract(sd*2.6))),smoothstep(1.02,.9,sd)); } sh=.12; }
 else if(pat==8){ vec3 w=q*2.3; w+=vec3(fbm(q*3.+T*.02),fbm(q*3.+5.),fbm(q*3.+9.-T*.02))*1.7; float d=fbm(w),e=fbm(w*1.9+4.); col=mix(vec3(.07,.10,.20),vec3(.10,.52,.60),smoothstep(.3,.62,d)); col=mix(col,vec3(.93,.38,.42),smoothstep(.46,.72,e)); col=mix(col,vec3(1.,.80,.50),smoothstep(.60,.80,e+d*.2)); vec4 s=cells(q*4.2); float si=cid,l=length(s.xyz); float tw=.75+.25*sin(T*2.+si*40.); col+=smoothstep(.34,.0,l)*vec3(1.,.72,.45)*.45*step(.35,si); col=mix(col,vec3(1.,.98,.9),smoothstep(.13,.08,l)*step(.35,si)*tw); sh=2.; }
 // Signs. 10: a plank, 11: a slice of log, 12: a soft shadow. ink holds the letters: they are cut in, then painted.
 else if(pat==12){ vec2 h=board.xy*.5-board.w; vec2 e=abs(vP.xy*(board.xy+board.z*2.))-h; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-board.w; float a=smoothstep(board.z,-board.z,d); o=vec4(vec3(.02,.015,.03)*a*alpha,a*alpha); return; }
 else if(pat>=10){ vec2 P=vP.xy; float side=max(0.,face-vP.z),k; bool front=side<(pat==11?.02:.8);
  if(pat==10){ bool up=board.z<0.; vec2 g=((up?P.yx:P)+vec2(side*.5,side))*grain/vec2(760.,439.)+abs(board.zw); col=texture(wood,g).rgb*1.12; k=dot(col,vec3(.4)); vec2 e=vec2(0.,1.2*grain/439.); float dl=dot(texture(wood,g+e).rgb-texture(wood,g-e).rgb,vec3(1.1)); if(up) n.x-=dl; else n.y-=dl; col*=mix(1.,.72,smoothstep(0.,5.,side))*(.92+.24*fract(board.w*7.3)); sh=.12; }
  else { float r=length(P),w=noise(vec3(P*2.2,board.z*50.))-.5,rr=r+w*.13; float ringy=.5+.5*sin(rr*(38.+w*6.)); k=.24-.05*ringy+(noise(vec3(P*60.,3.))-.5)*.03; col=mix(vec3(.93,.76,.52),vec3(.80,.58,.35),ringy*.75); col*=.86+.2*smoothstep(.0,.35,rr); float a=atan(P.y,P.x)-2.2; col*=1.-.55*smoothstep(.022,.0,abs(a+w*.25)*r)*smoothstep(.45,.9,r); float bark=smoothstep(.9,.925,r+w*.03); vec3 bk=vec3(.30,.19,.12)*(.6+.8*noise(vec3(P*17.,vP.z*9.))); col=mix(col,bk,bark); n.xy+=normalize(P+.001)*bark*.4; sh=.1; }
  if(front&&board.x>0.&&pen.x>=0.){ vec2 u=P/board.xy+.5,d=1.5/vec2(textureSize(ink,0)); vec4 m=texture(ink,u,-.7);
#define CUT(x,y) dot(textureLod(ink,u+vec2(x,y)*d,1.).rg,vec2(1))
   vec2 gr=vec2(CUT(1.,0.)-CUT(-1.,0.),CUT(0.,1.)-CUT(0.,-1.)); n=normalize(n+vec3(gr*1.25,0.)); float worn=smoothstep(.05,.13,k); col=mix(col,paint.rgb*(.8+.9*k),paint.a*(.35+.65*worn)); sh=mix(sh,.34,paint.a); col=mix(col,pen*(.86+.6*k),m.r*(.8+.2*worn)); col=mix(col,pen2*(.86+.6*k),m.g); sh=mix(sh,.3,max(m.r,m.g)); }
  n=normalize(n); }
 col=lin(mix(col,mixc.rgb,mixc.a)); vec3 bounce=lin(bg); 
 float d=dot(n,L); vec3 amb=mix(bounce*.75,vec3(1.,.99,.97),n.y*.42+.5); vec3 c=col*(amb*.5+vec3(1.,.97,.92)*smoothstep(-.3,1.,d)*.82);
 float fr=pow(1.-max(n.z,0.),3.); c+=fr*.62*mix(bounce,vec3(1),.42)*(n.y*.4+.6);
 if(sh<1.5){ c+=pow(max(dot(n,H),0.),mix(10.,110.,sh))*sh*.75; c+=smoothstep(.93,.97,dot(n,normalize(vec3(.5,.25,.83))))*sh*.05; } else c=col*1.08;
 float al=alpha; if(pat==9){ float f=pow(1.-max(n.z,0.),2.2); float hl=smoothstep(.976,.986,dot(n,H)); c=mix(lin(mix(vC.rgb,vec3(1),.5)),vec3(1),hl); al=alpha*clamp(.1+f*.75+hl*.85,0.,1.); }
 o=vec4(pow(c,vec3(1./2.2))*al,al); }`;
const QUAD = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.9999,1); }`;
const MASK = `#version 300 es
precision mediump float; out vec4 o; uniform float alpha; void main(){ o=vec4(alpha); }`;
const BLUR = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 d;
void main(){ float a=texture(s,uv).r*.227; a+=(texture(s,uv+d*1.38).r+texture(s,uv-d*1.38).r)*.316; a+=(texture(s,uv+d*3.23).r+texture(s,uv-d*3.23).r)*.07; o=vec4(a); }`;
const BACK = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec3 bg; uniform vec4 V; uniform vec4 G; uniform float px; uniform float flow; uniform float rings; uniform vec2 fuse; uniform vec4 warn; uniform sampler2D a0,b0; uniform mat3 A0,B0; uniform float cross; uniform vec2 px2; uniform float has; uniform float T; uniform vec3 stars; uniform vec4 fall; uniform vec3 fallc; uniform vec2 blow; uniform float shade; uniform float warp; uniform vec4 dust; uniform float both;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// Real stars, sharp on any screen. They hide behind anything bright, and stop at the horizon.
float star(vec2 p){float s=0.;for(int k=0;k<2;k++){float g=k==0?46.:27.;vec2 q=p/g+float(k)*17.3,i=floor(q),f=fract(q)-.5;float r=h(i);if(r>.52){vec2 o=(vec2(h(i+3.1),h(i+8.7))-.5)*.8;float z=(k==0?1.35:.8)*(.45+.75*h(i+5.));float d=length(f-o)*g;s+=smoothstep(z+.7,z-.6,d)*(.35+.65*h(i+9.))*(.78+.22*sin(T*(1.+3.*h(i+2.))+r*90.));}}return s;}
// Snow, dust, embers: soft dots drifting in three sheets.
float dots(vec2 p){float s=0.;for(int k=0;k<3;k++){float f=float(k),z=1.+f*.8;vec2 q=(p-blow*z*.6)/(74.*z)+f*7.7;q.x+=.16*sin(T*.7+q.y*2.+f);vec2 i=floor(q),e=fract(q)-.5;float r=h(i+f*31.);if(r<fall.x){vec2 o=(vec2(h(i+1.7),h(i+6.1))-.5)*.7;float R=fall.y*(.5+r/fall.x*.8)*z;s+=smoothstep(R*1.25,R*(1.-fall.z),length(e-o)*74.*z)*(.95-.22*f);}}return s;}
void main(){ vec2 w=((uv*2.-1.-V.zw)/V.xy-G.xy)/G.z; float r=length(w),e=px/G.z; vec3 c=bg*.4; vec2 p=vec2(uv.x,1.-uv.y)*px2; if(has>0.){ vec2 b=vec2(0.); if(warp>0.) b=vec2(vn(p*.011+T*.16),vn(p*.011-T*.13+7.))-.5; vec3 n=texture(b0,(B0*vec3(p+b*warp*smoothstep(stars.y,stars.y-.2,1.-uv.y),1)).xy).rgb; if(cross<1.) n=mix(texture(a0,(A0*vec3(p,1)).xy).rgb,n,cross); c=mix(c,n,has); } if(stars.x>0.){ float l=dot(c,vec3(.3,.5,.2)); c+=star(p)*stars.x*smoothstep(.42,.14,l)*smoothstep(stars.y,stars.y-.14,1.-uv.y); } if(dust.a>0.){ float a=atan(abs(w.y),abs(w.x)); float d=smoothstep(.22,.5,a)*smoothstep(1.2,.92,a)*smoothstep(330.,430.,r)*smoothstep(1100.,900.,r)*max(both,smoothstep(-60.,60.,w.y)); vec2 q=w*.0052+vec2(T*.03,0.); float f=vn(q)*.55+vn(q*2.1+3.)*.3+vn(q*4.4+8.)*.15; c=mix(c,dust.rgb*(.55+f*.8),d*smoothstep(.12,.55,f)*dust.a); } c*=mix(1.06,.94,smoothstep(100.,1500.,length(w-vec2(-250.,420.))));
 for(int k=-1;k<8;k++){ float R=420.+100.*(float(k)+flow); float f=smoothstep(300.,420.,R)*smoothstep(1060.,900.,R); float a=smoothstep(e*2.4,e*.8,abs(r-R)); c+=vec3(.70,.86,1.)*a*f*.12*rings; }
 float m=texture(s,uv).r; c=mix(c,c*c*.62+c*.1,clamp(m,0.,1.)*shade); if(fall.x>0.) c=mix(c,fallc,min(1.,dots(p))*fall.w);
 if(fuse.x>0.){ float a=atan(w.x,w.y)/6.28318; a=a<0.?a+1.:a; float t=smoothstep(e*1.2,0.,abs(r-271.)-11.); c=mix(c,c*.72,t*.55); c=mix(c,mix(vec3(1),vec3(.92,.12,.1),fuse.y),t*smoothstep(.003,0.,a-fuse.x)); }
 if(warn.w>0.){ float t=smoothstep(26.,22.,abs(w.y-warn.y))*step(.5,fract((w.x*warn.z)/90.-warn.x)); c=mix(c,vec3(1),t*.55*warn.w); }
 o=vec4(c+(h(gl_FragCoord.xy+fract(T)*61.)-.5)/160.,1); }`;

const only = (n) => FS.replace('uniform int pat;', `const int pat=${n};`); // the paint for one look

export class Stage {
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl2');
    this.canvas = canvas; this.lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    // Every look (pat) is its own small program. All of them in one took over 4 seconds to get ready on a first visit.
    // Start the ones the first screen needs before waiting for any, so they get ready side by side. The rest follow in later().
    const many = (v) => v.replace('#version 300 es', '#version 300 es\n#define MANY'); this.made = {}; this.looks = {}; for (const n of [1, 11, 10, 0, 12, 9]) this.begin(n);
    const made = { many: this.start(many(VS), only(0)), mask: this.start(VS, MASK), maskMany: this.start(many(VS), MASK), blur: this.start(QUAD, BLUR), back: this.start(QUAD, BACK) };
    this.P = {}; for (const k in made) this.P[k] = this.ready(made[k]);
    this.empty = g.createVertexArray(); this.bits = { ball: this.mesh(new Toy().add(ball(1, 10), '#ffffff')), chip: this.mesh(new Toy().add(box(1.5, 1.1, .8, .2, 1), '#ffffff')) };
    for (const b of Object.values(this.bits)) { g.bindVertexArray(b.vao); b.buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b.buf); g.bufferData(g.ARRAY_BUFFER, 700 * 40, g.DYNAMIC_DRAW); [[3, 4, 0], [4, 4, 16], [5, 2, 32]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 40, o); g.vertexAttribDivisor(l, 1); }); b.data = new Float32Array(7000); }
    this.shade = [0, 1].map(() => this.target(4, 4)); g.enable(g.CULL_FACE); g.cullFace(g.BACK); this.M = new Float32Array(16); this.list = []; this.t = 0; this.wood = this.ink(null, null);
  }
  begin(n) { return this.made[n] ||= this.start(VS, only(n)); }
  look(n) { return this.looks[n] ||= this.ready(this.begin(n)); }
  // Get the looks of the places ahead ready, one at a time, and none while busy() says someone is playing. One that is needed sooner is made on the spot.
  later(todo = [7, 3, 2, 8, 4, 5, 6]) {
    const g = this.g, side = g.getExtension('KHR_parallel_shader_compile'), n = todo.find((k) => !this.looks[k]); if (n === undefined || this.lost) return; if (this.busy?.()) return setTimeout(() => this.later(todo), 200); const p = this.begin(n), t = performance.now();
    const wait = () => { if (this.lost) return; if (side ? !g.getProgramParameter(p, side.COMPLETION_STATUS_KHR) : performance.now() - t < 500) return setTimeout(wait, 60); this.look(n); this.later(todo); }; setTimeout(wait, 60);
  }
  start(vs, fs) {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
    g.linkProgram(p); return p;
  }
  ready(p) {
    const g = this.g; if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p) + g.getAttachedShaders(p).map((h) => g.getShaderInfoLog(h) || '').join('')); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let k = 0; k < n; k++) { const a = g.getActiveUniform(p, k); u[a.name] = g.getUniformLocation(p, a.name); } return { p, u };
  }
  mesh(toy) {
    const g = this.g, vao = g.createVertexArray(); g.bindVertexArray(vao); const v = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, v); g.bufferData(g.ARRAY_BUFFER, new Float32Array(toy.v), g.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 40, o); }); const e = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, e); g.bufferData(g.ELEMENT_ARRAY_BUFFER, toy.v.length / 10 > 65535 ? new Uint32Array(toy.i) : new Uint16Array(toy.i), g.STATIC_DRAW); g.bindVertexArray(null);
    return { vao, n: toy.i.length, type: toy.v.length / 10 > 65535 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT };
  }
  target(w, h, depth) {
    const g = this.g, t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); if (depth) { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r); } g.bindFramebuffer(g.FRAMEBUFFER, null); return { t, f, w, h };
  }
  picture(cv) { const g = this.g; this.map = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.map); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); }
  // Turn a loaded picture into a texture the backdrop can use.
  layer(L) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, L.cv); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const m = g.MIRRORED_REPEAT;
    g.generateMipmap(g.TEXTURE_2D); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, m], [g.TEXTURE_WRAP_T, m]]) g.texParameteri(g.TEXTURE_2D, a, b); delete L.cv; L.t = t; return L;
  }
  drop(L) { if (L) this.g.deleteTexture(L.t); }
  // A small canvas or picture used on a sign. Pass the old texture to redraw it.
  ink(t, cv, repeat) {
    const g = this.g; t ||= g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); if (cv) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([85, 49, 29, 255])); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
    g.generateMipmap(g.TEXTURE_2D); const m = repeat ? g.REPEAT : g.CLAMP_TO_EDGE; for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, m], [g.TEXTURE_WRAP_T, m]]) g.texParameteri(g.TEXTURE_2D, a, b); return t;
  }
  size(w, h, dpr) {
    this.W = w; this.H = h; const c = this.canvas; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const k = Math.min(1, 420 / Math.max(w, h)), a = Math.max(8, Math.round(w * k)), b = Math.max(8, Math.round(h * k)), g = this.g;
    for (const s of this.shade) { g.deleteTexture(s.t); g.deleteFramebuffer(s.f); } this.shade = [this.target(a, b), this.target(a, b)];
  }
  // Queue something to draw. o: x y z size rot[3], pat, mix, alpha, glass, group, noShadow
  put(mesh, o) { this.list.push(mesh.n ? { mesh, ...o } : { ...mesh, ...o }); }
  model(o) { const m = spin(o.rot || [0, 0, 0]), s = o.size ?? 1, S = typeof s === 'number' ? [s, s, s] : s, M = this.M; for (let c = 0; c < 3; c++) { for (let r = 0; r < 3; r++) M[c * 4 + r] = m[c * 3 + r] * S[c]; M[c * 4 + 3] = 0; } M[12] = o.x || 0; M[13] = o.y || 0; M[14] = o.z || 0; M[15] = 1; return M; }
  // cam: { x, y, s } in css pixels; groups: [{ x, y, s }]; look: background settings; front: signs, in css pixels from the middle of the screen
  draw(cam, look, bits = {}, front = null) {
    const g = this.g, W = this.W, H = this.H; let deep = 5200, V = [2 * cam.s / W, 2 * cam.s / H, cam.x / W * 2 - 1, 1 - cam.y / H * 2]; const base = [0, 0, 1, 1]; this.t = look.t; const list = this.list; this.list = [];
    for (const k of ['ball', 'chip']) { const b = this.bits[k], a = bits[k] || []; b.c = Math.min(700, a.length); for (let i = 0; i < b.c; i++) { const q = a[i], o = i * 10; b.data[o] = q.x; b.data[o + 1] = q.y; b.data[o + 2] = q.z || 0; b.data[o + 3] = q.s; b.data[o + 4] = q.c[0]; b.data[o + 5] = q.c[1]; b.data[o + 6] = q.c[2]; b.data[o + 7] = q.shine ?? .3; b.data[o + 8] = q.a || 0; b.data[o + 9] = q.b || 0; } if (b.c) { g.bindBuffer(g.ARRAY_BUFFER, b.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, b.data, 0, b.c * 10); } }
    const use = (p, target) => { g.useProgram(p.p); g.uniform4fv(p.u.V, V); g.uniform4fv(p.u.G, base); if (p.u.deep) g.uniform1f(p.u.deep, deep); if (p.u.drop) g.uniform2f(p.u.drop, target ? 26 : 0, target ? -58 : 0); if (p.u.bg) g.uniform3fv(p.u.bg, look.bg); if (p.u.T) g.uniform1f(p.u.T, look.t); return p; };
    const items = (p, a, shadow) => { let was = -1; for (const o of a) { if (shadow && (o.glass || o.noShadow)) continue; const G = o.group;
      if (!shadow) { const n = o.glass ? 9 : o.pat || 0; if (n !== was) { was = n; p = use(this.look(n)); g.uniform1i(p.u.map, 0); g.uniform1i(p.u.wood, 3); g.uniform1i(p.u.ink, 4); } }
      g.uniformMatrix4fv(p.u.M, false, this.model(o)); g.uniform4fv(p.u.G, G ? [G.x, G.y, G.s, Math.min(1, 1 / G.s) * (o.zs || 1)] : base); g.uniform1f(p.u.alpha, o.alpha ?? 1); if (!shadow) { g.uniform4fv(p.u.mixc, o.mix || [0, 0, 0, 0]);
      if (o.pat > 9) { g.uniform4fv(p.u.board, o.board); g.uniform4fv(p.u.paint, o.paint || [0, 0, 0, 0]); g.uniform3fv(p.u.pen, o.ink ? o.pen : [-1, 0, 0]); g.uniform3fv(p.u.pen2, o.pen2 || [1, 1, 1]); g.uniform1f(p.u.grain, o.grain ?? 1); g.uniform1f(p.u.face, o.face ?? 0); if (o.ink) { g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, o.ink); g.activeTexture(g.TEXTURE0); } } } g.bindVertexArray(o.mesh.vao); g.drawElements(g.TRIANGLES, o.mesh.n, o.mesh.type, 0); } };
    const many = (p, shadow) => { for (const k of ['ball', 'chip']) { const b = this.bits[k]; if (!b.c) continue; if (!shadow) g.uniform4f(p.u.mixc, 0, 0, 0, 0); g.uniform1f(p.u.alpha, 1); g.bindVertexArray(b.vao); g.drawElementsInstanced(g.TRIANGLES, b.n, b.type, 0, b.c); } };
    // 1. shadows, small and blurred
    g.disable(g.DEPTH_TEST); g.disable(g.BLEND); const [A, B] = this.shade; g.viewport(0, 0, A.w, A.h); g.bindFramebuffer(g.FRAMEBUFFER, A.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); items(use(this.P.mask, 1), list, true); many(use(this.P.maskMany, 1), true); g.disable(g.BLEND);
    g.bindVertexArray(this.empty); g.useProgram(this.P.blur.p); g.activeTexture(g.TEXTURE0); g.uniform1i(this.P.blur.u.s, 0); const rad = Math.max(1, cam.s * 46 * A.w / W / 3); for (const [f, t, x, y] of [[B, A, rad * .5 / A.w, 0], [A, B, 0, rad * .5 / A.h], [B, A, rad / A.w, 0], [A, B, 0, rad / A.h]]) { g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.bindTexture(g.TEXTURE_2D, t.t); g.uniform2f(this.P.blur.u.d, x, y); g.drawArrays(g.TRIANGLES, 0, 3); }
    // 2. backdrop
    g.bindFramebuffer(g.FRAMEBUFFER, look.into || null); g.viewport(0, 0, look.into ? look.w : this.canvas.width, look.into ? look.w : this.canvas.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    if (!look.clear) { const p = use(this.P.back); g.bindTexture(g.TEXTURE_2D, A.t); g.uniform1i(p.u.s, 0); const G = look.group; if (G) g.uniform4f(p.u.G, G.x, G.y, G.s, 1); g.uniform1f(p.u.px, 1 / cam.s); g.uniform1f(p.u.flow, look.flow || 0); g.uniform1f(p.u.rings, look.rings ?? 1); g.uniform2fv(p.u.fuse, look.fuse || [0, 0]); g.uniform4fv(p.u.warn, look.warn || [0, 0, 1, 0]);
      g.uniform1f(p.u.has, look.now ? look.has ?? 1 : 0); g.uniform3fv(p.u.stars, look.stars || [0, 0, 0]); g.uniform4fv(p.u.fall, look.fall || [0, 0, 0, 0]); g.uniform3fv(p.u.fallc, look.fallc || [1, 1, 1]); g.uniform2fv(p.u.blow, look.blow || [0, 0]); g.uniform1f(p.u.shade, look.shade ?? .3); g.uniform1f(p.u.warp, look.warp || 0); g.uniform4fv(p.u.dust, look.dust || [0, 0, 0, 0]); g.uniform1f(p.u.both, look.both ? 1 : 0); g.uniform1f(p.u.cross, look.was ? look.cross : 1); g.uniform2f(p.u.px2, W, H); const slot = (L, e, n) => { g.uniform1i(p.u[e], n); if (!L) return; g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, L.t); g.uniformMatrix3fv(p.u[e.toUpperCase()], false, L.m); }; slot(look.was || look.now, 'a0', 1); slot(look.now || look.was, 'b0', 2); g.activeTexture(g.TEXTURE0); g.drawArrays(g.TRIANGLES, 0, 3); }
    // 3. solid things, then see-through things
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.bindTexture(g.TEXTURE_2D, this.map); const solid = [], glass = []; for (const o of list) (o.glass || (o.alpha ?? 1) < 1 ? glass : solid).push(o); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    items(null, solid); const q = use(this.P.many); g.uniform1i(q.u.map, 0); many(q); g.depthMask(false); items(null, glass); g.depthMask(true);
    // 4. signs, over everything: solid parts, then their shadows, then see-through parts
    if (front?.length) {
      V = [2 / W, 2 / H, 0, 0]; deep = 1500; g.clear(g.DEPTH_BUFFER_BIT); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.wood); g.activeTexture(g.TEXTURE0);
      items(null, front.filter((o) => !o.glass && o.pat !== 12)); g.depthMask(false); items(null, front.filter((o) => o.pat === 12)); items(null, front.filter((o) => o.glass)); g.depthMask(true);
    }
    g.bindVertexArray(null);
  }
  // A picture of one thing, for menus.
  photo(putter, px = 168, bg = [1, .9, .8], edge = 0) { // edge: white border, like a die-cut sticker
    const g = this.g, w = px * 2, F = this.target(w, w, true), k = [this.W, this.H]; this.W = this.H = 100; this.list = []; putter(this); this.draw({ x: 50, y: 50, s: 42 }, { bg, t: 1, into: F.f, w, clear: true }); [this.W, this.H] = k;
    const a = new Uint8Array(w * w * 4); g.bindFramebuffer(g.FRAMEBUFFER, F.f); g.readPixels(0, 0, w, w, g.RGBA, g.UNSIGNED_BYTE, a); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteTexture(F.t); g.deleteFramebuffer(F.f);
    const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'), im = x.createImageData(w, w); for (let y = 0; y < w; y++) for (let q = 0; q < w; q++) { const s = ((w - 1 - y) * w + q) * 4, d = (y * w + q) * 4, al = a[s + 3] / 255 || 1; for (let e = 0; e < 3; e++) im.data[d + e] = a[s + e] / al; im.data[d + 3] = a[s + 3]; } x.putImageData(im, 0, 0);
    const o = document.createElement('canvas'); o.width = o.height = px; const y = o.getContext('2d'), i = edge * 1.6, q = px - i * 2;
    if (edge) { const m = document.createElement('canvas'); m.width = m.height = w; const z = m.getContext('2d'); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#fff'; z.fillRect(0, 0, w, w); const l = document.createElement('canvas'); l.width = l.height = px; const v = l.getContext('2d'); for (let k = 0; k < 16; k++) v.drawImage(m, i + Math.cos(k * Math.PI / 8) * edge, i + Math.sin(k * Math.PI / 8) * edge, q, q); y.shadowColor = 'rgba(31,27,51,.35)'; y.shadowBlur = edge * .8; y.shadowOffsetY = edge * .4; y.drawImage(l, 0, 0); y.shadowColor = 'transparent'; }
    y.drawImage(c, i, i, q, q); return o.toDataURL();
  }
}
export { hex };
