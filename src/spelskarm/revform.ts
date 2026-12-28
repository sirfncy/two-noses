import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { framkant, iRavinen, kanjonkant, mjuk, RUNDNING, sidhojd, sidkant, type Sidor, type Vall } from '../varldar/revvallar';
import type { Block } from '../regler/bana';
import { jamntKanten } from '../regler/strand';
import { bottenhojd } from './havsbotten';
import { slump } from './former';

/**
 * Reven i bild: murarna med sina banker, klipporna längs sidorna och de fristående stenarna. Allt är samma sak: en brant vägg i skikt som buktar ut och möts i skåror,
 * och ovanpå en matta av alger som hänger över kanten i flikar, som gräset på klipporna i trädgården. Måtten kommer från `revvallar.ts`, samma som kropparna.
 * Väggen går aldrig utanför kroppen, så ingen hund kan stå i den.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
/** En punkt på kanten: läget, riktningen rakt ut från reven och höjden på ovansidan. */
interface Kant { x: number; z: number; ut: [number, number]; topp: number }
/** Vad en yta är, för måleriet i `havsfarg.ts`. */
const BERGET = 1, MATTAN = 2, SANDEN = 3;
const P = Math.PI, { sin, cos } = Math;

// ---------- Färgerna: ljust i lagunen, djupare och blåare längre bort ----------
const BERG = [['#8d7fc4', '#7d8fd0', '#a184c2'], ['#7a7cc0', '#6f8cc6', '#9079b8'], ['#6670b4', '#5c7fb8', '#7a6bb0'], ['#51609f', '#4a6ea6', '#665b9c']].map((q) => q.map((f) => new THREE.Color(f)));
const ALGER = [['#66c79a', '#a5dc7f'], ['#4fbfa4', '#93d68c'], ['#45a9a2', '#7cc79a'], ['#3b8f96', '#62ae94']].map((q) => q.map((f) => new THREE.Color(f)));
/** Var i kapitlet det är: 0 i lagunen, 1 vid korallporten, 2 på manetfältet och 3 nere i djupet. */
const trakt = (z: number) => Math.max(0, Math.min(2.999, z > -82 ? mjuk((-60 - z) / 40) : z > -164 ? 1 + mjuk((-150 - z) / 40) : 2 + mjuk((-262 - z) / 26)));
const c = new THREE.Color(), d = new THREE.Color();
function bergfarg(x: number, y: number, z: number) {
  const t = trakt(z), i = Math.floor(t), v = brus(x * 0.16 + 3, y * 0.22, z * 0.16), k = v < 0.42 ? 0 : v < 0.6 ? 1 : 2;
  return c.copy(BERG[i][k]).lerp(d.copy(BERG[Math.min(3, i + 1)][k]), t - i);
}
function algfarg(x: number, z: number, ljus: number) {
  const t = trakt(z), i = Math.floor(t), j = Math.min(3, i + 1), v = Math.max(0, Math.min(1, ljus + (brus(x * 0.33, 6, z * 0.33) - 0.5) * 1.1));
  return c.copy(ALGER[i][0]).lerp(ALGER[i][1], v).lerp(d.copy(ALGER[j][0]).lerp(ALGER[j][1], v), t - i);
}

