import * as THREE from 'three';
import { boll, cyl, farga, glsl, hud, ihop, lada, malatMaterial, pa, prick, ring, sak, slump, svarv, vattenmaterial } from './former';
import { fonster, gele, klubba, kragror, P, polkapinne, polkaror, Skara, TON, type G, type P3 } from './fabriksform';
import { luckport } from './fabriksintag';
import { mjuk } from './kameravag';
import { sten } from './klippor';

/**
 * Kulisserna i scenen före Godisfabriken: den soliga viken med sandbanken, havet, himlen och fabriken på andra sidan.
 * Vattenytan ligger i y = 0, sandbanken runt origo och fabriken åt -z.
 */
/** Kajen: framkanten, var luckan står, hur högt den ligger och hur högt bandet går. */
export const KAJ = { z: -50, lucka: -54.5, y: 0.2, band: 1 } as const;
/** Skorstenens mynning, där doften kommer ifrån. */
export const SKORSTEN: P3 = [-6.6, 21.6, -66];
/** Sandens höjd över vattnet. */
export const sanden = (x: number, z: number) => { const v = Math.atan2(z - 0.4, x), r = Math.hypot(x / 6.4, (z - 0.4) / 4.6) * (1 + 0.05 * Math.sin(v * 3 + 1) + 0.03 * Math.sin(v * 5)); return Math.max(-1.4, 0.62 * (1 - r * r)); };

/** Havet: turkost och ljusare över sanden, med skum längs stranden och runt ubåten. bat är ubåtens x, z, fart och hur mycket den gungar. */
export function havet(bat: { value: THREE.Vector4 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-P / 2).translate(0, 0, -40), vattenmaterial('vikens-hav', `
vec2 w=vQ.xz;float v0=atan(w.y-.4,w.x),strand=length(vec2(w.x/6.4,(w.y-.4)/4.6))*(1.+.05*sin(v0*3.+1.)+.03*sin(v0*5.));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#45cbc9')},.55);
diffuseColor.rgb=mix(${glsl('#a9efd9')},diffuseColor.rgb,smoothstep(1.02,1.7,strand+.14*n3(vec3(w*.7,tid*.2))));
float slag=.035*sin(tid*1.3)+.05*n3(vec3(w*1.1,tid*.3));
float kant=1.-smoothstep(.0,.035,strand-1.02-slag),svall=(1.-smoothstep(.0,.03,abs(strand-1.2-.05*sin(tid*1.3-.9)-slag)))*smoothstep(.35,.6,n3(vec3(w*1.6,tid*.25)));
vec2 rel=w-bat.xy;float skrov=length(vec2(rel.x/1.18,rel.y/2.55))-1.,bubb=n3(vec3(rel.x*2.4,tid*1.6,rel.y*2.4+tid*bat.z*2.));
float runt=1.-smoothstep(.04,.1,skrov-.16*bubb-.05*bat.w-.05*bat.z);
float vag=1.-smoothstep(.0,.06,abs(skrov-.42-.12*sin(tid*2.6)-.3*bat.w)-.03);
float bakom=rel.y-1.6,plog=abs(abs(rel.x)-(.75+bakom*.3))-(.2+bakom*.05)*(.5+bubb);
float svans=step(0.,bakom)*bat.z*exp(-max(0.,bakom)*.11);
float skum=max(max(kant,svall*.8),max(runt,vag*.55*smoothstep(.4,.6,bubb)));
skum=max(skum,svans*(1.-smoothstep(0.,.1,plog)));
skum=max(skum,svans*.9*(1.-smoothstep(.5,1.,abs(rel.x)))*smoothstep(.42,.55,bubb));
// Skummet längs kajen, på andra sidan.
float kaj=w.y+50.-.3*sin(tid*1.1+w.x*.5)-.5*n3(vec3(w*.9,tid*.3));
skum=max(skum,step(abs(w.x),29.5)*(1.-smoothstep(.0,.12,abs(kaj-.35)-.3)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,1.,.97),clamp(skum,0.,1.)*.95);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#d3f4ee')},smoothstep(60.,215.,length(w-vec2(0.,-20.)))*.85);`, { huvud: 'uniform vec4 bat;\n', uniformer: { bat } }));
  m.frustumCulled = false;
  return m;
}

