import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { kant } from '../src/regler/kusten';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { storbygget } from '../src/varldar/storbygget';
import { spelare } from './spela';

/** Ankorna ligger där hjullastaren ska tippa sitt andra lass. Echo tutar undan dem, och Kåda tippar medan det är fritt. */
const { skapa, vidSkal } = spelare(storbygget);
const { ankor: A, steg: DT } = INST, sek = (n: number) => Math.round(n / DT);
type Fel = (v: Varld, i: 0 | 1, s: Styrning) => Styrning;
/** Spelar från skålen före hjullastaren. `andra` får ändra vad hundarna gör så snart det sista lasset är framme. */
async function kor(o: { hundar?: [Kompis, Kompis]; andra?: Fel; sekunder?: number; klar?: (v: Varld) => boolean } = {}) {
  const v = await skapa(vidSkal(1, lostaFore(storbygget, 1))), k = o.hundar ?? [new Kompis(true), new Kompis(true)], q = v.maskin('lastaren'), ankor = q.ankor!, hant: { typ: string; tid: number; fritt: boolean }[] = [];
  v.auto[0] = v.auto[1] = !o.hundar;
  let framme = 0, vantade = 0;
  for (let n = 0; n < sek(o.sekunder ?? 90) && !q.klar && !o.klar?.(v); n++) {
    const sista = q.del === 3 && q.framme(), s = ([0, 1] as const).map((i) => { const u = k[i].las(v, i); return sista && o.andra ? o.andra(v, i, u) : u; });
    v.steg([s[0], s[1]]);
    for (const h of v.handelser.splice(0)) hant.push({ typ: h.typ, tid: n * DT, fritt: ankor.fritt });
    if (sista) framme += DT;
    vantade = Math.max(vantade, ankor.vantat);
    for (const d of ankor.djur) {
      // De simmar i bäcken och aldrig uppe på land, och aldrig i högen från det första lasset.
      expect(d.z, `x ${d.x.toFixed(1)}`).toBeLessThan(-108 - kant(storbygget, -108, d.x));
      expect(d.z, `x ${d.x.toFixed(1)}`).toBeGreaterThan(-116 + kant(storbygget, -116, d.x));
      expect(d.x).toBeLessThan(-1);
    }
  }
  return { v, q, ankor, hant, framme, vantade, av: (...typ: string[]) => hant.filter((h) => typ.includes(h.typ)) };
}

