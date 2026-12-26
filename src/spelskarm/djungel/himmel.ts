import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/**
 * Himlen över djungeln, som en enda målning: disiga lövkullar i flera lager, vulkanen som ryker och växer när man kommer närmare,
 * den gula pricken på klippan under den och den lilla mörka virveln högt ovanför. Virveln växer lite i varje scen.
 */
const HIMMEL = `uniform float tid,glod,natt,botten,utbrott;uniform vec3 topp,dis,sken,nara;uniform vec4 vulkan;uniform vec3 hal;varying vec3 vD;
float kulle_(float az,float f,float h,float s){float n=n3(vec3(az*f+s,s,2.))*.7+n3(vec3(az*f*3.1+s,s,7.))*.3;return h*(.45+.75*n);}
float kaps_(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
// En målad form med mörk kant runt om: d är avståndet och r hur tjock den är.
void mala_(inout vec3 c,float d,float r,vec3 f){c=mix(c,vec3(.25,.17,.2),1.-smoothstep(r+.07,r+.1,d));c=mix(c,f,1.-smoothstep(r-.02,r+.01,d));}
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
// Åsarna löper ner från kratern: ow är platsen mellan de två sidorna, lika på alla höjder.
float vid=max(.04,1.-pow(h,.645)),ow=(az-vulkan.x)/vb/vid;
vf*=.9+.22*smoothstep(.3,.7,n3(vec3(ow*8.+sin(h*9.)*.3,h*2.,6.)));
// Lavan rinner sakta nerför i smala fåror, som slingrar sig mellan åsarna.
if(glod>.03)for(int k=0;k<5;k++){float q=float(k),w0=-.66+q*.31+.1*h3(vec3(q,4.,1.)),lagt=1.-glod*(.45+.5*h3(vec3(q,7.,2.)));
float sl=(n3(vec3(q*7.,h*7.,3.))-.5)*.5+(n3(vec3(q*5.,h*21.,9.))-.5)*.16,av2=abs(ow-w0-sl)*vid,tj=(.012+.02*h)*(.6+.4*glod)*smoothstep(lagt,lagt+.16,h);
float flyt=n3(vec3(q*3.,h*16.+tid*.22,ow*3.)),mitt=1.-smoothstep(tj*.45,tj,av2),glans=1.-smoothstep(tj,tj*4.5+.001,av2);
vf=mix(vf,vec3(1.,.45,.2),glans*.34*step(.0005,tj));vf=mix(vf,mix(vec3(1.,.44,.15),vec3(1.,.86,.42),smoothstep(.3,.7,flyt)),mitt*step(.0005,tj));}
vf=mix(vf,vec3(1.,.55,.25),smoothstep(.86,1.,h)*(.3+.6*glod));
c=mix(vf,dis,(1.-smoothstep(0.,.55,h))*.62);}}
// Kratern sprutar: ett mjukt sken, och glöd som kastas upp i bågar och faller ner igen.
if(utbrott>.01){vec2 kp=vec2(az-vulkan.x,el-vt*.94)/vt;float upp=length(kp*vec2(1.25,kp.y<0.?2.6:.8));
c=mix(c,vec3(1.,.62,.28),exp(-upp*(7.-2.4*utbrott))*.85*min(1.,.35+utbrott));
if(abs(kp.x)<.75&&kp.y>-.4&&kp.y<1.05)for(int k=0;k<18;k++){float q=float(k),s1=h3(vec3(q,1.,5.)),s2=h3(vec3(q,2.,5.)),s3=h3(vec3(q,3.,5.)),e=fract(tid*(.26+.12*s3)+s1);
vec2 gp=vec2((s2-.5)*(.5+.7*utbrott)*e,(.5+.75*s3)*(.35+.65*utbrott)*(2.1*e-2.3*e*e)-.04);float gr=(.02+.026*s1)*(1.-.45*e)*(.55+.45*utbrott);
c=mix(c,mix(vec3(1.,.86,.45),vec3(1.,.38,.14),e*1.15),(1.-smoothstep(gr*.72,gr,length(kp-gp)))*smoothstep(1.,.82,e)*smoothstep(0.,.1,utbrott));}}
// Djungelns trädtoppar i tre lager, med dimma mellan dem.
for(int k=0;k<3;k++){float q=float(k),h=kulle_(az,7.+q*4.,.072-q*.026,q*5.+1.),b=abs(sin(az*(38.+q*17.)+n3(vec3(az*20.,q,1.))*5.))*.009*(1.+q*.4)+(n3(vec3(az*(130.+q*40.),q,4.))-.5)*.006;h+=b-.012;
if(el<h){vec3 lf=mix(dis,nara,.24+.17*q);c=mix(lf*(1.+.1*smoothstep(h-.016,h,el)),dis,smoothstep(h-.004,h-.06,el)*.94);}}
// Helikoptern: gammal och gul på en hög klippa, som växer ner i dimman. Den syns som en prick från marken och nära i kikaren i scenen dit.
if(vulkan.w>.0002){vec2 hp=vec2(az-vulkan.x-vb*.36,el-vt*.36)/vulkan.w;float ner=-hp.y-.78;
if(abs(hp.x)<4.&&ner>-.4&&ner<13.){float sida=step(0.,hp.x),bred=1.7+.13*ner+.2*sin(ner*1.7+sida*2.)+.5*(n3(vec3(ner*1.3,sida*5.,3.))-.5),r1=n3(vec3(hp.x*.9,ner*2.4,4.)),k=hp.x/bred,rot=smoothstep(13.,5.,ner+r1*2.);
if(abs(k)<1.&&ner>0.){vec3 kl=mix(vec3(.43,.33,.44),vec3(.72,.6,.56),smoothstep(.3,-.35,k+(r1-.5)*.8));kl*=.86+.24*smoothstep(.3,.6,n3(vec3(hp.x*2.2+sin(ner*.9)*.4,ner*.22,8.)));kl=mix(kl,vec3(.27,.2,.28),smoothstep(bred-.13,bred-.05,abs(hp.x))*.8);
// Lianer hänger ner från gräset.
float li=hp.x*1.7+sin(ner*1.3)*.1;kl=mix(kl,vec3(.25,.42,.27),(1.-smoothstep(.1,.15,abs(fract(li)-.5)))*step(ner,.7+2.8*h3(vec3(floor(li),1.,2.))));c=mix(c,mix(kl,dis,.12),rot);}
float gras=.3+.14*sin(hp.x*7.)+.08*sin(hp.x*17.+1.);if(abs(hp.x)<1.95&&ner>-.12-.05*sin(hp.x*9.)&&ner<gras)c=mix(ner>gras-.1?vec3(.2,.3,.2):vec3(.33,.5,.27),vec3(.56,.72,.36),smoothstep(.2,-.05,ner));}
if(length(hp-vec2(.1,.2))<2.7){
mala_(c,kaps_(hp,vec2(-.95,-.74),vec2(.95,-.74)),.05,vec3(.5,.34,.24));mala_(c,min(kaps_(hp,vec2(-.45,-.4),vec2(-.6,-.72)),kaps_(hp,vec2(.45,-.4),vec2(.6,-.72))),.04,vec3(.5,.34,.24));
mala_(c,kaps_(hp,vec2(.6,.1),vec2(2.05,.36))-.12*smoothstep(1.9,.7,hp.x),.1,vec3(.93,.62,.18));mala_(c,length((hp-vec2(2.1,.52))*vec2(1.5,.85))-.12,.24,vec3(.88,.38,.28));
mala_(c,kaps_(hp,vec2(0.,.7),vec2(0.,1.12)),.07,vec3(.45,.4,.44));
float kr=length(hp*vec2(.8,1.08));mala_(c,kr-.4,.46,mix(vec3(.86,.5,.14),vec3(1.,.8,.24),smoothstep(-.55,.35,hp.y+(n3(vec3(hp*2.,5.))-.5)*.5)));
float gl=length((hp-vec2(-.52,.14))*vec2(1.,1.08));if(kr<.84)mala_(c,gl,.42,mix(vec3(.45,.74,.8),vec3(.86,.97,.98),smoothstep(.12,.0,abs(hp.x+hp.y*.6+.5)-.06)));
mala_(c,min(kaps_(hp,vec2(-1.85,1.27),vec2(-.12,1.16)),kaps_(hp,vec2(.12,1.16),vec2(1.85,1.24))),.075,vec3(.74,.48,.27));}}
// Nedanför horisonten, dit marken inte når. botten är vinkeln där marken har försvunnit i diset.
float eld=smoothstep(.62,.86,glod);
if(el<.015){float ner=clamp(-el/botten,0.,1.);
c=mix(c,dis,smoothstep(.0,-.03,el));
// Djungeln fortsätter ner i dalen: rundade kronor rad för rad, blekare ju närmare marken.
if(eld<1.)for(int k=0;k<4;k++){float q=float(k),h=-botten*(.02+.2*q)+kulle_(az,4.6+q*1.3,.034,q*7.+21.)-.03,a=az*(30.-q*5.)+n3(vec3(az*8.,q,4.))*5.;h+=abs(sin(a))*(.009+.003*q)+abs(sin(a*2.7+q))*.0035;
if(el<h){vec3 lf=mix(dis,nara,(.33-.05*q)*(1.-eld));c=mix(lf*(1.+.1*smoothstep(h-.014,h,el)),dis,smoothstep(h-.003,h-.05,el));}}
// Slöjor av dimma som driver sakta mellan raderna.
float sl=n3(vec3(az*4.+tid*.012,el*30.,5.))*.7+n3(vec3(az*11.-tid*.02,el*70.,8.))*.3;
c=mix(c,mix(dis,sken,.6),smoothstep(.5,.74,sl)*.4*smoothstep(.015,-.04,el)*(1.-eld));
// Över lavan: sjön fortsätter mot horisonten, med glittrande strimmor och mörka skär.
if(eld>0.){float D=1./max(.02,-el),st=n3(vec3(az*D*2.1,D*1.4-tid*.05,3.))*.65+n3(vec3(az*D*5.,D*3.1+tid*.07,6.))*.35;
vec3 lv=mix(dis,vec3(.5,.13,.2),.42*smoothstep(.52,.3,st));lv=mix(lv,vec3(1.,.72,.34),smoothstep(.52,.6,st)*.74);
c=mix(c,lv,eld*smoothstep(-.022,-.04,el));
for(int k=0;k<3;k++){float q=float(k),b0=-.036-.03*q,n=n3(vec3(az*(17.-q*3.)+q*13.,2.,q))*.8+n3(vec3(az*47.,5.,q))*.2,t=max(0.,n-.6),h=b0+t*(.17+.06*q)+.004*smoothstep(0.,.03,t);
if(t>.0&&el<h&&el>b0-.012){float vk=smoothstep(b0+.004,b0-.004,el);c=mix(c,mix(mix(dis,nara,.62-.1*q)*(1.+.25*smoothstep(h-.012,h,el)),vec3(1.,.66,.3),vk),eld*mix(1.,.55*smoothstep(b0-.012,b0-.002,el),vk)*smoothstep(0.,.02,t));}}}
c=mix(c,dis,smoothstep(.4+.2*eld,.86+.12*eld,ner));}
// Solstrålar som faller snett genom diset.
c=mix(c,mix(sken,vec3(1.),.25),smoothstep(.52,.78,n3(vec3((az+el*.8)*9.,2.,tid*.025))*.75+n3(vec3((az+el*.8)*23.,7.,tid*.04))*.25)*.3*(1.-smoothstep(.2,.6,glod))*smoothstep(-botten*.8,-.02,el)*smoothstep(.26,.04,el));
c*=.965+.07*n3(d*40.);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
export class Djungelhimmel {
  readonly u = {
    tid: tiden, topp: { value: new THREE.Color('#7fd0e6') }, dis: { value: new THREE.Color('#dff0c8') }, sken: { value: new THREE.Color('#fff3c9') }, nara: { value: new THREE.Color('#2f7d5c') },
    /** Hur mycket vulkanen glöder, 0–1, och hur många stjärnor som syns. */
    glod: { value: 0 }, natt: { value: 0 },
    /** Hur långt under horisonten marken har försvunnit i diset, i radianer, och hur mycket kratern sprutar, 0–1. */
    botten: { value: 0.17 }, utbrott: { value: 0 },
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
/** Hur mycket kratern sprutar utöver det vanliga, 0–1. Tyrannosauriens rytande väcker den. */
export const krater = { nu: 0 };
