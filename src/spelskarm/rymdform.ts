import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Rymd } from '../regler/rymd';
import type { Solcell } from './bilform';
import type { Bilden } from './kapitelvy';
import type { Manmark } from './manmark';
import type { Avtryck, Stoft } from './stoft';
import type { Varldsvy } from './varldsvy';
import { boll, farga, glsl, ihop, kantad, kontur, malat, malatMaterial, pa, piller, prick, ror, sak, slump, svarv, tiden } from './former';
import { mala, nat, type Falt } from './mjuk';
import { VEMFARG } from './ringar';

/** Former som månen är full av: mjuka stjärnor, runda stenar som svävar, stjärnstoft och allt som glittrar. */
type G = THREE.BufferGeometry;
export type P3 = [number, number, number];
const { sin, cos, abs, max, min, hypot, PI, sqrt, exp } = Math;
export const klam = (v: number, a = 0, b = 1) => max(a, min(b, v));
/** Sant högst 60 gånger i sekunden, så att det som yr är lika tätt på alla skärmar. */
export const tick = (t: number, dt: number) => Math.floor(t * 60) > Math.floor((t - dt) * 60);
export const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
export const mellan = (a: number, b: number, f: number) => a + (b - a) * f;
/** Närmar sig målet lika fort på alla skärmar. */
export const mot = (nu: number, mal: number, dt: number, fart: number) => nu + (mal - nu) * (1 - exp(-dt * fart));

/** Det som alla delar av månens bild delar på. `efter` körs när hundarna och kameran står på sin plats. */
export interface Man { vy: Varldsvy; r: Rymd; mark: Manmark; gnistor: Gnistor; stoft: Stoft; spar: Avtryck; lampa: Lampa; /** Det som finns under var och en av hundarna. Det kan vara en sten som rör sig. */ golv: Jamn; /** Månbilens solcell. Kåda står på den i bilen, och sedan bär han den som ett tak. */ lock: Solcell; efter: ((bild: Bilden, t: number, dt: number) => void)[] }
/** Färgerna på månen. Ljus och skugga är samma som i marken. */
export const MAN = { ljus: '#d9dbe8', yta: '#c3c5d6', skugga: '#8f91aa', djup: '#5d5f80', natt: '#141329', citron: '#ffe45c', guld: '#ffc933', vit: '#fffaf0' } as const;
export const CITRON = new THREE.Color(MAN.citron), VITT = new THREE.Color('#ffffff'), BLATT = new THREE.Color(VEMFARG.skall), GULT = new THREE.Color(VEMFARG.klibb), SKALLJUS = new THREE.Color('#a9d8ff');

/** Ett märke som visar vart någon ska. Det bleknar där det ligger innan det visar sig på nästa plats, så att det aldrig hoppar dit. */
export class Marke {
  /** Hur mycket det syns, 0 till 1. */
  syns = 0;
  constructor(public pa: number) {}
  /** Platsen som gäller, eller null när inget ska visas. */
  steg(vill: number | null, dt: number): number {
    if (vill !== null && this.syns < 0.05) this.pa = vill;
    return (this.syns = mot(this.syns, vill === this.pa ? 1 : 0, dt, vill === this.pa ? 9 : 15));
  }
}
/** Reglerna går i fasta steg. Den här ger mellanlägena, så att sakerna rör sig lika jämnt som hundarna. */
export class Jamn {
  private forr: number[];
  private nu: number[];
  private n: number;
  constructor(private r: Rymd, private las: () => number[]) {
    this.forr = this.nu = las();
    this.n = r.antal;
  }
  lage(andel: number): number[] {
    const hopp = this.r.antal - this.n;
    if (hopp) {
      const nya = this.las();
      this.forr = hopp === 1 ? this.nu : nya.map((v, i) => v - (v - this.nu[i]) / hopp);
      this.nu = nya;
      this.n = this.r.antal;
    }
    return this.nu.map((v, i) => mellan(this.forr[i], v, andel));
  }
}

