import * as THREE from 'three';
import type { Grottan } from '../../regler/oken/grottan';
import { GROTTA } from '../../varldar/oknen';
import { boll, cyl, farga, ihop, kantad, kontur, konturform, malat, pa, prick, slump } from '../former';
import { Taktring } from './taktring';
import { klam, mjuk } from './del';
import { P, platt, tona, type G } from './form';

/**
 * Fladdermössen. De sover i en klase ovanför öppningen, med stora öron och vingarna om sig. När lågan kommer nära släpper de taget och flyger runt i en virvel som fyller hela öppningen.
 * Tätt samlade blir de en boll, och då räcker ett skall för att alla ska fara iväg.
 */
const { sin, cos } = Math, PER = 13;
function kroppen(): G {
  const f = tona('#6a5288', '#9b82bd', -0.16, 0.2), ut: G[] = [
    kantad(pa(boll(0.15, f, 9), 0, -0.02, 0, [0.2, 0, 0], [0.9, 1.15, 0.86])), kantad(pa(farga(new THREE.SphereGeometry(0.11, 7, 5), '#d9c3ea'), 0, -0.04, 0.065, [0, 0, 0], [0.8, 1, 0.7]), 0.3),
    kantad(pa(boll(0.145, '#8c72ae', 9), 0, 0.17, 0.05, [0, 0, 0], [1.05, 0.95, 0.95])), kantad(pa(boll(0.06, '#c9afe0', 6), 0, 0.135, 0.175, [0, 0, 0], [1.2, 0.85, 0.8]), 0.5), kantad(prick(new THREE.Vector3(0, 0.155, 0.222), new THREE.Vector3(0, 0.2, 1), 0.022, '#3a2036'), 0.2),
  ];
  for (const s of [-1, 1]) {
    ut.push(kantad(pa(farga(new THREE.ConeGeometry(0.1, 0.27, 7), tona('#7b61a0', '#a98fc8', -0.13, 0.13)), s * 0.105, 0.36, 0.02, [0.12, 0, -s * 0.34], [1, 1, 0.5])), kantad(pa(farga(new THREE.ConeGeometry(0.06, 0.19, 5), '#f2a9c4'), s * 0.102, 0.342, 0.05, [0.12, 0, -s * 0.34], [1, 1, 0.4]), 0.1));
    ut.push(kantad(pa(boll(0.056, '#fff9e8', 7), s * 0.062, 0.2, 0.145, [0, 0, 0], [0.95, 1.15, 0.7]), 0.35), kantad(prick(new THREE.Vector3(s * 0.056, 0.2, 0.19), new THREE.Vector3(s * 0.1, 0.05, 1), 0.027, '#241230'), 0.1));
    ut.push(kantad(pa(farga(new THREE.ConeGeometry(0.014, 0.05, 5), '#ffffff'), s * 0.03, 0.088, 0.19, [P, 0, 0]), 0.2), kantad(pa(cyl(0.014, 0.014, 0.08, '#4b3563', 5), s * 0.05, -0.2, 0.01), 0.4));
  }
  return ihop(ut);
}
/** En vinge, från axeln och ut. Fingrarna syns som ljusa strålar. */
function vingen(s: 1 | -1): G {
  const g = platt((q) => {
    q.moveTo(0, 0.1); q.quadraticCurveTo(s * 0.22, 0.3, s * 0.46, 0.24); q.quadraticCurveTo(s * 0.62, 0.2, s * 0.68, -0.06);
    q.quadraticCurveTo(s * 0.56, -0.04, s * 0.5, -0.17); q.quadraticCurveTo(s * 0.4, -0.08, s * 0.31, -0.2); q.quadraticCurveTo(s * 0.2, -0.1, s * 0.1, -0.16); q.lineTo(0, -0.12); q.closePath();
  }, (x) => (Math.abs(x) > 0.5 ? '#4e3a74' : '#5f4889'), 0.012, 3);
  g.deleteAttribute('uv');
  const finger = [[0.46, 0.22, 0.5, -0.15], [0.42, 0.22, 0.31, -0.18]].map(([x0, y0, x1, y1]) => { const l = Math.hypot(x1 - x0, y1 - y0); const c = pa(cyl(0.012, 0.012, l, '#8d74b4', 4), (s * (x0 + x1)) / 2, (y0 + y1) / 2, 0.006, [0, 0, s * Math.atan2(x1 - x0, y0 - y1)]); c.deleteAttribute('uv'); return kantad(c, 0.1); });
  return ihop([kantad(g, 0.6), ...finger.map((c) => (g.index ? c : c.toNonIndexed()))]);
}
const flock = (g: G, n: number) => {
  const m = new THREE.InstancedMesh(g, malat, n), k = new THREE.InstancedMesh(konturform(g), kontur(0.03), n);
  k.instanceMatrix = m.instanceMatrix;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = k.frustumCulled = false;
  return { m, k };
};

