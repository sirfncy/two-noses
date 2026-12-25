import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { bokskogen } from '../src/varldar/bokskogen';
import { IR, IX, IRRGANG as D } from '../src/varldar/irrgangen';
import { mot, spelare, stall } from './spela';

/** Rotlabyrinten: gångarna, hålet, portarna och återvändsgränderna. */
const { skapa, vidSkal } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const;
const kor = (v: Varld, sek: number, a: Partial<Styrning> = {}, b: Partial<Styrning> = {}) => { for (let n = 0; n < sek * 60; n++) v.steg([{ ...STILLA, ...a }, { ...STILLA, ...b }]); };
const ny = async () => { const v = await skapa(vidSkal(1, [...lostaFore(bokskogen, 1), 'stam1'])); stall(v, LITEN, -1.9, -132); stall(v, STOR, -3.6, -131.8); kor(v, 0.3); return { v, irr: iSkogen(v).irr }; };
const ute = (v: Varld) => v.hundar.every((h) => h.z < IR[4] - 0.4);
const cell = (k: number, r: number) => [(IX[k] + IX[k + 1]) / 2, (IR[r] + IR[r + 1]) / 2] as [number, number];

test('två hundar hittar ut, i rätt ordning och utan bubblor', async () => {
  const { v, irr } = await ny(), k = [new Kompis(true), new Kompis(true)], hande: string[] = [];
  let n = 0, bubblor = 0, vantar = 0, langst = 0;
  for (; n < 60 * 60 && !ute(v); n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    hande.push(...v.handelser.splice(0).filter((h) => h.typ.startsWith('skog:')).map((h) => h.typ + (h.nr ?? '')));
    bubblor += v.hundar.filter((h) => h.bubbla).length;
    vantar = v.hundar.some((h) => Math.hypot(h.vx, h.vz) > 0.5) ? 0 : vantar + 1;
    langst = Math.max(langst, vantar / 60);
  }
  expect({ ute: ute(v), bubblor, portar: irr.port.sista.vaken }).toEqual({ ute: true, bubblor: 0, portar: true });
  expect(n / 60).toBeGreaterThan(5);
  expect(n / 60).toBeLessThan(35);
  expect(langst).toBeLessThan(5);
  const ordning = ['skog:klocka0', 'skog:rotport-upp', 'skog:klocka1'].map((q) => hande.indexOf(q));
  expect(ordning.every((p, i) => p >= 0 && (!i || p > ordning[i - 1]))).toBe(true);
}, 120000);
test('datorns hund klarar båda rollerna när en spelare har den andra', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v } = await ny(), k = [new Kompis(dator !== LITEN), new Kompis(dator !== STOR)];
    let n = 0;
    for (; n < 60 * 80 && !ute(v); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ dator, ute: ute(v), snabbt: n / 60 < 50 }).toEqual({ dator, ute: true, snabbt: true });
  }
}, 120000);
test('ingen kommer igenom ensam', async () => {
  for (const bara of [LITEN, STOR]) {
    const { v } = await ny(), k = new Kompis(true);
    for (let n = 0; n < 60 * 30; n++) v.steg([bara === LITEN ? k.las(v, 0) : STILLA, bara === STOR ? k.las(v, 1) : STILLA]);
    expect({ bara, ute: v.hundar[bara].z < IR[4] - 0.4 }).toEqual({ bara, ute: false });
  }
}, 120000);
test('i de tre återvändsgränderna tar det stopp för båda, och alla andra gångar hänger ihop', async () => {
  const { v, irr } = await ny();
  // Bara den lilla kommer in bakom hålet, och bortom portarna kommer ingen än.
  const nar = (i: 0 | 1) => [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((k) => (r === 3 && k > 2 ? '-' : irr.langd(i, cell(k, r)) === null ? '.' : 'x')).join('')), [x, z] = cell(3, 0);
  for (const i of [LITEN, STOR]) stall(v, i, x, z);
  expect(nar(LITEN)).toEqual(['xxxxx', 'xxxxx', '.....', '...--']);
  expect(nar(STOR)).toEqual(['xxxxx', 'x.xxx', '.....', '...--']);
  irr.port.forsta.satt();
  expect(nar(STOR)).toEqual(['xxxxx', 'x.xxx', '.xxxx', '...--']);
  irr.port.sista.satt();
  for (const i of [LITEN, STOR]) expect(nar(i)[3]).toBe('xxx--');
}, 60000);
test('ingen hoppar över rötterna, och den stora kommer inte in i hålet', async () => {
  const { v, irr } = await ny();
  for (const [i, x, z, dx, dz] of [[STOR, -5.6, -139.5, -1, 0], [STOR, -2.7, -136.6, 0, -1], [LITEN, -2.7, -136.6, 0, -1], [STOR, -6, -140.6, 0, -1], [LITEN, -12, -140.4, 0, -1]] as const) {
    stall(v, i, x, z);
    for (let n = 0; n < 240; n++) { const s = { ...STILLA, x: dx, z: dz, hopp: n % 40 < 20 ? 1 : 0 }; v.steg(i ? [STILLA, s] : [s, STILLA]); }
    expect(Math.abs(v.hundar[i].x - x) < 1.6 && Math.abs(v.hundar[i].z - z) < 1.6, `${i} vid ${x}, ${z} kom till ${v.hundar[i].x.toFixed(1)}, ${v.hundar[i].z.toFixed(1)}`).toBe(true);
  }
  // Den lilla går rakt igenom.
  stall(v, LITEN, -6, -139.5);
  kor(v, 1, { x: -1 });
  expect(irr.iHalet(v.hundar[LITEN])).toBe(true);
}, 60000);
test('porten som den stora håller uppe stängs när den släpper, och klämmer ingen', async () => {
  const { v, irr } = await ny();
  irr.port.forsta.satt();
  stall(v, STOR, ...D.grepp.sta);
  stall(v, LITEN, -9.3, -143.6);
  kor(v, 1.5, {}, { hallerFormaga: true, formaga: 1 });
  expect(irr.port.halls.oppen).toBe(1);
  for (let n = 0; n < 60 && v.hundar[LITEN].x > IX[1] + 0.2; n++) v.steg([mot(v, LITEN, -12.4, -143.6), { ...STILLA, hallerFormaga: true }]);
  kor(v, 2.5);
  expect(irr.port.halls.oppen).toBe(0);
  expect(Math.abs(v.hundar[LITEN].x - IX[1])).toBeGreaterThan(0.65);
}, 60000);
test('bubblan lämnar aldrig den stora i rummet bakom hålet', async () => {
  const { v, irr } = await ny();
  stall(v, LITEN, -6, -131);
  stall(v, STOR, ...cell(1, 1));
  expect(irr.iHalet(v.hundar[STOR])).toBe(true);
  // Hamnar den ändå där hämtas den ut, och en bubbla till vännen där inne lämnar den utanför.
  kor(v, 9);
  expect(irr.iHalet(v.hundar[STOR])).toBe(false);
  expect(irr.utanfor(STOR, { x: cell(1, 1)[0], z: cell(1, 1)[1] })).not.toBeNull();
}, 60000);
