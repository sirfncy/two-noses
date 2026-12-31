import * as THREE from 'three';
import { BACKAR, banhojden, DORRAR, LADORNA, PARKERAD, PORTAR, RACET, racleden, RAMPER, RUNDA, SOPARE, SOPAREN, STOLEN, UPP, type Tecken } from '../../regler/kontor/stolsracet';
import { boll, brada, cyl, farga, ihop, lada, pa, piller, prick, ring, ror, slump, svarv } from '../former';
import { manga } from '../gardsdjur';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { Handlingsknapp } from '../symbol';
import type { Varldsvy } from '../varldsvy';
import { blanda, darr, klam, knappover, mot, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { hurts, K, kartong, kloss, P, pappershog, PARMFARG, stall, vaxt, type G } from './form';
import { golvfarg } from './rum';
import { Samling } from './samling';
import { skarm as skarmen, snitt, type Snitt } from './snitt';

/** Kontorsstolsracet: stolen, banan med sina skärmar, skrivbord, dörrar, backar och ramper, de små städrobotarna och märkena som säger när man ska trycka. Allt läser samma listor som reglerna. */
const { sin, cos, abs, atan2, hypot, max, min } = Math, KANT = 5.95, RAM = '#5d6884', GULD = '#e9b44c', CREME = '#fff6e2', TYG = ['#7fb0a6', '#e8a27c', '#8c9fd0', '#e3c078', '#c98fa6'];
/** Allt som står tvärs över banan delar på ett eget titthål, som är så stort att det som de just har farit igenom aldrig står i vägen. De höga väggarna vid starten och i mål har ett eget, och borden var sitt. */
let oppning: Snitt, malet: Snitt, borden: Snitt[] = [];
const skarm = (vy: Varldsvy, z: number, d: number, del: G[], y = 0) => skarmen(vy, z, d, y ? del.map((g) => g.translate(0, y, 0)) : del, 0.05, oppning);
/** Precis förbi kanten på en ramp, eller i steget dit. */
const overKanten = (z: number) => RAMPER.some((r) => z < r.kant + 0.6 && z > r.kant - 1.5);
/** Hur mycket vägen lutar. Vid kanten på en ramp räknas bara det som är bakom kanten, annars dyker stolen med nosen före strax innan den hoppar. */
const lutning = (z: number) => { const r = RAMPER.find((q) => z > q.kant && z - 0.5 <= q.kant), a = r ? r.kant + 0.01 : z - 0.5; return atan2(banhojden(a) - banhojden(a + 1), 1); };

/** En vinkel som pekar åt sidan: hitåt är öppningen. */
const vinkel = (x: number, y: number, z: number, s: number, h = 1): G[] => [-1, 1].map((q) => pa(brada(0.95 * h, 0.27 * h, 0.05, K.rod), x, y + q * 0.27 * h, z, [0, 0, -q * s * 0.72]));
/** Skärmen på ena sidan av en öppning, från x0 till x1, med vinklar mot öppningen. */
function halva(x0: number, x1: number, z: number, h: number, f: string, till: number): G[] {
  const b = x1 - x0, m = (x0 + x1) / 2, n = Math.floor(b / 1.35);
  if (b < 0.3) return [];
  return [pa(lada(b, h - 0.3, 0.3, f, 0.1), m, h / 2 + 0.1, z), pa(lada(b + 0.1, 0.2, 0.46, CREME, 0.08), m, h, z), pa(brada(b, 0.3, 0.36, RAM), m, 0.17, z), ...(b > 1.2 ? [pa(brada(b - 0.5, 1.12, 0.06, CREME), m, h * 0.56, z + 0.17), ...Array.from({ length: n }, (_, i) => vinkel(m + (i - (n - 1) / 2) * 1.25, h * 0.56, z + 0.22, till)).flat()] : [])];
}
const stolpe = (x: number, z: number, h: number): G[] => Array.from({ length: 6 }, (_, i) => pa(cyl(0.2, 0.2, h / 6 + 0.01, i % 2 ? CREME : K.rod, 14), x, (h / 6) * (i + 0.5), z));

function banan({ vy, pensel }: Scen) {
  const gupp = (z: number) => BACKAR.some((q) => z < q.upp + 1 && z > q.ner - 1);
  // Skärmarna längs båda sidor, som följer med uppför backarna.
  for (let z = RACET.start - 0.4, n = 0; z > RACET.mal + 1.2; n++) {
    const l = min(gupp(z) || gupp(z - 3) ? 1.5 : 3, z - RACET.mal - 1), m = z - l / 2, y = banhojden(m), v = lutning(m), f = TYG[Math.floor((RACET.start - m) / 12) % TYG.length];
    for (const s of [-1, 1]) {
      pensel.stort(m, pa(kloss(0.26, 1.35 + y * 0.6, l + 0.03, f, 0.06), s * (KANT + 0.12), y + 0.62 - y * 0.3, m, [v, 0, 0]), pa(kloss(0.42, 0.18, l + 0.05, CREME, 0.06), s * (KANT + 0.12), y + 1.36, m, [v, 0, 0]));
      if (n % (l < 2 ? 4 : 2) === 0) pensel.stort(z, pa(kloss(0.34, 1.7 + y, 0.2, RAM, 0.05), s * (KANT + 0.12), (1.7 + y) / 2, z), pa(boll(0.17, GULD, 8), s * (KANT + 0.12), y + 1.78, z));
    }
    z -= l;
  }
  // Backarna: samma golv, men uppåt.
  for (const q of BACKAR) {
    const n = Math.ceil((q.upp - q.ner) * 2), p: number[] = [], i: number[] = [];
    for (let k = 0; k <= n; k++) { const z = q.upp + ((q.ner - q.upp) * k) / n; for (const x of [-KANT, KANT]) p.push(x, banhojden(z) + 0.012, z); if (k < n) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const m = new THREE.Mesh(farga(g, '#ffffff'), golvfarg);
    m.receiveShadow = true;
    m.frustumCulled = false;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: (q.upp + q.ner) / 2, d: q.upp - q.ner });
  }
  // Pilar av ljus tejp på golvet, i den bästa vägen. Vid krönet sitter de tätt.
  for (let z = RACET.start - 4; z > RACET.mal + 8; z -= 4.2) {
    if (RAMPER.some((q) => z < q.z0 + 1 && z > q.land - 1) || RUNDA.some((q) => hypot(q.x - racleden(z), q.z - z) < q.r + 0.6)) continue;
    const x = racleden(z), v = atan2(-(racleden(z - 2.5) - racleden(z + 0.5)), 3), y = banhojden(z) + 0.045, w = lutning(z);
    pensel.smatt(z, ...[-1, 1].map((s) => pa(pa(brada(0.95, 0.03, 0.26, CREME), s * 0.32, 0, 0, [0, -s * 0.72, 0]), x, y, z, [w, v, 0])));
  }
  // Portarna: skärmar med en öppning, och skrivborden med lådhurtsar på var sida.
  PORTAR.forEach((q, n) => {
    const v = q.x - q.halv, h = q.x + q.halv;
    if (q.typ === 'skarm') return void skarm(vy, q.z, 2, [...halva(-KANT, v - 0.2, q.z - 0.2, 2.7, TYG[(n * 2 + 1) % 5], 1), ...halva(h + 0.2, KANT, q.z - 0.2, 2.7, TYG[(n * 2 + 1) % 5], -1), ...stolpe(v - 0.2, q.z - 0.2, 3.1), ...stolpe(h + 0.2, q.z - 0.2, 3.1)], banhojden(q.z));
    const H = 4.7, zm = q.z - q.d / 2, f = n % 2 ? '#e8d3b4' : '#f0e6d6', del: G[] = [pa(lada(KANT * 2 + 2.6, 0.42, q.d + 1.2, K.tra, 0.14), 0, H, zm), pa(brada(KANT * 2 + 2.3, 0.06, q.d + 0.9, '#edc48f'), 0, H + 0.21, zm)];
    for (const [a, b, s] of [[-KANT, v, 1], [h, KANT, -1]] as const) {
      const br = b - a, m = (a + b) / 2;
      del.push(pa(lada(br, H - 0.3, q.d - 0.1, f, 0.12), m, (H - 0.3) / 2, zm));
      if (br > 1.2) for (let i = 0; i < 3; i++) del.push(pa(lada(br - 0.4, 1.22, 0.14, i === 1 ? CREME : '#d9c3a3', 0.07), m, 0.75 + i * 1.35, q.z - 0.02), ...(i === 1 ? vinkel(m, 2.1, q.z + 0.09, s, 0.9) : [pa(piller(0.08, 0.5, RAM), m, 0.95 + i * 1.35, q.z + 0.13, [0, 0, P / 2])]));
      del.push(...stolpe(s > 0 ? b - 0.12 : a + 0.12, q.z + 0.12, 3));
    }
    // Det som står ovanpå bordet.
    del.push(stall(pappershog(2, 0.8, 1.6, n), -3.6, H + 0.22, zm + 1, 0.2), pa(lada(3.4, 2.1, 0.24, K.mork, 0.1), 2.6, H + 1.75, zm - 1), pa(brada(3.1, 1.8, 0.04, '#a9e4f7'), 2.6, H + 1.75, zm - 0.86), pa(cyl(0.2, 0.7, 0.7, RAM, 14), 2.6, H + 0.5, zm - 1), pa(cyl(0.5, 0.44, 0.95, K.rosa, 18), -0.4, H + 0.7, zm + 2));
    // Skrivbordet får det vanliga lilla titthålet så länge de är under, och försvinner först när de är på väg ut.
    skarmen(vy, zm, q.d + 2, del, 0.05, borden[n - 1]);
  });
  // Papperskorgarna och växten i den första sträckan.
  for (const [n, q] of RUNDA.entries()) pensel.stort(q.z, stall(q.typ === 'vaxt' ? vaxt(q.r * 0.92, 2.3, 8, CREME, undefined, 5) : ihop([svarv([[0, 0], [q.r * 0.78, 0], [q.r * 0.82, 0.1], [q.r, 1.3], [q.r, 1.42], [q.r * 0.9, 1.42], [q.r * 0.88, 1.1], [0, 1.1]], (_x, y) => (y > 1.05 && y < 1.25 ? CREME : n ? '#c98fa6' : '#7fb0a6'), 24), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.34, i % 2 ? '#fffdf6' : '#e8eef4', 7), cos(i * 1.3) * q.r * 0.45 * +(i > 0), 1.3 + (i ? 0 : 0.2), sin(i * 1.3) * q.r * 0.45 * +(i > 0)))]), q.x, 0, q.z));
  // Ramperna: rader av pärmar som ligger omlott, och en röd och vit kant där man ska hoppa.
  RAMPER.forEach((q, k) => {
    const L = q.z0 - q.kant, N = 5;
    for (let i = 0; i < N; i++) {
      const z = q.z0 - ((i + 0.5) / N) * L, y = banhojden(z), v = atan2(banhojden(max(z - 0.6, q.kant + 0.01)) - banhojden(z + 0.6), 1.2);
      if (y > 0.3) pensel.stort(z, pa(kloss(10.6, y, L / N - 0.05, '#b9783f', 0.05), 0, y / 2 - 0.18, z));
      for (let j = 0; j < 3; j++) { const x = (j - 1) * 3.68; pensel.stort(z, pa(kloss(3.6, 0.24, L / N + 0.16, PARMFARG[(i * 2 + j + k) % 6], 0.06), x, y - 0.1, z, [v, 0, 0]), pa(brada(2.1, 0.02, 0.62, CREME), x, y + 0.035, z, [v, 0, 0])); }
    }
    for (let j = 0; j < 12; j++) pensel.smatt(q.kant, pa(brada(0.9, 0.12, 0.3, j % 2 ? CREME : K.rod), (j - 5.5) * 0.9, q.h + 0.02, q.kant + 0.16));
    // Lådor med mjukt innehåll under språnget.
    if (!k) for (let j = 0; j < 8; j++) { const z = q.kant - 1.9 - (j >> 2) * 2.3; pensel.stort(z, stall(kartong(2.2, 0.72 + slump(j) * 0.3, 1.8, j, false), (j % 4 - 1.5) * 2.7, 0, z, (slump(j, 2) - 0.5) * 0.2)); }
  });
  // Den blanka våta vägen där varje robot sopar, så att man ser hur långt den går.
  for (const q of SOPARE) {
    pensel.smatt(q.z, pa(brada(q.ut * 2 + 3.4, 0.02, 2.3, '#cfeaf3'), 0, 0.03, q.z), ...Array.from({ length: 9 }, (_, i) => pa(cyl(0.1 + slump(i) * 0.12, 0.1, 0.02, '#ffffff', 10), (i - 4) * 1.15, 0.05, q.z + (slump(i, 3) - 0.5) * 1.8)));
    const z = q.z + SOPAREN.fore - 0.2, a = SOPAREN.halv + 0.2;
    skarm(vy, z, 2, [...halva(-KANT, -a, z, 1.9, '#8fd0c0', 1), ...halva(a, KANT, z, 1.9, '#8fd0c0', -1), ...stolpe(-a, z, 2.2), ...stolpe(a, z, 2.2)]);
  }
  // Kontoret runt om, på var sida om banan.
  const farger = ['#5fa9dc', '#7fbf9a', '#e8a27c', '#c98fa6'], tvarvagg = (z: number) => abs(z - RACET.start) < 2.4 || abs(z - RACET.mal) < 3;
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
    const n = i * 2 + +(s > 0), z = RACET.start - 4 - i * 5.15 - slump(n) * 1.6, x = s * (9.4 + slump(n, 1) * 1.5), typ = Math.floor(slump(n, 2) * 6);
    if (tvarvagg(z) || z < RACET.mal + 3) continue;
    if (typ === 0) pensel.stort(z, stall(hurts(2, 2.6, 1.8, farger[n % 4]), x, 0, z, -s * 0.3), stall(pappershog(1.3, 0.5, 1.1, n), x, 2.6, z, 0.3));
    else if (typ === 1) pensel.stort(z, stall(kartong(2.5, 1.7, 2.1, n, false), x, 0, z, slump(n, 4) * 0.4), stall(kartong(1.8, 1.2, 1.5, n + 1, false), x + 0.2, 1.7, z, -0.3));
    else if (typ === 2) pensel.stort(z, stall(vaxt(0.85, 3, 7, [CREME, K.himmel, K.rosa][n % 3], undefined, n), x, 0, z));
    else if (typ === 3) pensel.stort(z, stall(pappershog(1.9, 1.5 + slump(n, 5) * 1.4, 1.5, n), x, 0, z, slump(n, 6)));
    else pensel.stort(z, pa(kloss(3.6, 0.2, 2.4, '#edc48f', 0.06), x + s * 1.2, 2.3, z), ...[-1, 1].map((q) => pa(kloss(0.2, 2.2, 2.1, CREME, 0.05), x + s * 1.2 + q * 1.5, 1.1, z)), pa(kloss(1.9, 1.3, 0.16, K.mork, 0.05), x + s * 1.2, 3.3, z - 0.5), pa(brada(1.7, 1.1, 0.03, typ === 4 ? '#a9e4f7' : '#ffe3a1'), x + s * 1.2, 3.3, z - 0.4), pa(cyl(0.1, 0.36, 0.4, RAM, 10), x + s * 1.2, 2.6, z - 0.5), pa(cyl(0.24, 0.2, 0.45, farger[n % 4], 12), x - 0.1, 2.62, z + 0.5));
  }
}

