import { expect, test } from 'vitest';
import { ryggen } from '../src/regler/rockan';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { havet, type Havet } from '../src/regler/havet';
import { stenplats } from '../src/regler/korken';
import { Kompis } from '../src/regler/kompis';
import type { H2, Krok } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { FRITT } from '../src/regler/vraket';
import { BANK, botten, korallrevet, PLATS, UBATEN, VALLAR } from '../src/varldar/korallrevet';
import { framkant } from '../src/varldar/revvallar';
import { medKompis, mot, spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal, spela } = spelare(korallrevet), b = korallrevet, H = INST.hav;
const skal = (n: number) => vidSkal(n, lostaFore(b, n)), hav = (v: Varld): Havet => havet(v)!;
/** Styr båda hundarna i så många sekunder, eller tills något har hänt. */
type Tryck = Partial<Styrning>;
const styr = (v: Varld, a: Tryck | ((n: number) => Tryck), c: Tryck | ((n: number) => Tryck), sek: number, till?: () => boolean) => {
  let n = 0;
  for (; n < sek * 60 && !till?.(); n++) v.steg([{ ...STILLA, ...(typeof a === 'function' ? a(n) : a) }, { ...STILLA, ...(typeof c === 'function' ? c(n) : c) }]);
  return n / 60;
};
/** Ställer en hund på botten, även där den sluttar. */
const nere = (v: Varld, i: H2, x: number, z: number) => stall(v, i, x, z, botten(x, z) ? botten(x, z) + 0.12 : 0);
const isar = (v: Varld) => { const [p, q] = v.hundar; return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); };
const typer = (v: Varld) => v.handelser.map((h) => h.typ as string);
/** Två datorhundar spelar vidare från läget som det är. */
const vidare = (v: Varld, sek: number, till: () => boolean) => { const k = [new Kompis(true), new Kompis(true)]; let n = 0; for (; n < sek * 60 && !till(); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]); return n / 60; };

// ---------- Hela kapitlet ----------
test('två hundar klarar hela kapitlet på knappt fem minuter', async () => {
  const tider: Record<string, number> = {};
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; tider[m] ??= Math.round(v.stegNr * INST.steg); } });
  console.log(tider, Math.round(r.tid));
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true, moment: undefined });
  expect(r.tid).toBeGreaterThan(200);
  expect(r.tid).toBeLessThan(295);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av scenerna', async () => {
  for (const [n, moment] of ['drake0', 'baten', 'uppblast', 'ubaten'].entries()) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 45 });
    expect({ n, bara, moment: r.moment, skal: r.v.skal }).toEqual({ n, bara, moment, skal: n });
  }
});
test('samma spel ger exakt samma resultat', async () => {
  const bild = (v: Varld) => { const { simning: s, revet: r, ubat: u } = hav(v); return JSON.stringify([v.hundar, s.sim, s.spand, r.spon.map((q) => q.boj), u!.pos, u!.rull, [...v.godis]]); };
  for (const sparat of [undefined, skal(2)]) expect(bild((await spela({ sekunder: 75, sparat })).v)).toBe(bild((await spela({ sekunder: 75, sparat })).v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) (sist = v.skal), spar.push(JSON.parse(JSON.stringify(v.sparning()))); } });
  expect(spar.length).toBe(b.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = b.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(b, s.skal)));
    styr(v, {}, {}, 1);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y - p.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('bara en vattenskål per ö', () => {
  const oar = b.block.filter((q) => q.typ === 'mark').map((q) => b.skalar.filter((s) => Math.abs(s.z - q.z) < q.d / 2).length);
  expect(Math.max(...oar)).toBe(1); // botten är delad i flera bitar, så några av dem är utan
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of [0, 1] as const) {
    const { v, langst } = await medKompis(b, dator);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    // Ubåten är en hel färd, från vraket till sandbanken.
    expect({ dator, langst: Object.entries(langst).filter(([id, t]) => t >= (id === 'ubaten' ? 70 : 60)) }).toEqual({ dator, langst: [] });
  }
});

// ---------- Godiset ----------
test('85 små ben, som med de tre stora blir hundra, och alla går att nå', async () => {
  const g = b.godis, plan = hav(await skapa()).plan;
  expect(g.length + b.ben.length * INST.guldben).toBe(100);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([20, 20, 20, 25]);
  const fel: unknown[] = [];
  g.forEach((q, i) => {
    if (q.egen) return;
    const over = b.block.filter((k) => k.typ !== 'osynlig' && k.typ !== 'port').filter((k) => (k.rund ? Math.hypot(k.x - q.x, k.z - q.z) < k.b / 2 : (([x0, x1, z0, z1]) => q.x > x0 && q.x < x1 && q.z > z0 && q.z < z1)(kanterna(k)))), topp = Math.max(...over.map((k) => (k.slutt === undefined ? k.topp : k.vrid === undefined ? botten(q.x, q.z) : Math.max(k.topp, k.slutt))));
    // Bubblorna och maneterna bär högre än simtagen.
    const barare = [...(plan.propp ? [[plan.propp.x, plan.propp.z, plan.propp.pelare.topp + 3, plan.propp.pelare.fram]] : []), ...plan.maneter.map((m, n) => [m.x, m.z, m.y + m.kraft[0] / H.trog + 0.4, n === plan.maneter.length - 1 ? 10 : 6]), ...(plan.rocka ? plan.rocka.godis.map(([d, x], n) => [x, plan.rocka!.z - d, ryggen(plan.rocka!, d, +(n === 4)) + 3, 1]) : [])];
    const hogst = Math.max(topp + H.tak[1], ...barare.filter(([x, z, , r]) => Math.hypot(q.x - x, q.z - z) < r).map((m) => m[2]));
    if (!(q.y - topp > 0.3 && q.y < hogst)) fel.push([i, q.x, q.y, q.z, topp, hogst]);
    if (b.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1)) fel.push([i, 'i skålen']);
  });
  expect(fel).toEqual([]);
  const luftgodis = UBATEN.luftgodis.filter((q) => q.n >= 0);
  // Godiset i klockorna, i vraket och på vägen upp delas ut av reglerna. Ubåten når allt i vraket.
  const egna = g.flatMap((q, i) => (q.egen ? [i] : []));
  expect(new Set(egna)).toEqual(new Set([...plan.spon.map((s) => s.godis!), ...UBATEN.godis.map((q) => q.n), ...luftgodis.map((q) => q.n)]));
  for (const q of UBATEN.godis) {
    const narmast = Math.min(...FRITT.map((f) => Math.hypot(Math.max(f.u[0] - q.u, 0, q.u - f.u[1]), Math.max(f.v[0] - q.v, 0, q.v - f.v[1]))));
    expect({ n: q.n, nas: narmast < H.ubat.tar_ }).toEqual({ n: q.n, nas: true });
  }
  const r = await spela({ sparat: skal(3) });
  for (const q of luftgodis) expect({ n: q.n, tagen: r.v.godis.has(q.n) }).toEqual({ n: q.n, tagen: true });
});

