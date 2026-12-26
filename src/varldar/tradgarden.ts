import { INST } from '../installningar';
import { SPRIDAREN, spridare, tradgardens } from '../regler/spridaren';
import { tomBana, type Godis, type Mal, type Moment } from '../regler/bana';
import type { Varld } from '../regler/varld';
import { blomvag, bo, BREDD, fyndkropp, hack, HYLLA, hylla, knuffa, mark, over, rad, rundel, vid, type H } from './delar';

/**
 * Värld 1: Trädgården. Den ena öppnar, den andra håller kvar.
 * Allt ligger längs -z. Vattnet mellan markbitarna är för brett att hoppa över.
 */
/** En låg sten, en glipa och en hög sten. Först när krukan står i glipan går det att ta sig upp. */
const TRAPPA = { z: -154.5, lag: -5.4, kruka: -8, hog: -10.9 };
/** Snigeln sitter i öppningen i häcken. Skalet hör hemma vid foten av muren, där det blir ett trappsteg upp. Bakom muren sluttar marken ner igen. */
const SNIGEL = { x: 0, z: -62, plats: [0, -67.95] as [number, number], topp: 1.1 }, MUR = { topp: 2.15, fram: -69.4, bak: -70.8, slut: -74.4 };
/** Stentornet i slutet, och gungbrädan som kastar upp en hund på det. */
const TORN = { x: 12.3, z: -322, topp: 3.2 }, GUNGA = { id: 'gunga', x: 7.2, z: TORN.z, l: 2.5, b: 1.5, hojd: 0.62, sida: 1, till: [TORN.x, TORN.topp, TORN.z] as [number, number, number] } as const;
/** Där husses handske ligger. */
const HANDSKEN = { x: 0, z: -330 };

/** Benen över vattnet, i en slalom som båda måste luta sig för. */
const BATBEN = [[-3.2, -120.9], [-3.2, -122.4], [3.2, -126.6], [3.2, -128.1], [0, -131.4]] as const;

