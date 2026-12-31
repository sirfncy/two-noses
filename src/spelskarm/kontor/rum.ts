import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BLACK } from '../../regler/kontor/blacket';
import { DORR } from '../../regler/kontor/dorren';
import { FLAKT } from '../../regler/kontor/flakten';
import { HALLEN } from '../../regler/kontor/flygning';
import { HISS } from '../../regler/kontor/hissen';
import { GLASDORR } from '../../regler/kontor/papegojan';
import { RACET } from '../../regler/kontor/stolsracet';
import { GROPEN } from '../../regler/kontor/tangenterna';
import { SISTA, YLPLATS } from '../../regler/kontor/trappan';
import type { Bana } from '../../regler/bana';
import { BRUS, brada, dimma, farga, glsl, lada, malatMaterial, markkontur, pa, tiden } from '../former';
import type { Pensel, Varldsvy } from '../varldsvy';
import { kloss, K, P } from './form';
import { STADSMARK } from './gatan';
import { skarm } from './snitt';

/** Rummet: golven, sidoväggarna med de stora fönstren, staden utanför och dagsljuset som faller in. */
export const HALV = 14;
/** Dagen går. 0 är mitt på dagen och 1 är kväll. Himlen utanför fönstren, solfläckarna på golvet och ljuset läser samma värde. */
export const dagen = { kvall: { value: 0 }, sol: { value: 1 } };
/** Var fönstren sitter på den vänstra väggen: från, till och hur bred varje båge är. */
const BAGE = 8;
export const FONSTER: [fran: number, till: number][] = [[-14.5, -78.5], [-86.5, -118.5], [-140.5, -212.5], [-215.5, -365.5]];

