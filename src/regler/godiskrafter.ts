import { INST } from '../installningar';
import type { Mal } from './bana';
import type { Rum } from './fabriken';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Kroppen, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Tre ställen där hundarna måste äta godis med en kraft i för att komma förbi en mur, och där båda behövs.
 * Bytet: den lilla blir jättestor av jättekola och tynger ner en våg, så att en lucka i muren öppnas. Den stora krymper av krympkola, kryper in och drar upp grinden från andra sidan.
 * Pumpen: med tuggummi hoppar de så högt att de kan trampa på var sin kudde. Luften går över till vännens kudde, så det går fortast varannan gång. En tuggummibubbla blåses upp och lyfter grinden.
 * Kastet: här behövs två olika krafter på en gång. Den lilla hoppar högt med tuggummi och landar på en gungbräda, och den stora har krympt så att hon flyger upp i en hink. Där växer hon, hinken sjunker och grinden åker upp.
 */
const F = INST.fabrik.krafter, DT = INST.steg;
/** Muren är så tjock, och så högt upp går den för den som hoppar. */
export const MUR = { d: 0.9, topp: 5 } as const;
interface Grinddata { /** Murens mitt, och grindens halva bredd. */ z: number; b: number }
export interface Bytdata extends Grinddata { /** Hålet där bara den som är liten får plats. */ hal: { x: number; b: number }; vag: { x: number; z: number; r: number }; spak: [x: number, z: number] }
export interface Pumpdata extends Grinddata { kuddar: [{ x: number; z: number }, { x: number; z: number }]; r: number }
export interface Kastdata extends Grinddata { /** Gungbrädan ligger tvärs över vägen, från den höga änden till den låga. */ brada: { hog: number; lag: number; z: number }; hink: { x: number; z: number; upp: number; ner: number; ut: [x: number, z: number] } }
export interface Kraftdata { byte: Bytdata; pump: Pumpdata; kast: Kastdata }
/** Numren i `frukter` i banan: jättekolan och krympkolan, två tuggummin, och ett tuggummi och en krympkola. Den lillas först. */
export const GODISNR = [[0, 1], [2, 3], [4, 5]] as const;
export const STALLEN = ['bytet', 'pumpen', 'kastet'] as const;
/** Kuddarna är så här höga där hunden står. */
export const KUDDE = 0.2;
/** Hur högt brädan är en bit från den låga änden, 0–1. */
export const bradhojd = (f: number, hog = F.kast.hog) => 0.12 + (hog - 0.12) * f;
type H = 0 | 1;

export class Godiskrafter implements Tillagg {
  /** Är grinden uppe för gott? */
  readonly klar: [boolean, boolean, boolean];
  /** Så långt upp är varje grind, 0–1. */
  readonly grind: [number, number, number];
  /** Kraften tog slut innan de kom förbi. Efter två gånger blir det lättare. */
  readonly missar = [0, 0, 0];
  /** Vågen, 0 uppe och 1 nere, och luckan för hålet. */
  readonly byte = { vag: 0, lucka: 0, tung: false };
  /** Luften i kuddarna: 0 är hos den lilla och 1 hos den stora. Sedan bubblan, och sekunder sedan det senaste trycket. */
  readonly pump = { luft: 0.5, mal: 0.5, tryck: 0, vila: 9, ned: [9, 9] as [number, number] };
  /** Sekunder sedan smällen på brädan, och hinken: vem som är i den och hur långt ner den är. */
  readonly kast = { slag: 9, tung: false, flyger: false, ihink: null as H | null, t: 0, ner: 0 };
  private grindar: Kroppen[];
  private lock: Kroppen;
  /** Så högt har hunden varit sedan den lämnade marken. */
  private topp = [0, 0];
  private mark = [true, true];
  private hade: (number | null)[] = [null, null];
  readonly E: H;
  readonly K: H;
  constructor(private rum: Rum, readonly d: Kraftdata) {
    const { bygg, v } = rum;
    this.E = v.med('skall') as H;
    this.K = v.med('klibb') as H;
    this.klar = STALLEN.map((id) => bygg.lost(id)) as [boolean, boolean, boolean];
    this.grind = this.klar.map(Number) as [number, number, number];
    this.grindar = [d.byte, d.pump, d.kast].map((q) => bygg.block({ x: 0, topp: MUR.topp, z: q.z, b: q.b * 2, h: MUR.topp + 0.5, d: 0.5, typ: 'mur' }));
    this.lock = bygg.block({ x: d.byte.hal.x, topp: 1.6, z: d.byte.z, b: d.byte.hal.b, h: 2, d: 0.5, typ: 'mur' });
    for (const k of d.pump.kuddar) bygg.rund(k.x, KUDDE, k.z, d.pump.r, 0.4, true);
    // Brädan är låga steg, så att man kan gå uppför den.
    const { hog, lag, z } = d.kast.brada, N = 10, bit = (hog - lag) / N;
    for (let n = 0; n < N; n++) { const y = bradhojd((n + 0.5) / N); bygg.block({ x: lag + (n + 0.5) * bit, topp: y, z, b: Math.abs(bit), h: 0.2, d: 1.3, typ: 'hylla' }); }
    bygg.rund((hog + lag) / 2, 0.42, z, 0.34, 0.42, true);
  }
  /** Har hunden kraften ur det här godiset just nu? */
  har = (n: number, i: H) => this.rum.v.frukt.har[i]?.nr === GODISNR[n][i === this.E ? 0 : 1];
  private liten = (i: H) => this.rum.v.typer[i].storlek === 'liten' && (this.rum.v.hundar[i].skala ?? 1) < 0.75;

