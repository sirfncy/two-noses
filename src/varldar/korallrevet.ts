import { INST } from '../installningar';
import { tomBana, type Bana, type Block, type Godis, type Moment } from '../regler/bana';
import { havet, havsregler } from '../regler/havet';
import { KLOCKNER, SNORET, type Havsplan } from '../regler/revet';
import type { Drakplan } from '../regler/draken';
import type { Forsplan } from '../regler/forsen';
import { ryggen, type Rockaplan } from '../regler/rockan';
import type { Kittlig, Rymling, Snacka, Snackplats, Tung } from '../regler/snackorna';
import { VRAK, type Ubatsplan } from '../regler/vraket';
import { forbiKroken, type HavsMal } from '../regler/simhund';
import type { H2, Krok } from '../regler/simning';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, mark, over, vid } from './delar';
import { buketter, revhojd, sidkroppar, vallen, vallkroppar, type Bukett, type Sidor, type Vall } from './revvallar';

/**
 * Kapitel 4: Korallrevet. Hundarna sitter ihop i en luftslang och simmar som ett lag.
 * Dyket där slangen lyfter och drar, korallporten med de tre pärlorna, manetfältet, strömmen och jätterockan, och till sist hajens ravin och ubåten i vraket.
 */

/** En fristående sten, en bred bordskorall eller en bukett koraller. slag är hur den ser ut. */
export interface Rev extends Block { slag: 'sten' | 'bord' | 'bukett' }
const sten = (x: number, z: number, topp: number, r: number, slag: Rev['slag'] = 'sten'): Rev => ({ x, topp, z, b: r * 2, h: topp + 0.6, d: r * 2, typ: 'hylla', rund: true, slag });
/** Ingen sten är helt rund: den har en udde åt ena hållet och en grund vik åt det andra, olika för varje. */
const buktig = (q: Rev, n: number): Rev => { const r = q.b / 2, s = n % 2 ? 1 : -1, bred = r * 1.15; return { ...q, strand: { horn: [r, r, r, r], bukter: [[s > 0 ? 'h' : 'v', q.z + (n % 3 - 1) * r * 0.4, bred, 0.55 + (n % 4) * 0.12], ['fram', q.x + s * r * 0.45, bred, n % 3 === 1 ? 0.75 : 0.3], ['fram', q.x - s * r * 0.4, r * 0.8, -0.35], ['bak', q.x - s * r * 0.3, bred, 0.35 + (n % 3) * 0.2]] } }; };
/** Godis i en båge, som ett simtag. */
const bage = (scen: number, n: number, [x0, y0, z0]: [number, number, number], [x1, y1, z1]: [number, number, number], hojd: number): Godis[] =>
  Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return vid(scen, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * hojd, z0 + (z1 - z0) * f); });

