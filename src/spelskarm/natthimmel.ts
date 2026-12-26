import * as THREE from 'three';
import { BRUS, glsl, tiden } from './former';

/**
 * Himlen i raketresan, som en enda målning: stjärnorna, norrskenet som böjer sig mot månen och månen som växer tills den fyller bilden.
 * Samma himmel syns från fjället, genom kabinens fönster och ute i rymden.
 */
const HIMMEL = `uniform float tid,sken,luft,sol;uniform vec3 topp,dis;uniform vec4 mane;
// Kratrar på en kula: x är botten, y är kanten och strålarna runt de yngsta, och z är ljuset som faller på sluttningarna. Samma skålar som på marken i kapitlet.
vec3 krat_(vec3 p,vec3 sl,float fro){vec3 i=floor(p-.5);vec3 r=vec3(0.);
for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int c=0;c<2;c++){vec3 g=i+vec3(float(a),float(b),float(c));if(h3(g+fro)<.42)continue;
vec3 o=p-g-.5-(vec3(h3(g+fro+3.),h3(g+fro+7.),h3(g+fro+11.))-.5)*.5,n=normalize(o);float R=.13+.27*h3(g+fro+17.),q=length(o)/R;if(q>2.7)continue;
float ung=step(.7,h3(g+fro+23.))*step(R,.24);q*=1.+(n3(n*1.9+g*3.)-.5)*.34;float v=dot(n,sl);
if(ung>.5&&q>1.)r.y=max(r.y,smoothstep(.5,.74,n3(n*4.2+g*7.))*(1.-smoothstep(1.,2.5,q))*.75);if(q>1.45)continue;
r.x=max(r.x,1.-smoothstep(.8,.9,q));r.y=max(r.y,(1.-smoothstep(.015,.075,abs(q-.97)))*(.5+.5*smoothstep(-.5,.6,v*sign(q-.97))+.3*ung));
r.z+=-v*smoothstep(.3,.86,q)*(1.-smoothstep(.9,.97,q))*1.2+v*smoothstep(.98,1.04,q)*(1.-smoothstep(1.04,1.36,q))*.55;}return r;}
vec3 norr_(vec3 d){float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),mot=az-atan(mane.x,-mane.z);vec3 s=vec3(0.);
for(int i=0;i<3;i++){float f=float(i),v=az*(1.1+f*.35)+f*2.3+tid*.03*(f-1.);
float kant=.17+f*.13+.05*sin(v*1.9+tid*.2+f*1.7)+.03*sin(v*5.3-tid*.27+f*3.)+.2*exp(-mot*mot*3.),u=el-kant;if(u<-.004)continue;
float r1=n3(vec3((az+el*.12*(f-1.))*19.+f*9.+sin(v*3.)*1.6,tid*.35+f,1.5)),r2=n3(vec3(az*61.+f*3.,tid*.6,f*3.));
float stral=.2+.95*r1*r1+.3*r2*r1,lang=.3+.7*smoothstep(.25,.6,n3(vec3(v*1.1+tid*.06,f*7.,tid*.07))),hojd=.12+.3*n3(vec3(az*9.+f*4.,tid*.2,2.));
float band=smoothstep(-.004,.018,u)*(exp(-max(0.,u)/hojd)*stral+exp(-max(0.,u)*40.)*.3)*lang;
vec3 nere=i==1?${glsl('#8dffcf')}:${glsl('#5dffa8')},uppe=i==0?${glsl('#4fd6ff')}:i==1?${glsl('#b48cff')}:${glsl('#ff9be0')};
s+=mix(nere,uppe,smoothstep(0.,1.1,u/hojd))*band*(1.1-f*.16);}
return s*sken;}
vec3 himmel_(vec3 d){float el=asin(clamp(d.y,-1.,1.)),pensel=n3(d*vec3(5.,17.,5.))-.5;
vec3 c=mix(dis,topp,smoothstep(-.12,.55,el+pensel*.09));
// Stjärndiset ligger som ett brett penseldrag tvärs över.
float stras=dot(d,normalize(vec3(.62,.66,-.2)))+.16+(n3(d*3.1)-.5)*.34,b=exp(-stras*stras*22.),lapp=n3(d*vec3(7.,9.,7.)+3.)*.62+n3(d*19.)*.38;
c=mix(c,mix(${glsl('#3a3678')},${glsl('#7a72c8')},smoothstep(.35,.75,lapp)),b*smoothstep(.22,.72,lapp)*.5*(1.-luft*.55));
for(int k=0;k<2;k++){float gr=k==0?34.:71.;vec3 q=d*gr,i=floor(q);float h=h3(i+float(k)*5.);if(h<(k==0?.9:.86))continue;float r=length(fract(q)-vec3(.3+.4*h3(i+3.),.3+.4*h3(i+5.),.3+.4*h3(i+9.)));
c+=mix(vec3(.86,.92,1.),vec3(1.,.9,.66),step(.7,h3(i+13.)))*(1.-smoothstep(.03,(k==0?.15:.18)*h3(i+2.)+.05,r))*(.72+.28*sin(tid*(.5+h3(i+1.))+h*60.))*mix(1.,smoothstep(-.02,.2,el),luft);}
if(sken>.005){vec3 sk=norr_(d);c=c*(1.-min(.55,max(sk.g,sk.b)*.4))+sk;}
if(mane.w>.001){vec3 m=normalize(mane.xyz);float D=1./sin(min(mane.w,1.5)),f=dot(d,m)*D,disk=f*f-D*D+1.,ut=acos(clamp(dot(d,m),-1.,1.))-mane.w;
// Skenet runt månen är varmt genom luften och nästan borta ute i rymden.
c+=mix(vec3(.24,.26,.42),vec3(.6,.56,.4),luft)*exp(-max(0.,ut)*mix(9.,5.5,luft))*mix(.4,.52,luft);
if(f>0.){vec3 n=normalize(d*(f-sqrt(max(0.,disk)))-m*D);vec3 h=normalize(cross(vec3(0.,1.,0.),m)),u=cross(m,h),l=vec3(dot(n,h),dot(n,u),-dot(n,m));
float v=.35+tid*.012;vec3 y=vec3(l.x*cos(v)-l.z*sin(v),l.y,l.x*sin(v)+l.z*cos(v));
vec3 L=normalize(vec3(-.55,.42,.72)),Ly=vec3(L.x*cos(v)-L.z*sin(v),L.y,L.x*sin(v)+L.z*cos(v));
// Fyra storlekar av kratrar syns åt gången. När man kommer närmare tonar den största bort och en mindre fram.
float hav=smoothstep(.42,.62,n3(y*1.7+4.)*.7+n3(y*4.3)*.3),niva=max(0.,log(.9/max(D-1.,.004))/.916),bas=floor(niva),del=niva-bas,nara=min(1.,niva);vec3 k=vec3(0.);
for(int i=0;i<4;i++){float j=bas+float(i),vikt=i==0?1.-del*step(.5,bas+del):i==3?del:1.;if(vikt<.02)continue;
vec3 q=krat_(y*2.1*exp(j*.916),Ly,j*22.+1.);vikt*=i==0?1.:i==1?.85:.7;k=vec3(max(k.x,q.x*vikt),max(k.y,q.y*vikt),k.z+q.z*vikt*.9);}
float e1=7.*exp((bas+1.)*.916),e2=e1*2.5;vec3 yr=vec3(y.x*.8+y.z*.6,y.y*.7+y.x*.5,y.z*.8-y.x*.6);float korn=mix((n3(y*e1)+n3(yr*e1*1.7))*.5,(n3(y*e2)+n3(yr*e2*1.7))*.5,del);
vec3 g=mix(${glsl('#cfd1e0')},${glsl('#a7a9c2')},hav*.8);g=mix(g,${glsl('#e4e6f1')},smoothstep(.55,.8,n3(y*vec3(9.,3.,9.)))*.35);
g*=1.-nara*.14*smoothstep(.36,.66,korn);
g=mix(g,${glsl('#85869f')},k.x*.55);g=mix(g,${glsl('#f1f1fb')},min(1.,k.y)*.72);g*=1.+clamp(k.z,-1.,1.)*mix(.3,.12,luft);
float ljus=smoothstep(-.25,.45,dot(l,L)+(n3(y*7.)-.5)*.16);
g=mix(g*vec3(.3,.3,.48),g*1.04,mix(ljus,1.,max(luft,sol)));
g=mix(g,mix(${glsl('#fff6d8')},${glsl('#ecd9a6')},1.-dot(g,vec3(.333))*1.15+.1),luft);
c=mix(c,g,smoothstep(0.,.004,-ut));}}
return c;}
`;

