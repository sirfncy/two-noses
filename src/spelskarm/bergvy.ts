import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import { BERGET, bergbak, bergfram, HOGA } from '../varldar/manen';
import { glsl, kontur, malatMaterial, slump } from './former';
import { Samling } from './kontor/samling';
import { skarm, snitt, snittsak, titta } from './kontor/snitt';
import { mala, nat, smalt, type Falt } from './mjuk';
import { Jamn, klam, malad, manssten, manton, mellan, mjuk, mot, skenet, tick, utanFot, type Man, type P3 } from './rymdform';

/**
 * Berget tvärs över vägen och de höga stenarna på fältet framför.
 * Mitten av berget är löst sittande klippblock med ljus i sprickorna. Varje gång jättestenen slår i det glider de isär, och tredje gången flyger de åt sidorna och öppnar vägen.
 */
type G = THREE.BufferGeometry;
const { sin, cos, abs, max, min, hypot, exp, atan2, PI } = Math, { rymd: { regn: I } } = INST;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), smax = (a: number, b: number, k: number) => -smalt(-a, -b, k);

/** Berget och de höga stenarna delar på samma titthål. */
const HAL = snitt();

// ---------- De höga stenarna ----------
/** En hög sten: några kantiga knölar på varandra, med hyllor och skåror runt om. Den är aldrig bredare än sin kropp i reglerna. */
function hogsten(r: number, h: number, nr: number): G {
  const lut = nr * 2.4, bitar = [[0.08, 0.97, 0.26], [0.34, 0.74, 0.2], [0.56, 0.9, 0.17], [0.76, 0.66, 0.15], [0.91, 0.5, 0.1]].map(([f, bred, hog], i) => ({ x: sin(lut + i * 1.7) * r * 0.09 * i, y: h * (f + (slump(i, nr + 2) - 0.5) * 0.05), z: cos(lut + i * 1.7) * r * 0.09 * i, r: r * bred * (0.86 + slump(i, nr) * 0.16), h: h * hog, v: slump(i, nr + 5) * 6 }));
  const falt: Falt = (x, y, z) => {
    let d = 9;
    for (const q of bitar) {
      // Knölarna är kantiga och åt olika håll, som brutna ur ett berg.
      const dx = x - q.x, dz = z - q.z, v = atan2(dz, dx), a = hypot(dx, dz) / (q.r * (1 - 0.1 * abs(sin(v * 2.5 + q.v)))), b = abs(y - q.y) / q.h;
      d = smalt(d, ((a ** 3 + b ** 3) ** (1 / 3) - 1) * q.r, 0.16 * r);
    }
    return max(d + (brus(x * 2.1 + nr, y * 3.1, z * 2.1) - 0.5) * 0.3 * r, -y - 0.45);
  };
  return utanFot(malad(nat(falt, [[-r * 1.3, -0.6, -r * 1.3], [r * 1.3, h * 1.12, r * 1.3]], 0.2), (x, y, z) => manton(0.7 - (y / h) * 0.8 + (brus(x * 2.1 + nr, y * 3.1, z * 2.1) - 0.5) * 0.9, x + nr, y, z, new THREE.Color())), 0, 0.55);
}
/** De står mellan kameran och hundarna när de springer in bakom dem. Därför öppnas ett titthål i dem. */
export function hogstenarna(m: Man) {
  const alla = HOGA.map(([x, z, r, h], i) => ({ z, g: hogsten(r, h, i + 3).translate(x, m.mark.under(x, z), z) }));
  for (const [fran, till] of [[0, 3], [3, 7], [7, HOGA.length]]) { const q = alla.slice(fran, till), zs = q.map((s) => s.z), mitt = (min(...zs) + max(...zs)) / 2; skarm(m.vy, mitt, max(...zs) - mitt + 1, q.map((s) => s.g), 0.055, HAL); }
}

