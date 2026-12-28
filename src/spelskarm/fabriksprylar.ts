import * as THREE from 'three';
import { INST } from '../installningar';
import type { Bana, Hyss } from '../regler/bana';
import type { Fabriken } from '../regler/fabriken';
import { benform, boll, cyl, farga, ihop, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { avrunda, gele, glaset, glasklot, grupp, klam, kragror, mjuk, P, polkapinne, polkaror, randsvarv, Skara, skumform, synsVid, TON, v3, virvel, type G, type P3 } from './fabriksform';
import { hoppain } from './fabriksband';
import { YTA as HAVET } from './fabrikshall';
import { VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Småsakerna i fabriken: de tre gömställena för guldbenen, polkagrisorgeln, tuggummimaskinen, trampolinerna och bågen där bara den lilla får plats. */
const GUL = VEMFARG.klibb, BLA = VEMFARG.skall, UPP = new THREE.Vector3(0, 1, 0);

// ---------- Bågen vid bandet ----------
/** En låg port av pepparkaka över bandet. Den lilla springer rakt under, och den blå kanten säger vem som får plats. */
function bagen(b: Bana, pensel: Pensel) {
  const q = b.block.find((k) => k.typ === 'hal');
  if (!q) return;
  const B = q.b / 2 + 0.25, H = 2.5, b2 = q.b / 2 - 0.34, h2 = 1.16, r = 0.42, s = new THREE.Shape();
  s.moveTo(-B, 0).lineTo(-B, H - 0.7).quadraticCurveTo(-B, H, -B + 0.8, H).quadraticCurveTo(-0.9, H, -0.5, H + 0.34).quadraticCurveTo(0, H + 0.66, 0.5, H + 0.34).quadraticCurveTo(0.9, H, B - 0.8, H).quadraticCurveTo(B, H, B, H - 0.7).lineTo(B, 0).lineTo(b2, 0).lineTo(b2, h2 - r).quadraticCurveTo(b2, h2, b2 - r, h2).lineTo(-b2 + r, h2).quadraticCurveTo(-b2, h2, -b2, h2 - r).lineTo(-b2, 0);
  const kant: P3[] = [[-b2, 0, 0.26], [-b2, h2 - r, 0.26], [-b2 + 0.12, h2 - 0.12, 0.26], [-b2 + r, h2, 0.26], [0, h2, 0.26], [b2 - r, h2, 0.26], [b2 - 0.12, h2 - 0.12, 0.26], [b2, h2 - r, 0.26], [b2, 0, 0.26]];
  const glasyr: P3[] = [[-B, H - 0.72, 0.24], [-B + 0.14, H - 0.2, 0.26], [-B + 0.8, H - 0.02, 0.27], [-0.85, H + 0.02, 0.27], [-0.48, H + 0.3, 0.27], [0, H + 0.46, 0.27], [0.48, H + 0.3, 0.27], [0.85, H + 0.02, 0.27], [B - 0.8, H - 0.02, 0.27], [B - 0.14, H - 0.2, 0.26], [B, H - 0.72, 0.24]];
  const flytta = (g: G) => g.translate(q.x, 0, q.z);
  pensel.stort(q.z, ...[
    farga(new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.18), (_x, y) => (y > H - 0.1 ? '#e0a467' : '#cf8a4c')),
    ror(kant, 0.13, BLA, 40, 9), ror(glasyr, 0.15, TON.gradde, 44, 9), ...[-1.5, -0.75, 0.75, 1.5].map((x, i) => pa(boll(0.21, ['#ff8fab', '#7fd257', '#ffd257', '#b48cf2'][i], 12), x, H - 0.62, 0.26, [0, 0, 0], [1, 1, 0.6])), pa(virvel(0.42, 0.22), 0, H - 0.42, 0.28),
    ...[-1, 1].map((k) => pa(gele(0.42, 0.34, TON.mint), k * (B - 0.24), 0, 0.3)),
  ].map(flytta));
}

// ---------- Röret med de två ventilerna ----------
function rorvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const R = f.roret, { gul, bla, ut, ben } = R.d, mitt = (gul[2] + bla[2]) / 2, tratt: P3 = [13, 3.7, -26.1];
  // Kurvan går genom kranarna precis där benet stannar.
  const kurva = new THREE.CatmullRomCurve3([[tratt[0], tratt[1] + 0.2, tratt[2]], [gul[0] + 0.5, 2.62, gul[2]], [bla[0] + 0.1, 2.2, bla[2] + 0.4], [ut[0], 0.72, ut[1] + 0.1]].map((q) => v3(q as P3)), false, 'catmullrom', 0.6), vid = (k: number) => kurva.getPoint(klam(k / 3)), mot = (k: number) => kurva.getTangent(klam(k / 3));
  const krage = (k: number, g: G) => { const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UPP, mot(k))); return g.applyMatrix4(m.setPosition(vid(k))); };
  const RAD = 0.62, band = (h: number, f: string, ut = 0.1) => svarv([[RAD - 0.02, -h], [RAD + ut, -h], [RAD + ut + 0.03, 0], [RAD + ut, h], [RAD - 0.02, h], [RAD - 0.02, -h]], f, 26), kran = ([x, , z]: P3, k: number, farg: string, ljus: string): G[] => { const p = vid(k); return [
    polkapinne(1.7, 0.2, { farger: [TON.gradde, ljus], sidor: 12 }).translate(x, 0, z), pa(gele(0.62, 0.3, farg), x, 0, z), ror([[x, 1.6, z], [x, 1.95, z], [(x + p.x) / 2, 2, (z + p.z) / 2], [p.x, p.y - 0.4, p.z]], 0.13, TON.gradde, 14, 9),
    // Ramen som luckan glider i.
    krage(k + 0.09, band(0.14, farg, 0.17)), pa(cyl(0.2, 0.24, 0.9, ljus, 14), vid(k + 0.09).x, vid(k + 0.09).y + RAD + 0.4, vid(k + 0.09).z),
  ]; };
  pensel.stort(mitt, ...kran(gul, 1, GUL, '#ffd277'), ...kran(bla, 2, BLA, '#7dbdf5'), ...[0.12, 0.55, 1.5, 2.55].map((k) => krage(k, band(0.1, TON.rosamork))),
    // Tratten där benet har fastnat, och munnen där det kommer ut. Stolpen går från sockerhavet ända upp till trattens sida, utanför glaset.
    pa(svarv([[RAD, 0], [RAD + 0.12, 0.1], [RAD + 0.5, 0.75], [RAD + 0.62, 0.86], [RAD + 0.54, 0.92], [RAD + 0.3, 0.72], [RAD - 0.06, 0.2]], (_x, y) => (y > 0.8 ? TON.gradde : TON.rosamork), 24), tratt[0], tratt[1] + 0.1, tratt[2]), krage(2.94, ring(RAD + 0.08, 0.15, GUL).rotateX(P / 2)), polkapinne(tratt[1] + 0.44 - HAVET, 0.16, { sidor: 10 }).translate(tratt[0] + 0.78, HAVET, tratt[2] - 0.4), pa(gele(0.6, 0.34, GUL), tratt[0] + 0.78, HAVET - 0.05, tratt[2] - 0.4), ...[0, 1, 2, 3, 4].map((i) => pa(boll(0.24, ['#ff8fab', '#7fd257', '#ffd257', '#b48cf2', '#6fc7dd'][i], 10), tratt[0] + Math.cos(i * 1.26) * 0.62, tratt[1] + 0.78, tratt[2] + Math.sin(i * 1.26) * 0.62)));
  // Utan färg i formen läcker ett värde över till konturernas vind, och då flyttar sig alla linjer i bilden.
  const glas = new THREE.Mesh(farga(new THREE.TubeGeometry(kurva, 54, RAD, 18), '#ffffff'), glaset);
  glas.renderOrder = 2;
  const g = grupp(vy, 0, 0, mitt, 7);
  g.position.z = 0;
  const bit = sak(benform('#ffd257'), 0.03), hjul = sak(ihop([ring(0.44, 0.09, GUL, 2 * P), ...[0, 1, 2].map((i) => pa(cyl(0.05, 0.05, 0.84, TON.gradde, 8), 0, 0, 0, [0, 0, (i * P) / 3])), pa(boll(0.13, '#ffd277', 10), 0, 0, 0.04)]), 0.04), luckor = [GUL, BLA].map((c) => utanSkugga(sak(ihop([cyl(RAD - 0.03, RAD - 0.03, 0.12, c, 22), pa(ring(RAD * 0.5, 0.07, TON.gradde), 0, 0.07, 0, [P / 2, 0, 0]), pa(ring(RAD * 0.5, 0.07, TON.gradde), 0, -0.07, 0, [P / 2, 0, 0])]), 0.035)));
  // Den blå kranen lyssnar, precis som trattarna vid banden.
  const ora = sak(pa(svarv([[0.1, 0], [0.14, 0.12], [0.24, 0.26], [0.42, 0.38], [0.6, 0.44], [0.62, 0.48], [0.4, 0.42], [0.2, 0.28], [0.05, 0.14]], (x, _y, z) => (Math.hypot(x, z) > 0.54 ? TON.gradde : BLA), 24), 0, 0, 0, [P / 2 - 0.15, 0, 0]), 0.04);
  bit.scale.setScalar(1.75);
  g.add(glas, bit, hjul, ora, ...luckor);
  hjul.position.set(gul[0], 1.28, gul[2] + 0.36);
  ora.position.set(bla[0], 1.3, bla[2] + 0.18);
  vy.grepp.set('ror', () => ({ p: [gul[0] + Math.cos(-hjul.rotation.z) * 0.44, 1.28 - Math.sin(-hjul.rotation.z) * 0.44, gul[2] + 0.36], r: 0.14, ut: 0.5 }));
  const hall = vy.ring(1.15, 'klibb', 'hall', gul[0], 0.05, gul[2]), klick = vy.ring(1.15, 'skall', 'klick', bla[0], 0.05, bla[2]), Q = new THREE.Quaternion(), V = new THREE.Vector3();
  luckor.forEach((q, i) => q.quaternion.setFromUnitVectors(UPP, mot(i + 1.09)));
  let puls = 0, forr = R.bla;
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, mitt)) return;
    const klar = vy.v.ben.has(ben), i = vy.v.med('klibb');
    if (R.bla > forr && forr === 0) puls = 1;
    forr = R.bla;
    puls = Math.max(0, puls - dt * 1.6);
    bit.visible = !R.ute && !klar;
    if (bit.visible) {
      const p = vid(R.f), m = mot(R.f), rullar = R.f % 1 > 0.01 ? 1 : 0;
      // Från början sticker det upp ur tratten, så att man ser att det sitter ett ben där.
      bit.position.copy(p).y += Math.sin(t * 3) * 0.02 - 0.14 + 1.25 * (1 - mjuk(R.f, 0, 0.3));
      Q.setFromUnitVectors(V.set(1, 0, 0), m);
      bit.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(V.set(1, 0, 0), -R.f * 9 * rullar));
    }
    luckor.forEach((q, n) => { const k = n + 1.09, p = vid(k), upp = mjuk(n ? R.bla : R.gul); q.position.set(p.x, p.y + upp * (RAD * 1.7), p.z); });
    hjul.rotation.z = -R.gul * 2.4 + (!klar && R.f < 2 && vy.lockar(gul[0], gul[2], 2.8, (k) => k.formaga === 'klibb') ? Math.sin(t * 5) * 0.1 : 0);
    ora.scale.setScalar(1 + Math.sin(puls * 14) * puls * 0.18 + (R.f >= 2 && !R.ute ? Math.sin(t * 5) * 0.04 : 0));
    hall.rita(t, dt, { visa: !klar && R.f < 2 && !vy.film, nara: vy.lockar(gul[0], gul[2], 2.8, (k) => k.formaga === 'klibb'), haller: vy.v.hundar[i].fast === 'ror' });
    klick.rita(t, dt, { visa: !klar && R.f >= 1 && !R.ute && !vy.film, nara: R.f >= 2 && vy.lockar(bla[0], bla[2], INST.forma.radie, (k) => k.formaga === 'skall') });
  });
}

