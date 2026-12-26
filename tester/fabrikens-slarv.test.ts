import { expect, test } from 'vitest';
import { Kompis } from '../src/regler/kompis';
import { LAG, S, Slarvig, forbi, starter, vid, type Lag, type Satt } from './fabriksslarv';

/**
 * Riktiga spelare trycker för tidigt, för sent, hela tiden och på fel saker. Här har de som spelar så fastnat för gott, eller blivit kvar i en minut.
 * Varje rad är ett moment, lagen och sätten att spela. `mm` är två människor, `mK` en människa som Kåda med datorns Echo och `mE` tvärtom.
 */
const FALL: [string, Lag[], Satt[]][] = [
  // Den som höll knappen nere hela tiden tog ett nytt tag i samma snöre, och vännen satt kvar bakom muren.
  ['lak1', LAG, ['haller', 'segK']],
  // Hålet i den andra muren står aldrig stilla, så den som alltid är sen måste få mer och mer tid på sig.
  ['lak2', LAG, ['haller', 'mosar', 'klocka', 'segE', 'segK', 'segast', 'hoppar', 'slapper']],
  // Den som skällde hela tiden lät aldrig det första av de två banden gå framåt.
  ['ner2', LAG, ['mosar', 'haller', 'klocka']],
  // Den stora sprang in under trappan när hon gick tillbaka, och blev stående där.
  ['ner1', ['mK'], ['bakat']],
  // Klon stod still för den som tryckte hela tiden, och ställde ner vännen där den tog den. Hoppade den stora vid spaken räknades hon inte som framme.
  ['klon', LAG, ['mosar', 'haller', 'klocka', 'segE', 'hoppar']],
  // Varje litet hopp lyfte vågen, så den som aldrig kan stå still fick aldrig upp luckan.
  ['bytet', LAG, ['hoppar']],
  // En form som snurrade förbi räknades aldrig som en miss, och den som tryckte ner pressen hela tiden lät aldrig bordet snurra.
  ['pressen', LAG, ['segK', 'segast', 'mosar', 'klocka']],
  // Den som skällde hela tiden fick bubblan att dallra redan på marken, och hjälpen växte inte när hjulen gick ihop. Den som aldrig slutade blåsa hängde kvar under taket.
  ['ballongen', LAG, ['vanlig', 'mosar', 'klocka', 'segE', 'segK', 'haller', 'segast']],
  // Var den stora redan över floden nådde hon inte den lilla, och gick hon längst ut vid sidan stod datorns lilla kvar i mitten och skällde aldrig.
  ['klibbet', LAG, ['rusar', 'klocka', 'fel']],
  // Den stora som väntade vid hammaren gick aldrig över bron när den lilla hade rusat i förväg.
  ['ranbron', ['mE', 'mm'], ['rusar']],
  // Den som höll i snodden medan vännen satte sig i skeden kunde aldrig skjuta iväg den, och fastnade i den när hon skulle vidare.
  ['snodden', LAG, ['haller', 'rusar']],
  // Trappan av grädde sjunker ihop under den som är sen, och kolan mellan flottens kex släpper innan skallet kommer.
  ['spritsen', LAG, ['haller', 'mosar', 'segE', 'segK', 'segast']],
  ['flotten', LAG, ['haller', 'mosar', 'segE', 'segK', 'segast']],
  // Hon ska släppa precis när skallet har skrämt ner den fjärde armen, och den som är sen får längre tid på sig.
  ['armen som lyfter', LAG, ['haller', 'mosar', 'segE', 'segK', 'segast', 'hoppar']],
  // Den som alltid är för sen kommer genom kanan ändå.
  ['kanan', ['mm', 'mK'], ['segast']],
  // Händerna väntade tills båda stod stilla, och den som skuttar på stället gör aldrig det.
  ['kanan', ['mm'], ['hoppar']],
];
test('ingen fastnar för att den trycker för sent, för ofta eller på fel saker', async () => {
  const st = await starter(), fast: string[] = [];
  for (const [id, lag, satt] of FALL)
    for (const vilka of lag)
      for (const sa of satt) {
        const q = st.find((s) => s.id === id)!, v = await vid(q), ensam = vilka !== 'mm';
        const k = [vilka === 'mK' ? new Kompis() : new Slarvig(sa, 3, ensam), vilka === 'mE' ? new Kompis() : new Slarvig(sa, 4, ensam)];
        if (ensam) v.ensam = vilka === 'mK' ? 1 : 0;
        const mest = id === 'kanan' || id === 'ballongen' ? 75 : 50;
        let n = 0;
        while (n * S < mest && !forbi(v, q)) n++, v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
        if (!forbi(v, q)) fast.push(`${id} ${vilka} ${sa}`);
      }
  expect(fast).toEqual([]);
}, 600000);
