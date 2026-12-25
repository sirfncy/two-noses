import * as THREE from 'three';
import { iSkogen } from '../regler/skogen';
import { mjuk } from '../regler/skogsmorker';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, pa, slump } from './former';
import { klockblommor, ledningar, loper } from './klockblomma';
import { nattdjur } from './nattdjur';
import { MOSSA, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { lys, type Sken } from './skogsljus';
import { rotljus, svarande } from './skogsmorkret';
import { Strangar } from './strangar';
import { svarssvampar } from './svampar';
import type { Varldsvy } from './varldsvy';

/** Första mörkret: vallarna av rötter, rotporten som sover, blomman som väcker den och krokarna för lyktan. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), blanda = (a: number, b: number, f: number) => a + (b - a) * f;

/** En vall av rötter från a till b, så hög att ingen hoppar över och så låg att bilden når ner bakom den. Tunna ådror i barken svarar på skallet. */
export function rotvall([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], n: number, h = 1.35, tjock = 0.62): G[] {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, del: G[] = [], plats = (u: number, y: number, w: number): P3 => [ax + ux * u - uz * w, y, az + uz * u + ux * w];
  // En kärna av mossa, så att det inte går att se igenom.
  const N = Math.max(2, Math.round(L / 0.95));
  for (let i = 0; i < N; i++) { const [x, , z] = plats(((i + 0.5) / N) * L, 0, 0), hh = h * (0.76 + slump(n, i) * 0.16); del.push(lys(pa(boll(1, (_x, y) => (y > 0.5 ? MOSSA[1] : y > 0 ? MOSSA[0] : MOSSA[2]), 10), x, hh * 0.42, z, [0, i + Math.atan2(-uz, ux), 0], [L / N * 0.8, hh * 0.52, tjock * 0.86]), (_x, y) => klam((y - 0.7) * 1.4) * 0.16)); }
  // Tjocka rötter som slingrar sig om varandra längs vallen.
  for (let i = 0; i < L / 0.62; i++) {
    const u0 = (i + slump(n, i + 9) * 0.6) * 0.62, l = 1.7 + slump(n, i + 5) * 1.8, s = slump(n, i + 3) < 0.5 ? -1 : 1, u1 = klam(u0 + (i % 2 ? l : -l), 0.1, L - 0.1), topp = h * (0.82 + slump(n, i + 7) * 0.24), w = tjock * 0.72;
    if (u0 > L - 0.05) continue;
    del.push(lys(rotform([plats(u0, -0.25, s * w), plats(blanda(u0, u1, 0.1), topp * 0.55, s * w), plats(blanda(u0, u1, 0.35), topp, s * w * 0.35), plats(blanda(u0, u1, 0.7), topp * 0.86, -s * w * 0.4), plats(blanda(u0, u1, 0.94), topp * 0.4, -s * w * 0.95), plats(u1, -0.25, -s * w)], (t) => (0.2 - 0.08 * t) * (0.7 + slump(n, i) * 0.55), { n: 9, sidor: 5, fro: n + i, mossa: 0.3, ton: i % 3 ? '#94a19f' : '#a2a0b0' }), 0.1));
  }
  // Ådrorna: smala rötter som lyser upp när vågen kommer.
  for (let i = 0; i < L / 1.15; i++) {
    const u0 = slump(n, i + 60) * (L - 0.4) + 0.2, u1 = klam(u0 + (slump(n, i + 61) - 0.5) * 4.5, 0.15, L - 0.15), s = slump(n, i + 62) < 0.72 ? 1 : -1, w = tjock * (0.86 + slump(n, i + 63) * 0.2) * s, topp = h * (0.5 + slump(n, i + 64) * 0.5);
    del.push(lys(rotform([plats(u0, -0.1, w), plats(blanda(u0, u1, 0.2), topp * 0.6, w), plats(blanda(u0, u1, 0.55), topp, w * 0.8), plats(blanda(u0, u1, 0.85), topp * 0.7, w * 0.9), plats(u1, topp * 0.3, w)], (t) => 0.066 - 0.032 * t, { n: 9, sidor: 3, fro: n + i + 70, ton: '#9fc9c4', mossa: 0 }), 0.95));
  }
  // Några breda löv i klykorna.
  for (let i = 0; i < L * 0.7; i++) { const [x, y, z] = plats(slump(n, i + 30) * L, h * (0.72 + slump(n, i + 31) * 0.25), (slump(n, i + 32) - 0.35) * tjock); del.push(lys(pa(tjocktlov(0.46 + slump(n, i + 33) * 0.2, i % 2 ? '#3b8f74' : '#2f7a68', 0.2, 0.34), x, y, z, [0.4 + slump(n, i + 34) * 0.5, slump(n, i + 35) * 6.3, 0]), 0.22)); }
  return del;
}
/** En rot som sticker ut ur vallen och slutar i en krok. Kroken sitter rakt ovanför platsen där lyktan hänger. */
export function rotkrok(fran: P3, [x, y, z]: readonly [number, number, number], n: number): G[] {
  const dx = x - fran[0], dz = z - fran[2], T = y + 0.86, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  return [
    lys(rotform([fran, [fran[0] + dx * 0.05, 1.5, fran[2] + dz * 0.05], [fran[0] + dx * 0.32, T + 0.05, fran[2] + dz * 0.32], [fran[0] + dx * 0.72, T + 0.38, fran[2] + dz * 0.72], [x + ux * 0.05, T + 0.2, z + uz * 0.05], [x + ux * 0.1, T - 0.04, z + uz * 0.1], [x - ux * 0.05, T - 0.09, z - uz * 0.05], [x - ux * 0.16, T + 0.03, z - uz * 0.16]], (t) => 0.23 - 0.17 * t, { n: 26, sidor: 8, fro: n, mossa: 0.3 }), 0.18),
    ...[0.35, 0.6].map((u, i) => lys(pa(tjocktlov(0.5, i ? '#3b8f74' : '#4fa27a', 0.2, 0.34), fran[0] + dx * u, T + 0.28 + u * 0.12, fran[2] + dz * u, [0.3, n + i * 2.1, i ? 0.5 : -0.4]), 0.25)),
  ];
}

const R = 26;
/** En rotport: rötter från båda sidor som håller om varandra. När den vaknar rullar de ihop sig åt var sitt håll. */
export function rotportar(vy: Varldsvy, alla: { x: number; z: number; b: number; /** Öppningen går längs x, eller längs z. */ langsZ?: boolean; oppen: () => number; darrar?: () => number; /** Hur långt den har sjunkit ner i jorden, från 0 till 1. */ sankt?: () => number }[], sidor = 7) {
  const PER = 9, brun = ['#94a19f', '#7f8f92', '#a9b7b8'].map((f) => new THREE.Color(f)), mossig = new THREE.Color('#4f9c80'), rotter = new Strangar(vy, alla.length * PER, R, sidor, (k, i, j) => ((i * 3 + j * 5 + k) % 11 < 3 && i < R * 0.7 ? mossig : brun[(k + (i >> 3)) % 3]), { kant: 0.035, material: rotljus, egna: { glod: (k) => (k % 3 === 1 ? 0.8 : 0.16) } });
  const ritat = alla.map(() => -9);
  vy.uppdatera.push((t) => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    let ny = false;
    alla.forEach((q, a) => {
      if (Math.abs(q.z - z) > 60) return;
      const o = mjuk(q.oppen()), d = q.darrar?.() ?? 0, ner = q.sankt?.() ?? 0, nu = o >= 1 ? 99 + ner : o + (Math.sin(t * 1.1 + a) * 0.5 + 0.5) * 0.004 + d * Math.sin(t * 15) * 0.02;
      if (nu === ritat[a]) return;
      ritat[a] = nu;
      ny = true;
      for (let k = 0; k < PER; k++) {
        const s = k % 2 ? 1 : -1, y0 = 0.08 + (k / (PER - 1)) * 1.02, L = q.b + 0.75 - 0.5 * slump(k, a), arm = 0.42 * (1 - k / PER) + 0.16, w = ((k % 3) - 1) * 0.17, p: P3[] = [];
        let u = -s * (q.b / 2 + 0.3), y = y0;
        const f = klam(o * 1.25 - k * 0.028);
        for (let i = 0; i < R; i++) {
          const v = i / (R - 1), inat = i ? L / (R - 1) : 0;
          // Stängd går den i en låg båge till andra sidan. Öppen är den en spiral, hårdast rullad längst ut.
          const rak = arm * Math.cos(v * P) + 0.16 * Math.sin(v * 9 + k), vinkel = blanda(rak, 0.5 + 10.5 * v ** 1.25 * (0.75 + v), mjuk(f)), smal = blanda(1, 0.74, f);
          u += Math.cos(vinkel) * s * inat * smal;
          y += Math.sin(vinkel) * inat * smal;
          const ww = w + Math.sin(v * 7 + k * 2) * 0.1 * (1 - f) + v * 0.16 * f;
          const yy = Math.max(0.05, y) - ner * 2.2;
          p.push(q.langsZ ? [q.x + ww, yy, q.z + u] : [q.x + u, yy, q.z + ww]);
        }
        rotter.satt(a * PER + k, p, (i) => (0.15 - 0.095 * (i / R)) * (k % 3 === 1 ? 0.75 : 1.1));
      }
    });
    if (ny) rotter.klart();
    const [form, linje] = rotter.g.children, langt = Math.min(...alla.map((q) => Math.abs(q.z - z)));
    rotter.g.visible = langt < 60;
    // Långt bort, när man flyger eller ser labyrinten uppifrån, syns varken kanter eller skuggor.
    form.castShadow = linje.visible = langt < 28 && vy.v.hundar[0].y < 6;
  });
}

