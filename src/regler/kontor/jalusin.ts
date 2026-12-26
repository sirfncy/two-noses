import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import type { Blacket } from './blacket';
import { avst, DT, klam, lugnet, type Del, type I, type Rum, type Glid } from './grund';
import type { Krafterna } from './krafterna';

const J = INST.kontor.jalusin;
/** Rullbandet går baklänges, mot den som springer. `b` är dess bredd. */
export const BAND = { x: 0, b: 4.4, z0: -502, z1: -514.5 } as const;
/** Väggen med handtaget högt uppe. Bara den som är jättestor når det. */
export const HANDTAGET = { x: -5, y: 2.6, z: -501.4 } as const, KOPPEN = { x: 4.2, z: -498.8 } as const;
/** Jalusin längst bort, och spärren bakom den som den lilla skäller loss. */
export const JALUSI = { z: -515, h: 3.4 } as const, SPARREN = { x: 0, z: -518.4 } as const;

/**
 * Den sista finalen före dörren. Rullbandet går åt fel håll, och bara den som har druckit kaffe är snabb nog att springa ifrån det.
 * Den stora, som är jättestor, drar upp jalusin längst bort. Den är så tung att den strax faller igen, så hon måste dra precis när han är på väg fram.
 */
export class Jalusin implements Del {
  klar: boolean;
  /** Hur öppen jalusin är, från 0 till 1, och hur länge hon har dragit. */
  oppen = 0;
  drag = 0;
  /** Bandets fart just nu, från 1 till 0, och hur långt det har gått, i meter. */
  gar = 1;
  stracka = 0;
  missar = 0;
  /** Sekunder sedan han sprang in i jalusin. */
  duns = 99;
  private slappt = true;
  private form;
  constructor(private r: Rum, private krafter: Krafterna, private black: Blacket) {
    this.klar = r.bygg.lost('jalusin');
    this.oppen = +this.klar;
    this.gar = +!this.klar;
    this.form = r.bygg.block({ x: BAND.x, topp: JALUSI.h, z: JALUSI.z, b: BAND.b, h: JALUSI.h + 0.4, d: 0.4, typ: 'osynlig' });
    this.lagg();
  }
  private get lugn() { return lugnet(this.missar, J.lugnare); }
  private lagg() { this.form.form.setEnabled(this.oppen < 0.5); }
  paBandet = (h: { x: number; z: number; y: number }) => Math.abs(h.x - BAND.x) < BAND.b / 2 && h.z < BAND.z0 && h.z > BAND.z1 && h.y < 0.4;
  private get nar() { return this.r.v.typer[this.r.stor].kropp.hojd > 1.7; }
  grepp() { return !this.klar && this.nar ? [{ id: 'jalusin', x: HANDTAGET.x, z: HANDTAGET.z, r: -3 }] : []; }
  handling(h: HundLage, i: I) { return !this.klar && i === this.r.liten && avst(h, KOPPEN.x, KOPPEN.z) < 1.4 && h.y < 0.5 && this.krafter.kaffe[i] < J.kaffe - 1 ? { typ: 'egen' as const, id: 'sistakoppen' } : null; }
  gor(_: HundLage, i: I, id: string) { if (id === 'sistakoppen') this.krafter.drick(i, J.kaffe * this.lugn); }
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    if (this.klar || i !== this.r.liten || vad !== 'skall' || h.z > JALUSI.z - 0.2) return;
    this.klar = true;
    this.oppen = 1;
    this.lagg();
    this.r.bygg.hand('kontor:sparren', SPARREN.x, 1, SPARREN.z, i);
    this.r.bygg.framsteg();
  }
  steg() {
    const { v, bygg, bagar, liten, stor } = this.r, L = v.hundar[liten];
    this.duns += DT;
    this.gar += (+!this.klar - this.gar) * Math.min(1, DT * 3);
    this.stracka += this.gar * J.fart * DT;
    // På andra sidan behöver hon inte vara jättestor längre.
    if (this.klar) return void (v.hundar[stor].z < JALUSI.z - 1.4 && this.krafter.vanlig(stor));
    if (!v.hundar.some((h) => h.z < -492)) return;
    // Bandet drar med sig alla som står på det, tillbaka dit de kom ifrån.
    v.hundar.forEach((h, i) => { if (h.paMarken && this.paBandet(h) && !h.fast) bygg.skjuts(i as I, 0, J.fart); });
    const haller = v.hundar[stor].fast === 'jalusin', forr = this.oppen;
    if (!haller) this.slappt = true;
    // Den far upp när hon drar, hänger en kort stund och faller sedan igen. För ett nytt drag måste hon släppa först.
    this.drag = haller && this.slappt ? this.drag + DT : 0;
    if (this.drag > J.uppe * this.lugn) (this.slappt = false), (this.drag = 0);
    this.oppen = klam(this.oppen + (this.drag > 0 ? DT / J.upp : -DT / J.ner), 0, 1);
    if (this.oppen > 0 && forr <= 0) bygg.hand('kontor:jalusiupp', 0, 2, JALUSI.z, stor);
    if (this.oppen <= 0 && forr > 0) bygg.hand('kontor:jalusiner', 0, 0.4, JALUSI.z);
    // Står han mitt under den stannar den tills han är förbi.
    if (Math.abs(L.z - JALUSI.z) < 0.9 && forr >= 0.5) this.oppen = Math.max(this.oppen, 0.5);
    this.lagg();
    // Hinner han dit för tidigt studsar han tillbaka en bit.
    if (this.oppen < 0.5 && L.paMarken && L.z < JALUSI.z + 0.62 && L.z > JALUSI.z && !bagar.pa[liten]) {
      this.duns = 0;
      this.missar++;
      bygg.hand('kontor:jalusiduns', L.x, 0.6, JALUSI.z, liten);
      bagar.starta(liten, [L.x * 0.6, 0, JALUSI.z + 5], 0.5, 0.8);
    }
  }
  glider(): Glid[] { return [[this, ['oppen', 'drag', 'gar', 'stracka']]]; }
  losta() { return this.klar ? ['jalusin'] : []; }

  // ---------- Datorns hund ----------
  private laddat = false;
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], L = v.hundar[liten];
    if (this.klar || v.moment()?.id !== 'jalusin' || h.bubbla || this.black.behov >= 0) return null;
    if (i === stor) {
      // Hon ser hur långt han har kvar och drar så att den är uppe precis när han kommer.
      if (avst(h, HANDTAGET.x, HANDTAGET.z) > 2.6) return null;
      const kvar = L.z - JALUSI.z, tid = kvar / Math.max(1, J.fart * 0.75);
      return { ...s, x: 0, z: 0, hallerFormaga: this.paBandet(L) && this.krafter.kaffe[liten] > 0 && tid < J.upp + 0.75 && kvar > -1 };
    }
    if (h.z < JALUSI.z - 0.3) return null;
    const kaffe = this.krafter.kaffe[i], ute = h.z < BAND.z0 + 0.3;
    if (!ute && kaffe < 3.4) { this.laddat = false; return avst(h, KOPPEN.x, KOPPEN.z) < 1.2 ? { ...s, x: 0, z: 0, formaga: 1 } : null; }
    this.laddat ||= avst(v.hundar[stor], HANDTAGET.x, HANDTAGET.z) < 2.6;
    if (!this.laddat) return null;
    if (kaffe < 0.4 && ute) return { ...s, x: 0, z: 1 };
    return Math.abs(h.x) > 0.7 && !ute ? null : { ...s, x: klam(-h.x, -0.5, 0.5), z: -1 };
  }
  mal(i: I): Mal {
    const { liten, stor, v } = this.r, h = v.hundar[i];
    if (this.black.behov >= 0) return this.black.mal(i);
    if (this.klar) return { x: i === stor ? 1.2 : -1.2, z: SPARREN.z - 2.6, nara: 0.6 };
    if (i === stor) return { x: HANDTAGET.x, z: HANDTAGET.z + 2.1, nara: 0.4, gor: 'hall' };
    if (h.z < JALUSI.z) return { x: SPARREN.x, z: SPARREN.z + 1.4, nara: 1.2, gor: 'skall' };
    return this.krafter.kaffe[liten] < 3.4 ? { x: KOPPEN.x - 0.9, z: KOPPEN.z, nara: 0.3 } : { x: 0, z: BAND.z0 + 1.2, nara: 0.4 };
  }
}