/** Dörrarna som den lilla skäller upp: ett blått öra på väggen hör skallet, och kabeln går därifrån till motorn ovanför som öppnar dörren. De flesta rullas upp, den fjärde glider isär och den sista flyger upp åt båda håll. */
function dorrarna({ vy, k }: Scen) {
  const H = 3.4, T = 4.9;
  const alla = DORRAR.map((q, n) => {
    const v = q.x - q.halv, h = q.x + q.halv, z = q.z - 0.2, f = ['#e3c078', '#8c9fd0', '#7fb0a6'][n % 3], s = q.x > 0.5 ? -1 : 1, ox = s > 0 ? h + 0.95 : v - 0.95;
    skarm(vy, q.z, 2, [
      ...([[-KANT, v], [h, KANT]] as const).flatMap(([a, b]) => [pa(lada(b - a, T, 0.4, f, 0.1), (a + b) / 2, T / 2, z), pa(brada(b - a, 0.5, 0.5, RAM), (a + b) / 2, 0.25, z)]), pa(lada(KANT * 2 + 0.1, T - H, 0.42, f, 0.1), 0, (T + H) / 2, z),
      ...[v, h].map((x) => pa(lada(0.3, H + 0.2, 0.7, RAM, 0.08), x, H / 2, z)), pa(lada(q.halv * 2 + 0.7, 0.86, 1, '#fffaf0', 0.16), q.x, H + 0.4, z + 0.1), pa(lada(KANT * 2 + 0.3, 0.24, 0.6, CREME, 0.08), 0, T, z),
      // Motorn på lådan och kabeln från örat.
      pa(cyl(0.36, 0.36, 0.5, GULD, 20), q.x + s * (q.halv - 0.3), H + 0.42, z + 0.72, [P / 2, 0, 0]), pa(ror([[ox, 2.15, z + 0.3], [ox, 2.9, z + 0.3], [ox, H + 0.42, z + 0.34], [q.x + s * (q.halv + 0.1), H + 0.42, z + 0.62], [q.x + s * (q.halv - 0.25), H + 0.42, z + 0.72]], 0.075, VEMFARG.skall, 26, 7), 0, 0, 0),
    ]);
    const S = new Samling(0.045), L = 8, hur = n === 3 ? 'isar' : n === 5 ? 'svang' : 'rullar', vagor = (r: number[], x: number, y: number): G[] => [...r.map((q) => pa(ring(q, 0.085, VEMFARG.skall, 1.9, [7, 20]), x, y, 0.12, [0, 0, -0.95])), pa(boll(0.22, VEMFARG.skall, 12), x, y, 0.1)];
    let stall_: (oppen: number, skak: number) => void;
    if (hur === 'rullar') {
      const lam = S.lagg(vy, [...Array.from({ length: L }, (_, i) => pa(kloss(q.halv * 2 - 0.1, H / L + 0.01, 0.14, i % 2 ? '#dfe7ee' : '#c4d0dc', 0.04), 0, -(i + 0.5) * (H / L), 0)), ...vagor([0.42, 0.78, 1.14], -0.35, -H * 0.55)], q.x, H, z);
      const list = S.lagg(vy, [pa(lada(q.halv * 2 - 0.06, 0.24, 0.28, K.rod, 0.07), 0, 0.12, 0)], q.x, 0, z);
      stall_ = (oppen, skak) => { const y = oppen * (H - 0.12); lam.scale.y = max(0.03, 1 - y / H); lam.position.z = list.position.z = z - skak; list.position.y = y; };
    } else {
      // Två halvor med gångjärn eller hjul i kanten. Där de möts är det en röd list.
      const b = q.halv - 0.04, blad = [-1, 1].map((k) => S.lagg(vy, [
        pa(kloss(b, H - 0.1, 0.15, '#dfe7ee', 0.05), -k * b * 0.5, H / 2, 0), ...[0.72, 2.62].map((y) => pa(kloss(b - 0.5, 1.12, 0.2, '#c4d0dc', 0.05), -k * b * 0.5, y + 0.06, 0)), pa(lada(0.17, H - 0.12, 0.26, K.rod, 0.06), -k * (b - 0.08), H / 2, 0),
        ...vagor([0.32, 0.6], -k * b * 0.5 - 0.2, H * 0.5).map((g) => g.translate(0, 0, 0.04)),
      ], q.x + k * q.halv, 0, z));
      stall_ = (oppen, skak) => blad.forEach((m, i) => {
        const k = i ? 1 : -1;
        // Som i en hiss skjuts halvorna ihop medan de glider in bakom väggen.
        if (hur === 'isar') m.scale.x = 1 - 0.42 * oppen, m.position.set(q.x + k * (q.halv + oppen * b * 0.62), 0, z - 0.12 - 0.26 * min(1, oppen * 8) - skak);
        else m.rotation.y = -k * (oppen * 1.62 + skak * 0.3);
      });
    }
    // Örat: en blå tratt som vänder sig mot dem.
    const ora = S.lagg(vy, [svarv([[0, 0], [0.16, 0], [0.18, 0.2], [0.3, 0.44], [0.56, 0.66], [0.6, 0.7], [0.54, 0.7], [0.26, 0.46], [0, 0.3]], (x, y, zz) => (y > 0.3 && hypot(x, zz) < 0.5 && y < 0.68 ? '#1f6fb8' : VEMFARG.skall), 22)], ox, 1.85, z + 0.24);
    ora.rotation.x = P / 2;
    S.bygg(vy, q.z, 3, oppning);
    return { stall: stall_, ora };
  });
  return (t: number) => alla.forEach((e, n) => {
    const d = k.race.dorrar[n];
    e.stall(d.oppen, darr(d.bom, 38, 6) * 0.22);
    e.ora.scale.setScalar(1 + 0.35 * darr(d.sedan, 24, 5) + 0.05 * sin(t * 4));
  });
}

