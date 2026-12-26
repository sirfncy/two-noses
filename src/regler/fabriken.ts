import { INST } from '../installningar';
import { Banden, type Band, Lopbandet, type Lopdata, Skopverk, type Skopdata } from './banden';
import { Chokladkanan, type Kandata } from './chokladkanan';
import { Degen, type Degdata, Flotten, type Flottdata, Kexet, type Kexdata } from './degrummet';
import { Degmaskinen, type Maskindata } from './degmaskinen';
import { Bubblan, Kroken, Lastporten, Locket, Orgeln, Roret, type Fynddata, type Portdata } from './fabriksfynd';
import { Godiskrafter, type Kraftdata } from './godiskrafter';
import { Klibbet, type Klibbdata } from './klibbet';
import { Lakritsen, type Lakritsdata } from './lakritssnoret';
import { Popcornet, type Popcorndata } from './popcornet';
import { Tuggummiballongen, type Ballongdata } from './tuggummiballongen';
import { Sockret, type Sockerdata } from './sockret';
import { Klon, type Klodata, Pressen, type Pressdata, Spritsen, type Spritsdata } from './kontrollrum';
import { Snodden, type Snoddata } from './snodden';
import { lostaFore, type Block, type Mal } from './bana';
import { inat, inne } from './strand';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Glid, Tillagg } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Godisfabriken: reglerna som bara kapitel 5 har. Hundarna är på olika platser och hjälper varandra på avstånd.
 * Allt styrs med samma två reglage: den som klibbar håller i en spak, och den som skäller skäller i en tratt.
 */
export type P3 = [x: number, y: number, z: number];
/** Spaken är igång så länge någon håller i den. Tratten är igång en stund efter ett skall. `till` är det den driver. */
export interface Reglage { id: string; typ: 'spak' | 'tratt'; x: number; y: number; z: number; till: string; tid?: number; vilar?: number }
export interface ReglageLage { r: Reglage; pa: boolean; kvar: number; /** Hur många skall som har kommit medan tratten redan går, och hur länge den vilar efteråt. */ extra: number; vilar: number }
/** Det som kan fastna på en hund. */
export type Kladd = 'deg' | 'choklad' | 'gradde' | 'tuggummi' | 'socker';

/** Prylar som står på golvet: burkar, säckar och lyktor. Bilden läser samma lista, så att det som syns alltid har en kropp. */
export interface Pryl { sort: 'lykta' | 'burk' | 'sack' | 'gele' | 'kexstapel' | 'klubbor' | 'tunna' | 'karameller' | 'lada'; x: number; y: number; z: number; r: number; h: number; vrid?: number; nr?: number }

/**
 * Ett ställe där det bara går att ta sig fram på ett sätt: en bro, ett band eller en trappa, från det som är närmast kameran till det som är längst bort.
 * `efter` är pusslet som öppnar vägen, `vem` den som får plats, och `upp` det som bär en upp till våningen bortom.
 */
export interface Passage { fran: number; till: number; x: number; b: number; efter?: string; vem?: 'liten' | 'stor'; upp?: 'skopor' | 'spritsen' | 'popcornet'; bara?: 'fram' }

/** En snödriva på kajen. Hundarna springer upp på den. */
export interface Driva { x: number; z: number; r: number; h: number }
/** Hur en driva är formad, från kanten och in: radien och höjden, som andelar. Bilden och kroppen läser samma. */
export const DRIVPROFIL = [[1, 0], [0.96, 0.2], [0.7, 0.72], [0.34, 0.97], [0, 1]] as const;
/** Så långt ut från mitten når drivan på höjden y. */
export function drivbredd({ r, h }: Driva, y: number) {
  const i = Math.max(1, DRIVPROFIL.findIndex(([, b]) => b * h >= y)), [r0, y0] = DRIVPROFIL[i - 1], [r1, y1] = DRIVPROFIL[i];
  return r * (r0 + ((r1 - r0) * (y / h - y0)) / (y1 - y0));
}

