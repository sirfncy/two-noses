import * as THREE from 'three';
import { GangLage, mjukt } from '../regler/klattring';
import { iSkogen, type Skogen } from '../regler/skogen';
import { bojkurva, bojradie, type Bojtrad, type Rotvag } from '../regler/skogsbroar';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, hud, ihop, kantad, konturform, kontur, malat, pa, slump } from './former';
import { klockblommor, ledningar, loper } from './klockblomma';
import { Flytt } from './mjukstart';
import { tassmarke } from './ringar';
import { rotradie } from './rotter';
import { ihopLys, Klunga, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import { bark, BARK, fargaMed, LOV, MOSSA, ormbunke, rotform, tjocktlov, tvasidig, type G, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import { Handlingsknapp } from './symbol';
import type { Skymmare } from './sikten';
import type { Pensel, Varldsvy } from './varldsvy';

/** Vägarna över klyftorna: det smala trädet som böjer sig under den stora, och den långa roten med stocken som hänger i sina lianer. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, f: number) => a + (b - a) * f;
const BLA = '#58a9ff';

// ---------- Trädet som böjer sig ----------
/** En gren med stora löv, växer utåt längs x. Löven är vända lite mot kameran. */
function gren(l: number, n: number, antal: number): G[] {
  const krok = (t: number): P3 => [l * t, l * 0.1 * Math.sin(t * 2.4) - l * 0.12 * t * t, l * 0.05 * Math.sin(t * 5 + n)];
  const ut: G[] = [rotform([0, 0.35, 0.7, 1].map(krok), (t) => 0.062 * (1 - 0.72 * t), { n: 6, sidor: 5, mossa: 0, ton: '#8d9c9c', fro: n })];
  for (let k = 0; k < antal; k++) {
    const t = 0.26 + (k / antal) * 0.8, s = k % 2 ? 1 : -1, sist = k === antal - 1, [x, y, z] = krok(Math.min(1, t)), stor = (0.58 + slump(n, k) * 0.24) * (0.7 + 0.3 * Math.min(1, l));
    ut.push(tjocktlov(stor, LOV[(k + n) % 3], 0.2, 0.36, 4).translate(0, 0, stor * 0.46).rotateX(0.22 + slump(n, k + 9) * 0.3).rotateY(P / 2 - (sist ? 0 : s * (0.62 + slump(n, k + 4) * 0.4))).translate(x, y, z));
  }
  return ut.map((g) => g.rotateX(0.85 + slump(n, 40) * 0.3));
}
/** Hela trädet, rakt upp från origo. x är åt sidan, y längs stammen och z åt kameran, där hunden klättrar och går. Där växer inga grenar. */
export function tradform(d: Bojtrad): G {
  const L = d.langd, V = 13, N = 48, delar: G[] = [];
  delar.push(fargaMed(hud(Array.from({ length: V }, (_, j) => { const a = (j / V) * 2 * P, plan = Math.max(0, Math.cos(a)) ** 0.6; return Array.from({ length: N + 2 }, (_, i): P3 => {
    const s = i > N ? L + 0.12 : -0.3 + (i / N) * (L + 0.3), r = i > N ? 0.01 : bojradie(d, s) * (1 + (0.07 * Math.sin(a * 3 + s * 1.7) + 0.05 * Math.sin(s * 4.3 + a * 2)) * (1 - plan)) * (1 + 1.1 * Math.exp(-Math.max(0, s) * 3.2) * (1 - 0.9 * plan));
    return [Math.sin(a) * r, s, Math.cos(a) * r];
  }); })), (x, y, z, _nx, ny) => bark(x, y, z, ny, 77, '#c4d0c6', klam(0.55 - y * 0.32, 0.08), 0.3 * Math.exp(-Math.max(0, y) * 1.2))));
  // Några kvistar långt ner visar att det är ett ungt träd, och kronan sitter mest åt sidorna.
  for (const [s, sida, l] of [[2.7, 1, 0.75], [3.9, -1, 0.85], [5.3, 1, 0.95]] as const) delar.push(...gren(l, Math.round(s * 7), 4).map((g) => g.rotateZ(0.5).rotateY(sida > 0 ? 0.5 : P - 0.5).translate(0, s, -0.08)));
  // Ute i spetsen är kvistarna korta på den ena sidan: där står den lilla när trädet ligger ner.
  for (let i = 0; i < 15; i++) {
    const s = 6.9 + i * 0.53, u = i / 14, sida = i % 2 ? 1 : -1, v = 0.42 - slump(i, 61) * 0.75, l = (2.25 - 1.05 * u) * (0.85 + slump(i, 62) * 0.3) * (sida < 0 && u > 0.55 ? 0.55 : 1);
    delar.push(...gren(l, i + 70, i % 3 ? 7 : 8).map((g) => g.rotateZ(0.4 + 0.45 * u).rotateY(sida > 0 ? v : P - v).translate(sida * bojradie(d, s) * 0.7, s, -0.04)));
  }
  for (let i = 0; i < 5; i++) delar.push(...gren(1.15, i + 90, 5).map((g) => g.rotateZ(1.05).rotateY(P * 0.15 + i * 1.32).translate(0, L - 0.5 + i * 0.12, 0)));
  return ihop(delar.map((g) => kantad(g)));
}
/** Böjer en form längs trädets kurva: varje hörn har sin plats längs stammen, och följer med den. */
export class Bojd {
  private p0: Float32Array;
  private n0: Float32Array;
  private k0: Float32Array;
  private tab = new Float64Array(61 * 4);
  private S: P3;
  constructor(readonly g: G, private d: Bojtrad) {
    const { position: p, normal: n, kontur: k } = g.attributes;
    [this.p0, this.n0, this.k0] = [p, n, k].map((a) => (a.array as Float32Array).slice());
    for (const a of [p, n, k]) (a as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    this.S = [-Math.cos(d.hall), 0, Math.sin(d.hall)];
  }
  lagg(kurva: readonly (readonly [number, number, number])[]) {
    const { d, tab, p0, n0, k0, S } = this, { position: p, normal: n, kontur: k } = this.g.attributes, P1 = p.array as Float32Array, N1 = n.array as Float32Array, K1 = k.array as Float32Array, fx = Math.sin(d.hall), fz = Math.cos(d.hall), del = d.langd / 60;
    kurva.forEach(([fram, y, lut], i) => { tab[i * 4] = fram; tab[i * 4 + 1] = y; tab[i * 4 + 2] = Math.sin(lut); tab[i * 4 + 3] = Math.cos(lut); });
    for (let i = 0; i < p0.length; i += 3) {
      const q = p0[i + 1] / del, a = q <= 0 ? 0 : q >= 59 ? 59 : Math.floor(q), f = q - a, f1 = f < 0 ? 0 : f > 1 ? 1 : f, j = a * 4;
      const si = tab[j + 2] + (tab[j + 6] - tab[j + 2]) * f1, co = tab[j + 3] + (tab[j + 7] - tab[j + 3]) * f1, fram = tab[j] + (tab[j + 4] - tab[j]) * f, y = tab[j + 1] + (tab[j + 5] - tab[j + 1]) * f, u = p0[i], w = p0[i + 2];
      // Längs stammen är (sin, cos), och ut mot kameran (-cos, sin), i planet där den böjer sig.
      const ut = fram - co * w;
      P1[i] = d.rot[0] + fx * ut + S[0] * u;
      P1[i + 1] = y + si * w;
      P1[i + 2] = d.rot[1] + fz * ut + S[2] * u;
      for (const [fr, till] of [[n0, N1], [k0, K1]] as const) {
        const nx = fr[i], ny = fr[i + 1], nz = fr[i + 2], h = si * ny - co * nz;
        till[i] = fx * h + S[0] * nx;
        till[i + 1] = co * ny + si * nz;
        till[i + 2] = fz * h + S[2] * nx;
      }
    }
    p.needsUpdate = n.needsUpdate = k.needsUpdate = true;
  }
}
/** Var stammen är s meter från roten, och axlarna där: åt sidan, längs den och ut mot den som klättrar. */
function ram(d: Bojtrad, kurva: readonly (readonly [number, number, number])[], s: number) {
  const q = klam(s / d.langd) * 60, n = Math.min(59, Math.floor(q)), f = q - n, [fram, y, lut] = [0, 1, 2].map((k) => kurva[n][k] + (kurva[n + 1][k] - kurva[n][k]) * f), fx = Math.sin(d.hall), fz = Math.cos(d.hall), si = Math.sin(lut), co = Math.cos(lut);
  return { c: new THREE.Vector3(d.rot[0] + fx * fram, y, d.rot[1] + fz * fram), S: new THREE.Vector3(-fz, 0, fx), T: new THREE.Vector3(fx * si, co, fz * si), N: new THREE.Vector3(-fx * co, si, -fz * co), r: bojradie(d, s) };
}

/** Så långt åt sidan om sin plats som klockorna under den långa roten hänger. */
export const HANGER = [0, 0, 0.85];
/** Kronan när trädet ligger ner: runda klungor av löv på båda sidor om stammen, så att ett titthål kan öppnas i dem (`skogssikt.ts`). */
export function liggandeKronan(d: Bojtrad): Skymmare[] {
  const nere = bojkurva(d, 1);
  return Array.from({ length: 9 }, (_, i) => 7.4 + i * 0.85).flatMap((l) => { const { c, S } = ram(d, nere, l); return [-1, 1].map((k) => ({ x: c.x + S.x * k * 0.95, z: c.z + S.z * k * 0.95, r: 0.95, botten: Math.max(0, c.y - 0.9), topp: c.y + 0.55 })); });
}

function bojtradet(vy: Varldsvy, ljus: Sken, s: Skogen, klump: G, { stort, smatt }: Pensel) {
  const { boj } = s, { d } = boj, [rx, rz] = d.rot, form = new Bojd(tradform(d), d), g = new THREE.Group(), m = new THREE.Mesh(form.g, malat);
  m.castShadow = m.receiveShadow = true;
  g.add(m, new THREE.Mesh(form.g, kontur(0.04)));
  g.traverse((q) => (q.frustumCulled = false));
  vy.rot.add(g);
  vy.bitar.push({ g, z: rz - 7, d: 16 });
  // Trädet står på sina rötter, som håller emot på baksidan.
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * P + 0.3, l = 1 + slump(i, 50) * 0.7, bak = Math.cos(a - d.hall) < -0.3 ? 0.55 : 1; stort(rz, rotform([[0.12, 0.42], [0.42, 0.2], [0.8, 0.07], [l + 0.2, -0.16]].map(([u, y], k): P3 => [rx + Math.sin(a + k * 0.12) * u, y * bak, rz + Math.cos(a + k * 0.12) * u]), (t) => 0.13 - 0.09 * t, { n: 8, sidor: 6, fro: i + 120, mossa: 0.4 })); }
  for (const [x, z, h] of [[0.75, 0.15, 0.6], [-0.7, -0.3, 0.5]] as const) smatt(rz, tvasidig(ormbunke(h, x * 9 + 40, 6)).translate(rx + x, 0, rz + z));

  // ---------- Bärnstenen i barken ----------
  const grepp = d.langs.slice(0, -1).map((l) => l + 0.82), platser: Plats[] = grepp.map(() => ({ x: rx, y: 0, z: rz, s: 1, vaken: 0, q: new THREE.Quaternion() })), klumpar = new Klunga(vy, klump, platser, 0.045, { skugga: true }), nyss = grepp.map(() => 9);
  const kallor = grepp.map(() => ljus.ny({ x: rx, y: 1, z: rz, r: 1, gloria: 1.15, farg: '#ffb52e', lampa: 2.2 })), bas = new THREE.Matrix4();

  // ---------- Rötterna på andra sidan ----------
  const RING = 16, FAST = [[11.7, 1, 0.1], [12.15, -1, 0.085], [14.1, 1, 0.08], [14.5, -1, 0.09], [12.6, 1, 0.06], [13.3, -1, 0.07]] as const, nere = bojkurva(d, 1), ton = ['#9fb0a6', '#7f938a', MOSSA[1]].map((f) => new THREE.Color(f));
  const rotter = new Strangar(vy, FAST.length, RING, 7, (k, i, j) => ton[slump(k * 31 + i, j) < 0.22 ? 2 : (i + k) % 3 ? 0 : 1], { kant: 0.03 });
  const vila: P3[][] = [], haller: P3[][] = [];
  for (const [k, [ls, sida, r]] of FAST.entries()) {
    const { c, S, T, N, r: tjock } = ram(d, nere, ls), ut = tjock + r * 0.8, fot = c.clone().addScaledVector(S, sida * (0.95 + 0.12 * k)).setY(-0.14), v = new THREE.Vector3();
    // Som en hand som väntar: upp ur marken och inrullad i spetsen.
    vila.push(Array.from({ length: RING }, (_, i): P3 => { const t = i / (RING - 1), h = 1.15 + 0.12 * k, a = klam((t - 0.45) / 0.55) * 4.6, rulle = 0.3 * (1 - 0.55 * klam((t - 0.45) / 0.55)); return t < 0.45 ? [fot.x + S.x * sida * 0.16 * Math.sin(t * 5), fot.y + (h * t) / 0.45, fot.z + S.z * sida * 0.16 * Math.sin(t * 5)] : [fot.x + S.x * sida * (0.16 * Math.sin(2.25) + 0.3 - rulle * Math.cos(a)), fot.y + h + rulle * Math.sin(a), fot.z + S.z * sida * (0.16 * Math.sin(2.25) + 0.3 - rulle * Math.cos(a))]; }));
    haller.push(Array.from({ length: RING }, (_, i): P3 => {
      const t = i / (RING - 1), a = -0.55 + klam((t - 0.26) / 0.74) * 5;
      v.copy(c).addScaledVector(S, sida * Math.cos(a) * ut).addScaledVector(N, Math.sin(a) * ut).addScaledVector(T, -0.12 + 0.34 * t);
      const f = mjukt(t / 0.26);
      return [mix(fot.x, v.x, f), mix(fot.y, v.y, t < 0.26 ? f : 1), mix(fot.z, v.z, f)];
    }));
  }
  // Den sista ligger framme på marken med en blå knopp i spetsen. När den lilla har bitit i den far den tillbaka och snor sig som de andra.
  const FRAMME = FAST.length - 1, [tx, tz] = d.tipp;
  vila[FRAMME] = mjukVag([[d.rotter[0] + 0.1, -0.2, d.rotter[1] - 0.15], [d.rotter[0] - 0.15, 0.12, d.rotter[1] - 0.12], [mix(d.rotter[0], tx, 0.6), 0.07, tz - 0.22], [tx + 0.14, 0.12, tz - 0.05], [tx, 0.34, tz]], RING).map(([x, y, z]): P3 => [x, y, z]);
  const spets: Plats[] = [{ x: tx, y: 0.34, z: tz, s: 1, vaken: 0 }], spetsen = new Klunga(vy, knoppform(), spets, 0.03);
  const kalla = ljus.ny({ x: d.rotter[0], y: 0.7, z: d.rotter[1], golv: 0.01, r: 2.4, gloria: 1.3, bak: true, farg: BLA, lampa: 3 }), ring = vy.ring(0.8, 'skall', 'klick', d.tipp[0], 0.05, d.tipp[1]), hall = new Handlingsknapp('klibb', 0.7);
  // Det som flyttar sig läggs aldrig med `lagg`: då tror bilden att det står där det lades, och visar det när hundarna är där.
  vy.rot.add(hall.g);

  let sist = -9, vink = 0, tag = +boj.klar, vind = 0;
  vy.uppdatera.push((t, dt) => {
    const e = vy.v.hundar[vy.v.med('skall')], k = vy.v.hundar[vy.v.med('klibb')], z = (e.z + k.z) / 2;
    if (rz - 13 > z + 26 || rz < z - 66) return;
    // Trädet vajar när det är ledigt. När någon håller i det är det tyngden som bestämmer, och i toppen darrar det av att hållas nere.
    vind += ((boj.fas || boj.landat ? 0 : 1) - vind) * Math.min(1, dt * 3);
    const b = boj.b + vind * (0.01 + 0.012 * Math.sin(t * 1.1)) + (boj.landat && !boj.klar ? -0.003 + 0.003 * Math.sin(t * 23) : 0), kurva = bojkurva(d, b);
    if (Math.abs(b - sist) > 1e-5) form.lagg(kurva), (sist = b);
    platser.forEach((q, n) => {
      const { c, S, T, N, r } = ram(d, kurva, grepp[n]), tand = boj.lyst(n) && !boj.klar, fore = q.vaken;
      nyss[n] = tand && fore < 0.2 ? 0 : nyss[n] + dt;
      q.vaken += ((tand ? (n ? 0.95 : 0.7) + 0.08 * Math.sin(t * 3 + n) : 0) - q.vaken) * Math.min(1, dt * (tand ? 14 : 5));
      q.s = 0.86 * (1 + 0.35 * Math.exp(-nyss[n] * 5) * Math.cos(nyss[n] * 18));
      q.q!.setFromRotationMatrix(bas.makeBasis(S, T, N));
      c.addScaledVector(N, r * 0.86);
      Object.assign(q, { x: c.x, y: c.y, z: c.z });
      Object.assign(kallor[n], { x: c.x + N.x * 0.4, y: c.y, z: c.z + N.z * 0.4, styrka: q.vaken * 0.36 });
    });
    klumpar.rita(z);
    // ---------- Rötterna vaknar, sträcker sig och snor sig runt kronan ----------
    vink += ((boj.vakna > 0 || boj.landat ? 1 : 0) - vink) * Math.min(1, dt * 5);
    tag = boj.klar ? 1 : boj.griper;
    FAST.forEach(([, sida, r], n) => {
      const p = vila[n].map((q, i): P3 => {
        const u = i / (RING - 1), f = mjukt(klam(tag * 2.1 - u * 0.75 - n * 0.07)), lugn = n === FRAMME ? 0.15 : 1, vaj = (0.05 + 0.13 * vink) * lugn * u * u * Math.sin(t * (1.3 + 3.2 * vink) + n * 1.4 - u * 2), upp = 0.35 * vink * lugn * u * (1 - f), h = haller[n][i];
        return [mix(q[0] + vaj - sida * upp * 0.7, h[0], f), mix(q[1] + upp, h[1], f) + Math.sin(f * P) * 0.35 * u, mix(q[2] + vaj * 0.6, h[2], f)];
      });
      rotter.satt(n, p, (i) => r * 1.25 * (1 - 0.72 * (i / (RING - 1)) ** 1.3));
      if (n === FRAMME) [spets[0].x, spets[0].y, spets[0].z] = p[RING - 1];
    });
    rotter.klart();
    const nara = Math.hypot(e.x - d.tipp[0], e.z - d.tipp[1]) < 1.7, vantar = boj.landat && !boj.klar && boj.vakna <= 0 && !vy.film;
    ring.rita(t, dt, { visa: vantar, nara });
    Object.assign(spets[0], { s: 1 + (vantar && nara ? 0.14 * Math.sin(t * 7) : 0), rull: vantar ? 0.12 * Math.sin(t * 5) : 0 });
    spets[0].vaken += ((boj.klar ? 0.35 : vantar ? 1.1 : 0.45) - spets[0].vaken) * Math.min(1, dt * 6);
    spetsen.rita(z);
    kalla.styrka += ((boj.klar ? 0.1 : boj.vakna > 0 ? 0.5 : vantar ? 0.22 + 0.08 * Math.sin(t * 3) : 0.1) - kalla.styrka) * Math.min(1, dt * 6);
    // Där ute gäller det att hålla i sig.
    const { c, N } = ram(d, kurva, boj.langs());
    hall.g.position.set(c.x + N.x * 1.4, c.y + N.y * 1.4 + 0.9, c.z + N.z * 1.4);
    hall.rita(t, dt, boj.ute && !boj.vill && !boj.klar, true);
  });
}

// ---------- Den långa roten ----------
/** Ett sovande blad: ett stort hjärta på en tjock stjälk. Växer uppåt från origo och har ansiktet mot z. */
function sovblad(): G {
  const l = 1.12, blad = tjocktlov(l, '#3f9c7c', 0.2, 0.46, 9), p = blad.attributes.position;
  // Brett nertill och spetsigt upptill, med en vågig kant.
  for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / l + 0.5; p.setX(i, p.getX(i) * (1.25 - 0.5 * t + 0.06 * Math.sin(t * 19))); }
  blad.computeVertexNormals();
  return ihopLys([
    lys(blad.rotateX(-P / 2).translate(0, 0.16 + l / 2, 0), 0.42), lys(rotform([[0, -0.1, 0], [0, 0.35, -0.035], [0, 0.8, -0.035], [0, 1.18, 0]], (t) => 0.055 * (1 - 0.7 * t), { n: 8, sidor: 6, ton: '#a8e6c0', mossa: 0 }), 0.8),
  ]);
}
/** En blå knopp med fem blad, lika stor som en nos. Den sitter i änden av allt som den lilla ska bita i. */
export const knoppform = (): G => ihopLys([lys(boll(0.12, (_x, y) => (y > 0.03 ? '#9fd0ff' : BLA), 12).scale(1, 1.2, 1), 1.4), ...[0, 1, 2, 3, 4].map((k) => lys(tjocktlov(0.24, k % 2 ? '#3f8fe8' : '#6fb6ff', 0.3, 0.42, 4).rotateX(0.7).translate(0, 0.05, 0.13).rotateY(k * 1.257), 0.9))]);
/** En knut: lianen flera varv om sig själv, med en sovande blå knopp mitt i. */
function knutform(): G {
  const varv = (r: number, y: number, v: number, n: number) => rotform(Array.from({ length: 9 }, (_, i): P3 => { const a = (i / 8) * 2 * P; return [Math.sin(a) * r, y + 0.05 * Math.sin(a + n), Math.cos(a) * r * 0.8]; }), () => 0.085, { n: 16, sidor: 7, ton: '#9a8a63', mossa: 0.25, fro: n }).rotateZ(v);
  return ihopLys([varv(0.17, 0.1, 0.35, 3), varv(0.2, -0.04, -0.3, 5), varv(0.16, -0.16, 0.2, 8),
    lys(boll(0.17, (_x, y) => (y > 0.05 ? '#9fd0ff' : BLA), 12).scale(1, 1.25, 1).translate(0.02, 0, 0.17), 1.15), ...[0, 1, 2, 3, 4].map((k) => lys(pa(tjocktlov(0.3, k % 2 ? '#3f8fe8' : '#6fb6ff', 0.3, 0.42, 4), Math.sin(k * 1.257) * 0.13, Math.cos(k * 1.257) * 0.13, 0.17, [0, 0, -k * 1.257]).rotateX(0), 0.9))]);
}

/** Rotens ram s meter ut, när den hänger still: ovansidan, åt höger, uppåt och framåt. */
function ramen(stilla: GangLage, u: number) {
  const q = stilla.punkt(u), sh = Math.sin(q.hall), ch = Math.cos(q.hall), sl = Math.sin(q.lut), cl = Math.cos(q.lut);
  return { p: new THREE.Vector3(q.x, q.y, q.z), S: new THREE.Vector3(-ch, 0, sh), N: new THREE.Vector3(-sh * sl, cl, -ch * sl), T: new THREE.Vector3(sh * cl, sl, ch * cl), r: rotradie(u, stilla.langd) };
}
/** Själva roten: ovansidan är exakt där tassarna går. hur är hur långt ut varje hörn sitter, så att spetsen kan gunga. */
export function langrot(d: Rotvag): { g: G; hur: number[] } {
  const stilla = new GangLage(d.gang), L = stilla.langd;
  const V = 14, N = 84, ut: G[] = [], hur: number[] = [], dela = (g: G, u: (x: number, z: number) => number) => { const k = kantad(g), p = k.attributes.position; for (let i = 0; i < p.count; i++) hur.push(u(p.getX(i), p.getZ(i))); ut.push(k); }, langs = (x: number, z: number) => stilla.vid(x, z)[0];
  dela(fargaMed(hud(Array.from({ length: V }, (_, j) => { const a = (j / V) * 2 * P, topp = klam((Math.cos(a) - 0.35) / 0.4); return Array.from({ length: N + 3 }, (_, i): P3 => {
    const u = -1.6 + (Math.min(N + 1, i) / (N + 1)) * (L + 1.75), { p, S, N: upp, T, r } = ramen(stilla, klam(u, 0, L)), R = i > N + 1 ? 0.01 : r * (u > L - 0.5 ? 1 - 0.55 * klam((u - L + 0.5) / 0.65) : 1), knol = 1 + (0.09 * Math.sin(a * 3 + u * 1.3) + 0.06 * Math.sin(u * 3.7 + a * 2) + 0.05 * Math.sin(u * 7.1 + a)) * (1 - topp), c = p.clone().addScaledVector(upp, -r).addScaledVector(T, u < 0 ? u : Math.max(0, u - L));
    if (u < 0) c.y += u * 0.62;
    return c.addScaledVector(upp, Math.cos(a) * R * knol).addScaledVector(S, Math.sin(a) * R * knol).toArray() as P3;
  }); })), (x, y, z, _nx, ny) => bark(x, y, z, ny, 12, BARK, ny > 0.6 ? 0.3 : 0.42)), langs);
  // Mossan sitter på sidorna, så att gången i mitten syns som en stig. Smårötter hänger under.
  for (let i = 0; i < 11; i++) { const u = 0.8 + i * 1.35 + slump(i, 71) * 0.7, sida = slump(i, 70) < 0.5 ? 1 : -1; if (u > L - 5) break; const { p, S, N: upp, r } = ramen(stilla, u), c = p.clone().addScaledVector(upp, -r + r * 0.62).addScaledVector(S, sida * r * 0.72); dela(pa(boll(0.2 + slump(i, 72) * 0.12, (_x, y) => (y > 0.08 ? '#7fc4a0' : MOSSA[1]), 9), c.x, c.y, c.z, [0, Math.atan2(S.x, S.z) + P / 2, 0], [0.62, 0.55, 1.7]), langs); }
  for (let i = 0; i < 9; i++) { const u = 2.2 + i * 2.3 + slump(i, 73), sida = i % 2 ? 1 : -1; if (u > L - 0.5) break; const { p, S, r } = ramen(stilla, u), x = p.x + S.x * sida * r * 0.5, z = p.z + S.z * sida * r * 0.5, h = 0.5 + slump(i, 74) * 0.9, y = p.y - r * 1.8; dela(rotform([[x, y + 0.2, z], [x + 0.08, y - h * 0.5, z + 0.05], [x - 0.05, y - h, z]], (t) => 0.06 - 0.045 * t, { n: 6, sidor: 5, fro: i + 60 }), langs); }
  return { g: ihop(ut), hur };
}
/** Stocken: torr och spetsig i båda ändarna, med ovansidan där tassarna går. */
const stockradie = (u: number, M: number) => 0.13 + 0.31 * mjukt(klam(Math.min(u, M - u) / 1.5));
export function stockform(d: Rotvag): G {
  const linje = new GangLage(d.stock), M = linje.langd;
  const [x0, , z0] = d.stock.linje[0], [x1, , z1] = d.stock.linje.at(-1)!, l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, stockr = (u: number) => stockradie(u, M), W = 13, K = 40, sdel: G[] = [];
  sdel.push(fargaMed(hud(Array.from({ length: W }, (_, j) => { const a = (j / W) * 2 * P, topp = klam((Math.cos(a) - 0.35) / 0.4); return Array.from({ length: K + 3 }, (_, i): P3 => {
    const u = -0.32 + (klam(i - 1, 0, K) / K) * (M + 0.64), q = linje.punkt(u), v = Math.max(-u, u - M, 0), r = i === 0 || i === K + 2 ? 0.01 : stockr(u) * (1 - v * 0.9) * (1 + (0.08 * Math.sin(a * 3 + u * 1.9) + 0.06 * Math.sin(u * 5.3 + a * 2)) * (1 - topp)), x = q.x + dx * (u < 0 ? u : Math.max(0, u - M)), z = q.z + dz * (u < 0 ? u : Math.max(0, u - M)), y = q.y - stockr(u) - v * 0.12;
    return [x - dz * Math.sin(a) * r, y + Math.cos(a) * r, z + dx * Math.sin(a) * r];
  }); })), (x, y, z, _nx, ny) => { const u = (x - x0) * dx + (z - z0) * dz; return u < 0.5 || u > M - 0.5 ? (slump(Math.round(x * 9), Math.round(y * 9)) < 0.4 ? '#e6cfa3' : '#cfb083') : bark(x, y, z, ny, 91, '#b3a894', 0.3); }));
  // Avbrutna grenar och svampar som växer på veden, bara på sidorna.
  for (const [u, sida, l] of [[2.9, 1, 0.55], [5.2, -1, 0.7], [8.4, 1, 0.6], [10.9, -1, 0.5], [13.6, 1, 0.45]] as const) { const q = linje.punkt(u), sx = -dz * sida, sz = dx * sida, y = q.y - 0.4; sdel.push(rotform([[q.x + sx * 0.25, y, q.z + sz * 0.25], [q.x + sx * (0.4 + l * 0.5), y + 0.16, q.z + sz * (0.4 + l * 0.5) + dz * 0.1], [q.x + sx * (0.4 + l), y + 0.36, q.z + sz * (0.4 + l) + dz * 0.2]], (t) => 0.1 - 0.05 * t, { n: 6, sidor: 6, ton: '#b3a894', fro: u * 9, mossa: 0.1 })); }
  for (const [u, sida, r] of [[3.9, -1, 0.24], [4.3, -1, 0.17], [7, 1, 0.26], [9.7, -1, 0.2], [12, 1, 0.22]] as const) { const q = linje.punkt(u); sdel.push(pa(boll(r, (_x, y) => (y > 0.02 ? '#d9b48c' : '#fff1d8'), 12), q.x - dz * sida * 0.4, q.y - 0.32, q.z + dx * sida * 0.4, [0, 0, 0], [1.2, 0.4, 1.2])); }
  return ihop(sdel.map((q) => kantad(q)));
}

function rotvagen(vy: Varldsvy, ljus: Sken, s: Skogen, { stort }: Pensel) {
  const { rot } = s, { d } = rot, stilla = new GangLage(d.gang), L = stilla.langd, linje = new GangLage(d.stock), M = linje.langd;

  const { g: form, hur } = langrot(d), pos = form.attributes.position as THREE.BufferAttribute, y0 = (pos.array as Float32Array).slice(), ned = Float32Array.from(hur, (u) => rot.form(u) * d.gunga.ned), g = new THREE.Group(), m = new THREE.Mesh(form, malat);
  pos.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = m.receiveShadow = true;
  g.add(m, new THREE.Mesh(form, kontur(0.05)));
  g.traverse((q) => (q.frustumCulled = false));
  vy.rot.add(g);
  vy.bitar.push({ g, z: -166, d: 18 });

  // ---------- Små svampar längs kanten: de lyser så långt som vägen är öppen ----------
  const sma: (Plats & { u: number; y0: number })[] = [];
  for (let i = 0; ; i++) { const u = 0.7 + i * 0.62, sida = i % 2 ? 1 : -1; if (u > L - 0.5) break; const { p, S, N: upp, r } = ramen(stilla, u), c = p.clone().addScaledVector(upp, -r * 0.36).addScaledVector(S, sida * r * 0.8); sma.push({ x: c.x, y: c.y, z: c.z, y0: c.y, u, s: 0.8 + slump(i, 75) * 0.5, vrid: i, rull: -sida * S.x * 0.75, luta: sida * S.z * 0.75, vaken: 0 }); }
  const smasvamp = ihopLys([lys(pa(boll(0.115, (_x, y) => (y > 0.03 ? '#4ff0dc' : '#d4fff8'), 9), 0, 0.15, 0, [0, 0, 0], [1.15, 0.7, 1.15]), 1), lys(rotform([[0, -0.08, 0], [0.01, 0.05, 0], [0, 0.13, 0]], () => 0.035, { n: 4, sidor: 5, ton: '#fff2df', mossa: 0 }), 0.6)]), svampar = new Klunga(vy, smasvamp, sma, 0.022);

  // ---------- Bladen som sover tvärs över ----------
  const BLAD = [[-1, -0.3, 0.42, 1], [1, -0.05, 0.36, 1.06], [-1, 0.2, 0.3, 0.92], [1, 0.38, 0.46, 0.9]] as const, blad = d.hinder.flatMap((q, n) => { const r = ramen(stilla, q.s); return BLAD.map(([sida, fram, in_, s_], k) => ({ n, sida, in_, ...r, bas: r.p.clone().addScaledVector(r.S, sida * r.r * 0.86).addScaledVector(r.N, -r.r * 0.36).addScaledVector(r.T, fram), k, s_ })); });
  const bplatser: Plats[] = blad.map((b) => ({ x: b.bas.x, y: b.bas.y, z: b.bas.z, s: b.s_, vaken: 0, q: new THREE.Quaternion() })), bladen = new Klunga(vy, sovblad(), bplatser, 0.03), oppna = rot.vikt.slice(), fart = oppna.map(() => 0);
  const Q = new THREE.Matrix4(), upp = new THREE.Vector3(), hoger = new THREE.Vector3(), fram = new THREE.Vector3();
  // Klockorna hänger ner från bladen, och ljuset springer upp genom stjälken när den lilla skäller.
  const klocka = d.hinder.map((q, n) => { const r = ramen(stilla, q.s); return { x: q.under[0], z: q.under[1], mot: HANGER[n], upp: r.p.clone().addScaledVector(r.S, r.r * 0.8 * Math.sign(r.S.z || 1)).addScaledVector(r.N, -r.r * 0.9) }; });
  const vantar = (n: number) => { const a = rot.gang.pa[vy.v.med('klibb')], forsta = d.hinder.findIndex((q, m_) => rot.vikt[m_] < 0.5 && (!a || a.s < q.s)); return !rot.klar && !vy.film && n === forsta && (!!rot.klatt.fas || !!a); };
  klockblommor(vy, ljus, klocka.map((q, n) => ({ x: q.x, z: q.z, hanger: true, mot: q.mot, oppen: () => rot.vikt[n], vantar: () => vantar(n), nara: 4 })));
  const sedan = d.hinder.map(() => 9);
  ledningar(vy, klocka.map((q, n) => ({ p: [[q.x + q.mot, 1.6, q.z + 0.03], [q.x + q.mot + 0.05, 2.4, q.z + 0.05], [mix(q.x + q.mot, q.upp.x, 0.6) - 0.06, 3.6, mix(q.z, q.upp.z, 0.6)], [q.upp.x, q.upp.y, q.upp.z], [q.upp.x, q.upp.y + 0.35, q.upp.z]] as P3[], r: 0.05, farg: '#7fae9c', hur: (u: number) => (rot.vikt[n] > 0.02 || sedan[n] < 1 ? loper(u, sedan[n] * 4) : 0.12) })));

  // ---------- Stocken ----------
  const [x0, , z0] = d.stock.linje[0], [x1, , z1] = d.stock.linje.at(-1)!, l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, stockr = (u: number) => stockradie(u, M);
  const stock = new THREE.Group(), sform = stockform(d), sm = new THREE.Mesh(sform, malat);
  sm.castShadow = sm.receiveShadow = true;
  stock.add(sm, new THREE.Mesh(sform, kontur(0.045)));
  stock.traverse((q) => (q.frustumCulled = false));
  stock.matrixAutoUpdate = false;
  vy.rot.add(stock);
  vy.bitar.push({ g: stock, z: (z0 + z1) / 2, d: l0 + 2 });

  // ---------- Lianerna: ett varv runt roten, ner och under stocken och upp igen ----------
  const RING = 34, KNUT = 11, H = new THREE.Vector3(-dz, 0, dx).multiplyScalar(-dz > 0 ? 1 : -1), liana = [new THREE.Color('#6fae7c'), new THREE.Color('#4f8f6a')], repen = new Strangar(vy, d.lianer.length, RING, 6, (_k, i, j) => liana[(i + (j >> 1)) % 3 ? 0 : 1], { kant: 0.026 });
  const lianer = d.lianer.map((q, n) => ({ ...q, rot: ramen(stilla, rot.fasten[n]), form: rot.form(rot.fasten[n]), slapp: rot.loss[n] ? 9 : 0, spann: 0 })), kplatser: Plats[] = lianer.map(() => ({ x: 0, y: 0, z: z0, s: 1, vaken: 0 })), knutar = new Klunga(vy, knutform(), kplatser, 0.03);
  // Från varje knut hänger en lös ände med en blå knopp. Så länge lianen är spänd hänger den utom räckhåll, och när den slaknar svänger den in till den lilla.
  const SVANS = 12, svansar = new Strangar(vy, lianer.length, SVANS, 6, (_k, i, j) => liana[(i + (j >> 1)) % 3 ? 0 : 1], { kant: 0.024 }), knoppar: Plats[] = lianer.map(() => ({ x: 0, y: 0, z: z0, s: 1, vaken: 0 })), knoppen = new Klunga(vy, knoppform(), knoppar, 0.028), ner = lianer.map(() => 0), nfart = lianer.map(() => 0);
  const kkallor = lianer.map(() => ljus.ny({ x: 0, y: 0, z: z0, r: 1, gloria: 1, farg: BLA, lampa: 2 })), kring = vy.ring(0.95, 'skall', 'klick', 0, 0.05, z0), skall = new Handlingsknapp('skall', 0.7), hopp = new Handlingsknapp('klibb', 0.7), tass = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('klibb', 1.35), 0.9), 1), lysmalat), 0, 0, z0), blatass = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('skall', 1.6), 0.9), 1), lysmalat), 0, 0, z0);
  vy.rot.add(skall.g, hopp.g);
  // Lövhögen och marken där den stora landar hör till lövhögarna. Under stockens ändar ligger det mossa.
  for (const [x, z] of [[x0, z0], [x1, z1]] as const) for (let i = 0; i < 3; i++) stort(z, pa(boll(0.3 + slump(i, x) * 0.12, (_x, y) => (y > 0.1 ? '#7cc4a2' : MOSSA[1]), 10), x + H.x * (i - 1) * 0.75, 0.02, z + H.z * (i - 1) * 0.75 + (z === z0 ? 0.35 : -0.35), [0, i, 0], [1.4, 0.45, 1.1]));

  let forraDopp = -9;
  const lage = new THREE.Vector3(), mark = new THREE.Vector3(), gulmark = new THREE.Vector3(), gulplats = new Flytt(), blaplats = new Flytt(9);
  vy.uppdatera.push((t, dt) => {
    const e = vy.v.hundar[vy.v.med('skall')], k = vy.v.hundar[vy.v.med('klibb')], z = (e.z + k.z) / 2, i = vy.v.med('klibb'), a = rot.gang.pa[i], tur = rot.tur;
    if (z0 - 16 > z + 26 || z0 < z - 66) return;
    const vind = rot.klar ? 0 : 0.012 * Math.sin(t * 0.9), dopp = rot.dopp + vind, { nara, borta } = rot;
    if (Math.abs(dopp - forraDopp) > 1e-4) {
      forraDopp = dopp;
      const p = pos.array as Float32Array;
      for (let n = 0; n < ned.length; n++) if (ned[n]) p[n * 3 + 1] = y0[n * 3 + 1] - ned[n] * dopp;
      pos.needsUpdate = true;
      for (const q of sma) q.y = q.y0 - rot.form(q.u) * dopp * d.gunga.ned;
    }
    for (const q of sma) q.vaken += ((rot.klar || q.u < Math.min(rot.gang.tak + 0.6, d.hinder.at(-1)!.s) || rot.vikt.at(-1)! > 0.5 ? 0.9 + 0.1 * Math.sin(t * 2 + q.u) : 0.12) - q.vaken) * Math.min(1, dt * 5);
    svampar.rita(z);
    // ---------- Bladen: fäller sig utåt, med lite översläng ----------
    d.hinder.forEach((_, n) => {
      fart[n] += ((rot.vikt[n] - oppna[n]) * 150 - fart[n] * 13) * dt;
      oppna[n] += fart[n] * dt;
      sedan[n] = rot.kvar[n] > 0 ? sedan[n] + dt : 0;
    });
    const mot = a && rot.gang.tak < Infinity && a.s > rot.gang.tak - 0.1 ? 1 : 0;
    blad.forEach((b, n) => {
      const o = oppna[b.n], sover = 0.04 * Math.sin(t * 1.3 + b.k * 0.8) * (1 - o), ruskar = mot * (1 - o) * 0.05 * Math.sin(t * 19 + b.k), v = mix(b.in_, -1.9 - 0.16 * b.k, o) + sover + ruskar, p = bplatser[n];
      upp.copy(b.N).multiplyScalar(Math.cos(v)).addScaledVector(b.S, -b.sida * Math.sin(v));
      fram.copy(b.T).multiplyScalar(-1);
      hoger.crossVectors(upp, fram);
      p.q!.setFromRotationMatrix(Q.makeBasis(hoger, upp, fram));
      p.y = b.bas.y - rot.form(d.hinder[b.n].s) * dopp * d.gunga.ned;
      p.vaken = 0.25 + 0.75 * klam(o);
    });
    bladen.rita(z);
    // ---------- Stocken följer med i den ena änden och sedan i den andra ----------
    const lut = (borta - nara) / l0, gung = rot.stock.oppen ? 0 : 0.035 * Math.sin(t * 1.15);
    // y växer med avståndet från den närmaste änden. Resten står still.
    stock.matrix.set(1, 0, 0, gung, dx * lut, 1, dz * lut, nara - (x0 * dx + z0 * dz) * lut, 0, 0, 1, gung * 0.4, 0, 0, 0, 1);
    stock.matrixWorldNeedsUpdate = true;
    lianer.forEach((q, n) => {
      q.slapp = rot.loss[n] ? q.slapp + dt : 0;
      const m_ = linje.punkt(q.s), r = stockr(q.s) + 0.05, hojd = nara * (1 - q.s / M) + borta * (q.s / M), sy = m_.y - stockr(q.s) + hojd, topp = q.rot.p.y - q.form * dopp * d.gunga.ned, R = q.rot.r + 0.04, rx = q.rot.p.x, rz = q.rot.p.z, stracka = topp - R - sy;
      if (!rot.loss[n]) q.spann = Math.max(q.spann, stracka);
      // Är det kortare än lianen är lång hänger den i en båge.
      const slak = Math.sqrt(Math.max(0, q.spann - stracka) * Math.max(0.2, q.spann)) * 0.62, los = mjukt(q.slapp / 0.5), sving = Math.sin(q.slapp * 5.2) * Math.exp(-q.slapp * 0.9) * 0.5 + 0.05 * Math.sin(t * 1.2 + n);
      const punkt = (j: number): P3 => {
        const u = j / (RING - 1), sida = u < 0.5 ? 1 : -1, v = u < 0.5 ? u * 2 : (1 - u) * 2;
        // v: 0 överst på roten, 0.22 vid dess sida, 0.78 vid stockens sida och 1 under den.
        let ut_: number, y: number, cx: number, cz: number;
        if (v < 0.22) { const w = (v / 0.22) * P * 0.5; (ut_ = Math.sin(w) * R), (y = topp - R + Math.cos(w) * R), (cx = rx), (cz = rz); }
        else if (v > 0.78) { const w = ((v - 0.78) / 0.22) * P * 0.5; (ut_ = Math.cos(w) * r), (y = sy - Math.sin(w) * r), (cx = m_.x + gung), (cz = m_.z); }
        else { const w = (v - 0.22) / 0.56; (ut_ = mix(R, r, w) + Math.sin(w * P) * slak), (y = mix(topp - R, sy, w) - Math.sin(w * P) * slak * 0.4), (cx = mix(rx, m_.x + gung, w)), (cz = mix(rz, m_.z, w)); }
        const hel: P3 = [cx + H.x * ut_ * sida, y, cz + H.z * ut_ * sida];
        if (los <= 0) return hel;
        // Lös: den korta delen hänger rakt ner från roten, och den långa drar sig undan runt stocken och blir hängande på andra sidan.
        const kort = j <= KNUT, w = kort ? Math.max(0, v - 0.22) * 3.4 : Math.max(0, (RING - 1 - j) / (RING - 1 - KNUT) - 0.12) * 3.3, los_: P3 = v < 0.22 ? hel : [rx + H.x * R * (kort ? 1 : -1) + sving * w * 0.35, topp - R - w, rz + H.z * R * (kort ? 1 : -1) + sving * w * 0.15];
        return [mix(hel[0], los_[0], los), mix(hel[1], los_[1], los), mix(hel[2], los_[2], los)];
      };
      const p = Array.from({ length: RING }, (_, j) => punkt(j));
      repen.satt(n, p, (j) => (los > 0 && (j === KNUT || j === KNUT + 1) ? 0.012 : 0.062));
      const [kx, ky, kz] = p[KNUT], ar = n === tur, redo = ar && rot.slak > 0, q_ = kplatser[n];
      // Knuten på tur lyser. När lianen är slak spritter den, och när den har gått upp hänger knoppen öppen på repet.
      Object.assign(q_, { x: kx, y: ky, z: kz, s: (rot.loss[n] ? 0.62 : 1) * (1 + (redo ? 0.16 * Math.sin(t * 16) : 0)), vrid: Math.atan2(H.x, H.z), rull: redo ? 0.12 * Math.sin(t * 21) : 0 });
      q_.vaken += ((rot.loss[n] ? 0.35 : redo ? 1.25 : ar ? 0.55 + 0.12 * Math.sin(t * 3) : 0.22) - q_.vaken) * Math.min(1, dt * 12);
      Object.assign(kkallor[n], { x: kx + H.x * 0.2, y: ky, z: kz + H.z * 0.2, styrka: q_.vaken * 0.5 });
      // Den lösa änden.
      nfart[n] += ((+redo - ner[n]) * 420 - nfart[n] * 26) * Math.min(dt, 0.03);
      ner[n] += nfart[n] * Math.min(dt, 0.03);
      const dit = rot.ande(n), h_ = n < lianer.length - 1 ? 1.65 : 0.5, gupp = 0.06 * Math.sin(t * 1.5 + n * 2), ex = mix(kx + H.x * 0.18 + gupp, dit.x, ner[n]), ey = mix(Math.max(ky - h_, dit.y), dit.y, ner[n]), ez = mix(kz + H.z * 0.18, dit.z, ner[n]);
      svansar.satt(n, Array.from({ length: SVANS }, (_, j): P3 => { const u = j / (SVANS - 1); return [mix(kx, ex, u ** 1.5), mix(ky, ey, u), mix(kz, ez, u ** 1.5)]; }), (j) => 0.05 - 0.018 * (j / SVANS));
      Object.assign(knoppar[n], { x: ex, y: ey, z: ez, vaken: q_.vaken, s: 1 + (redo ? 0.18 * Math.sin(t * 18) : 0), rull: gupp * 2 });
    });
    repen.klart();
    svansar.klart();
    knutar.rita(z);
    knoppen.rita(z);
    // ---------- Märkena: gul tass där den stora ska hoppa, blå där den lilla ska stå ----------
    const sista = d.lianer.length - 1, dit = !rot.klar && tur >= 0 && !vy.film && !!a && a.s > d.hinder.at(-1)!.s, mal = tur >= 0 ? d.lianer[tur] : null, redo = dit && rot.narKnuten(e, vy.v.med('skall'), tur);
    if (dit && mal) {
      const u = rot.fasten[tur], q = stilla.punkt(u), h = rot.form(u) * dopp * d.gunga.ned;
      gulmark.set(q.x, q.y - h + 0.06, q.z);
      if (gulplats.syns < 0.05 || gulplats.har.distanceTo(gulmark) < 1) tass.rotation.y = q.hall + P;
      lage.set(k.x, k.y + 2.1, k.z);
      hopp.g.position.copy(lage);
      if (mal.under) mark.set(mal.under[0], 0.06, mal.under[1]);
      else { const w = linje.punkt(mal.s - 0.5); mark.set(w.x, w.y + nara * (1 - (mal.s - 0.5) / M) + borta * ((mal.s - 0.5) / M) + 0.06, w.z); }
      skall.g.position.set(mark.x, mark.y + 1.75, mark.z);
    }
    // Byter de lian bleknar märkena där de är och kommer fram vid nästa.
    gulplats.steg(dt, dit, gulmark);
    const synlig = blaplats.steg(dt, dit, mark);
    tass.position.copy(gulplats.har);
    blatass.position.copy(blaplats.har);
    kring.g.parent!.position.copy(blaplats.har);
    tass.scale.setScalar(Math.max(0.001, gulplats.syns));
    blatass.scale.setScalar(Math.max(0.001, blaplats.syns));
    tass.visible = gulplats.syns > 0.04;
    blatass.visible = blaplats.syns > 0.04;
    kring.rita(t, dt, { visa: synlig && (tur < sista || rot.stock.oppen), nara: redo });
    hopp.rita(t, dt, dit && rot.ratt(i) && redo && rot.slak <= 0, true);
    skall.rita(t, dt, dit && redo && rot.slak > 0, true);
  });
}

export function broarna(vy: Varldsvy, ljus: Sken, pensel: Pensel, klump: G) {
  const s = iSkogen(vy.v);
  bojtradet(vy, ljus, s, konturform(klump), pensel);
  rotvagen(vy, ljus, s, pensel);
}
/** Så långt ut på sidan av stammen och roten växer det inget annat. */
export const klyftorna: [x: number, z: number, r: number][] = [[...SKOGEN.boj.rot, 1.1], [...SKOGEN.boj.rotter, 2], ...SKOGEN.PELARE.map(([x, z]): [number, number, number] => [x, z, 1.1])];
