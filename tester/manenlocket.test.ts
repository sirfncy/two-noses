import { expect, test } from 'vitest';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { manen } from '../src/varldar/manen';
import { spelare } from './spela';
import { visad } from './vyn';

/** Solcellen rullar av månbilen när den kraschar. Vägen räknas från platsen där den lägger sig, så att den följer med när banan flyttas. Annars far den iväg genom hela dalen och tillbaka i en enda bild. */
test('när månbilen kraschar far inget iväg', async () => {
  const { skapa, vidSkal } = spelare(manen), v = await skapa(vidSkal(0, ['landaren'])), k = [new Kompis(true), new Kompis(true)], { bilen } = v.egna as Rymd, forr = new Map<string, THREE.Vector3>(), langst = { m: 0, var: '' }, p = new THREE.Vector3();
  let vy: Awaited<ReturnType<typeof visad>> | null = null, t = 0, sedan = 0;
  while (t < 120 && sedan < 4) {
    const fore = v.hundar.map((h) => ({ ...h }));
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    t += INST.steg;
    if (bilen.lage !== 'stannar' && bilen.lage !== 'klar') continue;
    sedan += INST.steg;
    vy ??= await visad(v);
    vy.vy.rita(v, fore, 1, t, INST.steg);
    vy.scen.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
      o.getWorldPosition(p);
      const f = forr.get(o.uuid), m = f?.distanceTo(p) ?? 0;
      if (sedan > 0.2 && m > langst.m) (langst.m = m), (langst.var = `${sedan.toFixed(2)} s: ${f!.toArray().map((q) => q.toFixed(1))} till ${p.toArray().map((q) => q.toFixed(1))}`);
      forr.set(o.uuid, p.clone());
    });
  }
  expect(sedan).toBeGreaterThan(3.9);
  expect(langst.m, langst.var).toBeLessThan(4);
}, 200_000);