  steg() {
    const { v, bygg } = this.rum, { frukt } = v;
    ([0, 1] as const).forEach((i) => {
      const h = v.hundar[i], q = frukt.har[i], n = q ? GODISNR.findIndex((g) => (g as readonly number[]).includes(q.nr ?? -1)) : -1, forr = this.hade[i];
      if (q && forr === null && n >= 0) {
        bygg.framsteg();
        q.kvar += Math.min(INST.fabrik.mest, this.missar[n]) * F.latt;
      }
      // Förbi muren tar kraften slut av sig själv.
      if (q && n >= 0 && this.klar[n]) q.kvar = Math.min(q.kvar, F.efter);
      if (!q && forr !== null && !this.klar[forr] && !h.ombord) this.missar[forr]++;
      this.hade[i] = q && n >= 0 ? n : null;
      const nere = h.paMarken && !h.ombord;
      if (!nere) this.topp[i] = this.mark[i] ? h.y : Math.max(this.topp[i], h.y);
      else if (!this.mark[i]) this.landar(h, i, this.topp[i] - h.y);
      this.mark[i] = nere;
    });
    // Det som är förbi växer inte ut igen.
    GODISNR.forEach((g, n) => { if (this.klar[n]) for (const k of g) frukt.mogen[k] = 0; });
    // Är båda redan på andra sidan är det klart.
    ([0, 1, 2] as const).forEach((n) => { const { z } = [this.d.byte, this.d.pump, this.d.kast][n]; if (!this.klar[n] && v.hundar.every((h) => h.z < z - 1 && h.paMarken && !h.ombord && !h.bubbla)) this.uppe(n); });
    this.bytet();
    this.pumpen();
    this.kastet();
    this.grindar.forEach((g, n) => g.form.setEnabled(this.grind[n] < 0.62));
  }
  /** Grinden är uppe och stannar där. */
  private uppe(n: 0 | 1 | 2) {
    const { bygg } = this.rum, z = [this.d.byte, this.d.pump, this.d.kast][n].z;
    if (n === 1 && this.grind[1] > 0) bygg.hand('fabrik:bubbla', 0, 4, z);
    this.klar[n] = true;
    this.grind[n] = 1;
    bygg.hand('fabrik:grinduppe', 0, 1.6, z, undefined, n);
    bygg.framsteg();
  }

