import { INST } from '../installningar';
import { kortast, type H2, type P3, type Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const R = INST.hav.rocka, DT = INST.steg, PI = Math.PI;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const mot = (k: number) => 1 - Math.exp(-k * DT);

/** Jätterockan som bär hundarna. Den simmar mot mindre z, och `d` är hur många meter den har kommit. */
export interface Rockaplan {
  /** Här ligger den och vilar. */
  x: number;
  z: number;
  /** Hur långt den simmar, och hur högt upp ryggen är längs vägen: [d, y]. */
  langd: number;
  hojd: [d: number, y: number][];
  /** Hoppet ur vattnet: där den bryter ytan och där den kommer ner igen, som d. */
  hopp: [upp: number, ner: number];
  /** Så här långt före hoppet går det att trycka. */
  sats: number;
  yta: number;
  /** Stenvalven som den simmar genom, och fötterna av det som har rasat, som d. */
  valv: number[];
  rasat: number;
  /** Benen på vägen: [d, x]. Det sista är högst upp i hoppet. */
  godis: [d: number, x: number][];
}

/** Ryggens höjd efter så många meter, mjukt mellan punkterna. `sats` är hur mycket sats de tog: 0 är ett lågt hopp och 1 ett högt. */
export function ryggen({ hojd, hopp: [a, b], yta }: Rockaplan, d: number, sats: number) {
  const topp = R.lagt + (R.hogt - R.lagt) * sats, brant = (4 * topp) / (b - a);
  if (d > a && d < b) { const f = (d - a) / (b - a); return yta + 4 * f * (1 - f) * topp; }
  const n = Math.max(1, hojd.findIndex(([q]) => q >= d)), [d0, y0] = hojd[n - 1], [d1, y1] = hojd[n], l = d1 - d0, t = klam((d - d0) / l), t2 = t * t, t3 = t2 * t;
  // Lutningen i varje punkt är den mellan grannarna, och vid ytan den som hoppet har. Då får banan aldrig ett hörn.
  const lut = (k: number) => {
    if (hojd[k][0] === a) return brant;
    if (hojd[k][0] === b) return -brant;
    const p = hojd[Math.max(0, k - 1)], q = hojd[Math.min(hojd.length - 1, k + 1)];
    return k === 0 || k === hojd.length - 1 || (hojd[k][1] - p[1]) * (q[1] - hojd[k][1]) <= 0 ? 0 : (q[1] - p[1]) / (q[0] - p[0]);
  };
  return y0 * (2 * t3 - 3 * t2 + 1) + lut(n - 1) * l * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + lut(n) * l * (t3 - t2);
}

/**
 * Hundarna åker på jätterockans rygg. De lutar sig ihop för att svänga, precis som i båten och i strömmen.
 * Den dyker ner i dalen, tar fart mot ljuset och hoppar ur vattnet. Trycker båda före hoppet blir det mycket högre, med en volt.
 */
export class Rockan {
  fas: 'vantar' | 'simmar' | 'klar';
  tid = 0;
  x: number;
  y: number;
  z: number;
  vx = 0;
  vy = 0;
  fart = 0;
  lut = 0;
  /** Hur mycket sats den har, 0 till 1. Den växer mjukt när båda har tryckt. */
  kraft = 0;
  d = 0;
  readonly pa: [boolean, boolean] = [false, false];
  readonly sats: [boolean, boolean] = [false, false];
  private upp = [0, 0];
  private vill = [0, 0];
  private fran: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  private ute = false;
  private kropp: Kroppen;

  constructor(readonly p: Rockaplan, private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.fas = bygg.lost('rockan') ? 'klar' : 'vantar';
    ({ x: this.x, z: this.z } = p);
    // Utan rockan kommer ingen längre in i dalen: vattnet för dem mjukt tillbaka till den.
    simning.vatten.push((h) => (this.fas === 'vantar' && h.z < p.z - 7 ? [0, 0, 2 + (p.z - 7 - h.z) * 3] : null));
    // … och över kammen kommer ingen tillbaka från ravinen, för där hämtar ingen rocka en igen.
    simning.vatten.push((h, i) => { const in_ = h.z - (p.z - p.hopp[1] - 4); return this.fas === 'klar' && in_ > 0 && in_ < 26 ? [0, 0, -Math.min(9, in_ * 4) / (simning.sim[i].botten && v.typer[i].storlek === 'stor' ? 0.12 : 1)] : null; });
    this.y = p.hojd[0][1];
    if (this.fas === 'klar') this.tid = 99;
    // Så länge den vilar går det inte att simma genom den.
    this.kropp = bygg.rund(p.x, 0.75, p.z, 1.5, 0.8, this.fas === 'vantar');
  }
  /** Platsen på ryggen: den lilla till vänster och den stora till höger, så att de syns båda två. */
  sits(i: H2): P3 {
    const a = (this.v.typer[i].storlek === 'stor' ? 1 : -1) * R.isar, c = Math.cos(this.lut), s = Math.sin(this.lut);
    return [this.x + a * c, this.y + R.rygg - a * s, this.z + 0.15];
  }
  /** Över ytan just nu, eller strax under den. */
  get hoppar() {
    return this.fas === 'simmar' && this.d > this.p.hopp[0] && this.d < this.p.hopp[1];
  }
  get bada() {
    return this.sats[0] && this.sats[1];
  }
  /** Är det dags att trycka före hoppet? */
  dags(i: H2) {
    return this.fas === 'simmar' && !this.sats[i] && this.d > this.p.hopp[0] - this.p.sats && this.d < this.p.hopp[0] - 0.5;
  }
  /** Gör knappen något här: hoppa upp, eller ta sats. */
  kan(h: HundLage, i: H2) {
    if (this.fas === 'vantar') return !this.pa[i] && Math.hypot(h.x - this.x, h.z - this.z) < R.nara;
    return this.dags(i);
  }
  tryck(h: HundLage, i: H2) {
    if (!this.kan(h, i)) return;
    if (this.fas === 'simmar') {
      this.sats[i] = true;
      this.bygg.hand('hav:sats', h.x, h.y, h.z, i);
      if (this.bada) this.bygg.hand('hav:bada', this.x, this.y, this.z), this.bygg.framsteg();
      return;
    }
    this.pa[i] = true;
    this.upp[i] = 0;
    this.fran[i] = [h.x, h.y, h.z];
    this.bygg.hand('hav:pa', h.x, h.y, h.z, i);
    this.bygg.framsteg();
    if (this.pa[0] && this.pa[1]) (this.fas = 'simmar'), (this.tid = 0), this.kropp.form.setEnabled(false), this.bygg.hand('hav:rocka', this.x, this.y, this.z);
  }
  styr(h: HundLage, i: H2, s: Styrning): boolean {
    this.vill[i] = s.x;
    if (!this.pa[i]) return false;
    this.bygg.knapp(i, s);
    // Upp på ryggen i en båge, och sedan sitter den.
    this.upp[i] = Math.min(1, this.upp[i] + DT / R.uppTid);
    const f = mjuk(this.upp[i]), a = this.fran[i], b = this.sits(i), p: P3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * PI) * 0.8, a[2] + (b[2] - a[2]) * f];
    // Tar båda sats är de tyngdlösa en stund i hoppet, och landar på ryggen igen.
    if (this.hoppar && this.bada) { const q = (this.d - this.p.hopp[0]) / (this.p.hopp[1] - this.p.hopp[0]); p[1] += Math.sin(q * PI) * 0.9; h.snurr = mjuk((q - 0.15) / 0.7) * 2 * PI; } else h.snurr = 0;
    h.vx = (p[0] - h.x) / DT;
    h.vy = (p[1] - h.y) / DT;
    h.vz = (p[2] - h.z) / DT;
    [h.x, h.y, h.z] = p;
    h.fast = '';
    h.hallerFormaga = false;
    h.paMarken = true;
    h.vinkel += kortast(PI - klam(this.vx, -4, 4) * 0.1 - h.vinkel) * mot(8);
    Object.assign(this.simning.sim[i], { botten: this.upp[i] >= 1, vill: [0, 0], mot: [0, 0], buffert: 0 });
    return true;
  }

  steg() {
    this.tid += DT;
    if (this.fas !== 'simmar') return;
    const { p } = this, [a, b] = this.vill, ihop = a * b > 0.06, y0 = this.y;
    if (this.tid < R.uppTid) return;
    this.fart += ((this.d > p.langd - 9 ? R.sakta : this.hoppar ? R.iLuften : this.d > p.hopp[0] - p.sats && this.d < p.hopp[0] ? R.rusar : R.fart) - this.fart) * mot(1.6);
    this.d = Math.min(p.langd, this.d + this.fart * DT);
    this.vx += ((ihop ? ((a + b) / 2) * R.sida : klam(a + b, -1, 1) * R.ensam) - this.vx) * mot(4);
    // Den hittar själv hem till mitten på slutet, så att den alltid landar rätt.
    const hem = mjuk((this.d - p.langd + 26) / 16);
    this.x += this.vx * DT * (1 - hem) + (p.x - this.x) * mot(2.6) * hem;
    if (Math.abs(this.x) > R.halv) (this.x = klam(this.x, -R.halv, R.halv)), (this.vx = 0);
    this.lut += (-this.vx * 0.085 - this.lut) * mot(6);
    if (this.bada && this.d < p.hopp[0]) this.kraft += (1 - this.kraft) * mot(5);
    this.y = ryggen(p, this.d, this.kraft);
    this.z = p.z - this.d;
    this.vy = (this.y - y0) / DT;
    if (this.hoppar !== this.ute) {
      this.ute = this.hoppar;
      this.bygg.hand(this.ute ? 'hav:upphopp' : 'hav:plask', this.x, p.yta, this.z);
      this.bygg.framsteg();
    }
    if (this.d < p.langd) return;
    this.fas = 'klar';
    this.tid = 0;
    this.v.hundar.forEach((h, i) => {
      this.pa[i] = false;
      h.snurr = 0;
      Object.assign(h, { vx: (i ? 1 : -1) * 0.8, vy: 0.8, vz: -2.6 });
      Object.assign(this.simning.sim[i], { botten: false, tag: 0 });
    });
    this.bygg.hand('hav:hejda', this.x, this.y, this.z);
    this.bygg.framsteg();
  }

  /** Dit mitten ska för att en av dem ska nå nästa ben. */
  private sikte() {
    const q = this.p.godis.find(([d]) => d > this.d - 0.4);
    return q ? q[1] - Math.sign(q[1]) * R.isar : 0;
  }
  /** Datorns hund: hoppar upp när spelaren sitter där eller är nära, följer spelarens lutning och tar sats när det är dags. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.pa[i]) return null;
    const van = this.vill[i ? 0 : 1];
    s.x = !ledare && Math.abs(van) > 0.3 ? Math.sign(van) : klam((this.sikte() - this.x - this.vx * 0.3) * 1.2, -1, 1);
    s.z = 0;
    if (this.dags(i) && this.d > this.p.hopp[0] - this.p.sats + R.vantar) s.formaga = 1;
    return s;
  }
}
