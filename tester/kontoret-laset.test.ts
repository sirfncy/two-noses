import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { AVSATS, KOLVAR, KUGGAR, LAS, LINOR } from '../src/regler/kontor/laset';
import { SISTA } from '../src/regler/kontor/trappan';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Den sista dörrens lås: den lilla är inne i urverket och den stora drar i linorna utanför. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, T = INST.kontor.las, pussel = kontoret.egna!.pussel, SKAL = kontoret.skalar.findIndex((q) => q.z < pussel.find((p) => p.id === 'parmarna')!.z + 40 && q.z > pussel.find((p) => p.id === 'laset')!.z), HUND = [0, 1] as const;
const fore = (id: string) => vidSkal(SKAL, pussel.slice(0, pussel.findIndex((q) => q.id === id)).map((q) => q.id));
const KLICK: Styrning = { ...STILLA, formaga: 1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true }, VANSTER: Styrning = { ...STILLA, x: -1 }, HOGER: Styrning = { ...STILLA, x: 1 }, HOPP: Styrning = { ...HOGER, hopp: 1 };
type S = Styrning | (() => Styrning);
/** Den lilla är hund 0 och den stora hund 1. */
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
/** Den stora ställer sig vid en lina. */
const vidLinan = (v: Varld, n: number) => stall(v, 1, LINOR.x[n], LINOR.stor, SISTA.bok.topp);
/** Låset med den lilla redan inne i gången, och den stora uppe på boken. */
async function inne() {
  const v = await skapa(fore('laset')), q = laget(v).las;
  v.auto[0] = v.auto[1] = false;
  vidLinan(v, 0);
  stall(v, 0, LAS.hal, SISTA.handtag.z, SISTA.handtag.y);
  kor(v, 0.1);
  v.steg([{ ...STILLA, hopp: 1 }, STILLA]);
  kor(v, 1, STILLA, STILLA, () => q.del === 1);
  return { v, q };
}
/** Samma sak, men han står på ett av kugghjulen. */
async function kuggen(hjul: number, hack = 0) {
  const { v, q } = await inne();
  Object.assign(q, { del: 2, hjul, rum: 3, hack });
  v.hundar[0].x = KUGGAR[hjul], v.hundar[0].y = LAS.hjul;
  return { v, q };
}
/** Hon tar tag i linan när knoppen är nere. */
const tag = (v: Varld, k: number) => { const q = laget(v).las; let n = 0; return (): Styrning => (q.hallen === k ? HALL : q.nar(k) && n++ % 20 === 0 ? { ...HALL, formaga: 1 } : HALL); };

