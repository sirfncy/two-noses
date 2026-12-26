import * as THREE from 'three';
import { INST } from '../installningar';
import { INAT, type Chokladkanan } from '../regler/chokladkanan';
import { BLA, chokladyta, graddform, GUL, KANT, klocka, langs, lista, mellan, munk, stopp, TVARS } from './chokladform';
import { boll, cyl, ihop, pa, ring, ror, sak } from './former';
import { fjader, gele, klam, kragror, mjuk, P, polkapinne, polkaror, randsvarv, Skara, TON, type G, type P3 } from './fabriksform';
import type { Pensel, Varldsvy } from './varldsvy';

/**
 * Chokladsjön där rännorna slutar: en skål som snurrar, med ett hål i den bortre kanten och en stor propp i det.
 * Den lillas tratt står till vänster och har ett rör till luren vid proppen. Den storas handtag hänger till höger, i ett rep som går bakom hålet och drar proppen utåt.
 */
const F = INST.fabrik.kanan, V3 = THREE.Vector3;
/** Så högt över chokladen är skålens kant, och så brett är gapet i den vid hålet, i radianer. */
const KANTEN = 0.34, GAP = 0.27;
/** Proppens storlek, och hålets båge runt den. */
const PROPP = 1.7, BAGE = 1.98;
/** Munkarna som hundarna flyter i: hålets mitt till mitten av ringen, och hur tjock den är. */
const MUNK = [[0.74, 0.31], [1, 0.4]] as const;
/** Repets väg räknat från sjöns mitt, på chokladens höjd: handtaget, trissan vid kanten och trissan bakom hålet. Där hänger proppen efteråt. */
const HANDTAG: P3 = [6.95, 0.95, 0], TRISSOR: [P3, P3] = [[8.45, 1.85, -2.7], [3.7, 3.1, -11.6]];
const REP = '#f6e2ae';
/** Den lillas rör: från tratten, utanför kanten och fram till luren vid proppens vänstra halva. */
const ROR: P3[] = [[-7.3, 0.95, 0], [-8.1, 0.85, -0.3], [-8.7, 0.8, -2.2], [-8, 1.1, -5.2], [-5.7, 1.7, -7.9], [-3.9, 2.6, -8.2], [-3.2, 3, -7.4], [-2.55, 2.55, -6.5]];

