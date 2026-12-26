import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KLIPPAN, manen, RAVINEN } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Krafterna på månen: tyngdstenen, stjärnstoftet och fyren som kräver båda på en gång. */
const { skapa, vidSkal } = spelare(manen), K = INST.rymd.kraft, P = KLIPPAN.topp;
const X = (v: Varld) => (v.egna as Rymd).krafter, vaken = (v: Varld, id: string) => (v.egna as Rymd).vakna.has(id);
const alla = lostaFore(manen, manen.skalar.length - 1);
const borja = async (id: string, skal: number, utan = true) => {
  const v = await skapa(vidSkal(skal, alla.slice(0, alla.indexOf(id) < 0 ? undefined : alla.indexOf(id))));
  if (utan) v.auto[0] = v.auto[1] = false;
  if (id === 'lyktan') stall(v, 0, -2, 3, P), stall(v, 1, 2, 3, P);
  if (id === 'lyktan2') stall(v, 0, 1.2, RAVINEN.bak - 32), stall(v, 1, -1.2, RAVINEN.bak - 32);
  return v;
};
const kor = (v: Varld, sek: number, a: (v: Varld) => Styrning = () => STILLA, b: (v: Varld) => Styrning = () => STILLA, varje?: (v: Varld) => boolean | void) => {
  for (let n = 0; n < sek / INST.steg; n++) { v.steg([a(v), b(v)]); if (varje?.(v)) return n * INST.steg; }
  return sek;
};
const tryck: Styrning = { ...STILLA, formaga: 1 };
/** Trycker en gång och väntar sedan. */
const en = () => { let n = 0; return () => (n++ ? STILLA : tryck); };
/** Den med numret `dator` är datorns vanliga hund, som följer med en spelare. */
const spela = (v: Varld, klar: (v: Varld) => boolean, sek: number, dator?: number) => {
  const k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
  return kor(v, sek, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), klar);
};
const PAR = [undefined, 0, 1];
/** Kåda tar stenen och stampar, med Echo på den andra änden. */
const stampa = (v: Varld, n: 0 | 1, tung = true) => {
  const { sten: [sx, sz], topp } = X(v).d.vippor[n], [ex, ez] = X(v).echoande(n), [kx, kz] = X(v).sats(n);
  if (tung) stall(v, 1, sx - 1.5, sz, topp), kor(v, 0.2, undefined, en());
  expect(X(v).tung > 0).toBe(tung);
  stall(v, 0, ex, ez, topp);
  stall(v, 1, kx, kz, topp);
  kor(v, 0.5, undefined, en());
};