// ---------- Platserna ----------
/** Där murarna, bubblorna och de andra sakerna finns, längs vägen. Bilden och testerna läser samma platser. */
export const PLATS = { mur1: -45, padda: -74, bat: -111.5, port: -156, mur2: -200, kam: -487, ryggar: [-588, -599, -609.5], springa: -622, avsats: { x: 8.4, z: -137.4, r: 3.1, topp: 3.2 } } as const;
/** Halva bredden på kanjonerna genom murarna. */
export const KANJON = 3.6;
/** … genom ryggarna i ravinen, där hajen precis får plats, och i den sista springan, där den inte gör det. */
const GLIPAN = 1.6, SPRINGAN = 1.05;
/** Murarna i ordning. Bakom krönet sluttar de ner som en bank, och där det går en kanjon är den öppen uppåt hela vägen. */
export const VALLAR: readonly Vall[] = [
  vallen('mur1', PLATS.mur1, 7), vallen('padda', PLATS.padda, 7, KANJON), vallen('bat', PLATS.bat, 7, KANJON), vallen('port', PLATS.port, 7.2, KANJON),
  vallen('mur2', PLATS.mur2, 7.2), vallen('kam', PLATS.kam, 9),
  // Nere i ravinen kommer ingen högt upp, så där räcker låga ryggar. Kameran är högre upp, och då får de vara branta även bakom.
  ...PLATS.ryggar.map((z, i) => ({ ...vallen(`rygg${i}`, z, 3.4, GLIPAN, 0.9), knolar: 0.62 })), { ...vallen('springa', PLATS.springa, 6.4, 2.9), knolar: 0.7 },
];
/** Strömmen: rännan genom revet, från mynningen till slutet. `d` är hur många meter in i den. */
const in_ = (d: number) => -219 - d;
export const FORSEN: Forsplan = {
  z0: in_(0), z1: in_(164), ben: 1,
  ringar: [[14, 0], [27, -2.3], [39, 2.5], [53, 2.7], [64, -2.6], [121, 0], [132, -2.7], [143, 2.7], [156, -2.9]].map(([d, x]) => ({ x, z: in_(d) })),
  stenar: [{ x: -0.2, z: in_(46.5), r: 1.1 }, { x: 0.4, z: in_(71), r: 0.95 }],
  delat: { z0: in_(80), z1: in_(114), x: 3.1, fran: in_(83), spak: in_(100), lucka: in_(110) },
  tang: [in_(124), in_(148)],
};
/** Jättekrabban sitter i öppningen till strömmen, som en propp. */
export const KRABBAN = { x: 0, z: FORSEN.z0 + 2.4 };
/** Jätterockan: den vilar efter strömmen, dyker genom valven i dalen, hoppar ur vattnet över kammen och landar framför ravinen. */
export const ROCKAN: Rockaplan = {
  x: 0, z: -399, langd: 128, yta: 24, hopp: [76, 104], sats: 22, valv: [20, 34], rasat: 56,
  godis: [[17, -2.6], [30, 2.6], [44, -2.6], [60, 2.6], [90, 1.15]],
  hojd: [[0, 0.55], [9, 3], [24, 2.4], [40, 2.6], [54, 5], [76, 24], [104, 24], [117, 7], [128, 2.6]],
};
/** Klipporna längs sidorna hela vägen till vraket. I strömmen och i ravinen går de ihop. */
export const SIDOR: Sidor = { fran: 6, till: VRAK.z + 13, ravin: [-535, -626], ranna: [FORSEN.z0, FORSEN.z1], vikar: [] };
/** Hur högt botten är: sanden, och bankerna bakom murarna. */
export const botten = (x: number, z: number) => revhojd(VALLAR, x, z);
/** De tre pärlorna: en som är kittlig, en som är tung och en som rymmer. */
const SNACKOR: Snackplats[] = [
  { id: 'snacka0', slag: 'kittlig', x: -6.6, y: 0, z: -131, vrid: 0.12, r: 0.85 },
  { id: 'snacka1', slag: 'tung', x: 8.2, y: 3.2, z: -137, vrid: -0.45, r: 1.25, hall: { x: 10, z: -135.5 } },
  { id: 'snacka2', slag: 'rymling', x: -4.6, y: 0, z: -146.6, vrid: 0.2, r: 0.72, hage: { x: -4.6, z: -146.6, r: 3 } },
];
/** De tre strömmarna tvärs över vägen, snett mot hundarna. Den första har en stilla ruska, den andra två som svänger och en delad lucka, och den tredje tre som svänger mer. Där trycker vattnet upp luckorna igen om det dröjer, så att alla tre måste tas i ett svep. */
const SNETT = 0.16;
export const DRAKEN: Drakplan = {
  vinkel: SNETT,
  strommar: ([[-25, [{ ut: 5.3, sida: 0.7, vaj: 0.12 }]], [-29.4, [{ ut: 5.3, sida: 1.7, vaj: 0.35 }, { ut: 5.3, sida: -1.7, vaj: 0.35 }]], [-33.8, [{ ut: 5.2, sida: -1.8, vaj: 0.6 }, { ut: 5.2, sida: 1.8, vaj: 0.6 }, { ut: 5.5, sida: 0, vaj: 1.1 }], 7]] as const)
    .map(([z, ruskor, oppnas]) => ({ hal: { x: -8.6, z: z - 8.6 * Math.tan(SNETT) }, sten: { x: -3.4, z: z - 3.4 * Math.tan(SNETT) }, ruskor: [...ruskor], oppnas })),
};
/** En plats i en av strömmarna: så långt nedströms om stenen och så långt åt sidan. */
const iDraken = (nr: number, langs: number, sida: number) => { const { sten: s } = DRAKEN.strommar[nr], c = Math.cos(SNETT), q = Math.sin(SNETT); return { x: s.x + c * langs - q * sida, z: s.z + q * langs + c * sida }; };
const PLAN: Havsplan = {
  spon: [{ x: -0.6, z: -14, h: 3.2, at: 1, godis: 9 }, { x: 3.8, z: -18, h: 3.6, at: 1, godis: 10 }, { x: -3.6, z: -20.4, h: 3.4, at: -1, godis: 11 }],
  drake: DRAKEN,
  propp: { x: 0, z: -38.6, r: 0.6, ring: { x: -4.2, z: -38 }, pelare: { r: 2.7, topp: 6.7, fram: 9.5 } },
  ankare: { x: 0, z: -63.5, till: -67, padda: { x: 0, z: PLATS.padda, r: 3.3 } },
  jatte: { x: -8.4, z: -105.6, r: 1.75, ben: 0, ring: { x: -4.9, z: -105 }, svamp: { x: -10.8, z: -105, h: 0.5 } },
  bat: { x: 0, z: PLATS.bat, ut: 2.4 },
  snackor: SNACKOR,
  // De som bara rapar står runt platsen där rymlingen skuttar.
  lockbeten: [[-9.7, 0, -144.2], [7.4, 0, -149], [-9.3, 0, -150.2], [-1.4, 0, -141.6]],
  port: { x: 0, topp: 9, z: PLATS.port, b: KANJON * 2, h: 9.5, d: 1.6, typ: 'port' },
  skalen: [-1, 1].map((s): Block => ({ x: s * 3.2, topp: 7.4, z: PLATS.port - 1.8, b: 1.4, h: 7.8, d: 3.6, typ: 'port' })),
  maneter: [
    { x: -3.4, y: 1.7, z: -178.5, r: 1.15, kraft: [7.6, 6] }, { x: 3, y: 1.9, z: -182, r: 1.25, kraft: [8.2, 6.4] }, { x: -1.6, y: 1.8, z: -185.9, r: 1.2, kraft: [8.2, 6.4] }, { x: 7.2, y: 2.1, z: -187.1, r: 1.05, kraft: [8.6, 6.8] },
    { x: 0, y: 2.1, z: -194, r: 2.3, kraft: [13.2, 8.6] },
  ],
  // Svampen med bubblan står längst till vänster, så att hela vägen över maneterna syns. Flötet sitter fast på murens krön, med ett rep ner till nätet.
  blas: { svamp: { x: -7.6, z: -176.6, topp: 1.5 }, marke: { x: -9.6, z: -175.4 }, flote: [4.8, 9, -198.2], ner: [2.8, 0.4, -190.2], kant: { z: PLATS.mur2 + 2.8, topp: 7.2 } },
  krabba: KRABBAN,
  fors: FORSEN,
  rocka: ROCKAN,
  // Dungarna ligger om varandra. Från den andra går en lur bort till en tratt bakom hundarna, och till den tredje får den lilla smita ut.
  haj: {
    mynning: -536, start: -576,
    dungar: [{ x: -3.4, z: -544, hall: [-3.9, -545.5], kura: [-2.5, -544.1] }, { x: 3.2, z: -553.5, hall: [2.7, -555], kura: [4.1, -553.6] }, { x: -2.6, z: -563, hall: [-3.1, -564.5], kura: [-1.7, -563.1] }],
    lurar: [
      { dunge: 1, mun: [5, -553.9], tratt: { x: 5.7, y: 1.5, z: -542.5, vrid: -Math.PI / 2 - 0.5 }, ror: [[5, -553.9], [6.5, -552.2], [6.8, -547.5], [6.3, -543.6], [5.7, -542.5]] },
      { dunge: 2, mun: [0.4, -561.1], tratt: { x: -5.9, y: 1.5, z: -550.5, vrid: Math.PI / 2 + 0.5 }, ror: [[0.4, -561.1], [-0.6, -558.9], [-3.4, -557.4], [-6.3, -555.4], [-6.6, -552.4], [-5.9, -550.5]] },
    ],
    hinder: [{ z: PLATS.ryggar[0], halv: GLIPAN, gren: 1 }, { z: PLATS.ryggar[1], halv: GLIPAN, fisk: -1 }, { z: PLATS.ryggar[2], halv: GLIPAN, gren: -1, fisk: 1 }],
    springa: { z: PLATS.springa, halv: SPRINGAN },
  },
  hyss: { blasfiskar: [[-9.8, 2.3, -14], [9.8, 2.4, -128.4], [-9.6, 2.2, -394]], krabbor: [{ x: 2.6, z: -128 }], tang: [{ x: 4.4, z: -61.6 }, { x: -6.4, z: -390 }] },
  murar: VALLAR.map((q) => q.z),
};

