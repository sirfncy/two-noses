import { INST } from '../installningar';
import { klam, vand, type P3, type Skuttare } from './fjallvagar';
import { hojdlinje } from './slade';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.lift;

/** En ankarlift upp för fjället. Hundarna åker på var sin sida om samma bygel, med tassarna i spåren. */
export interface Liftplan {
  id: string;
  x: number;
  /** Där bygeln väntar och där de hoppar av, i z. */
  bas: number;
  topp: number;
  hojd: [z: number, y: number][];
  /** Dit de hoppar när de är uppe. */
  av: [P3, P3];
  /** Det som kommer emot dem i spåret, och vindbyarna: var de börjar och slutar och hur hårt de trycker (minus är åt vänster). */
  hinder: Lifthinder[];
  byar: [fran: number, till: number, kraft: number][];
}
/** Ett gupp tvärs över spåren hoppar båda över på en gång. En gren över spåren duckar båda för. En stolpe står i det ena spåret (`sida`: -1 är den lillas), och den hunden svänger över till vännens sida medan vännen håller emot. */
export interface Lifthinder { typ: 'gupp' | 'gren' | 'stolpe'; z: number; sida?: -1 | 1 }
type H = 0 | 1;

/** Liftens mått. Reglerna och bilden läser samma: linans höjd, var masterna står, hjulen i båda ändarna och maskinhuset. Allt i z räknas från där bygeln väntar och där den släpper. */
export const LIFTMATT = { lina: 4.9, station: 3.5, stolpe: 3.1, retur: 2.2, hjul: 1.1, bygel: 4.1, mellan: 21, hang: 0.4, nere: 3.2, uppe: -4.4, hus: [7.4, 1.4] } as const;
/** Masterna nerifrån och upp, alla på den storas sida. Kameran åker till vänster om linan, och då går bjälkarna aldrig framför hundarna. De yttersta håller i hjulen. */
export function stolparna(d: Liftplan): { z: number; sida: number; fast: boolean }[] {
  const [a, b] = [d.bas + LIFTMATT.nere, d.topp + LIFTMATT.uppe], n = Math.round((a - b) / LIFTMATT.mellan);
  return Array.from({ length: n + 1 }, (_, i) => ({ z: a + ((b - a) * i) / n, sida: 1, fast: i === 0 || i === n }));
}
/** Det som man kan gå in i: masterna i båda ändarna och maskinhuset. */
export const liftkroppar = (d: Liftplan) => {
  const [hx, hz] = LIFTMATT.hus, y = (z: number) => hojdlinje(d.hojd, z);
  return [...stolparna(d).filter((q) => q.fast).map((q) => ({ x: d.x + q.sida * LIFTMATT.stolpe, y: y(q.z), z: q.z, r: 0.28, h: 3.5 })), { x: d.x + hx, y: y(d.bas + hz), z: d.bas + hz, r: 1.35, h: 2.2 }];
};
/** Hur högt linan går vid z. Den hänger lite mellan masterna. */
export function linan(d: Liftplan, z: number) {
  const s = stolparna(d), i = Math.max(1, Math.min(s.length - 1, s.findIndex((q) => q.z <= z))), [a, b] = [s[i - 1], s[i]], f = klam((a.z - z) / (a.z - b.z), 0, 1), y = (q: typeof a) => hojdlinje(d.hojd, q.z) + (q.fast ? LIFTMATT.station : LIFTMATT.lina) - 0.28;
  return y(a) + (y(b) - y(a)) * f - Math.sin(f * Math.PI) * LIFTMATT.hang;
}

/**
 * Bygeln väger mot den som är tyngst. Den stora står nära mitten och den lilla långt ut, och båda flyttar sig hela tiden: när det blåser, när en av dem hoppar och när en måste över på vännens sida.
 * Med knappen nere trycker man sig mot snön: då kommer man under grenarna, och då håller man emot åt vännen.
 * Tippar bygeln över kanar de på magen till masten de nyss åkte förbi, och där kommer nästa bygel.
 */
