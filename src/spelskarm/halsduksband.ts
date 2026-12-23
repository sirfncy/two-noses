import * as THREE from 'three';
import { kontur, malat } from './former';
import { HUSSE } from './sakerna';

/** Halsduken som hänger och fladdrar efter den som bär den i munnen: en kedja av punkter som drar varandra, klädd med ett randigt band. */
const N = 30, BIT = 0.072, HALV = 0.13, TJOCK = 0.028, FRANSAR = 6, { sin, max } = Math;
/** Bandets fyra hörn, åt sidan och uppåt. */
const HORN = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
export class Halsduksband {
  readonly g = new THREE.Group();
  readonly p = Array.from({ length: N }, () => new THREE.Vector3());
  private forr = this.p.map((q) => q.clone());
  private geo = new THREE.BufferGeometry();
  private lage = new Float32Array((N * 4 + FRANSAR * 16) * 3);
  constructor() {
    const farg = new Float32Array(this.lage.length), c = new THREE.Color(), index: number[] = [];
    for (let i = 0; i < N; i++) {
      c.set(Math.floor((i / (N - 1)) * 12.99) % 2 ? HUSSE.vit : HUSSE.bla);
      for (let k = 0; k < 4; k++) c.toArray(farg, (i * 4 + k) * 3);
      if (i < N - 1) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = a + 4, d = i * 4 + ((k + 1) % 4), e = d + 4; index.push(a, d, b, d, e, b); }
    }
    // Fransarna är små snören i båda ändarna.
    for (let j = 0; j < FRANSAR * 2; j++) {
      const n = N * 4 + j * 8;
      c.set(HUSSE.vit);
      for (let k = 0; k < 8; k++) c.toArray(farg, (n + k) * 3);
      for (let k = 0; k < 4; k++) { const a = n + k, d = n + ((k + 1) % 4); index.push(...(j < FRANSAR ? [a, a + 4, d, d, a + 4, d + 4] : [a, d, a + 4, d, d + 4, a + 4])); }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('color', new THREE.BufferAttribute(farg, 3)).setIndex(index);
    const m = new THREE.Mesh(this.geo, malat), k = new THREE.Mesh(this.geo, kontur(0.03));
    m.castShadow = true;
    m.frustumCulled = k.frustumCulled = false;
    this.g.add(m, k);
  }
  /** Lägger hela halsduken på en gång, från den som bär den och bakåt. */
  lagg(fran: THREE.Vector3, at: THREE.Vector3) {
    this.p.forEach((q, i) => (q.copy(fran).addScaledVector(at, i * BIT), this.forr[i].copy(q)));
    this.klad();
  }
  /** Lägger den längs en egen väg, från 0 till 1. */
  forma(f: (s: number) => readonly [number, number, number]) {
    this.p.forEach((q, i) => q.set(...f(i / (N - 1))));
    this.klad();
  }
  /** `mun` är där den hålls. `golv` säger var marken är. */
  steg(mun: THREE.Vector3, dt: number, t: number, golv: (x: number, z: number) => number) {
    const { p, forr } = this, v = new THREE.Vector3();
    for (let kvar = Math.min(dt, 0.1); kvar > 1e-5; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120);
      p.forEach((q, i) => {
        if (!i) return;
        v.subVectors(q, forr[i]).multiplyScalar(0.985);
        forr[i].copy(q);
        q.add(v);
        q.y -= 6.5 * h * h;
        // Fladdret växer utåt änden.
        q.x += sin(t * 13 + i * 0.7) * 0.9 * h * h * i * 0.3;
        q.y += sin(t * 11 + i * 0.55) * 0.9 * h * h * i * 0.3;
      });
      for (let varv = 0; varv < 6; varv++) {
        p[0].copy(mun);
        for (let i = 1; i < N; i++) {
          v.subVectors(p[i], p[i - 1]);
          const l = v.length() || 1, k = (l - BIT) / l;
          if (i === 1) p[i].addScaledVector(v, -k);
          else p[i].addScaledVector(v, -k * 0.5), p[i - 1].addScaledVector(v, k * 0.5);
        }
      }
      for (const q of p) q.y = max(q.y, golv(q.x, q.z) + 0.06);
    }
    this.klad();
  }
  private klad() {
    const { p, lage } = this, t = new THREE.Vector3(), w = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), upp = new THREE.Vector3(0.12, 1, 0.08).normalize();
    p.forEach((q, i) => {
      t.subVectors(p[Math.min(N - 1, i + 1)], p[max(0, i - 1)]).normalize();
      // Bredden följer med från led till led, så att bandet aldrig slår runt.
      n.crossVectors(t, upp).normalize();
      w.crossVectors(n, t).addScaledVector(n, 0.5).normalize();
      w.addScaledVector(t, -w.dot(t)).normalize();
      n.crossVectors(t, w).normalize();
      const s = i < 2 ? 0.55 + i * 0.25 : 1;
      HORN.forEach(([a, b], k) => lage.set([q.x + w.x * a * HALV * s + n.x * b * TJOCK, q.y + w.y * a * HALV * s + n.y * b * TJOCK, q.z + w.z * a * HALV * s + n.z * b * TJOCK], (i * 4 + k) * 3));
      if (i && i < N - 1) return;
      const ut = i ? 1 : -1;
      for (let j = 0; j < FRANSAR; j++) {
        const m = N * 4 + ((i ? FRANSAR : 0) + j) * 8, sida = (((j + 0.5) / FRANSAR) * 2 - 1) * HALV * s, lang = 0.1 + 0.02 * sin(j * 5);
        HORN.forEach(([a, b], k) => [0, 1].forEach((e) => { const u = sida * (1 + e * 0.12) + a * (e ? 0.009 : 0.015), h = b * (e ? 0.008 : 0.014) - e * 0.012 * sin(j * 3); lage.set([q.x + t.x * ut * lang * e + w.x * u + n.x * h, q.y + t.y * ut * lang * e + w.y * u + n.y * h, q.z + t.z * ut * lang * e + w.z * u + n.z * h], (m + e * 4 + k) * 3); }));
      }
    });
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.setAttribute('kontur', this.geo.attributes.normal);
  }
}
