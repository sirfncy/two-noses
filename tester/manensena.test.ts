import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { manen } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Den som alltid trycker för sent. Hjälpen växer för varje försök, så att det går till slut hur sen man än är. */
const { skapa, vidSkal } = spelare(manen), DT = INST.steg;
const SENA: [moment: string, skal: number, sen: number, vem: (0 | 1)[], hogst: number][] = [
  ['landaren', 0, 1.5, [0], 30], ['bilen', 0, 0.7, [0], 95], ['meteorerna', 1, 1.5, [0], 60], ['meteorerna', 1, 1.8, [0], 65], ['meteorerna', 1, 0.8, [1], 80], ['meteorerna', 1, 0.8, [0, 1], 85],
  ['lyktan', 1, 0.8, [0], 20], ['hoppbanan', 2, 0.6, [1], 55], ['hoppbanan', 2, 0.8, [1], 65], ['hoppbanan', 2, 1.2, [1], 65], ['lyktan2', 2, 1.5, [0], 30], ['tefatet', 3, 1.2, [0, 1], 25], ['bron', 2, 0.5, [1], 25], ['bron', 2, 1, [1], 30], ['bron', 2, 2, [1], 35], ['bron', 2, 1.5, [0], 25], ['fyren', 4, 1.5, [0], 25], ['fyren', 4, 1, [1], 25],
];
test.each(SENA)('%s från skål %i går att klara %f s för sent för hund %j på högst %i s', async (moment, skal, sen, vem, hogst) => {
  const v = await skapa(vidSkal(skal, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === moment)).map((m) => m.id)));
  const k = [new Kompis(true), new Kompis(true)], ko: Styrning[][] = [[], []], n = Math.round(sen / DT);
  let inne = 0;
  while (v.moment()?.id !== moment) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  for (; inne < hogst + 5 && v.moment()?.id === moment; inne += DT) {
    const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
    for (const i of vem) {
      ko[i].push(s[i]);
      const forr = ko[i].length > n ? ko[i].shift() : undefined;
      s[i] = { ...s[i], formaga: forr?.formaga ?? 0, hallerFormaga: forr?.hallerFormaga ?? false };
    }
    v.steg(s);
  }
  expect(inne).toBeLessThan(hogst);
  v.frigor();
}, 400_000);

test('datorns Kåda tar tyngdstenen vid fyren så fort Echo är full av stoft, även om han har hoppat upp på stenen', async () => {
  const v = await skapa(vidSkal(4, [])), q = (v.egna as Rymd).krafter, { sten: [x, z] } = q.d.vippor[1], k = [new Kompis(true), new Kompis(true)];
  stall(v, 1, x, z, INST.rymd.kraft.sten * 1.8 + 0.05);
  let t = 0;
  for (; t < 12 && q.tung <= 0; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(t).toBeLessThan(10);
  for (; t < 40 && !q.fyrklar; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(q.fyrklar).toBe(true);
  v.frigor();
}, 60_000);

test('bron av skall: den som trycker när ringen kommer åker med, men den som bara håller inne missar ringen de första gångerna', async () => {
  const borja = async () => {
    const v = await skapa(vidSkal(2, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === 'bron')).map((m) => m.id))), { bro } = v.egna as Rymd;
    stall(v, 0, 0, bro.d.z[0] + 5.4), stall(v, 1, ...bro.plats(false));
    v.auto[0] = v.auto[1] = false;
    v.hundar[0].vinkel = Math.PI;
    for (let n = 0; n < 20; n++) v.steg([STILLA, STILLA]);
    return { v, bro };
  };
  // Echo skäller efter 1 s. Kåda trycker så många sekunder senare, eller håller inne hela tiden.
  const prova = async (nar: number | 'hela') => {
    const { v, bro } = await borja();
    for (let n = 0; n < 150 && bro.lage === 'tom' && !bro.missar; n++) v.steg([{ ...STILLA, formaga: n === 60 ? 1 : 0 }, { ...STILLA, hallerFormaga: nar === 'hela' || (n >= 60 + nar / DT && n < 60 + nar / DT + 6) }]);
    const ut = [bro.lage, bro.missar];
    v.frigor();
    return ut;
  };
  expect(await prova(0.35)).toEqual(['flyger', 0]);
  expect(await prova(0.6)).toEqual(['flyger', 0]);
  expect(await prova(-0.4)).toEqual(['flyger', 0]);
  expect(await prova(1.2)).toEqual(['tom', 1]);
  expect(await prova('hela')).toEqual(['tom', 1]);
  const { v, bro } = await borja();
  for (let n = 0; n < 1500 && bro.lage === 'tom'; n++) v.steg([{ ...STILLA, formaga: n % 100 === 90 ? 1 : 0 }, { ...STILLA, hallerFormaga: true }]);
  expect([bro.lage, bro.missar]).toEqual(['flyger', 6]);
  v.frigor();
}, 120_000);

