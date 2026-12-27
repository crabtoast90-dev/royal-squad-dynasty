// The body, joints, cloth and motion of the kit's Hollow Warden (KellyNToast1 game-kit/characters/hollow-warden/rig.js), opened up here for other builds, a run, a shield, two pistols and other cloth.
import * as T from 'three';
import {Weight} from './weight.js';
import {IDLE,CUTS,GUARD,GL,GR} from './moves.js';
const v=(...a)=>new T.Vector3(...a),TAU=Math.PI*2;
export const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const CH=['h','hr','c','hd','lp','sc','dc','ec','sr','dr','er'];
const E=(r)=>new T.Quaternion().setFromEuler(new T.Euler(r[0],r[1],r[2]||0,'YXZ'));
export function chestMat(p,base=new T.Matrix4()){const m=base.clone().multiply(new T.Matrix4().compose(v(...p.h),E(p.hr),v(1,1,1)));
  const s=m.clone().multiply(new T.Matrix4().compose(v(0,.075,0),E(p.c.map(x=>x*.42)),v(1,1,1)));const c=s.clone().multiply(new T.Matrix4().compose(v(0,.15,0),E(p.c.map(x=>x*.58)),v(1,1,1)));return{hips:m,spine:s,chest:c}}
// store the sword both ways: fixed to the ground (r) and carried by the chest (c)
export function bake(k){const inv=chestMat(k).chest.invert(),nm=new T.Matrix3().setFromMatrix4(inv),n=a=>v(...a).normalize();
  const p=v(k.sp[0]+k.h[0],k.sp[1],k.sp[2]+k.h[2]),d=n(k.sd),e=n(k.se);e.addScaledVector(d,-e.dot(d)).normalize();
  return{...k,sr:p.toArray(),dr:d.toArray(),er:e.toArray(),sc:p.clone().applyMatrix4(inv).toArray(),dc:d.clone().applyMatrix3(nm).toArray(),ec:e.clone().applyMatrix3(nm).toArray()}}
const IDLEB=bake(IDLE),GUARDB=bake(GUARD);const IL=[.21,.07,.32],IR=[-.21,-.06,-.42];
const near=(a,b,k)=>{let d=b-a;d=Math.atan2(Math.sin(d),Math.cos(d));return a+d*k}; // turn the short way round, always
// monotone cubic through the keys: no overshoot, natural slow-in and slow-out at every change of direction
function curve(keys,get){const n=keys.length,t=keys.map(k=>k.t),y=keys.map(get),m=new Array(n).fill(0),d=[];for(let i=0;i<n-1;i++)d.push((y[i+1]-y[i])/(t[i+1]-t[i]));
  for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const a=t[i]-t[i-1],b=t[i+1]-t[i],w1=2*b+a,w2=b+2*a;m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])}
  return x=>{if(x<=t[0])return y[0];if(x>=t[n-1])return y[n-1];let i=0;while(x>t[i+1])i++;const h=t[i+1]-t[i],s=(x-t[i])/h,s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*y[i]+(s3-2*s2+s)*h*m[i]+(-2*s3+3*s2)*y[i+1]+(s3-s2)*h*m[i+1]}}
export const curves=C=>{const KEYS=C.keys.map(bake),CV={};for(const c of CH)CV[c]=KEYS[0][c].map((_,i)=>curve(KEYS,k=>k[c][i]));CV.w=curve(KEYS,k=>k.w);if(C.keys[0].la)CV.la=[0,1,2].map(i=>curve(C.keys,k=>k.la[i]));return CV};CUTS.cv=curves(CUTS);
// the body leads and the arms follow: small per-channel time offsets give the overlap
const LAG={h:-.025,hr:-.03,c:-.008,hd:-.05,lp:0,sc:.012,dc:.022,ec:.022,sr:0,dr:0,er:0};
function footTrack(F,t){let p=F.s,lift=0,pit=0;for(const[a,b,to,h]of F.m){if(t>=b){p=to;continue}if(t>a){const u=(t-a)/(b-a),e=sm(0,1,u);lift=h*Math.sin(Math.PI*Math.pow(u,.8));pit=.75*Math.sin(Math.PI*Math.min(1,u*1.7))*(u<.6?1:0)-.22*Math.sin(Math.PI*sm(.55,1,u));p=p.map((x,i)=>x+(to[i]-x)*e);break}break}return{p,lift,pit}}
export function comboPose(t,bt,C=CUTS){const o={},CV=C.cv;for(const c of CH)o[c]=CV[c].map(f=>f(t-LAG[c]));o.w=CV.w(t);o.lg=1;if(CV.la)o.la=CV.la.map(f=>f(t-.012));
  o.L=footTrack(C.L,t);o.R=footTrack(C.R,t);for(const[a,b,k,S='R']of C.lift)o[S].pit+=k*sm(a,a+(C.im?.14:.28),t)*(1-sm(b-.3,b,t));
  const im=t-(C.im||2.70);if(im>0&&im<.7){const q=Math.exp(-im*7)*Math.sin(im*34);o.h[1]+=q*.012;o.c[0]+=q*.03}
  return breathe(o,bt,1-sm(0,.4,t)+sm(C.len-.6,C.len,t))}
