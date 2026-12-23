import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Skarpa } from '../src/spelskarm/skarpa';

const BILD = 1000 / 60;
/** Spelar en stund på en enhet som behöver `full` millisekunder för en bild med full skärpa. Skärmen visar bara hela bilder, så en bild som är lite för sen får vänta till nästa gång. */
function spela(s: Skarpa, full: number, sekunder = 30, minst = 1) {
  const andelar: number[] = [];
  for (let t = 0; t < sekunder * 1000; ) {
    const ms = BILD * Math.max(minst, Math.ceil((full * s.andel ** 2) / BILD - 1e-6));
    s.bild(ms);
    if (andelar.at(-1) !== s.andel) andelar.push(s.andel);
    t += ms;
  }
  return andelar;
}

test('den som orkar behåller full skärpa', () => {
  expect(spela(new Skarpa(), 12)).toEqual([1]);
});
test('den som inte orkar får en mindre skarp bild, precis så mycket som behövs', () => {
  expect(spela(new Skarpa(), 24)).toEqual([1, INST.skarpa.steg[1]]);
  expect(spela(new Skarpa(), 38)).toEqual([1, ...INST.skarpa.steg.slice(1)]);
});
test('hjälper det inte kommer skärpan tillbaka och stannar', () => {
  const s = new Skarpa();
  // En iPad i energisparläge stannar på 30 bilder i sekunden, hur lätt bilden än är.
  expect(spela(s, 5, 30, 2)).toEqual([1, ...INST.skarpa.steg.slice(1), 1]);
  s.nyVarld();
  expect(spela(s, 5, 30, 2)).toEqual([1]);
});
test('en skärm som går i 50 bilder i sekunden är inte trög', () => {
  const s = new Skarpa();
  for (let i = 0; i < 2000; i++) s.bild(20);
  expect(s.andel).toBe(1);
});
test('ett kort hack eller en lång paus gör ingenting', () => {
  const s = new Skarpa();
  for (let i = 0; i < 3000; i++) s.bild(i % 300 === 0 ? 900 : i % 300 < 12 ? 50 : BILD);
  expect(s.andel).toBe(1);
});
test('en ny värld får pröva ett steg skarpare', () => {
  const s = new Skarpa();
  spela(s, 38);
  expect(s.andel).toBe(INST.skarpa.steg[2]);
  s.nyVarld();
  expect(s.andel).toBe(INST.skarpa.steg[1]);
  expect(spela(s, 24).at(-1)).toBe(INST.skarpa.steg[1]);
  s.nyVarld();
  expect(spela(s, 10)).toEqual([1]);
});
