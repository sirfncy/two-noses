import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type * as Vaxt from '../src/spelskarm/fjallvaxt';
import { FJALL, KROKAR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare } from './spela';
import { visad } from './vyn';

/** Vad som är granar och stenar, bland allt annat som står still på fjället. */
const sort = vi.hoisted(() => new Map<unknown, 'gran' | 'sten'>());
vi.mock('../src/spelskarm/fjallvaxt', async (hamta) => {
  const q = await hamta<typeof Vaxt>();
  return { ...q, gran: (...a: Parameters<typeof q.gran>) => { const g = q.gran(...a); g.forEach((k) => sort.set(k, 'gran')); return g; }, klump: (...a: Parameters<typeof q.klump>) => { const g = q.klump(...a); sort.set(g, 'sten'); return g; } };
});

/** Foten: hur långt ner formen når, och var den är där. */
function foten(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  let y = Infinity;
  for (let i = 0; i < p.count; i++) y = Math.min(y, p.getY(i));
  let [x, z, n] = [0, 0, 0];
  for (let i = 0; i < p.count; i++) if (p.getY(i) < y + 0.03) (x += p.getX(i)), (z += p.getZ(i)), n++;
  return { x: x / n, y, z: z / n };
}

test('varje gran, stuga och sten på fjället står på marken, och det finns mark där', async () => {
  const { Kallpensel } = await import('../src/spelskarm/fjall'), { STUGOR } = await import('../src/spelskarm/fjallbyn');
  const lagda: { typ: string; x: number; y: number; z: number }[] = [], lagg = Kallpensel.prototype.lagg;
  vi.spyOn(Kallpensel.prototype, 'lagg').mockImplementation(function (this: InstanceType<typeof Kallpensel>, z, ...g) { for (const q of g) if (sort.has(q)) lagda.push({ typ: sort.get(q)!, ...foten(q) }); lagg.call(this, z, ...g); });
  await visad(await spelare(bana).skapa());
  const { marken } = await import('../src/spelskarm/fjallvy'), { kant: [k0, k1], vatten } = FJALL.kanon, fel: string[] = [];
  expect(lagda.filter((q) => q.typ === 'gran').length).toBeGreaterThan(200);
  for (const { typ, x, y, z } of lagda) {
    // Stenarna i den varma källan står i vattnet, de i snömuren efter lavinen på varandra, och granen som bär repet lutar ut över klyftan.
    if ((typ === 'sten' && ((z < k0 && z > k1 && y < vatten) || Math.abs(z - FJALL.lavin.mur) < 1)) || (typ === 'gran' && Math.hypot(x - KROKAR.rep3[0], z - KROKAR.rep3[1]) < 3)) continue;
    const mark = Math.min(...[0, 1, 2, 3, 4].map((k) => (k ? marken.yta(x + Math.cos(k * 1.57) * 0.25, z + Math.sin(k * 1.57) * 0.25) : marken.yta(x, z))));
    // En gran ska inte heller stå djupt nere i snön.
    if (y > mark + 0.02 || (typ === 'gran' && y < mark - 1.2)) fel.push(`${typ} ${x.toFixed(1)}, ${z.toFixed(1)}: foten på ${y.toFixed(2)}, marken på ${mark.toFixed(2)}`);
  }
  for (const { x, z, s } of STUGOR) fel.push(...[-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * 1.5 * s, z + b * 1.3 * s])).filter(([a, b]) => marken.yta(a, b) < -50).map(() => `stugan ${x}, ${z}`));
  expect(fel).toEqual([]);
}, 120000);
