import { test } from 'vitest';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';

const { spela, vidSkal } = spelare(kontoret);
test('prov', async () => {
  const fran = Number(process.env.SKAL ?? 0), losta = (process.env.LOSTA ?? '').split(',').filter(Boolean);
  let sist = '', t0 = 0, n = 0;
  const visa = process.env.VISA?.split(',').map(Number);
  const { v, tid, moment, lage } = await spela({
    sparat: vidSkal(fran, losta), sekunder: Number(process.env.SEK ?? 320), extra: process.env.EXTRA !== '0',
    varje: (v) => {
      n++;
      const m = v.moment()?.id ?? '-';
      if (m !== sist) { console.log(`${(n / 60).toFixed(1).padStart(6)} ${sist.padEnd(14)} ${((n - t0) / 60).toFixed(1)} s`); sist = m; t0 = n; }
      if (visa && n / 60 >= visa[0] && n / 60 <= visa[1] && n % Math.round((visa[2] ?? 0.5) * 60) === 0) console.log(`   ${(n / 60).toFixed(1)} ${m} ` + v.hundar.map((h) => `(${h.x.toFixed(1)} ${h.y.toFixed(1)} ${h.z.toFixed(1)} ${h.ombord || h.fast || (h.knuffar ? 'k' : '')}${h.bubbla ? 'B' : ''})`).join(' '));
    },
  });
  if (process.env.LAGE) { const q = (v.egna as unknown as Record<string, Record<string, unknown>>)[process.env.LAGE]; console.log(JSON.stringify(Object.fromEntries(Object.entries(q).filter(([k, w]) => k !== 'r' && (typeof w !== 'object' || Array.isArray(w)) && typeof w !== 'function')), (k, w) => (k === 'form' ? undefined : typeof w === 'number' ? +w.toFixed(2) : w))); console.log(JSON.stringify(([0, 1] as const).map((i) => v.moment()?.[i === 0 ? 'skall' : 'klibb'](v, i)))); }
  console.log('SLUT', tid.toFixed(1), moment, JSON.stringify(lage), 'godis', v.godis.size, 'ben', v.ben.size, 'klar', v.klar);
}, 120000);
