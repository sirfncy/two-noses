import { INST } from '../installningar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { Varld } from './varld';

const DT = INST.steg, N = INST.fjall.snokrig;
/** Två låga snövallar mitt emot varandra, den blå till vänster och den gula till höger. Hundarna står på utsidan. */
export interface Krigsplats {
  mitt: [x: number, y: number, z: number];
  /** Så långt från mitten vallarna ligger, och så långt ut hundarna står. */
  vall: number;
  hund: number;
  /** Halva vallens längd, och hur hög den är. */
  langd: number;
  h: number;
  /** De två stolparna bakom varje vall, räknat från mitten. Snöret med lyktor hänger mellan dem. */
  stolpar: [number, number];
}
export interface Snoboll { fran: [number, number, number]; till: [number, number, number]; hund: 0 | 1; f: number }

/**
 * Snöbollskriget: en tävling som inte spelar någon roll. Står båda vid sin vall börjar det, och går någon därifrån är det slut.
 * Den som kastar tittar upp över vallen en stund och går att träffa. Annars är den skyddad bakom den, och den som hoppar i rätt stund undviker bollen.
 */
export class Snobollskriget {
  lage: 'vantar' | 'krig' | 'firar' = 'vantar';
  tid = 0;
  readonly poang: [number, number] = [0, 0];
  readonly bollar: Snoboll[] = [];
  /** Så länge är hunden en snögubbe, så länge tittar den upp, och så länge dröjer det till nästa kast. */
  readonly frusen: [number, number] = [0, 0];
  readonly uppe: [number, number] = [0, 0];
  private laddar = [0, 0];
  private skonas = [0, 0];
  private borta = [0, 0];
  private still = [0, 0];
  /** Den som vann senast. */
  vann: 0 | 1 | null = null;
  /** Datorns hund: tiden till nästa kast, hur många den har kastat och hur länge den har letat sig dit. */
  private dator = { vila: 0, kast: 0, letar: 0, sida: 0, snett: 0, van: false, steg: -1, svar: null as Styrning | null };

