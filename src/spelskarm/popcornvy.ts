import * as THREE from 'three';
import type { Fabriken } from '../regler/fabriken';
import { GANGER, STEG } from '../regler/popcornet';
import { kragror, mjuk, P, polkaror, Skara, synsVid, TON, type G, type P3 } from './fabriksform';
import { boll, cyl, farga, hud, ihop, lada, pa, ring, ror, slump, svarv } from './former';
import { Visare } from './pilar';
import { tassmarke, VEMFARG } from './ringar';
import { Repen } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Popcornkitteln i bild: bälgen med slangen till elden, kitteln med termometern, röret med locket, rännan på hyllan, kullen och chokladtrappan. */
const BLA = VEMFARG.skall, GUL = VEMFARG.klibb, V3 = THREE.Vector3, KOPPAR = '#e8875a', KORN = 90;
/** Ett popcorn: några puffar runt en liten gul mitt. */
const popcornform = (): G => ihop([boll(0.12, '#ffe08a', 6), ...([[0.1, 0.06, 0], [-0.08, 0.09, 0.05], [0.01, 0.03, 0.11], [0, 0.05, -0.1], [0.02, 0.13, 0.02]] as const).map(([x, y, z], i) => pa(boll(0.1, i % 3 ? '#fffaf0' : '#fff0c4', 6), x, y, z))]);
/** Kullen när den är färdig: en kon täckt av popcorn. */
function kullform(r: number, h: number): G {
  const rader = [1, 0.8, 0.55, 0.3, 0.1, 0.01], g: G[] = [farga(hud(rader.map((f, i): P3[] => Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * 2 * P, u = f * r * (1 + (slump(k, i) - 0.5) * 0.06); return [Math.cos(a) * u, h * (1 - f) - 0.06, Math.sin(a) * u]; })), true, false), '#ffeebf')];
  // Bara framsidan syns, resten ligger inne i hyllan.
  for (let i = 0; i < 230; i++) { const a = slump(i, 1) * P, f = Math.sqrt(slump(i, 2) * 0.98 + 0.01), s = 0.17 + slump(i, 3) * 0.11; g.push(pa(boll(s, i % 5 === 0 ? '#ffe08a' : i % 2 ? '#fffaf0' : '#fff3d0', 6), Math.cos(a) * f * r, h * (1 - f) - 0.02, Math.sin(a) * f * r, [slump(i, 4), i, 0], [1.2, 0.8, 1])); }
  return ihop(g);
}
const ARM = 1.75, NERE = -0.42, UPPE = 1.25;

