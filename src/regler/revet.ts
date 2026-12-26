import { INST } from '../installningar';
import { Draken, type Drakplan } from './draken';
import { Forsen, type Forsplan } from './forsen';
import { Jattekrabba, type Krabbplan } from './jattekrabban';
import { Portljuset } from './portljuset';
import type { Block } from './bana';
import type { Hajplan } from './hajen';
import { Havshyss, type Hyssplan } from './havshyss';
import { Jattemussla, type Musselplats } from './jattemusslan';
import { Propp, type Korkplats } from './korken';
import { Rockan, type Rockaplan } from './rockan';
import { Roddbat, type Batplan } from './roddbat';
import { Kittlig, nySnacka, Rymling, Tung, type Snacka, type Snackplats } from './snackorna';
import type { Handtag, Krok, P3, Simning } from './simning';
import type { Byggare, Kroppen } from './tillagg';
import { Uppblast, type Blasplan } from './uppblast';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, P = INST.hav.pussel;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Går mot målet med en viss fart i varje steg. */
const narma = (v: number, mal: number, upp: number, ner = upp) => v + klam(mal - v, -ner * DT, upp * DT);
const BADA = [0, 1] as const;

/** Allt som finns att göra i vattnet, som data. Det som saknas finns inte i banan. */
export interface Havsplan {
  /** Böjliga spön med en klocka i toppen, där godiset är kläppen. Den stora drar ner spöet i snöret, åt sidan `at`, och den lilla skäller i klockan så att benet ramlar ut. */
  spon: { x: number; z: number; h: number; at: 1 | -1; godis: number }[];
  propp?: Korkplats;
  /** Strömmarna tvärs över vägen, där den lilla är en drake i slangen. */
  drake?: Drakplan;
  /** Ankaret som sitter fast i sanden, och sköldpaddan som är bunden till det och täpper till öppningen. */
  ankare?: { x: number; z: number; till: number; padda: { x: number; z: number; r: number } };
  jatte?: Musselplats;
  /** Roddbåten som håller fast nätet i öppningen. */
  bat?: Batplan;
  snackor: Snackplats[];
  /** Snäckor som ser likadana ut men bara rapar. */
  lockbeten: P3[];
  /** Porten, en jättemussla på högkant. Den öppnar sig för ljuset från pärlorna, och skalen är där den står när den har slagit upp sig. */
  port?: Block;
  skalen?: Block[];
  maneter: Manetplats[];
  /** Den lilla blir rund som en ballong och slår loss nätet över den stora maneten. */
  blas?: Blasplan;
  /** Jättekrabban som sitter i öppningen till strömmen. */
  krabba?: Krabbplan;
  /** Strömmen genom revet, där de åker. */
  fors?: Forsplan;
  /** Jätterockan som bär dem genom dalen och över kammen. */
  rocka?: Rockaplan;
  /** Hajen i ravinen: var man kan gömma sig, och vägen som den jagar dem. */
  haj?: Hajplan;
  hyss?: Hyssplan;
  /** Murarna tvärs över botten, som z. Över dem kommer man bara på det sätt som pusslet ger. */
  murar?: number[];
}
/** kraft är farten uppåt för den lilla och den stora. */
export interface Manetplats { x: number; y: number; z: number; r: number; kraft: [liten: number, stor: number] }

/** Så långt från spöets fot hänger klockan när den är neddragen, och så långt bort står den stora och håller i snöret. */
export const KLOCKNER = 1.7, SNORET = 3.2;
/**
 * Ett böjligt spö med en klocka. Från toppen hänger ett snöre med en ring. Håller den stora i ringen böjs spöet ner, så att klockan hänger strax ovanför den lilla.
 * Ett skall under den, och benet lossnar och ramlar ner. Slangen kan också fastna i spöet: då böjs det och plingar när den släpper, men benet sitter kvar.
 */
