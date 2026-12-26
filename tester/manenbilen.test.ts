import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { HJUL, Manbilen } from '../src/regler/manbilen';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BILEN, DALEN, manen, VRAKET } from '../src/varldar/manen';
import { mot, spelare, stall } from './spela';

/** Månbilen genom dalen: Kåda styr med sin tyngd och Echo har raketerna. Ingen kan förlora, och ingen kommer fram ensam. */
const { skapa, vidSkal } = spelare(manen), I = INST.rymd.bil, bilen = (v: Varld) => (v.egna as Rymd).bilen;
type Spel = (s: Styrning, b: Manbilen, v: Varld, n: number) => Styrning;
const rakt: Spel = (s) => s;
/** Landaren är väckt, bilen har rullat ut och de står bredvid den. */
const vidBilen = async () => { const v = await skapa(vidSkal(0, ['landningen', 'landaren'])); stall(v, 0, 3.4, BILEN.z); stall(v, 1, -3.4, BILEN.z + 1); return v; };
/** Kör tills bilen ligger stilla. `echo` och `kada` ändrar på det som en van spelare hade gjort medan den rullar. */
const kor = (v: Varld, o: { echo?: Spel; kada?: Spel; dator?: 0 | 1; sek?: number; varje?: (v: Varld, handelser: string[]) => boolean | void } = {}) => {
  const k = [new Kompis(o.dator !== 0), new Kompis(o.dator !== 1)], b = bilen(v), hande: string[] = [];
  let tid = 0;
  v.handelser.length = 0;
  for (let n = 0; n < (o.sek ?? 100) / INST.steg && b.lage !== 'klar'; n++) {
    const [e, q] = ([0, 1] as const).map((i) => { const s = k[i].las(v, i), f = i ? o.kada : o.echo; return f && b.lage === 'kor' ? f(s, b, v, n) : s; });
    v.steg([e, q]);
    if (b.lage === 'kor') tid += INST.steg;
    const nya = v.handelser.splice(0).map((h) => h.typ + (h.typ === 'rymd:bilduns' ? h.nr : ''));
    hande.push(...nya);
    if (o.varje?.(v, nya)) break;
  }
  return { klar: b.lage === 'klar', tid, hande, antal: (typ: string) => hande.filter((h) => h === typ).length };
};

test('två som kan det flyger över alla fyra kratrarna, genom ringarna och till sist över den djupa', async () => {
  const v = await vidBilen(), r = kor(v);
  expect({ klar: r.klar, raketer: r.antal('rymd:raketer'), stora: r.antal('rymd:storhopp'), ner: r.antal('rymd:bilgrop'), ringar: r.antal('rymd:stjarnring'), krock: r.antal('rymd:bilkrock'), alla: r.antal('rymd:allaringar'), virvel: r.antal('rymd:virvel') }).toEqual({ klar: true, raketer: 5, stora: 1, ner: 0, ringar: 6, krock: 0, alla: 1, virvel: 0 });
  expect(r.tid).toBeGreaterThan(30);
  expect(r.tid).toBeLessThan(45);
  // Bilen ligger där nästa moment börjar, och hundarna står bredvid den.
  expect(Math.hypot(bilen(v).x - VRAKET.x, bilen(v).z - VRAKET.z)).toBeLessThan(0.1);
  v.hundar.forEach((h) => expect({ ombord: h.ombord, y: Math.round(h.y * 10) / 10, fram: h.z < DALEN.bak }).toEqual({ ombord: '', y: 0, fram: true }));
});
test('en hund ensam får inte iväg bilen, och den som hoppar på kan hoppa av igen', async () => {
  for (const i of [0, 1] as const) {
    const v = await vidBilen(), k = new Kompis(true), b = bilen(v), h = v.hundar[i];
    const bara = (s: Styrning) => ([0, 1].map((n) => (n === i ? s : STILLA)) as [Styrning, Styrning]);
    for (let n = 0; n < 20 / INST.steg; n++) v.steg(bara(k.las(v, i)));
    expect({ i, lage: b.lage, z: b.z }).toEqual({ i, lage: 'vantar', z: BILEN.z });
    // Fram till bilen, upp, och ner igen.
    const [x, z] = b.d.pa[i];
    for (let n = 0; n < 6 / INST.steg && !h.ombord; n++) v.steg(bara(Math.hypot(h.x - x, h.z - z) < 0.5 ? { ...STILLA, formaga: n % 30 ? 0 : 1 } : mot(v, i, x, z)));
    expect(h.ombord).toBe('bilen');
    for (let n = 0; n < 5 / INST.steg; n++) v.steg(bara(STILLA));
    expect(b.lage).toBe('vantar');
    v.steg(bara({ ...STILLA, hopp: 1 }));
    for (let n = 0; n < 1.5 / INST.steg; n++) v.steg(bara(STILLA));
    expect({ i, ombord: h.ombord, y: Math.abs(h.y) < 0.1 }).toEqual({ i, ombord: '', y: true });
  }
});

