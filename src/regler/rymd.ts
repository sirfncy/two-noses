import { INST } from '../installningar';
import type { Mal } from './bana';
import { Doften, type Doftdata } from './doften';
import { Hoppbanan, type Hoppdata } from './hoppbanan';
import { Landaren, type Landardata } from './landaren';
import { Manbilen, type Bildata } from './manbilen';
import { Ljusstenar, type Ljusstendata } from './ljussten';
import { Mankrafter, type Kraftdata } from './mankrafter';
import { Meteorerna, type Regndata } from './meteorerna';
import { Planet, type Planetdata } from './planet';
import { klam, mjuk, mot, runtom, vrid, type H, type P2, type P3 } from './rymdtal';
import { Skallbro, type Brodata } from './skallbro';
import { Stjarnan, type Stjarndata } from './stjarnan';
import { Stjarnsvans, type Svansdata } from './stjarnsvans';
import { STILLA, type Styrning } from './styrning';
import { Svavsten, type Stendata } from './svavsten';
import { Tefat, type Tefatdata } from './tefat';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Reglerna som bara månen har: att singla ner och bäras upp igen, blåset ur månvarelsernas hål och skallet som syns som en ring av ljus.
 * Stenarna som svävar, svansen av stjärnstoff, bron av skall, planeten, stjärnan och doften av hemma har egna filer. Den här håller ihop dem.
 */
const { rymd: I, steg: DT } = INST;
/** En pall för ett litet stjärnbarn. Tills det vaknar sover det någon annanstans, se `Mankrafter.plats`. */
export interface Lyktdata { id: string; x: number; y: number; z: number; r: number }
export interface Rymddata {
  landare: Landardata;
  bil: Bildata;
  regn: Regndata;
  hopp: Hoppdata;
  stenar: Stendata[];
  lyktor: Lyktdata[];
  kraft: Kraftdata;
  svansar: Svansdata[];
  bro: Brodata;
  planet: Planetdata;
  tefat: Tefatdata;
  stjarna: Stjarndata;
  ljusstenar: Ljusstendata;
  doft: Doftdata;
  /** Hålet som det blåser ur när en månvarelse dyker ner i sitt. */
  blas: { varelse: number; x: number; z: number; r: number; topp: number };
  ost: { x: number; z: number; r: number };
  boll: { x: number; z: number; yta: [x0: number, x1: number, z0: number, z1: number] };
  varelser: [x: number, z: number][];
  /** Runda saker som skallet studsar mot och hundarna går runt: raketen och kullarna. */
  runda: [x: number, z: number, r: number][];
  /** Kratrarna som man hoppar över, från kant till kant. */
  kratrar: [fram: number, bak: number][];
  /** Alla kanter tvärs över banan där det går att ramla ner: åt vilket håll marken ligger, och hur högt. */
  kanter: [z: number, mark: number, topp: number][];
  /** Svävande öar där man är trygg, som mitt på marken. */
  oar: [x: number, topp: number, z: number, r: number][];
  /** Guldbenet som hänger under en ballong: numret på benet, stenen och hur långt under den det hänger. */
  hangben: { nr: number; sten: string; ner: number };
}

/** En ring av ljus som svävar iväg åt det håll Echo tittar. */
export interface Skallring { nr: number; x: number; y: number; z: number; d: P3; t: number; studs: number; /** Glider längs kraterns vägg, medurs eller moturs. */ langs: number; /** Tonar bort i förtid. */ slut: boolean; /** Den senaste saken den studsade mot. */ sist: string; /** Följer jättestenen ända fram. */ jakt?: boolean }
/** Hunden singlar ner i en krater, landar mjukt och bärs upp av en virvel. */
export interface Virvel { t: number; fran: P3; ner: [number, number]; /** Dit den bärs. En sten kan röra sig under tiden. */ till: () => P3; /** Faller fritt, så här fort från början, tills virveln fångar den så långt ner. */ djupt?: { fart: number; djup: number; tid: number } }
/** Hur långt ner hunden kommer, hur länge den faller och hur många sekunder den har varit på väg upp. */
export const virveltal = ({ t, djupt }: Virvel) => { const { ner, vila, djup } = I.fall, tid = djupt?.tid ?? ner; return { djup: djupt?.djup ?? djup, ner: tid, upp: t - tid - vila }; };

/** Hur mycket åt sidan en punkt ligger, sett från hundens nos. */
const vidsidan = (h: HundLage, p: P3) => Math.abs(vrid(h.vinkel, Math.atan2(p[0] - h.x, p[2] - h.z)));

