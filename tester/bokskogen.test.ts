import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { GangLage } from '../src/regler/klattring';
import { iLuften, KORG, iSkogen } from '../src/regler/skogen';
import { bojgang } from '../src/regler/skogsbroar';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import klatterkod from '../src/regler/klattring.ts?raw';
import regelkod from '../src/regler/skogen.ts?raw';
import brokod from '../src/regler/skogsbroar.ts?raw';
import ljuskod from '../src/regler/skogsmorker.ts?raw';
import ankomstkod from '../src/spelskarm/skogsankomst.ts?raw';
import ljudkod from '../src/spelskarm/skogsljud.ts?raw';
import resekod from '../src/spelskarm/skogsresan.ts?raw';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bokskogen);
const skal = (n: number) => vidSkal(n, lostaFore(bokskogen, n));
/** Allt är löst fram till det här pusslet, men inte det självt. */
const fore = (id: string) => { const p = bokskogen.egna!.pussel; return p.slice(0, p.findIndex((q) => q.id === id)).map((q) => q.id); };
const [LITEN, STOR] = [0, 1] as const;
const S = INST.skog;
/** Stegar med var sin styrning. */
const kor = (v: Varld, sek: number, a: Partial<Styrning> | (() => Styrning), b: Partial<Styrning> | (() => Styrning)) => {
  const las = (s: typeof a) => (typeof s === 'function' ? s() : { ...STILLA, ...s });
  for (let n = 0; n < sek * 60; n++) v.steg([las(a), las(b)]);
};
/** Ställer hunden i vattnet, men låter den komma tillbaka dit den senast stod torrt. */
const ramlaI = (v: Varld, i: 0 | 1, x: number, z: number) => { const q = (v as unknown as { inre: { trygg: number[] }[] }).inre[i], trygg = [...q.trygg]; stall(v, i, x, z, 0.5); q.trygg = trygg; };
const skall = (v: Varld, i: 0 | 1 = LITEN) => { const s = [STILLA, STILLA]; s[i] = { ...STILLA, formaga: 1 }; v.steg([s[0], s[1]]); };

