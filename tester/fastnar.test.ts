import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { BO, bon, iBoet, lostaFore, type Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KAPITEL, kapitel } from '../src/varldar';
import { spelare, stall } from './spela';

/** Ingen får bli fast, hur tokigt de än har sprungit. Här ställs hundarna där det har gått snett, och sedan ska det gå att spela vidare. */
const TRADGARDEN = kapitel('tradgarden')!, AKERN = kapitel('storbygget')!;
async function vid(bana: Bana, id: string) {
  const { skapa, vidSkal } = spelare(bana), m = bana.moment.find((q) => q.id === id)!;
  // Allt som ska göras före momentet är redan gjort.
  const skal = bana.skalar.reduce((b, s, n) => (s.z > m.z ? n : b), 0), fore = (z: number) => z > m.z + 1;
  const gjort = [...bana.tunga, ...bana.maskiner, ...(bana.egna?.pussel ?? [])].filter((q) => fore(q.z)).map((q) => q.id), portar = bana.portar.flatMap((p, n) => (fore(p.block.z) ? [`port${n}`] : [])), far = bana.vallningar.filter((q) => fore(q.vag.z)).map((q) => q.id);
  return { v: await skapa(vidSkal(skal, [...new Set([...lostaFore(bana, skal), ...gjort, ...portar, ...far])])), m };
}
/** Två som vet vad de ska göra. Säger hur lång tid det tog och hur många gånger en bubbla hämtade någon. */
function vidare(v: Varld, klar: () => boolean, k = [new Kompis(true), new Kompis(true)], sekunder = 40) {
  let t = 0, hamtad = 0;
  for (; t < sekunder && !klar(); t += INST.steg) {
    const fore = v.hundar.map((h) => h.bubbla > 0);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.hundar.forEach((h, i) => h.bubbla > 0 && !fore[i] && hamtad++);
  }
  return { t, hamtad, klar: klar() };
}

// Den ena är över, och den andra har ramlat i och är tillbaka vid starten.
test.each([
  ['blommorna', TRADGARDEN, 'blommorna', -24.6, -14], ['bågen', TRADGARDEN, 'bagen', -51, -35], ['bågen, ytterst på kanten', TRADGARDEN, 'bagen', -51, -36.2], ['pumpblommorna', AKERN, 'pumpblommorna', -244.6, -231],
] as const)('%s: den som är kvar kommer också över', async (_, bana, id, over, kvar) => {
  for (const i of [0, 1] as const) {
    const { v, m } = await vid(bana, id);
    stall(v, i, 0, over);
    stall(v, i ? 0 : 1, 0.5, kvar);
    expect({ i, ...vidare(v, () => m.klar(v)) }).toMatchObject({ i, klar: true });
  }
});

test('står de långt ut på stranden hittar de till blommorna', async () => {
  const { v, m } = await vid(TRADGARDEN, 'blommorna');
  stall(v, 0, -3.2, -14.75);
  stall(v, 1, 6.3, -15.6);
  expect(vidare(v, () => m.klar(v)).klar).toBe(true);
});

test('Kåda har skuttat över snigeln från Echos huvud: en bubbla hämtar tillbaka', async () => {
  const { v, m } = await vid(TRADGARDEN, 'snigeln');
  stall(v, 0, 2, -58);
  stall(v, 1, 1.5, -64.5);
  const s = vidare(v, () => m.klar(v));
  expect(s).toMatchObject({ klar: true, hamtad: 1 });
});

test('den som har kommit förbi häcken medan höbalen fyller gluggen kommer tillbaka till vännen', async () => {
  for (const i of [0, 1] as const) for (const z of [-196.9, -197.3, -197.7, -198.1]) for (const [x, bakom] of [[-1.8, -0.4], [1.8, -0.5], [0, -3.2], [-5, -1.5]]) {
    const { v, m } = await vid(AKERN, 'balen'), q = v.tung('balen'), j = i ? 0 : 1;
    stall(v, 0, -0.7, -192);
    stall(v, 1, 0.7, -192);
    vidare(v, () => q.z < z);
    v.ensam = j;
    stall(v, j, 0, z + 2.2);
    stall(v, i, x, Math.min(-197.2, z + bakom));
    // Den som spelar knuffar på som man ska, och det är datorns hund som står på fel sida.
    const k = [new Kompis(true), new Kompis(true)];
    k[i] = new Kompis();
    expect({ i, z, x, ...vidare(v, () => m.klar(v), k, 30) }).toMatchObject({ i, z, x, klar: true });
    v.frigor();
  }
});

