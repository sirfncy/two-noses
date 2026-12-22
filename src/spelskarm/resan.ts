import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { angsblomma, blomform, boll, cyl, farga, ihop, lada, malat, pa, piller, ring, sak, slump, storblad, stra, tiden, vajande } from './former';
import { byggGravare, byggTraktor } from './fordon';
import { byggHandske } from './handske';
import { figur, Rorelse } from './hund';
import { ljud } from './ljud';
import { STAKET, Staket } from './staket';

type G = THREE.BufferGeometry;
type P3 = readonly [number, number, number];
const P = Math.PI;
const klam = (v: number) => Math.max(0, Math.min(1, v));
/** 0 före a, 1 efter b, mjukt däremellan. */
const mjuk = (t: number, a: number, b: number) => { const f = klam((t - a) / (b - a)); return f * f * (3 - 2 * f); };
/** Upp vid a, ner igen vid b. */
const mellan = (t: number, a: number, b: number, mjukt = 0.3) => mjuk(t, a, a + mjukt) * (1 - mjuk(t, b - mjukt, b));
const blanda = (a: number, b: number, f: number) => a + (b - a) * f;

/** När varje bild börjar, i sekunder: ylet, staketet, ut på åkern, ögonen i mörkret, hoppa upp, skallet och iväg. */
const BILD = { yl: 0, staket: 4.7, aker: 8.5, ogon: 11.9, upp: 15.9, skall: 21.1, ivag: 23.6 };
/** Hundarna springer på staketet tillsammans två gånger. Första gången spricker det, andra gången går det sönder. */
const SMALL = 7.62, BRAK = 8.95;
/** När kapitelskylten landar och när scenen är slut. */
const SKYLT = 27.8, SLUT = 31.2;
/** Staketet står längs z = 0. Trädgården ligger åt +z och åkern åt -z. */
/** Ladans dörr, och var traktorn sover, stannar och kör. */
const LADA = { z: -20, b: 6.6, h: 5.8 }, SOVER = -24.2, STANNAR = -14.5;
const HANDSKE: P3 = [0, 0, 9.6];

const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
/** Ut från gården, runt framför staketet och bort över åkern. */
const VAGEN = kurva([0, 0, STANNAR], [0.3, 0, -11.4], [3.2, 0, -7.6], [8.6, 0, -6.8], [13.6, 0, -10.4], [15.6, 0, -17], [15.8, 0, -28], [14.6, 0, -46], [12, 0, -74], [10, 0, -104]);

/** En bit av hundens väg. Med `traktor` räknas platserna från traktorn, som då bär hunden. */
interface Bit { fran: number; till: number; k: THREE.CatmullRomCurve3; hopp?: number; traktor?: boolean; /** Fart hela vägen fram, utan att bromsa. */ anfall?: boolean; /** Vart nosen pekar under hoppet, räknat från traktorns nos. */ mot?: number[] }
const bit = (fran: number, till: number, p: P3[], o: Partial<Bit> = {}): Bit => ({ fran, till, k: kurva(...p), ...o });
/** Så nära staketet kommer mitten av den lilla och den stora hunden när nosen slår i. */
const NARA = [0.66, 1];
/** Fram till staketet, två rusningar sida vid sida och ut genom hålet. s är sidan de håller sig på. */
const genomStaketet = (i: 0 | 1, s: number): Bit[] => {
  const z = NARA[i], ut: P3 = [s * 0.95, 0, -2.3];
  return [
    bit(5.5 + i * 0.2, 6.7 + i * 0.1, [[s * 1.9, 0, 8.7 + i * 0.2], [s * 1.7, 0, 6.2], [s * 1.15, 0, 4.4]]),
    bit(SMALL - 0.34, SMALL, [[s * 1.15, 0, 4.4], [s, 0, z]], { anfall: true }),
    bit(SMALL, SMALL + 0.4, [[s, 0, z], [s * 1.15, 0, 4.6]], { hopp: 0.34, mot: [P, P] }),
    bit(BRAK - 0.36, BRAK, [[s * 1.15, 0, 4.6], [s, 0, z]], { anfall: true }),
    bit(BRAK, BRAK + 0.55, [[s, 0, z], ut], { hopp: 0.3, mot: [P, P] }),
    bit(BRAK + 0.55, BRAK + 1.5, [ut, [s * 1.1, 0, -3.8], [s * 1.5, 0, i ? -5.8 : -6.2]]),
  ];
};
/** Hundarnas vägar: tillsammans genom staketet, och sedan den stora först upp på traktorn. */
const VAGAR: [Bit[], Bit[]] = [
  [
    ...genomStaketet(0, -1),
    bit(18.8, 19.75, [[-1.5, 0, -6.6], [0.6, 0, -7.4], [2.9, 0, -10], [3.7, 0, -12.8], [3.2, 0, -13.78]]),
    bit(19.95, 20.3, [[3.2, 0, -13.78], [1.3, 1.42, -13.78]], { hopp: 0.75, mot: [-1.5, -0.9, -0.1] }),
    bit(20.32, 20.8, [[1.3, 1.42, 0.72], [1.4, 2.7, 1.1], [0.95, 3.7, 1.55], [0.2, 3.75, 1.6], [-0.24, 3.03, 1.42]], { hopp: 0.05, traktor: true, mot: [0, -0.5, -1.3, -0.9, 0] }),
  ],
  [
    ...genomStaketet(1, 1),
    bit(18.1, 18.95, [[1.5, 0, -6.2], [2.8, 0, -8.6], [3.8, 0, -12.4], [3.35, 0, -13.78]]),
    bit(19.1, 19.46, [[3.35, 0, -13.78], [1.34, 1.42, -13.5]], { hopp: 0.7, mot: [-1.5, -0.8, 0] }),
    bit(19.5, 20, [[1.34, 1.42, 1], [1.55, 2.9, 0.6], [1.2, 3.75, -0.5], [0.5, 3.7, -1.2], [0, 2.86, -1.42]], { hopp: 0.05, traktor: true, mot: [0, 0, 0] }),
  ],
];

