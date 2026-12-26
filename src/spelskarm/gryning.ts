import * as THREE from 'three';
import { YTAN } from '../varldar/korallrevet';
import { boll, BRUS, cyl, farga, glsl, ihop, kantad, lada, malat, malatMaterial, pa, piller, ring, ror, sak, slapp, slump, stra, svarv, vattenmaterial } from './former';
import { samman } from './havsfarg';
import { klam, mjuk as mjukt } from './kameravag';
import { VEMFARG } from './ringar';
import { bokstam, lovtuva } from './skog';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };

/** Bryggans golv. */
export const DACK = YTAN + 0.9;
/** Plattformen ytterst på bryggan, och gången in till klippan. */
export const BRYGGA = { x: 4, z0: 11, z1: 17.6, gang: [1.5, 3.8, 31.2] } as const;
/** Pumpen: mitten, hur högt balken sitter, halva dess längd, hur mycket den lutar och hur tjock tanken är. Den lilla hoppar på den vänstra änden och den stora på den högra. */
export const PUMP = { x: -0.9, z: 15.7, hojd: 1.15, arm: 1.75, lut: 0.27, r: 0.56 } as const;
/** Rören som hjälmarna står på. Den lillas först. */
export const STALL = [{ x: -1.75, z: 13.9, h: 0.62 }, { x: -0.05, z: 13.9, h: 0.62 }] as const;
/** Stolparna som bär bryggan. */
export const STOLPAR: readonly [number, number][] = [[-3.95, 11.3], [3.95, 11.3], [-3.95, 17.3], [3.98, 17.3], [1.3, 21.4], [3.98, 21.4], [1.3, 25.2], [3.98, 25.2]];

/** Klippans framkant, och hur hög marken är där bakom. */
const kant = (x: number) => 25.6 + 1.2 * sin(x * 0.33 + 1) + 0.7 * sin(x * 0.83 + 2);
const PROFIL: [number, number][] = [[-1.6, -7], [-0.9, -3], [-0.45, -1], [-0.1, -0.1], [0.15, 0.42], [0.5, 0.7], [1, 0.8], [3, 0.92], [8, 1.35], [16, 2.7], [34, 6.2]];
export function markhojd(x: number, z: number) {
  const s = z - kant(x), k = Math.max(1, PROFIL.findIndex(([q]) => q > s)), [a, ha] = PROFIL[k - 1], [b, hb] = PROFIL[k], f = Math.max(0, Math.min(1, (s - a) / (b - a)));
  const knol = (0.16 * sin(x * 1.3 + z * 0.4) + 0.12 * sin(x * 0.5 - z * 0.9)) * mjuk((s - 0.4) / 1.5), gang = mjuk((x - 0.6) / 0.8) * (1 - mjuk((x - 3.9) / 0.8)) * mjuk(s) * (1 - mjuk((z - 31) / 3));
  return YTAN + ha + (hb - ha) * f + knol - gang * (0.24 + Math.max(0, s - 3) * 0.07);
}
/** Träden: plats, höjd, tjocklek. De sista står längre in och är mörkare. */
const TRAD: readonly [number, number, number, number][] = [[-9.4, 30.3, 16, 0.78], [-5.4, 32.4, 17, 0.62], [6.9, 30.6, 17, 0.82], [10.8, 32.2, 16, 0.66], [-13.6, 34.6, 17, 0.7], [-1.9, 38.6, 18, 0.64], [4.4, 39.4, 18, 0.7], [15, 36.4, 17, 0.6]];
/** Svamparna som lyser: plats och storlek. */
const SVAMPAR: [number, number, number][] = [
  ...TRAD.slice(0, 6).flatMap(([x, z, , r], n) => Array.from({ length: n < 4 ? 5 : 3 }, (_, k): [number, number, number] => { const a = 2.2 + k * 0.62 + slump(n, k) * 0.4, d = r * 1.7 + 0.35 + slump(k, n) * 0.6; return [x + sin(a) * d, z + cos(a) * d, 0.22 + slump(n, k + 3) * 0.3]; })),
  [5, 27.6, 0.66], [5.6, 28.3, 0.4], [4.6, 28.5, 0.28], [0.4, 28.6, 0.56], [-0.2, 29.5, 0.32], [-3.2, 28.2, 0.44], [-7.2, 27.6, 0.5],
];
/** Det som lyser upp marken runt sig. */
const LAMPOR = [[5, 27.8, 1], [0.4, 29, 0.8], [-3.2, 28.2, 0.6], [-7.4, 28, 0.9], [-9.4, 28.6, 0.9], [6.7, 28.4, 1], [-5.4, 31.4, 0.8], [10.8, 31.2, 0.8]] as const;

