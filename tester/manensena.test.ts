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
  ['lyktan', 1, 0.8, [0], 20], ['hoppbanan', 2, 0.6, [1], 55], ['hoppbanan', 2, 0.8, [1], 65], ['hoppbanan', 2, 1.2, [1], 65], ['svansen', 1, 1.2, [0], 30], ['svansen', 1, 0.6, [0, 1], 30], ['lyktan2', 2, 1.5, [0], 30], ['tefatet', 3, 1.2, [0, 1], 25], ['bron', 2, 0.5, [1], 25], ['bron', 2, 1, [1], 30], ['bron', 2, 2, [1], 35], ['bron', 2, 1.5, [0], 25], ['vackning3', 3, 1.5, [0], 45], ['vackning3', 3, 1, [0, 1], 45], ['fyren', 4, 1.5, [0], 25], ['fyren', 4, 1, [1], 25],
];
test.each(SENA)('%s från skål %i går att klara %f s för sent för hund %j på högst %i s', async (moment, skal, sen, vem, hogst) => {
  // Stjärnan vaknar i tre steg efter varandra, så dit spelar de sig fram.
  const v = await skapa(vidSkal(skal, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === (moment === 'vackning3' ? 'tefatet' : moment))).map((m) => m.id)));
  const k = [new Kompis(true), new Kompis(true)], ko: Styrning[][] = [[], []], n = Math.round(sen / DT);
  let inne = 0;
  for (let n = 0; v.moment()?.id !== moment && n < 90 / DT; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.moment()?.id).toBe(moment);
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
  expect(await prova(0.2)).toEqual(['flyger', 0]);
  expect(await prova(0.5)).toEqual(['flyger', 0]);
  expect(await prova(-0.1)).toEqual(['flyger', 0]);
  expect(await prova(-0.6)).toEqual(['tom', 1]);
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
  expect(await prova(0.3, 4)).toEqual({ klar: true, missar: 0 });
  expect((await prova(0.8, 9)).missar).toBeGreaterThan(0);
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

test('den tredje väckningen: ballongen sliter sig om Echo dröjer, men den som skäller i tid hinner', async () => {
  const prova = async (sen: number, sek: number) => {
    const v = await skapa(vidSkal(3, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === 'vackning3')).map((m) => m.id))), { stjarnan: q, stenar } = v.egna as Rymd, b = stenar.find((s) => s.s.id === 'ballongen')!;
    Object.assign(q, { vaken: 2, vackt: 9, vand: 0, upp: 1 });
    stall(v, 0, ...q.d.echo[2]), stall(v, 1, b.s.x + 1.2, b.s.z + 0.8);
    v.auto[0] = v.auto[1] = false;
    v.hundar[0].vinkel = Math.atan2(b.s.x - v.hundar[0].x, b.s.z - v.hundar[0].z);
    let nere = 0, t = 0, slet = 0, hogst = 0;
    for (; t < sek && q.vaken === 2; t += DT) {
      nere = b.stilla ? nere + DT : 0;
      v.handelser.length = 0;
      v.steg([{ ...STILLA, formaga: nere >= sen && nere < sen + DT ? 1 : 0 }, { ...STILLA, hallerFormaga: true }]);
      slet += v.handelser.filter((h) => h.typ === 'rymd:sliter').length;
      if (slet) hogst = Math.max(hogst, v.hundar[1].y);
    }
    const ut = { klar: q.vaken === 3, slet, tid: t, hogst };
    v.frigor();
    return ut;
  };
  expect(await prova(0.6, 8)).toMatchObject({ klar: true, slet: 0 });
  const sen = await prova(1.7, 40), aldrig = await prova(99, 12);
  expect(sen.klar).toBe(true);
  expect(sen.slet).toBeGreaterThan(0);
  expect(sen.slet).toBeLessThan(4);
  expect(aldrig.klar).toBe(false);
  expect(aldrig.slet).toBeGreaterThan(1);
  // Han far upp en bit med den, men inte mer än ett litet hopp.
  expect(aldrig.hogst).toBeGreaterThan(0.2);
  expect(aldrig.hogst).toBeLessThan(2);
}, 120_000);

test('svansen: den som hoppar först har inte missat något om vännen hinner med, men dröjer vännen räknas det en gång', async () => {
  // Echo hoppar först och Kåda så många sekunder senare.
  const prova = async (sen: number) => {
    const v = await skapa(vidSkal(1, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === 'svansen')).map((m) => m.id))), q = (v.egna as Rymd).svans('svansen');
    for (const i of [0, 1] as const) { const [x, y, z] = q.plats(i); stall(v, i, x, z, y); }
    v.auto[0] = v.auto[1] = false;
    let n = 0, mest = 0, for_ = false;
    for (; n < 40; n++) v.steg(n < 2 ? [{ ...STILLA, formaga: 1 }, { ...STILLA, formaga: 1 }] : [STILLA, STILLA]);
    expect(q.tag.every((t) => t > 0.3)).toBe(true);
    for (n = 0; n < 100; n++) {
      v.steg([{ ...STILLA, hopp: n === 1 ? 1 : 0 }, { ...STILLA, hopp: n === 1 + Math.round(sen / DT) ? 1 : 0 }]);
      (mest = Math.max(mest, q.missar)), (for_ ||= q.f >= 0);
    }
    v.frigor();
    return [for_, mest];
  };
  expect(await prova(0)).toEqual([true, 0]);
  expect(await prova(0.25)).toEqual([true, 0]);
  expect(await prova(9)).toEqual([false, 1]);
  expect(await prova(0.5)).toEqual([false, 1]);
}, 60_000);

test('datorns Echo vid muren på planeten vänder sig mot den och skäller, även när han står rätt men åt fel håll', async () => {
  for (const at of [-0.62, -0.5, -0.4]) {
    const v = await skapa(vidSkal(2, manen.moment.slice(0, manen.moment.findIndex((m) => m.id === 'planeten')).map((m) => m.id))), { planet: p } = v.egna as Rymd, k = [new Kompis(true), new Kompis(true)];
    for (let t = 0; t < 60 && p.pussel !== 1; t += DT) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    const mur = p.tappvinkel(1, 0), drar = (): Styrning => ({ ...k[1].las(v, 1), formaga: 0 });
    // Kåda drar ner muren. Echo har just vänt sig bort när han stannar på sin plats.
    for (let t = 0; t < 12 && p.tapp[1][0] > 0.1; t += DT) v.steg([STILLA, drar()]);
    Object.assign(p.hund[0], { v: mur + at, hall: -1, fart: 0 });
    const dator = new Kompis();
    v.ensam = 1;
    let t = 0;
    for (; t < 10 && p.pussel === 1; t += DT) v.steg([dator.las(v, 0), drar()]);
    expect({ at, klar: p.pussel !== 1, snabbt: t < 6 }).toEqual({ at, klar: true, snabbt: true });
    v.frigor();
  }
}, 120_000);