/** Det som fabrikens delar delar på. */
export interface Rum {
  readonly v: Varld;
  readonly bygg: Byggare;
  /** Går något av reglagen som driver det här? */
  drivs(id: string): boolean;
  /** Är pusslet löst nu? */
  klart(id: string): boolean;
  /** Hunden flyger i en båge och landar på fötterna. */
  kasta(i: 0 | 1, till: P3, o?: { hojd?: number; tid?: number; varv?: number; sjunk?: number }): void;
  flyger(i: 0 | 1): boolean;
  /** Är hunden på sin egen väg? Där banan delar sig har den lilla och den stora var sin. */
  hemma(i: 0 | 1): boolean;
  /** Hunden studsar tillbaka dit den stod senast på fast mark. */
  tillbaka(i: 0 | 1, o?: { hojd?: number; tid?: number; varv?: number; sjunk?: number }): void;
  /** Något fastnar på hunden en stund, tills den skakar av sig. */
  smeta(i: 0 | 1, vad: Kladd, tid: number): void;
}
export interface Fabriksdata {
  klibb: Klibbdata;
  krafter: Kraftdata;
  popcorn: Popcorndata;
  lakrits: Lakritsdata;
  ballong: Ballongdata;
  reglage: Reglage[];
  band: Band[];
  lopband: Lopdata;
  skopor: Skopdata;
  klo: Klodata;
  press: Pressdata;
  sprits: Spritsdata;
  socker: Sockerdata;
  kex: Kexdata;
  flotte: Flottdata;
  snodd: Snoddata;
  deg: Degdata;
  maskin: Maskindata;
  kanan: Kandata;
  fynd: Fynddata;
  port: Portdata;
  /** Det som står på golvet och har en kropp. */
  prylar: Pryl[];
  drivor: Driva[];
  passager: Passage[];
  /** Mellan de här går de var sin väg: den lilla till höger, uppe på öarna, och den stora till vänster. */
  delat: { fran: number; till: number };
  /** Där det är något annat än skumgodis under golvet. */
  bad: { vad: Kladd; fran: number; till: number }[];
}
const F = INST.fabrik, DT = INST.steg;
interface Flykt { fran: P3; till: P3; t: number; tid: number; hojd: number; varv: number; sjunk: number }
/** Så långt under golvet börjar skumgodiset. */
export const SKUMYTA = -0.85;

export class Fabriken implements Tillagg {
  readonly reglage: ReglageLage[];
  readonly klibbet: Klibbet;
  readonly band: Banden;
  readonly lopband: Lopbandet;
  readonly skopor: Skopverk;
  readonly press: Pressen;
  readonly klo: Klon;
  readonly sprits: Spritsen;
  readonly sockret: Sockret;
  readonly krafter: Godiskrafter;
  readonly popcornet: Popcornet;
  readonly lakritsen: Lakritsen;
  readonly ballongen: Tuggummiballongen;
  readonly kex: Kexet;
  readonly flotte: Flotten;
  readonly snodden: Snodden;
  readonly deg: Degen;
  readonly maskin: Degmaskinen;
  readonly kanan: Chokladkanan;
  readonly roret: Roret;
  readonly kroken: Kroken;
  readonly locket: Locket;
  readonly orgeln: Orgeln;
  readonly bubblan: Bubblan;
  readonly porten: Lastporten;
  /** Det som sitter på hundarna just nu: hur många sekunder det är kvar och hur länge det satt från början. */
  readonly kladd = [0, 1].map(() => ({ vad: 'deg' as Kladd, kvar: 0, hela: 1 }));
  private delar: Tillagg[];
  private flykt: [Flykt | null, Flykt | null] = [null, null];
  private trygg: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  /** Allt som en hund på golvet kan gå in i. */
  private vaggar: Block[];

