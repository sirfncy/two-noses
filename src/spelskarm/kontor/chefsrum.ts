import * as THREE from 'three';
import { CHEFEN, HORNEN, PEKAREN, UTGANG } from '../../regler/kontor/kattkropp';
import { TEJPEN } from '../../regler/kontor/tassarna';
import { boll, brada, cyl, farga, ihop, lada, malat, malatMaterial, markkontur, pa, piller, prick, ring, ror, sak, svarv, utanSkugga } from '../former';
import { VEMFARG } from '../ringar';
import { dorrblad } from './dorrvy';
import { K, kloss, P, skiva, stall, type G, type V3 } from './form';
import { kronan, LJUS, PALS, RAND, ROSA } from './kattfigur';
import { HALV } from './rum';

/** Chefens rum bakom dörren med låset: parkett, en rund matta, porträtten av kungen själv och klösträdet i hörnet. Allt är stort som hus, för det är kattens. */
const { sin, cos, max } = Math, GULD = '#ffc933', TRA = '#8a4f35', TRALJUS = '#a9683f', Z0 = CHEFEN.z0, Z1 = CHEFEN.z1, MITT = (Z0 + Z1) / 2, LANGD = Z0 - Z1;
/** Garn i nystan: ett klot med varv åt alla håll. */
export function garnboll(r: number, f: string, ljus: string, liten = false): G {
  const n: [number, number] = liten ? [4, 14] : [5, 18];
  const varv = [[0.2, 0.3], [1.1, 0.9], [2.1, -0.7], [0.7, 1.9], [2.7, 2.4], [1.6, -1.6]];
  return ihop([boll(r * 0.95, f, liten ? 12 : 16), ...varv.map(([a, b], i) => pa(ring(r * (0.95 - (i % 2) * 0.03), r * 0.075, i % 2 ? f : ljus, P * 2, n), 0, 0, 0, [a, b, 0])), ...varv.slice(0, 4).map(([a, b]) => pa(ring(r * 0.86, r * 0.07, ljus, P * 2, n), sin(b) * r * 0.36, cos(a) * r * 0.36, sin(a + b) * r * 0.36, [a, b, 0]))]);
}
/** Kungen i guldram. `n` säger hur han poserar. */
function portratt(n: number): G {
  const b = 5.4, h = 6.6, mitt = ['#c8574f', '#3f8f86', '#7a5aa6', '#d9913a'][n % 4], s = [1, 0.8, 1.12, 0.92][n % 4], luta = [0, 0.16, -0.12, 0.08][n % 4];
  const huvud: G[] = [pa(boll(1.35, PALS, 16), 0, 0, 0, [0, 0, 0], [1.12, 0.95, 0.16]), pa(boll(1.7, PALS, 14), 0, -2.1, -0.02, [0, 0, 0], [1.15, 0.8, 0.1]), pa(boll(1.0, LJUS, 12), 0, -2.1, 0.06, [0, 0, 0], [0.9, 0.8, 0.12]), pa(boll(0.55, LJUS, 10), 0, -0.45, 0.14, [0, 0, 0], [1.3, 0.85, 0.2]), pa(boll(0.13, ROSA, 8), 0, -0.24, 0.27, [0, 0, 0], [1.4, 0.8, 0.5])];
  for (const q of [-1, 1]) {
    huvud.push(pa(farga(new THREE.ConeGeometry(0.42, 0.85, 4), PALS), q * 0.95, 1.12, 0, [0, 0, -q * 0.4], [1, 1, 0.3]), pa(boll(0.19, '#2c2440', 10), q * 0.52, 0.16, 0.2, [0, 0, 0], [n === 1 ? 1.3 : 0.7, n === 1 ? 0.25 : 1, 0.4]), pa(brada(0.62, 0.13, 0.06, '#48507c'), q * 0.54, 0.52, 0.22, [0, 0, -q * (n === 2 ? 0.35 : -0.25)]), pa(brada(0.5, 0.16, 0.05, RAND), q * 1.25, -0.1, 0.12));
  }
  huvud.push(pa(ihop(kronan()), 0, 1.12, 0.06, [0, 0, luta], [0.72, 0.72, 0.16]));
  const ram: G[] = [pa(brada(b, h, 0.12, mitt), 0, 0, 0), ...[-1, 1].flatMap((q) => [pa(lada(0.5, h + 0.5, 0.42, GULD, 0.16), (q * b) / 2, 0, 0.08), pa(lada(b + 0.5, 0.5, 0.42, GULD, 0.16), 0, (q * h) / 2, 0.08)]), ...[-1, 1].flatMap((x) => [-1, 1].map((y) => pa(boll(0.42, '#ffe28a', 12), (x * b) / 2, (y * h) / 2, 0.22, [0, 0, 0], [1, 1, 0.6])))];
  // Magen slutar bakom ramen, också på de största porträtten.
  const kung = pa(ihop(huvud), 0, -0.1, 0.14, [0, 0, luta * 0.5], [s, s, 1]), p = kung.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, max(p.getY(i), -h / 2));
  return ihop([...ram, kung]);
}
/** Klösträdet: en påle med rep, tre plattor och en boll som hänger. */
function klostrad(): G {
  const del: G[] = [pa(kloss(3.9, 0.6, 3.9, '#c8574f', 0.2), 0, 0.3, 0), pa(cyl(0.72, 0.72, 11, '#e2bd84', 18), 0, 6, 0)];
  for (let i = 0; i < 15; i++) del.push(pa(ring(0.74, 0.13, i % 2 ? '#d1a566' : '#ecd0a0', P * 2, [4, 17]), 0, 1 + i * 0.36, 0, [P / 2, 0, 0]));
  for (const [y, r, x] of [[6.6, 1.9, 0.5], [11.5, 1.7, -0.2]] as const) del.push(pa(skiva(r, 0.5, '#c8574f', 26), x, y, 0.2), pa(ring(r - 0.1, 0.24, LJUS, P * 2, [7, 28]), x, y + 0.45, 0.2, [P / 2, 0, 0]));
  return ihop([...del, pa(cyl(0.04, 0.04, 1.6, '#fff3e3', 6), 1.9, 5.9, 0.9), pa(boll(0.4, GULD, 14), 1.9, 5, 0.9)]);
}
/** Korgen med reservnystan. */
function garnkorg(): G {
  const del: G[] = [svarv([[1.5, 0], [1.75, 0.5], [1.95, 1.7], [2.05, 1.85], [1.95, 2], [1.7, 1.8], [0, 1.5]], '#c98f52', 26)];
  for (const y of [0.45, 0.95, 1.45]) del.push(pa(ring(1.62 + y * 0.2, 0.1, '#e4b57a', P * 2, [5, 30]), 0, y, 0, [P / 2, 0, 0]));
  for (const [x, y, z, r, a, b] of [[-0.7, 2.1, 0.4, 0.95, '#e86a8a', '#ffb0c2'], [0.8, 2, 0.5, 0.85, '#4fae9a', '#a5e2d2'], [0.1, 2.4, -0.6, 0.95, '#f0b93f', '#ffe08a'], [0.2, 3.1, 0.2, 0.7, '#7f6fc4', '#c0b6f0']] as const) del.push(pa(garnboll(r, a, b), x, y, z, [x, z, 0]));
  return ihop(del);
}
/** Ett fönster med natten utanför: stjärnor och en måne. */
function fonster(s: number): G {
  const del: G[] = [pa(brada(4.6, 8.6, 0.1, '#2b2f63'), 0, 0, 0), pa(farga(new THREE.CircleGeometry(0.95, 24), '#fff0c0'), s * 0.9, 2.2, 0.09)];
  for (let i = 0; i < 11; i++) del.push(pa(boll(0.07 + (i % 3) * 0.03, '#fff6d8', 6), sin(i * 7.3) * 1.9, cos(i * 4.1) * 3.7, 0.07, [0, 0, 0], [1, 1, 0.2]));
  for (const x of [-2.4, 0, 2.4]) del.push(pa(lada(x ? 0.4 : 0.2, 9, 0.3, '#fffaf0', 0.08), x, 0, 0.12));
  for (const y of [-4.4, 0.9, 4.4]) del.push(pa(lada(5.2, y === 0.9 ? 0.2 : 0.4, 0.3, '#fffaf0', 0.08), 0, y, 0.12));
  // Gardinerna är av röd sammet.
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) del.push(pa(cyl(0.3, 0.38, 9.8, i % 2 ? '#a83246' : '#c23f52', 10), q * (2.3 + i * 0.42), -0.2, 0.34));
  del.push(pa(piller(0.14, 8, GULD), 0, 4.95, 0.42, [0, 0, P / 2]));
  return ihop(del);
}
/** Var porträtten hänger längs väggarna, och hur högt lamporna över dem sitter. */
const LAMPZ = [-1007.5, -1017.8, -1028.1], LAMPY = 13.9;
/** Hur starkt var och en av lamporna lyser, räknat från dörren. Slocknar de försvinner ljuset på väggen. */
export const lampornas = { vanster: { value: new THREE.Vector3(1, 1, 1) }, hoger: { value: new THREE.Vector3(1, 1, 1) } };
/** Var lysröret under en lampa sitter. */
export const LAMPPLATS = (s: 1 | -1, nr: 0 | 1 | 2): V3 => [s * (HALV - 1), LAMPY - 0.17, LAMPZ[nr]];
const golvet = malatMaterial('chefsgolv', `
{vec2 w=vRum-vec2(0.,${(Z0 - 19.5).toFixed(1)}),q=mat2(.7071,-.7071,.7071,.7071)*w/2.3;vec2 ruta=floor(q),f=fract(q);float o=mod(ruta.x+ruta.y,2.),s=o<.5?f.x:f.y,l=o<.5?f.y:f.x,n=floor(s*4.);
float ton=h3(vec3(ruta*1.7+n,o)+.5);vec3 tra=mix(vec3(.56,.31,.19),vec3(.72,.44,.27),ton);float k=min(min(fract(s*4.),1.-fract(s*4.))*.25,min(l,1.-l));tra*=mix(.62,1.,smoothstep(.0,.022,k));
float d=length(w/vec2(12.2,10.6)),v=atan(w.x/12.2,w.y/10.6);
tra*=mix(1.06,.66,smoothstep(1.,1.75,d));
vec3 m=mix(vec3(.66,.13,.2),vec3(.74,.19,.25),step(.5,fract(d*9.)));
m=mix(m,vec3(1.,.72,.2),smoothstep(.012,.0,abs(d-.93)-.016)+smoothstep(.012,.0,abs(d-.6)-.01));
// En krans av små kronor.
float a=v*14./6.2832;vec2 c=vec2((fract(a)-.5)*3.6,(d-.765)*11.);float topp=.34+.42*abs(fract(c.x*1.5+.25)-.5)*2.;m=mix(m,vec3(1.,.72,.2),step(abs(c.x),.66)*step(-.42,c.y)*step(c.y,topp-.1));
// Mitten ligger i ljuset, och längs kanten sitter en frans av tjocka trådar.
m*=mix(1.13,.84,smoothstep(.05,1.,d));
diffuseColor.rgb=mix(mix(m,tra,smoothstep(.992,1.,d)),vec3(.97,.84,.6)*mix(.8,1.,fract(v*22.)),smoothstep(.992,.997,d)*(1.-smoothstep(1.02,1.028,d))*smoothstep(.2,.3,abs(fract(v*22.)-.5)+.12));}`);
const tapeten = malatMaterial('chefstapet', `
{float u=vQ.x+vQ.z,b=fract(u/2.4);diffuseColor.rgb*=mix(1.,.9,step(.5,b));vec2 q=vec2(abs(fract(u/2.4+.25)-.5)*2.4,abs(fract(vQ.y/2.6)-.5)*2.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.83,.5),step(q.x*1.5+q.y,.3)*.8);
// Varje porträtt har en lampa av mässing, och ljuset faller ner över väggen. Högst upp är det mörkt.
diffuseColor.rgb*=mix(.9,.6,smoothstep(8.5,17.,vQ.y));
float nr=floor((${(LAMPZ[0] + 5.15).toFixed(2)}-vQ.z)/10.3);vec3 lj=vQ.x>0.?lampH:lampV;float tand=nr<.5?lj.x:nr<1.5?lj.y:lj.z;
float sida=step(abs(abs(vQ.x)-${(HALV - 0.01).toFixed(2)}),.005)*step(abs(vQ.z-(${LAMPZ[1].toFixed(1)})),15.4),z=abs(mod(vQ.z-(${LAMPZ[0].toFixed(1)})+5.15,10.3)-5.15),h=${LAMPY.toFixed(1)}-vQ.y;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.8,.42),.72*tand*sida*(1.-smoothstep(min(h*.3+1.4,3.),min(h*.5+2.6,5.1),z))*smoothstep(-.1,.3,h)*exp(-max(h,0.)*.07));}`, { huvud: 'uniform vec3 lampV,lampH;\n', uniformer: { lampV: lampornas.vanster, lampH: lampornas.hoger } });

