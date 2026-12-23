import { INST } from '../installningar';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Isfläckarna i snön, stora och små. Den som rör en glider rakt fram åt det håll den kom, och går inte att styra förrän den är av isen igen.
 * Tar det stopp mot något står hunden still en stund, och sedan skjuter den ifrån åt det håll spaken pekar. Därför kan ingen bli sittande.
 */
const DT = INST.steg, N = INST.fjall.flack;
export interface Isflack {
  x: number;
  /** Höjden i mitten. I en backe följer isen marken. */
  y: number;
  z: number;
  /** Halva bredden och halva djupet, i meter. */
  b: number;
  d: number;
  vrid?: number;
  /** Hur mycket kanten buktar. 1 är som vanligt, och 0 är en slät ellips. */
  jamn?: number;
}

/** Hur långt innanför kanten en punkt ligger, i meter. Minus är utanför. Kanten buktar lite, olika på varje fläck, och bilden ritar samma form. */
export function innanfor(q: Isflack, x: number, z: number) {
  const dx = x - q.x, dz = z - q.z, c = Math.cos(q.vrid ?? 0), s = Math.sin(q.vrid ?? 0), u = (dx * c - dz * s) / q.b, w = (dx * s + dz * c) / q.d;
  return (flackkant(q, Math.atan2(w, u)) - Math.hypot(u, w)) * Math.min(q.b, q.d);
}
/** Så långt ut går kanten åt varje håll, där 1 är en slät ellips. */
export function flackkant(q: Isflack, v: number) {
  const n = q.x * 1.7 + q.z * 0.9;
  return 1 + (q.jamn ?? 1) * (0.1 * Math.sin(2 * v + n) + 0.09 * Math.sin(3 * v + n * 2.3) + 0.04 * Math.sin(5 * v + n * 4.1));
}

/** En hund som glider: åt vilket håll, hur länge, hur länge den har stått still mot något och var den var senast. */
export interface Glid { dx: number; dz: number; tid: number; still: number; x: number; z: number; steg: number }
export class Isflackar {
  readonly nu: [Glid | null, Glid | null] = [null, null];
  /** Så länge till står den som har tagit stopp still. */
  private vila = [0, 0];
  constructor(private v: Varld, private bygg: Byggare, readonly flackar: Isflack[]) {}
  /** Fläcken som hunden är på eller rakt över. */
  under(h: { x: number; y: number; z: number }, marginal = 0) {
    return this.flackar.find((q) => Math.abs(h.y - q.y) < 3 && innanfor(q, h.x, h.z) > marginal);
  }
  /** Vad spaken gör på isen: ingenting. Hunden fortsätter rakt fram, också i ett hopp, tills den är av. null: som vanligt. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    const nr = this.v.stegNr, pa = this.under(h, this.nu[i] ? -0.05 : 0.08);
    let q = this.nu[i];
    this.vila[i] -= DT;
    // Något annat tog över hunden, eller så är den av isen.
    if (q && (q.steg !== nr - 1 || !pa)) {
      if (!pa) this.bygg.hand('fjall:avisen', h.x, h.y, h.z, i);
      q = this.nu[i] = null;
    }
    if (!pa || (!q && !h.paMarken)) return null;
    if (this.vila[i] > 0) return { ...s, x: 0, z: 0 };
    if (!q) {
      const v = Math.hypot(h.vx, h.vz), l = Math.hypot(s.x, s.z), [dx, dz] = v > 1 ? [h.vx / v, h.vz / v] : l > 0.3 ? [s.x / l, s.z / l] : [0, 0];
      if (!dx && !dz) return null;
      q = this.nu[i] = { dx, dz, tid: 0, still: 0, x: h.x, z: h.z, steg: nr };
      this.bygg.hand('fjall:halkar', h.x, h.y, h.z, i);
    }
    // Kommer den ingen vart har den tagit stopp mot något.
    q.still = q.tid > 0.3 && Math.hypot(h.x - q.x, h.z - q.z) < DT ? q.still + DT : 0;
    q.tid += DT;
    Object.assign(q, { x: h.x, z: h.z, steg: nr });
    if (q.still > 0.1) {
      this.nu[i] = null;
      this.vila[i] = N.vila;
      return { ...s, x: 0, z: 0 };
    }
    const extra = N.extra * Math.min(1, q.tid / 0.4);
    this.bygg.skjuts(i, q.dx * extra, q.dz * extra);
    return { ...s, x: q.dx, z: q.dz };
  }
}