// ---------- Kroken ----------
function krokvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const K = f.kroken, { x, z, upp, rep, ner, kran } = K.d, H = 6.7, topp = new THREE.Vector3(x, H, z), stolpe = new THREE.Vector3(rep[0], 2.55, rep[1]);
  pensel.stort(z, polkaror([[kran[0], 0, kran[1]], [kran[0], 4.6, kran[1]], [kran[0] + 0.25, 5.9, kran[1] + 0.05], [kran[0] + 1.2, 6.75, kran[1] + 0.25], [x, H + 0.12, z]], 0.24, { sidor: 13 }), pa(gele(0.72, 0.42, TON.mint), kran[0], 0, kran[1]), pa(virvel(0.4, 0.26, { farger: ['#ffd257', TON.gradde] }), x, H, z, [0, P / 4, 0]),
    polkapinne(2.35, 0.17, { farger: [TON.gradde, '#ffd277'], sidor: 12 }).translate(rep[0], 0, rep[1]), pa(gele(0.6, 0.32, GUL), rep[0], 0, rep[1]), pa(virvel(0.3, 0.24, { farger: ['#ffd257', TON.gradde] }), rep[0], 2.55, rep[1], [0, P / 4, 0]));
  const g = grupp(vy, 0, 0, z, 7), ljus = new THREE.Color('#fff3dc'), mork = new THREE.Color(GUL), prick = (i: number, j: number) => ((i + j) % 4 ? ljus : mork), linor = [new Slang(4, 6, prick, 0.025), new Slang(16, 6, prick, 0.025), new Slang(5, 6, prick, 0.025)];
  g.position.z = 0;
  const krok = sak(ihop([ror([[0, 0.95, 0], [0, 0.62, 0], [0.02, 0.42, 0], [0.34, 0.26, 0], [0.46, -0.08, 0], [0.2, -0.4, 0], [-0.2, -0.38, 0], [-0.42, -0.1, 0]], 0.09, TON.himmelmork, 30, 9), pa(boll(0.13, TON.gradde, 10), -0.42, -0.06, 0), pa(ring(0.14, 0.05, TON.gradde), 0, 1.02, 0)]), 0.035), bit = sak(benform('#ffd257'), 0.03), tofs = sak(ihop([pa(ring(0.25, 0.08, GUL), 0, -0.24, 0), pa(boll(0.12, TON.gradde, 10), 0, 0.06, 0)]), 0.035);
  bit.scale.setScalar(2.2);
  g.add(krok, bit, tofs, ...linor.map((q) => q.g));
  const krets = vy.ring(1.1, 'klibb', 'hall', rep[0], 0.05, rep[1]), A = new THREE.Vector3(), punkter = [4, 16, 5].map((n) => Array.from({ length: n }, () => new THREE.Vector3()));
  let sving = 0, fart = 0, y0 = K.y;
  vy.grepp.set('krok', () => ({ p: tofs.position.clone().add(A.set(0, -0.44, 0)).toArray() as P3, r: 0.13, ut: 0.5 }));
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, z)) return;
    // Kroken gungar när den rör sig, och tofsen dras ner lika mycket som den sänks.
    fart += (-sving * 14 + (K.y - y0) * 40 * Math.sin(t * 2.4) - fart * 1.1) * dt;
    sving += fart * dt;
    y0 = K.y;
    const ned = (upp - K.y) / (upp - ner), klar = vy.v.ben.has(K.d.ben), s = sving + Math.sin(t * 1.3) * 0.045;
    krok.position.set(x + Math.sin(s) * (H - K.y), K.y + 0.36, z);
    krok.rotation.z = s;
    // Benet hänger med ena änden i kroken. När det går att ta är det spelets eget ben som syns.
    bit.visible = !klar && !K.nere;
    bit.position.set(krok.position.x, K.y + 0.1, z);
    bit.rotation.set(0, t * 0.6, s);
    tofs.position.set(rep[0] - 0.28, 2.05 - ned * 0.95, rep[1] + 0.3);
    const [a, b, c] = punkter;
    a.forEach((p, i) => p.lerpVectors(topp, A.set(krok.position.x, krok.position.y + 1.05, z), i / 3));
    b.forEach((p, i) => { const u = i / 15; p.lerpVectors(topp, stolpe, u).y -= 4 * (0.55 - ned * 0.4) * u * (1 - u) + 0.02 * Math.sin(t * 2 + i); });
    c.forEach((p, i) => p.lerpVectors(A.set(rep[0] - 0.2, 2.6, rep[1] + 0.2), tofs.position, i / 4));
    linor.forEach((q, i) => q.satt(punkter[i], () => 0.055));
    krets.rita(t, dt, { visa: !klar && !vy.film, nara: vy.lockar(rep[0], rep[1], 2.8, (k) => k.formaga === 'klibb'), haller: vy.v.hundar[vy.v.med('klibb')].fast === 'krok' });
  });
}

