import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana, data } from '../src/varldar/godisfabriken';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), E = 0, K = 1, D = data.lakrits, V = D.topp, TRYCK: Styrning = { ...STILLA, formaga: 1 }, DRAR: Styrning = { ...STILLA, z: 1, hallerFormaga: true };
async function framfor(n: 0 | 1) {
  const v = await skapa(vidSkal(1, [...lostaFore(bana, 1), ...(n ? ['lak1'] : [])])), g = D.steg[n];
  stall(v, E, g.x + 1.2, g.z + 1.6, V), stall(v, K, g.x - 1.9, g.z + 3.6, V);
  return { v, L: fabrik(v).lakritsen, g };
}
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) {
  let n = 0;
  for (; n < sek / INST.steg && !till?.(); n++) v.steg(styr(n));
  return n * INST.steg;
}
const tva = (v: Varld, vem: readonly (0 | 1)[] = [0, 1]) => { const k = [new Kompis(true), new Kompis(true)]; return (): [Styrning, Styrning] => [vem.includes(0) ? k[0].las(v, 0) : STILLA, vem.includes(1) ? k[1].las(v, 1) : STILLA]; };
/** Den lilla sätter sig i öglan och den stora spänner snöret. */
async function spant(n: 0 | 1, sikt = 0) {
  const q = await framfor(n), { v, L, g } = q;
  stall(v, E, g.x, g.z + 0.9, V), stall(v, K, g.x, g.z + 3, V);
  kor(v, 0.6, (k) => [k ? STILLA : TRYCK, STILLA]);
  kor(v, 2.4, () => [{ ...STILLA, x: Math.abs(sikt - L.snoren[n].sikt) > 0.15 ? Math.sign(sikt - L.snoren[n].sikt) : 0 }, DRAR]);
  return q;
}

