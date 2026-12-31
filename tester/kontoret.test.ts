import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { BLACK } from '../src/regler/kontor/blacket';
import { ARKIV, LUCKAN } from '../src/regler/kontor/kopian';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { KEXET, MASKINEN } from '../src/regler/kontor/kaffet';
import { kontoret as laget } from '../src/regler/kontoret';
import { MUR } from '../src/regler/kontor/rorpost';
import { BRICKA, BRICKOR } from '../src/regler/kontor/dominon';
import { DORR } from '../src/regler/kontor/dorren';
import { FLAKT, SLADD } from '../src/regler/kontor/flakten';
import { HALLEN } from '../src/regler/kontor/flygning';
import { KORG, NISCH, TRAVE } from '../src/regler/kontor/gomt';
import { ARK, HALSLAG, PAPPER } from '../src/regler/kontor/halslag';
import { HISS } from '../src/regler/kontor/hissen';
import { DAMMSUGARE, KOPIATOR, RINGKLOCKA } from '../src/regler/kontor/hyss';
import { KNAPP, LASARE, SPARR } from '../src/regler/kontor/kortet';
import { KORT } from '../src/regler/kontor/musen';
import { DRAGSNORE, GLIPOR } from '../src/regler/kontor/lampor';
import { GLAS, LURPLATS } from '../src/regler/kontor/papegojan';
import { HAVET } from '../src/regler/kontor/papper';
import { RACET } from '../src/regler/kontor/stolsracet';
import { GROPEN } from '../src/regler/kontor/tangenterna';
import { SISTA, TRAPPAN, VAGN, YLPLATS } from '../src/regler/kontor/trappan';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { LJUD } from '../src/spelskarm/kontor/kontorsljud';
import ljudkod from '../src/spelskarm/kontor/kontorsljud.ts?raw';
import { DAMM, DISK, kontoret } from '../src/varldar/kontoret';
import { medKompis, mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const;
const skal = (n: number) => vidSkal(n, lostaFore(kontoret, n));
const pussel = kontoret.egna!.pussel, SIST = kontoret.skalar.length - 1, TRAPP = SIST - 1;
/** Den sista dörren med låset har gått upp. Bakom den väntar Kung Katt, som har egna prov. */
const uppe = (v: Varld) => laget(v).final.oppen;
/** Allt före ett pussel är löst, men inte pusslet. */
const fore = (id: string, n: number): Sparat => vidSkal(n, pussel.filter((q) => q.z > pussel.find((p) => p.id === id)!.z).map((q) => q.id));
/** En hund styr och den andra står still. */
const ensam = (v: Varld, i: 0 | 1, s: Styrning) => v.steg(i ? [STILLA, s] : [s, STILLA]);
const datorer = () => [new Kompis(true), new Kompis(true)] as const;
const kor = (v: Varld, sekunder: number, klart: (v: Varld) => boolean = (q) => q.klar) => {
  const k = datorer();
  let n = 0;
  for (; n < sekunder / DT && !klart(v); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  return n * DT;
};
/** En egen liten slump, så att testet alltid gör exakt likadant. */
const slumpen = (fro: number) => () => { fro = (fro * 1103515245 + 12345) % 2147483648; return fro / 2147483648; };

test('två hundar klarar hela kapitlet på högst åtta och en halv minut', async () => {
  const tider: Record<string, number> = {};
  let sist = '', t0 = 0;
  const r = await spela({ sekunder: 560, varje: (v) => {
    const m = v.moment()?.id ?? 'slut', nu = v.stegNr * DT;
    if (m !== sist) (tider[sist] = +(nu - t0).toFixed(1)), (sist = m), (t0 = nu);
  } });
  console.log(tider, r.tid.toFixed(1));
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true, moment: undefined });
  expect(r.tid).toBeGreaterThan(140);
  // Kung Katt sist tar ungefär två minuter.
  expect(r.tid).toBeLessThan(510);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true, sekunder: 560 });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 60 }), await spela({ sekunder: 60 })], bild = (v: Varld) => JSON.stringify([v.hundar, laget(v).stolar.stolar, laget(v).halslag.z]);
  expect(bild(a.v)).toBe(bild(b.v));
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of HUND) {
    const { v, langst } = await medKompis(kontoret, dator, 640);
    expect({ dator, klar: v.klar, moment: v.moment()?.id }).toEqual({ dator, klar: true, moment: undefined });
    // Stolsracet är en enda lång färd, och Kung Katt tre omgångar.
    const { stolsracet, katten, ...resten } = langst;
    expect(stolsracet).toBeLessThan(80);
    expect(katten).toBeLessThan(150);
    expect(Math.max(...Object.values(resten))).toBeLessThan(45);
  }
});

test('en hund ensam klarar inget av pusslen', async () => {
  // Så här långt får en hund komma innan pusslet är löst.
  const granser: [id: string, skal: number, z: number, x: number][] = [
    ['svangdorren', 0, DORR.z, 0], ['sparrarna', 0, SPARR.z, 0], ['glasdorrarna', 0, GLAS.z, 0], ['halslagaren', 1, -113.5, 0], ['lampa1', 1, -135, 2], ['bubblorna', 2, MUR.z - 3, 2], ['pappret', 2, HAVET.z1, 0], ['flakten', 2, FLAKT.z, 0],
    ['vikningen', 2, HALLEN.z1, 0], ['flygturen', 2, HALLEN.z1, 0], ['hissen', 3, HISS.z - HISS.d, 0], ['ylet', 4, YLPLATS.kant, 0], ['stolsracet', 6, RACET.start, 0],
  ];
  for (const [id, n, z, x] of granser) for (const bara of HUND) {
    const v = await skapa(fore(id, n)), k = new Kompis(true), jag = pussel.find((q) => q.id === id)!, forr = pussel.filter((q) => q.z > jag.z).map((q) => q.z).sort((a, b) => a - b)[0] ?? 6;
    // Båda står framför pusslet, men bara den ena gör något.
    stall(v, bara, x - 1, Math.min(forr - 3.4, z + 9));
    stall(v, bara ? 0 : 1, x + 4, Math.min(forr - 3.4, z + 9));
    let langst = 0;
    for (let t = 0; t < 30; t += DT) {
      ensam(v, bara, k.las(v, bara));
      langst = Math.min(langst, v.hundar[bara].z);
    }
    // Över muren av lådor kommer den lilla om den stora blåser, men då behövs ju båda.
    expect({ id, bara, last: !v.egna.losta!().includes(id), forbi: langst < z - 0.8 }).toEqual({ id, bara, last: true, forbi: false });
  }
});
test('ensam kommer ingen över dammen, upp på trappan eller genom den sista dörren', async () => {
  for (const bara of HUND) {
    const v = await skapa(skal(1)), k = new Kompis(true);
    for (let t = 0; t < 40; t += DT) ensam(v, bara, k.las(v, bara));
    expect({ bara, over: v.hundar[bara].z < DAMM.z1 }).toEqual({ bara, over: false });
    const w = await skapa(skal(TRAPP)), q = new Kompis(true);
    let hogst = 0;
    for (let t = 0; t < 40; t += DT) (ensam(w, bara, q.las(w, bara)), (hogst = Math.max(hogst, w.hundar[bara].y)));
    expect({ bara, klar: uppe(w), uppe: hogst > TRAPPAN[5].topp }).toEqual({ bara, klar: false, uppe: false });
  }
});
test('kortet ligger framme, men det är musens tills den har fått sin ost', async () => {
  const v = await skapa(vidSkal(0, ['svangdorren'])), k = laget(v), liten = v.med('skall');
  // Ingen hinner ta det från golvet.
  stall(v, liten, KORT.x, KORT.z + 6), stall(v, v.med('klibb'), 0, -20);
  for (let t = 0; t < 3; t += DT) ensam(v, liten, { ...mot(v, liten, KORT.x, KORT.z), formaga: t % 0.5 < DT ? 1 : 0 });
  expect([k.kort.bar, k.mus.del]).toEqual([-1, 1]);
  kor(v, 40, () => k.kort.bar >= 0);
  expect([k.kort.bar, k.mus.del, k.kort.oppen]).toEqual([liten, 5, false]);
});

