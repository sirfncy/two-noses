import * as THREE from 'three';
import { DRIVA, OKEN, RAMUR } from '../../varldar/oknen';
import { boll, brada, farga, ihop, kantad, pa, piller, prick, ring as bojd, ror, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { snitt, VAGG } from '../kontor/snitt';
import { Stel } from '../kontor/stel';
import { Visare } from '../pilar';
import { Ring, VEMFARG } from '../ringar';
import { darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN } from './farg';
import { kruka, mjukdjur, P, skev, sten, tecken, tona, type G } from './form';
import { Kraftglans } from './krafter';
import { flytta, skarm } from './stilla';

/** Skalbaggens boll, stor som ett hus, skarabén som ger den lilla sin kraft, och muren tvärs över öknen som bollen ska igenom. */
const { sin, cos } = Math, D = OKEN.boll;

/** Skalbaggen: blank som en ädelsten, med rygg i lapis och turkos och ett horn av guld. Den tittar åt +z. */
export function baggen(s: Samling) {
  const g = new THREE.Group(), kropp = new THREE.Group();
  g.add(kropp);
  kropp.add(s.sak([
    mjukdjur([[[0, 0.3, -0.12], [0, 0.32, 0.1], 0.27, 0.25, 0.1], [[0, 0.3, 0.32], [0, 0.29, 0.36], 0.19, 0.17, 0.06]], 0.06, (x, y, z) => (z > 0.24 ? F.turkos : y < 0.16 ? '#1b2f63' : Math.abs(x) < 0.022 ? '#1b2f63' : z > 0.12 ? F.turkosljus : F.lapisljus)),
    kantad(ror([[0, 0.38, 0.46], [0, 0.48, 0.6], [0, 0.66, 0.62]], 0.045, F.guld, 8, 7), 0.8),
    ...[-1, 1].flatMap((x) => [kantad(pa(boll(0.105, '#fffdf4', 10), x * 0.13, 0.42, 0.42, [0, x * 0.35, 0], [0.9, 1.1, 0.85]), 0.6), kantad(pa(boll(0.056, '#20131b', 8), x * 0.145, 0.42, 0.5), 0), kantad(pa(boll(0.018, '#fffdf4', 5), x * 0.13, 0.45, 0.545), 0)]),
    ...[-1, 1].flatMap((x) => [0, 1, 2].map((i) => kantad(pa(prick(new THREE.Vector3(x * 0.15, 0.5 - i * 0.035, 0.02 - i * 0.12), new THREE.Vector3(x * 0.5, 1, -i * 0.3).normalize(), 0.035, F.guldljus), 0, 0, 0), 0.3))),
  ]));
  const ben = [-1, 1].flatMap((x) => [0.26, 0.02, -0.24].map((z, i) => { const b = s.sak([kantad(ror([[0, 0, 0], [x * 0.2, 0.06, 0], [x * 0.33, -0.16, 0.02]], 0.035, '#1b2f63', 8, 6), 0.7), kantad(pa(boll(0.05, '#1b2f63', 7), x * 0.34, -0.18, 0.03), 0.7)]); b.position.set(x * 0.17, 0.2, z); kropp.add(b); return { b, x, i }; }));
  const vingar = [-1, 1].map((x) => { const v = s.sak(kantad(pa(farga(new THREE.SphereGeometry(0.3, 12, 8), '#fff3d8'), x * 0.26, 0, -0.1, [0, x * 0.5, x * 0.2], [1.2, 0.1, 0.62]), 0.5)); v.position.set(x * 0.08, 0.52, -0.02); kropp.add(v); return { v, x }; });
  return { g, kropp, ben, vingar };
}
/** Bollen: hoprullad sand och halm, med saker som har fastnat och två band som säger att det krävs två. */
function bollform(r: number): G {
  const ut: G[] = [kantad(farga(skev(new THREE.IcosahedronGeometry(r, 9), 0.13, 4), (x, y, z) => { const n = sin(x * 2.3 + z) * sin(y * 2.9 - x) * 0.5 + sin(z * 3.7 + y * 1.3) * 0.5; return n > 0.42 ? '#d99a5c' : n < -0.45 ? '#a96a3a' : n > 0.1 ? '#c78550' : '#bb7845'; }))];
  for (const [x, vem] of [[-0.78, 'skall'], [0.78, 'klibb']] as const) {
    const R = Math.sqrt(r * r - x * x) + 0.03;
    ut.push(kantad(pa(bojd(R, 0.17, VEMFARG[vem], P * 2, [7, 60]), x, 0, 0, [0, P / 2, 0], [1, 1, 1]), 0.6));
    for (let i = 0; i < 20; i++) { const a = (i / 20) * P * 2; ut.push(kantad(pa(boll(0.085, '#fffaf0', 7), x, sin(a) * (R + 0.15), cos(a) * (R + 0.15)), 0.3)); }
  }
  // Halm, stenar, en skärva och en fjäder.
  const pa_ = (g: G, a: number, b: number, ut_ = 0) => { const n = new THREE.Vector3(cos(b) * sin(a), sin(b), cos(b) * cos(a)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), e = new THREE.Euler().setFromQuaternion(q); ut.push(flytta(kantad(g, 0.6), n.x * (r + ut_), n.y * (r + ut_), n.z * (r + ut_), [e.x, e.y, e.z])); };
  for (let i = 0; i < 34; i++) { const a = i * 2.4, b = Math.asin(1 - (2 * (i + 0.5)) / 34); if (Math.abs(cos(b) * sin(a) * r) > 1.05 || Math.abs(cos(b) * sin(a) * r) < 0.45) pa_(pa(piller(0.028, 0.5, i % 2 ? '#f3cf6b' : '#e0b04c'), 0, 0.03, 0, [P / 2 - 0.12, 0, slump(i, 3) * 3]), a, b); }
  for (const [i, [a, b]] of ([[1.7, 0.4], [-1.6, -0.3], [2.6, -0.6], [-2.2, 0.7], [0.1, 1.2], [3.1, 0.1], [0.05, -1.1]] as const).entries()) pa_(pa(boll(0.15 + slump(i, 1) * 0.1, i % 2 ? STEN.mellan : '#cdb6a0', 8), 0, 0.02, 0, [0, i, 0], [1.2, 0.7, 1]), a, b);
  pa_(kruka(0.26, 0.6, F.korall, F.vit, 'vag', false).translate(0, -0.2, 0), -1.35, 0.25);
  return ihop(ut);
}

/** Blomman där skarabén vilar: en kort stubbe av sten med en stor gul blomma. Skarabén sitter mitt i den. */
const vilan = (): G => ihop([
  kantad(svarv([[0.01, 0], [0.5, 0], [0.46, 0.14], [0.34, 0.3], [0.3, 0.72], [0.4, 0.86], [0.01, 0.9]], tona(STEN.mellan, STEN.ljus, 0, 0.8), 22)),
  ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * P * 2; return kantad(pa(farga(new THREE.SphereGeometry(0.34, 12, 8), tona('#f2a91e', '#ffe58a', -0.2, 0.3)), sin(a) * 0.5, 0.98, cos(a) * 0.5, [cos(a) * 0.5, 0, -sin(a) * 0.5], [0.72, 0.3, 0.72]), 0.6); }),
  kantad(pa(boll(0.3, F.lapisljus, 14), 0, 0.96, 0, [0, 0, 0], [1, 0.45, 1])),
]);
/** En spricka: en taggig linje med ett par grenar. Den växer från mitten. */
const spricka = (fro: number, l: number): G => ihop(Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * P * 2 + slump(fro, k); return kantad(ror(Array.from({ length: 5 }, (_q, i): [number, number, number] => { const r = (i / 4) * l * (0.6 + slump(fro + k, 3) * 0.6); return [cos(a) * r + (i % 2 ? 0.09 : -0.09) * sin(a), sin(a) * r * 0.62 + (i % 2 ? 0.09 : -0.09) * cos(a), 0]; }), 0.045 - k * 0.003, '#5d3350', 8, 4), 0.2); }));