test('planetens hjärta fjädrar: den som står där ensam studsar av, och två som landar nästan samtidigt klarar det', async () => {
  const borja = async () => {
    const v = await skapa(vidSkal(2, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === 'planeten')).map((m) => m.id))), { planet: p } = v.egna as Rymd, k = [new Kompis(true), new Kompis(true)];
    for (let t = 0; t < 60 && p.pussel !== 2; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(p.pussel).toBe(2);
    return { v, p };
  };
  // Var och en går till tappen och hoppar upp på den. Den andra kommer så många sekunder efter den första.
  const prova = async (isar: number, sek: number) => {
    const { v, p } = await borja();
    v.auto[0] = v.auto[1] = true;
    let t = 0;
    for (; t < sek && p.pussel === 2; t += DT) v.steg([0, 1].map((n) => {
      const i = n as 0 | 1, q = p.hund[i], mal = p.tappvinkel(2, i), d = (((mal - q.v + 9.42478) % 6.28319) - 3.14159) * INST.rymd.planet.r, vantar = i === 1 && t < 1.5 + isar;
      const at = vantar || t < 1.5 ? (Math.abs(d) > 0.95 ? Math.sign(d) : 0) : Math.abs(d) < 0.12 ? 0 : Math.sign(d);
      return { ...STILLA, x: Math.cos(q.v) * at, z: Math.sin(q.v) * at };
    }) as [Styrning, Styrning]);
    const ut = { klar: p.pussel !== 2, missar: p.missar };
    v.frigor();
    return ut;
  };
  expect(await prova(0, 4)).toEqual({ klar: true, missar: 0 });
  expect(await prova(0.5, 4)).toEqual({ klar: true, missar: 0 });
  expect((await prova(1.4, 9)).missar).toBeGreaterThan(0);
  expect((await prova(1.4, 9)).klar).toBe(true);
  // Kommer den andra aldrig studsar den första om och om igen.
  const ensam = await prova(99, 8);
  expect(ensam.klar).toBe(false);
  expect(ensam.missar).toBeGreaterThan(2);
  // Datorns hund följer med upp så fort spelaren hoppar, vem spelaren än är. Och dröjer spelaren visar den hur man gör.
  for (const jag of [0, 1] as const) {
    const { v, p } = await borja(), dator = new Kompis(), van = jag ? 0 : 1;
    v.ensam = jag, v.auto[jag] = false, v.auto[van] = true;
    const spel = (vill: boolean) => { const q = p.hund[jag], d = (((p.tappvinkel(2, jag) - q.v + 9.42478) % 6.28319) - 3.14159) * INST.rymd.planet.r, at = vill ? (Math.abs(d) < 0.12 ? 0 : Math.sign(d)) : Math.abs(d) > 1 ? Math.sign(d) : 0; return { ...STILLA, x: Math.cos(q.v) * at, z: Math.sin(q.v) * at, hopp: vill && Math.abs(d) < 1 && Math.abs(d) > 0.5 && q.hojd < 0.05 ? 1 : 0 }; };
    const steg = (vill: boolean) => { const a = spel(vill), b = dator.las(v, van); v.steg(jag ? [b, a] : [a, b]); };
    for (let t = 0; t < 3; t += DT) steg(false);
    expect(p.missar).toBe(0);
    let t = 0;
    for (; t < 5 && p.pussel === 2; t += DT) steg(true);
    expect({ jag, klar: p.pussel !== 2, missar: p.missar }).toEqual({ jag, klar: true, missar: 0 });
    v.frigor();
    const { v: w, p: q } = await borja(), d2 = new Kompis();
    w.ensam = jag, w.auto[jag] = false, w.auto[van] = true;
    for (let s = 0; s < 14; s += DT) { const b = d2.las(w, van); w.steg(jag ? [b, STILLA] : [STILLA, b]); }
    expect(q.missar).toBeGreaterThan(1);
    w.frigor();
  }
}, 240_000);