/** Pyntet på väggen vid starten: vimplar i bågar, en målad rand som drar mot porten och två affischer med stolen och bucklan. */
function startpynt(z: number, b: number): G[] {
  const del: G[] = [], VIMPEL = ['#e0564b', CREME, '#3f8fc8', GULD], platta = (s: THREE.Shape, f: string) => farga(new THREE.ShapeGeometry(s, 10), f);
  const flagga = (f: string) => platta(new THREE.Shape().moveTo(-0.34, 0).lineTo(0.34, 0).lineTo(0, -0.86).closePath() as THREE.Shape, f);
  for (const q of [-1, 1]) {
    // Två bågar på var sida om skylten, med ett snöre som hänger i mitten.
    for (const [a, c] of [[3.6, 8.6], [8.6, 13.6]]) {
      const y = (u: number) => 5.75 - 0.95 * (1 - (2 * u - 1) ** 2);
      del.push(ror(Array.from({ length: 9 }, (_, i): [number, number, number] => [q * blanda(a, c, i / 8), y(i / 8), z + 0.05]), 0.04, '#6b4a3c', 12, 4), pa(boll(0.13, GULD, 8), q * a, y(0), z + 0.08));
      for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; del.push(pa(flagga(VIMPEL[(i + (a > 5 ? 2 : 0)) % 4]), q * blanda(a, c, u), y(u), z + 0.07, [0, 0, q * (2 * u - 1) * 0.3])); }
    }
    // Randen är röd med en smal ljus kant, och pilarna i den pekar mot porten.
    del.push(pa(brada(14 - b - 0.9, 0.72, 0.04, '#d9544a'), (q * (14 + b + 0.9)) / 2, 2.05, z), pa(brada(14 - b - 0.9, 0.12, 0.05, CREME), (q * (14 + b + 0.9)) / 2, 2.52, z));
    for (let i = 0; i < 6; i++) del.push(pa(platta(new THREE.Shape().moveTo(0, 0.26).lineTo(0.28, 0.26).lineTo(0.6, 0).lineTo(0.28, -0.26).lineTo(0, -0.26).lineTo(0.32, 0).closePath() as THREE.Shape, CREME), q * (13.2 - i * 1.6), 2.05, z + 0.05, [0, q > 0 ? P : 0, 0]));
    // Affischerna.
    const x = q * 8.6, y = 3.55, f = q > 0 ? '#3f8fc8' : '#e8a27c';
    del.push(pa(brada(1.9, 1.7, 0.05, CREME), x, y, z + 0.02, [0, 0, q * 0.04]), pa(brada(1.66, 1.46, 0.06, f), x, y, z + 0.03, [0, 0, q * 0.04]));
    if (q > 0) del.push(pa(platta(new THREE.Shape().moveTo(-0.42, 0.48).lineTo(0.42, 0.48).quadraticCurveTo(0.4, -0.12, 0.08, -0.18).lineTo(0.08, -0.4).lineTo(0.3, -0.54).lineTo(-0.3, -0.54).lineTo(-0.08, -0.4).lineTo(-0.08, -0.18).quadraticCurveTo(-0.4, -0.12, -0.42, 0.48).closePath() as THREE.Shape, '#ffd23f'), x, y, z + 0.08), ...[-1, 1].map((s) => pa(ring(0.17, 0.045, '#ffd23f', P * 2, [4, 14]), x + s * 0.46, y + 0.2, z + 0.07, [0, 0, 0], [1, 1, 0.3])));
    else del.push(pa(brada(0.7, 0.62, 0.03, '#5d6884'), x - 0.12, y + 0.26, z + 0.08), pa(brada(0.92, 0.2, 0.03, '#5d6884'), x, y - 0.16, z + 0.08), pa(brada(0.1, 0.3, 0.03, K.mork), x, y - 0.38, z + 0.08), ...[-0.3, 0, 0.3].map((d) => pa(farga(new THREE.CircleGeometry(0.09, 12), K.mork), x + d, y - 0.55, z + 0.1)), ...[0, 1, 2].map((i) => pa(brada(0.3, 0.05, 0.03, CREME), x - 0.66 + i * 0.05, y + 0.3 - i * 0.24, z + 0.08)));
  }
  return del;
}

