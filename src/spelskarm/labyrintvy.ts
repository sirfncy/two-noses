import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen } from '../regler/skogen';
import { mjuk } from '../regler/skogsmorker';
import type { HundLage } from '../regler/varld';
import { LABLYKTA } from '../varldar/labyrinten';
import { hud, slump } from './former';
import { hackarna } from './hackar';
import { klockblommor, ledningar, loper } from './klockblomma';
import { nattdjur } from './nattdjur';
import { rotkrok, rotportar } from './nattgangen';
import { tassmarke } from './ringar';
import { fargaMed, tjocktlov, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, LJUS, lys, lysmalat, vaken, type Kalla, type Plats, type Sken } from './skogsljus';
import { rotljus, svarande } from './skogsmorkret';
import { mjukVag, Strangar } from './strangar';
import { svarssvampar } from './svampar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

/** Den levande labyrinten i bild: häckarna, skivan som vrider sig, portarna av rötter, blommorna som väcker dem och allt som visar vägen. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const FARG = ['#58a9ff', '#ffbe3d'] as const;

/** Skivan är en stubbe med årsringar, som är lös i jorden. Origo är i mitten. */
function stubben(R: number): G[] {
  const N = 18, M = 48, c = new THREE.Color(), ljus = new THREE.Color('#c2a48c'), mork = new THREE.Color('#8d7065'), spricka = new THREE.Color('#5c4a50');
  const yta = hud(Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M }, (_, k): P3 => { const a = (k / M) * 2 * P, r = ((R * i) / N) * (1 + 0.02 * Math.sin(a * 3 + i * 0.6) + 0.012 * Math.sin(a * 7 + i)); return [Math.sin(a) * r, 0.036, Math.cos(a) * r]; })), true, false);
  const ringen = (x: number, z: number) => Math.round((Math.hypot(x, z) / R) * N);
  const bark = hud([[0, 0.036], [0.05, 0.075], [0.13, 0.06], [0.17, -0.03], [0.14, -0.2]].map(([ut, y]) => Array.from({ length: M }, (_, k): P3 => { const a = (k / M) * 2 * P, r = R + ut + 0.02 * Math.sin(a * 9) + 0.015 * Math.sin(a * 17); return [Math.sin(a) * r, y, Math.cos(a) * r]; })), true, false);
  return [
    lys(fargaMed(yta, (x, _y, z) => { const i = ringen(x, z), a = Math.atan2(x, z); return i > 5 && Math.abs(Math.sin(a * 3.5 + 0.4)) < 0.05 + 0.006 * i ? spricka : c.copy(i % 3 ? ljus : mork).lerp(mork, slump(i, 4) * 0.35); }), (x, _y, z) => (ringen(x, z) % 3 === 0 ? 0.75 : 0.12)),
    lys(fargaMed(bark, (x, _y, z) => c.set('#6f7f86').lerp(new THREE.Color('#4f9c80'), klam(Math.sin(Math.atan2(x, z) * 5) * 0.8))), 0.3),
  ];
}