export class Spo {
  readonly krok: Krok;
  /** Så långt har toppen böjts åt sidan, i meter, och hur neddraget spöet är, 0 till 1. */
  readonly boj: [number, number] = [0, 0];
  ner = 0;
  private fart: [number, number, number] = [0, 0, 0];
  private vila = 0;
  private spant = 0;
  /** Så många gånger har den plingat. */
  ringt = 0;
  /** Benet när det har lossnat: höjden, och sekunder sedan dess. */
  ben = { y: 0, tid: -1 };
  constructor(readonly p: Havsplan['spon'][number], readonly nr: number, private r: Revet) {
    this.krok = { id: `spo${nr}`, x: p.x, z: p.z, y: [0.2, p.h - 0.2], r: 0.12, kan: () => this.vila <= 0 && this.ner < 0.1 && !this.haller };
  }
  get tom() {
    return this.r.v.godis.has(this.p.godis);
  }
  get haller() {
    return this.r.v.hundar.some((h) => h.fast === `spo${this.nr}`);
  }
  /** Rakt under klockan när den är neddragen, där den lilla ska stå. */
  get under(): [number, number] {
    return [this.p.x + this.p.at * KLOCKNER, this.p.z];
  }
  /** Klockans topp just nu. Neddragen är den precis så högt upp att den lilla får plats under den. */
  topp(): P3 {
    const { p, boj, ner } = this, l = Math.hypot(...boj);
    return [p.x + p.at * (0.45 + (KLOCKNER - 0.45) * ner) + boj[0], p.h - (p.h - 2.05) * ner - l * l * 0.13, p.z + boj[1]];
  }
  grepp(): Handtag[] {
    return this.tom || this.ben.tid >= 0 ? [] : [{ id: `spo${this.nr}`, x: this.p.x + this.p.at * SNORET, z: this.p.z, r: P.nara, y: 0 }];
  }
  skall(h: HundLage) {
    const [x, z] = this.under, { bygg } = this.r;
    if (this.tom || this.ben.tid >= 0 || Math.hypot(h.x - x, h.z - z) > P.klockNara || h.y > 1.6) return;
    this.ringt++;
    bygg.hand('hav:klocka', x, 1.5, z, undefined, this.nr);
    if (this.ner < 0.8) return;
    this.ben = { y: this.topp()[1] - 0.66, tid: 0 };
    bygg.framsteg();
  }
  steg() {
    const { simning: s, v, bygg } = this.r, { boj, fart, p, ben } = this, drar = s.krok === this.krok, mal = [0, 0], haller = this.haller;
    this.vila -= DT;
    if (drar) {
      const mx = (v.hundar[0].x + v.hundar[1].x) / 2 - p.x, mz = (v.hundar[0].z + v.hundar[1].z) / 2 - p.z, l = Math.hypot(mx, mz) || 1, langt = s.spand * P.spoBoj;
      (mal[0] = (mx / l) * langt), (mal[1] = (mz / l) * langt);
      this.spant = s.spand > 0.85 ? this.spant + DT : 0;
      if (this.spant > P.spoSlapp) {
        this.vila = 1.2;
        this.spant = 0;
        this.ringt++;
        bygg.hand('hav:klocka', p.x, p.h, p.z, undefined, this.nr);
      }
    }
    for (const n of BADA) {
      fart[n] += ((mal[n] - boj[n]) * (drar ? 90 : 70) - fart[n] * (drar ? 14 : 2.6)) * DT;
      boj[n] += fart[n] * DT;
    }
    if (haller && this.ner < 0.02) bygg.hand('hav:hakar', p.x + p.at * SNORET, 0.5, p.z);
    fart[2] += ((haller ? 1 : 0) - this.ner) * 60 * DT - fart[2] * (haller ? 12 : 5) * DT;
    this.ner += fart[2] * DT;
    // Benet sjunker sakta ner till den som väntar under det.
    if (ben.tid < 0 || this.tom) return;
    ben.tid += DT;
    ben.y = Math.max(0.55, ben.y - (0.5 + ben.tid * 2.2) * DT);
    const [x, z] = this.under;
    if (ben.tid > 0.3 && v.hundar.some((h, i) => Math.hypot(h.x - x, h.z - z) < v.typer[i].kropp.radie + 0.5 && Math.abs(h.y + 0.5 - ben.y) < 0.9)) this.r.ge(p.godis, x, ben.y, z);
  }
}

