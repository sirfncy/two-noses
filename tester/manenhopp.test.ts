import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Hoppbanan } from '../src/regler/hoppbanan';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { HOPP, manen, RAVINEN } from '../src/varldar/manen';
import { mot, spelare, stall } from './spela';

/** Hoppbanan: Echo hoppar på stenarna, Kåda åker bredvid i vagnen och håller fast dem som snurrar och driver bort. */
const { skapa, vidSkal } = spelare(manen), I = INST.rymd.hopp, hopp = (v: Varld) => (v.egna as Rymd).hopp, SNURRAR = HOPP.findIndex((s) => s.snurrar), DRIVER = HOPP.findLastIndex((s, k) => !!s.driver && k < HOPP.length - 1), GLIDER = HOPP.findIndex((s) => s.glid);
type Bot = (s: Styrning, q: Hoppbanan, v: Varld, n: number) => Styrning;
const rakt: Bot = (s) => s, still: Bot = () => STILLA;
interface Prov { echo?: Bot; kada?: Bot; spelar?: 0 | 1; sek?: number; losta?: string[]; till?: (q: Hoppbanan, v: Varld) => boolean; varje?: (v: Varld, nya: string[], tid: number) => boolean | void }
/** Spelar från skålen före tills båda är över. `echo` och `kada` ändrar på det som en van spelare hade gjort, och `spelar` är den som inte är datorns. */
const kor = async (o: Prov = {}) => {
  const v = await skapa(vidSkal(2, o.losta ?? lostaFore(manen, 2))), q = hopp(v), k = [new Kompis(o.spelar !== 1), new Kompis(o.spelar !== 0)], hande: { typ: string; nr?: number; tid: number }[] = [];
  if (o.spelar !== undefined) v.auto[o.spelar] = false;
  let tid = 0;
  const framme = () => o.till?.(q, v) ?? (v.moment()?.id !== 'hoppbanan');
  for (let n = 0; n < (o.sek ?? 60) / INST.steg && !framme(); n++) {
    const s = ([0, 1] as const).map((i) => ((i ? o.kada : o.echo) ?? rakt)(k[i].las(v, i), q, v, n));
    v.steg([s[0], s[1]]);
    tid += INST.steg;
    const nya = v.handelser.splice(0);
    for (const h of nya) hande.push({ typ: h.typ, nr: h.nr, tid });
    if (o.varje?.(v, nya.map((h) => h.typ), tid)) break;
  }
  return { v, q, tid, klar: framme(), hande, antal: (typ: string) => hande.filter((h) => h.typ === typ).length };
};
/** Echo hoppar så snart nästa sten har kommit upp, utan att vänta in den, och håller spaken rakt mot den. */
const ivrig: Bot = (s, q, v) => {
  const h = v.hundar[0], nasta = Math.min(q.natt + 1, HOPP.length), sten = q.stenar[nasta], mal = nasta < HOPP.length ? [sten.x, sten.z] : [0, RAVINEN.bak - 1.4];
  if (h.ombord || q.natt >= HOPP.length) return s;
  if (q.pa[0] < 0 && h.paMarken) return h.z > RAVINEN.fram + 1.3 ? mot(v, 0, HOPP[0].x, RAVINEN.fram + 1.1) : { ...STILLA, hopp: 1, z: -1 };
  if (!h.paMarken) return mot(v, 0, mal[0], mal[1]);
  return nasta === HOPP.length || (sten.upp > 0.95 && Math.hypot(sten.x - h.x, sten.z - h.z) < 6.4 && (!q.behover(nasta) || q.haller === nasta)) ? { ...mot(v, 0, mal[0], mal[1]), hopp: 1 } : STILLA;
};
/** Kåda reagerar en halv sekund för sent. Han orkar bara hålla i tre sekunder åt gången, släpper och trycker igen. */
const seg = (): Bot => {
  let sett = 0;
  return (s, q, v) => {
    const h = v.hundar[1];
    if (q.kada.del === 'ute' && !q.vagn.station) return Math.hypot(h.x - q.vagn.x, h.z - q.vagn.z) < 1.7 ? { ...STILLA, formaga: 1 } : mot(v, 1, q.vagn.x - 1.5, q.vagn.z);
    if (q.kada.del !== 'sitter') return s;
    const kan = q.gar(q.natt + 1) || q.gar(q.natt) || q.haller >= 0;
    sett = kan ? sett + INST.steg : 0;
    if (sett < 0.5) return STILLA;
    const haller = sett % 3.4 < 3;
    return { ...STILLA, formaga: haller && q.haller < 0 ? 1 : 0, hallerFormaga: haller };
  };
};

