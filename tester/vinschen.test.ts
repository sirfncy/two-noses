import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, D = FJALL.vinsch;
const HALL: Styrning = { ...STILLA, hallerFormaga: true };
type Spelar = (v: Varld, s: Styrning, n: number) => Styrning;
const som: Spelar = (_v, s) => s;
/** Båda vid isväggen med snöbollen löst. Datorns hundar går fram, och de två spelarna tar över vid veven och i repet. */
async function hissa(liten: Spelar, stor: Spelar, sekunder = 60, varje?: (v: Varld, n: number) => void) {
  const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), k = [new Kompis(true), new Kompis(true)], w = f(v).vinsch, hande: string[] = [];
  stall(v, 0, -4, -62, 4.2), stall(v, 1, -6, -62, 4.2);
  let borjar = -1, n = 0;
  for (; n < sekunder / INST.steg && !w.klar(); n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)], h = v.hundar;
    if (h[0].ombord === 'vinschen') s[0] = liten(v, s[0], n);
    if (h[1].ombord === 'repet') (s[1] = stor(v, s[1], n)), borjar < 0 && (borjar = n);
    v.steg([s[0], s[1]]);
    for (const e of v.handelser.splice(0)) if (e.typ.startsWith('fjall:')) hande.push(e.typ.slice(6));
    varje?.(v, n);
  }
  return { v, w, uppe: w.klar(), tid: (n - borjar) * INST.steg, hande };
}
const antal = (l: string[], namn: string) => l.filter((q) => q === namn).length;

