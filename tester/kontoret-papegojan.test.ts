import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { BUREN, DRAPLATS, GLAS, GLASDORR, LURAR, LURPLATS, SLUSS, SLUSSPLATS } from '../src/regler/kontor/papegojan';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { mot, spelare, stall } from './spela';

/** Papegojan i receptionen: dörrarna lyssnar på röst, och den härmar allt den hör. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, T = INST.kontor.papegoja, HUND = [0, 1] as const;
const FORE = ['svangdorren', 'sparrarna'], KLICK: Styrning = { ...STILLA, formaga: 1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true };
type S = Styrning | (() => Styrning);
/** Den lilla är hund 0 och den stora hund 1. */
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(0, FORE)), q = laget(v).fagel; v.auto[0] = v.auto[1] = false; return { v, q }; };
/** Springer genom en rad punkter så fort det går. */
const springer = (v: Varld, i: 0 | 1, punkter: (readonly [number, number])[]) => { let n = 0; return (): Styrning => { const h = v.hundar[i]; while (n < punkter.length - 1 && Math.hypot(punkter[n][0] - h.x, punkter[n][1] - h.z) < 0.7) n++; const [x, z] = punkter[n], d = Math.hypot(x - h.x, z - h.z) || 1; return { ...STILLA, x: (x - h.x) / d, z: (z - h.z) / d }; }; };
const IGENOM: [number, number][] = [[GLAS.x - 1.4, GLAS.z + 0.7], [GLAS.x - 1.2, GLAS.z - 2]];