// ---------- Allt som glittrar ----------
const MAX = 1100;
interface Flygande { p: P3; v: P3; s: number; f: THREE.Color; t: number; liv: number }
/** Stjärnstoft och små ljus i ett enda ritanrop. Den som vill lysa säger till i varje bild, och det som skickas iväg slocknar av sig själv. */
export class Gnistor {
  readonly m: THREE.Points;
  private lage = new Float32Array(MAX * 3);
  private farg = new Float32Array(MAX * 4);
  private storlek = new Float32Array(MAX);
  private n = 0;
  private flyger: Flygande[] = [];
  constructor() {
    const g = new THREE.BufferGeometry(), hojd = { value: 1080 }, matt = new THREE.Vector2();
    g.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('farg', new THREE.BufferAttribute(this.farg, 4)).setAttribute('storlek', new THREE.BufferAttribute(this.storlek, 1));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { hojd },
      vertexShader: 'uniform float hojd;attribute vec4 farg;attribute float storlek;varying vec4 vF;void main(){vF=farg;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(220.,storlek*projectionMatrix[1][1]*hojd*.5/max(.1,-mv.z));}',
      fragmentShader: `varying vec4 vF;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),karna=1.-smoothstep(.1,.3,r),glod=pow(max(0.,1.-r),2.4);
vec2 k=abs(q);float kors=max(0.,1.-k.x*8.)*max(0.,1.-k.y*1.1)+max(0.,1.-k.y*8.)*max(0.,1.-k.x*1.1);
float a=(karna+glod*.42+kors*.55)*vF.a;if(a<.004)discard;
gl_FragColor=vec4(mix(vF.rgb,vec3(1.,.99,.93),karna*.6),min(1.,a));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 4;
    this.m.onBeforeRender = (r) => void (hojd.value = r.getDrawingBufferSize(matt).y);
  }
  lagg(x: number, y: number, z: number, s: number, f: THREE.Color, a = 1) {
    if (this.n >= MAX || a <= 0) return;
    const n = this.n++;
    this.lage.set([x, y, z], n * 3);
    this.farg.set([f.r, f.g, f.b, a], n * 4);
    this.storlek[n] = s;
  }
  /** Ett glitter som far iväg, saktar in och slocknar. */
  skicka(p: P3, v: P3, s: number, f: THREE.Color, liv: number) {
    if (this.flyger.length < 420) this.flyger.push({ p: [...p], v: [...v], s, f, t: 0, liv });
  }
  /** Ett skur åt alla håll. */
  skur(p: P3, antal: number, kraft: number, s: number, f: THREE.Color, liv = 1.4) {
    for (let i = 0; i < antal; i++) {
      const y = 1 - (2 * (i + 0.5)) / antal, a = i * 2.39996 + p[0], r = sqrt(1 - y * y), k = kraft * (0.45 + slump(i, p[2]) * 0.75);
      this.skicka(p, [cos(a) * r * k, y * k, sin(a) * r * k], s * (0.6 + slump(i, 5) * 0.8), f, liv * (0.6 + slump(i, 7) * 0.7));
    }
  }
  /** Sist i varje bild. */
  klart(dt: number) {
    for (let i = this.flyger.length; i--; ) {
      const q = this.flyger[i], broms = exp(-dt * 1.7);
      q.t += dt;
      if (q.t >= q.liv) {
        this.flyger.splice(i, 1);
        continue;
      }
      for (let k = 0; k < 3; k++) (q.p[k] += q.v[k] * dt), (q.v[k] *= broms);
      const f = q.t / q.liv;
      this.lagg(...q.p, q.s * (1 - f * 0.5), q.f, min(1, (1 - f) * 1.8));
    }
    const g = this.m.geometry;
    g.setDrawRange(0, this.n);
    this.m.visible = this.n > 0;
    for (const namn of ['position', 'farg', 'storlek']) g.attributes[namn].needsUpdate = true;
    this.n = 0;
  }
}

/** Månens enda riktiga lampa. Den flyttar till det som lyser starkast nära hundarna, och slocknar mjukt på vägen. */
export class Lampa {
  readonly m = new THREE.PointLight('#ffc255', 0, 26, 0.7);
  private mal = new THREE.Vector3();
  private bast = 0;
  private nu = 0;
  /** Ropas i varje bild av allt som lyser. */
  vid(p: P3, styrka: number) {
    if (styrka > this.bast) (this.bast = styrka), this.mal.set(...p);
  }
  klart(dt: number) {
    const flytt = this.bast > 0 && this.mal.distanceTo(this.m.position) > 4;
    this.nu = mot(this.nu, flytt ? 0 : this.bast, dt, flytt ? 9 : 5);
    if (!flytt || this.nu < 0.03) this.m.position.copy(this.mal);
    this.m.intensity = this.nu * 5.6;
    this.bast = 0;
  }
}

/** Ett band av stjärnstoft som alltid vänder bredsidan mot kameran. Kanterna är mjuka, och ljuset rinner längs det. */
export class Band {
  readonly m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private lage: Float32Array;
  private farg: Float32Array;
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  constructor(readonly n: number, styrka = 1, fart = 1) {
    const u = new Float32Array(n * 4), index: number[] = [], g = new THREE.BufferGeometry();
    this.lage = new Float32Array(n * 6);
    this.farg = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      u.set([-1, i / (n - 1), 1, i / (n - 1)], i * 4);
      if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('farg', new THREE.BufferAttribute(this.farg, 4)).setAttribute('u', new THREE.BufferAttribute(u, 2)).setIndex(index);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, styrka: { value: styrka }, fart: { value: fart } },
      vertexShader: 'attribute vec4 farg;attribute vec2 u;varying vec4 vF;varying vec2 vU;void main(){vF=farg;vU=u;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float tid,styrka,fart;varying vec4 vF;varying vec2 vU;
void main(){float k=abs(vU.x),mitt=1.-smoothstep(0.,.42,k),ut=1.-smoothstep(.35,1.,k);
float strim=.72+.28*sin(vU.y*26.-tid*4.*fart+vU.x*2.6)*sin(vU.y*9.+tid*1.3*fart+vU.x*4.);
gl_FragColor=vec4(mix(vF.rgb,vec3(1.,.99,.9),mitt*.6),vF.a*styrka*(ut*.55*strim+mitt*.45));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
  }
  /** mitt är en punkt per led. bredd ger halva bredden och farg färgen och hur tätt det är. */
  satt(mitt: THREE.Vector3[], bredd: (f: number) => number, farg: (f: number) => readonly [THREE.Color, number], kam: THREE.Vector3) {
    const { a, b, n } = this;
    for (let i = 0; i < n; i++) {
      const p = mitt[i], f = i / (n - 1), w = bredd(f), [c, tat] = farg(f);
      a.subVectors(mitt[min(n - 1, i + 1)], mitt[max(0, i - 1)]).normalize();
      b.subVectors(kam, p).cross(a).normalize().multiplyScalar(w);
      this.lage.set([p.x - b.x, p.y - b.y, p.z - b.z, p.x + b.x, p.y + b.y, p.z + b.z], i * 6);
      this.farg.set([c.r, c.g, c.b, tat, c.r, c.g, c.b, tat], i * 8);
    }
    this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.farg.needsUpdate = true;
  }
}
/** En mjuk kurva genom några få punkter, i så många steg som bandet behöver. */
export function kurvan(punkter: THREE.Vector3[], n: number) {
  const k = new THREE.CatmullRomCurve3(punkter, false, 'centripetal');
  return Array.from({ length: n }, (_, i) => k.getPoint(i / (n - 1)));
}

// ---------- Stjärnan ----------
const RUNT = 60, UT = 15;
/** Stjärnans rundade uddar: hur långt ut kanten går i en viss riktning. 0 är rakt upp. */
const udd = (a: number) => 0.64 + 0.36 * (0.5 + 0.5 * cos(5 * a)) ** 1.25;
/** Hur stjärnan mår just nu. Allt går från 0 till 1 om inget annat står. */
export interface Humor { /** Uddarna slokar. */ slok: number; /** Sträcker på sig. */ strack: number; /** Andningen, −1 till 1. */ andas: number; /** Vinkar med sidouddarna. */ vinkar: number }
/** En mjuk stjärna, som en uddig kudde. Hörnen räknas om när den slokar, andas och sträcker på sig, så att allt sitter ihop. */
export class Kudde {
  readonly g: THREE.Group;
  /** Hur starkt den lyser, 0 till 1. */
  readonly ljus = { value: 0 };
  /** Hur mycket av den som försvinner i mörkret, 0 till 1. */
  readonly dis = { value: 0 };
  private bas: number[] = [];
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  /** Med `klar` syns den lika tydligt hur långt bort den än är. */
  constructor(readonly r: number, kant: number, readonly tjock = 0.4, klar = false) {
    const index: number[] = [], n = RUNT * (UT + 1), farg = new Float32Array(n * 3).fill(1);
    for (let s = 0; s <= UT; s++) for (let k = 0; k < RUNT; k++) {
      const v = (s / UT) * PI, a = (k / RUNT) * 2 * PI, q = max(0.002, sin(v)) ** 0.8, R = udd(a) * q;
      this.bas.push(sin(a) * R, cos(a) * R, cos(v) * tjock * (1 - 0.34 * q * ((udd(a) - 0.64) / 0.36)));
      if (s < UT) index.push(s * RUNT + k, s * RUNT + ((k + 1) % RUNT), (s + 1) * RUNT + k, s * RUNT + ((k + 1) % RUNT), (s + 1) * RUNT + ((k + 1) % RUNT), (s + 1) * RUNT + k);
    }
    this.lage = new Float32Array(n * 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('color', new THREE.BufferAttribute(farg, 3)).setIndex(index);
    this.forma({ slok: 0, strack: 0, andas: 0, vinkar: 0 }, 0);
    this.g = new THREE.Group();
    const m = new THREE.Mesh(this.geo, malatMaterial('stjarna', `float hojd=vQ.y/stor;
vec3 slackt=mix(${glsl('#7c7f9f')},${glsl('#b9bcd2')},smoothstep(-.9,.9,hojd+n3(vQ*1.4/stor)*.5-.25)),tand=mix(${glsl('#ffbe35')},${glsl('#fff08a')},smoothstep(-.95,.55,hojd));
diffuseColor.rgb=mix(slackt,tand,ljus);
totalEmissiveRadiance+=tand*ljus*ljus*.42;`, { huvud: 'uniform float ljus,stor,dis;\n', uniformer: { ljus: this.ljus, stor: { value: this.r }, dis: this.dis } })), k = new THREE.Mesh(this.geo, kontur(kant)), malas = m.material.onBeforeCompile;
    m.material.onBeforeCompile = (s, r) => {
      malas.call(m.material, s, r);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,${glsl('#1b1a38')},dis);\n#include <opaque_fragment>`);
    };
    m.material.fog = !klar;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    this.g.add(m, k);
  }
  /** Var framsidan är på en plats, räknat i stjärnans radie. */
  yta(x: number, y: number): number {
    const a = Math.atan2(x, y), q = klam(hypot(x, y) / udd(a)), v = Math.asin(min(1, q ** 1.25));
    return cos(v) * this.tjock * (1 - 0.34 * q * ((udd(a) - 0.64) / 0.36)) * this.r;
  }
  forma(h: Humor, t: number) {
    const { bas, lage, r } = this;
    for (let i = 0; i < bas.length; i += 3) {
      let x = bas[i], y = bas[i + 1], z = bas[i + 2];
      // Toppen viker sig åt sidan och framåt som en luva, och sidouddarna hänger.
      const topp = klam((y - 0.42) / 0.58), sida = klam((abs(x) - 0.42) / 0.55) * klam(1 - abs(y) * 0.9), fot = klam((-y - 0.35) / 0.5);
      x += h.slok * topp * topp * 0.5;
      z += h.slok * topp * topp * 0.24;
      y -= h.slok * (topp * topp * 0.4 + sida * sida * 0.34);
      z += h.slok * sida * 0.1;
      y += h.vinkar * sida * (0.3 + 0.22 * sin(t * 7 + (x > 0 ? 0 : 1.3)));
      y *= 1 + 0.1 * h.strack - 0.04 * h.slok;
      x *= 1 + 0.04 * h.slok + 0.05 * h.strack * fot;
      const luft = 1 + h.andas * 0.045 * (1 - 0.6 * max(topp, sida));
      lage[i] = x * r * (1 + (luft - 1) * 0.4);
      lage[i + 1] = y * r;
      lage[i + 2] = z * r * (1 + (luft - 1) * 2.2);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    const n = this.geo.attributes.normal;
    // Mitt fram och mitt bak möts alla hörn i en punkt.
    for (let k = 0; k < RUNT; k++) n.setXYZ(k, 0, 0, 1), n.setXYZ(UT * RUNT + k, 0, 0, -1);
    n.needsUpdate = true;
    this.geo.setAttribute('kontur', n);
  }
}

