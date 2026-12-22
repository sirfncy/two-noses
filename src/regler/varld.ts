import RAPIER from '@dimforge/rapier3d-compat';
import { INST } from '../installningar';
import { yta } from '../varldar/yta';
import { JORD, SKAL, skalX, kant, kanter, type Bana, type Block, type Blomma, type Moment, type Morot, type Port, type Tung, type Tyngd } from './bana';
import type { Styrning } from './styrning';

export interface Kropp {
  radie: number;
  hojd: number;
}
/** Det reglerna behöver veta om en karaktär. */
export interface HundTyp {
  kropp: Kropp;
  /** Så högt hunden hoppar, i meter. */
  hopphojd: number;
  formaga: 'skall' | 'klibb';
  storlek: 'liten' | 'stor';
}
export interface HundLage {
  x: number;
  y: number;
  z: number;
  /** Fart i marken, m/s. */
  vx: number;
  vz: number;
  vy: number;
  vinkel: number;
  paMarken: boolean;
  /** Räknare som grafiken kan följa. */
  antalHopp: number;
  antalFormaga: number;
  antalGrav: number;
  antalRull: number;
  hallerFormaga: boolean;
  /** Det hunden håller fast, eller tomt. */
  fast: string;
  knuffar: boolean;
  /** Sekunder kvar i bubblan. */
  bubbla: number;
  /** Det hunden åker på: 'humla' eller båtens id. Tomt när den springer själv. */
  ombord: string;
}
export type Handelse = { typ: 'skall' | 'klibb' | 'blomma' | 'plums' | 'bubbla' | 'plask' | 'knuffklar' | 'port' | 'morot' | 'godis' | 'ben' | 'skal' | 'studs' | 'groda' | 'valter' | 'pol' | 'grav' | 'fynd' | 'rulla' | 'ombord' | 'duns' | 'landat' | 'avfard' | 'sak' | 'yl'; x: number; y: number; z: number; hund?: number };

/** Det som sparas vid en vattenskål. */
export interface Sparat {
  v: 1;
  bana: string;
  skal: number;
  losta: string[];
  godis: number[];
  ben: number[];
  klar: boolean;
}

const { rorelse: R, steg: DT, forma: F } = INST;
/** Luft mellan hunden och marken som Rapier behöver för att räkna stabilt. */
const GLIPA = 0.05;
// Alla hopp tar lika lång tid. Hundens hopphöjd ger farten uppåt och hur tungt den faller.
const luftTid = R.hopplangd / R.fart;
const tyngd = (hopphojd: number) => (8 * hopphojd) / luftTid ** 2;
/** Så högt över vattnet ligger en sten eller båtens däck, räknat från marken. */
const BATDACK = 0.25;
const DJUP = -2.2; // så långt ner i vattnet innan bubblan kommer
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Fast { form: RAPIER.Collider }
export interface BlommaLage { b: Blomma; kvar: number; haller: boolean; dx: number }
/** grodTid räknar ner till grodans nästa hopp, när någon har skällt på den. */
export interface TungLage { t: Tung; x: number; z: number; f: number; klar: boolean; knuffas: boolean; grodTid: number | null; /** Hur långt båten har åkt, från 0 till 1. */ over: number }
export interface PortLage { p: Port; oppen: boolean; last: boolean; tryckt: boolean }
/** En jordhög med ett ben i. tid räknar ner medan benet flyger upp. */
export interface JordLage { godis: number; x: number; z: number; tag: number; tid: number; klar: boolean }
/** Vad handlingsknappen gör just nu. */
export type Handling = { typ: 'formaga' | 'rulla' } | { typ: 'grav'; jord: JordLage };
export interface MorotLage { m: Morot; vuxen: number }

/** Spelreglerna, helt utan bild. Samma styrning ger alltid samma resultat. */
export class Varld {
  readonly hundar: [HundLage, HundLage];
  stegNr = 0;
  /** Hoppar själv vid kanter och hinder (Liten tass och datorn). */
  readonly auto: [boolean, boolean] = [false, false];
  /** Ett tryck fäster, nästa släpper (Liten tass). */
  readonly vaxla: [boolean, boolean] = [false, false];
  handelser: Handelse[] = [];

  readonly blommor: BlommaLage[];
  readonly tunga: TungLage[];
  readonly portar: PortLage[];
  readonly morotter: MorotLage[];
  readonly jord: JordLage[];
  readonly kanna = { tyngd: null as Tyngd | null };
  readonly humla = { x: 0, y: 0, z: 0, flyger: false, framme: false, fastnat: 0, vid: 0, aterigen: 0 };
  readonly godis: Set<number> = new Set();
  readonly ben: Set<number> = new Set();
  readonly avslojat: number[];
  skal = 0;
  sakHittad = false;
  klar = false;
  /** Sekunder sedan något löstes. */
  utanFramsteg = 0;

  private varld: RAPIER.World;
  private styrning: RAPIER.KinematicCharacterController;
  private inre: { kropp: RAPIER.RigidBody; form: RAPIER.Collider; mitt: number; buffert: number; kant: number; vila: number; trygg: [number, number, number]; fastVal: boolean; upptagen: number; mal: [number, number, number] | null; ylTid: number; kvarILuft: number; tak: number; hang: number; /** Riktningen hunden knuffar åt och en punkt mitt bakom saken. */ knuff: [number, number, number, number] | null }[];
  private baraStor = new Set<number>();
  private blomForm: (Fast | null)[];
  private tungForm: Fast[];
  private broForm: (Fast | null)[];
  private portForm: Fast[];
  private morotForm: Fast[];
  private jordForm: Fast[];
  private lostVidSkal: string[] = [];
  private momentNr = -1;
  private grodTid = 0;

  static async skapa(hundar: readonly [HundTyp, HundTyp], bana: Bana = yta, sparat?: Sparat | null) {
    await RAPIER.init();
    return new Varld(hundar, bana, sparat ?? null);
  }

