import { INST } from '../installningar';
import { tomBana, type Block, type Godis, type Moment } from '../regler/bana';
import { iOknen, oknen, type Okenplan } from '../regler/oknen';
import type { Stolpe } from '../regler/oken/solen';
import type { Varld } from '../regler/varld';
import { BREDD, fynd, over, rad, vid } from './delar';

/**
 * Kapitel 8: Öknen. Solen går att flytta, spegla, fånga och till sist flyga rakt ut i.
 * Soluren där skuggan är vägen, oasen med kamelerna och ormen, pyramiden med solbollen och timglaset, och den flygande mattan.
 */
const H = BREDD / 2;
/** Ett stycke mark mellan x0 och x1 och från z0 (närmast kameran) till z1. Bilden till det ritas i `oken/sand.ts`. */
const flak = (x0: number, x1: number, z0: number, z1: number, topp: number, h = topp + 3, typ: Block['typ'] = 'osynlig'): Block => ({ x: (x0 + x1) / 2, topp, z: (z0 + z1) / 2, b: x1 - x0, h, d: z0 - z1, typ });
/** Marken runt en vattenskål. Bara den här sortens mark vet datorns hund att den kan dricka på. */
const skalmark = (z0: number, z1: number, topp: number, halv = H - 0.5) => flak(-halv, halv, z0, z1, topp, 1, 'mark');

// ---------- 1. Soluret ----------
/** Den spegelblanka dammen mitt i, sanden på var sin sida om den och platsen framför solporten. */
export const DAMM = { x0: -2.2, x1: 5, z0: -13.4, z1: -37.2 } as const;
const SAND = { v0: -11, v1: -35, h0: -13, h1: -38, natt0: -54, natt1: -84.2 } as const;
/** Obelisken, vars skugga är vägen till ön. */
export const OBELISK: Stolpe = { id: 'obelisk', x: -4.5, z: -20.4, h: 7, r: 0.95, topp: 1.5 };
const VISARE = { x: 3, z: -9, r: 2.5, fran: -0.17, till: -3.32 };
const O: [number, number, number] = [-3.06, -28.6, 2.2];
/** Skuggorna tvärs över den högra vägen. Pelarna i dammen pekar åt höger och de bortom vägen åt vänster. */
const RAD: Okenplan['solur']['rad'] = [{ id: 'skugga1', z: -16.55, timme: 0 }, { id: 'skugga2', z: -21.55, timme: 1 }, { id: 'skugga3', z: -27.05, timme: 0 }, { id: 'skugga4', z: -33.05, timme: 1 }];
const PELARE: Stolpe[] = RAD.map(({ id, z, timme }) => ({ id, x: timme ? 4.1 : 14.9, z, h: 7.2, r: 0.95, topp: 1.1 }));
/** Stenarna i sanden bakom solporten, där man väntar om solen kommer tillbaka. */
const VILSTENAR: [number, number, number][] = [[-5.2, -63.5, 1.45], [4.6, -63.8, 1.45], [-3.6, -74.6, 1.45], [5.8, -74.4, 1.45]];

export const OKEN: Okenplan = {
  hetta: {
    falt: [[-H - 1, DAMM.x0, SAND.v1, SAND.v0], [DAMM.x1, H + 1, SAND.h1, SAND.h0], [-H - 1, H + 1, SAND.natt1, SAND.natt0]],
    stenar: [O, ...VILSTENAR],
    stolpar: [OBELISK, ...PELARE],
    socklar: [[OBELISK.x, OBELISK.z, 2.2, 1.9]],
  },
  solur: { visare: VISARE, o: O, lyssnar: { x: O[0], z: O[1], r: 2.4 }, rad: RAD, vag: { x: 8.6, vanster: DAMM.x1, fran: SAND.h0, till: SAND.h1 }, fram: SAND.v0, bortom: SAND.v1 },
  port: { z: -51, b: 6, sol: [0, 8.6, 2.6], snacka: [-6.4, -46.6], rep: [6.6, -46.8], slut: SAND.natt1 },
  dyn: { x: 12.7, z: -33.05, r: 0.9, stolpe: 'skugga4', tag: 2 },
  hinder: [{ x: VISARE.x, y: 0, z: VISARE.z, r: 0.95, h: 1.5 }],
};