/** Chokladens yta sjunker in mot mitten av virveln. */
const djup = (ro: number) => 0.045 * (ro - F.rho) - 1.25 * Math.exp(-((ro / 1.7) ** 2));
export function sjoytor(K: Chokladkanan): G[] {
  const { x, y, z, r } = K.d.sjo, varv = 40, ringar = [0.02, 0.5, 1, 1.6, 2.3, 3.3, 4.5, 5.8, 7.1, r + 0.1];
  return [
    chokladyta(ringar.map((ro) => Array.from({ length: varv + 1 }, (_, k): P3 => { const a = (k / varv) * 2 * P; return [x + Math.sin(a) * ro, y + djup(ro), z + Math.cos(a) * ro]; })), () => [0, 0, 2]),
    chokladyta(Array.from({ length: 9 }, (_, i): P3[] => { const f = i / 8; return TVARS.map((w) => [x + w * (1.05 + f * 0.3), y + djup(r) + 0.1 + 0.15 * w * w * (1 - f) - 2.75 * f * f, z - r + 0.5 - 2.6 * f]); }), (i, k) => [i / 2.6, TVARS[k], 3]),
  ];
}
/** Allt runt sjön som står still. */
export function sjoform(pensel: Pensel, K: Chokladkanan) {
  const { x: X, y: Y, z: Z, r: R } = K.d.sjo, kr = R + 0.25, ky = Y + KANTEN, [hx, hy, hz] = K.halet, plats = ([x, y, z]: P3): P3 => [X + x, Y + y, Z + z], ut: G[] = [];
  // Skålen, med en randig kant i två färger: blå hos den lilla och gul hos den stora.
  ut.push(randsvarv([[5.4, -1.45 - Y], [6.7, -0.85 - Y], [7.7, 0.1 - Y], [8.02, 0.9 - Y], [8.06, 0.16]], { farger: [TON.rosa, TON.gradde], rander: 14, sidor: 56 }).translate(X, Y, Z));
  for (const r of [0, 1] as const) {
    const s = r ? 1 : -1, varv = Array.from({ length: 13 }, (_, i): P3 => { const a = ((P - GAP) * i) / 12; return [X + s * Math.sin(a) * kr, ky, Z + Math.cos(a) * kr]; }), bage = Array.from({ length: 11 }, (_, i): P3 => { const a = (P * i) / 10; return [hx + s * Math.sin(a) * BAGE, hy + Math.cos(a) * BAGE, hz - 0.15]; });
    ut.push(polkaror(varv, 0.27, { farger: KANT[r], rander: 2, varv: 0.16, sidor: 8, steg: 0.45 }), polkaror(bage, 0.27, { farger: KANT[r], rander: 2, varv: 0.16, sidor: 8, steg: 0.4 }));
  }
  ut.push(pa(boll(0.36, TON.gradde, 14), hx, hy + BAGE, hz - 0.15));
  const vag = ROR.map(plats), lur = new V3(...vag[7]);
  ut.push(kragror(vag, 0.17, '#57a8ee', BLA, { sidor: 9, var_: 2.1 }), klocka().applyMatrix4(new THREE.Matrix4().compose(lur, new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(hx - 0.7, hy + 0.1, hz).sub(lur).normalize()), new V3(1.1, 1.1, 1.1))));
  const blaa = { farger: [BLA, TON.gradde], sidor: 9, steg: 0.4, varv: 0.35 }, gula = { ...blaa, farger: [GUL, TON.gradde] };
  ut.push(polkapinne(0.95, 0.15, blaa).translate(X - 7.6, Y + 0.05, Z), polkapinne(Y + 2.55, 0.17, blaa).translate(X - 8, -1.5, Z - 5.4));
  // Den storas trissor på var sin stolpe, och repet mellan dem.
  const [t1, t2] = TRISSOR.map(plats), galge = X + 6.1;
  ut.push(polkapinne(t1[1] + 1.9, 0.2, gula).translate(t1[0] + 0.42, -1.5, t1[2] - 0.1), ror([[galge, -1.5, t2[2] - 0.3], [galge, t2[1] - 0.6, t2[2] - 0.3], [galge - 0.5, t2[1] + 0.45, t2[2] - 0.2], [t2[0] - 0.2, t2[1] + 0.55, t2[2]]], 0.2, GUL, 22, 9), pa(gele(0.9, 0.6, '#ffd257'), galge, -1.4, t2[2] - 0.3), cyl(0.05, 0.05, 1, REP, 6).applyMatrix4(mellan(new V3(...t1), new V3(...t2))));
  pensel.stort(Z, ...ut);
}

