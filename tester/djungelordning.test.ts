import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln } from '../src/varldar/djungeln';
import { mot, spelare, stall } from './spela';

/** Det som bara händer när människor spelar: fel hund först, tryck i otakt och en som är långt före. Datorns hundar gör alltid allt i rätt ordning, så inget annat prov ser det. */
const { skapa, vidSkal, skalFore } = spelare(djungeln);
const ALLA = ['melonen', 'melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'krokodilerna', 'rexen', 'jakten', 'lavan', 'plattan', 'bonorna'];
const vid = (id: string, skal = skalFore(id)) => skapa(vidSkal(skal, ALLA.slice(0, ALLA.indexOf(id))));
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
const tva = (v: Varld, sekunder: number, id: string) => { const k = [new Kompis(true), new Kompis(true)]; return kor(v, sekunder, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.moment()?.id !== id); };
/** Gungar i lianen så högt det går och släpper så fort det räcker, eller längst fram. */
const gunga = (v: Varld, i: 0 | 1): Styrning => {
  const L = iDjungeln(v).lian, n = L.nr(i), h = v.hundar[i];
  if (n < 0) return { ...STILLA, formaga: +(!h.ombord && v.stegNr % 30 === 0) };
  const { w } = L.l[n];
  return { ...STILLA, z: Math.sign(w), hopp: +(w < 0 && (L.nar(n, i) || L.landning(n, i).z < -753.6)) };
};

test('lianerna: Kåda kommer aldrig över ensam, så att Echo blir kvar', async () => {
  const v = await vid('lianerna'), L = iDjungeln(v).lian;
  stall(v, 0, -1.7, -732.6);
  stall(v, 1, 1.7, -732.6);
  kor(v, 30, () => [STILLA, gunga(v, 1)]);
  expect(L.over).toEqual([false, false]);
  expect(v.hundar[1].z).toBeGreaterThan(-755);
  // Och det går att klara tillsammans efteråt.
  expect(tva(v, 60, 'lianerna')).toBeLessThan(45);
});

test('lianerna: från den tjocka når båda fram eller ingen, när de än släpper', async () => {
  let fram = 0, bort = 0;
  for (let vinkel = -0.95; vinkel < -0.1; vinkel += 0.05) for (const w of [-0.4, -0.8, -1.2]) {
    const v = await vid('lianerna'), L = iDjungeln(v).lian;
    stall(v, 0, -0.8, -714);
    stall(v, 1, 0.8, -714);
    kor(v, 3, () => { const s = { ...STILLA, formaga: +(v.stegNr % 30 === 0) }; return [s, s]; }, () => L.l[2].pa.length === 2);
    Object.assign(L.l[2], { v: vinkel, w });
    v.steg([{ ...STILLA, hopp: 1 }, { ...STILLA, hopp: 1 }]);
    kor(v, 6, () => [STILLA, STILLA], () => v.hundar.every((h) => h.paMarken));
    const pa = v.hundar.map((h) => h.z < -729);
    expect([vinkel.toFixed(2), w, pa[0]]).toEqual([vinkel.toFixed(2), w, pa[1]]);
    pa[0] ? fram++ : bort++;
  }
  expect(fram).toBeGreaterThan(3);
  expect(bort).toBeGreaterThan(3);
});

test('lianerna: den som ändå har blivit kvar hämtas av en bubbla', async () => {
  // Var den lilla och den stora är, och vem som ska hämtas.
  for (const [liten, stor, kvar] of [[-713, -732, 0], [-732, -713, 1], [-732, -757, 0]] as const) {
    const v = await vid('lianerna');
    stall(v, 0, -1.7, liten);
    stall(v, 1, 1.7, stor);
    kor(v, 12, () => [STILLA, STILLA]);
    expect(Math.abs(v.hundar[kvar].z - [stor, liten][kvar])).toBeLessThan(2);
  }
  // Hänger den i lianen som bär två kommer den ner först.
  const v = await vid('lianerna'), L = iDjungeln(v).lian;
  stall(v, 0, -0.8, -714);
  stall(v, 1, 1.7, -714);
  kor(v, 3, () => [{ ...STILLA, formaga: +(v.stegNr % 30 === 0) }, STILLA], () => L.nr(0) === 2);
  stall(v, 1, 1.7, -732);
  kor(v, 12, () => [STILLA, STILLA]);
  expect(v.hundar[0].z).toBeLessThan(-729);
});

test('lianerna: svingar sig spelaren i väg kommer datorns hund efter', async () => {
  for (const jag of [0, 1] as const) {
    const v = await vid('lianerna'), L = iDjungeln(v).lian, ai = new Kompis(), dator = jag ? 0 : 1;
    v.ensam = jag;
    // Spelaren har redan svingat sig över den första, långt före kompisen, och hänger sig i den tjocka.
    stall(v, jag, 0, -713);
    stall(v, dator, 0, -691);
    kor(v, 25, () => {
      const h = v.hundar[jag], p = !h.ombord && h.z < -709 && h.paMarken && (h.z > -714 || Math.abs(h.x) > 1.2) ? mot(v, jag, 0, -714.4) : gunga(v, jag), a = ai.las(v, dator);
      return jag ? [a, p] : [p, a];
    }, () => L.l[2].pa.length === 2);
    expect([jag, L.l[2].pa.length]).toEqual([jag, 2]);
  }
});

/** Så långt en hund rycker till mellan två steg: hur mycket farten ändras på en sextiondel, i meter. */
const ryck = (v: Varld, i: 0 | 1) => {
  const p: number[][] = [];
  let mest = 0;
  return () => {
    const h = v.hundar[i];
    p.push([h.x, h.y, h.z]);
    if (p.length > 3) p.shift();
    if (p.length === 3) mest = Math.max(mest, Math.hypot(...[0, 1, 2].map((k) => p[2][k] - 2 * p[1][k] + p[0][k])));
    return mest;
  };
};

test('klätterväggen: båda kommer upp från hela bladet, och ingen vänder sig tvärt', async () => {
  const v = await vid('melonvagen', 0), K = iDjungeln(v).klatter;
  for (const i of [0, 1] as const) for (const dx of [-1.1, -0.6, 0, 0.6, 1.1]) for (const vinkel of [0, Math.PI]) {
    stall(v, i ? 0 : 1, 9, -13);
    stall(v, i, -5 + dx, -22 - Math.sqrt(1.5 ** 2 - dx ** 2) + 0.45, 0.32);
    v.hundar[i].vinkel = vinkel;
    let fore = vinkel, mest = 0;
    kor(v, 4, () => {
      const nu = v.hundar[i].vinkel;
      if (K.pa[i]) mest = Math.max(mest, Math.abs(Math.atan2(Math.sin(nu - fore), Math.cos(nu - fore))));
      fore = nu;
      const s = { ...STILLA, z: -1 };
      return i ? [STILLA, s] : [s, STILLA];
    }, () => v.hundar[i].y > 4.2);
    expect([i, dx, v.hundar[i].y > 4.2, mest < 0.8]).toEqual([i, dx, true, true]);
    kor(v, 1, () => [STILLA, STILLA]);
  }
});

test('skallerfrukterna: har den stora hamnat på klippan igen hämtar huvudet henne en gång till', async () => {
  const v = await vid('gungan', 0), S = iDjungeln(v).skallra;
  stall(v, 0, -4, -61.3, 3);
  stall(v, 1, 3.8, -38.7, 4.4);
  kor(v, 2, () => [STILLA, STILLA]);
  expect([S.klar, v.moment()?.id]).toEqual([false, 'skallran']);
  expect(tva(v, 90, 'skallran')).toBeLessThan(80);
});

test('skallerfrukterna: ett skall lyfter huvudet mjukt', async () => {
  const v = await vid('skallran', 0), S = iDjungeln(v).skallra;
  stall(v, 0, -5, -44, 3.9);
  stall(v, 1, 4, -39, 4.4);
  kor(v, 3, () => [STILLA, { ...STILLA, formaga: +(v.stegNr % 30 === 0) }], () => S.pa !== null && v.hundar[1].ombord === 'hals');
  expect(v.hundar[1].ombord).toBe('hals');
  const mat = ryck(v, 1);
  kor(v, 12, () => (mat(), [{ ...STILLA, formaga: +(v.stegNr % 40 === 0) }, STILLA]));
  expect(mat()).toBeLessThan(0.2);
});

test('gungan: den som har blivit kvar kommer över, i en bubbla eller med huvudet', async () => {
  // Den stora blev kvar när den lilla flög över.
  const v = await vid('ritten', 0), G = iDjungeln(v).gunga;
  stall(v, 0, -1.7, -84);
  stall(v, 1, 1.1, -64.9, 3);
  kor(v, 12, () => [STILLA, STILLA], () => v.hundar[1].z < -83 && v.hundar[1].paMarken);
  expect(v.hundar[1].z).toBeLessThan(-83);
  // Båda är tillbaka på klippan.
  stall(v, 0, -1.1, -64.9, 3);
  stall(v, 1, 1.1, -64.9, 3);
  kor(v, 0.5, () => [STILLA, STILLA]);
  expect([G.lage, v.moment()?.id]).toEqual(['vilar', 'gungan']);
  expect(tva(v, 60, 'gungan')).toBeLessThan(50);
});

test('gungan: den som alltid hoppar lite för sent kommer över ändå, efter några missar', async () => {
  for (const i of [0, 1] as const) {
    const v = await vid('gungan', 0), G = iDjungeln(v).gunga, spelaren = new Kompis(true), ai = new Kompis(), svar: number[] = [];
    v.ensam = i;
    kor(v, 60, () => {
      const s = spelaren.las(v, i), d = ai.las(v, i ? 0 : 1);
      // Den ser att det är dags och trycker en halv sekund senare.
      svar.push(+(G.lage === 'gungar' && !G.y[i] && s.hopp > 0));
      const jag = G.lage === 'gungar' ? { ...s, hopp: svar.at(-31) ?? 0 } : s;
      return i ? [d, jag] : [jag, d];
    }, () => G.lage === 'klar');
    expect([i, G.lage]).toEqual([i, 'klar']);
  }
});

test('gungan: den som står kvar på en udde på andra sidan räknas som över', async () => {
  for (const jag of [0, 1] as const) {
    const v = await vid('ritten', 0), ai = new Kompis(), annan = jag ? 0 : 1;
    v.ensam = jag;
    stall(v, annan, -1.7, -85);
    stall(v, jag, 6, -81.4);
    let plask = 0;
    kor(v, 20, () => { const a = ai.las(v, annan); return jag ? [a, STILLA] : [STILLA, a]; }, () => { plask += +(v.hundar[annan].y < -1); return false; });
    expect([jag, v.moment()?.id, plask]).toEqual([jag, 'sten0', 0]);
  }
});

test('gungan: datorns hund kommer upp var den än stannar', async () => {
  for (const jag of [0, 1] as const) for (const [x, z] of [[1.07, -64.8], [1.5, -64.3], [0.4, -65.4]]) {
    const v = await vid('gungan', 0), G = iDjungeln(v).gunga, ai = new Kompis();
    v.ensam = jag;
    stall(v, jag, jag ? 0.9 : -0.9, -65.4, 3);
    stall(v, jag ? 0 : 1, jag ? -x : x, z, 3);
    kor(v, 14, () => { const p = { ...STILLA, formaga: +(!v.hundar[jag].ombord && v.stegNr % 30 === 0) }, a = ai.las(v, jag ? 0 : 1); return jag ? [a, p] : [p, a]; }, () => G.lage !== 'vilar');
    expect([jag, x, z, G.lage]).toEqual([jag, x, z, 'lyfter']);
  }
});

test('ritten: galoppen börjar utan ryck', async () => {
  const v = await vid('ritten', 0), R = iDjungeln(v).ritt, k = [new Kompis(true), new Kompis(true)];
  kor(v, 90, () => [k[0].las(v, 0), k[1].las(v, 1)], () => R.nu < 0 && R.lage === 'gar');
  R.djur[0].z = R.d.galopp.fran;
  R.djur[1].z = R.d.galopp.fran + 0.39;
  kor(v, 0.05, () => [STILLA, STILLA], () => R.lage === 'galopp');
  const mat = [ryck(v, 0), ryck(v, 1)];
  kor(v, 3, () => (mat.forEach((m) => m()), [k[0].las(v, 0), k[1].las(v, 1)]));
  expect(Math.max(...mat.map((m) => m()))).toBeLessThan(0.1);
});

/** Kör tills de bär ägget mellan sig. */
const lyft = async () => {
  const v = await vid('agget'), A = iDjungeln(v).agg, k = [new Kompis(true), new Kompis(true)];
  kor(v, 60, () => [k[0].las(v, 0), k[1].las(v, 1)], () => A.lage === 'bars');
  expect(A.lage).toBe('bars');
  return { v, A };
};

test('ritten: den som hamnar på fel sida efter galoppen bärs över', async () => {
  for (const fel of [[0], [1], [0, 1]]) {
    const v = await vid('agget');
    for (const i of [0, 1] as const) stall(v, i, i ? 1.5 : -1.5, fel.includes(i) ? -186 : -368);
    kor(v, 14, () => [STILLA, STILLA], () => v.hundar.every((h) => h.z < -363 && !h.bubbla && h.paMarken));
    expect([fel, v.hundar.map((h) => h.z < -363)]).toEqual([fel, [true, true]]);
  }
});

test('helikoptern: hamnar Kåda på Echos rygg hoppar hon ner och hjälper till', async () => {
  const v = await vid('helikoptern'), k = [new Kompis(true), new Kompis(true)];
  // Lianerna är borta, och hon ska till snöret på andra sidan: rakt över Echo, och där tar det stopp.
  Object.assign(iDjungeln(v).heli, { lage: 'startar', loss: 4, tid: 0 });
  stall(v, 0, -2.5, -1100.39, 17.4);
  stall(v, 1, -2.73, -1100.37, 18.21);
  kor(v, 60, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.klar || v.moment()?.id !== 'helikoptern');
  expect(v.klar || v.moment()?.id !== 'helikoptern').toBe(true);
});

test('ägget: ingen går ner bredvid stocken, hur snett de än kommer', async () => {
  for (const x of [-6, 6]) {
    const { v, A } = await lyft();
    stall(v, 0, x - 1.4, -399);
    stall(v, 1, x + 1.4, -399);
    let lagst = 0;
    kor(v, 14, () => { lagst = Math.min(lagst, v.hundar[0].y, v.hundar[1].y); return [{ ...STILLA, z: -1 }, { ...STILLA, z: -1 }]; }, () => A.vidHopp);
    expect([x, lagst > -0.3, A.vidHopp]).toEqual([x, true, true]);
  }
});

test('ägget: har den ena gått före runt häcken hittar de vägen ihop', async () => {
  for (const [liten, stor] of [[[-1.33, -394.1], [1.33, -391.8]], [[-1.33, -391.9], [1.33, -394.2]]]) for (const dator of [0, 1] as const) {
    const { v } = await lyft(), k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
    v.ensam = dator ? 0 : 1;
    stall(v, 0, liten[0], liten[1]);
    stall(v, 1, stor[0], stor[1]);
    kor(v, 25, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.hundar.every((h) => h.z < -396));
    expect([dator, v.hundar.every((h) => h.z < -396)]).toEqual([dator, true]);
  }
});

test('ägget: har de bytt sida med varandra kommer de över floden ändå', async () => {
  const { v, A } = await lyft(), k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, -0.2, -399.5);
  stall(v, 1, -2.5, -399.5);
  kor(v, 40, () => [k[0].las(v, 0), k[1].las(v, 1)], () => A.sten >= A.d.stenar.length);
  expect(A.sten).toBe(A.d.stenar.length);
});

