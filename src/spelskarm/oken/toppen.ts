import * as THREE from 'three';
import { INST } from '../../installningar';
import { KABIN } from '../../regler/oken/tidsmaskin';
import { BLADEN } from '../../regler/oken/mattan';
import { PYRAMID, TAK } from '../../varldar/oknen';
import { boll, brada, cyl, farga, hud, ihop, kantad, kontur, malat, pa, ring, ror, sak, slump, utanSkugga } from '../former';
import { glans } from '../kontor/guldbandet';
import { Stel } from '../kontor/stel';
import { Ring, VEMFARG } from '../ringar';
import { solglasogon } from '../solglasogon';
import { darr, klam, mjuk, mot, type Del, type Scen } from './del';
import { F, guldfarg, ljusfarg } from './farg';
import { obelisk, P, smalna, sten, type G } from './form';
import { eldfat } from './grottan';
import { Korn, Ljusband } from './korn';
import { Lagor } from './lagor';
import { KVALLSAZ } from './stamning';
import { hundstaty } from './statyer';
import { block, lys, takfarg } from './tempel';
import { tidsljus } from './tidsljus';
import { Kabin, kabinljus } from './tidsmaskin';

/**
 * Pyramidens topp i solnedgången: golvet med de två runda hålen, stenbladen som öppnar sig för mattan, guldhunden med mattes solglasögon och ringen med tolv timmar runt den.
 * När de ylar träffar solens sista stråle skivan mellan öronen. Den skickar ljuset vidare runt ringen som en visare, timmarna tänds, stenarna glider undan och tidsmaskinen kommer upp.
 */
const { sin, cos, max } = Math, V = THREE.Vector3, Y = PYRAMID.tak, T = INST.oken.maskin, [SX, SZ, SR] = TAK.schakt, [MX, MZ] = TAK.staty, HAL = KABIN.hal;
/** Golvets kanter. */
const X = 14.9, Z0 = -449, Z1 = -476.4;
/** Gångjärnen till bladen, och hur långt upp de slår. */
const BLAD = { r: SR - 0.08, n: 8, tjock: 0.22, upp: 1.95 } as const;
/** Statyns storlek, sockelns höjd och skivan mellan öronen. */
const STATY = { s: 0.98, sockel: 0.34, skiva: 3.12, skivz: 0.2 } as const;
/** Solglasögonen på nosen: plats och storlek. */
const BRILLOR = { p: new V(0, STATY.sockel + 1.93 * STATY.s, 0.93 * STATY.s), s: 2.1 } as const;

