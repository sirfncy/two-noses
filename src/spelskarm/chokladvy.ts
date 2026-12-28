import * as THREE from 'three';
import { INST } from '../installningar';
import { IRORET, REPHOJD, REPSIDA, type Chokladkanan } from '../regler/chokladkanan';
import type { Fabriken } from '../regler/fabriken';
import { BAND, bogvag, BLA, chokladfarg, gavel, GUL, hit, KANT, kexlucka, klocka, langs, lista, mellan, rannbit, rannchoklad, randkant, skarva, stall, strale } from './chokladform';
import { sjoform, sjovy, sjoytor } from './chokladsjo';
import { boll, cyl, ihop, pa, ror, slump, svarv } from './former';
import { gele, karamell, klam, klubba, kragror, P, polkapinne, Skara, synsVid, TON, virvel, type G, type P3 } from './fabriksform';
import { Handlingsknapp } from './symbol';
import type { Pensel, Varldsvy } from './varldsvy';

/**
 * Chokladkanan i bild: två rännor av hårt godis på polkagrisar, chokladen som rinner i dem och det som hundarna öppnar åt varandra.
 * Den storas rep går runt två trissor och vidare i en lina upp till den lillas kexlucka. Den lillas tratt har ett rör som slutar i en lur ovanför den storas propp.
 */
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
/** Så lång är varje bit med samma färg, och så långt är det mellan pelarna. */
const BIT = 1.6, PELARE = 11.2;
/** Var det står runt en kexlucka, räknat åt sidan från mitten av den lillas ränna mot vännen: gångjärnet, den låga stolpen och den höga på andra sidan. */
const LED = 1.55, NARA = { w: 1.98, y: 3.2 }, BORTA = { w: -4.5, y: 3.5 };
const REP = '#f6e2ae', GULA = { farger: [GUL, TON.gradde], sidor: 9, steg: 0.3, varv: 0.5 } as const, BLAA = { ...GULA, farger: [BLA, TON.gradde] };

/** Allt i rännorna som står still: godiset, kanterna och pelarna. */
function rannform(pensel: Pensel, K: Chokladkanan) {
  const { d, rannor: R } = K, L = d.langd;
  for (const r of [0, 1] as const) {
    const kant = KANT[r][0], kula = (u: number) => [-1.5, 1.5].map((w) => boll(0.27, kant, 12).applyMatrix4(stall(R, r, u).multiply(new M4().makeTranslation(w, 0.42, 0))));
    for (let n = 0; n * BIT < L; n++) {
      const u0 = n * BIT, u1 = Math.min(L, u0 + BIT);
      pensel.stort(d.z - u0, rannbit(R, r, u0, u1, BAND[r][n % 2]), ...[-1.5, 1.5].map((w) => randkant(R, r, w, u0, u1)));
    }
    pensel.stort(d.z, gavel(kant).applyMatrix4(stall(R, r, 0)), ...kula(0));
    pensel.stort(d.z - L, ...kula(L));
    // Pelarna ner i chokladen, utom där vännens ränna går under.
    for (let u = 9; u < L - 6; u += PELARE) {
      const [x, y, z] = R.punkt(r, u), [ax, ay] = R.punkt(r ? 0 : 1, u);
      if (Math.abs(ax - x) < 2.5 && ay < y) continue;
      pensel.stort(z, polkapinne(y + 0.95, 0.24, { sidor: 9, steg: 0.7, varv: 0.16 }).translate(x, -1.5, z), svarv([[0, 0], [0.5, 0.1], [0.74, 0.42], [0.62, 0.5], [0, 0.4]], kant, 16).translate(x, y - 0.88, z), pa(gele(0.8, 0.5, r ? '#ffd257' : '#6fc7dd'), x, -1.35, z));
    }
  }
}

