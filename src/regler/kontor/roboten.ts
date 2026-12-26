import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, PI, vrid, type Del, type I, type Lada, type P2, type P3, type Rum, type Glid } from './grund';
import type { Finalen } from './trappan';

const T = INST.kontor.robot;
/** Den stora städroboten. Den är låg nog att hoppa upp på för båda. */
export const ROBOT = { r: 1.5, topp: 0.95 } as const;
/** Väggarna tvärs över korridoren, med en öppning i var och en: jalusin, dörren bakom lådan och svängdörrarna som bara roboten orkar igenom. */
export const VAGGAR = [{ z: -431.5, x: 0, b: 6 }, { z: -444, x: -6.3, b: 4.6 }, { z: -461, x: 0, b: 6 }] as const;
/** Krukorna är så höga att bara den stora når jorden. Den tredje har vält, så där blir båda smutsiga. */
export const KRUKOR = [{ x: 8.2, z: -428.2 }, { x: 8.6, z: -433.1 }] as const, KRUKA = { r: 1.15, topp: 1.35 } as const, JORDEN = { x: -7.4, z: -449.4, r: 1.7, kruka: [-10.6, -448.7] as P2 } as const;
/** Vågen i golvet. Den stora och den lilla väger tre lampor ihop. Det behövs fyra, och det som väger får inte röra sig. */
export const VAGEN = { x: 0, z: -426.5, r: 1.35, mitt: 0.95 } as const;
/** Gången med de två grindarna, från höger till vänster. Trampan bredvid varje grind är till för den lilla. Till höger är det alltid fritt fram: grindarna svänger ut. */
export const GANGEN = { z: -441.4, halv: 1.8, fran: 9.6, till: -5.9, grindar: [9.6, 1.6], grind: 2.2, trampor: [[8, -438.5], [3.2, -438.5]] as P2[] } as const;
/** Kassaskåpet på sin skena. Ingen av hundarna rår på det. */
export const SKAPET = { x: -4.2, b: 2.2, d: 3, topp: 1.15, till: -11.2 } as const;
/** Var roboten vilar i varje rum: i laddaren, innanför jalusin, bland jorden och till sist i laddaren vid trappan. */
export const HEMMA: readonly P2[] = [[11.7, -423.3], [3.2, -435.2], [3.4, -449.5], [-11.3, -463.6]];
/** Laddarna står mot väggen. */
export const LADDARE = [{ x: 13.55, z: -423.3 }, { x: -13.5, z: -463.6 }] as const;
/** Sista biten åker de, genom svängdörrarna och fram till skålen. */
const FARDEN: P2[] = [[4.6, -454.2], [1.4, -457.3], [0, -461], [0, -464.6]];
const ARENA = { x: 1.2, z: -452.6, r: 5.4 } as const;
/** Var hundarna sitter när de åker, räknat från robotens mitt med nosen framåt. */
const SITTER: { liten: P2; stor: P2 } = { liten: [-0.62, 0.35], stor: [0.5, -0.1] };

export interface Spar { x: number; z: number; vinkel: number; i: I; nr: number }
export type Robotlage = 'sover' | 'foljer' | 'letar' | 'lyssnar' | 'hem' | 'tvattar' | 'knuffar' | 'yr' | 'aker' | 'klar';
type Ruta = [x0: number, x1: number, z0: number, z1: number];
/** Rutorna där robotens mitt får vara. Gången är så smal att den bara kan köra rakt fram. */
const UT = ROBOT.r + 0.1, H = 14;
const RUM: Ruta[] = [
  [-H + UT, 11.8, VAGGAR[0].z + 0.25 + UT, -421.6], [-H + UT, H - UT, -436.6, VAGGAR[0].z - 0.25 - UT],
  [GANGEN.fran + UT, H - UT, GANGEN.z - 0.15, VAGGAR[0].z - 0.25 - UT], [-H + UT, H - UT, GANGEN.z - 0.15, GANGEN.z + 0.15], [-H + UT, GANGEN.till - UT, GANGEN.z - 0.6, VAGGAR[0].z - 0.25 - UT],
  [-H + UT, H - UT, VAGGAR[2].z + 0.25 + UT, VAGGAR[1].z - 0.25 - UT], [-11.4, H - UT, -466.4, VAGGAR[2].z - 0.25 - UT],
];
/** Öppningarna mellan rummen, en per vägg. */
const GENOM: Ruta[] = VAGGAR.map((q) => [q.x - q.b / 2 + UT, q.x + q.b / 2 - UT, q.z - 2.4, q.z + (q === VAGGAR[1] ? 2.8 : 2.4)]);
/** Det runda som står på golvet, och som den måste runt. */
const STAR: [x: number, z: number, r: number][] = [...KRUKOR.map((q): [number, number, number] => [q.x, q.z, KRUKA.r]), [...JORDEN.kruka, 1.5]];
/** Platser den kan gå via. Från varje ställe den kan stå på når den minst en, även bakom krukorna, annars blir den stående där. */
const NODER: P2[] = [[11.7, -429.5], [11.7, -425], [7.4, -424.4], [4.4, -426.4], [0, -429], [0, -434], [8.6, -436.3], [H - UT - 0.1, -435.4], [H - UT - 0.1, GANGEN.z], [-9, -435.4], [VAGGAR[1].x, GANGEN.z], [VAGGAR[1].x, -446.4], [3, -447], [-1, -452.5]];

/**
 * Städroboten hatar smuts. Den är inte farlig, bara envis: den följer varje smutsig tass, och når den hunden får den en tvätt.
 * Den stora gräver sig smutsig och leder den dit den behövs. Den lilla får den att stanna och lyssna, eller öppnar grindarna i rätt ögonblick.
 */
