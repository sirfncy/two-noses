import * as THREE from 'three';
import { iSkogen, mjukt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, hud, kontur, pa, slump } from './former';
import { tassmarke } from './ringar';
import { Handlingsknapp } from './symbol';
import { flyttblock } from './rotter';
import { ihopLys, Klunga, LJUS, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import { braken, fargaMed, LOV, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Dimgläntan: eldflugorna som följer efter, lyktblommorna de flyger in i, och växterna som tror att det har blivit morgon. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), blanda = (a: number, b: number, f: number) => a + (b - a) * f, UPP = new THREE.Vector3(0, 1, 0);
const mitten = (vy: Varldsvy) => (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
const bezier = (p: readonly P3[], n: number): P3[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t; return [0, 1, 2].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]) as P3; });

// ---------- Svärmarna ----------
const EN = 24, VILDA = 150;
function svarmarna(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), alla = s.par.flatMap((q) => q.svarmar), N = alla.length * EN, form = ihopLys([lys(boll(0.075, (_x, y) => (y > 0.02 ? '#ffe27a' : '#ffc53d'), 6).scale(0.9, 0.85, 1.35).translate(0, 0, 0.05), 1), boll(0.05, '#4a3b45', 4).translate(0, 0.01, -0.075)]);
  const platser: Plats[] = Array.from({ length: N + VILDA }, (_, i) => ({ x: 0, y: 1, z: 0, s: i < N ? 0.85 + slump(i, 1) * 0.35 : 0.7 + slump(i, 1) * 0.3, vaken: 1 })), klunga = new Klunga(vy, form, platser, 0.02);
  const kallor = platser.map((_, i) => ljus.ny({ x: 0, y: 0, z: 0, r: 0, gloria: i < N ? 0.3 : 0.4, farg: i >= N && i % 3 === 0 ? '#8df5e4' : LJUS.eld })), spar = alla.map((q) => Array.from({ length: 34 }, (): P3 => [q.x, q.y, q.z])), hem = platser.map((_, i): P3 => [(slump(i, 3) - 0.5) * 27, 0.7 + slump(i, 4) * 2.6, 8 - ((i - N + slump(i, 5)) / VILDA) * 440]);
  alla.forEach((q, k) => { for (let i = 0; i < EN; i++) Object.assign(platser[k * EN + i], { x: q.x, y: q.y, z: q.z }); });
  const sken = alla.map((q) => ljus.ny({ x: q.x, y: q.y, z: q.z, golv: 0.01, r: 2.4, gloria: 1.5, farg: '#ffcf5c', lampa: 6 }));
  vy.uppdatera.push((t, dt) => {
    const z = mitten(vy), dans = s.ackord < 3 ? Math.sin((s.ackord / 3) * P) : 0;
    alla.forEach((q, k) => {
      const nara = Math.abs(q.z - z) < 75, h = spar[k];
      if (!nara) return;
      h.pop();
      h.unshift([q.x, q.y, q.z]);
      const inne = q.lykta >= 0, foljer = q.foljer >= 0, R = inne ? 0.2 : foljer ? 0.6 : 0.95, w = foljer ? 3.4 : inne ? 2.2 : 1.2;
      for (let i = 0; i < EN; i++) {
        const p = platser[k * EN + i], [cx, cy, cz] = h[inne ? 0 : Math.floor((i / EN) * 30)], a = i * 2.4 + t * w * (i % 2 ? 1 : -0.8), rr = R * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.3 + t * 0.7)));
        // Ett ackord från svamparna får dem att dansa i ringar.
        const da = (i / EN) * 2 * P + t * 2.4, mx = blanda(cx + Math.cos(a) * rr, cx + Math.cos(da) * 1.7, dans), my = blanda(cy + Math.sin(i * 2.1 + t * 1.9) * R * 0.62, cy + 0.5 + Math.sin(da * 3) * 0.35, dans), mz = blanda(cz + Math.sin(a) * rr, cz + Math.sin(da) * 1.7, dans), f = Math.min(1, dt * (5 + (i % 5) * 1.8));
        p.vrid = Math.atan2(-(mx - p.x), -(mz - p.z));
        (p.x += (mx - p.x) * f), (p.y += (my - p.y) * f), (p.z += (mz - p.z) * f);
        p.vaken = 0.8 + 0.2 * Math.sin(t * 2.3 + i * 1.7);
        Object.assign(kallor[k * EN + i], { x: p.x, y: p.y, z: p.z, styrka: (inne ? 0.14 : 0.42) * p.vaken });
      }
      Object.assign(sken[k], { x: q.x, y: q.y, z: q.z, styrka: inne ? 0 : foljer ? 0.36 : 0.22 });
    });
    // De vilda flyger för sig själva i hela skogen, och tänds och släcks långsamt.
    for (let i = N; i < N + VILDA; i++) {
      const [hx, hy, hz] = hem[i], p = platser[i];
      if (Math.abs(hz - z) > 62) { (p.z = hz), (kallor[i].styrka = 0); continue; }
      const v = klam(Math.sin(t * 0.55 + i * 2.7) * 1.6 + 0.5), nx = hx + Math.sin(t * 0.31 + i) * 1.6 + Math.sin(t * 0.83 + i * 2) * 0.5, nz = hz + Math.cos(t * 0.27 + i * 1.4) * 1.6;
      p.vrid = Math.atan2(-(nx - p.x), -(nz - p.z));
      Object.assign(p, { x: nx, y: hy + Math.sin(t * 0.7 + i * 3) * 0.4, z: nz, vaken: v });
      Object.assign(kallor[i], { x: p.x, y: p.y, z: p.z, styrka: v * 0.62 });
    }
    klunga.rita(z);
  });
}

