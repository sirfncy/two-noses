import { expect, test } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { appeltradet, KORGEN } from '../src/regler/appeltradet';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { storbygget } from '../src/varldar/storbygget';
import { spelare, stall } from './spela';

/** Äppelkorgen sitter bakom nacken på den lilla i alla lägen: när den springer, tittar upp, skäller och tömmer den i tråget. */
test('huvudet går aldrig in i korgen på ryggen', async () => {
  const { skapa, vidSkal } = spelare(storbygget), v = await skapa(vidSkal(2, lostaFore(storbygget, 3).filter((id) => id !== 'grisen')));
  stall(v, 0, -1, -210), stall(v, 1, 1, -210);
  const w = await visad(v), k = [new Kompis(true), new Kompis(true)], q = appeltradet(v), liten = v.med('skall'), p = new THREE.Vector3();
  const korg = w.scen.getObjectByName('korgen')!, huvud = (w.hundar[liten] as unknown as { f: { huvud: THREE.Object3D } }).f.huvud;
  const former: THREE.Mesh[] = [], /** Så stor del av huvudet som är inne i korgen, som mest. */ djupt = { bar: 0, tommer: 0 }, bilder = { bar: 0, tommer: 0 };
  huvud.traverse((o) => { if ((o as THREE.Mesh).isMesh) former.push(o as THREE.Mesh); });
  let buren = 0;
  for (let n = 0; n < 60 * 60 && v.moment()?.id === 'grisen'; n++) {
    w.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    // Den första sekunden är korgen på väg upp.
    buren = q.bar === null ? 0 : buren + 1;
    if (buren < 60 || n % 5) continue;
    w.scen.updateMatrixWorld();
    const lage = q.tommer ? 'tommer' : 'bar';
    let inne = 0, alla = 0;
    for (const m of former) {
      const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 3) {
        alla++;
        korg.worldToLocal(m.localToWorld(p.fromBufferAttribute(a, i)));
        inne += +(p.y > 0.03 && p.y < KORGEN.h && Math.hypot(p.x, p.z) < KORGEN.r * (0.74 + (0.2 * p.y) / KORGEN.h));
      }
    }
    bilder[lage]++;
    djupt[lage] = Math.max(djupt[lage], inne / alla);
  }
  expect(bilder.bar).toBeGreaterThan(20);
  expect(bilder.tommer).toBeGreaterThan(2);
  // Förr var en fjärdedel av huvudet inne i korgen. En tuss i nacken får snudda vid kanten.
  expect(Math.max(djupt.bar, djupt.tommer)).toBeLessThan(0.015);
});