test('hundarna klarar alla tre krafterna, vem av dem datorn än styr', async () => {
  for (const dator of PAR) {
    const a = await borja('lyktan', 1, false), ta = spela(a, (w) => vaken(w, 'lyktan'), 40, dator);
    const b = await borja('lyktan2', 2, false), tb = spela(b, (w) => vaken(w, 'lyktan2'), 40, dator);
    const c = await borja('fyren', 4, false), tc = spela(c, (w) => X(w).fyrklar, 50, dator);
    expect({ dator, a: ta < 25, b: tb < 25, c: tc < 32 }).toEqual({ dator, a: true, b: true, c: true });
  }
});
test('bara den som är tung får vippan att skicka upp Echo till stjärnbarnet', async () => {
  const v = await borja('lyktan', 1);
  let topp = 0;
  stampa(v, 0, false);
  kor(v, 2, () => tryck, undefined, (w) => void (topp = Math.max(topp, w.hundar[0].y)));
  expect(topp).toBeLessThan(P + 1);
  expect(vaken(v, 'lyktan')).toBe(false);
  // Inte heller från marken eller från ett hopp.
  let n = 0;
  kor(v, 4, () => ({ ...STILLA, hopp: n % 90 === 0 ? 1 : 0, formaga: n++ % 20 === 0 ? 1 : 0 }));
  expect(vaken(v, 'lyktan')).toBe(false);
  stampa(v, 0);
  topp = 0;
  kor(v, 3, (w) => (w.hundar[0].y > P + 5 ? tryck : STILLA), undefined, (w) => void (topp = Math.max(topp, w.hundar[0].y)));
  expect(topp).toBeGreaterThan(P + 5);
  expect(vaken(v, 'lyktan')).toBe(true);
  // Båda är tillbaka på marken, och stenen ligger på sin plats igen.
  kor(v, 2);
  v.hundar.forEach((h) => expect(h.y).toBeCloseTo(P, 0));
  expect(X(v).stenar[0].hem).toBe(1);
});
test('skäller Echo för tidigt hör stjärnbarnet inget, och för varje miss blir det lättare', async () => {
  const v = await borja('lyktan', 1);
  for (const miss of [1, 2]) {
    stampa(v, 0);
    kor(v, 0.12, en());
    kor(v, 9);
    expect(vaken(v, 'lyktan')).toBe(false);
    expect(X(v).miss[0]).toBe(miss);
  }
  expect(X(v).snall(0)).toBeCloseTo(2 / 6);
});
test('tyngden tar slut av sig själv, och stenen flyger hem även om Kåda har gått därifrån', async () => {
  const v = await borja('lyktan', 1);
  const [sx, sz] = X(v).d.vippor[0].sten;
  stall(v, 1, sx - 1.5, sz, P);
  kor(v, 0.2, undefined, en());
  expect(v.typer[1].hopphojd).toBeLessThan(v.typer[0].hopphojd);
  kor(v, K.tung.tid[0] + 1.2);
  expect([X(v).tung, X(v).buren, X(v).stenar[0].hem]).toEqual([0, -1, 1]);
  expect(X(v).kraft(1)).toBeNull();
});
test('skalet av kristall släpper bara in skallet medan det är öppet', async () => {
  const v = await borja('lyktan2', 2);
  stall(v, 1, 0, -154);
  stall(v, 0, 1.4, -156.4);
  let n = 0;
  kor(v, 8, () => ({ ...STILLA, formaga: n++ % 25 === 0 ? 1 : 0 }));
  expect(vaken(v, 'lyktan2')).toBe(false);
  // Kåda rullar sig i stoftet och far ut. Träffar han inte bärs han upp igen.
  const ut = (traffa: boolean) => {
    stall(v, 1, ...X(v).d.stoft[0]);
    kor(v, 1, undefined, en());
    expect(X(v).laddad[1]).toBeGreaterThan(5);
    const x = X(v).skalet(0.8)[0] + (traffa ? 0 : X(v).skalet(0.8)[0] > -2.4 ? -6 : 6);
    stall(v, 1, x, -156);
    kor(v, 1.4, undefined, en());
  };
  ut(false);
  kor(v, 4);
  expect(X(v).oppen).toBeLessThanOrEqual(0);
  expect(v.hundar[1].paMarken && v.hundar[1].z > -158.5).toBe(true);
  ut(true);
  expect(X(v).oppen).toBeGreaterThan(0);
  // Skäller hon inte i tid läker det.
  kor(v, 3);
  expect([X(v).oppen <= 0, vaken(v, 'lyktan2')]).toEqual([true, false]);
  expect(v.hundar[1].paMarken).toBe(true);
  ut(true);
  stall(v, 0, 1.4, -156.4);
  const [x, , z] = X(v).skalet();
  v.hundar[0].vinkel = Math.atan2(x - 1.4, z + 156.4);
  kor(v, 1.2, en());
  expect(vaken(v, 'lyktan2')).toBe(true);
});
test('fyren kräver båda krafterna på en gång, och stjärnorna som lyser fortsätter lysa', async () => {
  const v = await borja('fyren', 4), ljus = (v.egna as Rymd).ljusstenar, stoft = () => { stall(v, 0, ...X(v).d.stoft[1]); kor(v, 1, en()); };
  // Bara tyngden: rakt upp och ner igen.
  stampa(v, 1);
  kor(v, 9);
  expect(X(v).tand).toEqual([false, false, false]);
  // Bara stoftet: ett litet skutt.
  stoft();
  stampa(v, 1, false);
  kor(v, 9);
  expect(X(v).tand).toEqual([false, false, false]);
  expect(ljus.upp.every((u) => u === 0)).toBe(true);
  // Båda, men hon styr bara åt vänster: den första tänds.
  stoft();
  stampa(v, 1);
  kor(v, 6, (w) => ({ ...STILLA, x: w.hundar[0].x > -3.6 ? -1 : 0 }));
  expect(X(v).tand).toEqual([true, false, false]);
  expect(v.hundar[0].paMarken).toBe(true);
  // Hon är tillbaka, och resten tänder hon nästa gång.
  stoft();
  stampa(v, 1);
  kor(v, 6, (w) => { const [x] = X(w).d.fyr.stjarnor.find(([, , z]) => z < w.hundar[0].z)! ?? [0]; return { ...STILLA, x: Math.max(-1, Math.min(1, (x - w.hundar[0].x) * 2)) }; });
  expect(X(v).fyrklar).toBe(true);
  kor(v, 1.5);
  expect(ljus.upp[0]).toBe(1);
  expect((v.egna as Rymd).losta()).toContain('fyren');
});
test('en komet hamnar aldrig utanför banan eller ensam på andra sidan den sista kratern', async () => {
  for (const [x, z, vinkel] of [[0, -427.3, Math.PI], [-11, -423, -Math.PI / 2], [11, -423, Math.PI / 2], [0, -410, 0]] as const) {
    const v = await borja('fyren', 4);
    stall(v, 1, 1.5, -420);
    stall(v, 0, ...X(v).d.stoft[1]);
    kor(v, 1, en());
    stall(v, 0, x, z);
    v.hundar[0].vinkel = vinkel;
    kor(v, 1.6, (() => { const f = en(); return () => ({ ...f(), z: vinkel === Math.PI ? -1 : 0 }); })());
    kor(v, 5);
    const h = v.hundar[0];
    expect({ x, z, mark: h.paMarken, inne: Math.abs(h.x) < 14, hit: h.z > -428.5 }).toEqual({ x, z, mark: true, inne: true, hit: true });
  }
});
