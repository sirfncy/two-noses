import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, farga, kantad, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { blanda, darr, klam, knappover, mjuk, mot, nara, raknar, Tassplats, type Del, type Scen } from './del';
import { argt, bage, blink, blunda, stallben, type rexen } from './dinos';
import { kaksmall, rexsteg } from './djungelljud';
import { F, GRON } from './farg';
import { Flygare } from './flygarna';
import { Gapet } from './gapet';
import { jaktmark } from './jaktmark';
import { Rullstock } from './rullstock';
import type { Tuggben } from './tuggbenet';
import type { Bilden } from '../kapitelvy';
import { lov, P, type G } from './vaxter';

const N = INST.dino.jakt, S = N.sluk, ROT = -12.6, MITT = -2.4;
/** Hur mycket marken skakar just nu, 0–1. Kameran läser den, och skakningen är alltid mjuk. */
export const skalv = { nu: 0 };

const bark = (fro: number, mossa = 0.66) => (x: number, y: number, z: number) => (brus(x * 0.5 + fro, y * 1.4, z * 1.4) > mossa && y > 0.12 ? '#8fb551' : brus(x * 0.8 + fro, y * 2.4, z * 2.4) > 0.55 ? F.barkmork : F.bark);
/** En stam längs x, från roten till mitten eller från mitten till kronan. Den går itu där, och brottet är ljust. */
function stam(r: number, langd: number, fro: number): [G[], G[]] {
  const m = MITT - ROT, f = bark(fro), brott = (x: number, k: number) => kantad(pa(cyl(r * 0.86, r * 0.6, 0.5, '#f0cd93', 9), x + k * 0.12, 0, 0, [0, 0, -k * P / 2]), 0);
  return [
    [kantad(ror([[-0.4, -0.1, 0], [m * 0.5, 0.1, 0.12], [m, 0, 0]], r, f, 12, 10)), ...[0, 1, 2, 3].map((i) => kantad(pa(cyl(r * 0.16, r * 0.5, r * 2.6, F.barkmork, 7), -0.5, Math.sin(i * 1.6 + 0.4) * r * 0.8, Math.cos(i * 1.6 + 0.4) * r * 0.8, [Math.cos(i * 1.6 + 0.4) * 1.1, 0, 1.2]), 0.8)), brott(m, 1)],
    [kantad(ror([[0, 0, 0], [(langd - m) * 0.6, 0.12, -0.1], [langd - m, 0.3, 0]], r * 0.94, f, 9, 10)), brott(0, -1), ...[[0.6, 0.5, 0, 4.6], [-2.4, 1.5, 1.6, 3.6], [-2.1, -0.6, -1.7, 3.4], [2.6, 1.2, -0.8, 3.3]].map(([x, y, z, q], i) => pa(lov(r * q, fro * 3 + i, 0.72, undefined, 3), langd - m + x * r * 1.5, y * r * 1.5, z * r * 1.5)), kantad(pa(cyl(r * 0.2, r * 0.3, r * 2.4, F.bark, 7), (langd - m) * 0.45, r * 1.3, 0, [0, 0, -0.5]), 0.8)],
  ];
}
/** Bandet på stammen säger vem som ska göra något där. */
const band = (r: number, vem: 'skall' | 'klibb', x: number, b = 0.62, y = vem === 'skall' ? 0.1 : 0.02): G[] => [kantad(pa(cyl(r + 0.08, r + 0.08, b, vem === 'skall' ? '#2f9fff' : VEMFARG[vem], 14), x, y, y * 1.15, [0, 0, P / 2]), 0.7)];

type V3 = [number, number, number];
/** Hur tyrannosaurien satt vid sitt ben: kroppen, fötterna och svansen. */
export interface Sittande { kropp: THREE.Vector3; luta: number; fot: [V3, V3]; svans: [V3, V3, V3, V3] }
interface Tradbild { rot: THREE.Object3D; topp: THREE.Object3D; r: number; hog: number; kross: number; x: number; y: number; vrid: number }

