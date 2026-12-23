import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, pa, ring, ror, sak, slump, svarv } from './former';
import { Flock, ihav, samman } from './havsfarg';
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
 * Gångspelet från ett gammalt skepp. Simmar båda runt åt samma håll vrider det sig, och kedjan rullas upp på trumman
 * och drar ner vindbryggan som står i öppningen. Sista biten faller den av sig själv, och sedan är vägen bred och fri.
 */
export function gangspelet(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.spel;
  if (!q) return;
  const { x, z, r, bro } = q.p, marken = new Krokmarken(vy, q.krok, 'runt'), led = bro.z - bro.d / 2 + 0.3, LANGD = bro.d - 0.35, FALL = INST.hav.pussel.bryggFall;
  // Själva spelet: en midja där slangen ligger, ribbor, en trumma för kedjan och ett lock med hål för spakarna.
  const spel = vy.lagg(ihav(sak(ihop([
    svarv([[0, -0.1], [r * 1.5, -0.1], [r * 1.5, 0.12], [r * 1.12, 0.2], [r * 1.02, 0.34]], (a, y, c) => (y > 0.1 ? '#b57a48' : TRA(a, y, c)), 22),
    svarv([[r * 1.0, 0.3], [r * 0.86, 0.9], [r * 0.84, 1.3], [r * 0.95, 1.75], [r * 1.12, 1.9], [r * 1.14, 2.02], [r * 0.8, 2.1], [r * 0.78, 2.45], [r * 1.12, 2.54], [r * 1.16, 2.7]], (a, y, c) => (y > 1.8 && y < 2.06 ? MASSING : TRA(a, y, c)), 22),
    svarv([[r * 1.16, 2.68], [r * 1.2, 2.86], [r * 1.0, 3.02], [r * 0.4, 3.1], [0, 3.12]], (a, _y, c) => (Math.hypot(a, c) < r * 0.45 ? '#fff0b0' : MASSING), 22),
    ...Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * P; return pa(farga(new THREE.CapsuleGeometry(0.075, 1.1, 3, 6), TRA), cos(a) * r * 0.95, 1.05, sin(a) * r * 0.95, [0, 0, 0], [1, 1, 1]); }),
    ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * 2 * P + 0.3; return pa(cyl(0.13, 0.13, 0.08, '#4a2f1d', 9), cos(a) * r * 1.15, 2.78, sin(a) * r * 1.15, [0, -a, P / 2]); }),
    pa(sjostjarna(0.34, '#ff7d73'), 0.1, 3.08, 0.1), ...[[0.5, 0.7, 0.62], [-0.72, 1.55, 0.35], [0.2, 1.45, 0.76]].map(([a, y, c]) => pa(boll(0.09, '#f3ead8', 7), a, y, c)),
  ]), 0.045), 0.045), x, 0, z);

  // Vindbryggan: gamla plankor som går i varandra, så att inget ljus slipper igenom. Den står på sin stock i kanjonen, och de mörka bjälkarna hamnar undertill när den ligger ner.
  const B = bro.b / 2, brygga = new THREE.Group(), n = 7, gron = (u: number, y: number, w: number) => { const t = TRA(u, y, w); return brus(u * 1.3, y * 0.7, 3) > 0.5 + y * 0.09 ? '#6f8f5e' : t; };
  const plankor: G[] = Array.from({ length: n }, (_, k) => { const b = (2 * B) / n, l = LANGD - 0.05 - slump(k, 3) * 0.3; return pa(farga(new THREE.CapsuleGeometry(0.5, l - 1, 4, 10), (u, y, w) => gron(u + k * 3, y + l / 2, w)), -B + b * (k + 0.5), l / 2, 0, [0, 0, (slump(k, 5) - 0.5) * 0.014], [b * 1.09, 1, 0.25]); });
  brygga.add(ihav(sak(samman([
    ...plankor, ...[1.3, 3.6, 5.9].map((y) => pa(farga(new THREE.CapsuleGeometry(0.17, 2 * B - 0.7, 3, 9), '#7a5236'), 0, y, 0.2, [0, 0, P / 2])),
    ...[1.3, 3.6, 5.9].flatMap((y) => [-2.5, -1.25, 0, 1.25, 2.5].map((a) => pa(boll(0.11, MASSING, 7), a, y, 0.37))),
    // Beslaget och ringen som kedjan sitter i.
    pa(farga(new THREE.CapsuleGeometry(0.16, 0.5, 3, 8), MORKMASSING), 0, LANGD - 0.25, 0), pa(ring(0.27, 0.08, MASSING), 0, LANGD + 0.24, 0),
    ...[[-1.9, 4.5, 0.35, 0], [1.7, 2.5, 0.42, 2], [0.7, 4.7, 0.3, 4]].map(([a, y, s, f]) => pa(sjostjarna(s, KORALL[f]), a, y, 0.16, [P / 2, 0, a])),
  ]), 0.05), 0.05));
  vy.lagg(brygga, bro.x, 0.12, led);
  // Stocken den vrids runt ligger halvt nere i sanden och går in i väggen på båda sidor.
  vy.lagg(ihav(sak(ihop([bjalke([-B - 0.7, 0, 0], [B + 0.7, 0, 0], 0.26), ...[-1, 1].flatMap((s) => [pa(ring(0.29, 0.07, MASSING), s * (B - 0.35), 0, 0, [0, P / 2, 0]), pa(ring(0.29, 0.07, MASSING), s * 1.2, 0, 0, [0, P / 2, 0])])]), 0.05), 0.05), bro.x, 0, led);

  // Kedjan går från trumman till ringen i bryggans överkant. Länkarna är alltid lika stora: det som är över ligger lindat på trumman.
  const L = 42, STEG = 0.35, R = r * 0.88, lankar = new Flock(pa(ring(0.125, 0.045, '#8593b0', 2 * P, [5, 11]), 0, 0, 0, [0, 0, 0], [1, 1.5, 1]), L, 0.03), o = new THREE.Object3D(), d = new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0), N = 24;
  vy.lagg(lankar.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z - 5;
  const spand = Array.from({ length: N + 1 }, () => new THREE.Vector3()), langs = new Float32Array(N + 1), p0 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let oppen = q.dragen, vfart = 0, vrid = 0, slog = q.klar;
  vy.uppdatera.push((t, dt) => {
    marken.rita(t, dt, !q.klar);
    // Bryggan är tung: den gungar till i varje hack.
    const h = Math.min(dt, 0.04);
    vfart += ((q.dragen - oppen) * 90 - vfart * 9) * h;
    oppen += vfart * h;
    vrid += (q.vrid - vrid) * Math.min(1, dt * 14);
    spel.rotation.y = -vrid;
    // Sista biten faller den av sig själv, och studsar till i sanden.
    const lut = 0.05 + Math.max(-0.02, oppen), f = q.klar ? Math.min(1, q.tid / FALL) : 0, efter = q.tid - FALL, v = lut + (P / 2 - lut) * f * f - (f < 1 ? 0 : 0.07 * Math.abs(sin(efter * 8)) * Math.exp(-efter * 3.6));
    brygga.rotation.x = v;
    if (f >= 1 && !slog) {
      slog = true;
      for (const [zz, s] of [[bro.z + 3.2, 1.2], [bro.z, 1], [bro.z - 2.6, 0.8]]) for (const sida of [-1, 1]) moln.runt(bro.x + sida * (B + 0.2), 0.2, zz, 5, 1.5 * s, 0.75);
      moln.runt(bro.x, 0.2, led + LANGD + 0.5, 9, 2, 0.8);
      bubblor.moln(bro.x, 0.6, bro.z + 2, 24, 0.17, 2.4);
    }
    if (!brygga.visible) return;
    // Spänd går kedjan rakt genom vattnet. När bryggan ligger ner lägger den sig på botten och upp längs pelaren.
    const slak = q.klar ? Math.min(1, Math.max(0, efter) / 0.6) : 0, hang = q.klar ? 0 : 0.5 * (1 - Math.min(1, Math.abs(q.fart) * 2));
    b.set(bro.x, 0.12 + (LANGD + 0.3) * cos(v), led + (LANGD + 0.3) * sin(v));
    const ut = Math.atan2(b.z - z, b.x - x) + 1.35, [cx, cz] = [cos(ut), sin(ut)];
    a.set(x + cx * R, 2.3, z + cz * R);
    const vila = new THREE.CatmullRomCurve3([b.clone(), new THREE.Vector3(b.x + 0.25, 0.08, b.z + 0.55), new THREE.Vector3(x + cx * r * 1.4, 0.09, z + cz * r * 1.4 - 0.75), new THREE.Vector3(x + cx * r * 1.62, 0.2, z + cz * r * 1.62), new THREE.Vector3(x + cx * r * 1.2, 0.6, z + cz * r * 1.2), new THREE.Vector3(x + cx * r * 1.1, 1.4, z + cz * r * 1.1), new THREE.Vector3(x + cx * r * 1.24, 2.02, z + cz * r * 1.24), a.clone()], false, 'centripetal');
    spand.forEach((p, i) => {
      const u = i / N;
      p.lerpVectors(b, a, u).y -= 4 * hang * u * (1 - u);
      if (slak) p.lerp(vila.getPoint(u, p0), slak * slak * (3 - 2 * slak));
      langs[i] = i ? langs[i - 1] + p.distanceTo(spand[i - 1]) : 0;
    });
    for (let i = 0, k = 0; i < L; i++) {
      const s = (i + 0.5) * STEG, over = s - langs[N];
      if (over > 0) {
        const w = ut + over / R;
        o.position.set(x + cos(w) * R, 2.3 - 0.028 * over, z + sin(w) * R);
        d.set(-sin(w), 0, cos(w));
      } else {
        while (k < N - 1 && langs[k + 1] < s) k++;
        o.position.lerpVectors(spand[k], spand[k + 1], (s - langs[k]) / Math.max(1e-4, langs[k + 1] - langs[k]));
        d.subVectors(spand[k + 1], spand[k]).normalize();
      }
      o.quaternion.setFromUnitVectors(UPP, d);
      o.rotateY((i % 2) * (P / 2) + 0.3);
      o.scale.set(1, 1.12, 1);
      o.updateMatrix();
      lankar.m.setMatrixAt(i, o.matrix);
    }
    lankar.klar();
  });
}