/** Ytan, och sandbanken i viken där ubåten lägger till. */
export const YTAN = 24, BANK = { z0: VRAK.z - 24, z1: VRAK.z - 44, topp: 24.4 };
// ---------- Godis: 85 små ben ----------
// Klockorna, ubåten och vägen upp pekar ut sina med numret i listan, så de räknas ut härifrån.
/** Godis nära botten, även på bankerna. */
const nere = (scen: number, x: number, z: number) => vid(scen, x, botten(x, z) + 0.75, z);
/** Mitt i en ring i strömmen. */
const iForsen = (n: number) => vid(2, FORSEN.ringar[n].x, 2, FORSEN.ringar[n].z);
/** På rockans väg, i höjd med hundarna som sitter på den. Högst upp i hoppet når man bara om båda tar sats. */
const paRockan = (scen: number, n: number) => { const [d, x] = ROCKAN.godis[n], hogt = n === 4; return vid(scen, x, ryggen(ROCKAN, d, +hogt) + INST.hav.rocka.rygg + (hogt ? 1.5 : 0.7), ROCKAN.z - d); };
const REVGODIS: Godis[] = [
  // 1. Dyket
  ...bage(0, 6, [-1.4, 0.8, -4.5], [1.2, 0.8, -11.5], 2.4), ...[[0, -1.5], [1, 1.5], [2, 0]].map(([n, sida]) => { const { x, z } = iDraken(n, 3.6, sida); return vid(0, x, 1.7, z); }),
  ...PLAN.spon.map((p) => vid(0, p.x, p.h - 0.5, p.z, { egen: true })),
  ...[3, 6.4].map((y) => vid(0, 0, y, PLAN.propp!.z - 0.4)), vid(0, 0, 8.4, -44.6), nere(0, 9.4, -28), nere(0, 0, -75.4),
  nere(0, -10.2, -8.5), nere(0, 9.2, -36.4), nere(0, 8.6, -62.5),
  // 2. Korallporten: uppför terrasserna, ett simtag till bordet där den andra snäckan står, och ett till hem igen.
  ...[[-3.6, 1.8, -97.2], [4.6, 2, -96.4], [8.2, 3.2, -98.4], [4.2, 3.8, -102.6]].map(([x, y, z]) => vid(1, x, y, z)), ...[-1.8, 1.8].map((x) => nere(1, x, -117)),
  ...bage(1, 4, [-3.6, 0.8, -132.4], [4.4, 3.6, -136], 1.7), vid(1, 10.2, 3.9, -139), ...bage(1, 3, [5.2, 1.6, -141], [1.8, 1, -143.4], 2), nere(1, 0, -152.6), nere(1, 0, -161),
  nere(1, -10, -94), nere(1, 10.4, -107), nere(1, -10.2, -127.8), nere(1, 9.8, -148.4),
  // 3. Manetfältet: ett där varje studs är som högst, två över muren, och resten i strömmen och på rockans väg.
  nere(2, 0, -174.3), ...PLAN.maneter.slice(0, 4).map((m) => vid(2, m.x, 5, m.z - 2.2)), vid(2, 0, 7.4, -197), vid(2, 0, 8.4, -200.4),
  // I strömmen sitter de mitt i ringarna, ett i var sin väg där den delar sig, och resten på väg dit och därifrån.
  ...[0, 1, 2].map((n) => iForsen(n)), ...[3, 4, 7].map((n) => iForsen(n)), ...[-1, 1].map((s) => vid(2, s * 3.8, 2, FORSEN.delat.spak + 6)), paRockan(2, 0), paRockan(2, 1),
  nere(2, 10.6, -391.6), nere(2, -10.4, -189.5), nere(2, -10.2, -402.4),
];
/** Ravinen: tre mitt emellan dungarna, där hajen kan se den som tar dem, och tre på jaktens väg. Sedan ett högst upp i rockans hopp, två på dess väg och resten på sandbanken. */
const SISTAGODIS: Godis[] = [
  ...[[1.2, -540], [-0.4, -549.4], [0.6, -558.6], [0, -582], [0, -593.5], [0, -604.2]].map(([x, z]) => nere(3, x, z)),
  paRockan(3, 4), vid(3, -3.6, BANK.topp + 0.7, BANK.z0 - 8.6), paRockan(3, 2), paRockan(3, 3), vid(3, 7.4, BANK.topp + 0.6, BANK.z0 - 15.4),
];

