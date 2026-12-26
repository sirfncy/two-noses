import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { spelare } from './spela';

/** Det som bilden aldrig läser, eller som inte syns som en rörelse: hur länge något har pågått, farter och hjälpen till datorns hund. */
const OSYNLIGT = /\.(t|tid|kvar|vantat|vilade|star|hallit|lock|paus|takt|nasta|tills|spricka|skall|skor|seg|luft|fart|vw|vupp|sx|sz|vx|vy|vz|isarV|vinkel|steg|dallrar|blast|oppet|studs|vila|tung|bar|sedan|nyss|tva|puff|hick|stelnad|hoppar|tutar|varv0|tag)$|\.stod\.\d$|\.(topp|rus)\.[01]$|Kexet\.kex\.f$|Degen\.mal$|armar\.ryck$|droppar\.flack\.z$/;
type Tal = Record<string, unknown>;
/** Alla tal i en del av fabriken, med vägen dit. Banans egna mått och fysikens kroppar är inte med. */
function talen(sak: object, vag: string, ut: [object, string, string][] = [], djup = 0) {
  for (const [n, q] of Object.entries(sak)) {
    if (/^(rum|d|a|b|form|former|grindar|lock|lager|press|data|reglage)$/.test(n) && typeof q !== 'number') continue;
    if (typeof q === 'number') ut.push([sak, n, `${vag}.${n}`]);
    else if (q && typeof q === 'object' && djup < 3) talen(q, Array.isArray(sak) ? vag : `${vag}.${n}`, ut, djup + 1);
  }
  return ut;
}
test('det som rör sig i reglerna rör sig i varje bild, även på en snabb skärm, och inget glider dit det har hoppat', async () => {
  const { skapa } = spelare(bana), v = await skapa(), k = [new Kompis(true), new Kompis(true)], m = new Mellanlagen(), delar = (fabrik(v) as unknown as { delar: object[] }).delar;
  const rad = new Map<object, Map<string, number>>(), kvar = new Map<object, Map<string, number>>(), still = new Map<string, number>(), hopp = new Map<string, number>();
  for (let n = 0; n < 380 / INST.steg && !v.klar; n++) {
    const fore = delar.flatMap((q) => talen(q, q.constructor.name)).map((q) => [...q, (q[0] as Tal)[q[1]] as number] as const);
    m.minns(v);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    const nu = fore.map(([sak, namn]) => (sak as Tal)[namn] as number), mitt: number[] = [];
    m.rita(v, 0.5, () => fore.forEach(([sak, namn]) => mitt.push((sak as Tal)[namn] as number)));
    fore.forEach(([sak, namn, vag, a], i) => {
      let r = rad.get(sak);
      if (!r) rad.set(sak, (r = new Map()));
      const b = nu[i], rors = Math.abs(b - a) > 1e-4;
      r.set(namn, rors ? (r.get(namn) ?? 0) + 1 : 0);
      // Några steg får den stå, när den har hoppat eller en klocka har börjat om.
      let s = kvar.get(sak);
      if (!s) kvar.set(sak, (s = new Map()));
      s.set(namn, r.get(namn)! > 10 && Math.abs(mitt[i] - b) < 1e-9 ? (s.get(namn) ?? 0) + 1 : 0);
      if (s.get(namn)! > 4 && !OSYNLIGT.test(vag)) still.set(vag, (still.get(vag) ?? 0) + 1);
      // Ett ryck från noll till ett får glida, men en plats eller en klocka som börjar om får det inte.
      if (Math.abs(mitt[i] - b) > 1e-9 && Math.abs(b - a) > 1) hopp.set(vag, Math.max(hopp.get(vag) ?? 0, Math.abs(b - a)));
    });
  }
  expect(v.klar).toBe(true);
  expect([...still]).toEqual([]);
  expect([...hopp]).toEqual([]);
}, 120000);
