/* PARAZİT tanıtım sitesi — canlı sahne (bağımlılıksız WebGL2).
   Bedenler oyunun kendi karakter modellerinden örneklenmiş nokta bulutlarıdır
   (tools/site_beden_bake.py). Sayfada mesh ya da doku YOKTUR. */

const KOK = new URL('.', import.meta.url);
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tuval = document.getElementById('sahne');
const gl = tuval && tuval.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const KEMIK_N = 22;

/* ---------- küçük matematik ---------- */
const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const kar = (a, b, t) => a + (b - a) * t;
const yum = (a, b, x) => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const v3 = {
  kar: (a, b, t) => [kar(a[0], b[0], t), kar(a[1], b[1], t), kar(a[2], b[2], t)],
  cik: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  bir: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  car: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  ic: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
function izdusum(fov, oran, y, u, sx, sy) {
  const f = 1 / Math.tan(fov / 2);
  return [f / oran, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (u + y) / (y - u), -1, 0, 0, 2 * u * y / (y - u), 0];
}
function bakis(g, h) {
  const z = v3.bir(v3.cik(g, h)), x = v3.bir(v3.car([0, 1, 0], z)), y = v3.car(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.ic(x, g), -v3.ic(y, g), -v3.ic(z, g), 1];
}
function carp(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

/* ---------- gölgelendiriciler ---------- */
const ORTAK = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uGoz; uniform float uZ, uPx, uAyna, uKapi;
const vec3 MOR = vec3(.352,.0144,.871);
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gur(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sis(float d){return exp(-max(d-2.5,0.)*.105);}
`;
const V_BEDEN = ORTAK + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aAE; layout(location=2) in vec3 aN;
layout(location=3) in vec4 aWC; layout(location=4) in vec4 aBW; layout(location=5) in float aH;
uniform vec4 uK[66]; uniform vec4 uYer; uniform float uKemikli, uGir, uOlu, uPatla, uYip, uDog, uOdak, uRobot, uUyari, uTane;
out vec3 vR;
void main(){
  float w0=aWC.x, w1=aBW.w; vec3 p=aP*2.0479375, n=aN; vec3 bp=p;
  float h=aH, hh=h1(float(gl_VertexID)*.137+h);
  if(uKemikli>.5){
    ivec3 b=ivec3(aBW.xyz*255.+.5)*3; float w2=max(0.,1.-w0-w1);
    vec4 r0=uK[b.x]*w0+uK[b.y]*w1+uK[b.z]*w2, r1=uK[b.x+1]*w0+uK[b.y+1]*w1+uK[b.z+1]*w2, r2=uK[b.x+2]*w0+uK[b.y+2]*w1+uK[b.z+2]*w2;
    vec4 q=vec4(p,1.); p=vec3(dot(r0,q),dot(r1,q),dot(r2,q)); n=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));
  } else {
    float us=smoothstep(.45,.75,p.y); p.y+=us*sin(uZ*1.3)*.012; p.x+=us*uUyari*sin(uZ*46.)*.012;
  }
  float c=cos(uYer.w), s=sin(uYer.w); mat3 R=mat3(c,0,-s, 0,1,0, s,0,c);
  p=R*p; n=normalize(R*n);
  float isi=0., yan=1.;
  // yıpranma: noktalar koparak yükselir
  float kop=step(hh,uYip*.42)*step(.001,uYip);
  if(kop>.5){ float t=fract(uZ*(.16+.2*h)+hh*7.); p+=vec3(sin(uZ*.9+h*30.)*.12,t*.85,cos(uZ*.7+hh*30.)*.12)*t; isi+=(1.-t)*.4; }
  // yarılma
  if(uPatla>0.){ float t=uPatla; vec3 d=normalize(R*(bp-vec3(0,1.05,0))+(vec3(hh,h,h1(hh*91.))-.5)*1.1);
    float v=1.2+4.2*hh*hh; float f=(1.-exp(-t*2.6))/2.6; p+=d*v*f*1.6; p.y+=1.1*h*t-2.6*t*t;
    if(p.y<.012){p.y=.012+.01*hh;} isi+=exp(-t*2.4)*1.7*(.3+hh); }
  // doğuş: zemindeki tozdan toplanır
  if(uDog<1.){ float k=smoothstep(0.,1.,clamp(uDog*1.9-bp.y*.42-.12*h,0.,1.)); vec3 z=vec3((hh-.5)*2.6,.01,(h-.5)*2.6); p=mix(z,p,k); yan=.06+.94*k*k; isi+=(1.-k)*k*1.6; }
  p+=uYer.xyz;
  vec3 dp=p; if(uAyna<0.){ dp.y=-dp.y-(hh-.35)*.10*clamp(p.y*1.6,0.,1.); }
  gl_Position=uVP*vec4(dp,1.);
  vec3 g=uGoz-p; float d=length(g); g/=d;
  float bakan=dot(n,g);
  if(uPatla<=0.&&kop<.5&&uDog>=1.&&bakan<-.12) gl_Position=vec4(2,2,2,1);
  // renk
  vec3 al=pow(aWC.yzw,vec3(2.2))*1.7+.012; float ao=aAE.x*aAE.x;
  float ust=.5+.5*n.y, on=max(0.,dot(n,normalize(vec3(.45,.55,.8))));
  vec3 kl=vec3(.72,.92,1.);
  vec3 r=al*kl*(.10+.55*ust*ust+1.05*on)*ao;
  float rim=pow(1.-max(bakan,0.),3.);
  r+=kl*vec3(.28,.62,.75)*rim*(.35+.65*max(0.,-n.z))*.55*ao;
  // ölü kabuk: rengi çekilir
  float gri=dot(r,vec3(.3,.59,.11)); r=mix(r,vec3(gri)*vec3(.62,.72,.78)*.62,uOlu);
  // misafir: göğüsten yayılan mor damarlar
  float dg=length((bp-vec3(0,1.28,0))*vec3(1.25,1.,1.25));
  float ic=smoothstep(uGir,uGir-.22,dg); float kenar=exp(-pow((dg-uGir)*8.,2.))*step(.02,uGir)*step(uGir,1.9);
  vec3 dq=bp*5.2+vec3(0,-uZ*.22,0); float dm=1.-abs(gur(dq+gur(dq*1.9)*1.5)*2.-1.); dm=smoothstep(.86,.995,dm);
  float nab=.62+.38*sin(uZ*2.4-dg*5.);
  isi+=ic*(dm*1.7*nab*exp(-dg*.75)+.025)+kenar*1.1;
  r=mix(r,r*vec3(.5,.36,.72),ic*.75);
  r+=MOR*isi*1.9+vec3(.55,.3,.8)*isi*isi*.35;
  r+=al*uOdak*(.35+.5*rim)*vec3(.8,.6,1.);
  r+=uRobot*aAE.y*aAE.y*mix(vec3(.25,1.6,1.9),vec3(2.6,.5,.25),uUyari)*(1.1+.3*sin(uZ*1.7));
  r*=sis(d)*yan;
  vR=r*(uAyna<0.?.55:1.);
  gl_PointSize=max(1.,uTane*uPx/gl_Position.w*(.82+.4*h)*(uPatla>0.?.8:1.)*(kop>.5?.62:1.)*(uAyna<0.?1.5:1.));
}`;
const F_NOKTA = `#version 300 es
precision mediump float; in vec3 vR; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; if(dot(q,q)>1.) discard; o=vec4(vR,1.); }`;

const V_ORTAM = ORTAK + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aT; out vec3 vR;
void main(){ vec3 p=aP.xyz; float tip=aT.x;
  if(tip>.5&&tip<1.5) p.x-=uKapi*1.28; if(tip>1.5) p.x+=uKapi*1.28;
  vec3 dp=p; if(uAyna<0.) dp.y=-dp.y-(aP.w-.35)*.12;
  gl_Position=uVP*vec4(dp,1.); if(tip>.5&&abs(p.x)>1.36) gl_Position=vec4(2,2,2,1);
  float d=length(uGoz-p); float bant=.35+.65*smoothstep(1.2,.2,abs(mod(p.z+1.2,2.4)-1.2));
  vec3 r=mix(vec3(.022,.032,.038),vec3(.085,.13,.15),aT.y)*(.25+1.1*bant)*(.55+.6*p.y/3.);
  r+=vec3(.08,.75,.85)*aT.z*1.3;
  r+=vec3(.25,.55,.65)*uKapi*.35*exp(-abs(p.z+6.4)*1.3);
  vR=r*sis(d)*(uAyna<0.?.5:1.); gl_PointSize=clamp(.0105*uPx/gl_Position.w*(.6+.6*aP.w),1.,uPx*.0023); }`;

const V_DUZ = ORTAK + `
uniform int uTur; out vec3 vW; out vec2 vU; out float vI;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1&1); vU=q; vec3 p; vI=1.;
  if(uTur==0){ p=vec3((q.x-.5)*5.2,0.,mix(-24.,8.,q.y)); }
  else if(uTur==1){ int i=gl_InstanceID; int yan=i&1; float z=5.-float(i>>1)*2.4;
    p=vec3((yan==0?-1.15:1.15)+(q.x-.5)*.11,3.08,z+(q.y-.5)*1.9);
    float f=h1(float(i)*3.1); vI=(i==9||i==16)?step(.35,gur(vec3(uZ*9.,f*9.,0)))*.8+.1:1.; }
  else { p=vec3((q.x-.5)*5.2,q.y*3.15,-13.); vI=uKapi; }
  if(uTur==3){ int i=gl_InstanceID; vec4 k=i==0?vec4(-2.6,-1.3,0.,3.15):i==1?vec4(1.3,2.6,0.,3.15):i==2?vec4(-1.3,1.3,2.6,3.15):i==3?vec4(-1.3,0.,0.,2.6):vec4(0.,1.3,0.,2.6);
    float kay=i==3?-uKapi*1.28:i==4?uKapi*1.28:0.; p=vec3(mix(k.x,k.y,q.x)+kay,mix(k.z,k.w,q.y),i>2?-6.47:-6.43); }
  if(uAyna<0.) p.y=-p.y; vW=p; gl_Position=uVP*vec4(p,1.); }`;
const F_DUZ = `#version 300 es
precision highp float; precision highp int; uniform int uTur; uniform vec3 uGoz; uniform float uZ,uKapi,uAyna; uniform vec4 uIsik; in vec3 vW; in vec2 vU; in float vI; out vec4 o;
void main(){ float d=length(uGoz-vW), s=exp(-max(d-2.5,0.)*.105);
  if(uTur==0){ vec3 g=normalize(uGoz-vW); float fr=pow(1.-max(g.y,0.),4.);
    vec2 k=abs(fract(vec2(vW.x/1.3+.5,vW.z/1.2))-.5); float w=fwidth(vW.z/1.2)+.004; float dz=1.-smoothstep(0.,w,min(.5-k.x,.5-k.y)*1.);
    vec3 r=vec3(.010,.014,.017); r+=vec3(.05,.08,.09)*dz*.25;
    float iz=exp(-pow((abs(vW.x)-1.15)*3.2,2.)); r+=vec3(.10,.15,.17)*iz*(.25+fr);
    float kp=exp(-abs(vW.x)*.8)*exp(-max(vW.z+6.4,0.)*.55)*uKapi; r+=vec3(.12,.30,.36)*kp*.55;
    float iy=length(vW.xz-uIsik.xz); r+=vec3(.352,.0144,.871)*uIsik.w*exp(-iy*iy*1.5)*.30;
    o=vec4(r*s,mix(.80,.42,fr)); }
  else if(uTur==1){ o=vec4(vec3(.80,1.,1.08)*1.5*vI*s*(uAyna<0.?.35:1.),1.); }
  else if(uTur==3){ o=vec4(vec3(.006,.010,.012)*(.5+vW.y*uAyna*.4),1.); }
  else { vec2 e=(vU-vec2(.5,.62))*vec2(1.9,1.5); o=vec4(vec3(.20,.52,.62)*vI*(exp(-dot(e,e)*2.6)*1.5+.06)*smoothstep(0.,.22,vU.x)*smoothstep(1.,.78,vU.x)*smoothstep(1.,.8,vU.y),1.); } }`;

const V_AKIM = ORTAK + `
uniform vec3 uA,uB; uniform float uBas,uSon,uGuc,uGen,uKok; uniform int uBol,uKip; out vec4 vR;
void main(){ int id=gl_VertexID; float u,st;
  if(uKip==0){ int sg=uBol*2; st=float(id/sg); int k=id%sg; u=float(k/2+(k&1))/float(uBol); }
  else { st=float(id%97); u=fract(h1(float(id)*.731)+uZ*.35*(.4+h1(float(id)))); }
  float a=h1(st+.3)*6.2832, b=h1(st*1.7+2.), c=h1(st*3.1+5.);
  vec3 y=normalize(uB-uA+vec3(1e-4)), sg2=normalize(cross(y,vec3(.02,1.,.01))), yk=cross(sg2,y);
  float bel=sin(3.14159*u); vec3 p=mix(uA,uB,u); float L=length(uB-uA);
  p.y+=bel*L*.10*(.4+b);
  float t=uZ*1.6; vec3 ns=vec3(gur(vec3(u*5.+st,t,st*3.))-.5,gur(vec3(u*5.-t,st*7.,9.))-.5,gur(vec3(st,u*6.,t*1.2))-.5);
  float dar=mix(.35,1.,smoothstep(0.,.5,abs(u-.5)*2.-.35));
  p+=(sg2*cos(a+u*3.)+yk*sin(a+u*3.))*uGen*(.25+.75*b)*dar + ns*uGen*2.6*(.35+bel);
  float uc=pow(abs(u*2.-1.),5.); p+=(sg2*cos(a*3.)+vec3(0,1,0)*(c-.55)*1.7)*uc*uKok*(.3+b);
  if(uKip==1) p+=(vec3(h1(float(id)*1.3),h1(float(id)*2.3),h1(float(id)*3.7))-.5)*uGen*1.6;
  float gor=smoothstep(uSon-.02,uSon+.12,u)*smoothstep(uBas+.02,uBas-.05-.12*c,u);
  float uclu=exp(-abs(u-uBas)*9.)*1.6; if(uAyna<0.) p.y=-p.y;
  gl_Position=uVP*vec4(p,1.); float i=gor*uGuc*(.35+.9*b+uclu);
  vR=vec4((MOR*2.4+vec3(.5,.25,.6)*(b*b+uclu*.6))*i*(uAyna<0.?.35:1.),1.);
  gl_PointSize=max(1.5,.016*uPx/gl_Position.w*(.4+b)); if(gor<.01) gl_Position=vec4(2,2,2,1); }`;
const F_AKIM = `#version 300 es
precision mediump float; precision highp int; uniform int uKip; in vec4 vR; out vec4 o; void main(){ float k=1.; if(uKip==1){vec2 q=gl_PointCoord*2.-1.; k=max(0.,1.-dot(q,q));} o=vec4(vR.rgb*k,1.); }`;

const V_TAM = `#version 300 es
out vec2 u; void main(){ vec2 q=vec2(gl_VertexID<<1&2,gl_VertexID&2); u=q; gl_Position=vec4(q*2.-1.,0,1);} `;
const F_KUCULT = `#version 300 es
precision mediump float; uniform sampler2D uT; uniform vec2 uP; uniform float uIlk; in vec2 u; out vec4 o;
void main(){ vec3 a=texture(uT,u).rgb*.5; for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.; a+=texture(uT,u+d*uP).rgb*.125;}
 if(uIlk>.5){ a=min(a,vec3(8.)); float l=max(a.r,max(a.g,a.b)); a*=smoothstep(.35,1.3,l);} o=vec4(a,1.);} `;
const F_BUYUT = `#version 300 es
precision mediump float; uniform sampler2D uT; uniform vec2 uP; in vec2 u; out vec4 o;
void main(){ vec3 a=vec3(0); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){float w=float((2-abs(x))*(2-abs(y)))/16.; a+=texture(uT,u+vec2(x,y)*uP).rgb*w;} o=vec4(a,1.);} `;
const F_SON = `#version 300 es
precision highp float; uniform sampler2D uT,uB; uniform float uZ,uKarart,uSars; uniform vec2 uBoy; in vec2 u; out vec4 o;
void main(){ vec2 c=u-.5; float k=dot(c,c); vec2 kay=c*k*(.006+uSars*.05);
 vec3 a=vec3(texture(uT,u-kay).r,texture(uT,u).g,texture(uT,u+kay).b); a+=texture(uB,u).rgb*.85;
 a*=1.-k*.85; a*=1.25; a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14); a=pow(clamp(a,0.,1.),vec3(1./2.2));
 float g=fract(sin(dot(u*uBoy+fract(uZ)*61.,vec2(12.9898,78.233)))*43758.5453); a+=(g-.5)*.028;
 a=mix(vec3(.0275,.0353,.0392),a,1.-uKarart); o=vec4(a,1.);} `;

/* ---------- GL yardımcıları ---------- */
function program(v, f) {
  const p = gl.createProgram();
  for (const [t, k] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const s = gl.createShader(t); gl.shaderSource(s, k); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const ad = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[ad] = gl.getUniformLocation(p, ad);
  }
  return { p, u };
}

/* ---------- beden: veri + poz ---------- */
class Beden {
  constructor(ad, yer, yaw) {
    Object.assign(this, { ad, yer0: yer, yaw0: yaw, hazir: false, dog: 0 });
    this.K = new Float32Array(66 * 4); this.sifirla();
  }
  sifirla() {
    this.yer = this.yer0; this.yaw = this.yaw0; this.durum = 'canli';
    this.gir = 0; this.girHedef = 0; this.olu = 0; this.patla = 0; this.yip = 0; this.yipHiz = 0; this.cildir = false; this.odak = 0; this.uyari = 0;
    this.klip = 'bekle'; this.t = Math.random() * 4; this.onceki = null; this.gecis = 1; this.hiz = 1;
  }
  async yukle() {
    let v;                                        // kopuk bağlantıda iki kez daha dener
    for (let i = 0; ; i++) {
      try {
        const c = await fetch(new URL(this.ad + '.bin?v=20261222', KOK));
        if (!c.ok) throw new Error(this.ad + ' ' + c.status);
        v = await new Response(c.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); break;
      } catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 600 * (i + 1))); }
    }
    const n = new DataView(v).getUint32(0, true);
    const m = this.m = JSON.parse(new TextDecoder().decode(new Uint8Array(v, 4, n)));
    const bas = 4 + n;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(v, bas, m.n * 20), gl.STATIC_DRAW);
    const a = (i, s, t, nrm, o) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, t, nrm, 20, o); };
    a(0, 3, gl.SHORT, true, 0); a(1, 2, gl.UNSIGNED_BYTE, true, 6); a(2, 3, gl.BYTE, true, 8);
    a(3, 4, gl.UNSIGNED_BYTE, true, 11); a(4, 4, gl.UNSIGNED_BYTE, true, 15); a(5, 1, gl.UNSIGNED_BYTE, true, 19);
    gl.bindVertexArray(null);
    this.kareler = new Int16Array(v.slice(bas + m.n * 20));
    this.hazir = true;
  }
  oynat(k, bas = 0, hiz = 1, gec = .22) {
    if (!this.m || !this.m.klip[k]) k = 'bekle';
    if (this.klip === k && k === 'bekle') return;
    this.onceki = { klip: this.klip, t: this.t }; this.gecis = 0; this.gecSure = gec; this.klip = k; this.t = bas; this.hiz = hiz;
  }
  sure(k) { return this.m ? (this.m.klip[k][1] - 1) / this.m.fps : 1; }
  _ornek(k, t, cik) {
    const [b, n] = this.m.klip[k]; let f = t * this.m.fps, a, c;
    if (k === 'bekle') { f = ((f % n) + n) % n; a = Math.floor(f); c = (a + 1) % n; }
    else { f = kis(f, 0, n - 1); a = Math.floor(f); c = Math.min(n - 1, a + 1); }
    const w = f - a, D = this.kareler, A = (b + a) * KEMIK_N * 7, C = (b + c) * KEMIK_N * 7;
    for (let i = 0; i < KEMIK_N; i++) {
      const p = A + i * 7, q = C + i * 7;
      const s = D[p] * D[q] + D[p + 1] * D[q + 1] + D[p + 2] * D[q + 2] + D[p + 3] * D[q + 3] < 0 ? -1 : 1;
      for (let j = 0; j < 4; j++) cik[i * 7 + j] = kar(D[p + j], D[q + j] * s, w) / 32767;
      for (let j = 4; j < 7; j++) cik[i * 7 + j] = kar(D[p + j], D[q + j], w) / 8000;
    }
  }
  poz(dt) {
    if (!this.hazir || !this.m.kemik) return;
    this.t += dt * this.hiz;
    if (this.klip !== 'bekle' && this.klip !== 'cok' && this.t > this.sure(this.klip)) this.oynat(this.klip === 'cildir' ? 'cok' : 'bekle', 0, 1, .45);
    const X = Beden.X, Y = Beden.Y; this._ornek(this.klip, this.t, X);
    if (this.onceki) {
      this.gecis += dt / this.gecSure;
      if (this.gecis >= 1) this.onceki = null;
      else {
        this._ornek(this.onceki.klip, this.onceki.t, Y); const w = this.gecis * this.gecis * (3 - 2 * this.gecis);
        for (let i = 0; i < KEMIK_N; i++) {
          const o = i * 7; const s = X[o] * Y[o] + X[o + 1] * Y[o + 1] + X[o + 2] * Y[o + 2] + X[o + 3] * Y[o + 3] < 0 ? -1 : 1;
          for (let j = 0; j < 7; j++) X[o + j] = kar(Y[o + j] * (j < 4 ? s : 1), X[o + j], w);
        }
      }
    }
    const K = this.K;
    for (let i = 0; i < KEMIK_N; i++) {
      const o = i * 7; let x = X[o], y = X[o + 1], z = X[o + 2], w = X[o + 3]; const l = 1 / Math.hypot(x, y, z, w); x *= l; y *= l; z *= l; w *= l;
      const r = i * 12;
      K[r] = 1 - 2 * (y * y + z * z); K[r + 1] = 2 * (x * y - z * w); K[r + 2] = 2 * (x * z + y * w); K[r + 3] = X[o + 4];
      K[r + 4] = 2 * (x * y + z * w); K[r + 5] = 1 - 2 * (x * x + z * z); K[r + 6] = 2 * (y * z - x * w); K[r + 7] = X[o + 5];
      K[r + 8] = 2 * (x * z - y * w); K[r + 9] = 2 * (y * z + x * w); K[r + 10] = 1 - 2 * (x * x + y * y); K[r + 11] = X[o + 6];
    }
  }
  /* bind uzayındaki bir noktayı (kemik i) dünyaya taşır */
  nokta(i, p) {
    if (!this.m || !this.m.kemik) return [this.yer[0], p[1], this.yer[2]];
    const K = this.K, r = i * 12, a = [0, 4, 8].map(k => K[r + k] * p[0] + K[r + k + 1] * p[1] + K[r + k + 2] * p[2] + K[r + k + 3]);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [a[0] * c + a[2] * s + this.yer[0], a[1] + this.yer[1], -a[0] * s + a[2] * c + this.yer[2]];
  }
  gogus() { return this.ad === 'porselen' ? [this.yer[0], .85, this.yer[2] + .7] : this.nokta(3, [0, 1.3, 0]); }
  bas() { return this.ad === 'porselen' ? [this.yer[0], 1.75, this.yer[2]] : this.nokta(5, [0, 1.92, 0]); }
}
Beden.X = new Float32Array(KEMIK_N * 7); Beden.Y = new Float32Array(KEMIK_N * 7);

/* ---------- koridor ---------- */
function koridorUret() {
  const v = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ek = (x, y, z, tip, par, isi) => v.push(x, y, z, r(), tip, par, isi, 0);
  const Zy = 7, Zu = -23, G = 2.6, H = 3.15;
  for (let i = 0; i < 30000; i++) {              // yan duvarlar: derzler parlak
    const yan = r() < .5 ? -1 : 1; let z = kar(Zy, Zu, Math.pow(r(), .85)), y = r() * H, par = r() * .25; const k = r();
    if (k < .3) { z = Math.round(z / 1.2) * 1.2 + (r() - .5) * .03; par = .8; }
    else if (k < .5) { y = [.12, 1.0, 2.35][Math.floor(r() * 3)] + (r() - .5) * .025; par = .75; }
    ek(yan * (G - (y > 2.35 ? (y - 2.35) * .55 : 0)), y, z, 0, par, k < .5 && k > .47 && y > .9 && y < 1.1 ? .55 : 0);
  }
  for (let i = 0; i < 9000; i++) {               // tavan
    let x = (r() - .5) * 4.3, z = kar(Zy, Zu, r()), par = r() * .3; if (r() < .4) { z = Math.round(z / 1.2) * 1.2 + (r() - .5) * .04; par = .7; }
    ek(x, H, z, 0, par, 0);
  }
  for (let k = 0; k < 12; k++) for (let i = 0; i < 700; i++) {   // kaburga çerçeveler
    const z = 5 - k * 2.4 - 1.2 + (r() - .5) * .16, t = r(); let x, y;
    if (t < .4) { x = -G + .1 + r() * .05; y = r() * 2.35; } else if (t < .8) { x = G - .1 - r() * .05; y = r() * 2.35; }
    else { const u = r() * 2 - 1; x = u * 2.5; y = Math.min(H - .05, 2.35 + (1 - Math.abs(u)) * 3.2); }
    ek(x, y, z, 0, 1, 0);
  }
  for (let i = 0; i < 9000; i++) {               // kapı duvarı (z = -6.4), 2.6 × 2.6 açıklık
    const x = (r() - .5) * 5.2, y = r() * H; if (Math.abs(x) < 1.36 && y < 2.62) { i--; if (r() < .02) i++; continue; }
    const kn = (Math.abs(Math.abs(x) - 1.4) < .06 && y < 2.68) || (Math.abs(y - 2.66) < .05 && Math.abs(x) < 1.45);
    ek(x, y, -6.4 + (r() - .5) * .04, 0, kn ? 1 : .15 + r() * .3, kn && r() < .25 ? .5 : 0);
  }
  for (let yan = 0; yan < 2; yan++) for (let i = 0; i < 6500; i++) {   // kapı kanatları
    let x = r() * 1.3, y = r() * 2.6, par = r() * .35, isi = 0; const k = r();
    if (k < .12) { x = r() * .03; par = 1; isi = .25; } else if (k < .3) { y = [.5, 1.3, 2.1][Math.floor(r() * 3)] + (r() - .5) * .03; par = .9; }
    else if (k < .42) { const a = r() * 6.283; x = Math.abs(Math.cos(a)) * .42; y = 1.3 + Math.sin(a) * .42; par = 1; isi = .3; }
    ek(yan ? x : -x, y, -6.4, yan ? 2 : 1, par, isi);
  }
  return new Float32Array(v);
}

/* ---------- sahne ---------- */
const KADRO = {
  hemsire: [[.5, 0, 0], -.05], teknisyen: [[1.95, 0, -1.8], -.42], zirhli: [[-1.35, 0, -2.3], .3],
  isci: [[1.6, 0, -4.4], -.2], porselen: [[-.75, 0, -8.7], .2],
};
const B = {}; for (const k in KADRO) B[k] = new Beden(k, ...KADRO[k]);
const INSAN = ['hemsire', 'teknisyen', 'zirhli', 'isci'];

const S = {
  konak: null, akim: null, hedef: null, kapi: 1, kapiHedef: 1, z: 0, sars: 0, karart: 1, karartHedef: 0,
  goz: [0, 1.5, 5], bak: [0, 1, 0], kaydir: [0, 0], fare: [0, 0], fareY: [0, 0], kip: null, ilerleme: 0, adim: -1,
  wisp: 0, zaman: [], olcek: 1, seyrelt: 1, ayna: true, dinle: () => {}, kilit: null,
};
const sonra = (sn, f) => S.zaman.push({ t: S.z + sn, f });

function gir(ad, hemen) {
  const b = B[ad]; S.konak = ad; b.girHedef = 2.4; if (hemen) b.gir = 2.4; else { b.gir = .01; b.oynat('giris', 0, 1, .15); }
  S.dinle('gir', ad);
}
function terk(b, emir) {
  b.girHedef = 0; b.yip = 0;
  if (emir === 'yaril') { b.durum = 'patladi'; b.oynat('giris', .1, .35, .3); sonra(1.35, () => { if (b.durum === 'patladi') { b.patla = .0001; S.sars = 1; S.dinle('patla', b.ad); } }); }
  else if (emir === 'cildir') { b.durum = 'olu'; b.cildir = true; b.oynat('cildir', 0, 1, .2); sonra(b.sure('cildir'), () => { b.cildir = false; }); sonra(b.sure('cildir') + b.sure('cok') * .5, () => S.dinle('dus', b.ad)); }
  else { b.durum = 'olu'; b.oynat('cok', 0, 1.15, .25); sonra(b.sure('cok') / 1.15 * .5, () => S.dinle('dus', b.ad)); }
}
/* sıçrayış: akım çıkar → eski beden kabuk olur → yeni beden irkilir */
function sicra(ad, emir = 'cok') {
  const h = B[ad]; if (S.akim || !h.hazir || ad === S.konak) return false;
  const e = S.konak && B[S.konak];
  if (ad === 'porselen') {                        // saf makine: tutunacak bilinç yok, akım geri döner
    S.akim = { a: e, b: h, t: 0, sure: 1.5, sek: true }; sonra(.55, () => { h.uyari = 1; S.sars = .5; S.dinle('ret', ad); }); return true;
  }
  if (h.durum !== 'canli') return false;
  S.akim = { a: e, b: h, t: 0, sure: AZ_HAREKET ? .5 : 1.25 }; S.hedef = null;
  if (e) sonra(.12, () => terk(e, emir));
  sonra(AZ_HAREKET ? .2 : .62, () => { S.sars = Math.max(S.sars, .55); gir(ad); });
  S.dinle('sicra', ad, e && e.ad); return true;
}
function kur(kip) {
  S.kip = kip; S.zaman = []; S.akim = null; S.hedef = null; S.konak = null; S.adim = -1; S.sars = 0; S.wisp = 0; S.kapiHedef = S.kapi = kip === 'nasil' ? 0 : 1;
  for (const k in B) B[k].sifirla();
  if (kip === 'mezar') {
    const y = { hemsire: [[.5, 0, .3], .5], teknisyen: [[1.2, 0, -1.9], -1.4], zirhli: [[-1.1, 0, -2.4], .9], isci: [[.1, 0, -4.4], 2.6] };
    for (const k in y) { const b = B[k]; b.yer = y[k][0]; b.yaw = y[k][1]; b.durum = 'olu'; b.olu = 1; b.klip = 'cok'; b.t = 99; }
  } else if (kip === 'emir') { S.kapiHedef = S.kapi = 1; gir('zirhli', true); B.zirhli.yer = [0, 0, 0]; B.zirhli.yaw = .15; B.hemsire.yer = [1.15, 0, -2.6]; B.hemsire.yaw = -.3; B.isci.yer = [-1.6, 0, -3.4]; B.teknisyen.yer = [-1.75, 0, -1.6]; B.teknisyen.yaw = .7; }
  else if (kip === 'nasil') {
    const y = { hemsire: [[0, 0, 0], .1], teknisyen: [[1.2, 0, -2.4], -.3], zirhli: [[1.75, 0, -5.5], -.2], isci: [[-1.95, 0, -5.7], .5] };
    for (const k in y) [B[k].yer, B[k].yaw] = y[k];
    gir('hemsire', true);
  } else gir('hemsire', kip !== 'ana' || S.acildi);
  const [g, h] = kamera(); S.goz = g; S.bak = h; S.karart = 1; S.dinle('kur', kip);
}

/* kip başına kamera: [göz, bakılan] */
function kamera() {
  const dar = tuval.clientWidth < 760, u = dar ? 1.5 : 0, p = S.ilerleme;
  if (S.kip === 'mezar') return [[kar(-.9, .7, p), kar(2.3, 1.15, p), kar(4.6, 1.2, p) + u], [kar(.1, 0, p), kar(.2, .75, p), kar(-1.4, -6, p)]];
  if (S.kip === 'emir') return [[.55, 1.45, 4.4 + u], [0, .98, -1]];
  const b = B[S.konak || 'hemsire'].yer;
  if (S.kip === 'nasil') {
    if (S.adim <= 0) return [[.35, 1.7, 4.7 + u], [.5, .85, -1.5]];
    if (S.adim === 1) return [[.1, 1.55, 1.3 + u], [.42, 1.05, -4]];
    return [[2, 1.5, 1.9 + u], [1.4, .95, -3.4]];
  }
  return [[b[0] * .35 + .3, 1.5, b[2] + 4.35 + u], [b[0] * .4, .98, b[2] - 1.1]];
}

/* kaydırma adımları: ileri de geri de tutarlı kalır */
function adimAt(a) {
  if (a === S.adim) return; const geri = a < S.adim; S.adim = a; const h = B.hemsire, t = B.teknisyen, z = B.zirhli;
  if (geri) {
    const goz = S.goz, bak = S.bak; const k = S.karart; kur('nasil'); S.adim = a; S.goz = goz; S.bak = bak; S.karart = Math.max(k, .55);
    if (a >= 1) { h.girHedef = h.gir = 0; h.durum = 'olu'; h.olu = 1; h.klip = 'cok'; h.t = 99; gir('teknisyen', true); S.kapiHedef = 1; }
    return;
  }
  const kos = () => {
    if (S.akim) return sonra(.2, kos);
    if (S.adim >= 0 && S.konak === 'hemsire') { sicra('teknisyen'); if (S.adim > 0) sonra(.3, kos); return; }
    if (S.adim >= 1) S.kapiHedef = 1;
    if (S.adim >= 2 && S.konak === 'teknisyen') { t.yipHiz = .45; sonra(2.3, () => { if (S.kip === 'nasil' && S.adim >= 2 && S.konak === 'teknisyen') sicra('zirhli'); }); }
  };
  kos();
}

let P = null, ortamVao, ortamN, bosVao, hedefler = null;
function glKur() {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('HDR hedef yok');
  gl.getExtension('OES_texture_float_linear');
  P = { beden: program(V_BEDEN, F_NOKTA), ortam: program(V_ORTAM, F_NOKTA), duz: program(V_DUZ, F_DUZ), akim: program(V_AKIM, F_AKIM), kucult: program(V_TAM, F_KUCULT), buyut: program(V_TAM, F_BUYUT), son: program(V_TAM, F_SON) };
  const o = koridorUret(); ortamN = o.length / 8; ortamVao = gl.createVertexArray(); bosVao = gl.createVertexArray();
  gl.bindVertexArray(ortamVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, o, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
  gl.bindVertexArray(null);
}
function boyutla() {
  const o = Math.min(devicePixelRatio || 1, 1.75) * S.olcek, w = Math.max(2, Math.round(tuval.clientWidth * o)), h = Math.max(2, Math.round(tuval.clientHeight * o));
  if (hedefler && hedefler.w === w && hedefler.h === h) return;
  if (hedefler) { hedefler.z.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); gl.deleteRenderbuffer(hedefler.d); }
  tuval.width = w; tuval.height = h; const z = []; let a = w, b = h;
  for (let i = 0; i < 6; i++) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, a, b);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    z.push({ t, f, w: a, h: b }); a = Math.max(1, a >> 1); b = Math.max(1, b >> 1);
  }
  const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, z[0].f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  hedefler = { z, d, w, h };
}

function guncelle(dt) {
  S.z += dt;
  for (const z of S.zaman.filter(z => z.t <= S.z)) { S.zaman.splice(S.zaman.indexOf(z), 1); z.f(); }
  for (const k in B) {
    const b = B[k]; if (!b.hazir) continue;
    b.dog = Math.min(1, b.dog + dt / (AZ_HAREKET ? .01 : 2.1));
    b.gir += (b.girHedef > b.gir ? 1 : -1) * Math.min(Math.abs(b.girHedef - b.gir), dt * (b.girHedef > b.gir ? 2.6 : 4.5));
    b.olu = kis(b.olu + (b.durum !== 'canli' && !b.cildir ? dt * .8 : -dt * 3)); b.uyari = Math.max(0, b.uyari - dt * .8);
    if (b.patla > 0) b.patla += dt;
    if (b.yipHiz) { b.yip = Math.min(1, b.yip + dt * b.yipHiz); if (b.durum !== 'canli') { b.yipHiz = 0; } }
    if (b.durum !== 'canli' && b.yip > 0) b.yip = Math.max(0, b.yip - dt * .5);
    b.odak += ((S.hedef === k ? 1 : 0) - b.odak) * (1 - Math.exp(-dt * 9)); b.poz(dt);
  }
  if (S.akim) { S.akim.t += dt / S.akim.sure; if (S.akim.t >= 1) S.akim = null; }
  S.kapi += (S.kapiHedef - S.kapi) * (1 - Math.exp(-dt * 2.6)); S.sars *= Math.exp(-dt * 4.2);
  S.karart += (S.karartHedef - S.karart) * (1 - Math.exp(-dt * 4)); if (S.karart < .004) S.karart = 0;
  for (let i = 0; i < 2; i++) S.fareY[i] += (S.fare[i] - S.fareY[i]) * (1 - Math.exp(-dt * 3));
  const [g, h] = kamera(), y = AZ_HAREKET ? 1 : 1 - Math.exp(-dt * 2.3); S.goz = v3.kar(S.goz, g, y); S.bak = v3.kar(S.bak, h, y);
  const w = S.kip === 'mezar' && S.ilerleme > .56 ? 1 : 0; S.wisp += (w - S.wisp) * (1 - Math.exp(-dt * 1.4));
}

const _bas = new Float32Array(16);
let VP = _bas;
function ciz() {
  boyutla(); const { z, w, h } = hedefler, dar = tuval.clientWidth < 760;
  const n = AZ_HAREKET ? 0 : 1, zt = S.z;
  const goz = [S.goz[0] + S.fareY[0] * .28 * n + Math.sin(zt * .37) * .03 * n, S.goz[1] - S.fareY[1] * .12 * n + Math.sin(zt * .51) * .018 * n, S.goz[2]];
  const sr = S.sars * .05 * n, bak = [S.bak[0] + Math.sin(zt * 61) * sr, S.bak[1] + Math.cos(zt * 53) * sr, S.bak[2]];
  const fov = dar ? .86 : .68, kx = dar ? 0 : (S.kip === 'emir' ? -.36 : S.kip === 'mezar' ? .3 : .36), ky = dar ? (S.kip === 'mezar' ? 0 : .36) : 0;
  VP = carp(izdusum(fov, w / h, .1, 60, kx, ky), bakis(goz, bak));
  const px = h / Math.tan(fov / 2) / 2 * 2 / 2;
  gl.bindFramebuffer(gl.FRAMEBUFFER, z[0].f); gl.viewport(0, 0, w, h); gl.clearColor(.0022, .0032, .0038, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const ortak = (p, ayna) => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uGoz, goz); gl.uniform1f(u.uZ, zt); gl.uniform1f(u.uPx, px * 2); gl.uniform1f(u.uAyna, ayna); gl.uniform1f(u.uKapi, S.kapi); return u; };
  const bedenler = ayna => {
    const u = ortak(P.beden, ayna);
    for (const k in B) {
      const b = B[k]; if (!b.hazir || b.dog <= 0) continue;
      gl.uniform4f(u.uYer, b.yer[0], b.yer[1], b.yer[2], b.yaw); gl.uniform1f(u.uKemikli, b.m.kemik ? 1 : 0); if (b.m.kemik) gl.uniform4fv(u.uK, b.K);
      gl.uniform1f(u.uGir, b.gir); gl.uniform1f(u.uOlu, b.olu); gl.uniform1f(u.uPatla, b.patla); gl.uniform1f(u.uYip, b.yip); gl.uniform1f(u.uDog, b.dog); gl.uniform1f(u.uOdak, b.odak);
      gl.uniform1f(u.uRobot, b.m.kemik ? 0 : 1); gl.uniform1f(u.uUyari, b.uyari); gl.uniform1f(u.uTane, (b.m.kemik ? .0096 : .0165) / Math.sqrt(S.seyrelt));
      gl.bindVertexArray(b.vao); gl.drawArrays(gl.POINTS, 0, Math.floor(b.m.n * S.seyrelt * (ayna < 0 ? .5 : 1)));
    }
  };
  const ortam = ayna => { ortak(P.ortam, ayna); gl.bindVertexArray(ortamVao); gl.drawArrays(gl.POINTS, 0, ortamN); };
  const duz = (tur, ayna, ad) => { const u = ortak(P.duz, ayna); gl.uniform1i(u.uTur, tur); const k = S.konak && B[S.konak]; gl.uniform4f(u.uIsik, k ? k.yer[0] : 0, 0, k ? k.yer[2] : 0, k ? kis(k.gir / 2) : 0); gl.bindVertexArray(bosVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ad); };
  const akim = (a, b, bas, son, guc, gen, kok, tel, tane, ayna) => {
    const u = ortak(P.akim, ayna); gl.uniform3fv(u.uA, a); gl.uniform3fv(u.uB, b); gl.uniform1f(u.uBas, bas); gl.uniform1f(u.uSon, son); gl.uniform1f(u.uGuc, guc); gl.uniform1f(u.uGen, gen); gl.uniform1f(u.uKok, kok);
    gl.uniform1i(u.uBol, 56); gl.bindVertexArray(bosVao); gl.uniform1i(u.uKip, 0); gl.drawArrays(gl.LINES, 0, tel * 112); gl.uniform1i(u.uKip, 1); gl.drawArrays(gl.POINTS, 0, tane);
  };
  const akimlar = ayna => {
    const k = S.konak && B[S.konak];
    if (S.akim) {
      const s = S.akim, t = s.t, a = s.a ? s.a.gogus() : [goz[0] - .6, goz[1] - .25, goz[2] - .6], b = s.b.gogus();
      if (s.sek) { const u = t < .42 ? yum(0, .42, t) * .97 : 1 - yum(.42, 1, t); akim(a, b, u, 0, .22 * (1 - yum(.8, 1, t)), .07, .3, 60, 500, ayna); }
      else akim(a, b, yum(0, .5, t) * 1.15, yum(.48, 1, t) * 1.1 - .12, .16, .085, .42, 84, 1100, ayna);
    } else if (S.hedef && k && S.hedef !== S.konak && B[S.hedef].hazir) {
      const u = .34 + .05 * Math.sin(zt * 5); akim(k.gogus(), B[S.hedef].gogus(), u * B[S.hedef].odak, -.2, .4, .035, .22, 22, 120, ayna);
    }
    if (S.wisp > .01) {
      const yol = t => [.35 + Math.sin(t * .6) * 1.0, 1.35 + Math.sin(t * .97) * .4, -3.4 + Math.cos(t * .43) * 1.1];
      akim(yol(zt - 1.5), yol(zt), 1.1, .02, .17 * S.wisp, .075, .25, 46, 420, ayna);
    }
  };
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
  if (S.ayna) {
    duz(1, -1, 24); duz(3, -1, 5); if (S.kapi > .02) duz(2, -1, 1); ortam(-1); bedenler(-1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); akimlar(-1); gl.depthMask(true);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }
  // zemin yansımanın üstüne yarı saydam serilir
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); duz(0, 1, 1);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
  duz(1, 1, 24); duz(3, 1, 5); if (S.kapi > .02) duz(2, 1, 1); ortam(1); bedenler(1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); akimlar(1); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

  // ışıma zinciri
  gl.bindVertexArray(bosVao); gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(P.kucult.p);
  for (let i = 1; i < 6; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, z[i].f); gl.viewport(0, 0, z[i].w, z[i].h); gl.bindTexture(gl.TEXTURE_2D, z[i - 1].t); gl.uniform2f(P.kucult.u.uP, 1 / z[i - 1].w, 1 / z[i - 1].h); gl.uniform1f(P.kucult.u.uIlk, i === 1 ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.useProgram(P.buyut.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = 5; i > 1; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, z[i - 1].f); gl.viewport(0, 0, z[i - 1].w, z[i - 1].h); gl.bindTexture(gl.TEXTURE_2D, z[i].t); gl.uniform2f(P.buyut.u.uP, 1 / z[i].w, 1 / z[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(P.son.p); const u = P.son.u;
  gl.bindTexture(gl.TEXTURE_2D, z[0].t); gl.uniform1i(u.uT, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, z[1].t); gl.uniform1i(u.uB, 1);
  gl.uniform1f(u.uZ, zt); gl.uniform1f(u.uKarart, S.karart); gl.uniform1f(u.uSars, S.sars); gl.uniform2f(u.uBoy, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* dünya → ekran (CSS pikseli) */
function ekran(p) {
  const m = VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w < .2) return null;
  return [(.5 + .5 * (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * tuval.clientWidth, (.5 - .5 * (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * tuval.clientHeight, w];
}
/* işaretçinin altındaki canlı beden */
function sec(x, y) {
  let iyi = null, d = 1e9;
  for (const k in B) {
    const b = B[k]; if (!b.hazir || k === S.konak || b.durum !== 'canli') continue; const rb = k === 'porselen';
    const u = ekran(b.bas()), a = ekran([b.yer[0], 0, b.yer[2]]); if (!u || !a) continue;
    const boy = a[1] - u[1], en = boy * (rb ? .85 : .27), ox = (u[0] + a[0]) / 2;
    if (y > u[1] - 12 && y < a[1] + 12 && Math.abs(x - ox) < Math.max(en, 24) && u[2] < d) { d = u[2]; iyi = k; }
  }
  return iyi;
}

/* ---------- döngü: yalnız sahne görünürken ---------- */
let kosuyor = false, son = 0, yavas = 0, olculen = 0;
function kare(t) {
  if (!kosuyor) return; const ham = (t - son) / 1000; son = t; const dt = Math.min(.05, Math.max(0, ham));
  guncelle(dt); ciz(); S.dinle('kare');
  if (ham < .5 && ++olculen > 40) {               // kademeli kalite: akıcılık çözünürlükten önce gelir
    yavas = kar(yavas, ham, .04);
    if (yavas > .027 && olculen > 100) { olculen = 0; yavas = 0; if (S.olcek > .8) S.olcek = .75; else if (S.seyrelt > .7) S.seyrelt = .6; else if (S.ayna) S.ayna = false; else if (S.olcek > .55) S.olcek = .55; }
  }
  requestAnimationFrame(kare);
}
function basla() { if (!kosuyor) { kosuyor = true; son = performance.now(); requestAnimationFrame(kare); } }
function dur() { kosuyor = false; }

export function sahneKur(dinle) {
  if (!gl || typeof DecompressionStream === 'undefined') return null;
  try { glKur(); } catch (e) { console.warn('sahne:', e.message); return null; }
  S.dinle = dinle || S.dinle;
  tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); dur(); document.documentElement.classList.add('sahne-yok'); });
  if (matchMedia('(pointer: coarse)').matches) { S.olcek = .8; S.seyrelt = .75; }
  const yukleme = B.hemsire.yukle().then(() => Promise.all(['teknisyen', 'zirhli', 'isci', 'porselen'].map(k => B[k].yukle().catch(e => console.warn(e)))));
  return { S, B, INSAN, kur, sicra, adimAt, sec, ekran, basla, dur, yukleme, terk, tek(dt) { guncelle(dt); ciz(); } };
}
