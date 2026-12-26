import * as THREE from 'three';
import { boll, brada, cyl, farga, ihop, kantad, kontur, kvall, lada, pa, piller, ring, ror, sak, storblad, svarv, type Farg } from './former';

type G = THREE.BufferGeometry;
const P = Math.PI;
const VAGG = '#ffe08f', RAND = '#ffd676', MONSTER = '#fff2c6', PANEL = '#74c2ba', SPRINGA = '#4a9f9c', LIST = '#1f7f8c', TRA = '#8a5f30', MASSING = '#ffc933', GRADDE = '#fff3d6', KORALL = '#f0745b';
/** Lamporna sitter så långt från dörrens mitt att den öppna dörren aldrig skymmer dem. */
const LAMPA = { x: 2.9, y: 3.72, z: -3.42 };
/** Mitten på hatthyllan. */
const HYLLA = -4.95;

/** En fläck på väggen eller en teckning: platt och rakt mot kameran. */
const plutt = (r: number, f: Farg, x: number, y: number, z: number, b = 1, h = 1, n = 9) => pa(farga(new THREE.CircleGeometry(r, n), f), x, y, z, [0, 0, 0], [b, h, 1]);

/** Golvet, tapeten, panelen och mattan. Inget av det har kontur och inget kastar skugga: solen ska nå trädgården utanför. */
function rummet(): G {
  const g: G[] = [
    pa(lada(18, 0.3, 12, '#c98f56'), 0, -0.15, 1.6), ...Array.from({ length: 11 }, (_, i) => pa(brada(18, 0.02, 0.05, '#a5703c'), 0, 0.005, -3.4 + i)),
    // Där två golvbrädor möts, på olika ställen i varje rad.
    ...Array.from({ length: 11 }, (_, i) => [-7.4, -2.9, 1.7, 6.3].map((x) => pa(brada(0.045, 0.02, 0.95, '#a5703c'), x + ((i * 1.93) % 3.1) - 0.8, 0.005, -2.9 + i))).flat(),
    // Raka kanter, så att det inte syns var väggens delar möts.
    pa(brada(7.8, 8, 0.3, VAGG), -5.1, 4, -4), pa(brada(7.8, 8, 0.3, VAGG), 5.1, 4, -4), pa(brada(2.4, 3.4, 0.3, VAGG), 0, 6.3, -4),
    pa(brada(0.3, 8, 11, '#fbd273'), -8.6, 4, 1.4), pa(brada(0.3, 8, 11, '#fbd273'), 8.6, 4, 1.4),
    ...[-1.32, 1.32].map((x) => pa(lada(0.24, 4.8, 0.5, LIST), x, 2.4, -3.95)), pa(lada(2.9, 0.26, 0.5, LIST), 0, 4.7, -3.95),
    pa(cyl(2.5, 2.5, 0.04, '#d8452f', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]), pa(cyl(2.13, 2.13, 0.045, '#ffe3b0', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]), pa(cyl(2.03, 2.03, 0.05, '#f0745b', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]),
  ];
  // Breda ränder med små blommor emellan.
  for (let n = -9; n <= 9; n++) {
    const x = n * 0.92, golv = Math.abs(x) < 1.75 ? 4.8 : 1.4;
    g.push(pa(brada(0.46, 8 - golv, 0.02, RAND), x, (8 + golv) / 2, -3.85));
    for (let y = golv + 0.5 + (n % 2 ? 0.55 : 0); y < 7; y += 1.1) {
      const bx = x + 0.46;
      if (Math.abs(bx) < 1.6 && y < 5) continue;
      for (const [dx, dy] of [[0.052, 0], [-0.052, 0], [0, 0.052], [0, -0.052]]) g.push(plutt(0.044, MONSTER, bx + dx, y + dy, -3.84, 1, 1, 7));
    }
  }
  // Panelen är målade brädor med en list upptill och nertill.
  for (const s of [-1, 1]) {
    g.push(pa(brada(7.2, 1.3, 0.05, SPRINGA), s * 5.05, 0.65, -3.84), pa(lada(7.24, 0.15, 0.22, LIST), s * 5.06, 1.36, -3.78), pa(lada(7.24, 0.32, 0.16, LIST), s * 5.06, 0.16, -3.76));
    for (let n = 0; n < 11; n++) g.push(pa(lada(0.62, 1.1, 0.07, PANEL), s * (1.79 + n * 0.655), 0.8, -3.8));
  }
  return ihop(g);
}

