import * as THREE from 'three';
import type { figur } from '../hund';
import { farga, hud, kontur, konturform } from '../former';
import { klam, mjuk, type P3 } from '../kameravag';
import { sitt } from './pose';

/** Stjärnbron: en väg genom luften, stjärnorna som ligger längs den och hur hundarna ligger på dem. Samma i rymden som ovanför taken. */
const V = THREE.Vector3, { sin, cos, max, min, floor } = Math, P = Math.PI, UPP = new V(0, 1, 0);

/** Platsen en bit in på vägen: läget, riktningen, vad som är uppåt där och vad som är åt vänster. */
export interface Ram { p: THREE.Vector3; fram: THREE.Vector3; upp: THREE.Vector3; sida: THREE.Vector3 }

/** En mjuk väg, mätt i meter från början. I svängarna lutar den inåt. */
export class Luftvag {
  readonly langd: number;
  private readonly n: number;
  private readonly r: Ram[] = [];
  constructor(punkter: readonly P3[], lut = 3.4, mest = 0.55) {
    const k = new THREE.CatmullRomCurve3(punkter.map((p) => new V(...p)), false, 'centripetal');
    k.arcLengthDivisions = punkter.length * 80;
    this.langd = k.getLength();
    const n = (this.n = Math.ceil(this.langd * 2)), rikt: number[] = [], B = 8;
    for (let i = 0; i <= n; i++) {
      const p = k.getPointAt(i / n), fram = k.getTangentAt(i / n).normalize(), a = Math.atan2(fram.x, fram.z), forr = rikt[i - 1] ?? a;
      rikt.push(forr + Math.atan2(sin(a - forr), cos(a - forr)));
      this.r.push({ p, fram, upp: new V(), sida: new V() });
    }
    this.r.forEach((q, i) => {
      // Hur skarpt den svänger, utjämnat över fyra meter åt varje håll.
      const a = max(0, i - B), b = min(n, i + B), vrid = ((rikt[b] - rikt[a]) / ((b - a) * (this.langd / n))) * lut;
      q.upp.copy(UPP).addScaledVector(q.fram, -q.fram.y).normalize();
      q.sida.crossVectors(q.upp, q.fram);
      q.upp.addScaledVector(q.sida, Math.tan(klam(Math.atan(vrid * 4), -mest, mest))).normalize();
      q.sida.crossVectors(q.upp, q.fram).normalize();
    });
  }
  /** Före början och efter slutet fortsätter vägen rakt fram. */
  vid(s: number): Ram {
    const u = klam(s / this.langd) * this.n, i = min(this.n - 1, floor(u)), f = u - i, a = this.r[i], b = this.r[i + 1], bl = (q: keyof Ram) => new V().lerpVectors(a[q], b[q], f);
    const ram: Ram = { p: bl('p'), fram: bl('fram').normalize(), upp: bl('upp').normalize(), sida: bl('sida').normalize() };
    if (s < 0) ram.p.addScaledVector(ram.fram, s);
    else if (s > this.langd) ram.p.addScaledVector(ram.fram, s - this.langd);
    return ram;
  }
}

/** Så ligger någon på bron: meter från början, åt vänster och över stjärnorna, hur mycket den har snurrat runt sig själv och tippat, och om den åker på magen eller rumpan (0–1). */
export interface Akare { s: number; sida: number; hojd: number; vrid: number; tipp: number; mage: number; rumpa: number }
/** Så tjocka är stjärnorna. Den som åker ligger ovanpå dem. */
export const TJOCK = 0.3;

