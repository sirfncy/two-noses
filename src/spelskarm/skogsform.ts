import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { boll, farga, hud, pa, slump, vajande } from './former';

/** Formerna som bokskogen är byggd av: stammar, rötter, ormbunkar och löv. Allt är framvuxet, så inget är rakt och ingenting är likt något annat. */
export type G = THREE.BufferGeometry;
export type P3 = [number, number, number];
const P = Math.PI;
export const BARK = '#a9b7b8', ROT = '#94a19f', MOSSA = ['#3f8f72', '#5bb08a', '#2f7560'], LOV = ['#2c7a55', '#3b9466', '#63b886'];
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Som `farga`, men färgen får också veta åt vilket håll ytan är vänd. */
export function fargaMed(g: G, farg: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => string | THREE.Color): G {
  const u = g.index ? g.toNonIndexed() : g;
  u.deleteAttribute('uv');
  const p = u.attributes.position, n = u.attributes.normal, c = new THREE.Color(), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(farg(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))).toArray(a, i * 3);
  return u.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

const c1 = new THREE.Color(), c2 = new THREE.Color();
/** Barken på en bok i månljus: slät och grå, med mörka ränder på tvären, mossa där det är fuktigt och ett turkost sken från svamparna vid foten. */
export function bark(x: number, y: number, z: number, ny: number, n: number, ton: string, mossa: number, sken = 0) {
  const f = brus(x * 1.7 + n, y * 0.7, z * 1.7), rand = brus(x * 1.1 + n, y * 3.4, z * 1.1);
  c1.set(ton).multiplyScalar(rand > 0.66 ? 0.74 : f > 0.62 ? 1.1 : f < 0.36 ? 0.86 : 1);
  if (mossa && brus(x * 2.3 + 5, y * 1.6, z * 2.3 + n) + ny * 0.34 > 1 - mossa) c1.set(f > 0.52 ? MOSSA[1] : MOSSA[0]);
  return sken ? c1.lerp(c2.set('#7ff5e6'), klam(sken)) : c1;
}

/** Ett rör längs en mjuk kurva, tjockast där det börjar. Rötter, grenar och lianer. */
export function rotform(p: P3[], r: (t: number) => number, { n = 14, sidor = 8, ton = ROT, mossa = 0.35, fro = 1, platt = 1, sken = 0 }: { n?: number; sidor?: number; ton?: string; mossa?: number; fro?: number; platt?: number; sken?: number | ((x: number, y: number, z: number) => number) } = {}): G {
  const kurva = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal'), a = new THREE.Vector3(0.03, 1, 0.02), b = new THREE.Vector3(), q = new THREE.Vector3();
  const rader = Array.from({ length: n + 1 }, (_, i): P3[] => {
    const t = i / n, m = kurva.getPointAt(t), fram = kurva.getTangentAt(t), rr = r(t);
    a.addScaledVector(fram, -a.dot(fram)).normalize();
    b.crossVectors(fram, a);
    return Array.from({ length: sidor }, (_, j): P3 => {
      const v = (-j / sidor) * 2 * P, knol = 1 + (brus(t * 9 + fro, j * 1.3, fro * 2) - 0.5) * 0.34;
      return q.copy(m).addScaledVector(a, Math.cos(v) * rr * knol * platt).addScaledVector(b, Math.sin(v) * rr * knol).toArray() as P3;
    });
  });
  // Spetsen sluts till en punkt i båda ändar.
  const slut = (rad: P3[]): P3[] => { const m = rad.reduce((s, v) => [s[0] + v[0] / sidor, s[1] + v[1] / sidor, s[2] + v[2] / sidor] as P3, [0, 0, 0] as P3); return rad.map(() => m); };
  return fargaMed(hud([slut(rader[0]), ...rader, slut(rader[n])], true, false), (x, y, z, _nx, ny) => bark(x, y, z, ny, fro, ton, mossa, typeof sken === 'number' ? sken : sken(x, y, z)));
}

