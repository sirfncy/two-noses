import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { boll, farga, hud, ihop, kontur, konturform, malat, pa, ror, sak, slump } from './former';

/** Jättepumpan efter krocken med trädet: två halvor med fruktkött och kärnor, och bitar av den i gräset. Samma i slutet av Traktoråkern och i scenen efter. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, RIBB = 13, V = 78, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Så tjockt är skalet med sitt fruktkött, som andel av radien. */
const TJOCK = 0.79;
/** Sprickan är taggig. Samma tal för båda halvorna, så att de passar ihop. */
const spricka = (a: number) => 0.1 * Math.sin(a * 5 + 1) + 0.07 * Math.sin(a * 11) + 0.05 * Math.sin(a * 23 + 2);

/** En halva. s = -1 är den vänstra och 1 den högra, där skaftet sitter. Brottet ligger mitt i pumpan. */
function halvform(R: number, B: number, s: number): G {
  const c = new THREE.Color(), M = 15;
  // v går från brottet (en halv pi) ut till sidan.
  const punkt = (a: number, v: number, k: number): P3 => {
    const ute = Math.max(0, Math.sin(v)) ** 0.66, rib = Math.abs(Math.sin((a * RIBB) / 2)) ** 0.6, r = R * ute * (1 - 0.075 * (1 - rib) * Math.min(1, ute * 1.3) * (k < 1 ? 0.5 : 1)) * k, x = -Math.cos(v) * B * (1 - 0.3 * Math.max(0, 1 - ute * 2.2)) * k;
    return [x, Math.cos(a) * r, Math.sin(a) * r];
  };
  const varv = (rad: (a: number) => P3[]) => Array.from({ length: V }, (_, i) => rad((i / V) * 2 * P)), brott = (a: number) => P / 2 + spricka(a), kant = s < 0 ? 0 : P;
  const ute = farga(hud(varv((a) => { const p = Array.from({ length: M + 1 }, (_, k) => punkt(a, brott(a) + (kant - brott(a)) * (k / M), 1)); return s < 0 ? p.reverse() : p; }), false, true), (x, y, z) => {
    const rib = Math.abs(Math.sin((Math.atan2(z, y) * RIBB) / 2)), f = brus(x * 0.7, y * 0.7, z * 0.7), prick = brus(x * 3.4, y * 3.4, z * 3.4);
    return c.set(rib < 0.26 ? '#cf5a14' : prick > 0.72 ? '#ffd08a' : f > 0.58 ? '#ffab42' : f < 0.42 ? '#f08620' : '#ff9a2e');
  });
  // Brottet: ljust fruktkött, mörkare närmast skalet.
  const ring = farga(hud(varv((a) => { const p = [1, 0.97, 0.9, 0.84, TJOCK].map((k, n) => { const q = punkt(a, brott(a), k); return [q[0] + s * 0.16 * Math.sin((n / 4) * P), q[1], q[2]] as P3; }); return s < 0 ? p : p.reverse(); }), false, true), (x, y, z) => {
    const d = Math.hypot(y, z) / R, f = brus(x * 2, y * 2.6, z * 2.6);
    return c.set(d > 0.945 ? '#e88a2a' : f > 0.6 ? '#ffe3a0' : f < 0.4 ? '#ffc65e' : '#ffd37c');
  });
  // Insidan: en grop med trådigt fruktkött.
  const inne = farga(hud(varv((a) => { const p = Array.from({ length: 11 }, (_, k) => { const q = punkt(a, brott(a) + (kant - brott(a)) * (k / 10), TJOCK); return q.map((n) => n * (1 - 0.05 * brus(a * 3, k * 0.8, 2))) as P3; }); return s < 0 ? p : p.reverse(); }), false, true), (x, y, z) => {
    const trad = brus(x * 1.1, Math.atan2(z, y) * 5, Math.hypot(y, z) * 0.8), djup = klam(Math.abs(x) / (B * TJOCK));
    return c.set(trad > 0.6 ? '#ffcf6e' : trad < 0.4 ? '#dd7a1c' : '#f39c34').multiplyScalar(1 - 0.22 * djup);
  });
  return ihop([ute, ring, inne]);
}
/** Kärnor och trådar i gropen, och skaftet på den högra halvan. */
function inuti(R: number, B: number, s: number): G {
  const del: G[] = [];
  for (let i = 0; i < 30; i++) {
    const a = slump(i, 5 + s) * 2 * P, r = R * 0.6 * Math.sqrt(slump(i, 9 + s)), x = s * B * TJOCK * Math.sqrt(Math.max(0, 1 - (r / (R * TJOCK)) ** 2)) * 0.9;
    del.push(pa(boll(0.3, i % 3 ? '#fff3d0' : '#f4dca4', 8), x - s * 0.12, Math.cos(a) * r, Math.sin(a) * r, [slump(i, 1) * 6, slump(i, 2) * 6, 0], [0.42, 1.25, 0.72]));
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * P + s, r = R * TJOCK * 0.93, till = a + 0.9 + slump(i, 3 + s) * 0.9, d = s * B * (0.3 + slump(i, 4) * 0.25);
    del.push(ror([[s * 0.25, Math.cos(a) * r, Math.sin(a) * r], [d * 0.8, Math.cos((a + till) / 2) * r * 0.62, Math.sin((a + till) / 2) * r * 0.62], [d, Math.cos(till) * r * 0.7, Math.sin(till) * r * 0.7]], 0.075, i % 2 ? '#ffd98a' : '#f0a23c', 9, 5));
  }
  return ihop(del);
}
/** Så ligger halvorna till slut, en på var sida om trädet: mitten, och åt vilket håll brottet pekar. */
const LIGGER = [{ x: -5, z: 1.1, n: [0.5, 0.5, 0.7] }, { x: 4.9, z: -0.5, n: [-0.56, 0.52, 0.65] }] as const;
/** Sekunder: smällen, och när halvorna slår i marken. */
const SPRICK = 0.1, NERE = 0.62;