const flisor = (skala: number, storlek: number, fro: number) => `{vec2 q=p*${skala.toFixed(2)},c=floor(q),d=fract(q)-.5;float n=h3(vec3(c,${fro}.)),a=n*6.283;d-=(vec2(h3(vec3(c,${fro + 1}.)),h3(vec3(c,${fro + 2}.)))-.5)*.5;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.x*=1.+.9*n;
float r=${storlek.toFixed(2)}*(.5+h3(vec3(c,${fro + 3}.))),m=1.-smoothstep(r-.035,r,length(d)+.016*sin(atan(d.y,d.x)*3.+n*9.)+.02*sin(atan(d.y,d.x)*2.+n*5.));
vec3 k=n<.24?${glsl('#5f97cf')}:n<.44?${glsl('#ffcf52')}:n<.6?${glsl('#ff9fb8')}:n<.76?${glsl('#7fcfae')}:${glsl('#8d94a8')};f=mix(f,k,m*step(.56,h3(vec3(c,${fro + 4}.)))*.62);}`;
/** Snön på mattan mellan bollhavet och bergen, och skärmattan under arket. */
const SNON = { z0: -196, z1: FLAKT.z + 0.4 }, MATTA = { z0: -216, m: -222.7, b: 11, d: 6.7 };
export const golvfarg = malatMaterial('kontorsgolv', `
vec2 p=vRum;float x=p.x,z=p.y;vec3 f;
if(z>${DORR.z.toFixed(1)}){
  // Trottoaren. Längre bak, som bara syns i scenen dit, börjar gatan.
  f=z<10.4?plattor(p):stadsmark(p);
}else if(z>${GLASDORR.z.toFixed(1)}){
  // Receptionen: ljus terrazzo med prickar i alla färger. Den är gjuten i breda fält i bleka färger som böljar inåt rummet, med en tunn list av mässing emellan.
  f=mix(${glsl('#e8e4dc')},${glsl('#f4efe6')},n3(vec3(p*.3,4.)));
  float vag=(x+sin(z*.17)*2.1+sin(z*.071+1.)*2.6)/5.6+20.5,falt=mod(floor(vag),4.),lp=(.5-abs(fract(vag)-.5))*5.6;
  f*=falt<.5?${glsl('#f6dcd2')}:falt<1.5?vec3(1.):falt<2.5?${glsl('#d6e9de')}:${glsl('#f7ecd2')};
  ${flisor(1.35, 0.26, 2)}${flisor(2.9, 0.22, 11)}
  f=mix(f,${glsl('#c9a873')},(1.-smoothstep(.035,.06,lp))*.9);
}else if(z>${(HALLEN.z0 - 1).toFixed(1)}){
  // Kontorslandskapet: en blå matta i stora mjuka vågor, med en ljusare väg som slingrar sig framåt. Där pappret ska vikas är den slut, så att arket syns tydligt.
  float v=abs(x-sin(z*.115)*2.6),v1=n3(vec3(x*.13,2.,z*.13)),v2=n3(vec3(x*.3+4.,5.,z*.3));
  f=mix(${glsl('#6d93b9')},${glsl('#82a7c9')},smoothstep(.47,.52,v1));f=mix(f,${glsl('#5f84aa')},smoothstep(.62,.66,v2)*.75);
  float k=v-2.35-(v2-.5)*.9,stig=(1.-smoothstep(-.03,.05,k))*step(${(FLAKT.z - 1).toFixed(1)},z);f=mix(f,${glsl('#b4cee2')},stig);
  float som=(1.-smoothstep(.035,.06,abs(k+.22)))*step(.4,fract(z*.9))*step(${(MATTA.z0 + 0.3).toFixed(1)},z);f=mix(f,${glsl('#ffe07a')},som);
  float lugg=n3(vec3(p*9.,3.));f*=.95+.1*lugg;
  // Små prickar i mattan, som konfetti.
  vec2 q=p*.8,c=floor(q);float n=h3(vec3(c,31.));vec2 d=fract(q)-.5-(vec2(h3(vec3(c,32.)),h3(vec3(c,33.)))-.5)*.6;f=mix(f,mix(${glsl('#ffe07a')},${glsl('#dbe8f2')},step(.5,n)),(1.-smoothstep(.075,.1,length(d)))*step(.72,h3(vec3(c,34.)))*(1.-stig));
  // Snörummet: fläkten blåser snö över mattan. Den ligger tjockast längs väggarna och vid bergen, i långa drag åt det håll det blåser, och är tunn på vägen.
  float sn=smoothstep(${(SNON.z1 - 0.4).toFixed(1)},${(SNON.z1 + 0.9).toFixed(1)},z)*(1.-smoothstep(${(SNON.z0 - 3.5).toFixed(1)},${(SNON.z0 + 0.5).toFixed(1)},z));
  if(sn>0.){float drag=n3(vec3(x*.95+sin(z*.5)*.35,8.,z*.17)),korn=n3(vec3(p*2.6,12.)),kant=smoothstep(4.5,13.5,abs(x)),fot=1.-smoothstep(.4,4.2,z-(${SNON.z1.toFixed(1)}));
    float t=drag*.62+korn*.2+kant*.34+fot*.36-stig*.2;
    f=mix(f,${glsl('#a9c4de')},smoothstep(.5,.56,t)*sn*.75);f=mix(f,${glsl('#d3e2f0')},smoothstep(.62,.66,t)*sn);f=mix(f,${glsl('#f6f9fd')},smoothstep(.76,.8,t)*sn);
    vec2 fl=p*4.5;f=mix(f,vec3(1.),step(.86,h3(vec3(floor(fl),21.)))*(1.-smoothstep(.16,.24,length(fract(fl)-.5)))*smoothstep(.4,.6,t)*sn*.8);}
  // Där pappret ska vikas ligger en skärmatta: grön, med rutnät och en linjal längs kanten.
  vec2 mq=vec2(x,z-(${MATTA.m.toFixed(2)})),mh=vec2(${MATTA.b.toFixed(2)},${MATTA.d.toFixed(2)}),md=abs(mq)-mh+.9;float ma=length(max(md,0.))+min(max(md.x,md.y),0.)-.9;
  if(ma<.12){vec3 g=mix(${glsl('#5d9c8d')},${glsl('#6aa998')},smoothstep(.44,.56,n3(vec3(p*.28,17.))));g*=.97+.06*lugg;
    vec2 r1=abs(fract(mq+.5)-.5),r5=abs(fract(mq/5.+.5)-.5)*5.;float inne=1.-smoothstep(-1.02,-.98,ma),sn1=1.-smoothstep(.012,.035,min(r1.x,r1.y)),sn5=1.-smoothstep(.03,.055,min(r5.x,r5.y));
    float sned=1.-smoothstep(.03,.06,min(abs(mq.x-mq.y),abs(mq.x+mq.y))*.7071);
    g=mix(g,${glsl('#8cc4b2')},sn1*inne*.5);g=mix(g,${glsl('#d9ecd9')},max(sn5,sned)*inne*.62);
    g=mix(g,${glsl('#e8f3e2')},(1.-smoothstep(.03,.06,abs(ma+1.)))*.9);
    // Linjalens streck: långa för varje hel ruta och korta emellan.
    float langs=abs(mq.x)-mh.x>abs(mq.y)-mh.y?mq.y:mq.x,hel=1.-smoothstep(.02,.045,abs(fract(langs+.5)-.5)),fjarde=1.-smoothstep(.015,.035,abs(fract(langs*4.+.5)-.5)*.25);
    g=mix(g,${glsl('#e8f3e2')},max(hel*step(-1.,ma)*step(ma,-.52),fjarde*step(-1.,ma)*step(ma,-.78))*.85);
    f=mix(g,${glsl('#3f7568')},smoothstep(-.1,-.04,ma));f=mix(f,f*.72,smoothstep(.0,.04,ma));}
}else if(z>${(HISS.z + HISS.d).toFixed(1)}){
  // Ljusgården: stora ljusa stenar med mossa emellan.
  vec2 q=p*.36,c=floor(q),e=fract(q);float md=9.,md2=9.;vec2 id=c;
  for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=c+vec2(float(i),float(j));vec2 u=o+.5+(vec2(h3(vec3(o,41.)),h3(vec3(o,42.)))-.5)*.62;float d=length(q-u);if(d<md){md2=md;md=d;id=o;}else if(d<md2)md2=d;}
  float n=h3(vec3(id,43.));f=mix(${glsl('#dcd9d2')},${glsl('#f1eadb')},n);f=mix(f,${glsl('#cfd9e2')},step(.75,h3(vec3(id,44.)))*.7);
  float fog=1.-smoothstep(.05,.1,(md2-md)+.03*(n3(vec3(p*3.,1.))-.5));f=mix(f,mix(${glsl('#6fae5c')},${glsl('#93c96d')},n3(vec3(p*2.,2.))),fog);
}else{
  // Den sista korridoren: varma breda plankor, och en lång mattgång fram till dörren.
  float n0=floor(x/1.15),l=z+n0*3.7,m0=floor(l/6.2),n=h3(vec3(n0,m0,51.));
  f=mix(${glsl('#c58a55')},${glsl('#dba56c')},n);float adr=n3(vec3(x*7.+n*40.,3.,z*.55+n*9.));f=mix(f,${glsl('#b0743f')},smoothstep(.55,.75,adr)*.5);
  float s=min(abs(fract(x/1.15)-.5)*-1.15+.575,min(fract(l/6.2),1.-fract(l/6.2))*6.2);f=mix(f,${glsl('#7d4f30')},1.-smoothstep(.02,.055,s));
  // Mattans kant går i mjuka bågar, och i båda ändar är den rund.
  vec2 ke=vec2(abs(x)-2.66+.13*cos(z*1.85),max(${(SISTA.z + 3.4).toFixed(1)}-z,z+377.2))+2.1;float k=length(max(ke,0.))+min(max(ke.x,ke.y),0.)-2.1,g=1.-smoothstep(-.02,.03,k);
  vec3 r=mix(${glsl('#35649c')},${glsl('#3d72ae')},smoothstep(.4,.6,n3(vec3(p*.7,6.))));r=mix(r,${glsl('#ffd35c')},(1.-smoothstep(.1,.13,abs(k+.42)))+(1.-smoothstep(.03,.055,abs(k+.72))));
  vec2 u=vec2(x,mod(z,3.4)-1.7);float romb=abs(u.x)*.9+abs(u.y);r=mix(r,${glsl('#7fb0dd')},(1.-smoothstep(.06,.1,abs(romb-.95)))+(1.-smoothstep(.3,.34,romb)));
  // Racerbanan: mjukt linoleum mellan skärmarna, röda och vita kanter, och schackrutor vid start och mål.
  float b1=step(z,${(RACET.start - 0.3).toFixed(1)})*step(${(RACET.mal + 0.9).toFixed(1)},z);
  f=mix(f,r*(.94+.12*n3(vec3(p*10.,3.))),g*(1.-b1));
  if(b1>.5&&abs(x)<6.){f=mix(${glsl('#a3bfd3')},${glsl('#b6cfdf')},smoothstep(.4,.62,n3(vec3(p*vec2(.35,.16),7.))));f*=.96+.08*n3(vec3(p*7.,2.));float a=abs(x);
    f=mix(f,mix(${glsl('#e2574f')},${glsl('#fff6e2')},step(.5,fract(z/2.4))),smoothstep(5.18,5.22,a));f=mix(f,${glsl('#fff6e2')},(1.-smoothstep(.05,.08,abs(a-5.05))));
    float ruta=mod(floor(x/.6)+floor(z/.6),2.);if(z>${(RACET.start - 2.4).toFixed(1)}||(z<${(RACET.mal + 2.6).toFixed(1)}))f=mix(${glsl('#3a3540')},${glsl('#fffdf6')},ruta);}
}
diffuseColor.rgb=f;
// Solen genom fönstren på vänster sida: fönstrens egen form, dragen snett över golvet, med skuggor av löv som rör sig.
{float h=(x+${HALV.toFixed(1)})/1.5,zw=z+h*.62,b=fract((zw+.5)/${BAGE.toFixed(1)});
float i=smoothstep(.45,.75,h)*(1.-smoothstep(6.1,6.5,h));i*=smoothstep(.085,.105,b)*(1.-smoothstep(.895,.915,b));i*=smoothstep(.012,.026,abs(b-.5));i*=smoothstep(.06,.13,abs(h-4.35));
float s=0.;${FONSTER.map(([a, b]) => `s+=step(${b.toFixed(1)},zw)*step(zw,${a.toFixed(1)});`).join('')}
float lov=smoothstep(.5,.62,n3(vec3(p.x*.55+sin(tid*.5+z)*.12,tid*.12,p.y*.55))*.6+n3(vec3(p*1.5+tid*.08,9.))*.4);
diffuseColor.rgb*=1.+i*min(s,1.)*sol*(1.-lov*.72)*vec3(.34,.27,.1);
diffuseColor.rgb*=mix(vec3(1.),vec3(.9,.93,1.02),(1.-i*min(s,1.))*step(z,${DORR.z.toFixed(1)})*.6);}`, { huvud: 'uniform float sol;\n' + STADSMARK, uniformer: { sol: dagen.sol } });

