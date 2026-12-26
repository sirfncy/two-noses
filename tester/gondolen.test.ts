import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { GONDOLMATT, iGondolen } from '../src/regler/gondolen';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, G = INST.fjall.gondol, D = FJALL.gondol;
const g = (v: Varld) => (v.egna as Fjallet).gondolen;
const FORE = [...lostaFore(bana, 2), 'snokanonen', 'bage1', 'over-bage1', 'bage2', 'hogstjarnan', 'over-bage2', 'bjornen', 'bjornungen'];
const typer = (v: Varld) => v.handelser.splice(0).filter((h) => h.typ.startsWith('fjall:')).map((h) => h.typ.slice(6));
const HALL: Styrning = { ...STILLA, formaga: 1, hallerFormaga: true };
/** Båda framför gondolen, och en funktion som spelar en stund. */
const borja = async (ombord = true) => {
  const v = await skapa(vidSkal(2, FORE)), liten = v.med('skall'), stor = v.med('klibb'), hande: string[] = [];
  stall(v, liten, 4, -356.6, HOJD.I2), stall(v, stor, 1.2, -356.6, HOJD.I2);
  const kor = (sek: number, styr: (n: number) => [liten: Styrning, stor: Styrning], till: () => boolean = () => false) => {
    let t = 0;
    for (let n = 0; t < sek && !till(); t += S, n++) { const [a, o] = styr(n); v.steg(liten === 0 ? [a, o] : [o, a]); hande.push(...typer(v)); }
    return t;
  };
  if (ombord) kor(6, () => [HALL, HALL].map((s, i) => (v.hundar[i ? stor : liten].ombord ? STILLA : { ...s, z: -1 })) as [Styrning, Styrning], () => g(v).lage === 'drar');
  return { v, liten, stor, kor, hande, L: v.hundar[liten], K: v.hundar[stor] };
};

