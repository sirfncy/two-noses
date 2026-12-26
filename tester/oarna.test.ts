import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, expect, test } from 'vitest';
import { skalX, type Block } from '../src/regler/bana';
import { INST } from '../src/installningar';
import { bortom, skalen } from '../src/regler/djungel/stenarna';
import { bitarna, inat, inne, kantlinje, omkrets, yta } from '../src/regler/strand';
import { Varld } from '../src/regler/varld';
import { tillSanden } from '../src/regler/oken/sandkant';
import { HUNDAR } from '../src/karaktarer';
import { KAPITEL, kapitel } from '../src/varldar';
import { djungeln, RUINEN } from '../src/varldar/djungeln';
import { fjalluddar, norrskenskanten } from '../src/varldar/fjallkust';
import { HOJD } from '../src/varldar/norrskensfjallet';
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
  // Sidornas bukter har sin plats i banan, så där räknas bara hur stora de är.
  const formen = ({ strand }: Block) => JSON.stringify([strand!.horn, strand!.bukter?.map((k) => [k[0], ...k.slice(k[0] === 'v' || k[0] === 'h' ? 2 : 1)])]);
  for (const b of BANOR) for (const [n, q] of b.block.entries()) { const o = b.block[n + 1]; if (q.strand && o?.strand) expect(formen(q)).not.toBe(formen(o)); }
});

test('vattnen i ruinen ringlar men blir aldrig så smala att någon kan hoppa över utan stenarna', () => {
  const lika = (a: number, b: number) => Math.abs(a - b) < 0.01, X = Array.from({ length: 109 }, (_, i) => -13.5 + i / 4);
  for (const r of RUINEN) {
    const har = djungeln.block.find((b) => b.strand && b.b > 26 && lika(b.z - b.d / 2, r.kant))!, dar = djungeln.block.find((b) => b.strand && b.b > 26 && lika(b.z + b.d / 2, bortom(r)))!;
    const smalast = Math.min(...X.flatMap((x) => X.map((u) => Math.hypot(x - u, kantlinje(har, 'bak', x) - kantlinje(dar, 'fram', u)))));
    expect(smalast, `vid ${r.kant}`).toBeGreaterThan(INST.rorelse.hopplangd + INST.rorelse.fart * INST.rorelse.kantTid + 0.9);
    // Där stenarna ligger är stranden rak, så att språnget är lika långt som förut.
    for (const dx of [-1, 0, 1]) { const x = skalen(r, 0)[0] + dx; expect(kantlinje(har, 'bak', x)).toBeCloseTo(r.kant, 1); expect(kantlinje(dar, 'fram', x)).toBeCloseTo(bortom(r), 1); }
  }
});

test('uddarna på fjället sitter på sin avsats, begraver ingenting och gör ingen klyfta så smal att någon kan hoppa över', () => {
  const b = kapitel('norrskensfjallet')!, uddar = fjalluddar(HOJD, norrskenskanten(b.block)), fel: string[] = [], stor = (q: Block) => q.typ === 'osynlig' && !q.rund && q.slutt === undefined;
  const avstand = (u: Block, q: Block) => Math.hypot(Math.max(Math.abs(u.x - q.x) - q.b / 2, 0), Math.max(Math.abs(u.z - q.z) - q.d / 2, 0)) - u.b / 2;
  for (const u of uddar) {
    const namn = `udden vid ${u.x}, ${u.z}`, hemma = b.block.filter((q) => !uddar.includes(q) && q.typ === 'osynlig' && q.slutt === undefined && Math.abs(q.topp - u.topp) < 0.01 && (q.rund ? Math.hypot(u.x - q.x, u.z - q.z) < q.b / 2 : avstand(u, q) <= -u.b / 2));
    if (!hemma.length) fel.push(`${namn} sitter löst`);
    // Björnens egen väg till höger om sjön når ingen hund, så där får kanten bukta ut hur långt som helst.
    if (Math.abs(u.x) + u.b / 2 > 14 && u.x - u.b / 2 < 10.8) fel.push(`${namn} når utanför banan`);
    const iAvsatsen = (x: number, z: number) => hemma.some((q) => (q.rund ? Math.hypot(x - q.x, z - q.z) < q.b / 2 : Math.abs(x - q.x) < q.b / 2 && Math.abs(z - q.z) < q.d / 2));
    for (const [vad, lista] of [['ben', b.godis], ['guldben', b.ben]] as const) lista.forEach((g, n) => { if (Math.hypot(g.x - u.x, g.z - u.z) < u.b / 2 + 0.4 && (g.y ?? 0) < u.topp && !iAvsatsen(g.x, g.z)) fel.push(`${vad} ${n} ligger i ${namn}`); });
    // Mark lika högt på andra sidan en klyfta: där får det inte bli trängre än fem meter.
    const lika = b.block.filter((q) => stor(q) && Math.abs(q.topp - u.topp) < 0.6), ihop = new Set(hemma), nuddar = (p: Block, q: Block) => Math.abs(p.x - q.x) <= (p.b + q.b) / 2 + 0.01 && Math.abs(p.z - q.z) <= (p.d + q.d) / 2 + 0.01;
    for (const p of ihop) for (const q of lika) if (nuddar(p, q)) ihop.add(q);
    const nara = lika.filter((q) => !ihop.has(q)).map((q) => avstand(u, q)).filter((d) => d > 0.3), minst = Math.min(9, ...nara);
    if (minst < 5) fel.push(`${namn}: bara ${minst.toFixed(1)} m till nästa avsats`);
  }
  expect(fel).toEqual([]);
});

test('vikarna i den heta sanden gör den bara mindre: det som var svalt är fortfarande svalt', () => {
  for (const y of OKEN.hetta.falt) for (let x = -13.8; x <= 13.8; x += 0.3) for (let z = y[2] - 3; z <= y[3] + 3; z += 0.3) if (tillSanden(y, x, z) < 0) expect(x >= y[0] && x <= y[1] && z >= y[2] && z <= y[3], `(${x.toFixed(1)}, ${z.toFixed(1)})`).toBe(true);
});
