import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { havet, type Havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import type { Kittlig, Rymling, Tung } from '../src/regler/snackorna';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { korallrevet as b, PLATS } from '../src/varldar/korallrevet';
import { mot, spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal, spela } = spelare(b), P = INST.hav.pussel, U = INST.hav.ubat;
const hav = (v: Varld): Havet => havet(v)!, snacka = <S>(v: Varld, nr: number) => hav(v).revet.snackor[nr] as unknown as S;
/** Efter båten, med de snäckor lösta som räknas upp. */
const gladen = (...losta: number[]) => skapa(vidSkal(1, [...lostaFore(b, 1), 'baten', ...losta.map((n) => `snacka${n}`)]));
type Tryck = Partial<Styrning>;
type Styr = Tryck | ((n: number) => Tryck);
/** Styr båda hundarna i så många sekunder, eller tills något har hänt. */
const styr = (v: Varld, a: Styr, c: Styr, sek: number, till?: () => boolean) => {
  let n = 0;
  for (; n < sek * 60 && !till?.(); n++) v.steg([{ ...STILLA, ...(typeof a === 'function' ? a(n) : a) }, { ...STILLA, ...(typeof c === 'function' ? c(n) : c) }]);
  return n / 60;
};
/** Två datorhundar spelar vidare från läget som det är. */
const vidare = (v: Varld, sek: number, till: () => boolean, varje?: () => void) => { const k = [new Kompis(true), new Kompis(true)]; let n = 0; for (; n < sek * 60 && !till(); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]), varje?.(); return n / 60; };
const typer = (v: Varld) => v.handelser.map((h) => h.typ as string);

test('den tunga väcks av den lilla, hålls av den stora och spottar ut den som är kvar när den stängs', async () => {
  const v = await gladen(), s = snacka<Tung>(v, 1), [liten, stor] = [v.med('skall'), v.med('klibb')] as H2[], hall = s.p.hall!, par = (a: Tryck, c: Tryck): [Tryck, Tryck] => (liten ? [c, a] : [a, c]);
  const [fx, fz] = s.fore(2.3), hem = () => (stall(v, liten, fx, fz, s.p.y), stall(v, stor, hall.x, hall.z, s.p.y));
  // Den som sover går det inte att få tag i.
  hem();
  styr(v, ...par({}, { hallerFormaga: true }), 1);
  expect([v.hundar[stor].fast, s.glipa]).toEqual(['', 0]);
  hem();
  styr(v, ...par({ formaga: 1 }, {}), 1 / 60);
  styr(v, ...par({}, {}), 0.6);
  expect([s.vaken > 5, s.glipa]).toEqual([true, expect.closeTo(0.2)]);
  styr(v, ...par({}, { hallerFormaga: true }), 0.8);
  expect([v.hundar[stor].fast, s.glipa]).toEqual([s.p.id, 1]);
  // Den lilla är halvvägs in när den stora släpper.
  styr(v, ...par(mot(v, liten, s.p.x, s.p.z), { hallerFormaga: true }), 2, () => Math.hypot(v.hundar[liten].x - s.p.x, v.hundar[liten].z - s.p.z) < s.p.r + 0.1);
  styr(v, {}, {}, 1.2);
  expect([s.tagen, typer(v).includes('hav:spott')]).toEqual([false, true]);
  expect(Math.hypot(v.hundar[liten].x - s.p.x, v.hundar[liten].z - s.p.z)).toBeGreaterThan(s.p.r);
  expect(vidare(v, 20, () => s.tagen)).toBeLessThan(20);
});

