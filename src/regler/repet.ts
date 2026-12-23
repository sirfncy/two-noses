import { INST } from '../installningar';
import type { Yta } from './bana';
import { inom, klam, langs, mjuk, vaglangd, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, R = INST.fjall.rep;
/**
 * En plats där det röda repet används. Den stora håller fast i stolpen med svansen och är ankare. Repet löper över kroken, och den lilla hänger i andra änden.
 * Samma stolpe kan göra flera saker. Var den lilla står avgör vilken.
 */
export interface Repplats {
  id: string;
  stolpe: P3;
  krok: P3;
  /**
   * Den lilla tar ett språng från `fran` till `ut`, en bit utanför kanten, där repet fångar den. Den svingar i sidled och kliver av vid `till`.
   * nog är hur långt ut den måste svinga, i radianer. drar är hur mycket ankaret drar in repet på vägen upp, i meter, så att den kommer över kanten. Minus är att släppa efter.
   */
  sving?: { fran: P3; ut: P3; till: P3; nog: number; drar: number };
  /** Den lilla är motvikt: när den springer från x0 till x1 på `yta` lyfts den stora längs `vag` och kliver av vid `till`. */
  hiss?: { yta: Yta; x0: number; x1: number; vag: P3[]; till: P3 };
  /** Den lilla står på `yta`, inte högre upp än `hogst`, och rycks upp till `till` som en kork. Repet drar den mot kroken, så den går genom `runt` på vägen och aldrig genom isen. */
  ryck?: { ytor: { yta: Yta; hogst: number; runt: P3[] }[]; till: P3 };
}
/** Det röda repet mellan hundarna. Det är ett redskap: det hänger löst tills ankaret håller fast, och då gör det det som går just där. */
export class Repet {
  /** Platsen där ankaret håller fast just nu. */
  nu: Repplats | null = null;
  /** Vad repet gör. `redo` är spänt och väntar på att den lilla springer ut eller drar. */
  gor: 'vila' | 'redo' | 'sving' | 'hiss' | 'ryck' = 'vila';
  /** Hur spänt det är, från 0 till 1. */
  spant = 0;
  /** Svingen: vinkeln från lodlinjen, plus åt det håll man ska, och farten. langd är repets längd ner till tassarna. */
  vinkel = 0;
  fart = 0;
  langd = 1;
  /** Så långt upp den stora har lyfts, från 0 till 1. */
  hissad = 0;
  private vantat = 0;
  private dit = 1;
  private spak: readonly [Styrning, Styrning] | null = null;
  private fran: P3 = [0, 0, 0];
  /** Höjden där någon tappade taget, tills den har landat i den mjuka snön. */
  readonly faller: (number | null)[] = [null, null];

  constructor(private v: Varld, private bygg: Byggare, readonly platser: Repplats[], private skutt: Skuttare) {}

  /** Stolparna som den stora når härifrån. De på en annan höjd räknas inte. */
  grepp() {
    const h = this.v.hundar[this.v.med('klibb')];
    return this.platser.filter((p) => this.gor === 'hiss' ? p === this.nu : Math.abs(h.y - p.stolpe[1]) < 1.2).map((p) => ({ id: p.id, x: p.stolpe[0], z: p.stolpe[2], r: -1.4 }));
  }
  /** Vad repet gör för den som står här, om ankaret håller i `p`. */
  mojligt(p: Repplats, h: HundLage): 'sving' | 'hiss' | 'ryck' | null {
    if (p.hiss && inom(p.hiss.yta, h, 0.4) && h.y > 1.5 && h.y < p.hiss.till[1] - 2) return 'hiss';
    if (p.ryck?.ytor.some((q) => inom(q.yta, h) && h.y < q.hogst)) return 'ryck';
    const s = p.sving, d = s ? Math.sign(s.till[0] - s.fran[0]) : 1;
    return s && Math.abs(h.y - s.fran[1]) < 0.7 && Math.abs(h.z - s.fran[2]) < 2.6 && (h.x - s.fran[0]) * d > -3 && (h.x - s.fran[0]) * d < 0.6 ? 'sving' : null;
  }
  /** Var den som hänger är vid en vinkel. */
  private punkt(p: Repplats, a: number): P3 {
    const { ut, nog, drar } = p.sving!, l = this.langd - drar * mjuk(klam(a / nog, 0, 1));
    return [p.krok[0] + Math.sin(a) * l * this.dit, p.krok[1] - Math.cos(a) * l, ut[2]];
  }

  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (i === this.v.med('klibb')) return this.gor === 'hiss' && this.hissas(h, i, s);
    if (this.gor === 'sving') return this.svinga(h, i, s);
    if (this.gor !== 'redo' || this.spant < 0.6 || !h.paMarken || !this.nu || this.mojligt(this.nu, h) !== 'sving') return false;
    const { fran, ut, till } = this.nu.sving!, d = Math.sign(till[0] - fran[0]);
    if (s.x * d < 0.35) return false;
    // Ut över kanten. Där är repet spänt, så hunden hamnar på cirkeln runt kroken.
    this.dit = d;
    const dx = (ut[0] - this.nu.krok[0]) * d, dy = this.nu.krok[1] - ut[1];
    this.langd = Math.hypot(dx, dy);
    this.vinkel = Math.atan2(dx, dy);
    this.fart = R.ut;
    this.gor = 'sving';
    h.ombord = 'repet';
    this.bygg.hand('fjall:sving', h.x, h.y, h.z, i);
    this.skutt.ivag(h, i, ut, 0.1 + Math.hypot(ut[0] - h.x, ut[2] - h.z) / 8.5, 0.35, 0, () => Object.assign(h, { ombord: 'repet', paMarken: false }));
    return true;
  }

  private svinga(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const p = this.nu, van = this.v.hundar[i ? 0 : 1];
    if (!p?.sving || van.fast !== p.id) {
      // Ankaret släppte. Hunden flyger vidare med den fart den har, och landar mjukt i snön.
      const f = this.fart * this.langd;
      Object.assign(h, { ombord: '', vx: Math.cos(this.vinkel) * f * this.dit, vy: Math.sin(this.vinkel) * f, vz: 0 });
      this.gor = 'vila';
      this.faller[i] = h.y;
      this.bygg.hand('fjall:slapp', h.x, h.y, h.z, i);
      return false;
    }
    this.bygg.knapp(i, s);
    const W = R.tyngd / this.langd, hall = Math.sign(this.fart) || 1, vill = s.x * this.dit * hall, van2 = (this.spak?.[i ? 0 : 1].x ?? 0) * this.dit * hall;
    // Spaken hjälper bara till åt det håll man redan svingar. Då går det aldrig att bromsa sig fast.
    const driv = hall * W * (Math.max(0, vill) * R.driv * 0.2 + Math.max(0, van2) * R.hjalp * 0.2), fore = this.fart;
    this.fart += (-W * Math.sin(this.vinkel) + driv - R.trog * this.fart) * DT;
    this.vinkel = klam(this.vinkel + this.fart * DT, -1.15, 1.15);
    const [x, y, z] = this.punkt(p, this.vinkel);
    Object.assign(h, { x, y, z, vx: (x - h.x) / DT, vy: (y - h.y) / DT, vz: 0, paMarken: false });
    vand(h, this.dit * hall > 0 ? Math.PI * 0.62 : -Math.PI * 0.62, 7);
    // Vid varje vändning viner det till, åt ena eller andra hållet.
    if (fore * this.fart < 0) this.bygg.hand('fjall:vander', h.x, h.y, h.z, i);
    if (this.fart > 0 && this.vinkel >= p.sving.nog) {
      this.slut(h);
      this.skutt.ivag(h, i, p.sving.till, R.landa, klam(p.sving.till[1] - h.y + 0.5, 0.25, 0.7), 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
      this.bygg.framsteg();
    } else if (this.fart < 0 && s.x * this.dit < -0.35 && this.vinkel < Math.atan2((p.sving.ut[0] - p.krok[0]) * this.dit, p.krok[1] - p.sving.ut[1]) * 0.86) {
      // Tillbaka till kanten den kom ifrån, för den som vill det.
      this.slut(h);
      this.skutt.ivag(h, i, [p.sving.fran[0] - this.dit * 0.8, p.sving.fran[1], p.sving.fran[2]], R.landa, 0.8);
    }
    return true;
  }
  private slut(h: HundLage) {
    this.gor = 'vila';
    this.spant = 0;
    h.ombord = '';
  }

  /** Den stora hänger i svansen och lyfts medan vännen springer nerför på andra sidan. */
  private hissas(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const p = this.nu!;
    h.ombord = 'repet';
    this.bygg.knapp(i, s);
    if (!h.hallerFormaga) {
      this.slappHiss(h, i);
      return false;
    }
    const [x, y, z] = langs([this.fran, ...p.hiss!.vag], mjukstart(this.hissad)), ner = this.hissad < 0.22;
    h.vx = (x - h.x) / DT;
    h.vy = (y - h.y) / DT;
    h.vz = (z - h.z) / DT;
    Object.assign(h, { x, y, z, paMarken: false, fast: p.id });
    // Först släpas den baklänges över snön, sedan snurrar den sakta i luften.
    if (ner) vand(h, Math.atan2(this.fran[0] - p.krok[0], this.fran[2] - p.krok[2]), 8);
    else h.vinkel += Math.min(3.4, 1.4 + Math.abs(h.vy) * 0.6) * DT;
    if (this.hissad < 0.985) return true;
    this.slut(h);
    this.hissad = 0;
    this.skutt.ivag(h, i, p.hiss!.till, 0.5, 0.8, 0, () => this.bygg.hand('fjall:uppe', h.x, h.y, h.z, i));
    this.bygg.framsteg();
    return true;
  }
  private slappHiss(h: HundLage, i: 0 | 1) {
    Object.assign(h, { ombord: '', fast: '', vx: 0, vz: 0 });
    this.bygg.slapp(i);
    this.gor = 'vila';
    this.hissad = this.spant = 0;
    this.faller[i] = h.y;
    this.bygg.hand('fjall:slapp', h.x, h.y, h.z, i);
  }

  /** Datorns hund i repet: den svingar med i takt, och den som håller fast släpper inte. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    const h = this.v.hundar[i];
    if (i === this.v.med('klibb')) return this.gor === 'hiss' || (this.gor === 'sving' && h.fast) ? { ...s, x: this.gor === 'sving' ? Math.sign(this.fart) * this.dit : 0, hallerFormaga: true } : null;
    return this.gor === 'sving' ? { ...s, x: Math.sign(this.fart) * this.dit } : h.ombord === 'repet' ? s : null;
  }

  /** Efter att båda har rört sig: spänn repet, känn efter vad det kan göra och dra. */
  steg(styr: readonly [Styrning, Styrning]) {
    this.spak = styr;
    this.v.hundar.forEach((h, i) => {
      const fran = this.faller[i];
      if (fran === null || !(h.paMarken || h.ombord)) return;
      this.faller[i] = null;
      if (h.paMarken && fran - h.y > 0.9) this.bygg.hand('fjall:mjukt', h.x, h.y, h.z, i);
    });
    const liten = this.v.med('skall'), stor = (1 - liten) as 0 | 1, jag = this.v.hundar[liten], ankare = this.v.hundar[stor];
    if (this.gor === 'sving') return void (this.spant = 1);
    const p = this.platser.find((q) => q.id === ankare.fast) ?? null;
    if (p !== this.nu && this.gor !== 'hiss') (this.nu = p), (this.vantat = 0);
    if (!p) {
      this.gor = 'vila';
      this.spant = Math.max(0, this.spant - 3 * DT);
      return;
    }
    const kan = this.skutt.nu[liten] || jag.ombord ? null : this.mojligt(p, jag);
    if (this.gor === 'hiss' || (kan === 'hiss' && jag.paMarken && this.spant > 0.8)) return this.motvikt(p, jag, liten, ankare);
    if (kan && this.gor === 'vila') this.bygg.hand('fjall:spant', ...p.krok, stor);
    this.gor = kan ? (kan === 'ryck' ? 'ryck' : 'redo') : 'vila';
    this.spant = klam(this.spant + (kan ? 1 : -1) * R.spann * DT, 0, 1);
    this.vantat = kan === 'ryck' && jag.paMarken ? this.vantat + DT : 0;
    if (this.vantat < R.dra) return;
    // Som en kork ur en flaska.
    this.vantat = 0;
    this.gor = 'vila';
    jag.ombord = 'repet';
    this.bygg.hand('fjall:ryck', jag.x, jag.y, jag.z, liten);
    const { ytor, till } = p.ryck!, { runt } = ytor.find((q) => inom(q.yta, jag) && jag.y < q.hogst)!;
    this.skutt.ivag(jag, liten, till, vaglangd([[jag.x, jag.y, jag.z], ...runt, till]) / R.ryck, 0, 1, () => this.bygg.hand('fjall:landar', ...till, liten), runt);
    this.bygg.framsteg();
  }
  private motvikt(p: Repplats, jag: HundLage, liten: 0 | 1, ankare: HundLage) {
    const { yta, x0, x1 } = p.hiss!, pa = inom(yta, jag, 0.6) && jag.y > 1.5 && !this.skutt.nu[liten], hall = Math.sign(x1 - x0);
    const mal = pa ? klam((jag.x - x0) / (x1 - x0), 0, 1) : 0;
    if (this.gor !== 'hiss') {
      if (mal < 0.04) return void (this.gor = 'redo');
      this.gor = 'hiss';
      this.fran = [ankare.x, ankare.y, ankare.z];
      this.hissad = 0;
      this.bygg.hand('fjall:hissar', ankare.x, ankare.y, ankare.z, 1 - liten);
    }
    this.spant = 1;
    this.hissad = klam(this.hissad + klam(mal - this.hissad, -0.9 * DT, R.hiss * DT), 0, 1);
    // Vännen väger. Den lilla får kämpa på, och står den still glider den sakta bakåt.
    if (pa && jag.paMarken && mal > 0.02) this.bygg.skjuts(liten, -hall * (Math.abs(jag.vx) > 1 ? R.tungt : R.tungt * 0.4), 0);
    if (this.hissad > 0 || mal > 0.04) return;
    // Hela vägen tillbaka: då står den stora på marken igen.
    this.gor = 'redo';
    ankare.ombord = '';
  }
}
/** Släpas långsamt i början och sedan i jämn fart. */
const mjukstart = (f: number) => f * (0.72 + 0.28 * f);
