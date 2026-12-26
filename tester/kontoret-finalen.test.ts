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
/** Han hoppar över vågen i bläcket och hon håller i sig hela tiden. Med `till` väntar de så tills något har hänt. */
const over = (v: Varld, s: Styrning = STILLA) => () => { const w = laget(v).blacket.vagen, d = v.hundar[0].z - w.z; return { ...s, hopp: +(w.pa && v.hundar[0].paMarken && d > 0 && d < 1.3) }; };
const vanta = (v: Varld, till: () => boolean, sek = 6) => kor(v, sek, over(v), HALL, till);
/** Han hoppar över pennorna på bandet. */
const hoppar = (v: Varld) => () => ({ ...FRAM, hopp: +(v.hundar[0].paMarken && laget(v).jalusin.pennor.some((p) => p.pa && p.y < 0.5 && v.hundar[0].z - p.z > 0 && v.hundar[0].z - p.z < 3)) });
/** De sätter fast stämplarna före nummer n och går fram till den. */
const framTill = async (n: number) => { const q = await redo(); for (let i = 0; i < n; i++) q.b.fast[i] = q.b.forbi[i] = true; (q.b as unknown as { lagg(): void }).lagg(); kor(q.v, 8, over(q.v, FRAM), HALL, () => q.b.vid); return q; };
const antal = (v: Varld, typ: string) => v.handelser.filter((h) => h.typ === typ).length;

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
  for (const n of [0, 1, 2]) { kor(v, 4, over(v, FRAM), HALL, () => b.vid), vanta(v, () => b.hojd(n) < 1), vanta(v, upp), v.steg([TRYCK, HALL]), kor(v, 0.15, STILLA, HALL), v.steg([STILLA, TRYCK]); expect(b.nasta).toBe(n + 1); }
  kor(v, 4, FRAM, STILLA, () => b.klar), kor(v, 1);
  expect({ klar: b.klar, over: v.hundar.every((h) => h.z < BLACK.z1) }).toEqual({ klar: true, over: true });
});
test('hoppar hon av strax efter bläcket kommer hon ner på samma sida som han', async () => {
  const { v, b } = await redo();
  b.fast.fill(true), b.forbi.fill(true), (b as unknown as { lagg(): void }).lagg(), kor(v, 8, FRAM, STILLA, () => v.hundar[0].z < BLACK.z1 - 0.3);
  expect(b.rider).toBe(true);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]), kor(v, 1.5);
  expect({ over: v.hundar.every((h) => h.z < BLACK.z1 && h.y > -0.05), klar: b.klar }).toEqual({ over: true, klar: true });
});
test('är båda över bläcket vänder datorns hundar inte om, fast kraften nästan är slut', async () => {
  const { v, k, b } = await redo(), d = [new Kompis(true), new Kompis()];
  b.fast.fill(true), b.forbi.fill(true), (b as unknown as { lagg(): void }).lagg(), kor(v, 8, FRAM, STILLA, () => v.hundar[0].z < BLACK.z1 - 0.3);
  k.krafter.kopia[0] = k.krafter.kopia[1] = 1;
  expect(kor(v, 4, () => d[0].las(v, 0), () => d[1].las(v, 1), () => b.klar)).toBeLessThan(2);
  expect(b.klar).toBe(true);
});
test('haken slinter efter en stund, och för varje gång håller den längre', async () => {
  const { v, b } = await framTill(0), langd: number[] = [];
  for (let n = 0; n < 4; n++) {
    vanta(v, () => b.hojd(0) < 1), vanta(v, () => b.hojd(0) === 1), v.steg([TRYCK, TRYCK]);
    expect({ n, fast: b.fast[0], forbi: b.forbi[0] }).toEqual({ n, fast: true, forbi: false });
    langd.push(vanta(v, () => !b.fast[0], 9));
    expect({ missar: b.haken.missar, nasta: b.nasta }).toEqual({ missar: n + 1, nasta: 0 });
  }
  expect(langd[0]).toBeCloseTo(K.blacket.haller[0], 1);
  expect(langd[3]).toBeGreaterThan(langd[0] * 2);
  // Går han under med en gång sitter den kvar där uppe, även när de har kommit långt förbi.
  vanta(v, () => b.hojd(0) < 1), vanta(v, () => b.hojd(0) === 1), v.steg([TRYCK, TRYCK]), kor(v, 4, over(v, FRAM), HALL, () => b.vid && b.nasta === 1), vanta(v, () => false, 6);
  expect({ forbi: b.forbi[0], fast: b.fast[0], missar: b.haken.missar }).toEqual({ forbi: true, fast: true, missar: 4 });
});
test('vågen: han måste hoppa och hon måste hålla i sig, och efter fem missar gör den inget mer', async () => {
  const { v, b } = await framTill(1), nasta = () => { kor(v, 5, STILLA, HALL, () => !b.vagen.pa); kor(v, 5, STILLA, HALL, () => b.vagen.pa); };
  // Båda gör rätt.
  nasta(), v.handelser.length = 0, kor(v, 4, over(v), HALL, () => !b.vagen.pa || antal(v, 'kontor:overvagen') > 0);
  expect({ missar: b.vagen.missar, over: antal(v, 'kontor:overvagen') }).toEqual({ missar: 0, over: 1 });
  // Hon har släppt: hon far upp i luften och landar på hans rygg igen.
  nasta(), kor(v, 4, over(v), STILLA, () => b.vagen.missar > 0);
  expect({ missar: b.vagen.missar, rider: b.rider }).toEqual({ missar: 1, rider: false });
  kor(v, 1.2, over(v), HALL), expect(b.rider).toBe(true);
  // Han hoppar inte: då sköljs han en bit bakåt, och hon sitter kvar.
  for (let n = 2; n <= K.blacket.vag.sista; n++) {
    kor(v, 4, over(v, FRAM), HALL, () => b.vid);
    const z = v.hundar[0].z;
    kor(v, 14, () => (v.hundar[0].z > z ? FRAM : STILLA), HALL, () => b.vagen.missar === n), kor(v, 0.6, STILLA, HALL);
    expect({ n, missar: b.vagen.missar, bak: v.hundar[0].z > z + 1, rider: b.rider }).toEqual({ n, missar: n, bak: true, rider: true });
  }
  kor(v, 4, FRAM, STILLA, () => b.vid);
  const z = v.hundar[0].z;
  kor(v, 8);
  expect({ missar: b.vagen.missar, kvar: Math.abs(v.hundar[0].z - z) < 0.3 }).toEqual({ missar: K.blacket.vag.sista, kvar: true });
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
    kor(v, 5, hoppar(v), () => (v.hundar[0].z < drar ? HALL : STILLA), () => { langst = Math.min(langst, v.hundar[0].z); return v.hundar[0].z < JALUSI.z - 1; });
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
  // Den som står kvar på bandet efteråt kan få en penna på sig. Därför räknas varje studs för sig.
  for (let n = 0; n < 2; n++) { const fore = j.missar; k.krafter.drick(0, 6), stall(v, 0, 0, BAND.z0 + 1), kor(v, 5, hoppar(v), STILLA, () => j.missar > fore); expect(j.missar).toBe(fore + 1); expect(v.handelser.at(-1)!.typ).not.toBe('kontor:snubblar'); kor(v, 0.7); expect(v.hundar[0].z).toBeLessThan(JALUSI.z + 9); kor(v, 3); }
  expect(uppe()).toBeGreaterThan(forst * 1.25);
  expect(v.hundar[0].y).toBeGreaterThan(-0.1);
  expect(Math.hypot(KOPPEN.x, 0)).toBeGreaterThan(BAND.b / 2);
});

