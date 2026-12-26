import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, latt, mjuk, snallt, vrid, type H, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { HundLage } from './varld';

/**
 * Den lilla planeten i genomskärning. Echo går på ovansidan och Kåda upp och ner på undersidan, med tassarna mot mitten.
 * Tre tappar går rakt igenom den: det som trycks in hos den ena sticker upp hos den andra. Efter varje pussel svävar den en bit till.
 * Den sista fjädrar. Hoppar bara den ena upp på den studsar den av igen, så de måste landa nästan samtidigt.
 * Vinklarna räknas från toppen och medurs i bilden.
 */
const { rymd: I, steg: DT } = INST, P = I.planet, PI = Math.PI;
/** Så många sekunder syns den på väg upp, när hundarna har hoppat av. */
const STEGEN = 3;
/** Här, strax under bältet på högra sidan, sätter Kåda tassarna när han hoppar på och av. Resten av vägen till undersidan springer han. */
export const SIDAN = 1.9;
/** Echo hoppar av från vänstra sidan. Hoppade han rakt fram skulle han vara gömd bakom planeten hela vägen. */
const VANSTER = -1.05;
export interface Planetdata {
  id: string;
  /** Lyktan som lockar fram den till kanten. */
  lykta: string;
  x: number;
  y: number;
  /** Där den väntar vid kanten, de tre pusslen och där hundarna kliver av. */
  z: [number, number, number, number, number];
  /** Tassarna i marken där var och en hoppar på, och platserna där de landar. */
  pa: [[number, number], [number, number]];
  av: [P3, P3];
  /** Var de tre tapparna sitter på ovansidan. */
  tappar: [lyft: number, mur: number, hjarta: number];
  /** Lampan som Echos skall ska nå längs ytan. */
  lampa: number;
  /** Där var och en landar på den. */
  start: [number, number];
  /** Echos och Kådas knappar som vänder på planeten, så att baksidan syns. */
  knappar: [number, number];
}
/** Hoppet upp på planeten eller ner från den: först satsen, sedan en båge genom luften. `v` är vinkeln där hunden landar på den eller lämnar den, och `t` sekunderna i den del som pågår. */
export interface Skutt { del: 'sats' | 'luft'; av: boolean; v: number; t: number; fran: P3; vinkel: number }
/** v är vinkeln, hojd hur långt från ytan tassarna är och fart hur fort hunden går längs ytan. */
export interface Vandrare { v: number; hojd: number; upp: number; fart: number; hall: 1 | -1 }

export class Planet {
  /** Hur nära den har kommit, 0 till 1. Den väntar längre ut tills lyktan lyser. */
  kom = 0;
  readonly pa: [boolean, boolean] = [false, false];
  readonly hund: [Vandrare, Vandrare];
  /** På väg upp på planeten eller ner från den. */
  readonly sprang: [Skutt | null, Skutt | null] = [null, null];
  /** Dit hunden springer längs kanten av sig själv, precis efter hoppet på eller före hoppet av. */
  readonly loper: [number | null, number | null] = [null, null];
  /** Hela planeten gungar till när någon landar på den: läget och farten i sidled och i höjdled. */
  private readonly gung = [0, 0, 0, 0];
  /** 0 är vid kanten, 1–3 är pusslen, 4 är framme och 5 när båda har klivit av. */
  nr = 0;
  /** Resan till nästa plats, från 0 till 1. */
  resa = 1;
  /** Hur långt tapparna sticker ut upptill och nertill. */
  readonly tapp: [upp: number, ner: number][] = [[0, 0], [0, 0], [0, 0]];
  /** Sekunder sedan ett pussel löstes. */
  tand = 9;
  /** Skallet som springer längs ytan. */
  ljus: { v: number; hall: 1 | -1; t: number } | null = null;
  /** Hur länge planeten har vänt sig för att visa baksidan, eller 0. */
  vander = 0;
  private fri = 0;
  baksidan = false;
  private tryckt = 0;
  /** Hur länge någon har stått ensam på den sista tappen, och hur många gånger den har studsat av. */
  private ensam = 0;
  missar = 0;
  private vantat = 0;

