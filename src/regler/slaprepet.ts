import { INST } from '../installningar';
import type { Mal } from './bana';
import { mjuk, type P3 } from './fjallvagar';
import type { Kulbana } from './kulan';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Det röda repet som hundarna bär mellan sig, med var sin ände i munnen. Det släpar efter dem över isen, så det tar längre tid för repet att komma förbi snögubbens huvud än för tassarna.
 * På andra sidan behövs det: linan i isbågen är för kort. Den lilla hakar fast sin ände i kroken på linan och den stora sin i stolpen, och då räcker det hela vägen.
 * Repet är en rad punkter på marken. Reglerna och bilden läser samma punkter.
 */
const DT = INST.steg, R = INST.fjall.slap;
const N = R.punkter, BIT = R.langd / (N - 1);

export interface Slapplats {
  id: string;
  /** Pinnen där kroken i linans ände hänger och väntar. */
  krok: P3;
  /** Stolpen som den stora ska fästa sin ände i, och repplatsen den hör till. */
  stolpe: P3;
  rep: string;
  /** Till höger om `x` och bortom `z` är det ingen mark. Där ligger repet kvar längs kanten. */
  kant: { x: number; z: number };
  /** Det som står på marken och som repet lägger sig runt: x, z och radie. */
  runt: [x: number, z: number, r: number][];
}
/** Var en ände sitter: på sin pinne vid isen, i munnen, i snön där någon tappade den eller fast vid linans krok och stolpen. */
export type Fast = 'pinnen' | 'mun' | 'snon' | 'framme';

