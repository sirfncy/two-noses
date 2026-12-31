import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { ENTER, GROPEN, MELLANSLAG } from '../src/regler/kontor/tangenterna';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { lasSparat } from '../src/spelskarm/sparning';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

declare const process: { env: Record<string, string | undefined> };
/** Tangentbordet: de hoppar i samma takt, varje landning tänder vännens nästa tangent, och på Enter landar de samtidigt. */
const { skapa, vidSkal, skalFore } = spelare(kontoret), DT = INST.steg, N = INST.kontor.tangent, SKAL = skalFore('tangenterna');
async function framme() {
  const v = await skapa(vidSkal(SKAL, lostaFore(kontoret, SKAL))), T = laget(v).tangent;
  stall(v, 0, -1.5, GROPEN.z0 + 3);
  stall(v, 1, 1.5, GROPEN.z0 + 3);
  v.steg([STILLA, STILLA]);
  return { v, T, L: v.med('skall') as 0 | 1, K: v.med('klibb') as 0 | 1 };
}
const kor = (v: Varld, sek: number, styr: () => [Styrning, Styrning], till?: () => boolean) => { let t = 0; for (; t < sek && !till?.(); t += DT) { const s = styr(); v.handelser.length = 0; v.steg(s); } return t; };
const stilla = (): [Styrning, Styrning] => [STILLA, STILLA];
const pa = (v: Varld, i: 0 | 1, steg: number) => { const q = laget(v).tangent.egen(i, steg)!; stall(v, i, q.x, q.z, q.y); };
/** Räknar hur ofta någon ramlar i. */
const raknare = (v: Varld) => { let n = 0; return { sett: () => { n += v.handelser.filter((h) => h.typ === 'kontor:remsor').length; }, get antal() { return n; } }; };

/** En människa vid spaken: ser, tänker, siktar lite snett, och spaken och knappen kommer lite sent. På Enter hoppar den när den ser vännen där. */
function manniska(fro: number, tanker: number, fel: number, sent: number) {
  let q = fro * 7919 + 13;
  const s = () => (q = (q * 48271) % 2147483647) / 2147483647, n = () => s() + s() + s() - 1.5, ko: Styrning[] = [];
  let klar = false, iHopp = false, vantar = -1, sikt = 0, ansats = 0, tryckt = false, fore = 0, spring = 0, ihop = 0;
  const vill = (v: Varld, i: 0 | 1): Styrning => {
    const T = laget(v).tangent, h = v.hundar[i], st = T.steget(i), van = i ? 0 : 1, sida = i === v.med('skall') ? 1 : -1;
    if (T.klar) return STILLA;
    if (st >= 0) { fore = st; if (vantar < 0) iHopp = false; }
    if (st === T.sist) {
      // Båda är framme: hoppa ungefär varannan sekund, och helst när vännen hoppar.
      if (T.steget(van) === T.sist || !v.hundar[van].paMarken) ihop += DT; else ihop = 0;
      if (ihop < 1.4 + tanker + n() * tanker * 0.3) return STILLA;
      ihop = 0;
      return { ...STILLA, hopp: 1 };
    }
    const egen = T.egen(i, fore + 1), mal = fore + 1 === T.sist ? { x: sida * 1.4, z: ENTER.z + 0.2, ok: T.enter.upp > 0.8 } : fore + 1 === T.mitten ? { x: Math.max(-3, Math.min(3, h.x)), z: MELLANSLAG.z, ok: true } : egen ? { x: egen.x, z: egen.z, ok: egen.upp > 0.8 && egen.trott < 1 } : null;
    if (!mal) return STILLA;
    const dx = mal.x - h.x, dz = mal.z - h.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + sikt;
    if (!h.paMarken) {
      (vantar = -1), (tryckt = klar = false);
      const f = Math.min(1, l * 1.6), b = Math.atan2(dx, dz) + sikt * 0.6;
      return !iHopp || l < 0.25 ? STILLA : { ...STILLA, x: Math.sin(b) * f, z: Math.cos(b) * f };
    }
    const kant = st === 0 ? GROPEN.z0 : st === T.mitten ? MELLANSLAG.z - MELLANSLAG.d / 2 : null;
    if (kant !== null && !klar) {
      const ex = (egen?.x ?? h.x) - h.x, ez = kant + 1.1 - h.z, k = (t: number) => Math.max(-0.5, Math.min(0.5, t * 0.35));
      if (Math.hypot(ex, ez) < 0.5 && Math.hypot(h.vx, h.vz) < 1) klar = true; else { vantar = -1; return { ...STILLA, x: k(ex), z: k(ez) }; }
    }
    if (!mal.ok) { vantar = -1; return STILLA; }
    if (vantar < 0) (vantar = tanker * (0.6 + s() * 0.8)), (sikt = n() * fel), (ansats = Math.max(0.02, 0.09 + n() * fel * 0.4)), (tryckt = false), (spring = 0);
    if ((vantar -= DT) > 0) return STILLA;
    (vantar = 0), (spring += DT);
    const hopp = !tryckt && spring > ansats;
    if (hopp) tryckt = iHopp = true;
    return { ...STILLA, x: Math.sin(a), z: Math.cos(a), hopp: +hopp };
  };
  return (v: Varld, i: 0 | 1): Styrning => { ko.push(vill(v, i)); return ko.length > sent / DT ? ko.shift()! : STILLA; };
}

