import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import regelkod from '../src/regler/jattetradet.ts?raw';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import ljudkod from '../src/spelskarm/skogsljud.ts?raw';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { KANT, kanten, KLYKAN } from '../src/varldar/jattetradet';
import { spelare, stall } from './spela';

/** Det sovande jätteträdet: den stora klättrar utanpå med lyktan, den lilla springer upp inne i stammen, och överst väcker de hela skogen. */
const { skapa, vidSkal } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, T = INST.skog.trad, D = SKOGEN.trad;
const kor = (v: Varld, sek: number, a: Partial<Styrning> = {}, b: Partial<Styrning> = {}) => { const ut: string[] = []; for (let n = 0; n < sek * 60; n++) { v.steg([{ ...STILLA, ...a }, { ...STILLA, ...b }]); ut.push(...v.handelser.splice(0).map((h) => h.typ)); } return ut; };
/** I gläntan framför trädet, när labyrinten är klar. */
const ny = async () => { const v = await skapa(vidSkal(4, [...lostaFore(bokskogen, 4), 'labyrinten'])); stall(v, LITEN, -1.4, -470.4); stall(v, STOR, 1.4, -470.4); return { v, trad: iSkogen(v).trad }; };
/** Två datorer spelar tills det stämmer. */
const tills = (v: Varld, ja: () => boolean, sek = 60, k = [new Kompis(true), new Kompis(true)], varje?: () => void) => { let n = 0; for (; n < sek * 60 && !ja(); n++) { v.steg([k[0].las(v, 0), k[1].las(v, 1)]); varje?.(); } return n / 60; };