/** Tapeten i den sista korridoren. `vQ` är platsen på väggen, så samma mönster går runt hörnet. */
/** Målningskoden för tapeten, så att en vägg med titthål kan få samma. */
export const TAPETKOD = `
{vec2 t=vec2(abs(vQ.x)>abs(vQ.z)?vQ.x:vQ.z,vQ.y);float b=t.x/1.7,n=floor(b),u=fract(b)-.5,jamn=mod(n,2.);
vec3 f=mix(${glsl('#ecd9bd')},${glsl('#dfc6a6')},jamn);f=mix(f,${glsl('#c9a97f')},1.-smoothstep(.012,.03,.5-abs(u)));
vec2 q=vec2(u*1.7,fract(t.y/1.9+n*.25)*1.9-.95);
if(jamn>.5){float d=length(q*vec2(.92,1.05)+vec2(0.,.12))-.17;d=min(d,length(q-vec2(-.25,.03))-.072);d=min(d,length(q-vec2(-.095,.17))-.08);d=min(d,length(q-vec2(.095,.17))-.08);d=min(d,length(q-vec2(.25,.03))-.072);f=mix(f,${glsl('#cba982')},1.-smoothstep(-.01,.015,d));}
else{vec2 r=mat2(.82,.57,-.57,.82)*q;float d=max(abs(r.x)-.2,abs(r.y)-.05);for(int i=0;i<4;i++){vec2 k=vec2(i<2?-.21:.21,mod(float(i),2.)<.5?-.065:.065);d=min(d,length(r-k)-.082);}f=mix(f,${glsl('#d8bf98')},1.-smoothstep(-.01,.015,d));}
diffuseColor.rgb=f;}`;
export const tapet = malatMaterial('kontorstapet', TAPETKOD);