// ---------- Grytan vid degmaskinen ----------
/** Så mycket står locket på glänt över benet. */
const PAGLANT = 0.17;
/** En gryta full med godis. När den stora lyfter på locket hoppar den lilla i, rotar runt med svansen i vädret och hoppar ut igen med benet. */
function lockvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const L = f.locket, { x, z, r, h: H, godis } = L.d, FARGER = ['#ff8fab', '#ffd257', '#7fd257', '#6fc7dd', '#b48cf2', '#fff6e6'];
  // Röret från maskinen, som håller grytan varm.
  pensel.stort(z, kragror([[x - 0.3, 0.7, z - r * 0.9], [x - 0.6, 0.75, z - r - 0.9], [x - 0.9, 0.7, z - r - 2.4], [x - 0.9, 0.5, z - r - 3.2]], 0.24, '#7fd257', '#5aa83c', { var_: 1.1, sidor: 10 }));
  const gryta = sak(ihop([
    svarv([[0, 0.24], [r * 0.7, 0.24], [r * 0.98, 0.5], [r * 1.02, 0.95], [r * 0.97, H - 0.18], [r * 1.05, H - 0.1], [r * 1.05, H + 0.02], [r * 0.9, H + 0.02], [r * 0.87, H - 0.2], [r * 0.86, godis - 0.12]], (px, y, pz) => (Math.hypot(px, pz) < r * 0.9 && y > 1 && y < H - 0.05 ? '#a8304a' : y > H - 0.14 ? TON.gradde : y > 0.86 && y < 1.12 ? '#ff7f8e' : TON.rod), 30),
    // Godiset: en mjuk kulle av strössel med karameller och gelébitar ovanpå.
    svarv([[r * 0.88, godis - 0.14], [r * 0.7, godis - 0.04], [r * 0.36, godis + 0.03], [0, godis + 0.05]], (px, _y, pz) => FARGER[Math.floor(slump(Math.round(px * 9), Math.round(pz * 9)) * 6)], 22),
    ...Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, q = r * 0.76 * Math.sqrt((i + 0.7) / 22), y = godis - 0.1 * (q / r) ** 2; return i % 3 ? pa(gele(0.13, 0.17, FARGER[i % 5], 9), Math.cos(a) * q, y - 0.03, Math.sin(a) * q, [slump(i, 1) - 0.5, a, slump(i, 2) - 0.5]) : pa(boll(0.11, FARGER[(i * 2) % 6], 9), Math.cos(a) * q, y + 0.05, Math.sin(a) * q); }),
    ...[0.5, 2.6, 4.7].map((a) => pa(boll(0.2, TON.gradde, 12), Math.sin(a) * r * 0.74, 0.16, Math.cos(a) * r * 0.74)), ...[-1, 1].map((s) => pa(ring(0.24, 0.09, TON.gradde), s * (r * 1.02 + 0.12), 1.25, 0)),
  ]), 0.05), stomme = vy.lagg(new THREE.Group(), x, 0, z);
  const g = new THREE.Group(), lock = sak(ihop([svarv([[0, -0.04], [r * 0.95, -0.04], [r * 1.04, 0.04], [r * 1, 0.12], [r * 0.8, 0.34], [r * 0.4, 0.52], [0, 0.56]], (px, y, pz) => (y < 0.1 ? TON.gradde : Math.hypot(px, pz) < r * 0.45 ? '#ff7f8e' : TON.rod), 30), pa(cyl(0.12, 0.17, 0.2, GUL, 12), 0, 0.62, 0), pa(boll(0.24, GUL, 14), 0, 0.84, 0), pa(boll(0.09, '#ffe2a0', 8), -0.08, 0.94, 0.14)]), 0.045);
  // Benet sticker ut under locket, som står på glänt. När vännen lyfter det trillar benet ner i godiset.
  const bit = sak(benform('#ffd257'), 0.03);
  bit.scale.setScalar(2.4);
  stomme.add(bit);
  // Locket fälls upp bakåt, runt kanten längst bort.
  lock.position.set(0, 0.04, r);
  g.add(lock);
  g.position.set(0, H, -r);
  stomme.add(gryta, g);
  const krets = vy.ring(r + 0.75, 'klibb', 'hall', x, 0.05, z);
  hoppain(vy, 'skall', 0, L.framfor[1], 'grytan', () => (L.vem === null && L.oppet > 0.6 && !vy.v.ben.has(L.d.ben) ? L.framfor : null), 6);
  const V = new THREE.Vector3();
  let skrammel = 0, sank = 0, tryck = 0, fart = 0, inne = false, nasta = 0;
  vy.grepp.set('lock', () => { lock.localToWorld(V.set(0, 0.84, 0)); return { p: V.toArray() as P3, r: 0.26, ut: 0.5 }; });
  vy.egenplats = (vad, n) => (vad === 'ben' && n === L.d.ben && (L.oppet > 0.4 || vy.v.ben.has(n)) ? [x, godis - sank, z] : null);
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, z)) return;
    const lugn = f.maskin.lugn, klar = vy.v.ben.has(L.d.ben), nara = lugn && !klar && vy.lockar(x, z, 4, (k) => k.formaga === 'klibb'), rotar = L.vem !== null && L.tid > 0;
    skrammel += ((nara || !lugn ? 1 : 0) - skrammel) * Math.min(1, dt * 4);
    const ner = mjuk(L.oppet, 0, 0.4);
    bit.visible = !klar && L.oppet <= 0.4;
    bit.position.set(0.3 * (1 - ner), H + 0.2 + (godis + 0.1 - H) * ner, r * 1.08 * (1 - ner));
    bit.rotation.set(0, -0.55 - ner * 0.6, -0.28);
    g.rotation.x = -PAGLANT - mjuk(L.oppet) * (1.25 - PAGLANT) - (L.oppet > 0 ? 0 : Math.max(0, Math.sin(t * 9) * Math.sin(t * 1.7)) * 0.07 * skrammel);
    // Grytan trycks ihop när någon landar i den eller tar sats, och gungar medan den rotar.
    if (rotar !== inne) (inne = rotar), (fart -= rotar ? 2.6 : 2);
    fart += (-tryck * 260 - fart * 9) * dt;
    tryck += fart * dt;
    const gung = rotar ? Math.sin(L.tid * 24) * 0.022 : 0;
    stomme.scale.set(1 - tryck * 0.5, 1 + tryck, 1 - tryck * 0.5);
    stomme.rotation.z = gung;
    sank += ((rotar && !klar ? 0.9 : 0) - sank) * Math.min(1, dt * (klar ? 30 : 16));
    // Godiset sprutar bakåt mellan tassarna.
    if (rotar && L.tid < INST.fabrik.gryta.ben && (nasta -= dt) < 0) {
      nasta = 0.045;
      const a = Math.random() * 7, k = 1.2 + Math.random() * 1.6;
      vy.kasta(x + Math.cos(a) * 0.3, H - 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * k, 3.4 + Math.random() * 2.2, Math.sin(a) * k + 0.8, FARGER[Math.floor(Math.random() * 6)], 0.75 + Math.random() * 0.4);
    }
    krets.rita(t, dt, { visa: lugn && !klar && !vy.film, nara, haller: vy.v.hundar[vy.v.med('klibb')].fast === 'lock' });
  });
}