test('ägget: den som har fått gå tillbaka kommer över floden utan ägget', async () => {
  for (const dator of [0, 1] as const) {
    const v = await vid('chilin'), k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
    v.ensam = dator ? 0 : 1;
    stall(v, 0, -0.6, -396);
    stall(v, 1, 0.9, -396);
    kor(v, 40, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.hundar.every((h) => h.z < -430));
    expect([dator, v.hundar.map((h) => h.z < -430)]).toEqual([dator, [true, true]]);
  }
});

test('lavan: Kåda tar källan som behövs, även när den andra är närmare', async () => {
  const v = await vid('lavan'), L = iDjungeln(v).lava, S = L.stor;
  // Ön i mitten har två källor för henne: en mot vännen bakom, och en framåt.
  const o = L.d.oar[2], x = L.d.ut - 1.2, z = (o[0] + o[1]) / 2;
  for (const [van, gap] of [[1, 1], [2, 2]]) for (const dz of [-0.5, 0.5]) {
    stall(v, S, x, z + dz);
    stall(v, S ? 0 : 1, -0.5, (L.d.oar[van][0] + L.d.oar[van][1]) / 2);
    kor(v, 0.5, () => [STILLA, STILLA]);
    kor(v, 0.4, () => (S ? [STILLA, { ...STILLA, hallerFormaga: true }] : [{ ...STILLA, hallerFormaga: true }, STILLA]));
    const n = +v.hundar[S].fast.replace('vatten', '');
    expect([van, dz, v.hundar[S].fast !== '', L.kallor[n]?.gap]).toEqual([van, dz, true, gap]);
    kor(v, 0.5, () => [STILLA, STILLA]);
  }
});

