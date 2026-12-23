import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { klam } from '../src/regler/fjallvagar';
import { iOknen } from '../src/regler/oknen';
import { solvektor } from '../src/regler/oken/solen';
import type { Varld } from '../src/regler/varld';
import { oken, OKEN } from '../src/varldar/oknen';
import { spelare } from './spela';

const { skapa } = spelare(oken), o = iOknen;

// ---------- Den heta sanden ----------
/**
 * Det bästa en hund kan göra ensam: den springer i full fart, svalnar på ett ögonblick och vet precis var skuggorna är.
 * Varje ruta minns hur het hunden som minst måste ha blivit för att komma dit. `solen` flyttar solen medan den springer.
 */
const R = 0.25, X0 = -13.6, Z0 = -44, NX = 110, NZ = 152, minnet = new WeakMap<Varld, Uint8Array>();
/** Rutorna i sanden där det finns mark att springa på. Närmare en sockel än så här får ingen hund plats. */
function golvet(v: Varld) {
  let ut = minnet.get(v);
  if (!ut) {
    const ner = (x: number, z: number) => (v as unknown as { stralNer(i: number, x: number, z: number, y: number): number | null }).stralNer(0, x, z, 3);
    minnet.set(v, (ut = Uint8Array.from({ length: NX * NZ }, (_, n) => { const y = ner(X0 + (n % NX) * R, Z0 + Math.floor(n / NX) * R); return +(y !== null && y > -0.3 && y < 0.6 && !OKEN.hetta.socklar.some(([a, b, r]) => Math.hypot(X0 + (n % NX) * R - a, Z0 + Math.floor(n / NX) * R - b) < r + 0.3)); })));
  }
  return ut;
}
export function utforska(v: Varld, start: [number, number][], solen?: (t: number) => number, sekunder = 14) {
  const q = o(v), dt = 0.05, langt = INST.rorelse.fart * dt, het = new Float32Array(NX * NZ).fill(9), natt = new Set<number>(), mark = golvet(v), grannar: [d: number, tid: number, a: number][] = [], inne = (n: number, m: number, a: number) => m >= 0 && m < het.length && (m % NX) - (n % NX) === a;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.hypot(a, b) * R; if (d && d <= langt * 1.5) grannar.push([a + b * NX, Math.max(1, d / langt) * dt, a]); }
  // Bara rutorna runt dem den har kommit till behöver räknas om.
  let aktiva = new Set<number>();
  for (const [x, z] of start) { const n = Math.round((x - X0) / R) + NX * Math.round((z - Z0) / R); (het[n] = 0), aktiva.add(n); }
  const sval = (n: number) => q.sol.svalt(X0 + (n % NX) * R, Z0 + Math.floor(n / NX) * R) !== null;
  for (let t = 0; t < sekunder; t += dt) {
    if (solen) q.sol.dir = solvektor(solen(t), INST.oken.sol.hojd);
    const fore = het.slice(), nya = new Set<number>();
    for (const n of aktiva) { nya.add(n); for (const [d, , a] of grannar) if (inne(n, n + d, a) && mark[n + d]) nya.add(n + d); }
    aktiva = new Set();
    for (const n of nya) {
      const s = sval(n);
      let bast = fore[n] + (s ? 0 : dt);
      for (const [d, tid, a] of grannar) if (inne(n, n + d, a)) bast = Math.min(bast, fore[n + d] + (s ? 0 : tid));
      het[n] = bast > INST.oken.het.tid * 1.03 ? 9 : s ? 0 : bast;
      if (het[n] < 9) natt.add(n), aktiva.add(n);
    }
  }
  return [...natt].map((n): [number, number] => [X0 + (n % NX) * R, Z0 + Math.floor(n / NX) * R]);
}
const nadde = (alla: [number, number][], ja: (x: number, z: number) => boolean) => alla.some(([x, z]) => ja(x, z));

test('ingen kommer över den heta sanden själv, hur bra den än springer', async () => {
  const v = await skapa(), { o: [ox, oz, or], visare, bortom, vag } = OKEN.solur, pa = (x: number, z: number) => Math.hypot(x - ox, z - oz) < or - 0.1;
  const borjan: [number, number][] = []; for (let x = -13.5; x < 13.6; x += 0.25) borjan.push([x, -10], [x, -8]);
  // Solen står där visaren vilar: den lilla når varken ön eller andra sidan, och inte den stora heller.
  let alla = utforska(v, borjan, () => visare.fran, 6);
  expect({ on: nadde(alla, pa), bortom: nadde(alla, (x, z) => (x < 5 ? z < bortom - 0.3 : z < vag.till - 0.3)) }).toEqual({ on: false, bortom: false });
  // Vännen har skällt en gång och solen står kvar åt ena hållet.
  for (const timme of [-1, 1]) {
    alla = utforska(v, borjan, () => (timme * Math.PI) / 2, 6);
    expect({ timme, on: nadde(alla, pa), bortom: nadde(alla, (_, z) => z < vag.till - 0.3) }).toEqual({ timme, on: false, bortom: false });
  }
  // Den stora släpper visaren var som helst och springer, medan solen glider hem.
  for (let fran = visare.till; fran < visare.fran; fran += 0.45) {
    const N = INST.oken.visare, x = visare.x + Math.sin(fran) * 2.9, z = visare.z + Math.cos(fran) * 2.9;
    alla = utforska(v, [[x, z]], (t) => klam(fran + Math.max(0, t - N.vantar) * N.hem, visare.till, visare.fran), 4.5);
    expect({ fran: +fran.toFixed(2), on: nadde(alla, pa), bortom: nadde(alla, (a, b) => (a < 5 ? b < bortom - 0.3 : b < vag.till - 0.3)) }).toEqual({ fran: +fran.toFixed(2), on: false, bortom: false });
  }
}, 60000);