test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ sekunder: 560, varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(kontoret.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = kontoret.skalar[s.skal];
    // Ordningen på det som är löst betyder ingenting.
    const lika = (q: Sparat) => ({ ...q, losta: [...q.losta].sort() });
    expect(lika(v.sparning())).toEqual(lika(s));
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(kontoret, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s, sekunder: 560 });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('den som ramlar ner från trappan kommer upp igen, var den än landar', async () => {
  const sista = pussel.map((q) => q.id).filter((id) => id !== 'handtaget' && id !== 'katten'), q = TRAPPAN[5];
  for (const [n, [x, z]] of ([[-3, -986], [4.5, -986], [-4.4, -979], [3.6, -979], [-4, -992], [6, -992], [0, -973], [7, -982]] as const).entries()) {
    const v = await skapa(vidSkal(TRAPP, sista)), i = (n % 2) as 0 | 1;
    stall(v, i ? 0 : 1, q.x, q.z, q.topp + 0.02);
    stall(v, i, x, z);
    const tid = kor(v, 25, uppe);
    expect({ x, z, klar: uppe(v), snabbt: tid < 14 }).toEqual({ x, z, klar: true, snabbt: true });
  }
  // Allt är nere och båda börjar vid skålen: de går hela vägen upp och tvekar inte på översta steget.
  const v = await skapa(vidSkal(TRAPP, sista));
  expect(kor(v, 25, uppe)).toBeLessThan(16);
});
test('bara en vattenskål per stycke mark', () => {
  const oar = kontoret.block.filter((b) => b.typ === 'mark').map((b) => kontoret.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2).length);
  expect(Math.max(...oar)).toBe(1);
  expect(oar.reduce((a, b) => a + b)).toBe(kontoret.skalar.length);
});

test('85 små ben på fri plats, ovanpå något man kan stå på', () => {
  const b = kontoret, g = b.godis;
  expect(g.length).toBe(85);
  const fel: string[] = [], runda = [...KORG.runt, [KORG.x, KORG.z, KORG.r]];
  g.forEach((q, i) => {
    // Det i luften tas från pappersflygplanet, i bubblan, uppe på trappan eller från ryggen på den jättestora.
    const flyger = q.z < HALLEN.z0 && q.z > HALLEN.z1 || (q.y > 5 && Math.abs(q.z - MUR.z) < 5) || (q.z < DAMM.z0 && q.z > DAMM.z1) || (q.z < BLACK.z0 && q.z > BLACK.z1) || (q.z < GROPEN.z0 && q.z > GROPEN.z1) || (q.z < RACET.start && q.z > RACET.mal);
    const inuti = !flyger && b.block.some((k) => { const [x0, x1, z0, z1] = kanterna(k); return k.typ !== 'mark' && k.typ !== 'hylla' && k.typ !== 'hal' && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < k.topp && q.y > k.topp - k.h; });
    const iRunt = runda.some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < r + 0.2) || b.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1);
    const toppar = [
      ...b.block.filter((k) => (k.typ === 'mark' || k.typ === 'hylla') && Math.abs(q.x - k.x) <= k.b / 2 && Math.abs(q.z - k.z) <= k.d / 2).map((k) => k.topp),
      ...TRAPPAN.filter((k) => Math.abs(q.x - k.x) <= k.b / 2 && Math.abs(q.z - k.z) <= k.d / 2).map((k) => k.topp),
      ...b.blommor.filter((k) => Math.hypot(q.x - k.x, q.z - k.z) < k.r).map((k) => k.y), ...(q.z < HAVET.z0 && q.z > HAVET.z1 ? [0.14] : []), ...(Math.hypot(q.x - KEXET.x, q.z - KEXET.z) < KEXET.r ? [KEXET.topp] : []), ...(q.scen === 3 && Math.abs(q.x + 10.4) < 1 && Math.abs(q.z + 394.9) < 1 ? [1.1] : []),
    ];
    const topp = Math.max(...toppar);
    if (inuti || iRunt || Math.abs(q.x) > 13.2 || (!flyger && !(q.y - topp > 0.3 && q.y - topp < 1.2))) fel.push(`${i}: ${q.x} ${q.y} ${q.z}`);
  });
  expect(fel).toEqual([]);
});
test('allt som trycks på har fritt golv framför sig, och inget annat ligger för nära', () => {
  const stationer = [[RINGKLOCKA.x, RINGKLOCKA.z + 1.2], KOPIATOR.upp, KOPIATOR.knapp, ...LURPLATS] as const;
  for (const [x, z] of stationer) expect({ x, z, fel: kontoret.block.filter((k) => k.typ !== 'mark' && Math.abs(x - k.x) < k.b / 2 + 0.4 && Math.abs(z - k.z) < k.d / 2 + 0.4).map((k) => k.typ) }).toEqual({ x, z, fel: [] });
  expect(DISK.z + DISK.d / 2).toBeLessThan(RINGKLOCKA.z + 1.2);
  // Dammsugaren kör aldrig in i kopiatorn, vattenskålen eller hissen.
  const s = kontoret.skalar[3], r = DAMMSUGARE.r;
  expect(DAMMSUGARE.x1 + r).toBeLessThan(KOPIATOR.knapp[0]);
  expect(DAMMSUGARE.z0 + r).toBeLessThan(s.z - 1.5);
  expect(DAMMSUGARE.z1 - r).toBeGreaterThan(HISS.z + HISS.d / 2);
});

