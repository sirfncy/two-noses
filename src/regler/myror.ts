import { INST } from '../installningar';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const { myror: M, steg: DT } = INST;
/** Stigarna som myrorna går på, från vänster till höger. Reglerna och bilden läser samma. */
export const MYRSTIGAR: [x: number, z: number][][] = [
  // Mellan vattenskålen och dörren i det höga gräset. Här bär fyra av dem på ett ben.
  [[-15.6, -97.2], [-10.5, -96.6], [-6, -95.4], [-1.5, -96.3], [2.6, -95.6], [6, -94.4], [10.2, -94.6], [15.6, -93.6]],
  // Förbi grodan, gungbrädan och tornet.
  [[-15.6, -317], [-11, -317.9], [-6.5, -318.2], [-3.2, -320.4], [0, -323.2], [3.4, -325.4], [7.5, -326], [11.5, -326.6], [15.6, -325.8]],
];
export interface Stig { p: [x: number, z: number][]; l: number; z: number }
const DELAR = 240;
/** En mjuk kurva genom punkterna, delad i lika långa bitar. */
export function stigen(p: [number, number][]): Stig {
  const tat: [number, number][] = [], n = p.length - 1;
  for (let k = 0; k <= n * 60; k++) {
    const i = Math.min(n - 1, Math.floor(k / 60)), f = k / 60 - i, q = (j: number) => p[Math.max(0, Math.min(n, j))];
    tat.push(([0, 1] as const).map((a) => { const [A, B, C, D] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return B + 0.5 * f * (C - A + f * (2 * A - 5 * B + 4 * C - D + f * (3 * (B - C) + D - A))); }) as [number, number]);
  }
  const langd = [0];
  for (let k = 1; k < tat.length; k++) langd.push(langd[k - 1] + Math.hypot(tat[k][0] - tat[k - 1][0], tat[k][1] - tat[k - 1][1]));
  const l = langd.at(-1)!, ut: [number, number][] = [];
  for (let d = 0, k = 1; d <= DELAR; d++) {
    const s = (d / DELAR) * l;
    while (k < langd.length - 1 && langd[k] < s) k++;
    const f = (s - langd[k - 1]) / (langd[k] - langd[k - 1] || 1);
    ut.push([tat[k - 1][0] + (tat[k][0] - tat[k - 1][0]) * f, tat[k - 1][1] + (tat[k][1] - tat[k - 1][1]) * f]);
  }
  return { p: ut, l, z: p.reduce((a, q) => a + q[1], 0) / p.length };
}
/** Var man är s meter in på stigen, och åt vilket håll den går där. */
export function pastigen({ p, l }: Stig, s: number): { x: number; z: number; dx: number; dz: number } {
  const u = Math.max(0, Math.min(DELAR - 0.01, (s / l) * DELAR)), a = p[Math.floor(u)], b = p[Math.floor(u) + 1], f = u % 1, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d };
}

/**
 * Fyra myror i Trädgården bär på ett ben. De går fram och tillbaka på sin stig och vänder när en hund står i vägen.
 * Skäller någon i närheten hoppar de till och tappar det. Då landar det på marken, och vem som helst får ta det. Myrorna springer hem.
 */
export class Benbararna {
  readonly stig = stigen(MYRSTIGAR[0]);
  /** Hur långt på stigen de är, och hur fort de går. Minus är åt vänster. */
  s = 0;
  fart = 0;
  /** Sekunder sedan de tappade benet. -1: de bär det. */
  tappat = -1;
  /** Var benet är just nu. */
  ben: [x: number, y: number, z: number];
  private hall: 1 | -1 = 1;
  private vande = 0;
  private fran: [number, number, number] = [0, 0, 0];
  private till: [number, number] = [0, 0];

  constructor(private v: Varld, private bygg: Byggare, readonly nr: number) {
    this.s = this.stig.l * 0.4;
    this.ben = [0, M.hojd, 0];
    this.bar();
  }
  private bar() {
    const { x, z } = pastigen(this.stig, this.s);
    this.ben = [x, M.hojd, z];
  }
  /** Ligger benet på marken? */
  get framme() {
    return this.tappat >= M.flyger;
  }
  skall(h: HundLage) {
    if (this.tappat >= 0 || this.v.godis.has(this.nr)) return;
    const [x, y, z] = this.ben, dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz);
    if (l > INST.forma.radie) return;
    // Det trillar av åt den som skällde.
    const ut = Math.min(M.kast, l * 0.6) / (l || 1);
    Object.assign(this, { tappat: 0, fran: [x, y, z], till: [x + dx * ut, z + dz * ut] });
    this.bygg.hand('tradgard:tappar', x, y, z);
  }
  steg() {
    const { hundar, godis } = this.v;
    // Var benet redan taget när spelet sparades har de gått hem för länge sedan.
    if (this.tappat < 0 && godis.has(this.nr)) (this.tappat = 99), (this.s = this.stig.l);
    if (this.tappat < 0) {
      this.vande = Math.max(0, this.vande - DT);
      const { x, z, dx, dz } = pastigen(this.stig, this.s), spar = hundar.some((h) => { const a = h.x - x, b = h.z - z; return h.y < 1 && Math.hypot(a, b) < M.vander && (a * dx + b * dz) * this.hall > 0; });
      if (x > M.ut && this.hall > 0) this.hall = -1;
      else if (x < -M.ut && this.hall < 0) this.hall = 1;
      else if (spar && !this.vande) (this.hall = this.hall > 0 ? -1 : 1), (this.vande = 1);
      this.fart += (this.hall * M.fart - this.fart) * Math.min(1, DT * 4);
      this.s += this.fart * DT;
      return this.bar();
    }
    const forr = this.tappat, f = Math.min(1, (this.tappat += DT) / M.flyger), [x, y, z] = this.fran;
    this.ben = [x + (this.till[0] - x) * f, y + (0.7 - y) * f + Math.sin(f * Math.PI) * M.bage, z + (this.till[1] - z) * f];
    if (forr < M.flyger && f >= 1) this.bygg.hand('tradgard:landar', this.ben[0], 0.2, this.ben[2]);
    // Först springer de runt och letar, och sedan hem.
    this.fart = this.tappat > M.yr ? M.hem : 0;
    this.s = Math.min(this.stig.l, this.s + this.fart * DT);
    if (f < 1 || godis.has(this.nr) || !hundar.some((h) => !h.bubbla && Math.hypot(h.x - this.ben[0], h.z - this.ben[2]) < 1.15 && Math.abs(h.y + 0.4 - this.ben[1]) < 1.2)) return;
    godis.add(this.nr);
    this.bygg.hand('godis', ...this.ben);
  }
}
