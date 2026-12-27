// The picture's last steps: a wide soft glow built from ever smaller copies, a shallow focus for the close camera, then tone and grade.
import * as T from 'three';
import { VS } from './glsl.js';
export class Post {
  constructor(R, { low = false } = {}) {
    this.R = R; this.low = low; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q);
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: low ? 0 : 4 }); this.main.depthTexture = new T.DepthTexture(4, 4); this.main.depthTexture.type = T.UnsignedIntType; this.L = Array.from({ length: low ? 5 : 6 }, () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })); this.Up = this.L.slice(0, -1).map(() => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
    const mk = (fs, un) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
    // the first step throws away broken pixels: one of those, blurred, is a black hole across half the screen
    this.dn = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float first;vec3 S(vec2 o){vec3 c=texture2D(t,u+o*px).rgb;if(first>.5){bool ok=c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<6e4&&c.g<6e4&&c.b<6e4;c=ok?min(c,vec3(40.)):vec3(0.);float l=max(c.r,max(c.g,c.b));c/=1.+l*.06;}return c;}
void main(){vec3 a=S(vec2(-2,2))+S(vec2(2,2))+S(vec2(-2,-2))+S(vec2(2,-2)),b=S(vec2(0,2))+S(vec2(0,-2))+S(vec2(2,0))+S(vec2(-2,0)),c=S(vec2(-1,1))+S(vec2(1,1))+S(vec2(-1,-1))+S(vec2(1,-1)),d=S(vec2(0));gl_FragColor=vec4(a*.03125+b*.0625+c*.125+d*.125,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.up = mk(`varying vec2 u;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(b,u+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(texture2D(t,u).rgb+c/16.*k,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
    // very bright edges defeat the usual smoothing, so jagged steps are found and smoothed once more in the finished picture
    this.ldr = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.aa = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.35,.5,.15));}
void main(){vec3 m=texture2D(t,u).rgb;float a=L(texture2D(t,u+vec2(-1,-1)*px).rgb),b=L(texture2D(t,u+vec2(1,-1)*px).rgb),c=L(texture2D(t,u+vec2(-1,1)*px).rgb),d=L(texture2D(t,u+vec2(1,1)*px).rgb),e=L(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.035,hi*.10)){gl_FragColor=vec4(m,1.);return;}
vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*r,vec2(-8.),vec2(8.))*px;vec3 p=.5*(texture2D(t,u+g*(1./3.-.5)).rgb+texture2D(t,u+g*(2./3.-.5)).rgb),q=p*.5+.25*(texture2D(t,u-g*.5).rgb+texture2D(t,u+g*.5).rgb);float l=L(q);gl_FragColor=vec4(l<lo||l>hi?p:q,1.);}`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.fin = mk(`varying vec2 u;uniform sampler2D t,b,s1,s2,dz;uniform float time,close,focus,near,far,flash,dim,wide,warm;uniform float ink;uniform vec3 fc;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 ok(vec3 c){bool g=c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<6e4&&c.g<6e4&&c.b<6e4;return g?c:vec3(0.);}
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec2 q=u-.5;vec2 ca=q*dot(q,q)*(.006+.012*flash);vec3 c=ok(texture2D(t,u).rgb);c.r=ok(texture2D(t,u-ca).rgb).r;c.b=ok(texture2D(t,u+ca).rgb).b;
 float z=texture2D(dz,u).x;z=near*far/(far-z*(far-near));float co=clamp(abs(z-focus)/focus*1.5-.42,0.,1.)*close*(1.-smoothstep(.55,1.5,max(c.r,max(c.g,c.b))));if(co>.001){vec3 m=co<.5?mix(c,texture2D(s1,u).rgb,co*2.):mix(texture2D(s1,u).rgb,texture2D(s2,u).rgb,co*2.-1.);c=m;}
 vec3 g=texture2D(b,u).rgb;c=c*(1.-dim)+g*(.085+.05*flash);c+=fc*flash*.05;
 if(ink>0.){float L0=dot(c,vec3(.25,.6,.15));float nr=1.-smoothstep(focus*1.22,focus*1.40,z);vec3 bk=mix(fc*1.5+.12,fc*fc*.10,smoothstep(.05,.62,length(q*vec2(wide,1.))));vec3 k=mix(bk,vec3(.0),nr);k+=mix(fc,vec3(1.),.65)*smoothstep(.9,2.2,L0)*nr*2.;c=mix(c,k,ink);}
 float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.12);c*=1.18;c=aces(c);c=pow(c,vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.32);float L=dot(c,vec3(.3,.59,.11));c+=vec3(.010,.004,.030)*(1.-L)*(1.-L);c*=1.-dot(q*vec2(wide,1.),q*vec2(wide,1.))*(.62+.5*close);c+=(h(u*917.+fract(time))-.5)*.018;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, s1: { value: null }, s2: { value: null }, dz: { value: null }, time: { value: 0 }, close: { value: 0 }, focus: { value: 10 }, near: { value: 0.1 }, far: { value: 700 }, flash: { value: 0 }, dim: { value: 0 }, wide: { value: 1 }, ink: { value: 0 }, warm: { value: 0 }, fc: { value: new T.Color(1, 0.8, 0.5) } });
  }
  size(w, h) { w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); this.main.setSize(w, h); this.ldr.setSize(w, h); let a = w, b = h; this.L.forEach((l, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); l.setSize(a, b); this.Up[i]?.setSize(a, b); }); this.fin.uniforms.wide.value = Math.min(1.15, w / h); }
  pass(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  render(S, cam, out = null) {
    const R = this.R; R.setRenderTarget(this.main); R.clear(); R.render(S, cam); let src = this.main; this.L.forEach((l, i) => { const u = this.dn.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.dn, l); src = l; });
    let low = this.L.at(-1); for (let i = this.Up.length - 1; i >= 0; i--) { const u = this.up.uniforms; u.t.value = this.L[i].texture; u.b.value = low.texture; u.px.value.set(1 / low.width, 1 / low.height); u.k.value = 0.92; this.pass(this.up, this.Up[i]); low = this.Up[i]; }
    const f = this.fin.uniforms; f.t.value = this.main.texture; f.b.value = low.texture; f.s1.value = this.L[1].texture; f.s2.value = this.L[2].texture; f.dz.value = this.main.depthTexture; f.near.value = cam.near; f.far.value = cam.far; this.pass(this.fin, this.ldr); this.aa.uniforms.t.value = this.ldr.texture; this.aa.uniforms.px.value.set(1 / this.ldr.width, 1 / this.ldr.height); this.pass(this.aa, out);
  }
}
