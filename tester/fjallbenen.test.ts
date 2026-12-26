import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, alla = bana.moment.map((m) => m.id);
/** Alla platser på marken där någon av hundarna har gått under en hel omgång. */
type Spar = { i: 0 | 1; x: number; y: number; z: number; fast?: boolean };

// Vännen väntar vid starten, och då får den som hämtar gå längre bort än vad som annars går.
(INST as { isarMax: number }).isarMax = 1e9;
/** Springer till benet från en plats där en hund har gått, runt det som är i vägen, och hoppar vid det. */
function hamta(v: Varld, s: Spar, b: { x: number; y: number; z: number }, tagen: () => boolean, rakt = false) {
  const { i } = s, h = v.hundar[i];
  stall(v, i ? 0 : 1, bana.start[0], bana.start[2], bana.start[1]);
  stall(v, i, s.x, s.z, s.y);
  let vag: [number, number, number][] = [], still = 0;
  for (let n = 0; n < 7 / INST.steg && !tagen(); n++) {
    still = Math.hypot(h.vx, h.vz) < 0.5 ? still + 1 : 0;
    if (rakt) vag = [];
    else if (n === 0 || !vag.length || still % 40 === 39) vag = v.omvag(i, b, true) ?? [];
    while (vag.length && Math.hypot(vag[0][0] - h.x, vag[0][1] - h.z) < 0.5) vag.shift();
    const till = vag[0] ?? [b.x, b.z], nara = Math.hypot(b.x - h.x, b.z - h.z) < 2.4, a: Styrning = { ...mot(v, i, till[0], till[1]), hopp: n % 30 === 0 && (nara ? b.y > h.y + 1.4 : (vag[0]?.[2] ?? h.y) > h.y + 0.35 || still > 20) ? 1 : 0 };
    v.steg(i ? [STILLA, a] : [a, STILLA]);
    if (h.bubbla) return;
  }
}
/** Åker släden en gång. Den stora styr mot nästa ben, och den lilla skäller fram ramperna. */
async function slade() {
  const v = await skapa(vidSkal(SKALNR.dalen, ['vallen', 'lavinen', 'liften'])), q = f(v).slade, k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, -1.4, -817, HOJD.S), stall(v, 1, 1.4, -817, HOJD.S);
  for (let n = 0; n < 70 / INST.steg && q.lage !== 'framme'; n++) {
    const s = ([0, 1] as const).map((i) => k[i].las(v, i)), nasta = bana.godis.filter((b, m) => b.scen === 3 && !v.godis.has(m) && b.z < q.z + 0.5 && b.z > FJALL.slade.hopp.fran[2]).sort((a, b) => b.z - a.z)[0], stor = v.med('klibb');
    if (q.lage === 'aker' && nasta) s[stor] = { ...s[stor], x: Math.max(-1, Math.min(1, (nasta.x - q.x) * 0.9 - (q as unknown as { sida: number }).sida * 0.12)) };
    v.steg([s[0], s[1]]);
  }
  return v;
}
/** Springer utför före lavinen två gånger, och var och en styr mot de ben som finns kvar. */
async function lavinen(varv: number) {
  const v = await skapa(vidSkal(SKALNR.kronet, [...lostaFore(bana, SKALNR.kronet), 'vallen'])), q = f(v).lavin, k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 90 / INST.steg && q.lage !== 'framme'; n++) {
    const s = ([0, 1] as const).map((i) => k[i].las(v, i));
    if (q.lage === 'springer') for (const i of [0, 1] as const) {
      const nasta = bana.godis.filter((b, m) => !v.godis.has(m) && b.z < q.hundZ(i) + 0.3 && b.z > q.hundZ(i) - 9 && b.z > q.d.mur).sort((a, b) => b.z - a.z)[0];
      if (nasta && (n + i + varv) >= 0 && (nasta.x < 0) === (q.sida[i] < q.sida[1 - i])) s[i] = { ...s[i], x: Math.max(-1, Math.min(1, (q.sida[i] - nasta.x) * 2)) };
    }
    v.steg([s[0], s[1]]);
  }
  return v;
}
test('alla 85 små ben och 3 stora går att ta', async () => {
  const spar: Spar[] = [], r = await spela({ extra: true, varje: (v) => { if (v.stegNr % 20 === 0) v.hundar.forEach((h, i) => h.paMarken && !h.ombord && !h.bubbla && spar.push({ i: i as 0 | 1, x: h.x, y: h.y, z: h.z })); } });
  // Ner i groparna ramlar man, och därifrån går det en backe upp. Isbacken går att hoppa upp på i två steg.
  for (const [x, y, z] of [[2, 0, -20], [-3, 0, -31], [6, 12.4, -240], [-6, 12.4, -240], [6, 4, -44.4], [8, 5.1, -44.4]]) for (const i of [0, 1] as const) spar.push({ i, x, y, z, fast: true });
  const smatt = new Set(r.v.godis), kvar: string[] = [];
  (await slade()).godis.forEach((n) => smatt.add(n));
  (await lavinen(0)).godis.forEach((n) => smatt.add(n));
  const v = [0, 1, 2, 3].map(() => null as Varld | null);
  for (const [n, b] of bana.godis.entries()) {
    if (smatt.has(n)) continue;
    const w = (v[b.scen] ??= await skapa(vidSkal(b.scen, alla)));
    w.auto[0] = w.auto[1] = false;
    const nara = spar.filter((s) => Math.abs(s.z - b.z) < 16).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z, (p.y - b.y) * 2) - Math.hypot(q.x - b.x, q.z - b.z, (q.y - b.y) * 2));
    // Den stora först, för den hoppar högst, och sedan den lilla. Först runt det som är i vägen, och annars rakt fram.
    for (const rakt of [false, true]) for (const i of [w.med('klibb'), w.med('skall')]) for (const s of nara.filter((q) => q.i === i).filter((q, k) => q.fast || k % 5 === 0).filter((q, k) => q.fast || k < 8)) if (!w.godis.has(n)) hamta(w, s, b, () => w.godis.has(n), rakt);
    w.godis.forEach((k) => smatt.add(k));
  }
  bana.godis.forEach((b, n) => smatt.has(n) || kvar.push(`${n}: ${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.z.toFixed(1)}`));
  expect([...r.v.ben].sort()).toEqual([0, 1, 2]);
  expect(kvar).toEqual([]);
}, 120000);