// ---------- Lyktblommorna ----------
/** En lyktblomma: fem veck av tunt orange papper som hänger i ett skaft. Origo är där den hänger. */
function lyktform() {
  const V = 30, prof: [number, number][] = [[0.07, 0], [0.3, -0.05], [0.52, -0.24], [0.6, -0.5], [0.55, -0.78], [0.35, -1.04], [0.12, -1.22], [0.01, -1.34]], c = new THREE.Color(), rand = new THREE.Color('#d9571c'), mitt = new THREE.Color('#ff9b3a'), ljus = new THREE.Color('#ffc25a');
  const kropp = fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = -(i / V) * 2 * P, veck = Math.cos(a * 5); return prof.map(([r, y]): P3 => { const rr = r * (1 + 0.13 * veck); return [Math.sin(a) * rr, y, Math.cos(a) * rr]; }); })), (x, y, z) => { const a = Math.atan2(x, z), veck = Math.abs(Math.cos(a * 2.5)); return c.copy(veck > 0.93 || y > -0.06 ? rand : mitt).lerp(ljus, veck > 0.93 ? 0.1 : klam(0.9 - Math.abs(y + 0.62) * 1.5) * (1 - veck * 0.6)); });
  return ihopLys([lys(kropp, 1), ...[0, 1, 2].map((k) => pa(tjocktlov(0.5, k % 2 ? '#4fa27a' : '#3f8f72', 0.16, 0.34), Math.sin(k * 2.1 + 0.6) * 0.2, 0.03, Math.cos(k * 2.1 + 0.6) * 0.2, [0.45, k * 2.1 + 0.6, 0]))]);
}
/** Skaften: roten, vägen upp och var blomman hänger. `boj` är hur långt den tredje är nerdragen. */
const SKAFT: ((topp: number, boj: number) => P3[])[] = [
  (y) => [[-11.7, -0.1, -202.4], [-12.1, 2.2, -202.2], [-11.4, y + 1.5, -201.5], [-10.3, y + 1.75, -200.8], [-9.6, y, -200.4]],
  (y) => [[11.9, -0.1, -203.4], [11.9, 1.9, -203.6], [11.6, y + 1.2, -202.8], [10.4, y + 1.9, -202], [9.4, y, -201.6]],
  (y) => [[SKOGEN.HIDET.x + 0.9, 2.55, SKOGEN.HIDET.z - 1.2], [SKOGEN.HIDET.x + 0.5, 2.7, SKOGEN.HIDET.z - 0.8], [SKOGEN.HIDET.x + 0.1, 2.5, SKOGEN.HIDET.z - 0.35], [SKOGEN.HIDET.x, y, SKOGEN.HIDET.z - 0.25]],
  (y) => [[12.4, -0.1, -235.4], [12.7, 2.6, -235.3], [12, y + 1.4, -234.6], [10.6, y + 1.7, -233.8], [9.6, y, -233.4]],
  (y, b) => [[9.5, -0.1, -258.7], [9.9, 2.4 - 0.2 * b, -258.4], [9.3 - 0.1 * b, 5.2 - 1.5 * b, -257.5 + 0.4 * b], [7.8, 5.9 - 2 * b, -256.7 + 0.2 * b], [6.8, y, -256.2]],
];
function lyktorna(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), alla = s.par.flatMap((q) => q.p.lyktor.map((l, n) => ({ q, l, n, vem: (q.p.vem?.[n] ?? 'alla') as 'skall' | 'klibb' | 'alla' }))), R = 24, gron = ['#5f9d80', '#78b494', '#4c8a72'].map((f) => new THREE.Color(f));
  const platser: Plats[] = alla.map(({ l }) => ({ x: l.x, y: 0, z: l.z, s: 1, vaken: 0 })), klunga = new Klunga(vy, lyktform(), platser, 0.045, { skugga: true }), skaft = new Strangar(vy, alla.length + 1, R, 7, (k, i, j) => gron[(i >> 2) % 5 === 0 ? 2 : (j + k) % 2], { kant: 0.04 });
  const blad: Plats[] = alla.flatMap((_, k) => Array.from({ length: k === 2 ? 0 : 5 }, (__, i) => ({ x: 0, y: 0, z: 0, s: 1.15 - i * 0.1 + slump(k, i) * 0.3, vaken: 0 }))), lov = new Klunga(vy, lys(tjocktlov(1.1, '#3f9a72', 0.18, 0.36).translate(0, 0, 0.55), 0), blad, 0.035, { skugga: true });
  const kallor = alla.map(({ l }) => ljus.ny({ x: l.x, y: 0, z: l.z, golv: 0.01, r: 3.6, gloria: 2.1, farg: LJUS.lykta, lampa: 9 })), fyllt = alla.map(() => 0), sving = alla.map(() => ({ a: 0, v: 0 }));
  const tassar = alla.map(({ l, vem }) => { const m = new THREE.Mesh(vaken(lys(tassmarke(vem, 1.7), 0.8), 0.4), lysmalat); return vy.lagg(m, l.x, 0.05, l.z + (l.over ? 1.1 : 0.1)); });
  const ranka = alla.at(-1)!.l.ranka!, ring = vy.ring(0.95, 'klibb', 'hall', ranka.x, 0.05, ranka.z), knapp = new Handlingsknapp('klibb', 0.8), ande: P3 = [ranka.x, 1.7, ranka.z];
  vy.lagg(knapp.g, ranka.x, 3, ranka.z);
  vy.grepp.set(ranka.id, () => ({ p: [ande[0], ande[1] + 0.26, ande[2]], r: 0.1, ut: 0.42 }));
  const lockar = () => { const sista = s.par[2]; return !sista.klar && s.par[1].klar && vy.lockar(ranka.x, ranka.z, 7, (k) => k.formaga === 'klibb'); };
  vy.uppdatera.push((t, dt) => {
    const z = mitten(vy), forsta = s.par.findIndex((q) => !q.klar);
    let b = 0;
    alla.forEach(({ q, l, n }, k) => {
      const p = platser[k], full = q.svarmar.some((w) => w.lykta === n && Math.hypot(w.x - l.x, w.z - l.z) < 0.9), kvar = q.klar ? 9 : q.svarmar.find((w) => w.lykta === n)?.tid ?? 0, g = sving[k];
      // Den som snart släcks bleknar i tre steg.
      const mal = !full ? 0 : kvar > 2 ? 1 : kvar > 1.2 ? 0.72 : 0.42;
      if (full && fyllt[k] < 0.1 && mal) g.v += 1.6;
      fyllt[k] += (mal - fyllt[k]) * Math.min(1, dt * (mal > fyllt[k] ? 9 : 5));
      if (Math.abs(l.z - z) > 70) { p.vaken = fyllt[k]; return void (b += k === 2 ? 0 : 5); }
      g.v += (-g.a * 26 - g.v * 2.2) * Math.min(dt, 0.03);
      g.a += g.v * Math.min(dt, 0.03);
      const topp = q.hojd(n) + 0.68, vag = mjukVag(SKAFT[k](topp, l.ranka ? mjukt(q.boj[n]) : 0).map(([x, y, zz], i, a): P3 => [x + Math.sin(t * 0.9 + k * 2 + i) * 0.05 * (i / a.length) + (i === a.length - 1 ? g.a * 0.12 : 0), y, zz]), R);
      skaft.satt(k, vag, (i) => 0.12 * (1 - 0.62 * (i / R)) * (k === 2 ? 0.6 : 1));
      Object.assign(p, { x: vag[R - 1][0], y: vag[R - 1][1] + 0.02, z: vag[R - 1][2], rull: g.a + Math.sin(t * 1.1 + k) * 0.05, luta: 0.04 * Math.sin(t * 0.8 + k * 3), s: (k === 2 ? 0.8 : 1.08) * (1 + 0.07 * fyllt[k] + 0.02 * Math.sin(t * 2 + k) * fyllt[k]), vaken: fyllt[k] });
      Object.assign(kallor[k], { x: p.x, y: p.y - 0.6, z: p.z, styrka: fyllt[k] * (0.44 + 0.03 * Math.sin(t * 2.2 + k)) });
      if (k !== 2) for (let i = 0; i < 5; i++) { const u = Math.floor(R * [0.1, 0.24, 0.42, 0.58, 0.74][i]), [x, y, zz] = vag[u], a = (i % 2 ? 1 : -1) * (1.1 + 0.4 * slump(k, i)) + (k % 2 ? 0.3 : -0.3); Object.assign(blad[b++], { x, y: y + 0.03, z: zz, vrid: a, luta: 0.35 + Math.sin(t * 1.3 + i + k) * 0.06 }); }
      // Tassen under lyktan lyser upp när svärmen är på väg.
      const vantar = forsta >= 0 && s.par[forsta] === q && !full, kommer = q.svarmar.some((w) => w.foljer >= 0);
      tassar[k].visible = !q.klar && !vy.film;
      vaken(tassar[k].geometry, Math.round((vantar && kommer ? 0.7 + 0.3 * Math.sin(t * 5) : 0.35) * 16) / 16);
      if (!l.ranka) return;
      const boj = mjukt(q.boj[n]), h = vy.v.hundar[vy.v.med('klibb')], drar = h.fast === l.ranka.id, fran = vag[Math.round(R * 0.52)];
      ande[0] = blanda(ranka.x, drar ? h.x : ranka.x, 0.5) + Math.sin(t * 1.4) * 0.04;
      ande[1] = 1.72 - 0.88 * boj;
      ande[2] = ranka.z;
      skaft.satt(alla.length, mjukVag([fran, [fran[0] + 0.12, fran[1] - 0.5, fran[2] + 0.5], [ande[0] + 0.1, ande[1] + 1.2, ande[2] - 0.3], ande], R), () => 0.06);
      const ledig = !q.klar && forsta === 2;
      ring.rita(t, dt, { visa: ledig, nara: vy.lockar(ranka.x, ranka.z, 7, (w) => w.formaga === 'klibb'), haller: drar });
      knapp.rita(t, dt, ledig && !drar && lockar(), Math.hypot(h.x - ranka.x, h.z - ranka.z) < 1.5);
    });
    skaft.klart();
    skaft.g.visible = Math.abs(z + 225) < 110;
    klunga.rita(z);
    lov.rita(z);
  });
  return { plats: () => [ande[0], ande[1], ande[2]] as const, lockar, tand: () => !s.par[2].klar };
}

