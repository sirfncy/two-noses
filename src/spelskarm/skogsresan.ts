import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import type { Varld } from '../regler/varld';
import { notform } from './ankomst';
import { angsblomma, boll, BRUS, farga, glsl, ihop, malat, malatMaterial, pa, sak, slapp, slump, stra, tiden, utanSkugga } from './former';
import { figur, Rorelse } from './hund';
import { spela } from './inspelat';
import { akning, blanda, blanda3, klam, mellan, mjuk, type Nyckel, type P3 } from './kameravag';
import { LANDSKAP } from './landskap';
import { brus, ljud, tonen } from './ljud';
import { Halvor } from './pumphalvor';
import { skaft } from './pumpvy';
import { Rok } from './rok';
import { bokstam, lovverk, storboken } from './skog';
import { Skogsankomst, SKUGGAN } from './skogsankomst';
import { lovruska } from './skogsform';
import { byggStovel } from './stovel';
import type { Resa, Vy } from './vy';

type G = THREE.BufferGeometry;
const P = Math.PI;

/** När varje bild börjar, i sekunder: pumpan i kvällsljuset, solen som går ner och in bakom den stora boken. Därifrån spelas den i kapitlets egen värld, se `skogsankomst.ts`. */
const BILD = { pumpan: 0, solen: 5.3, ivag: 11 };
/** Hundarna tittar upp med en kärna på nosen, den lilla nyser, och kärnan landar i pannan på den stora. */
const UPP = 1.95, NYSER = 3.42, LANDAR = 3.86;
/** Solen är nere, visslingen hörs inifrån skogen, hundarna vänder sig om, kärnorna trillar av och de går in. */
const NERE = 7.5, VISSLAR = 7.35, VANDER = [7.72, 7.95], TAPPAR = [8.28, 8.5], GAR = [8.95, 9.15];

/** Jättepumpan ligger runt origo. Skogen ligger åt -z och åkern åt +z, där solen går ner. */
const R = 4.2, B = R * 0.93;
/** Den stora boken som pumpan körde in i, och stammarna runt om: plats, tjocklek och höjd. */
export const BOKEN = { x: -1.3, z: -6.7, r: 1.5, h: 15 } as const;
export const STAMMAR: [x: number, z: number, r: number, h: number][] = [
  [-10.6, 4.2, 0.85, 12], [10.9, 2.4, 0.9, 13], [-13.8, 0.4, 0.7, 12], [14.6, -1.2, 0.75, 12], [-9.7, -5.4, 0.8, 13], [9.4, -5.6, 0.85, 13], [6.1, -7.7, 0.62, 12], [-5.6, -9.4, 0.7, 13],
  [3.6, -12.4, 0.7, 13], [-2.4, -13.6, 0.6, 12], [8.2, -11.6, 0.8, 13], [-8.6, -12.8, 0.75, 12], [12.8, -9, 0.7, 12], [-13, -8.6, 0.7, 12], [0.9, -16.8, 0.65, 13], [6, -17, 0.75, 13], [-5.8, -17.4, 0.7, 12], [-11, -17.8, 0.8, 13], [11, -17, 0.7, 12],
  [-17.4, -4.6, 0.8, 12], [18, -6, 0.8, 13], [-16.6, -13.4, 0.7, 12], [16.8, -13.6, 0.75, 13], [3, -21.6, 0.7, 13], [-3, -22, 0.65, 12], [-9, -23, 0.8, 13], [9, -22.6, 0.8, 13], [15, -21, 0.8, 12], [-15.4, -21.4, 0.8, 12],
];
export const STOVELN: P3 = [-5.1, 0, 7.4];
/** Klyftan som de äter av tillsammans. */
const KLYFTA: P3 = [0.05, 0, 6.9];
/** Där solen går ner, sedd genom springan mellan pumpans halvor. */
const SOLEN = -0.21;

