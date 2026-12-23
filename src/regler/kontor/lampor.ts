import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { HundLage } from '../varld';
import { avst, DT, type Del, type I, type Rum } from './grund';

const L = INST.kontor.lampa;
/** Mörkret under skrivbordet, från framkanten till bakkanten. */
export const BORDET = { z0: -122, z1: -139 } as const;
/** Glipan mellan hurtsarna på varje ställe. I den första sover en lampa, och i den andra två som lutar sig mot varandra. */
export const GLIPOR = [{ x: -3, z: -127, b: 4.6 }, { x: 2.6, z: -135, b: 5 }] as const;
/** Lampornas fötter. Den gula har ett snöre att dra i, de andra väcks av ett skall. */
export const LAMPOR = [{ x: -4.6, z: -127, glipa: 0, sida: 1 }, { x: 0.8, z: -135, glipa: 1, sida: 1 }, { x: 4.6, z: -135, glipa: 1, sida: -1 }] as const;
export const DRAGSNORE = { x: 6.3, z: -133 } as const;
export interface Lampa { /** Hur upprätt den står, från 0 till 1. */ vaken: number; /** Lyser den? */ lyser: boolean; /** Sekunder kvar innan den somnar om. */ kvar: number }

/** Skogens minne: skrivbordslampor som sover i mörkret och spärrar vägen. Den första är morgontrött och vill ha tre skall. De två sista håller sig vakna först när båda lyser samtidigt, så att de får syn på varandra. */
export class Lamporna implements Del {
  readonly lampor: Lampa[];
  /** Vilka glipor som är öppna för gott, och hur länge sedan det var, i sekunder. */
  readonly oppna: [boolean, boolean];
  readonly sedan: [number, number] = [99, 99];
  /** Så många skall den första har fått. Den är tung i huvudet och vaknar ett steg i taget. */
  vackt = 0;
  /** Så länge de två sista har lyst på varandra, i sekunder. */
  tillsammans = 0;
  /** Den blinkar till lite mellan skallen, så att man hinner se varje steg. */
  private paus = 0;
  private former;
  constructor(private r: Rum) {
    this.oppna = [r.bygg.lost('lampa0'), r.bygg.lost('lampa1')];
    this.lampor = LAMPOR.map((q) => ({ vaken: +this.oppna[q.glipa], lyser: this.oppna[q.glipa], kvar: 0 }));
    this.former = GLIPOR.map((q) => r.bygg.block({ x: q.x, topp: 5, z: q.z, b: q.b, h: 5.5, d: 1.6, typ: 'osynlig' }));
    this.former.forEach((f, n) => f.form.setEnabled(!this.oppna[n]));
  }
  formaga(h: HundLage, _: I, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    for (const n of [0, 1] as const) {
      const q = LAMPOR[n], l = this.lampor[n];
      if (this.oppna[q.glipa] || avst(h, GLIPOR[q.glipa].x, q.z) > INST.forma.radie) continue;
      if (!n && this.paus > 0) continue;
      l.kvar = L.vaken;
      if (!n) (this.vackt = Math.min(L.skall, this.vackt + 1)), (this.paus = 0.3);
      this.r.bygg.hand('kontor:lampa', q.x, 1.6, q.z, undefined, n || 2 + this.vackt);
    }
  }
  grepp() { return this.oppna[1] ? [] : [{ id: 'lampsnoret', x: DRAGSNORE.x, z: DRAGSNORE.z, r: 0.1 }]; }
  steg() {
    const drar = this.r.v.hundar[this.r.stor].fast === 'lampsnoret', forr = this.lampor[2].kvar > 0;
    if (drar) this.lampor[2].kvar = 0.3;
    if (drar && !forr) this.r.bygg.hand('kontor:lampa', LAMPOR[2].x, 1.6, LAMPOR[2].z, undefined, 2);
    this.paus -= DT;
    this.lampor.forEach((l, n) => {
      const fast = this.oppna[LAMPOR[n].glipa], lyste = l.lyser;
      if (!fast) l.kvar = Math.max(0, l.kvar - DT);
      // Får den första vara i fred sjunker den ihop igen, ett steg i taget.
      if (!n && !fast && l.kvar <= 0 && this.vackt > 0 && --this.vackt) l.kvar = L.vaken / 2;
      l.lyser = fast || l.kvar > 0;
      if (lyste && !l.lyser) this.r.bygg.hand('kontor:somnar', LAMPOR[n].x, 1.4, LAMPOR[n].z, undefined, n);
      // Den som bara är vaken en stund lyfter lite på huvudet. När vägen öppnas sträcker den på sig helt.
      const mal = fast ? 1 : !l.lyser ? 0 : n ? 0.4 : this.vackt * 0.14;
      l.vaken += Math.sign(mal - l.vaken) * Math.min(Math.abs(mal - l.vaken), DT / (fast ? L.stracker : 0.6));
    });
    this.tillsammans = this.lampor[1].lyser && this.lampor[2].lyser ? this.tillsammans + DT : 0;
    if (!this.oppna[0] && this.vackt >= L.skall) this.oppnas(0);
    if (!this.oppna[1] && this.tillsammans > L.moter) this.oppnas(1);
    for (const n of [0, 1] as const) {
      this.sedan[n] += DT;
      if (this.oppna[n] && this.sedan[n] > L.stracker * 0.7) this.former[n].form.setEnabled(false);
    }
  }
  private oppnas(n: 0 | 1) {
    this.oppna[n] = true;
    this.sedan[n] = 0;
    this.r.bygg.hand(n ? 'kontor:lampkar' : 'kontor:lampvaken', GLIPOR[n].x, 2, GLIPOR[n].z, undefined, n);
    this.r.bygg.framsteg();
  }
  losta() { return ([0, 1] as const).flatMap((n) => (this.oppna[n] ? [`lampa${n}`] : [])); }

  mal(n: 0 | 1, i: I): Mal | null {
    const q = GLIPOR[n];
    if (this.oppna[n]) return null;
    if (i === this.r.stor) return n ? { x: DRAGSNORE.x - 0.4, z: DRAGSNORE.z + 1.5, nara: 0.5, gor: 'hall' } : { x: q.x + 4.6, z: q.z + 3.4, nara: 0.6 };
    return { x: q.x - (n ? 0.8 : 0), z: q.z + 2.6, nara: 0.5, gor: !n || (this.lampor[2].lyser && this.lampor[1].kvar < 0.4) ? 'skall' : undefined };
  }
}
