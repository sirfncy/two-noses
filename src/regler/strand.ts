import type { Block } from './bana';

/**
 * Formen på en ö uppifrån: runda hörn, vikar och uddar. Den står på blocket (`strand` i `bana.ts`), och kropparna i `varld.ts`, bilden,
 * datorns hund och testerna läser alla samma kant härifrån. Då går ingen på luft, och ingen faller genom något som ser ut som mark.
 */
type Sida = 'fram' | 'bak' | 'v' | 'h';
/** En vik (minus) eller en udde (plus): på vilken sida, var mitten är (x för fram och bak, z för sidorna), halva bredden och så långt den når. */
export type Bukt = [sida: Sida, mitt: number, halv: number, ut: number];
export interface Strand {
  /** Så långt in de runda hörnen når, i sidled och på djupet: bortre vänstra, bortre högra, främre högra och främre vänstra. En siffra räcker om det är lika åt båda håll. */
  horn: readonly [Horn, Horn, Horn, Horn];
  bukter?: readonly Bukt[];
}
type Horn = number | readonly [x: number, z: number];
/** En punkt på kanten. (nx, nz) pekar rakt ut och s är hur långt man har gått, medsols sett uppifrån från det främre högra hörnet. */
export interface Kantpunkt { x: number; z: number; nx: number; nz: number; s: number }

const TAT = 0.2;
/** En buktig sidas form: mjuk i båda ändar. */
const mjuk = (u: number) => (Math.abs(u) < 1 ? Math.cos((u * Math.PI) / 2) ** 2 : 0);
const minne = new WeakMap<Block, Kantpunkt[]>(), ramar = new WeakMap<Block, [number, number, number, number]>();
/** Ytterkanterna: vänster, höger, längst bort och närmast. */
export function ramen(b: Block) {
  let r = ramar.get(b);
  if (!r) ramar.set(b, (r = omkrets(b).reduce<[number, number, number, number]>((m, p) => [Math.min(m[0], p.x), Math.max(m[1], p.x), Math.min(m[2], p.z), Math.max(m[3], p.z)], [b.x, b.x, b.z, b.z])));
  return r;
}

/** Hela kanten, tätt. Den sista punkten ligger strax före den första. */
export function omkrets(b: Block): Kantpunkt[] {
  const fanns = minne.get(b);
  if (fanns) return fanns;
  const { horn, bukter = [] } = b.strand ?? { horn: [0, 0, 0, 0] }, hx = b.b / 2, hz = b.d / 2;
  const [bv, bh, fh, fv] = horn.map((h): [number, number] => { const [x, z] = typeof h === 'number' ? [h, h] : h; return [Math.min(x, hx), Math.min(z, hz)]; });
  const ut: [number, number][] = [];
  /** En punkt på den runda rektangeln, flyttad av vikarna och uddarna på de sidor den vetter mot. */
  const punkt = (x: number, z: number, nx: number, nz: number) => {
    let dx = 0, dz = 0;
    for (const [sida, mitt, halv, langd] of bukter) {
      const pa = sida === 'fram' ? nz : sida === 'bak' ? -nz : sida === 'h' ? nx : -nx;
      if (pa <= 0) continue;
      const k = langd * pa * mjuk(((sida === 'fram' || sida === 'bak' ? b.x + x : b.z + z) - mitt) / halv);
      if (sida === 'fram') dz += k; else if (sida === 'bak') dz -= k; else if (sida === 'h') dx += k; else dx -= k;
    }
    ut.push([b.x + x + dx, b.z + z + dz]);
  };
  const rak = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / TAT)); for (let i = 0; i < n; i++) punkt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, nx, nz); };
  const rund = (cx: number, cz: number, [rx, rz]: [number, number], a0: number) => {
    const n = Math.max(1, Math.ceil(((rx + rz) * 0.8) / TAT));
    if (rx > 0 && rz > 0) for (let i = 0; i < n; i++) { const a = a0 - ((i / n) * Math.PI) / 2, [s, c] = [Math.sin(a), Math.cos(a)], l = Math.hypot(s / rx, c / rz); punkt(cx + s * rx, cz + c * rz, s / rx / l, c / rz / l); }
  };
  rak(hx - fh[0], hz, -hx + fv[0], hz, 0, 1);
  rund(-hx + fv[0], hz - fv[1], fv, 0);
  rak(-hx, hz - fv[1], -hx, -hz + bv[1], -1, 0);
  rund(-hx + bv[0], -hz + bv[1], bv, -Math.PI / 2);
  rak(-hx + bv[0], -hz, hx - bh[0], -hz, 0, -1);
  rund(hx - bh[0], -hz + bh[1], bh, -Math.PI);
  rak(hx, -hz + bh[1], hx, hz - fh[1], 1, 0);
  rund(hx - fh[0], hz - fh[1], fh, -Math.PI * 1.5);
  const klar = matt(ut);
  minne.set(b, klar);
  return klar;
}
/** Räknar ut vartåt kanten vetter och hur långt man har gått. */
function matt(p: [number, number][]): Kantpunkt[] {
  let s = 0;
  return p.map(([x, z], i) => {
    const [ax, az] = p[(i + p.length - 1) % p.length], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az) || 1;
    if (i) s += Math.hypot(x - ax, z - az);
    return { x, z, nx: (bz - az) / l, nz: -(bx - ax) / l, s };
  });
}
/** Så lång är kanten runt om. */
export function langden(b: Block) {
  const p = omkrets(b), a = p.at(-1)!;
  return a.s + Math.hypot(a.x - p[0].x, a.z - p[0].z);
}
/** Punkterna på kanten vid platserna `s`, som måste komma i ordning. */
export function langsKanten(b: Block, platser: readonly number[]): Kantpunkt[] {
  const p = omkrets(b), hela = langden(b);
  let i = 0;
  return platser.map((s) => {
    while (i < p.length - 1 && p[i + 1].s <= s) i++;
    const a = p[i], c = p[(i + 1) % p.length], f = Math.max(0, Math.min(1, (s - a.s) / ((i === p.length - 1 ? hela : c.s) - a.s || 1))), nx = a.nx + (c.nx - a.nx) * f, nz = a.nz + (c.nz - a.nz) * f, l = Math.hypot(nx, nz) || 1;
    return { x: a.x + (c.x - a.x) * f, z: a.z + (c.z - a.z) * f, nx: nx / l, nz: nz / l, s };
  });
}
/** Kanten med ungefär så många meter mellan punkterna. */
export function jamntKanten(b: Block, steg: number) {
  const hela = langden(b), n = Math.max(8, Math.round(hela / steg));
  return langsKanten(b, Array.from({ length: n }, (_, i) => (hela * i) / n));
}