/** Tornet där rännorna börjar, och de två rören som kommer från degmaskinen och häller i chokladen. Ger rörens väg, så att klumparna kan vandra i dem. */
function kallan(pensel: Pensel, K: Chokladkanan, maskin: { x: number; z: number }): P3[][] {
  const { d, rannor: R } = K, z0 = d.z - 1.2, ut: G[] = [];
  for (const s of [-1, 1]) for (const x of [0.75, 4.05]) for (const z of [z0, z0 - 3.4]) {
    const topp = R.punkt(0, d.z - z)[1] - 0.45;
    ut.push(polkapinne(topp + 1.5, 0.3, { sidor: 10, steg: 0.7, varv: 0.16 }).translate(s * x, -1.5, z), pa(boll(0.42, TON.gradde, 12), s * x, topp + 0.02, z));
  }
  // Lakritskryss mellan benen.
  for (const s of [-1, 1]) for (let y = 0; y < 15; y += 5) ut.push(...[[0.75, 4.05], [4.05, 0.75]].map(([a, b]) => ror([[s * a, y + 0.4, z0 + 0.2], [s * b, y + 5, z0 + 0.2]], 0.09, TON.lakrits, 1, 7)));
  for (let y = 5; y < 16; y += 5) ut.push(pa(cyl(0.13, 0.13, 8.4, TON.rod, 9), 0, y + 0.2, z0, [0, 0, P / 2]));
  pensel.stort(d.z, ...ut);
  return ([0, 1] as const).map((r) => {
    const s = r ? 1 : -1, { x: mx, y: my, z: mz } = hit(stall(R, r, 0.75), s * 2.1, 2.2, 0);
    const vag: P3[] = [[maskin.x + s * 9.4, -1.3, maskin.z - 1.4], [s * 14.6, -0.75, maskin.z - 6], [s * 15.6, -0.7, maskin.z - 14], [s * 14.4, -0.7, d.z + 1.4], [s * 8.4, -0.4, d.z - 1.6], [s * 6.7, 3, d.z - 1.8], [s * 6.6, my - 4, d.z - 1.6], [s * 6.3, my + 0.5, mz - 0.4], [s * 5.4, my + 1.25, mz], [mx + s * 0.2, my + 0.7, mz], [mx, my, mz]];
    // Röret ligger i två delar med kragar, och slutar i en tratt neråt.
    for (const [a, b] of [[0, 5], [4, 11]]) pensel.stort(a ? d.z : maskin.z - 14, kragror(vag.slice(a, b), 0.46, '#a8714c', '#7d4a2c', { sidor: 11, var_: 3.4 }));
    pensel.stort(d.z, pa(svarv([[0.42, 0.3], [0.5, 0.1], [0.72, -0.22], [0.78, -0.2], [0.6, 0.12], [0.5, 0.34]], TON.gradde, 18), mx, my - 0.05, mz));
    return vag;
  });
}

/** Stora klubbor och karameller på båda sidor, som far förbi. */
function klubbor(pensel: Pensel, K: Chokladkanan) {
  const { d, rannor: R } = K;
  for (let i = 0, u = 14; u < d.langd - 12; i++, u += 13.5) {
    const s = i % 2 ? 1 : -1, x = s * (10.4 + slump(i, 21) * 2.4), z = d.z - u, h = R.punkt(0, u)[1] + 0.5 + slump(i, 22) * 1.6;
    const g = i % 3 === 2 ? ihop([polkapinne(h + 1.4, 0.26, { sidor: 9, steg: 0.8, varv: 0.16 }), pa(karamell(1.1, [['#7fd257', '#e4f7c8'], [TON.rosamork, '#ffd3df']][i % 2]), 0, h + 1.9, 0, [0, -s * 0.5, 0.2])]) : klubba(1.35 + slump(i, 23) * 0.5, h, [[TON.rod, TON.gradde], ['#b48cf2', '#fff3c4'], ['#5fc7a2', TON.gradde], ['#ff8fab', '#ffe27a']][i % 4], 5);
    pensel.stort(z, pa(g, x, -1.5, z, [0, -s * 0.34, 0]), pa(gele(1.1, 0.7, ['#ff8fab', '#7fd257', '#ffd257', '#b48cf2'][i % 4]), x, -1.4, z));
  }
}

