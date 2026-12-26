import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { boll, cyl, farga, hud, ihop, kantad, pa, piller, prick, ring, ror, slump, svarv, vajande, type Farg } from '../former';
import type { Klot } from '../../karaktarer/typ';
import { klotfalt, mala, nat } from '../mjuk';
import { F, STEN } from './farg';

/** Öknens former: huggen sten, obelisker, pelare, palmer, krukor och de inhuggna tecknen. */
export type G = THREE.BufferGeometry;
export type V3 = [number, number, number];
export const P = Math.PI;
export const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const c0 = new THREE.Color(), c1 = new THREE.Color();
/** Två färger med en mjuk övergång i höjdled. */
export const tona = (ned: string, upp: string, y0: number, y1: number): Farg => (_x, y) => c0.set(ned).lerp(c1.set(upp), klam((y - y0) / (y1 - y0)));
/** Flyttar varje hörn en liten bit, lika mycket där två hörn ligger på samma plats. Då blir stenen huggen för hand. */
export function skev(g: G, styrka: number, fro = 0): G {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = (a: number) => (Math.sin(x * 2.7 + a * 1.9 + fro) + Math.sin(y * 3.1 + a * 2.3 + fro * 1.7) + Math.sin(z * 2.9 + a * 3.7 + fro * 0.6)) / 3;
    p.setXYZ(i, x + k(1) * styrka, y + k(5) * styrka, z + k(9) * styrka);
  }
  return g;
}
/** Ett stenblock med mjuka kanter: ljust upptill och varmare mot marken. Mitten ligger i botten. */
export function sten(b: number, h: number, d: number, fro = 0, [upp, ned]: readonly [string, string] = [STEN.ljus, STEN.mellan], rund = 0.14, fin = 2): G {
  const g = new RoundedBoxGeometry(b, h, d, fin, Math.min(rund, Math.min(b, h, d) * 0.3));
  skev(g, Math.min(0.035, Math.min(b, h, d) * 0.06), fro);
  const ton = 0.94 + slump(fro, 3) * 0.1;
  return pa(farga(g, (x, y) => c0.set(ned).lerp(c1.set(upp), klam(y / h + 0.55 + Math.sin(x * 1.7 + fro) * 0.08)).multiplyScalar(ton)), 0, h / 2, 0);
}
/** En mjuk kropp som är likadan på båda sidor. Rutnätet har alltid en hel ruta luft runt om, så att det aldrig blir något hål i sidan. */
export function mjukdjur(lista: Klot[], steg: number, farg: (x: number, y: number, z: number) => string, speglad = true): G {
  const f = klotfalt(lista), lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9], luft = steg * 1.6 + 0.06;
  for (const [a, b, r1, r2] of lista) for (const [p, r] of [[a, r1], [b, r2]] as const) for (let i = 0; i < 3; i++) (lo[i] = Math.min(lo[i], p[i] - r - luft)), (hi[i] = Math.max(hi[i], p[i] + r + luft));
  if (speglad) lo[0] = -hi[0];
  return mala(nat(speglad ? (x, y, z) => f(Math.abs(x), y, z) : f, [lo, hi], steg), farg);
}
/** Något som smalnar av uppåt: `topp` är hur stor del av bredden som är kvar. */
export function smalna(g: G, h: number, topp: number): G {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const k = 1 + (topp - 1) * klam(p.getY(i) / h); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return g;
}

