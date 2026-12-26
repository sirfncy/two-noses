import * as THREE from 'three';
import type { Fabriken } from '../regler/fabriken';
import type { Frukt } from '../regler/frukter';
import { bradhojd, KUDDE } from '../regler/godiskrafter';
import { fjader, gele, karamell, klam, mjuk, P, polkaror, Skara, synsVid, TON, virvel, type G, type P3 } from './fabriksform';
import { kexmur, polkastaket } from './fabrikshall';
import { boll, cyl, ihop, lada, pa, ring, ror, svarv } from './former';
import type { Hund } from './hund';
import { Visare } from './pilar';
import { tassmarke, VEMFARG } from './ringar';
import { Repen } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Krafterna i godiset i bild: kolorna och tuggummina, vågen med luckan, kuddarna med bubblan, gungbrädan med hinken och de tre grindarna. */
const BLA = VEMFARG.skall, GUL = VEMFARG.klibb, LJUSBLA = '#cfe7fb', LJUSGUL = '#ffe7ad', TUGG = '#ff8fc0', V3 = THREE.Vector3;
/** Grindens höjd, hur högt underkanten lyfts och hur höga stolparna är. Uppe är grinden ihoptryckt som en jalusi, så att den inte skymmer hundarna när de har gått förbi. */
const GRIND = 2.1, LYFT = 2.7, STOLPE = 3.62, hopfalld = (g: number) => 1 - 0.7 * g;

/** Grinden: polkagrisar mellan två reglar, två meter åt vardera hållet. */
const grindform = (b: number) => ihop([
  ...Array.from({ length: 6 }, (_, i) => pa(cyl(0.11, 0.11, GRIND - 0.12, i % 2 ? TON.rosamork : TON.gradde, 9), -b + 0.38 + (i * (2 * b - 0.76)) / 5, GRIND / 2, 0)),
  ...[0.34, GRIND - 0.2].map((y) => pa(lada(2 * b - 0.12, 0.26, 0.24, TON.mint, 0.08), 0, y, 0)), pa(ring(0.14, 0.05, TON.gradde), 0, GRIND + 0.02, 0),
]);
/** Stolparna som grinden glider mellan. */
const stolparna = (z: number, b: number): G[] => [-1, 1].flatMap((s) => [polkaror([[s * (b + 0.2), 0, z], [s * (b + 0.2), STOLPE, z]], 0.21, { sidor: 14 }), pa(boll(0.32, TON.citron, 14), s * (b + 0.2), STOLPE + 0.16, z), pa(gele(0.5, 0.34, TON.mint), s * (b + 0.2), 0, z)]);
/** En kudde: en tjock ring av gummi runt platsen där hunden står. Höjden är 1 och sträcks av luften. */
const kuddform = (r: number) => svarv([[r + 0.04, 0], [r + 0.1, 0.5], [r, 0.88], [r - 0.18, 1], [r - 0.36, 0.9], [r - 0.47, 0.5], [r - 0.42, 0]], (_x, y) => (y > 0.93 ? '#ffffff' : '#f1f1f4'), 30);
/** Hinken: en muffinsform med handtag. Botten står i origo. */
const hinkform = () => ihop([
  svarv([[0, 0], [0.5, 0], [0.78, 0.78], [0.86, 0.84], [0.78, 0.86], [0.7, 0.76], [0.44, 0.1], [0, 0.1]], (_x, y) => (y > 0.75 ? TON.gradde : y > 0.36 && y < 0.6 ? GUL : '#f3c46b'), 26),
  ror([[-0.8, 0.8, 0], [-0.72, 1.35, 0], [-0.36, 1.8, 0], [0, 1.95, 0], [0.36, 1.8, 0], [0.72, 1.35, 0], [0.8, 0.8, 0]], 0.05, TON.lakrits, 24, 7), pa(ring(0.13, 0.045, TON.gradde), 0, 2.05, 0),
]);

