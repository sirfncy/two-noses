import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import type { Rymling } from '../src/regler/snackorna';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { korallrevet as b, PLATS } from '../src/varldar/korallrevet';
import { spelare, stall } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;

const { skapa, vidSkal } = spelare(b), L = INST.hav.portljus, K = INST.hav.pussel.knip;
const typer = (v: Varld) => v.handelser.map((h) => h.typ as string), ljuset = (v: Varld) => havet(v)!.revet.portljus!, rymling = (v: Varld) => havet(v)!.revet.snackor[2] as Rymling;
type Tryck = Partial<Styrning>;
/** Den stora och den lilla gör var sitt, tills något har hänt. Svaret är sekunderna. */
const gor = (v: Varld, stor: () => Tryck, liten: () => Tryck, sek: number, till: () => boolean = () => false) => {
  const s = v.med('klibb');
  let n = 0;
  for (; n < sek * 60 && !till(); n++) { const a = { ...STILLA, ...stor() }, c = { ...STILLA, ...liten() }; v.steg(s ? [c, a] : [a, c]); }
  return n / 60;
};
const HALL = () => ({ hallerFormaga: true }), STILL = () => ({});
/** Framför porten med alla tre pärlorna, och alla ögonen är vakna. */
async function vidPorten() {
  const v = await skapa(vidSkal(1, [...lostaFore(b, 1), 'baten', 'snacka0', 'snacka1', 'snacka2']));
  stall(v, v.med('klibb') as H2, 1, PLATS.port + 5), stall(v, v.med('skall') as H2, -1.2, PLATS.port + 5);
  gor(v, STILL, STILL, 4, () => ljuset(v).redo);
  return v;
}
/** Rymlingen är instängd och har knipit ihop. */
async function kniper() {
  const v = await skapa(vidSkal(1, [...lostaFore(b, 1), 'baten', 'snacka0', 'snacka1'])), s = rymling(v);
  for (let n = 0; n < 30 * 60 && s.kniper < 0; n++) for (const i of [0, 1] as H2[]) { const x = s.x + (i ? 1.8 : -1.8); stall(v, i, x, s.z, s.p.y); if (i) v.steg([STILLA, STILLA]); }
  return v;
}
/** Ett skall, ett visst antal sekunder efter att det har börjat. */
const skaller = (nu: () => boolean, efter: number) => { let t = -1; return () => { t = !nu() ? -1 : t < 0 ? 0 : t + 1 / 60; return { formaga: t >= efter - 1e-6 && t < efter + 1 / 60 - 1e-6 ? 1 : 0 }; }; };

test('ljuset klättrar uppför pärlorna medan den stora håller, och ett skall när den översta flammar skickar in den i porten', async () => {
  const v = await vidPorten(), q = ljuset(v);
  expect([q.redo, q.kvar, havet(v)!.revet.oppen]).toEqual([true, 3, 0]);
  for (const kvar of [3, 2, 1]) {
    expect(gor(v, HALL, STILL, 5, () => q.flammar)).toBeLessThan(3);
    expect(q.kvar).toBe(kvar);
    gor(v, HALL, skaller(() => true, 0.1), 0.3);
    expect(q.kvar).toBe(kvar - 1);
  }
  // Först när den sista har landat går den upp.
  expect(havet(v)!.revet.oppen).toBe(0);
  gor(v, STILL, STILL, L.flyger + INST.hav.pussel.portTid + 0.3);
  expect([havet(v)!.revet.oppen, q.missar, typer(v).filter((t) => t === 'hav:port').length]).toEqual([1, 0, 1]);
  expect(havet(v)!.losta()).toContain('porten');
});

test('för tidigt och för sent slocknar ljuset, och för varje miss flammar den översta pärlan längre', async () => {
  const v = await vidPorten(), q = ljuset(v);
  gor(v, HALL, STILL, 3, () => q.ljus > 1);
  gor(v, HALL, skaller(() => true, 0), 0.1);
  expect([q.kvar, q.missar, q.ljus < 1]).toEqual([3, 1, true]);
  gor(v, HALL, STILL, 5, () => q.flammar);
  const lange = gor(v, HALL, STILL, 5, () => !q.flammar);
  expect(lange).toBeCloseTo(L.fonster + L.mer, 1);
  expect([q.kvar, q.missar]).toEqual([3, 2]);
  expect(typer(v).filter((t) => t === 'hav:parlslocknar').length).toBe(2);
  // Släpper den stora mitt i är det ingen miss.
  gor(v, HALL, STILL, 3, () => q.ljus > 0.8);
  gor(v, STILL, STILL, 1);
  expect([q.ljus, q.missar]).toEqual([0, 2]);
});

