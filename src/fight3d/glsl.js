// Shared shader pieces: noise, the rose window (one drawing used for the great window, the floor and the light it throws) and the cell pattern of leaded glass.
export const NOISE = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+17.3));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return r;}
`;
// rose(p): p in the unit disc. rgb = glass colour (linear), a = distance to the nearest lead or stone line
export const ROSE = `
vec3 jewel(float h){h=fract(h);vec3 a=vec3(.02,.09,.62),b=vec3(.23,.03,.62),c=vec3(.72,.015,.10),d=vec3(1.,.42,.05),e=vec3(.01,.36,.42);float k=h*5.;return k<1.?mix(a,b,smoothstep(.35,.65,k)):k<2.?mix(b,c,smoothstep(.35,.65,k-1.)):k<3.?mix(c,d,smoothstep(.35,.65,k-2.)):k<4.?mix(d,e,smoothstep(.45,.55,k-3.)):mix(e,a,smoothstep(.35,.65,k-4.));}
float lancet(vec2 q,float w,float a,float b){float t=clamp((q.y-a)/(b-a),0.,1.);float hw=w*(t<.62?mix(.62,1.,t/.62):sqrt(max(0.,1.-pow((t-.62)/.38,2.))));float d=hw-abs(q.x);return min(d,min(q.y-a,b-q.y));}
vec4 rose(vec2 p){float r=length(p),A=atan(p.x,p.y);vec3 c=vec3(0.);float d=1.;const float TP=6.28318;
 if(r<.135){float k=A/TP*8.;float f=fract(k)-.5;float i=floor(k);float s=abs(f)*TP/8.*r;d=min(TP/16.*r-s,.135-r);float in0=.052-r;if(in0>0.){d=in0;c=jewel(.62);}else{d=min(d,-in0);c=mod(i,2.)<.5?jewel(.60):jewel(.40);}}
 else if(r<.43){float n=12.;float k=A/TP*n+.5;float i=floor(k),f=(fract(k)-.5)*TP/n;vec2 q=vec2(sin(f)*r,cos(f)*r);float l=lancet(q,.083,.150,.418);if(l>0.){float in1=lancet(q,.050,.190,.375);if(in1>0.){d=in1;float c1=abs(length(q-vec2(0.,.318))-.026);d=min(d,c1);c=length(q-vec2(0.,.318))<.026?jewel(.62):mod(i,2.)<.5?jewel(.41):jewel(.30);}else{d=min(l,-in1);float s=abs(fract(q.y*22.)-.5)/22.;d=min(d,s);c=mix(jewel(.12),jewel(.05),step(.5,h1(vec2(floor(q.y*22.),i+sign(q.x)*3.))));}}else{vec2 q2=vec2(sin(TP/n*.5-abs(f))*r,cos(TP/n*.5-abs(f))*r);float t=.030-length(q2-vec2(0.,.385));if(t>0.){d=t;c=jewel(.55);}else{d=min(-l,min(-t,.43-r));d=min(d,r-.135);c=jewel(.85)*.8;}}}
 else if(r<.715){float n=24.;float k=A/TP*n;float i=floor(k),f=(fract(k)-.5)*TP/n;vec2 q=vec2(sin(f)*r,cos(f)*r);float l=lancet(q,.066,.442,.700);if(l>0.){float in1=lancet(q,.036,.470,.672);if(in1>0.){float s=abs(fract((q.y+abs(q.x)*.8)*17.)-.5)/17.;d=min(in1,s);float j=floor((q.y+abs(q.x)*.8)*17.);c=mix(mod(i,2.)<.5?jewel(.22):jewel(.02),mod(i,2.)<.5?jewel(.46):jewel(.90),step(.52,h1(vec2(j,i))));}else{d=min(l,-in1);d=min(d,abs(fract(q.y*15.)-.5)/15.);c=mix(jewel(.08),jewel(.17),h1(vec2(floor(q.y*15.),i)));}}else{d=min(-l,min(.715-r,r-.43));c=jewel(.58)*.7;}}
 else if(r<.94){float n=24.;float k=A/TP*n+.5;float i=floor(k),f=(fract(k)-.5)*TP/n;vec2 q=vec2(sin(f)*r,cos(f)*r-.828);float cr=.094-length(q);if(cr>0.){vec2 aq=abs(q);float l4=.037-length((aq.x>aq.y?vec2(aq.x,aq.y):vec2(aq.y,aq.x))-vec2(.044,0.));float mid=.024-length(q);if(mid>0.){d=mid;c=jewel(.60);}else if(l4>0.){d=min(l4,-mid);c=mod(i,3.)<.5?jewel(.42):mod(i,3.)<1.5?jewel(.02):jewel(.28);}else{d=min(cr,min(-l4,-mid));c=jewel(.07);}}else{d=min(-cr,min(.94-r,r-.715));vec2 q3=vec2(sin(TP/n*.5-abs(f))*r,cos(TP/n*.5-abs(f))*r);float t=.022-length(q3-vec2(0.,.905));if(t>0.){d=t;c=jewel(.62);}else{d=min(d,-t);c=jewel(.80)*.7;}}}
 else{d=0.;}
 return vec4(c,d);}
`;
// tileable leaded cells: x = distance to the lead, y and z = two numbers per pane, w = streaks and seeds in the glass
export const CELLS = NOISE + `varying vec2 u;uniform float N;
void main(){vec2 p=u*N,i=floor(p),f=p-i;float d1=9.,d2=9.;vec2 m=vec2(0.),mr=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,N);vec2 o=g+.12+.76*h2(c+3.)-f;float d=dot(o,o);if(d<d1){d1=d;m=c;mr=o;}}float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=vec2(x,y),c=mod(i+g,N);vec2 o=g+.12+.76*h2(c+3.)-f;vec2 w=o-mr;if(dot(w,w)>1e-4)e=min(e,dot(.5*(mr+o),normalize(w)));}
 float s=0.,a=.5;vec2 q=u*vec2(8.,24.);for(int k=0;k<4;k++){vec2 P=vec2(8.,24.)*pow(2.,float(k));vec2 ii=floor(q),ff=q-ii;ff=ff*ff*(3.-2.*ff);s+=a*mix(mix(h1(mod(ii,P)),h1(mod(ii+vec2(1,0),P)),ff.x),mix(h1(mod(ii+vec2(0,1),P)),h1(mod(ii+1.,P)),ff.x),ff.y);q*=2.;a*=.5;}
 gl_FragColor=vec4(clamp(e*2.2,0.,1.),h1(m+7.),h1(m+31.),s);}`;
export const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
