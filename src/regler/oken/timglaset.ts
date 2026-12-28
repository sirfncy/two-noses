import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { Handling, HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.glas, G = 24;

/** Ett timglas runt som ett hjul, med en vägg på mitten. Den lilla är i den vänstra halvan och den stora i den högra. */
export interface Glasplan {
  z: number;
  y: number;
  r: number;
  /** Så högt ligger sanden från början, och avsatserna för varje våning. */
  start: number;
  vaningar: number[];
  /** Från och med den här våningen läcker glaset. */
  lacker: number;
  /** Där man står utanför för att hoppa in: den lilla till vänster och den stora till höger. */
  in: [P3, P3];
  /** Handtagen högst upp, och där de hälls ut. */
  handtag: [[x: number, y: number], [x: number, y: number]];
  ut: [P3, P3];
}
interface Inne { x: number; y: number; vx: number; vy: number; mark: boolean; /** Hur begravd den är, från 0 till 1, och sekunder tills den ploppar upp. */ sand: number; plopp: number; /** Vinkeln i hjulet, från botten. */ a: number; fran: [number, number] }

/**
 * Den stora håller luckan öppen med svansen, och sanden lyfter den lilla så länge hon springer. Hon hoppar av på en avsats och skäller på gonggongen,
 * och då rinner sanden på andra sidan en kort stund. Högst upp drar de samtidigt i var sitt handtag, och hela glaset snurrar med dem inuti.
 */
export class Timglaset {
  lage: 'ute' | 'klattrar' | 'vander' | 'haller' | 'klart' = 'ute';
  tid = 0;
  vaning = 0;
  /** Sandens höjd hos den lilla och hos den stora. */
  readonly niva: [number, number];
  /** Rinner sanden just nu? */
  readonly rinner: [boolean, boolean] = [false, false];
  /** Sekunder som gonggongens lucka är öppen till. */
  gong = 0;
  /** Vridningen när hela glaset snurrar, medurs i radianer, och farten. */
  vrid = 0;
  snurr = 0;
  /** Så långt åt sidan har glaset rullat när allt är klart. */
  rullat = 0;
  /** Vippar glaset till för att bara en drog i handtaget? */
  vipp = 0;
  readonly inne: [Inne | null, Inne | null] = [null, null];
  readonly ihop = new Ihop(INST.oken.samtidigt);
  readonly lugnet = new Lugnet();
  private vagg: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Glasplan, private skutt: Skuttare) {
    this.niva = [d.start, d.start];
    this.vagg = bygg.block({ x: 0, topp: d.y + d.r, z: d.z, b: d.r * 2 + 8, h: d.r * 2, d: 1.6, typ: 'osynlig' });
    if (bygg.lost('timglaset')) (this.lage = 'klart'), (this.tid = 9), (this.rullat = 40), this.vagg.form.setEnabled(false);
  }
  private sida(i: 0 | 1): 0 | 1 {
    return this.v.typer[i].formaga === 'skall' ? 0 : 1;
  }
  /** Halva bredden av glaset på den höjden. */
  halv(y: number, r = this.d.r) {
    return Math.sqrt(Math.max(0.5, r * r - (y - this.d.y) ** 2));
  }
  /** Avsatsen på en våning, längst ut på den lillas sida: från x till x. */
  avsats(n: number): [number, number] {
    const w = this.halv(this.d.vaningar[n]);
    return [-w + 0.1, -w + 2.5];
  }
  /** Ytan under en hund i glaset: sanden, eller en avsats som hon är ovanför. */
  private yta(sida: 0 | 1, x: number, y: number) {
    let hog = this.niva[sida];
    if (!sida) this.d.vaningar.forEach((t, n) => { const [a, b] = this.avsats(n); if (x > a - 0.2 && x < b + 0.15 && y > t - 0.12 && t > hog) hog = t; });
    return hog;
  }
  /** Är alla våningar klara? */
  get uppe() {
    return this.vaning >= this.d.vaningar.length;
  }
  get klart() {
    return this.lage === 'klart';
  }

  // ---------- In och ut ----------
  vid(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.in[this.sida(i)];
    return this.lage === 'ute' && !this.inne[i] && Math.abs(h.y - y) < 1 && Math.hypot(h.x - x, h.z - z) < 1.7;
  }
  hoppaIn(h: HundLage, i: 0 | 1) {
    const sida = this.sida(i), x = sida ? 2.6 : -2.6;
    this.skutt.ivag(h, i, [x, this.d.start, this.d.z], 0.5, 1.1, 0, () => {
      this.inne[i] = { x, y: this.d.start, vx: 0, vy: 0, mark: true, sand: 0, plopp: 0, a: 0, fran: [x, this.d.start] };
      Object.assign(h, { ombord: 'glas', paMarken: true });
      this.bygg.hand('oken:iglaset', h.x, h.y, h.z, i);
      if (!this.inne[i ? 0 : 1]) return;
      this.lage = 'klattrar';
      this.tid = 0;
      this.bygg.hand('oken:glasstangs', 0, this.d.start + 2, this.d.z);
      this.bygg.framsteg();
    });
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    return this.vid(h, i) ? { typ: 'egen', id: 'glas' } : null;
  }
  vidHandtag(h: HundLage, i: 0 | 1) {
    return this.lage === 'klattrar' && this.uppe && Math.abs(h.x - this.d.handtag[this.sida(i)][0]) < 1.5;
  }
  dra(h: HundLage, i: 0 | 1) {
    const q = this.inne[i]!;
    this.ihop.tryck(i);
    q.vy = 5;
    this.bygg.hand('oken:drar', h.x, h.y + 1.4, h.z, i);
    if (!this.ihop.bada) return void (this.vipp = this.sida(i) ? 1 : -1);
    stjarnsmall(this.v, this.bygg, this.ihop.sedan, 0, this.d.y, this.d.z);
    this.lage = 'vander';
    this.tid = 0;
    this.inne.forEach((p) => p && ((p.fran = [p.x, p.y]), (p.a = p.x > 0 ? 0.12 : -0.12)));
    this.bygg.hand('oken:vander', 0, this.d.y, this.d.z);
    this.bygg.framsteg();
  }
  skall(i: 0 | 1) {
    const q = this.inne[i];
    if (this.lage !== 'klattrar' || !q || this.sida(i) || this.uppe) return;
    const [a, b] = this.avsats(this.vaning), topp = this.d.vaningar[this.vaning];
    if (q.x < a - 0.3 || q.x > b + 0.6 || q.y < topp - 0.3) return;
    this.gong = N.gong * this.lugnet.marginal;
    this.bygg.hand('oken:gong', a + 1, topp + 1.8, this.d.z, i, this.vaning);
  }

  // ---------- Inne i glaset ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const q = this.inne[i];
    if (!q) return false;
    const sida = this.sida(i), fore: P3 = [h.x, h.y, h.z];
    this.bygg.knapp(i, s);
    if (this.lage === 'ute' && s.z > 0.5) {
      this.inne[i] = null;
      h.ombord = '';
      const [x, y, z] = this.d.in[sida];
      this.skutt.ivag(h, i, [x, y, z + 0.6], 0.45, 0.9);
      return true;
    }
    if (this.lage === 'vander' || this.lage === 'haller') this.iHjulet(q, h, s);
    else this.iSanden(q, h, i, sida, s);
    Object.assign(h, { vx: (h.x - fore[0]) / DT, vy: q.vy, vz: 0, z: this.d.z, paMarken: q.mark });
    return true;
  }
  private iSanden(q: Inne, h: HundLage, i: 0 | 1, sida: 0 | 1, s: Styrning) {
    const haller = sida === 1 && s.hallerFormaga && q.mark && Math.abs(q.x) < N.rep && !this.uppe && this.lage === 'klattrar';
    if (haller && !h.fast) this.bygg.hand('oken:lucka', 0.6, q.y + 1.4, this.d.z, i);
    h.fast = haller ? 'luckan' : '';
    if (q.plopp > 0) {
      // Begravd: bara nosen syns. Efter ett ögonblick skakar den sig fri.
      q.plopp -= DT;
      q.vx = 0;
      // Den far upp ur sanden från där den sitter, så sanden runt den rinner undan i luften.
      if (q.plopp <= 0) (q.vy = 6), (q.mark = false), this.bygg.hand('oken:plopp', q.x, q.y + 0.4, this.d.z, i);
    } else {
      q.vx += klam((haller ? 0 : s.x * 7) - q.vx, -44 * DT, 44 * DT);
      if (s.hopp > 0 && q.mark && !haller) (q.vy = Math.sqrt(2 * G * this.v.typer[i].hopphojd * 1.12)), (q.mark = false), h.antalHopp++;
    }
    const r = this.v.typer[i].kropp.radie, w = this.halv(q.y + 0.6) - r - 0.15;
    q.x = klam(q.x + q.vx * DT, sida ? 0.35 + r : -w, sida ? w : -0.35 - r);
    if (!q.mark || q.vy > 0) q.vy -= G * DT;
    q.y += q.vy * DT;
    const yta = this.yta(sida, q.x, q.y - q.vy * DT);
    q.mark = q.y <= yta + 0.001 || (q.mark && q.y - yta < 0.25 && q.vy <= 0);
    if (q.mark) (q.y = yta), (q.vy = 0);
    // Den som står still medan sanden rinner sjunker ner i den.
    const iSand = q.mark && yta === this.niva[sida], star = Math.abs(q.vx) < 2;
    if (q.plopp <= 0) {
      q.sand = klam(q.sand + (this.rinner[sida] && iSand && star ? DT / N.begravs : -DT / 0.35), 0, 1);
      if (q.sand >= 1) {
        q.plopp = 0.8;
        this.niva[sida] = Math.max(this.golv(sida), this.niva[sida] - 0.7);
        this.lugnet.miss();
        this.bygg.hand('oken:begravd', q.x, q.y, this.d.z, i);
      }
    }
    Object.assign(h, { x: q.x, y: q.y - q.sand * 0.62 });
    if (haller) vand(h, Math.PI / 2, 12);
    else if (Math.abs(q.vx) > 0.6) vand(h, q.vx > 0 ? Math.PI / 2 : -Math.PI / 2, 14);
    else vand(h, 0, 4);
  }
  /** Lägre än så här sjunker sanden aldrig. */
  private golv(sida: 0 | 1) {
    return this.vaning ? this.d.vaningar[this.vaning - 1] - (sida ? 0 : 0.5) : this.d.start;
  }
  private iHjulet(q: Inne, h: HundLage, s: Styrning) {
    const R = this.d.r - 0.14, van = this.inne[h === this.v.hundar[0] ? 1 : 0], isar = van ? q.a - van.a : 9, f = this.lage === 'haller' ? 1 : mjuk(klam(this.tid / 1.2, 0, 1));
    // Glaset snurrar medurs, så golvet far åt vänster. Den som springer åt höger håller sig kvar längst ner.
    q.a += (s.x * 1.1 - this.snurr * 0.34 - Math.sin(q.a) * 1.6) * DT;
    // De springer bredvid varandra, aldrig i varandra.
    if (Math.abs(isar) < 0.12) q.a += (isar < 0 || (!isar && h === this.v.hundar[0]) ? -1 : 1) * (0.12 - Math.abs(isar)) * 9 * DT;
    q.a = klam(q.a, -0.75, 0.75);
    const x = Math.sin(q.a) * R, y = this.d.y - Math.cos(q.a) * R;
    q.x = q.fran[0] + (x - q.fran[0]) * f;
    q.y = q.fran[1] + (y - q.fran[1]) * f * f;
    q.mark = f >= 1;
    q.vy = f < 1 ? -4 : 0;
    Object.assign(h, { x: q.x, y: q.y, fast: '', snurr: f < 1 ? f * Math.PI * 2 : 0 });
    vand(h, Math.PI / 2, 12);
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const { d, v } = this;
    this.tid += DT;
    this.ihop.steg();
    this.vipp *= 1 - 3 * DT;
    this.gong = Math.max(0, this.gong - DT);
    if (this.lage === 'klattrar') this.fyll();
    else if (this.lage === 'vander') {
      // Fortare när båda springer åt samma håll.
      const med = styr.reduce((a, s) => a + klam(s.x, 0, 1), 0) / 2, mal = this.tid < 0.4 ? 1 : N.snurr * (1 + med * 0.55);
      this.snurr += (mal - this.snurr) * Math.min(1, 2 * DT);
      this.vrid = Math.min(3 * Math.PI, this.vrid + this.snurr * DT);
      if (this.vrid >= 3 * Math.PI) {
        this.lage = 'haller';
        this.tid = 0;
        this.bygg.hand('oken:halls', 0, d.y - d.r, d.z);
      }
    } else if (this.lage === 'haller' && this.tid > 0.35) {
      this.lage = 'klart';
      this.tid = 0;
      this.vagg.form.setEnabled(false);
      v.hundar.forEach((h, i) => {
        this.inne[i] = null;
        this.skutt.ivag(h, i as 0 | 1, d.ut[this.sida(i as 0 | 1)], 0.8, 1.6, 1, () => this.bygg.hand('oken:uthalld', h.x, h.y, h.z, i));
      });
      this.bygg.framsteg();
    }
    if (this.klart) this.rullat = Math.min(40, this.rullat + Math.max(0, this.tid - 0.3) * 14 * DT);
  }
  private fyll() {
    const [liten, stor] = [this.v.med('skall'), this.v.med('klibb')] as [0 | 1, 0 | 1], a = this.inne[liten]!, b = this.inne[stor]!, n = this.vaning;
    this.rinner[0] = this.rinner[1] = false;
    if (this.uppe) return;
    const tak = this.d.vaningar[n];
    if (this.v.hundar[stor].fast === 'luckan') {
      this.rinner[0] = this.niva[0] < tak - 0.45;
      if (this.rinner[0]) this.niva[0] = Math.min(tak - 0.45, this.niva[0] + N.fyller * (Math.abs(a.vx) > 2 || !a.mark ? 1 : 0.3) * DT);
    } else if (n >= this.d.lacker) this.niva[0] = Math.max(this.golv(0), this.niva[0] - N.lacker * DT);
    if (this.gong > 0) {
      this.rinner[1] = true;
      this.niva[1] = Math.min(tak, this.niva[1] + N.fyller * 1.25 * (this.v.hundar[stor].fast || (Math.abs(b.vx) < 2 && b.mark) ? 0.15 : 1) * DT);
    }
    if (this.niva[1] < tak - 0.02) return;
    this.vaning++;
    this.gong = 0;
    this.rinner[1] = false;
    this.lugnet.traff();
    this.bygg.hand('oken:vaning', 0, tak, this.d.z, undefined, this.vaning);
    this.bygg.framsteg();
  }
  losta() {
    return this.klart ? ['timglaset'] : [];
  }

  // ---------- Datorns hund ----------
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const q = this.inne[i], van = this.inne[i ? 0 : 1], sida = this.sida(i);
    if (!q) return null;
    // Den väntar på vännen inne i glaset.
    if (this.lage === 'ute' || !van) return s;
    if (this.lage !== 'klattrar') return { ...s, x: 1 };
    const mot = (x: number, nara = 0.2) => (Math.abs(x - q.x) < nara ? 0 : klam((x - q.x) * 1.6, -1, 1));
    // Springer fram och tillbaka på sanden.
    const lunk = (a: number, b: number) => (this.v.stegNr % 72 < 36 ? mot(b, 0.4) || 0.4 : mot(a, 0.4) || -0.4);
    if (this.uppe) {
      const x = this.d.handtag[sida][0], dx = mot(x, 1.2);
      return { ...s, x: dx, formaga: +(!dx && this.tid > 0.5 && (ledare ? this.v.stegNr % 80 === 0 : this.ihop.svara(i))) };
    }
    const tak = this.d.vaningar[this.vaning];
    if (sida) {
      if (this.gong > 0) return { ...s, x: lunk(1.6, 4.4) };
      const uppe = van.y > tak - 0.2;
      return q.x < N.rep - 0.2 ? { ...s, hallerFormaga: !uppe } : { ...s, x: mot(1.5) };
    }
    const [a, b] = this.avsats(this.vaning), pa = q.y > tak - 0.2 && q.x < b + 0.2;
    if (pa) return { ...s, x: mot((a + b) / 2, 0.5), formaga: +(!this.gong && q.mark && (!van.sand || ledare) && this.v.stegNr % 60 === 0) };
    if (this.niva[0] > tak - 0.95) return { ...s, x: q.y > tak - 0.1 || q.x > b + 1.5 ? -1 : q.x < b + 0.5 && q.y < tak - 0.3 && q.mark ? 1 : -0.6, hopp: +(q.mark && q.x < b + 1.5 && q.x > b + 0.5) };
    return { ...s, x: lunk(b + 0.8, b + 3.4) };
  }
}
