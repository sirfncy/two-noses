import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { DJUNGEL, djungeln } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

/** Jakten: hundarna har tagit tuggbenet, och tyrannosaurien är rakt bakom dem. Träden faller och båda måste göra rätt i sista sekunden, annars blir de uppätna och får börja om. */
const { skapa, vidSkal, skalFore } = spelare(djungeln), G = djungeln.godis, N = INST.dino.jakt, JAKTEN_ = DJUNGEL.jakt.trad, FORE = ['melonen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'rexen'];
/** Porten är redan öppen, så jakten börjar när båda går dit. `ivag`: de står där redan. */
async function vidStarten(ivag = false) {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE)), J = iDjungeln(v).jakt;
  if (ivag) [-7, -5.2].forEach((x, n) => stall(v, v.med(n ? 'klibb' : 'skall') as 0 | 1, x, J.d.start + 18));
  return { v, J };
}
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };

test('två som gör rätt springer hela vägen utan att stanna, och ingen väntar', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
  const tid = kor(v, 60, () => [k[0].las(v, 0), k[1].las(v, 1)], () => J.lage === 'framme');
  expect([J.lage, J.missar.reduce((a, b) => a + b, 0)]).toEqual(['framme', 0]);
  expect(tid).toBeLessThan(40);
  expect(tid).toBeGreaterThan(25);
  // De står på andra sidan stammen, på marken, och kan gå vidare men inte tillbaka.
  kor(v, 1, () => [STILLA, STILLA]);
  expect(v.hundar.every((h) => h.paMarken && !h.ombord && h.z < J.d.trad.at(-1)!.z - 1.5)).toBe(true);
  kor(v, 2, () => [{ ...STILLA, z: 1 }, { ...STILLA, z: 1 }]);
  expect(v.hundar.every((h) => h.z < J.d.trad.at(-1)!.z)).toBe(true);
});

test('hundarna tar tuggbenet, och då blir den rasande och jagar dem på en gång', async () => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R, jakt: J } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)], sett: string[] = [];
  const tid = kor(v, 90, () => { if (sett.at(-1) !== R.lage) sett.push(R.lage); return [k[0].las(v, 0), k[1].las(v, 1)]; }, () => J.lage === 'reser');
  expect([R.drag, J.lage, sett]).toEqual([3, 'reser', ['vaktar', 'bestulen']]);
  expect(tid).toBeLessThan(75);
  // Porten är öppen, och de springer ut genom den till var sitt spår med den bakom sig.
  kor(v, 5, () => [STILLA, STILLA], () => J.lage === 'springer');
  expect(v.hundar.every((h) => h.z < R.d.port - 5)).toBe(true);
  expect(J.rexen[0]).toBeGreaterThan(Math.min(...J.d.spar));
  expect(J.rexen[0]).toBeLessThan(Math.max(...J.d.spar));
  expect(J.rexen[1]).toBeGreaterThan(Math.max(...v.hundar.map((h) => h.z)) + 4);
});

test('den springer rakt bakom dem hela vägen', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
  kor(v, 40, () => {
    if (J.lage === 'springer') for (const h of v.hundar) expect(J.rexen[1] - h.z).toBeGreaterThan(4);
    return [k[0].las(v, 0), k[1].las(v, 1)];
  }, () => J.lage === 'framme');
  expect(J.lage).toBe('framme');
});

test('en miss: de blir uppätna, spottas ut där jakten började och får göra om allt', async () => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)];
  kor(v, 30, () => [k[0].las(v, 0), k[1].las(v, 1)], () => J.nu === 3);
  expect(J.klart.slice(0, 3)).toEqual([true, true, true]);
  kor(v, 20, () => [STILLA, STILLA], () => J.lage === 'slukar');
  expect([J.lage, J.tagna]).toEqual(['slukar', 1]);
  let svalda = false;
  const tid = kor(v, 8, () => { svalda ||= J.svalda; return [STILLA, STILLA]; }, () => J.lage === 'springer');
  expect(svalda).toBe(true);
  expect(tid).toBeLessThan(5.2);
  expect([J.nu, J.klart.some(Boolean), J.fall.some(Boolean)]).toEqual([0, false, false]);
  v.hundar.forEach((h, i) => { const n = v.typer[i].formaga === 'skall' ? 0 : 1; expect(Math.abs(h.x - J.d.spar[n])).toBeLessThan(0.1); expect(Math.abs(h.z - J.d.start)).toBeLessThan(1.5); expect(h.y).toBeLessThan(0.05); });
});

