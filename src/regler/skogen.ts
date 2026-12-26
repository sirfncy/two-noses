import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { type GangLage, mjukt, type P3, type Stam, StamLage, tyngden, vridTill } from './klattring';
import { LovLage, type Lovhog } from './lovhogar';
import { LovvallLage, type Lovvall } from './lovvallen';
import { BojLage, BokLage, RotLage, type Bojtrad, type Bok, type Rotvag } from './skogsbroar';
import { TradLage, type Jattetrad } from './jattetradet';
import { IrrgangLage, type Irrgang } from './irrgangen';
import { LabyrintLage, type Labyrint } from './labyrinten';
import { bort, hjalpen, Ljuset, NattgangLage, type Lyktdata, type LyktLage, type Nattgang } from './skogsmorker';
import { Vagnat, type Sten } from './skogsvag';
import { iLuften, KORG, langsVagen, UgglaLage, type Uggla } from './ugglan';
export { iKorgen, iLuften, KORG, langsVagen, UgglaLage, type Uggla } from './ugglan';
import type { Styrning } from './styrning';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';
import { FallLage, type Fall } from './vattenfallet';
import { LysbarLage, type Lysbar } from './lysbaren';

/**
 * Reglerna som bara Lysande bokskogen har: svamparna som vaknar av ett skall, ljuset i pälsen, vägarna över klyftorna, eldflugorna och den sovande ugglan.
 * Banan är data (`Skog`), och bilden och datorns hund läser samma lägen som reglerna.
 */
export { langd, mjukt, type P3, type Stam } from './klattring';
type H = 0 | 1;
const { steg: DT, skog: S, forma: F, rorelse: R, bubbla: B } = INST;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const fart = (h: HundLage) => Math.hypot(h.vx, h.vz);

// ---------- Svamparna ----------
/** En svamp som sover tills ljuset från klocksvampen når den. topp är ovansidan när den är vaken, och sover när den sover. */
export interface Hatt { x: number; z: number; r: number; topp: number; sover: number; /** Den är mjuk och håller ingen när den sover. */ mjuk?: boolean; /** Svampen i samma stig som tråden kommer från. Utan det kommer den från klockan. */ efter?: number }
/** Klocksvampen hör skallet. Från den rinner ljuset ut i trådar i mossan till hattarna. I bädden bredvid växer svamparna som fastnar i en klibbig päls. Utan klocka vaknar hattarna bara av ljuset i pälsen. */
export interface Stig { id: string; klocka?: [x: number, z: number]; hattar: Hatt[]; /** Bädden med små gula svampar. Ljuset från klocksvampen rinner genom den på väg till stigen. */ badd?: [x: number, z: number, r: number]; /** Hattarna hör till lysbäret, och bara vännen till den som svävar väcker dem. */ bar?: boolean }

export class HattLage {
  /** Sekunder kvar som vaken. */
  kvar = 0;
  /** Hur högt den har rest sig, från 0 till 1. */
  niva = 0;
  y: number;
  private dit = 0;
  private sen = 0;
  private form: Kroppen;
  /** Under vattnet bär den bara när den har rest sig. På land går det alltid att stå på den. */
  readonly iVatten: boolean;
  constructor(readonly h: Hatt, /** Så lång är tråden hit. */ readonly bort: number, bygg: Byggare) {
    this.y = h.sover;
    this.iVatten = h.sover < -0.5;
    this.form = bygg.rund(h.x, h.sover, h.z, h.r, 0.5, !this.iVatten && !h.mjuk);
  }
  /** mer: så många sekunder extra stannar den uppe. */
  vack(mer = 0) {
    this.dit = Math.max(DT, this.bort / S.ljusfart);
    this.sen = S.vaken + mer - this.dit;
  }
  steg(ljus: boolean) {
    if (this.dit > 0 && (this.dit -= DT) <= 0) this.kvar = Math.max(this.kvar, this.sen);
    this.kvar = Math.max(ljus ? S.ljusKvar : 0, this.kvar - DT);
    const [[forst, hog], [sedan, lag]] = S.steg, mal = this.kvar > forst ? 1 : this.kvar > sedan ? hog : this.kvar > 0 ? lag : 0, fore = this.niva;
    this.niva = klam(mal, this.niva - DT / S.sjunk, this.niva + DT / S.res);
    if (this.niva === fore) return;
    this.y = this.h.sover + (this.h.topp - this.h.sover) * this.niva;
    this.form.form.setTranslation({ x: this.h.x, y: this.y - 0.25, z: this.h.z });
    if (this.iVatten || this.h.mjuk) this.form.form.setEnabled(this.niva > 0.6);
  }
}
export class StigLage {
  readonly hattar: HattLage[] = [];
  /** Sekunder kvar som klocksvampen är vaken. */
  kvar = 0;
  /** Har klocksvampen ringt någon gång? Då är bädden vaken tills någon har rullat sig i den, så att ingen behöver skynda sig. */
  vackt = false;
  /** Hur lång tråden är från klocksvampen till bädden. */
  readonly tillBadden: number;
  constructor(readonly s: Stig, bygg: Byggare) {
    this.tillBadden = s.badd && s.klocka ? Math.hypot(s.badd[0] - s.klocka[0], s.badd[1] - s.klocka[1]) : 0;
    for (const h of s.hattar) {
      const fran = h.efter === undefined ? null : this.hattar[h.efter], [x, z] = fran ? [fran.h.x, fran.h.z] : s.badd ?? s.klocka ?? [h.x, h.z];
      this.hattar.push(new HattLage(h, (fran?.bort ?? this.tillBadden) + Math.hypot(h.x - x, h.z - z), bygg));
    }
  }
}

// ---------- Lianen ----------
/** En port av rötter som hänger i en lian. Den som är klibbig når lianen först när svampen under den har rest sig, och sedan är det hundens egen tyngd som drar upp porten. */
export interface Lian { id: string; stig: number; hatt: number; port: Block; /** Så högt över marken slutar den. */ topp: number }
/** Hoppet upp till lianen, tiden den hänger och drar, och landningen, i sekunder. */
export const LIAN = { upp: 0.34, drar: 1.9, ner: 0.42, sjunker: 0.8 } as const;
export class LianLage {
  /** Sekunder sedan hunden tog tag, eller -1. */
  tid = -1;
  /** Hur högt porten är uppdragen, från 0 till 1. */
  oppen: number;
  klar: boolean;
  fran: P3 = [0, 0, 0];
  private form: Kroppen;
  constructor(readonly l: Lian, readonly h: Hatt, bygg: Byggare) {
    this.klar = bygg.lost(l.id);
    this.oppen = +this.klar;
    this.form = bygg.block(l.port);
    this.form.form.setEnabled(!this.klar);
  }
  /** Lianens nedersta ände. */
  get y() {
    return this.l.topp - this.oppen * LIAN.sjunker;
  }
  steg() {
    if (this.tid < 0) return;
    this.tid += DT;
    // Tyngden drar i små ryck, för hunden gungar.
    const f = klam((this.tid - LIAN.upp) / LIAN.drar);
    this.oppen = Math.max(this.oppen, klam(mjukt(f) + Math.sin(f * Math.PI * 4) * 0.05 * (1 - f)));
    this.form.form.setEnabled(this.oppen < 0.7);
  }
}

// ---------- Sidospåren med guldbenen ----------
/** En svamp som är ihopfälld som ett paraply. När båda har studsat på den tillsammans slår den upp. */
export interface Paraply { x: number; z: number; r: number; topp: number }