test('lavan: den som har sprungit två öar före får hjälpa vännen över ändå', async () => {
  const oar = iDjungeln(await vid('lavan')).lava.d.oar, mitt = (k: number) => (oar[k][0] + oar[k][1]) / 2;
  // Echo är före på en ö, Kåda är före, och Echo är redan ute på plattan.
  for (const [liten, stor] of [[4, 1], [1, 4], [6, 4]]) {
    const v = await vid('lavan'), L = iDjungeln(v).lava, k = [new Kompis(true), new Kompis(true)];
    stall(v, L.liten, 0.4, liten > 5 ? L.z : mitt(liten));
    stall(v, L.stor, -0.4, mitt(stor));
    const tid = kor(v, 60, () => [k[0].las(v, 0), k[1].las(v, 1)], () => L.bytt);
    expect([liten, stor, L.bytt, tid < 50]).toEqual([liten, stor, true, true]);
  }
});

test('lavan: den som ramlar av plattan landar mjukt på den igen', async () => {
  for (const i of [0, 1] as const) {
    const v = await vid('plattan'), L = iDjungeln(v).lava, k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, -1.4, L.d.oar.at(-1)![0] - 1.5);
    stall(v, 1, 1.4, L.d.oar.at(-1)![0] - 1.5);
    kor(v, 40, () => [k[0].las(v, 0), k[1].las(v, 1)], () => L.bytt && L.paVag && v.hundar.every((h) => L.paPlattan(h)) && L.d.platta.z0 - L.z > 1);
    expect(L.paVag).toBe(true);
    const mat = ryck(v, i), h = v.hundar[i];
    stall(v, i, 3.4, L.z, -0.3);
    kor(v, 0.1, () => [STILLA, STILLA]);
    kor(v, 3, () => (mat(), [STILLA, STILLA]), () => h.paMarken && h.y > 0);
    kor(v, 0.2, () => (mat(), [STILLA, STILLA]));
    expect([i, L.paPlattan(h), h.y > 0, mat() < 0.25]).toEqual([i, true, true, true]);
  }
});