test('ramlar en i vid blommorna kommer båda ändå över', async () => {
  for (const i of HUND) for (const pa of ['krukan1', 'krukan2', 'krukan3']) {
    const v = await skapa(skal(1)), q = v.blomma(pa);
    v.blommor.forEach((b) => (b.kvar = 7));
    stall(v, i, 0.5, DAMM.z0 + 1);
    stall(v, i ? 0 : 1, q.b.x, q.b.z, q.b.y);
    kor(v, 40, (w) => w.hundar.every((h) => h.z < DAMM.z1 - 0.4));
    expect({ i, pa, over: v.hundar.every((h) => h.z < DAMM.z1) }).toEqual({ i, pa, over: true });
  }
});
test('tavlan faller över dem, och båda står mitt i var sitt hål', async () => {
  const v = await skapa(fore('halslagaren', 1)), k = datorer();
  const traffar = new Set<number>();
  let fallit = false;
  for (let n = 0; n < 40 / DT && !fallit; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    const { tavla } = laget(v).halslag;
    // Där tavlan skär igenom en hund på vägen ner måste det vara mitt i hålet.
    for (const i of HUND) {
      const q = PAPPER.hal[v.typer[i].formaga === 'skall' ? 0 : 1], h = v.hundar[i], a = (tavla * Math.PI) / 2, langs = (PAPPER.z - h.z) / Math.sin(a || 1), y = langs * Math.cos(a);
      if (!tavla || h.ombord || langs < 0 || langs > PAPPER.h || y < h.y || y > h.y + v.typer[i].kropp.hojd) continue;
      expect(Math.hypot(h.x - q.x, langs - q.y) + v.typer[i].kropp.radie * 0.8).toBeLessThan(q.r);
      if (tavla > 0.97) traffar.add(i);
    }
    fallit = tavla >= 1;
  }
  expect(fallit).toBe(true);
  expect(traffar.size).toBe(2);
  // Hålslagaren står inte kvar i vägen för den som går tillbaka.
  expect(HALSLAG.stopp[2] + HALSLAG.rekyl - HALSLAG.d / 2 - ARK.z[0]).toBeGreaterThan(1.4);
});