// ---------- Tecknen som är huggna i stenen ----------
/** En platt form ur ett ritat blad, vänd mot kameran. */
export function platt(rita: (s: THREE.Shape) => THREE.Shape | void, f: Farg, tjock = 0.05, runt = 10): G {
  const s = new THREE.Shape();
  return farga(new THREE.ExtrudeGeometry(rita(s) ?? s, { depth: tjock, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: runt }), f);
}
const rund = (x: number, y: number, r: number, f: Farg, h = 0.05): G => pa(cyl(r, r * 0.94, h, f, 16), x, y, h / 2, [P / 2, 0, 0]);
export const tecken = {
  tass: (f: Farg): G => ihop([pa(rund(0, -0.12, 0.2, f), 0, 0, 0, [0, 0, 0], [1.1, 0.86, 1]), ...[-0.24, -0.085, 0.085, 0.24].map((x) => rund(x, 0.12 - Math.abs(x) * 0.36 + (Math.abs(x) < 0.1 ? 0.06 : 0), 0.082, f))]),
  sol: (f: Farg): G => ihop([rund(0, 0, 0.16, f), ...Array.from({ length: 8 }, (_, i) => pa(pa(cyl(0.02, 0.05, 0.14, f, 5), 0, 0.29, 0.025), 0, 0, 0, [0, 0, (i / 8) * P * 2]))]),
  ben: (f: Farg): G => ihop([pa(piller(0.07, 0.36, f), 0, 0, 0.03, [0, 0, P / 2 - 0.4], [1, 1, 0.5]), ...[-1, 1].flatMap((s) => [-1, 1].map((k) => rund(s * 0.24 - k * s * 0.03 + k * 0.05, s * 0.1 + k * 0.075, 0.085, f)))]),
  fisk: (f: Farg): G => ihop([pa(boll(0.2, f, 12), -0.05, 0, 0.02, [0, 0, 0], [1.25, 0.72, 0.22]), pa(cyl(0.02, 0.15, 0.2, f, 3), 0.27, 0, 0.03, [P / 2, P / 6, 0], [1, 0.2, 1])]),
  vag: (f: Farg): G => ror(Array.from({ length: 9 }, (_, i): V3 => [-0.32 + i * 0.08, Math.sin(i * 1.57) * 0.065, 0.02]), 0.035, f, 26, 5),
  oga: (f: Farg): G => ihop([ror([[-0.3, 0, 0.02], [-0.12, 0.13, 0.02], [0.1, 0.13, 0.02], [0.3, 0, 0.02], [0.1, -0.12, 0.02], [-0.12, -0.12, 0.02], [-0.3, 0, 0.02]], 0.03, f, 30, 5), rund(0, 0.005, 0.085, f), ror([[0.02, -0.12, 0.02], [0.05, -0.26, 0.02], [0.17, -0.3, 0.02]], 0.026, f, 8, 5)]),
} as const;
export type Tecken = keyof typeof tecken;
const ORDNING: Tecken[] = ['sol', 'tass', 'ben', 'vag', 'oga', 'fisk'];
/** En rad tecken nerifrån och upp, på en yta som lutar lite inåt. */
export const teckenrad = (n: number, y0: number, steg: number, z: (y: number) => number, fro: number, f: (i: number) => string, s = 1): G[] => Array.from({ length: n }, (_, i) => { const y = y0 + i * steg; return pa(tecken[ORDNING[(((i * 5 + fro) % 6) + 6) % 6]](f(i)), 0, y, z(y), [0, 0, 0], [s, s, s]); });

