import * as THREE from 'three';
import type { SAKERNA } from '../regler/doften';
import type { Klot } from '../karaktarer/typ';
import { boll, cyl, hud, ihop, kantad, pa, piller, prick, ror, sak, svarv } from './former';
import { byggHandske } from './handske';
import { klotfalt, mala, nat, ruta } from './mjuk';
import { byggStovel } from './stovel';

/**
 * Sakerna som hundarna har hittat på vägen, så stora som de ska vara när de ligger bredvid varandra. Husses är blå och vita, mattes är orange med vita prickar.
 * Varje sak står med mitten i origo på marken. Har ett kapitel en egen form av samma sak är det bara att byta ut den i `FORMER`.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, floor, max, min, abs, hypot } = Math;
export const HUSSE = { bla: '#2a62a8', vit: '#fffaf0', mork: '#1f3f68' } as const, MATTE = { orange: '#f28a2e', mork: '#c9661a', vit: '#fffaf0' } as const;
const rand = (v: number, bred: number) => (((v / bred) % 1) + 1) % 1 < 0.5;

/** Mössan: stickad, med uppvikt kant och en vit tofs som har fallit åt sidan. */
function mossa(): THREE.Object3D {
  const lista: Klot[] = [[[0, 0.3, 0], [0.02, 0.58, 0], 0.56, 0.46, 0.18], [[0.04, 0.62, 0], [0.42, 0.9, 0.04], 0.36, 0.17, 0.2]], f = klotfalt(lista);
  const kulle = mala(nat((x, y, z) => max(f(x, y, z), 0.1 - y), ruta(lista, false), 0.05), (x, y) => (rand(y - x * 0.35 + 0.05, 0.3) ? HUSSE.bla : HUSSE.vit));
  const kant = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * PI; return kantad(pa(piller(0.1, 0.2, i % 2 ? HUSSE.mork : '#2a5288'), sin(a) * 0.57, 0.19, cos(a) * 0.57), 0.9); });
  const tofs = Array.from({ length: 13 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4; return kantad(pa(boll(0.105, i % 3 ? HUSSE.vit : '#dfe8f4', 9), 0.52 + cos(a) * r * 0.13, 0.94 + y * 0.13, 0.05 + sin(a) * r * 0.13), 0.9); });
  return sak(ihop([kantad(kulle), ...kant, ...tofs]), 0.032);
}
/** Paraplyet ligger uppfällt på sidan och vilar på kanten och handtaget. */
function paraply(): THREE.Object3D {
  const R = 0.92, H = 0.46, ribb = (a: number) => abs(sin(a * 4)), yta = (s: number, a: number, in_ = 0): P3 => { const r = R * s * (1 - 0.055 * ribb(a) * s * s); return [cos(a) * r, H * (1 - s ** 2.1) + 0.05 * ribb(a) * s * s - in_, sin(a) * r]; };
  const tak = (in_: number, farg: (a: number) => string, vand: boolean): G => {
    const g = hud(Array.from({ length: 13 }, (_, i) => Array.from({ length: 49 }, (_, j): P3 => yta(max(0.001, i / 12), ((vand ? j : 48 - j) / 48) * 2 * PI, in_))), false, false), n = g.attributes.position.count, f = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < 13; i++) for (let j = 0; j < 49; j++) c.set(farg(((vand ? j : 48 - j) / 48) * 8)).toArray(f, (i * 49 + j) * 3);
    g.setAttribute('color', new THREE.BufferAttribute(f, 3)).deleteAttribute('uv');
    return kantad(g, in_ ? 0 : 1);
  };
  const prickar = [[0.36, 0.4], [0.36, 2.5], [0.36, 4.6], [0.7, 0], [0.7, 0.8], [0.7, 1.57], [0.7, 2.36], [0.7, 3.14], [0.7, 3.93], [0.7, 4.71], [0.7, 5.5]].map(([s, a]) => { const p = new THREE.Vector3(...yta(s, a)), n = new THREE.Vector3(cos(a) * s * 1.05, 1, sin(a) * s * 1.05).normalize(); return kantad(prick(p.addScaledVector(n, 0.012), n, 0.088, MATTE.vit), 0); });
  const skaft = kantad(pa(cyl(0.028, 0.028, 1.15, '#8a5a34', 10), 0, H - 0.57, 0), 0.8), handtag = kantad(ror([[0, H - 1.1, 0], [0, H - 1.26, 0], [0.05, H - 1.38, 0], [0.16, H - 1.41, 0], [0.25, H - 1.32, 0], [0.26, H - 1.22, 0]], 0.05, MATTE.orange, 16, 10)), topp = kantad(pa(piller(0.03, 0.1, '#8a5a34'), 0, H + 0.05, 0));
  const g = new THREE.Group(), i = sak(ihop([tak(0, (a) => (floor(a) % 2 ? MATTE.orange : '#f59b45'), false), tak(0.035, () => MATTE.mork, true), ...prickar, skaft, handtag, topp]), 0.03);
  i.rotation.set(0.98, 0, 0);
  i.position.set(0, 0.62, -0.1);
  g.add(i);
  return g;
}
/** Tygkassen, mjuk och rundad i botten, med två handtag. */
export function byggKasse(): THREE.Object3D {
  const f = (x: number, y: number, z: number) => {
    const u = min(1, max(0, y / 1.05)), bx = 0.5 - 0.05 * u + 0.05 * sin(u * PI), bz = 0.27 * (1 - 0.5 * u) + 0.06 * sin(u * 2.6), qx = abs(x) - bx + 0.16, qz = abs(z + 0.03 * sin(x * 4) * u) - bz + 0.13, d = hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - 0.14;
    return max(d, 0.03 - y + 0.12 * max(0, abs(x) - 0.3), y - 1.05 + 0.05 * cos(x * 3.2));
  };
  const pase = mala(nat(f, [[-0.75, -0.05, -0.5], [0.75, 1.2, 0.5]], 0.055), (x, y, z) => (y > 0.985 && abs(z) < 0.12 && abs(x) < 0.42 ? '#14253d' : rand(y + 0.012 * sin(x * 9) + 0.04, 0.36) ? HUSSE.bla : HUSSE.vit));
  const tag = [-1, 1].map((s) => kantad(ror([[-0.25, 0.86, s * 0.15], [-0.26, 1.12, s * 0.15], [-0.17, 1.42, s * 0.17], [0, 1.52, s * 0.18], [0.17, 1.42, s * 0.17], [0.26, 1.12, s * 0.15], [0.25, 0.86, s * 0.15]], 0.045, HUSSE.mork, 26, 8), 0.9));
  return sak(ihop([kantad(pase), ...tag]), 0.032);
}
/** Halsduken, vikt i en lös båge med fransar i ändarna. */
function halsduk(): THREE.Object3D {
  const vag = new THREE.CatmullRomCurve3(([[-0.78, 0.07, 0.36], [-0.42, 0.08, -0.28], [0.12, 0.1, -0.4], [0.5, 0.12, -0.04], [0.16, 0.19, 0.3], [-0.24, 0.24, 0.06], [0.06, 0.2, -0.2], [0.62, 0.1, 0.18], [0.84, 0.07, 0.46]] as P3[]).map((p) => new THREE.Vector3(...p))), N = 110, M = 12, halv = 0.17;
  const upp = new THREE.Vector3(0, 1, 0), farger: string[] = [], rader = Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N, p = vag.getPointAt(s), t = vag.getTangentAt(s), w = new THREE.Vector3().crossVectors(upp, t).normalize(), n = new THREE.Vector3().crossVectors(t, w);
    farger.push(rand(s, 2 / 13) ? HUSSE.bla : HUSSE.vit);
    return Array.from({ length: M + 1 }, (_, j): P3 => { const a = -(j / M) * 2 * PI, x = cos(a) * halv, y = sin(a) * 0.05 * (1 + 0.2 * (j % 2)); return [p.x + w.x * x + n.x * y, p.y + w.y * x + n.y * y, p.z + w.z * x + n.z * y]; });
  });
  const g = hud(rader, false, false), f = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  rader.forEach((r, i) => r.forEach((_, j) => c.set(farger[i]).toArray(f, (i * (M + 1) + j) * 3)));
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)).deleteAttribute('uv');
  const fransar = [0, 1].flatMap((s) => { const p = vag.getPointAt(s), t = vag.getTangentAt(s).multiplyScalar(s ? 1 : -1), w = new THREE.Vector3().crossVectors(upp, t).normalize(); return Array.from({ length: 6 }, (_, i) => { const k = (i - 2.5) * 0.058, a = p.clone().addScaledVector(w, k), b = a.clone().addScaledVector(t, 0.18 + (i % 2) * 0.03).addScaledVector(w, k * 0.2); return kantad(ror([[a.x, a.y, a.z], [(a.x + b.x) / 2, a.y + 0.01, (a.z + b.z) / 2], [b.x, 0.045, b.z]], 0.026, i % 2 ? HUSSE.vit : HUSSE.bla, 5, 6), 0.7); }); });
  return sak(ihop([kantad(g), ...fransar]), 0.028);
}
/** Husses termosmugg. Locket är en egen del, så att det går att öppna. */
export interface Mugg { form: THREE.Group; lock: THREE.Group; /** Mitten av öppningen, räknat från muggens fot. */ topp: number }
export function byggMugg(): Mugg {
  const form = new THREE.Group(), lock = new THREE.Group(), H = 1.16;
  // Ränderna är skarpa, för varje kant har två varv på nästan samma höjd.
  const RANDER = 5, y0 = 0.13, y1 = H - 0.08, sida = (y: number) => 0.44 + 0.065 * (y / H), kanter = Array.from({ length: RANDER - 1 }, (_, i) => y0 + ((i + 1) * (y1 - y0)) / RANDER).flatMap((y): [number, number][] => [[sida(y), y - 0.002], [sida(y), y + 0.002]]);
  const kropp = svarv([[0, 0], [0.38, 0], [0.43, 0.03], [sida(0.1), 0.1], [sida(y0), y0 - 0.002], [sida(y0), y0 + 0.002], ...kanter, [sida(y1), y1 - 0.002], [sida(y1) + 0.006, y1 + 0.002], [0.505, H - 0.03], [0.49, H], [0.43, H], [0.42, H - 0.12], [0, H - 0.13]], (x, y, z) => (y < y0 ? HUSSE.mork : hypot(x, z) < 0.425 ? '#8a4d23' : y > y1 ? HUSSE.mork : floor(((y - y0) / (y1 - y0)) * RANDER) % 2 ? HUSSE.vit : HUSSE.bla), 44);
  const ora = ror([[0.44, 0.9, 0], [0.66, 0.92, 0], [0.8, 0.76, 0], [0.8, 0.52, 0], [0.66, 0.34, 0], [0.43, 0.34, 0]], 0.072, HUSSE.mork, 30, 12);
  form.add(sak(ihop([kantad(kropp), kantad(ora)]), 0.034));
  // Locket sitter på ett gångjärn vid kanten bakom.
  const L = svarv([[0, 0], [0.53, 0], [0.545, 0.05], [0.535, 0.13], [0.46, 0.2], [0.2, 0.235], [0, 0.24]], (_, y) => (y > 0.17 ? '#2a5288' : HUSSE.mork), 40);
  const l = sak(ihop([kantad(L), kantad(pa(piller(0.075, 0.12, HUSSE.vit), 0, 0.27, 0.24, [0.3, 0, 0]), 0.8), kantad(pa(boll(0.085, HUSSE.vit, 14), 0, 0.27, -0.06, [0, 0, 0], [1, 0.7, 1]), 0.8)]), 0.034);
  l.position.z = 0.5;
  lock.position.set(0, H - 0.01, -0.5);
  lock.add(l);
  form.add(lock);
  return { form, lock, topp: H };
}
/** Skalar en form så att den passar i ringen, med mitten i origo. */
const lagom = (o: THREE.Object3D, s: number, z = 0, vrid = 0) => { const g = new THREE.Group(); o.position.z += z * s; o.scale.multiplyScalar(s); g.add(o); g.rotation.y = vrid; const ut = new THREE.Group(); ut.add(g); return ut; };
/** Alla saker utom muggen, i den ordning de hittades. */
export const FORMER: Record<(typeof SAKERNA)[number], () => THREE.Object3D> = {
  handske: () => lagom(byggHandske(), 0.62, -1.1, PI + 0.5),
  stovel: () => lagom(byggStovel(), 0.56, -0.35, 0.9),
  mossa: () => lagom(mossa(), 1.05, 0, 0.2),
  paraply: () => lagom(paraply(), 0.92, 0, -0.5),
  kasse: () => lagom(byggKasse(), 0.95, 0, -0.35),
  halsduk: () => lagom(halsduk(), 0.98, 0, 0.35),
};
