import * as THREE from 'three';
import { INST } from '../installningar';
import type { Block } from '../regler/bana';
import type { Fabriken, ReglageLage } from '../regler/fabriken';
import type { Band } from '../regler/banden';
import { framkanten } from '../regler/strand';
import { benform, boll, brada, cyl, farga, glsl, hud, ihop, konturform, lada, malat, malatMaterial, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { fonster, gele, geleform, grupp, karamell, klam, kragror, P, polkapinne, polkaror, Skara, synsVid, TON, virvel, type G, type P3 } from './fabriksform';
import { tassmarke, VEMFARG } from './ringar';
import type { Pensel, Varldsvy } from './varldsvy';
import { Uppstig } from './pilar';

/**
 * Banden i bild: alla går i samma ritanrop, och pilarna på dem visar åt vilket håll de går.
 * Här finns också reglagen, rören som lyser fram till det de driver, löpbandet med korgen och muggarna som går upp längs väggen.
 */
const GUL = VEMFARG.klibb, BLA = VEMFARG.skall;

// ---------- Banden ----------
/** Så stor runda gör bandet i ändarna, och så långt är det mellan pilarna. Det går högst tre pilar förbi i sekunden, även när bandet går som fortast. */
const RULLE = 0.24, PILAR = 3, MAX = 12;
type Slag = 'band' | 'rutsch';
interface Matta { x: number; b: number; fran: [number, number]; till: [number, number]; slag: Slag }
/** Bandets yta, med hur långt in och hur långt åt sidan varje hörn ligger, så att mönstret kan rulla. */
function mattform({ x, b, fran: [z0, y0], till: [z1, y1], slag }: Matta, nr: number): G {
  const L = Math.hypot(z0 - z1, y1 - y0), dz = (z1 - z0) / L, dy = (y1 - y0) / L, halv = b / 2 - 0.13, rader: { s: number; y: number; z: number; ny: number; nz: number }[] = [];
  const pakant = (s: number, a: number) => {
    // a går från 0, rakt ut från ytan, runt till undersidan. Ändarna böjer ner sig runt sina rullar. Bandet kan också gå rakt upp.
    const sida = s <= 0 ? -1 : 1, in_ = klam(s, 0, L), ut = Math.sin(a) * RULLE * sida, upp = (Math.cos(a) - 1) * RULLE;
    rader.push({ s: s + a * RULLE * sida, z: z0 + dz * (in_ + ut) + dy * upp, y: y0 + dy * (in_ + ut) - dz * upp, ny: -dz * Math.cos(a) + dy * Math.sin(a) * sida, nz: dy * Math.cos(a) + dz * Math.sin(a) * sida });
  };
  if (slag === 'band') for (const a of [2.6, 1.7, 0.95, 0.4]) pakant(0, a);
  const n = Math.ceil(L / 1.1);
  for (let i = 0; i <= n; i++) pakant((L * i) / n, 0);
  if (slag === 'band') for (const a of [0.4, 0.95, 1.7, 2.6]) pakant(L, a);
  const tvars = 8, p: number[] = [], normal: number[] = [], langs: number[] = [], index: number[] = [];
  for (const q of rader) for (let j = 0; j <= tvars; j++) {
    const u = ((j / tvars) * 2 - 1) * halv;
    p.push(x + u, q.y - dz * 0.012 + (slag === 'rutsch' ? (u / halv) ** 4 * 0.12 : 0), q.z + dy * 0.012);
    normal.push(0, q.ny, q.nz);
    langs.push(q.s, u, halv, slag === 'band' ? 0 : 1);
  }
  for (let i = 0; i < rader.length - 1; i++) for (let j = 0; j < tvars; j++) { const a = i * (tvars + 1) + j, c = a + tvars + 1; index.push(a, a + 1, c, c, a + 1, c + 1); }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)).setAttribute('langs', new THREE.Float32BufferAttribute(langs, 4)).setAttribute('nr', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3).fill(nr), 1));
  return farga(g, '#fff');
}
/** Allt som rullar delar på ett material. `gatt` är hur långt det har rullat och `hall` åt vilket håll pilarna pekar, från -1 till 1. */
const rullfarg = (uniformer: Record<string, { value: number[] }>) => malatMaterial('fabriksband', `
float s=vLangs.x-vRull.x,h=vRull.y,u=vLangs.y,halv=vLangs.z;
float q0=s/${PILAR.toFixed(2)}+abs(u)*.34*h,aa=fwidth(q0)*1.2+.004,q=fract(q0);
float pil=smoothstep(.1-aa,.1+aa,q)*(1.-smoothstep(.342-aa,.342+aa,q))*(1.-smoothstep(halv-.36,halv-.31,abs(u)));
float rib=smoothstep(.32,.5,abs(fract(s*${(8 / PILAR).toFixed(6)})-.5));
vec3 band=mix(${glsl(TON.plommon)},${glsl('#5b5366')},rib);
vec3 mot=mix(${glsl('#ff8fa6')},${glsl('#fff3dc')},smoothstep(-.5,-.05,h)),med=mix(${glsl('#fff3dc')},${glsl('#8df0bb')},smoothstep(.05,.5,h));
band=mix(band,h<0.?mot:med,pil);
if(vLangs.w>.5){
// Rutschkanan: jordgubbssås som rinner i breda vågor.
float v=s*.9+sin(u*1.7+s*.35)*.5,w=n3(vec3(u*1.3,s*.55,2.));
band=mix(${glsl('#ff86a1')},${glsl('#ffb0c1')},smoothstep(.42,.5,w));
band=mix(band,${glsl('#fff2f0')},smoothstep(.8,.88,sin(v*3.2)*.5+.5)*.8);
band=mix(band,${glsl('#ea5b7c')},smoothstep(halv-.5,halv-.1,abs(u))*.7);
}
diffuseColor.rgb=band;`, {
  huvud: 'varying vec4 vLangs;varying vec2 vRull;\n', uniformer,
  horn: [`attribute vec4 langs;attribute float nr;uniform float gatt[${MAX}],hall[${MAX}];varying vec4 vLangs;varying vec2 vRull;\n`, 'vLangs=langs;int bnr=int(nr+.5);vRull=vec2(gatt[bnr],hall[bnr]);\n'],
});