/** Ankaret håller kvar sköldpaddan. Dras det loss ur sanden stiger hon och simmar sin väg, och öppningen är fri. */
export class Ankare {
  readonly krok: Krok;
  z: number;
  los: boolean;
  tid = 0;
  drar = 0;
  fart = 0;
  private kropp: Kroppen;
  private padda: Kroppen;
  constructor(readonly p: NonNullable<Havsplan['ankare']>, private r: Revet) {
    this.los = r.bygg.lost('ankaret');
    this.z = this.los ? p.till : p.z;
    if (this.los) this.tid = 99;
    const jag = this;
    this.krok = { id: 'ankaret', x: p.x, get z() { return jag.z; }, y: [0.2, 2.1], kant: true, fram: Infinity, r: 0.24, kan: () => !this.los };
    this.kropp = r.bygg.rund(p.x, 2.4, this.z, 0.4, 2.6, !this.los);
    this.padda = r.bygg.rund(p.padda.x, 6.4, p.padda.z, p.padda.r, 6.6, !this.los);
  }
  /** 0 = där det satt, 1 = lossnar. */
  get dragen() {
    return (this.p.z - this.z) / (this.p.z - this.p.till);
  }
  steg() {
    if (this.los) {
      this.tid += DT;
      if (this.tid > P.paddaBort) this.padda.form.setEnabled(false);
      return;
    }
    this.drar = this.r.drar(this.krok, [0, -1]);
    this.fart = narma(this.fart, this.drar === 2 ? P.ankarFart : 0, 3, 8);
    this.z -= this.fart * DT;
    if (this.fart > 0) this.kropp.form.setTranslation({ x: this.p.x, y: 1.1, z: this.z });
    if (this.z > this.p.till) return;
    this.los = true;
    this.kropp.form.setEnabled(false);
    this.r.bygg.hand('hav:ankare', this.p.x, 0.5, this.z);
    this.r.bygg.framsteg();
  }
}

/** En klocka av gelé som kastar upp den som landar på den. */
export class Manet {
  /** Sekunder sedan någon studsade, och hur hårt. */
  tid = 9;
  hart = 0;
  /** Ligger något över den kastar den ingen. */
  fri = () => true;
  private vila = [0, 0];
  constructor(readonly p: Manetplats, readonly nr: number, private r: Revet) {}
  /** Den gungar sakta upp och ner. */
  get y() {
    return this.p.y + Math.sin(this.r.v.stegNr * DT * 0.9 + this.nr * 1.7) * 0.16;
  }
  steg() {
    this.tid += DT;
    if (!this.fri()) return;
    this.r.v.hundar.forEach((h, i) => {
      this.vila[i] -= DT;
      const topp = this.y;
      if (this.vila[i] > 0 || Math.hypot(h.x - this.p.x, h.z - this.p.z) > this.p.r + 0.15 || h.y > topp + 0.25 || h.y < topp - 0.85 || h.vy > 1.5) return;
      const liten = this.r.v.typer[i].storlek === 'liten';
      // Den som är uppblåst studsar på sitt eget sätt.
      if (liten && this.r.blas?.lyfter) return void (this.tid = 0, this.hart = 1, this.vila[i] = 0.5);
      h.vy = this.p.kraft[liten ? 0 : 1];
      h.antalHopp++;
      this.vila[i] = 0.5;
      this.tid = 0;
      this.hart = liten ? 0.7 : 1;
      this.r.simning.sim[i].tag = 0;
      this.r.bygg.hand('hav:studs', h.x, topp, h.z, i, this.nr);
    });
  }
}

/** Pusslen i de tre första scenerna. */
export class Revet {
  readonly spon: Spo[];
  readonly propp?: Propp;
  readonly draken?: Draken;
  readonly ankare?: Ankare;
  readonly jatte?: Jattemussla;
  readonly bat?: Roddbat;
  readonly snackor: Snacka[];
  /** Sekunder sedan varje lockbete rapade. */
  readonly rap: number[];
  /** Porten: hur öppen den är, och vilka av ögonen som har sett ljuset från sin pärla. */
  oppen = 0;
  readonly ogon: boolean[];
  readonly maneter: Manet[];
  readonly blas?: Uppblast;
  readonly krabban?: Jattekrabba;
  readonly fors?: Forsen;
  readonly rockan?: Rockan;
  readonly hyss?: Havshyss;
  private portkropp?: Kroppen;
  /** Pärlljuset som väcker porten, när banan har någon port. */
  portljus?: Portljuset;
  /** Skalen när de står öppna, längs väggarna. */
  private skalen: Kroppen[] = [];
  /** Sekunder sedan porten senast slog upp ett öga. */
  private blick = 9;