// ---------- Polkagrisorgeln ----------
const TONFARG = ['#ff7f95', '#ffb04d', '#ffe066', '#8fdc6a', '#6fd0e6', '#8fa6ff', '#d38cf2'];
function orgelvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const O = f.orgeln, { x, z, antal } = O.d, B = antal * 0.62, plats = (k: number) => x + (k - (antal - 1) / 2) * 0.62, L = 2.7;
  const lada = (b: number, h: number, d: number, r: number) => { const s = new THREE.Shape(), q = b / 2 - r, p = h - r; s.moveTo(-b / 2, 0).lineTo(-b / 2, p).quadraticCurveTo(-b / 2, h, -q, h).lineTo(q, h).quadraticCurveTo(b / 2, h, b / 2, p).lineTo(b / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: d - 0.16, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2 + 0.08); };
  pensel.stort(z, pa(farga(lada(B - 0.1, 1.24, 0.72, 0.5), (_x, y) => (y > 1.1 ? '#ffd9e2' : '#ef6d84')), x, 0, z - 0.08), pa(farga(lada(B - 0.5, 0.86, 0.36, 0.3), '#fff3dc'), x, 0, z + 0.34), ...[-1, 1].map((s) => pa(virvel(0.44, 0.24), x + s * (B / 2 - 0.34), 0.98, z + 0.34)), pa(ring(0.26, 0.09, GUL), x + B / 2 + 0.06, 0.62, z + 0.1, [0, P / 2, 0]));
  const pipa = ihop([polkapinne(L, 0.2, { farger: ['#ffffff', '#e9cfd2'], sidor: 12, steg: 0.26 }), pa(svarv([[0, 0], [0.2, 0], [0.24, 0.1], [0.36, 0.26], [0.38, 0.32], [0.28, 0.3], [0.1, 0.12], [0, 0.1]], (px, _y, pz) => (Math.hypot(px, pz) < 0.27 ? '#c99aa4' : '#ffffff'), 18), 0, L, 0)]), pipor = new Skara(vy, pipa, antal, { kant: 0.04, farger: true }), tangenter = new Skara(vy, pa(gele(0.24, 0.2, '#ffffff', 14), 0, 0, 0), antal, { kant: 0.03, skugga: false, farger: true }), noter = new Skara(vy, boll(0.16, '#ffffff', 10), 18, { kant: 0.025, skugga: false, farger: true });
  const klick = vy.ring(2.6, 'skall', 'klick', x, 0.04, z + 1.3), krets = vy.ring(2.15, 'klibb', 'hall', x, 0.04, z + 1.3), ute = Array.from({ length: 18 }, () => ({ k: 0, t: 9 })), forr = [...O.lat];
  let nr = 0;
  vy.grepp.set('orgel', () => ({ p: [x + B / 2 + 0.06, 0.62, z + 0.1], r: 0.26, ut: 0.5 }));
  vy.uppdatera.push((t, dt) => {
    [pipor, tangenter, noter].forEach((q) => q.borja());
    if (synsVid(vy, z)) {
      const lust = vy.lockar(x, z, INST.forma.radie, (k) => k.formaga === 'skall') ? 1 : 0;
      for (let k = 0; k < antal; k++) {
        const s = O.lat[k], hopp = s < 0.9 ? Math.exp(-s * 5) * Math.cos(s * 22) : 0, h = -0.35 + (k / (antal - 1)) * 1.15 + (k % 2) * 0.12;
        if (s < forr[k]) ute[nr++ % 18] = { k, t: 0 };
        forr[k] = s;
        pipor.satt(plats(k), h + Math.abs(hopp) * 0.28 + lust * Math.max(0, Math.sin(t * 5 - k * 0.8)) * 0.06, z - 0.12, [0, 0, 0], [1 - hopp * 0.16, 1 + hopp * 0.1, 1 - hopp * 0.16], TONFARG[k]);
        tangenter.satt(plats(k), 0.84 - (s < 0.18 ? 0.13 : 0), z + 0.36, [0, 0, 0], 1, TONFARG[k]);
      }
      // En liten boll i tonens färg singlar upp ur pipan.
      for (const q of ute) {
        q.t += dt;
        if (q.t > 1.5) continue;
        const h = -0.35 + (q.k / (antal - 1)) * 1.15 + L + 0.3;
        noter.satt(plats(q.k) + Math.sin(q.t * 5 + q.k) * 0.22, h + q.t * 1.5, z - 0.1 + q.t * 0.4, [0, 0, 0], Math.sin(Math.min(1, q.t / 1.5) * P) * 1.1, TONFARG[q.k]);
      }
    }
    [pipor, tangenter, noter].forEach((q) => q.klar());
    const nara = vy.v.hundar.some((h) => Math.hypot(h.x - x, h.z - z) < 5);
    klick.rita(t, dt, { visa: nara && !vy.film, nara: true });
    krets.rita(t, dt, { visa: nara && !vy.film, nara: true, haller: O.hallen });
  });
}