export function guardPose(t){const o={};for(const c of CH)o[c]=GUARDB[c].slice();o.w=0;o.lg=1;o.L={p:GL,lift:0,pit:0};o.R={p:GR,lift:0,pit:0};return breathe(o,t,1)}
function breathe(o,t,k){const b=Math.sin(t*TAU/3.6);o.c=[o.c[0]-.028*b*k,o.c[1]+.018*Math.sin(t*.7)*k,o.c[2]+.012*Math.sin(t*.53+1)*k];o.h=[o.h[0]+.012*Math.sin(t*.53)*k,o.h[1]+.006*b*k,o.h[2]];o.breath=b*k;return o}
export function idlePose(t){const o={};for(const c of CH)o[c]=IDLEB[c].slice();o.w=1;o.lg=1;const look=(sm(2,2.7,t%9)-sm(4.4,5.2,t%9))*.42-(sm(6.2,6.9,t%9)-sm(8,8.8,t%9))*.30;
  o.hd=[o.hd[0]+.03*Math.sin(t*.9),o.hd[1]+look];o.L={p:IL,lift:0,pit:0};o.R={p:IR,lift:0,pit:0};return breathe(o,t,1)}
const CARRY=(()=>{const d=v(.02,.71,-.70).normalize();return{s:[-.272,.232,.318],d:d.toArray()}})();
// distance walked along a path, with footprints fixed to the ground; path(s) gives x,z,heading
export function walkPose(s,A,path,LC=1.30,ST=.64){const f=s/LC,o={},c=Math.cos,n=TAU*f,x=((2*f)%1+1)%1,D=x<.17?sm(0,.17,x):1-sm(.17,.92,x); // D: weight landing on the new foot, then being carried
  o.h=[.058*A*c(n-1.75),1.013-.052*A*D,.030*A*c(2*n-2.5)];o.hr=[.05*A+.03*A*D,-.12*A*c(n),.065*A*c(n-1.75)];
  o.c=[.06+.055*A*D,.06+.22*A*c(n-.45)-.06*A,-.085*A*c(n-1.5)];o.hd=[.06-.05*A*D,-.13*A*c(n-.55)-.02,0];
  o.lp=[.43+.02*c(n-.6)*A,.865+.05*A*Math.abs(c(n-.6))-.02*D*A,.05-.24*A*c(n-.62)];o.lg=0;o.w=0;const b=-.016*A*D;
  o.sc=[CARRY.s[0],CARRY.s[1]+b*.4,CARRY.s[2]];o.dc=[CARRY.d[0],CARRY.d[1]+b,CARRY.d[2]];o.ec=[1,.0,.06];o.sr=[0,1.3,.4];o.dr=[0,-1,0];o.er=[1,0,0];
  const foot=(off,sd)=>{const u0=f+off,k=Math.floor(u0),u=u0-k,at=j=>{const q=path((j-off+ST*.38)*LC),r=.115;return[q[0]+sd*r*Math.cos(q[2]),q[1]-sd*r*Math.sin(q[2]),q[2]+sd*.24]};
    const a=at(k);if(u<ST)return{W:a,lift:0,pit:-.30*(1-sm(0,.075,u))+.62*sm(ST-.24,ST,u)};const z=at(k+1),w=(u-ST)/(1-ST),e=w*w*w*(w*(w*6-15)+10)*.65+w*.35;
    return{W:[a[0]+(z[0]-a[0])*e,a[1]+(z[1]-a[1])*e,near(a[2],z[2],e)],lift:.115*Math.sin(Math.PI*Math.pow(w,.85)),pit:w<.2?.62+.25*sm(0,.2,w):.87-1.17*sm(.2,.92,w)}};
  o.L=foot(0,1);o.R=foot(.5,-1);return o}
