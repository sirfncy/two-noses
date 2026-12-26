import { INST } from '../../installningar';
import { klam, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet } from '../samspel';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.rov;
type P2 = readonly [x: number, z: number];

/** En ihålig stam i marken: munnen där man ropar, och änden under buren där ljudet kommer ut. */
export interface Ropstam { fran: P2; till: P2 }
export interface Rovplan {
  /** De två första hör till var sin bur. De två sista möts under den tredje: först den storas och sedan den lillas. */
  stammar: readonly Ropstam[];
  /** Burarna hänger i var sitt böjt träd. `rep` är änden som den stora tar i munnen. Den tredje hänger redan uppe. */
  burar: readonly { plats: P2; rep?: P2; trad: P2 }[];
  /** Där de leker medan de väntar, före varje bur. */
  hem: readonly P2[];
  /** Repet till alla burarna: den storas ände och den lillas. */
  slapp: readonly [P2, P2];
  /** Porten, halva bredden, och gungbrädan som drar upp den. */
  port: readonly [x: number, z: number, halv: number];
  brada: P2;
  /** Så långt följer de med som vänner. */
  foljer: number;
}
export type Rovlage = 'leker' | 'rusar' | 'lyssnar' | 'nosar' | 'slickar' | 'hem' | 'fast' | 'fri' | 'foljer' | 'borta';
/** En rovödla, stor som Echo. `mal` är dit den springer. */
export interface Rovodla { x: number; z: number; y: number; lage: Rovlage; tid: number; mal: P2; vinkel: number; /** Har den redan lyssnat den här gången? */ vagar?: boolean; /** Står den på brädan? */ uppe?: boolean }

/**
 * Tre små rovödlor som jagar på ljud. Den lilla ropar i en ihålig stam, och ropet springer genom den och kommer ut under buren. Dit rusar de.
 * Den stora har hissat upp buren med repet i munnen, och släpper den när den första är under. Den andra vänder om den hör tassar.
 * Den tredje måste höra rop från två håll på en gång: första gången springer den dit, och andra gången skakar ropen loss buren.
 * Sedan släpper de ut dem, och då hoppar alla tre upp på brädan som öppnar porten.
 */
