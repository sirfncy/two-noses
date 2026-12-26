import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { GANGEN, JORDEN, KRUKA, KRUKOR, ROBOT, SKAPET, VAGEN, VAGGAR } from '../src/regler/kontor/roboten';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Den stora städroboten: de leder den med smutsiga tassar, genom tre rum. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, T = INST.kontor.robot, pussel = kontoret.egna!.pussel, HUND = [0, 1] as const;
const SKAL = kontoret.skalar.findIndex((s) => s.z < -368), fore = (id: string) => vidSkal(SKAL, pussel.slice(0, pussel.findIndex((q) => q.id === id)).map((q) => q.id));
const KLICK: Styrning = { ...STILLA, formaga: 1 };
type S = Styrning | (() => Styrning);
/** Den lilla är hund 0 och den stora hund 1. */
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
/** Springer genom en rad punkter, i sin egen takt. */
const vagen = (v: Varld, i: 0 | 1, punkter: (readonly [number, number])[], fart = 1) => { let n = 0; return (): Styrning => { const h = v.hundar[i], p = punkter[Math.min(n, punkter.length - 1)], d = Math.hypot(p[0] - h.x, p[1] - h.z); if (d < 0.35) return n < punkter.length ? (n++, STILLA) : STILLA; return { ...STILLA, x: ((p[0] - h.x) / d) * fart, z: ((p[1] - h.z) / d) * fart }; }; };
const borja = async (id: string) => { const v = await skapa(fore(id)), q = laget(v).robot; v.auto[0] = v.auto[1] = false; kor(v, 0.2); return { v, q }; };
/** Den stora gräver vid en kruka och blir smutsig. */
const grav = (v: Varld, n: 0 | 1) => { const k = KRUKOR[n]; stall(v, 1, k.x - KRUKA.r - 0.6, k.z); kor(v, 0.1); v.steg([STILLA, KLICK]); kor(v, T.graver + 0.1); };

