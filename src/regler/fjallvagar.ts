import { INST } from '../installningar';
import type { Yta } from './bana';
import type { Styrning } from './styrning';
import type { HundLage } from './varld';

const DT = INST.steg;
export type P3 = [x: number, y: number, z: number];
/** Ett hopp som regeln styr hela vägen: varifrån, vart, hur högt och hur långt det har kommit. */
export interface Skutt { fran: P3; till: P3; tid: number; hojd: number; varv: number; f: number; klart?: () => void; /** Punkterna på vägen, om det inte går rakt på: när och var. */ bana?: [number, P3][] }

export const inom = ([x0, x1, z0, z1]: Yta, h: { x: number; z: number }, extra = 0) => h.x > x0 - extra && h.x < x1 + extra && h.z > z0 - extra && h.z < z1 + extra;
export const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mjuk = (f: number) => f * f * (3 - 2 * f);
/** En punkt på en väg av raka bitar, där f går från 0 till 1. */
export function langs(vag: P3[], f: number): P3 {
  const n = klam(f, 0, 1) * (vag.length - 1), i = Math.min(vag.length - 2, Math.floor(n)), d = n - i;
  return [0, 1, 2].map((k) => vag[i][k] + (vag[i + 1][k] - vag[i][k]) * d) as P3;
}

/** Skutt som ett kapitel styr hela vägen, för båda hundarna: upp på en hylla, ner i mjuk snö eller en volt genom luften. */
export class Skuttare {
  readonly nu: [Skutt | null, Skutt | null] = [null, null];
  /** Med `runt` går det i en mjuk kurva genom de punkterna i stället för i en vanlig båge. */
  ivag(h: HundLage, i: 0 | 1, till: P3, tid: number, hojd: number, varv = 0, klart?: () => void, runt?: P3[]) {
    const fran: P3 = [h.x, h.y, h.z];
    this.nu[i] = { fran, till, tid, hojd, varv, f: 0, klart, bana: runt && kastbana([fran, ...runt, till]) };
    h.paMarken = false;
    h.fast = '';
  }
  /** Ett steg till i skuttet. Sant så länge hunden är i luften. */
  steg(h: HundLage, i: 0 | 1): boolean {
    const q = this.nu[i];
    if (!q) return false;
    q.f = Math.min(1, q.f + DT / q.tid);
    const { f, fran, till } = q, g = 4 * q.hojd * f * (1 - f), y = h.y;
    // Lite fortare ut från kanten och mjukt fram.
    const l = f * (1.25 - 0.25 * f);
    h.vx = (till[0] - fran[0]) / q.tid;
    h.vz = (till[2] - fran[2]) / q.tid;
    if (q.bana) {
      const k = Math.max(1, q.bana.findIndex(([t]) => t >= f)), [t0, a] = q.bana[k - 1], [t1, b] = q.bana[k], d = (f - t0) / (t1 - t0);
      [h.x, h.y, h.z] = [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * d);
    } else {
      h.x = fran[0] + (till[0] - fran[0]) * l;
      h.z = fran[2] + (till[2] - fran[2]) * l;
      h.y = fran[1] + (till[1] - fran[1]) * f + g;
    }
    h.vy = (h.y - y) / DT;
    h.snurr = q.varv ? mjuk(f) * q.varv * 2 * Math.PI : 0;
    if (Math.hypot(h.vx, h.vz) > 1) vand(h, Math.atan2(h.vx, h.vz), 10);
    h.paMarken = f >= 1;
    if (f < 1) return true;
    Object.assign(h, { snurr: 0, vy: 0, ombord: '' });
    this.nu[i] = null;
    q.klart?.();
    return true;
  }
}
/** Vänder hunden mjukt mot en vinkel. */
export function vand(h: HundLage, vinkel: number, fart: number) {
  const d = vinkel - h.vinkel;
  h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, fart * DT);
}

