import * as THREE from 'three';
import { ihop, kantad, kontur, malat, type Klipp } from '../former';
import type { Varldsvy } from '../varldsvy';
import type { G } from './form';
import { klippt } from './klipp';
import type { Snitt } from './snitt';

const BORTA = new THREE.Matrix4().makeScale(0, 0, 0);
/** Lederna står redan i världens mått, så det finns inget att räkna om. Den vars grupp är gömd krymper till ingenting. */
class Leder extends THREE.Skeleton {
  override update() {
    this.bones.forEach((led, i) => {
      let p: THREE.Object3D | null = led;
      while (p?.visible) p = p.parent;
      (p ? BORTA : led.matrixWorld).toArray(this.boneMatrices as unknown as number[], i * 16);
    });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

/**
 * Allt stelt som rör sig i ett stycke av kontoret, i ett enda ritanrop. `sak()` används som den vanliga i `former.ts`, men det som kommer tillbaka är ett osynligt led.
 * Ledet läggs i en grupp och flyttas som vanligt, och grafikkortet ritar formen där ledet står. Sist, när allt är med, kommer `bygg()`.
 */
export class Samling {
  private former: G[] = [];
  private leder: THREE.Bone[] = [];
  constructor(private kant = 0.045) {}
  sak(form: G | G[], kant = this.kant): THREE.Object3D {
    const g = kantad(Array.isArray(form) ? ihop(form) : form, kant / this.kant), n = g.attributes.position.count, led = new THREE.Bone();
    g.deleteAttribute('uv');
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : this.leder.length)), 4));
    g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 255)), 4, true));
    this.former.push(g);
    this.leder.push(led);
    return led;
  }
  /** En form på sin plats i rummet. */
  lagg(vy: Varldsvy, form: G | G[], x: number, y: number, z: number, kant = this.kant): THREE.Object3D {
    const led = this.sak(form, kant);
    led.position.set(x, y, z);
    vy.rot.add(led);
    return led;
  }
  /** `z` och `d` är mitten och längden på stycket, som för allt annat i `vy.bitar`. Det som kommer tillbaka är raden där: far allt i väg tillsammans, skriv var det är nu i den. */
  bygg(vy: Varldsvy, z: number, d: number, q: Snitt | null = null) {
    const form = ihop(this.former.splice(0)), skelett = new Leder(this.leder, this.leder.map(() => new THREE.Matrix4())), g = new THREE.Group();
    for (const m of [new THREE.SkinnedMesh(form, q?.material ?? malat), new THREE.SkinnedMesh(form, q ? q.kontur(this.kant) : kontur(this.kant))]) {
      m.bind(skelett, new THREE.Matrix4());
      m.frustumCulled = false;
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, z), d / 2 + 14);
      g.add(m);
    }
    const [kropp, linje] = g.children;
    kropp.castShadow = kropp.receiveShadow = true;
    linje.userData.kontur = true;
    vy.rot.add(g);
    const bit: { g: THREE.Object3D; z: number; d: number; klipp?: Klipp } = { g, z, d };
    bit.klipp = klippt(kropp as THREE.Mesh, z, d, 20, bit);
    vy.bitar.push(bit);
    return bit;
  }
}