// ---------- Godis: 85, runt 21 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const godis: Godis[] = [
  // 1. Gräsdjungeln
  vid(0, 0, 0.7, -3), vid(0, 1.4, 0.7, -6), vid(0, -1, 0.7, -12), vid(0, -0.5, 1, -17.5), vid(0, 0.5, 1, -20.9), vid(0, 1, 0.7, -26.6),
  vid(0, 1.3, 1.6, -41.4), vid(0, -1.3, 1.6, -44.6), vid(0, -1, 0.7, -54), vid(0, 0, MUR.topp + 0.7, -70.1),
  vid(0, 10, HYLLA[0] + 0.7, -7), vid(0, 10, HYLLA[1] + 0.7, -10.2), vid(0, -11, 0.7, -9), ...[-1, 0, 1].map((i) => vid(0, 10.5 + i, 0.7, -57 - Math.abs(i) * 0.5)), vid(0, -10, HYLLA[0] + 0.7, -55), vid(0, -10.4, HYLLA[1] + 0.7, -58.1),
  vid(0, 12, 0.7, -27), vid(0, -6.4, 0.7, -56.4, { jord: true }), vid(0, 4.5, 0.7, -12, { jord: true }),
  // 2. Grönsakslandet
  vid(1, 0, 1.55, -73), vid(1, 0.9, 1, -80), vid(1, 0.9, 1, -86), vid(1, 2, 0.7, -92), vid(1, 0, 0.7, -96, { egen: true }), vid(1, 2, 0.7, -103),
  // Slalom för båten. Den som lutar sig ensam hinner bara till den ena sidan.
  ...BATBEN.map(([x, z]) => vid(1, x, 1, z)), vid(1, 1, 0.7, -146),
  ...[-1, 0, 1].map((i) => vid(1, -10.5 + i, 0.7, -93 - Math.abs(i) * 0.5)), vid(1, 10.3, 3.1, -104.7), vid(1, 10.3, HYLLA[1] + 0.7, -107.6), vid(1, 10.9, 2.35, -143.7), vid(1, 12, 3.2, -146.6),
  vid(1, 9, 0.7, -97.2, { jord: true }), vid(1, -8, 0.7, -141.5, { under: 'sten' }), vid(1, 7.8, 0.7, -76.3, { jord: true }),
  // 3. Vattenkannan
  // Bågen över hoppsvampen visar vägen. En ensam hund når det första benet, tillsammans når de resten och kommer över gräset.
  vid(2, -2, 0.7, -151), vid(2, 0, 2.9, -157.6), vid(2, 0, 5.5, -159.2), vid(2, 0, 6.9, -161), vid(2, -5, 0.7, -164), vid(2, 5, 0.7, -164), vid(2, -2.6, 1.8, -173.5), vid(2, 0, 2.85, -176.6), vid(2, 2.6, 3.9, -180.1), ...rad(2, 2, -184.5, -188, (i) => i * 2 - 1, 4.9),
  vid(2, TRAPPA.lag, 1.7, TRAPPA.z), vid(2, TRAPPA.hog, 3.7, TRAPPA.z), vid(2, 9, 4.9, -186), vid(2, -9, 4.9, -186), vid(2, 11, HYLLA[0] + 0.7, -172), vid(2, 11, HYLLA[1] + 0.7, -175.2),
  vid(2, -11, 0.7, -181.2), vid(2, 9.5, 0.7, -159, { jord: true }), vid(2, -10, 0.7, -166), vid(2, 12, 4.9, -196),
  // 4. Humlan: i luften och där den landar
  vid(3, -4, 7, -212), vid(3, -2, 6.5, -219), vid(3, 2, 7, -233), vid(3, 4.5, 8, -240), vid(3, -3, 10, -254), vid(3, 4, 5.8, -268), vid(3, 2, 9, -275), vid(3, 0, 11, -282), vid(3, -1, 0.7, -321),
  vid(3, 6, 10, -219), vid(3, -6, 11, -233), vid(3, 5, 6, -254), vid(3, -5, 6, -275), vid(3, 10.6, 5.2, TORN.z), vid(3, TORN.x, TORN.topp + 0.7, TORN.z), ...[-1, 1].map((i) => vid(3, -10.5 + i * 0.8, 0.7, -326)),
  vid(3, -12, 0.7, -333), vid(3, 7, 0.7, -337), vid(3, 8.5, 0.7, -331, { jord: true }), vid(3, -5, 0.7, -336.5, { jord: true }),
];

/** Benet som myrorna bär på. */
const MYRBENET = godis.findIndex((g) => g.egen);
/** Godiset som bara den som kastas från gungbrädan når. */
const ITORNET = godis.flatMap((g, n) => (g.scen === 3 && g.z === TORN.z ? [n] : []));

