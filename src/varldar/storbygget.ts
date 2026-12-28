import type { Ankplats } from '../regler/ankorna';
import { akerns, appelstam, appeltradet, GRISEN, grisstaket, TRADET, TRAGET } from '../regler/appeltradet';
import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kantstammar } from '../regler/skogskant';
import type { Varld } from '../regler/varld';
import type { Vall } from '../regler/vallning';
import { blomvag, bo, BREDD, farstaket, fynd, fyndkropp, grind, type H, hack, HYLLA, knuffa, mark, maskinen, over, rad, rundel, stapel, valla, uppPa, vid } from './delar';

/**
 * Kapitel 2: Traktoråkern, i manuset Storbygget. Den ena kör och den andra sköter redskapet.
 * Den stora kör traktorn och den lilla hjullastaren, på grävmaskinen byter de plats, och vid jättepumpan gör maskinerna jobbet själva.
 * Åkern, diket som fylls med grus, vallen med röret och till sist jättepumpan.
 */
/** Traktorns väg: från röret vid vattentanken, i två stora svängar runt det som ligger på åkern och ner mot diket. Vattnet rinner efter i samma kanal. */
const FARA: [number, number][] = [
  [-10.8, -15.7], [-6.5, -14.8], [-1.6, -14.3], [2.4, -14.4], [6.6, -16.2], [8.9, -20.8], [7.2, -25.4], [2.6, -28], [-2.6, -30], [-7.2, -32.6], [-8.9, -37.2], [-6.6, -41.8], [-2, -43.8], [2, -45.3], [5.4, -47.6], [8.4, -48.9],
];
/** En åkerholme med ett träd mitt på, och en rund höbal som ligger ner. */
const holme = (x: number, z: number, b: number, form: 'bjork' | 'ronn'): Block[] => [rundel(x, z, 0.9, b, form), { x, topp: 5, z, b: 0.5, h: 5, d: 0.5, typ: 'osynlig', rund: true }];
const rulle = (x: number, z: number, vrid: number): Block => ({ ...stapel(x, z, 2.2, 1.5, 'rulle'), d: 2.2, vrid });
/** Jordhögen sist i kanalen, precis före diket. Dit når inte plogen, så den får hundarna gräva bort själva. */
const HOGEN: [number, number] = [5.53, -51.8];
/** Det som ligger på åkern: rader från varannan sida, så att traktorn måste svänga fram och tillbaka mellan dem. I gluggarna får bara hundarna plats. */
const PA_AKERN: Block[] = [
  ...holme(-11.3, -21.6, 5, 'bjork'), rulle(-5.5, -22.9, 0.5), rundel(-0.8, -20.8, HYLLA[0], 3.1, 'sten'), rundel(3.9, -22.4, 0.95, 1.9, 'stubbe'),
  ...holme(11.3, -36.6, 5, 'ronn'), rulle(6, -38.6, -0.4), rundel(1.2, -36.8, 1.2, 2.8, 'torn'), rundel(-3.4, -38.3, 1.1, 2.1, 'stubbe'),
  rundel(-10.9, -48.4, 1.35, 3.4, 'sten'), rulle(-6.6, -49.2, 1.15),
];
/** Fåren står och äter mitt på vägen, framför grinden. Deras egen hage ligger till höger på andra sidan staketet, och fortsätter utanför banan. */
const FAREN: Vall = {
  id: 'faren', hem: [[-2.3, -138.1, 1.6, 1], [2.35, -137.5, -1.5, 0.95], [-1.3, -135.8, 2.6, 1.04], [1.5, -135.5, -2.6, 0.62], [0.1, -139.3, -1.35, 1.14]],
  yta: [-9, 10.9, -139.55, -128], grind: { x: 8.6, z: -141.2, b: 3.2 }, rep: { id: 'farrep', x: 12.2, z: -139.7 }, hage: [5.2, 26, -149.4, -141.2],
  vag: { x: 0, topp: 5, z: -141.2, b: 4.6, h: 5.5, d: 0.3, typ: 'port' },
};
/** Vallen i scen 3: hålet för röret och grinden. */
const VALL = { z: -172, djup: 6, hal: -4, grind: 4.5 };
const vall = (fran: number, till: number): Block => ({ x: (fran + till) / 2, topp: 5, z: VALL.z, b: till - fran, h: 5.5, d: VALL.djup, typ: 'mur' });
/** Lerfältet som bara pumpan kan rulla över. */
const LERA = [-272, -370] as const;
/** Häcken med gluggen som balen ligger i, och halva gluggen. */
const HACKEN = -196, GLUGGEN = 1.7;
const bortomHacken = (v: Varld, i: H) => !v.tung('balen').klar && v.hundar[i].z < HACKEN - 0.7;
/** Balen knuffas av båda. Den som står på andra sidan häcken går tillbaka genom gluggen först. Den runda formen skjuter dem utåt, så de håller emot i sidled, annars glider de av och springer tillbaka om och om igen. */
const runtBalen = (v: Varld, i: H, sida: number): Mal => (bortomHacken(v, i) && v.hundar[i].z < v.tung('balen').z + 1 ? { x: Math.sign(v.hundar[i].x || sida) * 1.15, z: HACKEN + 1, nara: 0.3 } : { ...knuffa(v, i, 'balen', sida), sidled: 2 });
/** Där pumpan stannar vid skogskanten. */
const SLUT = -376;
/** Husses stövel står till vänster om vägen, så att pumpan kan rulla förbi. */
const STOVEL = { x: -6.6, z: -390 };
/** Ankorna i bäcken: i det sista gruset, och till vänster om bron där de håller till annars. Lastaren kommer från höger, och de ligger så att de syns bredvid skopan. */
const ANKORNA: Ankplats = { ivagen: [-4.9, -112.3], hemma: [-9.4, -112.4], grans: -6.3 };
/** Konerna vid grusbron, längs vägen och vid rören. */
const KONER: [number, number][] = [[6.2, -106.3], [7.9, -106.6], [-6.4, -106.4], [-8, -106.8], [-12.4, -87.5], [-12.6, -90.5], [13.2, -158.4], [9.6, -166.1]];
/** Den delade pumpan ligger här, och boken som den körde in i står bakom. */
const PUMPAN = { vila: [0, -400] as [number, number], r: 4.2 };
/** Öppningarna mellan höbalarna: z och mitten. */
const GLUGG: [number, number][] = [[-288, -3], [-306, 3], [-324, -2.5], [-342, 3], [-357, -1]];

