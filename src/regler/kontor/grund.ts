import { INST } from '../../installningar';
import type { Block } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare, Tillagg } from '../tillagg';
import type { HundLage, Varld } from '../varld';

export type I = 0 | 1;
export type P3 = [x: number, y: number, z: number];
export type P2 = [x: number, z: number];
export const DT = INST.steg, PI = Math.PI;
export const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const mjuk = (t: number) => { const q = klam(t, 0, 1); return q * q * (3 - 2 * q); };
export const blanda = (a: number, b: number, t: number) => a + (b - a) * t;
export const avst = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
/** Kortaste vägen mellan två vinklar. */
export const vrid = (fran: number, till: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
export const HUND = [0, 1] as const;

/** Det som varje del av kontoret får: världen, det den lånar ur den, och bågarna genom luften som alla delar på. */
export interface Rum { v: Varld; bygg: Byggare; bagar: Bagar; liten: I; stor: I }
/** En låda på golvet sedd uppifrån. */
export type Lada = Pick<Block, 'x' | 'z' | 'b' | 'd' | 'vrid'>;
/** En del av kontoret. Alla delar kopplas ihop i `kontoret.ts`. `hinder` är det som står i vägen på golvet just nu, utöver det som står i banan. */
export type Del = Tillagg & { hinder?(): Lada[] };

export interface Bage { fran: P3; till: P3; tid: number; hojd: number; t: number; snurr: number; vinkel: number; klart?: () => void }
/** En hund som kastas, hoppar av något eller studsar tillbaka: en båge från en plats till en annan, utan att den som spelar behöver sikta. */
export class Bagar {
  readonly pa: [Bage | null, Bage | null] = [null, null];
  constructor(private v: Varld) {}
  starta(i: I, till: P3, tid: number, hojd: number, o: { snurr?: number; vinkel?: number; klart?: () => void } = {}) {
    const h = this.v.hundar[i];
    this.pa[i] = { fran: [h.x, h.y, h.z], till, tid, hojd, t: 0, snurr: o.snurr ?? 0, vinkel: o.vinkel ?? (Math.hypot(till[0] - h.x, till[2] - h.z) > 0.4 ? Math.atan2(till[0] - h.x, till[2] - h.z) : h.vinkel), klart: o.klart };
    Object.assign(h, { ombord: '', fast: '', knuffar: false, paMarken: false, hallerFormaga: false });
    h.antalHopp++;
  }
  styr(h: HundLage, i: I): boolean {
    const q = this.pa[i];
    if (!q) return false;
    q.t = Math.min(1, q.t + DT / q.tid);
    const { fran: a, till: b, t } = q, topp = Math.max(a[1], b[1]) + q.hojd, y = this.y(q), fy = h.y;
    h.x = blanda(a[0], b[0], t);
    h.z = blanda(a[2], b[2], t);
    h.y = Math.min(topp, y);
    h.vx = (b[0] - a[0]) / q.tid;
    h.vz = (b[2] - a[2]) / q.tid;
    h.vy = (h.y - fy) / DT;
    h.vinkel += vrid(h.vinkel, q.vinkel) * Math.min(1, DT * 10);
    h.snurr = q.snurr * mjuk(t) * 2 * PI;
    h.paMarken = false;
    if (t < 1) return true;
    this.pa[i] = null;
    Object.assign(h, { vx: 0, vy: 0, vz: 0, snurr: 0, paMarken: true });
    q.klart?.();
    return true;
  }
  /** Som ett riktigt kast: upp till toppen och ner igen, även när den landar högre eller lägre än den började. */
  private y({ fran: a, till: b, hojd, t }: Bage) {
    const topp = Math.max(a[1], b[1]) + hojd, upp = Math.sqrt(topp - a[1]), ner = Math.sqrt(topp - b[1]), hogst = upp / (upp + ner || 1);
    return t < hogst ? topp - (topp - a[1]) * (1 - t / hogst) ** 2 : topp - (topp - b[1]) * ((t - hogst) / (1 - hogst)) ** 2;
  }
}

/** En knapp som ska hållas nere vid något. På Liten tass räcker ett tryck, och nästa släpper. */
export class Hall {
  private last: [string, string] = ['', ''];
  constructor(private v: Varld) {}
  las(i: I, vid: string, s: Styrning): boolean {
    if (!vid) return (this.last[i] = ''), false;
    if (this.v.vaxla[i] && s.formaga % 2 === 1) this.last[i] = this.last[i] === vid ? '' : vid;
    return s.hallerFormaga || this.last[i] === vid;
  }
}

/** Slår ihop delarna till kapitlets regler. Den första som svarar får bestämma. */
export function samman(delar: Del[]): Tillagg {
  const forst = <T>(f: (d: Del) => T | null | undefined | false) => { for (const d of delar) { const r = f(d); if (r) return r; } return null; };
  return {
    steg: (s) => delar.forEach((d) => d.steg?.(s)),
    styr: (h, i, s) => !!forst((d) => d.styr?.(h, i, s)),
    formaga: (h, i, vad) => delar.forEach((d) => d.formaga?.(h, i, vad)),
    handling: (h, i) => forst((d) => d.handling?.(h, i)),
    gor: (h, i, id) => delar.forEach((d) => d.gor?.(h, i, id)),
    grepp: () => delar.flatMap((d) => d.grepp?.() ?? []),
    runt: () => delar.flatMap((d) => d.runt?.() ?? []),
    losta: () => delar.flatMap((d) => d.losta?.() ?? []),
    kompis: (i, s, ledare, extra) => forst((d) => d.kompis?.(i, s, ledare, extra)),
    finns: (vad, nr) => delar.every((d) => d.finns?.(vad, nr) ?? true),
  };
}