/** Staden utanför fönstren. Husen ligger på riktiga avstånd bakom rutan, så att de glider förbi olika fort. Långt bort tonar den ut i diset, annars slutar den med en rak kant när kameran är högt upp i rören. Himlen ovanför taken tonar ut uppåt av samma skäl. */
const stad = () => new THREE.ShaderMaterial({
  uniforms: { tid: tiden, kvall: dagen.kvall, df: dimma.farg, dn: dimma.nara, dl: dimma.langt }, side: THREE.DoubleSide, transparent: true,
  vertexShader: 'varying vec3 vV;void main(){vV=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vV,1.);}',
  fragmentShader: `${BRUS}uniform vec3 df;uniform float tid,kvall,dn,dl;varying vec3 vV;
vec3 bakom(float d){vec3 s=vV-cameraPosition;float t=(sign(vV.x)*(19.+d)-cameraPosition.x)/(abs(s.x)<.01?.01:s.x);return cameraPosition+s*t;}
void main(){vec3 s=normalize(vV-cameraPosition);float hus=0.;
vec3 upp=mix(${glsl('#7fbdea')},${glsl('#4b4c8f')},kvall),ner=mix(${glsl('#dcecf4')},${glsl('#ffb27a')},kvall),f=mix(ner,upp,smoothstep(-.12,.42,s.y));
vec3 m=bakom(90.);float moln=smoothstep(.52,.6,n3(vec3(m.z*.05+tid*.02,m.y*.12,3.))*.65+n3(vec3(m.z*.16+tid*.03,m.y*.3,1.))*.35);f=mix(f,mix(vec3(1.),${glsl('#ffd2b0')},kvall),moln*.8);
for(int i=0;i<2;i++){float d=i==0?46.:17.;vec3 q=bakom(d);float bred=i==0?7.5:6.2,n0=floor(q.z/bred),n=h3(vec3(n0,float(i),7.)),hojd=(i==0?5.5:1.5)+n*(i==0?7.:4.5),u=fract(q.z/bred);
float tak=hojd+(n>.55?(1.-abs(u-.5)*2.)*1.9:0.)+.12*sin(q.z*1.7);
if(q.y<tak&&u>.03&&u<.97){vec3 k=n<.25?${glsl('#e9b28d')}:n<.5?${glsl('#f1d9a8')}:n<.75?${glsl('#b8cfdf')}:${glsl('#dfa0a0')};if(q.y>hojd)k=mix(k,${glsl('#a85f4e')},.75);
vec2 v=vec2(u*bred,q.y);vec2 c=floor(v/vec2(1.5,1.7)),e=abs(fract(v/vec2(1.5,1.7))-.5);float ruta=step(e.x,.24)*step(e.y,.3)*step(q.y,hojd-.6);
k=mix(k,mix(${glsl('#7ba6c4')},h3(vec3(c,n*9.))>.42?${glsl('#ffe28a')}:${glsl('#5a5f8f')},kvall),ruta);
k*=mix(vec3(1.),vec3(.62,.52,.78),kvall);k=mix(k,ner,i==0?.55:.22);if(u<.05||u>.95||abs(q.y-tak)<.12)k*=.72;f=k;hus=1.;}}
// Samma dis som på väggarna, lite längre bort. Annars står husen skarpa kvar när väggen omkring dem redan har bleknat.
vec3 ruta0=bakom(0.);float borta=distance(ruta0,cameraPosition);f=mix(f,df,smoothstep(dn*1.1,dl*1.3,borta)*.9);
gl_FragColor=vec4(f,(1.-smoothstep(65.,140.,borta))*(1.-mix(smoothstep(9.5,16.5,ruta0.y),smoothstep(16.,18.,ruta0.y),hus)));
#include <colorspace_fragment>
}`,
});