test('lianerna: är den ena kvar före den tjocka lianen hämtas den även om vännen redan hänger i nästa', async () => {
  for (const i of [0, 1] as const) {
    const v = await vid('lianerna'), T = iDjungeln(v).lian, van = i ? 0 : 1, h = v.hundar[i];
    stall(v, i, i ? 1 : -1, -713);
    stall(v, van, T.d.lianer[van === T.stor ? 4 : 3].x, T.d.plan[2].z1 + 0.9);
    kor(v, 3, () => [STILLA, STILLA].map((s, k) => ({ ...s, formaga: +(k === van) })) as [Styrning, Styrning], () => v.hundar[van].ombord === 'lian');
    expect([i, v.hundar[van].ombord]).toEqual([i, 'lian']);
    // Den som är kvar trycker och trycker.
    kor(v, 9, () => { const s = [STILLA, STILLA].map((q) => ({ ...q })); s[i].formaga = +(v.stegNr % 30 === 0); return s as [Styrning, Styrning]; }, () => h.z < T.d.plan[2].z0 && !h.bubbla && h.paMarken);
    expect([i, h.z < T.d.plan[2].z0, h.y > -0.1]).toEqual([i, true, true]);
  }
});

test('lianerna: den lilla fångas mjukt, även om vännen gungar olika', async () => {
  for (const lutar of [-1, 0, 1]) {
    const v = await vid('lianerna'), T = iDjungeln(v).lian, k = [new Kompis(true), new Kompis(true)], L = v.hundar[T.liten];
    stall(v, 0, -1.7, T.d.plan[2].z1 + 1.2);
    stall(v, 1, 1.7, T.d.plan[2].z1 + 1.2);
    const mat = ryck(v, T.liten);
    let fangad = false;
    kor(v, 40, () => {
      mat();
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
      if (v.egna && iDjungeln(v).skutt.nu[T.liten] && !L.ombord) s[T.stor] = { ...s[T.stor], z: lutar, hallerFormaga: true };
      fangad ||= L.ombord === 'fangad';
      return s;
    }, () => fangad);
    kor(v, 0.1, () => (mat(), [k[0].las(v, 0), k[1].las(v, 1)]));
    expect([lutar, fangad, mat() < 0.4]).toEqual([lutar, true, true]);
  }
});

