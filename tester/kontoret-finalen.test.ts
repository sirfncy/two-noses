import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { BLACK, PLATTOR, STAMPLAR } from '../src/regler/kontor/blacket';
import { BAND, HANDTAGET, JALUSI, KOPPEN } from '../src/regler/kontor/jalusin';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Finalen före den sista dörren: båda krafterna på en gång, och tryck i samma ögonblick. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, K = INST.kontor;
const FORE = ['svangdorren', 'sparrarna', 'glasdorrarna', 'blommorna', 'halslagaren', 'lampa0', 'lampa1', 'kaffet', 'bubblorna', 'pappret', 'flakten', 'vikningen', 'flygturen', 'kopian', 'hissen', 'dominon', 'ylet', 'vagen', 'slussen', 'yrsel'];
const FRAM: Styrning = { ...STILLA, z: -1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true }, TRYCK: Styrning = { ...STILLA, formaga: 1 };
type S = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async (mer: string[] = []) => { const v = await skapa(vidSkal(5, [...FORE, ...mer])), k = laget(v); v.auto[0] = v.auto[1] = false; return { v, k, b: k.blacket, j: k.jalusin }; };
/** Båda trycker på sina plattor, med `isar` sekunder emellan. */
const plattor = (v: Varld, p: number, isar = 0) => { stall(v, 0, -PLATTOR.x, PLATTOR.z[p]), stall(v, 1, PLATTOR.x, PLATTOR.z[p]), kor(v, 0.3), v.steg([TRYCK, isar ? STILLA : TRYCK]); if (isar) kor(v, isar), v.steg([STILLA, TRYCK]); };
/** Den stora rider på den jättestora, framför den första stämpeln. */
const redo = async () => { const q = await borja(); plattor(q.v, 0), kor(q.v, 1.4), stall(q.v, 0, 0, BLACK.z0 + 1.2), stall(q.v, 1, 1.4, BLACK.z0 + 1.4), kor(q.v, 0.2), q.v.steg([STILLA, TRYCK]), kor(q.v, 0.8); return q; };
const vanta = (v: Varld, till: () => boolean) => kor(v, 6, STILLA, STILLA, till);