  // ---------- Bytet ----------
  private bytet() {
    const { v, bygg, drivs } = this.rum, { byte: q, d: { byte: d } } = this, stor = v.typer.map((t) => t.storlek === 'stor');
    // Har hon väl tryckt ner den hinner den inte upp för att hon hoppar till på den.
    const tung = v.hundar.some((h, i) => stor[i] && !h.ombord && !h.bubbla && (h.paMarken ? h.y < 0.5 : q.tung && h.y < 2.4) && Math.hypot(h.x - d.vag.x, h.z - d.vag.z) < d.vag.r);
    if (tung !== q.tung) bygg.hand('fabrik:vag', d.vag.x, 0.2, d.vag.z, undefined, +tung);
    q.tung = tung;
    q.vag = klam(q.vag + (tung ? DT : -DT) / F.byte.vag);
    // Den som är i hålet får aldrig luckan i huvudet, och inifrån går den alltid att putta upp.
    const vid = (h: HundLage, bak: number) => Math.abs(h.x - d.hal.x) < 1 && h.z < d.z + 0.95 && h.z > d.z - bak, iHalet = v.hundar.some((h) => vid(h, 0.95)) && q.lucka > 0.3, inifran = v.hundar.some((h) => vid(h, 1.5) && h.z < d.z - 0.4);
    const upp = q.vag > 0.85 || iHalet || inifran, forr = q.lucka;
    q.lucka = klam(q.lucka + (upp ? DT : -DT) / F.byte.lucka);
    if ((forr < 0.5) !== (q.lucka < 0.5)) bygg.hand('fabrik:halet', d.hal.x, 0.8, d.z, undefined, +(q.lucka >= 0.5));
    this.lock.form.setEnabled(q.lucka < 0.6);
    // Hon växer inte så länge hon är i hålet.
    v.hundar.forEach((h, i) => { const k = v.frukt.har[i]; if (k && Math.abs(h.x - d.hal.x) < 1 && Math.abs(h.z - d.z) < 1) k.kvar = Math.max(k.kvar, 0.3); });
    if (this.klar[0]) return;
    const drar = drivs('bytet');
    if (drar && !this.grind[0]) bygg.hand('fabrik:grindupp', 0, 1.2, d.z);
    this.grind[0] = klam(this.grind[0] + (drar ? DT / F.byte.grind : -DT / F.byte.sjunker));
    if (this.grind[0] >= 1) this.uppe(0);
  }

  // ---------- Pumpen ----------
  /** Den som landar på en kudde från högt upp pressar ut luften. På brädan är det bara den lilla som smäller ner den höga änden. */
  private landar(h: HundLage, i: H, fall: number) {
    const { bygg } = this.rum, { pump: q, d } = this, k = d.pump.kuddar[i === this.E ? 0 : 1];
    if (!this.klar[1] && Math.hypot(h.x - k.x, h.z - k.z) < d.pump.r && fall > 0.3) {
      const egen = i === this.E ? 1 - q.luft : q.luft, hogt = fall >= F.pump.fall;
      if (!hogt || egen < 0.4) {
        // Hoppar de på samma gång är en av kuddarna alltid tom, och då pyser det lite ur bubblan.
        if (hogt && this.missar[1] < 2) q.tryck = Math.max(0, q.tryck - F.pump.pyser / F.pump.tryck);
        bygg.hand('fabrik:pyser', k.x, 0.4, k.z, i);
      }
      else {
        q.mal = i === this.E ? 1 : 0;
        q.vila = 0;
        q.ned[i] = 0;
        q.tryck = Math.min(1, q.tryck + 1 / Math.max(F.pump.minst, F.pump.tryck - this.missar[1]) + 1e-6);
        bygg.hand('fabrik:pumpar', k.x, 0.4, k.z, i, Math.round(q.tryck * 7));
        bygg.framsteg();
      }
    }
    const { hog, lag, z } = d.kast.brada;
    if (i !== this.E || this.klar[2] || this.kast.flyger || this.kast.ihink !== null || fall < F.kast.fall || Math.hypot(h.x - hog, h.z - z) > F.kast.nar) return;
    const van = this.rum.v.hundar[this.K], redo = this.redo;
    Object.assign(this.kast, { slag: 0, tung: !redo && van.paMarken && Math.hypot(van.x - lag, van.z - z) < F.kast.nar });
    bygg.hand('fabrik:brada', hog, 0.6, z, i, +redo);
    if (!redo) return;
    this.kast.flyger = true;
    const { hink } = d.kast;
    this.rum.kasta(this.K, [hink.x, hink.upp + 0.12, hink.z], F.kast.flykt);
    bygg.framsteg();
  }
  private pumpen() {
    const { bygg } = this.rum, { pump: q } = this;
    q.luft += klam(q.mal - q.luft, -DT / F.pump.luft, DT / F.pump.luft);
    q.vila += DT;
    q.ned[0] += DT;
    q.ned[1] += DT;
    if (this.klar[1]) return;
    if (q.tryck >= 1) {
      if (!this.grind[1]) bygg.hand('fabrik:bubblalyfter', 0, 2.4, this.d.pump.z);
      this.grind[1] += DT / F.pump.lyft;
      if (this.grind[1] >= 1) this.uppe(1);
    } else if (q.vila > F.pump.vantar && this.missar[1] < 2) q.tryck = Math.max(0, q.tryck - DT * F.pump.lacker);
  }