test('ingen väcker porten ensam', async () => {
  for (const vem of ['stor', 'liten']) {
    const v = await vidPorten(), q = ljuset(v);
    let n = 0;
    gor(v, vem === 'stor' ? HALL : STILL, vem === 'liten' ? () => ({ formaga: ++n % 40 ? 0 : 1 }) : STILL, 12);
    expect({ vem, kvar: q.kvar, oppen: havet(v)!.revet.oppen }).toEqual({ vem, kvar: 3, oppen: 0 });
  }
});

test('den som svarar sent och den som skäller hela tiden får också upp porten', async () => {
  for (const sent of [0.25, 0.6, 1.1]) {
    const v = await vidPorten(), q = ljuset(v), tid = gor(v, HALL, skaller(() => q.flammar, sent), 60, () => havet(v)!.revet.oppen >= 1);
    expect({ sent, klart: tid < 45, tid: tid < 60 }).toEqual({ sent, klart: true, tid: true });
  }
  const v = await vidPorten();
  let n = 0;
  expect(gor(v, HALL, () => ({ formaga: ++n % 25 ? 0 : 1 }), 90, () => havet(v)!.revet.oppen >= 1)).toBeLessThan(60);
});

test('datorns hund håller i kulan eller skäller i rätt ögonblick, med en spelare som är sen', async () => {
  for (const dator of ['klibb', 'skall'] as const) {
    const v = await vidPorten(), q = ljuset(v), i = v.med(dator) as H2, k = new Kompis(), jag = skaller(() => q.flammar, 0.3);
    let n = 0;
    for (; n < 60 * 60 && havet(v)!.revet.oppen < 1; n++) { const den = k.las(v, i), min = { ...STILLA, ...(dator === 'klibb' ? jag() : { hallerFormaga: true }) }; v.steg(i ? [min, den] : [den, min]); }
    expect({ dator, klart: n / 60 < 30 }).toEqual({ dator, klart: true });
  }
});

test('rymlingen kniper ihop, står på glänt när den stora bänder och ger upp när den lilla skäller i glipan', async () => {
  const v = await kniper(), s = rymling(v);
  expect([s.kniper >= 0, s.gerUpp, s.tagen]).toEqual([true, -1, false]);
  // Ett skall mot det stängda skalet gör ingenting.
  gor(v, STILL, skaller(() => true, 0.1), 1);
  expect(s.gerUpp).toBe(-1);
  gor(v, HALL, STILL, 3, () => s.glant >= 0);
  expect(s.glant).toBeGreaterThanOrEqual(0);
  const lange = gor(v, HALL, STILL, 3, () => s.glant < 0);
  expect(lange).toBeCloseTo(K.glant, 1);
  // Den som håller kvar knappen tar tag igen av sig själv, och nästa gång orkar den hålla emot lite kortare.
  expect(gor(v, HALL, STILL, 3, () => s.glant >= 0)).toBeLessThan(1.5);
  expect(s.glantTid).toBeCloseTo(K.glant + K.mer);
  gor(v, HALL, skaller(() => true, 0.1), 2, () => s.tagen);
  expect(s.tagen).toBe(true);
});

test('ingen öppnar rymlingen ensam, men den som är sen klarar den', async () => {
  for (const vem of ['stor', 'liten']) {
    const v = await kniper(), s = rymling(v);
    let n = 0;
    gor(v, vem === 'stor' ? HALL : STILL, vem === 'liten' ? () => ({ formaga: ++n % 40 ? 0 : 1 }) : STILL, 12);
    expect({ vem, tagen: s.tagen }).toEqual({ vem, tagen: false });
  }
  for (const sent of [0.25, 0.6, 1]) {
    const v = await kniper(), s = rymling(v);
    expect({ sent, klart: gor(v, HALL, skaller(() => s.glant >= 0, sent), 30, () => s.tagen) < 15 }).toEqual({ sent, klart: true });
  }
});