test('papegojan härmar skallet och stänger dörren igen, men med duken på står den öppen', async () => {
  const { v, q } = await borja(), [glas] = q.dorrar;
  stall(v, 0, ...LURPLATS[0]), stall(v, 1, ...DRAPLATS[0]);
  kor(v, 0.3), v.steg([KLICK, STILLA]), kor(v, 0.6);
  expect({ oppen: glas.oppen, glipa: glas.glipa, sagt: q.sagt < 2 }).toEqual({ oppen: true, glipa: 1, sagt: false });
  kor(v, 1.6);
  expect({ oppen: glas.oppen, glipa: glas.glipa, storde: q.storde }).toEqual({ oppen: false, glipa: 0, storde: 1 });
  // Duken dras ner när den stora håller i repet. Papegojan somnar, och dörren står kvar.
  kor(v, 0.8, STILLA, HALL);
  expect({ sover: q.sover, duk: q.duk }).toEqual({ sover: true, duk: 1 });
  v.steg([KLICK, HALL]), kor(v, 6, STILLA, HALL);
  expect({ oppen: glas.oppen, minns: q.minns }).toEqual({ oppen: true, minns: true });
  // Släpper hon vaknar den och säger det den hörde i drömmen.
  const t = kor(v, 4, STILLA, STILLA, () => !glas.oppen);
  expect(t).toBeGreaterThan(T.vaknar);
  expect(t).toBeLessThan(T.vaknar + 0.6);
});
test('glaset är tjockt: bara luren i samma rum hör, och bara den som skäller', async () => {
  const { v, q } = await borja(), [glas] = q.dorrar;
  // På andra sidan glaset, inom sex meter från luren.
  stall(v, 0, LURAR[1].x + 2.4, GLAS.z + 1), stall(v, 1, 2, -50);
  kor(v, 0.2), v.steg([KLICK, STILLA]), kor(v, 1);
  expect([glas.oppen, q.horde[1] > 9]).toEqual([false, true]);
  // Långt från luren tittar papegojan bara till.
  stall(v, 0, 2, -54), kor(v, 0.2), v.steg([KLICK, STILLA]), kor(v, 0.4);
  expect([glas.oppen, q.tittar < 1]).toEqual([false, true]);
  stall(v, 1, ...LURPLATS[0]), stall(v, 0, 4, -48), kor(v, 0.2), v.steg([STILLA, KLICK]), kor(v, 1);
  expect(glas.oppen).toBe(false);
});
test('ensam hinner ingen igenom, var den än skäller och hur många gånger den än gör det', async () => {
  const platser: [number, number][] = [];
  for (const x of [-9.3, -8, -7, -6.4, -5.9]) for (const z of [-48, -50.5, -53, -55.5]) if (Math.hypot(x - LURAR[0].x, z - LURAR[0].z) < INST.forma.radie + 0.4) platser.push([x, z]);
  expect(platser.length).toBeGreaterThan(8);
  for (const [x, z] of platser) for (const skall of [[0], [0, 1.1], [0, 0.4, 0.8, 1.2]]) {
    const { v, q } = await borja();
    stall(v, 1, 12, -46), stall(v, 0, x, z), kor(v, 0.2);
    let t = 0;
    for (const s of skall) (kor(v, s - t), v.steg([KLICK, STILLA]), (t = s + DT));
    let langst = 0;
    kor(v, 6, springer(v, 0, IGENOM), () => ((langst = Math.min(langst, v.hundar[0].z)), STILLA));
    expect({ x, z, skall, forbi: langst < GLAS.z - 0.6, del: q.del }).toEqual({ x, z, skall, forbi: false, del: 0 });
  }
  // Samma sak vid slussen: den som skäller i hallen hinner in, men sedan står den där tills papegojan har sagt det också. Den stora är kvar.
  const { v, q } = await borja(), k = new Kompis(true);
  stall(v, 0, -6, -63), stall(v, 1, 4, -62), kor(v, 0.2);
  expect(q.del).toBe(1);
  let langst = 0;
  for (let t = 0; t < 25; t += DT) (v.steg([k.las(v, 0), STILLA]), (langst = Math.min(langst, v.hundar[0].z)));
  expect({ klar: q.klar, forbi: langst < GLASDORR.z - 0.8 }).toEqual({ klar: false, forbi: false });
});
test('slussen har alltid precis en dörr öppen, så ingen kan bli instängd', async () => {
  const { v, q } = await borja(), [, yttre, inre] = q.dorrar;
  stall(v, 0, ...LURPLATS[1]), stall(v, 1, ...DRAPLATS[1]), kor(v, 0.2);
  for (let n = 0; n < 9; n++) {
    v.steg([KLICK, STILLA]);
    kor(v, 0.35 + ((n * 7) % 5) * 0.17, STILLA, () => (expect(yttre.oppen).toBe(!inre.oppen), STILLA));
  }
  // Den som står i slussen när papegojan är tyst går bara ut igen.
  kor(v, 4);
  expect([yttre.oppen, inre.oppen]).toEqual([false, true]);
});
test('dörrarna klämmer aldrig någon, utan puttar undan den som står i vägen', async () => {
  for (const [n, d] of [[0, GLAS.z], [1, SLUSS.z0], [2, GLASDORR.z]] as const) for (const i of HUND) for (const dx of [-1.2, -0.6, 0, 0.7, 1.3]) for (const dz of [-0.5, -0.1, 0.1, 0.5]) {
    const { v, q } = await borja(), dorr = q.dorrar[n];
    stall(v, 0, -4, n ? -63 : -50), stall(v, 1, 3, n ? -63 : -50), kor(v, 0.1);
    dorr.oppen = true, kor(v, 0.6);
    stall(v, i, dorr.x + dx, d + dz);
    dorr.oppen = false;
    const tid = kor(v, 3, STILLA, STILLA, () => dorr.glipa === 0), h = v.hundar[i];
    expect({ n, i, dx, dz, stangd: tid < 1.6, fri: Math.abs(h.z - d) > v.typer[i].kropp.radie + 0.15, golv: Math.abs(h.y) < 0.1 }).toEqual({ n, i, dx, dz, stangd: true, fri: true, golv: true });
  }
});
test('två hundar gör det i tre steg: papegojan stör, sover och hjälper till', async () => {
  const { v, q } = await borja(), [glas, yttre, inre] = q.dorrar;
  stall(v, 0, ...LURPLATS[0]), stall(v, 1, ...DRAPLATS[0]);
  kor(v, 0.7, STILLA, HALL), v.steg([KLICK, HALL]);
  // Han springer medan hon håller duken nere, och så fort han är framme släpper hon och hinner precis själv.
  kor(v, 6, springer(v, 0, [...IGENOM, [4, GLAS.z - 3]]), HALL, () => v.hundar[0].z < GLAS.z - 1);
  kor(v, 1.6, STILLA, springer(v, 1, IGENOM), () => v.hundar[1].z < GLAS.z - 1);
  expect({ del: q.del, oppen: glas.oppen }).toEqual({ del: 1, oppen: true });
  // Slussen: han skäller medan den sover, springer in, och när hon släpper öppnar papegojan den inre dörren åt honom.
  stall(v, 0, ...LURPLATS[1]), stall(v, 1, ...DRAPLATS[1]);
  kor(v, 0.7, STILLA, HALL), v.steg([KLICK, HALL]);
  kor(v, 5, springer(v, 0, [[SLUSS.x, SLUSS.z0 + 0.8], [0, GLASDORR.z + 1.4]]), HALL, () => v.hundar[0].z < GLASDORR.z + 1.8);
  expect([yttre.oppen, inre.oppen]).toEqual([true, false]);
  kor(v, 2, springer(v, 0, [[0, GLASDORR.z + 1.4]]), STILLA, () => inre.oppen);
  expect([yttre.oppen, inre.oppen]).toEqual([false, true]);
  // På andra sidan skäller han i luren där. Hon springer in, och papegojan släpper ut henne.
  kor(v, 4, springer(v, 0, [[0, GLASDORR.z - 1], LURPLATS[2]]), springer(v, 1, [SLUSSPLATS]), () => Math.hypot(v.hundar[0].x - LURPLATS[2][0], v.hundar[0].z - LURPLATS[2][1]) < 0.8);
  v.steg([KLICK, STILLA]);
  kor(v, 4, STILLA, springer(v, 1, [[SLUSS.x, SLUSS.z0 + 0.4], [0.4, GLASDORR.z + 1.2], [0.4, GLASDORR.z - 2]]), () => q.klar);
  expect({ klar: q.klar, oppna: q.dorrar.map((d) => d.oppen), duk: q.drar }).toEqual({ klar: true, oppna: [true, true, true], duk: -1 });
});
test('missar de gäspar papegojan lite längre, så att det går lättare nästa gång', async () => {
  const { v, q } = await borja();
  const vaknar = () => { stall(v, 0, ...LURPLATS[0]), stall(v, 1, ...DRAPLATS[0]), kor(v, 0.7, STILLA, HALL), v.steg([KLICK, HALL]), kor(v, 1, STILLA, HALL); const t = kor(v, 4, STILLA, STILLA, () => q.sagt < 0.1); kor(v, 1); return t; };
  const forst = vaknar(), sedan = [vaknar(), vaknar()][1];
  expect({ forst, sedan, langre: sedan > forst + 0.3 }).toMatchObject({ langre: true });
});
test('datorns hund klarar båda rollerna och två datorer kommer igenom på under en halv minut', async () => {
  for (const fall of ['dd', 0, 1] as const) {
    const v = await skapa(vidSkal(0, FORE)), q = laget(v).fagel;
    stall(v, 0, -1, -46), stall(v, 1, 1, -46);
    // I spelet vet reglerna vem som spelar. Spelaren gör sin egen del och går framåt när det går.
    if (fall !== 'dd') v.ensam = fall ? 0 : 1;
    const k = HUND.map((i) => new Kompis(fall === 'dd' || i !== fall)), t = kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar);
    expect({ fall, klar: q.klar, snabbt: t < (fall === 'dd' ? 30 : 38) }).toEqual({ fall, klar: true, snabbt: true });
  }
});
test('skäller någon igen dörren medan papegojan sover ropar datorns hund upp den på nytt', async () => {
  for (const ensam of [null, 0, 1] as const) {
    const { v, q } = await borja(), k = HUND.map((i) => new Kompis(ensam === null || ensam === i)), [glas] = q.dorrar;
    v.ensam = ensam;
    stall(v, 0, ...LURPLATS[0]), stall(v, 1, ...DRAPLATS[0]);
    kor(v, 0.8, STILLA, HALL), v.steg([KLICK, HALL]), kor(v, 1.2, STILLA, HALL), v.steg([KLICK, HALL]), kor(v, 1, STILLA, HALL);
    expect({ ensam, sover: q.sover, minns: q.minns, oppen: glas.oppen }).toEqual({ ensam, sover: true, minns: true, oppen: false });
    const t = kor(v, 20, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.del > 0);
    expect({ ensam, del: q.del, tid: t < 16 }).toEqual({ ensam, del: 1, tid: true });
  }
});
test('det som syns har en kropp: buren, lurarna och rabatterna', async () => {
  const { v } = await borja();
  for (const [x, z, fran] of [[BUREN.x, BUREN.z, [BUREN.x, -67]], [LURAR[1].x, LURAR[1].z, [-8, -62]], [LURAR[0].x, LURAR[0].z, [-8, -52]], [LURAR[2].x, LURAR[2].z, [-2.6, -86]]] as const) for (const i of HUND) {
    stall(v, i ? 0 : 1, 0, -47), stall(v, i, fran[0], fran[1]);
    let narmast = 9;
    for (let t = 0; t < 1.6; t += DT) { const s = mot(v, i, x, z, true); v.steg(i ? [STILLA, s] : [s, STILLA]); narmast = Math.min(narmast, Math.hypot(v.hundar[i].x - x, v.hundar[i].z - z)); }
    expect({ x, i, narmast, utanfor: narmast > 0.5 + v.typer[i].kropp.radie * 0.8 }).toMatchObject({ utanfor: true });
  }
});