/** Väggen på en sida av rummet, i bågar om åtta meter. Den vänstra har fönster från golvet nästan till taket. */
function sidovagg(pensel: Pensel, sida: 1 | -1, z0: number, z1: number, h: number, farg: { vagg?: string; panel: string; list: string }, fonster: boolean) {
  const x = sida * (HALV + 0.36);
  for (let z = z0; z > z1 + 0.05; z -= BAGE / 2) {
    const l = Math.min(BAGE / 2, z - z1), m = z - l / 2;
    if (!fonster) pensel.smatt(m, ...(farg.vagg ? [pa(brada(0.7, h, l + 0.02, farg.vagg), x, h / 2, m)] : []), pa(brada(0.76, 1.9, l + 0.02, farg.panel), x, 0.95, m));
    pensel.stort(m, pa(kloss(0.92, 0.5, l + 0.04, farg.list, 0.06), x, 0.25, m));
    if (!fonster) pensel.stort(m, pa(kloss(0.86, 0.16, l + 0.04, farg.list, 0.05), x, 1.95, m));
  }
}
/** Fönstren i en båge: vita karmar med en stolpe i mitten och en tvärslå. */
function fonstren(pensel: Pensel, sida: 1 | -1, fran: number, till: number) {
  const x = sida * (HALV + 0.3), H = 9.4, n = Math.round((fran - till) / BAGE);
  for (let i = 0; i < n; i++) {
    const m = fran - (i + 0.5) * BAGE;
    pensel.stort(m,
      pa(kloss(0.62, H, 1.3, '#dfe8ef', 0.12), x, H / 2, m + BAGE / 2), pa(kloss(0.7, 0.62, BAGE - 1.2, '#eef3f6', 0.1), x, 0.31, m), pa(kloss(0.62, H - 9 + 2.6, BAGE - 1.2, '#dfe8ef', 0.1), x, H - 0.9, m),
      ...[-1, 1].map((s) => pa(kloss(0.3, 7, 0.24, K.vit, 0.08), x, 4.1, m + s * (BAGE / 2 - 0.76))), pa(kloss(0.26, 7, 0.22, K.vit, 0.08), x, 4.1, m), pa(kloss(0.24, 0.2, BAGE - 1.5, K.vit, 0.06), x, 5, m), pa(kloss(0.3, 0.24, BAGE - 1.5, K.vit, 0.06), x, 7.35, m),
    );
    if (i === n - 1) pensel.stort(m, pa(kloss(0.62, H, 1.3, '#dfe8ef', 0.12), x, H / 2, m - BAGE / 2));
  }
}