test('den som ramlar i bollhavet eller den stora hallen studsar upp på land igen', async () => {
  for (const i of HUND) for (const [n, id, z0, z1] of [[2, 'pappret', HAVET.z0, HAVET.z1], [2, 'flygturen', HALLEN.z0, HALLEN.z1]] as const) {
    const v = await skapa(fore(id, n)), h = v.hundar[i];
    v.auto[0] = v.auto[1] = false;
    stall(v, i ? 0 : 1, 3, z0 + 4);
    stall(v, i, 6, z0 + 1.2);
    let djupast = 0;
    for (let t = 0; t < 4; t += DT) (ensam(v, i, t < 1 ? { ...STILLA, z: -1 } : STILLA), (djupast = Math.min(djupast, h.y)));
    expect({ i, id, i_: djupast < -1, uppe: h.paMarken && Math.abs(h.y) < 0.05, land: h.z > z0 || h.z < z1, bubbla: h.bubbla }).toEqual({ i, id, i_: true, uppe: true, land: true, bubbla: 0 });
  }
});
test('korgen välter bara åt det fria hållet, och bara när båda knuffar', async () => {
  for (const [a, valter] of [[Math.PI / 2, true], [-Math.PI / 2, false], [0, false], [Math.PI, false]] as const) {
    const v = await skapa(vidSkal(0, ['svangdorren'])), ut = KORG.r + 0.5;
    // Bredvid varandra på samma sida, och båda trycker rakt mot korgen.
    HUND.forEach((i) => stall(v, i, KORG.x + Math.sin(a) * ut + Math.cos(a) * (i ? 0.45 : -0.45), KORG.z + Math.cos(a) * ut - Math.sin(a) * (i ? 0.45 : -0.45)));
    for (let t = 0; t < 1.6; t += DT) v.steg(HUND.map(() => ({ ...STILLA, x: -Math.sin(a), z: -Math.cos(a) })) as [Styrning, Styrning]);
    expect({ a, valt: laget(v).gomt.valt }).toEqual({ a, valt: valter });
  }
  const v = await skapa(vidSkal(0, ['svangdorren']));
  stall(v, 1, KORG.x + 1.5, KORG.z);
  for (let t = 0; t < 2; t += DT) ensam(v, 1, { ...STILLA, x: -1 });
  expect(laget(v).gomt.valt).toBe(false);
});
test('guldbenet bakom persiennen syns först när den är uppdragen, och den som är där inne kommer alltid ut', async () => {
  const v = await skapa(skal(3)), liten = v.med('skall'), stor = v.med('klibb');
  expect(v.egna.finns!('ben', 1)).toBe(false);
  stall(v, stor, 0, -340);
  stall(v, liten, NISCH.x, NISCH.z, NISCH.topp);
  for (let t = 0; t < 2; t += DT) ensam(v, liten, { ...STILLA, x: 1 });
  expect(v.hundar[liten].x).toBeGreaterThan(NISCH.x + NISCH.b / 2);
});
test('hissen väntar på båda, och ingen kan bli kvar utanför', async () => {
  const v = await skapa(fore('hissen', 3)), hiss = laget(v).hiss;
  stall(v, 0, ...(hiss.platta(0) as [number, number]));
  stall(v, 1, 4, -348);
  for (let t = 0; t < 4; t += DT) v.steg([STILLA, STILLA]);
  expect(hiss.aker).toBe(false);
  kor(v, 40, () => hiss.klar);
  expect(hiss.klar).toBe(true);
  v.hundar.forEach((h) => expect(Math.abs(h.x) < HISS.b && Math.abs(h.z - HISS.z) < HISS.d).toBe(true));
});
test('på väg upp i hissen tänder hundarna platserna varannan gång var, och månen och vulkanen tänder de ihop', async () => {
  const v = await skapa(fore('hissen', 3)), { hiss } = laget(v), platser = INST.kontor.hiss.plingar.length, liten = v.med('skall'), stor = v.med('klibb'), ordning: string[] = [];
  const tryck = (i: 0 | 1) => ensam(v, i, { ...STILLA, formaga: 1 }), vanta = (sek: number, till = () => false) => { for (let t = 0; t < sek && !till(); t += DT) v.steg([STILLA, STILLA]); };
  HUND.forEach((i) => stall(v, i, ...(hiss.platta(i) as [number, number])));
  for (let n = 0; n < platser; n++) {
    vanta(4, () => hiss.tur(liten) || hiss.tur(stor));
    expect(hiss.tanda).toBe(n);
    const ihop = hiss.tur(liten) && hiss.tur(stor), vem = hiss.tur(stor) ? stor : liten, van = vem === stor ? liten : stor;
    ordning.push(ihop ? 'ihop' : vem === liten ? 'liten' : 'stor');
    if (ihop) vanta(INST.skallPaus);
    // Ett tryck från vännen tänder inget när det är den andras tur, och hissen väntar. Ska de göra det ihop räcker inte ett.
    tryck(ihop ? vem : van);
    vanta(1.5);
    expect(hiss.tanda).toBe(n);
    expect(hiss.tid).toBeLessThan(INST.kontor.hiss.plingar[n]);
    if (ihop) expect([hiss.tur(vem), hiss.tur(van)]).toEqual([false, true]);
    tryck(ihop ? van : vem);
    expect(hiss.tanda).toBe(n + 1);
  }
  expect(ordning).toEqual(['liten', 'stor', 'liten', 'stor', 'liten', 'stor', 'ihop', 'liten', 'ihop']);
  vanta(10, () => hiss.klar);
  expect(hiss.klar).toBe(true);
});
test('hissen kommer upp även om ingen trycker, och två som trycker i takt är framme snabbt', async () => {
  const v = await skapa(fore('hissen', 3)), { hiss } = laget(v), w = await skapa(fore('hissen', 3)), hissen = laget(w).hiss;
  HUND.forEach((i) => (stall(v, i, ...(hiss.platta(i) as [number, number])), stall(w, i, ...(hissen.platta(i) as [number, number]))));
  let t = 0;
  for (; t < 80 && !hiss.klar; t += DT) v.steg([STILLA, STILLA]);
  expect(hiss.klar).toBe(true);
  expect(t).toBeLessThan(65);
  expect(kor(w, 60, () => hissen.klar)).toBeLessThan(23);
});
test('vagnen rullar ut igen om ingen håller i den, och går att knuffa tillbaka varifrån som helst', async () => {
  const v = await skapa(vidSkal(TRAPP, [...lostaFore(kontoret, TRAPP), 'parmarna'])), f = laget(v).final;
  Object.assign(f.vagn, { x: TRAPPAN[2].x, inne: true });
  stall(v, 0, -6, -969);
  stall(v, 1, 6, -969);
  for (let t = 0; t < 9; t += DT) v.steg([STILLA, STILLA]);
  expect(f.vagn.x).toBeGreaterThan(TRAPPAN[2].x + 3);
  for (const x of [TRAPPAN[2].x + 0.6, 4, VAGN.x + 1.6]) {
    const w = await skapa(vidSkal(TRAPP, [...lostaFore(kontoret, TRAPP), 'parmarna'])), q = laget(w).final;
    q.vagn.x = x;
    kor(w, 40, () => q.bocker > 1.1);
    expect({ x, bocker: q.bocker > 1.1 }).toEqual({ x, bocker: true });
  }
});
test('ett handtag för två: den som hoppar ensam kommer mjukt tillbaka, och inom en sekund går dörren upp', async () => {
  const hos = () => skapa(vidSkal(TRAPP, [...lostaFore(kontoret, TRAPP), 'parmarna', 'bockerna', 'overst', 'laset'])), [hx, hz] = [SISTA.handtag.x, SISTA.handtag.z], topp = TRAPPAN[5].topp;
  for (const i of HUND) {
    const v = await hos();
    stall(v, i ? 0 : 1, hx - 1.4, TRAPPAN[5].z + 1, topp);
    stall(v, i, hx, SISTA.handtag.z, SISTA.handtag.y);
    for (let t = 0; t < 3; t += DT) v.steg([STILLA, STILLA]);
    expect({ i, klar: uppe(v), uppe: Math.abs(v.hundar[i].y - topp) < 0.1 }).toEqual({ i, klar: false, uppe: true });
  }
  for (const mellan of [0.1, 0.7]) {
    const v = await hos(), f = laget(v).final;
    // Tre gånger ska de landa ihop. Varje gång går handtaget ner en bit till.
    for (let n = 1; n <= INST.kontor.handtag.ganger; n++) {
      stall(v, 0, hx - 1, hz, SISTA.handtag.y + 1.7);
      for (let t = 0; t < mellan; t += DT) v.steg([STILLA, STILLA]);
      stall(v, 1, hx + 1, hz, SISTA.handtag.y + 1.7);
      for (let t = 0; t < 0.6; t += DT) v.steg([STILLA, STILLA]);
      expect({ mellan, n, tag: f.tag, klar: uppe(v) }).toEqual({ mellan, n, tag: n, klar: n === INST.kontor.handtag.ganger });
    }
  }
});

