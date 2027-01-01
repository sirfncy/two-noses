import * as THREE from 'three';
import { INST } from '../../installningar';
import { iOknen } from '../../regler/oknen';
import type { HundLage, Varld } from '../../regler/varld';
import { AVSATS, GROTTA, OKEN, PYRAMID } from '../../varldar/oknen';
import { dimma } from '../former';
import type { Bilden } from '../kapitelvy';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';
import { sol } from './farg';
import { Okenhimmel } from './himmel';

/**
 * Ljuset genom kapitlet: ljus morgon vid soluret, svart i grottan, vit middag i oasen, guldmörker i pyramiden och solnedgång på toppen.
 * Solen i bilden är samma sol som i reglerna, så att skuggorna som syns är precis de som är svala.
 * Allt glider med hundarna. På mattan räknas platsen längs vägen i stället, från -582 i kammaren till -682 på taket. Därefter går solen ner.
 */
interface Stund { z: number; topp: string; dis: string; glod: string; upp: string; ner: string; luft: number; solf: string; sol: number; /** Hur högt solen ritas på himlen, i radianer. */ hojd: number; /** 1 när allt långt bort är gömt. */ inne: number }
const MORGON = { topp: '#74bfe8', dis: '#ffdcb4', glod: '#fff3cd', upp: '#cfdcff', ner: '#e9a988', luft: 1.42, solf: '#ffe2b2', sol: 2.75, hojd: 0.2, inne: 0 }, MIDDAG = { topp: '#3fabe4', dis: '#fdeccb', glod: '#fffbe6', upp: '#d9ebff', ner: '#f0bf8c', luft: 1.5, solf: '#fff0cd', sol: 2.75, hojd: 0.42, inne: 0 };
/** Natten i scenen dit, när stjärnan faller, och gryningen när den rutschar nerför dynen. */
const NATT = { topp: '#12164a', dis: '#4a4f9e', glod: '#6f73c4', upp: '#6d85ff', ner: '#4a49a8', luft: 1.5, solf: '#9db4ff', sol: 1.5, hojd: -0.3, inne: 0 }, GRYNING = { topp: '#4a63b8', dis: '#f2a58e', glod: '#ffd9a0', upp: '#c3bdf5', ner: '#c98a86', luft: 1.3, solf: '#ffc49a', sol: 1.9, hojd: -0.02, inne: 0 };
const GROTT = { topp: '#0b0716', dis: '#0b0716', glod: '#1a1026', upp: '#b9aee0', ner: '#a9765c', luft: 1.5, solf: '#ffd9a4', sol: 1.05, hojd: 0.3, inne: 1 };
const GULD = { topp: '#170f2b', dis: '#1c1232', glod: '#3a2348', upp: '#9c8fe0', ner: '#8a5a3c', luft: 1.05, solf: '#ffd58a', sol: 1.15, hojd: 0.5, inne: 1 }, KVALL = { topp: '#5a63b8', dis: '#ff9f6b', glod: '#ffe08a', upp: '#c3b4ff', ner: '#ff9a78', luft: 1.3, solf: '#ffb469', sol: 2.7, hojd: 0.075, inne: 0 };
/** Solen går ner medan tidsmaskinen kommer upp. */
const SKYMNING = { topp: '#2a2f7e', dis: '#d9767c', glod: '#ffb074', upp: '#a7a2f2', ner: '#c87d8e', luft: 1.22, solf: '#d7a6ff', sol: 1.35, hojd: -0.05, inne: 0 };
const STUNDER: Stund[] = [
  { z: 100, ...NATT }, { z: 66, ...NATT }, { z: 32, ...GRYNING }, { z: 7, ...MORGON },  { z: -34, ...MORGON }, { z: -42, ...MORGON, luft: 2.05 }, { z: -50, ...MORGON, luft: 2.05 }, { z: -58, ...MORGON }, { z: GROTTA.z0 + 5, ...MORGON }, { z: GROTTA.z0 - 2.2, ...GROTT }, { z: GROTTA.z1 + 1.6, ...GROTT }, { z: GROTTA.z1 - 2.4, ...MIDDAG, luft: 1.85 }, { z: GROTTA.z1 - 12, ...MIDDAG }, { z: -332, ...MIDDAG }, { z: -378, ...MIDDAG, sol: 2.6 }, { z: PYRAMID.port + 1, ...MIDDAG, sol: 2.3, luft: 1.35 }, { z: PYRAMID.port - 7, ...GULD, luft: 1.15 }, { z: PYRAMID.sal - 4, ...GULD },
  { z: -455, ...GULD }, { z: -466, ...GULD, luft: 1.12, sol: 1.25 }, { z: -582, ...GULD, luft: 1.12, sol: 1.25 }, { z: -652, ...GULD, luft: 1.12, sol: 1.25 }, { z: -666, ...KVALL }, { z: -682, ...KVALL }, { z: -700, ...SKYMNING },
];
const [c0, c1] = [new THREE.Color(), new THREE.Color()], [NATTTOPP, NATTDIS, NATTUPP, NATTNER, NATTSOL] = ['#1b1c55', '#c0637e', '#7484e6', '#6a4f9c', '#9fb2ff'].map((f) => new THREE.Color(f));
let nu = 1e9;
export let himmel: Okenhimmel;
/** Var i kapitlet ljuset är, och hur mörkt det är just nu. Andra delar läser det. */
export const stund = { z: 0, inne: 0, mork: 0 };