/** Himlen med sol, moln och öar långt bort, runt hela viken. */
export function himlen() {
  const topp = new THREE.Color('#56b8ea'), mitt = new THREE.Color('#dcf6f0'), c = new THREE.Color(), g: G[] = [];
  const himmel = new THREE.Mesh(farga(new THREE.SphereGeometry(230, 32, 24), (_x, y) => c.copy(mitt).lerp(topp, mjuk(y / 230, 0.02, 0.4))), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  himmel.renderOrder = -1;
  // riktning är i grader åt höger från fabriken, och bredd och höjd i meter på det avståndet.
  const o = (farg: string, avstand: number, riktning: number, bredd: number, h: number, nr: number) => g.push(farga(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-bredd, -2), ...Array.from({ length: 61 }, (_, i) => { const u = i / 30 - 1; return new THREE.Vector2(u * bredd, h * (1 + 0.28 * Math.sin(u * 4.1 + nr) + 0.12 * Math.sin(u * 9.7 + nr * 2)) * Math.cos((u * P) / 2) ** 0.7); }), new THREE.Vector2(bredd, -2)])), farg).translate(0, 0, -avstand).rotateY((-riktning * P) / 180));
  for (const [farg, avstand, riktning, bredd, h, nr] of [
    ['#bfe9dc', 215, -28, 95, 15, 1], ['#a5dfc8', 205, 24, 62, 12, 2], ['#93d6b4', 196, -17, 36, 8, 3], ['#bfe9dc', 214, 84, 90, 14, 4], ['#9adbbf', 204, 66, 42, 9, 5],
    ['#bfe9dc', 214, 152, 110, 13, 6], ['#a5dfc8', 206, 128, 50, 10, 7], ['#9adbbf', 200, 184, 46, 8, 8], ['#bfe9dc', 214, -112, 100, 14, 9], ['#a5dfc8', 204, -84, 48, 10, 10],
  ] as const) o(farg, avstand, riktning, bredd, h, nr);
  // Solen, och moln som bullar.
  g.push(farga(new THREE.CircleGeometry(13, 40), '#fff6c9').translate(74, 78, -200), farga(new THREE.CircleGeometry(9.4, 40), '#fffdf0').translate(74, 78, -199.6));
  for (const [riktning, y, s] of [[-26, 44, 1.2], [-11, 70, 0.9], [10, 48, 1.2], [28, 40, 1], [-42, 74, 1], [40, 68, 1.2], [62, 44, 1.3], [80, 62, 1], [104, 40, 1.2], [126, 56, 1.3], [146, 36, 1], [168, 58, 1.2], [190, 40, 1.1], [214, 60, 1.3], [238, 42, 1], [262, 64, 1.2], [290, 42, 1.1]] as const) for (let k = 0; k < 6; k++) {
    const r = (5.5 - Math.abs(k - 2.4) * 1.3) * s;
    g.push(farga(new THREE.CircleGeometry(r, 26), (_x, q) => (q > -r * 0.35 ? '#ffffff' : '#dceff2')).translate((k - 2.5) * 5.2 * s, y + (k % 2) * 1.8 * s, -198 + k * 0.05).rotateY((-riktning * P) / 180));
  }
  return [himmel, new THREE.Mesh(ihop(g), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))];
}

