import { INST } from '../installningar';
import type { Mal } from './bana';
import type { Bjornen } from './bjornen';
import { klam, kurva, mjuk, vaglangd, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kraft, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Björnens unge har kommit bort. Den sitter på ett löst isflak ute på sjön, och isen håller inte för mamman.
 * 1. Den lilla är så lätt att den tunna isen håller en stund. Den springer ut och knuffar flaket mot land. Två vallar av tjock is spärrar vägen, och dem stampar den stora sönder.
 *    Det sista slaget ska komma när flaket är framme, för vallen fryser snart ihop igen. Och smällen skrämmer ungen så att flaket gungar och går trögt, tills den lilla skäller så att den skrattar.
 * 2. Den stora lyfter ungen i nackskinnet och bär den hem. Då kan den varken hoppa högt eller springa fort. Den lilla går före: biter loss stocken som blir en brygga,
 *    skäller ner snön från valven precis innan de kommer, och får ungen att skratta när den blir ledsen.
 * 3. Mamman får tillbaka sin unge och slår sönder muren av is som spärrar vägen vidare.
 */
const DT = INST.steg, U = INST.fjall.unge;
type XZ = [x: number, z: number];
/** Så högt över isen flaket är, och hur hög kroppen är med ungen på. Ingen ska kunna hoppa upp på ungen. */
export const FLAKHOJD = 0.4;
/** Vallarnas halva bredd. */
const VALL = 0.95;
const FLAKTOPP = 1.8;
export interface Ungplan {
  id: string;
  /** Höjden på platån och på sjöns is. */
  y: number;
  sjo: number;
  /** Stranden där hundarna springer ut, och den på andra sidan. */
  strand: [fram: number, bort: number];
  /** Halva bredden på isen och på vägen hem. */
  halv: number;
  /** Till vänster om den linjen är isen tjock och vit. Ute vid vallarna går den längre ut: x, z och radie. */
  tjock: number;
  tungor: [x: number, z: number, r: number][];
  /** Rännan av svart is som flaket bryter sig fram i, från där det ligger till land. */
  ranna: P3[];
  /** Vallarna över rännan: hur långt in den ligger (0–1) och var den stora står när den stampar. */
  vallar: { vid: number; star: XZ }[];
  /** Där den stora står när flaket kommer. */
  lyft: XZ;
  /** Kanten av snö på vägen hem, hur hög den är och var den slutar luta. Och stocken som blir en brygga upp: var den står, hur långt den når och hur bred den är. */
  kant: { z: [fram: number, topp: number, slut: number]; h: number };
  stock: { x: number; b: number; langd: number };
  /** Valven av is med snö ovanpå. */
  valv: number[];
  /** Halva öppningen i valven, och hur höga murarna bredvid är. */
  oppning: number;
  /** Där mamman sitter och väntar, och vägen dit runt sjön. */
  hem: XZ;
  mammas: XZ[];
  /** Muren som hon slår sönder. */
  mur: { z: number; h: number };
}
/** Isen är delad i rutor. Den som är trampad spricker upp efter en stund, och fryser igen. */
export interface Isruta { x: number; z: number; /** Hur sprucken den är, 0–1. */ sprack: number; /** Sekunder sedan den brast, eller -1. */ hal: number; /** Sekunder tills den brister av sig själv, eller 0. */ snart: number; /** Den lilla har ramlat i här. Då fryser isen till tjock och vit, och håller för den lilla. */ fast: boolean }
export type Unglage = 'flaket' | 'lyfts' | 'mun' | 'marken' | 'rymmer' | 'hemma';

export class Bjornungen {
  klar: boolean;
  /** Ungen: var den är, åt vilket håll den tittar och hur glad den är (0–1). */
  readonly unge = { lage: 'flaket' as Unglage, x: 0, y: 0, z: 0, vinkel: 0, humor: 1, skratt: 9, tid: 0, /** Så länge den har varit rädd på flaket, i sekunder, eller 0. */ radd: 0 };
  /** Flaket: hur långt in i rännan det är, i meter, farten, och hur länge ingen har knuffat. */
  readonly flak = { x: 0, z: 0, u: 0, fart: 0, vila: 9 };
  readonly langd: number;
  readonly rutor: Isruta[] = [];
  private kol = 0;
  /** Slagen på varje vall. */
  readonly slag: number[];
  /** Sekunder kvar tills vallen har frusit ihop igen, eller 0. När flaket har kommit förbi stannar den öppen. */
  readonly oppen: number[];
  /** Stocken: 0 står den, 1 ligger den. */
  stock = 0;
  private faller = false;
  /** Snön på varje valv (0–1), och sekunder tills det snöar på nytt. */
  readonly sno: number[];
  readonly vantar: number[];
  /** Sekunder sedan ungen kom hem, och hur många slag muren har fått. */
  hemtid = 0;
  murslag = 0;
  missar = 0;
  private gnallt = 0;
  private bommat = 9;
  private snodd = 0;
  private pa: [number, number] = [-1, -1];
  private mammau = 0;
  private flakkropp: Kroppen;
  private vallkroppar: Kroppen[];
  private brygga: Kroppen;
  private mur: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Ungplan, private skutt: Skuttare, private mamma: Bjornen) {
    this.klar = bygg.lost(d.id);
    this.langd = vaglangd(d.ranna);
    this.slag = d.vallar.map(() => (this.klar ? U.slag : 0));
    this.oppen = d.vallar.map(() => 0);
    this.sno = d.valv.map(() => 1);
    this.vantar = d.valv.map(() => 0);
    const { strand: [z0, z1], halv, y, sjo, kant, stock, mur } = d;
    if (this.klar) (this.flak.u = this.langd), (this.stock = 1), (this.hemtid = 99), (this.murslag = 2), (this.unge.lage = 'hemma'), ([this.unge.x, this.unge.z] = [d.hem[0] - 1.7, d.hem[1] + 0.5]), (this.unge.y = y);
    if (this.klar) (mamma.egen = true), mamma.flytta(...d.mammas.at(-1)!, 'sitter'), (mamma.vinkel = -0.5);
    this.laggFlak();
    const R = U.ruta;
    this.kol = Math.ceil((halv * 2) / R);
    for (let z = z0 - R / 2; z > z1 + 0.2; z -= R) for (let k = 0; k < this.kol; k++) this.rutor.push({ x: -halv + (k + 0.5) * R, z, sprack: 0, hal: -1, snart: 0, fast: false });
    const osynlig = (x: number, z: number, topp: number, b: number, dj: number, h: number) => bygg.block({ typ: 'osynlig', x, z, topp, b, d: dj, h });
    this.flakkropp = bygg.rund(this.flak.x, sjo + FLAKTOPP, this.flak.z, U.flak, 2, true);
    this.vallkroppar = d.vallar.map((q) => { const [x, , z] = kurva(d.ranna, q.vid); return bygg.rund(x, sjo + 0.62, z, VALL, 0.8, !this.klar); });
    this.brygga = bygg.block({ typ: 'osynlig', x: stock.x, z: kant.z[0] + stock.langd / 2, topp: y, slutt: y + kant.h, b: stock.b, d: stock.langd, h: 0.6 });
    this.brygga.form.setEnabled(this.klar);
    // Mammans väg går utanför, bakom en vall som hundarna inte kommer över.
    osynlig(halv + 0.2, (z0 + 3 + mur.z) / 2, y + 3, 0.4, z0 + 3 - mur.z, 5);
    this.mur = osynlig(0, mur.z, y + mur.h, halv * 2, 1.2, mur.h);
    this.mur.form.setEnabled(!this.klar);
  }
  private get liten() { return this.v.med('skall'); }
  private get stor() { return this.v.med('klibb'); }
  /** Är hunden förbi stranden, så att björnen inte kan följa efter? */
  undan(i: 0 | 1) { const h = this.v.hundar[i]; return h.z < this.d.strand[0] - 0.3 && h.z > this.d.strand[0] - 80 && !h.bubbla; }
  private igang() { return !this.klar && this.mamma.lost && this.v.hundar.some((h) => h.z < this.d.strand[0] + 14 && h.z > this.d.mur.z - 12); }
  /** Hur mycket lättare det har blivit: växer för varje miss. */
  private get mer() { return 1 + U.latt * Math.min(8, this.missar); }
  private miss() { this.missar++; }

  // ---------- Isen ----------
  pasjon(p: { x: number; z: number }) { return p.z < this.d.strand[0] - 0.05 && p.z > this.d.strand[1] + 0.05 && Math.abs(p.x) < this.d.halv; }
  /** Står hunden på sjöns is, och inte på flaket eller i snön vid stranden? */
  paSjon(h: HundLage) { return this.pasjon(h) && Math.abs(h.y - this.d.sjo) < 0.25 && this.tjockt(h.x, h.z) < 0; }
  /** Så långt in på den tjocka isen är platsen, i meter, eller minus ute på den tunna. */
  tjockt(x: number, z: number) {
    const { tjock, tungor, strand: [z0, z1] } = this.d, vag = 0.45 * Math.sin(z * 0.9) + 0.25 * Math.sin(z * 2.1 + 1);
    return Math.max(tjock + vag - x, z0 - z < 1 ? 1 - (z0 - z) : -9, z - z1 < 2.1 ? 2.1 - (z - z1) : -9, ...tungor.map(([tx, tz, r]) => r - Math.hypot(x - tx, z - tz)));
  }
  ruta(x: number, z: number) {
    const R = U.ruta, k = Math.floor((x + this.d.halv) / R), j = Math.floor((this.d.strand[0] - z) / R);
    return k < 0 || k >= this.kol || j < 0 ? -1 : j * this.kol + k < this.rutor.length ? j * this.kol + k : -1;
  }
  /** Den svarta isen framför flaket håller inte för någon. */
  svart(x: number, z: number) {
    const kvar = this.langd - this.flak.u;
    for (let k = 1; k * 0.7 < kvar; k++) { const [px, , pz] = this.punkt(this.flak.u + k * 0.7); if (Math.hypot(x - px, z - pz) < U.flak * 0.85) return true; }
    return false;
  }
  private isen() {
    for (const q of this.rutor) {
      if (q.hal >= 0 && (q.hal += DT) > U.fryser) (q.hal = -1), (q.sprack = 0);
      if (q.snart > 0 && (q.snart -= DT) <= 0) this.brister(q);
    }
    this.v.hundar.forEach((h, k) => {
      const i = k as 0 | 1, fore = this.pa[i];
      const nu = this.pasjon(h) && h.y < this.d.sjo + 0.25 && h.paMarken && !h.ombord && !h.bubbla && !this.skutt.nu[i] && this.tjockt(h.x, h.z) < 0 ? this.ruta(h.x, h.z) : -1;
      if (nu !== fore && fore >= 0) { const q = this.rutor[fore]; if (q.hal < 0 && q.sprack > 0.1 && !q.snart) q.snart = U.efter; }
      this.pa[i] = nu;
      if (nu < 0) return;
      const q = this.rutor[nu], orkar = i === this.stor ? U.tung : this.svart(h.x, h.z) ? 0.3 : U.haller * this.mer * (this.lutar(h) ? 3.5 : 1);
      if (q.hal >= 0) return this.plumsar(h, i);
      if (q.fast && i === this.liten) return;
      const innan = q.sprack;
      q.snart = 0;
      q.sprack += DT / orkar;
      if (Math.floor(innan * 3) !== Math.floor(q.sprack * 3)) this.bygg.hand('fjall:isspricker', q.x, this.d.sjo, q.z, i, Math.min(2, Math.floor(q.sprack * 3)));
      if (q.sprack >= 1) this.brister(q), this.plumsar(h, i);
    });
  }
  private brister(q: Isruta) {
    (q.hal = 0), (q.snart = 0), (q.sprack = 1);
    this.bygg.hand('fjall:isbryts', q.x, this.d.sjo, q.z);
  }
  /** Ner i det kalla vattnet, och med ett skutt upp igen på närmaste fasta plats. */
  private plumsar(h: HundLage, i: 0 | 1) {
    const { strand: [z0], tungor, tjock, sjo } = this.d, o = this.v.hundar[i ? 0 : 1];
    const platser: XZ[] = [[klam(h.x, -8, 9), z0 - 0.5], [tjock - 1, h.z], ...tungor.filter(([x, , r]) => i === this.liten || x - r < tjock).map(([x, z]): XZ => [x, z])];
    // Den stora kommer aldrig upp på en holme mitt ute i den tunna isen, för därifrån bär ingenting den hem.
    // Den landar aldrig på vännen, och aldrig bredvid på den tunna isen, för då ramlar den i igen och igen.
    const lediga = platser.flatMap(([x, z]): XZ[] => [[x, z], [x - 1.3, z], [x + 1.3, z]]).filter(([x, z], n) => (n % 3 === 0 || (Math.abs(x) < 9.5 && this.tjockt(x, z) > 0.2)) && Math.hypot(o.x - x, o.z - z) > 1.1);
    const bort = ([x, z]: XZ) => Math.hypot(x - h.x, z - h.z), [x, z] = (lediga.length ? lediga : platser).reduce((a, q) => (bort(q) < bort(a) ? q : a)), har = this.rutor[this.pa[i]];
    if (i === this.liten) this.miss();
    if (i === this.liten && har) (har.fast = true), (har.hal = U.fryser - 0.6);
    // Hålen fryser igen medan den skuttar upp, så att den inte ramlar rakt ner i nästa.
    for (const q of this.rutor) if (q.hal >= 0) q.hal = Math.max(q.hal, U.fryser - 0.7); else if (q.sprack > 0) (q.sprack = 0), (q.snart = 0);
    this.pa[i] = -1;
    this.bygg.hand('fjall:iplums', h.x, sjo, h.z, i);
    // Från tredje gången kommer den upp på samma ställe, där det nu håller. Den landar stilla, annars glider den rakt ut på den tunna isen igen.
    this.skutt.ivag(h, i, i === this.liten && har && this.missar > 2 ? [har.x, sjo, har.z] : [x, sjo, z], 0.85, 1.5, 1, () => { Object.assign(h, { vx: 0, vz: 0 }); this.bygg.hand('fjall:landar', h.x, h.y, h.z, i); });
  }

  // ---------- Flaket ----------
  punkt(u: number): P3 { return kurva(this.d.ranna, klam(u / this.langd, 0, 1)); }
  /** Åt vilket håll rännan går där flaket är. */
  riktning(u = this.flak.u): XZ {
    const a = this.punkt(u - 0.25), b = this.punkt(u + 0.25), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  }
  private laggFlak() {
    const [x, , z] = this.punkt(this.flak.u);
    Object.assign(this.flak, { x, z });
    if (this.unge.lage === 'flaket') Object.assign(this.unge, { x, z, y: this.d.sjo + FLAKHOJD });
  }
  /** Tar en vall emot står den lilla med tassarna mot flaket och väntar. Då håller isen längre. */
  private lutar(h: HundLage) { return this.unge.lage === 'flaket' && this.stopp < this.langd && this.flak.u > this.stopp - 0.3 && Math.hypot(h.x - this.flak.x, h.z - this.flak.z) < U.flak + 0.75; }
  /** Så långt får flaket komma innan en vall tar emot. */
  get stopp() {
    const k = this.slag.findIndex((s) => s < U.slag);
    return k < 0 ? this.langd : this.d.vallar[k].vid * this.langd - U.flak - 0.75;
  }
  private get backar() {
    const k = this.slag.findIndex((s) => s < U.slag), n = k < 0 ? this.slag.length : k;
    const passerad = this.d.vallar.slice(0, n).filter((q) => this.flak.u > q.vid * this.langd).at(-1);
    return passerad ? passerad.vid * this.langd : 0;
  }
  private flaket(styr: readonly [Styrning, Styrning]) {
    const q = this.flak, h = this.v.hundar[this.liten], s = styr[this.liten], [tx, tz] = this.riktning(), dx = q.x - h.x, dz = q.z - h.z, l = Math.hypot(dx, dz) || 1;
    if (this.unge.lage !== 'flaket' && this.unge.lage !== 'lyfts') return;
    const bakom = (dx * tx + dz * tz) / l, knuffar = l < U.flak + 0.75 && bakom > 0.45 && s.x * tx + s.z * tz > 0.3 && h.paMarken && h.y < this.d.sjo + 0.3, fore = q.u;
    q.vila = knuffar ? 0 : q.vila + DT;
    const vill = knuffar ? U.knuff * Math.min(1.3, 0.9 + 0.1 * this.mer) * (this.unge.radd ? U.trogt : 1) : q.vila > (q.u > this.langd - 0.1 ? U.strandat : 0.7) ? -U.driver / this.mer : 0;
    q.fart += (vill - q.fart) * Math.min(1, (knuffar ? 6 : 3) * DT);
    q.u = klam(q.u + q.fart * DT, Math.min(q.u, this.backar), Math.max(q.u, this.stopp));
    if (q.u === fore) q.fart = 0;
    if (knuffar && q.u > fore) this.bygg.framsteg();
    if (fore < this.stopp - 0.02 && q.u >= this.stopp - 0.02) this.bygg.hand(this.stopp === this.langd ? 'fjall:iland' : 'fjall:flakstopp', q.x, this.d.sjo, q.z, this.liten);
    if (Math.floor(fore / 0.8) < Math.floor(q.u / 0.8)) this.bygg.hand('fjall:flaket', q.x, this.d.sjo, q.z, this.liten);
    this.laggFlak();
    this.flakkropp.form.setTranslation({ x: q.x, y: this.d.sjo + FLAKTOPP - 1, z: q.z });
  }
  /** Så långt från land ungen är, i meter. */
  get glapp() { return this.langd - this.flak.u; }

  // ---------- Det hundarna gör ----------
  /** Vallen som den stora kan stampa på härifrån, eller -1. */
  private vallvid(h: HundLage) {
    const k = this.slag.findIndex((s) => s < U.slag);
    return k >= 0 && h.paMarken && Math.hypot(h.x - this.d.vallar[k].star[0], h.z - this.d.vallar[k].star[1]) < 1.9 ? k : -1;
  }
  /** Når den stora ungen? */
  private nar(h: HundLage) {
    const u = this.unge;
    if (u.lage === 'marken') return Math.hypot(h.x - u.x, h.z - u.z) < 1.7 && Math.abs(h.y - u.y) < 1;
    return u.lage === 'flaket' && !this.slag.some((s) => s < U.slag) && this.glapp < 2.6 && Math.hypot(h.x - this.d.lyft[0], h.z - this.d.lyft[1]) < 2.2;
  }
  private vidStocken(h: HundLage) {
    const { kant, stock, y } = this.d;
    return !this.faller && !this.stock && h.y > y + kant.h - 0.15 && Math.hypot(h.x - stock.x, h.z - (kant.z[0] - 0.5)) < 1.9;
  }
  handling(h: HundLage, i: 0 | 1): { typ: 'egen'; id: string; bett?: { x: number; z: number; y?: number } } | null {
    if (!this.igang() || this.skutt.nu[i] || h.ombord) return null;
    if (i === this.liten) return this.vidStocken(h) ? { typ: 'egen', id: 'stocken', bett: { x: this.d.stock.x, z: this.d.kant.z[0] - 0.42, y: this.d.y + this.d.kant.h + 0.35 } } : null;
    if (this.unge.lage === 'mun' || this.unge.lage === 'lyfts') return { typ: 'egen', id: 'bar' };
    return this.nar(h) ? { typ: 'egen', id: 'lyft' } : this.vallvid(h) >= 0 ? { typ: 'egen', id: 'stampa' } : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    const { d, unge: u } = this;
    if (id === 'stocken') {
      this.faller = true;
      this.bygg.framsteg();
      return this.bygg.hand('fjall:stockloss', d.stock.x, d.y + d.kant.h, d.kant.z[0] - 0.4, i);
    }
    if (id === 'stampa') {
      const k = this.vallvid(h), [x, , z] = this.punkt(d.vallar[k]?.vid * this.langd);
      if (k < 0) return;
      vand(h, Math.atan2(x - h.x, z - h.z), 60);
      this.skutt.ivag(h, i, [h.x, h.y, h.z], 0.36, 0.7, 0, () => this.stampar(k, x, z, i));
      return;
    }
    if (id !== 'lyft') return;
    if (u.lage === 'flaket' && this.glapp > U.nar * this.mer) {
      // Flaket är för långt ut: munnen slår ihop i tomma luften.
      if (this.bommat > 0.8) (this.bommat = 0), this.miss(), this.bygg.hand('fjall:bommar', h.x, h.y + 0.6, h.z, i);
      return;
    }
    u.lage = 'lyfts';
    u.tid = 0;
    u.humor = 1;
    this.bygg.framsteg();
    this.bygg.hand('fjall:tarungen', u.x, u.y + 0.4, u.z, i);
  }
  private stampar(k: number, x: number, z: number, i: 0 | 1) {
    this.slag[k]++;
    this.bygg.hand('fjall:stampar', x, this.d.sjo + 0.4, z, i, this.slag[k]);
    if (this.slag[k] < U.slag) return;
    this.vallkroppar[k].form.setEnabled(false);
    this.oppen[k] = U.vallen * this.mer;
    this.bygg.framsteg();
    this.bygg.hand('fjall:isvallen', x, this.d.sjo + 0.4, z, i);
    // Smällen skrämmer ungen.
    if (this.unge.lage === 'flaket') (this.unge.radd = DT), (this.unge.skratt = 9), (this.gnallt = 0.25);
  }
  /** Vallarna fryser ihop igen, om flaket inte har kommit förbi. Men aldrig medan flaket eller en hund är i öppningen. */
  private vallarna() {
    this.d.vallar.forEach((w, k) => {
      if (!this.oppen[k]) return;
      const fram = this.flak.u - w.vid * this.langd;
      if (fram > 0 || this.unge.lage !== 'flaket') return void (this.oppen[k] = 0);
      const [x, , z] = this.punkt(w.vid * this.langd), upptaget = fram > -U.flak - 0.7 || this.v.hundar.some((h) => Math.hypot(h.x - x, h.z - z) < VALL + 0.9);
      this.oppen[k] = Math.max(upptaget ? 1 : 0, this.oppen[k] - DT);
      if (this.oppen[k]) return;
      this.slag[k] = 0;
      this.vallkroppar[k].form.setEnabled(true);
      this.miss();
      this.bygg.hand('fjall:vallfryser', x, this.d.sjo + 0.4, z, undefined, k);
    });
  }
  /** Ett skall: ungen skrattar, och snön på ett valv rasar. */
  skall(h: HundLage, i: 0 | 1) {
    const { d, unge: u } = this;
    if (!this.igang()) return;
    if ((u.lage === 'mun' || u.lage === 'marken' || u.radd) && Math.hypot(h.x - u.x, h.z - u.z) < U.hors) {
      u.skratt = u.radd = 0;
      u.humor = 1;
      this.bygg.framsteg();
      this.bygg.hand('fjall:skrattar', u.x, u.y + 0.5, u.z, i);
    }
    d.valv.forEach((z, k) => {
      if (this.sno[k] < 0.6 || Math.hypot(h.x, h.z - z) > U.nas) return;
      this.rasar(k);
      this.bygg.framsteg();
      this.bygg.hand('fjall:snolass', 0, d.y + 2.6, z, i, k);
    });
  }
  private rasar(k: number) {
    this.sno[k] = 0;
    this.vantar[k] = U.oppet * this.mer;
  }
  /** Den som bär ungen kan varken hoppa högt eller springa fort. */
  kraft(i: 0 | 1): Kraft | null {
    return i === this.stor && (this.unge.lage === 'mun' || this.unge.lage === 'lyfts') ? { fart: this.snodd > 0 ? U.bar[0] * 0.45 : U.bar[0], hopp: U.bar[1] } : null;
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (i !== this.stor || this.unge.lage !== 'lyfts') return false;
    // Den sätter ner nosen, tar ett fast tag i nackskinnet och reser sig.
    this.bygg.knapp(i, { ...s, formaga: 0, hopp: 0 });
    vand(h, Math.atan2(this.unge.x - h.x, this.unge.z - h.z), 12);
    Object.assign(h, { vx: 0, vz: 0 });
    return true;
  }

  // ---------- Varje steg ----------
  steg(styr: readonly [Styrning, Styrning]) {
    this.stocken();
    if (this.klar || !this.mamma.lost) return;
    this.mammans();
    if (!this.igang() && !this.hemtid) return;
    this.bommat += DT;
    this.snodd = Math.max(0, this.snodd - DT);
    this.isen();
    this.vallarna();
    this.flaket(styr);
    this.ungen();
    this.valven();
  }
  private stocken() {
    if (!this.faller || this.stock >= 1) return;
    this.stock = Math.min(1, this.stock + DT * (0.5 + this.stock * 3.2));
    if (this.stock < 1) return;
    const { d } = this, { stock, kant } = d;
    this.brygga.form.setEnabled(true);
    this.bygg.hand('fjall:stocken', stock.x, d.y + 0.5, kant.z[0] + stock.langd / 2, this.liten);
    // Den som står i vägen hamnar ovanpå.
    this.v.hundar.forEach((h, i) => { if (Math.abs(h.x - stock.x) < stock.b / 2 + 0.4 && h.z > kant.z[0] - 0.3 && h.z < kant.z[0] + stock.langd + 0.3 && h.y < d.y + kant.h) this.skutt.ivag(h, i as 0 | 1, [stock.x + (h.x < stock.x ? -1.5 : 1.5), d.y, h.z], 0.4, 0.5); });
  }
  private ungen() {
    const u = this.unge, { d } = this, h = this.v.hundar[this.stor];
    u.tid += DT;
    u.skratt += DT;
    if (u.radd) {
      // Den gnyr tills någon får den att skratta. Efter en stund lugnar den sig själv.
      if ((this.gnallt -= DT) <= 0) (this.gnallt = 1.15), this.bygg.hand('fjall:gnyr', u.x, u.y + 0.4, u.z, undefined, 1);
      u.radd = u.lage === 'flaket' && u.radd < U.lugnar / this.mer ? u.radd + DT : 0;
    }
    if (u.lage === 'lyfts' && u.tid > U.lyfter) (u.lage = 'mun'), (u.tid = 0);
    if (u.lage === 'mun') {
      const f = h.skala ?? 1, vinkel = h.vinkel;
      Object.assign(u, { x: h.x + Math.sin(vinkel) * 0.8 * f, y: h.y + 0.4, z: h.z + Math.cos(vinkel) * 0.8 * f, vinkel });
      const fore = u.humor;
      u.humor -= DT / (U.glad * this.mer);
      // Först gnyr den och sprattlar, och får ingen den att skratta vrider den sig loss.
      if (u.humor < U.ledsen && (this.gnallt -= DT) <= 0) (this.gnallt = 1.15), this.bygg.hand('fjall:gnyr', u.x, u.y + 0.4, u.z, undefined, fore > U.ledsen ? 1 : 0);
      if (h.bubbla || h.ombord) return this.slapper(h, false);
      if (u.humor <= 0) return this.slapper(h, true);
      if (Math.hypot(h.x - d.hem[0], h.z - d.hem[1]) < U.hemma && h.paMarken) this.kommerHem();
    }
    if (u.lage === 'rymmer') {
      const [x, z] = this.mot, dx = x - u.x, dz = z - u.z, l = Math.hypot(dx, dz);
      u.vinkel = Math.atan2(dx, dz);
      if (l > 0.1) (u.x += (dx / l) * Math.min(l, U.springer * DT)), (u.z += (dz / l) * Math.min(l, U.springer * DT));
      u.y = this.marken(u.z);
      if (l < 0.15 || u.tid > 3) (u.lage = 'marken'), (u.tid = 0), (u.vinkel = 0);
    }
  }
  private mot: XZ = [0, 0];
  private marken(z: number) {
    const { kant: { z: [a, b, c], h }, y } = this.d;
    return z > a || z < c ? y : z > b ? y + h : y + h * (1 - (b - z) / (b - c));
  }
  /** Ungen vrider sig loss och springer en bit tillbaka, men aldrig ut på isen igen. */
  private slapper(h: HundLage, miss: boolean) {
    const u = this.unge, { d } = this, z0 = d.strand[1] - 3.4;
    if (miss) this.miss();
    u.lage = 'rymmer';
    u.tid = 0;
    u.humor = 1;
    // Den stannar på samma sida om kanten och valven, så att den alltid går att nå. Är hunden uppe på kanten hamnar den aldrig nedanför.
    const spar = [z0, d.kant.z[2], ...d.valv.map((z) => z + 1.3), ...d.valv.map((z) => z - 1.3)];
    const bak = Math.min(...spar.filter((z) => z > h.z), Math.max(h.z, d.kant.z[0] - 0.7)), kvar = h.z > d.kant.z[0] ? Math.min(h.z + 3, z0) : klam(h.z + 3, h.z, Math.max(h.z, bak));
    this.mot = [klam(h.x + (h.x > 0 ? -1.6 : 1.6), -1.4, 1.4), kvar];
    Object.assign(u, { y: this.marken(u.z) });
    this.bygg.hand('fjall:smiter', u.x, u.y + 0.3, u.z, this.stor);
  }
  private valven() {
    const { d, unge: u } = this;
    d.valv.forEach((z, k) => {
      // Bakom dem blir det fritt, så att snön aldrig skymmer dem.
      if (this.v.hundar.every((h) => h.z < z - 0.8) || this.hemtid) return void (this.sno[k] = Math.max(0, this.sno[k] - 2 * DT));
      if (this.vantar[k] > 0) this.vantar[k] = Math.max(0, this.vantar[k] - DT);
      else if (this.sno[k] < 1) { const fore = this.sno[k]; this.sno[k] = Math.min(1, fore + DT / U.snoar); if (fore < 0.6 && this.sno[k] >= 0.6) this.bygg.hand('fjall:nysno', 0, d.y + 2.5, z, undefined, k); }
      if (this.sno[k] < 0.6) return;
      this.v.hundar.forEach((h, i) => {
        if (Math.abs(h.x) > d.oppning + 0.2 || Math.abs(h.z - z) > 0.62 || h.y > d.y + 1.2) return;
        const bar = i === this.stor && u.lage === 'mun';
        this.rasar(k);
        this.bygg.hand('fjall:snolass', 0, d.y + 2.6, z, i, k);
        this.bygg.hand('fjall:snodusch', h.x, h.y + 0.8, h.z, i);
        if (!bar) return;
        // Snön hamnar på ungen, och då blir den ledsen.
        this.miss();
        this.snodd = U.snodd;
        u.humor = Math.min(u.humor, U.ledsen * 0.98);
        this.gnallt = 0;
      });
    });
  }
  // ---------- Hemma ----------
  private kommerHem() {
    this.unge.lage = 'hemma';
    this.unge.tid = 0;
    this.hemtid = DT;
    this.bygg.framsteg();
    this.bygg.hand('fjall:hemkomst', this.unge.x, this.unge.y + 0.5, this.unge.z, this.stor);
  }
  /** Mamman går runt sjön när ungen är i land, väntar vid sitt ide och slår till sist sönder muren. */
  private mammans() {
    const { d, mamma: m, unge: u } = this;
    if (m.tid < 0.6 && !m.egen) return;
    if (!this.hemtid) {
      if (u.lage === 'flaket' && !this.mammau) return;
      if (!m.egen) (m.egen = true), (m.pose = 'gar'), this.bygg.hand('fjall:springer', m.x, d.y + 1, m.z);
      if (this.mammau < 1) return this.mammagar();
      return m.vandtill(Math.atan2(u.x - m.x, u.z - m.z));
    }
    // Kommer ungen hem först skyndar hon sig den sista biten. Hon hoppar aldrig dit.
    const kommer = this.mammau < 1, fore = this.hemtid, t = kommer ? fore : (this.hemtid += DT), vid = (s: number) => fore < s && t >= s;
    const [hx] = d.hem, T = U.hem;
    // Ungen springer den sista biten själv.
    const [sx, sz] = d.mammas.at(-1)!, dx = sx - 1.5 - u.x, dz = sz + 0.75 - u.z, l = Math.hypot(dx, dz);
    if (t < T.gar && l > 0.05) (u.x += (dx / l) * Math.min(l, 2.6 * DT)), (u.z += (dz / l) * Math.min(l, 2.6 * DT)), (u.y = d.y), (u.vinkel = Math.atan2(dx, dz));
    if (kommer) return this.mammagar();
    if (t < T.nosar) m.pose = 'nosar', m.vandtill(Math.atan2(u.x - m.x, u.z - m.z));
    else if (t < T.gar) { const h = this.v.hundar[this.stor]; m.pose = 'star'; m.vandtill(Math.atan2(h.x - m.x, h.z - m.z)); }
    else if (t < T.slag[0] - 0.5) { const f = mjuk(klam((t - T.gar) / (T.slag[0] - 0.5 - T.gar), 0, 1)), [mx, mz] = d.mammas.at(-1)!; m.flytta(mx + (hx - 0.4 - mx) * f, mz + (d.mur.z + 2.1 - mz) * f, 'gar'); }
    else if (t < T.slag[1] + 0.5) m.pose = 'reser', m.vandtill(Math.PI);
    else { const f = mjuk(klam((t - T.slag[1] - 0.5) / 1.6, 0, 1)), [mx, mz] = d.mammas.at(-1)!; m.flytta(hx - 0.4 + (mx - hx + 0.4) * f, d.mur.z + 2.1 + (mz - d.mur.z - 2.1) * f, f < 1 ? 'gar' : 'sitter'); }
    T.slag.forEach((s, k) => {
      if (!vid(s)) return;
      this.murslag = k + 1;
      this.bygg.hand('fjall:slarmur', 0, d.y + 1.4, d.mur.z + 0.6, undefined, k);
      if (k < T.slag.length - 1) return;
      this.klar = true;
      this.mur.form.setEnabled(false);
      this.bygg.framsteg();
      this.bygg.hand('fjall:murfaller', 0, d.y + 1, d.mur.z);
    });
  }
  /** Ett steg på vägen runt sjön. */
  private mammagar() {
    const { d, mamma: m } = this, vag: P3[] = d.mammas.map(([x, z]) => [x, d.y, z]), l = vaglangd(vag), kvar = (1 - this.mammau) * l;
    const fart = this.hemtid ? Math.max(3, Math.min(U.mamma * 1.5, kvar * 3)) : U.mamma * Math.min(1, 0.25 + (1 - this.mammau) * 6);
    // Bitarna av vägen är olika långa. Den som skyndar sig springer ändå lika fort hela vägen.
    const u = (fart * DT) / l, [px, , pz] = kurva(vag, this.mammau + u), bit = this.hemtid ? (fart * DT) / Math.max(0.01, Math.hypot(px - m.x, pz - m.z)) : 1;
    this.mammau = Math.min(1, this.mammau + u * Math.min(3, bit));
    const [x, , z] = kurva(vag, this.mammau);
    m.flytta(x, z, this.mammau < 1 ? 'gar' : 'sitter');
  }
  /** När vägen är öppen går mamman tillbaka och sätter sig hos sin unge. */
  efterat() {
    if (!this.klar || this.hemtid > 30 || !this.hemtid) return;
    this.mammans();
  }

  // ---------- Datorns hund, och tassarna som visar vägen ----------
  mal(i: 0 | 1): Mal | null {
    const { d, unge: u } = this, h = this.v.hundar[i], o = this.v.hundar[i ? 0 : 1], till = ([x, z]: XZ, gor?: Mal['gor'], nara = 0.45): Mal => ({ x, z, gor, nara });
    if (this.klar || !this.mamma.lost) return null;
    if (this.hemtid) return till([i === this.stor ? -3.6 : -5, d.hem[1] + 1.2], undefined, 0.6);
    const kvar = this.slag.findIndex((s) => s < U.slag);
    if (i === this.stor) {
      if (u.lage === 'flaket') {
        const [mx, mz] = kvar >= 0 ? d.vallar[kvar].star : d.lyft, ute = d.tjock - 1.4;
        // Den håller sig på den tjocka isen till vänster, och går ut på tungorna först när den är mitt för.
        if (h.z > d.strand[1] + 0.4 && Math.abs(h.z - mz) > 0.8 && h.x > ute + 0.7) return till([ute, h.z + Math.sign(mz - h.z) * 0.3], undefined, 0.3);
        if (h.z > d.strand[1] - 0.6 && Math.abs(h.z - mz) > 0.8 && Math.hypot(h.x - mx, h.z - mz) > 1.6) return till([ute, Math.max(mz, d.strand[1] - 0.8)], undefined, 0.5);
        // Ett slag spräcker vallen. Det andra sparar den tills flaket är framme.
        return kvar >= 0 ? till([mx, mz], !this.slag[kvar] || this.flak.u > this.stopp - U.knuff * 0.7 ? 'skall' : undefined, 1) : till([mx, mz], this.glapp < U.nar * 0.8 ? 'skall' : undefined, 0.8);
      }
      if (u.lage === 'marken' || u.lage === 'rymmer') return { ...till([u.x + (h.x > u.x ? 0.9 : -0.9), u.z], u.lage === 'marken' ? 'skall' : undefined, 0.5) };
      return this.barhem(h);
    }
    // Har den lilla sprungit i förväg går den tillbaka genom valven, inte in i murarna bredvid.
    const m = this.lillas(h, o, kvar, till), forbi = d.valv.findLast((z) => h.z < z + 0.7 && m.z > z + 0.7);
    return forbi === undefined ? m : till(h.z < forbi - 0.9 && Math.abs(h.x) > 1 ? [0.3, forbi - 1.7] : [0.3, forbi + 1.5]);
  }
  private lillas(h: HundLage, o: HundLage, kvar: number, till: (p: XZ, gor?: Mal['gor'], nara?: number) => Mal): Mal {
    const { d, unge: u } = this;
    // Den lilla: ut på isen, bakom flaket.
    if (u.lage === 'flaket' || u.lage === 'lyfts') {
      const redo = kvar < 0 || Math.hypot(o.x - d.vallar[kvar].star[0], o.z - d.vallar[kvar].star[1]) < 7 || (this.flak.u > 1 && this.flak.u < this.stopp - 0.3);
      if (u.lage === 'lyfts' || this.glapp < 0.05) return till([d.stock.x + 0.2, d.kant.z[0] + 1.6]);
      const [sx, sz] = d.tungor[0], bakom = Math.hypot(h.x - sx, h.z - sz) < 1.2;
      if (!redo) return till(bakom ? [h.x, h.z] : [sx, sz + 0.3], undefined, 0.6);
      const [tx, tz] = this.riktning(), sida = h.x - this.flak.x, bak = (h.x - this.flak.x) * tx + (h.z - this.flak.z) * tz;
      return bak > -0.7 && Math.hypot(sida, h.z - this.flak.z) < 3 ? till([this.flak.x + 2.2, this.flak.z + 0.6], undefined, 0.3) : till([this.flak.x - tx * 1.35, this.flak.z - tz * 1.35], undefined, 0.35);
    }
    const nara = Math.hypot(o.x - h.x, o.z - h.z) < U.hors - 0.6;
    if (u.humor < U.ledsen + 0.12 && u.lage === 'mun') return nara ? { x: h.x, z: h.z, gor: 'skall', nara: 9 } : till([o.x + 1.4, o.z - 1.2], undefined, 0.6);
    if (!this.faller) return h.y > d.y + d.kant.h - 0.2 || h.z < d.kant.z[0] ? till([d.stock.x + 0.75, d.kant.z[0] - 0.7], 'skall', 1) : till([d.stock.x + 2, d.kant.z[0] - 0.8], undefined, 0.3);
    const nu = d.valv.findIndex((z) => o.z > z - 0.7);
    const mz = nu < 0 ? d.hem[1] + 0.6 : d.valv[nu] + 1.7, port = d.valv.find((z) => h.z > z - 1 && mz < z - 1);
    // Genom öppningen, inte in i isen bredvid.
    if (port !== undefined && h.y < d.y + 1) return h.z > port + 0.9 && Math.abs(h.x) > 1 ? till([0.6, port + 1.2], undefined, 0.4) : till([0.6, port - 1.7], undefined, 0.4);
    if (nu < 0) return till([d.hem[0] + 1.6, mz]);
    // Snön ska ner strax innan de kommer, varken för tidigt eller för sent.
    const lagom = o.z - d.valv[nu] < U.oppet * 0.62 * 3 && u.lage === 'mun';
    return till([2.6, mz], lagom && this.sno[nu] > 0.6 ? 'skall' : undefined, 0.5);
  }
  /** Den stora går hem med ungen: upp på bryggan, och under valven bara när snön är nere. */
  private barhem(h: HundLage): Mal {
    const { d } = this, { kant, stock } = d, fot = kant.z[0] + stock.langd;
    // Står den bredvid bryggan går den tillbaka till foten. Annars trycker den mot kanten i all evighet.
    if (h.z > kant.z[0] + 0.1) return this.stock < 1 || Math.abs(h.x - stock.x) > (h.z > fot - 0.4 ? 0.35 : stock.b / 2 + 0.1) ? { x: stock.x, z: fot + 0.7, nara: 0.25 } : { x: stock.x, z: kant.z[0] - 1, nara: 0.3 };
    const nu = d.valv.findIndex((z) => h.z > z - 0.7);
    if (nu < 0) return { x: d.hem[0], z: d.hem[1], nara: 0.3 };
    const z = d.valv[nu], l = h.z - z, hinner = this.sno[nu] < 0.1 && this.vantar[nu] > Math.max(0, l + 0.7) / 3.2 + 0.15;
    if (Math.abs(h.x) > 0.7 && l < 3.4) return { x: 0, z: z + 2.3, nara: 0.3 };
    return hinner || l < 0.6 ? { x: 0, z: z - 1.6, nara: 0.3 } : { x: 0, z: z + 1.9, nara: 0.3 };
  }
  /** Rakt fram längs rännan, för den som står bakom flaket och knuffar. Den hålls mitt bakom, annars glider den av den runda kanten. */
  private rakt(h: HundLage, langst: number, kant: number): XZ | null {
    const [tx, tz] = this.riktning(), dx = this.flak.x - h.x, dz = this.flak.z - h.z, l = Math.hypot(dx, dz), fram = dx * tx + dz * tz, sida = dx * -tz + dz * tx;
    if (l > U.flak + langst || fram < l * kant) return null;
    const x = tx - tz * sida * 0.9, z = tz + tx * sida * 0.9, n = Math.hypot(x, z) || 1;
    return [x / n, z / n];
  }
  /** Den som knuffar ungefär rätt får hjälp att knuffa rakt. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    if (i !== this.liten || !this.igang() || this.unge.lage !== 'flaket' || !h.paMarken || h.y > this.d.sjo + 0.3) return null;
    const [tx, tz] = this.riktning(), hart = Math.hypot(s.x, s.z), mot = this.rakt(h, 1, 0.4);
    return mot && hart > 0.3 && s.x * tx + s.z * tz > hart * 0.35 ? { ...s, x: mot[0] * hart, z: mot[1] * hart } : null;
  }
  /** Bakom flaket knuffar datorns hund på. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (i !== this.liten || !this.igang() || this.unge.lage !== 'flaket' || (this.flak.u >= this.stopp - 0.05 && this.stopp < this.langd && !this.lutar(this.v.hundar[i]))) return null;
    const mot = this.rakt(this.v.hundar[i], 0.95, 0.6);
    return mot && { ...s, x: mot[0], z: mot[1], hopp: 0, formaga: this.unge.radd > 0.4 ? 1 : 0 };
  }
  /** Med tassarna mot flaket kommer den ingenstans förrän vallen är borta, men den har inte kört fast. */
  trampar(i: 0 | 1) { return i === this.liten && this.igang() && this.lutar(this.v.hundar[i]); }
  runt(): [number, number, number][] {
    if (this.klar || !this.mamma.lost) return [];
    const { d } = this, h = this.v.hundar[this.liten], hal = this.v.hundar.some((q) => this.pasjon(q)) ? this.rutor.filter((q) => q.hal >= 0 && q.hal < U.fryser - 0.3 && Math.hypot(q.x - h.x, q.z - h.z) < 7).map((q): [number, number, number] => [q.x, q.z, U.ruta * 0.62]) : [];
    return [...(this.unge.lage === 'flaket' ? [[this.flak.x, this.flak.z, U.flak] as [number, number, number]] : []), ...hal, ...(this.unge.lage === 'marken' ? [[this.unge.x, this.unge.z, 0.4] as [number, number, number]] : []), ...(this.stock < 1 ? [[d.stock.x, d.kant.z[0] - 0.4, 0.3] as [number, number, number]] : [])];
  }
  /** Bara den lilla letar väg över den tunna isen. */
  vagg(i: 0 | 1, x: number, z: number) {
    return !this.klar && i === this.stor && this.pasjon({ x, z }) && this.tjockt(x, z) < 0.25;
  }
  losta() { return this.klar ? [this.d.id] : []; }
  glid(): [object, string[], number][] {
    return [[this.unge, ['x', 'y', 'z'], 0.35], [this.flak, ['x', 'z'], 0.2], [this as unknown as object, ['stock'], 0.2], [this.sno, this.sno.map((_, k) => `${k}`), 0.2]];
  }
}