export class Slaprepet {
  /** Punkterna från den lillas ände till den storas. */
  readonly x: number[];
  readonly z: number[];
  private fx: number[];
  private fz: number[];
  /** Den lillas ände först. */
  readonly ande: [Fast, Fast];
  /** Där en ände ligger när ingen har den. */
  readonly plats: [[number, number], [number, number]];
  /** Båda ändarna sitter där de ska, så nu går det att svinga i repet. */
  klart: boolean;
  /** Sekunder sedan det blev klart. */
  tid = 0;
  private trygg: [[number, number], [number, number]];
  /** En ände som just har bytt plats glider dit: varifrån, och hur länge sedan. */
  private byte: { hur: Fast; x: number; z: number; t: number }[];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Slapplats, private kula: Kulbana, over: boolean) {
    // En sparning från tiden innan repet behövdes, där de redan är förbi klyftan.
    this.klart = bygg.lost(d.id) || bygg.lost('snobron');
    if (this.klart) this.tid = 99;
    const { pinnar, spar, bort } = kula;
    this.ande = this.klart ? ['framme', 'framme'] : over ? ['snon', 'snon'] : ['pinnen', 'pinnen'];
    this.plats = this.klart ? [[d.krok[0], d.krok[2]], [d.stolpe[0], d.stolpe[2]]] : over ? [[spar[0] * 1.3, bort - 0.25], [spar[1] * 1.3, bort - 0.65]] : [[pinnar[0][0], pinnar[0][2]], [pinnar[1][0], pinnar[1][2]]];
    this.trygg = [[...this.plats[0]], [...this.plats[1]]];
    this.byte = this.ande.map((hur) => ({ hur, x: 0, z: 0, t: 1 }));
    this.x = Array(N).fill(0), this.z = Array(N).fill(0), this.fx = Array(N).fill(0), this.fz = Array(N).fill(0);
    this.lagg(...this.plats);
    const [kx, ky, kz] = d.krok;
    bygg.rund(kx, ky + 1, kz, 0.08, 1, true);
  }
  /** Lägger repet i en slinga mellan två punkter, som när någon har släppt det. */
  lagg([ax, az]: [number, number], [bx, bz]: [number, number]) {
    for (let k = 0; k < N; k++) {
      const f = k / (N - 1);
      this.x[k] = this.fx[k] = ax + (bx - ax) * f;
      this.z[k] = this.fz[k] = az + (bz - az) * f + Math.sin(f * Math.PI) * (0.5 + 0.35 * Math.sin(f * 9.4));
    }
    for (let k = 0; k < 40; k++) this.slapa();
  }
  hund(n: 0 | 1) {
    return this.v.med(n ? 'klibb' : 'skall');
  }
  /** Har hunden en ände i munnen? */
  bar(i: 0 | 1) {
    return this.ande[i === this.hund(0) ? 0 : 1] === 'mun';
  }
  private nosen(n: 0 | 1): [number, number] {
    const h = this.v.hundar[this.hund(n)];
    return [h.x + Math.sin(h.vinkel) * 0.35, h.z + Math.cos(h.vinkel) * 0.35];
  }
  /** Dit repet går från en ände: rakt till den andra, eller till hörnet av kanten om det är hål emellan. */
  private vidare(n: 0 | 1): [x: number, z: number, mer: number] {
    const { x, z, d: { kant: k } } = this, a = n ? N - 1 : 0, b = N - 1 - a, over = (q: number, w: number) => x[q] > k.x && z[q] > k.z && x[w] < k.x && z[w] < k.z;
    if (over(a, b) || over(b, a)) {
      const f = (k.x - x[a]) / (x[b] - x[a] || 1);
      if (z[a] + (z[b] - z[a]) * f < k.z) return [k.x, k.z, Math.hypot(x[b] - k.x, z[b] - k.z)];
    }
    return [x[b], z[b], 0];
  }
  /** Hur långt repet måste räcka mellan ändarna. */
  get spann() {
    const [x, z, mer] = this.vidare(0);
    return Math.hypot(this.x[0] - x, this.z[0] - z) + mer;
  }
  /** Har hunden tappat sin ände, och ligger den i snön? */
  tappad(i: 0 | 1) {
    return this.ande[i === this.hund(0) ? 0 : 1] === 'snon';
  }
  /** Ligger någon del av repet så här nära en punkt? */
  ror(x: number, z: number, r: number) {
    for (let k = 1; k < N; k++) {
      const ax = this.x[k - 1], az = this.z[k - 1], dx = this.x[k] - ax, dz = this.z[k] - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(ax + dx * f - x, az + dz * f - z) < r) return true;
    }
    return false;
  }

  /** Är repet sträckt kommer den som har änden i munnen inte längre bort från vännen. Ligger den andra änden lös i snön följer den med. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    if (this.klart || !this.bar(i) || this.tappad((1 - i) as 0 | 1) || this.spann < R.langd - 0.15) return null;
    const [mx, mz] = this.vidare(i === this.hund(0) ? 0 : 1), dx = h.x - mx, dz = h.z - mz, l = Math.hypot(dx, dz) || 1, ut = (s.x * dx + s.z * dz) / l;
    return ut > 0 ? { ...s, x: s.x - (ut * dx) / l, z: s.z - (ut * dz) / l } : null;
  }
  /** Glider de isär på isen svänger det sträckta repet in dem, så att de far vidare bredvid varandra. */
  stracker(h: HundLage, i: 0 | 1, glid: { dx: number; dz: number }) {
    if (this.klart || !this.bar(i) || this.tappad((1 - i) as 0 | 1) || this.spann < R.langd) return;
    const [mx, mz] = this.vidare(i === this.hund(0) ? 0 : 1), dx = h.x - mx, dz = h.z - mz, l = Math.hypot(dx, dz) || 1, ut = (glid.dx * dx + glid.dz * dz) / l, x = glid.dx - (ut * dx) / l, z = glid.dz - (ut * dz) / l, q = Math.hypot(x, z);
    if (ut > 0 && q > 0.35) (glid.dx = x / q), (glid.dz = z / q);
  }
  /** Datorns hund som står i ett sträckt rep väntar på vännen, den har inte kört fast. */
  trampar(i: 0 | 1) {
    return !this.klart && this.bar(i) && this.spann > R.langd - 0.4;
  }

  /** `over` är sant när båda har kommit förbi isen. `fast` när repet sitter på snögubbens huvud och inte ligger på marken. */
  steg(over: boolean, fast: boolean) {
    if (this.klart) return void (this.tid += DT);
    if (this.v.hundar.every((h) => h.z < -34)) return;
    for (const n of [0, 1] as const) this.anden(n, over);
    if (this.ande.every((q) => q === 'framme')) {
      this.klart = true;
      const [x, y, z] = this.d.krok;
      this.bygg.hand('fjall:repetklart', x, y + 1, z);
      this.bygg.framsteg();
    }
    if (!fast) this.slapa();
  }
  private anden(n: 0 | 1, over: boolean) {
    const { d, kula } = this, i = this.hund(n), h = this.v.hundar[i], hur = this.ande[n], [px, , pz] = kula.pinnar[n], nara = ([x, z]: [number, number], r: number) => Math.hypot(h.x - x, h.z - z) < r, uppe = Math.abs(h.y - kula.y) < 0.5;
    if (hur === 'framme') return;
    // Kom någon över utan att ta sin ände, som i en bubbla, har den följt med vännen.
    if (hur === 'pinnen' && over) {
      this.ande[n] = uppe && !h.bubbla ? 'mun' : 'snon';
      this.plats[n] = [kula.spar[n] * 1.3, kula.bort - 0.25 - n * 0.4];
      return;
    }
    if (hur === 'snon' && this.spann > R.langd) {
      const p = this.plats[n], [mx, mz] = this.vidare(n), dx = mx - p[0], dz = mz - p[1], l = Math.hypot(dx, dz) || 1, dra = Math.min(l, this.spann - R.langd);
      p[0] += (dx / l) * dra, p[1] += (dz / l) * dra;
      this.paMarken(p, 0.7);
    }
    if (hur !== 'mun') {
      const tar = !h.bubbla && (hur === 'pinnen' ? h.z > kula.bort - 1.5 && (nara([px, pz], 1.5) || h.z < pz + 0.4) : Math.abs(h.y - kula.y) < 1 && !h.ombord && nara(this.plats[n], R.tar));
      if (!tar) return;
      this.ande[n] = 'mun';
      if (hur === 'snon') this.bygg.hand('fjall:tarrepet', h.x, h.y + 0.4, h.z, i);
      return;
    }
    if (!over) {
      if (h.bubbla || h.z > pz + 5 || h.z < kula.bort - 1.5) (this.ande[n] = 'pinnen'), (this.plats[n] = [px, pz]);
      return;
    }
    const till = n ? d.stolpe : d.krok;
    if (uppe && h.paMarken && !h.ombord) this.trygg[n] = [h.x, h.z];
    // Den som ramlar ner i klyftan eller far i väg i en bubbla tappar sin ände, och den ligger kvar där hunden stod senast.
    if (h.bubbla || h.y < kula.y - 0.6 || this.spann > R.langd + 1.6) (this.ande[n] = 'snon'), this.paMarken((this.plats[n] = [...this.trygg[n]]), 0.7);
    else if (uppe && nara([till[0], till[2]], n ? R.fast[1] : R.fast[0])) {
      this.ande[n] = 'framme';
      this.plats[n] = [till[0], till[2]];
      this.bygg.hand('fjall:hakar', till[0], till[1] + 0.8, till[2], i, n);
    }
  }
  /** Ett steg för punkterna: de far vidare lite, håller ihop och väjer för det som står i vägen. */
  private slapa() {
    const { x, z, fx, fz, d } = this, { is } = this.kula, sist = N - 1;
    for (let k = 1; k < sist; k++) {
      // På isen glider repet, i snön ligger det nästan still.
      const g = Math.abs(z[k] - is.z) < is.d ? R.glid[0] : R.glid[1], nx = x[k] + (x[k] - fx[k]) * g, nz = z[k] + (z[k] - fz[k]) * g;
      fx[k] = x[k], fz[k] = z[k], x[k] = nx, z[k] = nz;
    }
    for (const n of [0, 1] as const) {
      const k = n ? sist : 0;
      const b = this.byte[n], [tx, tz] = this.ande[n] === 'mun' ? this.nosen(n) : this.plats[n];
      if (b.hur !== this.ande[n]) Object.assign(b, { hur: this.ande[n], x: x[k] - tx, z: z[k] - tz, t: 0 });
      b.t = Math.min(1, b.t + DT / R.byter);
      const kvar = 1 - mjuk(b.t);
      [fx[k], fz[k]] = [x[k], z[k]];
      [x[k], z[k]] = [tx + b.x * kvar, tz + b.z * kvar];
    }
    /** Flyttar två punkter mot rätt avstånd. Ändarna sitter fast. */
    const jamka = (a: number, b: number, l: number, hur: number) => {
      const dx = x[b] - x[a], dz = z[b] - z[a], q = Math.hypot(dx, dz) || 1e-6, wa = a === 0 ? 0 : 1, wb = b === sist ? 0 : 1, f = ((q - l) / q) * hur / (wa + wb || 1);
      x[a] += dx * f * wa, z[a] += dz * f * wa, x[b] -= dx * f * wb, z[b] -= dz * f * wb;
    };
    const lang = (a: number, b: number) => Math.hypot(x[b] - x[a], z[b] - z[a]);
    for (let varv = 0; varv < R.varv; varv++) {
      for (let k = 0; k < sist; k++) { const l = lang(k, k + 1); if (l > BIT) jamka(k, k + 1, BIT, 1); else if (l < BIT * 0.85) jamka(k, k + 1, BIT * 0.85, 0.3); }
      // Ett rep viker sig aldrig tvärt.
      for (let k = 0; k < sist - 1; k++) if (lang(k, k + 2) < BIT * 1.6) jamka(k, k + 2, BIT * 1.6, 0.25);
      for (let k = 1; k < sist; k++) {
        for (const [ox, oz, r] of d.runt) {
          const dx = x[k] - ox, dz = z[k] - oz, l = Math.hypot(dx, dz);
          if (l < r) (x[k] = ox + (dx / (l || 1)) * r), (z[k] = oz + (dz / (l || 1)) * r);
        }
        const p: [number, number] = [x[k], z[k]];
        this.paMarken(p);
        [x[k], z[k]] = p;
      }
    }
  }
  /** Över kanten ligger det inget rep. Det trycks tillbaka den kortaste vägen, och en lös ände en bit till så att man når den. */
  private paMarken(p: [number, number], in_ = 0) {
    const x = this.d.kant.x - in_, z = this.d.kant.z + in_, ux = p[0] - x, uz = z - p[1];
    if (ux > 0 && uz > 0) { if (ux < uz) p[0] = x; else p[1] = z; }
  }

  /** Dit hunden ska: till sin ände om den har tappat den, annars till kroken eller stolpen. */
  mal(i: 0 | 1): Mal | null {
    const n = i === this.hund(0) ? 0 : 1, [x, z] = this.plats[n], { krok, stolpe } = this.d;
    if (this.ande[n] === 'snon') return { x, z, nara: 0.4 };
    return n ? { x: stolpe[0] + 0.7, z: stolpe[2] + 0.95, nara: 0.35 } : { x: krok[0] - 0.55, z: krok[2] + 0.35, nara: 0.35 };
  }
  runt(): [number, number, number][] {
    return [[this.d.krok[0], this.d.krok[2], 0.1]];
  }
  losta() {
    return this.klart ? [this.d.id] : [];
  }
}