/** Hur långt morgonen har kommit: 0 är natt. Scenen dit flyttar den, och i spelet är den alltid 1. */
export const gryning = { nu: 1 };

/** Nästa bild får det nya ljuset direkt, i stället för att glida dit. */
export const bytljus = () => { nu = 1e9; };

export function himlen(vy: Varldsvy) {
  himmel = new Okenhimmel();
  vy.fjarran.add(himmel.g);
  nu = 1e9;
}
/** Så nära utgången ska den sista vara innan solen tar över. */
export const UTSOL = 4.5;
/** Hur långt fram berget är borta när den sista står vid `sist`, och om det betyder att hela väggen är borta så att de står i solen. */
export const bergets = (sist: number, ute = 1) => Math.min(sist, sist + (GROTTA.z1 - 3.6 - sist) * ute * (1 - mjuk(sist, GROTTA.z1 + 2, GROTTA.z1 + UTSOL)));
/** Platsen i kapitlet. Uppe på taket och under flygturen är det inte hur långt in de har gått som räknas. */
function platsen(v: Varld) {
  if (gryning.nu < 1) return 100 - 93 * gryning.nu;
  const { matta: M, grotta, maskin } = iOknen(v), H = v.hundar, m = (H[0].z + H[1].z) / 2, forst = Math.min(H[0].z, H[1].z), sist = Math.max(H[0].z, H[1].z);
  if (M.lage === 'framme' || H.every((h) => h.y > PYRAMID.tak - 2 && !h.ombord)) return -682 - 18 * mjuk(maskin.tid, 1.2, 5.4);
  // Inne i gångarna är det guldmörker hela vägen, och kvällen tar över just när mattan far ut genom toppen.
  if (M.lage === 'flyger') { const u = M.vag.upp + 4; return M.s < u ? -582 - (70 * M.s) / u : -652 - 14 * klam((M.s - u) / 8) - 16 * klam((M.s - u - 8) / 60); }
  // Ut ur grottan kommer solen med den som är först, men bara när den andra är i sista rummet. Annars står grottan där som kulisser mitt i solen.
  if (grotta.klar && m > GROTTA.z1 - 3 && forst < GROTTA.z1 - 0.2 && sist < GROTTA.z1 + UTSOL) return GROTTA.z1 - 3;
  // Den som vänder i mynningen har solen kvar så länge väggarna är borta.
  if (grotta.over && m > GROTTA.z1 - 3 && bergets(sist) <= GROTTA.z1) return GROTTA.z1 - 3;
  return Math.max(m, PYRAMID.kammare - 2);
}
/** Middagssolen står högt, snett bakom kameran. Inne i pyramiden kommer ljuset uppifrån och på taket lågt från vänster. */
const HOGT = new THREE.Vector3(-0.42, 1.05, 0.5).normalize(), INNE = new THREE.Vector3(0.12, 1, 0.34).normalize(), LAGT = new THREE.Vector3(-0.56, 0.42, -0.71).normalize(), RAKT = new THREE.Vector3(0, 0.17, -1).normalize(), riktning = new THREE.Vector3(), ringen = new THREE.Vector3();

/** Åt vilket håll solen går ner, sett från toppen: lite till vänster om rakt fram. */
export const KVALLSAZ = -0.19;

