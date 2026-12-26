import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { HALS, halvvarv, rullar } from '../src/regler/kulan';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, GRANAR, HOJD, LYKTOR, norrskensfjallet as bana, STENAR } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => (v.egna as Fjallet).kulan, D = FJALL.kula, K = INST.fjall.kula, { A } = HOJD, S = INST.steg;
const typer = (v: Varld) => v.handelser.splice(0).map((h) => h.typ).filter((t) => t.startsWith('fjall:')).map((t) => t.slice(6));
/** Rakt fram så länge hunden är före eller på isen, utan att titta. */
const blint = (v: Varld, i: 0 | 1): Styrning => (v.hundar[i].z < D.bort - 0.3 ? STILLA : { ...STILLA, z: -1, x: Math.max(-0.4, Math.min(0.4, (D.spar[i] - v.hundar[i].x) * 0.5)) });

test('huvudet rullar mjukt från den ena snövallen till den andra, och ramlar dit från kroppen', () => {
  let hopp = 0, vrid = 0, mest = 0;
  for (let t = -K.faller, forr = rullar(D, t); t < 4 * halvvarv(D); t += S) {
    const q = rullar(D, t);
    hopp = Math.max(hopp, Math.hypot(q.x - forr.x, q.y - forr.y, q.z - forr.z)), vrid = Math.max(vrid, Math.abs(q.vrid - forr.vrid)), (mest = Math.max(mest, t >= 0 ? Math.abs(q.x) : 0));
    forr = q;
  }
  expect(hopp).toBeLessThan(0.25);
  expect(vrid).toBeLessThan(0.25);
  // Det stannar i vallarna, långt innanför fjällväggen.
  expect(mest + K.r).toBeLessThan(11);
  const [x, y, z] = HALS(D), start = rullar(D, -K.faller);
  expect(Math.hypot(start.x - x, start.y - y, start.z - z)).toBeLessThan(0.01);
});
test('två hundar springer ut tillsammans, och huvudet flyger hem till kroppen', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], hande: string[] = [];
  let n = 0;
  for (; n < 12 / S && !f(v).hemma; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]), hande.push(...typer(v));
  expect(f(v).hemma).toBe(true);
  expect(n * S).toBeLessThan(6);
  expect(hande.filter((t) => ['traff', 'rycks', 'badaover', 'hemma'].includes(t))).toEqual(['badaover', 'hemma']);
  // Sedan är det en vanlig isfläck. Man kan gå tillbaka utan att något händer.
  stall(v, 0, 0, D.z, A);
  for (let i = 0; i < 120; i++) v.steg([STILLA, STILLA]);
  expect(typer(v).filter((t) => t === 'traff' || t === 'rycks')).toEqual([]);
});
test('datorns hund följer med ut, när spelaren än springer', async () => {
  for (const jag of [0, 1] as const) for (const start of [0, 0.5, 1, 1.5, 2, 2.6, 3.2, 4]) {
    const v = await skapa(), ai = new Kompis();
    let n = 0;
    for (; n < 20 / S && !f(v).lost; n++) { const jagg = n * S < start ? STILLA : blint(v, jag); v.steg(jag ? [ai.las(v, 0), jagg] : [jagg, ai.las(v, 1)]); }
    expect(f(v).lost, `spelaren är ${jag} och springer efter ${start} s`).toBe(true);
    expect(n * S - start, `spelaren är ${jag} och springer efter ${start} s`).toBeLessThan(9);
  }
}, 240000);
test('den som springer ut ensam dras tillbaka av repet, hur den än hoppar', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(), hande: string[] = [];
    let langst = 9;
    for (let n = 0; n < 20 / S; n++) { const s = { ...STILLA, z: -1, hopp: n % 37 ? 0 : 1 }; v.steg(i ? [STILLA, s] : [s, STILLA]), (langst = Math.min(langst, v.hundar[i].z)), hande.push(...typer(v)); }
    expect(langst).toBeGreaterThan(D.z + K.traff);
    expect(hande).toContain('rycks');
    expect(hande).not.toContain('traff');
    expect(f(v).lost).toBe(false);
  }
});
test('en träff är en kullerbytta tillbaka i snön, och sedan rullar huvudet långsammare', async () => {
  const v = await skapa(), q = f(v);
  let fart = 9;
  for (let k = 0; k < 6; k++) {
    // Båda på väg ut, med huvudet precis framför dem.
    stall(v, 0, -1.2, D.hit - 1.2, A), stall(v, 1, 2.6, D.hit - 0.4, A);
    q.tid = halvvarv(D) * 2 * 5 + halvvarv(D) / 2 - 0.35;
    typer(v);
    let traff = false;
    for (let n = 0; n < 2 / S; n++) {
      v.steg(v.hundar.map((h) => (traff || h.ombord || h.z > D.hit ? STILLA : { ...STILLA, z: -1 })) as [Styrning, Styrning]);
      if (v.handelser.some((h) => h.typ === 'fjall:traff')) traff = true;
      typer(v);
    }
    expect(traff).toBe(true);
    // De landar mjukt på hitsidan eller på andra sidan, aldrig på isen.
    for (const h of v.hundar) expect(h.ombord === '' && Math.abs(h.y - A) < 0.15 && (h.z > D.hit - 0.1 || h.z < D.bort + 0.6), `z ${h.z.toFixed(1)}`).toBe(true);
    const fore = q.tid;
    v.steg([STILLA, STILLA]);
    const nu = (q.tid - fore) / S;
    expect(nu).toBeLessThan(fart + 1e-9);
    fart = nu;
  }
  expect(fart).toBeCloseTo(1 / K.lugn[1], 3);
});
test('det är aldrig långt till nästa lucka', async () => {
  const v = await skapa(), q = f(v), H = 2 * halvvarv(D);
  let vantan = 0, langst = 0;
  for (let t = 0; t < 2 * H; t += 1 / 20) {
    q.tid = t;
    vantan = D.spar.every((x) => q.fritt(x, D.hit + 1.5)) ? 0 : vantan + 1 / 20;
    langst = Math.max(langst, vantan);
  }
  expect(langst).toBeLessThan(3);
});
test('inget står i huvudets väg, och allt som syns har en kropp', async () => {
  const ute = (x: number, z: number, r: number) => Math.abs(z - D.z) - r > K.r || Math.abs(x) - r > 10.2;
  for (const [x, y, z] of [...LYKTOR, ...GRANAR, ...STENAR]) if (Math.abs(y - A) < 1 && z > -20) expect(ute(x, z, 0.7), `${x}, ${z}`).toBe(true);
  // Kroppen, vallarna och drivan vid klyftan går det inte att springa rakt igenom.
  const v = await skapa(vidSkal(0, ['kulan'])), { kropp: { x, z, r }, driva } = D;
  for (const i of [0, 1] as const) {
    const spring = (x0: number, z0: number, dx: number, dz: number) => { stall(v, i, x0, z0, A), stall(v, i ? 0 : 1, 4, 6, A); for (let n = 0; n < 1.2 / S; n++) { const s = { ...STILLA, x: dx, z: dz }; v.steg(i ? [STILLA, s] : [s, STILLA]); } return v.hundar[i]; };
    const a = spring(x + r + 2.5, z, -1, 0);
    expect(Math.hypot(a.x - x, a.z - z)).toBeGreaterThan(r + 0.2);
    expect(spring(4, driva.z[0] + 2, 0, -1).z).toBeGreaterThan(driva.z[0]);
    expect(Math.abs(spring(5, D.z, 1, 0).x)).toBeLessThan(8);
  }
});
test('en gammal sparning börjar förbi huvudet, och scenen dit slutar där huvudet börjar', async () => {
  for (const skal of [1, 2, 3, 4]) { const v = await skapa(vidSkal(skal)); expect(f(v).hemma).toBe(true); }
  const v = await skapa(vidSkal(0, ['kulan']));
  expect(f(v).hemma).toBe(true);
  expect((v.egna as Fjallet).losta()).toContain('kulan');
  // Hundarna står still ett par sekunder medan skylten syns. Den som springer rakt fram när den är borta möter huvudet mitt på isen.
  const w = await skapa(), q = f(w), pa = 2.3 + (3 - D.z) / 7;
  expect(q.tid).toBe(K.borjar);
  expect(Math.abs(rullar(D, K.borjar + pa).x)).toBeLessThan(4.5);
});
