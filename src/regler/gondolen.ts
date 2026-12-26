import { INST } from '../installningar';
import { klam, kurva, mjuk, vaglangd, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Den gamla linbanan över gapet. Den stora står på golvet och drar gondolen framåt i draglinan med svansen, ett tag i taget.
 * Den lilla står på taket och skäller loss isen från vajern innan hjulet når fram till den.
 * Tre steg: lugnt med en klump i taget, vindbyar som båda måste väga emot, och till sist går vajern av tråd för tråd.
 * Den brister precis när de är framme, och gondolen blir en kälke sista biten. Lutar sig båda inåt i svängen står den rakt och går fort. Ingen kan ramla ner.
 */
const DT = INST.steg, G = INST.fjall.gondol;
export interface Gondolplats {
  id: string;
  /** Golvets mitt där den hänger och väntar, och där vajern brister. */
  fran: P3;
  till: P3;
  /** Vajerns fästen på varje sida. */
  master: [P3, P3];
  /** Foten på pålen som draglinan är knuten i. */
  linpale: P3;
  /** Stolparna på andra sidan, en på var kant av backen. Mellan dem går vajern som håller i hjulet, så att ingen stolpe står framför hundarna där. */
  stolpar: [x: number, z: number][];
  /** Isen på vajern, i meter från starten. */
  klumpar: number[];
  /** Vindbyarna: var de börjar, och åt vilket håll det blåser. */
  byar: { at: number; sida: -1 | 1 }[];
  /** Där trådarna i vajern går av. */
  tradar: number[];
  /** Vägen ner för backen efter att vajern har brustit. */
  kana: P3[];
  /** Hur den står i drivan till sist, i radianer. */
  slut: { vrid: number; stig: number; lut: number };
  /** Där hundarna rullar ut: den lilla och den stora. */
  ut: [P3, P3];
  /** Så nära starten går det att hoppa i. */
  nara: number;
}
/** Måtten i gondolen, från golvets mitt: taket, vajern, radien och var hundarna står. */
export const GONDOLMATT = { tak: 2.02, lina: 3.75, r: 1.45, sida: 0.72, liten: [0, 2.02, 0.32] as P3, stor: [0, 0, -0.3] as P3 };
const M = GONDOLMATT;
export type Gondollage = 'vantar' | 'rullar' | 'drar' | 'faller' | 'aker' | 'tippar' | 'framme';
/** Gondolens ställning: golvets mitt, riktning, stigning och hur den lutar åt sidan. */
export interface Gondolpose { p: P3; vrid: number; stig: number; lut: number }

/** En punkt i gondolen, i världen. */
export function iGondolen({ p, vrid, stig, lut }: Gondolpose, [x, y, z]: P3): P3 {
  const cl = Math.cos(lut), sl = Math.sin(lut), x1 = x * cl - y * sl, y1 = x * sl + y * cl, cs = Math.cos(stig), ss = Math.sin(stig), y2 = y1 * cs - z * ss, z2 = y1 * ss + z * cs, cv = Math.cos(vrid), sv = Math.sin(vrid);
  return [p[0] + x1 * cv + z2 * sv, p[1] + y2, p[2] - x1 * sv + z2 * cv];
}

export class Gondolen {
  lage: Gondollage = 'vantar';
  tid = 0;
  /** Så långt den har kommit längs vajern, i meter. */
  gatt = 0;
  readonly langd: number;
  /** Hur mycket den svänger ut åt sidan, i radianer: plus åt höger. */
  lut = 0;
  private lutfart = 0;
  /** Hur mycket vajern sviktar. */
  svikt = 0;
  private sviktfart = 0;
  /** Vilka som är ombord. */
  readonly med: [boolean, boolean] = [false, false];
  /** Var i sidled hundarna står, från -1 till 1. */
  readonly sidor: [number, number] = [0, 0];
  /** Taget som den stora tar just nu, från 0 till 1, och om nästa redan är beställt. */
  tag = 0;
  private nasta = false;
  private paus = 0;
  /** Isen: hur många klumpar som är borta, och vilka. */
  readonly borta: boolean[];
  /** Sekunder kvar av rycket när hjulet slår i isen. */
  ryck = 0;
  stopp = 0;
  /** Vindbyn just nu: vilken, hur länge den har blåst och hur länge gondolen har hängt rakt. */
  by: { nr: number; tid: number; jamn: number; fran: number; klar: number } | null = null;
  private byar = 0;
  /** Så många trådar i vajern som har gått av. */
  trasiga = 0;
  /** Gondolens ställning nu och i förra steget. Bilden ritar rörelsen däremellan. */
  pose: Gondolpose;
  forr: Gondolpose;
  private kropp: Kroppen;
  private kanlangd: number;
  private fall = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Gondolplats, private skutt: Skuttare) {
    const { fran, till } = d;
    this.langd = Math.hypot(till[1] - fran[1], till[2] - fran[2]);
    this.kanlangd = vaglangd(d.kana);
    this.borta = d.klumpar.map(() => false);
    if (bygg.lost(d.id)) (this.lage = 'framme'), (this.tid = 99), (this.gatt = this.langd), (this.trasiga = d.tradar.length), this.borta.fill(true);
    this.pose = this.stallning();
    this.forr = this.pose;
    this.kropp = bygg.rund(d.kana.at(-1)![0], d.kana.at(-1)![1] + 1.7, d.kana.at(-1)![2], 1.5, 1.9, this.lage === 'framme');
  }
  private get liten() { return this.v.med('skall'); }
  private get stor() { return this.v.med('klibb'); }
  /** Punkten på vajern, så här många meter in. */
  punkt(g: number): P3 {
    const { fran, till } = this.d, f = g / this.langd;
    return [fran[0] + (till[0] - fran[0]) * f, fran[1] + (till[1] - fran[1]) * f + M.lina, fran[2] + (till[2] - fran[2]) * f];
  }
  iKorgen(i: 0 | 1) { return this.med[i]; }
  /** Vilket steg det är just nu: 1, 2 eller 3. */
  get steget() { return this.trasiga || this.byar >= this.d.byar.length && !this.by && this.gatt > (this.d.tradar[0] ?? 99) - 0.8 ? 3 : this.byar || this.by ? 2 : 1; }

  // ---------- Hundarna hoppar i ----------
  /** Går det att kasta sig i härifrån? */
  natt(h: HundLage, langre = 0) {
    const { fran, nara } = this.d;
    return h.y > fran[1] - 1 && h.y < fran[1] + 2.9 && h.z < fran[2] + nara + langre && Math.abs(h.x - fran[0]) < 3.7;
  }
  /** Den stora kastar sig in genom öppningen och den lilla upp på taket. Ett tryck räcker en bit ifrån, och den som bara springer tar språnget precis vid kanten. */
  borda(h: HundLage, i: 0 | 1, s: Styrning, slapper: boolean): boolean {
    if (!slapper || this.med[i] || this.lage !== 'vantar' || h.ombord || h.bubbla || this.skutt.nu[i]) return false;
    if (!this.natt(h, s.hopp > 0 || s.formaga > 0 || !h.paMarken ? 0 : -G.kant)) return false;
    const stor = i === this.stor, till = iGondolen(this.pose, stor ? [0, 0, 0.1] : [0.1, M.tak, 0.3]);
    this.skutt.ivag(h, i, till, stor ? 0.5 : 0.56, stor ? 0.85 : 1.15, 0, () => {
      this.med[i] = true;
      Object.assign(h, { ombord: 'gondol', paMarken: false, fast: '' });
      // Den stora är tung, så då gungar det.
      this.sviktfart -= stor ? 1.5 : 0.35;
      this.lutfart += stor ? 0.5 : 0.12;
      this.bygg.hand('fjall:ombord', h.x, h.y, h.z, i, stor ? 1 : 0);
      if (this.med.every(Boolean)) this.till('rullar'), this.bygg.hand('fjall:lossar', ...this.punkt(0));
    });
    return true;
  }
  private till(lage: Gondollage) {
    this.lage = lage;
    this.tid = 0;
  }

  // ---------- Så flyttas hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'gondol') return false;
    const stor = i === this.stor, drar = this.lage === 'drar';
    // Den storas tag i linan är inte förmågan på marken, så den ger ingen våg.
    this.bygg.knapp(i, drar && !stor ? s : { ...s, formaga: 0 });
    if (s.hopp > 0) h.antalHopp++;
    // Spaken flyttar dem åt sidan. Släpper man den går de in till mitten igen.
    const mal = (drar || this.lage === 'aker') && Math.abs(s.x) > 0.3 ? Math.sign(s.x) : 0;
    this.sidor[i] += klam(mal - this.sidor[i], -G.sidled * DT, G.sidled * DT);
    // Den stora drar baklänges, med svansen framåt runt linan. I backen tittar båda framåt.
    const linan = stor && (drar || (this.lage === 'rullar' && this.tid > 0.7));
    if (stor && drar) this.dra(h, s);
    const [x, y, z] = iGondolen(this.pose, this.plats(i));
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: linan ? 'draglinan' : '' });
    vand(h, (linan ? 0 : Math.PI) + this.pose.vrid, 7);
    if (this.lage === 'framme' || (this.lage === 'tippar' && this.tid > 0.45)) this.ut(h, i);
    return true;
  }
  /** Platsen i gondolen. I varje tag går den stora ett steg bakåt med linan. */
  private plats(i: 0 | 1): P3 {
    const stor = i === this.stor, [x, y, z] = stor ? M.stor : M.liten, t = this.tag;
    return [x + this.sidor[i] * M.sida, y, z + (stor ? (t < 0.75 ? mjuk(t / 0.75) : 1 - mjuk((t - 0.75) / 0.25)) * 0.42 : 0)];
  }
  private ut(h: HundLage, i: 0 | 1) {
    const till = this.d.ut[i === this.stor ? 1 : 0];
    h.ombord = '';
    this.skutt.ivag(h, i, till, i === this.stor ? 0.62 : 0.72, 0.7, 1, () => this.bygg.hand('fjall:snohund', h.x, h.y, h.z, i));
  }
  private dra(h: HundLage, s: Styrning) {
    if (s.formaga > 0) this.nasta = true;
    if (this.tag || this.ryck > 0 || this.paus > 0 || !(this.nasta || s.hallerFormaga)) return;
    // Den som bara håller inne knappen tar också nya tag, men inte lika tätt.
    this.paus = this.nasta ? 0 : G.vila;
    this.nasta = false;
    this.tag = 1e-3;
    this.bygg.hand('fjall:tag', h.x, h.y + 0.6, h.z, this.stor, this.hanger() ? 1 : 0);
  }
  /** Hänger den så snett att hjulet kärvar? */
  hanger() { return Math.abs(this.lut) > G.karvar; }

  /** Ett skall från taket skrämmer loss isen, om den är nära nog. */
  skall(i: 0 | 1) {
    if (this.lage !== 'drar') return;
    const n = this.klumpen(), bort = n < 0 ? 99 : this.d.klumpar[n] - this.gatt;
    if (bort > G.skall) return void (n >= 0 && this.bygg.hand('fjall:klirrar', ...this.punkt(this.d.klumpar[n]), i, n));
    this.borta[n] = true;
    this.bygg.hand('fjall:isen', ...this.punkt(this.d.klumpar[n]), i, n);
    this.bygg.framsteg();
  }
  /** Den närmaste klumpen som sitter kvar framför hjulet, eller -1. */
  klumpen() { return this.borta.findIndex((b, n) => !b && this.d.klumpar[n] > this.gatt - 0.2); }

  // ---------- Gondolen ----------
  steg() {
    this.forr = this.pose;
    this.tid += DT;
    if (this.lage === 'framme') return;
    if (this.lage === 'rullar') this.rulla();
    else if (this.lage === 'drar') this.arbeta();
    else if (this.lage === 'faller') this.falla();
    else if (this.lage === 'aker') this.aka();
    else if (this.lage === 'tippar' && this.tid > 1.2) this.framme();
    this.gunga();
    this.pose = this.stallning();
  }
  /** Farten från språnget tar den en bit ut, medan björnen bromsar in vid kanten. */
  private rulla() {
    const f = klam((this.tid - 0.15) / G.rullar, 0, 1);
    this.gatt = G.ut * (1 - (1 - f) ** 2);
    if (this.tid > G.rullar + 0.35) this.till('drar'), this.bygg.framsteg();
  }
  private arbeta() {
    const { d } = this;
    this.paus = Math.max(0, this.paus - DT);
    this.byn();
    if (this.ryck > 0) {
      // Isen stoppade hjulet: en bit tillbaka, aldrig mer.
      this.ryck = Math.max(0, this.ryck - DT);
      this.gatt = Math.max(0, this.gatt - (G.slinter / G.ryck) * DT);
      this.tag = 0;
      return;
    }
    if (this.hanger() && this.by) this.gatt = Math.max(this.by.fran - G.slinter, this.gatt - G.glid * DT);
    if (this.tag) {
      const fore = this.tag;
      this.tag = Math.min(1, this.tag + DT / G.tag);
      const f = (t: number) => mjuk(klam(t / 0.75, 0, 1));
      if (!this.hanger()) this.gatt += G.steg * (f(this.tag) - f(fore));
      if (this.tag >= 1) this.tag = 0;
    }
    const n = this.klumpen();
    if (n >= 0 && this.gatt > d.klumpar[n] - G.hjul) {
      this.gatt = d.klumpar[n] - G.hjul;
      this.ryck = G.ryck;
      this.stopp++;
      this.nasta = false;
      this.lutfart += this.stopp % 2 ? 0.7 : -0.7;
      this.bygg.hand('fjall:hjulet', ...this.punkt(d.klumpar[n]), this.stor, n);
    }
    // Tråd för tråd.
    while (this.trasiga < d.tradar.length && this.gatt >= d.tradar[this.trasiga]) {
      this.trasiga++;
      this.sviktfart -= 1.1;
      this.bygg.hand('fjall:trad', ...d.master[1], undefined, this.trasiga);
    }
    if (this.gatt < this.langd) return;
    this.till('faller');
    this.tag = this.lut = 0;
    this.by = null;
    this.bygg.hand('fjall:brister', ...this.punkt(this.langd));
    this.bygg.framsteg();
  }
  /** En vindby från sidan. Väger båda emot på rätt sida hänger gondolen rakt, och då mojnar det snart. */
  private byn() {
    const { byar } = this.d;
    if (!this.by) {
      if (this.byar >= byar.length || this.gatt < byar[this.byar].at) return;
      this.by = { nr: this.byar++, tid: 0, jamn: 0, fran: this.gatt, klar: 0 };
      this.bygg.hand('fjall:byn', ...this.punkt(this.gatt), undefined, byar[this.by.nr].sida > 0 ? 1 : 0);
      return;
    }
    const q = this.by;
    q.tid += DT;
    if (q.klar) return void ((q.klar += DT) > G.by.efter && (this.by = null));
    if (q.tid > G.by.varsel + 0.5 && !this.hanger()) q.jamn += DT;
    if (q.jamn < G.by.jamn && q.tid < G.by.varsel + G.by.langst) return;
    q.klar = DT;
    this.bygg.hand('fjall:lugnar', ...this.punkt(this.gatt));
    this.bygg.framsteg();
  }
  /** Så hårt det blåser åt höger just nu, från -1 till 1. */
  vind() {
    const q = this.by;
    if (!q) return 0;
    return this.d.byar[q.nr].sida * mjuk(klam((q.tid - G.by.varsel) / 0.45, 0, 1)) * (q.klar ? 1 - mjuk(klam(q.klar / G.by.efter, 0, 1)) : 1);
  }
  /** Hur hundarnas tyngd fördelar sig: den stora väger dubbelt så mycket som den lilla. */
  private vikt() { return (this.sidor[this.stor] * 2 + this.sidor[this.liten]) / 3; }
  private gunga() {
    const vind = this.vind(), mal = this.lage === 'drar' ? G.lut * (vind + this.vikt() * (0.25 + 0.75 * Math.abs(vind))) : this.lage === 'aker' ? this.kast() : 0;
    this.lutfart += ((mal - this.lut) * 26 - this.lutfart * 5.2) * DT;
    this.lut += this.lutfart * DT;
    this.sviktfart += (-this.svikt * 130 - this.sviktfart * 7) * DT;
    this.svikt += this.sviktfart * DT;
    if (this.lage === 'faller' || this.lage === 'tippar') this.lut *= 1 - 8 * DT;
  }
  /** Svängen i backen går åt vänster och slänger gondolen åt höger, tills hundarnas tyngd väger emot. */
  private kast() {
    return G.lut * Math.sin(Math.PI * klam(this.akt / this.kanlangd, 0, 1)) * klam(1 + this.vikt(), 0, 1.3);
  }
  private stallning(): Gondolpose {
    const { d } = this, [x, y, z] = this.punkt(Math.min(this.gatt, this.langd));
    if (this.lage === 'aker' || this.lage === 'tippar' || this.lage === 'framme') return this.iBacken();
    // Vajern sviktar mest mitt i spannet.
    const ner = this.svikt - 0.34 * Math.sin((Math.PI * this.gatt) / this.langd), fall = this.lage === 'faller' ? klam(this.fall, 0, d.till[1] - d.kana[0][1]) : 0;
    return { p: [x + Math.sin(this.lut) * M.lina, y + ner - Math.cos(this.lut) * M.lina - fall, z], vrid: 0, stig: 0, lut: this.lut };
  }
  private falla() {
    const hojd = this.d.till[1] - this.d.kana[0][1], fore = this.fall;
    this.fall = Math.min(hojd, 11 * this.tid * this.tid);
    if (fore < hojd && this.fall >= hojd) this.bygg.hand('fjall:dunsar', ...this.d.kana[0]);
    if (this.tid > 0.62) this.till('aker'), (this.gatt = this.langd), (this.farten = 1.4), (this.akt = 0);
  }
  /** Farten och hur långt den har åkt i backen. */
  farten = 0;
  akt = 0;
  private aka() {
    // På sned skrapar den i snön.
    this.farten = Math.min(G.kana * (1 - 0.4 * klam(this.lut / G.lut, 0, 1)), this.farten + 7.5 * DT);
    const kvar = this.kanlangd - this.akt;
    this.akt += Math.min(this.farten, Math.max(1.4, kvar * 4.5)) * DT;
    if (kvar > 0.12) return;
    this.till('tippar');
    this.bygg.hand('fjall:tippar', ...this.d.kana.at(-1)!);
    this.bygg.framsteg();
  }
  private iBacken(): Gondolpose {
    const { kana, slut } = this.d, f = this.lage === 'aker' ? klam(this.akt / this.kanlangd, 0, 1) : 1, a = kurva(kana, Math.max(0, f - 0.05)), b = kurva(kana, Math.min(1, f + 0.05)), p = kurva(kana, f), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    // Först ligger den plant på krönet. Till sist kör den nosen i drivan och blir stående på sned.
    const in_ = mjuk(klam(f * 5, 0, 1)), vrid = Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * in_, stig = Math.atan2(b[1] - a[1], l) * in_, n = this.lage === 'aker' ? 0 : this.lage === 'framme' ? 1 : mjuk(klam(this.tid / 0.55, 0, 1));
    p[1] += Math.abs(Math.sin(this.lut)) * M.r * 0.75 * (1 - n); // på sned vilar den på kanten
    return { p, vrid: vrid + (slut.vrid - vrid) * n, stig: stig + (slut.stig - stig) * n, lut: this.lut * (1 - n) + slut.lut * n };
  }
  private framme() {
    this.till('framme');
    this.kropp.form.setEnabled(true);
  }

  // ---------- Datorns hund ----------
  /** Åt vilket håll båda ska väga emot just nu: -1, 1 eller 0 när det varken blåser eller svänger. */
  motvikt() {
    const q = this.by;
    if (this.lage === 'aker') return this.akt < this.kanlangd * 0.8 ? -1 : 0;
    return q && !q.klar && q.tid > 0.3 ? -this.d.byar[q.nr].sida : 0;
  }
  kompis(i: 0 | 1, s: Styrning, vila: () => boolean): Styrning | null {
    if (this.v.hundar[i].ombord !== 'gondol') return null;
    const still = { ...s, x: this.motvikt(), z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    if (this.lage !== 'drar') return still;
    const n = this.klumpen(), bort = n < 0 ? 99 : this.d.klumpar[n] - this.gatt;
    if (i !== this.stor) return bort < G.skall - 0.35 && vila() ? { ...still, formaga: 1 } : still;
    // Den stora väntar tills vännen har fått bort isen, och tills gondolen hänger rakt.
    return { ...still, formaga: !this.tag && !this.nasta && !this.ryck && !this.hanger() && bort > G.steg + G.hjul + 0.1 ? 1 : 0 };
  }
  losta() {
    return this.lage === 'framme' || this.lage === 'tippar' ? [this.d.id] : [];
  }
  /** Stupet på var sida om gondolen, så att datorns hund inte letar sig fram längs kanten. */
  vagg(x: number, z: number) {
    const { fran } = this.d;
    return this.lage === 'vantar' && z < fran[2] + 2.2 && z > fran[2] - 4 && Math.abs(x - fran[0]) > 2.6;
  }
  runt(): [number, number, number][] {
    const [x, , z] = this.d.kana.at(-1)!;
    return this.lage === 'framme' ? [[x, z, 1.6]] : [];
  }
}