export type Min = 'trumpen' | 'glad' | 'gapar' | 'lugn';
let ansikten = 0;
/** Ansiktet på en stjärna: ögon som öppnas ett i taget, kinder och en mun som ändrar sig. */
export class Ansikte {
  readonly g = new THREE.Group();
  /** Var och en blinkar i sin egen takt. */
  private fas = (ansikten++ * 0.37) % 1;
  private blick = [0, 0];
  private ogon: { oga: THREE.Group; lock: THREE.Object3D; brun: THREE.Object3D; nu: number }[] = [];
  private munnar = new Map<Min, THREE.Object3D>();
  private kinder: THREE.Mesh;
  constructor(k: Kudde, medBryn = false) {
    const r = k.r, y = 0.06 * r, isar = 0.27 * r, s = r * 0.115, SVART = '#2b1c29';
    for (const sida of [-1, 1]) {
      const oga = new THREE.Group(), lock = sak(ror([[-s * 1.05, 0, 0], [-s * 0.5, -s * 0.42, s * 0.22], [s * 0.5, -s * 0.42, s * 0.22], [s * 1.05, 0, 0]], s * 0.2, SVART, 10, 6), 0);
      oga.add(new THREE.Mesh(ihop([pa(boll(s, SVART, 16), 0, 0, 0, [0, 0, 0], [0.86, 1.28, 0.42]), pa(boll(s * 0.34, '#ffffff', 10), s * 0.26, s * 0.52, s * 0.34, [0, 0, 0], [1, 1.1, 0.5]), pa(boll(s * 0.15, '#ffffff', 8), -s * 0.24, -s * 0.44, s * 0.38, [0, 0, 0], [1, 1, 0.5])]), malat));
      const z = k.yta((sida * isar) / r, y / r);
      for (const o of [oga, lock]) o.position.set(sida * isar, y, z + s * 0.1), (o.rotation.y = sida * 0.24);
      const brun = sak(pa(piller(s * 0.17, s * 1.25, SVART), 0, 0, 0, [0, 0, PI / 2]), 0);
      brun.position.set(sida * isar * 1.02, y + s * 2, z + s * 0.06);
      brun.visible = medBryn;
      this.g.add(oga, lock, brun);
      this.ogon.push({ oga, lock, brun, nu: 0 });
    }
    const my = -0.17 * r, mz = k.yta(0, my / r) + s * 0.06, bage = (b: number, h: number, tj = 0.19) => ror([[-b, h, 0], [-b * 0.5, h * 0.25, s * 0.14], [0, 0, s * 0.18], [b * 0.5, h * 0.25, s * 0.14], [b, h, 0]], s * tj, SVART, 14, 6);
    const mun: [Min, G][] = [['trumpen', bage(s * 0.62, -s * 0.36)], ['glad', bage(s * 1, s * 0.62, 0.21)], ['lugn', bage(s * 0.55, s * 0.16)], ['gapar', ihop([pa(boll(s * 0.78, '#7a1f3a', 16), 0, 0, 0, [0, 0, 0], [0.82, 1.06, 0.3]), pa(boll(s * 0.42, '#f2788a', 12), 0, -s * 0.36, s * 0.14, [0, 0, 0], [1.1, 0.7, 0.4])])]];
    for (const [namn, g] of mun) {
      const m = new THREE.Mesh(g, malat);
      m.position.set(0, my, mz);
      m.visible = false;
      this.g.add(m);
      this.munnar.set(namn, m);
    }
    this.kinder = new THREE.Mesh(ihop([-1, 1].map((q) => pa(boll(s * 0.74, '#ff9a86', 14), q * isar * 1.62, y - s * 1.35, k.yta((q * isar * 1.62) / r, (y - s * 1.35) / r) - s * 0.02, [0, q * 0.5, 0], [1.15, 0.7, 0.16]))), malat);
    this.g.add(this.kinder);
  }
  /** oppna är hur öppna ögonen är, vänster först. sur sänker ögonbrynen mot mitten. */
  rita(t: number, dt: number, oppna: readonly [number, number], min_: Min, { ljus = 0, sur = 0, blick = [0, 0] as readonly [number, number] } = {}) {
    const blink = klam((abs(((t * (0.21 + 0.04 * this.fas) + this.fas) % 1) - 0.5) * 4.4 - 0.05) / 0.06);
    this.blick.forEach((nu, i) => (this.blick[i] = mot(nu, blick[i], dt, 9)));
    this.ogon.forEach((q, i) => {
      const sida = i ? 1 : -1;
      q.nu = mot(q.nu, oppna[i], dt, 9);
      const o = q.nu * (q.nu > 0.9 ? blink : 1);
      q.oga.visible = o > 0.14;
      q.oga.scale.y = max(0.1, o);
      q.lock.visible = !q.oga.visible;
      (q.oga.userData.x ??= q.oga.position.x), (q.oga.userData.y ??= q.oga.position.y);
      q.oga.position.x = q.oga.userData.x + this.blick[0];
      q.oga.position.y = q.oga.userData.y + this.blick[1];
      q.brun.rotation.z = sida * (0.1 + sur * 0.36);
      q.brun.position.y = (q.brun.userData.y ??= q.brun.position.y) - sur * 0.05 * abs(q.brun.userData.y);
    });
    this.munnar.forEach((m, namn) => (m.visible = namn === min_));
    const s = 0.55 + ljus * 0.45;
    this.kinder.scale.set(1, 1, 1);
    this.kinder.visible = ljus > 0.05;
    this.kinder.position.z = (s - 1) * 0.05;
  }
}

