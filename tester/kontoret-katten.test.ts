import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { CHEFEN, UTGANG } from '../src/regler/kontor/kattkropp';
import { VACKER } from '../src/regler/kontor/katten';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Kung Katt, spelets slutboss: tre omgångar som båda behövs till, och som alltid går att klara. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const, K = INST.kontor.katten;
const SKAL = kontoret.skalar.length - 1, FORE = kontoret.egna!.pussel.filter((q) => q.id !== 'katten').map((q) => q.id);
type Spelare = (v: Varld, i: 0 | 1) => Styrning;
type Lag = 'två' | 0 | 1;
const LAGEN: Lag[] = ['två', 0, 1];
const tarning = (fro: number) => { let q = fro * 7919 + 17; const s = () => (q = (q * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) s(); return s; };
const exakt = (): Spelare => { const k = new Kompis(true); return (v, i) => k.las(v, i); };
/** Styr rätt, men hoppen och knapparna kommer så här sent. */
const sen = (sek: number): Spelare => { const k = new Kompis(true), n = Math.round(sek / DT), ko: Styrning[] = []; return (v, i) => { const nu = k.las(v, i); ko.push(nu); const d = ko.length > n ? ko.shift()! : STILLA; return { ...nu, hopp: d.hopp, formaga: d.formaga, hallerFormaga: d.hallerFormaga }; }; };
/** Går rätt, men trycker på allt hela tiden. */
const hamrar = (fro: number): Spelare => { const k = new Kompis(true), s = tarning(fro); let n = 0; return (v, i) => { const q = k.las(v, i); n++; return { ...q, hopp: q.hopp || s() < 0.012 ? 1 : 0, formaga: n % 12 === 0 ? 1 : 0, hallerFormaga: n % 12 < 7 }; }; };
/** Trycker och drar hur som helst. */
const galen = (fro: number): Spelare => { const s = tarning(fro); let kvar = 0, nu = STILLA; return () => { if (kvar-- <= 0) (kvar = 6 + s() * 50), (nu = { ...STILLA, x: s() * 2 - 1, z: s() * 2 - 1, hopp: s() < 0.3 ? 1 : 0, formaga: s() < 0.3 ? 1 : 0, hallerFormaga: s() < 0.4 }); const ut = nu; nu = { ...nu, hopp: 0, formaga: 0 }; return ut; }; };
const start = async (lag: Lag = 'två') => { const v = await skapa(vidSkal(SKAL, FORE)); if (lag !== 'två') v.ensam = lag ? 0 : 1; return v; };
/** Spelar tills det är klart. `lag` säger vilken hund som datorn har. */
function spela(v: Varld, lag: Lag, ny: (fro: number) => Spelare, sekunder: number, varje?: (tid: number) => boolean | void) {
  const s = HUND.map((i): Spelare => { if (lag !== i) return ny(i * 40 + 1); const ai = new Kompis(); return (w, j) => ai.las(w, j); });
  let tid = 0;
  for (; tid < sekunder && !v.klar; tid += DT) {
    v.steg([s[0](v, 0), s[1](v, 1)]);
    if (varje?.(tid)) break;
    v.handelser.length = 0;
  }
  return tid;
}

test.each(LAGEN)('lag %s klarar alla tre omgångarna, i ordning, på ett par minuter', async (lag) => {
  const v = await start(lag), q = laget(v).katt, tider = [0, 0, 0, 0, 0, 0], typer = new Set<string>();
  const tid = spela(v, lag, exakt, 240, () => { tider[q.del] += DT; for (const h of v.handelser) typer.add(h.typ + (h.typ === 'kontor:spannet' ? h.nr : '')); });
  expect({ lag, klar: v.klar, del: q.del }).toEqual({ lag, klar: true, del: 5 });
  // Varje omgång är lagom lång, och hela matchen också.
  for (const n of [1, 2, 3]) expect(tider[n], `omgång ${n}`).toBeGreaterThan(14), expect(tider[n], `omgång ${n}`).toBeLessThan(70);
  expect(tid).toBeGreaterThan(60), expect(tid).toBeLessThan(170);
  for (const t of ['spannet1', 'spannet2', 'spannet3', 'kronan', 'kronanpa', 'dorroppen']) expect(typer.has(`kontor:${t}`), t).toBe(true);
});
test('han sover tills båda är inne i rummet', async () => {
  const v = await start(), q = laget(v).katt;
  for (const i of HUND) {
    stall(v, i, i * 4 - 2, VACKER - 2), stall(v, i ? 0 : 1, 0, CHEFEN.z0 - 2);
    for (let t = 0; t < 3; t += DT) v.steg([STILLA, STILLA]);
    expect({ i, lage: q.kropp.lage, del: q.del }).toEqual({ i, lage: 'sover', del: 0 });
  }
  for (const i of HUND) stall(v, i, i * 4 - 2, VACKER - 2);
  for (let t = 0; t < 0.2; t += DT) v.steg([STILLA, STILLA]);
  expect(q.kropp.lage).toBe('vaknar');
});
test('ingen klarar en omgång ensam', async () => {
  for (const i of HUND) {
    const v = await start(), k = new Kompis(true), q = laget(v).katt;
    for (const j of HUND) stall(v, j, j * 4 - 2, VACKER - 2);
    for (let t = 0; t < 45; t += DT) v.steg(i ? [STILLA, k.las(v, 1)] : [k.las(v, 0), STILLA]);
    expect({ i, del: q.del }).toEqual({ i, del: 1 });
  }
});
test('dörren öppnas av honom, efter att kronan har landat på den storas huvud', async () => {
  const v = await start(), q = laget(v).katt, tid: Record<string, number> = {};
  spela(v, 'två', exakt, 240, (t) => { for (const h of v.handelser) if (/kronan|dorroppen|spinner/.test(h.typ)) tid[h.typ.slice(7)] = t; });
  expect(tid.kronanpa - tid.kronan).toBeCloseTo(K.slut.landar, 0);
  expect(tid.dorroppen).toBeGreaterThan(tid.kronanpa);
  // Han har gått åt sidan, så att vägen till dörren är fri.
  expect(Math.abs(q.kropp.x - UTGANG.x)).toBeGreaterThan(5);
});
test.each(LAGEN)('lag %s: den som är sen, eller trycker på allt, klarar det också', async (lag) => {
  for (const [namn, ny, hogst] of [['0,25 s sen', () => sen(0.25), 170], ['0,45 s sen', () => sen(0.45), 220], ['0,8 s sen', () => sen(0.8), 280], ['hamrar', hamrar, 220]] as [string, (f: number) => Spelare, number][]) {
    const v = await start(lag), q = laget(v).katt, tid = spela(v, lag, ny, hogst);
    expect({ lag, namn, klar: v.klar, del: q.del, tid: Math.round(tid) }).toEqual({ lag, namn, klar: true, del: 5, tid: Math.round(tid) });
  }
});
test('en miss tar aldrig ifrån dem en omgång som är klar, och hjälpen växer för varje miss', async () => {
  const v = await start(), q = laget(v).katt;
  let hogst = 0;
  spela(v, 'två', exakt, 240, () => { hogst = Math.max(hogst, q.del); expect(q.del).toBe(hogst); return q.del === 3; });
  const k = q.kropp, lugn: number[] = [];
  for (let n = 0; n < 8; n++) lugn.push(k.lugn), k.miss();
  expect(q.del).toBe(3);
  // Från den andra missen blir han lugnare för varje gång.
  expect(lugn[1]).toBe(1);
  for (let n = 2; n < 6; n++) expect(lugn[n]).toBeGreaterThan(lugn[n - 1]);
});
test('ingen hund står inne i tassen som ligger på golvet', async () => {
  const v = await start(), q = laget(v).katt, T = K.tass, inne = [0, 0];
  let langst = 0, varv = 0;
  spela(v, 'två', exakt, 240, () => {
    const t = q.tassar, g = t.skugga;
    if (q.del === 1 && ['nere', 'fast'].includes(t.lage)) varv++;
    for (const i of HUND) {
      const h = v.hundar[i], djupt = T.tjock + v.typer[i].kropp.radie - Math.hypot(h.x - g.x, h.z - g.z);
      inne[i] = q.del === 1 && ['nere', 'fast'].includes(t.lage) && !h.ombord && h.paMarken && h.y < 1 && djupt > 0.3 ? inne[i] + DT : 0;
      langst = Math.max(langst, inne[i]);
    }
    return q.del > 1;
  });
  expect(varv).toBeGreaterThan(300);
  // Ett ögonblick, medan den trycker undan dem.
  expect(langst).toBeLessThan(0.35);
});
test('efter att ha dragit och tryckt hur som helst går det alltid att fortsätta', async () => {
  for (const fro of [1, 2, 3, 4]) {
    const v = await start(), q = laget(v).katt;
    // Så långt spelar de rätt. Sedan tappar båda tråden.
    spela(v, 'två', exakt, 240, () => q.del > (fro % 4) && q.sedan > 3);
    if (!v.klar) spela(v, 'två', (f) => galen(f * 13 + fro), 30, () => { for (const h of v.hundar) expect([h.x, h.y, h.z].every(Number.isFinite) && h.y > -1 && h.y < 16 && Math.abs(h.x) < 14.5 && h.z > UTGANG.z - 1).toBe(true); });
    const tid = spela(v, 'två', exakt, 200);
    expect({ fro, klar: v.klar, tid: Math.round(tid) }).toEqual({ fro, klar: true, tid: Math.round(tid) });
  }
});
test('en sparning från förr öppnar kapitlet vid rätt skål, och matchen börjar om från sin egen skål', async () => {
  const v = await start(), q = laget(v).katt;
  expect(q.del).toBe(0);
  expect(v.hundar.every((h) => h.z < CHEFEN.z0 && h.z > CHEFEN.z0 - 14)).toBe(true);
  expect(v.klar).toBe(false);
});
test('magen faller aldrig undan i ett enda steg, och ingen reser sig på en gång på armen', async () => {
  const v = await start(), q = laget(v).katt, forr = [0, 0];
  let topp = NaN, fall = 0, res = 0, mage = 0;
  spela(v, 'två', exakt, 240, () => {
    const nu = q.garn.lage === 'mage' && q.del === 2 ? q.garn.magtopp(0) : NaN;
    if (!Number.isNaN(nu)) mage++;
    if (!Number.isNaN(nu) && !Number.isNaN(topp)) fall = Math.max(fall, Math.abs(nu - topp));
    topp = nu;
    v.hundar.forEach((h, i) => { const k = h.klattrar ?? 0; if (h.ombord === 'katten') res = Math.max(res, Math.abs(k - forr[i])); forr[i] = k; });
  });
  expect(mage).toBeGreaterThan(60);
  expect(fall).toBeLessThan(0.12);
  expect(res).toBeLessThan(0.15);
});
