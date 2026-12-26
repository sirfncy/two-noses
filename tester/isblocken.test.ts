import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { HOJD, norrskensfjallet as bana, STUBBEN } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, T = INST.fjall.isstopp, { T: GOLV, R2 } = HOJD;
const is = (v: Varld) => (v.egna as Fjallet).isen;
const FORE = [...lostaFore(bana, 1), 'proppen'];
/** Tunnlarna från skålen, med det löst som ska vara det. `kor` spelar en stund och samlar det som händer. */
const borja = async (...losta: string[]) => {
  const v = await skapa(vidSkal(1, [...FORE, ...losta])), liten = v.med('skall'), stor = v.med('klibb'), hande: string[] = [];
  v.auto[0] = v.auto[1] = false;
  const kor = (sek: number, styr: (n: number) => [liten: Styrning, stor: Styrning], till: () => boolean = () => false) => {
    let t = 0;
    for (let n = 0; t < sek && !till(); t += S, n++) { const [a, o] = styr(n); v.steg(liten === 0 ? [a, o] : [o, a]); hande.push(...v.handelser.splice(0).filter((h) => h.typ.startsWith('fjall:')).map((h) => h.typ.slice(6))); }
    return t;
  };
  return { v, liten, stor, kor, hande, L: v.hundar[liten], K: v.hundar[stor] };
};
const HOGER: Styrning = { ...STILLA, x: 1 }, VANSTER: Styrning = { ...STILLA, x: -1 }, FRAM: Styrning = { ...STILLA, z: -1 };
/** Ett tryck på knappen, strax efter att något har hänt. */
const skall = (n: number): Styrning => ({ ...STILLA, formaga: n === 0 ? 1 : 0 });

/** Den stora bakom det första blocket och den lilla i sin ring. */
const vidTappen = async () => {
  const q = await borja(), block = is(q.v).hitta('stoppet'), tapp = is(q.v).tapp(block)!;
  stall(q.v, q.liten, ...(tapp.d.ring as [number, number]), GOLV), stall(q.v, q.stor, -8.1, -103.8, GOLV);
  return { ...q, block, tapp };
};
test('istappen: skäller den lilla i rätt stund slår blocket i den och blir ett trappsteg', async () => {
  const { kor, hande, block, tapp } = await vidTappen();
  kor(2, () => [STILLA, HOGER], () => block.ror);
  kor(1.2, (n) => [skall(n), HOGER], () => tapp.star);
  expect(tapp.lage).toBe('star');
  kor(3, () => [STILLA, STILLA], () => block.klar);
  kor(1, () => [STILLA, STILLA]);
  expect(hande.filter((h) => h.startsWith('tapp'))).toEqual(['tappen', 'tappstar', 'tappslag']);
  expect(block.x).toBeCloseTo(0, 1);
  expect(tapp.lage).toBe('fast');
});
test('istappen: för tidigt välter den och för sent går blocket förbi, och då kommer allt tillbaka av sig självt', async () => {
  const tidigt = await vidTappen();
  tidigt.kor(T.tapp.faller + T.tapp.star + T.tapp.valter + 0.3, (n) => [skall(n), STILLA]);
  expect(tidigt.hande).toEqual(['tappen', 'tappstar', 'tappvalter', 'tappkross']);
  tidigt.kor(T.tapp.vaxer + 0.2, () => [STILLA, STILLA]);
  expect(tidigt.tapp.lage).toBe('hanger');
  // Andra gången i rad som den välter i onödan står den längre.
  tidigt.kor(8, (n) => [skall(n), STILLA], () => tidigt.tapp.lage === 'vaxer');
  tidigt.kor(2, () => [STILLA, STILLA]);
  tidigt.kor(1, (n) => [skall(n), STILLA]);
  expect(tidigt.tapp.kvar).toBeGreaterThan(T.tapp.star);

  const sent = await vidTappen();
  sent.kor(2, () => [STILLA, HOGER], () => sent.block.ror);
  sent.kor(4, () => [STILLA, STILLA], () => sent.block.x > 2.8);
  sent.kor(6, (n) => [skall(n), STILLA], () => !sent.block.ror && Math.abs(sent.block.x + 6.4) < 0.3);
  expect(sent.block.klar).toBe(false);
  expect(sent.hande).toContain('studs');
});
test('istappen faller aldrig på någon', async () => {
  const { v, liten, stor, kor, hande, tapp } = await vidTappen();
  stall(v, stor, tapp.d.x, tapp.d.z, GOLV);
  kor(1, (n) => [skall(n), STILLA]);
  expect(tapp.lage).toBe('hanger');
  expect(hande).toEqual(['darrar']);
  stall(v, stor, -8.1, -103.8, GOLV), stall(v, liten, tapp.d.x, tapp.d.z, GOLV);
  kor(1, (n) => [skall(n), STILLA]);
  expect(tapp.lage).toBe('hanger');
});
test('den lilla är för lätt för att stoppa det stora blocket: den skuttar upp och åker med', async () => {
  const { v, liten, L, kor, hande, block } = await vidTappen();
  stall(v, liten, 0.4, -103.8, GOLV);
  kor(2, () => [STILLA, HOGER], () => block.ror);
  kor(1.1, () => [STILLA, STILLA]);
  expect(hande).toContain('hoppsan');
  expect(hande).not.toContain('stopp');
  expect(L.y).toBeGreaterThan(GOLV + 1);
});