// ---------- Berget ----------
/** Mitten av berget längs vägen. Allt här räknas därifrån, och formen är densamma var det än står. */
const MITT = (BERGET.fram + BERGET.bak) / 2, brusz = (z: number) => z - MITT - 10.9;
/** Hur hög åsen är. Mitt i är det ett hack, och långt ut på sidorna sjunker den ner i kullarna. */
const hojden = (x: number) => (5.3 + 0.75 * sin(x * 0.5 + 1) + 0.45 * sin(x * 1.3 + 0.4) - 0.8 * exp(-((x / 1.1) ** 2))) * (1 - 0.94 * mjuk((abs(x) - 13.5) / 12));
/** Hela åsen, innan den spricker. Vid marken är den lika bred som kroppen i reglerna, och högre upp knölar den sig och lutar inåt. */
const asen: Falt = (x, y, z) => {
  const h = hojden(x), f = klam(y / max(1, h)) ** 1.4, w = brusz(z), stort = brus(x * 0.36 + 3, y * 0.42, w * 0.36) - 0.5, smatt = brus(x * 0.95, y * 1.3 + 7, w * 0.95) - 0.5, fint = brus(x * 2.3 + 1, y * 3 + 2, w * 2.3) - 0.5;
  return smax(smax(z - bergfram(x) + 2.1 * f, bergbak(x) + 1.6 * f - z, 0.3), y - h, 0.7) + (stort * 2.1 + smatt * 0.9 + fint * 0.34) * mellan(0.12, 1, mjuk((y - 0.5) / 1.9));
};
/** Blocken i mitten: var i väggen vart och ett sitter, stora och små om vartannat. De första sex krossas när berget klyvs, och de andra flyger åt sidorna. */
const BLOCK: [number, number][] = [
  [-1.2, 0.6], [-2, 2.7], [-1.1, 4.7], [1.6, 1.3], [1, 3.6], [1.7, 5.5],
  [-3.6, 0.8], [-4.4, 3.4], [-6, 1.3],
  [3.9, 0.7], [3.7, 3.2], [6, 2], [4.4, 5.2],
];
const KROSSAS = 6;
/** Det som står kvar på var sida om hålet. Gränsen mot blocken går mitt emellan. */
const KVAR: [number, number][] = [-1, 1].flatMap((s) => [[8.1, 0.9], [8.7, 3.3], [7.6, 5.7]].map(([x, y]): [number, number] => [s * x, y]));
/** Varje block är det som ligger närmast sin egen mitt. Mellan två block är det en springa, och den i mitten är bredast. */
const cellerna = (() => {
  const fron = [...BLOCK, ...KVAR].map(([x, y], i): P3 => [x, y, MITT + (slump(i, 3) - 0.5) * 1.7]);
  return BLOCK.map((_, i) => fron.flatMap((b, j) => {
    if (j === i) return [];
    const a = fron[i], [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], (a[0] < 0) !== (b[0] < 0) ? 0 : b[2] - a[2]], l = hypot(dx, dy, dz);
    return l > 7 ? [] : [[dx / l, dy / l, dz / l, ((a[0] + b[0]) * dx + (a[1] + b[1]) * dy + (a[2] + b[2]) * dz) / 2 / l - ((a[0] < 0) !== (b[0] < 0) ? 0.17 : 0.02)] as const];
  }));
})();
/** Sprickorna är taggiga: platsen skjuts lite åt sidan innan den räknas till ett block. */
const taggig = (x: number, y: number): [number, number] => [x + (brus(y * 0.9 + 5, x * 0.6, 2) - 0.5) * 0.9 + (brus(y * 2.7, x * 2.7, 9) - 0.5) * 0.42, y + (brus(x * 0.9, y * 0.6, 5) - 0.5) * 0.9 + (brus(x * 2.7, y * 2.7, 3) - 0.5) * 0.42];
const cell = (i: number, x: number, y: number, z: number, mjukt = 0) => { let d = -9; const [u, w] = taggig(x, y); for (const [a, b, c, e] of cellerna[i]) { const q = a * u + b * w + c * z - e; d = mjukt ? smax(d, q, mjukt) : max(d, q); } return d; };
/** Avståndet till den sidan av sprickan mitt i berget: under noll är inne i något av blocken där. */
const sidan = (vanster: boolean, x: number, y: number, z: number) => BLOCK.reduce((d, [bx], i) => (bx < 0 === vanster ? min(d, cell(i, x, y, z)) : d), 9);
const VARMT = new THREE.Color('#ffb35c'), NYTT = new THREE.Color('#a9a6d2');

