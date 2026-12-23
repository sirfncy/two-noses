import { tomBana, type Bana, type Block, type Godis, type Moment } from '../regler/bana';
import { havet, havsregler } from '../regler/havet';
import type { Havsplan, Snackplats } from '../regler/revet';
import { VRAK, type Ubatsplan } from '../regler/vraket';
import { forbiKroken, type HavsMal } from '../regler/simhund';
import type { H2, Krok } from '../regler/simning';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, mark, over, rad, vid } from './delar';

/**
 * Kapitel 4: Korallrevet. Hundarna sitter ihop i en luftslang och simmar som ett lag.
 * Dyket där slangen lyfter och drar, korallporten med de tre pärlorna, manetfältet med strömmen och gångspelet, och till sist ubåten i vraket.
 */
const T = (n: number, k = 0) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** En rund klump av revet. slag är hur den ser ut: en sten, en del av en mur eller en bred bordskorall. */
export interface Rev extends Block { slag: 'sten' | 'mur' | 'bord' }
const sten = (x: number, z: number, topp: number, r: number, slag: Rev['slag'] = 'sten'): Rev => ({ x, topp, z, b: r * 2, h: topp + 0.6, d: r * 2, typ: 'hylla', rund: true, slag });
/** En mur av rev tvärs över hela botten, för hög för att simma över. hal är en öppning. */
const MUR = 2.3;
export function mur(z: number, topp: number, hal?: [number, number]): Rev[] {
  const ut: Rev[] = [], H = BREDD / 2;
  const bit = (a: number, b: number) => {
    // Runda klumpar tätt ihop från a till b. De yttersta slutar precis vid kanterna.
    const n = Math.max(1, Math.ceil((b - a - 2 * MUR) / 2.7));
    for (let k = 0; k <= n; k++) { const x = a + MUR + ((b - a - 2 * MUR) * k) / n, inre = k > 0 && k < n; ut.push(sten(x, z + (inre ? (T(z, k) - 0.5) * 0.5 : 0), topp + T(z, k + 9) * 1.5 * Math.min(1, Math.abs(x) / 5), MUR, 'mur')); }
  };
  if (hal) bit(-H - 1, hal[0]), bit(hal[1], H + 1);
  else bit(-H - 1, H + 1);
  return ut;
}
/** Reven längs sidorna, från z0 till z1. fri är platser som ska vara tomma: sida, z och hur långt åt båda hållen. */
function sidor(z0: number, z1: number, fri: [sida: -1 | 1, z: number, halv: number][] = []): Rev[] {
  const ut: Rev[] = [];
  for (const s of [-1, 1] as const) for (let z = z0 - 1.5 - (s > 0 ? 1.6 : 0), n = 0; z > z1 + 1; z -= 3.4 + T(n, z0 + s) * 1.4, n++) {
    if (fri.some(([sida, zf, halv]) => sida === s && Math.abs(z - zf) < halv + 2)) continue;
    const r = 1.9 + T(n, z0 + s + 3) * 0.9;
    ut.push(sten(s * (14.3 - T(n, z0 + s + 5) * 0.9), z, 2.2 + T(n, z0 + s + 7) * 4.4, r));
  }
  return ut;
}
/** Godis i en båge, som ett simtag. */
const bage = (scen: number, n: number, [x0, y0, z0]: [number, number, number], [x1, y1, z1]: [number, number, number], hojd: number): Godis[] =>
  Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return vid(scen, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * hojd, z0 + (z1 - z0) * f); });

