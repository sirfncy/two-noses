import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln, SVAMPARNA } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Svamparna över gyttjan: de hoppar i samma takt, och varje landning blåser upp vännens nästa. */
const { skapa, vidSkal } = spelare(djungeln), DT = INST.steg, N = INST.dino.svamp, SKAL = djungeln.skalar.findIndex((s) => s.z < SVAMPARNA[0][0] && s.z > SVAMPARNA[0][1]);
async function framme() {
  const v = await skapa(vidSkal(SKAL, lostaFore(djungeln, SKAL))), S = iDjungeln(v).svamp;
  stall(v, 0, -1.5, SVAMPARNA[0][1] + 3);
  stall(v, 1, 1.5, SVAMPARNA[0][1] + 3);
  v.steg([STILLA, STILLA]);
  return { v, S, L: v.med('skall') as 0 | 1, K: v.med('klibb') as 0 | 1 };
}
const kor = (v: Varld, sek: number, styr: () => [Styrning, Styrning], till?: () => boolean) => { let t = 0; for (; t < sek && !till?.(); t += DT) { v.handelser.length = 0; v.steg(styr()); } return t; };
const stilla = (): [Styrning, Styrning] => [STILLA, STILLA];
/** Ställer hunden mitt på en svamp. Den trygga platsen, dit bubblan bär den, är kvar där den var. */
const stallPa = (v: Varld, i: 0 | 1, q: { nx: number; y: number; z: number }) => { const h = (v as unknown as { inre: { trygg: number[] }[] }).inre[i], trygg = h.trygg; stall(v, i, q.nx, q.z, q.y); h.trygg = trygg; };
const pa = (v: Varld, i: 0 | 1, steg: number) => stallPa(v, i, iDjungeln(v).svamp.egen(i, steg)!);

