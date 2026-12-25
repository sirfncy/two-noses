import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { klam } from '../src/regler/fjallvagar';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { solvektor } from '../src/regler/oken/solen';
import type { Varld } from '../src/regler/varld';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { LJUD } from '../src/spelskarm/oken/okenljud';
import ljudkod from '../src/spelskarm/oken/okenljud.ts?raw';
import { LOS, oken, OKEN } from '../src/varldar/oknen';
import { mot, spelare, stall } from './spela';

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

// ---------- Den lösa sanden ----------
type Par = [Partial<Styrning>, Partial<Styrning>];
const [A, B] = LOS.pelare, L = 0, S = 1;
/** Kör så många sekunder. `gor` får sekunderna och säger vad de trycker på. Slutar tidigare om `till` blir sant. */
function kor(v: Varld, sekunder: number, gor: (t: number) => Par = () => [{}, {}], till?: () => boolean) {
  for (let n = 0; n < sekunder / INST.steg; n++) {
    if (till?.()) return n * INST.steg;
    const s = gor(n * INST.steg);
    v.steg([{ ...STILLA, ...s[0] }, { ...STILLA, ...s[1] }]);
  }
  return till?.() ? sekunder : Infinity;
}
/** Den stora sitter fast ute i sanden, så här långt från pelaren hon kom ifrån. */
async function fast(i: 0 | 1, fran: number, x: number, z: number) {
  const v = await skapa(), q = o(v).los;
  stall(v, i, x, z);
  q.plats[i] = fran;
  kor(v, 3, undefined, () => !!q.nere[i]?.fast);
  expect(q.nere[i]?.fast).toBe(true);
  return { v, q };
}

test('i den lösa sanden kommer den lilla bara till första pelaren själv, och den stora ingenstans', async () => {
  const langst = [0, 0];
  for (const i of [L, S] as const) for (const mal of [A, B, [0, LOS.z1 - 2]]) for (const hopp of [-1, 0, 0.2, 0.4]) {
    const v = await skapa(), q = o(v).los, x0 = mal[0] || (i ? 3 : -3), z0 = LOS.z0 + 1.6;
    stall(v, i, x0, z0);
    stall(v, i ? L : S, 0, LOS.z0 + 3);
    let gjort = false;
    // Fyra sekunder till målet, och sedan vidare därifrån, med eller utan ett hopp från kanten.
    const vidare = (t: number): Par => {
      const h = v.hundar[i], p = q.plats[i] ? (q.plats[i] === 1 ? B : [h.x, LOS.z1 - 2]) : mal, d = Math.hypot(p[0] - h.x, p[1] - h.z) || 1, nu = hopp >= 0 && !gjort && t < 4 && h.z < LOS.z0 + 0.3 - hopp;
      if (nu) gjort = true;
      const s = { x: (p[0] - h.x) / d, z: (p[1] - h.z) / d, hopp: +nu };
      langst[i] = Math.max(langst[i], q.plats[i]);
      return i ? [{}, s] : [s, {}];
    };
    kor(v, 14, vidare);
  }
  expect(langst).toEqual([1, 0]);
}, 60000);
test('den som sitter fast far upp av ett skall, men bara när bubblan är stor', async () => {
  const { v, q } = await fast(S, 0, A[0] + 0.6, LOS.z0 - 2.6);
  stall(v, L, A[0], A[1], LOS.topp);
  expect(v.hundar[S].y).toBeLessThan(-0.6);
  // För tidigt: hon guppar bara till.
  kor(v, 2, undefined, () => q.bubblan(S) < 0.1 && q.nere[S]!.tid > 0.6);
  kor(v, 0.3, (t) => [{ formaga: +(t === 0) }, {}]);
  expect(q.nere[S]?.fast).toBe(true);
  kor(v, 2, undefined, () => q.bubblan(S) > 0.9 && q.nere[S]!.tid > 2.2);
  kor(v, 1.4, (t) => [{ formaga: +(t === 0) }, {}]);
  expect(q.plats).toEqual([1, 1]);
  expect(v.hundar[S].y).toBeCloseTo(LOS.topp, 1);
});
test('den stora drar upp den lilla med svansen, om hon är nära nog', async () => {
  for (const [z, gar] of [[A[1] + 4.6, true], [A[1] - 8.6, false]] as const) {
    const { v, q } = await fast(L, 0, A[0] + 0.5, z);
    stall(v, S, A[0], A[1], LOS.topp);
    kor(v, 2.2, (t) => [{}, { formaga: +(t === 0), hallerFormaga: true }]);
    expect({ z, uppe: q.plats[L] === 1 && !q.nere[L] }).toEqual({ z, uppe: gar });
  }
});
test('kommer ingen och hjälper till rapar sanden upp den inom sex sekunder, och är båda fast går det fortare', async () => {
  for (const i of [L, S] as const) {
    const { v, q } = await fast(i, 0, 3, LOS.z0 - 4);
    expect(kor(v, 9, undefined, () => !q.nere[i] && v.hundar[i].paMarken && v.hundar[i].z > LOS.z0)).toBeLessThan(7);
  }
  const { v, q } = await fast(S, 0, 3, LOS.z0 - 4);
  stall(v, L, -3, LOS.z0 - 4);
  expect(kor(v, 9, undefined, () => !q.nere[L] && !q.nere[S] && v.hundar.every((h) => h.paMarken && h.z > LOS.z0))).toBeLessThan(5.5);
});
test('över virveln måste de hoppa ihop, med den lilla på vännens huvud', async () => {
  const borja = async () => { const r = await fast(S, 2, B[0], LOS.virvel - 2.4); stall(r.v, L, B[0], LOS.virvel - 2.4, 0.4); kor(r.v, 0.3); expect(r.q.paHuvudet).toBe(true); return r; };
  // En i taget kommer de ingenstans.
  for (const vem of [L, S] as const) {
    const { v, q } = await borja(), z = v.hundar[S].z;
    kor(v, 8, (t) => { const s = { formaga: +(Math.round(t * 60) % 50 === 0) }; return vem ? [{}, s] : [s, {}]; });
    expect(v.hundar[S].z).toBeCloseTo(z, 1);
    expect(q.hopp).toBe(0);
  }
  // För långt mellan trycken räknas inte, men strax efter varandra gör det.
  for (const [mellan, gar] of [[0.3, true], [0.45, false]] as const) {
    const { v, q } = await borja(), z = v.hundar[S].z;
    kor(v, 3, undefined, () => q.uppe(S) && q.bubblan(S) < 0.7);
    kor(v, 1, (t) => [{ formaga: +(t === 0) }, { formaga: +(Math.abs(t - mellan) < INST.steg / 2) }]);
    expect({ mellan, fram: v.hundar[S].z < z - 2 }).toEqual({ mellan, fram: gar });
  }
  const { v, q } = await borja();
  const tid = kor(v, 20, () => { const nu = +(q.paHuvudet && q.bubblan(S) > 0.8 && q.ihop.sedan[0] > 0.5); return [{ formaga: nu }, { formaga: nu }]; }, () => v.hundar.every((h) => h.z < LOS.z1 && h.paMarken));
  expect(tid).toBeLessThan(8);
  expect(v.handelser.filter((h) => h.typ === 'oken:sandskutt')).toHaveLength(3);
});