test('två datorhundar kommer över utan att ramla i, och inget rycker till', async () => {
  const { v, T } = await framme(), k = [new Kompis(true), new Kompis(true)], forr = T.knappar.map((q) => q.y), plums = raknare(v);
  let hopp = 0;
  const tid = kor(v, 40, () => {
    plums.sett();
    T.knappar.forEach((q, n) => { hopp = Math.max(hopp, Math.abs(q.y - forr[n])); forr[n] = q.y; });
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => T.over);
  expect(T.klar).toBe(true);
  expect(T.over).toBe(true);
  expect(tid).toBeLessThan(26);
  expect(plums.antal).toBe(0);
  expect(hopp).toBeLessThan(0.16);
});

test.each([['van', 0.25, 0.08, 0.08, 45], ['ovan', 0.8, 0.35, 0.24, 80], ['mycket ovan', 1.3, 0.5, 0.32, 150]] as const)('den som är %s kommer över, i alla kombinationer', async (namn, tanker, fel, sent, hogst) => {
  for (const dator of [null, 0, 1] as const) for (const fro of [1, 2, 3]) {
    const { v, T } = await framme(), m = [manniska(fro, tanker, fel, sent), manniska(fro + 50, tanker, fel, sent)], ai = new Kompis(), plums = raknare(v);
    for (const i of [0, 1] as const) v.auto[i] = dator === i;
    if (dator !== null) v.ensam = dator ? 0 : 1;
    let mitt = 0;
    const tid = kor(v, hogst, () => { plums.sett(); if (T.natt[0] < T.sist || T.natt[1] < T.sist) mitt += DT; return ([0, 1] as const).map((i) => (i === dator ? ai.las(v, i) : m[i](v, i))) as [Styrning, Styrning]; }, () => T.klar);
    if (process.env.VISA) console.log(namn, dator, fro, tid.toFixed(1), 'framme vid Enter', mitt.toFixed(1), 'i', plums.antal);
    expect([dator, fro, T.klar, tid < hogst]).toEqual([dator, fro, true, true]);
  }
}, 120000);

test('ingen kommer längre än en tangent före vännen', async () => {
  for (const i of [0, 1] as const) {
    const { v, T } = await framme(), k = new Kompis(true), van = i ? 0 : 1;
    kor(v, 10, () => (i ? [STILLA, k.las(v, 1)] : [k.las(v, 0), STILLA]));
    expect(T.natt[i]).toBeLessThanOrEqual(1);
    expect(T.egen(i, 2)!.upp).toBe(0);
    // Den som väntar på en tangent sjunker aldrig, för nästa är inte tänd än.
    pa(v, i, 1);
    const y = v.hundar[i].y;
    kor(v, 6, stilla);
    expect(v.hundar[i].y).toBeCloseTo(y, 1);
    pa(v, van, 1);
    expect(kor(v, 2, stilla, () => T.egen(i, 2)!.upp === 1)).toBeLessThan(0.5);
  }
});

test('den som blir stående sjunker, studsar upp på golvet, och tangenten tänds igen', async () => {
  const { v, T, L, K } = await framme(), plums = raknare(v);
  pa(v, L, 1);
  pa(v, K, 1);
  const q = T.egen(L, 1)!, tid = kor(v, 9, stilla, () => { plums.sett(); return plums.antal > 0; });
  expect(tid).toBeGreaterThan(N.haller[0] - 0.2);
  expect(tid).toBeLessThan(N.haller[0] + 1.2);
  kor(v, 3, stilla);
  expect(T.missar[L]).toBe(1);
  expect(v.hundar[L].z).toBeGreaterThan(GROPEN.z0);
  expect([q.upp, q.trott]).toEqual([1, 0]);
});

test('den som hänger på kanten står också på tangenten, och datorns hund tar sig vidare därifrån', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(SKAL)), T = laget(v).tangent, q = T.egen(i, 1)!, h = v.hundar[i], r = i === v.med('klibb') ? 0.45 : 0.32;
    // Magen är utanför kanten, och tassarna en bit under ovansidan.
    Object.assign(h, { x: q.x, y: q.topp - 0.3, z: q.z - q.d / 2 - r * 0.85, paMarken: true });
    expect(T.pa(h)?.steg).toBe(1);
    expect(T.steget(i)).toBe(1);
    // Den som ligger nere i gropen står inte på den.
    h.y = q.topp - 0.7;
    expect(T.pa(h)).toBeUndefined();
  }
});