// ---------- Godis: 25 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const godis: Godis[] = [
  // 1. Traktorn. Mycket ligger i åkern och kommer upp när plogen går över.
  ...rad(0, 3, -2, -7, (i) => Math.sin(i * 1.6) * 1.6), vid(0, 11, HYLLA[0] + 0.7, -4), vid(0, 11, HYLLA[1] + 0.7, -7.2),
  ...([[3.4, -14.6], [5.2, -15.4], [8.4, -18.6], [8, -24], [4.9, -27.2], [-5, -30.8], [-8.8, -34.8], [-7.6, -40.8], [3.8, -46.2]] as const).map(([x, z]) => vid(0, x, 0.7, z, { plog: true })),
  vid(0, -3, 0.8, -59), vid(0, 12, 0.7, -50), vid(0, 9.8, 1.6, -35.9), vid(0, 12.4, 1.6, -37.8),
  vid(0, -12, 0.7, -51), vid(0, 12.5, 0.7, -14), vid(0, 6, 0.7, -5, { jord: true }),
  // 2. Hjullastaren
  ...rad(1, 2, -70, -75, (i) => i * 2 - 1), vid(1, -11, HYLLA[0] + 0.7, -71), vid(1, -11, HYLLA[1] + 0.7, -74.2), vid(1, 5, 0.7, -89), vid(1, 2.5, 0.7, -96), vid(1, 0, 0.7, -102), vid(1, 0, 0.8, -112),
  ...rad(1, 3, -123, -133, (i) => Math.sin(i * 1.8) * 2), vid(1, 11, HYLLA[0] + 0.7, -126), vid(1, 11, HYLLA[1] + 0.7, -129.2), ...[-1, 0, 1].map((i) => vid(1, -10.5 + i, 0.7, -127 - Math.abs(i) * 0.5)), vid(1, -12, 0.7, -100),
  vid(1, -12, 0.7, -137), vid(1, 12.5, 0.7, -103), vid(1, 9.6, 0.7, -121.4, { jord: true }), vid(1, -6.5, 0.7, -121, { jord: true }),
  // 3. Grävmaskinen
  ...rad(2, 3, -143, -152, (i) => (i % 2 ? 1.5 : -1.5)), vid(2, -11, HYLLA[0] + 0.7, -145), vid(2, -11, HYLLA[1] + 0.7, -148.2), vid(2, VALL.grind, 0.7, -170), ...rad(2, 2, -181, -188, (i) => i * 2 - 1),
  ...[0, 1, 2].map((i) => vid(2, 12, 0.7, -151.6 - i * 2)), ...[0, 1].map((i) => vid(2, -12, 0.7, -182 - i * 2)), ...rad(2, 2, -204, -209, (i) => i * 2 - 1), vid(2, 11, HYLLA[0] + 0.7, -205), vid(2, 11, HYLLA[1] + 0.7, -208.2),
  vid(2, 12.5, 0.7, -166.5), vid(2, -12, 0.7, -218), vid(2, -8.2, 0.7, -226.6, { jord: true }), vid(2, -7, 0.7, -207, { jord: true }),
  // 4. Jättepumpan: före lerfältet, på det och vid skogskanten
  ...rad(3, 2, -224.5, -229, (i) => i * 2 - 1), vid(3, 0.6, 1, -234.5), vid(3, 0.4, 1, -241.3),
  // De flesta ligger långt ut åt var sitt håll mellan höbalarna, så man får med dem bara om båda styr åt samma håll.
  ...([[-6, -279.5], [-5, -285.5], [-8.4, -294], [1.2, -300], [5.2, -306], [8.4, -312.5], [-4.8, -320], [-8.4, -330.5], [0.6, -335.5], [0.6, -342], [7.6, -347.5], [1.4, -356.5], [-5.6, -362.5]] as const).map(([x, z]) => vid(3, x, 2, z)),
  vid(3, -5, 0.7, -387), vid(3, -12, 0.7, -262), vid(3, -9.6, 0.7, -393.4), vid(3, 12, 0.7, -392), vid(3, 7.5, 0.7, -384, { jord: true }),
];

