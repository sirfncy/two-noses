import { INST } from '../installningar';
import type { Handtag, H2, Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const K = INST.hav.krabba, DT = INST.steg;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mot = (k: number) => 1 - Math.exp(-k * DT);
type Sida = -1 | 1;

/** Kroppens mitt. Den sitter i öppningen till strömmen och vänder sig mot hundarna, mot större z. */
export interface Krabbplan { x: number; z: number }
/**
 * sover: ingen är nära. siktar: klon är i luften ovanför någon. slar: på väg ner. fast: klon sitter i sanden. halls: den stora håller i den, och den andra klon vaktar magen.
 * loss: klon drar sig hem igen. ryck: någon skällde till under magen, och den hoppar. sugs: den släpper taget och far i väg med strömmen.
 */
export type Krabbfas = 'sover' | 'siktar' | 'slar' | 'fast' | 'halls' | 'loss' | 'ryck' | 'sugs' | 'borta';

/**
 * Jättekrabban som har satt sig i öppningen till strömmen. Den slår med en klo i sanden, och då sitter klon fast en stund.
 * Hinner den stora ta tag i den kan den lilla smita in förbi den andra klon, som sveper fram och tillbaka framför magen, och skälla till rakt under den. Då hoppar den högt. Tre hopp, och den tappar taget.
 * Den som blir träffad knuffas bara undan. Varje miss gör allt lite långsammare.
 */
export class Jattekrabba {
  fas: Krabbfas;
  tid = 0;
  /** Så många gånger har den hoppat till. */
  hopp = 0;
  missar = 0;
  /** Klon som slår, eller sitter fast: till vänster eller till höger i bild. */
  klo: Sida = 1;
  /** Där klon slår ner. */
  readonly mal = { x: 0, z: 0 };
  /** Vakten: vinkeln från rakt fram för klon som sveper framför magen, och hur långt i svepet den är. */
  vakt = 0;
  private svep = 0;
  /** Första gången reser den sig och visar klorna, så att man hinner se den. */
  private ny = true;
  /** I den sista ronden kommer ett snabbt slag till. */
  dubbel = false;
  /** Sekunder sedan varje hund blev knuffad, och åt vilket håll. */
  readonly knuff: [number, number] = [9, 9];
  private at: [number, number][] = [[0, 1], [0, 1]];
  private slappt = 0;
  private bytet: H2 = 0;
  private kroppar: Kroppen[];

  constructor(readonly p: Krabbplan, private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.fas = bygg.lost('krabban') || bygg.lost('strommen') ? 'borta' : 'sover';
    const sitter = this.fas !== 'borta';
    // Kroppen, benen på sidorna, och väggen som ingen kommer över eller förbi så länge den sitter där.
    this.kroppar = [bygg.rund(p.x, 3, p.z, K.kropp, 3.2, sitter), ...[-1, 1].map((s) => bygg.rund(p.x + s * 2.7, 2.2, p.z + 0.3, 1.05, 2.4, sitter)), bygg.block({ x: p.x, z: p.z - 0.7, topp: 12, h: 12.4, b: 44, d: 0.8, typ: 'port' })];
    this.kroppar[3].form.setEnabled(sitter);
    simning.vatten.push((h, i) => {
      const t = this.knuff[i] / K.knuffTid;
      if (t < 1) return [this.at[i][0] * K.knuff * (1 - t), 0, this.at[i][1] * K.knuff * (1 - t)].map((q) => q / (simning.sim[i].botten && v.typer[i].storlek === 'stor' ? 0.12 : 1)) as [number, number, number];
      // När den är borta suger strömmen dem med sig in.
      return this.fas === 'borta' && h.z < p.z + 5 && h.z > p.z - 4 && !bygg.lost('strommen') ? [0, 0, -K.suger] : null;
    });
  }
  private get stor() { return this.v.med('klibb') as H2; }
  private get liten() { return this.v.med('skall') as H2; }
  /** Lättnaden: varje miss ger längre tid och en långsammare vakt, och den fortsätter att växa. */
  get siktTid() { return this.dubbel ? K.dubbel + 0.12 * this.missar : K.sikt[Math.min(this.hopp, 2)] + K.mer.sikt * this.missar + (this.ny ? K.reser : 0); }
  get lasTid() { return Math.min(this.siktTid * 0.75, K.las + K.mer.las * this.missar); }
  get fastTid() { return K.fast[Math.min(this.hopp, 2)] + K.mer.fast * this.missar; }
  get hallTid() { return K.halls[Math.min(this.hopp, 2)] + K.mer.halls * this.missar; }
  get takt() { return K.takt[Math.min(this.hopp, 2)] / (1 + K.mer.takt * this.missar); }
  /** Håller den stora i klon? */
  get haller() { return this.v.hundar[this.stor].fast === 'krabban'; }
  /** Hur högt över marken en hund är. Banken framför krabban sluttar, så klon slår ner olika högt. */
  golv(x: number, z: number) { return this.bygg.golv(x, 6, z) ?? 0; }
  private over(h: HundLage) { return h.y - this.golv(h.x, h.z); }
  /** Klon som vaktar. */
  get vaktklo(): { x: number; z: number } {
    return { x: this.p.x + Math.sin(this.vakt) * K.svep, z: this.p.z + Math.cos(this.vakt) * K.svep };
  }
  /** Magen, där den lilla ska skälla: lite in under armen som den stora håller i. */
  get mage(): { x: number; z: number } {
    return { x: this.p.x + this.klo * 0.55, z: this.p.z + K.kropp + 0.35 };
  }
  vidMagen(h: HundLage) {
    return Math.hypot(h.x - this.mage.x, h.z - this.mage.z) < K.mage + K.mer.mage * Math.min(10, this.missar) && this.over(h) < 1.8;
  }
  get aktiv() { return this.fas !== 'borta' && this.fas !== 'sover'; }

  private byt(fas: Krabbfas) {
    this.fas = fas;
    this.tid = 0;
  }
  private hand(typ: `hav:${string}`, x: number, y: number, z: number, hund?: number, nr?: number) {
    this.bygg.hand(typ, x, y, z, hund, nr);
  }
  private putta(i: H2, dx: number, dz: number) {
    const l = Math.hypot(dx, dz) || 1, h = this.v.hundar[i];
    this.at[i] = [dx / l, dz / l];
    this.knuff[i] = 0;
    this.hand('hav:klonk', h.x, h.y + 0.4, h.z, i);
  }
  private nasta() {
    this.dubbel = false;
    this.byt('siktar');
    this.valj();
    this.hand('hav:klolyft', this.p.x + this.klo * 2.6, 3.4, this.p.z + 1.6, undefined, this.klo);
  }
  /** Den siktar på den som är närmast, men varannan gång på den andra. */
  private valj() {
    const { hundar } = this.v, d = hundar.map((h, i) => Math.hypot(h.x - this.p.x, h.z - this.p.z) + (i === this.bytet ? 1.5 : 0));
    this.bytet = d[0] <= d[1] ? 0 : 1;
    const h = hundar[this.bytet];
    this.klo = h.x - this.p.x >= 0 ? 1 : -1;
    [this.mal.x, this.mal.z] = this.inom(h);
  }
  /** Platsen närmast hunden som klon når. */
  private inom(h: { x: number; z: number }): [number, number] {
    const { p } = this, z = klam(h.z - p.z, K.nar[0], K.nar[1]), x = klam((h.x - p.x) * this.klo, 0.4, K.nar[2]);
    return [p.x + x * this.klo, p.z + z];
  }

  steg() {
    const { v, p } = this;
    this.knuff.forEach((t, i) => (this.knuff[i] = t + DT));
    if (this.fas === 'borta') return;
    this.tid += DT;
    const { hundar } = v, narmast = Math.min(...hundar.map((h) => h.z)) - p.z, upptagen = hundar.some((h) => h.bubbla || h.dricker);
    if (this.fas === 'sover') {
      if (narmast < K.vaknar && !upptagen) this.hand('hav:krabban', p.x, 2, p.z), this.nasta();
      return;
    }
    if (hundar.every((h) => h.z < p.z - 2)) return this.bort();
    if (this.fas !== 'sugs' && this.fas !== 'ryck' && narmast > K.vaknar + 5) return this.byt('sover');
    // Slangen drar inte medan de är mitt uppe i det, så att den ena kan hålla kvar klon och den andra smita in.
    if (this.fas === 'fast' || this.fas === 'halls') this.simning.utanDrag = true;
    this[this.fas]();
  }
  private siktar() {
    const kvar = this.siktTid - this.tid;
    // Den följer efter, men de sista ögonblicken har den bestämt sig. Då hinner man undan.
    if (kvar > this.lasTid) {
      const [x, z] = this.inom(this.v.hundar[this.bytet]);
      this.mal.x += (x - this.mal.x) * mot(6);
      this.mal.z += (z - this.mal.z) * mot(6);
    }
    if (kvar <= 0) this.byt('slar');
  }
  private slar() {
    if (this.tid < K.slag) return;
    const { mal } = this;
    let traff = false;
    this.v.hundar.forEach((h, i) => {
      const dx = h.x - mal.x, dz = h.z - mal.z;
      if (Math.hypot(dx, dz) > K.traff || this.over(h) > 1.7) return;
      traff = true;
      this.putta(i as H2, dx || this.klo, Math.abs(dz) + 0.4);
    });
    this.hand('hav:kloslag', mal.x, 0.2, mal.z, undefined, +traff);
    if (traff) this.missar++;
    // Den som blir träffad om och om igen får klon att fastna ändå.
    if (traff && this.missar < K.anda) return this.byt('loss');
    if (this.hopp === 2 && !this.dubbel) {
      // Den här fintar: klon studsar upp, och den andra kommer på en gång.
      this.dubbel = true;
      this.byt('siktar');
      this.bytet = (1 - this.bytet) as H2;
      this.klo = -this.klo as Sida;
      [this.mal.x, this.mal.z] = this.inom(this.v.hundar[this.bytet]);
      this.hand('hav:klolyft', this.p.x + this.klo * 2.6, 3.4, this.p.z + 1.6, undefined, this.klo);
      return;
    }
    this.byt('fast');
  }
  private fast() {
    this.ny = false;
    // Vakten börjar långt från armen som sitter fast.
    this.svep = -Math.PI / 2;
    this.vaktar();
    if (this.haller) {
      this.slappt = 0;
      this.byt('halls');
      this.hand('hav:hakar', this.mal.x, 0.6, this.mal.z, this.stor);
      this.bygg.framsteg();
    } else if (this.tid > this.fastTid) this.losgor();
  }
  private vaktar() {
    // För varje miss blir svepet kortare, och längre bort från armen som den lilla ska in under.
    this.vakt = this.klo * (Math.max(-0.95, K.mitt - K.mer.mitt * this.missar) + (K.vid / (1 + K.mer.vid * this.missar)) * Math.sin(this.svep));
  }
  /** Klon kom loss utan att den lilla hann fram. */
  private losgor() {
    this.missar++;
    this.hand('hav:kloloss', this.mal.x, 0.6, this.mal.z, undefined, this.klo);
    this.byt('loss');
  }
  private halls() {
    const { v } = this, liten = v.hundar[this.liten], fore = Math.cos(this.svep);
    this.svep += this.takt * DT;
    this.vaktar();
    // Den klapprar till varje gång den vänder.
    if (fore * Math.cos(this.svep) < 0) { const q = this.vaktklo; this.hand('hav:kloklapp', q.x, 0.8, q.z); }
    this.slappt = this.haller ? 0 : this.slappt + DT;
    if (this.slappt > K.slapper || this.tid > this.hallTid) {
      if (this.haller) this.putta(this.stor, this.klo, 1.4);
      return this.losgor();
    }
    const q = this.vaktklo, dx = liten.x - q.x, dz = liten.z - q.z;
    if (Math.hypot(dx, dz) > K.klo / (1 + K.mer.klo * this.missar) || this.over(liten) > 1.6 || this.knuff[this.liten] < K.vila) return;
    // Ut igen, samma väg som den kom.
    this.putta(this.liten, liten.x - this.p.x, liten.z - this.p.z + 0.6);
    this.missar++;
  }
  private loss() {
    if (this.tid > K.hem) this.nasta();
  }
  private ryck() {
    if (this.tid < K.ryck) return;
    if (this.hopp < 3) return this.nasta();
    this.byt('sugs');
    this.hand('hav:krabbsug', this.p.x, 1.6, this.p.z);
  }
  private sugs() {
    if (this.tid > K.sugs) this.bort();
  }
  private bort() {
    this.byt('borta');
    this.kroppar.forEach((k) => k.form.setEnabled(false));
    this.bygg.framsteg();
  }

  skall(h: HundLage) {
    if (this.fas !== 'halls' || h !== this.v.hundar[this.liten] || !this.vidMagen(h)) return;
    this.hopp++;
    // Nästan all lättnad är kvar till nästa gång.
    this.missar = Math.max(0, this.missar - 1);
    this.byt('ryck');
    this.hand('hav:krabbhopp', this.mage.x, 1, this.mage.z, this.liten, this.hopp - 1);
    this.bygg.framsteg();
    // Den hoppar till, och båda glider undan en bit.
    this.at = [[this.klo * 0.5, 1], [this.klo * 0.5, 1]];
    this.knuff[this.liten] = K.knuffTid * 0.35;
  }
  glider(): [object, string[]][] {
    return this.tid < 1.5 * DT ? [] : [[this, ['tid', 'vakt']], [this.mal, ['x', 'z']]];
  }
  grepp(): Handtag[] {
    // Svansen når runt handleden, som sitter närmare krabban än klons spets.
    return this.fas === 'fast' || this.fas === 'halls' ? [{ id: 'krabban', x: this.mal.x, z: this.mal.z, r: 0, y: this.golv(this.mal.x, this.mal.z), fart: [0, 0, 0] }] : [];
  }

  /** Datorns hund: undan för slaget, den stora tar tag när klon sitter fast, och den lilla smiter in när vakten är längst bort. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.aktiv) return null;
    const { p, v, mal } = this, h = v.hundar[i], stor = i === this.stor;
    const till = (x: number, z: number, nara = 0.25) => {
      const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz), k = d < nara ? 0 : Math.min(1, d / 0.6);
      (s.x = (dx / (d || 1)) * k), (s.z = (dz / (d || 1)) * k);
      return s;
    };
    const undan = Math.hypot(h.x - mal.x, h.z - mal.z);
    if ((this.fas === 'siktar' && this.tid > (ledare ? 0.35 : 0.55)) || this.fas === 'slar') {
      // Ut åt mitten eller utåt, dit det är närmast, men aldrig in i väggen.
      if (undan > K.traff + 0.7) return till(h.x, h.z);
      const sida = Math.sign(h.x - mal.x || (i ? 1 : -1)), x = mal.x + sida * (K.traff + 1);
      return till(Math.abs(x - p.x) > 4.4 ? mal.x - sida * (K.traff + 1) : x, h.z);
    }
    const vantar = (): Styrning => till(p.x + (stor ? 1 : -1) * 1.7, p.z + 5.4);
    if (this.fas === 'siktar' || this.fas === 'loss' || this.fas === 'ryck' || this.fas === 'sugs') return vantar();
    if (stor) {
      if (this.fas === 'halls' || undan < 1.9) return (s.hallerFormaga = true), till(h.x, h.z);
      return till(mal.x + (h.x - mal.x) * (1.4 / undan), mal.z + (h.z - mal.z) * (1.4 / undan));
    }
    // Den lilla: fram till armen, in under den när vakten är på väg bort, och sedan ett skall.
    if (this.fas === 'fast') return till(p.x + Math.sin(this.klo * K.in) * (K.svep + 1.5), p.z + Math.cos(this.klo * K.in) * (K.svep + 1.5));
    if (this.vidMagen(h)) return (s.formaga = Math.floor(v.stegNr / 24) % 2), till(this.mage.x, this.mage.z);
    const inne = Math.hypot(h.x - p.x, h.z - p.z) < K.svep - 0.2, borta = (this.vakt * this.klo < K.mitt - 0.1 || this.missar > 5) && Math.cos(this.svep) < 0.25;
    if (inne || (borta && this.knuff[i] > 0.8)) return till(this.mage.x, this.mage.z);
    return till(p.x + Math.sin(this.klo * K.in) * (K.svep + 1.5), p.z + Math.cos(this.klo * K.in) * (K.svep + 1.5));
  }
}