test('gör bara den ena rätt går det ändå till slut', async () => {
  for (const i of [0, 1] as const) {
    const { v, J } = await vidStarten(true), k = new Kompis(true);
    const tid = kor(v, 400, () => { const s = k.las(v, i); return i ? [STILLA, s] : [s, STILLA]; }, () => J.lage === 'framme');
    expect(J.lage).toBe('framme');
    // Den andra hoppar aldrig och tar aldrig i sina träd.
    expect(J.tagna).toBeGreaterThanOrEqual(N.sjalv);
    expect(J.tagna).toBeLessThan(11);
    expect(tid).toBeLessThan(260);
  }
});

test('varje miss ger längre tid vid alla träd, och mest vid det där de missade', async () => {
  const { v, J } = await vidStarten(true), marginal: number[] = [];
  for (let n = 0; n < 2; n++) {
    kor(v, 20, () => [STILLA, STILLA], () => J.lage === 'slukar');
    kor(v, 5, () => [STILLA, STILLA], () => J.lage === 'springer');
    expect(J.latt(0)).toBeGreaterThan(J.latt(4));
    expect(J.latt(4)).toBeGreaterThan(1);
    marginal.push(J.latt(0));
  }
  expect(marginal[1]).toBeGreaterThan(marginal[0]);
});

test('spaken styr som det ser ut, och ingen kan springa in i den andras spår', async () => {
  const { v, J } = await vidStarten(true);
  kor(v, 8, () => [STILLA, STILLA], () => J.lage === 'springer');
  const fore = v.hundar.map((h) => h.x);
  kor(v, 0.4, () => [{ ...STILLA, x: -1 }, { ...STILLA, x: 1 }]);
  expect(v.hundar[0].x).toBeLessThan(fore[0] - 0.5);
  expect(v.hundar[1].x).toBeGreaterThan(fore[1] + 0.5);
  // Mitt emellan dem springer tyrannosaurien, och den är närmast kameran. Där får ingen hund hamna, för då syns den inte.
  kor(v, 0.7, () => [{ ...STILLA, x: 1 }, { ...STILLA, x: -1 }], () => J.lage !== 'springer');
  expect(J.mitt - v.hundar[0].x).toBeGreaterThan(1.8);
  expect(v.hundar[1].x - J.mitt).toBeGreaterThan(1.8);
});

test('alla ben längs jakten går att ta medan man springer', async () => {
  const tagna = new Set<number>(), dar = G.flatMap((g, n) => (g.z < -849 && g.z > -1095 ? [n] : []));
  expect(dar.length).toBe(10);
  for (let varv = 0; varv < 2; varv++) {
    const { v, J } = await vidStarten(), k = [new Kompis(true), new Kompis(true)];
    kor(v, 60, () => ([0, 1] as const).map((i) => {
      const s = k[i].las(v, i), h = v.hundar[i], n = v.typer[i].formaga === 'skall' ? 0 : 1, spar = J.d.spar[n];
      if (h.ombord !== 'jakt' || J.d.trad[J.nu]?.typ === 'glod') return s;
      const nasta = dar.filter((m) => !v.godis.has(m) && !tagna.has(m) && G[m].z < h.z && Math.abs(G[m].x - spar) < N.sida + 0.6).sort((a, b) => G[b].z - G[a].z)[0];
      return { ...s, x: nasta === undefined ? 0 : Math.max(-1, Math.min(1, (G[nasta].x - h.x) * 3)) };
    }) as [Styrning, Styrning], () => J.lage === 'framme');
    v.godis.forEach((n) => tagna.add(n));
  }
  expect(dar.filter((n) => !tagna.has(n)).map((n) => [G[n].x, G[n].z])).toEqual([]);
});

test('den som börjar vid skålen före eller efter får jakten rätt', async () => {
  const n = skalFore('jakten'), fore = iDjungeln(await skapa(vidSkal(n, lostaFore(djungeln, n)))).jakt, efter = iDjungeln(await skapa(vidSkal(n + 1, lostaFore(djungeln, n + 1)))).jakt;
  expect([fore.lage, efter.lage]).toEqual(['vantar', 'framme']);
});

test('tuggbenet håller porten: den står emot tills repet slinker av, och faller innan tyrannosaurien ryter', async () => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)], ordning: string[] = [];
  let sedan = 0, oppen = 0;
  for (let n = 0; n < 60 * 90 && !ordning.includes('dino:vral'); n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    ordning.push(...v.handelser.splice(0).map((h) => h.typ as string).filter((t) => ['dino:tuggloss', 'dino:porten', 'dino:vral'].includes(t)));
    if (R.lage === 'vaktar') expect(R.port).toBe(0);
    else (sedan += INST.steg), (oppen ||= R.port >= 1 ? sedan : 0);
  }
  expect(ordning).toEqual(['dino:tuggloss', 'dino:porten', 'dino:vral']);
  // Porten ligger strax efter att repet har släppt, så att man ser att det hör ihop.
  expect(oppen).toBeLessThan(2);
});