// ---------- Momenten i ordning ----------
const moment: Moment[] = [
  maskinen('traktorn', 0, -3, -14.4),
  (() => {
    // Var och en gräver från sitt håll, och den som är klar väntar bredvid.
    const grav = (sida: -1 | 1) => (v: Varld, i: 0 | 1): Mal => {
      if (!v.maskin('traktorn').propp[i]) return { x: HOGEN[0] + sida * 2.15, z: HOGEN[1] };
      // Når den högen redan räcker det, för traktorn kan stå precis bredvid.
      const h = v.hundar[i], nar = Math.abs(h.x - HOGEN[0] - sida * 1.9) < 0.8 && v.handling(i).typ === 'grav';
      return { x: nar ? h.x : HOGEN[0] + sida * 2.15, z: nar ? h.z : HOGEN[1], gor: 'skall', nara: 0.4 };
    };
    return { id: 'jordhogen', scen: 0, x: HOGEN[0], z: HOGEN[1], direkt: true, klar: (v: Varld) => v.maskin('traktorn').klar && !v.maskin('traktorn').proppad, skall: grav(-1), klibb: grav(1) };
  })(),
  (() => {
    // Vattnet hinner lyfta flotten medan de går dit.
    // Först fram till bron, sedan över. Rakt på från sidan är det vatten emellan.
    const pa = (sida: number) => (v: Varld, i: 0 | 1): Mal => (v.maskin('traktorn').dike < 1 || (v.hundar[i].z > -54.6 && Math.abs(v.hundar[i].x + 3) > 1) ? { x: -3 + sida, z: -52.6, nara: 0.4 } : { x: -3 + sida, z: -66.5 });
    return { id: 'flotten', scen: 0, x: -3, z: -54, direkt: true, klar: (v: Varld) => over(v, -64.8), skall: pa(-0.55), klibb: pa(0.55) };
  })(),
  maskinen('lastaren', 1, -4, -80),
  (() => {
    // Bron är smalare än stranden: gå till den först, sedan över.
    const pa = (sida: number) => (v: Varld, i: 0 | 1): Mal => (v.hundar[i].z > -108.9 && Math.abs(v.hundar[i].x) > 3.4 ? { x: sida * 2.2, z: -106.6, nara: 0.5 } : { x: sida, z: -118.5 });
    return { id: 'grusbron', scen: 1, z: -108, direkt: true, klar: (v: Varld) => over(v, -116.6), skall: pa(-1), klibb: pa(1) };
  })(),
  valla('faren', 2, 3, -137.7),
  maskinen('gravaren', 2, -2, -164),
  grind('grinden', 2, 0, VALL.hal, VALL.z, VALL.djup),
  {
    id: 'roret', scen: 2, z: -183, x: 9, extra: true, klar: (v) => v.ben.has(2),
    skall: (v) => (v.portar[1].oppen ? { x: 11, z: -186, nara: 0.2 } : { x: 11, z: -181.6, nara: 0.5 }),
    klibb: () => ({ x: 6.5, z: -181.5, nara: 0.4 }),
  },
  {
    id: 'balen', scen: 2, z: HACKEN, klar: (v) => v.tung('balen').klar, skall: (v, i) => runtBalen(v, i, -0.7), klibb: (v, i) => runtBalen(v, i, 0.7),
    // Den som har kommit förbi häcken medan balen fortfarande fyller gluggen kommer inte tillbaka, och ensam rubbar vännen den inte.
    fel: (v, i) => bortomHacken(v, i) && Math.hypot(GLUGGEN, v.tung('balen').z - HACKEN + 0.5) < 1.45 + 2 * v.typer[i].kropp.radie,
  },
  (() => {
    const klar = (v: Varld) => { const q = appeltradet(v); return q.klar && q.gris.upp >= 1 && Math.abs(q.gris.x) > 2.6; };
    return {
      id: 'grisen', scen: 2, z: GRISEN.z, direkt: true, nara: 14, klar,
      // Med korgen: först till den, sedan dit nästa äpple faller, och till sist till tråget.
      skall: (v: Varld): Mal | null => {
        const q = appeltradet(v), [nasta] = q.iLuften;
        if (q.klar) return { x: 2.6, z: -215.2, nara: 0.6 };
        // Från sidan, så att man ser hur den hugger tag i korgen.
        if (q.bar === null) return { x: q.korg.x + 1, z: q.korg.z + 0.1, gor: 'skall', nara: 0.4 };
        if (q.full) return { x: TRAGET.x - 0.6, z: TRAGET.z + 1.4, gor: 'skall', nara: 0.5 };
        return nasta ? { x: nasta.x, z: nasta.z, nara: 0.25 } : { x: TRADET.x + 0.6, z: TRADET.z + 3, nara: 0.4 };
      },
      // Den stora stöter till när vännen är redo och inget är i luften.
      klibb: (v: Varld, i: H): Mal | null => {
        const q = appeltradet(v), van = v.hundar[i ? 0 : 1], redo = q.bar !== null && !q.full && !q.iLuften.length && Math.hypot(van.x - TRADET.x, van.z - TRADET.z) < 6.5;
        if (q.klar || q.full) return { x: -2.4, z: -215.6, nara: 0.6 };
        return { x: TRADET.x + 1.3, z: TRADET.z + 0.9, nara: 0.45, ...(redo ? { gor: 'skall' as const } : {}) };
      },
    };
  })(),
  blomvag('pumpblommorna', 3, -232, -243.8, ['p1', 'p2', 'p3'], 7),
  maskinen('gravaren2', 3, -9.5, -257),
  maskinen('lastaren2', 3, 8.5, -252, { direkt: true }),
  maskinen('traktorn2', 3, 0, -253.5, { direkt: true }),
  { id: 'uppa', scen: 3, z: -262, direkt: true, klar: (v) => v.rull.rullar || v.rull.framme, skall: uppPa, klibb: uppPa },
  { id: 'rullen', scen: 3, z: -320, klar: (v) => v.rull.framme, skall: () => null, klibb: () => null },
  ...fynd('stoveln', 3, STOVEL.z, STOVEL.x),
];