test('den kittliga skrattar bara när hundarna drar varannan gång', async () => {
  const v = await gladen(), s = snacka<Kittlig>(v, 0);
  vidare(v, 25, () => s.drag >= 1);
  expect(s.drag).toBe(1);
  const forst = v.handelser.filter((h) => (h.typ as string) === 'hav:kittlar').map((h) => h.hund);
  vidare(v, 25, () => s.tagen);
  const alla = v.handelser.filter((h) => (h.typ as string) === 'hav:kittlar').map((h) => h.hund);
  expect(s.tagen).toBe(true);
  expect(alla.length).toBe(P.kittlaAntal);
  // Aldrig samma hund två gånger i rad.
  expect(alla.every((h, n) => !n || h !== alla[n - 1])).toBe(true);
  expect(alla[0]).toBe(forst[0]);
});

test('den som drar hela tiden hos den kittliga hindrar ingen: vännen drar emot och de kommer fram ändå', async () => {
  for (const envis of [0, 1] as H2[]) {
    const v = await gladen(), s = snacka<Kittlig>(v, 0), k = new Kompis(true);
    vidare(v, 25, () => hav(v).simning.krok === s.krok);
    let n = 0;
    for (; n < 40 * 60 && !s.tagen; n++) {
      const ut: Tryck = { x: s.ut(envis)[0], z: s.ut(envis)[1] }, van = envis ? 0 : 1, jag = { ...STILLA, ...ut }, den = k.las(v, van);
      v.steg(envis ? [den, jag] : [jag, den]);
    }
    expect({ envis, tagen: s.tagen, snabbt: n / 60 < 25 }).toEqual({ envis, tagen: true, snabbt: true });
  }
});

test('en ensam hund får aldrig den kittliga att skratta, hur den än simmar ut och in', async () => {
  for (const i of [0, 1] as H2[]) {
    const v = await gladen(), s = snacka<Kittlig>(v, 0);
    vidare(v, 25, () => hav(v).simning.krok === s.krok);
    const fram = (n: number): Tryck => { const [x, z] = s.ut(i); return Math.floor(n / 50) % 2 ? { x: -x, z } : { x, z }; };
    styr(v, i ? {} : fram, i ? fram : {}, 30);
    expect({ i, drag: s.drag <= 1, tagen: s.tagen }).toEqual({ i, drag: true, tagen: false });
  }
});

test('rymlingen hoppar undan för en ensam hund men ger upp när de står på var sin sida', async () => {
  for (const i of [0, 1] as H2[]) {
    const v = await gladen(0, 1), s = snacka<Rymling>(v, 2), van = i ? 0 : 1;
    stall(v, i, -1, -141), stall(v, van, 4.6, -139.5);
    const jaga = (): Tryck => mot(v, i, s.x, s.z);
    styr(v, i ? {} : jaga, i ? jaga : {}, 30);
    // Den far undan, men stannar alltid i sin hage.
    expect({ i, tagen: s.tagen, hoppat: s.antal > 3, hemma: Math.hypot(s.x - s.p.hage!.x, s.z - s.p.hage!.z) <= s.p.hage!.r + 0.01 }).toEqual({ i, tagen: false, hoppat: true, hemma: true });
    expect(vidare(v, 25, () => s.tagen)).toBeLessThan(25);
    expect(typer(v)).toContain('hav:fangad');
  }
});

test('pärlorna kan tas i vilken ordning som helst, och porten vaknar ett öga i taget', async () => {
  for (const forst of [[], [2], [1], [1, 2], [0, 2], [0, 1]]) {
    const v = await gladen(...forst), r = hav(v).revet;
    stall(v, 0, -1.5, -119), stall(v, 1, 1.5, -119);
    styr(v, {}, {}, 1);
    // Långt från porten sover den, hur många pärlor de än har.
    expect({ forst, parlor: r.parlor(), oppen: r.oppen, ogon: r.ogon.filter(Boolean).length }).toEqual({ forst, parlor: forst.length, oppen: 0, ogon: 0 });
    let sist = 0, hopp = 0, fel = 0;
    const tid = vidare(v, 90, () => v.skal === 2, () => {
      const n = r.ogon.filter(Boolean).length;
      hopp = Math.max(hopp, n - sist);
      sist = n;
      if (n > r.parlor() || (r.oppen > 0 && n < 3)) fel++;
    });
    expect({ forst, skal: v.skal, snabbt: tid < 90, hopp, fel }).toEqual({ forst, skal: 2, snabbt: true, hopp: 1, fel: 0 });
  }
});