// ---------- Formen ----------
/** Hur knölig väggen är: mest där man ser den framifrån. Där blicken går längs väggen, i kanjonerna, skulle knölarna bli lösa svarta streck. */
const knolig = (k: Kant, djup: number) => djup * (1 - 0.68 * Math.abs(k.ut[0]) ** 1.5);
/** Hur långt innanför kroppens kant väggen börjar: fickor och uddar. */
const ficka = (k: Kant, djup: number) => knolig(k, djup) * 0.62 * mjuk((brus(k.x * 0.42 + 4, 2, k.z * 0.42) - 0.3) * 1.9);
const LAG = 1.5, UPP = [0.02, 0.14, 0.42, 0.72, 0.92];
/** Tar bort trianglar utan yta och ger ytan mjuka riktningar, även där två delar möts. Mattan får ingen linje: den skulle bli svarta stumpar i algerna. */
function jamn(lage: number[], yta: number[], farger: number[], linje: number[]): G {
  const P0: number[] = [], Y: number[] = [], F: number[] = [], K: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(), summa = new Map<string, THREE.Vector3>(), nycklar: string[] = [];
  for (let i = 0; i < lage.length; i += 9) {
    a.set(lage[i + 3] - lage[i], lage[i + 4] - lage[i + 1], lage[i + 5] - lage[i + 2]);
    b.set(lage[i + 6] - lage[i], lage[i + 7] - lage[i + 1], lage[i + 8] - lage[i + 2]);
    e.crossVectors(a, b);
    if (e.lengthSq() < 1e-9) continue;
    for (let k = 0; k < 3; k++) {
      const j = i + k * 3, n = `${Math.round(lage[j] * 200)},${Math.round(lage[j + 1] * 200)},${Math.round(lage[j + 2] * 200)}`;
      P0.push(lage[j], lage[j + 1], lage[j + 2]);
      F.push(farger[j], farger[j + 1], farger[j + 2]);
      Y.push(yta[j / 3]);
      K.push(linje[j / 3]);
      nycklar.push(n);
      const s = summa.get(n);
      if (s) s.add(e);
      else summa.set(n, e.clone());
    }
  }
  const N = new Float32Array(P0.length), kontur = new Float32Array(P0.length);
  nycklar.forEach((n, i) => { a.copy(summa.get(n)!).normalize().toArray(N, i * 3); a.multiplyScalar(K[i]).toArray(kontur, i * 3); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('kontur', new THREE.BufferAttribute(kontur, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(F, 3));
  g.setAttribute('yta', new THREE.Float32BufferAttribute(Y, 1));
  return g;
}
/** Samlar rutor av punkter. `ute` är hur riktningen ska vara: utåt för en vägg och uppåt för en matta. */
class Hog {
  lage: number[] = [];
  yta: number[] = [];
  farg: number[] = [];
  linje: number[] = [];
  /** Ett nät av rader. Alla rader är lika långa. Med `varv` möter den sista raden den första. `linje` är hur tjock konturen är, rad för rad. */
  nat(rader: P3[][], farg: (p: P3) => THREE.Color, yta: (p: P3) => number, vand: boolean, varv = false, linje: number | ((rad: number) => number) = 1) {
    const F = rader.map((r) => r.map((p) => farg(p).toArray())), Y = rader.map((r) => r.map(yta)), R = rader.length;
    const hor = (i: number, k: number) => (this.lage.push(...rader[i][k]), this.farg.push(...F[i][k]), this.yta.push(Y[i][k]), this.linje.push(typeof linje === 'number' ? linje : linje(i)));
    for (let i = 0; i < (varv ? R : R - 1); i++) for (let k = 0; k < rader[0].length - 1; k++) {
      const j = (i + 1) % R, [p, q] = vand ? [j, i] : [i, j];
      hor(p, k), hor(q, k), hor(p, k + 1);
      hor(p, k + 1), hor(q, k), hor(q, k + 1);
    }
  }
  klar = () => jamn(this.lage, this.yta, this.farg, this.linje);
}
/** Där väggen är nästan slut tunnas linjen av. Annars trängs alla skikten på några centimeter, och linjen blir taggar. */
const tunnas = (topp: number) => mjuk((topp - 0.25) / 1.1);
/** Väggen under kanten, nerifrån och upp. `djup` är hur mycket den får gå in i fickor. `matta` är hur hög marken ovanpå är, där den inte är lika hög som kanten. */
function brant(ut: Hog, kant: Kant[], djup: number, varv = false, fot = -0.3, matta?: (x: number, z: number) => number) {
  const hogst = Math.max(...kant.map((k) => k.topp)), lager = Math.max(1, Math.ceil(hogst / LAG)), L = hogst / lager;
  const grans = (k: Kant, s: number) => (s === 0 ? 0 : s * L + 0.2 * sin(k.x * 0.6 + k.z * 0.5 + s * 2.1) + 0.09 * sin(k.x * 1.4 - k.z * 1.3 + s));
  const rader = kant.map((k): P3[] => {
    const f = ficka(k, djup), D = knolig(k, djup), rad: P3[] = [[k.x - k.ut[0] * f * 0.5, fot, k.z - k.ut[1] * f * 0.5]];
    let slut: P3 | null = null;
    for (let s = 0; s < lager; s++) for (const u of UPP) {
      const g0 = grans(k, s), g1 = s === lager - 1 ? k.topp + 0.1 : grans(k, s + 1), y = g0 + (g1 - g0) * u;
      // Varje skikt buktar ut och möter nästa i en skåra. Skikten ligger olika långt in.
      const bukt = Math.sqrt(Math.max(0, sin(P * Math.min(1, u * 0.96 + 0.02)))), knol = brus(k.x * 0.95 + s * 5, y * 1.2, k.z * 0.95), in_ = Math.min(1.1, f + D * (0.34 * (s || u > 0.1 ? 1 - bukt : 0) + 0.16 * slump(s, Math.floor(hogst * 7)) + 0.3 * mjuk((knol - 0.35) * 2)));
      const x = k.x - k.ut[0] * in_, z = k.z - k.ut[1] * in_, tak = Math.min(k.topp, matta?.(x, z) ?? k.topp) - 0.03;
      // Där väggen är lägre än de andra slutar den vid den första punkten under mattan. Annars blir resten av skikten ett lock där, och lockets linje sticker upp genom algerna.
      if (y >= tak) slut ??= [x, tak, z];
      rad.push(slut ?? [x, y, z]);
    }
    return rad;
  });
  const skara = (x: number, y: number, z: number) => { const s = Math.round(y / L); return s <= 0 || s >= lager ? 1 : Math.abs(y - grans({ x, z, ut: [0, 0], topp: 0 }, s)); };
  ut.nat(rader, ([x, y, z]) => bergfarg(x, y, z).multiplyScalar((0.58 + 0.42 * mjuk((y + 0.4) / 2.6)) * (0.62 + 0.38 * mjuk(skara(x, y, z) / 0.34))), () => BERGET, false, varv, (i) => tunnas(kant[i].topp));
}
/** Kanten av mattan som hänger ner över väggen i runda flikar. Den är tätare än väggen, men följer den, så att ingen glipa syns. Sista raden är där mattan börjar. */
function flikar(ut: Hog, kant: Kant[], djup: number, varv = false) {
  const flik = (x: number, z: number, topp: number) => Math.min(topp * 0.55, Math.max(0.14, 0.4 + 0.2 * sin(x * 1.7 + z * 1.5) + 0.19 * sin(x * 3.1 - z * 2.7 + 1) + 0.09 * sin(x * 5.3 + z * 4.7)));
  const rader: P3[][] = [], tjock: number[] = [], n = kant.length, DELAR = 3;
  for (let i = 0; i < (varv ? n : n - 1); i++) for (let d_ = 0; d_ < (varv || i < n - 2 ? DELAR : DELAR + 1); d_++) {
    const a = kant[i], b = kant[(i + 1) % n], v = d_ / DELAR, bl = (p: number, q: number) => p + (q - p) * v, fa = ficka(a, djup), fb = ficka(b, djup), ux = bl(a.ut[0], b.ut[0]), uz = bl(a.ut[1], b.ut[1]), topp = bl(a.topp, b.topp);
    const x = bl(a.x - a.ut[0] * fa, b.x - b.ut[0] * fb), z = bl(a.z - a.ut[1] * fa, b.z - b.ut[1] * fb), l = flik(x, z, topp), q = (in_: number, y: number): P3 => [x - ux * in_, y, z - uz * in_];
    tjock.push(tunnas(topp));
    rader.push([q(0.12, topp - l + 0.1), q(-0.03, topp - l), q(-0.065, topp - l * 0.55), q(-0.02, topp - 0.09), q(0.1, topp + 0.015)]);
  }
  ut.nat(rader, ([x, , z]) => algfarg(x, z, 0.34).multiplyScalar(0.93), () => MATTAN, false, varv, (i) => tjock[i]);
}
/** Knölar i mattan: låga tuvor, aldrig högre än att tassarna sjunker ner i dem. Där det är sand i stället för matta är det slätt, så att ringar och skuggor på marken syns. */
const tuva = (x: number, z: number, sand = 0) => 0.015 + 0.13 * (1 - sand) * mjuk((brus(x * 0.8, 9, z * 0.8) - 0.42) * 2.4);
/** Kantens riktning utåt, räknad ur grannarna. Linjen går med reven till vänster. */
function utat(linje: [x: number, z: number, topp: number][], varv = false): Kant[] {
  const n = linje.length;
  return linje.map(([x, z, topp], i) => {
    const a = linje[varv ? (i + n - 1) % n : Math.max(0, i - 1)], b = linje[varv ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x, z, topp, ut: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] };
  });
}
const steg = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Muren går ut i sluttningen på båda sidor. Där ingen kommer åt den är den grövre. */
const YTTER = 15, UTANFOR = [16.2, 17.8, 19.8, 22.2, 25, 28, 32];
/** Längst ut sjunker den ner i sanden. Annars slutar den med en rak, avklippt kant ovanför sluttningen. */
const sankt = (x: number) => 1 - 0.62 * mjuk((Math.abs(x) - 21) / 11);

/** En mur med sin bank. Med kanjon blir det två halvor. */
export function vallform(q: Vall): G {
  const ut = new Hog(), D = 1, bankrader = steg(q.kron, q.slut - 0.25, 13).slice(1);
  const hojd = (z: number) => (z > q.kron ? q.topp : Math.max(-0.12, (q.topp * (z - q.slut)) / (q.kron - q.slut)));
  // Mattan glesnar ner mot sanden, och vägen går över banken.
  const nere = (y: number) => mjuk(1.12 - y / 2.6), stig = (x: number, z: number) => (q.hal ? 0 : 1 - mjuk((Math.abs(x - sin(z * 0.13) * 1.5 - sin(z * 0.31) * 0.5) - 2.2) / 1.6));
  const yta = ([x, y, z]: P3) => MATTAN + (SANDEN - MATTAN) * Math.max(0.94 * nere(y), 0.62 * stig(x, z)), knol = (x: number, z: number, y: number) => tuva(x, z, Math.max(nere(y), stig(x, z)));
  const matta = (rader: P3[][], vand: boolean) => ut.nat(rader, ([x, , z]) => algfarg(x, z, 0.62), yta, vand, false, 0);
  if (q.hal === undefined) {
    const kant = utat([...[...UTANFOR].reverse().map((x) => -x), ...steg(-YTTER, YTTER, 70), ...UTANFOR].map((x) => [x, framkant(q, x), q.topp * sankt(x)]));
    brant(ut, kant, D), flikar(ut, kant, D);
    matta(kant.map((k) => {
      const f = ficka(k, D) + 0.1, z0 = k.z - k.ut[1] * f, x0 = k.x - k.ut[0] * f;
      return [[x0, k.topp + 0.015, z0], ...[0.22, 0.5, 0.78].map((v): P3 => { const z = z0 + (q.kron - z0) * v; return [x0 + (k.x - x0) * v, k.topp + knol(k.x, z, q.topp), z]; }), ...[q.kron, ...bankrader].map((z): P3 => [k.x, hojd(z) * sankt(k.x) + knol(k.x, z, hojd(z)), z])] as P3[];
    }), false);
    return ut.klar();
  }
  // Ryggarna i ravinen har ett knöligt krön. De är för höga för hundarna, så bara bilden är knölig.
  const over = (x: number, z: number) => hojd(z) * sankt(x) + (q.knolar ?? 0) * 2.3 * (brus(x * 0.5 + 9, 5, z * 0.42) - 0.46) * mjuk(hojd(z) / q.topp);
  for (const s of [-1, 1] as const) {
    const KOL = 26, djup = [0, 0.05, 0.16, 0.34, 0.6, 0.95, RUNDNING], zrad = [...djup.map((v) => q.fram - v), (q.fram - RUNDNING + q.kron) / 2, q.kron, ...steg(q.kron, q.slut + q.utlopp.langd, 18).slice(1), ...[13, 26, 38, 49, 59, 68, 76, 82].map((a) => q.slut + q.utlopp.langd * (1 - sin((a / 180) * P)))];
    // Hörnet är tätt mellan raderna och resten av framsidan följer sin våg.
    const yttre = [...steg(q.hal + RUNDNING, YTTER, KOL), ...UTANFOR], linje: [number, number, number][] = [...yttre.slice(1).reverse().map((x): [number, number, number] => [s * x, framkant(q, s * x), over(s * x, framkant(q, s * x))]), ...zrad.map((z): [number, number, number] => [s * kanjonkant(q, z), z, Math.max(0.06, over(s * kanjonkant(q, z), z))])];
    // Reven ska ligga till vänster om linjen: för den högra halvan går den åt andra hållet.
    const kant = utat(s < 0 ? linje : [...linje].reverse());
    brant(ut, kant, D, false, -0.3, over), flikar(ut, kant, D);
    // Mattan: rad för rad bakåt. Närmast kanterna följer den fickorna i väggen.
    const punkt = (x: number, z: number, fram: boolean): P3 => {
      const inne = Math.abs(x) - kanjonkant(q, z), mot = kant.reduce((a, k) => (Math.hypot(k.x - x, k.z - z) < Math.hypot(a.x - x, a.z - z) ? k : a)), l = Math.hypot(mot.x - x, mot.z - z), f = (ficka(mot, D) + 0.1) * Math.max(0, 1 - l / 1.5) ** 1.5;
      return [x - mot.ut[0] * f, over(x, z) + (fram || inne < 0.02 ? 0.015 : knol(x, z, over(x, z))), z - mot.ut[1] * f];
    };
    // Framsidans rader går från hörnet och utåt, resten längs kanjonen.
    const X = (z: number) => [...steg(kanjonkant(q, z), YTTER, KOL), ...UTANFOR];
    const rader = [...zrad, q.slut, q.slut - 0.25].map((z, i) => X(z).map((x) => {
      // De första raderna skjuts fram eller tillbaka efter framsidans våg.
      const skjut = (framkant(q, s * x) - q.fram) * Math.max(0, 1 - Math.max(0, q.fram - z) / (q.fram - q.kron));
      return punkt(s * x, z + skjut, i === 0);
    }));
    matta(rader, s > 0);
  }
  return ut.klar();
}

/** Hur hög marken är utanför banan, ovanpå klippan längs sidan. Den går över i sluttningen där bara kelpen växer. */
export function sidyta(s: Sidor, x: number, z: number, halv: number) {
  const sida = x < 0 ? -1 : 1, X = Math.abs(x), v = Math.max(0, X - Math.max(sidkant(s, sida, z) + 3, halv + 1.2)), egen = Math.max(0.1, sidhojd(s, sida, z)) + 0.6 * (brus(X * 0.3, 1, z * 0.3) - 0.3) * Math.min(1, v), mark = Math.max(bottenhojd(x, z, halv), iRavinen(s, z) * 7) - 0.5;
  return egen + (mark - egen) * mjuk(v / 8.6);
}
/** Klippan längs ena sidan, från `fran` till `till`. */
export function sidform(s: Sidor, sida: -1 | 1, halv: number): G {
  const ut = new Hog(), D = 0.8, n = Math.round((s.fran - s.till) / 0.5), Z = steg(s.fran, s.till, n), linje = Z.map((z): [number, number, number] => [sida * sidkant(s, sida, z), z, Math.max(0.1, sidhojd(s, sida, z))]), kant = utat(sida < 0 ? linje : [...linje].reverse());
  brant(ut, kant, D), flikar(ut, kant, D);
  // Längst bort, där mattan går ner i sluttningen, och längst fram, där klippan börjar, glesnar den till sand. Annars slutar den tvärt i en taggig kant.
  const glest = ([x, y, z]: P3) => MATTAN + (SANDEN - MATTAN) * Math.max(1 - mjuk((y - bottenhojd(x, z, halv) - 0.1) / 1.5), mjuk((z - s.fran + 5) / 4.4));
  ut.nat(kant.map((k): P3[] => {
    const f = ficka(k, D) + 0.1, x0 = Math.abs(k.x) + f, bort = Math.max(x0 + 3, halv + 1.2);
    return [[k.x - k.ut[0] * f, k.topp + 0.015, k.z - k.ut[1] * f], ...[0.35, 0.95, 1.8].map((v): P3 => [sida * (x0 + v), k.topp + tuva(x0 + v, k.z), k.z]), ...[0, 1.1, 2.2, 3.5, 5, 8.6].map((v): P3 => [sida * (bort + v), sidyta(s, sida * (bort + v), k.z, halv), k.z])];
  }), ([x, , z]) => algfarg(x, z, 0.55 - 0.35 * mjuk((Math.abs(x) - halv) / 6)), glest, false, false, 0);
  return ut.klar();
}

/** En fristående sten med plan ovansida, precis där hundarna landar. Den är rund, eller har samma form som kroppen (`strand`). */
export function stenform(x: number, z: number, r: number, topp: number, block?: Block): G {
  const ut = new Hog(), D = 0.42, form = block?.strand && jamntKanten(block, 0.42).reverse(), n = form ? form.length : Math.round(r * 15);
  const kant = form ? form.map((k): Kant => ({ x: k.x, z: k.z, ut: [k.nx, k.nz], topp })) : Array.from({ length: n }, (_, i): Kant => { const a = -(i / n) * 2 * P; return { x: x + cos(a) * r, z: z + sin(a) * r, ut: [cos(a), sin(a)], topp }; });
  brant(ut, kant, D, true), flikar(ut, kant, D, true);
  ut.nat(kant.map((k): P3[] => {
    const f = ficka(k, D) + 0.1;
    // Från kanten och in mot mitten.
    return [0, 0.22, 0.5, 0.78, 1].map((u, i): P3 => { const kx = k.x - k.ut[0] * f, kz = k.z - k.ut[1] * f, px = kx + (x - kx) * u, pz = kz + (z - kz) * u; return [px, topp + (i ? tuva(px, pz) : 0.015), pz]; });
  }), ([px, , pz]) => algfarg(px, pz, 0.66), () => MATTAN, false, true, 0);
  return ut.klar();
}

/** Berget runt ett hål i klippan: en rund nos som växer fram ur sluttningen, med alger på ryggen. Hålet vetter mot mitten, sitter på höjden y och är r stort. */
export function nosform(x: number, y: number, z: number, r: number): G {
  const ut = new Hog(), sida = x < 0 ? -1 : 1, n = 46, djup = [0, 0.1, 0.34, 0.75, 1.3, 2, 2.9, 3.9, 4.8, 5.4, 5.7], vid = [1.02, 1.12, 1.24, 1.36, 1.5, 1.66, 1.8, 1.8, 1.5, 0.9, 0.02];
  const rader = Array.from({ length: n }, (_, i): P3[] => {
    const a = (sida * i * 2 * P) / n;
    return djup.map((d_, k): P3 => { const knol = k ? 0.2 * (brus(cos(a) * 1.7 + 4, d_ * 0.9, sin(a) * 1.7 + z) - 0.4) * Math.min(1, k / 2) : 0, R = r * (vid[k] + knol); return [x + sida * d_, y - 0.12 * d_ + cos(a) * R, z + sin(a) * R]; });
  });
  const upp = (p: P3) => (p[1] - y) / Math.hypot(p[1] - y, p[2] - z), matta = (p: P3) => upp(p) > 0.5 + 0.34 * (brus(p[0] * 1.3, 4, p[2] * 1.3) - 0.5) - 0.12 * Math.min(1, Math.abs(p[0] - x) / 2) && Math.abs(p[0] - x) > 0.2;
  ut.nat(rader, (p) => (matta(p) ? algfarg(p[0], p[2], 0.5) : bergfarg(...p).multiplyScalar(0.62 + 0.38 * mjuk((p[1] + 0.4) / 2.4))), (p) => (matta(p) ? MATTAN : BERGET), false, true);
  return ut.klar();
}

/** Delar en lång form i skivor tvärs över banan, så att bara det som syns av den ritas. Konturen är redan uträknad, så skarvarna syns inte. */
export function skivor(g: G, tjock = 3): { z: number; g: G }[] {
  const p = g.attributes.position, hinkar = new Map<number, number[]>();
  for (let i = 0; i < p.count; i += 3) { const n = Math.floor((p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / tjock), h = hinkar.get(n); if (h) h.push(i); else hinkar.set(n, [i]); }
  return [...hinkar].map(([n, start]) => {
    const del = new THREE.BufferGeometry();
    for (const [namn, a] of Object.entries(g.attributes)) { const s = a.itemSize, fran = a.array, till = new Float32Array(start.length * 3 * s); start.forEach((i, k) => till.set((fran as Float32Array).subarray(i * s, (i + 3) * s), k * 3 * s)); del.setAttribute(namn, new THREE.BufferAttribute(till, s)); }
    return { z: (n + 0.5) * tjock, g: del };
  });
}
