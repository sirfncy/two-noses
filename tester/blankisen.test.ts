import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { type Blankis, bradan, FORE, FRAMME, type Paisen } from '../src/regler/blankisen';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BLANKA, HOJD, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), isen = (v: Varld): Blankis => (v.egna as Fjallet).blank, DT = INST.steg, FORRUT = ['proppen', 'stoppet', 'kroken'];
type Lage = [liten: number, stor: number, tappar: number];
type Spel = (v: Varld, i: 0 | 1) => Styrning;

/** Alla lägen som går att hamna i, från början av rummet. `bara` är den enda hund som rör sig. */
function alla(d: (typeof BLANKA)[number], bara?: 0 | 1) {
  const b = bradan(d), sedda = new Map<string, Lage>(), ko: Lage[] = [[FORE, FORE, 0]];
  while (ko.length) {
    const l = ko.pop()!;
    if (sedda.has(l.join())) continue;
    sedda.set(l.join(), l);
    for (const [drag, ...till] of b.dragen(...l)) if (bara === undefined || drag.hund === bara) ko.push(till);
  }
  return [...sedda.values()];
}

test('ur varje läge på isen finns det en väg fram för båda, och rummen blir svårare', () => {
  const langd = BLANKA.map((d) => {
    const b = bradan(d);
    for (const l of alla(d)) expect({ rum: d.id, l, kvar: Number.isFinite(b.kvar(...l)) }).toEqual({ rum: d.id, l, kvar: true });
    return b.kvar(FORE, FORE, 0);
  });
  expect(langd[0]).toBeGreaterThanOrEqual(6);
  expect(langd[1]).toBeGreaterThan(langd[0]);
});
test('den stora kommer aldrig över utan den lilla, och aldrig båda utan varandra', () => {
  for (const d of BLANKA) {
    expect({ rum: d.id, over: alla(d, 1).some(([, k]) => k === FRAMME) }).toEqual({ rum: d.id, over: false });
    expect({ rum: d.id, over: alla(d, 0).some(([e, k]) => e === FRAMME && k === FRAMME) }).toEqual({ rum: d.id, over: false });
  }
});

const dator = (ledare = true): Spel => { const k = new Kompis(ledare); return (v, i) => k.las(v, i); };
/** Kan vägen men kommer igång sent efter varje stopp, och trycker sent. */
function langsam(sek: number): Spel {
  const k = new Kompis(true), sen = Math.round(sek / DT), ko: Styrning[] = [];
  let still = 0, vaknar = 0;
  return (v, i) => {
    const s = k.las(v, i), gar = Math.hypot(s.x, s.z) > 0.1;
    if (!gar) (still++, (vaknar = 0));
    else if (still) ++vaknar > sen && (still = vaknar = 0);
    ko.push(s);
    const forr = ko.length > sen ? ko.shift()! : STILLA;
    return { ...(gar && still ? STILLA : s), hopp: forr.hopp, formaga: forr.formaga, hallerFormaga: forr.hallerFormaga };
  };
}
async function borja(ensam?: 0 | 1) {
  const v = await skapa(vidSkal(1, FORRUT));
  if (ensam !== undefined) v.ensam = ensam;
  stall(v, 0, -2, BLANKA[0].z + 1.4, HOJD.R2), stall(v, 1, 2, BLANKA[0].z + 1.4, HOJD.R2);
  return v;
}
test.each<[string, Spel, Spel, number, (0 | 1)?]>([
  ['två som kan vägen', dator(), dator(), 30],
  ['två långsamma', langsam(0.4), langsam(0.4), 40],
  ['en långsam Echo med datorn', langsam(0.45), dator(false), 45, 0],
  ['en långsam Kåda med datorn', dator(false), langsam(0.45), 45, 1],
])('%s kommer över den blanka isen', async (_, a, b, langst, ensam) => {
  const v = await borja(ensam);
  let t = 0;
  for (; t < langst && isen(v).nasta() >= 0; t += DT) v.steg([a(v, 0), b(v, 1)]);
  expect({ klara: isen(v).losta(), missar: isen(v).rum.every((q) => q.missar <= 1) }).toEqual({ klara: BLANKA.map((d) => d.id), missar: true });
  // Sedan går de på den som vanligt mark, och ingen är kvar på isen.
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar.map((h) => h.ombord)).toEqual(['', '']);
});

test('den som bara provar sig fram får se pilen, och gör den som pilen säger kommer de över', async () => {
  const v = await borja(), q = isen(v);
  // Den ena står en bit bort så att de inte är i vägen för varandra. Ingen gör något på en stund, och sedan följer de bara pilen, ett drag i taget.
  stall(v, 1, 9.5, BLANKA[0].z + 1.4, HOJD.R2);
  let forst = 0, t = 0;
  for (; t < 170 && q.nasta() >= 0; t += DT) {
    const led = q.ledtrad(), s: [Styrning, Styrning] = [STILLA, STILLA];
    if (led && !forst) forst = t;
    if (led && led.styrka > 0.9) {
      const { hund, typ, kol, hall } = led.drag, h = v.hundar[hund], { b, d } = q.rum[led.rum];
      const mal = typ === 'in' ? b.x(kol) : typ === 'ater' ? b.x(d.ut) : 0;
      s[hund] = typ === 'skall' ? { ...STILLA, formaga: Math.floor(t / DT) % 40 ? 0 : 1 } : typ === 'glid' ? { ...STILLA, x: [0, 0, 1, -1][hall], z: [-1, 1, 0, 0][hall] }
        : Math.abs(h.x - mal) > 0.25 ? { ...STILLA, x: Math.max(-1, Math.min(1, (mal - h.x) * 1.5)) } : { ...STILLA, z: hall ? 1 : -1 };
    }
    v.steg(s);
  }
  expect(forst).toBeGreaterThan(8);
  expect(q.losta()).toEqual(BLANKA.map((d) => d.id));
});

