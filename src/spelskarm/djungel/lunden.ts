import * as THREE from 'three';
import { bortom } from '../../regler/djungel/stenarna';
import { DJUNGEL, KLIPPA, RAVIN, RUINEN, SIDOHYLLA, STRANDEN } from '../../varldar/djungeln';
import { kantad, pa, slump } from '../former';
import type { Scen } from './del';
import { Stilla } from '../oken/stilla';
import { BERG, F, GRON, VULKAN, vulkansten } from './farg';
import { avstand, GYTTJOR, iGyttja, OARNA, VATTEN, golvet, yta } from './mark';
import { mossalangs, runt, stenlangs, tvars } from './oform';
import { P, blomklunga, jatteblomma, jattetrad, lian, lov, mossten, ormbunke, stenvagg, storblad_, svamp, tradormbunke, type G } from './vaxter';

/** Det som växer längs vägen: jätteträd, ormbunkar, lianer och blommor. Formerna räknas ut en gång och ställs ut många gånger. */
/** Flockens stigar går rakt genom grönskan, så där växer inget. */
const paStigen = (z: number, luft: number) => DJUNGEL.flock.stigar.some((q) => Math.abs(z - q.z) < q.halv + luft);
export function lunden({ vy, fast }: Scen) {
  const S = (g: G, x: number, z: number, v = 0, s = 1, y = yta(x, z)) => fast.stort.lagg(g.clone(), x, y, z, v, s), Q = (g: G, x: number, z: number, v = 0, s = 1, y = yta(x, z)) => fast.pynt.lagg(g.clone(), x, y, z, v, s), B = (g: G, x: number, z: number, v = 0, s = 1, y = yta(x, z)) => fast.bort.lagg(g.clone(), x, y, z, v, s);
  const trad = [0, 1, 2].map((n) => jattetrad(16, 1.15 + n * 0.22, n * 2.3)), bort = [0, 1].map((n) => jattetrad(17, 1.3, n * 3 + 1, ['#5d5a5e', '#8b8a7c'])), [krona, langtbort] = [1, 1].map((fin) => [0, 1, 2].map((n) => lov(4.4, n * 3 + 1, 0.52, ['#2b6b50', '#458f4d', '#8fc253'], fin)));
  const orm = [0, 1, 2, 3].map((n) => ormbunke(1.7 + n * 0.25, n * 5, 8, n % 2 ? [GRON.gras, GRON.ljus] : ['#57b06a', '#93d06c'])), hog = [0, 1].map((n) => tradormbunke(3.4 + n * 1.1, 2.5, n * 7)), blad = [0, 1, 2].map((n) => storblad_(2.3 + n * 0.4, n * 4));
  const buske = [0, 1].map((n) => lov(1.25, n * 5 + 2, 0.8)), blom = [jatteblomma(1.5, 0.95, F.rosa, F.gul, 6, 0.55, '#fff0d8'), jatteblomma(1.9, 0.85, F.orange, F.rod, 7, 0.35), jatteblomma(1.3, 0.9, F.lila, F.gul, 6, 0.7), jatteblomma(1.7, 0.9, F.turkos, F.vit, 6, 0.5)];
  const smatt = [blomklunga(5, 0.8, [F.rosa, F.vit], 1), blomklunga(5, 0.8, [F.gul, F.orange], 2), blomklunga(5, 0.8, [F.lila, F.bla], 3)], svampar = [svamp(0.8, 0.62, F.rod), svamp(0.5, 0.45, F.orange), svamp(1.1, 0.75, F.lila)], stenar = [0, 1, 2].map((n) => mossten(0.9 + n * 0.3, 0.8 + n * 0.3, n * 4));
  // Längs sidorna, tätt närmast vägen och glesare inåt skogen. Lavan har inga växter.
  for (let k = 0, z = 34; z > STRANDEN[1] + 13; k++, z -= 2.55) for (const s of [-1, 1]) {
    const r = (n: number) => slump(k * 2 + (s > 0 ? 1 : 0), n), vatten = VATTEN.some(([a, b]) => z < a + 0.6 && z > b - 0.6) || iGyttja(z), torr = z < -803, x0 = vatten ? 26 : 14.6, zz = z + r(1) * 1.8;
    const x = s * (x0 + r(2) * 1.9), v = r(3) * P * 2, val = Math.floor(r(4) * 10);
    if (paStigen(zz, 0.9)) continue;
    if (val < 4) S(orm[val], x, zz, v, 0.85 + r(5) * 0.5); else if (val < 6) S(blad[val - 4], x, zz, v, 0.9 + r(5) * 0.4); else if (val < 7) S(hog[k % 2], x + s * 0.8, zz, v); else if (val < 9 && !torr) S(blom[(k + (s > 0 ? 2 : 0)) % 4], x, zz, v, 0.9 + r(5) * 0.35); else S(buske[k % 2], x + s * 1.3, zz, v, 0.9 + r(5) * 0.4, yta(x + s * 1.3, zz) + 0.45);
    // Inne i ruinen står murarna framför raden längst in.
    if (k % 2 === 0 && !(zz < RUINEN[0].kant + 8 && zz > bortom(RUINEN[RUINEN.length - 1]))) Q(orm[(k / 2) % 4], s * (x0 + 4 + r(6) * 3), zz, v, 1.3 + r(7) * 0.7);
    // Varje stam har sin krona överst, så att träden är hela även uppifrån. Några kronor hänger lägre.
    const stam = (form: G, krona: G, lagg: typeof Q, tx: number, st: number, h: number, sk: number) => { lagg(form, tx, zz, v, st); lagg(krona, tx, zz, v, sk, yta(tx, zz) + h * st - sk * 0.9); };
    if (k % 3 === (s > 0 ? 1 : 0)) stam(trad[k % 3 ? 1 : (k / 3) % 3 | 0], krona[k % 2 ? 1 : (k / 2) % 3 | 0], Q, s * (x0 + 4.4 + r(8) * 3), 0.85 + r(9) * 0.4, 16, 0.95 + r(13) * 0.5);
    if (k % 3 === 1) stam(bort[k % 2], langtbort[(k / 3 | 0) % 3], B, s * (x0 + 11 + r(10) * 9), 0.9 + r(11) * 0.5, 17, 1.2 + r(16) * 0.6);
  }
  // Mindre saker intill stigen, där ingen har något att göra.
  for (let k = 0, z = 12; z > -803; k++, z -= 3.7) for (const s of [-1, 1]) {
    const r = (n: number) => slump(k * 2 + (s > 0 ? 1 : 0) + 700, n), x = s * (11.9 + r(1) * 1.7), zz = z + r(2) * 2.4;
    // Bakom starten ligger tidsmaskinen, och där slår bladet ner.
    if (zz > 5.5 || paStigen(zz, 0.7)) continue;
    // Ruinen har sina egna pelare och ormbunkar längs sidorna.
    if (RUINEN.some((r) => zz < r.kant + 12 && zz > r.kant - 1) || (zz < -150 && zz > -172) || (zz < -637 && zz > -669)) continue;
    if (golvet(x, zz) !== 0 && golvet(x, zz) !== KLIPPA.b) continue;
    // Inte ytterst på en udde eller i en vik.
    if (golvet(x, zz + 0.6) !== golvet(x, zz) || golvet(x, zz - 0.6) !== golvet(x, zz)) continue;
    if (x > SIDOHYLLA.x0 - 0.6 && zz < SIDOHYLLA.z0 + 1 && zz > SIDOHYLLA.z1 - 1) continue;
    const val = Math.floor(r(3) * 7), y = golvet(x, zz) - 0.03;
    if (val < 3) Q(smatt[val], x, zz, r(4) * 6, 1, y); else if (val < 5) S(svampar[(k + val) % 3], x, zz, r(4) * 6, 0.7 + r(5) * 0.4, y); else if (val < 6) Q(orm[k % 4], x, zz, r(4) * 6, 0.5, y); else S(stenar[k % 3], x, zz, r(4) * 6, 0.62, y - 0.08);
  }
  // Lianer mellan träden, högt över vägen långt fram och nära sidorna.
  for (let k = 0, z = 20; z > STRANDEN[1] + 15; k++, z -= 17) {
    const s = k % 2 ? 1 : -1, r = (n: number) => slump(k, n + 40);
    // Vid ravinerna står träden längre ut. Där följer lianerna med, annars sticker de upp ur klipporna utan att hänga i något.
    const ut = s * ([RAVIN, ...GYTTJOR].some(([a, b]) => z - 7 < a && z > b) ? 11.4 : 0);
    Q(lian([s * 21, 13 + r(1) * 3, 0], [s * 15.5, 11 + r(2) * 3, -7], 3 + r(3) * 2, 0.12, 8, k), ut, z, 0, 1, 0);
    Q(lian([s * 17, 14, -2], [s * 16.4, 3.5 + r(4) * 2, -2.6], 0, 0.09, 7, k + 3), ut, z, 0, 1, 0);
  }
  branterna(vy, fast);
}
/** Rankor med blad och blommor som hänger ner från kanten på en brant. */
function rankor(fast: Scen['fast'], b: number, y: number, kant: number, n: number, glest = 1) {
  for (let x = -b / 2, k = 0; x < b / 2; k++, x += (1.6 + slump(k, n) * 2.6) * glest) {
    const l = (y + 1) * (0.3 + slump(k, n + 1) * 0.55), z = kant + avstand(kant, x);
    fast.pynt.lagg(lian([x, y, 0.24], [x + (slump(k, n + 2) - 0.5) * 0.5, y - l, 0.3], 0, 0.06, Math.round(l * 2.2), k + n), 0, 0, z);
    if (k % 3 === 0) fast.pynt.lagg(jatteblomma(0.1, 0.42, k % 2 ? F.rosa : F.gul, F.vit, 5, 0.4), x, y - l * 0.6, z + 0.36, [1.1, 0, 0]);
  }
}
/** Stenväggarna under klipporna, sidohyllan, stockarna vid vattnet och vulkanens trappsteg. */
function branterna(vy: Scen['vy'], fast: Scen['fast']) {
  const S = (g: G, x: number, y: number, z: number, v = 0) => fast.stort.lagg(g, x, y, z, v);
  // Klipporna följer uddarna och vikarna.
  const klippan = (z: number, y: number, a: number, b: number, grov = 1) => { const kant = tvars(y ? 26 : 21, (x) => z + avstand(z, x)); S(stenlangs(kant, y ? -2.1 : -1.5, y, z, a, undefined, undefined, grov), 0, 0, z); S(mossalangs(kant, y, z, b), 0, 0, z); };
  for (const [z, y, n] of [[KLIPPA.b0, KLIPPA.b, 1], [KLIPPA.d, 0, 3], [DJUNGEL.agg.land, 0, 4], ...RUINEN.map((r, k) => [bortom(r), 0, 7 + k] as const)] as const) {
    // Ruinens tre kanter syns samtidigt och har därför större och färre stenar.
    const glest = n >= 7;
    klippan(z, y, n * 9, n * 5, glest ? 1.3 : 1); rankor(fast, 50, y, z, n, glest ? 1.7 : 1);
  }
  klippan(DJUNGEL.lian.plan[3].z0, 0, 71, 37);
  // Sidohyllan vid starten: en egen klippa i kanten av djungeln, med det stora benet på.
  const { x0, z0, z1, topp } = SIDOHYLLA, b = 17 - x0;
  S(stenvagg(b, topp, 31), x0 + b / 2, 0, z0 - 0.05); S(stenvagg(z0 - z1, topp, 33), x0 + 0.05, 0, (z0 + z1) / 2, -P / 2);
  S(pa(mossten(1, 1, 3), 0, 0, 0, [0, 0, 0], [b / 2 + 0.25, 0.9, (z0 - z1) / 2 + 0.3]), x0 + b / 2, topp - 0.86, (z0 + z1) / 2);
  // Vulkanen: svart sten med glöd i springorna.
  const f: [string, string, string] = [VULKAN.mork, VULKAN.mellan, VULKAN.ljus], svart = new Stilla(vulkansten), V = (g: G, z: number) => svart.lagg(g, 0, 0, z);
  OARNA.forEach((b, n) => {
    const kant = runt(b);
    if (b.topp > 0) {
      // En hylla: framsidan reser sig ur hyllan under, och sidorna går ända ner i lavan.
      V(stenlangs(kant, b.topp - 2.9, b.topp, b.z, n * 13 + 3, f, (k) => k.nz > 0.6), b.z);
      V(stenlangs(kant, -2.6, b.topp, b.z, n * 17, f, (k) => k.nz <= 0.75 && k.nz > -0.5, 2.1), b.z);
    } else if (b.z > STRANDEN[1]) S(stenlangs(kant, -2, 0, b.z, n * 9), 0, 0, b.z), S(mossalangs(kant, 0, b.z, n * 5), 0, 0, b.z);
    else V(stenlangs(kant, -1.72, 0, b.z, n * 11 + 5, f), b.z);
  });
  svart.bygg(vy);
}
export { BERG, DJUNGEL, THREE, kantad };