// ---------- Tuggummimaskinen ----------
function bubbelvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const U = f.bubblan, { x, z, spak: [sx, sz] } = U.d, KULA = ['#ff8fab', '#7fd257', '#ffd257', '#b48cf2', '#6fc7dd'], pip: P3 = [x, 1.12, z + 0.98];
  pensel.stort(z, ...[svarv([[0, 0], [0.86, 0], [0.9, 0.1], [0.84, 0.24], [0.66, 0.4], [0.62, 1.2], [0.8, 1.46], [0.78, 1.56], [0, 1.58]], (_x, y) => (y < 0.2 ? TON.gradde : TON.rosamork), 26), pa(cyl(0.42, 0.56, 0.2, TON.rosamork, 22), 0, 3.28, 0), pa(boll(0.2, TON.gradde, 12), 0, 3.46, 0), pa(ring(0.8, 0.09, TON.gradde), 0, 1.6, 0, [P / 2, 0, 0]),
    ror([[0, 0.98, 0.5], [0, 1, 0.76], [0, 1.1, 0.94]], 0.2, TON.gradde, 8, 12), pa(ring(0.2, 0.07, '#ff7fb4'), 0, 1.13, 1, [0.5, 0, 0]),
    ...Array.from({ length: 30 }, (_, i) => { const y = -0.74 + Math.floor(i / 9) * 0.34, a = i * 2.4, q = Math.sqrt(Math.max(0.06, 1 - y * y)) * 0.74; return pa(boll(0.2, KULA[i % 5], 9), Math.cos(a) * q * 0.92, 2.42 + y * 0.92, Math.sin(a) * q * 0.92); })].map((g) => g.translate(x, 0, z)),
    // Slangen från pumpen vid spaken in i maskinen.
    kragror([[sx, 0.3, sz], [sx + 0.7, 0.13, sz + 0.12], [(sx + x) / 2, 0.1, sz + 0.2], [x - 1, 0.13, sz + 0.16], [x - 0.42, 0.5, z + 0.42]], 0.12, '#ff9ac6', '#ff7fb4', { var_: 0.6, sidor: 9 }),
    ...[svarv([[0, 0], [0.62, 0], [0.64, 0.08], [0.52, 0.2], [0, 0.2]], TON.gradde, 24), svarv([[0, 0.16], [0.46, 0.16], [0.46, 0.34], [0.34, 0.48], [0, 0.5]], (_x, y) => (y > 0.4 ? '#ffd277' : GUL), 22)].map((g) => g.translate(sx, 0, sz)));
  const klot = glasklot(0.98, '#f4fbff', 24), g = grupp(vy, 0, 0, z, 4), spak = sak(ihop([polkapinne(1.3, 0.11, { farger: [GUL, TON.gradde], sidor: 12, steg: 0.16, varv: 0.7 }), pa(boll(0.29, (_x, y) => (y > 0.12 ? '#ffd277' : GUL), 18), 0, 1.44, 0)]), 0.04), bubbla = sak(farga(new THREE.SphereGeometry(1, 30, 22), (_x, y, bz) => (y > 0.55 && bz > 0.1 ? '#ffd3e6' : y < -0.5 ? '#ff7fb4' : '#ff9ac6')), 0.045);
  g.position.z = 0;
  klot.position.set(x, 2.44, z);
  spak.position.set(sx, 0.4, sz);
  g.add(klot, spak, bubbla);
  const krets = vy.ring(1.05, 'klibb', 'hall', sx, 0.05, sz), klick = vy.ring(1.7, 'skall', 'klick', x, 0.05, z + 1.1);
  vy.grepp.set('bubbla', () => ({ p: [sx, 0.4 + Math.cos(spak.rotation.x) * 0.8, sz + Math.sin(spak.rotation.x) * 0.8], r: 0.15, ut: 0.6 }));
  let lut = -0.4, fart = 0, antal = U.antal;
  vy.uppdatera.push((t, dt) => {
    if (!synsVid(vy, z)) return;
    const haller = vy.v.hundar[vy.v.med('klibb')].fast === 'bubbla';
    fart += ((haller ? 0.5 + Math.sin(t * 9) * 0.1 : -0.4) - lut) * 130 * dt;
    fart *= Math.exp(-dt * 10);
    spak.rotation.x = lut += fart * dt;
    if (U.antal !== antal) {
      antal = U.antal;
      // Den spricker, och tuggummit yr.
      for (let i = 0; i < 26; i++) { const a = i * 2.4, h = slump(i, antal); vy.puff(pip[0] + Math.cos(a) * 0.8, pip[1] + 0.4 + h * 1.4, pip[2] + 0.8 + Math.sin(a) * 0.8, i % 3 ? '#ff9ac6' : '#ffd3e6', 1, 5); }
    }
    const R = 0.12 + mjuk(U.r) * 1.2, dallr = Math.sin(t * 11) * 0.025 * (haller ? 1 : 0.4);
    bubbla.visible = U.r > 0.01;
    bubbla.scale.set(R * (1 + dallr), R * (1 - dallr), R * (1 + dallr));
    bubbla.position.set(pip[0] + Math.sin(t * 2) * 0.03 * R, pip[1] + R * 0.55, pip[2] + R * 0.82);
    krets.rita(t, dt, { visa: !vy.film, nara: vy.lockar(sx, sz, 2.8, (k) => k.formaga === 'klibb'), haller });
    klick.rita(t, dt, { visa: U.r > 0.45 && !vy.film, nara: true });
  });
}

