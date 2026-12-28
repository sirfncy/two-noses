import { INST } from '../../installningar';
import type { Block, Mal } from '../bana';
import type { Byggare } from '../tillagg';
import type { HundLage } from '../varld';
import { DT, HUND, klam, type I, type Lada, type P2 } from './grund';
import { CHEFEN, type Kattkropp } from './kattkropp';

const T = INST.kontor.katten.raseri;
/** Bokhyllorna längs väggarna: vilken sida (1 är höger), var längs väggen, och måtten när de står. Den första välter efter tassarna och den andra efter garnet. */
export const HYLLOR = [{ s: 1, z: CHEFEN.z0 - 14.9 }, { s: -1, z: CHEFEN.z0 - 25.4 }] as const;
export const HYLLA = { b: 4.4, h: 5.6, d: 1.5 } as const;
/** Framkanten som den tippar över, räknat från mitten av rummet. */
export const HYLLFOT = CHEFEN.halv - HYLLA.d;
/** Böckerna som far ur dem och blir liggande på golvet: hur långt från framkanten in mot mitten, hur långt fram mot dörren, och hur de är vridna. */
export const BOCKER: readonly (readonly (readonly [ut: number, fram: number, vrid: number])[])[] = [[[6.6, -0.9, 0.5], [6.9, 1.4, -0.7], [5.3, 3, 1.2], [3.2, 2.95, 0.3], [1.3, 3.05, -0.5]], [[6.2, -1.7, 0.4], [5.1, 3, 0.9], [3.1, 2.95, -0.25], [1.2, 3.1, 0.6]]];
export const BOK = { b: 1.5, h: 0.28, d: 1.1 } as const;
/** Golvet som hyllan täcker när den ligger ner. */
export const liggande = (n: number): Lada => ({ x: HYLLOR[n].s * (HYLLFOT - HYLLA.h / 2), z: HYLLOR[n].z, b: HYLLA.h, d: HYLLA.b });
const staende = (n: number): Lada => ({ x: HYLLOR[n].s * (CHEFEN.halv - HYLLA.d / 2), z: HYLLOR[n].z, b: HYLLA.d, d: HYLLA.b });
/** Lamporna över porträtten, i den ordning de slocknar: vilken sida och vilken i raden, räknat från dörren. */
export const LAMPOR: readonly (readonly [s: 1 | -1, nr: 0 | 1 | 2])[] = [[1, 0], [-1, 2], [1, 1], [-1, 0], [1, 2], [-1, 1]];
type Kropp = ReturnType<Byggare['block']>;
/** Så många slocknar varje gång. */
const PER = LAMPOR.length / HYLLOR.length;

/**
 * Kung Katt blir rasande. Efter den första och den andra omgången reser han sig, vrålar så att hundarna blåser bakåt och stampar så att golvet skakar.
 * Lamporna slocknar, en bokhylla välter och golvet blir mindre. Skuggan på golvet syns i god tid, och ingen kan hamna under hyllan.
 */
export class Raseriet {
  /** Så många gånger han har rasat, och om han gör det just nu. */
  nr = 0;
  pa = false;
  t = 0;
  /** Så många lampor har slocknat. */
  slackta = 0;
  /** Hyllorna: 0 står och 1 ligger. `skugga` är hur nära det är att den faller. */
  readonly hyllor = HYLLOR.map(() => ({ fall: 0, skugga: 0, ligger: false }));
  private readonly former: { star: Kropp; ligger: Kropp[] }[];
  constructor(private k: Kattkropp) {
    const { bygg } = k.r;
    this.former = HYLLOR.map((q, n) => ({
      star: bygg.block({ ...staende(n), topp: HYLLA.h, h: HYLLA.h, typ: 'osynlig' } as Block),
      ligger: [bygg.block({ ...liggande(n), topp: HYLLA.d, h: HYLLA.d, typ: 'hylla' } as Block), ...BOCKER[n].map(([ut, fram, v]) => bygg.block({ x: q.s * (HYLLFOT - ut), z: q.z + fram, b: BOK.b, d: BOK.d, topp: BOK.h, h: BOK.h, vrid: v, typ: 'hylla' }))],
    }));
    this.lagg();
  }
  private lagg() {
    this.former.forEach((f, n) => {
      f.star.form.setEnabled(this.hyllor[n].fall <= 0);
      for (const q of f.ligger) q.form.setEnabled(this.hyllor[n].ligger);
    });
  }
  /** Hur starkt han vrålar just nu, från 0 till 1. */
  get vral() { return this.pa ? klam((this.t - T.vral[0]) / 0.15, 0, 1) * klam((T.vral[1] - this.t) / 0.25, 0, 1) : 0; }
  /** Rutorna som är täckta av hyllor just nu. */
  get lador(): Lada[] { return this.hyllor.map((q, n) => (q.fall > 0 ? liggande(n) : staende(n))); }

