import { INST } from '../installningar';
import type { Mal } from './bana';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import type { Isflack } from './isflackar';
import type { Slaprepet } from './slaprepet';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Isplätten där snögubbens huvud rullar fram och tillbaka. Det har ramlat av, och det rullar som ett hjul från den ena snövallen till den andra.
 * De har var sin ände av ett rep i munnen, så de måste springa ut samtidigt: den som far i väg ensam dras tillbaka. Repet släpar efter dem, och det måste också komma förbi.
 * Rullar huvudet på en hund eller på repet fastnar de båda på det, följer med runt och kastas tillbaka i snön. Huvudet rullar lite långsammare för varje gång.
 * När båda är över flyger huvudet hem till kroppen.
 */
const DT = INST.steg, K = INST.fjall.kula;
export interface Kulbana {
  id: string;
  /** Fläcken som huvudet rullar över, samma som i `flackar`. */
  is: Isflack;
  /** Linjen som huvudet rullar längs, och hur högt isen ligger. */
  z: number;
  y: number;
  /** Så långt åt var sida är isen platt. Sedan kommer vallarna. */
  platt: number;
  /** Isens kant på den här sidan, och den på andra sidan. Bortom den är man över. */
  hit: number;
  bort: number;
  /** Där hundarna ställer sig, den lilla först. */
  spar: [liten: number, stor: number];
  /** Pinnarna i snön där repets två öglor hänger tills hundarna tar dem i munnen, den lillas först. */
  pinnar: [P3, P3];
  /** Kroppen, som har sjunkit ner i snön till axlarna, och hur högt upp halsen är. */
  kropp: { x: number; z: number; r: number; h: number };
  /** Den låga drivan vid kanten av klyftan, där den som kommer för fort får stopp. */
  driva: { x: [number, number]; z: [number, number]; h: number };
}
/** Var huvudet är: mitten, åt vilket håll det är på väg och hur långt det har snurrat, som ett hjul sett från kameran. */
export interface Rullage { x: number; y: number; z: number; dir: -1 | 1; vrid: number }

const R = K.vall - K.r, L = R * K.upp, SVING = (Math.PI * L) / K.fart;
/** Tiden från den ena vallen till den andra. */
export const halvvarv = (d: Kulbana) => SVING + (2 * d.platt) / K.fart;
/** Så högt är huvudets mitt när det sitter på kroppen. */
export const HALS = (d: Kulbana): P3 => [d.kropp.x, d.y + d.kropp.h + K.r * 0.82, d.kropp.z];

/** Var huvudet är vid en tid. Noll är högst upp på den vänstra vallen, och innan dess ramlar det ner dit från kroppen. En ren funktion, som reglerna, bilden, scenen och datorns hund läser. */
export function rullar(d: Kulbana, t: number): Rullage {
  if (t < 0) {
    const till = rullar(d, 0), f = klam(1 + t / K.faller, 0, 1), [x, y, z] = HALS(d), fran = Math.PI * 4;
    return { x: x + (till.x - x) * f, y: y + (till.y - y) * f + 4 * 1.5 * f * (1 - f), z: z + (till.z - z) * f, dir: 1, vrid: fran + (till.vrid - fran) * f };
  }
  const H = halvvarv(d), over = H - SVING;
  let q = t % (2 * H), sida = -1;
  if (q >= H) (q -= H), (sida = 1);
  // Först ner ur vallen, sedan över isen, och till sist upp i den andra vallen.
  const a = q < SVING / 2 ? K.upp * Math.cos((q * K.fart) / L) : q < SVING / 2 + over ? 0 : -K.upp * Math.sin(((q - SVING / 2 - over) * K.fart) / L);
  const flat = d.platt - klam(q - SVING / 2, 0, over) * K.fart, x = sida * (flat + R * Math.sin(a)), c = sida * (flat + R * a);
  return { x, y: d.y + K.vall - R * Math.cos(a), z: d.z, dir: -sida as -1 | 1, vrid: -c / K.r };
}
/** Så högt når snön i vallarna: som insidan av ett rör, och mjukt ner mot hörnen. */
export function vallhojd(d: Kulbana, x: number, z: number) {
  const u = Math.min(K.vall * 0.97, Math.abs(x - d.is.x) - d.platt), w = Math.abs(z - d.z);
  return u <= 0 ? 0 : (K.vall - Math.sqrt(K.vall * K.vall - u * u)) * (1 - mjuk(klam((w - 3.6) / 2.6, 0, 1)));
}