test('85 små ben, lika många i varje scen, och alla går att nå', () => {
  const g = bokskogen.godis, b = bokskogen, { stigar, uggla, toner, boj, rot, trad } = SKOGEN, gangar = [bojgang(boj), rot.gang, rot.stock].map((q) => new GangLage(q));
  // Med de tre stora, som är värda fem var, blir det precis hundra.
  expect(g.length + b.ben.length * INST.guldben).toBe(100);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([21, 21, 21, 22]);
  expect([g.filter((q) => q.jord).length, g.filter((q) => q.under).length]).toEqual([4, 0]);
  const fel: string[] = [];
  g.forEach((q, i) => {
    // Inne i jätteträdet hänger de ovanför hyllorna.
    if (q.z < -484 && q.z > -488) {
      if (!trad.hyllor.some((k) => Math.abs(k.x - q.x) < k.b / 2 && q.y - k.y > 0.3 && q.y - k.y < 1.2)) fel.push(`${i} i trädet`);
      return;
    }
    // I luften hänger de på var sin sida om ugglans väg.
    if (q.y > 7 || (q.z < -331 && q.z > -405)) {
      if (!iLuften(uggla).some(([x, y, z]) => x === q.x && y === q.y && z === q.z)) fel.push(`${i} i luften`);
      return;
    }
    const inuti = b.block.some((k) => { const [x0, x1, z0, z1] = kanterna(k); return !['mark', 'hylla', 'port', 'osynlig'].includes(k.typ) && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < k.topp && q.y > k.topp - k.h && k.typ !== 'hal'; });
    const iRunt = b.runda.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < k.r + 0.2) || b.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1);
    const hattar = stigar.flatMap((s) => s.hattar).filter((h) => Math.hypot(h.x - q.x, h.z - q.z) < h.r).map((h) => h.topp);
    const toppar = [
      ...b.block.filter((k) => { const [x0, x1, z0, z1] = kanterna(k); return ['mark', 'hylla', 'mur'].includes(k.typ) && k.topp < 3 && q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1; }).map((k) => k.topp),
      ...hattar, ...toner.filter((t) => Math.hypot(t.x - q.x, t.z - q.z) < t.r).map(() => 0.45), ...gangar.flatMap((k) => { const [s, bredvid] = k.vid(q.x, q.z); return bredvid < 0.5 ? [k.punkt(s).y] : []; }), ...(q.z < SKOGEN.BACK.fran && q.z > SKOGEN.BACK.till ? [0.14] : []),
    ];
    // Från en svamp når de lite högre, för där hoppar de.
    const hogst = (topp: number) => (hattar.includes(1.25) ? 2.4 : topp === 0.45 ? 1.8 : 1.2);
    if (inuti || iRunt || !toppar.some((topp) => q.y - topp > 0.3 && q.y - topp < hogst(topp))) fel.push(`${i}: ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)} över ${toppar}${inuti ? ' inuti' : ''}${iRunt ? ' i en stam' : ''}`);
  });
  expect(fel).toEqual([]);
});
test('aldrig mer än en vattenskål per ö', () => {
  for (const b of bokskogen.block.filter((q) => q.typ === 'mark')) expect(bokskogen.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2 && Math.abs(skalX(s) - b.x) < b.b / 2).length).toBeLessThan(2);
  expect(bokskogen.skalar.map((s) => s.scen)).toEqual([0, 1, 2, 3, 3]);
});
test('jordhögar ligger aldrig i vägen för ett pussel', () => {
  const s = SKOGEN, viktigt: (readonly [number, number])[] = [...s.stigar.flatMap((q) => [...(q.klocka ? [q.klocka] : []), ...(q.badd ? [[q.badd[0], q.badd[1]] as [number, number]] : []), ...q.hattar.map((h): [number, number] => [h.x, h.z])]), ...[s.boj, s.rot.stam, s.boken.stam].flatMap((q) => [q.fot, q.ned]), ...s.par.flatMap((p) => p.lyktor.map((l): [number, number] => [l.x, l.z])), ...s.uggla.spar.map(([x, z]): [number, number] => [x, z]), [bokskogen.sak!.x, bokskogen.sak!.z]];
  for (const g of bokskogen.godis.filter((q) => q.jord)) for (const [x, z] of viktigt) expect({ g: [g.x, g.z], x, z, ok: Math.hypot(g.x - x, g.z - z) > 3 }).toMatchObject({ ok: true });
});
test('stammarna står aldrig i vägen för en vattenskål, en ring eller en annan stam', () => {
  const b = bokskogen, viktigt = [...b.skalar.map((s) => [skalX(s), s.z]), ...SKOGEN.stigar.flatMap((q) => (q.klocka ? [q.klocka] : [])), ...[SKOGEN.boj, SKOGEN.rot.stam, SKOGEN.boken.stam].flatMap((q) => [q.fot, q.ned]), ...SKOGEN.par.flatMap((p) => p.lyktor.map((l) => [l.x, l.z]))];
  for (const k of b.runda) {
    for (const [x, z] of viktigt) expect({ k, x, z, ok: Math.hypot(k.x - x, k.z - z) > k.r + 0.55 }).toMatchObject({ ok: true });
    for (const q of b.runda) if (q !== k) expect(Math.hypot(k.x - q.x, k.z - q.z)).toBeGreaterThan(k.r + q.r);
  }
});

