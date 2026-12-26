import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { HOJD, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), S = INST.steg, N = INST.fjall.snokrig, { T } = HOJD, krig = (v: Varld) => (v.egna as Fjallet).krig;
type I = 0 | 1;
const TRYCK: Styrning = { ...STILLA, formaga: 1 };
const borja = async () => { const v = await skapa(vidSkal(1, lostaFore(bana, 1))); v.auto[0] = v.auto[1] = false; return v; };
const stallUpp = (v: Varld, i: I) => { const [x, z] = krig(v).plats(i); stall(v, i, x, z, T); };
const kor = (v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], till: () => boolean = () => false) => { let t = 0; for (let n = 0; t < sek && !till(); t += S, n++) v.steg(styr(n)); return t; };

test('står båda vid sin vall börjar det, och vem som helst av dem kan vinna', async () => {
  for (const i of [0, 1] as const) {
    const v = await borja(), q = krig(v), egna = v.egna as Fjallet, losta = egna.losta();
    stallUpp(v, 0), stallUpp(v, 1);
    kor(v, 1, () => [STILLA, STILLA]);
    expect(q.lage).toBe('krig');
    // Den ena kastar då och då. Den andra väntar tills den tittar upp.
    kor(v, 60, (n) => { const a = q.uppe[1 - i] > N.flyger && !q.bollar.length ? TRYCK : STILLA, b = n % 170 === 20 ? TRYCK : STILLA; return i ? [b, a] : [a, b]; }, () => q.lage === 'firar');
    expect([q.lage, q.vann, q.poang[i]]).toEqual(['firar', i, N.vinst]);
    // Sedan går det att börja om, och inget annat har ändrats.
    kor(v, N.firar + 0.2, () => [STILLA, STILLA]);
    expect([q.lage, ...q.poang]).toEqual(['krig', 0, 0]);
    expect(egna.losta()).toEqual(losta);
  }
});
test('bakom vallen är man skyddad, och den som hoppar i rätt stund undviker bollen', async () => {
  const v = await borja(), q = krig(v), hande: string[] = [];
  const kolla = (sek: number, styr: (n: number) => [Styrning, Styrning]) => { hande.length = 0; for (let n = 0; n < sek / S; n++) { v.steg(styr(n)); hande.push(...v.handelser.splice(0).filter((h) => h.typ !== 'fjall:prickad' || h.hund === 1).map((h) => h.typ)); } return hande.filter((h) => ['fjall:ivallen', 'fjall:bom', 'fjall:prickad'].includes(h)); };
  stallUpp(v, 0), stallUpp(v, 1);
  kor(v, 1, () => [STILLA, STILLA]);
  expect(kolla(1.2, (n) => [n === 1 ? TRYCK : STILLA, STILLA])).toEqual(['fjall:ivallen']);
  // Den som har kastat själv går att träffa.
  expect(kolla(1.2, (n) => [n === 10 ? TRYCK : STILLA, n === 1 ? TRYCK : STILLA])).toContain('fjall:prickad');
  kor(v, 2.5, () => [STILLA, STILLA]);
  const hopp = Math.round((N.flyger - 0.25) / S);
  expect(kolla(1.2, (n) => [n === 10 ? TRYCK : STILLA, n === 1 ? TRYCK : n === 10 + hopp ? { ...STILLA, hopp: 1 } : STILLA]).filter((h) => h === 'fjall:prickad')).toEqual([]);
  expect(q.lage).toBe('krig');
});
test('den som går därifrån avslutar det, även mitt i, och en snögubbe kommer alltid loss', async () => {
  for (const i of [0, 1] as const) {
    const v = await borja(), q = krig(v);
    stallUpp(v, 0), stallUpp(v, 1);
    kor(v, 1, () => [STILLA, STILLA]);
    kor(v, 3, (n) => [n % 45 === 0 ? TRYCK : STILLA, n % 45 === 0 ? TRYCK : STILLA]);
    const bort: Styrning = { ...STILLA, z: -1 }, z0 = v.hundar[i].z;
    kor(v, 4, () => (i ? [STILLA, bort] : [bort, STILLA]), () => q.lage === 'vantar');
    expect([q.lage, ...q.poang]).toEqual(['vantar', 0, 0]);
    expect(v.hundar[i].z).toBeLessThan(z0 - 2);
  }
});
test('datorns hund börjar aldrig själv, men kommer när spelaren har ställt sig vid sin vall och går när den går', async () => {
  for (const dator of [0, 1] as const) {
    const v = await borja(), q = krig(v), jag = (1 - dator) as I, k = new Kompis(false), [px, pz] = q.plats(jag);
    const med = (s: Styrning) => (): [Styrning, Styrning] => (dator ? [s, k.las(v, 1)] : [k.las(v, 0), s]);
    stall(v, jag, px * 0.3, -77, T), stall(v, dator, -px * 0.2, -76.4, T);
    kor(v, 8, med(STILLA));
    expect(q.lage).toBe('vantar');
    expect(q.vid(dator)).toBe(false);
    stall(v, jag, px, pz, T);
    expect(kor(v, 9, med(STILLA), () => q.lage === 'krig'), `datorn är hund ${dator}`).toBeLessThan(6);
    kor(v, 3, med({ ...STILLA, z: -1 }), () => q.lage === 'vantar');
    expect(q.lage).toBe('vantar');
  }
});
/** Spelar fem omgångar från olika tider och räknar hur många spelaren vinner. */
const matcher = async (dator: I, styr: (v: Varld, n: number) => Styrning) => {
  let vinster = 0, langst = 0;
  const nasta: number[] = [];
  for (let k = 0; k < 6; k++) {
    const v = await borja(), q = krig(v), jag = (1 - dator) as I, d = new Kompis(false);
    stallUpp(v, 0), stallUpp(v, 1);
    kor(v, 0.7 + k * 0.13, () => [STILLA, STILLA]);
    langst = Math.max(langst, kor(v, 90, (n) => { const a = styr(v, n + k * 17); return dator ? [a, d.las(v, 1)] : [d.las(v, 0), a]; }, () => q.lage === 'firar'));
    if (q.vann === jag) vinster++;
    kor(v, N.firar + 0.1, () => [STILLA, STILLA]);
    kor(v, 90, (n) => { const a = styr(v, n + k * 17); return dator ? [a, d.las(v, 1)] : [d.las(v, 0), a]; }, () => q.lage === 'firar');
    nasta.push(+(q.vann === jag));
  }
  return { vinster, langst, nasta: nasta.filter(Boolean).length };
};
test('mot ett litet barn förlorar datorns hund nästan alltid, och mot den som är van vinner den ibland', async () => {
  for (const dator of [0, 1] as const) {
    // Ett litet barn står still och trycker då och då.
    const barn = await matcher(dator, (_v, n) => (n % 125 === 0 ? TRYCK : STILLA));
    // Den som är van kastar tätt och hoppar undan för var tredje boll.
    const van = await matcher(dator, (v, n) => (n % 62 === 0 ? TRYCK : krig(v).bollar.some((b) => b.hund === dator && b.f > 0.4 && b.f < 0.44) && n % 3 === 0 ? { ...STILLA, hopp: 1 } : STILLA));
    console.log({ dator, barn, van });
    expect(barn.vinster).toBeGreaterThanOrEqual(5);
    expect(barn.langst).toBeLessThan(75);
    expect(van.vinster).toBeGreaterThanOrEqual(4);
    expect(van.nasta).toBeLessThanOrEqual(3);
  }
}, 300000);