/** En liten blomma sedd uppifrån: fem blad runt ett ljust öga, på en kort stjälk med två löv. */
function blomman(): G {
  const c = new THREE.Color(), krona = hud([[0.02, 0.5], [0.1, 0.5], [0.24, 0.5], [0.4, 0.56]].map(([r, y], n) => Array.from({ length: 15 }, (_, k): P3 => { const a = -(k / 15) * 2 * P, q = n === 3 ? r * [1, 0.92, 0.42][k % 3] : r; return [Math.sin(a) * q, y, Math.cos(a) * q]; })), true, false);
  return ihopLys([lys(fargaMed(krona, (x, _y, z) => c.set(Math.hypot(x, z) < 0.13 ? '#ffcf4a' : '#ffffff')), 0.8), lys(tjocktlov(0.62, '#4fae6a', 0.2, 0.3, 2).translate(0, 0.12, 0), 0.2)]);
}
/** När häckarna har sjunkit slår de ut i blom, i hundarnas färger och några till. De syns bara långt uppifrån, och har därför ingen kant. */
function blomrabatten(vy: Varldsvy, s: ReturnType<typeof iSkogen>, sankt: (x: number, z: number) => number) {
  const { d } = s.lab, TON = ['#7db8ff', '#ffc94f', '#fff1dc', '#ff9fc4', '#7db8ff', '#ffc94f'].map((f) => new THREE.Color(f)), alla: Plats[] = [];
  for (const { a, b } of [...d.fasta, ...d.levande]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.max(1, Math.round(L / 0.95));
    for (let i = 0; i <= N; i++) { const u = i / N, k = alla.length, w = (slump(k, 91) - 0.5) * 0.8; alla.push({ x: a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / L) * w, y: 0.12, z: a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / L) * w, s: 0, vrid: slump(k, 92) * 6, luta: (slump(k, 93) - 0.5) * 0.4, farg: TON[Math.floor(slump(k, 94) * 5.99)], vaken: 1 }); }
  }
  const klunga = new Klunga(vy, blomman(), alla, 0), stor = alla.map((_, k) => 1.1 + slump(k, 95) * 0.7);
  vy.uppdatera.push(() => {
    if (s.trad.fas !== 'vaknar') return void (klunga.g.visible = false);
    alla.forEach((q, k) => { const f = klam(sankt(q.x, q.z) * 1.7 - 0.7); q.s = stor[k] * f * (1 + 0.35 * Math.sin(Math.min(1, f) * P)); });
    klunga.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2, {}, 62, 90);
  });
}
/** Där gick vi: hundarnas egna spår genom labyrinten lyser en stund när man ser den uppifrån. */
function sparen(vy: Varldsvy, ljus: Sken, s: ReturnType<typeof iSkogen>) {
  const { d } = s.lab, N = 44, gick: P3[][] = [[], []], prickar = [0, 1].map((i) => Array.from({ length: N }, () => ljus.ny({ x: 0, y: 0.3, z: 0, golv: 0.05, r: 1.15, gloria: 0.5, farg: FARG[i], fri: true })));
  vy.uppdatera.push((t) => {
    if (s.trad.fas === 'sover') { vy.v.hundar.forEach((h, i) => { const p = gick[i], sist = p.at(-1); if (h.z < d.fran - 1 && h.z > d.till && (!sist || Math.hypot(h.x - sist[0], h.z - sist[2]) > 0.7)) p.push([h.x, 0.3, h.z]); }); return; }
    const f = s.trad.fas === 'vaknar' ? s.trad.t : 99;
    prickar.forEach((rad, i) => rad.forEach((q, k) => {
      const p = gick[i], u = k / (N - 1), a = p[Math.floor(u * (p.length - 1))];
      if (!a || f > 9.4) return void (q.styrka = 0);
      // Ljuset springer samma väg som de gick.
      Object.assign(q, { x: a[0], z: a[2], styrka: 0.85 * klam((f - 2.6 - u * 1.9) * 4) * klam((9.2 - f) / 1.2) * (0.85 + 0.15 * Math.sin(t * 3 + k)) });
    }));
  });
}