describe('det som går fel kostar bara lite', () => {
  test('skäller Echo för tidigt eller inte alls dunsar bilen ner i kratern, skumpar upp på andra sidan och kör vidare', async () => {
    const forsta = async (echo: Spel) => {
      let lagst = 9;
      const v = await vidBilen(), g = DALEN.gropar[0], r = kor(v, { echo, varje: () => { const b = bilen(v); if (Math.abs(b.z - g.z) < g.halv) lagst = Math.min(lagst, b.y); return b.z < g.z - g.halv - 8; } });
      return { lagst: lagst - DALEN.golv, tid: r.tid, ner: r.antal('rymd:bilgrop'), fart: bilen(v).u };
    };
    const ratt = await forsta(rakt), aldrig = await forsta((s) => ({ ...s, formaga: 0 })), tidigt = await forsta((s, b) => ({ ...s, formaga: b.kanten && Math.abs(b.tillKanten(b.kanten) - 0.6) < 0.05 ? 1 : 0 }));
    expect({ over: ratt.lagst > 0.2, ner: ratt.ner }).toEqual({ over: true, ner: 0 });
    for (const m of [aldrig, tidigt]) {
      expect(m.lagst).toBeLessThan(-1);
      expect(m.ner).toBe(1);
      // Den tappar lite fart och någon sekund, aldrig mer.
      expect(m.tid - ratt.tid).toBeGreaterThan(0.2);
      expect(m.tid - ratt.tid).toBeLessThan(3);
      expect(m.fart).toBeGreaterThan(3);
    }
  });
  const missar: Record<string, { echo?: Spel; kada?: Spel }> = {
    'Echo skäller i ett': { echo: (s, _b, _v, n) => ({ ...s, formaga: n % 50 ? 0 : 1 }) },
    'Echo skäller aldrig förrän vid rampen': { echo: (s, b) => ({ ...s, formaga: b.kanten?.ramp && b.nu ? 1 : 0 }) },
    'Echo missar rampen två gånger': { echo: (s, b) => (b.kanten?.ramp && b.missar < 2 ? { ...s, formaga: 0 } : s) },
    'Kåda trycker hela tiden': { kada: (s) => ({ ...s, hallerFormaga: true }) },
    'Kåda lutar sig aldrig': { kada: (s) => ({ ...s, x: 0 }) },
    'Kåda lutar sig åt fel håll': { kada: (s) => ({ ...s, x: -s.x }) },
    'Kåda trycker först när de har glidit ner från rampen': { kada: (s, b) => ({ ...s, hallerFormaga: b.rampen > 0 && b.z < 140 }) },
  };
  test.each(Object.entries(missar))('%s: fram kommer de ändå', async (_, o) => {
    const v = await vidBilen(), r = kor(v, o);
    expect(r.klar).toBe(true);
    expect(r.tid).toBeLessThan(75);
    expect(v.hundar.map((h) => h.ombord)).toEqual(['', '']);
  });
});

test('det sista hoppet kräver båda: utan tyngden slirar bilen ner från rampen, och utan raketerna bärs den upp ur den djupa kratern', async () => {
  const { ramp } = manen.moment.length ? bilen(await vidBilen()).d : ({} as never);
  // Kåda sitter bara med.
  const v = await vidBilen(), a = kor(v, { kada: (s, b) => ({ ...s, hallerFormaga: !b.rampen && s.hallerFormaga }), sek: 80 });
  expect({ klar: a.klar, slirar: a.antal('rymd:bilslir') > 5, stora: a.antal('rymd:storhopp'), fore: bilen(v).z > ramp.z - ramp.langd }).toEqual({ klar: false, slirar: true, stora: 0, fore: true });
  // Echo sitter bara med. Virveln ställer bilen en bit före rampen varje gång.
  let djupast = 0;
  const w = await vidBilen(), b = kor(w, { echo: (s, q) => (q.kanten?.ramp ? { ...s, formaga: 0 } : s), sek: 80, varje: () => { djupast = Math.min(djupast, bilen(w).y); } });
  expect({ klar: b.klar, virvlar: b.antal('rymd:virvel') > 2, stora: b.antal('rymd:storhopp'), kvar: bilen(w).z > DALEN.bak }).toEqual({ klar: false, virvlar: true, stora: 0, kvar: true });
  expect(djupast).toBeGreaterThan(I.djupt - 3);
});
test('för varje miss i rad är det lättare att träffa rätt, och lamporna visar det', async () => {
  const v = await vidBilen(), b = bilen(v), fonster = (missar: number) => {
    b.missar = missar;
    let n = 0;
    for (let t = 1; t > -1; t -= 0.01) { b.z = b.kanten!.lapp(b.x) + I.nos + t * 6; b.u = 6; if (b.nu) n++; }
    return n * 0.01;
  };
  kor(v, { sek: 12, varje: () => b.lage === 'kor' && b.z < DALEN.gropar[0].z + 14 });
  expect(b.lage).toBe('kor');
  const [forst, sedan, sist] = [fonster(0), fonster(2), fonster(6)];
  // Svårast första gången, men ändå så länge att den som ser den mittersta lampan tändas hinner.
  expect(forst).toBeGreaterThan(0.35);
  expect(forst).toBeLessThan(0.45);
  expect(sedan / forst).toBeGreaterThan(1.4);
  expect(sist / sedan).toBeGreaterThan(1.4);
});
test('den första kratern kommer snart: högst åtta sekunder efter att bilen har startat', async () => {
  let start = 0, t = 0;
  kor(await vidBilen(), { sek: 30, varje: (_v, nya) => { t += INST.steg; if (nya.includes('rymd:bilstart')) start = t; return nya.includes('rymd:raketer'); } });
  expect(start).toBeGreaterThan(0);
  expect(t - start).toBeLessThan(8);
});
for (const dator of [0, 1] as const)
  test(`datorns hund gör sin del på bilen när en spelare har den andra: datorn är nummer ${dator}`, async () => {
    const v = await vidBilen(), r = kor(v, { dator });
    expect({ dator, klar: r.klar, stora: r.antal('rymd:storhopp') }).toEqual({ dator, klar: true, stora: 1 });
    expect(r.tid).toBeLessThan(55);
  });
