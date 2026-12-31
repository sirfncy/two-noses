import * as THREE from 'three';
import type { Klipp } from '../former';

/** Det som ligger nedanför bilden ritas inte, men kastar skugga in i den så länge det är nära. Det som är långt borta kastar ingen skugga alls. Kroppen och linjen delar på samma form. Med `bit` följer platsen med det som flyttar sig. */
export function klippt(kropp: THREE.Mesh, z0: number, d0: number, hojd = 20, bit?: { z: number; d?: number }): Klipp {
  const form = kropp.geometry, skuggar = kropp.castShadow;
  let syns = Infinity;
  kropp.onBeforeShadow = () => form.setDrawRange(0, Infinity);
  kropp.onAfterShadow = () => form.setDrawRange(0, syns);
  return (_fran, _till, _kontur, skugga, nederkant = Infinity) => {
    const z = bit?.z ?? z0, d = bit?.d ?? d0;
    syns = z - d / 2 > nederkant ? 0 : Infinity;
    form.setDrawRange(0, syns);
    // Solen kastar skuggan 0,6 m framåt för varje meter saken är hög. Det som slutar längre nedanför bilden än så når aldrig in i den.
    kropp.castShadow = skuggar && z + d / 2 > skugga && z - d / 2 < nederkant + hojd * 0.6 + 2;
  };
}