// ---------- Simningen och slangen ----------
test('ett simtag lyfter mer än en meter, och sedan sjunker hunden sakta', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa();
    stall(v, 0, -1.6, -6), stall(v, 1, 1.6, -6);
    let hogst = 0, luft = 0;
    styr(v, (n) => ({ hopp: !i && n === 5 ? 1 : 0 }), (n) => ({ hopp: i && n === 5 ? 1 : 0 }), 5, () => { const h = v.hundar[i]; hogst = Math.max(hogst, h.y); if (h.y > 0.1) luft += 1 / 60; return false; });
    expect(hogst).toBeGreaterThan(1);
    expect(hogst).toBeLessThan(2.2);
    expect(luft).toBeGreaterThan(1.2);
    expect(v.hundar[i].y).toBeLessThan(0.05);
  }
});
test('simtag efter tag räcker över reven men aldrig över murarna', async () => {
  const v = await skapa();
  stall(v, 0, -1.6, -8), stall(v, 1, 1.6, -8);
  let hogst = 0;
  const tag = (n: number) => ({ hopp: n % 16 === 0 ? 1 : 0, z: -1 });
  styr(v, tag, tag, 30, () => ((hogst = Math.max(hogst, ...v.hundar.map((h) => h.y))), false));
  expect(hogst).toBeGreaterThan(4.4);
  expect(hogst).toBeLessThan(6.6);
  v.hundar.forEach((h) => expect(h.z).toBeGreaterThan(PLATS.mur1));
});
test('slangen håller ihop hundarna, mjukt och utan ryck', async () => {
  const fall: [string, Tryck, Tryck][] = [['isär', { x: -1 }, { x: 1 }], ['en står still', {}, { x: 1 }], ['en simmar framåt', { z: -1 }, {}], ['på tvären', { z: -1 }, { x: 1 }]];
  for (const [vad, a, c] of fall) {
    const v = await skapa();
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, -1, -4), stall(v, 1, 1, -4);
    let langst = 0, ryck = 0;
    const fore = v.hundar.map((h) => [h.vx, h.vy, h.vz]);
    styr(v, a, c, 2.4, () => {
      langst = Math.max(langst, isar(v));
      v.hundar.forEach((h, i) => { ryck = Math.max(ryck, Math.hypot(h.vx - fore[i][0], h.vy - fore[i][1], h.vz - fore[i][2])); fore[i] = [h.vx, h.vy, h.vz]; });
      return false;
    });
    expect({ vad, langst: langst < H.langd + 0.6, isar: langst > 3, ryck: ryck < 0.62 }).toEqual({ vad, langst: true, isar: true, ryck: true });
  }
});
test('den som står still dras mjukt med när vännen simmar iväg', async () => {
  for (const drar of [0, 1] as const) {
    const v = await skapa(), van = drar ? 0 : 1;
    stall(v, 0, -1, -4), stall(v, 1, 1, -4);
    styr(v, drar ? {} : { z: -1 }, drar ? { z: -1 } : {}, 4.5);
    expect(v.hundar[van].z).toBeLessThan(-7);
    expect(isar(v)).toBeLessThan(H.langd + 0.6);
  }
});
test('datorns hund tar simtagen själv och kommer över reven med bara spaken', async () => {
  const v = await skapa();
  stall(v, 0, -2.4, -11), stall(v, 1, 2.4, -11);
  styr(v, { z: -1 }, { z: -1 }, 9, () => v.hundar.every((h) => h.z < -20));
  v.hundar.forEach((h) => expect(h.z).toBeLessThan(-20));
});