/** Numret på det första godiset i vraket. */
const FORSTA = REVGODIS.length + SISTAGODIS.length;
const I_VRAKET: [u: number, v: number][] = [[-10, 4.1], [-6, 3], [3.4, 2.3], [8.4, 2.2], [12.6, 4], [12.6, 8], [5, 8.6], [-0.6, 9.6], [-2.8, 7.7], [-9.2, 9.5]];
const bortom = (lista: [x: number, y: number, fran: number][]): [x: number, y: number, z: number][] => lista.map(([x, y, fran]) => [x, y, VRAK.z - fran]);
/** På vägen upp: varannat får den stora styra till, och varannat ligger i en manet som den lilla ska lysa på. */
const PA_VAGEN = bortom([[-12.6, 15.2, 3.8], [-16.5, 17.4, 7], [-3.2, 19.2, 11.5], [-0.4, 21.8, 14.2]]);
/** Lyktmaneter utan godis, så att den lilla har något att tända hela vägen upp. */
const LYKTOR = bortom([[-6.6, 14, 4.2], [-4.6, 17, 9], [-9.8, 21.6, 13.2], [4.4, 21, 15], [-2.4, 22.3, 18]]);
export const UBATEN: Ubatsplan & { z: number } = {
  z: VRAK.z + 3, start: { u: -10.6, v: 1.8 }, ombord: [[-7.7, VRAK.z + 3], [-12.9, VRAK.z + 3]], yta: YTAN - 0.25, strand: { x: 0, z: BANK.z0 + 4.8, topp: BANK.topp, land: BANK.z0 - 1.6 }, ben: 2,
  godis: I_VRAKET.map(([u, v], i) => ({ n: FORSTA + i, u, v })), luftgodis: [...PA_VAGEN.map(([x, y, z], i) => ({ n: FORSTA + I_VRAKET.length + i, x, y, z, lykta: i % 2 === 1 })), ...LYKTOR.map(([x, y, z]) => ({ n: -1, x, y, z, lykta: true }))],
};