export function godiskraftvy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const { v } = vy, k = f.krafter, { byte, pump, kast } = k.d, { frukt } = v, murar = [byte, pump, kast];
  for (const q of murar) stort(q.z, ...stolparna(q.z, q.b));

  // ---------- Bytet ----------
  {
    const { z, b, hal, vag } = byte, R = 0.6, UT = 0.8, HY = R - 0.06, v0 = hal.x - 0.82, v1 = hal.x + 0.82, FARG = ['#ff9bb6', '#ffd6e0'] as const;
    stort(z, ...kexmur(-13.6, -b - 0.45, z, 2.1, 21, FARG), ...kexmur(b + 0.45, v0, z, 2.1, 24, FARG), ...kexmur(v1, 13.6, z, 2.1, 27, FARG),
      pa(lada(v1 - v0 + 0.1, 0.72, 0.8, '#e8ba78', 0.1), hal.x, 1.72, z), pa(lada(v1 - v0 + 0.2, 0.24, 0.92, FARG[0], 0.1), hal.x, 2.1, z),
      // Hålet är ett tjockt rör rakt igenom muren, gult för den som ska krypa in.
      pa(svarv([[R, 0], [UT, 0], [UT, 1.2], [R, 1.2], [R, 0]], (x, _y, c) => (Math.hypot(x, c) > R + 0.05 ? '#f3c46b' : '#7a4a3a'), 28), hal.x, HY, z + 0.6, [-P / 2, 0, 0]), ...[0.62, -0.62].map((d) => pa(ring(UT - 0.06, 0.13, GUL), hal.x, HY, z + d)));
    // Räls åt luckan, och röret dit från vågen: genom ena stolpen och längs muren.
    stort(z, ...[-1, 1].map((s) => pa(cyl(0.06, 0.06, 2.5, TON.gradde, 8), hal.x + s * 0.8, 1.4, z + 0.86)),
      ror([[vag.x + 0.6, 0.09, vag.z - vag.r], [vag.x + 1, 0.1, z + 1.1], [-b - 0.9, 0.11, z + 0.78], [0, 0.1, z + 0.72], [b + 0.9, 0.11, z + 0.78], [hal.x - 1.5, 0.12, z + 0.8], [hal.x - 1.05, 0.5, z + 0.84], [hal.x - 0.86, 1.1, z + 0.86]], 0.1, BLA, 60, 9),
      ...[[-b - 0.9, z + 0.78], [b + 0.9, z + 0.78]].map(([x, c]) => pa(cyl(0.16, 0.16, 0.16, TON.gradde, 12), x, 0.11, c, [0, 0, P / 2])),
      // Ramen runt vågen.
      pa(svarv([[vag.r + 0.24, 0], [vag.r + 0.22, 0.09], [vag.r + 0.06, 0.1], [vag.r, 0.03], [vag.r, 0]], TON.gradde, 48), vag.x, 0, vag.z));
  }
  const platta = new Skara(vy, ihop([pa(cyl(byte.vag.r - 0.02, byte.vag.r - 0.02, 0.08, (x, _y, z) => (Math.hypot(x, z) > byte.vag.r - 0.2 ? '#7dbdf5' : TON.gradde), 40), 0, -0.04, 0), tassmarke('skall', 1.9).translate(0, 0.005, 0.05)]), 1, { kant: 0.03, skugga: false }), lucka = new Skara(vy, ihop([virvel(0.74, 0.22, { farger: [BLA, TON.gradde], rander: 4 }), pa(boll(0.13, BLA, 10), 0, 0, 0.12)]), 1);

  // ---------- Pumpen ----------
  const hog = (z: number, b: number, nr: number): G[] => { const FARG = ['#8fdcc0', '#d3f5e8'] as const; return [-1, 1].flatMap((s) => [...kexmur(s < 0 ? -13.6 : b + 0.45, s < 0 ? -b - 0.45 : 13.6, z, 2.15, nr + s, FARG), ...polkastaket(s < 0 ? -13.4 : b + 0.7, s < 0 ? -b - 0.7 : 13.4, z, 1.35, 2.05)]); };
  stort(pump.z, ...hog(pump.z, pump.b, 31));
  pump.kuddar.forEach((q, i) => {
    const s = i ? 1 : -1, farg = i ? GUL : BLA;
    stort(q.z, pa(svarv([[0, 0], [pump.r + 0.12, 0], [pump.r + 0.1, 0.1], [pump.r - 0.3, KUDDE - 0.02], [0, KUDDE - 0.02]], i ? LJUSGUL : LJUSBLA, 30), q.x, 0, q.z), pa(tassmarke(i ? 'klibb' : 'skall', 1.35), q.x, KUDDE - 0.015, q.z),
      // Röret från kudden till stolpen och upp. Därifrån går en slang till bubblan.
      ror([[q.x + s * 0.2, 0.12, q.z - pump.r], [q.x + s * 0.25, 0.12, q.z - pump.r - 0.6], [s * (pump.b + 0.62), 0.14, pump.z + 0.66], [s * (pump.b + 0.52), 0.6, pump.z + 0.42], [s * (pump.b + 0.52), 2.2, pump.z + 0.4]], 0.12, farg, 30, 9), ...[0.7, 2.2].map((y) => pa(cyl(0.18, 0.18, 0.14, TON.gradde, 12), s * (pump.b + 0.52), y, pump.z + 0.4)));
  });
  // Och ett mellan kuddarna, för luften som går över till vännen.
  { const [a, b] = pump.kuddar; stort(a.z, ror([[a.x + pump.r - 0.05, 0.13, a.z], [0, 0.13, a.z + 0.1], [b.x - pump.r + 0.05, 0.13, b.z]], 0.13, TUGG, 20, 10), ...[-0.8, 0, 0.8].map((x) => pa(cyl(0.19, 0.19, 0.13, TON.gradde, 12), x, 0.13, a.z + 0.1 - Math.abs(x) * 0.05, [0, 0, P / 2]))); }
  const kuddar = new Skara(vy, kuddform(pump.r), 2, { farger: true }), bubbla = new Skara(vy, ihop([boll(1, (x, y) => (Math.hypot(x + 0.42, y - 0.5) < 0.24 ? '#ffe6f1' : TUGG), 30), pa(cyl(0.12, 0.2, 0.2, '#e86aa3', 12), 0, -1.02, 0)]), 1);

  // ---------- Kastet ----------
  const { brada, hink } = kast, mitt = (brada.hog + brada.lag) / 2, L = brada.lag - brada.hog, LUT = Math.atan2(bradhojd(1) - bradhojd(0), L), trissa: P3 = [hink.x, 5.35, hink.z];
  stort(kast.z, ...hog(kast.z, kast.b, 41));
  stort(brada.z, pa(svarv([[0, 0], [0.62, 0], [0.6, 0.08], [0.2, 0.42], [0, 0.46]], TON.mint, 20), mitt, 0, brada.z), pa(cyl(0.12, 0.12, 1.5, TON.rod, 12), mitt, 0.42, brada.z, [P / 2, 0, 0]));
  // Kranarmen med trissorna. Repet går från hinken, över till grinden och ner.
  stort(kast.z, polkaror([[kast.b + 0.95, 2, kast.z + 0.1], [kast.b + 1, 4.6, kast.z + 0.2], [kast.b + 1.5, 5.5, kast.z + 0.7], [trissa[0], trissa[1] + 0.42, trissa[2]]], 0.17, { sidor: 13 }), polkaror([[-kast.b - 0.2, STOLPE - 0.1, kast.z], [kast.b + 0.2, STOLPE - 0.1, kast.z]], 0.14, { sidor: 12 }),
    pa(cyl(0.3, 0.3, 0.16, GUL, 20), trissa[0], trissa[1] + 0.05, trissa[2], [P / 2, 0, 0]), pa(cyl(0.24, 0.24, 0.16, GUL, 20), 0, STOLPE + 0.1, kast.z + 0.12, [P / 2, 0, 0]));
  const bradan = new Skara(vy, ihop([pa(lada(L - 0.9, 0.16, 1.24, '#e8ba78', 0.05), 0, -0.08, 0), ...[-1, 1].map((s) => pa(lada(s < 0 ? 1.5 : 1.15, 0.17, 1.3, s < 0 ? BLA : GUL, 0.07), s * (L / 2) + (s < 0 ? 0.15 : 0), -0.08, 0)), pa(tassmarke('skall', 1.25), -L / 2 + 0.05, 0.012, 0), pa(tassmarke('klibb', 1.05), L / 2 - 0.05, 0.012, 0)]), 1), fjadern = new Skara(vy, gele(0.5, 1, TON.gron, 20), 1, { skugga: false }), hinken = new Skara(vy, hinkform(), 1);

  // ---------- Grindarna och repen ----------
  const grindar = new Skara(vy, grindform(byte.b), 3), rep = new Repen(60, 0.05), slang = new Repen(22, 0.1);
  vy.rot.add(rep.g, slang.g);

  // ---------- Godiset ----------
  // Stort godis gör en stor, och litet godis gör en liten. Tuggummit är en rund boll med ett band i hundens färg.
  const godis = {
    jattekola: new Skara(vy, karamell(0.46, [BLA, LJUSBLA], true), 1), krympkola: new Skara(vy, karamell(0.2, [GUL, LJUSGUL]), 2),
    tuggummi: new Skara(vy, ihop([boll(0.36, (x, y) => (Math.hypot(x + 0.14, y - 0.2) < 0.1 ? '#ffe6f1' : TUGG), 24), svarv([[0.355, -0.1], [0.39, -0.08], [0.39, 0.08], [0.355, 0.1]], '#ffffff', 26)]), 3, { farger: true }), rova: null, lysbar: null,
  };
  const fat = (q: Frukt) => { const s = q.vem === 'liten'; return pa(svarv([[0, 0], [0.62, 0], [0.7, 0.05], [0.66, 0.09], [0.5, 0.06], [0, 0.05]], (x, _y, z) => { const r = Math.hypot(x, z); return r > 0.55 ? (s ? BLA : GUL) : r > 0.3 ? TON.gradde : s ? LJUSBLA : LJUSGUL; }, 30), q.x, 0, q.z); };
  frukt.lista.forEach((q) => stort(q.z, fat(q)));
  const A = new V3(), B = new V3(), mun = new V3(), rosa = new THREE.Color(), tuggar = new Skara(vy, boll(1, (x, y) => (Math.hypot(x + 0.4, y - 0.5) < 0.26 ? '#ffe6f1' : TUGG), 18), 2, { kant: 0.02 });
  const ringar = [vy.ring(byte.vag.r + 0.42, 'skall', 'hall', byte.vag.x, 0.06, byte.vag.z), ...pump.kuddar.map((q, i) => vy.ring(pump.r + 0.36, i ? 'klibb' : 'skall', 'klick', q.x, 0.06, q.z))];
  // Pilen över den höga änden: nu sitter vännen rätt, hoppa.
  const pil = new Visare('skall');
  pil.g.position.set(brada.hog, 2.7, brada.z);
  vy.rot.add(pil.g);
  const boj = [0, 0], blas = [0, 0];
  /** Godiset som just har ätits: hur mycket som är kvar av det, 0–1, och hur moget det var i förra bilden. */
  const atet = frukt.lista.map(() => 0), forr = [...frukt.mogen], storst = frukt.lista.map(() => 1);
  let tryck = 0;

  return (hundar: readonly Hund[], t: number, dt: number) => {
    const alla = [platta, lucka, kuddar, bubbla, bradan, fjadern, hinken, grindar, tuggar, godis.jattekola, godis.krympkola, godis.tuggummi], nara = murar.map((q) => synsVid(vy, q.z, 42, 12)), z = (v.hundar[0].z + v.hundar[1].z) / 2;
    for (const s of alla) s.borja();
    rep.borja();
    slang.borja();
    frukt.lista.forEach((q, n) => {
      const m = frukt.mogen[n], nr = Math.min(1, (28 - (z - q.z)) / 6), s = m >= 1 ? 1 : fjader(klam((m - 0.6) / 0.4)), form = godis[q.sort];
      // Den som äter tar det i munnen: det krymper på vägen dit.
      atet[n] = m < forr[n] ? +(forr[n] >= 0.62) : Math.max(0, atet[n] - dt / 0.2);
      if (m >= forr[n]) storst[n] = m >= 0.62 ? s : storst[n];
      forr[n] = m;
      if (form && atet[n] > 0) {
        const i = Math.hypot(v.hundar[0].x - q.x, v.hundar[0].z - q.z) < Math.hypot(v.hundar[1].x - q.x, v.hundar[1].z - q.z) ? 0 : 1, e = 1 - atet[n];
        hundar[i].f.gap.getWorldPosition(mun);
        // Åt ingen upp det, för att det inte behövs längre, krymper det där det är.
        if (Math.hypot(v.hundar[i].x - q.x, v.hundar[i].z - q.z) > 2.5) mun.set(q.x, 0.4, q.z);
        return form.satt(q.x + (mun.x - q.x) * e, 0.72 + (mun.y - 0.72) * e, q.z + (mun.z - q.z) * e, q.sort === 'tuggummi' ? [0.25, t * 0.8, 0.3] : [0, t * 0.7 + n, 0.16], nr * storst[n] * (1 - e ** 2), q.sort === 'tuggummi' ? rosa.set(q.vem === 'liten' ? '#ffffff' : '#fff3e2') : undefined);
      }
      if (!form || m < 0.62 || nr <= 0.02 || q.z > z + 11) return;
      const y = 0.72 + Math.sin(t * 2.1 + n) * 0.07;
      // De slår ihop sig och sväller, så att man ser vad de gör.
      const puls = 1 + Math.sin(t * 2.6 + n) * 0.06;
      form.satt(q.x, y, q.z, q.sort === 'tuggummi' ? [0.25, t * 0.8, 0.3] : [0, t * 0.7 + n, 0.16], s * nr * puls, q.sort === 'tuggummi' ? rosa.set(q.vem === 'liten' ? '#ffffff' : '#fff3e2') : undefined);
    });
    k.grind.forEach((g, n) => {
      if (!nara[n]) return;
      // Bubblan lyfter grinden en liten bit i taget redan medan de pumpar.
      const g1 = mjuk(g), hel = hopfalld(g1), y = g1 * LYFT + (n === 1 ? Math.max(0, tryck - 0.15) * 0.3 * (1 - g1) : 0), topp = y + GRIND * hel;
      grindar.satt(0, y, murar[n].z, [0, 0, 0], [1, hel, 1]);
      // Bubblan spricker när grinden har hakat i där uppe.
      if (n === 1 && g < 1) {
        tryck += (k.pump.tryck - tryck) * Math.min(1, dt * 9);
        const r = 0.24 + Math.sqrt(k.klar[1] ? 1 : tryck) * 0.95 + (k.pump.vila < 0.4 ? Math.sin(k.pump.vila * 24) * 0.05 * (1 - k.pump.vila * 2.5) : 0), by = topp + 0.12 + r * 1.05, sid = Math.sin(t * 1.3) * 0.05;
        bubbla.satt(sid, by, pump.z + 0.05, [0, 0, -sid], r);
        for (const s of [-1, 1]) slang.lagg(A.set(s * (pump.b + 0.52), 2.25, pump.z + 0.4), B.set(sid + s * 0.1, topp + 0.2, pump.z + 0.2), 0.1 - g * 0.3);
      }
    });
    if (nara[0]) {
      platta.satt(byte.vag.x, 0.075 - k.byte.vag * 0.06, byte.vag.z);
      lucka.satt(byte.hal.x, 0.6 + mjuk(k.byte.lucka) * 1.5, byte.z + 0.86, [0, 0, -k.byte.lucka * 2]);
    }
    const bara = (n: 0 | 1 | 2, i: 0 | 1) => !k.klar[n] && !vy.film && k.har(n, i);
    ringar[0].rita(t, dt, { visa: bara(0, k.E), nara: true, haller: k.byte.tung });
    pump.kuddar.forEach((q, i) => {
      const hund = i ? k.K : k.E, luft = i ? k.pump.luft : 1 - k.pump.luft, h = v.hundar[hund];
      ringar[i + 1].rita(t, dt, { visa: bara(1, hund) && luft > 0.4, nara: true, haller: false });
      if (!nara[1]) return;
      const tung = h.paMarken && Math.hypot(h.x - q.x, h.z - q.z) < pump.r ? 0.05 : 0;
      boj[i] += (luft - boj[i]) * Math.min(1, dt * 14);
      const ned = k.pump.ned[i], puff = ned < 0.45 ? Math.sin(ned * 22) * 0.1 * (1 - ned / 0.45) : 0;
      kuddar.satt(q.x, 0.05, q.z, [0, 0, 0], [1 + (1 - boj[i]) * 0.05 + puff * 0.4, 0.14 + boj[i] * 0.42 - tung - puff, 1 + (1 - boj[i]) * 0.05 + puff * 0.4], i ? GUL : BLA);
    });
    pil.rita(t, dt, !vy.film && !k.klar[2] && k.redo && k.kast.ihink === null && k.kast.slag > 1);
    if (nara[2]) {
      const { slag, tung } = k.kast, small = slag < 0.7 ? Math.sin(Math.min(1, slag / 0.09) * P * 0.5) * (1 - mjuk(slag, 0.16, 0.7)) * (tung ? 0.25 : 1) + (slag > 0.16 ? Math.sin(slag * 34) * 0.05 * (0.7 - slag) : 0) : 0, lut = LUT * (1 - small * 1.7);
      // Brädan vickar kring sin mitt. Ovansidan är där hundarna står när den är still.
      bradan.satt(mitt, (bradhojd(0) + bradhojd(1)) / 2, brada.z, [0, 0, -lut]);
      const under = (bradhojd(0) + bradhojd(1)) / 2 + Math.sin(lut) * (L / 2 - 0.2) - 0.2;
      fjadern.satt(brada.hog + 0.2, 0, brada.z, [0, 0, 0], [1.25 - under * 0.4, Math.max(0.12, under), 1.25 - under * 0.4]);
      const y = k.hinky, gunga = k.kast.ihink !== null && k.kast.t < 1 ? Math.sin(k.kast.t * 13) * 0.1 * (1 - k.kast.t) : Math.sin(t * 1.1) * 0.02;
      hinken.satt(hink.x + gunga * 0.5, y, hink.z, [0, 0, gunga]);
      const g = mjuk(k.grind[2]);
      rep.lagg(A.set(hink.x + gunga * 0.2, y + 2.12, hink.z), B.set(...trissa).setY(trissa[1]), 0);
      rep.lagg(A.set(trissa[0], trissa[1] + 0.32, trissa[2]), B.set(0.1, STOLPE + 0.35, kast.z + 0.12), 0.12);
      rep.lagg(A.set(0, STOLPE + 0.1, kast.z + 0.24), B.set(0, g * LYFT + GRIND * hopfalld(g) + 0.06, kast.z + 0.05), 0);
    }
    // Den som tuggar blåser en liten bubbla framför nosen. Den växer i varje hopp.
    v.hundar.forEach((h, i) => {
      const q = frukt.har[i], har = q?.sort === 'tuggummi';
      blas[i] += ((har ? 0.1 + 0.05 * Math.sin(t * 4) + (h.paMarken ? 0 : 0.1) : 0) * (q ? 0.55 + 0.45 * Math.min(1, Math.ceil(q.kvar / 0.7) / 3) : 1) - blas[i]) * Math.min(1, dt * 9);
      if (blas[i] < 0.02) return;
      hundar[i].f.gap.getWorldPosition(mun);
      const ut = 0.16 + blas[i];
      tuggar.satt(mun.x + Math.sin(h.vinkel) * ut, mun.y - 0.02, mun.z + Math.cos(h.vinkel) * ut, [0, 0, 0], blas[i]);
    });
    for (const s of alla) s.klar();
    rep.klar();
    slang.klar();
  };
}