  constructor(readonly plan: Havsplan, readonly v: Varld, readonly bygg: Byggare, readonly simning: Simning) {
    this.spon = plan.spon.map((p, i) => new Spo(p, i, this));
    if (plan.propp) this.propp = new Propp(plan.propp, this);
    if (plan.ankare) this.ankare = new Ankare(plan.ankare, this);
    if (plan.jatte) this.jatte = new Jattemussla(plan.jatte, this);
    if (plan.bat) this.bat = new Roddbat(plan.bat, v, bygg);
    this.snackor = plan.snackor.map((p, i) => nySnacka(p, i, this));
    this.ogon = this.snackor.map(() => this.snackor.every((q) => q.tagen));
    this.rap = plan.lockbeten.map(([x, y, z]) => (bygg.rund(x, y + 1.5, z, P.snackR * 0.92, 1.8, true), 99));
    this.maneter = plan.maneter.map((p, i) => new Manet(p, i, this));
    if (plan.blas) this.blas = new Uppblast(plan.blas, this.maneter, v, bygg, simning);
    if (plan.drake) this.draken = new Draken(plan.drake, v, bygg, simning);
    if (plan.krabba) this.krabban = new Jattekrabba(plan.krabba, v, bygg, simning);
    if (plan.fors) this.fors = new Forsen(plan.fors, v, bygg, simning);
    if (plan.rocka) this.rockan = new Rockan(plan.rocka, v, bygg, simning);
    if (plan.port) {
      this.portkropp = bygg.block(plan.port);
      this.oppen = +bygg.lost('porten');
      this.portljus = new Portljuset(v, bygg, this.snackor.length, this.oppen >= 1);
      this.portkropp.form.setEnabled(this.oppen < 1);
      this.skalen = (plan.skalen ?? []).map((q) => bygg.block(q));
      for (const q of this.skalen) q.form.setEnabled(this.oppen >= 1);
    }
    simning.krokar.push(...[...this.spon, this.propp, this.ankare, this.jatte, this.kittlig].flatMap((q) => (q ? [q.krok] : [])));
    if (plan.hyss) this.hyss = new Havshyss(plan.hyss, v, bygg, simning);
    simning.murar = plan.murar ?? [];
    // Ankaret är tungt. Hos den kittliga drar den vars tur det är lite starkare, så att slangen glider även om ingen släpper efter.
    simning.trogt = (i) => {
      const { krok } = simning, { ankare, kittlig } = this;
      return !krok ? 1 : krok === ankare?.krok ? 0.8 : krok === kittlig?.krok && kittlig.tur !== i ? P.kittlaEmot : 1;
    };
  }
  /** Snäckan som skrattar, om banan har någon. */
  get kittlig() {
    return this.snackor.find((q): q is Kittlig => q instanceof Kittlig);
  }

  /** Hur många hundar som drar åt det hållet i det slangen ligger runt. */
  drar(k: Krok, hall: 'upp' | [number, number]) {
    return this.simning.krok === k ? BADA.filter((i) => this.simning.drar(i, hall)).length : 0;
  }
  /** Ger hundarna ett godis som kapitlet har hand om. */
  ge(n: number | undefined, x: number, y: number, z: number) {
    if (n === undefined || this.v.godis.has(n)) return;
    this.v.godis.add(n);
    this.bygg.hand('godis', x, y, z);
  }
  /** Pärlorna som hundarna bär på slangen, och som lyser. */
  parlor() {
    return this.snackor.filter((q) => q.tagen && q.tid > P.parlaTid).length;
  }