  private constructor(readonly typer: readonly [HundTyp, HundTyp], readonly bana: Bana, sparat: Sparat | null) {
    const v = (this.varld = new RAPIER.World({ x: 0, y: 0, z: 0 }));
    v.timestep = DT;
    const lada = (x: number, y: number, z: number, a: number, b: number, c: number) => ({ form: v.createCollider(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z)) });
    const block = (b: Block) => lada(b.x, b.topp - b.h / 2, b.z, b.b / 2, b.h / 2, b.d / 2);
    const rund = (x: number, topp: number, z: number, r: number, h: number, pa: boolean) => {
      const form = v.createCollider(RAPIER.ColliderDesc.cylinder(h / 2, r).setTranslation(x, topp - h / 2, z));
      form.setEnabled(pa);
      return { form };
    };
    for (const b of bana.block) {
      const f = block(b);
      if (b.typ === 'hal') this.baraStor.add(f.form.handle);
      if (b.typ !== 'mark') continue;
      // Den kurvade stranden: halvmetersbreda remsor som sticker ut från marken.
      const fri = kanter(bana, b);
      for (const [s, ja] of [[1, fri.fram], [-1, fri.bak]] as const)
        for (let x = 0.25 - b.b / 2; ja && x < b.b / 2; x += 0.5) {
          const z = b.z + (s * b.d) / 2, ut = kant(z, x);
          if (ut > 0.02) lada(x, b.topp - b.h / 2, z + (s * (ut - 1)) / 2, 0.25, b.h / 2, (ut + 1) / 2);
        }
    }
    const zM = (bana.zMin + bana.zMax) / 2, zL = (bana.zMax - bana.zMin) / 2;
    for (const s of [-1, 1]) {
      lada(s * (bana.bredd / 2 + 0.5), 10, zM, 0.5, 20, zL + 1);
      lada(0, 10, zM + s * (zL + 0.5), bana.bredd, 20, 0.5);
    }
    if (bana.kanna) rund(bana.kanna.x, 5, bana.kanna.z, bana.kanna.r, 6, true);
    for (const h of bana.hyss) if (h.typ === 'svamp') rund(h.x, 0.6, h.z, h.r, 1, true);
    // Skålen är två låga trappsteg, så att hundarna springer upp på den utan att hoppa.
    for (const s of bana.skalar) {
      rund(skalX(s), s.y + SKAL.hojd / 2, s.z, SKAL.nere, SKAL.hojd / 2, true);
      rund(skalX(s), s.y + SKAL.hojd, s.z, SKAL.uppe, SKAL.hojd, true);
    }

    const losta = new Set(sparat?.losta);
    this.blommor = bana.blommor.map((b) => ({ b, kvar: 0, haller: false, dx: 0 }));
    this.blomForm = bana.blommor.map((b) => (b.tulpan ? null : rund(b.x, b.y, b.z, b.r, 0.4, false)));
    this.tunga = bana.tunga.map((t) => { const k = losta.has(t.id); const [x, z] = k ? (t.farja ?? t.till) : [t.x, t.z]; return { t, x, z, f: k ? 1 : 0, klar: k, knuffas: false, grodTid: null, over: k ? 1 : 0 }; });
    this.tungForm = this.tunga.map((q) => rund(q.x, q.t.h, q.z, q.t.r, q.t.h, true));
    this.broForm = bana.tunga.map((t) => (t.bro ? block(t.bro) : null));
    this.tunga.forEach((q, i) => {
      this.broForm[i]?.form.setEnabled(q.klar);
      if (q.klar) this.tungFramme(i);
    });
    this.portar = bana.portar.map((p, i) => ({ p, oppen: losta.has(`port${i}`), last: losta.has(`port${i}`), tryckt: false }));
    this.portForm = bana.portar.map((p) => block(p.block));
    this.portar.forEach((p, i) => this.portForm[i].form.setEnabled(!p.oppen));
    this.morotter = (bana.kanna?.morotter ?? []).map((m, i) => ({ m, vuxen: losta.has(`morot${i}`) ? 1 : 0 }));
    this.morotForm = this.morotter.map((q) => rund(q.m.x, q.m.topp, q.m.z, q.m.r, q.m.topp, q.vuxen >= 1));
    if (bana.humla) Object.assign(this.humla, { x: bana.humla.x, y: bana.humla.y, z: bana.humla.z });
    this.avslojat = bana.godis.map(() => 0);
    sparat?.godis.forEach((g) => g < bana.godis.length && this.godis.add(g));
    sparat?.ben.forEach((g) => g < bana.ben.length && this.ben.add(g));
    // Ett ben som redan är taget har lämnat ett hål efter sig.
    this.jord = bana.godis.flatMap((g, n) => (g.jord ? [{ godis: n, x: g.x, z: g.z, tag: 0, tid: 0, klar: this.godis.has(n) }] : []));
    this.jordForm = this.jord.map((j) => rund(j.x, JORD.hojd, j.z, JORD.r * 0.75, JORD.hojd, !j.klar));
    this.skal = klam(sparat?.skal ?? 0, 0, Math.max(0, bana.skalar.length - 1));
    // Efter humlans resa står den kvar där den landade.
    if (losta.has('humla') && bana.humla) Object.assign(this.humla, { framme: true, x: 4, y: 0.4, z: bana.humla.slut - 2 });

    this.lostVidSkal = this.losta();

    this.styrning = v.createCharacterController(GLIPA);
    this.styrning.setNormalNudgeFactor(0.001);
    this.styrning.enableAutostep(0.3, 0.2, true);
    this.styrning.enableSnapToGround(0.2);
    this.styrning.setMaxSlopeClimbAngle((50 * Math.PI) / 180);