/** Öglorna av rot som den stora drar i. nu: den som gör nytta just nu, och vid: gäller knappen den? */
export function rotoglor(vy: Varldsvy, grepp: { id: string; x: number; z: number }[], hittaNu: () => { id: string; x: number; z: number } | undefined, vid: (h: HundLage) => boolean, nara: () => boolean) {
  const kl = vy.v.med('klibb'), oglor = new Strangar(vy, grepp.length, 24, 8, (k, i, j) => new THREE.Color((i + j + k) % 5 === 0 ? '#4f9c80' : (j + k) % 2 ? '#b09a86' : '#c4ad94'), { kant: 0.04, material: rotljus, egna: { glod: () => 0.55 } }), topp = grepp.map((q): P3 => [q.x, 1, q.z]), dras = grepp.map(() => 0);
  const ringar = grepp.map((q) => vy.ring(0.85, 'klibb', 'hall', q.x, 0.05, q.z)), knapp = new Handlingsknapp('klibb', 0.8);
  vy.rot.add(knapp.g);
  grepp.forEach((q, n) => vy.grepp.set(q.id, () => ({ p: topp[n], r: 0.13, ut: 0.45 })));
  vy.uppdatera.push((t, dt) => {
    if (!nara()) { ringar.forEach((r) => r.rita(t, dt, { visa: false, nara: false })); return knapp.rita(t, dt, false, false); }
    const h = vy.v.hundar[kl], nu = hittaNu();
    grepp.forEach((q, n) => {
      const drar = h.fast === q.id, l = Math.hypot(h.x - q.x, h.z - q.z) || 1, lockar = nu === q && !drar && vy.lockar(q.x, q.z, 5, (k) => k.formaga === 'klibb');
      dras[n] += (+drar - dras[n]) * Math.min(1, dt * 7);
      const o = dras[n] + (drar ? 0.03 * Math.sin(t * 17) : 0), dx = ((h.x - q.x) / l) * 0.42 * o, dz = ((h.z - q.z) / l) * 0.42 * o, y = 0.95 - 0.12 * o + (lockar ? 0.05 * Math.sin(t * 5) : 0);
      topp[n] = [q.x + dx, y, q.z + dz];
      oglor.satt(n, mjukVag([[q.x - 0.6, -0.25, q.z + 0.12], [q.x - 0.5 + dx * 0.4, 0.45, q.z + 0.08 + dz * 0.4], [q.x - 0.16 + dx, y, q.z + dz], [q.x + 0.18 + dx, y - 0.02, q.z + dz], [q.x + 0.5 + dx * 0.4, 0.42, q.z - 0.06 + dz * 0.4], [q.x + 0.56, -0.25, q.z - 0.14]], 24), (i) => 0.1 + 0.045 * Math.abs(i / 11.5 - 1));
      ringar[n].rita(t, dt, { visa: nu === q, nara: lockar || drar, haller: drar });
    });
    oglor.klart();
    if (nu) knapp.g.position.set(nu.x, 2.05, nu.z);
    knapp.rita(t, dt, !!nu && !h.fast && vid(h) && Math.hypot(h.x - nu.x, h.z - nu.z) < 6, !!nu && Math.hypot(h.x - nu.x, h.z - nu.z) < INST.forma.radie);
  });
}

