import { expect, test } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { lostaFore, type Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { UPP } from '../src/regler/kontor/flygning';
import { djungeln } from '../src/varldar/djungeln';
import { kontoret } from '../src/varldar/kontoret';
import { korallrevet } from '../src/varldar/korallrevet';
import { manen } from '../src/varldar/manen';
import { oken } from '../src/varldar/oknen';
import { storbygget } from '../src/varldar/storbygget';
import { spelare, stall } from './spela';

/** Den lilla syns alltid när de åker något ihop: den stora sitter aldrig mitt framför, sett från kameran. */
const Z = djungeln.moment.find((m) => m.id === 'plattan')!.z + 8, VID_FORSEN = { liten: [-1.4, Z], stor: [1.4, Z] } as const;
const FALL: [namn: string, bana: Bana, skal: number, moment: string, mest: number, vid?: { liten: readonly [number, number]; stor: readonly [number, number] }][] = [
  ['grävmaskinen', storbygget, 2, 'gravaren', 0.04],
  ['ubåten', korallrevet, 3, 'ubaten', 0.025],
  ['månbilen', manen, 0, 'bilen', 0.07],
  ['kamelerna', oken, 2, 'kamelryggar', 0.05],
  ['mattan', oken, 5, 'mattan', 0.04],
  ['krokodilerna', djungeln, 5, 'krokodilerna', 0.07],
  ['stenen i lavaforsen', djungeln, 6, 'plattan', 0.06, VID_FORSEN],
  ['pappersflygplanet', kontoret, 2, 'flygturen', 0.04, UPP],
];
const p = new THREE.Vector3(), q = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
/** Skymmer den stora den här punkten? Han är ett klot kring huvudet och ett kring kroppen. */
const skymd = (kam: THREE.Vector3, punkt: THREE.Vector3, stor: THREE.Object3D) => [[0.95, 0.2, 0.42], [0.45, 0, 0.42]].some(([y, z, r]) => {
  a.copy(punkt).sub(kam);
  b.copy(stor.localToWorld(q.set(0, y, z))).sub(kam);
  const t = b.dot(a) / a.lengthSq();
  return t > 0 && t < 0.98 && b.addScaledVector(a, -t).length() < r;
});

test.each(FALL)('den lilla syns bakom den stora: %s', async (_, bana, skal, moment, mest, vid) => {
  const { skapa, vidSkal } = spelare(bana), alla = lostaFore(bana, bana.skalar.length - 1), v = await skapa(vidSkal(skal, alla.slice(0, alla.indexOf(moment)))), k = [new Kompis(true), new Kompis(true)], w = await visad(v);
  const e = v.med('skall'), s = v.med('klibb');
  if (vid) stall(v, e, ...vid.liten), stall(v, s, ...vid.stor);
  let bilder = 0, dolda = 0, dar = false;
  for (let n = 0; n < 100 * 60 && !(dar && v.moment()?.id !== moment); n++) {
    dar ||= v.moment()?.id === moment;
    w.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (!dar || n % 6 || (!['krokodilerna', 'kamelryggar'].includes(moment) && !v.hundar[e].ombord)) continue;
    w.scen.updateMatrixWorld(), w.kam.updateMatrixWorld();
    const [E, S] = [w.hundar[e].f.g, w.hundar[s].f.g];
    bilder++;
    dolda += +[[0, 0.62, 0.12], [0, 0.3, 0]].every((d) => skymd(w.kam.position, E.localToWorld(p.set(d[0], d[1], d[2])), S));
  }
  expect(bilder).toBeGreaterThan(40);
  expect(dolda / bilder).toBeLessThan(mest);
});