const [mx, qv, qt] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion()], X = new V(1, 0, 0);
export const riktad = (r: Ram, vrid = 0, tipp = 0, ut = new THREE.Quaternion()) => {
  ut.setFromRotationMatrix(mx.makeBasis(r.sida, r.upp, r.fram)).multiply(qv.setFromAxisAngle(UPP, vrid));
  return tipp ? ut.multiply(qt.setFromAxisAngle(X, tipp)) : ut;
};
type Figur = ReturnType<typeof figur>;
/** Lägger en hund på vägen. Körs efter hundens vanliga rörelser. */
export function akPa(f: Figur, vag: Luftvag, a: Akare, t: number) {
  const r = vag.vid(a.s);
  f.g.position.copy(r.p).addScaledVector(r.sida, a.sida).addScaledVector(r.upp, a.hojd + TJOCK / 2);
  // Den skumpar lite på varje stjärna.
  const skump = (a.mage + a.rumpa) * (a.hojd < 0.05 ? 1 : 0);
  f.g.position.addScaledVector(r.upp, Math.abs(sin(t * 19)) * 0.05 * skump);
  riktad(r, a.vrid, a.tipp, f.g.quaternion);
  // En kullerbytta går runt kroppens mitt, inte runt tassarna.
  if (a.tipp) f.g.position.addScaledVector(r.upp, 0.45).sub(new V(0, 0.45, 0).applyQuaternion(f.g.quaternion));
  tassarnaUpp(f, a.rumpa, t);
}
/** Så långt bakom Kåda åker kassen, och hur den hänger där: den vajar lite och skumpar på stjärnorna. */
export const SLAP = 2.5;
export function slapet(vag: Luftvag, b: Akare, t: number, gung = 1): { p: THREE.Vector3; q: THREE.Quaternion; ram: Ram } {
  const ram = vag.vid(b.s - SLAP);
  return { ram, p: ram.p.clone().addScaledVector(ram.sida, b.sida * 0.7 + sin(t * 2.3) * 0.16 * gung).addScaledVector(ram.upp, TJOCK / 2 + Math.abs(sin(t * 9.5)) * 0.1 * gung), q: riktad(ram, sin(t * 3.1) * 0.12) };
}
/** På rumpan med framtassarna i vädret, som i en berg- och dalbana. */
export function tassarnaUpp(f: Figur, s: number, t: number) {
  if (s <= 0) return;
  sitt({ f }, s);
  f.kropp.rotation.x -= 0.16 * s;
  for (const { m, fram, sida } of f.ben) if (fram > 0) {
    m.rotation.x += (-2.15 + sin(t * 8 + sida * 1.4) * 0.22 - m.rotation.x) * s;
    m.rotation.z = sida * (0.34 + sin(t * 6.3 + sida) * 0.1) * s;
  }
}

/** En stjärna med runda uddar, som en pepparkaka: ljus i mitten och bärnstensgul i kanten. Den ligger platt med ovansidan uppåt. */
export function stjarnform(r = 1, tjock = TJOCK, n = 30): THREE.BufferGeometry {
  const kant = (a: number) => r * (0.68 + 0.32 * (0.5 + 0.5 * cos(5 * a)) ** 1.2), T = tjock / 2;
  const rad = (k: number, y: number): P3[] => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * P, q = kant(a) * k; return [sin(a) * q, y, cos(a) * q]; });
  const g = farga(hud([rad(0.001, T * 1.16), rad(0.42, T * 1.12), rad(0.84, T), rad(1, T * 0.1), rad(0.84, -T), rad(0.001, -T)].map((q) => q.map((p) => [...p] as [number, number, number])), true, false), (x, y, z) => {
    const q = Math.hypot(x, z) / kant(Math.atan2(x, z));
    return y > T * 0.9 ? (q < 0.3 ? '#fffbd8' : '#ffe968') : y > 0 ? '#ffcf45' : '#f0a92c';
  });
  return g;
}

