import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Bana } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import type { Fabriken } from '../src/regler/fabriken';
import type { Fjallet } from '../src/regler/fjallet';
import type { Havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import { kontoret as iKontoret } from '../src/regler/kontoret';
import { iOknen } from '../src/regler/oknen';
import type { Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { godisfabriken } from '../src/varldar/godisfabriken';
import { kontoret } from '../src/varldar/kontoret';
import { korallrevet } from '../src/varldar/korallrevet';
import { norrskensfjallet } from '../src/varldar/norrskensfjallet';
import { oken } from '../src/varldar/oknen';
import { spelare } from './spela';

/** Ett ställe med en dubbelträff: när den gäller, vad hunden `i` ska trycka på, när stället är klart, och tecknet på belöningen. */
interface Stalle { bana: Bana; moment: string; nu: (v: Varld) => boolean; hopp?: (v: Varld, i: 0 | 1) => boolean; klar: (v: Varld) => boolean; belont: (v: Varld, typer: Set<string>) => boolean; losta?: string[] }
const jakten = (v: Varld) => iDjungeln(v).jakt, haj = (v: Varld) => (v.egna as Havet).hajen!, kanan = (v: Varld) => (v.egna as Fabriken).kanan, lavin = (v: Varld) => (v.egna as Fjallet).lavin, ritt = (v: Varld) => iOknen(v).oasritt, katt = (v: Varld) => iKontoret(v).katt;
const porten = (v: Varld) => { const L = lavin(v), k = L.d.hinder.findIndex((q, n) => q.typ === 'port' && !L.tagna[n]); return k < 0 ? 99 : Math.min(L.kvar(0, k), L.kvar(1, k)); };
let djupast = 0, hogst = 0;
const STALLEN: Record<string, Stalle> = {
  tyrannosaurien: {
    bana: djungeln, moment: 'jakten', losta: djungeln.egna!.pussel!.map((q) => q.id).filter((q) => !['jakten', 'plattan', 'bonorna'].includes(q)),
    nu: (v) => jakten(v).lage === 'springer' && jakten(v).bytet >= 0, hopp: (v, i) => jakten(v).bytet === (v.typer[i].formaga === 'skall' ? 0 : 1),
    klar: (v) => jakten(v).lage === 'framme', belont: (_v, t) => t.has('dino:ramlar'),
  },
  hajen: { bana: korallrevet, moment: 'springan', nu: (v) => haj(v).fas === 'klams', klar: (v) => haj(v).klar, belont: () => djupast > 0.5 },
  chokladvirveln: { bana: godisfabriken, moment: 'kanan', nu: (v) => kanan(v).fas === 'virvlar', klar: (v) => ['flyger', 'klar'].includes(kanan(v).fas), belont: (_v, t) => t.has('fabrik:poff') && !t.has('fabrik:proppen') },
  lavinporten: { bana: norrskensfjallet, moment: 'lavinen', nu: (v) => lavin(v).lage === 'springer' && porten(v) < 14, klar: (v) => lavin(v).lage === 'framme', belont: () => djupast > 3 },
  kamelen: { bana: oken, moment: 'oasritten', nu: (v) => ritt(v).lage === 'rider', klar: (v) => ritt(v).lage === 'framme', belont: () => hogst > INST.oken.oasritt.hopp[1] * 1.5 },
  kronan: { bana: kontoret, moment: 'katten', losta: kontoret.egna!.pussel!.filter((q) => q.id !== 'katten').map((q) => q.id), nu: (v) => katt(v).laser.lage === 'yr', klar: (v) => katt(v).laser.klar, belont: (v) => katt(v).laser.klar },
};

/** Spelar stället. `sen` är hur många sekunder efter blänkets topp spelaren trycker, och `dator` hunden som datorn har, om någon. */
async function spela(q: Stalle, dator: 0 | 1 | null, sen: number, isar = 0, sekunder = 150) {
  const { skapa, vidSkal, skalFore } = spelare(q.bana), v = await skapa(vidSkal(skalFore(q.moment), q.losta)), k = [0, 1].map((i) => new Kompis(i !== dator));
  v.auto[0] = dator === 0;
  v.auto[1] = dator === 1;
  const typer = new Set<string>(), tryck: number[][] = [[], []];
  let dubbla = 0, blank = 0, n = 0, forr = 0;
  djupast = hogst = 0;
  for (; n * INST.steg < sekunder && !q.klar(v); n++) {
    const t = n * INST.steg, nu = q.nu(v);
    const s = ([0, 1] as const).map((i): Styrning => {
      const a = k[i].las(v, i);
      if (i === dator || !nu) return a;
      const nar = tryck[i][0] <= t && !!tryck[i].shift(), hoppar = !!q.hopp?.(v, i);
      return { ...a, formaga: +(nar && !hoppar), hopp: hoppar ? +nar : q.moment === 'jakten' ? 0 : a.hopp };
    });
    v.handelser.length = 0;
    v.steg([s[0], s[1]]);
    for (const h of v.handelser) {
      typer.add(h.typ);
      if (h.typ === 'dubbel') dubbla++;
      if (h.typ === 'glimt') blank++, tryck[0].push(t + INST.dubbel.syns + sen), tryck[1].push(t + INST.dubbel.syns + sen + isar);
    }
    if (q.moment === 'springan') (djupast = Math.max(djupast, nu ? haj(v).z - forr : 0)), (forr = nu ? Math.min(forr || 99, haj(v).z) : 0);
    if (q.moment === 'lavinen') (djupast = Math.max(djupast, lavin(v).lage === 'springer' ? lavin(v).avst - forr : 0)), (forr = lavin(v).lage === 'springer' ? Math.min(forr || 99, lavin(v).avst) : 0);
    if (q.moment === 'oasritten') hogst = Math.max(hogst, ritt(v).y);
  }
  return { v, dubbla, blank, typer, tid: n * INST.steg, klar: q.klar(v), belont: q.belont(v, typer) };
}

describe.each(Object.entries(STALLEN))('dubbelträffen: %s', (_namn, q) => {
  test.each([[0, 0.05], [1, 0.05], [0, -0.1], [1, 0.12]] as const)('datorn är hund %i och spelaren trycker %f s från blänket', async (dator, sen) => {
    const r = await spela(q, dator, sen);
    expect(r.blank).toBeGreaterThan(0);
    expect(r.dubbla).toBeGreaterThan(0);
    expect(r.belont).toBe(true);
    expect(r.klar).toBe(true);
  });
  test.each([[null, 0.1, 0.06], [null, -0.15, -0.08]] as const)('två spelare som trycker nästan samtidigt', async (dator, sen, isar) => {
    const r = await spela(q, dator, sen, isar);
    expect(r.dubbla).toBeGreaterThan(0);
    expect(r.klar).toBe(true);
  });
  test('två datorhundar får aldrig någon, och kommer fram ändå', async () => {
    const { skapa, vidSkal, skalFore } = spelare(q.bana), v = await skapa(vidSkal(skalFore(q.moment), q.losta)), k = [new Kompis(true), new Kompis(true)];
    let dubbla = 0;
    for (let n = 0; n * INST.steg < 120 && !q.klar(v); n++) (v.handelser.length = 0), v.steg([k[0].las(v, 0), k[1].las(v, 1)]), (dubbla += v.handelser.filter((h) => h.typ === 'dubbel').length);
    expect(dubbla).toBe(0);
    expect(q.klar(v)).toBe(true);
  });
});