export class Natthimmel {
  readonly topp = { value: new THREE.Color('#0a1642') };
  readonly dis = { value: new THREE.Color('#33509e') };
  /** Norrskenets styrka. */
  readonly sken = { value: 0.8 };
  /** Hur mycket luft man ser igenom: 1 nere på fjället och 0 ute i rymden. */
  readonly luft = { value: 1 };
  /** Hur jämnt solen lyser på månen: 0 är från sidan och 1 rakt framifrån. */
  readonly sol = { value: 0 };
  /** Månen: riktningen från kameran, och hur stor den är i radianer. */
  readonly mane = { value: new THREE.Vector4(0, 0.2, -1, 0.26) };
  readonly g: THREE.Mesh;
  constructor() {
    this.g = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), this.material('varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', 'varying vec3 vD;void main(){vec3 c=himmel_(normalize(vD));float a=1.;', { side: THREE.BackSide, depthWrite: false }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 5; // Efter allt som är tätt, så att bara det som syns målas.
  }
  /** Himlen sedd genom något annat, som ett fönster. Koden ska ge `c` (färgen) och `a` (hur tät den är). */
  material(horn: string, kod: string, hur: THREE.ShaderMaterialParameters = {}, uniformer: Record<string, { value: unknown }> = {}) {
    const { topp, dis, sken, luft, sol, mane } = this;
    return new THREE.ShaderMaterial({
      uniforms: { tid: tiden, topp, dis, sken, luft, sol, mane, ...uniformer }, vertexShader: horn,
      fragmentShader: `${BRUS}${HIMMEL}${kod}gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}`, ...hur,
    });
  }
}