  constructor(readonly v: Varld, private bygg: Byggare, readonly data: Fabriksdata) {
    const s = v.bana.skalar[v.skal] ?? { x: 0, y: 0, z: 0 };
    this.trygg = [[s.x - 1.6, s.y, s.z], [s.x + 1.6, s.y, s.z]];
    this.vaggar = v.bana.block.filter((b) => b.topp > 1);
    this.reglage = data.reglage.map((r) => ({ r, pa: false, kvar: 0, extra: 0, vilar: 0 }));
    for (const { r } of this.reglage) bygg.rund(r.x, r.y + 1, r.z, 0.34, 1, true);
    for (const q of data.prylar) bygg.rund(q.x, q.y + q.h, q.z, q.sort === 'lykta' ? 0.32 : q.r, q.h, true);
    // Drivorna är låga trappsteg, så att hundarna springer upp på dem utan att hoppa.
    for (const q of data.drivor) for (let y = 0.08; y < q.h; y += 0.08) bygg.rund(q.x, y, q.z, drivbredd(q, y), 0.3, true);
    // En sparning från tiden innan ett pussel fanns är förbi det, om skålen ligger på andra sidan.
    const forbi = new Set(lostaFore(v.bana, v.skal));
    const rum: Rum = {
      v, bygg: { ...bygg, lost: (id) => forbi.has(id) || bygg.lost(id) },
      drivs: (id) => this.reglage.some((q) => q.r.till === id && q.pa),
      klart: (id) => this.delar.some((d) => d.losta?.().includes(id)),
      kasta: (i, till, o) => this.kasta(i, till, o),
      flyger: (i) => !!this.flykt[i],
      hemma: (i) => this.hemma(i),
      tillbaka: (i, o) => this.kasta(i, [...this.trygg[i]], o),
      smeta: (i, vad, tid) => Object.assign(this.kladd[i], { vad, kvar: tid, hela: tid }),
    };
    this.delar = [
      (this.klibbet = new Klibbet(rum, data.klibb)),
      (this.band = new Banden(rum, data.band)),
      (this.popcornet = new Popcornet(rum, data.popcorn)),
      (this.lopband = new Lopbandet(rum, data.lopband)),
      (this.skopor = new Skopverk(rum, data.skopor)),
      (this.lakritsen = new Lakritsen(rum, data.lakrits)),
      (this.ballongen = new Tuggummiballongen(rum, data.ballong)),
      (this.press = new Pressen(rum, data.press)),
      (this.klo = new Klon(rum, data.klo, this.press)),
      (this.sprits = new Spritsen(rum, data.sprits)),
      (this.sockret = new Sockret(rum, data.socker, this.band, this.klibbet)),
      (this.krafter = new Godiskrafter(rum, data.krafter)),
      (this.kex = new Kexet(rum, data.kex)),
      (this.flotte = new Flotten(rum, data.flotte)),
      (this.snodden = new Snodden(rum, data.snodd)),
      (this.deg = new Degen(rum, data.deg)),
      (this.maskin = new Degmaskinen(rum, data.maskin)),
      (this.kanan = new Chokladkanan(rum, data.kanan, () => this.maskin.fas === 'lugn')),
      (this.roret = new Roret(rum, data.fynd.ror)),
      (this.kroken = new Kroken(rum, data.fynd.krok)),
      (this.locket = new Locket(rum, data.fynd.lock, () => this.maskin.lugn)),
      (this.orgeln = new Orgeln(rum, data.fynd.orgel)),
      (this.bubblan = new Bubblan(rum, data.fynd.bubbla)),
      (this.porten = new Lastporten(rum, data.port)),
    ];
  }

