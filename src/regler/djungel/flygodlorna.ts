import { INST } from '../../installningar';
import { vand, type P3, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.odla;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number, a: number, b: number) => { const f = klam((v - a) / (b - a)); return f * f * (3 - 2 * f); };

/**
 * Det som är i vägen i ravinen, i ordning.
 * frukt: hänger i en stjälk och ramlar ner på lianen om den är spänd där.
 * sten: sitter fast i porten. Lianen läggs runt den, och de rycker på en gång så många gånger.
 * pelare: lianen måste förbi. Den ena släpper sin ände, den andra kastar över den när de är förbi, och den första fångar den.
 */
export type Flyghinder = { typ: 'frukt'; z: number; x: number } | { typ: 'sten'; z: number; ryck: number } | { typ: 'pelare'; z: number; slapper: 'liten' | 'stor' };
export interface Flygplan {
  /** Där de sitter och väntar, den lillas och den storas, och där de landar. */
  sitt: [P3, P3];
  landar: [P3, P3];
  /** Där hundarna hoppar av. */
  av: [P3, P3];
  hinder: Flyghinder[];
  /** Boet med ungarna som får frukten. */
  bo: [x: number, z: number];
}

/** Var sin flygödla genom ravinen, med en lian spänd mellan sig. Det är avståndet mellan dem som är leken. */
export class Flygodlorna extends Del {
  /** 0 är den lillas och 1 den storas. Den lilla håller sig till vänster och den stora till höger. */
  readonly odlor: { x: number; y: number; z: number; vx: number }[];
  readonly pa = [false, false];
  /** Vilka som håller i lianen. */
  readonly haller = [true, true];
  lage: 'vantar' | 'flyger' | 'klar' = 'vantar';
  tid = 0;
  z: number;
  fart = 0;
  /** Så långt har varje hinder kommit: 0 kvar, 1 klart, 2 en frukt som blev kvar. */
  readonly rojt: number[];
  /** Så många frukter hänger på lianen. */
  frukter = 0;
  /** Så hårt sitter lianen runt stenen, 0–1, hur många gånger de har ryckt, och hur länge de rycker. */
  hakad = 0;
  ryckt = 0;
  rycker = 0;
  /** Sekunder sedan lianen kastades, eller -1. Och hur länge de har varit förbi pelaren. */
  kast = -1;
  forbi = 0;
  /** Sekunder kvar av svängen tillbaka när lianen har fastnat på pelaren. */
  fastnat = 0;
  readonly ihop = new Ihop(INST.dino.samtidigt + 0.1);
  readonly lugnet = new Lugnet();
  private sparat = false;
  private missade = 0;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Flygplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('flygodlorna'), plats = klar ? d.landar : d.sitt;
    if (klar) this.lage = 'klar', (this.frukter = d.hinder.filter((q) => q.typ === 'frukt').length);
    this.odlor = plats.map(([x, y, z]) => ({ x, y, z, vx: 0 }));
    this.rojt = d.hinder.map(() => +klar);
    this.z = plats[0][2];
  }
  nr(i: H): 0 | 1 {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  hund(n: 0 | 1): H {
    return n ? this.stor : this.liten;
  }
  get ombord() {
    return this.pa[0] && this.pa[1];
  }
  get bada() {
    return this.haller[0] && this.haller[1];
  }
  /** Avståndet mellan dem. Är det för kort hänger lianen. */
  get isar() {
    return this.odlor[1].x - this.odlor[0].x;
  }
  get spand() {
    return this.isar >= N.spand / this.lugnet.marginal;
  }
  /** Det som kommer härnäst. */
  get nu(): number {
    return this.lage === 'flyger' ? this.rojt.indexOf(0) : -1;
  }
  get hinder(): Flyghinder | null {
    return this.d.hinder[this.nu] ?? null;
  }
  /** Så lång tid tar kastet. Ju närmare de är, desto fortare. */
  get kasttid() {
    return (0.45 + this.isar * 0.05) * this.lugnet.tid;
  }
  /** Den som ska släppa sin ände och fånga den igen. */
  private slappare(q: Flyghinder): 0 | 1 {
    return q.typ === 'pelare' && q.slapper === 'stor' ? 1 : 0;
  }
  /** Vad knappen gör för den här hunden just nu. Bilden och datorns hund läser samma svar. */
  kan(n: 0 | 1): 'rycka' | 'slappa' | 'kasta' | 'fanga' | null {
    const q = this.hinder;
    if (!q || !this.ombord || this.fastnat > 0) return null;
    if (q.typ === 'sten') return this.hakad >= 1 && this.rycker <= 0 ? 'rycka' : null;
    if (q.typ !== 'pelare') return null;
    const m = this.slappare(q);
    if (this.bada) return n === m && this.z < q.z + N.slapp && this.z > q.z + 1.2 ? 'slappa' : null;
    if (this.kast >= 0) return n === m ? 'fanga' : null;
    return n !== m && this.z < q.z - 6 && this.forbi > 0.25 ? 'kasta' : null;
  }
  /** Så högt sitter man. */
  plats(n: 0 | 1): P3 {
    const q = this.odlor[n];
    return [q.x, q.y + N.rygg, q.z + 0.15];
  }
  override handling(h: HundLage, i: H) {
    const n = this.nr(i), q = this.odlor[n];
    return this.lage === 'vantar' && !this.pa[n] && this.fri(h) && h.paMarken && Math.hypot(h.x - q.x, h.z - q.z) < 3 ? 'flygodla' : null;
  }
  override gor(h: HundLage, i: H) {
    const n = this.nr(i);
    this.skutt.ivag(h, i, this.plats(n), 0.45, 1.2, 0, () => {
      h.ombord = 'odla';
      this.pa[n] = true;
      this.bygg.hand('dino:rider', h.x, h.y, h.z, i, n);
      if (this.ombord) this.bygg.framsteg();
    });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'odla') return false;
    const n = this.nr(i), q = this.odlor[n], flyger = this.lage === 'flyger' && this.ombord && this.tid > 0.5;
    q.vx += (s.x * N.sida * +flyger - q.vx) * Math.min(1, N.trog * DT);
    if (flyger) this.tryck(n, h, i, s);
    const [x, y, z] = this.plats(n);
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '', hallerFormaga: s.hallerFormaga });
    vand(h, Math.PI, 8);
    return true;
  }
  private tryck(n: 0 | 1, h: HundLage, i: H, s: Styrning) {
    if (s.hopp > 0) h.antalHopp++, this.bygg.hand('dino:vingslag', h.x, h.y, h.z, i);
    if (s.formaga <= 0) return;
    h.antalFormaga++;
    const q = this.hinder, vad = this.kan(n);
    if (vad === 'rycka') {
      this.ihop.tryck(i);
      return this.bygg.hand('dino:rycker', h.x, h.y, h.z, i);
    }
    if (vad === 'slappa') return this.slapp(n, i);
    if (vad === 'kasta') {
      this.kast = 0;
      this.sparat = false;
      return this.bygg.hand('dino:liankast', h.x, h.y, h.z, i);
    }
    if (vad === 'fanga') {
      if (Math.abs(this.kast - this.kasttid) < N.fanga * this.lugnet.marginal) return this.fangar(n, i);
      // Hugger i luften. Har det gått fel flera gånger räknas trycket när lianen är framme.
      this.sparat = this.lugnet.hjalper;
    } else if (q?.typ === 'pelare' && this.bada && n === this.slappare(q) && this.lugnet.hjalper) this.sparat = true;
    this.bygg.hand('dino:snapp', h.x, h.y, h.z, i);
  }
  private slapp(n: 0 | 1, i: H) {
    this.haller[n] = false;
    this.sparat = false;
    this.forbi = 0;
    this.bygg.hand('dino:lianslapp', ...this.plats(n), i);
  }
  private fangar(n: 0 | 1, i: H) {
    this.haller[n] = true;
    this.kast = -1;
    this.sparat = false;
    this.rojt[this.nu] = 1;
    this.lugnet.traff();
    this.bygg.hand('dino:lianfangad', ...this.plats(n), i);
    this.bygg.framsteg();
  }
  /** Så långt fram kommer de innan det som är i vägen är klart. */
  private stopp(q: Flyghinder): number {
    if (q.typ === 'sten') return q.z + N.framfor;
    if (q.typ === 'frukt') return -Infinity;
    // Efter flera missar svävar de framför pelaren tills lianen är släppt. Förbi den väntar de tills båda håller i den igen.
    return this.bada ? (this.lugnet.hjalper ? q.z + 3 : -Infinity) : q.z - N.efter;
  }
  steg() {
    if (this.lage !== 'flyger') {
      if (this.lage === 'vantar' && this.ombord) (this.lage = 'flyger'), (this.tid = 0), this.bygg.hand('dino:lyfterfran', 0, 1, this.z);
      return;
    }
    this.tid += DT;
    this.ihop.steg();
    this.rycker = Math.max(0, this.rycker - DT);
    const q = this.hinder;
    this.flyg(q);
    if (q?.typ === 'frukt' && this.z < q.z) this.frukt(q);
    if (q?.typ === 'sten') this.sten(q);
    if (q?.typ === 'pelare') this.pelare(q);
    if (!q && this.z <= this.d.landar[0][2]) this.landa();
  }
  private flyg(q: Flyghinder | null) {
    const slut = this.d.landar[0][2], start = this.d.sitt[0][2], stopp = q ? this.stopp(q) : slut;
    const klara = this.rojt.reduce((n, r, k) => n + +(r > 0 && this.d.hinder[k].typ === 'sten'), 0), hel = N.fart[Math.min(klara, N.fart.length - 1)] / this.lugnet.tid * mjuk(this.tid, 0.2, 1.6);
    if (this.fastnat > 0) {
      // Lianen tar tag i pelaren och de svänger tillbaka.
      this.fastnat -= DT;
      this.fart += (-N.tillbaka - this.fart) * Math.min(1, 9 * DT);
    } else {
      const vill = Math.min(hel, Math.max(this.z < stopp - 0.05 ? -1.5 : 0, (this.z - stopp) * 1.6));
      this.fart += (vill - this.fart) * Math.min(1, 4 * DT);
    }
    this.z = Math.min(start, this.z - this.fart * DT);
    const f = [0, 1] as const, hojd = N.hojd * Math.min(mjuk(this.tid, 0.3, 2.4), mjuk(this.z, slut + 0.2, slut + 11)), ryck = this.rycker > 0 ? Math.sin((1 - this.rycker / N.rycker) * Math.PI) * N.back : 0;
    for (const n of f) {
      const o = this.odlor[n], s = n ? 1 : -1, [lx, ly] = this.d.landar[n], [sx, sy] = this.d.sitt[n], hem = 1 - mjuk(this.z, slut + 0.2, slut + 9), ut = 1 - mjuk(this.tid, 0.3, 1.5);
      let inre = N.mitt, yttre = N.ute;
      this.d.hinder.forEach((h, k) => {
        const bort = Math.abs(this.z - h.z);
        // Porten är smal och pelaren står i mitten. Åt sidorna glider man undan i god tid.
        if (h.typ === 'sten') yttre = Math.min(yttre, N.port + Math.max(0, bort - 1.5) * 1.3);
        else if (h.typ === 'pelare' && (this.rojt[k] || bort < 9)) inre = Math.max(inre, N.mitt + 1.1 * (1 - mjuk(bort, 1.5, 5)));
      });
      const x = klam(o.x * s + o.vx * s * DT, Math.min(inre, o.x * s + 5 * DT), Math.max(yttre, o.x * s - 7 * DT)) * s;
      o.x = x + ((ut > 0 ? sx : x) - x) * ut + ((hem > 0 ? lx : x) - x) * Math.min(1, (hem * 5 * DT) / (1.02 - hem));
      o.y = Math.max(hojd + Math.sin(this.tid * 1.7 + n * 2) * 0.16 * Math.min(1, hojd), blanda(ly, sy, this.z > slut + 20 ? 1 : 0));
      o.z = this.z + ryck;
    }
    // Längre isär än så räcker inte lianen: då drar de i varandra. Utan lian håller de ändå ihop.
    const mer = this.isar - N.lian;
    if (mer > 0) for (const n of f) this.odlor[n].x += (n ? -1 : 1) * mer * 0.5 * Math.min(1, 16 * DT);
  }
  private frukt(q: { x: number; z: number }) {
    const [a, b] = this.odlor, rum = 0.7 / this.lugnet.marginal, tar = this.bada && (this.spand || this.missade > 1) && a.x < q.x - rum && b.x > q.x + rum, k = this.nu;
    this.rojt[k] = tar ? 1 : 2;
    this.missade = tar ? 0 : this.missade + 1;
    if (tar) this.frukter++, this.bygg.framsteg();
    this.bygg.hand(tar ? 'dino:frukt' : 'dino:fruktkvar', q.x, N.hojd + 1, q.z, undefined, k);
  }
  private sten(q: { z: number; ryck: number }) {
    const framme = this.z < q.z + N.framfor + 0.8 && this.bada;
    this.hakad = klam(this.hakad + (framme && (this.spand || this.hakad >= 1) ? DT / 0.5 : -DT / 0.4));
    if (this.hakad >= 1 && this.rycker <= 0 && this.ihop.bada) {
      stjarnsmall(this.v, this.bygg, this.ihop.sedan, 0, N.hojd + 1, q.z);
      this.ihop.glom();
      this.rycker = N.rycker;
      this.lugnet.traff();
      this.bygg.hand('dino:stenryck', 0, N.hojd, q.z, undefined, ++this.ryckt);
      this.bygg.framsteg();
    }
    if (this.ryckt < q.ryck || this.rycker > N.rycker * 0.45) return;
    this.rojt[this.nu] = 1;
    this.ryckt = this.hakad = 0;
    this.bygg.hand('dino:portensten', 0, N.hojd, q.z);
    this.bygg.framsteg();
  }
  private pelare(q: Flyghinder & { typ: 'pelare' }) {
    const n = this.slappare(q), i = this.hund(n);
    if (this.fastnat > 0) return;
    if (this.bada) {
      if (this.sparat && this.kan(n) === 'slappa') return this.slapp(n, i);
      if (this.z > q.z + 0.9) return;
      this.fastnat = N.fastnar;
      this.lugnet.miss();
      return this.bygg.hand('dino:lianpelare', 0, N.hojd, q.z);
    }
    if (this.z < q.z - 6) this.forbi += DT;
    if (this.kast < 0) return;
    const tid = this.kasttid;
    if (this.sparat && this.kast >= tid) return this.fangar(n, i);
    // Efter flera missar hänger änden kvar framför nosen tills den blir tagen.
    if (this.lugnet.hjalper && this.kast + DT > tid) return;
    this.kast += DT;
    if (this.kast < tid + N.fanga * this.lugnet.marginal) return;
    this.kast = -1;
    this.forbi = 0;
    this.lugnet.miss();
    this.bygg.hand('dino:lianmiss', ...this.plats(n), i);
  }
  private landa() {
    this.lage = 'klar';
    this.fart = 0;
    this.d.landar.forEach(([x, y, z], n) => Object.assign(this.odlor[n], { x, y, z, vx: 0 }));
    this.bygg.hand('dino:fruktibo', this.d.bo[0], 1, this.d.bo[1], undefined, this.frukter);
    this.bygg.framsteg();
    for (const n of [0, 1] as const) {
      const i = this.hund(n), h = this.v.hundar[i];
      h.ombord = '';
      this.pa[n] = false;
      this.skutt.ivag(h, i, this.d.av[n], 0.6, 1.2, 1);
    }
  }
  override losta() {
    return this.lage === 'klar' ? ['flygodlorna'] : [];
  }
  /** När de har landat finns det ingen väg tillbaka över ravinen, och ingen väg fram utan dem. */
  override utanfor(i: H, p: { z: number }): P3 | null {
    return this.lage === 'klar' && p.z < this.d.sitt[0][2] + 3 && p.z > this.d.landar[0][2] + 3 ? this.d.av[this.nr(i)] : null;
  }
  override runt(): [number, number, number][] {
    return this.lage === 'flyger' ? [] : this.odlor.map((q): [number, number, number] => [q.x, q.z, 1.3]);
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i];
    if (h.ombord !== 'odla') return null;
    if (this.lage !== 'flyger') return s;
    const n = this.nr(i), sida = n ? 1 : -1, q = this.hinder, o = this.odlor[n], vad = this.kan(n);
    let mal = 3.4 * sida;
    if (q?.typ === 'frukt' && this.z < q.z + 16) mal = n ? Math.max(2.2, q.x + 3) : Math.min(-2.2, q.x - 3);
    if (q?.typ === 'pelare') mal = 3.2 * sida;
    let nu = false;
    if (vad === 'rycka') nu = ledare ? Math.floor(this.tid * 60) % 66 === 0 : this.ihop.svara(i);
    else if (vad === 'slappa') nu = q!.z + 6 > this.z;
    else if (vad === 'kasta') nu = this.forbi > 0.5;
    else if (vad === 'fanga') nu = Math.abs(this.kast - this.kasttid) < DT * 1.5;
    return { ...s, z: 0, x: klam((mal - o.x) * 1.1, -1, 1), formaga: +nu };
  }
  /** Fram till sin egen flygödla. */
  dit(i: H) {
    const n = this.nr(i), q = this.odlor[n];
    return this.pa[n] || this.lage !== 'vantar' ? null : { x: q.x * 0.55, z: q.z + 1, nara: 0.5, gor: 'skall' as const };
  }
}
const blanda = (a: number, b: number, f: number) => a + (b - a) * f;