  starta() {
    (this.pa = true), (this.t = 0);
    this.k.byt('vralar');
    this.k.vinkel = 0;
    this.k.r.bygg.hand('kontor:kattmorrar', this.k.x, 7, this.k.z, undefined, this.nr);
  }
  /** Ett steg av raseriet. Sant när det är över. */
  steg(): boolean {
    const { k } = this, { v, bygg } = k.r, n = this.nr, q = this.hyllor[n], { s, z } = HYLLOR[n], nyss = (t: number) => this.t >= t && this.t - DT < t;
    this.t += DT;
    k.blick = [0, 0.5, k.z + 12];
    if (nyss(T.vral[0])) bygg.hand('kontor:kattvral', k.x, 7, k.z + 4, undefined, n);
    // En lampa i taget medan han vrålar.
    for (let i = 0; i < PER; i++) if (nyss(T.vral[0] + 0.2 + i * T.lampor)) {
      const [sida, nr] = LAMPOR[this.slackta++];
      bygg.hand('kontor:lampan', sida * 11, 13, CHEFEN.z0 - 10.5 - nr * 10.3, undefined, 0);
    }
    // Vinden ur gapet trycker dem bakåt, men den som springer emot kommer ändå framåt.
    for (const i of HUND) { const h = v.hundar[i]; if (this.vral > 0 && h.z > k.z + 3 && !h.ombord && k.fri(i)) bygg.skjuts(i, 0, T.vind * this.vral); }
    if (nyss(T.stampar)) bygg.hand('kontor:kattstamp', k.x, 0.3, k.z + 5, undefined, n);
    q.skugga = klam((this.t - T.vral[0]) / (T.stampar + T.faller - T.vral[0]), 0, 1);
    const f = klam((this.t - T.stampar) / T.faller, 0, 1), efter = this.t - T.stampar - T.faller;
    if (nyss(T.stampar + DT)) bygg.hand('kontor:hyllanfaller', s * HYLLFOT, 4, z);
    // Den tippar sakta först och sedan allt fortare, och studsar till när den slår i golvet.
    q.fall = efter < 0 ? f ** 2.6 : 1 - 0.035 * Math.abs(Math.sin(efter * 11)) * Math.exp(-efter * 7);
    if (f > 0) this.undan(n, f);
    if (nyss(T.stampar + DT)) this.lagg();
    if (efter >= 0 && !q.ligger) {
      q.ligger = true;
      this.lagg();
      bygg.hand('kontor:hyllan', liggande(n).x, 0.5, z, undefined, n);
    }
    if (this.t < T.klar) return false;
    q.fall = 1;
    this.pa = false;
    this.nr++;
    bygg.framsteg();
    return true;
  }
  /** Ingen hamnar under hyllan: den som står där skjuts ut mot mitten av luften, och är den framme kastas den åt sidan. */
  private undan(n: number, f: number) {
    const { k } = this, { v, bygg, bagar } = k.r;
    for (const i of HUND) {
      const h = v.hundar[i], ut = this.ut(h.x, h.z, v.typer[i].kropp.radie + 0.15, [n]);
      if (!ut || bagar.pa[i]) continue;
      if (f < 0.75) { const d = Math.hypot(ut[0] - h.x, ut[1] - h.z) || 1; bygg.skjuts(i, ((ut[0] - h.x) / d) * 9, ((ut[1] - h.z) / d) * 9); continue; }
      k.ligger[i] = 0;
      bagar.starta(i, [ut[0], 0, ut[1]], 0.3, 0.5, { snurr: 1 });
      bygg.hand('kontor:kattknuff', h.x, h.y + 0.5, h.z, i);
    }
  }
  /** Närmaste platsen utanför hyllorna som ligger ner, eller null om platsen redan är fri. In mot mitten eller åt sidan längs väggen, aldrig in mellan hyllan och väggen. */
  ut(x: number, z: number, r: number, vilka = this.hyllor.flatMap((q, n) => (q.ligger ? [n] : []))): P2 | null {
    for (const n of vilka) {
      const q = liggande(n), { s } = HYLLOR[n], in_ = q.b / 2 + r - Math.abs(x - q.x), langs = q.d / 2 + r - Math.abs(z - q.z);
      if (in_ <= 0 || langs <= 0) continue;
      const mitt = q.x - s * (q.b / 2 + r), at = z < q.z ? -1 : 1;
      return Math.abs(x - mitt) < langs ? [mitt, z] : [x, q.z + at * (q.d / 2 + r)];
    }
    return null;
  }
  /** Lamporna tänds igen, en i taget, när kronan är av. */
  tand() {
    const { bygg } = this.k.r;
    if (!this.slackta) return;
    const [s, nr] = LAMPOR[--this.slackta];
    bygg.hand('kontor:lampan', s * 11, 13, CHEFEN.z0 - 10.5 - nr * 10.3, undefined, 1);
  }
  /** Datorns hund går undan för skuggan och väntar annars där den är. */
  mal(h: HundLage, i: I): Mal {
    const ut = this.ut(h.x, h.z, this.k.r.v.typer[i].kropp.radie + 1, [Math.min(this.nr, HYLLOR.length - 1)]);
    return ut ? { x: ut[0], z: ut[1], nara: 0.2 } : { x: h.x, z: h.z };
  }
}
