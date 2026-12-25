import type { Bana, Block } from '../regler/bana';
import { inne } from '../regler/strand';
import type { Varld } from '../regler/varld';
import { KAPITELVYER } from './kapitelvy';

/** Vad en hund går på. Det avgör bara hur tassarna låter. */
export type Underlag = 'gras' | 'jord' | 'tra' | 'sten' | 'vatten' | 'sand' | 'lov' | 'sno';
const MARKEN: Partial<Record<Bana['miljo'], Underlag>> = { tradgard: 'gras', aker: 'jord', skog: 'lov', hav: 'sand', fabrik: 'sten', rymd: 'sand', oken: 'sand', djungel: 'gras', kontor: 'sten' };
const FORMEN: Partial<Record<NonNullable<Block['form']>, Underlag>> = { stubbe: 'tra', bjork: 'tra', ronn: 'tra', lador: 'tra', slant: 'gras', bal: 'lov', balar: 'lov', rulle: 'lov' };
const pa = (q: Block, x: number, z: number) => {
  if (q.strand) return inne(q, x, z) > -0.15;
  const c = Math.cos(q.vrid ?? 0), s = Math.sin(q.vrid ?? 0), dx = x - q.x, dz = z - q.z, u = dx * c - dz * s, w = dx * s + dz * c;
  return q.rund ? Math.hypot(dx, dz) < q.b / 2 + 0.2 : Math.abs(u) < q.b / 2 + 0.15 && Math.abs(w) < q.d / 2 + 0.15;
};
export function underlag(v: Varld, i: number, sank: number): Underlag {
  const h = v.hundar[i], marken = MARKEN[v.bana.miljo] ?? 'gras';
  if (sank > 0.05) return 'vatten';
  const eget = KAPITELVYER[v.bana.miljo]?.underlag?.(v, i);
  if (eget) return eget;
  // Det översta blocket precis under tassarna.
  let bast: Block | null = null;
  for (const q of v.bana.block) if (Math.abs(q.topp - h.y) < 0.35 && (!bast || q.topp > bast.topp) && pa(q, h.x, h.z)) bast = q;
  if (!bast) return h.y > 0.5 ? 'tra' : marken;
  if (bast.typ === 'bro') return 'tra';
  if (bast.form) return FORMEN[bast.form] ?? 'sten';
  return bast.typ === 'hylla' ? 'sten' : marken;
}
