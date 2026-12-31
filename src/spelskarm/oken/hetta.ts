import * as THREE from 'three';
import { GLODEN, OKEN } from '../../varldar/oknen';
import { dimma, slump, tiden } from '../former';
import { nara, type Del, type Scen } from './del';

/** Hettan som stiger ur den solvarma sanden: tunna slingor som vrider sig uppåt och försvinner. Där det är skugga stiger ingenting. */
export function hettan({ vy, o }: Scen): Del {
  const LED = 9, H = 1.25, p: number[] = [], ix: number[] = [];
  for (let i = 0; i <= LED; i++) for (const s of [-1, 1]) p.push(s * 0.5, i / LED, 0);
  for (let i = 0; i < LED; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const plats: [number, number][] = [];
  OKEN.hetta.falt.forEach(([x0, x1, z0, z1], n) => {
    const [a, b] = [Math.max(x0, -13), Math.min(x1, 13)], nx = Math.round((b - a) / 2.7), nz = Math.round((z1 - z0) / 2.7);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) plats.push([a + ((i + 0.2 + slump(i * 7 + k, n) * 0.6) / nx) * (b - a), z0 + ((k + 0.2 + slump(k * 5 + i, n + 3) * 0.6) / nz) * (z1 - z0)]);
  });
  const g = new THREE.InstancedBufferGeometry(), styrka = new THREE.InstancedBufferAttribute(new Float32Array(plats.length), 1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setIndex(ix);
  g.setAttribute('plats', new THREE.InstancedBufferAttribute(Float32Array.from(plats.flatMap(([x, z], i) => [x, z, slump(i, 9)])), 3)).setAttribute('styrka', styrka);
  g.instanceCount = plats.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt },
    vertexShader: `attribute vec3 plats;attribute float styrka;uniform float tid;varying float vA,vX;
void main(){float f=fract(tid*(.42+plats.z*.2)+plats.z*7.),y=position.y;
float v=sin(y*8.+plats.z*20.-tid*3.4)*.11*(.4+y);
vA=styrka*smoothstep(0.,.25,f)*(1.-smoothstep(.55,1.,f))*smoothstep(0.,.25,y)*(1.-smoothstep(.6,1.,y));vX=position.x*2.;
vec4 mv=viewMatrix*vec4(plats.x+v,.12+f*.75+y*${H.toFixed(2)},plats.y,1.);mv.x+=position.x*.15;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: 'varying float vA,vX;void main(){float a=vA*(1.-smoothstep(.35,1.,abs(vX)));if(a<.02)discard;gl_FragColor=vec4(mix(vec3(1.,.72,.35),vec3(1.,.98,.82),1.-smoothstep(.1,.7,abs(vX))),a*.8);\n#include <colorspace_fragment>\n}',
  }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  vy.rot.add(m);
  let nu = 0;
  return {
    rita(_b, _t, dt) {
      m.visible = nara(vy, -10, -84, 40, 6) || nara(vy, GLODEN.z0, GLODEN.z1, 40, 6);
      if (!m.visible) return;
      const a = styrka.array as Float32Array, sol = 1 - o.sol.mork;
      // Några åt gången, det räcker gott.
      for (let k = 0; k < plats.length; k++) {
        if ((k + nu) % 4) continue;
        const mal = sol > 0.2 && !o.sol.svalt(...plats[k]) ? sol : 0;
        a[k] += (mal - a[k]) * Math.min(1, dt * 4 * 5);
      }
      nu++;
      styrka.needsUpdate = true;
    },
  };
}
