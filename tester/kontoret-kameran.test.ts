import * as THREE from 'three';
import { expect, test } from 'vitest';
import { CHEFEN } from '../src/regler/kontor/kattkropp';
import { SISTA } from '../src/regler/kontor/trappan';
import { kontoret as laget } from '../src/regler/kontoret';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare, stall } from './spela';

/** Kameran på Kontoret: den står aldrig inne i eller bakom en vägg, och hundarna är alltid i bild. */
Object.assign(globalThis, { innerWidth: 1600, innerHeight: 900 });
const { skapa, vidSkal } = spelare(kontoret), pussel = kontoret.egna!.pussel, SIST = kontoret.skalar.length - 1;
const fore = (id: string) => vidSkal(SIST, pussel.slice(0, pussel.findIndex((q) => q.id === id)).map((q) => q.id));
/** Där kameran stannar till slut, räknat som i `vy.ts`. */
async function kameran(v: Varld) {
  const { kameran: egen } = await import('../src/spelskarm/kontor/stamning'), q = egen(v), [a, b] = v.hundar, k = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 400);
  if (!q) return null;
  const p = q as { x?: number; y?: number; z?: number; bort: number; hojd: number; titt: number }, isar = Math.hypot(a.x - b.x, (a.z - b.z) * 1.5), avst = 12.5 + p.bort + Math.max(0, isar - 6) * 0.75;
  const x = p.x ?? (a.x + b.x) / 2, y = p.y ?? (a.y + b.y) / 2, z = p.z ?? (a.z + b.z) / 2;
  k.position.set(x * 0.85, y + avst * p.hojd, z + avst), k.lookAt(x, y + 0.9 + p.titt, z - 3.2), k.updateMatrixWorld();
  return k;
}
const syns = (k: THREE.Camera, h: { x: number; y: number; z: number }) => { const p = new THREE.Vector3(h.x, h.y + 0.5, h.z).project(k); return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1; };

test('hos Kung Katt är båda hundarna i bild var de än är, och kameran står aldrig utanför rummet', async () => {
  const fel: string[] = [];
  const LAGEN: [string, (v: Varld) => void][] = [
    ['sover', (v) => (laget(v).katt.del = 0)], ['tassarna', (v) => (laget(v).katt.del = 1)], ['tråden', (v) => ((laget(v).katt.del = 2), (laget(v).katt.garn.lage = 'trad'))], ['pricken', (v) => (laget(v).katt.del = 3)],
  ];
  for (const [namn, satt] of LAGEN) {
    const v = await skapa(fore('katten'));
    satt(v);
    for (const [e, s] of [[[3, -949.5], [6.8, -951]], [[3, -951], [13.4, -951]], [[-3, -951], [-13.4, -951]], [[-13, -951], [13, -951]], [[-13, -975], [-13, -972]], [[13, -979], [12, -962]], [[-13, -951], [13, -985]], [[0, -950], [0, -986]]] as const) {
      stall(v, 0, e[0], e[1], 0), stall(v, 1, s[0], s[1], 0), (v.stegNr += 60);
      const k = await kameran(v), var_ = `${namn} ${e} | ${s}`;
      if (!k) { fel.push(`${var_}: ingen egen kamera`); continue; }
      const { x, y, z } = k.position;
      if (Math.abs(x) > 6.6 || y < 1.2 || y > 18.5 || z < CHEFEN.z1 || z > CHEFEN.z0 + 26) fel.push(`${var_}: kameran står på ${[x, y, z].map((n) => n.toFixed(1))}`);
      for (const i of [0, 1]) if (!syns(k, v.hundar[i])) fel.push(`${var_}: hund ${i} är utanför bilden`);
    }
  }
  expect(fel).toEqual([]);
});
test('ramlar den stora ner medan den lilla är inne i låset följer kameran med henne', async () => {
  const v = await skapa(fore('laset')), q = laget(v).las;
  q.del = 1;
  Object.assign(v.hundar[0], { x: 1, y: 8.35, z: SISTA.z + 0.68 });
  stall(v, 1, -4.4, -936, 0);
  const { kameran: egen } = await import('../src/spelskarm/kontor/stamning');
  // Då är det hundarna som bestämmer var den står, inte låset.
  expect((egen(v) as { z?: number } | null)?.z).toBeUndefined();
  stall(v, 1, 1.8, SISTA.bok.z - 0.6, SISTA.bok.topp);
  const uppe = await kameran(v);
  expect([0, 1].map((i) => syns(uppe!, v.hundar[i]))).toEqual([true, true]);
});