// ---------- Pusslen ----------
test('korken snörs bara åt när den stora håller emot och den lilla simmar varv, och sedan bär bubblorna över muren', async () => {
  const v = await skapa(vidSkal(0, ['draken'])), q = hav(v).revet.propp!, liten = v.med('skall') as H2, stor = (1 - liten) as H2, { ring, x, z } = q.p, par = (a: Tryck, c: Tryck): [Tryck, Tryck] => (liten ? [c, a] : [a, c]);
  const varv = (hall = 1): Tryck => { const h = v.hundar[liten], dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz), in_ = (1.8 - l) * 0.5; return { x: (hall * dz + dx * in_) / l, z: (-hall * dx + dz * in_) / l }; };
  const hem = () => (stall(v, stor, ring.x + 1.2, ring.z), stall(v, liten, x, z + 1.8));
  const simma = (sek: number, haller: boolean, hall = 1, till?: () => boolean) => { let n = 0; for (; n < sek * 60 && !till?.(); n++) { const [a, c] = par(varv(hall), { hallerFormaga: haller }); v.steg([{ ...STILLA, ...a }, { ...STILLA, ...c }]); } return n / 60; };
  // Ingen håller emot: slangen glider bara runt, hur många varv det än blir.
  hem();
  simma(5, false);
  expect([q.borta, q.snord]).toEqual([false, 0]);
  // Den stora håller emot, men den lilla simmar inte.
  hem();
  styr(v, ...par({}, { hallerFormaga: true }), 3);
  expect([v.hundar[stor].fast, q.borta, q.snord]).toEqual(['proppen', false, 0]);
  // Ett varv snör åt den en bit. Släpper den stora glider det av igen, men börjar de om går det lika bra åt andra hållet.
  hem();
  simma(6, true, 1, () => q.snord > 0.5);
  expect([q.borta, q.snord > 0.5]).toEqual([false, true]);
  const kvar = q.snord;
  styr(v, {}, {}, 0.5);
  // Ett kort släpp kostar bara lite, och efter en stund är allt borta.
  expect(kvar - q.snord).toBeLessThan(0.15);
  styr(v, {}, {}, 14);
  expect([q.borta, q.snord]).toEqual([false, 0]);
  hem();
  expect(simma(16, true, -1, () => q.borta)).toBeLessThan(13);
  expect(q.borta).toBe(true);
  // Den som bara ligger i bubblorna åker med upp och fram över muren.
  for (const i of [0, 1] as const) {
    stall(v, 0, -0.6, q.p.z), stall(v, 1, 0.6, q.p.z);
    styr(v, {}, {}, 9, () => v.hundar[i].z < PLATS.mur1 - 1);
    expect({ i, over: v.hundar[i].z < PLATS.mur1 - 1 }).toEqual({ i, over: true });
  }
});
test('jättemusslan öppnar sig bara när den stora håller emot och bubblan bär upp den lilla', async () => {
  const borja = async () => {
    const v = await skapa(skal(1)), q = hav(v).revet.jatte!, liten = v.med('skall') as H2, stor = (1 - liten) as H2, { ring, svamp } = q.p;
    // De kommer söderifrån, på var sin sida, så att slangen lägger sig under läppen.
    stall(v, stor, ring.x - 1.4, ring.z + 3.4), stall(v, liten, svamp.x + 1, svamp.z + 3.4);
    for (let n = 0; n < 130; n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[stor] = mot(v, stor, ring.x - 1.25, ring.z); s[liten] = mot(v, liten, svamp.x + 0.3, svamp.z + 0.8); v.steg(s); }
    return { v, q, liten, stor, par: (a: Tryck, c: Tryck): [Tryck, Tryck] => (liten ? [c, a] : [a, c]) };
  };
  // Den lilla åker upp, men ingen håller emot: slangen glider bara igenom.
  const ett = await borja();
  expect(hav(ett.v).simning.krok).toBe(ett.q.krok);
  let hogst = 0;
  styr(ett.v, {}, {}, 7, () => ((hogst = Math.max(hogst, ett.q.oppen)), false));
  expect([hogst < 0.2, ett.q.tom]).toEqual([true, false]);
  // Den stora är för tung för en bubbla.
  const { v, q, liten, stor } = ett, { svamp } = q.p;
  stall(v, stor, svamp.x + 0.3, svamp.z + 0.8), stall(v, liten, svamp.x + 1, svamp.z + 4);
  v.handelser.length = 0;
  styr(v, {}, {}, 5);
  expect([typer(v).includes('hav:lyfter'), typer(v).includes('hav:spricker')]).toEqual([false, true]);
  // Ihop öppnar de den, och sedan hittar datorns hundar vidare.
  const tva = await borja();
  expect(styr(tva.v, ...tva.par({}, { hallerFormaga: true }), 9, () => tva.q.tom)).toBeLessThan(9);
  expect(vidare(tva.v, 40, () => hav(tva.v).revet.bat!.loss)).toBeLessThan(40);
});
test('ankaret släpar bara när båda simmar framåt, och sköldpaddan lämnar öppningen', async () => {
  const v = (await spela({ till: (v) => hav(v).simning.krok?.id === 'ankaret', sekunder: 90 })).v, q = hav(v).revet.ankare!, z = q.z;
  for (const [a, c] of [[{ z: -1 }, {}], [{}, { z: -1 }], [{ z: 1 }, { z: 1 }]]) {
    if (hav(v).simning.krok !== q.krok) vidare(v, 12, () => hav(v).simning.krok === q.krok);
    const fore = q.z;
    styr(v, a, c, 1.2);
    expect(fore - q.z).toBeLessThan(0.35);
  }
  expect(q.los).toBe(false);
  // Datorns hundar håller jämna steg framför det, så att ingen dras bakåt in i ankaret.
  let kvar = 9;
  vidare(v, 12, () => hav(v).simning.krok === q.krok && v.hundar.every((h) => h.z < q.z - 1));
  expect(vidare(v, 25, () => ((kvar = Math.min(kvar, ...v.hundar.map((h) => q.z - h.z))), q.los))).toBeLessThan(25);
  expect(kvar).toBeGreaterThan(0.7);
  expect(z - q.z).toBeCloseTo(q.p.z - q.p.till, 0);
  expect(vidare(v, 15, () => v.hundar.every((h) => h.z < PLATS.padda - 3))).toBeLessThan(15);
});
test('roddbåten tippar om bara ena änden fylls, och flyter upp när båda är fulla', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(skal(1)), q = hav(v).revet.bat!, [x, z] = q.plats(i), van = i ? 0 : 1;
    stall(v, i, x, z), stall(v, van, x + (i ? 2 : -2), z + 3);
    const pust = (n: number) => ({ formaga: n % 24 === 0 ? 1 : 0 });
    expect([v.handling(i).typ, v.handling(van).typ]).toEqual(['egen', 'formaga']);
    styr(v, i ? {} : pust, i ? pust : {}, 6);
    // Den lutar åt rätt håll, och luften rinner ut igen.
    expect({ i, loss: q.loss, sned: Math.sign(q.lutning) === (q.ande(i) ? -1 : 1) }).toEqual({ i, loss: false, sned: true });
    styr(v, {}, {}, 2);
    expect(q.luft[q.ande(i)]).toBeCloseTo(H.pussel.batSkillnad, 1);
    expect(vidare(v, 12, () => q.fri)).toBeLessThan(12);
  }
});
test('ingen fastnar under kanten efter ballongen: bubblorna bär även den som trycker sent och styr snett', async () => {
  const losta = [...lostaFore(b, 2), 'uppblast'];
  for (const x0 of [-6, 0, 6]) for (const snett of [-0.4, 0, 0.4]) for (const takt of [35, 60, 90]) {
    const v = await skapa(vidSkal(2, losta));
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, x0 - 1, -189), stall(v, 1, x0 + 1, -188.5);
    let n = 0;
    for (; n < 60 * 8 && !v.hundar.every((h) => h.z < PLATS.mur2 - 2); n++) v.steg([0, 1].map((i) => ({ ...STILLA, x: snett + 0.3 * Math.sin(n / 40 + i), z: -1, hopp: (n + i * 17) % takt === 0 ? 1 : 0 })) as never);
    expect({ x0, snett, takt, over: n < 60 * 8 }).toEqual({ x0, snett, takt, over: true });
  }
  // Så länge nätet ligger kvar bär ingenting.
  const v = await skapa(vidSkal(2, lostaFore(b, 2)));
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, -1, -189), stall(v, 1, 1, -188.5);
  for (let n = 0; n < 60 * 8; n++) v.steg([0, 1].map((i) => ({ ...STILLA, z: -1, hopp: (n + i * 17) % 35 === 0 ? 1 : 0 })) as never);
  expect(v.hundar.every((h) => h.z > PLATS.mur2 + 1)).toBe(true);
});
test('man sjunker fort men simtagen bär lika högt som förut', async () => {
  const v = await skapa(vidSkal(2, lostaFore(b, 2)));
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, -1, -168), stall(v, 1, 1, -168);
  let hogst = 0, n = 0;
  styr(v, {}, {}, 0.5);
  styr(v, { hopp: 1 }, {}, 1 / 60);
  for (; n < 300 && !(n > 20 && v.hundar[0].y < 0.1); n++) v.steg([STILLA, STILLA]), (hogst = Math.max(hogst, v.hundar[0].y));
  expect(hogst).toBeGreaterThan(1.3);
  expect(n / 60).toBeLessThan(2.1);
});
test('den stora maneten kastar den lilla över muren, och slangen drar upp den stora', async () => {
  const v = await skapa(vidSkal(2, [...lostaFore(b, 2), 'uppblast'])), m = hav(v).plan.maneter.at(-1)!, liten = v.med('skall') as H2, stor = (1 - liten) as H2;
  stall(v, stor, m.x + 3.4, m.z + 1.5), stall(v, liten, m.x, m.z, m.y + 0.5);
  let hogst = 0;
  styr(v, {}, {}, 2.4, () => ((hogst = Math.max(hogst, v.hundar[liten].y)), false));
  // Lika högt som muren, fast den stora hänger kvar på botten i andra änden av slangen.
  expect(hogst).toBeGreaterThan(7);
  expect(vidare(v, 25, () => v.hundar.every((h) => h.z < PLATS.mur2 - 2))).toBeLessThan(25);
});