// ---------- Trampolinerna ----------
/** Hyssen: en studsmatta av en jätteklubba, och en låg gelépudding på ett fat. Ovansidan ligger på 0,6 m, precis där hundarna landar. */
export function trampolin(vy: Varldsvy, h: Hyss, nr: number): boolean {
  if (h.typ !== 'svamp') return false;
  const { r } = h, form = nr ? ihop([
    svarv([[0, 0], [r * 1.1, 0], [r * 1.18, 0.06], [r * 1.1, 0.12], [0, 0.11]], TON.gradde, 32),
    // Puddingen är räfflad som sin form, med en karamellsås som rinner över kanten.
    svarv([[0, 0.1], [r * 0.99, 0.1], [r * 1.02, 0.2], [r * 0.97, 0.4], [r * 0.87, 0.54], [r * 0.7, 0.6], [0, 0.61]], (px, y, pz) => { const a = Math.atan2(pz, px); return y > 0.5 + 0.09 * Math.sin(a * 7) ? '#ffcf4d' : Math.sin(a * 14) > 0.35 ? '#ff9f8f' : '#ff7f7a'; }, 56),
    ...Array.from({ length: 9 }, (_, i) => pa(skumform(0.15, 0.2, '#ffffff', 10), Math.cos(i * 0.698 + 0.2) * r * 0.98, 0.09, Math.sin(i * 0.698 + 0.2) * r * 0.98)),
  ]) : ihop([
    randsvarv(avrunda([[r * 0.6, 0.01], [r * 0.88, 0.01], [r * 0.98, 0.12], [r * 0.9, 0.28], [r * 0.82, 0.42]], 1), { farger: ['#ff9fba', '#fff3ea'], rander: 9 }),
    randsvarv(avrunda([[r * 0.8, 0.4], [r * 0.9, 0.35], [r * 1.02, 0.4], [r * 1.05, 0.5], [r * 1.0, 0.61], [r * 0.9, 0.64], [r * 0.8, 0.58]], 1), { rander: 11 }),
    pa(virvel(r * 0.88, 0.14, { farger: ['#ff9fba', '#ffe9ee', '#ffcf4d', '#fff6e6'], rander: 2, vrid: 1.7, sidor: 48 }), 0, 0.53, 0, [-P / 2, 0, 0]),
    ...KARAM.map((f, i) => pa(boll(0.13, f, 10), Math.cos(i * 1.257 + 0.4) * r * 1.03, 0.13, Math.sin(i * 1.257 + 0.4) * r * 1.03)),
  ]);
  vy.studs.push({ g: vy.lagg(sak(form, 0.05), h.x, 0, h.z), x: h.x, z: h.z, f: 0 });
  return true;
}
const KARAM = ['#b48cf2', '#7fd257', '#ffd257', '#6fc7dd', '#ff7f95'];

export function prylvy(vy: Varldsvy, b: Bana, f: Fabriken, pensel: Pensel) {
  bagen(b, pensel);
  rorvy(vy, f, pensel);
  krokvy(vy, f, pensel);
  lockvy(vy, f, pensel);
  orgelvy(vy, f, pensel);
  bubbelvy(vy, f, pensel);
}