// ---------- Platserna ----------
const SNACKOR: Snackplats[] = [
  { id: 'snacka0', x: -7.5, y: 0, z: -118, vrid: 0.5, hall: { x: -9.3, z: -116.4 } },
  { id: 'snacka1', x: 8.4, y: 3.2, z: -127, vrid: -0.45, hall: { x: 10.2, z: -125.5 } },
  { id: 'snacka2', x: -5.2, y: 0, z: -138.4, vrid: 0.2, hall: { x: -7.1, z: -137.2 } },
];
/** Där bubblorna, maneten och de andra sakerna väntar. Bilden och testerna läser samma platser. */
export const PLATS = { mur1: -45, padda: -74, mur2: -187, grind: -230, bat: -105.5, port: -148, kam: -250, avsats: { x: 8.6, z: -127.4, r: 3.1, topp: 3.2 } };
const PLAN: Havsplan = {
  spon: [{ x: 0, z: -25.5, h: 3.1, godis: 9 }, { x: 3.4, z: -28.6, h: 3.6, godis: 10 }, { x: -3.2, z: -31.4, h: 3.3, godis: 11 }],
  propp: { x: 0, z: -39, r: 0.6, pelare: { r: 2.7, topp: 6.7, fram: 9.5 } },
  ankare: { x: 0, z: -63.5, till: -67, padda: { x: 0, z: PLATS.padda, r: 2.7 } },
  jatte: { x: -8.6, z: -100, r: 1.75, ben: 0 },
  bat: { x: 0, z: PLATS.bat, ut: 2.4 },
  snackor: SNACKOR,
  lockbeten: [[-9.6, 0, -135.6], [-1.6, 0, -139.6], [-8.6, 0, -140.6], [-2.4, 0, -135.4]],
  port: { x: 0, topp: 9, z: PLATS.port, b: 6, h: 9.5, d: 1.6, typ: 'port' },
  maneter: [
    { x: -3.4, y: 1.7, z: -166, r: 1.15, kraft: [7.6, 6] }, { x: 3, y: 1.9, z: -169.5, r: 1.25, kraft: [8.2, 6.4] }, { x: -1.6, y: 1.8, z: -173.4, r: 1.2, kraft: [8.2, 6.4] }, { x: 7.2, y: 2.1, z: -174.6, r: 1.05, kraft: [8.6, 6.8] },
    { x: 0, y: 2.1, z: -181, r: 2.3, kraft: [13.2, 8.6] },
  ],
  strom: { z0: -197, z1: -211, fart: 5.4, lugnt: [-5, -9.6], ring: { x: 9.4, z: -204 }, ben: 1 },
  spel: { x: 0, z: -219.5, r: 0.85, port: { x: 0, topp: 9, z: PLATS.grind, b: 6, h: 9.5, d: 1, typ: 'port' } },
  ballong: { x: 0, y: 1.9, z: -245.6, topp: 9.4, till: -252.2 },
  hyss: { blasfiskar: [[-9.4, 2.3, -24.5], [10.2, 2.4, -112], [-9.8, 2.2, -215]], krabbor: [{ x: 2.6, z: -112 }], tang: [{ x: 4.4, z: -51.6 }, { x: -6.4, z: -193 }] },
  murar: [PLATS.mur1, PLATS.padda, PLATS.bat, PLATS.port, PLATS.mur2, PLATS.grind, PLATS.kam],
};

/** Ytan, och sandbanken i viken där ubåten lägger till. */
export const YTAN = 24, BANK = { z0: -286, z1: -306, topp: 24.4 };
/** Numret på det första godiset i vraket. De ligger sist i listan. */
const FORSTA = 75;
const I_VRAKET: [u: number, v: number][] = [[-10, 4.1], [-6, 3], [3.4, 2.3], [5, 3.6], [8.4, 2.2], [12.6, 4], [10.8, 6.6], [12.6, 8], [5, 8.6], [1.6, 7.6], [-0.6, 9.6], [-2.8, 7.7], [-9.2, 9.5], [-11.4, 8]];
/** På vägen upp: varannat får den stora styra till, och varannat ligger i en manet som den lilla ska lysa på. */
const PA_VAGEN: [x: number, y: number, z: number][] = [[-12.6, 15.2, -265.8], [-16.5, 17.4, -269], [-10.6, 19, -271.4], [-3.2, 19.2, -273.5], [-0.4, 21.8, -276.2], [-6.4, 21.9, -278.4]];
/** Lyktmaneter utan godis, så att den lilla har något att tända hela vägen upp. */
const LYKTOR: [x: number, y: number, z: number][] = [[-6.6, 14, -266.2], [-4.6, 17, -271], [-9.8, 21.6, -275.2], [4.4, 21, -277], [-2.4, 22.3, -280]];
/** Den breda korallen som ubåten har fastnat på. */
export const BORDET = { x: -10.4, z: -258.4, topp: 1.1, r: 3.4 };
export const UBATEN: Ubatsplan & { z: number } = {
  z: VRAK.z + 3, start: { u: -10.6, v: 1.8 }, ombord: [[-8.7, -257.9], [-12.1, -257.9]], yta: YTAN - 0.25, strand: { x: 0, z: BANK.z0 + 4.8, topp: BANK.topp, land: BANK.z0 - 1.6 }, ben: 2,
  godis: I_VRAKET.map(([u, v], i) => ({ n: FORSTA + i, u, v })), luftgodis: [...PA_VAGEN.map(([x, y, z], i) => ({ n: FORSTA + I_VRAKET.length + i, x, y, z, lykta: i % 2 === 1 })), ...LYKTOR.map(([x, y, z]) => ({ n: -1, x, y, z, lykta: true }))],
};

