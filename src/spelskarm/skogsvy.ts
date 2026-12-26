import type { Bana } from '../regler/bana';
import { SKOGEN, SLUT } from '../varldar/bokskogen';
import { barnstenen } from './barnsten';
import { klyftorna } from './broarna';
import { eldflugorna } from './eldflugor';
import { slump } from './former';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { LANDSKAP } from './landskap';
import { lianporten, tofsar } from './lianport';
import { labyrinten } from './labyrintvy';
import { mossan } from './mossan';
import { nattgangen } from './nattgangen';
import { ravinen } from './ravinen';
import { rotterna } from './rotter';
import { LJUS, ljusfront, Sken, slackUtanfor } from './skogsljus';
import { himlen } from './skogshimmel';
import { jattetradet } from './jattetradvy';
import { lysbaret } from './lysbarvy';
import { lovhogarna } from './lovhogar';
import { lovvallen } from './lovvall';
import { igelkotten } from './skogshyss';
import { bildplats, langtBort, nyFilm, skogsfilmen, skogskameran } from './skogskamera';
import { nattljud, skogshandelse } from './skogsljud';
import { skogssikten } from './skogssikt';
import { skogsmorkret } from './skogsmorkret';
import { skogsmarken, tillStigen, type Upptaget } from './skogsmark';
import { hisstecknet, palsen, paraplyet, roksvampar, smasvampar, stigarna, tonsvampar } from './svampar';
import { jatteugglan } from './uggla';
import { uggleglantan } from './uggleglantan';
import { irrgangen, VAGGHOJD } from './irrgangsvy';
import { vattenfallet } from './vattenfall';

/** Bilden av Lysande bokskogen. Varje del har sin egen fil, och den här kopplar ihop dem. */

/** Allt som behövs i spelet har luft omkring sig: där växer det inget. */
function upptagna(b: Bana): Upptaget {
  const { stigar, boj, rot, boken, fall, paraply, par, uggla, lov, vall, puffar, igelkott: { fran, till }, toner, BOKEN, HIDET, HALL, VALLAR, BACK, RAMP, irr, PORT, DAMM } = SKOGEN, u: Upptaget = [];
  const linje = (x0: number, z0: number, x1: number, z1: number, r: number) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 0; i <= n; i++) u.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r]); };
  for (const q of stigar) u.push(...(q.klocka ? [[...q.klocka, 1.9] as [number, number, number]] : []), ...(q.badd ? [q.badd] : []), ...q.hattar.map((h): [number, number, number] => [h.x, h.z, h.r + 0.2]));
  for (const q of [boj, rot.stam, boken.stam]) u.push([...q.fot, 1.3], [...q.ned, 1], ...q.under.map((p): [number, number, number] => [...p, 0.8]));
  u.push(...klyftorna, ...[...rot.hinder, ...rot.lianer].flatMap((q) => (q.under ? [[...q.under, 0.9] as [number, number, number]] : [])));
  for (const [x, , z] of [rot.stock.linje[0], rot.stock.linje.at(-1)!]) u.push([x, z, 1.6]);
  for (const q of par) for (const l of q.lyktor) u.push([l.x, l.z, 1.4]);
  for (const z of [PORT.z, vall.z, ...par.map((q) => q.port.z), VALLAR.a, VALLAR.b]) linje(-14, z, 14, z, 1.1);
  linje(VALLAR.stang, VALLAR.b, VALLAR.stang, BACK.fran, 0.9);
  for (const [x, z] of SKOGEN.natt.svampar) u.push([x, z, 0.5]);
  u.push([...SKOGEN.natt.klocka, 1.2] as [number, number, number], ...SKOGEN.lyktor.flatMap((q) => q.krokar.map((k): [number, number, number] => [k.x, k.z, 1.6])));
  for (const [a, b] of irr.vaggar) linje(...a, ...b, 1);
  for (let z = irr.r[0] - 1.6; z > irr.r[4]; z -= 1.8) linje(irr.x[0], z, z > irr.r[3] ? irr.x[5] : irr.x[3], z, 1.3);
  linje(...RAMP.fran, ...RAMP.till, 0.9);
  // I labyrinten växer det bara bakom häckarna.
  const { lab } = SKOGEN;
  for (let z = lab.fran - 1; z > lab.gangar.slut - 3; z -= 2) linje(-11, z, 11, z, 1.5);
  for (const { a, b: till_ } of [...lab.fasta, ...lab.levande]) linje(...a, ...till_, 0.95);
  // I dammen växer bara det som hör hemma i vatten.
  for (let z = DAMM.z0 - 1.2; z > DAMM.z1; z -= 2.4) linje(DAMM.x0 + 1.2, z, 24, z, 1.7);
  linje(...fran, ...till, 0.6);
  u.push([fall.x, fall.z - 1.4, 4], [fall.rep.x, fall.rep.z, 1.4], [paraply.x, paraply.z, 2.5], [BOKEN.x, BOKEN.z, 2.9], [HIDET.x, HIDET.z, 2.9], [HALL.x, HALL.z, 2.3], [uggla.x, uggla.z + 2, 7]);
  u.push(...toner.map((q): [number, number, number] => [q.x, q.z, q.r + 0.2]), ...lov.map((q): [number, number, number] => [q.x, q.z, q.r]), ...[...puffar, ...vall.bollar].map(([x, z, r]): [number, number, number] => [x, z, r + 0.35]), ...uggla.spar.map(([x, z]): [number, number, number] => [x, z, 0.9]));
  u.push(...b.skalar.map((q): [number, number, number] => [q.x, q.z, 1.2]), ...b.godis.filter((q) => q.y < 1.2).map((q): [number, number, number] => [q.x, q.z, 0.45]), ...(b.sak ? [[b.sak.x, b.sak.z, 2] as [number, number, number]] : []));
  return u;
}
/** De små svamparna växer i kanten av stigen, som gatlyktor, och runt stammarnas rötter. */
function smaPlatser(b: Bana, upptaget: Upptaget) {
  const ut: [number, number, number][] = [], ledigt = (x: number, z: number, r: number) => [...upptaget, ...ut].every(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) > ur * 0.8 + r);
  for (const q of b.runda) if (q.typ === 'bok' && q.r < 2) for (const s of [-1, 1]) { const x = q.x + s * (q.r * 0.9 + 0.35), z = q.z + q.r * 0.8 + 0.3; if (ledigt(x, z, 0.3)) ut.push([x, z, 1 + slump(x, z) * 0.45]); }
  let n = 0;
  for (const [z0, z1] of [[9, -33], [-59, -66], [-91, -119], [-130, -161], [-176, -260], [-268, -315], [-406, -419], [-471, SLUT + 6]]) for (let z = z0; z > z1; z -= 1.9) {
    const s = n++ % 2 ? 1 : -1;
    for (let k = 0; k < 9; k++) {
      const x = s * (0.6 + slump(n, k) * 10.5), pz = z - slump(n, k + 20) * 1.4, d = tillStigen(x, pz);
      if (d < 0.35 || d > 1.5 || !ledigt(x, pz, 0.35)) continue;
      ut.push([x, pz, 0.75 + slump(n, k + 9) * 0.5]);
      break;
    }
  }
  return ut;
}

