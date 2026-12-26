import * as THREE from 'three';
import { BREDD } from '../varldar/delar';
import { BLANKA, HOJD } from '../varldar/norrskensfjallet';
import { IS, SNO } from './fjallfarg';
import { driva } from './fjallvaxt';
import type { Kallpensel } from './fjall';
import { farga, ihop, pa, slump } from './former';
import { isen } from './repvy';
import type { Varldsvy } from './varldsvy';

/** Klasar av iskristaller längs väggarna i tunneln med den blanka isen. Bara för ögat: de står inne i väggens fot, där ingen kommer fram. */
type G = THREE.BufferGeometry;
const klam = (x: number) => Math.max(0, Math.min(1, x)), bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const TURKOS = '#7ff0e4', LILA = '#a99bff', DJUP = '#2f5fb8';

/** En kristall: sex sidor, smalare mot foten och med sned spets. */
function kristall(r: number, h: number, nr: number): G {
  const topp = slump(nr, 71) < 0.4 ? LILA : TURKOS, g = new THREE.CylinderGeometry(r, r * 0.72, h * 0.74, 6, 3), spets = new THREE.CylinderGeometry(0.001, r, h * 0.26, 6, 1);
  const delar = [g.translate(0, h * 0.37, 0), spets.translate(0, h * 0.87, 0)].map((q) => { const o = q.toNonIndexed().deleteAttribute('uv'); o.computeVertexNormals(); return o; });
  const p = ihop(delar.map((q) => farga(q, (x, y, z) => { const t = y / h, sida = 0.5 + Math.sin(Math.round((Math.atan2(z, x) / Math.PI) * 3) * 2.4 + nr) * 0.5; return bland(DJUP, topp, t * 1.05 + (sida - 0.5) * 0.35).lerp(new THREE.Color(IS.ljus), klam(t * 1.3 - 0.75)); })));
  return p;
}
/** En klase: den högsta i mitten, och de andra lutar utåt som en solfjäder in mot rummet. */
export function klase(nr: number, s: number, inat: number): G[] {
  const n = 5 + Math.floor(slump(nr, 61) * 3), ut: G[] = [];
  for (let k = 0; k < n; k++) {
    const f = n === 1 ? 0 : k / (n - 1) - 0.5, h = s * (1.9 - Math.abs(f) * 2.1 + slump(nr * 7 + k, 62) * 0.5), r = s * (0.2 + slump(nr * 7 + k, 63) * 0.12);
    ut.push(pa(kristall(r, h, nr * 7 + k), inat * slump(nr * 5 + k, 64) * 0.35 * s, -0.12, f * 1.7 * s, [f * 1.15, slump(nr + k, 65) * 2, -inat * (0.16 + slump(nr + k, 66) * 0.3)]));
  }
  return ut;
}

export function kristallerna(vy: Varldsvy, pensel: Kallpensel) {
  const h = BREDD / 2, fran = BLANKA[0].z + 3, till = BLANKA[1].z - 19;
  const delar: G[] = [];
  for (let z = fran, n = 0; z > till; z -= 3.1, n++) for (const s of [-1, 1]) {
    if (slump(n, 81 + s) < 0.3) continue;
    const zz = z + (slump(n, 83 + s) - 0.5) * 2, st = 0.7 + slump(n, 85 + s) * 0.65, x = s * (h - 0.05), y = HOJD.R2 + 1.2;
    klase(n * 2 + (s > 0 ? 1 : 0), st, -s).forEach((g) => delar.push(pa(g, x, y, zz)));
    pensel.lagg(zz, pa(farga(driva(0.95 * st, 0.4 * st, 1.4 * st, n), (_x, q) => bland(SNO.skugga, '#ffffff', 0.4 + q * 2)), x, y - 0.06, zz));
  }
  vy.lagg(isen(ihop(delar), 0.03), 0, 0, 0);
  Object.assign(vy.bitar.at(-1)!, { z: (fran + till) / 2, d: fran - till + 4 });
}