// ---------- Eldflugorna ----------
/** En tom lyktblomma. Svärmen flyger in när hunden den följer är så här nära, och så här högt upp om det behövs. */
export interface Lykta { x: number; y: number; z: number; nara: number; over?: number }
/** Svärmar och lyktor som hör ihop. När alla lyktorna lyser samtidigt tror växterna att det är morgon, och porten öppnar sig. vem: bara den hunden når sin lykta, i samma ordning. */
export interface Lyktor { id: string; port: Block; svarmar: [x: number, z: number][]; lyktor: Lykta[]; vem?: ('skall' | 'klibb')[] }
export class SvarmLage {
  y = 1.5;
  vx = 0;
  vy = 0;
  vz = 0;
  /** Hunden den följer, eller -1. */
  foljer: -1 | H = -1;
  /** Lyktan den är i, eller -1, och sekunder kvar där. */
  lykta = -1;
  tid = 0;
  private still = 0;
  private vila = 0;
  /** Hundens spår. De flyger i det, så att de kommer ut genom samma öppning. */
  private spar: P3[] = [];
  constructor(public x: number, public z: number, readonly hem: readonly [number, number] = [x, z]) {}

  private folj(i: H, hand: Byggare['hand'], nr: number) {
    Object.assign(this, { foljer: i, still: 0, spar: [], lykta: -1 });
    hand('skog:foljer', this.x, this.y, this.z, i, nr);
  }
  steg(v: Varld, par: ParLage, hand: Byggare['hand'], nr: number) {
    const C = S.svarm, bort = (h: HundLage) => Math.hypot(h.x - this.x, h.z - this.z);
    this.vila -= DT;
    let mal: P3 = [this.hem[0], 1.5, this.hem[1]], max = C.hem, rakt = false;
    if (this.lykta >= 0) {
      const l = par.p.lyktor[this.lykta];
      (mal = [l.x, l.y, l.z]), (max = 9);
      if (!par.klar && (this.tid -= DT) <= 0) {
        // De tröttnar på att vänta. Är hunden kvar följer de den igen, annars flyger de hem.
        hand('skog:slocknar', mal[0], mal[1], mal[2], undefined, nr);
        const kvar = ([0, 1] as const).find((i) => bort(v.hundar[i]) < l.nara + 1.5 && !par.svarmar.some((q) => q.foljer === i));
        (this.lykta = -1), (this.vila = C.vila);
        if (kvar !== undefined) this.folj(kvar, hand, nr), (this.vila = C.vila);
      }
    } else if (this.foljer >= 0) {
      const i = this.foljer as H, h = v.hundar[i], topp = v.typer[i].kropp.hojd + 0.7, sist = this.spar.at(-1);
      if (!sist || Math.hypot(h.x - sist[0], h.z - sist[2]) > 0.5) this.spar.push([h.x, h.y + topp, h.z]);
      while (this.spar.length > 1 && Math.hypot(this.spar[0][0] - this.x, this.spar[0][2] - this.z) < 0.9) this.spar.shift();
      (rakt = this.spar.length > 1), (mal = rakt ? this.spar[0] : [h.x, h.y + topp, h.z]), (max = C.fart);
      this.still = fart(h) < 0.6 && bort(h) < 2.2 ? this.still + DT : 0;
      if (this.still > C.trottnar || h.bubbla > 0) (this.foljer = -1), (this.vila = C.vila);
      else par.p.lyktor.forEach((l, n) => {
        if (par.klar || this.lykta >= 0 || this.vila > 0 || par.svarmar.some((q) => q.lykta === n) || Math.hypot(h.x - l.x, h.z - l.z) > l.nara || h.y < (l.over ?? -9) || Math.hypot(this.x - l.x, this.z - l.z) > C.dras) return;
        (this.lykta = n), (this.tid = C.lykta), (this.foljer = -1);
        hand('skog:lykta', l.x, l.y, l.z, undefined, n);
      });
    } else if (this.vila <= 0) {
      const nara = ([0, 1] as const).filter((i) => !v.hundar[i].bubbla && fart(v.hundar[i]) > 1.2 && bort(v.hundar[i]) < C.nara && !par.svarmar.some((q) => q.foljer === i)).sort((a, b) => bort(v.hundar[a]) - bort(v.hundar[b]));
      if (nara.length) this.folj(nara[0], hand, nr);
    }
    const dx = mal[0] - this.x, dy = mal[1] - this.y, dz = mal[2] - this.z, d = Math.hypot(dx, dy, dz) || 1, vill = (rakt ? max : Math.min(max, d * 4.5)) / d, tar = Math.min(1, DT * 7);
    this.vx += (dx * vill - this.vx) * tar;
    this.vy += (dy * vill - this.vy) * tar;
    this.vz += (dz * vill - this.vz) * tar;
    this.x += this.vx * DT;
    this.y += this.vy * DT;
    this.z += this.vz * DT;
  }
}
export class ParLage {
  readonly svarmar: SvarmLage[];
  /** Så långt porten har öppnat sig, från 0 till 1. */
  oppen: number;
  klar: boolean;
  private form: Kroppen;
  constructor(readonly p: Lyktor, bygg: Byggare) {
    this.klar = bygg.lost(p.id);
    this.oppen = +this.klar;
    this.svarmar = p.svarmar.map(([x, z], n) => {
      const q = new SvarmLage(x, z);
      if (this.klar) Object.assign(q, { lykta: n, x: p.lyktor[n].x, y: p.lyktor[n].y, z: p.lyktor[n].z });
      return q;
    });
    this.form = bygg.block(p.port);
    this.form.form.setEnabled(!this.klar);
  }
  steg(v: Varld, aktiv: boolean, bygg: Byggare) {
    // Eldflugorna längre fram sover tills porten före är öppen.
    if (aktiv || this.klar) this.svarmar.forEach((q, n) => q.steg(v, this, bygg.hand, n));
    if (!this.klar && this.p.lyktor.every((_, n) => this.svarmar.some((q) => q.lykta === n))) {
      this.klar = true;
      bygg.framsteg();
      bygg.hand('skog:port', this.p.port.x, 1.5, this.p.port.z, undefined, n0(this.p.id));
    }
    if (!this.klar || this.oppen >= 1) return;
    this.oppen = Math.min(1, this.oppen + DT / S.port);
    this.form.form.setEnabled(this.oppen < 0.6);
  }
}
const n0 = (id: string) => Number(id.replace(/\D/g, '')) || 0;

// ---------- Hyss ----------
/** En svamp som låter när någon landar på den. ton är hur många steg upp i skalan. */
export interface Ton { x: number; z: number; r: number; ton: number }
/** Igelkotten rullar ihop sig av ett skall och kommer fram på andra sidan stigen. */
export interface Igelkott { fran: [x: number, z: number]; till: [x: number, z: number] }

export interface Skog {
  stigar: Stig[];
  lian: Lian;
  /** Trädet som böjer sig över den första klyftan, roten och stocken över den andra och den ihåliga boken. */
  boj: Bojtrad;
  rot: Rotvag;
  boken: { stam: Stam; bok: Bok };
  fall: Fall;
  paraply: Paraply;
  bar: Lysbar;
  par: Lyktor[];
  uggla: Uggla;
  lov: Lovhog[];
  /** Vallen av löv mellan de två mossarna. */
  vall: Lovvall;
  /** Röksvampar: en vit puff av lysande damm när någon springer på dem. */
  puffar: [x: number, z: number, r: number][];
  igelkott: Igelkott;
  toner: Ton[];
  /** Runda saker som datorns hund går runt: x, z och radie. */
  runt: [x: number, z: number, r: number][];
  /** Det som står på marken och är i vägen: x, z, radie och höjd. */
  foremal: [x: number, z: number, r: number, topp: number][];
  /** Lyktorna den stora bär, och den första mörka biten av skogen. */
  lyktor: Lyktdata[];
  natt: Nattgang;
  /** Labyrinten runt jätteträdet, och trädet självt. */
  irr: Irrgang;
  lab: Labyrint;
  trad: Jattetrad;
}

