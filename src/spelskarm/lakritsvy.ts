import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fabriken } from '../regler/fabriken';
import { HAL, OGLA, STOLPE, SVANS } from '../regler/lakritssnoret';
import { hoppain } from './fabriksband';
import { kexmur } from './fabrikshall';
import { gele, klam, mjuk, P, polkaror, Skara, synsVid, TON, vitt } from './fabriksform';
import { boll, cyl, ihop, lada, pa } from './former';
import { VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Lakritssnöret i bild: stolparna och snöret med öglan, muren med luckorna och lamporna ovanför dem, och grinden bredvid. */
const F = INST.fabrik.lakrits, BLA = VEMFARG.skall, GUL = VEMFARG.klibb, V3 = THREE.Vector3;
const MURH = 1.95, N = 30, M = 16;
/** En grind av polkagrisar, en meter hög. Den dras ner i golvet, så att den aldrig skymmer. b är halva bredden. */
export const polkagrind = (b: number) => ihop([...[-0.95, -0.48, 0, 0.48, 0.95].map((x) => polkaror([[(x * b) / 1.35, 0, 0], [(x * b) / 1.35, 1, 0]], 0.13, { sidor: 10, steg: 0.2 })), ...[0.3, 0.75].map((y) => pa(lada(b * 2, 0.09, 0.16, TON.citron, 0.04), 0, y, 0))]);
export const grindstolpar = (x: number, y: number, z: number, b: number) => [-1, 1].flatMap((s) => [polkaror([[x + s * (b + 0.2), y, z], [x + s * (b + 0.2), y + 2.3, z]], 0.2, { sidor: 14 }), pa(boll(0.3, TON.citron, 14), x + s * (b + 0.2), y + 2.46, z), pa(gele(0.46, 0.32, TON.mint), x + s * (b + 0.2), y, z)]);
export function lakritsvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const { v } = vy, L = f.lakritsen, { topp: T, steg } = L.d, FARG = ['#c7a4ea', '#efe2ff'] as const;
  steg.forEach((g, n) => {
    // Muren: kex med hål i, och en ram av godis runt varje lucka.
    const kanter = [...g.luckor.map((x) => [x - HAL.b - 0.2, x + HAL.b + 0.2]), [g.grind - g.b - 0.4, g.grind + g.b + 0.4]].sort((a, b) => a[0] - b[0]);
    let x0 = -13.6;
    for (const [i, [a, b]] of [...kanter, [13.6, 0]].entries()) { stort(g.mur, ...kexmur(x0, a, g.mur, MURH, 41 + n * 9 + i, FARG).map((q) => q.translate(0, T, 0))); x0 = b; }
    for (const x of g.luckor) {
      const h = HAL.upp - HAL.ner, my = T + (HAL.upp + HAL.ner) / 2;
      stort(g.mur, pa(lada(HAL.b * 2 + 0.5, HAL.ner, 0.9, '#e8ba78', 0.08), x, T + HAL.ner / 2, g.mur), pa(lada(HAL.b * 2 + 0.5, 0.4, 0.9, '#e8ba78', 0.1), x, T + HAL.upp + 0.2, g.mur),
        // Ramen, och skenan som halvorna glider i.
        ...[-1, 1].map((s) => pa(lada(0.2, h + 0.2, 1.05, BLA, 0.08), x + s * (HAL.b + 0.08), my, g.mur)), ...[HAL.ner - 0.05, HAL.upp + 0.05].map((y) => pa(lada(HAL.b * 4 + 0.6, 0.16, 0.34, TON.gradde, 0.06), x, T + y, g.mur + 0.62)),
        // Lamporna sitter på en skylt ovanför.
        pa(lada(1.8, 0.5, 0.24, '#6b4a86', 0.16), x, T + HAL.upp + 0.42, g.mur + 0.52));
    }
    // Grindens två stolpar.
    stort(g.mur, ...grindstolpar(g.grind, T, g.mur, g.b));
    // Snörets stolpar.
    stort(g.z, ...[-1, 1].flatMap((s) => [polkaror([[g.x + s * STOLPE, T, g.z], [g.x + s * STOLPE, T + 1.25, g.z]], 0.19, { sidor: 14 }), pa(boll(0.27, TON.rosamork, 14), g.x + s * STOLPE, T + 1.38, g.z), pa(gele(0.44, 0.3, TON.mint), g.x + s * STOLPE, T, g.z)]));
  });

  // ---------- Det som rör sig ----------
  const antal = steg.reduce((s, q) => s + q.luckor.length, 0);
  const halva = new Skara(vy, ihop([pa(lada(HAL.b + 0.06, HAL.upp - HAL.ner, 0.16, '#ff9bb6', 0.05), 0, 0, 0), ...[-0.5, 0, 0.5].map((y) => pa(lada(HAL.b - 0.08, 0.2, 0.06, '#fff0f4', 0.03), 0, y, 0.08)), pa(cyl(0.09, 0.09, 0.12, TON.gradde, 12), 0, 0, 0.12, [P / 2, 0, 0])]), antal * 2);
  const lampor = new Skara(vy, ihop([pa(boll(0.19, '#ffffff', 14), 0, 0, 0)]), antal * 3, { farger: true, skugga: false });
  const grind = new Skara(vy, polkagrind(steg[0].b), 2);
  const prickar = new Skara(vy, boll(0.13, '#7dbdf5', 12), 14, { kant: 0.03, skugga: false });
  const mork = new THREE.Color(TON.lakrits), rand = new THREE.Color('#e63f52'), farg = (_i: number, j: number) => (j % 4 === 0 ? rand : mork);
  const ANG = new THREE.Color(GUL), SLACKT = new THREE.Color('#8d72a8'), GRON = new THREE.Color('#7fe08a');
  const snoren = steg.map((g, n) => {
    const allt = vitt(vy, g.z + 1, 10), band = new Slang(N, 8, farg, 0.03), svans = new Slang(M, 8, farg, 0.03);
    allt.add(band.g, svans.g);
    const krets = vy.ring(1, 'klibb', 'hall', g.x, T + 0.06, g.z + OGLA + SVANS);
    vy.grepp.set(`lakrits${n}`, () => { const [x, y, z] = L.ogla(n); return { p: [x, y + 0.22, z + SVANS - 0.75], r: 0.12, ut: 0.5 }; });
    hoppain(vy, 'skall', T, g.z, 'oglan', () => (L.snoren[n].vem === null && L.ute[n] < 1 && !L.snoren[n].halls && !L.flykt && Math.abs(v.hundar[L.E].y - T) < 1 && v.hundar[L.E].z > g.mur && v.hundar[L.E].z < g.z + 14 ? [g.x + 1, g.z + 1.5] : null), 6);
    return { band, svans, krets, p: Array.from({ length: N }, () => new V3()), q: Array.from({ length: M }, () => new V3()) };
  });
  const B = new THREE.Color();

  vy.uppdatera.push((t, dt) => {
    const alla = [halva, lampor, grind, prickar];
    for (const s of alla) s.borja();
    steg.forEach((g, n) => {
      const q = L.snoren[n], S = snoren[n], syns = synsVid(vy, g.mur, 44, 14), [ox, oy, oz] = L.ogla(n), haller = q.halls;
      S.krets.rita(t, dt, { visa: syns && q.vem !== null && !vy.film, nara: true, haller });
      S.krets.g.position.set(ox, T + 0.06, haller ? L.dragarens(n)[1] : oz + SVANS);
      if (!syns) return;
      // Snöret: från den ena stolpen ner runt den som sitter i öglan och upp till den andra.
      const Y = T + 1.12, spand = klam(q.drag);
      S.p.forEach((p, i) => {
        const u = i / (N - 1), s = u < 0.5 ? -1 : 1, w = Math.abs(u - 0.5) * 2;
        if (w > 0.28) { const e = (w - 0.28) / 0.72; p.set(ox + s * 0.42 + (g.x + s * STOLPE - ox - s * 0.42) * e, oy + 0.16 + (Y - oy - 0.16) * e - Math.sin(e * P) * 0.16 * (1 - spand), oz + (g.z - oz) * e); }
        else { const a = (w / 0.28) * P * 0.5; p.set(ox + s * Math.sin(a) * 0.42, oy + 0.16 - Math.cos(a) * 0.06, oz + Math.cos(a) * 0.4); }
      });
      S.band.satt(S.p, () => 0.105 - spand * 0.03);
      // Änden: till den storas svans, eller lös på golvet.
      const slut = haller ? oz + SVANS - 0.62 : oz + SVANS;
      S.q.forEach((p, i) => { const u = i / (M - 1), ner = haller ? Math.sin(u * P) * 0.1 * (1 - spand) : -(T + 0.12 - oy - 0.1) * mjuk(u, 0, 0.45); p.set(ox + (haller ? 0 : Math.sin(u * 7) * 0.24 * u), haller ? oy + 0.1 + u * 0.14 - ner : oy + 0.1 - ner, oz + 0.4 + (slut - oz - 0.4) * u); });
      S.svans.satt(S.q, (i) => (i === M - 1 ? 0.02 : 0.105 - spand * 0.03));
      // Prickarna visar vart den lilla kommer att flyga, och de blir fler ju mer det är spänt.
      if (q.vem !== null && !vy.film) {
        const k = L.siktad(n), mx = k >= 0 ? g.luckor[k] : g.x + q.sikt, antalet = Math.round(2 + 5 * klam(spand / F.racker));
        const fram = L.andel(n);
        for (let i = 1; i <= antalet; i++) { const w = i / 7, u = w * fram; prickar.satt(ox + (mx - ox) * w, oy + 0.35 - 0.35 * u + 4 * F.flyg.hojd * u * (1 - u), oz + (g.mur + 0.5 - oz) * w, [0, 0, 0], 1 - i * 0.055 + (k >= 0 ? Math.sin(t * 6 - i) * 0.1 : -0.2)); }
      }
      // Luckorna glider isär, och lamporna fylls en i taget strax innan.
      g.luckor.forEach((x, k) => {
        const oppen = L.ute[n] >= 1 ? 1 : L.luckor[n][k], skak = L.sedan.duns < 0.35 ? Math.sin(t * 60) * 0.03 : 0, tand = L.ute[n] >= 1 ? 0 : L.lampa(n, k) * 3;
        for (const s of [-1, 1]) halva.satt(x + s * (HAL.b * 0.5 + 0.02 + oppen * (HAL.b + 0.06)) + skak, T + (HAL.upp + HAL.ner) / 2, g.mur + 0.62);
        for (let i = 0; i < 3; i++) lampor.satt(x + (i - 1) * 0.55, T + HAL.upp + 0.42, g.mur + 0.66, [0, 0, 0], 1 + (tand >= 3 ? 0.18 : 0), tand >= 3 ? GRON : B.copy(SLACKT).lerp(ANG, klam((tand - i) * 3)));
      });
      const h = 1.9 * (1 - mjuk(L.ute[n], 0, 1)) + 0.04;
      if (L.ute[n] < 1) grind.satt(g.grind, T, g.mur, [0, 0, 0], [1, h, 1]);
    });
    for (const s of alla) s.klar();
  });
}