/** Startdörren som rullar upp, och branddörren i mål som slår igen bakom dem. Väggarna går tvärs över hela rummet. */
function andarna({ vy, k }: Scen) {
  const T = 6.2, vagg = (z: number, b: number, h: number, f: string): G[] => [...[-1, 1].flatMap((s) => [pa(lada(14 - b, T, 0.5, f, 0.08), s * (b + (14 - b) / 2), T / 2, z), pa(lada(14 - b, 1.1, 0.58, '#8fa9c4', 0.08), s * (b + (14 - b) / 2), 0.55, z), pa(lada(0.4, h, 0.8, RAM, 0.09), s * (b + 0.1), h / 2, z)]), pa(lada(b * 2 + 0.3, T - h, 0.52, f, 0.08), 0, (T + h) / 2, z), pa(lada(28, 0.3, 0.8, CREME, 0.08), 0, T, z)];
  const z0 = RACET.start, z1 = RACET.mal + 0.6, b0 = 2.9, h0 = 3.8, rutor = (z: number, y: number) => Array.from({ length: 24 }, (_, i) => pa(brada(0.5, 0.42, 0.06, (i % 12 + (i > 11 ? 1 : 0)) % 2 ? '#fffdf6' : K.mork), ((i % 12) - 5.5) * 0.5, y + (i > 11 ? 0.42 : 0), z));
  skarmen(vy, z0, 2, [...vagg(z0, b0, h0, '#ecd9bd'), pa(lada(6.6, 1.3, 0.3, CREME, 0.1), 0, h0 + 0.95, z0 + 0.34), ...rutor(z0 + 0.52, h0 + 0.74), ...startpynt(z0 + 0.36, b0)], 0.05, malet);
  const S = new Samling(0.05), L = 9, port = S.lagg(vy, Array.from({ length: L }, (_, i) => pa(kloss(b0 * 2 - 0.1, h0 / L + 0.01, 0.16, i % 2 ? K.rod : CREME, 0.05), 0, -(i + 0.5) * (h0 / L), 0)), 0, h0, z0);
  S.bygg(vy, z0, 3, malet);
  // Branddörrarna i mål är öppna tills de har farit igenom.
  skarmen(vy, z1, 2, [...vagg(z1, 3.8, 4.9, '#dfc6a6'), ...rutor(z1 + 0.32, 5.1)], 0.05, malet);
  const M = new Samling(0.05), blad = [-1, 1].map((s) => M.lagg(vy, [pa(lada(3.75, 4.8, 0.24, K.rod, 0.1), -s * 1.88, 2.42, 0), pa(lada(1, 1.5, 0.3, '#bfe3ef', 0.1), -s * 2.6, 3.4, 0), pa(piller(0.09, 2, K.metall), -s * 2.2, 1.7, 0.2, [0, 0, P / 2]), pa(piller(0.09, 2, K.metall), -s * 2.2, 1.7, -0.2, [0, 0, P / 2])], s * 3.78, 0, z1));
  M.bygg(vy, z1, 10, malet);
  return () => {
    port.scale.y = max(0.03, 1 - k.race.start);
    blad.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * k.race.slut * 1.5 * (i ? -1 : -1); });
  };
}