/** Det som ligger på banden: karameller, geléfigurer och hundkex. De följer med runt, och rullar undan för hundarna. */
interface Gods { band: number; s: number; u: number; undan: number; fart: number; hopp: number; sort: number; vrid: number }

/** Ställningen under ett band: röda kanter, rullar i ändarna och vita ben ner i skummet. */
function stallning({ x, b, fran: [z0, y0], till: [z1, y1], slag }: Matta): G[] {
  const L = Math.hypot(z0 - z1, y1 - y0), ut: G[] = [], y = (z: number) => y0 + ((y1 - y0) * (z0 - z)) / (z0 - z1), lut = Math.atan2(y1 - y0, z0 - z1);
  for (const s of [-1, 1]) {
    const kx = x + s * (b / 2 - 0.02);
    if (slag === 'rutsch') {
      ut.push(polkaror([[kx, y0 + 0.12, z0 - 0.3], [kx, y0 + 0.3, z0 - 1.2], [kx, y(z1 + 1.3) + 0.34, z1 + 1.3], [kx, y1 + 0.16, z1 + 0.35]], 0.24, { sidor: 12, varv: 0.3 }));
      continue;
    }
    // Kanten är en rund list, och under den sitter sidan med rullarnas nav.
    ut.push(ror([[kx, y0 - 0.03, z0 - 0.06], [kx, y1 - 0.03, z1 + 0.06]], 0.15, TON.rod, 2, 10), pa(boll(0.15, TON.rod, 10), kx, y0 - 0.03, z0 - 0.06), pa(boll(0.15, TON.rod, 10), kx, y1 - 0.03, z1 + 0.06));
    const n = Math.max(3, Math.round(L / 1.35));
    ut.push(pa(cyl(1, 1, L - 0.2, TON.rodmork, 4).rotateY(P / 4), kx - s * 0.03, (y0 + y1) / 2 - 0.27, (z0 + z1) / 2, [-P / 2 + lut, 0, 0], [0.055, 1, 0.3]));
    for (let i = 0; i <= n; i++) { const z = z0 - 0.35 - ((z0 - z1 - 0.7) * i) / n; ut.push(pa(cyl(0.13, 0.13, 0.1, i % 2 ? TON.gradde : '#ffc9d3', 12), kx + s * 0.04, y(z) - 0.27, z, [0, 0, P / 2])); }
  }
  const ben = Math.max(1, Math.round(L / 4.4));
  for (let i = 0; i < ben; i++) {
    const z = z0 - (L * Math.cos(lut) * (i + 0.5)) / ben, topp = y(z) - 0.4;
    for (const s of [-1, 1]) ut.push(pa(cyl(0.13, 0.17, topp + 1.7, TON.gradde, 10), x + s * (b / 2 - 0.34), (topp - 1.7) / 2, z));
    ut.push(pa(cyl(0.09, 0.09, b - 0.7, '#ffd3dc', 8), x, topp - 0.2, z, [0, 0, P / 2]));
    if (topp > 1) ut.push(ror([[x - b / 2 + 0.4, 0, z], [x, topp * 0.55, z], [x + b / 2 - 0.4, 0, z]], 0.07, '#ffd3dc', 8, 7));
  }
  return ut;
}

/** Hjulen på sidan av banden snurrar när bandet går. */
const hjulform = () => virvel(0.52, 0.2, { rander: 3, vrid: 1.4 }).rotateY(P / 2);
/** Ett ensamt band som någon annan rullar: det som tar hundarna in i fabriken. */
export function ettBand(m: Omit<Matta, 'slag'>) {
  const u = { gatt: { value: new Array<number>(MAX).fill(0) }, hall: { value: new Array<number>(MAX).fill(1) } }, hel: Matta = { ...m, slag: 'band' }, yta = new THREE.Mesh(mattform(hel, 0), rullfarg(u)), g = new THREE.Group();
  yta.receiveShadow = true;
  g.add(yta, sak(ihop(stallning(hel)), 0.05));
  const hjul = new Skara({ rot: g }, hjulform(), 4, { kant: 0.035 });
  return {
    g,
    rulla: (gatt: number) => {
      u.gatt.value[0] = gatt % (PILAR * 60);
      hjul.borja();
      for (const s of [-1, 1]) for (const [z, y] of [m.fran, m.till]) hjul.satt(m.x + s * (m.b / 2 + 0.2), y - 0.28, z + (z === m.fran[0] ? -0.5 : 0.5), [-gatt / 0.5, 0, 0]);
      hjul.klar();
    },
  };
}

/** Glasyrmaskinen: en rund, glad maskin som står grensle över bandet. Godiset ryms under den, men ingen hund. */
function bommaskin(x: number, z: number, b: number, nr: number): G[] {
  const h = 1.75, r = b / 2 + 0.24, f = nr % 2 ? ['#8fdcc0', '#6fcaa9'] : ['#c5a4f5', '#a986e6'];
  // Kroppen är som en geléhjälm med en låg springa längst ner.
  const kropp = farga(new THREE.SphereGeometry(1, 26, 14, 0, 2 * P, 0, P / 2).scale(r, h, 0.78).translate(0, 0.62, 0), (_x, y) => (y > 0.62 + h * 0.52 ? '#fff8ec' : y > 0.62 + h * 0.46 ? '#ffd3dc' : f[0]));
  const oga = (s: number) => [pa(boll(0.25, '#fffdf4', 14), s * 0.4, 1.32, 0.63, [-0.25, 0, 0], [1, 1.12, 0.4]), pa(boll(0.12, '#2b1c29', 10), s * 0.38, 1.3, 0.74, [-0.25, 0, 0], [1, 1.15, 0.4])];
  return [
    kropp, pa(cyl(1, 1, 0.24, f[1], 26), 0, 0.6, 0, [0, 0, 0], [r * 1.04, 1, 0.84]), ...oga(1), ...oga(-1),
    ror([[-0.24, 0.95, 0.76], [0, 0.86, 0.79], [0.24, 0.95, 0.76]], 0.035, '#2b1c29', 8, 6), pa(boll(0.2, TON.rod, 12), 0, 0.62 + h + 0.12, 0),
    // Glasyr som rinner längs kanten.
    ...Array.from({ length: 7 }, (_, i) => { const a = -1.15 + i * 0.383, q = 0.16 + slump(i, nr) * 0.2; return pa(boll(0.15, '#fff8ec', 8), Math.sin(a) * r * 0.86, 0.62 + h * 0.5 - q * 0.4, Math.cos(a) * 0.7, [0, 0, 0], [1, 1.2 + q * 3, 0.7]); }),
    ...[-1, 1].map((s) => pa(cyl(0.16, 0.2, 2.4, TON.gradde, 10), s * r * 0.98, -0.55, 0)),
  ].map((g) => g.translate(x, 0, z));
}