// ---------- Momenten ----------
const dra = (krok: (v: Varld) => Krok, hall: 'upp' | 'fram') => (v: Varld, i: H2): HavsMal => {
  const k = krok(v), { simning } = havet(v)!, h = v.hundar[i];
  if (simning.krok !== k) return forbiKroken(v, i, k);
  // Slangen ligger runt den. Håll dig på din sida och dra. Den som har kommit längst fram tar det lugnare, annars dras den andra bakåt genom slangen.
  const s = Math.sign(h.x - k.x) || (i ? 1 : -1), fore = v.hundar[i ? 0 : 1].z - h.z;
  return hall === 'upp' ? { x: k.x + s * (k.r + 1.5), z: k.z - 0.9, nara: 1.6, upp: true } : { x: h.x, z: h.z, drag: [Math.max(-0.25, Math.min(0.25, (k.x + s * 1.3 - h.x) * 0.5)), -1 + Math.max(0, Math.min(0.5, fore * 0.8))] };
};
const revet = (v: Varld) => havet(v)!.revet;
/** Är båda förbi muren är det som skulle öppna den löst, hur de än kom dit. Annars skulle de skickas tillbaka till ett pussel som de inte längre når. */
const FORBI = { mur1: PLATS.mur1 - 3.4, padda: PLATS.padda - 3.4, bat: PLATS.bat - 2.4, port: PLATS.port - 3, mur2: PLATS.mur2 - 3.2, grind: PLATS.grind - 2.6, kam: PLATS.kam - 2.6 };
/** Den stora håller upp skalet, och den lilla väcker snäckan med ett skall och simmar in efter pärlan. */
function snackan(nr: number, scen: number): Moment {
  const p = SNACKOR[nr], q = (v: Varld) => revet(v).snackor[nr];
  return {
    id: p.id, scen, x: p.x, z: p.z, klar: (v) => q(v).tagen || over(v, FORBI.port),
    skall: (v): HavsMal => {
      const s = q(v), [fx, fz] = s.fore(2.6);
      if (s.haller && s.glipa > 0.7) return { x: p.x, z: p.z, y: p.y + 0.1, nara: 0.1 };
      return { x: fx, z: fz, y: p.y, nara: 0.7, gor: s.vaken < 2 && !s.haller ? 'skall' : undefined };
    },
    klibb: (v): HavsMal => ({ ...p.hall, y: p.y, nara: 0.45, gor: q(v).vaken > 0 ? 'hall' : undefined }),
  };
}
/** Simma vidare förbi z. Den här delen går av sig själv, men båda ska med. vid är där det händer. */
const vidare = (id: string, scen: number, z: number, vid: number, mal: (v: Varld, i: H2) => HavsMal | null): Moment => ({ id, scen, z: vid, direkt: true, klar: (v) => over(v, z), skall: mal, klibb: mal });
const sid = (i: H2) => (i ? 1 : -1);

