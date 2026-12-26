import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { slangen, SPRIDAREN, spridare } from '../src/regler/spridaren';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { tradgarden } from '../src/varldar/tradgarden';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(tradgarden), SKAL = 4, { z, kran, tass } = SPRIDAREN;
const vid = async (losta: string[] = []) => skapa(vidSkal(SKAL, [...lostaFore(tradgarden, SKAL), ...losta]));
const kor = (v: Varld, sek: number, f: (v: Varld) => [Styrning, Styrning]) => { for (let t = 0; t < sek; t += INST.steg) v.steg(f(v)); };

test('ingen av dem kommer förbi vattnet ensam, varken springande eller hoppande', async () => {
  for (const i of [0, 1] as const) for (const x of [-9, -1.6, 5, 11]) for (const hopp of [false, true]) {
    const v = await vid();
    v.auto[i] = false;
    stall(v, i ? 0 : 1, -6, -140);
    stall(v, i, x, -144);
    kor(v, 5, () => { const s: Styrning = { ...STILLA, z: -1, hopp: hopp && v.hundar[i].paMarken ? 1 : 0 }; return i ? [STILLA, s] : [s, STILLA]; });
    expect(v.hundar[i].z, `hund ${i} vid x ${x}${hopp ? ' med hopp' : ''}`).toBeGreaterThan(z);
  }
});

test('den lilla är för lätt för slangen, men när den stora står där blir det torrt', async () => {
  const v = await vid(), q = spridare(v);
  stall(v, 1, 0, -140);
  stall(v, 0, tass.x, tass.z);
  kor(v, 2, () => [STILLA, STILLA]);
  expect(q.klam).toBeGreaterThan(0.1);
  expect(q.torrt).toBe(false);
  stall(v, 0, -2, -141);
  stall(v, 1, tass.x, tass.z);
  kor(v, 1.2, () => [STILLA, STILLA]);
  expect(q.torrt).toBe(true);
  expect(q.bula).toBeGreaterThan(0.1);
  // Går den av kommer vattnet tillbaka.
  stall(v, 1, 0, -140);
  kor(v, 1.5, () => [STILLA, STILLA]);
  expect(q.torrt).toBe(false);
  expect(q.klar).toBe(false);
});

test('den lilla springer på ratten, och sedan är det torrt för alltid', async () => {
  const v = await vid(), q = spridare(v);
  stall(v, 1, tass.x, tass.z);
  kor(v, 1, () => [STILLA, STILLA]);
  stall(v, 0, kran.x - 1.6, kran.z + 1);
  expect(v.handling(0)).toMatchObject({ typ: 'egen', id: 'kranen' });
  expect(v.handling(1).typ).toBe('formaga');
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  let uppe = 0;
  kor(v, 4, () => { uppe = Math.max(uppe, v.hundar[0].y); return [STILLA, STILLA]; });
  expect(uppe).toBeGreaterThan(kran.hojd);
  expect(q.klar).toBe(true);
  expect(q.varv).toBeGreaterThan(1);
  expect(v.hundar[0].y).toBeCloseTo(0, 1);
  stall(v, 1, -4, -144);
  v.auto[1] = false;
  kor(v, 1.5, () => [STILLA, { ...STILLA, z: -1 }]);
  expect(v.hundar[1].z).toBeLessThan(z - 2);
  expect((await vid(['spridaren'])).egna.losta?.()).toEqual(['spridaren']);
});

test('den som blir kvar i vattnet när det kommer tillbaka skjuts ut på sin egen sida', async () => {
  for (const sida of [-1, 1]) {
    const v = await vid();
    stall(v, 0, -3, z + sida * 0.6);
    stall(v, 1, 4, -141);
    kor(v, 1.5, () => [STILLA, STILLA]);
    expect(Math.sign(v.hundar[0].z - z)).toBe(sida);
    expect(Math.abs(v.hundar[0].z - z)).toBeGreaterThan(INST.spridare.bredd - 0.1);
  }
});

test('hundarna kliver på slangen, inte igenom den', async () => {
  const v = await vid();
  for (const s of [0.1, 0.35, 0.8]) {
    const [x, zz] = slangen(s);
    stall(v, 0, x, zz, 0.4);
    stall(v, 1, -8, -143);
    kor(v, 0.5, () => [STILLA, STILLA]);
    if (Math.abs(zz - z) > 1.3) expect(v.hundar[0].y).toBeGreaterThan(0.08);
  }
});

test('datorns hund gör sin del, vilken av dem den än är', async () => {
  for (const dator of [0, 1] as const) {
    const v = await vid(), jag = new Kompis(true), ai = new Kompis();
    v.ensam = dator ? 0 : 1;
    let t = 0;
    for (; t < 40 && !spridare(v).klar; t += INST.steg) v.steg([(dator ? jag : ai).las(v, 0), (dator ? ai : jag).las(v, 1)]);
    expect(t, `datorn är hund ${dator}`).toBeLessThan(25);
  }
  // Den som bara står och tittar på kranen hjälper ingen, men den som går dit själv kommer fram.
  const v = await vid();
  kor(v, 3, () => [mot(v, 0, -1.6, z + 2.5), mot(v, 1, tass.x, tass.z)]);
  kor(v, 2, () => [mot(v, 0, -1.6, z - 2.5), STILLA]);
  expect(v.hundar[0].z).toBeLessThan(z - 1.5);
});

test('för varje gång någon har blivit blöt kommer vattnet tillbaka lite senare', async () => {
  const v = await vid(), q = spridare(v), torrt: number[] = [];
  for (let varv = 0; varv < 3; varv++) {
    stall(v, 0, 0, z + 3);
    stall(v, 1, tass.x, tass.z);
    kor(v, 1.2, () => [STILLA, STILLA]);
    expect(q.torrt).toBe(true);
    // Den stora går av slangen. Hur länge är det torrt?
    stall(v, 1, tass.x + 3, tass.z);
    let t = 0;
    for (; t < 5 && q.torrt; t += INST.steg) v.steg([STILLA, STILLA]);
    torrt.push(t);
    // Den lilla går rakt in i vattnet två gånger.
    for (let n = 0; n < 2; n++) (stall(v, 0, 0, z + 2), kor(v, 1.2, () => [{ ...STILLA, z: -1 }, STILLA]), kor(v, 1.5, () => [STILLA, STILLA]));
  }
  expect(torrt[1]).toBeGreaterThan(torrt[0] + 0.1);
  expect(torrt[2]).toBeGreaterThan(torrt[1] + 0.1);
});