/** En bit av en platt ring: från r0 till r1, med mitten åt +z och ovansidan i höjden h. */
function bit(r0: number, r1: number, halv: number, h: number, f: string, kant = 0.03, luft = 0): G {
  const s = new THREE.Shape(), a = P / 2 - halv, b = P / 2 + halv, d = luft / r1, e = r0 > 0.05 ? luft / r0 : 0;
  s.absarc(0, 0, r1, a + d, b - d, false);
  if (r0 > 0.05) s.absarc(0, 0, r0, b - e, a + e, true);
  else s.lineTo(0, luft * 2);
  return farga(new THREE.ExtrudeGeometry(s, { depth: h - kant, bevelEnabled: kant > 0, bevelThickness: kant, bevelSize: kant, bevelSegments: 1, bevelOffset: -kant, curveSegments: 10 }).rotateX(-P / 2).scale(1, 1, -1).scale(1, 1, 1), f);
}
/** Vänder tillbaka trianglarna efter en spegling. */
function ratt(g: G): G {
  const q = g.index ? g.toNonIndexed() : g;
  for (const namn of Object.keys(q.attributes)) { const a = q.attributes[namn] as THREE.BufferAttribute, n = a.itemSize, l = a.array as Float32Array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const j = (i + 1) * n + k, m = (i + 2) * n + k, t = l[j]; l[j] = l[m]; l[m] = t; } }
  q.computeVertexNormals();
  return q;
}
const tarta = (...q: Parameters<typeof bit>): G => ratt(bit(...q));
/** Ett blad i öppningen: sten med en kant av guld. Tillsammans är de en sol. Gångjärnet ligger i origo och spetsen pekar åt -z. */
function blad(i: number): G {
  const h = P / BLAD.n, lagg = (g: G, y: number, hur = 1) => kantad(pa(g, 0, y - BLAD.tjock, -BLAD.r), hur);
  return ihop([lagg(tarta(0, BLAD.r, h, BLAD.tjock, i % 2 ? '#e6c698' : '#d9b483', 0.03, 0.02), 0), lagg(tarta(2.5, 2.72, h, 0.05, F.guld, 0, 0.06), BLAD.tjock - 0.01, 0.5), lagg(tarta(0.05, 0.86, h, 0.07, F.guld, 0.02, 0.03), BLAD.tjock - 0.02, 0.6), lagg(tarta(1.0, 1.12, h, 0.04, F.korall, 0, 0.05), BLAD.tjock - 0.01, 0.4),
    kantad(pa(farga(new THREE.ConeGeometry(0.34, 1.05, 3).rotateX(P / 2), i % 2 ? F.korall : F.lapis), 0, 0.0, -BLAD.r + 1.78, [0, 0, 0], [1, 0.1, 1]), 0.4)]);
}
/** En vimpel på en stång, med tyget utåt höger. */
function vimpel(h: number, f: string, g: string): G[] {
  const rader = Array.from({ length: 9 }, (_, i): [number, number, number][] => { const u = i / 8, w = 0.62 * (1 - u * 0.86), y = h - 0.75 - 0.3 * u * u + 0.1 * sin(u * 5); return [[u * 3.1, y + w, 0.1 * sin(u * 6)], [u * 3.1, y, 0.1 * sin(u * 6) + 0.03], [u * 3.1, y - w, 0.1 * sin(u * 6)]]; });
  return [1, -1].map((s) => { const q = farga(hud(s > 0 ? rader : rader.map((r) => [...r].reverse()), false, false), (_x, y) => (Math.abs(y - h + 0.85) < 0.2 ? g : f)), p = q.attributes.position; return kantad(q.setAttribute('vaj', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => 0.13 * p.getX(i)), 1)), s > 0 ? 0.5 : 0); });
}

