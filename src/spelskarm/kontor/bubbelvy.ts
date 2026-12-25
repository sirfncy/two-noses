import * as THREE from 'three';
import { MUR } from '../../regler/kontor/rorpost';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, BRUS, cyl, farga, glsl, ihop, kantad, lada, pa, piller, ring, ror, slump, storblad, svarv, tiden } from '../former';
import { manga } from '../gardsdjur';
import type { Hund } from '../hund';
import { KUPOL } from '../ubat';
import { hangd } from './dammen';
import { blanda, klam, mot, nara, type Del, type Scen } from './del';
import { bok, K, kloss, P, stall, vaxt, type G, type V3 } from './form';
import { ubatsform } from './riktiga';
import { skarm, skymmer, snittsak, titthal } from './snitt';

/** Revets minne: en mur av arkivlådor med ett akvarium ovanpå, och vattenautomaten bredvid. */
const { sin, cos } = Math;
const HAV = ['#4d9fb4', '#7cc3c9', '#dff0ee', '#3b86a6', '#a5d8d3'] as const;

/** Såpbubblor, stora och små, i ett enda ritanrop. Samma skimmer som bubblan runt en hund som har ramlat i. */
export const bubbelyta = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { tid: tiden },
  vertexShader: `uniform float tid;varying vec3 vN,vV,vP;varying float vI;
void main(){vI=float(gl_InstanceID)*1.7;vP=position;vec3 p=position*(1.+.024*sin(position.y*4.+tid*3.1+vI)+.02*sin(position.x*5.-tid*2.3+position.z*3.+vI));
vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `${BRUS}uniform float tid;varying vec3 vN,vV,vP;varying float vI;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV))),virvel=n3(vP*1.7+vec3(vI,-tid*.35,tid*.2));
vec3 skimmer=.72+.28*cos(6.2832*(vec3(0.,.33,.67)+k*1.1+virvel*.9+tid*.05+vI*.1)),f=mix(vec3(.86,.96,1.),skimmer,smoothstep(.15,.8,k));
float a=.13+.34*smoothstep(.2,.7,k)+.5*smoothstep(.55,.85,k);
vec2 q=(n.xy-vec2(-.44,.52))*mat2(.8,.6,-.6,.8);float g=max(1.-smoothstep(.75,1.,length(q/vec2(.13,.25))),.8*(1.-smoothstep(.6,1.,length((n.xy-vec2(.5,-.55))/vec2(.1,.07)))));
gl_FragColor=vec4(mix(f,vec3(1.),g),max(a,g*.9));
#include <colorspace_fragment>
}`,
});
/** Hunden paddlar med benen och gungar, som när den hänger i luften i en bubbla eller i ballonger. */
export function paddla(h: Hund, t: number, lut = 0.2, takt = 8) {
  for (const { m, fram, sida } of h.f.ben) m.rotation.x = sin(t * takt + (fram * sida > 0 ? 0 : P)) * 0.62 - fram * 0.25;
  h.f.g.rotation.z = sin(t * 2.3) * lut;
  h.f.g.rotation.x = sin(t * 1.7 + 1) * lut * 0.7;
}

/** En snäcka eller sjöstjärna som magnet på en arkivlåda. */
const sjostjarna = (r: number, f: string): G => ihop([...Array.from({ length: 5 }, (_, i) => pa(piller(r * 0.24, r * 0.72, f), sin(i * 1.2566) * r * 0.42, cos(i * 1.2566) * r * 0.42, 0, [0, 0, -i * 1.2566])), pa(boll(r * 0.36, f, 12), 0, 0, 0), ...[-1, 1].map((s) => pa(boll(r * 0.09, '#2b2230', 8), s * r * 0.14, r * 0.05, r * 0.33))]).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.55));
const fisken = (): G => ihop([pa(boll(0.3, '#ffffff', 16), 0, 0, 0, [0, 0, 0], [1.25, 0.95, 0.55]), ...[0.05, -0.16].map((x) => pa(ring(0.25, 0.045, '#d8d3ea', P * 2, [6, 16]), x, 0, 0, [0, P / 2, 0], [0.6, 1, 1])), pa(farga(new THREE.SphereGeometry(0.2, 10, 8), '#f0ecff'), -0.46, 0, 0, [0, 0, 0], [0.75, 1.15, 0.22]), pa(farga(new THREE.SphereGeometry(0.13, 8, 6), '#f0ecff'), 0, 0.29, 0, [0, 0, 0.3], [1.3, 0.7, 0.3]), ...[-1, 1].flatMap((s) => [pa(boll(0.085, '#ffffff', 10), 0.22, 0.07, s * 0.13), pa(boll(0.05, '#221b28', 8), 0.255, 0.07, s * 0.175)])]);

export function akvariet({ vy, pensel, k }: Scen): Del {
  const Z = MUR.z, H = MUR.h, FRAM = Z + MUR.d / 2;
  // ---------- Muren: arkivskåp i havets färger, fyra lådor i varje ----------
  const mur: G[] = [];
  for (let x = -14, i = 0; x < 13.9; i++) {
    const b = Math.min(2.5 + slump(i, 21) * 0.9, 14 - x), h = H - (i % 3 === 1 ? 0.24 : 0), f = HAV[(i * 2 + 1) % 5], m = x + b / 2, ut = i === 3 ? 2 : i === 8 ? 1 : -1;
    if (14 - x - b < 1.2) { mur.push(pa(kloss(14 - x - 0.05, h, MUR.d, f, 0.12), (x + 14) / 2, h / 2, Z)); }
    else mur.push(pa(kloss(b - 0.05, h, MUR.d, f, 0.12), m, h / 2, Z));
    const bb = 14 - x - b < 1.2 ? 14 - x : b, mm = x + bb / 2, lh = (h - 0.3) / 4;
    for (let j = 0; j < 4; j++) {
      const y = 0.18 + (j + 0.5) * lh, fr = j === ut ? 0.55 : 0;
      mur.push(pa(lada(bb - 0.32, lh - 0.1, 0.14 + fr, '#f4f8f7', 0.07), mm, y, FRAM + 0.02 + fr / 2), pa(cyl(0.055, 0.055, bb * 0.24, '#3a5260', 7), mm, y - 0.08, FRAM + 0.16 + fr, [0, 0, P / 2]), pa(brada(bb * 0.24, lh * 0.24, 0.05, '#ffe45c'), mm, y + lh * 0.2, FRAM + 0.1 + fr));
      // Den öppna lådan är full av mappar i alla färger.
      if (fr) for (let q = 0; q < 5; q++) mur.push(pa(lada(bb - 0.55, 0.62 + slump(q, i) * 0.16, 0.07, [K.gul, K.rosa, K.himmel, K.mint, K.orange][q], 0.04), mm + (slump(q, i + 2) - 0.5) * 0.1, y + lh * 0.42, FRAM - 0.1 + q * 0.13, [-0.12, 0, 0]));
    }
    x += bb;
  }
  // Ovanpå: hängande växter som liknar sjögräs, böcker och en snäcka i pennhållaren.
  const hang = (x: number, fro: number, f: string) => {
    mur.push(stall(svarv([[0.4, 0], [0.56, 0.5], [0.6, 0.62], [0.5, 0.62], [0, 0.52]], [K.orange, K.vit, K.rosa][fro % 3], 24), x, H, Z + 0.45));
    for (let i = 0; i < 9; i++) { const a = -1.4 + (i / 8) * 2.8, l = 1.1 + slump(i, fro) * 1.5; mur.push(ror([[x + sin(a) * 0.3, H + 0.55, Z + 0.45 + cos(a) * 0.3], [x + sin(a) * 0.75, H + 0.72, Z + 0.55 + cos(a) * 0.62], [x + sin(a) * 1, H + 0.1, FRAM + 0.24 + slump(i, fro + 1) * 0.12], [x + sin(a) * 1.05 + sin(i) * 0.12, H - l * 0.5, FRAM + 0.24], [x + sin(a) * 1.02, H - l, FRAM + 0.26]] as V3[], 0.055, f, 16, 5), ...[0.35, 0.65, 1].map((q) => pa(storblad(0.3, 0.3, f, [6, 4]), x + sin(a) * 1.04, H - l * q + 0.1, FRAM + 0.28, [2.4, i, 0]))); }
  };
  hang(-12.6, 4, '#58b07a');
  hang(3.75, 7, '#4da08a');
  mur.push(stall(bok(1.9, 0.42, 1.4, K.bla), -4.9, H, Z, 0.12), stall(bok(1.7, 0.36, 1.3, K.gul), -4.8, H + 0.42, Z, -0.1), stall(vaxt(0.62, 1.7, 9, '#fffaf0', ['#58b07a', '#7cc88a', '#3f8f7a'], 6), 12.6, H, Z), pa(boll(0.62, '#7cc3e8', 20), -10.1, H + 0.98, Z), pa(ring(0.72, 0.06, K.gul, P, [6, 20]), -10.1, H + 0.98, Z, [0, 0, -P / 2 - 0.3]), stall(cyl(0.34, 0.42, 0.16, K.gul, 20), -10.1, H + 0.08, Z), ...[[0.1, 0.2, 0.55], [-0.25, -0.1, 0.52], [0.3, -0.25, 0.46]].map(([x, y, z]) => pa(boll(0.24, '#7fc47a', 10), -10.1 + x, H + 0.98 + y, Z + z * 0.86, [0, 0, 0.4], [1.2, 0.8, 0.5])));
  for (const [x, y, r, f, v] of [[-1.75, 2.75, 0.34, '#ff9f8a', 0.2], [-0.35, 1.05, 0.3, '#ffc933', -0.3], [10.6, 1.7, 0.36, '#ff8fb8', 0.5], [-9.9, 1.3, 0.3, '#ffc933', 0.1]] as const) mur.push(pa(sjostjarna(r, f), x, y, FRAM + 0.22, [0, 0, v]));
  skarm(vy, Z, 3.6, mur, 0.045);
  // Barnets teckning av revet hänger i två magneter.
  const bild = hangd('hav', 2.3, 0.04);
  bild.position.set(8.2, 2.9, FRAM + 0.24);
  bild.rotation.z = -0.03;
  vy.rot.add(bild);
  vy.bitar.push({ g: bild, z: FRAM });

  // ---------- Akvariet ----------
  const AX = 8, AY = H + 0.26, AB = 6.2, AH = 2.3, AD = 1.9, koraller: G[] = [];
  koraller.push(pa(lada(AB + 0.24, 0.28, AD + 0.24, '#31566a', 0.08), 0, -0.12, 0), pa(lada(AB + 0.2, 0.2, AD + 0.2, '#31566a', 0.07), 0, AH, 0), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => pa(lada(0.09, AH, 0.09, '#31566a', 0.03), (s * AB) / 2, AH / 2, (q * AD) / 2))), pa(lada(AB * 0.5, 0.22, AD * 0.5, '#fff3c4', 0.09), 0, AH + 0.16, 0), pa(lada(AB - 0.1, 0.24, AD - 0.1, '#f3dfae', 0.1), 0, 0.12, 0));
  for (let i = 0; i < 5; i++) { const x = -2.5 + i * 1.3 + slump(i, 31) * 0.4, z = (slump(i, 32) - 0.5) * 1, f = ['#ff8f7a', '#ffb648', '#c88ae0', '#ff7fae', '#58c0b0'][i]; for (let j = 0; j < 6; j++) koraller.push(pa(piller(0.075, 0.5 + slump(j, i) * 0.5, f), x + (j - 2.5) * 0.12, 0.45 + slump(j, i + 4) * 0.14, z + (slump(j, i + 7) - 0.5) * 0.4, [0, 0, -(j - 2.5) * 0.22])); }
  for (let i = 0; i < 4; i++) koraller.push(pa(storblad(1.2 + slump(i, 41) * 0.5, 0.2, '#58b07a', [6, 3]), 1.9 + i * 0.24, 0.2, -0.5 + slump(i, 42) * 0.4, [0.1, i * 1.7, 0]));
  // Ubåten från resan står på botten, som en leksak med tunnare linjer.
  const LEKSAK: [number, number, number, V3, V3] = [-0.55, 0.62, 0.36, [0, -0.9, 0], [0.27, 0.27, 0.27]];
  const leksak = [pa(ubatsform(0.09).fast, ...LEKSAK), pa(ihop(KUPOL.map((q) => pa(farga(new THREE.SphereGeometry(q.r, 18, 8, 0, 2 * P, 0, P / 2), '#dff6ff'), 0, q.y, q.z))), ...LEKSAK)];
  const akv = new THREE.Group();
  const tank = snittsak(ihop([...koraller.map((q) => kantad(q)), ...leksak.map((q) => kantad(q, 0.3))]).translate(AX, AY, Z), 0.035);
  // Locket får inte skugga fiskarna.
  tank.traverse((q) => (q.castShadow = false));
  akv.add(tank);
  const vatten = new THREE.Mesh(new THREE.BoxGeometry(AB, AH - 0.32, AD), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, ...titthal.uniformer() },
    vertexShader: 'varying vec3 vV,vP;void main(){vP=position;vV=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vV,1.);}',
    fragmentShader: `${titthal.huvud}varying vec3 vP;uniform float tid;