export class Stadroboten implements Del {
  x: number;
  z: number;
  vinkel = -PI / 2;
  fart = 0;
  lage: Robotlage = 'sover';
  /** Sekunder i läget den är i nu. */
  tid = 0;
  /** Hur smutsiga tassarna är, från 0 till 1, och spåren på golvet, det äldsta först. */
  readonly smuts: [number, number] = [0, 0];
  readonly spar: Spar[] = [];
  /** Så länge sedan var och en blev tvättad, i sekunder. */
  readonly tvattad: [number, number] = [99, 99];
  /** Vem den tvättar, eller vem den jagar när båda är smutsiga. −1 är ingen. */
  vem: -1 | I = -1;
  /** Hur många lampor vågen lyser med, och hur öppna dörrarna och grindarna är, från 0 till 1. */
  vikt = 0;
  readonly dorr: [number, number, number] = [0, 0, 0];
  readonly oppna: [boolean, boolean, boolean];
  readonly grind: [number, number] = [0, 0];
  /** Vem som svänger ut en grind på vägen tillbaka, från 0 till 1. */
  readonly sving: [number, number] = [0, 0];
  /** Ligger en grind på robotens rygg? */
  readonly klamd: [boolean, boolean] = [false, false];
  readonly trampad: [boolean, boolean] = [false, false];
  skap: number = SKAPET.x;
  /** Stjärnorna runt huvudet när den blir yr, sekunder sedan den bytte hund, och hur länge till den snurrar. */
  stjarnor = 0;
  sedanByte = 99;
  snurrar = 0;
  readonly pa: [boolean, boolean] = [false, false];
  /** Varje tvätt i samma rum gör den lite lugnare efter den andra. */
  private missar = 0;
  /** Så många gånger den har gett upp i samma rum, och om någon har grävt sig smutsig sedan dess. */
  private bommar = 0;
  private forsokt = false;
  /** Så många gånger de har tappat fart när den ska bli yr. För varje gång minns den bytena längre, och är yr längre. */
  private tappat = 0;
  private get talamod() { return 1 + Math.min(5, this.tappat) * T.varje[3]; }
  /** Så många gånger har skallet kommit när den just har åkt av vågen. */
  private sena = 0;
  private stilla = 0;
  private stopp = 0;
  /** Var den var när den senast kom någon vart, och hur länge sedan det var. */
  private ankare: P2 = [0, 0];
  private trampat = 0;
  /** Så länge till struntar den i hundar som den inte kommer åt. Nya avtryck följer den ändå. */
  private struntar = 0;
  private slurp = 0;
  private rakt = 0;
  private forra: [P2 | null, P2 | null] = [null, null];
  private nr = 0;
  private gravt: [number, number] = [99, 99];
  private klamt: [number, number] = [0, 0];
  private banan: P3[] = [];
  private kort = 0;
  /** Hur långt datorns hund har kommit på sin runda, och i vilket rum. */
  private led = 0;
  private ledRum = 0;
  private kropp;
  private jalusi;
  private grindar;
  private skapkropp;
  constructor(private r: Rum, private final: Finalen) {
    const { bygg } = r;
    this.oppna = [bygg.lost('vagen'), bygg.lost('slussen'), bygg.lost('yrsel')];
    this.oppna.forEach((q, n) => (this.dorr[n] = +q));
    if (this.oppna[1]) this.skap = SKAPET.till;
    [this.x, this.z] = HEMMA[this.rum];
    if (this.oppna[2]) (this.lage = 'klar'), (this.vinkel = PI / 2);
    // Lite jord har redan runnit ut framför den första krukan. Den städar roboten upp när den vaknar, och då syns vad den gillar.
    else if (this.rum === 0) for (const [x, z] of [[9.4, -423.6], [8.3, -424.3], [7.2, -423.7], [6.1, -424.1]]) this.spar.push({ x, z, vinkel: -PI / 2 + Math.sin(x * 3) * 0.4, i: r.stor, nr: this.nr++ });
    const { topp } = KRUKA;
    for (const q of KRUKOR) bygg.rund(q.x, topp, q.z, KRUKA.r, topp, true);
    this.kropp = bygg.rund(this.x, ROBOT.topp, this.z, ROBOT.r, ROBOT.topp, true);
    this.jalusi = VAGGAR.map((q) => bygg.block({ x: q.x, topp: 5, z: q.z, b: q.b, h: 5, d: 0.4, typ: 'osynlig' }));
    this.grindar = GANGEN.grindar.map((x) => bygg.block({ x, topp: GANGEN.grind, z: GANGEN.z, b: 0.3, h: GANGEN.grind, d: GANGEN.halv * 2 + 0.2, typ: 'osynlig' }));
    this.skapkropp = bygg.block({ x: this.skap, topp: SKAPET.topp, z: GANGEN.z, b: SKAPET.b, h: SKAPET.topp, d: SKAPET.d, typ: 'hylla' });
    this.kroppar();
  }
  /** Rummet de är i: vid vågen, vid grindarna, i dammet eller förbi alltihop. */
  get rum(): 0 | 1 | 2 | 3 { return this.oppna[2] ? 3 : this.oppna[1] ? 2 : this.oppna[0] ? 1 : 0; }
  get iGangen() { return this.z < GANGEN.z + 0.7 && this.x < GANGEN.fran + UT && this.x > GANGEN.till - UT; }
  private get lugn() { return this.missar >= 2 ? T.lugnare : 1; }
  /** Hjälpen som växer för varje miss i samma rum. */
  private hjalpt(n: 0 | 1 | 2) { return 1 + Math.min(5, this.missar + this.bommar) * T.varje[n]; }
  private bom() { this.bommar += +this.forsokt, (this.forsokt = false); }
  private kroppar() {
    this.kropp.form.setTranslation({ x: this.x, y: ROBOT.topp / 2, z: this.z });
    this.jalusi.forEach((q, n) => q.form.setEnabled(!this.oppna[n]));
    this.skapkropp.form.setTranslation({ x: this.skap, y: SKAPET.topp / 2, z: GANGEN.z });
    const { hundar, typer } = this.r.v;
    this.grindar.forEach((q, n) => {
      const g = GANGEN.grindar[n];
      // Den som står mitt i grinden stängs aldrig inne i den, och den som är på väg ut puttar upp den. När banan byggs finns det inga hundar än.
      q.form.setEnabled(this.grind[n] < 0.6 && !this.klamd[n] && !hundar?.some((h, i) => Math.abs(h.z - GANGEN.z) < GANGEN.halv + 0.3 && (Math.abs(h.x - g) < typer[i].kropp.radie + 0.2 || (this.sving[n] > 0.1 && h.x < g && h.x > g - 1.3))));
    });
  }
  glider(): Glid[] { return [[this, ['x', 'z', 'vinkel', 'skap']], [this.dorr, ['0', '1', '2']], [this.grind, ['0', '1']], [this.sving, ['0', '1']]]; }
  /** Ett steg i ett rum som är klart räcker inte för att komma vidare i nästa. */
  losta() { return ['vagen', 'slussen', 'yrsel'].filter((_, n) => this.oppna[n]); }
  runt(): [number, number, number][] { return [...KRUKOR.map((q): [number, number, number] => [q.x, q.z, KRUKA.r])]; }
  hinder(): Lada[] {
    const s = ROBOT.r * 1.8;
    return [
      ...(this.lage === 'yr' || this.lage === 'aker' ? [] : [{ x: this.x, z: this.z, b: s, d: s }]),
      ...VAGGAR.filter((_, n) => !this.oppna[n]).map((q) => ({ x: q.x, z: q.z, b: q.b, d: 0.4 })),
      ...GANGEN.grindar.filter((_, n) => this.grind[n] < 0.6).map((x) => ({ x, z: GANGEN.z, b: 0.3, d: GANGEN.halv * 2 + 0.2 })),
      { x: this.skap, z: GANGEN.z, b: SKAPET.b, d: SKAPET.d },
    ];
  }

