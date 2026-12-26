import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { linan } from '../src/regler/ankarliften';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), lift = (v: Varld) => (v.egna as Fjallet).lift, d = FJALL.lift, L = 0, S = 1;
type Spel = (v: Varld, i: 0 | 1) => Styrning;
/** Båda har tagit plats på bygeln. */
async function borja() {
  const v = await skapa(vidSkal(SKALNR.dalen, lostaFore(bana, SKALNR.dalen))), q = lift(v);
  for (const i of [L, S] as const) stall(v, i, ...q.plats(i), q.hojd(d.bas));
  v.steg([STILLA, STILLA]);
  v.steg([{ ...STILLA, formaga: 1 }, { ...STILLA, formaga: 1 }]);
  for (let n = 0; n < 60 && q.lage === 'vantar'; n++) v.steg([STILLA, STILLA]);
  expect(q.lage).toBe('aker');
  return { v, q };
}
const dator = (): Spel => { const k = new Kompis(true); return (v, i) => k.las(v, i); };
/** En som kan vägen men gör allt för sent. */
const sen = (sekunder: number): Spel => { const k = new Kompis(true), ko: Styrning[] = []; return (v, i) => { ko.push(k.las(v, i)); return ko.length > sekunder / INST.steg ? ko.shift()! : STILLA; }; };
async function upp(spel: [Spel, Spel], sekunder = 240) {
  const { v, q } = await borja(), hande: [string, number | undefined][] = [];
  let n = 0, lutning = 0, ryck = 0, forr = [0, 0, 0];
  for (; n < sekunder / INST.steg && q.lage !== 'framme'; n++) {
    v.steg([spel[0](v, 0), spel[1](v, 1)]);
    lutning = Math.max(lutning, Math.abs(q.lut));
    const h = v.hundar[L], nu = [h.x, h.y, h.z];
    if (n && q.lage === 'aker') ryck = Math.max(ryck, Math.hypot(...nu.map((k, j) => k - forr[j])));
    forr = nu;
    for (const e of v.handelser.splice(0)) hande.push([e.typ.slice(6), e.hund]);
  }
  return { v, q, tid: n * INST.steg, hande, lutning, ryck };
}