/** Benet under en stolpe som står bredvid rännan, från stolpens fot ner i chokladen. Annars slutar stolpen i luften. */
const benet = (fot: THREE.Vector3, r: number, farger: typeof GULA | typeof BLAA) => [polkapinne(fot.y + 1.5, r, farger).translate(fot.x, -1.5, fot.z), boll(r * 1.5, farger.farger[0], 10).translate(...lista(fot)), pa(gele(0.6, 0.4, farger.farger[0]), fot.x, -1.4, fot.z)];
/** En kexlucka hos den lilla: stolparna, den storas rep runt sina trissor och linan däremellan. */
function luckform(pensel: Pensel, K: Chokladkanan, n: number) {
  const { d, rannor: R } = K, { u } = d.luckor[n], s = R.inat(0, u), k = R.inat(1, u), m = stall(R, 0, u), [a, b] = K.repet(n), lang = b - a, N = Math.ceil(lang / 1.2);
  const rep = (v: number, y: number) => hit(stall(R, 1, v), k * REPSIDA, REPHOJD + y, 0), uppe = Array.from({ length: N + 1 }, (_, i) => rep(a + (lang * i) / N, 0)), nere = Array.from({ length: N + 1 }, (_, i) => rep(b - (lang * i) / N, -0.56));
  const trumma = rep(b, -0.28), narmast = hit(m, s * NARA.w, NARA.y, -0.1), langst = hit(m, s * BORTA.w, BORTA.y, -0.1);
  pensel.stort(d.z - u, ...[uppe, nere].map((p) => ror(p.map(lista), 0.055, REP, N * 2, 6)), ...[[trumma, narmast], [narmast, langst]].map((p) => ror(p.map(lista), 0.045, REP, 1, 6)),
    ...[a, b].map((v) => polkapinne(1.15, 0.12, GULA).translate(...lista(rep(v, -1.15)))),
    polkapinne(NARA.y + 0.5, 0.15, GULA).applyMatrix4(m.clone().multiply(new M4().makeTranslation(s * NARA.w, -0.5, -0.1))), ...benet(hit(m, s * NARA.w, -0.5, -0.1), 0.15, GULA),
    polkapinne(langst.y + 1.5, 0.2, { ...GULA, steg: 0.7, varv: 0.2 }).translate(langst.x, -1.5, langst.z), pa(gele(0.8, 0.5, '#ffd257'), langst.x, -1.4, langst.z),
    boll(0.2, GUL, 10).translate(...lista(hit(m, -s * LED, 0.42, 0))));
  return { n, u, s, m, a, b, uppe, nere, rep, narmast, langst, lina: [trumma, narmast, langst], vinkel: 0, fart: 0 };
}
/** En propp hos den stora: den lillas tratt, och röret över till luren ovanför proppen. */
function proppform(pensel: Pensel, K: Chokladkanan, n: number) {
  const { d, rannor: R } = K, { u } = d.luckor[n], ut = K.trattU(n), s = R.inat(0, ut), k = R.inat(1, u), t = stall(R, 0, ut), m = stall(R, 1, u), mun = hit(m, k * 1.5, 2.86, 0.1), mitt = hit(m, 0, 0.95, 0);
  const vag = [hit(t, s * 2.05, 0.9, -0.12), hit(t, s * 2.05, 0.72, -0.5), hit(t, s * 2.2, 0.1, -0.62), hit(m, k * 2.35, 0.2, 0.55), hit(m, k * 2.45, 1.6, 0.16), hit(m, k * 2.3, 2.9, 0.1), hit(m, k * 1.85, 3.22, 0.1), mun];
  const lur = new M4().compose(mun, new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), mitt.clone().sub(mun).normalize()), new V3(0.86, 0.86, 0.86));
  pensel.stort(d.z - u, kragror(vag.map(lista), 0.13, '#57a8ee', BLA, { sidor: 9, var_: 1.7 }), klocka().applyMatrix4(lur), polkapinne(1.3, 0.12, BLAA).applyMatrix4(t.clone().multiply(new M4().makeTranslation(s * 2.05, -0.5, -0.12))), ...benet(hit(t, s * 2.05, -0.5, -0.12), 0.12, BLAA));
  return { n, u, m, mitt, klocka: t.clone().multiply(new M4().makeTranslation(s * 2.05, 0.9, 0)), vag: new THREE.CatmullRomCurve3(vag, false, 'catmullrom', 0.35) };
}