/** Ritar alla band som en enda yta, med ställningar, gods och hjul som snurrar när de går. */
export function bandvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const lop = f.data.lopband, alla: Matta[] = f.data.band.map(({ x, b, fran, till, vem }) => ({ x, b, fran, till, slag: vem ? 'band' : 'rutsch' }));
  const LOP = alla.length;
  alla.push({ x: lop.x, b: lop.b, fran: [lop.z + lop.l / 2, 0.16], till: [lop.z - lop.l / 2, 0.16], slag: 'band' });
  // Muggarna sitter på ett band som går rakt upp längs väggen.
  alla.push({ x: f.data.skopor.x, b: 2.3, fran: [f.data.skopor.z + 0.34, -1.1], till: [f.data.skopor.z + 0.34, 3.7], slag: 'band' });
  const u = { gatt: { value: new Array<number>(MAX).fill(0) }, hall: { value: new Array<number>(MAX).fill(1) } };
  const yta = new THREE.Mesh(ihop(alla.map(mattform)), rullfarg(u));
  yta.receiveShadow = true;
  yta.frustumCulled = false;
  vy.rot.add(yta);
  f.data.band.forEach((b, i) => {
    pensel.stort((b.fran[0] + b.till[0]) / 2, ...stallning(alla[i]));
    if (b.bom !== undefined) pensel.stort(b.bom, ...bommaskin(b.x, b.bom, b.b, i));
  });
  const hjul = new Skara(vy, hjulform(), 14, { kant: 0.035 });
  const gods: Gods[] = [], sorter = [karamell(0.27, [TON.rosamork, '#ffd3df']), pa(geleform('stjarna', 0.42, 0.42), 0, 0.2, 0, [-P / 2 + 0.25, 0, 0]), pa(benform('#d08a4c'), 0, 0.17, 0, [-P / 2, 0, 0], [0.8, 0.8, 0.8]), pa(gele(0.34, 0.4, '#b48cf2', 14), 0, 0, 0)];
  const varor = sorter.map((g) => new Skara(vy, g, 9, { kant: 0.03 }));
  f.data.band.forEach((b, i) => {
    // På bandet där det droppar klibb ligger inget annat.
    if (!b.vem || b.id === f.data.socker.dropp.band) return;
    const L = b.fran[0] - b.till[0], n = Math.round(L / 3.1);
    for (let k = 0; k < n; k++) gods.push({ band: i, s: ((k + slump(k, i) * 0.4) * L) / n, u: (slump(k, i + 5) - 0.5) * (b.b - 1.5), undan: 0, fart: 0, hopp: 0, sort: (k + i) % 4, vrid: slump(k, 9) * 6 });
  });
  const langd = (b: Band) => Math.hypot(b.fran[0] - b.till[0], b.till[1] - b.fran[1]);
  vy.uppdatera.push((_t, dt) => {
    const { lage } = f.band;
    lage.forEach((q, i) => {
      u.gatt.value[i] = q.gatt % (PILAR * 60);
      u.hall.value[i] = klam(q.fart / 2.2, -1, 1);
    });
    u.gatt.value[LOP] = f.lopband.gatt % (PILAR * 60);
    u.hall.value[LOP] = 1;
    u.gatt.value[LOP + 1] = f.skopor.gatt % (PILAR * 60);
    u.hall.value[LOP + 1] = klam(f.skopor.fart / 1.4, -1, 1);
    hjul.borja();
    for (const q of varor) q.borja();
    lage.forEach(({ b, gatt }) => {
      if (!b.vem || !synsVid(vy, (b.fran[0] + b.till[0]) / 2, 50, 18)) return;
      const s = b.x > 0 ? -1 : 1;
      for (const [z, y] of [b.fran, b.till]) if (y === 0 || b.fran[1] > 0) hjul.satt(b.x + s * (b.b / 2 + 0.2), y - 0.28, z + (z === b.fran[0] ? -0.5 : 0.5), [-gatt / 0.5, 0, 0]);
    });
    if (synsVid(vy, lop.z)) hjul.satt(lop.x + lop.b / 2 + 0.2, 0.4, lop.z - lop.l / 2 + 0.55, [-f.lopband.gatt / 0.5, 0, 0], 0.8);
    for (const g of gods) {
      const { b, gatt } = lage[g.band];
      if (!synsVid(vy, (b.fran[0] + b.till[0]) / 2, 46, 20)) continue;
      const L = langd(b) + 0.7, s = (((g.s + gatt) % L) + L) % L - 0.35, fram = s / langd(b), z = b.fran[0] + (b.till[0] - b.fran[0]) * fram, y = b.fran[1] + (b.till[1] - b.fran[1]) * fram;
      // Kommer en hund nära skuttar biten åt sidan.
      for (const h of vy.v.hundar) {
        const dx = b.x + g.u + g.undan - h.x, dz = z - h.z;
        if (Math.hypot(dx, dz) < 0.85 && Math.abs(h.y - y) < 1 && g.hopp <= 0) (g.fart = (dx < 0 ? -1 : 1) * 4.2), (g.hopp = 1);
      }
      g.undan += g.fart * dt;
      const max = b.b / 2 - 0.45;
      if (Math.abs(g.u + g.undan) > max) (g.undan = Math.sign(g.u + g.undan) * max - g.u), (g.fart *= -0.4);
      g.fart *= Math.exp(-dt * 4);
      g.hopp = Math.max(0, g.hopp - dt * 2.4);
      // I ändarna följer den med runt rullen och ner i springan mot golvet.
      const kant = Math.min(s, langd(b) - s), ner = kant < 0.12 ? klam((0.12 - kant) / 0.47) : 0;
      varor[g.sort].satt(b.x + g.u + g.undan, y + (g.sort === 0 ? 0.27 : 0.02) - ner * 0.35 + Math.sin(g.hopp * P) * 0.4, z, [Math.atan2(b.till[1] - b.fran[1], b.fran[0] - b.till[0]) + g.hopp * 6, g.vrid + g.undan, g.sort === 0 ? g.undan * 3 : 0], 1 - ner * 0.85);
    }
    hjul.klar();
    for (const q of varor) q.klar();
  });
}

