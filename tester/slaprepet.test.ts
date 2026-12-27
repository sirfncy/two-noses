import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { halvvarv, rullar } from '../src/regler/kulan';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, D = FJALL.kula, P = FJALL.slap, K = INST.fjall.kula, R = INST.fjall.slap, { A } = HOJD, S = INST.steg;
const typer = (v: Varld) => v.handelser.splice(0).map((h) => h.typ).filter((t) => t.startsWith('fjall:')).map((t) => t.slice(6));
const mot = (v: Varld, i: 0 | 1, x: number, z: number): Styrning => { const h = v.hundar[i], dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz); return l < 0.25 ? STILLA : { ...STILLA, x: dx / l, z: dz / l }; };
const steg = (v: Varld, sek: number, vem: (i: 0 | 1) => Styrning) => { const hande: string[] = []; for (let n = 0; n < sek / S; n++) v.steg([vem(0), vem(1)]), hande.push(...typer(v)); return hande; };
const langden = (v: Varld) => { const { x, z } = f(v).slap; return x.reduce((q, _, k) => q + (k ? Math.hypot(x[k] - x[k - 1], z[k] - z[k - 1]) : 0), 0); };
/** Vid början, eller med repet i munnen på andra sidan isen. */
const over = async () => { const v = await skapa(vidSkal(0, ['kulan'])); stall(v, 0, D.spar[0] * 1.3, D.bort - 0.4, A), stall(v, 1, D.spar[1] * 1.3, D.bort - 0.8, A), steg(v, 0.2, () => STILLA); return v; };