// ---------- Vitsipporna ----------
interface Blomma { bas: P3; st: P3; sr: THREE.Quaternion; op: P3; or: THREE.Quaternion; l: number; dr: number; skaft: boolean }
const mot = (x: number, y: number, z: number) => new THREE.Quaternion().setFromUnitVectors(UPP, new THREE.Vector3(x, y, z).normalize());
/** Porten av vitsippor. De hänger slutna över vägen, och reser sig och slår ut när det blir ljust. */
function sipporna(vy: Varldsvy, ljus: Sken, { stort, smatt }: Pensel) {
  const par = iSkogen(vy.v).par[0], { z } = par.p.port!, KRON = 7;
  const alla: Blomma[] = ([
    // x är åt vänster. Den högra sidan är nästan spegelvänd.
    [-2.75, 0.35, -2, 1.32, 0.45, -3.35, 1.25, 0.95, 1.1, 0], [-2.95, -0.1, -0.78, 1.38, 0.15, -2.95, 2.3, 0.6, 1.2, 0.12], [-3.15, 0.1, -1.45, 2.32, 0.25, -3.9, 2.35, 0.55, 1.25, 0.05], [-3, -0.4, -2, 3.2, -0.05, -3.45, 3.6, 0.35, 1.25, 0.16], [-2.7, -0.5, -0.65, 3.1, -0.2, -2.75, 4.45, 0.1, 1.2, 0.2],
    [2.8, 0.3, 0.72, 1.3, 0.3, 3, 1.05, 0.9, 1.1, 0.04], [3, 0, 2.02, 1.4, 0.2, 4.05, 1.75, 0.65, 1.2, 0.1], [3.2, 0.15, 1.35, 2.35, 0.3, 3.3, 2.75, 0.6, 1.3, 0.14], [2.9, -0.35, 2.05, 3.25, 0, 3.95, 3.85, 0.3, 1.2, 0.08], [2.75, -0.5, 0.68, 3.2, -0.25, 2.85, 4.2, 0.15, 1.2, 0.22], [-3.05, -0.55, 0.02, 2.4, 0, -4.4, 3.3, 0.3, 1.15, 0.26],
  ] as const).map(([bx, bz, sx, sy, sz, ox, oy, oz, l, dr]) => ({ bas: [bx, -0.05, z + bz], st: [sx, sy, z + sz], sr: mot(-sx * 0.06 + (bx < 0 ? 0.16 : -0.16), -1, 0.26), op: [ox, oy, z + oz], or: mot(-ox * 0.1, 0.42, 1), l, dr, skaft: true }));
  // Blocken på sidorna, med små vitsippor i skrevorna.
  for (const [k, [x, zz, b, d, h]] of ([[-4.5, -0.75, 3, 2.1, 2.1], [-7.1, -0.5, 3.4, 2.2, 2.75], [-10.2, -0.8, 3.6, 2.3, 2.35], [-13, -0.4, 3.2, 2.2, 3], [4.6, -0.7, 3.1, 2.1, 2.5], [7.6, -0.6, 3.7, 2.3, 2.05], [10.7, -0.5, 3.3, 2.2, 2.85], [13.4, -0.7, 3, 2.2, 2.3]] as const).entries()) {
    stort(z, flyttblock(b, d, h, 40 + k, ['#8d9aa6', '#8494a2', '#97a5b0'][k % 3]).rotateY((k % 3 - 1) * 0.16).translate(x, 0, z + zz + 0.4));
    for (const [i, u] of [-0.32, 0.3].entries()) {
      const fx = x + b * u, top = h - 0.12 - Math.abs(u) * 0.3, fz = z + zz + 0.4 + d * (0.26 + 0.1 * slump(k, i)), hoj = 0.5 + slump(k, i + 3) * 0.3;
      alla.push({ bas: [fx, top - 0.2, fz], st: [fx + 0.1, top + hoj * 0.7, fz + 0.12], sr: mot(0.3 * (i ? 1 : -1), -0.55, 0.6), op: [fx, top + hoj, fz + 0.1], or: mot(-fx * 0.02, 0.5, 1), l: 0.46 + slump(k, i + 5) * 0.16, dr: 0.1 + Math.abs(fx) * 0.025, skaft: true });
      smatt(z, ...[-1, 0, 1].map((q) => tjocktlov(0.62, LOV[(q + 4) % 3], 0.14, 0.3).translate(0, 0, 0.3).rotateX(0.2).rotateY(q * 1.15 + (i ? 0.3 : -0.3)).translate(fx, top + 0.06, fz)));
    }
  }
  // Stora treflikiga blad runt fötterna.
  for (const [x, zz, v, l] of [[-2.9, 0.75, 0.3, 1.35], [-3.7, 0.5, -0.5, 1.5], [2.95, 0.7, -0.35, 1.4], [3.75, 0.55, 0.45, 1.5], [-2.55, -0.9, 0.9, 1.1], [2.6, -0.9, -0.8, 1.1]] as const) stort(z, ...[-1, 0, 1].map((q) => tjocktlov(l, LOV[(q + 4) % 3], 0.16, 0.27).translate(0, 0, l / 2).rotateX(-0.42).rotateY(q * 0.85 + v).translate(x, 0.32, z + zz)), rotform([[x * 1.03, -0.1, z + zz - 0.35], [x, 0.2, z + zz - 0.12], [x, 0.33, z + zz]], () => 0.045, { n: 5, sidor: 5, mossa: 0, ton: LOV[1] }));

  const R = 16, gron = new THREE.Color('#7cb894'), rod = new THREE.Color('#a98fa0'), skaft = new Strangar(vy, alla.length, R, 6, (_k, i) => (i > R * 0.6 ? rod : gron), { kant: 0.032 });
  vy.bitar.push({ g: skaft.g, z, d: 4 });
  const kron: Plats[] = alla.flatMap((q) => Array.from({ length: KRON }, () => ({ x: 0, y: 0, z: q.st[2], s: q.l, vaken: 0, q: new THREE.Quaternion() }))), c = new THREE.Color(), vit = new THREE.Color('#e8ebf8'), lila = new THREE.Color('#b7a4d6');
  // Kronbladen är vita inuti och svagt lila utanpå.
  const bladform = fargaMed(tjocktlov(1, '#ffffff', 0.2, 0.31).rotateX(-P / 2).translate(0, 0.5, 0), (_x, y, zz, _nx, _ny, nz) => (nz > 0.2 ? c.copy(vit).lerp(lila, 0.75 - y * 0.55) : c.copy(vit).lerp(lila, klam(0.22 - y * 0.5) + (zz > 0.1 ? 0.1 : 0)))), blad = new Klunga(vy, lys(bladform, 0.42), kron, 0.036, { skugga: true });
  const mitt: Plats[] = alla.map((q) => ({ x: 0, y: 0, z: q.st[2], s: q.l, vaken: 0, q: new THREE.Quaternion() })), mittform = ihopLys([lys(boll(0.13, '#9fd46a', 8).scale(1, 0.8, 1).translate(0, 0.06, 0), 0.6), ...Array.from({ length: 9 }, (_, i) => lys(boll(0.04, '#ffd23f', 4).translate(Math.sin(i * 2.4) * (0.14 + (i % 3) * 0.035), 0.14 + (i % 2) * 0.04, Math.cos(i * 2.4) * (0.14 + (i % 3) * 0.035)), 1))]), pistill = new Klunga(vy, mittform, mitt, 0.028);
  const kallor = [ljus.ny({ x: -3.1, y: 2.6, z: z + 1.2, golv: 0.01, r: 2.8, gloria: 3, farg: '#ffe9f4', lampa: 5 }), ljus.ny({ x: 3.2, y: 2.6, z: z + 1.2, golv: 0.01, r: 2.8, gloria: 3, farg: '#ffe9f4', lampa: 5 })], nu = alla.map(() => ({ f: par.oppen, v: 0 })), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), dir = new THREE.Vector3();
  let forst = true;
  vy.uppdatera.push((t, dt) => {
    const mz = mitten(vy);
    if (Math.abs(mz - z) > 70) { if (!forst) return; }
    forst = false;
    const d = Math.min(dt, 0.03);
    alla.forEach((b, k) => {
      const m = nu[k], mal = mjukt(klam((par.oppen - b.dr) / 0.62));
      // Stjälkarna är spänstiga: de svänger över och tillbaka när blomman reser sig.
      m.v += ((mal - m.f) * 95 - m.v * 11) * d;
      m.f = klam(m.f + m.v * d, -0.1, 1.12);
      const f = m.f, vaj = Math.sin(t * 1.15 + k * 1.9) * 0.05, p: P3 = [blanda(b.st[0], b.op[0], f) + vaj * b.l, blanda(b.st[1], b.op[1], f), blanda(b.st[2], b.op[2], f)];
      q0.slerpQuaternions(b.sr, b.or, klam(f));
      q0.multiply(q1.setFromAxisAngle(dir.set(0, 0, 1), vaj * 1.4));
      dir.set(0, 1, 0).applyQuaternion(q0);
      const s = b.l, bort: P3 = [p[0] - dir.x * s * 0.75, p[1] - dir.y * s * 0.75, p[2] - dir.z * s * 0.75];
      skaft.satt(k, bezier([b.bas, [b.bas[0] * 1.02, b.bas[1] + (Math.max(p[1], bort[1]) - b.bas[1]) * 0.85, b.bas[2]], bort, p], R), (i) => 0.062 * s * (1.15 - 0.45 * (i / R)));
      const oppen = mjukt(klam((f - 0.35) / 0.6)), vk = 0.3 + 0.5 * oppen;
      for (let i = 0; i < KRON; i++) {
        const w = kron[k * KRON + i], a = (i / KRON) * 2 * P + k, ut = blanda(-0.13, 1.18 + (i % 2) * 0.14, oppen) + Math.sin(t * 1.3 + i + k) * 0.02;
        w.q!.copy(q0).multiply(q1.setFromAxisAngle(UPP, a)).multiply(q1.setFromAxisAngle(dir.set(1, 0, 0), ut));
        dir.set(Math.sin(a) * 0.09 * s, 0, Math.cos(a) * 0.09 * s).applyQuaternion(q0);
        Object.assign(w, { x: p[0] + dir.x, y: p[1] + dir.y, z: p[2] + dir.z, vaken: vk });
      }
      Object.assign(mitt[k], { x: p[0], y: p[1], z: p[2], vaken: oppen });
      mitt[k].q!.copy(q0);
    });
    skaft.klart();
    blad.rita(mz);
    pistill.rita(mz);
    for (const k of kallor) k.styrka = 0.2 * mjukt(klam((par.oppen - 0.3) / 0.6));
  });
}

