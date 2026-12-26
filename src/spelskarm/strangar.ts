import * as THREE from 'three';
import { kontur, malat } from './former';
import type { P3 } from './skogsform';
import { ritaBaraISikte } from './skogsljus';
import type { Varldsvy } from './varldsvy';

/** Många smala rör som läggs om i varje bild men ritas ihop: lianer, rötter som hänger och rep. */
export class Strangar {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private nr: Float32Array;
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private f = new THREE.Vector3();
  /** Var varje rör ligger, från det bortersta till det närmaste. */
  private z: [bortre: number, hitre: number][] = [];
  private klot: [x: number, y: number, z: number, r: number][] = [];

  /** `antal` rör med `ringar` ringar längs och `sidor` hörn runt om. farg ger färgen i rör k, ring i. `linjeTill` är hur långt bort konturen och skuggan syns. */
  constructor(vy: Varldsvy, readonly antal: number, readonly ringar: number, private sidor: number, farg: (k: number, i: number, j: number) => THREE.Color, { kant = 0.03, skugga = true, linjeTill = 62, material = malat as THREE.Material, egna = {} as Record<string, (k: number, i: number) => number> } = {}) {
    const N = antal * ringar * sidor, f = new Float32Array(N * 3), index: number[] = [];
    this.lage = new Float32Array(N * 3);
    this.nr = new Float32Array(N * 3);
    for (let k = 0; k < antal; k++) for (let i = 0; i < ringar; i++) for (let j = 0; j < sidor; j++) {
      const n = (k * ringar + i) * sidor, m = (j + 1) % sidor;
      farg(k, i, j).toArray(f, (n + j) * 3);
      if (i < ringar - 1) index.push(n + j, n + m, n + sidor + j, n + sidor + j, n + m, n + sidor + m);
    }
    const nr = new THREE.BufferAttribute(this.nr, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(f, 3)).setIndex(index);
    for (const namn in egna) this.geo.setAttribute(namn, new THREE.BufferAttribute(Float32Array.from({ length: N }, (_, n) => egna[namn](Math.floor(n / (ringar * sidor)), Math.floor(n / sidor) % ringar)), 1));
    const kropp = new THREE.Mesh(this.geo, material), linje = new THREE.Mesh(this.geo, kontur(kant));
    kropp.castShadow = skugga;
    kropp.receiveShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
    vy.rot.add(this.g);
    ritaBaraISikte(vy, this.g, skugga, (syns) => this.klot.some((q) => syns(...q)));
    // De som ligger bakom kameran eller långt bort ritas inte.
    vy.uppdatera.push(() => { const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2; const finns = (langst: number) => this.z.some(([bortre, hitre]) => bortre < z + 22 && hitre > z - langst); kropp.visible = finns(62); linje.visible = finns(linjeTill); kropp.castShadow = skugga && linje.visible; });
  }

  /** Lägger rör k längs punkterna. r är tjockleken i varje ring. */
  satt(k: number, p: readonly (readonly [number, number, number])[], r: (i: number) => number) {
    const { ringar: n, sidor: m, a, b, f } = this;
    a.set(0.03, 0.02, 1);
    this.z[k] = [Math.min(...p.map((q) => q[2])), Math.max(...p.map((q) => q[2]))];
    const mitt = ([0, 1, 2] as const).map((e) => p.reduce((s, q) => s + q[e], 0) / p.length);
    this.klot[k] = [mitt[0], mitt[1], mitt[2], 0.2 + Math.max(...p.map((q) => Math.hypot(q[0] - mitt[0], q[1] - mitt[1], q[2] - mitt[2])))];
    for (let i = 0; i < n; i++) {
      const u = p[Math.min(n - 1, i + 1)], w = p[Math.max(0, i - 1)], c = p[i], rr = r(i);
      f.set(u[0] - w[0], u[1] - w[1], u[2] - w[2]).normalize();
      a.addScaledVector(f, -a.dot(f)).normalize();
      b.crossVectors(f, a);
      for (let j = 0; j < m; j++) {
        const v = (j / m) * 2 * Math.PI, q = ((k * n + i) * m + j) * 3, s = Math.sin(v), k_ = Math.cos(v);
        for (const [e, x, y] of [[0, a.x, b.x], [1, a.y, b.y], [2, a.z, b.z]] as const) (this.nr[q + e] = x * k_ + y * s), (this.lage[q + e] = c[e] + (x * k_ + y * s) * rr);
      }
    }
  }
  klart() {
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

/** Jämna punkter längs en mjuk kurva genom några få. */
export function mjukVag(p: P3[], n: number): P3[] {
  return new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal').getSpacedPoints(n - 1).map((q) => q.toArray() as P3);
}
