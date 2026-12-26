import { expect, test } from 'vitest';
import { hoppar } from '../src/spelskarm/mellanlagen';

test('det som rör sig glider mellan stegen, men en klocka som börjar om syns aldrig mitt emellan slutet och början', () => {
  const steg = 1 / 60;
  // En klocka som går, och samma klocka när den börjar om från noll innan den har hunnit långt.
  expect(hoppar(0.45, 0.45 + steg, 0.45 + 2 * steg)).toBe(false);
  expect(hoppar(0.45, 0.45 + steg, steg)).toBe(true);
  expect(hoppar(undefined, 0.9, 0)).toBe(true);
  // Jämn fart, mjuk inbromsning och den allra första bilden glider.
  expect(hoppar(0, 0.3, 0.6)).toBe(false);
  expect(hoppar(0, 0.3, 0.35)).toBe(false);
  expect(hoppar(undefined, 0, 0.3)).toBe(false);
  // En start från stillastående glider om den är mjuk. Far saken iväg på en gång hoppar den i det steget, och glider sedan.
  expect(hoppar(0, 0, 0.08)).toBe(false);
  expect(hoppar(0, 0, 0.3)).toBe(true);
  expect(hoppar(0, 0.3, 0.6)).toBe(false);
});