test('curlingstenen knuffar tillbaka den som är i vägen, och för varje gång går den långsammare', async () => {
  const v = await skapa(vidSkal(1, [...FORRUT, BLANKA[0].id])), q = isen(v), rum = q.rum[1], c = rum.curling!, kol = 4, farter: number[] = [];
  stall(v, 1, 9, BLANKA[1].z + 2, HOJD.R2);
  for (let k = 0; k < 4; k++) {
    stall(v, 0, rum.b.x(kol), BLANKA[1].z + 1, HOJD.R2);
    const missar = rum.missar;
    // Den ger sig ut precis när stenen är på väg in i raden.
    for (let n = 0; n < 40 / DT && rum.missar === missar; n++) {
      const ute = !!q.pa[0], snart = Math.abs(c.x + c.mot * 2.2 - rum.b.x(kol)) < 0.3;
      v.steg([!ute && (snart || v.hundar[0].z < BLANKA[1].z + 0.8) ? { ...STILLA, z: -1 } : STILLA, STILLA]);
      if (!q.pa[0] && v.hundar[0].z < BLANKA[1].z - 0.2 && !rum.klar) break;
      if (q.pa[0] && q.pa[0].hall < 0) (q.pa[0] = null), stall(v, 0, rum.b.x(kol), BLANKA[1].z + 1, HOJD.R2), (v.hundar[0].ombord = '');
    }
    if (rum.missar === missar) break;
    const x = c.x;
    v.steg([STILLA, STILLA]);
    farter.push(Math.abs(c.x - x) / DT);
    for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
    // Den hamnar där den började, på snön eller i sin gamla ruta, aldrig i stenen.
    expect(Math.abs(v.hundar[0].z - c.z)).toBeGreaterThan(1);
  }
  expect(farter.length).toBeGreaterThan(2);
  farter.slice(1).forEach((f, k) => expect(f).toBeLessThan(farter[k]));
});

test('den som står i curlingstenens spår skuttar över den, och kommer alltid därifrån åt båda håll', async () => {
  for (const hund of [0, 1] as const) for (const hall of [-1, 1]) {
    const v = await skapa(vidSkal(1, [...FORRUT, BLANKA[0].id])), q = isen(v), rum = q.rum[1], c = rum.curling!, r = BLANKA[1].curling!, kol = 3;
    stall(v, hund ? 0 : 1, 9, BLANKA[1].z + 2, HOJD.R2);
    // Efter många missar är stenen som långsammast.
    rum.missar = 40;
    (c.x = rum.b.x(kol) + hall * 3), (c.mot = -hall as 1 | -1);
    stall(v, hund, rum.b.x(kol), rum.b.z(r), HOJD.R2);
    q.pa[hund] = { rum: 1, r, c: kol, hall: -1, s: 0, fart: 0, vila: 0, fran: null, hem: false, ox: 0, oz: 0, fri: 0, lyft: 0 };
    let hogst = 0, over = false, inne = 9, ryck = 0, y = v.hundar[hund].y;
    const steg = (x: number) => {
      const s = { ...STILLA, x };
      v.steg(hund ? [STILLA, s] : [s, STILLA]);
      const h = v.hundar[hund];
      (hogst = Math.max(hogst, h.y - HOJD.R2)), (ryck = Math.max(ryck, Math.abs(h.y - y))), (y = h.y), (over ||= (c.x - h.x) * hall < -2);
      if (Math.abs(c.x - h.x) < 0.9) inne = Math.min(inne, h.y - HOJD.R2);
    };
    for (let n = 0; n < 3 / DT; n++) steg(0);
    expect({ hund, hall, over, skutt: hogst > 1, genom: inne < 0.7, ryck: ryck > 0.25 }).toEqual({ hund, hall, over: true, skutt: true, genom: false, ryck: false });
    // Och längs spåret, rakt mot stenen, glider den ända fram till väggen.
    for (let n = 0; n < 4 / DT; n++) steg(-hall);
    expect(Math.abs(v.hundar[hund].x + hall * rum.b.x(rum.b.w - 1))).toBeLessThan(0.1);
  }
});

test('istappen faller aldrig på en hund, och ett skall från snön bakom når inte fram', async () => {
  const v = await skapa(vidSkal(1, FORRUT)), q = isen(v), { b, tappar } = q.rum[0], n = b.tappar[0], [r, c] = [Math.floor(n / b.w), n % b.w];
  // Den stora står mitt under den, och den lilla i rutan bredvid.
  stall(v, 1, tappar[0].x, tappar[0].z + 0.5, HOJD.R2), stall(v, 0, tappar[0].x - 2.4, tappar[0].z + 0.5, HOJD.R2);
  const star = (kol: number): Paisen => ({ rum: 0, r, c: kol, hall: -1, s: 0, fart: 0, vila: 0, fran: null, hem: false, ox: 0, oz: 0, fri: 0, lyft: 0 });
  (q.pa[1] = star(c)), (q.pa[0] = star(c - 1));
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  for (let k = 0; k < 60; k++) v.steg([STILLA, STILLA]);
  expect([tappar[0].faller, v.handelser.some((h) => h.typ === 'fjall:tappskakar')]).toEqual([false, true]);
  // När den stora har glidit undan kommer den.
  for (let k = 0; k < 120; k++) v.steg([STILLA, k < 3 ? { ...STILLA, z: 1 } : STILLA]);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  for (let k = 0; k < 60; k++) v.steg([STILLA, STILLA]);
  expect(tappar[0].ner).toBe(1);
});
