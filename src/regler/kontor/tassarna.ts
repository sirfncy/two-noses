import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, vrid, type I, type P3 } from './grund';
import { CHEFEN, type Kattkropp, type Omgang } from './kattkropp';

const T = INST.kontor.katten.tass;
/** Tejpremsorna med klistret uppåt. Den lilla lockar vid den vänstra och den stora vid den högra. b och d är halva bredden och djupet. */
export const TEJPEN = { x: [-5.6, 5.6], z: CHEFEN.z0 - 19.6, b: 2.3, d: 1.25 } as const;
/** Så långt når tassarna på golvet. */
const NAR = { x: 11.6, z0: CHEFEN.z0 - 12.4, z1: CHEFEN.z0 - 25.4 } as const;
/** Så många gånger ska spännet bitas. */
export const BETT = 3;

/** Vägen uppför armen: från tassen, över skuldran och kinden till spännet på kronan. */
export function armvag(tass: { x: number; z: number }, sida: 0 | 1): P3[] {
  const s = sida ? 1 : -1;
  return [[tass.x, 1.95, tass.z - 0.9], [blanda(tass.x, s * 2.9, 0.5), 3.95, blanda(tass.z - 0.9, CHEFEN.z0 - 29, 0.55)], [s * 2.9, 6.1, CHEFEN.z0 - 29], [s * 2.5, 8.3, CHEFEN.z0 - 29.3], [s * 1.75, 10.1, CHEFEN.z0 - 29.1]];
}
export const langden = (p: P3[]) => p.slice(1).reduce((s, q, n) => s + Math.hypot(q[0] - p[n][0], q[1] - p[n][1], q[2] - p[n][2]), 0);
/** Platsen så många meter längs vägen, och hur brant det är där, från 0 till 1. */
export function langs(p: P3[], s: number): { x: number; y: number; z: number; brant: number; vinkel: number } {
  for (let n = 1, kvar = Math.max(0, s); ; n++) {
    const a = p[n - 1], b = p[n], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (kvar > l && n < p.length - 1) { kvar -= l; continue; }
    const t = Math.min(1, kvar / l);
    return { x: blanda(a[0], b[0], t), y: blanda(a[1], b[1], t), z: blanda(a[2], b[2], t), brant: (b[1] - a[1]) / l, vinkel: Math.atan2(b[0] - a[0], b[2] - a[2]) };
  }
}

/**
 * Första omgången. Han smäller ner tassen där skuggan syns. Den han tittar på är lockbete: står den på tejpen och springer undan i sista stund fastnar tassen i klistret.
 * Då håller den stora fast den, och den lilla springer uppför armen och biter i spännet. Tre gånger. Den tredje gången fintar han.
 */
export class Tassarna implements Omgang {
  klar = false;
  lage: 'vilar' | 'lurar' | 'laser' | 'slar' | 'nere' | 'lyfter' | 'fast' | 'biten' = 'vilar';
  t = 0;
  /** Vem han tittar på, vilken tass han använder, och var skuggan är. */
  mot: I;
  sida: 0 | 1 = 0;
  readonly skugga = { x: 0, z: TEJPEN.z, styrka: 0 };
  /** Så många gånger den lilla har bitit i spännet. */
  bett = 0;
  private fintat = false;
  /** Sekunder kvar innan tassen sliter sig, och om den stora håller i den. */
  kvar = 0;
  hallen = false;
  /** Den lilla på armen: hur långt upp, hur högt över pälsen, och rysningen som rullar ner emot honom (−1 är ingen). */
  readonly arm = { pa: false, s: 0, y: 0, vy: 0, rysning: -1, rysta: 0, brant: 0 };
  vag: P3[] = armvag({ x: TEJPEN.x[0], z: TEJPEN.z }, 0);
  langd = langden(this.vag);
  constructor(private k: Kattkropp) { this.mot = k.r.liten; }
  private byt(lage: Tassarna['lage']) { (this.lage = lage), (this.t = 0); }
  /** Tassen är nere på golvet eller på väg dit. */
  get nere() { return this.lage === 'nere' || this.lage === 'fast' || this.lage === 'biten'; }
  /** Hur nära smällen är, från 0 till 1. Skuggan växer med den. */
  get nara() { return this.lage === 'lurar' ? 0.75 * mjuk(this.t / this.foljer) : this.lage === 'laser' || this.lage === 'slar' ? 1 : 0; }
  private get foljer() { return T.foljer[Math.min(2, this.bett)] * Math.min(1.5, this.k.lugn); }
  private get laser() { return T.laser[Math.min(2, this.bett)] * this.k.lugn; }