test('ett tryck framför gondolen räcker: den stora hamnar på golvet och den lilla på taket', async () => {
  const { v, L, K, hande } = await borja();
  expect(g(v).lage).toBe('drar');
  expect(hande.filter((h) => h === 'ombord').length).toBe(2);
  const golv = g(v).pose.p[1];
  expect(K.y).toBeCloseTo(golv, 1);
  expect(L.y).toBeCloseTo(golv + GONDOLMATT.tak, 1);
  expect(Math.hypot(K.x - g(v).pose.p[0], K.z - g(v).pose.p[2])).toBeLessThan(GONDOLMATT.r - 0.4);
});
test.each([['två som kan', [true, true]], ['datorn är den första', [false, true]], ['datorn är den andra', [true, false]]] as [string, [boolean, boolean]][])('linbanan går hela vägen, brister i sista stund och blir en kälke till skålen (%s)', async (_, led) => {
  const { v, hande, kor, L, K } = await borja(), k = [new Kompis(led[0]), new Kompis(led[1])];
  const tid = kor(60, () => { const s = [k[0].las(v, 0), k[1].las(v, 1)]; return v.med('skall') === 0 ? [s[0], s[1]] : [s[1], s[0]]; }, () => g(v).lage === 'framme' && !L.ombord && !K.ombord && L.paMarken && K.paMarken);
  expect(tid).toBeGreaterThan(15);
  expect(tid).toBeLessThan(30);
  expect(hande.filter((h) => h === 'isen').length).toBe(D.klumpar.length);
  expect(hande.filter((h) => h === 'trad').length).toBe(D.tradar.length);
  expect(hande.filter((h) => ['hjulet', 'brister', 'dunsar', 'tippar'].includes(h))).toEqual(['brister', 'dunsar', 'tippar']);
  // De rullar ut vid skålen, på marken.
  for (const h of [L, K]) expect(Math.abs(h.y - HOJD.S)).toBeLessThan(0.15), expect(Math.hypot(h.x + 5.5, h.z + 383)).toBeLessThan(2.5);
  expect((v.egna as Fjallet).losta()).toContain('gondolen');
});
test('isen stoppar hjulet: gondolen rycker till och glider tillbaka en liten bit, aldrig mer', async () => {
  const { v, kor, hande } = await borja();
  let langst = 0, tillbaka = 0;
  kor(25, (n) => [STILLA, n % 20 ? { ...HALL, formaga: 0 } : HALL], () => { const q = g(v).gatt; langst = Math.max(langst, q); if (langst > 2) tillbaka = Math.max(tillbaka, langst - q); return false; });
  expect(hande.filter((h) => h === 'hjulet').length).toBeGreaterThan(3);
  expect(langst).toBeLessThanOrEqual(D.klumpar[0] - G.hjul + 0.01);
  expect(tillbaka).toBeLessThan(G.slinter + 0.05);
  expect(g(v).lage).toBe('drar');
});
test('ensam kommer ingen fram: den ena kan inte dra och den andra kan inte skälla', async () => {
  const { v, kor } = await borja();
  const start = g(v).gatt;
  kor(12, (n) => [{ ...STILLA, formaga: n % 30 ? 0 : 1, x: Math.sin(n / 40) }, STILLA]);
  expect(g(v).gatt).toBeLessThanOrEqual(start + 0.01);
  expect(g(v).lage).toBe('drar');
});
test('i byn hänger gondolen snett tills båda har gått åt samma håll, och blåser aldrig bort', async () => {
  for (const [vilka, rakt] of [[[], false], [['liten'], false], [['liten', 'stor'], true]] as [string[], boolean][]) {
    const { v, kor, hande } = await borja(), drar = (n: number): Styrning => (n % 20 ? { ...HALL, formaga: 0 } : HALL);
    const till = () => (g(v).klumpen() >= 0 && D.klumpar[g(v).klumpen()] - g(v).gatt < 2 ? { ...STILLA, formaga: 1 } : STILLA);
    kor(30, (n) => [n % 12 ? STILLA : till(), drar(n)], () => !!g(v).by && g(v).by!.tid > G.by.varsel + 0.9);
    const { by } = g(v), sida = -Math.sign(D.byar[by!.nr].sida);
    let snett = 0, steg = 0, lagst = 9;
    const fran = by!.fran, m = (q: string): Styrning => ({ ...(q === 'stor' ? HALL : STILLA), x: vilka.includes(q) ? sida : 0 });
    kor(1.2, () => [m('liten'), m('stor')]);
    const fore = g(v).gatt;
    kor(1.4, () => [m('liten'), m('stor')], () => { snett += +g(v).hanger(), steg++, (lagst = Math.min(lagst, g(v).gatt)); return false; });
    expect({ vilka, rakt: snett / steg < 0.2 }).toEqual({ vilka, rakt });
    // Hänger den snett går det inte framåt, men den glider aldrig långt.
    if (!rakt) expect(g(v).gatt).toBeLessThanOrEqual(fore + 0.01), expect(lagst).toBeGreaterThanOrEqual(fran - G.slinter - 0.01);
    // Byn går över av sig själv. Ingen väntar länge.
    const tid = kor(12, () => [STILLA, STILLA], () => !g(v).by);
    expect(tid).toBeLessThan(G.by.varsel + G.by.langst + G.by.efter);
    expect(hande).toContain('lugnar');
  }
});
test('den som har hoppat i väntar tryggt på vännen, och gondolen går inte utan båda', async () => {
  for (const forst of ['liten', 'stor'] as const) {
    const { v, liten, stor, kor } = await borja(false), i = forst === 'liten' ? liten : stor, o = i ? 0 : 1;
    kor(2, () => (forst === 'liten' ? [{ ...HALL, z: -1 }, STILLA] : [STILLA, { ...HALL, z: -1 }]), () => v.hundar[i].ombord === 'gondol');
    expect(v.hundar[i].ombord).toBe('gondol');
    kor(3, () => (forst === 'liten' ? [{ ...HALL, x: 1 }, STILLA] : [STILLA, { ...HALL, x: 1 }]));
    expect({ forst, lage: g(v).lage, kvar: v.hundar[i].ombord }).toEqual({ forst, lage: 'vantar', kvar: 'gondol' });
    const k = new Kompis(true);
    let t = 0;
    for (; t < 20 && g(v).lage === 'vantar'; t += S) { const s = k.las(v, o as 0 | 1); v.steg(o ? [STILLA, s] : [s, STILLA]); }
    expect({ forst, lage: g(v).lage }).toEqual({ forst, lage: 'rullar' });
  }
});
test('i backen till sist lutar sig båda inåt i svängen: då står gondolen rakt och åker fortare, men ner kommer den alltid', async () => {
  const tider: number[] = [], sned: number[] = [];
  for (const x of [[-1, -1], [0, 0], [1, 1]]) {
    const { v, kor, hande } = await borja(), q = g(v);
    q.borta.fill(true);
    Object.assign(q, { gatt: q.langd - 0.3, byar: D.byar.length });
    kor(6, () => [STILLA, HALL], () => q.lage === 'aker');
    expect(q.motvikt()).toBe(-1);
    let mest = 0;
    tider.push(kor(8, () => [{ ...STILLA, x: x[0] }, { ...STILLA, x: x[1] }], () => { mest = Math.max(mest, Math.abs(q.lut)); return q.lage !== 'aker'; }));
    sned.push(mest);
    kor(3, () => [STILLA, STILLA], () => q.lage === 'framme');
    expect({ x, lage: q.lage, trasiga: hande.includes('brister') }).toEqual({ x, lage: 'framme', trasiga: true });
  }
  expect(tider[0]).toBeLessThan(tider[1] - 0.15);
  expect(sned[0]).toBeLessThan(sned[1] * 0.4);
  expect(sned[1]).toBeGreaterThan(0.15);
  expect(Math.max(...tider)).toBeLessThan(4);
});
test('hundarna står alltid innanför kanten, hur de än drar i spaken', async () => {
  const { v, kor, liten, stor } = await borja();
  let mest = 0, hopp = 0, forr = v.hundar.map((h) => [h.x, h.y, h.z]);
  kor(14, (n) => [{ ...STILLA, x: Math.sign(Math.sin(n / 23)), z: 1, hopp: n % 17 ? 0 : 1, formaga: n % 25 ? 0 : 1 }, { ...HALL, x: Math.sign(Math.sin(n / 31)), formaga: n % 20 ? 0 : 1 }], () => {
    const q = g(v), mitt = [iGondolen(q.pose, [0, GONDOLMATT.tak, 0]), iGondolen(q.pose, [0, 0, 0])];
    [liten, stor].forEach((i, n) => { const h = v.hundar[i], p = mitt[n]; if (h.ombord === 'gondol') mest = Math.max(mest, Math.hypot(h.x - p[0], h.z - p[2])), (hopp = Math.max(hopp, Math.hypot(h.x - forr[i][0], h.y - forr[i][1], h.z - forr[i][2]))); });
    forr = v.hundar.map((h) => [h.x, h.y, h.z]);
    return false;
  });
  expect(mest).toBeLessThan(GONDOLMATT.r - 0.35);
  expect(hopp).toBeLessThan(0.16);
});
test('från skålen efteråt ligger gondolen kvar i drivan, och gamla sparningar med de borttagna bågarna går att öppna', async () => {
  for (const losta of [lostaFore(bana, SKALNR.kronet), ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1', 'bage2', 'bage3', 'bage4', 'rutschen']]) {
    const v = await skapa(vidSkal(SKALNR.kronet, losta)), k = [new Kompis(true), new Kompis(true)];
    for (let n = 0; n < 30; n++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.abs(h.y - HOJD.S)).toBeLessThan(0.15));
    // Den som går rakt mot gondolen stannar utanför.
    const [x, , z] = D.kana.at(-1)!;
    stall(v, 0, x + 3, z - 1.4, HOJD.S);
    let narmast = 9;
    for (let n = 0; n < 90; n++) v.steg([mot(v, 0, x, z), STILLA]), (narmast = Math.min(narmast, Math.hypot(v.hundar[0].x - x, v.hundar[0].z - z)));
    expect(narmast).toBeGreaterThan(1.3);
    for (let t = 0; t < 150 && !v.klar; t += S) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ klar: v.klar, moment: v.moment()?.id }).toEqual({ klar: true, moment: undefined });
  }
}, 240000);
test('stolparna har kroppar där de står i bilden', async () => {
  for (const [x, z, topp] of [[-0.65, -357.9, HOJD.I2], [-12.9, -376, 19.2], [12.9, -376, 19.2]]) for (let n = 0; n < 6; n++) {
    const v = await skapa(vidSkal(SKALNR.kronet, lostaFore(bana, SKALNR.kronet))), a = (n / 6) * 2 * Math.PI, sx = x + Math.sin(a) * 1.7, sz = z + Math.cos(a) * 1.7, h = v.hundar[1];
    if ((sz < -358.3 && sz > -366) || Math.abs(sx) > 13.4) continue;
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, -3, -382.5, HOJD.S), stall(v, 1, sx, sz, z > -366 ? topp : HOJD.B - Math.max(0, -373.6 - sz) * 0.55 + 0.1);
    let narmast = 9;
    for (let q = 0; q < 60; q++) v.steg([STILLA, mot(v, 1, x, z)]), (narmast = Math.min(narmast, Math.hypot(h.x - x, h.z - z)));
    expect(narmast, `stolpen vid ${z} från håll ${n}`).toBeGreaterThan(0.5);
  }
});