// ---------- Ubåten ----------
/** Båda sitter i ubåten och den är på väg. */
async function ombord() {
  const v = await skapa(skal(3)), u = hav(v).ubat!;
  UBATEN.ombord.forEach(([x, z], i) => stall(v, i as H2, x, z, 1.1));
  styr(v, {}, {}, 0.3);
  return { v, u };
}
test('man hoppar i ubåten med knappen, och den ger sig av först när båda sitter där', async () => {
  for (const forst of [0, 1] as const) {
    const { v, u } = await ombord(), andra = (1 - forst) as H2, tryck = (i: H2): [Tryck, Tryck] => (i ? [{}, { formaga: 1 }] : [{ formaga: 1 }, {}]);
    expect([v.handling(0), v.handling(1)]).toEqual([{ typ: 'egen', id: 'ubaten' }, { typ: 'egen', id: 'ubaten' }]);
    styr(v, ...tryck(forst), 1 / 60);
    styr(v, {}, {}, 2);
    expect([v.hundar[forst].ombord, v.hundar[andra].ombord, u.fas]).toEqual(['ubaten', '', 'vantar']);
    // Den som väntar ensam kommer ut igen med hoppknappen.
    styr(v, forst ? {} : { hopp: 1 }, forst ? { hopp: 1 } : {}, 1 / 60);
    expect(v.hundar[forst].ombord).toBe('');
    styr(v, {}, {}, 1.5);
    UBATEN.ombord.forEach(([x, z], i) => stall(v, i as H2, x, z, 1.1));
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    styr(v, {}, {}, 1.2);
    expect([u.fas, typer(v).includes('hav:lossa')]).toEqual(['start', true]);
  }
});
test('i vraket behövs båda: den stora styr och den lilla öppnar med ekolodet', async () => {
  for (const bara of ['skall', 'klibb'] as const) {
    const { v, u } = await ombord(), i = v.med(bara) as H2, k = new Kompis(true);
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    for (let n = 0; n < 60 * 40; n++) { const s = k.las(v, i); v.steg(i ? [STILLA, s] : [s, STILLA]); }
    // Den som bara styr står framför den första dörren. Den som bara lyser kommer sakta vidare, för den tuffar fram av sig själv.
    if (bara === 'klibb') expect([u.fas, u.punkt]).toEqual(['vraket', 0]);
    else expect(u.punkt).toBeGreaterThan(3);
    expect(vidare(v, 70, () => u.fas === 'klar')).toBeLessThan(70);
  }
});
test('ingen kan misslyckas i ubåten, hur man än styr och lyser', async () => {
  for (let fro = 1; fro <= 6; fro++) {
    const { v, u } = await ombord();
    let slump = fro * 7919;
    const r = () => (slump = (slump * 16807) % 2147483647) / 2147483647, vill: Tryck[] = [{}, {}];
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    for (let n = 0; n < 60 * 25; n++) {
      if (n % 40 === 0) vill.forEach((_, i) => { const a = r() * 6.28, l = r() > 0.2 ? 1 : 0; vill[i] = { x: Math.sin(a) * l, z: Math.cos(a) * l }; });
      v.steg([{ ...STILLA, ...vill[0], formaga: n % 50 === 0 ? 1 : 0 }, { ...STILLA, ...vill[1], formaga: n % 70 === 0 ? 1 : 0 }]);
      expect(Number.isFinite(u.pos.x + u.pos.y + u.pos.z)).toBe(true);
    }
    const tid = vidare(v, 80, () => u.fas === 'klar');
    expect({ fro, fas: u.fas, snabbt: tid < 80 }).toEqual({ fro, fas: 'klar', snabbt: true });
  }
});
test('ubåten glider in i öppningarna i stället för att haka i karmen, och går bara sakta åt fel håll', async () => {
  /** Ställer ubåten i vraket, på väg mot en viss punkt och med allt öppet dit. */
  const vidDorren = async (punkt: number, u0: number, v0: number) => {
    const { v, u } = await ombord(), stor = v.med('klibb') as H2;
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    styr(v, {}, {}, 5, () => u.fas === 'vraket');
    u.luckor.forEach((q, n) => n < 3 && Object.assign(q, { last: false, oppen: 1 }));
    Object.assign(u, { punkt, u: u0, v: v0, stim: 1, murana: 1 });
    Object.assign(u.kista, { u: -3.3, fart: 0 });
    return { v, u, kor: (s: Tryck, sek: number, till?: () => boolean) => styr(v, stor ? {} : s, stor ? s : {}, sek, till) };
  };
  // Rakt åt sidan, för högt upp eller för långt ner för öppningen.
  for (const [punkt, u0, v0, x, dorr] of [[8, 8.4, 9.5, -1, 6.6], [8, 8.4, 7.4, -1, 6.6], [12, -2.8, 9.5, -1, -4.6], [1, -9.4, 1.8, 1, -7.4]] as const) {
    // Också för den som styr snett, bort från öppningen: då leder karmen in den.
    for (const z of [0, v0 > 4 && v0 < 8 ? 0.6 : v0 > 8 ? -0.6 : 0.6]) {
      const { u, kor } = await vidDorren(punkt, u0, v0), forbi = () => (u.u - dorr) * x > 0;
      const tid = kor({ x, z }, 3.5, forbi);
      expect({ punkt, v0, z, inne: tid < 3.5 }).toEqual({ punkt, v0, z, inne: true });
    }
  }
  const { u, kor } = await vidDorren(4, 5, 3), bort = u.u;
  kor({ x: -1 }, 1.2);
  expect(bort - u.u).toBeLessThan(1.7);
});
test('färden tar ungefär en minut också för den som styr slarvigt', async () => {
  for (const slarvig of ['klibb', 'skall'] as const) for (let fro = 1; fro <= 4; fro++) {
    const { v, u } = await ombord(), k = [new Kompis(true), new Kompis(true)], i = v.med(slarvig);
    let slump = fro * 7919, n = 0, vill: Tryck = {};
    const r = () => (slump = (slump * 16807) % 2147483647) / 2147483647;
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    // Var tredje sekund går åt till att trycka hur som helst, oftast framåt.
    for (; n < 60 * 80 && u.fas !== 'klar'; n++) {
      if (n % 60 === 0) vill = { x: (r() - 0.5) * 1.6, z: r() > 0.7 ? 1 : -1 };
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
      if (n % 540 < 180) s[i] = { ...STILLA, ...vill };
      v.steg(s);
    }
    expect({ slarvig, fro, snabbt: n / 60 < 66 }).toEqual({ slarvig, fro, snabbt: true });
  }
});
test('båda har något att göra hela tiden i vraket, och de kommer ut i sista stund', async () => {
  let nr = 0, ute = 0;
  const gjort: Record<string, number[]> = { liten: [], stor: [] }, r = await spela({ sparat: skal(3), varje: (v) => {
    nr++;
    const u = hav(v).ubat!, liten = v.med('skall');
    for (const h of v.handelser.splice(0)) {
      if (h.typ === ('hav:lossa' as string)) gjort.liten.push(nr / 60), gjort.stor.push(nr / 60);
      if (/^hav:(lucka|stim|murana|blackfisk|lykta)$/.test(h.typ) || (h.typ === ('hav:tat' as string) && h.hund === liten)) gjort.liten.push(nr / 60);
      if (h.typ === ('hav:ute' as string)) (ute = u.glid.t), gjort.liten.push(nr / 60);
    }
  } });
  expect(r.v.klar).toBe(true);
  const langst = Math.max(...gjort.liten.slice(1).map((t, n) => t - gjort.liten[n]));
  expect(langst).toBeLessThan(9);
  // Vraket har redan börjat glida ner i djupet när ubåten är ute.
  expect(ute).toBeGreaterThan(1.2);
  expect(ute).toBeLessThan(5);
});
test('lampan stannar där den lilla riktade den, och vrider sig bara när den lilla styr', async () => {
  const { v, u } = await ombord(), liten = v.med('skall'), styrt = (l: Tryck, k: Tryck, sek: number) => styr(v, liten ? k : l, liten ? l : k, sek);
  styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
  styr(v, {}, {}, 5, () => u.fas === 'vraket');
  styrt({ z: -1 }, {}, 0.7);
  expect(u.lampa).toBeCloseTo(Math.PI / 2, 1);
  const dar = u.lampa;
  // Den stora kör hit och dit, men ljuset ligger kvar.
  styrt({}, { x: -1 }, 1.2), styrt({}, { x: 1 }, 1.2);
  expect(u.lampa).toBe(dar);
  // Ett halvt varv tar ungefär en halv sekund: fort nog att hinna, och lugnt nog att kunna sikta.
  styrt({ z: 1 }, {}, 0.3);
  expect(Math.abs(u.lampa - dar)).toBeLessThan(2);
  styrt({ z: 1 }, {}, 0.8);
  expect(u.lampa).toBeCloseTo(-Math.PI / 2, 1);
});
test('pilen i mörkret syns bara när de har varit vilse en stund, och då hjälper motorn till', async () => {
  // Hur länge räknaren hinner gå i vraket när spelaren kör själv, och när den inte gör någonting.
  const langst = async (kor: boolean) => {
    const { v, u } = await ombord(), k = [new Kompis(), new Kompis()], stor = v.med('klibb'), jag = new Kompis(true);
    v.ensam = stor;
    let mest = 0, tid = 0;
    for (; tid < 120 && u.fas !== 'upp'; tid += 1 / 60) {
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
      s[stor] = u.fas !== 'vraket' || kor ? jag.las(v, stor) : STILLA;
      v.steg(s);
      if (u.fas === 'vraket') mest = Math.max(mest, u.vilse);
    }
    return { mest, tid };
  };
  const [van, stilla] = [await langst(true), await langst(false)];
  expect(van.mest).toBeLessThan(H.ubat.vilse.efter);
  expect(stilla.mest).toBeGreaterThan(H.ubat.vilse.efter);
  // Även den som inte rör spaken kommer ut till slut.
  expect(stilla.tid).toBeLessThan(90);
  expect(van.tid).toBeLessThan(50);
});
test('datorns stora hund kör fort när spelaren lyser på vägen, och trevar sig fram när det är mörkt', async () => {
  const kor = async (mot: number, till: number) => {
    const { v, u } = await ombord(), k = new Kompis(), stor = v.med('klibb'), liten = v.med('skall');
    v.ensam = liten;
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    styr(v, {}, {}, 5, () => u.fas === 'vraket');
    Object.assign(u.luckor[0], { last: false, oppen: 1 });
    Object.assign(u, { stim: 1, murana: 1, punkt: 5, u: 3.4, v: 3, lampa: mot });
    v.steg([STILLA, STILLA]);
    let n = 0;
    for (; n < 600 && u.u < till; n++) { const s = [STILLA, STILLA] as [Styrning, Styrning]; s[stor] = k.las(v, stor); u.lampa = mot; v.steg(s); }
    return n / 60;
  };
  // Den första sekunden kör den på ändå, sedan trevar den sig fram långsammare. Den stannar aldrig helt.
  const [rakt, bort] = [await kor(0, 10), await kor(Math.PI / 2, 10)];
  expect(rakt).toBeLessThan(5);
  expect(bort).toBeGreaterThan(rakt * 1.3);
  expect(bort).toBeLessThan(10);
});
test('stimmet minns ljuset, så att det räcker att svepa över det några gånger', async () => {
  const { v, u } = await ombord(), liten = v.med('skall'), lys = (s: Tryck, sek: number) => styr(v, liten ? {} : s, liten ? s : {}, sek);
  styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
  styr(v, {}, {}, 5, () => u.fas === 'vraket');
  Object.assign(u.luckor[0], { last: false, oppen: 1 });
  Object.assign(u, { punkt: 2, u: -2.6, v: 3 });
  lys({ x: 1 }, 0.8);
  expect(u.stim).toBeGreaterThan(0.2);
  expect(u.stim).toBeLessThan(1);
  for (let n = 0; n < 2; n++) lys({ z: -1 }, 3), lys({ x: 1 }, 0.8);
  expect(u.stim).toBe(1);
});
test('den som styr uppåt hela vägen kommer lite före, men får ändå se valen och lyktorna', async () => {
  const uppat = async (z: number) => {
    const { v, u } = await ombord(), k = [new Kompis(true), new Kompis(true)], stor = v.med('klibb');
    let tid = 0;
    styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
    for (let n = 0; n < 60 * 70 && u.fas !== 'ytan'; n++) {
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
      if (u.fas === 'upp') (tid += 1 / 60), z && (s[stor] = { ...STILLA, z });
      v.steg(s);
    }
    return { tid, tanda: u.lyktor.filter((q) => q >= 1).length };
  };
  const [rakt, fort] = [await uppat(0), await uppat(-1)];
  expect(fort.tid).toBeLessThan(rakt.tid);
  expect(fort.tid).toBeGreaterThan(9);
  expect(fort.tanda).toBeGreaterThan(5);
});
test('en läcka tätas av den som sitter närmast, och läker annars av sig själv', async () => {
  const { v, u } = await ombord(), k = [new Kompis(true), new Kompis(true)];
  styr(v, { formaga: 1 }, { formaga: 1 }, 1 / 60);
  for (let n = 0; n < 60 * 40 && !u.lackor.length; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  const [q] = u.lackor, van = (1 - q.vem) as H2, tryck = (i: H2): [Tryck, Tryck] => (i ? [{}, { formaga: 1 }] : [{ formaga: 1 }, {}]);
  styr(v, {}, {}, 0.1);
  styr(v, ...tryck(van), 1 / 60);
  expect(u.lackor.length).toBe(1);
  styr(v, {}, {}, H.ubat.lackTid);
  expect(u.lackor.length).toBe(0);
});

// ---------- Slutet ----------
test('på sandbanken går hundarna som vanligt, och ingen kommer tillbaka ner i vattnet', async () => {
  const v = await skapa(skal(4));
  v.auto[0] = v.auto[1] = false;
  styr(v, {}, {}, 0.5);
  v.hundar.forEach((h) => expect(h.y).toBeCloseTo(BANK.topp, 1));
  // Ett vanligt hopp, inget simtag.
  let hogst = 0;
  styr(v, (n) => ({ hopp: n === 1 ? 1 : 0 }), {}, 1.5, () => ((hogst = Math.max(hogst, v.hundar[0].y - BANK.topp)), false));
  expect(hogst).toBeGreaterThan(0.6);
  expect(v.hundar[0].y).toBeCloseTo(BANK.topp, 1);
  for (const s of [{ z: 1 }, { z: 1, x: 1 }, { z: 1, x: -1 }]) {
    styr(v, (n) => ({ ...s, hopp: n % 40 === 0 ? 1 : 0 }), (n) => ({ ...s, hopp: n % 40 === 20 ? 1 : 0 }), 4);
    v.hundar.forEach((h) => expect([h.z < BANK.z0, h.y > BANK.topp - 0.1]).toEqual([true, true]));
  }
  const hande: string[] = [];
  vidare(v, 20, () => (hande.push(...v.handelser.splice(0).map((h) => h.typ).filter((t) => t === 'sak' || t === 'yl')), v.klar));
  expect([v.klar, hande]).toEqual([true, ['sak', 'yl']]);
});

// ---------- Hyssen ----------
test('blåsfisken blåser upp sig av ett skall, och tången fastnar på hjälmen som en peruk', async () => {
  const v = await skapa(), y = hav(v).revet.hyss!, liten = v.med('skall') as H2, stor = (1 - liten) as H2, [fx, , fz] = y.plan.blasfiskar[0], t = y.plan.tang[0];
  stall(v, liten, fx + 2, fz), stall(v, stor, fx + 4, fz);
  styr(v, liten ? {} : { formaga: 1 }, liten ? { formaga: 1 } : {}, 1 / 60);
  expect([y.blas[0] < 0.1, typer(v).includes('hav:blas')]).toEqual([true, true]);
  for (const i of [0, 1] as const) {
    stall(v, i, t.x, t.z + 2.4), stall(v, i ? 0 : 1, t.x + 2.6, t.z + 2.4);
    styr(v, i ? {} : { z: -1 }, i ? { z: -1 } : {}, 1.4);
    expect({ i, peruk: y.peruk[i] > 1, van: y.peruk[i ? 0 : 1] }).toMatchObject({ i, peruk: true });
    styr(v, {}, {}, H.hyss.perukTid + 0.5);
    expect(y.peruk).toEqual([0, 0]);
  }
});
test('krabban åker med på slangen bara när båda simmar förbi på var sin sida', async () => {
  const { x, z } = b.egna!.pussel ? hav(await skapa()).plan.hyss!.krabbor[0] : { x: 0, z: 0 };
  for (const [ax, bx, aker] of [[-1.6, 1.6, true], [1.2, 2.8, false]] as const) {
    const v = await skapa(vidSkal(1, [...lostaFore(b, 1), 'baten'])), q = hav(v).revet.hyss!.krabbor[0];
    stall(v, 0, x + ax, z + 2.5), stall(v, 1, x + bx, z + 2.5);
    styr(v, {}, {}, 1.2);
    styr(v, { z: -1 }, { z: -1 }, 1.4);
    expect({ aker, lage: q.lage }).toEqual({ aker, lage: aker ? 'aker' : 'sitter' });
    if (!aker) continue;
    styr(v, {}, {}, H.hyss.krabbTid + H.hyss.krabbHem + 1);
    expect(q.lage).toBe('sitter');
  }
});
test('inget hyss ligger i vägen för ett pussel, och knappen gör bara något eget vid båten, rockan och ubåten', async () => {
  const v = await skapa(), p = hav(v).plan, viktigt = [p.propp!, p.ankare!, p.jatte!, p.bat!, p.rocka!, ...p.snackor, ...b.skalar.map((s) => ({ x: skalX(s), z: s.z })), b.sak!];
  for (const q of [...p.hyss!.blasfiskar.map(([x, , z]) => ({ x, z, luft: 4 })), ...p.hyss!.krabbor.map((k) => ({ ...k, luft: 4 })), ...p.hyss!.tang.map((k) => ({ ...k, luft: 3 }))]) for (const w of viktigt) expect({ q, w: [w.x, w.z], ok: Math.hypot(q.x - w.x, q.z - w.z) > q.luft }).toMatchObject({ ok: true });
  for (let z = 2; z > -529; z -= 3) for (const x of [-9, -3, 0, 3, 9]) {
    stall(v, 0, x, z);
    const { typ } = v.handling(0), nara = Math.abs(z - p.bat!.z) < 4 || Math.abs(z - p.rocka!.z) < 4 || Math.abs(z - UBATEN.z) < 6;
    if (!nara) expect({ x, z, typ }).toEqual({ x, z, typ: 'formaga' });
  }
});

// ---------- Inget kan låsa sig ----------
test('hur man än simmar runt går det alltid att komma vidare', async () => {
  for (const n of [0, 1, 2, 3]) for (let fro = 1; fro <= 4; fro++) {
    const v = await skapa(skal(n));
    let slump = fro * 104729 + n * 31;
    const r = () => (slump = (slump * 16807) % 2147483647) / 2147483647, vill: Tryck[] = [{}, {}];
    // Tjugo sekunder på måfå, mest framåt.
    for (let k = 0; k < 60 * 20; k++) {
      vill.forEach((_, i) => { if ((k + i * 17) % 34 === 0) { const a = Math.PI + (r() - 0.5) * 5; vill[i] = { x: Math.sin(a), z: Math.cos(a), hallerFormaga: r() > 0.6 }; } });
      v.steg([0, 1].map((i) => ({ ...STILLA, ...vill[i], hopp: r() > 0.97 ? 1 : 0, formaga: r() > 0.985 ? 1 : 0 })) as [Styrning, Styrning]);
    }
    const tid = vidare(v, 155, () => v.skal > n);
    expect({ n, fro, skal: v.skal > n, tid: tid < 155, moment: tid < 155 ? '' : v.moment()?.id, lage: tid < 155 ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map((q) => +q.toFixed(1))) }).toEqual({ n, fro, skal: true, tid: true, moment: '', lage: 0 });
  }
});
test('har bara den ena kommit över en mur hittar de ändå ihop igen', async () => {
  const klart = ['draken', 'proppen', 'ankaret', 'baten', 'snacka0', 'snacka1', 'snacka2'], hinder: [string, number, number, number][] = [['muren', 0, PLATS.mur1, 2], ['öppningen', 0, PLATS.padda, 3], ['nätet', 1, PLATS.bat, 3], ['porten', 1, PLATS.port, 6], ['maneten', 2, PLATS.mur2, 6]];
  for (const [vad, n, z, losta] of hinder) for (const forst of [0, 1] as const) {
    const v = await skapa(vidSkal(n, klart.slice(0, losta))), van = (1 - forst) as H2;
    nere(v, forst, 0.8, z - 3), nere(v, van, -0.8, z + 3.4);
    const tid = vidare(v, 45, () => v.hundar.every((h) => h.z < z - 2.4) || v.skal > n);
    expect({ vad, forst, over: tid < 45 }).toEqual({ vad, forst, over: true });
    // Den som blir kvar behöver inte göra något alls: slangen drar den över.
    const w = await skapa(vidSkal(n, klart.slice(0, losta)));
    w.auto[0] = w.auto[1] = false;
    nere(w, forst, 0.8, z - 3), nere(w, van, -0.8, z + 3.4);
    styr(w, forst ? {} : { z: -1 }, forst ? { z: -1 } : {}, 14, () => w.hundar[van].z < z - 2);
    expect({ vad, van, med: w.hundar[van].z < z - 2 }).toEqual({ vad, van, med: true });
  }
});
test('slangen lyfter ingen över en mur som båda är framför, och aldrig högre än kanten', async () => {
  const fall: [number, string[], number][] = [[0, [], PLATS.mur1], [0, ['proppen'], PLATS.padda], [1, [], PLATS.bat], [2, [], PLATS.mur2]];
  for (const [n, losta, z] of fall) for (const mitt of [-5, 0, 6]) {
    const v = await skapa(vidSkal(n, [...lostaFore(b, n), ...losta])), tag = (x: number) => (k: number) => ({ x, z: -1, hopp: k % 24 === 0 ? 1 : 0 });
    let hogst = 0;
    stall(v, 0, mitt - 2.3, z + 3.6), stall(v, 1, mitt + 2.3, z + 3.6);
    // Isär så att slangen är spänd hela tiden, och rakt mot muren.
    styr(v, tag(-0.5), tag(0.5), 20, () => ((hogst = Math.max(hogst, ...v.hundar.map((h) => h.y))), false));
    expect({ z, mitt, over: v.hundar.some((h) => h.z < z - 1), hogst: hogst < 7 }).toEqual({ z, mitt, over: false, hogst: true });
  }
  // Hänger den ena lägre lyfts den bara i höjd med vännen, inte upp på muren.
  for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(0, ['proppen'])), van = (1 - i) as H2, tag = (k: number) => ({ x: -0.1, z: -1, hopp: k % 24 === 0 ? 1 : 0 }), hang = { x: -0.5, z: -0.8 };
    let hogst = 0;
    v.auto[0] = v.auto[1] = false;
    stall(v, i, -2.9, PLATS.padda + 1.4, 5.2), stall(v, van, -7.7, PLATS.padda + 2.9, 5.3);
    styr(v, i ? tag : hang, i ? hang : tag, 8, () => ((hogst = Math.max(hogst, v.hundar[i].y)), false));
    expect({ i, hogst: hogst < 5.8 }).toEqual({ i, hogst: true });
  }
});
test('längs en slät vägg lyfter slangen ingen, och ingen hamnar bakom vraket', async () => {
  // Vägen fram är stängd, och de simmar isär så att slangen spänns. Där finns ingen kant att komma över.
  for (const [vad, n, [x0, z0], a, c, takt] of [
    ['vraket', 3, [0, -644], { x: -0.7, z: -1 }, { x: 0.7, z: -1 }, 26],
    ['banans kant', 0, [13, -7], { x: 1, z: -0.7 }, { x: 1, z: 0.7 }, 60],
  ] as const) {
    const v = await skapa(skal(n)), langs = vad === 'vraket' ? [2.3, 0] : [0, 2.3];
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, x0 - langs[0], z0 - langs[1]), stall(v, 1, x0 + langs[0], z0 + langs[1]);
    let hogst = 0;
    const tag = (s: Tryck) => (k: number): Tryck => ({ ...s, hopp: k % takt === 0 ? 1 : 0 });
    styr(v, tag(a), tag(c), 15, () => ((hogst = Math.max(hogst, ...v.hundar.map((h) => h.y))), false));
    expect({ vad, lagom: hogst < 6.6 }).toEqual({ vad, lagom: true });
    v.hundar.forEach((h) => expect(h.z).toBeGreaterThan(UBATEN.z - 2));
  }
});
test('avgrunden till höger om vraket går inte att simma ut över, och ingen fastnar vid kanten', async () => {
  const kant = UBATEN.z - 3 + 4.5 + 5.7; // väggens framsida
  for (const [vad, [x0, x1], sida, takt] of [['rakt mot', [6, 9], 0, 0], ['rakt mot, med simtag', [11, 7], 0, 26], ['längs den utåt', [0.5, 2.5], 1, 26], ['längs den inåt', [14, 12], -1, 26], ['isär vid hörnet', [5, 2], 0.7, 40]] as const) {
    const v = await skapa(skal(3));
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, x0, kant + 4), stall(v, 1, x1, kant + 4.6);
    let langst = Infinity, ute = 0;
    const tag = (i: H2) => (k: number): Tryck => ({ x: vad === 'isär vid hörnet' ? (i ? -sida : sida) : sida, z: -1, hopp: takt && k % takt === 0 ? k / takt + 1 : 0 });
    styr(v, tag(0), tag(1), 14, () => {
      for (const h of v.hundar) if (h.x > 4.2) (langst = Math.min(langst, h.z)), (ute = Math.max(ute, h.x));
      return false;
    });
    expect({ vad, framme: langst < kant + 1.2, stopp: langst > kant - 0.1, inne: ute < 16 }).toEqual({ vad, framme: true, stopp: true, inne: true });
    // Därifrån hittar de fram till ubåten av sig själva.
    const tid = vidare(v, 40, () => v.hundar.every((h) => h.ombord));
    expect({ vad, ombord: v.hundar.map((h) => !!h.ombord), snabbt: tid < 25 }).toEqual({ vad, ombord: [true, true], snabbt: true });
  }
});
test('är båda förbi en mur räknas det som öppnar den som löst', async () => {
  for (const [n, z, id] of [[0, PLATS.mur1, 'proppen'], [0, PLATS.padda, 'ankaret'], [1, PLATS.bat, 'baten'], [1, PLATS.port, 'snacka0']] as const) {
    const v = await skapa(vidSkal(n, lostaFore(b, n)));
    nere(v, 0, -1, z - 4), nere(v, 1, 1, z - 4);
    v.steg([STILLA, STILLA]);
    const nu = b.moment.indexOf(v.moment()!);
    expect({ id, vidare: nu > b.moment.findIndex((m) => m.id === id) }).toEqual({ id, vidare: true });
    expect({ id, skal: vidare(v, 90, () => v.skal > n) < 90 }).toEqual({ id, skal: true });
  }
});
test('datorns hund ger sig när spelaren vill vidare och slangen är spänd', async () => {
  for (const dator of [0, 1] as const) {
    const v = await skapa(skal(1)), ai = new Kompis(), jag = (1 - dator) as H2, { jatte } = hav(v).plan;
    v.auto[jag] = false;
    // Spelaren stannar till vid jättemusslan, så att datorns hund vill dit. Sedan vill spelaren till båten.
    stall(v, jag, jatte!.x + 3.4, jatte!.z + 0.6), stall(v, dator, jatte!.x + 1.6, jatte!.z + 2.6);
    const steg = (s: Tryck) => { const d = ai.las(v, dator); v.steg(jag ? [d, { ...STILLA, ...s }] : [{ ...STILLA, ...s }, d]); };
    for (let n = 0; n < 60 * 4; n++) steg({});
    let n = 0;
    for (; n < 60 * 7 && v.hundar[jag].x < 1; n++) steg({ x: 0.95, z: -0.3 });
    expect({ dator, framme: n < 60 * 7 }).toEqual({ dator, framme: true });
  }
});
/** Slangen ligger runt en krok, med en hund på var sida. */
const hakad = async (n: number, losta: string[], kroken: (r: Havet['revet']) => Krok) => {
  const v = await skapa(vidSkal(n, [...lostaFore(b, n), 'draken', ...losta])), k = kroken(hav(v).revet), { simning } = hav(v);
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, k.x - k.r - 1.4, k.z + 1.6), stall(v, 1, k.x + k.r + 1.4, k.z + 1.6);
  styr(v, {}, {}, 0.3);
  styr(v, { z: -1 }, { z: -1 }, 3, () => simning.krok === k);
  expect(simning.krok?.id).toBe(k.id);
  return { v, k, simning };
};
test('vill båda åt samma håll glider slangen av det den ligger runt, men den som drar rätt tappar den inte', async () => {
  const korken = () => hakad(0, [], (r) => r.propp!.krok), musslan = () => hakad(1, [], (r) => r.jatte!.krok);
  for (const bygg of [korken, musslan]) for (const x of [-1, 1]) {
    const { v, k, simning } = await bygg(), mitt = () => (v.hundar[0].x + v.hundar[1].x) / 2, fore = mitt();
    const tid = styr(v, { x }, { x }, 4, () => simning.krok !== k);
    styr(v, { x }, { x }, 3);
    expect({ k: k.id, x, av: tid < 2.5, bort: (mitt() - fore) * x > 2.5 }).toEqual({ k: k.id, x, av: true, bort: true });
  }
  // Framåt håller ankaret emot hur länge som helst, för dit ska de dra. De andra får man simma ifrån. Bakom musslan står svampen i vägen, så där är det åt sidan som gäller.
  const ankaret = () => hakad(0, ['proppen'], (r) => r.ankare!.krok);
  for (const [bygg, haller] of [[ankaret, true], [korken, false]] as const) {
    const { v, k, simning } = await bygg(), a = hav(v).revet.ankare!;
    styr(v, { z: -1 }, { z: -1 }, 9, () => simning.krok !== k || (k === a.krok && a.los));
    expect({ k: k.id, haller: simning.krok === k || (k === a.krok && a.los) }).toEqual({ k: k.id, haller });
  }
});
test('slangen fladdrar inte av och på när den ligger precis an', async () => {
  const { v, k, simning } = await hakad(0, [], (r) => r.propp!.krok);
  let hakar = 0;
  // Den ena är kvar framför pelaren och den andra förbi. Den bakre simmar undan när slangen hakar i, och tillbaka när den släpper.
  stall(v, 0, k.x - 0.5, k.z + 1.6), stall(v, 1, k.x + 1.7, k.z - 2.8);
  styr(v, () => (simning.krok === k ? { x: 0.5, z: 0.9 } : { x: -0.9, z: 0.4 }), { x: 0.45, z: -0.9 }, 5, () => { hakar += typer(v).filter((t) => t === 'hav:hakar').length; v.handelser.length = 0; return false; });
  expect(hakar).toBeLessThan(12);
});
test('vid muren hänger ingen kvar under kanten, och datorns hund hittar tillbaka till bubblorna', async () => {
  // Muren buktar, så platserna räknas från dess egen framsida.
  const klart = vidSkal(0, ['proppen']), over = (v: Varld) => v.hundar.some((h) => h.z < PLATS.mur1 - 1), foten = (x: number) => framkant(VALLAR[0], x) + 0.4;
  for (const s of [-1, 1]) {
    // Den ena är lågt i bubblorna och den andra en slanglängd bort, och båda vill snett framåt.
    const v = await skapa(klart), tag = (n: number) => ({ x: -0.9 * s, z: -0.4, hopp: n % 26 === 0 ? 1 : 0 });
    stall(v, 0, 6.1 * s, foten(6.1 * s), 5.2), stall(v, 1, 1.2 * s, foten(1.2 * s) + 0.2, 5.4);
    expect({ s, over: styr(v, tag, tag, 7, () => over(v)) < 7 }).toEqual({ s, over: true });
    // Två datorhundar som står långt ut vid murens fot.
    const w = await skapa(klart);
    stall(w, 0, 8 * s, foten(8 * s)), stall(w, 1, 6 * s, foten(6 * s));
    expect({ s, vidare: vidare(w, 14, () => w.hundar.every((h) => h.z < PLATS.mur1 - 3)) < 14 }).toEqual({ s, vidare: true });
  }
});
test('datorns hund följer med när spelaren simmar åt fel håll, och kommer tillbaka till pusslet', async () => {
  for (const dator of [0, 1] as const) {
    const v = await skapa(skal(1)), ai = new Kompis(), jag = new Kompis(true), i = (1 - dator) as H2;
    v.auto[0] = v.auto[1] = false;
    const steg = (s: Styrning) => { const d = ai.las(v, dator); v.steg(i ? [d, s] : [s, d]); };
    // Fram till båten, och sedan rakt bort från den igen.
    for (let n = 0; n < 60 * 9; n++) steg({ ...STILLA, ...mot(v, i, hav(v).revet.bat!.plats(i)[0], PLATS.bat + 2) , hopp: n % 40 === 0 ? 1 : 0 });
    for (let n = 0; n < 60 * 3; n++) steg({ ...STILLA, z: 1, x: 0.3 });
    expect({ dator, foljer: isar(v) < H.langd + 0.6 && v.hundar[dator].z > PLATS.bat + 5 }).toEqual({ dator, foljer: true });
    for (let n = 0; n < 60 * 25 && !hav(v).revet.bat!.loss; n++) steg(jag.las(v, i));
    expect({ dator, loss: hav(v).revet.bat!.loss }).toEqual({ dator, loss: true });
  }
});