test('tre par klarar hela finalen på rimlig tid', async () => {
  for (const spelare of [[true, true], [true, false], [false, true]] as const) {
    const v = await skapa(vidSkal(5, FORE)), { jalusin: j } = laget(v), k = [new Kompis(spelare[0]), new Kompis(spelare[1])];
    const tid = kor(v, 80, () => k[0].las(v, 0), () => k[1].las(v, 1), () => j.klar && v.hundar.every((h) => h.z < JALUSI.z - 1));
    expect({ spelare, klar: j.klar, tid: tid < 45 }).toEqual({ spelare, klar: true, tid: true });
  }
});
test('plattorna kräver båda i samma ögonblick, och byter storlek på båda', async () => {
  const { v } = await borja();
  plattor(v, 0, 0.6), kor(v, 1.2);
  expect(v.typer.map((t) => t.storlek)).toEqual(['liten', 'stor']);
  plattor(v, 0, 0.2), kor(v, 1.6);
  expect(v.typer.map((t) => t.storlek)).toEqual(['stor', 'liten']);
  expect(v.hundar[0].skala).toBeGreaterThan(2);
});
test('bara den jättestora klarar bläcket, alla andra kommer upp på land igen', async () => {
  for (const i of [0, 1] as const) {
    const { v, b } = await borja();
    stall(v, i, 0, BLACK.z0 + 1), stall(v, i ? 0 : 1, 6, BLACK.z0 + 3);
    let n = 0, langst = 0;
    kor(v, 8, ...([0, 1].map((h) => (h === i ? () => { langst = Math.min(langst, v.hundar[i].z); return { ...FRAM, hopp: +(n++ % 8 === 0) }; } : STILLA)) as [S, S]));
    kor(v, 2);
    expect({ i, forbi: langst < STAMPLAR.z[0], land: v.hundar[i].z > BLACK.z0 && v.hundar[i].y > -0.05, klar: b.klar }).toEqual({ i, forbi: false, land: true, klar: false });
  }
});
test('stämpeln fastnar bara när båda trycker medan den är högst upp', async () => {
  const { v, b } = await redo(), upp = () => b.vid && b.hojd(b.nasta) === 1;
  expect(b.rider).toBe(true);
  kor(v, 2.5, FRAM);
  expect({ stopp: v.hundar[0].z > STAMPLAR.z[0], vid: b.vid }).toEqual({ stopp: true, vid: true });
  // En ensam räcker inte.
  vanta(v, () => b.hojd(0) < 1), vanta(v, upp), v.steg([TRYCK, STILLA]), kor(v, 1);
  expect(b.nasta).toBe(0);
  // Båda, men när den är nere, räcker inte heller. Det kostar inget annat än tiden.
  vanta(v, () => b.hojd(0) < 0.5), v.steg([TRYCK, TRYCK]), kor(v, 0.7);
  expect({ n: b.nasta, rider: b.rider }).toEqual({ n: 0, rider: true });
  for (const n of [0, 1, 2]) { kor(v, 2.5, FRAM, STILLA, () => b.vid), kor(v, 0.4), vanta(v, () => b.hojd(n) < 1), vanta(v, upp), v.steg([TRYCK, STILLA]), kor(v, 0.15), v.steg([STILLA, TRYCK]), kor(v, 0.1); expect(b.nasta).toBe(n + 1); }
  kor(v, 3, FRAM), kor(v, 1);
  expect({ klar: b.klar, over: v.hundar.every((h) => h.z < BLACK.z1) }).toEqual({ klar: true, over: true });
});
test('hoppar hon av strax efter bläcket kommer hon ner på samma sida som han', async () => {
  const { v, b } = await redo();
  b.fast.fill(true), (b as unknown as { lagg(): void }).lagg(), kor(v, 8, FRAM, STILLA, () => v.hundar[0].z < BLACK.z1 - 0.3);
  expect(b.rider).toBe(true);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]), kor(v, 1.5);
  expect({ over: v.hundar.every((h) => h.z < BLACK.z1 && h.y > -0.05), klar: b.klar }).toEqual({ over: true, klar: true });
});
test('ett barn som trycker hela tiden kommer också förbi stämplarna', async () => {
  const { v, b } = await redo();
  let n = 0;
  const e = (d: number) => () => ({ ...FRAM, formaga: +((n++ >> 1) % 12 === d) });
  const tid = kor(v, 40, e(0), e(5), () => b.nasta === 3);
  expect({ klar: b.nasta, tid: tid < 25 }).toEqual({ klar: 3, tid: true });
});
test('bandet går bara att vinna över med kaffe, och jalusin bara med en jättestor som drar i rätt stund', async () => {
  const spring = async (kaffe: boolean, stor: boolean, drar: number) => {
    const { v, k, j } = await borja(['blacket']);
    if (stor) plattor(v, 1), kor(v, 1.4);
    if (kaffe) k.krafter.drick(0, K.jalusin.kaffe);
    stall(v, 0, 0, BAND.z0 + 1), stall(v, 1, HANDTAGET.x, HANDTAGET.z + 2), kor(v, 0.2);
    let langst = 0;
    kor(v, 5, FRAM, () => (v.hundar[0].z < drar ? HALL : STILLA), () => { langst = Math.min(langst, v.hundar[0].z); return v.hundar[0].z < JALUSI.z - 1; });
    return { fram: langst < BAND.z1 + 1.5, igenom: v.hundar[0].z < JALUSI.z - 0.9, j, v };
  };
  const pick = ({ fram, igenom }: { fram: boolean; igenom: boolean }) => ({ fram, igenom });
  expect(pick(await spring(false, true, JALUSI.z + 3.5))).toEqual({ fram: false, igenom: false });
  expect(pick(await spring(true, false, JALUSI.z + 3.5))).toEqual({ fram: true, igenom: false });
  expect(pick(await spring(true, true, -400))).toEqual({ fram: true, igenom: false });
  const ratt = await spring(true, true, JALUSI.z + 3);
  expect(pick(ratt)).toEqual({ fram: true, igenom: true });
  // På andra sidan skäller han loss spärren, och då stannar bandet och hon går efter.
  ratt.v.steg([TRYCK, STILLA]), kor(ratt.v, 1);
  expect(ratt.j.klar).toBe(true);
  stall(ratt.v, 0, 3, JALUSI.z - 3), stall(ratt.v, 1, 0, BAND.z0 + 1), kor(ratt.v, 3, STILLA, FRAM);
  expect({ igenom: ratt.v.hundar[1].z < JALUSI.z - 1, storlek: (kor(ratt.v, 1), ratt.v.hundar[1].skala) }).toEqual({ igenom: true, storlek: 1 });
});
test('en studs mot jalusin kostar några meter, och efter två räcker allt längre', async () => {
  const { v, k, j } = await borja(['blacket']);
  plattor(v, 1), kor(v, 1.4), stall(v, 1, HANDTAGET.x, HANDTAGET.z + 2);
  const uppe = () => { let t = 0; kor(v, 1.5); kor(v, 6, STILLA, HALL, () => { t += j.oppen > 0.5 ? DT : 0; return false; }); return t; };
  const forst = uppe();
  for (let n = 0; n < 2; n++) { k.krafter.drick(0, 6), stall(v, 0, 0, BAND.z0 + 1), kor(v, 5, FRAM, STILLA, () => j.missar > n); expect(j.missar).toBe(n + 1); kor(v, 0.7); expect(v.hundar[0].z).toBeLessThan(JALUSI.z + 9); kor(v, 3); }
  expect(uppe()).toBeGreaterThan(forst * 1.25);
  expect(v.hundar[0].y).toBeGreaterThan(-0.1);
  expect(Math.hypot(KOPPEN.x, 0)).toBeGreaterThan(BAND.b / 2);
});