export class Rymd implements Tillagg {
  readonly stenar: Svavsten[];
  readonly svansar: Stjarnsvans[];
  readonly ringar: Skallring[] = [];
  /** Lyktorna som har vaknat. */
  readonly vakna = new Set<string>();
  readonly virvel: [Virvel | null, Virvel | null] = [null, null];
  /** Simmar med tassarna i luften just nu. */
  readonly simmar: [boolean, boolean] = [false, false];
  readonly landaren: Landaren;
  readonly bilen: Manbilen;
  readonly regnet: Meteorerna;
  readonly hopp: Hoppbanan;
  readonly bro: Skallbro;
  readonly planet: Planet;
  readonly tefat: Tefat;
  readonly stjarnan: Stjarnan;
  readonly krafter: Mankrafter;
  readonly ljusstenar: Ljusstenar;
  readonly doften: Doften;
  /** Osten: hur många tuggor var och en har tagit. */
  readonly ost = { bett: [0, 0] as [number, number], klar: false };
  /** Sekunder kvar som den som tog en tugga vänder sig mot osten. */
  private readonly tuggar: [number, number] = [0, 0];
  private ostkropp: Kroppen;
  readonly boll: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number };
  /** Månvarelserna: sekunder kvar som de gömmer sig. */
  readonly radda: number[];
  /** Sekunder kvar som det blåser ur hålet, och tills varelsen har hämtat andan och kan göra det igen. */
  blaser = 0;
  private andas = 0;
  /** Hundarna som bärs av blåset. */
  readonly bars: [boolean, boolean] = [false, false];
  readonly echo: H;
  readonly kada: H;
  /** Antal steg sedan start, så att bilden kan räkna ut mellanlägena. */
  antal = 0;
  private simkvar: [number, number] = [0, 0];
  private trygg: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  private ringNr = 0;

  constructor(readonly v: Varld, readonly bygg: Byggare, readonly d: Rymddata) {
    this.echo = v.med('skall');
    this.kada = v.med('klibb');
    this.stenar = d.stenar.map((s) => { const h = s.hiss ?? s.r; return new Svavsten(s, bygg.rund(s.x, Svavsten.hojd(s) + h, s.z, s.r, h * 2, !s.ballong)); });
    this.svansar = d.svansar.map((s) => new Stjarnsvans(s));
    for (const l of d.lyktor) if (bygg.lost(l.id)) this.vakna.add(l.id);
    for (const q of this.svansar) if (bygg.lost(q.s.id)) (q.klar = true), (q.nu = q.s.stopp.length - 1), (q.hall = -1);
    this.landaren = new Landaren(this, d.landare);
    this.bilen = new Manbilen(this, d.bil);
    this.regnet = new Meteorerna(this, d.regn);
    this.hopp = new Hoppbanan(this, d.hopp);
    this.bro = new Skallbro(this, d.bro);
    this.planet = new Planet(this, d.planet);
    this.tefat = new Tefat(this, d.tefat);
    this.stjarnan = new Stjarnan(this, d.stjarna);
    this.krafter = new Mankrafter(this, d.kraft);
    this.ljusstenar = new Ljusstenar(this, d.ljusstenar);
    this.doften = new Doften(this, d.doft);
    this.ostkropp = bygg.rund(d.ost.x, d.ost.r * 1.9, d.ost.z, d.ost.r * 0.92, d.ost.r * 1.9, true);
    this.boll = { x: d.boll.x, y: 0.5, z: d.boll.z, vx: 0, vy: 0, vz: 0, r: 0.5 };
    this.radda = d.varelser.map(() => 0);
  }
  sten(id: string) {
    return this.stenar.find((q) => q.s.id === id)!;
  }
  svans(id: string) {
    return this.svansar.find((q) => q.s.id === id)!;
  }
  /** Går den att använda? Svansen kommer fram när dess lykta har vaknat. */
  framme(q: Stjarnsvans) {
    return !q.s.lykta || this.vakna.has(q.s.lykta);
  }
  losta() {
    return [...this.landaren.losta(), ...this.bilen.losta(), ...this.regnet.losta(), ...this.hopp.losta(), ...this.vakna, ...this.svansar.filter((q) => q.klar && !q.s.extra).map((q) => q.s.id), ...(this.bro.lage === 'klar' ? [this.bro.d.id] : []), ...this.planet.losta(), ...this.tefat.losta(), ...this.krafter.losta(), ...this.stjarnan.losta(), ...this.ljusstenar.losta()];
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: H, s: Styrning) {
    if (h.bubbla > 0) return this.hamtas(i), false;
    if (h.lutar !== undefined && !this.planet.pa[i] && !h.ombord) h.lutar = h.over = undefined;
    if (this.virvel[i]) return this.singla(h, i), true;
    if (this.bars[i]) return this.blas(h, i, s), true;
    if (this.krafter.styr(h, i, s)) return true;
    const svans = this.svansar.find((q) => q.s.id === h.ombord);
    if (svans) return svans.styr(this.v, h, i, s, this.bygg.hand), true;
    if (this.landaren.styr(h, i, s) || this.bilen.styr(h, i, s) || this.regnet.styr(h, i, s) || this.hopp.styr(h, i, s) || this.bro.styr(h) || this.planet.styr(h, i, s) || this.tefat.styr(h, i, s) || this.stjarnan.styr(h, i, s) || this.doften.styr(h, i, s)) return true;
    if (h.fast && this.stenar.some((q) => q.s.id === h.fast)) return this.dra(h, i, s), true;
    if (h.paMarken) {
      const hiss = this.stenar.find((q) => Math.abs(q.vy) > 0.03 && q.under(h));
      if (hiss && !s.hopp) return this.aker(h, i, s, hiss), true;
      if (h.y > -0.1) this.minns(h, i);
    } else if (h.y < I.fall.fran && !this.hopp.over(h) && this.djupt(h.x, h.z)) this.borjaSingla(h, i);
    return !!this.virvel[i];
  }
  /** En bubbla bär hunden till vännen. Då släpper allt som höll i den, annars drar det tillbaka den när bubblan har spruckit. */
  private hamtas(i: H) {
    this.virvel[i] = null;
    this.bars[i] = false;
    this.regnet.kast[i] = null;
    this.hopp.hamtas(i);
    this.planet.hamtas(i);
  }
  /** Den senaste trygga platsen, en bit in från kanten. Dit bärs den som har singlat ner. */
  private minns(h: HundLage, i: H) {
    const b = this.v.bana.block.find((q) => q.typ === 'mark' && Math.abs(h.y - q.topp) < 0.3 && Math.abs(h.x - q.x) < q.b / 2 - 0.5 && Math.abs(h.z - q.z) < q.d / 2 - 0.8);
    const o = this.d.oar.find(([x, topp, z, r]) => Math.abs(h.y - topp) < 0.6 && Math.hypot(h.x - x, h.z - z) < r - 0.5);
    if (b) this.trygg[i] = [h.x, b.topp, h.z];
    else if (o) this.trygg[i] = [h.x, o[1], h.z];
  }
  /** Är det en krater här? */
  djupt(x: number, z: number) {
    const y = this.bygg.golv(x, 0.5, z);
    return y === null || y < -2;
  }
  private borjaSingla(h: HundLage, i: H) {
    const sakta = (v: number) => klam(v, -7, 7) * I.fall.ner * 0.35, till: [number, number] = [h.x + sakta(h.vx), h.z + sakta(h.vz)];
    this.fanga(h, i, undefined, this.ljusstenar.hem(h, i) ?? this.over(h, i), this.djupt(...till) ? till : undefined);
  }
  /** Så många gånger var och en har hoppat för kort över en krater. */
  readonly korta: [number, number] = [0, 0];
  /** Efter några försök bär virveln hunden till andra sidan i stället. */
  private over(h: HundLage, i: H): (() => P3) | undefined {
    const q = this.d.kratrar.find(([nara, bort]) => h.z < nara && h.z > bort && this.trygg[i][2] > nara), { x } = h;
    if (!q || ++this.korta[i] < I.fall.over) return;
    this.korta[i] = 0;
    return () => [x, 0, q[1] - 1.2];
  }
  /** Virveln tar hand om hunden och bär den till sin senaste trygga plats, eller dit `till` säger. */
  fanga(h: HundLage, i: H, djupt?: Virvel['djupt'], till?: () => P3, ner: [number, number] = [h.x, h.z]) {
    const hem = this.trygg[i];
    this.virvel[i] = { t: 0, fran: [h.x, h.y, h.z], ner, till: till ?? (() => hem), djupt };
    Object.assign(h, { fast: '', knuffar: false, paMarken: false });
    this.bygg.hand('rymd:singlar', h.x, h.y, h.z, i);
  }
  private singla(h: HundLage, i: H) {
    const q = this.virvel[i]!, F = I.fall, { ner, djup, upp: fore } = virveltal(q), forr = h.y;
    q.t += DT;
    const f = q.t / ner, upp = (fore + DT) / F.upp;
    if (f < 1) {
      // Den som faller fritt bromsas mjukt in av virveln. I en krater singlar den ner som ett löv.
      const s = 1 - (1 - f) * (1 - f), y = q.djupt ? q.fran[1] + (-djup - q.fran[1]) * mjuk(f) + q.djupt.fart * ner * f * (1 - f) ** 2 : q.fran[1] + (-djup - q.fran[1]) * mjuk(f * 0.92 + 0.08);
      Object.assign(h, { x: q.fran[0] + (q.ner[0] - q.fran[0]) * s, z: q.fran[2] + (q.ner[1] - q.fran[2]) * s, y });
    } else if (upp < 1) {
      if (fore + F.vila < 0) this.bygg.hand('rymd:stoft', h.x, -djup, h.z, i);
      if (upp > 0 && fore <= 0) this.bygg.hand('rymd:virvel', h.x, -djup, h.z, i);
      const s = mjuk(upp), y = mjuk(Math.min(1, upp * 1.35)), till = q.till();
      Object.assign(h, { x: q.ner[0] + (till[0] - q.ner[0]) * s, z: q.ner[1] + (till[2] - q.ner[1]) * s, y: -djup + (till[1] + djup) * y + Math.sin(klam(upp, 0, 1) * Math.PI) * 0.9 });
    } else {
      const [x, y, z] = q.till();
      this.virvel[i] = null;
      Object.assign(h, { x, y, z, paMarken: true, vx: 0, vy: 0, vz: 0 });
      return this.bygg.hand('rymd:uppe', h.x, h.y, h.z, i);
    }
    Object.assign(h, { vx: 0, vz: 0, vy: ((h.y - forr) / DT) * 0.6, paMarken: false });
  }
  kraft(i: H) {
    return this.krafter.kraft(i);
  }
  latt(h: HundLage, i: H, s: Styrning) {
    if (h.paMarken) this.simkvar[i] = I.sim.tid;
    const nu = !!s.hallerHopp && !this.v.auto[i] && !h.paMarken && h.vy < I.sim.fran && this.simkvar[i] > 0;
    if (nu) this.simkvar[i] -= DT;
    this.simmar[i] = nu;
    return this.regnet.latt(h, i) ?? (nu ? I.sim.latt : 1);
  }
  /** Går i egen fart, och aldrig ut över en kant. */
  ga(h: HundLage, i: H, mx: number, mz: number) {
    const f = Math.min(1, DT * 12), r = this.v.typer[i].kropp.radie;
    h.vx += (mx - h.vx) * f;
    h.vz += (mz - h.vz) * f;
    const fram = Math.hypot(h.vx, h.vz) || 1, kant = this.bygg.golv(h.x + (h.vx / fram) * r, h.y + 0.4, h.z + (h.vz / fram) * r);
    if (kant === null || kant < h.y - 0.6) h.vx = h.vz = 0;
    const m = this.bygg.glid(i, h.vx * DT, 0, h.vz * DT);
    (h.x += m.x), (h.z += m.z), (h.y += m.y);
    h.paMarken = true;
  }
  /** Finns det något under tassarna? */
  private star(h: HundLage, i: H) {
    const r = this.v.typer[i].kropp.radie * 0.75;
    return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([x, z]) => (this.bygg.golv(h.x + x, h.y + 0.4, h.z + z) ?? -99) > h.y - 0.4);
  }
  /** Kåda går med stenen på släp. Står han stilla vänder han rumpan mot den. */
  private dra(h: HundLage, i: H, s: Styrning) {
    const q = this.sten(h.fast);
    this.bygg.knapp(i, s);
    // Stod han på den och den gled undan faller han ner, i stället för att bli hängande i luften.
    if (!h.hallerFormaga || !this.star(h, i)) return void (h.fast = '');
    const l = Math.hypot(s.x, s.z), k = l > 1 ? 1 / l : 1, dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || 1;
    let mx = s.x * k * I.sten.fart, mz = s.z * k * I.sten.fart;
    // En ballong går inte att dra med sig, och svansen räcker inte hur långt som helst.
    const langst = q.s.ballong ? 4.5 : INST.forma.radie - 0.3, ut = (mx * dx + mz * dz) / d;
    if (d > langst && ut > 0) (mx -= (dx / d) * ut), (mz -= (dz / d) * ut);
    this.ga(h, i, mx, mz);
    // Stenen som glider på plats knuffar honom mjukt åt sidan i stället för att gå igenom honom.
    const trangt = q.s.ballong ? 0 : q.s.r + this.v.typer[i].kropp.radie + 0.12 - Math.hypot(h.x - q.x, h.z - q.z);
    if (trangt > 0) {
      const p = this.bygg.glid(i, (dx / d) * Math.min(trangt, 6 * DT), 0, (dz / d) * Math.min(trangt, 6 * DT));
      (h.x += p.x), (h.z += p.z);
    }
    h.vinkel += vrid(h.vinkel, l > 0.15 ? Math.atan2(s.x, s.z) : Math.atan2(dx, dz)) * Math.min(1, DT * 10);
  }
  /** Ovanpå en sten som stiger eller sjunker. Den bär hunden med sig. */
  private aker(h: HundLage, i: H, s: Styrning, q: Svavsten) {
    this.bygg.knapp(i, s);
    const l = Math.max(1, Math.hypot(s.x, s.z)), x = h.x + (s.x / l) * 4 * DT, z = h.z + (s.z / l) * 4 * DT;
    // Av går det bara när man är uppe eller nere.
    const kan = Math.hypot(x - q.x, z - q.z) < q.s.r - 0.1;
    Object.assign(h, { x: kan ? x : h.x, z: kan ? z : h.z, y: q.topp, vx: kan ? (s.x / l) * 4 : 0, vz: kan ? (s.z / l) * 4 : 0, vy: 0, paMarken: true });
    if (l > 0.2 && Math.hypot(s.x, s.z) > 0.15) h.vinkel += vrid(h.vinkel, Math.atan2(s.x, s.z)) * Math.min(1, DT * 12);
  }

  // ---------- Månvarelserna och blåset ----------
  private skram(n: number, nara: boolean) {
    const [x, z] = this.d.varelser[n], { blas } = this.d;
    // Den dyker redan när ringen flyger förbi. Skallet på nära håll räknas ändå, annars händer inget för den som skäller i jämn takt.
    const blaser = nara && n === blas.varelse && this.andas <= 0;
    if (this.radda[n] > 0 && !blaser) return;
    this.radda[n] = I.hyss.dyker;
    this.bygg.hand('rymd:dyker', x, 0.4, z, undefined, n);
    // Den som blir riktigt skrämd dyker så djupt att det pyser ur hålet bredvid.
    if (blaser) (this.andas = I.hyss.dyker), (this.blaser = I.blas.tid), this.bygg.hand('rymd:blas', blas.x, 0.2, blas.z);
  }
  private blaset() {
    const { x, z, r, topp } = this.d.blas;
    this.andas -= DT;
    if (this.blaser <= 0) return;
    this.blaser -= DT;
    this.v.hundar.forEach((h, n) => {
      const i = n as H;
      if (this.bars[i] || h.ombord || h.fast || h.bubbla > 0 || Math.hypot(h.x - x, h.z - z) > r || h.y > topp) return;
      this.bars[i] = true;
      this.bygg.lyft(i);
      Object.assign(h, { paMarken: false, vy: 0, knuffar: false });
      this.bygg.hand('rymd:lyfts', h.x, h.y, h.z, i);
    });
  }
  /** Mitt i blåset: upp som en fjäder, och fri så fort man är över kanten. */
  private blas(h: HundLage, i: H, s: Styrning) {
    const { x, z, r, topp } = this.d.blas, upp = topp + 1.3 - h.y;
    h.vy += (klam(upp * 5, 0, I.blas.fart) - h.vy) * Math.min(1, DT * 9);
    const over = h.y > topp + 0.15, l = Math.max(1, Math.hypot(s.x, s.z)), mx = (s.x / l) * (over ? 7 : 3), mz = (s.z / l) * (over ? 7 : 3), f = Math.min(1, DT * 8);
    h.vx += (mx + (over ? 0 : (x - h.x) * 3) - h.vx) * f;
    h.vz += (mz + (over ? 0 : (z - h.z) * 3) - h.vz) * f;
    const m = this.bygg.glid(i, h.vx * DT, h.vy * DT, h.vz * DT);
    (h.x += m.x), (h.y += m.y), (h.z += m.z);
    h.paMarken = false;
    if (Math.hypot(s.x, s.z) > 0.15) h.vinkel += vrid(h.vinkel, Math.atan2(s.x, s.z)) * Math.min(1, DT * 10);
    if (upp < 0.12 || Math.hypot(h.x - x, h.z - z) > r + 0.9 || (this.blaser <= 0 && h.vy < 0.6)) (this.bars[i] = false), (h.vy = Math.min(h.vy, 1.5));
  }

  /**
   * Det bilden ritar rakt av och som ska glida mellan stegen. Allt som bär hundarna har redan sina mellanlägen i bilden (`Jamn` i `rymdform.ts`): bilen, vagnen, stenarna, planeten, tefatet och stjärnan.
   * En tid som just har börjat om får vara, annars far den baklänges i en bild.
   */
  glider(): [object, string[]][] {
    const { landaren, bilen, regnet, stjarnan, doften, ljusstenar } = this, tider = [landaren, bilen, stjarnan, ...this.virvel, bilen.virvel].filter((q): q is NonNullable<typeof q> => !!q && q.t > 1.5 * DT);
    const lista = (q: number[]): [object, string[]] => [q, q.flatMap((t, n) => (t > 1.5 * DT ? [`${n}`] : []))];
    return [...this.krafter.glider(), ...tider.map((q): [object, string[]] => [q, ['t']]), ...(doften.t > 1.5 * DT ? [[doften, ['t', 'tass', 'ligger']] as [object, string[]]] : []), ...(regnet.traff.sen > 1.5 * DT ? [[regnet.traff, ['sen']] as [object, string[]]] : []), lista(doften.lagd), lista(ljusstenar.tand), [ljusstenar.upp, ljusstenar.upp.map((_, n) => `${n}`)]];
  }

  // ---------- Handlingsknappen ----------
  handling(h: HundLage, i: H) {
    // Med taket på ryggen håller han bara emot.
    if (i === this.kada && this.regnet.uppe) return null;
    const egen = this.krafter.handling(h, i) ?? this.landaren.handling(h, i) ?? this.bilen.handling(h, i) ?? this.regnet.handling(h, i) ?? this.hopp.handling(h, i) ?? this.planet.handling(h, i) ?? this.tefat.handling(h, i) ?? this.stjarnan.handling(h, i);
    if (egen) return { typ: 'egen' as const, id: egen };
    for (const q of this.svansar) {
      const [x, y, z] = q.plats(i);
      if (this.framme(q) && q.f < 0 && !q.tag[i] && Math.abs(h.y - y) < 0.7 && Math.hypot(h.x - x, h.z - z) < 1.5) return { typ: 'egen' as const, id: q.s.id };
    }
    const { x, z, r } = this.d.ost;
    if (!this.ost.klar && this.ost.bett[i] < I.hyss.ost && h.y < 0.6 && Math.hypot(h.x - x, h.z - z) < r + 1) return { typ: 'egen' as const, id: 'osten' };
    return null;
  }
  /** Ett bett i något. Hunden vänder sig dit mjukt i egna regler, så här hugger den bara till. */
  hugg(h: HundLage, i: H, [x, y, z]: P3) {
    h.antalBett = (h.antalBett ?? 0) + 1;
    this.bygg.hand('bett', x, y, z, i);
  }
  gor(h: HundLage, i: H, id: string) {
    const svans = this.svansar.find((q) => q.s.id === id);
    if (svans) {
      svans.ta(h, i);
      return this.bygg.hand('rymd:tar', h.x, h.y + 0.8, h.z, i);
    }
    if (id === 'osten') {
      const { x, z } = this.d.ost;
      this.ost.bett[i]++;
      this.tuggar[i] = 0.3;
      this.hugg(h, i, [x, 0.8, z]);
      this.bygg.hand('rymd:nafs', x, 0.8, z, i, this.ost.bett[0] + this.ost.bett[1]);
      if (this.ost.bett.every((n) => n >= I.hyss.ost)) (this.ost.klar = true), this.ostkropp.form.setEnabled(false), this.bygg.hand('rymd:manskara', x, 1.4, z);
      return;
    }
    this.krafter.gor(h, i, id) || this.landaren.gor(h, i, id) || this.bilen.gor(h, i, id) || this.regnet.gor(h, i, id) || this.hopp.gor(h, i, id) || this.planet.gor(h, i, id) || this.tefat.gor(h, i, id) || this.stjarnan.gor(h, i, id);
  }
  grepp() {
    // Datorns Kåda härmar gärna vännens tryck. Då ska han inte råka ta tag i en sten som han inte behöver.
    const dator = this.antal - this.datorn.nr < 2;
    return [...this.stenar.filter((q) => this.gar(q) && (!dator || q.halls || this.behovs(q))).map((q) => ({ id: q.s.id, x: q.x, z: q.z, r: q.s.r * 0.6 })), ...this.landaren.grepp(), ...this.hopp.grepp(), ...this.bro.grepp()];
  }
  /** Går stenen att ta tag i? De i kratern väntar på sin tur. */
  gar(q: Svavsten) {
    return !q.fardig && q.loss <= 0 && (q.s.nar === undefined || (this.stjarnan.vaken === q.s.nar && this.stjarnan.redo));
  }

  // ---------- Skallet som syns ----------
  formaga(h: HundLage, i: H, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || this.planet.pa[i]) return;
    // I landaren hörs det bara inne i kapseln.
    if (h.ombord === this.landaren.d.id) return;
    if (h.ombord === this.bilen.d.id) return this.bilen.skall();
    const mal = this.siktmal(h);
    // Den som gång på gång skäller åt fel håll behöver inte sikta lika noga.
    this.felriktat = mal.length && mal.every((p) => vidsidan(h, p) > this.sikta) ? this.felriktat + 1 : Math.max(0, this.felriktat - 1);
    this.ringar.push(this.nyRing(h));
    this.bygg.hand('rymd:ring', h.x + Math.sin(h.vinkel) * 0.6, h.y + I.ring.hojd, h.z + Math.cos(h.vinkel) * 0.6, i);
    this.d.varelser.forEach(([x, z], k) => Math.hypot(x - h.x, z - h.z) < INST.forma.radie && this.skram(k, true));
    if (h.ombord === this.tefat.d.id) this.tefat.skall();
  }
  private felriktat = 0;
  /** Hur mycket snett det går att skälla och ändå träffa. */
  private get sikta() {
    return I.ring.sikta + 0.4 * this.felriktat;
  }
  /** En ring rakt fram från hunden. Siktar man nästan rätt hjälper den till med det sista. Mot jättestenen är det bara platsen som avgör, inte vart han tittar. */
  nyRing(h: HundLage): Skallring {
    const y = h.y + I.ring.hojd, jatten = this.regnet.siktmal(h), mal = jatten.length ? { p: jatten[0] } : this.siktmal(h).map((p) => ({ p, v: vidsidan(h, p) })).filter((q) => q.v < this.sikta).sort((a, b) => a.v - b.v)[0];
    const d: P3 = mal ? mot([h.x, y, h.z], mal.p) : [Math.sin(h.vinkel), 0, Math.cos(h.vinkel)];
    return { nr: this.ringNr++, x: h.x + d[0] * 0.55, y: y + d[1] * 0.55, z: h.z + d[2] * 0.55, d, t: 0, studs: 0, langs: 0, slut: false, sist: '', jakt: !!mal && jatten.includes(mal.p) };
  }
  /** Vägen som ett skall skulle ta just nu, för prickarna som visar den. */
  spa(h: HundLage): P3[] {
    const nr = this.ringNr, q = this.nyRing(h), ut: P3[] = [];
    this.ringNr = nr;
    for (let n = 0; n < 330 && !q.slut && q.t < I.ring.tid; n++) {
      this.flyttaRing(q, false);
      if (n % 5 === 4) ut.push([q.x, q.y, q.z]);
    }
    return ut;
  }
  /** Det som skallet gärna träffar, sett från hunden. */
  private siktmal(h: HundLage): P3[] {
    const ut = [...this.stjarnan.siktmal(h)], kada = this.v.hundar[this.kada];
    for (const l of this.d.lyktor) if (!this.vakna.has(l.id) && this.krafter.sikt(l, h)) ut.push(this.krafter.plats(l));
    if (this.bro.vidKanten && Math.hypot(kada.x - h.x, kada.z - h.z) < 12) ut.push([kada.x, h.y + I.ring.hojd, kada.z]);
    return ut;
  }
  /** Ett steg för en ring. Samma väg räknas ut i förväg för prickarna. Då är `pa` falskt, och inget händer på riktigt. */
  flyttaRing(q: Skallring, pa: boolean) {
    const R = I.ring;
    q.t += DT;
    if (this.stjarnan.langsVaggen(q, pa)) return;
    const jatten = q.jakt ? this.regnet.jattens() : null;
    if (jatten) q.d = mot([q.x, q.y, q.z], jatten);
    (q.x += q.d[0] * R.fart * DT), (q.y += q.d[1] * R.fart * DT), (q.z += q.d[2] * R.fart * DT);
    if (q.slut || this.bro.fanga(q, pa)) return;
    if (pa && this.regnet.ringen(q)) return void (q.slut = true);
    for (const l of this.d.lyktor) {
      const [x, y, z] = this.krafter.plats(l), vaket = this.vakna.has(l.id);
      if (Math.abs(q.y - y) < (vaket ? 1.6 : 1) && Math.hypot(q.x - x, q.z - z) < l.r + R.r && q.sist !== l.id) {
        // Ett helt skal av kristall släpper inte in något ljud.
        if (vaket || !this.krafter.hor(l)) return this.studsa(q, x, z, l.id, pa);
        q.slut = true;
        if (pa) this.vack(l);
        return;
      }
    }
    for (const s of this.stenar) {
      if (q.sist === s.s.id || Math.abs(q.y - s.y) > (s.s.hiss ?? s.s.r) + R.r || Math.hypot(q.x - s.x, q.z - s.z) > s.s.r + R.r * 0.6 || q.d[0] * (s.x - q.x) + q.d[2] * (s.z - q.z) < 0) continue;
      this.studsa(q, s.x, s.z, s.s.id, pa);
      if (s.stilla && s.s.mot) (q.d = mot([q.x, q.y, q.z], s.s.mot)), (q.t = Math.min(q.t, R.tid * 0.25));
      else if (pa && !s.s.ballong) (s.vx -= q.d[0] * 1.6), (s.vz -= q.d[2] * 1.6);
      if (pa) s.stot = 0.5;
      return;
    }
    for (const [x, z, r] of this.d.runda)
      if (Math.hypot(q.x - x, q.z - z) < r + R.r * 0.5 && q.sist !== `${x}`) return this.studsa(q, x, z, `${x}`, pa);
    // En klippa tvärs över vägen stoppar den.
    if (pa && q.t > 0.05 && (this.bygg.golv(q.x, q.y + 4, q.z) ?? -9) > q.y + 0.6 && this.v.bana.block.some((b) => b.typ === 'mark' && b.topp > q.y && Math.abs(q.z - b.z) < b.d / 2)) return void (q.slut = true);
    this.stjarnan.traffar(q, pa);
  }
  private vack(l: Lyktdata) {
    const sov = this.krafter.plats(l);
    this.vakna.add(l.id);
    this.bygg.hand('rymd:lykta', ...sov);
    this.bygg.framsteg();
  }
  /** Ballongen sliter sig ur svansen, och Kåda far upp en bit med den. Har skallet redan studsat på den väntar den tills ljuset är framme. Är Echo med får de längre tid på sig nästa gång. */
  private slitsLoss(q: Svavsten) {
    const h = this.v.hundar[this.kada], echo = this.v.hundar[this.echo];
    q.loss = I.sten.igen;
    if (Math.hypot(echo.x - q.x, echo.z - q.z) < 16) q.missar++;
    Object.assign(h, { fast: '', vy: I.sten.rycker, paMarken: false });
    this.bygg.lyft(this.kada);
    this.bygg.hand('rymd:sliter', q.x, q.y, q.z, this.kada);
  }
  /** Stenen har gjort sitt. Då släpper Kåda den, och den går inte att ta igen. */
  undan(q: Svavsten) {
    q.fardig = true;
    if (q.halls) this.v.hundar[this.kada].fast = '';
  }
  /** Mot något runt: ut igen åt andra hållet, som ljus mot en kula. */
  studsa(q: Skallring, x: number, z: number, id: string, pa: boolean) {
    const nx = q.x - x, nz = q.z - z, l = Math.hypot(nx, nz) || 1, k = (2 * (q.d[0] * nx + q.d[2] * nz)) / (l * l);
    if (k < 0) q.d = [q.d[0] - k * nx, 0, q.d[2] - k * nz];
    const s = Math.hypot(...q.d) || 1;
    q.d = [q.d[0] / s, q.d[1] / s, q.d[2] / s];
    q.sist = id;
    q.studs++;
    if (pa) this.bygg.hand('rymd:studs', q.x, q.y, q.z, undefined, q.studs);
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const { hand, framsteg } = this.bygg;
    this.antal++;
    this.blaset();
    for (const q of this.stenar) q.steg(this.v, this.kada, q.s.nar === undefined ? null : this.stjarnan.inne), q.spand >= 1 && !this.ringar.some((p) => !p.slut && p.studs > 0) && this.slitsLoss(q);
    for (const q of this.svansar) q.steg(this.v, hand, framsteg);
    for (const q of this.ringar) this.flyttaRing(q, true);
    for (const q of this.ringar) if (q.slut) q.t = Math.max(q.t, I.ring.tid);
    for (let n = this.ringar.length; n--; ) if (this.ringar[n].t > I.ring.tid + I.ring.bort) this.ringar.splice(n, 1);
    this.landaren.steg();
    this.bilen.steg(styr);
    this.regnet.steg();
    this.hopp.steg();
    this.bro.steg();
    this.planet.steg(styr);
    this.tefat.steg(styr);
    this.stjarnan.steg(styr);
    this.krafter.steg();
    this.ljusstenar.steg();
    this.doften.steg(styr);
    this.bollen();
    this.taHangben();
    this.tuggar.forEach((kvar, i) => {
      if (kvar <= 0) return;
      const h = this.v.hundar[i];
      this.tuggar[i] -= DT;
      h.vinkel += vrid(h.vinkel, Math.atan2(this.d.ost.x - h.x, this.d.ost.z - h.z)) * Math.min(1, DT * 14);
    });
    this.radda.forEach((_, n) => {
      this.radda[n] = Math.max(0, this.radda[n] - DT);
      const [x, z] = this.d.varelser[n];
      if (this.ringar.some((q) => Math.hypot(q.x - x, q.z - z) < 1.3) || this.v.hundar.some((h) => h.y < 1.5 && Math.hypot(h.x - x, h.z - z) < 1.1)) this.skram(n, false);
    });
  }
  private bollen() {
    const b = this.boll, [x0, x1, z0, z1] = this.d.boll.yta;
    this.v.hundar.forEach((h, i) => {
      const dx = b.x - h.x, dz = b.z - h.z, l = Math.hypot(dx, dz) || 1;
      if (l > b.r + this.v.typer[i].kropp.radie + 0.12 || b.y - b.r > h.y + this.v.typer[i].kropp.hojd || h.ombord) return;
      const f = Math.max(2.5, Math.hypot(h.vx, h.vz) * 0.95);
      Object.assign(b, { vx: (dx / l) * f, vz: (dz / l) * f, vy: 3.2 });
      this.bygg.hand('rymd:boll', b.x, b.y, b.z, i);
    });
    for (const q of this.ringar) if (Math.hypot(q.x - b.x, q.z - b.z) < b.r + 0.5 && q.sist !== 'bollen' && !q.slut) (b.vx = q.d[0] * 5), (b.vz = q.d[2] * 5), (b.vy = 3.6), (q.sist = 'bollen');
    b.vy -= I.hyss.boll * DT;
    (b.x += b.vx * DT), (b.y += b.vy * DT), (b.z += b.vz * DT);
    if (b.y < b.r) {
      b.y = b.r;
      if (b.vy < -0.7) this.bygg.hand('rymd:bollduns', b.x, 0, b.z);
      b.vy = b.vy < -0.7 ? -b.vy * 0.72 : 0;
      (b.vx *= 0.985), (b.vz *= 0.985);
    }
    if (b.x < x0 || b.x > x1) (b.vx = -b.vx * 0.8), (b.x = klam(b.x, x0, x1));
    if (b.z < z0 || b.z > z1) (b.vz = -b.vz * 0.8), (b.z = klam(b.z, z0, z1));
  }
  /** Var guldbenet under ballongen hänger just nu. */
  hangbenet(): P3 {
    const { sten, ner } = this.d.hangben, q = this.sten(sten);
    return [q.x, q.y - q.s.r - ner, q.z];
  }
  private taHangben() {
    const { nr } = this.d.hangben, [x, y, z] = this.hangbenet();
    if (this.v.ben.has(nr) || !this.v.hundar.some((h) => Math.hypot(h.x - x, h.z - z) < 1.25 && Math.abs(h.y + 0.6 - y) < 1.25)) return;
    this.v.ben.add(nr);
    this.bygg.hand('ben', x, y, z);
  }

  yl() {
    return this.doften.yl();
  }
  utanfor(i: H, p: { z: number }) {
    return this.hopp.utanfor(i, p);
  }
  runt(): [number, number, number][] {
    return [...this.d.runda, ...this.landaren.runt(), ...this.bilen.runt(), ...this.regnet.runt(), ...this.hopp.runt(), ...this.stenar.filter((q) => !q.s.ballong && !q.halls).map((q): [number, number, number] => [q.x, q.z, q.s.r]), ...this.stjarnan.runt(), ...this.krafter.runt(), ...this.doften.runt(), ...(this.ost.klar ? [] : [[this.d.ost.x, this.d.ost.z, this.d.ost.r] as [number, number, number]])];
  }

  // ---------- Datorns hund ----------
  /** När datorn styrde Kåda senast, och om den gör sidospåren på egen hand. */
  private readonly datorn = { nr: -9, ledare: false, extra: false };
  /** Behöver datorns Kåda hålla i stenen just nu? Annars tar han inte tag i den, och har han den redan släpper han. */
  private behovs(q: Svavsten) {
    const { hangben } = this.d, echo = this.v.hundar[this.echo], kada = this.v.hundar[this.kada];
    // Hissen håller han bara uppifrån, tills vännen står på den eller redan är uppe.
    if (q.s.hiss) return kada.y > this.d.blas.topp - 0.4 && !q.under(echo) && !(echo.paMarken && echo.y > 2);
    // Aldrig den som han själv står på.
    if (kada.y > q.y && Math.hypot(kada.x - q.x, kada.z - q.z) < q.s.r + 0.5) return false;
    // Den som sliter sig drar han ner först när vännen är där och kan skälla.
    if (q.s.sliter) return q.halls || Math.hypot(echo.x - q.x, echo.z - q.z) < 14;
    // Stenen med guldbenet håller han bara så länge vännen är där och kan ta det.
    if (q.s.id === hangben.sten) return !this.v.ben.has(hangben.nr) && !echo.ombord && (this.datorn.ledare ? this.datorn.extra : Math.hypot(echo.x - q.x, echo.z - q.z) < 5.5);
    return true;
  }
  kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    const h = this.v.hundar[i], van = i ? 0 : 1;
    if (i === this.kada) Object.assign(this.datorn, { nr: this.antal, ledare, extra: tarExtra });
    if (this.virvel[i] || h.ombord === this.bro.d.id) return i === this.kada ? { ...s, hallerFormaga: true } : s;
    if (this.bars[i]) return { ...s, z: -1 };
    const flyger = this.krafter.kompis(i, s);
    if (flyger) return flyger;
    if (i === this.kada && this.bro.kommer) return { ...s, hallerFormaga: true };
    const svans = this.svansar.find((q) => q.s.id === h.ombord);
    if (svans) {
      // Den hoppar strax efter vännen. Är den ledare börjar den själv när båda håller i.
      const { hoppade, tag } = svans, lange = i === this.echo ? 0.6 : 1, fram = svans.s.stopp[svans.nu + 1];
      // Behövs den inte längre, eller har vännen gått någon annanstans, släpper den och följer med.
      if (svans.f < 0 && tag[i] > 1 && hoppade[i] > 1 && !this.vantar(svans, van, ledare, tarExtra)) return { ...s, formaga: 1 };
      // Den som vet vägen vänder svansen framåt på stenen i mitten.
      if (ledare && svans.f < 0 && fram && svans.hall < 0 && !svans.s.extra) { const [x, , z] = mot([h.x, 0, h.z], [fram[0], 0, fram[2]]); return { ...s, x, z }; }
      if (svans.f < 0 && hoppade[i] > 1 && ((hoppade[van] > 0.12 && hoppade[van] < 0.8) || (ledare && Math.min(...tag) > lange))) return { ...s, hopp: 1 };
      return s;
    }
    const drar = ledare || !h.paMarken || h.ombord ? undefined : this.svansar.find((q) => q.f < 0 && q.tag[van] > 0.4 && Math.abs(q.plats(i)[1] - h.y) < 1.2);
    if (drar) return this.tillSvansen(h, i, drar, s);
    const egen = this.landaren.kompis(i, s) ?? this.bilen.kompis(i, s) ?? this.regnet.kompis(i, s) ?? this.hopp.kompis(i, s, ledare, tarExtra) ?? this.planet.kompis(i, s, ledare, tarExtra) ?? this.tefat.kompis(i, s) ?? this.ljusstenar.kompis(i, s, ledare) ?? this.stjarnan.kompis(i, s, ledare) ?? this.doften.kompis(i, s, ledare);
    if (egen) return egen;
    const q = h.fast ? this.stenar.find((n) => n.s.id === h.fast) : undefined;
    if (q) return this.slapa(h, q, s);
    const ben = this.hangbenet();
    if (i === this.echo && h.paMarken && !this.v.ben.has(this.d.hangben.nr) && this.sten(this.d.hangben.sten).halls && ben[1] < 4.1 && Math.hypot(ben[0] - h.x, ben[2] - h.z) < 0.7) return { ...s, hopp: 1 };
    const mal = i === this.echo && h.paMarken ? this.skallmal(h) : null;
    return mal && this.skallMot(h, s, mal);
  }
  /** Ska datorns hund hålla kvar i svansen? Så länge spelaren håller i gör den det, åt vilket håll de än ska. */
  private vantar(q: Stjarnsvans, van: H, ledare: boolean, tarExtra: boolean) {
    const [x, y, z] = q.plats(van), v = this.v.hundar[van], nara = Math.hypot(v.x - x, v.z - z) < 9 && Math.abs(v.y - y) < 4, tur = this.v.moment()?.id === q.s.id;
    if (ledare) return q.s.extra ? !!q.tag[van] || tarExtra : tur;
    return !!q.tag[van] || (nara && (!!q.s.extra || tur));
  }
  /** Spelaren har tagit tag i sin ände. Då går datorns hund till sin och tar tag, även när de redan har åkt över en gång. */
  private tillSvansen(h: HundLage, i: H, q: Stjarnsvans, s: Styrning): Styrning {
    const [x, , z] = q.plats(i), kvar = Math.hypot(x - h.x, z - h.z), R = this.v.typer[i].kropp.radie + 0.2;
    if (kvar < 0.5) return this.handling(h, i)?.id === q.s.id ? { ...s, formaga: 1 } : s;
    // Kullen som svansen ligger på är inte i vägen för den som redan står där uppe.
    const runda = this.v.runt().map(([a, b, r]): [number, number, number] => [a, b, r + R]).filter(([a, b, r]) => Math.hypot(a - x, b - z) > r);
    const [gx, gz] = runtom([h.x, h.z], [x, z], runda, [], () => true, () => true), dx = gx - h.x, dz = gz - h.z, d = Math.hypot(dx, dz) || 1, f = Math.min(1, 0.25 + kvar / 1.6);
    return { ...s, x: (dx / d) * f, z: (dz / d) * f };
  }
  /** Runt det kluvna berget: först fram till öppningen och sedan rakt igenom den. Den som står långt ut åt sidan skulle annars gå rakt in i berget. */
  private genomBerget(h: HundLage, mal: { x: number; z: number }): Mal | null {
    const { fram, bak, hal } = this.d.regn.berg, at = mal.z < h.z ? -1 : 1, [nara, bort] = at < 0 ? [fram + 1.6, bak - 1.6] : [bak - 1.6, fram + 1.6];
    if (this.regnet.lage !== 'klar' || h.ombord || h.y > 2 || (h.z - bort) * at > 0 || (mal.z - nara) * at < 0) return null;
    const vid = (z: number) => Math.abs(h.x + ((mal.x - h.x) * (z - h.z)) / (mal.z - h.z || at)) < hal - 1.4, fore = (h.z - nara) * at < 0;
    if ((!fore || vid(nara)) && vid(bort)) return null;
    return Math.abs(h.x) > hal - 1.4 ? { x: Math.sign(h.x) * (hal - 2), z: nara, nara: 0.3 } : { x: klam(h.x, 2 - hal, hal - 2), z: bort, nara: 0.3 };
  }
  /** Över en krater: bara lite på snedden, för längre räcker inte hoppet. Aldrig tätt längs kanten på banan, och aldrig rakt på vännen som står på andra sidan. */
  vag(i: H, mal: { x: number; z: number }): Mal | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], fram = mal.z < h.z, genom = this.genomBerget(h, mal) ?? (h.ombord ? null : this.landaren.utUr(h, mal));
    if (genom) return genom;
    const q = this.d.kratrar.find(([nara, bort]) => (fram ? h.z < nara + 3 && h.z > bort && mal.z < bort : h.z > bort - 3 && h.z < nara && mal.z > nara));
    if (!q || h.ombord) return null;
    const z = fram ? q[1] - 0.6 : q[0] + 0.6, snett = Math.abs(z - h.z) * 0.25;
    let x = h.x + klam(mal.x - h.x, -snett, snett);
    if (Math.abs(van.z - z) < 1.4 && Math.abs(van.x - x) < 1.2) x = van.x + (h.x < van.x ? -1.2 : 1.2);
    return { x: klam(x, -12.5, 12.5), z, nara: 0.1 };
  }
  /** Vid en kant går datorns hund en bit in och gör plats åt sidan. Backade den eller sprang varv runt vännen skulle den hamna i kratern. */
  folj(i: H): [number, number] | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], dx = h.x - van.x, d = Math.hypot(dx, h.z - van.z), { foljFran, gorPlats } = INST.kompis;
    if (h.ombord || van.ombord || Math.abs(h.y - van.y) > 2.5) return null;
    // Mitt i ett hopp över en krater styr den ända fram, även när vännen redan är nära.
    const over = h.paMarken ? null : this.vag(i, van);
    if (over) {
      const [x, , z] = mot([h.x, 0, h.z], [over.x, 0, over.z]);
      return [x, z];
    }
    const kant = d < foljFran ? this.d.kanter.find(([z, mark, topp]) => Math.abs(h.y - topp) < 2 && [h, van].every((q) => (q.z - z) * mark > -0.7) && (van.z - z) * mark < 3) : undefined;
    if (!kant) return null;
    const [z, mark] = kant, trangt = d < gorPlats + 0.1, ytterst = (h.z - z) * mark < 1.2, sida = Math.sign(dx) || (h.x > 0 ? -1 : 1);
    if (!trangt && !ytterst) return [0, 0];
    // Står vännen i vägen går den runt.
    const ivagen = Math.abs(dx) < 1 && (van.z - h.z) * mark > 0, trang = Math.abs(h.x) > 12.6 && sida * h.x > 0;
    return [(trangt || ivagen) && !trang ? sida * 0.6 : 0, ivagen && !trang ? 0 : mark * 0.5];
  }
  /** Det datorns Echo siktar på. Den tar små steg när den vänder sig, och får inte ändra sig för det. */
  private siktar = '';
  /** Det datorns Echo ska skälla på, när vägen dit är fri. */
  private skallmal(h: HundLage): P3 | null {
    const kada = this.v.hundar[this.kada], redan = (id: string) => this.siktar === id, avst = (q: { x: number; z: number }) => Math.hypot(q.x - h.x, q.z - h.z);
    // Skalet är öppet bara en kort stund, så ljuset måste hinna fram.
    const lykta = this.d.lyktor.filter((l) => !this.vakna.has(l.id) && l.id === this.d.kraft.skal.lykta && this.krafter.oppen > 0 && this.krafter.sikt(l, h)).map((l) => this.krafter.plats(l))[0];
    const bro = this.bro.dags && h.z > kada.z + (redan('bro') ? 1.5 : 2.5) && avst(kada) < (redan('bro') ? 9 : 8);
    this.siktar = lykta ? 'skalet' : bro ? 'bro' : '';
    return lykta ?? (bro ? [kada.x, 1, kada.z] : null);
  }
  /** Vänd dig mot en punkt och skäll när den förra ringen är borta. */
  skallMot(h: HundLage, s: Styrning, [x, , z]: P3): Styrning {
    const v = Math.atan2(x - h.x, z - h.z);
    if (Math.abs(vrid(h.vinkel, v)) > 0.3) return { ...s, x: Math.sin(v) * 0.22, z: Math.cos(v) * 0.22 };
    return { ...s, formaga: this.ringar.some((q) => !q.slut) ? 0 : 1 };
  }
  /** Datorn drar stenen dit den ska och står sedan still och håller i. */
  private slapa(h: HundLage, q: Svavsten, s: Styrning): Styrning {
    const ut = { ...s, hallerFormaga: true };
    if (!this.gar(q) || !this.behovs(q)) return { ...STILLA };
    const { plats, sta, ballong } = q.s;
    if (ballong || !sta) return ut;
    // Han drar stenen rakt över sin plats, från vilket håll den än kommer. När den sitter ställer han sig bredvid.
    const px = plats && !q.sitter ? plats[0] - q.x : 0, pz = plats && !q.sitter ? plats[1] - q.z : 0, l = Math.hypot(px, pz);
    const dit: P2 = l ? [plats![0] + (px / l) * 1.2, plats![1] + (pz / l) * 1.2] : sta, kvar = Math.hypot(dit[0] - h.x, dit[1] - h.z);
    if (kvar < 0.25) return ut;
    const [x, z] = q.s.nar === undefined ? dit : this.stjarnan.vagen(h, dit, [...this.runt(), [q.x, q.z, q.s.r]]), dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz) || 1, f = Math.min(1, 0.3 + kvar / 1.5);
    return { ...ut, x: (dx / d) * f, z: (dz / d) * f };
  }
}
export const rymden = (d: Rymddata, pussel: Egna['pussel']): Egna => ({
  skapa: (v, bygg) => {
    // Allt som ligger före skålen är gjort. En äldre sparning känner inte till de första pusslen. Då har skålarna flyttat på sig sedan dess, och det som ligger efter skålen får de göra igen.
    const z = v.bana.skalar[v.skal].z, forbi = new Set(pussel.filter((q) => q.z > z).map((q) => q.id));
    return new Rymd(v, { ...bygg, lost: (id) => forbi.has(id) || (!bygg.gammal && bygg.lost(id)) }, d);
  },
  pussel,
});
