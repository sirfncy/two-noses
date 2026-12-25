import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Mörkret i bokskogen: ljuset som hundarna bär med sig, och den första mörka biten mellan porten och bäcken. */
const { skapa, spela, vidSkal } = spelare(bokskogen);
const [LITEN, STOR] = [0, 1] as const;
const { mork: M, lykta: L } = INST.skog, { natt: N, VALLAR } = SKOGEN;
const fore = (id: string) => { const p = bokskogen.egna!.pussel; return p.slice(0, p.findIndex((q) => q.id === id)).map((q) => q.id); };
type Spel = Partial<Styrning> | (() => Styrning);
const kor = (v: Varld, sek: number, a: Spel = {}, b: Spel = {}) => { const las = (s: Spel) => (typeof s === 'function' ? s() : { ...STILLA, ...s }); for (let n = 0; n < sek * 60; n++) v.steg([las(a), las(b)]); };
const skall = (v: Varld) => v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
const bort = (v: Varld, i: 0 | 1, x: number, z: number) => Math.hypot(v.hundar[i].x - x, v.hundar[i].z - z);
/** Framme i det första mörkret. Lyktan har tänts, och den stora står bredvid den. */
const inne = async () => {
  const v = await skapa(vidSkal(2, fore('morkret'))), s = iSkogen(v), k = SKOGEN.lyktor[0].krokar[0];
  stall(v, STOR, k.x + 0.2, k.z + 1);
  stall(v, LITEN, k.x + 1.6, k.z + 1.4);
  kor(v, 1.2);
  return { v, s, l: s.ljuset, q: s.ljuset.lyktor[0] };
};

test('skallet är en våg av ljus som kommer fram, stannar en stund och bleknar', async () => {
  const { v, l } = await inne(), [x, z] = [3, -252.6];
  stall(v, LITEN, 4.5, -247);
  expect(l.upplyst(x, z)).toBe(0);
  skall(v);
  const tider: number[] = [];
  for (let n = 0; n < 60 * 6; n++) { if (l.skalljus(x, z) > 0.1) tider.push(n / 60); v.steg([STILLA, STILLA]); }
  const d = Math.hypot(4.5 - x, -247 - z);
  // Långt bort svarar det senare än nära, och sedan får man minnas vägen.
  expect(tider[0]).toBeGreaterThan(d / M.skall.fart - 0.05);
  expect(tider[0]).toBeLessThan(d / M.skall.fart + 0.2);
  expect(tider.at(-1)! - tider[0]).toBeGreaterThan(3);
  expect(tider.at(-1)! - tider[0]).toBeLessThan(4);
  expect(l.skalljus(x, z)).toBe(0);
});
test('den som går ut i mörkret stannar, darrar och går tillbaka till ljuset själv', async () => {
  for (const i of [LITEN, STOR]) {
    const { v, l, q } = await inne();
    let langst = 0, radd = 0;
    kor(v, 6, () => (i === LITEN ? mot(v, LITEN, 13, -246) : STILLA), () => (i === STOR ? mot(v, STOR, 13, -246) : STILLA));
    // Hur länge man än håller spaken utåt kommer man aldrig långt från ljuset, och ingen bubbla behövs.
    for (let n = 0; n < 60 * 8; n++) {
      v.steg([i === LITEN ? { ...STILLA, x: 1 } : STILLA, i === STOR ? { ...STILLA, x: 1 } : STILLA]);
      langst = Math.max(langst, Math.hypot(v.hundar[i].x - q.x, v.hundar[i].z - q.z));
      radd += v.handelser.filter((h) => h.typ === 'skog:radd').length;
      expect(v.hundar[i].bubbla).toBe(0);
    }
    expect({ i, langst: langst < L.bars + 3.4, radd: radd >= 2 }).toEqual({ i, langst: true, radd: true });
    // Släpper man spaken går den hem till skenet.
    kor(v, 2.5);
    expect(l.upplyst(v.hundar[i].x, v.hundar[i].z)).toBeGreaterThan(0);
  }
});
test('ett skall gör att den lilla vågar gå vidare en stund', async () => {
  const { v, l } = await inne(), kvar = (skaller: boolean) => { let n = 0; for (; n < 60 * 4 && v.hundar[LITEN].x < 10; n++) v.steg([{ ...STILLA, x: 1, formaga: +(skaller && n % 60 === 20) }, STILLA]); return v.hundar[LITEN].x; };
  expect(kvar(false)).toBeLessThan(7);
  stall(v, LITEN, 2, -245);
  expect(kvar(true)).toBeGreaterThan(9.5);
  expect(l.radd[LITEN]).toBe(0);
});

test('bara den stora orkar lyktan, och med den går hon tungt och hoppar inte', async () => {
  const { v, q } = await inne();
  stall(v, LITEN, q.x + 0.2, q.z + 1);
  stall(v, STOR, q.x + 2.6, q.z + 2);
  kor(v, 1, { hallerFormaga: true });
  expect(q.lage).toBe('hanger');
  stall(v, STOR, q.x + 0.2, q.z + 1);
  stall(v, LITEN, q.x + 0.4, q.z + 3);
  kor(v, 0.4, {}, { hallerFormaga: true, formaga: 1 });
  expect(q.lage).toBe('bars');
  const x0 = v.hundar[STOR].x;
  let hogst = 0;
  for (let n = 0; n < 60; n++) (v.steg([STILLA, { ...STILLA, x: 1, hallerFormaga: true, hopp: +(n % 10 === 0) }]), (hogst = Math.max(hogst, v.hundar[STOR].y)));
  expect(v.hundar[STOR].x - x0).toBeGreaterThan(2.5);
  expect(v.hundar[STOR].x - x0).toBeLessThan(5.2);
  expect(hogst).toBeLessThan(0.1);
  // Lyktan följer med i svansen, och släpper hon knappen står den kvar på marken och lyser.
  expect(bort(v, STOR, q.x, q.z)).toBeLessThan(1.6);
  kor(v, 0.8);
  expect([q.lage, q.y < 0.7, q.r > 4]).toEqual(['star', true, true]);
  expect(bort(v, STOR, q.x, q.z)).toBeGreaterThan(0.5);
  // Den går alltid att ta igen.
  kor(v, 2, {}, () => mot(v, STOR, q.x, q.z + 0.8));
  kor(v, 0.3, {}, { hallerFormaga: true, formaga: 1 });
  expect(q.lage).toBe('bars');
});

