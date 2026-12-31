import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { DORRAR, RACET, SOPARE, STARTER } from '../src/regler/kontor/stolsracet';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';

const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const;
const SKAL = kontoret.skalar.findIndex((s) => s.z < RACET.start + 12), vidStart = () => skapa(vidSkal(SKAL, lostaFore(kontoret, SKAL)));
const slumpen = (fro: number) => () => { fro = (fro * 1103515245 + 12345) % 2147483648; return fro / 2147483648; };
type Spelare = (v: Varld, i: 0 | 1) => Styrning;
const dator = (): Spelare => { const k = new Kompis(true); return (v, i) => k.las(v, i); };
/** En medelmåttig spelare: ser allt en kvarts sekund för sent, styr lite snett och trycker olika snabbt varje gång. */
function medel(fro: number, sen = 0.25, slarv = 0.12): Spelare {
  const k = new Kompis(true), slump = slumpen(fro), ko: Styrning[] = [], tryck = new Map<string, number>();
  let snett = 0, mal = 0, forr = false;
  const normal = () => Math.sqrt(-2 * Math.log(slump() + 1e-9)) * Math.cos(2 * Math.PI * slump());
  return (v, i) => {
    const s = { ...k.las(v, i) }, race = laget(v).race, nu = v.stegNr * DT;
    if (race.fas !== 'aker') return (ko.length = 0), tryck.clear(), s;
    if (slump() < DT * 1.4) mal = normal() * 0.28;
    snett += (mal - snett) * DT * 4;
    ko.push(s);
    const gammal = ko.length > sen / DT ? ko.shift()! : { ...STILLA, z: i ? -1 : 0 }, ut: Styrning = { ...gammal, x: Math.max(-1, Math.min(1, gammal.x + (i === 0 || race.aker ? snett : 0))), hopp: 0, formaga: 0 };
    // Det som ska hända på ett ögonblick trycker den på när märket säger till.
    const vem = i ? 'klibb' : 'skall', T = race.tecken().filter((q) => q.vem === vem || q.vem === 'bada');
    for (const q of T) if (q.nu && q.knapp !== 'hall' && !tryck.has(q.id)) tryck.set(q.id, nu + Math.max(0.05, sen + normal() * slarv));
    for (const [id, nar] of tryck) if (nu >= nar && nar > 0) { tryck.set(id, -1); if (id.startsWith('dorr')) ut.formaga = 1; else ut.hopp = 1; }
    for (const id of tryck.keys()) if (!T.some((q) => q.id === id) && tryck.get(id) === -1) tryck.delete(id);
    if (gammal.hopp && !T.some((q) => q.knapp === 'hopp') && !forr) ut.hopp = 1;
    forr = !!gammal.hopp;
    return ut;
  };
}
async function racet(a: Spelare, b: Spelare, sekunder = 240) {
  const v = await vidStart(), race = laget(v).race, logg: string[] = [];
  let t0 = -1, t = 0, krockar = 0, langst = 0, sist = 0, nr = 0;
  for (; t < sekunder && !race.klar; t += DT) {
    v.steg([a(v, 0), b(v, 1)]);
    if (t0 < 0 && race.fas === 'aker') (t0 = t), (sist = t);
    if (race.krockar > krockar) (krockar = race.krockar), logg.push(`${race.krock!.id} ${race.z.toFixed(1)} v${race.fart.toFixed(1)}`);
    if (race.nr > nr) (langst = Math.max(langst, t - sist)), (sist = t), (nr = race.nr);
  }
  return { v, race, tid: t - t0, krockar, logg, langst };
}

const forare = [dator(), dator()];

