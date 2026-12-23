import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, pa, ring, ror, sak, slump, svarv } from './former';
import { Flock, ihav } from './havsfarg';
import { KORALL, sjostjarna } from './korall';
import type { Sandmoln } from './sandmoln';
import { Krokmarken } from './vagvisare';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, { sin, cos } = Math;
/** Skeppsvirke som har legat länge i havet: ådrigt, blekt upptill och grönt nedtill. */
export const TRA = (x: number, y: number, z: number) => { const v = brus(x * 6, y * 1.2, z * 6), a = brus(x * 14, y * 2.2, z * 14); return a > 0.68 ? '#5f3d26' : v > 0.58 ? '#b57a48' : v < 0.34 ? '#7a5236' : '#94613c'; };
export const MASSING = '#ffc933', MORKMASSING = '#e0901f';
/** En rund bjälke mellan två punkter. */
export const bjalke = (a: [number, number, number], b: [number, number, number], r: number, farg: typeof TRA | string = TRA): G => ror([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, farg, 6, 9);

/**
 * Gångspelet från ett gammalt skepp. Simmar båda runt åt samma håll vrider det sig, kedjan rullas upp på trumman
 * och drar upp den stora luckan i nederkanten, som en kattlucka.
 */
export function gangspelet(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.spel;
  if (!q) return;
  const { x, z, r } = q.p, port = q.p.port, marken = new Krokmarken(vy, q.krok, 'runt');
  // Själva spelet: en midja där slangen ligger, ribbor, en trumma för kedjan och ett lock med hål för spakarna.
  const spel = vy.lagg(ihav(sak(ihop([
    svarv([[0, -0.1], [r * 1.5, -0.1], [r * 1.5, 0.12], [r * 1.12, 0.2], [r * 1.02, 0.34]], (a, y, c) => (y > 0.1 ? '#b57a48' : TRA(a, y, c)), 22),
    svarv([[r * 1.0, 0.3], [r * 0.86, 0.9], [r * 0.84, 1.3], [r * 0.95, 1.75], [r * 1.12, 1.9], [r * 1.14, 2.02], [r * 0.8, 2.1], [r * 0.78, 2.45], [r * 1.12, 2.54], [r * 1.16, 2.7]], (a, y, c) => (y > 1.8 && y < 2.06 ? MASSING : TRA(a, y, c)), 22),
    svarv([[r * 1.16, 2.68], [r * 1.2, 2.86], [r * 1.0, 3.02], [r * 0.4, 3.1], [0, 3.12]], (a, _y, c) => (Math.hypot(a, c) < r * 0.45 ? '#fff0b0' : MASSING), 22),
    ...Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * P; return pa(farga(new THREE.CapsuleGeometry(0.075, 1.1, 3, 6), TRA), cos(a) * r * 0.95, 1.05, sin(a) * r * 0.95, [0, 0, 0], [1, 1, 1]); }),
    ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * 2 * P + 0.3; return pa(cyl(0.13, 0.13, 0.08, '#4a2f1d', 9), cos(a) * r * 1.15, 2.78, sin(a) * r * 1.15, [0, -a, P / 2]); }),
    pa(sjostjarna(0.34, '#ff7d73'), 0.1, 3.08, 0.1), ...[[0.5, 0.7, 0.62], [-0.72, 1.55, 0.35], [0.2, 1.45, 0.76]].map(([a, y, c]) => pa(boll(0.09, '#f3ead8', 7), a, y, c)),
  ]), 0.045), 0.045), x, 0, z);

  // Luckan hänger i sin överkant. Den är av gamla plankor med mässing runt om, rund upptill som öppningen i revet. Plankorna går in i varandra, så att inget ljus slipper igenom.
  const B = port.b / 2 + 0.25, H = 6.5, lucka = new THREE.Group(), topp = 6.75, led = port.z + 0.35;
  const plankor: G[] = Array.from({ length: 6 }, (_, k) => { const a = -B + 0.55 + k * ((2 * B - 1.1) / 5), l = H - (Math.abs(a) / B) ** 2.4 * 1.5; return pa(farga(new THREE.CapsuleGeometry(0.5, l - 0.9, 4, 10), (u, y, w) => TRA(u + k * 3, y, w)), a, -H + l / 2, 0, [0, 0, (slump(k, 3) - 0.5) * 0.02], [1.16, 1, 0.42]); });
  lucka.add(ihav(sak(ihop([
    ...plankor, ...[-1.5, -3.5, -5.5].map((y) => pa(farga(new THREE.CapsuleGeometry(0.17, 2 * B - 0.8, 3, 8), '#7a5236'), 0, y, 0.26, [0, 0, P / 2])),
    ...[-1.5, -3.5, -5.5].flatMap((y) => [-2.3, -1.1, 0, 1.1, 2.3].map((a) => pa(boll(0.11, MASSING, 7), a, y, 0.42))),
    pa(ring(0.34, 0.09, MASSING), 0, -H + 0.55, 0.42), pa(cyl(0.2, 0.24, 0.14, MORKMASSING, 10), 0, -H + 0.9, 0.36, [P / 2, 0, 0]),
    ...[[-1.9, -2.5, 0.35, 0], [1.7, -4.6, 0.42, 2], [0.7, -2.4, 0.3, 4]].map(([a, y, s, f]) => pa(sjostjarna(s, KORALL[f]), a, y, 0.3, [P / 2, 0, a])),
  ].map((g) => (g.index ? g.toNonIndexed() : g))), 0.05), 0.05));
  vy.lagg(lucka, port.x, topp, led);
  // Bjälken den hänger i, vilar i revet på båda sidor.
  vy.lagg(ihav(sak(ihop([bjalke([-B - 1.4, 0, 0], [B + 1.4, 0, 0], 0.4), ...[-1, 1].flatMap((s) => [pa(ring(0.44, 0.09, MASSING), s * (B - 0.7), 0, 0, [0, P / 2, 0]), pa(ring(0.44, 0.09, MASSING), s * (B + 0.9), 0, 0, [0, P / 2, 0])])]), 0.05), 0.05), port.x, topp + 0.15, led);

  const L = 34, lankar = new Flock(pa(ring(0.125, 0.045, '#8593b0', 2 * P, [5, 11]), 0, 0, 0, [0, 0, 0], [1, 1.5, 1]), L, 0.03), o = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0);
  vy.lagg(lankar.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z - 5;
  let oppen = q.hissat, vfart = 0, klar = q.klar, vrid = 0;
  vy.uppdatera.push((t, dt) => {
    marken.rita(t, dt, !q.klar);
    // Luckan är tung: den gungar till i varje hack.
    const h = Math.min(dt, 0.04);
    vfart += ((q.hissat - oppen) * 90 - vfart * 9) * h;
    oppen += vfart * h;
    vrid += (q.vrid - vrid) * Math.min(1, dt * 14);
    spel.rotation.y = -vrid;
    const v = Math.max(-0.02, oppen) * 1.5 + (q.klar ? Math.exp(-q.tid * 1.6) * sin(q.tid * 9) * 0.09 : 0);
    lucka.rotation.x = -v;
    if (q.klar && !klar) {
      klar = true;
      moln.runt(port.x, 0.3, port.z, 12, 2.4, 0.8);
      bubblor.moln(port.x, 5.4, port.z + 3, 20, 0.18, 2.4);
    }
    if (!lucka.visible) return;
    // Kedjan: några varv runt trumman och sedan rakt till ringen längst ner på luckan.
    const y = -H + 0.55, zz = 0.5;
    b.set(port.x, topp + y * cos(v) + zz * sin(v), led + zz * cos(v) - y * sin(v));
    const ut = Math.atan2(b.z - z, b.x - x) + 1.35, R = r * 0.86;
    a.set(x + cos(ut) * R, 2.28, z + sin(ut) * R);
    const varv = 8 + Math.round(oppen * 9), hang = q.klar ? 0.12 : 0.5 * (1 - Math.min(1, Math.abs(q.fart) * 2));
    for (let i = 0; i < L; i++) {
      if (i < varv) {
        const w = ut + 0.32 + i * 0.4;
        o.position.set(x + cos(w) * (R + 0.02 * (i % 3)), 2.2 + 0.07 * Math.floor(i / 5) * 0.8, z + sin(w) * R);
        o.quaternion.setFromUnitVectors(UPP, d.set(-sin(w), 0, cos(w)));
        o.rotateY((i % 2) * (P / 2));
        o.scale.set(1, 1, 1);
      } else {
        const n = L - varv, u = (i - varv + 0.5) / n;
        o.position.lerpVectors(a, b, u).y -= 4 * hang * u * (1 - u);
        o.quaternion.setFromUnitVectors(UPP, d.subVectors(b, a).normalize());
        o.rotateY((i % 2) * (P / 2) + 0.3);
        o.scale.set(1, a.distanceTo(b) / (n * 0.31), 1);
      }
      o.updateMatrix();
      lankar.m.setMatrixAt(i, o.matrix);
    }
    lankar.klar();
  });
}
