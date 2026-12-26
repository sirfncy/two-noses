import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import type { Varld } from '../src/regler/varld';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { bokskogen } from '../src/varldar/bokskogen';
import { spelare } from './spela';

// Ringarna under hundarna målas på en duk, och ljudet lyssnar på fönstret. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

const { skapa, vidSkal } = spelare(bokskogen);
type Bild = Map<string, { p: number[]; vad: string }>;
/** Var allt som inte är en svärm av små saker står i bilden just nu: tre hörn på varje form. */
function varAllt(scen: THREE.Scene): Bild {
  const ut: Bild = new Map(), p = new THREE.Vector3();
  scen.updateMatrixWorld(true);
  scen.traverseVisible((o) => {
    const m = o as THREE.Mesh, q = m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh ? m.geometry.getAttribute('position') : null;
    if (q) ut.set(`${m.id}`, { p: [0, q.count >> 1, q.count - 1].flatMap((n) => p.fromBufferAttribute(q as THREE.BufferAttribute, n).applyMatrix4(m.matrixWorld).toArray()), vad: `${q.count} hörn vid ${p.toArray().map((n) => n.toFixed(1))}` });
  });
  return ut;
}

/** Spelar en stund som på en skärm med 120 bilder i sekunden, och säger vad som står still varannan bild fast det rör sig. */
async function hackar(v: Varld, sekunder: number, medan: () => boolean) {
  const { Varldsvy } = await import('../src/spelskarm/varldsvy'), scen = new THREE.Scene(), vy = new Varldsvy(scen, v), mellan = new Mellanlagen(), k = [new Kompis(true), new Kompis(true)], fore = v.hundar.map((h) => ({ ...h })), pa = v.hundar.map((h) => ({ ...h }));
  let t = 0, forra: Bild | null = null, rorde = 0;
  const still = new Map<string, number>();
  vy.hundpa = pa;
  v.auto[0] = v.auto[1] = true;
  const rita = (andel: number) => {
    v.hundar.forEach((h, i) => { for (const a of ['x', 'y', 'z'] as const) pa[i][a] = fore[i][a] + (h[a] - fore[i][a]) * andel; });
    const z = (pa[0].z + pa[1].z) / 2;
    mellan.rita(v, andel, () => vy.rita((t += INST.steg / 2), INST.steg / 2, andel, z, 0, 62, z + 9, z + 13));
    return varAllt(scen);
  };
  for (let n = 0; n < sekunder * 60; n++) {
    v.hundar.forEach((h, i) => Object.assign(fore[i], { x: h.x, y: h.y, z: h.z }));
    mellan.minns(v);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    if (!medan()) { forra = null; continue; }
    const halv = rita(0.5), hel = rita(1);
    for (const [id, b] of hel) {
      const a = halv.get(id)?.p, p = forra?.get(id)?.p;
      if (!a || !p) continue;
      const langt = Math.max(...b.p.map((q, i) => Math.abs(q - p[i])));
      if (langt < 0.008 || langt > 1) continue;
      rorde++;
      // Halvvägs mellan två steg ska saken vara ungefär halvvägs.
      if (b.p.some((q, i) => Math.abs(a[i] - (q + p[i]) / 2) > 0.4 * langt)) still.set(b.vad, (still.get(b.vad) ?? 0) + 1);
    }
    forra = hel;
  }
  return { rorde, still: [...still].filter(([, n]) => n > 3) };
}

test('porten i lianen, trädet som böjer sig och roten glider mellan stegen', async () => {
  const a = await skapa(vidSkal(0)), port = await hackar(a, 14, () => a.moment()?.id === 'lianen' && a.hundar[1].fast === 'lianen');
  expect(port.rorde).toBeGreaterThan(30);
  expect(port.still).toEqual([]);
  const b = await skapa(vidSkal(1)), broarna = await hackar(b, 75, () => ['stam1', 'stam2'].includes(b.moment()?.id ?? '') && b.stegNr % 40 < 10);
  expect(broarna.rorde).toBeGreaterThan(100);
  expect(broarna.still).toEqual([]);
}, 240_000);
test('korgen och ugglan glider mellan stegen hela färden', async () => {
  const v = await skapa(vidSkal(3)), { uggla } = iSkogen(v), fard = await hackar(v, 90, () => ['vaknar', 'flyger'].includes(uggla.lage) && v.stegNr % 40 < 10);
  expect(fard.rorde).toBeGreaterThan(100);
  expect(fard.still).toEqual([]);
});
test('inget av det som glider hoppar från en plats till en annan', async () => {
  const v = await skapa(vidSkal(0)), k = [new Kompis(true), new Kompis(true)], hopp = new Set<string>();
  v.auto[0] = v.auto[1] = true;
  for (let n = 0; n < 60 * 330 && !v.klar; n++) {
    const fore = v.egna.glider!().map(([sak, tal]) => [sak as Record<string, number>, tal, tal.map((q) => (sak as Record<string, number>)[q])] as const);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    for (const [sak, tal, var_] of fore) tal.forEach((q, i) => { if (Math.abs(sak[q] - var_[i]) > 0.45) hopp.add(`${sak.constructor.name}.${q}: ${(sak[q] - var_[i]).toFixed(2)} vid ${v.moment()?.id}`); });
  }
  expect(v.klar).toBe(true);
  // Portarna i labyrinten öppnas på en gång när trädet vaknar, men då är häckarna på väg ner i jorden och ingen är där.
  expect([...hopp].filter((q) => !/^RotportLage.* kronan$/.test(q))).toEqual([]);
}, 240_000);
