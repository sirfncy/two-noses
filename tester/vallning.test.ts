import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { storbygget } from '../src/varldar/storbygget';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(storbygget);
const VALL = storbygget.vallningar[0], G = VALL.grind, HAGE = VALL.hage;
/** Båda hundarna framme vid fåren. Reglerna får gå en stund så att allt ligger stilla. */
async function vidFaren() {
  const v = await skapa(vidSkal(2, lostaFore(storbygget, 2)));
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, -5.4, -138.5);
  stall(v, 1, VALL.rep.x, VALL.rep.z + 1.6);
  v.steg([STILLA, STILLA]);
  return { v, q: v.vallning('faren') };
}
const HALL: Styrning = { ...STILLA, hallerFormaga: true }, SKALL: Styrning = { ...STILLA, formaga: 1 };
const kor = (v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning], varje?: () => void) => { for (let n = 0; n < sek / INST.steg; n++) (v.steg(styr(n)), varje?.()); };
/** Går dit ett får står bakom, sett från grinden, och skäller. */
const valla = (v: Varld): Styrning => { const q = v.vallning('faren'), m = storbygget.moment.find((k) => k.id === 'faren')!.skall(v, 0), h = v.hundar[0]; return !m ? STILLA : Math.hypot(m.x - h.x, m.z - h.z) < 1.5 ? (v.stegNr % 60 || !q.oppen ? STILLA : SKALL) : mot(v, 0, m.x, m.z); };

test('är grinden stängd springer fåren fram till den, ångrar sig och går tillbaka till höet', async () => {
  const { v, q } = await vidFaren(), hem = q.far.map((f) => [f.x, f.z]);
  let langst = 0;
  kor(v, 14, (n) => [n === 5 ? SKALL : STILLA, STILLA], () => (langst = Math.max(langst, ...q.far.slice(0, 4).map((f, i) => Math.hypot(f.x - hem[i][0], f.z - hem[i][1])))));
  expect(langst).toBeGreaterThan(3);
  q.far.forEach((f, i) => expect(Math.hypot(f.x - hem[i][0], f.z - hem[i][1]), `får ${i}`).toBeLessThan(0.7));
  expect(q.klar || q.far.some((f) => f.inne)).toBe(false);
});

test('Kåda drar i spaken så att grinden lyfts, Echo skäller, och fåren springer in ett i taget', async () => {
  const { v, q } = await vidFaren(), inne: number[] = [];
  let hoppar = 0, hogst = 0, n = 0;
  for (; n < 1200 && !q.klar; n++) {
    v.steg([valla(v), HALL]);
    for (const h of v.handelser.splice(0)) if (h.typ === 'farinne') inne.push(h.nr!);
    for (const f of q.far) if (f.hopp >= 0 && Math.abs(f.z - G.z) < 0.15) expect(q.ner, 'grinden är uppe när fåret springer under den').toBeGreaterThan(0.9);
    hogst = Math.max(hogst, ...q.far.map((f) => f.y));
    hoppar = Math.max(hoppar, q.far.filter((f) => f.hopp >= 0).length);
  }
  expect(inne).toEqual([0, 1, 2, 3, 4]);
  expect(hoppar).toBeLessThan(3);
  expect(hogst).toBeLessThan(2);
  // Ingen ska behöva hålla i mer än tio sekunder.
  expect(n * INST.steg).toBeLessThan(12);
  // Sedan springer de bort i sin hage, ut ur bilden, och vägen är öppen.
  kor(v, 5, () => [STILLA, STILLA]);
  for (const f of q.far) expect(f.x).toBeGreaterThan(14);
  kor(v, 4, () => [mot(v, 0, 0, v.hundar[0].z > -137 ? -136.5 : -146), mot(v, 1, 0, -136.5)]);
  kor(v, 3, () => [mot(v, 0, 0, -146), mot(v, 1, 0.8, -147)]);
  for (const h of v.hundar) expect(h.z).toBeLessThan(-144);
});

test('släpper Kåda för tidigt stängs grinden, men får som redan är inne stannar där', async () => {
  const { v, q } = await vidFaren();
  for (let n = 0; n < 900 && q.ute.length > 3; n++) v.steg([valla(v), HALL]);
  kor(v, 9, () => [STILLA, STILLA]);
  const kvar = q.ute.length;
  expect(kvar).toBeGreaterThan(0);
  expect(kvar).toBeLessThanOrEqual(3);
  expect(q.klar).toBe(false);
  for (let n = 0; n < 1200 && !q.klar; n++) v.steg([valla(v), HALL]);
  expect(q.klar).toBe(true);
});