test('rotporten öppnar sig för skallet vid blomman, och ormbunken först när lyktan hänger bredvid den', async () => {
  const { v, s, q } = await inne(), { natt } = s;
  expect([natt.vaken, natt.oppen]).toEqual([false, 0]);
  // Porten håller emot så länge den sover.
  stall(v, STOR, N.port.x, VALLAR.a + 1.6);
  Object.assign(q, { x: N.port.x, z: VALLAR.a + 2, lage: 'star', star: [N.port.x - 1, 0.46, VALLAR.a + 2] });
  kor(v, 2, {}, { z: -1 });
  expect(v.hundar[STOR].z).toBeGreaterThan(VALLAR.a + 0.4);
  stall(v, LITEN, N.klocka[0] - 2, N.klocka[1]);
  skall(v);
  kor(v, 1.4);
  expect([natt.vaken, natt.oppen]).toEqual([true, 1]);
  kor(v, 1, {}, { z: -1 });
  expect(v.hundar[STOR].z).toBeLessThan(VALLAR.a - 0.8);
  // Utan ljus gäspar ormbunken bara. Det kostar ingenting.
  const b = N.bro[0], k = SKOGEN.lyktor[0].krokar[N.krok];
  stall(v, LITEN, b.x - 1, N.till + 1.8);
  skall(v);
  kor(v, 0.5);
  expect([natt.klar, natt.gasp < 1]).toEqual([false, true]);
  Object.assign(q, { lage: 'bars' });
  stall(v, STOR, k.x - 0.4, k.z + 0.9);
  kor(v, 0.4, {}, { hallerFormaga: true });
  kor(v, 0.8);
  expect([q.lage, q.krok, natt.klar]).toEqual(['hanger', N.krok, false]);
  stall(v, LITEN, b.x - 1, N.till + 1.8);
  skall(v);
  kor(v, 2.2);
  expect([natt.klar, natt.utrullad]).toEqual([true, 1]);
});
test('ingen kommer genom det första mörkret på egen hand', async () => {
  for (const bara of [LITEN, STOR]) {
    const { v } = await spela({ sparat: vidSkal(2, fore('morkret')), bara, sekunder: 60, varje: (w) => { if (w.stegNr === 1) stall(w, bara ? 0 : 1, 0, -238); } });
    expect({ bara, klar: iSkogen(v).natt.klar, langst: Math.min(...v.hundar.map((h) => h.z)) > SKOGEN.BACK.till }).toEqual({ bara, klar: false, langst: true });
  }
});
test('genom mörkret med två spelare, och med datorns hund som liten eller stor', async () => {
  const tider: number[] = [];
  for (const dator of [null, LITEN, STOR]) {
    const v = await skapa(vidSkal(2, fore('morkret'))), jag = new Kompis(true), ai = new Kompis();
    let n = 0;
    for (; n < 60 * 45 && !iSkogen(v).natt.klar; n++) { const s = ([0, 1] as const).map((i) => (i === dator ? ai : jag).las(v, i)); if (dator !== null && v.hundar[1 - dator].z > -240) s[1 - dator] = { ...STILLA, z: -1, x: -v.hundar[1 - dator].x * 0.3 }; v.steg([s[0], s[1]]); }
    expect({ dator, klar: iSkogen(v).natt.klar }).toEqual({ dator, klar: true });
    tider.push(n / 60);
  }
  // Från porten: sexton meter mörker ska ta sin tid, men ingen ska gå vilse.
  expect(Math.min(...tider)).toBeGreaterThan(14);
  expect(Math.max(...tider)).toBeLessThan(38);
});
test('det finns alltid en väg fram i mörkret, från varje plats där en hund kan stå', async () => {
  const v = await skapa(vidSkal(2, fore('morkret'))), { natt } = iSkogen(v), { nat } = natt;
  const krok = SKOGEN.lyktor[0].krokar[N.krok];
  const fel: string[] = [];
  for (const oppen of [0, 1]) {
    natt.oppen = oppen;
    const mal: [number, number] = oppen ? [krok.x - 0.5, krok.z + 0.9] : [N.klocka[0] - 1.9, N.klocka[1] - 0.4];
    for (let x = -11.5; x <= 11.5; x += 0.5) for (let z = N.fran; z > (oppen ? N.till + 0.8 : VALLAR.a + 1); z -= 0.5) if (nat.ledig(x, z) && nat.langd(x, z, mal) === null) fel.push(`${oppen}: ${x}, ${z}`);
  }
  expect(fel).toEqual([]);
});
test('är mörkret klart sedan förut lyser lyktan redan vid bron', async () => {
  const v = await skapa(vidSkal(3, lostaFore(bokskogen, 3))), { natt, ljuset } = iSkogen(v);
  expect([natt.klar, natt.utrullad, natt.oppen, ljuset.lyktor[0].lage, ljuset.lyktor[0].krok]).toEqual([true, 1, 1, 'hanger', N.krok]);
  expect(ljuset.partier.filter((p) => p.id === 'natt' && p.nu())).toEqual([]);
});
