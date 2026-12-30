import type { StaticMap } from '../sim/terrain';

const VS = `#version 300 es
in vec2 p; uniform vec2 uRes; uniform vec3 uCam; out vec2 c;
void main(){ gl_Position=vec4(p,0.,1.); vec2 s=(p*.5+.5); s.y=1.-s.y; c=uCam.xy+(s-.5)*uRes/uCam.z; }`;

// The whole map is one rectangle. Each pixel finds its province from a jittered grid, so borders
// stay sharp at any zoom, and switching map mode only means swapping small colour textures.
const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
in vec2 c; out vec4 o;
uniform vec2 uSize; uniform float uPx, uTime, uFill, uTerr, uGlow, uNight; uniform int uSel; uniform bool uHover; uniform int uHov;
uniform sampler2D tH, tClim, tCol, tCol2, tSite; uniform usampler2D tId;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7+1.)*.08; }
float H(vec2 q){ return texture(tH,q/uSize).r; }
vec3 sea(float d, vec2 q){
  float t=clamp(-d*1.9,0.,1.); vec3 a=vec3(.655,.808,.808), b=vec3(.372,.576,.639); vec3 k=mix(a,b,smoothstep(0.,1.,t));
  // Shore lines, the way engravers drew water.
  float w=fract(-d*30.); float band=smoothstep(.26,.0,-d); float ln=smoothstep(.10,.0,abs(w-.5)-.03)*band; k=mix(k,vec3(.27,.47,.53),ln*.34);
  return k*(1.+.025*(fb(q*.35)-.5));
}
vec3 ground(float h,vec4 cl,vec2 q){
  float t=cl.r+(fb(q*.55)-.5)*.07, m=cl.g+(fb(q*.48+31.)-.5)*.14;
  vec3 des=vec3(.900,.800,.602), ste=vec3(.800,.773,.560), gra=vec3(.655,.725,.470), fo=vec3(.415,.560,.392), jun=vec3(.262,.482,.345), sav=vec3(.775,.730,.450), tun=vec3(.720,.738,.682), tai=vec3(.400,.522,.440), ice=vec3(.945,.962,.965);
  vec3 cold=mix(tun,tai,smoothstep(.22,.42,m)); vec3 tmp=mix(des,ste,smoothstep(.10,.22,m)); tmp=mix(tmp,gra,smoothstep(.24,.36,m)); tmp=mix(tmp,fo,smoothstep(.40,.56,m));
  vec3 hot=mix(des,ste,smoothstep(.14,.25,m)); hot=mix(hot,sav,smoothstep(.25,.42,m)); hot=mix(hot,jun,smoothstep(.54,.72,m));
  vec3 k=mix(cold,tmp,smoothstep(.30,.44,t)); k=mix(k,hot,smoothstep(.60,.76,t)); k=mix(ice,k,smoothstep(.06,.22,t));
  float hh=h+(fb(q*1.1)-.5)*.10; k=mix(k,vec3(.610,.556,.490),smoothstep(.42,.72,hh)*.85); k=mix(k,vec3(.965,.968,.965),smoothstep(.86,1.02,hh+(.5-t)*.35)); return k;
}
void main(){
  vec2 q=c; if(q.x<0.||q.y<0.||q.x>=uSize.x||q.y>=uSize.y){ o=uNight>.5?vec4(.055,.095,.165,1.):vec4(.372,.576,.639,1.); return; }
  float fine=(fb(q*2.3)-.5)*.045+(fb(q*7.)-.5)*.016; float h=H(q); float hs=h+fine*(1.-smoothstep(.0,.35,abs(h)));
  float e=.16; vec2 g=vec2(H(q+vec2(e,0))-H(q-vec2(e,0)),H(q+vec2(0,e))-H(q-vec2(0,e)))/(2.*e); float det=smoothstep(6.,30.,1./uPx); g+=det*.05*vec2(fb(q*5.+vec2(.1,0))-fb(q*5.-vec2(.1,0)),fb(q*5.+vec2(0,.1))-fb(q*5.-vec2(0,.1)))*step(0.,h)*(1.+6.*h);
  vec4 cl=texture(tClim,q/uSize);
  vec2 wq=q+vec2(fb(q*.9)-.5,fb(q*.9+40.)-.5)*.95+vec2(fb(q*3.1+7.)-.5,fb(q*3.1+70.)-.5)*.32;
  ivec2 b=ivec2(floor(wq)); float d1=99.; ivec2 c1=ivec2(-1); vec2 s1=vec2(0); bool isL=hs>0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 k=b+ivec2(x,y); if(k.x<0||k.y<0||k.x>=int(uSize.x)||k.y>=int(uSize.y))continue; vec4 s=texelFetch(tSite,k,0); if(s.b<.5)continue; vec2 v=vec2(k)+s.rg-wq; float d=dot(v,v); if(d<d1){d1=d;c1=k;s1=v;} }
  vec3 col; float ab=1.5*uPx;
  if(!isL){ col=sea(hs,q); col=mix(col,vec3(.16,.30,.36),smoothstep(ab*.055+.004,0.,-hs)*.75); }
  else {
    vec3 gr=ground(h,cl,q); float sh=clamp(1.+dot(g,vec2(.62,.78))*1.55,.55,1.35); float own=0.; if(c1.x>=0) own=texelFetch(tCol,c1,0).a; float tr=mix(max(uTerr,.72),uTerr,step(.01,own)); vec3 base=mix(vec3(dot(gr,vec3(.34,.45,.21)))*vec3(1.03,1.02,.97),gr,tr); base=mix(base,vec3(.93,.93,.90),(1.-tr)*.42);
    col=base;
    if(c1.x>=0){
      uint id=texelFetch(tId,c1,0).r; vec4 f=texelFetch(tCol,c1,0), f2=texelFetch(tCol2,c1,0); float bd=9.; float bs=9.;
      for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ ivec2 k=c1+ivec2(x,y); if((x==0&&y==0)||k.x<0||k.y<0||k.x>=int(uSize.x)||k.y>=int(uSize.y))continue; vec4 s=texelFetch(tSite,k,0); if(s.b<.5)continue; uint j=texelFetch(tId,k,0).r; vec2 v=vec2(k)+s.rg-wq; vec2 dd=v-s1; float bis=dot(.5*(s1+v),normalize(dd)); if(j!=id)bd=min(bd,bis); bool A=int(id)==uSel,B=int(j)==uSel; if(A!=B)bs=min(bs,bis); }
      float a=f.a*uFill; float edge=smoothstep(1.15,.0,bd)*uGlow; vec3 fc=f.rgb; if(f2.a>0.){ float st=fract((q.x+q.y)*1.35); float w=clamp(f2.a,.0,.5); float aa=clamp(uPx*1.9,.02,.3); float m=smoothstep(w+aa,w-aa,abs(st-.5)*2.); fc=mix(fc,f2.rgb,m*step(uPx,.4)+(1.-step(uPx,.4))*w); a=max(a,.55*uFill*step(.001,f2.a)); }
      col=mix(col,fc*mix(1.,.93,edge),clamp(a*(.62+.5*edge),0.,.97));
      if(f.a>0.||uGlow>.5){ float bw=1.15*uPx+.018; col=mix(col,fc*.36+vec3(.02,.03,.05),smoothstep(bw+uPx,bw-uPx*.4,bd)*.86*uGlow); }
      if(uSel>0){ float bw=1.5*uPx+.012; if(int(id)!=uSel) col=mix(col,vec3(dot(col,vec3(.33)))*1.06,.42); col=mix(col,vec3(.998,.985,.88),1.-smoothstep(bw,bw+uPx,bs)); }
      if(uHover){ int ci=c1.y*int(uSize.x)+c1.x; if(ci==uHov) col=mix(col,vec3(1.),.22); }
    }
    col*=sh; col=mix(col,vec3(.13,.20,.24),smoothstep(ab*.06+.006,0.,hs)*.8);
  }
  if(uNight>.5){ float l=dot(col,vec3(.3,.5,.2)); col=mix(vec3(l)*vec3(.17,.25,.38),col*.27,.4)*(isL?1.:.62)+vec3(.0,.012,.035); }
  o=vec4(col,1.);
}`;

export interface Paint { id: Uint16Array; col: Uint8Array; col2: Uint8Array; fill: number; terr: number; glow: number; night?: boolean }
export class MapGL {
  gl: WebGL2RenderingContext; prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> = {}; t: Record<string, WebGLTexture> = {}; w = 0; h = 0; paint: Paint | null = null;
  constructor(public cv: HTMLCanvasElement) {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true }); if (!gl) throw new Error('This browser has WebGL 2 turned off, and the map needs it.'); this.gl = gl;
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader'); return x; };
    const p = (this.prog = gl.createProgram()!); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link'); gl.useProgram(p);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uRes', 'uCam', 'uSize', 'uPx', 'uTime', 'uFill', 'uTerr', 'uGlow', 'uNight', 'uSel', 'uHover', 'uHov', 'tH', 'tClim', 'tCol', 'tCol2', 'tSite', 'tId']) this.u[n] = gl.getUniformLocation(p, n);
    ['tH', 'tClim', 'tCol', 'tCol2', 'tSite', 'tId'].forEach((n, i) => { this.t[n] = gl.createTexture()!; gl.uniform1i(this.u[n], i); }); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }
  private tex(n: string, unit: number, linear: boolean) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.t[n]); const f = linear ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  setMap(m: StaticMap) {
    const gl = this.gl; this.w = m.w; this.h = m.h; this.tex('tH', 0, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, m.hw, m.hh, 0, gl.RED, gl.FLOAT, m.hm);
    const c = new Uint8Array(m.n * 4), s = new Float32Array(m.n * 4); for (let i = 0; i < m.n; i++) { c[i * 4] = m.temp[i] * 255; c[i * 4 + 1] = Math.min(1, m.moist[i] + Math.min(0.25, Math.max(0, m.flux[i] - 8) / 90)) * 255; s[i * 4] = m.sx[i] - (i % m.w); s[i * 4 + 1] = m.sy[i] - Math.floor(i / m.w); s[i * 4 + 2] = m.land[i]; }
    // Sea cells borrow the climate of nearby land so that coasts do not fade to a wrong colour.
    for (let i = 0; i < m.n; i++) if (!m.land[i]) { let t = 0, u = 0, k = 0; for (let d = 0; d < 8; d++) { const j = m.nb[i * 8 + d]; if (j >= 0 && m.land[j]) { t += c[j * 4]; u += c[j * 4 + 1]; k++; } } if (k) { c[i * 4] = t / k; c[i * 4 + 1] = u / k; } }
    this.tex('tClim', 1, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); this.tex('tSite', 4, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m.w, m.h, 0, gl.RGBA, gl.FLOAT, s);
  }
  setPaint(p: Paint) { this.paint = p; const gl = this.gl, { w, h } = this; this.tex('tCol', 2, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.col); this.tex('tCol2', 3, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, p.col2); this.tex('tId', 5, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, w, h, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, p.id); }
  draw(cam: { x: number; y: number; z: number }, dpr: number, sel: number, hov: number) {
    const gl = this.gl, p = this.paint; if (!p || !this.w) return; const W = this.cv.width, H = this.cv.height; gl.viewport(0, 0, W, H); gl.uniform2f(this.u.uRes, W, H); gl.uniform3f(this.u.uCam, cam.x, cam.y, cam.z * dpr); gl.uniform2f(this.u.uSize, this.w, this.h); gl.uniform1f(this.u.uPx, 1 / (cam.z * dpr)); gl.uniform1f(this.u.uFill, p.fill); gl.uniform1f(this.u.uTerr, p.terr); gl.uniform1f(this.u.uGlow, p.glow); gl.uniform1f(this.u.uNight, p.night ? 1 : 0); gl.uniform1i(this.u.uSel, sel); gl.uniform1i(this.u.uHover, hov >= 0 ? 1 : 0); gl.uniform1i(this.u.uHov, hov); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