test('är det Echo som har hamnat bakom snigeln går det bra att skälla därifrån', async () => {
  const { v, m } = await vid(TRADGARDEN, 'snigeln');
  stall(v, 0, 1.5, -63.5);
  stall(v, 1, 1, -58);
  expect(vidare(v, () => m.klar(v))).toMatchObject({ klar: true, hamtad: 0 });
});

test('flotten och grusbron: de går till bron först, även från sidan', async () => {
  const a = await vid(AKERN, 'flotten');
  stall(a.v, 0, 1.6, -53.7);
  stall(a.v, 1, 8, -52);
  Object.assign(a.v.maskin('traktorn'), { propp: [0, 0], dike: 1 });
  expect(vidare(a.v, () => a.m.klar(a.v)).klar).toBe(true);
  const b = await vid(AKERN, 'grusbron');
  stall(b.v, 0, 7.4, -108.4);
  stall(b.v, 1, 1.3, -119);
  expect(vidare(b.v, () => b.m.klar(b.v)).klar).toBe(true);
});

test('datorns hund som trampar på samma ställe hämtas till spelaren, men en spelares hund aldrig', async () => {
  for (const ledare of [false, true]) {
    const { v } = await vid(TRADGARDEN, 'bagen'), k = new Kompis(ledare);
    // Vattnet är emellan, och ingen kan öppna blommorna.
    stall(v, 1, 0, -53);
    stall(v, 0, 6, -34.6);
    let hamtad = false;
    for (let t = 0; t < 12; t += INST.steg) {
      v.steg([{ ...STILLA, x: 0, z: -1, hamtas: k.las(v, 0).hamtas }, STILLA]);
      hamtad ||= v.hundar[0].bubbla > 0;
    }
    expect({ ledare, hamtad }).toEqual({ ledare, hamtad: !ledare });
  }
});

test('sitter spelaren redan på maskinen hämtas datorns hund dit, om den har kört fast på vägen', async () => {
  const { v } = await vid(AKERN, 'gravaren2'), jag = new Kompis(true), ai = new Kompis();
  v.ensam = 0;
  for (let t = 0; t < 12 && !v.hundar[0].ombord; t += INST.steg) v.steg([jag.las(v, 0), STILLA]);
  expect(v.hundar[0].ombord).toBe('gravaren2');
  // Den trampar på stället borta vid pumpan och ber om en bubbla. Förut kom den aldrig, och spelaren fick sitta kvar och vänta.
  stall(v, 1, 6, -262);
  v.steg([STILLA, { ...STILLA, hamtas: true }]);
  expect(v.hundar[1].bubbla).toBeGreaterThan(0);
  let t = 0;
  for (; t < 12 && !v.hundar[1].ombord; t += INST.steg) v.steg([STILLA, ai.las(v, 1)]);
  expect(v.hundar[1].ombord).toBe('gravaren2');
});

test('är vännen ute på blommorna bärs den som står fast tillbaka till land', async () => {
  const { v } = await vid(TRADGARDEN, 'bagen'), { inre } = v as unknown as { inre: { trygg: number[] }[] }, [b1, , b3] = v.blommor.filter((q) => q.b.id.startsWith('b'));
  for (const q of v.blommor) q.kvar = 99;
  stall(v, 0, b3.b.x, b3.b.z, b3.b.y + 0.4);
  stall(v, 1, b1.b.x, b1.b.z, b1.b.y + 0.4);
  [inre[0].trygg, inre[1].trygg] = [[0, 0, -35], [2, 0, -35]];
  for (let t = 0; t < 7; t += INST.steg) v.steg([STILLA, { ...STILLA, hamtas: t < 0.5 }]);
  expect(v.hundar[1]).toMatchObject({ bubbla: 0, paMarken: true });
  expect(Math.hypot(v.hundar[1].x - 2, v.hundar[1].z + 35)).toBeLessThan(1);
  // Echo står kvar och väntar.
  expect(v.hundar[0].z).toBeCloseTo(b3.b.z, 0);
});

