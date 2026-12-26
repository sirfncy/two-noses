import * as THREE from 'three';
import { tvillingar } from './sikten';

type Ritbar = THREE.Mesh | THREE.Sprite | THREE.Points;
const ritbar = (o: THREE.Object3D): o is Ritbar => o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points;
const storlek = (o: Ritbar) => (o.geometry.attributes.position as THREE.BufferAttribute | undefined)?.count ?? 0;

/** Former med leder har ett eget program. Lös från världen (`DetachedBindMode`) blir provet lika litet som de andra. */
function skinnprov(o: THREE.SkinnedMesh) {
  const q = new THREE.SkinnedMesh(o.geometry, o.material);
  q.bindMode = THREE.DetachedBindMode;
  q.bind(o.skeleton, o.bindMatrix);
  return q;
}

/**
 * Grafikkortet gör i ordning varje material första gången det ritas, och då stannar bilden till. Därför ritas ett prov av varje sort redan i den första bilden
 * av en ny värld eller scen, även av det som är gömt eller långt bort. Det händer bakom ljuset som täcker bygget. Proven är för små för att synas, och svaret tar bort dem igen.
 */
export function varmUpp(scen: THREE.Scene, kam: THREE.Camera) {
  const prov = new Map<string, Ritbar>(), allt = new THREE.Group();
  let titthal = false;
  scen.traverse((o) => {
    if (o.userData.titthal) titthal = true;
    if (!ritbar(o) || Array.isArray(o.material)) return;
    const flera = o instanceof THREE.InstancedMesh, sort = [o.material.uuid, o.type, flera && (o.instanceColor ? 'farger' : 'flera'), o.castShadow, o.receiveShadow, ...Object.keys(o.geometry.attributes).sort()].join();
    const nu = prov.get(sort);
    if (!nu || storlek(o) < storlek(nu)) prov.set(sort, o);
  });
  // Ett material som kan få ett titthål har en tvilling, se `sikten.ts`. Den behövs bara i de världar som har titthål.
  const med = [...prov.values()].flatMap((o) => { const m = o.material as THREE.Material, hal = titthal && tvillingar.get(m); return hal ? [[o, m], [o, hal]] : [[o, m]]; }) as [Ritbar, THREE.Material][];
  for (const [o, m] of med) {
    const q = o instanceof THREE.Sprite ? new THREE.Sprite(m as THREE.SpriteMaterial) : o instanceof THREE.Points ? new THREE.Points(o.geometry, m) : o instanceof THREE.InstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : o instanceof THREE.SkinnedMesh ? skinnprov(o) : new THREE.Mesh(o.geometry, m);
    if (q instanceof THREE.InstancedMesh) Object.assign(q, { instanceMatrix: (o as THREE.InstancedMesh).instanceMatrix, instanceColor: (o as THREE.InstancedMesh).instanceColor });
    Object.assign(q, { castShadow: o.castShadow, receiveShadow: o.receiveShadow, frustumCulled: false, customDepthMaterial: o.customDepthMaterial });
    allt.add(q);
  }
  kam.updateMatrixWorld();
  kam.getWorldDirection(allt.position).multiplyScalar(20).add(kam.position);
  allt.scale.setScalar(1e-5);
  scen.add(allt);
  return () => void scen.remove(allt);
}