  constructor(private v: Varld, private bygg: Byggare, readonly d: Krigsplats) {
    const { mitt: [x, y, z], vall, langd, h } = d;
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) bygg.rund(x + s * vall, y + h, z + k * (langd - 0.45), 0.45, h, true);
    for (const [px, pz, r] of this.runt().slice(6)) bygg.rund(px, y + (r < 0.2 ? 2.2 : 0.35), pz, r, r < 0.2 ? 2.2 : 0.35, true);
  }
  /** Echo har den vänstra vallen och Kåda den högra, i sina färger. */
  sida(i: 0 | 1) { return i === this.v.med('skall') ? -1 : 1; }
  /** Där hunden ska stå. */
  plats(i: 0 | 1): [x: number, z: number] { const { mitt, hund } = this.d; return [mitt[0] + this.sida(i) * hund, mitt[2]]; }
  /** Står hunden på utsidan av sin egen vall? */
  vid(i: 0 | 1, extra = 0) {
    const h = this.v.hundar[i], [x, z] = this.plats(i);
    return !h.ombord && Math.abs(h.y - this.d.mitt[1]) < 1.6 && Math.abs(h.x - x) < N.vid[0] + extra && Math.abs(h.z - z) < N.vid[1] + extra;
  }
  /** Är hunden skyddad av vallen? Bara den som inte har kastat nyss, och som inte har gått ut vid sidan av den. */
  skyddad(i: 0 | 1) {
    const h = this.v.hundar[i];
    return this.uppe[i] <= 0 && Math.abs(h.z - this.d.mitt[2]) < this.d.langd && this.vid(i, 0.2);
  }
  kanKasta(i: 0 | 1) { return this.lage === 'krig' && this.frusen[i] <= 0 && this.vid(i, N.bort); }

  kasta(i: 0 | 1) {
    if (!this.kanKasta(i) || this.laddar[i] > 0) return;
    const j = (1 - i) as 0 | 1, h = this.v.hundar[i], o = this.v.hundar[j], hojd = this.v.typer[i].kropp.hojd, y = this.d.mitt[1], { snett } = this.dator;
    this.dator.snett = 0;
    this.laddar[i] = N.laddar;
    this.uppe[i] = N.uppe;
    h.vinkel = Math.atan2(o.x - h.x, o.z - h.z);
    this.bollar.push({ fran: [h.x, h.y + hojd * 0.8, h.z], till: [o.x + o.vx * N.fore, y + this.v.typer[j].kropp.hojd * 0.55, o.z + o.vz * N.fore + snett], hund: i, f: 0 });
    this.bygg.hand('fjall:kastar', h.x, h.y + hojd * 0.8, h.z, i);
  }
  private landar(b: Snoboll) {
    const j = (1 - b.hund) as 0 | 1, o = this.v.hundar[j], [x, y, z] = b.till, s = this.sida(j), nara = Math.hypot(o.x - x, o.z - z) < N.traff + this.v.typer[j].kropp.radie;
    if (this.lage !== 'krig' || !nara || this.skonas[j] > 0 || o.y - this.d.mitt[1] > N.hoppar) return this.bygg.hand('fjall:bom', x, this.d.mitt[1], z, b.hund);
    if (this.skyddad(j)) return this.bygg.hand('fjall:ivallen', this.d.mitt[0] + s * this.d.vall, y, z, b.hund);
    this.poang[b.hund]++;
    this.frusen[j] = N.fryst;
    this.skonas[j] = N.fryst + N.skonas;
    this.uppe[j] = 0;
    this.bygg.hand('fjall:prickad', o.x, o.y, o.z, j, this.poang[b.hund]);
    if (this.poang[b.hund] < N.vinst) return;
    this.lage = 'firar';
    this.dator.van = this.tid < N.dator.van;
    this.tid = 0;
    this.vann = b.hund;
    const [vx, vz] = this.plats(b.hund);
    this.bygg.hand('fjall:vinner', vx, this.d.mitt[1], vz, b.hund);
  }
  private noll() { this.tid = this.poang[0] = this.poang[1] = 0; this.dator.vila = N.dator.forst; }

  steg() {
    this.tid += DT;
    for (const i of [0, 1] as const) {
      const h = this.v.hundar[i], fore = this.frusen[i];
      this.frusen[i] = Math.max(0, fore - DT);
      if (fore > 0 && !this.frusen[i]) this.bygg.hand('fjall:urgubben', h.x, h.y, h.z, i);
      this.uppe[i] = Math.max(0, this.uppe[i] - DT);
      this.laddar[i] -= DT;
      this.skonas[i] -= DT;
      this.still[i] = this.vid(i) && Math.hypot(h.vx, h.vz) < 1.2 ? this.still[i] + DT : 0;
      this.borta[i] = this.vid(i, N.bort) ? 0 : this.borta[i] + DT;
    }
    for (const b of this.bollar) if ((b.f += DT / N.flyger) >= 1) this.landar(b);
    for (let n = this.bollar.length - 1; n >= 0; n--) if (this.bollar[n].f >= 1) this.bollar.splice(n, 1);
    if (this.lage === 'vantar') {
      if (Math.min(...this.still) < N.borjar) return;
      this.lage = 'krig';
      this.dator.van = false;
      this.noll();
      this.bygg.hand('fjall:krig', ...this.d.mitt);
    } else if (Math.max(...this.borta) > N.lamnar) {
      this.lage = 'vantar';
      this.poang[0] = this.poang[1] = 0;
    } else if (this.lage === 'firar' && this.tid > N.firar) (this.lage = 'krig'), this.noll();
  }
  /** En snögubbe står still tills den har skakat av sig. */
  spaken(i: 0 | 1): Styrning | null { return this.frusen[i] > 0 ? STILLA : null; }

  /**
   * Datorns hund kommer först när vännen har ställt sig vid sin vall, och slutar när vännen går. Den kastar lagom ofta och siktar ibland fel.
   * Leder den tar den det lugnare. Ligger den under kastar den tätare, flyttar sig och hoppar undan ibland.
   */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    // Svaret är detsamma hur många gånger man än frågar i samma steg.
    const q = this.dator, n = this.v.stegNr * 2 + i;
    if (q.steg !== n) (q.steg = n), (q.svar = this.tank(i, s));
    return q.svar;
  }
  private tank(i: 0 | 1, s: Styrning): Styrning | null {
    const j = (1 - i) as 0 | 1, h = this.v.hundar[i], q = this.dator, { dator } = N;
    if (this.lage === 'vantar' && (this.still[j] < dator.kommer || Math.abs(h.y - this.d.mitt[1]) > 1.6)) return (q.letar = 0), null;
    if (this.lage !== 'vantar' && !this.vid(j, N.bort)) return null;
    const [px, pz] = this.plats(i), ga = (x: number, z: number, nara: number): Styrning => {
      const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz);
      return l < nara ? { ...s, x: 0, z: 0 } : { ...s, x: dx / Math.max(l, 0.6), z: dz / Math.max(l, 0.6) };
    };
    if (!this.vid(i) && this.lage === 'vantar') {
      if ((q.letar += DT) > dator.ger) return null;
      // Runt änden på vallen, på sidan mot kameran.
      const inne = (h.x - this.d.mitt[0]) * this.sida(i) < this.d.vall + 0.95, bredvid = pz + this.d.langd + 0.95;
      return inne ? (h.z < bredvid - 0.25 ? ga(Math.min(Math.abs(h.x), this.d.vall - 1) * Math.sign(h.x || this.sida(i)), bredvid, 0.1) : ga(px, bredvid, 0.2)) : ga(px, pz, 0.2);
    }
    if (this.lage !== 'krig') return ga(px, pz, 0.3);
    // Den som vinner en omgång snabbt är van. I nästa omgång väntar datorns hund in vännens boll, kastar medan vännen ännu tittar upp och hoppar eller springer undan för en del av bollarna, om den inte leder stort.
    const leder = this.poang[i] - this.poang[j];
    const skarp = q.van && leder < 2, boll = skarp && this.bollar.find((b) => b.hund === j && b.f > dator.hoppar && b.f < dator.hoppar + 0.04), hopp = boll && q.kast % 4 ? 1 : 0;
    // Eller så springer den åt sidan.
    if (skarp && q.kast % 4 === 0 && this.bollar.some((b) => b.hund === j && b.f > 0.2)) q.sida = h.z > pz ? -1.1 : 1.1;
    q.vila -= DT;
    let formaga = 0;
    if (q.vila <= 0 && h.paMarken && !hopp && this.laddar[i] <= 0 && !this.frusen[i] && (!skarp || (this.uppe[j] > N.flyger && !this.bollar.length) || q.vila < -0.5)) {
      q.kast++;
      q.vila = (skarp ? dator.vila[0] : leder >= 0 ? dator.vila[2] : dator.vila[1]) + (q.kast % 3) * (skarp ? 0.1 : 0.23);
      q.sida = [0, 0.7, -0.6, 0.3, -0.8][q.kast % 5];
      // Var tredje boll går bredvid, varannan när den leder och nästan ingen mot den som är van.
      const fel = q.kast % (skarp ? 9 : leder >= 0 ? 2 : 3) === 0;
      q.snett = fel ? (q.kast % 4 < 2 ? 2.1 : -2.1) : 0;
      formaga = 1;
    }
    return { ...ga(px, pz + q.sida, 0.25), hopp, formaga };
  }
  runt(): [number, number, number][] {
    const { mitt: [x, , z], vall, langd, hund, stolpar } = this.d;
    // Först vallarna, sedan stolparna och högarna med bollar.
    return [...[-1, 1].flatMap((s) => [-1, 0, 1].map((k): [number, number, number] => [x + s * vall, z + k * (langd - 0.45), 0.45])),
      ...[-1, 1].flatMap((s): [number, number, number][] => [...stolpar.map((q): [number, number, number] => [x + s * q, z - 2.35, 0.1]), [x + s * (hund + 1.75), z - 1, 0.42]])];
  }
}
