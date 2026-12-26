import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { norrskensfjallet as bana, FJALL, HOJD, SKALNR } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

/** Den som alltid trycker lika sent. Hjälpen ska växa tills det räcker även för den. */
const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet;
const FORE = lostaFore(bana, 1);

async function sen(skal: number, losta: string[], platser: [P: readonly [number, number, number], S: readonly [number, number, number]], vem: 'skall' | 'klibb', sekunder: number, klar: (v: Varld) => boolean) {
  const v = await skapa(vidSkal(skal, losta)), k = [new Kompis(true), new Kompis(true)], i = v.med(vem), ko: Styrning[] = [], n = Math.round(sekunder / INST.steg);
  platser.forEach(([x, z, y], nr) => stall(v, v.med(nr ? 'klibb' : 'skall'), x, z, y));
  for (let t = 0; t < 90; t += INST.steg) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    ko.push(s[i]);
    const da = ko.length > n ? ko.shift()! : STILLA;
    s[i] = { ...s[i], formaga: da.formaga, hallerFormaga: da.hallerFormaga };
    v.steg(s);
    if (klar(v)) return t;
  }
  return 99;
}

test.each([0.8, 1.2, 1.6])('isblocket: den lilla som alltid skäller %s s för sent får ändå stopp på det', async (s) => {
  expect(await sen(1, [...FORE, 'proppen'], [[2, -100, HOJD.T], [-3, -100, HOJD.T]], 'skall', s, (v) => f(v).isen.block.find((q) => q.d.id === 'stoppet')!.klar)).toBeLessThan(75);
}, 240000);

test.each([0.45, 0.8])('isväggen: den som vevar %s s för sent får ändå upp vännen', async (s) => {
  const [x, y, z] = FJALL.vinsch.vev;
  expect(await sen(0, ['kulan', 'snobron', 'slungan', 'snobollen'], [[x, z, y], [-2, -66, HOJD.A]], 'skall', s, (v) => f(v).vinsch.klar())).toBeLessThan(75);
}, 240000);

/** Skålen före, vad som är löst sedan dess och hur många sekunder det får ta. */
const SENA: [id: string, skal: number, losta: string[], langst: number][] = [
  ['snokanonen', SKALNR.blasten, [], 70], ['gondolen', SKALNR.bjornen, [], 60], ['lavinen', SKALNR.kronet, ['vallen'], 170], ['liften', SKALNR.dalen, [], 80],
];
test.each(SENA.flatMap((q) => ([0, 1] as const).map((i) => [...q, i] as const)))('%s: den som alltid trycker 1,4 s för sent kommer ändå fram (från skål %i, %j, inom %i s, hund %i)', async (id, nr, losta, langst, i) => {
  const v = await skapa(vidSkal(nr, [...lostaFore(bana, nr), ...losta])), k = [new Kompis(true), new Kompis(true)], ko: Styrning[] = [], n = Math.round(1.4 / INST.steg), m = bana.moment.find((q) => q.id === id)!;
  let t = 0;
  for (; t < langst && !m.klar(v); t += INST.steg) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    ko.push(s[i]);
    const da = ko.length > n ? ko.shift()! : STILLA;
    s[i] = { ...s[i], formaga: da.formaga, hallerFormaga: da.hallerFormaga, hopp: da.hopp };
    v.steg(s);
  }
  expect({ id, i, klar: m.klar(v), moment: m.klar(v) ? id : v.moment()?.id }).toEqual({ id, i, klar: true, moment: id });
}, 240000);
test('står vännen precis där man landar efter blocket i sprickan kommer datorns hund ändå över', async () => {
  // Förut backade den undan för vännen, tillbaka över gränsen där momentet är klart, och hoppade fram igen. Så höll den på i över tio sekunder.
  for (const i of [0, 1] as const) for (const x of [-0.6, 0, 0.6]) {
    const v = await skapa(vidSkal(SKALNR.vaggen, [...lostaFore(bana, SKALNR.vaggen), 'proppen', 'stoppet', 'kroken'])), k = new Kompis(), o = i ? 0 : 1;
    v.ensam = o;
    stall(v, o, 0, -127.2, HOJD.R2);
    stall(v, i, x, -119.4, HOJD.R2);
    let n = 0;
    for (; n < 900 && !(v.hundar[i].z < -126.8 && v.hundar[i].y > HOJD.R2 - 0.2); n++) v.steg(i ? [STILLA, k.las(v, 1)] : [k.las(v, 0), STILLA]);
    expect({ i, x, sekunder: n * INST.steg < 6 }).toEqual({ i, x, sekunder: true });
  }
});
test('har isblocket åkt för långt går datorns Echo undan, och den som bara trycker mot sidan hindrar det inte från att glida hem', async () => {
  const FORE_ = [...lostaFore(bana, SKALNR.vaggen), 'proppen', 'stoppet', 'kroken', 'blank1', 'blank2'], y = HOJD.R2;
  // Förut knuffade datorns Echo vidare på sitt block där det tog stopp, och då stod det kvar mitt i vägen så länge spelaren väntade.
  const v = await skapa(vidSkal(SKALNR.vaggen, FORE_)), l = f(v).isen.hitta('lilla'), k = new Kompis();
  v.ensam = 1;
  stall(v, 1, -9.3, l.z + 0.3, y);
  stall(v, 0, 9, l.z + 0.2, y);
  let mest = 0;
  for (let n = 0, borta = 0; n < 40 / INST.steg; n++) {
    v.steg([k.las(v, 0), STILLA]);
    borta = l.x < l.d.mal.x - l.d.mal.nog ? borta + INST.steg : 0;
    mest = Math.max(mest, borta);
  }
  expect(mest).toBeGreaterThan(0);
  // Det börjar glida hem direkt, annars står vännen och väntar.
  expect(mest).toBeLessThan(2.5);
  // En spelare som trycker mot blockets sida, där det inte finns någon ränna.
  const w = await skapa(vidSkal(SKALNR.vaggen, FORE_)), q = f(w).isen.hitta('lilla');
  q.x = -2.6;
  stall(w, 1, -9.3, q.z + 3, y);
  stall(w, 0, -2.6, q.z + 1.6, y);
  let n = 0;
  for (; n < 900 && Math.abs(q.x - q.d.x) > 0.3; n++) w.steg([{ ...STILLA, z: -1 }, STILLA]);
  expect(n).toBeLessThan(900);
});