/** Den stora bakom det andra blocket. */
const vidKroken = async () => {
  const q = await borja('stoppet'), block = is(q.v).hitta('kroken'), hogar = is(q.v).hogarna(block);
  stall(q.v, q.liten, 0, -112.6, R2), stall(q.v, q.stor, 8.5, STUBBEN.z, R2);
  return { ...q, block, hogar };
};
test('snöhögarna: blocket kör fast i dem, den stora trampar bara ihop dem och den lilla sprätter undan dem', async () => {
  const { v, liten, stor, kor, hande, block, hogar, K } = await vidKroken();
  kor(3, () => [STILLA, VANSTER]);
  expect(hande).toContain('plums');
  expect(block.x).toBeGreaterThan(5);
  // Den stora går rakt igenom båda högarna. De ligger kvar, lägre, och stoppar fortfarande.
  stall(v, stor, 3, STUBBEN.z, R2);
  kor(3, () => [STILLA, mot(v, stor, 0.4, STUBBEN.z)], () => K.x < 0.6);
  expect(hande).toContain('trampar');
  expect(hogar[1].f).toBeCloseTo(T.hog.kvar, 2);
  expect(hogar[1].stoppar).toBe(true);
  // Den lilla springer igenom, och då är de borta för gott.
  stall(v, stor, 7.1, STUBBEN.z, R2), stall(v, liten, 0.2, STUBBEN.z, R2);
  kor(3, () => [mot(v, liten, 4.1, STUBBEN.z), STILLA], () => !hogar[0].f && !hogar[1].f);
  expect([hogar[0].f, hogar[1].f]).toEqual([0, 0]);
  stall(v, liten, 0, -112.6, R2);
  kor(8, () => [STILLA, VANSTER], () => Math.abs(block.x) < 0.01 && !block.ror);
  kor(6, () => [STILLA, STILLA]);
  expect([hogar[0].f, hogar[1].f]).toEqual([0, 0]);
  expect(hande).toContain('horn');
});
test('drevet lägger dit snön igen på den sista biten, så den lilla måste springa precis före blocket', async () => {
  const { v, liten, stor, kor, hande, block, hogar } = await vidKroken();
  for (const h of hogar.slice(0, 2)) h.f = 0;
  kor(8, () => [STILLA, VANSTER], () => Math.abs(block.x) < 0.01 && !block.ror);
  // Sprätter den undan allt och går sin väg ligger snön där igen.
  kor(3, () => [mot(v, liten, 0, -120.4), STILLA], () => hogar.every((h) => !h.f));
  expect(hogar.slice(2).map((h) => h.f)).toEqual([0, 0, 0]);
  kor(T.hog.drev + T.hog.vaxer + 1, () => [mot(v, liten, 3, -120), STILLA]);
  expect(hogar.slice(2).every((h) => h.f === 1)).toBe(true);
  stall(v, stor, 0, -107.8, R2);
  kor(3, () => [STILLA, FRAM]);
  expect(block.klar).toBe(false);
  expect(block.z).toBeGreaterThan(-114);
  // Sprätter den undan den första högen och springer vidare före blocket faller det ner i sprickan.
  stall(v, liten, 1.8, -114.4, R2);
  kor(2, () => [mot(v, liten, 0.1, -114.6), STILLA], () => !hogar[2].f);
  // Isen är hal, så den lilla får hejda sig innan den stora knuffar igång.
  kor(0.4, () => [mot(v, liten, 0, -115.6), STILLA]);
  kor(10, () => [mot(v, liten, 0, -120.2), FRAM], () => block.klar);
  kor(2, () => [STILLA, STILLA]);
  expect(hande).toContain('kil');
  expect(block.z).toBeCloseTo(-123.6, 1);
});
test('ingen klarar tunnlarna ensam, och datorns hund klarar båda rollerna', async () => {
  const tid = (v: Varld, k: (Kompis | null)[], till: () => boolean, hogst: number) => { let t = 0; for (; t < hogst && !till(); t += S) v.steg([k[0]?.las(v, 0) ?? STILLA, k[1]?.las(v, 1) ?? STILLA]); return t; };
  for (const bara of [0, 1]) for (const losta of [[], ['stoppet']]) {
    const v = await skapa(vidSkal(1, [...FORE, ...losta])), id = losta.length ? 'kroken' : 'stoppet';
    tid(v, [bara ? null : new Kompis(true), bara ? new Kompis(true) : null], () => is(v).hitta(id).klar, 25);
    expect(is(v).hitta(id).klar, `hund ${bara} ensam vid ${id}`).toBe(false);
  }
  for (const dator of [0, 1]) {
    const v = await skapa(vidSkal(1, FORE)), ner: string[] = [];
    const t = tid(v, [new Kompis(dator !== 0), new Kompis(dator !== 1)], () => (ner.push(...v.handelser.splice(0).map((h) => h.typ).filter((h) => h === 'fjall:moln' || h === 'bubbla')), v.hundar.every((h) => h.z < -126.4)), 45);
    expect(t, `datorn är hund ${dator}`).toBeLessThan(32);
    expect(ner, `datorn är hund ${dator}`).toEqual([]);
  }
}, 240000);
test('krocken: snön stoppar båda blocken, den stora trampar bara ihop den, och den lilla sprätter undan den så att de möts', async () => {
  const bara = (id: string) => vidSkal(1, [...FORE, 'stoppet', 'upp1', 'kroken', 'over2', id]);
  const v = await skapa(bara('elden')), liten = v.med('skall'), stor = v.med('klibb'), a = is(v).hitta('stora'), b = is(v).hitta('lilla'), [ha] = is(v).hogarna(a), [hb] = is(v).hogarna(b);
  v.auto[0] = v.auto[1] = false;
  const kor = (sek: number, s: Styrning, t: Styrning) => { for (let n = 0; n < sek / S; n++) v.steg(liten === 0 ? [s, t] : [t, s]); };
  // Med snön kvar kommer inget av dem fram.
  stall(v, stor, a.x - 1.8, a.z, R2), stall(v, liten, b.x + 1.6, b.z, R2);
  kor(3, VANSTER, HOGER);
  expect(a.x).toBeLessThan(ha.d.x), expect(b.x).toBeGreaterThan(hb.d.x);
  expect(a.klar || b.klar).toBe(false);
  // Den stora kommer inte åt att röja: snön ligger kvar, bara lägre.
  stall(v, stor, ha.d.x + 2.5, ha.d.z, R2), stall(v, liten, 0, -176, R2);
  kor(1, STILLA, VANSTER);
  expect(ha.stoppar).toBe(true);
  // Den lilla springer rakt igenom, och efter en stund har det drivit igen.
  stall(v, stor, 0, -174, R2), stall(v, liten, ha.d.x + 2, ha.d.z, R2);
  kor(0.8, VANSTER, STILLA);
  expect(ha.f).toBeLessThan(0.1);
  stall(v, liten, 0, -176, R2);
  kor(6, STILLA, STILLA);
  expect(ha.stoppar).toBe(true);
});
test('krocken: ett block som har studsat och blivit stående, eller åkt för långt, glider hem genom snön', async () => {
  // Slumpspelarna hittade det: blocket stod kvar mitt i rännan, och datorns hund väntade för evigt på att det skulle åka hem.
  for (const [id, x, hem] of [['stora', -2.4, true], ['stora', 4.8, true], ['stora', 2.5, false], ['lilla', 2.6, true], ['lilla', -2.6, false]] as const) {
    const v = await skapa(vidSkal(1, [...FORE, 'stoppet', 'upp1', 'kroken', 'over2', 'elden'])), q = is(v).hitta(id);
    stall(v, 0, 0, -174, R2), stall(v, 1, -2, -174, R2);
    Object.assign(q, { x, hem });
    for (let n = 0; n < 9 / S; n++) v.steg([STILLA, STILLA]);
    expect([id, x, q.x, q.ror]).toEqual([id, x, expect.closeTo(q.d.x, 1), false]);
    // Snön som det plogade undan lägger sig igen, och två som kan vägen klarar det från början.
    const k = [new Kompis(true), new Kompis(true)];
    for (let n = 0; n < 40 / S && !q.klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(q.klar).toBe(true);
  }
}, 240000);
test('gamla sparningar öppnas: blocken som var framme ligger där de ska, utan snö och med tappen i isen', async () => {
  for (const losta of [['stoppet', 'upp1'], ['stoppet', 'upp1', 'kroken', 'over2']]) {
    const { v, kor } = await borja(...losta), kroken = is(v).hitta('kroken');
    kor(1, () => [STILLA, STILLA]);
    expect(is(v).hitta('stoppet').klar).toBe(true);
    expect(is(v).tapp(is(v).hitta('stoppet'))!.star).toBe(true);
    expect(kroken.klar).toBe(losta.includes('kroken'));
    expect(is(v).hogarna(kroken).every((h) => (h.f === 0) === kroken.klar)).toBe(true);
  }
});
