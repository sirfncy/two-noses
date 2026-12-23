import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { snofarg } from './fjallfarg';
import { driva, gran, istapp, svarva } from './fjallvaxt';
import { boll, cyl, farga, hud, ihop, kantad, lada, malat, pa, ring, ror, sak, slump } from './former';
import { mjuk, type P3 } from './kameravag';
import { GODIS, polkaror } from './linbana';
import { avsno } from './snovy';

/**
 * Platsen där scenen till Norrskensfjället börjar: lastporten på andra sidan Godisfabriken, en kvart innan det blir mörkt.
 * Kajens kant ligger i z = 0 och porten i z = 6,4. Dalen och fjället ligger åt z minus. Allt står still, så hela platsen går att byta ut mot kapitlets egen.
 */
type G = THREE.BufferGeometry;
const P = Math.PI, V2 = THREE.Vector2;
export const KAJ = { port: 6.4, halv: 2.6, hojd: 3.5, x: 13 } as const;
/** Kroken där husses tygkasse hänger. */
export const KROK: P3 = [-4.7, 0, 3.7];

const platt = (g: G) => { const u = g.index ? g.toNonIndexed() : g; u.deleteAttribute('uv'); return u; };
const klossad = (form: THREE.Shape, djup: number, fas: number, f: Parameters<typeof farga>[1], kurva = 10) => farga(new THREE.ExtrudeGeometry(form, { depth: djup, bevelSize: fas, bevelThickness: fas, bevelSegments: 3, curveSegments: kurva }), f);
/** Snö med mjuk form, blå under och vit ovanpå. */
const hog = (b: number, h: number, d: number, nr: number, x: number, y: number, z: number, vrid = 0): G => pa(driva(b, h, d, nr), x, y, z, [0, vrid, 0]);

