import { INST } from '../../installningar';
import { klam, kurva, mjuk, vaglangd, vand, type P3, type Skuttare } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { ga, Lugnet } from '../samspel';

const DT = INST.steg, N = INST.oken.orm;

/** blå: den lilla skäller. gul: den stora drar i strängen. bada: båda på en gång. */
export type Ton = 'bla' | 'gul' | 'bada';
/** Den sömniga ormen i korgen. När de har spelat hela visan för den är den trappan upp till templet. */
export interface Ormplan {
  korg: [x: number, z: number, r: number, h: number];
  /** Där den lilla skäller i snäckan, och där den stora står med svansen om strängen. */
  liten: [x: number, z: number];
  stor: [x: number, z: number];
  strang: [x: number, z: number];
  verser: Ton[][];
  /** Vägen uppför ormen: från svansen på marken, ett och ett halvt varv runt och fram till hyllan. */
  vag: P3[];
  /** Där man landar uppe på hyllan. */
  av: P3;
}

export class Ormen {
  /** sover: väntar på att båda ska stå på sina platser. spelar: visan går. svarar: ormen svarar och reser sig. gaspar: någon missade. uppe: den är en trappa. */
  lage: 'sover' | 'spelar' | 'svarar' | 'gaspar' | 'uppe' = 'sover';
  /** Sekunder i läget. När visan går är 0 den första tonen, och före det räknas den in. */
  tid = 0;
  vers = 0;
  /** Tonen som skalbaggen är på väg till, och vad som redan har klingat på varje ton: 1 den lilla, 2 den stora. */
  ton = 0;
  klang: number[] = [];
  /** Hur högt den har rest sig, från 0 i korgen till 1 som färdig trappa. Den glider dit mjukt. */
  rest = 0;
  readonly lugnet = new Lugnet();
  private redo = 0;
  private hollNyss = false;
  private tryck = 0;
  readonly langd: number;
  /** Hur långt upp på ormen var och en är, från 0 till 1, och farten. */
  readonly pa: ({ f: number; fart: number; y: number; vy: number; fran: P3; kvar: number } | null)[] = [null, null];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Ormplan, private skutt: Skuttare) {
    const [x, z, r, h] = d.korg;
    bygg.rund(x, h, z, r, h, true);
    // Instrumentet med strängen, och snäckan som den lilla skäller i.
    bygg.rund(d.strang[0], 2.6, d.strang[1], 0.74, 2.6, true);
    bygg.rund(d.liten[0], 1.9, d.liten[1] - 1.78, 0.62, 1.9, true);
    this.langd = vaglangd(d.vag, 120);
    if (bygg.lost('ormen')) (this.lage = 'uppe'), (this.vers = d.verser.length), (this.rest = 1), (this.tid = 9);
    this.klang = this.toner.map(() => 0);
  }
  get toner(): Ton[] {
    return this.d.verser[Math.min(this.vers, this.d.verser.length - 1)];
  }
  /** Sekunder mellan tonerna i den här versen. */
  get takt() {
    return N.takt[Math.min(this.vers, N.takt.length - 1)] * this.lugnet.tid;
  }
  get uppe() {
    return this.lage === 'uppe';
  }
  private nara(i: 0 | 1, r = 1.7) {
    const h = this.v.hundar[i], [x, z] = this.v.typer[i].formaga === 'skall' ? this.d.liten : this.d.stor;
    return !h.ombord && !h.bubbla && h.y < 1 && Math.hypot(h.x - x, h.z - z) < r;
  }
  /** Räknar in versen: skalbaggen trummar tre slag och går sedan till den första ringen, eller till den i mitten av den sista versen. */
  private rakna(fran = 0) {
    this.lage = 'spelar';
    this.ton = fran;
    this.klang = this.toner.map((_, k) => (k < fran ? 3 : 0));
    this.tid = (fran - N.inrakning) * this.takt;
    this.bygg.hand('oken:raknar', this.d.korg[0], this.d.korg[3], this.d.korg[1], undefined, this.vers);
  }
  /** En ton: är det rätt hund i rätt ögonblick klingar ringen. */
  private spela(i: 0 | 1) {
    if (this.lage !== 'spelar') return;
    const bit = this.v.typer[i].formaga === 'skall' ? 1 : 2, w = N.marginal * this.lugnet.marginal, t = this.takt, toner = this.toner;
    const k = toner.findIndex((q, n) => (n === this.stannat || Math.abs(this.tid - n * t) < w) && !(this.klang[n] & bit) && (q === 'bada' || (q === 'bla') === (bit === 1)));
    // Fel ton, eller fel ögonblick: ormen rynkar på nosen, men det kostar ingenting.
    if (k < 0) return this.bygg.hand('oken:falsk', this.v.hundar[i].x, 1.5, this.v.hundar[i].z, i);
    this.klang[k] |= bit;
    // Tonens nummer i hela visan, så att melodin går vidare från vers till vers.
    this.bygg.hand('oken:ton', this.v.hundar[i].x, 1.5, this.v.hundar[i].z, i, this.d.verser.slice(0, this.vers).reduce((a, q) => a + q.length, 0) + k);
  }
  skall(i: 0 | 1) {
    if (this.nara(i, 2.6)) this.spela(i);
  }
  steg() {
    const { v } = this, stor = v.med('klibb'), haller = v.hundar[stor].fast === 'strangen';
    this.tid += DT;
    // Den som hamrar på knappen håller kvar strängen, men varje tryck är en egen ton.
    const tryck = v.hundar[stor].antalFormaga;
    if (haller && (!this.hollNyss || tryck !== this.tryck)) this.bygg.hand('oken:strang', this.d.strang[0], 1.4, this.d.strang[1], stor), this.spela(stor);
    this.hollNyss = haller;
    this.tryck = tryck;
    const mal = this.uppe ? 1 : Math.min(1, (this.vers + (this.lage === 'svarar' ? 0.5 : 0)) * N.varv) - (this.lage === 'gaspar' ? 0.05 : 0);
    this.rest += klam(mal - this.rest, -0.5 * DT, 0.42 * DT);
    if (this.lage === 'sover') {
      this.redo = this.nara(0) && this.nara(1) ? this.redo + DT : 0;
      if (this.redo > 0.7) this.rakna();
    } else if (this.lage === 'spelar') this.visan();
    else if (this.lage === 'svarar' && this.tid > N.svar) {
      if (this.vers >= this.d.verser.length) (this.lage = 'uppe'), (this.tid = 0), this.bygg.hand('oken:trappa', this.d.korg[0], 5, this.d.korg[1]), this.bygg.framsteg();
      else this.rakna();
    } else if (this.lage === 'gaspar' && this.tid > N.gasp) this.rakna(this.lugnet.hjalper ? this.miss : this.vers === this.d.verser.length - 1 && this.miss >= 4 ? 4 : 0);
  }
  /** Vilken ton det var som missades. Efter några missar börjar versen om just där, och inte från början. */
  private miss = 0;
  /** Tonen som visan har stannat på och väntar på, eller -1. */
  stannat = -1;
  private visan() {
    const t = this.takt, w = N.marginal * this.lugnet.marginal, toner = this.toner;
    this.ton = klam(Math.round(this.tid / t), 0, toner.length - 1);
    this.stannat = -1;
    // Går någon därifrån mitt i väntar ormen tills båda är tillbaka.
    if (!this.nara(0, 3.4) || !this.nara(1, 3.4)) return void ((this.lage = 'sover'), (this.redo = 0), (this.tid = 0));
    const k = toner.findIndex((q, n) => this.tid > n * t + w && this.klang[n] !== 3 && !((q === 'bla' && this.klang[n] & 1) || (q === 'gul' && this.klang[n] & 2)));
    if (k >= 0 && this.lugnet.hjalper) {
      // Efter några missar stannar visan på tonen och väntar på den som är sen.
      this.tid = k * t + w;
      this.ton = this.stannat = k;
    } else if (k >= 0) {
      this.miss = k;
      this.lage = 'gaspar';
      this.tid = 0;
      this.lugnet.miss();
      this.bygg.hand('oken:gasp', this.d.korg[0], this.d.korg[3] + 1, this.d.korg[1], undefined, this.vers);
    } else if (this.tid > (toner.length - 1) * t + w + 0.12) {
      this.vers++;
      this.lage = 'svarar';
      this.tid = 0;
      this.lugnet.traff();
      this.bygg.framsteg();
      this.bygg.hand('oken:svar', this.d.korg[0], this.d.korg[3] + 2, this.d.korg[1], undefined, this.vers - 1);
    }
  }

  // ---------- Uppför ormen ----------
  /** Så mycket gungar ormen åt sidan vid den här höjden. */
  gung(y: number, t = this.v.stegNr * DT) {
    return Math.sin(t * 1.25) * N.gung * mjuk(klam(y / 9, 0, 1)) * (this.uppe ? 1 : 0.6);
  }
  punkt(f: number): P3 {
    const [x, y, z] = kurva(this.d.vag, f);
    return [x + this.gung(y) * mjuk(klam((1 - f) / 0.12, 0, 1)), y, z];
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const q = this.pa[i];
    if (!q) {
      if (!this.uppe || this.tid < 1.2 || h.ombord || h.bubbla || !h.paMarken) return false;
      // Från marken vid svansen, eller tillbaka ner från hyllan.
      const fran = [0, 1].find((f) => { const [x, y, z] = this.punkt(f); return Math.hypot(h.x - x, h.z - z) < 1.15 && Math.abs(h.y - y) < 0.7; });
      if (fran === undefined || (fran ? s.z < 0.3 : s.z > -0.2 && Math.hypot(s.x, s.z) < 0.3)) return false;
      // Den kliver upp från där den står, så att den inte byter plats på en gång.
      this.pa[i] = { f: fran ? 0.985 : 0.01, fart: 0, y: 0, vy: 0, fran: [h.x, h.y, h.z], kvar: 1 };
      h.ombord = 'orm';
      this.bygg.hand('oken:paorm', h.x, h.y, h.z, i);
      return true;
    }
    this.bygg.knapp(i, s);
    // Framåt är alltid uppåt, var på varvet man än är.
    const a = this.punkt(q.f), b = this.punkt(Math.min(1, q.f + 0.01)), c = this.punkt(Math.max(0, q.f - 0.01)), dx = b[0] - c[0], dz = b[2] - c[2], l = Math.hypot(dx, dz) || 1, langs = (s.x * dx + s.z * dz) / l;
    const vill = s.z < -0.2 ? Math.hypot(s.x, s.z) : s.z > 0.35 ? -Math.hypot(s.x, s.z) : langs;
    q.fart += (klam(vill, -1, 1) * N.fart - q.fart) * Math.min(1, 8 * DT);
    q.f = klam(q.f + (q.fart * DT) / this.langd, 0, 1);
    if (s.hopp > 0 && !q.y) (q.vy = 5.4), h.antalHopp++;
    if (q.y || q.vy) (q.y = Math.max(0, q.y + q.vy * DT)), (q.vy = q.y ? q.vy - 20 * DT : 0);
    const sida = this.v.typer[i].formaga === 'skall' ? -0.34 : 0.34, m = mjuk(q.kvar);
    q.kvar = Math.max(0, q.kvar - DT / 0.3);
    const x = (a[0] - (dz / l) * sida) * (1 - m) + q.fran[0] * m, y = a[1] * (1 - m) + q.fran[1] * m, z = (a[2] + (dx / l) * sida) * (1 - m) + q.fran[2] * m;
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y: y + q.y, z, paMarken: !q.y, fast: '' });
    if (Math.abs(q.fart) > 0.4) vand(h, Math.atan2(dx * Math.sign(q.fart), dz * Math.sign(q.fart)), 12);
    if ((q.f < 1 || vill < 0) && (q.f > 0 || vill > -0.1)) return true;
    this.pa[i] = null;
    h.ombord = '';
    if (q.f <= 0) return true;
    const [ax, ay, az] = this.d.av;
    this.skutt.ivag(h, i, [ax + sida * 3.4, ay, az], 0.36, 0.6, 0, () => this.bygg.hand('oken:avorm', h.x, h.y, h.z, i));
    return true;
  }
  losta() {
    return this.uppe ? ['ormen'] : [];
  }
  grepp() {
    return this.uppe ? [] : [{ id: 'strangen', x: this.d.strang[0], z: this.d.strang[1], r: -3.2 }];
  }
  /** Datorns hund kan visan utantill och spelar sin del precis i takt. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], [x, y, z] = this.d.vag[0];
    if (this.pa[i]) return { ...s, z: -1 };
    if (this.uppe && h.y < y + 0.6 && Math.hypot(h.x - x, h.z - z) < 1.7) return Math.hypot(h.x - x, h.z - z) < 1 ? { ...s, z: -1 } : ga(s, h, x, z);
    if (this.lage !== 'spelar' || !this.nara(i)) return null;
    // Den stora spelar på strängen. Står den för långt bort för att nå går den fram först, annars trycker den i tomma luften.
    if (this.v.typer[i].formaga !== 'skall' && h.fast !== 'strangen' && !this.nara(i, 0.6)) return ga(s, h, ...(this.d.stor as [number, number]));
    if (this.stannat >= 0) {
      const q = this.toner[this.stannat], bit = this.v.typer[i].formaga === 'skall' ? 1 : 2, tur = !(this.klang[this.stannat] & bit) && (q === 'bada' || (q === 'bla') === (bit === 1)), nr = this.v.stegNr % 90;
      return tur ? { ...s, formaga: +(nr % 45 === 0), hallerFormaga: nr < 60 } : s;
    }
    const min = this.v.typer[i].formaga === 'skall' ? 'bla' : 'gul', t = this.takt, k = this.toner.findIndex((q, n) => (q === min || q === 'bada') && this.tid < n * t + (min === 'bla' ? DT : t * 0.55));
    if (k < 0) return s;
    const fas = this.tid - k * t;
    return min === 'bla' ? { ...s, formaga: +(fas >= 0) } : { ...s, formaga: +(fas >= 0 && fas < DT), hallerFormaga: fas >= 0 };
  }
}
