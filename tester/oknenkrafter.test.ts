import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iOknen } from '../src/regler/oknen';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { oken, OKEN } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

const { skapa } = spelare(oken), o = iOknen, L = 0, S = 1, P = OKEN.saft;
type Par = [Partial<Styrning>, Partial<Styrning>];
/** Kör så många sekunder. Slutar tidigare om `till` blir sant, och säger då hur länge det tog. */
function kor(v: Varld, sekunder: number, gor: (t: number) => Par, till: () => boolean = () => false) {
  for (let n = 0; n < sekunder / INST.steg; n++) {
    if (till()) return n * INST.steg;
    const s = gor(n * INST.steg);
    v.steg([{ ...STILLA, ...s[0] }, { ...STILLA, ...s[1] }]);
  }
  return Infinity;
}

// ---------- Kaktussaften ----------
/** Innanför porten, var och en på sin plats. */
async function vidPorten(kudde = true) {
  const v = await skapa();
  o(v).port.oppen = 9;
  stall(v, L, -4.2, P.par[0].kudde[1]);
  stall(v, S, kudde ? P.par[0].kudde[0] : 0.5, kudde ? P.par[0].kudde[1] : P.port - 1.4);
  return v;
}
test('ingen kan ge sig själv saft, bara vännen', async () => {
  const v = await vidPorten(false), { saft } = o(v);
  kor(v, 1.5, (t) => [{ formaga: +(t === 0) }, {}]);
  expect([saft.kvar[L] > 0, saft.kvar[S] > 0]).toEqual([false, true]);
  stall(v, S, ...P.par[0].kudde);
  kor(v, 1.2, () => [{}, {}]);
  expect(saft.kvar[L]).toBeGreaterThan(1);
  // Vid porten går den inte åt.
  const fore = saft.kvar[L];
  kor(v, 3, () => [{}, {}]);
  expect(saft.kvar[L]).toBeGreaterThanOrEqual(fore);
});
test('utan saft, och med saft men utan vännen, kommer ingen över den heta sanden', async () => {
  for (const i of [L, S] as const) for (const saft of [0, 1]) for (const spar of [-3.6, 0, 3.6]) {
    const v = await vidPorten(), q = o(v).saft;
    stall(v, i, spar, P.borjan + 2.4);
    stall(v, i ? L : S, 0, -47);
    if (saft) q.kvar[i] = q.hel[i] = INST.oken.saft.tid;
    let langst = 0;
    // Den hoppar på slutet också, för att komma så långt det går.
    kor(v, 4, (t) => { const s = { z: -1, formaga: +(Math.round(t * 60) % 50 === 0), hopp: +(t > 2 && Math.round(t * 60) % 30 === 0) }; langst = Math.min(langst, v.hundar[i].z); return i ? [{}, s] : [s, {}]; }, () => !!o(v).skutt.nu[i]);
    expect(langst, `${i} ${saft} ${spar}`).toBeGreaterThan(P.slut + 1.5);
  }
});
test('två datorer ger varandra saft i farten och är över på en gång', async () => {
  const v = await vidPorten(), hande: string[] = [], K = [new Kompis(true), new Kompis(true)];
  stall(v, L, -1, -49), stall(v, S, 1, -49);
  let t = 0;
  for (; t < 25 && !o(v).saft.over; t += INST.steg) { v.steg([K[0].las(v, 0), K[1].las(v, 1)]); hande.push(...v.handelser.splice(0).map((h) => `${h.typ}${h.nr ?? ''}`)); }
  expect(t).toBeLessThan(14);
  expect(hande.filter((h) => /nyser|kudde|tillbaka/.test(h)).slice(-2).sort()).toEqual(['oken:kudde1', 'oken:nyser1']);
  expect(hande).not.toContain('oken:tillbaka');
});
test('den som är över medan vännen är kvar hämtas av en bubbla', async () => {
  const v = await vidPorten();
  stall(v, L, 0, P.slut - 2);
  kor(v, 12, () => [{}, {}], () => v.hundar[L].z > P.borjan && !v.hundar[L].bubbla);
  expect(v.hundar[L].z).toBeGreaterThan(P.borjan);
});
test('efter några missar räcker saften hela vägen', async () => {
  const v = await vidPorten(), q = o(v).saft;
  for (let n = 0; n < 3; n++) q.lugnet.miss();
  kor(v, 2.5, (t) => [{ formaga: +(t === 0) }, {}]);
  stall(v, L, -3.6, P.borjan + 1);
  stall(v, S, 1, P.borjan + 1);
  kor(v, 5, () => [{ z: -1 }, { z: -1 }], () => q.over);
  expect(q.over).toBe(true);
});