test('två hundar väcker trädet tillsammans, våning för våning, utan en enda bubbla', async () => {
  const { v, trad } = await ny(), typer: string[] = [];
  let bubblor = 0;
  const upp = tills(v, () => trad.fas === 'vaknar', 60, undefined, () => { typer.push(...v.handelser.splice(0).map((h) => h.typ)); bubblor += v.hundar.filter((h) => h.bubbla).length; });
  expect({ fas: trad.fas, bubblor }).toEqual({ fas: 'vaknar', bubblor: 0 });
  expect(upp).toBeGreaterThan(12);
  expect(upp).toBeLessThan(40);
  const ordning = ['skog:grepp', 'skog:tapper', 'skog:lyfts', 'skog:mjukt', 'skog:klykan', 'skog:hanger', 'skog:hjartat', 'skog:vaknat'].map((q) => typer.indexOf(q));
  expect(ordning.filter((n, i) => n < 0 || (i > 0 && n < ordning[i - 1])), `${ordning}`).toEqual([]);
  // Varje hylla vek ut sig, och den lilla skällde om och om igen: det är ett samspel, inte ett knapptryck.
  expect(typer.filter((q) => q === 'skog:hylla')).toHaveLength(D.hyllor.length);
  expect(typer.filter((q) => q === 'skog:grepp').length).toBeGreaterThan(5);
  tills(v, () => v.klar, 30);
  expect(v.klar).toBe(true);
}, 180000);
test('datorns hund klarar båda rollerna när en spelare har den andra', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v, trad } = await ny(), tid = tills(v, () => trad.fas === 'klar', 90, [new Kompis(dator !== LITEN), new Kompis(dator !== STOR)]);
    expect({ dator, fas: trad.fas, snabbt: tid < 60 }).toEqual({ dator, fas: 'klar', snabbt: true });
  }
}, 180000);
test('ingen kommer upp ensam', async () => {
  for (const bara of [LITEN, STOR]) {
    const { v, trad } = await ny(), k = new Kompis(true);
    let hogst = 0;
    for (let n = 0; n < 60 * 30; n++) { v.steg([bara === LITEN ? k.las(v, 0) : STILLA, bara === STOR ? k.las(v, 1) : STILLA]); hogst = Math.max(hogst, v.hundar[bara].y); }
    expect({ bara, fas: trad.fas, lagt: hogst < 3.2 }).toEqual({ bara, fas: 'sover', lagt: true });
  }
}, 180000);
test('den lilla som ramlar inne i stammen bärs tillbaka till sin hylla av eldflugorna', async () => {
  const { v, trad } = await ny();
  tills(v, () => trad.senast === 6, 40);
  expect(trad.senast).toBe(6);
  const fore = v.hundar[LITEN].y;
  // Mitt emellan hyllorna, på väg ner, medan den stora håller sig fast.
  stall(v, LITEN, 0, D.inne.z, fore - 2.6);
  Object.assign(v.hundar[LITEN], { paMarken: false, vy: -2 });
  expect(kor(v, 0.3, {}, { hallerFormaga: true })).toContain('skog:fangad');
  kor(v, T.bars + 0.3, {}, { hallerFormaga: true });
  expect(Math.abs(v.hundar[LITEN].y - fore)).toBeLessThan(0.2);
  expect(v.hundar[LITEN].bubbla).toBe(0);
}, 180000);
test('ramlar den lilla ner förbi vinden när den stora har klättrat förbi hålet bär eldflugorna upp den igen', async () => {
  const { v, trad } = await ny(), [fran, till] = D.flykt;
  tills(v, () => trad.senast > till && trad.klatt.pa > D.lufthal, 60);
  stall(v, LITEN, D.hyllor[fran].x, D.inne.z, D.hyllor[fran].y);
  expect(kor(v, T.nere + 0.5, {}, { hallerFormaga: true })).toContain('skog:fangad');
  kor(v, T.bars * 2 + 0.3, {}, { hallerFormaga: true });
  expect({ hylla: trad.senast, bubbla: v.hundar[LITEN].bubbla }).toEqual({ hylla: till, bubbla: 0 });
}, 180000);
test('vinden bär även den som bara går ut från hyllan, utan att hoppa', async () => {
  const { v, trad } = await ny(), [fran, till] = D.flykt;
  tills(v, () => trad.senast === fran && trad.tackt > 0.9 && trad.vind === 0, 60);
  for (let n = 0; n < 60 * 6 && trad.vind < 0.4; n++) kor(v, 1 / 60, {}, { hallerFormaga: true });
  expect(kor(v, 0.8, { x: Math.sign(D.hyllor[till].x - D.hyllor[fran].x) }, { hallerFormaga: true })).toContain('skog:lyfts');
}, 180000);
test('vinden räcker ända upp till den höga hyllan för den som bara hoppar rakt upp', async () => {
  const [fran, till] = D.flykt;
  for (const x of [0.6, 1.25, 1.9]) {
    const { v, trad } = await ny();
    v.auto[LITEN] = false;
    const k = new Kompis(true), stor = new Kompis(true);
    for (let n = 0; n < 60 * 40 && !(trad.senast === fran && trad.tackt > 0.9 && trad.vind === 0 && trad.andas > 1.2); n++) v.steg([trad.senast === fran ? { ...k.las(v, 0), x: 0, hopp: 0 } : k.las(v, 0), stor.las(v, 1)]);
    stall(v, LITEN, x, D.inne.z, D.hyllor[fran].y);
    for (let n = 0; n < 60 * 5 && trad.vind < 0.5; n++) kor(v, 1 / 60, {}, { hallerFormaga: true });
    kor(v, 1 / 60, { hopp: 1 }, { hallerFormaga: true });
    kor(v, 2.5, {}, { hallerFormaga: true });
    expect({ x, senast: trad.senast }).toEqual({ x, senast: till });
  }
}, 60000);
/** Den lilla rusar hela vägen upp i klykan, och den stora hänger kvar på det näst sista greppet i mörkret. */
const forstUpp = async (x = 2, z = -486.2) => {
  const { v, trad } = await ny();
  tills(v, () => trad.klatt.pa === trad.klatt.sist - 1, 60);
  stall(v, LITEN, x, z, D.topp.y);
  trad.klatt.lyser = 0;
  kor(v, 0.2, {}, { hallerFormaga: true });
  Object.assign(trad.klatt, { f: 0, lyser: 0 });
  expect({ senast: trad.senast, uppe: trad.uppe, morkt: trad.morkt }).toEqual({ senast: D.hyllor.length, uppe: false, morkt: trad.klatt.sist });
  return { v, trad };
};
test('den lilla som är först i klykan lyser upp resten av vägen för den stora med ett skall', async () => {
  const { v, trad } = await forstUpp();
  expect(kor(v, 0.1, { formaga: 1 })).toContain('skog:grepp');
  // Den stora får dröja så länge hon vill, ljuset står kvar.
  kor(v, 12);
  expect(trad.uppe).toBe(false);
  expect(kor(v, 3, {}, { hallerFormaga: true })).toContain('skog:klykan');
  expect(trad.uppe).toBe(true);
  tills(v, () => trad.fas === 'vaknar', 20);
  expect(trad.fas).toBe('vaknar');
}, 60000);
test('skäller ingen lyser eldflugorna till slut upp det sista själva', async () => {
  const { v, trad } = await forstUpp();
  kor(v, T.sjalv + 4, {}, { hallerFormaga: true });
  expect(trad.uppe).toBe(true);
}, 60000);
test('den stora kommer upp även om den lilla står precis där hon ska häva sig över kanten, och båda kan gå därifrån', async () => {
  const [ux, , uz] = D.stam.upp!.till;
  for (const [x, z] of [[ux, uz], [ux - 0.5, uz + 0.6], [ux + 0.6, uz + 0.5], [ux, D.topp.z + D.topp.r - 0.35], [ux + 1.4, uz], [1.2, uz]] as const) {
    const { v, trad } = await forstUpp(x, z);
    kor(v, 0.1, { formaga: 1 });
    // Den lilla försöker stå kvar.
    for (let n = 0; n < 60 * 3; n++) { const e = v.hundar[LITEN]; v.steg([{ ...STILLA, x: Math.max(-1, Math.min(1, (x - e.x) * 2)), z: Math.max(-1, Math.min(1, (z - e.z) * 2)) }, { ...STILLA, hallerFormaga: true }]); }
    expect({ x, z, uppe: trad.uppe }).toEqual({ x, z, uppe: true });
    tills(v, () => trad.fas === 'vaknar', 25);
    expect({ x, z, fas: trad.fas }).toEqual({ x, z, fas: 'vaknar' });
  }
}, 180000);
test('den stora som ramlar från klykan ner i den ihåliga stammen bärs upp igen', async () => {
  const { v, trad } = await ny();
  tills(v, () => trad.uppe, 60);
  for (const [x, y] of [[0.6, 11], [-1, 7], [1.5, 0.5]] as const) {
    stall(v, STOR, x, D.inne.z, y);
    expect(kor(v, 0.3)).toContain('skog:fangad');
    kor(v, T.bars * 2 + 0.5);
    expect(v.hundar[STOR].y).toBeCloseTo(D.topp.y, 1);
  }
  tills(v, () => trad.fas === 'vaknar', 25);
  expect(trad.fas).toBe('vaknar');
}, 60000);
test('ingen kommer förbi trädet innan det har vaknat', async () => {
  const { v } = await ny();
  // Längs hela kanten av gläntan, in mot trädet och ut i hörnen.
  for (const [x, i] of [[-11.5, 0], [-6, 0], [-4.4, 0], [4.4, 0], [6, 0], [11.5, 1], [-5.2, 1], [5.2, 1]] as const) {
    stall(v, i, x, -481);
    for (const z of [-1, -0.7]) for (const sid of [-0.7, 0.7]) kor(v, 1.5, i ? {} : { x: sid, z }, i ? { x: sid, z } : {});
    expect({ x, forbi: v.hundar[i].z < D.inne.z - 1 && Math.abs(v.hundar[i].x) > 3 }).toEqual({ x, forbi: false });
  }
}, 60000);
/** Två som inte vet hur man gör: den lilla skyndar upp så långt det går, och den stora håller, släpper och trycker om vartannat. */
test('hur de än bär sig åt i kronan kommer båda upp till slut', async () => {
  for (const fro of [6, 14, 19, 36, 63, 254]) {
    let q = fro * 7717 + 3;
    const s = () => (q = (q * 48271) % 2147483647) / 2147483647, { v, trad } = await ny(), bra = [new Kompis(true), new Kompis(true)], lage = [0, 0], kvar = [0, 0], r = [[0, 0], [0, 0]];
    for (let n = 0; n < 5; n++) s();
    v.auto[0] = v.auto[1] = false;
    const ett = (i: 0 | 1): Styrning => {
      const h = v.hundar[i], vanlig = bra[i].las(v, i);
      if (kvar[i]-- <= 0) { const a = s() * 6.283; (kvar[i] = 40 + s() * 260), (lage[i] = Math.floor(s() * 5)), (r[i] = [Math.sin(a), Math.cos(a)]); }
      if (lage[i] === 0) return vanlig;
      if (lage[i] === 1) return { ...STILLA, x: r[i][0], z: r[i][1], hopp: s() < 0.02 ? 1 : 0, formaga: s() < 0.02 ? 1 : 0, hallerFormaga: s() < 0.5 };
      if (i === STOR) return lage[i] === 2 ? { ...vanlig, hallerFormaga: true, z: trad.klatt.fas ? -1 : vanlig.z } : lage[i] === 3 ? { ...vanlig, hallerFormaga: Math.floor(v.stegNr / 25) % 2 === 0 } : { ...STILLA, x: s() < 0.5 ? r[i][0] : 0 };
      if (lage[i] === 4 || !trad.inne(h)) return { ...vanlig, formaga: 0 };
      const nu = D.hyllor[trad.senast], m = D.hyllor[trad.senast + 1] ?? D.topp, dx = m.x - h.x, kant = nu ? nu.x + (Math.sign(dx) * nu.b) / 2 : h.x;
      return { ...STILLA, x: Math.max(-1, Math.min(1, dx * 2)), z: Math.max(-1, Math.min(1, (D.inne.z - h.z) * 1.5)), hopp: h.paMarken && (kant - h.x) * Math.sign(dx) < 0.25 ? 1 : 0, formaga: lage[i] === 3 && s() < 0.02 ? 1 : 0 };
    };
    for (let n = 0; n < 60 * 45 && trad.fas === 'sover'; n++) v.steg([ett(0), ett(1)]);
    v.auto[0] = v.auto[1] = true;
    tills(v, () => trad.fas !== 'sover', 90);
    expect({ fro, vaknat: trad.fas !== 'sover' }).toEqual({ fro, vaknat: true });
  }
}, 180000);
test('den stora tappar aldrig taget så högt att någon ramlar, och står på mossan när hon är uppe', async () => {
  const { v, trad } = await ny(), svavar: string[] = [];
  let klattrat = 0;
  tills(v, () => trad.uppe, 60, undefined, () => {
    const h = v.hundar[STOR];
    if (h.klattrar) {
      klattrat++;
      // Magen mot barken: en halv kroppshöjd från ytan, med nosen mot stammen.
      const [x, , z] = kanten(h.y + 0.6), ut = Math.hypot(h.x - x, h.z - z) - KANT;
      if (trad.klatt.fas === 'sitter' && (Math.abs(ut - 0.6) > 0.12 || h.famn !== KANT || h.vx || h.vz || h.snurr)) svavar.push(`${h.y.toFixed(1)} ${ut.toFixed(2)}`);
    }
  });
  expect(svavar).toEqual([]);
  expect(klattrat).toBeGreaterThan(180);
  kor(v, 0.3, {}, { hallerFormaga: true });
  const h = v.hundar[STOR];
  expect({ y: +h.y.toFixed(1), pa: Math.hypot(h.x - KLYKAN.x, h.z - KLYKAN.z) < KLYKAN.r, klattrar: h.klattrar ?? 0 }).toEqual({ y: KLYKAN.y, pa: true, klattrar: 0 });
}, 180000);
test('hyllorna går att hoppa mellan, och den lilla får plats under varje', () => {
  const { hyllor, flykt: [fran, till] } = D;
  for (let n = 1; n < hyllor.length; n++) {
    const a = hyllor[n - 1], b = hyllor[n], upp = b.y - a.y;
    expect(Math.sign(a.x)).not.toBe(Math.sign(b.x));
    if (n === till && n - 1 === fran) expect(upp).toBeGreaterThan(3);
    else expect(upp).toBeLessThan(1.15);
    // Två hyllor på samma sida har en hund emellan sig.
    if (n > 1) expect(b.y - hyllor[n - 2].y).toBeGreaterThan(1.3);
  }
});
test('trädet ger alltid nog med ljus: greppen räcker till nästa hylla och hyllorna till nästa grepp', () => {
  // Spelar man helt i takt räcker det som är tänt alltid ett steg till, åt båda håll.
  let pa = 0, senast = -1;
  for (let varv = 0; varv < 40 && (pa < D.stam.grepp.length - 1 || senast < D.hyllor.length - 1); varv++) {
    pa = Math.max(pa, D.tander[senast + 1] ?? D.stam.grepp.length - 1);
    senast = Math.max(senast, Math.min(D.vacker[pa], D.hyllor.length) - 1);
  }
  expect({ pa, senast }).toEqual({ pa: D.stam.grepp.length - 1, senast: D.hyllor.length - 1 });
});
test('varje händelse i trädet har ett eget ljud', () => {
  const tabell = ljudkod.slice(ljudkod.indexOf('const LJUD'), ljudkod.indexOf('const MOLN')), handelser = [...new Set([...regelkod.matchAll(/'(skog:[a-z-]+)'/g)].map((m) => m[1]))];
  expect(handelser.length).toBeGreaterThan(12);
  expect(handelser.filter((h) => !tabell.includes(`'${h}': `))).toEqual([]);
});