export function ljuset(vy: Varldsvy, bild: Bilden, dt: number) {
  const v = vy.v, o = iOknen(v), mal = platsen(v);
  // Spelets vanliga kullar och moln läggs till efteråt. Öknen har sina egna, målade på himlen.
  for (const q of vy.fjarran.children) q.visible = q === himmel.g;
  // Efter en teleport, som när man börjar vid en vattenskål, gäller det nya ljuset direkt.
  nu = Math.abs(nu - mal) > 19 ? mal : nu + (mal - nu) * Math.min(1, dt * 3);
  let i = 0;
  while (i < STUNDER.length - 2 && nu < STUNDER[i + 1].z) i++;
  const [a, b] = [STUNDER[i], STUNDER[i + 1]], f = klam((a.z - nu) / (a.z - b.z)), M = o.sol.mork, morkt = M * M * (3 - 2 * M);
  const m = (q: 'luft' | 'sol' | 'hojd' | 'inne') => a[q] + (b[q] - a[q]) * f, farg = (q: 'topp' | 'dis' | 'glod' | 'upp' | 'ner' | 'solf', natt?: THREE.Color) => { c0.set(a[q]).lerp(c1.set(b[q]), f); return natt ? c0.lerp(natt, morkt) : c0; };
  Object.assign(stund, { z: nu, inne: m('inne'), mork: morkt });
  sol.mork.value = morkt;
  bild.luft.color.copy(farg('upp', NATTUPP));
  bild.luft.groundColor.copy(farg('ner', NATTNER));
  bild.luft.intensity = m('luft') * (1 - 0.12 * morkt);
  bild.sol.color.copy(farg('solf', NATTSOL));
  bild.sol.intensity = m('sol') * (1 - 0.62 * morkt);
  // Åt vilket håll solen lyser: reglernas sol fram till oasen, sedan den som hör till platsen.
  riktning.set(...o.sol.dir).lerp(HOGT, mjuk(nu, -110, -160)).lerp(INNE, m('inne') > 0 ? klam(m('inne')) : 0).lerp(LAGT, mjuk(nu, -652, -666)).normalize();
  sol.dir.value.copy(riktning);
  bild.sol.position.copy(bild.sol.target.position).addScaledVector(riktning, 42);
  // Himlen och diset.
  const u = himmel.u;
  u.topp.value.copy(farg('topp', NATTTOPP));
  u.glod.value.copy(farg('glod'));
  const dis = farg('dis', NATTDIS), fog = bild.scen.fog as THREE.Fog;
  u.dis.value.copy(dis);
  u.storm.value = m('inne');
  himmel.stall([riktning.x, 0, riktning.z], m('hojd') + 0.05 * morkt, morkt, nu > -140 ? 1 : 0);
  // Vid solporten står solen mitt i ringen, var kameran än är, och sedan rakt fram över fältet.
  const port = mjuk(nu, -36, -44) * (1 - mjuk(nu, -104, -112));
  if (port > 0) {
    const [sx, sy] = OKEN.port.sol, k = bild.kam.position, genom = mjuk(nu, -55, -50);
    ringen.set(sx - k.x, sy - k.y, OKEN.port.z - k.z).normalize().lerp(RAKT, 1 - genom).normalize();
    u.sold.value.lerp(ringen, port).normalize();
  }
  // På toppen går solen ner snett bakom statyn, och marken syns långt där nere. Skuggorna faller lite mer från sidan, så att allt som är nära syns tydligt.
  const uppe = mjuk(nu, -652, -664);
  u.hogt.value = uppe;
  u.kvall.value = mjuk(nu, -687, -700);
  if (uppe > 0) { const h = m('hojd'); u.sold.value.lerp(ringen.set(Math.sin(KVALLSAZ) * Math.cos(h), Math.sin(h), -Math.cos(KVALLSAZ) * Math.cos(h)), uppe).normalize(); }
  // Pyramiden växer ju närmare man kommer. Från dess egen topp syns den inte.
  const bort = Math.max(26, nu + 446);
  u.pyr.value.set(nu < AVSATS.z ? 0 : Math.atan(46 / bort), Math.atan(74 / bort), 0);
  // Uppifrån dynen i scenen dit syns öknen under dem, blå av natten, och månen som de kom ifrån lyser.
  const natt = 1 - mjuk(gryning.nu, 0.35, 0.95);
  if (gryning.nu < 1) (u.hogt.value = 1 - mjuk(gryning.nu, 0.5, 1)), (u.kvall.value = natt);
  u.djup.value = natt;
  dimma.farg.value.copy(dis);
  fog.color.copy(dis);
  (bild.scen.background as THREE.Color).copy(dis);
}

