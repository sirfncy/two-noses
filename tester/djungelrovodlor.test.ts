import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

const { skapa, vidSkal, skalFore } = spelare(djungeln), FORE = ['melonen', 'melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget'];
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
async function framme() {
  const v = await skapa(vidSkal(skalFore('chilin'), FORE)), R = iDjungeln(v).rov;
  stall(v, 0, -2, -466);
  stall(v, 1, 2, -466);
  v.steg([STILLA, STILLA]);
  return { v, R, L: v.med('skall') as 0 | 1, S: v.med('klibb') as 0 | 1 };
}
const par = (L: 0 | 1, liten: Styrning, stor: Styrning): [Styrning, Styrning] => (L ? [stor, liten] : [liten, stor]), TRYCK = { ...STILLA, formaga: 1 }, HALL = { ...STILLA, hallerFormaga: true };

test.each([null, 0, 1] as const)('alla tre lockas in och öppnar sedan porten, med datorns hund som %s', async (dator) => {
  const { v, R } = await framme(), k = ([0, 1] as const).map((i) => new Kompis(i !== dator));
  let hopp = 0;
  const forr = R.odlor.map((q) => [q.x, q.z]);
  const tid = kor(v, 60, () => {
    // Ingen av dem flyttar sig någonsin mer än den hinner på ett steg.
    R.odlor.forEach((q, n) => { hopp = Math.max(hopp, Math.hypot(q.x - forr[n][0], q.z - forr[n][1])); forr[n] = [q.x, q.z]; });
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => v.hundar.every((h) => h.z < -663));
  expect(R.oppen).toBe(true);
  expect(tid).toBeLessThan(35);
  expect(hopp).toBeLessThan(0.36);
  // Sedan följer de med som vänner en bit.
  kor(v, 1.5, () => [k[0].las(v, 0), k[1].las(v, 1)]);
  expect(R.odlor.every((q) => q.lage === 'foljer' || q.lage === 'borta')).toBe(true);
});

test('släpper den stora för tidigt eller för sent springer de hem igen, och efter tre missar väntar de', async () => {
  for (const [nar, fangad] of [['rusar', 0], ['nosar', 1], ['aldrig', 0]] as const) {
    const { v, R, L, S } = await framme(), [rx, rz] = R.d.burar[0].rep!;
    stall(v, L, R.d.stammar[0].fran[0] - 0.8, R.d.stammar[0].fran[1]);
    stall(v, S, rx + 0.35, rz + 0.1);
    kor(v, 2, () => par(L, STILLA, HALL));
    expect(v.hundar[S].mun).toBe(true);
    expect(R.bur[0]).toBe(1);
    kor(v, 0.05, () => par(L, TRYCK, HALL));
    let slappt = false;
    const missar = () => (R.lugnet as unknown as { missar: number }).missar;
    kor(v, 6, () => { if (R.forst.lage === nar && R.forst.tid > 0.1) slappt = true; return par(L, STILLA, slappt ? STILLA : HALL); }, () => R.fangna > 0 || missar() > 0);
    expect([nar, R.fangna]).toEqual([nar, fangad]);
    if (fangad) continue;
    expect(missar()).toBe(1);
    (R.lugnet as unknown as { missar: number }).missar = 3;
    kor(v, 3, () => par(L, STILLA, HALL));
    kor(v, 0.05, () => par(L, TRYCK, HALL));
    kor(v, 4.6, () => par(L, STILLA, HALL));
    expect(R.forst.lage).toBe('nosar');
    kor(v, 1, () => par(L, STILLA, STILLA));
    expect(R.fangna).toBe(1);
  }
});

test('den andra hör tassar och slickar den som springer, och den tredje den som ropar ensam', async () => {
  const { v, R, L, S } = await framme(), typer: string[] = [];
  const lyssna = () => { for (const e of v.handelser.slice(-4)) if (!typer.includes(e.typ)) typer.push(e.typ); };
  R.fangna = 1;
  Object.assign(R.odlor[0], { lage: 'fast', x: R.d.burar[0].plats[0], z: R.d.burar[0].plats[1] });
  const [rx, rz] = R.d.burar[1].rep!;
  stall(v, L, R.d.stammar[1].fran[0] + 0.8, R.d.stammar[1].fran[1]);
  stall(v, S, rx - 0.35, rz + 0.1);
  kor(v, 2.5, () => par(L, STILLA, HALL));
  kor(v, 0.05, () => par(L, TRYCK, HALL));
  kor(v, 6, () => { lyssna(); return par(L, { ...STILLA, z: v.stegNr % 60 < 30 ? 1 : -1 }, HALL); }, () => typer.includes('dino:slick'));
  expect(typer).toContain('dino:slick');
  expect(R.fangna).toBe(1);
  kor(v, 2, () => par(L, STILLA, STILLA));
  R.fangna = 2;
  Object.assign(R.odlor[1], { lage: 'fast', x: R.d.burar[1].plats[0], z: R.d.burar[1].plats[1] });
  v.handelser.length = typer.length = 0;
  stall(v, L, R.d.stammar[3].fran[0] + 0.8, R.d.stammar[3].fran[1]);
  stall(v, S, R.d.stammar[2].fran[0] - 0.8, R.d.stammar[2].fran[1]);
  kor(v, 1, () => par(L, STILLA, STILLA));
  kor(v, 0.05, () => par(L, TRYCK, STILLA));
  kor(v, 6, () => { lyssna(); return par(L, STILLA, STILLA); }, () => typer.includes('dino:slick'));
  expect(typer).toContain('dino:slick');
  expect(v.hundar.every((h) => Math.abs(h.x) < 13 && h.y > -0.2)).toBe(true);
});

test('ingen kommer förbi muren innan porten är öppen, och ingen fastnar under en bur', async () => {
  const { v, R, L, S } = await framme();
  for (const x of [-12, -7, -5, 0, 3, 5.4, 12]) {
    stall(v, S, x, -657.4);
    stall(v, L, x, -658.6);
    kor(v, 3, (n) => { const s = { ...STILLA, z: -1, hopp: Math.floor(n / 25), hallerHopp: n % 50 < 25 }; return [s, s]; });
    expect(v.hundar.every((h) => h.z > -661.2)).toBe(true);
  }
  // Någon står mitt under den tredje buren när den faller.
  R.fangna = 2;
  const [x, z] = R.d.burar[2].plats;
  stall(v, S, x, z, 0.3);
  (R as unknown as { fangas: boolean }).fangas = true;
  kor(v, 1.2, () => [STILLA, STILLA]);
  expect(Math.hypot(v.hundar[S].x - x, v.hundar[S].z - z)).toBeGreaterThan(1.8);
});