/** Väggen av kex med glasyr som har runnit ner över den, och öppningen där porten har rullat isär. */
function vaggen(): G[] {
  const { port: Z, halv: b, hojd: h, x: X } = KAJ, del: G[] = [], hal: G[] = [], topp = 7.4;
  const vagg = new THREE.Shape([[-X, -0.2], [-b, -0.2], [-b, h - 0.9], [-b + 0.28, h - 0.3], [-b + 0.9, h], [b - 0.9, h], [b - 0.28, h - 0.3], [b, h - 0.9], [b, -0.2], [X, -0.2], [X, topp - 0.7], [X - 0.7, topp], [-X + 0.7, topp], [-X, topp - 0.7]].map(([x, y]) => new V2(x, y)));
  del.push(klossad(vagg, 0.7, 0.14, (x, y) => (brus(x * 0.8, y * 0.8, 3) > 0.62 ? '#dba263' : GODIS.kex)).translate(0, 0, Z));
  // Hål i kexet, som i ett riktigt kex.
  for (let x = -X + 0.9; x < X - 0.5; x += 1.15) for (let y = 0.8; y < 5; y += 1.1) if (Math.abs(x) > b + 0.7 || y > h + 0.5) hal.push(pa(cyl(0.085, 0.085, 0.03, '#b77e45', 9), x + (slump(x, y) - 0.5) * 0.1, y, Z - 0.14, [P / 2, 0, 0]));
  // Glasyren är tjock och hänger ner i droppar.
  const nere = (x: number) => 5.55 + 0.34 * Math.sin(x * 1.7 + 0.6) + 0.22 * Math.sin(x * 3.1 + 2) - 0.35 * Math.max(0, Math.sin(x * 0.9 + 1)) ** 6, kant: THREE.Vector2[] = [];
  for (let x = -X - 0.25; x < X + 0.26; x += 0.22) kant.push(new V2(x, nere(x)));
  del.push(klossad(new THREE.Shape([...kant, new V2(X + 0.25, topp + 0.3), new V2(-X - 0.25, topp + 0.3)]), 1, 0.16, (_x, y) => (y < 5.7 ? '#cfe0f5' : GODIS.sno), 4).translate(0, 0, Z - 0.16));
  for (let i = 0; i < 26; i++) { const x = -X + 0.5 + i * 1 + slump(i, 1) * 0.5; if (slump(i, 2) > 0.3) del.push(pa(istapp(0.3 + slump(i, 3) * 0.5, 0.08, i), x, nere(x) - 0.1, Z - 0.1)); }
  for (let i = 0; i < 9; i++) del.push(hog(1.6 + slump(i, 4) * 0.9, 0.5 + slump(i, 5) * 0.4, 0.8, i, -X + 1.4 + i * 2.9, topp + 0.2, Z + 0.3));
  // Karmen runt öppningen, i ränder.
  del.push(polkaror([[-b - 0.06, 0, Z - 0.18], [-b - 0.06, h * 0.4, Z - 0.18], [-b - 0.02, h - 0.85, Z - 0.18], [-b + 0.5, h - 0.06, Z - 0.18], [-0.9, h + 0.1, Z - 0.18], [0.9, h + 0.1, Z - 0.18], [b - 0.5, h - 0.06, Z - 0.18], [b + 0.02, h - 0.85, Z - 0.18], [b + 0.06, h * 0.4, Z - 0.18], [b + 0.06, 0, Z - 0.18]], 0.17, { steg: 46, varv: 11, n: 12 }));
  // De två halvorna av porten, isärrullade på sina virvlar.
  for (const s of [-1, 1]) {
    const x0 = s * (b + 0.28), bred = 2.5;
    for (let k = 0; k < 6; k++) { const x = x0 + s * (k + 0.5) * (bred / 6), hh = 3.1 - Math.max(0, k - 3) ** 2 * 0.16; del.push(pa(lada(bred / 6 + 0.01, hh, 0.2, k % 2 ? GODIS.gradde : GODIS.rosa, 0.05), x, 0.4 + hh / 2, Z - 0.52)); }
    del.push(pa(cyl(0.62, 0.62, 0.1, GODIS.gradde, 28), x0 + s * 0.95, 2.35, Z - 0.63, [P / 2, 0, 0]), pa(cyl(0.48, 0.48, 0.1, '#a8d2f2', 28), x0 + s * 0.95, 2.35, Z - 0.66, [P / 2, 0, 0]), pa(cyl(0.2, 0.2, 0.1, '#e6f4ff', 20), x0 + s * 0.95 - 0.12, 2.48, Z - 0.68, [P / 2, 0, 0]));
    for (const k of [0.5, 2]) del.push(pa(cyl(0.36, 0.36, 0.2, GODIS.rod, 22), x0 + s * k, 0.36, Z - 0.6, [P / 2, 0, 0]), pa(ring(0.2, 0.06, GODIS.gradde), x0 + s * k, 0.36, Z - 0.72), pa(boll(0.09, GODIS.gul, 10), x0 + s * k, 0.36, Z - 0.72));
  }
  del.push(pa(cyl(0.08, 0.08, 11, GODIS.lakrits, 8), 0, h + 0.62, Z - 0.42, [0, 0, P / 2]));
  return [...del.map((g) => kantad(platt(g))), ...hal.map((g) => kantad(platt(g), 0))];
}
/** Golvet på kajen, med en rund karamellröd kant ut mot dalen. */
function golvet(): G {
  const profil: [number, number, string][] = [[12, 0, GODIS.mint], [6.2, 0, GODIS.mint], [3.4, 0, GODIS.mint], [0.72, 0, GODIS.mint], [0.62, 0.03, GODIS.rod], [0.5, 0.12, GODIS.rod], [0.28, 0.17, GODIS.rod], [0.06, 0.12, GODIS.rod], [-0.06, 0, GODIS.rod], [-0.08, -0.2, GODIS.rod], [0, -0.32, GODIS.kex], [0.02, -1.2, GODIS.kex], [0.02, -3.4, GODIS.kex]];
  const n = 40, rader = profil.map(([z, y]) => Array.from({ length: n + 1 }, (_, i): [number, number, number] => [KAJ.x + 1 - ((KAJ.x + 1) * 2 * i) / n, y, z])), g = hud(rader, false, false), I = g.index!.count, u = g.toNonIndexed(), c = new THREE.Color(), a = new Float32Array(I * 3);
  for (let i = 0; i < I; i++) { const ruta = Math.floor(i / 6), rad = Math.floor(ruta / n), x = u.attributes.position.getX(i - (i % 3)); c.set(profil[rad + 1][2]); if (rad < 3) c.lerp(new THREE.Color('#8fd3bb'), Math.floor((x + 40) / 1.4) % 2 ? 0.28 : 0); c.toArray(a, i * 3); }
  return u.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
/** Inne i fabriken är det varmt och ljust. Bakgrunden är målad, med rören och högarna av godis som skuggor. */
function inne() {
  const g = new THREE.Group(), { port: Z, halv: b } = KAJ;
  const vagg = new THREE.Mesh(new THREE.PlaneGeometry(16, 9).rotateY(P).translate(0, 3.4, Z + 6.5), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;
float r_(vec2 q,vec2 c,float r){return 1.-smoothstep(r-.05,r+.05,length(q-c));}
void main(){
  vec3 c=mix(vec3(1.,.72,.42),vec3(1.,.9,.66),smoothstep(5.5,.6,length(p-vec2(0.,2.6))));
  float s=max(max(r_(p,vec2(-2.9,.7),1.),r_(p,vec2(-1.7,.35),.7)),max(r_(p,vec2(2.5,.6),.95),r_(p,vec2(3.7,.9),1.2)));
  s=max(s,1.-smoothstep(.2,.26,abs(p.y-3.3-.35*sin(p.x*.9))));s=max(s,1.-smoothstep(.16,.22,abs(p.x-1.1-.1*sin(p.y))));
  c=mix(c,vec3(.93,.52,.36),s*.55);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  }));
  // Ljuset faller ut över golvet.
  const sken = new THREE.Mesh(new THREE.PlaneGeometry(12, 9).rotateX(-P / 2).translate(0, 0.02, Z - 2.6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { zp: { value: Z } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float zp;varying vec2 p;void main(){float l=zp+.6-p.y,b=${b.toFixed(1)}+l*.22;float a=.5*(1.-smoothstep(b-.4-l*.1,b+l*.12,abs(p.x)))*(1.-smoothstep(1.2,6.6,l));gl_FragColor=vec4(1.,.86,.55,a);\n#include <colorspace_fragment>\n}`,
  }));
  sken.renderOrder = 1;
  g.add(vagg, sken);
  return g;
}
/** Kroken av polkagris med den varma lyktan, och kassen som hänger där. */
function kroken(): G[] {
  const [x, , z] = KROK, del: G[] = [];
  del.push(polkaror([[x, 0, z], [x, 2.5, z], [x + 0.1, 3.5, z], [x + 0.7, 4.15, z - 0.05], [x + 1.45, 4.05, z - 0.1], [x + 1.72, 3.5, z - 0.12]], 0.2, { steg: 40, varv: 7, n: 12 }));
  del.push(hog(1, 0.36, 0.9, 1, x, 0, z), pa(boll(0.4, GODIS.sno, 12), x + 0.9, 4.42, z - 0.05, [0, 0, -0.1], [1.6, 0.36, 0.8]));
  del.push(ror([[x, 2.95, z], [x - 0.42, 3.1, z - 0.1], [x - 0.72, 2.92, z - 0.16]], 0.055, GODIS.rod, 8, 8), pa(cyl(0.1, 0.24, 0.15, GODIS.rod, 12), x - 0.74, 2.82, z - 0.16), pa(boll(0.28, '#ffe9a0', 14), x - 0.74, 2.52, z - 0.16));
  // Husses tygkasse, i blått och vitt.
  const kx = x + 1.72, by = 1.62, bla = '#2a62a8', vit = '#fffaf0', n = 32, rad = (y: number, w: number, d: number): [number, number, number][] => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 2 * P, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3); return [kx + c * k * w, by + y, z - 0.12 + s * k * d]; });
  const rader: [number, number, number][][] = [];
  for (let i = 0; i <= 16; i++) { const f = i / 16; rader.push(rad(1.02 * (1 - f), 0.5 - 0.05 * Math.sin(f * P), 0.12 + 0.17 * Math.sin(Math.min(1, f * 1.25) * P * 0.62))); }
  rader.push(rad(-0.03, 0.02, 0.02));
  const vaska = hud(rader, true, false), I = vaska.index!.count, u = vaska.toNonIndexed(), a = new Float32Array(I * 3), c = new THREE.Color();
  for (let i = 0; i < I; i++) { const rr = Math.floor(Math.floor(i / 6) / n); c.set(Math.floor(rr / 2) % 2 ? vit : bla).toArray(a, i * 3); }
  del.push(u.setAttribute('color', new THREE.BufferAttribute(a, 3)));
  for (const s of [-0.1, 0.1]) del.push(ror([[kx - 0.26, by + 0.98, z - 0.12 + s], [kx - 0.2, by + 1.4, z - 0.12 + s * 0.8], [kx, by + 1.86, z - 0.12], [kx + 0.2, by + 1.4, z - 0.12 + s * 0.8], [kx + 0.26, by + 0.98, z - 0.12 + s]], 0.035, vit, 16, 6));
  for (const [q, y, r, f] of [[-0.24, 1.08, 0.17, GODIS.rosa], [0.08, 1.12, 0.19, GODIS.gul], [0.3, 1.06, 0.15, GODIS.mint]] as const) del.push(pa(boll(r, f, 12), kx + q, by + y, z - 0.12));
  return del;
}
/** Dalen nedanför: en snöig sluttning med granar, som försvinner i diset. */
function dalen(): THREE.Object3D[] {
  const y = (x: number, z: number) => { const l = -z; return -2.3 - l * 0.3 + (brus(x * 0.09, 2, z * 0.09) - 0.5) * 5.4 * mjuk(l, 2, 16) + (brus(x * 0.35, 6, z * 0.35) - 0.5) * 0.9 + Math.max(0, Math.abs(x + 2) - 11) * 0.22 + mjuk(l, 34, 90) * 13; };
  const rader: [number, number, number][][] = [], X: number[] = [];
  for (let x = 0, s = 0.8; x < 90; x += s, s *= 1.07) X.push(x);
  const alla = [...X.slice(1).reverse().map((x) => -x), ...X];
  for (let z = -95, s = 4; z < 1.4; z += s, s = Math.max(0.7, s * 0.955)) rader.push(alla.map((x) => [x, y(x, z), z]));
  const mark = new THREE.Mesh(farga(hud(rader, false, false), '#eef5ff'), snofarg);
  mark.receiveShadow = true;
  const g: G[] = [], sma: G[] = [];
  for (let i = 0; i < 46; i++) {
    const s = i % 2 ? 1 : -1, z = -5 - slump(i, 1) * 44, x = s * (7.5 + slump(i, 2) * 26 - z * 0.12) - 1;
    if (x > 0 && x < 9 - z * 0.2) continue;
    g.push(...gran(3 + slump(i, 3) * 3, i + 3, 3, true).map((q) => pa(platt(q), x, y(x, z) - 0.15, z, [0, slump(i, 4) * 6, 0])));
  }
  for (let i = 0; i < 16; i++) { const x = -13 + i * 1.75 + slump(i, 5); sma.push(hog(1.3 + slump(i, 6), 0.7 + slump(i, 7) * 0.5, 1, i + 20, x, y(x, -0.7) - 0.1, -0.7 - slump(i, 8) * 0.8)); }
  return [mark, avsno(ihop(g), 0.05), avsno(ihop(sma.map(platt)), 0.04)];
}

