import { INST } from '../installningar';
import type { Mal } from './bana';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Lakritssnöret. Den lilla sitter i en ögla mitt på snöret och siktar med spaken, och den stora tar änden i munnen och backar.
 * I muren framför dem öppnas och stängs luckor. Den stora släpper när luckan är öppen, och då flyger den lilla igenom och biter av snöret som håller uppe grinden.
 * Den första muren har en lucka rakt fram som öppnas och stängs. Den andra har ett hål som åker fram och tillbaka hela tiden:
 * där siktar den lilla på en plats i dess väg, och den stora släpper så att de möts. Vid ändarna vänder hålet, och där är det lättast.
 * Är det stängt studsar den lilla mjukt tillbaka på samma sida. För varje miss är luckan öppen längre, och hålet åker saktare och behöver inte träffas lika rätt.
 */
const F = INST.fabrik.lakrits, DT = INST.steg;
type H = 0 | 1;
export interface Lakritsdata {
  topp: number;
  steg: { /** Mitt emellan de två stolparna. */ x: number; z: number; mur: number; /** Luckornas mitt i sidled. */ luckor: number[]; /** Så långt åt var sida åker hålet. Utan är det en lucka som öppnas och stängs. */ aker?: number; /** Där den lilla landar. */ till: number; /** Grindens mitt och halva bredd. */ grind: number; b: number; /** Kilen där snöret som håller uppe grinden sitter, bakom muren. */ kil: [x: number, z: number] }[];
}
/** Hålet i muren: halva bredden, nederkanten och överkanten, räknat från golvet. */
export const HAL = { b: 0.86, ner: 0.45, upp: 1.85 };
/** Så långt bakom öglan och så långt åt sidan den stora står när den backar, så att både snöret och nosen syns. Så långt bakom stolparna hänger öglan. */
export const BAK = 2.35, SIDA = 1.35, OGLA = 0.45;
/** En ny gång hos ett snöre: vem som sitter i öglan, hur spänt det är och vart det siktar. */
const nytt = () => ({ vem: null as H | null, drag: 0, fart: 0, halls: false, sikt: 0, vantat: 0 });
export class Lakritsen implements Tillagg {
  readonly snoren;
  /** Grinden vid varje mur: 0 är stängd och 1 är öppen. */
  readonly ute: number[];
  /** Hur öppen varje lucka är, 0–1, för bilden. */
  readonly luckor: number[][];
  readonly missar: number[];
  /** Är snöret till grinden avbitet? */
  readonly loss: boolean[];
  /** Den som flyger: genom vilken mur, om den träffar och vilken lucka. */
  flykt: { n: number; i: H; lucka: number; traff: boolean; t: number } | null = null;
  /** Hur långt remmen med hålet har kommit, i radianer. */
  varv = 0;
  /** Skulle ett släpp just nu leda igenom hålet? Då klingar det till. */
  private rakt = false;
  /** Sekunder sedan det senaste släppet och den senaste träffen i muren, för bilden. */
  readonly sedan = { slapp: 99, duns: 99 };
  private tid = 0;
  private grindar;
  /** Luckornas kroppar. Ingen hoppar igenom på egen hand, inte ens när de är öppna. */
  private lock;
  readonly E: H;
  readonly K: H;
  constructor(private rum: Rum, readonly d: Lakritsdata) {
    const { bygg, v } = rum;
    this.E = v.med('skall') as H;
    this.K = v.med('klibb') as H;
    this.snoren = d.steg.map(nytt);
    this.ute = d.steg.map((_, n) => +bygg.lost(this.id(n)));
    this.luckor = d.steg.map((q) => q.luckor.map(() => 0));
    this.loss = this.ute.map(Boolean);
    this.missar = d.steg.map(() => 0);
    for (const q of d.steg) for (const s of [-1, 1]) bygg.rund(q.x + s * STOLPE, d.topp + 1.5, q.z, 0.24, 1.5, true);
    this.grindar = d.steg.map((q, n) => { const g = bygg.block({ x: q.grind, topp: d.topp + 5, z: q.mur, b: q.b * 2, h: 5.5, d: 0.7, typ: 'mur' }); g.form.setEnabled(!this.ute[n]); return g; });
    this.lock = d.steg.map((q) => q.luckor.map((x) => bygg.block({ x, topp: d.topp + HAL.upp, z: q.mur, b: (HAL.b + (q.aker ?? 0)) * 2, h: HAL.upp - HAL.ner, d: 0.4, typ: 'hylla' })));
  }
  private id = (n: number) => `lak${n + 1}`;
  /** Är hunden förbi muren? */
  over = (n: number, h: { z: number }) => h.z < this.d.steg[n].mur - 0.3;
  private hjalp = (n: number) => Math.min(INST.fabrik.mest, this.missar[n]);
  private oppen = (n: number) => F.oppen + this.hjalp(n) * F.latt.oppen;
  /** Hur många sekunder det är kvar tills luckan öppnas (positivt) eller hur länge den har varit öppen (negativt, eller noll). */
  tills(n: number, k: number) {
    if (this.d.steg[n].aker) return 0;
    const antal = this.d.steg[n].luckor.length, tur = this.oppen(n) + F.stangd, hela = tur * antal, t = (((this.tid - k * tur) % hela) + hela) % hela;
    return t < this.oppen(n) ? -t : hela - t;
  }
  arOppen = (n: number, k: number) => this.tills(n, k) <= 0;
  /** Hur nära det är att luckan öppnas, 0–1. Lamporna ovanför fylls så. */
  lampa(n: number, k: number) {
    const q = this.tills(n, k);
    return q <= 0 ? 1 : Math.max(0, 1 - q / F.stangd);
  }
  private period = (n: number) => F.hal.tid * (1 + this.hjalp(n) * F.latt.tid);
  /** Så långt från mitten är hålet, eller kommer det att vara om så här många sekunder. */
  halet(n: number, om = 0) {
    return Math.sin(this.varv + (om * 2 * Math.PI) / this.period(n)) * (this.d.steg[n].aker ?? 0);
  }
  /** Så långt ifrån siktet är hålet när den lilla är framme vid muren, om den stora släpper nu. */
  private bredvid = (n: number) => Math.abs(this.halet(n, F.flyg.tid * this.andel(n)) - this.snoren[n].sikt);
  /** Kommer den lilla igenom om den stora släpper nu? En lucka räknas om den är öppen någon gång från släppet tills den lilla är framme. */
  gar(n: number) {
    return this.d.steg[n].aker ? this.bredvid(n) < F.hal.nara + this.hjalp(n) * F.latt.nara : this.tills(n, 0) <= F.flyg.tid * this.andel(n) + 0.05;
  }
  /** Där öglan är. Den dras bakåt, och åt andra hållet mot dit den siktar. */
  ogla(n: number): P3 {
    const { x, z, mur } = this.d.steg[n], q = this.snoren[n], bak = OGLA + Math.max(0, q.drag) * F.drag;
    return [x - (q.sikt * bak) / (z - mur + 0.4), this.d.topp + 0.4 + Math.max(0, -q.drag) * 0.4, z + bak + Math.min(0, q.drag) * 1.2];
  }
  /** Så stor del av flygturen är det fram till muren. */
  andel(n: number) {
    const { mur, till } = this.d.steg[n], z = this.ogla(n)[2];
    return (z - mur) / (z - till);
  }
  /** Där den stora står när den håller i änden. */
  dragarens(n: number): [number, number] {
    const [x, , z] = this.ogla(n);
    return [x + SIDA, z + BAK];
  }
  /** Så ligger den lösa änden på golvet. */
  anden(n: number): [number, number] {
    const { x, z } = this.d.steg[n];
    return [x + SIDA * 0.86, z + OGLA + BAK * 0.86];
  }
  handling(h: HundLage, i: H) {
    if (i !== this.E || this.flykt || Math.abs(h.y - this.d.topp) > 0.6) return null;
    const { steg, topp } = this.d, k = steg.findIndex((q, n) => !this.loss[n] && this.over(n, h) && Math.hypot(h.x - q.kil[0], h.z - q.kil[1]) < 1.5);
    if (k >= 0) return { typ: 'egen', id: `kil${k}`, bett: { x: steg[k].kil[0], z: steg[k].kil[1], y: topp + 0.45 } } as const;
    // Även när vännen redan har tagit tag i änden går det att sätta sig. Nästa snöre får vänta tills grinden är öppen för vännen.
    const n = steg.findIndex((q, m) => { if (m > 0 && !this.loss[m - 1]) return false; const [x, , z] = this.ogla(m); return !this.ute[m] && this.snoren[m].vem === null && !this.over(m, h) && (Math.hypot(h.x - q.x, h.z - q.z - OGLA) < 1.9 || Math.hypot(h.x - x, h.z - z) < 1.7); });
    return n < 0 ? null : ({ typ: 'egen', id: `ogla${n}` } as const);
  }
  gor(_h: HundLage, i: H, id: string) {
    const n = +id.at(-1)!;
    if (id.startsWith('kil') && !this.loss[n]) {
      const { kil: [x, z] } = this.d.steg[n];
      this.loss[n] = true;
      this.rum.bygg.hand('fabrik:snoretav', x, this.d.topp + 0.4, z, i);
      this.rum.bygg.framsteg();
    }
    if (!id.startsWith('ogla')) return;
    Object.assign(this.snoren[n], { vem: i, sikt: 0, vantat: 0 });
    this.rum.kasta(i, this.ogla(n), { hojd: 0.8, tid: 0.35 });
    this.rum.bygg.hand('fabrik:oglan', ...this.ogla(n), i);
    this.rum.bygg.framsteg();
  }
  styr(h: HundLage, i: H, s: Styrning) {
    const { rum, d } = this, n = this.snoren.findIndex((q) => q.vem === i);
    if (n >= 0) {
      const q = this.snoren[n], { x, z } = d.steg[n];
      if (s.hopp > 0 && (q.drag < 0.2 || !q.halls)) {
        q.vem = null;
        rum.kasta(i, [x - 2.4, d.topp, z + 1.4], { hojd: 0.7, tid: 0.4 });
        return true;
      }
      const ut = d.steg[n].aker ?? 0;
      q.sikt = Math.max(-ut, Math.min(ut, q.sikt + s.x * F.hal.sikte * DT));
      const [ox, y, oz] = this.ogla(n);
      // Har öglan flyttat sig medan hunden var på väg glider den ikapp.
      const f = Math.min(1, 0.3 / (Math.hypot(ox - h.x, y - h.y, oz - h.z) || 1));
      Object.assign(h, { x: h.x + (ox - h.x) * f, y: h.y + (y - h.y) * f, z: h.z + (oz - h.z) * f, vx: 0, vz: 0, vy: 0, ombord: 'oglan', paMarken: false });
      const mot = Math.PI - Math.atan2(q.sikt, z - d.steg[n].mur) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(mot), Math.cos(mot)) * Math.min(1, DT * 9);
      return true;
    }
    if (i !== this.K || !h.fast.startsWith('lakrits')) return false;
    const m = +h.fast.at(-1)!, q = this.snoren[m];
    q.halls = true;
    if (!s.hallerFormaga) {
      this.slapp(m);
      h.fast = '';
      return false;
    }
    // Den backar av sig själv, fortare med spaken bakåt och trögare ju mer det spänner.
    const forr = q.drag;
    q.drag = Math.min(1, q.drag + ((0.7 + Math.max(0, s.z) * 0.6) * (1.25 - q.drag * 0.55) * DT) / F.tid);
    if (forr < 1 && q.drag >= 1) rum.bygg.hand('fabrik:lakspand', h.x, h.y + 0.5, h.z, i);
    const [x, z] = this.dragarens(m);
    h.x += (x - h.x) * Math.min(1, DT * 9);
    h.z += (z - h.z) * Math.min(1, DT * 9);
    const mot = Math.atan2(-SIDA, -BAK) - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(mot), Math.cos(mot)) * Math.min(1, DT * 10);
    Object.assign(h, { vx: 0, vz: q.drag < 1 ? 2.4 : 0, vy: 0, paMarken: true, mun: true, fast: `lakrits${m}`, hallerFormaga: true });
    return true;
  }
  private slapp(n: number) {
    const { rum, d } = this, q = this.snoren[n], g = d.steg[n], i = q.vem, spant = q.drag > Math.max(0.25, F.racker - this.hjalp(n) * F.latt.spant);
    Object.assign(q, { halls: false, fart: -9 - q.drag * 14 });
    this.sedan.slapp = 0;
    rum.bygg.hand('fabrik:lakslapp', g.x, d.topp + 0.7, g.z, this.K, +spant);
    if (i === null) return;
    q.vem = null;
    // Släppte hon för tidigt räknas det också.
    if (!spant) {
      this.missar[n]++;
      return rum.kasta(i, [g.x - 1.9, d.topp, g.z + 1.6], { hojd: 0.8, tid: 0.45 });
    }
    const fram = this.andel(n), traff = this.gar(n), x = g.x + (traff ? this.halet(n, F.flyg.tid * fram) : q.sikt);
    this.flykt = { n, i, lucka: 0, traff, t: 0 };
    if (traff) this.lock[n][0].form.setEnabled(false);
    // Genom luckan rakt på andra sidan, annars bara fram till muren.
    const [ox] = this.ogla(n);
    if (traff) rum.kasta(i, [ox + (x - ox) / fram, d.topp, g.till], F.flyg);
    else rum.kasta(i, [x, d.topp + 1.3, g.mur + 0.75], { hojd: 0.5, tid: F.flyg.tid * fram });
    rum.bygg.framsteg();
  }
  steg() {
    const { rum, d, sedan } = this, { v, bygg } = rum;
    sedan.slapp += DT;
    sedan.duns += DT;
    const fl = this.flykt, nu = d.steg.map((q, n) => q.luckor.map((_, k) => this.arOppen(n, k)));
    // Klockan väntar inte på någon, men luckan stängs aldrig framför nosen på den som är på väg igenom.
    this.tid += DT;
    d.steg.forEach((q, n) => {
      if (!q.aker || this.ute[n] >= 1) return;
      this.varv += (2 * Math.PI * DT) / this.period(n);
      const forr = this.rakt, { halls, drag, vem } = this.snoren[n];
      this.rakt = vem !== null && halls && drag > F.racker && this.gar(n);
      if (this.rakt && !forr) bygg.hand('fabrik:luckoppnas', q.x + this.halet(n), d.topp + 1.3, q.mur, undefined, 0);
    });
    if (fl) {
      fl.t += DT;
      if (!rum.flyger(fl.i)) {
        this.flykt = null;
        this.lock[fl.n][fl.lucka].form.setEnabled(true);
        const h = v.hundar[fl.i], g = d.steg[fl.n];
        if (fl.traff) {
          bygg.hand('fabrik:igenom', h.x, d.topp + 0.2, h.z, fl.i);
        } else {
          sedan.duns = 0;
          this.missar[fl.n]++;
          bygg.hand('fabrik:luckduns', h.x, h.y, h.z, fl.i);
          rum.kasta(fl.i, [g.x + (h.x - g.x) * 0.5 - (Math.abs(h.x - g.x) < 1 ? 1.9 : 0), d.topp, g.z - 1.7], F.studs);
        }
      }
    }
    d.steg.forEach((g, n) => {
      const nara = v.hundar.some((h) => h.z < g.z + 14 && h.z > g.till - 9);
      g.luckor.forEach((x, k) => {
        const vill = +(this.arOppen(n, k) || (this.flykt?.traff === true && this.flykt.n === n && this.flykt.lucka === k)), l = this.luckor[n];
        l[k] += Math.max(-DT * 9, Math.min(DT * 11, vill - l[k]));
        if (nara && this.ute[n] < 1 && this.arOppen(n, k) !== nu[n][k]) bygg.hand(nu[n][k] ? 'fabrik:luckstangs' : 'fabrik:luckoppnas', x, d.topp + 1.3, g.mur, undefined, k);
      });
      const q = this.snoren[n], k = v.hundar[this.K];
      if (q.halls && k.fast !== `lakrits${n}`) q.halls = false;
      if (!q.halls) {
        q.fart += (-q.drag * 380 - q.fart * 7) * DT;
        q.drag = Math.max(-0.5, Math.min(1, q.drag + q.fart * DT));
        if (Math.abs(q.drag) < 0.002 && Math.abs(q.fart) < 0.05) q.drag = q.fart = 0;
      }
      if (this.ute[n] >= 1 || !this.loss[n]) return;
      if (this.ute[n] === 0) bygg.hand('fabrik:lakgrind', g.grind, d.topp + 0.6, g.mur);
      this.ute[n] = Math.min(1, this.ute[n] + DT / F.grind);
      if (this.ute[n] < 1) return;
      this.grindar[n].form.setEnabled(false);
      bygg.framsteg();
    });
  }
  grepp() {
    return this.d.steg.flatMap((_, n) => {
      const q = this.snoren[n], [x, , z] = this.ogla(n), [ax, az] = this.anden(n);
      return this.ute[n] >= 1 || (!q.halls && Math.hypot(q.drag, q.fart / 20) > 0.05) ? [] : [{ id: `lakrits${n}`, x: ax, z: az, r: -3.9, mun: [x, z] as const }];
    });
  }
  glider(): Glid[] {
    return [[this.ute, ['0', '1']], [this, ['varv']], ...this.luckor.map((q): Glid => [q, q.map((_, k) => `${k}`)]), ...this.snoren.map((q): Glid => [q, ['drag', 'sikt']]), ...medKlocka(this.sedan, ['slapp', 'duns'])];
  }
  losta() {
    return this.ute.flatMap((q, n) => (q >= 1 ? [this.id(n)] : []));
  }
  runt(): [number, number, number][] {
    return this.d.steg.flatMap((q) => [-1, 1].map((s): [number, number, number] => [q.x + s * STOLPE, q.z, 0.24]));
  }

  // ---------- Datorns hund och tassarna på marken ----------
  mal(n: number, i: H): Mal {
    const g = this.d.steg[n], h = this.rum.v.hundar[i], q = this.snoren[n], [ax, az] = this.anden(n);
    if (h.ombord || this.flykt?.i === i) return { x: h.x, z: h.z };
    if (i === this.E) return this.over(n, h) ? { x: g.kil[0] + (h.x < g.kil[0] ? -0.9 : 0.9), z: g.kil[1] + 0.35, nara: 0.45, gor: this.loss[n] ? undefined : 'skall' } : q.halls ? { x: this.ogla(n)[0] - 0.9, z: this.ogla(n)[2], nara: 0.4, gor: 'skall' } : { x: g.x - 0.5, z: g.z + OGLA + 0.7, nara: 0.5, gor: 'skall' };
    // Den stora väntar bredvid änden tills vännen sitter i öglan.
    return q.vem === null ? { x: ax + 1.5, z: az + 0.9, nara: 0.5 } : { x: ax + 0.25, z: az + 0.4, nara: 0.35, gor: 'hall' };
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const n = this.snoren.findIndex((q) => q.vem === i || (q.halls && i === this.K));
    if (n < 0) return null;
    const q = this.snoren[n], g = this.d.steg[n];
    if (i === this.E) {
      // Den siktar nära platsen där hålet vänder och håller kvar siktet där, så att vännen bara har en sak att vänta på.
      const x = g.aker ? (this.missar[n] % 2 ? -1 : 1) * (g.aker - 0.6) - q.sikt : 0;
      return { ...s, x: Math.abs(x) > 0.15 ? Math.max(-1, Math.min(1, x)) : 0, z: 0, hopp: 0, formaga: 0 };
    }
    q.vantat += DT;
    const t = this.tills(n, 0), bra = g.aker ? this.bredvid(n) < 0.5 : t <= 0 ? -t < this.oppen(n) - 0.2 : t < 0.2;
    // Håller vännen aldrig siktet stilla släpper den ändå till slut, och då blir det lättare.
    return { ...s, x: 0, z: 0.6, hopp: 0, hallerFormaga: q.vem !== null && !(q.drag >= 1 && (bra || q.vantat > 9)) };
  }
}
/** Så långt från mitten står stolparna. */
export const STOLPE = 1.45;