test('bara den stora når jorden i de höga krukorna, och varje steg hon tar sedan lämnar ett spår', async () => {
  const { v, q } = await borja('vagen');
  stall(v, 0, KRUKOR[0].x - KRUKA.r - 0.5, KRUKOR[0].z), v.steg([KLICK, STILLA]), kor(v, 1);
  expect(q.smuts).toEqual([0, 0]);
  stall(v, 0, -9, -424);
  grav(v, 0);
  expect(q.smuts[1]).toBe(1);
  const forr = q.spar.filter((s) => s.i === 1).length;
  kor(v, 0.8, STILLA, vagen(v, 1, [[1, -424]]));
  expect(q.spar.filter((s) => s.i === 1).length).toBeGreaterThan(forr + 3);
  // Roboten vaknar och suger upp dem, det äldsta först.
  kor(v, 8, STILLA, STILLA, () => q.lage === 'foljer');
  expect(q.lage).toBe('foljer');
});
test('jalusin går upp först när den lilla skäller så att roboten stannar på vågen', async () => {
  const { v, q } = await borja('vagen');
  // Hundarna räcker bara till tre lampor.
  stall(v, 0, VAGEN.x - 0.5, VAGEN.z), stall(v, 1, VAGEN.x + 0.5, VAGEN.z), kor(v, 2);
  expect({ vikt: q.vikt, dorr: q.dorr[0], oppna: q.oppna[0] }).toEqual({ vikt: 3, dorr: 0, oppna: false });
  // Rullar roboten bara förbi faller den igen.
  const led = () => { Object.assign(q, { x: 4, z: VAGEN.z, vinkel: -Math.PI / 2, lage: 'foljer' }); q.spar.length = 0; for (let x = 2.6; x > -5; x -= 0.8) q.spar.push({ x, z: VAGEN.z, vinkel: 0, i: 1, nr: 0 }); };
  stall(v, 0, -9, -422.5), stall(v, 1, 9, -423), led();
  let hogst = 0;
  kor(v, 6.5, STILLA, () => (hogst = Math.max(hogst, q.dorr[0]), STILLA));
  expect({ oppna: q.oppna[0], nere: q.dorr[0], lite: hogst > 0.1 && hogst < 0.5 }).toEqual({ oppna: false, nere: 0, lite: true });
  // Med ett skall i rätt ögonblick stannar den, och då hinner den upp.
  stall(v, 0, -2, -424), led();
  kor(v, 4, STILLA, STILLA, () => Math.hypot(q.x - VAGEN.x, q.z - VAGEN.z) < 0.5);
  v.steg([KLICK, STILLA]);
  expect(q.lage).toBe('lyssnar');
  kor(v, T.jalusi + 0.5);
  expect(q.oppna[0]).toBe(true);
});
test('grindarna går bara upp för den lilla, och släpper han för tidigt landar grinden på roboten', async () => {
  const { v, q } = await borja('slussen');
  stall(v, 1, ...GANGEN.trampor[0]), kor(v, 0.6);
  expect(q.grind).toEqual([0, 0]);
  stall(v, 1, -8, -436), stall(v, 0, ...GANGEN.trampor[0]), kor(v, 0.6);
  expect(q.grind).toEqual([1, 0]);
  // Utan att någon håller upp den stannar roboten utanför.
  const led = () => { Object.assign(q, { x: 12.2, z: GANGEN.z, vinkel: -Math.PI / 2, lage: 'foljer' }); q.spar.length = 0; for (let x = 10.6; x > 3; x -= 0.8) q.spar.push({ x, z: GANGEN.z, vinkel: 0, i: 1, nr: 0 }); };
  stall(v, 0, 5.6, -436.6), led(), kor(v, 1.6);
  expect(q.x).toBeGreaterThan(GANGEN.fran + ROBOT.r - 0.05);
  // Hålls den uppe kör den in, och släpps den när den är halvvägs ligger grinden på ryggen och roboten sitter fast.
  led(), stall(v, 0, ...GANGEN.trampor[0]);
  kor(v, 4, STILLA, STILLA, () => q.x < GANGEN.fran + 0.4);
  stall(v, 0, 5.6, -436.6), kor(v, 0.8);
  expect(q.klamd[0]).toBe(true);
  const fast = q.x;
  kor(v, 0.8);
  expect(Math.abs(q.x - fast)).toBeLessThan(0.05);
  stall(v, 0, ...GANGEN.trampor[0]), kor(v, 1);
  expect(q.x).toBeLessThan(fast - 0.4);
  // Genom glaset hör den ingenting.
  stall(v, 0, q.x, -438.6), v.steg([KLICK, STILLA]);
  expect(q.lage).not.toBe('lyssnar');
});
test('ingen hund rår på kassaskåpet, men roboten knuffar det ända fram och då går nästa dörr upp', async () => {
  const { v, q } = await borja('slussen');
  stall(v, 1, SKAPET.x + SKAPET.b / 2 + 0.5, GANGEN.z), stall(v, 0, SKAPET.x + SKAPET.b / 2 + 0.4, GANGEN.z + 0.7);
  kor(v, 1.5, { ...STILLA, x: -1 }, { ...STILLA, x: -1, hallerFormaga: true });
  expect(q.skap).toBe(SKAPET.x);
  stall(v, 0, 0, -436), stall(v, 1, SKAPET.x, GANGEN.z, SKAPET.topp);
  Object.assign(q, { x: SKAPET.x + SKAPET.b / 2 + ROBOT.r + 0.4, z: GANGEN.z, vinkel: -Math.PI / 2, lage: 'foljer' }), q.smuts[1] = 1;
  kor(v, 8, STILLA, STILLA, () => q.oppna[1]);
  expect({ oppna: q.oppna[1], framme: Math.abs(q.skap - SKAPET.till) < 0.01, medPa: v.hundar[1].y > SKAPET.topp - 0.1 && Math.abs(v.hundar[1].x - q.skap) < 1.2 }).toEqual({ oppna: true, framme: true, medPa: true });
});
test('en ensam smutsig hund kan aldrig lura roboten, men två som skär in framför nosen gör den yr', async () => {
  const { v, q } = await borja('yrsel');
  expect(q.rum).toBe(2);
  stall(v, 1, 9, -454), stall(v, 0, -8, -458), q.smuts[1] = 1;
  kor(v, 8, STILLA, () => { q.smuts[1] = Math.max(q.smuts[1], 0.5); const h = v.hundar[1], a = Math.atan2(h.x - 1.2, h.z + 452.6) + 0.9; return { ...STILLA, x: (1.2 + Math.sin(a) * 5.6 - h.x) / 3, z: (-452.6 + Math.cos(a) * 5.6 - h.z) / 3 }; });
  expect(q.stjarnor).toBe(0);
  // Med vännen: en stjärna för varje gång den byter hund, aldrig tätare än att den hinner snurra klart.
  const ai = [new Kompis(true), new Kompis(true)];
  q.smuts.fill(1);
  let forra = 0, tatast = 99, sedan = 99;
  kor(v, 25, () => ai[0].las(v, 0), () => { sedan += DT; if (q.stjarnor > forra) (tatast = Math.min(tatast, sedan)), (sedan = 0); forra = q.stjarnor; return ai[1].las(v, 1); }, () => q.lage === 'yr');
  expect(q.lage).toBe('yr');
  expect(tatast).toBeGreaterThan(T.snurr + T.innan - 0.05);
});
test('de åker först när båda sitter på den yra roboten, och väntar de för länge skakar den av sig dem', async () => {
  const { v, q } = await borja('yrsel');
  const yr = () => Object.assign(q, { x: 0, z: -452, lage: 'yr', tid: 0, stjarnor: T.stjarnor });
  yr(), stall(v, 1, 0.4, -452, ROBOT.topp), stall(v, 0, 6, -452), kor(v, T.yr - 0.3);
  expect(q.lage).toBe('yr');
  kor(v, 0.6);
  expect(q.lage).not.toBe('aker');
  expect(q.oppna[2]).toBe(false);
  kor(v, 1.2);
  // Den som satt på landar bredvid. Det kostar bara två stjärnor.
  expect({ stjarnor: q.stjarnor, nere: v.hundar[1].y < 0.2 }).toEqual({ stjarnor: T.stjarnor - 2, nere: true });
  yr(), stall(v, 1, 0.45, -452, ROBOT.topp), stall(v, 0, -0.45, -452, ROBOT.topp);
  kor(v, 10, STILLA, STILLA, () => q.lage === 'klar');
  kor(v, 1);
  expect(q.oppna[2]).toBe(true);
  for (const h of v.hundar) expect({ ombord: h.ombord, nere: h.paMarken, forbi: h.z < VAGGAR[2].z - 3 }).toEqual({ ombord: '', nere: true, forbi: true });
});
test('en tvätt tar bara ett par sekunder, och efter två blir roboten lugnare', async () => {
  const { v, q } = await borja('vagen');
  const fart = () => { Object.assign(q, { x: 9, z: -424.5, lage: 'foljer', tid: 0, vinkel: -Math.PI / 2 }), (q.spar.length = 0), (q.smuts[1] = 1), stall(v, 1, 4, -424.5), stall(v, 0, -9, -428); const x = q.x; kor(v, 0.7); return x - q.x; };
  const forst = fart();
  for (let n = 0; n < 2; n++) {
    Object.assign(q, { x: 3, z: -424.4, lage: 'foljer', tid: 0 }), (q.smuts[1] = 1), stall(v, 1, 0.9, -424.4);
    const t = kor(v, 5, STILLA, STILLA, () => q.lage === 'tvattar') + kor(v, 5, STILLA, STILLA, () => q.lage !== 'tvattar' && v.hundar[1].paMarken);
    expect(t).toBeLessThan(3);
    expect({ ren: q.smuts[1], ombord: v.hundar[1].ombord, nere: Math.abs(v.hundar[1].y) < 0.1 }).toEqual({ ren: 0, ombord: '', nere: true });
  }
  expect(fart()).toBeLessThan(forst * 0.8);
});
test('hela vägen: två datorer och en spelare av varje sort leder den genom rummen, och den kör aldrig in i något', async () => {
  for (const spelarens of [null, 0, 1] as const) {
    const v = await skapa(fore('dominon')), q = laget(v).robot, ai = HUND.map((i) => new Kompis(spelarens === null || i === spelarens));
    let fel = '', t = 0;
    for (; t < 110 && !q.oppna[2]; t += DT) {
      const s = HUND.map((i) => ai[i].las(v, i)) as [Styrning, Styrning];
      if (spelarens !== null) { const h = v.hundar[spelarens], m = v.moment(); if (m && !s[spelarens].x && !s[spelarens].z && !s[spelarens].formaga && !s[spelarens].hallerFormaga && !h.ombord && h.z > m.z + 6) s[spelarens] = { ...s[spelarens], z: -1 }; }
      v.steg(s);
      if (Math.abs(q.x) > 14 - ROBOT.r) fel = `sidan ${q.x}`;
      for (const [n, w] of VAGGAR.entries()) if (Math.abs(q.z - w.z) < ROBOT.r + 0.2 && (!q.oppna[n] && q.lage !== 'aker' ? true : Math.abs(q.x - w.x) > w.b / 2 - ROBOT.r + 0.02)) fail(`vägg ${n} ${q.x} ${q.z}`);
      for (const k of KRUKOR) if (Math.hypot(q.x - k.x, q.z - k.z) < KRUKA.r + ROBOT.r) fail('kruka');
      if (Math.hypot(q.x - JORDEN.kruka[0], q.z - JORDEN.kruka[1]) < 1.3 + ROBOT.r) fail('den välta krukan');
      for (const h of v.hundar) if (!h.ombord && h.paMarken && h.y < 0.3 && Math.hypot(h.x - q.x, h.z - q.z) < ROBOT.r + 0.1) fail(`hund ${h.x} ${h.z}`);
    }
    function fail(vad: string) { fel ||= `${vad} efter ${t.toFixed(1)} s`; }
    expect({ spelarens, framme: q.oppna[2], fel }).toEqual({ spelarens, framme: true, fel: '' });
    expect(t).toBeLessThan(85);
  }
});
test('den som blir kvar i gången går ut till höger, för grindarna svänger alltid ut den vägen', async () => {
  const { v } = await borja('slussen');
  for (const [i, x, z] of [[1, 5, GANGEN.z], [0, 5, GANGEN.z + 1], [0, -1.6, GANGEN.z], [1, -1.4, GANGEN.z - 0.8]] as const) {
    stall(v, i ? 0 : 1, 0, -436), stall(v, i, x, z);
    const ut = vagen(v, i, [[7.6, GANGEN.z], [11.6, GANGEN.z], [11.6, -436.5], [6, -436]]), t = kor(v, 9, i ? STILLA : ut, i ? ut : STILLA, () => v.hundar[i].z > -436.8);
    expect({ i, x, ute: t < 8 }).toEqual({ i, x, ute: true });
  }
});
test('roboten hittar till varje avtryck, var den än står, även i hörnen bakom krukorna', async () => {
  for (const [id, z0, z1, starter] of [['vagen', -430, -421.5, [[11.7, -423.3], [7.4, -424.4], [5.86, -429.65], [10.56, -429.65], [-9, -424]]], ['slussen', -437, -433, [[3.2, -435.2], [7.52, -435.97], [12.2, -439], [-9, -434]]]] as const) {
    const { v, q } = await borja(id), fel: string[] = [];
    stall(v, 0, -12, -412), stall(v, 1, 12, -412);
    for (const [sx, sz] of starter) for (let x = -12; x <= 13; x++) for (let z = z0; z <= z1; z += 0.5) {
      if (KRUKOR.some((k) => Math.hypot(x - k.x, z - k.z) < KRUKA.r + 0.9) || Math.abs(z - VAGGAR[0].z) < 2.4 || Math.abs(x) > 12.8) continue;
      Object.assign(q, { x: sx, z: sz, fart: 0, lage: 'foljer', tid: 0 });
      q.spar.length = 0;
      q.spar.push({ x, z, vinkel: 0, i: 1, nr: 0 });
      let t = 0, nara = 99;
      for (; t < 9 && q.lage === 'foljer' && q.spar.length; t += DT) q.steg(), (nara = Math.min(nara, Math.hypot(q.x - x, q.z - z)));
      if (nara > 1.1 || t >= 9) fel.push(`${sx} ${sz} till ${x} ${z}: ${nara.toFixed(1)} m ifrån efter ${t.toFixed(1)} s`);
    }
    expect({ id, fel }).toEqual({ id, fel: [] });
  }
});
test('den som just har grävt hinner undan, och efter tre tvättar i samma rum tvättar roboten ingen mer', async () => {
  const { v, q } = await borja('slussen');
  let tvattar = 0, forr = '';
  for (let n = 0; n < 6; n++) {
    kor(v, 8, STILLA, STILLA, () => q.lage !== 'tvattar' && v.hundar[1].paMarken);
    const k = KRUKOR[1];
    stall(v, 1, k.x - KRUKA.r - 0.6, k.z);
    Object.assign(q, { x: k.x - KRUKA.r - 0.6, z: k.z - 2.9, lage: 'letar' });
    kor(v, 0.1), v.steg([STILLA, KLICK]), kor(v, T.graver + 0.1);
    expect(q.lage).not.toBe('tvattar');
    // Hon går två steg ut på golvet och ställer sig där.
    const ut = vagen(v, 1, [[4.6, -434.6]]);
    kor(v, 6, STILLA, () => (q.lage === 'tvattar' && forr !== 'tvattar' && tvattar++, (forr = q.lage), ut()));
  }
  expect(tvattar).toBe(T.snall);
});
test('blir hon tvättad alldeles framför skåpet knuffar roboten ändå iväg det, och de kommer vidare', async () => {
  const { v, q } = await borja('slussen');
  stall(v, 0, -6.6, -437.4), stall(v, 1, SKAPET.x + SKAPET.b / 2 + 0.6, GANGEN.z);
  Object.assign(q, { x: -0.1, z: GANGEN.z, vinkel: -Math.PI / 2, lage: 'foljer' }), (q.smuts[1] = 1);
  kor(v, 12, STILLA, STILLA, () => q.oppna[1]);
  expect({ tvattad: q.tvattad[1] < 20, framme: q.skap, oppen: q.oppna[1] }).toEqual({ tvattad: true, framme: SKAPET.till, oppen: true });
});
test('står hon där roboten inte kommer åt ger den upp och åker hem, så att hon aldrig blir inklämd', async () => {
  const { v, q } = await borja('slussen');
  stall(v, 0, -9, -434), stall(v, 1, 5, -438.8);
  Object.assign(q, { x: 5, z: -436.6, lage: 'foljer' }), (q.smuts[1] = 0.5), (q.spar.length = 0);
  const t = kor(v, 10, STILLA, STILLA, () => Math.hypot(q.x - 5, q.z + 436.6) > 1.5);
  expect({ bort: t < 6, tvattad: q.tvattad[1] < 20 }).toEqual({ bort: true, tvattad: false });
});
test('går spåret mellan en kruka och väggen blir roboten inte stående där, för dit får den inte plats', async () => {
  const { v, q } = await borja('vagen');
  stall(v, 0, -9, -422.5), stall(v, 1, -9, -424);
  Object.assign(q, { x: 11.1, z: -428.3, vinkel: Math.PI, lage: 'foljer' });
  q.spar.length = 0;
  for (const [x, z] of [[10.2, -430], [9.5, -430.4], [9, -430.7], [8.3, -430.6], [7.6, -430.3], [5.2, -427.5], [4.4, -426.4]]) q.spar.push({ x, z, vinkel: 0, i: 1, nr: 0 });
  let still = 0, langst = 0, { x, z } = q;
  kor(v, 12, STILLA, () => {
    still = Math.hypot(q.x - x, q.z - z) < 0.004 ? still + DT : 0;
    langst = Math.max(langst, still);
    ({ x, z } = q);
    return STILLA;
  }, () => !q.spar.length);
  expect({ kvar: q.spar.length, stod: langst < 0.6 }).toEqual({ kvar: 0, stod: true });
});