/** Hela platsen i ett. */
export class Lastport {
  readonly g = new THREE.Group();
  constructor() {
    const stolpar = [-1, 1].flatMap((s) => [pa(polkaror([[0, 0, 0], [0, 2, 0], [0, 3.9, 0]], 0.23, { steg: 24, varv: 5, n: 12 }), s * 8.4, 0, 1.5), pa(boll(0.36, '#fff3c0', 14), s * 8.4, 4.2, 1.5), pa(boll(0.38, GODIS.sno, 12), s * 8.4, 4.42, 1.5, [0, 0, 0], [1, 0.42, 1])]);
    const golv = new THREE.Mesh(golvet(), malat);
    golv.receiveShadow = true;
    const hogar: G[] = [];
    for (const [x, z, r, h] of [[-9.8, 5.2, 2.4, 0.8], [-6.7, 5.5, 1.3, 0.36], [7, 5.4, 1.5, 0.5], [10, 4.9, 2.6, 0.9], [-11.6, 1.6, 1.9, 0.5], [11.4, 1.2, 2, 0.6], [-3.6, 5.6, 0.8, 0.2], [6.2, 1.1, 0.9, 0.2], [-8.4, 1.5, 0.9, 0.28], [8.4, 1.5, 0.9, 0.3]]) hogar.push(hog(r, h, r * 0.72, Math.round(x * 3) + 40, x, 0, z));
    this.g.add(golv, inne(), ...dalen(), sak(ihop([...vaggen(), ...[...stolpar, ...kroken()].map((g) => kantad(platt(g)))]), 0.05), avsno(ihop(hogar.map(platt)), 0.04));
    // En tunna och ett par lådor med karameller står och väntar på nästa gondol.
    const prylar: G[] = [];
    for (const [x, z, s, f] of [[6.7, 4.7, 0.95, GODIS.rosa], [5.7, 5.2, 0.7, GODIS.gul], [6.3, 4.85, 0.62, GODIS.mint]] as const) prylar.push(pa(lada(s, s, s, '#c98d55', 0.08), x, f === GODIS.mint ? 0.95 + s / 2 : s / 2, z, [0, x, 0]), pa(lada(s * 1.03, s * 0.24, s * 1.03, f, 0.05), x, (f === GODIS.mint ? 0.95 : 0) + s / 2, z, [0, x, 0]));
    prylar.push(pa(svarva([[0.001, 0], [0.42, 0], [0.5, 0.45], [0.42, 0.95], [0.36, 0.95], [0.001, 0.86]], (_x, y) => (Math.abs(y - 0.45) < 0.2 ? GODIS.rod : GODIS.gradde), 20), -7.3, 0, 4.1), ...[0, 1, 2, 3].map((i) => pa(boll(0.19, [GODIS.gul, GODIS.lila, GODIS.rosa, GODIS.mint][i], 10), -7.3 + Math.sin(i * 1.6) * 0.2, 0.98, 4.1 + Math.cos(i * 1.6) * 0.2)));
    this.g.add(sak(ihop(prylar.map(platt)), 0.045));
  }
}