void main(){${titthal.oppet}float s=n3(vec3(vP.x*1.5+tid*.22,vP.y*.5-tid*.12,tid*.22)),st=smoothstep(.6,.72,n3(vec3(vP.x*1.2-vP.y*.5+tid*.1,3.,tid*.13)));
vec3 f=mix(${glsl('#2f8fbf')},${glsl('#a6ecf0')},smoothstep(-1.1,1.05,vP.y+(s-.5)*.5));gl_FragColor=vec4(f+st*.14,.24+.14*st);
#include <colorspace_fragment>
}` }));
  vatten.position.set(AX, AY + (AH - 0.32) / 2 + 0.03, Z);
  vatten.renderOrder = 2;
  const FI = 7, fiskar = manga(vy, fisken(), FI, 0.02, ['#ffa65c', '#ffe066', '#ff9cc4', '#a6e0ff', '#ff8d7c', '#d8bcff', '#ffc25c']), fg = new THREE.Group();
  fiskar.m.frustumCulled = fiskar.k.frustumCulled = false;
  fiskar.m.castShadow = fiskar.m.receiveShadow = false;
  fg.add(fiskar.m, fiskar.k);
  akv.add(vatten, fg);
  vy.rot.add(akv);
  vy.bitar.push({ g: akv, z: Z, d: 4 });

  // ---------- Vattenautomaten ----------
  const A = MOBLER.automat, ax = A.x, az = A.z;
  pensel.stort(az, pa(ihop([
    pa(lada(2.4, 2.5, 2, '#f6fafb', 0.22), 0, 1.33, 0), pa(lada(2.46, 0.4, 2.06, '#4d9fb4', 0.14), 0, 0.26, 0), pa(lada(1.8, 1.02, 0.14, '#cfe3ea', 0.14), 0, 1.72, 0.98), pa(lada(1.5, 0.14, 0.62, '#4d9fb4', 0.06), 0, 1.16, 1.2),
    ...[[-0.42, K.bla], [0.42, K.rod]].flatMap(([x, f]) => [pa(cyl(0.12, 0.12, 0.34, '#dfe5ec', 14), x as number, 1.98, 1.16, [P / 2, 0, 0]), pa(cyl(0.09, 0.075, 0.26, '#dfe5ec', 12), x as number, 1.86, 1.3), pa(lada(0.3, 0.12, 0.3, f as string, 0.05), x as number, 2.13, 1.26)]),
    pa(svarv([[0.98, 0], [0.98, 0.2], [0.8, 0.34], [0.42, 0.36], [0.42, 0.3], [0, 0.3]], '#4d9fb4', 30), 0, 2.56, 0),
  ]), ax, 0, az));
  // Flaskan: blått vatten med luftbubblor som stiger när någon pumpar.
  const flaska = new THREE.Mesh(svarv([[0.36, 0], [0.42, 0.14], [0.94, 0.44], [1, 0.62], [1, 1.02], [0.94, 1.09], [1, 1.16], [1, 1.62], [0.94, 1.69], [1, 1.76], [1, 2.1], [0.86, 2.26], [0, 2.3]], '#ffffff', 34), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, ut: { value: 0 } },
    vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `${BRUS}varying vec3 vN,vV,vP;uniform float tid,ut;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV))),yta=2.02-.2*ut+.04*sin(vP.x*3.+tid*(2.+4.*ut)),i=1.-smoothstep(yta-.03,yta+.01,vP.y),kant=1.-smoothstep(.02,.07,abs(vP.y-yta));
