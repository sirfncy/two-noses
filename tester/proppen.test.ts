import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, { propp: D } = FJALL, { fore, inne } = D.glipa;
const HALL: Styrning = { ...STILLA, z: 1, hallerFormaga: true };
/** Den stora vid repet och den lilla framför glipan. */
const borja = async () => {
  const v = await skapa(vidSkal(1, lostaFore(bana, 1))), liten = v.med('skall'), stor = v.med('klibb'), p = (v.egna as Fjallet).propp, hande: string[] = [];
  v.auto[0] = v.auto[1] = false;
  stall(v, liten, fore[0], fore[2], HOJD.T), stall(v, stor, -1.6, -86.8, HOJD.T);
  const kor = (sek: number, styr: (n: number) => [liten: Styrning, stor: Styrning], till: () => boolean = () => false) => {
    let t = 0;
    for (let n = 0; t < sek && !till(); t += S, n++) { const [a, o] = styr(n); v.steg(liten === 0 ? [a, o] : [o, a]); hande.push(...v.handelser.splice(0).filter((h) => h.typ.startsWith('fjall:')).map((h) => h.typ.slice(6))); }
    return t;
  };
  return { v, p, liten, stor, kor, hande, L: v.hundar[liten], K: v.hundar[stor] };
};
/** Tar repet: ett tryck och sedan knappen nere. */
const drar = (n: number): Styrning => ({ ...HALL, formaga: n === 0 ? 1 : 0 });
const tryck = (n: number, var_ = 55): Styrning => ({ ...STILLA, formaga: n % var_ === 0 ? 1 : 0 });

test('den stora drar så att det blir en glipa, den lilla kryper in och skäller loss isen, och proppen flyger ut', async () => {
  const { p, kor, hande, L, K } = await borja();
  kor(1, (n) => [STILLA, drar(n)]);
  expect(p.glipa).toBe(1);
  kor(0.6, (n) => [tryck(n), HALL]);
  expect({ ombord: L.ombord, sprickor: p.slag }).toEqual({ ombord: D.id, sprickor: 1 });
  expect(Math.hypot(L.x - inne[0], L.z - inne[2])).toBeLessThan(0.05);
  kor(6, (n) => [tryck(n), HALL], () => p.ut > 0);
  expect(p.slag).toBe(D.slag);
  kor(1.2, () => [STILLA, STILLA]);
  expect(hande.filter((h) => ['kryper', 'spricker', 'propp'].includes(h))).toEqual(['kryper', 'spricker', 'spricker', 'spricker', 'spricker', 'propp']);
  // De landar på marken framför och kan gå vidare in i tunneln.
  for (const h of [L, K]) expect(h.y).toBeCloseTo(HOJD.T, 1), expect(h.ombord).toBe(''), expect(h.z).toBeGreaterThan(-89);
}, 20000);
test('släpper den stora sluts glipan, och den lilla skjuts mjukt ut. Sprickorna är kvar', async () => {
  const { p, kor, hande, L } = await borja();
  kor(1, (n) => [STILLA, drar(n)]);
  kor(0.8, (n) => [tryck(n, 99), HALL]);
  expect(L.ombord).toBe(D.id);
  kor(1.2, () => [STILLA, STILLA]);
  expect({ ombord: L.ombord, sprickor: p.slag, ut: hande.includes('klams') }).toEqual({ ombord: '', sprickor: 1, ut: true });
  expect(L.z).toBeGreaterThan(-91.5);
  expect(L.paMarken).toBe(true);
}, 20000);
test('utan glipa darrar proppen bara, och bara den lilla får plats', async () => {
  const { v, p, liten, stor, kor, hande, L, K } = await borja();
  kor(3, (n) => [tryck(n), STILLA]);
  expect({ hande: [...new Set(hande)], sprickor: p.slag }).toEqual({ hande: ['darrar'], sprickor: 0 });
  // Den lilla kan inte dra, och den stora kan inte krypa in.
  stall(v, liten, -1.6, -86.8, HOJD.T), stall(v, stor, fore[0], fore[2], HOJD.T);
  kor(3, (n) => [drar(n), tryck(n)]);
  expect({ spant: p.spant, sprickor: p.slag, liten: L.ombord, stor: K.ombord }).toEqual({ spant: 0, sprickor: 0, liten: '', stor: '' });
}, 20000);
test('ingen kan stå inuti proppen, och den som vill backa ut ur glipan får det', async () => {
  const { v, liten, stor, kor, L, K } = await borja();
  // Den stora springer rakt mot proppens mitt och stannar framför buken.
  stall(v, stor, 0, -89, HOJD.T);
  kor(2, () => [STILLA, { ...STILLA, z: -1 }]);
  expect(K.z).toBeGreaterThan(-91.35);
  stall(v, liten, fore[0], fore[2], HOJD.T), stall(v, stor, -1.6, -86.8, HOJD.T);
  kor(1, (n) => [STILLA, drar(n)]);
  kor(0.8, (n) => [tryck(n, 99), HALL]);
  expect(L.ombord).toBe(D.id);
  kor(1.2, () => [{ ...STILLA, z: 1 }, HALL]);
  expect(L.ombord).toBe('');
}, 20000);
test('datorns hund klarar båda rollerna', async () => {
  for (const dator of [0, 1]) {
    const v = await skapa(vidSkal(1, lostaFore(bana, 1))), k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
    let t = 0;
    for (; t < 20 && !(v.egna as Fjallet).propp.ut; t += S) v.steg([k[0].las(v as Varld, 0), k[1].las(v, 1)]);
    expect(t, `datorn är hund ${dator}`).toBeLessThan(11);
  }
}, 20000);
