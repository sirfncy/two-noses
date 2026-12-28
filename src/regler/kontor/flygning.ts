import { stjarnsmall } from '../samspel';
import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import type { Flakten } from './flakten';
import { avst, blanda, DT, HUND, Ihop, klam, mjuk, PI, vrid, type Del, type I, type P2, type P3, type Rum, type Glid } from './grund';
import { ARKET, NOS, type Vikningen } from './vikning';

const F = INST.kontor.plan;
/** Den stora hallen som de flyger genom. Golvet slutar vid z0 och tar vid igen vid z1. */
export const HALLEN = { z0: -230, z1: -329 } as const;
/** Så brant pekar nosen när den slår i. */
const LUT = -0.4;
/** Var hundarna sitter i planet, räknat från mitten: den lilla längst fram på nosen, som en galjonsfigur, och den stora längre bak i vecket. */
export const SATE: { liten: P3; stor: P3 } = { liten: [-0.72, 0.6, -2.3], stor: [0.62, 0.68, 1.2] };
/** Där de står när de hoppar upp, var sin sida om planet. */
export const UPP: { liten: P2; stor: P2 } = { liten: [-3.5, NOS + 3.2], stor: [3.75, NOS + 5] };
/** Högen av pappersremsor som planet dyker ner i. */
export const REMSOR = { x: -1.2, z: -336.2, r: 2.3, topp: 1 } as const;
/** Där sitter de fast efteråt, med nosarna nere bland remsorna. */
const FAST: { liten: P3; stor: P3 } = { liten: [REMSOR.x - 0.75, 0.55, REMSOR.z + 0.2], stor: [REMSOR.x + 0.6, 0.6, REMSOR.z + 0.7] };
/** Planets mitt när nosen slår i, och när det sedan har fallit ner platt på golvet, tillknycklat. */
const NERE: P3 = [REMSOR.x, REMSOR.topp + 0.95, REMSOR.z + 1.6], PLATT: P3 = [REMSOR.x, 0.03, REMSOR.z + 3.5];