export function rummet(vy: Varldsvy, b: Bana, pensel: Pensel) {
  // Golven, ett per stycke mark. Kanterna mot dammen, bollhavet och ljusgården är runda och tjocka.
  for (const q of b.block) if (q.typ === 'mark') {
    // Den sista korridoren är två stycken i reglerna, för skålarnas skull, men ett enda golv i bild.
    const borjar = q.z + q.d / 2;
    if (borjar < YLPLATS.kant + 0.01 && borjar > BLACK.z0) continue;
    // Från bläcket till tangentbordet, och därifrån till den sista dörren, är det också ett enda golv.
    if (borjar < BLACK.z1 - 0.01 && Math.abs(borjar - GROPEN.z1) > 0.01) continue;
    const ute = q.z + q.d / 2 > 5, z0 = q.z + q.d / 2 + (ute ? 12 : 0), z1 = Math.abs(q.z - q.d / 2 - YLPLATS.kant) < 0.01 ? BLACK.z0 : borjar < GROPEN.z1 + 0.01 ? SISTA.z - 6 : borjar < BLACK.z1 + 0.01 ? GROPEN.z0 : q.z - q.d / 2, bredd = ute ? 64 : HALV * 2 + 1.5, g = lada(bredd, 1.4, z0 - z1, '#e8e4dc', 0.12), grupp = new THREE.Group(), m = new THREE.Mesh(g, golvfarg);
    m.receiveShadow = true;
    grupp.add(m, markkontur(g, 0.05));
    grupp.position.set(0, -0.7, (z0 + z1) / 2);
    vy.rot.add(grupp);
    vy.bitar.push({ g: grupp, z: (z0 + z1) / 2, d: z0 - z1 });
  }
  const dag = { vagg: '#d6e2ec', panel: '#a9c3da', list: '#fffaf0' }, varm = { panel: '#8fa9c4', list: '#fffaf0' };
  // Vänster: fönster nästan hela vägen. Höger: väggar att hänga saker på.
  // Sista bågen före hissen är ett eget stycke. Annars hamnar den i samma bit som våningen bakom hissen, som är gömd tills de är där uppe, och då är det ett hål i hörnet.
  const horn: THREE.BufferGeometry[] = [], fonster: Pensel = { ...pensel, stort: (z, ...g) => void (z < HISS.z + HISS.d + 4 ? horn.push(...g) : pensel.stort(z, ...g)) };
  FONSTER.forEach(([a, t]) => fonstren(fonster, -1, a, t));
  sidovagg(pensel, -1, DORR.z - 0.3, FONSTER[0][0] + 0.65, 9.4, dag, false);
  sidovagg(pensel, -1, FONSTER[0][1] - 0.6, FONSTER[1][0] + 0.6, 9.4, dag, false);
  sidovagg(pensel, -1, FONSTER[1][1] - 0.6, FONSTER[2][0] + 0.6, 9.4, dag, false);
  sidovagg(pensel, 1, DORR.z - 0.3, FLAKT.z - 0.5, 9.4, dag, false);
  fonstren(fonster, 1, -215.5, -365.5);
  skarm(vy, -363.5, 9, horn);
  for (const s of [-1, 1] as const) sidovagg(pensel, s, HISS.z - HISS.d, SISTA.z - 0.5, 19, varm, false);
  // Den sista korridoren har tapet: breda ränder, och små tassar och ben i varannan.
  for (const s of [-1, 1]) {
    const z0 = HISS.z - HISS.d, z1 = SISTA.z, g = new THREE.Mesh(farga(new THREE.PlaneGeometry(z0 - z1, 19).rotateY((-s * P) / 2), '#e7d3b8'), tapet);
    g.receiveShadow = true;
    g.position.set(s * (HALV - 0.01), 9.5, (z0 + z1) / 2);
    vy.rot.add(g);
    vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 });
  }
  const utsikt = stad();
  // Den når förbi hörnet vid hissen, för genom den sista rutan ser man snett bakåt.
  for (const [s, z0, z1] of [[-1, -13, -380], [1, -214, -380]] as const) {
    // I hörnet vid hissen ligger en bit precis utanför rutan. Annars sticker trädgården bakom hissen fram framför husen. Husen räknas ut från samma plan, så skarven syns inte.
    const horna = new THREE.PlaneGeometry(10, 26).rotateY(P / 2).translate(-s * 4.05, 0, -361.3 - (z0 + z1) / 2);
    const g = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(z0 - z1, 26).rotateY(P / 2), horna]), utsikt);
    // Före allt annat som är genomskinligt, så att rören och glaset hamnar framför.
    g.renderOrder = -1;
    vy.rot.add(g);
    g.position.set(s * 19, 5, (z0 + z1) / 2);
    vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 });
  }
}
