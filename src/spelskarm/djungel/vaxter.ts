import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, farga, hud, ihop, kantad, pa, ror, slump, storblad, svarv, vajande, type Farg } from '../former';
import { P, klam, skev, sten, tona, type G, type V3 } from '../oken/form';
import { lovtuva } from '../skog';
import { BERG, F, GRON } from './farg';

/** Djungelns växter: jätteträd, ormbunkar, stora blad, lianer, blommor och svampar. Alla har roten i origo. */
const c0 = new THREE.Color(), c1 = new THREE.Color();
export { P, klam, skev, sten, tona, type G, type V3 };

/** Ett ormbunksblad: en båge med flikar som blir mindre mot spetsen. */
function ormblad(l: number, ner: number, f: string, n = 9): G {
  const rader: V3[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = l * (t - 0.18 * t * t), y = l * 0.42 * Math.sin(t * P * 0.72) - ner * t * t, w = l * (0.03 + 0.17 * Math.sin(P * Math.min(1, t * 0.9 + 0.1))) * (i % 2 ? 0.34 : 1);
    rader.push([[x, y - 0.03, 0], [x + w * 0.4, y - w * 0.3, w], [x, y + 0.05, 0], [x + w * 0.4, y - w * 0.3, -w]]);
  }
  return farga(hud(rader, true, false), (x, _y, z) => c0.set(GRON.mork).lerp(c1.set(f), klam((x / l) * 0.7 + Math.abs(z) * 0.7)));
}
/** En ormbunke, r stor, med blad åt alla håll. */
export function ormbunke(r: number, fro = 0, n = 8, f: readonly string[] = [GRON.gras, GRON.ljus]): G {
  return ihop(Array.from({ length: n }, (_, i) => vajande(kantad(pa(ormblad(r * (0.8 + slump(i, fro) * 0.4), r * (0.3 + slump(i, fro + 3) * 0.4), f[i % f.length]), 0, 0.05, 0, [0, (i / n) * P * 2 + slump(i, fro + 7) * 0.5, 0.12]), 0.4), r, 0.05)));
}
/** En trädormbunke: en luden stam med en krona av jätteblad. */
export function tradormbunke(h: number, r: number, fro = 0): G {
  const lut = (slump(fro, 1) - 0.5) * 1.4, vag = (t: number): V3 => [lut * t * t, h * t, 0], d = [kantad(ror([0, 0.3, 0.65, 1].map(vag), 0.2, tona(F.barkmork, F.barkljus, 0, h), 7, 7))];
  for (let i = 0; i < 7; i++) { const [x, y] = vag((i + 0.5) / 7); d.push(kantad(pa(cyl(0.27, 0.2, 0.2, i % 2 ? F.bark : F.barkmork, 7), x, y, 0), 0.5)); }
  d.push(pa(ormbunke(r, fro + 5, 10), lut, h - 0.05, 0));
  return ihop(d);
}
/** Ett bananblad på eget skaft, och en klunga av dem. */
export function storblad_(h: number, fro = 0, n = 5, f: readonly string[] = [GRON.mellan, GRON.gras, '#4fb067']): G {
  return ihop(Array.from({ length: n }, (_, i) => { const k = h * (0.75 + slump(i, fro) * 0.45); return kantad(pa(storblad(k, 0.5 + slump(i, fro + 2) * 0.5, f[i % f.length], [7, 6]), 0, 0, 0, [0, (i / n) * P * 2 + slump(i, fro + 4) * 0.7, 0]), 0.45); }));
}
/** Ett lövtak eller en buske. */
export const lov = (r: number, fro: number, hojd = 0.8, f: readonly string[] = ['#2c6f4d', '#4b9b4c', '#9bcb56'], fin = 2): G => kantad(lovtuva(r, fro, f, hojd, fin), 0.8);
/** Ett jätteträd: en stam med höga rötter som plankor och slingrande lianer. `r` är tjockleken en bit upp. */
export function jattetrad(h: number, r: number, fro = 0, ton: readonly [string, string] = [F.barkmork, F.bark]): G {
  const V = 14, N = 9, rader: V3[][] = Array.from({ length: V }, (_, i) => { const a = (i / V) * P * 2; return Array.from({ length: N }, (_, k): V3 => {
    const t = (k / (N - 1)) ** 1.7, y = h * t, veck = 0.5 + 0.5 * Math.cos(a * 5 + fro + y * 0.12), fot = 1 + (0.5 + 1.5 * veck ** 3) * Math.exp(-y * 0.62) + 0.12 * veck, q = r * (1 - 0.18 * t) * fot;
    return [Math.sin(a) * q + Math.sin(t * 3 + fro) * 0.3 * r, y - 0.15, Math.cos(a) * q];
  }); });
  const stam = farga(hud(rader), (x, y, z) => { const n = brus(x * 0.9 + fro, y * 0.35, z * 0.9), m = brus(x * 1.6, y * 0.8 + fro, z * 1.6); return m > 0.56 + y * 0.03 ? c0.set(n > 0.5 ? '#7fae4b' : '#5f9148') : c0.set(ton[0]).lerp(c1.set(ton[1]), klam((n - 0.3) * 2)); });
  const d = [kantad(stam)];
  // En lian som slingrar sig runt stammen.
  const varv: V3[] = Array.from({ length: 9 }, (_, i) => { const a = i * 0.85 + fro, y = 0.6 + i * h * 0.09, q = r * (1.08 + 0.9 * Math.exp(-y * 0.6)); return [Math.sin(a) * q, y, Math.cos(a) * q]; });
  d.push(kantad(ror(varv, 0.11, tona('#4f8f45', '#86bd55', 0, h * 0.7), 18, 5), 0.6));
  return ihop(d);
}
/** En lian som hänger mellan två punkter, med små blad. `hang` är hur mycket mitten sjunker. */
export function lian(a: V3, b: V3, hang: number, r = 0.075, blad = 6, fro = 0, f: Farg = '#6fa84a'): G {
  const p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * hang * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const d = [kantad(ror(Array.from({ length: 7 }, (_, i) => p(i / 6)), r, f, 12, 5), 0.6)];
  for (let i = 0; i < blad; i++) { const [x, y, z] = p((i + 0.6) / (blad + 0.4)); d.push(kantad(pa(boll(0.17, i % 2 ? GRON.gras : GRON.mellan, 6), x + (slump(i, fro) - 0.5) * 0.2, y - 0.14, z, [slump(i, fro + 2), i, 0.6], [0.62, 1.2, 0.22]), 0.4)); }
  return ihop(d);
}
/** En jätteblomma med tjocka kronblad och en knopp i mitten. */
export function jatteblomma(h: number, r: number, f: string, mitt: string = F.gul, n = 6, upp = 0.5, prickar: string | null = null): G {
  // De små syns bara på håll och behöver färre trianglar.
  const liten = r < 0.45, d: G[] = [kantad(ror([[0, 0, 0], [0.08 * r, h * 0.5, 0.05], [0, h, 0]], 0.09 * Math.max(0.7, r), tona(GRON.mork, GRON.gras, 0, h), liten ? 2 : 6, liten ? 4 : 6), 0.7)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * P * 2, blad = farga(new THREE.SphereGeometry(0.5, liten ? 6 : 8, liten ? 3 : 6).scale(r * 0.62, r * 0.13, r).translate(0, 0, r * 0.47), (x, _y, z) => (prickar && brus(x * 5.4, 1, z * 5.4) > 0.62 ? prickar : c0.set(f).lerp(c1.set('#fff4e0'), klam(0.42 - z / r) * 0.8)));
    d.push(kantad(pa(blad, 0, h, 0, [-upp, a, 0]), 0.6));
  }
  d.push(kantad(pa(boll(r * 0.27, mitt, liten ? 6 : 9), 0, h + r * 0.1, 0, [0, 0, 0], [1, 0.8, 1]), 0.7));
  return vajande(ihop(d), h + r, 0.03);
}
/** En liten klunga blommor på marken. */
export function blomklunga(n: number, r: number, f: readonly string[], fro = 0): G {
  return ihop(Array.from({ length: n }, (_, i) => pa(jatteblomma(0.35 + slump(i, fro) * 0.3, 0.26 + slump(i, fro + 1) * 0.1, f[i % f.length], F.gul, 5), Math.sin(i * 2.4) * r * Math.sqrt((i + 0.5) / n), 0, Math.cos(i * 2.4) * r * Math.sqrt((i + 0.5) / n))));
}
/** En svamp med prickig hatt. */
export function svamp(h: number, r: number, f: string, prick = '#fff3d9'): G {
  const hatt = farga(new THREE.SphereGeometry(r, 14, 7, 0, P * 2, 0, P * 0.55).scale(1, 0.72, 1), (x, y, z) => (brus(x * (3 / r) * 0.8 + h, y * 3, z * (3 / r) * 0.8) > 0.64 ? prick : f));
  return ihop([kantad(svarv([[r * 0.28, 0], [r * 0.2, h * 0.5], [r * 0.24, h]], tona('#e7d3b2', '#fff4dd', 0, h), 9)), kantad(pa(hatt, 0, h - r * 0.08, 0))]);
}
/** En rund sten med mossa på toppen. */
export function mossten(r: number, h: number, fro = 0, f: readonly [string, string, string] = [BERG.mork, BERG.mellan, BERG.mossa], fin = 2): G {
  const g = new THREE.IcosahedronGeometry(1, fin), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + (brus(x * 1.5 + fro, y * 1.5, z * 1.5) - 0.5) * 0.5; p.setXYZ(i, x * k * r, (y * k * 0.5 + 0.42) * h, z * k * r); }
  g.computeVertexNormals();
  return kantad(farga(g, (x, y, z) => { const n = brus(x * 1.3 + fro, y * 2, z * 1.3); return y > h * 0.62 + (n - 0.5) * h * 0.5 ? c0.set(f[2]).lerp(c1.set(GRON.ljus), klam(n - 0.35)) : c0.set(f[0]).lerp(c1.set(f[1]), klam(y / h + n - 0.4)); }));
}
/** Punkter runt en `mossten` med samma mått, `y` meter upp och precis utanför ytan, till ett rep som är lagt runt den. */
export function runtSten(r: number, h: number, fro: number, y: number, ut = 0.05, n = 18): [number, number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * P * 2;
    let e = 0, k = 1;
    for (let g = 0; g < 5; g++) (e = Math.max(-0.95, Math.min(0.95, (y / h - 0.42) / (0.5 * k)))), (k = 1 + (brus(Math.cos(a) * Math.sqrt(1 - e * e) * 1.5 + fro, e * 1.5, Math.sin(a) * Math.sqrt(1 - e * e) * 1.5) - 0.5) * 0.5);
    const l = Math.sqrt(1 - e * e) * k * r + ut;
    return [Math.cos(a) * l, y, Math.sin(a) * l];
  });
}
/** En vägg av stora runda stenar längs en brant, b bred och h hög, med framsidan vänd mot +z i z = 0. Mossa och små lianer hänger över kanten. */
export function stenvagg(b: number, h: number, fro = 0, f: readonly [string, string, string] = [BERG.mork, BERG.mellan, BERG.mossa], grov = 1): G {
  // `grov` ger större och färre stenar, för en vägg som man bara ser från sidan.
  const d: G[] = [], rader = Math.max(1, Math.round(h / (1.35 * grov))), hh = h / rader;
  for (let r = 0; r < rader; r++) {
    let x = -b / 2 - slump(r, fro) * 0.8;
    for (let i = 0; x < b / 2; i++) {
      const w = (1.5 + slump(i, r + fro) * 1.5) * grov, g = sten(w, hh * 1.08, 1.1, i + r * 7 + fro, r === rader - 1 ? [f[1], f[1]] : [f[1], f[0]], 0.3, 1);
      d.push(kantad(pa(g, x + w / 2, r * hh - 0.04, -0.38 + (slump(i, r + 3) - 0.5) * 0.2)));
      x += w * 0.97;
    }
  }
  return ihop(d);
}
/** Mossa som hänger över kanten på en brant, som en ojämn list av lövtuvor. */
export function mosskant(b: number, fro = 0, f: readonly string[] = ['#4b8b45', '#74b04b', '#b2d862']): G {
  const n = Math.round(b / 1.35);
  return ihop(Array.from({ length: n }, (_, i) => pa(lov(0.7 + slump(i, fro) * 0.3, i + fro, 0.42, f, 1), -b / 2 + ((i + 0.5) / n) * b, -0.1 - slump(i, fro + 5) * 0.12, 0.02)));
}
