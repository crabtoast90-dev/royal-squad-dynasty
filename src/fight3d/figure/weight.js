// The sword as a real object. It has mass, swings on its own momentum, and pulls back on the body that swings it.
// Poses are only where he is TRYING to put it: strength is limited, and he is weaker at stopping it than at starting it.
import * as T from 'three';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cap=(a,m)=>{const l=a.length();return l>m?a.multiplyScalar(m/l):a},G=v(0,-9.8,0);
export const WT={hand:[5.2,.85],handMax:95,blade:[4.6,.75],up:140,stop:150,whip:.95,pull:.10,pitch:.0125,yaw:.013,roll:.006,sway:.0021,bf:1.55,bz:.42,skim:17,turn:.45};
export class Weight{
  constructor(){this.on=false;this.q=v();this.qv=v();this.s=v();this.sv=v();this.R=v();this.tq=v()}
  reset(){this.on=false;this.q.set(0,0,0);this.qv.set(0,0,0);this.s.set(0,0,0);this.sv.set(0,0,0);this.R.set(0,0,0);this.tq.set(0,0,0)}
  // body reaction, in his own frame: q = extra torso pitch, yaw, roll; s = hips dragged along
  body(o,k,dt){if(dt){const w=6.283*WT.bf,c=2*WT.bz*w,F=this.R;const want=v(F.z*WT.pitch*k,this.tq.y*WT.yaw*k,-F.x*WT.roll*k);
      this.qv.addScaledVector(want.sub(this.q).multiplyScalar(w*w).addScaledVector(this.qv,-c),dt);this.q.addScaledVector(this.qv,dt);
      const sw=v(F.x,Math.min(0,F.y)*.7,F.z).multiplyScalar(WT.sway*k);this.sv.addScaledVector(sw.sub(this.s).multiplyScalar(w*w).addScaledVector(this.sv,-c),dt);this.s.addScaledVector(this.sv,dt)}
    const t=(x,m)=>m*Math.tanh(x/m),q=this.q,s=this.s,p=t(q.x,.17),y=t(q.y,.26),r=t(q.z,.14);
    return{...o,h:[o.h[0]+t(s.x,.07),o.h[1]+t(s.y,.05),o.h[2]+t(s.z,.09)],hr:[o.hr[0]+p*.3,o.hr[1]+y*.35,o.hr[2]+r*.3],c:[o.c[0]+p*.7,o.c[1]+y*.65,o.c[2]+r*.7],hd:[o.hd[0]-p*.45,o.hd[1]-y*.8,o.hd[2]]}}
  // p: grip target, d: blade target (world). Returns where the sword really is.
  step(p,d,k,dt,root,chest,floor){
    if(!this.on||k<=0||!dt){this.p=p.clone();this.v=v();this.d=d.clone();this.w=v();this.pt=p.clone();this.dt=d.clone();this.on=k>0;this.R.multiplyScalar(.9);this.tq.multiplyScalar(.9);return{p,d}}
    const vt=p.clone().sub(this.pt).divideScalar(dt),wt=this.dt.clone().cross(d).divideScalar(dt);this.pt.copy(p);this.dt.copy(d);
    // hands
    let f=6.283*WT.hand[0],a=p.clone().sub(this.p).multiplyScalar(f*f).addScaledVector(vt.sub(this.v),2*WT.hand[1]*f);
    a.addScaledVector(this.d,Math.min(60,this.w.lengthSq()*WT.pull)); // the swinging blade drags the hands out after it
    cap(a,WT.handMax);this.v.addScaledVector(a,dt);this.p.addScaledVector(this.v,dt);
    // blade
    f=6.283*WT.blade[0];const x=this.d.clone().cross(d),sn=x.length(),an=Math.atan2(sn,this.d.dot(d));if(sn>1e-6)x.multiplyScalar(an/sn);
    const u=x.multiplyScalar(f*f).addScaledVector(wt.sub(this.w),2*WT.blade[1]*f);cap(u,u.dot(this.w)<0?WT.stop:WT.up);
    const inert=this.d.clone().cross(G.clone().multiplyScalar(.35).sub(a)).multiplyScalar(WT.whip);
    this.w.addScaledVector(u,dt).addScaledVector(inert,dt);this.w.addScaledVector(this.d,-this.w.dot(this.d));
    this.d.add(this.w.clone().cross(this.d).multiplyScalar(dt)).normalize();
    // a passing cut skims the ground: it is turned aside, not stopped
    if(floor>0){const ty=this.p.y+1.37*this.d.y,h=v(0,1,0).cross(this.d);if(ty<1.1&&h.lengthSq()>.02){h.normalize();const vt=this.v.y+1.37*this.w.clone().cross(this.d).y,ex=-vt-Math.max(0,ty-floor-.03)*WT.skim;
      if(ex>0){const e=Math.min(ex/1.37,1e3),lift=this.d.clone().cross(v(0,1,0).addScaledVector(this.d,-this.d.y).normalize()),up=v(0,1,0).addScaledVector(this.d,-this.d.y).normalize(),q=this.w.dot(up),n=Math.max(.25,Math.hypot(this.d.x,this.d.z));this.w.addScaledVector(lift,e/n);this.w.addScaledVector(up,Math.sign(q||1)*e*WT.turn)}}}
    // the floor stops it dead
    const lo=(floor-this.p.y)/1.37;if(this.d.y<lo&&lo>-1){const h=Math.hypot(this.d.x,this.d.z)||1,m=Math.sqrt(1-lo*lo)/h;this.d.set(this.d.x*m,lo,this.d.z*m);const side=this.w.y;this.w.set(0,side*.92,0);this.w.addScaledVector(this.d,-this.w.dot(this.d));this.v.y=Math.max(this.v.y,-.5)}
    // what the body feels, smoothed a touch, in his own frame
    const c=Math.cos(-root),s=Math.sin(-root),loc=q=>v(q.x*c+q.z*s,q.y,-q.x*s+q.z*c),r=this.p.clone().sub(chest),tor=r.cross(a.clone().negate()).addScaledVector(u,-.55),e=1-Math.exp(-dt*22);
    this.R.lerp(loc(a.clone().negate()),e);this.tq.lerp(loc(tor),e);
    const P=p.clone().lerp(this.p,k),D=d.clone().lerp(this.d,k).normalize();return{p:P,d:D}}
}