test('två som kan det tar sig över på en halv minut, och stenarna tänds i tur och ordning', async () => {
  const r = await kor();
  expect({ klar: r.klar, toner: r.hande.filter((h) => h.typ === 'rymd:hoppton').map((h) => h.nr), faller: r.antal('rymd:singlar'), kastas: r.antal('rymd:stenkastar'), rull: r.antal('rymd:vagnrull') }).toEqual({ klar: true, toner: [0, 1, 2, 3, 4, 5, 6, 7, 8], faller: 0, kastas: 0, rull: 9 });
  expect(r.tid).toBeGreaterThan(22);
  expect(r.tid).toBeLessThan(38);
  for (const h of r.v.hundar) expect(h.z).toBeLessThan(RAVINEN.bak);
});
test('ingen av dem väntar länge: det händer något för båda minst var tionde sekund', async () => {
  const sist = [0, 0];
  let langst = [0, 0];
  await kor({ varje: (v, nya, tid) => {
    const q = hopp(v), gor = [nya.includes('rymd:hopplandar') || v.hundar[0].z > RAVINEN.fram, nya.some((t) => ['rymd:stenfangad', 'rymd:vagnrull', 'rymd:ivagnen'].includes(t)) || q.haller >= 0 || q.kada.del !== 'sitter'];
    gor.forEach((g, i) => { if (g) sist[i] = tid; langst[i] = Math.max(langst[i], tid - sist[i]); });
  } });
  expect(langst[0]).toBeLessThan(6);
  expect(langst[1]).toBeLessThan(6);
});
test('Kåda har något att hålla i redan vid den andra stenen, och sitter aldrig länge utan att göra något', async () => {
  let sist = 0, langst = 0, forst = -1;
  await kor({ varje: (v, nya, tid) => {
    const q = hopp(v);
    if (q.kada.del !== 'sitter' || q.haller >= 0 || nya.includes('rymd:stenfangad')) sist = tid;
    if (q.haller >= 0 && forst < 0) forst = q.haller;
    if (!q.klar && q.natt < HOPP.length) langst = Math.max(langst, tid - sist);
  } });
  expect(forst).toBe(1);
  expect(langst).toBeLessThan(8);
});
describe('datorns hund klarar båda platserna med en spelare som inte är så van', () => {
  test.each([['en ivrig Echo', 0, () => ivrig, () => rakt], ['en seg Kåda', 1, () => rakt, seg]] as const)('%s', async (_namn, spelar, echo, kada) => {
    const r = await kor({ spelar, echo: echo(), kada: kada(), sek: 120 });
    expect(r.klar).toBe(true);
    expect(r.tid).toBeLessThan(80);
  });
});
describe('ingen kommer förbi ensam', () => {
  test('står Kåda still rullar vagnen aldrig, och bara den första stenen tänds', async () => {
    const r = await kor({ kada: still, sek: 40 });
    expect([r.klar, r.q.natt, r.q.vagn.station]).toEqual([false, 0, 0]);
  });
  test('står Echo still händer ingenting', async () => {
    const r = await kor({ echo: still, sek: 25 });
    expect([r.klar, r.q.natt, r.q.vagn.station]).toEqual([false, -1, 0]);
  });
  test('håller Kåda aldrig i stenarna tar det stopp redan vid den andra, som driver bort', async () => {
    const r = await kor({ kada: (s, q) => (q.kada.del === 'sitter' ? STILLA : s), spelar: 0, echo: ivrig, sek: 45 });
    expect([r.klar, r.q.natt]).toEqual([false, HOPP.findIndex((s) => s.driver || s.snurrar) - 1]);
  });
  test('den som håller hoppknappen inne hoppar inte förbi en sten, för nästa sover fortfarande', async () => {
    const r = await kor({ spelar: 0, echo: (s, q, v, n) => ({ ...ivrig(s, q, v, n), hallerHopp: true, z: -1 }), sek: 30, varje: (v, nya) => { if (nya.includes('rymd:hoppton')) expect(hopp(v).natt).toBeLessThanOrEqual(hopp(v).vagn.station + 1); } });
    const toner = r.hande.filter((h) => h.typ === 'rymd:hoppton').map((h) => h.nr);
    expect(toner).toEqual(toner.map((_, i) => i));
  });
});
describe('ett misstag kostar bara en sten', () => {
  /** Spelar fram till stenen `sten` och knuffar ut Echo i luften bredvid den. */
  const ramlar = async (sten: number, varje?: Prov['varje']) => {
    const r = await kor({ till: (q, v) => q.natt === sten && q.pa[0] === sten && v.hundar[0].paMarken }), { v, q } = r, k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, q.stenar[sten].x - 3.4, q.stenar[sten].z, 0.6);
    v.hundar[0].paMarken = false;
    let tid = 0;
    for (; tid < 8 && !(q.pa[0] >= 0 && v.hundar[0].paMarken && tid > 0.5); tid += INST.steg) v.steg([STILLA, k[1].las(v, 1)]), varje?.(v, v.handelser.splice(0).map((h) => h.typ), tid);
    return { v, q, tid, k };
  };
  test.each([0, 1, SNURRAR, DRIVER, HOPP.length - 1])('från sten %i bärs Echo tillbaka till samma sten, även om den rör sig', async (sten) => {
    const { q, tid } = await ramlar(sten);
    expect([q.pa[0], q.natt]).toEqual([sten, sten]);
    expect(tid).toBeLessThan(4.5);
  });
  test('efter tre missar på samma sten rör den sig långsammare', async () => {
    const { v, q, k } = await ramlar(GLIDER), nasta = q.stenar[GLIDER + 1];
    const fall = () => { stall(v, 0, q.stenar[GLIDER].x - 3.4, q.stenar[GLIDER].z, 0.6); v.hundar[0].paMarken = false; for (let n = 0; n < 60 * 5 && !(n > 30 && q.pa[0] === GLIDER); n++) v.steg([STILLA, k[1].las(v, 1)]); };
    fall();
    fall();
    expect(nasta.missar).toBe(3);
    for (let n = 0; n < 60 * 4; n++) v.steg([STILLA, k[1].las(v, 1)]);
    expect(q.stenar[GLIDER].takt).toBeCloseTo(I.snall, 1);
  });
  test('släpper Kåda den som snurrar kastar den av Echo, bort från rälsen, och han är snart tillbaka', async () => {
    const r = await kor({ till: (q) => q.pa[0] === SNURRAR && q.natt === SNURRAR }), { v, q } = r;
    let kastad = 0, vid = 0, tillbaka = 0;
    for (let n = 0; n < 60 * 7; n++) {
      v.steg([STILLA, STILLA]);
      if (v.handelser.splice(0).some((h) => h.typ === 'rymd:stenkastar') && !kastad) kastad = n;
      if (kastad && n === kastad + 20) vid = v.hundar[0].x;
      if (kastad && !tillbaka && n > kastad + 30 && q.pa[0] === SNURRAR) tillbaka = n;
    }
    expect(kastad).toBeGreaterThan(0);
    expect(vid).toBeLessThan(q.stenar[SNURRAR].x);
    expect((tillbaka - kastad) * INST.steg).toBeGreaterThan(0);
    expect((tillbaka - kastad) * INST.steg).toBeLessThan(4.5);
  });
});
test('Kåda är för tung: den första stenen sjunker med honom och bär honom hem till land', async () => {
  const { v, q } = await kor({ sek: 0 }), [kant] = q.d.kant;
  stall(v, 1, HOPP[0].x, HOPP[0].z, 0.5);
  v.hundar[1].paMarken = false;
  let lagst = 9, tid = 0;
  for (; tid < 6 && !(tid > 1 && v.hundar[1].paMarken && v.hundar[1].z > kant); tid += INST.steg) v.steg([STILLA, STILLA]), (lagst = Math.min(lagst, v.hundar[1].y));
  expect([v.hundar[1].z > kant, tid < 4]).toEqual([true, true]);
  expect(lagst).toBeLessThan(-0.4);
  expect(lagst).toBeGreaterThan(-1.6);
});
test('Kåda når benen över rälsen genom att hoppa i vagnen, och Echo de som ligger vid sidan om', async () => {
  const v = await skapa(vidSkal(2, lostaFore(manen, 2))), k = [new Kompis(true, true), new Kompis(true, true)], q = hopp(v);
  for (let n = 0; n < 90 / INST.steg && v.moment()?.id === 'hoppbanan'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  const vid = (x: number) => manen.godis.map((g, n) => ({ ...g, n })).filter((g) => g.z < RAVINEN.fram && g.z > RAVINEN.bak && (x > 0 ? g.x > 3 : g.x < -5));
  expect(vid(1).length).toBeGreaterThanOrEqual(3);
  expect(vid(1).filter((g) => !v.godis.has(g.n))).toEqual([]);
  // De vid sidan om går att nå från stenen bredvid.
  for (const g of vid(-1)) {
    const s = q.stenar.slice(HOPP.length).find((n) => Math.hypot(n.s.x - g.x, n.s.z - g.z) < 1)!, fran = HOPP[s.vid];
    expect(Math.hypot(s.s.x - fran.x, s.s.z - fran.z) - s.s.r * 0.5).toBeLessThan(6.4);
  }
  expect(vid(-1).length).toBe(2);
});
describe('när den är klar', () => {
  test('ligger stenarna stilla, vagnen står på andra sidan och den som hoppar tillbaka hämtas', async () => {
    const v = await skapa(vidSkal(2, [...lostaFore(manen, 2), 'hoppbanan'])), q = hopp(v), fore = q.stenar.map((s) => [s.x, s.y, s.z]);
    stall(v, 0, 0, RAVINEN.bak - 4);
    stall(v, 1, 2, RAVINEN.bak - 4);
    for (let n = 0; n < 120; n++) v.steg([STILLA, STILLA]);
    expect(q.klar).toBe(true);
    q.stenar.forEach((s, k) => [s.x, s.y, s.z].forEach((x, i) => expect(x).toBeCloseTo(fore[k][i], 2)));
    expect(q.vagn.z).toBeLessThan(RAVINEN.bak);
    // Kåda på fel sida får en bubbla till vännen.
    stall(v, 1, 2, RAVINEN.fram + 5);
    let tid = 0;
    for (; tid < 12 && !(v.hundar[1].z < RAVINEN.bak && !v.hundar[1].bubbla); tid += INST.steg) v.steg([STILLA, STILLA]);
    expect(tid).toBeLessThan(10);
  });
  test('står båda på den nära sidan kommer de ändå vidare', async () => {
    const r = await kor({ losta: [...lostaFore(manen, 2), 'hoppbanan'], sek: 60, till: (_q, v) => v.hundar.every((h) => h.z < RAVINEN.bak && !h.bubbla) });
    expect(r.klar).toBe(true);
    expect(r.tid).toBeLessThan(45);
  });
});
test('vagnen, bufferten och lyktan på land går att stöta emot, och rälsen går att kliva över', async () => {
  const v = await skapa(vidSkal(2, lostaFore(manen, 2))), q = hopp(v), gar = (i: 0 | 1, fran: [number, number], till: [number, number], sek = 3) => { v.auto[0] = v.auto[1] = false; stall(v, i ? 0 : 1, -9, RAVINEN.fram + 12); stall(v, i, ...fran); for (let n = 0; n < sek / INST.steg; n++) v.steg([i ? STILLA : mot(v, 0, ...till), i ? mot(v, 1, ...till) : STILLA]); return v.hundar[i]; };
  for (const i of [0, 1] as const) {
    const { x, z } = q.vagn, r = v.typer[i].kropp.radie;
    expect(Math.hypot(gar(i, [x - 4, z], [x, z]).x - x, v.hundar[i].z - z)).toBeGreaterThan(I.vagn.r + r - 0.12);
    const [z0] = q.andar, bx = q.ralsen(z0);
    expect(gar(i, [bx, z0 + 3], [bx, z0 + 0.1], 2).z).toBeGreaterThan(z0 + 0.26 + r - 0.12);
    // Tvärs över rälsen, mellan vagnen och kanten.
    expect(gar(i, [bx - 3, RAVINEN.fram + 1.6], [bx + 3, RAVINEN.fram + 1.6], 3).x).toBeGreaterThan(bx + 2);
  }
});
test('den som alltid börjar styra för sent i luften kommer över till slut, och ingen missar samma ställe hur många gånger som helst', async () => {
  for (const sent of [0.45, 0.55, 0.65]) {
    let luft = 0, flest = 0;
    const { q, klar } = await kor({ sek: 300, varje: (v) => void (flest = Math.max(flest, hopp(v).forsok)), echo: (s, _q, v) => { luft = v.hundar[0].paMarken ? 0 : luft + 1; return luft && luft < sent / INST.steg ? { ...s, x: 0, z: 0 } : s; } });
    expect({ sent, klar, natt: q.natt, svart: flest > 2, flest: flest <= I.vidare ? 'ok' : flest }).toEqual({ sent, klar: true, natt: HOPP.length, svart: true, flest: 'ok' });
  }
});
test('hjälpen i luften växer först efter tre missar, och bara mot nästa sten', async () => {
  const v = await skapa(vidSkal(2, lostaFore(manen, 2))), q = hopp(v);
  expect([0, 1, 2, 3, 4].map((n) => ((q.forsok = n), q.mer(0)))).toEqual([0, 0, 0, I.mer, I.mer * 2]);
  q.natt = 0;
  expect([q.mer(0), q.mer(1)]).toEqual([0, I.mer * 2]);
});

/** Echo står kvar på den första stenen som sjunker och hoppar aldrig vidare. */
test('Kåda kan hålla upp en sten som sjunker: den stiger igen, och när han släpper för att ta nästa sjunker den på nytt', async () => {
  const SJUNKER = HOPP.findIndex((s) => s.sjunker), langst = async (kada: Bot) => {
    let djup = 0, efter = 0;
    const stannar: Bot = (s, q) => (q.pa[0] === SJUNKER ? STILLA : s), { q, antal } = await kor({ sek: 26, echo: stannar, kada, varje: (v) => void ((djup = Math.max(djup, hopp(v).stenar[SJUNKER].ner)), (efter += +(hopp(v).pa[0] === SJUNKER) * INST.steg)) });
    return { djup, efter, faller: antal('rymd:singlar'), q };
  };
  // Datorns Kåda tar alltid nästa, som måste hållas. Då sjunker stenen till botten och Echo faller.
  const utan = await langst(rakt);
  expect(utan.faller).toBeGreaterThan(0);
  expect(utan.djup).toBeGreaterThan(I.lagst * 0.95);
  // En Kåda som håller kvar den som Echo står på räddar honom, hur länge han än dröjer.
  const med = await langst((s, q) => (q.kada.del === 'sitter' && q.natt === SJUNKER ? { ...STILLA, formaga: q.haller < 0 && q.gar(SJUNKER) && q.stenar[SJUNKER].ner > 0.3 ? 1 : 0, hallerFormaga: true } : s));
  expect(med.q.haller).toBe(SJUNKER);
  expect(med.faller).toBe(0);
  expect(med.djup).toBeLessThan(0.5);
  expect(med.efter).toBeGreaterThan(8);
  expect(med.q.stenar[SJUNKER].ner).toBe(0);
});
test('en sten som sjunker går bara att hålla i när Echo står på den, och han måste inte', async () => {
  const SJUNKER = HOPP.findIndex((s) => s.sjunker && !s.snurrar), v = await skapa(vidSkal(2, lostaFore(manen, 2))), q = hopp(v);
  Object.assign(q.stenar[SJUNKER], { upp: 1 });
  Object.assign(q.vagn, { x: q.stenar[SJUNKER].x + 3, z: q.stenar[SJUNKER].z });
  q.natt = SJUNKER - 1;
  expect({ behover: q.behover(SJUNKER), gar: q.gar(SJUNKER) }).toEqual({ behover: false, gar: false });
  (q.natt = SJUNKER), (q.pa[0] = SJUNKER);
  expect(q.gar(SJUNKER)).toBe(true);
});
