import * as THREE from 'three';
import { INST } from '../installningar';
import { HOTAPP, hoplats } from '../regler/hogar';
import type { Vallning } from '../regler/vallning';
import { appeltrad, flack, KRONA } from './bondgard';
import { angsblomma, boll, brada, cyl, farga, ihop, kantad, kontur, konturform, lada, malat, markfarg, pa, ring, sak, slump, stra, utanSkugga } from './former';
import { far, farben, manga, rena } from './gardsdjur';
import { hohog, losa } from './halm';
import { flytta } from './klippor';
import { Visare } from './pilar';
import { Slang } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Fåren som ska vallas: staketet tvärs över åkern, grinden över vägen, fårens egen grind med spaken, och fåren själva. */
type G = THREE.BufferGeometry;
type P2 = [x: number, z: number];
const P = Math.PI, TRA = ['#c6aa84', '#b4966f', '#d4bc96'], ROD = '#d8453a', VIT = '#fff3dc', GUL = '#f2a91e', LJUSGUL = '#ffc552', JARN = '#4a4452';
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mellan = (a: number, b: number, f: number) => a + (b - a) * f, narmare = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
/** Staketets höjd, och på vilken höjd brädorna sitter. Mellan dem ser man hagen. */
const H = 2.15, RAD = [0.36, 0.84, 1.32, 1.8];
/** Fårens grind: så hög är den, så högt lyfts den, och där sitter bjälken som den hänger i. */
const HOG = 1.66, LYFT = 1.72, BALK = 4.05;

export const stolpe = (h: number, r: number, f: string, topp: string, n = 10): G[] => [cyl(r, r * 1.18, h, f, n).translate(0, h / 2 - 0.08, 0), pa(boll(r * 1.12, topp, n), 0, h - 0.07, 0, [0, 0, 0], [1, 0.55, 1])];
/** Ett brädstaket mellan två punkter. Brädorna sitter lite snett, som när någon har spikat för hand. */
export function staket([xa, za]: P2, [xb, zb]: P2, n: number, sist = true): G[] {
  const l = Math.hypot(xb - xa, zb - za), v = Math.atan2(za - zb, xb - xa), antal = Math.max(1, Math.round(l / 1.95)), d = l / antal, ut: G[] = [];
  for (let k = 0; k <= antal - (sist ? 0 : 1); k++) ut.push(...stolpe(H + slump(k, n) * 0.16, 0.12, TRA[(k + n) % 3], '#e7d6b6', 8).map((g) => pa(g, k * d, 0, 0, [0, 0, (slump(k, n + 1) - 0.5) * 0.05])));
  for (let k = 0; k < antal; k++) RAD.forEach((y, i) => ut.push(pa(brada(d + 0.14, 0.2, 0.07, TRA[(k * 2 + i + n) % 3]), (k + 0.5) * d, y + (slump(k * 4 + i, n) - 0.5) * 0.06, 0.13 + (k % 2) * 0.035, [0, 0, (slump(k * 4 + i, n + 2) - 0.5) * 0.045])));
  return ut.map((g) => pa(g, xa, 0, za, [0, v, 0]));
}
/** Ett blad i en grind: en ram med liggande brädor och en bräda på snedden. Går från origo åt höger. Med `bada` är baksidan likadan, så att bladet också kan sitta på andra sidan. */
const blad = (b: number, h: number, f: string, ram: string, antal: number, bada = false): G[] => [
  ...Array.from({ length: antal }, (_, i) => pa(lada(b, (h / antal) * 0.62, 0.07, f, 0.03), b / 2, ((i + 0.5) / antal) * h, 0)),
  ...(bada ? [1, -1] : [1]).flatMap((s) => [...[0.08, b - 0.08].map((x) => pa(lada(0.17, h + 0.04, 0.1, ram, 0.03), x, h / 2, s * 0.05)), pa(lada(Math.hypot(b - 0.3, h - 0.2), 0.15, 0.06, ram, 0.03), b / 2, h / 2, s * 0.09, [0, 0, Math.atan2(h - 0.2, b - 0.3)])]),
];
/** Ett litet får i trä, sett från sidan med nosen åt höger. Ett för varje får som ska in. */
const farfigur = (): G => ihop([
  ...([[-0.27, 0.36, 0.16], [-0.12, 0.46, 0.18], [0.07, 0.47, 0.18], [0.22, 0.37, 0.16], [0, 0.31, 0.2], [-0.24, 0.29, 0.13], [0.17, 0.28, 0.14]] as const).map(([x, y, r]) => pa(cyl(r, r, 0.12, '#fffaf0', 14), x, y, 0, [P / 2, 0, 0])),
  pa(cyl(0.12, 0.12, 0.17, '#5a4650', 14), 0.42, 0.45, 0, [P / 2, 0, 0], [1.25, 1, 0.92]), pa(cyl(0.05, 0.05, 0.2, '#5a4650', 8), 0.33, 0.55, 0, [P / 2, 0, 0], [1.7, 1, 0.8]), ...[-0.23, -0.1, 0.09, 0.2].map((x) => pa(lada(0.075, 0.24, 0.1, '#5a4650', 0.02), x, 0.1, 0)),
]);

