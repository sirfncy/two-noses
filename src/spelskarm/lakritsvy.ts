import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fabriken } from '../regler/fabriken';
import { HAL, STOLPE } from '../regler/lakritssnoret';
import { hjulform } from './ballongvy';
import { hoppain } from './fabriksband';
import { kexmur } from './fabrikshall';
import { gele, klam, mjuk, P, polkaror, Skara, synsVid, TON, vitt } from './fabriksform';
import { boll, cyl, ihop, lada, pa, ring, sak, svarv } from './former';
import { VEMFARG } from './ringar';
import { Slang } from './slang';
import { Tamp } from './tamp';
import type { Pensel, Varldsvy } from './varldsvy';

/** Lakritssnöret i bild: stolparna och snöret med öglan, grinden, den första muren med luckan och lamporna ovanför, och den andra med hålet som åker fram och tillbaka i en rem. */
const F = INST.fabrik.lakrits, BLA = VEMFARG.skall, GUL = VEMFARG.klibb, V3 = THREE.Vector3;
const MURH = 1.95, N = 30, M = 18;
/** Remmen med hålet: så brett är varje led, så långt utanför hålet börjar de, och så stora är kugghjulen som drar den. */
const LED = 0.42, KANT = HAL.b + 0.17, KUGG = 0.46;
/** En grind av polkagrisar, en meter hög. Den dras ner i golvet, så att den aldrig skymmer. b är halva bredden. */
export const polkagrind = (b: number) => ihop([...[-0.95, -0.48, 0, 0.48, 0.95].map((x) => polkaror([[(x * b) / 1.35, 0, 0], [(x * b) / 1.35, 1, 0]], 0.13, { sidor: 10, steg: 0.2 })), ...[0.3, 0.75].map((y) => pa(lada(b * 2, 0.09, 0.16, TON.citron, 0.04), 0, y, 0))]);
export const grindstolpar = (x: number, y: number, z: number, b: number) => [-1, 1].flatMap((s) => [polkaror([[x + s * (b + 0.2), y, z], [x + s * (b + 0.2), y + 2.3, z]], 0.2, { sidor: 14 }), pa(boll(0.3, TON.citron, 14), x + s * (b + 0.2), y + 2.46, z), pa(gele(0.46, 0.32, TON.mint), x + s * (b + 0.2), y, z)]);
/** Knuten som den lilla biter av: en rosett i blått. Origo är mitt i den, och rosetten ligger i planet som tittar mot kameran. */
export const knutform = () => ihop([pa(boll(0.15, '#57a8ee', 12), 0, 0, 0), ...[-1, 1].flatMap((s) => [pa(ring(0.17, 0.055, BLA), s * 0.24, 0.07, 0, [0, 0, s * 0.35], [1.25, 0.85, 1]), pa(cyl(0.05, 0.075, 0.34, '#7dbdf5', 8), s * 0.13, -0.24, 0.02, [0, 0, s * 0.45])])]);
export function lakritsvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const { v } = vy, L = f.lakritsen, { topp: T, steg } = L.d, FARG = ['#c7a4ea', '#efe2ff'] as const;
  steg.forEach((g, n) => {
    // Muren: kex med hål i, och en ram av godis runt varje lucka.
    const w = HAL.b + (g.aker ?? 0), kanter = [...g.luckor.map((x) => [x - w - 0.2, x + w + 0.2]), [g.grind - g.b - 0.4, g.grind + g.b + 0.4]].sort((a, b) => a[0] - b[0]);
    let x0 = -13.6;
    for (const [i, [a, b]] of [...kanter, [13.6, 0]].entries()) { stort(g.mur, ...kexmur(x0, a, g.mur, MURH, 41 + n * 9 + i, FARG).map((q) => q.translate(0, T, 0))); x0 = b; }
    for (const x of g.luckor) if (g.aker) {
      // Ett långt fönster med låga kex under och en skena över. Stolparna i kanterna är så breda att lederna försvinner in bakom dem.
      const my = T + (HAL.upp + HAL.ner) / 2, h = HAL.upp - HAL.ner;
      stort(g.mur, ...kexmur(x - w - 0.2, x + w + 0.2, g.mur, HAL.ner + 0.06, 83, FARG).map((q) => q.translate(0, T, 0)),
        ...[-1, 1].map((s) => pa(lada(0.62, h + 0.62, 1.1, BLA, 0.14), x + s * (w + 0.26), my + 0.1, g.mur)),
        pa(lada(w * 2 + 0.4, 0.3, 0.8, '#e8ba78', 0.1), x, T + HAL.upp + 0.17, g.mur), pa(lada(w * 2 + 0.4, 0.14, 0.9, TON.gradde, 0.06), x, T + HAL.upp + 0.36, g.mur),
        // Axlarna som kugghjulen sitter på.
        ...[-1, 1].map((s) => pa(cyl(0.1, 0.1, 0.7, TON.gradde, 10), x + s * (w - 0.5), T + HAL.upp + 0.3, g.mur + 0.4, [P / 2, 0, 0])));
    } else {
      const h = HAL.upp - HAL.ner, my = T + (HAL.upp + HAL.ner) / 2;
      stort(g.mur, pa(lada(HAL.b * 2 + 0.5, HAL.ner, 0.9, '#e8ba78', 0.08), x, T + HAL.ner / 2, g.mur), pa(lada(HAL.b * 2 + 0.5, 0.4, 0.9, '#e8ba78', 0.1), x, T + HAL.upp + 0.2, g.mur),
        // Ramen, och skenan som halvorna glider i.
        ...[-1, 1].map((s) => pa(lada(0.2, h + 0.2, 1.05, BLA, 0.08), x + s * (HAL.b + 0.08), my, g.mur)), ...[HAL.ner - 0.05, HAL.upp + 0.05].map((y) => pa(lada(HAL.b * 4 + 0.6, 0.16, 0.34, TON.gradde, 0.06), x, T + y, g.mur + 0.62)),
        // Lamporna sitter på en skylt ovanför.
        pa(lada(1.8, 0.5, 0.24, '#6b4a86', 0.16), x, T + HAL.upp + 0.42, g.mur + 0.52));
    }
    // Grindens två stolpar.
    stort(g.mur, ...grindstolpar(g.grind, T, g.mur, g.b));
    // Kilen där snöret till grinden sitter fast.
    stort(g.kil[1], pa(svarv([[0, 0], [0.42, 0], [0.42, 0.08], [0.22, 0.2], [0, 0.22]], TON.gradde, 18), g.kil[0], T, g.kil[1]), polkaror([[g.kil[0], T, g.kil[1]], [g.kil[0], T + 0.52, g.kil[1]]], 0.11, { sidor: 10, steg: 0.16 }), pa(boll(0.15, BLA, 12), g.kil[0], T + 0.58, g.kil[1]));
    // Snörets stolpar.
    stort(g.z, ...[-1, 1].flatMap((s) => [polkaror([[g.x + s * STOLPE, T, g.z], [g.x + s * STOLPE, T + 1.25, g.z]], 0.19, { sidor: 14 }), pa(boll(0.27, TON.rosamork, 14), g.x + s * STOLPE, T + 1.38, g.z), pa(gele(0.44, 0.3, TON.mint), g.x + s * STOLPE, T, g.z)]));
  });

  // ---------- Det som rör sig ----------
  const antal = steg.reduce((s, q) => s + (q.aker ? 0 : q.luckor.length), 0), visad = steg.map((q, n) => q.luckor.map((_, k) => (L.ute[n] >= 1 ? 1 : L.luckor[n][k])));
  const halva = new Skara(vy, ihop([pa(lada(HAL.b + 0.06, HAL.upp - HAL.ner, 0.16, '#ff9bb6', 0.05), 0, 0, 0), ...[-0.5, 0, 0.5].map((y) => pa(lada(HAL.b - 0.08, 0.2, 0.06, '#fff0f4', 0.03), 0, y, 0.08)), pa(cyl(0.09, 0.09, 0.12, TON.gradde, 12), 0, 0, 0.12, [P / 2, 0, 0])]), antal * 2);
  const lampor = new Skara(vy, ihop([pa(boll(0.19, '#ffffff', 14), 0, 0, 0)]), antal * 3, { farger: true, skugga: false });
  const grind = new Skara(vy, polkagrind(steg[0].b), 2);
  const prickar = new Skara(vy, boll(0.13, '#ffffff', 12), 14, { kant: 0.03, skugga: false, farger: true });
  // Remmen: leder av godis, ramen runt hålet, kugghjulen som drar den och siktet på den.
  const hojd = HAL.upp - HAL.ner, leder = new Skara(vy, ihop([pa(lada(LED - 0.05, hojd, 0.16, '#ffffff', 0.07), 0, 0, 0), ...[-0.42, 0.42].map((y) => pa(boll(0.07, '#fff6ea', 8), 0, y, 0.09))]), 2 * Math.ceil((HAL.b + 2 * Math.max(...steg.map((q) => q.aker ?? 0))) / LED), { farger: true, skugga: false });
  const ram = new Skara(vy, ihop([...[-1, 1].map((s) => pa(lada(0.2, hojd + 0.1, 0.34, BLA, 0.08), s * (HAL.b + 0.06), 0, 0)), ...[-1, 1].map((s) => pa(lada(HAL.b * 2 + 0.3, 0.13, 0.34, BLA, 0.06), 0, s * (hojd / 2 - 0.02), 0))]), 1);
  const hjul = new Skara(vy, hjulform('#ffbf4a', '#fff1cc'), 2), sikte = new Skara(vy, ihop([ring(0.62, 0.085, '#ffffff'), ...[0, 1, 2, 3].map((k) => pa(lada(0.3, 0.12, 0.12, '#ffffff', 0.04), Math.cos((k * P) / 2) * 0.62, Math.sin((k * P) / 2) * 0.62, 0, [0, 0, (k * P) / 2]))]), 1, { farger: true, skugga: false });
  const mork = new THREE.Color(TON.lakrits), rand = new THREE.Color('#e63f52'), farg = (_i: number, j: number) => (j % 4 === 0 ? rand : mork);
  const ANG = new THREE.Color(GUL), SLACKT = new THREE.Color('#8d72a8'), GRON = new THREE.Color('#7fe08a'), PRICK = new THREE.Color('#7dbdf5'), LEDER = [new THREE.Color('#ff9bb6'), new THREE.Color('#ffd0dc')];
  const snoren = steg.map((g, n) => {
    const allt = vitt(vy, g.z + 1, 10), band = new Slang(N, 8, farg, 0.03), [ax, az] = L.anden(n), tamp = new Tamp(vy, 'klibb', [ax, T, az], 0.085, [TON.lakrits, '#e63f52']);
    allt.add(band.g);
    const krets = vy.ring(0.85, 'klibb', 'hall', ax, T + 0.06, az);
    // När han just har slagit i muren väntar märket tills han är förbi det, annars står knappen framför honom.
    hoppain(vy, 'skall', T, g.z, `ogla${n}`, () => { const [x, , z] = L.ogla(n), bakom = L.sedan.duns < 1.6 && v.hundar[L.E].z < z + 0.7; return !bakom && (n === 0 || L.loss[n - 1]) && L.snoren[n].vem === null && L.ute[n] < 1 && !L.flykt && Math.abs(v.hundar[L.E].y - T) < 1 && v.hundar[L.E].z > g.mur && v.hundar[L.E].z < g.z + 14 ? [x - 0.8, z + 0.9] : null; }, 6);
    // Snöret till grinden: från grindens överkant upp över den ena stolpen och ner till knuten vid kilen.
    const bakom = vitt(vy, g.mur - 1, 8), lina = new Slang(M, 7, (i) => (i % 3 ? new THREE.Color('#fff3dc') : new THREE.Color(BLA)), 0.026), knut = sak(knutform(), 0.03);
    bakom.add(lina.g, knut);
    return { band, tamp, krets, lina, knut, slapp: 0, sikt: 0, vid: 0, bit: vy.ring(0.8, 'skall', 'klick', g.kil[0], T + 0.05, g.kil[1]), p: Array.from({ length: N }, () => new V3()), q: Array.from({ length: M }, () => new V3()) };
  });
  const B = new THREE.Color(), V = new V3();

  vy.uppdatera.push((t, dt) => {
    const alla = [halva, lampor, grind, prickar, leder, ram, hjul, sikte];
    for (const s of alla) s.borja();
    steg.forEach((g, n) => {
      const q = L.snoren[n], S = snoren[n], syns = synsVid(vy, g.mur, 44, 14), [ox, oy, oz] = L.ogla(n), haller = q.halls;
      S.krets.rita(t, dt, { visa: syns && q.vem !== null && !haller && !vy.film, nara: true, haller });
      if (!syns) return;
      // Snöret: från den ena stolpen ner runt den som sitter i öglan och upp till den andra.
      const Y = T + 1.12, spand = klam(q.drag);
      S.p.forEach((p, i) => {
        const u = i / (N - 1), s = u < 0.5 ? -1 : 1, w = Math.abs(u - 0.5) * 2;
        if (w > 0.28) { const e = (w - 0.28) / 0.72; p.set(ox + s * 0.42 + (g.x + s * STOLPE - ox - s * 0.42) * e, oy + 0.16 + (Y - oy - 0.16) * e - Math.sin(e * P) * 0.16 * (1 - spand), oz + (g.z - oz) * e); }
        else { const a = (w / 0.28) * P * 0.5; p.set(ox + s * Math.sin(a) * 0.42, oy + 0.16 - Math.cos(a) * 0.06, oz + Math.cos(a) * 0.4); }
      });
      S.band.satt(S.p, () => 0.105 - spand * 0.03);
      // Änden: i den storas mun, eller lös på golvet.
      S.tamp.rita(t, dt, V.set(ox + 0.08, oy + 0.12, oz + 0.38), haller ? L.K : null);
      // Snöret som håller uppe grinden. När det är av far den lösa änden upp över stolpen, och grinden faller.
      const loss = L.loss[n], sida = Math.sign(g.kil[0] - g.grind), hx = g.grind + sida * (g.b + 0.2), hy = T + 2.42, gy = T + 1.9 * (1 - L.ute[n] ** 2);
      S.slapp = loss ? Math.min(1, S.slapp + dt / 0.4) : 0;
      const nara = !loss && L.over(n, v.hundar[L.E]), e = mjuk(S.slapp, 0, 1), ex = g.kil[0] + (hx + sida * 0.16 - g.kil[0]) * e, ey = T + 0.44 + (hy - 0.9 - T - 0.44) * e + Math.sin(e * P) * 1.1, ez = g.kil[1] + (g.mur - 0.3 - g.kil[1]) * e;
      S.q.forEach((p, i) => {
        if (i < 4) p.set(g.grind + sida * (g.b - 0.22) + (hx - g.grind - sida * (g.b - 0.22)) * (i / 4), gy + (hy - gy) * (i / 4), g.mur);
        else { const u = (i - 4) / (M - 5); p.set(hx + (ex - hx) * u, hy + (ey - hy) * u - Math.sin(u * P) * (0.1 + Math.sin(S.slapp * P) * 0.5), g.mur + (ez - g.mur) * u); }
      });
      S.lina.satt(S.q, (i) => (i === M - 1 ? 0.03 : 0.055));
      S.knut.visible = !loss;
      S.knut.position.set(g.kil[0], T + 0.44, g.kil[1] + 0.12);
      S.knut.rotation.z = nara ? Math.sin(t * 6) * 0.16 : 0;
      S.bit.rita(t, dt, { visa: nara && !vy.film, nara });
      // Prickarna visar vart den lilla kommer att flyga, och de blir fler ju mer det är spänt.
      if (q.vem !== null && !vy.film) {
        // Vid hålet som åker blir de gröna, och siktet på remmen med dem, när ett släpp leder rakt igenom.
        const nu = !!g.aker && spand > F.racker && L.gar(n), mx = g.x + q.sikt, antalet = Math.round(2 + 5 * klam(spand / F.racker)), fram = L.andel(n);
        if (g.aker) (S.sikt = Math.min(1, S.sikt + dt / 0.14)), (S.vid = mx), sikte.satt(mx, T + (HAL.upp + HAL.ner) / 2, g.mur + 0.62, [0, 0, 0], (nu ? 1.16 : 1) * mjuk(S.sikt), nu ? GRON : PRICK);
        for (let i = 1; i <= antalet; i++) { const w = i / 7, u = w * fram; prickar.satt(ox + (mx - ox) * w, oy + 0.35 - 0.35 * u + 4 * F.flyg.hojd * u * (1 - u), oz + (g.mur + 0.5 - oz) * w, [0, 0, 0], 1 - i * 0.055 + Math.sin(t * 6 - i) * 0.1, nu ? GRON : PRICK); }
      } else if (S.sikt > 0) {
        // Siktet krymper bort när hon har släppt.
        S.sikt = Math.max(0, S.sikt - dt / 0.16);
        if (S.sikt > 0) sikte.satt(S.vid, T + (HAL.upp + HAL.ner) / 2, g.mur + 0.62, [0, 0, 0], 1.16 * mjuk(S.sikt), GRON);
      }
      if (g.aker) {
        const mitt = g.x + L.halet(n), w = HAL.b + g.aker, my = T + (HAL.upp + HAL.ner) / 2, skak = L.sedan.duns < 0.35 ? Math.sin(t * 60) * 0.03 : 0;
        ram.satt(mitt + skak, my, g.mur + 0.05);
        for (const s of [-1, 1]) for (let j = 0; j * LED < w + g.aker - HAL.b; j++) { const x = mitt + s * (KANT + (j + 0.5) * LED); if (Math.abs(x - g.x) < w + 0.3) leder.satt(x + skak, my, g.mur, [0, 0, 0], 1, LEDER[j % 2]); }
        for (const s of [-1, 1]) hjul.satt(g.x + s * (w - 0.5), T + HAL.upp + 0.3, g.mur + 0.66, [0, 0, (s * 0.2) - (mitt - g.x) / KUGG], KUGG);
      } else g.luckor.forEach((x, k) => {
        // Luckorna glider isär, och lamporna fylls en i taget strax innan.
        const mal = L.ute[n] >= 1 ? 1 : L.luckor[n][k], oppen = (visad[n][k] += klam(mal - visad[n][k], -dt / 0.09, dt / 0.09)), skak = L.sedan.duns < 0.35 ? Math.sin(t * 60) * 0.03 : 0, tand = L.ute[n] >= 1 ? 0 : L.lampa(n, k) * 3;
        for (const s of [-1, 1]) halva.satt(x + s * (HAL.b * 0.5 + 0.02 + oppen * (HAL.b + 0.06)) + skak, T + (HAL.upp + HAL.ner) / 2, g.mur + 0.62);
        for (let i = 0; i < 3; i++) lampor.satt(x + (i - 1) * 0.55, T + HAL.upp + 0.42, g.mur + 0.66, [0, 0, 0], 1 + (tand >= 3 ? 0.18 : 0), tand >= 3 ? GRON : B.copy(SLACKT).lerp(ANG, klam((tand - i) * 3)));
      });
      // Den faller fortare och fortare.
      const h = 1.9 * (1 - L.ute[n] ** 2) + 0.04;
      if (L.ute[n] < 1) grind.satt(g.grind, T - 0.12 * mjuk(L.ute[n], 0.85, 1), g.mur, [0, 0, 0], [1, h, 1]);
    });
    for (const s of alla) s.klar();
  });
}
