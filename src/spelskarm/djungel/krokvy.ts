import * as THREE from 'three';
import { KROK, type Krokodil } from '../../regler/djungel/krokodilfloden';
import { boll, cyl, farga, hud, ihop, kantad, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { Repen } from '../slang';
import { Tamp } from '../tamp';
import { blanda, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { blunda, oga, ogonlock } from './dinos';
import { F } from './farg';
import { FLODEN, FLODYTA, golvet } from './mark';
import { P, jatteblomma, mossten, type G, type V3 } from './vaxter';

const LED = 0.72;
interface Skinn { rygg: string; stig: string; sida: string; fjall: string }
const SKINN: Skinn[] = [
  { rygg: '#7fb654', stig: '#b7d774', sida: '#5a9850', fjall: '#4b8248' }, { rygg: '#62ad86', stig: '#a3dba6', sida: '#458b73', fjall: '#3a7768' }, { rygg: '#a3ae4e', stig: '#d8d77c', sida: '#7d8a41', fjall: '#6b7438' },
];
/** Ett tvärsnitt av kroppen: platt ovanpå och runt nertill. */
const snitt = (z: number, b: number, topp: number, h: number): V3[] => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * P * 2 - P / 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.62 * b, topp - h + (s > 0 ? Math.abs(s) ** 0.42 : -(Math.abs(s) ** 0.8)) * h, z] as V3; });
const lock_ = (rad: V3[]): V3[] => { const m = rad.reduce((a, q) => [a[0] + q[0] / rad.length, a[1] + q[1] / rad.length, q[2]] as V3, [0, 0, 0] as V3); return rad.map((q) => [m[0] + (q[0] - m[0]) * 0.05, m[1] + (q[1] - m[1]) * 0.05, q[2]] as V3); };
/** En kropp genom flera tvärsnitt, stängd i båda ändarna. */
const kropp = (rader: [z: number, b: number, topp: number, h: number][], f: (x: number, y: number, z: number) => string): G => { const r = rader.map((q) => snitt(...q)); return kantad(farga(hud([lock_(r.at(-1)!), ...[...r].reverse(), lock_(r[0])], false, false), f)); };
interface Bild { g: THREE.Group; kake: THREE.Object3D; lock: THREE.Object3D[]; svans: THREE.Object3D; vag: number; steg: number }
/** En krokodil som ligger i ytan. Ryggen är platt och har en ljus stig i mitten, så att man ser att det går att gå på den. */
function krokodil(sam: Samling, p: Skinn, fro: number, munkorg: boolean): Bild {
  const g = new THREE.Group(), farg = (x: number, y: number, z: number) => (y < -0.3 ? '#f2e8bd' : Math.abs(x) < 0.4 + Math.sin(z * 3.2 + fro) * 0.07 && y > 0.05 ? p.stig : Math.abs(x) > 0.86 || y < 0 ? p.sida : p.rygg);
  const d: G[] = [
    kropp([[-2.75, 0.42, 0.06, 0.24], [-2.3, 0.66, 0.2, 0.36], [-1.5, 0.94, KROK.topp, 0.46], [-0.4, 1.06, KROK.topp, 0.5], [0.4, 1, KROK.topp, 0.48], [LED + 0.12, 0.8, KROK.topp - 0.04, 0.4]], farg),
    // Underkäken med den rosa tungan i.
    kropp([[LED - 0.1, 0.72, -0.06, 0.24], [1.5, 0.68, -0.08, 0.2], [2.3, 0.58, -0.09, 0.17], [2.72, 0.4, -0.12, 0.14]], (_x, y) => (y > -0.14 ? '#e86f7f' : '#f2e8bd')),
    kantad(pa(boll(1, '#ff97a3', 12), 0, -0.06, 1.55, [0, 0, 0], [0.42, 0.09, 0.85]), 0.6), kantad(pa(boll(0.6, '#7c2f4a', 10), 0, 0.02, LED + 0.12, [0, 0, 0], [1.05, 0.34, 0.2]), 0),
    ...[-1, 1].flatMap((k) => [0.35, -1.5].map((z) => kantad(ror([[k * 0.85, -0.15, z], [k * 1.3, -0.12, z + 0.18], [k * 1.42, -0.4, z + 0.4]], 0.17, p.sida, 5, 7), 0.8))),
  ];
  for (let z = -2.2; z < 0.5; z += 0.45) for (const k of [-1, 1]) for (const [x, r] of [[0.52, 0.13], [0.84, 0.12]] as const) d.push(kantad(pa(boll(r, p.fjall, 6), k * x * (z < -1.7 ? 0.72 : 1), z < -1.7 ? 0.16 : x > 0.7 ? 0.2 : KROK.topp, z + (x > 0.7 ? 0.2 : 0), [0, 0, 0], [0.8, 0.62, 1.35]), 0.5));
  if (munkorg) d.push(kantad(pa(ring(0.66, 0.06, '#ecd9a6', P * 2, [6, 20]), 0, -0.02, 2.05, [0, 0, 0], [1, 0.5, 1]), 0.6));
  const led = sam.sak(ihop(d));
  // Överkäken med ögonen och näsborrarna. Den fälls upp när den gäspar.
  const kake = sam.sak([
    kropp([[-0.12, 0.76, 0.2, 0.2], [0.5, 0.72, 0.21, 0.18], [1.3, 0.62, 0.17, 0.15], [1.8, 0.52, 0.17, 0.15], [2.02, 0.34, 0.1, 0.1]], (x, y, z) => (y < -0.06 ? '#e86f7f' : Math.abs(x) < 0.3 && z < 1.4 ? p.stig : p.rygg)),
    ...[-1, 1].flatMap((k) => [kantad(pa(boll(0.27, p.rygg, 10), k * 0.52, 0.22, 0.18), 0.8), ...oga(k * 0.56, 0.36, 0.28, 0.17, k * 0.5, 0.25, [10, 8]), kantad(pa(boll(0.11, p.fjall, 7), k * 0.2, 0.18, 1.82), 0.6)]),
    ...[-1, 1].flatMap((k) => [0.55, 0.95, 1.35, 1.7].map((z, i) => kantad(pa(farga(new THREE.ConeGeometry(0.075, 0.2, 6), '#fffdf0'), k * (0.62 - i * 0.055), -0.12, z, [P, 0, 0]), 0.5))),
  ]);
  kake.position.set(0, 0.02, LED);
  const lock = [-1, 1].map((k) => { const l = sam.sak(ogonlock(0.17, p.sida)); l.rotation.order = 'YXZ'; l.position.set(k * 0.56, 0.36, 0.28); l.rotation.y = k * 0.5; kake.add(l); return l; });
  const svans = sam.sak([kantad(ror([[0, -0.05, 0.1], [0, -0.1, -0.5], [0.12, -0.16, -1.1], [0.3, -0.24, -1.7]], 0.27, p.rygg, 9, 8)), ...[0, 1, 2, 3].map((i) => kantad(pa(farga(new THREE.ConeGeometry(0.12, 0.26, 5), p.fjall), i * i * 0.025, 0.14 - i * 0.03, -0.2 - i * 0.36, [-0.3, 0, 0]), 0.6))]);
  svans.position.set(0, 0, -2.45);
  g.add(led, kake, svans);
  return { g, kake, lock, svans, vag: 0, steg: 0 };
}
/** Näckrosblad med en blomma på vissa. */
const nackros = (r: number, blomma: boolean): G => ihop([kantad(pa(cyl(r, r * 0.96, 0.05, (x, _y, z) => (Math.abs(Math.atan2(z, x)) < 0.22 ? '#3f8a58' : Math.hypot(x, z) > r * 0.86 ? '#a9d86a' : '#6fbf5c'), 18), 0, 0, 0), 0.7), ...(blomma ? [pa(jatteblomma(0.05, 0.42, F.rosa, F.gul, 7, 0.5), r * 0.2, 0.02, 0)] : [])]);
/** Krokodilfloden: de sovande krokodilerna, repet, öglan och stubben, och allt som växer i vattnet. */
export function krokodilfloden(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, R = d.krok, D = R.d, H = vy.v.hundar, [sx, sz] = D.stubbe, z0 = D.strander[0][1], z1 = D.strander[3][0];
  const sam = new Samling(0.045), alla = R.krokar.map((_, k) => krokodil(sam, SKINN[(k * 2 + (k >> 2)) % 3], k * 1.7, D.krokar[k].etapp === 1));
  alla.forEach((q) => vy.rot.add(q.g));
  sam.bygg(vy, (z0 + z1) / 2, z0 - z1 + 6);
  fast.stort.lagg(ihop([kantad(cyl(0.3, 0.42, 0.95, (_x, y) => (Math.sin(y * 9) > 0.6 ? F.barkmork : F.bark), 12).translate(0, 0.42, 0)), kantad(pa(cyl(0.28, 0.28, 0.05, '#e6c48c', 14), 0, 0.91, 0), 0.5)]), sx, 0, sz);
  fast.stort.lagg(mossten(0.7, 0.8, 5), D.rep[0] - 1.9, 0, D.rep[1] + 0.8);
  // Näckrosor och vass vid sidorna, aldrig där krokodilerna simmar.
  const blad = [nackros(0.9, false), nackros(1.2, true), nackros(0.7, false)], vass = ihop(Array.from({ length: 7 }, (_, i) => { const x = (slump(i, 3) - 0.5) * 1.6, z = (slump(i, 4) - 0.5) * 1.1, h = 1.5 + slump(i, 5) * 1.1; return ihop([kantad(ror([[x, -0.6, z], [x * 1.05, h * 0.5, z], [x * 1.25, h, z * 1.2]], 0.05, '#7cb657', 5, 5), 0.5), kantad(pa(cyl(0.11, 0.11, 0.46, '#8a5a3a', 8), x * 1.22, h, z * 1.18), 0.6)]); }));
  FLODEN.forEach(([a, b], f) => { for (let k = 0; k < Math.round((a - b) / 1.5); k++) for (const q of [-1, 1]) { const r = (n: number) => slump(k * 2 + (q > 0 ? 1 : 0) + f * 40, n), x = q * ((f === 1 ? 14.5 : 9) + r(1) * 13), z = b + 0.9 + r(2) * (a - b - 1.8); if (golvet(x, z) > -0.5 || golvet(x, z + 0.8) > -0.5 || golvet(x, z - 0.8) > -0.5) continue; if (k % 4 === 3) fast.pynt.lagg(vass.clone(), x + q * 3, FLODYTA, z, r(3) * 6, 0.9 + r(4) * 0.4); else fast.pynt.lagg(blad[k % 3].clone(), x, FLODYTA + 0.02, z, r(3) * 6, 0.8 + r(4) * 0.5); } });
  const tamp = new Tamp(vy, 'klibb', [D.rep[0], 0, D.rep[1]]), rep = new Repen(26, 0.06);
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: D.strander[2][0], d: 14 });
  const hall = new Tassplats(vy, 'klibb', D.rep[0] + 0.3, 0, D.rep[1] + 0.2, 'hall', 0.95), stubbtass = new Tassplats(vy, 'skall', sx + 0.3, 0, sz + 0.75, 'klick', 0.95);
  // Där den stora väntar innan hon springer över: mitt för varje rad.
  const starter = [0, 1, 2].map((n) => new Tassplats(vy, 'klibb', n ? D.krokar[R.rad(2, (n - 1) as 0 | 1)[0]].x : 0, 0, D.strander[n ? 2 : 0][1] + 0.9, null, 0.9, 1.2)), knapp = knappover(vy, 'skall', 0, 2, 0, 0.78), stubbknapp = knappover(vy, 'skall', sx, 2, sz, 0.7);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), gung = (q: Krokodil, k: number, t: number) => Math.sin(t * 1.3 + k * 1.9) * 0.025 * (1 - klam(q.tyngd * 2));
  let bubbel = 0, ogla = 0, knappz = 0, knappx = 0;
  return {
    rita(_bild, t, dt) {
      if (!nara(vy, z0, z1, 46, 26)) return;
      R.krokar.forEach((q, k) => {
        const m = alla[k], vaken = q.dyker > 0 ? 1 : klam(q.tyngd * 3), oro = klam(q.tyngd / R.orkar);
        m.vag = mot(m.vag, vaken, 8, dt);
        m.g.position.set(q.x, q.y + gung(q, k, t), q.z);
        m.g.rotation.set(0, 0, Math.sin(t * 1.1 + k) * 0.018 + Math.sin(t * 26) * 0.02 * oro);
        // Gapet darrar lite strax innan den gäspar igen, och under gäspningen andas den.
        m.kake.rotation.x = -(mjuk(q.gap) * (1.02 + Math.sin(t * 1.5 + k) * 0.04)) - (q.gap > 0.05 && q.gap < 0.3 ? Math.abs(Math.sin(t * 15)) * 0.05 : 0);
        for (const l of m.lock) l.rotation.x = 0;
        blunda({ lock: m.lock }, R.klar ? 0.25 : 1 - m.vag * 0.85);
        const fart = D.krokar[k].etapp === 2 && R.rak.rad !== D.krokar[k].rad ? 1 : D.krokar[k].etapp === 1 && !R.fast ? 0.6 : 0.2;
        m.svans.rotation.y = Math.sin(t * (1.4 + fart * 3) + k) * (0.14 + fart * 0.3) + (k % 2 ? 0.55 : -0.55);
      });
      // Bubblor där den stora snart sjunker.
      bubbel -= dt;
      const under = R.pa(H[stor]);
      if (under >= 0 && R.krokar[under].tyngd > R.orkar * 0.45 && bubbel <= 0 && !R.klar) (bubbel = 0.16), vy.puff(R.krokar[under].x + (slump(t * 60, 1) - 0.5) * 2.4, FLODYTA, R.krokar[under].z + (slump(t * 60, 2) - 0.5) * 3, '#eafcff', 2, 1.6);
      // Repet, och öglan som ligger på stranden tills den hakas på stubben.
      const M = R.krokar[R.rad(1)[0]], my = M.y + 0.12;
      if (!R.fast) tamp.rita(t, dt, a.set(M.x, my, M.z + KROK.l - 0.35), H[stor].fast === 'krokrepet' ? stor : null);
      else tamp.rita(t, dt, a.set(M.x - 0.6, my, M.z + KROK.l - 0.5), null);
      ogla = mot(ogla, +R.fast, 9, dt);
      const inne = mjuk(R.drag, 0.75, 1);
      rep.borja();
      a.set(M.x, my - 0.05, M.z - 2.4);
      b.set(blanda(M.x + 0.8, sx + 0.8, inne), blanda(-0.3, 0.1, inne), blanda(M.z - 3.6, sz + 0.62, inne)).lerp(new THREE.Vector3(sx, 0.62, sz + 0.1), ogla);
      rep.lagg(a, b, 0.12 * (1 - ogla) + 0.05);
      for (let i = 0; i < 8; i++) { const p = (n: number) => new THREE.Vector3(b.x + Math.cos((n / 8) * P * 2) * 0.4, b.y + (ogla > 0.5 ? 0 : 0.02), b.z - 0.3 * (1 - ogla) + Math.sin((n / 8) * P * 2) * 0.4); rep.lagg(p(i), p(i + 1), 0); }
      rep.klar();
      const nu = R.nu, e = Math.min(2, R.hem[stor]);
      hall.rita(t, dt, nu && !R.fast && R.hem[stor] === 1, vy.lockar(D.rep[0], D.rep[1], 1.6), H[stor].fast === 'krokrepet');
      stubbtass.rita(t, dt, nu && !R.fast && R.drag > 0.9, R.handling(H[liten], liten) !== null);
      stubbknapp.rita(t, dt, nu && R.handling(H[liten], liten) !== null, true);
      starter.forEach((q, n) => q.rita(t, dt, nu && R.pa(H[stor]) < 0 && (n ? e === 2 && R.rak.rad === n - 1 : e === 0), Math.abs(H[stor].x - q.g.position.x) < 0.8 && Math.abs(H[stor].z - q.g.position.z) < 0.9));
      const k = nu ? R.nar(H[liten]) : -1;
      if (k >= 0) (knappx = R.krokar[k].x), (knappz = R.krokar[k].z + KROK.gap);
      knapp.g.position.set(knappx, 2.5, knappz);
      knapp.rita(t, dt, k >= 0 && R.krokar[k].gap > 0.4, true);
    },
    handelse(_v, h) {
      const vatten = '#dff7ff';
      if (h.typ === 'dino:smack') vy.puff(h.x, 0.4, h.z, '#ffffff', 8, 3);
      if (h.typ === 'dino:krokdyker') vy.plask(h.x, h.z, 1), vy.puff(h.x, 0, h.z, vatten, 18, 6);
      if (h.typ === 'dino:krokkast') vy.puff(h.x, h.y, h.z, vatten, 12, 5);
      if (h.typ === 'dino:oglan') vy.puff(h.x, h.y, h.z, '#ffe48a', 10, 4);
      if (h.typ === 'dino:floden') for (const x of [-3, 0, 3]) vy.puff(x, 1, h.z, '#ffe48a', 8, 5);
    },
  };
}