  // ---------- Knappen ----------
  /** Jorden når den stora i alla krukor. Den lilla når den först när krukan har vält. */
  private jord(h: HundLage, i: I): P2 | null {
    if (this.smuts[i] > 0.75 || this.oppna[2] || !this.final.ylat) return null;
    const r = this.r.v.typer[i].kropp.radie;
    if (this.oppna[1] && h.z < VAGGAR[1].z) return avst(h, JORDEN.x, JORDEN.z) < JORDEN.r + r + 0.35 ? [JORDEN.x, JORDEN.z] : null;
    const q = i === this.r.stor ? KRUKOR.find((k) => avst(h, k.x, k.z) < KRUKA.r + r + 0.65) : null;
    return q ? [q.x, q.z] : null;
  }
  handling(h: HundLage, i: I) { return this.gravt[i] > T.graver && this.jord(h, i) ? { typ: 'egen' as const, id: 'jorden' } : null; }
  gor(h: HundLage, i: I, id: string) {
    const q = id === 'jorden' && this.jord(h, i);
    if (!q) return;
    this.gravt[i] = 0;
    h.antalGrav++;
    if (avst(h, ...q) > 0.3) h.vinkel = Math.atan2(q[0] - h.x, q[1] - h.z);
    this.r.bygg.hand('kontor:jorden', h.x + Math.sin(h.vinkel) * 0.7, h.y + (this.oppna[1] ? 0.3 : 1), h.z + Math.cos(h.vinkel) * 0.7, i);
  }
  /** Ett skall får den att stanna och lyssna. Genom glaset hör den ingenting. */
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || avst(h, this.x, this.z) > INST.forma.radie) return;
    const { bygg } = this.r;
    if (this.iGangen && h.z > GANGEN.z + GANGEN.halv) return bygg.hand('kontor:glaset', h.x, 1, GANGEN.z + GANGEN.halv, i);
    if (this.lage !== 'foljer' && this.lage !== 'letar' && this.lage !== 'hem') return;
    this.byt('lyssnar');
    const bort = avst(this, VAGEN.x, VAGEN.z);
    if (this.rum === 0 && bort > VAGEN.mitt && bort < 3.5) this.sena++;
    this.rakt = Math.atan2(h.x - this.x, h.z - this.z);
    bygg.hand('kontor:lyssnar', this.x, ROBOT.topp + 0.6, this.z, i);
  }
  private byt(till: Robotlage) { (this.lage = till), (this.tid = 0); }

  // ---------- Varje steg ----------
  steg() {
    if (!this.final.ylat || !this.r.v.hundar.some((h) => h.z < -410)) return;
    const x0 = this.x, z0 = this.z;
    this.tid += DT;
    this.sedanByte += DT;
    this.struntar -= DT;
    for (const i of HUND) this.tvattad[i] += DT;
    this.tassarna();
    if (this.lage === 'sover') { if (this.final.sedanYl > T.vaknar && this.smutsig()) this.vaknar(); }
    else if (this.lage === 'foljer') this.foljer();
    else if (this.lage === 'knuffar') this.knuffar();
    else if (this.lage === 'lyssnar') { this.fart = 0; this.backar(); this.vinkel += vrid(this.vinkel, this.rakt) * Math.min(1, DT * 9); if (this.tid > T.lyssnar) this.byt('foljer'); }
    else if (this.lage === 'letar') { this.fart = 0; if (this.smutsig()) this.byt('foljer'); else if (this.tid > T.letar) this.bom(), this.byt('hem'); }
    else if (this.lage === 'hem') this.hem();
    else if (this.lage === 'tvattar') this.tvattar();
    else if (this.lage === 'yr') this.yr();
    else if (this.lage === 'aker') this.aker();
    else if (avst(this, ...HEMMA[3]) > 0.1) this.kor(...HEMMA[3], T.hem);
    else (this.fart = 0), (this.vinkel += vrid(this.vinkel, PI / 2) * Math.min(1, DT * 3));
    this.vagen();
    this.grindarna();
    if (this.lage !== 'aker') this.puttar(this.x - x0, this.z - z0);
    this.kroppar();
    if (this.oppna[1] && this.dorr[1] < 1) this.dorr[1] = Math.min(1, this.dorr[1] + DT / T.jalusi);
    if (this.oppna[2] && this.dorr[2] < 1) this.dorr[2] = Math.min(1, this.dorr[2] + DT / 0.5);
  }
  private vaknar() {
    this.byt('foljer');
    this.r.bygg.hand('kontor:robotvaken', this.x, ROBOT.topp, this.z);
  }
  /** Finns det något att städa? */
  private smutsig() { return this.rum < 2 ? this.spar.length > 0 || HUND.some((i) => this.ser(i)) : HUND.some((i) => this.smuts[i] > 0); }
  /** Den ser också den som står uppe på skåpet eller en kruka, men inte den som åker på dess egen rygg eller är bakom en stängd grind. Den den redan följer tappar den inte så lätt, för vägen dit kan gå åt andra hållet först. */
  private ser(i: I) {
    const h = this.r.v.hundar[i];
    if (this.struntar > 0 || this.smuts[i] <= 0 || this.pa[i] || h.ombord || avst(h, this.x, this.z) > (this.lage === 'foljer' ? T.minns : T.sikt)) return false;
    return !(this.rum === 1 && this.r.v.hundar[i].z < GANGEN.z + GANGEN.halv && GANGEN.grindar.some((g, n) => h.x < g && this.x > g && this.grind[n] < 0.6));
  }

  /** Jorden på tassarna räcker en bit. Vartannat spår är en vänstertass. */
  private tassarna() {
    const { v } = this.r;
    for (const i of HUND) {
      const h = v.hundar[i], forr = this.gravt[i];
      this.gravt[i] += DT;
      if (forr <= T.graver && this.gravt[i] > T.graver) {
        this.smuts[i] = 1;
        this.forsokt = true;
        this.forra[i] = null;
        this.led = 0;
        this.r.bygg.hand('kontor:smutsig', h.x, h.y + 0.3, h.z, i);
        this.r.bygg.framsteg();
      }
      if (this.smuts[i] <= 0 || h.ombord || !h.paMarken || h.y > 0.3) continue;
      const f = this.forra[i], d = f ? Math.hypot(h.x - f[0], h.z - f[1]) : 99;
      if (d < T.steg) continue;
      // Den lösa jorden i det sista rummet sitter i längre.
      if (f) this.smuts[i] = Math.max(0, this.smuts[i] - d / (T.racker * (this.rum === 2 ? 1.9 : this.hjalpt(2))));
      this.forra[i] = [h.x, h.z];
      this.spar.push({ x: h.x, z: h.z, vinkel: Math.hypot(h.vx, h.vz) > 0.5 ? Math.atan2(h.vx, h.vz) : h.vinkel, i, nr: this.nr++ });
      if (this.spar.length > T.flest) this.spar.shift();
      if (this.smuts[i] <= 0) this.r.bygg.hand('kontor:ren', h.x, 0.2, h.z, i, 0);
    }
  }
  /** Suger upp allt under sig. Går spåret i en slinga tar den genvägen. */
  private suger() {
    let n = -1;
    this.spar.forEach((q, k) => { if (avst(this, q.x, q.z) < T.under) n = k; });
    if (n < 0) return;
    const i = this.spar[n].i;
    for (let k = n; k >= 0; k--) if (this.spar[k].i === i) this.spar.splice(k, 1);
    this.stopp = 0;
    if ((this.slurp -= 1) <= 0) (this.slurp = 2), this.r.bygg.hand('kontor:slurp', this.x, 0.2, this.z, undefined, this.nr % 5);
  }

  /** Skällde den lilla lite för sent backar den tillbaka upp på vågen för att höra bättre, längre och längre för varje gång det har hänt. */
  private backar() {
    const d = avst(this, VAGEN.x, VAGEN.z);
    if (this.rum || d < 0.25 || d > VAGEN.mitt + T.backar[0] * Math.max(0, this.sena - 1)) return;
    const f = Math.min(1, (T.backar[1] * DT) / d), x = this.x + (VAGEN.x - this.x) * f, z = this.z + (VAGEN.z - this.z) * f;
    if (d > VAGEN.mitt) this.tid = Math.min(this.tid, 0.3);
    if (this.sena > 1 && this.far(x, z)) (this.x = x), (this.z = z);
  }

  // ---------- Köra ----------
  /** Får robotens mitt vara här? Skåpet räknas inte, det kan flytta sig. */
  private golvet(x: number, z: number) {
    const inne = ([a, b, c, d]: Ruta) => x >= a && x <= b && z >= c && z <= d;
    if (!RUM.some(inne) && !GENOM.some((q, n) => this.oppna[n] && inne(q))) return false;
    return STAR.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + UT - 0.03);
  }
  private far(x: number, z: number) {
    // Skåpet är i vägen för allt utom det som knuffar det rakt framifrån.
    if (this.lage !== 'knuffar' && Math.abs(z - GANGEN.z) < SKAPET.d / 2 + ROBOT.r && Math.abs(x - this.skap) < SKAPET.b / 2 + ROBOT.r - 0.02) return false;
    return this.golvet(x, z);
  }
  /** Ett steg mot en plats. Falskt när något är i vägen. */
  private kor(mx: number, mz: number, fart: number): boolean {
    const dx = mx - this.x, dz = mz - this.z, d = Math.hypot(dx, dz);
    if (d < 0.02) return true;
    const v = vrid(this.vinkel, Math.atan2(dx, dz));
    this.vinkel += klam(v * 9, -T.vander, T.vander) * DT;
    this.fart += (fart * Math.max(0.25, Math.cos(v)) - this.fart) * Math.min(1, DT * 7);
    // Tar den i något glider den runt det.
    const s = Math.min(d, this.fart * DT), [nx, nz] = this.intill(this.x + (dx / d) * s, this.z + (dz / d) * s);
    if (!this.far(nx, nz)) return (this.fart *= 0.8), false;
    this.x = this.forGrindar(nx);
    this.z = nz;
    return d - Math.hypot(mx - this.x, mz - this.z) > s * 0.1;
  }
  /** In i gången stoppar en stängd grind, och en som har fallit ner på ryggen håller fast den. Ut igen är det fritt. */
  private forGrindar(nx: number): number {
    if (nx >= this.x || this.z > GANGEN.z + 1) return nx;
    for (const [n, g] of GANGEN.grindar.entries()) {
      if (this.klamd[n]) return this.x;
      if (this.grind[n] > 0.85 || this.x - ROBOT.r < g || nx - ROBOT.r >= g + 0.12) continue;
      if (this.stopp < 0.02) this.r.bygg.hand('kontor:stoppad', g, 1, GANGEN.z);
      return Math.min(this.x, g + 0.12 + ROBOT.r);
    }
    return nx;
  }
  /** Är den som smutsar ner långt före blir den ivrig och kör fortare. */
  private get tempo() {
    const langt = Math.min(...HUND.map((i) => (this.smuts[i] > 0 ? avst(this.r.v.hundar[i], this.x, this.z) : 99)));
    return T.fart[Math.min(2, this.rum)] * (this.iGangen ? T.gangen : this.rum < 2 ? 1 + T.ivrig * klam((langt - 3.2) / 3, 0, 1) : 1) * this.lugn;
  }

  /** Efter spåret, ett avtryck i taget, och fram till den som gör dem. Är båda smutsiga i det sista rummet tar den den närmaste. */
  private foljer() {
    const { v } = this.r;
    if (this.rum >= 2 && this.z < VAGGAR[1].z - 2.1) return this.jagar();
    this.vem = -1;
    this.suger();
    while (this.spar.length && !this.nas(this.spar[0])) this.spar.shift();
    const sedd = HUND.find((i) => this.ser(i)), q = this.spar[0] ?? (sedd !== undefined ? v.hundar[sedd] : null);
    if (!q) return this.byt('letar');
    const till = this.nas(q) ?? this.intill(q.x, q.z);
    // I gången är det bara rakt fram, även med ett skåp i vägen. Annars går den runt.
    const fram = this.rum === 1 && this.iGangen && till[0] < this.x && Math.abs(till[1] - GANGEN.z) < 1, steget: P2 | null = fram ? [till[0], GANGEN.z] : this.raktTill(...till) ? till : this.via(...till);
    if (avst(this, ...this.ankare) > 0.3) (this.ankare = [this.x, this.z]), (this.trampat = 0);
    if (!steget || !this.kor(...steget, this.tempo) || (this.trampat += DT) > T.vankar) {
      // Vid en stängd grind väntar den och trycker på. Annars ger den upp det avtrycket.
      const grinden = this.iGangen && GANGEN.grindar.some((g, n) => this.klamd[n] || (this.grind[n] < 0.85 && Math.abs(this.x - ROBOT.r - g - 0.12) < 0.05));
      if ((this.stopp += DT) > (grinden ? T.trycker * this.hjalpt(1) : 0.7)) { this.stopp = 0; if (grinden) this.bom(); if (!grinden && !this.spar.length) this.struntar = T.struntar; if (grinden || !this.spar.length) return (this.spar.length = this.trampat = 0), this.byt('letar'); this.spar.shift(), (this.trampat = 0); }
    } else this.stopp = 0;
    if (!this.tarISkapet()) this.kanTvatta();
  }
  /** Tar den i skåpet ger den sig inte förrän det står på plats, även om hunden den följde just har blivit ren. */
  private tarISkapet() {
    if (this.rum !== 1 || !this.iGangen || this.x - ROBOT.r > SKAPET.x + SKAPET.b / 2 + 0.12) return false;
    this.byt('knuffar');
    this.r.bygg.hand('kontor:tungt', this.skap + 1.1, 0.8, GANGEN.z);
    return true;
  }
  /** Dit den ska köra för att suga upp ett avtryck, eller null om den inte når det. Mellan en kruka och väggen får den inte plats, och där ska den inte bli stående. */
  private nas({ x, z }: { x: number; z: number }): P2 | null {
    if ((z > VAGGAR[0].z ? 0 : z > VAGGAR[1].z ? 1 : z > VAGGAR[2].z ? 2 : 3) > this.rum) return null;
    const p = this.intill(x, z);
    return Math.hypot(x - p[0], z - p[1]) < T.under - 0.1 && this.golvet(...p) ? p : null;
  }
  /** Den närmaste platsen där robotens mitt får vara: innanför väggarna och utanför krukorna. */
  private intill(x: number, z: number): P2 {
    let p: P2 = [x, z], langt = Infinity;
    for (const [n, [a, b, c, d]] of [...RUM, ...GENOM].entries()) {
      if (n >= RUM.length && !this.oppna[n - RUM.length]) continue;
      const q: P2 = [klam(x, a, b), klam(z, c, d)], l = Math.hypot(x - q[0], z - q[1]);
      if (l < langt) (p = q), (langt = l);
    }
    for (const [kx, kz, r] of STAR) {
      const dx = p[0] - kx, dz = p[1] - kz, d = Math.hypot(dx, dz) || 1;
      if (d < r + UT) p = [kx + (dx / d) * (r + UT), kz + (dz / d) * (r + UT)];
    }
    return p;
  }
  /** Den som just har grävt hinner springa undan. Har den tvättat dem många gånger i samma rum nöjer den sig med att köra efter, så att de alltid kommer vidare. */
  private kanTvatta() {
    if (this.missar >= T.snall) return;
    const { v, bagar } = this.r, nad = T.graver + T.nad[+(this.missar >= 2)];
    for (const i of HUND) {
      const h = v.hundar[i];
      if (this.smuts[i] > 0 && this.gravt[i] > nad && h.y < 0.6 && !h.ombord && !bagar.pa[i] && avst(h, this.x, this.z) < ROBOT.r + v.typer[i].kropp.radie + 0.14) return this.tvatta(i);
    }
  }
  /** Rakt fram utan något i vägen? */
  private raktTill(x: number, z: number, fx = this.x, fz = this.z) {
    const l = Math.hypot(x - fx, z - fz), n = Math.ceil(l / 0.35);
    for (let k = 1; k <= n; k++) if (!this.far(fx + ((x - fx) * k) / n, fz + ((z - fz) * k) / n)) return k / n > 1 - T.under / l;
    return true;
  }
  private minne: { till: P2; steg: P2 | null; om: number } | null = null;
  /** Första platsen på den kortaste vägen dit, genom noderna. */
  private via(x: number, z: number): P2 | null {
    const m = this.minne;
    if (m && m.om-- > 0 && Math.hypot(m.till[0] - x, m.till[1] - z) < 0.5 && (!m.steg || avst(this, ...m.steg) > 0.12)) return m.steg;
    const kvar = new Set(NODER.keys()), langd = NODER.map(() => Infinity), fran = NODER.map(() => -1);
    NODER.forEach((p, n) => { if (this.raktTill(...p)) langd[n] = avst(this, ...p); });
    let bast = Infinity, sist = -1;
    while (kvar.size) {
      const n = [...kvar].reduce((a, b) => (langd[b] < langd[a] ? b : a));
      kvar.delete(n);
      if (langd[n] === Infinity || langd[n] >= bast) break;
      if (this.raktTill(x, z, ...NODER[n])) { const l = langd[n] + Math.hypot(NODER[n][0] - x, NODER[n][1] - z); if (l < bast) (bast = l), (sist = n); }
      for (const k of kvar) { const l = langd[n] + Math.hypot(NODER[k][0] - NODER[n][0], NODER[k][1] - NODER[n][1]); if (l < langd[k] && this.raktTill(...NODER[k], ...NODER[n])) (langd[k] = l), (fran[k] = n); }
    }
    const vag: P2[] = sist < 0 ? [] : [[x, z]];
    for (; sist >= 0; sist = fran[sist]) vag.unshift(NODER[sist]);
    // Står den redan där tar den nästa.
    const steget = vag.find((p) => avst(this, ...p) > 0.12) ?? null;
    this.minne = { till: [x, z], steg: steget && [...steget], om: 20 };
    return this.minne.steg;
  }
  private hem() {
    if (this.smutsig()) return this.byt('foljer');
    const till = HEMMA[this.rum];
    if (avst(this, ...till) < 0.15) return (this.fart = 0), this.byt('sover');
    const steget = this.raktTill(...till) && avst(this, ...till) > 0 ? till : this.via(...till);
    if (!steget || !this.kor(...(steget as P2), T.hem)) { if ((this.stopp += DT) > 1.5) (this.stopp = 0), (this.minne = null), this.byt('sover'); } else this.stopp = 0;
  }

  // ---------- Tvätten ----------
  private tvatta(i: I) {
    const { v, bygg } = this.r, h = v.hundar[i];
    this.vem = i;
    this.missar++;
    this.stjarnor = Math.max(0, this.stjarnor - 1);
    this.byt('tvattar');
    this.smuts[i] = 0;
    this.gravt[i] = 99;
    for (let k = this.spar.length - 1; k >= 0; k--) if (this.spar[k].i === i) this.spar.splice(k, 1);
    Object.assign(h, { ombord: 'tvatten', fast: '', knuffar: false, vx: 0, vy: 0, vz: 0, hallerFormaga: false });
    bygg.hand('kontor:tvattar', h.x, 0.6, h.z, i);
  }
  private tvattar() {
    const i = this.vem as I, { v, bygg, bagar } = this.r;
    this.fart = 0;
    // Den fortsätter framåt en bit medan borstarna går, så att den aldrig blir stående.
    const fram = 1.6 * DT, nx = this.x + Math.sin(this.vinkel) * fram, nz = this.z + Math.cos(this.vinkel) * fram;
    if (this.far(nx, nz)) (this.x = this.forGrindar(nx)), (this.z = nz);
    if (this.tid < T.tvatt) return;
    this.tvattad[i] = 0;
    v.hundar[i].ombord = '';
    bygg.hand('kontor:ren', this.x, ROBOT.topp, this.z, i, 1);
    bagar.starta(i, this.bredvid(), 0.55, 1.1, { snurr: 1 });
    this.vem = -1;
    if (!this.tarISkapet()) this.byt('letar');
  }
  /** En ledig plats alldeles intill, helst bakom den. */
  private bredvid(): P3 {
    const ut = ROBOT.r + 1, fri = (x: number, z: number) => Math.abs(x) < 13 && !VAGGAR.some((q) => Math.abs(z - q.z) < 0.95) && KRUKOR.every((q) => Math.hypot(x - q.x, z - q.z) > KRUKA.r + 0.6) && Math.hypot(x - JORDEN.kruka[0], z - JORDEN.kruka[1]) > 2.2 && !(Math.abs(z - (GANGEN.z + GANGEN.halv)) < 0.8 && x > GANGEN.till - 0.8 && x < GANGEN.fran + 0.8) && !(Math.abs(z - GANGEN.z) < GANGEN.halv + 0.6 && (GANGEN.grindar.some((g) => Math.abs(x - g) < 0.75) || Math.abs(x - this.skap) < SKAPET.b / 2 + 0.7)) && !(z < -442.6 && z > -445);
    if (this.iGangen) return [this.x + ut + (GANGEN.grindar.some((g) => Math.abs(this.x + ut - g) < 0.75) ? 1.2 : 0), 0, GANGEN.z];
    for (const a of [PI, PI * 0.75, -PI * 0.75, PI / 2, -PI / 2, 0]) { const x = this.x + Math.sin(this.vinkel + a) * ut, z = this.z + Math.cos(this.vinkel + a) * ut; if (fri(x, z)) return [x, 0, z]; }
    return [this.x, ROBOT.topp, this.z];
  }

  // ---------- Vågen, grindarna och skåpet ----------
  private vagen() {
    if (this.oppna[0]) return void ((this.vikt = 4), (this.dorr[0] = Math.min(1, this.dorr[0] + DT / T.jalusi)));
    const { v, bygg, liten, stor } = this.r, forr = this.vikt, pa = (i: I) => { const h = v.hundar[i]; return h.paMarken && h.y < 0.2 && avst(h, VAGEN.x, VAGEN.z) < VAGEN.r; };
    const har = avst(this, VAGEN.x, VAGEN.z) < VAGEN.mitt;
    this.stilla = har && this.lage === 'lyssnar' ? this.stilla + DT : 0;
    this.vikt = har ? (this.stilla > 0.12 ? 4 : 3) : +pa(liten) + 2 * +pa(stor);
    if (this.vikt !== forr) bygg.hand('kontor:vikten', VAGEN.x, 0.1, VAGEN.z, undefined, this.vikt);
    // Rullar den bara förbi hinner jalusin upp en liten bit, och faller igen.
    this.dorr[0] = this.stilla > 0.12 ? this.dorr[0] + DT / T.jalusi : har ? Math.min(Math.max(0.3, this.dorr[0]), this.dorr[0] + DT / T.jalusi) : Math.max(0, this.dorr[0] - DT / 0.5);
    if (this.dorr[0] < 1) return;
    this.oppna[0] = true;
    this.missar = this.bommar = 0;
    this.forsokt = false;
    bygg.framsteg();
    bygg.hand('kontor:jalusin', VAGGAR[0].x, 1.4, VAGGAR[0].z, undefined, 0);
    this.byt('foljer');
  }
  private grindarna() {
    const { v, bygg, liten } = this.r, h = v.hundar[liten];
    for (const n of HUND) {
      const g = GANGEN.grindar[n], [tx, tz] = GANGEN.trampor[n], pa = this.oppna[1] || (h.paMarken && h.y < 0.2 && !h.ombord && avst(h, tx, tz) < T.trampa), under = this.z < GANGEN.z + 1 && Math.abs(this.x - g) < ROBOT.r + 0.1;
      if (pa !== this.trampad[n]) (this.trampad[n] = pa), bygg.hand('kontor:trampan', tx, 0.1, tz, liten, +pa);
      this.grind[n] = pa ? Math.min(1, this.grind[n] + DT / T.grind[0]) : Math.max(under ? 0.46 : 0, this.grind[n] - DT / (T.grind[1] * this.hjalpt(0)));
      const klamd = under && this.grind[n] <= 0.47 && this.lage !== 'hem';
      if (klamd && !this.klamd[n]) bygg.hand('kontor:bonk', g, ROBOT.topp, GANGEN.z, liten);
      this.klamd[n] = klamd;
      const ut = HUND.some((i) => { const q = v.hundar[i]; return Math.abs(q.z - GANGEN.z) < GANGEN.halv && q.y < GANGEN.grind && q.x < g + 0.6 && q.x > g - 1.2 && (this.vill[i] > 0.3 || q.x > g - 0.5); }) || (this.lage === 'hem' && under);
      this.sving[n] = klam(this.sving[n] + (ut && this.grind[n] < 0.6 ? DT / 0.12 : -DT / 0.35), 0, 1);
    }
  }
  /** Åt vilket håll var och en håller spaken, åt sidan. */
  private vill: [number, number] = [0, 0];
  private knuffar() {
    this.vem = -1;
    const fram = T.knuff * this.lugn * mjuk(this.tid / 0.7) * DT, { bygg } = this.r;
    this.vinkel += vrid(this.vinkel, -PI / 2) * Math.min(1, DT * 8);
    this.z += (GANGEN.z - this.z) * Math.min(1, DT * 6);
    const nx = this.forGrindar(this.x - fram);
    this.fart = (this.x - nx) / DT;
    this.x = nx;
    const x0 = this.skap, till = this.x - ROBOT.r - SKAPET.b / 2;
    this.skap = Math.max(SKAPET.till, Math.min(this.skap, till));
    this.medSkapet(this.skap - x0);
    if (this.skap > SKAPET.till + 0.001) return;
    this.x = Math.max(this.x, SKAPET.till + SKAPET.b / 2 + ROBOT.r);
    this.oppna[1] = true;
    this.missar = this.bommar = 0;
    this.forsokt = false;
    // Allt smutsigt är glömt så länge, och det sista av jorden har torkat. Den kör in i nästa rum och lägger sig mitt på golvet.
    this.spar.length = 0;
    for (const i of HUND) if (this.smuts[i] > 0) (this.smuts[i] = 0), bygg.hand('kontor:ren', this.r.v.hundar[i].x, this.r.v.hundar[i].y + 0.2, this.r.v.hundar[i].z, i, 0);
    bygg.framsteg();
    bygg.hand('kontor:jalusin', VAGGAR[1].x, 1.4, VAGGAR[1].z, undefined, 1);
    this.byt('letar');
  }
  /** Den som står på skåpet åker med, och den som är framför knuffas eller skuttar upp på det. */
  private medSkapet(dx: number) {
    if (!dx) return;
    const { v, bygg, bagar } = this.r;
    for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie, ut = SKAPET.b / 2 + r;
      if (h.ombord || Math.abs(h.z - GANGEN.z) > SKAPET.d / 2 + r * 0.7 || Math.abs(h.x - this.skap) > ut + 0.05) continue;
      if (h.paMarken && Math.abs(h.y - SKAPET.topp) < 0.15) bygg.skjuts(i, dx / DT, 0);
      else if (h.y < SKAPET.topp - 0.3) { if (Math.abs(h.x - this.skap) < ut - r * 0.6) { if (!bagar.pa[i]) bagar.starta(i, [this.skap, SKAPET.topp, GANGEN.z], 0.45, 0.9); } else if (h.x < this.skap) bygg.skjuts(i, (dx / DT) * 1.3, 0); }
    }
  }

  // ---------- De två som springer om varandra ----------
  /** Den vill åt den närmaste. Skär den andra in tätt framför nosen byter den och snurrar ett varv, och för varje byte blir den yrare. */
  private jagar() {
    const { v, bygg } = this.r, d = (i: I) => avst(v.hundar[i], this.x, this.z), kan = HUND.filter((i) => this.smuts[i] > 0 && !v.hundar[i].ombord && v.hundar[i].z < VAGGAR[1].z);
    for (let k = this.spar.length - 1; k >= 0; k--) if (avst(this, this.spar[k].x, this.spar[k].z) < T.under) this.spar.splice(k, 1);
    if (!kan.length) return this.byt('letar');
    if (this.stjarnor > 0 && this.sedanByte > T.falnar * this.talamod) this.tappat++, (this.stjarnor--, (this.sedanByte = T.falnar * this.talamod - 1.5)), bygg.hand('kontor:stjarnfall', this.x, 1.8, this.z, undefined, this.stjarnor);
    const van: I = this.vem === 0 ? 1 : 0;
    if (this.vem < 0 || !kan.includes(this.vem as I)) this.vem = kan.sort((a, b) => d(a) - d(b))[0];
    else if (this.snurrar <= 0 && this.sedanByte > T.snurr + T.innan && kan.includes(van) && this.lurad(van)) {
      this.vem = van;
      this.snurrar = T.snurr;
      this.stjarnor++;
      this.sedanByte = 0;
      bygg.hand('kontor:byter', this.x, 1.8, this.z, van, this.stjarnor);
      bygg.framsteg();
      if (this.stjarnor >= T.stjarnor) return this.byt('yr'), (this.snurrar = 0), bygg.hand('kontor:bliryr', this.x, 1.8, this.z);
    }
    if (this.snurrar > 0) {
      // Den kanar vidare ut mot mitten av golvet medan den snurrar, men aldrig in i någon.
      const bort = Math.hypot(ARENA.x - this.x, ARENA.z - this.z) || 1, kana = Math.min(bort, T.kanar * (this.snurrar / T.snurr) * DT), nx = this.x + ((ARENA.x - this.x) / bort) * kana, nz = this.z + ((ARENA.z - this.z) / bort) * kana;
      if (this.far(nx, nz) && HUND.every((i) => { const nu = d(i), sen = avst(v.hundar[i], nx, nz); return sen > ROBOT.r + 0.8 || sen > nu; })) (this.x = nx), (this.z = nz);
      this.snurrar -= DT;
      this.fart *= 0.9;
      const h = v.hundar[this.vem as I];
      if (this.snurrar <= 0) this.vinkel = Math.atan2(h.x - this.x, h.z - this.z);
      return;
    }
    const h = v.hundar[this.vem as I];
    if (!this.kor(h.x, h.z, this.tempo)) this.stopp += DT;
    this.kanTvatta();
  }
  /** Skär den andra in tätt framför nosen räcker det. Kommer den från sidan ska den vara klart närmare än den som jagas. */
  private lurad(van: I) {
    const { hundar } = this.r.v, h = hundar[van], d = avst(h, this.x, this.z);
    return d < T.nosen && (d < avst(hundar[this.vem as I], this.x, this.z) - 0.5 || (d < 3.2 && Math.abs(vrid(this.vinkel, Math.atan2(h.x - this.x, h.z - this.z))) < 0.7));
  }
  private yr() {
    const { v, bygg, bagar } = this.r;
    this.fart = 0;
    this.vinkel += Math.sin(this.tid * 2.1) * 1.4 * DT;
    for (const i of HUND) {
      const forr = this.pa[i], h = v.hundar[i];
      this.pa[i] = h.paMarken && Math.abs(h.y - ROBOT.topp) < 0.15 && avst(h, this.x, this.z) < ROBOT.r + 0.25;
      if (this.pa[i] && !forr) bygg.hand('kontor:pahopp', h.x, h.y, h.z, i);
    }
    if (this.pa[0] && this.pa[1]) return this.avfard();
    // Tiden räknas först när den sista har hunnit fram, så att ingen behöver stressa.
    if (this.tid < T.yr * this.talamod) return;
    this.tappat++;
    this.stjarnor = T.stjarnor - 2;
    this.sedanByte = 0;
    bygg.hand('kontor:skakar', this.x, 1.2, this.z);
    for (const i of HUND) if (this.pa[i]) (this.pa[i] = false), bagar.starta(i, this.bredvid(), 0.5, 1.1, { snurr: 1 });
    this.byt('foljer');
  }
  private avfard() {
    const punkter: P2[] = [[this.x, this.z], ...FARDEN.filter(([, z], n) => n > 0 || this.z > z + 1.5)], ut: P3[] = [];
    // En mjuk linje genom punkterna, i korta bitar med lika långa steg.
    for (let n = 0; n < punkter.length - 1; n++) {
      const [a, b, c, d] = [punkter[Math.max(0, n - 1)], punkter[n], punkter[n + 1], punkter[Math.min(punkter.length - 1, n + 2)]], bitar = 24;
      for (let k = n ? 1 : 0; k <= bitar; k++) { const t = k / bitar, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t), sist = ut[ut.length - 1], x = f(0), z = f(1); ut.push([x, sist ? sist[1] + Math.hypot(x - sist[0], z - sist[2]) : 0, z]); }
    }
    this.banan = ut;
    this.kort = 0;
    this.fart = 0;
    this.spar.length = 0;
    this.byt('aker');
    for (const i of HUND) Object.assign(this.r.v.hundar[i], { ombord: 'stadroboten', fast: '', knuffar: false });
    this.r.bygg.hand('kontor:brummar', this.x, 1, this.z);
  }
  /** De åker. Svängdörrarna är inget hinder för den, och precis innan skålen tvärbromsar den. */
  private aker() {
    const { bygg, bagar, v, liten } = this.r, langd = this.banan[this.banan.length - 1][1];
    this.fart = Math.min(T.akfart, 0.6 + this.tid * T.akfart, 1.2 + Math.sqrt(Math.max(0, langd - this.kort) * 16));
    this.kort = Math.min(langd, this.kort + this.fart * DT);
    const n = Math.max(1, this.banan.findIndex((q) => q[1] >= this.kort)), [a, b] = [this.banan[n - 1], this.banan[n]], t = klam((this.kort - a[1]) / (b[1] - a[1] || 1), 0, 1);
    this.x = blanda(a[0], b[0], t);
    this.z = blanda(a[2], b[2], t);
    if (b[1] - a[1] > 1e-4) this.vinkel += vrid(this.vinkel, Math.atan2(b[0] - a[0], b[2] - a[2])) * Math.min(1, DT * 9);
    if (!this.oppna[2] && this.z - ROBOT.r < VAGGAR[2].z + 0.3) (this.oppna[2] = true), bygg.hand('kontor:smack', VAGGAR[2].x, 1.4, VAGGAR[2].z), bygg.framsteg();
    if (this.kort < langd - 0.02) return;
    this.byt('klar');
    this.fart = 0;
    this.pa.fill(false);
    this.smuts.fill(0);
    this.stjarnor = 0;
    bygg.hand('kontor:bromsar', this.x, 0.4, this.z);
    for (const i of HUND) (v.hundar[i].ombord = ''), (this.tvattad[i] = 0), bagar.starta(i, [i === liten ? -1.7 : 1.5, 0, this.z - 2.8 - (i === liten ? 0.3 : 0)], 0.62, 1.2, { snurr: 1, vinkel: PI });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    this.vill[i] = s.x;
    if (this.lage === 'tvattar' && this.vem === i) {
      // Runt, runt bland skummet uppe på borstarna.
      const y = ROBOT.topp * mjuk(this.tid / 0.2) + Math.abs(Math.sin(this.tid * 13)) * 0.1;
      const nara = mjuk(this.tid / 0.2);
      Object.assign(h, { x: blanda(h.x, this.x, nara), y, z: blanda(h.z, this.z, nara), vinkel: h.vinkel + 15 * DT, vx: 0, vy: 0, vz: 0, paMarken: true, ombord: 'tvatten' });
      return true;
    }
    if (this.lage !== 'aker') return false;
    const [fx, fz] = i === this.r.liten ? SITTER.liten : SITTER.stor, c = Math.cos(this.vinkel), n = Math.sin(this.vinkel), nara = mjuk(this.tid / 0.3);
    Object.assign(h, { x: blanda(h.x, this.x + fx * c + fz * n, nara), y: blanda(h.y, ROBOT.topp, nara), z: blanda(h.z, this.z - fx * n + fz * c, nara), vx: 0, vy: 0, vz: 0, paMarken: true, ombord: 'stadroboten' });
    h.vinkel += vrid(h.vinkel, this.vinkel) * Math.min(1, DT * 8);
    this.r.bygg.knapp(i, s);
    return true;
  }
  /** Den som är i vägen knuffas mjukt undan, den som står ovanpå åker med, och den som kläms skuttar upp på ryggen. */
  private puttar(dx: number, dz: number) {
    const { v, bygg, bagar } = this.r;
    for (const i of HUND) {
      const h = v.hundar[i], r = v.typer[i].kropp.radie, d = avst(h, this.x, this.z), inne = ROBOT.r + r;
      const uppe = h.paMarken && Math.abs(h.y - ROBOT.topp) < 0.15 && d < ROBOT.r + 0.25;
      if (this.lage !== 'yr') this.pa[i] = uppe;
      if (h.ombord || bagar.pa[i]) { this.klamt[i] = 0; continue; }
      if (uppe && (dx || dz)) bygg.skjuts(i, dx / DT, dz / DT);
      if (h.y > ROBOT.topp - 0.25 || d > inne + 0.03) { this.klamt[i] = 0; continue; }
      const nx = (h.x - this.x) / (d || 1), nz = (h.z - this.z) / (d || 1), ut = Math.min(7, (inne + 0.05 - d) / DT);
      bygg.skjuts(i, nx * ut, nz * ut);
      this.klamt[i] = avst(h, this.x, this.z) < inne - 0.12 ? this.klamt[i] + DT : 0;
      if (this.klamt[i] > 0.2) (this.klamt[i] = 0), bagar.starta(i, [this.x, ROBOT.topp, this.z], 0.4, 0.8);
    }
  }

  // ---------- Datorns hund ----------
  mal(vad: 'vagen' | 'slussen' | 'yrsel', i: I): Mal | null {
    const { v, stor } = this.r, h = v.hundar[i], stark = i === stor, van = v.hundar[i ? 0 : 1];
    if (vad === 'vagen') {
      if (this.oppna[0]) return { x: stark ? 1.2 : -1.2, z: VAGGAR[0].z - 2.2, nara: 0.5 };
      if (!stark) return { x: -1.1, z: VAGGAR[0].z + 1.5, nara: 0.4 };
      if (this.gravt[i] <= T.graver) return { x: h.x, z: h.z };
      if (this.smuts[i] < 0.12) return { x: KRUKOR[0].x - KRUKA.r - 0.6, z: KRUKOR[0].z + 0.4, nara: 0.35, gor: this.lage !== 'tvattar' ? 'skall' : undefined };
      return this.leder(h, [[3.4, VAGEN.z], [-0.8, VAGEN.z], [-3.6, -428.4], [-6.6, -426], [-4.6, -422.9], [2.6, -422.8], [5.4, -425]]);
    }
    if (vad === 'slussen') {
      if (this.oppna[1]) return h.z > VAGGAR[1].z - 0.4 ? { x: VAGGAR[1].x + (stark ? 0.7 : -0.8), z: VAGGAR[1].z - 2, nara: 0.5 } : { x: h.x, z: h.z };
      if (!stark) {
        const n = this.lage === 'knuffar' || (this.iGangen && this.x < GANGEN.grindar[1] - UT) ? 2 : this.iGangen && this.x < GANGEN.grindar[0] - UT - 0.05 ? 1 : 0;
        return n === 2 ? { x: GANGEN.till - 1.2, z: -437.4, nara: 0.6 } : { x: GANGEN.trampor[n][0], z: GANGEN.trampor[n][1], nara: 0.2 };
      }
      if (this.gravt[i] <= T.graver || this.lage === 'knuffar') return h.y > 0.6 || this.lage !== 'knuffar' ? { x: h.x, z: h.z } : { x: this.skap, z: GANGEN.z, nara: 0.4 };
      // Har roboten gett upp och kört hem börjar den om, även om tassarna inte är helt rena.
      if (this.smuts[i] < 0.12 || (this.gravt[i] > 8 && (this.lage === 'sover' || this.lage === 'hem'))) return { x: KRUKOR[1].x + 0.3, z: KRUKOR[1].z - KRUKA.r - 0.6, nara: 0.35, gor: avst(van, ...GANGEN.trampor[0]) < 1.6 && this.lage !== 'tvattar' && !this.iGangen ? 'skall' : undefined };
      return this.leder(h, [[11.6, -436.4], [12.2, -439], [11.4, GANGEN.z], [GANGEN.grindar[1] + 0.75, GANGEN.z], [-0.6, GANGEN.z], [this.skap, GANGEN.z]]);
    }
    if (this.oppna[2]) return { x: h.x, z: VAGGAR[2].z - 4 };
    if (this.lage === 'yr') return { x: this.x + (stark ? 0.45 : -0.45), z: this.z, nara: 0.45 };
    if (this.gravt[i] <= T.graver) return { x: h.x, z: h.z };
    // Smutsiga blir de i jorden, var sin sida om den. Är roboten långt borta passar den på att gräva igen.
    if (this.smuts[i] < 0.1 || (this.smuts[i] < 0.7 && avst(h, this.x, this.z) > 6.5) || h.z > VAGGAR[1].z - 0.8) return { x: JORDEN.x + (stark ? 1.7 : 0.9), z: JORDEN.z + (stark ? 1 : -1.6), nara: 0.4, gor: this.smuts[i] < 0.7 ? 'skall' : undefined };
    return { x: h.x, z: h.z };
  }
  /** Går i förväg från plats till plats, men aldrig längre bort än att roboten hänger med. */
  private leder(h: HundLage, rutt: P2[]): Mal {
    if (this.ledRum !== this.rum) (this.led = 0), (this.ledRum = this.rum);
    const n = this.led % rutt.length, [x, z] = rutt[n], d = avst(h, x, z), van = avst(h, this.x, this.z);
    if (d < 0.7 && (n < rutt.length - 1 || this.rum === 0)) this.led++;
    // Den väntar in den, och framför en stängd grind också. Bortom vågen väntar den tills den lilla har skällt eller roboten har kört förbi.
    if ((van > T.forspang && this.lage !== 'sover') || (this.rum === 0 && (this.lage === 'lyssnar' || (n === 3 && van > 3.1)))) return { x: h.x, z: h.z };
    if (this.rum === 1) for (const [k, g] of GANGEN.grindar.entries()) if (Math.abs(h.z - GANGEN.z) < 1.9 && h.x > g && x < g && this.grind[k] < 0.6) return { x: g + 0.7, z: GANGEN.z, nara: 0.12 };
    return { x, z, nara: 0.5 };
  }
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten } = this.r, h = v.hundar[i];
    if (!this.final.ylat || this.rum === 3 || h.bubbla || this.r.bagar.pa[i]) return h.ombord === 'stadroboten' ? s : null;
    if (h.ombord === 'stadroboten' || h.ombord === 'tvatten') return s;
    // Skallet när roboten står på vågen.
    if (this.rum === 0 && i === liten && this.lage === 'foljer' && avst(this, VAGEN.x, VAGEN.z) < 0.45 && avst(h, this.x, this.z) < INST.forma.radie - 0.3) return { ...s, formaga: 1 };
    // Ut ur gången, förbi grindarna som svänger upp.
    if (this.rum === 1 && Math.abs(h.z - GANGEN.z) < GANGEN.halv && h.x < GANGEN.fran + 0.7 && h.x > this.skap + 1.2 && this.smuts[i] <= 0 && this.lage !== 'knuffar' && (this.x < h.x || !this.iGangen)) return { ...s, x: 1, z: klam((GANGEN.z - h.z) * 2, -1, 1) };
    if (this.rum !== 2 || h.z > VAGGAR[1].z - 0.8 || this.lage === 'yr' || this.smuts[i] < 0.1 || this.gravt[i] <= T.graver) return null;
    if (this.smuts[i] < 0.7 && avst(h, this.x, this.z) > 6.5) return null;
    return this.springer(i, s);
  }
  /** Åt vilket håll runt golvet den som jagas springer. */
  private varv: [number, number] = [0, 0];
  /** Den som jagas springer runt golvet, hela tiden åt samma håll. Den andra väntar tills roboten har fått fart, och skär då in framför nosen. Är den på fel sida springer den vännen till mötes. */
  private springer(i: I, s: Styrning): Styrning {
    const h = this.r.v.hundar[i], a = Math.atan2(h.x - this.x, h.z - this.z), d = avst(h, this.x, this.z);
    let mx: number, mz: number;
    if (this.vem === i || this.vem < 0 || this.smuts[i ? 0 : 1] <= 0) {
      if (d > 5.4) return s;
      const b = Math.atan2(h.x - ARENA.x, h.z - ARENA.z), plats = (k: number): P2 => [ARENA.x + Math.sin(b + k * 0.75) * ARENA.r, ARENA.z + Math.cos(b + k * 0.75) * ARENA.r];
      // Hållet bestäms en gång, när den börjar jagas: bort från roboten.
      if (!this.varv[i] || this.sedanByte < 0.1) this.varv[i] = avst(this, ...plats(1)) > avst(this, ...plats(-1)) ? 1 : -1;
      [mx, mz] = plats(this.varv[i]);
      const f = klam((3.4 - d) / 1.2, 0, 0.8);
      mx = blanda(mx, h.x + Math.sin(a) * 3, f);
      mz = blanda(mz, h.z + Math.cos(a) * 3, f);
    } else {
      const redo = this.snurrar <= 0 && this.sedanByte > T.snurr + T.innan * 0.5, sned = vrid(a, this.vinkel), intill = redo && Math.abs(sned) < 0.9, mot = this.varv[i ? 0 : 1], b = !redo ? a : Math.abs(sned) > 1.3 && mot ? a - mot * 0.9 : a + klam(sned, -0.9, 0.9), ut = intill ? ROBOT.r + 1.3 : ROBOT.r + 2.6;
      mx = this.x + Math.sin(b) * ut;
      mz = this.z + Math.cos(b) * ut;
      if (Math.hypot(mx - h.x, mz - h.z) < 0.2) return s;
    }
    mx = klam(mx, -6.4, 12.6), (mz = klam(mz, VAGGAR[2].z + 1, VAGGAR[1].z - 1.1));
    const l = Math.hypot(mx - h.x, mz - h.z) || 1, k = Math.min(1, l / 0.6);
    return { ...s, x: ((mx - h.x) / l) * k, z: ((mz - h.z) / l) * k };
  }
}