export function toppen({ vy, o, liten, stor }: Scen): Del {
  const M = o.matta, tid = o.maskin, rot = new THREE.Group(), H = vy.v.hundar, still: G[] = [], guld: G[] = [], golv: G[] = [], bladen = BLADEN(M.vag);
  rot.visible = false;
  vy.rot.add(rot);
  // ---------- Golvet och trappstegen ner ----------
  // Måtten är världens egna, för mönstret i stenen räknas därifrån.
  const plan = new THREE.Shape().moveTo(-X, -Z0).lineTo(-X, -Z1).lineTo(X, -Z1).lineTo(X, -Z0).lineTo(-X, -Z0);
  for (const [x, z, r] of [[SX, SZ, SR], [MX, MZ, HAL]]) plan.holes.push(new THREE.Path().absarc(x, -z, r, 0, P * 2, false));
  golv.push(farga(new THREE.ShapeGeometry(plan, 40).rotateX(-P / 2).translate(0, Y, 0), '#ffffff'));
  for (let k = 0; k < 4; k++) {
    const x = X + k * 2.5, z0 = Z0 + k * 2.5, z1 = Z1 - k * 2.5, y = Y - k * 2.4 - 2.4, h = k ? 2.4 : 2.39, d = 3;
    for (const s of [-1, 1]) golv.push(pa(block(d, h, z0 - z1), s * (x - d / 2), y, (z0 + z1) / 2));
    for (const z of [z0 - d / 2, z1 + d / 2]) golv.push(pa(block(x * 2 - d * 2, h, d), 0, y, z));
  }
  // Muren runt om. Framtill är den så låg att man ser in över den.
  const mur = (x: number, z: number, b: number, d: number, h: number) => { golv.push(pa(block(b, h, d), x, Y - 0.02, z)); guld.push(kantad(pa(farga(brada(b + 0.06, 0.09, d + 0.06, '#fff'), F.guld), x, Y + h - 0.02, z), 0.5)); };
  mur(0, Z1 + 0.35, X * 2, 0.7, 0.62);
  mur(0, Z0 - 0.3, X * 2, 0.6, 0.26);
  for (const s of [-1, 1]) mur(s * (X - 0.35), (Z0 + Z1) / 2 - 0.02, 0.7, Z0 - Z1 - 1.34, 0.62);
  const tinne = (x: number, z: number, i: number) => { still.push(kantad(pa(smalna(sten(1.05, 0.95, 0.72, i, ['#fff0d6', '#e9bd8d'], 0.1), 0.95, 0.72), x, Y + 0.6, z))); guld.push(kantad(pa(farga(new THREE.ConeGeometry(0.34, 0.5, 4).rotateY(P / 4), F.guldljus), x, Y + 1.78, z), 0.7)); };
  for (let i = 0; i < 8; i++) { const x = -12.6 + i * 3.6; if (Math.abs(x) > 1) tinne(x, Z1 + 0.35, i); }
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) tinne(s * (X - 0.35), -453.4 - i * 3.55, i + 9 * s);
  // Obeliskerna i hörnen står ett steg ner, utanför muren. Vimplarna vajar bakom statyn.
  for (const s of [-1, 1]) still.push(pa(obelisk(8.6, 0.95, s > 0 ? 3 : 8), s * (X + 1.35), Y - 2.4, Z1 - 0.9));
  for (const [x, f, g, h] of [[-9.6, F.lapis, F.guld, 7.4], [8.0, F.korall, F.vit, 7.0]] as const) {
    guld.push(kantad(pa(cyl(0.07, 0.11, h + 2.4, F.guldmork, 9), x, Y + h / 2 - 1.2, Z1 - 0.8), 0.7), kantad(pa(boll(0.19, F.guldljus, 10), x, Y + h + 0.1, Z1 - 0.8), 0.7));
    still.push(...vimpel(h, f, g).map((q) => pa(q, x + 0.08, Y, Z1 - 0.8)));
  }
  // Inläggningarna i golvet: ringarna runt hålen och en gång av guld mellan dem.
  for (const [x, z, r] of [[SX, SZ, SR + 0.16], [MX, MZ, HAL + 0.13], [MX, MZ, HAL + 0.5]]) guld.push(kantad(pa(ring(r, r > HAL + 0.4 && r < SR ? 0.1 : 0.05, F.guld, P * 2, [6, 64]).rotateX(P / 2), x, Y + 0.005, z, [0, 0, 0], [1, 0.4, 1]), 0.4));
  for (const s of [-1, 1]) guld.push(kantad(pa(brada(0.09, 0.03, 8.4, F.guld), s * 1.7, Y + 0.012, -455.5), 0.3));
  for (const [x, z] of TAK.fat) still.push(pa(eldfat(), x, Y, z, [0, -x * 0.05, 0], [1.15, 1.15, 1.15]));
  const morkt = new THREE.Mesh(new THREE.CylinderGeometry(HAL, HAL, 5, 40, 1, true).translate(MX, Y - 2.5, MZ), new THREE.MeshBasicMaterial({ color: '#241a30', side: THREE.BackSide }));
  const golvet = new THREE.Mesh(ihop(golv.map((g) => (g.index ? g.toNonIndexed() : g))), takfarg);
  golvet.receiveShadow = true;
  const stilla = sak(ihop(still), 0.05), guldet = sak(ihop(guld), 0.04, guldfarg), hal = new THREE.Mesh(new THREE.CircleGeometry(HAL, 40).rotateX(-P / 2).translate(MX, Y - 4.6, MZ), new THREE.MeshBasicMaterial({ color: '#160f22' }));
  utanSkugga(guldet);
  rot.add(golvet, stilla, guldet, morkt, hal);

  // ---------- Bladen över schaktet ----------
  const stenblad = new Stel(null, Array.from({ length: BLAD.n }, (_, i) => blad(i)), 0, 0, 0.04), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UPP = new V(0, 1, 0), AX = new V(1, 0, 0), pos = new V();
  rot.add(utanSkugga(stenblad.g));
  let oppet = 0, stangda = 9, forraoppet = -1;

  // ---------- Ringen med tolv timmar ----------
  const timsten = ihop([kantad(tarta(1.2, HAL - 0.05, P / 12, 0.26, '#f0d3a4', 0.035, 0.035)), kantad(pa(tarta(1.42, 2.44, P / 16, 0.03, '#d6a875', 0, 0.05), 0, 0.255, 0), 0.4)]), stenar = new THREE.InstancedMesh(timsten, malat, 12), linjer = new THREE.InstancedMesh(timsten, kontur(0.035), 12), ljusform = ihop([cyl(0.2, 0.22, 0.05, '#ffffff', 16), ...[0, 1, 2, 3].map((i) => pa(farga(new THREE.ConeGeometry(0.075, 0.17, 3), '#ffffff'), sin((i * P) / 2) * 0.31, 0, cos((i * P) / 2) * 0.31, [P / 2, 0, -(i * P) / 2 + P / 2], [1, 1, 0.4]))]), ljusen = new THREE.InstancedMesh(ljusform, ljusfarg, 12);
  linjer.instanceMatrix = stenar.instanceMatrix;
  linjer.userData.kontur = true;
  for (const q of [stenar, linjer, ljusen]) q.frustumCulled = false;
  stenar.receiveShadow = true;
  const SLACKT = new THREE.Color('#8a5a35'), TANT = new THREE.Color('#ffe9a6'), farg = new THREE.Color(), m4 = new THREE.Matrix4(), ETT = new V(1, 1, 1);
  for (let k = 0; k < 12; k++) ljusen.setColorAt(k, SLACKT);
  rot.add(stenar, linjer, ljusen);
  const glod = new Array(12).fill(0) as number[];

  // ---------- Statyn, glasögonen och kabinen ----------
  const kabin = new Kabin(), staty = new THREE.Group(), kropp = hundstaty('stor', { ned: '#e39a26', upp: '#ffd766', mark: F.lapis, guld: F.guldljus, steg: 0.09 }), S = STATY;
  const skiva = [kantad(pa(cyl(0.5, 0.5, 0.1, F.guld, 30), 0, 0, 0, [P / 2, 0, 0])), kantad(pa(cyl(0.38, 0.38, 0.14, F.guldljus, 28), 0, 0, 0, [P / 2, 0, 0]), 0.6), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(0.085, i % 2 ? 0.2 : 0.3, 4), F.guld), sin(a) * 0.62, cos(a) * 0.62, 0, [0, 0, -a], [1, 1, 0.5]), 0.6); })];
  staty.add(sak(ihop([kantad(pa(cyl(1.0, 1.08, 0.16, F.guldmork, 32), 0, 0.08, 0)), kantad(pa(cyl(0.9, 0.95, 0.2, F.guld, 32), 0, 0.25, 0)), pa(kropp, 0, S.sockel, -0.02, [0, 0, 0], [S.s, S.s, S.s]), ...skiva.map((g) => pa(g, 0, S.skiva, S.skivz)), kantad(ror([[0, S.sockel + 2.3 * S.s, 0.26], [0, S.skiva - 0.45, S.skivz]], 0.05, F.guld, 3, 7), 0.6)]), 0.045, guldfarg));
  const brillor = solglasogon(), skivsken = glans('#ffd77a', 2.3, 0.9);
  brillor.scale.setScalar(BRILLOR.s);
  skivsken.position.set(0, S.skiva, S.skivz + 0.1);
  staty.add(skivsken);
  kabin.g.position.set(MX, Y, MZ);
  kabin.g.visible = false;
  rot.add(staty, brillor, kabin.g);

  // ---------- Ljuset ----------
  const lagor = new Lagor(TAK.fat.map(([x, z]): [number, number, number] => [x, Y + 1.78, z]), 1.25), korn = new Korn(74), solstrale = new Ljusband('#ffca78'), visare = new Ljusband('#ffe2a0'), skimmer = TAK.fat.map(([x, z]) => { const g = glans('#ffb347', 2.7, 0.42); g.position.set(x, Y + 1.8, z); return g; });
  const tidens = tidsljus(MX, Y, MZ, HAL), dorrglans = glans('#ffc265', 3.4, 0.6);
  dorrglans.position.set(MX, Y + 1.7, MZ + HAL + 0.15);
  rot.add(tidens.g, dorrglans);
  lagor.satt(0, 1); lagor.satt(1, 1);
  rot.add(lagor.g, korn.g, solstrale.g, visare.g, ...skimmer);
  const solen = new V(sin(KVALLSAZ) * 60, 5.4, -cos(KVALLSAZ) * 60), disk = new V(), fot = new V();
  // ---------- Ringarna där man ylar ----------
  const ylringar = (['skall', 'klibb'] as const).map((f, i) => { const q = new Ring(3.2 + i * 0.5, f, 'klick'); q.g.position.set(MX, Y + 0.05 + i * 0.01, MZ); rot.add(q.g); return { q, hund: i ? stor : liten, farg: VEMFARG[f], sett: -1, lyser: 0 }; });
  const FRAN = new V(), TILL = new V(), nos = new V();
  let hittad = 0, pa_nosen = false, kabintid = 0;

  return {
    handelse(_v, h) {
      const q = h as { typ: string; nr?: number };
      if (q.typ === 'oken:bladen') {
        if (q.nr) stangda = 0;
        else for (let i = 0; i < 26; i++) { const a = slump(i, 2) * P * 2; vy.kasta(SX + sin(a) * SR * 0.9, Y - 0.2, SZ + cos(a) * SR * 0.9, -sin(a) * 1.6, 1.5 + slump(i, 4) * 2.4, -cos(a) * 1.6, i % 3 ? '#f0c98d' : '#ffe3b0', 0.7 + slump(i, 5) * 0.8); }
      }
      if (q.typ === 'oken:skalv') for (let i = 0; i < 14; i++) { const a = (i / 14) * P * 2; vy.puff(MX + sin(a) * HAL, Y + 0.1, MZ + cos(a) * HAL, i % 2 ? '#f2d6a2' : '#e0b277', 4, 3); }
      if (q.typ === 'oken:kabinuppe') for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2; vy.puff(MX + sin(a) * 2.6, Y + 0.15, MZ + cos(a) * 2.6, '#fff4dc', 4, 2.4); }
      if (q.typ === 'oken:kabindorr') for (const [dx, dy, n] of [[-1, 0.2, 5], [0.2, 0.1, 2], [0.9, 0.35, 4]]) vy.puff(MX + dx, Y + dy, MZ + 2.7, '#fff4e2', n, 2.6);
    },
    rita(bild, t, dt) {
      const flyger = M.lage === 'flyger', uppe = M.framme || H.every((h) => h.y > Y - 2 && !h.ombord);
      rot.visible = uppe || (flyger && M.s > bladen[0] - 6);
      // Från gången under toppen syns bara bladen. Resten kommer först när mattan har svängt uppåt, annars sticker trappstegen ner genom taket.
      golvet.visible = stilla.visible = guldet.visible = uppe || (flyger && M.s > M.vag.upp + 2);
      if (!rot.visible) { stangda = 9; return; }
      const s = flyger ? M.forr.s + (M.s - M.forr.s) * vy.andel : 0;
      // ---------- Bladen ----------
      stangda += dt;
      oppet = flyger ? (s < bladen[1] ? mjuk(s, bladen[0], bladen[0] + 8) : 1 - klam(stangda / 0.55) ** 2) : 0;
      const slag = stangda > 0.55 && stangda < 2 ? 0.07 * Math.abs(darr(stangda - 0.55, 13, 5)) : 0, vinkel = BLAD.upp * oppet + slag;
      if (stangda - dt < 0.55 && stangda >= 0.55) for (let i = 0; i < 12; i++) { const a = (i / 12) * P * 2; vy.puff(SX + sin(a) * SR, Y + 0.1, SZ + cos(a) * SR, '#f2d6a2', 4, 3.4); }
      if (vinkel !== forraoppet) {
        for (let i = 0; i < BLAD.n; i++) { const a = ((i + 0.5) / BLAD.n) * P * 2; stenblad.stall(i, pos.set(SX + sin(a) * BLAD.r, Y, SZ + cos(a) * BLAD.r), qa.setFromAxisAngle(UPP, a).multiply(qb.setFromAxisAngle(AX, vinkel)), [1, 1, 1]); }
        stenblad.klart();
        forraoppet = vinkel;
      }
      // ---------- Timmarna ----------
      const T0 = tid.tid, undan = mjuk(T0, T.skalv + 0.05, T.skalv + 0.75), skakar = T0 > T.skalv && T0 < T.uppe ? 1 - 0.6 * mjuk(T0, T.stiger, T.uppe) : 0;
      kabintid = vy.v.klar ? kabintid + dt : 0;
      for (let k = 0; k < 12; k++) {
        const a = (k / 6) * P, ut = undan * 1.9, ner = 0.32 * mjuk(undan, 0, 0.3), hopp = tid.timmar > k ? 0.05 * max(0, darr(T0 - T.timmar - k * T.timme, 16, 6)) : 0;
        glod[k] = mot(glod[k], tid.timmar > k ? 1 : 0, 12, dt);
        m4.compose(pos.set(MX + sin(a) * ut, Y - 0.2 - ner + hopp + 0.012 * skakar * sin(t * 40 + k * 2), MZ + cos(a) * ut), qa.setFromAxisAngle(UPP, a), ETT);
        stenar.setMatrixAt(k, m4);
        m4.setPosition(MX + sin(a) * (1.93 + ut), Y + 0.09 - ner + hopp, MZ + cos(a) * (1.93 + ut));
        ljusen.setMatrixAt(k, m4);
        ljusen.setColorAt(k, farg.copy(SLACKT).lerp(TANT, glod[k]));
        const w = glod[k] * (1 - undan);
        korn.satt(k, MX + sin(a) * 1.93, Y + 0.32, MZ + cos(a) * 1.93, 0.75 * (0.6 + 0.4 * w) + 0.05 * sin(t * 5 + k), '#ffcf73', w * 0.5);
      }
      stenar.instanceMatrix.needsUpdate = ljusen.instanceMatrix.needsUpdate = true;
      ljusen.instanceColor!.needsUpdate = true;
      stenar.visible = linjer.visible = ljusen.visible = undan < 1;
      morkt.visible = hal.visible = undan > 0 && T0 < 60;
      // ---------- Kabinen kommer upp med statyn på taket ----------
      const upp = tid.upp, ky = Y + (upp - 1) * KABIN.topp + 0.02 * skakar * sin(t * 37);
      kabin.g.visible = undan > 0;
      kabin.g.position.y = ky;
      kabin.g.rotation.z = 0.007 * skakar * sin(t * 29);
      kabin.dorr = mjuk(T0, T.dorr, T.dorr + 0.8);
      kabin.fart = 1.2 * mjuk(T0, T.uppe - 0.4, T.uppe + 0.8);
      kabin.varm.value = mjuk(T0, T.stiger + 0.5, T.uppe);
      kabinljus.value = kabin.varm.value * (0.94 + 0.04 * sin(t * 2.3));
      if (kabin.g.visible) kabin.rita(dt);
      // Strålarna ur hålet lägger sig när den är uppe. Sedan är det dörren som lyser.
      tidens.rita(mjuk(T0, T.skalv + 0.2, T.stiger + 0.5) * (1 - mjuk(T0, T.uppe - 0.2, T.uppe + 1.8)), kabin.dorr * (0.95 + 0.05 * sin(t * 2.3)));
      dorrglans.visible = kabin.dorr > 0.01;
      dorrglans.scale.setScalar(max(0.01, kabin.dorr) * (0.97 + 0.03 * sin(t * 2.3)));
      staty.position.set(MX, undan > 0 ? ky + KABIN.topp : Y + 0.03, MZ);
      // Skivan blixtrar till när strålen träffar, och lyser sedan lugnt.
      const straler = mjuk(T0, T.strale - 0.35, T.strale) * (1 - mjuk(T0, T.skalv + 0.2, T.skalv + 1));
      disk.set(MX, staty.position.y + S.skiva, MZ + S.skivz);
      skivsken.visible = straler > 0.01;
      skivsken.scale.setScalar(max(0.01, straler) * (0.8 + 0.5 * max(0, 1 - Math.abs(T0 - T.strale - 0.1) / 0.3)));
      solstrale.satt(fot.copy(disk).add(solen), disk, 1.5, 0.34, straler * 0.62);
      // Ljuset går vidare ner till ringen och runt den, som visaren på en klocka.
      const n = (T0 - T.timmar) / T.timme, a = (klam(n, -0.6, 12) / 6) * P;
      visare.satt(disk, fot.set(MX + sin(a) * 1.93, Y + 0.1, MZ + cos(a) * 1.93), 0.1, 0.34, straler * mjuk(n, -2.4, -0.6) * (1 - mjuk(n, 12.6, 14)) * 0.85);
      // ---------- Glasögonen ----------
      const stora = bild.hundar[stor], liggande = !vy.v.klar;
      hittad = vy.v.sakHittad ? hittad + dt : 0;
      if (liggande) {
        pa_nosen = false;
        const g = max(0, sin(klam(hittad / 0.5) * P)) * 0.4 + (vy.v.sakHittad ? 0 : max(0, sin(t * 2.4)) * 0.05);
        if (brillor.parent !== rot) rot.add(brillor);
        brillor.position.set(MX + BRILLOR.p.x, staty.position.y + BRILLOR.p.y + g, MZ + BRILLOR.p.z);
        brillor.rotation.set(-0.1 - g * 0.4, 0.05 * sin(t * 1.3), 0.03 * sin(t * 1.9));
        brillor.scale.setScalar(BRILLOR.s);
        FRAN.copy(brillor.position);
      } else {
        // När allt skakar glider de av nosen, flyger i en båge och landar på den storas nos.
        const f = klam((T0 - T.skalv - 0.25) / 0.85), h = stora.f.huvud;
        if (f >= 1 && !pa_nosen) { pa_nosen = true; h.add(brillor); vy.puff(nos.x, nos.y, nos.z, '#fff4dc', 4, 2); }
        const z = stora.f.gap.position.z, y = stora.f.ogon.position.y;
        if (pa_nosen) { const v = darr(T0 - T.skalv - 1.1, 11, 4) * 0.25; brillor.position.set(0, y + 0.0, stora.f.ogon.position.z + 1.17); brillor.rotation.set(0.1 + v, 0, v * 0.5); brillor.scale.setScalar(1.75); }
        else {
          stora.f.g.updateMatrixWorld(true);
          h.localToWorld(nos.set(0, y + 0.05, z + 0.35));
          TILL.copy(nos);
          const g = f * f * (3 - 2 * f);
          brillor.position.lerpVectors(FRAN, TILL, g);
          brillor.position.y += 1.5 * sin(f * P);
          brillor.rotation.set(-0.1 + f * P * 2, f * P * 2, 0);
          brillor.scale.setScalar(BRILLOR.s + (1.75 - BRILLOR.s) * f);
        }
      }
      // ---------- Ringarna, elden och dammet ----------
      const visa = hittad > 0.6 && !vy.v.klar;
      for (const r of ylringar) {
        const antal = H[r.hund].antalFormaga;
        if (antal !== r.sett && r.sett >= 0 && visa) (r.lyser = 1), vy.puff(MX, Y + 1, MZ + 1.2, r.farg, 8, 3);
        r.sett = antal;
        r.lyser = max(0, r.lyser - dt / INST.samtidigt);
        r.q.rita(t, dt, { visa, nara: true, haller: r.lyser > 0 });
      }
      TAK.fat.forEach(([x, z], i) => { const f = 0.93 + 0.08 * sin(t * 8 + i * 3); lys(3 + i, x, Y + 2.1, z, 0.95 * f); skimmer[i].scale.setScalar(0.95 * f); });
      // Ringen med timmar lyser upp golvet runt sig, och sedan dörren.
      const timljus = (tid.timmar / 12) * (1 - undan), dorrljus = kabin.dorr;
      if (uppe) lys(0, MX, Y + 0.9, MZ + 1.6 * undan + 1.6 * dorrljus, max(timljus * 0.55, dorrljus * 0.8));
      // Guldkorn som virvlar upp ur hålet, och lugnt damm i kvällsljuset.
      for (let i = 12; i < 74; i++) {
        const u = slump(i, 1), w = slump(i, 2), virvel = i < 44 && undan > 0, l = (t * (virvel ? 0.42 : 0.05) + u) % 1, va = u * 40 + l * (virvel ? 5 : 0.8), r = virvel ? 2.6 + w * 0.5 + l * 0.6 : 2 + w * 11;
        const styrka = virvel ? (1 - l) * mjuk(l, 0, 0.1) * mjuk(T0, T.skalv + 0.2, T.stiger + 0.4) * (1 - 0.75 * mjuk(T0, T.uppe, T.uppe + 1.6)) : 0.35 * mjuk(l, 0, 0.2) * (1 - mjuk(l, 0.7, 1));
        korn.satt(i, MX + sin(va) * r, Y + 0.2 + l * (virvel ? 4.6 : 4), (virvel ? MZ : -463) + cos(va) * r, virvel ? 0.09 : 0.05, '#ffdf94', styrka);
      }
      korn.klart();
    },
  };
}