  constructor(private r: Rymd, readonly d: Planetdata) {
    this.hund = [0, 1].map((i): Vandrare => ({ v: d.start[i], hojd: 0, upp: 0, fart: 0, hall: i === r.echo ? 1 : -1 })) as [Vandrare, Vandrare];
    if (r.bygg.lost(d.id)) (this.nr = 5), (this.fri = STEGEN);
    if (r.vakna.has(d.lykta)) this.kom = 1;
    this.baksidan = r.v.ben.has(1);
  }
  get x() {
    return this.d.x + this.gung[0];
  }
  /** När de har hoppat av blir den lätt och stiger som en ballong. */
  get y() {
    return this.d.y + 2.3 * this.fri ** 2 + this.gung[1];
  }
  /** Hur långt upp den har hunnit, 0–1. */
  get stigit() {
    return Math.min(1, this.fri / STEGEN);
  }
  get borta() {
    return this.fri >= STEGEN;
  }
  get z() {
    const { z } = this.d, n = Math.min(4, this.nr);
    if (!n && this.kom < 1) return z[0] - P.langt * (1 - mjuk(this.kom));
    return n && this.resa < 1 ? z[n - 1] + (z[n] - z[n - 1]) * mjuk(this.resa) : z[n];
  }
  losta() {
    return this.nr > 4 ? [this.d.id] : [];
  }
  /** Pusslet som gäller just nu, 0–2, eller -1 under resan. */
  get pussel() {
    return this.nr > 0 && this.nr < 4 && this.resa >= 1 ? this.nr - 1 : -1;
  }
  /** Tappens vinkel på hundens egen sida. */
  tappvinkel(n: number, i: H) {
    return this.d.tappar[n] + (i === this.r.echo ? 0 : PI);
  }
  private langs(a: number, b: number) {
    return Math.abs(vrid(a, b)) * P.r;
  }
  /** Så högt är det under en hund: ytan, eller änden på en tapp. */
  golv(i: H, v: number) {
    const sida = i === this.r.echo ? 0 : 1;
    return Math.max(0, ...this.tapp.map((q, n) => (this.langs(v, this.tappvinkel(n, i)) < P.stig ? q[sida] : 0)));
  }
  /** Står hunden på änden av en tapp? */
  star(i: H, n: number) {
    const q = this.hund[i];
    return this.pa[i] && this.langs(q.v, this.tappvinkel(n, i)) < P.stig && q.hojd < this.tapp[n][i === this.r.echo ? 0 : 1] + 0.12;
  }

