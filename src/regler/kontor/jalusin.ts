import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import type { Blacket } from './blacket';
import { avst, DT, HUND, klam, lugnet, type Del, type I, type Rum, type Glid } from './grund';
import type { Krafterna } from './krafterna';

const J = INST.kontor.jalusin, N = J.pennor;
/** Rullbandet går baklänges, mot den som springer. `b` är dess bredd. */
export const BAND = { x: 0, b: 4.4, z0: -502, z1: -514.5 } as const;
/** Väggen med handtaget högt uppe. Bara den som är jättestor når det. */
export const HANDTAGET = { x: -5, y: 2.6, z: -501.4 } as const, KOPPEN = { x: 4.2, z: -498.8 } as const;
/** Jalusin längst bort, och spärren bakom den som den lilla skäller loss. */
export const JALUSI = { z: -515, h: 3.4 } as const, SPARREN = { x: 0, z: -518.4 } as const;
/** Hyllan över jalusin som pennorna faller ner från, och där de landar på bandet. */
export const HYLLAN = { y: 4.58, z: -514.3, ner: -513.5 } as const;
/** En penna som ligger tvärs över bandet. `y` är hur högt dess undersida är, och `ny` sekunder sedan den föll. */
export interface Penna { pa: boolean; z: number; y: number; ny: number }

/**
 * Den sista finalen före dörren. Rullbandet går åt fel håll, och bara den som har druckit kaffe är snabb nog att springa ifrån det.
 * Den stora, som är jättestor, drar upp jalusin längst bort. Den är så tung att den strax faller igen, så hon måste dra precis när han är på väg fram.
 * Bandet skakar, och därför faller det ner pennor från hyllan. De åker med bandet mot honom, och han får hoppa över dem.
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
  readonly pennor: Penna[] = [0, 1, 2].map(() => ({ pa: false, z: HYLLAN.z, y: HYLLAN.y, ny: 9 }));
  private nasta = 0.4;
  /** Så fort kommer han närmare jalusin, i m/s, i medeltal den sista stunden. */
  private narmar = 0;
  private forr = 0;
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
  /** Den som hoppar på bandet har kvar bandets fart i luften, så det går inte att skutta ifrån det. */
  private medBandet(h: HundLage) { return this.paBandet({ x: h.x, z: h.z, y: h.paMarken ? h.y : Math.min(h.y, 0.3) }) && h.y < 3; }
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
  /** Pennorna faller en i taget, åker med bandet och följer med det ner i springan där det börjar. */
  private rulla() {
    const { v, bygg, bagar } = this.r;
    this.nasta -= DT;
    if (!this.klar && this.nasta <= 0 && this.missar < N.sista) {
      const p = this.pennor.find((q) => !q.pa);
      if (p) Object.assign(p, { pa: true, z: HYLLAN.z, y: HYLLAN.y, ny: 0 }), (this.nasta = N.mellan * this.lugn);
    }
    for (const p of this.pennor) {
      p.ny += DT;
      if (!p.pa) continue;
      const f = p.ny / N.faller;
      if (f < 1) (p.y = HYLLAN.y * (1 - f * f) + 0.06 * f), (p.z = HYLLAN.z + (HYLLAN.ner - HYLLAN.z) * f);
      else (p.z += J.fart * DT), (p.y = p.z > BAND.z0 - 0.5 ? 0.06 - (p.z - BAND.z0 + 0.5) * 1.1 : 0.06);
      if (f >= 1 && p.ny - DT < N.faller) bygg.hand('kontor:penna', 0, 0.1, p.z);
      p.pa = p.z < BAND.z0 + 0.1;
      if (f < 1 || this.klar) continue;
      // Den som inte hoppar snubblar och hamnar en bit bakåt. En jätte kliver över dem.
      for (const i of HUND) {
        const h = v.hundar[i];
        if (bagar.pa[i] || h.bubbla || h.y > N.tjock || !this.paBandet(h) || Math.abs(h.z - p.z) > N.tjock / 2 + 0.25 || v.typer[i].kropp.hojd > 1.7) continue;
        this.missar++;
        bygg.hand('kontor:snubblar', h.x, 0.4, h.z, i);
        bagar.starta(i, [h.x, 0, Math.min(h.z + 3.2, BAND.z0 + 0.9)], 0.42, 0.7, { vinkel: h.vinkel });
      }
    }
  }
  steg() {
    const { v, bygg, bagar, liten, stor } = this.r, L = v.hundar[liten];
    this.duns += DT;
    this.narmar += ((this.forr - L.z) / DT - this.narmar) * Math.min(1, DT * 5);
    this.forr = L.z;
    this.gar += (+!this.klar - this.gar) * Math.min(1, DT * 3);
    this.stracka += this.gar * J.fart * DT;
    if (this.pennor.some((p) => p.pa) || (!this.klar && L.z < -497)) this.rulla();
    // På andra sidan behöver hon inte vara jättestor längre.
    if (this.klar) return void (v.hundar[stor].z < JALUSI.z - 1.4 && this.krafter.vanlig(stor));
    if (!v.hundar.some((h) => h.z < -492)) return;
    // Bandet drar med sig alla som står på det, tillbaka dit de kom ifrån.
    v.hundar.forEach((h, i) => { if (this.medBandet(h) && !h.fast && !bagar.pa[i as I]) bygg.skjuts(i as I, 0, J.fart); });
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
  glider(): Glid[] { return [[this, ['oppen', 'drag', 'gar', 'stracka']], ...this.pennor.filter((p) => p.pa && p.ny > DT * 1.5).map((p): Glid => [p, ['z', 'y']])]; }
  losta() { return this.klar ? ['jalusin'] : []; }

  // ---------- Datorns hund ----------
  private laddat = false;
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], L = v.hundar[liten];
    if (this.klar || v.moment()?.id !== 'jalusin' || h.bubbla || this.black.behov >= 0) return null;
    if (i === stor) {
      // Hon ser hur långt han har kvar och drar så att den är uppe precis när han kommer.
      if (avst(h, HANDTAGET.x, HANDTAGET.z) > 2.6) return null;
      const kvar = L.z - JALUSI.z - 0.9, tid = kvar / Math.max(2, this.narmar);
      return { ...s, x: 0, z: 0, hallerFormaga: Math.abs(L.x) < BAND.b / 2 && L.z < BAND.z0 && this.krafter.kaffe[liten] > 0 && tid < (J.uppe * this.lugn) / 2 + 0.3 && kvar > -1.9 };
    }
    if (h.z < JALUSI.z - 0.3) return null;
    const kaffe = this.krafter.kaffe[i], ute = h.z < BAND.z0 + 0.3;
    if (!ute && kaffe < 3.4) { this.laddat = false; return avst(h, KOPPEN.x, KOPPEN.z) < 1.2 ? { ...s, x: 0, z: 0, formaga: 1 } : null; }
    this.laddat ||= avst(v.hundar[stor], HANDTAGET.x, HANDTAGET.z) < 2.6;
    if (!this.laddat) return null;
    if (kaffe < 0.4 && ute) return { ...s, x: 0, z: 1 };
    // Den hoppar när nästa penna är en tredjedels sekund bort.
    const penna = h.paMarken && this.pennor.some((p) => p.pa && p.y < 0.5 && p.z < h.z + 0.2 && h.z - p.z < (J.fart + Math.max(2, this.narmar)) * 0.36);
    return Math.abs(h.x) > 0.7 && !ute ? null : { ...s, x: klam(-h.x, -0.5, 0.5), z: -1, ...(penna ? { hopp: 1 } : {}) };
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