export class Skogen implements Tillagg {
  readonly stigar: StigLage[];
  readonly lian: LianLage;
  /** Trädet som böjer sig, roten med stocken och den ihåliga boken. Stammarna är det den stora klättrar i, och gångarna det smala man går ovanpå. */
  readonly boj: BojLage;
  readonly rot: RotLage;
  readonly bok: BokLage;
  readonly stammar: StamLage[];
  readonly gangar: GangLage[];
  readonly par: ParLage[];
  readonly uggla: UgglaLage;
  /** Mörkret och ljusen, och den första mörka biten. */
  readonly ljuset: Ljuset;
  readonly natt: NattgangLage;
  /** Rotlabyrinten, och den levande labyrinten längre fram. */
  readonly irr: IrrgangLage;
  readonly lab: LabyrintLage;
  readonly trad: TradLage;
  /** Det som alltid står på samma plats, sett uppifrån. */
  private readonly fast: Sten[];
  private rullat = false;
  /** Så många svampar i pälsen lyser. De somnar en efter en när hon går in i det första mörkret. */
  palsen = 0;
  private palstid = 0;
  /** Sekunder kvar av rullningen i bädden. */
  rullar = 0;
  readonly fall: FallLage;
  readonly bar: LysbarLage;
  /** Paraplysvampen: så många gånger båda har studsat ihop, och hur mycket den har slagit upp. */
  readonly paraply = { tryck: 0, oppen: 0, studs: [-9, -9] as [number, number] };
  /** Sekunder sedan någon senast landade på varje ton, och sedan två landade ihop. */
  readonly toner: number[];
  ackord = 99;
  /** Sekunder sedan varje röksvamp puffade. */
  readonly puffar: number[];
  /** Igelkotten: var den är mellan sina två platser, och sekunder kvar som den är ihoprullad. */
  readonly igelkott = { f: 0, mot: 0, boll: 0 };
  private readonly sk: H;
  private readonly kl: H;
  /** Ovansidan på svampen som lyfter hunden just nu. */
  private lyft: [number | null, number | null] = [null, null];
  private tonNu: [number, number] = [-1, -1];
  /** Svamparna som ligger under vattnet när de sover. */
  readonly iMossen: HattLage[];
  /** Den av dem som var och en stod på senast, eller null på land. Dit bärs den som ramlar i. */
  private senast: [HattLage | null, HattLage | null] = [null, null];
  /** I en bubbla, eller på väg ner ur den. */
  private faller: [boolean, boolean] = [false, false];
  /** Trycken på handlingsknappen: hur många tätt i rad, sekunder sedan den var nere, och är den nere nu? */
  private readonly tryck = [0, 1].map(() => ({ antal: 0, uppe: 9, nere: false }));
  /** Så många gånger någon har ramlat i. Efter två gånger är svamparna vakna längre. */
  plums = 0;
  readonly lov: LovLage;
  readonly vall: LovvallLage;
  private paraplyForm: Kroppen;
  private korgForm: [Kroppen, Kroppen];
  private uggleForm: Kroppen;

  constructor(readonly d: Skog, private v: Varld, private bygg: Byggare) {
    this.sk = v.med('skall');
    this.kl = v.med('klibb');
    this.stigar = d.stigar.map((s) => new StigLage(s, bygg));
    this.iMossen = this.stigar.flatMap((q) => q.hattar.filter((k) => k.iVatten));
    this.lian = new LianLage(d.lian, d.stigar[d.lian.stig].hattar[d.lian.hatt], bygg);
    this.boj = new BojLage(d.boj, bygg, v.typer[this.kl].kropp.hojd / 2);
    this.rot = new RotLage(d.rot, new StamLage(d.rot.stam), bygg);
    this.bok = new BokLage(d.boken.bok, new StamLage(d.boken.stam), bygg);
    this.stammar = [this.boj, this.rot.klatt, this.bok.klatt];
    this.gangar = [this.boj.gang, this.rot.gang, this.rot.stock, this.bok.gang];
    this.par = d.par.map((p) => new ParLage(p, bygg));
    this.uggla = new UgglaLage(d.uggla);
    this.luftben = iLuften(d.uggla).map(([x, , z]) => v.bana.godis.findIndex((q) => q.x === x && q.z === z));
    for (const n of this.luftben) if (v.godis.has(n)) this.fangade.add(n);
    this.fast = [...v.bana.block.filter((b) => b.typ !== 'mark' && b.topp > 0.35 && b.topp - b.h < 1), ...v.bana.runda, ...d.foremal.filter((q) => q[3] > 0.3).map(([x, z, r]) => ({ x, z, r }))];
    const porten = () => this.par[1].oppen >= 0.6;
    this.ljuset = new Ljuset(v, bygg, d.lyktor, [{ id: 'morkret', fran: d.natt.fran, till: d.natt.till, nu: () => !this.natt.klar }, { id: 'labyrinten', fran: d.lab.fran, till: d.trad.till, nu: () => !this.vaknat }], this.kl);
    this.natt = new NattgangLage(d.natt, v, bygg, this.ljuset, new Vagnat(-13, 13, d.natt.fran + 8, d.natt.till, () => [...this.nara(-249, 17), ...(this.natt.oppen < 0.55 ? [d.natt.port] : [])], () => `${this.natt.oppen < 0.55}`), this.sk, this.kl, porten);
    this.irr = new IrrgangLage(d.irr, v, bygg, this.sk, this.kl, () => this.nara(d.irr.r[2], 18));
    const { fran } = d.lab, { till } = d.trad;
    this.lab = new LabyrintLage(d.lab, v, bygg, this.ljuset, this.sk, this.kl, () => this.fast.filter((q) => q.z < fran + 6 && q.z > till - 6), () => this.uggla.lage === 'hemma');
    this.trad = new TradLage(d.trad, v, bygg, this.ljuset, d.lab.lykta, this.lab.nat, this.sk, this.kl, () => this.lab.klar);
    if (this.vaknat) this.lab.sjunk();
    this.ljuset.modig = (h) => this.trad.inne(h);
    this.ljuset.hinder = (z) => (z < fran + 4 ? [...this.nara(z, 4), ...this.lab.vaggar()] : this.nara(z, 4));
    this.ljuset.vagen = (x, z, mal) => { const q = this.nat(x, z); return q ? q.nasta(x, z, mal) : mal; };
    this.ljuset.langd = (x, z, mal) => this.nat(x, z)?.langd(x, z, mal) ?? null;
    this.ljuset.krokFri = (q, k) => (q === this.natt.lykta ? k === this.natt.krok && this.natt.vaken : k.id === 'hjartat' ? this.trad.krokFri() : this.lab.krokFri(q.d.krokar.indexOf(k)));
    this.ljus = bygg.lost('stigen');
    if (bygg.lost('morkret')) this.palsen = 0;
    this.puffar = d.puffar.map(() => 99);
    this.lov = new LovLage(d.lov, bygg);
    this.vall = new LovvallLage(d.vall, v, bygg);
    this.toner = d.toner.map(() => 99);
    d.toner.forEach((q) => bygg.rund(q.x, 0.45, q.z, q.r, 0.6, true));
    d.foremal.forEach(([x, z, r, topp]) => bygg.rund(x, topp, z, r, topp + 0.2, true));
    this.fall = new FallLage(d.fall, v, bygg);
    this.bar = new LysbarLage(d.bar, this.stigar.find((q) => q.s.id === d.bar.stig)!, v, bygg, this.sk, this.kl, () => this.lyser);
    this.paraplyForm = bygg.rund(d.paraply.x, d.paraply.topp, d.paraply.z, d.paraply.r, d.paraply.topp + 0.2, true);
    this.uggleForm = bygg.rund(d.uggla.x, 5, d.uggla.z, d.uggla.r, 5, true);
    const slut = d.uggla.flyg.at(-1)!;
    this.korgForm = [d.uggla.korg, [slut[1], slut[3]] as const].map(([x, z], n) => { const q = bygg.block({ x, topp: KORG.topp, z, b: KORG.b * 2 - 0.5, h: 0.4, d: KORG.d * 2 - 0.3, typ: 'osynlig' }); q.form.setEnabled(!n); return q; }) as [Kroppen, Kroppen];
    // I en sparning efter ravinen har hon redan flugit hem.
    if (bygg.lost('ugglan')) this.landar(99);
  }

