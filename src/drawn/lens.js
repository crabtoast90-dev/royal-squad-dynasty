// What the finished picture goes through: light spilling over (bloom), a wave of bent air from big blows, colours split for an instant, lines of speed in ink, the corners darkened.
import * as T from 'three';
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Lens {
  constructor(R, low) {
    this.R = R; this.low = low; const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.a = new T.WebGLRenderTarget(4, 4, { ...o, samples: low ? 0 : 2 }); this.b = [0, 1, 2, 3].map(() => new T.WebGLRenderTarget(4, 4, o)); this.cam = new T.Camera(); this.S = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.S.add(this.q);
    const m = (f, uniforms) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms });
    this.pick = m('uniform sampler2D m;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(vec3(4.),texture2D(m,u+p*vec2(float(i/2)*2.-1.,mod(float(i),2.)*2.-1.)).rgb);c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.02,1.7,l),1.);}', { m: { value: null }, p: { value: new T.Vector2() } });
    this.blur = m('uniform sampler2D m;uniform vec2 p;void main(){vec3 c=texture2D(m,u).rgb*.227;c+=(texture2D(m,u+p*1.385).rgb+texture2D(m,u-p*1.385).rgb)*.316;c+=(texture2D(m,u+p*3.231).rgb+texture2D(m,u-p*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', { m: { value: null }, p: { value: new T.Vector2() } });
    this.U = { m: { value: this.a.texture }, b1: { value: this.b[0].texture }, b2: { value: this.b[2].texture }, w: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 0)) }, asp: { value: 1 }, split: { value: 0 }, lines: { value: 0 }, at: { value: new T.Vector2(0.5, 0.5) }, t: { value: 0 }, dark: { value: 0 }, flash: { value: new T.Vector4(0, 0, 0, 0) } };
    this.fin = m(`uniform sampler2D m,b1,b2;uniform vec4 w[3],flash;uniform float asp,split,lines,t,dark;uniform vec2 at;float h(float n){return fract(sin(n*91.7)*4375.5);}
void main(){vec2 q=u;for(int i=0;i<3;i++){if(w[i].w<=0.)continue;vec2 d=(u-w[i].xy)*vec2(asp,1.);float r=length(d),x=(r-w[i].z)/.07;q-=normalize(d+1e-5)*vec2(1./asp,1.)*exp(-x*x)*x*w[i].w;}
 vec3 c;if(split>.0005){vec2 d=(q-at)*split;c=vec3(texture2D(m,q+d).r,texture2D(m,q).g,texture2D(m,q-d).b);}else c=texture2D(m,q).rgb;
 c+=texture2D(b1,q).rgb*.30+texture2D(b2,q).rgb*.42;
 if(lines>.01){vec2 d=(u-at)*vec2(asp,1.);float a=atan(d.y,d.x)*26.,r=length(d),k=floor(a),f=abs(fract(a)-.5)*2.,z=h(k+floor(t*18.)*7.);float s=step(.52,z)*smoothstep(1.,.5,f+ (1.-smoothstep(.28+z*.35,.95,r)));c=mix(c,mix(vec3(.02,.01,.015),vec3(.95,.89,.78),step(.86,z)),s*lines);}
 vec2 e=u-.5;c*=1.-dot(e,e)*(.75+dark*.7);c=mix(c,flash.rgb,flash.a);c=1.-exp(-max(vec3(0.),c-.80)*5.)*.20-max(vec3(0.),.80-c);gl_FragColor=vec4(c,1.);}`, this.U);
    this.waves = []; this.flash = 0; this.split = 0; this.lines = 0;
  }
  size(w, h) { this.a.setSize(w, h); const k = this.low ? 5 : 4; this.b.forEach((t, i) => t.setSize(Math.ceil(w / k / (i > 1 ? 2.5 : 1)), Math.ceil(h / k / (i > 1 ? 2.5 : 1)))); this.U.asp.value = w / h; }
  wave(x, y, k, ms = 620, far = 0.9) { this.waves.push({ x, y, k, ms, far, t: 0 }); if (this.waves.length > 3) this.waves.shift(); }
  step(dt) { this.U.t.value += dt; this.waves = this.waves.filter((v) => (v.t += dt * 1000) < v.ms); for (let i = 0; i < 3; i++) { const v = this.waves[i], z = this.U.w.value[i]; if (v) { const j = v.t / v.ms; z.set(v.x, v.y, v.far * (1 - (1 - j) ** 2.2), v.k * (1 - j) ** 1.5); } else z.w = 0; } this.split *= Math.exp(-dt * 11); this.lines *= Math.exp(-dt * 7); this.flash *= Math.exp(-dt * 13); this.U.split.value = this.split; this.U.lines.value = this.lines; this.U.flash.value.w = this.flash; }
  pass(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.S, this.cam); }
  render(S, cam) {
    const R = this.R, B = this.b; R.setRenderTarget(this.a); R.clear(); R.render(S, cam); const px = (t) => new T.Vector2(1 / t.width, 1 / t.height); this.pick.uniforms.m.value = this.a.texture; this.pick.uniforms.p.value.copy(px(this.a)).multiplyScalar(1.2); this.pass(this.pick, B[0]);
    const go = (from, to, x, y) => { this.blur.uniforms.m.value = from.texture; this.blur.uniforms.p.value.set(x / from.width, y / from.height); this.pass(this.blur, to); }; go(B[0], B[1], 1, 0); go(B[1], B[0], 0, 1); go(B[0], B[2], 1.4, 0); go(B[2], B[3], 0, 1.6); go(B[3], B[2], 1.6, 0); this.pass(this.fin, null);
  }
  gone() { this.a.dispose(); for (const t of this.b) t.dispose(); for (const m of [this.pick, this.blur, this.fin]) m.dispose(); }
}