  // ---------- Kastet ----------
  /** Står den stora, krympt, på brädans låga ände? */
  get redo() {
    const { v } = this.rum, h = v.hundar[this.K], { lag, z } = this.d.kast.brada;
    return this.liten(this.K) && h.paMarken && !h.ombord && h.y < 0.6 && Math.hypot(h.x - lag, h.z - z) < F.kast.nar;
  }
  private kastet() {
    const { v, bygg } = this.rum, { kast: q, d: { kast: { hink } }, K } = this, h = v.hundar[K];
    q.slag += DT;
    if (q.flyger && !this.rum.flyger(K)) {
      q.flyger = false;
      if (h.bubbla) return;
      Object.assign(q, { ihink: K, t: 0 });
      Object.assign(h, { ombord: 'hinken', vx: 0, vz: 0, vy: 0, paMarken: true });
      bygg.hand('fabrik:hink', hink.x, hink.upp + 0.4, hink.z, K);
    }
    if (this.klar[2]) return;
    if (q.ihink !== null && h.ombord !== 'hinken') q.ihink = null;
    if (q.ihink === null) return void ((q.ner = Math.max(0, q.ner - DT / F.kast.ner)), (this.grind[2] = q.ner));
    // I hinken växer hon och blir tung igen, och då sjunker den.
    q.t += DT;
    if (q.t < F.kast.vaxer) return;
    if (!q.ner) bygg.hand('fabrik:grindupp', 0, 1.2, this.d.kast.z);
    q.ner = Math.min(1, q.ner + DT / F.kast.ner);
    this.grind[2] = q.ner;
    if (q.ner < 1) return;
    q.ihink = null;
    this.rum.kasta(K, [hink.ut[0], 0, hink.ut[1]], { hojd: 1, tid: 0.5 });
    this.uppe(2);
  }
  /** Hinkens botten just nu. */
  get hinky() {
    const { upp, ner } = this.d.kast.hink, f = this.kast.ner;
    return upp + (ner - upp) * f * f * (3 - 2 * f);
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (this.kast.ihink !== i || h.ombord !== 'hinken') return false;
    const { x, z } = this.d.kast.hink;
    Object.assign(h, { x, y: this.hinky + 0.12, z, vx: 0, vz: 0, vy: 0, snurr: 0, paMarken: true, knuffar: false, fast: '', hallerFormaga: false });
    if (Math.hypot(s.x, s.z) > 0.3) { const v = Math.atan2(s.x, s.z) - h.vinkel; h.vinkel += Math.atan2(Math.sin(v), Math.cos(v)) * Math.min(1, DT * 6); }
    return true;
  }

  glider(): Glid[] {
    return [[this.grind, ['0', '1', '2']], [this.byte, ['vag', 'lucka']], [this.pump, ['luft', 'tryck']], ...medKlocka(this.pump.ned, ['0', '1']), ...medKlocka(this.kast, ['slag'], ['ner'])];
  }
  losta() {
    return STALLEN.filter((_, n) => this.klar[n]);
  }