  /** Väntar den här lyktan på att någon ska bära den vidare? Då har den en ring. */
  behover(q: LyktLage) {
    return q === this.natt.lykta ? !this.natt.klar && !this.natt.hanger : this.lab.klar ? this.trad.behover : this.lab.behover;
  }
  /** Har jätteträdet vaknat? Då är det slut på mörkret. */
  get vaknat() {
    return this.trad.fas !== 'sover';
  }
  /** Sekunder sedan trädet vaknade. */
  get vaketi() {
    return this.trad.vaket;
  }
  /** Vägarna genom mörkret och labyrinten, där det inte går att gå rakt. */
  private nat(x: number, z: number) {
    return [this.natt.nat, this.lab.nat].find((q) => q.inne(x, z));
  }
  /** Det som står nära ett z, sett uppifrån. */
  nara(z: number, inom: number) {
    return this.fast.filter((q) => Math.abs(q.z - z) < inom + (q.r ?? q.d! / 2));
  }
  /** Den mörka biten är framme nu: porten är öppen och de är inte över bäcken än. */
  vag(i: H, mal: { x: number; z: number }): Mal | null {
    const h = this.v.hundar[i], nat = this.nat(h.x, h.z), p = nat?.inne(mal.x, mal.z) ? nat.nasta(h.x, h.z, [mal.x, mal.z]) : this.irr.vag(i, mal);
    return p && (p[0] !== mal.x || p[1] !== mal.z) ? { x: p[0], z: p[1], nara: 0.1 } : null;
  }

  stam(id: string) {
    return this.stammar.find((q) => q.s.id === id)!;
  }
  losta() {
    return [...(this.lian.klar ? [this.d.lian.id] : []), ...(this.ljus ? ['stigen'] : []), ...(this.vall.klar ? [this.d.vall.id] : []), ...[this.boj, this.rot.klatt].filter((q) => q.klar).map((q) => q.s.id), ...this.par.filter((q) => q.klar).map((q) => q.p.id), ...(this.natt.klar ? ['morkret'] : []), ...(this.uggla.lage === 'hemma' ? ['ugglan'] : []), ...(this.lab.klar ? ['labyrinten'] : []), ...(this.trad.fas === 'klar' ? ['tradet'] : [])];
  }
  /** Det som flyttar sig och ritas rakt av. Ugglan och korgen har sitt eget sätt (`nar`), för hennes tid börjar om i varje läge. */
  glider(): [object, string[]][] {
    const { lian, boj, rot, fall, natt, irr, lab, trad, ljuset } = this, xyz = ['x', 'y', 'z'];
    return [
      ...this.stigar.flatMap((q) => q.hattar.map((k): [object, string[]] => [k, ['y', 'niva']])),
      [lian, ['oppen']], [boj, ['b', 'griper']], [rot, ['dopp', 'nara', 'borta']], [fall, ['lucka']], [natt, ['oppen', 'utrullad']], [trad, ['lyft']], [lab.skiva, ['vinkel']], [this.paraply, ['oppen']], [this.vall.y, ['0', '1']],
      ...[...Object.values(irr.port), ...Object.values(lab.port), ...this.par].map((q): [object, string[]] => [q, ['oppen']]),
      ...Object.values(lab.hack).map((q): [object, string[]] => [q, ['uppe']]),
      ...[...ljuset.lyktor, ...this.par.flatMap((q) => q.svarmar)].map((q): [object, string[]] => [q, xyz]),
    ];
  }
  grepp() {
    return [this.d.fall.rep, ...this.irr.grepp(), ...this.lab.grepp(), ...this.trad.grepp()];
  }
  utanfor(i: H, p: { x: number; y: number; z: number }): [number, number, number] | null {
    // Den som har gått vilse i mörkret bärs till lyktan, och den som har ramlat över ån ensam bärs tillbaka till sin vän.
    if (p === this.v.hundar[i]) {
      const hit = this.ljuset.vilse(i) ? this.tillLjuset(p.z) : this.forFort(i);
      if (hit) return hit;
    }
    // Uppe på roten får bara den stora plats.
    const { rot, d: { rot: { hem } } } = this;
    if (i === this.sk && !rot.klar && p.y > 3 && p.z < hem[1][1] + 4 && p.z > this.d.rot.land) return [hem[0][0], 0, hem[0][1]];
    // Förbi rotporten som sover: helst till ljuset, så att den inte blir rädd där den släpps.
    const natt = this.natt.utanfor(p);
    return this.irr.utanfor(i, p) ?? (natt && ((this.natt.lykta.z > natt[2] - 1 && this.tillLjuset(p.z)) || natt)) ?? this.lab.utanfor(i, p) ?? this.trad.utanfor(i, p);
  }
  /** En plats i skenet från lyktan, på samma sida om häckarna som den. */
  private tillLjuset(z: number) {
    return this.ljuset.hos(z, (x, z, q) => { const nat = this.nat(x, z); return !!nat?.ledig(x, z) && (nat.langd(x, z, [q.x, q.z]) ?? 99) <= 3; });
  }
  /** Ensam över ån innan stocken ligger på plats: då finns det ingen väg tillbaka. */
  private forFort(i: H): [number, number, number] | null {
    const { rot, d, v } = this, { land, hem } = d.rot, h = v.hundar[i], van = v.hundar[i ? 0 : 1];
    return rot.klar || h.z > land || h.z < land - 24 || van.z < land || van.z > land + 40 || rot.gang.pa[i] || rot.stock.pa[i] ? null : [hem[i === this.sk ? 0 : 1][0], 0, hem[i === this.sk ? 0 : 1][1]];
  }
  /** Guldbenet i knoppen på bokens kant sticker upp hela tiden, men går att ta först när den har öppnat sig. */
  finns(vad: 'godis' | 'ben', nr: number) {
    return vad === 'godis' || nr !== this.d.boken.bok.ben || this.bok.oppen > 0.6;
  }
  runt(): [number, number, number][] {
    const { paraply: p, uggla: u, runt, foremal } = this.d, [a, b] = this.v.hundar;
    // Bara det som ligger nära, och som är för högt för att kliva över.
    const nara = foremal.filter(([, z, , topp]) => topp > 0.3 && Math.min(Math.abs(z - a.z), Math.abs(z - b.z)) < 14).map(([x, z, r]): [number, number, number] => [x, z, r]);
    const svampar = this.d.vall.bollar.map(([x, z, r]): [number, number, number] => [x, z, r]);
    const toner = this.d.toner.filter((q) => Math.min(Math.abs(q.z - a.z), Math.abs(q.z - b.z)) < 14).map((q): [number, number, number] => [q.x, q.z, q.r]), [bx, bz] = this.d.boj.rot;
    return [...runt, ...nara, ...svampar, ...toner, ...(this.boj.landat ? [] : [[bx, bz, 0.5] as [number, number, number]]), ...(this.paraply.oppen < 0.5 ? [[p.x, p.z, p.r] as [number, number, number]] : []), ...(this.uggla.lage === 'hemma' ? [] : [[u.x, u.z, u.r] as [number, number, number]])];
  }