// ---------- 1. Stigen ----------
test('bara ett skall lyfter den stora till lianen, och sedan står porten öppen', async () => {
  const v = await skapa(), s = iSkogen(v), { x, z } = SKOGEN.stigar[0].hattar[0], hopp = () => ({ ...mot(v, STOR, x, z, true), formaga: v.stegNr % 20 ? 0 : 1 });
  stall(v, LITEN, -2, -11);
  stall(v, STOR, x, z, 0.2);
  // Utan skall når den inte upp, hur mycket den än hoppar.
  kor(v, 6, {}, hopp);
  expect([s.lian.tid, s.lian.oppen]).toEqual([-1, 0]);
  skall(v);
  kor(v, 1, {}, {});
  expect(v.hundar[STOR].y).toBeCloseTo(1.25, 1);
  expect(v.handling(STOR)).toEqual({ typ: 'egen', id: 'lianen' });
  skall(v, STOR);
  let hogst = 0;
  for (let n = 0; n < 60 * 4; n++) { v.steg([STILLA, STILLA]); if (v.hundar[STOR].ombord) hogst = Math.max(hogst, v.hundar[STOR].y); }
  expect({ klar: s.lian.klar, ombord: v.hundar[STOR].ombord, y: v.hundar[STOR].y, snurr: v.hundar[STOR].snurr }).toEqual({ klar: true, ombord: '', y: expect.closeTo(0, 1), snurr: 0 });
  expect(hogst).toBeGreaterThan(1.3);
  // Porten är öppen för gott, också för den som kommer tillbaka.
  expect(s.losta()).toContain('lianen');
  for (const i of [LITEN, STOR]) {
    stall(v, i, i ? 1 : -1, SKOGEN.PORT.z + 2);
    kor(v, 1.2, i ? {} : { z: -1 }, i ? { z: -1 } : {});
    expect(v.hundar[i].z).toBeLessThan(SKOGEN.PORT.z - 2);
  }
});
test('stigen reser sig av ett skall och sjunker i tre steg efter fyra sekunder', async () => {
  const v = await skapa(vidSkal(0, fore('stigen'))), q = iSkogen(v).stigar[1], [kx, kz] = q.s.klocka!, nivaer: number[] = [];
  stall(v, LITEN, kx + 2, kz);
  stall(v, STOR, 3, -20);
  skall(v);
  for (let n = 0; n < 60 * 5; n++) { v.steg([STILLA, STILLA]); nivaer.push(+q.hattar[6].niva.toFixed(2)); }
  const lika = nivaer.filter((k, n) => nivaer[n + 8] === k && nivaer[n + 4] === k);
  expect([...new Set(lika)]).toEqual([0, 1, ...S.steg.map(([, hojd]) => hojd)]);
  expect(nivaer.findLastIndex((k) => k > 0.6) / 60).toBeCloseTo(S.vaken, 0);
});
test('ingen hinner över mossen på ett enda skall, men med ljuset i pälsen går det', async () => {
  // Den lilla springer så fort det går efter sitt eget skall.
  const v = await skapa(vidSkal(0, fore('stigen'))), [kx, kz] = SKOGEN.stigar[1].klocka!, vag = [[...SKOGEN.STRAND.fran], ...SKOGEN.VAGEN];
  stall(v, STOR, -10, -24);
  stall(v, LITEN, kx + 5.4, kz - 2.5);
  skall(v);
  let n = 0;
  kor(v, 7, () => { const h = v.hundar[LITEN]; while (n < vag.length - 1 && Math.hypot(h.x - vag[n][0], h.z - vag[n][1]) < 1.1) n++; return { ...mot(v, LITEN, vag[n][0], vag[n][1]), hopp: n && h.paMarken ? 1 : 0 }; }, {});
  expect(v.hundar[LITEN].z).toBeGreaterThan(SKOGEN.STRAND.over);
  // När bädden är vaken rullar sig Kåda i den, utan att någon trycker, och sedan är stigen vaken runt henne.
  const w = await skapa(vidSkal(0, fore('stigen'))), s = iSkogen(w), [bx, bz] = SKOGEN.stigar[1].badd!;
  stall(w, LITEN, kx + 2, kz);
  stall(w, STOR, bx, bz);
  kor(w, 1, {}, {});
  expect([s.ljus, s.rullar]).toEqual([false, 0]);
  skall(w);
  kor(w, 2, {}, {});
  expect([s.ljus, s.losta().includes('stigen')]).toEqual([true, true]);
  kor(w, 5, {}, {});
  stall(w, STOR, ...SKOGEN.STRAND.fran);
  kor(w, 0.6, {}, {});
  expect(s.stigar[1].hattar.slice(0, 2).map((h) => h.niva)).toEqual([1, 1]);
  expect(s.stigar[1].hattar[8].niva).toBe(0);
});
test('ramlar en i var som helst på mossarna kommer båda ändå över', async () => {
  for (const [id, vagar, land] of [['mossen', [SKOGEN.VAGEN, SKOGEN.VAGEN], SKOGEN.STRAND.over], ['leden', [SKOGEN.LED.skall, SKOGEN.LED.klibb], SKOGEN.ROTEN.over]] as const) for (const i of [LITEN, STOR]) for (const n of [1, 5, 7]) {
    const v = await skapa(vidSkal(0, ['lianen', 'stigen'])), k = [new Kompis(true), new Kompis(true)], [x, z] = vagar[i][n], van = i ? LITEN : STOR, [vx, vz] = vagar[van][Math.min(vagar[van].length - 1, n + 1)];
    if (id === 'leden') v.hundar.forEach((_, q) => { stall(v, q as 0 | 1, q ? 2 : -2, -63); v.steg([STILLA, STILLA]); });
    kor(v, 0.3, {}, {});
    stall(v, van, vx, vz, 1.6);
    ramlaI(v, i, x + (x > 0 ? 3 : -3), z);
    let sek = 0;
    for (; sek < 60 * 50 && v.hundar.some((h) => h.z > land); sek++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ id, i, n, over: v.hundar.every((h) => h.z <= land), lage: v.hundar.every((h) => h.z <= land) ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ id, i, n, over: true, lage: 0 });
  }
}, 60000);

