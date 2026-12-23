import * as THREE from 'three';
import { boll, cyl, farga, ihop, lada, pa, piller, ring, ror, sak } from '../former';
import { hjulform } from '../fordon';
import type { G } from './form';

/** Familjens röda bil från öppningen, i spelets skala: rund och glad, med öppna rutor. Den står med nosen åt +x och mitten i origo, på marken. */
const P = Math.PI, ROD = '#e8453c', LJUS = '#f36a5a', KRAM = '#fffaf0', MORK = '#3a3540', GUL = '#ffc933';
export const BIL = { l: 6.6, b: 3.3, h: 3.15 } as const;

export interface Bilen { g: THREE.Group; kaross: THREE.Group; hjul: THREE.Group[]; ljus: THREE.Mesh[] }
/** En båge av plåt över ett hjul. */
const skarmar = (x: number, s: number): G => pa(ring(0.84, 0.15, LJUS, P, [8, 20]), x, 0.74, s * (BIL.b / 2 - 0.1), [0, 0, 0], [1, 1, 1.6]);

export function bilen(): Bilen {
  const g = new THREE.Group(), kaross = new THREE.Group(), B = BIL.b;
  const under = ihop([
    pa(lada(BIL.l - 0.3, 0.95, B, ROD, 0.42), 0, 1.02, 0), pa(lada(2.2, 0.62, B * 0.94, ROD, 0.3), 2.02, 1.52, 0), pa(lada(1.35, 0.5, B * 0.94, ROD, 0.25), -2.45, 1.5, 0),
    pa(lada(BIL.l - 0.6, 0.12, B + 0.05, KRAM, 0.05), 0, 0.98, 0), pa(lada(0.34, 0.4, B * 0.98, '#d9dbe2', 0.14), BIL.l / 2 - 0.1, 0.62, 0), pa(lada(0.34, 0.4, B * 0.98, '#d9dbe2', 0.14), -BIL.l / 2 + 0.1, 0.62, 0),
    ...[-1, 1].flatMap((s) => [skarmar(2.05, s), skarmar(-2.05, s), pa(cyl(0.3, 0.34, 0.24, KRAM, 22), BIL.l / 2 - 0.12, 1.28, s * 1.05, [0, 0, -P / 2]), pa(piller(0.06, 0.3, GUL), -0.55, 1.36, s * (B / 2 + 0.03), [0, 0, P / 2]), pa(boll(0.13, '#ffd2c4', 10), -BIL.l / 2 + 0.03, 1.24, s * 1.15, [0, 0, 0], [0.5, 1, 1])]),
    pa(ror([[BIL.l / 2 + 0.06, 1.02, -0.55], [BIL.l / 2 + 0.12, 0.9, -0.25], [BIL.l / 2 + 0.13, 0.87, 0], [BIL.l / 2 + 0.12, 0.9, 0.25], [BIL.l / 2 + 0.06, 1.02, 0.55]], 0.06, KRAM, 16), 0, 0, 0),
  ]);
  // Taket på fyra smala stolpar. Rutorna är öppna, så att huvuden kan sticka ut.
  const stolpe = (x0: number, x1: number, s: number) => ror([[x0, 1.7, s * (B / 2 - 0.2)], [x1, 2.95, s * (B / 2 - 0.36)]], 0.1, ROD, 4, 8);
  const tak = ihop([
    pa(lada(3.1, 0.3, B * 0.86, ROD, 0.14), -0.52, 3.02, 0), pa(lada(2.7, 0.14, B * 0.72, LJUS, 0.06), -0.52, 3.18, 0), ...[-1, 1].flatMap((s) => [stolpe(1.5, 0.95, s), stolpe(-0.62, -0.62, s), stolpe(-2.35, -1.95, s)]),
    pa(lada(0.14, 0.12, B * 0.86, ROD, 0.05), 1.5, 1.76, 0),
  ]);
  const inre = ihop([pa(lada(3.7, 0.2, B * 0.84, MORK, 0.08), -0.5, 1.46, 0), pa(lada(0.36, 1.05, B * 0.78, '#8a5f30', 0.15), -1.95, 1.85, 0), ...[-0.72, 0.72].map((z) => pa(lada(0.32, 0.95, 1.05, '#8a5f30', 0.14), -0.35, 1.85, z)), pa(ring(0.34, 0.05, MORK), 0.95, 1.98, 0.72, [0, P / 2 - 0.35, 0])]);
  kaross.add(sak(ihop([under, tak]), 0.05), sak(inre, 0));
  const ljus = [-1, 1].map((s) => { const m = new THREE.Mesh(farga(new THREE.CircleGeometry(0.25, 20), '#fff2c4'), new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.set(BIL.l / 2 + 0.015, 1.28, s * 1.05); m.rotation.y = P / 2; kaross.add(m); return m; });
  const hjul = [2.05, -2.05].flatMap((x) => [-1, 1].map((s) => { const h = new THREE.Group(), q = sak(hjulform(0.68, 0.5, 12), 0.035); q.rotation.y = P / 2; h.add(q); h.position.set(x, 0.68, s * (B / 2 - 0.22)); return h; }));
  g.add(kaross, ...hjul);
  return { g, kaross, hjul, ljus };
}