  // ---------- Hundarna ----------
  handling(h: HundLage, i: H): Extract<Handling, { typ: 'egen' }> | null {
    if (this.vall.ledig(h, i) >= 0) return { typ: 'egen', id: this.d.vall.id };
    if (i === this.sk) {
      // Det som ska loss biter den lilla i, med samma knapp som skallet.
      if (this.boj.narSpetsen(h)) return { typ: 'egen', id: 'spetsen', bett: { x: this.boj.d.tipp[0], z: this.boj.d.tipp[1], y: 0.35 } };
      const bett = this.rot.bitbar(h, i, this.kl);
      return bett && { typ: 'egen', id: 'knuten', bett };
    }
    if (this.lab.vidGrepp(h) || this.trad.hanger) return null;
    const l = this.ljuset.vid(h, i);
    // Den som trycker om och om igen tar inte ner lyktan som hon just har hängt upp.
    if (l && !(l.lage === 'hanger' && l.tid < S.tryck.hanger && this.hamrar(i))) return { typ: 'egen', id: 'lykta' };
    if (this.narLianen(h)) return { typ: 'egen', id: this.d.lian.id };
    if (this.rot.ute(i)) return { typ: 'egen', id: 'gunga' };
    const stam = this.vidStam(h);
    return stam ? { typ: 'egen', id: stam.s.id } : null;
  }
  /** Uppe på svampen, precis under lianen. */
  narLianen(h: HundLage) {
    const { l, h: q, klar, tid } = this.lian;
    return !klar && tid < 0 && h.y > this.stigar[l.stig].hattar[l.hatt].h.topp * 0.7 && Math.hypot(h.x - q.x, h.z - q.z) < q.r + 0.2;
  }
  private vidStam(h: HundLage, hogst = 0.6, inom = 1.5) {
    return this.stammar.find((q) => q.ledig && h.y < hogst && Math.hypot(q.s.fot[0] - h.x, q.s.fot[1] - h.z) < inom);
  }
  gor(h: HundLage, i: H, id: string) {
    if (id === this.d.vall.id) return this.vall.gor(h, i);
    if (id === 'spetsen') return this.boj.bit(i);
    if (id === 'knuten') return this.rot.bit(i);
    if (id === 'lykta') {
      const q = this.ljuset.vid(h, i);
      return void (q && q.lage !== 'bars' && this.ljuset.ta(q, i));
    }
    if (id === this.d.lian.id) {
      Object.assign(this.lian, { tid: 0, fran: [h.x, h.y, h.z] });
      return this.bygg.hand('skog:lianen', h.x, h.y + 1, h.z, i);
    }
    const { hopphojd } = this.v.typer[i];
    if (id === 'gunga') return this.rot.gunga(h, i, Math.sqrt(2 * tyngden(hopphojd) * hopphojd * S.gang.hopp));
    this.stam(id).hoppaUpp(h, i, this.bygg);
  }

  /** Hur länge den har stått på sin väns rygg och velat därifrån. */
  private readonly rygg = [0, 1].map(() => ({ x: 0, z: 0, tid: 0 }));
  spaken(h: HundLage, i: H, s: Styrning) {
    if (!this.ljuset.vidKrok(h, i)) s = this.stadig(i, s);
    // Den som släpps ur bubblan landar först och går sedan. Med spaken framåt far den annars rakt ut i vattnet igen, om och om igen.
    if (this.faller[i]) return { ...s, x: 0, z: 0 };
    // Att smyga går långsamt, och ingen hoppar.
    if (this.smyger(h)) return { ...s, x: s.x * S.uggla.smyger, z: s.z * S.uggla.smyger, hopp: 0 };
    // Medan skivan vrider sig står de stilla på den.
    if (this.lab.skiva.vrider >= 0 && bort(h, this.lab.skiva.d.x, this.lab.skiva.d.z) < this.lab.skiva.d.ring) s = { ...s, x: 0, z: 0, hopp: 0 };
    return this.ljuset.spaken(h, i, this.fall.spaken(i, s));
  }
  /** Uppe på något smalt ser det ut som att den trampar, men den väntar. */
  trampar(i: H) {
    return this.gangar.some((g) => g.pa[i]) || this.boj.kast?.i === i;
  }
  /** Den som trycker om och om igen i stället för att hålla knappen inne håller också. Anropas en gång per steg och hund. */
  private raknaTryck(i: H, s: Styrning) {
    const q = this.tryck[i];
    if (s.hallerFormaga && !q.nere) q.antal = q.uppe < S.tryck.glapp ? q.antal + 1 : 1;
    q.nere = s.hallerFormaga;
    q.uppe = q.nere ? 0 : q.uppe + DT;
  }
  private hamrar(i: H) {
    const q = this.tryck[i];
    return q.antal >= S.tryck.antal && q.uppe < S.tryck.glapp;
  }
  private stadig(i: H, s: Styrning): Styrning {
    return !s.hallerFormaga && this.hamrar(i) ? { ...s, hallerFormaga: true } : s;
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const u = this.uggla;
    this.raknaTryck(i, s);
    s = this.stadig(i, s);
    h.smyg = 0;
    if (u.lage === 'vaknar' || u.lage === 'flyger') return this.aker(h, i);
    if (u.lage === 'hoar' && u.blaser(h, i)) return true;
    if (u.yr > 0 && u.med[i]) return u.skakar(h, this.v.hundar[i ? 0 : 1]);
    if (h.bubbla > 0) {
      for (const g of this.gangar) g.pa[i] && g.av(h, i, 0, 0);
      return this.bars(h, i);
    }
    if (this.trad.styr(h, i, s) || this.vall.styr(h, i)) return true;
    if (h.paMarken) this.faller[i] = false;
    if (this.boj.kast?.i === i) return true;
    if (i === this.kl) {
      if (this.rullar > 0) {
        const fore = this.rullar;
        this.rullar -= DT;
        h.vx = h.vz = 0;
        // Halvvägs, när ryggen är full av svampar, tänds de.
        if (fore > 0.75 && this.rullar <= 0.75) (this.ljus = true), this.bygg.framsteg(), this.bygg.hand('skog:ljus', h.x, h.y + 1, h.z, i);
        return true;
      }
      if (this.lian.tid >= 0 && !this.lian.klar) return this.hanger(h, i);
      const stam = this.stammar.find((q) => q.fas);
      if (stam) return this.klattrar(h, i, stam, s);
      // Den som hoppar mot stammen med knappen nere tar tag i den i luften.
      const iLuften = !h.paMarken && !h.ombord && s.hallerFormaga && this.vidStam(h, 2.2, 1.2);
      if (iLuften) return iLuften.hoppaUpp(h, i, this.bygg), this.klattrar(h, i, iLuften, s);
    }
    const { hopphojd } = this.v.typer[i], gang = this.gangar.find((g) => g.pa[i] || g.kliver(h, i));
    if (gang?.steg(h, i, s, this.bygg, tyngden(hopphojd), hopphojd)) return true;
    const upp = this.lyft[i];
    this.lyft[i] = null;
    if (upp !== null && !h.bubbla && h.vy <= 0) {
      Object.assign(h, { x: h.x + h.vx * DT, y: upp, z: h.z + h.vz * DT, vy: 0, paMarken: true });
      return true;
    }
    const smyger = this.smyger(h), van = this.v.hundar[i ? 0 : 1], paRyggen = h.paMarken && h.y > van.y + 0.6 && !van.bubbla && bort(h, van.x, van.z) < 0.9;
    if (smyger) h.smyg = 1;
    // Den som vill ner från sin väns rygg men inte kommer någonstans glider ner vid sidan. Hos ugglan hoppar ingen, så där glider den på en gång.
    // Två kroppar som har kilat fast sig i varandra flyttar sig inte hur fort de än vill, så det är platsen som räknas och inte farten.
    const r = this.rygg[i], ut = h.x < van.x ? -S.uggla.glider : S.uggla.glider, still = bort(h, r.x, r.z) < 0.02;
    Object.assign(r, { x: h.x, z: h.z, tid: paRyggen && (r.tid > S.rygg || (still && Math.hypot(s.x, s.z) > 0.3)) ? r.tid + DT : 0 });
    if (r.tid > S.rygg) {
      Object.assign(h, { x: h.x + ut * DT, vx: ut, vz: 0, vy: 0, paMarken: true });
      return true;
    }
    if (paRyggen && smyger) this.bygg.skjuts(i, ut, 0);
    return false;
  }