export function chokladvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const K = f.kanan, { d, rannor: R } = K, L = d.langd, SLUT = d.sjo.z - 14, liten = vy.v.med('skall'), stor = vy.v.med('klibb'), RADIE = INST.forma.radie;
  rannform(pensel, K);
  klubbor(pensel, K);
  sjoform(pensel, K);
  const rorvag = kallan(pensel, K, f.maskin.d).map((p) => new THREE.CatmullRomCurve3(p.map((q) => new V3(...q)), false, 'catmullrom', 0.35));
  const numrerade = d.luckor.map((q, n) => ({ q, n })), kexluckor = numrerade.filter(({ q }) => q.vem === 'klibb').map(({ n }) => luckform(pensel, K, n)), proppar = numrerade.filter(({ q }) => q.vem === 'skall').map(({ n }) => proppform(pensel, K, n));

  // All choklad är ett enda ritanrop: strålarna ur rören, rännorna, sjön och fallet ut genom hålet.
  const flod = { front: { value: -9 }, vrid: { value: 0 }, ut: { value: -9 } }, ytor = sjoytor(K);
  for (const r of [0, 1] as const) { const s = r ? 1 : -1, m = stall(R, r, 0.75); ytor.push(rannchoklad(R, r, L, d.sjo.y - 0.12), strale(hit(m, s * 2.1, 2.1, 0), hit(m, s * 0.75, 0.05, 0), r)); }
  const choklad = new THREE.Mesh(ihop(ytor), chokladfarg(flod, [d.sjo.x, d.sjo.z]));
  ytor.length = 0;
  choklad.receiveShadow = true;
  choklad.frustumCulled = false;
  vy.rot.add(choklad);
  vy.bitar.push({ g: choklad, z: (d.z + SLUT) / 2, d: d.z - SLUT + 12 });

  const kex = new Skara(vy, kexlucka(), 3, { kant: 0.05 }), skarvor = new Skara(vy, skarva(), 24, { kant: 0.035 }), klockor = new Skara(vy, klocka(), 5, { kant: 0.035 }), knoppar = new Skara(vy, boll(0.15, GUL, 10), 100, { kant: 0.025, skugga: false }), linor = new Skara(vy, cyl(0.045, 0.045, 1, REP, 6), 6, { kant: 0.02 });
  const trissor = new Skara(vy, virvel(0.34, 0.2, { farger: [GUL, TON.gradde], rander: 3 }), 16, { kant: 0.035 }), bulor = new Skara(vy, boll(1, '#ffffff', 12), 16, { kant: 0.03, skugga: false, farger: true });
  const vagor = new Skara(vy, bogvag(), 2, { kant: 0.025, skugga: false }), droppar = new Skara(vy, boll(1, '#8a5230', 7), 110, { kant: 0, skugga: false }), stank = Array.from({ length: 110 }, () => ({ p: new V3(), v: new V3(), t: 9, s: 0 }));
  const skaror = [kex, skarvor, klockor, knoppar, linor, trissor, bulor, vagor, droppar], B = new V3(), O = new M4();
  let nasta = 0, skvatt = 0;
  /** En droppe choklad: var, vart och hur stor. */
  const kasta = (x: number, y: number, z: number, vx: number, vu: number, vz: number, s: number) => { const q = stank[nasta++ % stank.length]; q.p.set(x, y, z); q.v.set(vx, vu, vz); q.t = 0; q.s = s; };
  for (const { n } of kexluckor) vy.grepp.set(`rep${n}`, () => ({ p: K.knopp(n, K.akare[stor].u), r: 0.1, ut: 0.42 }));

  // Ringarna i rännorna och de två knapparna, som flyttas till det som står på tur.
  const iRannan = (r: 0 | 1, u: number, ring: ReturnType<Varldsvy['ring']>) => { const p = R.punkt(r, u, 0, 0.3); ring.g.position.set(...p); vy.bitar.at(-1)!.z = p[2]; ring.g.rotation.set(Math.atan(R.lut(r, u)[1]), 0, 0); return ring; };
  const dragring = kexluckor.map(({ n }) => iRannan(1, K.repet(n)[0] + 1.6, vy.ring(1.05, 'klibb', 'hall', 0, 0, 0))), skallring = proppar.map(({ n }) => iRannan(0, K.trattU(n), vy.ring(0.95, 'skall', 'klick', 0, 0, 0)));
  const knapp = { skall: new Handlingsknapp('skall', 0.78, 34), klibb: new Handlingsknapp('klibb', 0.78, 34) };
  vy.rot.add(knapp.skall.g, knapp.klibb.g);
  type Har = { p: P3; nara: boolean } | null;
  const sjon = sjovy(vy, K, { klockor, trissor, linor, knoppar, bulor, kasta });

  /** Kexluckan fälls upp åt sidan, runt gångjärnet i ytterkanten, och gungar till när den tar stopp. Knopparna följer med repet och linan. */
  const ritaKex = (l: (typeof kexluckor)[number], i: number, t: number, dt: number): Har => {
    const q = K.luckor[l.n], a = K.akare[stor], e = K.akare[liten], oppen = K.fas === 'klar' ? 1 : q.oppen, haller = a.rep === l.n;
    l.fart += ((oppen * 1.72 - l.vinkel) * 190 - l.fart * 17) * dt;
    l.vinkel = klam(l.vinkel + l.fart * dt, -0.03, 1.85);
    const m = l.m.clone().multiply(O.makeTranslation(-l.s * LED, 0.24, 0)).multiply(O.makeRotationZ(l.s * l.vinkel)).multiply(O.makeTranslation(l.s * 1.56, 1.02, 0));
    kex.matris(m);
    linor.matris(mellan(l.langst, hit(m, 0, 1.52, 0.04)));
    const STEG = 0.92, antal = Math.floor((l.b - l.a) / STEG), varv = antal * STEG, dr = q.drag;
    for (let j = 0; j < antal; j++) {
      const s = (((j * STEG + dr) % varv) + varv) % varv;
      langs(l.uppe, s, B);
      knoppar.satt(B.x, B.y, B.z, [0, 0, 0], haller ? 1.1 : 1);
      langs(l.nere, s, B);
      knoppar.satt(B.x, B.y, B.z, [0, 0, 0], 0.8);
    }
    const lang = l.lina[0].distanceTo(l.lina[1]) + l.lina[1].distanceTo(l.lina[2]);
    for (let s = (dr * 0.8) % 1.3; s < lang; s += 1.3) { langs(l.lina, s, B); knoppar.satt(B.x, B.y, B.z, [0, 0, 0], 0.55); }
    const vrid = P / 2 - Math.atan(R.lut(1, l.u)[0]), snurr = dr / 0.3;
    for (const v of [l.a, l.b]) { const p = l.rep(v, -0.28); trissor.satt(p.x, p.y, p.z, [0, vrid, snurr]); }
    for (const p of [l.narmast, l.langst]) trissor.satt(p.x, p.y + 0.16, p.z + 0.12, [0, 0, -l.s * snurr]);
    const pa_ = a.lage === 'ranna' && a.u < l.b && oppen < 0.7 && e.u < l.u && !vy.film, nara = a.u > l.a;
    dragring[i].rita(t, dt, { visa: pa_, nara: a.u > l.a - 2, haller });
    if (!pa_ || haller || !(e.lage === 'ranna' || e.lage === 'hoppar')) return null;
    const [x, y, z] = R.punkt(1, Math.max(l.a + 1.6, a.u + 1.2));
    return { p: [x, y + 2.6, z], nara };
  };
  /** Proppen: hel, med en spricka efter det första av två skall, och sedan åtta skärvor som far iväg. */
  const ritaPropp = (l: (typeof proppar)[number], i: number, t: number, dt: number): Har => {
    const q = K.luckor[l.n], e = K.akare[liten], h = vy.v.hundar[liten], borta = q.oppen ? q.sedan : -1, skakar = q.oppen || !q.skall ? 0 : Math.max(0, 1 - q.sedan * 3), gles = q.skall > 0 ? 0.07 : 0.004;
    if (borta < 1.5 && K.fas !== 'klar') for (let j = 0; j < 8; j++) {
      // Rotationen lägger varje skärva i sitt hörn av klotet.
      const upp = j < 4 ? 1 : -1, a = (j % 4) * (P / 2), ut = B.set(Math.cos(a + P / 4), upp * 0.8, Math.sin(a + P / 4)), vrid = new M4().makeRotationY(-a);
      if (upp < 0) vrid.multiply(O.makeRotationX(P / 2));
      if (borta > 0) {
        const v = 1 - j * 0.05, x = l.mitt.x + ut.x * 5.2 * v * borta, y = l.mitt.y + (upp > 0 ? 6.4 : 3.6) * v * borta - 9 * borta * borta, z = l.mitt.z + ut.z * 4 * v * borta - 2 * borta, s = klam((1.5 - borta) * 3);
        skarvor.matris(O.makeRotationFromEuler(new THREE.Euler(borta * 7 * ut.z, borta * 3, -borta * 8 * ut.x)).multiply(vrid).scale(new V3(s, s, s)).setPosition(x, y, z));
      } else skarvor.matris(l.m.clone().multiply(O.makeTranslation(ut.x * gles + Math.sin(t * 41) * 0.05 * skakar, 0.95 + ut.y * gles, ut.z * gles)).multiply(vrid));
    }
    // Skallet åker genom röret som en bula, och kommer fram precis när proppen spricker.
    const ljud = q.sedan < IRORET && q.skall > 0 ? q.sedan / IRORET : -1, puls = ljud >= 0 ? Math.sin(ljud * P) * 0.22 : 0, [x, y, z] = lista(B.setFromMatrixPosition(l.klocka));
    klockor.matris(l.klocka.clone().scale(new V3(1 + puls, 1 + puls, 1 - puls * 0.7)));
    if (ljud >= 0) { l.vag.getPointAt(klam(ljud), B); bulor.satt(B.x, B.y, B.z, [0, 0, 0], 0.27, '#9fd0fb'); }
    const visa = !q.oppen && e.lage === 'ranna' && !vy.film, nara = visa && Math.hypot(x - h.x, z - h.z) < RADIE;
    skallring[i].rita(t, dt, { visa, nara });
    return visa ? { p: [x, y + 1.75, z], nara } : null;
  };
  /** Hundarna i chokladen: en vall framför dem, och stänk åt sidorna. */
  const ritaStank = (t: number, dt: number) => {
    skvatt -= dt;
    const nu = skvatt < 0;
    if (nu) skvatt = 0.028;
    K.akare.forEach((a, i) => {
      if (a.lage !== 'ranna' && a.lage !== 'sjo') return;
      const h = vy.v.hundar[i], r = vy.v.typer[i].kropp.radie, mer = (1 - vy.andel) * INST.steg, x = h.x - h.vx * mer, y = h.y - h.vy * mer, z = h.z - h.vz * mer, plan = Math.hypot(h.vx, h.vz) || 1, simmar = a.lage === 'sjo', kraft = klam((simmar ? plan * 0.75 : plan) / 9), sx = h.vx / plan, sz = h.vz / plan;
      if (a.upp < 0.12 && kraft > 0.12) vagor.satt(x, y - 0.02, z, [simmar ? 0 : Math.atan2(h.vy, plan), Math.atan2(-h.vx, -h.vz), 0], [r * 1.65, (0.55 + kraft * 0.85) * (1 + Math.sin(t * 21 + i) * 0.06), r * (1.55 + kraft * 0.5)]);
      if (!nu || a.upp > 0.12 || kraft < 0.25) return;
      for (const s of [-1, 1]) if (Math.random() < 0.35 + kraft * 0.5) { const b = 0.6 + Math.random() * 0.5; kasta(x - sz * s * r * 1.15 + sx * r * 0.5, y + 0.1, z + sx * s * r * 1.15 + sz * r * 0.5, h.vx * 0.62 - sz * s * 2.4 * b, 2 + Math.random() * 2.2 * kraft, h.vz * 0.62 + sx * s * 2.4 * b, 0.05 + Math.random() * 0.075); }
    });
    for (const q of stank) {
      if (q.t > 1.1) continue;
      q.t += dt;
      q.v.y -= 11 * dt;
      q.p.addScaledVector(q.v, dt);
      droppar.satt(q.p.x, q.p.y, q.p.z, [0, 0, 0], q.s * klam((1.1 - q.t) * 5));
    }
  };

  vy.uppdatera.push((t, dt) => {
    skaror.forEach((q) => q.borja());
    flod.front.value = K.front < 0 ? -9 : K.front;
    flod.vrid.value = (flod.vrid.value + K.virvel.fart * dt) % (2 * P);
    flod.ut.value = K.fas === 'flyger' || K.fas === 'landat' || K.fas === 'klar' ? Math.min(9, Math.max(0, flod.ut.value) + dt * 9) : -9;
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    if (mitt < d.z + 40 && mitt > SLUT - 40) {
      // Klumpar av choklad som vandrar i rören på väg upp till rännorna.
      if (K.fas !== 'stilla' && K.fas !== 'klar') for (const kurva of rorvag) for (let i = 0; i < 6; i++) { const s = (t * 0.085 + i / 6) % 1; kurva.getPointAt(s, B); if (synsVid(vy, B.z, 46, 20)) bulor.satt(B.x, B.y, B.z, [0, 0, 0], 0.62 * Math.sin(Math.min(1, s * 12, (1 - s) * 12) * P * 0.5), '#a8714c'); }
      let drag: Har = null, skall: Har = null;
      // Knappen sitter vid den första som inte är klar.
      kexluckor.forEach((l, i) => { const q = synsVid(vy, d.z - l.u, 66, 24) ? ritaKex(l, i, t, dt) : null; drag ??= q; });
      proppar.forEach((l, i) => { const q = synsVid(vy, d.z - l.u, 66, 24) ? ritaPropp(l, i, t, dt) : null; skall ??= q; });
      // Sjön ligger långt bort i dimman tills hundarna är nere i rännorna.
      const sj = synsVid(vy, K.d.sjo.z, 95, 50) ? sjon(t, dt) : { skall: null, klibb: null };
      for (const [vem, q] of [['skall', sj.skall ?? skall], ['klibb', sj.klibb ?? drag]] as const) {
        const k = knapp[vem], har = q as Har;
        if (har) k.g.position.set(...har.p);
        k.g.updateMatrixWorld();
        k.rita(t, dt, !!har, !!har?.nara);
      }
      ritaStank(t, dt);
    }
    skaror.forEach((q) => q.klar());
  });
}
