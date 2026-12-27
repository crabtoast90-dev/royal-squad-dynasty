// Armour plates from the kit's Hollow Warden (KellyNToast1 game-kit/characters/hollow-warden/armor.js): a plate is cross-sections lofted along y with real thickness and a rolled edge.
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
// how finely everything is cut: 1 on a computer, less on a phone
export const fine={k:1};export const cutTo=(n,lo)=>fine.k===1?n:Math.max(lo,Math.round(n*fine.k));
const sg=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
// A plate: cross-sections lofted along y, bent round an arc (0 = front), with real thickness and a rolled edge.
export function plate(sec,{a0=-Math.PI,a1=Math.PI,nu=40,sub=5,th=.007,ridge=0,scallop=0,trim=['b'],tr=.0065}={}){
  nu=cutTo(nu,8);sub=cutTo(sub,1);const keys=['y','rx','zf','zb','ox','oz','n'],S=sec.map(s=>({y:s[0],rx:s[1],zf:s[2],zb:s[3]??s[2],ox:s[4]??0,oz:s[5]??0,n:s[6]??2}));
  const rows=[];const N=S.length;
  for(let i=0;i<N-1;i++)for(let k=0;k<(i==N-2?sub+1:sub);k++){const t=k/sub,g=j=>S[Math.max(0,Math.min(N-1,j))],o={};for(const q of keys)o[q]=cr(g(i-1)[q],g(i)[q],g(i+1)[q],g(i+2)[q],t);rows.push(o)}
  const full=a1-a0>6.28,P=(r,u,off,v)=>{const a=a0+(a1-a0)*u,s=Math.sin(a),c=Math.cos(a),rx=r.rx-off,z=(c>0?r.zf:r.zb)-off;let x=rx*sg(s,2/r.n),zz=z*sg(c,2/r.n);if(ridge&&c>0){zz+=ridge*Math.pow(Math.max(0,1-Math.abs(a)/.55),1.6)}
    let y=r.y;if(scallop){const w=v;y-=scallop*w*Math.pow(Math.cos(a-(a0+a1)/2),2)}return[x+r.ox,y,zz+r.oz]};
  const M=rows.length,pos=[],uv=[],idx=[];
  for(const off of[0,th])for(let j=0;j<M;j++)for(let i=0;i<=nu;i++){const p=P(rows[j],i/nu,off,j/(M-1));pos.push(...p);uv.push((a0+(a1-a0)*i/nu)*rows[j].rx*2.2,rows[j].y*2.2)}
  const W=nu+1,B=M*W,up=rows[0].y<rows[M-1].y;const q=(a,b,c,d,f)=>f?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d);
  for(let j=0;j<M-1;j++)for(let i=0;i<nu;i++){const a=j*W+i;q(a,a+1,a+W,a+W+1,up);q(B+a,B+a+1,B+a+W,B+a+W+1,!up)}
  for(let i=0;i<nu;i++){q(i,i+1,B+i,B+i+1,!up);const a=(M-1)*W+i;q(a,a+1,B+a,B+a+1,up)}
  if(!full)for(let j=0;j<M-1;j++){const a=j*W;q(a,a+W,B+a,B+a+W,up);const b=j*W+nu;q(b,b+W,B+b,B+b+W,!up)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  if(full){const n=g.attributes.normal;for(const o of[0,B])for(let j=0;j<M;j++){const a=o+j*W,b=a+nu,v=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}}
  const line=(pts,closed)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),pts.length>13?Math.ceil(pts.length*.62):pts.length,tr,fine.k===1?4:3,closed),out=[];
  const edge=j=>{const a=[];for(let i=0;i<=nu-(full?1:0);i++)a.push(new T.Vector3(...P(rows[j],i/nu,th*.3,j/(M-1))));return a};
  if(trim.includes('t'))out.push(line(edge(0),full));if(trim.includes('b'))out.push(line(edge(M-1),full));
  if(trim.includes('s')&&!full)for(const u of[0,1])out.push(line(rows.map((r,j)=>new T.Vector3(...P(r,u,th*.3,j/(M-1)))),false));
  return{g,trim:out.length?mergeGeometries(out.map(x=>x.toNonIndexed())):null};
}
// rows go from the top of the part to the bottom; a limb hangs along -y from its joint
export const xf=(p,[x,y,z]=[0,0,0],[rx,ry,rz]=[0,0,0],s=[1,1,1])=>{const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(...s));p.g.applyMatrix4(m);p.trim?.applyMatrix4(m);
  if(s[0]*s[1]*s[2]<0){for(const g of[p.g]){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}}if(p.trim){const a=p.trim.attributes;for(const n of['position','normal','uv']){const A=a[n],z=A.itemSize;for(let k=0;k<A.count;k+=3)for(let c=0;c<z;c++){const t=A.array[k*z+c];A.array[k*z+c]=A.array[(k+1)*z+c];A.array[(k+1)*z+c]=t}}}}return p};