  /** Går den klibbiga hunden in bland svamparna i bädden när de är vakna rullar den sig i dem av sig själv, och de följer med i pälsen. */
  private iBadden() {
    const h = this.v.hundar[this.kl];
    if (this.ljus || this.rullar > 0 || h.bubbla > 0 || h.ombord || !h.paMarken || !this.stigar.some(({ s: { badd: b }, vackt }) => b && vackt && bort(h, b[0], b[1]) < b[2] * 0.75)) return;
    this.rullar = INST.handling.rullTid;
    h.antalRull++;
    this.bygg.hand('skog:rullar', h.x, h.y, h.z, this.kl);
  }
  /** Den klibbiga hunden har rullat sig i bädden och har svampar i pälsen. */
  get ljus() {
    return this.rullat;
  }
  set ljus(v: boolean) {
    this.rullat = v;
    this.palsen = v ? S.pals.antal : 0;
  }
  /** Lyser svamparna i pälsen just nu? Den som ramlar i från stigen lyser genom bubblan, så att vännen inte också sjunker. */
  get lyser() {
    return this.palsen > 0 && (!this.v.hundar[this.kl].bubbla || !!this.senast[this.kl]);
  }
  private belyst(k: HattLage) {
    if (!this.lyser) return false;
    const h = this.v.hundar[this.kl], van = this.v.hundar[this.sk], d = bort(h, k.h.x, k.h.z);
    if (d < S.ljus) return true;
    // Allt mellan dem är vaket, så länge vännen inte är för långt efter.
    const isar = bort(h, van.x, van.z), hans = bort(van, k.h.x, k.h.z);
    return isar < S.foljer && (hans < 2.4 || d + hans < isar + 2.6);
  }
  /** Den som ramlar i mossen bärs till svampen den stod på senast, så länge ljuset håller någon vaken där. Annars får den börja om från stranden, som vanligt. */
  private bars(h: HundLage, i: H) {
    // Den som hämtas till vännen ska inte tillbaka till svampen.
    if (!this.faller[i]) h.y > -1.5 ? (this.senast[i] = null) : this.plums++;
    this.faller[i] = true;
    const sist = this.senast[i]?.h, van = this.v.hundar[i ? 0 : 1];
    if (!sist) return false;
    const dit = (q: HattLage) => bort(q.h, sist.x, sist.z), k = this.iMossen.filter((q) => q.niva > 0.9 && this.belyst(q) && dit(q) < S.bars).sort((a, b) => dit(a) - dit(b))[0];
    if (!k) return false;
    // Står vännen på den stannar bubblan på andra sidan, så att båda får plats.
    const vx = k.h.x - van.x, vz = k.h.z - van.z, l = Math.hypot(vx, vz), ut = l < k.h.r ? 0.5 : 0, x = k.h.x + (l > 0.05 ? vx / l : 1) * ut, z = k.h.z + (l > 0.05 ? vz / l : 0) * ut, f = Math.min(1, DT * B.fart);
    Object.assign(h, { x: h.x + (x - h.x) * f, y: h.y + (k.y + 1.1 - h.y) * f, z: h.z + (z - h.z) * f, bubbla: h.bubbla - DT });
    if (Math.hypot(h.x - x, h.z - z) < 0.6 && h.bubbla <= 0) (h.bubbla = 0), this.bygg.hand('bubbla', h.x, h.y, h.z, i);
    else h.bubbla = Math.max(DT, h.bubbla);
    return true;
  }

  formaga(h: HundLage, i: H, vad: 'skall' | 'klibb') {
    if (vad !== 'skall') return;
    this.ljuset.skall(h);
    this.natt.skall(h, i);
    this.bar.skall(h, i);
    this.irr.skall(h, i);
    this.lab.skall(h, i);
    this.trad.skall(h, i);
    const nara = (x: number, z: number, r = F.radie) => Math.hypot(x - h.x, z - h.z) < r, { igelkott: g } = this.d;
    this.stigar.forEach((q, n) => {
      if (!q.s.klocka || (!nara(...q.s.klocka) && !(q.s.badd && nara(q.s.badd[0], q.s.badd[1])))) return;
      const mer = S.vakenMer * hjalpen(this.plums);
      q.kvar = S.vaken + mer;
      q.vackt = true;
      q.hattar.forEach((k) => k.vack(mer));
      this.bygg.framsteg();
      this.bygg.hand('skog:vaknar', q.s.klocka[0], 1.2, q.s.klocka[1], i, n);
    });
    for (const q of this.stammar) {
      if (q.s.inne) {
        const [x, z, r] = q.s.inne;
        if (nara(x, z, r)) (q.lyser = S.vaken), this.bygg.hand('skog:ihalig', x, 2, z, i);
        continue;
      }
      // Ljudet når nästa mörka grepp om hunden står nedanför det.
      const p = q === this.boj ? this.boj.nasta : q.tanda <= q.sist ? q.hall(q.tanda) : null;
      if (!p || q.klar || !nara(p.x, p.z) || h.y > p.y) continue;
      this.bygg.framsteg();
      this.bygg.hand('skog:grepp', p.x, p.y + 0.8, p.z, i, q.tanda++);
    }
    this.rot.skall(h, i);
    if (this.bok.klatt.lyser === S.vaken) this.bok.skall(i);
    const [gx, gz] = this.igelkotten();
    if (nara(gx, gz) && this.igelkott.boll <= 0) (this.igelkott.mot = this.igelkott.mot ? 0 : 1), (this.igelkott.boll = Math.hypot(g.till[0] - g.fran[0], g.till[1] - g.fran[1]) / 2.4 + 0.9), this.bygg.hand('skog:igelkott', gx, 0.3, gz, i);
    if (this.uggla.lage !== 'sover' || !this.smyger(h)) return;
    if (this.redoAttVacka()) return this.vacker(i);
    this.uggla.skall(this.v, this.bygg);
  }
  /** Var igelkotten är just nu. */
  igelkotten(): [number, number] {
    const { fran, till } = this.d.igelkott, f = mjukt(this.igelkott.f);
    return [fran[0] + (till[0] - fran[0]) * f, fran[1] + (till[1] - fran[1]) * f];
  }