const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
/** En bit av hundens väg. Med `hopp` flyger den i en båge, och `vrid` är vart nosen pekar i början och slutet av den. */
interface Bit { fran: number; till: number; k: THREE.CatmullRomCurve3; hopp?: number; vrid?: [number, number] }
const bit = (fran: number, till: number, p: P3[], o: Partial<Bit> = {}): Bit => ({ fran, till, k: kurva(...p), ...o });
/** Vart nosen pekar när de äter, och var de står då. */
const ATER = [1.02, -1.02], VID: P3[] = [[KLYFTA[0] - 0.3 - 0.64 * Math.sin(ATER[0]), 0, KLYFTA[2] - 0.05 - 0.64 * Math.cos(ATER[0])], [KLYFTA[0] + 0.32 - 0.94 * Math.sin(ATER[1]), 0, KLYFTA[2] - 0.05 - 0.94 * Math.cos(ATER[1])]];
/** Där de står och ser solen gå ner. */
const SER: P3[] = [[-0.72, 0, 3.15], [0.42, 0, 2.95]];
const stilla = (p: P3): P3[] => [p, [p[0], p[1], p[2] - 0.001]];
const VAGAR: [Bit[], Bit[]] = [
  [
    bit(-1, 0, stilla(VID[0])), bit(4.28, 4.58, stilla(VID[0]), { hopp: 0.2, vrid: [1.02, 0.9] }), bit(4.68, 4.96, stilla(VID[0]), { hopp: 0.16, vrid: [0.9, 1.05] }), bit(BILD.solen, BILD.solen + 0.01, stilla(SER[0])),
    bit(VANDER[0], VANDER[0] + 0.32, stilla(SER[0]), { hopp: 0.26, vrid: [SOLEN, P - 0.2] }), bit(GAR[0], BILD.ivag + 0.35, [SER[0], [0.1, 0, 1.2], [0.75, 0, -1], [1.35, 0, -3.6], [1.75, 0, -6]]),
  ],
  [
    bit(-1, 0, stilla(VID[1])), bit(BILD.solen, BILD.solen + 0.01, stilla(SER[1])),
    bit(VANDER[1], VANDER[1] + 0.36, stilla(SER[1]), { hopp: 0.16, vrid: [SOLEN, P + 0.15] }), bit(GAR[1], BILD.ivag + 0.55, [SER[1], [0.62, 0, 1.5], [0.98, 0, -0.6], [1.45, 0, -2.6], [1.8, 0, -4.8]]),
  ],
];