// ---------- Nattfjärilarna ----------
const TRADAR = 13, PER = 9, FRIA = 10;
/** En halv nattfjäril. Den andra vingen är samma form vänd ett halvt varv. */
function vingform(): G {
  const c = new THREE.Color(), kant = new THREE.Color('#5a5378'), bas = new THREE.Color('#7f93d6'), ljus = new THREE.Color('#c9c4f2'), ytter: P3[] = [], N = 11;
  // Ytterkanten: framvingen är spetsig och bakvingen rund, med ett hack emellan.
  const kontur_: [number, number][] = [[-1.4, 0.13], [-1.12, 0.36], [-0.8, 0.53], [-0.5, 0.52], [-0.15, 0.4], [0.2, 0.29], [0.5, 0.34], [0.85, 0.42], [1.18, 0.4], [1.5, 0.2]];
  for (let i = 0; i <= N; i++) { const a = -1.4 + (i / N) * 2.9, k = kontur_.findIndex(([v], n) => n && v >= a - 1e-6), [a0, r0] = kontur_[k - 1], [a1, r1] = kontur_[k], r = r0 + (r1 - r0) * mjukt((a - a0) / (a1 - a0)); ytter.push([Math.cos(a) * r + 0.015, 0, Math.sin(a) * r]); }
  const pos: number[] = [], tri = (a: P3, b: P3, d: P3) => pos.push(...a, ...b, ...d), lager = (y: number, vand: boolean) => { const inre = ytter.map(([x, , zz]): P3 => [x * 0.8, y, zz * 0.8]), mitt: P3 = [0.02, y * 1.2, 0]; for (let i = 0; i < N; i++) { const q: [P3, P3, P3][] = [[mitt, inre[i + 1], inre[i]], [inre[i], inre[i + 1], ytter[i]], [ytter[i], inre[i + 1], ytter[i + 1]]]; for (const [a, b, d] of q) vand ? tri(a, d, b) : tri(a, b, d); } };
  lager(0.014, false);
  lager(-0.014, true);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const vinge = fargaMed(g, (x, _y, zz) => { const r = Math.hypot(x, zz), a = Math.atan2(zz, x), yttre = a < 0.2 ? 0.44 : 0.33; return r > yttre * 0.96 ? kant : r > yttre * 0.62 ? c.copy(ljus) : c.copy(bas).lerp(ljus, klam(0.9 - r * 4)); });
  return ihopLys([lys(vinge, 0.8), pa(boll(0.06, '#6b6384', 5), 0, 0, -0.02, [0, 0, 0], [0.9, 0.9, 3.4])]);
}
/** Porten av nattfjärilar: de sover på trådarna och ser ut som löv, tills lyktorna tänds. Utan dem är trådarna lätta och rullar ihop sig. */
function fjarilsporten(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const par = iSkogen(vy.v).par[1], { z } = par.p.port!, N = TRADAR * PER, R = 26, bage = (x: number) => 2.75 + 1.3 * Math.sqrt(Math.max(0, 1 - (x / 2.8) ** 2));
  // Två omkullfallna stammar med bräken på ryggen, och en tunn böjd gren mellan dem.
  for (const [s, y0, y1] of [[-1, 1, 0.75], [1, 0.75, 1.05]] as const) {
    stort(z, rotform([[s * 2.75, y0, z + 0.1], [s * 5.5, y0 - 0.05, z - 0.15], [s * 9.5, y1, z + 0.1], [s * 15.5, y1 + 0.3, z - 0.3]], (t) => 0.98 + 0.12 * Math.sin(t * 5) - 0.06 * t, { n: 16, sidor: 12, fro: 60 + s, mossa: 0.55, ton: '#9aa8a8' }), pa(boll(0.8, (x, y) => (Math.hypot(x, y) % 0.3 < 0.11 ? '#9d8c74' : '#c9b898'), 18), s * 2.74, y0, z + 0.1, [0, 0, 0], [0.12, 1, 1]));
    for (let k = 0; k < 13; k++) { const x = s * (3.3 + k * 0.86 + slump(k, 60 + s) * 0.4), fram = k % 3 !== 1, l = 2.1 + slump(k, 61 + s) * 0.85; stort(z, braken(l, k + 70 + s, { par: 11, boj: 1.15 + slump(k, 62) * 0.7, start: 0.05 + slump(k, 63) * 0.2, bred: 0.3 }).rotateY((slump(k, 64) - 0.5) * 1.5 + (fram ? 0 : P)).translate(x, fram ? 0.9 + slump(k, 65) * 0.7 : 1.7, z + (fram ? 0.75 : -0.2))); }
  }
  stort(z, rotform([[-2.95, 0.9, z + 0.1], [-2.7, 2.6, z], [-1.6, 3.8, z], [0, 4.12, z + 0.05], [1.6, 3.8, z], [2.7, 2.6, z], [2.95, 0.9, z + 0.05]], (t) => 0.13 - 0.03 * Math.sin(t * P), { n: 30, sidor: 7, fro: 90, mossa: 0.15, ton: '#a4aeb2' }));

  const c1 = new THREE.Color('#7fa39a'), c2 = new THREE.Color('#96b8aa'), tradar = new Strangar(vy, TRADAR, R, 5, (k, i) => ((i + k) % 3 ? c1 : c2), { kant: 0.022, skugga: false });
  vy.bitar.push({ g: tradar.g, z, d: 3 });
  const vingar: Plats[] = Array.from({ length: (N + FRIA) * 2 }, () => ({ x: 0, y: 0, z, s: 1, vaken: 0, q: new THREE.Quaternion() })), klunga = new Klunga(vy, vingform(), vingar, 0.022);
  const sov = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), P / 2), Z = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler(), forra = Array.from({ length: N + FRIA }, (): P3 => [0, 0, 0]), lyktor = par.p.lyktor;
  let tid = par.klar ? 60 : -1;
  vy.uppdatera.push((t, dt) => {
    const mz = mitten(vy);
    if (par.klar) tid = tid < 0 ? 0 : tid + dt;
    if (Math.abs(mz - z) < 75) {
      for (let k = 0; k < TRADAR; k++) {
        const x = -2.28 + (k / (TRADAR - 1)) * 4.56, topp = bage(x) - 0.06, L = topp - 0.2 - 0.2 * slump(k, 91), zz = z + (k % 2 ? 0.1 : -0.1), ihop = mjukt(klam((tid - 0.9 - slump(k, 92) * 0.5) / 1.5)), rakt = 1 - 0.93 * ihop, vaj = (v: number) => Math.sin(t * 1.2 + k * 0.9 + v * 2) * 0.05 * v;
        // Det som inte hänger rakt är uppe i en spiral i ändan.
        const p = Array.from({ length: R }, (_, i): P3 => { const v = i / (R - 1); if (v <= rakt) return [x + vaj(v), topp - L * v, zz]; const w = (v - rakt) * L * 5.2, r = 0.17 / (1 + w * 0.12), y0 = topp - L * rakt, sida = k % 2 ? 1 : -1; return [x + vaj(rakt) + sida * (0.17 - r * Math.cos(w)), y0 - r * Math.sin(w), zz + 0.004 * i]; });
        tradar.satt(k, p, () => 0.028);
        for (let j = 0; j < PER; j++) {
          const i = k * PER + j, v = (j + 0.45 + 0.4 * slump(k, j)) / PER, hem: P3 = [x + vaj(v) + (j % 2 ? 0.09 : -0.09), topp - L * v, zz + 0.09 + (j % 3) * 0.02], l = lyktor[x + (slump(i, 3) - 0.5) < 0 ? 0 : 1], ly = l === lyktor[0] ? 3.5 : par.hojd(1);
          // De vaknar en efter en, lyfter och flyger bort till ljuset.
          const start = 0.05 + slump(i, 4) * 0.75, f = klam((tid - start) / (1.9 + slump(i, 5) * 1.3)), a = t * (0.7 + slump(i, 6) * 0.6) * (i % 2 ? 1 : -1) + i, rr = 0.95 + slump(i, 7) * 1.5, mal: P3 = [l.x + Math.cos(a) * rr, ly + Math.sin(t * 1.7 + i) * 0.5 + (slump(i, 8) - 0.35) * 1.4, l.z + 0.3 + Math.sin(a) * rr * 0.8];
          let pos = hem;
          if (f > 0) { const u = f * f * (3 - 2 * f), g = 1 - u, m1: P3 = [hem[0] + (slump(i, 9) - 0.5) * 2, hem[1] + 1.6, hem[2] + 2.4 + slump(i, 10) * 2]; pos = [0, 1, 2].map((q) => g * g * hem[q] + 2 * g * u * (m1[q] + (mal[q] - hem[q]) * 0.25) + u * u * mal[q]) as P3; pos[1] += Math.sin(t * 9 + i) * 0.07; pos[0] += Math.sin(t * 5.3 + i * 2) * 0.07; }
          vingpar(i, pos, f > 0 ? klam((tid - start) / 0.4) : 0, tid > 0 && f <= 0 ? klam(1 - (start - tid) / 0.3) : 0, t);
        }
      }
      tradar.klart();
    }
    // Några få flyger alltid för sig själva i skogen.
    for (let i = 0; i < FRIA; i++) {
      const v = vy.v.hundar[i % 2], hz = Math.round((v.z - 24 + i * 4.3) / 43) * 43 - i * 4.3, x = (slump(i, 20) - 0.5) * 20 + Math.sin(t * 0.33 + i * 2) * 2.6, zz = hz + Math.cos(t * 0.29 + i) * 2.4;
      vingpar(N + i, [x, 1.9 + slump(i, 21) * 1.6 + Math.sin(t * 1.9 + i) * 0.35 + Math.sin(t * 7 + i) * 0.05, zz], 1, 0, t);
    }
    klunga.rita(mz);
  });
  function vingpar(i: number, p: P3, flyger: number, vaknar: number, t: number) {
    const f = forra[i], dx = p[0] - f[0], dz = p[2] - f[2], slag = Math.sin(t * 17 + i * 1.9), vik = flyger ? 0.18 + 0.62 * slag * flyger : 0.16 + 0.05 * Math.sin(t * 0.9 + i) + vaknar * 0.5 * (0.5 + 0.5 * Math.sin(t * 14));
    q0.copy(sov);
    if (flyger && dx * dx + dz * dz > 1e-9) q0.slerp(q1.setFromEuler(e.set(0.62, Math.atan2(-dx, -dz), 0, 'YXZ')), flyger);
    forra[i] = p;
    for (const [n, s] of [0, 1].entries()) {
      const w = vingar[i * 2 + n];
      w.q!.copy(q0).multiply(q1.setFromAxisAngle(Z, s ? P - vik : vik));
      Object.assign(w, { x: p[0], y: p[1], z: p[2], s: i < N ? 0.92 + slump(i, 2) * 0.25 : 0.62, vaken: 0.12 + 0.75 * Math.max(flyger, vaknar) });
    }
  }
  void ljus;
}