// ---------- Reglagen ----------
/** Rören från reglagen: mörka när det är stilla, och med ljusa streck som springer fram till det de driver när det går. */
const rorfarg = (uniformer: Record<string, { value: number[] }>) => malatMaterial('fabriksror', `
float gar=vPa,s0=vLangs2*.48-tid*1.8,aa=fwidth(s0)+.004,s=fract(s0);
float rusar=smoothstep(.12-aa,.12+aa,s)*(1.-smoothstep(.52-aa,.52+aa,s));
diffuseColor.rgb=mix(diffuseColor.rgb*.78,diffuseColor.rgb*1.12,gar);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.98,.86),rusar*gar*.95);`, {
  huvud: 'varying float vLangs2,vPa;\n', uniformer,
  horn: ['attribute float langs2,nr;uniform float pa[16];varying float vLangs2,vPa;\n', 'vLangs2=langs2;vPa=pa[int(nr+.5)];\n'],
});
const ledning = (vag: P3[], nr: number, farg: string): G => {
  const kurva = new THREE.CatmullRomCurve3(vag.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.3), L = kurva.getLength(), n = Math.max(6, Math.ceil(L / 0.3)), g = new THREE.TubeGeometry(kurva, n, 0.13, 9), uv = g.attributes.uv, antal = uv.count;
  g.setAttribute('langs2', new THREE.Float32BufferAttribute(Float32Array.from({ length: antal }, (_, i) => uv.getX(i) * L), 1)).setAttribute('nr', new THREE.Float32BufferAttribute(new Float32Array(antal).fill(nr), 1));
  return farga(g, farg);
};

/** Spakens handtag: en polkagriskäpp med en gul kula. Origo är leden. */
const handtag = () => ihop([polkapinne(1.42, 0.12, { farger: [GUL, TON.gradde], rander: 2, sidor: 12, steg: 0.16, varv: 0.7 }), pa(boll(0.31, (_x, y) => (y > 0.12 ? '#ffd277' : GUL), 18), 0, 1.58, 0), pa(ring(0.15, 0.055, TON.gradde), 0, 1.3, 0, [P / 2, 0, 0])]);
/** Tratten som lyssnar: en blå klocka på en böjd hals. Origo är nere vid foten och öppningen tittar mot kameran. */
const trattform = () => ihop([
  ror([[0, 0, 0], [0, 0.5, -0.06], [0, 0.92, -0.12], [0, 1.18, 0.04], [0, 1.26, 0.22]], 0.13, TON.gradde, 18, 10),
  pa(svarv([[0.12, 0], [0.16, 0.12], [0.26, 0.28], [0.46, 0.42], [0.7, 0.5], [0.74, 0.53], [0.72, 0.56], [0.44, 0.46], [0.22, 0.3], [0.05, 0.16]], (x, y, z) => (Math.hypot(x, z) > 0.66 ? TON.gradde : y > 0.55 || Math.hypot(x, z) > 0.6 ? '#57a8ee' : BLA), 26), 0, 1.24, 0.16, [P / 2 - 0.22, 0, 0]),
  pa(boll(0.13, '#fff3c0', 10), 0, 1.33, 0.44),
]);
/** Foten under ett reglage: en rund gelébit i hundens färg med en ljus krage. */
const fot = (farg: string, ljus: string): G[] => [svarv([[0, 0], [0.62, 0], [0.64, 0.08], [0.52, 0.2], [0, 0.2]], TON.gradde, 24), svarv([[0, 0.16], [0.46, 0.16], [0.46, 0.34], [0.34, 0.48], [0, 0.5]], (_x, y) => (y > 0.4 ? ljus : farg), 22)];