const block: Block[] = [
  // Framför soluret, sanden till vänster om dammen, stigen till höger om den, och allt bortom.
  skalmark(14, -10, 0), flak(-H, H, -10, DAMM.z0, 0), flak(-H, DAMM.x0, DAMM.z0, DAMM.z1, 0), flak(DAMM.x1, H, DAMM.z0, DAMM.z1, 0), flak(-H, H, DAMM.z1, -88, 0), skalmark(-88, -99, 0),
  // Ön, som sticker ut en bit i dammen.
  { x: O[0], topp: 0, z: O[1], b: O[2] * 2, h: 3, d: O[2] * 2, typ: 'osynlig', rund: true },
  // Muren med solporten.
  { x: -(H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' }, { x: (H + OKEN.port.b / 2) / 2, topp: 6, z: OKEN.port.z, b: H - OKEN.port.b / 2, h: 6.2, d: 1.2, typ: 'mur' },
];

const godis: Godis[] = [
  ...rad(0, 4, 2, -5, (i) => -3 + i * 0.4), vid(0, 8, 0.7, -40), vid(0, -8, 0.7, -40, { dold: true }),
];

const o = iOknen, moment: Moment[] = [
  {
    id: 'visaren', scen: 0, x: VISARE.x, z: VISARE.z, klar: (v) => o(v).solur.framme || over(v, SAND.h1),
    // Den lilla går i skuggan, nästan längst ut.
    skall: (v) => { const [ax, az, bx, bz] = o(v).sol.skuggan(OBELISK), f = 0.93; return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, nara: 0.35 }; },
    klibb: (v) => { const [x, z] = o(v).solur.spets(0.4); return { x, z, nara: 0.5, gor: 'hall' }; },
  },
  {
    id: 'timmarna', scen: 0, x: O[0], z: O[1], nara: 26, direkt: true, klar: (v) => over(v, SAND.v1) && v.hundar[v.med('klibb')].z < SAND.h1,
    // Den lilla skäller när vännen står längst fram i sin skugga. Är vännen över går den själv vidare.
    skall: (v) => {
      const q = o(v).solur, van = v.hundar[v.med('klibb')];
      return van.z < SAND.h1 ? { x: O[0] - 1, z: SAND.v1 - 1.6 } : { x: O[0], z: O[1], nara: 0.9, gor: q.redo > 0.3 ? 'skall' : undefined };
    },
    klibb: (v, i) => {
      const q = o(v).solur, h = v.hundar[i], n = q.nr(h), nu = RAD[n], nasta = RAD[n + 1], x = OKEN.solur.vag.x;
      if (h.z < SAND.h1 - 0.8) return null;
      if (!nasta) return { x, z: SAND.h1 - 1.4 };
      if (o(v).sol.svalt(x, nasta.z) === nasta.id) return { x, z: nasta.z - 0.1, nara: 0.25 };
      return { x, z: nu ? nu.z - 0.35 : SAND.h0 + 0.5, nara: 0.25 };
    },
  },
  {
    id: 'solporten', scen: 0, z: -46.6, klar: (v) => o(v).port.oppen > 0,
    // Den lilla skäller upp sin halva tre hack, och det sista när vännens halva är på väg in.
    skall: (v) => { const q = o(v).port; return { x: OKEN.port.snacka[0] + 0.3, z: OKEN.port.snacka[1] + 1.7, nara: 0.6, gor: q.hack < INST.oken.mane.hack - 1 || q.gul > 0.6 ? 'skall' : undefined }; },
    klibb: (v) => { const q = o(v).port; return { x: OKEN.port.rep[0] - 0.4, z: OKEN.port.rep[1] + 1.4, nara: 0.4, gor: q.hack >= 2 || q.haller ? 'hall' : undefined }; },
  },
  {
    id: 'natten', scen: 0, z: -66, direkt: true, nara: 26, klar: (v) => over(v, SAND.natt1),
    skall: (v, i) => o(v).port.dit(i, -1), klibb: (v, i) => o(v).port.dit(i, 1),
  },
  ...fynd('fyndet', 0, -95),
];

export const oken = tomBana({
  id: 'oken', miljo: 'oken', nr: 'Kapitel 8', namn: 'Öknen', nasta: { nr: 'Kapitel 9', namn: 'Dinosauriedjungeln' }, vissling: 5,
  start: [0, 0, 5], bredd: BREDD, zMin: -99, zMax: 12,
  scener: ['Soluret', 'Oasen', 'Pyramiden', 'Mattan'],
  block, godis, ben: [{ x: 12.7, y: 0.9, z: -33.05 }], skalar: [{ x: -6.4, y: 0, z: 1.5, scen: 0 }, { x: 3.4, y: 0, z: -92.5, scen: 1 }],
  sak: { x: 0, z: -96, typ: 'solglasogon' },
  moment,
  egna: oknen(OKEN, [{ id: 'solporten', z: OKEN.port.z }]),
});
export const vidSolen = (v: Varld) => o(v).sol;