test.each([0, 1] as const)('den som springer mot porten i förväg kommer med i jakten ändå, och ingen står stilla framför tyrannosaurien: hund %i', async (i) => {
  const v = await skapa(vidSkal(skalFore('rexen'), FORE.filter((q) => q !== 'rexen'))), { rex: R, jakt: J } = iDjungeln(v), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 90 && R.lage === 'vaktar'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  let vantat = 0;
  for (let n = 0; n < 60 * 20 && J.lage !== 'springer'; n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning], h = v.hundar[i];
    s[i] = { ...STILLA, z: h.x > -6.4 && h.z > -833 ? -0.3 : -1, x: h.x > -6.4 && h.z > -833 ? -1 : 0 };
    v.steg(s);
    if (J.lage === 'vantar') vantat += INST.steg;
  }
  expect(vantat).toBeLessThan(1.6);
  expect(J.lage).toBe('springer');
});

/** Kör jakten med två datorhundar fram till att nummer `k` är nästa. */
async function framTill(k: number) {
  const { v, J } = await vidStarten(true), d = [new Kompis(true), new Kompis(true)];
  kor(v, 40, () => [d[0].las(v, 0), d[1].las(v, 1)], () => J.nu === k);
  expect(J.nu).toBe(k);
  const [i, j] = [v.med('skall'), v.med('klibb')];
  return { v, J, d, i, j };
}
const huggen = JAKTEN_.flatMap((q, k) => (q.typ === 'gap' ? [k] : []));

test('den som den hugger efter kan inte rädda sig själv, det kan bara vännen', async () => {
  expect(new Set(huggen.map((k) => (JAKTEN_[k] as { pa: string }).pa))).toEqual(new Set(['liten', 'stor']));
  for (const k of huggen.slice(0, 2)) for (const vem of ['sjalv', 'vannen'] as const) {
    const { v, J, i, j } = await framTill(k), pa = (JAKTEN_[k] as { pa: string }).pa === 'liten' ? i : j, trycker = vem === 'sjalv' ? pa : 1 - pa;
    kor(v, 4, () => [0, 1].map((n) => ({ ...STILLA, formaga: +(n === trycker && J.lockas && v.stegNr % 10 === 0) })) as [Styrning, Styrning], () => J.nu !== k || J.lage !== 'springer');
    expect([k, vem, J.lage, J.nu]).toEqual([k, vem, vem === 'vannen' ? 'springer' : 'slukar', vem === 'vannen' ? k + 1 : k]);
    // Den som den fick tag i äts först.
    if (vem === 'sjalv') expect(J.forst).toBe(pa === j ? 1 : 0);
  }
});

test('den som trycker innan knappen syns lockar inte på den, och den som trycker så fort den syns gör det', async () => {
  const k = huggen[0], { v, J, i } = await framTill(k);
  let n = 0;
  kor(v, 4, () => [0, 1].map((m) => ({ ...STILLA, formaga: +(m === i && J.bytet < 0 && n++ < 1) })) as [Styrning, Styrning], () => J.lage !== 'springer');
  expect(J.lage).toBe('slukar');
  const b = await framTill(k);
  n = 0;
  kor(b.v, 4, () => [0, 1].map((m) => ({ ...STILLA, formaga: +(m === b.i && b.J.bytet >= 0 && n++ < 1) })) as [Styrning, Styrning], () => b.J.nu !== k || b.J.lage !== 'springer');
  expect([b.J.lage, b.J.nu]).toEqual(['springer', k + 1]);
});

test.each([0, 1] as const)('hund %i spelas av datorn: den blir aldrig uppäten, vad spelaren än låter bli att göra', async (dator) => {
  const { v, J } = await vidStarten(true), k = [new Kompis(true), new Kompis(true)], tagna: number[] = [], duckade: number[] = [];
  v.auto[dator] = true;
  v.auto[1 - dator] = false;
  // Spelaren hoppar och styr rätt, men förstår inte att den ska locka på tyrannosaurien.
  kor(v, 60, () => {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    if (J.bytet >= 0) s[1 - dator] = { ...s[1 - dator], formaga: 0 };
    v.handelser.splice(0).forEach((h) => { if ((h.typ as string) === 'dino:krock') tagna.push(h.nr!); if ((h.typ as string) === 'dino:duckar') duckade.push(h.hund!); });
    return s;
  }, () => J.lage === 'framme');
  expect([J.lage, tagna]).toEqual(['framme', []]);
  expect(duckade.length).toBe(2);
  expect(new Set(duckade)).toEqual(new Set([dator]));
});