// ---------- Momenten ----------
const dra = (krok: (v: Varld) => Krok) => (v: Varld, i: H2): HavsMal => {
  const k = krok(v), { simning } = havet(v)!, h = v.hundar[i];
  if (simning.krok !== k) return forbiKroken(v, i, k);
  // Slangen ligger runt den. Håll dig på din sida och dra. Den som har kommit längst fram tar det lugnare, annars dras den andra bakåt genom slangen.
  const s = Math.sign(h.x - k.x) || (i ? 1 : -1), fore = v.hundar[i ? 0 : 1].z - h.z;
  return { x: h.x, z: h.z, drag: [Math.max(-0.25, Math.min(0.25, (k.x + s * 1.3 - h.x) * 0.5)), -1 + Math.max(0, Math.min(0.5, fore * 0.8))] };
};
const revet = (v: Varld) => havet(v)!.revet;
/** Är båda förbi muren är det som skulle öppna den löst, hur de än kom dit. Annars skulle de skickas tillbaka till ett pussel som de inte längre når. */
const FORBI = { mur1: PLATS.mur1 - 3.4, padda: PLATS.padda - 3.4, bat: PLATS.bat - 2.4, port: PLATS.port - 3, mur2: PLATS.mur2 - 3.2, springa: PLATS.springa - 3 };
/** Stå kvar och titta. */
const kvar = (v: Varld, i: H2): HavsMal => ({ x: v.hundar[i].x, z: v.hundar[i].z, nara: 9 });
/** En snäcka med en pärla. mal är vad varje hund ska göra med just den. */
const snackan = <S extends Snacka>(nr: number, mal: (v: Varld, i: H2, s: S) => HavsMal): Moment => {
  const p = SNACKOR[nr], hit = (v: Varld, i: H2) => mal(v, i, revet(v).snackor[nr] as S);
  return { id: p.id, scen: 1, x: p.x, z: p.z, klar: (v) => revet(v).snackor[nr].tagen || over(v, FORBI.port), skall: hit, klibb: hit };
};
const snackorna: Moment[] = [
  // Den kittliga: slangen under hakan, och sedan drar de varannan gång. Den som inte har turen följer med slangen in.
  snackan<Kittlig>(0, (v, i, s) => (s.skrattar >= 0 ? kvar(v, i) : havet(v)!.simning.krok !== s.krok ? forbiKroken(v, i, s.krok) : s.tur === i ? { ...kvar(v, i), drag: s.ut(i) } : kvar(v, i))),
  // Den tunga: den stora håller upp skalet, och den lilla väcker den med ett skall och simmar in.
  snackan<Tung>(1, (v, i, s) => {
    const { p } = s, [fx, fz] = s.fore(2.6);
    if (v.typer[i].formaga === 'klibb') return { ...p.hall!, y: p.y, nara: 0.45, gor: s.vaken > 0 ? 'hall' : undefined };
    return s.haller && s.glipa > 0.7 ? { x: p.x, z: p.z, y: p.y + 0.1, nara: 0.1 } : { x: fx, z: fz, y: p.y, nara: 0.7, gor: s.vaken < 2 && !s.haller ? 'skall' : undefined };
  }),
  // Rymlingen: en på var sin sida. När den kniper bänder den stora upp den, och den lilla skäller in i glipan.
  snackan<Rymling>(2, (v, i, s) => {
    const [x, z] = s.plats(i);
    if (s.gerUpp >= 0) return kvar(v, i);
    if (s.kniper < 0) return { x, z, nara: 0.3 };
    return v.typer[i].formaga === 'klibb' ? { x, z, nara: 0.9, gor: s.kniper > 0.6 ? 'hall' : undefined } : { x, z, nara: 1.4, gor: s.glant > INST.hav.portljus.svar ? 'skall' : undefined };
  }),
];
/** Ett pussel och vägen vidare när det är löst: `sedan` är vart hundarna ska då, och momentet är klart när båda är förbi z. */
const ochVidare = (m: Moment, z: number, lost: (v: Varld) => boolean, sedan: (v: Varld, i: H2) => HavsMal | null): Moment => {
  const mal = (f: 'skall' | 'klibb') => (v: Varld, i: H2) => (lost(v) ? sedan(v, i) : m[f](v, i));
  return { ...m, klar: (v) => over(v, z), skall: mal('skall'), klibb: mal('klibb') };
};
/** En del som går av sig själv men som båda ska med på. vid är där det händer. */
const ihop = (id: string, scen: number, z: number, vid: number, mal: (v: Varld, i: H2) => HavsMal | null): Moment => ({ id, scen, z: vid, direkt: true, klar: (v) => over(v, z), skall: mal, klibb: mal });
const sid = (i: H2) => (i ? 1 : -1);
const hajen = (v: Varld) => havet(v)!.hajen!, hajmal = (v: Varld, i: H2): HavsMal => hajen(v).mal(i);

/** Jättemusslan: den stora vid järnringen på ena sidan, och den lilla i bubblan på den andra. Slangen ska gå runt framsidan. */
const musselmal = (v: Varld, i: H2): HavsMal => {
  const q = revet(v).jatte!, stor = v.typer[i].formaga === 'klibb', { ring, svamp } = q.p, sida = stor ? 1 : -1;
  if (havet(v)!.simning.krok !== q.krok) return { ...forbiKroken(v, i, q.krok), x: q.krok.x + sida * (q.krok.r + 1.75), sida };
  return stor ? { x: ring.x - 1.25, z: ring.z, nara: 0.45, gor: 'hall' } : { x: svamp.x + 0.2, z: svamp.z + 0.8, nara: 0.3 };
};