/** Kameran i de olika delarna: [z, hojd, titt, bort, mer]. */
type Lage = [z: number, hojd: number, titt: number, bort: number, mer: number];
const LAGEN: Lage[] = [
  [12, 0.44, 2.3, 0.5, 34], [3, 0.5, 1.7, 0.8, 30], [-6, 0.74, 0.3, 3.2, 20], [-38, 0.74, 0.3, 3.2, 20], [-43, 0.36, 4, 3, 26], [-49, 0.36, 4, 3, 36], [-55, 0.5, 1.8, 1.5, 40], [-78, 0.52, 1.6, 1.5, 34], [-86, 0.38, 3.8, 2.5, 30], [-95, 0.4, 3.4, 2, 24], [-101.5, 0.66, 0.6, 0.6, 12], [-170, 0.66, 0.6, 0.6, 12], [-241, 0.52, 1.8, 1.5, 28], [-250, 0.62, 0.9, 1.5, 26],
  [-288, 0.62, 0.9, 1.5, 24], [-300, 0.64, 0.9, 1.9, 14], [-318, 0.64, 0.9, 1.9, 14], [-333, 0.6, 1.2, 2, 26], [-337, 0.95, 0.2, 3, 22], [-341, 0.95, 0.2, 3, 22], [-345, 0.78, 0.2, 3.6, 22], [-363, 0.78, 0.2, 3.6, 22], [-369, 0.52, 3, 5.5, 26], [-375, 0.52, 3, 5.5, 26], [-386, 0.56, 2.2, 1, 22], [-398, 0.66, 0.6, 0, 8], [-413, 0.6, 2, 3.5, 8], [-429, 0.6, 1.4, 1, 6], [-438, 0.66, 0.6, 0, 4], [-445, 0.6, 1.2, 1.5, 8], [-453, 0.44, 4.4, 6, 16], [-459, 0.44, 4.4, 6, 16], [-466, 0.6, 1.2, 1.5, 6], [-490, 0.66, 0.6, 0, 4], [-502, 0.66, 0.6, 0, 4], [-510, 0.36, 2.6, 2, 40],
];
function laget(z: number) {
  let i = 0;
  while (i < LAGEN.length - 2 && z < LAGEN[i + 1][0]) i++;
  const [a, b] = [LAGEN[i], LAGEN[i + 1]], f = klam((a[0] - z) / (a[0] - b[0]));
  return (n: 1 | 2 | 3 | 4) => a[n] + (b[n] - a[n]) * f;
}
const PORTEN = -46, PORTEN_R = 8;
const HOJD = 0.2, TITT = 2, HALV = Math.tan(Math.PI / 10);
/**
 * Bilden i timglaset är en ruta som precis rymmer båda hundarna, avsatsen som den lilla ska upp på och repet som den stora håller i. Den följer med uppåt,
 * så att sanden längst ner hamnar utanför och hundarna är stora hela vägen. Till vänster finns det luft, för där kan rutan med QR-koden ligga. När glaset snurrar rymmer den nästan hela hjulet.
 */
