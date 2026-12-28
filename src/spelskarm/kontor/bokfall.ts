import * as THREE from 'three';
import { INST } from '../../installningar';
import { BOKHYLLA as B, OVERHYLLA as O, PARMHYLLA as V, TRAPPAN as S } from '../../regler/kontor/trappan';
import { darr, klam, mjuk } from './del';
import { P, type V3 } from './form';

/**
 * Hur pärmarna och böckerna far ner från hyllorna och blir trappsteg. Ingen av dem får fara igenom planet som den stod på:
 * den puttas ut med fart, är aldrig lägre än hyllan så länge den är ovanför den, och vänder sig först när den har gått fri.
 * Provet i `tester/kontoret-bokfall.test.ts` läser samma väg.
 */
export type Hylla = 'V' | 'B' | 'O';
export interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
/** `matt` är bredd, höjd och djup. Den släpper vid `t0` och landar vid `t1`. `hopp` är hur högt den studsar, `fart` hur mycket av farten den får på en gång, och efter andelen `fri` av vägen vänder den sig. */
export interface Fall { nr: number; matt: V3; fran: Pose; till: Pose; t0: number; t1: number; hopp: number; fart: number; fri: number; hylla: Hylla }
const T = INST.kontor.trappa.faller, ETT = new THREE.Vector3(1, 1, 1);
const pose = (x: number, y: number, z: number, r: V3 = [0, 0, 0]): Pose => ({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)) });

/** De lösa planen: mitten av ovansidan, måtten och platsen som de lutar kring. Bokhyllans plan sitter fast. */
export const PLAN: Record<Hylla, { p: V3; matt: V3; kring: [x: number, y: number] }> = {
  V: { p: [-10.9, V.y, V.z], matt: [6, 0.28, 4], kring: [-9.7, V.y] }, B: { p: [10.9, B.y, B.z], matt: [6.4, 0.28, 3.3], kring: [8.6, B.y] }, O: { p: [-10.3, O.y, O.z], matt: [7.2, 0.3, 7.4], kring: [-8.6, O.y] },
};
const [m1, m2, skala] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
/** Allt på en lös hyllplan följer med när den lutar över konsolens ände. */
export const lutning = (h: Hylla, v: number) => { const [x, y] = PLAN[h].kring; return m1.makeTranslation(x, y, 0).multiply(m2.makeRotationZ(v)).multiply(m2.makeTranslation(-x, -y, 0)); };

/** Hur mycket hyllan lutar: `drag` är hur hårt bandet dras, `vick` sekunder sedan den fick en smäll och `slapper` om det är den smällen som får ner böckerna. */
export const lutar: Record<Hylla, (vick: number, drag: number, slapper: boolean) => number> = {
  V: (vick, drag) => -(drag * 0.3) - darr(vick, 26, 6) * 0.05, B: (vick) => darr(vick, 26, 6) * 0.05,
  // Den studsar bara åt ett håll och börjar från noll, annars hoppar böckerna till i en enda bild.
  O: (vick, _drag, slapper) => (vick > 3 ? 0 : -Math.abs(Math.sin(vick * 22)) * Math.exp(-vick * 4) * (slapper ? 0.12 : 0.06)),
};

export const FALL: Fall[] = [
  { nr: 2, matt: [4, 1.1, 3], fran: pose(-8.35, V.y + 2, V.z + 0.25, [0, 0, P / 2]), till: pose(S[0].x, 0, S[0].z), t0: 0.03, t1: T.parmar[0], hopp: 1, fart: 1.1, fri: 0.05, hylla: 'V' },
  { nr: 3, matt: [3.8, 1.1, 2.8], fran: pose(-9.55, V.y + 1.9, V.z + 0.1, [0, 0, P / 2]), till: pose(S[1].x + 0.12, 0, S[1].z, [0, 0.03, 0]), t0: 0.12, t1: T.parmar[0] + 0.17, hopp: 1.4, fart: 1.1, fri: 0.05, hylla: 'V' },
  { nr: 4, matt: [3.8, 1.1, 2.8], fran: pose(-10.75, V.y + 1.9, V.z, [0, 0, P / 2]), till: pose(S[1].x, 1.1, S[1].z, [0, -0.02, 0]), t0: 0.2, t1: T.parmar[1], hopp: 1.6, fart: 1.1, fri: 0.05, hylla: 'V' },
  { nr: 5, matt: [3.8, 1.5, 2.7], fran: pose(8.15, B.y + 1.9, B.z + 0.1, [0, 0, -P / 2]), till: pose(S[3].x - 0.06, 0, S[3].z, [0, 0.04, 0]), t0: 0.02, t1: T.bocker[0] - 0.32, hopp: 1.2, fart: 1.1, fri: 0.05, hylla: 'B' },
  { nr: 6, matt: [3.7, 1.4, 2.6], fran: pose(9.75, B.y + 1.85, B.z, [0, 0, -P / 2]), till: pose(S[3].x + 0.08, 1.5, S[3].z, [0, -0.05, 0]), t0: 0.08, t1: T.bocker[0] - 0.15, hopp: 1.8, fart: 1.1, fri: 0.05, hylla: 'B' },
  { nr: 7, matt: [3.8, 1.5, 2.7], fran: pose(11.25, B.y + 1.9, B.z + 0.05, [0, 0, -P / 2]), till: pose(S[3].x, 2.9, S[3].z), t0: 0.14, t1: T.bocker[0], hopp: 2, fart: 1.1, fri: 0.05, hylla: 'B' },
  { nr: 8, matt: [3.8, S[4].topp, 2.7], fran: pose(-8.3, O.y, O.z + 0.2, [0, P / 2, 0]), till: pose(S[4].x, 0, S[4].z), t0: 0.04, t1: T.overst[0], hopp: 2.2, fart: 1.2, fri: 0.29, hylla: 'O' },
  { nr: 9, matt: [S[5].b, S[5].topp, S[5].d], fran: pose(-11.5, O.y, O.z, [0, P / 2, 0]), till: pose(S[5].x, 0, S[5].z), t0: 0.14, t1: T.overst[1], hopp: 4.4, fart: 1.4, fri: 0.45, hylla: 'O' },
];

/** Var den är `s` sekunder efter skallet, när hyllan lutar `v`. Före `t0` följer den med hyllan. */
export function falla(f: Fall, s: number, v: number, m: THREE.Matrix4, p: THREE.Vector3, q: THREE.Quaternion) {
  m.copy(lutning(f.hylla, v)).multiply(m2.compose(f.fran.p, f.fran.q, ETT));
  const tid = s - f.t0;
  if (s < 0 || tid <= 0) return;
  m.decompose(p, q, skala);
  const u = klam(tid / (f.t1 - f.t0)), w = (u < 0.15 ? (u * u) / 0.3 : u - 0.075) / 0.925, e = w * (f.fart + (1 - f.fart) * w), till = f.till.p;
  // En enda båge ner till platsen.
  p.set(p.x + (till.x - p.x) * e, p.y + (till.y - p.y) * u * u + f.hopp * 2 * u * (1 - u), p.z + (till.z - p.z) * mjuk(u, f.fri, 0.97));
  q.slerp(f.till.q, mjuk(u, f.fri, 0.97));
  m.compose(p, q, ETT);
}
