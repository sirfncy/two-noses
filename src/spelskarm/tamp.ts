import * as THREE from 'three';
import { VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';

type P3 = readonly [number, number, number];
const N = 30, KNUT = 9, LJUS = new THREE.Color('#ecd9a6'), MORK = new THREE.Color('#cfae6e');
/** Det som hänger ut på andra sidan munnen, i meter. */
const UT = 0.42;

/**
 * En repände att ta i munnen: den ligger på marken med en knut och en tofs i hundens färg, och hoppar upp i munnen när hunden biter tag.
 * `vila` är var änden ligger, och `repfarg` två färger för en liana eller ett snöre som inte är av vanligt rep. `rita` får veta var repet sitter fast och om någon håller i det, och `vem` är den hundens nummer.
 */
export class Tamp {
  private slang: Slang;
  /** 0 = ligger på marken, 1 = i munnen. */
  private q = 0;
  private mun = new THREE.Vector3();
  private mitt = Array.from({ length: N }, () => new THREE.Vector3());
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  constructor(private vy: Varldsvy, vem: 'skall' | 'klibb', readonly vila: P3, private r = 0.06, repfarg: readonly [THREE.ColorRepresentation, THREE.ColorRepresentation] | null = null) {
    const farg = new THREE.Color(VEMFARG[vem]), [ljust, morkt] = repfarg ? repfarg.map((f) => new THREE.Color(f)) : [LJUS, MORK], ljus = farg.clone().lerp(new THREE.Color('#fff6e2'), 0.55);
    this.slang = new Slang(N, 7, (i, j) => (i < N - KNUT ? ((i + j) % 3 ? ljust : morkt) : i < N - 4 ? farg : j % 2 ? ljus : farg), 0.03);
    this.mun.set(...vila);
    // Repet ritas först när det syns. Den som frågar efter änden innan dess ska inte få mitten av världen.
    for (const p of this.mitt) p.set(...vila);
    vy.rot.add(this.slang.g);
    vy.bitar.push({ g: this.slang.g, z: vila[2], d: 6 });
  }
  get g() { return this.slang.g; }
  /** Spetsen på repet, på marken eller hängande ur munnen. */
  get ande() { return this.mitt[N - 1].toArray() as unknown as P3; }
  /** fast är var repet sitter i saken, och vem numret på hunden som håller i änden, eller null. */
  rita(t: number, dt: number, fast: THREE.Vector3, vem: number | null) {
    if (vem !== null) this.mun.copy(this.vy.munnar[vem]);
    this.q = vem !== null ? Math.min(1, this.q + dt / 0.14) : Math.max(0, this.q - dt / 0.3);
    if (!this.g.visible) return;
    const q = this.q * this.q * (3 - 2 * this.q), { a, b, vila, mitt } = this, k = N - KNUT, golv = vila[1] + this.r;
    // Änden: på marken eller i munnen, med en liten båge på vägen.
    a.set(vila[0], golv, vila[2]).lerp(this.mun, q).y += Math.sin(this.q * Math.PI) * 0.35 * (vem === null ? 1 : 0.4);
    // Böjen: slakt ner till marken när det ligger, spänt med en darrning när någon drar.
    b.set(fast.x + (vila[0] - fast.x) * 0.22, golv - 0.1, fast.z + (vila[2] - fast.z) * 0.22).lerp(mitt[0].copy(fast).add(a).multiplyScalar(0.5), q);
    b.y += q * (Math.sin(t * 31) * 0.035 - 0.05);
    const ux = a.x - fast.x, uz = a.z - fast.z, ul = Math.hypot(ux, uz) || 1;
    for (let i = 0; i < N; i++) {
      const p = mitt[i];
      if (i < k) {
        const f = i / (k - 1), g = 1 - f;
        p.set(g * g * fast.x + 2 * g * f * b.x + f * f * a.x, g * g * fast.y + 2 * g * f * b.y + f * f * a.y, g * g * fast.z + 2 * g * f * b.z + f * f * a.z);
        p.y = Math.max(p.y, Math.min(golv, fast.y));
      } else {
        // Knuten och tofsen: längs marken, eller hängande vid sidan av hakan.
        const f = (i - k + 1) / KNUT, vag = Math.sin(t * 9 + f * 3) * 0.05 * q;
        p.set(a.x + (ux / ul) * UT * f * (1 - q * 0.75) + (-uz / ul) * (0.24 * q * Math.min(1, f * 2) + vag), a.y - q * UT * 0.8 * f * f, a.z + (uz / ul) * UT * f * (1 - q * 0.75) + (ux / ul) * (0.24 * q * Math.min(1, f * 2) + vag));
        p.y = Math.max(p.y, golv);
      }
    }
    this.slang.satt(mitt, (i) => {
      const n = i - k;
      return n < 0 ? this.r : n < 4 ? this.r + 0.09 * Math.sin(((n + 0.5) / 4) * Math.PI) : this.r * (0.9 + 0.35 * (n - 4)) * (n === KNUT - 1 ? 0.2 : 1);
    });
  }
}
