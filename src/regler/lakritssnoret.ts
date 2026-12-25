import { INST } from '../installningar';
import type { Mal } from './bana';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Lakritssnöret. Den lilla sitter i en ögla mitt på snöret och siktar med spaken, och den stora håller änden i svansen och backar.
 * I muren framför dem öppnas och stängs luckor. Den stora släpper när luckan är öppen, och då flyger den lilla igenom och öppnar grinden inifrån.
 * Den första muren har en lucka rakt fram. Den andra har två som turas om, och de är öppna kortare tid.
 * Är luckan stängd studsar den lilla mjukt tillbaka på samma sida.
 */
const F = INST.fabrik.lakrits, DT = INST.steg;
type H = 0 | 1;
export interface Lakritsdata {
  topp: number;
  steg: { /** Mitt emellan de två stolparna. */ x: number; z: number; mur: number; /** Luckornas mitt i sidled. */ luckor: number[]; /** Där den lilla landar. */ till: number; /** Grindens mitt och halva bredd. */ grind: number; b: number }[];
}
/** Hålet i muren: halva bredden, nederkanten och överkanten, räknat från golvet. */
export const HAL = { b: 0.86, ner: 0.45, upp: 1.85 };
/** Så långt bakom öglan den stora håller, och så långt bakom stolparna öglan hänger. */
export const SVANS = 2.3, OGLA = 0.45;
/** En ny gång hos ett snöre: vem som sitter i öglan, hur spänt det är och vart det siktar. */
const nytt = () => ({ vem: null as H | null, drag: 0, fart: 0, halls: false, sikt: 0, vantat: 0 });
export class Lakritsen implements Tillagg {
  readonly snoren;
  /** Grinden vid varje mur: 0 är stängd och 1 är öppen. */
  readonly ute: number[];
  /** Hur öppen varje lucka är, 0–1, för bilden. */
  readonly luckor: number[][];
  readonly missar: number[];
  /** Den som flyger: genom vilken mur, om den träffar och vilken lucka. */
  flykt: { n: number; i: H; lucka: number; traff: boolean; t: number } | null = null;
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
    this.missar = d.steg.map(() => 0);
    for (const q of d.steg) for (const s of [-1, 1]) bygg.rund(q.x + s * STOLPE, d.topp + 1.5, q.z, 0.24, 1.5, true);
    this.grindar = d.steg.map((q, n) => { const g = bygg.block({ x: q.grind, topp: d.topp + 5, z: q.mur, b: q.b * 2, h: 5.5, d: 0.7, typ: 'mur' }); g.form.setEnabled(!this.ute[n]); return g; });
    this.lock = d.steg.map((q) => q.luckor.map((x) => bygg.block({ x, topp: d.topp + HAL.upp, z: q.mur, b: HAL.b * 2, h: HAL.upp - HAL.ner, d: 0.4, typ: 'hylla' })));
  }
  private id = (n: number) => `lak${n + 1}`;
  /** Är hunden förbi muren? */
  over = (n: number, h: { z: number }) => h.z < this.d.steg[n].mur - 0.3;
  private oppen = (n: number) => F.oppen[n] + Math.min(3, this.missar[n]) * F.latt.oppen;
  /** Hur många sekunder det är kvar tills luckan öppnas (positivt) eller hur länge den har varit öppen (negativt, eller noll). */
  tills(n: number, k: number) {
    const antal = this.d.steg[n].luckor.length, tur = this.oppen(n) + F.stangd[n], hela = tur * antal, t = (((this.tid - k * tur) % hela) + hela) % hela;
    return t < this.oppen(n) ? -t : hela - t;
  }
  arOppen = (n: number, k: number) => this.tills(n, k) <= 0;
  /** Hur nära det är att luckan öppnas, 0–1. Lamporna ovanför fylls så. */
  lampa(n: number, k: number) {
    const q = this.tills(n, k);
    return q <= 0 ? 1 : Math.max(0, 1 - q / F.stangd[n]);
  }
  /** Luckan som siktet pekar på, eller -1. */
  siktad(n: number) {
    const { luckor, x } = this.d.steg[n], nara = F.sikt.nara + Math.min(3, this.missar[n]) * F.latt.sikt, { sikt } = this.snoren[n];
    if (luckor.length < 2) return 0;
    let bast = -1;
    luckor.forEach((l, k) => { const a = Math.abs(l - x - sikt); if (a < nara && (bast < 0 || a < Math.abs(luckor[bast] - x - sikt))) bast = k; });
    return bast;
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
    return [x, z + SVANS];
  }
  handling(h: HundLage, i: H) {
    if (i !== this.E || this.flykt) return null;
    const n = this.d.steg.findIndex((q, k) => !this.ute[k] && this.snoren[k].vem === null && !this.snoren[k].halls && Math.abs(h.y - this.d.topp) < 0.6 && !this.over(k, h) && Math.hypot(h.x - q.x, h.z - q.z - OGLA) < 1.9);
    return n < 0 ? null : ({ typ: 'egen', id: `ogla${n}` } as const);
  }
  gor(_h: HundLage, i: H, id: string) {
    if (!id.startsWith('ogla')) return;
    const n = +id.at(-1)!;
    Object.assign(this.snoren[n], { vem: i, sikt: 0, vantat: 0 });
    this.rum.kasta(i, this.ogla(n), { hojd: 0.8, tid: 0.35 });
    this.rum.bygg.hand('fabrik:oglan', ...this.ogla(n), i);
    this.rum.bygg.framsteg();
  }
  styr(h: HundLage, i: H, s: Styrning) {
    const { rum, d } = this, n = this.snoren.findIndex((q) => q.vem === i);
    if (n >= 0) {
      const q = this.snoren[n], { x, z } = d.steg[n];
      if (s.hopp > 0 && q.drag < 0.2) {
        q.vem = null;
        rum.kasta(i, [x + 2.4, d.topp, z + 1.4], { hojd: 0.7, tid: 0.4 });
        return true;
      }
      if (d.steg[n].luckor.length > 1) q.sikt = Math.max(-F.sikt.ut, Math.min(F.sikt.ut, q.sikt + s.x * F.sikt.fart * DT));
      const [ox, y, oz] = this.ogla(n);
      Object.assign(h, { x: ox, y, z: oz, vx: 0, vz: 0, vy: 0, ombord: 'oglan', paMarken: false });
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
    h.vinkel += Math.atan2(Math.sin(-h.vinkel), Math.cos(-h.vinkel)) * Math.min(1, DT * 10);
    Object.assign(h, { vx: 0, vz: q.drag < 1 ? 2.4 : 0, vy: 0, paMarken: true, fast: `lakrits${m}`, hallerFormaga: true });
    return true;
  }
  private slapp(n: number) {
    const { rum, d } = this, q = this.snoren[n], g = d.steg[n], i = q.vem, spant = q.drag > F.racker;
    Object.assign(q, { halls: false, fart: -9 - q.drag * 14 });
    this.sedan.slapp = 0;
    rum.bygg.hand('fabrik:lakslapp', g.x, d.topp + 0.7, g.z, this.K, +spant);
    if (i === null) return;
    q.vem = null;
    if (!spant) return rum.kasta(i, [g.x + 1.9, d.topp, g.z + 1.6], { hojd: 0.8, tid: 0.45 });
    // Luckan räknas om den är öppen någon gång från släppet tills den lilla är framme vid muren.
    const k = this.siktad(n), fram = this.andel(n), traff = k >= 0 && this.tills(n, k) <= F.flyg.tid * fram + 0.05, x = k >= 0 ? g.luckor[k] : g.x + q.sikt;
    this.flykt = { n, i, lucka: k, traff, t: 0 };
    if (traff) this.lock[n][k].form.setEnabled(false);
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
    if (fl) {
      fl.t += DT;
      if (!rum.flyger(fl.i)) {
        this.flykt = null;
        this.lock[fl.n][Math.max(0, fl.lucka)].form.setEnabled(true);
        const h = v.hundar[fl.i], g = d.steg[fl.n];
        if (fl.traff) {
          bygg.hand('fabrik:igenom', h.x, d.topp + 0.2, h.z, fl.i);
          this.missar[fl.n] = 0;
        } else {
          sedan.duns = 0;
          this.missar[fl.n]++;
          bygg.hand('fabrik:luckduns', h.x, h.y, h.z, fl.i);
          rum.kasta(fl.i, [g.x + (h.x - g.x) * 0.5 + (Math.abs(h.x - g.x) < 1 ? 1.9 : 0), d.topp, g.z - 1.7], F.studs);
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
      if (this.ute[n] >= 1 || (this.ute[n] === 0 && !(rum.drivs(this.id(n)) && this.over(n, v.hundar[this.E])))) return;
      if (this.ute[n] === 0) bygg.hand('fabrik:lakgrind', g.grind, d.topp + 0.6, g.mur);
      this.ute[n] = Math.min(1, this.ute[n] + DT / F.grind);
      if (this.ute[n] < 1) return;
      this.grindar[n].form.setEnabled(false);
      bygg.framsteg();
    });
  }
  grepp() {
    return this.d.steg.flatMap((g, n) => {
      const q = this.snoren[n];
      return this.ute[n] >= 1 || (!q.halls && Math.hypot(q.drag, q.fart / 20) > 0.05) ? [] : [{ id: `lakrits${n}`, x: this.ogla(n)[0], z: g.z + OGLA + SVANS - 0.6 }];
    });
  }
  losta() {
    return this.ute.flatMap((q, n) => (q >= 1 ? [this.id(n)] : []));
  }
  runt(): [number, number, number][] {
    return this.d.steg.flatMap((q) => [-1, 1].map((s): [number, number, number] => [q.x + s * STOLPE, q.z, 0.24]));
  }

  // ---------- Datorns hund och tassarna på marken ----------
  mal(n: number, i: H): Mal {
    const g = this.d.steg[n], h = this.rum.v.hundar[i], q = this.snoren[n];
    if (h.ombord || this.flykt?.i === i) return { x: h.x, z: h.z };
    if (i === this.E) return q.halls ? { x: g.x + 2.4, z: g.z + 1.6, nara: 0.5 } : { x: g.x, z: g.z + OGLA + 0.7, nara: 0.5, gor: 'skall' };
    // Den stora väntar bredvid tills vännen sitter i öglan.
    return q.vem === null ? { x: g.x - 1.9, z: g.z + 3.4, nara: 0.5 } : { x: g.x, z: g.z + OGLA + SVANS + 0.4, nara: 0.5, gor: 'hall' };
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const n = this.snoren.findIndex((q) => q.vem === i || (q.halls && i === this.K));
    if (n < 0) return null;
    const q = this.snoren[n], g = this.d.steg[n];
    if (i === this.E) {
      // Den siktar på en lucka och håller kvar siktet där, så att vännen vet vilken det gäller.
      const x = g.luckor[g.luckor.length > 1 ? this.missar[n] % 2 : 0] - g.x - q.sikt;
      return { ...s, x: g.luckor.length > 1 && Math.abs(x) > 0.15 ? Math.max(-1, Math.min(1, x)) : 0, z: 0, hopp: 0, formaga: 0 };
    }
    q.vantat += DT;
    const k = this.siktad(n), t = k < 0 ? 9 : this.tills(n, k), bra = k >= 0 && (t <= 0 ? -t < this.oppen(n) - 0.2 : t < 0.2);
    // Siktar vännen aldrig rätt släpper den ändå till slut, och då blir siktet lättare.
    return { ...s, x: 0, z: 0.6, hopp: 0, hallerFormaga: q.vem !== null && !(q.drag >= 1 && (bra || q.vantat > 9)) };
  }
}
/** Så långt från mitten står stolparna. */
export const STOLPE = 1.45;
