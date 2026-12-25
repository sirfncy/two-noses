import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iSkogen } from '../src/regler/skogen';
import { STILLA } from '../src/regler/styrning';
import { bokskogen } from '../src/varldar/bokskogen';
import { egnaHopp, kaos, klattring, langsam, slarv } from './slump';
import { spelare, stall } from './spela';

/** Frön som en gång fastnade. Resten provas med npm run slump. */
klattring('bokskogen', [2, 3, 7, 17, 37, 40]);
kaos('bokskogen', [16]);
kaos('bokskogen', [35], 1);
slarv('bokskogen', [3, 5, 6, 7, 9, 17, 19]);
egnaHopp('bokskogen');
langsam('bokskogen', [1]);

const { skapa, vidSkal } = spelare(bokskogen);
/** Ställ hundarna någonstans, låt dem stå och se var bubblan lämnar dem. */
async function hamnar(skal: number, platser: [x: number, z: number][], losta: string[] = []) {
  const v = await skapa(vidSkal(skal, [...lostaFore(bokskogen, skal), ...losta]));
  platser.forEach((p, i) => stall(v, i as 0 | 1, p[0], p[1]));
  for (let n = 0; n < 60 * 12; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar.map((h) => h.bubbla)).toEqual([0, 0]);
  return v.hundar;
}

test('den som hamnar bakom en port som bara öppnas från andra sidan bärs tillbaka', async () => {
  // I rotlabyrinten, förbi den första porten.
  const [, k] = await hamnar(1, [[-1.6, -132], [0.7, -143.5]]);
  expect(k.z).toBeGreaterThan(-141);
  // I det första mörkret, förbi rotporten som sover.
  for (const h of await hamnar(2, [[-5.8, -250], [-10.2, -252.6]])) expect(h.z).toBeGreaterThan(-248.5);
  // I den levande labyrinten, förbi porten som bara den stora kan hålla.
  const [, l] = await hamnar(4, [[-0.3, -434.6], [0.5, -438.4]]);
  expect(l.z).toBeGreaterThan(-436);
});

test('den som är ensam över ån vid roten bärs tillbaka till sin vän', async () => {
  const [, k] = await hamnar(1, [[-1.6, -159.6], [2, -180]], ['stam1', 'irrgangen']);
  expect(k.z).toBeGreaterThan(-165);
});

test('ytterst på en udde vid det smala trädet går datorns hund in på land i stället för ut i vattnet', async () => {
  const v = await skapa(vidSkal(1, lostaFore(bokskogen, 1))), k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, -11.37, -121.38);
  stall(v, 1, 3.6, -114);
  for (let n = 0; n < 60 * 40 && v.moment()?.id === 'stam1'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.moment()?.id).not.toBe('stam1');
});

test('den som är utanför skivan när den har vridit sig bärs in till sitt märke', async () => {
  const v = await skapa(vidSkal(4, lostaFore(bokskogen, 4))), { lab } = iSkogen(v);
  Object.assign(lab.lykta, { vack: true, tand: 1, lage: 'star', star: [0.3, 0.46, -443.5], fran: [0.3, 0.46, -443.5], x: 0.3, z: -443.5 });
  lab.port.port.satt();
  lab.skiva.satt(Math.PI / 2, 1);
  stall(v, 0, 0.5, -439.6);
  stall(v, 1, -0.3, -440.4);
  for (let n = 0; n < 60 * 10; n++) v.steg([STILLA, STILLA]);
  for (const h of v.hundar) expect(Math.hypot(h.x - lab.skiva.d.x, h.z - lab.skiva.d.z)).toBeLessThan(lab.skiva.d.ring);
});