export function nattgangen(vy: Varldsvy, ljus: Sken) {
  const { natt } = iSkogen(vy.v), { VALLAR: V, BACK, natt: d } = SKOGEN, [k0, k1] = SKOGEN.lyktor[0].krokar, X = 14.6, delar: G[] = [];
  delar.push(...rotvall([-X, V.a], [V.port[0], V.a], 11), ...rotvall([V.port[1], V.a], [X, V.a], 12));
  delar.push(...rotkrok([k0.x - 1.5, -0.2, V.a + 0.5], [k0.x, k0.y, k0.z], 5));
  svarande(vy, delar, V.a + 1, 6);
  delar.push(...rotvall([-X, V.b], [V.vanster[0], V.b], 13), ...rotvall([V.vanster[1], V.b], [V.hoger[0], V.b], 14), ...rotvall([V.hoger[1], V.b], [X, V.b], 15), ...rotvall([V.stang, V.b - 0.5], [V.stang, BACK.fran + 0.6], 16, 1.3, 0.5));
  delar.push(...rotkrok([V.stang + 0.25, -0.2, k1.z + 0.35], [k1.x, k1.y, k1.z], 6));
  svarande(vy, delar, V.b - 2, 9);
  rotportar(vy, [{ x: d.port.x, z: d.port.z, b: d.port.b, oppen: () => natt.oppen }]);
  klockblommor(vy, ljus, [{ x: d.klocka[0], z: d.klocka[1], oppen: () => +natt.vaken, vantar: () => !natt.vaken && natt.lykta.vack }]);
  // Från blomman går en rot till porten. Ljuset springer längs den.
  let tid = natt.vaken ? 9 : 0;
  vy.uppdatera.push((_, dt) => { tid = natt.vaken ? tid + dt : 0; });
  ledningar(vy, [{ p: [[d.klocka[0] - 0.1, 0.06, d.klocka[1] - 0.15], [d.klocka[0] - 0.5, 0.05, d.klocka[1] - 0.75], [d.klocka[0] - 1.2, 0.07, d.klocka[1] - 1.05], [V.port[1] + 0.25, 0.12, V.a + 0.75], [V.port[1] + 0.02, 0.5, V.a + 0.35], [V.port[1] + 0.1, 1.05, V.a + 0.1]], hur: (u) => loper(u, tid * 1.6, 0.1) }]);
  svarssvampar(vy, ljus, d.svampar.map(([x, z]) => ({ x, z })));
  // På vallarna och vid sidan av sitter det några och tittar.
  nattdjur(vy, ljus, [{ x: -10.4, y: 1.2, z: V.a - 0.1 }, { x: -9.7, y: 1.22, z: V.a - 0.15, s: 0.8 }, { x: 1.2, y: 1.2, z: V.b - 0.1 }, { x: 12.7, y: 1.2, z: V.a - 0.1, s: 0.9 }, { x: V.stang, y: 1.15, z: -257 }, { x: V.stang + 0.1, y: 1.15, z: -257.8, s: 0.78 }, { x: -12.6, y: 1.2, z: V.b - 0.1, s: 0.86 }]);
}