test('den som alltid skäller lika sent vid rampen kommer över till slut, men inte lättare i de första försöken', async () => {
  for (const [sen, minst, mest] of [[0.37, 2, 3], [0.6, 4, 7]] as const) {
    let sist = false;
    // Ett skall per försök, så här långt efter kanten.
    const r = kor(await vidBilen(), { sek: 160, echo: (s, b) => { if (!b.kanten?.ramp) return s; const nu = b.tillKanten(b.kanten) < -sen, skall = nu && !sist; sist = nu; return { ...s, formaga: skall ? 1 : 0 }; } });
    const missar = r.antal('rymd:virvel');
    expect({ sen, klar: r.klar, rimligt: missar >= minst && missar <= mest ? 'ja' : missar }).toEqual({ sen, klar: true, rimligt: 'ja' });
  }
});
test('datorns hund hoppar av och följer med om spelaren går sin väg', async () => {
  for (const dator of [0, 1] as const) {
    const v = await vidBilen(), jag = dator ? 0 : 1, ai = new Kompis(), b = bilen(v), spelar = (s: Styrning) => ([0, 1].map((n) => (n === dator ? ai.las(v, dator) : s)) as [Styrning, Styrning]);
    for (let n = 0; n < 12 / INST.steg && v.hundar[dator].ombord !== 'bilen'; n++) v.steg(spelar(mot(v, jag, b.d.pa[jag][0], b.d.pa[jag][1])));
    expect({ dator, ombord: v.hundar[dator].ombord }).toEqual({ dator, ombord: 'bilen' });
    for (let n = 0; n < 6 / INST.steg; n++) v.steg(spelar(mot(v, jag, -1, BILEN.z + 14)));
    expect({ dator, ombord: v.hundar[dator].ombord }).toEqual({ dator, ombord: '' });
  }
});
test('det går att gå runt bilen men inte igenom den, varken när den väntar eller ligger på sidan', async () => {
  for (const lage of ['vantar', 'klar'] as const) {
    const v = lage === 'vantar' ? await vidBilen() : await skapa(vidSkal(1, lostaFore(manen, 1))), b = bilen(v);
    expect(b.lage).toBe(lage);
    v.auto[0] = v.auto[1] = false;
    for (const i of [0, 1] as const) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, h = v.hundar[i], s = { ...STILLA, x: -Math.sin(a), z: -Math.cos(a) };
      stall(v, i ? 0 : 1, b.x + 9 * Math.sin(a), b.z + 9 * Math.cos(a));
      stall(v, i, b.x + 5 * Math.sin(a), b.z + 5 * Math.cos(a));
      let narmast = 9;
      for (let n = 0; n < 1.6 / INST.steg; n++) {
        v.steg(i ? [STILLA, s] : [s, STILLA]);
        // Hundens mitt i bilens egna mått. Hjulen är det som sticker ut mest.
        const dx = h.x - b.x, dz = h.z - b.z, c = Math.cos(b.vinkel), si = Math.sin(b.vinkel), lx = dx * c - dz * si, lz = dx * si + dz * c;
        if (lage === 'vantar') for (const hz of HJUL.z) for (const sida of [-1, 1]) narmast = Math.min(narmast, Math.hypot(Math.max(0, Math.abs(lx - sida * HJUL.x) - HJUL.b / 2), Math.max(0, Math.abs(lz - hz) - HJUL.r)));
        else narmast = Math.min(narmast, Math.hypot(Math.max(0, Math.abs(lx + 0.5) - 0.4), Math.max(0, Math.abs(lz) - 1.7)));
      }
      expect({ lage, i, k, utanfor: narmast > v.typer[i].kropp.radie * 0.6, kvar: Math.hypot(h.x - b.x, h.z - b.z) < 6 }).toEqual({ lage, i, k, utanfor: true, kvar: true });
    }
  }
}, 30000);