/** Är det som reglaget driver redan klart, och behövs det just nu? */
function lage(f: Fabriken, till: string): { klart: boolean; nu: boolean } {
  const band = f.band.lage.find((q) => (q.b.grupp ?? q.b.id) === till);
  if (band) return { klart: band.klar, nu: true };
  if (till === 'skopor') return { klart: f.skopor.klar, nu: true };
  if (till.startsWith('kran')) { const n = +till.at(-1)! - 1; return { klart: f.klo.klar || f.klo.kula.nr > n, nu: f.klo.kula.nr === n && f.klo.over }; }
  if (till.startsWith('lak')) { const n = +till.at(-1)! - 1; return { klart: f.lakritsen.ute[n] > 0, nu: f.lakritsen.over(n, f.v.hundar[f.lakritsen.E]) }; }
  if (till === 'ballongen') return { klart: f.ballongen.knapp, nu: f.ballongen.vem !== null && f.ballongen.dallrar <= 0 };
  if (till === 'bytet') return { klart: f.krafter.klar[0], nu: true };
  if (till === 'mattan') return { klart: f.snodden.klar, nu: f.snodden.sedan > 0 };
  return { klart: f.sprits.klar, nu: f.sprits.fyllt.every((q) => q >= 1) };
}
/** Vägen från ett reglage ända in i det som det driver. Sista punkten är kontakten, som sitter fast i kanten på bandet, rälsen, hissen eller mattan. */
const VAG: Record<string, P3[]> = {
  's-band1': [[4.2, 0.1, -11.4], [3.75, 0.11, -12.6], [3.1, 0.11, -13.3], [2.36, 0.1, -13.72]], 't-band1': [[-4.2, 0.1, -28], [-3.75, 0.11, -26.6], [-3.1, 0.11, -25.8], [-2.36, 0.1, -25.3]],
  's-upp1': [[-1, 0.1, -56.4], [2.2, 0.1, -57.2], [3.3, 0.11, -58], [3.95, 0.14, -58.75]], 't-ner1': [[8.1, 2.7, -72.4], [5.6, 2.7, -71.6], [2.9, 2.72, -70.6], [0.8, 1.5, -69.4], [-1.8, 0.2, -68.3], [-3.72, -0.05, -67.7]],
  's-upp2': [[-8.1, 0.1, -71.4], [-4.8, 0.1, -70.4], [-2.9, 0.12, -70.6], [-0.4, 0.9, -72], [2.4, 2.1, -74.4], [4.02, 2.5, -75]], 't-ner2': [[8.1, 2.7, -87.4], [5.4, 2.7, -87.8], [2.9, 2.72, -87.6], [0.6, 1.6, -87.2], [-1.4, 0.2, -87.8], [-2.72, -0.05, -88]],
  't-skopor': [[3.6, 3.1, -103.4], [3, 3.1, -102.8], [2.3, 3.14, -102.4], [1.72, 3.24, -102.25]], 's-kran1': [[-3.2, 1.6, -157.9], [-1.4, 1.6, -158.4], [1, 1.6, -158.1], [2.05, 1.62, -158.1], [3.5, 0.86, -158.4], [5.2, 0.62, -158.8], [6.6, 0.9, -159.1], [7.62, 1.22, -159.3]],
  's-kran2': [[2.6, 0.1, -171.6], [4, 0.1, -170.3], [5.4, 0.1, -168.8], [6.6, 0.14, -167.9], [7.6, 0.3, -167.5]], 't-rus': [[-3.6, 0.1, -292.4], [-3.45, 0.11, -291.5], [-3, 0.11, -290.8], [-2.36, 0.1, -290.3]], 't-mattan': [[3.4, 0.1, -394], [3.1, 0.1, -393.3], [2.6, 0.12, -392.8], [2.08, 0.16, -392.5]],
  't-lak1': [[-2.3, 3.1, -124.6], [-2.7, 3.1, -123.4], [-3, 3.1, -122.5], [-3.28, 3.4, -121.9]], 't-lak2': [[0, 3.1, -140.4], [0.9, 3.1, -139.3], [1.5, 3.1, -138], [1.72, 3.4, -137]],
  's-ballong': [[0.9, 0.1, -190.6], [0.6, 0.11, -191.2], [0.1, 0.11, -191.4], [-0.5, 0.2, -191.4]],
  's-bytet': [[2.9, 0.1, -213.4], [3.1, 0.11, -212.4], [2.8, 0.11, -211.4], [2.42, 0.3, -210.75]],
  't-hissen': [[4.4, 3.1, -236.4], [1.5, 3.1, -235], [-2.4, 3.1, -234.2], [-4.9, 3.12, -233.7], [-5.6, 3.16, -233.1], [-5.8, 2.9, -232.62], [-5.86, 1.7, -232.55], [-5.95, 0.42, -232.4], [-6.25, 0.1, -231.4], [-6.9, 0.1, -229.2], [-7.3, 0.12, -227.2]],
};
/** Kontakten i änden av en ledning: en ljus propp med en ring i hundens färg, vänd längs ledningens sista bit. */
const kontakt = (vag: P3[], farg: string): G[] => {
  const slut = new THREE.Vector3(...vag.at(-1)!), hit = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), slut.clone().sub(new THREE.Vector3(...vag.at(-2)!)).normalize());
  return [svarv([[0.12, -0.3], [0.2, -0.3], [0.25, -0.24], [0.25, 0.04], [0.32, 0.08], [0.32, 0.26], [0.24, 0.3], [0, 0.3]], TON.gradde, 18), pa(ring(0.26, 0.055, farg), 0, -0.1, 0, [P / 2, 0, 0])].map((g) => g.applyQuaternion(hit).translate(slut.x, slut.y, slut.z));
};

export function reglagevy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const spakar = f.reglage.filter((q) => q.r.typ === 'spak'), trattar = f.reglage.filter((q) => q.r.typ === 'tratt'), pa_ = { pa: { value: new Array<number>(16).fill(0) } };
  const ledningar = sak(ihop(f.reglage.map(({ r }, i) => ledning(VAG[r.id], i, r.typ === 'spak' ? GUL : BLA))), 0.035, rorfarg(pa_));
  ledningar.traverse((g) => (g.frustumCulled = false));
  vy.rot.add(ledningar);
  for (const { r } of f.reglage) pensel.stort(VAG[r.id].at(-1)![2], ...kontakt(VAG[r.id], r.typ === 'spak' ? GUL : BLA));
  for (const { r } of f.reglage) pensel.stort(r.z, ...fot(r.typ === 'spak' ? GUL : BLA, r.typ === 'spak' ? '#ffd277' : '#7dbdf5').map((g) => g.translate(r.x, r.y, r.z)));
  const pinnar = new Skara(vy, handtag(), spakar.length), klockor = new Skara(vy, trattform(), trattar.length, { farger: true });
  const nu = f.reglage.map((q) => ({ q, lut: -0.42, fart: 0, res: 0, lust: 0, krets: vy.ring(1.12, q.r.typ === 'spak' ? 'klibb' : 'skall', q.r.typ === 'spak' ? 'hall' : 'klick', q.r.x, q.r.y + 0.05, q.r.z) }));
  for (const n of nu) if (n.q.r.typ === 'spak') vy.grepp.set(n.q.r.id, () => ({ p: [n.q.r.x, n.q.r.y + 0.4 + Math.cos(n.lut) * 0.78, n.q.r.z + Math.sin(n.lut) * 0.78], r: 0.16, ut: 0.72 }));
  const vit = new THREE.Color('#ffffff'), blek = new THREE.Color('#a9a3b3'), ton = new THREE.Color();
  const haller = (q: ReglageLage) => vy.v.hundar.some((h) => h.fast === q.r.id);
  vy.uppdatera.push((t, dt) => {
    pinnar.borja();
    klockor.borja();
    nu.forEach((n, i) => {
      const { q } = n, { r } = q, { klart, nu: behovs } = lage(f, r.till), spak = r.typ === 'spak', pa = q.pa || klart;
      pa_.pa.value[i] += ((q.pa ? 1 : klart ? 0.35 : 0) - pa_.pa.value[i]) * Math.min(1, dt * 7);
      if (!synsVid(vy, r.z)) return;
      const nara = !klart && behovs && vy.lockar(r.x, r.z, spak ? 2.6 : INST.forma.radie, (k) => k.formaga === (spak ? 'klibb' : 'skall'));
      n.lust += ((nara && !q.pa ? 1 : 0) - n.lust) * Math.min(1, dt * 5);
      n.krets.rita(t, dt, { visa: !klart && behovs && !vy.film, nara, haller: spak && haller(q) });
      if (spak) {
        // Spaken lutar bort från hunden och fälls ner mot den som drar, med lite fjädring.
        n.fart += ((haller(q) ? 0.5 : klart ? 0.42 : -0.42) - n.lut) * 130 * dt;
        n.fart *= Math.exp(-dt * 10);
        n.lut += n.fart * dt;
        pinnar.satt(r.x, r.y + 0.4, r.z, [n.lut + n.lust * Math.sin(t * 5) * 0.07 + (haller(q) ? Math.sin(t * 24) * 0.008 : 0), 0, 0]);
        return;
      }
      // Tratten lyssnar medan den går. När tiden snart är slut sjunker den ihop i tre steg och bleknar.
      const tid = r.tid ?? INST.fabrik.band.tid, slut = Math.min(3, tid * 0.45), kvar = klart ? 1 : q.kvar <= 0 ? 0 : q.kvar > slut ? 1 : Math.ceil((q.kvar / slut) * 3) / 3 - 0.18;
      n.fart += (kvar - n.res) * 150 * dt;
      n.fart *= Math.exp(-dt * 11);
      n.res += n.fart * dt;
      const res = n.res, puls = pa && !klart ? Math.sin(t * 15) * 0.045 * klam(res) : 0;
      klockor.satt(r.x, r.y + 0.42, r.z, [0.3 - res * 0.3 + n.lust * Math.sin(t * 5) * 0.06, n.lust * Math.sin(t * 2.5) * 0.16, 0], [1 + puls, 0.8 + res * 0.2 + n.lust * 0.03 - puls, 1 + puls], ton.lerpColors(blek, vit, klam(0.62 + res * 0.38)));
    });
    pinnar.klar();
    klockor.klar();
  });
}

