import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, expect, test } from 'vitest';
import { skalX, type Block } from '../src/regler/bana';
import { bitarna, inat, inne, omkrets, yta } from '../src/regler/strand';
import { Varld } from '../src/regler/varld';
import { tillSanden } from '../src/regler/oken/sandkant';
import { HUNDAR } from '../src/karaktarer';
import { KAPITEL } from '../src/varldar';
import { OKEN } from '../src/varldar/oknen';

// Öarnas form (`strand`): kropparna, bilden och datorns hund läser samma kant, och den får aldrig ta bort golvet under något.
beforeAll(() => RAPIER.init());
const BANOR = KAPITEL.filter((b) => b.block.some((q) => q.strand));
const OAR = BANOR.flatMap((b) => b.block.flatMap((q, n) => (q.strand ? [{ namn: `${b.id} ${n} vid ${q.z}`, q }] : [])));
const iRektangeln = (q: Block, x: number, z: number) => Math.abs(x - q.x) <= q.b / 2 && Math.abs(z - q.z) <= q.d / 2;

test('kropparna täcker precis hela ön: inget hål och inget utanför kanten', () => {
  for (const { namn, q } of OAR) {
    const { mitt: [x0, x1, z0, z1], krans } = bitarna(q), hela = yta(omkrets(q).map((p) => [p.x, p.z] as const)), lagt = (x1 - x0) * (z1 - z0) + krans.reduce((a, h) => a + yta(h), 0);
    expect({ namn, skiljer: Math.abs(lagt - hela) / hela < 0.006, antal: krans.length < 200 }, `${namn}: ${lagt.toFixed(2)} mot ${hela.toFixed(2)}, ${krans.length} bitar`).toEqual({ namn, skiljer: true, antal: true });
  }
});

test.each(BANOR.map((b) => [b.id, b] as const))('%s: fysiken har golv precis dit formen når', async (_, bana) => {
  // Banan utan former är jämförelsen: där ett band eller en bro ansluter finns det golv även utanför kanten.
  const rak = { ...bana, block: bana.block.map((q): Block => ({ ...q, strand: undefined })) }, v = await Varld.skapa(HUNDAR, bana), forr = await Varld.skapa(HUNDAR, rak), fel: string[] = [];
  const golv = (w: Varld, x: number, z: number, y: number) => { const g = (w as unknown as { stralNer(i: number, x: number, z: number, y: number): number | null }).stralNer(0, x, z, y + 0.3); return g !== null && g > y - 0.06; };
  for (const q of bana.block) if (q.strand) for (const [i, p] of omkrets(q).entries()) {
    if (i % 4 || Math.abs(p.x) > bana.bredd / 2 - 0.2 || p.z > bana.zMax - 0.2 || p.z < bana.zMin + 0.2) continue;
    for (const ut of [-0.12, 0.12]) {
      const x = p.x + p.nx * ut, z = p.z + p.nz * ut, har = golv(v, x, z, q.topp);
      if (ut < 0 ? !har && inne(q, x, z) > 0.08 : har && !(golv(forr, x, z, q.topp) && !iRektangeln(q, x, z)) && !bana.block.some((o) => o !== q && inne(o, x, z) > -0.05)) fel.push(`${ut < 0 ? 'hål' : 'luft'} (${x.toFixed(1)}, ${z.toFixed(1)}) ö ${q.z}`);
    }
  }
  expect(fel).toEqual([]);
});

test.each(BANOR.map((b) => [b.id, b] as const))('%s: allt som stod på ön står fortfarande på den', (_, bana) => {
  const saker: [string, number, number, number][] = [
    ...bana.godis.map((g, n): [string, number, number, number] => [`ben ${n}`, g.x, g.z, 0.35]), ...bana.ben.map((g, n): [string, number, number, number] => [`guldben ${n}`, g.x, g.z, 0.5]),
    ...bana.skalar.map((s, n): [string, number, number, number] => [`skål ${n}`, skalX(s), s.z, 1.6]), ...bana.runda.map((q): [string, number, number, number] => [`${q.typ}`, q.x, q.z, q.r]),
    ...bana.hyss.map((q): [string, number, number, number] => [q.typ, q.x, q.z, q.r]), ...bana.tunga.map((q): [string, number, number, number] => [q.id, q.x, q.z, q.r]),
  ];
  const fel = saker.flatMap(([namn, x, z, r]) => {
    const pa = bana.block.filter((q) => q.strand && iRektangeln(q, x, z));
    // Mitt i skarven mellan två stycken är det andra stycket lika mycket mark.
    const skarv = pa.length > 0 && bana.block.some((q) => !pa.includes(q) && q.typ !== 'mur' && Math.abs(q.topp - pa[0].topp) < 0.01 && iRektangeln(q, x, z));
    return pa.length && !skarv && !pa.some((q) => inne(q, x, z) > r) ? [`${namn} (${x}, ${z}): ${Math.max(...pa.map((q) => inne(q, x, z))).toFixed(2)} m från kanten`] : [];
  });
  expect(fel).toEqual([]);
});

test('den som står ytterst på kanten hittar in på ön', () => {
  for (const { namn, q } of OAR) for (const p of omkrets(q)) {
    const [x, z] = inat(q, p.x, p.z, 0.8);
    if (inne(q, x, z) < 0.5 || Math.hypot(x - p.x, z - p.z) > 2.6) expect(`${namn} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) -> (${x.toFixed(1)}, ${z.toFixed(1)}), ${inne(q, x, z).toFixed(2)} in`).toBe('en bit in');
  }
});

test('två öar efter varandra har aldrig samma form', () => {
  for (const b of BANOR) for (const [n, q] of b.block.entries()) { const o = b.block[n + 1]; if (q.strand && o?.strand) expect(JSON.stringify([q.strand.horn, q.strand.bukter?.map((k) => k[0])])).not.toBe(JSON.stringify([o.strand.horn, o.strand.bukter?.map((k) => k[0])])); }
});

test('vikarna i den heta sanden gör den bara mindre: det som var svalt är fortfarande svalt', () => {
  for (const y of OKEN.hetta.falt) for (let x = -13.8; x <= 13.8; x += 0.3) for (let z = y[2] - 3; z <= y[3] + 3; z += 0.3) if (tillSanden(y, x, z) < 0) expect(x >= y[0] && x <= y[1] && z >= y[2] && z <= y[3], `(${x.toFixed(1)}, ${z.toFixed(1)})`).toBe(true);
});