// ---------- Momenten i ordning ----------
/** Hoppsvampen, och gräset som är för högt för att ta sig över på något annat sätt. */
/** Ormbunken som rankan med blommorna växer från, och rankans lösa ände. Kåda tar den i munnen och backar. */
const ORMBUNKEN: [number, number] = [-2.4, -76.4], RANKAN: [number, number] = [-4.5, -76.1];
const SVAMP = { x: 0, z: -157.6 }, GRASMUR = -160.8;
/** Hundarnas var sin platta vid vattenkannan. */
const PLATTOR = [{ x: -8.7, z: -169.6, r: 1.35, vem: 'liten' }, { x: -5.3, z: -170.6, r: 1.55, vem: 'stor' }] as const;
const moment: Moment[] = [
  { ...blomvag('blommorna', 0, -15, -24, ['a1', 'a2'], 6) },
  { id: 'droppen', scen: 0, z: -29, klar: (v) => v.tung('droppe').klar, skall: () => ({ x: 4, z: -27.5 }), klibb: (v, i) => knuffa(v, i, 'droppe') },
  { ...blomvag('bagen', 0, -36, -50, ['b1', 'b2', 'b3', 'b4'], 7) },
  (() => {
    // Först upp på skalet, sedan upp på muren och till sist ner för slänten på andra sidan, en i taget.
    const upp = (v: Varld, i: H, sida: number): Mal => {
      const h = v.hundar[i], van = v.hundar[i ? 0 : 1], [x, z] = SNIGEL.plats, pa = (q: { y: number; z: number }) => q.y > SNIGEL.topp - 0.2 && q.z > MUR.fram;
      // Är den redan över bäcken kommer den inte tillbaka. Då väntar den där på vännen, som har stannat eller gått tillbaka.
      if (h.z < -87.6) return { x: h.x, z: h.z };
      if (h.y > MUR.topp - 0.3 || h.z < MUR.bak) return { x: sida * 1.5, z: MUR.slut - 1 };
      if (pa(h)) return { x, z: MUR.bak + 0.5, nara: 0.2 };
      if (pa(van)) return { x: x + sida * 1.4, z: z + 3 };
      return Math.abs(h.x - x) > 0.5 && h.z < z + 2.6 ? { x: x + Math.sign(h.x - x) * 0.3, z: z + 2.8, nara: 0.15 } : { x, z, nara: 0.3 };
    };
    return {
      id: 'snigeln', scen: 0, z: SNIGEL.z, klar: (v: Varld) => over(v, MUR.slut + 1.2),
      // Med ett skutt från Echos huvud kommer Kåda över skalet, men tillbaka är det för högt. Hon behövs på andra sidan, för att putta.
      fel: (v: Varld, i: H) => { const q = v.tung('snigel'), h = v.hundar[i]; return v.typer[i].storlek === 'stor' && q.z > SNIGEL.z - 3 && h.z < q.z - 0.6; },
      skall: (v: Varld, i: H): Mal => {
        const q = v.tung('snigel'), s = q.snigel!;
        if (s.sjunk >= 1) return upp(v, i, 1);
        // Har den hoppat över skalet via Kådas huvud går det lika bra att skälla från andra sidan.
        const bak = v.hundar[i].z < q.z - 0.6 && q.z > SNIGEL.z - 3;
        if (bak) return s.radd ? { x: q.x + 4.5, z: SNIGEL.z - 2.4 } : { x: q.x + 2.6, z: q.z - 3, nara: 1, gor: 'skall' };
        // Skäll när snigeln är ute. Är den inne i skalet är det bara att hålla sig ur vägen.
        return s.radd ? { x: Math.min(11, q.x + 4), z: Math.max(q.z, SNIGEL.z) + 2.6 } : { x: Math.min(11, q.x + 3), z: q.z + 4.4, nara: 1.2, gor: 'skall' };
      },
      klibb: (v: Varld, i: H): Mal => {
        const q = v.tung('snigel'), s = q.snigel!;
        if (s.sjunk >= 1) return upp(v, i, -1);
        return q.last || s.redo ? knuffa(v, i, 'snigel') : { x: q.x - 0.9, z: q.z + 2.9, nara: 0.5 };
      },
    };
  })(),
  {
    id: 'tulpanen', scen: 0, z: -29, x: -9, extra: true, klar: (v) => v.ben.has(0),
    skall: (v) => (v.blomma('tulpan').haller ? { x: -9, z: -27.8, nara: 0.2 } : v.hundar[v.med('klibb')].hallerFormaga ? { x: -7.4, z: -26, gor: 'skall', nara: 1 } : { x: -7.4, z: -26 }),
    klibb: () => ({ x: -10.8, z: -26.8, gor: 'hall', nara: 1 }),
  },
  {
    id: 'artskidan', scen: 1, z: -78, klar: (v) => v.tung('arta').klar,
    skall: (v, i) => {
      const h = v.hundar[i], b = v.blomma('c1');
      // Framme hos grodan: skäll på den, så välter den ärtskidan.
      if (h.z < -87.6) return v.tung('arta').grodTid === null ? { x: 5.6, z: -92.4, gor: 'skall', nara: 1.5 } : { x: 1.4, z: -90.8 };
      // Bredvid blommorna är det vatten mellan stranden och den första. Gå dit längs stranden, annars står hunden och trampar vid kanten.
      if (h.z > -79.5 && Math.abs(h.x - b.b.x) > b.b.r + 1 && b.haller) return { x: b.b.x, z: -77.1, nara: 0.4 };
      if (h.z < -78) { const n = ['c1', 'c2', 'c3'].map((q) => v.blomma(q)).find((q) => h.z > q.b.z + 0.5); return n ? { x: n.b.x + n.dx, z: n.b.z, nara: 0.4 } : { x: 0, z: -90 }; }
      return b.haller ? { x: b.b.x + b.dx, z: -80, nara: 0.4 } : { x: 0.3, z: -77 };
    },
    klibb: () => ({ x: RANKAN[0] - 0.4, z: RANKAN[1], gor: 'hall', nara: 0.5 }),
  },
  {
    // Myrorna bär på ett ben. Skallet får dem att tappa det, och sedan är det bara att ta det.
    id: 'myrorna', scen: 1, z: -96, extra: true, klar: (v) => v.godis.has(MYRBENET),
    skall: (v) => { const m = spridare(v).myror!; return m.tappat < 0 ? { x: m.ben[0], z: m.ben[2], gor: 'skall', nara: 3.6 } : { x: m.ben[0], z: m.ben[2], nara: 0.3 }; },
    klibb: () => null,
  },
  (() => {
    // Den som är över väntar på andra sidan i stället för att springa tillbaka.
    const vidare = (x: number, z: number) => (v: Varld, i: H): Mal => { const h = v.hundar[i]; return h.z < -89 ? { x, z } : h.z > -78.8 && Math.abs(h.x - 4) > 0.8 ? { x: 4, z: -77 } : { x: 4, z: -90 }; };
    return { id: 'over-bron', scen: 1, z: -84, direkt: true, klar: (v: Varld) => over(v, -88.6), skall: vidare(1.4, -90.8), klibb: vidare(2.8, -92.6) };
  })(),
  {
    id: 'porten', scen: 1, z: -100, klar: (v) => v.portar[0].last,
    skall: (v, i) => { const h = v.hundar[i]; return h.z > -98 && Math.abs(h.x + 5) > 0.3 ? { x: -5, z: -98, nara: 0.25 } : h.z > -101.5 ? { x: -5, z: -102.2, nara: 0.4 } : { x: -1, z: -105 }; },
    klibb: (v, i) => (v.portar[0].oppen || v.hundar[i].z < -99 ? { x: 4, z: -103.5 } : { x: 4, z: -98 }),
  },
  { id: 'krukan', scen: 1, z: -109, klar: (v) => v.tung('kruka').klar, skall: () => ({ x: -3.5, z: -112 }), klibb: (v, i) => knuffa(v, i, 'kruka') },
  (() => {
    // Så fort båten ligger i hoppar datorns hund ombord. När båda är på åker den av sig själv.
    const ombord = (sida: number) => (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.ombord) return null;
      if (v.tung('kruka').over >= 1) return { x: sida, z: -138 };
      return h.y < 0.12 && Math.abs(h.x) > 0.9 ? { x: sida * 0.55, z: h.z < -113.4 && Math.abs(h.x) > 2 ? -112.4 : -113, nara: 0.3 } : { x: sida * 0.55, z: -116, nara: 0.2 };
    };
    return { id: 'baten', scen: 1, z: -114, direkt: true, klar: (v: Varld) => over(v, -136.4), skall: ombord(-1), klibb: ombord(1) };
  })(),
  (() => {
    // Den stora klämmer åt slangen med sin tyngd. Den lilla springer förbi när det är torrt och vrider av kranen.
    const { z, kran, tass } = SPRIDAREN;
    return {
      id: 'spridaren', scen: 2, z, direkt: true, nara: 14, klar: (v: Varld) => spridare(v).klar,
      skall: (v: Varld, i: H): Mal => {
        const h = v.hundar[i];
        if (h.z < z - INST.spridare.bredd - 0.2) return { x: kran.x - 1.3, z: kran.z + 1, gor: 'skall', nara: 0.5 };
        if (spridare(v).torrt) return { x: -1.7, z: z - 3, nara: 0.4 };
        return { x: -1.7, z: z + 2.7, nara: 0.5 };
      },
      klibb: (): Mal => ({ x: tass.x, z: tass.z, nara: 0.35 }),
    };
  })(),
  (() => {
    // En ensam hund når inte över gräset. Har båda studsat ihop kastar svampen högt för alla efter det.
    const over_ = (sida: number) => (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.z < GRASMUR - 0.9) return null;
      if (!h.paMarken && (h.y > 3.2 || h.vy > 15)) return { x: sida * 1.2, z: GRASMUR - 3.6 };
      return { x: SVAMP.x + sida * 0.45, z: SVAMP.z, nara: 0.15 };
    };
    return { id: 'svampen', scen: 2, z: SVAMP.z, klar: (v: Varld) => over(v, GRASMUR - 0.8), skall: over_(-1), klibb: over_(1) };
  })(),
  (() => {
    // Var och en vattnar sin egen morot från sin egen platta, och den sista gräver de fram tillsammans, var sin halva.
    const min = (vem: 'liten' | 'stor', sida: number) => (v: Varld, i: H): Mal => {
      const p = PLATTOR.find((q) => q.vem === vem)!, van = v.hundar[v.typer[0].storlek === vem ? 1 : 0], egen = v.morotter.find((q) => q.m.hur === vem)!, sist = v.morotter.find((q) => q.m.hur === 'grav')!;
      // Står vännen på plattan händer ingenting, så då är det bara att vänta bredvid.
      if (egen.vuxen < 1) return Math.hypot(van.x - p.x, van.z - p.z) < p.r + 0.3 ? { x: p.x + sida * 2.4, z: p.z + 1.2 } : { x: p.x, z: p.z, nara: 0.4 };
      if (sist.vuxen >= 1) return { x: -2.6, z: -167.6 };
      return { x: sist.m.x + sida * 1.05, z: sist.m.z + 1.42, gor: sist.tag[i] < INST.handling.morotTag ? 'skall' : undefined, nara: 0.28 };
    };
    return { id: 'morotterna', scen: 2, z: -169, klar: (v: Varld) => v.morotter.every((m) => m.vuxen >= 1), skall: min('liten', -1), klibb: min('stor', 1) };
  })(),
  (() => {
    const upp = (v: Varld, i: H): Mal | null => {
      const h = v.hundar[i];
      if (h.y > 4 && h.z < -183.3) return null;
      const steg: [number, number, number][] = [[-2.6, -173.5, 1.04], [0, -176.6, 2.08], [2.6, -180.1, 3.13]];
      const n = steg.findIndex(([, , t]) => h.y < t - 0.2);
      if (n === 0 && h.z < -172.5 && Math.hypot(h.x + 2.6, h.z + 173.5) > 2.2) return { x: -5, z: -170.5 }; // nere på marken bakom: gå runt
      if (n === 0) return h.z > -170 && Math.abs(h.x + 2.6) > 1 ? { x: -2.6, z: -170.5, nara: 0.5 } : { x: -2.6, z: -173.5, nara: 0.3 };
      return n < 0 ? { x: 2.6, z: -185 } : { x: steg[n][0], z: steg[n][1], nara: 0.3 };
    };
    return { id: 'trappan', scen: 2, z: -176, klar: (v: Varld) => v.hundar.every((h) => (h.y > 4 && h.z < -183.3) || h.ombord) || v.humla.framme || v.humla.flyger, skall: upp, klibb: upp };
  })(),
  {
    id: 'tunga-krukan', scen: 2, z: -167, x: 10.5, extra: true, klar: (v) => v.ben.has(1),
    skall: (v, i) => (v.tung('kruka2').klar ? { x: 10.5, z: -167 } : knuffa(v, i, 'kruka2', -0.7)),
    klibb: (v, i) => (v.tung('kruka2').klar ? { x: 10.5, z: -167 } : knuffa(v, i, 'kruka2', 0.7)),
  },
  {
    // Så länge det sprutar kommer ingen fram med krukan, så då är den inget att göra.
    id: 'krukan-pa-plats', scen: 2, z: -147, x: TRAPPA.kruka, extra: true, klar: (v) => v.tung('sten').last || !spridare(v).klar,
    skall: () => null, klibb: (v, i) => knuffa(v, i, 'sten'),
  },
  (() => {
    // Den ena ställer sig på änden bredvid tornet, den andra hoppar ner på den som är uppe. Har spelaren valt ände tar datorn den andra.
    const gunga = (egen: -1 | 1) => (v: Varld, i: H): Mal | null => {
      // Den som flyger rakt upp kommer ner på samma ände igen, så den räknas som upptagen hela tiden.
      const q = v.vippor[0], jag = v.hundar[i], van = v.hundar[i ? 0 : 1], ovanfor = Math.abs(q.del(van.x)) < 1.2 && Math.abs(van.z - GUNGA.z) < 1.2;
      const sida = ovanfor && Math.sign(van.x - GUNGA.x) === egen ? -egen : egen, x = GUNGA.x + sida * (GUNGA.l - 0.45);
      if (jag.y > 2) return null;
      if (q.sida(jag) === sida) return { x, z: GUNGA.z, nara: 0.25 };
      return Math.abs(jag.x - x) > 0.45 && jag.z < GUNGA.z + 2.6 ? { x, z: GUNGA.z + 2.8, nara: 0.4 } : { x, z: GUNGA.z, nara: 0.2 };
    };
    return { id: 'gungbradan', scen: 3, z: GUNGA.z, x: GUNGA.x, extra: true, klar: (v: Varld) => ITORNET.every((n) => v.godis.has(n)), skall: gunga(1), klibb: gunga(-1) };
  })(),
  { id: 'ombord', scen: 3, z: -194, klar: (v) => v.humla.flyger || v.humla.framme, skall: () => ({ x: 0, z: -194, nara: 0.1 }), klibb: () => ({ x: 0, z: -194, nara: 0.1 }) },
  // Under flygningen styr kompisen mot nästa öppning, se kompis.ts.
  { id: 'flygningen', scen: 3, z: -252, klar: (v) => v.humla.framme, skall: () => null, klibb: () => null },
  { id: 'handsken', scen: 3, z: -330, klar: (v) => v.sakHittad, skall: () => ({ x: -1.6, z: -328.5 }), klibb: () => ({ x: 1.6, z: -328.5 }) },
  { id: 'ylet', scen: 3, z: -330, klar: (v) => v.klar, skall: () => ({ x: -1.6, z: -328.5, gor: 'skall', nara: 2.5 }), klibb: () => ({ x: 1.6, z: -328.5, gor: 'skall', nara: 2.5 }) },
];