const moment: Moment[] = [
  { id: 'proppen', scen: 0, x: 0, z: PLAN.propp!.z, klar: (v) => revet(v).propp!.borta || over(v, FORBI.mur1), skall: dra((v) => revet(v).propp!.krok, 'upp'), klibb: dra((v) => revet(v).propp!.krok, 'upp') },
  vidare('muren', 0, FORBI.mur1, PLAN.propp!.z, (v, i) => (v.hundar[i].z > PLATS.mur1 + (v.hundar[i ? 0 : 1].z < PLATS.mur1 ? 3 : 0.5) && v.hundar[i].y < 6.4 ? { x: sid(i) * 0.9, z: PLAN.propp!.z - 0.4, nara: 0.3 } : { x: sid(i), z: PLATS.mur1 - 6 })),
  { id: 'ankaret', scen: 0, x: 0, z: PLAN.ankare!.z, klar: (v) => revet(v).ankare!.los || over(v, FORBI.padda), skall: dra((v) => revet(v).ankare!.krok, 'fram'), klibb: dra((v) => revet(v).ankare!.krok, 'fram') },
  vidare('paddan', 0, FORBI.padda, PLATS.padda, (v, i) => (revet(v).ankare!.tid > 1.6 ? { x: sid(i), z: PLATS.padda - 6 } : { x: sid(i) * 1.6, z: PLATS.padda + 5.4 })),
  { id: 'jattemusslan', scen: 1, x: PLAN.jatte!.x, z: PLAN.jatte!.z, extra: true, klar: (v) => v.ben.has(PLAN.jatte!.ben), skall: dra((v) => revet(v).jatte!.krok, 'upp'), klibb: dra((v) => revet(v).jatte!.krok, 'upp') },
  (() => {
    const mal = (v: Varld, i: H2): HavsMal => { const b = revet(v).bat!, [x, z] = b.plats(i); return { x, z, nara: 0.4, gor: b.luft[b.ande(i)] < 1 ? 'skall' : undefined }; };
    return { id: 'baten', scen: 1, x: 0, z: PLATS.bat + 1.7, klar: (v: Varld) => revet(v).bat!.loss || over(v, FORBI.bat), skall: mal, klibb: mal };
  })(),
  vidare('natet', 1, FORBI.bat, PLATS.bat, (v, i) => (revet(v).bat!.fri ? { x: sid(i), z: PLATS.bat - 6 } : { x: sid(i) * 1.7, z: PLATS.bat + 4 })),
  snackan(0, 1), snackan(1, 1), snackan(2, 1),
  vidare('porten', 1, FORBI.port, PLATS.port, (v, i) => (revet(v).oppen >= 1 ? { x: sid(i), z: PLATS.port - 6 } : { x: sid(i) * 1.5, z: PLATS.port + 4 })),
  vidare('maneten', 2, FORBI.mur2, PLAN.maneter[4].z, (v, i) => {
    const h = v.hundar[i], m = PLAN.maneter[4];
    if (h.y > 6 || h.z < PLATS.mur2 + 2) return { x: sid(i), z: PLATS.mur2 - 6 };
    // Den stora hänger i slangen vid kanten när den lilla redan är uppe.
    const van = v.hundar[i ? 0 : 1];
    return van.y > 6 || van.z < PLATS.mur2 + 1 ? { x: h.x, z: PLATS.mur2, y: 5.4 } : { x: m.x + sid(i) * 0.8, z: m.z, y: m.y - 0.5, nara: 0.4 };
  }),
  {
    id: 'ringen', scen: 2, x: PLAN.strom!.ring.x, z: PLAN.strom!.ring.z, extra: true, klar: (v) => v.ben.has(PLAN.strom!.ben),
    klibb: () => ({ x: PLAN.strom!.ring.x, z: PLAN.strom!.ring.z, nara: 0.5, gor: 'hall' }),
    skall: (v): HavsMal => (revet(v).strom!.dampad > 0.8 ? { x: 12.6, z: PLAN.strom!.ring.z, y: 0.4, nara: 0.2 } : { x: PLAN.strom!.ring.x - 2, z: PLAN.strom!.ring.z + 1.2, nara: 0.8 }),
  },
  (() => {
    const k = (v: Varld) => revet(v).spel!, mal = (v: Varld, i: H2): HavsMal => {
      const q = k(v), h = v.hundar[i];
      return havet(v)!.simning.krok === q.krok ? { x: h.x, z: h.z, runt: { x: q.p.x, z: q.p.z, r: 2.4 } } : forbiKroken(v, i, q.krok);
    };
    return { id: 'spelet', scen: 2, x: 0, z: PLAN.spel!.z, klar: (v: Varld) => k(v).klar || over(v, FORBI.grind), skall: mal, klibb: mal };
  })(),
  vidare('grinden', 2, FORBI.grind, PLATS.grind, (v, i) => (revet(v).spel!.tid > 1.2 ? { x: sid(i), z: PLATS.grind - 6 } : { x: sid(i) * 1.6, z: PLATS.grind + 4 })),
  (() => {
    const b = (v: Varld) => revet(v).ballong!, p = PLAN.ballong!, forbi = (v: Varld, i: H2): HavsMal | null => (v.hundar.some((h) => h.z < PLATS.kam - 1.8) || (v.hundar[i].y > 6.6 && !b(v).haller) ? { x: sid(i) * 1.2 - 2, z: PLATS.kam - 6 } : null);
    return {
      id: 'ballongen', scen: 3, x: p.x, z: p.z, klar: (v: Varld) => over(v, FORBI.kam),
      klibb: (v: Varld, i: H2): HavsMal => forbi(v, i) ?? (b(v).haller ? { x: v.hundar[i].x, z: v.hundar[i].z, nara: 9, gor: 'hall' } : { x: p.x + 0.5, z: p.z + 0.8, nara: 0.4, gor: b(v).hemma ? 'hall' : undefined }),
      skall: (v: Varld, i: H2): HavsMal => forbi(v, i) ?? { x: b(v).x - 1.5, z: b(v).z + 0.9, nara: b(v).y > 3 ? 9 : 0.8, gor: b(v).haller && b(v).stor < 0.62 ? 'skall' : undefined },
    };
  })(),
  (() => {
    const mal = (v: Varld, i: H2): HavsMal | null => { const [x, z] = UBATEN.ombord[i]; return v.hundar[i].ombord ? null : { x, z, nara: 0.6, gor: 'skall' }; };
    return { id: 'ubaten', scen: 3, x: -10.4, z: UBATEN.z + 1, klar: (v: Varld) => havet(v)!.ubat!.framme, skall: mal, klibb: mal };
  })(),
  ...fynd('paraply', 3, BANK.z1 + 6.5),
];