function glasrutan(v: Varld, r: number) {
  const [p, q] = v.hundar, { glas } = iOknen(v), { vaningar, handtag } = glas.d, smal = typeof innerWidth === 'number' ? innerWidth / innerHeight : 16 / 9, w = (a: number, b: number) => a + (b - a) * r;
  // På en telefon ligger knapparna i det nedre högra hörnet, och där står den stora. Då får bilden mer plats åt höger och nedåt.
  const lur = klam((smal - 1.85) / 0.2);
  // Bilden siktar dit hundarna är på väg. Annars hinner den som springer utåt halvvägs ut ur den.
  const strax = (h: HundLage) => h.x + h.vx * 0.32;
  const tak = vaningar[Math.min(glas.vaning, vaningar.length - 1)], x0 = Math.min(p.x, q.x, strax(p), strax(q), glas.avsats(Math.min(glas.vaning, vaningar.length - 1))[0]) - 2.2, x1 = Math.max(p.x, q.x, strax(p), strax(q), 3) + 1.5 + lur * 3;
  const y0 = Math.min(p.y, q.y) - 1.2 - lur * 1.1, y1 = Math.max(p.y + 2, q.y + 2, glas.uppe ? handtag[0][1] + 1.8 : tak + 3);
  const bort = w(Math.max((y1 - y0) / 2, (x1 - x0) / 2 / smal, 3.4) / HALV, Math.max(28, 23.4 / 2 / HALV / smal));
  // Var kameran siktar i glaset när den står så långt bort, se `folj` i vy.ts.
  const k = bort / (bort + 3.2), lyft = bort * HOJD + (0.9 + TITT - bort * HOJD) * k, isar = Math.max(0, Math.hypot(p.x - q.x, (p.z - q.z) * 1.5) - 6) * 0.75;
  return { x: w((x0 + x1) / 2, 0) / (0.85 + 0.15 * k), y: w(y0, 8.4) + bort * HALV - lyft, bort: bort / Math.max(1, 1.35 / smal) - 12.5 - isar };
}
/** Hur långt bilden har kommit i sina långsamma åkningar. De följer reglernas steg, så att farten är densamma på alla skärmar. */
let langsamt = 0, iGlaset = 0, runt = 0, vidGallret = 0, vidVakten = 0, uppfor = 0, sist = 0;
type Plats = readonly [x: number, y: number, z: number];
/** Så långt isär två platser är, räknat som i vy.ts. */
const glapp = (a: Plats, b: Plats) => Math.max(0, Math.hypot(a[0] - b[0], (a[2] - b[2]) * 1.5) - 6) * 0.75;
/**
 * Två gånger flyttar sig en hund fortare än kameran hinner med, och då siktar den dit hunden är på väg:
 * när den som har bränt tassarna skuttar hela vägen tillbaka över den heta sanden, och i mörkret när facklan har slocknat. Där står de vid eldfatet igen när det blir ljust.
 */
