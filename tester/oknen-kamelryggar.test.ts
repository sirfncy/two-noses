import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { lasSparat } from '../src/spelskarm/sparning';
import { GLODEN, OKEN, oken } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

declare const process: { env: Record<string, string | undefined> };
/** Kamelryggarna: skallet får vännens nästa kamel att stanna, tygeln får vännens nästa att backa, och hundarna hoppar från rygg till rygg medan de går. */
const { skapa, vidSkal, skalFore } = spelare(oken), DT = INST.steg, SKAL = skalFore('kamelryggar');
type Par = [Styrning, Styrning];
async function framme() {
  const v = await skapa(vidSkal(SKAL, lostaFore(oken, SKAL))), T = iOknen(v).ryggar;
  v.steg([STILLA, STILLA]);
  return { v, T, L: v.med('skall') as 0 | 1, K: v.med('klibb') as 0 | 1 };
}
/** Båda sitter på sin första kamel och karavanen har börjat gå. */
async function uppe() {
  const q = await framme(), k = [new Kompis(true), new Kompis(true)];
  kor(q.v, 12, () => [k[0].las(q.v, 0), k[1].las(q.v, 1)], () => q.T.lage === 'gar');
  expect(q.T.lage).toBe('gar');
  kor(q.v, 0.6, stilla);
  return q;
}
const kor = (v: Varld, sek: number, styr: () => Par, till?: () => boolean) => { let t = 0; for (; t < sek && !till?.(); t += DT) { const s = styr(); v.handelser.length = 0; v.steg(s); } return t; };
const stilla = (): Par => [STILLA, STILLA];
const trycker = (i: 0 | 1): Par => { const s: Par = [STILLA, STILLA]; s[i] = { ...STILLA, formaga: 1 }; return s; };
const raknare = (v: Varld) => { let n = 0; return { sett: () => { n += v.handelser.filter((h) => h.typ === 'oken:brann').length; }, get antal() { return n; } }; };

/** En människa vid spaken. Den håller spaken mot nästa kamel medan den väntar, trycker när den ser att vännen behöver det och hoppar när kamelen har kommit intill. Allt kommer lite sent och lite snett. */
function manniska(fro: number, tanker: number, fel: number, sent: number) {
  let q = fro * 7919 + 13;
  const s = () => (q = (q * 48271) % 2147483647) / 2147483647, n = () => s() + s() + s() - 1.5, ko: Styrning[] = [], ledare = new Kompis(true);
  let ser = -1, trycker_ = -1, sikt = 0, uppe_ = false, luft = false;
  const vill = (v: Varld, i: 0 | 1): Styrning => {
    const T = iOknen(v).ryggar, h = v.hundar[i];
    if (T.lage === 'vantar') return ledare.las(v, i);
    if (T.lage !== 'gar' || T.stod[i] >= T.antal) return { ...STILLA, formaga: +(T.lage === 'gar' && v.stegNr % 60 === 0) };
    const fram = T.kamel(i, T.stod[i] + 1), dx = fram.x - h.x, dz = fram.z - h.z, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + sikt, mot = { ...STILLA, x: Math.sin(a), z: Math.cos(a) };
    if (T.ritt.pa[i] === null) { luft = true; ser = tanker * (0.5 + s() * 0.8) + 0.15; return uppe_ ? { ...mot, x: mot.x * Math.min(1, l), z: mot.z * Math.min(1, l) } : STILLA; }
    if (luft) uppe_ = luft = false;
    // Knappen till vännen.
    if (!T.ska(i)) trycker_ = tanker * (0.5 + s());
    else if ((trycker_ -= DT) <= 0) { trycker_ = 0.7 + tanker * s(); return { ...mot, formaga: 1 }; }
    // Och hoppet, när den ser att kamelen är intill.
    if (!T.nara(i)) { ser = tanker * (0.5 + s() * 0.8); sikt = n() * fel; return mot; }
    if ((ser -= DT) > 0) return mot;
    (ser = 9), (uppe_ = true);
    return { ...mot, hopp: 1 };
  };
  return (v: Varld, i: 0 | 1): Styrning => { ko.push(vill(v, i)); return ko.length > sent / DT ? ko.shift()! : STILLA; };
}