/** Linjen är tunnare längs brottytorna, så att sprickorna är streck och inte fogar. */
const tunnare = (g: G, hur: (x: number, y: number, z: number) => number) => { const k = g.attributes.kontur, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 - 0.75 * hur(p.getX(i), p.getY(i), p.getZ(i)); k.setXYZ(i, k.getX(i) * f, k.getY(i) * f, k.getZ(i) * f); } return g; };
const brott = (x: number, y: number, z: number) => mjuk((-asen(x, y, z) - 0.1) / 0.22);
const malat = (x: number, y: number, z: number, inne: number) => manton(0.62 - (y / 6) * 0.7 + (brus(x * 0.95, y * 1.3 + 7, brusz(z) * 0.95) - 0.5) * 1.1, x, y, brusz(z), new THREE.Color()).lerp(NYTT, inne * 0.75);
/** Ett klippblock runt sin egen mitt. `glod` är hur nära ytan är ljuset inne i sprickan. */
function blocket(i: number): G {
  const [bx, by] = BLOCK[i], falt: Falt = (x, y, z) => { const c = cell(i, x, y, z, 0.07); return c > 0.7 ? c : max(smax(asen(x, y, z), c, 0.07), -y - 0.35); };
  const g = nat(falt, [[bx - 2.9, max(-0.6, by - 2.8), MITT - 3.5], [bx + 2.9, by + 2.8, MITT + 3.7]], 0.25), p = g.attributes.position, glod = new Float32Array(p.count);
  for (let k = 0; k < p.count; k++) { const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)]; glod[k] = klam(1 - sidan(bx > 0, x, y, z) / 0.6) * mjuk((-asen(x, y, z) + 0.05) / 0.5); }
  tunnare(malad(g, (x, y, z) => malat(x, y, z, brott(x, y, z))), brott).setAttribute('glod', new THREE.BufferAttribute(glod, 1));
  return utanFot(g, 0, 0.7).translate(-bx, -by, -MITT);
}
/** Det som står kvar på ena sidan. */
function kvar(s: number): G {
  const falt: Falt = (x, y, z) => { const a = asen(x, y, z); if (abs(x) > 9.8 || a > 0.7) return max(a, -y - 0.5); let c = 9; for (let i = 0; i < BLOCK.length; i++) c = min(c, cell(i, x, y, z)); return max(smax(a, 0.02 - c, 0.07), -y - 0.5); }, inne = (x: number, y: number, z: number) => (abs(x) < 9.8 ? brott(x, y, z) : 0);
  const g = nat(falt, [s < 0 ? [-27, -0.75, MITT - 4.7] : [5.4, -0.75, MITT - 4.7], s < 0 ? [-5.4, 7.6, MITT + 4.5] : [27, 7.6, MITT + 4.5]], 0.34);
  return utanFot(tunnare(malad(g, (x, y, z) => malat(x, y, z, inne(x, y, z))), inne), 0, 0.7);
}

interface Flygande { led: THREE.Object3D; fran: THREE.Vector3; till: THREE.Vector3; sist: THREE.Quaternion; axel: THREE.Vector3; varv: number; tid: number; hojd: number; vanta: number; r: number; landat: boolean }

