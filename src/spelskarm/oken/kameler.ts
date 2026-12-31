import * as THREE from 'three';
import type { Klot } from '../../karaktarer/typ';
import { INST } from '../../installningar';
import { LIGGER, mitten, STAR, tippar, type Kamelkropp } from '../../regler/oken/rygg';
import { OKEN } from '../../varldar/oknen';
import { boll, brada, cyl, farga, kantad, pa, ring, ror } from '../former';
import { Samling } from '../kontor/samling';
import { mala } from '../mjuk';
import { Handlingsknapp } from '../symbol';
import { blanda, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F } from './farg';
import { kaktus, kruka, mjukdjur, P, type G } from './form';
import { Taktring } from './taktring';

/** Kamelerna: två som tävlar runt sjön, två som vilar och fyra som går i karavan. De är lata, har tunga ögonlock och tuggar jämt. */
interface Pals { ljus: string; mellan: string; mork: string; mage: string; tacke: [string, string]; sadel: string }
const PALSAR: Pals[] = [
  { ljus: '#f6d9a4', mellan: '#e9bf80', mork: '#b27a45', mage: '#fbe9c8', tacke: ['#2f74d6', '#fff8e8'], sadel: '#1f4fa3' },
  { ljus: '#d99a5b', mellan: '#c17f45', mork: '#84502b', mage: '#ecc08c', tacke: ['#ffbe2e', '#fff8e8'], sadel: '#c9801a' },
  { ljus: '#e8b98c', mellan: '#cf9565', mork: '#94583a', mage: '#f5d8b6', tacke: ['#f0704f', '#33c5bd'], sadel: '#a8433c' },
  // Den vid hyllan, och sedan karavanen från den stora till den lilla.
  { ljus: '#fbeed6', mellan: '#e6cfa6', mork: '#c39a66', mage: '#fffaf0', tacke: ['#8d5bc9', '#ffd36a'], sadel: '#5d3796' },
  { ljus: '#b9774a', mellan: '#a06139', mork: '#6b3d24', mage: '#d9a273', tacke: ['#d8432f', '#ffc845'], sadel: '#8f2a24' },
  { ljus: '#f3ddb4', mellan: '#dcbd88', mork: '#a97f4c', mage: '#fff2d8', tacke: ['#1fa9a4', '#fff8e8'], sadel: '#13736f' },
  { ljus: '#dd9f68', mellan: '#c4844d', mork: '#8a5530', mage: '#f0c797', tacke: ['#ffb52b', '#e0559a'], sadel: '#c0367b' },
  { ljus: '#ffe7c2', mellan: '#f1cc97', mork: '#c99258', mage: '#fff6e4', tacke: ['#6fcf7c', '#ff9ec2'], sadel: '#3c9a52' },
  // Den stora vita som bär båda har bådas färger på täcket.
  { ljus: '#fffaf0', mellan: '#ece0cc', mork: '#c7b291', mage: '#ffffff', tacke: ['#2f74d6', '#ffbe2e'], sadel: '#7a3f8f' },
  // De som går genom den heta sanden: blått täcke i den lillas rad och gult i den storas.
  { ljus: '#ffe9c6', mellan: '#efcd9a', mork: '#c1905a', mage: '#fff6e4', tacke: ['#2f8fe0', '#e6f4ff'], sadel: '#1f5fae' },
  { ljus: '#c98a58', mellan: '#ac6f41', mork: '#724528', mage: '#e6b588', tacke: ['#2f74d6', '#9fd4ff'], sadel: '#1b4a98' },
  { ljus: '#f3ddb4', mellan: '#dcbd88', mork: '#a97f4c', mage: '#fff2d8', tacke: ['#f2a91e', '#fff3d0'], sadel: '#b5720f' },
  { ljus: '#dd9f68', mellan: '#c4844d', mork: '#8a5530', mage: '#f0c797', tacke: ['#ffbe2e', '#fff8e8'], sadel: '#c9801a' },
];
/** Formerna räknas ut en gång och färgas om för varje kamel. `glomFormerna` släpper dem när alla är klara. */
const FORMER = new Map<string, G>();
function mjukt(namn: string, klot: Klot[], steg: number, farg: (x: number, y: number, z: number) => string): G {
  if (!FORMER.has(namn)) FORMER.set(namn, mjukdjur(klot, steg, farg));
  return mala(FORMER.get(namn)!.clone(), farg);
}
export const glomFormerna = () => FORMER.clear();
const LARBEN = 0.56, UNDERBEN = 0.56;
export interface Kamelbild { g: THREE.Group; kropp: THREE.Group; hals: THREE.Object3D; huvud: THREE.Object3D; kake: THREE.Object3D; lock: THREE.Object3D[]; ben: { lar: THREE.Object3D; under: THREE.Object3D; fram: boolean; v: boolean }[]; svans: THREE.Object3D }