/** `delar` är det som hundarna aldrig får skära i. Provet `djungeljakten-bilden` mäter det: tyrannosaurien, stammarna (led, radie och längd) och stockarna som slängs. */
export let jakten: { rex(q: ReturnType<typeof rexen>, ben: Tuggben, bild: Bilden, t: number, dt: number, satt: Sittande): void; delar: { q: ReturnType<typeof rexen> | null; stammar: { led: THREE.Object3D; k: number; r: number; fran: number; till: number }[] } } | null = null;
/** Jakten i bild: tyrannosaurien som springer efter dem och äter upp dem, träden som faller, lianerna över klykorna och fåglarna. */
export function jakt(s: Scen): Del {
  const { vy, d, liten, stor } = s, J = d.jakt, D = J.d, H = vy.v.hundar, sam = new Samling(0.055), n0 = D.trad.length;
  const trad = D.trad.map((q, k): Tradbild | null => {
    if (q.typ === 'gap' || q.typ === 'glod' || q.typ === 'kast') return null;
    const r = q.typ === 'jatten' ? 1.5 : q.typ === 'faglar' ? 0.42 : 0.5, langd = q.typ === 'jatten' ? 31 : 23, [a, b] = stam(r, langd, k * 3 + 1), [xl, xs] = D.spar;
    const rot = sam.sak([...a, ...(q.typ === 'lian' ? [] : band(r, 'skall', xl - ROT))]), topp = sam.sak([...b, ...(q.typ === 'faglar' ? [] : band(r, 'klibb', (q.typ === 'lian' ? xs + 0.2 : xs) - MITT))]);
    vy.rot.add(rot, topp);
    return { rot, topp, r, hog: q.typ === 'jatten' ? 1.55 : q.typ === 'stock' ? 0.46 : q.typ === 'lian' ? 1.05 : 1.15, kross: -1, x: 0, y: 0, vrid: 0 };
  });
  // Stockarna som den slänger är lika långa som båda spåren är breda, med ett band i vars och ens färg.
  const rullar = D.trad.flatMap((q, k) => {
    if (q.typ !== 'kast') return [];
    const g = sam.sak([kantad(ror([[-5.6, 0, 0], [0, 0.05, 0.03], [5.6, 0, 0]], 0.5, bark(k), 12, 10)), ...[-1, 1].map((i) => kantad(pa(cyl(0.43, 0.3, 0.5, '#f0cd93', 9), i * 5.72, 0, 0, [0, 0, -i * P / 2]), 0)), ...band(0.5, 'skall', D.spar[0] - J.mitt, 0.62, 0), ...band(0.5, 'klibb', D.spar[1] - J.mitt, 0.62, 0), kantad(pa(cyl(0.09, 0.15, 0.9, F.bark, 7), 2, 0.3, 0.5, [1, 0, -0.3]), 0.8)]);
    vy.rot.add(g);
    return [{ k, r: new Rullstock(g, J, k) }];
  });
  // Stjärnorna som snurrar runt huvudet när den vacklar.
  const stjarnor = [0, 1, 2, 3].map((n) => { const f = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * P * 2 + P / 2, r = i % 2 ? 0.17 : 0.38; f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = sam.sak([kantad(farga(new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), n % 2 ? '#fff0a8' : '#ffcf3f'), 0.7)]); g.visible = false; vy.rot.add(g); return g; });
  sam.bygg(vy, (D.start + D.ut) / 2, D.start - D.ut + 14);
  const marken = jaktmark(s, J);
  // Knappen över vännen till den som den hugger efter.
  const lockknapp = [knappover(vy, 'skall', 0, 0, 0, 1.12), knappover(vy, 'klibb', 0, 0, 0, 1.12)];
  const gapet = new Gapet(vy);
  // Klykorna bredvid spåret. Lianen går från stammen, över klykan och ner till knoppen, så att det syns vad som lyfter vad.
  const lianer = D.trad.flatMap((q, k) => {
    if (q.typ !== 'lian') return [];
    const z = J.knopp(k), x = 3.1;
    const former = [kantad(ror([[0.5, -0.1, 0.2], [0.1, 2.4, 0], [0, 4.4, 0]], 0.24, bark(k, 0.5), 8, 8)), ...[-1, 1].map((i) => kantad(ror([[0, 4.2, 0], [0, 4.8, i * 0.34], [0, 5.4, i * 0.42]], 0.14, F.bark, 5, 7))), pa(lov(0.42, k, 0.6), 0.42, 3.4, 0.3)];
    const ljus = new THREE.Color(GRON.ljus), mork = new THREE.Color(GRON.mork), sl = new Slang(18, 7, (i, j) => ((i + j) % 3 ? ljus : mork), 0.035);
    vy.rot.add(sl.g);
    vy.bitar.push({ g: sl.g, z: z - 4, d: 14 });
    return [{ k, x, z, sl, former, p: Array.from({ length: 18 }, () => new THREE.Vector3()), i: 0, tag: 0, knapp: knappover(vy, 'klibb', 1.5, 2.7, z, 0.8) }];
  });
  const knoppar = new Samling(0.045), knoppen = lianer.map((q) => knoppar.lagg(vy, [kantad(boll(0.34, VEMFARG.klibb, 12)), kantad(pa(ring(0.36, 0.07, '#fff3d6', P * 2, [6, 16]), 0, 0, 0, [P / 2, 0, 0]), 0.6), ...[0, 1, 2].map((i) => kantad(pa(boll(0.2, GRON.gras, 7), Math.sin(i * 2.1) * 0.2, 0.32, Math.cos(i * 2.1) * 0.2, [0.4, i * 2.1, 0], [0.6, 0.35, 1.3]), 0.6))], q.x - 0.8, 1.2, q.z));
  // Klykan är också ett led: den står mitt i vägen för kameran när tyrannosaurien äter, och då sjunker den undan.
  const klykan = lianer.map((q) => knoppar.lagg(vy, q.former, q.x, 0, q.z));
  knoppar.bygg(vy, (D.start + D.ut) / 2, D.start - D.ut);
  const fagel = new Flygare(vy, 6, (D.start + D.ut) / 2, D.start - D.ut + 30), fagelk = D.trad.flatMap((q, k) => (q.typ === 'faglar' ? [k] : [])), skallknapp = fagelk.map((k) => knappover(vy, 'skall', D.spar[0], 3.4, D.trad[k].z + 0.6, 0.86));
  const platser = [new Tassplats(vy, 'skall', D.forbi.x[0], 0, D.start + 18), new Tassplats(vy, 'klibb', D.forbi.x[1], 0, D.start + 18)];
  const skramd = fagelk.map(() => 9), fallit = D.trad.map(() => 9);
  const R = { x: 0, z: 0, x0: 0, z0: 0, y: 2.3, luta: 0.3, vrid: 0, fas: 0, upp: 0, sida: 0, gap: 0, ilska: 1, fran: false, hall: 0, tar: 0, small: true, vrider: 0, viftar: 9, snub: 0, stot: 9, ryt: 9, yr: 0, ramlat: 0 };
  let skak = 0, glod = 0, fallet = 0;
  const kast = new THREE.Vector3(), mun = new THREE.Vector3();
  jakten = {
    delar: { q: null, stammar: [...trad.flatMap((b, k) => (b ? [{ led: b.rot, k, r: b.r, fran: 0, till: MITT - ROT }, { led: b.topp, k, r: b.r * 0.94, fran: 0, till: 9 }] : [])), ...rullar.map((q) => ({ led: q.r.g, k: q.k, r: 0.5, fran: -5.6, till: 5.6 }))] },
    rex(q, ben, bild, t, dt, satt) {
      jakten!.delar.q = q;
      const L = J.lage, T = J.tid, [rx, rz] = J.rexen, stam = D.trad[n0 - 1].z;
      if (!R.fran) (R.fran = true), Object.assign(R, { x: q.g.position.x, z: q.g.position.z, x0: q.g.position.x, z0: q.g.position.z }, L === 'framme' ? { x: rx, z: stam + 5, vrid: -P } : {});
      // Ut genom porten efter dem, tätt bakom i full fart, och till sist rakt in i jättens stam.
      const slut = L === 'stannar' ? T : L === 'framme' ? N.stannar + T : -1, gar = mjuk(slut, N.kastar[1] + 1.5, N.kastar[1] + 3.6);
      const x0 = R.x, z0 = R.z, ut = L === 'reser' ? mjuk(T, N.vander[0] + 0.25, N.reser) : 1, mot_ = L === 'slukar' ? mjuk(T, S.tugg + 0.1, S.gap + 0.3) * +(T < S.svart) : 0;
      R.x = blanda(R.x0, rx + (L === 'springer' ? Math.sin(J.z * 0.09) * 0.4 * (1 - R.tar) - R.vrider * 0.45 : 0), ut) + gar * 11.4 + mot_ * 2.6;
      R.z = (L === 'framme' ? stam + 5 : blanda(R.z0, rz, ut)) + mot_ * 0.6 + gar * 3 + 1.6 * mjuk(slut, N.kastar[1] + 0.2, N.kastar[1] + 0.9);
      // Den vacklar: huvudet far framåt, den blundar och skakar på sig, och benen kommer efter. Sedan ryter den och tar fart igen.
      const vacklar = L === 'springer' && J.snubbel > 0 && !(D.trad[J.snubblade]?.typ === 'stock');
      R.snub = mot(R.snub, L === 'springer' && J.snubbel > 0 ? (vacklar ? 1 : 0.4) : 0, vacklar ? 13 : 6, dt);
      (R.stot += dt), (R.ryt += dt), (R.yr = raknar(R.yr, vacklar, dt, 0.25, 0.3));
      // En dubbelträff: då ramlar den raklång på magen, och reser sig precis innan den tar upp jakten igen.
      const ramlat = (R.ramlat = mot(R.ramlat, +(L === 'springer' && J.ramlar && J.snubbel > 0.5), J.ramlar && J.snubbel > 0.5 ? 9 : 5.5, dt));
      const snub = R.snub, stot = Math.exp(-R.stot * 4.5) * +(L === 'springer'), ryt2 = L === 'springer' ? mjuk(R.ryt, 0, 0.14) * (1 - mjuk(R.ryt, 0.5, 0.75)) : 0;
      const steg = Math.hypot(R.x - x0, R.z - z0), hopp = steg > 3, fart = L === 'springer' ? klam(J.fart / 7) * (1 - 0.45 * snub) * (1 - ramlat) : L === 'reser' || L === 'dyker' || (gar > 0 && gar < 1) ? klam(dt ? steg / dt / 5 : 0) : 0, fore = Math.floor(R.fas * 2);
      if (!hopp) R.fas += steg / 7.4 + (L === 'reser' ? dt * 0.9 * mjuk(T, N.vander[0], N.vander[0] + 0.2) * (1 - ut) : 0);
      // Varje fot som landar skakar marken.
      if (Math.floor(R.fas * 2) !== fore && (fart > 0.15 || L === 'reser')) (skak = Math.max(skak, 0.35 + fart * 0.45)), rexsteg(0.5 + fart * 0.5, 0), vy.puff(R.x + (fore % 2 ? 1 : -1), 0.2, R.z, '#c9b0a0', 5, 3);
      // Glöden från vulkanen driver in vid sidorna.
      if (J.pagar && (glod -= dt) < 0) { glod = 0.16; const s = Math.random() < 0.5 ? -1 : 1; vy.puff(s * (7 + Math.random() * 6), 0.4 + Math.random() * 4, J.z - 3 + Math.random() * 14, Math.random() < 0.6 ? '#ffb347' : '#ff7a3c', 1, 1.6); }
      // Huggen är reglernas. Den siktar på en av dem, svänger dit, gapar och kastar sig fram. Lockar vännen vänder sig huvudet dit, och käkarna slår ihop i tomma luften.
      const byte_ = J.bytet, f_ = byte_ < 0 ? 0 : J.fall[J.nu], lurad = byte_ < 0 || J.duckar >= 0 ? 0 : mjuk(J.upp[J.nu]);
      if (byte_ >= 0) (R.hall = byte_ ? 1 : -1), lurad || (R.small = false);
      if (!R.small && (lurad > 0.6 || byte_ < 0)) (R.small = true), L === 'springer' && (kaksmall(1), (skak = Math.max(skak, 0.5)));
      R.tar = mot(R.tar, mjuk(f_, 0, 0.3), 9, dt);
      const tar = mjuk(f_, 0.1, 0.4) * (1 - mjuk(lurad, 0.4, 0.75)), fram = mjuk(f_, 0.45, 1) * 0.42 * (1 - lurad), mitten = blanda(1, -0.9, lurad) * R.hall * R.tar, stocken = rullar.some((r) => r.r.iMun);
      R.vrider = mot(R.vrider, mitten, 11, dt);
      // När den äter: gapet öppnas, slår ihop om dem, den tuggar, sväljer med huvudet bakåt och gapar mot kameran. Sedan spottar den ut dem.
      const at = L === 'slukar', ater = at && T < S.svart, [k0, k1] = S.kast;
      // En i taget: huvudet far ner och nyper tag, slänger upp hunden i luften och fångar den i gapet.
      let ned = 0, uppat = 0, oppen = 0, hallet = 0;
      if (ater) for (const n of [0, 1]) {
        const a = J.tas(n);
        ned = Math.max(ned, mjuk(T, a - 0.2, a - 0.02) * (1 - mjuk(T, a + 0.02, a + k0)));
        uppat = Math.max(uppat, mjuk(T, a + 0.06, a + k0 + 0.14) * (1 - mjuk(T, a + k1 - 0.02, a + k1 + 0.1)));
        oppen = Math.max(oppen, mjuk(T, a - 0.22, a - 0.08) * (1 - mjuk(T, a - 0.03, a + 0.01)), mjuk(T, a + k0 - 0.04, a + k0 + 0.16) * (1 - mjuk(T, a + k1 - 0.05, a + k1 + 0.01)));
        hallet += (n ? 1 : -1) * mjuk(T, a - 0.22, a - 0.06) * (1 - mjuk(T, a + 0.04, a + k0 + 0.1));
        if (T >= a && T - dt < a) kaksmall(0.8);
        if (T >= a + k1 && T - dt < a + k1) kaksmall(1), (skak = Math.max(skak, 0.5));
      }
      if (ater) R.hall = 0, R.small = true, R.vrider = mot(R.vrider, hallet * 1.35, 22, dt);
      const tuggar = at ? mjuk(T, S.svalj + 0.05, S.svalj + 0.15) * (1 - mjuk(T, S.tugg - 0.1, S.tugg)) : 0, svaljer = at ? mjuk(T, S.tugg - 0.1, S.tugg + 0.12) * (1 - mjuk(T, S.gap - 0.2, S.gap)) : 0, spott = at ? mjuk(T, S.spott - 0.12, S.spott + 0.02) * (1 - mjuk(T, S.spott + 0.35, S.klar)) : 0;
      const nafsar = slut >= 0 ? mjuk(slut, 0.1, 0.25) * (1 - mjuk(slut, 1.2, 1.5)) : 0, nojd = mjuk(slut, N.kastar[1], N.kastar[1] + 0.4), [ra, rb] = N.ryter, ryt = L === 'reser' ? mjuk(T, ra - 0.12, ra + 0.1) * (1 - mjuk(T, rb - 0.2, rb + 0.1)) : ryt2 * 0.8;
      // Den reser sig mjukt från benet: `hemma` är hur mycket den sitter kvar.
      const hemma = L === 'reser' ? 1 - mjuk(T, 0.1, N.vander[0]) : 0, fotter = L === 'reser' ? 1 - mjuk(T, N.vander[0] - 0.1, N.vander[0] + 0.35) : 0, sats = L === 'reser' ? mjuk(T, 0.05, ra) * (1 - mjuk(T, ra, ra + 0.25)) : 0;
      // Med hundarna i munnen snurrar den runt mot kameran, tuggar, sväljer och ryter en gång till. I mål vänder den sig om med sitt ben.
      R.vrid = L === 'reser' ? -P * mjuk(T, ...N.vander) : ater ? -P - R.vrider * 0.24 - 1.81 * mjuk(T, S.svalj + 0.02, S.svalj + 0.5) : slut >= 0 ? -P + (P + 0.35) * mjuk(slut, N.kastar[1] + 0.4, N.kastar[1] + 1.3) + 1.1 * Math.sin(gar * P) : -P - R.vrider * 0.24;
      R.y = mot(R.y, 2.3 + fart * 0.5 - ramlat * 1.15 - snub * 0.3 - stot * 0.35 + ryt * 0.25 - sats * 0.3 - ned * 0.75 - uppat * 0.35 - fram * 0.55 + svaljer * 0.3 - nojd * 0.2, ater ? 20 : 8, dt);
      R.luta = mot(R.luta, 0.26 + fart * 0.72 + ramlat * 0.72 + snub * 0.42 + stot * 0.3 - ryt * 0.3 + sats * 0.25 + ned * 1.05 - uppat * 0.2 + fram * 0.4 + mot_ * 0.3 + spott * 0.25 - svaljer * 0.3 + nafsar * 0.2, ater ? 20 : at ? 14 : 7, dt);
      R.upp = mot(R.upp, -R.luta * 0.92 + 0.08 + ned * 0.35 - uppat * 0.95 + fram * 0.2 - svaljer * 0.55 - nojd * 0.42 - ryt * 0.42 + stot * 0.45, ater ? 20 : at ? 14 : 9, dt);
      // Man ser käkarna från sidan.
      R.sida = mot(R.sida, -R.vrider * (at ? 0.62 : 0.82) + nafsar * Math.sin(t * 9) * 0.25 + Math.sin(t * 1.3) * 0.07 + snub * Math.sin(t * 13) * 0.42, 9 + snub * 9, dt);
      R.gap = mot(R.gap, L === 'springer' ? stocken ? 0.42 : 0.34 + 0.08 * Math.sin(R.fas * P * 4) + tar * 0.95 - mjuk(lurad, 0.5, 0.8) * 0.4 + ryt * 0.95 + stot * 0.4 - snub * 0.12 : at ? oppen * 1.45 + tuggar * (0.13 + 0.13 * Math.sin(t * 24)) + mot_ * 1.3 + spott * 0.9 : nojd ? 0.16 : ryt * 1.05 + 0.25 + nafsar * (0.3 + 0.4 * Math.sin(t * 15)), 22, dt);
      R.ilska = mot(R.ilska, nojd ? 0 : tuggar ? 0.5 : 1, 7, dt);
      const stud = Math.abs(Math.sin(R.fas * P * 2)), gung = Math.sin(R.fas * P * 2);
      q.g.position.set(R.x, 0, R.z);
      q.g.rotation.y = R.vrid;
      q.kropp.position.set(0, R.y + stud * 0.3 * fart + Math.sin(t * 1.6) * 0.05, -0.5 + fram * 0.8);
      q.kropp.rotation.set(R.luta, gung * 0.08 * fart, gung * 0.07 * fart + tuggar * Math.sin(t * 12) * 0.05 + snub * Math.sin(t * 6.5) * 0.17);
      if (hemma) q.kropp.position.lerp(satt.kropp, hemma), (q.kropp.rotation.x = blanda(R.luta, satt.luta, hemma));
      q.ben.forEach((b, i) => {
        const f = (R.fas + (i ? 0.5 : 0)) * P * 2, l = Math.max(0, Math.cos(f)) * Math.max(fart, L === 'reser' ? 0.35 : 0), s0 = satt.fot[i], ta = [(i ? 1 : -1) * (blanda(1.3, 1.0, fart) + ramlat * 0.5), l * 1.5 + ramlat * 0.12, Math.sin(f) * 2.2 * fart + 0.1 - ramlat * 2.1];
        // Foten som stod på benet flyttas i ett kliv, den glider inte.
        if (fotter) ta.forEach((v, m) => (ta[m] = blanda(v, s0[m], fotter))), (ta[1] += Math.sin(fotter * P) * 0.9 * (i ? 0.6 : 1));
        stallben(b, q.kropp, ta[0], ta[1], ta[2], blanda(l * 0.7, -0.2, fotter), 0.9);
      });
      q.huvud.rotation.set(R.upp, R.sida, gung * 0.06 * fart + tuggar * Math.sin(t * 12) * 0.1);
      q.kake.rotation.x = Math.max(0, R.gap) * 0.62;
      argt(q.bryn, R.ilska, nojd * (1 - R.ilska));
      blunda(q, Math.max(blink(t, 0.4, 0.08), svaljer * 0.9, snub * 0.72, ryt * 0.4));
      q.armar!.forEach((l, k) => l.rotation.set(Math.sin(t * (8 + fart * 8) + k * P) * (0.25 + fart * 0.35 + snub * 0.6) - (tar + ryt + snub) * 0.6, 0, 0));
      const vift = nojd * Math.sin(t * 6.5) * 1.4, sv = vift - gung * 0.8 * fart, sy = R.y + 0.1 + fart * 0.7 + nojd * 1.5;
      // Svansen följer bakdelen, även när den dyker ner med huvudet.
      const c_ = Math.cos(R.luta), s_ = Math.sin(R.luta);
      const sp: V3[] = [[0, blanda(R.y - 0.75 * c_ + 1.9 * s_ - 0.3, R.y - 0.1 + stud * 0.2, fart), blanda(-0.5 - 0.75 * s_ - 1.9 * c_, -2.6, fart)], [0, -0.1, -1.7], [sv + snub * Math.sin(t * 6.5) * 1.6, sy, -7.4], [-sv * 0.7, 0.1, 2]];
      if (fotter) sp.forEach((p, i) => p.forEach((v, m) => (p[m] = blanda(v, satt.svans[i][m], i ? fotter : hemma))));
      bage(q.svans!, sp[0], sp[1], sp[2], sp[3], (u) => blanda(0.98, 0.26, mjuk(u)) - Math.max(0, u - 0.9) * 1.6);
      // Det som den sväljer syns som en bula som åker ner i halsen.
      const ner = at ? klam((T - S.tugg + 0.12) / 0.5) : 0;
      q.bula.visible = ner > 0 && ner < 1;
      if (q.bula.visible) q.bula.position.set(0, blanda(2.75, 0.5, ner), blanda(1.0, 1.35, Math.sin(ner * P * 0.6))), q.bula.scale.setScalar(0.35 + 0.65 * Math.sin(ner * P));
      // Den som är i gapet ska inte lysa igenom det.
      if (ater) vy.utanSiluett = true;
      if (ater) for (const n of [0, 1] as const) atas(q, bild.hundar[n ? stor : liten].f.g, n, T - J.tas(n));
      // Stjärnorna far runt ovanför ögonen så länge den vacklar.
      q.g.updateMatrixWorld(true);
      stjarnor.forEach((g, n) => {
        g.visible = R.yr > 0.02;
        if (!g.visible) return;
        const a = t * 5.2 + (n * P) / 2;
        q.huvud.localToWorld(mun.set(0, 0.95, 0.5));
        g.position.set(mun.x + Math.cos(a) * 1.5, mun.y + Math.sin(a * 2 + n) * 0.12, mun.z + Math.sin(a) * 1.3);
        g.rotation.set(-0.35, 0, a * 0.7);
        g.scale.setScalar(mjuk(R.yr));
      });
      // Trädet som den biter av tar den med sig i gapet, och sedan slänger den det.
      if (rullar.length) {
        q.g.updateMatrixWorld(true);
        for (const { k, r } of rullar) q.kake.localToWorld(mun.set(0, 0.42, 1.5)), r.rita(vy, mun, R.vrid, (trad[k - 1]?.kross ?? -1) >= 0 && L === 'springer', R.z, dt);
      }
      // Tuggbenet: tvärs i den storas mun hela vägen, och till sist i en båge tillbaka till den som äger det.
      const S_ = H[stor], f = klam((slut - N.kastar[0]) / (N.kastar[1] - N.kastar[0]));
      const viftar = Math.sin(klam(R.viftar / 0.7) * P);
      R.viftar += dt;
      if (slut < N.kastar[0]) kast.copy(vy.munnar[stor]), (kast.y += viftar * 0.55), ben.iMun(kast, S_.vinkel, 1, 0.62 + viftar * 0.3, Math.sin(t * (J.lage === 'springer' ? 21 : 5)) * (0.06 + viftar * 0.6)), ater && T >= J.tas(1) ? ((fallet = Math.min(1, fallet + dt / 0.35)), ben.g.position.set(hem[1].x, blanda(0.9, 0.2, fallet * fallet), hem[1].z - 1), (ben.g.rotation.z = 0)) : (fallet = 0), (ben.g.visible = !(at && T > S.svart && T < S.spott)), (bild.hundar[stor].hallning = { ...bild.hundar[stor].hallning, mun: 0.22 });
      if (slut >= N.kastar[0]) {
        q.g.updateMatrixWorld(true);
        q.kake.localToWorld(mun.set(0, 0.5, 1.75));
        ben.iMun(kast.lerpVectors(kast, mun, f), R.vrid, 1, blanda(0.62, 1, f), 0);
        ben.g.position.y += Math.sin(f * P) * 2.2;
        ben.g.rotation.x = f < 1 ? -f * P * 4 : 0;
        if (f < 1) kast.copy(vy.munnar[stor]);
        else ben.g.rotation.z = Math.sin(t * 7) * 0.12;
      }
    },
  };
  const tand = new THREE.Vector3(), ute = new THREE.Vector3(), topp_ = new THREE.Vector3(), svalg = new THREE.Vector3(), mitt_ = new THREE.Vector3(), upp_ = new THREE.Vector3(), hem = [new THREE.Vector3(), new THREE.Vector3()];
  /** Hunden `g` blir uppäten. `u` är sekunderna sedan käkarna nöp tag: den hänger i framtänderna, far upp i luften, slår runt och faller ner i gapet. */
  function atas(q: ReturnType<typeof rexen>, g: THREE.Object3D, n: 0 | 1, u: number) {
    const [k0, k1] = S.kast, hog = n ? 0.62 : 0.42;
    if (u < -0.05) return void hem[n].copy(g.position);
    if (u > k1) return;
    q.g.updateMatrixWorld(true);
    q.huvud.localToWorld(tand.set(0, -0.62, 3.05));
    q.huvud.localToWorld(svalg.set(0, -0.3, 1.5));
    const f = klam((u - k0) / (k1 - k0));
    // Mitten av kroppen: från marken till tänderna, och sedan i en båge ner i svalget.
    mitt_.copy(hem[n]).setY(hem[n].y + hog).lerp(tand.setY(tand.y - hog * 0.7), mjuk(u, -0.05, 0.07));
    if (f > 0) {
      // Upp framför nosen, och ner mellan käkarna.
      q.huvud.localToWorld(ute.set(0, -1.35, 4.4));
      const g1 = 1 - f;
      mitt_.copy(tand).multiplyScalar(g1 ** 3).addScaledVector(topp_.copy(ute).setY(ute.y + 3.1), 3 * g1 * g1 * f).addScaledVector(ute, 3 * g1 * f * f).addScaledVector(svalg, f ** 3);
    }
    const vrid = -mjuk(u, 0, 0.1) * 0.9 - f * P * 2.4;
    g.scale.multiplyScalar(1 - 0.5 * mjuk(f, 0.5, 0.95));
    g.rotation.set(vrid + Math.sin(u * 30) * 0.12 * (1 - f), g.rotation.y, 0);
    g.position.copy(mitt_).sub(upp_.set(0, hog * g.scale.y, 0).applyEuler(g.rotation));
  }
  /** Stammen på sin plats: roten i kanten, vriden så långt den har fallit eller lyfts. */
  function stalltrad(k: number, t: number, dt: number) {
    const q = D.trad[k], b = trad[k];
    if (!b) return;
    const fall = J.fall[k], upp = J.upp[k], fagel_ = q.typ === 'faglar', jatte = q.typ === 'jatten', rak = jatte ? 1.2 : 1.32;
    // Den vajar och knakar innan den faller, slår i och studsar till.
    const ner = fagel_ ? mjuk(fall, 0.35, 1) : jatte ? fall : fall ** 2.1, landat = fallit[k], vaj = fall > 0 ? 0 : Math.sin(t * 1.3 + k) * 0.012 * (1 + 2 * mjuk(D.trad[k].z + 40 - J.z, 0, 20));
    let vinkel = rak * (1 - ner) + vaj + (fagel_ ? 0 : Math.max(0, darr(landat, 17, 6)) * 0.035);
    // Den svingar in från träden vid sidan när man kommer närmare. Annars står alla stammar på rad i diset, som bleka ränder framför vulkanen.
    const langt = fall === 0 ? J.z + 13 - q.z : 0;
    vinkel += 0.85 * mjuk(langt, 43, 52);
    b.rot.visible = langt < 53;
    // Den som har gått itu faller ner igen.
    if (q.typ === 'lian') vinkel += 0.29 * mjuk(upp) * (1 - mjuk(b.kross, 0, 0.45));
    if (fagel_) vinkel += (rak * 0.8) * (upp > 0 ? 1 - Math.cos(Math.min(1, upp) * P * 0.5) : 0) + (upp >= 1 ? darr(skramd[fagelk.indexOf(k)] - 0.4, 6, 2) * 0.12 : 0) + (upp ? 0 : Math.sin(t * 3) * 0.012 * ner);
    b.rot.position.set(ROT, b.hog, q.z);
    b.rot.rotation.set(0, 0, vinkel);
    // När tyrannosaurien kommer fram till stammen springer den rakt igenom den. Den går itu, och halvorna far åt var sitt håll.
    if (b.kross < 0 && J.klart[k] && !jatte && J.lage !== 'framme' && R.z < q.z + (q.typ === 'lian' ? 2.9 : 3.4)) { b.kross = 0; skak = Math.max(skak, 0.8); vy.puff(MITT, 1.2, q.z, '#e8c894', 16, 7); vy.puff(MITT + 1.5, 1.6, q.z, GRON.gras, 10, 7); }
    // Börjar jakten om står träden där igen.
    if (b.kross >= 0) b.kross = J.klart[k] ? b.kross + dt : -1;
    const e = Math.max(0, b.kross), m = MITT - ROT, c = Math.cos(vinkel), si = Math.sin(vinkel);
    b.topp.visible = b.rot.visible && e < 0.75 && !(b.kross < 0 && J.lage === 'framme' && !jatte);
    // Åt sidorna och ut ur bilden, aldrig mot kameran.
    if (e) b.rot.rotation.set(0, -1.1 * mjuk(e, 0, 0.4), vinkel + Math.sin(mjuk(e, 0, 0.7) * P) * 0.35);
    b.topp.position.set(ROT + c * m + e * 26, b.hog + si * m + e * 8 - e * e * 9, q.z + e * 4);
    b.topp.rotation.set(e * 2, -e * 0.9, vinkel - e * 0.5);
    if (J.lage === 'framme' && fagel_) b.rot.rotation.z = rak * 0.8;
  }
  const v = new THREE.Vector3();
  return {
    rita(bild, t, dt) {
      skalv.nu = skak = mot(skak, 0, 5, dt);
      if (!nara(vy, -799, D.ut, 40, 44)) return;
      D.trad.forEach((_q, k) => ((fallit[k] += dt), stalltrad(k, t, dt)));
      marken(bild, t, dt);
      lockknapp.forEach((k, n) => {
        const h = bild.hundar[n ? stor : liten].f.g.position, tur = J.bytet >= 0 && J.bytet !== n;
        k.g.position.set(h.x, h.y + (n ? 2.5 : 2.1), h.z);
        k.rita(t, dt, tur && J.upp[J.nu] === 0 && J.sparat !== J.nu, true);
      });
      platser.forEach((p, n) => p.rita(t, dt, J.lage === 'vantar' && d.rex.lage === 'rasande' && !J.rasande, Math.hypot(H[n ? stor : liten].x - D.forbi.x[n], H[n ? stor : liten].z - D.start - 18) < 1.2));
      // Hundarna: full fart, med öronen bakåt. Den som är uppäten syns inte.
      if (J.pagar) for (const n of [0, 1] as const) {
        const hund = bild.hundar[n ? stor : liten], h = H[n ? stor : liten], at = J.lage === 'slukar', springer = J.lage === 'springer' || (J.lage === 'reser' && J.tid > N.rycker), iLuft = J.luft[n] >= 0 || J.lage === 'dyker' || (at && h.y > 0.05);
        hund.hallning = { ...hund.hallning, fart: springer ? 1 : 0, luft: iLuft, vy: h.vy, haller: false, ...(J.lage === 'stannar' ? { titta: { sida: 0, upp: 0.4 } } : {}) };
        hund.f.g.visible = !J.svald(n);
        if (at && J.tid > S.svart) hund.f.g.scale.multiplyScalar(0.55 + 0.45 * mjuk(J.tid, S.spott, S.spott + 0.3));
      }
      gapet.rita(bild.kam, J.lage === 'slukar' ? mjuk(J.tid, S.gap, S.svart - 0.06) * (1 - mjuk(J.tid, S.svart + 0.2, S.spott + 0.12)) : 0);
      lianer.forEach((q, i) => {
        const b = trad[q.k]!, halls = J.nu === q.k && J.haller, uppe = J.upp[q.k], klart = J.klart[q.k], S = H[stor];
        q.tag = raknar(q.tag, halls, dt, 0.18, 0.4);
        q.i = mjuk(q.tag);
        const kvar = 1 - (J.lage === 'slukar' && J.tid < INST.dino.jakt.sluk.svart ? mjuk(J.tid, 0, 0.26) : 0);
        klykan[i].scale.setScalar(Math.max(0.001, kvar));
        const kx = q.x - 0.9 + Math.sin(t * 2 + i) * 0.12, ky = 1.25 + Math.sin(t * 2.6 + i) * 0.05, kn = knoppen[i];
        // Knoppen följer svansen när hon har den, och åker upp till klykan när hon släpper.
        kn.position.set(blanda(kx, S.x + 0.1, q.i), blanda(klart && !halls ? 3.6 : ky, S.y + 0.75, q.i), blanda(q.z, S.z + 1.1, q.i));
        const f = b.rot.rotation.z, l = D.spar[1] + 0.2 - ROT, tx = ROT + Math.cos(f) * l, ty = b.hog + Math.sin(f) * l, tz = D.trad[q.k].z;
        q.sl.g.visible &&= !(klart && b.kross > 0.2) && J.lage !== 'framme';
        kn.visible = q.sl.g.visible;
        q.p.forEach((p, m) => {
          if (m < 9) { const u = m / 8; p.set(blanda(tx, q.x, u), blanda(ty, 4.95, u) - Math.sin(u * P) * 0.9 * (1 - Math.max(uppe, q.i)), blanda(tz, q.z, u)); }
          else { const u = (m - 8) / 9; p.set(blanda(q.x, kn.position.x, u), blanda(4.95, kn.position.y + 0.3, u) - Math.sin(u * P) * 0.25 * q.i, blanda(q.z, kn.position.z, u)); }
        });
        q.sl.satt(q.p, () => 0.085 * kvar);
        q.sl.g.visible &&= kvar > 0.02;
        kn.scale.setScalar(Math.max(0.001, kvar));
        q.knapp.g.position.set(kn.position.x, kn.position.y + 1.35, q.z);
        q.knapp.rita(t, dt, J.lage === 'springer' && !klart && !halls && J.nu >= q.k - 1 && J.z - q.z < 16 && J.z > q.z - 3, J.nu === q.k && J.z - q.z < N.tag[0] * J.latt());
      });
      // Fåglarna sitter på rad i det böjda trädet, lyfter av skallet och slår sig ner i nästa.
      const nu = fagelk.findIndex((k) => !J.klart[k] || trad[k]!.kross < 0), sist = nu < 0 ? fagelk.length - 1 : nu;
      fagelk.forEach((k, i) => { skramd[i] = J.upp[k] > 0 ? skramd[i] + dt : 0; });
      fagel.syns(J.lage !== 'framme' || J.tid < 4);
      fagel.djur.forEach((_f, n) => {
        const k = fagelk[sist], b = trad[k]!, q = D.trad[k], vinkel = b.rot.rotation.z, l = 6.4 + n * 1.35, sx = ROT + Math.cos(vinkel) * l, sy = b.hog + Math.sin(vinkel) * l + b.r + 0.16, in_ = mjuk(J.fall[k], 0, 0.42 + n * 0.03), e = skramd[sist];
        if (J.upp[k] > 0) {
          const a2 = n * 1.1 + 0.4;
          // Först breder den ut vingarna och vänder sig, inte allt i en enda bild.
          const ut = mjuk(e, 0, 0.2);
          // De flyger rakt i ansiktet på tyrannosaurien, fladdrar runt huvudet på den och ger sig av uppåt.
          const dit = mjuk(e, 0.12, 0.62), bort = mjuk(e, 1.15 + n * 0.06, 2.6), a3 = t * 6 + n * 1.05, bx = R.x + Math.cos(a3) * 1.8, by = 3.7 + Math.sin(a3 * 1.7 + n) * 0.6, bz = R.z - 2 + Math.sin(a3) * 1.6;
          fagel.stall(n, blanda(sx + Math.sin(a2) * e * 2, bx, dit) + Math.cos(a2 * 2) * bort * 13, blanda(sy + e * 4, by, dit) + bort * 10, blanda(q.z, bz, dit) - bort * 9, blanda(P * 0.5 + slump(n, 3) * 1.5, dit > 0.9 ? Math.atan2(-Math.sin(a3), Math.cos(a3)) : 0, ut), ut, t);
          fagel.djur[n].kropp.visible = e < 2.6;
        } else {
          // De kommer flygande före tyrannosaurien och slår sig ner.
          v.set(8 - n * 1.5 + Math.sin(t * 2 + n) * 0.4, 9.5 + Math.sin(t * 3 + n * 2) * 0.5, q.z + 12 - n);
          fagel.djur[n].kropp.visible = J.z - q.z < 34 && J.lage !== 'vantar';
          fagel.stall(n, blanda(v.x, sx, in_), blanda(v.y, sy, in_), blanda(v.z, q.z, in_), in_ < 1 ? P : P * 0.5 + slump(n, 3) * 1.5, 1 - mjuk(in_, 0.85, 1), t);
        }
      });
      skallknapp.forEach((q, i) => { const k = fagelk[i], bort = J.z - D.trad[k].z; q.rita(t, dt, J.lage === 'springer' && J.upp[k] === 0 && J.fall[k] > 0.5 && !J.klart[k], bort < N.horn[1] * J.latt(k) && J.fall[k] >= 0.7); });
    },
    handelse(_v, h) {
      if (h.typ === 'dino:kliver') (skak = 0.8), vy.puff(h.x, 0.3, h.z, '#c9b0a0', 12, 5);
      if (h.typ === 'dino:dunsar') { fallit[h.nr ?? 0] = 0; skak = Math.max(skak, 0.6); for (let i = 0; i < 5; i++) vy.puff(-9 + i * 4, 0.3, h.z, '#c9b0a0', 6, 4); }
      if (h.typ === 'dino:jatten') { fallit[n0 - 1] = 0; skak = 1; for (let i = 0; i < 8; i++) vy.puff(-11 + i * 3.2, 0.4, h.z, i % 2 ? '#d8c3b4' : '#c9b0a0', 9, 7); }
      if (h.typ === 'dino:vacklar') {
        const { typ } = D.trad[h.nr ?? 0];
        (R.stot = typ === 'stock' ? 0.25 : 0), (skak = Math.max(skak, typ === 'stock' ? 0.4 : 0.9));
        if (typ !== 'stock') for (let i = -1; i <= 1; i++) vy.puff(h.x + i * 1.7, 0.4, h.z - 2.4, '#c9b0a0', 9, 6);
        if (typ === 'lian') vy.puff(h.x, 2.4, h.z - 3, GRON.gras, 14, 6);
      }
      if (h.typ === 'dino:ikapp') R.ryt = 0;
      if (h.typ === 'dino:ramlar') { (R.stot = 0), (skak = 1.2); for (let i = -3; i <= 3; i++) vy.puff(h.x + i * 1.1, 0.3, h.z - 3.5 + Math.abs(i) * 0.5, i % 2 ? '#d8c3b4' : '#c9b0a0', 9, 6); }
      if (h.typ === 'dino:duckar') vy.puff(h.x, h.y, h.z, '#fff3d6', 8, 4);
      if (h.typ === 'dino:slanger') (skak = Math.max(skak, 0.6)), vy.puff(h.x, h.y, h.z, '#e8c894', 9, 5);
      if (h.typ === 'dino:lockar') { if (h.nr) R.viftar = 0; vy.puff(h.x, h.y + 0.6, h.z, h.nr ? '#fff3d6' : '#bfe0ff', 5, 3); }
      if (h.typ === 'dino:krock') vy.puff(h.x, h.y, h.z, '#fff3d6', 14, 5);
      if (h.typ === 'dino:faglar') vy.puff(D.spar[0], 2, h.z, '#ffd0a0', 10, 5);
      if (h.typ === 'dino:grabbar') vy.puff(2, 1.2, h.z, GRON.ljus, 8, 4);
      if (h.typ === 'dino:jagar') (skak = 1), (R.fran = false);
      if (h.typ === 'dino:slukade') vy.puff(h.x, h.y + 1.6, h.z, '#fff3d6', 7, 3);
      if (h.typ === 'dino:spottar') vy.puff(h.x, h.y, h.z, '#cdeef0', 18, 6);
      if (h.typ === 'dino:nafsar') (skak = Math.max(skak, 0.8)), vy.puff(h.x, 2.6, h.z, '#e8c894', 10, 5);
      if (h.typ === 'dino:benfangat') vy.puff(h.x, h.y, h.z + 4, '#fff3d6', 8, 4);
    },
  };
}