// ---------- Att hoppa upp i något ----------
/** Märket på marken och knappen i luften där den ena ska hoppa upp i något. plats är null när det inte går just nu. */
export function hoppain(vy: Varldsvy, vem: 'skall' | 'klibb', y: number, z: number, id: string, plats: () => readonly [number, number] | null, d = 8) {
  const g = grupp(vy, 0, y, 0, d), stig = new Uppstig(g, vem), i = vy.v.med(vem);
  vy.bitar.at(-1)!.z = z;
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, z, 40)) return;
    const q = vy.film || vy.v.hundar[i].ombord ? null : plats(), hand = q ? vy.v.handling(i) : null;
    stig.rita(t, dt, q, hand?.typ === 'egen' && hand.id === id);
  });
  return g;
}

// ---------- Löpbandet och korgen ----------
export function lopbandvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { x, z, l, b, korg } = f.data.lopband, fram = z - l / 2;
  // Ramen med rullar, bågen längst fram och hjulet på sidan.
  pensel.stort(z,
    ...[-1, 1].flatMap((s) => [ror([[x + s * (b / 2 + 0.02), 0.1, z + l / 2], [x + s * (b / 2 + 0.02), 0.1, fram]], 0.16, TON.rod, 2, 10), pa(boll(0.17, TON.rod, 10), x + s * (b / 2 + 0.02), 0.1, z + l / 2)]),
    polkaror([[x - b / 2 - 0.05, 0, fram - 0.1], [x - b / 2 - 0.05, 1.5, fram - 0.1], [x - b / 2 + 0.3, 2.35, fram - 0.1], [x, 2.62, fram - 0.1], [x + b / 2 - 0.3, 2.35, fram - 0.1], [x + b / 2 + 0.05, 1.5, fram - 0.1], [x + b / 2 + 0.05, 0, fram - 0.1]], 0.15, { sidor: 12 }),
    ...[0.62, 1.05].map((y) => pa(cyl(0.07, 0.07, b, TON.gradde, 8), x, y, fram - 0.1, [0, 0, P / 2])),
    // Stödet för repets hjul.
    pa(svarv([[0, 0], [0.26, 0], [0.24, 0.1], [0.14, 0.24], [0.13, 0.74], [0, 0.78]], TON.mint, 16), x + b / 2 + 0.86, 0, fram + 0.55),
  );
  // Bandets rulle drar runt ett hjul med en kedja. Hjulet lindar upp repet, som går över en trissa vid väggen och en ovanför korgen.
  const H = korg.topp + 3.2, vagg = f.data.skopor.z + 0.34, RT = 0.36, bort: P3 = [0, 0.64, 0.77], nav: P3 = [x + b / 2 + 0.52, 0.62, fram + 0.55], hornet: P3 = [nav[0] + RT, 5.4, vagg + 0.2], over: P3 = [korg.x - RT, H, korg.z];
  const runt = (v: number): P3 => { const [cx, cy, cz] = hornet; return [cx - Math.cos(v) * RT, cy + Math.sin(v) * RT * bort[2], cz - Math.sin(v) * RT * bort[1]]; };
  const kedja = (n: number): P3 => { const a = (n / 16) * 2 * P + 0.77, bak = n >= 8, [r, y, z1] = bak ? [0.14, 0.14, fram + 0.06] : [0.17, nav[1], nav[2]]; return [x + b / 2 + 0.24, y + Math.sin(a + (bak ? -P / 16 : P / 16)) * r, z1 + Math.cos(a + (bak ? -P / 16 : P / 16)) * r]; };
  pensel.stort(z, pa(cyl(0.06, 0.06, 0.8, TON.gradde, 8), x + b / 2 + 0.46, nav[1], nav[2], [0, 0, P / 2]), ror([...Array.from({ length: 16 }, (_, n) => kedja(n)), kedja(0)], 0.035, TON.lakrits, 48, 6));
  pensel.stort(vagg, ror([[nav[0], nav[1] + 0.05, nav[2] - RT], runt(0)], 0.05, TON.lakrits, 2, 7), ror([0, 0.4, 0.8, 1.2, P / 2].map(runt), 0.05, TON.lakrits, 8, 7),
    ror([runt(P / 2), [over[0], H + RT, korg.z]], 0.05, TON.lakrits, 2, 7), ror([0, 0.4, 0.8, 1.2, P / 2].map((v): P3 => [over[0] + Math.sin(v) * RT, H + Math.cos(v) * RT, korg.z]), 0.05, TON.lakrits, 8, 7),
    polkaror([[hornet[0], 2.6, vagg - 0.5], [hornet[0], 4.7, vagg - 0.46], [hornet[0], hornet[1], hornet[2]]], 0.13),
    // Kranarmen som håller korgen är en böjd polkagris från våningen ovanför.
    polkaror([[korg.x + 1.1, korg.topp - 0.4, korg.z - 2.4], [korg.x + 1.1, korg.topp + 1.9, korg.z - 2.4], [korg.x + 0.8, H - 0.15, korg.z - 1.6], [korg.x, H + 0.12, korg.z - 0.6], over], 0.2, { sidor: 13 }));
  const rad = 0.98, form = konturform(ihop([
    // Korgen är en muffinsform med en kudde av skumgodis i botten.
    farga(hud([0, 1, 2, 3, 4].map((k): P3[] => { const N = 30, y = [0, 0.62, 0.68, 0.6, 0.1][k], ro = [0.62, 0.95, 0.93, 0.88, 0.6][k]; return Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, q = ro * (1 + (i % 2 ? 0.045 : -0.045)); return [Math.cos(a) * q * rad, y, Math.sin(a) * q * rad]; }); }), true, false), (_a, y) => (y > 0.55 ? '#fff3dc' : '#8fdcc0')),
    pa(boll(0.66, '#ffd3dc', 16), 0, 0.12, 0, [0, 0, 0], [1, 0.42, 1]), // Handtaget går från sida till sida, så att det är fritt både där den lilla hoppar i och där den hoppar ur.
    ror([[-0.88, 0.56, 0], [-0.8, 1.1, 0], [-0.44, 1.75, 0], [0, 2.02, 0], [0.44, 1.75, 0], [0.8, 1.1, 0], [0.88, 0.56, 0]], 0.045, TON.lakrits, 26, 7), pa(ring(0.12, 0.04, TON.gradde), 0, 2.12, 0),
  ])), g = grupp(vy, korg.x, 0, korg.z, 4), skal = sak(form, 0.035), linan = new THREE.Mesh(cyl(0.05, 0.05, 1, TON.lakrits, 7).translate(0, 0.5, 0), malat);
  g.add(skal, linan);
  // Ett hundkex hänger framför nosen på den som springer.
  const kex = grupp(vy, x, 2.5, fram + 0.35, 3), ben = utanSkugga(sak(ihop([pa(benform('#f0b264'), 0, -0.95, 0, [0, 0, 0], [1.25, 1.25, 1.25]), ror([[0, 0, 0], [0, -0.72, 0]], 0.025, TON.lakrits, 2, 6)]), 0.03));
  kex.add(ben);
  // Två gula tassar visar var den stora ska springa, och bandet självt rör sig lite.
  const tass = grupp(vy, x, 0.19, z + 0.2, 3), mark = new THREE.Mesh(tassmarke('klibb', 1.7), malat);
  tass.add(mark);
  const klibb = vy.v.med('klibb');
  hoppain(vy, 'skall', 0, korg.z, 'korgen', () => (!f.lopband.behovs || f.lopband.vem !== null || f.lopband.y > 0.5 || vy.v.hundar[vy.v.med('skall')].y > 1.5 ? null : [korg.x - 0.5, korg.z + 1.75]));
  let y = 0, fart = 0, sving = 0, svingfart = 0, syns = 0;
  // Hjulen snurrar precis så långt som repet går.
  const hjulen = new Skara(vy, virvel(RT - 0.02, 0.2, { rander: 3 }), 3, { kant: 0.035 }), M = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), EN = new THREE.Vector3(1, 1, 1), snurr = new THREE.Quaternion();
  const satta = [[nav, [1, 0, 0], -1], [hornet, bort, 1], [over, [0, 0, 1], 1]].map(([p, n, s]) => ({ p: new THREE.Vector3(...(p as P3)), q: new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...(n as P3)).normalize()), s: s as number }));
  vy.uppdatera.push((t, dt) => {
    hjulen.borja();
    if (synsVid(vy, vagg)) for (const { p, q, s } of satta) hjulen.matris(M.compose(p, snurr.setFromAxisAngle(Z, (s * f.lopband.y) / RT).premultiply(q), EN));
    hjulen.klar();
    if (!g.visible && !tass.visible) return;
    const L = f.lopband, forr = y;
    y = L.y;
    fart += ((y - forr) / Math.max(dt, 0.004) - fart) * Math.min(1, dt * 6);
    // Korgen gungar när den lyfter och när någon landar i den.
    svingfart += (-sving * 14 + (L.vem !== null ? Math.sin(t * 2.2) * 0.25 : 0) + fart * 0.12 * Math.sin(t * 3)) * dt;
    svingfart *= Math.exp(-dt * 1.4);
    sving += svingfart * dt;
    skal.position.set(Math.sin(sving) * 0.5, y + 0.12, 0);
    skal.rotation.z = -sving * 0.5;
    linan.position.set(Math.sin(sving) * 0.5, y + 2.2, 0);
    linan.scale.y = Math.max(0.1, H - y - 2.2);
    ben.rotation.x = Math.sin(t * 2.6) * 0.1 - Math.min(0.5, L.fart * 0.05);
    ben.rotation.z = Math.sin(t * 3.4 + 1) * (0.06 + L.fart * 0.02);
    syns += ((!L.behovs || L.pa(vy.v.hundar[klibb]) || vy.film ? 0 : 1) - syns) * Math.min(1, dt * 7);
    tass.visible = syns > 0.03;
    mark.scale.setScalar(syns * (1 + Math.sin(t * 5) * 0.09));
  });
}

