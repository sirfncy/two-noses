import * as THREE from 'three';
import { RACET } from '../../regler/kontor/stolsracet';
import { SISTA, YLPLATS } from '../../regler/kontor/trappan';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, BRUS, cyl, dimma, farga, glsl, ihop, lada, ladan, lyktor, malat, malatMaterial, pa, piller, prick, ring, sak, svarv } from '../former';
import { manga } from '../gardsdjur';
import { Visare } from '../pilar';
import { tassmarke, VEMFARG } from '../ringar';
import { darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { K, kartong, P, stall, vaxt, type G } from './form';
import { TAPETKOD } from './rum';
import { snitt, snittsak } from './snitt';
import { stund } from './stamning';
import { teckning, teckningsbild, type Teckning } from './teckningar';

/** Den sista korridoren: mörkret som ingen vågar gå in i, ylet som far iväg, lamporna som tänds en i taget och den jättelika dörren med det varma ljuset under. */
const { sin, cos } = Math, D = SISTA, H = D.handtag;
export const TRA = '#b8693f';
/** Sängjärnet sitter till vänster, och handtaget vrids runt sitt fäste till höger. Måtten räknas från gångjärnet. */
export const HANGE = { x: -D.b / 2, z: D.z } as const, FASTE = { x: 3, y: H.y - 0.22 } as const;
/** Lamporna sitter i par. De bortre är släckta tills någon svarar på ylet. */
const LAMPOR = [-378, -386, -394, -402, -410, -422.5, -430, -439, -448, -456, -465, -473, -480.4, -489, -497.5, -507, -523.2, -540, -556.6, ...Array.from({ length: 24 }, (_, i) => -573 - i * 16.4), -969.5, -975, -983, -991], LX = 13.5, LY = 4.7;
/** Så långt är det från hundarna till dörren, och en bit till. */
const MORKT = YLPLATS.kant - RACET.start - 20;
/** Teckningarna på väggarna: hela resan i ordning, var och en med tejp i hörnen. */
const TAVLOR: [Teckning, sida: 1 | -1, z: number][] = [['tradgard', -1, -382], ['aker', 1, -390], ['skog', -1, -398], ['hav', 1, -406], ['fabrik', -1, -426.4], ['fjall', 1, -452], ['mane', -1, -469]];

/** Dörren som bild. Slutscenen tar över den när den går upp. */
export interface Dorrbild { blad: THREE.Group; handtag: THREE.Group; golvljus: { styrka: { value: number }; oppen: { value: number } }; springa: THREE.Mesh }
export const dorrbild: { nu: Dorrbild | null } = { nu: null };
/** Väggen och karmen runt dörren med låset. */
export const forstaVaggen: { nu: THREE.Group | null; /** Böckerna och hyllorna framför dörren, där kameran står sedan. */ bocker: THREE.Object3D | null; /** Lamporna i korridoren. De två stora hänger på väggen och försvinner med den. */ lampor: THREE.Object3D | null; /** Hur mycket av väggen som är borta, 0–1. */ borta: number } = { nu: null, bocker: null, lampor: null, borta: 0 };
/** Väggen och karmen har egna titthål, som öppnas helt när båda har gått in. Annars står kameran kvar bakom väggen och ser bara den. */
export const gavelsnitt = { tapet: snitt(TAPETKOD, 'gavelsnitt'), karm: snitt() };

/** Själva dörrbladet, 7,8 brett och 14,8 högt: speglar, sparkplåt, gångjärn av mässing och en teckning i barnets höjd. Låskistan sitter utanpå, se `lasvy.ts`. */
export function dorrblad(): G {
  const b = D.b - 0.12, h = D.h - 0.45, y0 = 0.38, ljus = '#c87a4c', mork = '#96512f', del: G[] = [pa(lada(b, h, 0.5, TRA, 0.12), D.b / 2, y0 + h / 2, 0)];
  // Speglarna. På framsidan sitter låskistan mitt på dörren, så där är de övre låga.
  for (const s of [-1, 1]) for (const [y, hh, fram] of [[3.75, 4.7, 1], [3.75, 4.7, -1], [13.72, 1.5, 1], [11.2, 4.9, -1]] as const) {
    const x = D.b / 2 + s * 1.78;
    del.push(pa(lada(3, hh, 0.12, mork, 0.05), x, y, fram * 0.26), pa(lada(2.62, hh - 0.38, 0.2, ljus, 0.12), x, y, fram * 0.27), pa(lada(2.1, hh - 0.95, 0.12, TRA, 0.1), x, y, fram * 0.36));
  }
  del.push(pa(lada(b - 0.5, 0.78, 0.08, '#e9b44c', 0.04), D.b / 2, 0.92, 0.27));
  for (const y of [2, 7.4, 12.8]) del.push(pa(cyl(0.17, 0.17, 1.1, '#e9b44c', 14), 0.03, y, 0.3), pa(boll(0.19, '#e9b44c', 10), 0.03, y + 0.6, 0.3), pa(boll(0.19, '#e9b44c', 10), 0.03, y - 0.6, 0.3));
  // Skylten bakom handtaget.
  del.push(pa(lada(1.3, 1.5, 0.1, '#e9b44c', 0.12), FASTE.x - HANGE.x - 0.1, FASTE.y - 0.02, 0.3));
  return ihop(del);
}
/** Handtaget, med fästet i origo: en bred rund spak av mässing med ett blått och ett gult band, ett för var och en. */
export function handtaget(): G {
  const l = H.b + 0.1, x = H.x - FASTE.x, z = H.z - D.z, GULD = '#ffc933', band = (px: number, f: string) => [
    pa(lada(1.02, 0.5, H.d + 0.1, '#fff6e2', 0.17), px, 0, z), pa(lada(0.84, 0.54, H.d + 0.14, f, 0.18), px, 0, z),
    ...[-0.24, 0.04, 0.3].map((dx, i) => prick(new THREE.Vector3(px + dx, i % 2 ? 0.08 : -0.06, z + H.d / 2 + 0.09), new THREE.Vector3(0, 0, 1), 0.06, '#fff6e2'))];
  return ihop([
    pa(svarv([[0.62, 0], [0.62, 0.1], [0.5, 0.2], [0.34, 0.24], [0, 0.24]], GULD, 28), 0, 0, 0.27, [P / 2, 0, 0]), pa(piller(0.27, z - 0.5, GULD), 0, 0, z / 2 + 0.05, [P / 2, 0, 0]),
    pa(lada(l, 0.42, H.d, GULD, 0.19), x, 0, z), pa(boll(0.42, GULD, 16), x - l / 2 + 0.1, -0.04, z, [0, 0, 0], [0.8, 0.8, 1.45]),
    ...band(H.x - 1.05 - FASTE.x, VEMFARG.skall), ...band(H.x + 1.05 - FASTE.x, VEMFARG.klibb),
  ]);
}

/** Ljus som mjuka fläckar: skenet kring lampan, på väggen bredvid och på golvet under. Allt i ett ritanrop. */
function flackar(antal: number) {
  const g = new THREE.PlaneGeometry(1, 1), styrka = new THREE.InstancedBufferAttribute(new Float32Array(antal), 1);
  g.setAttribute('styrka', styrka);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float styrka;varying vec2 vP;varying float vS;void main(){vP=uv*2.-1.;vS=styrka;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;varying float vS;void main(){float d=length(vP),a=pow(max(0.,1.-d),1.7)*vS;if(a<.004)discard;gl_FragColor=vec4(${glsl('#ffb458')}*a,1.);
#include <colorspace_fragment>
}`,
  }), antal);
  m.frustumCulled = false;
  m.renderOrder = 4;
  return { m, styrka };
}
/** Ljuset som rinner ut på golvet under dörren, med skuggor av fötter som går fram och tillbaka på andra sidan. */
export function golvljuset() {
  const u = { styrka: { value: 0 }, oppen: { value: 0 }, fot: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 13).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 vP;void main(){vP=vec2(position.x,position.z+6.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}uniform float styrka,oppen;uniform vec3 fot;varying vec2 vP;
float sko(float x,float b){return 1.-smoothstep(b,b+.16+vP.y*.08,abs(vP.x-x*(1.+vP.y*.05)));}
void main(){float bred=3.86+vP.y*(.22+.5*oppen),sida=1.-smoothstep(bred-.25-vP.y*.22,bred+.1+vP.y*.2,abs(vP.x)),d=vP.y/(6.5+6.*oppen);
float a=pow(max(0.,1.-d),1.8)*sida*(.8+.2*n3(vec3(vP*.7,2.)))*smoothstep(13.,11.,vP.y);
a*=1.-(1.-oppen)*.78*max(max(sko(fot.x-.42,.24),sko(fot.x+.42,.24)),max(sko(fot.y-.3,.18),sko(fot.y+.3,.18)))*(1.-smoothstep(1.5,5.5,vP.y));
a*=styrka;if(a<.004)discard;gl_FragColor=vec4(${glsl('#ffc05e')}*a,1.);
#include <colorspace_fragment>
}`,
  }));
  m.position.set(0, 0.05, D.z + 0.35 + 6.5);
  m.renderOrder = 3;
  return { m, u };
}