/** En klocka på sitt spö: den stora håller i snöret, och den lilla skäller rakt under. */
const klockan = (n: number): Moment => {
  const p = PLAN.spon[n], q = (v: Varld) => revet(v).spon[n];
  return {
    id: `spo${n}`, scen: 0, x: p.x + p.at * KLOCKNER, z: p.z, extra: true, klar: (v) => q(v).tom,
    klibb: (v, i): HavsMal => (q(v).ben.tid >= 0 ? kvar(v, i) : { x: p.x + p.at * (SNORET + 1.1), z: p.z, nara: 0.4, gor: Math.hypot(v.hundar[i ? 0 : 1].x - q(v).under[0], v.hundar[i ? 0 : 1].z - p.z) < 3 ? 'hall' : undefined }),
    skall: (v): HavsMal => ({ x: q(v).under[0], z: p.z, nara: 0.4, gor: q(v).ner > 0.85 && q(v).ben.tid < 0 ? 'skall' : undefined }),
  };
};
/** En ström tvärs över vägen: den stora till stenen, och den lilla ut i strömmen när den stora håller. */
const strommen = (n: number): Moment => {
  const p = DRAKEN.strommar[n], q = (v: Varld) => revet(v).draken!, stor = iDraken(n, 1.1, 0.2), vantar = iDraken(n, 2.6, 2.7), ut = iDraken(n, 3.2, 0.6);
  return {
    id: `drake${n}`, scen: 0, x: p.sten.x + 1.6, z: p.sten.z + 1, klar: (v) => q(v).strommar[n].klar,
    klibb: (): HavsMal => ({ ...stor, nara: 0.5 }),
    skall: (v): HavsMal => (q(v).haller ? { ...ut, nara: 0.2 } : { ...vantar, nara: 0.5 }),
  };
};
const moment: Moment[] = [
  ...PLAN.spon.map((_, n) => klockan(n)),
  ...DRAKEN.strommar.map((_, n) => strommen(n)),
  // Den stora håller emot i järnringen, och den lilla simmar varv runt korken. Sedan bär bubblorna dem över muren.
  (() => {
    const mal = (v: Varld, i: H2): HavsMal => {
      const q = revet(v).propp!, { ring, x, z } = q.p, h = v.hundar[i], van = v.hundar[i ? 0 : 1];
      if (v.typer[i].formaga === 'klibb') return { x: ring.x + 1.25, z: ring.z, nara: 0.4, gor: Math.hypot(van.x - x, van.z - z) < 5.5 ? 'hall' : undefined };
      return q.haller ? { x: h.x, z: h.z, runt: { x, z, r: 1.8, hall: q.lindat > 0.3 ? q.at : 0 } } : { x: x + 2, z: z + 1.4, nara: 0.5 };
    };
    return ochVidare({ id: 'proppen', scen: 0, x: 0, z: PLAN.propp!.z, klar: () => false, skall: mal, klibb: mal }, FORBI.mur1, (v) => revet(v).propp!.borta, (v, i) =>
      v.hundar[i].z > PLATS.mur1 + (v.hundar[i ? 0 : 1].z < PLATS.mur1 ? 3 : 0.5) && v.hundar[i].y < 6.4 ? { x: sid(i) * 0.9, z: PLAN.propp!.z - 0.4, nara: 0.3 } : { x: sid(i), z: PLATS.mur1 - 6 });
  })(),
  ochVidare({ id: 'ankaret', scen: 0, x: 0, z: PLAN.ankare!.z, klar: () => false, skall: dra((v) => revet(v).ankare!.krok), klibb: dra((v) => revet(v).ankare!.krok) }, FORBI.padda, (v) => revet(v).ankare!.los,
    (v, i) => (revet(v).ankare!.tid > 1.6 ? { x: sid(i), z: PLATS.padda - 6 } : { x: sid(i) * 1.6, z: PLATS.padda + 5.4 })),
  { id: 'jattemusslan', scen: 1, x: PLAN.jatte!.x, z: PLAN.jatte!.z, extra: true, klar: (v) => v.ben.has(PLAN.jatte!.ben), skall: musselmal, klibb: musselmal },
  (() => {
    const mal = (v: Varld, i: H2): HavsMal => { const b = revet(v).bat!, [x, z] = b.plats(i); return { x, z, nara: 0.4, gor: b.luft[b.ande(i)] < 1 ? 'skall' : undefined }; };
    return ochVidare({ id: 'baten', scen: 1, x: 0, z: PLATS.bat + 1.7, klar: () => false, skall: mal, klibb: mal }, FORBI.bat, (v) => revet(v).bat!.loss, (v, i) => (revet(v).bat!.fri ? { x: sid(i), z: PLATS.bat - 6 } : { x: sid(i) * 1.7, z: PLATS.bat + 4 }));
  })(),
  ...snackorna,
  // Pärlljuset: den stora drar ner slangens kula, och den lilla skäller när den översta pärlan flammar.
  (() => {
    const mal = (v: Varld, i: H2): HavsMal => {
      const q = revet(v).portljus!, x = sid(i) * 1.4, z = PLATS.port + 4.6;
      if (!q.redo || !q.kvar) return { x, z, nara: 0.7 };
      // Den lilla ställer sig en bit bort, så att den inte skyms av den som drar.
      return v.typer[i].formaga === 'klibb' ? { x, z, nara: 1.4, gor: 'hall' } : { x: sid(i) * 2.6, z: z - 0.3, nara: 0.7, gor: q.flammar && q.topp > INST.hav.portljus.svar ? 'skall' : undefined };
    };
    return { id: 'porten', scen: 1, x: 0, z: PLATS.port + 4.6, klar: (v: Varld) => revet(v).oppen >= 1 || over(v, FORBI.port), skall: mal, klibb: mal };
  })(),
  // Genom porten när hon har sett pärlorna. Den lilla sväljer bubblan, och den stora knuffar i väg honom.
  (() => {
    const B = PLAN.blas!, fram = (v: Varld, i: H2): HavsMal | null => (Math.max(v.hundar[0].z, v.hundar[1].z) > PLATS.port - 3 ? (revet(v).oppen >= 1 ? { x: sid(i), z: PLATS.port - 6 } : { x: sid(i) * 1.5, z: PLATS.port + 4 }) : null);
    return {
      id: 'uppblast', scen: 2, x: B.svamp.x, z: B.svamp.z, klar: (v: Varld) => revet(v).blas!.fas === 'klar' || over(v, FORBI.mur2),
      skall: (v: Varld, i: H2) => fram(v, i) ?? { x: B.svamp.x + 1.2, z: B.svamp.z + 0.6, nara: 0.5, gor: revet(v).blas!.bubbla >= 1 ? 'skall' as const : undefined },
      klibb: (v: Varld, i: H2) => fram(v, i) ?? (revet(v).blas!.lyfter ? { x: -2.6, z: -186, nara: 1 } : { ...B.marke, nara: 0.9, gor: revet(v).blas!.redo(v.hundar[i]) ? 'skall' as const : undefined }),
    };
  })(),
  // Sedan upp på den stora maneten.
  ihop('maneten', 2, FORBI.mur2, PLAN.maneter[4].z, (v, i) => {
    const h = v.hundar[i], m = PLAN.maneter[4];
    if (Math.max(v.hundar[0].z, v.hundar[1].z) > PLATS.port - 3) return revet(v).oppen >= 1 ? { x: sid(i), z: PLATS.port - 6 } : { x: sid(i) * 1.5, z: PLATS.port + 4 };
    if (h.y > 6 || h.z < PLATS.mur2 + 2) return { x: sid(i), z: PLATS.mur2 - 6 };
    // Den stora hänger i slangen vid kanten när den lilla redan är uppe.
    const van = v.hundar[i ? 0 : 1];
    return van.y > 6 || van.z < PLATS.mur2 + 1 ? { x: h.x, z: PLATS.mur2, y: 5.4 } : { x: m.x + sid(i) * 0.8, z: m.z, y: m.y - 0.5, nara: 0.4 };
  }),
  // Jättekrabban: den stora håller i klon som har fastnat, och den lilla smiter in och skäller till under magen. Resten sköter `jattekrabban.ts`.
  (() => {
    const mal = (_: Varld, i: H2): HavsMal => ({ x: KRABBAN.x + sid(i) * 1.7, z: KRABBAN.z + 5.4, nara: 0.4 });
    return { id: 'krabban', scen: 2, x: KRABBAN.x, z: KRABBAN.z, direkt: true, klar: (v: Varld) => revet(v).krabban!.fas === 'borta', skall: mal, klibb: mal };
  })(),
  // Strömmen tar dem så snart båda är vid mynningen.
  ihop('strommen', 2, FORSEN.z1 - 1, FORSEN.z0, (v, i) => ({ x: sid(i), z: v.hundar[i].z > FORSEN.z0 ? FORSEN.z0 - 0.5 : FORSEN.z1 - 5 })),
  // Upp på jätterockan. Resten sköter den, bara de lutar sig.
  (() => {
    const mal = (v: Varld, i: H2): HavsMal | null => { const q = revet(v).rockan!; return q.fas === 'klar' ? { x: sid(i), z: ROCKAN.z - ROCKAN.langd - 6 } : q.pa[i] ? kvar(v, i) : { x: ROCKAN.x + sid(i) * 1.9, z: ROCKAN.z + 1.2, nara: 0.9, gor: 'skall' }; };
    return { id: 'rockan', scen: 2, x: ROCKAN.x, z: ROCKAN.z, klar: (v: Varld) => revet(v).rockan!.fas === 'klar', skall: mal, klibb: mal };
  })(),
  // Hajen: från dunge till dunge, jakten och springan. Tar den dem är de tillbaka vid jaktens början.
  ...PLAN.haj!.dungar.map((d, n): Moment => ({ id: `tang${n}`, scen: 3, tyst: true, x: d.x, z: d.z, direkt: true, klar: (v) => hajen(v).forbi(n), skall: hajmal, klibb: hajmal })),
  { id: 'jakten', scen: 3, x: 0, z: PLATS.springa, direkt: true, klar: (v) => ['klams', 'fast'].includes(hajen(v).fas), skall: hajmal, klibb: hajmal },
  { id: 'springan', scen: 3, tyst: true, x: 0, z: PLATS.springa, direkt: true, klar: (v) => hajen(v).klar && over(v, FORBI.springa), skall: hajmal, klibb: hajmal },
  (() => {
    const mal = (v: Varld, i: H2): HavsMal | null => { const [x, z] = UBATEN.ombord[i]; return v.hundar[i].ombord ? null : { x, z, nara: 0.6, gor: 'skall' }; };
    return { id: 'ubaten', scen: 3, x: -10.4, z: UBATEN.z + 1, klar: (v: Varld) => havet(v)!.ubat!.framme, skall: mal, klibb: mal };
  })(),
  ...fynd('paraply', 3, BANK.z1 + 6.5),
];

