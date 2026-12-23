import * as THREE from 'three';
import { pilform, Visare } from './pilar';
import { VEMFARG } from './ringar';

/** En pil för något som kräver båda hundarna: blå till vänster och gul till höger, som ringarna. */
export function tvapil() {
  const q = new Visare('skall'), pil = q.g.children[0] as THREE.Mesh, hel = pilform('skall', 1.15), g = hel.index ? hel.toNonIndexed() : hel, p = g.attributes.position, c = g.attributes.color, bla = new THREE.Color(VEMFARG.skall), gul = new THREE.Color(VEMFARG.klibb), P: number[] = [...p.array], C: number[] = [...c.array];
  for (let i = 0; i < p.count; i += 3) {
    if (Math.abs(c.getX(i) - bla.r) + Math.abs(c.getZ(i) - bla.b) > 0.02) continue;
    // Den del av triangeln som ligger till höger om mitten målas gul ovanpå.
    const h = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)), ut: THREE.Vector3[] = [];
    h.forEach((a, k) => {
      const b = h[(k + 1) % 3];
      if (a.x >= 0) ut.push(a);
      if (a.x >= 0 !== b.x >= 0) ut.push(a.clone().lerp(b, a.x / (a.x - b.x)));
    });
    for (let k = 2; k < ut.length; k++) for (const v of [ut[0], ut[k - 1], ut[k]]) P.push(v.x, v.y + 0.004, v.z), C.push(gul.r, gul.g, gul.b);
  }
  const ny = new THREE.BufferGeometry();
  ny.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  pil.geometry = ny;
  return q;
}