/** En jacka på en krok. Den hänger från (0, 0) och är 1,5 lång. */
function jacka(f: string, mork: string, knapp: string): G[] {
  return [
    svarv([[0.02, -1.47], [0.5, -1.5], [0.55, -1.46], [0.47, -1], [0.43, -0.42], [0.33, -0.13], [0.13, 0], [0.02, 0.02]], f, 14).scale(1, 1, 0.42),
    ...[-1, 1].flatMap((s) => [pa(piller(0.135, 0.8, f), s * 0.52, -0.66, 0.02, [0, 0, s * 0.17], [1, 1, 0.8]), pa(cyl(0.15, 0.15, 0.13, mork, 10), s * 0.605, -1.13, 0.02, [0, 0, s * 0.17], [1, 1, 0.8])]),
    pa(ring(0.15, 0.055, mork), 0, -0.03, 0.06, [1.1, 0, 0]), pa(brada(0.045, 1.24, 0.03, mork), 0, -0.82, 0.2, [-0.05, 0, 0]),
    ...[-0.42, -0.74, -1.06].map((y, i) => pa(boll(0.045, knapp, 6), 0.09, y, 0.205 + i * 0.012)),
  ];
}
/** Ett koppel som hänger dubbelt på en krok, i hundens färg. */
const koppel = (f: string, b: number, l: number): G[] => [
  ror([[0, 0.02, 0], [-b, -l * 0.4, 0.02], [-b * 0.9, -l * 0.86, 0.02], [0, -l, 0.03], [b * 0.9, -l * 0.86, 0.02], [b, -l * 0.4, 0.02], [0.01, 0.02, 0.02]], 0.038, f, 26, 6),
  pa(cyl(0.05, 0.05, 0.14, MASSING, 8), 0, -l - 0.04, 0.03), pa(ring(0.055, 0.02, MASSING, P * 2, [5, 10]), 0, -l - 0.15, 0.03),
];
/** Ett par skor med tårna utåt. Med skaft blir det stövlar. */
const skor = (f: string, sula: string, s: number, skaft = 0.12): G[] => [-1, 1].flatMap((k) => [
  pa(boll(0.17 * s, f, 10), k * 0.2 * s, 0.13 * s, 0.1 * s, [0, 0, 0], [0.85, 0.75, 1.5]), pa(cyl(0.125 * s, 0.135 * s, (0.18 + skaft) * s, f, 10), k * 0.2 * s, (0.22 + skaft / 2) * s, -0.06 * s), pa(lada(0.29 * s, 0.07 * s, 0.56 * s, sula), k * 0.2 * s, 0.035 * s, 0.07 * s),
]);