function iForvag(v: Varld): [Plats, Plats] | null {
  const { skutt, grotta } = iOknen(v), [x, z] = grotta.d.fat[grotta.del], fat: Plats = [x, 0, z];
  if (grotta.slocknat > 0.5) return [fat, fat];
  const till = v.hundar.map((h, i) => { const s = skutt.nu[i]; return s && h.z > GROTTA.z0 && s.till[2] - s.fran[2] > 5 ? s.till : null; });
  if (!till.some(Boolean)) return null;
  const [a, b] = v.hundar.map((h, i): Plats => till[i] ?? [h.x, h.y, h.z]);
  return [a, b];
}
/** Så mycket av bildens halva höjd får tassarna stå under mitten. */
const KANT = 0.88;
/** Mitten mellan hundarna. Går den ena långt i förväg backar kameran så mycket att den som är kvar har tassarna i bilden. Från ormen och framåt har kameran sina egna lägen. */
function medTassar(platser: [Plats, Plats], { hojd, titt, bort }: { hojd: number; titt: number; bort: number }) {
  const [p, q] = platser, y = Math.max(0, Math.min(p[1], q[1])), z = (p[2] + q[2]) / 2, a = 12.5 + bort + glapp(p, q), upp = a * hojd;
  const nedre = Math.tan(Math.max(0.1, Math.atan2(upp - 0.9 - titt, a + 3.2) + Math.atan(KANT * HALV)));
  return z + klam(Math.max(...platser.map((h) => h[2] + (upp + y - h[1]) / nedre - z - a)), 0, 6) * mjuk(z, -360, -345);
}
export function kameran(v: Varld) {
  const [p, q] = v.hundar, nu: [Plats, Plats] = [[p.x, p.y, p.z], [q.x, q.y, q.z]], fore = iForvag(v), dit = fore ?? nu, m = laget((dit[0][2] + dit[1][2]) / 2);
  // Ormen reser sig högre för varje vers, och då backar kameran så att hela visan får plats.
  const orm = iOknen(v).orm, hog = orm.uppe ? 1 - klam(orm.tid / 2) : orm.lage === 'sover' ? 0 : 0.25 + Math.min(1, orm.rest), k = p.z < -365 && q.z < -365 ? hog : 0;
  const dt = klam((v.stegNr - sist) * INST.steg, 0, 0.1), mot = (nu: number, mal: number, fart: number) => nu + (mal - nu) * Math.min(1, dt * fart);
  sist = v.stegNr;
  langsamt = mot(langsamt, k, 1.8);
  const ut = { hojd: m(1), titt: m(2) + langsamt * 2.1, bort: m(3) + langsamt * 3.6, mer: m(4) + langsamt * 3 };
  // Framför solporten tittar kameran lågt och uppåt. Kommer någon för nära tittar den ner så mycket att tassarna är kvar i bilden.
  const mitt = (p.z + q.z) / 2, nara = Math.abs(mitt - PORTEN) < PORTEN_R ? Math.min(1, (PORTEN_R - Math.abs(mitt - PORTEN)) / 2) : 0;
  if (nara > 0) {
    const a = 12.5 + ut.bort + Math.max(0, Math.hypot(p.x - q.x, (p.z - q.z) * 1.5) - 6) * 0.75, C = a * ut.hojd, d = a - (Math.max(p.z, q.z) - mitt) - 1.1;
    ut.titt -= nara * Math.max(0, ut.titt - (C - 0.9 - Math.tan(Math.atan(C / d) - Math.PI / 10) * (a + 3.2)));
  }
  // Uppför ormens rygg ser den ner i slingan, annars skymmer ormen dem.
  uppfor = mot(uppfor, orm.uppe && Math.min(p.y, q.y) < PYRAMID.golv - 1 && Math.max(p.z, q.z) < -365 ? 1 : 0, 2.2);
  ut.hojd += uppfor * 0.34;
  ut.titt -= uppfor * 1.2;
  // Framför pyramidens port backar den, så att båda stenhundarna syns.
  vidVakten = mot(vidVakten, !iOknen(v).vakt.oppen && p.y > PYRAMID.golv - 0.5 && q.y > PYRAMID.golv - 0.5 && p.y < PYRAMID.golv + 5 ? 1 : 0, 1.8);
  ut.bort += vidVakten * 4;
  ut.titt += vidVakten * 1.1;
  // I timglaset står kameran rakt framför, så att båda kamrarna alltid syns. När det vänder backar den så att hela hjulet får plats.
  const { lage, rullat } = iOknen(v).glas, inne = lage === 'klattrar' || lage === 'vander' || lage === 'haller' || (lage === 'klart' && rullat < 21), snurrar = lage === 'vander' || lage === 'haller';
  iGlaset = mot(iGlaset, inne ? 1 : 0, 2.1);
  runt = mot(runt, snurrar ? 1 : 0, 2.7);
  // Vid gallret i grottan står kameran mitt för stolparna, så att man ser in på båda sidorna.
  const { grotta } = iOknen(v), liten = v.hundar[v.med('skall')];
  vidGallret = mot(vidGallret, grotta.iGallret(liten) && !grotta.slocknat ? 1 : 0, 1.7);
  // På toppen, när de har ylat, står kameran stilla och ser hela tidsmaskinen komma upp mellan dem.
  const { maskin } = iOknen(v), klart = v.klar && p.y > PYRAMID.tak - 2 ? mjuk(maskin.tid, 0.4, 2.6) : 0;
  if (klart > 0) { const w = (a: number, b: number) => a + (b - a) * klart; return { x: w(((p.x + q.x) / 2) * 0.8, 0), z: w((p.z + q.z) / 2, maskin.d.z + 4.6), hojd: w(ut.hojd, 0.27), titt: w(ut.titt, 2.7), bort: w(ut.bort, 2.4), mer: ut.mer }; }
  if (iGlaset < 0.01) {
    const z = medTassar(dit, ut);
    if (fore) return { ...ut, z, bort: ut.bort + glapp(...fore) - glapp(...nu) };
    if (vidGallret < 0.01) return { ...ut, z };
    const w = mjuk(vidGallret, 0.02, 0.98), x = ((p.x + q.x) / 2) * 0.8;
    return { ...ut, z, x: x + (GROTTA.galler.x - 0.7 - x) * w, bort: ut.bort + 1.2 * w };
  }
  const g = mjuk(iGlaset, 0.02, 0.98), r = mjuk(runt, 0.02, 0.98), till = (a: number, b: number) => a + (b - a) * g;
  const f = glasrutan(v, r);
  return { x: till((p.x + q.x) / 2 * 0.8, f.x), y: till(Math.min(p.y, q.y), f.y), z: till((p.z + q.z) / 2, OKEN.glas.z), hojd: till(ut.hojd, HOJD), titt: till(ut.titt, TITT), bort: till(ut.bort, f.bort), mer: till(ut.mer, 14 + r * 14) };
}