export function popcornvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const { v } = vy, p = f.popcornet, { balg, kittel: k, lock, hylla, ranna, kulle, trappa, tratt: TRATT } = p.d, T = hylla.topp, FASTE: P3 = [TRATT.x - 0.7, T + 0.82, TRATT.z + 0.7];
  // ---------- Bälgen, slangen och spisen ----------
  stort(balg.z, pa(svarv([[0, 0], [balg.r + 0.16, 0], [balg.r + 0.14, 0.09], [balg.r, 0.11], [0, 0.11]], '#c98146', 32), balg.x, 0, balg.z),
    ror([[balg.x + balg.r - 0.05, 0.13, balg.z], [balg.x + balg.r + 0.6, 0.13, balg.z], [k.x - 2.5, 0.13, k.z + 1], [k.x - 1.35, 0.3, k.z + 0.5]], 0.13, GUL, 36, 10), ...[0.35, 1.1].map((d) => pa(cyl(0.19, 0.19, 0.14, TON.gradde, 12), balg.x + balg.r + d - 0.1, 0.13, balg.z - d * 0.08, [0, 0, P / 2])),
    // Spisen är en ring av kex med en öppning mot kameran, där elden syns.
    ...Array.from({ length: 9 }, (_, i) => { const a = P * 0.5 + 0.98 + (i / 8) * (2 * P - 1.96); return pa(lada(0.82, 0.92, 0.42, i % 2 ? '#e8ba78' : '#dba765', 0.1), k.x + Math.cos(a) * 1.42, 0.46, k.z + Math.sin(a) * 1.42, [0, -a + P / 2, 0]); }), pa(cyl(1.3, 1.3, 0.05, '#5b3524', 26), k.x, 0.03, k.z));
  // ---------- Röret från kitteln till locket ----------
  stort(lock.z, kragror([[k.x + 1.5, 1.8, k.z], [k.x + 2.2, 1.8, k.z], [k.x + 2.72, 1.35, k.z + 0.1], [k.x + 2.85, 0.6, lock.z], [k.x + 2.85, -0.2, lock.z]], 0.42, KOPPAR, '#c96a42', { var_: 1.2, sidor: 14 }),
    // Under golvet går det vidare till locket: en lång puckel visar var.
    pa(cyl(0.62, 0.68, 0.1, '#c96a42', 22), k.x + 2.85, 0.05, lock.z), pa(lada(lock.x - lock.r - k.x - 2.85, 0.14, 0.72, KOPPAR, 0.06), (lock.x - lock.r + k.x + 2.85) / 2, 0.04, lock.z),
    pa(svarv([[lock.r - 0.1, 0], [lock.r + 0.16, 0], [lock.r + 0.14, 0.14], [lock.r, 0.19], [lock.r - 0.1, 0.16], [lock.r - 0.1, 0]], KOPPAR, 30), lock.x, 0, lock.z), pa(cyl(lock.r - 0.06, lock.r - 0.06, 0.04, '#4a2c20', 26), lock.x, 0.03, lock.z));
  // ---------- Hyllan: tratten som fångar popcornen, och trappan av choklad på andra sidan ----------
  stort(TRATT.z, pa(svarv([[0, 0], [0.5, 0], [0.55, 0.35], [1.25, 1.35], [1.32, 1.35], [1.32, 1.46], [1.18, 1.46], [0.48, 0.5], [0, 0.42]], (_x, y) => (y > 1.3 ? BLA : TON.gradde), 28), TRATT.x, T, TRATT.z), polkaror([[TRATT.x + 1.5, T, TRATT.z - 0.4], [TRATT.x + 1.5, T + 2.7, TRATT.z - 0.4], [TRATT.x + 1, T + 3.2, TRATT.z - 0.3], [FASTE[0] + 0.1, T + 3.2, TRATT.z + 0.2]], 0.12, { sidor: 10 }));
  { const n = Math.round(T / STEG), djup = (hylla.till - trappa.till) / (n - 1);
    for (let i = 1; i < n; i++) { const y = T - i * STEG, z = hylla.till - (i - 0.5) * djup; stort(z, pa(lada(trappa.b, y, djup, i % 2 ? '#8a5636' : '#7a4a2e', 0.05), 0, y / 2, z), ...[-2, -1, 0, 1, 2].map((q) => pa(lada(trappa.b / 5 - 0.16, 0.05, djup - 0.16, i % 2 ? '#a2694a' : '#935c3e', 0.02), (q * trappa.b) / 5, y, z))); }
    for (const s of [-1, 1]) stort(hylla.till, polkaror([[s * (trappa.b / 2 + 0.16), T + 0.1, hylla.till - 0.05], [s * (trappa.b / 2 + 0.16), 0.1, trappa.till]], 0.17, { sidor: 12 })); }

  // ---------- Det som rör sig ----------
  const kitteln = new Skara(vy, ihop([
    svarv([[0, 0], [0.9, 0.02], [1.5, 0.3], [k.r - 0.02, 0.95], [k.r - 0.02, 1.25], [1.6, 1.68], [1.45, 1.74], [1.45, 1.86], [1.36, 1.92], [0.9, 2.16], [0.3, 2.3], [0, 2.32]], (_x, y) => (y > 1.7 ? (y > 1.88 ? '#f3a076' : '#ffcf8a') : y > 1.02 && y < 1.2 ? TON.gradde : KOPPAR), 40),
    pa(boll(0.17, TON.rod, 12), 0, 2.42, 0), ...[-1, 1].map((s) => pa(ring(0.3, 0.07, '#c96a42'), s * (k.r + 0.02), 1.35, 0, [0, P / 2, 0])),
    // Tutan sitter på locket och pekar uppåt.
    ror([[-0.7, 2.15, 0.2], [-0.82, 2.5, 0.25], [-1, 2.72, 0.3]], 0.07, '#ffcf4d', 8, 8), pa(cyl(0.2, 0.08, 0.26, '#ffcf4d', 14), -1.09, 2.82, 0.33, [0, 0, 0.7]),
    // Termometern. Överst är den blå: då är det den lillas tur.
    pa(lada(0.5, 1.5, 0.12, TON.gradde, 0.2), 0, 1.12, k.r - 0.03, [-0.05, 0, 0]), pa(boll(0.2, TON.rod, 14), 0, 0.5, k.r + 0.06), pa(lada(0.42, 0.26, 0.13, BLA, 0.1), 0, 1.7, k.r - 0.02, [-0.05, 0, 0]),
  ]), 1), pelare = new Skara(vy, pa(cyl(0.085, 0.085, 1, TON.rod, 10), 0, 0.5, 0), 1, { kant: 0, skugga: false });
  const veck = new Skara(vy, svarv([[0, 0], [1, 0], [0.86, 0.12], [1, 0.25], [0.86, 0.37], [1, 0.5], [0.86, 0.62], [1, 0.75], [0.86, 0.87], [0.98, 1], [0, 1]], (_x, y) => (Math.round(y * 8) % 2 ? '#a9583c' : '#d98058'), 26), 1), platta = new Skara(vy, ihop([pa(cyl(balg.r, balg.r, 0.1, '#ffd277', 32), 0, -0.05, 0), pa(ring(balg.r - 0.06, 0.06, GUL), 0, 0, 0, [P / 2, 0, 0]), tassmarke('klibb', 1.5).translate(0, 0.006, 0)]), 1);
  const locket = new Skara(vy, ihop([pa(cyl(lock.r - 0.02, lock.r - 0.02, 0.09, '#7dbdf5', 30), 0, 0.02, lock.r), pa(ring(lock.r - 0.08, 0.05, BLA), 0, 0.07, lock.r, [P / 2, 0, 0]), tassmarke('skall', 1.2).translate(0, 0.072, lock.r)]), 1);
  const eld = new Skara(vy, ihop([svarv([[0, 0], [0.2, 0.1], [0.22, 0.26], [0.1, 0.6], [0, 0.9]], '#ff9a3c', 9), pa(svarv([[0, 0], [0.12, 0.06], [0.12, 0.16], [0.04, 0.4], [0, 0.5]], '#ffe27a', 8), 0, 0, 0.12)]), 6, { kant: 0, skugga: false });
  // Rännan har gångjärnet i origo och pekar längs +z.
  const rannan = new Skara(vy, ihop([farga(hud([0, 1].map((n): P3[] => [[-0.42, 0.3], [-0.4, 0], [-0.2, -0.16], [0.2, -0.16], [0.4, 0], [0.42, 0.3], [0.34, 0.3], [0.3, 0.02], [0.14, -0.08], [-0.14, -0.08], [-0.3, 0.02], [-0.34, 0.3]].map(([x, y]): P3 => [x, y, n * ARM])), true, true), TON.rosamork), ...[0.05, 0.98].map((n) => ror([[-0.42, 0.32, n * ARM], [-0.42, 0, n * ARM], [0, -0.2, n * ARM], [0.42, 0, n * ARM], [0.42, 0.32, n * ARM]], 0.05, TON.gradde, 12, 6))]), 1);
  const hogen = new Skara(vy, kullform(kulle.r, T), 1), popcorn = new Skara(vy, popcornform(), KORN, { kant: 0.025, skugga: false }), rep = new Repen(10, 0.045), handtag = new Skara(vy, ihop([pa(ring(0.17, 0.06, BLA), 0, -0.1, 0), pa(boll(0.09, TON.gradde, 8), 0, 0.12, 0)]), 1);
  vy.rot.add(rep.g);
  const ringar = [vy.ring(balg.r + 0.42, 'klibb', 'klick', balg.x, 0.06, balg.z), vy.ring(lock.r + 0.46, 'skall', 'klick', lock.x, 0.06, lock.z), vy.ring(0.9, 'skall', 'klick', ranna.x, T + 0.06, ranna.z)];
  const pil = new Visare('klibb');
  pil.g.position.set(kulle.x, 2.6, kulle.z + 2.6);
  vy.rot.add(pil.g);
  const A = new V3(), B = new V3(), skarpt = { x: Math.sin(-0.72), z: Math.cos(-0.72) };
  let kul = p.hojd, varmt = 0, spets: P3 = [0, 0, 0];

  vy.uppdatera.push((t, dt) => {
    const alla = [kitteln, pelare, veck, platta, locket, eld, rannan, hogen, popcorn, handtag];
    for (const s of alla) s.borja();
    rep.borja();
    const syns = synsVid(vy, k.z, 46, 16);
    ringar[0].rita(t, dt, { visa: syns && !p.klar && !vy.film, nara: p.hoppar === null && p.tutar <= 0 && vy.lockar(balg.x, balg.z, 3.4, (q) => q.formaga === 'klibb'), haller: false });
    const e = v.hundar[p.E], uppe = p.uppe(e);
    ringar[1].rita(t, dt, { visa: syns && !p.klar && !vy.film && (!uppe || p.drar), nara: p.hoppar !== null, haller: false });
    ringar[2].rita(t, dt, { visa: syns && !p.drar && !vy.film && uppe, nara: true, haller: false });
    pil.rita(t, dt, syns && p.klar && !vy.film && v.hundar[p.K].z > hylla.fran && v.hundar[p.K].y < 1.4);
    if (syns) {
      const { tramp, sky, puff } = p.sedan, hopp = p.hoppar !== null, tut = p.tutar > 0, skak = tut ? 1 : hopp ? 0.35 : 0;
      varmt += ((p.klar ? 0 : p.varme) - varmt) * Math.min(1, dt * 10);
      kitteln.satt(k.x + Math.sin(t * 41) * 0.05 * skak, 0.9 + Math.abs(Math.sin(t * 23)) * 0.05 * skak, k.z, [0, 0, Math.sin(t * 33) * 0.03 * skak]);
      pelare.satt(k.x, 1.44, k.z + k.r + 0.06, [-0.05, 0, 0], [1, 0.06 + varmt * 1.12, 1]);
      for (let i = 0; i < 5; i++) { const s = (0.7 + varmt * 1.2) * (0.85 + 0.2 * Math.sin(t * (7 + i) + i * 2)) * (tramp < 0.3 ? 1.25 : 1); eld.satt(k.x + (i - 2) * 0.42, 0.05, k.z + 1.35 - Math.abs(i - 2) * 0.14, [0, 0, Math.sin(t * 5 + i) * 0.12], p.klar ? 0.45 : s); }
      if (tut && slump(Math.floor(t * 30), 2) > 0.45) vy.puff(k.x - 1.15, 3.8, k.z + 0.35, '#ffffff', 2, 3);
      // Bälgen trycks ihop av varje tramp och reser sig igen.
      const ner = tramp < 0.4 ? Math.sin(Math.min(1, tramp / 0.07) * P * 0.5) * (1 - mjuk(tramp, 0.1, 0.4)) : 0, pa_ = Math.hypot(v.hundar[p.K].x - balg.x, v.hundar[p.K].z - balg.z) < balg.r + 0.1 ? 1 : 0, H = 0.27 - 0.13 * ner + (1 - pa_) * 0.1;
      veck.satt(balg.x, 0.08, balg.z, [0, 0, 0], [balg.r * (0.94 + ner * 0.08), Math.max(0.04, H - 0.14), balg.r * (0.94 + ner * 0.08)]);
      platta.satt(balg.x, H, balg.z);
      // Locket hoppar när kornen hoppar, och slås upp när skyn far ut.
      const opp = sky < 1.5 ? mjuk(sky, 0, 0.1) * (1 - mjuk(sky, 1.15, 1.5)) * 1.9 : puff < 0.45 ? Math.sin((puff / 0.45) * P) * 0.5 : hopp ? Math.abs(Math.sin(t * 17)) * 0.16 : tut ? Math.abs(Math.sin(t * 29)) * 0.09 : 0;
      locket.satt(lock.x, 0.16, lock.z - lock.r, [-opp, 0, 0]);
      const fall = UPPE + (NERE - UPPE) * p.ranna * p.ranna, vrid = -0.72;
      rannan.satt(...FASTE, [-fall, vrid, 0]);
      spets = [FASTE[0] + skarpt.x * Math.cos(fall) * ARM, FASTE[1] + Math.sin(fall) * ARM, FASTE[2] + skarpt.z * Math.cos(fall) * ARM];
      // Snöret från rännans spets ner till den lilla.
      if (!p.drar || p.ranna < 1) { const y = T + 0.72 - p.ranna * 0.4; rep.lagg(A.set(...spets), B.set(ranna.x, y + 0.14, ranna.z), 0.06); handtag.satt(ranna.x, y, ranna.z, [0, 0, Math.sin(t * 2) * 0.1]); }
      // ---------- Popcornen ----------
      kul += (p.hojd - kul) * Math.min(1, dt * 14);
      if (kul > 0.05) hogen.satt(kulle.x, 0, kulle.z, [0, 0, 0], kul / T);
      // Några hoppar runt locket medan kitteln poppar.
      if (hopp || puff < 0.8) for (let i = 0; i < (hopp ? 9 : 5); i++) { const q = hopp ? (t * 2.1 + slump(i, 1)) % 1 : puff / 0.8, a = i * 2.4 + Math.floor(t * 2.1 + slump(i, 1)) * 1.3; popcorn.satt(lock.x + Math.cos(a) * q * 0.9, 0.2 + 4 * 0.8 * q * (1 - q), lock.z + Math.sin(a) * q * 0.9, [q * 9, i, 0], 0.9); }
      // Skyn: upp ur röret, i en båge in över hyllan och ner i tratten.
      if (sky < 2) for (let i = 0; i < 46; i++) {
        const q = (sky - i * 0.011) / (0.85 + slump(i, 2) * 0.3);
        if (q <= 0 || q >= 1) continue;
        const sp = Math.sin(q * P), x = lock.x + (TRATT.x - lock.x) * q ** 1.7 + (slump(i, 3) - 0.5) * 2.6 * sp, z = lock.z + (TRATT.z - lock.z) * q ** 1.5 + (slump(i, 4) - 0.5) * 2 * sp, y = 0.3 + (T + 1.2) * q + 4 * (1.6 + slump(i, 5) * 1.1) * q * (1 - q);
        popcorn.satt(x, y, z, [q * 8 + i, i, q * 5], 1.15 + slump(i, 6) * 0.7);
      }
      // Det som ligger i tratten, och det som rullar ner i rännan medan kullen växer.
      const rinner = p.ranna >= 1 && sky > 0.7 && sky < 1.9 || (p.ranna >= 1 && p.hojd < (T * p.antal) / GANGER - 0.01), full = p.ranna < 1 ? p.antal / GANGER : 0;
      if (full > 0 && sky > 0.9) for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22) * 0.95; popcorn.satt(TRATT.x + Math.cos(a) * r, T + 1.12 + full * 0.35 - r * 0.12, TRATT.z + Math.sin(a) * r, [i, i * 2, 0], 1.5); }
      if (rinner) for (let i = 0; i < 24; i++) {
        const q = (t * 1.5 + i / 24) % 1, l = q * 1.55, i_r = Math.min(1, l), sid = (slump(i, 7) - 0.5) * 0.34, bort = Math.max(0, l - 1);
        popcorn.satt(FASTE[0] + skarpt.x * ARM * i_r + sid + (kulle.x - spets[0]) * bort, FASTE[1] + Math.sin(NERE) * ARM * i_r + 0.08 - bort * bort * 2.6, FASTE[2] + skarpt.z * ARM * i_r + sid * 0.4, [q * 14, i, 0], 1.15);
      }
    }
    for (const s of alla) s.klar();
    rep.klar();
  });
}