test('två som kan åker hela vägen upp på under en halv minut, utan att tippa', async () => {
  const r = await upp([dator(), dator()]);
  expect({ lage: r.q.lage, missar: r.q.missar }).toEqual({ lage: 'framme', missar: 0 });
  expect(r.tid).toBeGreaterThan(20);
  expect(r.tid).toBeLessThan(28);
  const antal = (typ: string) => r.hande.filter((h) => h[0] === typ).length, hinder = (typ: string) => d.hinder.filter((q) => q.typ === typ).length;
  expect([antal('overgupp'), antal('undergren'), antal('svangde')]).toEqual([hinder('gupp'), hinder('gren'), hinder('stolpe')]);
  // Båda får svänga över till vännens sida.
  expect(new Set(r.hande.filter((h) => h[0] === 'svangde').map((h) => h[1]))).toEqual(new Set([L, S]));
  // Inget flyttar en hund med ett ryck.
  expect(r.ryck).toBeLessThan(0.2);
});
test.each([L, S] as const)('en långsam spelare kommer upp med datorn som hund %i, och allt blir lättare för varje miss', async (dat) => {
  for (const s of [0.2, 0.35, 0.5]) {
    const r = await upp(dat === L ? [dator(), sen(s)] : [sen(s), dator()]);
    expect({ s, lage: r.q.lage, lang: r.tid > 100, missar: r.q.missar > 14 }).toEqual({ s, lage: 'framme', lang: false, missar: false });
  }
});
test('två långsamma kommer också upp', async () => {
  const r = await upp([sen(0.4), sen(0.4)]);
  expect({ lage: r.q.lage, lang: r.tid > 130 }).toEqual({ lage: 'framme', lang: false });
});
test('vinden kräver att de flyttar sin tyngd: den som bara hoppar och duckar tippar', async () => {
  // Som datorn, men utan att röra spaken eller hålla emot när det blåser.
  const stel = (): Spel => { const k = new Kompis(true); return (v, i) => { const s = k.las(v, i), q = lift(v); return { ...s, x: 0, hallerFormaga: s.hallerFormaga && q.framfor?.q.typ === 'gren' && q.framfor.om < 1 }; }; };
  const r = await upp([stel(), stel()]);
  expect(r.q.lage).toBe('framme');
  expect(r.hande.filter((h) => h[0] === 'valter').length).toBeGreaterThan(1);
  expect(d.byar.reduce((a, [fran, till]) => a + fran - till, 0)).toBeGreaterThan(60);
});
test.each([L, S] as const)('gör hund %i ingenting alls kommer de upp ändå', async (still) => {
  const r = await upp(still === L ? [() => STILLA, dator()] : [dator(), () => STILLA]);
  expect({ lage: r.q.lage, lang: r.tid > 170 }).toEqual({ lage: 'framme', lang: false });
  expect(r.q.missar).toBeGreaterThan(2);
});
test('den som trycker på allt kommer också upp', async () => {
  for (const fro of [1, 2, 3]) {
    const vild = (k: number): Spel => { let n = 0; return () => { n++; const a = Math.sin(n * 0.031 * k + fro) * 2; return { x: Math.max(-1, Math.min(1, a)), z: Math.cos(n * 0.017 * k), hopp: n % 29 === 0 ? 1 : 0, formaga: n % 17 === 0 ? 1 : 0, hallerFormaga: n % 90 < 30 }; }; };
    const r = await upp([vild(1 + fro * 0.2), vild(1.7)]);
    expect({ fro, lage: r.q.lage }).toEqual({ fro, lage: 'framme' });
  }
});
test('står de fel tippar bygeln, de kanar till masten bakom sig och får en ny', async () => {
  const { v, q } = await borja(), hande: string[] = [];
  // Den stora lutar sig ut och den lilla in mot mitten.
  for (let n = 0; n < 400 && q.lage === 'aker'; n++) v.steg([{ ...STILLA, x: 1 }, { ...STILLA, x: 1 }]);
  expect(q.lage).toBe('kanar');
  const fran = q.z;
  for (let n = 0; n < 400 && q.lage === 'kanar'; n++) { v.steg([STILLA, STILLA]); hande.push(...v.handelser.splice(0).map((h) => h.typ)); }
  expect(q.lage).toBe('aker');
  expect(hande).toContain('fjall:nybygel');
  expect(q.z).toBeGreaterThanOrEqual(fran);
  expect(q.z).toBeLessThanOrEqual(d.bas + 0.01);
  expect(q.missar).toBe(1);
  expect(v.hundar.every((h) => h.ombord === d.id)).toBe(true);
});
test('den som tar plats först kan kliva av igen, och bygeln går inte utan båda', async () => {
  const v = await skapa(vidSkal(SKALNR.dalen, lostaFore(bana, SKALNR.dalen))), q = lift(v);
  stall(v, S, ...q.plats(S), q.hojd(d.bas));
  stall(v, L, -5, d.bas + 8, q.hojd(d.bas + 8));
  v.steg([STILLA, STILLA]);
  v.steg([STILLA, { ...STILLA, formaga: 1 }]);
  for (let n = 0; n < 120; n++) v.steg([STILLA, STILLA]);
  expect(q.lage).toBe('vantar');
  expect(v.hundar[S].ombord).toBe(d.id);
  v.steg([STILLA, { ...STILLA, hopp: 1 }]);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[S].ombord).toBe('');
  expect(v.hundar[S].paMarken).toBe(true);
});
test('linan går högt över grenarna och hundarna hela vägen', () => {
  for (let z = d.bas; z > d.topp; z -= 1) expect(linan(d, z) - d.hojd.reduce((a, [hz, hy], n) => { const f = d.hojd[n - 1]; return f && z <= f[0] && z >= hz ? f[1] + ((hy - f[1]) * (f[0] - z)) / (f[0] - hz) : a; }, 0)).toBeGreaterThan(2.6);
});