test('lianerna: den som alltid trycker för sent kommer över ändå, efter några missar', async () => {
  for (const jag of [0, 1] as const) {
    const v = await vid('lianerna'), k = [new Kompis(jag === 0), new Kompis(jag === 1)], ko: Styrning[] = [];
    v.ensam = jag;
    let fore = 0;
    const tid = kor(v, 150, () => {
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning], h = v.hundar[jag];
      ko.push(s[jag]);
      const sen = ko.length > 26 ? ko.shift()! : STILLA, hopp = h.ombord ? +(!!sen.hopp && !fore) : s[jag].hopp;
      fore = sen.hopp;
      s[jag] = { ...s[jag], hopp, formaga: sen.formaga, hallerFormaga: sen.hallerFormaga };
      return s;
    }, () => v.moment()?.id !== 'lianerna');
    expect([jag, tid < 110]).toEqual([jag, true]);
  }
});

test('hoppbönorna: den som blev kvar när vännen kom upp på annat sätt hämtas till den', async () => {
  for (const [i, x, y, z] of [[0, 3, 8.7, -1083.5], [1, 3, 8.7, -1083.5], [0, 2, 17.4, -1097], [1, 2, 17.4, -1097]] as const) {
    const v = await vid('bonorna'), van = v.hundar[i], jag = v.hundar[i ? 0 : 1];
    stall(v, i, x, z, y);
    stall(v, i ? 0 : 1, -4.3, -1070, 0);
    kor(v, 14, () => [STILLA, STILLA], () => jag.y > y - 0.3 && jag.paMarken);
    expect([i, y, jag.y > y - 0.4, Math.hypot(jag.x - van.x, jag.z - van.z) < 4]).toEqual([i, y, true, true]);
    expect(tva(v, 80, 'bonorna')).toBeLessThan(70);
  }
});