/** Med `klockor` pinglar täcket: små klockor av mässing längs kanten. `grov` är hur grov formen är: de som går många tillsammans är grövre. */
export function kamelen(s: Samling, nr: number, k = 1, klockor = false, grov = klockor ? 1.32 : 1.08): Kamelbild {
  const p = PALSAR[nr], g = new THREE.Group(), kr = new THREE.Group(), rent = (q: G, t = 1) => kantad(q, t), grovt = grov;
  g.scale.setScalar(k);
  g.add(kr);
  // Kroppen, med puckeln bakom sadeln.
  const klot: Klot[] = [
    [[0, 0, -0.6], [0, 0.03, 0.55], 0.5, 0.47, 0.2], [[0.17, -0.04, -0.74], [0.17, -0.1, -0.7], 0.33, 0.3, 0.16], [[0.16, -0.02, 0.68], [0.14, -0.08, 0.66], 0.31, 0.3, 0.16],
    [[0, 0.36, -0.68], [0, 0.72, -0.7], 0.36, 0.17, 0.22], [[0, 0.06, 0.9], [0, 0.1, 1.05], 0.27, 0.22, 0.14],
  ];
  const mage = mjukt(`kropp${grovt}`, klot, 0.14 * grovt, (x, y, z) => (y > 0.62 && z < -0.3 ? p.mork : y < -0.34 ? p.mage : z > 0.95 && y > 0.1 ? p.mork : Math.sin(x * 9 + z * 7) > 0.86 ? p.mellan : p.ljus));
  // Täcket och sadeln.
  const tacke: G[] = [];
  for (const [r, l, f] of [[0.56, 0.84, p.tacke[0]], [0.572, 0.66, p.tacke[1]], [0.584, 0.54, p.tacke[0]]] as const) tacke.push(rent(farga(new THREE.CylinderGeometry(r, r, l, 26, 1, true, P * 0.39, P * 1.22).rotateX(P / 2).translate(0, 0.0, 0.05), f), 0.4));
  for (const x of [-1, 1]) for (let i = 0; i < 5; i++) tacke.push(rent(pa(cyl(0.02, 0.06, 0.15, i % 2 ? p.tacke[1] : F.korall, 7), x * 0.545, -0.25, -0.3 + i * 0.175, [0, 0, x * 0.1]), 0.5));
  if (klockor) for (const x of [-1, 1]) for (let i = 0; i < 4; i++) tacke.push(rent(pa(farga(new THREE.ConeGeometry(0.055, 0.1, 9), F.guld), x * 0.56, -0.36, -0.26 + i * 0.2), 0.5), rent(pa(boll(0.024, '#8a5a1c', 6), x * 0.56, -0.415, -0.26 + i * 0.2), 0));
  tacke.push(rent(pa(boll(0.34, p.sadel, 16), 0, 0.55, 0.05, [0, 0, 0], [1.05, 0.34, 1.12])), rent(pa(ring(0.2, 0.06, F.guld, P, [7, 14]), 0, 0.56, 0.42, [-0.2, 0, 0])), rent(pa(ring(0.22, 0.06, F.guld, P, [7, 14]), 0, 0.56, -0.31, [0.2, 0, 0])));
  kr.add(s.sak([mage, ...tacke]));
  const svans = s.sak([rent(ror([[0, 0, 0], [0, -0.12, -0.1], [0, -0.4, -0.12]], 0.045, p.mellan, 8, 6), 0.7), rent(pa(boll(0.09, p.mork, 9), 0, -0.48, -0.12, [0, 0, 0], [0.8, 1.6, 0.8]), 0.7)]);
  svans.position.set(0, 0.16, -1.0);
  kr.add(svans);
  // Halsen går ner och upp i en båge.
  const hals = s.sak([mjukt(`hals${grovt}`, [[[0, -0.02, -0.06], [0, -0.05, 0.3], 0.25, 0.2, 0.14], [[0, -0.05, 0.3], [0, 0.36, 0.52], 0.2, 0.165, 0.14], [[0, 0.36, 0.52], [0, 0.86, 0.5], 0.165, 0.15, 0.1]], 0.115 * grovt, (_x, y, z) => (z > 0.36 && y < 0.3 ? p.mork : z > 0.54 ? p.mage : p.ljus)), rent(pa(ring(0.2, 0.045, p.tacke[0], P * 2, [7, 18]), 0, 0.5, 0.52, [P / 2 - 0.1, 0, 0])), ...[-1, 0, 1].map((i) => rent(pa(boll(0.055, F.guld, 8), i * 0.11, 0.44, 0.7 - Math.abs(i) * 0.03)))]);
  hals.position.set(0, 0.1, 0.86);
  const huvud = s.sak([
    mjukt(`huvud${grovt}`, [[[0, 0.1, 0], [0, 0.1, 0.1], 0.2, 0.18, 0.12], [[0, 0.06, 0.16], [0, 0, 0.44], 0.155, 0.13, 0.1], [[0.055, -0.01, 0.47], [0.06, -0.03, 0.52], 0.095, 0.085, 0.05]], 0.085 * grovt, (_x, y, z) => (z > 0.42 ? p.mage : y > 0.22 && z < 0.12 ? p.mork : p.ljus)),
    ...[-1, 1].flatMap((x) => [
      rent(pa(boll(0.075, '#fffdf4', 10), x * 0.145, 0.15, 0.15, [0, x * 0.6, 0], [0.8, 1.05, 0.8]), 0.5), pa(boll(0.046, '#20131b', 9), x * 0.176, 0.135, 0.196, [0, x * 0.6, 0], [0.85, 1.1, 0.6]), pa(boll(0.014, '#fffdf4', 5), x * 0.17, 0.165, 0.222),
      rent(pa(boll(0.075, p.ljus, 9), x * 0.19, 0.24, -0.06, [0.3, 0, -x * 0.7], [0.7, 1.5, 0.5]), 0.7), pa(boll(0.02, '#5b3422', 6), x * 0.05, 0.035, 0.6),
    ]).map((q) => rent(q, 0)), ...[0, 1, 2, 3].map((i) => rent(pa(boll(0.09, p.mork, 8), (i - 1.5) * 0.06, 0.31 + (i % 2) * 0.03, -0.02 + (i % 2) * 0.05), 0.6)),
    rent(pa(ring(0.155, 0.028, p.tacke[0], P * 2, [6, 18]), 0, 0.01, 0.34, [0.2, 0, 0]), 0.7),
  ]);
  huvud.position.set(0, 0.88, 0.5);
  hals.add(huvud);
  // Tunga ögonlock med fransar, och käken som tuggar.
  const lock = [-1, 1].map((x) => {
    const l = s.sak([rent(farga(new THREE.SphereGeometry(0.09, 12, 6, 0, P * 2, 0, P / 2).scale(0.92, 1.05, 0.92), p.mellan), 0.5), rent(ror([[-0.062, 0, 0.066], [0, 0.0, 0.094], [0.062, 0, 0.066]], 0.014, '#5a3524', 8, 5), 0)]);
    l.rotation.order = 'YXZ';
    l.position.set(x * 0.145, 0.152, 0.15);
    return l;
  });
  const kake = s.sak([mjukt(`kake${grovt}`, [[[0, 0, 0], [0, -0.02, 0.26], 0.075, 0.07, 0.05], [[0.04, -0.02, 0.3], [0.04, -0.02, 0.3], 0.065, 0.065, 0.04]], 0.07, () => p.mage), rent(pa(boll(0.05, '#e98a8a', 8), 0, 0.045, 0.24, [0, 0, 0], [0.9, 0.35, 1.5]), 0)]);
  kake.position.set(0, -0.07, 0.2);
  huvud.add(...lock, kake);
  kr.add(hals);
  const ben = ([[-0.27, 0.66], [0.27, 0.66], [-0.27, -0.7], [0.27, -0.7]] as const).map(([x, z]) => {
    const fram = z > 0, lar = s.sak([rent(mjukt(fram ? 'framlar' : 'baklar', [[[0, 0.02, 0], [0, -LARBEN * 0.55, 0], fram ? 0.17 : 0.21, 0.115, 0.1], [[0, -LARBEN * 0.55, 0], [0, -LARBEN, 0.01], 0.1, 0.105, 0.08]], 0.095, (_x, y) => (y < -LARBEN * 0.86 ? p.mellan : p.ljus)))]);
    const under = s.sak([rent(farga(new THREE.CylinderGeometry(0.085, 0.07, UNDERBEN - 0.08, 10).translate(0, -(UNDERBEN - 0.08) / 2, 0), p.mellan)), rent(pa(boll(0.135, p.mork, 11), 0, -UNDERBEN + 0.065, 0.045, [0, 0, 0], [0.95, 0.52, 1.2]))]);
    lar.position.set(x, -0.35, z);
    under.position.set(0, -LARBEN, 0);
    lar.add(under);
    kr.add(lar);
    return { lar, under, fram, v: x < 0 };
  });
  return { g, kropp: kr, hals, huvud, kake, lock, ben, svans };
}
/** Hur kamelen har kroppen: `ligg` från 0 till 1 (och `bak` om bakbenen är vikta olika mycket), `galopp` är takten där heltal är när hovarna slår i, och `fart` hur stora stegen är. `gang` är samma sak när den går, `mitt` höjden på kroppen och `hals` hur mycket halsen lutar framåt. */
export interface Kamelpose { bak?: number; mitt?: number; gang?: number; hals?: number; ligg: number; lutar?: number; galopp?: number; fart?: number; luft?: number; tugg?: number; lock?: number; nick?: number; kliar?: number; rap?: number }
export function posera(q: Kamelbild, { ligg, lutar = 0, galopp = 0, fart = 0, luft = 0, tugg = 0, lock = 0.5, nick = 0, kliar = 0, rap = 0, bak = ligg, mitt, gang = 0, hals = 0 }: Kamelpose) {
  const v = galopp * P * 2, gupp = fart * (0.5 - 0.5 * Math.cos(v)) * 0.2, rak = blanda(STAR, LIGGER, (ligg + bak) / 2), hojd = mitt ?? rak;
  q.kropp.position.y = hojd + gupp;
  q.kropp.rotation.set(lutar - Math.sin(v) * 0.1 * fart + luft * -0.16, 0, kliar * Math.sin(kliar * 30) * 0.05 + Math.sin(v) * 0.03 * gang);
  // Sjunker ryggen under någon tung viks knäna lite.
  const kna = Math.acos(klam(1 - Math.max(0, rak - hojd) / (LARBEN + UNDERBEN), 0.6, 1));
  for (const b of q.ben) {
    const fas = v + (b.fram ? 0.5 : P * 0.95) + (b.v ? 0.55 : 0), steg = Math.sin(fas) * 0.82 * fart, lyft = Math.max(0, Math.cos(fas)) * fart;
    // När den går tar benen på samma sida steget ihop, som på en riktig kamel. När den ligger viks de in under magen.
    const w = v + (b.v ? 0 : P) + (b.fram ? 0 : 0.5), vikt = b.fram ? ligg : bak, boj = kna * (1 - vikt);
    b.lar.rotation.x = blanda(steg + Math.sin(w) * 0.44 * gang + (b.fram ? -0.05 : 0.05) - luft * (b.fram ? 0.75 : -0.35), -1.28, vikt) - lutar * (1 - vikt) - boj;
    b.under.rotation.x = blanda(lyft * 1.1 + Math.max(0, Math.cos(w)) * 0.75 * gang + 0.03 + luft * 1.2, 2.62, vikt) + boj * 2;
    b.lar.position.y = -0.35 + vikt * 0.02;
  }
  q.hals.rotation.set(0.1 * Math.sin(v + 0.8) * fart + 0.07 * Math.sin(v * 2) * gang + nick - rap * 0.5 + ligg * 0.02 + hals - lutar * 0.8, 0, 0);
  // Huvudet håller den rakt, hur halsen än lutar.
  q.huvud.rotation.set(-0.1 * Math.sin(v + 1.4) * fart - 0.06 * Math.sin(v * 2 + 0.6) * gang - nick * 0.5 + rap * 0.15 + 0.05 - hals * 0.9 - lutar * 0.2, 0, Math.sin(tugg * 1.1) * 0.05);
  q.kake.rotation.x = 0.1 + Math.max(0, Math.sin(tugg * 5)) * 0.2 + rap * 0.75;
  q.kake.position.x = Math.sin(tugg * 5 + 1) * 0.022 * (1 - rap);
  q.lock.forEach((l, i) => l.rotation.set(-0.95 + lock * 1.25, i ? 0.6 : -0.6, i ? -0.16 : 0.16));
  q.svans.rotation.set(0.12 + fart * 0.8, 0, Math.sin(tugg * 1.7) * 0.35);
  return gupp;
}
/** En kamel ur reglerna i bild. Den glider mjukt mellan reglernas steg. */
export class Ridkamel {
  private fore: number[] = [];
  private nu: number[] = [];
  private nr = -1;
  constructor(readonly b: Kamelbild, readonly q: Kamelkropp) {}
  rita(vy: Scen['vy'], pose: Partial<Kamelpose>): number {
    const { q, b } = this, n = vy.v.stegNr;
    if (n !== this.nr) {
      const las = [q.x, q.z, q.vinkel, mitten(q), tippar(q), q.fram, q.bak, q.hals];
      this.fore = this.nr < 0 || n - this.nr > 20 ? las : this.nu;
      this.nu = las;
      this.nr = n;
    }
    const f = this.nu.map((m, i) => { const a = this.fore[i], d = i === 2 ? Math.atan2(Math.sin(m - a), Math.cos(m - a)) : m - a; return a + d * vy.andel; }), [x, z, vinkel, mitt, lutar, fram, bak, hals] = f;
    b.g.position.set(x, 0, z);
    b.g.rotation.y = vinkel;
    return posera(b, { ligg: 1 - fram, bak: 1 - bak, mitt, lutar, hals, ...pose });
  }
}