export class Rovodlorna extends Del {
  readonly odlor: Rovodla[];
  /** Hur högt varje bur hänger: 1 är uppe och 0 står på marken. */
  readonly bur = [0, 0, 1];
  /** Så många är fångade. Det är också numret på nästa bur. */
  fangna = 0;
  /** Rop på väg: vilken stam och hur långt, 0 till 1. */
  readonly rop: { stam: number; f: number; vem: 'skall' | 'klibb' }[] = [];
  readonly lugnet = new Lugnet();
  readonly ihop = new Ihop(INST.dino.samtidigt);
  /** Porten: 0 stängd och 1 uppe. */
  port = 0;
  /** Sekunder sedan de släpptes ut, och hur många som står på brädan. */
  ute = -1;
  pa = 0;
  /** Vem de slickar, och sekunder sedan sist. */
  slickar: H | null = null;
  haller = false;
  /** Den som var under buren när repet släpptes, eller när ropen möttes, hinner inte ut. */
  private fangas = false;
  private sparat = [false, false];
  private kroppar: Kroppen[];
  private portkropp: Kroppen;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Rovplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('rovodlorna');
    this.odlor = [0, 1, 2].map((n) => ({ x: d.hem[0][0] + (n - 1) * 1.3, z: d.hem[0][1] + (n % 2) * 0.9, y: 0, lage: 'leker', tid: n, mal: d.hem[0], vinkel: 0 }));
    this.kroppar = d.burar.map(({ plats: [x, z] }, n) => bygg.rund(x, 2.2, z, N.r, 2.2, !klar && n < 2));
    d.burar.forEach(({ trad: [x, z] }) => bygg.rund(x, 4, z, 0.42, 4, true));
    this.portkropp = bygg.block({ x: d.port[0], topp: 5, z: d.port[1], b: d.port[2] * 2, h: 5, d: 0.9, typ: 'mur' });
    if (klar) {
      this.fangna = 3;
      this.port = 1;
      this.ute = 99;
      this.odlor.forEach((q) => (q.lage = 'borta'));
      this.bur.fill(1);
      this.portkropp.form.setEnabled(false);
    }
  }
  get oppen() {
    return this.port >= 1;
  }
  /** Är de framme hos rovödlorna, med porten stängd? */
  get nu() {
    const z = this.d.stammar[0].fran[1];
    return !this.oppen && this.v.hundar.some((h) => h.z < z + 7 && h.z > this.d.port[1] - 1);
  }
  /** Den som står först i tur att fångas. */
  get forst() {
    return this.odlor[this.fangna];
  }
  /** Alla tre är inne: nu ska de släppas ut. */
  get allaInne() {
    return this.fangna > 2 && this.ute < 0;
  }
  get lugn() {
    return !this.rop.length && this.odlor.every((q) => q.lage === 'leker' || q.lage === 'fast');
  }
  /** Så länge nosar den under buren innan den tröttnar. */
  get nostid() {
    return N.nosar[Math.min(2, this.fangna)] * this.lugnet.tid * this.lugnet.marginal;
  }
  /** Stammen som hunden står vid och kan ropa i nu, eller -1. */
  stam(h: { x: number; z: number }, i: H) {
    if (this.oppen || this.fangna > 2 || this.fangas) return -1;
    return this.d.stammar.findIndex(({ fran: [x, z] }, n) => (n < 2 ? n === this.fangna : this.fangna === 2) && this.ar(i, n === 2 ? 'stor' : 'liten') && Math.hypot(h.x - x - Math.sign(x) * 0.7, h.z - z) < N.nar);
  }
  /** Vid sin ände av repet till burarna. */
  vidRepet(h: { x: number; z: number }, i: H) {
    const [x, z] = this.d.slapp[this.ar(i, 'stor') ? 0 : 1];
    return this.allaInne && Math.hypot(h.x - x, h.z - z) < 1.6;
  }
  override grepp() {
    return this.d.burar.flatMap(({ rep, trad }, n) => (rep && !this.oppen && n === this.fangna ? [{ id: `bur${n}`, x: rep[0], z: rep[1], r: -4.1, mun: trad }] : []));
  }
  override handling(h: HundLage, i: H) {
    return this.fri(h) && h.paMarken && this.vidRepet(h, i) && this.ihop.sedan[i] > 0.3 ? (this.ar(i, 'stor') ? 'burrepstor' : 'burrepliten') : null;
  }
  override bett(id: string) {
    const p = id === 'burrepstor' ? this.d.slapp[0] : id === 'burrepliten' ? this.d.slapp[1] : null;
    return p && { x: p[0], z: p[1], y: 0.3 };
  }
  override gor(h: HundLage, i: H) {
    this.ihop.tryck(i);
    this.bygg.hand('dino:burrep', h.x, 0.6, h.z, i);
  }
  override skall(h: HundLage, i: H) {
    this.ropar(h, i);
  }
  override klibb(h: HundLage, i: H) {
    this.ropar(h, i);
  }
  private ropar(h: HundLage, i: H) {
    const n = this.stam(h, i);
    if (n < 0 || this.rop.length) return;
    if (this.fangna < 2) return void (this.lugn && this.ropa(n));
    const vantar = this.forst.lage === 'nosar';
    if (!this.lugn && !vantar) return;
    this.ihop.tryck(i);
    this.sparat[i] = this.lugnet.hjalper;
    this.bygg.hand('dino:ropar', h.x, 0.8, h.z, i, n);
  }
  private ropa(stam: number) {
    this.rop.push({ stam, f: 0, vem: stam === 2 ? 'klibb' : 'skall' });
    const [x, z] = this.d.stammar[stam].fran;
    this.bygg.hand('dino:stamrop', x, 0.7, z, undefined, stam);
  }

  steg() {
    if (this.oppen && this.odlor.every((q) => q.lage === 'borta')) return;
    this.hissar();
    this.ropen();
    this.odlor.forEach((q, n) => this.odlan(q, n));
    if (this.fangna === 2) this.tillsammans();
    if (this.allaInne) this.slapper();
    else if (this.ute >= 0 && this.odlor[0].lage !== 'foljer' && this.odlor[0].lage !== 'borta') this.porten();
    this.ihop.steg();
  }
  /** Den stora hissar buren med repet i munnen. Släpper den faller buren. */
  private hissar() {
    const n = this.fangna, S = this.v.hundar[this.stor];
    this.haller = n < 2 && S.fast === `bur${n}`;
    for (const k of [0, 1, 2]) {
      const fore = this.bur[k], upp = this.ute >= 0 || (k === 2 ? n < 2 || (n === 2 && !this.fangas) : k === n && this.haller);
      if (upp) this.bur[k] = Math.min(1, fore + DT / N.hissar);
      else this.bur[k] = Math.max(0, fore - DT / N.faller);
      if (k === n && n < 2 && fore > 0.9 && !upp && this.forst.lage === 'nosar') this.fangas = true;
      if (fore > 0 && this.bur[k] === 0) this.landar(k);
      this.kroppar[k].form.setEnabled(this.bur[k] < 0.3);
      if (this.bur[k] < 0.35 && fore >= 0.35) this.undan(k);
    }
  }
  /** Ingen hund får buren över sig. */
  private undan(k: number) {
    const [x, z] = this.d.burar[k].plats;
    this.v.hundar.forEach((h, i) => {
      if (!this.fri(h) || Math.hypot(h.x - x, h.z - z) > N.r + 0.5) return;
      const s = Math.sign(x) || (i ? 1 : -1);
      this.skutt.ivag(h, i as H, [x - s * 2.9, 0, z + 1.4], 0.4, 0.9);
    });
  }
  private landar(k: number) {
    const [x, z] = this.d.burar[k].plats, q = this.forst;
    this.bygg.hand('dino:burenfaller', x, 0.3, z, undefined, k);
    if (k !== this.fangna) return;
    if (!this.fangas) {
      // För tidigt: de tvärstannar, skrattar och springer hem.
      if (this.odlor.some((o) => o.lage === 'rusar' || o.lage === 'lyssnar')) this.miss();
      return;
    }
    this.fangas = false;
    Object.assign(q, { lage: 'fast', tid: 0, x, z });
    this.fangna++;
    this.lugnet.traff();
    this.ihop.glom();
    this.bygg.hand('dino:iburen', x, 1, z, undefined, k);
    this.bygg.framsteg();
    this.hemat();
  }
  private miss() {
    this.lugnet.miss();
    this.bygg.hand('dino:rovmiss', this.forst.x, 0.8, this.forst.z);
    this.hemat();
  }
  /** Alla som är lösa springer tillbaka och leker. */
  private hemat() {
    const [x, z] = this.d.hem[Math.min(2, this.fangna)];
    this.odlor.forEach((q, n) => { if (q.lage !== 'fast') (q.lage = 'hem'), (q.tid = 0), (q.vagar = false), (q.mal = [x + (n - 1) * 1.4, z + (n % 2) * 1.1]); });
  }
  private ropen() {
    for (const r of this.rop) {
      const { fran, till } = this.d.stammar[r.stam], l = Math.hypot(till[0] - fran[0], till[1] - fran[1]);
      r.f += (N.ropet * DT) / l;
    }
    if (!this.rop.length || this.rop.some((r) => r.f < 1)) return;
    const k = Math.min(2, this.rop[0].stam), [x, z] = this.d.burar[k].plats, F = this.forst;
    this.rop.length = 0;
    this.bygg.hand('dino:ekot', x, 0.8, z, undefined, k);
    if (F.lage === 'nosar') {
      // Den tredje är redan där. Ropen möts, och buren skakar loss.
      this.fangas = true;
      return;
    }
    this.odlor.forEach((q, n) => { if (q.lage !== 'fast') (q.lage = 'rusar'), (q.tid = -0.12 * (n - this.fangna)), (q.mal = n === this.fangna ? [x, z] : [x + (Math.sign(F.x - x) || 1) * (2.5 + (n % 2) * 0.5), z - 0.7 - (n - this.fangna) * 1.1]); });
  }
  /** Går i steg mot sitt mål. Sant när den är framme. */
  private spring(q: Rovodla, fart: number) {
    const dx = q.mal[0] - q.x, dz = q.mal[1] - q.z, l = Math.hypot(dx, dz), g = fart * DT;
    if (l > 0.05) q.vinkel = Math.atan2(dx, dz);
    if (l <= g) return (q.x = q.mal[0]), (q.z = q.mal[1]), true;
    q.x += (dx / l) * g;
    q.z += (dz / l) * g;
    return false;
  }
  private odlan(q: Rovodla, n: number) {
    const forst = n === this.fangna;
    q.tid += DT;
    if (q.lage === 'fast' || q.lage === 'fri' || q.lage === 'borta') return;
    if (q.lage === 'foljer') return this.folj(q, n);
    if (q.lage === 'leker') {
      // De skuttar runt varandra, och tar ett kliv åt sidan när en hund kommer nära.
      const nara = this.v.hundar.find((h) => Math.hypot(h.x - q.x, h.z - q.z) < 1.5), [hx, hz] = this.d.hem[Math.min(2, this.fangna)];
      if (nara) q.mal = [q.x + Math.sign(q.x - nara.x || 1) * 1.2, q.z + Math.sign(q.z - nara.z || 1) * 0.9];
      else if (q.tid > 1.3 + n * 0.35) (q.tid = 0), (q.mal = [hx + Math.sin(this.v.stegNr * 0.013 + n * 2.1) * 1.5, hz + Math.cos(this.v.stegNr * 0.017 + n * 2.1) * 1]);
      this.spring(q, nara ? 6 : 2.6);
    } else if (q.lage === 'hem') {
      if (this.spring(q, N.fart * 0.8)) (q.lage = 'leker'), (q.tid = 0);
    } else if (q.lage === 'rusar') {
      if (q.tid < 0) return;
      const uppe = this.bur[this.fangna] > 0.6, langt = Math.hypot(q.mal[0] - q.x, q.mal[1] - q.z);
      if (forst && this.fangna === 1 && !q.vagar && !this.lugnet.hjalper && langt < 3.4 && langt > 1.6 && q.mal[0] === this.d.burar[1].plats[0]) return void ((q.lage = 'lyssnar'), (q.tid = 0), this.bygg.hand('dino:lyssnar', q.x, 1.2, q.z));
      if (forst && !uppe && langt < N.r + 0.7) return (q.lage = 'lyssnar'), void (q.tid = 0);
      if (this.spring(q, N.fart) && forst) (q.lage = 'nosar'), (q.tid = 0), this.bygg.hand('dino:nosar', q.x, 0.5, q.z, undefined, this.fangna);
    } else if (q.lage === 'lyssnar') {
      // Står buren på marken går det inte att komma in. Annars lyssnar den efter tassar innan den vågar.
      if (this.bur[this.fangna] <= 0.6) return void (q.tid > 1.1 && this.miss());
      if (this.fangna === 1 && !this.lugnet.hjalper) {
        const i = this.v.hundar.findIndex((h) => !h.fast && h.paMarken && !h.bubbla && Math.hypot(h.vx, h.vz) > N.tyst && Math.abs(h.x - q.x) < 24);
        if (i >= 0 && q.tid > 0.25) return this.till(i as H);
      }
      if (q.tid > N.lyssnar) (q.lage = 'rusar'), (q.tid = 0), (q.vagar = true);
    } else if (q.lage === 'nosar') {
      if (!forst || this.fangas || (this.fangna === 2 && (this.rop.length || this.ihop.vantar !== null))) return;
      if (this.lugnet.hjalper && q.tid < this.nostid + N.vantar) return;
      if (q.tid > this.nostid) this.miss();
    } else if (q.lage === 'slickar') this.slicka(q, n);
  }
  /** Som små vänner en bit på vägen, och sedan in bland buskarna. */
  private folj(q: Rovodla, n: number) {
    const H = this.v.hundar, fram = Math.min(H[0].z, H[1].z), h = H[n % 2], s = n === 1 ? 1 : -1;
    if (fram < this.d.foljer) {
      if (Math.abs(q.mal[0]) < 14) q.mal = [s * 16.5, q.z - 2 - n];
      if (this.spring(q, N.fart)) q.lage = 'borta';
      return;
    }
    q.mal = [klam(h.x + s * (1.5 + (n > 1 ? 1 : 0)), -11.5, 11.5), h.z + 0.6 + n * 0.35];
    const l = Math.hypot(q.mal[0] - q.x, q.mal[1] - q.z);
    if (l > 0.5) this.spring(q, Math.min(N.fart * 1.2, l * 3));
  }
  /** De har hört en hund och rusar dit för att slicka den. */
  private till(i: H) {
    this.slickar = i;
    this.odlor.forEach((q) => { if (q.lage !== 'fast') (q.lage = 'slickar'), (q.tid = 0); });
    this.bygg.hand('dino:hittad', this.v.hundar[i].x, 1, this.v.hundar[i].z, i);
  }
  private slicka(q: Rovodla, n: number) {
    const i = this.slickar;
    if (i === null) return this.hemat();
    const h = this.v.hundar[i], s = Math.sign(q.x - h.x) || 1;
    q.mal = [h.x + s * (0.75 + (n % 2) * 0.35), h.z + (n - 1) * 0.6];
    const framme = this.spring(q, N.fart * 1.15);
    if (n !== this.fangna || (!framme && q.tid < 2.5)) return;
    // En blöt slick och ett skutt bakåt. Mer farligt än så blir det inte.
    this.bygg.hand('dino:slick', h.x, h.y + 0.7, h.z, i);
    if (this.fri(h) && !this.skutt.nu[i]) this.skutt.ivag(h, i, [klam(h.x - s * 1.7, -12.2, 12.2), 0, h.z + 0.4], 0.5, 1);
    this.slickar = null;
    this.miss();
  }
  /** Den tredje: båda ropar i var sin stam, två gånger. */
  private tillsammans() {
    const { ihop, v } = this, plats = v.hundar.map((h, i) => this.stam(h, i as H));
    if (this.rop.length) return;
    // Efter flera missar väntar den enas rop på den andras.
    for (const i of [0, 1] as const) if (this.sparat[i] && (plats[i] < 0 || ihop.bada)) this.sparat[i] = false;
    const bada = ihop.bada || (this.sparat[0] && this.sparat[1]);
    if (bada && plats[0] >= 0 && plats[1] >= 0 && plats[0] !== plats[1]) {
      ihop.glom();
      this.sparat = [false, false];
      this.ropa(plats[0]);
      this.ropa(plats[1]);
      return;
    }
    for (const i of [0, 1] as const) if (ihop.sedan[i] >= ihop.tid && ihop.sedan[i] < ihop.tid + DT && plats[i] >= 0 && !this.sparat[i] && this.odlor[2].lage !== 'slickar') {
      // Bara ett rop: då springer den till den som ropade.
      ihop.glom();
      return this.till(i);
    }
  }
  private slapper() {
    if (!this.ihop.bada) return;
    this.ihop.glom();
    this.ute = 0;
    this.bygg.framsteg();
    this.bygg.hand('dino:utslappta', this.d.port[0], 2, this.d.port[1] + 3);
  }
  /** De rusar ut och hoppar upp på brädan en efter en. För var och en går porten upp en tredjedel. */
  private porten() {
    this.ute += DT;
    const [bx, bz] = this.d.brada;
    this.odlor.forEach((q, n) => {
      if (q.lage === 'fast') { if (this.ute > 0.45 + n * 0.12) (q.lage = 'fri'), (q.tid = 0); return; }
      q.mal = [bx + (n - 1) * 0.62, bz + (n % 2) * 0.3];
      const dit = N.hoppar[n];
      if (this.ute < dit) return void this.spring(q, Math.min(12, Math.max(4, Math.hypot(q.mal[0] - q.x, q.mal[1] - q.z) / Math.max(DT, dit - this.ute - 0.1))));
      if (q.uppe || !this.spring(q, 12)) return;
      q.uppe = true;
      this.pa++;
      this.bygg.hand('dino:bradan', bx, 0.8, bz, undefined, this.pa - 1);
    });
    if (this.oppen && this.v.hundar.every((h) => h.z < this.d.port[1] - 0.6)) this.odlor.forEach((q) => (q.lage = 'foljer'));
    const fore = this.port;
    this.port = Math.min(1, Math.min(this.pa / 3, this.port + DT / 0.7));
    if (fore < 1 && this.port >= 1) this.portkropp.form.setEnabled(false), this.bygg.hand('dino:portenuppe', this.d.port[0], 3, this.d.port[1]), this.bygg.framsteg();
  }
  override losta() {
    return this.oppen ? ['rovodlorna'] : [];
  }
  override runt(): [number, number, number][] {
    return this.d.burar.flatMap(({ plats: [x, z], trad }, n): [number, number, number][] => [...(this.bur[n] < 0.6 ? [[x, z, N.r] as [number, number, number]] : []), [trad[0], trad[1], 0.42]]);
  }
  dit(i: H): Mal | null {
    const { d } = this, n = this.fangna, liten = this.ar(i, 'liten');
    if (this.oppen) return { x: d.port[0] + (liten ? -0.6 : 0.6), z: d.port[1] - 2.4, nara: 0.5 };
    if (n > 2) {
      if (this.ute >= 0) return { x: d.port[0] + (liten ? -1 : 0.6), z: d.port[1] + 2.4, nara: 0.5 };
      const p = d.slapp[liten ? 1 : 0];
      return { x: p[0], z: p[1], nara: 0.4, gor: 'skall' };
    }
    if (n === 2) {
      const [x, z] = d.stammar[liten ? 3 : 2].fran;
      return { x: x + Math.sign(x) * 0.8, z, nara: 0.4, gor: 'skall' };
    }
    if (liten) { const [x, z] = d.stammar[n].fran; return { x: x + Math.sign(x) * 0.8, z, nara: 0.4, gor: 'skall' }; }
    const [x, z] = d.burar[n].rep!;
    return { x: x + Math.sign(x) * 0.35, z: z + 0.1, nara: 0.35, gor: 'hall' };
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const n = this.fangna, h = this.v.hundar[i];
    if (!this.nu || !this.fri(h) || h.z > this.d.stammar[0].fran[1] + 5) return null;
    const mal = this.dit(i), tryck = { formaga: +(this.v.stegNr % 12 < 6) }, vid = !!mal && Math.hypot(h.x - mal.x, h.z - mal.z) < 0.9;
    if (!vid || n > 2 && this.ute >= 0) return null;
    const still = { ...s, x: 0, z: 0 };
    if (n > 1) return ledare ? (this.ihop.sedan[i] > 1.1 && !this.rop.length && (n > 2 || (this.stam(this.v.hundar[i ? 0 : 1], i ? 0 : 1) >= 0 && (this.lugn || (this.forst.lage === 'nosar' && this.forst.tid > 0.35)))) ? { ...still, ...tryck } : still) : this.ihop.svara(i) ? { ...still, formaga: 1 } : { ...still, formaga: 0 };
    // Den lilla ropar när buren hänger uppe och de leker. Sedan står den tyst.
    if (this.ar(i, 'liten')) return this.bur[n] > 0.95 && this.lugn ? { ...still, ...tryck } : still;
    // Den stora släpper strax efter att den första har kommit in under buren.
    const slapp = this.fangas || (this.forst.lage === 'nosar' && this.forst.tid > 0.3);
    return slapp ? { ...still, hallerFormaga: false } : null;
  }
}