// ---------- Stenarna ----------
const TON = [MAN.ljus, MAN.yta, MAN.skugga, '#6d6f90'].map((f) => new THREE.Color(f)), KRITA = new THREE.Color('#eceef9');
/** Månsten i mjuka penseldrag: 0 är ljust, 1 i skugga och över 1 riktigt mörkt. Under 0 är det krita, som på alla överkanter. */
export function manton(f: number, x: number, y: number, z: number, ut = new THREE.Color()): THREE.Color {
  const q = f + (brus(x * 1.1, y * 1.3 + 3, z * 1.1) - 0.5) * 0.7 + (brus(x * 3.1, y * 3.1, z * 3.1) - 0.5) * 0.3;
  return q < 0 ? ut.copy(TON[0]).lerp(KRITA, klam(-q * 3)) : q < 0.5 ? ut.lerpColors(TON[0], TON[1], q * 2) : q < 1 ? ut.lerpColors(TON[1], TON[2], q * 2 - 1) : ut.lerpColors(TON[2], TON[3], klam(q - 1));
}
/** Målar en form som redan har sina riktningar, med en färg för varje hörn. */
export function malad(g: G, farg: (x: number, y: number, z: number) => THREE.Color): G {
  const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) farg(p.getX(i), p.getY(i), p.getZ(i)).toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3)).setAttribute('kontur', g.attributes.normal);
}
/** Konturen tunnas ut mellan höjderna upp och ner, så att ingen linje hänger löst där foten går ihop med marken. */
export function utanFot(g: G, ner: number, upp: number): G {
  const k = g.attributes.kontur.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = mjuk((p.getY(i) - ner) / (upp - ner)); k.setXYZ(i, k.getX(i) * f, k.getY(i) * f, k.getZ(i) * f); }
  return g.setAttribute('kontur', k);
}
/** Riktningar jämnt runt om en kula. */
const runtom = (i: number, n: number, nr: number) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + nr; return [cos(a) * sqrt(1 - y * y), y, sin(a) * sqrt(1 - y * y)] as const; };
/** En rund månsten med små mjuka kratrar. `platt` trycker ihop den på höjden. */
export function manssten(r: number, nr: number, { platt = 1, grovt = 0.085, ton = null as readonly [string, string, string] | null } = {}): G {
  // Runt midjan är den slät, för där sitter bandet.
  const gropar = Array.from({ length: 11 }, (_, i) => ({ n: runtom(i, 11, nr), w: 0.2 + slump(i, nr) * 0.24 })), slatt = (y: number, l: number) => mjuk((abs(y / l) - 0.2) / 0.22), djup = (x: number, y: number, z: number, l: number) => {
    let ut = 0, inne = 0;
    const s = slatt(y, l);
    if (!s) return [0, 0];
    for (const { n, w } of gropar) {
      const d = Math.acos(klam((x * n[0] + y * n[1] + z * n[2]) / l, -1, 1)) / w;
      if (d > 1.7) continue;
      ut += d < 1 ? -0.075 * (1 - d * d) : 0;
      ut += 0.026 * exp(-(((d - 1.08) / 0.2) ** 2));
      inne = max(inne, 1 - d);
    }
    return [ut * s, inne * s];
  };
  const falt: Falt = (x, y0, z) => { const y = y0 / platt, l = hypot(x, y, z) || 1e-3; return (l - r * (1 + (brus((x / l) * 1.7 + nr, (y / l) * 1.7, (z / l) * 1.7) - 0.5) * 0.11 * slatt(y, l) + djup(x, y, z, l)[0])) * min(1, platt * 1.15); };
  const g = nat(falt, [[-r * 1.2, -r * 1.2 * platt, -r * 1.2], [r * 1.2, r * 1.2 * platt, r * 1.2]], grovt * max(0.7, r));
  // Vanliga stenar är målade som marken. De som har egna färger, som osten, får dem i tre lager.
  if (!ton) return malad(g, (x, y0, z) => { const y = y0 / platt, l = hypot(x, y, z) || 1, inne = djup(x, y, z, l)[1]; return manton(0.34 - (y / l) * 0.8 + mjuk(inne * 3) * 0.75, x + nr, y, z, new THREE.Color()); });
  return mala(g, (x, y0, z) => {
    const y = y0 / platt, l = hypot(x, y, z) || 1, inne = djup(x, y, z, l)[1], f = y / l + (brus(x * 2.2, y * 2.2 + nr, z * 2.2) - 0.5) * 0.7;
    return inne > 0.12 ? ton[2] : f > 0.15 ? ton[0] : f > -0.55 ? ton[1] : ton[2];
  });
}
/** Bandet med prickar runt en sten, i färgen på den hund som kan ta tag i den. */
export function stenband(radie: (y: number) => number, y0: number, y1: number, farg: string, prickar = 14): G[] {
  const k = 0.055, m = (y0 + y1) / 2, ut = (y: number, d: number): [number, number] => [radie(y) + d, y];
  return [
    kantad(ihop([svarv([ut(y0 - k, -0.06), ut(y0 - k, 0.03), ut(y0, 0.03)], MAN.vit, 40), svarv([ut(y0, 0.03), ut(m, 0.04), ut(y1, 0.03)], farg, 40), svarv([ut(y1, 0.03), ut(y1 + k, 0.03), ut(y1 + k, -0.06)], MAN.vit, 40)]), 0.5),
    ...Array.from({ length: prickar }, (_, i) => { const a = (i / prickar) * PI * 2, n = new THREE.Vector3(sin(a), 0, cos(a)); return kantad(prick(n.clone().multiplyScalar(radie(m) + 0.04).setY(m), n, min(0.1, (y1 - y0) * 0.2), MAN.vit), 0); }),
  ];
}
/** Ett mjukt sken som ligger kvar runt något som lyser, i ett eget ritanrop. */
export function skenet(farg: string, s: number, styrka = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { styrka: { value: styrka } },
    // Alltid vänt mot kameran.
    vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float styrka;varying vec2 vU;void main(){float r=length(vU),a=pow(max(0.,1.-r),2.)*styrka;if(a<.003)discard;gl_FragColor=vec4(${glsl(farg)},a);
#include <colorspace_fragment>
}`,
  }));
  m.scale.setScalar(s);
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
/** Hur mycket något som snart är borta syns: i tre lugna steg, aldrig ett blink. */
export const trestegs = (f: number) => (f <= 0 ? 1 : f >= 1 ? 0 : [1, 0.62, 0.3][min(2, Math.floor(f * 3))]);
export { farga };