  /** Ett språng i en båge. Först sjunker hunden en stund, om den ska studsa. */
  private kasta(i: 0 | 1, till: P3, { hojd = 1.2, tid = 0.5, varv = 0, sjunk = 0 }: { hojd?: number; tid?: number; varv?: number; sjunk?: number } = {}) {
    const h = this.v.hundar[i];
    this.flykt[i] = { fran: [h.x, h.y, h.z], till, t: -sjunk, tid, hojd, varv, sjunk };
    Object.assign(h, { ombord: '', paMarken: false, fast: '', hallerFormaga: false, knuffar: false, vx: 0, vz: 0 });
  }
  private flyg(h: HundLage, i: 0 | 1, q: Flykt) {
    q.t += DT;
    if (q.t < 0) {
      // Ner i det mjuka.
      h.y = q.fran[1] - Math.sin((1 + q.t / q.sjunk) * Math.PI * 0.5) * 0.55;
      h.vy = 0;
      return true;
    }
    const y0 = q.sjunk ? q.fran[1] - 0.55 : q.fran[1], f = Math.min(1, q.t / q.tid), forr = h.y;
    h.x = q.fran[0] + (q.till[0] - q.fran[0]) * f;
    h.z = q.fran[2] + (q.till[2] - q.fran[2]) * f;
    h.y = y0 + (q.till[1] - y0) * f + 4 * q.hojd * f * (1 - f);
    h.vy = Math.max(-12, Math.min(12, (h.y - forr) / DT));
    h.snurr = q.varv ? f * f * (3 - 2 * f) * 2 * Math.PI * q.varv : 0;
    const dx = q.till[0] - q.fran[0], dz = q.till[2] - q.fran[2];
    if (Math.hypot(dx, dz) > 0.8 && !q.varv) this.vand(h, Math.atan2(dx, dz), 12);
    if (f < 1) return true;
    this.flykt[i] = null;
    Object.assign(h, { x: q.till[0], y: q.till[1], z: q.till[2], vy: 0, snurr: 0, paMarken: true });
    this.bygg.hand('fabrik:landar', h.x, h.y, h.z, i, +!!q.sjunk);
    return true;
  }
  private vand(h: HundLage, mal: number, fart: number) {
    h.vinkel += Math.atan2(Math.sin(mal - h.vinkel), Math.cos(mal - h.vinkel)) * Math.min(1, DT * fart);
  }

  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const f = this.flykt[i];
    if (f) return this.flyg(h, i, f);
    for (const d of this.delar) if (d.styr?.(h, i, s)) return true;
    if (h.ombord || h.bubbla || h.y > SKUMYTA + 0.3 || h.paMarken) return false;
    // Ingen kan trilla illa: det mjuka studsar upp hunden igen, dit den stod nyss.
    const bad = this.data.bad.find((b) => h.z < b.fran && h.z > b.till);
    this.kasta(i, [...this.trygg[i]], F.skum);
    this.bygg.hand(bad ? 'fabrik:plums' : 'fabrik:skum', h.x, SKUMYTA, h.z, i);
    if (bad) Object.assign(this.kladd[i], { vad: bad.vad, kvar: 3.5, hela: 3.5 });
    return this.flyg(h, i, this.flykt[i]!);
  }

  spaken(h: HundLage, i: 0 | 1, s: Styrning) {
    return this.klibbet.spaken(h, i, s);
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const { v } = this, klibb = v.hundar[v.med('klibb')];
    for (const q of this.reglage) {
      const pa = q.r.typ === 'spak' ? klibb.fast === q.r.id : q.kvar > 0;
      if (pa !== q.pa) this.bygg.hand(q.r.typ === 'spak' ? 'fabrik:spak' : 'fabrik:tyst', q.r.x, q.r.y + 1, q.r.z, undefined, +pa);
      q.pa = pa;
      q.vilar = Math.max(0, q.vilar - DT);
      // Den som skäller hela tiden låter den aldrig stanna. Då måste den vila en stund, så att vännen får åka på det andra bandet också.
      if (q.kvar > 0 && (q.kvar -= DT) <= 0) (q.kvar = 0), q.r.vilar && q.extra > 1 && (q.vilar = q.r.vilar);
    }
    for (const d of this.delar) d.steg?.(styr);
    v.hundar.forEach((h, i) => {
      const k = this.kladd[i];
      if (h.paMarken && !h.ombord && !this.flykt[i]) this.minns(h, i as 0 | 1);
      if (k.kvar <= 0) return;
      const forr = k.kvar;
      k.kvar = Math.max(0, forr - DT);
      // Sist skakar den av sig, som efter ett bad.
      if (forr > 0.55 && k.kvar <= 0.55) this.bygg.hand('fabrik:skakar', h.x, h.y + 0.5, h.z, i);
      if (k.kvar < 0.55 && k.kvar > 0 && !h.fast) h.vinkel += Math.sin(v.stegNr * 0.8) * 0.16;
    });
  }
  /** Minns var hunden står, så att den kan studsa tillbaka dit: på mark som alltid finns kvar, en bit från kanten och på sin egen väg. */
  private minns(h: HundLage, i: 0 | 1) {
    if (this.band.pa(h) || this.klibbet.hund[i].inne || !this.hemma(i)) return;
    const pa = (b: Block, [x, y, z]: P3) => (Math.abs(y - b.topp) < 0.2 ? inne(b, x, z) : -1);
    const har: P3 = [h.x, h.y, h.z], golv = this.v.bana.block.filter((b) => (b.typ === 'mark' || b.typ === 'osynlig') && pa(b, har) >= 0);
    if (golv.some((b) => pa(b, har) >= 0.8)) return void (this.trygg[i] = har);
    // Kom den nyss till ett nytt golv och står ytterst på kanten räknas det också. Annars studsar den tillbaka till golvet före.
    const b = golv[0];
    if (b && !golv.some((q) => pa(q, this.trygg[i]) >= 0)) { const [x, z] = inat(b, h.x, h.z, 0.9); this.trygg[i] = [x, b.topp, z]; }
  }
  /** De båda vägarna ligger på var sin sida och på olika höjd. En bit förbi slutet räknas man som framme. */
  private hemma(i: 0 | 1) {
    const { x, y, z } = this.v.hundar[i], { fran, till } = this.data.delat;
    return z > fran || (this.v.typer[i].storlek === 'stor' ? x < 0 || y < 1 || z < till - 1.6 : x > 0 || y > 1 || z < till + 1.6);
  }

  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad === 'skall') for (const q of this.reglage) {
      if (q.r.typ !== 'tratt' || Math.hypot(q.r.x - h.x, q.r.z - h.z) > INST.forma.radie || Math.abs(q.r.y - h.y) > 4) continue;
      if (q.vilar > 0) continue;
      q.extra = q.kvar > 0 ? q.extra + 1 : 0;
      if (!q.r.vilar || q.extra < 2) q.kvar = q.r.tid ?? F.band.tid;
      this.bygg.hand('fabrik:tratt', q.r.x, q.r.y + 1, q.r.z, i);
      this.bygg.framsteg();
    }
    for (const d of this.delar) d.formaga?.(h, i, vad);
  }
  handling(h: HundLage, i: 0 | 1) {
    for (const d of this.delar) {
      const q = d.handling?.(h, i);
      if (q) return q;
    }
    return null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    for (const d of this.delar) d.gor?.(h, i, id);
  }
  grepp() {
    // En vän som sitter fast går före allt annat.
    const { v } = this, stor = v.hundar[v.med('klibb')], van = this.klibbet.grepp().filter((q) => Math.hypot(q.x - stor.x, q.z - stor.z) - q.r < INST.forma.radie);
    if (van.length) return van;
    return [...this.reglage.filter((q) => q.r.typ === 'spak').map(({ r }) => ({ id: r.id, x: r.x, z: r.z })), ...this.delar.flatMap((d) => d.grepp?.() ?? [])];
  }
  runt() {
    const { v } = this;
    return [
      ...this.reglage.map(({ r }): [number, number, number] => [r.x, r.z, 0.34]), ...this.data.prylar.map((q): [number, number, number] => [q.x, q.z, q.sort === 'lykta' ? 0.32 : q.r]), ...this.delar.flatMap((d) => d.runt?.() ?? []),
      // Den som håller i något står still, så vännen går runt den.
      ...v.hundar.flatMap((h, i): [number, number, number][] => (h.fast ? [[h.x, h.z, v.typer[i].kropp.radie]] : [])),
    ];
  }
  /** På löpbandet springer hunden på stället med flit, och på bandet som står på tur håller den emot tills vännen vänder det. På ett annat band kommer den ingen vart, och då får en bubbla hämta den. */
  trampar(i: 0 | 1) {
    const h = this.v.hundar[i], q = this.band.pa(h);
    return this.klibbet.hund[i].fast || this.lopband.pa(h) || (!!q && Math.abs(q.fart) > 0.3 && this.v.moment()?.id === (q.b.grupp ?? q.b.id));
  }
  /** Har den stora sprungit ut på de två banden innan vännen är uppe? Då behövs den vid spaken, och dit bär bubblan den. */
  utanfor(i: 0 | 1, p: { x: number; y: number; z: number }): P3 | null {
    const fore = this.v.typer[i].storlek === 'stor' && !this.v.hundar[i].fast && this.band.pa(p)?.b.fore, r = fore && !this.band.id(fore).klar && this.data.reglage.find((q) => q.till === fore);
    return r ? [r.x + 1.7, r.y, r.z + 0.6] : null;
  }
  /** Framsidan på en våning, öarna, räckena och bågen: allt som är för högt för att kliva upp på. */
  vagg(i: 0 | 1, x: number, z: number) {
    const { y } = this.v.hundar[i], { storlek, kropp: { radie: r } } = this.v.typer[i];
    return this.vaggar.some((b) => b.topp > y + 1 && (b.typ !== 'hal' || storlek === 'stor') && Math.abs(x - b.x) < b.b / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  }
  losta() {
    // Klibbet kommer sist, för det blir klart efter kontrollrummen.
    return [...this.delar.slice(1), this.delar[0]].flatMap((d) => d.losta?.() ?? []);
  }
  /** Vägen till ett mål. Den som står ytterst på kanten, med halva kroppen utanför, går rakt in på golvet först. */
  vag(i: 0 | 1, mal: { x: number; z: number }): Mal | null {
    const h = this.v.hundar[i];
    if (h.ombord || this.flykt[i]) return null;
    const g = this.kanten(h), [x, z] = g ? inat(g, h.x, h.z, 0.9) : [h.x, h.z], dit = this.passage(i, z, mal), { x: mx, z: mz } = dit ?? mal;
    // Ligger målet åt andra hållet går den dit i stället, ut från kanten.
    return g && (mx - x) * (h.x - x) + (mz - z) * (h.z - z) <= 0.9 * Math.hypot(h.x - x, h.z - z) ? { x, z, nara: 0.2 } : dit;
  }
  private gar = (p: Passage) => !p.efter || this.losta().includes(p.efter);
  /** Golvet innanför, om hunden står ytterst på dess kant och inte på ett band eller en bro. */
  private kanten({ x, y, z, paMarken }: HundLage) {
    const golv = (ut: number) => this.v.bana.block.find((b) => b.typ === 'mark' && Math.abs(y - b.topp) < 0.3 && inne(b, x, z) >= -ut);
    if (!paMarken || golv(0) || this.data.passager.some((p) => Math.abs(x - p.x) < p.b / 2 + 0.2 && z < p.fran && z > p.till && this.gar(p))) return null;
    return golv(1.7) ?? null;
  }
  /** En passage i taget, räknat från z: först mitt för den, sedan rakt över. */
  private passage(i: 0 | 1, z: number, mal: { x: number; z: number }): Mal | null {
    const { v } = this, h = v.hundar[i], { storlek, kropp } = v.typer[i];
    const fram = mal.z < z, golv = this.data.passager.filter((p) => (!p.vem || p.vem === storlek) && (fram ? p.till < z - 0.05 && mal.z < p.fran : p.fran > z + 0.05 && mal.z > p.till && p.bara !== 'fram' && !p.upp));
    const p = golv.sort((a, b) => (fram ? b.fran - a.fran : a.till - b.till))[0];
    if (!p || !this.gar(p)) return null;
    if (p.upp === 'skopor') return { x: this.skopor.plats[0], z: this.skopor.plats[1], nara: 0.5, gor: 'skall' };
    if (p.upp === 'popcornet') return this.popcornet.uppfor(h);
    if (p.upp) return this.sprits.uppfor(h);
    const hall = fram ? 1 : -1, r = Math.max(0, p.b / 2 - kropp.radie - 0.25), x = Math.max(p.x - r, Math.min(p.x + r, h.x)), [nara, bort] = fram ? [p.fran, p.till] : [p.till, p.fran];
    // Står den inte mitt för går den dit först. Den som redan är på väg över håller sig bara på mitten.
    return Math.abs(h.x - x) > 0.12 && (z - nara) * hall > -0.4 ? { x, z: nara + 0.9 * hall, nara: 0.1 } : { x, z: bort - 1.1 * hall, nara: 0.1 };
  }
  finns(vad: 'godis' | 'ben', nr: number) {
    return this.delar.every((d) => d.finns?.(vad, nr) ?? true);
  }
  glider(): Glid[] {
    return this.delar.flatMap((d) => d.glider?.() ?? []);
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean) {
    if (this.flykt[i]) return s;
    const { v } = this, h = v.hundar[i];
    if (!h.ombord && !h.bubbla && !this.hemma(i)) {
      // På vännens väg kommer den ingen vart. Den hoppar ut över kanten och studsar tillbaka till sin egen, eller går vidare ner på golvet om den nästan är framme.
      if (h.z < this.data.delat.till + 5.5) return { ...s, z: -1 };
      return { ...s, x: -Math.sign(h.x), hopp: +(h.paMarken && Math.hypot(h.vx, h.vz) < 0.5) };
    }
    for (const d of this.delar) {
      const q = d.kompis?.(i, s, ledare, tarExtra);
      if (q) return q;
    }
    return null;
  }
}
/** Kopplar in fabrikens regler i banan. */
export const fabriken = (data: Fabriksdata, pussel: Egna['pussel']): Egna => ({ skapa: (v, bygg) => new Fabriken(v, bygg, data), pussel });
/** Fabriken i den värld som spelas. Bara för fabrikens egen bana, bild och tester. */
export const fabrik = (v: Varld) => v.egna as Fabriken;