export function mix(a,b,k){if(k>=1)return b;const o={};for(const c of CH)o[c]=a[c].map((x,i)=>x+(b[c][i]-x)*k);for(const c of['w','lg'])o[c]=a[c]+(b[c]-a[c])*k;
  // planted sword to shoulder or guard, and back: it travels through an upright blade in front of him, like a slow salute
  if(a.dc[1]*b.dc[1]<-.15){const up=b.w<a.w,A=up?a:b,B=up?b:a,u=up?k:1-k,T=[0,.24,.46,.68,.86,1],pc=[A.sc,[-.07,.10,.46],[-.17,.02,.45],[-.24,.02,.40],B.sc.map((x,i)=>x+[0,.02,.03][i]),B.sc],dc=[A.dc,[-.10,-.52,.85],[-.14,.34,.93],[-.10,.97,.22],B.dc.map((x,i)=>x+[0,.22,.10][i]),B.dc],ec=[A.ec,[.98,0,.12],[.98,.1,.1],[.98,.1,0],B.ec,B.ec];
    const K=T.map((t,i)=>({t,p:pc[i],d:dc[i],e:ec[i]})),at=n=>[0,1,2].map(i=>curve(K,q=>q[n][i])(u));o.sc=at('p');o.dc=at('d');o.ec=at('e');o.w=A.w*(1-sm(.0,.20,u));o.lg=A.lg+(B.lg-A.lg)*sm(.55,.90,u)}
  else o.lg=b.lg>a.lg?sm(.35,.95,k):1-sm(.05,.6,k);
  if(a.lg==b.lg)o.lg=a.lg;
  // shoulder to guard and back: swing the blade out round the helmet
  if(a.w<.5&&b.w<.5&&a.lg!=b.lg){const q=Math.sin(Math.PI*k);o.sc=[o.sc[0]-.10*q,o.sc[1],o.sc[2]+.04*q];o.dc=[o.dc[0]-.30*q,o.dc[1],o.dc[2]]}
  for(const S of['L','R']){const A=a[S].W,B=b[S].W,d=Math.hypot(A[0]-B[0],A[1]-B[1]),off=S=='L'?0:.32,q=sm(off,off+.62,k);o[S]={W:[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q,near(A[2],B[2],q)],lift:a[S].lift*(1-q)+b[S].lift*q+Math.min(.09,d*.45)*Math.sin(Math.PI*q),pit:a[S].pit*(1-q)+b[S].pit*q}}return o}
export function toWorld(o,root){for(const S of['L','R'])if(!o[S].W){const[x,z,y]=o[S].p,c=Math.cos(root[2]),s=Math.sin(root[2]);o[S]={...o[S],W:[root[0]+x*c+z*s,root[1]-x*s+z*c,y+root[2]]}}return o}