/** En hög slät bokstam med rötter som greppar om marken. `ljus` är hur mycket svamparna vid foten lyser upp den, och `fin` hur noga den är formad. `rot` gör rötterna kortare och lägre, där någon går. */
export function nattstam(h: number, r: number, n: number, { fin = 1, ljus = 0, rotter = 6, ton = BARK, luta = 1, rot = 1 } = {}): G[] {
  const V = Math.round(18 * fin), L = Math.round(11 * fin), lx = (slump(n, 1) - 0.5) * 0.11 * h * luta, lz = (slump(n, 2) - 0.5) * 0.06 * h * luta, sken = (_x: number, y: number) => ljus * Math.exp(-Math.max(0, y) * 0.62) * 0.75;
  const asar = 4 + Math.floor(slump(n, 3) * 3), yta = fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return Array.from({ length: L }, (_, k): P3 => {
    const t = (k / (L - 1)) ** 1.55, y = t * h, fot = 1 + 0.85 * Math.exp(-y * 1.25) * (0.7 + 0.5 * Math.cos(a * asar + n)), rr = r * (1 - 0.36 * t) * fot * (1 + 0.045 * Math.sin(a * 3 + t * 6 + n));
    return [lx * t * t + 0.16 * r * Math.sin(t * 5 + n) + Math.sin(a) * rr, y - 0.12, lz * t * t + Math.cos(a) * rr];
  }); })), (x, y, z, _nx, ny) => bark(x, y, z, ny, n, ton, klam(0.62 - y * 0.24, 0.1), sken(x, y)));
  const ben = Array.from({ length: rotter }, (_, k) => {
    const a = (k / rotter) * 2 * P + slump(n, k) * 0.8, l = (r * (1.7 + slump(n, k + 4) * 1.9) + 0.4) * rot, v = (slump(n, k + 8) - 0.5) * 1.3;
    return rotform([0.25, 0.8, 1.5, 2.2, 2.8].map((u, i): P3 => { const d = r * 0.4 + (u / 2.8) * l, w = a + v * (i / 4) ** 2; return [Math.sin(w) * d, [0.75, 0.42 * rot, 0.2 * rot, 0.08, -0.2][i] * Math.min(1, r), Math.cos(w) * d]; }), (t) => r * (0.24 - 0.17 * t), { n: fin < 1 ? 4 : Math.round(7 * fin), sidor: fin < 1 ? 5 : 7, fro: n + k, mossa: 0.5, sken });
  });
  return [yta, ...ben];
}

/** Fortsättningen på en `nattstam`, upp ur bilden. Den syns bara när kameran lyfter för att hundarna är långt isär, och ligger för sig så att den inte skuggar gläntan. */
export function stamtopp(h: number, r: number, n: number, { fin = 1, luta = 1 } = {}): G {
  const V = Math.max(7, Math.round(11 * fin)), lx = (slump(n, 1) - 0.5) * 0.11 * h * luta, lz = (slump(n, 2) - 0.5) * 0.06 * h * luta;
  return fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P; return [0.94, 1.3, 1.8].map((t): P3 => {
    const rr = r * (t < 1 ? 0.65 : 0.72 - 0.08 * t);
    return [lx * t * t + 0.16 * r * Math.sin(Math.min(t, 1) * 5 + n) + Math.sin(a) * rr, t * h - 0.12, lz * t * t + Math.cos(a) * rr];
  }); })), (x, y, z, _nx, ny) => bark(x, y, z, ny, n, BARK, 0.1, 0));
}