type Har = { p: P3; nara: boolean } | null;
/** Det som rör sig i sjön: proppen, repet, tratten och lamporna som räknar in. Ger var knapparna ska sitta. */
export function sjovy(vy: Varldsvy, K: Chokladkanan, { klockor, trissor, linor, knoppar, bulor, kasta }: { klockor: Skara; trissor: Skara; linor: Skara; knoppar: Skara; bulor: Skara; kasta: (x: number, y: number, z: number, vx: number, vu: number, vz: number, s: number) => void }) {
  const { x: X, y: Y, z: Z } = K.d.sjo, { gradde } = K.d, [hx, hy, hz] = K.halet, plats = ([x, y, z]: P3) => new V3(X + x, Y + y, Z + z), hem = plats(HANDTAG), [t1, t2] = TRISSOR.map(plats), liten = vy.v.med('skall'), stor = vy.v.med('klibb'), langd = t1.distanceTo(t2);
  const propp = sak(stopp(PROPP), 0.05), handtag = sak(ihop([ring(0.34, 0.1, GUL), pa(cyl(0.1, 0.1, 0.62, TON.gradde, 10), 0, -0.3, 0, [0, 0, P / 2]), pa(boll(0.15, GUL, 10), 0, 0.42, 0)]), 0.035), hog = sak(graddform(gradde.r, 1.9), 0.05), bar = sak(ihop([boll(0.3, TON.rod, 14), pa(boll(0.09, '#ff9aa5', 8), -0.1, 0.2, 0.18)]), 0.035), munkar = MUNK.map(([R, r], i) => sak(munk(R, r, i ? GUL : BLA, i ? '#ffd257' : '#6db4f3'), 0.045)), lampor = new Skara(vy, boll(0.27, '#ffffff', 14), 3, { kant: 0.04, skugga: false, farger: true });
  for (const [g, z] of [[propp, hz], [handtag, Z], [hog, gradde.z], [bar, gradde.z], [munkar[0], Z], [munkar[1], Z]] as const) { vy.rot.add(g); vy.bitar.push({ g, z, d: 6 }); }
  hog.position.set(gradde.x, 0, gradde.z);
  // Vinkeln åt var sitt håll: den lilla skäller till vänster och den stora drar till höger.
  const blaring = vy.ring(1.15, 'skall', 'klick', X - F.rho, Y + 0.13, Z), gulring = vy.ring(1.25, 'klibb', 'hall', X + F.rho, Y + 0.13, Z), drag = new V3(), ogla = new V3(), B = new V3(), mun = plats(ROR[0]), M = new THREE.Matrix4(), roret = new THREE.CatmullRomCurve3(ROR.map(plats), false, 'catmullrom', 0.35);
  // Svansen går över munkens kant på vägen till handtaget.
  vy.grepp.set('virvelrep', () => { const h = vy.v.hundar[stor], { x, y, z } = handtag.position, l = Math.hypot(x - h.x, z - h.z) || 1; return { p: [x - 0.1, y - 0.1, z], r: 0.14, ut: 0.5, over: [h.x + ((x - h.x) / l) * MUNK[1][0], h.y + 0.62, h.z + ((z - h.z) / l) * MUNK[1][0]] }; });
  /** Var munkarna är när ingen sitter i dem: först där hundarna landar, sedan följer de med strömmen. */
  const flyter = [{ teta: INAT, rho: F.rho, ner: 0 }, { teta: -INAT, rho: F.rho, ner: 0 }];
  // Efteråt hänger proppen i repet, ligger ner och gungar.
  const HANGER = t2.clone().add(new V3(0, -1.55, 0));
  let ute = K.fas === 'klar' ? 99 : 0, platt = K.fas === 'klar' ? 1 : 0, tryck = 0, fart = 0;
  return (t: number, dt: number): { skall: Har; klibb: Har } => {
    const { virvel: v, fas } = K, pagar = fas === 'virvlar', borta = fas === 'flyger' || fas === 'landat' || fas === 'klar', nu = pagar && (K.inom(0) || K.inom(1)), hall = v.drag < F.samtidigt && pagar;
    // Handtaget följer med den stora så länge hon håller i det, och fjädrar tillbaka.
    const h = vy.v.hundar[stor], mal = hall ? klam(h.z - Z, 0, 2.6) : 0;
    fart += ((mal - tryck) * (hall ? 900 : 130) - fart * (hall ? 50 : 9)) * dt;
    tryck = klam(tryck + fart * dt, -0.5, 2.8);
    drag.copy(hem).add(B.set(hall ? klam(h.x - X - F.rho, -0.5, 0.4) * 0.5 : 0, Math.sin(t * 2.1) * 0.04, tryck));
    handtag.position.copy(drag);
    handtag.rotation.set(0.25 + tryck * 0.1, 0.5, Math.sin(t * 1.7) * 0.08);
    // Proppen: fast, halvvägs ute efter första gången, och sedan iväg i en båge ut och bort till trissan.
    if (borta) ute += dt;
    const lossad = v.traff > 0 ? fjader(klam(v.ryck * 1.9 + (v.traff > 1 ? 1 : 0))) : 0, darr = nu ? Math.sin(t * 13) * 0.02 : 0, f = klam(ute / 1.15);
    if (f < 1) {
      const b = Math.sin(f * P), e = mjuk(f);
      propp.position.set(hx + (HANGER.x - hx) * e, hy + (HANGER.y - hy) * e + b * 3.4, hz - 0.15 - lossad * 0.5 + (HANGER.z - hz + 0.15) * e - b * 3);
      propp.rotation.set(lossad * 0.13 * (1 - f) + (P / 2) * e + P * 2 * e, darr, darr * 0.7 + lossad * 0.1 * (1 - f));
      // Lite av chokladen läcker ut runt om när den sitter löst.
      if (lossad > 0.2 && !borta && Math.random() < dt * 14) { const a = Math.random() * 2 * P; kasta(hx + Math.cos(a) * PROPP, hy + Math.sin(a) * PROPP * 0.8 + 0.2, hz + 0.2, Math.cos(a) * 1.6, 2 + Math.random() * 2, 1.2, 0.08); }
    } else {
      const g = 0.32 * Math.exp(-(ute - 1.15) * 0.5) + 0.02, a = Math.sin((ute - 1.15) * 2.6) * g;
      propp.position.set(t2.x + Math.sin(a) * 1.55, t2.y - Math.cos(a) * 1.55, t2.z);
      propp.rotation.set(P / 2, 0, a);
    }
    propp.scale.setScalar(1 + (nu && !borta ? 0.025 * Math.sin(t * 9) : 0));
    propp.updateMatrix();
    ogla.set(0, 0, -1.2).applyMatrix4(propp.matrix);
    linor.matris(mellan(t2, ogla));
    linor.matris(mellan(drag, t1));
    // Trissorna och knopparna på repet går runt när det dras.
    const dras = drag.distanceTo(t1), snurr = dras / 0.34;
    trissor.satt(t1.x, t1.y, t1.z, [0, 0.6, snurr]);
    trissor.satt(t2.x, t2.y, t2.z, [0, 0.5, snurr], 1.15);
    for (let s = (2.2 - (dras % 1.3)) % 1.3; s < langd; s += 1.3) { langs([t2, t1], s, B); knoppar.satt(B.x, B.y, B.z, [0, 0, 0], 0.7); }
    // Tratten bågnar när den lilla skäller, och ljudet åker genom röret.
    const puls = v.skall < 0.25 ? Math.sin((v.skall / 0.25) * P) * 0.25 : 0;
    klockor.matris(M.makeRotationY(P / 2).scale(B.set(1.5 * (1 + puls), 1.5 * (1 + puls), 1.5 * (1 - puls * 0.7))).setPosition(mun));
    if (puls > 0) bulor.satt(...lista(roret.getPointAt(klam(v.skall / 0.25), B)), [0, 0, 0], 0.3, '#9fd0fb');
    // Tre lampor räknar in. När det är dags lyser alla tre grönt.
    lampor.borja();
    for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.42, tand = pagar && v.takt >= i, pa_ = v.takt === 3 || (nu && v.takt < 0); lampor.satt(hx + Math.sin(a) * (BAGE + 0.52), hy + Math.cos(a) * (BAGE + 0.52), hz - 0.1, [0, 0, 0], tand ? 1.18 : 0.95, pa_ && pagar ? '#8be05a' : tand ? '#ffcf3f' : '#8d8596'); }
    lampor.klar();
    // Grädden trycks ihop när de landar, och är bara en låg fläck när de har hoppat ur.
    platt += ((fas === 'klar' ? 1 : 0) - platt) * Math.min(1, dt * 4);
    const landat = fas === 'landat' ? fjader(klam(K.t * 1.6)) : 0;
    hog.scale.set(1 + landat * 0.12 + platt * 0.22, Math.max(0.07, (1 - landat * 0.36) * (1 - platt * 0.93)), 1 + landat * 0.12 + platt * 0.22);
    // Bäret på toppen sjunker med och blir liggande mitt i.
    bar.position.set(gradde.x, 0.02 + 2 * hog.scale.y * (1 - platt), gradde.z);
    bar.rotation.set(platt * 1.2, 0, landat * 0.6);
    munkar.forEach((g, r) => {
      const i = r ? stor : liten, a = K.akare[i], q = flyter[r], ny = q.ner, vag = Math.sin(t * 2.3 + r * 2);
      if (a.lage === 'sjo') { const e = vy.v.hundar[i], mer = (1 - vy.andel) * INST.steg; (q.teta = a.teta), (q.rho = a.rho), g.position.set(e.x - e.vx * mer, 0, e.z - e.vz * mer); } else {
        if (borta) q.teta += v.fart * dt;
        g.position.set(X - Math.sin(q.teta) * q.rho, 0, Z + Math.cos(q.teta) * q.rho);
      }
      // Den trycks ner när hunden landar i den, och guppar upp igen.
      q.ner = a.lage === 'sjo' ? Math.exp(-a.t * 3.2) * Math.cos(a.t * 11) * 0.3 : ny * 0.9;
      g.position.y = Y + 0.12 - q.ner + vag * 0.03;
      g.rotation.set(Math.sin(t * 1.9 + r) * 0.06, -q.teta * 1.4, vag * 0.06);
    });
    const visa = pagar && !vy.film, blir = (r: 0 | 1) => visa && K.akare[r ? stor : liten].lage === 'sjo';
    blaring.rita(t, dt, { visa: blir(0), nara: K.inom(0) });
    gulring.rita(t, dt, { visa: blir(1), nara: K.inom(1), haller: hall });
    // Ringarna syns hela tiden, men knappen kommer först när den egna hunden är nästan framme.
    return { skall: blir(0) && K.snart(0) ? { p: [mun.x + 0.5, mun.y + 2.3, mun.z], nara: K.inom(0) } : null, klibb: blir(1) && K.snart(1) ? { p: [hem.x, hem.y + 2.3, hem.z], nara: K.inom(1) } : null };
  };
}