export const storbygget = tomBana({
  id: 'storbygget', miljo: 'aker', egna: akerns, namn: 'Traktoråkern', nr: 'Kapitel 2', nasta: { nr: 'Kapitel 3', namn: 'Lysande bokskogen' }, bredd: BREDD, zMin: -395.5, zMax: 10,
  scener: ['Traktorn', 'Hjullastaren', 'Grävmaskinen', 'Jättepumpan'],
  block: [
    mark(11, -54), mark(-64, -108), mark(-116, -232), mark(-243.8, LERA[0]), mark(LERA[1], -406),
    vall(-14, VALL.hal - 0.7), vall(VALL.hal + 0.7, VALL.grind - 1.5), vall(VALL.grind + 1.5, 14),
    { x: VALL.hal, topp: 5, z: VALL.z, b: 1.4, h: 3.6, d: VALL.djup, typ: 'mur' }, { x: VALL.hal, topp: 1.4, z: VALL.z, b: 1.4, h: 1.9, d: VALL.djup, typ: 'hal' },
    ...farstaket(FAREN), ...hack(HACKEN, [-GLUGGEN, GLUGGEN]), ...grisstaket(BREDD), ...hack(-268, [-5.2, 5.2]),
    // Röret från vattentanken. Det går att hoppa upp och balansera på det.
    { x: -12.86, topp: 1.12, z: -16.12, b: 2.7, h: 1.2, d: 0.6, typ: 'osynlig', vrid: -0.2 },
    // Två steg upp på varje plats, och aldrig samma saker två gånger.
    rundel(11, -4, HYLLA[0], 3, 'bal'), stapel(11, -7.2, HYLLA[1], 3, 'balar'), rundel(-11, -71, HYLLA[0], 3, 'trumma'), stapel(-11, -74.2, HYLLA[1], 3, 'lador'), rundel(11, -126, HYLLA[0], 2.9, 'sten'), rundel(11, -129.2, HYLLA[1], 2.9, 'torn'),
    stapel(-11, -145, HYLLA[0], 3, 'ror'), stapel(-11, -148.2, HYLLA[1], 3, 'lador'), rundel(11, -205, HYLLA[0], 3, 'pumpa'), rundel(11, -208.2, HYLLA[1], 3.1, 'pumpa'),
    ...bo(-10.5, -127), ...bo(11, -186), ...PA_AKERN,
    { x: 12.2, topp: 1.15, z: -88.5, b: 1.15, h: 1.2, d: 2.6, typ: 'osynlig', vrid: -2.3, form: 'karra' }, { x: 12.4, topp: 1.2, z: -161.5, b: 2.5, h: 1.3, d: 3.5, typ: 'osynlig', vrid: -0.12, form: 'rortrave' }, { x: 12.4, topp: 2.26, z: -161.5, b: 1.2, h: 1.2, d: 3.5, typ: 'osynlig', vrid: -0.12 },
  ],
  runda: [
    { typ: 'silo', x: 11, z: -96, r: 2.3, h: 14 }, appelstam, ...KONER.map(([x, z]) => ({ typ: 'kon' as const, x, z, r: 0.34, h: 0.98 })),
    ...kantstammar(STOVEL, PUMPAN, BREDD).filter((q) => q.z > -397.5 && Math.abs(q.x) < 15.5).map(({ x, z, r }) => ({ typ: 'kropp' as const, x, z, r: r * 1.75, h: 9 })), ...fyndkropp('stovel', STOVEL),
  ],
  blommor: [
    { id: 'p1', x: 0.6, y: 0.1, z: -234.5, r: 1.05, tid: 7, vackare: 'klibb' }, { id: 'p2', x: -0.6, y: 0.1, z: -237.9, r: 1.05, tid: 7 }, { id: 'p3', x: 0.4, y: 0.1, z: -241.3, r: 1.05, tid: 7, vackare: 'klibb' },
  ],
  tunga: [{ id: 'balen', x: 0, z: -195.6, r: 1.4, h: 2.6, till: [0, -200.6], behov: 'bada', blir: 'kvar', utseende: 'bal' }],
  portar: [
    { knapp: { x: -1, z: -179.5, r: 1.6, vem: 'skall' }, block: { x: VALL.grind, topp: 5, z: VALL.z, b: 3, h: 5.5, d: 0.8, typ: 'port' } },
    { knapp: { x: 6.5, z: -181.5, r: 1.4, vem: 'klibb' }, block: { x: 11, topp: 1.4, z: -183.8, b: 1.3, h: 1.6, d: 0.3, typ: 'port' } },
  ],
  vallningar: [FAREN],
  maskiner: [
    {
      // Den står där kanalen tar slut, med plogen precis framför vattnet.
      id: 'traktorn', typ: 'traktor', x: -3.07, z: -14.38, vinkel: 1.463, kor: 'klibb', omr: [-12, 12, -50.4, -10.5], av: [[3, -50.6], [8.5, -52.2]], slut: [11, -44.6, 0.4], vatten: [5.2, -53.6], propp: HOGEN,
      hinder: [{ x: -13.6, z: -15.8, r: 0.7 }, { x: -11.6, z: -15.8, r: 0.7 }, { x: HOGEN[0], z: HOGEN[1], r: 1.3 }, ...PA_AKERN.filter((b) => b.form).map(({ x, z, b, d }) => ({ x, z, r: Math.max(b, d) / 2 }))],
      bro: { x: -3, topp: 0.1, z: -59, b: 2.7, h: 0.6, d: 10.4, typ: 'bro' },
      // Vid västra kanten sticker ett guldben upp ur jorden, en bit utanför spåret.
      delar: [{ gor: 'plog', vag: FARA, borjat: 1.9, aven: [[-11.4, -36.6, 5]], stenar: [[24, 1], [44, 1]] }],
    },
    {
      id: 'lastaren', typ: 'lastare', x: -4, z: -80, vinkel: 0.9, kor: 'skall', omr: [-11.5, 11.5, -104.6, -70], hinder: [{ x: 11, z: -96, r: 2.3 }, { x: -11, z: -73, r: 2.4 }], av: [[3.4, -106], [5, -105.1]], slut: [-9.5, -100, 0.6],
      // Två lass. Där det andra ska ner har ankorna lagt sig.
      delar: [{ gor: 'lasta', x: 8, z: -81 }, { gor: 'tippa', x: 2.1, z: -109 }, { gor: 'lasta', x: 8, z: -81 }, { gor: 'tippa', x: -2.4, z: -109, ankor: ANKORNA }],
      bro: { x: 0, topp: 0.1, z: -112, b: 9, h: 1.5, d: 8.4, typ: 'bro' },
    },
    {
      id: 'gravaren', typ: 'gravare', x: -2, z: -164, vinkel: 0.6, kor: 'skall', omr: [-14, 14, -172, -150], av: [-3, -160.4], slut: [-11, -165.6, -0.6],
      stang: { x: VALL.hal, topp: 1.4, z: VALL.z, b: 1.4, h: 1.9, d: VALL.djup, typ: 'osynlig' },
      delar: [{ gor: 'ta', x: -8.5, z: -161 }, { gor: 'lagg', x: VALL.hal, z: -170.4, byt: true }, { gor: 'ta', x: 5, z: -161 }, { gor: 'lagg', x: VALL.hal, z: -173.4 }],
    },
    // Vid jättepumpan räcker det att hoppa upp på dem i tur och ordning, så gör de resten. De två första tar bort jorden framför den, och den tredje drar loss den.
    { id: 'gravaren2', typ: 'gravare', x: -8.8, z: -258.4, vinkel: 1.1, kor: 'klibb', sjalv: true, omr: [-14, 14, -270, -244], av: [-3, -255], slut: [-8.8, -258.4, 0.2], delar: [{ gor: 'grav', x: -3.3, z: -264.3 }, { gor: 'grav', x: -0.2, z: -262.9 }] },
    { id: 'lastaren2', typ: 'lastare', x: 8.5, z: -252, vinkel: -0.8, kor: 'skall', sjalv: true, efter: 'gravaren2', omr: [-11, 11, -262.4, -247], av: [4.5, -253], slut: [11, -255.5, -2], delar: [{ gor: 'lasta', x: 3, z: -263.9 }, { gor: 'tippa', x: 12.2, z: -259.4 }] },
    {
      id: 'traktorn2', typ: 'traktor', x: 0, z: -253.5, vinkel: 0, kor: 'klibb', sjalv: true, efter: 'lastaren2', omr: [-12, 12, -262, -246], av: [-4, -253], slut: [8.5, -251, -1.4], stang: { x: 0, topp: 5, z: -268, b: 10.4, h: 5.5, d: 1, typ: 'osynlig' },
      delar: [{ gor: 'dra', mot: [0, 1], langd: 2.75 }, { gor: 'dra', mot: [0, 1], langd: 2.75 }],
    },
  ],
  rull: {
    grop: [0, -267.5], x: 0, z: -262, slut: SLUT, ...PUMPAN, bredd: 9.5, efter: 'traktorn2', slar: 'gravaren2',
    hinder: [{ z: -268, x: 0, rx: 1 }, ...GLUGG.map(([z, x]) => ({ z, x, rx: 1.8 }))],
    // Lösa balar som pumpan kör platt. De ligger minst fyra meter från närmaste ben, annars ser benen ut att sitta fast i dem.
    kross: [[4, -280], [-9, -281], [6, -296], [-7, -300], [-3, -314], [7.8, -318.6], [-8.2, -336.4], [2.6, -329.8], [6.6, -352.4], [-6, -350], [5, -364], [-5, -367.6]],
  },
  // Den som äter rovan blir jättestor, och då når även den lilla upp på hyllan intill.
  frukter: [{ x: 7, z: -203.5, sort: 'rova' }],
  godis,
  ben: [{ x: -11.4, y: 0.7, z: -36.6, med: 'plog' }, { x: 7.6, y: 4.8, z: -96, med: 'skopa' }, { x: 11, y: 0.7, z: -186 }],
  skalar: [
    // En per ö.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.5, y: 0, z: -67.5, scen: 1 }, { x: 2.5, y: 0, z: -119.5, scen: 2 }, { x: 2.5, y: 0, z: -246.5, scen: 3 }, { x: 2.5, y: 0, z: -385.5, scen: 3 },
  ],
  hyss: [{ typ: 'pol', x: 6.6, z: -9.6, r: 2.1 }, { typ: 'pol', x: 5.5, z: -127, r: 2.4 }, { typ: 'svamp', x: 9.4, z: -155, r: 1.2 }, { typ: 'pol', x: -6.5, z: -189, r: 2.2 }, { typ: 'svamp', x: 8.6, z: -226.4, r: 1.2 }],
  sak: { ...STOVEL, typ: 'stovel' }, vissling: 1.5,
  gard: { ladugard: [-21.5, -31.5, 0.72], plan: [-19.4, -14, -28.6, -20.6], pump: [-14.9, -24.4], hagar: [{ ruta: [14.6, 26.5, -33, -11.5], djur: 'far', antal: 7 }, { ruta: [14.6, 25, -222, -206], djur: 'gris', antal: 5 }, { ruta: [-27.5, -14.6, -167.2, -150.5], djur: 'ko', antal: 3 }] },
  moment,
});