/** Skenet runt många stjärnor: mjuka runda fläckar som alltid är vända mot kameran, i ett enda ritanrop. */
export class Sken {
  readonly m: THREE.InstancedMesh;
  private o = new THREE.Matrix4();
  constructor(antal: number, farg = '#ffc955', readonly styrka = { value: 0.5 }) {
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { farg: { value: new THREE.Color(farg) }, styrka },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*c;}',
      fragmentShader: 'uniform vec3 farg;uniform float styrka;varying vec2 vP;void main(){float d=max(0.,1.-length(vP));gl_FragColor=vec4(farg,d*d*styrka);}',
    }), antal);
    this.m.frustumCulled = false;
    this.m.renderOrder = 2;
  }
  satt(i: number, p: THREE.Vector3, r: number) {
    this.m.setMatrixAt(i, this.o.makeScale(r, r, r).setPosition(p));
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Glittret när en stjärna slocknar: små korn som faller och krymper. */
class Glitter {
  readonly m: THREE.InstancedMesh;
  private bitar: { p: THREE.Vector3; v: THREE.Vector3; liv: number; r: number }[];
  private nr = 0;
  private o = new THREE.Object3D();
  constructor(antal: number) {
    this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#fff0a8' }), antal);
    this.m.frustumCulled = false;
    this.bitar = Array.from({ length: antal }, () => ({ p: new V(), v: new V(), liv: 0, r: 0 }));
  }
  kasta(p: THREE.Vector3, n: number, kraft: number) {
    for (let i = 0; i < n; i++) {
      const b = this.bitar[this.nr++ % this.bitar.length], a = this.nr * 2.4, y = sin(this.nr * 1.7);
      b.p.copy(p);
      b.v.set(cos(a), y * 0.8 + 0.4, sin(a)).multiplyScalar(kraft * (0.6 + 0.4 * sin(this.nr * 5.1)));
      b.liv = 1;
      b.r = 0.05 + 0.045 * (0.5 + 0.5 * sin(this.nr * 3.3));
    }
  }
  rita(dt: number) {
    const { o } = this;
    this.bitar.forEach((b, i) => {
      b.liv = max(0, b.liv - dt / 0.9);
      b.v.y -= dt * 2.2;
      b.p.addScaledVector(b.v, dt);
      o.position.copy(b.p);
      o.rotation.set(b.liv * 5 + i, i, 0);
      o.scale.setScalar(b.r * min(1, b.liv * 2) + 1e-4);
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Stjärnorna längs vägen. Var och en är som en tangent på ett piano: den sjunker och lyser upp när någon glider över den, och slocknar när alla har passerat. */
export class Stjarnor {
  readonly g = new THREE.Group();
  /** Hur långt in på vägen varje stjärna ligger. */
  readonly s: number[] = [];
  readonly sken: Sken;
  private readonly glitter = new Glitter(90);
  private readonly m: THREE.InstancedMesh;
  private readonly k: THREE.InstancedMesh;
  /** Så långt in på vägen har bron lagt sig till rätta. Stjärnorna längre bort syns inte än. */
  till = Infinity;
  /** Sekunder sedan den rördes och sedan den började slockna. Minus betyder inte än. */
  private readonly rord: number[];
  private readonly slocknar: number[];
  private readonly o = new THREE.Object3D();
  private readonly c = new THREE.Color();

  /** `storst` gör den sista stjärnan större, för den ska bära båda två. */
  constructor(readonly vag: Luftvag, s0: number, s1: number, private r = 1.12, private storst = 1, mellan = 2.3, /** Stjärnor som ligger för sig själva efter bron, med långt emellan. */ egna: readonly number[] = []) {
    const tata = max(2, Math.round((s1 - s0) / mellan) + 1), n = tata + egna.length;
    for (let i = 0; i < tata; i++) this.s.push(s0 + ((s1 - s0) * i) / (tata - 1));
    this.s.push(...egna);
    const form = konturform(stjarnform());
    this.m = new THREE.InstancedMesh(form, new THREE.MeshBasicMaterial({ vertexColors: true }), n);
    this.k = new THREE.InstancedMesh(form, kontur(0.075, '#5a3a22'), n);
    this.k.instanceMatrix = this.m.instanceMatrix;
    this.sken = new Sken(n);
    for (const m of [this.m, this.k]) m.frustumCulled = false;
    for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set('#ffffff'));
    this.rord = this.s.map(() => -1);
    this.slocknar = this.s.map(() => -1);
    this.g.add(this.m, this.k, this.sken.m, this.glitter.m);
  }
  /** Hur djupt stjärnan har sjunkit under den som åker, i meter. */
  sjunk(i: number) {
    const f = this.rord[i];
    return f < 0 ? 0 : 0.16 * Math.exp(-f * 5) * cos(f * 13);
  }
  /**
   * `fram` är hur långt den första har kommit och `bak` den sista. `ton` anropas en gång för varje stjärna.
   * Hoppar man över en bit av scenen är de passerade stjärnorna redan släckta, utan ljud och glitter.
   */
  rita(t: number, dt: number, fram: number, bak: number, ton?: (nr: number, p: THREE.Vector3) => void) {
    const { o, c } = this, nya = this.s.filter((s, i) => this.rord[i] < 0 && fram >= s - 0.2).length, hopp = nya > 5;
    let n = 0;
    this.s.forEach((s, i) => {
      const sist = i === this.s.length - 1, stor = sist ? this.storst : 1;
      if (this.rord[i] >= 0) this.rord[i] += dt;
      else if (fram >= s - 0.2) {
        this.rord[i] = hopp ? 9 : 0;
        if (!hopp) ton?.(i, this.vag.vid(s).p);
      }
      if (s > this.till) return;
      const ram = this.vag.vid(s);
      if (this.slocknar[i] >= 0) this.slocknar[i] += dt;
      else if (bak > s + 1.7) {
        this.slocknar[i] = hopp ? 9 : 0;
        if (!hopp) this.glitter.kasta(ram.p, 3, 1.7);
      }
      // Den slocknar mjukt: först bärnsten, sedan mindre och mindre medan den faller.
      const f = this.rord[i], slut = klam(max(0, this.slocknar[i]) / 0.85), blixt = f < 0 ? 0 : Math.exp(-f * 4.5), y = this.sjunk(i) + 0.9 * slut * slut;
      if (slut >= 1) return;
      const storlek = this.r * stor * (1 + 0.03 * sin(t * 2.4 + i * 1.3) + 0.1 * blixt) * (1 - mjuk(slut, 0.25, 1)) + 1e-4;
      o.position.copy(ram.p).addScaledVector(ram.upp, -y);
      riktad(ram, i * 0.63 + sin(t * 0.5 + i) * 0.25 + slut * 2.4, 0, o.quaternion);
      o.scale.set(storlek, storlek ** 0.5 * (stor > 1 ? 1.15 : 1), storlek);
      o.updateMatrix();
      this.m.setMatrixAt(n, o.matrix);
      // En våg av ljus vandrar hela tiden ner mot jorden.
      const ljus = 0.9 + 0.16 * (0.5 + 0.5 * sin(i * 0.45 - t * 3.2)) ** 3 + 0.5 * blixt;
      this.m.setColorAt(n, c.setRGB(ljus, ljus * (1 - 0.18 * slut), ljus * (1 - 0.5 * slut)));
      this.sken.satt(n++, o.position, storlek * (2.3 + 1.5 * blixt));
    });
    // Bara de som inte har slocknat ritas.
    this.m.count = this.k.count = this.sken.m.count = n;
    this.m.instanceMatrix.needsUpdate = true;
    if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
    this.glitter.rita(dt);
  }
  stang() {
    this.g.removeFromParent();
    for (const m of [this.m, this.k, this.sken.m, this.glitter.m]) m.dispose();
  }
}

/** Tonerna: en mjuk våg uppåt och neråt i F-dur med fem toner, samma tonart som musiken. Numret är stjärnans. */
const VAG = [0, 2, 3, 5, 7, 8, 7, 5, 1, 3, 4, 6, 8, 9, 8, 6, 2, 3, 5, 7, 8, 10, 8, 7, 4, 5, 7, 9, 10, 12, 10, 9];
export const stjarnton = (nr: number, bas = 349.23) => { const n = VAG[((nr % VAG.length) + VAG.length) % VAG.length]; return bas * 2 ** (floor(n / 5) + [0, 2, 4, 7, 9][n % 5] / 12); };