test('fel hund på en tangent sjunker fort', async () => {
  for (const i of [0, 1] as const) {
    const { v, T } = await framme(), q = T.egen(i ? 0 : 1, 1)!, plums = raknare(v);
    stall(v, i, q.x, q.z, q.y);
    expect(kor(v, 3, stilla, () => { plums.sett(); return plums.antal > 0; })).toBeLessThan(1.4);
    kor(v, 3, stilla);
    expect(q.upp).toBe(1);
  }
});

test('efter mellanslag börjar man om därifrån, och efter några plums från sin egen tangent', async () => {
  const { v, T, L, K } = await framme();
  for (const i of [0, 1] as const) stall(v, i, i === L ? 2 : -2, MELLANSLAG.z, MELLANSLAG.topp);
  kor(v, 0.5, stilla);
  for (let n = T.mitten + 1; n < T.sist; n++) { kor(v, 0.5, stilla); pa(v, L, n); pa(v, K, n); }
  kor(v, 0.1, stilla);
  const ner = () => { stall(v, K, 4.8, -552, 0.3); kor(v, 2.2, stilla); };
  ner();
  expect(v.hundar[K].z).toBeCloseTo(MELLANSLAG.z - 0.3, 0);
  // De är aldrig så långt ifrån varandra att den som är kvar inte kan röra sig.
  expect(MELLANSLAG.z - ENTER.z + ENTER.d / 2).toBeLessThan(INST.isarMax - 0.5);
  T.missar[K] = N.kvar;
  pa(v, K, T.mitten + 2);
  kor(v, 0.1, stilla);
  ner();
  expect(v.hundar[K].z).toBeCloseTo(T.egen(K, T.mitten + 2)!.z, 0);
});

test('Enter går ner först när båda landar samtidigt, och skärmen blir en bro', async () => {
  const { v, T, L, K } = await framme(), hoppa = (vem: (0 | 1)[]): [Styrning, Styrning] => [0, 1].map((i) => ({ ...STILLA, hopp: +vem.includes(i as 0 | 1) })) as [Styrning, Styrning];
  T.natt[0] = T.natt[1] = T.sist - 1;
  T.enter.upp = 1;
  stall(v, L, 1.4, ENTER.z, ENTER.topp);
  kor(v, 0.9, stilla);
  stall(v, K, -1.4, ENTER.z, ENTER.topp);
  kor(v, 1.5, stilla);
  expect(T.klar).toBe(false);
  // En i taget räcker inte.
  kor(v, DT, () => hoppa([L]));
  kor(v, 1.6, stilla);
  kor(v, DT, () => hoppa([K]));
  kor(v, 1.6, stilla);
  expect(T.klar).toBe(false);
  kor(v, DT, () => hoppa([L, K]));
  expect(kor(v, 2, stilla, () => T.klar)).toBeLessThan(1.2);
  kor(v, N.tands + N.faller + 0.2, stilla);
  expect(T.fall).toBe(1);
  const k = [new Kompis(true), new Kompis(true)];
  expect(kor(v, 6, () => [k[0].las(v, 0), k[1].las(v, 1)], () => T.over)).toBeLessThan(5);
  expect(v.hundar.every((h) => Math.abs(h.y) < 0.1)).toBe(true);
});

test('gamla sparningar: skålen före stolsracet får sitt nya nummer', () => {
  const s = (skal: number, losta: string[]) => lasSparat(JSON.stringify({ v: 2, bana: 'kontoret', skal, losta, godis: [], ben: [], klar: false }))!.skal, fore = lostaFore(kontoret, SKAL);
  expect(s(6, fore)).toBe(6);
  expect(s(7, [...fore, 'stolsracet'])).toBe(8);
  expect(s(8, [...fore, 'tangenterna', 'stolsracet'])).toBe(8);
});
