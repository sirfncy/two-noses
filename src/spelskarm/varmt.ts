import * as THREE from 'three';

type Ritbar = THREE.Mesh | THREE.Sprite | THREE.Points;
const ritbar = (o: THREE.Object3D): o is Ritbar => o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points;
const skinnad = (o: THREE.SkinnedMesh, m: THREE.Material) => { const q = new THREE.SkinnedMesh(o.geometry, m); q.bind(o.skeleton, new THREE.Matrix4()); return q; };
const storlek = (o: Ritbar) => (o.geometry.attributes.position as THREE.BufferAttribute | undefined)?.count ?? 0;

/**
 * Grafikkortet gör i ordning varje material första gången det ritas, och då stannar bilden till. Därför ritas ett prov av varje sort redan i den första bilden
 * av en ny värld eller scen, även av det som är gömt eller långt bort. Det händer bakom ljuset som täcker bygget. Proven är för små för att synas, och svaret tar bort dem igen.
 */
export function varmUpp(scen: THREE.Scene, kam: THREE.Camera) {
  const prov = new Map<string, Ritbar>(), allt = new THREE.Group();
  scen.traverse((o) => {
    if (!ritbar(o) || Array.isArray(o.material)) return;
    const flera = o instanceof THREE.InstancedMesh, sort = [o.material.uuid, o.type, flera && (o.instanceColor ? 'farger' : 'flera'), o.castShadow, o.receiveShadow, ...Object.keys(o.geometry.attributes).sort()].join();
    const nu = prov.get(sort);
    if (!nu || storlek(o) < storlek(nu)) prov.set(sort, o);
  });
  for (const o of prov.values()) {
    const m = o.material as THREE.Material, q = o instanceof THREE.Sprite ? new THREE.Sprite(m as THREE.SpriteMaterial) : o instanceof THREE.Points ? new THREE.Points(o.geometry, m) : o instanceof THREE.InstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : o instanceof THREE.SkinnedMesh ? skinnad(o, m) : new THREE.Mesh(o.geometry, m);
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