/** Allt som har kontur: bänken, kläderna, tavlorna, skorna och krukväxten. `tunn` är linjen på det som är smått. */
function sakerna(): G {
  const tunn = 0.62, ut: G[] = [], med = (hur: number, g: G[]) => ut.push(...g.map((q) => kantad(q, hur)));
  const vid = (x: number, y: number, z: number, g: G[], s = 1) => g.map((q) => pa(q, x, y, z, [0, 0, 0], [s, s, s]));
  // Bänken med dynor, och en korg med leksaker under
  med(1, [
    pa(lada(3, 0.2, 1.1, '#a5763f'), 4.95, 1.15, -2.9), ...[3.75, 6.15].map((x) => pa(lada(0.2, 1.1, 0.9, TRA), x, 0.55, -2.9)), pa(lada(2.8, 0.2, 0.98, KORALL), 4.95, 1.33, -2.88),
    pa(lada(0.86, 0.8, 0.3, GRADDE, 0.14), 5.85, 1.8, -3.22, [-0.3, 0, 0.08]), pa(lada(0.74, 0.68, 0.28, '#8ccf8a', 0.14), 5.18, 1.73, -3.14, [-0.36, 0, -0.14]),
    svarv([[0.02, 0], [0.4, 0], [0.52, 0.44], [0.47, 0.48], [0.4, 0.4], [0.02, 0.36]], '#cf9850', 16).translate(4.9, 0, -2.85),
  ]);
  med(tunn, [pa(boll(0.21, '#e8453c', 12), 4.76, 0.5, -2.72), pa(piller(0.055, 0.3, GRADDE), 5.08, 0.56, -2.8, [0, 0, -0.9]), ...[[4.93, 0.63], [4.98, 0.7], [5.19, 0.44], [5.25, 0.51]].map(([x, y]) => pa(boll(0.075, GRADDE, 7), x, y, -2.8))]);
  // Tavlan med hundbenet
  med(1, [pa(lada(1.9, 1.5, 0.1, TRA), 5, 3.9, -3.8), pa(lada(1.6, 1.2, 0.1, '#fffaf0'), 5, 3.9, -3.76), pa(piller(0.12, 0.6, '#f2a91e'), 5, 3.9, -3.68, [0, 0, P / 2]), ...[[-0.38, 0.13], [-0.38, -0.13], [0.38, 0.13], [0.38, -0.13]].map(([x, y]) => pa(boll(0.17, '#f2a91e', 8), 5 + x, 3.9 + y, -3.68))]);
  // Barnets teckning: en liten hund och en stor, under en sol. Den sitter med ett häftstift.
  const T = [7.05, 3.35, -3.79] as const, rita = (g: G) => g.rotateZ(-0.05).translate(...T);
  med(tunn, [lada(1.16, 0.88, 0.03, '#fffdf4').rotateZ(-0.05).translate(...T), rita(pa(boll(0.05, '#e8453c', 7), 0, 0.4, 0.04))]);
  const krita = (x: number, s: number, f: string, f2: string) => [plutt(0.15 * s, f, x, -0.13 * s, 0.022, 1.45, 0.8), plutt(0.1 * s, f2, x + 0.2 * s, 0.03 * s, 0.026), plutt(0.045 * s, f, x + 0.15 * s, 0.13 * s, 0.024, 0.8, 1.5), ...[-0.13, -0.05, 0.06, 0.14].map((d) => plutt(0.03 * s, f, x + d * s, -0.25 * s, 0.021, 0.8, 2.6, 6)), plutt(0.03 * s, f, x - 0.25 * s, -0.03 * s, 0.021, 0.8, 2.6, 6)];
  med(0, [plutt(0.09, '#ffc933', -0.42, 0.28, 0.02), pa(brada(1.02, 0.05, 0.005, '#8ccf5a'), 0, -0.36, 0.02), ...krita(-0.27, 0.78, '#a8683c', '#f4e4cc'), ...krita(0.18, 1.22, '#3a3036', '#6a5a5e')].map(rita));
  // Hatthyllan med krokarna: jackor, barnets kappa och hundarnas koppel
  const [k1, k2, k3] = [-0.98, 0.12, 0.95].map((d) => HYLLA + d);
  med(1, [
    pa(lada(3, 0.12, 0.62, '#a5763f'), HYLLA, 4.32, -3.52), pa(lada(2.8, 0.2, 0.1, TRA), HYLLA, 3.72, -3.78), ...[-1.2, 1.2].map((d) => pa(lada(0.1, 0.5, 0.42, TRA), HYLLA + d, 4.05, -3.62)),
    ...vid(k1, 3.62, -3.56, jacka('#3f8f86', '#2c6d68', GRADDE)), ...vid(k2, 3.6, -3.58, jacka('#f28a92', '#d9626f', '#fffaf0'), 0.68),
    pa(lada(0.95, 0.17, 0.46, KORALL), HYLLA - 0.78, 4.47, -3.5), pa(lada(0.9, 0.15, 0.44, GRADDE), HYLLA - 0.76, 4.63, -3.5), pa(lada(0.84, 0.15, 0.42, '#8ccf8a'), HYLLA - 0.8, 4.78, -3.5),
    svarv([[0.02, 0], [0.3, 0], [0.38, 0.36], [0.33, 0.4], [0.02, 0.36]], '#cf9850', 14).translate(HYLLA + 0.6, 4.38, -3.5),
  ]);
  med(tunn, [...[k1, k2, k3, k3 + 0.36].map((x) => pa(boll(0.1, MASSING, 8), x, 3.68, -3.66)), ...vid(k3, 3.62, -3.58, koppel('#2f8fe0', 0.15, 1.15)), ...vid(k3 + 0.36, 3.62, -3.58, koppel('#f2a91e', 0.17, 1.45))]);
  // Skorna på rad, från störst till minst
  med(tunn, [...vid(k1 - 0.1, 0, -3.36, skor('#9a6238', '#4a2f22', 1.3)), ...vid(k1 + 0.78, 0, -3.36, skor('#fffaf0', '#e8b9a0', 1.06, 0.02)), ...vid(k1 + 1.5, 0, -3.36, skor('#f28a92', '#c24d5e', 0.82, 0.3))]);
  // Hundarnas skålar under barnets teckning: en liten blå och en stor gul. Närmare dörren hamnar de bakom hundens huvud och ser ut som en hatt.
  const skal = (f: string, i: string, s: number): G[] => [svarv([[0.02, 0], [0.32, 0], [0.33, 0.05], [0.26, 0.22], [0.2, 0.22], [0.18, 0.14], [0.02, 0.13]], f, 18).scale(s, s, s), pa(cyl(0.2 * s, 0.2 * s, 0.03, i, 14), 0, 0.165 * s, 0)];
  med(tunn, [pa(lada(1.42, 0.05, 0.72, GRADDE), 7.1, 0.03, -3.2), ...vid(6.76, 0.05, -3.2, skal('#2f8fe0', '#bfeaf7', 0.86)), ...vid(7.44, 0.05, -3.2, skal('#f2a91e', '#8a5a34', 1.12))]);
  // Krukväxten i hörnet
  med(1, [svarv([[0.02, 0], [0.42, 0], [0.56, 0.72], [0.62, 0.72], [0.62, 0.86], [0.5, 0.86], [0.46, 0.74], [0.02, 0.72]], '#d9774a', 18).translate(-7.35, 0, -2.75)]);
  med(0.8, Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4, inre = i > 5, g = storblad(inre ? 2.05 : 1.7 - (i % 3) * 0.18, inre ? 0.12 : 0.34, i % 2 ? '#4da63a' : '#5fb84a', [8, 6]).scale(0.72, 1, 1);
    g.deleteAttribute('vaj');
    return g.rotateX(inre ? 0.12 : 0.42).rotateY(a).translate(-7.35 + Math.sin(a) * 0.16, 0.7, -2.75 + Math.cos(a) * 0.16);
  }));
  // Lampornas fästen
  med(tunn, [-1, 1].flatMap((s) => [pa(cyl(0.15, 0.15, 0.08, MASSING, 14), s * LAMPA.x, LAMPA.y - 0.36, -3.8, [P / 2, 0, 0]), ror([[s * LAMPA.x, LAMPA.y - 0.36, -3.78], [s * LAMPA.x, LAMPA.y - 0.46, -3.6], [s * LAMPA.x, LAMPA.y - 0.4, -3.44], [s * LAMPA.x, LAMPA.y - 0.14, LAMPA.z]], 0.036, MASSING, 10, 6)]));
  return ihop(ut);
}

