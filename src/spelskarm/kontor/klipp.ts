import * as THREE from 'three';
import type { Klipp } from '../former';

/** Det som ligger nedanför bilden ritas inte, men kastar skugga in i den så länge det är nära. Det som är långt borta kastar ingen skugga alls. Kroppen och linjen delar på samma form. */
export function klippt(kropp: THREE.Mesh, z: number, d: number): Klipp {
  const form = kropp.geometry, skuggar = kropp.castShadow;
  let syns = Infinity;
  kropp.onBeforeShadow = () => form.setDrawRange(0, Infinity);
  kropp.onAfterShadow = () => form.setDrawRange(0, syns);
  return (_fran, _till, _kontur, skugga, nederkant = Infinity) => {
    syns = z - d / 2 > nederkant ? 0 : Infinity;
    form.setDrawRange(0, syns);
    kropp.castShadow = skuggar && z + d / 2 > skugga;
  };
}
