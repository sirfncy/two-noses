import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, type Del, type I, type Lada, type Rum, type Glid } from './grund';

const K = INST.kontor.papper;
/** Bollhavet som pappret går över, från hitre till bortre kanten. Skrivaren är låg och går att kliva över. */
export const HAVET = { z0: -186, z1: -194.6 } as const;
export const SKRIVARE = { x: 0, z: -185.1, b: 5.2, d: 1.5, h: 0.3 } as const, REMSA = { b: 3.6, y: 0.14 } as const;
export const MATKNAPP = { x: -4.4, z: -184.4 } as const, PAPPERSKANT = { x: 0, z: -195.7 } as const;

/** Fabrikens minne: skrivaren matar ut papper som ett band över bollhavet så länge den lilla håller i knappen. Den stora går först och håller kvar det på andra sidan. */
export class Pappret implements Del {
  /** Hur långt ut pappret har kommit, från 0 till 1. */
  ut = 0;
  matar = false;
  halls = false;
  klar: boolean;
  /** Så hårt det drar tillbaka, i sekunder. */
  private slakt = 0;
  /** Så många gånger det har hunnit dras in igen, och hur långt ut det var som mest sedan dess. */
  private missar = 0;
  private langst = 0;
  private form;
  constructor(private r: Rum) {
    this.klar = r.bygg.lost('pappret');
    this.form = r.bygg.block({ x: 0, topp: REMSA.y, z: HAVET.z0, b: REMSA.b, h: 0.3, d: 1, typ: 'osynlig' });
    if (this.klar) this.ut = 1;
    this.lagg();
  }
  private lagg() {
    const l = Math.max(0.05, (HAVET.z0 - HAVET.z1 + 1.3) * this.ut);
    this.form.form.setHalfExtents({ x: REMSA.b / 2, y: 0.15, z: l / 2 });
    this.form.form.setTranslation({ x: 0, y: REMSA.y - 0.15, z: HAVET.z0 + 0.3 - l / 2 });
    this.form.form.setEnabled(this.ut > 0.02);
  }
  private vidKnappen = (h: HundLage, i: I) => !this.klar && i === this.r.liten && avst(h, MATKNAPP.x, MATKNAPP.z) < 1.35;
  handling(h: HundLage, i: I) { return this.vidKnappen(h, i) ? { typ: 'egen' as const, id: 'matknappen' } : null; }
  grepp() { return !this.klar && this.ut > 0.98 ? [{ id: 'pappret', x: PAPPERSKANT.x, z: PAPPERSKANT.z, r: 0.6 }] : []; }
  /** Den som ramlar i sjunker ner bland bollarna och studsar upp på land igen. */
  styr(h: HundLage, i: I): boolean {
    if (h.y > -1.1 || h.z > HAVET.z0 + 0.4 || h.z < HAVET.z1 - 0.4) return false;
    const bortom = h.z < (HAVET.z0 + HAVET.z1) / 2 && this.ut > 0.5;
    this.r.bygg.hand('kontor:bollhav', h.x, -0.8, h.z, i);
    this.r.bagar.starta(i, [klam(h.x, -5, 5), 0, bortom ? HAVET.z1 - 1.6 : HAVET.z0 + 3.6], 0.8, 2, { snurr: 1 });
    return true;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor } = this.r, forr = this.matar, holl = this.halls;
    this.matar = this.vidKnappen(v.hundar[liten], liten) && styr[liten].hallerFormaga;
    this.halls = v.hundar[stor].fast === 'pappret';
    if (this.klar) return;
    if (this.matar && !forr) bygg.hand('kontor:matar', SKRIVARE.x, 0.6, SKRIVARE.z);
    if (this.halls && !holl) bygg.hand('kontor:halls', PAPPERSKANT.x, 0.4, PAPPERSKANT.z, stor);
    this.slakt = this.matar || this.halls ? 0 : this.slakt + DT;
    if (this.matar) this.ut = Math.min(1, this.ut + DT / K.ut);
    else if (this.slakt > K.vantar + this.missar * K.varje[0]) this.ut = Math.max(0, this.ut - DT / (K.in * (1 + this.missar * K.varje[1])));
    this.langst = Math.max(this.langst, this.ut);
    if (this.ut === 0 && this.langst > 0.4) (this.missar = Math.min(5, this.missar + 1)), (this.langst = 0);
    this.lagg();
    if (HUND.every((i) => v.hundar[i].z < HAVET.z1 - 0.3 && v.hundar[i].paMarken)) {
      this.klar = true;
      this.ut = 1;
      this.lagg();
      bygg.hand('kontor:gem', PAPPERSKANT.x, 0.5, PAPPERSKANT.z);
      bygg.framsteg();
    }
  }
  glider(): Glid[] { return [[this, ['ut']]]; }
  losta() { return this.klar ? ['pappret'] : []; }
  /** Pappret när det når hela vägen över, sett uppifrån. */
  bro(): Lada[] { return this.klar ? [{ x: 0, z: (HAVET.z0 + HAVET.z1) / 2, b: REMSA.b, d: HAVET.z0 - HAVET.z1 + 1 }] : []; }
  /** Har den lilla hunnit över innan pappret drogs in når ingen knappen. Då hämtar en bubbla tillbaka honom. */
  ensam(i: I) {
    const { v, liten, stor } = this.r;
    return i === liten && !this.halls && this.ut < 0.9 && v.hundar[liten].z < HAVET.z1 && v.hundar[stor].z > HAVET.z0;
  }

  mal(i: I): Mal | null {
    const h = this.r.v.hundar[i], van = this.r.v.hundar[i ? 0 : 1], over = (q: { z: number }) => q.z < HAVET.z1 - 0.2;
    /** Kvar på den här sidan och bredvid pappret, kanske uppe på skrivaren eller knappen. */
    const bredvid = h.z > HAVET.z0 - 0.6 && Math.abs(h.x) > 1.3;
    if (i === this.r.liten) {
      if (over(h)) return { x: -1.8, z: PAPPERSKANT.z - 2 };
      // När den stora håller i andra änden är det bara att springa över.
      if (this.halls) return bredvid ? { x: 0, z: HAVET.z0 + 2.4, nara: 0.5 } : { x: -0.6, z: HAVET.z1 - 1.6, nara: 0.4 };
      return { x: MATKNAPP.x, z: MATKNAPP.z + 0.9, nara: 0.35, gor: 'hall' };
    }
    if (over(h)) return { x: PAPPERSKANT.x + 0.3, z: PAPPERSKANT.z - 0.7, nara: 0.4, gor: over(van) ? undefined : 'hall' };
    return this.ut > 0.97 && !bredvid ? { x: 0.2, z: HAVET.z1 - 1.8, nara: 0.4 } : { x: 0.3, z: HAVET.z0 + 2.6, nara: 0.4 };
  }
}
