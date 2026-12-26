import { INST } from '../../installningar';
import { klam, vand } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { solvektor, type Solen } from './solen';

const DT = INST.steg, N = INST.oken.visare, S = INST.oken.sol;
/** Vid porten står solen rakt fram, så att den syns mitt i portens ring. Vid oasen är det mitt på dagen. */
const PORTEN = solvektor(0.1, 0.82), MITT = solvektor(Math.PI - 0.5, 1.12);

export interface Solurplan {
  /** Det stora soluret: mitten, hur långt ut handtaget sitter, och vinklarna som visaren går mellan. Skuggorna pekar alltid åt samma håll som visaren. */
  visare: { x: number; z: number; r: number; fran: number; till: number };
  /** Den svala ön mitt i sanden. */
  o: [x: number, z: number, r: number];
  /** Soluret på ön, som lyssnar efter skall. */
  lyssnar: { x: number; z: number; r: number };
  /** Skuggorna tvärs över vägen, i ordning. Vid timme 0 pekar de åt vänster och vid 1 åt höger, och var och en ligger över vägen bara vid sin timme. */
  rad: { id: string; z: number; timme: 0 | 1 }[];
  /** Mitten av vägen, dess vänstra kant, där den börjar och där den slutar. */
  vag: { x: number; vanster: number; fran: number; till: number };
  /** Där den heta sanden vid ön börjar och där den tar slut. */
  fram: number;
  bortom: number;
}

