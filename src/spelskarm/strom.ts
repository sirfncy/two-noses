import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, dimma, farga, ihop, pa, ring, sak, slump, svarv, tiden } from './former';
import { Flock, ihav } from './havsfarg';
import { sten } from './klippor';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos } = Math, N = 64;

/**
 * Strömmen ur hålet i revet: ljusa strimmor som far förbi från höger till vänster och tynar bort där vattnet är lugnt.
 * Kåda håller i ringen, och då dras kulan i andra änden av kedjan in i hålet som en propp, och strimmorna tynar bort.
 */
export function strommen(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const q = hav.revet.strom;
  if (!q) return;
  const { p } = q, z = p.ring.z, bredd = p.z0 - p.z1, form = new THREE.SphereGeometry(0.5, 8, 5), slumpen = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  for (let i = 0; i < N; i++) slumpen.setXYZW(i, slump(i, 1), slump(i, 2), slump(i, 3), slump(i, 4));
  form.setAttribute('s', slumpen);
  const kraft = { value: 1 }, strimmor = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, kraft, dn: dimma.nara, dl: dimma.langt },
    vertexShader: `uniform float tid,kraft;attribute vec4 s;varying float vA,vD;varying vec3 vN;
void main(){float f=fract(s.x+tid*(.36+s.w*.2)),x=13.6-f*${(13.6 - p.lugnt[1]).toFixed(1)},l=1.+s.y*1.7;
// Strimmorna sprider sig som en solfjäder ur hålet.
float ut=smoothstep(0.,.22,f),zz=${z.toFixed(1)}+(s.z-.5)*(2.2+ut*${(bredd - 3).toFixed(1)}),yy=1.1+(s.y-.4)*(1.6+ut*2.6)+sin(tid*2.+s.x*30.+x*.5)*.12;
vec3 p=vec3(x+position.x*l*2.6,max(.12,yy)+position.y*.07+sin(position.x*3.+tid*6.+s.x*9.)*.05,zz+position.z*.07);
vec4 mv=viewMatrix*vec4(p,1.);vD=-mv.z;vA=sin(f*3.1416)*(1.-abs(position.x)*1.2)*kraft;vN=normal;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float dn,dl;varying float vA,vD;varying vec3 vN;void main(){float a=vA*.75*(1.-smoothstep(dn,dl,vD))*smoothstep(3.,6.,vD);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.75,.95,1.),vec3(1.),step(0.,vN.y)),a);
#include <colorspace_fragment>
}`,
  }), N);
  strimmor.frustumCulled = false;
  strimmor.renderOrder = 3;
  vy.lagg(strimmor, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z;

  // Halsen i revet: en tjock läpp av korall runt ett mörkt hål. Berget runt om är `nosform`.
  const { hal } = p, lapp = (x: number, y: number, c: number) => (brus(x * 2, y * 2, c * 2) > 0.55 ? '#ffb39c' : '#ff7d73');
  vy.lagg(ihav(sak(ihop([
    pa(farga(new THREE.TorusGeometry(1.42, 0.36, 10, 34), lapp), 0, 0, 0, [0, P / 2, 0]), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + slump(i, 3) * 0.3, s = 0.12 + slump(i, 5) * 0.12; return pa(boll(s, i % 3 ? '#ffb39c' : '#ffd84d', 9), -0.24 + slump(i, 7) * 0.1, cos(a) * (1.5 + slump(i, 9) * 0.2), sin(a) * (1.5 + slump(i, 9) * 0.2)); }),
    pa(svarv([[0, -1.4], [0.9, -1.2], [1.4, -0.2], [1.38, 0]], '#152a44', 20), 0.1, 0, 0, [0, 0, P / 2]),
  ]), 0.05)), hal, 1.45, z);
  // Kulan, kedjan och ringen på sin sten.
  const kula = vy.lagg(ihav(sak(ihop([boll(1.08, (_x, y) => (Math.abs(y) < 0.2 ? '#fff4dc' : '#f2543f'), 20), pa(ring(0.2, 0.06, '#ffc933'), -1.12, 0, 0, [P / 2, 0, 0])]), 0.045)), 15, 1.45, z);
  const { x } = p.ring;
  vy.lagg(ihav(sak(ihop([pa(sten(0.62, 7, '#8b7bb0'), 0, 0.12, 0, [0, 0, 0], [1.1, 0.75, 1.1]), pa(boll(0.16, '#ffc933', 10), 0, 0.56, 0)]), 0.045)), x + 1.35, 0, z);
  const L = 15, lankar = new Flock(pa(ring(0.1, 0.036, '#ffd76a', 2 * P, [5, 11]), 0, 0, 0, [0, 0, 0], [1, 1.5, 1]), L, 0.028), handtag = ihav(sak(ihop([ring(0.3, 0.075, '#ffc933'), ...[0.6, 2.2, 4.1].map((a) => pa(boll(0.05, '#fff2b8', 6), cos(a) * 0.3, sin(a) * 0.3, 0.07))]), 0.035), 0.035);
  vy.lagg(lankar.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z;
  vy.lagg(handtag, x, 0.7, z);
  const nu = new THREE.Vector3(x, 0.7, z), o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0), hall = vy.ring(1.15, 'klibb', 'hall', x, 0.06, z);
  vy.grepp.set('ringen', () => ({ p: nu.toArray(), r: 0.12, ut: 0.36 }));
  let bubbla = 0, k = 0;
  vy.uppdatera.push((t, dt) => {
    const stor = vy.v.hundar[vy.v.med('klibb')], nara = Math.hypot(stor.x - x, stor.z - z), haller = stor.fast === 'ringen';
    hall.rita(t, dt, { visa: nara < 10 && !vy.v.ben.has(p.ben), nara: nara < 2.8, haller });
    k += (q.dampad - k) * Math.min(1, dt * 10);
    kraft.value = 1 - k;
    if (!kula.visible) return;
    // Trycket får kulan att darra, både ute och i hålet.
    const skak = 0.05 * (1 - k) + 0.02 * k;
    kula.position.set(hal + 1.75 - 1.6 * k + sin(t * 23) * skak, 1.45 + sin(t * 19) * skak, z + cos(t * 27) * skak);
    kula.rotation.x = sin(t * 3) * 0.2 * (1 - k);
    nu.set(x - 0.35 * k + sin(t * 2.4) * 0.03 * (1 - k), 0.72 + 0.12 * k, z);
    handtag.position.copy(nu);
    handtag.rotation.set(0, P / 2 + 0.5 * (1 - k), sin(t * 2.6) * 0.12 * (1 - k));
    a.set(nu.x + 0.3, nu.y, nu.z);
    b.set(kula.position.x - 1.3, kula.position.y, kula.position.z);
    for (let i = 0; i < L; i++) {
      const u = (i + 0.5) / L;
      o.position.lerpVectors(a, b, u).y -= 4 * (0.42 - 0.38 * k) * u * (1 - u);
      o.quaternion.setFromUnitVectors(UPP, d.subVectors(b, a).normalize());
      o.rotateY((i % 2) * (P / 2) + 0.3);
      o.scale.set(1, a.distanceTo(b) / (L * 0.24), 1);
      o.updateMatrix();
      lankar.m.setMatrixAt(i, o.matrix);
    }
    lankar.klar();
    if ((bubbla -= dt * (1 - k * 0.8)) < 0) (bubbla = 0.12), bubblor.ny(hal - 0.6, 1.2 + Math.random() * 0.8, z + (Math.random() - 0.5) * 1.6, 0.05 + Math.random() * 0.1, 0.4);
  });
}