/** Obelisken: fyra sidor som smalnar av, en guldspets och tecken på alla sidor som syns. */
export function obelisk(h: number, r: number, fro = 0, toppen = 0.74): G {
  const kropp = h - 1.1, b = r * 2 * 0.96, k = smalna(sten(b, kropp, b, fro, [STEN.ljus, '#eebf8a'], 0.12), kropp, toppen), bt = b * toppen, vid = (y: number) => (b / 2) * (1 + (toppen - 1) * (y / kropp)) - 0.005;
  const spets = pa(farga(smalna(new RoundedBoxGeometry(bt * 1.02, 1.15, bt * 1.02, 2, 0.05).translate(0, 0.575, 0), 1.15, 0.06), tona(F.guldmork, F.guldljus, 0, 1.1)), 0, kropp - 0.04, 0), s = Math.min(1, r) * 1.12;
  const sida = (v: number) => teckenrad(Math.floor((kropp - 1.2) / 0.92), 0.95, 0.92, vid, fro + Math.round(v * 2), (i) => [F.lapis, F.turkos, F.korall][(i + fro + 9) % 3], s).map((g) => pa(g, 0, 0, 0, [0, v, 0]));
  const band = (y: number, f: string, th = 0.16) => { const w = vid(y) * 2 + 0.07; return pa(farga(new RoundedBoxGeometry(w, th, w, 1, 0.04), f), 0, y, 0); };
  return ihop([kantad(k), kantad(spets), ...[band(0.42, F.lapis), band(0.6, F.guld, 0.09), band(kropp - 0.16, F.guld, 0.14)].map((g) => kantad(g, 0.5)), ...[0, P / 2, -P / 2, P].flatMap(sida).map((g) => kantad(g, 0.22))]);
}
/** En rund pelare med en lotusblomma överst. `mark` är hundens färg, om den hör ihop med någon av dem. */
export function pelare(h: number, r: number, fro = 0, f: readonly [string, string, string] = [F.lapis, F.turkos, F.korall]): G {
  const t = h - 1.35, ut: G[] = [];
  ut.push(kantad(svarv([[r * 1.24, 0], [r * 1.24, 0.24], [r * 1.12, 0.34], [r * 0.98, 0.4], [r * 0.96, 0.7], [r * 0.9, t * 0.5], [r * 0.86, t], [0.01, t]], (_x, y) => c0.set('#eebf8a').lerp(c1.set(STEN.ljus), klam(y / (t * 0.7))), 26)));
  for (const [y, th, fg, k] of [[0.66, 0.3, f[0], 0.99], [0.9, 0.12, F.guld, 1.01], [t - 0.62, 0.12, F.guld, 0.98], [t - 0.4, 0.26, f[2], 0.96], [t - 0.16, 0.14, F.guld, 0.98]] as const) ut.push(kantad(pa(cyl(r * k, r * k, th, fg, 26), 0, y, 0), 0.4));
  // Räfflorna, som ett knippe vass.
  for (let i = 0; i < 12; i++) { const a = (i / 12) * P * 2; ut.push(kantad(pa(ror([[0, 0.75, r * 0.93], [0, t * 0.5, r * 0.885], [0, t - 0.6, r * 0.845]], 0.085, tona('#e9b684', '#fff1d6', 0.6, t * 0.8), 8, 5), 0, 0, 0, [0, a, 0]), 0.3)); }
  ut.push(kantad(svarv([[r * 0.8, t - 0.05], [r * 0.98, t + 0.1], [r * 1.02, t + 0.3], [r * 1.2, t + 0.72], [r * 1.42, t + 1.02], [r * 1.36, t + 1.08], [0.01, t + 1.02]], tona(f[1], '#d8f5ea', t, t + 1.1), 24)));
  for (let i = 0; i < 9; i++) ut.push(kantad(pa(farga(new THREE.SphereGeometry(0.42 * r, 8, 8), tona(f[1], f[0], -0.4, 0.45)), Math.sin((i / 9) * P * 2) * r * 1.02, t + 0.52, Math.cos((i / 9) * P * 2) * r * 1.02, [0.36 * Math.cos((i / 9) * P * 2), 0, -0.36 * Math.sin((i / 9) * P * 2)], [0.62, 1.32, 0.62]), 0.5));
  ut.push(kantad(pa(sten(r * 2.1, 0.32, r * 2.1, fro), 0, t + 1.03, 0)));
  return ihop(ut);
}