/** Soluren flyttar solen: det första dras runt av den stora, och det andra slår en timme för varje skall. */
export class Soluren {
  /** Åt vilket håll visaren pekar, och hur fort den går. */
  vinkel: number;
  fart = 0;
  haller = false;
  /** Vem som bestämmer var solen står. */
  lage: 'visare' | 'timmar' | 'port' | 'dag' = 'visare';
  timme: 0 | 1 = 0;
  /** Sekunder sedan den senaste timmen slog. */
  slog = 99;
  /** Har den lilla kommit till ön? Gäller tills den är tillbaka där den började. */
  framme = false;
  /** Är båda förbi sanden? Den stora får gå tillbaka in i den sista skuggan utan att det börjar om. */
  forbi = false;
  /** Hur länge den stora har stått svalt och väntat på nästa skugga. */
  redo = 0;
  private slappt = 9;
  private iMal = 0;
  private utan = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Solurplan, private sol: Solen) {
    this.vinkel = d.visare.fran;
    // Den som börjar längre fram har redan solen högt på himlen.
    if (v.skal) this.lage = 'dag';
    sol.flytta(v.skal ? MITT : solvektor(this.vinkel, S.hojd));
  }
  /** Var handtaget är, räknat så här långt utanför det. */
  spets(ut = 0): [x: number, z: number] {
    const { x, z, r } = this.d.visare;
    return [x + Math.sin(this.vinkel) * (r + ut), z + Math.cos(this.vinkel) * (r + ut)];
  }
  /** Så långt har visaren kommit, från 0 till 1. */
  get del() {
    const { fran, till } = this.d.visare;
    return (fran - this.vinkel) / (fran - till);
  }
  /** Åt vilket håll man drar för att visaren ska gå framåt. */
  get framat(): [number, number] {
    return [-Math.cos(this.vinkel), Math.sin(this.vinkel)];
  }
  /** Den stora håller visaren med svansen och går runt med den. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (this.v.typer[i].formaga !== 'klibb') return false;
    const [x, z] = this.spets(0.4), nara = Math.hypot(h.x - x, h.z - z) < (this.haller ? 1.6 : 1.45);
    if (!s.hallerFormaga || !nara || h.ombord || h.bubbla || h.y > 0.5 || (!this.haller && !h.paMarken)) {
      this.haller = false;
      return false;
    }
    this.bygg.knapp(i, s);
    if (!this.haller) this.bygg.hand('oken:tar', x, 0.8, z, i);
    this.haller = true;
    this.slappt = 0;
    const [ex, ez] = this.framat, drag = Math.hypot(s.x, s.z) > 0.2 ? klam((s.x * ex + s.z * ez) * 1.6, -1, 1) : 0, { fran, till } = this.d.visare;
    this.fart += (drag * N.fart - this.fart) * Math.min(1, N.trog * DT);
    const fore = this.vinkel;
    this.vinkel = klam(this.vinkel - this.fart * DT, till, fran);
    if (this.vinkel === fore) this.fart = 0;
    if (fore > till && this.vinkel === till) this.bygg.hand('oken:klick', x, 0.8, z, i);
    const [nx, nz] = this.spets(0.4), k = Math.min(1, 12 * DT), hx = h.x + (nx - h.x) * k, hz = h.z + (nz - h.z) * k;
    Object.assign(h, { vx: (hx - h.x) / DT, vy: 0, vz: (hz - h.z) / DT, x: hx, z: hz, paMarken: true, fast: 'visaren' });
    // Den drar visaren efter sig, så nosen pekar dit den går.
    const at = Math.abs(this.fart) > 0.04 ? Math.sign(this.fart) : 1;
    vand(h, Math.atan2(ex * at + Math.sin(this.vinkel) * 0.5, ez * at + Math.cos(this.vinkel) * 0.5), 8);
    if (this.lage !== 'visare') this.lage = 'visare';
    return true;
  }
  /** Ett skall bredvid soluret som lyssnar slår en timme: solen går över till andra sidan av himlen, och alla skuggor med den. */
  skall(h: HundLage, i: 0 | 1) {
    const q = this.d.lyssnar;
    if (Math.hypot(h.x - q.x, h.z - q.z) > q.r) return;
    this.timme = this.lage === 'timmar' ? ((1 - this.timme) as 0 | 1) : 0;
    this.lage = 'timmar';
    this.slog = 0;
    this.sol.byter();
    this.sol.flytta(solvektor(this.timme ? Math.PI / 2 : -Math.PI / 2, S.hojd), S.timme);
    this.bygg.hand('oken:timme', q.x, 0.7, q.z, i, this.timme);
    this.bygg.framsteg();
  }
  steg() {
    const { fran } = this.d.visare;
    this.slog += DT;
    this.slappt += DT;
    // Släpper den stora glider visaren sakta hem igen, och solen med den.
    if (this.slappt > N.vantar && this.vinkel < fran) {
      this.fart += (-N.hem - this.fart) * Math.min(1, 4 * DT);
      this.vinkel = Math.min(fran, this.vinkel - this.fart * DT);
      if (this.vinkel === fran) (this.fart = 0), this.bygg.hand('oken:hemma', ...this.punkt());
    }
    const liten = this.v.hundar[this.v.med('skall')];
    if (this.pa(liten) || liten.z < this.d.bortom) this.framme = true;
    // Hamnar den på vännens sida av dammen måste den över den heta sanden igen, och då behövs visaren.
    else if (liten.z > this.d.fram || (!this.forbi && liten.paMarken && liten.x > this.d.vag.vanster - 0.2 && liten.z > this.d.vag.till)) this.framme = false;
    const storz = this.v.hundar[this.v.med('klibb')].z;
    if (liten.z < this.d.bortom && storz < this.d.vag.till) this.forbi = true;
    else if (storz > this.d.rad.at(-1)!.z + 2) this.forbi = false;
    const hundar = this.v.hundar, stor = hundar[this.v.med('klibb')], nasta = this.d.rad[this.nr(stor) + 1];
    // Det räcker att den stora är sval och har släppt visaren, var den än står. Ligger nästa skugga redan rätt behövs inget mer skall.
    const vantar = !!nasta && !this.forbi && stor.z > this.d.vag.till && !this.haller && !stor.bubbla && stor.paMarken && !!this.sol.svalt(stor.x, stor.z) && (this.lage !== 'timmar' || this.timme !== nasta.timme);
    this.redo = vantar ? this.redo + DT : 0;
    if (this.lage !== 'dag' && hundar.every((h) => h.z < INST.oken.sol.dag)) (this.lage = 'dag'), this.sol.flytta(MITT, 0.5);
    else if (this.lage !== 'port' && this.lage !== 'dag' && hundar.every((h) => h.z < this.d.vag.till - 2.5)) (this.lage = 'port'), this.sol.flytta(PORTEN, S.lugnt);
    this.sol.hemat = this.lage === 'visare' && !this.haller && this.vinkel < fran;
    if (this.lage !== 'visare') return;
    const mal = solvektor(this.vinkel, S.hojd), langt = Math.acos(klam(mal[0] * this.sol.dir[0] + mal[1] * this.sol.dir[1] + mal[2] * this.sol.dir[2], -1, 1));
    this.sol.flytta(mal, langt > 0.06 ? 3 : 0);
  }
  /** Där handtaget är just nu, i brösthöjd. */
  private punkt(): [number, number, number] {
    const [x, z] = this.spets();
    return [x, 0.8, z];
  }
  grepp() {
    const [x, z] = this.spets();
    return [{ id: 'visaren', x, z, r: -4.6 }];
  }
  /** Står hunden på den svala ön? */
  pa(h: { x: number; z: number }) {
    const [x, z, r] = this.d.o;
    return Math.hypot(h.x - x, h.z - z) < r;
  }
  /** Bara den stora orkar dra visaren. Är hon på ön, eller förbi den medan den lilla är kvar, kommer ingen av dem vidare. Då är det här hon behövs. */
  behovs(i: 0 | 1, p: { x: number; z: number }): [number, number, number] | null {
    if (this.forbi || this.v.typer[i].formaga !== 'klibb') return null;
    const { x, z, r } = this.d.visare, liten = this.v.hundar[this.v.med('skall')];
    return this.pa(p) || (p === this.v.hundar[i] && p.z < this.d.bortom && p.z > this.d.vag.till - 12 && liten.z > this.d.fram) ? [x + r + 0.6, 0, z + r + 1] : null;
  }
  /** Numret på den skugga i raden som hunden står vid eller har kommit förbi: -1 före den första. */
  nr(h: { z: number }) {
    return this.d.rad.filter((q) => h.z < q.z + 1.1).length - 1;
  }

  /** Datorns stora hund drar när den lilla är med i skuggan, och väntar när den har halkat ur. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (!this.haller || this.v.typer[i].formaga !== 'klibb') return null;
    const van = this.v.hundar[i ? 0 : 1], med = this.sol.svalt(van.x, van.z), over = this.pa(van);
    this.iMal = over ? this.iMal + DT : 0;
    // Blev den lilla kvar går den tillbaka med visaren och hämtar henne.
    this.utan = med === 'obelisk' || over ? 0 : this.utan + DT;
    if (this.iMal > 0.4 || van.z < this.d.bortom) return s;
    const [x, z] = this.framat, kor = this.vinkel > this.d.visare.till && (med === 'obelisk' || over) ? 1 : this.utan > 1.6 && this.vinkel < this.d.visare.fran ? -1 : 0;
    return { ...s, x: x * kor, z: z * kor, hallerFormaga: true };
  }
}
