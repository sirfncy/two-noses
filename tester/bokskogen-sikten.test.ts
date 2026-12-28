import * as THREE from 'three';
import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare, stall } from './spela';

// Ljudet lyssnar på fönstret, och ringarna under hundarna målas på en duk. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

const { skapa, vidSkal } = spelare(bokskogen), kamera = (x: number, z: number) => ({ x: x * 0.85, y: 8.5, z: z + 12.5 });

/** Där någon kan gå in bakom något stort: klippan, den ihåliga boken, stenarna och ugglan, häckarna jätteträdet, porten, snåren och svamparna. Och platser där hunden syns. */
test.each([
  ['klippan', 1, -7.6, -108, true], ['den ihåliga boken', 1, 9, -137.5, true], ['stenen bredvid ugglan', 3, -7.2, -324.5, true], ['ugglan', 3, 0, -326, true], ['jätteträdet', 4, 0, -496, true],
  ['portens stolpe', 0, 2.7, -22.6, true], ['snåret till vänster om porten', 0, -8, -22.4, true], ['snåret till höger om porten', 0, 8, -22.4, true], ['stocken vid lövvallen', 0, -6, -66.4, true], ['den höga svampen', 2, -6.2, -194.6, true],
  ['stigen', 0, 0, -20, false], ['gläntan', 3, 0, -300, false], ['framför jätteträdet', 4, 0, -478, false],
] as const)('%s: den som är gömd får ett titthål, och annars är allt helt', async (_, skal, x, z, skyms) => {
  const { Sikten } = await import('../src/spelskarm/sikten'), { skogsskymmare } = await import('../src/spelskarm/skogssikt');
  const v = await skapa(vidSkal(skal, [...lostaFore(bokskogen, skal)]));
  for (const i of [0, 1] as const) {
    stall(v, i, x, z);
    stall(v, i ? 0 : 1, x + 1.5, z);
    expect(new Sikten(v, new THREE.Group(), skogsskymmare(v)).skymd(i, kamera(x, z), 3)).toBe(skyms);
  }
});

test('två som spelar vanligt är gömda högst tre sekunder i taget, så att hålet sällan behövs', async () => {
  const { Sikten } = await import('../src/spelskarm/sikten'), { skogsskymmare } = await import('../src/spelskarm/skogssikt'), v = await skapa(), k = [new Kompis(true), new Kompis(true)];
  const i_rad = [0, 0], langst = [0, 0], rot = new THREE.Group();
  for (let n = 0; n < 60 * 400 && !v.klar; n++) {
    v.auto[0] = v.auto[1] = true;
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (n % 6) continue;
    const kam = kamera((v.hundar[0].x + v.hundar[1].x) / 2, (v.hundar[0].z + v.hundar[1].z) / 2), s = new Sikten(v, rot, skogsskymmare(v));
    for (const i of [0, 1]) (i_rad[i] = !v.hundar[i].ombord && !v.hundar[i].bubbla && s.skymd(i, kam, 3) ? i_rad[i] + 0.1 : 0), (langst[i] = Math.max(langst[i], i_rad[i]));
  }
  expect(v.klar).toBe(true);
  expect(Math.max(...langst)).toBeLessThan(3);
});