/** Dofterna från handsken: tre tunna slingor i husses färger som virvlar iväg genom staketet. */
class Doft {
  readonly g = new THREE.Group();
  private u = { t: { value: 0 }, fram: { value: 0 }, bak: { value: 0 } };
  constructor(vag: THREE.CatmullRomCurve3, varv: number, band: number) {
    for (const [n, farg] of ['#ffffff', '#7fb6ea', '#e6f2ff'].entries()) {
      const p = Array.from({ length: 261 }, (_, i) => {
        const f = i / 260, q = vag.getPointAt(f), r = vag.getTangentAt(f), a = f * varv + (n * 2 * P) / 3, v = 0.1 + 0.16 * klam(f * 14);
        return new THREE.Vector3(q.x + Math.cos(a) * v * -r.z, q.y + Math.sin(a) * v, q.z + Math.cos(a) * v * r.x);
      });
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 520, 0.055, 6), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { ...this.u, farg: { value: new THREE.Color(farg) }, fas: { value: n * 0.37 }, band: { value: band } },
        vertexShader: 'varying float vF;void main(){vF=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float t,fram,bak,fas,band;uniform vec3 farg;varying float vF;
void main(){float bit=smoothstep(.12,.4,abs(fract(vF*band-t*.9+fas)-.5)*2.);
float a=bit*(1.-smoothstep(fram-.06,fram,vF))*smoothstep(bak-.06,bak,vF);gl_FragColor=vec4(farg,a*.9);
#include <colorspace_fragment>
}`,
      }));
      m.frustumCulled = false;
      m.renderOrder = 2;
      this.g.add(m);
    }
  }
  rita(t: number, fram: number, bak: number) {
    this.u.t.value = t;
    this.u.fram.value = fram;
    this.u.bak.value = bak;
    this.g.visible = fram > 0;
  }
}

/** Rök och damm: mjuka bollar som växer och krymper bort. Ett enda ritanrop. */
class Rok {
  readonly m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshToonMaterial(), 60);
  private alla: { p: THREE.Vector3; v: THREE.Vector3; t: number; liv: number; s: number }[] = [];
  private n = 0;
  constructor() {
    this.m.frustumCulled = false;
    for (let i = 0; i < 60; i++) {
      this.alla.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, liv: 1, s: 0 });
      this.m.setColorAt(i, new THREE.Color('#fff'));
    }
  }
  puff(p: THREE.Vector3, v: P3, s: number, liv: number, farg: string) {
    const i = this.n++ % 60;
    Object.assign(this.alla[i], { t: 0, liv, s });
    this.alla[i].p.copy(p);
    this.alla[i].v.set(...v);
    this.m.setColorAt(i, new THREE.Color(farg));
    this.m.instanceColor!.needsUpdate = true;
  }
  steg(dt: number) {
    const o = new THREE.Matrix4();
    this.alla.forEach((q, i) => {
      q.t += dt;
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(1 - Math.min(1, dt * 1.6));
      const f = klam(q.t / q.liv), s = q.s * Math.sin(Math.sqrt(f) * P) + 1e-4;
      this.m.setMatrixAt(i, o.makeScale(s, s * 0.92, s).setPosition(q.p));
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Resan från Jätteträdgården till Storbygget, en halv minut. Hundarna ylar vid husses handske och hör honom vissla bakom staketet.
 * De nosar upp doften, slår tillsammans sönder staketet och hamnar på en åker, där något stort sover i en mörk lada. Det är traktorn.
 * Den vaknar, hundarna hoppar upp, skallet startar motorn och de kör iväg efter doften medan nästa kapitels skylt landar.
 */
export class Resan {
  static readonly langd = SLUT;
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  readonly lada = new THREE.Vector4(0, LADA.z, LADA.b / 2 + 0.5, 1);
  t = 0;
  readonly hundar;
  readonly traktor = byggTraktor();
  readonly staket = new Staket(19);
  private sol = new THREE.DirectionalLight('#ffe3b0', 2.5);
  /** Från handsken ut mellan två plankor, och sedan bort dit husse har gått. */
  private doft = new Doft(kurva([0, 0.6, HANDSKE[2] - 2.6], [0.5, 1.4, 5.2], [0.8, 1.1, 2.6], [0.93, 0.9, 0], [0.2, 1, -2.6], [-1.6, 1.7, -5.4], [-4.6, 3, -8]), 30, 9);
  private spar = new Doft(kurva([12.6, 1.9, -9], [15, 2.2, -15], [15.8, 2.4, -28], [14.6, 2.8, -46], [12, 3.4, -74]), 34, 11);
  private rok = new Rok();
  private noter: THREE.Group[] = [];
  private smasten;
  private gjort = new Set<string>();
  private kort = 0;
  private rokt = 0;
  /** Fjädringen: traktorn niger när någon hoppar upp. */
  private fjader = { v: 0, fart: 0 };
  private tradgard = new THREE.Group();
  private aker = new THREE.Group();
  private vete!: THREE.Object3D;

  constructor(karaktarer: readonly [Karaktar, Karaktar]) {
    const s = this.scen;
    s.fog = new THREE.Fog('#ffe2a4', 38, 150);
    s.add(new THREE.HemisphereLight('#fff4de', '#c79a62', 1.5), this.sol, this.sol.target, this.tradgard, this.aker, this.staket.g, this.doft.g, this.spar.g, this.rok.m, this.traktor.g);
    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(2048, 2048);
    this.sol.shadow.bias = -0.0008;
    this.sol.shadow.normalBias = 0.05;
    Object.assign(this.sol.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
    this.himlen();
    this.byggTradgard();
    this.byggAker();
    this.byggLada();
    // Småsten som skuttar när marken brummar.
    const sten = new THREE.InstancedMesh(boll(0.13, '#8a6238', 7), malat, 34);
    sten.castShadow = true;
    sten.frustumCulled = false;
    this.aker.add((this.smasten = sten));
    // Visslingen syns också: tre noter som svävar in över staketet.
    for (let i = 0; i < 3; i++) {
      const n = sak(ihop([pa(boll(0.2, '#3b8ee6', 12), 0, 0, 0, [0, 0, 0.35], [1.25, 0.85, 0.6]), pa(piller(0.045, 0.72, '#3b8ee6'), 0.2, 0.42, 0), pa(piller(0.055, 0.24, '#3b8ee6'), 0.32, 0.72, 0, [0, 0, -0.9])]), 0.04);
      this.noter.push(n);
      s.add(n);
    }
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), p = VAGAR[i][0].k.getPoint(0);
      s.add(f.g);
      f.g.position.copy(p);
      f.g.rotation.y = P;
      return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), p: p.clone(), luft: false, vy: 0, tassar: 0 };
    });
  }

  // ---------- Kulisserna ----------
  private himlen() {
    const topp = new THREE.Color('#7cc4e6'), mitt = new THREE.Color('#ffe2a4'), c = new THREE.Color();
    const himmel = new THREE.Mesh(farga(new THREE.SphereGeometry(180, 32, 24), (_x, y) => c.copy(mitt).lerp(topp, mjuk(y / 180, 0.04, 0.5))), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    himmel.renderOrder = -1;
    const g: G[] = [], lager = (farg: string, z: number, h: (x: number) => number) => {
      const f = new THREE.Shape([new THREE.Vector2(-190, -4), ...Array.from({ length: 191 }, (_, i) => new THREE.Vector2(i * 2 - 190, h(i * 2 - 190))), new THREE.Vector2(190, -4)]);
      g.push(pa(farga(new THREE.ShapeGeometry(f), farg), 0, 0, z));
    };
    lager('#f1cf98', -172, (x) => 14 + Math.sin(x * 0.04) * 5 + Math.sin(x * 0.11 + 1) * 2);
    lager('#dfc27c', -168, (x) => 8 + Math.sin(x * 0.05 + 2) * 3.4 + Math.abs(Math.sin(x * 0.34)) * 1.1);
    lager('#c9b25e', -164, (x) => 3.6 + Math.sin(x * 0.07 + 4) * 1.6);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) g.push(pa(farga(new THREE.CircleGeometry(3 + slump(i, k) * 3, 24), (_x, y) => (y > -0.8 ? '#fffaf0' : '#f7dcb8')), (i - 3) * 38 + k * 4.4, 40 + slump(i, 9) * 26, -170 + k * 0.05, [0, 0, 0], [1.2, 0.55, 1]));
    this.scen.add(himmel, new THREE.Mesh(ihop(g), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  }

  private byggTradgard() {
    const g: G[] = [], sma: G[] = [], strafarg = ['#4da63a', '#6fc045', '#3f9a3c'], blad = ['#ff7f9e', '#ffb347', '#b58cff', '#ff6b57'];
    const gras = (x: number, z: number, h: number, n: number) => { for (let k = 0; k < 5; k++) g.push(pa(stra(h * (0.7 + slump(n, k) * 0.5), (slump(n, k + 7) - 0.5) * 1.6, strafarg[(n + k) % 3], 0.26), x + (k - 2) * 0.34, 0, z + (slump(k, n) - 0.5) * 0.7, [0, slump(n, 3) * 3, 0])); };
    for (let n = 0; n < 46; n++) {
      const sida = n % 2 ? 1 : -1, z = 0.9 + slump(n, 1) * 19;
      gras(sida * (5 + slump(n, 2) * 7), z, 1.6 + slump(n, 4) * 3, n);
      // Längs staketets fot växer det lågt, och mitt på är det fritt där hundarna springer.
      gras(sida * (3.1 + n * 0.36), 0.75 + slump(n, 6) * 0.3, 0.7 + slump(n, 8) * 0.9, n + 50);
    }
    // Häcken bakom hundarna, som syns i första bilden.
    for (let n = 0; n < 30; n++) gras((n - 15) * 1.5, 20 + slump(n, 5) * 3, 5 + slump(n, 7) * 3, n + 100);
    for (let n = 0; n < 12; n++) g.push(pa(blomform(2.4 + slump(n, 1) * 4, 1.5 + slump(n, 2), blad[n % 4]), (n - 6) * 2.5 + 0.8, 0, 17 + slump(n, 3) * 2, [0, P, 0]));
    for (const [x, z, h, f] of [[-6.4, 2.6, 4.2, 0], [5.8, 3.4, 3.6, 1], [8.4, 2, 5, 2], [-9, 4, 5.4, 3]] as const) g.push(pa(blomform(h, 1.7, blad[f]), x, 0, z));
    for (const x of [-4.6, 4.9]) for (let k = 0; k < 5; k++) g.push(pa(storblad(1.7 + slump(k, x) * 0.8, 0.55, strafarg[k % 3]), x, -0.1, 13, [0, k * 1.26, 0]));
    for (let n = 0; n < 60; n++) sma.push(pa(angsblomma(0.22 + slump(n, 1) * 0.2, ['#ffffff', '#ffd94a', '#ff9ec4'][n % 3]), (n % 2 ? 1 : -1) * (2.8 + slump(n, 2) * 7), 0, 1.6 + slump(n, 3) * 17));
    const c = new THREE.Color(), gron = new THREE.Color('#8fcf55'), stig = new THREE.Color('#ead6a4');
    const mark = new THREE.Mesh(farga(new THREE.PlaneGeometry(90, 34, 180, 68).rotateX(-P / 2).translate(0, 0, 17), (x, _y, z) => c.copy(stig).lerp(gron, mjuk(Math.abs(x + Math.sin(z * 0.5) * 0.35), 1.1, 1.9))), malat);
    mark.receiveShadow = true;
    const handske = byggHandske();
    handske.position.set(...HANDSKE);
    handske.rotation.y = P;
    handske.scale.setScalar(1.25);
    this.tradgard.add(mark, sak(ihop(g), 0.045), new THREE.Mesh(ihop(sma), malat), handske);
  }

  private byggAker() {
    // Plöjd jord närmast, ett upptrampat spår där traktorn kör och vete så långt man ser.
    const jord = new THREE.Color('#a8743f'), ljus = new THREE.Color('#c99a5b'), vete = new THREE.Color('#e3b84a'), spar = new THREE.Color('#dcb67c'), c = new THREE.Color();
    const punkter = VAGEN.getSpacedPoints(160), nara = (x: number, z: number) => { let m = 1e9; for (const p of punkter) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
    const iVetet = (x: number, z: number) => z < -17 - Math.sin(x * 0.4) * 1.2 && !(Math.abs(x) < 9.5 && z > -36) && nara(x, z) > 3.4;
    const golv = (b: number, d: number, nx: number, nz: number, x: number, z: number, y: number) => {
      const m = new THREE.Mesh(farga(new THREE.PlaneGeometry(b, d, nx, nz).rotateX(-P / 2).translate(x, y, z), (px, _y, pz) => {
        const w = nara(px, pz);
        c.copy(jord).lerp(ljus, mjuk(Math.sin(px * 2.6 + Math.sin(pz * 0.12) * 1.4), -0.2, 0.7));
        if (iVetet(px, pz)) c.lerp(vete, 0.75);
        return c.lerp(spar, Math.max(1 - mjuk(w, 1.7, 2.8), 1 - mjuk(Math.hypot(px * 0.8, (pz + 11) * 0.55), 3.4, 5.6)) * 0.9);
      }), malat);
      m.receiveShadow = true;
      this.aker.add(m);
    };
    golv(56, 36, 224, 110, 6, -18, 0);
    golv(360, 180, 120, 90, 0, -108, -0.06);
    // Vetet: en tuva med ax, utställd i rader.
    const tuva = ihop([0, 1, 2, 3, 4].map((k) => {
      // Få trianglar, för tuvorna är många: ett smalt blad och ett kantigt ax.
      const h = 1.5 + slump(k, 1) * 0.5, l = (slump(k, 2) - 0.5) * 0.7;
      const blad = farga(ihop([0, P].map((v) => new THREE.PlaneGeometry(0.1, h, 1, 2).translate(0, h / 2, 0).rotateY(v))), (_x, y) => (y < h * 0.4 ? '#a87a28' : '#d9a93c')), ax = farga(new THREE.OctahedronGeometry(0.11).scale(1, 2.2, 1).translate(0, h, 0), '#f0c552'), p = blad.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + l * (p.getY(i) / h) ** 2);
      return vajande(ihop([blad, ax.translate(l, 0, 0)]), h).translate((k - 2) * 0.26, 0, (slump(k, 3) - 0.5) * 0.5);
    }));
    const platser: P3[] = [];
    for (let z = -17; z > -88; z -= z > -44 ? 1.05 : 1.9) for (let x = -34; x < 52; x += z > -44 ? 1.15 : 2.1) {
      const px = x + slump(x, z) * 0.7, pz = z + slump(z, x) * 0.6;
      if (iVetet(px, pz)) platser.push([px, slump(px, 5) * 6, pz]);
    }
    const falt = new THREE.InstancedMesh(tuva, malat, platser.length), m = new THREE.Object3D();
    platser.forEach(([x, v, z], i) => {
      m.position.set(x, 0, z);
      m.rotation.y = v;
      m.scale.setScalar((z > -44 ? 0.9 : 1.35) + slump(i, 1) * 0.3);
      m.updateMatrix();
      falt.setMatrixAt(i, m.matrix);
    });
    falt.receiveShadow = true;
    falt.frustumCulled = false;
    this.aker.add((this.vete = falt));
    // Längre bort väntar resten av bygget: silon, grävmaskinen, en grushög och halmbalar.
    const bort: G[] = [pa(cyl(3, 3, 13, '#d9dee4', 28), -22, 6.5, -62), pa(boll(3, '#d8452f', 24), -22, 13, -62, [0, 0, 0], [1, 0.7, 1]), ...[3, 6.5, 10].map((y) => pa(ring(3.04, 0.14, '#97a2b0'), -22, y, -62, [P / 2, 0, 0]))];
    bort.push(byggGravare().scale(2.1, 2.1, 2.1).rotateY(-0.9).translate(32, 0, -58), pa(cyl(0.2, 6, 5, '#a59a8a', 20), 24, 2.4, -62), pa(cyl(0.2, 4, 3.4, '#b8ac98', 18), 41, 1.6, -52));
    for (const [x, z, v] of [[-13, -15, 0.4], [-15.4, -14.2, 1.1], [23, -13, -0.3], [28, -34, 0.6], [-20, -40, 1.4]] as const) bort.push(pa(cyl(1.25, 1.25, 1.9, '#eec15a', 24), x, 1.25, z, [0, v, P / 2]), ...[0.4, 0.8].map((r) => pa(ring(r, 0.05, '#c4922a'), x + Math.cos(v) * 0.96, 1.25, z - Math.sin(v) * 0.96, [0, v + P / 2, 0])));
    this.aker.add(sak(ihop(bort), 0.07));
  }

  private byggLada() {
    const { z, b, h } = LADA, sida = 3.6, djup = 10, rod = '#b5462f', list = '#fffaf0', g: G[] = [];
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) g.push(pa(lada(sida / 4 - 0.04, h + 1.4, 0.3, k % 2 ? rod : '#a83f2a', 0.05), s * (b / 2 + ((k + 0.5) * sida) / 4), (h + 1.4) / 2, z));
      g.push(pa(lada(0.36, h + 0.2, 0.46, list, 0.06), s * (b / 2 + 0.05), h / 2 + 0.05, z + 0.06), pa(lada(0.3, h + 1.4, djup, rod), s * (b / 2 + sida), (h + 1.4) / 2, z - djup / 2));
      // Portarna står uppslagna mot väggen, med vita kryss.
      for (const v of [-1, 1]) g.push(pa(lada(0.26, 4.6, 0.12, list, 0.05), s * (b / 2 + 1.9), 2.9, z + 0.24, [0, 0, v * 0.62]));
      g.push(pa(lada(6.6, 0.36, djup + 1.2, '#6d4a34', 0.08), s * 3.15, h + 2.62, z - djup / 2 + 0.1, [0, 0, -s * 0.42]));
    }
    // Gaveln, med ett litet fönster som en nos.
    const gavel = new THREE.Shape([[-b / 2 - sida, h + 1.35], [b / 2 + sida, h + 1.35], [0, h + 4.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    g.push(pa(farga(new THREE.ExtrudeGeometry(gavel, { depth: 0.3, bevelEnabled: false }), rod), 0, 0, z - 0.15), pa(lada(b + 0.8, 1.5, 0.3, rod), 0, h + 0.7, z), pa(lada(b + 0.7, 0.36, 0.46, list, 0.06), 0, h + 0.1, z + 0.06), pa(cyl(0.6, 0.6, 0.2, '#5b3a22', 24), 0, h + 2.2, z + 0.12, [P / 2, 0, 0]), pa(ring(0.62, 0.12, list), 0, h + 2.2, z + 0.24));
    this.aker.add(sak(ihop(g), 0.05));
    // Inne är det kolmörkt, tills ögonen öppnas.
    const inne = new THREE.Mesh(farga(new THREE.BoxGeometry(b + 0.4, h + 0.2, djup).translate(0, h / 2, z - djup / 2 + 0.05), '#1c1426'), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
    this.aker.add(inne);
  }

  // ---------- Tidens gång ----------
  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  get slut() {
    return this.t >= SLUT;
  }
  /** Nästa kapitels skylt landar nu. */
  get skylt() {
    return this.t >= SKYLT;
  }
  get kor() {
    return this.t >= BILD.ivag;
  }
  /** Går direkt till slutet, där hundarna redan kör. */
  hoppa() {
    this.t = Math.max(this.t, SKYLT - 0.4);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    tiden.value = t;
    this.traktorn(t, dt);
    this.hundarna(t, dt);
    this.smatt(t, dt);
    this.kameran(t, bredd / hojd);
    // Bara det som kan synas ritas: i första bilden trädgården, och från ladan och framåt åkern.
    this.aker.visible = t >= BILD.staket;
    this.vete.visible = this.traktor.g.visible = t >= BILD.ogon;
    this.tradgard.visible = t < BILD.ogon;
    this.ljuden();
  }

  private traktorn(t: number, dt: number) {
    const { traktor: tr } = this, fram = mjuk(t, 16.1, 17.9);
    // Iväg: mjukt ut från gården och sedan full fart bort över åkern.
    const k = Math.max(0, t - BILD.ivag - 0.35), langd = Math.min(VAGEN.getLength() - 1, k < 2.6 ? 1.45 * k * k : 9.8 + (k - 2.6) * 7.54);
    const forr = this.kort;
    this.kort = fram * (STANNAR - SOVER) + langd;
    if (langd > 0) {
      const f = langd / VAGEN.getLength(), p = VAGEN.getPointAt(f), r = VAGEN.getTangentAt(f), r2 = VAGEN.getTangentAt(Math.min(1, f + 0.03));
      const v = Math.atan2(r.x, r.z), v2 = Math.atan2(r2.x, r2.z);
      tr.g.position.copy(p);
      tr.g.rotation.y = v;
      tr.rulla(this.kort, Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(v2 - v), Math.cos(v2 - v)) * 1.6)));
    } else {
      tr.g.position.set(0, 0, blanda(SOVER, STANNAR, fram));
      tr.g.rotation.y = 0;
      tr.rulla(this.kort, 0);
    }
    // Motorn hostar igång av skallet och skakar sedan hela kroppen lite.
    const host = Math.max(mellan(t, 22.05, 22.35, 0.1), mellan(t, 22.45, 22.7, 0.1)), gar = mjuk(t, 22.8, 23.1), snarkar = mellan(t, 10.7, 12.6, 0.4);
    const d = this.fjader, h = Math.min(dt, 1 / 30);
    d.fart += (-160 * d.v - 9 * d.fart) * h;
    d.v += d.fart * h;
    const nig = mellan(t, 17.75, 18.6, 0.35) * 0.09;
    tr.kropp.position.y = d.v + Math.sin(t * 58) * (0.012 * gar + 0.03 * host) + Math.sin(t * 40) * 0.02 * snarkar + Math.sin(this.kort * 1.7) * 0.03 * mjuk(t, 23.6, 25.1);
    tr.kropp.rotation.set(nig + d.v * 0.25 - mellan(t, 23.9, 25.2, 0.5) * 0.035 + (fram > 0 && fram < 1 ? 0.02 * Math.sin(t * 9) : 0), 0, Math.sin(t * 47) * (0.004 * gar + 0.014 * host) + Math.sin(this.kort * 0.9) * 0.012 * mjuk(t, 23.6, 25.1));
    tr.kropp.updateWorldMatrix(true, false);
    tr.pys(gar * (0.35 + 0.35 * Math.abs(Math.sin(t * 19))) + host * 0.9);
    // Ögonen: ett i taget, en sömnig blinkning, och sedan en titt på var och en av hundarna.
    const blink = Math.max(mellan(t, 13.75, 14.1, 0.14), mellan(t, 16.8, 17.04, 0.1), mellan(t, 20.5, 20.74, 0.1), mellan(t, 25.8, 26.04, 0.1));
    const oppna = (a: number) => (0.42 * mjuk(t, a, a + 0.7) + 0.58 * mjuk(t, 14, 14.35) + 0.08 * host) * (1 - blink * 0.92);
    const sida = -0.75 * mellan(t, 14.4, 15.1, 0.22) + 0.75 * mellan(t, 15, 15.9, 0.22) + 0.8 * mellan(t, 18.5, 20.5, 0.4), ner = -0.7 * mellan(t, 14.3, 18, 0.3) + 0.8 * mellan(t, 20.3, 22.6, 0.4);
    tr.ogon(Math.min(1, oppna(12.95)), Math.min(1, oppna(12.55)), sida, ner);
    tr.dagsljus(mjuk(t, 16.2, 17.2));
    tr.mun.scale.set(0.62 + 0.38 * mjuk(t, 14.8, 15.5), 0.35 + 0.65 * mjuk(t, 14.8, 15.5), 1);
    // Röken puffar i takt med motorn, och hjulen river upp damm.
    this.rokt -= dt;
    const ut = tr.kropp.localToWorld(tr.avgas.clone());
    if (host > 0.5 && this.rokt <= 0) (this.rok.puff(ut, [0.3, 3.2, -0.6], 0.62, 1.5, '#8d8490'), (this.rokt = 0.12));
    if (gar && this.rokt <= 0) (this.rok.puff(ut, [Math.sin(t * 3) * 0.4, 2.1, -0.3], 0.34 + 0.1 * mjuk(t, 24.6, 25.6), 1.15, t < 23.5 ? '#b9b0b6' : '#fbf4e8'), (this.rokt = blanda(0.17, 0.075, mjuk(t, 24.2, 25.6))));
    const rullar = (this.kort - forr) / Math.max(dt, 1e-3);
    if (rullar > 1.2 && Math.floor(this.kort * 1.4) !== Math.floor(forr * 1.4)) for (const s of [-1, 1]) this.rok.puff(tr.g.localToWorld(new THREE.Vector3(s * 1.5, 0.25, -2.6)), [Math.sin(t * 7 + s) * 0.8, 0.9, 0.3], 0.5 + slump(t, s) * 0.3, 1.1, '#d9b27a');
  }

  private hundarna(t: number, dt: number) {
    const tr = this.traktor;
    this.hundar.forEach((d, i) => {
      const { f, ror } = d, vagar = VAGAR[i], nu = vagar.findLast((b) => t >= b.fran) ?? null, q = nu ? klam((t - nu.fran) / (nu.till - nu.fran)) : 0, aktiv = !!nu && t < nu.till;
      // De korta stegen bakåt när ögonen öppnas i mörkret.
      const rygga = t > 11.6 && t < 18.2 ? mjuk(t, 12.7, 13.1) * 0.4 : 0;
      const plats = (nu ?? vagar[0]).k.getPointAt(nu ? (nu.hopp ? q : nu.anfall ? q ** 1.6 : q * q * (3 - 2 * q)) : 0);
      if (nu?.hopp) plats.y += nu.hopp * 4 * q * (1 - q);
      if (nu?.traktor) tr.kropp.localToWorld(plats);
      plats.z += rygga;
      const fore = d.p.clone(), steg = Math.max(dt, 1e-3), langd = Math.hypot(plats.x - fore.x, plats.z - fore.z);
      d.p.copy(plats);
      const pa = !!nu?.traktor, hoppar = aktiv && !!nu!.hopp, gar = aktiv && !nu!.hopp;
      const vy = hoppar ? (plats.y - fore.y) / steg : 0;
      // Landar någon på traktorn niger den.
      if (d.luft && !hoppar && (pa || plats.y > 1)) (this.fjader.fart -= i ? 1.5 : 0.8), ljud.duns(i ? 0.4 : 0.22);
      d.luft = hoppar;
      // Vart nosen pekar: dit den går, och annars mot det som händer.
      const ut = t < BILD.staket + 0.7 ? 0 : 1, rakt = P + (i ? 0.42 : -0.42) * (1 - ut);
      let mal = pa ? tr.g.rotation.y : t < 11.6 ? rakt : P;
      if (!pa && !aktiv && t > 18.2) mal = -P / 2;
      const m = nu?.mot, mq = m && q * (m.length - 1), mn = m && Math.min(m.length - 2, Math.floor(mq!));
      if (hoppar && m) mal = tr.g.rotation.y + blanda(m[mn!], m[mn! + 1], mq! - mn!);
      else if (gar) mal = langd > 1e-3 ? Math.atan2(plats.x - fore.x, plats.z - fore.z) : f.g.rotation.y;
      const vrid = Math.atan2(Math.sin(mal - f.g.rotation.y), Math.cos(mal - f.g.rotation.y)), svang = vrid * Math.min(1, dt * (hoppar ? 26 : pa ? 14 : 12));
      f.g.rotation.y += svang;
      f.g.position.copy(plats);
      if (gar && langd / steg > 2) f.g.position.y += Math.abs(Math.sin(t * 11 + i)) * 0.07;
      // Vad de gör: ylar, lyssnar, nosar, tar sats, hukar sig för ögonen, skäller igång motorn.
      const ylar = Math.max(mellan(t, -0.4, 2.15, 0.35), 0), nosar = mellan(t, 3.3, 4.9 + i * 0.3, 0.3), rad = mellan(t, 12.5, 14.7 + i * 0.3, 0.35);
      const sats = Math.max(mellan(t, SMALL - 0.62, SMALL - 0.3, 0.14), mellan(t, BRAK - 0.8, BRAK - 0.33, 0.2));
      const [tx, ty, tz]: P3 = t < 3.2 ? [0, 7, 0] : t < 11.6 ? [0, 1, -20] : t < 15.9 ? [0, 2.6, LADA.z] : pa ? [tr.g.position.x + Math.sin(tr.g.rotation.y) * 12, 2.6, tr.g.position.z + Math.cos(tr.g.rotation.y) * 12] : [tr.g.position.x, 2.8, tr.g.position.z + 2.4];
      const dx = tx - plats.x, dz = tz - plats.z, si = Math.atan2(dx, dz) - f.g.rotation.y;
      const kompisen = this.hundar[i ? 0 : 1].p, mot = (t > 6.8 && t < 7.05) || (t > SMALL + 0.35 && t < SMALL + 0.62) || (t > 11.4 && t < 12.3) || (pa && Math.sin(t * 0.9 + i * 3) > 0.72);
      const sk = mot ? Math.atan2(kompisen.x - plats.x, kompisen.z - plats.z) - f.g.rotation.y : si;
      ror.steg({
        fart: gar ? Math.min(1, langd / steg / 5.2 + 0.25) : 0, vy, luft: hoppar, svang: (svang / steg) * 0.6,
        ylar, nosar, ligger: Math.max(sats * 0.5, rad * 0.42),
        titta: gar || ylar > 0.1 ? null : { sida: Math.atan2(Math.sin(sk), Math.cos(sk)), upp: Math.atan2(ty - plats.y - 1, Math.hypot(dx, dz)) },
      }, dt);
    });
  }

  private smatt(t: number, dt: number) {
    this.doft.rita(t, mjuk(t, 3.4, 8) * 1.06, mjuk(t, 6, 11) * 1.1);
    this.spar.rita(t, mjuk(t, 24.6, 27.6) * 1.06, 0);
    // Noterna svävar in över staketet och sjunker mot hundarna.
    this.noter.forEach((n, i) => {
      const f = klam((t - (i === 0 ? 4.75 : 4.95 + i * 0.24)) / 1.9);
      n.visible = f > 0 && f < 1;
      n.position.set(0.9 + (i - 1) * 1.15 + Math.sin(t * 2.4 + i) * 0.16, STAKET.h + 1.5 - f * f * 3.4 + Math.sin(t * 5 + i * 2) * 0.14, blanda(-1.5, 3.6, f));
      n.rotation.set(0, 0, Math.sin(t * 4 + i) * 0.22);
      n.scale.setScalar(1.25 * mjuk(f, 0, 0.14) * (1 - mjuk(f, 0.8, 1)) + 0.001);
    });
    // Staketet: först spricker det, sedan flyger plankorna ut över åkern i ett moln av damm.
    if (t >= SMALL && this.staket.lage === 'helt') {
      this.staket.small();
      for (let i = 0; i < 9; i++) this.rok.puff(new THREE.Vector3((i - 4) * 0.5, 0.25 + slump(i, 1) * 1.4, 0.35), [(i - 4) * 0.35, 0.8 + slump(i, 2), 1.4], 0.16 + slump(i, 3) * 0.14, 0.6, '#ead2a0');
    }
    if (t >= BRAK && this.staket.lage !== 'oppet') {
      this.staket.brak();
      for (let i = 0; i < 26; i++) this.rok.puff(new THREE.Vector3((slump(i, 1) - 0.5) * 5, 0.2 + slump(i, 2) * 2.4, -0.3), [(slump(i, 3) - 0.5) * 6, 0.8 + slump(i, 4) * 2.4, -2 - slump(i, 5) * 3.6], 0.2 + slump(i, 6) * 0.3, 0.45 + slump(i, 7) * 0.4, i % 3 ? '#ead2a0' : '#fff3da');
    }
    this.staket.steg(dt);
    // Marken skakar: småstenen skuttar, först av snarkningen och sedan av traktorn som rullar ut.
    const skak = this.skakar(t), o = new THREE.Matrix4();
    for (let i = 0; i < this.smasten.count; i++) {
      const x = (slump(i, 1) - 0.5) * 13, z = -2 - slump(i, 2) * 13, s = 0.6 + slump(i, 3) * 0.9;
      this.smasten.setMatrixAt(i, o.makeScale(s, s * 0.7, s).setPosition(x, 0.04 + Math.abs(Math.sin(t * (13 + slump(i, 4) * 6) + i)) * skak * 0.42, z));
    }
    this.smasten.instanceMatrix.needsUpdate = true;
    this.rok.steg(dt);
  }
  private skakar(t: number) {
    return Math.max(mellan(t, SMALL, SMALL + 0.3, 0.1) * 0.8, mellan(t, BRAK, BRAK + 0.5, 0.12) * 1.4, mellan(t, 10.8, 11.8, 0.25), mellan(t, 12.05, 13.1, 0.3) * 0.8, mellan(t, 16.1, 17.8, 0.4) * 0.45);
  }

  private kameran(t: number, form: number) {
    const k = this.kam, bort = Math.max(1, 1.5 / form), tr = this.traktor.g.position;
    const satt = (p: P3, m: P3, sol: P3, mitt: P3, vid = 36) => {
      k.fov = vid;
      // På en smal skärm backar kameran från det den tittar på.
      k.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
      k.lookAt(...m);
      this.sol.target.position.set(...mitt);
      this.sol.position.set(mitt[0] + sol[0], mitt[1] + sol[1], mitt[2] + sol[2]);
    };
    const f = (a: number, b: number) => mjuk(t, a, b), mix3 = (a: P3, b: P3, q: number): P3 => [blanda(a[0], b[0], q), blanda(a[1], b[1], q), blanda(a[2], b[2], q)];
    if (t < BILD.staket) satt(mix3([-1.1, 1.15, 2.9], [-0.7, 1.35, 3.9], f(0, 4.7)), mix3([0, 1.35, 9.2], [0, 0.85, 9.2], f(2.2, 4.2)), [-9, 17, -9], [0, 0, 9]);
    else if (t < BILD.aker) satt(mix3([1, 3.5, 17.4], [0.4, 2.1, 12.4], f(4.7, 7.4)), mix3([0, 3.5, 0], [0, 1.5, 0], f(5.2, 7.2)), [-9, 18, 12], [0, 0, 6]);
    else if (t < BILD.ogon) satt(mix3([1.9, 1, -8.8], [3.4, 1.5, -12.2], f(9.2, 11.8)), mix3([0, 1.7, -0.4], [0, 0.9, -5.4], f(9.2, 11)), [-9, 15, -13], [0, 0, -5]);
    else if (t < BILD.upp) satt(mix3([0.4, 1.7, -0.5], [0.15, 1.8, -2.4], f(11.9, 15.2)), mix3([0, 2.5, LADA.z], [0, 2.35, LADA.z], f(11.9, 15.2)), [-10, 17, 9], [0, 0, -12], blanda(29, 23, f(11.9, 15)));
    else if (t < BILD.skall) satt(mix3([10.8, 3.3, -4.2], [8.2, 3.7, -8.6], f(17, 20.2)), mix3([0.5, 1.55, -13], [0.2, 2.35, -14.1], f(17.8, 20.6)), [12, 17, 10], [0, 0, -11]);
    else if (t < BILD.ivag) satt(mix3([-3.7, 3.9, -7.6], [-3.1, 4, -8.5], f(21.1, 23.4)), mix3([-0.05, 3.35, -13.4], [0, 3.4, -13.6], f(21.1, 23.4)), [-10, 16, 12], [0, 0, -13]);
    else {
      // Traktorn kör förbi nära och bort. Kameran vrider sig efter den och stiger, så att hela åkern syns.
      const upp = f(26.2, 30.2), p: P3 = [blanda(17.4, 19, upp), blanda(1.9, 8.6, upp), blanda(-2.6, -3.4, upp)];
      satt(p, [blanda(tr.x, 11, upp), blanda(2.3, 3.4, upp), blanda(tr.z, -46, upp)], [-12, 17, 12], [tr.x, 0, tr.z], 40);
    }
    const skak = this.skakar(t) * 0.035;
    k.position.x += Math.sin(t * 61) * skak;
    k.position.y += Math.sin(t * 73 + 1) * skak;
    k.aspect = form;
    k.updateProjectionMatrix();
  }

  private ljuden() {
    this.en('yl', 0.1, () => (ljud.yl(620), ljud.yl(410, 0.12)));
    this.en('vissling', 2.5, () => ljud.vissling());
    this.en('nos', 3.5, () => [0, 0.22, 0.44, 0.75, 0.97].forEach((om) => ljud.snus(om)));
    this.en('vissling2', 4.85, () => ljud.vissling());
    [5.6, 5.85, 6.1, 6.35, 6.6, 7.35, 7.5, 8.65, 8.8, 9.6, 9.85, 10.1, 10.35].forEach((s) => this.en(`tass${s}`, s, ljud.steg));
    this.en('small', SMALL, () => (ljud.duns(0.9), ljud.knak(3)));
    // De räknar in varandra: ett litet voff, ett stort, och så fart.
    this.en('ett', 8.1, () => (ljud.skall(true), this.hundar[0].ror.skall()));
    this.en('tva', 8.32, () => (ljud.skall(false), this.hundar[1].ror.skall()));
    this.en('brak', BRAK, () => (ljud.duns(1), ljud.knak(9)));
    [0.62, 0.78, 0.95].forEach((s) => this.en(`plank${s}`, BRAK + s, () => ljud.duns(0.22)));
    this.en('snark', 10.75, () => ljud.mullra(1.1));
    this.en('snark2', 12.05, () => ljud.mullra(1.2));
    this.en('oga1', 12.55, () => ljud.lampa());
    this.en('oga2', 12.95, () => ljud.lampa(1.25));
    this.en('pigg', 14.8, () => ljud.pigg());
    this.en('rullar', 16.1, () => ljud.mullra(1.7, 0.6));
    this.en('stannar', 17.85, () => ljud.duns(0.5));
    this.en('skall1', 21.6, () => (ljud.skall(true), this.hundar[0].ror.skall()));
    this.en('host1', 22.05, () => ljud.host());
    this.en('host2', 22.45, () => ljud.host(1.2));
    this.en('skall2', 23.05, () => (ljud.skall(true), this.hundar[0].ror.skall()));
    this.en('tut', 23.7, () => ljud.tuta());
    this.en('skall3', 24.9, () => (ljud.skall(false), this.hundar[1].ror.skall()));
    // Motorn går på tomgång, tar i och försvinner bort över åkern.
    const t = this.t;
    ljud.motor(t < 22.8 ? 0 : t < 23.8 ? 0.25 : blanda(0.6, 1, mjuk(t, 23.8, 25.6)), t < 22.8 ? 0 : 1 - mjuk(t, 26.1, 32.1));
  }
  stang() {
    ljud.motor(0, 0);
    this.scen.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.rok.m.dispose();
  }
}