function klippan(): THREE.Mesh {
  const NX = 110, B = 46, lage: number[] = [], index: number[] = [], rader = [-1.6, -0.9, -0.45, -0.1, 0.15, 0.32, 0.5, 0.75, 1, 1.5, 2.1, 3, 4, 5.2, 6.6, 8, 10, 13, 16, 22, 34];
  for (const s of rader) for (let i = 0; i <= NX; i++) { const x = -B + (2 * B * i) / NX, z = kant(x) + s, bukt = s < 0.4 ? (slump(i % 9, Math.round(s * 20)) - 0.5) * 0.5 : 0; lage.push(x, markhojd(x, z), z + bukt); }
  for (let k = 0; k < rader.length - 1; k++) for (let i = 0; i < NX; i++) { const a = k * (NX + 1) + i, b = a + NX + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#3f7a52'), malatMaterial('gryningsklippa', `
float upp=abs(normalize(cross(dFdx(vQ),dFdy(vQ))).y),h=vQ.y-${YTAN.toFixed(2)},br=n3(vQ*vec3(1.1,2.4,1.1)),sm=n3(vQ*4.);
vec3 mossa=mix(${glsl('#2f6a4d')},${glsl('#4f9160')},smoothstep(.3,.7,n3(vec3(vQ.xz*.7,3.))*.7+sm*.3));mossa=mix(mossa,${glsl('#7fae62')},smoothstep(.6,.74,n3(vec3(vQ.xz*1.7,8.)))*.6);
vec3 berg=mix(${glsl('#4a4f70')},${glsl('#7b7c9a')},smoothstep(.3,.7,br));berg=mix(berg,${glsl('#2a3352')},smoothstep(.5,.0,h+(sm-.5)*.3));
diffuseColor.rgb=mix(berg,mossa,smoothstep(.45,.78,upp+(br-.5)*.5)*smoothstep(.12,.5,h));
float sken=0.;for(int i=0;i<${LAMPOR.length};i++){vec2 d=vQ.xz-lampor[i].xy;sken+=lampor[i].z*exp(-dot(d,d)*.5);}
diffuseColor.rgb+=${glsl('#2fd6c0')}*sken*(.5+.12*sin(tid*.9))*smoothstep(.2,.6,h);`, { huvud: `uniform vec3 lampor[${LAMPOR.length}];\n`, uniformer: { lampor: { value: LAMPOR.map((q) => new THREE.Vector3(...q)) } } }));
  m.receiveShadow = true;
  return m;
}

/** Träden på klippan, löven högst upp i bilden, svamparna och det som växer i mossan. */
function skogen(): THREE.Object3D[] {
  const delar: G[] = [], lyser: G[] = [], c = new THREE.Color(), LOV = [['#163c49', '#1f5a5a', '#4b8a72'], ['#1a4650', '#296a62', '#5f9a78']];
  TRAD.forEach(([x, z, h, r], n) => {
    const y = markhojd(x, z);
    // Rötterna följer marken, så att ingen sticker ut i luften där det sluttar.
    delar.push(...bokstam(h, r, n + 3, n < 4 ? '#9fadaa' : '#66808e', n < 4 ? 1 : 0.7).map((g) => {
      const q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const [vx, vy, vz] = [q.getX(i) + x, q.getY(i), q.getZ(i) + z], ut = Math.hypot(vx - x, vz - z) - r * 2.2; q.setXYZ(i, vx, vy + y + (markhojd(vx, vz) - y - klam(ut, 0, 0.6) * 0.3) * (1 - mjukt(vy, 0.3, 2.2)), vz); }
      return g;
    }));
    for (let k = 0; k < 4; k++) delar.push(lovtuva(2.1 + slump(n, k) * 1.2, n * 5 + k, LOV[(n + k) % 2], 0.8, 2).translate(x + (slump(k, n) - 0.5) * 6.4, y + h - 5.6 + slump(n, k + 5) * 3, z + (slump(n, k + 9) - 0.5) * 3 - 0.4));
  });
  // Ormbunkar och gräs i mossan.
  for (let n = 0; n < 34; n++) {
    const x = (slump(n, 1) - 0.5) * 34, z = kant(x) + 1 + slump(n, 2) * 7;
    if (x > 0.6 && x < 4.8) continue;
    for (let k = 0; k < 6; k++) delar.push(pa(stra(0.5 + slump(n, k + 3) * 0.6, 0.6 + slump(k, n) * 0.4, k % 2 ? '#3f8a5c' : '#2f7054', 0.05, new THREE.Color('#7fc08a'), [4, 5]), x, markhojd(x, z) - 0.05, z, [0, k * 1.05 + n, 0]));
  }
  for (const [x, z, s] of SVAMPAR) {
    const y = markhojd(x, z) - 0.04, h = s * 2.1, lut = (slump(x, z) - 0.5) * 0.4;
    lyser.push(
      pa(svarv([[s * 0.24, 0], [s * 0.17, h * 0.4], [s * 0.2, h * 0.86], [0, h * 0.9]], '#c9fff4', 9), x, y, z, [lut, 0, lut * 0.7]),
      pa(svarv([[0, h * 0.72], [s * 0.6, h * 0.76], [s * 0.98, h * 0.8], [s, h * 0.9], [s * 0.72, h * 1.14], [s * 0.34, h * 1.27], [0, h * 1.31]], (_x, yy, _z) => c.set(yy < h * 0.8 ? '#1fa89a' : '#4ff0dc').lerp(new THREE.Color('#d6fff6'), mjuk((yy / h - 1) / 0.35) * 0.55), 16), x, y, z, [lut, 0, lut * 0.7]),
    );
  }
  return [sak(samman(delar), 0.05), sak(samman(lyser), 0.03, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))];
}

/** Bryggan av gamla plankor på stolpar, med rep längs gången och en lykta ytterst. */
function bryggan(): G[] {
  const delar: G[] = [], TRA = ['#a07a5c', '#8c6850', '#b08a68', '#96735a'], MORK = '#5d4336', REP = '#d9c08e', { x: X, z0, z1, gang: [g0, g1, gz] } = BRYGGA;
  let n = 0;
  const plank = (xa: number, xb: number, z: number) => { n++; delar.push(pa(lada(xb - xa + slump(n, 1) * 0.3, 0.13, 0.4, TRA[n % 4], 0.045), (xa + xb) / 2 + (slump(n, 2) - 0.5) * 0.16, DACK - 0.065, z, [0, (slump(n, 3) - 0.5) * 0.03, 0])); };
  for (let z = z0 + 0.22; z < z1; z += 0.44) plank(-X, X, z);
  for (let z = z1 + 0.22; z < gz; z += 0.44) plank(g0, g1, z);
  for (const x of [-3.5, 0, 3.5]) delar.push(pa(lada(0.2, 0.22, z1 - z0 - 0.2, MORK, 0.05), x, DACK - 0.25, (z0 + z1) / 2));
  for (const x of [g0 + 0.25, g1 - 0.25]) delar.push(pa(lada(0.18, 0.2, gz - z1 - 3.4, MORK, 0.05), x, DACK - 0.25, (z1 + gz - 3.4) / 2));
  STOLPAR.forEach(([x, z], i) => {
    const upp = 0.62 + slump(i, 4) * 0.2;
    delar.push(pa(piller(0.17, 3.6 + upp, (_x, y) => (y > 1.5 ? '#a88466' : y < -0.2 ? '#4d5a50' : '#7c5c48')), x, DACK + upp - (3.6 + upp) / 2 - 0.17, z, [(slump(i, 1) - 0.5) * 0.05, 0, (slump(i, 2) - 0.5) * 0.05]), ...[0, 1, 2].map((k) => pa(ring(0.185, 0.035, REP), x, DACK + upp - 0.34 - k * 0.07, z, [P / 2, 0, 0])));
  });
  // Slaka rep mellan stolparna längs gången och på sidorna.
  const rep = (a: [number, number], b: [number, number], slak = 0.32) => delar.push(ror([0, 0.25, 0.5, 0.75, 1].map((f): P3 => [a[0] + (b[0] - a[0]) * f, DACK + 0.42 - slak * 4 * f * (1 - f) * 0.8, a[1] + (b[1] - a[1]) * f]), 0.035, REP, 14, 5));
  for (const [a, b] of [[3, 5], [5, 7], [4, 6], [1, 3], [0, 2]] as const) rep(STOLPAR[a], STOLPAR[b]);
  return delar;
}

/** Lyktan på stolpen ytterst. */
const LYKTA: P3 = [3.95, DACK + 1.12, 11.3];

/** Skogen långt in, havets horisont och himlen i gryningen: natt över träden och persika över havet. */
function fjarran(): THREE.Object3D[] {
  const lager: G[] = [], platt = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 26), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}varying vec3 vP;void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,16.,5.))-.5,h=d.y+pensel*.05,mot=smoothstep(.75,-.55,normalize(d.xz+vec2(1e-4)).y);
vec3 natt=${glsl('#16314a')},f=mix(${glsl('#ffb48a')},${glsl('#c27a92')},smoothstep(.03,.2,h));f=mix(f,${glsl('#4a5a8a')},smoothstep(.12,.36,h));f=mix(f,natt,smoothstep(.28,.72,h));
// Bort från solen ligger ett rosa band ovanför skogen, och nattens blå drar sig uppåt. Så ser det ut när solen går upp.
vec3 bort=mix(${glsl('#7f86b4')},${glsl('#e0a3b4')},smoothstep(-.02,.12,h));bort=mix(bort,${glsl('#9b8cc0')},smoothstep(.12,.28,h));bort=mix(bort,${glsl('#3f5590')},smoothstep(.26,.56,h));bort=mix(bort,natt,smoothstep(.55,.9,h));
f=mix(bort,f,mot);
// Solen är på väg upp.
float s=dot(d,normalize(vec3(-.2,.02,-1.)));f=mix(f,${glsl('#ffe2b0')},smoothstep(.93,1.,s)*(1.-smoothstep(.0,.17,h))*.9);f=mix(f,${glsl('#fff4d8')},smoothstep(.9972,.9978,s));
// Smala moln som får färg underifrån.
float moln=smoothstep(.55,.63,n3(vec3(d.x*4.,d.y*26.,d.z*4.)+3.))*smoothstep(.05,.1,h)*(1.-smoothstep(.2,.42,h));f=mix(f,mix(${glsl('#6a5f8e')},${glsl('#ff9f8c')},mot),moln*.55);
vec3 q=d*70.,ce=floor(q);float st=h3(ce),av=length(fract(q)-.5);f=mix(f,vec3(.93,.97,1.),step(.985,st)*smoothstep(.22,.1,av)*smoothstep(.3,.55,h)*.85);
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  himmel.position.set(0, YTAN - 1, 10);
  himmel.renderOrder = -1;
  // Skogen bakom träden, i tre lager som blir ljusare och mer rosa längre in, där dimman tar emot morgonen.
  [[45, '#3f5f80', 17, 3], [50, '#6b7a9e', 23, 5], [56, '#a08fb0', 28, 8]].forEach(([z, farg, antal, fro]) => {
    const B = 66, bas = farg as string;
    lager.push(pa(farga(new THREE.PlaneGeometry(2 * B, 9), bas), 0, YTAN + 1 + (z as number) * 0.02, z as number, [0, P, 0]));
    for (let i = 0; i < (antal as number); i++) { const x = -B + (2 * B * (i + slump(i, fro as number) * 0.8)) / (antal as number), r = 0.4 + slump(fro as number, i) * 0.4; lager.push(pa(farga(new THREE.CylinderGeometry(r * 0.7, r * 1.3, 18, 6, 1), bas), x, YTAN + 9, z as number, [0, 0, (slump(i, 7) - 0.5) * 0.12])); }
    // Skogsbrynet: buskar som blir lägre och några ensamma träd, så att himlen syns mellan stammarna.
    for (const sida of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = sida * (B - 1 + i * 2.9 + slump(i, fro as number) * 1.2), rot = YTAN + 1 + (z as number) * 0.02, h = 17 - i * 1.7 + slump(fro as number, i) * 2.5, skiva = (r: number, dx: number, y: number, platt = 1) => lager.push(pa(farga(new THREE.CircleGeometry(r, 22), bas), x + dx, rot + y, (z as number) - 0.05, [0, P, 0], [1, platt, 1]));
      skiva(5 - i * 0.75, 0, 0), skiva(2.6 - i * 0.2, sida * 1.4, 0.4 - i * 0.1);
      if (i > 4) continue;
      lager.push(pa(farga(new THREE.CylinderGeometry(0.2, 0.46, h, 6, 1), bas), x, rot + h / 2, z as number, [0, 0, sida * -0.03 * i]));
      for (let k = 0; k < 4; k++) skiva(2.7 - i * 0.22 + slump(k, i) * 0.9, (k - 1.5) * 1.7, h - Math.abs(k - 1.5) * 1.1 + slump(i, k) * 0.8, 0.8);
    }
    for (let i = 0; i < 26; i++) lager.push(pa(farga(new THREE.CircleGeometry(4 + slump(i, fro as number) * 3, 18), bas), -B + (2 * B * i) / 25, YTAN + 17.5 + slump(i, 5) * 3 - (z as number) * 0.03, (z as number) - 0.1, [0, P, 0], [1.2, 0.8, 1]));
  });
  // Några klippor i havet långt ut.
  const ute = (x: number, z: number, b: number, h: number, farg: string) => { const s = new THREE.Shape([new THREE.Vector2(-b, -2), ...Array.from({ length: 13 }, (_, i) => { const f = i / 6 - 1; return new THREE.Vector2(f * b, h * (1 - f * f) ** 0.6 * (0.85 + slump(i, b) * 0.3)); }), new THREE.Vector2(b, -2)]); lager.push(pa(farga(new THREE.ShapeGeometry(s), farg), x, YTAN, z)); };
  ute(-46, -150, 9, 11, '#8a6f92'), ute(-34, -152, 5, 5, '#8a6f92'), ute(52, -165, 14, 8, '#b07f94'), ute(24, -175, 6, 3.4, '#c08a94');
  return [himmel, new THREE.Mesh(ihop(lager), platt)];
}

/** Havet i gryningen: mörkblått, med persika vid horisonten och skum runt stolparna och längs klippan. */
const havet = () => vattenmaterial('gryningshav', `
vec2 ut=vQ.xz-cameraPosition.xz;float langt=length(ut),mot=smoothstep(.3,-.8,ut.y/max(langt,.01));
vec3 bas=mix(${glsl('#143f62')},${glsl('#1b4f78')},smoothstep(.3,.6,a));bas=mix(bas,${glsl('#2f7d9c')},smoothstep(.55,.72,b+c*.1)*.55);
bas=mix(bas,mix(${glsl('#33567c')},${glsl('#e5967f')},mot),smoothstep(12.,130.,langt)*.8);
// Strimman under solen.
float str=smoothstep(.16,.0,abs(ut.x/max(langt,.01)+.2))*mot;
bas=mix(bas,${glsl('#ffcf9e')},smoothstep(.47-.12*str,.56-.1*str,glitter)*(.35+.65*mot));bas=mix(bas,${glsl('#ffc79a')},str*smoothstep(.5,.62,b)*smoothstep(4.,40.,langt)*.7);
float skum=0.;for(int i=0;i<${STOLPAR.length};i++){float q=length(vQ.xz-stolpar[i])-.3-.05*sin(tid*1.4+float(i)*2.);skum=max(skum,smoothstep(.09,.03,abs(q+(n3(vec3(vQ.xz*3.,tid*.5))-.5)*.16)));skum=max(skum,smoothstep(.05,.02,abs(q-.34-.12*sin(tid*.9+float(i))))*.4);}
float k=vQ.z-(25.6+1.2*sin(vQ.x*.33+1.)+.7*sin(vQ.x*.83+2.))+.55+(n3(vec3(vQ.xz*1.3,tid*.3))-.5)*.7;skum=max(skum,smoothstep(.3,.1,abs(k+.1*sin(tid*.8))));skum=max(skum,smoothstep(.14,.04,abs(k+.95+.25*sin(tid*.6)))*.5);
// Bryggan speglas mörkt i vattnet under den.
float sk=smoothstep(4.6,3.4,abs(vQ.x))*smoothstep(10.2,11.4,vQ.z)*smoothstep(18.6,17.2,vQ.z);sk=max(sk,smoothstep(1.7,.9,abs(vQ.x-2.65))*smoothstep(16.,18.,vQ.z));bas*=1.-.45*sk;
diffuseColor.rgb=mix(bas,${glsl('#ffe9dc')},skum*.9);`, { huvud: `uniform vec2 stolpar[${STOLPAR.length}];\n`, uniformer: { stolpar: { value: STOLPAR.map((q) => new THREE.Vector2(...q)) } } });

/** Ett mjukt sken runt svamparna och lyktan, alltid vänt mot kameran. */
function skenet(): THREE.InstancedMesh {
  const alla: [number, number, number, number, string][] = [...LAMPOR.map(([x, z, s]): [number, number, number, number, string] => [x, markhojd(x, z) + 0.5, z, 2.1 + s * 1.5, '#35e6cf']), [...LYKTA, 2.1, '#ffb35c']];
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU;varying vec3 vF;void main(){vU=position.xy;vF=instanceColor;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mv.xyz+=normalize(-mv.xyz)*.6;mv.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec2 vU;varying vec3 vF;void main(){float d=length(vU),k=max(0.,1.-d);gl_FragColor=vec4(vF*(k*k*.27+k*k*k*k*.22),1.);\n#include <colorspace_fragment>\n}',
  }), alla.length), o = new THREE.Matrix4();
  alla.forEach(([x, y, z, s, f], i) => (m.setMatrixAt(i, o.makeScale(s, s, s).setPosition(x, y, z)), m.setColorAt(i, new THREE.Color(f))));
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}

/** Pumpen: en tank av mässing på medar, med en mätare och ett ok där balken vippar. */
function pumpen(): { fast: G[]; balk: THREE.Group; visare: THREE.Mesh } {
  const { x, z, hojd, arm, r } = PUMP, MASSING = '#ffc933', MORK = '#e0901f', TRA = '#b0703c', KOPPAR = '#d9713f';
  const fast = [
    ...[-0.42, 0.42].map((d) => pa(lada(1.7, 0.14, 0.22, '#7a4a26', 0.06), x, DACK + 0.07, z + d)),
    pa(svarv([[0, 0.12], [r * 0.9, 0.12], [r, 0.2], [r, 0.66], [r * 0.9, 0.78], [r * 0.5, 0.9], [r * 0.3, 0.93], [0, 0.94]], KOPPAR, 30), x, DACK, z), ...[0.26, 0.6].map((y) => pa(ring(r + 0.005, 0.045, MASSING), x, DACK + y, z, [P / 2, 0, 0])),
    // Nitarna runt banden.
    ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * P; return kantad(pa(boll(0.035, '#fff2b8', 6), x + cos(a) * (r + 0.01), DACK + 0.43, z + sin(a) * (r + 0.01)), 0.4); }),
    // Oket på var sida, och axeln som balken vippar på.
    ...[-1, 1].map((s) => ror([[x - 0.34, DACK + 0.1, z + s * 0.62], [x - 0.08, DACK + hojd * 0.75, z + s * 0.32], [x, DACK + hojd + 0.02, z + s * 0.24], [x + 0.08, DACK + hojd * 0.75, z + s * 0.32], [x + 0.34, DACK + 0.1, z + s * 0.62]], 0.06, MASSING, 20, 8)),
    pa(piller(0.075, 0.5, MORK), x, DACK + hojd, z, [P / 2, 0, 0]),
    // Mätaren tittar ut mot havet.
    pa(cyl(0.27, 0.27, 0.1, '#fff6df', 24), x, DACK + 0.48, z - r - 0.06, [P / 2, 0, 0]), pa(ring(0.27, 0.05, MASSING), x, DACK + 0.48, z - r - 0.1), ...[-1.9, -1.25, -0.6].map((a, i) => kantad(pa(boll(0.034, ['#4fc08d', '#ffc933', '#ef5a48'][i], 7), x + cos(a - P * 0.4 + 1.25 + P) * 0.18, DACK + 0.48 - sin(a - P * 0.4 + 1.25 + P) * 0.18 * -1, z - r - 0.12, [0, 0, 0], [1, 1, 0.5]), 0.3)),
    // Utloppet till slangen på vänster sida.
    pa(cyl(0.1, 0.13, 0.26, MORK, 14), x - r - 0.08, DACK + 0.3, z, [0, 0, P / 2]), pa(ring(0.12, 0.035, MASSING), x - r - 0.2, DACK + 0.3, z, [0, P / 2, 0]),
    // Rören som hjälmarna står på, med en krage i hundens färg.
    ...STALL.flatMap((s, i) => [pa(svarv([[0.34, 0], [0.34, 0.05], [0.13, 0.1], [0.11, s.h - 0.16], [0.2, s.h - 0.07], [0.27, s.h - 0.02], [0.2, s.h], [0, s.h - 0.03]], MASSING, 22), s.x, DACK, s.z), pa(ring(0.235, 0.05, VEMFARG[i ? 'klibb' : 'skall']), s.x, DACK + s.h - 0.03, s.z, [P / 2, 0, 0])]),
  ];
  const balk = sak(samman([
    pa(piller(0.085, arm * 2 - 0.1, TRA), 0, 0, 0, [0, 0, P / 2]), pa(lada(0.7, 0.26, 0.24, TRA, 0.09), 0, 0, 0), ...[-1, 1].map((s) => pa(ring(0.13, 0.035, MASSING), s * 0.42, 0, 0, [0, P / 2, 0])),
    ...[-1, 1].map((s) => pa(svarv([[0, -0.1], [0.3, -0.1], [0.45, -0.05], [0.5, 0.02], [0.46, 0.09], [0.36, 0.12], [0.2, 0.125], [0, 0.125]], (a, _y, b) => (Math.hypot(a, b) < 0.22 ? '#fffaf0' : VEMFARG[s < 0 ? 'skall' : 'klibb']), 28), s * arm, 0, 0)),
    ...[-1, 1].map((s) => pa(piller(0.045, 0.4, '#e9edf2'), s * 0.3, -0.26, 0)),
  ]), 0.035);
  balk.position.set(x, DACK + hojd, z);
  const visare = new THREE.Mesh(ihop([farga(new THREE.BoxGeometry(0.03, 0.2, 0.02).translate(0, 0.07, 0), '#c8352b'), boll(0.035, '#5b3a22', 8)]), malat);
  visare.position.set(x, DACK + 0.48, z - r - 0.125);
  return { fast, balk, visare };
}

/** Hela kulissen ovanför kapitlets start: klippan där skogen tar slut, bryggan och pumpen. Den finns bara medan scenen pågår. */
export class Gryning {
  readonly g = new THREE.Group();
  private balk: THREE.Group;
  private visare: THREE.Mesh;
  private flugor: THREE.InstancedMesh;
  constructor() {
    const { fast, balk, visare } = pumpen(), hav = new THREE.Mesh(new THREE.PlaneGeometry(440, 440).rotateX(-P / 2), havet());
    this.balk = balk;
    this.visare = visare;
    hav.position.set(0, YTAN, -40);
    const [x, y, z] = LYKTA, lykta = [
      pa(cyl(0.1, 0.13, 0.1, '#5b4a3a', 10), x, y - 0.2, z), pa(cyl(0.05, 0.14, 0.14, '#5b4a3a', 10), x, y + 0.26, z), pa(ring(0.07, 0.022, '#5b4a3a'), x, y + 0.37, z), ...[0, 1, 2].map((i) => pa(piller(0.018, 0.36, '#5b4a3a'), x + cos(i * 2.1) * 0.125, y + 0.03, z + sin(i * 2.1) * 0.125)),
    ];
    const lyse = new THREE.Mesh(farga(new THREE.SphereGeometry(0.115, 12, 10).scale(1, 1.35, 1), '#ffe6a8'), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    lyse.position.set(x, y + 0.03, z);
    // Några lysande prickar som svävar mellan träden.
    this.flugor = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#a8fff0', fog: false }), 22);
    this.flugor.frustumCulled = false;
    this.g.add(...fjarran(), hav, klippan(), ...skogen(), sak(samman([...bryggan(), ...fast, ...lykta]), 0.035), balk, visare, lyse, this.flugor, skenet());
  }
  /** lut är balkens vinkel, där plus är den högra änden ner. tryck är mätarens utslag, 0 till 1. */
  rita(t: number, lut: number, tryck: number) {
    this.balk.rotation.z = -lut;
    this.visare.rotation.z = 1.1 - 2.2 * tryck;
    const o = new THREE.Matrix4();
    for (let i = 0; i < this.flugor.count; i++) {
      const x = (slump(i, 1) - 0.5) * 24, z = 27 + slump(i, 2) * 12, s = 0.7 + slump(i, 5) * 0.8;
      this.flugor.setMatrixAt(i, o.makeScale(s, s, s).setPosition(x + sin(t * 0.5 + i * 2.1) * 0.9, markhojd(x, z) + 0.9 + slump(i, 3) * 2.6 + sin(t * 0.8 + i) * 0.35, z + cos(t * 0.4 + i) * 0.7));
    }
    this.flugor.instanceMatrix.needsUpdate = true;
  }
  stang() {
    this.g.removeFromParent();
    slapp(this.g);
  }
}