export class Fladdermossen {
  readonly g = new THREE.Group();
  readonly ringar: Taktring[] = [];
  private kropp;
  private vanster;
  private hoger;
  private p: THREE.Vector3[];
  private fart: THREE.Vector3[];
  private o = new THREE.Object3D();
  private v = new THREE.Object3D();
  private mal = new THREE.Vector3();
  private q = new THREE.Vector3();
  /** Sekunder sedan varje svärm for iväg. */
  private borta = [9, 9, 9];
  /** Vart var och en är vänd, och hur mycket den lutar sig. De vänder sig dit de flyger, men aldrig i ett ryck. */
  private vand: number[];
  private lut: number[];
  /** Mitten som varje svärm flyger runt just nu, och vilken av dem som är på väg mot lågan. */
  private mitt: { x: number; z: number; ut: number }[];
  constructor(private r: Grottan, private hem: (n: number, k: number) => [number, number, number]) {
    const n = PER * r.svarm.length;
    this.kropp = flock(kroppen(), n);
    this.vanster = flock(vingen(-1), n);
    this.hoger = flock(vingen(1), n);
    for (const q of [this.kropp, this.vanster, this.hoger]) this.g.add(q.m, q.k);
    this.g.traverse((m) => (m.castShadow = false));
    this.p = Array.from({ length: n }, (_, i) => new THREE.Vector3(...hem(Math.floor(i / PER), i % PER)));
    this.fart = this.p.map(() => new THREE.Vector3());
    this.vand = this.p.map(() => 0);
    this.lut = this.p.map(() => 0);
    this.mitt = r.svarm.map(({ x, z }) => ({ x, z, ut: -1 }));
    this.o.add(this.v);
    for (let k = 0; k < r.svarm.length; k++) { const t = new Taktring(k === 2 ? 0.95 : 1.15, 'skall'); t.g.rotation.x = P / 2 - 0.5; this.ringar.push(t); }
  }
  /** `visa` säger om en svärm är nära nog att räkna ut. */
  rita(t: number, dt: number, laga: THREE.Vector3, visa: (n: number) => boolean) {
    const { r, o, v, mal } = this;
    this.g.visible = false;
    r.svarm.forEach((s, n) => {
      const har = visa(n);
      this.borta[n] = s.lage === 'borta' ? this.borta[n] + dt : 0;
      const syns = har && this.borta[n] < 2.4;
      this.g.visible ||= syns;
      // Den sista svärmen följer med lågan. När den ger sig iväg dit glider hela virveln efter.
      const c0 = this.mitt[n], ny = s.lage === 'sover' || !syns, foljer = ny ? 1 : 1 - Math.exp(-dt * 5);
      c0.x += (s.x - c0.x) * foljer;
      c0.z += (s.z - c0.z) * foljer;
      if (!s.dit) c0.ut = -1;
      else if (c0.ut < 0) c0.ut = Math.floor(s.tid * 0.7) % PER;
      const tat = mjuk(s.samlad), upp = s.lage === 'vaknar' ? mjuk(s.tid, 0, 0.7) : s.lage === 'sover' ? 0 : 1;
      for (let k = 0; k < PER; k++) {
        const i = n * PER + k, p = this.p[i];
        if (!syns) { o.scale.setScalar(0); this.satt(i, 0, 0); continue; }
        const a = slump(k, n) * 6.28, b = slump(k, n + 4), c = slump(k, n + 9), [hx, hy, hz] = this.hem(n, k), w = 2.6 + b * 1.7, v0 = t * w + a, R = (n === 2 ? 1.5 : 1.75) * (0.4 + 0.6 * c) * (1 - 0.68 * tat);
        // Virveln: runt, runt, och upp och ner i sin egen takt.
        mal.set(c0.x + cos(v0) * R, (n === 2 ? 2.25 : 1.75) + (b - 0.5) * 2.9 * (1 - 0.74 * tat) + sin(t * 2.1 + a) * 0.22 * (1 - tat * 0.6), c0.z + sin(v0) * R * 0.72);
        if (n !== 2) mal.y = Math.max(0.5, mal.y);
        // En av dem ger sig av mot lågan.
        if (k === c0.ut) mal.lerp(this.q.copy(laga).setY(laga.y + 0.1), sin(P * klam(s.dit / 0.9)));
        let vik = 0, ner = 0, stor = 1.28;
        const fore = this.q.copy(p);
        if (s.lage === 'borta') {
          const u = this.borta[n], ut = a * 0.5 - P * 0.75;
          p.x += (cos(ut) * 6.5 + sin(t * 9 + a) * 1.2) * dt; p.y += (2.4 + b * 3.2) * dt; p.z += (sin(ut) * 5 - 2) * dt;
          stor *= 1 - mjuk(u, 1.3, 2.3);
        } else if (upp < 1) {
          // De sover upp och ner, med vingarna om sig, och gungar lite.
          mal.lerp(this.q.set(hx, hy, hz), 1 - upp);
          p.copy(mal);
          ner = 1 - mjuk(upp, 0, 0.45); vik = 1 - mjuk(upp, 0.1, 0.5);
        } else p.lerp(mal, 1 - Math.exp(-dt * 11));
        this.fart[i].subVectors(p, fore).divideScalar(Math.max(dt, 1e-3));
        o.position.copy(p);
        o.rotation.set(0, 0, 0);
        o.rotation.order = 'YXZ';
        const f = this.fart[i], sover = s.lage === 'sover', at = sover ? sin(t * 0.9 + k) * 0.1 : Math.atan2(f.x, f.z + 1.6), svang = ny ? 1 : 1 - Math.exp(-dt * 12);
        this.vand[i] += Math.atan2(sin(at - this.vand[i]), cos(at - this.vand[i])) * svang;
        this.lut[i] += ((sover ? sin(t * 1.1 + k * 1.7) * 0.05 : klam(-f.x * 0.05, -0.5, 0.5)) - this.lut[i]) * svang;
        o.rotation.y = this.vand[i];
        o.rotation.z = P * ner + this.lut[i];
        o.scale.setScalar(stor * (0.86 + 0.28 * c));
        const slag = sin(t * (15 + b * 5) + a);
        this.satt(i, vik, slag);
      }
    });
    if (!this.g.visible) return;
    for (const f of [this.kropp, this.vanster, this.hoger]) f.m.instanceMatrix.needsUpdate = true;
    v.rotation.set(0, 0, 0);
  }
  private satt(i: number, vik: number, slag: number) {
    const { o, v } = this;
    v.position.set(0, 0, 0);
    v.rotation.set(0, 0, 0);
    v.scale.setScalar(1);
    o.updateMatrix();
    o.matrixWorld.copy(o.matrix);
    this.kropp.m.setMatrixAt(i, o.matrixWorld);
    // Hopfälld ligger vingen framför kroppen, som en kappa.
    for (const [s, f] of [[-1, this.vanster], [1, this.hoger]] as const) {
      v.position.set(s * 0.09 * (1 - vik * 0.6), 0.03, 0.02 + vik * 0.1);
      v.rotation.set(0, -s * vik * 1.05, s * slag * 0.75 * (1 - vik));
      v.scale.set(1 - 0.52 * vik, 1 + 0.15 * vik, 1);
      v.updateMatrix();
      v.matrixWorld.multiplyMatrices(o.matrixWorld, v.matrix);
      f.m.setMatrixAt(i, v.matrixWorld);
    }
  }
}
export const svarmhem = (n: number, k: number): [number, number, number] => {
  // Ovanför öppningen i en liten klase, och den sista svärmen högt upp i hörnet vid eldfatet.
  if (n < 2) { const { z, d } = GROTTA.portar.find((p) => Math.abs(p.z - GROTTA.svarmar[n][1]) < 0.1)!, u = (k - (PER - 1) / 2) / (PER / 2); return [GROTTA.svarmar[n][0] + u * 1.75, 3.9 - u * u * 0.7 + (k % 3) * 0.24, z + d / 2 + 0.36 + (k % 2) * 0.12]; }
  return [-1.5 + (k % 5) * 0.44 + (k > 8 ? 0.2 : 0), 5.3 - Math.floor(k / 5) * 0.46, GROTTA.fat[3][1] - 1.9 + (k % 2) * 0.16];
};
