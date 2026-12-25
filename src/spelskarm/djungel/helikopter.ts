import * as THREE from 'three';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, sak, svarv, utanSkugga } from '../former';
import { mjukdjur } from '../oken/form';
import { P, type G } from './vaxter';

/** Den gamla gula helikoptern: rund som ett ägg, med stora fönster utan glas, medar att landa på och en trött propeller. Nosen pekar åt +z i dess eget rum. */
const GUL = '#ffcf3f', MORK = '#e8a126', VIT = '#fff4d6', PLAT = '#8a94a6', ROD = '#e8584a';
function kroppen(): G[] {
  const skal = mjukdjur([[[0, 1.35, -0.1], [0, 1.3, 0.5], 1.42, 1.3, 0.5], [[0, 1.75, -1.2], [0, 2.15, -3.4], 0.62, 0.3, 0.8]], 0.21, (x, y, z) => (Math.abs(y - 1.12) < 0.12 ? VIT : y < 0.55 ? MORK : z < -3.1 ? ROD : Math.sin(x * 6 + z * 5) * Math.sin(y * 7) > 0.86 ? MORK : GUL));
  // Sittbrunnen är öppen uppåt: allt ovanför kanten i mitten skärs bort, så att hundarna syns.
  const p = skal.attributes.position, i = skal.index, inne = (k: number) => { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); return y > 1.28 && z > -0.72 && Math.abs(x) < 2; };
  if (i) { const kvar: number[] = []; for (let k = 0; k < i.count; k += 3) { const t = [0, 1, 2].map((q) => i.getX(k + q)); if (!t.every(inne)) kvar.push(...t); } skal.setIndex(kvar); }
  return [
    kantad(skal),
    // Golvet, sargen runt brunnen och två säten.
    kantad(pa(cyl(1.18, 1.0, 0.1, '#a8713f', 20), 0, 0.42, 0.25), 0), kantad(pa(farga(new THREE.TorusGeometry(1.27, 0.1, 8, 28).rotateX(P / 2), ROD), 0, 1.3, 0.24, [0, 0, 0], [1.03, 1, 0.86])),
    kantad(pa(cyl(1.24, 1.16, 0.86, '#c98a4c', 22), 0, 0.87, 0.24, [0, 0, 0], [1, 1, 0.84]), 0),
    // En ljus vägg bakom sätena, så att de som sitter där syns.
    kantad(pa(farga(new THREE.SphereGeometry(1.22, 24, 12).scale(1, 0.98, 0.16), (_x, y) => (y > 0.5 ? '#fff0c0' : '#ffe08a')), 0, 1.42, -0.74), 0.8),
    // Rutan där fram, bågen upp till propellern och lampan på nosen.
    ...[-1, 1].flatMap((k) => [kantad(ror([[k * 1.18, 1.28, 0.55], [k * 1.05, 2.3, 0.2], [k * 0.4, 3.0, -0.35], [0, 3.1, -0.45]], 0.075, PLAT, 12, 7)), kantad(ror([[k * 1.05, 1.25, -0.62], [k * 0.8, 2.3, -0.7], [0, 3.05, -0.5]], 0.075, PLAT, 10, 7))]),
    kantad(pa(cyl(0.3, 0.42, 0.5, PLAT, 12), 0, 3.12, -0.45)), kantad(pa(boll(0.24, '#fff0a8', 12), 0, 0.98, 1.72, [0, 0, 0], [1, 1, 0.6]), 0.8), kantad(pa(ring(0.25, 0.05, PLAT, P * 2, [6, 16]), 0, 0.98, 1.74), 0.6),
    // En glad mun av rost, och två nitar till ögon.
    ...[-1, 1].flatMap((k) => [kantad(pa(boll(0.13, VIT, 10), k * 0.52, 1.05, 1.62), 0.8), kantad(pa(boll(0.075, '#2b1d2b', 8), k * 0.53, 1.06, 1.72), 0)]), kantad(ror([[-0.42, 0.66, 1.66], [0, 0.54, 1.74], [0.42, 0.66, 1.66]], 0.035, '#a8543a', 8, 5), 0),
    // Medarna.
    ...[-1, 1].flatMap((k) => [kantad(ror([[k * 1.05, 0.12, 1.5], [k * 1.1, 0.02, 1.1], [k * 1.1, 0, -1], [k * 1.06, 0.08, -1.4]], 0.09, PLAT, 12, 7)), ...[0.62, -0.62].map((z) => kantad(ror([[k * 1.1, 0.04, z], [k * 0.85, 0.42, z]], 0.07, PLAT, 3, 6)))]),
    // Fenan.
    kantad(pa(boll(0.6, ROD, 12), 0, 2.62, -3.3, [0.3, 0, 0], [0.14, 1.1, 0.6])), kantad(pa(cyl(0.12, 0.12, 0.3, PLAT, 8), 0.24, 2.2, -3.3, [0, 0, P / 2])),
  ];
}
export class Heli {
  readonly g = new THREE.Group();
  /** Där startsnöret kommer ut, och där gnistan sitter. */
  readonly snore = new THREE.Vector3(1.32, 1.05, 0.75);
  readonly gnista = new THREE.Vector3(-1.5, 1.35, 0.5);
  private rotor: THREE.Group;
  private bak: THREE.Object3D;
  private skiva: THREE.Mesh;
  private varv = 0;
  /** Så fort går propellern, 0–1. */
  fart = 0;
  constructor() {
    const kropp = sak(ihop([...kroppen(), kantad(pa(boll(0.15, '#2f8fe0', 10), ...this.gnista.toArray())), kantad(pa(cyl(0.06, 0.1, 0.22, '#fff4d6', 8), -1.68, 1.35, 0.5, [0, 0, P / 2]), 0.7), kantad(pa(cyl(0.17, 0.17, 0.12, '#f2a91e', 12), 1.34, 1.05, 0.75, [0, 0, P / 2]), 0.8)]), 0.05);
    const blad = farga(svarv([[0, -2.75], [0.17, -2.6], [0.19, -1], [0.12, 0], [0.19, 1], [0.17, 2.6], [0, 2.75]], (_x, y) => (Math.abs(y) > 2.2 ? ROD : '#f5ead0'), 10).scale(1, 1, 0.22).rotateX(P / 2).rotateZ(P / 2), (_x, _y, z) => (Math.abs(z) > 2.2 ? ROD : '#f5ead0'));
    this.rotor = sak(ihop([kantad(blad), kantad(blad.clone().rotateY(P / 2)), kantad(pa(boll(0.24, ROD, 12), 0, 0.06, 0))]), 0.05);
    this.rotor.position.set(0, 3.44, -0.45);
    const bak = farga(new THREE.BoxGeometry(0.06, 1.3, 0.14), '#f5ead0');
    this.bak = sak(ihop([kantad(bak), kantad(bak.clone().rotateX(P / 2))]), 0.04);
    this.bak.position.set(0.42, 2.2, -3.3);
    this.skiva = new THREE.Mesh(new THREE.CircleGeometry(2.75, 40).rotateX(-P / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { o: { value: 0 }, v: { value: 0 } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float o,v;varying vec2 vP;void main(){float r=length(vP)/2.75,a=atan(vP.y,vP.x);float s=.5+.5*sin(a*4.+v*2.);gl_FragColor=vec4(mix(vec3(1.,.97,.86),vec3(.93,.4,.33),step(.82,r)),o*(.2+.22*s)*smoothstep(0.,.3,r));\n#include <colorspace_fragment>\n}',
    }));
    this.skiva.position.copy(this.rotor.position);
    this.skiva.renderOrder = 6;
    utanSkugga(this.bak);
    this.g.add(kropp, this.rotor, this.bak, this.skiva);
  }
  rita(dt: number, t: number) {
    this.varv += dt * this.fart * 24;
    this.rotor.rotation.y = this.varv;
    this.rotor.rotation.z = Math.sin(t * 9) * 0.03 * (1 - this.fart);
    this.rotor.scale.setScalar(1);
    this.bak.rotation.x = this.varv * 1.6;
    const u = (this.skiva.material as THREE.ShaderMaterial).uniforms;
    u.o.value = Math.max(0, this.fart - 0.35) * 1.5;
    u.v.value = this.varv;
    this.skiva.visible = this.fart > 0.36;
  }
}