// ---------- Det som växer ----------
/** En palm med böjd stam och stora blad som vajar. `lutar` är hur långt toppen hamnar åt sidan. */
export function palm(h: number, lutar = 1, fro = 0): { stam: G; blad: G } {
  const vag = (f: number): V3 => [lutar * f * f, h * f, Math.sin(f * 2.4 + fro) * 0.18], ut: G[] = [], n = Math.round(h * 2.3);
  ut.push(kantad(ror([0, 0.25, 0.5, 0.75, 1].map(vag), 0.2, tona('#96603c', '#d29c63', 0, h * 0.8), 9, 7)));
  for (let i = 0; i < n; i++) { const [x, y, z] = vag((i + 0.4) / n), k = 1.28 - (i / n) * 0.38; ut.push(kantad(pa(cyl(0.25, 0.185, h / n * 0.86, i % 2 ? '#c08a55' : '#a9713f', 7), x, y, z, [0, i, -Math.atan2(2 * lutar * (i / n), h)], [k, 1, k]), 0.45)); }
  const [tx, ty, tz] = vag(1), blad: G[] = [];
  for (let i = 0; i < 9; i++) blad.push(pa(palmblad(1.9 + slump(i, fro) * 0.7, 0.8 + slump(i, fro + 5) * 0.8, i % 2 ? F.blad : F.bladljus), tx, ty + 0.05, tz, [0, (i / 9) * P * 2 + slump(i, 7) * 0.4, 0]));
  for (let i = 0; i < 4; i++) ut.push(kantad(pa(boll(0.17, i % 2 ? '#8a5230' : '#a96a3c', 6), tx + Math.sin(i * 1.7) * 0.24, ty - 0.16, tz + Math.cos(i * 1.7) * 0.24), 0.6));
  return { stam: ihop(ut), blad: ihop(blad.map((g) => kantad(vajande(g, ty + 1, 0.05), 0.55))) };
}
/** Ett palmblad som böjer sig ut och ner, med flikar på båda sidor. */
function palmblad(l: number, ner: number, f: string): G {
  const rader: V3[][] = [], n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = l * (t - 0.12 * t * t), y = 0.55 * Math.sin(t * P * 0.62) - ner * t * t, flik = i % 2 ? 0.62 : 1, w = (0.1 + 0.42 * Math.sin(P * Math.min(1, t * 0.94 + 0.05))) * flik;
    rader.push([[x, y - 0.045, 0], [x, y - w * 0.32, w], [x, y + 0.045, w * 0.45], [x, y + 0.075, 0], [x, y + 0.045, -w * 0.45], [x, y - w * 0.32, -w]]);
  }
  return farga(hud(rader, true, false), (x) => c0.set(F.bladmork).lerp(c1.set(f), klam(x / l * 1.3)));
}
/** En rund tuva av spetsiga blad. */
export function tuva(r: number, h: number, n: number, f: readonly [string, string] = [F.bladmork, F.bladljus], fro = 0): G {
  return ihop(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * P * 2 + slump(i, fro), k = 0.7 + slump(i, fro + 2) * 0.5, ut = r * (0.6 + slump(i, fro + 4) * 0.5), g = pa(farga(new THREE.ConeGeometry(0.075, h * k, 5, 3, true).translate(0, (h * k) / 2, 0), tona(f[0], f[1], 0, h)), 0, 0, 0, [0, 0, 0], [1.5, 1, 0.7]);
    return vajande(kantad(pa(g, Math.sin(a) * r * 0.16, 0, Math.cos(a) * r * 0.16, [Math.cos(a) * ut * 0.8 / h, a, -Math.sin(a) * ut * 0.8 / h]), 0.32), h, 0.05);
  }));
}
/** En rund kaktus med armar, räfflor och en blomma. */
export function kaktus(h: number, fro = 0): G {
  const ut: G[] = [], stam = (r: number, l: number, f: string): G[] => [kantad(pa(farga(new THREE.CapsuleGeometry(r, l, 5, 12), tona('#3f8f5c', f, -l / 2 - r, l / 2 + r)), 0, l / 2 + r * 0.6, 0)), ...Array.from({ length: 7 }, (_, i) => kantad(pa(ror([[0, r * 0.5, r * 0.98], [0, l * 0.5 + r * 0.6, r * 1.04], [0, l + r * 0.85, r * 0.86]], 0.035, '#bfe58a', 6, 5), 0, 0, 0, [0, (i / 7) * P * 2 + 0.2, 0]), 0.2))];
  ut.push(...stam(0.34, h - 0.55, '#7ccf74'));
  for (const s of [-1, 1]) {
    const y = h * (0.36 + slump(fro, s + 3) * 0.16), l = h * (0.24 + slump(fro, s + 6) * 0.12);
    ut.push(kantad(ror([[s * 0.2, y, 0], [s * 0.6, y + 0.02, 0], [s * 0.72, y + 0.22, 0]], 0.2, '#5fb265', 7, 7)), ...stam(0.21, l, '#8ad97c').map((g) => pa(g, s * 0.72, y + 0.12, 0)));
  }
  ut.push(...Array.from({ length: 6 }, (_, i) => kantad(pa(boll(0.13, '#ff7fa0', 6), Math.sin((i / 6) * P * 2) * 0.13, h + 0.12, Math.cos((i / 6) * P * 2) * 0.13, [0, 0, 0], [1, 0.7, 1]), 0.5)), kantad(pa(boll(0.1, F.guld, 8), 0, h + 0.17, 0), 0.5));
  return ihop(ut);
}