test('porten väntar tills båda är där', async () => {
  for (const i of [0, 1] as H2[]) {
    const v = await gladen(0, 1), r = hav(v).revet, van = i ? 0 : 1;
    expect(vidare(v, 30, () => r.parlor() === 3)).toBeLessThan(30);
    // Vännen hålls kvar en bit bort. Slangen är för kort för att den andra ska kunna ta med sig allt ljus fram till porten.
    const fram = (): Tryck => mot(v, i, 0.6, PLATS.port + 3.4);
    for (let n = 0; n < 6 * 60; n++) stall(v, van, 0, -143), v.steg([{ ...STILLA, ...(i ? {} : fram()) }, { ...STILLA, ...(i ? fram() : {}) }]);
    expect({ i, ogon: r.ogon, oppen: r.oppen }).toEqual({ i, ogon: [true, true, true], oppen: 0 });
    expect(vidare(v, 20, () => v.hundar.every((h) => h.z < PLATS.port - 2))).toBeLessThan(20);
  }
});

test('lockbetena rapar men öppnar sig aldrig', async () => {
  const v = await gladen(), r = hav(v).revet, [x, , z] = r.plan.lockbeten[0], liten = v.med('skall') as H2, stor = liten ? 0 : 1;
  stall(v, liten, x + 2.2, z + 1.4), stall(v, stor, x + 0.6, z + 2.3);
  styr(v, (n) => ({ formaga: !liten && n === 3 ? 1 : 0, hallerFormaga: !stor }), (n) => ({ formaga: liten && n === 3 ? 1 : 0, hallerFormaga: !!stor }), 1.5);
  expect([typer(v).includes('hav:rap'), v.hundar[stor].fast.startsWith('snacka')]).toEqual([true, false]);
});

test('pärlorna rullar in i lyktan en i taget, och först då tänds lampan och ubåten går att köra', async () => {
  const v = await skapa(vidSkal(3, lostaFore(b, 3))), u = hav(v).ubat!, nar: [string, number][] = [];
  let ombord = -1, korde = -1;
  const fran = () => u.pos.x;
  let x0 = NaN;
  vidare(v, 40, () => korde >= 0, () => {
    if (u.fas === 'start' && ombord < 0) (ombord = v.stegNr), (x0 = fran());
    for (const h of v.handelser.splice(0)) if (/hav:(lyktan|lampan)$/.test(h.typ)) nar.push([h.typ, (v.stegNr - ombord) / 60]);
    if (u.fas === 'vraket' && korde < 0) korde = (v.stegNr - ombord) / 60;
    if (u.fas === 'start') expect(Math.abs(fran() - x0)).toBeLessThan(0.6);
  });
  expect(nar.map((q) => q[0])).toEqual(['hav:lyktan', 'hav:lyktan', 'hav:lyktan', 'hav:lampan']);
  expect(nar.every((q, n) => !n || q[1] > nar[n - 1][1])).toBe(true);
  expect(korde).toBeGreaterThan(nar[3][1]);
  expect(korde).toBeCloseTo(U.startTid, 0);
});

test('från varje skål vet reglerna hur många pärlor hundarna bär på', async () => {
  for (const [n, parlor] of [0, 0, 3, 3, 3].entries()) {
    const v = await skapa(vidSkal(n, lostaFore(b, n)));
    expect({ n, parlor: hav(v).revet.parlor() }).toEqual({ n, parlor });
  }
});

test('en gammal sparning med alla snäckor lösta går att öppna och spela vidare', async () => {
  const r = await spela({ sparat: vidSkal(1, [...lostaFore(b, 1), 'baten', 'snacka0', 'snacka1', 'snacka2']), sekunder: 60, till: (v) => v.skal === 2 });
  expect(r.v.skal).toBe(2);
});
