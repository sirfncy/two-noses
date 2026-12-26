import { expect, test } from 'vitest';
import { iSkogen } from '../src/regler/skogen';
import { Kompis } from '../src/regler/kompis';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare } from './spela';

const { skapa, vidSkal } = spelare(bokskogen);
test('kameran glider hela kapitlet, den börjar aldrig med ett ryck', async () => {
  const { skogskameran } = await import('../src/spelskarm/skogskamera'), v = await skapa(vidSkal(0)), k = [new Kompis(true), new Kompis(true)], { trad, uggla } = iSkogen(v), ryck = new Map<string, number>();
  const mal = () => { const { y = 0, bort = 0, titt = 0, hojd = 0.68, mer = 0 } = skogskameran(v) ?? {}; return [y, bort, titt, hojd * 8, mer]; };
  v.auto[0] = v.auto[1] = true;
  for (let n = 0, fore = mal(); n < 60 * 330 && !v.klar; n++) {
    const y = v.hundar.map((h) => h.y), z = v.hundar.map((h) => h.z);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    const nu = mal(), langst = Math.max(...nu.map((q, i) => Math.abs(q - fore[i]))), flyttad = v.hundar.some((h, i) => Math.abs(h.y - y[i]) > 0.5 || Math.abs(h.z - z[i]) > 0.5);
    fore = nu;
    // Under filmerna, när trädet vaknar och när ugglan flyger, syns det inte att den vanliga kameran flyttar sig.
    if (flyttad || (trad.fas === 'vaknar' && trad.t > 0.95) || uggla.lage === 'flyger') continue;
    if (langst > 1) ryck.set(`${v.moment()?.id} ${v.hundar.map((h) => [h.x, h.y, h.z].map((q) => q.toFixed(1)).join(' ')).join(' | ')}`, langst);
  }
  expect(v.klar).toBe(true);
  expect([...ryck]).toEqual([]);
});