  steg() {
    const { k } = this, { v, bygg, liten, stor } = k.r;
    this.t += DT;
    if (this.klar) return;
    const L = v.hundar[this.mot], g = this.skugga;
    k.blick = [L.x, L.y + 0.5, L.z];
    if (this.lage === 'vilar' && this.t > T.vilar) {
      this.mot = this.bett === 1 ? stor : liten;
      this.fintat = false;
      Object.assign(g, { x: TEJPEN.x[this.mot === stor ? 1 : 0] * 0.4, z: TEJPEN.z - 3 });
      bygg.hand('kontor:kattlyfter', k.x, 6, CHEFEN.z0 - 29, undefined, this.bett);
      this.byt('lurar');
    }
    if (this.lage === 'lurar') {
      // Den sista gången låtsas han gå på den ena, och kastar sig mot den andra.
      if (this.bett === 2 && !this.fintat && this.t > this.foljer * 0.5) {
        this.fintat = true;
        this.mot = this.mot ? 0 : 1;
        bygg.hand('kontor:kattfint', g.x, 1, g.z);
      }
      const H = v.hundar[this.mot], dx = klam(H.x, -NAR.x, NAR.x) - g.x, dz = klam(H.z, NAR.z1, NAR.z0) - g.z, d = Math.hypot(dx, dz) || 1, f = Math.min(d, (this.fintat ? T.fart * 1.8 : T.fart) * DT);
      (g.x += (dx / d) * f), (g.z += (dz / d) * f);
      if (this.t > this.foljer) {
        // Ligger skuggan nästan på tejpen dras den dit.
        const n = this.tejpen(g, T.snapp * k.lugn);
        if (n >= 0) (g.x = klam(g.x, TEJPEN.x[n] - 0.9, TEJPEN.x[n] + 0.9)), (g.z = TEJPEN.z);
        this.sida = g.x < 0 ? 0 : 1;
        bygg.hand('kontor:kattsikte', g.x, 0.2, g.z);
        this.byt('laser');
      }
    } else if (this.lage === 'laser' && this.t > this.laser) this.byt('slar');
    else if (this.lage === 'slar' && this.t > T.slar) this.smack();
    else if (this.lage === 'nere' && this.t > T.nere) this.byt('lyfter');
    else if (this.lage === 'lyfter' && this.t > T.lyfter) this.byt('vilar');
    else if (this.lage === 'fast') this.fast();
    else if (this.lage === 'biten' && this.t > 0.55) this.ruskar();
    g.styrka = this.nara;
    const p = k.tassar[this.sida];
    p.fast = this.lage === 'fast' ? 1 : 0;
    if (!this.nere) return;
    Object.assign(p, { x: g.x, z: g.z });
    // Tassen är tjock: på golvet får ingen plats i den.
    for (const i of HUND) {
      const h = v.hundar[i], in_ = T.tjock + v.typer[i].kropp.radie - avst(h, g.x, g.z);
      if (in_ <= 0 || h.ombord || h.y > 1.6 || !k.fri(i)) continue;
      const vid = Math.atan2(h.x - g.x, h.z - g.z), f = Math.min(16, 3 + in_ * 14);
      bygg.skjuts(i, Math.sin(vid) * f, Math.cos(vid) * f);
    }
  }
  /** Vilken remsa platsen ligger på, eller −1. */
  private tejpen(p: { x: number; z: number }, extra = 0) { return [0, 1].findIndex((n) => Math.abs(p.x - TEJPEN.x[n]) < TEJPEN.b + extra && Math.abs(p.z - TEJPEN.z) < TEJPEN.d + extra); }
  private smack() {
    const { k } = this, { v, bygg } = k.r, g = this.skugga;
    let traff = false;
    for (const i of HUND) {
      const h = v.hundar[i];
      if (h.y < 1.6 && avst(h, g.x, g.z) < T.radie + v.typer[i].kropp.radie * 0.6 && k.knuff(i, g.x, g.z) && i === this.mot) traff = true;
    }
    if (traff) k.miss();
    // Den som har missat många gånger får hjälp: då fastnar tassen ändå.
    const n = this.tejpen(g, 0.3), sitter = n >= 0 && (!traff || k.missar > T.anda);
    bygg.hand(sitter ? 'kontor:kattfast' : 'kontor:kattsmack', g.x, 0.2, g.z, undefined, this.sida);
    this.byt(sitter ? 'fast' : 'nere');
    if (!sitter) return;
    bygg.framsteg();
    this.kvar = T.slapper[Math.min(2, this.bett)] * k.lugn;
    this.hallen = false;
    this.vag = armvag(g, this.sida);
    this.langd = langden(this.vag);
    Object.assign(this.arm, { pa: false, s: 0, y: 0, vy: 0, rysning: -1, rysta: 0, brant: 0 });
  }
  /** Tassen sitter fast. Han sliter sig efter en stund, men håller den stora i den dröjer det mycket längre. */
  private fast() {
    const { k } = this, { v, bygg, stor } = k.r, S = v.hundar[stor], haller = S.fast === 'kattass', g = this.skugga;
    if (haller && !this.hallen) (this.kvar = T.orkar * k.lugn), bygg.hand('kontor:katthallen', g.x, 1, g.z, stor);
    // Släpper hon är han lös nästan på en gång.
    if (!haller && this.hallen) this.kvar = Math.min(this.kvar, T.slappt * k.lugn);
    this.hallen = haller;
    this.kvar -= DT;
    this.rysningen();
    if (this.kvar > 0) return;
    k.miss();
    bygg.hand('kontor:kattloss', g.x, 1, g.z, undefined, this.sida);
    this.avArmen(0);
    if (avst(S, g.x, g.z) < 3.6) k.knuff(stor, g.x, g.z, 2.6);
    this.byt('lyfter');
  }
  /** Pälsen ryser: en våg rullar från skuldran ner mot den lilla, och han måste hoppa över den. */
  private rysningen() {
    const { k } = this, a = this.arm, { bygg, liten } = k.r;
    if (!a.pa) return;
    // Efter några missar ryser han färre gånger, och till sist inte alls.
    const antal = (this.bett < 1 ? 1 : 2) - Math.floor(k.missar / T.ryserMindre);
    if (a.rysning < 0 && a.rysta < antal && a.s > this.langd * (a.rysta ? 0.5 : 0.1) && a.s < this.langd * 0.75) (a.rysning = Math.min(this.langd - 0.6, a.s + 7)), a.rysta++, bygg.hand('kontor:kattryser', 0, 7, CHEFEN.z0 - 29);
    if (a.rysning < 0) return;
    const fore = a.rysning;
    a.rysning -= (T.rysning / k.lugn) * DT;
    if (fore > a.s && a.rysning <= a.s + 0.2 && a.y < 0.36) return k.miss(), bygg.hand('kontor:kattav', k.r.v.hundar[liten].x, k.r.v.hundar[liten].y, k.r.v.hundar[liten].z, liten), this.avArmen(1);
    if (a.rysning < 0.2) a.rysning = -1;
  }
  /** Ner från armen. Ramlar han på rysningen får han försöka igen så länge vännen håller. */
  private avArmen(hopp: number) {
    const { k } = this, { bagar, liten, v } = k.r, g = this.skugga, in_ = this.sida ? -1 : 1;
    if (!this.arm.pa) return;
    this.arm.pa = false;
    this.arm.rysning = -1;
    v.hundar[liten].ombord = '';
    bagar.starta(liten, [g.x + in_ * 2.7, 0, g.z + 1.4], 0.7, 0.6 + hopp * 0.4, { snurr: hopp });
  }
  /** Efter bettet: han ruskar på sig, och båda skuttar undan. */
  private ruskar() {
    const { k } = this, { bagar, liten, stor, v } = k.r, g = this.skugga, S = v.hundar[stor];
    this.arm.pa = false;
    v.hundar[liten].ombord = '';
    bagar.starta(liten, [this.sida ? 1.5 : -1.5, 0, CHEFEN.z0 - 14.5], 0.95, 1.6, { snurr: 1, vinkel: Math.PI });
    if (avst(S, g.x, g.z) < 3.6) k.knuff(stor, g.x, g.z, 2.4);
    k.bra();
    this.bett++;
    if (this.bett >= BETT) return void (this.klar = true);
    this.byt('lyfter');
  }