// ---------- Krukor ----------
/** En kruka med målade band. `r` är magen och `h` höjden. */
export function kruka(r: number, h: number, f: string, band: string = F.vit, moster: 'prick' | 'vag' | 'tand' = 'vag', handtag = true): G {
  const prof: [number, number][] = [[0.01, 0], [r * 0.54, 0], [r * 0.62, h * 0.03], [r * 0.86, h * 0.2], [r, h * 0.42], [r * 0.93, h * 0.6], [r * 0.6, h * 0.78], [r * 0.42, h * 0.86], [r * 0.46, h * 0.94], [r * 0.6, h * 0.985], [r * 0.56, h], [r * 0.38, h * 0.985], [r * 0.3, h * 0.84]];
  const ut: G[] = [kantad(svarv(prof, (_x, y) => (y > h * 0.85 ? band : c0.set(f).multiplyScalar(0.82 + 0.26 * klam(y / h))), 22))];
  const vid = (y: number) => { const q = y / h; let i = 1; while (i < 5 && prof[i + 1][1] < y) i++; const [a, b] = [prof[i], prof[i + 1]]; return a[0] + (b[0] - a[0]) * klam((q * h - a[1]) / (b[1] - a[1] || 1)); };
  for (const [y, th] of [[0.27, 0.035], [0.56, 0.035], [0.63, 0.018]]) ut.push(kantad(pa(ring(vid(h * y) - r * 0.012, h * th * 0.8, band, P * 2, [4, 20]), 0, h * y, 0, [P / 2, 0, 0]), 0.2));
  const n = Math.max(8, Math.round(r * 16)), y = h * 0.415, R = r * 1.005;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * P * 2, q = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    if (moster === 'prick') ut.push(kantad(prick(q.clone().multiplyScalar(R).setY(y), q, r * 0.12, band), 0.2));
    else if (moster === 'tand') ut.push(kantad(pa(farga(new THREE.ConeGeometry(r * 0.17, h * 0.14, 3), band), q.x * R, y, q.z * R, [0, a, 0], [1, 1, 0.22]), 0.2));
  }
  if (moster === 'vag') ut.push(kantad(pa(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * P * 2; return new THREE.Vector3(Math.sin(a) * R, y + (i % 2 ? 1 : -1) * h * 0.05, Math.cos(a) * R); }), true), n * 4, r * 0.055, 4, true), band), 0, 0, 0), 0.2));
  if (handtag) for (const s of [-1, 1]) ut.push(kantad(ror([[s * r * 0.44, h * 0.9, 0], [s * r * 0.86, h * 0.88, 0], [s * r * 0.96, h * 0.72, 0], [s * r * 0.8, h * 0.63, 0]], r * 0.085, band, 8, 5), 0.7));
  return ihop(ut);
}
/** Slipade stenar i en hög, mjuka och olika stora. */
export function stenar(n: number, r: number, fro = 0, f: readonly [string, string] = [STEN.ljus, STEN.mork]): G {
  return ihop(Array.from({ length: n }, (_, i) => { const s = r * (1 - i * 0.22) * (0.85 + slump(fro, i) * 0.3), a = i * 2.3 + fro; return pa(farga(skev(new THREE.IcosahedronGeometry(s, s < 0.45 ? 2 : 3), s * 0.12, fro + i), tona(f[1], f[0], -s, s * 0.7)), i ? Math.sin(a) * r * 0.95 : 0, s * 0.42, i ? Math.cos(a) * r * 0.8 : 0, [0, a, 0], [1.15, 0.78, 1]); }));
}
/** Guldring med rund profil, liggande. */
export const guldring = (R: number, r: number, f: Farg = F.guld, runt = 48): G => pa(ring(R, r, f, P * 2, [8, runt]), 0, 0, 0, [P / 2, 0, 0]);