/** En mjuk kurva genom punkterna, där f går från 0 till 1. */
export function kurva(vag: P3[], f: number): P3 {
  const n = klam(f, 0, 1) * (vag.length - 1), i = Math.min(vag.length - 2, Math.floor(n)), t = n - i;
  const [a, b, c, d] = [vag[Math.max(0, i - 1)], vag[i], vag[i + 1], vag[Math.min(vag.length - 1, i + 2)]];
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as P3;
}
/** Punkter längs en mjuk kurva med tiden från 0 till 1. Som allt som kastas går det fortast längst ner och saktast högst upp. */
function kastbana(vag: P3[], n = 40): [number, P3][] {
  const p = Array.from({ length: n + 1 }, (_, k) => kurva(vag, k / n)), topp = Math.max(...p.map((q) => q[1])), tid = [0];
  for (let k = 1; k <= n; k++) tid.push(tid[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1], p[k][2] - p[k - 1][2]) / Math.sqrt(1.5 + topp - p[k][1]));
  return p.map((q, k) => [k === n ? 1 : tid[k] / tid[n], q]);
}
/** Vägens längd, räknad i små raka bitar. */
export function vaglangd(vag: P3[], n = 40) {
  let l = 0;
  for (let k = 0, fore = kurva(vag, 0); k < n; k++) {
    const p = kurva(vag, (k + 1) / n);
    l += Math.hypot(p[0] - fore[0], p[1] - fore[1], p[2] - fore[2]);
    fore = p;
  }
  return l;
}

/** En rutschkana: den som kliver på vid början åker på magen hela vägen ner och kan svaja lite i sidled. */
export interface Kana { id: string; vag: P3[]; /** Så långt åt sidan går det att svaja. */ bredd: number; /** Så nära början åker man i väg. */ r: number; fart: number }
interface Aker { kana: Kana; f: number; sida: number; fart: number; langd: number }
export class Kanor {
  readonly nu: [Aker | null, Aker | null] = [null, null];
  constructor(private skutt: Skuttare, private hand: (typ: `fjall:${string}`, h: HundLage, i: 0 | 1) => void) {}
  ivag(h: HundLage, i: 0 | 1, kana: Kana) {
    this.nu[i] = { kana, f: 0, sida: klam(h.x - kana.vag[0][0], -kana.bredd, kana.bredd), fart: 2.5, langd: vaglangd(kana.vag) };
    Object.assign(h, { ombord: 'kana', paMarken: false, fast: '' });
    this.hand('fjall:kana', h, i);
  }
  steg(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const q = this.nu[i];
    if (!q) return false;
    q.fart = Math.min(q.kana.fart, q.fart + 9 * DT);
    q.f = Math.min(1, q.f + (q.fart * DT) / q.langd);
    q.sida = klam(q.sida + s.x * 2.6 * DT, -q.kana.bredd, q.kana.bredd);
    const p = kurva(q.kana.vag, q.f), n = kurva(q.kana.vag, Math.min(1, q.f + 0.02)), m = kurva(q.kana.vag, Math.max(0, q.f - 0.02));
    const dx = n[0] - m[0], dz = n[2] - m[2], l = Math.hypot(dx, dz) || 1;
    const x = p[0] - (dz / l) * q.sida, z = p[2] + (dx / l) * q.sida;
    h.vx = (x - h.x) / DT;
    h.vy = (p[1] - h.y) / DT;
    h.vz = (z - h.z) / DT;
    Object.assign(h, { x, y: p[1], z, paMarken: false });
    vand(h, Math.atan2(dx, dz), 9);
    if (q.f < 1) return true;
    this.nu[i] = null;
    h.ombord = '';
    // Farten räcker en liten bit till, i ett litet skutt.
    this.skutt.ivag(h, i, [x + (dx / l) * 1.6, p[1], z + (dz / l) * 1.6], 0.34, 0.35);
    return true;
  }
}