// ---------- Godis: 25 per scen ----------
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const godis: Godis[] = [
  // 1. Dyket
  ...bage(0, 6, [-1.4, 0.8, -4.5], [1.2, 0.8, -11.5], 2.4), ...rad(0, 3, -16.6, -16.6, (i) => i * 2.6 - 2.6, 3.3),
  ...PLAN.spon.map((p) => vid(0, p.x, p.h - 0.5, p.z, { egen: true })),
  ...[2.6, 4.8, 7].map((y) => vid(0, 0, y, -39.4)), vid(0, 0, 8.4, -44.6), vid(0, 10.6, 0.7, -21.5), vid(0, -10.4, 0.7, -34), vid(0, 6.4, 0.7, -52), vid(0, 0, 0.8, -58), vid(0, 0, 0.8, -74),
  vid(0, -10.2, 0.6, -8.5, { dold: true }), vid(0, 9.6, 0.6, -33.5, { dold: true }), vid(0, 8.6, 0.6, -56.5, { dold: true }), vid(0, -8.4, 0.6, -68.5, { dold: true }),
  // 2. Korallporten: uppför terrasserna, ett simtag till bordet där den andra snäckan står, och ett till hem igen.
  ...[[-3.6, 1.8, -91.2], [4.6, 2, -89.5], [8.2, 3.2, -92.4], [0.4, 2.6, -93.6], [4.2, 3.8, -96.6]].map(([x, y, z]) => vid(1, x, y, z)), ...[-1.8, 1.8].map((x) => vid(1, x, 0.7, -110)),
  ...bage(1, 5, [-3.6, 0.8, -121.4], [4.6, 3.6, -126], 1.7), vid(1, 10.4, 3.9, -129), ...bage(1, 4, [4, 1.4, -131.4], [-1.6, 1, -133.4], 2.6), vid(1, 2.6, 0.7, -138.6), vid(1, 0, 0.8, -145), vid(1, 0, 0.8, -151.6),
  vid(1, -10, 0.6, -88, { dold: true }), vid(1, 10.4, 0.6, -101, { dold: true }), vid(1, -10.6, 0.6, -112, { dold: true }), vid(1, 10.4, 0.6, -119, { dold: true }), vid(1, 9.8, 0.6, -138.8, { dold: true }),
  // 3. Manetfältet: ett där varje studs är som högst, tre över muren, tre i strömmen och resten runt gångspelet.
  vid(2, 0, 0.7, -161.8), vid(2, -2, 0.7, -163.6), ...PLAN.maneter.slice(0, 4).map((m) => vid(2, m.x, 5, m.z - 2.2)), vid(2, 0, 7.4, -184), vid(2, 0, 8.4, -187), vid(2, 0, 7.2, -190.4),
  ...bage(2, 4, [-4.4, 1, -192.4], [4.4, 1, -194.6], 2.4), ...[[-6, -200.4], [-1, -204], [4, -207.6]].map(([x, z]) => vid(2, x, 0.8, z)), ...[-4.6, 4.6].map((x) => vid(2, x, 0.7, -215.4)), vid(2, 0, 0.8, -225.4), vid(2, 0, 0.8, -233), ...[-3, 3].map((x) => vid(2, x, 0.7, -235.4)),
  vid(2, 12.4, 4.9, -201.2, { dold: true }), vid(2, -10.4, 0.6, -177, { dold: true }), vid(2, -10.2, 0.6, -223.4, { dold: true }),
  // 4. Ubåten: i vraket och på vägen upp delar ubåten ut dem. Sedan ett över kammen och ett på sandbanken.
  ...I_VRAKET.map(([u, v]) => vid(3, VRAK.x + u, VRAK.y + v, VRAK.z, { egen: true })), ...PA_VAGEN.map(([x, y, z]) => vid(3, x, y, z, { egen: true })),
  vid(3, 0.3, 8.8, -250), vid(3, -3.6, BANK.topp + 0.7, -294.6), vid(3, 10.4, 0.6, -242.6, { dold: true }), vid(3, -10.2, 0.6, -244.6, { dold: true }), vid(3, 7.4, BANK.topp + 0.6, -301.4, { dold: true }),
];

