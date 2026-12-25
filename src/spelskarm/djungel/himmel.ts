import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/**
 * Himlen över djungeln, som en enda målning: disiga lövkullar i flera lager, vulkanen som ryker och växer när man kommer närmare,
 * den gula pricken på klippan under den och den lilla mörka virveln högt ovanför. Virveln växer lite i varje scen.
 */
const HIMMEL = `uniform float tid,glod,natt;uniform vec3 topp,dis,sken,nara;uniform vec4 vulkan;uniform vec3 hal;varying vec3 vD;
float kulle_(float az,float f,float h,float s){float n=n3(vec3(az*f+s,s,2.))*.7+n3(vec3(az*f*3.1+s,s,7.))*.3;return h*(.45+.75*n);}
void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z),pensel=n3(d*vec3(5.,17.,5.))-.5;
vec3 c=mix(dis,topp,smoothstep(-.02,.6,el+pensel*.1));
// Morgonljuset bakom vulkanen.
float ut=length(vec2(az-vulkan.x,el-.12));
c=mix(c,sken,exp(-ut*2.6)*.75);
// Långa, tunna moln.
float mo=n3(d*vec3(2.3,22.,2.3)+vec3(tid*.006,0.,0.))*.65+n3(d*vec3(7.,40.,7.))*.35;
c=mix(c,mix(sken,vec3(1.,.98,.94),.6),smoothstep(.56,.76,mo)*smoothstep(.1,.24,el)*.5);
// De första stjärnorna när kvällen kommer.
if(natt>.02){vec3 q=d*46.,i=floor(q);float h=h3(i);if(h>.86){float r=length(fract(q)-vec3(.3+.4*h3(i+3.),.3+.4*h3(i+5.),.3+.4*h3(i+9.)));c+=vec3(1.,.95,.8)*(1.-smoothstep(.03,.16,r))*(.7+.3*sin(tid*.7+h*60.))*smoothstep(.25,.5,el)*natt;}}
// Rökpelaren: runda moln som stiger och driver åt sidan.
float vt=vulkan.y,vb=vulkan.z,ro=(el-vt)/(vt*1.7+.12);
if(ro>-.05&&ro<1.6){float mx=vulkan.x+ro*ro*.16+sin(ro*5.-tid*.12)*.02*ro,w=vb*.16+ro*.11,n=n3(vec3((az-mx)*24.,el*22.-tid*.16,3.))*.6+n3(vec3((az-mx)*52.,el*48.-tid*.3,9.))*.4,k=1.-abs(az-mx)/max(w,.001);
float rk=smoothstep(.1,.42,k+(n-.5)*.9)*(1.-smoothstep(.7,1.5,ro))*smoothstep(-.05,.02,ro);
vec3 rf=mix(mix(topp,vec3(.42,.36,.46),.55),mix(sken,vec3(1.,.95,.9),.5),smoothstep(.35,.75,n+(az-mx)*2.));
rf=mix(rf,vec3(1.,.48,.2),glod*(1.-smoothstep(0.,.5,ro))*.75);
c=mix(c,rf,rk*.86);}
// Virveln: en mörk kärna med en ljus kant som snurrar.
if(hal.z>.0005){vec2 h=vec2((az-hal.x),el-hal.y);float r=length(h)/hal.z,v=atan(h.y,h.x);
float arm=.5+.5*sin(v*3.+log(max(r,.02))*6.+tid*1.6),halo=exp(-max(0.,r-1.)*2.6);
c=mix(c,mix(vec3(.55,.42,.95),vec3(1.,.86,.6),arm),halo*(.35+.5*arm)*step(.6,r));
c=mix(c,vec3(.09,.05,.2),1.-smoothstep(.62,.98,r+arm*.12));
c=mix(c,vec3(1.,.93,.75),(1.-smoothstep(.0,.13,abs(r-1.-arm*.06)))*.9);}
// Bergen längst bort.
float k1=kulle_(az,3.4,.055,3.);if(el<k1)c=mix(mix(dis,topp,.34),dis,smoothstep(k1,k1-.07,el)*.8);
// Vulkanen: en bred kon med insvängda sidor, mossig nertill och med glöd i kratern.
float av=abs(az-vulkan.x),f=1.-av/max(vb,.001);
if(f>0.){float hv=vt*pow(f,1.55)+(n3(vec3(az*30.,2.,1.))-.5)*.006,kr=vt*.93+(n3(vec3(az*60.,5.,1.))-.5)*.008;hv=min(hv,kr+vt*.02*abs(sin(az*90.)));
if(el<hv){float rand=n3(vec3(az*34.+el*9.,el*20.,3.)),h=clamp(el/vt,0.,1.);
vec3 vf=mix(mix(vec3(.3,.45,.36),dis,.3),mix(vec3(.45,.36,.48),dis,.2),smoothstep(.3,.62,h+(rand-.5)*.3));
vf*=mix(.86,1.16,smoothstep(-.4,.4,(az-vulkan.x)/vb*-1.6+(rand-.5)*.5));
// Lavan rinner i strimmor.
float st=n3(vec3((az-vulkan.x)/vb*13.+sin(el/vt*7.)*.5,1.,8.));
vf=mix(vf,mix(vec3(1.,.42,.16),vec3(1.,.8,.35),rand),smoothstep(.62,.7,st)*smoothstep(1.02-glod*.72,1.06-glod*.6,h)*min(1.,glod*2.));
vf=mix(vf,vec3(1.,.55,.25),smoothstep(.86,1.,h)*(.3+.6*glod));
c=mix(vf,dis,(1.-smoothstep(0.,.55,h))*.62);}}
// Djungelns trädtoppar i tre lager, med dimma mellan dem.
for(int k=0;k<3;k++){float q=float(k),h=kulle_(az,7.+q*4.,.072-q*.026,q*5.+1.),b=abs(sin(az*(38.+q*17.)+n3(vec3(az*20.,q,1.))*5.))*.009*(1.+q*.4);h+=b-.012;
if(el<h){vec3 lf=mix(dis,nara,.24+.17*q);c=mix(lf*(1.+.1*smoothstep(h-.016,h,el)),dis,smoothstep(h-.004,h-.06,el)*.94);}}
// Helikoptern: en liten gul prick på en klippa.
if(vulkan.w>.0002){vec2 hp=vec2(az-vulkan.x-vb*.36,el-vt*.36)/vulkan.w;float kant=1.9-hp.y*.16+sin(hp.y*3.)*.12;
if(hp.y<-.75&&hp.y>-9.&&abs(hp.x)<kant)c=mix(hp.x<-.3?vec3(.62,.5,.5):vec3(.46,.36,.44),dis,clamp(-hp.y*.085-.08,0.,1.));if(hp.y<-.7&&hp.y>-1.02&&abs(hp.x)<kant+.14)c=vec3(.42,.6,.3);
float kr=length(hp*vec2(.8,1.1)),lj=step(kr,.98);c=mix(c,vec3(.27,.2,.24),lj);if(hp.x>.5&&hp.x<2.05&&abs(hp.y-.1)<.24)c=vec3(.27,.2,.24);if(hp.x>.5&&hp.x<1.95&&abs(hp.y-.1)<.15)c=vec3(.93,.64,.1);
if(kr<.86)c=mix(vec3(.93,.62,.1),vec3(1.,.82,.22),smoothstep(-.5,.4,hp.y));if(length((hp-vec2(-.5,.12))*vec2(1.,1.1))<.36)c=vec3(.62,.88,.94);
if(abs(hp.y-1.06)<.09&&abs(hp.x)<1.75||abs(hp.x)<.08&&hp.y>.8&&hp.y<1.06||abs(hp.x-1.95)<.08&&abs(hp.y-.2)<.5||abs(hp.y+.72)<.07&&abs(hp.x)<.95)c=vec3(.27,.2,.24);}
if(el<-.03)c=mix(c,dis,smoothstep(.0,-.03,el));
c*=.965+.07*n3(d*40.);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
export class Djungelhimmel {
  readonly u = {
    tid: tiden, topp: { value: new THREE.Color('#7fd0e6') }, dis: { value: new THREE.Color('#dff0c8') }, sken: { value: new THREE.Color('#fff3c9') }, nara: { value: new THREE.Color('#2f7d5c') },
    /** Hur mycket vulkanen glöder, 0–1, och hur många stjärnor som syns. */
    glod: { value: 0 }, natt: { value: 0 },
    /** Vulkanen: riktning, höjd och halva bredden i radianer, och hur stor helikoptern på klippan är. */
    vulkan: { value: new THREE.Vector4(0, 0.2, 0.4, 0.004) },
    /** Virveln: riktning, höjd och radie. */
    hal: { value: new THREE.Vector3(0.1, 0.4, 0.02) },
  };
  readonly g: THREE.Mesh;
  constructor() {
    this.g = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: BRUS + HIMMEL,
    }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 5; // Efter allt som är tätt, så att bara det som syns målas.
  }
}