  // ---------- Datorns hund och tassarna på marken ----------
  /** Fram till sitt godis. Den väntar bredvid tills vännen också är framme vid sitt, så att krafterna räcker samtidigt. */
  private till(n: 0 | 1 | 2, i: H): Mal {
    const { v } = this.rum, j = (1 - i) as H, f = v.frukt.lista[GODISNR[n][i === this.E ? 0 : 1]], van = v.frukt.lista[GODISNR[n][j === this.E ? 0 : 1]], w = v.hundar[j];
    const nu = this.har(n, j) || Math.hypot(w.x - van.x, w.z - van.z) < 3;
    return nu ? { x: f.x, z: f.z, nara: 0.2 } : { x: f.x, z: f.z + 1.7, nara: 0.5 };
  }
  mal(n: 0 | 1 | 2, i: H): Mal {
    const { v } = this.rum, h = v.hundar[i], { byte, pump, kast } = this.d, liten = i === this.E, har = { x: h.x, z: h.z };
    if (h.ombord || this.rum.flyger(i)) return har;
    if (n === 0) {
      // Har den lilla sprungit in i hålet medan vännen stod på vågen får han gå ut igen.
      if (liten && h.z < byte.z - 0.3 && v.hundar[this.K].z > byte.z) return Math.abs(h.x - byte.hal.x) < 0.25 ? { x: byte.hal.x, z: byte.z + 1.6, nara: 0.2 } : { x: byte.hal.x, z: byte.z - 1.2, nara: 0.15 };
      if (liten) return this.har(0, i) || v.hundar[this.K].z < byte.z ? { x: byte.vag.x, z: byte.vag.z, nara: 0.3 } : this.till(0, i);
      if (h.z < byte.z - 0.5) return Math.abs(h.x - byte.hal.x) < 1 && h.z > byte.z - 1 ? { x: byte.hal.x, z: byte.z - 1.6, nara: 0.2 } : { x: byte.spak[0], z: byte.spak[1] + 1.4, nara: 0.6, gor: 'hall' };
      if (!this.har(0, i)) return this.till(0, i);
      return this.byte.lucka > 0.7 && Math.abs(h.x - byte.hal.x) < 0.2 ? { x: byte.hal.x, z: byte.z - 1.6, nara: 0.2 } : { x: byte.hal.x, z: byte.z + 1.15, nara: 0.12 };
    }
    if (n === 1) return this.har(1, i) || (h.y > 0.6 && !h.paMarken) ? { ...pump.kuddar[liten ? 0 : 1], nara: 0.25 } : this.till(1, i);
    if (!liten) return this.har(2, i) ? { x: kast.brada.lag, z: kast.brada.z, nara: 0.3 } : this.till(2, i);
    if (!this.har(2, i)) return this.till(2, i);
    // Med tuggummi hoppar han upp från golvet när vännen är redo.
    return this.redo ? { x: kast.brada.hog, z: kast.brada.z, nara: 0.2 } : { x: kast.brada.hog - 2, z: kast.brada.z, nara: 0.4 };
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const { v } = this.rum, h = v.hundar[i], liten = i === this.E, till = (x: number, z: number, hopp: boolean): Styrning => ({ ...s, x: klam((x - h.x) * 2, -1, 1), z: klam((z - h.z) * 2, -1, 1), hopp: +hopp });
    if (!this.klar[1] && this.har(1, i)) {
      const k = this.d.pump.kuddar[liten ? 0 : 1], { luft } = this.pump, egen = liten ? 1 - luft : luft;
      if (Math.hypot(h.x - k.x, h.z - k.z) < 1) return till(k.x, k.z, h.paMarken && egen > 0.45);
    }
    if (liten && !this.klar[2] && this.har(2, i)) {
      const { hog, z } = this.d.kast.brada, d = Math.hypot(h.x - hog, h.z - z);
      if (d < 0.9 && h.y > 0.5) return till(hog, z, h.paMarken && this.redo);
      if (d < 2.4 && !h.paMarken) return till(hog, z, false);
      if (d < 2.4 && this.redo && h.x < hog) return till(hog, z, d < 1.9);
    }
    return null;
  }
}
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