export class Kulan {
  /** Tiden på huvudets egen klocka, som går lite långsammare för varje träff. */
  tid = K.borjar;
  /** Båda är över. Då gäller varken huvudet eller repet längre. */
  lost: boolean;
  /** Sekunder sedan de kom över, medan huvudet flyger hem, och varifrån det flög. */
  hem = 0;
  hemfran: Rullage;
  /** Den som har åkt ut ensam och dras tillbaka av repet: varifrån och hur långt den har kommit. */
  readonly ryck: ({ z: number; f: number } | null)[] = [null, null];
  /** Så många gånger de har blivit träffade, och så många gånger i rad repet har dragit. */
  traffar = 0;
  ryckta = 0;
  /** De sitter fast på huvudet och åker med runt: hur länge, varifrån de kom och hur långt huvudet hade snurrat då. */
  fast: { t: number; fran: [P3, P3]; vrid: number } | null = null;
  /** Repet mellan dem. Sätts av `Fjallet`. */
  slap!: Slaprepet;
  /** Vännen är med ut på isen, så då håller inte repet emot. */
  readonly med = [false, false];
  trog = 1;
  /** Så länge har båda stått på sina platser. */
  private redo = 0;
  private vantat = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Kulbana, private skutt: Skuttare) {
    const { is, z, y, kropp, driva } = d;
    this.lost = bygg.lost(d.id);
    this.hem = this.lost ? 99 : 0;
    this.hemfran = rullar(d, this.tid);
    // Vallarna, där de är för branta för tassarna.
    for (const s of [-1, 1]) for (const [fran, halv] of [[1.3, 4.2], [2, 4.9], [3, 5.6]]) {
      const inne = d.platt + fran, ut = 14.2;
      bygg.block({ typ: 'osynlig', x: is.x + (s * (inne + ut)) / 2, z, b: ut - inne, d: halv * 2, topp: y + 3, h: 3.4 });
    }
    bygg.rund(kropp.x, y + kropp.h, kropp.z, kropp.r, kropp.h + 0.4, true);
    for (const [px, py, pz] of d.pinnar) bygg.rund(px, py + 1, pz, 0.08, 1, true);
    bygg.block({ typ: 'osynlig', x: (driva.x[0] + driva.x[1]) / 2, z: (driva.z[0] + driva.z[1]) / 2, b: driva.x[1] - driva.x[0], d: driva.z[0] - driva.z[1], topp: y + driva.h, h: driva.h + 0.4 });
  }
  /** Var huvudet är nu, även när det flyger hem eller sitter på kroppen. */
  nu(): Rullage {
    if (!this.lost) return rullar(this.d, this.tid);
    const f = klam(this.hem / K.hem, 0, 1), a = this.hemfran, [x, y, z] = HALS(this.d), varv = Math.round(a.vrid / (2 * Math.PI)) * 2 * Math.PI, g = f * (1.2 - 0.2 * f);
    return { x: a.x + (x - a.x) * g, y: a.y + (y - a.y) * f + 4 * 3.4 * f * (1 - f), z: a.z + (z - a.z) * g, dir: a.dir, vrid: a.vrid + (varv - a.dir * 2 * Math.PI - a.vrid) * f };
  }
  /** Sitter huvudet på plats igen? */
  get hemma() {
    return this.lost && this.hem >= K.hem;
  }
  private annan(i: 0 | 1) {
    return this.v.hundar[i ? 0 : 1];
  }
  /** Är hunden på hitsidan, på isen eller över? */
  private var(h: { z: number }) {
    return h.z > this.d.hit ? 'hit' : h.z > this.d.bort ? 'isen' : 'over';
  }

  // ---------- Så flyttas hundarna ----------
  /** Där en hund sitter på huvudet: på sidan som vetter mot kameran, och den far runt när det rullar. */
  private sitter(i: 0 | 1, q: Rullage): P3 {
    const a = (this.v.typer[i].storlek === 'liten' ? Math.PI : 0) + 0.6 + q.vrid - this.fast!.vrid, ut = K.r * K.sitter;
    return [q.x + Math.cos(a) * ut, q.y + Math.sin(a) * ut, q.z + Math.sqrt(K.r * K.r - ut * ut)];
  }
  styr(h: HundLage, i: 0 | 1): boolean {
    if (this.fast && h.ombord === 'kulan') {
      const { t, fran } = this.fast, f = klam(t / K.dras, 0, 1), g = mjuk(f), p = this.sitter(i, rullar(this.d, this.tid)), a = fran[i];
      // Den som redan är förbi dras tillbaka över huvudet, aldrig igenom det.
      const [x, y, z] = [0, 1, 2].map((k) => a[k] + (p[k] - a[k]) * g + (k === 1 ? 4 * f * (1 - f) * (a[2] < this.d.z ? 3 : 0.5) : 0));
      Object.assign(h, { vx: (x - h.x) / DT, vy: (y - h.y) / DT, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
      return true;
    }
    const q = this.ryck[i];
    if (!q) return false;
    // Repet drar den i munnen tillbaka upp i snön, så den far runt med nosen mot vännen.
    vand(h, Math.atan2(this.annan(i).x - h.x, Math.max(2, this.annan(i).z - h.z)), 14);
    q.f = Math.min(1, q.f + DT / K.ryck);
    const z = q.z + (this.d.hit + 1.5 - q.z) * (1 - (1 - q.f) ** 2);
    Object.assign(h, { vx: 0, vz: (z - h.z) / DT, vy: 0, z, y: this.d.y + 4 * 0.22 * q.f * (1 - q.f), paMarken: q.f >= 1, fast: '', ombord: q.f < 1 ? 'ryck' : '' });
    if (q.f >= 1) (this.ryck[i] = null), (h.vz = 0);
    return true;
  }
  /** Huvudet rullade på en av dem eller på repet. De sitter ihop, så båda följer med. */
  private fastnar(q: Rullage) {
    const { hundar } = this.v;
    this.traffar++;
    this.trog = Math.min(K.lugn[1], this.trog * K.lugn[0]);
    this.fast = { t: 0, vrid: q.vrid, fran: hundar.map((h): P3 => [h.x, h.y, h.z]) as [P3, P3] };
    for (const h of hundar) if (!h.bubbla) Object.assign(h, { ombord: 'kulan', paMarken: false, fast: '' });
    this.ryck.fill(null);
    this.bygg.hand('fjall:fastnar', q.x, q.y - K.r + 0.6, q.z);
  }
  /** Tillbaka i snön där de började, var och en på sin plats. */
  private slapper() {
    const { d } = this;
    this.fast = null;
    this.v.hundar.forEach((h, k) => {
      const i = k as 0 | 1;
      if (h.ombord !== 'kulan') return;
      h.ombord = '';
      this.bygg.hand('fjall:kastas', h.x, h.y, h.z, i);
      this.skutt.ivag(h, i, [d.spar[this.v.typer[i].storlek === 'liten' ? 0 : 1], d.y, d.hit + 2], K.kast[0], K.kast[1], 1, () => this.bygg.hand('fjall:snohund', h.x, h.y, h.z, i));
    });
    const [a, b] = [0, 1].map((n) => { const h = this.v.hundar[this.slap.hund(n as 0 | 1)]; return [h.x, h.z] as [number, number]; });
    this.slap.lagg(a, b);
  }
  private dras(h: HundLage, i: 0 | 1) {
    this.ryckta++;
    this.ryck[i] = { z: h.z, f: 0 };
    this.bygg.hand('fjall:rycks', h.x, h.y + 0.5, h.z, i);
  }
  steg() {
    const { d } = this, { hundar } = this.v;
    if (this.lost) {
      const fore = this.hem;
      this.hem += DT;
      if (fore < K.hem && this.hem >= K.hem) { const [x, y, z] = HALS(d); this.bygg.hand('fjall:hemma', x, y, z); }
      return;
    }
    this.redo = hundar.every((h, i) => { const m = this.mal(i as 0 | 1); return Math.hypot(h.x - m.x, h.z - m.z) < 0.7; }) ? this.redo + DT : 0;
    // Den som står och väntar länge på rätt ögonblick får också hjälp, inte bara den som har provat.
    this.vantat = hundar.every((h) => this.var(h) === 'hit' && h.z < d.hit + 4) ? this.vantat + DT : 0;
    if (this.vantat > K.vantar) (this.vantat = 0), (this.trog = Math.min(K.lugn[1], this.trog * K.lugn[0]));
    const forr = rullar(d, this.tid), q = rullar(d, (this.tid += DT / this.trog));
    if (forr.dir !== q.dir) this.bygg.hand('fjall:kulvander', q.x, q.y - K.r, q.z, undefined, +(q.x > 0));
    if (this.fast) {
      this.fast.t += DT;
      if (this.fast.t >= K.haller || hundar.every((h) => h.ombord !== 'kulan')) this.slapper();
      return;
    }
    const fri = (h: HundLage, i: number) => !this.skutt.nu[i as 0 | 1] && !this.ryck[i] && !h.bubbla && !h.ombord;
    // Repet ligger på isen, och uppe i vallarna är huvudet ovanför det.
    if (hundar.some((h, i) => fri(h, i) && Math.hypot(h.x - q.x, h.z - q.z) < K.traff) || (hundar.every((h, i) => fri(h, i) && this.slap.bar(i as 0 | 1)) && Math.abs(q.x - d.is.x) < d.platt + 0.5 && this.slap.ror(q.x, q.z, K.fangar))) return this.fastnar(q);
    hundar.forEach((h, k) => {
      const i = k as 0 | 1, o = this.annan(i), var_ = this.var(h);
      if (!fri(h, i)) return;
      if (var_ === 'hit') this.med[i] = false;
      // Den som är på väg ut räknas också, och har de missat varandra två gånger får den komma lite senare.
      else if (o.z < d.hit + 0.1 || (o.vz < -3 && o.z < d.hit + (this.ryckta < 2 ? 1.6 : 3.2))) this.med[i] = true;
      // Stannade vännen vid kanten tar repet slut, och då drar det tillbaka den som är längst fram.
      if (var_ !== 'hit' && h.z > d.bort - 3 && h.z < o.z && this.slap.spann > INST.fjall.slap.langd + 0.8) return this.dras(h, i);
      if (var_ === 'over') return void (this.med[i] = true);
      if (this.med[i] || h.z < d.z || h.vz > -1 || (h.z > d.hit - K.slak && this.slap.spann < INST.fjall.slap.langd + 0.5)) return;
      this.dras(h, i);
    });
    if (hundar.every((h) => this.var(h) === 'isen')) this.ryckta = 0;
    if (!hundar.every((h, i) => this.var(h) === 'over' && h.paMarken && !this.skutt.nu[i as 0 | 1])) return;
    this.lost = true;
    this.hemfran = q;
    this.bygg.framsteg();
    this.bygg.hand('fjall:badaover', 0, d.y + 1, d.bort);
  }

  // ---------- Datorns hund ----------
  /** Hinner båda över, med repet efter sig, om de springer ut nu? Huvudet får inte vara på väg mellan dem förrän hela repet är förbi. */
  frittRep(vanta = 0, marginal = 0.3) {
    const { d } = this, x = this.v.hundar.map((h) => h.x), z = Math.max(...this.v.hundar.map((h) => h.z));
    for (let t = 0; t < 3; t += 1 / 30) {
      const bort = z - d.hit, ute = Math.max(0, t - vanta - 0.07) * 7, zz = ute < bort ? z - ute : d.hit - (ute - bort) * 1.12, q = rullar(d, this.tid + t / this.trog);
      if (zz + K.slapar < d.z - K.fangar - marginal * 0.5) return true;
      if (zz < d.z + K.traff + marginal && q.x > Math.min(...x) - K.traff - marginal && q.x < Math.max(...x) + K.traff + marginal) return false;
    }
    return true;
  }
  /** Hinner en hund över utan att huvudet är där? Den springer rakt fram från z om `vanta` sekunder. */
  fritt(x: number, z: number, vanta = 0, marginal = 0.35) {
    for (let t = 0; t < 3; t += 1 / 30) {
      const bort = z - this.d.hit, ute = Math.max(0, t - vanta - 0.07) * 7, zz = ute < bort ? z - ute : this.d.hit - (ute - bort) * 1.12, q = rullar(this.d, this.tid + t / this.trog);
      if (zz < this.d.z - K.traff - marginal) return true;
      if (Math.hypot(x - q.x, zz - q.z) < K.traff + marginal) return false;
    }
    return true;
  }
  /** Platsen där hunden väntar på vännen, på den sida den är. Står vännen redan där tar den en annan. */
  mal(i: 0 | 1): Mal {
    const { d } = this, h = this.v.hundar[i], o = this.annan(i), liten = this.v.typer[i].storlek === 'liten', langst = INST.fjall.slap.langd - 2.2, vill = d.spar[liten ? 0 : 1];
    // Står vännen långt ut åt ena sidan kommer den närmare, så att repet räcker.
    const x = this.var(o) === 'hit' && o.z < d.hit + 3 ? klam(vill, o.x - langst, o.x + langst) : vill;
    if (this.var(h) === 'over') return { x: x * 1.3, z: d.bort - 0.95, nara: 0.5 };
    return { x: Math.abs(o.x - x) < 1.6 && this.var(o) === 'hit' ? o.x + (o.x > 0 ? -3.2 : 3.2) : x, z: d.hit + 1.5, nara: 0.35 };
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    if (this.lost) return null;
    // Den som har kommit bort till en vall bredvid isen är inte på väg över, den går tillbaka först.
    const paIsen = (q: HundLage) => { const var_ = this.var(q); return var_ === 'isen' && Math.abs(q.x - this.d.is.x) > this.d.platt + 0.4 ? 'hit' : var_; };
    const { d } = this, h = this.v.hundar[i], o = this.annan(i), plats = paIsen(h), fram = { ...s, x: 0, z: -1 };
    if (this.ryck[i] || this.skutt.nu[i]) return s;
    if (plats !== 'hit') return plats === 'isen' ? fram : null;
    const k = (i ? 0 : 1) as 0 | 1, mal = this.mal(i), ut = this.mal(k), nara = (q: HundLage, m: Mal) => Math.hypot(q.x - m.x, q.z - m.z) < 0.6, flyger = !!this.skutt.nu[k] || !!this.ryck[k], igang = h.vz < -3 && h.z < mal.z - 0.15, hans = paIsen(o);
    const kor = hans === 'over' ? igang || (!flyger && nara(h, mal) && this.fritt(h.x, h.z))
      : hans === 'isen' || (o.z < d.hit + 1 && o.vz < -4) ? !flyger
      // Den som går först ser efter att det är fritt för dem båda, och vännen hänger på. Den stora låter den lilla gå först, om den vill.
      : ledare && (this.v.typer[i].storlek === 'liten' || igang || this.redo > 1.5) && (igang || (nara(h, mal) && nara(o, ut) && this.frittRep(0.1)));
    return kor ? { ...fram, x: klam((mal.x - h.x) * 0.3, -0.15, 0.15) } : null;
  }

  runt(): [number, number, number][] {
    const { kropp } = this.d;
    return [[kropp.x, kropp.z, kropp.r], ...this.d.pinnar.map(([x, , z]): [number, number, number] => [x, z, 0.1])];
  }
  losta() {
    return this.lost ? [this.d.id] : [];
  }
}
