import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import { PROPP, type MaskinLage } from '../regler/maskiner';
import { hogform } from './bygget';
import { farga, ihop, pa, slump, stra } from './former';
import { manga } from './gardsdjur';
import { kanaldjup } from './kanal';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, HALM = ['#c9a94f', '#a9b653', '#8fae48'];
/**
 * Högarna som den stora jordhögen består av: plats från mitten, radie och höjd.
 * Den första är väggen som vattnet till sist bryter igenom. De andra är ett tag var.
 */
const HOGAR: [x: number, z: number, R: number, h: number][] = [
  [0, 0, 1.45, PROPP.sist + 0.16],
  [-1.02, 0.3, 0.98, 0.74], [1.04, 0.22, 0.96, 0.78], [-0.42, 0.98, 0.92, 0.6], [0.52, 0.94, 0.9, 0.64], [-0.5, -0.86, 0.98, 0.82], [0.56, -0.84, 0.96, 0.78], [-0.4, 0.02, 0.98, 1.12], [0.4, 0.06, 1, 1.24],
];
const KLUMPAR = 16;

/** Jordhögen sist i kanalen. Högen närmast den som gräver försvinner först, och när bara väggen är kvar brister den så att jord och vatten sprutar. */
export function jordhogen(vy: Varldsvy, q: MaskinLage) {
  if (!q.m.propp || !q.proppad) return;
  const { v } = vy, [x0, z0] = q.m.propp, g = new THREE.Group(), o = new THREE.Object3D();
  const klump = (x: number, y: number, z: number, r: number, i: number) => pa(farga(new THREE.DodecahedronGeometry(r, 0), i % 2 ? '#9a6a3e' : '#80522e'), x, y, z, [i, i * 2, i * 0.7], [1.25, 0.75, 1]);
  const form = ihop([
    hogform(1, 1, 3, (x, y, z) => (y > 0.86 ? '#a9764a' : brus(x * 4 + 2, y * 4, z * 4) > 0.6 ? '#6f4527' : y > 0.5 ? '#94643a' : '#80522e')),
    ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + slump(i, 3), r = 0.45 + slump(i, 5) * 0.5; return klump(Math.sin(a) * r, 1 - (r * 0.98) ** 1.7 + 0.01, Math.cos(a) * r, 0.05 + slump(i, 8) * 0.06, i); }),
    ...[0.6, 2.9].flatMap((a, i) => [-1, 0, 1].map((k) => pa(stra(0.3 + slump(i, k) * 0.2, k * 0.12, HALM[(i + k + 3) % 3], 0.045), Math.sin(a) * 0.3 + k * 0.05, 0.84, Math.cos(a) * 0.3, [0, a + k, 0]))),
  ]);
  const hog = manga(vy, form, HOGAR.length, 0.045), flyg = manga(vy, ihop([klump(0, 0, 0, 0.16, 1)]), KLUMPAR, 0.03);
  for (const { m, k } of [hog, flyg]) (m.frustumCulled = k.frustumCulled = false), g.add(m, k);
  vy.rot.add(g);
  vy.bitar.push({ g, z: z0, d: 8 });
  const ring = vy.ring(PROPP.r + 0.5, 'alla', 'flera', x0, 0.07, z0, 2 * INST.handling.proppTag);
  const kvar = HOGAR.map(() => 1), mal = HOGAR.map(() => 1), sett = [...q.propp];
  const bitar = Array.from({ length: KLUMPAR }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, snurr: 0 }));
  let brast = -1, stank = 0;
  vy.uppdatera.push((t, dt) => {
    v.hundar.forEach((h, i) => {
      for (; sett[i] > q.propp[i]; sett[i]--) {
        // Toppen rasar ner sist, så den räknas som lite längre bort.
        const nr = HOGAR.map(([x, z], n) => ({ n, d: n && mal[n] ? Math.hypot(x0 + x - h.x, z0 + z - h.z) + (n > 6 ? 0.9 : 0) : 99 })).sort((a, b) => a.d - b.d)[0].n;
        mal[nr] = 0;
      }
    });
    if (!q.proppad && brast < 0) {
      brast = 0;
      mal.fill(0);
      bitar.forEach((b, i) => { const a = slump(i, 2) * 2 * P, ut = 1 + slump(i, 4) * 3.4; Object.assign(b, { x: x0 + Math.sin(a) * 0.5, y: 0.3, z: z0 + Math.cos(a) * 0.5, vx: Math.sin(a) * ut, vy: 3.6 + slump(i, 6) * 3.4, vz: Math.cos(a) * ut - 1.6, snurr: 4 + slump(i, 7) * 8 }); });
    }
    g.visible = brast < 0 || brast < 9;
    ring.rita(t, dt, { visa: q.klar && q.proppad, nara: vy.lockar(x0, z0, PROPP.r + 1.2, () => q.klar), fyllt: [INST.handling.proppTag - q.propp[0], INST.handling.proppTag - q.propp[1]] });
    if (!g.visible) return;
    // När någon som har tag kvar är nära skakar den till, precis som de små jordhögarna.
    const ruska = q.klar && ([0, 1] as const).some((i) => { const h = v.handling(i); return h.typ === 'grav' && h.propp === q; }) ? Math.sin(t * 17) * 0.035 * Math.max(0, Math.sin(t * 3.2)) : 0;
    HOGAR.forEach(([x, z, R, h], n) => {
      kvar[n] += (mal[n] - kvar[n]) * Math.min(1, dt * (n ? 11 : 16));
      const k = kvar[n];
      o.position.set(x0 + x, k < 0.02 ? -5 : 0, z0 + z);
      o.rotation.set(0, n * 2.3, ruska * (n % 2 ? 1 : -1));
      // De som är kvar sjunker ihop lite för varje tag.
      const ihopsjunken = 1 - (n ? 0.04 : 0) * mal.filter((m) => !m).length;
      o.scale.set(R * (1 + (1 - k) * 0.25), h * k * ihopsjunken, R * (1 + (1 - k) * 0.25));
      o.updateMatrix();
      hog.m.setMatrixAt(n, o.matrix);
    });
    hog.m.instanceMatrix.needsUpdate = true;
    if (brast >= 0) {
      brast += dt;
      // Vattnet forsar igenom.
      if (brast < 0.8 && (stank -= dt) < 0) {
        stank = 0.04;
        vy.puff(x0 + (Math.random() - 0.5) * 1.5, 0.1, z0 + 0.8 - brast * 3.6, Math.random() < 0.6 ? '#e4f9fd' : '#9fdcf5', 3, 4.6 - brast * 2);
      }
    }
    bitar.forEach((b, i) => {
      if (brast >= 0 && b.y > -3) {
        // De som hamnar i kanalen eller i diket följer med vattnet, resten blir liggande.
        const mark = b.z < z0 - 2.6 || kanaldjup(b.x, b.z).djup > 0.05 ? -3.1 : 0.04;
        if (b.y > mark || b.vy > 0) {
          b.vy -= 17 * dt;
          b.x += b.vx * dt;
          b.y = Math.max(mark, b.y + b.vy * dt);
          b.z += b.vz * dt;
        } else b.snurr = 0;
      }
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(b.snurr * t, i * 2, b.snurr * t * 0.6);
      o.scale.setScalar(brast < 0 ? 0.001 : 0.6 + slump(i, 9) * 0.9);
      o.updateMatrix();
      flyg.m.setMatrixAt(i, o.matrix);
    });
    flyg.m.instanceMatrix.needsUpdate = true;
  });
}