test('två datorer kör racet utan att krocka, på en dryg minut', async () => {
  const r = await racet(dator(), dator());
  console.log('RACE', r.tid.toFixed(1), r.krockar, r.logg, r.race.z.toFixed(1), r.race.fas, r.langst.toFixed(1));
  expect({ klar: r.race.klar, krockar: r.krockar }).toEqual({ klar: true, krockar: 0 });
  expect(r.tid).toBeGreaterThan(55);
  expect(r.tid).toBeLessThan(85);
  expect(r.langst).toBeLessThan(6);
});
test('en medelmåttig spelare krockar några gånger men kommer fram', async () => {
  const antal: number[] = [], tider: number[] = [], var_: Record<string, number> = {};
  for (let fro = 1; fro <= 12; fro++) {
    const r = await racet(medel(fro), medel(fro + 100));
    expect({ fro, klar: r.race.klar }).toEqual({ fro, klar: true });
    antal.push(r.krockar), tider.push(+r.tid.toFixed(0));
    for (const l of r.logg) var_[l.split(' ')[0]] = (var_[l.split(' ')[0]] ?? 0) + 1;
  }
  const snitt = antal.reduce((a, b) => a + b, 0) / antal.length;
  console.log('MISSAR', antal.join(' '), 'snitt', snitt.toFixed(1), 'tider', tider.join(' '), var_);
  expect(snitt).toBeGreaterThan(1.5);
  expect(snitt).toBeLessThan(6);
});
test('starterna ligger så tätt att ingen kastas mer än fem sekunder tillbaka', () => {
  for (let n = 1; n < STARTER.length; n++) expect(STARTER[n - 1] - STARTER[n]).toBeLessThan(37);
  expect(STARTER[STARTER.length - 1] - RACET.mal).toBeLessThan(33);
});
test('en ensam spelare klarar racet med datorn, i båda rollerna', async () => {
  for (const jag of HUND) {
    const ai = new Kompis(), a: Spelare = (v, i) => ai.las(v, i), r = await racet(jag ? a : medel(5), jag ? medel(6) : a);
    expect({ jag, klar: r.race.klar }).toEqual({ jag, klar: true });
    expect(r.tid).toBeLessThan(130);
  }
});
test('datorn kör inte racet åt spelaren', async () => {
  const still: Spelare = () => STILLA;
  for (const jag of HUND) {
    // Spelaren kliver på men gör sedan ingenting.
    const ai = new Kompis(), a: Spelare = (v, i) => ai.las(v, i), k = dator(), bara: Spelare = (v, i) => (laget(v).race.fas === 'star' ? k(v, i) : STILLA);
    const r = await racet(jag ? a : bara, jag ? bara : a, 90);
    expect({ jag, klar: r.race.klar }).toEqual({ jag, klar: false });
    // Står spelaren bara still kommer stolen aldrig iväg.
    const q = await racet(jag ? a : still, jag ? still : a, 20);
    expect({ jag, fas: q.race.fas }).toEqual({ jag, fas: 'star' });
  }
});
test('ett barn som trycker på allt hela tiden kommer också fram', async () => {
  for (const jag of HUND) {
    const slump = slumpen(40 + jag), s: Styrning = { ...STILLA }, k = dator(), ai = new Kompis();
    const barnet: Spelare = (v, i) => {
      if (laget(v).race.fas === 'star') return k(v, i);
      if (slump() < 0.04) Object.assign(s, { x: slump() * 2 - 1, z: -slump() - 0.2 });
      return { ...s, hopp: slump() < 0.08 ? 1 : 0, formaga: slump() < 0.1 ? 1 : 0, hallerFormaga: slump() < 0.1 };
    };
    const a: Spelare = (v, i) => ai.las(v, i), r = await racet(jag ? a : barnet, jag ? barnet : a, 600);
    console.log('BARNET', jag, r.tid.toFixed(0), r.krockar);
    expect({ jag, klar: r.race.klar }).toEqual({ jag, klar: true });
  }
});
test('dörren öppnas bara av ett skall i rätt tid, och rampen kräver båda', async () => {
  // Skäller han alldeles för tidigt har dörren hunnit falla igen när de kommer fram.
  const tidigt = await racet((v, i) => { const s = { ...forare[0](v, i) }, r = laget(v).race; return r.fas !== 'star' ? { ...s, formaga: r.z < -608.6 && r.z > -609 ? 1 : 0 } : s; }, (v, i) => forare[1](v, i), 25);
  expect(tidigt.logg[0]).toMatch(/^dorr0/);
  for (const jag of HUND) {
    const k = [dator(), dator()], r = await racet((v, i) => { const s = { ...k[0](v, i) }; return !jag && laget(v).race.z < -826 ? { ...s, hopp: 0 } : s; }, (v, i) => { const s = { ...k[1](v, i) }; return jag && laget(v).race.z < -826 ? { ...s, hopp: 0 } : s; }, 60);
    expect(r.logg[0]).toMatch(/^ramp0/);
  }
});
test('den som har stannat precis framför en robot kommer också vidare med datorn', async () => {
  for (const n of [0, 1, 2, 3]) {
    const v = await vidStart(), race = laget(v).race, k = [dator(), dator()];
    for (let t = 0; t < 14 && race.fas !== 'aker'; t += DT) v.steg([k[0](v, 0), k[1](v, 1)]);
    Object.assign(race, { z: SOPARE[n].z + 3.1, x: 0, fart: 0, nr: STARTER.filter((z) => z > SOPARE[n].z + 3.1).length - 1 });
    DORRAR.forEach((q, i) => { race.dorrar[i].forbi = q.z > race.z; });
    for (let t = 0; t < 25 && race.z > SOPARE[n].z - 5; t += DT) v.steg([k[0](v, 0), k[1](v, 1)]);
    expect(race.z).toBeLessThan(SOPARE[n].z - 4.9);
  }
});
test('två missar på samma ställe gör just det lättare', async () => {
  const v = await vidStart(), race = laget(v).race;
  expect([race.lugn('dorr2'), race.lugn('dorr3')]).toEqual([1, 1]);
  race.missar.dorr2 = 2;
  expect([race.lugn('dorr2'), race.lugn('dorr3')]).toEqual([INST.kontor.stolsrace.lugnare, 1]);
});
test('den som skäller lite för sent får hjälp efter två missar, och lättnaden följer med till nästa dörr', async () => {
  // Skallet kommer först när stolen är framme vid dörren.
  const k = dator(), sen: Spelare = (v, i) => {
    const s = { ...k(v, i) }, r = laget(v).race;
    if (r.fas === 'star') return s;
    const d = DORRAR.find((q, n) => !r.dorrar[n].forbi && q.z < r.z);
    return { ...s, formaga: d && r.z - d.z < 1.35 && v.stegNr % 6 === 0 ? 1 : 0 };
  }, r = await racet(sen, dator(), 200);
  const vid = (n: number) => r.logg.filter((l) => l.startsWith(`dorr${n}`)).length;
  expect({ klar: r.race.klar, forsta: vid(0) }).toEqual({ klar: true, forsta: 2 });
  expect(vid(5)).toBeLessThan(2);
});
test('efter racet står stolen parkerad, och ingen kommer tillbaka in på banan', async () => {
  const v = await skapa(vidSkal(SKAL + 1, lostaFore(kontoret, SKAL + 1)));
  expect(laget(v).race.klar).toBe(true);
  for (let t = 0; t < 6; t += DT) v.steg([{ ...STILLA, z: 1, x: -0.3 }, { ...STILLA, z: 1, hopp: 1 }]);
  for (const h of v.hundar) expect(h.z).toBeLessThan(RACET.mal + 0.6);
});
test('stolen tar fart mjukt när den snurrar efter en krock', async () => {
  const v = await vidStart(), race = laget(v).race, a = medel(3), b = medel(4), steg: number[] = [];
  let forr = 0;
  for (let n = 0; n < 200 / DT && !(race.krockar > 0 && race.fas === 'tillbaka') && !race.klar; n++) {
    v.steg([a(v, 0), b(v, 1)]);
    if (race.fas === 'krock') steg.push(Math.abs(race.vinkel - forr));
    forr = race.vinkel;
  }
  expect(race.krockar).toBeGreaterThan(0);
  expect(steg[0]).toBeLessThan(0.05);
  expect(Math.max(...steg)).toBeLessThan(0.36);
});