export function kamelloppet({ vy, o, liten, stor, fast }: Scen): Del {
  const q = o.kameler, H = vy.v.hundar, s = new Samling(0.045), hojd = [liten, stor].map(() => 0), DJUR = [liten, stor].map((_, n) => { const k = kamelen(s, n, n ? 1.02 : 0.98); vy.rot.add(k.g); return k; });
  s.bygg(vy, OKEN.kameler.mitt[1], 40);
  // Det man hoppar över.
  OKEN.kameler.hinder.forEach((h, i) => { const [x, z] = q.punkt(h.vinkel, h.spar * OKEN.kameler.spar); if (h.typ === 'kaktus') fast.pynt.lagg(kaktus(0.95, i), x, -0.03, z, i, [0.72, 1, 0.72]); else fast.pynt.lagg(kruka(0.42, 0.98, [F.korall, F.turkos, F.lapisljus][i % 3], F.vit, (['tand', 'prick', 'vag'] as const)[i % 3]), x, 0, z, i); });
  const ringar = (['skall', 'klibb'] as const).map((vem) => { const r = new Taktring(1.55, vem); vy.rot.add(r.g); return r; }), vem = (['skall', 'klibb'] as const);
  const upp = vem.map((v) => new Tassplats(vy, v, 0, 0.03, 0, 'klick', 0.92)), knapp = vem.map((v) => { const k = new Handlingsknapp(v, 0.72); vy.rot.add(k.g); return k; }), traff = [9, 9], slag = [-1, -1];
  // Mållinjen: ett band av rutigt tyg tvärs över banan, med en flagga i var ände.
  const mal = new THREE.Group(), band: G[] = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) band.push(kantad(pa(brada(0.5, 0.03, 0.42, (i + j) % 2 ? F.vit : i < 5 ? F.lapis : F.guld), -2.25 + i * 0.5, 0.03, (j - 0.5) * 0.42), 0));
  const malband = new Samling(0.03), flaggor = [-1, 1].map((k) => { const f = malband.sak([kantad(pa(cyl(0.04, 0.05, 1.5, '#b9814f', 8), 0, 0.75, 0)), kantad(pa(boll(0.09, F.guld, 9), 0, 1.54, 0)), kantad(pa(farga(new THREE.ConeGeometry(0.26, 0.8, 3), k < 0 ? F.lapis : F.guld), 0.4, 1.26, 0, [0, 0, -P / 2], [1, 1, 0.16]))]); f.position.set(k * 2.7, 0, 0); return f; });
  mal.add(malband.sak(band), ...flaggor);
  vy.rot.add(mal);
  malband.bygg(vy, OKEN.kameler.mitt[1], 40);

  return {
    rita(bild, t, dt) {
      if (!nara(vy, -240, -298, 30, 12)) { ringar.forEach((r) => (r.g.visible = false)); return; }
      const N = INST.oken.kamel;
      [liten, stor].forEach((i, n) => {
        const k = q.k[i], d = DJUR[n], { x, z, vinkel } = q.plats(i, vy.andel < 1 ? k.forr.s + (k.s - k.forr.s) * vy.andel : k.s), y = k.forr.y + (k.y - k.forr.y) * vy.andel, spring = q.lage === 'lopp';
        d.g.position.set(x, y, z);
        d.g.rotation.y = vinkel;
        hojd[n] = mot(hojd[n], spring && !k.mal ? klam(k.fart / 7, 0, 1.15) : 0, 5, dt);
        const upp_ = q.lage === 'reser' ? klam(q.tid / N.reser) : q.lage === 'mal' ? 1 - klam((q.tid - 1.1) / 0.6) : spring ? 1 : 0, snubbel = k.snubblar > 0 ? Math.sin((k.snubblar / N.snubbel) * P) : 0;
        // Den reser sig med rumpan först, som en riktig kamel.
        const lutar = q.lage === 'reser' ? Math.sin(klam(upp_ * 1.25) * P) * 0.34 : 0;
        const gupp = posera(d, { ligg: 1 - mjuk(upp_), lutar: lutar + snubbel * 0.35, galopp: k.takt, fart: hojd[n], luft: klam(y * 1.4), tugg: t + n * 1.7, lock: spring ? 0.15 + snubbel * 0.7 : 0.62 + 0.38 * Math.max(0, Math.sin(t * 0.7 + n * 2) * 6 - 5), nick: snubbel * 0.6 });
        // Ryttaren gungar med.
        if (H[i].ombord === 'kamel') bild.hundar[i].f.g.position.y += gupp;
        // Ringen krymper i galoppens takt.
        const fas = k.takt - Math.floor(k.takt);
        traff[n] += dt;
        if (k.slag !== slag[n]) (slag[n] = k.slag), k.slag >= 0 && (traff[n] = 0);
        ringar[n].g.position.set(x, 0.07, z);
        ringar[n].rita(dt, spring && !k.mal, fas, traff[n]);
        // Här kliver man upp.
        const [ux, uz] = q.uppstig(i), vilar = q.lage === 'vilar' && !H[i].ombord, framme = q.vid(H[i], i), langt = Math.hypot(H[i].x - x, H[i].z - z);
        upp[n].g.position.set(ux, 0.03, uz);
        upp[n].rita(t, dt, vilar && langt < 11, framme);
        knapp[n].g.position.set(x, 2.7, z);
        knapp[n].rita(t, dt, vilar && langt < 9, framme);
      });
      const slut = q.plats(liten, q.langd), slut2 = q.plats(stor, q.langd);
      mal.visible = q.lage === 'lopp' || q.lage === 'reser';
      mal.position.set((slut.x + slut2.x) / 2, 0, (slut.z + slut2.z) / 2);
      mal.rotation.y = slut.vinkel;
    },
    handelse(_v, h) {
      if (h.typ === 'oken:hov') vy.puff(h.x, 0.1, h.z, '#ffe0b0', 6, 2);
      if (h.typ === 'oken:takt') vy.puff(h.x, 0.3, h.z, h.hund === liten ? '#8ec5ff' : '#ffd97a', 4, 2.2);
      if (h.typ === 'oken:snubblar') vy.puff(h.x, 0.6, h.z, '#e9c79b', 12, 3.6);
      if (h.typ === 'oken:mal') vy.puff(h.x, 2.4, h.z, h.hund === liten ? '#8ec5ff' : '#ffd97a', 18, 5);
    },
  };
}
