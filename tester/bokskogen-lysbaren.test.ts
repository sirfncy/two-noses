import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { bokskogen as bana, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Lysbäret: den som äter det svävar i långa hopp, och vännen lyser upp svamparna. */
const { skapa, vidSkal } = spelare(bana), SEK = 1 / INST.steg, [f] = bana.frukter!, [A, B] = SKOGEN.stigar.find((q) => q.bar)!.hattar;
const LOSTA = ['lianen', 'stigen', 'stam1', 'stam2'], LITEN = 0, STOR = 1;
async function ny() {
  const v = await skapa(vidSkal(2, LOSTA)), { bar } = iSkogen(v);
  v.auto[0] = v.auto[1] = false;
  return { v, bar };
}
const par = (i: number, jag: Styrning, van: Styrning): [Styrning, Styrning] => (i ? [van, jag] : [jag, van]);

test('båda kan vara den som svävar, och med vännens ljus tar de alla tre benen', async () => {
  for (const ater of [LITEN, STOR] as const) for (const spelar of [null, 0, 1] as const) {
    const { v, bar } = await ny(), k = [new Kompis(spelar === null || spelar === 0), new Kompis(spelar === null || spelar === 1)];
    v.ensam = spelar;
    stall(v, ater, f.x + 1.6, f.z + 0.4), stall(v, (1 - ater) as 0 | 1, f.x + 2.6, f.z + 2);
    let n = 0;
    for (; n < 60 * SEK && !bar.klar; n++) {
      // Den som ska äta springer till bäret så snart det är moget, och resten gör datorns hund själv.
      const s = k.map((_, i) => (i === ater && !bar.latt(ater) ? mot(v, i as 0 | 1, f.x, f.z) : bar.kompis(i as 0 | 1, STILLA) ?? (() => { const m = bar.mal(i as 0 | 1); if (!m) return STILLA; const d = Math.hypot(m.x - v.hundar[i].x, m.z - v.hundar[i].z); return d > 0.5 ? mot(v, i as 0 | 1, m.x, m.z) : { ...STILLA, formaga: (m as { gor?: string }).gor && n % 50 === 0 ? 1 : 0 }; })()));
      v.steg([s[0], s[1]] as [Styrning, Styrning]);
    }
    expect({ ater, spelar, klar: bar.klar, fort: n / SEK < 30 }).toEqual({ ater, spelar, klar: true, fort: true });
  }
}, 120000);
test('datorns hund hjälper den som äter, och gör det själv om spelaren bara står kvar', async () => {
  for (const spelar of [LITEN, STOR] as const) for (const ater of [true, false]) {
    const { v, bar } = await ny(), dator = (1 - spelar) as 0 | 1, k = new Kompis();
    v.ensam = spelar;
    v.auto[dator] = true;
    stall(v, spelar, f.x + 1.7, f.z + 0.4), stall(v, dator, f.x + 3, f.z + 2);
    let n = 0;
    for (; n < 90 * SEK && !bar.klar; n++) {
      const jag = ater ? bar.kompis(spelar, STILLA) ?? mot(v, spelar, f.x, f.z) : bar.svavar === dator ? (() => { const t = bar.tur(dator)!, h = v.hundar[spelar]; return Math.hypot(t.h.x + 1.4 - h.x, t.h.z - h.z) > 0.5 ? mot(v, spelar, t.h.x + 1.4, t.h.z) : { ...STILLA, formaga: n % 60 === 0 ? 1 : 0 }; })() : mot(v, spelar, f.x + 2.6, f.z + 0.2);
      v.steg(par(spelar, jag as Styrning, k.las(v, dator)));
    }
    expect({ spelar, ater, klar: bar.klar }).toEqual({ spelar, ater, klar: true });
  }
}, 120000);
test('ensam går det inte, och utan bär når ingen upp', async () => {
  for (const i of [LITEN, STOR] as const) {
    // Med bäret men utan vännens ljus, även om hunden väcker svampen först.
    const { v, bar } = await ny();
    stall(v, i, A.x + 2.6, A.z + 1), stall(v, (1 - i) as 0 | 1, 10, -180);
    for (let n = 0; n < 40; n++) v.steg(par(i, { ...STILLA, formaga: n === 5 ? 1 : 0 }, STILLA));
    for (let n = 0; n < 60 && !bar.latt(i); n++) v.steg(par(i, mot(v, i, f.x, f.z), STILLA));
    expect(bar.latt(i)).toBeGreaterThan(5);
    for (let n = 0; n < 12 * SEK; n++) v.steg(par(i, { ...mot(v, i, A.x, A.z), hopp: v.hundar[i].paMarken && n % 40 === 0 ? 1 : 0, formaga: n % 60 === 30 ? 1 : 0 }, STILLA));
    expect(v.hundar[i].y).toBeLessThan(1.8);
    // Utan bär, med svampen vaken.
    const w = await ny();
    stall(w.v, i, A.x + 2, A.z + 1), stall(w.v, (1 - i) as 0 | 1, A.x + 1.4, A.z - 1.6);
    let topp = 0;
    for (let n = 0; n < 8 * SEK; n++) w.v.steg(par(i, mot(w.v, i, A.x, A.z, true), { ...STILLA, formaga: n % 60 === 0 ? 1 : 0 })), (topp = Math.max(topp, w.v.hundar[i].paMarken ? w.v.hundar[i].y : 0));
    expect(topp).toBeLessThan(1.8);
  }
}, 60000);
test('den som är lätt singlar ner som ett frö och kan inte flyga över porten', async () => {
  for (const i of [LITEN, STOR] as const) {
    const { v, bar } = await ny();
    stall(v, i, 0, -199.5), stall(v, (1 - i) as 0 | 1, 1.5, -197);
    v.steg([STILLA, STILLA]);
    v.frukt.har[i] = { sort: 'lysbar', kvar: 7 };
    let topp = 0, fort = 0;
    for (let n = 0; n < 6 * SEK; n++) v.steg(par(i, { ...STILLA, z: -1, hopp: n % 20 === 5 ? 1 : 0 }, STILLA)), (topp = Math.max(topp, v.hundar[i].y)), (fort = Math.min(fort, v.hundar[i].vy));
    expect(topp).toBeGreaterThan(2.55);
    expect(topp).toBeLessThan(4.2);
    expect(fort).toBeGreaterThan(-2.4);
    expect(v.hundar[i].z).toBeGreaterThan(-206);
    for (let n = 0; n < 3 * SEK; n++) v.steg([STILLA, STILLA]);
    expect([bar.svavar, v.hundar[i].paMarken, bar.missar]).toEqual([null, true, 1]);
  }
});
test('efter två missar räcker bäret längre och svamparna är vakna längre', async () => {
  const { v, bar } = await ny();
  bar.missar = 2;
  stall(v, STOR, f.x + 1.5, f.z), stall(v, LITEN, B.x + 1.6, B.z);
  for (let n = 0; n < 60 && !bar.latt(STOR); n++) v.steg([STILLA, mot(v, STOR, f.x, f.z)]);
  v.steg([STILLA, STILLA]);
  expect(bar.latt(STOR)).toBeGreaterThan(INST.frukt.tid + 3);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  v.steg([STILLA, STILLA]);
  expect(bar.hattar[1].kvar).toBeGreaterThan(INST.skog.lysbar.vaken + 3);
});