/** Mattes orange paraply med vita prickar, som står i sanden som ett parasoll. */
function parasoll(): G[] {
  const R = PARASOLL.r, N = 8, S = 8, hojd = (r: number) => 0.92 * Math.sqrt(1 - (r * 0.93) ** 2), mitt = new THREE.Vector3(), n = new THREE.Vector3();
  // Varje våd hänger lite mellan spröten och slutar i en båge. Tyget är en enda form, med ut- och insidan ihop vid kanten.
  const tyg = (r: number, a: number, ner = 0): P3 => { const u = Math.abs(Math.sin((a * N) / 2)), q = r * (1 - 0.1 * u * r * r); return [Math.cos(a) * q * R, hojd(r) - 0.11 * u * r ** 1.5 - ner, Math.sin(a) * q * R]; };
  const rad = (r: number, ner = 0) => Array.from({ length: N * S }, (_, i) => tyg(r, (i / (N * S)) * 2 * P, ner));
  const g: G[] = [farga(hud([...[0.03, 0.4, 0.75, 0.94].map((r) => rad(r, 0.06)), rad(1, 0.045), rad(1.012, 0.012), ...[0.98, 0.86, 0.7, 0.52, 0.34, 0.16, 0.01].map((r) => rad(r))], true, false), (_x, y, _z) => (y < 0.02 ? '#ee8327' : '#f7973a'))];
  for (let i = 0; i < N; i++) for (const [r, u] of [[0.5, 0.5], [0.79, 0.26], [0.79, 0.74]] as const) {
    const a = ((i + u) / N) * 2 * P, [x, y, z] = tyg(r, a), e = 0.04, [x1, y1, z1] = tyg(r + e, a), [x2, y2, z2] = tyg(r, a + e);
    n.set(x2 - x, y2 - y, z2 - z).cross(mitt.set(x1 - x, y1 - y, z1 - z)).normalize();
    g.push(prick(mitt.set(x, y, z).addScaledVector(n, 0.012), n, 0.13, '#fffdf4', 14));
  }
  g.forEach((q) => q.translate(0, PARASOLL.h, 0));
  g.push(pa(cyl(0.045, 0.045, 2.75, '#fff6dc', 9), 0, 1.7, 0), pa(boll(0.09, '#fff6dc', 10), 0, 3.12, 0), pa(ring(0.1, 0.05, '#8a4d24'), 0, 0.42, 0, [P / 2, 0, 0]));
  return g.map((q) => (q.attributes.uv && q.deleteAttribute('uv'), q));
}

/** En sjöstjärna som ligger platt, med prickar på armarna. */
function sjostjarna(r: number, farg: string): G[] {
  const g: G[] = [pa(boll(r * 0.36, farg, 12), 0, 0, 0, [0, 0, 0], [1, 0.42, 1])];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * P;
    g.push(pa(boll(r * 0.5, farg, 10), Math.sin(a) * r * 0.48, -0.01, Math.cos(a) * r * 0.48, [0.12, a, 0], [0.44, 0.3, 1.1]));
    for (const f of [0.36, 0.62]) g.push(pa(boll(r * 0.07, '#fff3dc', 6), Math.sin(a) * r * f, r * (0.17 - f * 0.08), Math.cos(a) * r * f));
  }
  return g;
}
/** En snäcka som en solfjäder. */
const snacka = (r: number, farg: string): G[] => Array.from({ length: 7 }, (_, k) => { const a = (k - 3) * 0.3; return pa(boll(r * 0.5, k % 2 ? '#fffaf0' : farg, 8), Math.sin(a) * r * 0.5, 0, Math.cos(a) * r * 0.5 - r * 0.3, [0.2, a, 0], [0.3, 0.42, 1]); });