export class Halvor {
  readonly g = new THREE.Group();
  /** Sekunder sedan krocken när bilden sist ändrades. */
  private t = -1;
  private delar;
  private bitar;

  /** R och B är pumpans radie och halva bredd, och `skaft` det gröna på högra sidan. */
  constructor(private R: number, B: number, skaft: G) {
    this.delar = LIGGER.map(({ x, z }, i) => {
      const s = i ? 1 : -1, g = new THREE.Group(), ute = halvform(R, B, s);
      g.add(sak(ute, 0.09), sak(ihop([inuti(R, B, s), ...(i ? [skaft] : [])]), 0.045));
      this.g.add(g);
      return { g, form: ute, fran: new THREE.Quaternion(), till: new THREE.Quaternion(), x, z, y: 0 };
    });
    // Kärnor och bitar av skalet som flyger ut och blir liggande.
    const karna = pa(boll(0.3, '#fff3d0', 8), 0, 0, 0, [0, 0, 0], [0.72, 0.4, 1.3]), bit = farga(new THREE.DodecahedronGeometry(0.5, 0).scale(1.3, 0.5, 0.9), (_x, y) => (y > 0.05 ? '#ffd37c' : '#f28f2a'));
    this.bitar = [{ form: karna, n: 34, k: 1 }, { form: bit, n: 15, k: 2 }].map(({ form, n, k }) => {
      const m = new THREE.InstancedMesh(form, malat, n), kant = new THREE.InstancedMesh(konturform(form), kontur(0.04), n);
      kant.instanceMatrix = m.instanceMatrix;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = kant.frustumCulled = false;
      this.g.add(m, kant);
      const plats = Array.from({ length: n }, (_, i) => { const a = (i + slump(i, k)) * 2.4, r = 3 + slump(i, k + 3) * 5.4; return { x: Math.sin(a) * r * 1.15, z: 1.2 + Math.abs(Math.cos(a)) * r * (i % 4 ? 0.95 : -0.4), h: 1.4 + slump(i, k + 5) * 3.4, tid: 0.5 + slump(i, k + 6) * 0.5, v: slump(i, k + 7) * 6, s: 0.8 + slump(i, k + 8) * 0.5 }; });
      return { m, plats };
    });
    this.krock(0, 99);
  }

  /** `vinkel` är hur långt pumpan hade rullat runt när den smällde i, och t sekunderna som har gått sedan dess. */
  krock(vinkel: number, t = 0) {
    this.delar.forEach((q, i) => {
      const s = i ? 1 : -1, p = q.form.attributes.position, v = new THREE.Vector3();
      q.fran.setFromEuler(new THREE.Euler(vinkel, 0, 0));
      q.till.setFromUnitVectors(new THREE.Vector3(-s, 0, 0), new THREE.Vector3(...LIGGER[i].n).normalize()).multiply(q.fran);
      // Hur högt mitten hamnar när den ligger på marken, lite nedtryckt i gräset.
      let lagst = 0;
      for (let k = 0; k < p.count; k++) lagst = Math.min(lagst, v.fromBufferAttribute(p, k).applyQuaternion(q.till).y);
      q.y = -lagst - 0.16;
    });
    this.t = -1;
    this.satt(t);
  }
  /** t är sekunder sedan krocken. */
  satt(t: number) {
    if (t === this.t || (t > 4 && this.t > 4)) return;
    this.t = t;
    const u = t - SPRICK, f = klam(u / (NERE - SPRICK)), mjuk = 1 - (1 - f) ** 1.7, gung = u > NERE - SPRICK ? Math.exp(-(t - NERE) * 3.4) * Math.sin((t - NERE) * 9.5) * 0.13 : 0;
    this.delar.forEach((q) => {
      q.g.position.set(q.x * mjuk, this.R + (q.y - this.R) * f + Math.sin(f * P) * 0.9, q.z * mjuk);
      q.g.quaternion.slerpQuaternions(q.fran, q.till, mjuk + gung);
    });
    const o = new THREE.Object3D();
    this.bitar.forEach(({ m, plats }) => {
      plats.forEach((q, i) => {
        const e = klam(u / q.tid), snurr = (1 - e) * 7;
        o.position.set(q.x * e, this.R * 0.9 * (1 - e) + Math.sin(e * P) * q.h + 0.1 * e, q.z * e);
        o.rotation.set(snurr, q.v + snurr, 0);
        o.scale.setScalar(u > 0 ? q.s : 0.001);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    });
  }
}
