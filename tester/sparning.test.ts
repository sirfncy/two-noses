import { expect, test } from 'vitest';
import { HUNDAR } from '../src/karaktarer';
import { INST } from '../src/installningar';
import { fullt, lostaFore, sparatGodis, type Bana } from '../src/regler/bana';
import { STILLA } from '../src/regler/styrning';
import { Varld, type Sparat } from '../src/regler/varld';
import { hamta, hamtaSkatten, spara } from '../src/spelskarm/sparning';
import { KAPITEL } from '../src/varldar';
import { tradgarden } from '../src/varldar/tradgarden';

const lager = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const s = (skal: number, godis: number[] = []): Sparat => ({ v: 2, bana: 'tradgarden', skal, losta: lostaFore(tradgarden, skal), godis, ben: [], klar: false });

test('sparningen kommer tillbaka, och den förra används om den nya är skadad', () => {
  const l = lager();
  expect(hamta(l)).toBeNull();
  spara(s(1, [3]), l);
  spara(s(2, [3, 7]), l);
  expect(hamta(l)).toEqual(s(2, [3, 7]));
  l.m.set('tva-nosar-spar', '{"v":2,"bana":"tradg');
  expect(hamta(l)).toEqual(s(1, [3]));
});

test('ett kapitel ger aldrig fler än hundra ben, och de stora är värda fem var', async () => {
  for (const b of KAPITEL) expect({ id: b.id, fullt: fullt(b) }).toEqual({ id: b.id, fullt: INST.fullt });
  const v = await Varld.skapa(HUNDAR, tradgarden, { ...s(0, [3, 4]), antal: tradgarden.godis.length, ben: [0, 1] });
  expect(v.samlat).toBe(2 + 2 * INST.guldben);
  tradgarden.godis.forEach((_, n) => v.godis.add(n));
  v.ben.add(2);
  expect(v.samlat).toBe(INST.fullt);
});

test('har godiset i ett kapitel lagts om får man igen lika stor del, på vägen fram till skålen', () => {
  const g = (n: number, mer = {}) => ({ x: 0, y: 1, z: -n * 10, ...mer }), godis = [g(3), g(0), g(1, { jord: true }), g(2), g(9), g(4), g(8), g(7)];
  const bana = { ...tradgarden, godis: godis as Bana['godis'], skalar: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -75 }] as Bana['skalar'] };
  // Samma lista: numren stämmer.
  expect(sparatGodis(bana, { godis: [0, 4, 6], skal: 1, antal: 8 })).toEqual([0, 4, 6]);
  // Sparat när det låg hundra: hälften då är hälften nu. Aldrig det i jorden och aldrig det bortom skålen.
  expect(sparatGodis(bana, { godis: Array.from({ length: 50 }, (_, n) => n), skal: 1 })).toEqual([1, 3, 0, 5]);
  expect(sparatGodis(bana, { godis: Array.from({ length: 100 }, (_, n) => n), skal: 1 })).toEqual([1, 3, 0, 5, 7]);
});

test('det mesta godiset i varje kapitel ligger kvar till finalen', () => {
  const l = lager();
  expect(hamtaSkatten(l)).toEqual({});
  spara(s(1, [3, 4, 9]), l);
  spara({ ...s(0, [1, 2]), bana: 'storbygget' }, l);
  spara(s(0, [5]), l);
  expect(hamtaSkatten(l)).toEqual({ tradgarden: 3, storbygget: 2 });
  l.m.set('tva-nosar-rekord', '{"tradgarden":"fem","storbygget":2');
  expect(hamtaSkatten(l)).toEqual({});
});

test('det går att börja vid varje vattenskål', async () => {
  for (let i = 0; i < tradgarden.skalar.length; i++) {
    const v = await Varld.skapa(HUNDAR, tradgarden, s(i));
    for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.abs(h.y - tradgarden.skalar[i].y)).toBeLessThan(0.1));
    expect(v.skal).toBe(i);
    expect(Math.abs(v.moment()!.z - tradgarden.skalar[i].z)).toBeLessThan(32);
  }
});

