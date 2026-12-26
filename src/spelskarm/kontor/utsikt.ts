import * as THREE from 'three';
import { boll, brada, BRUS, cyl, farga, glsl, ihop, lada, pa, piller, ring, ror, slump, svarv, tathet, tiden } from '../former';
import { VEMFARG } from '../ringar';
import { klam, mjuk } from './del';
import { KUPOL } from '../ubat';
import { P, type G } from './form';
import { fabriksform, PIPAN, ubatsform } from './riktiga';

/**
 * Utsikten från glashissen: hela resan i kvällsljus. Närmast trädgården med huset, sedan åkern, skogen, havet, fabriken, fjället och till sist månen som går upp.
 * Allt ligger på riktiga avstånd, så att det skiftar som ett riktigt landskap när man åker uppåt. En rad med ljus tänds längs vägen, och varje plats vaknar när ljusen når dit.
 * Måtten: x åt höger, d bort från hissen och y uppåt.
 */
const { sin, cos, max, min, hypot, exp } = Math;
/** Där land möter hav: x för varje avstånd. */
const kust = (d: number) => 40 + 20 * sin(d * 0.03 - 2.6) + max(0, 165 - d) * 1.5;
const bula = (x: number, d: number, x0: number, d0: number, rx: number, rd: number, h: number) => h * exp(-(((x - x0) / rx) ** 2 + ((d - d0) / rd) ** 2));
const TOPPAR: [x: number, d: number, h: number, r: number][] = [[-48, 348, 92, 80], [-128, 376, 108, 98], [-206, 356, 84, 92], [22, 392, 62, 66], [-276, 390, 100, 104], [-88, 322, 46, 52]];
/** Godisfabriken: var den står och hur stor den är. */
const FABRIK = { x: -6, d: 250, s: 1 } as const;
/** Marken i landskapet. */
function marken(x: number, d: number) {
  // Gräset går fram till hissen på båda sidor om den.
  if (d < 0) return 0.06 - 1.3 * (1 - mjuk(Math.abs(x), 4.8, 5.3));
  let y = (0.7 * sin(x * 0.07 + d * 0.05) + 0.5 * sin(d * 0.11 - x * 0.03)) * mjuk(d, 10, 60);
  y += bula(x, d, 16, 114, 50, 32, 7.5) + bula(x, d, -86, 174, 54, 42, 21) + 11 * (1 - mjuk(hypot((x - FABRIK.x) / 1.45, d - FABRIK.d), 17, 40)) + bula(x, d, 128, 118, 60, 40, 11) + bula(x, d, -110, 80, 50, 40, 9);
  for (const [px, pd, h, r] of TOPPAR) {
    const dx = x - px, dd = (d - pd) * 1.1, q = hypot(dx, dd) / r;
    if (q < 1) y += h * (1 - q) ** 1.3 * (1 + 0.13 * sin(Math.atan2(dd, dx) * 6 + px) * min(1, q * 3));
  }
  const land = 1 - mjuk(x - kust(d), -12, 6);
  return -4 + (y + 4.6) * land;
}
/** Vägen de har gått, från dörren därhemma till fjällets topp. */
const VAG: [x: number, d: number][] = [[-13, 41], [-6, 36], [3, 40], [9, 54], [6, 70], [10, 86], [22, 98], [24, 112], [10, 126], [-14, 134], [-40, 146], [-60, 160], [-58, 178], [-36, 190], [-8, 197], [16, 203], [24, 214], [14, 226], [-2, 224], [-22, 232], [-36, 250], [-22, 268], [-44, 284], [-24, 298], [-52, 310], [-34, 321], [-54, 331], [-48, 340]];
/** Åt vilket håll månen går upp. */
const MANX = 0.2;
const SOL = new THREE.Vector3(-0.88, 0.42, -0.16).normalize();

const LJUS = `uniform vec3 sol;uniform float kvall,tid;
vec3 disfarg(vec3 s){float v=smoothstep(-.55,.5,s.x);return mix(mix(${glsl('#ffcf9e')},${glsl('#d9a6c8')},v),mix(${glsl('#f29a86')},${glsl('#7f6bb0')},v),kvall);}
vec3 malaljus(vec3 f,vec3 n,vec3 p,float brus){float l=dot(n,sol)+(n3(p*brus)-.5)*.34;float t=smoothstep(-.04,.06,l)*.62+smoothstep(.4,.5,l)*.38;
vec3 skugga=f*mix(vec3(.66,.60,.80),vec3(.47,.44,.72),kvall),ljus=f*mix(vec3(1.13,1.02,.84),vec3(1.02,.82,.80),kvall);return mix(skugga,ljus,t);}
vec3 luften(vec3 f,vec3 s,float a,float vaken){float h=1.-exp(-max(0.,a-26.)*.0031);h=mix(min(1.,h*.75+.5),h,vaken);return mix(f,disfarg(s),h);}`;
const HUVUD = 'varying vec3 vV,vN,vL;varying vec3 vF;varying float vLy;';
const uni = { sol: { value: SOL }, kvall: { value: 0 }, tid: tiden };
/** Himlens egna värden: hur stor månen är, och hur långt morgonen har kommit. */
export interface Himlen { sol: { value: THREE.Vector3 }; kvall: { value: number }; tid: { value: number }; stor?: { value: number }; gry?: { value: number } }