// ---------- Muggarna som går upp längs väggen ----------
/** En mugg med ränder och öra. Botten i origo. */
const mugg = () => ihop([
  svarv([[0, 0], [0.56, 0], [0.66, 0.08], [0.72, 0.6], [0.77, 0.66], [0.72, 0.7], [0.64, 0.62], [0.6, 0.12], [0, 0.1]], (_x, y) => (y > 0.6 ? TON.gradde : y > 0.4 || y < 0.16 ? TON.rod : TON.gradde), 28),
  pa(ring(0.24, 0.075, TON.rod, 2 * P, [8, 18]), 0.92, 0.36, 0, [0, 0, 0], [0.9, 1, 1]), pa(boll(0.5, '#ffd9e2', 14), 0, 0.12, 0, [0, 0, 0], [1.1, 0.35, 1.1]),
]);
export function skopvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { skopor } = f, { x, z, topp, antal } = f.data.skopor, R = 0.684, FRAM = z + 0.98, MITT = FRAM - R, B = 1.28, NER = -0.5, UPP = 3.1, HOG = UPP + R + 0.7, BAK = MITT - R - 0.86;
  // Vägen runt: upp på framsidan, över hjulet, ner bakom väggen och runt igen.
  const RAK = UPP - NER, L = skopor.langd;
  const plats = (s: number): [y: number, z: number] => {
    const q = (((s - (NER + 1.2)) % L) + L) % L;
    if (q < RAK) return [NER + q, FRAM];
    const bage = (L - 2 * RAK) / 2, r = bage / P;
    if (q < RAK + bage) { const a = ((q - RAK) / bage) * P; return [UPP + Math.sin(a) * r, MITT + Math.cos(a) * r]; }
    if (q < 2 * RAK + bage) return [UPP - (q - RAK - bage), MITT - r];
    const a = ((q - 2 * RAK - bage) / bage) * P;
    return [NER - Math.sin(a) * r, MITT - Math.cos(a) * r];
  };
  // Tornet: två polkagrisstolpar som bär hjulen. Upptill är det öppet, så att den som sitter i en mugg kan hoppa över hjulet. Bakom det går muggarna ner i ett schakt med en låg kant runt om.
  const S = B + 0.16, kant = topp + 0.62, runtom: P3[] = [[x - S, kant, z - 0.12], [x - S, kant, BAK + 0.16], [x - S + 0.16, kant, BAK], [x + S - 0.16, kant, BAK], [x + S, kant, BAK + 0.16], [x + S, kant, z - 0.12]];
  pensel.stort(z,
    ...[-1, 1].flatMap((s) => [
      polkapinne(HOG + 1, 0.17, { sidor: 12 }).translate(x + s * B, -1, FRAM + 0.28), pa(boll(0.32, TON.gradde, 16), x + s * B, HOG, FRAM + 0.28), ...[UPP, NER].map((y) => pa(cyl(0.62, 0.62, 0.12, TON.mint, 26), x + s * (B - 0.2), y, MITT, [0, 0, P / 2])),
      ror([[x + s * B, UPP, FRAM + 0.28], [x + s * B, UPP, MITT]], 0.09, TON.gradde, 2, 8), pa(lada(0.2, 0.7, z - 0.12 - BAK, TON.rosa, 0.05), x + s * S, topp + 0.27, (z - 0.12 + BAK) / 2), pa(boll(0.13, TON.rod, 10), x + s * S, kant, z - 0.12),
    ]),
    pa(lada(S * 2, 0.7, 0.2, TON.rosa, 0.05), x, topp + 0.27, BAK), ror(runtom, 0.13, TON.rod, 40, 10), pa(brada(S * 2 - 0.1, 0.03, z - BAK, '#3b2f42'), x, topp + 0.02, (z + BAK) / 2),
  );
  const muggar = new Skara(vy, mugg(), antal, { kant: 0.04 }), nav = new Skara(vy, virvel(0.4, 0.16, { rander: 3 }).rotateY(P / 2), 4, { kant: 0.03 });
  const klar = () => skopor.klar;
  for (const vem of ['skall', 'klibb'] as const) {
    const i = vy.v.med(vem), s = i ? 1 : -1;
    hoppain(vy, vem, 0, z + 2.6, 'skopa', () => (klar() || skopor.fart < 0.5 || vy.v.hundar[i].y > 1.5 ? null : [x + s * 0.95, z + 3.2]));
  }
  const sving = Array.from({ length: antal }, () => ({ a: 0, v: 0 }));
  vy.uppdatera.push((t, dt) => {
    muggar.borja();
    nav.borja();
    if (synsVid(vy, z)) {
      for (let k = 0; k < antal; k++) {
        const [y, mz] = plats(skopor.lage(k)), last = skopor.rid.some((r) => r?.mugg === k), q = sving[k];
        q.v += (-q.a * 30 + (last ? Math.sin(t * 7) * 1.1 : 0) + Math.sin(t * 2 + k) * 0.25) * dt;
        q.v *= Math.exp(-dt * 3);
        q.a += q.v * dt;
        muggar.satt(x, y, mz, [q.a * 0.6, 0.35, q.a]);
      }
      for (const s of [-1, 1]) for (const y of [UPP, NER]) nav.satt(x + s * (B + 0.02), y, MITT, [skopor.gatt / R, 0, 0]);
    }
    muggar.klar();
    nav.klar();
  });
}

