import * as THREE from 'three';
import { TJOCKT } from '../regler/irrgangen';
import { iSkogen } from '../regler/skogen';
import { kantad } from './former';
import { klockblommor, ledningar, loper } from './klockblomma';
import { nattdjur } from './nattdjur';
import { rotportar, rotvall } from './nattgangen';
import { blomma } from './rotter';
import { rotform, type G } from './skogsform';
import { lys, type Sken } from './skogsljus';
import { svarande } from './skogsmorkret';
import { Handlingsknapp } from './symbol';
import { Tamp } from './tamp';
import type { Varldsvy } from './varldsvy';

/** Så höga ser väggarna ut. */
export const VAGGHOJD = 1.3;
/** Rotlabyrinten i bild: väggarna av rötter, hålet, portarna, blommorna och rötterna som leder dit. */
export function irrgangen(vy: Varldsvy, ljus: Sken) {
  const { irr } = iSkogen(vy.v), { d } = irr, { r, x, hal: H, portar } = d, mitten = () => (vy.hundpa[0].z + vy.hundpa[1].z) / 2, nara = () => { const z = mitten(); return z < r[0] + 30 && z > r[4] - 25; };

  // ---------- Väggarna, i tre bitar på djupet ----------
  const bitar: G[][] = [[], [], []], vid = (z: number) => bitar[z > r[1] - 1 ? 0 : z > r[2] - 1 ? 1 : 2];
  d.vaggar.forEach(([a, b], n) => vid((a[1] + b[1]) / 2).push(...rotvall(a, b, 40 + n, VAGGHOJD, 0.52)));
  const oppet = H.b / 2 + TJOCKT / 2;
  vid(H.z).push(...rotvall([H.x, H.fran], [H.x, H.z + oppet - 0.3], 71, VAGGHOJD, 0.52), ...rotvall([H.x, H.z - oppet + 0.3], [H.x, H.till], 72, VAGGHOJD, 0.52));
  // Över hålet böjer sig tre rötter till ett valv, precis så högt att den lilla kommer under.
  for (const [dx, h, fro] of [[-0.24, 1.2, 1], [0.05, 1.36, 2], [0.28, 1.22, 3]] as const) vid(H.z).push(lys(rotform([[H.x + dx * 1.4, -0.25, H.z + oppet + 0.25], [H.x + dx, 0.75, H.z + oppet - 0.1], [H.x + dx, h, H.z + 0.32], [H.x + dx, h + 0.02, H.z - 0.32], [H.x + dx, 0.75, H.z - oppet + 0.1], [H.x + dx * 1.4, -0.25, H.z - oppet - 0.25]], () => 0.16, { n: 20, sidor: 6, fro, mossa: 0.4, ton: '#a2a0b0' }), 0.25));
  // Blå blommor runt hålet på båda sidor, för in kommer bara den blå hunden.
  const blommor: G[] = [], smatt = (_z: number, ...g: G[]) => void blommor.push(...g);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 8, a = (u - 0.5) * 2; blomma(smatt, H.z, H.x + s * 0.5, 0.35 + 1.05 * Math.sqrt(Math.max(0, 1 - a * a * 0.92)), H.z + a * 0.95, 0.12 + (i % 3) * 0.02, i, (s * Math.PI) / 2); }
  // Blommorna ritas ihop med väggen, men med en tunnare kant.
  vid(H.z).push(...blommor.map((g) => kantad(lys(g, 0.7), 0.45)));
  bitar.forEach((g, n) => svarande(vy, g.map((q) => (q.attributes.kontur ? q : kantad(q))), (r[n] + r[n + 1]) / 2, n > 1 ? 11 : 6));

  // ---------- Portarna och det som öppnar dem ----------
  rotportar(vy, (['forsta', 'halls', 'sista'] as const).map((namn) => { const b = portar[namn], q = irr.port[namn], langsZ = b.b < b.d; return { x: b.x, z: b.z, b: (langsZ ? b.d : b.b) - 0.2, langsZ, oppen: () => q.oppen }; }), 6);
  const oppen = (n: number) => irr.port[n ? 'sista' : 'forsta'];
  klockblommor(vy, ljus, d.klockor.map(({ p: [px, pz] }, n) => ({ x: px, z: pz, mot: 1 as const, oppen: () => +oppen(n).vaken, vantar: () => irr.vantar(n), nara: 3.6 })));
  const slog = [0, 1].map((n): number => (oppen(n).vaken ? 9 : 0));
  let drog = 0;
  vy.uppdatera.push((_, dt) => { if (!nara()) return; slog.forEach((_t, n) => (slog[n] = oppen(n).vaken ? slog[n] + dt : 0)); drog = irr.drar ? drog + dt : 0; });
  const blom = (n: number) => (u: number) => loper(u, slog[n] * 2.2, 0.14), [[ax, az], [bx, bz]] = d.klockor.map((q) => q.p), { x: gx, z: gz, mun: [mx, mz] } = d.grepp, f = portar.forsta, s = portar.sista;
  ledningar(vy, [
    // Från blomman bakom hålet ut under valvet och ner till den första porten.
    { p: [[ax + 0.1, 0.05, az + 0.1], [ax + 1, 0.06, az + 0.75], [H.x - 0.5, 0.05, H.z - 0.2], [H.x + 0.5, 0.05, H.z - 0.3], [H.x + 0.85, 0.06, f.z + 1.2], [H.x + 0.75, 0.12, f.z + 0.5], [H.x + 0.7, 0.8, f.z + 0.3]], hur: blom(0) },
    // Från roten som lianen är knuten i, längs väggen till porten längst bort.
    { p: [[mx + 0.1, 0.42, mz], [mx - 0.1, 0.12, mz - 0.02], [mx - 0.7, 0.06, r[3] + 0.85], [s.x, 0.06, r[3] + 0.95], [x[2], 0.06, r[3] + 0.75], [x[1] + 1.4, 0.06, r[3] + 0.8], [x[1] + 0.6, 0.12, r[3] + 0.75], [x[1] + 0.35, 0.8, r[3] + 0.6]], farg: '#c7ab84', hur: (u) => loper(u, drog * 2.4, 0.16) },
    // Från den sista blomman till porten bredvid.
    { p: [[bx + 0.1, 0.05, bz + 0.1], [bx + 1.2, 0.06, bz + 0.5], [x[2] + 0.4, 0.06, s.z - 0.9], [x[2] + 0.75, 0.12, s.z - 0.5], [x[2] + 0.7, 0.8, s.z - 0.3]], hur: blom(1) },
  ]);
  // Lianen som den stora tar i munnen: den är knuten i roten och ligger på marken med en gul knut i änden.
  const lianen = new Tamp(vy, 'klibb', [gx, 0, gz], 0.065, ['#7fb487', '#4f8f6a']), fast = new THREE.Vector3(mx, 0.4, mz), ring = vy.ring(0.85, 'klibb', 'hall', gx, 0.05, gz), knapp = new Handlingsknapp('klibb', 0.8), kl = vy.v.med('klibb');
  vy.lagg(knapp.g, gx, 2.05, gz);
  vy.uppdatera.push((t, dt) => {
    const h = vy.v.hundar[kl], nu = nara() && !!irr.grepp()[0], drar = irr.drar, l = Math.hypot(h.x - gx, h.z - gz);
    lianen.rita(t, dt, fast, drar ? kl : null);
    ring.rita(t, dt, { visa: nu, nara: l < 5, haller: drar });
    knapp.rita(t, dt, nu && !drar && l < 6, l < 1.8);
  });
  // Uppe på rötterna sitter några och tittar på.
  nattdjur(vy, ljus, [{ x: -12.9, y: 1.12, z: r[2] }, { x: 0.6, y: 1.12, z: r[2] - 0.05 }, { x: 1.3, y: 1.12, z: r[2], s: 0.8 }]);
}