/** En gles krona högt ovanför bilden. Bladen är vända nedåt. De syns bara på långt håll, men månljuset faller i fläckar genom dem. */
export function krona(R: number, n: number, y: number, antal = 30): G {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color();
  for (let i = 0; i < antal; i++) {
    const a = i * 2.4 + n, d = R * Math.sqrt((i + 0.4) / antal), s = 0.5 + slump(n, i) * 0.62, h = y + (slump(n, i + 40) - 0.5) * 2.4, v = slump(n, i + 80) * 2 * P, mx = Math.sin(a) * d, mz = Math.cos(a) * d;
    const kant = Array.from({ length: 6 }, (_, k): P3 => { const w = v + (k / 6) * 2 * P, r = s * (0.7 + 0.5 * slump(n + i, k)); return [mx + Math.sin(w) * r * 1.25, h + Math.sin(w * 2) * 0.1, mz + Math.cos(w) * r * 0.8]; });
    c.set(LOV[i % 3]);
    for (let k = 1; k < 5; k++) for (const q of [kant[0], kant[k + 1], kant[k]]) pos.push(...q), nor.push(0, -1, 0), col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  return g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}

/** Ögonen i barken, där grenar har suttit. De sitter mot kameran. */
export const barkoga = (x: number, y: number, z: number, s: number) => [pa(boll(s, '#75848a', 10), x, y, z, [0, 0, 0], [1.25, 0.8, 0.22]), pa(boll(s * 0.55, '#4d5a66', 8), x, y, z + s * 0.12, [0, 0, 0], [1.2, 0.8, 0.22])];

/** En ormbunke: blad som bågnar ut från mitten, med flikar som smalnar av. */
export function ormbunke(h: number, n: number, blad = 7, farg = ['#2f8268', '#46a583', '#7fd6ae']): G {
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), [mork, mitt, ljus] = farg.map((f) => new THREE.Color(f));
  const tri = (a: P3, b: P3, d: P3, f: THREE.Color) => { for (const q of [a, b, d]) pos.push(...q), col.push(f.r, f.g, f.b); };
  for (let k = 0; k < blad; k++) {
    const v = (k / blad) * 2 * P + slump(n, k) * 0.8, l = h * (0.85 + slump(n, k + 9) * 0.45), upp = 0.75 + slump(n, k + 3) * 0.5, S = 8, sx = Math.sin(v), sz = Math.cos(v);
    const vid = (t: number): P3 => [sx * l * t * (0.55 + 0.4 * t), l * (upp * t * 1.25 - t * t * (0.85 + upp * 0.35)) + 0.02, sz * l * t * (0.55 + 0.4 * t)];
    for (let i = 0; i < S; i++) {
      const t0 = i / S, t1 = (i + 1) / S, a = vid(t0), b = vid(t1), bredd = l * 0.21 * Math.sin(Math.min(1, t0 * 1.5 + 0.22) * P * 0.5) * (1 - t0) ** 0.75, tm = t0 + 0.75 / S, m = vid(Math.min(1, tm + 0.04));
      c.copy(mork).lerp(mitt, klam(t0 * 2.2)).lerp(ljus, klam(t0 * 1.3 - 0.35));
      for (const s of [-1, 1]) {
        const ut: P3 = [m[0] + s * sz * bredd, m[1] - bredd * 0.18, m[2] - s * sx * bredd];
        s > 0 ? tri(a, b, ut, c) : tri(b, a, ut, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // Alla blad tar ljuset uppifrån, annars blir undersidan svart.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => [0.12, 0.98, 0.15][i % 3]), 3));
  return vajande(g, h, 0.05);
}
/** Ett stort ormbunksblad med tjocka flikar, så att det kan ha en kontur. Det växer uppåt från origo och bågnar mot +z. `enkel` har spetsiga flikar och färre trianglar, för dem som är många. */
export function braken(l: number, n: number, { par = 12, boj = 1.5, start = 0.15, bred = 0.4, flik = 0.062, enkel = false, farg = ['#2a765f', '#3f9c7c', '#79cfa5'] } = {}): G {
  const pos: number[] = [], col: number[] = [], c = new THREE.Color(), [mork, mitt, ljus] = farg.map((f) => new THREE.Color(f)), N = 24, bana: P3[] = [[0, 0, 0]], riktning: number[] = [];
  for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, v = start + boj * t ** 1.7, [, y, z] = bana[i]; bana.push([Math.sin(t * 3 + n) * 0.03 * l, y + (Math.cos(v) * l) / N, z + (Math.sin(v) * l) / N]); riktning.push(v); }
  const vid = (t: number) => { const f = klam(t) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = bana[i], b = bana[i + 1]; return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as P3, v: riktning[i] }; };
  const tri = (a: P3, b: P3, d: P3, f: THREE.Color) => { for (const q of [a, b, d]) pos.push(...q), col.push(f.r, f.g, f.b); };
  for (let i = 0; i < par; i++) for (const s of [-1, 1]) {
    const t = 0.16 + (i / par) * 0.82, { p, v } = vid(t), ut = l * bred * Math.sin(Math.min(1, (t - 0.08) * 4.2) * P * 0.5) * (1.02 - t) ** 0.72 * (0.92 + 0.16 * slump(n + i, s + 2)), br = Math.min(l * flik, ut * 0.34), fram = 0.32, hang = 0.24;
    // Fliken ligger i bladets plan, svept framåt och lite hängande.
    const punkt = (u: number, b: number, h: number): P3 => { const f = u * fram + b, y = h - u * u * hang / ut; return [p[0] + s * u, p[1] + Math.cos(v) * f + Math.sin(v) * y, p[2] + Math.sin(v) * f - Math.cos(v) * y]; };
    const tjock = br * 0.3, [a, k, spets] = [0, ut * 0.45, ut], rygg = [punkt(a, 0, tjock), punkt(k, 0, tjock), punkt(spets, 0, 0)], under = [punkt(a, 0, -tjock), punkt(k, 0, -tjock)], fr = [punkt(a, br * 0.5, 0), punkt(k, br, 0)], bak = [punkt(a, -br * 0.5, 0), punkt(k, -br, 0)];
    c.copy(mork).lerp(mitt, klam(t * 2)).lerp(ljus, klam(t * 1.5 - 0.5));
    const morkare = c.clone().multiplyScalar(0.76), yta = (q: P3[], kant: P3[], vand: boolean, f: THREE.Color) => { const tt = (x: P3, y: P3, z: P3) => (vand ? tri(x, z, y, f) : tri(x, y, z, f)); if (enkel) return tt(q[0], rygg[2], kant[1]); tt(q[0], q[1], kant[0]), tt(kant[0], q[1], kant[1]), tt(q[1], rygg[2], kant[1]); };
    yta(rygg, fr, s > 0, c), yta(rygg, bak, s < 0, morkare), yta(under, fr, s < 0, morkare), yta(under, bak, s > 0, morkare);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // Många små har ett platt skaft, som syns från båda håll.
  if (enkel) { for (let i = 0; i < 4; i++) { const a = vid(i / 4).p, b = vid((i + 1) / 4).p, w = l * (0.028 - 0.005 * i), q: P3[] = [[a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]]]; tri(q[0], q[1], q[2], mitt), tri(q[2], q[1], q[3], mitt), tri(q[1], q[0], q[2], mitt), tri(q[1], q[2], q[3], mitt); } const h = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.computeVertexNormals(); return h; }
  const skaft = rotform([0, 0.25, 0.5, 0.75, 1].map((t) => vid(t).p), (t) => l * (0.022 - 0.016 * t), { n: 8, sidor: 5, ton: farg[1], mossa: 0, fro: n });
  const ut = new THREE.BufferGeometry();
  for (const namn of ['position', 'normal', 'color']) { const a = g.attributes[namn].array, b = skaft.attributes[namn].array, m = new Float32Array(a.length + b.length); m.set(a), m.set(b, a.length); ut.setAttribute(namn, new THREE.BufferAttribute(m, 3)); }
  return ut;
}
/** Platta trianglar syns bara från ett håll. Här får de en baksida också. */
export function tvasidig(g: G): G {
  const ut = new THREE.BufferGeometry();
  for (const namn in g.attributes) {
    const a = g.attributes[namn], s = a.itemSize, n = a.count, b = new Float32Array(n * s * 2);
    b.set(a.array as Float32Array);
    for (let i = 0; i < n; i += 3) for (const [k, fran] of [0, 2, 1].entries()) for (let q = 0; q < s; q++) b[(n + i + k) * s + q] = (a.array as Float32Array)[(i + fran) * s + q];
    ut.setAttribute(namn, new THREE.BufferAttribute(b, s));
  }
  return ut;
}
/** Ett boklöv, spetsigt i båda ändar och lite kupat. Ligger platt med ansiktet uppåt. */
export function boklov(l: number, f: string, kupa = 0.12): G {
  const n = 5, pos: number[] = [], topp = (t: number, s: number): P3 => [s * Math.sin(t * P) ** 0.8 * l * 0.3, Math.abs(s) * kupa * l * Math.sin(t * P) + 0.05 * l * Math.sin(t * 6), (t - 0.5) * l];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = topp(i / n, 0), b = topp((i + 1) / n, 0), d = topp(i / n, s), e = topp((i + 1) / n, s); pos.push(...(s > 0 ? [a, b, d, d, b, e] : [a, d, b, b, d, e]).flat()); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return farga(g, f);
}
/** Ett löv med tjocklek, så att det kan ha en kontur och synas från alla håll. */
export function tjocktlov(l: number, f: string, kupa = 0.16, bred = 0.32, n = 6): G {
  const pos: number[] = [], c = new THREE.Color(f), ljus = c.clone().multiplyScalar(1.22), col: number[] = [], topp = (t: number, s: number, y: number): P3 => [s * Math.sin(t * P) ** 0.75 * l * bred, Math.abs(s) * kupa * l * Math.sin(t * P) + 0.06 * l * Math.sin(t * 5) + y * l * 0.05 * (1 - Math.abs(s)) * Math.sin(t * P), (t - 0.5) * l];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const y of [-1, 1]) {
    const a = topp(i / n, 0, y), b = topp((i + 1) / n, 0, y), d = topp(i / n, s, y), e = topp((i + 1) / n, s, y);
    pos.push(...(s * y > 0 ? [a, b, d, d, b, e] : [a, d, b, b, d, e]).flat());
    for (let k = 0; k < 6; k++) col.push(...(s > 0 ? ljus : c).toArray());
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** En lövruska: en gren med stora löv som hänger ner i bilden. Grenen är grov där den börjar, för är den tunn ser löven ut att sväva bredvid stammen. */
export function lovruska(l: number, n: number): G {
  const del: G[] = [rotform([[0, 0, 0], [l * 0.35, -l * 0.02, 0], [l * 0.7, -l * 0.12, 0.05], [l, -l * 0.3, 0]], (t) => 0.14 * (1 - t * 0.86), { n: 7, sidor: 5, mossa: 0, ton: '#75848a', fro: n })];
  for (let k = 0; k < 13; k++) {
    const t = 0.18 + (k / 13) * 0.85, x = l * t, y = -l * (0.02 + 0.28 * t * t), s = k % 2 ? 1 : -1;
    del.push(pa(tvasidig(boklov(l * (0.3 + slump(n, k) * 0.12), LOV[(k + n) % 3], 0.1)), x + 0.05, y - l * 0.06, s * l * 0.13, [0.5 + slump(n, k + 5) * 0.5, s * (0.5 + slump(n, k + 3) * 0.6), s * 0.5]));
  }
  return vajande2(del, l);
}
/** Slår ihop delar som hänger i ena änden: ju längre ut, desto mer gungar de i vinden. */
function vajande2(del: G[], l: number): G {
  const antal = del.reduce((s, g) => s + g.attributes.position.count, 0), ut = new THREE.BufferGeometry();
  for (const [namn, s] of [['position', 3], ['normal', 3], ['color', 3]] as const) {
    const a = new Float32Array(antal * s);
    let i = 0;
    for (const g of del) a.set(g.attributes[namn].array as Float32Array, i), (i += g.attributes[namn].array.length);
    ut.setAttribute(namn, new THREE.BufferAttribute(a, s));
  }
  const p = ut.attributes.position;
  return ut.setAttribute('vaj', new THREE.BufferAttribute(Float32Array.from({ length: antal }, (_, i) => klam(p.getX(i) / l, 0, 1.2) ** 1.5 * 0.09 * l), 1));
}