export const korallrevet: Bana = tomBana({
  id: 'korallrevet', nr: 'Kapitel 4', namn: 'Korallrevet', bredd: BREDD, zMin: BANK.z1, zMax: 6, start: [0, 0, 0], miljo: 'hav',
  scener: ['Dyket', 'Korallporten', 'Manetfältet', 'Ubåten'], nasta: { nr: 'Kapitel 5', namn: 'Godisfabriken' }, vissling: 2.5, sak: { x: 0, y: BANK.topp, z: BANK.z1 + 6.5, typ: 'paraply' },
  block: [
    mark(6, -82), mark(-82, -158), mark(-158, -238), mark(-238, -285.4), mark(BANK.z0, BANK.z1, BANK.topp),
    // 1. Ett lågt rev tvärs över, muren med bubbelpelaren och öppningen där sköldpaddan sitter.
    ...sidor(4, -41), ...([[-10.6, -17.4, 2.8, 2.9], [-6.2, -15.8, 2.1, 2.6], [-2, -17, 1.7, 2.5], [2.4, -16.2, 2.3, 2.7], [6.9, -17.6, 1.6, 2.6], [11, -16.4, 2.7, 2.8]] as const).map(([x, z, t, r]) => sten(x, z, t, r)),
    ...mur(PLATS.mur1, 7), ...sidor(-49, -71), ...mur(PLATS.padda, 7, [-3, 3]),
    // 2. Terrasser upp och ner, och sedan salen med snäckorna.
    ...sidor(-78, -102, [[-1, -100, 3]]), ...mur(PLATS.bat, 7, [-3.2, 3.2]), ...sidor(-109, -145, [[1, -127, 3], [-1, -137, 4]]), ...([[4.6, -89.5, 1.3, 2.5], [8.2, -92.4, 2.5, 2.4], [0.4, -93.6, 1.9, 2.3], [4.2, -96.6, 3.1, 2.6], [-3.6, -91.2, 1.1, 2]] as const).map(([x, z, t, r]) => sten(x, z, t, r)),
    sten(PLATS.avsats.x, PLATS.avsats.z, PLATS.avsats.topp, PLATS.avsats.r, 'bord'), ...mur(PLATS.port, 7.4, [-3, 3]),
    // 3. Muren vid den stora maneten, hålet där strömmen kommer ut och grinden vid gångspelet.
    ...sidor(-152, -183), ...mur(PLATS.mur2, 7.3), ...sidor(-191, -226, [[1, -204, 3.4]]), sten(12.4, -201.2, 4.2, 1.8), sten(12.4, -206.8, 4.6, 1.8), ...mur(PLATS.grind, 7.4, [-3, 3]),
    // 4. Hyllan framför ubåten. Vraket går det inte att simma in i, och från sandbanken går det inte att gå ut i vattnet.
    ...sidor(-234, -246), ...mur(PLATS.kam, 7.2), sten(BORDET.x, BORDET.z, BORDET.topp, BORDET.r, 'bord'),
    { x: 0, topp: 15, z: -261.4, b: BREDD, h: 16, d: 1, typ: 'osynlig' }, { x: 0, topp: 30, z: BANK.z0 + 0.4, b: BREDD, h: 6, d: 0.8, typ: 'osynlig' },
  ],
  godis,
  ben: [{ x: PLAN.jatte!.x, y: 1, z: PLAN.jatte!.z, egen: true }, { x: 12.6, y: 1, z: PLAN.strom!.ring.z }, { x: -12, y: 8, z: VRAK.z, egen: true }],
  skalar: [{ x: 0, y: 0, z: 0, scen: 0 }, { x: 2.9, y: 0, z: -84, scen: 1 }, { x: -2.9, y: 0, z: -160, scen: 2 }, { x: 2.9, y: 0, z: -240, scen: 3 }, { x: -2.9, y: BANK.topp, z: -291.5, scen: 3 }],
  moment,
  egna: havsregler(PLAN, UBATEN),
});