test('allt som händer i öknen låter, och varje inspelning finns', () => {
  const regler = Object.values(import.meta.glob(['../src/regler/oken/*.ts', '../src/regler/oknen.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const hander = [...new Set([...regler.matchAll(/'oken:([a-z]+)'/g)].map((m) => m[1]))], finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((q) => q.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  expect(hander.length).toBeGreaterThan(100);
  expect(hander.filter((q) => !LJUD[q])).toEqual([]);
  expect(Object.keys(LJUD).filter((q) => !hander.includes(q))).toEqual([]);
  const ur = Object.values(LJUD).flatMap((q) => [0, 1, 2, 7, 11].flatMap((nr) => [true, false].map((liten) => q({ nr, z: -40 }, liten)))).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...ljudkod.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]);
  expect([...new Set([...ur, ...direkt])].filter((q) => !finns.has(q))).toEqual([]);
});

// Den som spelar Kåda själv kan stå var som helst och reagerar sent. Datorns Echo ska ändå skälla fram skuggorna i rätt ordning, och aldrig ta bort en skugga som ligger rätt.
test.each([['vid kanten', 8.6, 0.5, 0.3, 0], ['två meter bort', 8.6, 2.2, 0.7, 0], ['där visaren slutar', 2.9, 1.1, 0.4, 0], ['snett', 6.5, 1, 0.6, 0.4], ['längst bak i skuggan', 8.6, 0.6, 0.4, 0.75], ['längst fram i skuggan', 8.6, 0.5, 0.6, -0.5]])('en spelare som är den stora kommer över sanden med datorns Echo: %s', async (_, x0, dz0, sen, dz) => {
  const v = await skapa(), ai = new Kompis(false), q = o(v).solur, { vag, rad, o: on } = q.d;
  v.auto[1] = false;
  v.ensam = 1;
  stall(v, 1, x0, vag.fran + dz0);
  stall(v, 0, on[0], on[1]);
  let sett = 0, t = 0, skall = 0, slog = 99;
  for (; t < 45 && !q.forbi; t += INST.steg) {
    const h = v.hundar[1], n = q.nr(h), nasta = rad[n + 1], redo = !nasta || o(v).sol.svalt(vag.x, nasta.z) === nasta.id;
    sett = redo ? sett + INST.steg : 0;
    const mal: [number, number] = !redo || sett < sen ? [n < 0 ? x0 : vag.x, n < 0 ? vag.fran + dz0 : rad[n].z + dz] : [vag.x, nasta ? nasta.z + dz : vag.till - 1.5];
    // Runt muren innan den går ut på sanden.
    if (n < 0 && redo && sett >= sen && Math.abs(h.x - vag.x) > 0.4 && h.z > vag.fran) mal[1] = vag.fran + 0.6;
    v.steg([ai.las(v, 0), mot(v, 1, mal[0], mal[1], true)]);
    if (q.slog < slog) skall++;
    slog = q.slog;
  }
  expect({ forbi: q.forbi, skall }).toEqual({ forbi: true, skall: rad.length });
  expect(t).toBeLessThan(25);
});
