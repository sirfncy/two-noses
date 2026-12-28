import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Varld } from '../src/regler/varld';

async function kor(steg: number, spelare: (i: number) => Partial<Styrning>, dator: 0 | 1 = 1) {
  const v = await Varld.skapa(HUNDAR);
  const k = new Kompis();
  const vem = v.hundar[dator ? 0 : 1], ai = v.hundar[dator];
  let langst = 0;
  for (let i = 0; i < steg; i++) {
    const a = { ...STILLA, ...spelare(i) }, b = k.las(v, dator);
    v.steg(dator ? [a, b] : [b, a]);
    if (i > 60) langst = Math.max(langst, Math.hypot(ai.x - vem.x, ai.z - vem.z));
  }
  return { vem, ai, langst };
}

test('kompisen hänger med, vilken hund den än har', async () => {
  for (const d of [0, 1] as const) {
    const { langst } = await kor(900, (i) => ({ x: Math.sin(i / 60), z: Math.cos(i / 45) }), d);
    expect(langst).toBeLessThan(6);
  }
});

test('kompisen härmar varje hopp och varje förmåga', async () => {
  const { vem, ai } = await kor(280, (i) => ({ hopp: i % 60 === 10 ? 1 : 0, formaga: i % 80 === 5 ? 1 : 0 }));
  expect(ai.antalHopp).toBe(vem.antalHopp);
  expect(ai.antalFormaga).toBe(vem.antalFormaga);
});

test('kompisen hittar på hyss när inget händer, och stannar mellan varven', async () => {
  const { ai } = await kor(INST.kompis.hyssEfter * 60 + 100, () => ({}));
  expect(ai.antalHopp).toBe(1);
  const lugn = await kor((INST.kompis.hyssEfter + 4) * 60, () => ({}));
  expect(Math.hypot(lugn.ai.vx, lugn.ai.vz)).toBeLessThan(0.1);
});