test('repet är lika långt hela tiden och går aldrig genom något eller ut över kanten', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], q = f(v).slap;
  let langst = 0, ryck = 0, forr = q.x.map((x, n) => [x, q.z[n]]);
  for (let n = 0; n < 12 / S && !q.klart; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    langst = Math.max(langst, langden(v));
    q.x.forEach((x, j) => {
      if (n > 90) ryck = Math.max(ryck, Math.hypot(x - forr[j][0], q.z[j] - forr[j][1]));
      if (j && j < q.x.length - 1) { expect(x > P.kant.x + 0.05 && q.z[j] < P.kant.z - 0.05, `punkt ${j} i ${x.toFixed(2)}, ${q.z[j].toFixed(2)}`).toBe(false); for (const [a, b, r] of P.runt) expect(Math.hypot(x - a, q.z[j] - b)).toBeGreaterThan(r - 0.06); }
    });
    forr = q.x.map((x, j) => [x, q.z[j]]);
  }
  expect(q.klart).toBe(true);
  expect(langst).toBeLessThan(R.langd * 1.1);
  // Inget i repet hoppar, det släpar.
  expect(ryck).toBeLessThan(0.45);
});
test('hinner hundarna förbi men inte repet, fastnar båda', async () => {
  // Hundarna är över mittlinjen, och repet släpar kvar där huvudet kommer.
  let fast = 0, H = halvvarv(D), forbi = 0;
  for (let t = 0; t < H; t += H / 24) {
    const v = await skapa(), q = f(v);
    stall(v, 0, D.spar[0], D.hit + 1.5, A), stall(v, 1, D.spar[1], D.hit + 1.5, A);
    steg(v, 0.5, () => STILLA);
    q.kulan.tid = 4 * H + t;
    for (let n = 0; n < 3 / S && !q.kulan.lost && !q.kulan.fast; n++) v.steg([0, 1].map((i) => mot(v, i as 0 | 1, D.spar[i], D.bort - 1)) as [Styrning, Styrning]);
    if (q.kulan.fast) { const l = rullar(D, q.kulan.tid); fast++; if (v.hundar.every((h) => Math.hypot(h.x - l.x, h.z - l.z) > K.traff)) forbi++; }
  }
  expect(fast).toBeGreaterThan(8);
  expect(fast).toBeLessThan(18);
  expect(forbi).toBeGreaterThan(0);
});
test('repet håller ihop dem: ingen kommer längre bort än det räcker', async () => {
  const v = await over();
  expect(f(v).slap.ande).toEqual(['mun', 'mun']);
  steg(v, 3, (i) => ({ ...STILLA, x: i ? 1 : -1 }));
  expect(f(v).slap.spann).toBeLessThan(R.langd + 0.6);
  expect(f(v).slap.ande).toEqual(['mun', 'mun']);
});
test('linan är för kort: först när båda har fäst sin ände går det att svinga', async () => {
  for (const forst of [0, 1] as const) {
    const v = await over(), q = f(v), n = 1 - forst as 0 | 1, till = [P.krok, P.stolpe];
    expect(q.grepp().some((g) => g.id === 'rep1')).toBe(false);
    const ett = steg(v, 4, (i) => (i === forst ? mot(v, i, till[i][0] - 0.5, till[i][2] + 0.8) : mot(v, i, -4.5, -17.4)));
    expect(q.slap.ande[forst]).toBe('framme');
    expect(ett).not.toContain('repetklart');
    expect(q.grepp().some((g) => g.id === 'rep1')).toBe(false);
    const tva = steg(v, 4, (i) => (i === n ? mot(v, i, till[i][0] - 0.5, till[i][2] + 0.8) : STILLA));
    expect(tva).toContain('repetklart');
    expect(q.grepp().some((g) => g.id === 'rep1')).toBe(true);
    expect(q.losta()).toContain('repet');
  }
});
test('den som ramlar ner eller hämtas av en bubbla tappar sin ände, och den går att ta igen', async () => {
  for (const i of [0, 1] as const) {
    const v = await over(), q = f(v).slap;
    steg(v, 1.2, (k) => mot(v, k, -4 - k, -18));
    stall(v, i, 1, -21, HOJD.A - 3.5);
    steg(v, 0.3, () => STILLA);
    expect(q.ande[i]).toBe('snon');
    const [x, z] = q.plats[i];
    // Den ligger uppe på marken, där hunden stod.
    expect(x > P.kant.x && z < P.kant.z).toBe(false);
    stall(v, i, x + 2.4 * (x < -6 ? 1 : -1), z, A);
    expect(steg(v, 1.5, (k) => (k === i ? mot(v, k, x, z) : STILLA))).toContain('tarrepet');
    expect(q.ande[i]).toBe('mun');
  }
});
test('en ände som tappas på drivan eller vid kanten ligger alltid så att man når den', async () => {
  for (const i of [0, 1] as const) for (const [x, y, z] of [[0.4, A + 0.6, -16.6], [4, A + 0.6, -16.6], [-2.3, A, -18], [-2.5, A, -24]] as const) {
    const v = await over(), q = f(v).slap, k = [new Kompis(true), new Kompis(true)];
    stall(v, i, x, z, y);
    steg(v, 0.1, () => STILLA);
    // Sedan ramlar hunden ner i klyftan, tar sig upp och ska hitta änden igen.
    stall(v, i, 1, -30, A - 3.5);
    let n = 0;
    for (; n < 40 / S && !q.klart; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(q.klart, `hund ${i} från ${x}, ${z}`).toBe(true);
  }
}, 240000);
test('datorns hund gör sin del, vem man än spelar och hur sen man än är', async () => {
  for (const jag of [0, 1] as const) for (const sen of [0.2, 0.5, 0.8]) {
    const v = await over(), q = f(v), ai = new Kompis(), jagg = new Kompis(true), ko: Styrning[] = [];
    let n = 0;
    for (; n < 25 / S && !q.slap.klart; n++) {
      ko.push(jagg.las(v, jag));
      const s = ko.length > sen / S ? ko.shift()! : STILLA, a = ai.las(v, (1 - jag) as 0 | 1);
      v.steg(jag ? [a, s] : [s, a]);
    }
    expect(q.slap.klart, `spelaren är ${jag} och ${sen} s sen`).toBe(true);
    expect(n * S, `spelaren är ${jag} och ${sen} s sen`).toBeLessThan(15);
  }
}, 240000);
test('gamla sparningar: den som är förbi klyftan behöver inte repet, och den som just har klarat isen hittar det i snön', async () => {
  for (const skal of [1, 2, 3]) expect(f(await skapa(vidSkal(skal))).slap.klart).toBe(true);
  expect(f(await skapa(vidSkal(0, ['kulan', 'snobron']))).slap.klart).toBe(true);
  const v = await skapa(vidSkal(0, ['kulan']));
  expect(f(v).slap.ande).toEqual(['snon', 'snon']);
  expect(f(v).slap.plats.every(([, z]) => z < D.bort)).toBe(true);
});