vec3 f=mix(${glsl('#e6f8fc')},mix(${glsl('#6cc4e4')},${glsl('#3f98cc')},k),i);f=mix(f,vec3(1.),kant*.7+smoothstep(.86,.9,n.x*-.6+n.y*.1+n.z*.62)*.7);
gl_FragColor=vec4(f,mix(.2,.62,i)+.35*smoothstep(.55,.95,k));
#include <colorspace_fragment>
}` }));
  flaska.position.set(ax, 2.72, az);
  flaska.renderOrder = 2;
  vy.rot.add(flaska);
  vy.bitar.push({ g: flaska, z: az });
  const ut = (flaska.material as THREE.ShaderMaterial).uniforms.ut as { value: number };

  const BU = 14, bubblor = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), bubbelyta, BU);
  bubblor.frustumCulled = false;
  bubblor.renderOrder = 4;
  vy.rot.add(bubblor);
  vy.bitar.push({ g: bubblor, z: -175, d: 16 });
  const sma = Array.from({ length: BU }, (_, i) => ({ x: 0, y: -9, z: 0, r: 0.1, v: 1, l: slump(i, 61) * 2, fas: i * 1.3 }));

  const o = new THREE.Object3D();
  const p = new THREE.Vector3(), kv = new THREE.Vector3();
  return { rita(bild, t, dt) {
    if (!nara(vy, -168, -182)) return;
    const q = k.rorpost, v = vy.v, kam = kv.copy(bild.kam.position);
    ut.value = 0.35 + 0.35 * sin(t * 0.7);
    // Fiskarna simmar runt. Åker någon förbi i en bubbla samlas de och tittar.
    const flyger = v.hundar.find((_, i) => q.farden[i as 0 | 1] >= 0);
    for (let i = 0; i < FI; i++) {
      const w = t * (0.32 + slump(i, 71) * 0.24) + i * 2.1, x = AX + sin(w) * 2.45, y = AY + 0.95 + sin(w * 1.7 + i) * 0.55 + (i % 3) * 0.16, z = Z + cos(w * 1.3 + i) * 0.55;
      if (flyger) p.set(blanda(x, AX - 2.3 + (i % 3) * 0.55, 0.9), blanda(y, AY + 0.5 + Math.floor(i / 3) * 0.55, 0.9), Z + 0.3 * (i % 2 ? 1 : -1));
      else p.set(x, y, z);
      const f = fiskplats[i]; f.x = mot(f.x || p.x, p.x, 3, dt); f.y = mot(f.y || p.y, p.y, 3, dt); f.z = p.z;
      o.position.copy(f);
      o.rotation.set(0, (flyger ? P : cos(w) > 0 ? 0 : P) + sin(t * 9 + i) * 0.28, sin(w * 1.7) * 0.15);
      o.scale.setScalar(Math.max(0.001, klam((skymmer(o.position, kam) - 0.9) * 4)) * (0.85 + slump(i, 72) * 0.35));
      o.updateMatrix();
      fiskar.m.setMatrixAt(i, o.matrix);
    }
    fiskar.m.instanceMatrix.needsUpdate = true;
    // Små bubblor ur ubåten och ur kranen på automaten.
    const satt = (i: number, x: number, y: number, z: number, r: number, h = 1) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(Math.max(0.001, r), Math.max(0.001, r * h), Math.max(0.001, r)); o.updateMatrix(); bubblor.setMatrixAt(i, o.matrix); };
    for (let i = 0; i < sma.length; i++) {
      const b = sma[i], ivatten = i < 6;
      b.l -= dt;
      if (b.l < 0) {
        if (ivatten) (b.x = AX - 0.45 + (slump(i, t) - 0.5) * 0.3), (b.y = AY + 0.9), (b.z = Z + 0.4), (b.r = 0.04 + slump(i, t + 2) * 0.05), (b.v = 0.7), (b.l = 1.6);
        else if (slump(i, Math.floor(t * 2)) > 0.7) (b.x = ax + 0.42), (b.y = 1.8), (b.z = az + 1.35), (b.r = 0.05 + slump(i, t + 2) * 0.1), (b.v = 0.6 + slump(i, t + 3) * 0.8), (b.l = 1.4 + slump(i, t + 4) * 1.8);
        else (b.y = -20), (b.l = 0.5);
      }
      b.y += b.v * dt;
      b.x += sin(t * 2 + b.fas) * 0.35 * dt * (ivatten ? 0.4 : 1);
      satt(i, b.x, b.y, b.z, b.r * Math.min(1, b.l * 6) * (ivatten ? klam((skymmer(p.set(b.x, b.y, b.z), kam) - 0.9) * 4) : 1));
    }
    bubblor.instanceMatrix.needsUpdate = true;
  } };
}
const fiskplats = Array.from({ length: 7 }, () => new THREE.Vector3());