const U=.30,FA=.30,TH=.44,SH=.445;
const basis=(X,Y,Z,p)=>new T.Matrix4().makeBasis(X,Y,Z).setPosition(p);
function limb(A,B,hint){const Y=A.clone().sub(B).normalize(),Z=hint.clone().addScaledVector(Y,-hint.dot(Y)).normalize(),X=Y.clone().cross(Z);return basis(X,Y,Z,A)}
function ik(A,B,l1,l2,pole){const d=B.clone().sub(A);let L=d.length();const m=(l1+l2)*.9985;if(L>m){d.multiplyScalar(m/L);L=m}const e=d.clone().normalize(),a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(1e-6,l1*l1-a*a)),p=pole.clone().addScaledVector(e,-pole.dot(e)).normalize();return{mid:A.clone().addScaledVector(e,a).addScaledVector(p,h),end:A.clone().add(d),p}}
class Spring{constructor(f,z,n=1){this.f=f;this.z=z;this.x=new Float64Array(n);this.v=new Float64Array(n)}step(t,dt){const k=(TAU*this.f)**2,c=2*this.z*TAU*this.f;for(let i=0;i<t.length;i++){this.v[i]+=(k*(t[i]-this.x[i])-c*this.v[i])*dt;this.x[i]+=this.v[i]*dt}return this.x}}
export class Rig{
  constructor(P,scene){this.P=P;this.names=['hips','spine','chest','head','sword'];for(const n in P){P[n].matrixAutoUpdate=false;scene.add(P[n])}
    this.tas={tasL:new Spring(3.2,.32),tasR:new Spring(3.2,.32),tasBL:new Spring(2.8,.3),tasBR:new Spring(2.8,.3)};this.pa={L:new Spring(5,.4,3),R:new Spring(5,.4,3)};this.hv=v();this.hp=null;this.ha=v();this.drop=0;this.J={};this.wt=new Weight()}
  apply(o,root,dt){const P=this.P,J=this.J,base=new T.Matrix4().makeRotationY(root[2]).setPosition(root[0],0,root[1]);
    if(this.hy)o={...o,h:[o.h[0],o.h[1]+this.hy,o.h[2]],lp:[o.lp[0],o.lp[1]+this.hy,o.lp[2]]};const TH=this.TH||.44,SH=this.SH||.445;const kw=o.kw||0;if(kw>0||this.wt.q.lengthSq()>1e-8)o=this.wt.body(o,kw,dt);
    // feet first, then let the hips drop only as far as the legs need
    const feet={};for(const S of['L','R']){const f=o[S],yaw=new T.Quaternion().setFromAxisAngle(v(0,1,0),f.W[2]),pit=new T.Quaternion().setFromAxisAngle(v(1,0,0),f.pit),pv=f.pit>0?v(0,-.088,.115):v(0,-.088,-.055);
      const a=v(0,0,0).sub(pv).applyQuaternion(pit).add(pv);a.y+=.088+f.lift;a.applyQuaternion(yaw).add(v(f.W[0],0,f.W[1]));const q=yaw.clone().multiply(pit);feet[S]={a,q,yaw,pit:f.pit}}
    let need=0;const hipAt=(m,S)=>v(S=='L'?.105:-.105,-.055,0).applyMatrix4(m);
    for(let it=0;it<3;it++){const m=chestMat({...o,h:[o.h[0],o.h[1]-need,o.h[2]]},base);let more=0;for(const S of['L','R']){const h=hipAt(m.hips,S),a=feet[S].a,r=(TH+SH)*.992,dx=Math.hypot(h.x-a.x,h.z-a.z),my=Math.sqrt(Math.max(.01,r*r-dx*dx))+a.y;more=Math.max(more,h.y-my)}need+=more}
    this.drop+=(need-this.drop)*(need>this.drop?.5:.06);if(dt==0)this.drop=need;const d=Math.max(need,this.drop);
    const m=chestMat({...o,h:[o.h[0],o.h[1]-d,o.h[2]]},base);const set=(n,M)=>{if(!P[n])return;P[n].matrix.copy(M);P[n].matrixWorldNeedsUpdate=true};
    set('hips',m.hips);set('spine',m.spine);set('chest',m.chest);
    const cq=new T.Quaternion().setFromRotationMatrix(m.chest),up=v(0,1,0).applyQuaternion(cq);
    set('head',m.chest.clone().multiply(new T.Matrix4().compose(v(0,.468,-.008),E([o.hd[0],o.hd[1],-o.c[2]*.6]),v(1,1,1))));
    // sword
    const g=(a,M)=>v(...a).applyMatrix4(M),dn=(a,M)=>v(...a).transformDirection(M);let sp=g(o.sc,m.chest).lerp(g(o.sr,base),o.w),sd=dn(o.dc,m.chest).lerp(dn(o.dr,base),o.w).normalize(),se=dn(o.ec,m.chest).lerp(dn(o.er,base),o.w);
    {const r=this.wt.step(sp,sd,kw,dt,root[2],v(0,.2,0).applyMatrix4(m.chest),o.floor??.015);sp=r.p.clone();sd=r.d.clone()}
    const sho={},grip={};const sw=this.shw||.212,shBase=S=>v(S=='L'?sw:-sw,.292,-.004).applyMatrix4(m.chest);
    const lpW=v(o.h[0]+o.lp[0],o.lp[1]-d,o.h[2]+o.lp[2]).applyMatrix4(base);
    for(let it=0;it<4;it++){let push=v();for(const S of['L','R']){const g0=sp.clone().addScaledVector(sd,S=='R'?.085:-.085);if(S=='L')g0.lerpVectors(lpW,g0,o.lg);const b=shBase(S),q=g0.clone().sub(b),L=q.length();const reach=U+FA+.055;b.addScaledVector(q.normalize(),Math.min(.075,Math.max(0,L-.50)*.55));b.addScaledVector(up,.03*Math.max(0,(g0.y-b.y)/.6));sho[S]=b;grip[S]=g0;const L2=g0.distanceTo(b);if(L2>reach&&(S=='R'||o.lg>.5))push.add(b.clone().sub(g0).normalize().multiplyScalar(L2-reach))}sp.add(push)}
    const tl=this.tip||1.37,tip=sp.y+tl*sd.y;if(o.w<.5&&tip<-.03){sd.y=Math.max(sd.y,(-.03-sp.y)/tl);const h=Math.hypot(sd.x,sd.z),k=Math.sqrt(1-sd.y*sd.y)/h;sd.x*=k;sd.z*=k}
    se.addScaledVector(sd,-se.dot(sd)).normalize();const sx=sd.clone().cross(se);set('sword',basis(sx,sd,se,sp));J.sword=P.sword.matrix;J.tip=sp.clone().addScaledVector(sd,tl-.02);J.mid=sp.clone().addScaledVector(sd,tl*.4);
    for(const S of['L','R']){const s=S=='L'?1:-1,A=sho[S],G=grip[S];const ax=sd.clone();if(S=='L'&&o.lg<1){const f=v(...(o.la||[.15,.25,.95])).normalize().transformDirection(base);ax.lerpVectors(f,ax,o.lg).normalize()}
      const ideal=v(s*.85,-.62,-.42).transformDirection(m.chest);let pole=ideal;if(dt&&this.pol?.[S]){const ax0=G.clone().sub(A).normalize(),fl=u=>u.addScaledVector(ax0,-u.dot(ax0)),a=fl(this.pol[S].clone()).normalize(),b=fl(ideal.clone()),w=Math.min(1,b.length()*1.6);b.normalize();let an=Math.atan2(a.clone().cross(b).dot(ax0),a.dot(b));an*=(1-Math.exp(-dt*26*w));{const pv=(this.pv||={}),m=dt*dt*420,o0=pv[S]||0;an=Math.max(o0-m,Math.min(o0+m,Math.max(-dt*11,Math.min(dt*11,an))));pv[S]=an};pole=a.applyAxisAngle(ax0,an)}let W=G.clone(),r;let z=G.clone().sub(A);for(let it=0;it<4;it++){z.addScaledVector(ax,-z.dot(ax)).normalize();W=G.clone().addScaledVector(z,-.080);r=ik(A,W,U,FA,pole);z=W.clone().sub(r.mid).normalize().lerp(z,.35)}
      {const f=z.clone().addScaledVector(ax,-z.dot(ax)).normalize(),hz=(this.hz||={}),pz=hz[S];if(dt&&pz){f.lerpVectors(pz,f,1-Math.exp(-dt*24));f.addScaledVector(ax,-f.dot(ax)).normalize()}hz[S]=f.clone();z.copy(f);W=G.clone().addScaledVector(f,-.080);r=ik(A,W,U,FA,pole)}
      z.addScaledVector(ax,-z.dot(ax)).normalize();set('uarm'+S,limb(A,r.mid,r.p.clone().negate()));set('farm'+S,limb(r.mid,r.end,r.p.clone().negate()));const y=ax,x=y.clone().cross(z);set('hand'+S,basis(x,y,z,r.end.clone().addScaledVector(z,.080)));
      (this.pol||={})[S]=r.p.clone();J['sh'+S]=A;J['el'+S]=r.mid;J['wr'+S]=r.end;
      // pauldrons ride half way between chest and arm, on a spring
      const ci=cq.clone().invert(),ad=r.mid.clone().sub(A).normalize().applyQuaternion(ci),q=new T.Quaternion().setFromUnitVectors(v(s*.25,-.97,0).normalize(),ad),e=new T.Euler().setFromQuaternion(q),x3=this.pa[S];const tg=[e.x*.42,e.y*.25,e.z*.5];if(dt==0){x3.x.set(tg)}const a=dt?x3.step(tg,dt):x3.x;
      set('paul'+S,new T.Matrix4().compose(A,cq.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(a[0],a[1],a[2]))),v(1,1,1)));
      // legs
      const f=feet[S],h=hipAt(m.hips,S),fw=v(0,0,1).applyQuaternion(f.yaw),hf=v(s*.12,0,1).transformDirection(m.hips),kp=fw.multiplyScalar(.6).add(hf.multiplyScalar(.4)),k=ik(h,f.a,TH,SH,kp),n=k.p.clone();set('thigh'+S,limb(h,k.mid,n));set('shin'+S,limb(k.mid,k.end,n));
      const fm=new T.Matrix4().compose(k.end,f.q,v(1,1,1));set('foot'+S,fm);set('toe'+S,fm.clone().multiply(new T.Matrix4().compose(v(0,-.044,.115),new T.Quaternion().setFromAxisAngle(v(1,0,0),-Math.max(0,f.pit)),v(1,1,1))));J['hip'+S]=h;J['kn'+S]=k.mid;J['an'+S]=k.end;
      J['td'+S]=k.mid.clone().sub(h).normalize().transformDirection(m.hips.clone().invert())}
    // hanging hip plates: pushed by the thighs, swung by the body's acceleration
    const hp=v().setFromMatrixPosition(m.hips);if(dt&&this.hp){const nv=hp.clone().sub(this.hp).divideScalar(dt);this.ha.lerp(nv.clone().sub(this.hv).divideScalar(dt),.12);this.hv.copy(nv)}this.hp=hp;const ac=this.ha.clone().transformDirection(m.hips.clone().invert()).multiplyScalar(Math.min(12,this.ha.length()));
    for(const S of['L','R']){const s=S=='L'?1:-1,td=J['td'+S],fwd=Math.atan2(td.z,-td.y),lat=Math.atan2(td.x*s,-td.y);
      const go=(n,pos,yaw,push,acc)=>{const sp=this.tas[n],tg=[Math.max(-.05,push)+Math.max(-.25,Math.min(.35,-acc*.022))];if(!dt)sp.x[0]=tg[0];else sp.step(tg,dt);if(sp.x[0]<push-.05){sp.x[0]=push-.05;sp.v[0]=Math.max(0,sp.v[0])}set(n,m.hips.clone().multiply(new T.Matrix4().compose(pos,E([-sp.x[0]-.10,yaw,0]),v(1,1,1))))};
      go('tas'+S,v(s*.105,-.125,.128),s*.42,fwd*.92,ac.z);go('tasB'+S,v(s*.190,-.120,-.02),s*1.55,lat*.9+Math.abs(fwd)*.12,ac.x*s)}
    J.chest=m.chest;J.hips=m.hips;if(this.aim){J.tip=v(...this.aim).applyMatrix4(P.handL.matrix)}
    if(P.gunR){set('gunR',P.handR.matrix);set('gunL',P.handL.matrix)}
    if(P.shield){const sf=o.sf||[.10,.05,1],z=v(...sf).normalize().transformDirection(base),x=v(0,1,0).cross(z).normalize(),y=z.clone().cross(x);const t=o.st||0;const Y=y.clone().multiplyScalar(Math.cos(t)).addScaledVector(x,Math.sin(t)),X=Y.clone().cross(z);set('shield',basis(X,Y,z,J.wrL.clone().addScaledVector(z,.10)))}
    return J}
}
export class Cape{
  constructor(mat,{nx=13,ny=15,len=1.17,w0=.46,w1=.42,pin,top=.36}={}){this.nx=nx;this.ny=ny;this.pinF=pin;this.top=top;const n=nx*ny;this.p=new Float32Array(n*3);this.q=new Float32Array(n*3);this.len=len;const pos=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[];
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){uv[(j*nx+i)*2]=i/(nx-1);uv[(j*nx+i)*2+1]=1-j/(ny-1);if(i<nx-1&&j<ny-1){const a=j*nx+i;idx.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}}
    const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);this.mesh=new T.Mesh(g,mat);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.c=[];
    const w=j=>w0+w1*Math.pow(j/(ny-1),.8),dy=this.len/(ny-1);const C=(a,b,l,s)=>this.c.push([a*3,b*3,l,s]);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*nx+i;if(j<ny-1)C(a,a+nx,dy,1);if(i<nx-1)C(a,a+1,w(j)/(nx-1),1);if(i<nx-1&&j<ny-1){const l=Math.hypot(dy,w(j)/(nx-1));C(a,a+nx+1,l,.35);C(a+1,a+nx,l,.35)}if(j<ny-2)C(a,a+2*nx,2*dy,.05);if(i<nx-2)C(a,a+2,2*w(j)/(nx-1),.03)}this.t=0}
  pin(M,i){const u=i/(this.nx-1)*2-1;if(this.pinF)return v(...this.pinF(u)).applyMatrix4(M);const y=.385-.075*u*u;return v(u*.205,y+.012*Math.cos(i*2.3),-.118-.018*(1-u*u)+.05*u*u).applyMatrix4(M)}
  reset(M,J){for(let j=0;j<this.ny;j++)for(let i=0;i<this.nx;i++){const a=this.pin(M,i),k=(j*this.nx+i)*3,u=i/(this.nx-1)*2-1,b=v(u*.16*j/this.ny,0,-.10*j/this.ny).transformDirection(M).multiplyScalar(j/this.ny*.2);this.p[k]=this.q[k]=a.x+b.x;this.p[k+1]=this.q[k+1]=Math.max(.02,a.y-j*this.len/(this.ny-1));this.p[k+2]=this.q[k+2]=a.z+b.z-.05*j/this.ny}}
  // how far the skirt reaches out from the hips, by direction and height, so the cape can lie on top of it
  skirt(G,H){const NA=28,NH=9,m=this.sk??=new Float32Array(NA*NH),p=G.p,cx=H.elements[12],cz=H.elements[14],top=H.elements[13]+.02;m.fill(0);
    for(let j=0;j<G.ny-1;j++)for(let i=0;i<G.nx-1;i++)for(let a=0;a<3;a++)for(let b=0;b<3;b++){const k=(j*G.nx+i)*3,A=a/3,B=b/3,o=G.nx*3,w=[(1-A)*(1-B),A*(1-B),(1-A)*B,A*B],f=c=>p[k+c]*w[0]+p[k+3+c]*w[1]+p[k+o+c]*w[2]+p[k+o+3+c]*w[3],x=f(0)-cx,y=f(1),z=f(2)-cz,h=Math.max(0,Math.min(NH-1,Math.round((top-y)/top*(NH-1)))),e=((Math.round(Math.atan2(x,z)/6.2832*NA)%NA)+NA)%NA,r=Math.hypot(x,z);if(r>m[h*NA+e])m[h*NA+e]=r}
    for(let e=0;e<NA;e++)for(let h=1;h<NH;h++)if(!m[h*NA+e])m[h*NA+e]=m[(h-1)*NA+e];
    return(x,y,z)=>{const t=(top-y)/top*(NH-1);if(t<-.6)return 0;const h=Math.max(0,Math.min(NH-1.001,t)),h0=h|0,fh=h-h0,g=((Math.atan2(x,z)/6.2832*NA)%NA+NA)%NA,g0=g|0,fg=g-g0,g1=(g0+1)%NA,s=(a,b)=>Math.max(m[a*NA+b],m[(a+1)*NA+b]*fh);return s(h0,g0)*(1-fg)+s(h0,g1)*fg}}
  step(M,J,dt,G){this.t+=dt;const over=G&&this.skirt(G,J.hips),hx=J.hips.elements[12],hz=J.hips.elements[14],p=this.p,q=this.q,nx=this.nx,n=p.length,damp=.985,t=this.t,gu=.5+.5*Math.sin(t*.9)*Math.sin(t*.37+1);
    for(let k=nx*3;k<n;k+=3){const vx=(p[k]-q[k])*damp,vy=(p[k+1]-q[k+1])*damp,vz=(p[k+2]-q[k+2])*damp;q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];const w=(.7+gu)*(.6+.4*Math.sin(t*3.1+p[k+1]*4+p[k]*3));p[k]+=vx+w*.9*dt*dt;p[k+1]+=vy-12.5*dt*dt;p[k+2]+=vz-w*.45*dt*dt}
    for(let i=0;i<nx;i++){const a=this.pin(M,i),k=i*3;p[k]=q[k]=a.x;p[k+1]=q[k+1]=a.y;p[k+2]=q[k+2]=a.z}
    const at=(x,y,z,m)=>v(x,y,z).applyMatrix4(m),caps=[[at(0,.22,.0,J.chest),at(0,.0,.01,J.chest),.183],[at(.10,.26,-.0,J.chest),at(-.10,.26,-.0,J.chest),.165],[at(0,.02,0,J.hips),at(0,-.13,0,J.hips),.205]];
    for(const S of['L','R']){caps.push([J['hip'+S],J['kn'+S],.118],[J['kn'+S],J['an'+S],.092],[J['sh'+S],J['el'+S],.088],[J['an'+S],J['an'+S],.10])}
    const inv=J.chest.clone().invert(),e=inv.elements,ce=J.chest.elements;for(let it=0;it<7;it++){for(const[a,b,l,s]of this.c){const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],d=Math.hypot(dx,dy,dz)||1e-6,f=(d-l)/d*.5*s,A=a<nx*3,B=b<nx*3;if(A&&B)continue;const fa=A?0:B?2*f:f,fb=B?0:A?2*f:f;p[a]+=dx*fa;p[a+1]+=dy*fa;p[a+2]+=dz*fa;p[b]-=dx*fb;p[b+1]-=dy*fb;p[b+2]-=dz*fb}
      if(it%2==0)for(let k=nx*3;k<n;k+=3){for(const[a,b,r]of caps){const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z,L=ex*ex+ey*ey+ez*ez;let u=L>1e-9?((p[k]-a.x)*ex+(p[k+1]-a.y)*ey+(p[k+2]-a.z)*ez)/L:0;u=u<0?0:u>1?1:u;const x=p[k]-a.x-ex*u,y=p[k+1]-a.y-ey*u,z=p[k+2]-a.z-ez*u,d=x*x+y*y+z*z;if(d<r*r){const s=(r-Math.sqrt(d))/(Math.sqrt(d)||1e-6);p[k]+=x*s;p[k+1]+=y*s;p[k+2]+=z*s;q[k]+=(p[k]-q[k])*.12;q[k+2]+=(p[k+2]-q[k+2])*.12}}
        {const lx=e[0]*p[k]+e[4]*p[k+1]+e[8]*p[k+2]+e[12],ly=e[1]*p[k]+e[5]*p[k+1]+e[9]*p[k+2]+e[13],lz=e[2]*p[k]+e[6]*p[k+1]+e[10]*p[k+2]+e[14];const row=Math.floor(k/3/nx)/(this.ny-1);let dy=0,dz=0;const top=this.top-row*.30;if(ly>top)dy=(top-ly)*.6;const zf=-.10+.55*Math.max(0,-ly-.05);if(lz>zf)dz=(zf-lz)*.5;if(dy||dz){p[k]+=ce[4]*dy+ce[8]*dz;p[k+1]+=ce[5]*dy+ce[9]*dz;p[k+2]+=ce[6]*dy+ce[10]*dz;q[k]+=(p[k]-q[k])*.25;q[k+1]+=(p[k+1]-q[k+1])*.25;q[k+2]+=(p[k+2]-q[k+2])*.25}}
        if(over){const x=p[k]-hx,z=p[k+2]-hz,r=Math.hypot(x,z)||1e-4,R=over(x,p[k+1],z);if(R&&r<R+.045){const s=(R+.045-r)/r;p[k]+=x*s;p[k+2]+=z*s;q[k]+=x*s*.9;q[k+2]+=z*s*.9}}
        if(p[k+1]<.014){p[k+1]=.014;q[k]+=(p[k]-q[k])*.4;q[k+2]+=(p[k+2]-q[k+2])*.4}}}}
  draw(){this.g.attributes.position.array.set(this.p);this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}
}