/** Så långt in på ön är platsen, i meter. Utanför är det minus. */
export function inne(b: Block, x: number, z: number) {
  if (!b.strand) return Math.min(b.b / 2 - Math.abs(x - b.x), b.d / 2 - Math.abs(z - b.z));
  const p = omkrets(b), [x0, x1, z0, z1] = ramen(b), utanfor = Math.max(x0 - x, x - x1, z0 - z, z - z1);
  if (utanfor > 2) return -utanfor;
  let inuti = false, minst = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], c = p[j], dx = c.x - a.x, dz = c.z - a.z, f = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    if (a.z > z !== c.z > z && x < ((c.x - a.x) * (z - a.z)) / (c.z - a.z) + a.x) inuti = !inuti;
    minst = Math.min(minst, (a.x + dx * f - x) ** 2 + (a.z + dz * f - z) ** 2);
  }
  return Math.sqrt(minst) * (inuti ? 1 : -1);
}

type Rektangel = [x0: number, x1: number, z0: number, z1: number];
/** Ön delad i kroppar utan inåtgående hörn: en stor rektangel i mitten och runt den en krans av bitar ut till kanten. Varje bit är sina hörn uppifrån. */
export function bitarna(b: Block): { mitt: Rektangel; krans: [x: number, z: number][][] } {
  const tat = omkrets(b), glest = gles(tat, 0.02), [vx, hx] = ramen(b);
  const kransen = (mitt: Rektangel) => {
    const hitat = (p: { x: number; z: number }): [number, number] => [Math.max(mitt[0], Math.min(mitt[1], p.x)), Math.max(mitt[2], Math.min(mitt[3], p.z))];
    return glest.flatMap((p, i) => {
      const q = glest[(i + 1) % glest.length], a = hitat(p), c = hitat(q), horn: [number, number][] = [[p.x, p.z], [q.x, q.z], c, a], hela = yta(horn);
      return hela > 0.004 ? [Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.01 ? horn.slice(0, 3) : horn] : [];
    });
  };
  const val: [yta: number, mitt: Rektangel][] = [];
  for (let x0 = vx; x0 < b.x; x0 += 0.5) for (let x1 = hx; x1 > b.x; x1 -= 0.5) {
    let z0 = -Infinity, z1 = Infinity;
    for (const p of tat) if (p.x > x0 - 0.21 && p.x < x1 + 0.21) p.z < b.z ? (z0 = Math.max(z0, p.z)) : (z1 = Math.min(z1, p.z));
    if (z1 > z0) val.push([(x1 - x0) * (z1 - z0), [x0, x1, z0, z1]]);
  }
  // Den största rektangeln vars krans går ihop. På en grund ö kan en vik bredvid den annars gå in förbi hörnet, och då ligger bitarna om varandra.
  const hela = yta(tat.map((p) => [p.x, p.z] as const));
  let bast: { mitt: Rektangel; krans: [number, number][][] } | null = null;
  for (const [stor, mitt] of val.sort((p, q) => q[0] - p[0])) {
    const krans = kransen(mitt);
    bast ??= { mitt, krans };
    if (Math.abs(stor + krans.reduce((n, h) => n + yta(h), 0) - hela) < hela * 0.005) return { mitt, krans };
  }
  const mitt: Rektangel = [b.x, b.x, b.z, b.z];
  return bast ?? { mitt, krans: kransen(mitt) };
}
/** Ytan innanför hörnen. */
export const yta = (h: readonly (readonly [number, number])[]) => Math.abs(h.reduce((a, [x, z], i) => { const [u, w] = h[(i + 1) % h.length]; return a + (x * w - u * z) / 2; }, 0));
/** Tar bort punkterna som knappt gör någon skillnad. */
function gles(p: Kantpunkt[], fel: number): Kantpunkt[] {
  const kvar = new Set<number>([0]);
  const dela = (a: number, b: number) => {
    let langst = fel, vid = -1;
    const [p0, p1] = [p[a], p[b % p.length]], dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i].x - p0.x) * dz - (p[i].z - p0.z) * dx) / l; if (d > langst) (langst = d), (vid = i); }
    if (vid >= 0) kvar.add(vid), dela(a, vid), dela(vid, b);
  };
  // I fyra delar, så att ingen bit börjar och slutar på samma ställe.
  const n = p.length, fjardedelar = [0, 1, 2, 3, 4].map((k) => Math.round((k * n) / 4));
  for (let k = 0; k < 4; k++) kvar.add(fjardedelar[k]), dela(fjardedelar[k], fjardedelar[k + 1]);
  return [...kvar].sort((a, b) => a - b).map((i) => p[i]);
}
/** Platsen, eller den närmaste som ligger minst `marg` meter in från kanten. */
export function inat(b: Block, x: number, z: number, marg: number): [x: number, z: number] {
  if (!b.strand) { const f = (q: number, mitt: number, halv: number) => Math.max(mitt - halv, Math.min(mitt + halv, q)); return [f(x, b.x, Math.max(0, b.b / 2 - marg)), f(z, b.z, Math.max(0, b.d / 2 - marg))]; }
  const [x0, z0] = [x, z];
  for (let varv = 0; varv < 6; varv++) {
    if (inne(b, x, z) >= marg - 0.02) break;
    const p = omkrets(b).reduce((a, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(a.x - x, a.z - z) ? q : a));
    (x = p.x - p.nx * marg), (z = p.z - p.nz * marg);
  }
  // I en spets, som där en udde möter banans sida, pekar kanten åt två håll på en gång. Då letar den runt om i stället.
  if (inne(b, x, z) < marg * 0.65) for (let r = 0.3; r < 4; r += 0.3) for (let k = 0; k < 16; k++) {
    const [u, w] = [x0 + Math.sin((k * Math.PI) / 8) * r, z0 + Math.cos((k * Math.PI) / 8) * r];
    if (inne(b, u, w) >= marg * 0.7) return [u, w];
  }
  return [x, z];
}
/** Den främre kanten vid x, för det som sitter på framsidan av en våning. */
export const framkanten = (b: Block, x: number) => omkrets(b).filter((p) => p.nz > 0.1).reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a));
/** Ett stycke mark med egen form. */
export const formad = (b: Block, horn: Strand['horn'], ...bukter: Bukt[]): Block => ({ ...b, strand: { horn, bukter } });
const linjer = new WeakMap<Block, Partial<Record<'fram' | 'bak', Float32Array>>>();
/** Den främre eller bortre kanten vid x, på ett stycke som går tvärs över banan och bara har vikar och uddar. */
export function kantlinje(b: Block, sida: 'fram' | 'bak', x: number): number {
  const fanns = linjer.get(b) ?? {}, n = Math.round(b.b * 10);
  linjer.set(b, fanns);
  let l = fanns[sida];
  if (!l) {
    const s = sida === 'fram' ? 1 : -1, p = omkrets(b).filter((q) => q.nz * s > 0.05).sort((a, c) => a.x - c.x);
    let i = 0;
    l = fanns[sida] = Float32Array.from({ length: n + 1 }, (_, k) => {
      const hit = b.x - b.b / 2 + k / 10;
      while (i < p.length - 2 && p[i + 1].x <= hit) i++;
      const a = p[i], c = p[i + 1], f = Math.max(0, Math.min(1, (hit - a.x) / (c.x - a.x || 1)));
      return a.z + (c.z - a.z) * f;
    });
  }
  const t = Math.max(0, Math.min(n - 0.001, (x - b.x + b.b / 2) * 10)), i = Math.floor(t);
  return l[i] + (l[i + 1] - l[i]) * (t - i);
}