  /** Vad datorns hund trycker på medan den sitter på stammen: håller i så länge det finns ett ljus att klättra mot. Den hittar också ut ur grottan, och genom mörkret. */
  kompis(i: H, s: Styrning, ledare = false) {
    const ut = this.styrd(i, s, ledare);
    // Den lilla är inte rädd länge: står den i mörkret skäller den, och då blir det ljust att gå i.
    return i === this.sk && this.ljuset.radd[i] > 0.2 && !this.v.hundar[i].bubbla && this.v.stegNr % 24 === 0 ? { ...(ut ?? s), formaga: 1 } : ut;
  }
  /** Datorns hund i korgen: den lutar sig dit spelaren gör, och annars mot nästa ben. Då ser man vad som händer. */
  private lutar(i: H, ledare: boolean) {
    const u = this.uggla, van = this.styr_?.[i ? 0 : 1].x ?? 0, nasta = u.u.luftben.find(([t]) => t > u.t - 0.1);
    return !ledare && Math.abs(van) > 0.3 ? Math.sign(van) : nasta && nasta[0] - u.t < 1.5 ? nasta[1] : 0;
  }
  private styrd(i: H, s: Styrning, ledare: boolean) {
    const natt = this.irr.kompis(i, s, ledare) ?? this.natt.kompis(i, s, ledare) ?? this.lab.kompis(i, s, ledare) ?? this.trad.kompis(i, s, ledare) ?? this.bar.kompis(i, s);
    if (natt) return natt;
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], { fall } = this.d, ut = (x: number, z: number) => { const l = Math.hypot(x - h.x, z - h.z) || 1; return { ...s, x: (x - h.x) / l, z: (z - h.z) / l }; };
    if (!h.ombord && this.fall.inne(h) && (this.v.ben.has(fall.ben) || this.fall.forsar)) return ut(fall.x, fall.z + 2);
    if (this.uggla.lage === 'vaknar') return s;
    if (this.uggla.lage === 'flyger') return { ...s, x: this.lutar(i, ledare) };
    if (i !== this.kl) return null;
    if (this.rullar > 0 || (this.lian.tid >= 0 && !this.lian.klar)) return s;
    const q = this.stammar.find((k) => k.fas), bok = this.bok, [mx, mz] = bok.klatt.s.inne!;
    // Har spelaren gått sin väg hoppar den ner ur boken och följer efter.
    if (q) { const ner = q === bok.klatt && q.fas === 'sitter' && bort(van, mx, mz) > 7 && q.tid > 0.5; return { ...s, hallerFormaga: !ner, hopp: +ner }; }
    return this.uppe(h, i, s, van);
  }

  /** Datorns stora hund uppe på roten eller på bokens kant. */
  private uppe(h: HundLage, i: H, s: Styrning, van: HundLage): Styrning | null {
    const { rot, bok } = this, a = rot.gang.pa[i], b = bok.gang.pa[i], ga = (g: GangLage, fran: number, till: number) => { const { hall } = g.punkt(fran), f = klam((till - fran) * 2.5, -1, 1); return { ...s, x: Math.sin(hall) * f, z: Math.cos(hall) * f }; };
    if (a && !a.sprang) {
      if (rot.tur < 0) return rot.klar ? ga(rot.gang, a.s, 99) : s;
      const mal = Math.min(rot.fasten[rot.tur], rot.gang.tak);
      if (!rot.ratt(i) || Math.abs(mal - a.s) > 0.3) return ga(rot.gang, a.s, mal);
      // Den hoppar när vännen står vid knuten, i en lugn takt som går att följa.
      return { ...s, formaga: a.luft <= 0 && rot.slak <= 0 && rot.narKnuten(van, i ? 0 : 1, rot.tur) && this.v.stegNr % 84 === 0 ? 1 : 0 };
    }
    if (b && !b.sprang) {
      const tagen = this.v.ben.has(bok.d.ben), [mx, mz] = bok.klatt.s.inne!, l = bort(h, mx, mz) || 1;
      return tagen || bort(van, mx, mz) > 7 ? { ...s, x: (h.x - mx) / l, z: (h.z - mz) / l } : ga(bok.gang, b.s, bok.gang.langd);
    }
    return null;
  }

  // ---------- Att hänga i svansen ----------
  /** Upp med rumpan, hänga upp och ner och gunga medan porten går upp, och sist en kullerbytta ner på tassarna. */
  private hanger(h: HundLage, i: H) {
    const q = this.lian, { x, z } = q.h, { upp, drar, ner } = LIAN, t = q.tid - upp - drar, a = mjukt(q.tid / upp), b = klam(t / ner), gung = Math.sin((q.tid - upp) * 5.2) * 0.3 * klam((q.tid - upp) * 3) * Math.exp(-Math.max(0, q.tid - upp) * 0.7);
    // Mitten av kroppen hänger under lianens ände, och nosen stannar strax ovanför svampen.
    const under = q.y - 1.85, land = [x - 1.9, 0, z + 0.9];
    Object.assign(h, {
      x: b > 0 ? x + (land[0] - x) * b : q.fran[0] + (x + gung - q.fran[0]) * a, y: b > 0 ? under * (1 - b * b) + Math.sin(b * Math.PI) * 0.35 : q.fran[1] + (under - q.fran[1]) * a, z: b > 0 ? z + (land[2] - z) * b : q.fran[2] + (z - q.fran[2]) * a,
      vx: 0, vy: 0, vz: 0, paMarken: false, ombord: b < 1 ? 'lianen' : '', fast: t < 0 && q.tid > upp * 0.5 ? 'lianen' : '', snurr: b > 0 ? 1.25 + (Math.PI * 2 - 1.25) * b : 1.25 * a, knuffar: false,
    });
    vridTill(h, -0.5, 0.12);
    if (b < 1) return true;
    Object.assign(h, { y: 0, snurr: 0, paMarken: true });
    q.klar = true;
    this.bygg.framsteg();
    this.bygg.hand('duns', h.x, 0, h.z, i);
    return true;
  }

  // ---------- Att klättra ----------
  private klattrar(h: HundLage, i: H, q: StamLage, s: Styrning) {
    const fore = q.fas, uppe = q.steg(h, i, s, this.bygg);
    // Det smala trädet gungar till när den tar tag.
    if (q === this.boj && fore === 'upp' && q.fas === 'sitter') this.boj.ruska(S.boj.ruska);
    if (uppe && fore === 'haver') { const g = q === this.rot.klatt ? this.rot.gang : this.bok.gang; g.stall(i, g.vid(h.x, h.z)[0]); }
    return true;
  }

  // ---------- Ugglan ----------
  /** Inne i ugglans glänta, så länge hon sover. */
  smyger(h: HundLage) {
    const { vilar, u } = this.uggla;
    return vilar && h.z < u.zon && h.z > u.z - 4;
  }
  redoAttVacka() {
    return this.uggla.redo(this.v, [this.sk, this.kl]);
  }
  private vacker(i: H) {
    const u = this.uggla;
    Object.assign(u, { lage: 'vaknar', t: 0, oro: 0 });
    this.uggleForm.form.setEnabled(false);
    this.bygg.framsteg();
    this.bygg.hand('skog:vacker', u.u.x, 5, u.u.z, i);
  }
  /** Hundarna står i korgen: först medan hon vaknar, och sedan i luften. De lutar sig med den när den gungar. */
  private aker(h: HundLage, i: H) {
    const u = this.uggla, [x, y, z] = u.plats(i === this.sk ? -1 : 1), f = u.lage === 'vaknar' ? klam(u.t / 0.6) * 0.25 : 1;
    vridTill(h, Math.PI, 0.1);
    Object.assign(h, { x: h.x + (x - h.x) * f, y: h.y + (y - h.y) * f, z: h.z + (z - h.z) * f, vx: 0, vy: 0, vz: 0, paMarken: true, fast: '', knuffar: false, bubbla: 0, snurr: 0, ombord: 'ugglan', lutar: u.gung.a });
    return true;
  }
  private landar(t = 0) {
    const u = this.uggla, [, x, , z] = u.u.flyg.at(-1)!;
    Object.assign(u, { lage: 'hemma', t, x, y: 0, z, gung: { a: 0, b: 0, va: 0, vb: 0 } });
    this.uggleForm.form.setEnabled(false);
    this.korgForm[0].form.setEnabled(false);
    this.korgForm[1].form.setEnabled(true);
  }
  /** Benen i luften, som nummer i banan, vilka de har fångat, och hur båda styrde i förra steget. */
  private readonly luftben: number[];
  private readonly fangade = new Set<number>();
  private styr_: readonly [Styrning, Styrning] | null = null;
  private ugglan(styr: readonly [Styrning, Styrning]) {
    this.styr_ = styr;
    const u = this.uggla, { flyg } = u.u, { hundar } = this.v;
    if (u.vilar || u.lage === 'hoar') return u.steg(this.v, this.bygg, hundar.map((h) => this.smyger(h)), [this.sk, this.kl]);
    u.t += DT;
    if (u.lage === 'vaknar' && u.t > S.uggla.vaknar) {
      Object.assign(u, { lage: 'flyger', t: 0 });
      this.korgForm[0].form.setEnabled(false);
      this.bygg.hand('skog:lyfter', u.x, 1, u.z);
    } else if (u.lage === 'flyger') {
      const fore = [u.x, u.y, u.z], g = u.gung;
      u.forr = [...fore, g.a, g.b];
      [u.x, u.y, u.z] = langsVagen(flyg, u.t);
      // Gungan svänger åt det håll båda lutar sig, och släpar efter när hon svänger.
      const uppe = mjukt(u.y / 2.5), ihop = styr[0].x * styr[1].x > 0.04 ? 1 : S.uggla.ensam, dra = (styr[0].x + styr[1].x) * S.uggla.gunga * ihop * uppe, fram = (styr[0].z + styr[1].z) * S.uggla.gunga * uppe;
      // Ju längre ut den kommer, desto mer håller linorna emot. Då vänder den mjukt. Nära marken lugnar den sig.
      const nere = 1 - uppe;
      g.va += (-(4.4 + 16 * nere) * g.a - 17 * g.a ** 3 - 60 * g.a ** 5 - (1.8 + 7 * nere) * g.va + dra) * DT;
      g.vb += (-4.4 * g.b - 0.8 * g.vb + fram * 0.7 - (fore[2] - u.z > 0.05 ? -0.5 : 0) * uppe) * DT;
      g.a = klam(g.a + g.va * DT, -0.9, 0.9);
      g.b = klam(g.b + g.vb * DT, -0.5, 0.5) * (uppe < 1 ? 0.96 : 1);
      // Korgen har flyttat sig nu, och hundarna är med på en gång. Annars släpar de ett steg efter.
      hundar.forEach((h, i) => { const [x, y, z] = u.plats(i === this.sk ? -1 : 1); Object.assign(h, { x, y, z, lutar: g.a }); });
      // Benen hänger ute åt sidorna. Den som sitter ytterst når dem när korgen svänger ut.
      const tagna = this.luftben.filter((n) => this.v.godis.has(n));
      for (const n of tagna) if (!this.fangade.has(n)) { const q = this.v.bana.godis[n]; this.fangade.add(n), this.bygg.hand('skog:luftben', q.x, q.y, q.z, undefined, this.fangade.size - 1); }
      if (u.t < flyg.at(-1)![0]) return;
      this.landar();
      hundar.forEach((h, i) => Object.assign(h, { ombord: '', lutar: undefined, y: KORG.topp, x: u.x + (i === this.sk ? -1 : 1) * KORG.plats, z: u.z }));
      this.bygg.framsteg();
      this.bygg.hand('skog:landat', u.x, 0.2, u.z);
    }
  }

  /** Den som har ätit ett lysbär är lätt som ett frö. */
  latt(h: HundLage, i: H) {
    return this.bar.tyngd(h, i);
  }

  // ---------- Varje steg ----------
  steg(styr: readonly [Styrning, Styrning]) {
    const { hundar, typer } = this.v;
    for (const q of this.stigar) {
      q.kvar = Math.max(0, q.kvar - DT);
      for (const k of q.hattar) {
        const fore = k.y;
        k.steg(q.s.bar ? this.bar.belyst(k) : this.belyst(k));
        if (k.y <= fore || k.iVatten || k.h.mjuk) continue;
        // En svamp som reser sig lyfter den som står på den.
        hundar.forEach((h, i) => { if (Math.hypot(h.x - k.h.x, h.z - k.h.z) < k.h.r + typer[i].kropp.radie * 0.7 && h.y > fore - 0.4 && h.y < k.y + 0.02) this.lyft[i] = k.y; });
      }
    }
    hundar.forEach((h, i) => {
      if (h.bubbla > 0) this.ljuset.hittad(i as H);
      if (h.bubbla > 0 || !h.paMarken) return;
      const pa = this.iMossen.find((k) => Math.hypot(h.x - k.h.x, h.z - k.h.z) < k.h.r + 0.3 && Math.abs(h.y - k.y) < 0.2);
      if (pa || Math.abs(h.y) < 0.03) this.senast[i] = pa ?? null;
    });
    this.iBadden();
    this.somnar();
    this.lianens();
    for (const q of this.stammar) q.lyser = Math.max(0, q.lyser - DT);
    this.boj.rora(this.v);
    this.rot.rora(this.v);
    this.bok.rora(this.v);
    const forsta = this.par.findIndex((q) => !q.klar);
    this.par.forEach((q, n) => q.steg(this.v, n === forsta, this.bygg));
    this.ljuset.steg();
    this.natt.steg();
    this.irr.steg();
    this.lab.steg();
    this.trad.steg();
    if (this.vaketi > S.labyrint.sjunker && !this.lab.sjunkna) this.lab.sjunk();
    this.fall.steg();
    this.bar.steg();
    this.paraplyn();
    this.ugglan(styr);
    this.hyssen();
  }
  private somnar() {
    const h = this.v.hundar[this.kl];
    if (!this.palsen || (this.palsen === S.pals.antal && h.z > this.d.natt.fran)) return;
    this.palstid += DT;
    if (this.palstid < S.pals.slocknar) return;
    this.palstid = 0;
    this.bygg.hand('skog:somnar', h.x, h.y + 1.2, h.z, this.kl, --this.palsen);
  }
  private lianens() {
    const q = this.lian, fore = q.oppen;
    if (q.klar) return;
    q.steg();
    // Knuten fastnar i grenklykan. Sedan hänger porten kvar där uppe.
    if (fore < 1 && q.oppen >= 1) this.bygg.hand('skog:knut', q.l.port.x, 3, q.l.port.z);
  }
  private paraplyn() {
    const { x, z, r, topp } = this.d.paraply, q = this.paraply, nu = this.v.stegNr * DT;
    if (q.tryck >= S.paraply) {
      if (q.oppen < 1) q.oppen = Math.min(1, q.oppen + DT / 0.5);
      return this.paraplyForm.form.setEnabled(false);
    }
    this.v.hundar.forEach((h, i) => {
      if (!h.paMarken || h.bubbla || h.y < topp - 0.25 || Math.hypot(h.x - x, h.z - z) > r + 0.3) return;
      const { hopphojd } = this.v.typer[i], g = (8 * hopphojd) / (R.hopplangd / R.fart) ** 2;
      h.vy = Math.sqrt(2 * g * hopphojd * 1.5);
      h.paMarken = false;
      q.studs[i] = nu;
      const ihop = nu - q.studs[i ? 0 : 1] < 0.4;
      if (ihop) (q.tryck++), this.bygg.framsteg();
      this.bygg.hand(q.tryck >= S.paraply ? 'skog:slarupp' : ihop ? 'skog:studsar' : 'studs', h.x, h.y, h.z, i, q.tryck);
    });
  }
  private hyssen() {
    const { hundar } = this.v, k = this.igelkott, { fran, till } = this.d.igelkott;
    this.lov.rora(this.v);
    this.vall.steg();
    this.d.puffar.forEach(([x, z, r], n) => {
      this.puffar[n] += DT;
      if (this.puffar[n] < 2.2 || !hundar.some((h) => h.paMarken && fart(h) > 1.5 && Math.hypot(h.x - x, h.z - z) < r + 0.35)) return;
      this.puffar[n] = 0;
      this.bygg.hand('skog:puff', x, 0.5, z, undefined, n);
    });
    k.boll = Math.max(0, k.boll - DT);
    if (k.f !== k.mot) k.f = klam(k.mot, k.f - (DT * 2.4) / Math.hypot(till[0] - fran[0], till[1] - fran[1]), k.f + (DT * 2.4) / Math.hypot(till[0] - fran[0], till[1] - fran[1]));
    this.ackord += DT;
    this.toner.forEach((t, n) => (this.toner[n] = t + DT));
    hundar.forEach((h, i) => {
      const n = h.paMarken && h.y > 0.25 && h.y < 0.7 ? this.d.toner.findIndex((q) => Math.hypot(q.x - h.x, q.z - h.z) < q.r + 0.3) : -1, ny = n >= 0 && n !== this.tonNu[i];
      if (h.paMarken) this.tonNu[i] = n;
      else if (h.y > 0.9) this.tonNu[i] = -1;
      if (!ny) return;
      const van = this.tonNu[i ? 0 : 1], ihop = van >= 0 && van !== n && this.toner[van] < 0.35;
      this.toner[n] = 0;
      this.bygg.hand('skog:ton', this.d.toner[n].x, 0.5, this.d.toner[n].z, i, n);
      // Landar båda samtidigt på var sin svamp blir det ett ackord, och då dansar eldflugorna.
      if (ihop && this.ackord > 0.5) (this.ackord = 0), this.bygg.hand('skog:ackord', this.d.toner[n].x, 0.5, this.d.toner[n].z, i, n);
    });
  }
}

/** Kopplar in reglerna i banan. pussel säger vilka som är lösta när man börjar vid en skål. */
export const skogen = (d: Skog, pussel: Egna['pussel']): Egna => ({ pussel, skapa: (v, bygg) => new Skogen(d, v, bygg) });
/** Skogens läge just nu, för banan, bilden och testerna. */
export const iSkogen = (v: Varld) => v.egna as Skogen;