// ---------- 2. Rotlabyrinten ----------
/** Den stora sitter på stammen, och den lilla står där den når. */
async function paStammen(id: string) {
  const v = await skapa(vidSkal(1, fore(id))), q = iSkogen(v).stam(id);
  stall(v, STOR, ...q.s.fot);
  stall(v, LITEN, ...q.s.under[0]);
  v.steg([STILLA, STILLA]);
  skall(v, STOR);
  kor(v, 1, {}, {});
  return { v, q };
}
test('den stora klättrar bara till grepp som lyser, sitter kvar när knappen släpps och glider ner med hopp', async () => {
  const { v, q } = await paStammen('stam1'), h = v.hundar[STOR];
  expect([q.fas, q.pa, h.ombord]).toEqual(['sitter', 0, '']);
  kor(v, 2, {}, { hallerFormaga: true });
  expect([q.pa, q.f]).toEqual([0, 0]);
  const forst = h.y;
  skall(v);
  kor(v, 0.25, {}, { hallerFormaga: true });
  const halvvags = h.y;
  expect(halvvags).toBeGreaterThan(forst + 0.2);
  kor(v, 3, {}, {});
  expect(h.y).toBeCloseTo(halvvags, 2);
  // Med ett tryck i taget går det också.
  for (let n = 0; n < 5 && q.pa < 1; n++) { skall(v, STOR); kor(v, 0.6, {}, {}); }
  expect(q.pa).toBe(1);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  kor(v, 1.5, {}, {});
  expect([q.fas, h.y, h.snurr]).toEqual(['', expect.closeTo(0, 1), 0]);
  // Ljusen sitter kvar till nästa gång.
  expect(q.tanda).toBe(2);
});
test('den lilla når inte upp till nästa grepp från fel plats', async () => {
  const { v, q } = await paStammen('stam1');
  stall(v, LITEN, 12, -108);
  skall(v);
  expect(q.tanda).toBe(1);
  stall(v, LITEN, ...q.s.under[0]);
  kor(v, 0.9, {}, {});
  skall(v);
  expect(q.tanda).toBe(2);
});
test('i den ihåliga boken lyser greppen bara en stund, och bara när någon skäller där inne', async () => {
  const { v, q } = await paStammen('boken');
  stall(v, LITEN, 6, -131.5);
  skall(v);
  expect(q.lyser).toBe(0);
  kor(v, 1, {}, {});
  stall(v, LITEN, ...SKOGEN.BOKEN.mitt);
  skall(v);
  expect(q.lyser).toBeGreaterThan(3.9);
  kor(v, 4.2, {}, {});
  expect(q.lyst(1)).toBe(false);
});