test('ett bo släpper bara in den lilla: är vännen därinne landar den storas bubbla utanför, och hamnar den ändå inne hämtas den ut', async () => {
  for (const bana of KAPITEL) for (const hal of bon(bana)) {
    const { skapa, vidSkal } = spelare(bana), skal = bana.skalar.reduce((b, s, n) => (s.z > hal.z ? n : b), 0), har = { bana: bana.id, hal: [hal.x, hal.z] };
    const v = await skapa(vidSkal(skal, lostaFore(bana, skal))), kvar = (sek: number, hamtas = false) => { for (let t = 0; t < sek; t += INST.steg) v.steg([STILLA, { ...STILLA, hamtas: hamtas && t < 0.5 }]); };
    const ute = () => ({ ...har, inne: iBoet(v.hundar[1], hal), bubbla: v.hundar[1].bubbla, paMarken: v.hundar[1].paMarken, nara: Math.hypot(v.hundar[1].x - hal.x, v.hundar[1].z - hal.z) < 2.2 }), ska = { ...har, inne: false, bubbla: 0, paMarken: true, nara: true };
    // Den lilla letar godis därinne, och den stora blir hämtad.
    stall(v, 0, hal.x, hal.z - BO.r - 0.4);
    stall(v, 1, hal.x + (hal.x > 0 ? -5 : 5), hal.z + 3);
    kvar(6, true);
    expect({ ...ute(), liten: iBoet(v.hundar[0], hal) }).toEqual({ ...ska, liten: true });
    // Den stora har på något vis hamnat inne, med vännen intill eller ute på banan.
    for (const x of [hal.x + 0.7, 0]) {
      stall(v, 0, x, x ? hal.z - BO.r - 0.5 : hal.z + 6);
      stall(v, 1, hal.x - (x ? 0.7 : 0), hal.z - BO.r);
      kvar(INST.bubbla.hamtar + 6);
      expect({ ...ute(), vannen: x }).toEqual({ ...ska, vannen: x });
    }
  }
});

test('den stora hämtas aldrig dit där bara den lilla kommer därifrån', async () => {
  // Den höga stjärnan på Norrskensfjället.
  for (const [id, x, y, z, skal] of [['norrskensfjallet', -8.5, 19.8, -266.9, 2]] as const) {
    const bana = kapitel(id)!, { skapa, vidSkal } = spelare(bana), v = await skapa(vidSkal(skal, lostaFore(bana, skal)));
    stall(v, 0, x, z, y);
    for (let t = 0; t < 7; t += INST.steg) v.steg([STILLA, { ...STILLA, hamtas: t < 0.5 }]);
    const [a, b] = v.hundar;
    expect({ id, kvar: Math.hypot(a.x - x, a.z - z) < 1, inne: Math.hypot(b.x - x, b.z - z) < 4.4 && b.y > y - 1, framme: b.z < bana.skalar[skal].z - 12, bubbla: b.bubbla, paMarken: b.paMarken })
      .toEqual({ id, kvar: true, inne: false, framme: true, bubbla: 0, paMarken: true });
  }
});

test('den som kilar fast i luften mellan en rund klippa och världens kant bärs tillbaka', async () => {
  // Toppen av Norrskensfjället: Kåda springer ut över den runda kanten, vänder sent och försöker hoppa tillbaka.
  const bana = kapitel('norrskensfjallet')!, skal = bana.skalar.length - 1, { skapa, vidSkal } = spelare(bana), sparat = vidSkal(skal, lostaFore(bana, skal));
  for (const sent of [1, 3, 6]) {
    const v = await skapa(sparat), h = v.hundar[1];
    v.ensam = 1;
    v.auto[1] = false;
    stall(v, 0, -4, -1128.4, 24.05);
    stall(v, 1, -8, -1129.2, 24.05);
    let ute = 0, n = 0, langst = 0, still = 0, fore = [h.x, h.y, h.z];
    for (; n < 600; n++) {
      if (!ute && h.x < -13) ute = n;
      v.steg([STILLA, ute && n > ute + sent ? { ...STILLA, x: 0.77, z: -0.64, hopp: (n - ute) % 30 === 29 ? 1 : 0 } : { ...STILLA, x: -1 }]);
      still = !h.paMarken && !h.bubbla && Math.hypot(h.x - fore[0], h.y - fore[1], h.z - fore[2]) < 0.002 ? still + INST.steg : 0;
      langst = Math.max(langst, still);
      fore = [h.x, h.y, h.z];
    }
    expect({ sent, ute: ute > 0, iLuften: langst < 2, loss: h.x > -10 }).toEqual({ sent, ute: true, iLuften: true, loss: true });
  }
});