// ---------- Ljudet ----------
test('det som står på botten går inte att stå i: kropparna är där sakerna syns', async () => {
  const v = await skapa(skal(1)), p = hav(v).plan, H_ = p.haj!, L = lostaFore(b, 3);
  // Plats, och hur högt det syns där. Den lilla släpps uppifrån och ska bli liggande på saken, inte i den.
  const saker = (o: 'fore' | 'efter'): [string, number, number, number][] => o === 'fore' ? [
    ['musslan', p.jatte!.x, p.jatte!.z, 1.3], ['svampen', p.jatte!.svamp.x, p.jatte!.svamp.z, 0.45], ...[p.jatte!].map((q): [string, number, number, number] => { const [x, z] = stenplats(q.ring, q); return ['musslans sten', x, z, 0.5]; }),
    ...p.snackor.filter((q) => q.slag !== 'rymling').map((q): [string, number, number, number] => [q.id, q.x, q.z, q.y + 0.8]), ...p.lockbeten.map(([x, y, z], i): [string, number, number, number] => [`lockbete ${i}`, x, z, y + 0.8]),
  ] : [
    ...H_.lurar.flatMap((q, i): [string, number, number, number][] => [[`tratt ${i}`, q.tratt.x - Math.sin(q.tratt.vrid) * 0.35, q.tratt.z - Math.cos(q.tratt.vrid) * 0.35, 1.8], [`munstycke ${i}`, q.mun[0], q.mun[1], 0.6]]),
  ];
  const fel: unknown[] = [];
  for (const o of ['fore', 'efter'] as const) {
    const w = o === 'fore' ? v : await skapa(vidSkal(2, L));
    // Nere i ravinen kommer ingen högre än en bit över botten, men här släpps de.
    for (const [namn, x, z, topp] of saker(o)) {
      stall(w, 0, x, z, topp + 0.5), stall(w, 1, x + 1.2, z, topp + 0.5);
      let lagst = 99;
      for (let n = 0; n < 40; n++) w.steg([STILLA, STILLA]), (lagst = Math.min(lagst, Math.hypot(w.hundar[0].x - x, w.hundar[0].z - z) < 0.2 ? w.hundar[0].y : 99));
      if (lagst < topp - 0.12) fel.push([namn, topp, +lagst.toFixed(2)]);
    }
  }
  expect(fel).toEqual([]);
  // Portens skal är höga väggar när de har slagit upp sig. Den som simmar rakt mot dem kommer inte in i dem.
  const w = await skapa(vidSkal(2, L));
  for (const q of p.skalen!) for (const sida of [1, -1]) {
    stall(w, 0, q.x, q.z + sida * 3.2, 1.5), stall(w, 1, q.x + sida * 1.2, q.z + sida * 4, 1.5);
    for (let n = 0; n < 90; n++) w.steg([{ ...STILLA, z: -sida }, STILLA]), expect(Math.abs(w.hundar[0].x - q.x) < q.b / 2 && Math.abs(w.hundar[0].z - q.z) < q.d / 2).toBe(false);
  }
  // Stenarna och korallerna är block i banan med samma mått som bilden läser, och inget av dem står i vägen för en vattenskål.
  for (const q of b.block.filter((q) => 'slag' in q)) for (const s of b.skalar) expect(Math.hypot(q.x - skalX(s), q.z - s.z)).toBeGreaterThan(q.b / 2 + 1.2);
});
test('allt som händer i havet hörs', async () => {
  const regler = import.meta.glob('../src/regler/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>, { havsljud, HAVSLJUD } = await import('../src/spelskarm/havsljud');
  const alla = new Set(Object.values(regler).flatMap((kod) => [...kod.matchAll(/hand\('hav:([a-z]+)'/g)].map((m) => m[1])));
  expect(alla.size).toBeGreaterThan(30);
  expect([...alla].filter((t) => !HAVSLJUD.includes(t))).toEqual([]);
  for (const t of alla) for (const nr of [0, 1, 2, 3, 5]) for (const liten of [true, false]) havsljud({ typ: `hav:${t}`, x: 0, y: 1, z: 0, nr }, liten, true);
});

test('inspelningarna i havet finns, och de hämtas när kapitlet byggs', async () => {
  const { KAPITLETS } = await import('../src/spelskarm/inspelat'), filer = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  const koden = Object.values(import.meta.glob(['../src/spelskarm/havsljud.ts', '../src/spelskarm/hajljud.ts', '../src/spelskarm/dyket.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const namn = [...new Set([...koden.matchAll(/(?:\[|dovt\(|spela\(|runt\()'([a-z-]+)', (?:[\d.({]|styrka|slump)/g)].map((m) => m[1]))], andras = new Set(Object.entries(KAPITLETS).filter(([m]) => m !== 'hav').flatMap(([, n]) => n));
  expect(namn.length).toBeGreaterThan(30);
  expect(namn.filter((n) => !filer.has(n))).toEqual([]);
  // Det som ett annat kapitel har för sig självt måste också stå i havets rad.
  expect(namn.filter((n) => andras.has(n) && !KAPITLETS.hav.includes(n))).toEqual([]);
  expect(KAPITLETS.hav.filter((n) => !namn.includes(n))).toEqual([]);
});
test('har strömmen tagit den lilla långt ut tar den stora tag i stenen ändå', async () => {
  // Så här stod de när Kåda hade simmat över strömmen ensam: slangen var för spänd för att någon skulle komma någonstans.
  const v = await skapa(), D = hav(v).revet.draken!, [x, z] = [D.nu!.p.sten.x, D.nu!.p.sten.z];
  v.ensam = 1;
  const k = [new Kompis(), new Kompis(true)];
  stall(v, 0, x + 6.3, z + 2.7, 1.7), stall(v, 1, x + 1.7, z + 0.8, 1.9);
  let n = 0;
  for (; n < 60 * 20 && !D.strommar[0].klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(D.strommar[0].klar).toBe(true);
});
test('ingen simmar tillbaka in i springan där hajen sitter fast', async () => {
  for (const x of [0, 2.9]) {
    const v = await skapa(skal(3));
    [0, 1].forEach((i) => stall(v, i as H2, x + i, PLATS.springa - 8));
    let langst = -999;
    for (let n = 0; n < 60 * 15; n++) {
      v.steg([0, 1].map(() => ({ ...STILLA, z: 1, hopp: n % 26 === 0 ? 1 : 0 })) as unknown as [Styrning, Styrning]);
      langst = Math.max(langst, ...v.hundar.map((h) => h.z));
    }
    expect({ x, forbi: langst > PLATS.springa - 1 }).toEqual({ x, forbi: false });
    expect(vidare(v, 90, () => !!hav(v).ubat?.framme)).toBeLessThan(90);
  }
});
