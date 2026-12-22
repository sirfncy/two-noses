import { INST } from '../../installningar';
import type { Block, Mal } from '../bana';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, PI, type Del, type I, type P2, type Rum } from './grund';

const T = INST.kontor.trappa;
/** Där hundarna ylar, och mörkret som ingen vågar gå in i förrän någon svarar. */
export const YLPLATS = { z: -279.5, x: 1.7, kant: -283.5 } as const;
/** Den sista dörren. Handtaget sitter så högt att det behövs en trappa. */
export const SISTA = { x: 0, z: -327, b: 7.8, h: 14.8, handtag: { x: 1.1, y: 7.3, z: -325.2, b: 4.2, d: 1.3 } } as const;
/** Trappstegen, nerifrån och upp: två pärmar, flyttlådan på sin vagn, och böckerna från hyllan. */
export const TRAPPAN: Pick<Block, 'x' | 'z' | 'topp' | 'b' | 'd'>[] = [
  { x: -2.6, z: -304.6, topp: 1.1, b: 4, d: 3 }, { x: -1.7, z: -307.9, topp: 2.2, b: 3.8, d: 2.8 },
  { x: -0.6, z: -311.2, topp: 3.3, b: 3.4, d: 2.9 },
  { x: 0.4, z: -314.4, topp: 4.4, b: 3.8, d: 2.7 }, { x: 1.2, z: -317.5, topp: 5.4, b: 3.8, d: 2.7 }, { x: 1.4, z: -321, topp: 6.3, b: 5, d: 3.4 },
];
/** Hyllorna på var sida, bandet som den stora drar i, och var vagnen står från början. */
export const PARMHYLLA = { x: -10.6, z: -306.2, band: [-6.6, -303.4] as P2, y: 4.6 } as const, BOKHYLLA = { x: 9.6, z: -317.4, y: 7.4 } as const, VAGN = { x: 8.6, z: -311.2, r: 1.75 } as const;
const PLATS = TRAPPAN[2];