  // ---------- Hundarna ----------
  grepp() { return this.lage === 'fast' ? [{ id: 'kattass', x: this.skugga.x, z: this.skugga.z, r: -2.6, mun: [this.skugga.x, this.skugga.z] as const }] : []; }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { k } = this, { liten, bygg } = k.r, a = this.arm, g = this.skugga;
    if (i !== liten) return false;
    if (!a.pa) {
      // Han springer upp på tassen så fort han springer mot den. Bara han är så lätt att katten låter honom.
      if (this.lage !== 'fast' || !h.paMarken || !k.fri(i) || avst(h, g.x, g.z) > T.radie + 0.75) return false;
      const dx = g.x - h.x, dz = g.z - 1.2 - h.z, l = Math.hypot(s.x, s.z);
      if (l < 0.35 || (s.x * dx + s.z * dz) / (l * (Math.hypot(dx, dz) || 1)) < 0.3) return false;
      Object.assign(a, { pa: true, s: 0, y: 0.01, vy: T.upp, rysning: -1, rysta: 0 });
      h.ombord = 'katten';
      bygg.hand('kontor:kattupp', h.x, 0.6, h.z, i);
    }
    // Framåt är uppför. Åt sidan går också, så länge det är mest framåt.
    const upp = klam(-s.z + Math.abs(s.x) * 0.25, -1, 1), biter = this.lage === 'biten';
    a.s = biter ? a.s : klam(a.s + upp * (upp > 0 ? T.klattrar : 4) * DT, 0, this.langd);
    if (s.hopp > 0 && a.y <= 0) (a.vy = T.hopp), h.antalHopp++;
    a.vy -= T.tyngd * DT;
    a.y = Math.max(0, a.y + a.vy * DT);
    if (a.y <= 0) a.vy = 0;
    const p = langs(this.vag, a.s), forr = [h.x, h.y, h.z];
    const mal = [p.x, p.y + a.y, p.z], d = Math.hypot(mal[0] - h.x, mal[1] - h.y, mal[2] - h.z), f = d > 0.5 ? Math.min(1, (11 * DT) / d) : 1;
    a.brant = klam(a.brant + (p.brant > 0.75 && a.y <= 0 ? DT : -DT) / 0.16, 0, 1);
    Object.assign(h, { x: blanda(h.x, mal[0], f), y: blanda(h.y, mal[1], f), z: blanda(h.z, mal[2], f), ombord: 'katten', paMarken: a.y <= 0, vy: 0, fast: '', knuffar: false, snurr: 0, klattrar: a.brant });
    h.vx = (h.x - forr[0]) / DT;
    h.vz = (h.z - forr[2]) / DT;
    h.vinkel += vrid(h.vinkel, p.vinkel + (upp < -0.2 ? Math.PI : 0)) * Math.min(1, DT * 12);
    if (a.s <= 0 && upp < -0.4) this.avArmen(0);
    else if (s.formaga > 0 && this.lage === 'fast' && this.vidSpannet) this.biter(h, i);
    else if (!this.vidSpannet) bygg.knapp(i, s);
    return true;
  }
  /** Sitter han vid spännet? */
  get vidSpannet() { return this.arm.pa && this.arm.s > this.langd - 0.7; }
  private biter(h: HundLage, i: I) {
    const { k } = this, p = this.vag[this.vag.length - 1];
    k.bit(i, p[0] * 0.7, p[1] + 0.5, p[2] + 0.4);
    k.r.bygg.hand('kontor:kattbett', h.x, h.y + 0.5, h.z, i, this.bett);
    this.byt('biten');
  }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    const { k } = this, { stor, v } = k.r, g = this.skugga, h = v.hundar[i], n = i === stor ? 1 : 0, R = T.radie + v.typer[i].kropp.radie;
    if (this.lage === 'fast') {
      const ut = this.sida ? -1 : 1;
      if (i === stor) return { x: g.x - ut * 0.9, z: g.z + 2.1, nara: 1, gor: 'hall' };
      return this.hallen || this.arm.pa ? { x: g.x, z: g.z - 0.4, nara: 0.1 } : { x: g.x + ut * 2.4, z: g.z + 1.5, nara: 0.4 };
    }
    // Skuggan har stannat: bort därifrån, inåt mitten och framåt.
    if ((this.lage === 'laser' || this.lage === 'slar') && avst(h, g.x, g.z) < R + 0.5) return { x: g.x + (g.x < 0 ? 1 : -1) * (R + 0.9), z: g.z + 1.8, nara: 0.2 };
    const lockar = this.bett === 2 || this.mot === i || (this.lage === 'vilar' && (this.bett === 1) === (i === stor));
    if (lockar && this.lage !== 'laser' && this.lage !== 'slar' && this.lage !== 'nere') return { x: TEJPEN.x[n], z: TEJPEN.z, nara: 0.35 };
    // Den andra väntar bredvid vännens remsa, utanför tassens räckhåll.
    const vid = this.bett === 2 ? n : n ? 0 : 1;
    return { x: TEJPEN.x[vid] + (vid ? -1 : 1) * 3.7, z: TEJPEN.z + 2.4, nara: 0.4 };
  }
  kompis(i: I, s: Styrning): Styrning | null {
    const a = this.arm;
    if (i !== this.k.r.liten || !a.pa) return null;
    if (this.vidSpannet) return (s.formaga = this.t % 0.4 < DT ? 1 : 0), s;
    s.z = -1;
    if (a.rysning > a.s && a.rysning - a.s < 3.6 && a.y <= 0) s.hopp = 1;
    return s;
  }
}
