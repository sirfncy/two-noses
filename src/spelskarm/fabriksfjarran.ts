import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { fabrik } from '../regler/fabriken';
import { boll, cyl, ihop, lada, pa, remsa, slump, svarv } from './former';
import { P, polkaror, Skara, TON, virvel, type G } from './fabriksform';
import type { Varldsvy } from './varldsvy';

/** Det som bara är för ögat långt ut i godisdimman: resten av fabriken, med skorstenar som puffar sockervadd, och geléfiskarna som hoppar i skummet. */
const KEX = '#f0c98c', KEXMORK = '#dda765', LJUS = '#ffe9a8';
/** Fönstren på en rund vägg, tända. */
const rutor = (r: number, y: number, n: number, s: number): G[] => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.62; return pa(lada(s, s * 1.3, 0.12, LJUS, 0.05), Math.sin(a) * r, y, Math.cos(a) * r, [0, a, 0]); });
/** En skorsten av polkagris med en krans av grädde. */
const skorsten = (x: number, z: number, y: number, h: number, r: number): G[] => [polkaror([[x, y, z], [x, y + h, z]], r, { sidor: 9, steg: h / 9, andar: false }), pa(svarv([[r * 0.7, 0], [r * 1.35, 0.04], [r * 1.4, 0.4], [r * 0.8, 0.46]], TON.gradde, 12), x, y + h, z)];
/** Ett torn av pepparkaka med glasyr på taket. */
const torn = (nr: number): G[] => {
  const h = 7 + slump(nr, 1) * 3.4;
  return [
    svarv([[0, -1.6], [3.1, -1.6], [3.1, 0.2], [2.6, 0.5], [2.5, h * 0.55], [2.72, h * 0.56], [2.72, h * 0.6], [2.3, h * 0.62], [2.2, h], [0, h]], (_x, y) => (y > h * 0.55 && y < h * 0.61 ? TON.gradde : y < 0.3 ? KEXMORK : KEX), 18),
    pa(svarv([[2.4, -0.5], [2.75, -0.35], [2.7, 0.1], [1.9, 1.5], [0.7, 2.5], [0, 2.7]], (_x, y) => (y > 0.6 ? '#ffd9e2' : '#ff9bb0'), 18), 0, h, 0), pa(boll(0.5, TON.rod, 10), 0, h + 3, 0),
    ...rutor(2.52, h * 0.3, 3, 0.8), ...rutor(2.22, h * 0.8, 3, 0.7), ...skorsten(2.3, -1.6, -1.5, h + 3.4, 0.5),
  ];
};
/** En tårta i tre våningar, stor som ett hus. */
const tarta = (nr: number): G[] => {
  const F = [['#ffb7c6', '#fff3e2'], ['#a9e6cf', '#fff3e2'], ['#cdb7f3', '#fff3e2']][nr % 3];
  return [...[[4, 0, 3], [2.9, 3, 2.7], [1.8, 5.7, 2.4]].flatMap(([r, y, h], i) => [svarv([[0, y - (i ? 0 : 1.6)], [r, y - (i ? 0 : 1.6)], [r, y + h - 0.7], [r + 0.16, y + h - 0.62], [r + 0.16, y + h - 0.2], [r * 0.94, y + h], [0, y + h]], (_x, v) => (v > y + h - 0.68 ? F[1] : F[0]), 20), ...Array.from({ length: 7 }, (_, k) => { const a = (k - 3) * 0.44; return pa(boll(0.26, i % 2 ? TON.rod : '#fff3e2', 7), Math.sin(a) * r, y + h * 0.4, Math.cos(a) * r); })]), pa(boll(0.8, TON.rod, 12), 0, 8.7, 0)];
};
/** Två höga skorstenar på en fot av kola, och hjulet som sitter på väggen. */
const verk = (nr: number): G[] => {
  const h = 9 + slump(nr, 2) * 3;
  return [pa(lada(6.4, 6, 3.6, KEXMORK, 0.4), 0, 1.4, 0), pa(lada(6.9, 0.7, 4, '#ffd9e2', 0.3), 0, 4.5, 0), ...[-1.7, 1.7].map((x) => pa(lada(1, 1.4, 0.14, LJUS, 0.05), x, 0.9, 1.84)), pa(virvel(0.95, 0.2, { farger: [TON.rosamork, TON.gradde], rander: 4 }), 0, 2.9, 1.9), pa(cyl(0.5, 0.7, 1, TON.gradde, 12), 0, 5.2, 0.4), ...skorsten(-2, -0.4, 4, h - 4, 0.62), ...skorsten(1.9, -0.6, 4, h - 6, 0.5)];
};
/** Var skorstenarna mynnar, räknat från husets mitt. */
const mynningar = (sort: number, nr: number): [number, number, number][] => (sort === 0 ? [[2.3, 7 + slump(nr, 1) * 3.4 + 2.3, -1.6]] : sort === 2 ? [[-2, 9 + slump(nr, 2) * 3.0 + 0.4, -0.4], [1.9, 7 + slump(nr, 2) * 3.0 + 0.4, -0.6]] : []);

