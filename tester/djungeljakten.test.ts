import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Jakten: tyrannosaurien vill leka, träden faller och båda måste göra rätt i sista sekunden. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), G = djungeln.godis, N = INST.dino.jakt, FORE = ['melonen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'rexen'];
/** Båda står vid starten med porten öppen: strax före linjen, eller strax efter den så att jakten börjar på en gång. */
async function vidStarten(over = false) {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE)), J = iDjungeln(v).jakt;
  stall(v, v.med('skall') as 0 | 1, -4, J.d.start + (over ? -1.5 : 1.5));
  stall(v, v.med('klibb') as 0 | 1, 0, J.d.start + (over ? -1.5 : 1.5));
  return { v, J };
}
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };

test('två som gör rätt springer hela vägen utan att stanna, och ingen väntar', async () => {
  const { v, J } = await vidStarten(), k = [new Kompis(true), new Kompis(true)];
  const tid = kor(v, 60, () => [k[0].las(v, 0), k[1].las(v, 1)], () => J.lage === 'framme');
  expect([J.lage, J.missar.reduce((a, b) => a + b, 0)]).toEqual(['framme', 0]);
  expect(tid).toBeLessThan(30);
  expect(tid).toBeGreaterThan(15);
  // De står på andra sidan stammen, på marken, och kan gå vidare men inte tillbaka.
  kor(v, 1, () => [STILLA, STILLA]);
  expect(v.hundar.every((h) => h.paMarken && !h.ombord && h.z < J.d.trad.at(-1)!.z - 1.5)).toBe(true);
  kor(v, 2, () => [{ ...STILLA, z: 1 }, { ...STILLA, z: 1 }]);
  expect(v.hundar.every((h) => h.z < J.d.trad.at(-1)!.z)).toBe(true);
});

test('stockarna stänger stigen tills båda är där', async () => {
  const { v, J } = await vidStarten();
  stall(v, 1, 5, -819);
  kor(v, 8, (n) => [{ ...STILLA, z: -1, hopp: +(n % 30 === 0), hallerHopp: true }, STILLA]);
  expect([J.lage, v.hundar[0].z > J.d.hinder]).toEqual(['vantar', true]);
});

test('gör bara den ena rätt blir det en ny chans, och efter några gånger går det ändå', async () => {
  for (const i of [0, 1] as const) {
    const { v, J } = await vidStarten(true), k = new Kompis(true);
    let bars = 0, forra = '';
    const tid = kor(v, 240, () => { if (J.lage !== forra && J.lage === 'bars') bars++; forra = J.lage; const s = k.las(v, i); return i ? [STILLA, s] : [s, STILLA]; }, () => J.lage === 'framme');
    expect(J.lage).toBe('framme');
    // Den andra hoppar aldrig och tar aldrig i sina träd.
    expect(bars).toBeGreaterThan(8);
    expect(Math.max(...J.missar)).toBeLessThanOrEqual(N.sjalv);
    expect(tid).toBeLessThan(200);
  }
});

test('varje miss ger längre tid vid samma träd', async () => {
  const { v, J } = await vidStarten(true), marginal: number[] = [];
  for (let n = 0; n < 3; n++) {
    kor(v, 20, () => [STILLA, STILLA], () => J.lage === 'bars');
    kor(v, 5, () => [STILLA, STILLA], () => J.lage === 'springer');
    marginal.push(J.latt());
  }
  expect(marginal[0]).toBeGreaterThan(1);
  expect([...marginal].sort((a, b) => a - b)).toEqual(marginal);
  expect(new Set(marginal).size).toBe(3);
});

test('alla ben längs jakten går att ta medan man springer', async () => {
  const tagna = new Set<number>(), dar = G.flatMap((g, n) => (g.z < -849 && g.z > -979 ? [n] : []));
  expect(dar.length).toBe(10);
  for (let varv = 0; varv < 2; varv++) {
    const { v, J } = await vidStarten(), k = [new Kompis(true), new Kompis(true)];
    kor(v, 60, () => ([0, 1] as const).map((i) => {
      const s = k[i].las(v, i), h = v.hundar[i], n = v.typer[i].formaga === 'skall' ? 0 : 1, spar = J.d.spar[n];
      if (h.ombord !== 'jakt') return s;
      const nasta = dar.filter((m) => !v.godis.has(m) && !tagna.has(m) && G[m].z < h.z && Math.abs(G[m].x - spar) < N.sida + 0.6).sort((a, b) => G[b].z - G[a].z)[0];
      return { ...s, x: nasta === undefined ? 0 : Math.max(-1, Math.min(1, (G[nasta].x - h.x) * 3)) };
    }) as [Styrning, Styrning], () => J.lage === 'framme');
    v.godis.forEach((n) => tagna.add(n));
  }
  expect(dar.filter((n) => !tagna.has(n)).map((n) => [G[n].x, G[n].z])).toEqual([]);
});

test('den som börjar vid skålen före eller efter får jakten rätt', async () => {
  const n = skalFore('jakten'), fore = iDjungeln(await skapa(vidSkal(n, lostaFore(djungeln, n)))).jakt, efter = iDjungeln(await skapa(vidSkal(n + 1, lostaFore(djungeln, n + 1)))).jakt;
  expect([fore.lage, efter.lage]).toEqual(['vantar', 'framme']);
});