test('en sparning från djungeln utan ruinen hamnar vid samma skål som förut', () => {
  const l = lager(), fore = ['melonvagen', 'skallran', 'gungan', 'ritten'];
  spara({ v: 2, bana: 'djungeln', skal: 2, losta: fore, godis: [], ben: [], klar: false }, l);
  expect(hamta(l)?.skal).toBe(3);
  spara({ v: 2, bana: 'djungeln', skal: 2, losta: [...fore, 'sten0', 'sten1', 'sten2'], godis: [], ben: [], klar: false }, l);
  expect(hamta(l)?.skal).toBe(2);
  // Den som drack vid skålen före ritten får spela det nya.
  spara({ v: 2, bana: 'djungeln', skal: 1, losta: ['melonvagen', 'skallran', 'gungan'], godis: [], ben: [], klar: false }, l);
  expect(hamta(l)?.skal).toBe(1);
});

test('en sparning från tiden med tio skålar hamnar på rätt ö', async () => {
  const l = lager(), gammal = (skal: number, losta: string[]) => l.m.set('tva-nosar-spar', JSON.stringify({ v: 1, bana: 'tradgarden', skal, losta, godis: [1, 2], ben: [0], klar: false }));
  const forut = [3, -26, -53, -71, -91, -107, -139, -150, -186, -319];
  const oar = tradgarden.block.filter((b) => b.typ === 'mark').map((b) => [b.z - b.d / 2, b.z + b.d / 2]);
  for (const [n, z] of forut.entries()) {
    gammal(n, []);
    const s = hamta(l)!, nu = tradgarden.skalar[s.skal].z;
    // Platån med humlan sitter ihop med ön framför, så där är skålen ett steg ner.
    if (n !== 8) expect(oar.some(([a, b]) => z > a && z < b && nu > a && nu < b)).toBe(true);
    expect({ v: s.v, godis: s.godis, ben: s.ben }).toEqual({ v: 2, godis: [1, 2], ben: [0] });
  }
  gammal(8, ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2']);
  const v = await Varld.skapa(HUNDAR, tradgarden, hamta(l)), snigel = v.tung('snigel');
  expect(v.morotter.every((m) => m.vuxen >= 1)).toBe(true);
  // Snigeln fanns inte då. Skålen ligger på andra sidan muren, så den räknas som klar.
  expect([snigel.klar, snigel.snigel!.sjunk, snigel.x, snigel.z]).toEqual([true, 1, ...snigel.t.plats!]);
});

test('spelet går att spela även när webbläsaren har spärrat lagringen', () => {
  const vanlig = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('spärrad'); } });
  try {
    expect(hamta()).toBeNull();
    expect(() => spara(s(1))).not.toThrow();
    expect(hamtaSkatten()).toEqual({});
  } finally {
    if (vanlig) Object.defineProperty(globalThis, 'localStorage', vanlig);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('en sparning från djungeln före ravinen hamnar vid rätt skål efter den', () => {
  const l = lager(), fore = ['melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget'], sparat = (skal: number, losta: string[]) => (spara({ v: 2, bana: 'djungeln', skal, losta, godis: [], ben: [], klar: false }, l), hamta(l)?.skal);
  // Skålen före ravinen är densamma. Skålen efter chilin och lianerna har fått ett nummer till.
  expect(sparat(4, fore)).toBe(4);
  expect(sparat(5, [...fore, 'chilin', 'lianerna'])).toBe(6);
  expect(sparat(5, [...fore, 'flygodlorna'])).toBe(5);
});
test('en sparning från djungeln före svamparna hamnar vid rätt skål efter dem', () => {
  const l = lager(), jakten = ['melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'lianerna', 'krokodilerna', 'rexen', 'jakten'], sparat = (skal: number, losta: string[]) => (spara({ v: 2, bana: 'djungeln', skal, losta, godis: [], ben: [], klar: false }, l), hamta(l)?.skal);
  // Vid vulkanen, sparat innan svamparna fanns: skålen har ett nytt nummer.
  expect(sparat(7, [...jakten, 'lavan', 'plattan'])).toBe(8);
  expect(sparat(8, [...jakten, 'lavan', 'plattan', 'bonorna'])).toBe(9);
  // En ny sparning vid skålen före svamparna, och en efter dem, är som den är.
  expect(sparat(7, jakten)).toBe(7);
  expect(sparat(8, [...jakten, 'svamparna', 'lavan', 'plattan'])).toBe(8);
  // Före jakten har inget ändrats.
  expect(sparat(6, jakten.slice(0, 13))).toBe(6);
});