// ---------- 3. Dimgläntan ----------
test('en lykta i taget räcker inte, och svärmen följer bara den som rör sig', async () => {
  const v = await skapa(vidSkal(2, fore('lyktor1'))), p = iSkogen(v).par[0], [hx, hz] = p.p.svarmar[0], l = p.p.lyktor[0];
  stall(v, STOR, 6, -196);
  stall(v, LITEN, hx + 1, hz + 1);
  kor(v, 1, {}, {});
  expect(p.svarmar[0].foljer).toBe(-1);
  kor(v, 0.4, { x: -1 }, {});
  expect(p.svarmar[0].foljer).toBe(LITEN);
  kor(v, 5, () => mot(v, LITEN, l.x, l.z + 1), {});
  expect([p.svarmar[0].lykta, p.klar]).toEqual([0, false]);
  // Ingen kommer till den andra. Då kommer de ut och snurrar runt den som väntar innan de flyger in igen, och porten är stängd hela tiden.
  let ute = 0;
  kor(v, 12, () => (p.svarmar[0].lykta < 0 && ute++, STILLA), {});
  expect([ute > 60, ute < 200, p.klar, p.oppen]).toEqual([true, true, false, 0]);
  // Springer den därifrån följer de med, och när den har stått still en stund flyger de hem.
  for (let n = 0; n < 60 * 6 && p.svarmar[0].lykta >= 0; n++) v.steg([STILLA, STILLA]);
  kor(v, 1.6, () => mot(v, LITEN, -4, -192), {});
  expect(p.svarmar[0].foljer).toBe(LITEN);
  kor(v, 12, {}, {});
  expect(Math.hypot(p.svarmar[0].x - hx, p.svarmar[0].z - hz)).toBeLessThan(1);
});