export const tradgarden = tomBana({
  id: 'tradgarden', egna: tradgardens, namn: 'Trädgården', nr: 'Kapitel 1', nasta: { nr: 'Kapitel 2', namn: 'Traktoråkern' }, bredd: BREDD, zMin: -340.4, zMax: 10,
  scener: ['Gräsdjungeln', 'Grönsakslandet', 'Vattenkannan', 'Humlan'],
  block: [
    // Hörnen är olika mycket rundade, så att ingen ö har samma form som den före.
    mark(11, -15, 0, [4, 1.5, 0, 0]), mark(-24, -36, 0, [2.6, 4, 1.6, 2.4]), mark(-50, -78, 0, [0, 2, 3, 2.2]), mark(-88, -114, 0, [4, 3, 3.4, 1.6]), mark(-136, -183, 0, [0, 0, 1.8, 3.6]), mark(-183, -198, 4.2, [4.2, 1.5, 0, 0]), mark(-312, -347, 0, [0, 0, 3, 4]),
    ...hack(-30, [-1.7, 1.7]), ...hack(SNIGEL.z, [-1.7, 1.7]),
    // Den gamla stenmuren, och slänten bakom den.
    { x: 0, topp: MUR.topp, z: (MUR.fram + MUR.bak) / 2, b: BREDD, h: MUR.topp + 0.5, d: MUR.fram - MUR.bak, typ: 'hylla', form: 'stenmur' }, { x: 0, topp: MUR.topp, slutt: 0, z: (MUR.bak + MUR.slut) / 2, b: BREDD, h: MUR.topp + 0.5, d: MUR.bak - MUR.slut, typ: 'hylla', form: 'slant' },
    ...hack(-100, [-5.6, -4.4], [2.5, 5.5]), { x: -5, topp: 5, z: -100, b: 1.2, h: 5.5, d: 1, typ: 'hal' }, ...hack(GRASMUR),
    hylla(10, -7, HYLLA[0]), hylla(10, -10.2, HYLLA[1]), rundel(-10, -55, HYLLA[0], 3, 'stubbe'), rundel(-10.4, -58.1, HYLLA[1], 3, 'stubbe'),
    // Upp på den här platån når man bara från svampen, och upp på den höga stenen vid krukan bara från krukan.
    hylla(10.3, -107.5, HYLLA[1], 4.2, 3.4), rundel(TRAPPA.lag, TRAPPA.z, 1, 2.4, 'sten'), hylla(TRAPPA.hog, TRAPPA.z, 3, 3, 3.2),
    rundel(12.1, -140.8, 0.85, 2.3, 'sten'), rundel(10.9, -143.7, 1.7, 2.6, 'sten'), rundel(12, -146.6, 2.55, 2.8, 'sten'),
    hylla(11, -172, HYLLA[0]), hylla(11, -175.2, HYLLA[1]), rundel(TORN.x, TORN.z, TORN.topp, 2.7, 'torn'),
    ...bo(10.5, -57), ...bo(-10.5, -93), ...bo(-10.5, -326),
  ],
  blommor: [
    { id: 'a1', x: -0.5, y: 0.1, z: -17.5, r: 1.05, tid: 6 }, { id: 'a2', x: 0.5, y: 0.1, z: -20.9, r: 1.05, tid: 6, vackare: 'klibb' },
    { id: 'b1', x: -0.9, y: 0.2, z: -38.3, r: 1.05, tid: 7 }, { id: 'b2', x: 1.3, y: 0.7, z: -41.4, r: 1.05, tid: 7, vackare: 'klibb' }, { id: 'b3', x: -1.3, y: 0.7, z: -44.6, r: 1.05, tid: 7 }, { id: 'b4', x: 0.6, y: 0.2, z: -47.7, r: 1.05, tid: 7, vackare: 'klibb' },
    { id: 'c1', x: 0.9, y: 0.1, z: -80, r: 1, tid: 1, rot: 'rot', vackare: 'klibb' }, { id: 'c2', x: -0.9, y: 0.1, z: -83, r: 1, tid: 1, rot: 'rot', vackare: 'klibb' }, { id: 'c3', x: 0.9, y: 0.1, z: -86, r: 1, tid: 1, rot: 'rot', vackare: 'klibb' },
    { id: 'tulpan', x: -9, y: 0, z: -27.8, r: 0.9, tid: 1, tulpan: true },
  ],
  rotter: [{ id: 'rot', x: RANKAN[0], z: RANKAN[1], r: -4.2, mun: ORMBUNKEN }],
  tunga: [
    { id: 'droppe', x: 0, z: -30, r: 1.4, h: 2.6, till: [0, -32.6], behov: 'stor', blir: 'kvar', utseende: 'sten', fri: true, sluttar: 5.5 },
    { id: 'snigel', x: SNIGEL.x, z: SNIGEL.z, r: 1.4, h: 2.6, till: [0, -64.6], plats: SNIGEL.plats, behov: 'stor', blir: 'kvar', utseende: 'snigel', fri: true, snigel: { huvud: [1.35, 1.6], topp: SNIGEL.topp } },
    { id: 'arta', x: 4, z: -89.2, r: 0.7, h: 2, till: [4, -89.2], behov: 'skall', blir: 'bro', utseende: 'arta', groda: [[7.8, 0, -91.6], [6.5, 0.5, -90.4], [5.2, 0, -90]], bro: { x: 4, topp: 0.15, z: -83, b: 2.6, h: 0.5, d: 11, typ: 'bro' } },
    { id: 'kruka', x: 0, z: -109, r: 1.4, h: 2, till: [0, -116], behov: 'stor', blir: 'sten', utseende: 'bat', farja: [0, -134], glid: 2.6 },
    { id: 'sten', x: TRAPPA.kruka, z: -141.5, r: 1.1, h: 2, till: [-10.4, -141.5], plats: [TRAPPA.kruka, TRAPPA.z], behov: 'stor', blir: 'kvar', utseende: 'kruka', valfri: true, fri: true },
    { id: 'kruka2', x: 10.5, z: -167, r: 1.5, h: 2.6, till: [7.6, -167.8], behov: 'bada', blir: 'kvar', utseende: 'kruka', valfri: true, fri: true },
  ],
  vippor: [GUNGA],
  portar: [{ knapp: { x: -1, z: -105, r: 1.6, vem: 'skall' }, block: { x: 4, topp: 5, z: -100, b: 3, h: 5.5, d: 0.8, typ: 'port' } }],
  kanna: {
    x: -9.7, z: -175.4, r: 2.1, plattor: [...PLATTOR],
    morotter: [{ x: -2.6, z: -173.5, r: 1.4, topp: 1.04, hur: 'liten' }, { x: 0, z: -176.6, r: 1.4, topp: 2.08, hur: 'stor' }, { x: 2.6, z: -180.1, r: 1.4, topp: 3.13, hur: 'grav' }],
  },
  humla: {
    x: 0, y: 4.6, z: -194, slut: -316, bredd: 9, yMin: 4.6, yMax: 13,
    hinder: [
      { z: -212, x: -4, y: 7, rx: 2, ry: 99, typ: 'solros' }, { z: -226, x: 0, y: 6.4, rx: 99, ry: 1.5, typ: 'ranka' }, { z: -240, x: 4.5, y: 8, rx: 2, ry: 99, typ: 'solros' },
      { z: -254, x: -3, y: 10, rx: 1.9, ry: 1.7, typ: 'tunnel' }, { z: -268, x: 4, y: 6, rx: 1.8, ry: 1.6, typ: 'tunnel' }, { z: -282, x: 0, y: 11, rx: 99, ry: 1.5, typ: 'ranka' }, { z: -296, x: -2, y: 8, rx: 1.7, ry: 1.5, typ: 'tunnel' },
    ],
  },
  godis,
  ben: [{ x: -9, y: 0.8, z: -27.8, i: 'tulpan' }, { x: 10.5, y: 0.7, z: -167, under: 'kruka2' }, { x: -2, y: 8, z: -296 }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -26, scen: 0 }, { x: 2.5, y: 0, z: -53, scen: 0 }, { x: -2.5, y: 0, z: -91, scen: 1 }, { x: 2.5, y: 0, z: -139, scen: 2 }, { x: 2.5, y: 0, z: -319, scen: 3 },
  ],
  hyss: [{ typ: 'svamp', x: -6, z: -7, r: 1.2 }, { typ: 'pol', x: -9, z: -1.5, r: 2.2 }, { typ: 'groda', x: 7.8, z: -91.6, r: 1 }, { typ: 'svamp', x: 10.3, z: -103.8, r: 1.2 }, { typ: 'pol', x: 7, z: -151.5, r: 2.4 }, { typ: 'groda', x: -7, z: -321, r: 1 }, { typ: 'svamp', ...SVAMP, r: 1.5, hopp: [2.4, 6.2] }],
  sak: HANDSKEN, runda: [...fyndkropp('handske', HANDSKEN), { x: 6.5, z: -90.4, r: 0.66, h: 0.5, typ: 'kropp' }, { x: ORMBUNKEN[0], z: ORMBUNKEN[1], r: 0.26, h: 1.3, typ: 'kropp' }], staket: -340.8,
  moment,
});