test('det som hundarna gör rätt saktar in den så att det syns, och före nästa hugg är den ikapp igen', async () => {
  const { v, J } = await vidStarten(true), d = [new Kompis(true), new Kompis(true)], mest: number[] = J.d.trad.map(() => 0), vid: [number, number][] = [];
  let sist = -1, gapfore = -1;
  kor(v, 60, () => {
    if (J.snubbel > 0) sist = J.snubblade;
    if (sist >= 0) mest[sist] = Math.max(mest[sist], J.avst);
    // Så nära är den när käkarna slår ihop, och så fort får den aldrig bak igen.
    if (J.bytet >= 0 && J.z - J.d.trad[J.nu].z < 5 && gapfore !== J.nu) (gapfore = J.nu), vid.push([J.nu, J.avst]);
    return [d[0].las(v, 0), d[1].las(v, 1)];
  }, () => J.lage === 'framme');
  expect(J.lage).toBe('framme');
  const typer = J.d.trad.map((q, k) => [q.typ, k] as const), lianer = typer.filter(([t]) => t === 'lian').map(([, k]) => k), fag = typer.filter(([t]) => t === 'faglar').map(([, k]) => k), kast = typer.filter(([t]) => t === 'kast').map(([, k]) => k);
  // Stammen, fåglarna, den egna stocken och ett hugg i luften: den blir minst tre meter efter.
  for (const k of [...lianer, ...fag, ...kast]) expect([k, Math.max(mest[k], mest[k + 1] ?? 0) > N.avst + 2.6]).toEqual([k, true]);
  expect(mest[1]).toBeGreaterThan(N.avst + 2.6);
  // I nästa hugg är den lika nära som alltid.
  expect(vid.length).toBe(huggen.length);
  for (const [, avst] of vid) expect(avst).toBeLessThan(N.avst + 0.2);
});

test('glöden: den som inte styr undan blir tagen, och var och en har sin väg förbi', async () => {
  for (const [k, q] of JAKTEN_.entries()) {
    if (q.typ !== 'glod') continue;
    for (const hall of [0, 1, -1]) {
      const { v, J, i } = await framTill(k);
      kor(v, 4, () => [0, 1].map((n) => ({ ...STILLA, x: hall * J.vidGloden(n === i ? 0 : 1, q).hall })) as [Styrning, Styrning], () => J.nu !== k || J.lage !== 'springer');
      expect([k, hall, J.lage]).toEqual([k, hall, hall === 1 ? 'springer' : 'slukar']);
    }
  }
});

test('stocken som den slänger rullar emot dem, och de hoppar aldrig rakt igenom den', async () => {
  const k = JAKTEN_.findIndex((q) => q.typ === 'kast'), { v, J, d } = await framTill(k), platser: number[] = [];
  kor(v, 5, () => {
    if (J.nu === k && J.fall[k] >= 1) platser.push(J.rullar(k));
    if (Math.abs(J.z - JAKTEN_[k].z) < 0.6 && J.lage === 'springer') for (const h of v.hundar) expect(h.y).toBeGreaterThan(0.95);
    return [d[0].las(v, 0), d[1].las(v, 1)];
  }, () => J.nu > k + 1);
  expect(platser.length).toBeGreaterThan(30);
  // Mot hundarna är åt plus z.
  platser.slice(1).forEach((z, n) => expect(z).toBeGreaterThanOrEqual(platser[n]));
  expect(platser.at(-1)! - platser[0]).toBeGreaterThan(2.5);
  expect(J.tagna).toBe(0);
});

test('huggen kommer åt båda hållen, och mellan två saker att göra går det aldrig mer än tre sekunder', async () => {
  const { v, J } = await vidStarten(true), d = [new Kompis(true), new Kompis(true)];
  let sist = 0, t = 0, langst = 0;
  kor(v, 40, () => { if (J.lage === 'springer') { t += INST.steg; if (J.nu !== sist) (sist = J.nu), (langst = Math.max(langst, t)), (t = 0); } return [d[0].las(v, 0), d[1].las(v, 1)]; }, () => J.lage === 'framme');
  expect(J.tagna).toBe(0);
  expect(langst).toBeLessThan(3);
});