  steg() {
    for (const q of [...this.spon, this.propp, this.ankare, this.jatte, this.bat, ...this.snackor, ...this.maneter, this.blas, this.draken, this.krabban, this.fors, this.rockan, this.hyss]) q?.steg();
    for (let i = 0; i < this.rap.length; i++) this.rap[i] += DT;
    this.portsteg();
  }
  /** Porten är en mussla som sover tills hon ser ljus. Varje pärla väcker sitt öga när hundarna kommer med den, och ser hon alla tre på nära håll slår hon upp sig. */
  private portsteg() {
    const { port } = this.plan;
    if (!port || !this.portkropp || this.oppen >= 1) return;
    const langt = Math.max(...this.v.hundar.map((h) => h.z)) - port.z, i = this.ogon.findIndex((sett, n) => !sett && this.snackor[n].tagen && this.snackor[n].tid > P.parlaTid);
    this.blick += DT;
    // Ett öga i taget, även när de kommer med flera pärlor på en gång.
    if (i >= 0 && langt < P.portSer && this.blick > P.ogaVila) {
      this.ogon[i] = true;
      this.blick = 0;
      this.bygg.hand('hav:oga', port.x, 4, port.z, undefined, i);
      this.bygg.framsteg();
    }
    const ljuset = this.portljus!;
    ljuset.redo = langt < P.portNara && this.ogon.every(Boolean) && this.blick > P.ogaVila;
    ljuset.steg();
    if (!this.oppen && !ljuset.klar) return;
    if (!this.oppen) this.bygg.hand('hav:port', port.x, 3, port.z);
    this.oppen = Math.min(1, this.oppen + DT / P.portTid);
    if (this.oppen < 1) return;
    this.portkropp.form.setEnabled(false);
    for (const q of this.skalen) q.form.setEnabled(true);
    this.bygg.framsteg();
  }
  skall(h: HundLage) {
    for (const q of [...this.spon, ...this.snackor]) q.skall(h);
    this.draken?.skall(h);
    this.krabban?.skall(h);
    this.portljus?.skall(h);
    this.hyss?.skall(h);
    this.plan.lockbeten.forEach(([x, y, z], i) => {
      if (Math.hypot(h.x - x, h.z - z) > INST.forma.radie || this.rap[i] < 1.4) return;
      this.rap[i] = 0;
      this.bygg.hand('hav:rap', x, y + 1, z, undefined, i);
    });
  }
  grepp(): Handtag[] {
    return [
      ...this.spon.flatMap((q) => q.grepp()), ...(this.propp?.grepp() ?? []), ...(this.jatte?.grepp() ?? []), ...(this.krabban?.grepp() ?? []), ...(this.portljus?.grepp() ?? []),
      ...this.snackor.flatMap((q) => (q instanceof Tung && !q.tagen && q.vaken > 0 ? [{ id: q.p.id, ...q.p.hall!, r: P.nara, y: q.p.y }] : q instanceof Rymling ? q.grepp() : [])),
    ];
  }
  /** Runda saker att simma runt, för datorns hund: x, z, radie och hur höga de är. */
  runt(): [number, number, number, number][] {
    const { propp, ankare, jatte, draken } = this;
    return [
      ...(draken?.p.strommar.flatMap(({ sten, hal }): [number, number, number, number][] => [[sten.x, sten.z, 0.5, 2.4], [hal.x - 0.7, hal.z, 1.6, 3], [hal.x - 2.6, hal.z, 1.9, 3]]) ?? []),
      ...(propp && !propp.borta ? [[propp.p.x, propp.p.z, 1.1, 2.4] as [number, number, number, number]] : []),
      ...(ankare && !ankare.los ? [[ankare.p.x, ankare.z, 0.5, 2.6], [ankare.p.padda.x, ankare.p.padda.z, ankare.p.padda.r, 9]] as [number, number, number, number][] : []),
      ...(jatte ? [[jatte.p.x, jatte.p.z, jatte.p.r, 2.4] as [number, number, number, number]] : []),
      ...this.snackor.map((q): [number, number, number, number] => [q.x, q.z, q.p.r, q.p.y + 1.5]),
      ...this.plan.lockbeten.map(([x, y, z]): [number, number, number, number] => [x, z, P.snackR * 0.92, y + 1.5]),
    ];
  }
  losta() {
    return [
      ...(this.draken && !this.draken.nu ? ['draken'] : []), ...(this.propp?.borta ? ['proppen'] : []), ...(this.ankare?.los ? ['ankaret'] : []), ...(this.bat?.loss ? ['baten'] : []), ...this.snackor.filter((q) => q.tagen).map((q) => q.p.id), ...(this.plan.port && this.oppen >= 1 ? ['porten'] : []), ...(this.blas?.fas === 'klar' ? ['uppblast'] : []), ...(this.krabban?.fas === 'borta' ? ['krabban'] : []), ...(this.fors?.fas === 'klar' ? ['strommen'] : []), ...(this.rockan?.fas === 'klar' ? ['rockan'] : []),
    ];
  }
}
