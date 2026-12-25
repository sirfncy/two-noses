import * as THREE from 'three';
import { MUNSTYCKE, MUR, SPAKAR } from '../../regler/kontor/bubblor';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, BRUS, cyl, farga, glsl, ihop, kantad, lada, pa, piller, prick, ring, ror, slump, storblad, svarv, tiden } from '../former';
import { manga } from '../gardsdjur';
import type { Hund } from '../hund';
import { VEMFARG } from '../ringar';
import { KUPOL } from '../ubat';
import { hangd } from './dammen';
import { blanda, fjader, klam, knappover, mot, nara, Tassplats, type Del, type Scen } from './del';
import { bok, K, kloss, knappform, P, skiva, stall, vaxt, type G, type V3 } from './form';
import { ubatsform } from './riktiga';
import { Samling } from './samling';
import { skarm, skymmer, snittsak, titthal } from './snitt';

/** Revets minne: en vattenautomat som blåser såpbubblor stora nog för en hund, en mur av arkivlådor och ett akvarium ovanpå. */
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

export function bubblorna({ vy, pensel, k, liten, stor }: Scen): Del {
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
  for (const [x, y, r, f, v] of [[-1.75, 2.75, 0.34, '#ff9f8a', 0.2], [-0.35, 1.05, 0.3, '#ffc933', -0.3], [8.6, 1.7, 0.36, '#ff8fb8', 0.5], [-9.9, 1.3, 0.3, '#ffc933', 0.1]] as const) mur.push(pa(sjostjarna(r, f), x, y, FRAM + 0.22, [0, 0, v]));
  skarm(vy, Z, 3.6, mur, 0.045);
  // Barnets teckning av revet hänger i två magneter.
  const bild = hangd('hav', 2.3, 0.04);
  bild.position.set(0.95, 3.02, FRAM + 0.24);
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
  const A = MOBLER.automat, ax = A.x, az = A.z, S = new Samling(0.045);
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

  // ---------- Munstycket, slangarna, spaken och pumpen ----------
  const mx = MUNSTYCKE.x, mz = MUNSTYCKE.z;
  pensel.stort(mz, stall(svarv([[1.42, 0], [1.44, 0.1], [1.34, 0.17], [1.2, 0.15], [1.14, 0.06], [0, 0.05]], (x, _y, z) => (Math.hypot(x, z) > 1.15 ? '#4d9fb4' : '#e8f8fb'), 42), mx, 0, mz));
  pensel.smatt(mz, ...Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, r = 0.3 + (i % 4) * 0.21; return stall(cyl(0.07, 0.07, 0.02, '#4d9fb4', 10), mx + sin(a) * r, 0.065, mz + cos(a) * r); }), ...Array.from({ length: 17 }, (_, i) => { const a = i * 1.13, r = 1.45 + slump(i, 51) * 0.3; return pa(boll(0.13 + slump(i, 52) * 0.14, '#ffffff', 9), mx + sin(a) * r, 0.05, mz + cos(a) * r, [0, 0, 0], [1, 0.6, 1]); }));
  const [nx, nz] = [SPAKAR.nara.x, SPAKAR.nara.z], [bx, bz] = [SPAKAR.bortom.x, SPAKAR.bortom.z];
  const vagar = [
    [[nx, 0.14, nz - 0.4], [nx - 0.3, 0.13, nz - 1.4], [nx - 1.6, 0.13, FRAM + 0.72], [-0.6, 0.13, FRAM + 0.62], [-4.4, 0.13, FRAM + 0.66], [ax + 1.7, 0.16, az - 0.4], [ax + 1.15, 0.6, az - 0.35]],
    [[bx, 0.14, bz + 0.5], [bx - 0.1, 0.13, bz + 1.4], [bx - 0.3, 0.16, Z - MUR.d / 2 - 0.1]],
    [[ax + 1.15, 0.95, az + 0.35], [ax + 1.75, 0.8, az + 0.5], [ax + 2.4, 0.18, az + 0.9], [mx - 2, 0.14, mz + 0.5], [mx - 1.4, 0.1, mz + 0.1]],
    [[bx - 0.3, 0.3, FRAM + 0.05], [bx - 0.4, 0.16, FRAM + 0.5], [bx - 1.6, 0.13, FRAM + 0.66], [-0.6, 0.13, FRAM + 0.62]],
  ].map((p) => p as V3[]), slangfarg = '#ffd76a';
  pensel.stort(FRAM + 0.6, ror(vagar[0], 0.13, slangfarg, 90, 8), ror(vagar[2], 0.16, '#8fd3e0', 40, 9), ror(vagar[3], 0.13, '#8fc4f0', 34, 8), pa(ring(0.24, 0.07, K.metall, P * 2, [6, 16]), bx - 0.3, 0.3, FRAM + 0.1));
  pensel.stort(bz, ror(vagar[1], 0.13, '#8fc4f0', 16, 8));
  // Bubblor av luft trycks fram genom slangen, som i en tecknad film.
  const kurvor = vagar.map((p) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)))), BUL = 12, bular = manga(vy, boll(0.235, '#ffffff', 12), BUL, 0.035, [slangfarg]), bg = new THREE.Group(), o = new THREE.Object3D(), langder = kurvor.map((q) => q.getLength());
  bular.m.frustumCulled = bular.k.frustumCulled = bular.m.castShadow = false;
  bg.add(bular.m, bular.k);
  vy.rot.add(bg);
  vy.bitar.push({ g: bg, z: mz - 2, d: 14 });
  const farger = [new THREE.Color(slangfarg), new THREE.Color('#8fc4f0'), new THREE.Color('#8fd3e0')];

  // Spaken på en fot med prickar. Kåda håller i den med svansen och pumpar.
  const spak = new THREE.Group(), stang = S.sak(ihop([pa(piller(0.13, 1.35, '#e8ecf2'), 0, 0.72, 0), pa(boll(0.33, VEMFARG.klibb, 20), 0, 1.62, 0), ...Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) * (2 / 7), r = Math.sqrt(1 - y * y), n = new THREE.Vector3(sin(a) * r, y, cos(a) * r); return prick(n.clone().multiplyScalar(0.335).setY(1.62 + y * 0.335), n, 0.075, '#fff6e2'); })]), 0.045);
  spak.add(S.sak(ihop([skiva(0.62, 0.2, '#fff6e2', 30), pa(skiva(0.5, 0.26, VEMFARG.klibb, 28), 0, 0.14, 0), pa(lada(0.5, 0.34, 0.5, K.metall, 0.1), 0, 0.42, 0)]), 0.045), stang);
  stang.position.y = 0.34;
  spak.position.set(nx, 0, nz);
  vy.rot.add(spak);
  vy.bitar.push({ g: spak, z: nz });
  const gp = new THREE.Vector3();
  vy.grepp.set('spaken', () => { gp.set(0, 0.44, 0).applyEuler(stang.rotation).add(stang.position).add(spak.position); return { p: gp.toArray(), r: 0.15, ut: 0.45 }; });
  // Fotpumpen på andra sidan: en bälg under en stor blå platta.
  const pump = new THREE.Group(), balg = S.sak(ihop(Array.from({ length: 5 }, (_, i) => pa(ring(0.52, 0.12, i % 2 ? '#dfe9f2' : '#9fb9d4', P * 2, [8, 26]), 0, 0.12 + i * 0.13, 0, [P / 2, 0, 0]))), 0.035), platta = S.sak(ihop([knappform(0.72, VEMFARG.skall), ...Array.from({ length: 9 }, (_, i) => pa(cyl(0.075, 0.075, 0.02, '#fff6e2', 10), sin(i * 0.698) * 0.5, 0.235, cos(i * 0.698) * 0.5))]), 0.045);
  pump.add(balg, platta, S.sak(skiva(0.86, 0.1, '#fff6e2', 30), 0.04));
  pump.position.set(bx, 0, bz);
  vy.rot.add(pump);
  vy.bitar.push({ g: pump, z: bz });
  S.bygg(vy, (nz + bz) / 2, Math.abs(nz - bz) + 3);
  // Där man landar ligger en mjuk rund matta med vågor.
  pensel.stort(-179.6, stall(skiva(1.95, 0.09, '#4d9fb4', 40), mx, 0, -179.6), stall(skiva(1.5, 0.12, '#dff0ee', 36), mx, 0, -179.6), stall(skiva(1.05, 0.15, '#7cc3c9', 32), mx, 0, -179.6), stall(skiva(0.55, 0.17, '#dff0ee', 26), mx, 0, -179.6));

  const BU = 30, bubblor = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), bubbelyta, BU);
  bubblor.frustumCulled = false;
  bubblor.renderOrder = 4;
  vy.rot.add(bubblor);
  vy.bitar.push({ g: bubblor, z: -175, d: 16 });
  const sma = Array.from({ length: BU - 3 }, (_, i) => ({ x: 0, y: -9, z: 0, r: 0.1, v: 1, l: slump(i, 61) * 2, fas: i * 1.3 }));

  const tassar = [new Tassplats(vy, 'skall', mx, 0.06, mz, null, 0.9, 1.35), new Tassplats(vy, 'klibb', mx, 0.06, mz, null, 0.9, 1.5)];
  const spakring = new Tassplats(vy, 'klibb', nx - 1, 0, nz + 0.7, 'hall', 1), pumpring = new Tassplats(vy, 'skall', bx - 1.15, 0, bz - 0.4, 'hall', 0.86), over = [knappover(vy, 'klibb', nx, 3.35, nz), knappover(vy, 'skall', bx, 2.2, bz)];
  let puls = 0, blas = 0, slang = 0, tryck = 0, drag = 0;
  const p = new THREE.Vector3(), kv = new THREE.Vector3();
  return { rita(bild, t, dt) {
    if (!nara(vy, -168, -182)) return;
    const q = k.bubblor, v = vy.v, blaser = q.blaser, kam = kv.copy(bild.kam.position);
    blas = mot(blas, +blaser, blaser ? 9 : 4, dt);
    ut.value = blas;
    puls += dt * blas * 7;
    if (blaser) slang = q.spak[liten] ? 1 : 0;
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
    // Bulorna i slangen: först till automaten, och sedan vidare till munstycket.
    for (let i = 0; i < BUL; i++) {
      const sist = i > 8, n = sist ? 2 : slang ? (i < 2 ? 1 : 3) : 0, kurva = kurvor[n], antal = sist ? 3 : slang ? (i < 2 ? 2 : 5) : 9, nr = sist ? i - 9 : slang && i > 1 ? i - 2 : i, s = (nr / antal + puls / langder[n]) % 1;
      if (nr >= antal) o.scale.setScalar(0.001);
      else { kurva.getPointAt(s, o.position); o.scale.setScalar(Math.max(0.001, blas * Math.min(1, s * 9, (1 - s) * 9))); }
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      bular.m.setMatrixAt(i, o.matrix);
      bular.m.setColorAt(i, farger[sist ? 2 : slang ? 1 : 0]);
    }
    bular.m.instanceMatrix.needsUpdate = true;
    if (bular.m.instanceColor) bular.m.instanceColor.needsUpdate = true;

    // Kåda pumpar med spaken, Echo med foten.
    const KH = v.hundar[stor], lust = vy.lockar(nx, nz, 4.5, (e) => e.formaga === 'klibb') && !q.klar && !q.over[stor];
    drag = mot(drag, q.spak[stor] ? 0.34 + sin(t * 11) * 0.2 : lust ? sin(t * 5) * 0.1 : 0, 16, dt);
    const riktning = Math.atan2(KH.x - nx, KH.z - nz);
    stang.rotation.set(cos(riktning) * drag, 0, -sin(riktning) * drag);
    tryck = mot(tryck, q.spak[liten] ? 0.6 + sin(t * 12) * 0.4 : 0, 18, dt);
    const lustE = vy.lockar(bx, bz, 4.5, (e) => e.formaga === 'skall') && !q.klar ? Math.max(0, sin(t * 5)) * 0.08 : 0;
    balg.scale.y = 1 - tryck * 0.55 + lustE;
    platta.position.y = 0.12 + 0.6 * balg.scale.y;
    const vidS = Math.hypot(KH.x - nx, KH.z - nz) < 2, vidP = Math.hypot(v.hundar[liten].x - bx, v.hundar[liten].z - bz) < 1.5;
    spakring.rita(t, dt, !q.over[stor] && !q.over[liten] && q.farden[liten] < 0, vidS, q.spak[stor]);
    pumpring.rita(t, dt, q.over[liten] && !q.over[stor], vidP, q.spak[liten]);
    const pratar = Math.hypot(v.hundar[liten].x - mx, v.hundar[liten].z - mz) < 1.4 || vidS;
    over[0].rita(t, dt, !q.over[liten] && q.farden[liten] < 0 && !q.spak[stor] && pratar, vidS);
    over[1].rita(t, dt, q.over[liten] && !q.over[stor] && !q.spak[liten], vidP);
    tassar[0].rita(t, dt, !q.over[liten] && q.farden[liten] < 0, q.fyllt > 0);
    tassar[1].rita(t, dt, q.over[liten] && !q.over[stor] && q.farden[stor] < 0, q.fyllt > 0);

    // Bubblorna: den som växer på munstycket, de två som flyger och alla små.
    const satt = (i: number, x: number, y: number, z: number, r: number, h = 1) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(Math.max(0.001, r), Math.max(0.001, r * h), Math.max(0.001, r)); o.updateMatrix(); bubblor.setMatrixAt(i, o.matrix); };
    const vem = v.hundar.findIndex((h, i) => q.farden[i as 0 | 1] < 0 && Math.hypot(h.x - mx, h.z - mz) < MUNSTYCKE.r), full = vem === stor ? 1.22 : 0.98;
    if (q.fyllt > 0.02) { const r = full * (0.25 + 0.75 * q.fyllt) * (1 + sin(t * 17) * 0.03 * blas); satt(0, mx, 0.1 + r * 0.86, mz, r, 0.92 + 0.08 * q.fyllt); } else satt(0, 0, -20, 0, 0);
    for (const i of [0, 1] as const) {
      const h = bild.hundar[i], f = q.farden[i];
      if (f < 0) { satt(1 + i, 0, -20, 0, 0); continue; }
      paddla(h, t, 0.24);
      const r = i === stor ? 1.22 : 0.98, g = h.f.g.position, gung = fjader(Math.min(1, f * 9), 3);
      satt(1 + i, g.x, g.y + (i === stor ? 0.62 : 0.42), g.z, r * (0.9 + 0.1 * gung), 1 + sin(t * 6) * 0.04);
    }
    for (let i = 0; i < sma.length; i++) {
      const b = sma[i], ivatten = i < 6;
      b.l -= dt;
      if (b.l < 0) {
        const fran = i % 3 === 0 ? [ax + 0.42, 1.8, az + 1.35] : [mx + (slump(i, t) - 0.5) * 1.8, 0.15, mz + (slump(i, t + 1) - 0.5) * 1.8];
        if (ivatten) (b.x = AX - 0.45 + (slump(i, t) - 0.5) * 0.3), (b.y = AY + 0.9), (b.z = Z + 0.4), (b.r = 0.04 + slump(i, t + 2) * 0.05), (b.v = 0.7), (b.l = 1.6);
        else if (blaser || slump(i, Math.floor(t * 2)) > 0.55) ([b.x, b.y, b.z] = fran), (b.r = 0.08 + slump(i, t + 2) * 0.16), (b.v = 0.6 + slump(i, t + 3) * 0.8), (b.l = 1.4 + slump(i, t + 4) * 1.8);
        else (b.y = -20), (b.l = 0.5);
      }
      b.y += b.v * dt;
      b.x += sin(t * 2 + b.fas) * 0.35 * dt * (ivatten ? 0.4 : 1);
      satt(3 + i, b.x, b.y, b.z, b.r * Math.min(1, b.l * 6) * (ivatten ? klam((skymmer(p.set(b.x, b.y, b.z), kam) - 0.9) * 4) : 1));
    }
    bubblor.instanceMatrix.needsUpdate = true;
  }, handelse(sc, h) {
    if (h.typ === 'kontor:lyfter') { sc.varld?.puff(h.x, 0.2, h.z, '#ffffff', 12, 3.4); sc.stot(0.25); }
    if (h.typ === 'kontor:plopp') { sc.varld?.puff(h.x, h.y, h.z, '#dff4fb', 12, 3.8); for (let i = 0; i < 9; i++) sc.varld?.kasta(h.x, h.y, h.z, sin(i * 0.7) * 3.4, 2.4 + (i % 3), cos(i * 0.7) * 3.4, i % 2 ? '#a6ecf0' : '#ffffff', 0.13); }
  } };
}
const fiskplats = Array.from({ length: 7 }, () => new THREE.Vector3());
