import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { boll, farga, hud, pa } from './former';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;

/**
 * Ett musselskal med räfflor från gångjärnet, som ligger i origo med gapet mot +z. Längden är 2 r.
 * upp = 1 är locket och -1 är den undre halvan. Skalet är tjockt, så att insidan också syns, och det buktar ner till gångjärnet runt hela baksidan, så att det är helt när det står öppet.
 */
export function skalhalva(r: number, upp: 1 | -1, hojd: number, rafflor: number, djup: number, ute: (f: number, rho: number) => string, inne: string, [runt, ut] = [22, 7]): G {
  const punkt = (f: number, rho: number, in_: number): P3 => {
    const R = 2 * r * cos(f) ** 0.8, kam = cos(f * rafflor), d = rho * R * (1 + 0.045 * kam * rho), bak = Math.sqrt(Math.max(0, 1 - (Math.abs(f) / 1.31) ** 4)), h = hojd * sin(P * Math.min(1, rho) ** 0.56) ** 0.8;
    return [sin(f) * d * 1.12 * (1 - in_ * 0.05), upp * Math.max(0, (h * (1 - in_ * 0.16) + kam * djup * Math.sqrt(rho)) * bak - in_ * 0.05) + (rho > 0.99 ? upp * djup * kam * 0.6 : 0), cos(f) * d * (1 - in_ * 0.03)];
  };
  const rader: P3[][] = Array.from({ length: runt + 1 }, (_, i) => {
    const f = (0.5 - i / runt) * 2.62 * upp;
    return [...Array.from({ length: ut + 1 }, (_, k) => punkt(f, k / ut, 0)), ...Array.from({ length: ut }, (_, k) => punkt(f, 0.985 * (1 - k / (ut - 1)), 1))];
  });
  const g = hud(rader, false, false), p = g.attributes.position, c = new Map<string, THREE.Color>(), farg = (f: string) => c.get(f) ?? (c.set(f, new THREE.Color(f)), c.get(f)!), a = new Float32Array(p.count * 3), n = 2 * ut + 1;
  for (let i = 0; i < p.count; i++) {
    const rad = Math.floor(i / n), k = i % n, f = (rad / runt - 0.5) * 2.62;
    farg(k <= ut ? ute(f, k / ut) : inne).toArray(a, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.toNonIndexed();
}
/** Den mjuka kudden som pärlan ligger på, för en snäcka med radien 1. */
export const kudden = (mork = '#ffd3c9', ljus = '#ffe9e0') => pa(boll(0.5, (x, y, z) => new THREE.Color(brus(x * 5, y * 5, z * 5) > 0.55 ? mork : ljus), 11), 0, -0.06, 1.02, [0, 0, 0], [1.35, 0.42, 1.2]).toNonIndexed().deleteAttribute('uv') as G;
/** En rund bit av ett klot, vänd framåt: iris och pupill. */
export const kalott = (r: number, vid: number, f: string, [runt, ut] = [26, 5]) => farga(new THREE.SphereGeometry(r, runt, ut, 0, 2 * P, 0, vid).rotateX(P / 2), f);
/** Ett öga som tittar framåt: vitan, irisen med en mörk kant, en stor pupill och en glansfläck. */
export const ogonform = (r: number, iris: string): G[] => [
  boll(r, '#fffaf4', 16), kalott(r * 1.012, 0.8, '#3f2740', [20, 4]), kalott(r * 1.03, 0.7, iris, [20, 4]), kalott(r * 1.05, 0.44, '#201522', [18, 3]), pa(boll(r * 0.2, '#ffffff', 7), r * 0.3, r * 0.36, r * 0.9),
];
/** Ett ögonlock: ett halvt klot som fälls upp över ögat. Vid 0,3 är det stängt och vid -2,2 är det borta. */
export const ogonlock = (r: number, farg: string, kant: string) => farga(new THREE.SphereGeometry(r * 1.12, 20, 10, 0, 2 * P, 0, P / 2).rotateX(P / 2), (_x, _y, z) => (z < r * 0.16 ? kant : farg));
