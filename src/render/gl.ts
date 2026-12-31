import { isStrange } from '../sim/nature';
import { hue } from '../sim/life';
import { column } from '../sim/around';
import type { StaticMap } from '../sim/terrain';

const VS = `#version 300 es
in vec2 p; uniform vec2 uRes; uniform vec3 uCam; out vec2 c;
void main(){ gl_Position=vec4(p,0.,1.); vec2 s=(p*.5+.5); s.y=1.-s.y; c=uCam.xy+(s-.5)*uRes/uCam.z; }`;

// The whole map is one rectangle. Each pixel finds its province from a jittered grid, so borders
// stay sharp at any zoom, and switching map mode only means swapping small colour textures.
// The land itself never changes, so it can be drawn once into two textures (BAKE) and read back while things move (FAST).
const HEAD = `precision highp float; precision highp int; precision highp usampler2D;
in vec2 c;
uniform vec2 uSize; uniform float uPx, uLine, uFill, uTerr, uGlow, uNight, uRelief, uTopo, uFlat, uRound; uniform int uSel; uniform bool uHover; uniform int uHov;
uniform vec4 uLeaf, uDeep; uniform sampler2D tH, tClim, tCol, tCol2, tSite, tBakeA, tBakeB; uniform usampler2D tId;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7+1.)*.08; }
float H(vec2 q){ return texture(tH,q/uSize).r; }
// Another sun, another green. Keeps how light a colour is and changes what it is.
vec3 dye(vec3 k, vec3 c){ vec3 w=vec3(.30,.59,.11); return clamp(c*(dot(k,w)/dot(c,w)),0.,1.); }
vec3 sea(float d, float n){
  float t=clamp(-d*1.9,0.,1.); vec3 a=vec3(.655,.808,.808), b=vec3(.372,.576,.639); vec3 k=mix(a,b,smoothstep(0.,1.,t));
  // Shore lines, the way engravers drew water.
  float w=fract(-d*30.); float band=smoothstep(.26,.0,-d); float ln=smoothstep(.10,.0,abs(w-.5)-.03)*band; k=mix(k,vec3(.27,.47,.53),ln*.34); if(uDeep.a>0.) k=mix(k,dye(k,uDeep.rgb),uDeep.a);
  return k*(1.+.025*(n-.5));
}
float Hs(vec2 q);
vec3 ground(vec4 r,vec4 cl,vec2 q){ float h=r.x, steep=length(r.yz);
  float t=cl.r+(fb(q*.55)-.5)*.07, m=cl.g+(fb(q*.48+31.)-.5)*.14;
  vec3 des=vec3(.900,.800,.602), ste=vec3(.800,.773,.560), gra=vec3(.655,.725,.470), fo=vec3(.415,.560,.392), jun=vec3(.262,.482,.345), sav=vec3(.775,.730,.450), tun=vec3(.720,.738,.682), tai=vec3(.400,.522,.440), ice=vec3(.945,.962,.965);
  vec3 cold=mix(tun,tai,smoothstep(.22,.42,m)); vec3 tmp=mix(des,ste,smoothstep(.10,.22,m)); tmp=mix(tmp,gra,smoothstep(.24,.36,m)); tmp=mix(tmp,fo,smoothstep(.40,.56,m));
  vec3 hot=mix(des,ste,smoothstep(.14,.25,m)); hot=mix(hot,sav,smoothstep(.25,.42,m)); hot=mix(hot,jun,smoothstep(.54,.72,m));
  vec3 k=mix(cold,tmp,smoothstep(.30,.44,t)); k=mix(k,hot,smoothstep(.60,.76,t)); k=mix(ice,k,smoothstep(.06,.22,t));
  if(uLeaf.a>0.){ float v=clamp((k.g-.5*(k.r+k.b)-.012)*9.,0.,1.); k=mix(k,dye(k,uLeaf.rgb),v*uLeaf.a); }
  float leafy=smoothstep(.36,.62,m)*smoothstep(.16,.34,t)*(1.-smoothstep(.40,.66,h));
  float near=smoothstep(4.,14.,1./uPx); k*=1.+leafy*near*(vn(q*17.)*.6+vn(q*37.)*.4-.5)*.30; k*=1.+(fb(q*9.)-.5)*.10*near;
  float hh=h+(fb(q*1.1)-.5)*.10; float bare=max(smoothstep(.40,.70,hh)*.85,smoothstep(.42,.95,steep)*.75); vec3 stone=mix(vec3(.585,.530,.465),vec3(.700,.655,.590),vn(q*3.3+r.w)); k=mix(k,stone,bare);
  k=mix(k,vec3(.965,.972,.980),smoothstep(.76,.98,mix(Hs(q),h,.35)+(fb(q*2.4)-.5)*.16+(.5-t)*.38-max(0.,steep-.6)*.25)); float mn=cl.b+(fb(q*2.6)-.5)*.3*step(.05,cl.b); k=mix(k,vec3(.56,.47,.80),smoothstep(.34,.95,mn)*.62); return k;
}
`;
// Colours by height alone, the way survey maps are tinted: green lowland, straw, ochre, brown, then snow.
const TINTS = `
vec3 tint(float h){
  if(h<0.){ float t=clamp(-h,0.,1.); vec3 k=mix(vec3(.80,.90,.92),vec3(.60,.77,.84),smoothstep(0.,.18,t)); k=mix(k,vec3(.42,.62,.74),smoothstep(.15,.5,t)); return mix(k,vec3(.28,.47,.63),smoothstep(.45,1.,t)); }
  vec3 k=mix(vec3(.66,.79,.62),vec3(.80,.86,.67),smoothstep(0.,.14,h)); k=mix(k,vec3(.94,.90,.71),smoothstep(.12,.30,h)); k=mix(k,vec3(.90,.76,.54),smoothstep(.28,.50,h)); k=mix(k,vec3(.78,.60,.43),smoothstep(.48,.70,h)); k=mix(k,vec3(.70,.58,.51),smoothstep(.68,.84,h)); return mix(k,vec3(.97,.97,.96),smoothstep(.84,1.02,h));
}
`;
// Heights are stored a few to a province. Read plainly they show their corners, so they are read through a smooth curve.
// Then water is let loose on them: grooves that run down the slope, smaller ones into larger ones, as rain would cut them.
const RELIEF = `
float Hs(vec2 q){ vec2 n=vec2(textureSize(tH,0)); vec2 p=q/uSize*n-.5; vec2 i=floor(p),f=p-i; vec2 f2=f*f,f3=f2*f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3; vec2 a=w0+w1,b=w2+w3; vec2 u=(i-.5+w1/a)/n, v=(i+1.5+w3/b)/n;
  return mix(mix(texture(tH,vec2(v.x,v.y)).r,texture(tH,vec2(u.x,v.y)).r,a.x),mix(texture(tH,vec2(v.x,u.y)).r,texture(tH,vec2(u.x,u.y)).r,a.x),a.y); }
vec2 h22(vec2 p){ vec3 k=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); k+=dot(k,k.yzx+33.33); return fract((k.xx+k.yz)*k.zy); }
// One size of groove. dir points across the slope. Gives height and its two slopes.
vec3 groove(vec2 p,vec2 dir){ vec2 ip=floor(p),fp=p-ip; vec3 va=vec3(0); float wt=0.;
  for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 o=vec2(x,y); vec2 pp=fp-o+(h22(ip+o)-.5)*.9; float d=dot(pp,pp); float w=exp(-d*2.2); wt+=w; float m=dot(pp,dir); va+=vec3(cos(m),-sin(m)*dir)*w; }
  return va/wt; }
// x: height with the grooves in it. yz: slope. w: how much this spot is a crest (1) or a gully (-1).
vec4 relief(vec2 q,int fine){
  float e=.14; float h=Hs(q); vec2 g=vec2(Hs(q+vec2(e,0))-Hs(q-vec2(e,0)),Hs(q+vec2(0,e))-Hs(q-vec2(0,e)))/(2.*e);
  if(h<-.02) return vec4(h,g,0.);
  float steep=length(g); float rock=smoothstep(.16,.62,h)*.62+smoothstep(.05,.42,steep)*.55+.035; rock*=smoothstep(-.02,.08,h);
  vec2 wob=vec2(vn(q*1.7)-.5,vn(q*1.7+9.)-.5)*.5; vec2 s=g+wob*.35; vec3 sum=vec3(0); float a=.21*rock, f=.42, crest=0., ca=.55;
  for(int i=0;i<fine;i++){ vec2 way=s+sum.yz; float l=length(way); vec2 dir=vec2(-way.y,way.x)/max(l,.02)*min(1.,l*9.)*5.2; vec3 k=groove(q*f+wob*.6,dir); sum+=k*vec3(a,a*f,a*f); crest+=k.x*ca; a*=.43; ca*=.62; f*=2.03; }
  return vec4(h+(sum.x-a*.3)*.9,g+sum.yz,crest*min(1.,rock*1.6));
}
// Light from the upper left. Bright on slopes that face it, dark in gullies, and long shade behind high ground.
float light(vec4 r,vec2 q,float deep){
  vec3 n=normalize(vec3(-r.yz*1.15,1.)); float d=dot(n,normalize(vec3(-.52,-.64,.72))); float sh=mix(1.,d/.70,1.)+r.w*.10;
  if(deep>1.&&r.x>0.){ float low=0.; for(int i=1;i<=9;i++){ float t=float(i)*.23; low=max(low,(Hs(q-vec2(.62,.78)*t)-r.x)/t-.16); } sh*=1.-.42*smoothstep(0.,.34,low); }
  return clamp(sh,.34,1.56);
}
`;
// Everything about one spot that never changes. Noise does not know that the world is round, so just before the seam the
// spot is worked out twice, once as the end of the map and once as its beginning, and one fades into the other.
const TERRAIN = `
struct Spot{ vec3 gr; float sh, hs, swell; vec2 wo; };
Spot spot(vec2 q,int fine,float deep){
  Spot o; vec4 rl=relief(q,fine); float raw=H(q); float rag=(fb(q*2.3)-.5)*.045+(fb(q*7.)-.5)*.016; o.hs=raw+rag*(1.-smoothstep(.0,.35,abs(raw)));
  o.wo=vec2(fb(q*.9)-.5,fb(q*.9+40.)-.5)*.95+vec2(fb(q*3.1+7.)-.5,fb(q*3.1+70.)-.5)*.32; o.swell=fb(q*.35); o.gr=vec3(.6); o.sh=1.;
  if(o.hs>-.12){ o.gr=ground(rl,texture(tClim,q/uSize),q); o.sh=light(rl,q,deep); } return o; }
Spot land(vec2 q,float deep){
  float px=1./uPx; int fine=px<5.?4:px<12.?5:px<26.?6:7; Spot a=spot(q,fine,deep); if(uRound<.5) return a;
  float s=smoothstep(uSize.x-3.,uSize.x-.02,q.x); if(s<=0.) return a; Spot b=spot(q-vec2(uSize.x,0.),fine,deep);
  return Spot(mix(a.gr,b.gr,s),mix(a.sh,b.sh,s),mix(a.hs,b.hs,s),mix(a.swell,b.swell,s),mix(a.wo,b.wo,s)); }
`;
const BAKE = `#version 300 es
${HEAD}${RELIEF}${TERRAIN}layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;
void main(){ Spot p=land(c,2.); oA=vec4(p.gr,(p.sh-.3)/1.3); oB=vec4(p.hs,p.wo,p.swell); }`;
const body = (fast: boolean) => `#version 300 es
${fast ? '#define FAST' : ''}
${HEAD}${TINTS}${RELIEF}${fast ? '' : TERRAIN}out vec4 o;
// Where a column is kept, and whether there is one at all.
int col0(int x){ int w=int(uSize.x); return uRound>.5?(x+w*2)%w:x; }
bool off(ivec2 k){ return k.y<0||k.y>=int(uSize.y)||(uRound<.5&&(k.x<0||k.x>=int(uSize.x))); }
// Beyond the edge of a flat world the sea falls for a while, and then there is only the dark.
vec3 beyond(vec2 q){ vec2 far=max(max(-q,q-uSize),0.); float d=max(far.x,far.y); float along=far.x>far.y?q.y:q.x; float streak=vn(vec2(along*5.,d*.7))*.6+vn(vec2(along*17.,d*1.6))*.4;
  float fall=smoothstep(7.,0.,d); vec3 dark=vec3(.045,.06,.10)+vec3(.5,.55,.6)*step(.9965,h1(floor(q*7.)))*smoothstep(3.,9.,d); vec3 water=mix(vec3(.33,.55,.63),vec3(.86,.94,.95),streak*smoothstep(0.,.8,d)); return mix(dark,water,fall*fall*(.55+.45*streak)); }
void main(){
  vec2 q=c; if(uRound>.5) q.x=mod(q.x,uSize.x); else if(q.x<0.||q.y<0.||q.x>=uSize.x||q.y>=uSize.y){ o=vec4(beyond(q)*(uNight>.5?.6:1.),1.); return; }
  if(q.x<0.||q.y<0.||q.x>=uSize.x||q.y>=uSize.y){ vec3 dp=vec3(.372,.576,.639); if(uDeep.a>0.) dp=mix(dp,dye(dp,uDeep.rgb),uDeep.a); o=uNight>.5?vec4(.055,.095,.165,1.):vec4(dp,1.); return; }
#ifdef FAST
  vec4 A=texture(tBakeA,q/uSize), B=texture(tBakeB,q/uSize); float hs=B.r, swell=B.a, sh=A.a*1.3+.3; vec2 wq=q+B.gb; vec3 gr=A.rgb;
#else
  Spot p=land(q,uRelief); float hs=p.hs, swell=p.swell, sh=p.sh; vec2 wq=q+p.wo; vec3 gr=p.gr;
#endif
  ivec2 b=ivec2(floor(wq)); float d1=99.; ivec2 c1=ivec2(-1); vec2 s1=vec2(0); bool isL=hs>0.;
  if(isL)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 k=b+ivec2(x,y); if(off(k))continue; vec4 s=texelFetch(tSite,ivec2(col0(k.x),k.y),0); if(s.b<.5)continue; vec2 v=vec2(k)+s.rg-wq; float d=dot(v,v); if(d<d1){d1=d;c1=k;s1=v;} }
  vec3 col; bool got=d1<98.; ivec2 at=ivec2(col0(c1.x),c1.y); float ab=1.5*uLine;
  if(!isL){ col=sea(hs,swell);
    if(uFlat>.5) col=vec3(.62,.735,.765); if(uTopo>.5) col=tint(hs); col=mix(col,vec3(.16,.30,.36),smoothstep(ab*.055+.004,0.,-hs)*.75); }
  else {
    float own=0.; if(got) own=texelFetch(tCol,at,0).a; float tr=mix(max(uTerr,.72),uTerr,step(.01,own)); vec3 base=mix(vec3(dot(gr,vec3(.34,.45,.21)))*vec3(1.03,1.02,.97),gr,tr); base=mix(base,vec3(.93,.93,.90),(1.-tr)*.42);
    // A plain sheet: only colours and shores, no ground to read through.
    if(uFlat>.5){ base=vec3(.90,.902,.872); sh=1.; }
    col=base;
    if(got){
      uvec2 me=texelFetch(tId,at,0).rg; uint id=me.r; vec4 f=texelFetch(tCol,at,0), f2=texelFetch(tCol2,at,0); float bd=9.; float bs=9.;
      // Inside a realm there is no border to look for.
      if(me.g>0u)for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ ivec2 k=c1+ivec2(x,y); if((x==0&&y==0)||off(k))continue; ivec2 kk=ivec2(col0(k.x),k.y); vec4 s=texelFetch(tSite,kk,0); if(s.b<.5)continue; uint j=texelFetch(tId,kk,0).r; vec2 v=vec2(k)+s.rg-wq; vec2 dd=v-s1; float bis=dot(.5*(s1+v),normalize(dd)); if(j!=id)bd=min(bd,bis); bool A=int(id)==uSel,B=int(j)==uSel; if(A!=B)bs=min(bs,bis); }
      float a=f.a*uFill; float edge=smoothstep(1.15,.0,bd)*uGlow; vec3 fc=f.rgb; if(f2.a>0.){ float st=fract(q.x*floor(uSize.x*1.35)/uSize.x+q.y*1.35); float w=clamp(f2.a,.0,.5); float aa=clamp(uPx*1.9,.02,.3); float m=smoothstep(w+aa,w-aa,abs(st-.5)*2.); fc=mix(fc,f2.rgb,m*step(uPx,.4)+(1.-step(uPx,.4))*w); a=max(a,.55*uFill*step(.001,f2.a)); }
      col=mix(col,fc*mix(1.,.93,edge),clamp(a*(.62+.5*edge),0.,.97));
      if(f.a>0.||uGlow>.5){ float bw=1.15*uLine+.018; col=mix(col,fc*.36+vec3(.02,.03,.05),smoothstep(bw+uPx,bw-uPx*.4,bd)*.86*uGlow); }
      if(uSel>0){ float bw=1.5*uLine+.012; if(int(id)!=uSel) col=mix(col,vec3(dot(col,vec3(.33)))*1.06,.42); col=mix(col,vec3(.998,.985,.88),1.-smoothstep(bw,bw+uPx,bs)); }
      if(uHover){ int ci=at.y*int(uSize.x)+at.x; if(ci==uHov) col=mix(col,vec3(1.),.22); }
    }
    if(uTopo>.5){ col=tint(hs); sh=mix(1.,sh,.62); } float lit=clamp(1.+(sh-1.)*mix(.86,1.12,step(1.01,uRelief)),.34,1.55); col*=lit; col=mix(col,col*vec3(.86,.93,1.14),clamp(1.-lit,0.,.6)); col=mix(col,col*vec3(1.05,1.01,.93),clamp(lit-1.,0.,.5)); col=mix(col,vec3(.13,.20,.24),smoothstep(ab*.06+.006,0.,hs)*.8);
  }
  if(uNight>.5){ float l=dot(col,vec3(.3,.5,.2)); col=mix(vec3(l)*vec3(.17,.25,.38),col*.27,.4)*(isL?1.:.62)+vec3(.0,.012,.035); }
  o=vec4(col,1.);
}`;

