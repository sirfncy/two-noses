import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { KOPIATOR } from '../src/regler/kontor/hyss';
import { ARKIV, KASSAN, KOPIERING, LUCKAN } from '../src/regler/kontor/kopian';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { mot, spelare, stall } from './spela';

/** Kopiatorn byter storlek på hundarna: den stora måste bli liten nog för luckan och den lilla stor nog för kassaskåpet. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const;
const FORE = ['svangdorren', 'sparrarna', 'glasdorrarna', 'blommorna', 'halslagaren', 'lampa0', 'lampa1', 'kaffet', 'bubblorna', 'pappret', 'flakten', 'vikningen', 'flygturen'];
const FRAM: Styrning = { ...STILLA, z: -1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true };
type S = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(3, FORE)), k = laget(v); v.auto[0] = v.auto[1] = false; return { v, k, q: k.kopian }; };
const FRAMFOR = KASSAN.z0 + KASSAN.d / 2 + 0.8;

test('båda behövs, och tre par klarar det på rimlig tid', async () => {
  for (const spelare of [[true, true], [true, false], [false, true]] as const) {
    const v = await skapa(vidSkal(3, FORE)), q = laget(v).kopian, k = [new Kompis(spelare[0]), new Kompis(spelare[1])];
    const tid = kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => q.klar && v.hundar.every((h) => h.z < ARKIV.z - 1));
    expect({ spelare, klar: q.klar, tid: tid < 35 }).toEqual({ spelare, klar: true, tid: true });
  }
});
test('i vanlig storlek kommer ingen förbi, hur de än gör', async () => {
  const { v, q } = await borja();
  // Den stora får bara in nosen i luckan, och den lilla orkar inte rubba skåpet. Inte ens när hon försöker utan att bommen är lyft.
  stall(v, 1, LUCKAN.x, ARKIV.z + 2), stall(v, 0, KASSAN.x, FRAMFOR), kor(v, 2.5, FRAM, FRAM);
  expect({ hon: v.hundar[1].z > ARKIV.z, rullat: q.rullat }).toEqual({ hon: true, rullat: 0 });
  stall(v, 1, KASSAN.x, FRAMFOR), stall(v, 0, LUCKAN.x, ARKIV.z + 2), kor(v, 2.5, { ...FRAM, hallerFormaga: true }, FRAM);
  expect({ rullat: q.rullat, bom: q.bom, inne: q.iGangen(v.hundar[0]) }).toEqual({ rullat: 0, bom: 0, inne: true });
  // Hoppa över går inte heller.
  for (const i of HUND) { stall(v, i, i ? 0 : -9, ARKIV.z + 2.5); let n = 0; kor(v, 4, ...(HUND.map((h) => (h === i ? () => ({ ...FRAM, hopp: Math.floor(n++ / 8) }) : STILLA)) as [S, S])); expect({ i, z: v.hundar[i].z > ARKIV.z }).toEqual({ i, z: true }); }
});
test('hon håller i ringen under glaset medan han rullar undan skåpet, och hon växer först när hon har kommit ut', async () => {
  const { v, k, q } = await borja(), K = INST.kontor.kopian;
  stall(v, 1, LUCKAN.x, ARKIV.z + 2), stall(v, 0, KASSAN.x, FRAMFOR), k.krafter.kopiera(1, K.liten, 4), k.krafter.kopiera(0, K.stor, 16);
  kor(v, 0.5);
  expect(v.typer.map((t) => t.storlek)).toEqual(['stor', 'liten']);
  // Bommen är nere, så skåpet står still hur mycket han än trycker.
  kor(v, 2.4, FRAM, () => (v.hundar[1].z > KOPIERING.z + 0.9 ? mot(v, 1, LUCKAN.x, KOPIERING.z + 0.6) : HALL), () => v.hundar[1].fast === 'kopieringen');
  expect({ rullat: q.rullat, fast: v.hundar[1].fast }).toEqual({ rullat: 0, fast: 'kopieringen' });
  kor(v, 0.9, FRAM, HALL);
  expect(q.rullat).toBeGreaterThan(0.3);
  // Släpper hon för tidigt faller bommen, och skåpet stannar där det är.
  kor(v, 0.6, FRAM), kor(v, 3);
  const nu = q.rullat;
  expect({ stannar: nu < K.vilar, bom: q.bom, liten: v.typer[1].storlek, skala: (v.hundar[1].skala ?? 1) < 0.9 }).toEqual({ stannar: true, bom: 0, liten: 'liten', skala: true });
  kor(v, 6, FRAM, HALL, () => q.klar);
  expect(q.klar).toBe(true);
  // Kraften har tagit slut för länge sedan, men under glaset får hon inte plats att växa. Utanför blir hon sig själv igen.
  kor(v, 3, STILLA, { ...STILLA, z: 1 }), kor(v, 1.5);
  expect({ ute: v.hundar[1].z > ARKIV.z, storlek: v.typer[1].storlek, skala: v.hundar[1].skala }).toEqual({ ute: true, storlek: 'stor', skala: 1 });
});
test('kraften räcker en stund, tonar ut i tre steg och räcker längre efter två missar', async () => {
  const { v, k, q } = await borja(), hur = async (missar: number) => { q.missar = missar; k.krafter.kopia.fill(0); k.hyss.pagglas = 0; k.hyss.kopierar = 0; let t = 0, topp = 0; const skalor = new Set<number>(); for (; t < 40 && (t < 2 || k.krafter.kopia[0] > 0); t += DT) { v.steg([STILLA, STILLA]); if (t > 2 && k.hyss.pagglas === 0) k.hyss.pagglas = -1, stall(v, 0, 0, -346); topp = Math.max(topp, v.hundar[0].skala ?? 1); if (t > 3) skalor.add(k.krafter.steget(k.krafter.kopia[0])); } return { t, topp, steg: skalor.size }; };
  const forsta = await hur(0), sen = await hur(2);
  expect({ topp: +forsta.topp.toFixed(2), steg: forsta.steg, langre: sen.t > forsta.t * 1.4 }).toEqual({ topp: INST.kontor.kopian.stor, steg: 4, langre: true });
});
test('ingen fastnar på glaset, vem som än ligger där och hur den än försöker komma ner', async () => {
  const [ux, uz] = KOPIATOR.upp, NER: [string, Styrning][] = [['hopp', { ...STILLA, hopp: 1 }], ['knappen', { ...STILLA, formaga: 1 }], ['framåt', FRAM], ['bakåt', { ...STILLA, z: 1 }], ['höger', { ...STILLA, x: 1 }], ['vänster', { ...STILLA, x: -1 }]];
  for (const i of HUND) for (const [namn, s] of NER) for (const kopiera of [false, true]) {
    const { v, k } = await borja(), en = (q: Styrning) => HUND.map((n) => (n === i ? q : STILLA)) as [Styrning, Styrning];
    stall(v, i, ux, uz), stall(v, i ? 0 : 1, 0, -338), kor(v, 0.2), v.steg(en({ ...STILLA, formaga: 1 })), kor(v, 1);
    expect({ i, namn, uppe: k.hyss.pagglas }).toEqual({ i, namn, uppe: i });
    if (kopiera) { stall(v, i ? 0 : 1, ...KOPIATOR.knapp), kor(v, 0.1), v.steg(HUND.map((n) => (n === i ? STILLA : { ...STILLA, formaga: 1 })) as [Styrning, Styrning]), kor(v, 1.6); expect(v.hundar[i].skala === 1 || v.hundar[i].skala === undefined).toBe(false); }
    // Knappar trycks ett steg i taget och spaken hålls kvar.
    v.steg(en(s)), kor(v, 1.6, ...en({ ...s, hopp: 0, formaga: 0 })), kor(v, 0.4);
    const h = v.hundar[i];
    expect({ i, namn, kopiera, pa: k.hyss.pagglas, ombord: h.ombord, golv: h.y < 0.6 }).toEqual({ i, namn, kopiera, pa: -1, ombord: '', golv: true });
    // Och sedan går det att springa därifrån.
    const x = h.x, z = h.z;
    kor(v, 0.8, ...en({ ...STILLA, x: -1 }));
    expect({ i, namn, kopiera, bort: Math.hypot(h.x - x, h.z - z) > 1.5 }).toEqual({ i, namn, kopiera, bort: true });
  }
});
test('den som klättrar över väggen från ryggen på en stor vän hämtas av en bubbla, men aldrig den som är på väg genom luckan eller rullar skåpet', async () => {
  const { v, q } = await borja(), HAR = { x: 2, z: ARKIV.z + 4 };
  for (const i of HUND) {
    stall(v, i ? 0 : 1, HAR.x, HAR.z), stall(v, i, 1.5, ARKIV.z - 4);
    expect(q.fel(i)).toBe(true);
    const t = kor(v, 12, STILLA, STILLA, () => v.hundar[i].z > ARKIV.z + 1 && !v.hundar[i].bubbla);
    kor(v, 1);
    expect({ i, hemma: t < 12, golv: v.hundar[i].y < 0.6 }).toEqual({ i, hemma: true, golv: true });
  }
  stall(v, 1, LUCKAN.x, ARKIV.z - 2), stall(v, 0, KASSAN.x, FRAMFOR), kor(v, 0.2);
  expect(HUND.map((i) => q.fel(i))).toEqual([false, false]);
});