/** De små städrobotarna, kusiner till den stora: de sopar fram och tillbaka och tittar dit de ska. */
function robotarna({ vy, k }: Scen) {
  const R = SOPAREN.r, zm = (SOPARE[0].z + SOPARE[3].z) / 2, d = SOPARE[0].z - SOPARE[3].z + 6;
  const kropp = ihop([
    svarv([[0, 0.1], [R * 0.88, 0.1], [R * 0.99, 0.18], [R, 0.42], [R * 0.9, 0.72], [R * 0.68, 0.86], [0, 0.9]], (_x, y) => (y < 0.2 ? '#77809a' : y > 0.4 && y < 0.6 ? '#5fc0a4' : K.vit), 34), pa(lada(1.5, 0.52, 0.4, '#2b2638', 0.18), 0, 0.62, R * 0.74, [-0.32, 0, 0]),
    ...[-1, 1].flatMap((s) => [pa(boll(0.15, '#a6f3ff', 10), s * 0.34, 0.68, R * 0.9, [0, 0, 0], [1, 1.15, 0.4])]), pa(cyl(0.05, 0.05, 0.5, K.metall, 8), 0.5, 1.05, -0.4), pa(boll(0.13, K.rod, 10), 0.5, 1.34, -0.4),
  ]), borste = ihop([pa(cyl(0.12, 0.12, 0.14, RAM, 10), 0, 0.12, 0), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * P * 2; return pa(piller(0.055, 0.42, '#5fc0a4'), sin(a) * 0.28, 0.07, cos(a) * 0.28, [P / 2, a, 0]); })]);
  const K1 = manga(vy, kropp, SOPARE.length, 0.05), B1 = manga(vy, borste, SOPARE.length * 2, 0.03), g = new THREE.Group(), o = new THREE.Object3D();
  for (const q of [K1, B1]) { q.m.frustumCulled = q.k.frustumCulled = false; g.add(q.m, q.k); }
  vy.rot.add(g);
  vy.bitar.push({ g, z: zm, d });
  return (t: number) => {
    SOPARE.forEach((q, n) => {
      const x = k.race.sopare[n].x, fart = cos(k.race.sopare[n].fas * P * 2);
      o.scale.setScalar(1); o.position.set(x, abs(sin(t * 9 + n)) * 0.03, q.z); o.rotation.set(0, fart * 0.55, -fart * 0.05); o.updateMatrix(); K1.m.setMatrixAt(n, o.matrix);
      for (const s of [-1, 1]) { o.position.set(x + s * R * 0.72, 0, q.z + R * 0.72); o.rotation.set(0, t * 9 * s, 0); o.updateMatrix(); B1.m.setMatrixAt(n * 2 + +(s > 0), o.matrix); }
    });
    K1.m.instanceMatrix.needsUpdate = B1.m.instanceMatrix.needsUpdate = true;
  };
}

