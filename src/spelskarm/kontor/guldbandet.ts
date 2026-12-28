import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import { kontur } from '../former';
import { halsband, type figur } from '../hund';
import { klotfalt } from '../mjuk';

/** Det lysande gyllene halsbandet som hundarna får när allt godis i hela spelet är hittat. Det följer hundens egen hals, precis utanför det vanliga. */
type Figur = ReturnType<typeof figur>;
const GULD = new THREE.Color('#ffd23f'), LJUS = new THREE.Color('#fff3b8'), MORK = new THREE.Color('#e89a1c');

/** En mjuk glans som alltid är vänd mot kameran. En som lyser på golvet ska ligga ner (`ligger`), annars skär golvet av den med en rak kant. */
export function glans(farg: string, r: number, styrka: number, ligger = false) {
  const plats = ligger ? 'vec4 m=modelViewMatrix*vec4(position.x*r,0.,-position.y*r,1.);' : 'vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*r*length(modelMatrix[0].xyz);';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { farg: { value: new THREE.Color(farg) }, styrka: { value: styrka }, r: { value: r } },
    vertexShader: `uniform float r;varying vec2 vP;void main(){vP=position.xy;${plats}gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'uniform vec3 farg;uniform float styrka;varying vec2 vP;void main(){float d=max(0.,1.-length(vP));gl_FragColor=vec4(farg*styrka*d*d,1.);\n#include <colorspace_fragment>\n}',
  }));
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

/** Bandet med sin mitt i origo, och platsen där mitten hör hemma i hundens `kropp`. */
export function guldband(k: Karaktar) {
  const { y, z } = k.figur.halsband, q = klotfalt(k.figur.kropp), g = halsband({ ...k, farg: '#ffd23f' }, (a, b, c) => q(Math.abs(a), b, c)).translate(0, -y, -z).scale(1.09, 1.09, 1.09), n = g.attributes.normal, c = g.attributes.color, f = new THREE.Color();
  // Det lyser av sig självt: ljusast upptill och djupare guld undertill, aldrig i skugga.
  for (let i = 0; i < c.count; i++) {
    const upp = n.getY(i) * 0.5 + 0.5;
    f.copy(MORK).lerp(GULD, Math.min(1, upp * 1.7)).lerp(LJUS, Math.max(0, upp * 1.5 - 0.85));
    c.setXYZ(i, f.r, f.g, f.b);
  }
  const o = new THREE.Group(), kant = new THREE.Mesh(g, kontur(0.03)), sken = glans('#ffca45', 0.95, 0.42);
  o.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })), kant, sken);
  return { o, plats: new THREE.Vector3(0, y - k.figur.framben[0][0][1], z), sken: (sken.material as THREE.ShaderMaterial).uniforms.styrka as { value: number } };
}
/** Sätter halsbandet på en hund, och tar bort det igen. */
export function pahals(f: Figur, k: Karaktar) {
  const b = guldband(k);
  b.o.position.copy(b.plats);
  f.kropp.add(b.o);
  return b;
}