/** Planet på golvet: vingarna, och nosen som är smalare. */
const PLANET = [{ x: ARKET.x, z: NOS + 5.1, b: 5.3, d: 4.8 }, { x: ARKET.x, z: NOS + 1.8, b: 3.2, d: 1.8 }] as const;
/** Planet sett framifrån: halva vingbredden, så högt når den stora över golvet i planet, och halva längden. */
export const KROPP = { b: 2.75, topp: 1.55, l: 3.6 } as const;
/** Så långt ut och så högt går det att flyga. */
export const LUFTEN = { x: 7, ner: 0.7, upp: 7.6 } as const;
/** Det som är i vägen. Lamporna hänger i sina sladdar, skrivbordet har en öppning mellan hurtsarna, tejprullen ett hål och häcken går att flyga över. */
export type Hindret = { typ: 'lampa'; x: number; y: number; z: number; d: number } | { typ: 'bord'; x: number; z: number; d: number; halv: number; under: number } | { typ: 'rulle'; x: number; y: number; z: number; d: number; r: number } | { typ: 'hack'; z: number; d: number; topp: number };
export const HINDER: readonly Hindret[] = [
  { typ: 'lampa', x: -2.6, y: 4.7, z: -241, d: 1.8 }, { typ: 'lampa', x: 3, y: 4.2, z: -254, d: 1.8 },
  { typ: 'bord', x: 0.6, z: -270, d: 10, halv: 6.6, under: 4.5 },
  { typ: 'rulle', x: 2.3, y: 4.3, z: -284, d: 3.4, r: 3.9 },
  { typ: 'hack', z: -301, d: 3.2, topp: 4.3 },
];
/** Lampskärmens radie. */
export const SKARM = 1.05;
/** Vindpustarna, och hur många gånger de måste hålla emot tillsammans. */
export const PUSTAR: readonly { z: number; ganger: number }[] = [{ z: -294.5, ganger: 1 }, { z: -318.5, ganger: 2 }];
/** Den bästa vägen: x, y och z. Datorns hund styr mot den, och godiset ligger längs den. */
export const LEDEN: readonly P3[] = [[2.6, 3.2, -236], [2.6, 3.4, -245.5], [-2.6, 3.1, -252], [-2.4, 2.6, -258], [0.6, 1.7, -264], [0.6, 1.9, -275], [2.3, 3.4, -282], [2.3, 3.4, -286], [1, 4.4, -292], [0, 5.5, -298], [0, 5.6, -303], [-1.8, 4, -310], [0, 3.4, -318], [-0.6, 3.6, -324]];
/** Var leden går vid ett visst z. */
export function leden(z: number): P2 {
  let n = 0;
  while (n < LEDEN.length - 2 && z < LEDEN[n + 1][2]) n++;
  const [a, b] = [LEDEN[n], LEDEN[n + 1]], t = mjuk((a[2] - z) / (a[2] - b[2]));
  return [blanda(a[0], b[0], t), blanda(a[1], b[1], t)];
}
/** Närmaste plats bredvid ett hinder där planet får plats. Är det redan fritt blir svaret samma plats. */
export function fritt(h: Hindret, x: number, y: number): P2 {
  if (h.typ === 'bord') return [klam(x, h.x - h.halv + KROPP.b, h.x + h.halv - KROPP.b), Math.min(y, h.under - KROPP.topp)];
  if (h.typ === 'hack') return [x, Math.max(y, h.topp)];
  if (h.typ === 'rulle') {
    const my = h.y - KROPP.topp / 2, dx = h.r * 0.98 - KROPP.b, dy = h.r - KROPP.topp / 2 - 0.9;
    return [klam(x, h.x - dx, h.x + dx), klam(y, my - dy, my + dy)];
  }
  const ut = KROPP.b + SKARM * 0.75, under = h.y - SKARM * 0.8 - KROPP.topp;
  if (Math.abs(x - h.x) >= ut || y <= under) return [x, y];
  // Åt sidan eller under, det som är närmast och går att nå.
  const sida = h.x + (x >= h.x ? ut : -ut), sidan = Math.abs(sida) > LUFTEN.x ? 99 : Math.abs(sida - x), ner = under < LUFTEN.ner ? 99 : y - under;
  return sidan < ner ? [sida, y] : [x, under];
}

/**
 * Pappersflygplanet flyger genom kontoret. Den lilla sitter på nosen och styr uppåt och neråt, och den stora flyttar sin tyngd och styr åt sidorna.
 * Tar de i något studsar planet mjukt och skrynklas lite, och mer händer inte. I vindpustarna måste de hålla emot i samma ögonblick.
 */
