import { afterEach, expect, test, vi } from 'vitest';
import { INST } from '../src/installningar';
import { niva } from '../src/kontroll/ljud';
import type { Lank, TjanstLyssnare } from '../src/natverk/lank';
import { Vard } from '../src/natverk/vard';
import { Platser } from '../src/regler/platser';

/** Hundens skall ur telefonen: rätt telefon får veta det, och båda hundarna hörs lika bra ur en liten högtalare. */
const tjanst = vi.hoisted(() => ({ lyssnare: null as TjanstLyssnare | null }));
vi.mock('../src/kontroll/ljud', async (hamta) => {
  (globalThis as Record<string, unknown>).addEventListener ??= () => {};
  return hamta();
});
vi.mock('../src/natverk/peerjs', () => ({ peerjsVard: (_: string, l: TjanstLyssnare) => ((tjanst.lyssnare = l), { namn: 'prov', stang() {} }) }));
vi.mock('../src/natverk/trystero', () => ({ trystero: () => ({ namn: 'reserv', stang() {} }) }));
afterEach(() => void vi.useRealTimers());

function telefon(hund: 0 | 1) {
  const snabba: unknown[] = [], l: Lank = { tjanst: 'prov', sakert() {}, snabbt: (m) => void snabba.push(m), stang() {}, onMeddelande() {}, onStangd() {} };
  tjanst.lyssnare!.onLank(l);
  l.onMeddelande({ t: 'hej', nyckel: `telefon${hund}`, session: 'abc' });
  l.onMeddelande({ t: 'val', hund, niva: 'stor', session: 'def' });
  return { l, skall: () => snabba.filter((m) => Array.isArray(m) && m[0] === 'skall').length };
}

test('bara den hundens egen telefon skäller, och inte när den ligger i fickan', () => {
  vi.useFakeTimers();
  const vard = new Vard('ABCD', new Platser(), () => {}), echo = telefon(0), kada = telefon(1);
  vard.skall(0);
  expect([echo.skall(), kada.skall()]).toEqual([1, 0]);
  vard.skall(1);
  expect([echo.skall(), kada.skall()]).toEqual([1, 1]);
  kada.l.onMeddelande({ t: 'dold', dold: true });
  vard.skall(1);
  expect([echo.skall(), kada.skall()]).toEqual([1, 1]);
});

test('en hund utan telefon gör ingenting', () => {
  vi.useFakeTimers();
  expect(() => new Vard('ABCD', new Platser(), () => {}).skall(0)).not.toThrow();
});

test('det som en telefon inte kan spela räknas inte när styrkan jämnas ut', () => {
  const ton = (...q: [hz: number, styrka: number][]) => Float32Array.from({ length: 4800 }, (_, i) => q.reduce((s, [hz, a]) => s + a * Math.sin((i / 48000) * hz * 2 * Math.PI), 0));
  const ljus = niva(ton([1500, 0.2]), 48000), medDjup = niva(ton([1500, 0.2], [90, 0.2]), 48000);
  expect(medDjup / ljus).toBeGreaterThan(0.85);
  expect(niva(ton([1500, 0.9]), 48000) * 0.9).toBeLessThanOrEqual(INST.telefonskall.topp);
  expect(niva(ton([1500, 0.1]), 48000)).toBeGreaterThan(ljus * 1.8);
});