/** Allt som står still i rummet. Det ligger i en egen grupp, som bara syns när dörren dit har gått upp. */
/** Lämnar tillbaka det som står fritt på golvet. */
export function chefsrummet(rot: THREE.Group): THREE.Object3D {
  const golv = new THREE.Group(), g = lada(HALV * 2 + 1.5, 1.4, LANGD + 0.4, '#b06a44', 0.1), m = new THREE.Mesh(g, golvet);
  m.receiveShadow = true;
  golv.add(m, markkontur(g, 0.05));
  golv.position.set(0, -0.7, MITT - 0.3);
  rot.add(golv);
  // Väggarna: panel av mörkt trä och tapet ovanför, med dörrhålet i bortre väggen.
  const VAGG = '#dd9d58', v: G[] = [], stort: G[] = [], platt: G[] = [], bak = UTGANG.z - 0.4, sidb = HALV + 0.6 - UTGANG.b / 2;
  for (const s of [-1, 1]) {
    v.push(pa(farga(new THREE.PlaneGeometry(LANGD, 19).rotateY((-s * P) / 2), VAGG), s * (HALV - 0.01), 9.5, MITT), pa(farga(new THREE.PlaneGeometry(sidb, 19), VAGG), s * (UTGANG.b / 2 + sidb / 2), 9.5, bak + 0.36));
    stort.push(pa(brada(0.3, 3.9, LANGD, TRA), s * HALV, 1.95, MITT), pa(lada(0.66, 0.36, LANGD, TRALJUS, 0.08), s * HALV, 4, MITT), pa(lada(0.6, 0.6, LANGD, TRALJUS, 0.08), s * HALV, 0.3, MITT));
    stort.push(pa(brada(sidb, 3.9, 0.6, TRA), s * (UTGANG.b / 2 + sidb / 2), 1.95, bak + 0.2), pa(lada(sidb, 0.36, 0.9, TRALJUS, 0.08), s * (UTGANG.b / 2 + sidb / 2), 4, bak + 0.24), pa(lada(sidb, 0.6, 0.86, TRALJUS, 0.08), s * (UTGANG.b / 2 + sidb / 2), 0.3, bak + 0.24));
    for (let i = 0; i < 7; i++) stort.push(pa(lada(0.12, 2.6, 5, '#7b442d', 0.04), s * (HALV - 0.17), 2.15, Z0 - 4.6 - i * 6.05));
    stort.push(pa(lada(1.05, UTGANG.h + 0.7, 1.1, K.vit, 0.2), s * (UTGANG.b / 2 + 0.52), (UTGANG.h + 0.7) / 2, UTGANG.z - 0.12));
    platt.push(pa(fonster(s), s * 9.3, 10.6, bak + 0.5));
    for (const [i, z] of LAMPZ.entries()) platt.push(pa(portratt(i + (s > 0 ? 2 : 0)), s * (HALV - 0.2), 9.6, z, [0, (-s * P) / 2, 0]), pa(brada(0.5, 0.3, 2.6, GULD), s * (HALV - 0.95), LAMPY, z, [0, 0, s * 0.35]), pa(brada(0.8, 0.12, 0.16, '#c8902a'), s * (HALV - 0.45), LAMPY + 0.1, z));
  }
  stort.push(pa(lada(UTGANG.b + 3, 1.1, 1.3, K.vit, 0.22), 0, UTGANG.h + 0.75, UTGANG.z - 0.1), pa(lada(UTGANG.b + 3.6, 0.34, 1.6, K.vit, 0.12), 0, UTGANG.h + 1.4, UTGANG.z - 0.1), pa(lada(UTGANG.b + 0.2, 0.08, 1.1, '#e9b44c', 0.04), 0, 0.03, UTGANG.z), pa(brada(UTGANG.b + 2, 4.4, 0.7, VAGG), 0, UTGANG.h + 2.9, bak));
  stort.push(stall(klostrad(), HORNEN.klos.x, 0, HORNEN.klos.z), stall(garnkorg(), HORNEN.korg.x, 0, HORNEN.korg.z));
  const vagg = new THREE.Mesh(ihop(v), tapeten);
  vagg.receiveShadow = true;
  // Det som hänger platt mot väggen kastar ingen skugga.
  const fritt = sak(ihop(stort), 0.05);
  rot.add(vagg, fritt, utanSkugga(sak(ihop(platt), 0.05)));
  // Tejpremsorna, med klistret uppåt och en flik som har rullat ihop sig ytterst. Kanten har den hunds färg som ska locka där.
  const tejp: G[] = [];
  TEJPEN.x.forEach((x, i) => {
    const s = i ? 1 : -1, b = TEJPEN.b * 2, d = TEJPEN.d * 2, f = VEMFARG[i ? 'klibb' : 'skall'];
    tejp.push(pa(lada(b, 0.07, d, '#f3dfae', 0.03), x, 0.035, TEJPEN.z), pa(brada(b - 0.3, 0.02, d - 0.5, '#fff4cf'), x, 0.08, TEJPEN.z), pa(ror([[0, 0.05, 0], [0.24, 0.1, 0], [0.34, 0.26, 0], [0.2, 0.36, 0], [0.08, 0.27, 0]].map(([a, y]): V3 => [a * s, y, 0]), 0.045, '#f3dfae', 14, 5), x + s * (TEJPEN.b - 0.05), 0, TEJPEN.z, [0, 0, 0], [1, 1, d / 0.09]));
    for (const q of [-1, 1]) for (let n = 0; n < 8; n++) tejp.push(pa(brada(0.36, 0.02, 0.16, f), x + (n - 3.5) * 0.56, 0.09, TEJPEN.z + q * (TEJPEN.d - 0.14)));
  });
  const remsor = new THREE.Mesh(ihop(tejp), malat);
  remsor.receiveShadow = true;
  rot.add(remsor);
  return fritt.children[0];
}
/** Den allra sista dörren. Origo är gångjärnet. */
export function utgangsdorren() {
  const g = new THREE.Group();
  g.add(sak(dorrblad(), 0.06));
  g.position.set(-UTGANG.b / 2, 0, UTGANG.z);
  return g;
}
/** Chefsstolens fot, som aldrig vrids: fem armar med hjul, och pelaren som fjädern sitter runt. */
export function stolsfoten(): G[] {
  const del: G[] = [pa(cyl(0.34, 0.34, 1.5, K.metall, 16), 0, 0.95, 0), pa(cyl(0.6, 0.75, 0.5, '#4a4460', 18), 0, 0.42, 0)];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * P * 2 + 0.3; del.push(pa(lada(0.42, 0.3, 2.5, '#4a4460', 0.1), sin(a) * 1.25, 0.46, cos(a) * 1.25, [0, a, 0]), pa(cyl(0.3, 0.3, 0.34, '#2f2a42', 14), sin(a) * 2.4, 0.3, cos(a) * 2.4, [0, a, P / 2])); }
  return del;
}
/** Fjädern runt pelaren, en enhet hög. */
export const stolsfjadern = (): G => ror(Array.from({ length: 41 }, (_, i): V3 => { const a = (i / 8) * P * 2; return [cos(a) * 0.62, i / 40, sin(a) * 0.62]; }), 0.1, GULD, 72, 6);
/** Sitsen, ryggen och armstöden: en tron av rött läder med guld. Origo är sitsens mitt, på sitsens höjd. */
export function stolssitsen(): G[] {
  const ROD = '#b83348', MORK = '#8c2438', b = 3.3, del: G[] = [pa(skiva(3, 0.75, ROD, 34), 0, -0.75, 0), pa(ring(2.98, 0.14, GULD, P * 2, [8, 40]), 0, -0.5, 0, [P / 2, 0, 0])];
  const rygg = new THREE.Shape();
  rygg.moveTo(-b, 0).lineTo(-b, 6.6).quadraticCurveTo(-b, 9.4, 0, 9.6).quadraticCurveTo(b, 9.4, b, 6.6).lineTo(b, 0).closePath();
  const ut = (d: number, s: number, f: string, z: number) => pa(farga(new THREE.ExtrudeGeometry(rygg, { depth: d, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 2, curveSegments: 12 }), f), 0, 0.1, z, [0, 0, 0], [s, s, 1]);
  del.push(ut(0.7, 1, GULD, -3.55), ut(0.5, 0.93, ROD, -3.05));
  // Baksidan syns när stolen snurrar: rött tyg i guldram, med kungens krona på.
  const bakpa = (s: THREE.Shape, f: string, z: number, [x, y, k]: V3) => pa(farga(new THREE.ShapeGeometry(s, 8), f), x, y, z, [0, P, 0], [k, k, 1]), krona = new THREE.Shape();
  krona.moveTo(-1.3, 0).lineTo(-1.6, 1.7).lineTo(-0.75, 1).lineTo(0, 2.1).lineTo(0.75, 1).lineTo(1.6, 1.7).lineTo(1.3, 0).closePath();
  del.push(bakpa(rygg, MORK, -3.73, [0, 0.75, 0.86]), bakpa(rygg, ROD, -3.74, [0, 0.95, 0.81]), bakpa(krona, GULD, -3.76, [0, 3.7, 1]), ...[-1.6, 0, 1.6].map((x) => pa(farga(new THREE.CircleGeometry(0.24, 12), '#ffe28a'), x, x ? 5.5 : 5.95, -3.77, [0, P, 0])));
  for (const y of [2.4, 4.6, 6.8]) for (const x of [-1.6, 0, 1.6]) del.push(pa(boll(0.16, GULD, 8), x, y, -2.36));
  for (const x of [-b, b]) del.push(pa(boll(0.55, GULD, 14), x * 0.98, 8.4, -3.1));
  for (const s of [-1, 1]) del.push(pa(piller(0.55, 3.6, MORK), s * 3.35, 2, -0.5, [P / 2, 0, 0]), pa(cyl(0.2, 0.2, 2.1, GULD, 10), s * 3.3, 0.8, 0.6));
  return del;
}
/** Spaken under stolen, från pelaren och ut. Origo är knoppen, och `x`, `z` är vägen dit från pelaren. */
export function stolsspaken(x: number, z: number): G[] {
  const l = Math.hypot(x, z), a = Math.atan2(x, z);
  return [pa(piller(0.13, max(0.1, l - 0.4), K.metall), -x / 2, 0.02, -z / 2, [P / 2, a, 0]), pa(boll(0.44, VEMFARG.klibb, 16), 0, 0, 0), ...[-1, 0, 1].map((q) => prick(new THREE.Vector3(sin(q) * 0.42, 0.1, cos(q) * 0.42), new THREE.Vector3(sin(q), 0.1, cos(q)), 0.09, '#fff6e2'))];
}
/** Laserpekaren: ett rör av metall med en blå knapp, och en kula längst fram som riktar strålen. */
export const pekarroret = (): G[] => [
  pa(cyl(0.5, 0.5, PEKAREN.d - 0.9, '#d6dbe8', 22), 0, 0.5, 0.35, [P / 2, 0, 0]), pa(cyl(0.52, 0.52, 0.5, GULD, 22), 0, 0.5, 2.35, [P / 2, 0, 0]), pa(cyl(0.53, 0.53, 0.24, '#4a4460', 22), 0, 0.5, -1.55, [P / 2, 0, 0]),
  pa(cyl(0.3, 0.36, 0.2, VEMFARG.skall, 18), 0, 1.02, 1.2), pa(cyl(0.2, 0.2, 0.06, '#fff6e2', 14), 0, 1.14, 1.2), ...[-1, 1].map((s) => pa(lada(0.24, 0.3, 3, '#4a4460', 0.08), s * 0.46, 0.15, 0.2)),
];
export const pekarkulan = (): G[] => [boll(0.46, '#4a4460', 18), pa(cyl(0.24, 0.32, 0.4, GULD, 16), 0, 0, -0.4, [P / 2, 0, 0]), pa(cyl(0.18, 0.18, 0.06, '#ff5a52', 14), 0, 0, -0.62, [P / 2, 0, 0])];
