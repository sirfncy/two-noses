import * as THREE from 'three';
import type { Bana, Block } from '../regler/bana';
import { kant } from '../regler/kusten';
import { angsblomma, boll, farga, hud, kantad, pa, slump, stra } from './former';
import { sten } from './klippor';
import type { Pensel } from './varldsvy';

type P3 = [number, number, number];
const P = Math.PI, { sin, cos, floor } = Math, GRAS = ['#4da63a', '#6fc045', '#3f9a3c', '#8fcf55'], STEN = ['#b3a58f', '#9d9282', '#c6b59b', '#8f8a82'], ROT = ['#a87848', '#96683c', '#b98a55'], TORV = ['#86c850', '#7bbf4a', '#92d05a'], TOPP = new THREE.Color('#5aa640');

/** En rot som kommer fram under grästorven, hänger ner och smalnar av till en spets. */
function rot(fran: P3, dx: number, l: number, r: number, f: string, kant?: number) {
  const g = farga(hud(Array.from({ length: 9 }, (_, i): P3[] => {
    const t = i / 8, x = fran[0] + dx * (t + 0.25 * sin(t * 5 + l * 7)), y = fran[1] - l * t ** 1.25, z = fran[2] + 0.26 * sin(Math.min(1, t * 1.5) * P * 0.72), s = r * (1 - t) + 0.012;
    return Array.from({ length: 6 }, (_, j): P3 => { const v = (-j / 6) * 2 * P; return [x + cos(v) * s, y, z + sin(v) * s]; });
  }), true, false), f);
  return kant ? kantad(g, kant) : g;
}

/** Jordväggen framför en ö som ligger högre än den före: lager av jord, stenar som sticker fram, rötter och gräs som hänger över kanten. `fot` är marken nedanför. */
export function jordvagg(b: Bana, q: Block, fot: number, { stort, smatt }: Pensel) {
  const halv = q.b / 2, z0 = q.z + q.d / 2, topp = q.topp - 0.4, H = topp - fot, B = 2 * halv;
  // Väggen är rak mellan var halvmeter, precis som marken i tradgard.ts.
  const vid = (x: number) => { const a = floor((x + halv) * 2) / 2 - halv, t = (x - a) * 2; return z0 - 0.15 + kant(b, z0, a) * (1 - t) + kant(b, z0, a + 0.5) * t; };
  const vag = (x: number, n: number) => 0.5 * sin(x * 0.55 + n * 2.1) + 0.32 * sin(x * 1.37 + n) + 0.18 * sin(x * 3.1 + n * 4);
  const lager = (over: (x: number) => number, under: (x: number) => number, f: string, ut: number) => {
    const g = new THREE.BufferGeometry(), p: number[] = [], index: number[] = [], n = Math.round(B * 4);
    for (let i = 0; i <= n; i++) {
      const x = -halv + (i / n) * B, z = vid(Math.min(x, halv - 0.001)) + ut;
      p.push(x, over(x), z, x, under(x), z);
      if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    smatt(z0, farga(g, f));
  };
  // Mörk mylla överst, ett ljust sandlager i mitten och fuktig jord längst ner.
  lager(() => topp, (x) => topp - 0.62 - 0.2 * vag(x, 1) - 0.3 * Math.max(0, sin(x * 2.3 + sin(x) * 2)) ** 6, '#85532f', 0.012);
  lager((x) => fot + H * 0.5 + 0.24 * vag(x, 2), (x) => fot + H * 0.36 + 0.2 * vag(x, 3), '#cc9a62', 0.012);
  lager((x) => fot + H * 0.13 + 0.18 * vag(x, 4), () => fot - 0.1, '#7f5133', 0.012);
  // Stenarna ligger mest i sandlagret och nere vid foten.
  for (let n = 0; n < B * 1.15; n++) {
    const x = -halv + 0.4 + slump(n, 1) * (B - 0.8), i = n % 5, y = fot + H * (i < 2 ? 0.43 : i < 4 ? 0.12 : 0.72) + (slump(n, 2) - 0.5) * H * 0.2, r = 0.13 + slump(n, 3) ** 2 * 0.42;
    (r > 0.2 ? stort : smatt)(z0, pa(sten(r, n, STEN[n % 4]), x, y, vid(x) + 0.05, [0, 0, (slump(n, 4) - 0.5) * 0.8], [1.3, 0.82, 0.42]));
  }
  // Några grova rötter och små trådar mellan dem.
  for (let n = 0; n < B / 3.4; n++) {
    const x = -halv + 1 + n * 3.4 + slump(n, 5) * 1.9;
    if (x > halv - 1) break;
    stort(z0, rot([x, topp + 0.05, vid(x) - 0.06], (slump(n, 6) - 0.5) * 1.8, 1 + slump(n, 9) * 1.1, 0.13 + slump(n, 12) * 0.05, ROT[n % 3], 0.8));
    for (const k of [-1, 1]) smatt(z0, rot([x + k * (0.3 + slump(n, k + 7) * 0.5), topp + 0.05, vid(x) - 0.04], k * slump(n, k + 14) * 0.7, 0.5 + slump(n, k + 10) * 0.6, 0.045, ROT[(n + 1) % 3]));
  }
  // Grästorven hänger över kanten i tungor av olika längd, så att den blir mjuk.
  for (let n = 0; n < B * 4.4; n++) {
    const x = -halv + (n + slump(n, 15) * 0.8) / 4.4, h = 0.42 + 0.3 * (0.5 + 0.5 * vag(x, 6)) + slump(n, 16) ** 2 * 0.5, z = vid(Math.min(x, halv - 0.01)) + 0.21;
    stort(z0, pa(stra(h, (slump(n, 20) - 0.5) * h * 0.5, TORV[n % 3], 0.15 + slump(n, 17) * 0.05, TOPP), x, topp + 0.3, z, [P, slump(n, 19) * 0.5, 0], [1, 1, 0.55]));
  }
  // Nere vid foten växer det lite, och småsten har rasat ner.
  for (let n = 0; n < B * 0.8; n++) {
    const x = -halv + slump(n, 21) * B, z = vid(Math.min(x, halv - 0.01)) + 0.12 + slump(n, 22) * 0.3;
    if (n % 3 === 0) smatt(z0, pa(boll(0.07 + slump(n, 23) * 0.12, STEN[n % 4], 8), x, fot + 0.02, z + 0.12, [0, n, 0], [1.3, 0.65, 1]));
    else if (n % 7 === 1) for (const k of [-1, 0, 1]) smatt(z0, pa(angsblomma(0.3 + slump(n, k + 25) * 0.25, k ? '#fffdf4' : '#ffb3cf'), x + k * 0.22, fot, z + 0.1 * k, [0, slump(n, k + 28) * 6, 0]));
    else for (const k of [-1, 0, 1]) smatt(z0, pa(stra(0.35 + slump(n, k + 31) * 0.5, k * 0.2, GRAS[(n + k + 4) % 4], 0.07), x + k * 0.11, fot - 0.02, z));
  }
}
