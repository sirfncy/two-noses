import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { vandring } from '../src/regler/bjornen';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, B = INST.fjall.bjorn, D = FJALL.bjorn, { y } = D;
const b = (v: Varld) => (v.egna as Fjallet).bjornen;
const FORE = [...lostaFore(bana, 2), 'snokanonen', 'bage1', 'over-bage1', 'bage2', 'hogstjarnan', 'over-bage2'];
type Hand = [typ: string, hund: number | undefined, nr: number | undefined];
const typer = (v: Varld) => v.handelser.splice(0).filter((h) => h.typ.startsWith('fjall:')).map((h): Hand => [h.typ.slice(6), h.hund, h.nr]);
/** Båda på platån, precis efter bågen. */
const borja = async () => {
  const v = await skapa(vidSkal(2, FORE)), liten = v.med('skall'), stor = v.med('klibb');
  stall(v, liten, 5.2, -270.8, y), stall(v, stor, 3.9, -270.6, y);
  return { v, liten, stor, bada: (l: Styrning, s: Styrning) => v.steg(liten === 0 ? [l, s] : [s, l]) };
};

test('björnen går fram och tillbaka, stannar och nosar, och vandringen har inga ryck', () => {
  let mest = 0, lagst = 9, hogst = -9;
  for (let t = 0; t < 2 * B.varv; t += S) mest = Math.max(mest, Math.abs(vandring(t + S) - vandring(t))), (lagst = Math.min(lagst, vandring(t))), (hogst = Math.max(hogst, vandring(t)));
  expect(mest).toBeLessThan(0.03);
  expect([lagst, hogst]).toEqual([-1, 1]);
});
test.each([['två som kan', [true, true]], ['datorn är den första', [false, true]], ['datorn är den andra', [true, false]]] as [string, [boolean, boolean]][])('båda tar sig förbi och springer ut på isen i sista stund (%s)', async (_, led) => {
  const { v } = await borja(), k = [new Kompis(led[0]), new Kompis(led[1])], hande: Hand[] = [];
  let tid = 0, avstand = 99;
  for (; tid < 60 && !b(v).lost; tid += S) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    hande.push(...typer(v));
    if (b(v).lage === 'jagar') avstand = Math.min(avstand, ...v.hundar.filter((h) => !h.ombord).map((h) => Math.hypot(h.x - b(v).x, h.z - b(v).z)));
  }
  expect(b(v).lost).toBe(true);
  expect(tid).toBeLessThan(30);
  // I tur och ordning: båda rullar sig vita, den ena skäller, den andra drar i grenen, björnen märker dem och de springer ut på isen.
  const forst = (typ: string, nr?: number) => hande.findIndex((h) => h[0] === typ && (nr === undefined || h[2] === nr));
  expect(new Set(hande.filter((h) => h[0] === 'vit').map((h) => h[1]))).toEqual(new Set([0, 1]));
  const ordning = [forst('vit'), forst('lockas', 0), forst('gren'), forst('ryter', 1), forst('undan')];
  expect(ordning.every((n, i) => n >= 0 && (!i || n > ordning[i - 1])), ordning.join()).toBe(true);
  expect(hande.some((h) => h[0] === 'blases')).toBe(false);
  // Hon är nära, men hinner inte fram.
  expect(avstand).toBeGreaterThan(B.tar);
  expect(avstand).toBeLessThan(7);
});
test('den som är mörk syns i det ljusa, men inte den som har rullat sig i snön', async () => {
  for (const vit of [false, true]) {
    const { v, liten } = await borja();
    stall(v, liten, 0, -277.5, y);
    if (vit) b(v).vit[liten] = 1;
    const hande: Hand[] = [];
    // Snön sitter kvar några sekunder, men inte hur länge som helst.
    for (let t = 0; t < B.vit * 0.8; t += S) v.steg([STILLA, STILLA]), hande.push(...typer(v));
    expect({ vit, sedd: hande.some((h) => h[0] === 'blases') }).toEqual({ vit, sedd: !vit });
    for (let t = 0; t < 3; t += S) v.steg([STILLA, STILLA]), hande.push(...typer(v));
    expect(hande.some((h) => h[0] === 'blases')).toBe(true);
  }
});
test('ett tryck vid snöhögen gör hunden vit, och det tar mindre än två sekunder', async () => {
  for (const vem of ['liten', 'stor'] as const) {
    const q = await borja(), i = q[vem], [x, z] = D.hogar[vem === 'liten' ? 0 : 1], { v } = q;
    stall(v, i, x, z + 0.9, y);
    for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
    const s: Styrning = { ...STILLA, formaga: 1 };
    v.steg(i ? [STILLA, s] : [s, STILLA]);
    let t = 0;
    for (; t < 3 && !typer(v).some((h) => h[0] === 'vit' && h[1] === i); t += S) v.steg([STILLA, STILLA]);
    expect(t).toBeLessThan(2);
    expect(b(v).vit[i]).toBeGreaterThan(0.95);
  }
});
test('en miss kostar bara ett steg: den som blir upptäckt rullar tillbaka till sitt senaste gömställe', async () => {
  for (const [rad, x, z] of [[0, 0, -276.6], [1, 1, -282]] as const) {
    const { v, liten } = await borja();
    if (rad) {
      // Den lilla har redan kommit till det första isblocket.
      stall(v, liten, ...(D.skydd[0][0] as [number, number]), y);
      for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
      expect(b(v).natt[liten]).toBe(1);
    }
    stall(v, liten, x, z, y);
    let blast = false, t = 0;
    for (; t < 4; t += S) { v.steg([STILLA, STILLA]); if (typer(v).some((h) => h[0] === 'blases' && h[1] === liten)) blast = true; if (blast && !v.hundar[liten].ombord && b(v).boll[liten] === 0) break; }
    expect(blast).toBe(true);
    const h = v.hundar[liten], [mx, mz] = rad ? D.skydd[0][0] : [D.hogar[0][0], D.hogar[0][1] + 2];
    expect(Math.hypot(h.x - mx, h.z - mz), `rad ${rad}: ${h.x.toFixed(1)}, ${h.z.toFixed(1)}`).toBeLessThan(1.6);
    expect(t).toBeLessThan(3);
    // Och därifrån går det vidare som vanligt.
    const k = [new Kompis(true), new Kompis(true)];
    for (t = 0; t < 40 && !b(v).lost; t += S) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect(b(v).lost).toBe(true);
  }
});
test('för varje miss får man längre tid på sig vid björnen, och hälften av hjälpen är kvar när någon kommer vidare', async () => {
  const { v, liten } = await borja();
  let forr = b(v).talamod;
  for (let n = 0; n < 6; n++) {
    stall(v, liten, 0, -276.8, y);
    for (let t = 0; t < 20 && !(b(v).missar > n && b(v).lage === 'vaktar'); t += S) v.steg([STILLA, STILLA]);
    expect({ n, missar: b(v).missar, mer: b(v).talamod > forr }).toEqual({ n, missar: n + 1, mer: true });
    forr = b(v).talamod;
  }
  stall(v, liten, ...(D.skydd[0][0] as [number, number]), y);
  for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
  expect(b(v).missar).toBe(3);
});
test('ensam kommer ingen förbi björnen, vare sig den kan eller bara springer på', async () => {
  for (const i of [0, 1] as const) for (const hur of ['kan', 'springer', 'hoppar'] as const) {
    const { v } = await borja(), k = new Kompis(true);
    for (let n = 0; n < 40 / S; n++) {
      const s: Styrning = hur === 'kan' ? k.las(v, i) : { ...STILLA, z: -1, x: Math.sin(n * 0.004) * 0.5, hopp: hur === 'hoppar' && n % 40 === 0 ? 1 : 0 };
      v.steg(i ? [STILLA, s] : [s, STILLA]);
    }
    expect({ i, hur, lost: b(v).lost, ombord: v.hundar[i].ombord }).toEqual({ i, hur, lost: false, ombord: '' });
  }
}, 240000);
test('den som blir upphunnen i jakten får försöka igen från det andra gömstället', async () => {
  const { v, liten, stor } = await borja(), k = [new Kompis(true), new Kompis(true)], hande: Hand[] = [];
  let stod = false;
  for (let t = 0; t < 60 && !b(v).lost; t += S) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    // Den lilla blir stående första gången björnen kommer.
    if (!stod && (b(v).lage === 'jagar' || b(v).lage === 'reser')) s[liten] = STILLA;
    v.steg(s);
    for (const h of typer(v)) {
      hande.push(h);
      if (h[0] === 'blases') (stod = true), expect(h[1]).toBe(liten);
    }
  }
  expect(stod).toBe(true);
  expect(b(v).lost).toBe(true);
  expect(hande.filter((h) => h[0] === 'ryter' && h[2] === 1).length).toBe(2);
  expect(b(v).undan(stor as 0 | 1)).toBe(true);
});
test('det som syns på platån går inte att springa igenom', async () => {
  const saker: [string, number, number, number][] = [...D.block.map(([x, z, r], n): [string, number, number, number] => [`isblock ${n}`, x, z, r]), ['granen', ...D.gran.stam, 0.42], ['idet', D.ide.x, D.ide.z, D.ide.r], ['björnen hos sin unge', ...FJALL.unge.mammas.at(-1)!, 1.1]];
  for (const [namn, x, z, r] of saker) for (const i of [0, 1] as const) for (let n = 0; n < 6; n++) {
    const v = await skapa(vidSkal(2, [...FORE, 'bjornen', 'bjornungen', 'gondolen'])), a = (n / 6) * 2 * Math.PI, h = v.hundar[i];
    const sx = x + Math.sin(a) * (r + 1.6), sz = z + Math.cos(a) * (r + 1.6);
    if (Math.abs(sx) > 9.6 || sz < -356.6) continue;
    stall(v, i, sx, sz, y), stall(v, i ? 0 : 1, 0, -271, y);
    let narmast = 9;
    for (let q = 0; q < 70; q++) { const s = mot(v, i, x, z); v.steg(i ? [STILLA, s] : [s, STILLA]); if (Math.abs(h.y - y) < 0.4) narmast = Math.min(narmast, Math.hypot(h.x - x, h.z - z)); }
    expect(narmast, `${namn}, hund ${i} från håll ${n}`).toBeGreaterThan(r * 0.9);
  }
}, 240000);