/** Bleka former långt bort. Den vanliga dimman har redan slukat allt på det avståndet, så här lättar den lite: husen tonar fram ur den och blir aldrig tydligare än en akvarell. */
const blek = new THREE.MeshBasicMaterial({ vertexColors: true });
blek.onBeforeCompile = (s) => {
  s.vertexShader = 'varying float vHojd;\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
vec4 plats_=vec4(transformed,1.);
#ifdef USE_INSTANCING
plats_=instanceMatrix*plats_;
#endif
vHojd=plats_.y;`);
  // Längst ner löser de upp sig lika mycket som havet de står i, så att ingen vägg slutar i luften.
  s.fragmentShader = 'varying float vHojd;\n' + s.fragmentShader.replace('#include <fog_fragment>', `float bort=.6*smoothstep(24.,33.,vFogDepth)+.14*smoothstep(fogNear,fogFar,vFogDepth)+.26*smoothstep(fogFar,fogFar*2.1,vFogDepth);
bort=mix(bort,1.,smoothstep(fogNear,fogFar,vFogDepth)*(1.-smoothstep(-.5,6.5,vHojd)));
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,bort);`);
};
blek.customProgramCacheKey = () => 'fabriksfjarran';
/** Ljuset målas in i hörnen: från vänster och uppifrån. */
const ljusat = (g: G): G => {
  const n = g.attributes.normal, f = g.attributes.color;
  for (let i = 0; i < n.count; i++) { const v = 0.8 + 0.24 * Math.max(-0.6, n.getX(i) * -0.5 + n.getY(i) * 0.6 + n.getZ(i) * 0.45); f.setXYZ(i, f.getX(i) * v, f.getY(i) * v, f.getZ(i) * (v * 0.94 + 0.06)); }
  return g;
};

/** `slut` är där det blir snö i stället. */
export function fjarran(vy: Varldsvy, b: Bana, yta: number, slut: number) {
  // ---------- Husen, i två rader. De har ingen kontur, så att de ligger bakom allt annat. ----------
  const rokar: [number, number, number][] = [], hus: { z: number; g: G }[] = [];
  for (let i = 0, z = -14; z > slut - 4; i++, z -= 9.5) {
    const s = i % 2 ? -1 : 1, langt = i % 4 > 1, x = s * ((langt ? 42 : 32.5) + slump(i, 11) * 3), sort = [0, 1, 2, 2, 0, 1, 0, 2][i % 8], g = [torn, tarta, verk][sort](i), v = -s * 0.5, st = langt ? 1.35 : 1;
    hus.push({ z, g: ljusat(ihop(g).scale(st, st, st).rotateY(v)).translate(x, 0, z) });
    for (const [mx, my, mz] of mynningar(sort, i)) rokar.push([x + (mx * Math.cos(v) + mz * Math.sin(v)) * st, my * st, z + (mz * Math.cos(v) - mx * Math.sin(v)) * st]);
  }
  const raden = remsa(hus, 0, 0, blek);
  (raden.g as THREE.Mesh).receiveShadow = false;
  raden.g.frustumCulled = false;
  vy.rot.add(raden.g);
  // ---------- Sockervadden ur skorstenarna, och stänket när en fisk hoppar ----------
  const vadd = new Skara(vy, boll(1, '#ffffff', 9), 120, { kant: 0, skugga: false, farger: true, material: blek }), fisk = new Skara(vy, fiskform(), 2, { kant: 0.035, skugga: false, farger: true });
  const golv = b.block.filter((q) => q.typ === 'mark' && q.b / 2 + Math.abs(q.x) > 14.6), { bad } = fabrik(vy.v).data, FISKAR = ['#ff7f8f', '#8fdc6e', '#c39cf5', '#ff94c4'], c = new THREE.Color(), minnen = [0, 1].map(() => ({ nr: -1, x: 0, z: 0, finns: false }));
  vy.uppdatera.push((t) => {
    vadd.borja();
    fisk.borja();
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    raden.klipp(mitt + 14, mitt - 118, 0, 0);
    for (const [i, [x, y, z]] of rokar.entries()) {
      if (z > mitt + 6 || z < mitt - 112) continue;
      for (let k = 0; k < 5; k++) { const u = (t * 0.11 + k / 5 + slump(i, 3)) % 1, s = (0.45 + u * 1.5) * Math.min(1, u * 7) * Math.min(1, (1 - u) * 3.2); vadd.satt(x + Math.sin(u * 5 + i) * 0.5 + u * 2.2, y + 0.3 + u * 6, z, [0, k, 0], [s * 1.15, s * 0.9, s], k % 2 ? '#fff6f4' : '#ffdbe4'); }
    }
    // Två fiskar turas om, en på var sida, och hoppar bara där det är skum eller choklad hela vägen.
    for (const n of [0, 1]) {
      const varv = Math.floor(t / 6.4 + n * 0.5), tid = (t / 6.4 + n * 0.5 - varv) * 6.4, s = (varv + n) % 2 ? 1 : -1, f = tid / 1.5, nr = varv * 2 + n;
      if (f > 1.5) continue;
      const m = minnen[n];
      // Platsen bestäms när hoppet börjar, så att den inte följer med hundarna.
      if (m.nr !== nr) { m.nr = nr; m.x = s * (15.8 + slump(nr, 4) * 1.6); m.z = mitt - 10 - slump(nr, 6) * 8; m.finns = m.z > slut + 6 && !golv.some((q) => Math.abs(m.z - q.z) < q.d / 2 + 3.5); }
      if (!m.finns) continue;
      const u = Math.min(1, f), langd = 3.4, h = 2.3, at = (v: number) => m.z + (0.5 - v) * langd, hojd = yta - 0.75 + Math.sin(u * P) * h, sort = bad.find((q) => m.z < q.fran && m.z > q.till)?.vad;
      if (f < 1) fisk.satt(m.x, hojd, at(u), [0, P / 2, Math.atan2(Math.cos(u * P) * P * h, langd)], 1.5, FISKAR[nr % 4]);
      // Stänket där den kommer upp och där den dyker.
      c.set(sort === 'choklad' ? '#8a5636' : sort === 'deg' ? '#fbe6bd' : '#ffe3ea');
      for (const [nar, plats] of [[0.12, 0.1], [0.88, 0.9]]) { const e = (f - nar) / 0.5; if (e > 0 && e < 1) for (let k = 0; k < 6; k++) { const a = k * 1.05 + nr; vadd.satt(m.x + Math.cos(a) * (0.25 + e * 0.9), yta + 0.1 + e * 1.7 * (0.8 + (k % 3) * 0.2) - e * e * 2.3, at(plats) + Math.sin(a) * (0.25 + e * 0.9), [0, 0, 0], 0.2 * (1 - e * 0.7), c); } }
    }
    vadd.klar();
    fisk.klar();
  });
}
/** En geléfisk som simmar åt x. Färgen läggs på när den ritas. */
const fiskform = (): G => ihop([
  pa(boll(0.5, '#ffffff', 14), 0, 0, 0, [0, 0, 0], [1.05, 0.6, 0.36]),
  ...[-1, 1].map((s) => pa(boll(0.3, '#ffffff', 10), -0.68, s * 0.16, 0, [0, 0, -s * 0.75], [1, 0.5, 0.4])),
  pa(boll(0.2, '#ffffff', 8), -0.02, 0.3, 0, [0, 0, 0.5], [1.2, 0.6, 0.4]),
  ...[-1, 1].map((s) => pa(boll(0.055, TON.lakrits, 7), 0.32, 0.08, s * 0.14)),
  ...[0, 1, 2].flatMap((k) => [-1, 1].map((s) => pa(boll(0.045, '#fff', 5), 0.1 - k * 0.18, 0.02 + (k % 2) * 0.07, s * 0.17))),
]);