/** Muren av tomma flyttlådor. När stolen kommer far de åt alla håll och lägger sig vid sidorna. */
function ladorna({ vy, k }: Scen) {
  const B = 1.92, H = 1.16, N = 18, S = new Samling(0.05), alla = Array.from({ length: N }, (_, i) => S.lagg(vy, kartong(B, H, 1.5, i, true), 0, 0, LADORNA.z));
  S.bygg(vy, LADORNA.z, 12, oppning);
  let forr = -2;
  return () => {
    const t = min(3, k.race.ladorna);
    if (t === forr) return;
    forr = t;
    alla.forEach((o, i) => {
      const x0 = ((i % 6) - 2.5) * (B + 0.04), y0 = Math.floor(i / 6) * H, s = x0 < 0 ? -1 : 1, q = max(0, t), upp = 5 + slump(i) * 4, vx = s * (3.4 + slump(i, 2) * 3.4), landar = (upp + Math.sqrt(upp * upp + 40 * y0)) / 20, f = min(q, landar), ut = t < 0 ? 0 : 1;
      o.position.set(klam(x0 + vx * f, -5.1, 5.1), max(0, y0 + (upp * f - 10 * f * f) * ut), LADORNA.z - (0.4 + slump(i, 3) * 2.8) * f / max(0.1, landar));
      if (ut && f === landar && abs(o.position.x) < 4.2) o.position.x = s * 4.6;
      o.rotation.set(f * (slump(i, 4) - 0.3) * 0.5, f * (slump(i, 5) - 0.5) * 3, f < landar ? f * s * -3 * slump(i, 6) : 0);
      if (f === landar) o.rotation.x = 0;
    });
  };
}

/** Stolen. Den stora har en gul trampa bakom, som fälls ner när hon hoppar på. */
function stolen({ vy, k, stor }: Scen) {
  const S = new Samling(0.045), SITS = STOLEN.sits, BLA = '#4f86c6', hjul = Array.from({ length: 5 }, (_, i) => (i / 5) * P * 2 + P / 5);
  const fot = S.lagg(vy, [...hjul.map((a) => pa(piller(0.1, 0.62, RAM), sin(a) * 0.42, 0.36, cos(a) * 0.42, [P / 2, a, 0])), pa(cyl(0.13, 0.17, 0.6, K.metall, 16), 0, 0.62, 0), pa(cyl(0.24, 0.24, 0.16, RAM, 18), 0, 0.36, 0)], 0, 0, 0);
  const rullar = hjul.map(() => S.sak([pa(cyl(0.17, 0.17, 0.2, '#2c2733', 16), 0, 0, 0, [0, 0, P / 2]), pa(cyl(0.07, 0.07, 0.23, GULD, 10), 0, 0, 0, [0, 0, P / 2]), pa(brada(0.21, 0.06, 0.24, '#6a6476'), 0, 0.09, 0)]));
  rullar.forEach((r, i) => { r.position.set(sin(hjul[i]) * 0.86, 0.17, cos(hjul[i]) * 0.86); fot.add(r); });
  const sits = S.sak([
    svarv([[0, -0.3], [0.7, -0.3], [0.9, -0.22], [0.96, -0.1], [0.88, 0], [0.66, 0.02], [0, 0]], (_x, y) => (y > -0.06 ? '#6fa2dc' : BLA), 34), pa(ror([[0, -0.2, -0.66], [0, 0.1, -0.98], [0, 0.5, -1]], 0.09, RAM, 10), 0, 0, 0), pa(lada(1.5, 0.78, 0.26, BLA, 0.22), 0, 0.72, -0.98, [0.12, 0, 0]), pa(lada(1.12, 0.46, 0.08, '#6fa2dc', 0.14), 0, 0.72, -0.84, [0.12, 0, 0]),
    ...[-1, 1].map((s) => pa(ror([[s * 0.7, -0.14, -0.1], [s * 1.04, 0.06, -0.1], [s * 1.04, 0.3, 0], [s * 1.02, 0.32, 0.42]], 0.075, RAM, 14), 0, 0, 0)), prick(new THREE.Vector3(0, 0.03, 0.2), new THREE.Vector3(0, 1, 0), 0.24, '#8fbcec'),
  ]);
  sits.position.y = SITS;
  fot.add(sits);
  const trampa = S.sak([pa(lada(1.24, 0.12, 0.86, VEMFARG.klibb, 0.06), 0, 0, 0.45), ...[-0.3, 0, 0.3].map((x) => pa(brada(0.08, 0.03, 0.66, CREME), x, 0.07, 0.45)), ...[-1, 1].map((s) => pa(piller(0.06, 0.5, RAM), s * 0.4, 0, -0.12, [P / 2, 0, 0]))]);
  trampa.position.set(0, 0.34, 0.82);
  fot.add(trampa);
  // En liten ringklocka och en vimpel, så att den syns långt ifrån.
  const vimpel = S.sak([pa(piller(0.03, 1.5, K.metall), 0, 0.75, 0), pa(farga(new THREE.ConeGeometry(0.22, 0.62, 3), K.rod), 0.32, 1.36, 0, [0, 0, -P / 2], [1, 1, 0.24])]);
  vimpel.position.set(0.86, 0.14, 0.5);
  sits.add(vimpel);
  // Den far genom hela banan och är aldrig längre från hundarna än så att den syns. Därför göms den för hand.
  S.bygg(vy, (RACET.start + RACET.mal) / 2, RACET.start - RACET.mal + 30);
  let ner = 0, vx = 0, hojd = 0;
  return (t: number, dt: number) => {
    const q = k.race;
    fot.visible = vy.v.hundar.some((h) => abs(h.z - q.z) < 44);
    if (!fot.visible) return;
    const h = vy.v.hundar[stor], iVag = q.fas === 'aker' || q.fas === 'flyger', pa = +(q.aker && q.fas !== 'tillbaka');
    ner = mot(ner, pa, 18, dt);
    vx = mot(vx, q.vx, 8, dt);
    // Stolen luktar sig i kurvorna, och skakar lite när hon bromsar.
    const lut = klam(vx * 0.035, -0.2, 0.2) + (q.lutar[0] + q.lutar[1]) * -0.03, skak = q.bromsar && q.fart > 0.6 ? sin(t * 60) * 0.02 : 0;
    // I steget när stolen lämnar rampen är marken redan nere på golvet. Den som just har hoppat är aldrig lägre än kanten.
    hojd = q.fas === 'flyger' && q.y < hojd && overKanten(q.z) ? hojd : q.y;
    fot.position.set(q.x + skak, hojd + (iVag && q.fart > 1 ? abs(sin(q.rullat * 2.1)) * 0.02 : 0), q.z);
    fot.rotation.set(q.fas === 'flyger' ? klam(0.28 - (q.z - h.z) * 0, -0.3, 0.3) * sin(klam((hojd - 1) / 2) * P) : lutning(q.z), q.fas === 'krock' ? q.vinkel * 0.5 : q.fas === 'tillbaka' ? 0 : q.fas === 'mal' || q.fas === 'klar' ? q.vinkel : q.vinkel * 0.7, -lut, 'YXZ');
    // I krocken snurrar sitsen fortare än hjulen, precis lika fort som den lilla som sitter i den. Båda slutar rakt fram.
    sits.rotation.y = q.fas === 'krock' ? q.vinkel * 0.5 : 0;
    trampa.rotation.x = blanda(-1.42, 0, ner);
    const v = q.fart > 0.3 ? atan2(q.vx, q.fart) : 0;
    rullar.forEach((r) => r.rotation.set(-q.rullat / 0.17, -v, 0, 'YXZ'));
    vimpel.rotation.x = klam(q.fart * 0.06, 0, 0.6) + sin(t * 9) * 0.05;
  };
}

