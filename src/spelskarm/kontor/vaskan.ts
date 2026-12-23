import * as THREE from 'three';
import { ihop, konturform, sak } from '../former';
import { klam, mjuk, type P3 } from '../kameravag';
import type { Grepp } from '../svans';
import { P, type G } from './form';
import { halsdukLost, KASSE, kassen, mossan, muggen, Paraply, SAK } from './sakerna';

/** Tygkassen med allt som hundarna har hittat. Kåda drar den efter sig med svansen, både på stjärnbron och hem till familjen. */
const V = THREE.Vector3, { sin } = Math;
export interface Stalle { p: P3; r: P3; s: number }
/** Så ligger var sak i kassen: de sticker upp ovanför kanten, så att man ser vilka de är. Mössan sitter på stöveln. */
export const PACKAD: Record<'stovel' | 'paraply' | 'mugg' | 'handske' | 'halsduk' | 'mossa', Stalle> = {
  stovel: { p: [-0.3, 0.5, -0.04], r: [0, P / 2, 0.06], s: 1 },
  paraply: { p: [0.02, 0.62, -0.13], r: [0, 0, P + 0.62], s: 0.86 },
  mugg: { p: [0.27, 0.66, 0.04], r: [0.1, 2.6, -0.08], s: 0.85 },
  handske: { p: [0.06, 0.82, 0.16], r: [0.12, 0.15, 0.1], s: 1 },
  halsduk: { p: [0.02, 1.0, 0.33], r: [1.35, 0, 0.3], s: 0.8 },
  mossa: { p: [-0.36, 1.27, 0.0], r: [0.1, 0, 0.16], s: 0.6 },
};
export type Packning = keyof typeof PACKAD;
export const form: Record<Packning, () => THREE.Object3D> = {
  stovel: SAK.stovel, mugg: () => muggen(), handske: SAK.handske, halsduk: () => halsdukLost(), mossa: () => mossan(),
  paraply: () => { const q = new Paraply(); q.oppna(0); return q.g; },
};
export const matris = ({ p, r, s }: Stalle) => new THREE.Matrix4().compose(new V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V(s, s, s));

/** En enklare version av en form: hörn som ligger i samma lilla ruta blir ett, och trianglar som blir till streck försvinner. */
export function glesare(g: G, ruta: number): G {
  const n = (g.index ? g.toNonIndexed() : g) as G, p = n.attributes.position, celler = new Map<string, number[]>(), i0: string[] = [], behall: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)], c = k.map((v) => Math.round(v / ruta)).join(), q = celler.get(c) ?? [0, 0, 0, 0];
    celler.set(c, [q[0] + k[0], q[1] + k[1], q[2] + k[2], q[3] + 1]);
    i0.push(c);
  }
  for (let i = 0; i < p.count; i += 3) if (i0[i] !== i0[i + 1] && i0[i + 1] !== i0[i + 2] && i0[i] !== i0[i + 2]) behall.push(i, i + 1, i + 2);
  const ut = new THREE.BufferGeometry() as G;
  for (const [namn, a] of Object.entries(n.attributes)) ut.setAttribute(namn, new THREE.BufferAttribute(new Float32Array(behall.flatMap((i) => (namn === 'position' ? (([x, y, z, m]) => [x / m, y / m, z / m])(celler.get(i0[i])!) : Array.from({ length: a.itemSize }, (_, j) => a.getComponent(i, j))))), a.itemSize));
  return ut;
}
/** Allt i ett föremål som en enda form, på den plats där delarna står. `ruta` gör formen enklare. */
export function iEnForm(o: THREE.Object3D, ruta = 0): G {
  const g: G[] = [];
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh) || m.userData.kontur) return;
    const q = konturform(m.geometry.clone() as G), n = (q.index ? q.toNonIndexed() : q) as G;
    for (const namn of Object.keys(n.attributes)) if (!['position', 'normal', 'color', 'kontur'].includes(namn)) n.deleteAttribute(namn);
    // Konturens riktning vrids med formen. Dess längd är hur tjock linjen är.
    const k = n.attributes.kontur, v = new V(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < k.count; i++) { v.fromBufferAttribute(k, i); const l = v.length(); v.applyMatrix3(nm).normalize().multiplyScalar(l); k.setXYZ(i, v.x, v.y, v.z); }
    n.applyMatrix4(m.matrixWorld);
    g.push(ruta ? glesare(n, ruta) : n);
  });
  return ihop(g);
}
/** Föremålet som två ritanrop i stället för många. */
export const hopslaget = (o: THREE.Object3D, kant = 0.03, ruta = 0): THREE.Group => sak(iEnForm(o, ruta), kant) as THREE.Group;
/** Hela kassen färdigpackad. */
export function packadKasse(): THREE.Group {
  const g = new THREE.Group();
  g.add(kassen());
  for (const n of Object.keys(PACKAD) as Packning[]) { const o = new THREE.Group(); o.add(form[n]()); o.applyMatrix4(matris(PACKAD[n])); g.add(o); }
  return hopslaget(g, 0.03, 0.042);
}
/** Där svansen håller: mitt i handtagen, i världens mått. */
export function handtaget(g: THREE.Object3D): Grepp {
  const p = new V(0, KASSE.grepp, 0).applyQuaternion(g.quaternion).multiplyScalar(1).add(g.position);
  return { p: [p.x, p.y, p.z], r: 0.12, ut: 0.36 };
}