/** Fronten på en övervåning: runda fönster med varmt ljus, ränder och rör, så att den höga kanten inte är tom. */
export function framsidor(pensel: Pensel, f: Fabriken, golv: Block[]) {
  const V = f.data.skopor.topp;
  const sida = (z: number, ljus: string, fonstren: number[], ...ror: Parameters<typeof kragror>) => {
    // Allt sitter på våningens egen kant och följer den när den buktar.
    const vaning = golv.find((q) => q.typ === 'mark' && q.topp === V && Math.abs(q.z + q.d / 2 - z) < 0.5)!, [vag, ...resten] = ror;
    for (const x of fonstren) { const k = framkanten(vaning, x); pensel.stort(z, fonster(0.62, ljus).rotateY(Math.atan2(k.nx, k.nz)).translate(k.x + k.nx * 0.13, V * 0.46, k.z + k.nz * 0.13)); }
    pensel.stort(z, kragror(vag.map(([x, y, ut]): P3 => { const k = framkanten(vaning, x); return [k.x + k.nx * ut, y, k.z + k.nz * ut]; }), ...resten));
  };
  sida(f.data.skopor.z, TON.gradde, [-11.2, -9, -2.9, 2.9, 5.1, 10.4], [[-12.2, -1, 0.45], [-12.2, 1.6, 0.45], [-11.6, 2.2, 0.45], [-10.4, 2.25, 0.45], [-9, 2.25, 0.45], [-7.6, 2.25, 0.45], [-6.9, 1.6, 0.45], [-6.9, -1, 0.45]], 0.26, '#ffcf4d', '#eda92a', { var_: 2 });
  // Våningen efter kontrollrummet: samma sak, men i mint.
  sida(-233, TON.mintljus, [-10.6, -8.4, 1.6, 6.4, 8.6], [[4.2, -1, 0.47], [4.2, 1.7, 0.47], [4.9, 2.3, 0.47], [6.4, 2.3, 0.47], [8, 2.3, 0.47], [9.6, 2.3, 0.47], [10.4, 1.6, 0.47], [10.4, -1, 0.47]], 0.26, '#ff9bb0', '#e2647f', { var_: 2 });
}