/** Vid lianerna, där den lilla redan har varit över och skällt loss den sista lianen. */
const lossad = async () => {
  const v = await vid('lianerna'), T = iDjungeln(v).lian, P = T.d.plan;
  T.lossad = true;
  T.over[T.liten] = true;
  return { v, T, P, L: v.hundar[T.liten], S: v.hundar[T.stor] };
};
test('lianerna: är den stora redan över hjälper ingen den lilla i den fjärde lianen, så den kommer ner och bubblan hämtar den', async () => {
  for (const hanger of [false, true]) {
    const { v, T, P, L } = await lossad(), ai = new Kompis();
    stall(v, T.liten, T.d.lianer[3].x, P[2].z1 + 0.9);
    stall(v, T.stor, 0, P[3].z0 - 2.5);
    if (hanger) (T.l[3].pa = [T.liten]), (L.ombord = 'lian');
    const tid = kor(v, 25, () => [ai.las(v, 0), STILLA], () => T.klar);
    expect({ hanger, klar: T.klar }).toEqual({ hanger, klar: true });
    expect(tid).toBeLessThan(15);
  }
});
test('lianerna: datorns lilla hund väntar på andra sidan medan den stora gungar över, i stället för att be om bubblan tillbaka', async () => {
  const { v, T, P, L, S } = await lossad(), ai = new Kompis();
  stall(v, T.liten, 1.7, P[3].z0 - 1.5);
  stall(v, T.stor, T.d.lianer[4].x, P[2].z1 + 0.9);
  T.l[4].pa = [T.stor];
  S.ombord = 'lian';
  let bubbla = false;
  kor(v, 20, () => [ai.las(v, 0), STILLA], () => { bubbla ||= !!L.bubbla; return false; });
  expect({ bubbla, over: L.z < P[3].z0 }).toEqual({ bubbla: false, over: true });
});
test('lianerna: den lossade lianen svingar ut så att den stora når den inom tio sekunder, när den lilla än skäller', async () => {
  for (const vantar of [0, 0.6, 1.2, 1.8, 2.4, 3, 3.6]) {
    const v = await vid('lianerna'), T = iDjungeln(v).lian, P = T.d.plan, S = v.hundar[T.stor], L = v.hundar[T.liten], ai = new Kompis(true);
    T.over[T.liten] = true;
    stall(v, T.liten, T.d.knopp[0], P[3].z0 - 1.6);
    stall(v, T.stor, T.d.lianer[4].x, P[2].z1 + 0.9);
    T.l[4].pa = [T.stor];
    S.ombord = 'lian';
    const tid = kor(v, 30, (n) => [{ ...STILLA, formaga: +(n >= (3 + vantar) / INST.steg && !T.lossad) }, ai.las(v, 1)], () => S.z < P[3].z0 && S.paMarken) - 3 - vantar;
    expect({ vantar, over: S.z < P[3].z0, lilla: L.z < P[3].z0 }).toEqual({ vantar, over: true, lilla: true });
    expect(tid).toBeLessThan(10);
  }
});

test('melonen: från en udde vid sidan om går datorns hund tillbaka till melonens halvor och över', async () => {
  let platser = 0;
  for (const i of [0, 1] as const) for (const x of [-14, -13, -11.5, -10, -8, -2, 1, 4, 6, 8, 10, 11, 12, 13, 14]) {
    const v = await vid('melonvagen', 0), h = v.hundar[i], ai = new Kompis(true);
    stall(v, i ? 0 : 1, -5, -28, 4.4);
    // Så långt ut på udden som det finns mark.
    let z = -12;
    while (z > -16.5 && (v.golvet(i, x, z - 0.6, 0.5) ?? -9) > -0.3) z -= 0.3;
    if (z > -13.5) continue;
    platser++;
    stall(v, i, x, z);
    kor(v, 14, () => { const s = ai.las(v, i); return i ? [STILLA, s] : [s, STILLA]; }, () => h.y > 4 && h.z < -24);
    expect([i, x, h.y > 4 && h.z < -24]).toEqual([i, x, true]);
  }
  expect(platser).toBeGreaterThan(3);
});