/** De runda klipporna: x, z och radie, och parasollets fot. */
export const KLIPPOR = [[-4.9, -1.9, 1, 1, '#cbbfae'], [-5.8, -0.3, 0.62, 4, '#b9ad9d'], [-3.9, -2.8, 0.55, 7, '#d6cbb9'], [4.6, 2.5, 0.6, 9, '#c4b8a6'], [5.4, 1.6, 0.36, 12, '#d6cbb9'], [2.4, -3.3, 0.42, 3, '#b9ad9d']] as const, PARASOLL = { x: -3.75, z: -1.1, r: 1.75, h: 2.15, lut: [0.1, -0.24] } as const;
/** Sanden: små vindkrusningar, korn och ljusa fläckar. */
const sandfarg = malatMaterial('vikens-sand', `
float krus=sin(vQ.z*5.2+vQ.x*1.1+n3(vQ*.9)*7.),korn=n3(vQ*17.),flack=n3(vec3(vQ.x*.6,2.,vQ.z*.8));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.9,.85,.78),smoothstep(.45,.95,krus)*.55*smoothstep(.12,.3,vQ.y));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.82),smoothstep(.55,.75,flack)*.35);
diffuseColor.rgb*=.93+.14*korn;`);
/** Sandbanken: låg och vågig, mörkare där vattnet når, med några runda klippor. */
export function sandbanken() {
  const g = new THREE.Group(), torr = new THREE.Color('#ecd2a0'), blot = new THREE.Color('#c9a273'), c = new THREE.Color();
  const yta = new THREE.PlaneGeometry(18, 13, 108, 78).rotateX(-P / 2), p = yta.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, sanden(p.getX(i), p.getZ(i)));
  yta.computeVertexNormals();
  const mark = new THREE.Mesh(farga(yta, (_x, y) => c.copy(torr).lerp(blot, 1 - mjuk(y, 0.02, 0.15))), sandfarg);
  mark.receiveShadow = true;
  const stenar: G[] = [], sma: G[] = [];
  for (const [x, z, r, n, f] of KLIPPOR) stenar.push(pa(sten(r, n, f), x, Math.max(-0.05, sanden(x, z)) + r * 0.3, z, [0, n, 0], [1.2, 0.82, 1.05]));
  stenar.push(...parasoll().map((q) => q.rotateZ(PARASOLL.lut[1]).rotateX(PARASOLL.lut[0]).translate(PARASOLL.x, sanden(PARASOLL.x, PARASOLL.z) - 0.25, PARASOLL.z)));
  // Det som har spolats iland.
  const lagg = (d: G[], x: number, z: number, vrid: number) => sma.push(...d.map((q) => q.rotateY(vrid).rotateX(0.05 * z).translate(x, sanden(x, z) + 0.05, z)));
  lagg(sjostjarna(0.42, '#ff8d5c'), -2.55, 2.85, 0.4);
  lagg(sjostjarna(0.3, '#f56f8d'), 3.1, 2.7, 1.3);
  lagg(snacka(0.26, '#ffb7a8'), -0.5, 3.1, 0.4);
  lagg(snacka(0.2, '#b9a4ee'), 1.95, 2.9, 2);
  lagg(snacka(0.17, '#e9b8e0'), -1.5, 3.5, 1.2);
  lagg(snacka(0.2, '#ffb7a8'), 3.9, 0.5, 2.8);
  g.add(mark, sak(ihop(stenar), 0.05), sak(ihop(sma), 0.014));
  return g;
}

/** Ett runt hus i mint med karamellrött tak, som en bakelse. Fönstren sitter åt +z. */
function hus(r: number, h: number, tak: number, varv: number, fonstren: readonly (readonly [a: number, y: number, r: number])[], [vagg, rand]: readonly [string, string] = [TON.mint, '#b4ead6']): G[] {
  const lagen = 4, takprofil: [number, number][] = [[r * 0.6, h - 0.1]];
  // Taket är i våningar som spritsad grädde, var och en smalare än den under.
  for (let i = 0; i < lagen; i++) { const f0 = i / lagen, f1 = (i + 1) / lagen, R = (f: number) => r * 1.1 * Math.cos((f * P) / 2.06) ** 0.85; takprofil.push([R(f0) * 0.97, h + f0 * tak], [R(f0) * 1.05, h + (f0 + 0.06) * tak], [R(f0) * 1.02, h + (f0 + 0.14) * tak], [R(f1) * 0.98, h + (f1 - 0.02) * tak]); }
  takprofil.push([0, h + tak]);
  const droppar = Math.round(r * 5);
  return [
    polkaror([[0, -1.4, 0], [0, h, 0]], (f) => r * (1 + 0.05 * Math.sin(f * P)), { farger: [vagg, rand], rander: varv, varv: 0, sidor: varv * 6, steg: h / 5, andar: false }),
    svarv(takprofil, (_x, y) => { const f = (((y - h) / tak) * lagen) % 1; return f < 0.1 ? TON.rodmork : f > 0.42 && f < 0.7 ? '#f26a78' : TON.rod; }, 40),
    // Glasyr under taket, med droppar.
    svarv([[r * 0.96, h - 0.5], [r * 1.09, h - 0.46], [r * 1.15, h - 0.2], [r * 1.12, h + 0.12], [r * 0.9, h + 0.2]], TON.gradde, 40),
    ...Array.from({ length: droppar }, (_, i) => { const a = (i / droppar) * 2 * P, l = 0.3 + slump(i, r) * 0.5; return pa(boll(0.2 + r * 0.02, TON.gradde, 8), Math.sin(a) * r * 1.07, h - 0.45 - l * 0.3, Math.cos(a) * r * 1.07, [0, 0, 0], [1, 1 + l * 1.6, 0.8]); }),
    pa(boll(r * 0.15 + 0.12, TON.gradde, 14), 0, h + tak + r * 0.06, 0),
    ...fonstren.map(([a, y, s]) => fonster(s).translate(0, y, r * 1.045).rotateY(a)),
  ];
}

