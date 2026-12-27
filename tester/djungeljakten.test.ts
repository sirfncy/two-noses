import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Jakten: hundarna har tagit tuggbenet, och tyrannosaurien är rakt bakom dem. Träden faller och båda måste göra rätt i sista sekunden, annars blir de uppätna och får börja om. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), G = djungeln.godis, N = INST.dino.jakt, FORE = ['melonen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'rexen'];
/** Porten är redan öppen, så jakten börjar när båda går dit. `ivag`: de står där redan. */
async function vidStarten(ivag = false) {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE)), J = iDjungeln(v).jakt;
  if (ivag) [-7, -5.2].forEach((x, n) => stall(v, v.med(n ? 'klibb' : 'skall') as 0 | 1, x, J.d.start + 18));
  return { v, J };
}
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };

test('två som gör rätt springer hela vägen utan att stanna, och ingen väntar', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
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

test('hundarna tar tuggbenet, och då blir den rasande och jagar dem på en gång', async () => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R, jakt: J } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)], sett: string[] = [];
  const tid = kor(v, 90, () => { if (sett.at(-1) !== R.lage) sett.push(R.lage); return [k[0].las(v, 0), k[1].las(v, 1)]; }, () => J.lage === 'reser');
  expect([R.drag, J.lage, sett]).toEqual([3, 'reser', ['vaktar', 'bestulen']]);
  expect(tid).toBeLessThan(75);
  // Porten är öppen, och de springer ut genom den till var sitt spår med den bakom sig.
  kor(v, 5, () => [STILLA, STILLA], () => J.lage === 'springer');
  expect(v.hundar.every((h) => h.z < R.d.port - 5)).toBe(true);
  expect(J.rexen[0]).toBeGreaterThan(Math.min(...J.d.spar));
  expect(J.rexen[0]).toBeLessThan(Math.max(...J.d.spar));
  expect(J.rexen[1]).toBeGreaterThan(Math.max(...v.hundar.map((h) => h.z)) + 4);
});

test('den springer rakt bakom dem hela vägen', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
  kor(v, 40, () => {
    if (J.lage === 'springer') for (const h of v.hundar) expect(J.rexen[1] - h.z).toBeGreaterThan(4);
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => J.lage === 'framme');
  expect(J.lage).toBe('framme');
});

test('en miss: de blir uppätna, spottas ut där jakten började och får göra om allt', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
  kor(v, 30, () => [k[0].las(v, 0), k[1].las(v, 1)], () => J.nu === 3);
  expect(J.klart.slice(0, 3)).toEqual([true, true, true]);
  kor(v, 20, () => [STILLA, STILLA], () => J.lage === 'slukar');
  expect([J.lage, J.tagna]).toEqual(['slukar', 1]);
  let svalda = false;
  const tid = kor(v, 8, () => { svalda ||= J.svalda; return [STILLA, STILLA]; }, () => J.lage === 'springer');
  expect(svalda).toBe(true);
  expect(tid).toBeLessThan(3.9);
  expect([J.nu, J.klart.some(Boolean), J.fall.some(Boolean)]).toEqual([0, false, false]);
  v.hundar.forEach((h, i) => { const n = v.typer[i].formaga === 'skall' ? 0 : 1; expect(Math.abs(h.x - J.d.spar[n])).toBeLessThan(0.1); expect(Math.abs(h.z - J.d.start)).toBeLessThan(1.5); expect(h.y).toBeLessThan(0.05); });
});

test('gör bara den ena rätt går det ändå till slut', async () => {
  for (const i of [0, 1] as const) {
    const { v, J } = await vidStarten(true), k = new Kompis(true);
    const tid = kor(v, 240, () => { const s = k.las(v, i); return i ? [STILLA, s] : [s, STILLA]; }, () => J.lage === 'framme');
    expect(J.lage).toBe('framme');
    // Den andra hoppar aldrig och tar aldrig i sina träd.
    expect(J.tagna).toBeGreaterThanOrEqual(N.sjalv);
    expect(J.tagna).toBeLessThan(8);
    expect(tid).toBeLessThan(150);
  }
});

test('varje miss ger längre tid vid alla träd, och mest vid det där de missade', async () => {
  const { v, J } = await vidStarten(true), marginal: number[] = [];
  for (let n = 0; n < 2; n++) {
    kor(v, 20, () => [STILLA, STILLA], () => J.lage === 'slukar');
    kor(v, 5, () => [STILLA, STILLA], () => J.lage === 'springer');
    expect(J.latt(0)).toBeGreaterThan(J.latt(4));
    expect(J.latt(4)).toBeGreaterThan(1);
    marginal.push(J.latt(0));
  }
  expect(marginal[1]).toBeGreaterThan(marginal[0]);
});

test('spaken styr som det ser ut, och ingen kan springa in i den andras spår', async () => {
  const { v, J } = await vidStarten(true);
  kor(v, 8, () => [STILLA, STILLA], () => J.lage === 'springer');
  const fore = v.hundar.map((h) => h.x);
  kor(v, 0.4, () => [{ ...STILLA, x: -1 }, { ...STILLA, x: 1 }]);
  expect(v.hundar[0].x).toBeLessThan(fore[0] - 0.5);
  expect(v.hundar[1].x).toBeGreaterThan(fore[1] + 0.5);
  // Mitt emellan dem springer tyrannosaurien, och den är närmast kameran. Där får ingen hund hamna, för då syns den inte.
  kor(v, 0.7, () => [{ ...STILLA, x: 1 }, { ...STILLA, x: -1 }], () => J.lage !== 'springer');
  expect(J.mitt - v.hundar[0].x).toBeGreaterThan(1.8);
  expect(v.hundar[1].x - J.mitt).toBeGreaterThan(1.8);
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

test('tuggbenet håller porten: den står emot tills repet slinker av, och faller innan tyrannosaurien ryter', async () => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)], ordning: string[] = [];
  let sedan = 0, oppen = 0;
  for (let n = 0; n < 60 * 90 && R.lage !== 'rasande'; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    ordning.push(...v.handelser.splice(0).map((h) => h.typ as string).filter((t) => ['dino:tuggloss', 'dino:porten', 'dino:vral'].includes(t)));
    if (R.lage === 'vaktar') expect(R.port).toBe(0);
    else (sedan += INST.steg), (oppen ||= R.port >= 1 ? sedan : 0);
  }
  expect(ordning).toEqual(['dino:tuggloss', 'dino:porten', 'dino:vral']);
  // Porten ligger strax efter att repet har släppt, så att man ser att det hör ihop.
  expect(oppen).toBeLessThan(2);
});

test.each([0, 1] as const)('den som springer igenom porten medan tyrannosaurien ryter kommer med i jakten ändå: hund %i', async (i) => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R, jakt: J } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 90 && R.lage === 'vaktar'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  let langst = 0;
  for (let n = 0; n < 60 * 20 && J.lage !== 'springer'; n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning], h = v.hundar[i];
    s[i] = { ...STILLA, z: h.x > -6.4 && h.z > -833 ? -0.3 : -1, x: h.x > -6.4 && h.z > -833 ? -1 : 0 };
    v.steg(s);
    if (J.lage === 'vantar') langst = Math.min(langst, h.z);
  }
  expect(langst).toBeLessThan(R.d.port - 1);
  expect(J.lage).toBe('springer');
});
