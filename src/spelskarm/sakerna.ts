import * as THREE from 'three';
import type { SAKERNA } from '../regler/doften';
import { kassen } from './fabrikskaj';
import { boll, hud, ihop, kantad, pa, piller, ror, sak, svarv } from './former';
import { byggHandske } from './handske';
import { mossan } from './mossan';
import { byggStovel } from './stovel';
import { paraplyet } from './ytan';

/**
 * Sakerna som hundarna har hittat på vägen, så stora som de ska vara när de ligger bredvid varandra, med mitten i origo på marken.
 * Formerna kommer från kapitlen där de hittades, så att spelarna känner igen dem. Bara halsduken och muggen byggs här.
 */
type P3 = [number, number, number];
const { sin, cos, PI, floor, hypot } = Math;
export const HUSSE = { bla: '#2a62a8', vit: '#fffaf0', mork: '#1f3f68' } as const;
const rand = (v: number, bred: number) => (((v / bred) % 1) + 1) % 1 < 0.5;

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
  // Undersidan har en ljus krage som passar ner i muggen, så att det syns att det är ett lock även när det står öppet.
  const L = svarv([[0, -0.05], [0.31, -0.05], [0.314, -0.07], [0.37, -0.07], [0.395, -0.05], [0.4, -0.004], [0.404, 0], [0.53, 0], [0.545, 0.05], [0.535, 0.13], [0.46, 0.2], [0.2, 0.235], [0, 0.24]], (x, y, z) => (y > 0.17 ? '#2a5288' : y < -0.002 && Math.hypot(x, z) > 0.312 ? HUSSE.vit : HUSSE.mork), 40);
  const l = sak(ihop([kantad(L), kantad(pa(piller(0.075, 0.12, HUSSE.vit), 0, 0.27, 0.24, [0.3, 0, 0]), 0.8), kantad(pa(boll(0.085, HUSSE.vit, 14), 0, 0.27, -0.06, [0, 0, 0], [1, 0.7, 1]), 0.8)]), 0.034);
  l.position.z = 0.5;
  lock.position.set(0, H - 0.01, -0.5);
  lock.add(l);
  form.add(lock);
  return { form, lock, topp: H };
}
/** Skalar en form så att den passar i ringen. mitt är den punkt i formen som ska hamna i origo på marken. */
const lagom = (o: THREE.Object3D, s: number, mitt: P3 = [0, 0, 0], vrid = 0) => { const g = new THREE.Group(); o.position.multiplyScalar(s).sub(new THREE.Vector3(...mitt).multiplyScalar(s)); o.scale.multiplyScalar(s); g.add(o); g.rotation.y = vrid; const ut = new THREE.Group(); ut.add(g); return ut; };
/** Alla saker utom muggen, i den ordning de hittades, med samma form som i kapitlet där de låg. */
export const FORMER: Record<(typeof SAKERNA)[number], () => THREE.Object3D> = {
  handske: () => lagom(byggHandske(), 0.62, [0, 0, 1.1], PI + 0.5),
  stovel: () => lagom(byggStovel(), 0.56, [0, 0, 0.35], 0.9),
  mossa: () => lagom(mossan(), 0.62, [0.1, 0, 0], 0.2),
  paraply: () => lagom(paraplyet(), 0.88, [-0.05, 0, 0], -1.07),
  kasse: () => lagom(kassen().form, 0.78, [0, 0.5, 0], -0.35),
  halsduk: () => lagom(halsduk(), 0.98, [0, 0, 0], 0.35),
};