// ---------- 4. Jätteugglan ----------
// Smygandet och hennes blickar testas i bokskogen-ugglan.test.ts.
test('ett skall för tidigt får henne bara att rycka till, och hon vaknar först när båda står i korgen', async () => {
  const v = await skapa(skal(3)), u = iSkogen(v).uggla;
  stall(v, LITEN, -3, -288);
  stall(v, STOR, 3, -276);
  skall(v);
  expect([u.lage, u.oro > 0.3]).toEqual(['sover', true]);
  kor(v, 1, {}, {});
  expect([u.lage, u.oro]).toEqual(['sover', 0]);
  u.tur = u.grupper;
  stall(v, LITEN, -KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
  stall(v, STOR, KORG.plats, SKOGEN.uggla.korg[1] + 3);
  skall(v);
  expect(u.lage).toBe('sover');
  kor(v, 1, {}, {});
  stall(v, LITEN, -KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
  stall(v, STOR, KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
  kor(v, 0.5, {}, {});
  skall(v);
  expect(u.lage).toBe('vaknar');
});
test('flygturen bär båda hela vägen över ravinen, hur de än gungar, och lutar de sig ihop når korgen benen på sidorna', async () => {
  // Mot nästa ben, en halv sekund för sent.
  const mot = (t: number) => { const q = SKOGEN.uggla.luftben.find(([ben]) => ben > t - 0.6); return { x: q && q[0] - t < 1 ? q[1] : 0 }; };
  type Hur = (t: number) => Partial<Styrning>;
  for (const [a, b, ben] of [[() => ({}), () => ({}), 0], [() => ({ x: 1 }), () => ({ x: 1 }), 2], [() => ({ x: 1, z: 1 }), () => ({ x: -1, z: -1 }), 0], [mot, mot, 5]] as [Hur, Hur, number][]) {
    const v = await skapa(skal(3)), u = iSkogen(v).uggla;
    u.tur = u.grupper;
    stall(v, LITEN, -KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
    stall(v, STOR, KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
    kor(v, 0.4, {}, {});
    skall(v);
    let tid = 0, fart = 0;
    for (; tid < 60 * 40 && u.lage !== 'hemma'; tid++) {
      const fore = v.hundar.map((h) => ({ x: h.x, y: h.y, z: h.z }));
      const t = u.lage === 'flyger' ? u.t : 0;
      v.steg([{ ...STILLA, ...a(t) }, { ...STILLA, ...b(t) }]);
      if (u.lage === 'flyger' && u.t > 0.5) v.hundar.forEach((h, i) => (fart = Math.max(fart, Math.hypot(h.x - fore[i].x, h.y - fore[i].y, h.z - fore[i].z) * 60)));
    }
    kor(v, 0.5, {}, {});
    v.hundar.forEach((h) => expect({ ombord: h.ombord, y: h.y < 0.4, z: h.z < -406, bubbla: h.bubbla }).toEqual({ ombord: '', y: true, z: true, bubbla: 0 }));
    // Aldrig ett ryck, och den som bara åker med når inget.
    expect(fart).toBeLessThan(13);
    expect(iLuften(SKOGEN.uggla).filter(([x, , z]) => v.godis.has(bokskogen.godis.findIndex((q) => q.x === x && q.z === z)))).toHaveLength(ben);
  }
});

test('i luften lutar sig datorns hund med spelaren, och en som är ensam om att luta sig når inte fram', async () => {
  // Spelaren lutar sig mot nästa ben, nästan en halv sekund för sent. Vännen är datorn, eller någon som bara åker med.
  const mot = (t: number) => { const q = SKOGEN.uggla.luftben.find(([ben]) => ben > t - 0.5); return q && q[0] + 0.4 - t < 1.5 ? q[1] : 0; };
  for (const jag of [LITEN, STOR]) for (const dator of [true, false]) {
    const v = await skapa(skal(3)), u = iSkogen(v).uggla, k = new Kompis(false), van = jag ? LITEN : STOR;
    u.tur = u.grupper;
    stall(v, LITEN, -KORG.plats, SKOGEN.uggla.korg[1], KORG.topp), stall(v, STOR, KORG.plats, SKOGEN.uggla.korg[1], KORG.topp);
    kor(v, 0.4, {}, {});
    skall(v);
    for (let tid = 0; tid < 60 * 40 && u.lage !== 'hemma'; tid++) {
      const s: [Styrning, Styrning] = [STILLA, STILLA];
      s[jag] = { ...STILLA, x: u.lage === 'flyger' ? mot(u.t) : 0 };
      if (dator) s[van] = k.las(v, van);
      v.steg(s);
    }
    const tagna = iLuften(SKOGEN.uggla).filter(([x, , z]) => v.godis.has(bokskogen.godis.findIndex((q) => q.x === x && q.z === z))).length;
    if (dator) expect(tagna, `spelaren är ${jag}`).toBeGreaterThanOrEqual(4);
    else expect(tagna, `ensam är ${jag}`).toBeLessThanOrEqual(2);
  }
});

test('inget block sticker upp ur marken där hundarna ska gå, och öarna räcker till strandkanten', () => {
  const mark = bokskogen.block.filter((b) => b.typ === 'mark');
  expect(mark.map((b) => b.topp)).toEqual(mark.map(() => 0));
  expect(Math.min(...mark.map((b) => b.z - b.d / 2))).toBeLessThan(bokskogen.zMin);
});

test('varje inspelning som skogen och scenen dit ber om finns', () => {
  const namnen = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  const bett = [...[ljudkod, resekod, ankomstkod].join('\n').matchAll(/(?:spela|runt|finns)\('([a-z-]+)'|\['([a-z-]+)', [\d.]/g)].map((m) => m[1] ?? m[2]);
  expect(bett.length).toBeGreaterThan(40);
  expect([...new Set(bett)].filter((n) => !namnen.has(n))).toEqual([]);
});

test('varje händelse i skogen har ett eget ljud med minst en inspelning', () => {
  const tabell = ljudkod.slice(ljudkod.indexOf('const LJUD'), ljudkod.indexOf('const MOLN')), rader = new Map([...tabell.matchAll(/\n {2}'(skog:[a-z-]+)': ([^]*?)(?=\n {2}(?:\/\/|')|\n};)/g)].map((m) => [m[1], m[2]]));
  const handelser = [...new Set([...(regelkod + ljuskod + klatterkod + brokod).matchAll(/'(skog:[a-z-]+)'/g)].map((m) => m[1]))];
  expect(handelser.length).toBeGreaterThan(25);
  expect(handelser.filter((h) => !/\bin: |hoar\(/.test(rader.get(h) ?? ''))).toEqual([]);
});