test('den som är kvar uppe i rabatten när vännen är vid dammen hämtas av en bubbla, även när vännen står på ett blad', async () => {
  for (const i of HUND) {
    const v = await skapa(vidSkal(0, [...FORE, 'glasdorrarna'])), van = i ? 0 : 1, h = v.hundar[i];
    v.auto[0] = v.auto[1] = false;
    stall(v, i, 5, -78, 2.45), stall(v, van, 0, GLASDORR.z - 4);
    kor(v, 8, STILLA, STILLA, () => h.z < GLASDORR.z && !h.bubbla), kor(v, 1);
    expect({ i, hamtad: h.z < GLASDORR.z, golv: h.y < 0.6 }).toEqual({ i, hamtad: true, golv: true });
  }
});
test('går den stora före genom slussen hämtas hon tillbaka, för repet där framme når hon inte medan vännen är vid luren', async () => {
  for (const ensam of [null, 0, 1] as const) {
    const { v, q } = await borja(), k = HUND.map((i) => new Kompis(ensam === null || ensam === i)), inre = q.dorrar[2];
    v.ensam = ensam;
    stall(v, 0, GLAS.x, GLAS.z - 2), stall(v, 1, GLAS.x - 2, GLAS.z - 2), kor(v, 0.3);
    // Hon springer igenom medan han skäller, och dörren mot henne står öppen men den andra är stängd.
    stall(v, 0, ...LURPLATS[1]), stall(v, 1, -0.8, GLASDORR.z - 1.3);
    q.dorrar[1].oppen = false, inre.oppen = true;
    expect({ del: q.del, moment: v.moment()?.id }).toEqual({ del: 1, moment: 'glasdorrarna' });
    const t = kor(v, 40, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar);
    expect({ ensam, klar: q.klar, snabbt: t < 32 }).toEqual({ ensam, klar: true, snabbt: true });
  }
});