test('två datorhundar rider hela vägen utan att bränna tassarna, och inget rycker till', async () => {
  const { v, T } = await framme(), k = [new Kompis(true), new Kompis(true)], brann = raknare(v), forr = T.djur.map((q) => [q.x, q.z]);
  let ryck = 0, isar = 0;
  const tid = kor(v, 40, () => {
    brann.sett();
    T.djur.forEach((q, n) => { ryck = Math.max(ryck, Math.hypot(q.x - forr[n][0], q.z - forr[n][1])); forr[n] = [q.x, q.z]; });
    isar = Math.max(isar, Math.abs(T.stod[0] - T.stod[1]));
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => v.moment()?.id !== 'kamelryggar');
  expect(T.klar).toBe(true);
  expect(tid).toBeLessThan(24);
  expect(brann.antal).toBe(0);
  expect(ryck).toBeLessThan(0.15);
  expect(isar).toBeLessThanOrEqual(1);
  // Den vita lägger sig i oasen, på mark som är sval, precis där nästa ritt börjar. Då hoppar de av själva.
  let [sist, sno] = [[0, 0], 0];
  kor(v, 4, stilla, () => { if (T.har) (sist = [T.vita.x, T.vita.z]), (sno = T.vita.vinkel); return !T.har; });
  const { kropp } = iOknen(v).oasritt;
  expect(Math.hypot(sist[0] - kropp.x, sist[1] - kropp.z)).toBeLessThan(0.16);
  expect(Math.abs(Math.sin(sno - kropp.vinkel))).toBeLessThan(0.03);
  kor(v, 1, stilla);
  expect(T.ritt.pa).toEqual([null, null]);
  expect(v.hundar[0].z).toBeLessThan(GLODEN.z1);
  for (const h of v.hundar) expect(iOknen(v).sol.svalt(h.x, h.z)).toBe('mark');
});

test.each([['van', 0.25, 0.1, 0.08, 40], ['ovan', 0.6, 0.35, 0.22, 90], ['mycket ovan', 1, 0.5, 0.32, 160]] as const)('den som är %s kommer fram, i alla kombinationer', async (namn, tanker, fel, sent, hogst) => {
  for (const dator of [null, 0, 1] as const) for (const fro of [1, 2, 3]) {
    const { v, T } = await framme(), m = [manniska(fro, tanker, fel, sent), manniska(fro + 50, tanker, fel, sent)], ai = new Kompis(), brann = raknare(v);
    for (const i of [0, 1] as const) v.auto[i] = dator === i;
    if (dator !== null) v.ensam = dator ? 0 : 1;
    const tid = kor(v, hogst, () => { brann.sett(); return ([0, 1] as const).map((i) => (i === dator ? ai.las(v, i) : m[i](v, i))) as Par; }, () => T.klar);
    if (process.env.VISA) console.log(namn, dator, fro, tid.toFixed(1), 'brände sig', brann.antal, T.missar.map((q) => q.toFixed(1)).join(' '));
    expect([dator, fro, T.klar, tid < hogst]).toEqual([dator, fro, true, true]);
  }
}, 120000);

test('ingen kommer vidare utan sin vän', async () => {
  const { v, T, L, K } = await uppe();
  for (const i of [L, K]) {
    // Den som bara trycker själv får aldrig sin egen kamel att komma.
    kor(v, 5, () => (v.stegNr % 20 ? stilla() : trycker(i)));
    expect(T.nara(i)).toBe(false);
  }
  // Ett hopp mot den som är för långt bort slutar i sanden, och sedan på samma kamel igen.
  kor(v, 6, stilla, () => !T.kallad[0] && !T.kallad[1]);
  const { stod } = T, forr = [...stod], brann = raknare(v);
  kor(v, 3, () => { brann.sett(); const s: Par = [STILLA, STILLA], fram = T.kamel(L, stod[L] + 1), h = v.hundar[L], l = Math.hypot(fram.x - h.x, fram.z - h.z); s[L] = { ...STILLA, x: (fram.x - h.x) / l, z: (fram.z - h.z) / l, hopp: +(T.ritt.pa[L] !== null && brann.antal === 0 && v.stegNr % 50 === 0) }; return s; });
  expect(brann.antal).toBe(1);
  expect([...stod]).toEqual(forr);
  expect(T.ritt.pa[L]).not.toBeNull();
});

test('skallet hjälper den stora och tygeln den lilla, och ingen kommer mer än ett steg före', async () => {
  const { v, T, L, K } = await uppe();
  kor(v, DT * 1.5, () => trycker(L));
  expect([T.kallad[K], T.kallad[L]]).toEqual([true, false]);
  kor(v, DT * 1.5, () => trycker(K));
  expect(T.kallad[L]).toBe(true);
  expect(kor(v, 3, stilla, () => T.nara(L) && T.nara(K))).toBeLessThan(2);
  // Den står kvar en stund och går sedan vidare igen, och för varje gång väntar den lite längre.
  const star = (i: 0 | 1) => { kor(v, 12, stilla, () => !T.kallad[i] && !T.nara(i)); kor(v, 1, stilla); kor(v, 5, () => (v.stegNr % 10 ? stilla() : trycker(i ? 0 : 1)), () => T.nara(i)); return kor(v, 8, stilla, () => !T.kallad[i]); };
  const forst = star(L);
  star(L);
  expect(star(L)).toBeGreaterThan(forst + 0.3);
  // Bara den ena har hoppat: då hjälper inget rop förrän vännen är med.
  stall(v, L, T.kamel(L, 1).x, T.kamel(L, 1).z, 2.4);
  T.ritt.satt(v.hundar[L], L, L === 0 ? 1 : 1);
  kor(v, 0.5, stilla);
  expect(T.stod[L]).toBe(1);
  expect(T.kan(L)).toBe(false);
  expect(T.ska(L)).toBe(true);
});

test('den som håller spaken mot nästa kamel medan den väntar ramlar inte av', async () => {
  const { v, T } = await uppe(), brann = raknare(v);
  kor(v, 8, () => { brann.sett(); return ([0, 1] as const).map((i) => { const f = T.kamel(i, 1), h = v.hundar[i], l = Math.hypot(f.x - h.x, f.z - h.z); return { ...STILLA, x: (f.x - h.x) / l, z: (f.z - h.z) / l }; }) as Par; });
  expect(brann.antal).toBe(0);
  expect(T.ritt.pa.every(Boolean)).toBe(true);
});

test('till den vita måste de ropa och dra på en gång', async () => {
  const { v, T, L, K } = await uppe();
  for (const i of [L, K]) for (let n = 1; n < T.antal; n++) { const q = T.kamel(i, n); T.stod[i] = n; Object.assign(q, { z: OKEN.ryggar.z - 8 - n * 6 }); }
  T.vita.z = T.kamel(0, T.antal - 1).z - 6;
  for (const i of [L, K]) { const q = T.kamel(i, T.antal - 1); stall(v, i, q.x, q.z, 2.4); T.ritt.satt(v.hundar[i], i, T.djur.indexOf(q)); }
  kor(v, 0.5, stilla);
  expect(T.tillsammans).toBe(true);
  // Var för sig händer inget.
  kor(v, DT * 1.5, () => trycker(L));
  kor(v, 1.4, stilla);
  kor(v, DT * 1.5, () => trycker(K));
  expect(T.kallad).toEqual([false, false]);
  kor(v, 1.6, stilla);
  let dubbel = 0;
  v.auto[0] = v.auto[1] = false;
  kor(v, DT * 0.5, () => [{ ...STILLA, formaga: 1 }, { ...STILLA, formaga: 1 }]);
  dubbel += v.handelser.filter((h) => h.typ === 'dubbel').length;
  expect(T.kallad).toEqual([true, true]);
  expect(dubbel).toBe(1);
  expect(kor(v, 4, stilla, () => T.nara(0) && T.nara(1))).toBeLessThan(2.5);
});

test('gamla sparningar hamnar rätt, och den som är förbi ser karavanen i oasen', async () => {
  const gammal = (skal: number, losta: string[]) => lasSparat(JSON.stringify({ v: 2, bana: 'oken', skal, losta, godis: [], ben: [], klar: false }))!.skal;
  expect(gammal(1, ['solporten'])).toBe(1);
  expect(gammal(2, ['solporten', 'grottan'])).toBe(2);
  expect(gammal(3, ['solporten', 'grottan', 'ormen'])).toBe(4);
  expect(gammal(4, ['solporten', 'grottan', 'ormen', 'vakterna', 'solsalen', 'timglaset'])).toBe(5);
  const nya = (skal: number) => gammal(skal, lostaFore(oken, skal));
  expect([0, 1, 2, 3, 4, 5, 6].map(nya)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  const v = await skapa(vidSkal(SKAL + 1, lostaFore(oken, SKAL + 1))), T = iOknen(v).ryggar;
  expect(T.klar).toBe(true);
  // Den vita är samma kamel som sedan bär dem genom oasen.
  const { kropp, borta } = iOknen(v).oasritt;
  expect([borta, T.har]).toEqual([false, false]);
  expect(Math.hypot(kropp.x - OKEN.ryggar.slut[0], kropp.z - OKEN.ryggar.slut[1])).toBeLessThan(0.1);
});

test('datorns hund hittar upp på sin kamel var den än står när karavanen väntar', async () => {
  const { slut } = OKEN.ryggar;
  for (const i of [0, 1] as const) for (const x of [-5.4, -3.9, -2.9, -1.4, 0, 1.4, 2.9, 3.9, 5.4]) for (const z of [-190.1, -188.6, -187.2, -185.8, -184]) {
    const v = await skapa(vidSkal(SKAL)), T = iOknen(v).ryggar, k = [new Kompis(true), new Kompis(true)], q = (n: 0 | 1) => (T as unknown as { kamel(i: number, n: number): { x: number; z: number } }).kamel(n, 0);
    // Mitt på en kamel kan ingen stå.
    if (([0, 1] as const).some((n) => Math.abs(x - q(n).x) < 1.4 && Math.abs(z - q(n).z) < 1.9)) continue;
    stall(v, i, x, z), stall(v, i ? 0 : 1, 0, -182);
    const uppe = () => !!T.ritt.pa[i], t = kor(v, 14, () => [k[0].las(v, 0), k[1].las(v, 1)], uppe);
    if (!uppe()) expect.fail(`Hund ${i} från ${x}, ${z}: står vid ${v.hundar[i].x.toFixed(1)}, ${v.hundar[i].z.toFixed(1)} efter ${t.toFixed(0)} s`);
    expect(v.hundar[i].z).toBeGreaterThan(slut[1]);
  }
});