/** Öppningen in i rotlabyrinten syns på håll: på båda ändarna av väggen växer svampar som lyser hela tiden, som två lyktor, och de lyser upp marken emellan. */
function oppningen(ljus: Sken): [number, number, number, number, number][] {
  const { x, r } = SKOGEN.irr, [va, ho, z] = [x[3], x[4], r[0]];
  ljus.ny({ x: (va + ho) / 2, y: 0.5, z: z + 0.2, golv: 0, r: 2.7, gloria: 0, farg: LJUS.svamp, styrka: 0.42 });
  return [[va - 0.35, z + 0.1, 2.1, VAGGHOJD - 0.25, 0.95], [ho + 0.35, z + 0.1, 2.1, VAGGHOJD - 0.25, 0.95]];
}
/** Det som ritas när hundarna redan står på sin plats i bilden. */
let paHundarna: ((bild: Bilden, t: number) => void)[] = [];
/** Trädkronorna och häckarna ritas sist, när kameran har flyttat sig. */
let sistKameran: (kam: Bilden['kam'], dt: number) => void = () => {};
/** Mörkret, som ändrar diset och ljuset efter allt annat. */
let sistIBilden: (bild: Bilden, t: number, dt: number) => void = () => {};
export const skogsvyn: Kapitelvy = {
  egenLuft: true,
  titthal: true,
  // Gräsgrönt lyser i natten. Här är det mossa som yr.
  moln: { duns: ['#7db8ad', 8, 3] },
  bygg(vy, b, pensel) {
    nyFilm();
    vy.uppdatera.unshift(() => langtBort(vy));
    const ljus = new Sken(vy), upptaget = upptagna(b), morkret = skogsmorkret(vy, ljus);
    smasvampar(vy, ljus, [...smaPlatser(b, upptaget), ...oppningen(ljus)]);
    skogsmarken(vy, b, pensel, upptaget);
    rotterna(pensel);
    stigarna(vy, ljus);
    lysbaret(vy, ljus);
    hisstecknet(vy);
    roksvampar(vy, ljus);
    tonsvampar(vy, ljus);
    paraplyet(vy, ljus);
    barnstenen(vy, ljus, pensel);
    tofsar(vy, ljus, [lianporten(vy, pensel), vattenfallet(vy, ljus, pensel)]);
    eldflugorna(vy, ljus, pensel);
    irrgangen(vy, ljus);
    nattgangen(vy, ljus);
    const hackar = labyrinten(vy, ljus), lovverket = jattetradet(vy, ljus);
    const loven = lovhogarna(vy, pensel, lovvallen(vy, pensel));
    igelkotten(vy);
    const ugglan = jatteugglan(vy, ljus, pensel);
    uggleglantan(vy, ljus, pensel, ugglan);
    const kronor = ravinen(vy, ljus, ugglan.nu);
    sistKameran = (kam, dt) => (kronor(kam), hackar(kam, dt), lovverket(kam));
    himlen(vy);
    skogssikten(vy);
    vy.naraSkuggor = true;
    const natten = nattljud(vy, ugglan);
    paHundarna = [loven, palsen(vy, ljus), (_bild, t) => natten(t)];
    sistIBilden = morkret;
  },
  block: () => true,
  handelse: skogshandelse,
  sak: () => ({ form: mossan(), vrid: -0.5 }),
  kamera: skogskameran,
  rita(vy, bild, t, dt) {
    paHundarna.forEach((f) => f(bild, t));
    // I scenen före kapitlet är natten mörkare tills svamparna tänds.
    bild.sol.intensity = LANDSKAP.skog.sol[1] * (1 - 0.34 * ljusfront.skumt);
    bild.luft.intensity = LANDSKAP.skog.luft[2] * (1 - 0.26 * ljusfront.skumt);
    skogsfilmen(vy, bild);
    sistIBilden(bild, t, dt);
    sistKameran(bild.kam, dt);
    bildplats.copy(bild.kam.position);
    slackUtanfor(vy, bild.kam);
  },
};