export class Ankarliften {
  lage: 'vantar' | 'aker' | 'kanar' | 'framme' = 'vantar';
  tid = 0;
  z: number;
  forrZ: number;
  fart = 0;
  /** Så långt ut på bygeln är varje hund, från mitten mot den egna sidan. Minus är över på vännens sida. Den lilla är till vänster och den stora till höger. */
  readonly ut = [1.25, 0.75];
  /** Hopp: hur högt över snön varje hund är, och farten uppåt. Och hur hårt de trycker sig ner (0–1). */
  readonly upp = [0, 0];
  private uppfart = [0, 0];
  readonly ner = [0, 0];
  /** Hur mycket bygeln lutar, i radianer. Plus är att den storas sida är tyngst. Bygelns mitt följer med åt det hållet. */
  lut = 0;
  lutfart = 0;
  forrLut = 0;
  x: number;
  forrX: number;
  /** Hur många hinder de har åkt förbi, och hur många gånger det har gått fel. */
  nasta = 0;
  missar = 0;
  /** Sekunder sedan varje hund fick en smäll. */
  readonly snopen = [9, 9];
  /** Sekunder sedan varje hund var högt nog i luften, och sedan den låg lågt nog. */
  private uppe = [9, 9];
  private nere = [9, 9];
  private kanfran = 0;
  private varnat = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Liftplan, private skutt: Skuttare, bredd: number) {
    const klar = bygg.lost(d.id);
    // Backen är för brant och lös att gå i, både nerifrån och uppifrån. Bara liften tar sig fram där.
    for (const [z, y] of [[d.bas - 2.8, this.hojd(d.bas)], [d.topp + 1.5, this.hojd(d.topp)]]) bygg.block({ x: d.x, topp: y + 3, z, b: bredd, h: 4, d: 0.4, typ: 'osynlig' });
    this.x = this.forrX = d.x;
    this.z = this.forrZ = klar ? d.topp : d.bas;
    if (klar) (this.lage = 'framme'), (this.tid = 99);
  }
  hojd(z: number) { return hojdlinje(this.d.hojd, z); }
  private nr(i: H) { return i === this.v.med('skall') ? 0 : 1; }
  private sida(i: H) { return this.nr(i) ? 1 : -1; }
  /** Hur mycket lättare det har blivit: växer för varje miss. */
  private get mer() { return 1 + N.latt * Math.min(9, this.missar); }
  /** Så många sekunder för sent får man hoppa eller ducka. Det växer för varje miss. */
  private get sent() { return klam((this.missar - 1) * N.sent, 0, 0.4); }
  /** Platsen vid bygeln där den här hunden ställer sig. */
  plats(i: H): [number, number] { return [this.d.x + this.sida(i) * 0.95, this.d.bas]; }
  vid(h: HundLage, i: H) {
    const [x, z] = this.plats(i);
    return this.lage === 'vantar' && !h.ombord && h.paMarken && Math.hypot(h.x - x, h.z - z) < 1.3 && Math.abs(h.y - this.hojd(z)) < 0.6;
  }
  gor(h: HundLage, i: H) {
    const n = this.nr(i), z = this.d.bas;
    this.ut[n] = n ? 0.75 : 1.25;
    this.skutt.ivag(h, i, [this.d.x + this.sida(i) * this.ut[n], this.hojd(z), z], 0.28, 0.35, 0, () => {
      Object.assign(h, { ombord: this.d.id, paMarken: true });
      this.bygg.hand('fjall:bygeln', h.x, h.y + 0.5, h.z, i);
      if (!this.v.hundar.every((q) => q.ombord === this.d.id)) return;
      (this.lage = 'aker'), (this.tid = 0), (this.fart = 0);
      this.bygg.hand('fjall:liften', this.d.x, h.y + 2, h.z);
      this.bygg.framsteg();
    });
  }
  /** Vindens tryck på bygeln här. Det tar i och släpper mjukt. */
  vinden(z = this.z) {
    const by = this.d.byar.find(([a, b]) => z <= a && z >= b);
    if (!by) return 0;
    const f = (by[0] - z) / (by[0] - by[1]);
    return by[2] * Math.sin(f * Math.PI) ** 0.6;
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== this.d.id) return false;
    const n = this.nr(i), sida = this.sida(i), [x0, y0, z0] = [h.x, h.y, h.z];
    this.bygg.knapp(i, s);
    if (this.lage === 'vantar') {
      // Den som inte vill vänta kliver av igen.
      if (s.hopp > 0 || s.z > 0.7) return (h.ombord = ''), this.skutt.ivag(h, i, [h.x, this.hojd(this.d.bas + 1.4), this.d.bas + 1.4], 0.3, 0.4), true;
    } else if (this.lage === 'aker') {
      this.ner[n] += ((s.hallerFormaga && !this.upp[n] ? 1 : 0) - this.ner[n]) * Math.min(1, 14 * DT);
      if (s.hopp > 0 && !this.upp[n]) (this.uppfart[n] = N.hopp[0]), (this.upp[n] = 0.01), (this.ner[n] = 0), this.bygg.hand('fjall:liftskutt', h.x, h.y, h.z, i);
      const trog = this.ner[n] > 0.5 ? 0.25 : 1;
      this.ut[n] = klam(this.ut[n] + s.x * sida * N.sidled * trog * DT, ...(N.ut as [number, number]));
    }
    if (this.upp[n] > 0 && (this.upp[n] += (this.uppfart[n] -= N.hopp[1] * DT) * DT) <= 0) (this.upp[n] = 0), this.bygg.hand('fjall:liftduns', h.x, this.hojd(this.z), h.z, i);
    // Har liften svängt medan hunden hoppade upp på bygeln glider den ikapp i sidled.
    const x = x0 + klam(this.x + sida * this.ut[n] - x0, -0.25, 0.25), z = this.z, y = this.hojd(z) + this.upp[n], kanar = this.lage === 'kanar';
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: (y - y0) / DT, vz: (z - z0) / DT, paMarken: !this.upp[n], fast: '', snurr: 0 });
    vand(h, kanar ? Math.PI + Math.sin(this.tid * 5 + n * 2) * 0.7 : Math.PI, 10);
    return true;
  }
  /** Bygeln väger, och hundarna tränger undan varandra när en svänger över till vännens sida. */
  private vag() {
    const [e, k] = this.ut, tryck = N.isar - (e + k), over = e < k ? 0 : 1;
    // Den som kommer över skjuter ut vännen, så att de aldrig står i varandra.
    if (tryck > 0) this.ut[over ? 0 : 1] = Math.min(N.ut[1], this.ut[over ? 0 : 1] + Math.min(tryck, 4 * DT));
    const tyngd = (n: number, t: number) => (this.upp[n] ? 0.25 : 1) * t * this.ut[n], haller = Math.max(this.ner[0], this.ner[1]);
    const m = (tyngd(1, N.tung) - tyngd(0, 1) + this.vinden() / this.mer) * (1 - 0.72 * haller);
    this.lutfart += (m * N.vager / this.mer - N.broms * this.lutfart - N.reser * this.lut) * DT;
    this.lut += this.lutfart * DT;
    this.x = this.d.x + this.lut * 0.8;
    const v = Math.abs(this.lut);
    if (v > N.tippar * 0.6 && (this.varnat -= DT) <= 0) (this.varnat = 0.8), this.bygg.hand('fjall:vippar', this.x, this.hojd(this.z) + 0.6, this.z, undefined, this.lut > 0 ? 1 : 0);
    if (v > N.tippar) this.valter();
  }
  private valter() {
    this.missar++;
    this.lage = 'kanar';
    this.tid = 0;
    this.kanfran = this.z;
    this.bygg.hand('fjall:valter', this.x, this.hojd(this.z) + 0.3, this.z, undefined, this.lut > 0 ? 1 : 0);
  }
  /** Masten som de senast åkte förbi: dit kanar de, och där kommer nästa bygel. */
  get masten() { return Math.min(this.d.bas, ...stolparna(this.d).map((q) => q.z - 1.2).filter((z) => z > this.kanfran + 3)); }
  /** Vad som händer när de kommer fram till ett hinder. */
  private moter(q: Lifthinder) {
    const y = this.hojd(q.z), hos = (n: number) => { const i = (n ? this.v.med('klibb') : this.v.med('skall')) as H; return [i, this.v.hundar[i]] as const; }, small = (n: number, typ: `fjall:${string}`, kick: number) => {
      const [i, h] = hos(n);
      this.snopen[n] = 0;
      this.lutfart += kick / this.mer;
      this.fart *= 0.6;
      this.bygg.hand(typ, h.x, h.y + 0.5, h.z, i);
    };
    let fel = false;
    if (q.typ === 'gupp') {
      const nere = [0, 1].filter((n) => this.uppe[n] > this.sent + 0.03);
      // Den som inte hoppar studsar till på guppet, och bygeln med den.
      nere.forEach((n) => ((this.uppfart[n] = 2.6), (this.upp[n] = 0.01), small(n, 'fjall:guppar', (n ? -1 : 1) * N.stot)));
      fel = nere.length > 0;
      if (!fel) this.bygg.hand('fjall:overgupp', this.x, y + 0.8, q.z, undefined, this.nasta);
    } else if (q.typ === 'gren') {
      const uppe = [0, 1].filter((n) => this.nere[n] > this.sent + 0.03);
      uppe.forEach((n) => small(n, 'fjall:smack', (n ? 1 : -1) * N.stot));
      fel = uppe.length > 0;
      if (!fel) this.bygg.hand('fjall:undergren', this.x, y + 1.2, q.z, undefined, this.nasta);
    } else {
      const n = q.sida === 1 ? 1 : 0;
      fel = this.ut[n] > N.over + 0.12 * this.missar;
      if (fel) (this.ut[n] = Math.min(this.ut[n], N.over)), small(n, 'fjall:stolpen', (n ? -1 : 1) * N.stot * 1.25);
      else this.bygg.hand('fjall:svangde', this.x, y + 0.8, q.z, hos(n)[0], this.nasta);
    }
    if (fel) this.missar++;
    else this.bygg.framsteg();
  }
  steg() {
    this.forrZ = this.z;
    this.forrLut = this.lut;
    this.forrX = this.x;
    this.tid += DT;
    this.snopen[0] += DT;
    this.snopen[1] += DT;
    if (this.lage === 'kanar') {
      const till = this.masten, dit = till - this.z;
      this.lut += ((this.lut > 0 ? 1.15 : -1.15) * (this.tid < 0.5 ? 1 : 0) - this.lut) * Math.min(1, 5 * DT);
      this.x += (this.d.x - this.x) * Math.min(1, 3 * DT);
      [1.25, 0.75].forEach((u, n) => (this.ut[n] += (u - this.ut[n]) * Math.min(1, 3 * DT)));
      if (this.tid > 0.35) this.z += Math.min(Math.max(0, dit), Math.min(N.kanar, 1.5 + dit * 2.4, (this.tid - 0.35) * 12) * DT);
      this.ner[0] = this.ner[1] = 0;
      if (dit > 0.05 || this.tid < 1) return;
      // Nästa bygel kommer, och allt som de hade åkt förbi kommer en gång till.
      (this.lage = 'aker'), (this.tid = 0), (this.fart = 0), (this.lut = this.lutfart = 0);
      this.nasta = this.d.hinder.filter((q) => q.z >= this.z).length;
      this.bygg.hand('fjall:nybygel', this.x, this.hojd(this.z) + 0.6, this.z);
      return;
    }
    if (this.lage !== 'aker') return void (this.lut += -this.lut * Math.min(1, 5 * DT));
    for (const n of [0, 1]) (this.uppe[n] = this.upp[n] > 0.1 ? 0 : this.uppe[n] + DT), (this.nere[n] = this.ner[n] > 0.5 ? 0 : this.nere[n] + DT);
    this.vag();
    this.fart += (N.fart * (this.missar > 3 ? 0.85 : 1) - this.fart) * Math.min(1, N.drar * DT);
    this.z -= this.fart * DT;
    const q = this.d.hinder[this.nasta];
    if (q && this.z <= q.z - (q.typ === 'stolpe' ? 0 : this.sent * this.fart)) this.moter(q), this.nasta++;
    if (this.z > this.d.topp) return;
    (this.lage = 'framme'), (this.tid = 0);
    this.v.hundar.forEach((h, i) => {
      h.ombord = '';
      this.skutt.ivag(h, i as H, this.d.av[this.nr(i as H)], 0.5, 0.7, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
    });
    this.bygg.hand('fjall:avliften', this.d.x, this.hojd(this.z) + 1, this.z);
    this.bygg.framsteg();
  }
  losta() { return this.lage === 'framme' ? [this.d.id] : []; }
  /** Hindret som kommer, och hur många sekunder det är kvar. */
  get framfor(): { q: Lifthinder; om: number } | null {
    const q = this.d.hinder[this.nasta];
    return q && this.lage === 'aker' ? { q, om: (this.z - q.z) / Math.max(2, this.fart) } : null;
  }
  /** Så långt ut hunden ska stå för att bygeln ska vara rak i vinden och med vännen där den är. Pilarna i bilden och datorns hund läser samma svar. */
  jamnt(n: number, by = this.vinden(this.z - 1)) {
    return n ? klam((0.5 * (this.ut[0] - by)) / N.tung + 0.375, 0.45, 1.5) : klam(N.tung * this.ut[1] + by, 0.6, 1.9);
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i];
    if (h.ombord !== this.d.id) return null;
    const n = this.nr(i), o = n ? 0 : 1, fram = this.framfor, ut = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    if (this.lage !== 'aker') return ut;
    let vill = this.jamnt(n);
    if (fram) {
      const { q, om } = fram, min = q.typ === 'stolpe' && (q.sida === 1 ? 1 : 0) === n;
      if (q.typ === 'gupp' && (om < 0.27 || (this.upp[o] > 0 && om < 0.6))) ut.hopp = this.upp[n] ? 0 : 1;
      if (q.typ === 'gren' && om < 0.8) ut.hallerFormaga = true;
      if (min && om < 1.5) vill = N.over - 0.2;
      // Vännen svänger över: håll emot, och ge plats först.
      if (q.typ === 'stolpe' && !min && om < 1.2) ut.hallerFormaga = this.ut[o] < 0.35 || om < 0.5;
    }
    // Håller det på att tippa åt vännens håll trycker den sig mot snön och håller emot.
    if (Math.abs(this.lut) > 0.22 && !(fram && fram.om < 0.35 && fram.q.typ === 'gupp')) ut.hallerFormaga = true;
    // Den kommer tillbaka till sin sida så fort stolpen är förbi.
    return { ...ut, x: klam((vill - this.ut[n]) * this.sida(i) * 3, -1, 1) };
  }
  /** Fram till bygeln, när vännen är på väg dit eller redan står där. */
  mal(i: H) { const [x, z] = this.plats(i); return { x, z, gor: 'skall' as const, nara: 0.5 }; }
}