const o = new THREE.Object3D(), c = new THREE.Color(), c1 = new THREE.Color(), q0 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
/** Hur långt ljuset har kommit, från 0 till 1. Det väntar in ylet och svaret. */
let tant = 0;

export function sistaDorren({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.final;
  // ---------- Väggen, karmen och dörren ----------
  const VAGGEN = '#e7d3b8', zV = D.z - 0.4;
  // Karmen och väggen ligger för sig, för när hundarna är hos chefen står kameran i dörren och de göms.
  const karm: G[] = [];
  for (const s of [-1, 1]) karm.push(pa(lada(1.05, D.h + 0.7, 1.1, K.vit, 0.2), s * (D.b / 2 + 0.52), (D.h + 0.7) / 2, D.z - 0.12), pa(lada(9.8, 0.5, 0.9, K.vit, 0.06), s * 9.7, 0.25, zV), pa(lada(9.8, 0.16, 0.86, K.vit, 0.05), s * 9.7, 1.95, zV));
  for (const s of [-1, 1]) karm.push(pa(brada(9.9, 1.9, 0.76, '#8fa9c4'), s * 9.75, 0.95, zV));
  const gavel = snittsak(ihop([...[-1, 1].map((s) => pa(brada(9.9, 19, 0.7, VAGGEN), s * 9.75, 9.5, 0)), pa(brada(9.6, 4.4, 0.7, VAGGEN), 0, D.h + 2.4, 0)]), 0, gavelsnitt.tapet);
  gavel.position.z = zV;
  gavel.children[0].castShadow = false;
  karm.push(pa(lada(D.b + 3, 1.1, 1.3, K.vit, 0.22), 0, D.h + 0.75, D.z - 0.1), pa(lada(D.b + 3.6, 0.34, 1.6, K.vit, 0.12), 0, D.h + 1.4, D.z - 0.1), pa(lada(D.b + 0.2, 0.08, 1.1, '#e9b44c', 0.04), 0, 0.03, D.z));
  const vaggen = new THREE.Group();
  vaggen.add(gavel, snittsak(ihop(karm), 0.05, gavelsnitt.karm));
  vy.rot.add(vaggen);
  vy.bitar.push({ g: vaggen, z: D.z, d: 14 });
  const blad = sak(dorrblad(), 0.06), spak = sak(handtaget(), 0.05), hela = new THREE.Group();
  // Familjen, ritad av barnet, med två hundar.
  const papper = malatMaterial('korridorteckning', 'diffuseColor.rgb=texture2D(karta,vKo).rgb;', { huvud: 'uniform sampler2D karta;varying vec2 vKo;\n', uniformer: { karta: { value: teckningsbild() } }, horn: ['varying vec2 vKo;\n', 'vKo=uv;'] });
  papper.side = THREE.DoubleSide;
  const rita = (vilken: Teckning, b: number, krull: number): G => { const g = teckning(vilken, b, krull); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const familj = new THREE.Mesh(pa(rita('familj', 2.9, 0.02), 2.1, 5.35, 0.5, [0, 0, 0.05]), papper);
  familj.receiveShadow = true;
  spak.position.set(FASTE.x - HANGE.x, FASTE.y, 0);
  hela.add(blad, familj, spak);
  hela.position.set(HANGE.x, 0, HANGE.z);
  // Märkena där de ska stå syns först när låset har gått upp.
  const marken: THREE.Mesh[] = [];
  for (const [x, vem] of [[H.x - 1.05, 'skall'], [H.x + 1.05, 'klibb']] as const) { const m = new THREE.Mesh(tassmarke(vem, 1.05), malat); m.position.set(x - FASTE.x, 0.29, H.z - D.z); spak.add(m); marken.push(m); }
  vy.rot.add(hela);
  vy.bitar.push({ g: hela, z: D.z, d: 14 });
  // Springan under dörren lyser, och golvet framför.
  const springa = new THREE.Mesh(new THREE.PlaneGeometry(D.b, 0.42), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false }));
  springa.position.set(0, 0.24, D.z - 0.1);
  const golv = golvljuset();
  vy.rot.add(springa, golv.m);
  vy.bitar.push({ g: springa, z: D.z, d: 14 }, { g: golv.m, z: D.z + 6.5, d: 13 });
  dorrbild.nu = { blad: hela, handtag: spak, golvljus: golv.u, springa };
  forstaVaggen.nu = vaggen;
  // En pil till var och en: hoppa hit, samtidigt.
  const pilar = (['skall', 'klibb'] as const).map((vem, i) => { const p = new Visare(vem); p.g.position.set(H.x + (i ? 1.05 : -1.05), H.y + 2.6, H.z + 0.4); vy.rot.add(p.g); return p; });

  // ---------- Lamporna, teckningarna och det som står längs väggarna ----------
  const ANTAL = LAMPOR.length * 2 + 2, arm = manga(vy, ihop([pa(cyl(0.42, 0.42, 0.12, '#e9b44c', 18), 0.42, 0, 0, [0, 0, P / 2]), pa(piller(0.075, 0.6, '#e9b44c'), 0.05, -0.05, 0, [0, 0, P / 2 - 0.3]), pa(svarv([[0.6, 0], [0.63, 0.05], [0.5, 0.42], [0.36, 0.86], [0.3, 0.9], [0, 0.9]], (_x, y) => (y < 0.1 ? '#e9b44c' : '#ffefc4'), 24), -0.42, -0.3, 0)]), ANTAL, 0.045);
  const lykta = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(0.3, 12, 8), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), ANTAL), ljus = flackar(ANTAL * 3), grupp = new THREE.Group();
  arm.m.castShadow = false;
  for (const m of [arm.m, arm.k, lykta]) m.frustumCulled = false;
  LAMPOR.forEach((z, i) => [-1, 1].forEach((s, j) => {
    const nr = i * 2 + j;
    o.scale.setScalar(1);
    o.position.set(s * LX, LY, z);
    o.rotation.set(0, s > 0 ? 0 : P, 0);
    o.updateMatrix();
    arm.m.setMatrixAt(nr, o.matrix);
    o.position.set(s * (LX - 0.42), LY - 0.34, z);
    o.updateMatrix();
    lykta.setMatrixAt(nr, o.matrix);
    // Sken runt lampan, på väggen och på golvet.
    o.rotation.set(0, 0, 0); o.scale.set(4.4, 4.4, 1); o.position.set(s * (LX - 0.42), LY, z + 0.5); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3, o.matrix);
    o.rotation.set(0, P / 2, 0); o.scale.set(9, 11, 1); o.position.set(s * 13.58, LY - 0.6, z); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3 + 1, o.matrix);
    o.rotation.set(-P / 2, 0, 0); o.scale.set(10, 9, 1); o.position.set(s * 11, 0.04, z); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3 + 2, o.matrix);
  }));
  // Två stora på kortväggen, högt upp på var sin sida om dörren. De lyser när det är låsets tur.
  [-1, 1].forEach((s, j) => {
    const nr = LAMPOR.length * 2 + j, x = s * 6.45, y = 9.3, z = D.z - 0.02;
    o.scale.setScalar(1.7); o.position.set(x, y, z + 0.78); o.rotation.set(0, P / 2, 0); o.updateMatrix(); arm.m.setMatrixAt(nr, o.matrix);
    o.position.set(x, y - 0.56, z + 1.48); o.updateMatrix(); lykta.setMatrixAt(nr, o.matrix);
    o.rotation.set(0, 0, 0); o.scale.set(7, 7, 1); o.position.set(x, y + 0.1, z + 2); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3, o.matrix);
    o.scale.set(14, 17, 1); o.position.set(x, y - 0.6, z + 0.06); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3 + 1, o.matrix);
    o.scale.setScalar(0); o.updateMatrix(); ljus.m.setMatrixAt(nr * 3 + 2, o.matrix);
  });
  grupp.add(arm.m, arm.k, lykta, ljus.m);
  // Korridoren är lång, så bara lamporna som syns ritas: de närmaste läggs först i listan.
  const armar = (arm.m.instanceMatrix.array as Float32Array).slice();
  let forsta = -1;
  const narmast = (z: number) => {
    const n = Math.min(LAMPOR.length - 12, Math.max(0, LAMPOR.findIndex((q) => q < z + 26))) * 2;
    if (n === forsta) return;
    forsta = n;
    const antal = Math.min(26, ANTAL - n);
    arm.m.instanceMatrix.array.set(armar.subarray(n * 16, (n + antal) * 16));
    arm.m.count = arm.k.count = antal;
    arm.m.instanceMatrix.needsUpdate = true;
  };
  vy.rot.add(grupp);
  forstaVaggen.lampor = grupp;
  vy.bitar.push({ g: grupp, z: (LAMPOR[0] + D.z) / 2, d: LAMPOR[0] - D.z });
  const tavlor = TAVLOR.map(([vilken, s, z]) => pa(rita(vilken, 5, 0.015), s * 13.52, 8.1, z, [0, -s * P / 2, s * (z % 16 ? 0.04 : -0.03)])), tejp = TAVLOR.flatMap(([, s, z], i) => [-1, 1].map((d) => pa(brada(0.06, 0.5, 1.15, ['#ffe45c', '#ff9fc0', '#8fe0b0'][(i + (d > 0 ? 1 : 0)) % 3]), s * 13.5, 7.95, z + d * 2.2, [d * s * 0.7, 0, 0])));
  const vagg = new THREE.Mesh(ihop(tavlor), papper);
  vagg.receiveShadow = true;
  vy.rot.add(vagg);
  vy.bitar.push({ g: vagg, z: (TAVLOR[0][2] + TAVLOR[TAVLOR.length - 1][2]) / 2, d: TAVLOR[0][2] - TAVLOR[TAVLOR.length - 1][2] + 6 });
  tejp.forEach((g, i) => pensel.smatt(TAVLOR[i >> 1][2], g));
  // Jordgloben, två lådor och en växt. Bakom dem ligger det godis.
  const { glob, lador, palm } = MOBLER, HAV = new THREE.Color('#5fa9dc'), LAND = new THREE.Color('#7fbf6a'), IS = new THREE.Color('#fffaf0'), ko = (x: number, y: number, z: number) => sin(x * 2.1 + 0.6) * cos(z * 2.3 + y) + sin(y * 2.7 + x * 1.3 + 2) * 0.7 + cos(z * 3.1 - x * 1.7) * 0.4;
  pensel.stort(glob.z, stall(ihop([pa(farga(new THREE.IcosahedronGeometry(1.02, 5), (x, y, z) => (Math.abs(y) > 0.9 ? IS : ko(x, y, z) > 0.42 ? LAND : HAV)), 0, 1.95, 0, [0, 0, 0.4]), pa(ring(1.2, 0.075, '#e9b44c', P * 2, [8, 44]), 0, 1.95, 0, [0, 0.5, 0.4]), pa(svarv([[0.78, 0], [0.78, 0.12], [0.3, 0.26], [0.14, 0.5], [0.13, 0.78], [0, 0.78]], '#b9783f', 26), 0, 0, 0), ...[-1, 1].map((s) => pa(boll(0.13, '#e9b44c', 10), -s * sin(0.4) * 1.12, 1.95 + s * cos(0.4) * 1.12, 0))]), glob.x, 0, glob.z));
  pensel.stort(lador.z, stall(kartong(2.7, 1.5, 2.1, 0, false), lador.x, 0, lador.z, 0.06), stall(kartong(2, 1.1, 1.7, 2, false), lador.x + 0.15, 1.5, lador.z, -0.2));
  pensel.vaxt(palm.z, { stort: [stall(vaxt(0.95, 3, 8, '#ffc933', undefined, 4), palm.x, 0, palm.z)], smatt: [] });

  // ---------- Ylet som far iväg, och svaret som kommer tillbaka ----------
  const VAGOR = 15, vagor = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.035, 6, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), VAGOR);
  vagor.frustumCulled = false;
  for (let i = 0; i < VAGOR; i++) vagor.setColorAt(i, c.setScalar(0));
  vy.rot.add(vagor);
  const tassar = ([['skall', -1], ['klibb', 1]] as const).map(([vem, s]) => new Tassplats(vy, vem, s * YLPLATS.x, 0, YLPLATS.z, 'klick', 0.92));

  const tand = LAMPOR.map(() => 0);
  let forst = true, sken = 0;
  /** Hur länge sedan var och en ylade ensam: den lilla blått, den stora gult. */
  const ylen = [9, 9];
  return {
    rita(bild, t, dt) {
      const HH = vy.v.hundar;
      if (!nara(vy, -374, D.z, 14, 14)) return void (vagor.visible = false);
      // Först far ylet bort i mörkret. Sedan kommer svaret, och då tänds lamporna, en i taget mot dörren.
      const mal = q.ylat ? (q.sedanYl > 90 ? 1 : mjuk(q.sedanYl, 1.7, 3.7)) : 0;
      tant = forst ? mal : mot(tant, mal, 14, dt);
      const linje = YLPLATS.kant - 1.2 - tant * MORKT, m = klam((-390 - stund.z) / 12);
      if (m > 0) {
        ladan.value.set(0, linje, 99, tant > 0.985 ? 0 : 1);
        lyktor.slut.value = -1e5;
        lyktor.mjuk.value = 5;
        // Skenet från dörren når en bit in över golvet även när det är mörkt.
        lyktor.ljus.value[0].set(0, D.z + 7.4, 7.2, 0.5);
        // När lamporna är tända är diset varmt och rummet ljusare.
        const v = tant * klam((-402 - stund.z) / 10), fog = bild.scen.fog as THREE.Fog;
        fog.color.lerp(c.set('#8a6272'), v);
        (bild.scen.background as THREE.Color).copy(fog.color);
        dimma.farg.value.copy(fog.color);
        bild.luft.color.lerp(c.set('#ffe6c8'), v);
        bild.luft.groundColor.lerp(c.set('#8a6670'), v);
        bild.luft.intensity += (1.18 - bild.luft.intensity) * v;
        bild.sol.color.lerp(c.set('#ffd6a0'), v);
        bild.sol.intensity += (1.3 - bild.sol.intensity) * v;
      }
      narmast(Math.max(HH[0].z, HH[1].z));
      LAMPOR.forEach((z, i) => {
        const lyser = z > YLPLATS.kant ? 1 : +(tant > 0.985 || (tant > 0.02 && linje < z + 2.5));
        tand[i] = forst ? lyser : mot(tand[i], lyser, 7, dt);
        const s = tand[i] * (1 + 0.5 * (1 - tand[i]));
        for (const j of [0, 1]) {
          lykta.setColorAt(i * 2 + j, c.set('#6a6286').lerp(c1.set('#fff2c4'), klam(tand[i])));
          ljus.styrka.setX((i * 2 + j) * 3, 0.5 * s);
          ljus.styrka.setX((i * 2 + j) * 3 + 1, 0.22 * s);
          ljus.styrka.setX((i * 2 + j) * 3 + 2, 0.15 * s);
          if (i < LAMPOR.length - 1) continue;
          lykta.setColorAt(ANTAL - 2 + j, c);
          const kvar = s * (1 - forstaVaggen.borta);
          ljus.styrka.setX((ANTAL - 2 + j) * 3, 0.27 * kvar);
          ljus.styrka.setX((ANTAL - 2 + j) * 3 + 1, 0.15 * kvar);
        }
      });
      lykta.instanceColor!.needsUpdate = ljus.styrka.needsUpdate = true;

      // Ljuset under dörren blossar upp när de svarar, och för varje gång handtaget går ner.
      const svar = q.ylat && q.sedanYl < 30 ? klam((q.sedanYl - 1.1) * 4) * Math.exp(-Math.max(0, q.sedanYl - 1.5) * 0.8) : 0;
      sken = mot(sken, 0.62 + (q.ylat ? 0.16 : 0) + svar * 0.6 + q.tag * 0.12 + (q.sedanTag < 0.5 ? 0.4 : 0), 6, dt);
      golv.u.styrka.value = sken * (0.96 + sin(t * 1.3) * 0.04);
      const ivrig = q.ylat ? 1.7 : 1;
      golv.u.fot.value.set(sin(t * 0.42 * ivrig) * 2.3 + sin(t * 1.1) * 0.3, 2.2 - cos(t * 0.31 * ivrig + 1) * 1.4, 0);
      (springa.material as THREE.MeshBasicMaterial).color.set('#ffe9a4').lerp(c.set('#fffdf0'), klam(svar + q.tag * 0.25));

      // Dörren skakar i karmen när handtaget slår i botten, och går upp när låset släpper.
      const vink = Math.atan2(q.sankt, FASTE.x - H.x);
      spak.rotation.z = vink;
      hela.rotation.y = q.oppen ? mjuk(q.sedan, 0.1, 2.6) * 1.5 : q.tag * 0.006 + Math.abs(darr(q.sedanTag, 24, 6)) * 0.012;
      golv.u.oppen.value = q.oppen ? mjuk(q.sedan, 0.1, 1.6) : 0;
      // Den som står på handtaget lutar med det. I reglerna sjunker det rakt ner.
      if (!q.oppen) for (const i of [0, 1] as const) if (q.pa[i] >= 0) {
        const g = bild.hundar[i].f.g, u = klam((FASTE.x - g.position.x) / (FASTE.x - H.x), 0, 2);
        if (HH[i].paMarken) g.position.y += q.sankt * (1 - u);
        g.quaternion.premultiply(q0.setFromAxisAngle(Z, vink * (HH[i].paMarken ? 1 : 0.3)));
      }
      pilar.forEach((p, i) => p.rita(t, dt, !q.oppen && k.las.klart && HH[liten].y > 5 && HH[stor].y > 5 && q.pa[i ? stor : liten] < 0, P));
      for (const m2 of marken) m2.visible = k.las.klart;

      // Vågorna: tre från varje hund bort mot dörren, och tre varma tillbaka.
      ylen.forEach((v, i) => { ylen[i] = v + dt; });
      const S = q.ylat && q.sedanYl < 6 ? q.sedanYl : -1, vag = (nr: number, f: number, z0: number, z1: number, r0: number, r1: number, y0: number, y1: number, x0: number, farg: string, styrka: number) => {
        const p = klam(f), e = 1 - (1 - p) ** 1.6;
        o.rotation.set(0, 0, 0);
        o.position.set(x0 * (1 - e), y0 + (y1 - y0) * e, z0 + (z1 - z0) * e);
        o.scale.setScalar(f <= 0 || f >= 1 ? 0 : r0 + (r1 - r0) * e);
        o.updateMatrix();
        vagor.setMatrixAt(nr, o.matrix);
        vagor.setColorAt(nr, c.set(farg).multiplyScalar(styrka * Math.min(1, p * 8) * (1 - p) ** 0.7));
      };
      for (let i = 0; i < 6; i++) {
        const v = i < 3 ? 0 : 1, x0 = (v ? 1 : -1) * YLPLATS.x, farg = v ? '#ffcb6a' : '#6fb2ff';
        vag(i, S < 0 ? 0 : (S - (i % 3) * 0.17) / 1.15, YLPLATS.z - 0.8, D.z + 1, 0.4, v ? 5.7 : 6.8, 1.5, 6.5, x0, farg, 0.8);
        // Det ensamma ylet har egna ringar, så att det får klinga ut när det gemensamma börjar.
        vag(9 + i, (ylen[v] - (i % 3) * 0.16) * 1.3, YLPLATS.z - 0.8, YLPLATS.z - 9, 0.4, 2.6, 1.5, 3, x0, farg, 0.6);
      }
      for (let i = 6; i < 9; i++) vag(i, S < 0 ? 0 : (S - 1.35 - (i - 6) * 0.2) / 1.3, D.z + 1.5, YLPLATS.z + 1, 5.5, 1.4, 5.5, 1.6, 0, '#ffc266', 0.9);
      vagor.visible = S >= 0 || Math.min(...ylen) < 1.6;
      vagor.instanceMatrix.needsUpdate = true;
      vagor.instanceColor!.needsUpdate = true;
      const vid = !q.ylat && HH.some((h) => h.z < YLPLATS.z + 9);
      tassar.forEach((m2, i) => { m2.rita(t, dt, vid, vy.lockar((i ? 1 : -1) * YLPLATS.x, YLPLATS.z, 1.5)); });
      forst = false;
    },
    handelse(sc, h) {
      if (h.typ === 'kontor:ensamyl') (ylen[h.hund === stor ? 1 : 0] = 0), h.hund !== undefined && sc.yla(h.hund);
      if (h.typ === 'kontor:yl') sc.yla();
      if (h.typ === 'kontor:tag') { sc.stot(0.4 + (h.nr ?? 0) * 0.15); sc.varld?.puff(H.x, 0.4, D.z + 1, '#ffe9c4', 9, 2.6); sc.varld?.puff(H.x, H.y - 0.4, H.z, '#fff3c0', 7, 2); }
      if (h.typ === 'kontor:handtag') sc.varld?.puff(h.x, h.y - 0.2, h.z, '#ffe9a0', 4, 1.6);
    },
  };
}