/** En plats i landskapet: allt som står där i en enda form, med lampor och fönster som tänds när platsen vaknar. */
/** `dis` är hur mycket av diset som når dit: det som står längst bort får lite mindre, så att det syns när det har vaknat. */
function plats(stilla: G[], lampor: G[], dis = 1): { g: THREE.Group; vaken: { value: number } } {
  const vaken = { value: 0 }, lite = { value: dis }, matt = (g: G, v: number) => g.setAttribute('lyser', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
  const alla = [...stilla.map((g) => matt(g, 0)), ...lampor.map((g) => matt(g, 1))].map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'lyser'].includes(n)) q.deleteAttribute(n); return q; }), form = ihop(alla);
  // Långt bort, i öknen och djungeln, sitter ljuset högst upp gömt i toppen tills platsen vaknar och kliver då upp. Annars svävar det som en mörk fläck framför månen.
  const kliver = 'uniform float vaken,lite;vec3 klivet(vec3 q,float l){q.y-=(1.-smoothstep(.05,.9,vaken))*l*step(lite,.9)*smoothstep(40.,47.,q.y)*12.;return q;}';
  const m = new THREE.Mesh(form, new THREE.ShaderMaterial({
    uniforms: { ...uni, vaken, lite },
    vertexShader: `attribute vec3 color;attribute float lyser;${kliver}${HUVUD}void main(){vec4 p=modelMatrix*vec4(klivet(position,lyser),1.);vV=p.xyz;vL=position;vN=normalize(mat3(modelMatrix)*normal);vF=color;vLy=lyser;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${BRUS}${LJUS}uniform float vaken,lite;${HUVUD}
void main(){vec3 s=vV-cameraPosition;float a=length(s);s/=a;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
vec3 f=malaljus(vF*(.93+.14*n3(vL*1.7)),n,vL,.9);f=luften(f,s,a*mix(1.,lite,vaken),vaken);
if(vLy>.5){vec3 g=vF*(1.05+.05*sin(tid*2.+vL.x));f=mix(f*.7,mix(g,disfarg(s),.12),vaken);}
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  // Konturen är lika tjock på skärmen hur långt bort något än står, och löses upp i diset.
  const linje = new THREE.Mesh(form, new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { ...uni, vaken, lite },
    vertexShader: `attribute float lyser;${kliver}varying vec3 vV;void main(){vec4 p=modelMatrix*vec4(klivet(position,lyser),1.);float a=distance(p.xyz,cameraPosition);p.xyz+=normalize(mat3(modelMatrix)*normal)*min(.16,a*.0021)*(1.-lyser*.6);vV=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${BRUS}${LJUS}uniform float vaken,lite;varying vec3 vV;void main(){vec3 s=vV-cameraPosition;float a=length(s);gl_FragColor=vec4(luften(${glsl('#2b2138')},s/a,a*mix(1.,lite,vaken),vaken),1.);
#include <colorspace_fragment>
}`,
  }));
  const g = new THREE.Group();
  g.add(m, linje);
  g.traverse((o) => (o.frustumCulled = false));
  return { g, vaken };
}
const sta = (x: number, d: number, ...g: G[]): G[] => { const y = marken(x, d); return g.map((q) => pa(q, x, y - 0.15, -d)); };
const trad = (r: number, h: number, fro: number, f: string[], n = 12): G => ihop([pa(cyl(r * 0.13, r * 0.2, h, '#7a5a4e', 7), 0, h / 2, 0), ...[[0, 0, 0, 1], [0.6, -0.15, 0.25, 0.66], [-0.6, -0.1, 0.1, 0.7], [0.1, 0.45, -0.1, 0.72], [-0.1, -0.1, 0.55, 0.62]].map(([x, y, z, q], i) => pa(boll(r * q, f[(i + fro) % f.length], n), x * r, h + r * 0.55 + y * r, z * r))]);
const gran = (h: number, f: string): G => ihop([0, 1, 2].map((i) => pa(farga(new THREE.ConeGeometry(h * (0.3 - i * 0.07), h * 0.46, 9), i ? f : '#3d5f72'), 0, h * (0.28 + i * 0.25), 0)));
const tak = (b: number, h: number, d: number, f: string): G => farga(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, bevelSegments: 2 }).translate(0, 0, -d / 2), f);
const blomman = (h: number, r: number, f: string): G => ihop([pa(cyl(0.09, 0.12, h, '#5f9a4e', 7), 0, h / 2, 0), ...[0, 1, 2, 3, 4, 5].map((i) => pa(boll(r * 0.5, f, 10), sin(i * 1.047) * r * 0.62, h + 0.1, cos(i * 1.047) * r * 0.62, [0, i * 1.047, 0.35], [1.05, 0.5, 1.05])), pa(boll(r * 0.42, '#ffc933', 12), 0, h + 0.2, 0, [0, 0, 0], [1, 0.75, 1]), ...[-1, 1].map((s) => pa(boll(0.42, '#6fae5c', 8), s * 0.42, h * 0.36, 0, [0, 0, s * 0.5], [1.2, 0.3, 0.6]))]);

function landskapet(): { land: THREE.Mesh; vaken: { value: number[] } } {
  // Rutnätet är tätare nära: varje rad är lika bred i bilden.
  const R = 150, K = 170, p = new Float32Array((R + 1) * (K + 1) * 3), nr = new Float32Array(p.length), index: number[] = [];
  for (let j = 0; j <= R; j++) for (let i = 0; i <= K; i++) {
    const d = -8.6 + 450 * (j / R) ** 1.7, x = (i / K - 0.5) * 2 * (34 + max(0, d) * 0.92), o = (j * (K + 1) + i) * 3, y = marken(x, d), e = 0.6 + d * 0.006;
    p.set([x, y, -d], o);
    const n = new THREE.Vector3(marken(x - e, d) - marken(x + e, d), 2 * e, marken(x, d + e) - marken(x, d - e)).normalize();
    nr.set([n.x, n.y, n.z], o);
    if (j < R && i < K) { const a = j * (K + 1) + i; index.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
  g.setIndex(index);
  const vaken = { value: [0, 0, 0, 0, 0, 0, 0] };
  const land = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...uni, vaken },
    vertexShader: 'varying vec3 vV,vN,vL;void main(){vec4 p=modelMatrix*vec4(position,1.);vV=p.xyz;vL=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `${BRUS}${LJUS}uniform float vaken[7];varying vec3 vV,vN,vL;
void main(){vec3 s=vV-cameraPosition;float a=length(s);s/=a;vec2 p=vec2(vL.x,-vL.z);float y=vL.y;vec3 n=normalize(vN);
float g=n3(vec3(p*.045,1.)),g2=n3(vec3(p*.16,4.)),fin=n3(vec3(p*.9,7.));
vec3 f=mix(${glsl('#7fb35e')},${glsl('#a9cd6e')},smoothstep(.42,.56,g));f=mix(f,${glsl('#6ba25c')},smoothstep(.6,.66,g2)*.7);
// Åkrarna: plöjda ränder som följer kullen, och en grön bit med vall.
vec2 e1=(p-vec2(17.,112.))/vec2(38.,25.);float a1=1.-smoothstep(.93,.97,length(e1)+.05*sin(atan(e1.y,e1.x)*4.));float r1=fract((p.y+.35*p.x+1.8*sin(p.x*.05))*.17);
vec3 aker=mix(${glsl('#e9b45c')},${glsl('#c98b45')},smoothstep(.44,.52,r1)*(1.-smoothstep(.92,1.,r1)));f=mix(f,aker,a1);
vec2 e2=(p-vec2(-34.,98.))/vec2(26.,17.);float a2=1.-smoothstep(.93,.97,length(e2)+.06*sin(atan(e2.y,e2.x)*3.+1.));float r2=fract((p.x-.3*p.y)*.2);f=mix(f,mix(${glsl('#c9d978')},${glsl('#8fbf62')},smoothstep(.45,.55,r2)),a2);
vec2 e3=(p-vec2(92.,112.))/vec2(34.,22.);float a3=1.-smoothstep(.93,.97,length(e3)+.05*sin(atan(e3.y,e3.x)*5.));f=mix(f,mix(${glsl('#f0c872')},${glsl('#dca452')},smoothstep(.45,.55,fract((p.x+p.y*.6)*.14))),a3);
// Skogsmarken, stranden och berget.
float sk=exp(-(pow((p.x+86.)/58.,2.)+pow((p.y-174.)/46.,2.)));f=mix(f,mix(${glsl('#4d7f74')},${glsl('#5d9486')},g2),smoothstep(.28,.5,sk));
float land=smoothstep(150.,190.,p.y)*step(-40.,p.x);f=mix(f,mix(${glsl('#f7dcae')},${glsl('#ffe9c4')},fin),land*(1.-smoothstep(1.4,2.5,y+g2)));
float berg=smoothstep(262.,290.,p.y)*smoothstep(13.,20.,y+g2*8.);f=mix(f,mix(${glsl('#8f8dbd')},${glsl('#a7a5d2')},smoothstep(.45,.55,g2)),berg);
float sno=smoothstep(262.,285.,p.y)*smoothstep(27.,30.,y+(g2-.5)*26.+(n.y-.7)*18.);f=mix(f,${glsl('#ffffff')},sno);
f*=.95+.1*fin;
float d=p.y,v=mix(vaken[0],vaken[1],smoothstep(66.,82.,d));v=mix(v,p.x<0.?mix(vaken[2],vaken[1],smoothstep(-30.,0.,p.x)):mix(vaken[1],vaken[3],smoothstep(20.,60.,p.x)),smoothstep(134.,152.,d));v=mix(v,vaken[4],smoothstep(200.,222.,d));v=mix(v,vaken[5],smoothstep(258.,280.,d));
f=malaljus(f,n,vL,.14);f=luften(f,s,a,v);
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  land.frustumCulled = false;
  return { land, vaken };
}

/** Himlen med solnedgången, molnen, stjärnorna, norrskenet över fjället och månen med en liten raket på. */
export function himlen(vaken: { value: number[] }, egna: Himlen = uni) {
  const mane = { value: new THREE.Vector2(MANX, -0.1) }, m = new THREE.Mesh(new THREE.SphereGeometry(2000, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { stor: { value: 1 }, gry: { value: 0 }, ...egna, mane, vaken },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}${LJUS}uniform vec2 mane;uniform float vaken[7],stor,gry;varying vec3 vP;
float hav(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(vec3(q,float(i)*7.3));q=q*2.03+1.7;a*=.5;}return s;}
void main(){vec3 s=normalize(vP);vec2 q=vec2(s.x,s.y)/max(.05,-s.z);float h=q.y,v=smoothstep(-.6,.6,q.x);
vec3 ner=disfarg(s),mitt=mix(mix(${glsl('#ffb48c')},${glsl('#b48fd0')},v),mix(${glsl('#c96f96')},${glsl('#5a4c9c')},v),kvall),topp=mix(${glsl('#7f86d6')},${glsl('#26245f')},kvall);
vec3 f=mix(ner,mitt,smoothstep(.0,.13,h));f=mix(f,topp,smoothstep(.1,.42,h));
// Solens sista glöd bakom fjället.
vec2 sq=q-vec2(-.33,.03-kvall*.05);float gl=exp(-dot(sq*vec2(1.,1.7),sq*vec2(1.,1.7))*13.);f+=vec3(.42,.2,.02)*gl*(1.-kvall*.45);
// Stjärnorna tänds uppifrån.
vec2 r=q*46.,c=floor(r);float n=h3(vec3(c,3.));vec2 e=fract(r)-.5-(vec2(h3(vec3(c,5.)),h3(vec3(c,6.)))-.5)*.6;float st=(1.-smoothstep(.03,.09+.07*h3(vec3(c,8.)),length(e)))*step(.78,n);f=mix(f,vec3(1.,.97,.88),st*smoothstep(.12,.3,h)*smoothstep(.55,1.,kvall)*(.75+.25*sin(tid*1.3+n*40.)));
// Norrskenet: gardiner som böljar över topparna.
float nx=q.x*2.6+.35*sin(q.x*5.+tid*.22)+.12*sin(q.x*13.-tid*.35),nb=.2+.045*sin(nx*2.1+tid*.17)+.02*sin(nx*5.3-tid*.3),nd=h-nb;float nr=smoothstep(0.,.018,nd)*exp(-max(0.,nd)*17.)*(.6+.4*n3(vec3(nx*9.,tid*.5,1.)))*smoothstep(.12,-.12,q.x)*smoothstep(-.75,-.45,q.x);
f=mix(f,mix(${glsl('#7dffc8')},${glsl('#a99bff')},smoothstep(.0,.13,nd)),nr*.85*vaken[5]);
// Månen: varm och stor, med kratrar, en ring av ljus och en liten raket som står kvar.
vec2 mq=(q-mane)/(.074*stor);float ml=length(mq);f+=vec3(.5,.42,.3)*exp(-max(0.,ml-1.)*1.5)*.55*vaken[6];
// Längst ner vid havet tonar den ut i kvällens dis. Annars är den avskuren rakt av när den går upp.
float disk=(1.-smoothstep(.985,1.01,ml))*smoothstep(.0,.062,h);vec3 mf=mix(${glsl('#fff1c4')},${glsl('#ffe08e')},smoothstep(.2,.95,length(mq-vec2(-.3,.3))));
float kr=0.;kr=max(kr,1.-smoothstep(.2,.23,length(mq-vec2(.3,.32))));kr=max(kr,1.-smoothstep(.13,.16,length(mq-vec2(-.4,.05))));kr=max(kr,1.-smoothstep(.17,.2,length(mq-vec2(.05,-.42))));kr=max(kr,1.-smoothstep(.08,.1,length(mq-vec2(.55,-.18))));kr=max(kr,1.-smoothstep(.07,.09,length(mq-vec2(-.18,.52))));
mf=mix(mf,${glsl('#e9c274')},kr*.75);mf=mix(mf,${glsl('#5b4a70')},smoothstep(.93,.97,ml)*.85);f=mix(f,mf,disk);
vec2 rq=mat2(.82,.57,-.57,.82)*(mq-vec2(-.62,.86));rq.y-=.2;float kropp=1.-smoothstep(.0,.02,length(vec2(rq.x*1.9,rq.y-clamp(rq.y,-.08,.1)))-.13),fena=step(abs(rq.x),.13-(rq.y+.2)*.6)*step(-.22,rq.y)*step(rq.y,-.02);
vec3 rf=mix(${glsl('#f4f4fa')},${glsl('#e63f52')},step(.12,rq.y));rf=mix(rf,${glsl('#7fc4ea')},1.-step(.045,length(rq-vec2(0.,.03))));f=mix(f,${glsl('#e63f52')},fena*vaken[6]);f=mix(f,rf,kropp*vaken[6]);
// Molnen: långa penseldrag som lyser underifrån.
float mo=hav(vec2(q.x*2.1+tid*.004,h*11.+.35*sin(q.x*3.)));float mk=smoothstep(.5,.6,mo)*smoothstep(.02,.07,h)*(1.-smoothstep(.2,.36,h));vec3 mof=mix(mix(${glsl('#ffe0b8')},${glsl('#ffb0a8')},v),mix(${glsl('#ff9f86')},${glsl('#8a72b8')},v),kvall);f=mix(f,mof,mk*.72*(1.-disk*.55));
if(gry>0.){vec3 m=mix(${glsl('#ffe9c2')},${glsl('#b9e6f4')},smoothstep(.0,.2,h));m=mix(m,${glsl('#6fbfe8')},smoothstep(.18,.6,h));m=mix(m,vec3(1.,.985,.95),mk*.8);f=mix(f,m,gry);}
f*=.985+.03*n3(vec3(q*90.,2.));
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -20;
  return { m, mane };
}
/** Havet: himlens färger i vattnet, skum längs stranden och en gata av ljus under månen. */
function havet(vaken: { value: number[] }, mane: { value: THREE.Vector2 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 1900).rotateX(-P / 2).translate(0, 0, -1080), new THREE.ShaderMaterial({
    uniforms: { ...uni, vaken, mane },
    vertexShader: 'varying vec3 vV,vL;void main(){vec4 p=modelMatrix*vec4(position,1.);vV=p.xyz;vL=position;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `${BRUS}${LJUS}uniform float vaken[7];uniform vec2 mane;varying vec3 vV,vL;
void main(){vec3 s=vV-cameraPosition;float a=length(s);s/=a;vec2 p=vec2(vL.x,-vL.z);
float kust=40.+20.*sin(p.y*.03-2.6)+max(0.,165.-p.y)*1.5,c=p.x-kust;
vec3 f=mix(${glsl('#6fc4c9')},${glsl('#4f8fc0')},smoothstep(0.,60.,c));f=mix(f,mix(${glsl('#c98fae')},${glsl('#6a5aa6')},kvall),smoothstep(180.,900.,a)*.8);
float v=n3(vec3(p.x*.05,p.y*.3/(1.+a*.004),tid*.35)),v2=n3(vec3(p.x*.11+3.,p.y*.7/(1.+a*.004),tid*.5));
f=mix(f,disfarg(s),smoothstep(.54,.6,v)*.42);f=mix(f,vec3(1.,.95,.85),smoothstep(.7,.75,v2)*.4);
float bryt=c-3.-2.2*sin(p.y*.21+tid*.5)-3.*(v-.5);if(p.y<420.)f=mix(f,vec3(1.,.98,.94),(smoothstep(1.6,.6,abs(bryt))*.9+smoothstep(1.1,.4,abs(bryt-7.))*.5)*step(-12.,c));
// Ljusgatan under månen.
float mx=(s.x/max(.05,-s.z)-mane.x),upp=smoothstep(-.02,.06,mane.y);float gata=(1.-smoothstep(.02,.075,abs(mx)+.03*(v2-.5)))*smoothstep(.46,.6,n3(vec3(p.x*.045,p.y*.42/(1.+a*.003),tid*.9)));f=mix(f,${glsl('#fff0c0')},gata*upp*.9);
f=luften(f,s,a*.55,vaken[3]);
// Skenet från månen lyser på vattnet genom diset, annars är det en rak kant mellan himlens glans och havet.
f+=vec3(.5,.42,.3)*exp(-max(0.,length(vec2(mx,mane.y))/.074-1.)*1.5)*.55*vaken[6];f=mix(f,${glsl('#ffe9b4')},gata*upp*.6*vaken[6]*smoothstep(200.,520.,a));
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  return m;
}

export interface Utsikt { g: THREE.Group; /** Hur vaken varje plats är, och hur långt kvällen, månen och ljusen längs vägen har kommit. */ rita(t: number, dt: number, l: { vaken: number[]; kvall: number; mane: number; ljus: number; vag: number; /** Färgen på den hund som skickade iväg vågen av ljus. */ vagfarg: THREE.Color; upp: number; /** Falskt nerifrån ljusgården, där bara trädgården syns. */ hela: boolean }): void }

export function utsikten(): Utsikt {
  const g = new THREE.Group(), { land, vaken } = landskapet(), himmel = himlen(vaken), hav = havet(vaken, himmel.mane);
  hav.position.y = 0;
  g.add(himmel.m, land, hav);
  const LOV = ['#7fae52', '#93bf5e', '#6d9f54', '#a8c968'], bl = [VEMFARG.skall, VEMFARG.klibb];
  // 0. Trädgården, med huset där resan började.
  const hus: G[] = [pa(lada(9, 5.4, 6.4, '#fff1da', 0.3), 0, 2.7, 0), pa(tak(11, 4.2, 7.6, '#d9534a'), 0, 5.3, 0), pa(lada(1.3, 3.4, 1.3, '#e8d3bd', 0.12), 2.6, 9, -1), pa(lada(2.1, 3.5, 0.3, '#3f9a7a', 0.12), 0, 1.75, 3.3), pa(ring(1.12, 0.2, '#fffaf0', P, [6, 18]), 0, 3.4, 3.3), pa(lada(3.4, 0.4, 1.6, '#d8c8b4', 0.1), 0, 0.2, 4)], fonster = (x: number, y: number, z: number, b = 1.5, h = 1.6): G[] => [pa(lada(b + 0.36, h + 0.36, 0.2, '#fffaf0', 0.08), x, y, z)];
  const staket: G[] = [];
  for (let i = 0; i < 26; i++) if (Math.abs(i - 12.5) > 1.6) staket.push(...sta(-26 + i * 0.95, 38.5 - 0.02 * (i - 12) ** 2, pa(lada(0.5, 1.5, 0.16, '#fffaf0', 0.1), 0, 0.75, 0)));
  const nara: G[] = [];
  for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, x = s * (6.5 + Math.floor(i / 2) * 3.6 + slump(i, 1)), d = 8.5 + slump(i, 2) * 5; nara.push(...sta(x, d, pa(boll(2.1 + slump(i, 3) * 0.9, LOV[i % 4], 11), 0, 1.1, 0, [0, i, 0], [1.25, 0.95, 1]))); }
  for (const [i, [x, d, h]] of ([[-4.4, 4.6, 2.6], [-2.2, 7, 3.4], [3.4, 5, 3], [5.4, 8.2, 2.3], [1.2, 10, 2.5], [-6.6, 8.8, 3.2], [9.4, 5.6, 3.6], [-10, 5, 2.8], [12.5, 8, 3], [-14, 7.4, 3.5]] as const).entries()) nara.push(...sta(x, d, blomman(h, 1.05 + slump(i, 5) * 0.3, bl[i % 2])));
  const trdg = plats([...sta(-14, 47, ...hus, ...fonster(-2.9, 2.9, 3.25), ...fonster(2.9, 2.9, 3.25), ...fonster(0, 7, 3.9, 1.2, 1.2)), ...staket, ...nara,
    ...([[-27, 22, 4.4, 7], [23, 24, 4, 6.4], [30, 38, 4.8, 8], [-33, 44, 5.2, 8.6], [15, 58, 4, 7], [-4, 64, 3.6, 6.4], [38, 60, 5, 8], [-40, 66, 5, 8], [-22, 62, 4.2, 7], [54, 46, 5.4, 9], [-52, 36, 5.6, 9.4]] as const).flatMap(([x, d, r, h], i) => sta(x, d, trad(r, h, i, i % 5 === 1 ? ['#f7b9cf', '#ffd0de', '#f3a5c2'] : LOV))),
    ...([[-20, 34], [-8.5, 38], [18, 34], [8, 27], [-24, 30], [22, 46]] as const).flatMap(([x, d], i) => sta(x, d, blomman(2.6 + slump(i, 6), 1.2, bl[i % 2]))),
  ], [...sta(-14, 47, ...[-2.9, 2.9].map((x) => pa(lada(1.5, 1.6, 0.26, '#ffdf8a', 0.06), x, 2.9, 3.34)), pa(lada(1.2, 1.2, 0.26, '#ffdf8a', 0.06), 0, 7, 3.98), pa(cyl(0.42, 0.42, 0.2, '#ffdf8a', 16), 0, 2.6, 3.42, [P / 2, 0, 0]))]);
  // 1. Åkern: ladan, silon, halmen, jättepumpan och fåren.
  const pumpa = ihop([...Array.from({ length: 9 }, (_, i) => pa(boll(1, i % 2 ? '#ff9a3c' : '#f28529', 12), sin(i * 0.698) * 1.9, 2.5, cos(i * 0.698) * 1.9, [0, i * 0.698, 0], [1.5, 2.5, 2.1])), pa(cyl(0.3, 0.46, 1.3, '#6a8f4a', 8), 0.1, 5.3, 0, [0, 0, 0.2])]);
  const farm = plats([...sta(39, 124, pa(lada(12, 6.4, 9, '#cf4a45', 0.25), 0, 3.2, 0), pa(tak(14, 5, 10.4, '#6b4a56'), 0, 6.2, 0), pa(lada(4.6, 4.8, 0.3, '#a83a3c', 0.1), 0, 2.4, 4.6), ...[-1, 1].map((s) => pa(lada(0.34, 6.2, 0.2, '#fffaf0', 0.05), 0, 2.4, 4.85, [0, 0, s * 0.76])), pa(lada(5, 0.4, 0.4, '#fffaf0', 0.08), 0, 4.95, 4.7), ...[-1, 1].map((s) => pa(lada(0.4, 4.9, 0.4, '#fffaf0', 0.08), s * 2.45, 2.45, 4.7)), pa(cyl(2, 2, 11, '#dcd6e4', 18), 9.4, 5.5, -1), pa(boll(2.05, '#b9b3cc', 16), 9.4, 11, -1, [0, 0, 0], [1, 0.7, 1]), ...fonster(0, 8.4, 5.2, 1.5, 1.5)),
    ...([[8, 100], [28, 104], [4, 116], [31, 113], [-2, 106], [46, 108]] as const).flatMap(([x, d], i) => sta(x, d, pa(cyl(1.7, 1.7, 2.3, '#f0c763', 18), 0, 1.7, 0, [P / 2, 0, i * 0.5]), pa(cyl(1.1, 1.1, 2.4, '#d9a748', 16), 0, 1.7, 0, [P / 2, 0, i * 0.5]))), ...sta(15, 119, pumpa),
    ...Array.from({ length: 8 }, (_, i) => sta(-44 + slump(i, 1) * 24, 92 + slump(i, 2) * 12, pa(boll(0.95, '#fffdf4', 9), 0, 1.3, 0, [0, 0, 0], [1.35, 1, 1]), pa(boll(0.5, '#4a4256', 8), (i % 2 ? 1 : -1) * 1.15, 1.65, 0.75))).flat(),
    ...([[-62, 104, 5, 8], [60, 100, 5, 8], [72, 126, 6, 9], [54, 134, 5, 8], [-54, 122, 5, 8], [-6, 90, 3.4, 5.4]] as const).flatMap(([x, d, r, h], i) => sta(x, d, trad(r, h, i, LOV))),
  ], sta(39, 124, pa(lada(1.5, 1.5, 0.3, '#ffdf8a', 0.06), 0, 8.4, 5.32), pa(boll(0.34, '#ffe9a8', 10), 0, 5.7, 5.1)));
  // 2. Skogen, där svamparna lyser mellan stammarna.
  const skog: G[] = [], lyster: G[] = [], S = ['#4a7f8a', '#5a6fa0', '#3f6f7f', '#6a80ae'];
  for (let i = 0; i < 74; i++) { const x = -136 + (i % 12) * 8.6 + slump(i, 1) * 6, d = 150 + Math.floor(i / 12) * 9.5 + slump(i, 2) * 5; if (hypot(x + 60, (d - 166) * 1.3) < 11 || x > kust(d) - 40) continue; skog.push(...sta(x, d, trad(4 + slump(i, 3) * 1.4, 7 + slump(i, 4) * 3, i, S, 8))); }
  for (const [i, [x, d, s]] of ([[-60, 158, 1.5], [-52, 151, 1.1], [-68, 153, 1], [-78, 146, 1.4], [-44, 144, 0.9], [-92, 149, 1.2], [-36, 158, 1.2], [-104, 146, 1], [-66, 166, 1.7], [-28, 150, 0.8]] as const).entries()) { const f = ['#7ff0e4', '#ffb0dc', '#fff09a'][i % 3]; skog.push(...sta(x, d, pa(cyl(0.45 * s, 0.62 * s, 3.4 * s, '#fff2dc', 10), 0, 1.7 * s, 0))); lyster.push(...sta(x, d, pa(svarv([[2.3 * s, 0], [2.2 * s, 0.6 * s], [1.5 * s, 1.5 * s], [0.6 * s, 1.95 * s], [0, 2 * s]], f, 18), 0, 3.1 * s, 0))); }
  const skogen = plats(skog, lyster);
  // 3. Havet: bryggan, korallerna och den gula ubåten som guppar.
  const korall = (f: string, fro: number): G => ihop(Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + fro, h = 3.6 + slump(i, fro) * 2.6; return pa(piller(0.42, h, f), sin(a) * 1.3, h * 0.36, cos(a) * 1.1, [cos(a) * 0.35, 0, -sin(a) * 0.35]); }));
  const brygga: G[] = [];
  for (let i = 0; i < 9; i++) brygga.push(pa(lada(4.2, 0.4, 2.7, i % 2 ? '#c99a6c' : '#b98a5e', 0.08), 36 + i * 3.7, 1.7, -205 - i * 1.1, [0, 0.29, 0]), ...(i % 2 ? [-1, 1].map((s) => pa(cyl(0.24, 0.24, 3.4, '#7f5c4c', 7), 36 + i * 3.7, 0.4, -205 - i * 1.1 + s * 1.5)) : []));
  const strand = plats([...brygga, pa(korall('#ff8f8a', 1), 58, -0.6, -186), pa(korall('#ffb35c', 3), 84, -0.8, -196), pa(korall('#ff9fd0', 5), 47, -0.6, -230), pa(korall('#ff8f8a', 2), 112, -0.8, -232), ...[[52, 184, 2.4], [90, 200, 3], [44, 236, 2.2], [120, 226, 3.4]].map(([x, d, r]) => pa(boll(r, '#a893b8', 10), x, -0.3, -d, [0, x, 0], [1.4, 0.6, 1]))], [pa(boll(0.6, '#ffe9a8', 10), 67, 3.6, -214.4), pa(boll(0.6, '#ffe9a8', 10), 36, 3.6, -205)]);
  const bat = ubatsform(0.16), ubat = plats([bat.fast], KUPOL.map((q) => pa(farga(new THREE.SphereGeometry(q.r, 20, 9, 0, 2 * P, 0, P / 2), '#ffe2a6'), 0, q.y, q.z)));
  ubat.g.position.set(50, 0, -258);
  ubat.g.scale.setScalar(4.2);
  // 4. Godisfabriken på sin kulle.
  const former = fabriksform(0.5), pahojden = (q: G): G[] => sta(FABRIK.x, FABRIK.d, pa(q, 0, 0, 0, [0, 0, 0], [FABRIK.s, FABRIK.s, FABRIK.s]));
  const fabrik = plats(pahojden(former.fast), pahojden(former.lyser));
  const puff = new THREE.InstancedMesh(farga(new THREE.IcosahedronGeometry(1, 2), '#ffffff'), new THREE.ShaderMaterial({ uniforms: { ...uni, vaken: fabrik.vaken }, vertexShader: 'varying vec3 vV,vN,vL;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);vV=p.xyz;vL=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `${BRUS}${LJUS}uniform float vaken;varying vec3 vV,vN,vL;void main(){vec3 s=vV-cameraPosition;float a=length(s);gl_FragColor=vec4(luften(malaljus(${glsl('#ffc6da')},normalize(vN),vL,1.4),s/a,a*.8,vaken),1.);
#include <colorspace_fragment>
}` }), 24);
  puff.frustumCulled = false;
  // 5. Fjället: granar vid foten och en stuga som det lyser i.
  const granar: G[] = [];
  for (let i = 0; i < 46; i++) { const x = -190 + (i % 16) * 13 + slump(i, 1) * 9, d = 268 + Math.floor(i / 16) * 11 + slump(i, 2) * 7; if (x < kust(d) - 16 && hypot(x + 58, d - 302) > 9) granar.push(...sta(x, d, gran(9 + slump(i, 3) * 5, i % 3 ? '#4a7384' : '#e9f0fb'))); }
  const fjall = plats([...granar, ...sta(-60, 303, pa(lada(10, 5.4, 7, '#a8674a', 0.3), 0, 2.7, 0), pa(tak(12.4, 5, 8.6, '#f6f7ff'), 0, 5.2, 0), pa(lada(1.4, 3.4, 1.4, '#8f8dbd', 0.1), 2.6, 9, 0))], sta(-60, 303, ...[-2.6, 2.6].map((x) => pa(lada(2.2, 2.2, 0.4, '#ffdf8a', 0.1), x, 3, 3.5))));
  // 7 och 8. På andra sidan havet: öknen med pyramiden, och djungeln med en vulkan som glöder och en långhals vid vattnet.
  const till = (x: number, d: number, y: number, ...q: G[]) => q.map((f) => pa(f, x, y, -d)), palm = (h: number, f = '#4f9a5a'): G => ihop([pa(ror([[0, 0, 0], [h * 0.06, h * 0.5, 0], [h * 0.2, h, 0]], h * 0.05, '#8a6248', 8, 6), 0, 0, 0), ...Array.from({ length: 6 }, (_, i) => pa(boll(h * 0.3, f, 8), h * 0.2 + cos(i * 1.047) * h * 0.26, h * 0.98, sin(i * 1.047) * h * 0.26, [0, -i * 1.047, -0.35], [1, 0.24, 0.42]))]);
  const pyramid = (r: number, h: number): G => ihop([pa(farga(new THREE.ConeGeometry(r, h, 4), '#f0b561'), 0, h / 2, 0, [0, 0.5, 0]), pa(farga(new THREE.ConeGeometry(r * 0.215, h * 0.21, 4), '#fff0b8'), 0, h * 0.9, 0, [0, 0.5, 0])]);
  const [OX, OD, VX, VD] = [92, 430, 212, 446], ute = (d: number) => OD + d;
  const oken = plats([...till(OX, OD, -3, pa(boll(1, '#efc07c', 26), 0, 0, 0, [0, 0, 0], [40, 9, 26])), ...([[-24, 6, 14, 9], [22, 8, 17, 10], [4, 14, 22, 8], [-12, -12, 20, 13]] as const).flatMap(([x, z, r, h]) => till(OX + x, ute(-z), 1, pa(boll(1, '#e6ae66', 18), 0, 0, 0, [0, 0, 0], [r, h, r * 0.7]))),
    ...till(OX - 4, ute(4), 3, pyramid(29, 42)), ...till(OX + 24, ute(9), 4, pyramid(16, 23)), ...till(OX - 31, ute(-14), 4, palm(13)), ...till(OX - 27, ute(-15), 4, palm(9))],
  [...till(OX - 6, ute(-14), 6, pa(lada(4.4, 7, 1, '#ffd76a', 0.3), 0, 3, 0)), ...till(OX - 4, ute(4), 0, pa(farga(new THREE.OctahedronGeometry(2.6), '#fff3b0'), 0, 49, 0))], 0.42);
  const DJ = ['#3f8f5c', '#57a862', '#2f7a5a', '#74b85e'], hals = ihop([pa(boll(4.6, '#7fb85c', 14), 0, 5.4, 0, [0, 0, 0], [1.5, 0.9, 0.8]), pa(ror([[4.5, 6, 0], [8.4, 9, 0], [9.6, 15, 0], [11, 19.5, 0]], 1.5, '#7fb85c', 12, 8), 0, 0, 0), pa(boll(2.1, '#8dc766', 10), 12.4, 20, 0, [0, 0, 0], [1.35, 0.85, 0.85]), pa(ror([[-5, 5.4, 0], [-9.6, 4, 0], [-14, 1.6, 0]], 1.3, '#7fb85c', 8, 7), 0, 0, 0), ...[-3.4, 3.2].map((x) => pa(cyl(1.2, 1.4, 6, '#6fa850', 9), x, 1.4, 1))]);
  const lavan = (a: number, l: number) => ror([0, 0.35, 0.7, 1].map((t): [number, number, number] => { const r = 8.6 + t * l * 0.56, v = a + sin(t * 5) * 0.1; return [sin(v) * r, 55 - t * l, cos(v) * r]; }), 1.7, '#ff7a3a', 14, 7);
  const djungel = plats([...till(VX, VD, -3, pa(boll(1, '#57965a', 26), 0, 0, 0, [0, 0, 0], [50, 10, 28])), ...till(VX, VD, 0, pa(cyl(9, 38, 56, '#7a5668', 22), 0, 28, 0), pa(ring(8.6, 1.5, '#5b3f56', P * 2, [7, 24]), 0, 56, 0, [P / 2, 0, 0])),
    ...Array.from({ length: 26 }, (_, i) => { const x = -43 + (i % 13) * 7.1 + slump(i, 1) * 3, r = 5 + slump(i, 2) * 3; return till(VX + x, VD - 24 + (i > 12 ? 9 : 0) + slump(i, 3) * 4, 3 + (i > 12 ? 5 : 0), pa(boll(r, DJ[i % 4], 11), 0, 1.5, 0, [0, i, 0], [1.2, 0.95, 1])); }).flat(),
    ...till(VX - 34, VD - 32, 3, palm(16, '#5fb06a')), ...till(VX + 26, VD - 32, 3, palm(18, '#5fb06a')), ...till(VX - 14, VD - 36, 0, hals),
    ...[[0, 66, 7], [5, 75, 8.6], [13, 85, 10], [24, 93, 9]].flatMap(([x, y, r]) => till(VX + x, VD, y, pa(boll(r, '#b795a8', 12), 0, 0, 0, [0, 0, 0], [1.25, 0.85, 1])))],
  till(VX, VD, 0, pa(cyl(7.6, 7.6, 2, '#ffd25a', 22), 0, 56.6, 0), lavan(-0.35, 42), lavan(0.5, 30), lavan(1.3, 24), ...[[-4, 61, 1.6], [6, 63, 1.3], [1, 68, 1.7], [-7, 69, 1.1], [10, 70, 1.2]].map(([x, y, r]) => pa(boll(r, '#ff9a3c', 8), x, y, 8))), 0.42);
  const platser = [trdg, farm, skogen, strand, fabrik, fjall], andraSidan = [oken, djungel];
  // Lite närmare än de är byggda, annars försvinner de i diset.
  oken.g.scale.setScalar(0.72);
  djungel.g.scale.setScalar(0.6);
  g.add(...platser.map((q) => q.g), ...andraSidan.map((q) => q.g), ubat.g, puff);

  // Vägen genom hela landskapet, och ljusen som tänds längs den.
  const kurva = new THREE.CatmullRomCurve3(VAG.map(([x, d]) => new THREE.Vector3(x, 0, -d)), false, 'centripetal'), steg = kurva.getPoints(320), bp: number[] = [], bi: number[] = [];
  steg.forEach((q, i) => { const fram = steg[min(320, i + 1)], bak = steg[max(0, i - 1)], l = hypot(fram.x - bak.x, fram.z - bak.z) || 1, nx = -(fram.z - bak.z) / l, nz = (fram.x - bak.x) / l, b = -q.z < 250 ? 0.9 + -q.z * 0.0062 : max(1.1, 2.45 - (-q.z - 250) * 0.02); for (const s of [-1, 1]) { const x = q.x + nx * b * s, z = q.z + nz * b * s; bp.push(x, marken(x, -z) + 0.18 + -z * 0.0022, z); } if (i < 320) bi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
  const vg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)).setIndex(bi);
  vg.computeVertexNormals();
  const stig = new THREE.Mesh(vg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uni, vaken }, vertexShader: 'varying vec3 vV,vL;void main(){vec4 p=modelMatrix*vec4(position,1.);vV=p.xyz;vL=position;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `${BRUS}${LJUS}uniform float vaken[7];varying vec3 vV,vL;void main(){vec3 s=vV-cameraPosition;float a=length(s),d=-vL.z,v=mix(vaken[0],vaken[1],smoothstep(66.,82.,d));v=mix(v,vaken[2],smoothstep(134.,150.,d));v=mix(v,vaken[3],smoothstep(184.,200.,d));v=mix(v,vaken[4],smoothstep(214.,228.,d));v=mix(v,vaken[5],smoothstep(250.,275.,d));
gl_FragColor=vec4(luften(${glsl('#ffe6bd')}*mix(1.,.86,kvall),s/a,a*.8,v),1.);
#include <colorspace_fragment>
}` }));
  stig.frustumCulled = false;
  g.add(stig);
  // Lika långt mellan ljusen i bilden: stegen växer med avståndet. De sista går upp i himlen, till månen.
  const lp: number[] = [], lt: number[] = [], grans: number[] = [], M = 14;
  for (let u = 0; u < 1; ) { const q = kurva.getPointAt(u), d = -q.z; lp.push(q.x, marken(q.x, d) + 1.1 + d * 0.006, q.z); lt.push(lp.length / 3 - 1); u += (1.9 + d * 0.021) / 420; }
  const N = lt.length, forsta = (d0: number, fran = 0) => { for (let i = fran; i < N; i++) if (-lp[i * 3 + 2] > d0) return i; return N; };
  grans.push(0, forsta(74), forsta(140), forsta(196), forsta(214), forsta(252), N, N + M);
  const topp = new THREE.Vector3(lp[(N - 1) * 3], lp[(N - 1) * 3 + 1], lp[(N - 1) * 3 + 2]);
  for (let i = 1; i <= M; i++) { const f = i / (M + 1), a = 1500; const x0 = topp.x / -topp.z, y0 = (topp.y - 27) / -topp.z, x = x0 + (MANX - x0) * f, y = y0 + (0.135 - y0) * f + sin(f * P) * 0.055, r = 300 + (a - 300) * f; lp.push(x * r, y * r + 27, -r); lt.push(N + i - 1); }
  const lg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)).setAttribute('nr', new THREE.Float32BufferAttribute(lt, 1)), ljusU = { ljus: { value: 0 }, vag: { value: -99 }, vagfarg: { value: new THREE.Color('#fff7da') }, tathet: { value: 1 } };
  const ljusen = new THREE.Points(lg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...uni, ...ljusU },
    vertexShader: `attribute float nr;uniform float ljus,vag,tathet,tid;varying float vA;varying float vS;varying float vG;void main(){vec4 p=viewMatrix*modelMatrix*vec4(position,1.);float a=-p.z;vA=smoothstep(0.,2.5,ljus-nr);vS=step(${(N - 0.5).toFixed(1)},nr);float v=exp(-pow((nr-vag)*.22,2.));vG=v;gl_Position=projectionMatrix*p;gl_PointSize=tathet*(mix(27.,17.,smoothstep(40.,300.,a))+vS*8.+v*15.)*(.6+.4*vA);}`,
    fragmentShader: `uniform vec3 vagfarg;varying float vA;varying float vS;varying float vG;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.,karna=1.-smoothstep(.3,.42,r),sken=pow(max(0.,1.-r),1.7);if(vS>.5){float v=atan(q.y,q.x);karna=1.-smoothstep(.0,.08,r-.4*(1.+.42*cos(v*5.+1.57)));}
gl_FragColor=vec4(mix(mix(${glsl('#ffb84a')},vagfarg,vG),${glsl('#fff7da')},karna),max(karna,sken*(.75+.25*vG))*vA);
#include <colorspace_fragment>
}`,
  }));
  ljusen.frustumCulled = false;
  ljusen.renderOrder = 4;
  g.add(ljusen);

  // Fåglar som drar förbi, och ballongerna som de släppte i ljusgården.
  const vinge = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0.62, 0.3, 0.05, 0, 0, -0.16, 0.62, 0.3, 0.05, 1.35, 0.1, -0.2, 0.5, 0.24, -0.14, 0, 0, 0.16, 0, 0, -0.16, -0.62, 0.3, 0.05, -0.62, 0.3, 0.05, -0.5, 0.24, -0.14, -1.35, 0.1, -0.2], 3));
  const F = 13, faglar = new THREE.InstancedMesh(vinge, new THREE.MeshBasicMaterial({ color: '#fff6ea', side: THREE.DoubleSide }), F), o = new THREE.Object3D();
  faglar.frustumCulled = false;
  const knippe = plats([...[[0, 5, 0, 1, '#ffe45c'], [-1.1, 4.5, 0.2, 0.9, '#ff9fc0'], [1.2, 4.6, 0.1, 0.92, '#8accff'], [-0.5, 6, -0.2, 0.9, '#c9a2f5'], [0.8, 5.9, -0.1, 0.88, '#ff9a5c'], [-1.6, 5.7, -0.3, 0.8, '#8fe0b0'], [1.7, 5.7, -0.3, 0.8, '#ff7f86']].map(([x, y, z, r, f]) => pa(boll(1.15, f as string, 16), x as number, y as number, z as number, [0, 0, 0], [(r as number) * 0.94, (r as number) * 1.08, (r as number) * 0.94])), ...[-1.1, -0.4, 0.4, 1.1].map((x) => pa(brada(0.05, 3.6, 0.05, '#5a4f60'), x * 0.5, 2, 0, [0, 0, -x * 0.28])), pa(piller(0.09, 2.4, VEMFARG.skall), -0.4, -0.9, 0, [0, 0, -0.3]), pa(piller(0.09, 2.4, VEMFARG.klibb), 0.4, -1, 0, [0, 0, 0.3])], []);
  knippe.vaken.value = 1;
  g.add(faglar, knippe.g);
  ubat.vaken = strand.vaken;
  (ubat.g.children as THREE.Mesh[]).forEach((m) => ((m.material as THREE.ShaderMaterial).uniforms.vaken = strand.vaken));
  g.traverse((q) => { q.castShadow = q.receiveShadow = false; });
  const bortom = [...andraSidan.map((q) => q.g), ...platser.slice(1).map((q) => q.g), ubat.g, puff, stig, ljusen, faglar, knippe.g];

  return { g, rita(t, _dt, l) {
    platser.forEach((q, i) => (q.vaken.value = l.vaken[i]));
    // Marken och himlen vaknar med de sju första. Öknen och djungeln har sin egen färg.
    andraSidan.forEach((q, i) => (q.vaken.value = l.vaken[7 + i] ?? 1));
    vaken.value = l.vaken.slice(0, 7);
    for (const q of bortom) q.visible = l.hela;
    uni.kvall.value = l.kvall;
    himmel.mane.value.set(MANX, -0.1 + l.mane * 0.235);
    // Himlen följer med upp, så att horisonten alltid är lika långt bort.
    himmel.m.position.y = 3 + l.upp;
    // Ljusen går i takt med platserna: hel siffra när en plats vaknar.
    const i = min(6, Math.floor(l.ljus)), f = l.ljus - i;
    ljusU.ljus.value = l.ljus >= 7 ? N + M + 4 : grans[i] + (grans[i + 1] - grans[i]) * f;
    ljusU.vag.value = l.vag < 0 ? -99 : l.vag * (N + M);
    ljusU.vagfarg.value.copy(l.vagfarg);
    ljusU.tathet.value = innerHeight / 1080 * tathet.value;
    ubat.g.position.y = 1 + sin(t * 0.8) * 0.35;
    ubat.g.rotation.set(sin(t * 0.6 + 1) * 0.035, -0.9, sin(t * 0.7) * 0.03);
    for (let n = 0; n < 24; n++) { const s = n % 3, u = (t * 0.055 + slump(n, 1) * 0.12 + Math.floor(n / 3) / 8) % 1, y0 = marken(FABRIK.x, FABRIK.d); o.position.set(FABRIK.x + PIPAN[0] * FABRIK.s + u * 17 + sin(u * 5 + s * 2.1) * 1.4, y0 + PIPAN[1] * FABRIK.s + u * 24, -FABRIK.d + PIPAN[2] - u * 5); o.rotation.set(n, n * 2, 0); o.scale.setScalar((0.9 + u * 3.4) * mjuk(u, 0, 0.08) * (1 - mjuk(u, 0.72, 1))); o.updateMatrix(); puff.setMatrixAt(n, o.matrix); }
    puff.instanceMatrix.needsUpdate = true;
    // Två flockar: en på låg höjd åt höger, och en högre upp åt vänster.
    for (let n = 0; n < F; n++) { const a = n < 6, k = a ? n : n - 6, u = a ? (t * 0.032 + 0.2) % 1 : (t * 0.026 + 0.65) % 1, s = a ? 1 : -1, rad = (k % 2 ? 1 : -1) * Math.ceil(k / 2); o.position.set(s * (-66 + u * 132) - s * Math.abs(rad) * 2.4, (a ? 17 : 32) + sin(t * 0.7 + k) * 0.6 + rad * 0.5, -(a ? 62 : 92) - rad * 2); o.rotation.set(0, s * -1.2, 0); o.scale.set(1.3, 1.3 * sin(t * 6.2 + k * 1.3), 1.3); o.updateMatrix(); faglar.setMatrixAt(n, o.matrix); }
    faglar.instanceMatrix.needsUpdate = true;
    const b = klam((l.upp - 6) / 18);
    knippe.g.position.set(5.5 - b * 3.5 + sin(t * 0.6) * 0.8, 9 + b * 31 + sin(t * 0.9) * 0.4, -20 - b * 44);
    knippe.g.rotation.z = sin(t * 0.7) * 0.09;
  } };
}