// ---------- Ormbunken över bäcken ----------
/** Bladet som ligger ihoprullat vid stranden och rullar ut sig till en bro. Varje hörn har en plats längs bladet, ut åt sidan och uppåt. */
function ormbunksbron(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const par = iSkogen(vy.v).par[2], { x: X, fran } = SKOGEN.BACK, Z0 = fran + 0.75, L = 8.2, W = 1.3, Y = 0.075, lag: number[] = [], glod: number[] = [], col: number[] = [], c = new THREE.Color();
  const tri = (q: P3[], f: string, g = 0) => { c.set(f); for (const k of q) lag.push(...k), glod.push(g), col.push(c.r, c.g, c.b); };
  const PARN = 18;
  for (let i = 0; i < PARN; i++) for (const s of [-1, 1]) {
    const s0 = 0.25 + (i / PARN) * (L - 0.75), ut = W * Math.min(1, 0.8 + i * 0.1) * Math.min(1, ((PARN - i) / 3.4) ** 0.6), br = 0.27, stn = [0, 0.4, 0.78, 1].map((u) => ({ u: u * ut, b: br * [0.92, 1, 0.62, 0][[0, 0.4, 0.78, 1].indexOf(u)], h: 0.055 * (1 - u) - 0.1 * u * u })), f = i % 2 ? '#5cbf93' : '#4fb088', mork = i % 2 ? '#2f7f62' : '#2a7559';
    for (let k = 0; k < 3; k++) {
      const a = stn[k], b = stn[k + 1], p = (q: typeof a, fram: number, h: number): P3 => [s0 + q.u * 0.42 + fram * q.b, s * q.u, q.h + h], T = 0.035;
      for (const [v, h] of [[1, T], [-1, T], [1, -T], [-1, -T]] as const) { const ta: P3[] = [p(a, 0, h), p(b, 0, h), p(a, v, 0)], tb: P3[] = [p(a, v, 0), p(b, 0, h), p(b, v, 0)], vand = s * v * h > 0; for (const q of [ta, tb]) tri(vand ? q : [q[0], q[2], q[1]], h > 0 ? (v > 0 ? f : mork) : '#2a6650'); }
    }
  }
  // Mittnerven lyser svagt, så att bron syns i mörkret.
  const RN = 46;
  for (let i = 0; i < RN; i++) for (let j = 0; j < 6; j++) { const p = (n: number, m: number): P3 => { const s = (n / RN) * L, r = 0.17 * (1 - 0.7 * (n / RN)), v = (m / 6) * 2 * P; return [s, Math.cos(v) * r, 0.03 + Math.sin(v) * r * 0.75]; }; const a = p(i, j), b = p(i + 1, j), d = p(i, j + 1), e = p(i + 1, j + 1); tri([a, b, d], '#c9f7b8', 0.9), tri([b, e, d], '#c9f7b8', 0.9); }
  const n = lag.length / 3, pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), geo = new THREE.BufferGeometry().setAttribute('position', pos).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)).setAttribute('glod', new THREE.Float32BufferAttribute(glod, 1));
  geo.setAttribute('kontur', geo.attributes.normal);
  vaken(geo, 1);
  const m = new THREE.Mesh(geo, lysmalat), linje = new THREE.Mesh(geo, kontur(0.028)), g = new THREE.Group();
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = linje.frustumCulled = false;
  g.add(m, linje);
  vy.rot.add(g);
  vy.bitar.push({ g, z: fran - 3, d: 7 });
  stort(fran, rotform([[X + 0.1, -0.3, Z0 + 0.9], [X + 0.05, 0.02, Z0 + 0.5], [X, 0.09, Z0 + 0.1], [X, 0.08, Z0 - 0.3]], (t) => 0.24 - 0.1 * t, { n: 7, sidor: 8, ton: '#8f9c84', fro: 5 }), ...[[-1.25, 0.9], [-0.7, 0.3], [0.8, 0.35], [1.35, 0.95]].map(([dx, dz], k) => braken(1.5 + slump(k, 5) * 0.5, 20 + k, { par: 10, boj: 1.7, bred: 0.32 }).rotateY(dx < 0 ? -1.1 - k * 0.2 : 1.1 + k * 0.1).translate(X + dx, 0, Z0 + dz)));
  // Späda skott bredvid, med spiralen mot kameran. De rullar upp sig samtidigt.
  const SKOTT: [number, number, number, number][] = [[X - 1.75, Z0 + 0.35, 1.7, 1], [X - 2.45, Z0 + 0.75, 1.2, 1], [X + 1.8, Z0 + 0.3, 1.45, -1], [X + 2.5, Z0 + 0.8, 1.9, -1], [X - 1.7, Z0 - 7.7, 1.5, 1], [X + 1.75, Z0 - 7.6, 1.8, -1]], SR = 34, sg = [new THREE.Color('#5fbd90'), new THREE.Color('#a6e3a8')], skott = new Strangar(vy, SKOTT.length, SR, 7, (_k, i, j) => sg[j === 0 || j === 6 ? 1 : i % 5 ? 0 : 1], { kant: 0.03 });
  vy.bitar.push({ g: skott.g, z: fran - 3, d: 7 });
  const RM = 0.16, STEG = 0.3, kalla = ljus.ny({ x: X, y: 1, z: Z0, golv: 0.01, r: 2, gloria: 1.6, farg: '#9ff5c8', lampa: 3 });
  let ritad = -9;
  vy.uppdatera.push((t, dt) => {
    void dt;
    const z = mitten(vy), front = Math.min(L, par.oppen * (L + 0.5)), nara = !par.klar && par.svarmar.some((q) => q.lykta >= 0), darr = par.klar ? 0 : nara ? Math.sin(t * 13) * 0.035 : Math.sin(t * 1.1) * 0.012, hall = front >= L ? 99 : front + darr;
    kalla.styrka = 0.34 * (par.klar ? 1 : nara ? 0.7 : 0.25);
    kalla.z = Z0 - Math.min(front, 6) * 0.6;
    if (Math.abs(z - fran) > 60) return;
    SKOTT.forEach(([x, zz, h, sida], k) => {
      const f = mjukt(klam(par.oppen * 1.5 - k * 0.08)), langs = h * 1.9, varv = blanda(9.5, 1.5, f) + 0.12 * Math.sin(t * 1.3 + k * 2);
      let v = 0.06 * Math.sin(t + k), px = x, py = -0.05;
      const p: P3[] = [];
      // Ju längre ut på skottet, desto hårdare är det rullat.
      for (let i = 0; i < SR; i++) { p.push([px, py, zz]); const u = i / SR; v += (varv * 3 * Math.max(0, u - 0.25) ** 2 * 2.37) / SR; (px += (Math.sin(v) * sida * langs) / SR), (py += (Math.cos(v) * langs) / SR); }
      skott.satt(k, p, (i) => 0.085 * h * (1 - 0.72 * (i / SR)));
    });
    skott.klart();
    if (hall === ritad) return;
    ritad = hall;
    const kvar = L - front, Rut = Math.sqrt(RM * RM + (STEG * kvar) / P), C = Y + Rut + 0.02;
    for (let i = 0; i < n; i++) {
      const s = lag[i * 3], u = lag[i * 3 + 1], h = lag[i * 3 + 2], q = s - front;
      if (q <= 0) pos.setXYZ(i, X + u, Y + h * 0.9 + 0.03 * Math.sin((s / L) * P), Z0 - s);
      else {
        const r = Math.sqrt(Math.max(RM * RM * 0.2, Rut * Rut - (STEG * q) / P)), v = ((2 * P) / STEG) * (Rut - r) + darr * 2, smal = 1 - 0.5 * klam(q / 1.6), rr = r - h * smal - 0.3 * (u * smal) ** 2 * klam(q / 0.8);
        pos.setXYZ(i, X + u * smal, C - rr * Math.cos(v), Z0 - front - rr * Math.sin(v));
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
}

export function eldflugorna(vy: Varldsvy, ljus: Sken, pensel: Pensel) {
  svarmarna(vy, ljus);
  sipporna(vy, ljus, pensel);
  fjarilsporten(vy, ljus, pensel);
  ormbunksbron(vy, ljus, pensel);
  return lyktorna(vy, ljus);
}
