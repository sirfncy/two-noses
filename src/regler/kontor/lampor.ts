import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { HundLage } from '../varld';
import { avst, DT, type Del, type I, type Rum } from './grund';

/** Mörkret under skrivbordet, från framkanten till bakkanten. */
export const BORDET = { z0: -121.5, z1: -139 } as const;
/** Lamporna sover mitt i var sin glipa mellan hurtsarna. Den andra har tappat sladden: någon måste hålla i den. */
export const LAMPOR = [{ x: -2.4, z: -127, b: 4.6, sladd: null }, { x: 2.6, z: -135, b: 4.6, sladd: { x: 7, z: -131.4 } }] as const;
export interface Lampa { vaken: number; tand: boolean; /** Den orkar inte riktigt än: ett öga öppnas och somnar om. */ blinkar: number; strom: boolean; morrar: number }

/** Skogens minne: skrivbordslampor som sover i mörkret. Ett skall väcker dem, då sträcker de på sig och lyser upp vägen. */
export class Lamporna implements Del {
  readonly lampor: Lampa[];
  private former;
  constructor(private r: Rum) {
    this.lampor = LAMPOR.map((_, n) => ({ vaken: +r.bygg.lost(`lampa${n}`), tand: r.bygg.lost(`lampa${n}`), blinkar: 0, strom: false, morrar: 0 }));
    this.former = LAMPOR.map((q) => r.bygg.block({ x: q.x, topp: 5, z: q.z, b: q.b, h: 5.5, d: 1.6, typ: 'osynlig' }));
    this.former.forEach((f, n) => f.form.setEnabled(!this.lampor[n].tand));
  }
  /** Den som sitter i kan lysa. */
  private matad = (n: number) => !LAMPOR[n].sladd || this.lampor[n].strom;
  formaga(h: HundLage, _: I, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    LAMPOR.forEach((q, n) => {
      const l = this.lampor[n];
      if (l.tand || avst(h, q.x, q.z) > INST.forma.radie) return;
      if (!this.matad(n)) return (l.blinkar = 1.1), this.r.bygg.hand('kontor:gasp', q.x, 1, q.z, undefined, n);
      l.tand = true;
      this.r.bygg.hand('kontor:lampa', q.x, 2, q.z, undefined, n);
      this.r.bygg.framsteg();
    });
  }
  grepp() { return LAMPOR.flatMap((q, n) => (q.sladd && !this.lampor[n].tand ? [{ id: 'sladden', x: q.sladd.x, z: q.sladd.z, r: 0.3 }] : [])); }
  steg() {
    const stor = this.r.v.hundar[this.r.stor];
    this.lampor.forEach((l, n) => {
      const forr = l.strom;
      l.strom = !!LAMPOR[n].sladd && stor.fast === 'sladden';
      if (l.strom && !forr) this.r.bygg.hand('kontor:strom', LAMPOR[n].sladd!.x, 0.6, LAMPOR[n].sladd!.z, this.r.stor);
      l.blinkar = Math.max(0, l.blinkar - DT);
      if (!l.tand) return;
      l.vaken = Math.min(1, l.vaken + DT / 0.7);
      if (l.vaken > 0.55) this.former[n].form.setEnabled(false);
    });
  }
  losta() { return this.lampor.flatMap((l, n) => (l.tand ? [`lampa${n}`] : [])); }

  mal(n: number, i: I): Mal | null {
    const q = LAMPOR[n], l = this.lampor[n];
    if (l.tand) return null;
    if (i === this.r.stor) return q.sladd ? { x: q.sladd.x - 0.9, z: q.sladd.z - 0.6, nara: 0.5, gor: 'hall' } : { x: q.x + 1.6, z: q.z + 3.2, nara: 0.6 };
    return { x: q.x - (n ? 0.4 : 0.7), z: q.z + 2.8, nara: 0.6, gor: this.matad(n) ? 'skall' : undefined };
  }
}