test('pennorna på bandet: den som inte hoppar snubblar bakåt, och efter fyra missar kommer det inga fler', async () => {
  const { v, k, j } = await borja(['blacket']), snubblat = () => antal(v, 'kontor:snubblar');
  plattor(v, 1), kor(v, 1.4), stall(v, 1, HANDTAGET.x, HANDTAGET.z + 2);
  const spring = (e: S) => { k.krafter.drick(0, 9), stall(v, 0, 0, BAND.z0 + 1), v.handelser.length = 0; let langst = 0; kor(v, 3, e, STILLA, () => { langst = Math.min(langst, v.hundar[0].z); return snubblat() > 0 || langst < JALUSI.z + 1.5; }); return langst; };
  expect({ framme: spring(hoppar(v)) < JALUSI.z + 1.5, snubblat: snubblat() }).toEqual({ framme: true, snubblat: 0 });
  j.missar = 0;
  for (let n = 1; n <= K.jalusin.pennor.sista; n++) {
    spring(FRAM);
    expect({ n, snubblat: snubblat(), missar: j.missar }).toEqual({ n, snubblat: 1, missar: n });
    kor(v, 0.6), expect(v.hundar[0].y).toBeGreaterThan(-0.1), kor(v, 2.5);
  }
  expect(j.pennor.some((p) => p.pa)).toBe(false);
  expect({ framme: spring(FRAM) < JALUSI.z + 1.5, snubblat: snubblat() }).toEqual({ framme: true, snubblat: 0 });
});
test('ett barn som trycker hela tiden kommer också igenom jalusin', async () => {
  const { v, k, j } = await borja(['blacket']);
  plattor(v, 1), kor(v, 1.4), stall(v, 1, HANDTAGET.x, HANDTAGET.z + 2), stall(v, 0, 0, BAND.z0 + 1);
  let n = 0;
  // Han håller spaken framåt och hoppar i ett, och hon rycker och släpper utan att titta.
  const tid = kor(v, 60, () => { n++; if (n % 240 === 1) k.krafter.drick(0, K.jalusin.kaffe); return { ...FRAM, x: -v.hundar[0].x * 0.3, hopp: +(n % 25 === 0) }; }, () => ({ ...STILLA, hallerFormaga: n % 70 < 40 }), () => v.hundar[0].z < JALUSI.z - 0.9);
  expect({ igenom: v.hundar[0].z < JALUSI.z - 0.9, tid: tid < 40, missar: j.missar < 14 }).toEqual({ igenom: true, tid: true, missar: true });
});