/** Himlen från guld till natt: solen som sjunker bakom åsarna, moln i långa penseldrag och de första stjärnorna. */
function himmel(u: { kv: { value: number }; sol: { value: THREE.Vector3 } }) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 30), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...u, tid: tiden }, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `${BRUS}uniform float kv,tid;uniform vec3 sol;varying vec3 vP;
vec3 tre(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,smoothstep(0.,1.,kv)),c,smoothstep(1.,2.,kv));}
void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,17.,5.))-.5,az=atan(d.x,d.z),h=d.y+pensel*.035,mot=smoothstep(-.5,.9,d.z);
vec3 f=tre(${glsl('#ffe3a6')},${glsl('#ffc06a')},${glsl('#e58f86')});
f=mix(f,tre(${glsl('#ffd49a')},${glsl('#ff8f63')},${glsl('#a06f9e')}),smoothstep(-.01,.075,h));
f=mix(f,tre(${glsl('#f7cfae')},${glsl('#ee6f88')},${glsl('#5d62a0')}),smoothstep(.05,.17,h));
f=mix(f,tre(${glsl('#c4d3cf')},${glsl('#9a67aa')},${glsl('#33507f')}),smoothstep(.14,.32,h));
f=mix(f,tre(${glsl('#8fc4d6')},${glsl('#4a5a9c')},${glsl('#16314a')}),smoothstep(.28,.62,h));
f=mix(mix(f,tre(${glsl('#e9d3ac')},${glsl('#8a6a92')},${glsl('#1f3b58')}),.55),f,mot);
// Moln, upplysta underifrån av solen.
float mol=n3(vec3(az*3.1+tid*.012,d.y*31.,2.))*.62+n3(vec3(az*8.,d.y*66.,5.))*.38,band=smoothstep(.035,.09,d.y)*smoothstep(.42,.17,d.y);
f=mix(f,mix(tre(${glsl('#fff6da')},${glsl('#ffd9a0')},${glsl('#c98aa6')}),tre(${glsl('#f3c9a6')},${glsl('#d9627f')},${glsl('#4a5688')}),smoothstep(.07,.25,d.y)),smoothstep(.53,.62,mol)*band*.82);
// Stjärnorna tänds.
vec3 q=d*62.,c=floor(q);float st=h3(c);if(st>.92&&d.y>.12){vec3 p=fract(q)-.5-(vec3(h3(c+3.),h3(c+5.),h3(c+7.))-.5)*.5;f+=vec3(.9,.96,1.)*smoothstep(.17,.03,length(p))*(.7+.3*sin(tid*(.8+st)+st*90.))*smoothstep(1.35,2.,kv)*smoothstep(.12,.3,d.y);}
// Solen, med ett sken som värmer himlen runt om.
float v=acos(clamp(dot(d,sol),-1.,1.)),kvar=smoothstep(-.09,.0,sol.y);
f+=${glsl('#ff9a4a')}*(.5*exp(-v*5.5)+.4*exp(-v*15.))*(.35+.65*kvar)*(1.-smoothstep(1.2,2.,kv));
f=mix(f,mix(${glsl('#fffbe2')},${glsl('#ffd079')},smoothstep(.02,.062,v)),1.-smoothstep(.06,.064,v+.003*pensel));
// Åsarna längst bort. Ladan och silon står kvar som små silhuetter.
for(float k=0.;k<3.;k++){float a=az*(7.-k*1.3)+k*3.1,hh=(.052-.017*k)*(.72+.42*sin(a)+.2*sin(a*2.3+1.)+.1*sin(a*5.1))+.004;
if(k==1.){float u=az+.42;hh=max(hh,abs(u)<.03?.058-.35*abs(u):0.);hh=max(hh,abs(u-.05)<.0085?.079-70.*(u-.05)*(u-.05):0.);}
vec3 l=mix(tre(${glsl('#edc58d')},${glsl('#b8627c')},${glsl('#3c4f7c')}),tre(${glsl('#a9a25c')},${glsl('#523f68')},${glsl('#1a3048')}),k*.5);
f=mix(f,l*(1.+.12*pensel),smoothstep(.0016,-.0016,d.y-hh+pensel*.003));}
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 5; // Efter allt som är tätt, så att bara det som syns målas.
  m.frustumCulled = false;
  return m;
}

/** Marken: gräset i gläntan, stigen som går förbi boken, och fallna löv och skugga inne i skogen. */
const mark = malatMaterial('kvallsmark', `
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4,dutt=n3(vec3(vQ.x*3.2+vQ.z*.5,2.,vQ.z*1.4));
vec3 m=mix(${glsl('#7fae55')},${glsl('#b4cf74')},smoothstep(.2,.8,n3(vec3(vQ.xz*.16,5.).xzy)*.6+drag*.4));
m=mix(m,${glsl('#5f9148')},smoothstep(.66,.74,dutt)*.35);m=mix(m,${glsl('#dbe792')},(1.-smoothstep(.22,.3,dutt))*.45);
// Åkern efter skörden, i rader ut mot solen.
m=mix(m,mix(${glsl('#c99a5b')},${glsl('#ecc979')},smoothstep(-.2,.6,sin(vQ.x*1.9+n3(vQ*.5)*2.))),smoothstep(11.,15.,vQ.z+n3(vec3(vQ.x*.3,1.,4.))*5.));
// Skogens golv.
float inne=smoothstep(-2.5,-7.,vQ.z+(n3(vec3(vQ.xz*.3,2.).xzy)-.5)*5.);
m=mix(m,mix(${glsl('#5b7a52')},${glsl('#8c8a5e')},drag),inne);
m=mix(m,${glsl('#b98a62')},inne*smoothstep(.62,.7,n3(vec3(vQ.xz*2.6,9.).xzy))*.7);
float s=1e3;vec2 a=vec2(.6,60.);for(int i=0;i<7;i++){vec2 b=i==0?vec2(.9,14.):i==1?vec2(.2,6.):i==2?vec2(.5,1.):i==3?vec2(1.35,-3.6):i==4?vec2(1.9,-8.):i==5?vec2(1.2,-14.):vec2(.4,-40.);vec2 e=b-a;s=min(s,length(vQ.xz-a-e*clamp(dot(vQ.xz-a,e)/dot(e,e),0.,1.)));a=b;}
float stig=1.-smoothstep(-.3,.45,s-1.05-(n3(vec3(vQ.xz*.9,1.).xzy)-.5)*1.3);
m=mix(m,mix(mix(${glsl('#d9b98a')},${glsl('#f0d9ae')},drag),${glsl('#a8907a')},inne*.7),stig);
m*=1.-.5*stig*(1.-stig);
diffuseColor.rgb=m;`);

/** En klyfta av pumpan: skalet nedåt, och fruktköttet som de äter av. */
function klyfta(): G {
  const R1 = 0.74, s = new THREE.Shape(), fran = P * 1.13, till = P * 1.87, n = 22;
  for (let i = 0; i <= n; i++) { const a = fran + ((till - fran) * i) / n, x = Math.cos(a) * R1, y = Math.sin(a) * R1; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  // Ovansidan har två bett, ett från varje håll.
  for (let i = 1; i < n; i++) { const u = 1 - i / n, x = (u * 2 - 1) * Math.cos(till) * R1; s.lineTo(x, Math.sin(till) * R1 - 0.13 * Math.max(0, 1 - ((Math.abs(x) - 0.36) / 0.19) ** 2) - 0.02 * Math.sin(x * 12)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 8 }).translate(0, R1 + 0.05, -0.17);
  return farga(g, (x, y, z) => { const d = Math.hypot(x, y - R1 - 0.05) / R1; return d > 1.005 && Math.abs(z) < 0.22 ? '#ee8527' : d > 0.955 ? '#f7a03c' : d > 0.87 ? '#ffc260' : '#ffd98c'; });
}
/** Noterna har redan lite av skogens sken i sig. */
const NOTTON = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#c4fff0', fog: false });
/** En pumpkärna. Den tunna ledden är z, så att den ligger platt mot en nos. */
const karnan = () => pa(boll(0.3, (_x, y) => (y > 0.2 ? '#fffbe6' : '#fff0c8'), 12), 0, 0, 0, [0, 0, 0], [0.74, 1.12, 0.36]);

/** Den stora boken ligger mer och mer i skugga ju längre bakom den man kommer, och till sist är allt mörkt. Där byts världen. */
function baksidan(): THREE.Mesh {
  const g = bokstam(BOKEN.h, BOKEN.r, 61, undefined, 1.25)[0].rotateY(0.35), p = g.attributes.position, ton = SKUGGAN.color, farg = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) farg.set([ton.r, ton.g, ton.b, 1 - mjuk(p.getZ(i) / Math.hypot(p.getX(i), p.getZ(i)), -0.45, 0.4)], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(farg, 4)).scale(1.035, 1, 1.035).translate(BOKEN.x, 0, BOKEN.z);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false }));
}

/** Något som sitter fast på hundens huvud: platsen i huvudets egna mått, och åt vilket håll ytan pekar. */
interface Faste { p: THREE.Vector3; n: THREE.Vector3 }

/**
 * Resan från Traktoråkern till Lysande bokskogen. Hundarna äter av jättepumpan och får var sin kärna på nosen. Solen går ner mellan pumpans halvor.
 * Då visslar det inne i skogen. De smyger in förbi den stora boken, och kameran backar in bakom stammen. På andra sidan är det kapitlets egen skog.
 */
export class Skogsresan implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  t = 0;
  readonly hundar;
  readonly halvor = new Halvor(R, B, skaft(B));
  private sol = new THREE.DirectionalLight('#ffc27a', 2.7);
  private luft = new THREE.HemisphereLight('#fff0d8', '#c79a62', 1.5);
  private u = { kv: { value: 0 }, sol: { value: new THREE.Vector3(0, 0.1, 1) } };
  private rok = new Rok();
  private karnor: { g: THREE.Group; fart: THREE.Vector3; p: THREE.Vector3; ligger: boolean }[] = [];
  private noter: THREE.Group[] = [];
  private lov: THREE.Object3D[] = [];
  private gjort = new Set<string>();
  private smul = 0;
  private fram: Skogsankomst | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen;
    s.fog = new THREE.Fog('#f6cf9a', 24, 120);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 70 });
    s.add(this.luft, this.sol, this.sol.target, himmel(this.u), this.halvor.g, this.rok.m);
    this.rensa();
    this.byggSkogen();
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), q = VAGAR[i][0].k.getPoint(0), [, ny, nz] = k.figur.nacke;
      s.add(f.g);
      f.g.position.copy(q);
      f.g.rotation.y = ATER[i];
      // Pannan är den punkt ovanför ögonen som sticker ut mest snett uppåt.
      const ut = new THREE.Vector3(0, 0.6, 0.8).normalize(), pann = new THREE.Vector3(), v = new THREE.Vector3(), [, oy, oz] = k.figur.ogon.plats;
      let mest = -1e9;
      f.huvud.traverse((o) => { if (!(o instanceof THREE.Mesh) || o.userData.kontur || o.parent !== f.huvud || mest > -1e9) return; const a = o.geometry.attributes.position; for (let n = 0; n < a.count; n++) { v.fromBufferAttribute(a, n); if (Math.abs(v.x) < 0.09 && v.y > oy - ny + 0.07 && v.z < oz - nz + 0.03 && v.dot(ut) > mest) (mest = v.dot(ut)), pann.copy(v); } });
      const nos: Faste = { p: new THREE.Vector3(0, k.figur.nos[1] - ny + 0.01, k.figur.nos[2] - nz + 0.13), n: new THREE.Vector3(0, 0.12, 1).normalize() };
      const ror = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      ror.tass = (styrka) => ljud.tass(this.t < GAR[0] + 0.6 ? 'gras' : 'lov', k.storlek === 'liten', styrka);
      return { k, f, ror, p: q.clone(), luft: false, nos, panna: { p: pann.addScaledVector(ut, 0.07), n: ut } as Faste };
    });
    for (let i = 0; i < 2; i++) {
      const g = sak(karnan(), 0.03);
      g.visible = false;
      s.add(g);
      this.karnor.push({ g, fart: new THREE.Vector3(), p: new THREE.Vector3(), ligger: false });
    }
    for (let i = 0; i < 3; i++) { const n = utanSkugga(notform()); n.traverse((o) => o instanceof THREE.Mesh && !o.userData.kontur && (o.material = NOTTON)); n.visible = false; this.noter.push(n); s.add(n); }
    if (varld && vy) this.fram = new Skogsankomst(varld, vy.varld!, (i) => vy.skallar(i));
  }

  // ---------- Kulisserna ----------
  /** Kärnorna och bitarna i gräset får inte ligga där hundarna går eller står. */
  private rensa() {
    const m = new THREE.Matrix4(), v = new THREE.Vector3(), vag = VAGAR.flatMap((b) => b.flatMap((q) => q.k.getSpacedPoints(12)));
    for (const o of this.halvor.g.children) {
      if (!(o instanceof THREE.InstancedMesh) || o.userData.rensad) continue;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        v.setFromMatrixPosition(m);
        const nara = Math.min(...vag.map((q) => Math.hypot(q.x - v.x, q.z - v.z)), Math.hypot(v.x - KLYFTA[0], v.z - KLYFTA[2]) - 0.4, Math.hypot(v.x - STOVELN[0], v.z - STOVELN[2] - 0.6) - 0.5);
        if (nara < 1.15) o.setMatrixAt(i, m.scale(new THREE.Vector3(1e-3, 1e-3, 1e-3)));
      }
    }
  }

  private byggSkogen() {
    const LOV = ['#3f7d45', '#5c9c4e', '#8abb58'], g: G[] = [], langt: G[] = [], sma: G[] = [], till = (lista: G[], x: number, z: number, y = 0) => lista.map((q) => q.translate(x, y, z));
    // Den stora boken har inga rötter åt det håll där stigen går och kameran åker.
    g.push(...storboken(LOV).map((q) => q.rotateY(0.35)).filter((q, i) => { q.computeBoundingBox(); const m = q.boundingBox!.getCenter(new THREE.Vector3()), v = Math.atan2(m.x, m.z); return i < 1 || i > 6 || (v < 0.6 && v > -2.2); }).map((q) => q.translate(BOKEN.x, 0, BOKEN.z)));
    STAMMAR.forEach(([x, z, r, h], i) => {
      const bort = z < -11 || Math.abs(x) > 14;
      (bort ? langt : g).push(...till(bokstam(h, r, i * 5 + 2, undefined, bort ? 0.62 : 0.95), x, z), ...till(lovverk(3.2 + slump(i, 3), i, LOV, bort ? 8 : 10), x, z, h - 1));
    });
    // Mörkret mellan stammarna längst in.
    const morkt = new THREE.Mesh(farga(new THREE.CylinderGeometry(40, 40, 22, 40, 1, true, P * 0.5, P).translate(0, 10.5, 0), (_x, y) => (y > 5 ? '#3d5a4c' : '#2a4648')), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
    morkt.position.z = 6;
    const gras = ['#6d9f4a', '#8fb95a', '#5a8a48'];
    for (let n = 0; n < 150; n++) {
      const x = (slump(n, 1) - 0.5) * 30, z = -6 + slump(n, 2) * 19, vag = Math.abs(x - 0.6);
      if (vag < 2.2 || Math.hypot(x - STOVELN[0], z - STOVELN[2] - 0.5) < 1.4 || (Math.abs(Math.abs(x) - 5) < 3.4 && Math.abs(z) < 3)) continue;
      for (let k = 0; k < 4; k++) sma.push(pa(stra(0.34 + slump(n, k) * 0.5, (slump(n, k + 7) - 0.5) * 0.4, gras[(n + k) % 3], 0.07), x + (k - 1.5) * 0.12, 0, z + (slump(k, n) - 0.5) * 0.3, [0, slump(n, 3) * 3, 0]));
      if (n % 3 === 0) sma.push(pa(angsblomma(0.3 + slump(n, 9) * 0.25, ['#fff3da', '#ffb15e', '#8fa2ee'][n % 9 / 3 | 0]), x + 0.5, 0, z + 0.3));
    }
    const golv = new THREE.Mesh(farga(new THREE.PlaneGeometry(420, 420).rotateX(-P / 2), '#fff'), mark), stovel = byggStovel(), k = sak(klyfta(), 0.032), smatt = new THREE.Mesh(ihop(sma), malat), rygg = baksidan();
    golv.receiveShadow = smatt.receiveShadow = true;
    stovel.position.set(...STOVELN);
    stovel.rotation.y = 0.5;
    k.position.set(KLYFTA[0], -0.02, KLYFTA[2]);
    k.rotation.y = -0.12;
    k.name = 'klyfta';
    // Ruskor som hänger ner i kanten av bilden när solen går ner.
    this.lov = ([[3.5, 3.62, -1.3, 2.4, 3.6], [-2.9, 3.5, -1.8, 2.5, -0.3], [2.6, 3.05, -2.7, 1.5, 3.3]] as const).map(([x, y, z, l, v], i) => { const r = utanSkugga(sak(lovruska(l, i + 3), 0)); r.position.set(x, y, z); r.rotation.y = v; r.visible = false; return r; });
    this.scen.add(golv, morkt, smatt, stovel, k, sak(ihop(g), 0.055), utanSkugga(sak(ihop(langt), 0.055)), rygg, ...this.lov);
  }

  // ---------- Tidens gång ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  get kor() {
    return this.t >= BILD.ivag;
  }
  /** Kameran har kommit fram på andra sidan stammen. Resten av scenen spelas i kapitlet. */
  get ankomst() {
    return this.kor ? this.fram : null;
  }
  get slut() {
    return this.kor && (!this.fram || this.fram.slut);
  }
  get skylt() {
    return !!this.ankomst?.skylt;
  }
  hoppa(helt = false) {
    this.t = Math.max(this.t, BILD.ivag);
    this.fram?.hoppa(helt);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    // Kameran är bakom den stora boken, och bilden är helt mörk. Då byts världen.
    if (this.kor) return void this.fram?.steg(dt);
    tiden.value = t;
    this.ljuset(t);
    this.hundarna(t, dt);
    this.karnorna(t, dt);
    this.noterna(t);
    this.rok.steg(dt);
    this.kameran(t, bredd / hojd);
    this.ljuden();
  }

  /** Kvällen: guld, sedan rött och lila när solen sjunker, och till sist nattens blå. */
  private ljuset(t: number) {
    const kv = t < BILD.solen ? 0.25 * mjuk(t, 1, 5) : blanda(0.72, 1.1, mjuk(t, BILD.solen, NERE)) + 0.9 * mjuk(t, NERE - 0.2, 10.6), hojd = t < BILD.solen ? 0.3 : blanda(0.062, -0.075, mjuk(t, BILD.solen - 0.6, NERE + 0.3));
    this.u.kv.value = kv;
    this.u.sol.value.set(Math.sin(SOLEN), hojd, Math.cos(SOLEN)).normalize();
    const c = (a: string, b: string, n: string) => new THREE.Color(a).lerp(new THREE.Color(b), klam(kv)).lerp(new THREE.Color(n), klam(kv - 1));
    this.luft.color.copy(c('#fff0d8', '#ffc9c0', LANDSKAP.skog.luft[0]));
    this.luft.groundColor.copy(c('#c79a62', '#7a5a86', LANDSKAP.skog.luft[1]));
    this.luft.intensity = blanda(1.5, 1.12, klam(kv * 0.6));
    (this.scen.fog as THREE.Fog).color.copy(c('#f6cf9a', '#d9848a', LANDSKAP.skog.dis));
    // När solen är borta tar månen över, från andra hållet.
    const mane = t > NERE + 0.35;
    this.sol.color.set(mane ? LANDSKAP.skog.sol[0] : '#ffc27a').lerp(new THREE.Color('#ff8f5a'), mane ? 0 : klam(kv));
    this.sol.intensity = mane ? 1.5 * mjuk(t, NERE + 0.35, 10) : 2.8 * (1 - mjuk(t, NERE - 0.9, NERE + 0.35));
    this.sol.target.position.set(0, 0, t < BILD.solen ? 2 : 0);
    if (mane) this.sol.position.set(-12, 26, -8);
    else if (t < BILD.solen) this.sol.position.set(-11, 10, 20);
    else this.sol.position.set(-6, 6.4, 25);
  }

  private hundarna(t: number, dt: number) {
    this.hundar.forEach((d, i) => {
      const { f, ror } = d, nu = VAGAR[i].findLast((b) => t >= b.fran)!, q = klam((t - nu.fran) / (nu.till - nu.fran)), aktiv = t < nu.till, steg = Math.max(dt, 1e-3), fore = d.p.clone();
      // De sätter fart mjukt och går sedan jämnt.
      const plats = nu.k.getPointAt(klam(nu.hopp ? q : q < 0.2 ? q * q * 2.8 : 0.112 + (q - 0.2) * 1.11));
      if (nu.hopp) plats.y += nu.hopp * 4 * q * (1 - q);
      const langd = Math.hypot(plats.x - fore.x, plats.z - fore.z), hoppar = aktiv && !!nu.hopp, gar = aktiv && !nu.hopp && langd > 1e-4 && langd < 0.5;
      d.p.copy(plats);
      if (d.luft && !hoppar) ljud.duns(i ? 0.24 : 0.12, 'tass-gras');
      d.luft = hoppar;
      const mal = nu.vrid && hoppar ? blanda(...nu.vrid, mjuk(q, 0.05, 0.95)) : gar ? Math.atan2(plats.x - fore.x, plats.z - fore.z) : t < BILD.solen ? ATER[i] : t < VANDER[i] ? SOLEN : P + (i ? 0.15 : -0.2);
      if (t >= BILD.solen && t - dt < BILD.solen) f.g.rotation.y = SOLEN;
      const vrid = Math.atan2(Math.sin(mal - f.g.rotation.y), Math.cos(mal - f.g.rotation.y)), svang = vrid * Math.min(1, dt * (hoppar ? 30 : 10));
      f.g.rotation.y += svang;
      f.g.position.copy(plats);
      // De äter, tittar på varandra, och den stora försöker se kärnan i sin egen panna.
      const ater = mellan(t, -0.6, UPP + i * 0.12, 0.14), van = this.hundar[i ? 0 : 1].p, motVan = Math.atan2(van.x - plats.x, van.z - plats.z) - f.g.rotation.y, tuggar = Math.sin(t * 13 + i * 2) * 0.12 * ater;
      let sida = 0, upp = 0;
      if (t < BILD.solen) {
        const ser = mjuk(t, UPP + 0.4 + i * 0.1, UPP + 0.8);
        sida = motVan * ser;
        upp = (i ? -0.16 : 0.24) * ser + 0.34 * mellan(t, UPP - 0.05 + i * 0.12, UPP + 0.55, 0.16);
        // Den lilla drar in luft före nysningen, och den stora tittar uppåt efteråt.
        if (!i) upp += 0.42 * mellan(t, NYSER - 0.62, NYSER + 0.02, 0.24);
        else {
          // Sedan tittar den rakt in i kameran.
          const hit = mjuk(t, LANDAR + 0.62, LANDAR + 0.9);
          upp = blanda(upp + 0.6 * mjuk(t, LANDAR + 0.1, LANDAR + 0.3), -0.2, hit);
          sida = blanda(sida, -ATER[1] * 0.86, hit);
        }
      } else if (t < VANDER[i]) {
        // De spetsar öronen när det visslar, och vänder på huvudet före kroppen.
        const hor = mjuk(t, VISSLAR + 0.08 + i * 0.12, VISSLAR + 0.34 + i * 0.12);
        sida = (i ? -0.95 : 0.95) * hor + (1 - hor) * (i ? -0.5 : 0.5) * mellan(t, 6, 7, 0.3);
        upp = 0.12 * (1 - hor) + 0.3 * hor;
      } else if (!gar) (upp = 0.16), (sida = motVan * 0.7 * mellan(t, 8.4, 8.95, 0.16));
      ror.steg({ fart: gar ? Math.min(0.7, langd / steg / 6.5) : 0, vy: hoppar ? (plats.y - fore.y) / steg : 0, luft: hoppar, svang: (svang / steg) * 0.5, nosar: ater * (i ? 1 : 0.66), ligger: gar ? 0.16 : 0, titta: gar || ater > 0.5 ? null : { sida: Math.atan2(Math.sin(sida), Math.cos(sida)), upp: upp + tuggar } }, dt);
      f.huvud.rotation.x += tuggar;
    });
  }

  /** Var fästet är i världen just nu, och hur en kärna ligger an mot det. */
  private satt(g: THREE.Object3D, i: number, { p, n }: Faste, vrid: number) {
    const { huvud } = this.hundar[i].f;
    huvud.updateWorldMatrix(true, false);
    g.position.copy(p).applyMatrix4(huvud.matrixWorld);
    g.quaternion.setFromRotationMatrix(huvud.matrixWorld).multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), vrid));
  }
  private karnorna(t: number, dt: number) {
    const STOR = 0.62;
    this.karnor.forEach((q, i) => {
      const { g } = q, hund = this.hundar[i];
      g.visible = t > UPP - 0.35;
      g.scale.setScalar(STOR * (i ? 0.76 : 0.8));
      if (t < TAPPAR[i] && (i || t < NYSER)) return this.satt(g, i, hund.nos, i ? 0.35 : -0.3);
      // Den lillas kärna flyger i en båge till den storas panna och klistrar fast där.
      if (!i && t < LANDAR) {
        const f = (t - NYSER) / (LANDAR - NYSER);
        if (f - dt / (LANDAR - NYSER) <= 0) this.satt(g, 0, hund.nos, -0.3), q.p.copy(g.position);
        this.satt(g, 1, this.hundar[1].panna, 1.2);
        g.position.lerpVectors(q.p, g.position.clone(), f).y += Math.sin(f * P) * 0.75;
        g.rotateX(f * 14);
        return;
      }
      if (!i && t < TAPPAR[0]) return this.satt(g, 1, this.hundar[1].panna, 1.2 + 0.35 * Math.exp(-(t - LANDAR) * 6) * Math.sin((t - LANDAR) * 30));
      // De trillar av och blir liggande i gräset.
      if (!q.fart.y && !q.ligger) (q.p.copy(g.position), q.fart.set(i ? 0.5 : -0.4, 1.3, -0.5));
      if (!q.ligger) {
        q.fart.y -= 11 * dt;
        q.p.addScaledVector(q.fart, dt);
        g.rotation.x += dt * 9;
        if (q.p.y < 0.1) (q.p.y = 0.1), q.fart.y < -1.2 ? q.fart.set(q.fart.x * 0.5, -q.fart.y * 0.35, q.fart.z * 0.5) : ((q.ligger = true), g.rotation.set(P / 2, 0, i));
      }
      g.position.copy(q.p);
    });
    // Smulor medan de äter.
    this.smul -= dt;
    if (t < UPP && this.smul <= 0) {
      this.smul = 0.11;
      const s = Math.floor(t * 9) % 2 ? 1 : -1;
      this.rok.puff(new THREE.Vector3(KLYFTA[0] + s * 0.34, 0.45, KLYFTA[2]), [s * (0.6 + slump(t, 1)), 1.6 + slump(t, 2), (slump(t, 3) - 0.3) * 1.4], 0.05 + slump(t, 4) * 0.05, 0.5, slump(t, 5) > 0.5 ? '#ffd37c' : '#f79a34');
    }
  }
  /** Visslingen syns också: tre noter som svävar ut från skogen, förbi kameran och fram till hundarna. */
  private noterna(t: number) {
    this.noter.forEach((n, i) => {
      const f = klam((t - VISSLAR - 0.1 - i * 0.22) / 1.7);
      n.visible = f > 0 && f < 1;
      n.position.set(blanda(1.1 - i * 0.35, -0.3 + i * 0.35, f) + Math.sin(t * 2.4 + i) * 0.1, 1.55 + i * 0.16 + Math.sin(f * P) * 0.5 + Math.sin(t * 5 + i * 2) * 0.08, blanda(-2.7, 2, f));
      n.rotation.set(0, P, Math.sin(t * 4 + i) * 0.22);
      n.scale.setScalar((0.2 + 0.42 * f) * mjuk(f, 0, 0.14) * (1 - mjuk(f, 0.8, 1)) + 0.001);
    });
  }

  private kameran(t: number, form: number) {
    const k = this.kam, forst = t < BILD.solen;
    this.lov.forEach((r) => (r.visible = !forst));
    const nycklar: Nyckel[] = forst
      ? [[-1, [1.9, 3.1, 20.6], [-0.5, 3.5, 0]], [0, [1.75, 2.95, 19.6], [-0.45, 3.4, 0]], [2.05, [0.7, 1.36, 11.1], [0.12, 0.92, 6.4]], [3.4, [0.42, 1.22, 10.35], [0.14, 0.86, 6.4]], [BILD.solen, [0.3, 1.18, 10.05], [0.22, 0.88, 6.4]]]
      : [[BILD.solen, [1.72, 1.12, -4.5], [-0.1, 1.72, 4]], [8.2, [1.5, 1.08, -3.7], [-0.12, 1.5, 4]], [9.5, [1.75, 1.1, -5.2], [0.15, 1.2, 1.4]], [10.35, [1.5, 1.15, -8.3], [0.75, 1.05, -1.6]], [BILD.ivag, [-0.62, 1.2, -9.35], [-0.86, 1.2, -6.9]]];
    const [p, m] = akning(nycklar, t);
    // På en smal skärm backar kameran från det den tittar på, men aldrig in i en stam.
    const bort = forst ? Math.max(1, 1.5 / form) : 1;
    k.fov = (forst ? 36 : 40) * (forst ? 1 : klam(1.6 / form, 1, 1.5));
    k.position.set(...blanda3(m, p, bort));
    k.lookAt(...m);
    k.aspect = form;
    k.updateProjectionMatrix();
  }

  private ljuden() {
    const [liten, stor] = this.hundar, plopp = (hz: number) => spela('plopp', { styrka: 0.34, fart: hz / 220 }) || (tonen(hz, hz * 2.3, 0.09, { typ: 'sine', styrka: 0.24 }), brus(0.03, 2600, 0.2));
    // De tuggar i otakt, den lilla ljusare och till vänster.
    for (let i = 0; i < 9; i++) this.en(`mums${i}`, 0.12 + i * 0.21, () => spela('mums', { styrka: 0.32, fart: i % 2 ? 1.2 : 0.86, pan: i % 2 ? -0.3 : 0.3 }) || (brus(0.05, i % 2 ? 1500 : 850, 0.3), tonen(i % 2 ? 250 : 150, i % 2 ? 170 : 100, 0.06, { typ: 'sine', styrka: 0.1 })));
    this.en('upp', UPP, () => plopp(330));
    this.en('upp2', UPP + 0.12, () => plopp(210));
    this.en('andas', NYSER - 0.6, () => [0, 0.2, 0.36].forEach((om) => ljud.snus(om)));
    this.en('nyser', NYSER, () => (liten.ror.skall(), spela('snus', { styrka: 0.55, fart: 1.7 }), brus(0.2, 5200, 0.5), tonen(980, 420, 0.16, { typ: 'sawtooth', styrka: 0.09 }), tonen(700, 1500, 0.4, { typ: 'sine', styrka: 0.05, om: 0.06 })));
    this.en('landar', LANDAR, () => (plopp(420), tonen(180, 90, 0.12, { typ: 'sine', styrka: 0.26 })));
    this.en('voff', 4.3, () => (ljud.skall(true, 0, 0.5), liten.ror.skall()));
    // Kvällens sista fågel sjunger när solen går ner.
    this.en('nere', NERE - 1.4, () => (spela('fagel', { styrka: 0.14, fart: 0.8, pan: 0.4, dovt: 2600 }), [196, 247, 294].forEach((h, i) => tonen(h, h, 2.2, { typ: 'sine', styrka: 0.05, om: i * 0.25, ren: true }))));
    this.en('vissling', VISSLAR, () => ljud.vissling(0, 1.1));
    TAPPAR.forEach((s, i) => this.en(`tapp${i}`, s + 0.5, () => ljud.steg('gras', 0.16)));
    this.en('voff2', 8.55, () => (ljud.skall(false, 0, 0.35), stor.ror.skall()));
  }
  stang() {
    this.fram?.stang();
    slapp(this.scen);
    this.rok.m.dispose();
  }
}