test('han skuttar in genom nyckelhålet från handtaget, och bara den lilla får plats', async () => {
  const { v, q } = await inne();
  expect({ del: q.del, x: +v.hundar[0].x.toFixed(1), y: v.hundar[0].y }).toEqual({ del: 1, x: +LAS.hal.toFixed(1), y: LAS.golv });
  const w = await skapa(fore('laset'));
  stall(w, 1, LAS.hal, SISTA.handtag.z, SISTA.handtag.y), kor(w, 0.1), w.steg([STILLA, { ...STILLA, hopp: 1 }]), kor(w, 1);
  expect(laget(w).las.del).toBe(0);
});
test('kolven går upp när hon drar, och fjädern vinner efter en stund', async () => {
  const { v, q } = await inne();
  // Utan henne kommer han ingen vart.
  kor(v, 1, VANSTER);
  expect({ rum: q.rum, stopp: v.hundar[0].x > KOLVAR[0] + 0.5 }).toEqual({ rum: 0, stopp: true });
  kor(v, 0.4, STILLA, HALL);
  expect({ hallen: q.hallen, uppe: q.lyft[0] >= T.oppen }).toEqual({ hallen: 0, uppe: true });
  // Hon orkar bara ett ögonblick. Sedan far kolven ner även om knappen är nere.
  const tid = kor(v, 4, STILLA, HALL, () => q.lyft[0] < 0.1);
  expect(tid > T.haller[0] - 0.6 && tid < T.haller[0] + 0.6).toBe(true);
  // Springer han medan hon håller är han förbi.
  kor(v, 0.7), kor(v, 1.2, VANSTER, HALL, () => q.rum > 0);
  expect(q.rum).toBe(1);
});
test('de två sista kolvarna sitter fast i en haka tills han skäller, och bara han når den', async () => {
  const { v, q } = await inne();
  q.rum = 1, v.hundar[0].x = KOLVAR[1] + 0.8, vidLinan(v, 1), kor(v, 0.2);
  kor(v, 0.6, STILLA, HALL);
  expect({ last: q.last[1], uppe: q.lyft[1] > 0.2 }).toEqual({ last: true, uppe: false });
  v.steg([STILLA, KLICK]), kor(v, 0.5);
  expect(q.last[1]).toBe(true);
  v.steg([KLICK, STILLA]), kor(v, 0.5, STILLA, HALL);
  expect({ last: q.last[1], uppe: q.lyft[1] >= T.oppen }).toEqual({ last: false, uppe: true });
  // Den sista haken snäpper tillbaka om ingen drar.
  q.rum = 2, v.hundar[0].x = KOLVAR[2] + 0.8, kor(v, 0.5), v.steg([KLICK, STILLA]);
  expect(q.last[2]).toBe(false);
  kor(v, T.hake + 0.3);
  expect(q.last[2]).toBe(true);
});
test('kläms han sitter han fast ett ögonblick och far tillbaka till kammaren han kom ifrån, aldrig längre', async () => {
  const { v, q } = await inne();
  kor(v, 0.4, STILLA, HALL), kor(v, 0.13, VANSTER, HALL), v.hundar[0].x = KOLVAR[0] + 0.1;
  kor(v, 1, STILLA, STILLA, () => q.klamd > 0);
  expect({ under: q.under, klamd: q.klamd > 0 }).toEqual({ under: 0, klamd: true });
  const tid = kor(v, 4, STILLA, STILLA, () => q.klamd <= 0 && !laget(v).bagar.pa[0]);
  expect({ snabbt: tid < T.klamd + 0.6, rum: q.rum, del: q.del, x: v.hundar[0].x > KOLVAR[0] + 0.5 }).toEqual({ snabbt: true, rum: 0, del: 1, x: true });
  // Drar hon igen medan han sitter fast är han fri på en gång, och kommer fram åt vilket håll han vill.
  kor(v, 0.6), kor(v, 0.4, STILLA, HALL), v.hundar[0].x = KOLVAR[0] + 0.1;
  kor(v, 1, STILLA, STILLA, () => q.klamd > 0);
  expect(kor(v, 2, VANSTER, HALL, () => q.rum > 0)).toBeLessThan(0.9);
});
test('uppför kuggstången klättrar han, och där uppe får hans steg kolvarna att pumpa i otakt', async () => {
  const { v, q } = await inne(), h = v.hundar[0];
  q.rum = 3, h.x = LAS.x0 + 0.6;
  let klattrar = 0, brant = 0;
  kor(v, 3, () => { klattrar = Math.max(klattrar, h.klattrar ?? 0), brant += +(q.klattrar && (h.klattrar ?? 0) < 0.99 && h.y > LAS.golv + 0.5); return VANSTER; }, STILLA, () => q.del === 2);
  expect({ del: q.del, klattrar, brant }).toEqual({ del: 2, klattrar: 1, brant: 0 });
  // Står han still står maskineriet still, och hon når ingen knopp.
  kor(v, 1.2);
  expect({ drift: q.drift, nar: [0, 1, 2].filter((k) => q.nar(k)) }).toEqual({ drift: 0, nar: [] });
  const nere = [0, 0, 0];
  kor(v, 4, () => { [0, 1, 2].forEach((k) => (nere[k] += +q.nar(k))); return HOGER; });
  // Alla tre kommer ner, men aldrig alla på en gång.
  expect(nere.every((n) => n > 20)).toBe(true);
  expect([0, 1, 2].filter((k) => q.nar(k)).length).toBeLessThan(3);
});
test('knoppen går bara att ta just när den är nere, och då kan han skutta till nästa kugghjul', async () => {
  const { v, q } = await kuggen(0);
  vidLinan(v, 2);
  // Hon håller knappen nere hela tiden: det räcker inte.
  kor(v, 4, HOGER, HALL);
  expect(q.hallen).toBe(-1);
  kor(v, 6, HOGER, tag(v, 2), () => q.hallen === 2 && q.lyft[2] > T.oppen);
  expect(q.hallen).toBe(2);
  v.steg([HOPP, HALL]), kor(v, 0.8, HOGER, HALL);
  expect({ hjul: q.hjul, x: Math.abs(v.hundar[0].x - KUGGAR[1]) < 0.1 }).toEqual({ hjul: 1, x: true });
  // Hoppar han när kolven är nere stöter han i den och står kvar på sitt eget hjul.
  kor(v, 2), v.steg([HOPP, STILLA]), kor(v, 1);
  expect({ hjul: q.hjul, x: Math.abs(v.hundar[0].x - KUGGAR[1]) < 0.1, del: q.del }).toEqual({ hjul: 1, x: true, del: 2 });
});
test('regeln rör sig bara när skallet och rycket kommer inom en tredjedels sekund, och rekylen kostar ett kugghjul', async () => {
  const skall = async (mellan: number, forst: 0 | 1) => {
    const { v, q } = await kuggen(2);
    Object.assign(q, { del: 3, hjul: 3 }), v.hundar[0].x = AVSATS, vidLinan(v, 3), kor(v, 0.3);
    v.steg(forst ? [STILLA, KLICK] : [KLICK, STILLA]), kor(v, mellan), v.steg(forst ? [KLICK, STILLA] : [STILLA, KLICK]);
    return { v, q };
  };
  for (const forst of HUND) {
    expect((await skall(0.6, forst)).q.hack).toBe(0);
    const { v, q } = await skall(0.2, forst);
    expect(q.hack).toBe(1);
    kor(v, 1);
    expect({ del: q.del, hjul: q.hjul, x: Math.abs(v.hundar[0].x - KUGGAR[2]) < 0.1 }).toEqual({ del: 2, hjul: 2, x: true });
  }
});
test('ensam kommer ingen genom låset, hur länge den än försöker', async () => {
  for (const i of HUND) {
    const { v, q } = await inne(), k = new Kompis(), alltid = (): Styrning => { const s = k.las(v, i); return { ...s, formaga: Math.random() < 0.02 ? 1 : s.formaga, hallerFormaga: i ? v.stegNr % 200 < 120 : s.hallerFormaga }; };
    kor(v, 30, i ? STILLA : alltid, i ? alltid : STILLA);
    expect({ i, rum: q.rum, del: q.del, klar: v.klar }).toEqual({ i, rum: 0, del: 1, klar: false });
  }
});
test('handtaget sitter fast tills låset har gått upp', async () => {
  const v = await skapa(fore('laset')), { final, las } = laget(v), { x, y, z } = SISTA.handtag;
  for (let n = 0; n < 4; n++) { stall(v, 0, x - 1, z, y + 1.7), stall(v, 1, x + 1, z, y + 1.7), kor(v, 0.6); }
  expect({ tag: final.tag, klar: las.klart, slut: final.oppen }).toEqual({ tag: 0, klar: false, slut: false });
});
test('datorns hund klarar båda rollerna, och hela finalen tar mellan en halv och en minut', async () => {
  for (const fall of [null, 0, 1] as const) {
    const v = await skapa(fore('laset')), k = HUND.map((i) => new Kompis(fall === null || fall === i)), q = laget(v).las;
    const oppen = () => laget(v).final.oppen;
    let tid = 0;
    for (; tid < 60 && !oppen(); tid += DT) { if (fall !== null) (v as unknown as { ensam: number }).ensam = fall; v.steg([k[0].las(v, 0), k[1].las(v, 1)]); }
    expect({ fall, klar: oppen(), las: q.klart, lagom: tid > 18 && tid < 45 }).toEqual({ fall, klar: true, las: true, lagom: true });
  }
});
test('ramlar någon ner från boken hämtar en bubbla den, så att vännen inte väntar medan den klättrar', async () => {
  // Hon ramlar medan han är inne i låset.
  const { v } = await inne();
  stall(v, 1, -4.4, -936, 0);
  const hon = kor(v, 9, STILLA, STILLA, () => v.hundar[1].y > SISTA.bok.topp - 0.1 && v.hundar[1].y < SISTA.bok.topp + 0.1 && !v.hundar[1].bubbla);
  expect({ snart: hon < 6.5, inne: laget(v).las.inne }).toEqual({ snart: true, inne: true });
  // Han ramlar medan hon står där uppe.
  const w = await skapa(fore('laset'));
  w.auto[0] = w.auto[1] = false;
  vidLinan(w, 0), stall(w, 0, -1.6, SISTA.bok.z, SISTA.bok.topp), kor(w, 0.3);
  stall(w, 0, -4.4, -936, 0);
  const han = kor(w, 9, STILLA, STILLA, () => Math.abs(w.hundar[0].y - SISTA.bok.topp) < 0.1 && !w.hundar[0].bubbla);
  expect(han).toBeLessThan(6.5);
  // Den som aldrig har varit uppe klättrar som vanligt.
  const u = await skapa(fore('laset'));
  vidLinan(u, 0), stall(u, 0, -4.4, -936, 0), kor(u, 5);
  expect(u.hundar[0].y).toBeLessThan(1);
});
test('datorns Echo väntar på kugghjulet utan att be om en bubbla när Kåda har stannat', async () => {
  const { v } = await inne(), q = laget(v).las, k = HUND.map((i) => new Kompis(i === 1)), ensam = v as unknown as { ensam: number };
  ensam.ensam = 1;
  for (let t = 0; t < 60 && q.del < 2; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(q.del).toBe(2);
  let bad = 0;
  for (let t = 0; t < 12; t += DT) { const s = k[0].las(v, 0); if (s.hamtas) bad++; v.steg([s, STILLA]); }
  expect({ bad, inne: q.inne }).toEqual({ bad: 0, inne: true });
});