/** I vraket och på vägen upp delar ubåten ut dem. */
const godis: Godis[] = [...REVGODIS, ...SISTAGODIS, ...I_VRAKET.map(([u, v]) => vid(3, VRAK.x + u, VRAK.y + v, VRAK.z, { egen: true })), ...PA_VAGEN.map(([x, y, z]) => vid(3, x, y, z, { egen: true }))];

const skalar: Bana['skalar'] = [{ x: 0, y: 0, z: 0, scen: 0 }, { x: 2.9, y: 0, z: -91, scen: 1 }, { x: -2.9, y: 0, z: -172.5, scen: 2 }, { x: 2.9, y: 0, z: -639, scen: 3 }, { x: -2.9, y: BANK.topp, z: BANK.z0 - 5.5, scen: 3 }];
/** De fristående stenarna: terrasser upp och ner före båten. Snäckan sitter på en bordskorall. */
const STENAR: Rev[] = [
  ...([[4.6, -96.4, 1.3, 2.5], [8.2, -98.4, 2.5, 2.4], [0.4, -99.6, 1.9, 2.3], [4.2, -102.6, 3.1, 2.6], [-3.6, -97.2, 1.1, 2]] as const).map(([x, z, t, r], n) => buktig(sten(x, z, t, r), n)),
  sten(PLATS.avsats.x, PLATS.avsats.z, PLATS.avsats.topp, PLATS.avsats.r, 'bord'),
  // De två stora stenarna som har kilat fast i klippan. Mellan dem är springan.
  ...[-1, 1].map((s) => sten(s * (SPRINGAN + 2.1), PLATS.springa, 5.4, 2.1)),
  // Jättekrabban har byggt för öppningen med sten på båda sidor, och själv sitter den i mitten.
  ...([[-5.6, 3.1, 1.55], [-8.1, 4.3, 1.7], [-10.6, 3.5, 1.6], [5.6, 3.4, 1.6], [8.2, 4, 1.7], [10.8, 3.2, 1.6]] as const).map(([x, t, r], n) => sten(x, KRABBAN.z - 0.2 + 0.35 * Math.sin(n * 2.3), t, r)),
];
/** Där sanden ska vara tom: runt allt som går att göra något med, runt godiset som ligger på botten och där hundarna går. */
const FRI: [x: number, z: number, r: number][] = [
  ...PLAN.spon.flatMap((q): [number, number, number][] => [[q.x, q.z, 1.2], [q.x + q.at * KLOCKNER, q.z, 1.6], [q.x + q.at * (SNORET + 0.6), q.z, 1.8]]), ...PLAN.snackor.map((q): [number, number, number] => [q.x, q.z, q.hage ? q.hage.r + 2.2 : 3.4]), ...PLAN.lockbeten.map(([x, , z]): [number, number, number] => [x, z, 1.8]),
  ...skalar.map((s): [number, number, number] => [s.x, s.z, 2.4]), ...godis.filter((g) => g.y < 1.6).map((g): [number, number, number] => [g.x, g.z, 1]), [PLAN.jatte!.x, PLAN.jatte!.z, 4.8], [PLAN.propp!.x, PLAN.propp!.z, 5.4],
  ...[-1, 1].map((s): [number, number, number] => [s * PLAN.bat!.ut, PLAN.bat!.z + 1.7, 2]), [0, PLAN.bat!.z, 3], [PLAN.blas!.svamp.x, PLAN.blas!.svamp.z, 2], [PLAN.blas!.marke.x, PLAN.blas!.marke.z, 1.6], [0, -194, 3.4], [ROCKAN.x, ROCKAN.z, 4.6], [KRABBAN.x, KRABBAN.z + 2, 5.4], [0, PLAN.ankare!.z, 3], [0, PLAN.ankare!.till, 3],
  ...DRAKEN.strommar.flatMap((_, n) => [-7, -4.5, -2, 0.5, 3, 5.5, 8, 10.5, 13].map((l): [number, number, number] => { const { x, z } = iDraken(n, l, 0); return [x, z, 2.7]; })),
  ...PLAN.haj!.dungar.map((d): [number, number, number] => [d.x, d.z, 3.4]), ...PLAN.haj!.lurar.flatMap((l) => l.ror.map(([x, z]): [number, number, number] => [x, z, 1.7])),
  ...FORSEN.stenar.map((q): [number, number, number] => [q.x, q.z, q.r + 0.4]),
  ...PLAN.hyss!.krabbor.map((q): [number, number, number] => [q.x, q.z, 1.6]), ...PLAN.hyss!.tang.map((q): [number, number, number] => [q.x, q.z, 1.4]), ...STENAR.map((q): [number, number, number] => [q.x, q.z, q.b / 2 + 0.2]),
];
export const fritt = (x: number, z: number, m = 0) => FRI.some(([a, c, r]) => Math.hypot(a - x, c - z) < r + m) || (z < FORSEN.z0 + 6 && z > FORSEN.z1 - 3 && (m > 0 || (Math.abs(x) < 1.6 && z < FORSEN.delat.z0 + 1 && z > FORSEN.delat.z1 - 1))) || z < VRAK.z + (x < -5.4 ? 6.5 : 3.5);
const BUKETTER: Bukett[] = buketter(VALLAR, SIDOR, (x, z) => Math.abs(x) < 5.4 || fritt(x, z, 0.6));