export function vallningen(vy: Varldsvy, pensel: Pensel) {
  for (const q of vy.v.vallningar) {
    marken(vy, pensel, q);
    vaggrinden(vy, pensel, q);
    fargrinden(vy, pensel, q);
    flocken(vy, q);
  }
}

// ---------- Det som står still ----------
function marken(vy: Varldsvy, { stort, smatt, vaxt }: Pensel, { v }: Vallning) {
  const { vag, grind: g, hage: [x0, x1, z0, z1] } = v, B = vag.b / 2 + 0.15, [hx, hz] = hoplats(v.hem);
  // Tvärs över hela banan och ut i majsen på båda sidor, och runt hagen.
  stort(g.z, ...staket([-16.4, g.z], [vag.x - B, g.z], 1, false), ...staket([vag.x + B, g.z], [g.x - g.b / 2 - 0.1, g.z], 2, false).slice(2), ...staket([g.x + g.b / 2 + 0.1, g.z], [x1, g.z], 3).slice(2));
  stort((z0 + z1) / 2, ...staket([x0, z0], [x0, z1], 4, false).slice(2));
  stort(z0, ...staket([x0, z0], [x1, z0], 5), ...staket([x1, z0], [x1, z1], 6, false).slice(2));
  const m = new THREE.Mesh(farga(flack([x0 + 0.1, x1 + 2, z0 + 0.1, z1 - 0.1], 0.3, 0.014, 3), '#ffffff'), markfarg);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: (z0 + z1) / 2, d: z1 - z0 + 1 });
  for (let i = 0; i < 90; i++) {
    const x = x0 + 0.6 + slump(i, 11) * (x1 - x0 - 1), z = z0 + 0.5 + slump(i, 12) * (z1 - z0 - 1);
    if (i % 3) smatt(z, pa(angsblomma(0.2 + slump(i, 3) * 0.16, ['#fffdf4', '#ffd94a', '#fffdf4', '#ff9ec4'][i % 4]), x, 0, z, [0, i, 0]));
    else smatt(z, ...[-1, 0, 1].map((k) => pa(stra(0.32 + slump(i, k + 20) * 0.3, k * 0.14, '#6ab040', 0.05, undefined, [3, 3]), x + k * 0.09, 0, z, [0, slump(i, 4) * 3, 0])));
  }
  stort(z0 + 1.6, ...appeltrad().map((d) => pa(d, x1 - 6.4, 0, z0 + 1.6, [0, 1, 0])));
  vy.skymmare.push({ x: x1 - 6.4, z: z0 + 1.6, ...KRONA });
  // Höet på vägen som de står och äter av.
  vaxt(hz, flytta({ stort: [], halm: HOTAPP.map(([x, z, r, h, n]) => hohog(r, h, n).translate(x, 0, z)), smatt: [...losa(1.3, 0.5, 4, 46), ...losa(0.62, 0.2, 9, 16).map((g) => g.translate(-1.15, 0, 0.5)), ...losa(1.75, 0, 3, 24)] }, hx, hz));
}