export class Finalen implements Del {
  /** När var och en ylade senast, i sekunder. */
  private yl: [number, number] = [-9, -9];
  ylat: boolean;
  /** Sekunder sedan de ylade ihop. */
  sedanYl = 0;
  /** Hur lutad pärmhyllan är, från 0 till 1, och sekunder sedan pärmarna och böckerna gled ner, eller −1. */
  lutad = 0;
  parmar = -1;
  bocker = -1;
  readonly vagn: { x: number; z: number; vx: number; rullat: number; inne: boolean; halls: boolean } = { x: VAGN.x, z: VAGN.z, vx: 0, rullat: 0, inne: false, halls: false };
  /** Handtaget: hur nertryckt det är, och hur länge var och en har stått på det, eller −1. */
  ner = 0;
  readonly pa: [number, number] = [-1, -1];
  oppen = false;
  /** Sekunder sedan dörren gick upp. */
  sedan = 0;
  private morker;
  private steget;
  private vagnen;
  private spak;
  constructor(private r: Rum) {
    const { bygg } = r;
    this.ylat = bygg.lost('ylet');
    if (this.ylat) this.sedanYl = 99;
    if (bygg.lost('parmarna')) this.parmar = 9;
    if (bygg.lost('bockerna')) this.bocker = 9;
    this.morker = bygg.block({ x: 0, topp: 6, z: YLPLATS.kant, b: 28, h: 7, d: 0.4, typ: 'osynlig' });
    this.morker.form.setEnabled(!this.ylat);
    this.steget = TRAPPAN.map((q) => bygg.block({ ...q, h: q.topp, typ: 'hylla' }));
    this.vagnen = bygg.block({ ...PLATS, x: this.vagn.x, z: this.vagn.z, h: PLATS.topp, typ: 'hylla' });
    this.spak = bygg.block({ x: SISTA.handtag.x, topp: SISTA.handtag.y, z: SISTA.handtag.z, b: SISTA.handtag.b, h: 0.4, d: SISTA.handtag.d, typ: 'hylla' });
    if (this.bocker > 1) Object.assign(this.vagn, { x: PLATS.x, z: PLATS.z, inne: true });
    this.kroppar();
  }
  private nere = (n: number) => (n < 2 ? this.parmar > T.faller[n] : n === 2 ? false : this.bocker > T.faller[n - 3]);
  private kroppar() {
    this.steget.forEach((q, n) => q.form.setEnabled(this.nere(n)));
    this.vagnen.form.setTranslation({ x: this.vagn.x, y: PLATS.topp / 2, z: this.vagn.z });
    this.spak.form.setTranslation({ x: SISTA.handtag.x, y: SISTA.handtag.y - 0.2 - this.ner * 0.5, z: SISTA.handtag.z });
  }
  grepp() {
    return [
      ...(this.ylat && this.parmar < 0 ? [{ id: 'hyllbandet', x: PARMHYLLA.band[0], z: PARMHYLLA.band[1], r: -2 }] : []),
      ...(this.vagn.inne && this.bocker < 0 ? [{ id: 'vagnen', x: PLATS.x + 1.5, z: PLATS.z, r: -2 }] : []),
    ];
  }
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    const { v, bygg, liten } = this.r, nu = v.stegNr * DT;
    if (!this.ylat && h.z < YLPLATS.z + 3.4) {
      this.yl[i] = nu;
      if (this.yl.every((t) => nu - t <= INST.samtidigt)) {
        this.ylat = true;
        this.morker.form.setEnabled(false);
        bygg.hand('kontor:yl', 0, 1, YLPLATS.z);
        bygg.framsteg();
      } else bygg.hand('kontor:ensamyl', h.x, 1, h.z, i);
    }
    if (vad !== 'skall' || i !== liten) return;
    if (this.parmar < 0 && this.ylat && avst(h, PARMHYLLA.x + 2.6, PARMHYLLA.z) < INST.forma.radie) {
      if (this.lutad < 0.6) bygg.hand('kontor:vickar', PARMHYLLA.x, PARMHYLLA.y, PARMHYLLA.z, i, 0);
      else (this.parmar = 0), bygg.hand('kontor:parmar', PARMHYLLA.x, PARMHYLLA.y, PARMHYLLA.z, i), bygg.framsteg();
    }
    // Böckerna står högt. Skallet når dem först uppe från lådan.
    if (this.bocker < 0 && this.vagn.inne && avst(h, PLATS.x, PLATS.z) < 2.6) {
      if (h.y < 2.8 || !this.vagn.halls) bygg.hand('kontor:vickar', BOKHYLLA.x, BOKHYLLA.y, BOKHYLLA.z, i, 1);
      else (this.bocker = 0), bygg.hand('kontor:bocker', BOKHYLLA.x, BOKHYLLA.y, BOKHYLLA.z, i), bygg.framsteg();
    }
  }
  steg() {
    const { v, stor } = this.r, S = v.hundar[stor];
    if (this.ylat) this.sedanYl += DT;
    this.lutad = klam(this.lutad + (this.parmar >= 0 ? -DT / 0.9 : S.fast === 'hyllbandet' ? DT / 0.45 : -DT / 0.35), 0, 1);
    for (const vad of ['parmar', 'bocker'] as const) {
      if (this[vad] < 0 || this[vad] > 9) continue;
      const forr = this[vad], nr0 = vad === 'parmar' ? 0 : 3;
      this[vad] += DT;
      for (let n = nr0; n < (nr0 ? 6 : 2); n++) if (forr <= T.faller[n - nr0] && this[vad] > T.faller[n - nr0]) this.landar(n);
    }
    this.rulla();
    this.handtaget();
    this.kroppar();
  }
  /** Ett trappsteg landar. Står någon där hamnar den ovanpå, med ett skutt. */
  private landar(n: number) {
    const q = TRAPPAN[n], { v, bygg, bagar } = this.r;
    bygg.hand('kontor:steget', q.x, q.topp, q.z, undefined, n);
    for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie;
      if (Math.abs(h.x - q.x) < q.b / 2 + r && Math.abs(h.z - q.z) < q.d / 2 + r && h.y < q.topp - 0.1) bagar.starta(i, [klam(h.x, q.x - q.b / 2 + 0.6, q.x + q.b / 2 - 0.6), q.topp, q.z], 0.5, 1);
    }
  }
  /** Flyttlådan på sin vagn. Den stora knuffar den till sin plats i trappan. Golvet sluttar lite, så släpper hon rullar den ut igen. */
  private rulla() {
    const { v, bygg, stor } = this.r, q = this.vagn, S = v.hundar[stor], x0 = q.x;
    q.halls = S.fast === 'vagnen';
    if (this.bocker > T.faller[0]) (q.vx = 0), (q.x = PLATS.x), (q.inne = true);
    else if (this.ylat) {
      let trycker = false;
      const halv = PLATS.b / 2, r = v.typer[stor].kropp.radie;
      if (S.y < 0.5 && !S.fast && Math.abs(S.z - q.z) < PLATS.d / 2 + r * 0.5 && Math.abs(S.x - q.x) < halv + r + 0.16) {
        const hall = Math.sign(q.x - S.x);
        if (S.vx * hall > 2) {
          trycker = true;
          S.knuffar = true;
          q.vx += (hall * T.vagnFart - q.vx) * Math.min(1, DT * 10);
          bygg.skjuts(stor, 0, klam((q.z - S.z) * 4, -2, 2));
        }
      }
      const d = PLATS.x - q.x;
      if (Math.abs(d) < 0.9 && (q.inne || trycker) && !(trycker && Math.sign(q.vx) !== Math.sign(d) && Math.abs(d) > 0.3)) {
        if (!q.inne && Math.abs(d) < 0.12) (q.inne = true), bygg.hand('kontor:vagninne', q.x, 0.6, q.z, stor), bygg.framsteg();
        q.vx += (d * 5 - q.vx) * Math.min(1, DT * 10);
      } else if (!trycker) q.vx += ((q.x < VAGN.x ? 0.5 : 0) - q.vx) * Math.min(1, DT * 1.4);
      // När den är framme får hon en stund på sig att ta tag i den.
      this.fri = q.inne && !q.halls && !trycker ? this.fri + DT : 0;
      if (this.fri > T.vantar) q.inne = false, (q.vx = 1.1), (this.fri = 0), bygg.hand('kontor:vagnrullar', q.x, 0.6, q.z);
      q.x = klam(q.x + q.vx * DT, PLATS.x, VAGN.x + 1.6);
      if (q.x >= VAGN.x + 1.6) q.vx = Math.min(0, q.vx);
    }
    q.rullat += Math.abs(q.x - x0);
    // Den som står på lådan åker med, och den som är i vägen flyttas undan.
    if (q.x !== x0) for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie;
      if (Math.abs(h.z - q.z) > PLATS.d / 2 + r * 0.7 || Math.abs(h.x - q.x) > PLATS.b / 2 + r + 0.05) continue;
      if (h.paMarken && Math.abs(h.y - PLATS.topp) < 0.15) bygg.skjuts(i, (q.x - x0) / DT, 0);
      else if (h.y < PLATS.topp - 0.3 && Math.sign(h.x - q.x) === Math.sign(q.x - x0)) bygg.skjuts(i, ((q.x - x0) / DT) * 1.2, 0);
    }
  }
  private fri = 0;
  /** Handtaget ger efter lite för en hund och fjädrar sedan tillbaka. Kommer båda upp inom en sekund går det hela vägen ner. */
  private handtaget() {
    const { v, bygg, bagar } = this.r, { x, y, b, d, z } = SISTA.handtag;
    if (this.oppen) return void ((this.ner = Math.min(1, this.ner + DT / 0.25)), (this.sedan += DT));
    let antal = 0;
    for (const i of HUND) {
      const h = v.hundar[i], pa = !bagar.pa[i] && h.paMarken && Math.abs(h.x - x) < b / 2 + 0.4 && Math.abs(h.z - z) < d / 2 + 0.5 && Math.abs(h.y - (y - this.ner * 0.5)) < 0.3;
      if (!pa) { this.pa[i] = -1; continue; }
      if (this.pa[i] < 0) (this.pa[i] = 0), bygg.hand('kontor:handtag', h.x, y, z, i);
      this.pa[i] += DT;
      antal++;
    }
    this.ner = klam(this.ner + ((antal ? 0.42 : 0) - this.ner) * Math.min(1, DT * 9), 0, 1);
    if (antal === 2) {
      this.oppen = true;
      v.klar = true;
      bygg.hand('kontor:dorroppen', SISTA.x, 3, SISTA.z);
      return;
    }
    for (const i of HUND) if (this.pa[i] > INST.samtidigt) {
      this.pa[i] = -1;
      bygg.hand('kontor:fjadrar', v.hundar[i].x, y, z, i);
      const q = TRAPPAN[5];
      bagar.starta(i, [klam(v.hundar[i].x, q.x - 1.8, q.x + 1.8), q.topp, q.z + 0.2], 0.5, 0.9, { vinkel: PI });
    }
  }
  losta() { return [...(this.ylat ? ['ylet'] : []), ...(this.parmar > 1 ? ['parmarna'] : []), ...(this.bocker > 1 ? ['bockerna'] : [])]; }

  // ---------- Datorns hund ----------
  mal(vad: 'ylet' | 'parmarna' | 'bockerna' | 'handtaget', i: I): Mal | null {
    const { v, stor } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], stark = i === stor;
    if (vad === 'ylet') return { x: (stark ? 1 : -1) * YLPLATS.x, z: YLPLATS.z, nara: 0.6, gor: avst(van, (stark ? -1 : 1) * YLPLATS.x, YLPLATS.z) < 2.6 ? 'skall' : undefined };
    if (vad === 'parmarna') {
      if (this.parmar >= 0) return { x: h.x, z: h.z };
      return stark ? { x: PARMHYLLA.band[0] + 1.3, z: PARMHYLLA.band[1] + 0.6, nara: 0.45, gor: 'hall' } : { x: PARMHYLLA.x + 3.4, z: PARMHYLLA.z + 3, nara: 0.5, gor: this.lutad > 0.8 ? 'skall' : undefined };
    }
    if (vad === 'bockerna') {
      if (this.bocker >= 0) return { x: h.x, z: h.z };
      if (stark) {
        const q = this.vagn;
        if (q.inne) return { x: PLATS.x + PLATS.b / 2 + 1.1, z: PLATS.z, nara: 0.5, gor: 'hall' };
        const ut = PLATS.b / 2 + v.typer[i].kropp.radie + 0.04;
        return h.x > q.x + ut - 0.25 ? { x: q.x + ut, z: q.z, gor: 'knuffa', mot: [-1, 0], nara: 0.8 } : { x: q.x + (Math.abs(h.z - q.z) < 2.2 && h.x < q.x + ut ? 0 : ut + 0.5), z: Math.abs(h.z - q.z) < 2.2 && h.x < q.x + ut - 0.2 ? q.z + 2.7 : q.z + (h.x < q.x + ut ? 2.7 : 0), nara: 0.35 };
      }
      if (h.y > 2.9) return { x: PLATS.x - 0.4, z: PLATS.z, nara: 0.7, gor: this.vagn.halls ? 'skall' : undefined };
      return this.klattra(h, this.vagn.inne ? 2 : 1);
    }
    // Handtaget: båda väntar in varandra på översta steget och hoppar samtidigt.
    const q = TRAPPAN[5], topp = q.topp - 0.15, x = SISTA.handtag.x + (stark ? 1 : -1) * 1.05, uppe = h.y > topp && van.y > topp, plats = { x, z: q.z + 0.4 };
    if (h.y < topp) return this.klattra(h, 5);
    if (this.pa[i] >= 0) return { x, z: SISTA.handtag.z, nara: 0.4 };
    const redo = uppe && (this.pa[i ? 0 : 1] >= 0 || (avst(h, plats.x, plats.z) < 0.7 && avst(van, SISTA.handtag.x + (stark ? -1 : 1) * 1.05, plats.z) < 0.9) || h.z < q.z - 0.5);
    return redo ? { x, z: SISTA.handtag.z, nara: 0.15 } : { ...plats, nara: 0.4 };
  }
  /** Nästa trappsteg upp, till och med steg `sista`. Den går mot mitten av varje steg och hoppar själv. */
  private klattra(h: HundLage, sista: number): Mal {
    const n = TRAPPAN.findIndex((q) => h.y < q.topp - 0.2), k = Math.min(sista, n < 0 ? sista : n), q = TRAPPAN[k];
    if (k === 0 && h.z < q.z + q.d / 2 + 0.6) return { x: Math.abs(h.x - q.x) < q.b / 2 + 1 && h.z < q.z + q.d / 2 ? q.x + (h.x > q.x ? 1 : -1) * (q.b / 2 + 1.3) : h.x, z: q.z + q.d / 2 + 1.6, nara: 0.4 };
    return k === n || n < 0 ? { x: k === 2 ? this.vagn.x : q.x, z: q.z, nara: 0.25 } : { x: TRAPPAN[k].x, z: TRAPPAN[k].z, nara: 0.4 };
  }
}