export const korallrevet: Bana = tomBana({
  id: 'korallrevet', nr: 'Kapitel 4', namn: 'Korallrevet', bredd: BREDD, zMin: BANK.z1, zMax: 6, start: [0, 0, 0], miljo: 'hav',
  scener: ['Dyket', 'Korallporten', 'Manetfältet', 'Ubåten'], nasta: { nr: 'Kapitel 5', namn: 'Godisfabriken' }, vissling: 2.5, sak: { x: 0, y: BANK.topp, z: BANK.z1 + 6.5, typ: 'paraply' },
  block: [
    mark(6, -82), mark(-82, -164), mark(-164, -248), mark(-248, -328), mark(-328, -410), mark(-410, -492), mark(-492, -574), mark(-574, BANK.z0 + 0.6), mark(BANK.z0, BANK.z1, BANK.topp), ...sidkroppar(SIDOR), ...VALLAR.flatMap(vallkroppar),
    ...STENAR, ...BUKETTER,
    // Korallerna vid portens gångjärn.
    ...[-1, 1].map((s): Block => ({ x: s * 3.3, z: PLATS.port + 0.62, topp: 0.95, h: 1.6, b: 1.2, d: 1.2, typ: 'hylla', rund: true })),
    // Vraket går det inte att simma in i, inte heller ut över avgrunden till höger om det, och från sandbanken går det inte att gå ut i vattnet.
    { x: 0, topp: 15, z: VRAK.z + 0.3, b: BREDD, h: 16, d: 3, typ: 'osynlig' }, { x: 9.8, topp: 15, z: VRAK.z + 4.5, b: 12.4, h: 16, d: 11.4, typ: 'osynlig' }, { x: -12.7, z: SIDOR.till + 2.2, topp: 8, h: 8.6, b: 2.6, d: 2.6, typ: 'hylla', rund: true }, { x: 0, topp: 30, z: BANK.z0 + 0.4, b: BREDD, h: 6, d: 0.8, typ: 'osynlig' },
  ],
  godis,
  ben: [{ x: PLAN.jatte!.x, y: 1, z: PLAN.jatte!.z, egen: true }, { x: FORSEN.ringar[8].x, y: 2, z: FORSEN.ringar[8].z }, { x: -12, y: 8, z: VRAK.z, egen: true }],
  skalar,
  moment,
  egna: havsregler(PLAN, UBATEN),
});