/** Märket ovanför dem: knappen eller en pil uppåt i hundens färg, med en ring som krymper. När ringen är framme är det dags. */
class Marke {
  private g = new THREE.Group();
  private knapp;
  private pil;
  private ring;
  private syns = 0;
  private r = 2.1;
  constructor(vy: Varldsvy, vem: 'skall' | 'klibb') {
    this.knapp = new Handlingsknapp(vem, 0.86);
    this.pil = new Visare(vem);
    this.ring = new THREE.Mesh(ihop([pa(farga(new THREE.TorusGeometry(1, 0.1, 6, 48), CREME), 0, 0, -0.01), farga(new THREE.TorusGeometry(1, 0.06, 6, 48), VEMFARG[vem])]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, transparent: true }));
    this.ring.renderOrder = 6;
    this.ring.rotation.x = -0.45;
    this.g.add(this.knapp.g, this.pil.g, this.ring);
    vy.rot.add(this.g);
  }
  rita(t: number, dt: number, q: Tecken | null, x: number, y: number, z: number, klar: boolean) {
    const visa = !!q && !klar;
    this.g.position.set(x, y, z);
    this.knapp.rita(t, dt, visa && q.knapp !== 'hopp', visa && q.nu);
    this.pil.rita(t, dt, visa && q.knapp === 'hopp', 0);
    this.syns = raknar(this.syns, visa, dt, 0.22, 0.12);
    this.ring.visible = this.syns > 0.03;
    if (q) this.r = q.nu ? 1.08 + sin(t * 16) * 0.05 : 1.08 + q.kvar * 1.1;
    this.ring.scale.setScalar(this.r * vaxer(this.syns));
  }
  get borta() { return this.syns < 0.03; }
  stang() { this.g.visible = false; }
  oppna() { this.g.visible = true; }
}