// a gown: cloth hung round the hips, open at the front from -a to a; it parts for the legs and trails behind them
export class Gown extends Cape{
  constructor(mat,o){super(mat,{nx:o.nx??21,ny:o.ny??12,len:o.len,w0:o.w0,w1:o.w1});this.a=o.a;this.rx=o.rx??.196;this.rz=o.rz??.158;this.y=o.y??-.055;this.dip=o.dip??0;const u=this.g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*1);this.fl=o.flare??.35;this.hoop=o.hoop??0;this.hang=o.hang??0}
  pin(M,i){const a=this.a+(2*Math.PI-2*this.a)*i/(this.nx-1),s=Math.sin(a),c=Math.cos(a);return v(this.rx*s,this.y-this.dip*c,this.rz*c).applyMatrix4(M)}
  reset(M){for(let j=0;j<this.ny;j++)for(let i=0;i<this.nx;i++){const a=this.pin(M,i),k=(j*this.nx+i)*3,h=v().setFromMatrixPosition(M),dx=a.x-h.x,dz=a.z-h.z,l=Math.hypot(dx,dz)||1,q=j/(this.ny-1);this.p[k]=this.q[k]=a.x+dx/l*q*this.fl;this.p[k+2]=this.q[k+2]=a.z+dz/l*q*this.fl;this.p[k+1]=this.q[k+1]=Math.max(.02,a.y-q*this.len*.95)}}
  step(M,J,dt){this.t+=dt;const p=this.p,q=this.q,nx=this.nx,n=p.length,ny=this.ny,cx=M.elements[12],cz=M.elements[14],t=this.t;
    for(let k=nx*3;k<n;k+=3){const vx=(p[k]-q[k])*.975,vy=(p[k+1]-q[k+1])*.975,vz=(p[k+2]-q[k+2])*.975;q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];const dx=p[k]-cx,dz=p[k+2]-cz,l=Math.hypot(dx,dz)||1,w=5.0*this.fl*(1+.25*Math.sin(t*2.1+k));p[k]+=vx+dx/l*w*dt*dt;p[k+1]+=vy-10*dt*dt;p[k+2]+=vz+dz/l*w*dt*dt}
    for(let i=0;i<nx;i++){const a=this.pin(M,i),k=i*3;p[k]=q[k]=a.x;p[k+1]=q[k+1]=a.y;p[k+2]=q[k+2]=a.z}
    const caps=[];for(const S of['L','R'])caps.push([J['hip'+S],J['kn'+S],.125,.105],[J['kn'+S],J['an'+S],.105,.075]);
    for(let it=0;it<6;it++){for(const[a,b,l,s]of this.c){const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],d=Math.hypot(dx,dy,dz)||1e-6,f=(d-l)/d*.5*s,A=a<nx*3,B=b<nx*3;if(A&&B)continue;const fa=A?0:B?2*f:f,fb=B?0:A?2*f:f;p[a]+=dx*fa;p[a+1]+=dy*fa;p[a+2]+=dz*fa;p[b]-=dx*fb;p[b+1]-=dy*fb;p[b+2]-=dz*fb}
      if(it%2)for(let k=nx*3;k<n;k+=3){for(const[a,b,r0,r1]of caps){const ex=b.x-a.x,ey=b.y-a.y,ez=b.z-a.z,L=ex*ex+ey*ey+ez*ez||1e-9;let u=((p[k]-a.x)*ex+(p[k+1]-a.y)*ey+(p[k+2]-a.z)*ez)/L;u=u<0?0:u>1?1:u;const r=r0+(r1-r0)*u,x=p[k]-a.x-ex*u,y=p[k+1]-a.y-ey*u,z=p[k+2]-a.z-ez*u,d=x*x+y*y+z*z;if(d<r*r){const s=(r-Math.sqrt(d))/(Math.sqrt(d)||1e-6);p[k]+=x*s;p[k+1]+=y*s;p[k+2]+=z*s;q[k]+=(p[k]-q[k])*.12;q[k+2]+=(p[k+2]-q[k+2])*.12}}
        if(this.hoop){const i=k/3%nx,j=(k/3/nx)|0,h=(this.rx+.06)*(1-0)+this.fl*this.hoop*j/(ny-1),pi=i*3,ax=p[pi]-cx,az=p[pi+2]-cz,al=Math.hypot(ax,az)||1,dx=p[k]-cx,dz=p[k+2]-cz,g=(dx*ax+dz*az)/al;if(g<h){const s=(h-g)*.5;p[k]+=ax/al*s;p[k+2]+=az/al*s;q[k]+=ax/al*s*.8;q[k+2]+=az/al*s*.8}}
        if(this.hang){const i=k/3%nx,j=(k/3/nx)|0,m=p[i*3+1]-this.len*this.hang*j/(ny-1);if(p[k+1]>m){p[k+1]+=(m-p[k+1])*.6;q[k+1]=p[k+1]}}
        if(p[k+1]<.016){p[k+1]=.016;q[k]+=(p[k]-q[k])*.4;q[k+2]+=(p[k+2]-q[k+2])*.4}}}}
}