export function bollen(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.boll, H = vy.v.hundar, LUFT = snitt('', 'okenmur');
  // Muren: stora block i varv, tvärs över hela öknen. På dynen börjar den vid krönet, och till vänster är den lägre.
  const mur: G[] = [], faller: { g: G; x: number; y: number; vrid: number }[] = [], [h0, h1] = RAMUR.hal, ton = (n: number) => (n % 3 ? undefined : (['#ffe9c4', '#eec795'] as const));
  for (let rad = 0; rad < 4; rad++) for (let i = 0; i < 20; i++) {
    const x = -14.6 + i * 1.5 + (rad % 2) * 0.72, y = -0.05 + rad * 1.47;
    if ((x > h0 - 0.72 && x < h1 + 0.72 && rad > 1) || (x > 6.8 && rad < 2) || (rad === 3 && x < RAMUR.steg + 0.6)) continue;
    const s = sten(1.47, 1.49, 0.86 - rad * 0.03, i * 4 + rad, ton(i + rad), 0.14, 1), vrid = slump(i, rad) * 0.06 - 0.03;
    if (rad && x > RAMUR.rasar && x < h0) faller.push({ g: flytta(kantad(s), 0, -0.745, 0), x, y: y + 0.745, vrid });
    else mur.push(flytta(s, x, y, RAMUR.z, [0, vrid, 0]));
  }
  // Raka kanter runt den spruckna biten, så att det syns var den är.
  for (const x of [h0 - 0.32, h1 + 0.32]) mur.push(flytta(sten(0.7, 2.75, 1.02, x), x, 3.05, RAMUR.z), flytta(kantad(brada(0.74, 0.2, 1.08, F.lapis)), x, 5.1, RAMUR.z), flytta(kantad(brada(0.74, 0.12, 1.08, F.guld)), x, 4.9, RAMUR.z));
  for (const [i, x] of [-11.8, -8.6, -5.6, -2.6, 0.4, 5.5].entries()) {
    const bild = kantad(pa(tecken[(['sol', 'tass', 'vag', 'ben', 'oga', 'fisk'] as const)[i]]([F.lapis, F.turkos, F.korall][i % 3]), 0, 0, 0, [0, 0, 0], [2.2, 2.2, 1.4]), 0.4), b = faller.find((q) => Math.abs(q.x - x) < 0.76 && Math.abs(q.y - 3.6) < 0.5);
    // Tecknet sitter på sin sten och faller med den.
    if (b) b.g = ihop([b.g, flytta(bild, x - b.x, 3.55 - b.y, 0.42)]);
    else mur.push(flytta(bild, x, 3.55, RAMUR.z + 0.42));
  }
  skarm(vy, RAMUR.z, 3, mur, 0.05, LUFT);
  // Tröskeln: murens grund längs krönets kant. När muren har rasat syns det att dynen slutar där och att man hoppar ner.
  const troskel: G[] = [];
  for (let i = 0; i < 10; i++) {
    const x = 3.3 + i * 0.98, h = (u: number) => DRIVA.topp * (u > DRIVA.x0 ? 1 : (1 - cos(((u - DRIVA.kant) / (DRIVA.x0 - DRIVA.kant)) * P)) / 2), l = h(x + 0.45) - h(x - 0.45);
    troskel.push(flytta(sten(Math.hypot(0.94, l), 0.6, 0.5, i + 40, i % 3 ? undefined : ['#ffe9c4', '#eec795'], 0.14, 1).translate(0, -0.6, 0).rotateZ(Math.atan2(l, 0.94)), x, h(x) + 0.03 + 0.03 * slump(i, 4), DRIVA.kron - 0.86, [0, (slump(i, 9) - 0.5) * 0.12, 0]));
  }
  skarm(vy, RAMUR.z, 3, troskel, 0.05, VAGG, false);
  // Blocken i den spruckna biten är blekare, och de flyger åt alla håll när bollen kommer.
  const lost = Array.from({ length: 8 }, (_, i) => ({ x: h0 + 0.53 + (i % 4) * 1.05, y: 3.3 + Math.floor(i / 4) * 1.22, vx: ((i % 4) - 1.5) * 2.6 + slump(i, 1), vy: 3.5 + slump(i, 2) * 4 + Math.floor(i / 4) * 1.6, vz: -4.5 - slump(i, 3) * 4 })), block = new Stel(vy, lost.map((_d, i) => kantad(pa(sten(1.05, 1.24, 0.74, i + 31, ['#ffe6c6', '#e9b98c'], 0.2), 0, -0.62, 0))), RAMUR.z, 3, 0.05, LUFT);
  // Resten av muren åt vänster rasar i en våg efter bollen, framåt och ner i sanden, så att hundarna syns på andra sidan.
  const raset = new Stel(vy, faller.map((q) => q.g), RAMUR.z, 3, 0.05, LUFT), nar = faller.map((q) => 0.2 + (h0 - q.x) * 0.07);
  fast.sten.lagg(vilan(), D.blomma[0], 0, D.blomma[2]);

  const rull = new THREE.Group(), form = new Samling(0.05), bag = baggen(form);
  rull.add(form.sak(bollform(D.r)));
  vy.rot.add(rull, bag.g);
  const sprickor = [0, 1, 2, 3].map((n) => form.lagg(vy, spricka(n * 7 + 2, n ? 1.35 : 0.8), D.x + [0, -0.75, 0.8, 0.1][n], 4.5 + [0, 0.35, -0.3, 0.1][n], RAMUR.z + 0.42));
  form.bygg(vy, D.z - 9, 28);
  const glans = new Kraftglans(vy, '#6fb8ff', '#ffe28a', 0.92);
  const tass = [new Tassplats(vy, 'skall', 0, 0, 0), new Tassplats(vy, 'klibb', 0, 0, 0)], kalla = new THREE.Group(), ring = new Ring(0.95, 'skall', 'klick');
  kalla.add(ring.g);
  vy.rot.add(kalla);
  const pilar = [new Visare('skall'), new Visare('klibb')], M = new THREE.Vector3(), skarv = new THREE.Vector3();
  let forut = '', vriden = 0;
  vy.rot.add(...pilar.map((p) => p.g));
  const landat: boolean[] = [];
  let takt = 0, tryck = 0, slog = 9;

  return {
    rita(bild, t, dt) {
      if (!nara(vy, D.z + 6, D.blubb, 26, 14)) { pilar.forEach((p) => (p.g.visible = false)); kalla.visible = false; return; }
      kalla.visible = true;
      slog += dt;
      const y = q.y + D.r, ligger = q.lage === 'ligger', L = H[liten], langt = Math.min(...H.map((h) => Math.hypot(h.x - D.x, h.z - q.z))), stark = q.stark > 0, vid = q.z < D.vid + 0.05, spanner = ligger && (q.trycker[0] || q.trycker[1]) && (!stark || vid);
      tryck = mot(tryck, +spanner, 6, dt);
      rull.position.set(D.x + sin(t * 23) * 0.025 * tryck, y, q.z);
      rull.rotation.x = -q.rullat / D.r - tryck * 0.03 * (0.5 + 0.5 * sin(t * 9));
      rull.visible = q.lage !== 'borta';
      // Muren: sprickorna växer ett steg i taget, och sedan flyger blocken.
      const hel = Math.floor(q.sprickor);
      sprickor.forEach((m, n) => { m.visible = ligger; const mal = n === 0 ? 1 : klam(q.sprickor - n + 1 - 0.55, 0, 0.45) / 0.45; m.scale.setScalar(Math.max(0.001, n <= hel ? 1 : mal)); });
      const T = q.lage === 'rasar' ? q.tid : ligger ? -1 : 9;
      lost.forEach((b, i) => {
        const f = Math.max(0, T - 0.12), skak = ligger ? darr(slog, 30, 7) * 0.05 * (i % 2 ? 1 : -1) + tryck * (vid ? sin(t * 31 + i) * 0.012 : 0) : 0, k = T > 8 ? 0 : 1 - mjuk(f, 0.9, 1.4);
        block.stall(i, [b.x + b.vx * f + skak, Math.max(0.3, b.y + b.vy * f - 8.5 * f * f + 0.62), RAMUR.z + b.vz * f], [f * b.vy, f * 2, f * b.vx], [k, k, k]);
      });
      block.klart();
      faller.forEach((b, i) => {
        const f = Math.max(0, T - nar[i]), w = 0.6 + slump(i, 5), mark = 0.3, y = b.y + (0.8 + 1.6 * slump(i, 2)) * f - 9 * f * f, nere = y < mark, k = T > 8 ? 0 : 1 - mjuk(f, 0.85, 1.45);
        raset.stall(i, [b.x - 0.5 * w * f, Math.max(mark * k, y), RAMUR.z + (1.1 + 1.5 * w) * Math.min(f, 0.7)], [Math.min(f, 0.75) * (1.4 + w), b.vrid, (slump(i, 7) - 0.5) * 1.6 * Math.min(f, 0.75)], [k, k, k]);
        if (nere && T < 8 && !landat[i] && f < 1.2) vy.puff(b.x - 0.4, 0.3, RAMUR.z + 1.2, '#f6cf98', 3, 2.6);
        landat[i] = nere;
      });
      raset.klart();
      // Var de ska stå: bakom bollen, och skarabén har en ring när den hör.
      const z = q.z + D.r * 0.9 + 0.62, luta = z < D.fot ? Math.atan(D.topp / (D.fot - D.kron)) : 0, sitter = q.bagge === 'boll' || q.bagge === 'blomma', hor = q.hor(L);
      tass.forEach((k, n) => { k.g.position.set(D.x + (n ? 0.78 : -0.78), q.mark(z) + 0.05, z); k.g.rotation.x = luta; k.rita(t, dt, ligger && langt < 10 && !q.trycker[n ? stor : liten] && (n === 1 || stark || q.bagge === 'boll')); });
      const [bx, by, bz] = q.sits();
      if (q.bagge === 'boll') kalla.position.set(D.x - 0.78, 0.05, D.z + D.r + 0.4);
      else kalla.position.set(D.blomma[0], 0.05, D.blomma[2]);
      ring.rita(t, dt, { visa: ligger && sitter && langt < 14, nara: hor });
      pilar.forEach((p, n) => { p.g.visible = true; p.g.position.set(D.x + (n ? 0.62 : -0.62), y + D.r + 1.5, q.z + 0.4); p.rita(t, dt, ligger && stark && (n === 0 ? !q.trycker[liten] : vid && !q.trycker[stor]), 0); });
      // Skarabén: den går baklänges ovanpå bollen, eller flyger, eller surrar på hennes rygg och lyfter med.
      const flyger = q.bagge === 'till' || q.bagge === 'hem' || q.bagge === 'rygg', rullar = ligger && stark && q.trycker[liten], glad = sitter && langt < 9, hopp = Math.abs(sin(t * 5)) * (glad ? 0.2 : 0);
      takt += dt * (rullar ? 15 : 0);
      let vrid = q.bagge === 'hem' ? -1 : glad ? 0.25 * sin(t * 2) : sin(t * 0.7) * 0.6;
      if (q.bagge === 'rygg') { const f = bild.hundar[liten].f; f.g.updateMatrixWorld(true); M.set(0, 0.62, -0.12).applyMatrix4(f.kropp.matrixWorld); vrid = f.g.rotation.y; }
      else M.set(bx, by - 0.04 + hopp, bz);
      // När den lyfter eller landar flyger den dit därifrån den var, och vänder sig på vägen.
      if (q.bagge !== forut) { if (forut) skarv.copy(bag.g.position).sub(M), (vriden = bag.g.rotation.y - vrid), (vriden = Math.atan2(sin(vriden), cos(vriden))); forut = q.bagge; }
      skarv.multiplyScalar(Math.exp(-9 * dt)), (vriden *= Math.exp(-9 * dt));
      bag.g.position.copy(M).add(skarv), (bag.g.rotation.y = vrid + vriden);
      bag.kropp.rotation.set(-0.12 - tryck * 0.2 + sin(takt) * 0.05, 0, sin(t * 7) * 0.08 * (hopp > 0 ? 1 : 0));
      for (const { b, x, i } of bag.ben) b.rotation.set(sin(takt + i * 2.1 + (x > 0 ? P : 0)) * 0.6, 0, glad && i === 0 ? x * (0.9 + 0.5 * sin(t * 8 + x)) : 0);
      for (const { v, x } of bag.vingar) v.rotation.set(0, 0, x * (flyger ? 0.25 + sin(t * 47) * 0.7 : -0.35)), v.scale.setScalar(flyger ? 1 : 0.25);
      glans.rita(bild.hundar[liten], L, q.styrka(), q.stark / q.hel, t, dt);
    },
    handelse(_v, h) {
      if (h.typ === 'oken:bollrullar') for (const k of [-1, 1]) vy.puff(h.x + k * 0.8, q.y + 0.1, h.z + (h.nr ? -1.2 : 1.2), '#f6cf98', 4, 2.2);
      if (h.typ === 'oken:bollstretar') vy.puff(h.x, h.y + 0.4, h.z + 0.4, '#cfeaff', 3, 2.4);
      if (h.typ === 'oken:stark') vy.puff(h.x, h.y, h.z, '#ffe28a', 14, 5);
      if (h.typ === 'oken:starkslut') vy.puff(h.x, h.y, h.z, '#cfe2ff', 6, 2);
      if (h.typ === 'oken:murspricka') (slog = 0), vy.puff(h.x, h.y, h.z, '#ffe9c8', 10, 4);
      if (h.typ === 'oken:murkrasch') for (const k of [-1.4, 0, 1.4]) vy.puff(h.x + k, h.y, h.z, '#ffe3bd', 14, 7);
      if (h.typ === 'oken:bollduns') for (const k of [-1, 0, 1]) vy.puff(h.x + k * 1.3, 0.3, h.z + 0.6, '#f6cf98', 14, 6);
      if (h.typ === 'oken:bollblubb') for (const k of [-1.6, 0, 1.6]) vy.puff(h.x + k, 0.2, h.z + 1, '#f7dca8', 12, 4);
    },
  };
}