/** For scripts/clips.mjs: points for one province in the land that is drawn once, for a film that may take its time. */
export const FILM = { fine: 0 };

export interface Paint {
  id: Uint16Array;
  col: Uint8Array;
  col2: Uint8Array;
  fill: number;
  terr: number;
  glow: number;
  night?: boolean;
  /** Coloured by height and nothing else. */ topo?: boolean;
  /** Colours on a plain sheet, without the ground showing through. */ flat?: boolean;
}
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
const TEX = ['tH', 'tClim', 'tCol', 'tCol2', 'tSite', 'tId', 'tBakeA', 'tBakeB'];
/** Texels to a province in the drawn-once land. */
const DENSITY = 14;
export class MapGL {
  gl: WebGL2RenderingContext;
  private whole: Prog | null = null;
  quick: Prog | null = null;
  bake: Prog | null = null;
  t: Record<string, WebGLTexture> = {};
  w = 0;
  h = 0;
  round = false;
  paint: Paint | null = null;
  private baked = false;
  private land = new Uint8Array(0);
  private ids = new Uint16Array(0);
  private fbo: WebGLFramebuffer | null = null;
  constructor(
    public cv: HTMLCanvasElement,
    private light = false,
  ) {
    let why = 'the browser gave no reason';
    const hear = (e: Event) => {
      why = (e as WebGLContextEvent).statusMessage || why;
    };
    cv.addEventListener('webglcontextcreationerror', hear);
    // The second, plainer request is for drivers that refuse the first.
    const gl =
      cv.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true }) ??
      cv.getContext('webgl2');
    cv.removeEventListener('webglcontextcreationerror', hear);
    if (!gl) throw new Error(`no WebGL 2 (${why})`);
    this.gl = gl;
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of TEX) this.t[n] = gl.createTexture()!;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
      try {
        this.quick = this.program(body(true));
        this.bake = this.program(BAKE);
      } catch {
        this.quick = null;
      }
    }
    // Drawing the land afresh for every picture is too much for a phone, and a phone that chokes loses WebGL.
    if (light && !this.quick) throw new Error('this phone cannot keep the land drawn');
    if (!this.quick) void this.full;
  }
  /** Draws everything from nothing for each pixel. Slow and fine. Made only when first needed. */
  private get full(): Prog {
    return (this.whole ??= this.program(body(false)));
  }
  /** Draws in strips, handing each to the card on its own, so that no single piece of work takes long. */
  private strips(width: number, height: number, n: number) {
    const gl = this.gl;
    gl.enable(gl.SCISSOR_TEST);
    for (let i = 0; i < n; i++) {
      const from = Math.floor((i * height) / n);
      gl.scissor(0, from, width, Math.floor(((i + 1) * height) / n) - from);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.flush();
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  private program(fs: string): Prog {
    const gl = this.gl;
    const sh = (t: number, s: string) => {
      const x = gl.createShader(t)!;
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader');
      return x;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    gl.useProgram(p);
    const u: Prog['u'] = {};
    for (const n of [
      'uRes',
      'uCam',
      'uSize',
      'uPx',
      'uLine',
      'uFill',
      'uTerr',
      'uGlow',
      'uNight',
      'uRelief',
      'uTopo',
      'uFlat',
      'uRound',
      'uSel',
      'uHover',
      'uHov',
      'uLeaf',
      'uDeep',
      ...TEX,
    ]) {
      u[n] = gl.getUniformLocation(p, n);
    }
    TEX.forEach((n, i) => gl.uniform1i(u[n], i));
    return { p, u };
  }
  /** Draws the land once, for quick reuse. Returns false where the device cannot. */
  private ready(): boolean {
    if (!this.quick || !this.bake) return false;
    if (this.baked) return true;
    const gl = this.gl;
    const D = Math.min(
      FILM.fine || (this.light ? 9 : DENSITY),
      Math.floor(gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(this.w, this.h)),
    );
    const W = this.w * D;
    const H = this.h * D;
    // Unbind first: a texture cannot be read and drawn into at once.
    this.tex('tBakeA', 6, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.tex('tBakeB', 7, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.fbo ??= gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.t.tBakeA, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.t.tBakeB, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) {
      const { p, u } = this.bake;
      gl.useProgram(p);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.uRes, W, -H);
      gl.uniform3f(u.uCam, this.w / 2, this.h / 2, D);
      gl.uniform2f(u.uSize, this.w, this.h);
      gl.uniform1f(u.uRound, this.round ? 1 : 0);
      gl.uniform1f(u.uPx, 1 / D);
      this.skies(u);
      this.strips(W, H, this.light ? 24 : 8);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      this.quick = null;
      return false;
    }
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, this.t.tBakeA);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, this.t.tBakeB);
    return (this.baked = true);
  }
  private tex(n: string, unit: number, linear: boolean) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.t[n]);
    const f = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this.round ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  private leaf = [0, 0, 0, 0];
  private deep = [0, 0, 0, 0];
  private skies(u: Prog['u']) {
    this.gl.uniform4fv(u.uLeaf, this.leaf);
    this.gl.uniform4fv(u.uDeep, this.deep);
  }
  setMap(m: StaticMap) {
    const n = m.nat;
    const rgb = (c: number) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    this.leaf = n && isStrange(n?.kind) ? [...rgb(hue(n.leaf, 0.2, 0.5)), 0.95] : [0, 0, 0, 0];
    this.deep = n && isStrange(n?.kind) ? [...rgb(hue(n.water, 0.2, 0.5)), 0.95] : [0, 0, 0, 0];
    const gl = this.gl;
    this.w = m.w;
    this.h = m.h;
    this.round = m.round;
    this.baked = false;
    this.land = new Uint8Array(m.land);
    this.tex('tH', 0, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, m.hw, m.hh, 0, gl.RED, gl.FLOAT, m.hm);
    const c = new Uint8Array(m.n * 4);
    const s = new Float32Array(m.n * 4);
    for (let i = 0; i < m.n; i++) {
      c[i * 4] = m.temp[i] * 255;
      c[i * 4 + 1] = Math.min(1, m.moist[i] + Math.min(0.25, Math.max(0, m.flux[i] - 8) / 90)) * 255;
      if (m.mana) c[i * 4 + 2] = m.mana[i] * 255;
      s[i * 4] = m.sx[i] - (i % m.w);
      s[i * 4 + 1] = m.sy[i] - Math.floor(i / m.w);
      s[i * 4 + 2] = m.land[i];
    }
    // Sea cells borrow the climate of nearby land so that coasts do not fade to a wrong colour.
    for (let i = 0; i < m.n; i++) {
      if (!m.land[i]) {
        let t = 0;
        let u = 0;
        let k = 0;
        for (let d = 0; d < 8; d++) {
          const j = m.nb[i * 8 + d];
          if (j >= 0 && m.land[j]) {
            t += c[j * 4];
            u += c[j * 4 + 1];
            k++;
          }
        }
        if (k) {
          c[i * 4] = t / k;
          c[i * 4 + 1] = u / k;
        }
      }
    }
    this.tex('tClim', 1, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.tex('tSite', 4, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m.w, m.h, 0, gl.RGBA, gl.FLOAT, s);
  }
  setPaint(p: Paint) {
    this.paint = p;
    const gl = this.gl;
    const { w, h } = this;
    this.tex('tCol', 2, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.col);
    this.tex('tCol2', 3, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.col2);
    this.tex('tId', 5, false);
    if (this.ids.length !== w * h * 2) this.ids = new Uint16Array(w * h * 2);
    const o = this.ids;
    const L = this.land;
    const id = p.id;
    // The second number says whether another realm lies within reach, so the shader only looks for borders where there are some.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        o[i * 2] = id[i];
        let near = 0;
        if (L[i]) {
          for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2) && !near; v++) {
            for (let u = x - 2; u <= x + 2; u++) {
              const col = column(this, u);
              if (col < 0) continue;
              const j = v * w + col;
              if (L[j] && id[j] !== id[i]) {
                near = 1;
                break;
              }
            }
          }
        }
        o[i * 2 + 1] = near;
      }
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16UI, w, h, 0, gl.RG_INTEGER, gl.UNSIGNED_SHORT, o);
  }
  /** `dpr` is the canvas's own scale and `line` the screen's, so lines keep their width when the canvas is coarser. */
  draw(
    cam: { x: number; y: number; z: number },
    dpr: number,
    sel: number,
    hov: number,
    fast = false,
    line = dpr,
    relief = 1,
  ) {
    const gl = this.gl;
    const k = this.paint;
    if (!k || !this.w) return;
    const ready = fast && this.ready();
    const { p, u } = ready ? this.quick! : this.full;
    const W = this.cv.width;
    const H = this.cv.height;
    gl.useProgram(p);
    this.skies(u);
    gl.viewport(0, 0, W, H);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform3f(u.uCam, cam.x, cam.y, cam.z * dpr);
    gl.uniform2f(u.uSize, this.w, this.h);
    gl.uniform1f(u.uPx, 1 / (cam.z * dpr));
    gl.uniform1f(u.uLine, 1 / (cam.z * line));
    gl.uniform1f(u.uFill, k.fill);
    gl.uniform1f(u.uTerr, k.terr);
    gl.uniform1f(u.uGlow, k.glow);
    gl.uniform1f(u.uNight, k.night ? 1 : 0);
    gl.uniform1f(u.uRelief, relief);
    gl.uniform1f(u.uTopo, k.topo ? 1 : 0);
    gl.uniform1f(u.uFlat, k.flat ? 1 : 0);
    gl.uniform1f(u.uRound, this.round ? 1 : 0);
    gl.uniform1i(u.uSel, sel);
    gl.uniform1i(u.uHover, hov >= 0 ? 1 : 0);
    gl.uniform1i(u.uHov, hov);
    if (ready) gl.drawArrays(gl.TRIANGLES, 0, 3);
    else this.strips(W, H, this.light ? 12 : 4);
  }
}