test('två hundar tar sig förbi båda murarna på en kort stund', async () => {
  const { v, L } = await framfor(0);
  const tid = kor(v, 60, tva(v), () => v.hundar.every((h) => h.z < D.steg[1].mur - 0.6));
  expect({ ute: L.ute, snabbt: tid < 18 || tid }).toEqual({ ute: [1, 1], snabbt: true });
  expect(v.egna.losta!()).toEqual(expect.arrayContaining(['lak1', 'lak2']));
});
test('ingen kommer förbi på egen hand', async () => {
  for (const n of [0, 1] as const) for (const i of [0, 1] as const) {
    const { v, L, g } = await framfor(n);
    kor(v, 15, tva(v, [i]));
    expect({ n, i, ute: L.ute[n], z: v.hundar[i].z > g.mur }).toEqual({ n, i, ute: 0, z: true });
  }
});
test('släpper den stora när luckan är öppen, eller strax före, flyger den lilla igenom. Annars studsar den tillbaka på samma sida', async () => {
  for (const [nar, igenom] of [[0.3, true], [-0.25, true], [0.9, false]] as const) {
    const { v, L, g } = await spant(0);
    // nar är sekunder kvar tills den öppnas, eller negativt: så länge har den varit öppen.
    kor(v, 8, () => [STILLA, DRAR], () => Math.abs(L.tills(0, 0) - nar) < 0.02);
    kor(v, 0.05, () => [STILLA, STILLA]);
    expect(L.flykt?.traff).toBe(igenom);
    kor(v, 2.4, () => [STILLA, STILLA]);
    const h = v.hundar[E];
    expect({ nar, over: h.z < g.mur - 1, y: Math.abs(h.y - V) < 0.1, fri: h.paMarken && !h.ombord, miss: L.missar[0] }).toEqual({ nar, over: igenom, y: true, fri: true, miss: +!igenom });
  }
});
test('i den andra muren åker hålet, och den lilla kommer igenom bara när det är framme vid siktet samtidigt som den', async () => {
  for (const sikt of [0, 2.5, -2.5]) for (const nar of ['ratt', 'sent', 'fel'] as const) {
    const { v, L, g } = await spant(1, sikt);
    // Sent är just när hålet har åkt förbi, och fel är när det är långt borta.
    kor(v, 12, () => [STILLA, DRAR], () => !L.gar(1));
    kor(v, 12, () => [STILLA, DRAR], () => L.gar(1));
    if (nar !== 'ratt') kor(v, 12, () => [STILLA, DRAR], () => !L.gar(1));
    if (nar === 'fel') kor(v, 0.35, () => [STILLA, DRAR]);
    kor(v, 0.02, () => [STILLA, STILLA]);
    // Där den lilla är vid muren ska hålet också vara.
    let bredvid = 9;
    kor(v, 2.4, () => [STILLA, STILLA], () => { const h = v.hundar[E]; if (Math.abs(h.z - g.mur) < 0.12) bredvid = Math.min(bredvid, Math.abs(h.x - g.x - L.halet(1))); return false; });
    const h = v.hundar[E], igenom = nar === 'ratt';
    expect({ sikt, nar, over: h.z < g.mur - 1, iHalet: bredvid < 0.35, y: Math.abs(h.y - V) < 0.1, fri: h.paMarken && !h.ombord, miss: L.missar[1] }).toEqual({ sikt, nar, over: igenom, iHalet: igenom, y: true, fri: true, miss: +!igenom });
  }
});
test('hålet åker saktare för varje miss, och till sist kommer den lilla igenom hur sent vännen än släpper', async () => {
  const { v, L } = await spant(1), andel = () => { let ja = 0; kor(v, 9, () => { ja += +L.gar(1); return [STILLA, DRAR]; }); return (ja * INST.steg) / 9; }, vand = () => { const x: number[] = []; let forr = L.halet(1), at = 0; kor(v, 30, (n) => { const d = Math.sign(L.halet(1) - forr); if (d && at && d !== at) x.push(n * INST.steg); if (d) at = d; forr = L.halet(1); return [STILLA, DRAR]; }); return x[1] - x[0]; };
  const [forst, tid] = [andel(), vand()];
  L.missar[1] = 4;
  const [sedan, langre] = [andel(), vand()];
  L.missar[1] = INST.fabrik.mest;
  expect({ svart: forst < 0.35, lattare: sedan > forst * 1.8, saktare: langre > tid * 1.2, sist: andel() }).toEqual({ svart: true, lattare: true, saktare: true, sist: expect.closeTo(1, 1) });
});
test('ett slappt snöre ger bara ett litet skutt, och den lilla kan hoppa ur', async () => {
  const { v, L, g } = await framfor(0);
  stall(v, E, g.x, g.z + 0.9, V), stall(v, K, g.x, g.z + 3, V);
  kor(v, 0.6, (k) => [k ? STILLA : TRYCK, STILLA]);
  expect(L.snoren[0].vem).toBe(E);
  kor(v, 0.25, () => [STILLA, DRAR]);
  kor(v, 1, () => [STILLA, STILLA]);
  expect({ vem: L.snoren[0].vem, z: v.hundar[E].z > g.mur, pa: v.hundar[E].paMarken, miss: L.missar[0] }).toEqual({ vem: null, z: true, pa: true, miss: 1 });
  stall(v, E, g.x, g.z + 0.9, V);
  kor(v, 0.6, (k) => [k ? STILLA : TRYCK, STILLA]);
  kor(v, 0.8, (k) => [k ? STILLA : { ...STILLA, hopp: 1 }, STILLA]);
  expect({ vem: L.snoren[0].vem, pa: v.hundar[E].paMarken }).toEqual({ vem: null, pa: true });
});
test('en spelare med datorns hund klarar båda rollerna', async () => {
  for (const jag of [0, 1] as const) {
    const { v, L } = await framfor(0), van = new Kompis(), min = new Kompis(true);
    const tid = kor(v, 60, () => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[jag] = min.las(v, jag); s[1 - jag] = van.las(v, (1 - jag) as 0 | 1); return s; }, () => v.hundar.every((h) => h.z < D.steg[1].mur - 1));
    expect({ jag, ute: L.ute, tid: tid < 40 || tid }).toEqual({ jag, ute: [1, 1], tid: true });
  }
});