/** En människa vid spaken: ser, tänker, siktar lite snett, och spaken och knappen kommer lite sent. */
function manniska(fro: number, tanker: number, fel: number, sent: number) {
  let q = fro * 7919 + 13;
  const s = () => (q = (q * 48271) % 2147483647) / 2147483647, n = () => s() + s() + s() - 1.5, ko: Styrning[] = [];
  let klar = false, iHopp = false, vantar = -1, sikt = 0, ansats = 0, tryckt = false, fore = 0, spring = 0;
  const vill = (v: Varld, i: 0 | 1): Styrning => {
    const S = iDjungeln(v).svamp, h = v.hundar[i], st = S.steget(i), J = S.d.jatten;
    if (st >= 0) { fore = st; if (vantar < 0) iHopp = false; }
    if (h.bubbla) { vantar = -1; klar = iHopp = false; return STILLA; }
    const egen = S.egen(i, fore + 1), mal = fore + 1 === S.sist ? { x: J.x + (i ? 0.9 : -0.9), z: J.z, ok: S.jatten.upp > 0.8 } : fore + 1 === S.on ? { x: Math.max(-3, Math.min(3, h.x)), z: SVAMPARNA[1][0] - 1.5, ok: true } : egen ? { x: egen.nx, z: egen.z, ok: egen.upp > 0.8 } : null;
    if (!mal || S.lage !== 'hoppar') return STILLA;
    const dx = mal.x - h.x, dz = mal.z - h.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + sikt;
    if (!h.paMarken) {
      (vantar = -1), (tryckt = klar = false);
      const f = Math.min(1, l * 1.6), b = Math.atan2(dx, dz) + sikt * 0.6;
      return !iHopp || l < 0.25 ? STILLA : { ...STILLA, x: Math.sin(b) * f, z: Math.cos(b) * f };
    }
    const strand = st === 0 ? SVAMPARNA[0] : st === S.on ? SVAMPARNA[1] : null;
    if (strand && !klar) {
      const ex = (egen?.x ?? h.x) - h.x, ez = strand[1] + 1.1 - h.z, k = (t: number) => Math.max(-0.5, Math.min(0.5, t * 0.35));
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

test.each([null, 0, 1] as const)('två datorhundar och en ensam spelare kommer över, med datorns hund som %s', async (dator) => {
  const { v, S } = await framme(), k = ([0, 1] as const).map((i) => new Kompis(i !== dator)), forr = S.svampar.map((q) => [q.nx, q.y]);
  let bubblor = 0, hopp = 0;
  const tid = kor(v, 40, () => {
    bubblor += +v.hundar.some((h) => h.bubbla > 0);
    S.svampar.forEach((q, n) => { hopp = Math.max(hopp, Math.hypot(q.nx - forr[n][0], q.y - forr[n][1])); forr[n] = [q.nx, q.y]; });
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => S.lage === 'klar');
  expect(S.lage).toBe('klar');
  expect(tid).toBeLessThan(20);
  expect(bubblor).toBe(0);
  // Inget rycker till: högst nio meter i sekunden medan den blåses upp.
  expect(hopp).toBeLessThan(0.16);
});

test.each([['van', 0.25, 0.08, 0.08, 45], ['ovan', 0.8, 0.35, 0.24, 80], ['mycket ovan', 1.3, 0.5, 0.32, 150]] as const)('den som är %s kommer över, i alla kombinationer', async (_namn, tanker, fel, sent, hogst) => {
  for (const dator of [null, 0, 1] as const) for (const fro of [1, 2]) {
    const { v, S } = await framme(), m = [manniska(fro, tanker, fel, sent), manniska(fro + 50, tanker, fel, sent)], ai = new Kompis();
    for (const i of [0, 1] as const) v.auto[i] = dator === i;
    if (dator !== null) v.ensam = dator ? 0 : 1;
    const tid = kor(v, hogst, () => ([0, 1] as const).map((i) => (i === dator ? ai.las(v, i) : m[i](v, i))) as [Styrning, Styrning], () => S.lage === 'klar');
    expect([dator, fro, S.lage, tid < hogst]).toEqual([dator, fro, 'klar', true]);
  }
}, 120000);

test.each([0, 1] as const)('står hund %i ute på en udde hittar datorns hund tillbaka till sina svampar', async (i) => {
  for (const [x, z] of [[-9.4, -1125.2], [-8, -1125], [11.2, -1124.8], [13.4, -1123.6], [5.2, -1123.4]]) {
    const { v, S } = await framme(), k = [new Kompis(true), new Kompis(true)];
    stall(v, i, x, z);
    kor(v, 30, () => [k[0].las(v, 0), k[1].las(v, 1)], () => S.lage === 'klar');
    expect([x, z, S.lage]).toEqual([x, z, 'klar']);
    expect(S.missar).toEqual([0, 0]);
  }
});

test('ingen kommer längre än en svamp före vännen', async () => {
  for (const i of [0, 1] as const) {
    const { v, S } = await framme(), k = new Kompis(true), van = i ? 0 : 1;
    kor(v, 12, () => (i ? [STILLA, k.las(v, 1)] : [k.las(v, 0), STILLA]));
    expect(S.natt[i]).toBeLessThanOrEqual(1);
    expect(S.egen(i, 2)!.upp).toBe(0);
    // Den som väntar på en svamp sjunker aldrig, för nästa är inte framme än.
    pa(v, i, 1);
    const y = v.hundar[i].y;
    kor(v, 8, stilla);
    expect(v.hundar[i].y).toBeCloseTo(y, 1);
    // När vännen landar är nästa framme på en halv sekund.
    pa(v, van, 1);
    expect(kor(v, 2, stilla, () => S.egen(i, 2)!.upp === 1)).toBeLessThan(0.5);
  }
});

test('den som blir stående när nästa svamp är framme sjunker, och svampen kommer tillbaka', async () => {
  const { v, S, L } = await framme();
  pa(v, 0, 1);
  pa(v, 1, 1);
  const q = S.egen(L, 1)!, tid = kor(v, 9, stilla, () => v.hundar[L].y < -0.6);
  expect(tid).toBeGreaterThan(N.haller[0] - 0.2);
  expect(tid).toBeLessThan(N.haller[0] + 1.2);
  expect(S.missar[L]).toBe(1);
  kor(v, 4, stilla);
  expect(v.hundar[L].z).toBeGreaterThan(SVAMPARNA[0][1]);
  expect([q.upp, q.pys]).toEqual([1, 0]);
});

test('fel hund på en svamp är för tung eller för lätt', async () => {
  for (const i of [0, 1] as const) {
    const { v, S } = await framme(), q = S.egen(i ? 0 : 1, 1)!;
    stallPa(v, i, q);
    expect(kor(v, 3, stilla, () => v.hundar[i].y < -0.6)).toBeLessThan(1.4);
    kor(v, 3, stilla);
    expect(q.upp).toBe(1);
  }
});

test('den som ramlar i efter ön börjar om från ön, och det vännen har blåst upp är kvar', async () => {
  const { v, S, L, K } = await framme();
  for (const i of [0, 1] as const) stall(v, i, i ? 2 : -2, SVAMPARNA[1][1] + 1.2);
  kor(v, 0.5, stilla);
  for (let n = S.on + 1; n < S.sist; n++) { kor(v, 0.5, stilla); pa(v, L, n); pa(v, K, n); }
  kor(v, 0.8, stilla);
  stall(v, L, S.d.jatten.x - 0.9, S.d.jatten.z, S.d.jatten.topp);
  kor(v, 0.3, stilla);
  // Den stora ramlar i medan vännen står på jättesvampen. Den senaste trygga platsen är ön.
  const inre = (v as unknown as { inre: { trygg: number[] }[] }).inre[K];
  stall(v, K, 5, -1152, 0.3);
  inre.trygg = [2, 0, SVAMPARNA[1][1] + 0.8];
  kor(v, 3, stilla);
  expect(v.hundar[K].z).toBeGreaterThan(SVAMPARNA[1][1]);
  expect(v.hundar[L].z).toBeLessThan(-1160);
  expect(S.svampar.filter((q) => q.i === K && q.steg > S.on).every((q) => q.upp === 1)).toBe(true);
  // De är aldrig så långt ifrån varandra att den som är kvar inte kan röra sig.
  expect(Math.hypot(v.hundar[K].x - v.hundar[L].x, v.hundar[K].z - v.hundar[L].z)).toBeLessThan(INST.isarMax - 0.5);
});

test('jättesvampen skjuter iväg dem först när båda är på', async () => {
  const { v, S, L, K } = await framme(), J = S.d.jatten;
  S.natt[0] = S.natt[1] = S.sist - 1;
  stall(v, K, 2, SVAMPARNA[1][1] + 1);
  kor(v, 0.1, stilla);
  S.natt[0] = S.natt[1] = S.sist - 1;
  kor(v, 0.6, stilla);
  stall(v, L, J.x - 1, J.z, J.topp);
  kor(v, 4, stilla);
  expect(S.lage).toBe('hoppar');
  expect(v.hundar[L].y).toBeCloseTo(J.topp, 1);
  stall(v, K, J.x + 1, J.z, J.topp);
  expect(kor(v, 5, stilla, () => S.lage === 'klar')).toBeLessThan(2.6);
  kor(v, 0.5, stilla);
  for (const h of v.hundar) {
    expect(h.z).toBeLessThan(SVAMPARNA[2][0]);
    expect(h.paMarken).toBe(true);
  }
});