export function stolsracet(s: Scen): Del {
  const { vy, k, liten, stor } = s, q = k.race;
  (oppning = snitt('', 'racsnitt')), (malet = snitt('', 'racsnitt')), (borden = [0, 1].map(() => snitt('', 'racsnitt')));
  const { iris } = oppning;
  banan(s);
  const delar = [dorrarna(s), andarna(s), robotarna(s), ladorna(s), stolen(s)] as ((t: number, dt: number) => void)[];
  const blatt = new Marke(vy, 'skall'), gult = new Marke(vy, 'klibb');
  let isar = 0;
  const tassar = ([['skall', UPP.liten], ['klibb', UPP.stor]] as const).map(([vem, [x, z]]) => ({ tass: new Tassplats(vy, vem, x, 0, z, 'klick'), knapp: knappover(vy, vem, x, 2.3, z, 0.6) }));
  // Märkena efter klorna på golvet. De ligger kvar en stund.
  const RIV = 48, riv = new THREE.InstancedMesh(farga(new THREE.PlaneGeometry(0.09, 0.62).rotateX(-P / 2), '#6b4326'), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }), RIV), o = new THREE.Object3D();
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < RIV; i++) riv.setMatrixAt(i, o.matrix);
  riv.frustumCulled = false;
  vy.rot.add(riv);
  const hogst = [0, 0];
  let nr = 0, sist = 0, damm = 0, vid = 0, borta = 0;
  const bort = new THREE.Vector4();
  return { rita(bild, t, dt) {
    const H = vy.v.hundar, inne = nara(vy, STOLEN.z, PARKERAD.z, 34, 20);
    riv.visible = inne;
    if (!inne) { blatt.stang(); gult.stang(); tassar.forEach((e) => (e.tass.g.visible = e.knapp.g.visible = false)); return; }
    blatt.oppna(); gult.oppna();
    delar.forEach((d) => d(t, dt));
    const star = q.fas === 'star';
    PORTAR.filter((p) => p.typ === 'bord').forEach((p, n) => borden[n].iris.value.set(q.x, q.y + 1.4, q.z + 0.4, star || q.klar ? 0 : 10 * klam((p.z - p.d + 2 - q.z) / 3.5)));
    vid = mot(vid, star || q.klar ? 0 : 8.5, q.klar ? 6 : 14, dt);
    iris.value.set(q.x, q.y + 1.4, q.z + 0.4, vid);
    // De två höga väggarna, vid starten och i mål, tunnas ut helt när de far igenom. Mitten ligger bakom väggen, annars delas den snett där hundarna är.
    const borjan = q.z > -750 && !q.klar, forbi = borjan ? !star && q.z < RACET.start + 1.4 : (q.fas === 'mal' && q.z < RACET.mal + 3.4) || (q.klar && H.some((h) => h.z > RACET.mal - 18));
    borta = mot(borta, +forbi, borjan ? 4 : 7, dt);
    bort.set(borjan ? q.x : (H[0].x + H[1].x) / 2, 1.6, (borjan ? RACET.start : RACET.mal) - 6, 26 * borta * borta);
    if (borjan) malet.iris.value.copy(bort);
    else malet.iris.value.copy(iris.value).lerp(bort.setW(26), borta);
    [liten, stor].forEach((i, n) => {
      const e = tassar[n], h = H[i], [x, z] = n ? UPP.stor : UPP.liten, visa = star && !q.pa[i] && k.tangent.fall >= 1;
      e.tass.g.visible = true;
      e.tass.rita(t, dt, visa, hypot(h.x - x, h.z - z) < 1.3);
      e.knapp.rita(t, dt, visa, hypot(h.x - x, h.z - z) < 1.3);
    });
    // Märkena följer med stolen, så att ögonen aldrig behöver leta.
    const alla = vy.film ? [] : q.tecken(), for_ = (vem: 'skall' | 'klibb') => alla.find((e) => e.vem === vem || e.vem === 'bada') ?? null, a = for_('skall'), b = for_('klibb'), ihopp = +(!!a && !!b) * 1.9;
    // Märkena glider isär när det andra kommer, och ihop igen när det har försvunnit.
    isar = blatt.borta && gult.borta ? ihopp : mot(isar, ihopp, 14, dt);
    const hopp = (e: Tecken | null, i: 0 | 1) => !!e && e.vem === 'bada' && q.har(i);
    blatt.rita(t, dt, a, q.x - isar, q.y + 4.3, q.z - 0.6, hopp(a, liten));
    gult.rita(t, dt, b, q.x + isar, q.y + 4.3, q.z - 0.6, hopp(b, stor));
    // Hundarna: den lilla håller balansen, och den stora springer, bromsar eller hukar sig på trampan.
    if (!star && q.fas !== 'klar') {
      const E = bild.hundar[liten], S = bild.hundar[stor], f = min(1, abs(q.fart) / 6.4), flyger = q.fas === 'flyger';
      E.hallning = flyger ? { luft: true, vy: 2.4 } : { ligger: 0.14 + 0.16 * abs(q.lutar[liten]), fart: 0 };
      S.hallning = flyger ? { luft: true, vy: 2 } : q.fas === 'krock' ? { skakar: klam(1 - q.tid) } : q.fas === 'tillbaka' ? { fart: 1 } : q.fas === 'mal' || q.aker ? { ligger: 0.3 + 0.12 * abs(q.lutar[stor]), fart: 0 } : q.bromsar ? { ligger: 0.42, fart: 0 } : { fart: f, knuffar: f > 0.1 };
      // Hundarna följer med stolen över kanten, se `hojd` ovan.
      const kanten = flyger && overKanten(q.z);
      [E, S].forEach((h, i) => { const p = h.f.g.position; hogst[i] = p.y = kanten ? max(p.y, hogst[i]) : p.y; });
      E.f.g.rotation.z = -q.lutar[liten] * 0.26;
      if (q.aker || q.fas === 'mal') S.f.g.rotation.z = -q.lutar[stor] * 0.24;
      const w = vy;
      if (q.bromsar && q.fart > 0.8 && q.rullat - sist > 0.3) {
        sist = q.rullat;
        const h = H[stor];
        for (const x of [-0.34, -0.2, 0.2, 0.34]) { o.scale.setScalar(1); o.position.set(h.x + x, banhojden(h.z) + 0.05, h.z + 0.3); o.rotation.set(lutning(h.z), 0, 0); o.updateMatrix(); riv.setMatrixAt(nr++ % RIV, o.matrix); }
        riv.instanceMatrix.needsUpdate = true;
        w.puff(h.x, banhojden(h.z) + 0.15, h.z + 0.2, '#e6cfae', 2, 1.6);
      }
      // Fartdamm utför.
      damm -= dt;
      if (q.fart > 7.2 && damm < 0 && !flyger) (damm = 0.09), w.puff(q.x + (slump(nr++) - 0.5) * 1.6, q.y + 0.15, q.z + 1.6, '#ffffff', 1, 1.8);
    }
    if (q.rullat < sist) sist = q.rullat;
  }, handelse(vy_, h) {
    const w = vy_.varld;
    if (!w) return;
    const stjarnor = (n: number, x: number, y: number, z: number, farger: string[]) => { for (let i = 0; i < n; i++) w.kasta(x, y, z, (slump(i) - 0.5) * 8, 3 + slump(i, 3) * 4, (slump(i, 4) - 0.5) * 6, farger[i % farger.length], 1); };
    if (h.typ === 'kontor:rackrock' || h.typ === 'kontor:racrymde') { vy_.stot(0.55); w.puff(h.x, h.y, h.z, '#ffffff', 8, 3); stjarnor(8, h.x, h.y + 0.6, h.z, ['#ffe07a', CREME]); }
    if (h.typ === 'kontor:racskrap') w.puff(h.x, h.y, h.z, CREME, 3, 1.8);
    if (h.typ === 'kontor:racland') { vy_.stot(0.5); for (const x of [-0.9, 0.9]) w.puff(h.x + x, 0.15, h.z + 0.5, '#ffffff', 6, 3); }
    if (h.typ === 'kontor:raclador') { vy_.stot(0.8); w.puff(h.x, h.y, h.z, '#e0b585', 12, 4); stjarnor(16, h.x, h.y, h.z, ['#fffdf6', '#d8a873', '#ffe07a']); }
    if (h.typ === 'kontor:racmal') stjarnor(20, h.x, 2.4, h.z, [VEMFARG.skall, VEMFARG.klibb, '#fffdf6', K.rod]);
  } };
}