test('två lass, och vid det andra ligger ankorna i vägen tills någon tutar', async () => {
  const r = await kor();
  expect(r.av('lass', 'tipp', 'kvackar', 'flaxar').map((h) => h.typ)).toEqual(['lass', 'tipp', 'lass', 'kvackar', 'flaxar', 'tipp']);
  expect({ klar: r.q.klar, missar: r.ankor.missar }).toEqual({ klar: true, missar: 0 });
  // Bron har två lass i sig, och ingen av ankorna låg under något av dem.
  expect(r.av('tipp').every((h) => h.fritt)).toBe(true);
});
test('så länge ankorna ligger där stannar skopan uppe, och knappen är den lillas', async () => {
  let provat = 0;
  const r = await kor({ sekunder: 26, klar: (v) => provat > 120 && v.maskin('lastaren').del === 3, andra: (v, i, s) => {
    const q = v.maskin('lastaren');
    if (i === 0) return { ...s, formaga: 0 };
    if (!q.tutas || !q.redo) return s;
    // Kåda trycker om och om igen, och drar i spaken.
    expect([q.mal().nere, q.nere]).toEqual([false, false]);
    provat++;
    return { ...STILLA, z: provat % 90 > 60 ? 1 : 0, formaga: provat % 30 === 1 ? 1 : 0 };
  } });
  expect(r.av('nekad').length).toBeGreaterThan(2);
  expect({ del: r.q.del, last: r.q.last }).toEqual({ del: 3, last: true });
  expect(r.q.arm).toBeGreaterThan(0.8);
});
test('tippar Kåda för sent kommer de tillbaka, och för varje miss stannar de borta en halv sekund till', async () => {
  const fria: number[] = [];
  let fritt = 0;
  const r = await kor({ sekunder: 60, klar: () => fria.length > 3, andra: (v, i, s) => {
    const a = v.maskin('lastaren').ankor!;
    if (!i) return s;
    if (a.fritt && a.lage === 'undan') fritt += DT;
    else if (fritt) fria.push(fritt), (fritt = 0);
    return STILLA;
  } });
  expect(r.ankor.missar).toBeGreaterThanOrEqual(3);
  fria.slice(0, 4).forEach((t, n) => expect(t).toBeCloseTo(A.tid + A.mer * n, 1));
  // Och sedan går det ändå.
  const { v, q, ankor } = r, k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < sek(12) && !q.klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect({ klar: q.klar, fritt: ankor.fritt }).toEqual({ klar: true, fritt: true });
});
test('trycker Kåda i sista stund kommer de inte tillbaka in under gruset', async () => {
  // Skopan behöver en dryg halv sekund på sig. Han trycker precis innan de skulle ha vänt.
  let nere = 0;
  const r = await kor({ andra: (v, i, s) => {
    const q = v.maskin('lastaren'), a = q.ankor!;
    if (!i) return s;
    if (a.lage !== 'undan' || !a.fritt || a.borta < a.tid - 0.05 || nere++) return STILLA;
    return { ...STILLA, formaga: 1 };
  } });
  expect({ klar: r.q.klar, missar: r.ankor.missar, tryck: nere > 0 }).toEqual({ klar: true, missar: 0, tryck: true });
  expect(r.av('tipp').every((h) => h.fritt)).toBe(true);
});
test('tutar ingen simmar de undan själva, så att ingen väntar i mer än tio sekunder', async () => {
  const r = await kor({ andra: (_, i, s) => (i ? s : { ...s, formaga: 0, hopp: 0 }) });
  expect(r.q.klar).toBe(true);
  expect(r.av('flaxar')).toEqual([]);
  expect(r.vantade).toBeGreaterThan(A.sjalva - 0.1);
  expect(r.framme).toBeLessThan(10);
});
test('den som tutar hela tiden, eller redan på vägen dit, kommer också förbi', async () => {
  let n = 0;
  const r = await kor({ andra: (_, i, s) => (i ? s : { ...s, formaga: n++ % 12 ? 0 : 1 }) });
  expect({ klar: r.q.klar, fritt: r.ankor.fritt }).toEqual({ klar: true, fritt: true });
  const v = r.v, a = r.ankor;
  // Efteråt bryr de sig inte om lastaren längre.
  for (let m = 0; m < sek(6); m++) v.steg([STILLA, STILLA]), expect(a.fritt).toBe(true);
  expect(a.lage).toBe('hemma');
});
test('datorn klarar sin del, vilken hund den än är, och låter spelaren tuta och tippa i lugn och ro', async () => {
  for (const dator of [0, 1] as const) {
    const ai = new Kompis(), jag = new Kompis(true), vill: Styrning[] = [];
    // Spelaren ser och trycker en halv sekund för sent.
    const r = await kor({ hundar: dator ? [jag, ai] : [ai, jag], andra: (_, i, s) => {
      if (i === dator) return s;
      vill.push(s);
      return vill[vill.length - 1 - sek(0.5)] ?? STILLA;
    } });
    expect({ dator, klar: r.q.klar, fritt: r.ankor.fritt }).toEqual({ dator, klar: true, fritt: true });
    expect(r.framme, `datorn är hund ${dator}`).toBeLessThan(8);
    // Datorns hund tutar en gång och väntar, den tjatar inte.
    if (!dator) expect(r.av('tuta').length).toBeLessThan(3);
  }
});
test('i ett sparat spel där bron redan är klar håller de till bredvid den', async () => {
  const v = await skapa(vidSkal(2, lostaFore(storbygget, 2))), a = v.maskin('lastaren').ankor!;
  expect(v.maskin('lastaren').klar).toBe(true);
  for (let n = 0; n < sek(8); n++) v.steg([STILLA, STILLA]), expect([a.lage, a.fritt]).toEqual(['hemma', true]);
});