export function berget(m: Man) {
  const { vy, r, stoft, gnistor, mark } = m, q = r.regnet, samling = new Samling(0.055), glans = { value: 0 }, titthal = HAL;
  const material = malatMaterial('bergsten', `float gl=clamp(vGlod*glans*(.7+.55*n3(vec3(vQ.xy*1.5,tid*.7))),0.,1.);vec3 ljuset=mix(${glsl('#ff8436')},${glsl('#ffeeb0')},smoothstep(.15,.95,gl));diffuseColor.rgb=mix(diffuseColor.rgb,ljuset,gl);totalEmissiveRadiance+=ljuset*gl*.95;`, { huvud: 'uniform float glans;varying float vGlod;\n', uniformer: { glans }, horn: ['attribute float glod;varying float vGlod;\n', 'vGlod=glod;'] });
  // I öppningen finns inget berg kvar att landa på, där ligger stenarna på marken.
  const topp = (x: number, z: number) => (abs(x) > BERGET.hal && z < bergfram(x) && z > bergbak(x) ? hojden(x) : mark.relief(x, z));
  const flyger = (led: THREE.Object3D, fran: P3, [x, z]: [number, number], lyft: number, sist: THREE.Euler, i: number, r0: number, tid: number, hojd: number, vanta = 0): Flygande => ({
    led, fran: V(...fran), till: V(x, topp(x, z) + lyft, z), sist: new THREE.Quaternion().setFromEuler(sist), axel: V(slump(i, 1) - 0.5, slump(i, 2) - 0.5, slump(i, 3) - 0.5).normalize(), varv: (i % 2 ? 1 : -1) * (0.7 + slump(i, 4) * 0.8), tid, hojd, vanta, r: r0, landat: false,
  });

  // Blocken på sina platser, och var de hamnar: ovanpå sidorna och ute bland kullarna, där ingen går.
  const SLUT: [number, number, number][] = [[-17.4, 4.5, 0.3], [-10.4, -0.1, 0.5], [-14.4, 0.3, 0.5], [17.6, 4.7, 0.3], [9.8, 0, 0.5], [13.4, -0.5, 0.5], [18.8, -4.7, 0.3]];
  const block = BLOCK.map(([x, y], i) => ({ x, y, led: samling.lagg(vy, blocket(i), x, y, MITT) }));
  const flygande = block.slice(KROSSAS).map(({ x, y, led }, k) => { const [tx, tz, lyft] = SLUT[k]; return flyger(led, [x, y, MITT], [tx, MITT + tz], lyft, new THREE.Euler((slump(k, 5) - 0.5) * 1.1, slump(k, 6) * 6, (slump(k, 7) - 0.5) * 1.1), k, 1.3, 1.5 + slump(k, 8) * 0.7, 2.2 + slump(k, 9) * 1.8, y < 2 ? 0 : 0.05 * k); });
  // Det som blir kvar på marken av blocken som krossades: platta stenar som hundarna springer över, och några större utanför vägen.
  const smul = Array.from({ length: 18 }, (_, i) => {
    const stor = i > 13, r0 = stor ? 0.55 + slump(i, 11) * 0.35 : 0.17 + slump(i, 11) * 0.14, platt = stor ? 0.75 : 0.32, s = i % 2 ? 1 : -1, x = stor ? s * (14.8 + slump(i, 12) * 3) : s * (0.9 + slump(i, 12) * 6), z = MITT + (stor ? 3.5 - slump(i, 13) * 7 : 5.3 - slump(i, 13) * 12);
    const g = manssten(r0, i + 60, { platt, grovt: 0.2 });
    g.setAttribute('glod', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    return flyger(samling.lagg(vy, g, 0, 0, 0, 0.045), [(slump(i, 14) - 0.5) * 4, 0.8 + slump(i, 15) * 4.6, MITT + 1.9 - slump(i, 16) * 3], [x, z], stor ? 0.1 : 0.02, new THREE.Euler(0, slump(i, 17) * 6, 0), i + 30, r0, 1.2 + slump(i, 18) * 1.1, 1.4 + slump(i, 19) * 2.6);
  });
  // Ljuset inne i berget: en skiva mitt i, som bara syns genom sprickan. Den lyser själv och får aldrig någon skugga.
  const karna = nat((x, y, z) => hypot(x / 1.35, (y - 2.2) / 2.7, z / 0.3) * 0.3 - 0.3, [[-1.7, -0.8, -0.5], [1.7, 5.2, 0.5]], 0.24);
  const lagan = new THREE.Mesh(mala(karna, (x, y) => { const f = hypot(x / 1.35, (y - 2.2) / 2.7) + (brus(x * 2, y * 2, 1) - 0.5) * 0.5; return f < 0.45 ? '#fff4c8' : f < 0.75 ? '#ffd984' : '#ffa850'; }), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  lagan.position.z = MITT - 0.1;
  vy.rot.add(lagan);
  const sken = skenet('#ffb35c', 1, 0.3);
  sken.position.set(0, 2.7, MITT + 3.2);
  vy.rot.add(sken);
  samling.bygg(vy, BERGET.fram - 3, 9, { material, kontur, iris: { value: new THREE.Vector4() } });

  // Det som står kvar rivs upp i ett titthål om någon går bakom det.
  for (const s of [-1, 1]) { const g = snittsak(kvar(s), 0.055, titthal); vy.rot.add(g); vy.bitar.push({ g, z: BERGET.fram - 3, d: 9 }); }

  const jamn = new Jamn(r, () => [q.lage === 'klyvs' ? q.t : q.lage === 'klar' ? q.t + I.klyvs : -1, q.krasch]), a = V(), b = V(), upp = V();
  let isar = q.spricka, smallt = q.lage === 'klar', forr = q.lage === 'klar' ? 99 : -1;
  const lagg = (f: Flygande, tid: number, dt: number) => {
    const nu = tid - f.vanta, k = klam(nu / f.tid), ut = 1 - (1 - k) ** 1.5, efter = nu - f.tid, guppar = efter > 0 && efter < 1 ? abs(sin(efter * PI * 2)) * 0.22 * f.r * exp(-efter * 4) : 0;
    f.led.position.lerpVectors(f.fran, f.till, ut);
    f.led.position.y = mellan(f.fran.y, f.till.y, k) + 4 * k * (1 - k) * f.hojd + guppar;
    f.led.quaternion.setFromAxisAngle(f.axel, f.varv * 2 * PI * (1 - (1 - k) ** 1.3)).slerp(f.sist, mjuk((k - 0.55) / 0.45));
    if (k >= 1 && !f.landat) {
      f.landat = true;
      if (dt && nu - f.tid < 0.2) stoft.krans(f.till.x, f.till.y - f.r * 0.7, f.till.z, f.r > 1 ? 9 : 4, f.r * 0.8, 1.4 + f.r, 0.24 + f.r * 0.34, 1.2 + f.r * 0.4, '#d5d8ea');
    }
  };
  for (const f of [...flygande, ...smul]) f.landat = smallt;
  m.efter.push(({ hundar: [e, k] }, t, dt) => {
    const mitt = (r.v.hundar[0].z + r.v.hundar[1].z) / 2;
    const nara = mitt < MITT + 73 && mitt > MITT - 39;
    sken.visible = lagan.visible = nara && q.lage !== 'klar';
    if (!nara) return;
    titta(a.copy(e.f.g.position).add(upp.set(0, 0.5, 0)), b.copy(k.f.g.position).add(upp.set(0, 0.75, 0)));
    const [tid, krasch] = jamn.lage(vy.andel), klyvt = tid >= 0;
    isar = mot(isar, klyvt ? 3 : q.spricka, dt, krasch < 0.5 ? 30 : 8);
    // Ljuset andas inne i sprickan och flammar till varje gång stenen slår i.
    glans.value = klyvt ? klam(1.6 - tid * 1.8) * 1.4 : 1 + 0.16 * isar + 0.08 * sin(t * 1.7) + 0.75 * exp(-krasch * 3.2);
    lagan.visible &&= !klyvt || tid < 0.14;
    sken.material.uniforms.styrka.value = klyvt ? 0.9 * klam(1.4 - tid) : 0.3 + 0.09 * isar + 0.04 * sin(t * 1.7) + 0.5 * exp(-krasch * 3);
    sken.scale.set(4.4 + isar * 1.6 + (klyvt ? tid * 14 : 0), 7.5 + (klyvt ? tid * 8 : 0), 1);
    const skakar = klyvt ? 0 : exp(-krasch * 6) * sin(krasch * 46) * 0.07;
    block.forEach(({ x, y, led }, i) => {
      if (klyvt && i >= KROSSAS) return;
      led.visible = !klyvt || tid < 0.09;
      const s = x < 0 ? -1 : 1, nara = klam(1 - (abs(x) - 1) / 7), ut = isar * 0.15 * nara * (0.8 + 0.1 * y);
      led.position.set(x + s * ut + skakar * nara, y + skakar * 0.5 * nara * cos(i * 2), MITT - isar * 0.03 * nara);
      led.rotation.set(0, 0, -s * isar * 0.014 * nara * y * 0.4);
    });
    for (const f of smul) f.led.visible = klyvt;
    if (klyvt) for (const f of [...flygande, ...smul]) lagg(f, tid, dt);
    if (klyvt && !smallt) {
      smallt = true;
      // Damm och ljus väller ut åt alla håll.
      for (let i = 0; i < 16; i++) stoft.puff(a.set((slump(i, 1) - 0.5) * 9, 0.6 + slump(i, 2) * 5, MITT + 2.3 - slump(i, 3) * 3), [(slump(i, 4) - 0.5) * 9, 0.6 + slump(i, 5) * 2.4, 1.2 + slump(i, 6) * 4.5], 0.9 + slump(i, 7) * 0.8, 1.7 + slump(i, 8) * 0.9, i % 3 ? '#d5d6e6' : '#f0e2d6');
      stoft.krans(0, 0.2, MITT + 2.7, 16, 2.4, 5.2, 0.95, 2.1, '#d9daea');
      gnistor.skur([0, BERGET.y, MITT + 1.9], 60, 11, 0.75, VARMT, 2);
    }
    // Småsten och damm rasar när den slår i utan att klyva berget.
    if (!klyvt && krasch < 0.36 && tick(t, dt) && Math.floor(t * 60) % 2) { const n = Math.floor(t * 60); stoft.puff(a.set((slump(n, 1) - 0.5) * 6, 1 + slump(n, 2) * 4.4, bergfram(0) - 0.4), [(slump(n, 3) - 0.5) * 2, 0.4, 1.4 + slump(n, 4) * 1.6], 0.32 + slump(n, 5) * 0.36, 0.9, '#e6e4ee'); }
    if (!klyvt && forr < 0 && tick(t, dt) && Math.floor(t * 60) % 9 === 0) gnistor.skicka([(slump(Math.floor(t * 60), 9) - 0.5) * 0.4, 0.6 + slump(Math.floor(t * 60), 10) * 4, MITT + 2.5], [0, 0.35, 0.5], 0.24, VARMT, 1.5);
    forr = tid;
    if (!klyvt) m.lampa.vid([0, 2.8, MITT + 4.3], 0.22 + 0.07 * isar + 0.7 * exp(-krasch * 3));
    else if (tid < 1.2) m.lampa.vid([0, 3.4, MITT + 3.9], 1.5 * (1 - tid / 1.2));
  });
}