test('ingen fastnar i ett hörn, en springa eller ute på en udde', async () => {
  // Alla ställen där någon har blivit stående under bygget. Sist var vännen står, annars vid skålen. Båda är datorstyrda.
  const stallen: [id: string, skal: number, hund: 0 | 1, plats: [x: number, z: number, y?: number], van?: [x: number, z: number]][] = [
    ['svangdorren', 0, 1, [-13.5, -11.9]], ['sparrarna', 0, 1, [-13.5, -42.8], [0, -36]], ['sparrarna', 0, 1, [-11.4, -31.7], [0, -30]], ['glasdorrarna', 0, 0, [-12.6, -57.9], [0, -47]], ['glasdorrarna', 0, 1, [13.2, -57.8], [0, -47]], ['glasdorrarna', 0, 1, [12.8, -69.2], [0, -62]], ['glasdorrarna', 0, 0, [-13.3, -75.6], [0, -62]],
    ['blommorna', 1, 0, [-12.6, -94.4]], ['blommorna', 1, 0, [-13.6, -87.9]], ['halslagaren', 1, 1, [-11.2, -105], [0, -107]], ['bubblorna', 2, 0, [5.4, -170.5]], ['pappret', 2, 1, [-4.4, -184.4, 1.4], [0, -181]],
    ['flakten', 2, 1, [-13.5, -201.2], [0, -198]], ['dominon', 4, 1, [4.85, -391.83]], ['dominon', 4, 0, [7.4, -400]], ['bockerna', TRAPP, 1, [9.6, -981.2, 3.3]], ['overst', TRAPP, 1, [-4.4, -981]],
    ['blommorna', 1, 1, [0.788, -93.492], [0.5, -92.6]], ['lampa1', 1, 0, [-1.9, -125.6], [-1.1, -125.7]],
    ['dominon', 4, 1, [4.456, -393.34]], ['dominon', 4, 1, [-12.842, -394.84]], ['pappret', 2, 0, [-13.634, -186.77], [0, -183.4]],
  ];
  for (const [id, n, i, plats, van] of stallen) {
    const v = await skapa(id === 'blommorna' ? skal(n) : fore(id, n)), nr = kontoret.moment.findIndex((m) => m.id === id);
    stall(v, i, ...plats);
    if (van) stall(v, i ? 0 : 1, ...van);
    const tid = kor(v, 40, (q) => !q.moment() || kontoret.moment.indexOf(q.moment()!) > nr);
    expect({ id, i, plats, snabbt: tid < (id === 'glasdorrarna' || id === 'sparrarna' ? 32 : 25) }).toEqual({ id, i, plats, snabbt: true });
  }
});
test('vägvisaren leder ut den som står i den smala änden av en springa mellan två pärmar', async () => {
  const v = await skapa(vidSkal(4, lostaFore(kontoret, 4))), vag = laget(v).vag!, h = v.hundar[1], mal = { x: BRICKOR[0].x - 1, z: BRICKOR[0].z + 0.4 };
  stall(v, 0, 0, -380);
  const till = (q: (typeof BRICKOR)[0], x: number, z: number) => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.vinkel), t = Math.sin(q.vinkel); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * t) - BRICKA.b / 2), Math.max(0, Math.abs(dx * t + dz * c) - BRICKA.d / 2)); };
  const trangst = (x: number, z: number) => Math.min(...BRICKOR.map((q) => till(q, x, z)));
  for (let n = 0; n < BRICKOR.length - 1; n++) {
    // Mitt emellan hörnen på den sida där pärmarna står närmast varandra.
    const horn = (q: (typeof BRICKOR)[0], at: number): [number, number] => [q.x + Math.cos(q.vinkel) * (BRICKA.b / 2) + Math.sin(q.vinkel) * at, q.z - Math.sin(q.vinkel) * (BRICKA.b / 2) + Math.cos(q.vinkel) * at];
    const [a, b] = [horn(BRICKOR[n], BRICKA.d / 2), horn(BRICKOR[n + 1], -BRICKA.d / 2)];
    const mitt = (BRICKOR[n].vinkel + BRICKOR[n + 1].vinkel) / 2;
    for (let inat = 0; inat < 0.5; inat += 0.03) {
      Object.assign(h, { x: (a[0] + b[0]) / 2 - Math.cos(mitt) * inat, y: 0, z: (a[1] + b[1]) / 2 + Math.sin(mitt) * inat, paMarken: true });
      expect(trangst(h.x, h.z)).toBeLessThan(0.55);
      const q = vag(1, mal);
      expect({ n, inat, svar: !!q, rymligare: !!q && trangst(q.x, q.z) > trangst(h.x, h.z) }).toEqual({ n, inat, svar: true, rymligare: true });
    }
  }
});
test('knappen vid spärrarna fungerar först när ljuset från läsaren har runnit fram', async () => {
  const v = await skapa(fore('sparrarna', 0)), K = laget(v).kort, tryck = { ...STILLA, formaga: 1 }, haller = { ...STILLA, hallerFormaga: true };
  K.bar = 0;
  stall(v, 0, LASARE.x, LASARE.z + 0.9), stall(v, 1, KNAPP.x, KNAPP.z + 0.9);
  for (let t = 0; t < INST.samtidigt + 0.2; t += DT) v.steg([STILLA, t ? STILLA : tryck]);
  expect(K.oppen).toBe(false);
  // Ett tryck som kommer lite för tidigt räknas när ljuset når fram.
  let t = 0;
  for (; t < 3 && !K.oppen; t += DT) v.steg([t ? haller : { ...haller, formaga: 1 }, Math.abs(t - 0.3) < DT / 2 ? tryck : STILLA]);
  expect(K.oppen).toBe(true);
  expect(t).toBeGreaterThan(INST.kontor.kort.ljus - 0.05);
});
test('lamporna: den första väcks varannan gång av hundarna och somnar om steg för steg, och de två sista måste lysa på varandra en stund', async () => {
  const v = await skapa(fore('lampa0', 1)), L = laget(v).lampor;
  const vanta = (sek: number, haller = false) => { for (let t = 0; t < sek; t += DT) v.steg([STILLA, { ...STILLA, hallerFormaga: haller }]); };
  const skall = (haller = false) => v.steg([{ ...STILLA, formaga: 1 }, { ...STILLA, hallerFormaga: haller }]);
  const rop = (i: 0 | 1) => (ensam(v, i, { ...STILLA, formaga: 1 }), vanta(1));
  stall(v, 0, GLIPOR[0].x - 1.1, GLIPOR[0].z + 2.7), stall(v, 1, GLIPOR[0].x + 1.1, GLIPOR[0].z + 2.7);
  // Den ena kommer ingenstans på egen hand, hur många gånger den än ropar.
  rop(1), expect(L.vackt).toBe(0);
  for (let n = 0; n < 5; n++) rop(0), expect(L.vackt).toBe(1);
  rop(1), expect(L.vackt).toBe(2);
  rop(1), expect(L.vackt).toBe(2);
  // Får den vara i fred sjunker den ihop igen, men aldrig hela vägen på en gång.
  vanta(INST.kontor.lampa.vaken), expect(L.vackt).toBe(1);
  vanta(INST.kontor.lampa.vaken), expect({ vackt: L.vackt, oppen: L.oppna[0] }).toEqual({ vackt: 0, oppen: false });
  // Ropar de nästan samtidigt räknas båda.
  rop(0), ensam(v, 1, { ...STILLA, formaga: 1 }), vanta(0.1), ensam(v, 0, { ...STILLA, formaga: 1 }), vanta(0.4), expect(L.vackt).toBe(3);
  vanta(INST.skallPaus), rop(1), expect(L.oppna[0]).toBe(true);
  stall(v, 0, GLIPOR[1].x - 0.8, GLIPOR[1].z + 2.6), stall(v, 1, DRAGSNORE.x - 0.4, DRAGSNORE.z + 1.5);
  // Bara den ena, eller båda i en kort stund, räcker inte.
  vanta(3, true), expect(L.oppna[1]).toBe(false);
  vanta(1), skall(), vanta(INST.kontor.lampa.vaken - 0.8), vanta(0.7, true), vanta(1), expect(L.oppna[1]).toBe(false);
  vanta(0.5, true), skall(true), vanta(INST.kontor.lampa.moter + 0.2, true), expect(L.oppna[1]).toBe(true);
});
test('stormen kommer i byar: fläkten drar in luft, och sedan står den stora nästan still så länge det blåser hårt', async () => {
  const v = await skapa(fore('flakten', 2)), F = laget(v).flakt, B = INST.kontor.flakt.by, fram = { x: 0.4, z: -1, hopp: 0, formaga: 0, hallerFormaga: true };
  stall(v, 1, SLADD[1][0] - 0.2, FLAKT.storm + 0.9), stall(v, 0, SLADD[1][0] - 0.2, FLAKT.storm + 2.6);
  for (let t = 0; t < 2 && F.langs < 0; t += DT) v.steg([STILLA, fram]);
  const forst = F.langs, mitt: number[] = [], lugnt: number[] = [];
  let andades = false, byar = 0;
  for (let t = 0; t < B.var * 2; t += DT) {
    const s = F.langs;
    v.steg([STILLA, fram]);
    byar += v.handelser.splice(0).filter((h) => h.typ === 'kontor:by').length;
    if (F.andas > 0.9) andades = true;
    if (F.by > 0.95) mitt.push((F.langs - s) / DT);
    if (F.by < 0.02) lugnt.push((F.langs - s) / DT);
  }
  expect({ andades, byar }).toEqual({ andades: true, byar: 2 });
  expect(Math.max(...mitt)).toBeLessThan(0.6);
  expect(Math.min(...lugnt)).toBeGreaterThan(1.5);
  // Den dras aldrig bakåt av vinden så länge den håller i sladden.
  expect(F.langs).toBeGreaterThan(forst + 3);
});
test('datorns Kåda går tillbaka längs sladden när Echo har hamnat utanför hennes lä', async () => {
  // Precis där stormen börjar är vinden lika stark som han, så där står han stilla. Var hon än är på sladden måste hon då komma till honom.
  for (const langs of [6.4, 6.6, 6.7, 6.8, 6.9, 7, 7.2, 7.6]) {
    const v = await skapa(fore('flakten', 2)), F = laget(v).flakt, k = new Kompis(), fram = { ...STILLA, x: 0.4, z: -1, hallerFormaga: true };
    stall(v, 1, SLADD[1][0] - 0.2, FLAKT.storm + 0.9), stall(v, 0, SLADD[1][0] - 0.2, FLAKT.storm + 2.6);
    for (let t = 0; t < 8 && F.langs < langs; t += DT) v.steg([STILLA, fram]);
    const [e, h] = v.hundar;
    stall(v, 0, h.x, FLAKT.storm - 0.5);
    let la = 0;
    for (let t = 0; t < 6; t += DT) v.steg([{ ...STILLA, x: Math.max(-1, Math.min(1, h.x - e.x)), z: h.z + 1.15 < e.z ? -1 : 0 }, k.las(v, 1)]), (la = F.la ? la + DT : 0);
    expect({ langs, la: la > 2 }).toEqual({ langs, la: true });
  }
});
test('det finns ingen ficka på golvet där en hund blir inlåst', async () => {
  // Golvet i rutor på en decimeter, för var och en av hundarna. Alla rutor den får plats på ska hänga ihop med mitten av rummet. Det den kan hoppa över räknas inte.
  const v = await skapa(), R = 0.1, golv = kontoret.block.filter((b) => b.typ === 'mark').map((b) => [b.z + b.d / 2, b.z - b.d / 2] as const);
  for (const i of HUND) {
    const { kropp, hopphojd } = v.typer[i], r = kropp.radie + 0.05, liten = v.typer[i].storlek === 'liten';
    const hinder = [...kontoret.block.filter((b) => b.typ !== 'mark' && b.topp > hopphojd - 0.05 && b.topp - b.h < kropp.hojd && !(b.typ === 'hal' && liten)).map((b) => ({ x: b.x, z: b.z, b: b.rund ? 0 : b.b / 2, d: b.rund ? 0 : b.d / 2, r: b.rund ? b.b / 2 : 0, v: b.vrid ?? 0 })), ...v.runt().map(([x, z, q]) => ({ x, z, b: 0, d: 0, r: q, v: 0 }))];
    const fickor: string[] = [];
    for (const [z0, z1] of golv) {
      const nx = Math.round(kontoret.bredd / R) + 1, nz = Math.round((z0 - z1) / R) + 1, nara = hinder.filter((q) => q.z < z0 + 9 && q.z > z1 - 9), X = (n: number) => (n % nx) * R - kontoret.bredd / 2, Z = (n: number) => z0 - Math.floor(n / nx) * R;
      const fri = Array.from({ length: nx * nz }, (_, n) => Math.abs(X(n)) <= kontoret.bredd / 2 - r && nara.every((q) => {
        const dx = X(n) - q.x, dz = Z(n) - q.z, c = Math.cos(q.v), s = Math.sin(q.v);
        return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - q.b), Math.max(0, Math.abs(dx * s + dz * c) - q.d)) - q.r >= r;
      }));
      for (let s = 0; s < fri.length; s++) {
        if (!fri[s]) continue;
        let n = 0, mitten = false;
        const ko = [s];
        fri[s] = false;
        while (ko.length) {
          const e = ko.pop()!, a = e % nx;
          n++;
          // Bredvid hisschaktet kommer ingen in, så där är det bara schaktet som räknas.
          if (Math.abs(X(e)) < 1.5 || Math.abs(Z(e) - HISS.z) < HISS.d + 0.5) mitten = true;
          for (const [m, ok] of [[e + 1, a < nx - 1], [e - 1, a > 0], [e + nx, e + nx < fri.length], [e - nx, e >= nx]] as const) if (ok && fri[m]) (fri[m] = false), ko.push(m);
        }
        if (!mitten) fickor.push(`${X(s).toFixed(1)}, ${Z(s).toFixed(1)}: ${n} rutor`);
      }
    }
    expect({ i, fickor }).toEqual({ i, fickor: [] });
  }
});
test('inget hänger så lågt att en hund kan kila in sig mellan det och golvet', async () => {
  type Form = { translation(): { x: number; y: number; z: number }; halfExtents?(): { x: number; y: number; z: number }; halfHeight(): number; radius(): number; shape: { type: number }; isEnabled(): boolean; containsPoint(p: { x: number; y: number; z: number }): boolean };
  const overhang = (v: Varld) => {
    const alla: Form[] = [], egna = (v as unknown as { inre: { form: Form }[] }).inre.map((q) => q.form), ut: string[] = [];
    (v as unknown as { varld: { forEachCollider(f: (c: Form) => void): void } }).varld.forEachCollider((c) => { if (c.isEnabled() && !egna.some((e) => (e as unknown as { handle: number }).handle === (c as unknown as { handle: number }).handle)) alla.push(c); });
    for (const c of alla) {
      const lada = c.shape.type === 1, q = c.translation(), e = lada ? c.halfExtents!() : { x: c.radius(), y: c.halfHeight(), z: c.radius() }, under = q.y - e.y, r = Math.hypot(e.x, e.z);
      // In i glasgången kommer bara den som är liten, och den får plats. Den stora stoppas av luckan.
      if (under < 0.06 || under > 1.2 || (Math.abs(q.x - LUCKAN.x) < 0.5 && q.z < ARKIV.z && q.z > LUCKAN.slut - 1 && under > 0.9)) continue;
      for (let x = q.x - r; x < q.x + r; x += 0.15) for (let z = q.z - r; z < q.z + r; z += 0.15) if (c.containsPoint({ x, y: under + 0.02, z }) && !alla.some((k) => k !== c && k.containsPoint({ x, y: under - 0.05, z }))) {
        ut.push(`${under.toFixed(2)} m över golvet vid ${x.toFixed(1)}, ${z.toFixed(1)}`);
        x = z = Infinity;
      }
    }
    return ut;
  };
  const borjan = await skapa(), slutet = await skapa(vidSkal(SIST, kontoret.moment.map((m) => m.id))), trave = await skapa(vidSkal(4, lostaFore(kontoret, 4)));
  stall(trave, 1, TRAVE.ring[0] + 0.6, TRAVE.ring[1] - 0.2);
  for (let t = 0; t < 1.2; t += INST.steg) trave.steg([STILLA, { ...STILLA, formaga: t < 0.02 ? 1 : 0, hallerFormaga: true }]);
  expect(laget(trave).gomt.utdragen).toBe(1);
  expect([borjan, slutet, trave].map(overhang)).toEqual([[], [], []]);
});
test('vägvisaren svarar var hunden än är, även mitt emellan två golv', async () => {
  const golv = kontoret.block.filter((b) => b.typ === 'mark').map((b) => [b.z + b.d / 2, b.z - b.d / 2] as const).sort((a, b) => b[0] - a[0]);
  for (const klart of [[], kontoret.moment.map((m) => m.id)]) {
    const v = await skapa(vidSkal(5, klart)), vag = laget(v).vag!, fel: string[] = [];
    golv.slice(1).forEach(([efter], n) => {
      const fore = golv[n][1];
      if (fore - efter < 0.1) return;
      for (const i of HUND) for (const y of [0, -0.4]) for (let z = fore + 1.2; z > efter - 1.2; z -= 0.45) for (let x = -13; x <= 13; x += 1.3) {
        Object.assign(v.hundar[i], { x, y, z, paMarken: true });
        for (const mal of [{ x: 0, z: fore + 4 }, { x: 0, z: efter - 4 }]) {
          const q = vag(i, mal);
          if (q && !(Number.isFinite(q.x) && Number.isFinite(q.z) && Math.abs(q.x) < 14)) fel.push(`${i} ${x.toFixed(1)} ${y} ${z.toFixed(1)}`);
        }
      }
    });
    expect(fel).toEqual([]);
  }
});
test('den som står kvar utanför svängdörren går in själv, och den som är ensam på andra sidan bollhavet hämtas', async () => {
  const v = await skapa(vidSkal(0, ['svangdorren']));
  stall(v, 0, -4, -3), stall(v, 1, 0, -19);
  expect(kor(v, 20, (q) => q.hundar[0].z < DORR.z - 2)).toBeLessThan(12);
  // Pappret är indraget och Echo är redan över. Då hämtar en bubbla tillbaka honom, för ensam kan Kåda inte mata ut det.
  const w = await skapa(fore('pappret', 2));
  stall(w, 0, 0, HAVET.z1 - 2), stall(w, 1, 0, HAVET.z0 + 4);
  expect(laget(w).papper.ensam(0)).toBe(true);
  let t = 0;
  for (; t < 12 && !(w.hundar[0].z > HAVET.z0 && !w.hundar[0].bubbla); t += DT) w.steg([STILLA, STILLA]);
  expect({ hemma: w.hundar[0].z > HAVET.z0, snabbt: t < 9 }).toEqual({ hemma: true, snabbt: true });
});
test('vägvisaren går runt det som står i vägen, men aldrig igenom', async () => {
  const v = await skapa(), { vag } = laget(v), lador = kontoret.block.filter((b) => b.typ === 'osynlig' && !b.rund && !b.vrid && b.topp > 2 && b.topp - b.h < 0.2 && b.b > 2 && Math.abs(b.x) + b.b / 2 < 12.6 && b.z > -184 && b.z !== MASKINEN.z);
  expect(lador.length).toBeGreaterThan(2);
  for (const b of lador) for (const i of HUND) {
    // Från framsidan till baksidan. Hunden flyttas till varje punkt den får, och ingen sträcka får gå genom lådan.
    const mal = { x: b.x, z: b.z - b.d / 2 - 0.8 };
    let [x, z] = [b.x, b.z + b.d / 2 + 0.8], steg = 0, genom = false;
    for (; steg < 40; steg++) {
      stall(v, i, x, z), stall(v, i ? 0 : 1, x > 0 ? -12 : 12, z);
      const dit = vag!(i, mal) ?? mal;
      for (let t = 0; t <= 1; t += 0.02) genom ||= Math.abs(x + (dit.x - x) * t - b.x) < b.b / 2 && Math.abs(z + (dit.z - z) * t - b.z) < b.d / 2;
      (x = dit.x), (z = dit.z);
      if (x === mal.x && z === mal.z) break;
    }
    expect({ x: b.x, z: b.z, i, framme: steg < 40, svangar: steg > 0, genom }).toEqual({ x: b.x, z: b.z, i, framme: true, svangar: true, genom: false });
  }
  // Är det fritt är det bara att gå rakt. Står vännen i vägen går den runt.
  stall(v, 0, 0, -15.5), stall(v, 1, 8, -15.5);
  expect(vag!(0, { x: 3, z: -15.5 })).toBe(null);
  stall(v, 1, 1.5, -15.5);
  expect(Math.abs(vag!(0, { x: 3, z: -15.5 })!.z + 15.5)).toBeGreaterThan(0.2);
});
test('kopiatorn: ligger spelaren på glaset trycker datorns hund på knappen, och ligger den själv där kommer den ner', async () => {
  for (const pa of HUND) {
    const v = await skapa(skal(3)), dator = (pa ? 0 : 1) as 0 | 1, ai = new Kompis(), l = laget(v).hyss;
    stall(v, pa, ...KOPIATOR.upp), stall(v, dator, KOPIATOR.upp[0] - 2, KOPIATOR.upp[1] + 1.5);
    ensam(v, pa, { ...STILLA, formaga: 1 });
    for (let t = 0; t < 9; t += DT) ensam(v, dator, ai.las(v, dator));
    expect({ pa, ligger: l.pagglas, bilder: l.kopior.length > 1 }).toEqual({ pa, ligger: pa, bilder: true });
  }
  // Är kassaskåpet redan undan ligger den inte kvar och väntar på sin kopia.
  const v = await skapa(vidSkal(3, [...lostaFore(kontoret, 3), 'kopian'])), ai = new Kompis();
  stall(v, 0, ...KOPIATOR.upp), stall(v, 1, -4, -334.5);
  ensam(v, 0, { ...STILLA, formaga: 1 });
  for (let t = 0; t < 4; t += DT) ensam(v, 0, ai.las(v, 0));
  expect({ ombord: v.hundar[0].ombord, nere: v.hundar[0].y < 0.2 }).toEqual({ ombord: '', nere: true });
});
test('ringklockan ringer på riktigt först när båda har tryckt, och datorns hund kommer och trycker med spelaren', async () => {
  const vid = [RINGKLOCKA.x, RINGKLOCKA.z + 1.4] as const, antal = (v: Varld, typ: string) => v.handelser.filter((h) => h.typ === typ).length;
  const nytt = async () => { const v = await skapa(skal(0)); stall(v, 0, vid[0] - 0.7, vid[1]), stall(v, 1, vid[0] + 0.6, vid[1]); return v; };
  for (const i of HUND) {
    const v = await nytt(), d = (1 - i) as 0 | 1;
    let plinga = 0, pling = 0;
    const tryck = (q: 0 | 1, sekunder: number) => { for (let n = 0; n < sekunder / DT; n++) ensam(v, q, n ? STILLA : { ...STILLA, formaga: 1 }), (plinga += antal(v, 'kontor:plinga')), (pling += antal(v, 'kontor:pling')), v.handelser.length = 0; };
    for (let n = 0; n < 8; n++) tryck(i, 1);
    expect({ i, plinga, pling }).toEqual({ i, plinga: 8, pling: 0 });
    // Väntar vännen för länge får de börja om, men inom några sekunder räcker det.
    tryck(i, INST.kontor.hyss.klocka + 1), tryck(d, 1);
    expect({ i, pling }).toEqual({ i, pling: 0 });
    tryck(i, 0.5);
    expect({ i, pling, ringer: laget(v).hyss.pling < 1 }).toEqual({ i, pling: 1, ringer: true });
    // Datorns hund rör den aldrig själv, men svarar när spelaren har tryckt.
    const w = await nytt(), ai = new Kompis();
    const kor = (sekunder: number, forst: Styrning) => { for (let n = 0; n < sekunder / DT; n++) { const a = ai.las(w, d), s = n ? STILLA : forst; w.steg(i ? [a, s] : [s, a]); } };
    kor(6, STILLA);
    expect({ i, sjalv: laget(w).hyss.tryckt[d] > 6 }).toEqual({ i, sjalv: true });
    kor(4, { ...STILLA, formaga: 1 });
    expect({ i, ihop: laget(w).hyss.pling < 4 }).toEqual({ i, ihop: true });
  }
});
test('vad som än händer går kapitlet att klara efteråt', async () => {
  // Två hundar som springer omkring, hoppar och trycker på måfå en stund vid varje skål, och sedan två som vet vad de gör.
  const fast: object[] = [];
  for (let n = 0; n < kontoret.skalar.length; n++) for (const fro of [7, 81]) {
    const v = await skapa(skal(n)), r = slumpen(fro * 991 + n), s: Styrning[] = [{ ...STILLA }, { ...STILLA }];
    for (let t = 0; t < 40 && !v.klar; t += DT) {
      for (const i of HUND) {
        if (r() < 0.03) Object.assign(s[i], { x: r() * 2 - 1, z: r() * 2 - 1.15 });
        s[i] = { ...s[i], hopp: r() < 0.012 ? 1 : 0, formaga: r() < 0.03 ? 1 : 0, hallerFormaga: r() < 0.02 ? !s[i].hallerFormaga : s[i].hallerFormaga };
      }
      v.steg([s[0], s[1]]);
    }
    const tid = kor(v, 560);
    if (!v.klar) fast.push({ n, fro, moment: v.moment()?.id, tid, hundar: v.hundar.map((h) => [h.x, h.y, h.z].map((q) => +q.toFixed(1)).join(' ') + h.ombord) });
  }
  expect(fast).toEqual([]);
}, 400000);
test('allt som händer på kontoret låter, och varje inspelning finns', () => {
  const regler = Object.values(import.meta.glob('../src/regler/kontor/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const hander = [...new Set([...regler.matchAll(/'kontor:([a-z]+)'/g)].map((m) => m[1]))], finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((q) => q.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  expect(hander.length).toBeGreaterThan(50);
  expect(hander.filter((q) => !LJUD[q])).toEqual([]);
  const ur = Object.values(LJUD).flatMap((q) => [-1, 0, 1, 2, 3, 6, 8].flatMap((nr) => [q({ nr, z: -40 }, true), q({ nr, z: -330 }, false)])).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...ljudkod.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]);
  expect(direkt.length).toBeGreaterThan(8);
  expect([...new Set([...ur, ...direkt])].filter((q) => !finns.has(q))).toEqual([]);
});