    const s = bana.skalar[this.skal];
    const [sx, sy, sz] = s ? [s.x, s.y, s.z] : bana.start;
    const avst = bana === yta ? 2 : 1.6;
    const lagen = typer.map((_, i): HundLage => ({ x: sx + (i ? avst : -avst), y: sy, z: sz, vx: 0, vy: 0, vz: 0, vinkel: bana === yta ? 0 : Math.PI, paMarken: true, antalHopp: 0, antalFormaga: 0, antalGrav: 0, antalRull: 0, hallerFormaga: false, fast: '', knuffar: false, bubbla: 0, ombord: '' }));
    this.hundar = lagen as [HundLage, HundLage];
    this.inre = typer.map(({ kropp: k }, i) => {
      const mitt = k.hojd / 2 + GLIPA;
      const kropp = v.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(lagen[i].x, sy + mitt, sz));
      const form = v.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, k.hojd / 2 - k.radie), k.radie), kropp);
      return { kropp, form, mitt, buffert: 0, kant: 0, vila: 0, trygg: [lagen[i].x, sy, sz], fastVal: false, upptagen: 0, mal: null, ylTid: -99, kvarILuft: 0, tak: Infinity, hang: 0, knuff: null };
    });
    v.step();
  }

  /** Hunden med en viss förmåga. Banorna frågar efter förmåga, aldrig efter namn. */
  med(formaga: 'skall' | 'klibb'): 0 | 1 {
    return this.typer[0].formaga === formaga ? 0 : 1;
  }
  tung(id: string) {
    return this.tunga.find((t) => t.t.id === id)!;
  }
  blomma(id: string) {
    return this.blommor.find((b) => b.b.id === id)!;
  }
  /** Var spelarna är i berättelsen: det första momentet som inte är löst. */
  moment(): Moment | null {
    return this.bana.moment.find((m) => !m.extra && !m.klar(this)) ?? null;
  }
  private hand(typ: Handelse['typ'], x: number, y: number, z: number, hund?: number) {
    if (this.handelser.length > 60) this.handelser.shift();
    this.handelser.push({ typ, x, y, z, hund });
  }

  private losta() {
    const losta = this.tunga.filter((t) => t.klar).map((t) => t.t.id);
    this.portar.forEach((p, i) => p.last && losta.push(`port${i}`));
    this.morotter.forEach((m, i) => m.vuxen >= 1 && losta.push(`morot${i}`));
    if (this.humla.framme) losta.push('humla');
    return losta;
  }
  /** Godis och guldben sparas direkt. Pusslen sparas som de var vid den senaste vattenskålen. */
  sparning(): Sparat {
    const tal = (s: Set<number>) => [...s].sort((a, b) => a - b);
    return { v: 1, bana: this.bana.id, skal: this.skal, losta: this.lostVidSkal, godis: tal(this.godis), ben: tal(this.ben), klar: this.klar };
  }
  /** Höjden på det som finns rakt under hunden, eller null över vatten. */
  under(i: 0 | 1) {
    const h = this.hundar[i], y = this.stralNer(i, h.x, h.z, h.y + 0.3);
    return y === null || y < -0.5 ? null : y;
  }

  /** Ett fast steg på 1/60 sekund. */
  steg(styr: readonly [Styrning, Styrning]) {
    this.stegNr++;
    this.hundar.forEach((h, i) => {
      const q = this.inre[i], s = styr[i];
      if (h.ombord) this.formaga(h, i, s);
      else if (h.bubbla > 0) this.svava(h, i);
      else this.flytta(h, i, s);
      if (h.paMarken && h.y > -0.1) q.kvarILuft = 0;
    });
    this.blommorna(styr);
    this.tungt(styr);
    this.portarna();
    this.vattnet();
    this.flyg(styr);
    this.samla();
    this.varld.step();
  }

  // ---------- Hundarna ----------
  private formaga(h: HundLage, i: number, s: Styrning) {
    const q = this.inre[i], gor = this.handling(i as 0 | 1);
    q.vila -= DT;
    q.upptagen -= DT;
    if (gor.typ !== 'formaga') {
      // Samma knapp gör något annat här. Trycket ska inte ligga kvar och fästa klibbet efteråt.
      q.fastVal = h.hallerFormaga = false;
      if (s.formaga > 0 && q.upptagen <= 0) this.gorHandling(h, i, gor);
      return;
    }
    if (this.vaxla[i] && s.formaga % 2 === 1) q.fastVal = !q.fastVal;
    h.hallerFormaga = s.hallerFormaga || (this.vaxla[i] && q.fastVal);
    if (s.formaga > 0 && q.vila <= 0) {
      h.antalFormaga++;
      q.vila = INST.skallPaus;
      q.ylTid = this.stegNr * DT;
      this.hand(this.typer[i].formaga, h.x, h.y, h.z, i);
      this.vack(h, this.typer[i].formaga);
      if (this.typer[i].formaga === 'skall') this.skall(h);
    }
  }

  /** Bygget: hoppar till kapitlets sista moment. Här är det slutet av flygturen, strax före sista tunneln. */
  tillSlutet() {
    const q = this.humla, sist = this.bana.humla?.hinder.at(-1);
    if (!sist) return;
    this.hundar.forEach((h) => (h.ombord = 'humla'));
    Object.assign(q, { x: 0, y: sist.y, z: sist.z + 26, flyger: true });
  }

  /** Knappen känner av var hunden står: gräver vid en jordhög, rullar sig i leran och använder annars förmågan. */
  handling(i: 0 | 1): Handling {
    const h = this.hundar[i];
    if (h.ombord || h.bubbla > 0 || !h.paMarken || h.y > 0.6) return { typ: 'formaga' };
    const avst = (q: { x: number; z: number }) => Math.hypot(q.x - h.x, q.z - h.z);
    const jord = this.jord.find((j) => !j.klar && avst(j) < JORD.r + this.typer[i].kropp.radie + 0.35);
    if (jord) return { typ: 'grav', jord };
    return { typ: this.bana.hyss.some((q) => q.typ === 'pol' && avst(q) < q.r) ? 'rulla' : 'formaga' };
  }
  private gorHandling(h: HundLage, i: number, gor: Handling) {
    const q = this.inre[i], H = INST.handling;
    if (gor.typ === 'rulla') {
      q.upptagen = H.rullTid;
      h.antalRull++;
      return this.hand('rulla', h.x, h.y, h.z, i);
    }
    if (gor.typ !== 'grav') return;
    const j = gor.jord;
    q.upptagen = H.gravTid;
    h.antalGrav++;
    if (Math.hypot(j.x - h.x, j.z - h.z) > 0.3) h.vinkel = Math.atan2(j.x - h.x, j.z - h.z);
    this.hand('grav', j.x, h.y, j.z, i);
    if (++j.tag < H.tag) return;
    j.klar = true;
    j.tid = H.fyndTid;
    this.jordForm[this.jord.indexOf(j)].form.setEnabled(false);
    this.hand('fynd', j.x, 0, j.z, i);
  }

  /** Båda hundarna väcker blommor, var och en sina. Blommor på samma ranka vaknar tillsammans. */
  private vack(h: HundLage, formaga: 'skall' | 'klibb') {
    const mina = this.blommor.filter((q) => (q.b.vackare ?? 'skall') === formaga), nara = (q: BlommaLage) => Math.hypot(q.b.x - h.x, q.b.z - h.z) < F.radie + q.b.r;
    const rotter = new Set(mina.filter((q) => q.b.rot && nara(q)).map((q) => q.b.rot));
    for (const q of mina) {
      if (!(nara(q) || rotter.has(q.b.rot ?? '')) || (q.b.blockas && !this.tung(q.b.blockas).klar)) continue;
      if (q.kvar <= 0) this.hand('blomma', q.b.x, q.b.y, q.b.z);
      q.kvar = Math.max(q.kvar, q.b.tid);
    }
  }
  private skall(h: HundLage) {
    const nara = (x: number, z: number, r = 0) => Math.hypot(x - h.x, z - h.z) < F.radie + r;
    // Ett skall räcker: grodan skuttar hela vägen själv, se `grodan`.
    for (const q of this.tunga) {
      const vid = this.grodplats(q);
      if (!q.klar && q.grodTid === null && vid && nara(vid[0], vid[2])) q.grodTid = 0;
    }
    this.bana.godis.forEach((g, n) => {
      if (g.dold && nara(g.x, g.z)) this.avslojat[n] = F.avslojar;
    });
    for (const g of this.bana.hyss)
      if (g.typ === 'groda' && nara(g.x, g.z) && this.stegNr > this.grodTid) {
        this.grodTid = this.stegNr + 60;
        this.hand('groda', g.x, 0, g.z);
      }
  }

  /** Grodan skuttar närmare, hopp för hopp. Sist hoppar den upp på saken, och då välter den. */
  private grodan(q: TungLage, n: number) {
    const vid = this.grodplats(q);
    if (q.klar || !vid || q.grodTid === null || (q.grodTid -= DT) > 0) return;
    q.grodTid = INST.grodhopp;
    q.f = Math.min(1, q.f + 1 / q.t.groda!.length + 1e-6);
    this.hand('groda', vid[0], vid[1], vid[2]);
    if (q.f < 1) return;
    q.klar = true;
    this.tungFramme(n);
    this.hand('valter', q.x, 0, q.z);
  }

  /** Var grodan sitter just nu. */
  grodplats(q: TungLage) {
    const g = q.t.groda;
    return g ? g[Math.min(g.length - 1, Math.floor(q.f * g.length + 1e-3))] : null;
  }

  /** Det som går att hålla fast just nu: det närmaste inom räckhåll. */
  private fastbart(h: HundLage) {
    const val = [...this.bana.rotter.map((r) => ({ id: r.id, d: Math.hypot(r.x - h.x, r.z - h.z) })), ...this.blommor.filter((q) => q.b.tulpan).map(({ b }) => ({ id: b.id, d: Math.hypot(b.x - h.x, b.z - h.z) - b.r }))];
    // Den som redan håller i något släpper inte för att något annat råkar vara närmare.
    const nara = val.filter((q) => q.d < F.radie).sort((a, b) => a.d - b.d);
    return (nara.find((q) => q.id === h.fast) ?? nara[0])?.id ?? '';
  }

  private stralNer(i: number, x: number, z: number, y: number) {
    const t = this.varld.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 14, true, undefined, undefined, this.inre[i].form, undefined, (c) => c.handle !== this.inre[i ? 0 : 1].form.handle && !(this.baraStor.has(c.handle) && this.typer[i].storlek === 'liten'));
    return t ? y - t.timeOfImpact : null;
  }

  /** Liten tass: hoppar när något finns att landa på, och stannar vid kanten när det inte gör det. */
  private autohopp(h: HundLage, i: number, dx: number, dz: number): 'hoppa' | 'stanna' | null {
    const q = this.inre[i], r = this.typer[i].kropp.radie, hopphojd = this.typer[i].hopphojd, topp = h.y + hopphojd - 0.05;
    const hojd = (d: number) => this.stralNer(i, h.x + dx * d, h.z + dz * d, topp + 0.05);
    // Låga trappsteg, som vattenskålen, går hunden uppför utan att hoppa.
    let steg = h.y;
    for (const d of [r, r + 0.12, r + 0.28, r + 0.45]) {
      const y = hojd(d);
      if (y !== null && y > topp) return null; // en vägg
      if (y !== null && y > steg + 0.32) {
        q.mal = [h.x + dx * (d + r + 0.2), y, h.z + dz * (d + r + 0.2)];
        return 'hoppa';
      }
      if (y !== null) steg = Math.max(steg, y);
    }
    const nara = hojd(0.4);
    if (nara !== null && nara > h.y - 0.5) return null; // marken fortsätter
    const nerstigning = nara !== null && nara > -0.5;
    for (let d = 0.6; d <= 3.3; d += 0.1) {
      const y = hojd(d);
      if (y === null || y < -0.5 || y > topp || (nerstigning && y < h.y - 0.4)) continue;
      const kvar = (luftTid / 2) * (1 + Math.sqrt(Math.max(0, 1 - (y - h.y) / hopphojd)));
      const inat = hojd(d + 0.45);
      const mal = inat !== null && Math.abs(inat - y) < 0.3 ? d + 0.45 : d + 0.15;
      if (mal > R.fart * 1.1 * kvar) continue;
      q.mal = [h.x + dx * mal, y, h.z + dz * mal];
      return 'hoppa';
    }
    return nerstigning ? null : 'stanna';
  }

  private flytta(h: HundLage, i: number, s: Styrning) {
    const q = this.inre[i], annan = this.hundar[i ? 0 : 1], g = tyngd(this.typer[i].hopphojd);
    this.formaga(h, i, s);
    const fore = h.fast;
    h.fast = h.hallerFormaga && h.paMarken && this.typer[i].formaga === 'klibb' ? this.fastbart(h) : '';
    if (fore && !h.fast) q.fastVal = false;
    // Trycket ska inte ligga kvar och fästa senare någon annanstans.
    if (this.vaxla[i] && !h.fast && this.typer[i].formaga === 'klibb') q.fastVal = false;

    const still = !!h.fast || q.upptagen > 0;
    let sx = still ? 0 : s.x, sz = still ? 0 : s.z, hopp = s.hopp;
    const langd = Math.hypot(sx, sz);
    if (this.auto[i] && h.paMarken && langd > 0.2) {
      const val = this.autohopp(h, i, sx / langd, sz / langd);
      if (val === 'hoppa') hopp = 1;
      else {
        q.mal = null;
        if (val === 'stanna') h.vx = h.vz = sx = sz = 0;
      }
    }
    const l2 = Math.hypot(sx, sz);
    const k = l2 > 1 ? 1 / l2 : 1;
    let mx = sx * k * R.fart, mz = sz * k * R.fart;
    if (q.mal && !h.paMarken) {
      // Dragning mot landningen: precis den fart som behövs för att komma fram i tid.
      const [tx, ty, tz] = q.mal;
      const kvar = (h.vy + Math.sqrt(Math.max(0, h.vy * h.vy + 2 * g * (h.y - ty)))) / g;
      if (kvar > 0.03) {
        mx = (tx - h.x) / kvar;
        mz = (tz - h.z) / kvar;
        const f = Math.hypot(mx, mz);
        if (f > R.fart * 1.1) (mx *= (R.fart * 1.1) / f), (mz *= (R.fart * 1.1) / f);
      }
    }
    if (q.knuff && h.paMarken) {
      // Den som knuffar rakt nog hålls kvar mitt bakom, så att saken inte glider undan. Med spaken åt sidan går man därifrån.
      const [rx, rz, cx, cz] = q.knuff, fram = mx * rx + mz * rz, sida = mz * rx - mx * rz, ur = (h.z - cz) * rx - (h.x - cx) * rz;
      if (Math.abs(sida) < fram * 0.6) {
        // Inte fortare än saken rör sig, annars pressas hunden ut åt sidan mot den runda formen.
        const ratt = klam(-ur * 5, -2.5, 2.5), f = Math.min(fram, INST.forma.knuffFart * 1.3);
        mx = rx * f - rz * ratt;
        mz = rz * f + rx * ratt;
      }
    }
    // Hundarna kan inte dra ifrån varandra för långt.
    const ax = h.x - annan.x, az = h.z - annan.z, isar = Math.hypot(ax, az);
    if (isar > INST.isarMax && !annan.ombord) {
      const ut = (mx * ax + mz * az) / isar;
      if (ut > 0) (mx -= (ax / isar) * ut), (mz -= (az / isar) * ut);
    }
    const dx = mx - h.vx, dz = mz - h.vz, d = Math.hypot(dx, dz);
    const f = d > 0 ? Math.min(1, (R.acceleration * DT) / d) : 0;
    h.vx += dx * f;
    h.vz += dz * f;
    if (langd > 0.05 && q.upptagen <= 0) {
      const skillnad = Math.atan2(s.x, s.z) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(skillnad), Math.cos(skillnad)) * Math.min(1, R.vridfart * DT);
    }

    q.kant = h.paMarken ? R.kantTid : q.kant - DT;
    q.buffert = hopp > 0 ? R.hoppBuffert : q.buffert - DT;
    if (q.buffert > 0 && q.kant > 0 && !h.fast) {
      h.vy = (4 * this.typer[i].hopphojd) / luftTid;
      h.antalHopp++;
      q.tak = h.y + this.typer[i].hopphojd + 0.08;
      h.paMarken = false;
      q.buffert = q.kant = 0;
    }

    const uppat = h.vy > 0;
    // Inget tryck nedåt på marken: då tappar Rapier hela steg ibland. Snap-to-ground håller hunden kvar.
    const y = h.paMarken ? 0 : h.vy * DT - (g * DT * DT) / 2;
    const liten = this.typer[i].storlek === 'liten';
    // Man kan stå på kompisens rygg och putta på marken, men aldrig knuffa ner någon mitt i ett hopp.
    const vanForm = this.inre[i ? 0 : 1].form.handle, vt = this.typer[i ? 0 : 1].kropp;
    const ovanpa = h.y > annan.y + vt.hojd - 0.15;
    const krock = !annan.bubbla && !annan.ombord && ovanpa;
    let gx = h.vx * DT, gz = h.vz * DT;
    if (!annan.bubbla && !annan.ombord && h.paMarken && annan.paMarken && Math.abs(h.y - annan.y) < 0.6) {
      // Hundarna glider längs varandra på marken. Rapier låser ibland två som står tätt, så det räknas här.
      const minst = this.typer[i].kropp.radie + vt.radie, nx = h.x + gx - annan.x, nz = h.z + gz - annan.z, d = Math.hypot(nx, nz);
      if (d < minst && d > 0.01) {
        const ut = Math.min(minst - d, 0.15) / d;
        gx += nx * ut;
        gz += nz * ut;
      }
    }
    this.styrning.enableAutostep(h.paMarken ? 0.3 : 0.08, 0.2, true); // i luften når hunden inte högre än den hoppar
    this.styrning.computeColliderMovement(q.form, { x: gx, y, z: gz }, undefined, undefined, (c) => !(liten && this.baraStor.has(c.handle)) && (c.handle !== vanForm || krock));
    let m = this.styrning.computedMovement();
    // Ett runt hörn får inte lyfta hunden högre än den hoppar.
    if (!h.paMarken && h.y + m.y > q.tak) m = { x: 0, y: Math.min(y, 0), z: 0 };
    // Slår hunden i något ovanför stannar hoppet.
    if (uppat && m.y < y * 0.3) h.vy = Math.min(h.vy, 1);
    q.hang = !uppat && Math.abs(m.y) < 0.002 ? q.hang + 1 : 0;
    // En kant som bara nuddar sidan är ingen mark. Sitter hunden ändå fast får den räkna det som mark och hoppa loss.
    h.paMarken = !uppat && this.styrning.computedGrounded() && (h.paMarken || (ovanpa && Math.hypot(h.x - annan.x, h.z - annan.z) < this.typer[i].kropp.radie + vt.radie) || q.hang > 10 || this.stod(i, h.x + m.x, h.y + m.y, h.z + m.z));
    if (h.paMarken) q.tak = Infinity;
    h.vy = h.paMarken ? 0 : Math.max(-25, h.vy - g * DT);
    if (h.paMarken) q.mal = null;
    const p = q.kropp.translation();
    const n = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z };
    // Blomman bär hunden med sig när den som håller flyttar den.
    if (h.paMarken)
      for (const b of this.blommor)
        if (b.haller && !b.b.tulpan && Math.abs(n.y - q.mitt - b.b.y) < 0.15 && Math.hypot(n.x - b.b.x - b.dx, n.z - b.b.z) < b.b.r + 0.1) n.x += this.blomSteg.get(b.b.rot ?? '') ?? 0;
    this.satt(h, i, n.x, n.y - q.mitt, n.z);
    if (h.paMarken && this.fastMark(h.x, h.z)) q.trygg = [h.x, h.y, h.z];
    if (h.y < DJUP) this.iBubbla(h, i);
  }
  /** Finns det något under tassarna, och inte bara ut mot sidan? */
  private stod(i: number, x: number, y: number, z: number) {
    const r = this.typer[i].kropp.radie;
    for (let n = 0; n < 9; n++) {
      const d = n ? r * 0.75 : 0, under = this.stralNer(i, x + Math.cos(n * 0.785) * d, z + Math.sin(n * 0.785) * d, y + 0.3);
      if (under !== null && under > y - 0.2 && under < y + r * 0.35 + 0.05) return true;
    }
    return false;
  }
  private blomSteg = new Map<string, number>();

  private satt(h: HundLage, i: number, x: number, y: number, z: number) {
    const q = this.inre[i];
    q.kropp.setNextKinematicTranslation({ x, y: y + q.mitt, z });
    h.x = x;
    h.y = y > -0.08 && y < 0 ? 0 : y;
    h.z = z;
  }

  /** Mark som alltid finns kvar, en bit från kanten. */
  private fastMark(x: number, z: number) {
    return this.bana.block.some((b) => (b.typ === 'mark' || b.typ === 'osynlig') && Math.abs(x - b.x) < b.b / 2 - 0.5 && Math.abs(z - b.z) < b.d / 2 - 0.7);
  }

  private iBubbla(h: HundLage, i: number) {
    this.hand('plums', h.x, -1.2, h.z, i);
    h.bubbla = INST.bubbla.spricker;
    Object.assign(h, { vx: 0, vy: 0, vz: 0, fast: '', knuffar: false, paMarken: false });
    this.inre[i].mal = null;
  }

  private svava(h: HundLage, i: number) {
    const [x, y, z] = this.inre[i].trygg, a = this.hundar[i ? 0 : 1];
    h.bubbla -= DT;
    const f = Math.min(1, DT * 4);
    this.satt(h, i, h.x + (x - h.x) * f, h.y + (y + 1.1 - h.y) * f, h.z + (z - h.z) * f);
    const framme = Math.hypot(h.x - x, h.z - z) < 0.6;
    if (framme && (h.bubbla <= 0 || (!a.bubbla && Math.hypot(a.x - h.x, a.z - h.z) < INST.bubbla.nudda && INST.bubbla.spricker - h.bubbla > 0.8))) {
      h.bubbla = 0;
      this.hand('bubbla', h.x, h.y, h.z, i);
    } else h.bubbla = Math.max(DT, h.bubbla);
  }

  // ---------- Pusselbitarna ----------
  private blommorna(styr: readonly [Styrning, Styrning]) {
    this.blomSteg.clear();
    const hallna = new Map<string, number>();
    this.hundar.forEach((h, i) => h.fast && hallna.set(h.fast, i));
    this.blommor.forEach((q, n) => {
      const vem = hallna.get(q.b.rot ?? q.b.id);
      const oppen = q.kvar > 0;
      q.haller = oppen && vem !== undefined;
      if (!q.haller) q.kvar = Math.max(0, q.kvar - DT);
      // En blomma stänger sig aldrig under tassarna på någon. Den på en ranka måste hållas.
      if (oppen && !q.b.rot && !q.b.tulpan && this.hundar.some((h) => h.paMarken && Math.abs(h.y - q.b.y) < 0.25 && Math.hypot(h.x - q.b.x - q.dx, h.z - q.b.z) < q.b.r + 0.3)) q.kvar = Math.max(q.kvar, 1.7);
      // Den som håller kan vagga blommorna i sidled med spaken.
      const mal = q.haller && !q.b.tulpan ? styr[vem!].x * F.blommaRubbas : q.kvar > 0 ? q.dx : 0;
      const steg = klam(mal - q.dx, -1.6 * DT, 1.6 * DT);
      q.dx += steg;
      if (q.haller && q.b.rot) this.blomSteg.set(q.b.rot, steg);
      const f = this.blomForm[n]?.form;
      if (f) {
        if (f.isEnabled() !== q.kvar > 0) f.setEnabled(q.kvar > 0);
        if (steg) f.setTranslation({ x: q.b.x + q.dx, y: q.b.y - 0.2, z: q.b.z });
      }
    });
  }

  private tungt(styr: readonly [Styrning, Styrning]) {
    this.hundar.forEach((h, i) => ((h.knuffar = false), (this.inre[i].knuff = null)));
    this.tunga.forEach((q, n) => {
      q.knuffas = false;
      this.grodan(q, n);
      this.farjan(q, n);
      if (q.klar || q.t.behov === 'skall') return;
      const { t } = q, tx = t.till[0] - t.x, tz = t.till[1] - t.z, l = Math.hypot(tx, tz), rx = tx / l, rz = tz / l;
      const vilka = this.hundar.map((h, i) => {
        if (h.bubbla || h.ombord || h.y > t.h) return false;
        const dx = q.x - h.x, dz = q.z - h.z, r = this.typer[i].kropp.radie;
        return Math.hypot(dx, dz) < t.r + r + 0.3 && dx * rx + dz * rz > 0.25 * (t.r + r) && styr[i].x * rx + styr[i].z * rz > 0.35;
      });
      vilka.forEach((v, i) => v && (this.hundar[i].knuffar = true));
      const rakt = t.behov === 'bada' ? vilka[0] && vilka[1] : vilka.some((v, i) => v && this.typer[i].storlek === t.behov);
      if (!rakt) return;
      if (t.behov !== 'bada') vilka.forEach((v, i) => v && (this.inre[i].knuff = [rx, rz, q.x, q.z]));
      q.knuffas = true;
      q.f = Math.min(1, q.f + (F.knuffFart * DT) / l);
      q.x = t.x + tx * q.f;
      q.z = t.z + tz * q.f;
      this.tungForm[n].form.setTranslation({ x: q.x, y: t.h / 2, z: q.z });
      if (q.f >= 1) {
        q.klar = true;
        this.tungFramme(n);
        this.hand('knuffklar', q.x, 0, q.z);
      }
    });
  }

  /** Båten ligger still tills båda har hoppat i. Sedan glider den över, och där borta går de av själva. */
  private farjan(q: TungLage, n: number) {
    const { t } = q;
    if (!t.farja || !q.klar || q.over >= 1) return;
    const pa = (h: HundLage) => h.paMarken && Math.abs(h.y - BATDACK) < 0.2 && Math.hypot(h.x - q.x, h.z - q.z) < t.r + 0.1;
    if (!q.over) {
      if (!this.hundar.every(pa)) return;
      this.hundar.forEach((h) => Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: false, fast: '', knuffar: false, ombord: t.id }));
      this.hand('avfard', q.x, 0, q.z);
    }
    q.over = Math.min(1, q.over + DT / INST.batTid);
    const f = q.over * q.over * (3 - 2 * q.over), mjukt = Math.min(1, DT * 6);
    q.x = t.till[0] + (t.farja[0] - t.till[0]) * f;
    q.z = t.till[1] + (t.farja[1] - t.till[1]) * f;
    this.tungForm[n].form.setTranslation({ x: q.x, y: BATDACK - t.h / 2, z: q.z });
    this.hundar.forEach((h, i) => {
      // De sätter sig till rätta bredvid varandra och tittar framåt.
      const x = q.x + (i ? 0.55 : -0.55), z = q.z + 0.1, mot = Math.PI - h.vinkel;
      this.satt(h, i, h.x + (x - h.x) * mjukt, BATDACK, h.z + (z - h.z) * mjukt);
      h.vinkel += Math.atan2(Math.sin(mot), Math.cos(mot)) * mjukt;
      if (q.over < 1) return;
      h.ombord = '';
      h.paMarken = true;
      this.inre[i].trygg = [h.x, 0, t.farja![1] - 3.6];
    });
    if (q.over >= 1) this.hand('landat', q.x, 0, q.z);
  }

  private tungFramme(n: number) {
    const { t, x, z } = this.tunga[n], f = this.tungForm[n].form;
    if (t.blir === 'bort' || t.blir === 'bro') f.setEnabled(false);
    // Stenen sjunker tills bara toppen sticker upp ur vattnet, och båten flyter lika högt.
    if (t.blir === 'sten') f.setTranslation({ x, y: BATDACK - t.h / 2, z });
    this.broForm[n]?.form.setEnabled(true);
  }

  private portarna() {
    this.portar.forEach((q, i) => {
      const { knapp: k, block: b } = q.p;
      q.tryckt = this.hundar.some((h) => h.paMarken && Math.hypot(h.x - k.x, h.z - k.z) < k.r);
      if (!q.last && this.hundar.every((h) => h.z < b.z - 1 && !h.bubbla)) q.last = true;
      const iVagen = this.hundar.some((h) => Math.abs(h.z - b.z) < 1.1 && Math.abs(h.x - b.x) < b.b / 2 + 0.6);
      const oppen = q.last || q.tryckt || (q.oppen && iVagen);
      if (oppen === q.oppen) return;
      q.oppen = oppen;
      this.portForm[i].form.setEnabled(!oppen);
      this.hand('port', b.x, 1, b.z);
    });
  }

  private vattnet() {
    const k = this.bana.kanna;
    if (!k) return;
    const pa = this.typer.filter((_, i) => { const h = this.hundar[i]; return h.paMarken && Math.hypot(h.x - k.platta.x, h.z - k.platta.z) < k.platta.r; });
    this.kanna.tyngd = pa.length > 1 ? 'bada' : (pa[0]?.storlek ?? null);
    this.morotter.forEach((q, n) => {
      if (q.vuxen >= 1 || q.m.tyngd !== this.kanna.tyngd) return;
      if (this.hundar.some((d) => Math.hypot(d.x - q.m.x, d.z - q.m.z) < q.m.r + 0.6)) return;
      q.vuxen = Math.min(1, q.vuxen + DT / INST.vaxtTid);
      if (q.vuxen < 1) return;
      this.morotForm[n].form.setEnabled(true);
      this.hand('morot', q.m.x, q.m.topp, q.m.z);
    });
  }

  private flyg(styr: readonly [Styrning, Styrning]) {
    const b = this.bana.humla, q = this.humla;
    if (!b || q.framme) return;
    q.aterigen -= DT;
    this.hundar.forEach((h, i) => {
      if (!q.flyger && h.ombord === 'humla' && styr[i].hopp > 0) {
        h.ombord = '';
        q.aterigen = 1;
        this.satt(h, i, q.x + (i ? 2.4 : -2.4), b.y, q.z + 1);
      } else if (!h.ombord && !h.bubbla && q.aterigen <= 0 && Math.hypot(h.x - q.x, h.z - q.z) < 1.9 && Math.abs(h.y - b.y) < 2) {
        h.ombord = 'humla';
        Object.assign(h, { vx: 0, vy: 0, vz: 0, paMarken: false, fast: '', knuffar: false });
        this.hand('ombord', h.x, h.y, h.z, i);
      }
    });
    if (!q.flyger && this.hundar.every((h) => h.ombord === 'humla')) q.flyger = true;
    if (q.flyger) {
      const H = INST.humla, sida = styr[this.med('skall')].x, upp = -styr[this.med('klibb')].z;
      const nasta = b.hinder.find((n) => n.z < q.z);
      let fram = H.fart;
      if (nasta && q.z - nasta.z < 1.6) {
        const ratt = Math.abs(q.x - nasta.x) < nasta.rx && Math.abs(q.y - nasta.y) < nasta.ry;
        if (!ratt) {
          if (!q.fastnat) this.hand('duns', q.x, q.y, q.z);
          fram = 0;
          q.fastnat += DT;
        } else q.fastnat = 0;
      }
      // Ingen kan fastna: efter en stund hjälper humlan till.
      const hjalp = q.fastnat > H.hjalpEfter && nasta ? 1 : 0;
      q.x = klam(q.x + (sida * H.sidled + (hjalp ? klam(nasta!.x - q.x, -1, 1) * 2.5 : 0)) * DT, -b.bredd, b.bredd);
      q.y = klam(q.y + (upp * H.hojdled + (hjalp ? klam(nasta!.y - q.y, -1, 1) * 2.5 : 0)) * DT, b.yMin, b.yMax);
      const kvar = q.z - b.slut;
      if (kvar < 14) {
        q.x += (0 - q.x) * DT * 2;
        q.y += (0.6 + kvar * 0.4 - q.y) * DT * 3;
      }
      q.z -= fram * DT;
      if (q.z <= b.slut) {
        q.flyger = false;
        q.framme = true;
        this.hundar.forEach((h, i) => {
          h.ombord = '';
          this.satt(h, i, i ? 2.7 : -2.7, 0.3, b.slut);
          this.inre[i].trygg = [h.x, 0, h.z];
        });
        this.hand('landat', q.x, 0, q.z);
      }
    }
    this.hundar.forEach((h, i) => {
      if (h.ombord !== 'humla') return;
      this.satt(h, i, q.x + (i ? 0.52 : -0.52), q.y + 1.15, q.z + 0.1);
      h.vinkel = Math.PI;
    });
  }

  private samla() {
    const nu = this.stegNr * DT;
    const nara = (x: number, y: number, z: number, r: number) =>
      this.hundar.some((h) => !h.bubbla && (h.ombord === 'humla' ? Math.hypot(this.humla.x - x, this.humla.y - y, this.humla.z - z) < 1.9 : Math.hypot(h.x - x, h.z - z) < r && Math.abs(h.y + 0.6 - y) < 1.3));
    for (const j of this.jord) j.tid = Math.max(0, j.tid - DT);
    this.bana.godis.forEach((g, n) => {
      const j = g.jord && this.jord.find((q) => q.godis === n);
      if (j) {
        // Det uppgrävda benet hamnar hos hundarna så fort det har flugit upp.
        if (j.klar && j.tid <= 0 && !this.godis.has(n)) {
          this.godis.add(n);
          this.hand('godis', g.x, g.y, g.z);
        }
        return;
      }
      this.avslojat[n] = Math.max(0, this.avslojat[n] - DT);
      if (this.godis.has(n) || (g.dold && !this.avslojat[n]) || (g.under && !this.tung(g.under).klar) || !nara(g.x, g.y, g.z, 1.15)) return;
      this.godis.add(n);
      this.hand('godis', g.x, g.y, g.z);
    });
    this.bana.ben.forEach((g, n) => {
      if (this.ben.has(n) || (g.under && !this.tung(g.under).klar) || (g.i && !this.blomma(g.i).haller) || !nara(g.x, g.y, g.z, 1.25)) return;
      this.ben.add(n);
      this.hand('ben', g.x, g.y, g.z);
    });
    for (const s of this.bana.hyss)
      this.hundar.forEach((h, i) => {
        const inne = Math.hypot(h.x - s.x, h.z - s.z) < s.r;
        if (!inne || !h.paMarken) return;
        if (s.typ === 'pol' && Math.hypot(h.vx, h.vz) > 2 && this.stegNr % 9 === 0) this.hand('pol', h.x, 0, h.z, i);
        if (s.typ === 'svamp' && h.y > 0.4) {
          // Två på samma svamp studsar dubbelt så högt.
          const bada = this.hundar.every((d) => Math.hypot(d.x - s.x, d.z - s.z) < s.r + 0.3 && d.y > 0.4);
          this.inre[i].tak = Infinity;
          h.vy = Math.sqrt(2 * tyngd(this.typer[i].hopphojd) * (bada ? 6 : 3));
          h.paMarken = false;
          this.hand('studs', h.x, h.y, h.z, i);
        }
      });

    // Vattenskålen: när båda är framme och står på marken.
    for (let n = this.bana.skalar.length - 1; n > this.skal; n--) {
      const s = this.bana.skalar[n];
      if (!this.hundar.every((h) => h.paMarken && h.z < s.z + 0.8 && Math.abs(h.y - s.y) < 1)) continue;
      this.skal = n;
      this.lostVidSkal = this.losta();
      this.hand('skal', s.x, s.y, s.z);
      break;
    }

    const sak = this.bana.sak;
    if (sak) {
      if (!this.sakHittad && this.hundar.every((h) => Math.hypot(h.x - sak.x, h.z - sak.z) < 4)) {
        this.sakHittad = true;
        this.hand('sak', sak.x, 0.6, sak.z);
        this.inre.forEach((q) => (q.ylTid = -99));
      }
      if (this.sakHittad && !this.klar && this.inre.every((q) => nu - q.ylTid < INST.samtidigt)) {
        this.klar = true;
        this.hand('yl', sak.x, 1, sak.z);
      }
    }
    const m = this.moment(), nr = m ? this.bana.moment.indexOf(m) : -2;
    this.utanFramsteg = nr === this.momentNr ? this.utanFramsteg + DT : 0;
    this.momentNr = nr;
  }

  frigor() {
    this.varld.free();
  }
}