/** Sakerna som hoppar ner i kassen en efter en, i den svaga tyngdkraften på månen. */
export class Packandet {
  readonly g = new THREE.Group();
  readonly kasse = new THREE.Group();
  private saker;
  /** `platser` är var varje sak ligger från början och `tider` när den hoppar. */
  constructor(platser: Record<Packning, { p: P3; r: P3 }>, readonly tider: Record<Packning, number>, readonly hopptid = 0.66) {
    this.kasse.add(kassen());
    this.g.add(this.kasse);
    this.saker = (Object.keys(PACKAD) as Packning[]).map((namn, nr) => {
      const o = new THREE.Group(), { p, r } = platser[namn];
      o.add(form[namn]());
      this.g.add(o);
      return { namn, nr, o, fran: { p: new V(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)) }, till: matris(PACKAD[namn]) };
    });
  }
  /** Ordningen de landar i, med tiden. */
  get landar() {
    return this.saker.map((q) => ({ namn: q.namn, t: this.tider[q.namn] + this.hopptid })).sort((a, b) => a.t - b.t);
  }
  rita(t: number) {
    // Kassen sjunker ihop en aning när något landar i den.
    const stot = this.landar.reduce((s, q) => s + (t > q.t && t < q.t + 0.5 ? sin((t - q.t) * 22) * Math.exp(-(t - q.t) * 9) : 0), 0);
    this.kasse.scale.set(1 + stot * 0.07, 1 - stot * 0.12, 1 + stot * 0.07);
    this.kasse.updateMatrix();
    const M = new THREE.Matrix4(), p = new V(), q = new THREE.Quaternion(), s = new V();
    for (const { namn, nr, o, fran, till } of this.saker) {
      const t0 = this.tider[namn], f = klam((t - t0) / this.hopptid);
      M.multiplyMatrices(this.kasse.matrix, till).decompose(p, q, s);
      if (f >= 1) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); continue; }
      // Den hukar sig, skjuter upp i en hög båge och snurrar ett varv på vägen.
      const huk = mjuk(t, t0 - 0.16, t0 - 0.02) * (1 - mjuk(t, t0, t0 + 0.12)), glad = Math.max(0, sin((t - t0 + 0.9) * 6)) * mjuk(t, t0 - 0.9, t0 - 0.6) * (f ? 0 : 0.05);
      o.position.lerpVectors(fran.p, p, f ** 0.92).y += 4 * 1.55 * f * (1 - f) + glad;
      o.quaternion.copy(fran.q).slerp(q, mjuk(f, 0.35, 1)).premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0.25, 1, 0.1).normalize(), mjuk(f, 0, 1) * 2 * P * (nr % 2 ? 1 : -1)));
      const k = 1 + (s.x - 1) * mjuk(f, 0.5, 1);
      o.scale.set(k * (1 + huk * 0.12), k * (1 - huk * 0.22), k * (1 + huk * 0.12));
    }
  }
}