const FARGER = '#include <colorspace_fragment>\n';
/** Skärmarna lyser så länge lamporna är tända, och släcks med samma värde som mörkar hallen. */
const skarm = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { morkt: kvall.morkt },
  vertexShader: 'varying float vH;void main(){vH=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float morkt;varying float vH;void main(){vec3 tand=mix(vec3(1.,.93,.68),vec3(1.,.8,.42),smoothstep(.1,1.,vH)*.6),slackt=vec3(.34,.27,.33)*(.85+.3*vH);gl_FragColor=vec4(mix(tand,slackt,smoothstep(.1,.8,morkt)),1.);\n${FARGER}}`,
});
/** Skenet från lamporna på väggen, och dagsljuset som faller in över golvet när dörren står öppen. */
const sken = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { morkt: kvall.morkt, dorr: kvall.dorr },
  vertexShader: 'attribute float dag;varying vec2 vU;varying float vD;void main(){vU=uv;vD=dag;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float morkt,dorr;varying vec2 vU;varying float vD;void main(){
float lampa=pow(max(0.,1.-length(vU*2.-1.)),2.1)*smoothstep(.25,.95,1.-morkt)*.42,sida=smoothstep(0.,.3,vU.x)*smoothstep(1.,.7,vU.x),in_=pow(vU.y,1.4)*sida*dorr*mix(.2,.34,morkt);
gl_FragColor=vec4(mix(vec3(1.,.74,.42)*lampa,vec3(1.,.93,.72)*in_,vD),1.);\n${FARGER}}`,
});

/** Hallen i öppningen och i spelets sista bild. Hundarnas saker är blå och gula, som allt annat som hör till dem. */
export function hallen(): THREE.Group {
  const g = new THREE.Group(), rum = sak(rummet(), 0), s = [-1, 1];
  rum.children[0].castShadow = false;
  const skarmar = s.map((k) => new THREE.CylinderGeometry(0.17, 0.36, 0.44, 18, 1, true).translate(k * LAMPA.x, LAMPA.y + 0.1, LAMPA.z)), lysande = new THREE.Mesh(ihop(skarmar), skarm);
  const kant = new THREE.Mesh(ihop(skarmar.map((q) => kantad(q.clone()))), kontur(0.03));
  kant.userData.kontur = true;
  const ytor = [...s.map((k) => new THREE.PlaneGeometry(3.4, 3.4).translate(k * LAMPA.x, LAMPA.y + 0.1, -3.83)), new THREE.PlaneGeometry(1, 1, 1, 6).rotateX(-P / 2)];
  // Dagsljuset breder ut sig från tröskeln. Närmast dörren är det starkast.
  const golv = ytor[2].attributes.position, uv = ytor[2].attributes.uv;
  for (let i = 0; i < golv.count; i++) { const f = golv.getZ(i) + 0.5; golv.setXYZ(i, golv.getX(i) * (2.3 + 2.6 * f), 0.062, -3.75 + f * 5.6); uv.setY(i, 1 - f); }
  ytor.forEach((y, i) => y.setAttribute('dag', new THREE.BufferAttribute(new Float32Array(y.attributes.position.count).fill(i === 2 ? 1 : 0), 1)));
  const ljus = new THREE.Mesh(ihop(ytor), sken);
  ljus.renderOrder = 3;
  g.add(rum, sak(sakerna(), 0.03), lysande, kant, ljus);
  return g;
}
