import * as THREE from 'three';
import { BRUS, glsl, tiden } from '../former';

/**
 * Himlen över öknen, som en enda målning: solen, månen som glider framför den, stjärnorna i förmörkelsen, dynerna längst bort och pyramiden som växer när man kommer närmare.
 * Solen ritas lägre än den egentligen står, så att den syns i bilden. Åt vilket håll den står stämmer med skuggorna.
 */
const HIMMEL = `uniform float tid,mork,storm,R,hogt,kvall,djup;uniform vec3 topp,dis,glod,sold,pyr;uniform vec4 mane;varying vec3 vD;
float kulle_(float az,float f,float h){return h*(.35+.65*n3(vec3(az*f,f,2.)))+h*.35*abs(fract(az*f*.31+n3(vec3(az*f*.6,3.,f))*.7)-.5);}
void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z),pensel=n3(d*vec3(5.,17.,5.))-.5;
vec3 c=mix(dis,topp,smoothstep(-.02,.52,el+pensel*.09));
float ut=acos(clamp(dot(d,sold),-1.,1.));
c=mix(c,glod,(exp(-ut*5.2)*.75+exp(-ut*1.7)*.28)*(1.-mork*.94));
// Långa, tunna moln som penseldrag.
float mo=n3(d*vec3(2.3,26.,2.3)+vec3(tid*.004,0.,0.))*.65+n3(d*vec3(7.,40.,7.))*.35;
c=mix(c,mix(glod,vec3(1.,.97,.92),.5),smoothstep(.6,.78,mo)*smoothstep(.02,.12,el)*(1.-smoothstep(.2,.5,el))*.42*(1.-mork*.7));
// Rakt upp på kvällen: mjuka lila moln och de första stjärnorna.
float zen=hogt*smoothstep(.62,1.1,el);
if(zen>.01)c=mix(c,mix(topp,dis,.55),smoothstep(.46,.72,n3(d*vec3(3.1,3.1,3.1)+vec3(tid*.01,0.,4.))*.7+n3(d*9.)*.3)*zen*.6);
float natt=max(max(mork,kvall),zen*.62);
if(natt>.02){for(int k=0;k<2;k++){float gr=k==0?30.:62.;vec3 q=d*gr,i=floor(q);float h=h3(i+float(k)*5.);if(h<(k==0?.87:.83))continue;
float r=length(fract(q)-vec3(.3+.4*h3(i+3.),.3+.4*h3(i+5.),.3+.4*h3(i+9.)));
c+=mix(vec3(.86,.92,1.),vec3(1.,.9,.66),step(.6,h3(i+13.)))*(1.-smoothstep(.03,.17*h3(i+2.)+.05,r))*(.7+.3*sin(tid*(.5+h3(i+1.))+h*60.))*smoothstep(.02+.2*kvall,.2+.35*kvall,el)*smoothstep(.3,.9,natt);}}
// Solen. När månen täcker den syns bara kransen runt om.
vec3 hj=normalize(cross(vec3(0.,1.,0.),sold)),up=cross(sold,hj);vec2 s=vec2(dot(d,hj),dot(d,up));
float vin=atan(s.y,s.x),stra=n3(vec3(cos(vin)*3.2,sin(vin)*3.2,tid*.12))*.65+n3(vec3(cos(vin)*9.,sin(vin)*9.,tid*.2+3.))*.35,krans=exp(-max(0.,ut-R)*(9.+17.*(1.-stra)));
c+=mix(vec3(1.,.93,.78),vec3(.85,.92,1.),.5)*krans*smoothstep(.72,1.,mork)*1.15*step(-.2,dot(d,sold));
vec3 skiva=mix(vec3(1.,.985,.9),vec3(1.,.86,.42),smoothstep(.35,1.,ut/R));
c=mix(c,skiva,1.-smoothstep(R-.003,R+.002,ut));
c=mix(c,vec3(1.,.93,.66),(1.-smoothstep(R,R+.028,ut))*step(R,ut)*.6*(1.-mork));
// Månen: blek på dagen, svart framför solen.
if(mane.w>.001){float mu=acos(clamp(dot(d,mane.xyz),-1.,1.)),mr=R*1.05,sk=1.-smoothstep(mr-.003,mr+.002,mu);
vec3 mf=mix(mix(topp,vec3(1.),.34),mix(vec3(.05,.04,.13),topp*.5,.3),smoothstep(.0,.5,mork));
mf=mix(mf,vec3(.98,.95,.84)*(.86+.14*n3(d*34.)),djup);c=mix(c,mf,sk*mix(mix(mane.w*.55,1.,djup),1.,smoothstep(0.,.35,mork)));
c+=vec3(1.,.8,.7)*exp(-abs(mu-mr)*150.)*smoothstep(.8,1.,mork)*.8;}
// Pyramiden långt bort, med en ljus och en mörk sida.
if(pyr.x>.001){float px=abs(az)/pyr.y,h=pyr.x*(1.-px);if(el<h&&px<1.){float ljus=step(0.,(az+(.5-el/pyr.x)*pyr.y*.32)*sign(-sold.x+.001)),rad=smoothstep(.35,.5,abs(fract(el/pyr.x*15.+pensel*.12)-.5));
vec3 pf=mix(mix(dis,vec3(.94,.66,.44),.62),mix(dis,vec3(.52,.38,.56),.62),1.-ljus);pf*=1.-.1*rad;pf=mix(pf,vec3(1.,.86,.42),smoothstep(.87,.9,el/pyr.x+.02*pensel)*.85);
c=mix(c,mix(pf,topp*.5,mork*.6),(1.-storm)*smoothstep(-.02,.035,el)*.92+.05);}}
// Tre rader av dyner, ljusare ju längre bort de är.
for(int k=0;k<3;k++){float f=float(k),h=kulle_(az+f*2.1,3.1-f*.6,.052-f*.013)*(1.-.62*hogt)-.006*f;if(el<h){
float dj=smoothstep(h-.05,h,el),lj=smoothstep(.35,.65,n3(vec3(az*(9.-f*2.)+el*30.,f,el*20.)));
vec3 kf=mix(mix(vec3(.95,.64,.45),vec3(.99,.8,.58),lj*.7+dj*.3),dis,.62-f*.17);kf=mix(kf,mix(dis,topp,.34-.1*f)+kf*vec3(.035,.035,.05),djup);
c=mix(c,mix(kf,topp*.55+dis*.12,mork*.62),1.-storm);}}
// Uppifrån toppen syns öknen långt där nere: rader av dyner med långa blå skuggor från kvällssolen, en sjö som speglar himlen och några andra pyramider vid horisonten.
if(hogt>.01&&el<.07){
vec3 lj=${glsl('#ffb27a')},sk=mix(${glsl('#9a5f8f')},topp,.22),kn=${glsl('#ffe3a6')};float azs=atan(sold.x,-sold.z),nara=exp(-abs(az-azs)*2.6);
for(int k=0;k<3;k++){float f=float(k),a0=k==0?-.47:k==1?.2:.33,b=k==0?.1:k==1?.062:.036,h=b*.74*(1.-abs(az-a0)/b);if(el<h&&el>-.02)c=mix(c,mix(mix(sk,lj,step(0.,(az-a0-(b*.74-el)*.12)*sign(azs-a0))*(.75-.5*kvall)),dis,(.42+f*.1)*(1.-.35*kvall)),hogt*(1.-djup*.92));}
float t=cameraPosition.y/max(-d.y,.004);vec2 p=cameraPosition.xz+d.xz*t;
float w=p.y*.031+p.x*.007+n3(vec3(p*.0105,3.))*1.9+n3(vec3(p*.037,9.))*.42,f=fract(w),fin=1.-smoothstep(.14,.5,fwidth(w));
float sol=mix(.52,smoothstep(.08,.26,f)*(1.-smoothstep(.63,.68,f)),fin),kam=smoothstep(.075,0.,abs(f-.615))*fin;
// Från dynen i scenen dit är kameran så låg att raderna skulle bli stora vågiga ränder. Där är de bara en aning ljusare och mörkare.
sol=mix(sol,.5+.22*(n3(vec3(p*vec2(.012,.03),6.))-.5),djup*.86);kam*=1.-djup;
vec3 g=mix(sk,lj,sol*(.82+.18*n3(vec3(p*.2,1.))));g=mix(g,kn,kam*.85);
vec2 q=(p-vec2(66.,-742.))/vec2(58.,30.);float r=length(q)+(n3(vec3(p*.06,5.))-.5)*.3;
g=mix(g,mix(${glsl('#3f8f6a')},${glsl('#7fb86a')},sol),(1.-smoothstep(1.,1.35,r))*.85);g=mix(g,mix(${glsl('#58c4c0')},glod,.35+.4*smoothstep(.55,.75,n3(vec3(p.x*.05,p.y*.5+tid*.2,2.)))),1.-smoothstep(.86,.9,r));
g=mix(g,mix(dis,glod,nara*.55),1.-exp(-t/640.));
// På natten går marken mjukt över i dynerna vid horisonten, annars syns en ljus rand där.
g=mix(g,dot(g,vec3(.33))*vec3(.36,.34,.62)+vec3(.01,.01,.04),djup);g=mix(g,c,djup*smoothstep(-.13,-.01,el));c=mix(c,g,hogt*smoothstep(.002,-.016,el));}
c=mix(c,dis,storm);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;

export class Okenhimmel {
  readonly u = {
    tid: tiden, mork: { value: 0 }, /** Hur stor solen är, i radianer. */ R: { value: 0.062 }, /** 1 när diset gömmer allt långt bort, som inne i pyramiden. */ storm: { value: 0 }, /** 1 uppe på toppen, då marken syns långt där nere, och hur många stjärnor som har tänts när solen går ner. */ hogt: { value: 0 }, kvall: { value: 0 }, /** 1 i natten i scenen dit. */ djup: { value: 0 },
    topp: { value: new THREE.Color('#5fb4e6') }, dis: { value: new THREE.Color('#ffd9b0') }, glod: { value: new THREE.Color('#fff1c4') },
    sold: { value: new THREE.Vector3(0, 0.2, -1) }, /** Pyramiden: hur högt och hur brett den når, i radianer. */ pyr: { value: new THREE.Vector3(0.18, 0.3, 0) }, mane: { value: new THREE.Vector4(0.3, 0.3, -1, 1) },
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
  /** Solen åt det håll den står, på höjden `hojd` i bilden. Månen kommer glidande från höger och täcker den när `mork` är 1. */
  stall(dir: readonly [number, number, number], hojd: number, mork: number, blek = 1) {
    const l = Math.hypot(dir[0], dir[2]) || 1, k = Math.cos(hojd), s = this.u.sold.value.set((dir[0] / l) * k, Math.sin(hojd), (dir[2] / l) * k);
    this.u.mork.value = mork;
    const bort = (1 - mork) * 0.36, hj = new THREE.Vector3(0, 1, 0).cross(s).normalize(), up = s.clone().cross(hj);
    const m = s.clone().addScaledVector(hj, -bort).addScaledVector(up, bort * 0.35).normalize();
    this.u.mane.value.set(m.x, m.y, m.z, blek);
  }
}