export function labyrinten(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), { lab } = s, { d } = lab, { gangar: g, skiva: S } = d, [sk, kl] = [vy.v.med('skall'), vy.v.med('klibb')], mitten = () => (vy.hundpa[0].z + vy.hundpa[1].z) / 2, nara = () => { const z = mitten(); return z < d.fran + 50 && z > d.till - 30; };
  /** Sekunder sedan trädet vaknade. Häckarna sjunker i en våg bort från det, men först när kameran har hunnit upp så att man ser alltihop. */
  let vaknat = s.vaknat ? 99 : 0;
  vy.uppdatera.push((_, dt) => { vaknat = s.vaknat ? vaknat + dt : 0; });
  const sankt = (x: number, z: number) => (vaknat > 4.1 ? mjuk(((vaknat - 4.1) * 24 - Math.hypot(x, z - d.till) + 6) / 12) : 0), hackar = hackarna(vy, lab, sankt, () => s.uggla.lage === 'flyger' || s.trad.fas === 'vaknar', (x, z) => (vaknat ? klam((3 + vaknat * 13 - Math.hypot(x, z - d.till + 8)) / 8) : 0));
  blomrabatten(vy, s, sankt);
  sparen(vy, ljus, s);

  // ---------- Portarna, blommorna och rötterna mellan dem ----------
  rotportar(vy, Object.values(d.portar).map((b) => { const q = Object.values(lab.port).find((p) => p.block === b)!; return { x: b.x, z: b.z, b: b.b - 0.3, oppen: () => q.oppen, darrar: () => Math.max(0, 1 - q.ryck / 0.6), sankt: () => sankt(b.x, b.z) }; }), 5);
  klockblommor(vy, ljus, d.klockor.map(({ p: [x, z] }, n) => ({ x, z, oppen: () => lab.blommar(n), vantar: () => lab.vantar(n), nara: 3.6 })));
  const drog = [0, 0, 0], slog = d.klockor.map((_, n): number => (lab.blommar(n) ? 9 : 0));
  vy.uppdatera.push((_, dt) => { if (!nara()) return; drog.forEach((_t, n) => (drog[n] = lab.drar(n as 0) ? drog[n] + dt : 0)); slog.forEach((_t, n) => (slog[n] = lab.blommar(n) ? slog[n] + dt : 0)); });
  // Rötterna som sover är mörka här, annars svävar de som streck i det svarta. Lyktan och skallet visar dem.
  const VILA = 0.02;
  const fran = (n: number) => (u: number) => loper(u, drog[n] * 2.4, VILA), blom = (n: number) => (u: number) => loper(u, slog[n] * 2.4, VILA), GUL = '#c7ab84';
  ledningar(vy, [
    { p: [[1.84, 0.05, -435.52], [2.08, 0.08, -435.66], [2.04, 0.3, -435.92], [1.95, 0.75, -436.1]], farg: GUL, hur: fran(0) },
    { p: [[1.05, 0.05, -438.5], [1.5, 0.06, -437.8], [1.85, 0.07, -437.1], [1.9, 0.12, -436.7], [1.9, 0.75, -436.35]], hur: blom(0) },
    { p: [[3.65, 0.06, -456.1], [2.3, 0.06, -456.35], [0.9, 0.07, -456.5], [0, 0.06, -456.55], [-0.5, 0.1, -456.6], [-0.55, 0.75, -456.85]], farg: GUL, hur: fran(1) },
    { p: [[-1.45, 0.05, -458.85], [-0.9, 0.06, -458.1], [0, 0.07, -457.85], [0.5, 0.1, -457.5], [0.55, 0.75, -457.2]], hur: blom(1) },
    { p: [[-3.75, 0.05, -460.9], [-2.4, 0.06, -461.35], [-1, 0.07, -461.55], [0, 0.06, -461.6], [0.5, 0.1, -461.8], [0.55, 0.75, -462.05]], hur: blom(2) },
    { p: [[3.7, 0.06, -465.45], [2.6, 0.06, -464.9], [1.3, 0.07, -463.5], [0, 0.06, -462.95], [-0.5, 0.1, -462.7], [-0.55, 0.75, -462.4]], farg: GUL, hur: fran(2) },
    { p: [[-1.55, 0.05, -465.75], [-1, 0.06, -466.4], [-0.6, 0.1, -466.95], [-0.55, 0.75, -467.2]], hur: blom(3) },
    { p: [[-1, 0.06, -466.4], [0, 0.07, -466.8], [0.5, 0.1, -466.95], [0.55, 0.75, -467.2]], hur: (u) => loper(u, slog[3] * 2.4 - 0.4, VILA) },
    { p: [[4.25, 0.06, -465.85], [4.75, 0.08, -466.5], [4.7, 0.75, -467.2]], farg: GUL, hur: fran(2) },
  ]);
  const krokar: G[] = [], [k0, k1, k2, k3] = LABLYKTA.krokar.map((k): P3 => [k.x, k.y, k.z]);
  krokar.push(...rotkrok([4.5, -0.2, -422.5], k0, 21), ...rotkrok([-2.3, -0.2, -435.7], k1, 22), ...rotkrok([0.62, -0.2, -456.6], k2, 23), ...rotkrok([0.62, -0.2, -465.2], k3, 24));
  svarande(vy, krokar, -443, 48);

  // ---------- Det den stora drar i ----------
  rotoglor(vy, d.grepp, () => lab.grepp()[0], (h) => lab.vidGrepp(h), nara);

  // ---------- Skivan och märkena ----------
  const skiva = svarande(vy, stubben(S.r), S.z, 10, 0.03);
  skiva.position.set(S.x, 0, S.z);
  const marke = (vem: 0 | 1, [x, z]: readonly [number, number], var_: THREE.Object3D) => {
    const m = new THREE.Mesh(vaken(lys(tassmarke(vem === sk ? 'skall' : 'klibb', 2.3), 0.9), 1), lysmalat), sken = ljus.ny({ x, y: 0.3, z, golv: 0.05, r: 1.7, gloria: 0, farg: FARG[vem === sk ? 0 : 1], fri: true });
    m.position.set(x, 0.055, z);
    var_.add(m);
    return { m, sken, f: 0 };
  };
  // På skivan finns båda färgerna på båda platserna. Efter första varvet har de bytt sida.
  const paSkivan = ([0, 1] as const).flatMap((varv) => ([0, 1] as const).map((n) => ({ varv, n, vem: ((varv ? 1 - n : n) ? kl : sk) as 0 | 1, ...marke((varv ? 1 - n : n) ? kl : sk, S.marken[n], skiva) }))), iGangen = ([sk, kl] as (0 | 1)[]).map((vem, n) => ({ vem, ...marke(vem, g.marken[n], vy.rot) }));
  vy.uppdatera.push((t, dt) => {
    skiva.rotation.y = lab.skiva.vinkel;
    if (!nara()) return;
    const ritar = (q: { m: THREE.Mesh; sken: Kalla; f: number }, visa: boolean, pa: boolean, x: number, z: number) => {
      q.f = klam(q.f + (visa ? dt : -dt) * 3.5);
      const b = mjuk(q.f), st = pa ? 0.88 : 1 + 0.05 * Math.sin(t * 3.2);
      q.m.visible = q.f > 0.01;
      q.m.scale.set(b * st, 1, b * st);
      Object.assign(q.sken, { x, z, styrka: b * (pa ? 0.75 : 0.36 + 0.08 * Math.sin(t * 3.2)) });
    };
    const w = lab.skiva, visar = lab.port.port.vaken && !lab.klar && w.vrider < 0 && w.varv < 2, vid = (vem: 0 | 1, x: number, z: number) => Math.hypot(vy.v.hundar[vem].x - x, vy.v.hundar[vem].z - z) < 0.8;
    for (const q of paSkivan) { const [x, z] = w.plats(S.marken[q.n]); ritar(q, visar && w.varv === q.varv, vid(q.vem, x, z), x, z); }
    iGangen.forEach((q, n) => { const [x, z] = g.marken[n]; ritar(q, w.varv === 2 && !lab.delat && !lab.klar && !lab.hack.mitt.mal, vid(q.vem, x, z), x, z); });
  });

  // ---------- Det som visar vägen ----------
  svarssvampar(vy, ljus, d.svampar.map(([x, z], n) => ({ x, z, s: 1.05, nu: () => lab.ratta[n] })));
  // Eldflugorna som flyger före dem som har letat länge.
  const N = 16, flugor = Array.from({ length: N }, (_, i) => ljus.ny({ x: 0, y: 1, z: 0, golv: 0.02, r: 0.8, gloria: 0.42, farg: i % 4 ? LJUS.eld : '#fff3c4', fri: true }));
  let vag: P3[] = [], syns = 0, nr = 0;
  vy.uppdatera.push((t, dt) => {
    syns = klam(syns + (lab.visar && nara() ? dt / 0.8 : -dt / 1.2));
    if (syns <= 0) return void flugor.forEach((q) => (q.styrka = 0));
    if (lab.visar && nr++ % 12 === 0) { const h = vy.v.hundar[sk], p = lab.nat.vagen(h.x, h.z, lab.slut()); if (p.length > 3) vag = mjukVag([[h.x, 1.2, h.z], ...p.filter((_, i) => i % 3 === 2).map(([x, z]): P3 => [x, 1.1, z])], 60); }
    if (!vag.length) return;
    flugor.forEach((q, i) => {
      const u = (t * 0.16 + i / N) % 1, [x, y, z] = vag[Math.floor(u * (vag.length - 1))];
      Object.assign(q, { x: x + Math.sin(t * 2.1 + i * 2) * 0.3, y: y + Math.sin(t * 2.9 + i) * 0.25, z: z + Math.cos(t * 1.7 + i * 3) * 0.3, styrka: syns * Math.sin(u * P) * 0.9 });
    });
  });
  // Bakom häckarna, där ingen kommer in, sitter det några och tittar på.
  nattdjur(vy, ljus, [{ x: -12.6, y: 0.3, z: -429.4 }, { x: -12.2, y: 0.28, z: -430.3, s: 0.78 }, { x: 12.7, y: 0.3, z: -426.6, s: 0.9 }, { x: 8.3, y: 0.3, z: -440.2 }, { x: 9.2, y: 0.28, z: -440.6, s: 0.8 }, { x: -8.4, y: 0.3, z: -455.5, s: 0.9 }]);
  return hackar;
}