  handling(h: HundLage, i: H) {
    const [x, z] = this.d.pa[i];
    return this.nr === 0 && this.kom >= 1 && !this.pa[i] && !this.sprang[i] && Math.hypot(h.x - x, h.z - z) < 1.5 ? this.d.id : null;
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== this.d.id) return false;
    this.sprang[i] = { del: 'sats', av: false, v: i === this.r.kada ? SIDAN : this.d.start[i], t: 0, fran: [h.x, h.y, h.z], vinkel: h.vinkel };
    return true;
  }
  /** Var tassarna är, på en viss höjd över ytan. */
  punkt(v: number, hojd: number): P3 {
    return [this.x + Math.sin(v) * (P.r + hojd), this.y + Math.cos(v) * (P.r + hojd), this.z];
  }

  /** En bubbla hämtar hunden. Då är den inte på planeten längre. */
  hamtas(i: H) {
    this.pa[i] = false;
    this.sprang[i] = this.loper[i] = null;
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const hopp = this.sprang[i], q = this.hund[i];
    if (hopp) return this.hoppar(h, i, hopp), true;
    if (!this.pa[i]) return false;
    const { bygg } = this.r, dit = this.loper[i], last = this.vander > 0 || this.nr > 3 || dit !== null, forr = h.antalFormaga;
    bygg.knapp(i, last ? { ...s, formaga: 0, hallerFormaga: false } : s);
    if (h.antalFormaga > forr && i === this.r.echo) this.skall(q);
    const nara = this.pussel === 1 && this.langs(q.v, this.tappvinkel(1, i)) < 2.6;
    h.fast = i === this.r.kada && h.hallerFormaga && nara ? 'tappen' : '';
    const still = last || !!h.fast;
    // Spaken pekar alltid åt det håll hunden går i bilden, även för den som är upp och ner.
    const kvar = dit === null ? 0 : vrid(q.v, dit) * P.r, vill = dit !== null ? Math.sign(kvar) * Math.min(P.lop, 1.2 + Math.abs(kvar) * 5) : still ? 0 : klam(s.x * Math.cos(q.v) + s.z * Math.sin(q.v), -1, 1) * P.fart;
    q.fart += klam(vill - q.fart, -60 * DT, 60 * DT);
    if (Math.abs(vill) > 0.3) q.hall = vill > 0 ? 1 : -1;
    const mitt = i === this.r.echo ? 0 : PI, ny = mitt + klam(vrid(mitt, q.v + (q.fart * DT) / P.r), -1.42, 1.42), fram = this.golv(i, ny), nu = this.golv(i, q.v);
    if (fram > q.hojd + 0.3) {
      q.fart = 0;
      // Datorns hund hoppar själv upp på det den når.
      if (this.r.v.auto[i] && q.hojd <= nu + 0.01 && Math.abs(vill) > 1 && fram - nu < P.hopp - 0.08) this.hoppa(h, q);
    } else q.v = ny;
    if (s.hopp > 0 && !still && q.hojd <= nu + 0.01) this.hoppa(h, q);
    const golv = this.golv(i, q.v), forut = q.hojd;
    q.hojd += q.upp * DT;
    q.upp -= ((8 * P.hopp) / P.hoppTid ** 2) * DT;
    const mark = q.hojd <= golv + (forut <= golv + 0.35 && q.upp <= 0 ? 0.12 : 0);
    if (mark) (q.hojd = golv), (q.upp = 0);
    this.stall(h, i, !mark, golv);
    // Den som drar har rumpan mot tappen.
    const at = h.fast ? (vrid(this.tappvinkel(1, i), q.v) >= 0 ? 1 : -1) : q.hall;
    h.vinkel += vrid(h.vinkel, at * (Math.abs(q.fart) > 0.5 || h.fast ? PI / 2 : 1.05)) * Math.min(1, DT * 11);
    if (dit !== null && Math.abs(vrid(q.v, dit)) * P.r < 0.12) (this.loper[i] = null), (q.fart *= 0.3), this.redo();
    return true;
  }
  private hoppa(h: HundLage, q: Vandrare) {
    q.upp = (4 * P.hopp) / P.hoppTid;
    q.hojd += 0.02;
    h.antalHopp++;
  }
  private stall(h: HundLage, i: H, luft: boolean, golv: number) {
    const q = this.hund[i], [x, y, z] = this.punkt(q.v, q.hojd);
    Object.assign(h, { x, y, z, lutar: -q.v, over: q.hojd - golv, vx: q.fart, vz: 0, vy: luft ? q.upp : 0, paMarken: !luft, ombord: '', knuffar: false });
  }
  /** Från tassarna till kroppens mitt. Runt den vrider sig hunden i luften. */
  private mitt(i: H) {
    return this.r.v.typer[i].kropp.hojd * 0.46;
  }
  /**
   * Hoppet på eller av. Hunden kryper ihop, seglar i en båge och vrider sig så att tassarna kommer först.
   * Echo landar ovanpå. Kåda landar på sidan, får grepp och springer runt kanten till undersidan, och av kommer han på samma sätt åt andra hållet.
   */
  private hoppar(h: HundLage, i: H, q: Skutt) {
    const S = P.skutt, m = this.mitt(i), under = i === this.r.kada, { hand } = this.r.bygg, mal = this.d.av[i];
    q.t += DT;
    h.vx = h.vz = 0;
    if (q.del === 'sats') {
      h.vinkel += vrid(h.vinkel, PI) * Math.min(1, DT * 12);
      if (q.av) this.stall(h, i, false, 0);
      if (q.t < S.sats) return;
      Object.assign(q, { del: 'luft', t: 0, fran: q.av ? this.punkt(q.v, m) : [h.x, h.y + m, h.z], vinkel: h.vinkel });
      h.antalHopp++;
      hand('rymd:kliver', h.x, h.y + 0.5, h.z, i);
    }
    // Kroppens mitt följer en båge. Tassarna hänger i den, och vrids mot planeten på vägen dit och mot marken på vägen ner.
    const f = Math.min(1, q.t / S.tid[+under]), till: P3 = q.av ? [mal[0], mal[1] + m, mal[2]] : this.punkt(q.v, m), b = 4 * f * (1 - f), hojd = (q.av ? S.ner : S.hojd)[+under];
    const x = q.fran[0] + (till[0] - q.fran[0]) * f + (under ? 1 : q.av ? -1 : 0) * S.ut * Math.sin(f * PI), y = q.fran[1] + (till[1] - q.fran[1]) * f + b * hojd, z = q.fran[2] + (till[2] - q.fran[2]) * f;
    const runt = q.v * (q.av ? 1 - mjuk((f - 0.08) / 0.62) : mjuk((f - 0.16) / 0.72));
    Object.assign(h, { x: x - Math.sin(runt) * m, y: y - Math.cos(runt) * m, z, vy: ((till[1] - q.fran[1] + 4 * (1 - 2 * f) * hojd) / S.tid[+under]) * 0.55, paMarken: false, lutar: -runt, over: 0 });
    h.vinkel += vrid(h.vinkel, PI) * Math.min(1, DT * 6);
    if (f < 1) return;
    this.sprang[i] = null;
    if (q.av) {
      this.pa[i] = false;
      Object.assign(h, { x: mal[0], y: mal[1], z: mal[2], paMarken: true, lutar: undefined, over: undefined, vy: 0 });
      hand('rymd:landar', h.x, h.y, h.z, i);
      if (!this.pa.some(Boolean) && !this.sprang.some(Boolean)) this.nr = 5;
      return;
    }
    this.pa[i] = true;
    Object.assign(this.hund[i], { v: q.v, hojd: 0, upp: 0, fart: 0 });
    // Den som är tung får hela planeten att gunga till.
    (this.gung[2] -= Math.sin(q.v) * S.stot[+under]), (this.gung[3] -= Math.cos(q.v) * S.stot[+under]);
    hand('rymd:pa', ...this.punkt(q.v, 0), i);
    if (under) this.loper[i] = this.d.start[i];
    this.redo();
  }
  /** När båda är på plats svävar den iväg. */
  private redo() {
    if (this.nr === 0 && this.pa.every(Boolean) && this.loper.every((q) => q === null)) this.vidare();
  }
  private vidare() {
    this.nr++;
    this.resa = 0;
    this.vantat = 0;
    this.r.bygg.framsteg();
    this.r.bygg.hand('rymd:svavar', this.x, this.y, this.z);
  }
  /** Skallet springer längs ytan tills det möter något. */
  private skall(q: Vandrare) {
    this.ljus = { v: q.v + (q.hall * 0.5) / P.r, hall: q.hall, t: 0 };
  }

  steg(styr: readonly [Styrning, Styrning]) {
    void styr;
    this.tand += DT;
    for (const k of [0, 1]) (this.gung[k + 2] -= (this.gung[k] * 70 + this.gung[k + 2] * 5.5) * DT), (this.gung[k] += this.gung[k + 2] * DT);
    if (this.nr > 4 || (this.nr === 4 && this.resa === 1 && !this.pa.some((p, i) => p && !(this.sprang[i]?.del === 'luft')))) this.fri = Math.min(STEGEN, this.fri + DT);
    if (this.r.vakna.has(this.d.lykta)) this.kom = Math.min(1, this.kom + DT / P.lockas);
    if (this.resa < 1) {
      this.resa = Math.min(1, this.resa + DT / P.resa);
      // Strax innan de är framme springer de ut till var sin sida.
      if (this.nr === 4 && this.resa > P.skutt.framme) for (const i of [0, 1] as const) { const ut = i === this.r.kada ? SIDAN : VANSTER; if (this.pa[i] && this.loper[i] === null && this.langs(this.hund[i].v, ut) > 0.2) this.loper[i] = ut; }
    }
    if (this.nr === 4 && this.resa === 1) this.klivAv();
    const n = this.pussel, { echo, kada } = this.r;
    this.vantat = n < 0 ? 0 : this.vantat + DT;
    // Vad varje tapp vill just nu: hur långt den sticker ut upptill och nertill.
    const e = this.star(echo, 2) && n === 2, k = this.star(kada, 2) && n === 2, tryck = n === 0 && this.star(echo, 0), dras = n === 1 && this.r.v.hundar[kada].fast === 'tappen';
    this.fjadra(e, k);
    // Den som står ensam på fjädern sjunker först och pressas sedan upp igen, tills den studsar av.
    const nere = 0.4 + 0.3 * this.spand, uppe = P.tapp + 0.35 * (1 - this.spand);
    const mal: [number, number][] = [
      n === 0 ? (tryck ? [0.08, P.lyft] : [P.tapp, 0.06]) : [0, 0],
      // Muren står uppe från början, så att Echo alltid kommer till den från samma sida.
      this.nr < 3 ? (dras ? [0.04, 1.2] : [1.75, 0.3]) : [0, 0],
      n === 2 ? (e && k ? [0.06, 0.06] : e ? [nere, uppe] : k ? [uppe, nere] : [P.tapp, P.tapp]) : [0, 0],
    ];
    this.tapp.forEach((q, i) => [0, 1].forEach((s) => (q[s] += klam(mal[i][s] - q[s], -6 * DT, (i === 0 && tryck ? 5.5 : 3.2) * DT))));
    // 1: Echo tynger ner sin ände, och Kåda lyfts till lyktan. 2: skallet når lampan. 3: båda trycker från var sitt håll.
    if (n === 0 && this.star(kada, 0) && this.hund[kada].hojd > P.lyft - 0.12) this.lost(this.tappvinkel(0, kada), P.lyft + 1.4);
    if (this.ljus) this.springer(n);
    if (n === 2 && e && k && this.tapp[2][0] < 0.12 && this.tapp[2][1] < 0.12) this.lost(0, -P.r);
    this.baksida(n);
    this.samla();
  }
  /** Hur mycket fjädern har samlat sig, 0 till 1. */
  get spand() {
    return klam(this.ensam / snallt(P.hjarta.haller, latt(this.missar)), 0, 1);
  }
  private fjadra(e: boolean, k: boolean) {
    this.ensam = e !== k ? this.ensam + DT : 0;
    if (this.spand < 1) return;
    const i = e ? this.r.echo : this.r.kada, q = this.hund[i];
    this.ensam = 0;
    this.missar++;
    q.upp = P.hjarta.kastar;
    q.hojd += 0.02;
    this.r.bygg.hand('rymd:tappstuds', ...this.punkt(q.v, q.hojd), i);
  }
  private springer(n: number) {
    const q = this.ljus!, forr = q.v;
    q.t += DT;
    q.v += ((q.hall * I.ring.fart * 0.62) / P.r) * DT;
    const mur = this.d.tappar[1], korsar = (v: number) => (forr - v) * (q.v - v) <= 0;
    if (n === 1 && korsar(mur - (q.hall * P.stig) / P.r) && this.tapp[1][0] > 0.5) {
      q.hall = q.hall === 1 ? -1 : 1;
      q.v = forr;
      this.r.bygg.hand('rymd:studs', ...this.punkt(forr, 0.6), undefined, 1);
    }
    if (n === 1 && korsar(this.d.lampa)) {
      this.ljus = null;
      return this.lost(this.d.lampa, 0.8);
    }
    if (q.t > 1.5 || Math.abs(q.v) > 1.6) this.ljus = null;
  }
  private lost(v: number, hojd: number) {
    this.tand = 0;
    this.r.bygg.hand('rymd:tand', ...this.punkt(v, hojd), undefined, this.nr);
    this.vidare();
  }
  /** Står var och en på sin egen knapp vänder planeten på sig, så att baksidan syns. Där ligger ett guldben. */
  private baksida(n: number) {
    const paKnapp = (i: H) => this.pa[i] && this.langs(this.hund[i].v, this.d.knappar[i]) < 0.6 && this.hund[i].hojd < 0.2, { v, bygg } = this.r;
    if (this.vander) {
      const forr = this.vander, slut = 2 * P.vrid + P.visar;
      this.vander += DT;
      if (forr < P.vrid + 1 && this.vander >= P.vrid + 1 && !v.ben.has(1)) v.ben.add(1), bygg.hand('ben', this.x, this.y + 0.4, this.z + P.r);
      if (this.vander >= slut) (this.vander = 0), (this.baksidan = true);
      return;
    }
    this.tryckt = n >= 0 && !this.baksidan && paKnapp(0) && paKnapp(1) ? this.tryckt + DT : 0;
    if (this.tryckt > 0.35) (this.vander = DT), (this.tryckt = 0), bygg.hand('rymd:vander', this.x, this.y, this.z);
  }
  /** Hur mycket den har vänt sig, i radianer. */
  get vinkel() {
    return PI * (mjuk(this.vander / P.vrid) - mjuk((this.vander - P.vrid - P.visar) / P.vrid));
  }
  /** Trycker hunden på sin knapp just nu? */
  paKnapp(i: H) {
    return this.pa[i] && this.langs(this.hund[i].v, this.d.knappar[i]) < 0.6 && this.hund[i].hojd < 0.2;
  }
  get kanVanda() {
    return !this.baksidan && this.pussel >= 0;
  }
  /** Framme: var och en hoppar av så fort den är ute vid sin sida. */
  private klivAv() {
    this.r.v.hundar.forEach((h, n) => {
      const i = n as H;
      if (this.pa[i] && !this.sprang[i] && this.loper[i] === null) this.sprang[i] = { del: 'sats', av: true, v: this.hund[i].v, t: 0, fran: [h.x, h.y, h.z], vinkel: h.vinkel };
    });
  }
  /** Godiset runt planeten tas av den som är nära, även upp och ner. */
  private samla() {
    const { v, bygg } = this.r;
    if (this.nr === 0 || this.nr > 4) return;
    v.bana.godis.forEach((g, n) => {
      if (!g.egen || g.scen !== 2 || v.godis.has(n) || Math.abs(g.z - this.z) > 1.4) return;
      if (!this.pa.some((p, i) => p && Math.hypot(...[0, 1].map((k) => this.punkt(this.hund[i].v, this.hund[i].hojd + 0.55)[k] - (k ? g.y : g.x))) < 1.05)) return;
      v.godis.add(n);
      bygg.hand('godis', g.x, g.y, g.z);
    });
  }

  /** Datorns hund på planeten. Den väntar en stund på varje nytt pussel, så att spelaren hinner se det. */
  kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    if (this.sprang[i] || this.loper[i] !== null) return s;
    if (!this.pa[i]) return null;
    const n = this.pussel, q = this.hund[i], echo = i === this.r.echo, van = (i ? 0 : 1) as H;
    if (n < 0 || this.vander || this.vantat < (ledare ? 0.7 : 1.4)) return s;
    const ga = (v: number): Styrning => {
      const d = vrid(q.v, v) * P.r, f = Math.abs(d) < 0.12 ? 0 : Math.sign(d) * Math.min(1, 0.25 + Math.abs(d));
      return { ...s, x: Math.cos(q.v) * f, z: Math.sin(q.v) * f };
    };
    // Vill spelaren se baksidan? Då ställer sig datorn på sin egen knapp.
    if (this.kanVanda && (this.paKnapp(van) || (tarExtra && n === 0))) return ga(this.d.knappar[i]);
    const mal = this.tappvinkel(n, i);
    // Står vännen redan på sin ände är tappen för hög att komma upp på. Då väntar Kåda intill den tills den sjunker.
    if (n === 0 && !echo && !this.star(i, 0) && this.tapp[0][1] > P.hopp - 0.08) return this.langs(q.v, mal) < 0.8 ? s : ga(mal + Math.sign(vrid(mal, q.v)) * 0.22);
    if (n === 0) return echo ? (this.star(van, 0) ? ga(mal) : ga(mal + 0.42)) : ga(mal);
    if (n === 2) {
      // Den hoppar upp när vännen gör det. Den som leder väntar in vännen först, och dröjer spelaren visar den hur man gör.
      const dar = this.hund[van], vid = this.langs(dar.v, this.tappvinkel(2, van));
      if (this.star(i, 2) || this.star(van, 2) || (vid < 1 && dar.hojd > 0.3) || (ledare && vid < 1.3) || this.vantat > P.hjarta.vantar) return ga(mal);
      return ga(mal + (vrid(mal, q.v) < 0 ? -1 : 1) * 0.28);
    }
    if (!echo) return this.langs(q.v, mal + 0.32) < 0.35 ? { ...s, hallerFormaga: true } : ga(mal + 0.32);
    if (this.tapp[1][0] > 0.4 || this.ljus) return ga(mal - 0.75);
    // Skallet går dit nosen pekar. Står han rätt men åt fel håll tar han ett litet steg mot muren, för att stå still vänder honom inte.
    if (this.langs(q.v, mal - 0.6) > 1.4) return ga(mal - 0.5);
    if (q.hall !== 1) return { ...s, x: Math.cos(q.v) * 0.3, z: Math.sin(q.v) * 0.3 };
    return Math.abs(q.fart) < 1 ? { ...s, formaga: 1 } : s;
  }
}
