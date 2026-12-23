import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fabriken } from '../regler/fabriken';
import { klam, mjuk, type P3 } from './fabriksform';
import type { Varldsvy } from './varldsvy';

/**
 * Kameran under åkturen i chokladkanan. Den följer med upp i maskinens händer, åker högt bakom hundarna så att båda rännorna syns, står still vid sjön och ser hoppet ner i grädden.
 * Allt räknas om efter spelets vanliga kamera och tonar över från den, utan klipp.
 */
const V3 = THREE.Vector3;
/** Så många sekunder tar det att gå över till ett läge. `spelet` är den vanliga kameran. */
const BYTE = { spelet: 1.8, lyftet: 1.7, aker: 1.5, sjon: 1.5, flyger: 1.1, gradde: 1.2 };
type Namn = keyof typeof BYTE;
interface Vinkel { namn: Namn; lage: P3; mal: P3; f: number; fov: number }
/** Så långt framför kameran ligger punkten den tittar på när två lägen blandas. */
const BLICK = 20;

/** Byter mellan två kameror utan ryck: skillnaden mellan dem, och skillnaden i fart, läggs på den nya och tonar ut till noll. */
class Overgang {
  private namn: Namn = 'spelet';
  private ut: number[] | null = null;
  private ra: number[] = [];
  private fart: number[] = [];
  private d: number[] = [];
  private dv: number[] = [];
  private t = 9;
  private ny = false;
  borja() { this.ut = null; }
  get farten() { return this.ut ? this.fart : null; }
  steg(namn: Namn, ra: number[], dt: number) {
    const d = Math.max(dt, 1 / 240), fore = this.ut;
    if (!fore) (this.t = 9), (this.ny = false), (this.fart = ra.map(() => 0));
    else if (namn !== this.namn) (this.d = ra.map((q, i) => fore[i] + this.fart[i] * d - q)), (this.dv = ra.map(() => 0)), (this.t = 0), (this.ny = true);
    else {
      if (this.ny) (this.dv = ra.map((q, i) => this.fart[i] - (q - this.ra[i]) / d)), (this.ny = false);
      this.t += d;
    }
    this.namn = namn;
    this.ra = ra;
    const T = BYTE[namn], s = Math.min(1, this.t / T), a = 1 - s * s * s * (10 - 15 * s + 6 * s * s), b = T * (s - s * s * s * (6 - 8 * s + 3 * s * s));
    const ut = s < 1 ? ra.map((q, i) => q + this.d[i] * a + this.dv[i] * b) : ra;
    if (fore) this.fart = ut.map((q, i) => (q - fore[i]) / d);
    return (this.ut = ut);
  }
}

export class Chokladkamera {
  private lage = new V3();
  private mal = new V3();
  private fov = 36;
  private namn: Namn = 'spelet';
  private over = new Overgang();
  constructor(private f: Fabriken) {}

  private valj(vy: Varldsvy, smal: number): Vinkel | null {
    const K = this.f.kanan, { sjo, gradde, z: borjan } = K.d, [a, o] = vy.v.hundar, x = (a.x + o.x) / 2, y = (a.y + o.y) / 2, z = (a.z + o.z) / 2, isar = Math.hypot(a.x - o.x, a.z - o.z);
    if (vy.film || K.fas === 'stilla' || K.fas === 'redo' || K.fas === 'klar') return null;
    if (K.fas === 'lyfter') {
      // Först bakom händerna. Högst upp ser man hela vägen ner.
      const upp = mjuk(K.t / INST.fabrik.kanan.lyft, 0.35, 1);
      return { namn: 'lyftet', lage: [0, y + 6 + upp * 1.2, Math.min(z + 15.5 * smal, borjan + 27)], mal: [0, y + 1.6 - upp * 2.4, z - 7], f: 5, fov: 38 + upp * 6 };
    }
    if (K.fas === 'aker') {
      const vid = klam((isar - 5) / 5), fram = klam((z - (sjo.z + 14)) / 10);
      return { namn: 'aker', lage: [x * 0.6, y + 7.1 + vid * 2, z + (11.4 + vid * 3) * smal], mal: [x * 0.85, y - 0.2, z - 4.4], f: 6, fov: 41 + fram * 2 };
    }
    if (K.fas === 'virvlar') return { namn: 'sjon', lage: [sjo.x, sjo.y + 15.6, sjo.z + 16 * smal], mal: [sjo.x, sjo.y + 0.2, sjo.z - 1.2], f: 4, fov: 32 };
    if (K.fas === 'flyger') return { namn: 'flyger', lage: [0, Math.max(6.6, y + 3), z + 11.5 * smal], mal: [0, 0.9 + y * 0.62, z - 2.5], f: 4.5, fov: 38 };
    return { namn: 'gradde', lage: [0, 5, gradde.z + 10.6 * smal], mal: [0, 0.9, gradde.z - 0.6], f: 4, fov: 36 };
  }

  rita(vy: Varldsvy, kam: THREE.PerspectiveCamera, dt: number) {
    const q = this.valj(vy, Math.max(1, 1.35 / kam.aspect)), { over } = this, namn = q?.namn ?? 'spelet';
    let ra = [...kam.position.toArray(), ...new V3(0, 0, -BLICK).applyQuaternion(kam.quaternion).add(kam.position).toArray(), kam.fov];
    if (q) {
      if (namn !== this.namn) {
        // Det nya läget släpar efter precis så mycket som farten kräver.
        const v = over.farten ?? ra.map(() => 0);
        this.lage.set(...q.lage).addScaledVector(new V3(v[0], v[1], v[2]), -1 / q.f);
        this.mal.set(...q.mal).addScaledVector(new V3(v[0], v[1], v[2]), -1 / q.f);
        this.fov = q.fov;
      } else {
        const s = 1 - Math.exp(-q.f * dt);
        this.lage.lerp(new V3(...q.lage), s);
        this.mal.lerp(new V3(...q.mal), s);
        this.fov += (q.fov - this.fov) * Math.min(1, dt * 3);
      }
      ra = [...this.lage.toArray(), ...this.mal.clone().sub(this.lage).setLength(BLICK).add(this.lage).toArray(), this.fov];
    }
    this.namn = namn;
    if (vy.film) return over.borja();
    const n = over.steg(namn, ra, dt);
    kam.position.set(n[0], n[1], n[2]);
    kam.lookAt(n[3], n[4], n[5]);
    kam.fov = n[6];
    kam.updateProjectionMatrix();
    kam.updateMatrixWorld();
  }
}