test('två hundar vinschar upp den stora i tre steg, utan att slå i', async () => {
  const r = await hissa(som, som);
  expect({ uppe: r.uppe, slag: antal(r.hande, 'slag') }).toEqual({ uppe: true, slag: 0 });
  // Den lilla hakar fast repet en gång, sedan passeras tungorna i tur och ordning.
  expect(r.hande.filter((q) => ['hakar', 'hissar', 'forbi', 'uppe'].includes(q))).toEqual(['hakar', 'hissar', 'forbi', 'forbi']);
  expect(r.tid).toBeGreaterThan(9);
  expect(r.tid).toBeLessThan(20);
});
test('hur de än spelar kommer den stora upp, och ingen fastnar', async () => {
  const satt: Record<string, [Spelar, Spelar]> = {
    'den lilla vevar jämt': [() => HALL, som],
    'den stora svänger inte': [som, () => HALL],
    'ingen tänker sig för': [() => HALL, () => HALL],
    'den stora håller spaken åt höger': [som, () => ({ ...HALL, x: 1 })],
    'den stora håller spaken åt vänster': [som, () => ({ ...HALL, x: -1 })],
    'den stora svänger i otakt': [() => HALL, (_v, _s, n) => ({ ...HALL, x: Math.floor(n / 60) % 2 ? 1 : -1 })],
    'den stora tappar taget då och då': [som, (_v, s, n) => (n % 180 < 30 ? { ...s, hallerFormaga: false } : s)],
    'den lilla vevar i ryck': [(_v, _s, n) => (n % 60 < 30 ? HALL : STILLA), som],
  };
  for (const [namn, [a, b]] of Object.entries(satt)) {
    const r = await hissa(a, b);
    expect({ namn, uppe: r.uppe }).toEqual({ namn, uppe: true });
    expect(r.tid, namn).toBeLessThan(45);
  }
}, 240000);
test('en ensam hund kommer aldrig upp för isväggen', async () => {
  for (const bara of [0, 1] as const) {
    const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), k = new Kompis(true);
    stall(v, 0, -4, -62, 4.2), stall(v, 1, -6, -62, 4.2);
    for (let n = 0; n < 40 / INST.steg; n++) { const s = k.las(v, bara); v.steg(bara ? [STILLA, s] : [s, STILLA]); }
    expect({ bara, z: v.hundar[bara].z > -73.5, y: v.hundar[bara].y < 6 }).toEqual({ bara, z: true, y: true });
  }
  // Står den stora redan vid veven går det inte heller: den är för stor för den, och ingen håller i repet.
  const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), [x, y, z] = D.vev;
  stall(v, 1, x, z + 0.3, y), stall(v, 0, -4, -62, 4.2);
  for (let n = 0; n < 120; n++) v.steg([STILLA, { ...HALL, formaga: n % 30 ? 0 : 1 }]);
  expect(f(v).vinsch.hakad).toBe(false);
});
test('spärrhaken håller: den som hänger sjunker aldrig när den lilla släpper veven', async () => {
  let still = 0, lagst = 99, y0 = 0;
  await hissa((v, s) => {
    const h = v.hundar[1], w = f(v).vinsch;
    // Tre sekunders paus mitt på vägen upp.
    if (w.lage !== 'hanger' || h.y < 6.2 || still > 3) return s;
    if (!still) y0 = w.langd;
    still += INST.steg;
    lagst = Math.min(lagst, y0 - w.langd);
    return STILLA;
  }, () => HALL);
  expect(still).toBeGreaterThan(3);
  // Repet blir inte längre. En liten bit till hinner veven gå innan den står still.
  expect(lagst).toBeGreaterThanOrEqual(0);
});
test('en smäll i isen kostar en halv meter, och efter två går spetsen av', async () => {
  const S = INST.fjall.vinsch;
  let fore = 0, varst = 0, sedan = 9;
  const r = await hissa(() => HALL, () => HALL, 60, (v) => {
    const w = f(v).vinsch, h = v.hundar[1];
    if (w.slar > S.vila - INST.steg * 1.5) (fore = h.y), (sedan = 0);
    sedan += INST.steg;
    if (sedan < 1) varst = Math.max(varst, fore - h.y);
  });
  expect(antal(r.hande, 'slag')).toBeGreaterThan(1);
  expect(antal(r.hande, 'spets')).toBeGreaterThan(0);
  expect(varst).toBeGreaterThan(0.2);
  expect(varst).toBeLessThan(0.8);
  // Spetsen ger sig, men tungan sitter kvar.
  for (const q of r.w.tungor) expect(q.av).toBeLessThanOrEqual(S.hogst);
});
test('ramlar den lilla ner från hyllan glider den stora mjukt ner till marken, även om den håller i sig, och de kan börja om', async () => {
  let borta = false, nere = false, brant = 0;
  const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), k = [new Kompis(true), new Kompis(true)], w = f(v).vinsch, h = v.hundar[1];
  stall(v, 0, -4, -62, 4.2), stall(v, 1, -6, -62, 4.2);
  for (let n = 0; n < 70 / INST.steg && !w.klar(); n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)], fore = h.y;
    if (!borta && w.lage === 'hanger' && h.y > 6) (borta = true), stall(v, 0, 3, -66, 0.1);
    if (borta && !nere) s[1] = HALL;
    v.steg([s[0], s[1]]);
    if (h.ombord === 'repet') brant = Math.max(brant, (fore - h.y) / INST.steg);
    nere ||= borta && h.paMarken && h.y < 0.3;
  }
  expect({ borta, nere, uppe: w.klar() }).toEqual({ borta: true, nere: true, uppe: true });
  // Aldrig ett fritt fall så länge den hänger i repet.
  expect(brant).toBeLessThan(5);
});
test('vinschen är i vägen på riktigt, och hyllan är lätt att gå på runt om', async () => {
  const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), h = v.hundar[0], [tx, , tz] = D.trumma, [vx, vy, vz] = D.vev;
  // Rakt mot det stora hjulet: där tar det stopp.
  stall(v, 0, tx, vz + 1.2, vy), stall(v, 1, -6, -62, 4.2);
  for (let n = 0; n < 60; n++) v.steg([{ ...STILLA, z: -1 }, STILLA]);
  expect(h.z).toBeGreaterThan(tz);
  // Från platsen där den lilla landar till veven kommer man utan att hoppa.
  stall(v, 0, D.hylla[0] + 0.9, vz + 0.65, vy);
  const k = new Kompis(true);
  let tid = 0;
  for (; tid < 5 && h.ombord !== 'vinschen'; tid += INST.steg) { stall(v, 1, -6.2, -69.6, 4), v.steg([k.las(v, 0), { ...STILLA, hallerFormaga: true, formaga: tid ? 0 : 1 }]); }
  expect({ framme: h.ombord, nara: Math.hypot(h.x - vx, h.z - vz) < 1 }).toEqual({ framme: 'vinschen', nara: true });
  expect(tid).toBeLessThan(4);
});
/** Den som trycker och släpper: nere i `nere` steg av `per`. */
const tapp = (per: number, nere: number) => (n: number): Styrning => ({ ...STILLA, hallerFormaga: n % per < nere, formaga: n % per === 0 ? 1 : 0 });
test.each<[namn: string, vem: 0 | 1, gor: (n: number) => Styrning]>([
  ['den stora bara håller och aldrig svänger ut', 1, () => HALL], ['den stora trycker en gång i sekunden', 1, tapp(60, 12)], ['den stora släpper ibland', 1, (n) => ({ ...HALL, hallerFormaga: n % 90 < 70 })],
  ['den lilla trycker en gång i sekunden', 0, tapp(60, 15)], ['båda bara håller', 0, () => HALL],
])('hur de än gör kommer den stora förbi båda istungorna, och det ser aldrig ut som att det har hängt sig: %s', async (_namn, vem, gor) => {
  const v = await skapa(vidSkal(0, ['snobron', 'slungan', 'kulan'])), k = [new Kompis(true), new Kompis(true)], w = f(v).vinsch, vid = w.tungor.map(() => 0);
  stall(v, 0, -4, -62, 4.2), stall(v, 1, -6, -62, 4.2);
  // Det längsta uppehållet utan att något rör sig, knakar eller låter medan den stora hänger.
  let tyst = 0, mest = 0, hojd = 0;
  for (let n = 0; n < 60 / INST.steg && !w.klar(); n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)], h = v.hundar[1], hanger = h.ombord === 'repet' && w.lage === 'hanger';
    if (v.hundar[vem].ombord === (vem ? 'repet' : 'vinschen')) s[vem] = gor(n);
    const nasta = w.tungor.findIndex((q) => !q.forbi);
    if (hanger && nasta >= 0) vid[nasta] += INST.steg;
    v.steg([s[0], s[1]]);
    const hande = v.handelser.splice(0).some((e) => e.typ.startsWith('fjall:')) || Math.abs(h.y - hojd) > 0.05;
    if (hande) hojd = h.y;
    mest = Math.max(mest, (tyst = hanger && !hande ? tyst + INST.steg : 0));
  }
  expect(w.klar()).toBe(true);
  for (const t of vid) expect(t).toBeLessThan(14);
  expect(mest).toBeLessThan(1.6);
});