/** Fabriken på andra sidan viken, med kajen framför. Allt utom luckans remsor och bandet. */
export function fabriken() {
  const g: G[] = [], till = (x: number, z: number, d: G[]) => g.push(...d.map((q) => q.translate(x, 0, z)));
  till(0, -65.4, hus(8, 8.4, 7.4, 11, [[-0.5, 5.2, 1.05], [0.5, 5.2, 1.05], [-1, 4.4, 0.8], [1, 4.4, 0.8]]));
  till(-12.2, -61.6, hus(3.7, 10.4, 5, 7, [[0.1, 8, 0.8], [0.1, 5.2, 0.62], [0.9, 7, 0.6]], ['#ffc9d5', '#fff1ec']));
  till(11.6, -60.6, hus(3.3, 7.2, 4.2, 6, [[-0.1, 5, 0.74], [-0.95, 4.6, 0.56]]));
  till(-20.6, -68, hus(5.2, 5.4, 4.6, 8, [[0.3, 3.4, 0.8], [0.95, 3.4, 0.7]]));
  till(18.6, -66.4, hus(2.7, 13, 3.6, 5, [[-0.3, 10.4, 0.66], [-0.3, 7.6, 0.56]], ['#ffc9d5', '#fff1ec']));
  // Skorstenen: en jättelik polkagris med en vid mynning.
  const [sx, sy, sz] = SKORSTEN;
  till(sx, sz, [polkapinne(sy - 0.6, 1.15, { sidor: 18, steg: 0.7, varv: 0.13, rander: 3 }), svarv([[1.1, sy - 1.7], [1.35, sy - 1.6], [1.7, sy - 0.7], [1.78, sy - 0.15], [1.5, sy], [1.2, sy - 0.2], [1.1, sy - 0.9]], TON.gradde, 26), pa(cyl(1.15, 1.15, 0.1, '#ff9bb3', 20), 0, sy - 0.5, 0)]);
  // Luckan med sin gång in till det stora huset, och rören mellan husen.
  g.push(...luckport().map((q) => q.translate(0, KAJ.y, KAJ.lucka)), polkaror([[0, 1.2, KAJ.lucka - 0.4], [0, 1.2, -59.5]], 3.1, { farger: [TON.mint, '#b4ead6'], rander: 9, varv: 0, sidor: 36, steg: 1.6, andar: false }));
  g.push(kragror([[-8.4, 8.8, -61], [-7.2, 10.6, -61], [-5.4, 10.8, -61.6], [-4.6, 9.6, -62.4]], 0.5, TON.gron, TON.gronmork, { sidor: 11, var_: 2 }), kragror([[8.2, 5.6, -59], [7.6, 7.4, -59.4], [6.2, 7.7, -60], [5, 6.4, -60.6]], 0.42, '#ffcf4d', '#eda92a', { sidor: 11, var_: 2 }), kragror([[-15.6, 3.4, -61], [-17, 4.4, -61.6], [-17.4, 6.6, -63.6], [-17.6, 4.6, -65]], 0.4, '#6fc7dd', '#4aa3bd', { sidor: 10, var_: 2 }));
  // Kajen: en lång tårtbit med glasyr som rinner över kanten.
  const djup = 30, mz = KAJ.z - djup / 2;
  g.push(pa(lada(58, 1.5, djup, '#f3c787', 0.4), 0, KAJ.y - 0.95, mz), pa(lada(58.5, 0.42, djup + 0.5, '#ffd3dc', 0.2), 0, KAJ.y - 0.2, mz));
  for (let i = 0; i < 66; i++) { const x = (i - 32.5) * 0.88, l = slump(i, 3); g.push(pa(boll(0.32, '#ffd3dc', 8), x, KAJ.y - 0.16 - 0.32 * (1 + l * 1.5), KAJ.z + 0.16, [0, 0, 0], [1, 1 + l * 1.5, 0.5])); }
  // En mjuk skumbit att lägga till mot, och det som står på kajen.
  g.push(pa(ihop([-0.85, 0, 0.85].map((x) => pa(boll(0.46, x ? '#fffaf0' : '#ffc1cf', 14), x, 0, 0, [0, 0, 0], [1, 1, 0.75]))), 2.95, 0.42, KAJ.z + 0.42));
  for (const [x, z, r, h, f] of [[-6.2, -52.6, 1, 4.4, [TON.rod, TON.gradde]], [-8, -53.4, 0.8, 3.2, ['#b48cf2', '#fff3c4']], [6.6, -52.8, 1.05, 4, ['#5fc7a2', TON.gradde]], [14.2, -53, 1.2, 5, [TON.rod, TON.gradde]], [-15.6, -53.2, 1.1, 4.8, ['#ff8fab', '#ffe27a']]] as const) g.push(klubba(r, h, f, 4).translate(x, KAJ.y, z));
  for (const [x, z, r, f] of [[5.2, -52.2, 0.8, '#ff8fab'], [9, -52.4, 1.1, '#ffd257'], [-10.6, -52.4, 1.2, '#6fc7dd'], [-18.4, -53, 1.4, '#ff8fab'], [18.6, -53, 1.3, '#b48cf2']] as const) g.push(gele(r, r * 1.35, f, 18).translate(x, KAJ.y, z));
  for (const s of [-1, 1]) g.push(polkaror([[s * 4.5, KAJ.y - 0.2, -53.2], [s * 4.5, 2.4, -53.2], [s * 4.5, 3.8, -53.2], [s * 4.2, 4.4, -53.2], [s * 3.6, 4.6, -53.2], [s * 3.1, 4.3, -53.2]], 0.16, { sidor: 10, varv: 0.6 }), pa(boll(0.34, '#fff3b8', 14), s * 3.04, 3.96, -53.2));
  const m = sak(ihop(g), 0.08);
  m.traverse((o) => (o.frustumCulled = false));
  return m;
}

/** Rosa moln som puffar ur skorstenen, växer och driver bort. */
export function skorstensmoln(scen: THREE.Object3D) {
  const N = 22, TID = 6.4, puffar = new Skara({ rot: scen }, boll(1, '#ffc1d2', 14), N, { kant: 0.05, skugga: false });
  return (t: number) => {
    puffar.borja();
    for (let i = 0; i < N; i++) {
      const u = (((t + 40) / TID + i / N) % 1 + 1) % 1, nr = Math.floor((t + 40) / TID + i / N) * 31 + i, s = (0.5 + slump(nr, 2) * 0.4 + u * 1.9) * mjuk(u, 0, 0.06) * (1 - mjuk(u, 0.72, 1));
      if (s > 0.02) puffar.satt(SKORSTEN[0] + (slump(nr, 1) - 0.5) * 1.1 + u * u * 7, SKORSTEN[1] - 0.3 + u * 8.5, SKORSTEN[2] + (slump(nr, 3) - 0.5) * 1.1 + u * 1.5, [0, i, 0], [s * 1.1, s * 0.9, s]);
    }
    puffar.klar();
  };
}
