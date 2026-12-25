import * as THREE from 'three';
import { havfarg, kallt, styrka } from './fjallfarg';
import type { Fjallet } from '../regler/fjallet';
import { himmel, INNE } from './fjallhimmel';
import { slump } from './former';
import type { Hund } from './hund';
import { klotfalt, nat } from './mjuk';
import type { Varldsvy } from './varldsvy';

/** Molnens färg: vita upptill, blålila i skuggan under, och bleka långt bort. `vP_` är platsen i världen och `vH` höjden i molnet, från 0 till 1. */
export const molnfarg = kallt('fjallbulle', `
diffuseColor.rgb=mix(vec3(.2,.32,.76),vec3(.86,.92,1.),smoothstep(.02,.8,vH+(n3(vP_*.8)-.5)*.22));
float dr=n3(vec3(vP_.x*.05+tid*.06,tid*.04,vP_.z*.04));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.08,.95),smoothstep(.4,.7,dr)*.6);
glod=vec3(.02,.12,.09)*smoothstep(.4,.7,dr)*vH*skenstyrka+vec3(.07,.09,.17)*(.4+vH);`, {
  huvud: 'varying vec3 vP_;varying float vH;uniform vec3 havfarg;uniform float skenstyrka;\n', uniformer: { havfarg, skenstyrka: styrka },
  horn: ['varying vec3 vP_;varying float vH;\n', 'vH=clamp(position.y+.32,0.,1.);\n#ifdef USE_INSTANCING\nvP_=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvP_=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n'],
});
{
  const fore = molnfarg.onBeforeCompile;
  molnfarg.onBeforeCompile = (s, r) => {
    fore.call(molnfarg, s, r);
    s.uniforms.dolj = himmel.dolj;
    s.fragmentShader = `uniform float dolj;\n${s.fragmentShader}`.replace('#include <fog_fragment>', INNE).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,havfarg,smoothstep(34.,125.,length(vP_-cameraPosition))*.9);');
  };
}
/** Tre olika molntussar: runda bullar ovanpå och nästan platta under. */
export function molnform(nr: number) {
  const K: Parameters<typeof klotfalt>[0] = [[[0, 0.1, 0], [0, 0.12, 0], 0.42, 0.42, 0.1]];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + slump(nr, k) * 0.6, d = 0.42 + slump(nr, k + 9) * 0.22, r = 0.2 + slump(nr, k + 20) * 0.16, y = slump(nr, k + 30) * 0.12;
    K.push([[Math.cos(a) * d * 1.35, y, Math.sin(a) * d * 0.85], [Math.cos(a) * d * 1.3, y, Math.sin(a) * d * 0.8], r, r, 0.08]);
  }
  const f = klotfalt(K);
  // Under är molnet mjukt avskuret.
  return nat((x, y, z) => { const a = f(x, y, z), b = -0.14 - y, h = Math.max(0.16 - Math.abs(a - b), 0) / 0.16; return Math.max(a, b) + h * h * 0.04; }, [[-1.2, -0.4, -1], [1.2, 0.8, 1]], 0.13);
}
/** Tussar som ligger stilla på molnhavet, runt öarna och längre ut. Varje plats är [x, y, z, storlek]. Med `hoppa` ritas inte de som har hamnat bakom kameran. */
export function molntussar(vy: Pick<Varldsvy, 'rot' | 'bitar'>, platser: [number, number, number, number][], hoppa = false) {
  const o = new THREE.Object3D(), g = new THREE.Group(), [z0, z1] = platser.reduce(([a, b], p) => [Math.max(a, p[2]), Math.min(b, p[2])], [-1e9, 1e9]);
  for (let nr = 0; nr < 3; nr++) {
    // De som ligger längst bort kommer först, så att de sista går att hoppa över när kameran tittar framåt.
    const mina = platser.filter((_, i) => i % 3 === nr).sort((a, b) => a[2] - b[2]), m = new THREE.InstancedMesh(molnform(nr), molnfarg, mina.length);
    if (hoppa) m.onBeforeRender = (_, __, kamera) => { const e = kamera.matrixWorld.elements; m.count = e[10] < 0.6 ? mina.length : mina.filter((p) => p[2] - p[3] * 1.5 < e[14]).length; };
    mina.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z);
      o.rotation.y = slump(i, nr) * 6;
      o.scale.set(s, s * (0.8 + slump(i, nr + 5) * 0.4), s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.computeBoundingSphere();
    m.receiveShadow = true;
    g.add(m);
  }
  vy.rot.add(g);
  vy.bitar.push({ g, z: (z0 + z1) / 2, d: z0 - z1 + 120 });
}

/** Den som ramlar ner mellan öarna landar i ett litet moln, som bär upp hunden igen. */
export class Barmoln {
  private m: THREE.Mesh[];
  constructor(private vy: Varldsvy) {
    this.m = [0, 1].map((i) => {
      const m = new THREE.Mesh(molnform(i + 1), molnfarg);
      m.castShadow = m.visible = false;
      vy.rot.add(m);
      return m;
    });
  }
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const f = this.vy.v.egna as Fjallet;
    this.m.forEach((m, i) => {
      const moln = f.moln[i], p = hundar[i].f.g.position, mal = moln ? Math.min(1, (1 - moln.f) * 9, 0.35 + moln.f * 7) : 0, s = (m.userData.s = (m.userData.s ?? 0) + (mal - (m.userData.s ?? 0)) * Math.min(1, dt * 10));
      if (moln) m.position.set(p.x, p.y - 0.2 - (i ? 0.12 : 0), p.z), (m.rotation.y = Math.sin(t * 0.8 + i) * 0.4);
      else m.position.y -= dt * 0.8;
      m.visible = s > 0.03;
      const stor = (i === this.vy.v.med('klibb') ? 1.25 : 1) * s, bula = Math.sin(t * 5 + i) * 0.04;
      m.scale.set(stor * (1.05 + bula), stor * (0.85 - bula), stor * (1.05 + bula));
    });
  }
}