// ---------- Grinden över vägen ----------
/** Två grindblad, och tvärs över dem en regel med ett får i trä för varje får. Fåren tänds ett i taget, och när alla lyser dras regeln åt sidan. */
function vaggrinden(vy: Varldsvy, { stort }: Pensel, q: Vallning) {
  const { vag } = q.v, B = vag.b / 2, n = q.far.length, Y = 2.3, fram = 0.34, DRAG = 2 * B + 0.7;
  stort(vag.z, ...[-1, 1].flatMap((s) => stolpe(2.95, 0.21, ROD, VIT).map((g) => pa(g, vag.x + s * (B + 0.12), 0, vag.z + 0.06))), // Järnen som regeln löper i: två vid grinden och två längs staketet, dit den dras.
    ...[B + 0.12, -B - 0.12, -B - 2.5, -B - 4.9].flatMap((x, i) => [pa(ring(0.24, 0.055, JARN), vag.x + x, Y, vag.z + fram, [0, P / 2, 0]), ...(i > 1 ? stolpe(Y - 0.2, 0.09, TRA[i % 3], TRA[2]).map((g) => pa(g, vag.x + x, 0, vag.z + fram)) : [pa(lada(0.12, 0.12, 0.3, JARN, 0.02), vag.x + x, Y, vag.z + 0.12)])]));
  // Den högra är samma blad, vänt ett halvt varv.
  const halvor = manga(vy, ihop(blad(B - 0.04, 1.98, ROD, VIT, 5, true)), 2, 0.04), par = new THREE.Group();
  halvor.m.frustumCulled = halvor.k.frustumCulled = false;
  par.add(halvor.m, halvor.k);
  vy.lagg(par, 0, 0, vag.z);
  const regel = new THREE.Group(), L = 2 * B, bit = (L + 1.1) / 9;
  regel.add(sak(ihop([...Array.from({ length: 9 }, (_, i) => pa(lada(bit + 0.01, 0.19, 0.17, i % 2 ? VIT : ROD, 0.03), (i + 0.5) * bit - 0.55, 0, 0)), ...[-0.62, L + 0.62].map((x) => pa(boll(0.19, '#8d8896', 14), x, 0, 0, [0, 0, 0], [0.75, 1, 1]))]), 0.035));
  utanSkugga(regel);
  const form = konturform(farfigur()), fig = new THREE.InstancedMesh(form, malat, n), kant = new THREE.InstancedMesh(form, kontur(0.03), n), o = new THREE.Object3D(), slackt = new THREE.Color('#6f5a4e'), tant = new THREE.Color('#ffffff'), c = new THREE.Color();
  kant.instanceMatrix = fig.instanceMatrix;
  fig.frustumCulled = kant.frustumCulled = false;
  regel.add(fig, kant);
  vy.lagg(regel, vag.x - B, Y, vag.z + fram);
  const ljus = q.far.map(() => +q.klar), studs = q.far.map(() => 0);
  let sedan = q.klar ? 9 : -1, ute = +q.klar, fart = 0, oppen = +q.klar, svang = 0;
  vy.uppdatera.push((_, dt) => {
    if (!regel.visible) return;
    const inne = q.far.filter((f) => f.inne).length, forr = sedan;
    sedan = inne === n ? Math.max(0, sedan) + dt : -1;
    // Regeln dras undan med ett ryck och slår i stoppet, så att träfåren skuttar till. Sedan slår grinden upp bakåt, hela vägen mot staketet.
    fart = (fart + ((sedan > 0.35 ? 1 : 0) - ute) * 95 * dt) * Math.exp(-dt * 13);
    ute = Math.max(0, ute + fart * dt);
    if (forr < 0.68 && sedan >= 0.68 && sedan < 2) studs.fill(1);
    svang = (svang + ((sedan > 0.7 ? 1 : 0) - oppen) * 42 * dt) * Math.exp(-dt * 7.5);
    oppen = klam(oppen + svang * dt, 0, 1.03);
    regel.position.x = vag.x - B - ute * DRAG;
    [-1, 1].forEach((s, i) => {
      o.position.set(vag.x + s * B, 0.1, 0);
      o.rotation.set(0, s < 0 ? oppen * 2.9 : P - oppen * 2.9, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      halvor.m.setMatrixAt(i, o.matrix);
    });
    halvor.m.instanceMatrix.needsUpdate = true;
    o.rotation.y = 0;
    for (let i = 0; i < n; i++) {
      if (i < inne && ljus[i] === 0) (studs[i] = 1), vy.puff(vag.x - B + (i + 0.5) * (L / n), Y + 0.6, vag.z + fram, '#ffd257', 9, 3.2);
      ljus[i] = i < inne ? Math.min(1, ljus[i] + dt * 7 + 0.001) : 0;
      studs[i] = Math.max(0, studs[i] - dt * 2.1);
      const hopp = Math.abs(Math.sin((1 - studs[i]) * 2 * P)) * studs[i];
      o.position.set((i + 0.5) * (L / n), 0.09 + hopp * 0.42, 0);
      o.rotation.z = Math.sin((1 - studs[i]) * 9) * studs[i] * 0.22;
      o.scale.setScalar(0.92 + 0.1 * ljus[i]);
      o.updateMatrix();
      fig.setMatrixAt(i, o.matrix);
      fig.setColorAt(i, c.copy(slackt).lerp(tant, ljus[i]));
    }
    fig.instanceMatrix.needsUpdate = true;
    fig.instanceColor!.needsUpdate = true;
  });
}

// ---------- Fårens grind och spaken ----------
/** En hel grind i en port med tak. Repet går från grinden över två trissor till spaken: dras den ner lyfts grinden rakt upp, och fåren springer in under den. */
function fargrinden(vy: Varldsvy, { stort }: Pensel, q: Vallning) {
  const { grind: g, rep } = q.v, B = g.b / 2, S = B + 0.21, HJUL = 0.21, FRAM = g.z + 0.4, AXEL = 0.3, ARM = 1.42;
  // Porten: två grova stolpar på varsin sten, en bjälke med snedsträvor och ett litet tak av spån.
  stort(g.z, ...[-1, 1].flatMap((s) => [
    pa(lada(0.42, BALK, 0.44, VIT, 0.05), g.x + s * S, BALK / 2 - 0.04, g.z), pa(lada(0.6, 0.3, 0.62, '#b3aaa0', 0.09), g.x + s * S, 0.08, g.z), pa(lada(0.16, 0.95, 0.16, GUL, 0.04), g.x + s * (S - 0.42), BALK - 0.5, g.z, [0, 0, s * 0.78]),
  ]), pa(lada(2 * S + 0.9, 0.3, 0.34, GUL, 0.05), g.x, BALK, g.z), ...taket(2 * S + 1.5).map((d) => pa(d, g.x, BALK + 0.2, g.z)));
  vy.skymmare.push(...[-1, 0, 1].map((k) => ({ x: g.x + k * S, z: g.z, r: 0.9, botten: BALK, topp: BALK + 0.9 })));
  // Spaken sitter i en stock med en skåra, mellan två järn.
  stort(rep.z, pa(cyl(0.3, 0.34, 0.42, (_x, y) => (y > 0.19 ? '#dcb384' : '#8a5a34'), 16), rep.x, 0.17, rep.z), ...[-1, 1].map((s) => pa(lada(0.07, 0.3, 0.3, JARN, 0.03), rep.x + s * 0.13, 0.46, rep.z)));
  // Grinden i ett stycke: fyra brädor, en ram, en sned bräda och en skylt med ett får.
  const skylt = [pa(cyl(0.5, 0.5, 0.07, GUL, 28), g.b / 2 - 0.05, HOG / 2, 0.14, [P / 2, 0, 0]), kantad(pa(cyl(0.41, 0.41, 0.04, '#6fb04c', 28), g.b / 2 - 0.05, HOG / 2, 0.18, [P / 2, 0, 0]), 0.3), kantad(pa(farfigur(), g.b / 2 - 0.09, HOG / 2 - 0.27, 0.23, [0, 0, 0], [0.8, 0.8, 0.5]), 0.45)];
  const bladet = vy.lagg(sak(ihop([...blad(g.b - 0.1, HOG, VIT, GUL, 4), ...skylt].map((d) => kantad(d).translate(-g.b / 2 + 0.05, 0, 0))), 0.038), g.x, 0.1, g.z);
  const spak = vy.lagg(utanSkugga(sak(ihop([cyl(0.06, 0.075, ARM, '#8a5a34', 10).translate(0, ARM / 2, 0), pa(boll(0.2, GUL, 16), 0, ARM + 0.08, 0), pa(ring(0.085, 0.045, VIT), 0, ARM - 0.12, 0, [P / 2, 0, 0]), pa(ring(0.085, 0.04, JARN), 0, 0.72, 0, [P / 2, 0, 0])]), 0.035)), rep.x, AXEL + 0.16, rep.z);
  // Trissorna snurrar när repet går, så att man ser åt vilket håll det drar.
  const trissor = manga(vy, ihop([pa(ring(HJUL, 0.055, JARN), 0, 0, 0), pa(cyl(HJUL - 0.02, HJUL - 0.02, 0.05, LJUSGUL, 20), 0, 0, 0, [P / 2, 0, 0]), ...[0, 1].map((k) => pa(lada(0.34, 0.06, 0.09, '#a5713f', 0.02), 0, 0, 0, [0, 0, k * (P / 2)])), pa(cyl(0.05, 0.05, 0.14, JARN, 10), 0, 0, 0, [P / 2, 0, 0])]), 2, 0.03);
  const hjul = new THREE.Group(), o = new THREE.Object3D(), T: [number, number][] = [[g.x + HJUL, BALK - 0.3], [g.x + S + 0.46, BALK - 0.3]];
  trissor.m.frustumCulled = trissor.k.frustumCulled = trissor.m.castShadow = false;
  hjul.add(trissor.m, trissor.k);
  vy.lagg(hjul, 0, 0, FRAM);
  stort(g.z, pa(lada(0.1, 0.1, 0.44, JARN, 0.02), T[0][0], T[0][1], g.z + 0.2), pa(lada(0.5, 0.12, 0.12, JARN, 0.02), T[1][0] - 0.2, T[1][1] + 0.02, g.z + 0.16), pa(lada(0.1, 0.1, 0.3, JARN, 0.02), T[1][0], T[1][1], g.z + 0.28));
  const ljus = new THREE.Color('#f3e2b4'), mork = new THREE.Color('#cfae6e'), N = 44, lina = new Slang(N, 7, (i, j) => ((i + j) % 3 ? ljus : mork), 0.026), punkter = Array.from({ length: N }, () => new THREE.Vector3());
  vy.lagg(utanSkugga(lina.g), 0, 0, 0);
  vy.bitar.at(-1)!.z = g.z;
  const krets = vy.ring(1.05, 'klibb', 'hall', rep.x, 0.06, rep.z), pil = new Visare('klibb'), hall = () => vy.v.hundar.some((h) => h.fast === rep.id);
  vy.lagg(pil.g, rep.x, 3, rep.z);
  vy.grepp.set(rep.id, () => ({ p: [rep.x, spak.position.y + Math.cos(spak.rotation.x) * 1.02, rep.z + Math.sin(spak.rotation.x) * 1.02], r: 0.1, ut: 0.36 }));
  const vagen = Array.from({ length: 16 }, () => new THREE.Vector3()), langd = new Float32Array(16);
  let f = 0, fart = 0, lust = 0, uppe = false;
  vy.uppdatera.push((t, dt) => {
    if (!bladet.visible) return;
    const drag = mellan(q.nerForr, q.ner, vy.andel), nara = !q.klar && vy.lockar(rep.x, rep.z, INST.forma.radie, (k) => k.formaga === 'klibb');
    // Den faller aldrig ner på ett får som är på väg in.
    const under = f > 0.4 && q.far.some((s) => Math.abs(s.z - g.z) < 1.15 && Math.abs(s.x - g.x) < B + 0.4), mal = under ? 1 : drag;
    // Upp går den i ett ryck, och ner faller den och studsar till.
    fart = (fart + (mal - f) * (mal > f ? 230 : 150) * dt) * Math.exp(-dt * (mal > f ? 14 : 9));
    f += fart * dt;
    if (f < 0) {
      if (fart < -1.2) for (const s of [-1, 0, 1]) vy.puff(g.x + s * B * 0.7, 0.1, g.z + 0.2, '#e0c48e', 3, 2);
      (f = 0), (fart = Math.abs(fart) * 0.32);
    }
    if (f > 0.9 !== uppe && (uppe = !uppe)) vy.puff(g.x, 0.3, g.z, '#fff6d8', 5, 2.2);
    lust += ((nara && !hall() ? 1 : 0) - lust) * Math.min(1, dt * 5);
    const vagg = Math.sin(t * 4.2) * lust, y = 0.1 + f * LYFT + Math.max(0, vagg) * 0.05;
    bladet.position.y = y;
    bladet.rotation.z = Math.sin(t * 9) * 0.012 * klam(f * 3) * klam(Math.abs(fart) * 0.4 + 0.15);
    spak.rotation.x = mellan(-0.42, 0.74, klam(drag * 0.3 + f * 0.7, -0.05, 1.06)) + vagg * 0.07;
    T.forEach(([x, hy], i) => {
      o.position.set(x, hy, 0);
      o.rotation.set(0, 0, -(y * 1.1) / HJUL);
      o.updateMatrix();
      trissor.m.setMatrixAt(i, o.matrix);
    });
    trissor.m.instanceMatrix.needsUpdate = true;
    // Repet: rakt upp från grinden, över båda trissorna och ner till spaken. Punkterna ligger jämnt längs vägen.
    const [[x1, y1], [x2, y2]] = T, r = HJUL + 0.045;
    vagen[0].set(g.x - 0.045, y + HOG - 0.05, g.z + 0.12);
    vagen[1].set(g.x - 0.045, Math.max(y + HOG + 0.06, y1 - 0.5), FRAM - 0.02);
    for (let i = 0; i < 6; i++) vagen[2 + i].set(x1 - Math.cos((i / 5) * (P / 2)) * r, y1 + Math.sin((i / 5) * (P / 2)) * r, FRAM);
    for (let i = 0; i < 7; i++) vagen[8 + i].set(x2 + Math.sin((i / 6) * 1.9) * r, y2 + Math.cos((i / 6) * 1.9) * r, FRAM);
    vagen[15].set(rep.x, spak.position.y + Math.cos(spak.rotation.x) * 0.72, rep.z + Math.sin(spak.rotation.x) * 0.72);
    for (let i = 1; i < 16; i++) langd[i] = langd[i - 1] + vagen[i].distanceTo(vagen[i - 1]);
    const slak = 0.22 * (1 - klam(drag * 1.4)) + 0.02;
    let n = 1;
    punkter.forEach((p, i) => {
      const s = (i / (N - 1)) * langd[15];
      while (n < 15 && langd[n] < s) n++;
      const k = klam((s - langd[n - 1]) / (langd[n] - langd[n - 1] || 1));
      p.lerpVectors(vagen[n - 1], vagen[n], k);
      if (n === 15) p.y = Math.max(0.07, p.y - 4 * slak * k * (1 - k));
    });
    lina.satt(punkter, () => 0.045);
    krets.rita(t, dt, { visa: !q.klar && !vy.film, nara, haller: hall() });
    // Har någon skrämt fåren fram till en stängd grind behövs det en som drar i spaken.
    pil.rita(t, dt, !vy.film && !q.klar && !hall() && q.lugna < 9);
  });
}
/** Portens tak: tre rader spån på varje sida och en nock. */
function taket(b: number): G[] {
  const D = 0.86, h = 0.62, lut = Math.atan2(h, D), l = Math.hypot(D, h), ut: G[] = [];
  for (const s of [-1, 1]) for (let rad = 0; rad < 3; rad++) for (let i = 0; i < 9; i++) {
    const w = b / 9, u = ((rad + 0.5) / 3) * l;
    ut.push(pa(brada(w + 0.02, 0.09, l / 3 + 0.12, ['#c8503a', '#b9452f', '#d8604a'][(i * 2 + rad * 3 + (s > 0 ? 1 : 0)) % 3]), (i - 4) * w + (rad % 2 ? w * 0.18 : -w * 0.18), h - Math.sin(lut) * u + (3 - rad) * -0.012 + slump(i, rad + 3) * 0.02, s * Math.cos(lut) * u, [s * lut, (slump(i, rad) - 0.5) * 0.05, 0]));
  }
  return [...ut, pa(lada(b + 0.16, 0.14, 0.2, VIT, 0.05), 0, h + 0.05, 0), ...[-1, 1].flatMap((k) => [-1, 1].map((s) => pa(lada(0.12, 0.17, l + 0.1, VIT, 0.03), k * (b / 2 + 0.04), h / 2 + 0.03, (s * D) / 2, [s * lut, 0, 0])))];
}

// ---------- Fåren ----------
function flocken(vy: Varldsvy, q: Vallning) {
  const n = q.far.length, art = far(false), g = new THREE.Group(), kropp = manga(vy, art.kropp, n, art.kant), huvud = manga(vy, art.huvud!, n, art.kant), ben = manga(vy, farben(), n * 4, 0.03);
  for (const d of [kropp, huvud, ben]) {
    d.m.frustumCulled = d.k.frustumCulled = false;
    g.add(d.m, d.k);
  }
  // Kroppens skugga räcker.
  huvud.m.castShadow = ben.m.castShadow = false;
  vy.rot.add(g);
  const { hage: [, , z0], yta } = q.v;
  vy.bitar.push({ g, z: (z0 + yta[3]) / 2, d: yta[3] - z0 });
  const o = new THREE.Object3D(), hals = new THREE.Object3D(), lar = [-1, 1].flatMap((s) => [0.34, -0.42].map((z) => { const b = new THREE.Object3D(); b.position.set(s * 0.24, 0.55, z); o.add(b); return b; }));
  for (const d of [o, hals]) d.rotation.order = 'YXZ';
  hals.position.set(...art.nacke!);
  o.add(hals);
  // Den som sover har ögonlock, och en bubbla vid nosen som växer när den andas ut.
  const sovare = n - 1, lock = new THREE.Mesh(ihop([-1, 1].map((s) => rena(pa(boll(0.084, '#6b525c', 10), s * 0.135, 0.135, 0.315, [0, s * 0.5, 0], [0.85, 1.05, 0.72]), false))), malat), bubbla = utanSkugga(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#cdeefc', transparent: true, opacity: 0.72 })));
  const blank = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  blank.position.set(-0.4, 0.45, 0.72);
  bubbla.add(blank);
  lock.matrixAutoUpdate = false;
  g.add(lock, bubbla);
  const krets = vy.ring(1.45, 'skall', 'klick', 0, 0.07, q.v.hem[0][1]), pil = new Visare('skall');
  vy.lagg(pil.g, 0, 3.2, q.v.hem[0][1]);
  const lagen = q.far.map((f, i) => ({ fas: i, lut: 0, hopp: 0, huvud: 1, vrid: 0, ligg: +f.sover, stuk: 0, radd: f.radd, luft: false, sover: f.sover })), skallare = vy.v.med('skall');
  const nosp = new THREE.Vector3();
  let nyss: number | null = null;
  vy.uppdatera.push((t, dt) => {
    const sist = q.sist, dit = !vy.film && !q.klar && !!sist && q.lugna > 0.75;
    if (sist) {
      // Ringen är runt fåret som är längst bort, och flyttar sig mjukt till nästa.
      const nr = q.far.indexOf(sist), k = nyss === nr ? 1 : Math.min(1, dt * 9), r = krets.g.parent!;
      r.position.x = mellan(r.position.x, sist.x, k);
      r.position.z = mellan(r.position.z, sist.z, k);
      if (Math.hypot(r.position.x - sist.x, r.position.z - sist.z) < 0.1) nyss = nr;
      pil.g.position.set(r.position.x, 2.9, r.position.z);
    }
    const h = vy.v.hundar[skallare];
    krets.rita(t, dt, { visa: dit, nara: dit && Math.hypot(h.x - sist!.x, h.z - sist!.z) < INST.forma.radie });
    pil.rita(t, dt, dit && q.oppen, -P / 2);
    if (!g.visible) return;
    q.far.forEach((f, i) => {
      const l = lagen[i], x = mellan(f.forr.x, f.x, vy.andel), y = mellan(f.forr.y, f.y, vy.andel), z = mellan(f.forr.z, f.z, vy.andel), v = f.forr.vinkel + narmare(f.vinkel - f.forr.vinkel) * vy.andel, s = f.storlek, luft = f.hopp >= 0;
      if (f.radd > l.radd + 0.4 || (l.sover && !f.sover)) {
        l.hopp = 1;
        vy.puff(x, 0.15, z, '#e0c48e', 4, 2.4);
        if (l.sover) vy.puff(bubbla.position.x, bubbla.position.y, bubbla.position.z, '#cdeefc', 7, 2);
      }
      if (l.luft && !luft) l.stuk = 1;
      Object.assign(l, { radd: f.radd, sover: f.sover, luft });
      l.hopp = Math.max(0, l.hopp - dt * 3.4);
      l.stuk = Math.max(0, l.stuk - dt * 4);
      l.ligg += ((f.sover ? 1 : 0) - l.ligg) * Math.min(1, dt * 11);
      const gar = klam(f.fart / 0.5), ilar = klam((f.fart - 2) / 2);
      l.fas += (f.fart * dt * mellan(5.2, 2.9, ilar)) / s;
      const nara = vy.v.hundar.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)), avst = Math.hypot(nara.x - x, nara.z - z);
      const betar = !luft && gar < 0.3 && !f.sover && (f.inne || q.lugna > INST.vall.lugn), mumsa = Math.sin(t * 1.1 + i * 2.3) > -0.55, vaken = !f.inne && avst < 3.6;
      // Framme vid en stängd grind tittar de på den. Annars tittar de efter hunden som är närmast.
      const titta = f.sover ? 0.5 : (vaken || (!betar && !f.inne && gar < 0.3)) && Math.abs(narmare(v - P)) > 0.5 ? klam(narmare(Math.atan2(nara.x - x, nara.z - z) - v), -1.1, 1.1) : 0;
      const mal = f.sover ? 0.92 : betar && mumsa && !vaken ? 1 : luft ? 0.1 : ilar ? 0.12 : -0.06, tid = Math.min(1, dt * 6);
      l.huvud += (mal - l.huvud) * tid;
      l.vrid += (titta - l.vrid) * tid;
      const andas = Math.sin(t * 1.7), hopp = Math.sin(l.hopp * P), stuk = Math.sin(l.stuk * P) * l.stuk;
      const guppa = ilar * Math.abs(Math.sin(l.fas)) * 0.17 + (gar - ilar) * Math.abs(Math.sin(l.fas)) * 0.05;
      o.position.set(x, y + (guppa + hopp * 0.42 - l.ligg * 0.37) * s, z);
      // Den reser sig i avstampet och landar med framhovarna först.
      l.lut += ((luft ? mellan(-0.6, 0.5, f.hopp) : 0) - l.lut) * Math.min(1, dt * 16);
      o.rotation.set(l.lut + ilar * Math.sin(l.fas * 2) * 0.09 - hopp * 0.14, v, Math.sin(l.fas) * 0.04 * gar);
      o.scale.set(s * (1 + stuk * 0.1), s * (1 + hopp * 0.09 - stuk * 0.2 + l.ligg * andas * 0.025), s * (1 + stuk * 0.06));
      hals.rotation.set(l.huvud * art.ater + (betar && mumsa ? Math.sin(t * 8.5 + i) * 0.05 : 0) + l.ligg * andas * 0.03, l.vrid, 0);
      // Benen: två och två i galopp, korsvis när de går, utsträckta i hoppet och invikta under den som ligger.
      const ut = Math.min(0.85, 0.3 + f.fart * 0.13) * gar;
      lar.forEach((b, k) => {
        const fram = k % 2 === 0, sida = k < 2 ? 0 : P, steg = Math.sin(l.fas + mellan(fram ? sida : sida + P, fram ? 0 : P * 0.8, ilar));
        b.rotation.x = luft ? (fram ? mellan(-1.25, -0.5, f.hopp) : mellan(0.6, 1.2, Math.sin(f.hopp * P))) : steg * ut * (1 - l.ligg) + (hopp * 0.5 + l.ligg * 1.45) * (fram ? -1 : 1);
      });
      o.updateMatrixWorld();
      kropp.m.setMatrixAt(i, o.matrixWorld);
      huvud.m.setMatrixAt(i, hals.matrixWorld);
      lar.forEach((b, k) => ben.m.setMatrixAt(i * 4 + k, b.matrixWorld));
      if (i !== sovare) return;
      lock.visible = bubbla.visible = l.ligg > 0.6;
      lock.matrix.copy(hals.matrixWorld);
      lock.matrixWorldNeedsUpdate = true;
      const luftig = 0.07 + 0.15 * (0.5 - 0.5 * andas) ** 1.5;
      bubbla.position.copy(nosp.set(0.05, -0.03, 0.64 + luftig * 0.8).applyMatrix4(hals.matrixWorld));
      bubbla.scale.setScalar(luftig);
    });
    for (const d of [kropp, huvud, ben]) d.m.instanceMatrix.needsUpdate = true;
  });
}