export class Flygturen implements Del {
  /** Står på golvet, fläkten tar sats, flyger, dyker, sitter fast i pappersremsorna, eller är framme. */
  fas: 'star' | 'andas' | 'flyger' | 'dyker' | 'fast' | 'klar';
  klar: boolean;
  /** Planets mitt, med y vid botten av vecket, och hur det lutar åt sidan och med nosen. */
  x: number = ARKET.x;
  y = 0;
  z: number = ARKET.z;
  roll = 0;
  nos = 0;
  /** Meter per sekund framåt, uppåt och åt sidan. */
  fart = 0;
  vx = 0;
  vy = 0;
  readonly sitter: [boolean, boolean] = [false, false];
  /** Sekunder i den här fasen. */
  tid = 0;
  /** Så många gånger planet har tagit i något, och sekunder sedan senast. */
  krockar = 0;
  krockat = 99;
  /** Nästa vindpust, och om de är mitt i den. `emot` är hur många gånger de har hållit emot, och `slapptes` sekunder sedan de for igenom eller blåste bakåt. */
  pust = 0;
  i_pusten = false;
  emot = 0;
  slapptes = 99;
  blast = 99;
  readonly ihop = new Ihop();
  private redo = 0;
  private leds: P2 | null = null;
  private slog = -1;
  private igen = 0;
  private dykFran: P3 = [0, 0, 0];
  /** Var hundarna var när nosen slog i. */
  private slogI: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  /** Det vikta planet står på golvet, och är en sak att gå runt: vingarna och den smala nosen. Efteråt ligger det platt, så lågt att de går över det. */
  private kropp;
  private platt;
  constructor(private r: Rum, private vikning: Vikningen, private flakt: Flakten) {
    this.klar = r.bygg.lost('flygturen');
    this.fas = this.klar ? 'klar' : 'star';
    if (this.klar) this.landat();
    this.kropp = PLANET.map((q) => r.bygg.block({ ...q, topp: 0.72, h: 0.72, typ: 'osynlig' }));
    this.mota(this.star);
    this.platt = r.bygg.block({ x: PLATT[0], z: PLATT[2] + 0.4, b: 5.2, d: 6, topp: 0.08, h: 0.08, typ: 'osynlig' });
    this.platt.form.setEnabled(this.klar);
  }
  private mota(pa: boolean) { for (const q of this.kropp) q.form.setEnabled(pa); }
  private get star() { return this.fas === 'star' && this.vikning.klar; }
  private platsen = (i: I): P2 => (i === this.r.liten ? UPP.liten : UPP.stor);
  private vid = (h: HundLage, i: I) => this.star && this.vikning.rest > INST.kontor.vika.reser && !this.sitter[i] && h.y < 0.6 && avst(h, ...this.platsen(i)) < 1.5;
  /** Sitter båda, så att den lilla kan väcka fläkten? */
  get redoAttFlyga() { return this.star && this.sitter[0] && this.sitter[1]; }
  /** Var en hund sitter just nu. Den följer med när planet lutar. */
  sate(i: I): P3 {
    // När planet har slagit i kanar de ner i högen, var de än satt.
    if (this.fas === 'fast') { const a = this.slogI[i], b = i === this.r.liten ? FAST.liten : FAST.stor, t = mjuk(this.tid / 0.28); return [blanda(a[0], b[0], t), blanda(a[1], b[1], t), blanda(a[2], b[2], t)]; }
    const [sx, sy, sz] = i === this.r.liten ? SATE.liten : SATE.stor, cr = Math.cos(this.roll), sr = Math.sin(this.roll), cn = Math.cos(this.nos), sn = Math.sin(this.nos);
    const y = sy * cn - sz * sn, z = sz * cn + sy * sn;
    return [this.x + sx * cr - y * sr, this.y + y * cr + sx * sr, this.z + z];
  }
  handling(h: HundLage, i: I) { return this.vid(h, i) ? { typ: 'egen' as const, id: 'planet' } : null; }
  gor(h: HundLage, i: I, id: string) {
    if (id !== 'planet') return;
    this.r.bygg.hand('kontor:upp', h.x, 0.6, h.z, i);
    this.sitter[i] = true;
    this.r.bagar.starta(i, this.sate(i), 0.42, 0.8, { vinkel: PI, klart: () => { this.r.v.hundar[i].ombord = 'planet'; this.r.bygg.hand('kontor:prassel', h.x, 1, h.z, i); } });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (h.ombord !== 'planet') return this.iHallen(h, i);
    const [x, y, z] = this.sate(i), sitterFast = this.fas === 'fast';
    Object.assign(h, { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: true, knuffar: false, fast: '', hallerFormaga: s.hallerFormaga });
    h.vinkel += vrid(h.vinkel, PI - this.roll * 0.4) * Math.min(1, DT * 6);
    if (this.fas === 'star' && s.hopp > 0) {
      // Den som ångrar sig hoppar av igen.
      this.sitter[i] = false;
      h.ombord = '';
      const [ux, uz] = this.platsen(i);
      this.r.bagar.starta(i, [ux * 1.12, 0, uz], 0.4, 0.8);
      return true;
    }
    if (s.formaga > 0 && !sitterFast) this.tryck(h, i);
    return true;
  }
  private tryck(h: HundLage, i: I) {
    const { bygg, liten, v } = this.r;
    if (this.i_pusten) {
      h.antalFormaga++;
      bygg.hand(v.typer[i].formaga, h.x, h.y, h.z, i);
      if (this.ihop.tryck(i)) stjarnsmall(v, bygg, this.ihop.isar, h.x, h.y + 1.4, h.z), this.hollEmot();
      return;
    }
    h.antalFormaga++;
    bygg.hand(v.typer[i].formaga, h.x, h.y, h.z, i);
    if (i !== liten || !this.redoAttFlyga) return;
    // Skallet väcker fläkten, som rullar fram bakom planet och drar in luft.
    this.fas = 'andas';
    this.tid = 0;
    this.flakt.vackt = 0;
    bygg.hand('kontor:flaktvaken', this.flakt.fot.x, 3, this.flakt.fot.z);
  }
  /** Den som går ner i hallen landar i trädkronorna, som är mjuka som en säng, och studsar upp igen. */
  private iHallen(h: HundLage, i: I) {
    if (h.y > -1.1 || h.ombord || h.z > HALLEN.z0 + 0.3 || h.z < HALLEN.z1 - 0.3) return false;
    this.r.bygg.hand('kontor:bollhav', h.x, -0.8, h.z, i);
    const bortre = this.klar && h.z < (HALLEN.z0 + HALLEN.z1) / 2;
    this.r.bagar.starta(i, [klam(h.x, -5, 5), 0, bortre ? HALLEN.z1 - 1.6 : HALLEN.z0 + 1.2], 0.8, 2, { snurr: 1 });
    return true;
  }
  private hollEmot() {
    const { bygg } = this.r;
    this.emot++;
    this.redo = 0;
    bygg.hand('kontor:hallemot', this.x, this.y + 1, this.z, 0, this.emot);
    if (this.emot < PUSTAR[this.pust].ganger) return;
    this.pust++;
    this.emot = 0;
    this.i_pusten = false;
    this.slapptes = 0;
    this.fart = F.pust.genom;
    bygg.framsteg();
  }
  steg(styr: readonly [Styrning, Styrning]) {
    if (this.star && !this.kropp[0].form.isEnabled() && this.vikning.rest > 0.25) this.mota(true);
    if (this.klar || (this.fas === 'star' && !this.sitter[0] && !this.sitter[1])) return;
    this.tid += DT;
    this.krockat += DT;
    this.slapptes += DT;
    this.blast += DT;
    this.redo += DT;
    if (this.fas === 'star') return void (this.redo = this.redoAttFlyga && HUND.every((i) => this.r.v.hundar[i].ombord === 'planet') ? this.redo : 0);
    if (this.fas === 'andas') return this.andas();
    if (this.fas === 'flyger') return this.flyg(styr);
    if (this.fas === 'dyker') return this.dyk();
    // Med nosarna i pappersremsorna och svansarna i vädret, tills de ploppar loss. Under tiden faller planet ner bakom dem och blir platt.
    const ner = mjuk(this.tid / 0.42);
    [this.x, this.y, this.z] = [NERE[0], blanda(NERE[1], PLATT[1], ner), blanda(NERE[2], PLATT[2], ner)];
    this.nos = blanda(LUT, 0, ner);
    if (this.tid < F.fast) return;
    this.landat();
    this.platt.form.setEnabled(true);
    this.fas = 'klar';
    this.klar = true;
    this.sitter.fill(false);
    const { bagar, bygg, liten, v } = this.r;
    for (const i of HUND) (v.hundar[i].ombord = ''), bagar.starta(i, i === liten ? [REMSOR.x - 3.7, 0, REMSOR.z - 0.4] : [REMSOR.x + 3.3, 0, REMSOR.z - 1.2], 0.6, 1.5, { snurr: i === liten ? 1 : 0 });
    bygg.hand('kontor:plopploss', this.x, 1, this.z);
    bygg.framsteg();
  }
  private landat() {
    [this.x, this.y, this.z] = PLATT;
    this.nos = this.roll = 0;
  }
  private andas() {
    const { bygg } = this.r, sug = mjuk((this.tid - F.rullar) / F.andas);
    // Planet sugs lite bakåt mot fläkten när den drar in luft.
    this.z = ARKET.z + sug * 0.55;
    this.nos = Math.sin(this.tid * 30) * 0.012 * sug;
    if (this.tid < F.rullar + F.andas) return;
    this.fas = 'flyger';
    this.tid = 0;
    this.fart = F.start;
    this.mota(false);
    bygg.hand('kontor:nyser', this.flakt.fot.x, 3, this.flakt.fot.z);
    bygg.framsteg();
  }
  private flyg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor } = this.r, sida = klam(styr[v.ensam ?? stor].x, -1, 1), upp = klam(-styr[v.ensam ?? liten].z, -1, 1), P = PUSTAR[this.pust];
    const ensam = this.ihop.steg();
    // Framåt: den lugna farten, utom mitt i en vindpust, där planet står och skakar i motvinden.
    if (P && !this.i_pusten && this.z < P.z + F.pust.fore && this.blast > 0.9) (this.i_pusten = true), (this.redo = 0), bygg.hand('kontor:by', 0, 6, P.z);
    if (this.i_pusten) this.fart += (((this.z - P.z - F.pust.fore + 0.6) * 2.2 + Math.sin(this.tid * 5) * 0.5) - this.fart) * Math.min(1, DT * 6);
    else this.fart += (F.fart - this.fart) * Math.min(1, DT * F.broms);
    if (this.i_pusten && ensam !== null) {
      // Bara den ena höll emot: planet snurrar till och blåser bakåt.
      this.i_pusten = false;
      this.blast = 0;
      this.fart = -F.pust.bak;
      this.emot = 0;
      bygg.hand('kontor:bortblast', this.x, this.y + 1, this.z, ensam);
    }
    // Åt sidan och uppåt: tyngden och nosen.
    const ta = klam(this.tid / 0.9, 0, 1);
    const leds = this.leds ? 0.3 : 1;
    this.vx += (sida * F.sida * ta * leds - this.vx) * Math.min(1, DT * 4.5);
    this.vy += ((upp ? upp * F.upp : -F.sjunker) * ta * leds - this.vy) * Math.min(1, DT * 4.5);
    // Från golvet bär det upp av sig självt i den första nysningen.
    if (this.tid < 1.1) this.vy = blanda(3.4, this.vy, mjuk((this.tid - 0.5) / 0.6));
    if (this.leds) {
      const k = Math.min(1, DT * F.leds * (this.igen > 1 ? 2 : 1));
      this.x += (this.leds[0] - this.x) * k;
      this.y += (this.leds[1] - this.y) * k;
      if (this.krockat > 1.3) this.leds = null;
    }
    this.x = klam(this.x + this.vx * DT, -LUFTEN.x, LUFTEN.x);
    this.y = klam(this.y + this.vy * DT, LUFTEN.ner * ta, LUFTEN.upp);
    this.z -= this.fart * DT;
    HINDER.forEach((h, n) => this.taEmot(h, n));
    this.roll += (klam(-this.vx * 0.085, -0.5, 0.5) + (this.i_pusten ? Math.sin(this.tid * 23) * 0.05 : 0) - this.roll) * Math.min(1, DT * 6);
    this.nos += (klam(this.vy * 0.075, -0.32, 0.36) + (this.i_pusten ? 0.18 : 0) - this.nos) * Math.min(1, DT * 6);
    if (this.pust < PUSTAR.length || this.z > HALLEN.z1 + 5.5) return;
    this.fas = 'dyker';
    this.tid = 0;
    this.dykFran = [this.x, this.y, this.z];
    bygg.hand('kontor:dyker', this.x, this.y, this.z);
  }
  /** Tar planet i något studsar det mjukt tillbaka och leds mot öppningen. Den som redan är bredvid glider bara längs med det. */
  private taEmot(h: Hindret, n: number) {
    const fram = h.z + h.d / 2, bak = h.z - h.d / 2;
    if (this.z - KROPP.l > fram || this.z + KROPP.l < bak) return;
    const [x, y] = fritt(h, this.x, this.y), d = Math.hypot(x - this.x, y - this.y);
    if (d < 0.001) return;
    if (d < 0.45 || this.z - KROPP.l < fram - 0.7 || (this.slog === n && this.igen > 3)) {
      this.x = x;
      this.y = y;
      return;
    }
    this.igen = this.slog === n ? this.igen + 1 : 1;
    this.slog = n;
    this.krockar++;
    this.krockat = 0;
    this.leds = [x, y];
    this.fart = -F.studs;
    this.r.bygg.hand('kontor:krock', this.x, this.y + 0.8, this.z - KROPP.l, 0, n);
  }
  /** Nosdykningen: först uppåt i en sista liten båge, och sedan rakt ner i högen. */
  private dyk() {
    const t = klam(this.tid / F.dyk, 0, 1), [ax, ay, az] = this.dykFran, [bx, by, bz] = NERE;
    this.x = blanda(ax, bx, mjuk(t));
    this.z = blanda(az, bz, 1 - (1 - t) ** 1.4);
    this.y = blanda(ay, by, t * t * t) + Math.sin(t * PI) * 1.5;
    this.nos += (blanda(0.3, LUT, mjuk((t - 0.25) / 0.5)) - this.nos) * Math.min(1, DT * 12);
    this.roll += (Math.sin(t * PI * 2) * 0.14 + 0.05 * t - this.roll) * Math.min(1, DT * 8);
    if (t < 1) return;
    for (const i of HUND) this.slogI[i] = this.sate(i);
    this.fas = 'fast';
    this.tid = 0;
    this.r.bygg.hand('kontor:nosdyk', REMSOR.x, 0.8, REMSOR.z);
  }
  glider(): Glid[] { return [[this, ['x', 'y', 'z', 'roll', 'nos']]]; }
  losta() { return this.klar ? ['flygturen'] : []; }
  runt(): [number, number, number][] { return []; }
  /** Det vikta planet på golvet går de runt. */
  hinder() { return this.star ? [...PLANET] : []; }

  mal(i: I): Mal | null {
    if (this.klar || this.sitter[i]) return null;
    const [x, z] = this.platsen(i);
    return { x, z, nara: 0.5, gor: this.vikning.rest > INST.kontor.vika.reser ? 'skall' : undefined };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i];
    if (h.ombord !== 'planet') return this.sitter[i] ? s : null;
    // Den lilla väcker fläkten när båda har satt sig till rätta.
    if (this.fas === 'star') {
      if (i === liten && this.redoAttFlyga && this.redo > (ledare ? 0.35 : 1.1)) s.formaga = 1;
      return s;
    }
    if (this.fas !== 'flyger') return s;
    if (this.i_pusten) {
      if (this.ihop.dator(i, ledare, this.redo)) s.formaga = 1;
      return s;
    }
    const [x, y] = this.leds ?? leden(this.z - 2.5);
    if (i === stor) s.x = klam((x - this.x) * 1.3, -1, 1);
    if (i === liten) s.z = -klam((y - this.y) * 1.3 + 0.12, -1, 1);
    return s;
  }
}