test('fåren kommer aldrig igenom staketet, hur hundarna än jagar dem', async () => {
  const { v, q } = await vidFaren(), [x0, x1, z0, z1] = VALL.yta;
  kor(v, 40, (n) => {
    // Rakt in i flocken från alla håll, med skall hela tiden.
    const f = q.far[Math.floor(n / 90) % 5];
    return [{ ...mot(v, 0, f.x, f.z), formaga: n % 50 === 0 ? 1 : 0 }, mot(v, 1, f.x + 1, f.z)];
  }, () => {
    for (const f of q.far) {
      expect(f.x >= x0 - 1e-6 && f.x <= x1 + 1e-6 && f.z >= z0 - 1e-6 && f.z <= z1 + 1e-6, `${f.x} ${f.z}`).toBe(true);
      expect(f.inne).toBe(false);
    }
  });
});

test('ingen hund kommer in i fårens hage, och vägen är stängd tills alla får är inne', async () => {
  for (const i of [0, 1] as const) {
    const { v, q } = await vidFaren();
    // Hoppar mot staketet längs hela raden, också där grinden är nere.
    for (let x = -13; x <= 13; x += 1.3) {
      stall(v, i, x, -139.4);
      kor(v, 0.9, (n) => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = { ...STILLA, z: -1, hopp: n % 12 === 0 ? 1 : 0 }; if (!i) s[1] = HALL; return s; });
      expect(v.hundar[i].z, `hund ${i} vid ${x}`).toBeGreaterThan(G.z);
    }
    expect(q.klar).toBe(false);
  }
  // Från andra sidan, när vägen är öppen.
  const v = await skapa(vidSkal(2, [...lostaFore(storbygget, 2), 'faren']));
  for (const i of [0, 1] as const) for (const [x, z, dx, dz] of [[3.6, -143, 1, 0], [3.6, -146, 1, 0], [3.6, -148.6, 1, 0], [7, -151.4, 0, 1], [12.6, -151.4, 0, 1]]) {
    stall(v, i, x, z);
    kor(v, 0.9, (n) => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = { ...STILLA, x: dx, z: dz, hopp: n % 12 === 0 ? 1 : 0 }; return s; });
    const h = v.hundar[i];
    expect(h.x > HAGE[0] && h.z > HAGE[2] && h.z < HAGE[3], `hund ${i} från ${x}, ${z} hamnade på ${h.x.toFixed(1)}, ${h.z.toFixed(1)}`).toBe(false);
  }
});

test('en gammal sparning bortom fåren släpper förbi alla', async () => {
  const v = await skapa(vidSkal(3, lostaFore(storbygget, 3).filter((id) => id !== 'faren')));
  expect(v.vallning('faren').klar).toBe(true);
  expect((await skapa(vidSkal(2, []))).vallning('faren').klar).toBe(false);
});

test('datorns hund gör sin del, vem spelaren än är', async () => {
  for (const jag of [0, 1] as const) {
    const { v, q } = await vidFaren(), dator = new Kompis(), i = jag ? 0 : 1;
    // Spelaren står först still och tittar, och gör sedan bara sin egen sak.
    let n = 0;
    for (; n < 40 / INST.steg && !q.klar; n++) {
      const s: [Styrning, Styrning] = [STILLA, STILLA];
      s[i] = dator.las(v, i);
      s[jag] = n * INST.steg < 5 ? STILLA : jag ? HALL : valla(v);
      v.steg(s);
    }
    expect(q.klar, `spelaren är hund ${jag}`).toBe(true);
    expect(n * INST.steg).toBeLessThan(25);
  }
});

test('kapitlet fortsätter förbi fåren med två datorer', async () => {
  const r = await spela({ sparat: vidSkal(2, lostaFore(storbygget, 2)), sekunder: 60, till: (v) => v.vallning('faren').klar && v.hundar.every((h) => h.z < -146) });
  expect(r.tid, r.lage.join(' ')).toBeLessThan(30);
});

test('för varje gång fåren har gått hem igen väntar de längre innan de går nästa gång', async () => {
  const { v, q } = await vidFaren(), gick: number[] = [], [hx, hz] = VALL.hem[0], bort = () => Math.hypot(q.far[0].x - hx, q.far[0].z - hz);
  for (let varv = 0; varv < 3; varv++) {
    let t = 0, langst = 0, gatt = 0;
    kor(v, 18, (n) => [n === 5 ? SKALL : STILLA, STILLA], () => { t += INST.steg; langst = Math.max(langst, bort()); if (!gatt && bort() < langst - 0.3) gatt = t; });
    expect(langst).toBeGreaterThan(3);
    gick.push(gatt);
  }
  expect(gick[1]).toBeGreaterThan(gick[0] + 1);
  expect(gick[2]).toBeGreaterThan(gick[1] + 1);
});
