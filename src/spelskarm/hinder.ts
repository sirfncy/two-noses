import * as THREE from 'three';
import type { Hinder, Humla } from '../regler/bana';
import { blomform, boll, farga, ihop, malat, pa, ror, sak, slump } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, GRON = ['#4da63a', '#6fc045', '#3f9a3c', '#83cc52'], GULD = '#ffd257', KLASAR = ['#b48cf2', '#cbaaff', '#ff9ec4', '#a57be8'];
export const solros = (x: number, z: number, topp: number, i: number, s = 1) => [pa(blomform(topp + 3, 2.1 * s, '#ffcb2e', '#6b4226', 16), x, -3, z, [0, (slump(i, 5) - 0.5) * 0.5, 0])];

/** En öppen blomma som vänder sig mot kameran. */
function blomma(r: number, f: string, mitt = '#ffb52e'): G {
  return ihop([...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * P * 2 + 0.3; return pa(boll(r * 0.5, f, 7), Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, 0, [0, 0, a], [1.05, 0.72, 0.35]); }), pa(boll(r * 0.32, mitt, 7), 0, 0, r * 0.12, [0, 0, 0], [1, 1, 0.6])]);
}
/** Ett löv som är vikt på mitten, så att halvorna fångar ljuset olika. Spetsen pekar åt x och lyfter lite mot kameran. Utan `vik` är det platt. */
function lov(l: number, f: string, vik = 1): G {
  const p: number[] = [], c = new THREE.Color(f), N = 5, lyft = (u: number) => 0.14 * l * u * vik, mitt = (u: number) => [u * l, 0, lyft(u) + 0.13 * l * vik * Math.sin(P * (0.1 + u * 0.88))], kant = (u: number, s: number) => [u * l, s * 0.3 * l * Math.sin(P * u ** 0.72), lyft(u)];
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const [a, b, d, e] = [mitt(i / N), mitt((i + 1) / N), kant((i + 1) / N, s), kant(i / N, s)];
    for (const q of [...(i < N - 1 ? (s > 0 ? [a, b, d] : [a, d, b]) : []), ...(i ? (s > 0 ? [a, d, e] : [a, e, d]) : [])]) p.push(...q);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), k = new THREE.Color();
  g.computeVertexNormals();
  return farga(g, (x, y) => k.copy(c).multiplyScalar((0.74 + 0.36 * (x / l)) * (y < 0 ? 0.88 : 1.04)));
}
/** En kvist löv i en solfjäder. a är riktningen den pekar åt. Varje löv har en mörkare kant bakom sig, som ett penseldrag. */
const kvist = (x: number, y: number, l: number, a: number, nr: number, z: number, antal = 4) => Array.from({ length: antal }, (_, i): G[] => {
  const v = a + (i / (antal - 1) - 0.5) * 2 + (slump(nr, i) - 0.5) * 0.35, s = l * (0.78 + 0.3 * Math.sin((P * (i + 0.5)) / antal)), z1 = z + 0.05 + (i % 2) * 0.05;
  return [pa(lov(s * 1.2, '#347f38', 0), x - Math.cos(v) * s * 0.08, y - Math.sin(v) * s * 0.08, z + 0.016 + i * 0.003, [0, 0, v]), pa(lov(s, GRON[(nr + i) % 4]), x, y, z1, [0, 0, v])];
}).flat();
/** DJUPT är hur långt under vattenytan buskarna fortsätter, TAK hur högt de som hänger når och FRAM var framsidan ligger. */
const STEG = 0.36, VATTEN = -1.15, DJUPT = 0.5, TAK = 20, FRAM = 1.18;
const steg = (a: number, b: number, langd = STEG) => { const n = Math.max(2, Math.round(Math.abs(b - a) / langd)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
type P2 = [number, number];
/** Gör en slät bana bulig som kanten på en rund buske. Bulorna går aldrig utanför banan, som ska gå medsols. */
function bulig(bana: THREE.Path, n: number, langd = STEG): P2[] {
  const L = bana.getLength(), p = bana.getSpacedPoints(Math.round(L / langd)), b = Array.from({ length: Math.ceil(L / 2) + 2 }, (_, i) => ({ s: i * 2 + (slump(i, n) - 0.5) * 0.7 * Math.min(1, i), r: 1.35 + slump(i, n + 3) * 0.45, topp: -slump(i, n + 6) * 0.4 }));
  return p.map((q, i) => {
    const s = (i / (p.length - 1)) * L, fram = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), ut = Math.max(-1.5, ...b.map((k) => (Math.abs(s - k.s) < k.r ? k.topp - k.r + Math.sqrt(k.r ** 2 - (s - k.s) ** 2) : -9)));
    return [q.x - fram.y * ut, q.y + fram.x * ut];
  });
}
/** Avståndet mellan raderna framåt, hur långt in från kanten de börjar och hur höga de är. Varje rad är en buske som står framför den förra och skuggar den. */
const LAGER = 0.17, IN = [0, 2.4, 4.9, 7.5, 10.2, 13], HOJD = 3.7, MORK = new THREE.Color('#2b7d3a'), SKUGGA = new THREE.Color('#1c5a30');
/** Färgen i en rad: ljus i kanten och mörkare jämnt inåt. */
const tonen = (rad: number, kant: number, inat: number) => { const ljus = new THREE.Color(rad % 2 ? '#86cd57' : '#74c24d'), c = new THREE.Color(); return (y: number) => c.copy(ljus).lerp(MORK, Math.max(0, Math.min(1, (kant - y) / inat))); };
/** En platt buske med buliga kanter. `z` är framsidan. */
function kropp(rand: P2[], z: number, ton: (y: number) => THREE.Color, runda = 1): G {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(rand.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.4, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.26, bevelSegments: runda, curveSegments: 1 });
  return farga(g.translate(0, 0, z - 0.66), (_x, y) => ton(y));
}
/** Skuggan som en rad ger raden bakom. Den är mörkast intill kanten och tonar ut i färgen som finns där, även åt sidorna. `ut` är hållet kanten vetter åt, och `hel` är sidan där skuggan fortsätter i den andra halvan. */
function skuggan(kant: P2[], ut: 1 | -1, z: number, bakom: (y: number) => THREE.Color, hel = 0): G {
  const p: number[] = [], c: number[] = [], sista = kant.length - 1;
  const rad = ([x, y]: P2, i: number) => { const s = Math.min(1, hel < 0 ? 1 : i / 3, hel > 0 ? 1 : (sista - i) / 3); return [[-0.15, s], [0.17, s], [0.9, 0]].map(([d, m]) => { const h = y + ut * d; return { p: [x, h, z], c: bakom(h).clone().lerp(SKUGGA, m).toArray() }; }); };
  for (let i = 1; i < kant.length; i++) {
    const a = rad(kant[i - 1], i - 1), b = rad(kant[i], i);
    for (let k = 0; k < 2; k++) for (const q of ut > 0 ? [a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1]] : [a[k], b[k + 1], b[k], a[k], a[k + 1], b[k + 1]]) p.push(...q.p), c.push(...q.c);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
/** Häcken med sina konturer, och löven och skuggorna som är målade ovanpå. */
function hacken(del: G[], malade: G[], kant: number) {
  const g = sak(ihop(del), kant), m = new THREE.Mesh(ihop(malade), malat);
  m.receiveShadow = true;
  return g.add(m);
}
/** Där busken möter vattnet bildar rundade grenar en ojämn kant. y är vattenytan. */
const strandkant = (x0: number, x1: number, y: number, n: number, z = 0) => steg(x0, x1, 1.45).map((x, i) => pa(boll(0.8 + slump(i, n) * 0.5, GRON[(i + n) % 3], 9), x, y + 0.05, 1 + z, [0, i, 0], [1.25, 0.62, 0.55]));
const STORA = ['#ff8fb5', '#fff6e2', '#b48cf2'];

/** Tät grönska på ena sidan av öppningen. upp = 1 växer ur vattnet, -1 hänger ner uppifrån. Kanten mot öppningen ligger på y = 0 och den andra änden `djup` därifrån. */
function gronska(bredd: number, upp: 1 | -1, djup: number, n: number) {
  const B = bredd + 3.6, R = 1.8, del: G[] = [], malade: G[] = [], rader = IN.filter((d) => !d || d < djup - 1.2), forst: P2[] = [];
  let ton = tonen(0, 0, 1);
  // Varje rad är lite bredare än den bakom, som när en buske breder ut sig.
  rader.forEach((d, k) => {
    const b = B + k * 0.28, sist = k === rader.length - 1, in0 = d + (upp < 0 && !k ? 1.15 : 0), ner = sist ? djup - in0 : HOJD, z = FRAM + k * LAGER;
    // Den som hänger syns över de andra häckarna på långt håll. Därför är den rund även upptill.
    const rund = upp < 0 && sist, bana = new THREE.Path().moveTo(-b, rund ? R - ner : -ner).lineTo(-b, -R).quadraticCurveTo(-b, 0, -b + R, 0).lineTo(b - R, 0).quadraticCurveTo(b, 0, b, -R).lineTo(b, rund ? R - ner : -ner);
    if (rund) bana.quadraticCurveTo(b, -ner, b - R, -ner).lineTo(-b + R, -ner).quadraticCurveTo(-b, -ner, -b, R - ner);
    const rand = bulig(bana, n + k * 17, k ? 0.5 : STEG).map(([x, y]): P2 => [x, upp * (y - in0)]);
    // Den översta raden kan vara så låg att båda dess kanter är nära. Bara den som vetter mot öppningen ger skugga.
    const kant = rand.filter(([x, y]) => Math.abs(x) < b - 0.8 && upp * y > -in0 - (rund ? Math.min(1.9, ner / 2) : 1.9)).sort((p, q) => p[0] - q[0]), vid = (x: number) => kant.reduce((p, q) => (Math.abs(q[0] - x) < Math.abs(p[0] - x) ? q : p))[1], bakom = ton;
    // Färgen räknas inåt från kanten, åt samma håll som raden växer.
    const den = tonen(k, 0, Math.max(3.4, ner)), har = (ton = (y: number) => den(upp * y + in0));
    del.push(kropp(upp > 0 ? rand : [...rand].reverse(), z, har, k ? 1 : 2));
    if (k) malade.push(skuggan(kant.filter(([x]) => Math.abs(x) < b - 1.5), upp, z - LAGER + 0.012, bakom));
    else forst.push(...kant);
    for (let i = 0, x = -b + 1; x < b - 0.8; i++, x += 1 + slump(i, n + k + 1) * 1.3) malade.push(...kvist(x, vid(x) - upp * (0.3 + slump(i, n + k + 2) * 0.3), 0.66 + slump(i, n + k + 4) * 0.36, upp * (P / 2) + (slump(i, n + k + 5) - 0.5) * 1.1, i + k, z, 3 + (i % 3)));
    // Några löv längre in, så att ytan inte är tom.
    if (ner > 2.8) for (let i = 0, x = -b + 1.7; x < b - 1.4; i++, x += 2.1 + slump(i, n + k + 21) * 1.6) malade.push(...kvist(x, vid(x) - upp * (1.35 + slump(i, n + k + 22) * 0.5), 0.46 + slump(i, n + k + 24) * 0.2, upp * (P / 2) + (slump(i, n + k + 25) - 0.5) * 2.2, i + k + 2, z, 3));
  });
  /** Kantens höjd vid x, och hur långt fram buskarna är så långt in från kanten. */
  const y = (x: number) => forst.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a))[1], framme = (d: number) => FRAM + LAGER * (rader.filter((q) => q < d + 0.7).length - 1);
  // En gul rad blommor längs kanten ringar in öppningen.
  for (let i = 0, x = -B + 1.1; x < B - 0.9; i++, x += 1.25 + slump(i, n + 7) * 0.5) del.push(pa(blomma(0.42 + slump(i, n + 8) * 0.14, i % 4 === 3 ? '#fff6e2' : GULD, i % 4 === 3 ? '#ffb52e' : '#e58a2e'), x, y(x) - upp * 0.22, FRAM + 0.36, [0, 0, slump(i, 9) * 2]));
  if (upp < 0) {
    // Klasarna hänger ner till öppningens kant, i en grov gren som slingrar sig tvärs över och ut på sidorna.
    for (let i = 0, x = -B + 1.6; x < B - 1.2; i++, x += 2.35 + slump(i, n + 10) * 0.6) {
      const y0 = y(x) + 0.35, varv = 6, l = Math.min(1.45 + slump(i, n + 11) * 0.25, y0 - 0.12);
      for (let r = 0; r < varv; r++) { const q = r / (varv - 1), br = 0.34 * (1 - q * 0.8); for (const s of r < 4 ? [-1, 1] : [0]) del.push(pa(boll(0.25 - q * 0.1, KLASAR[(i + r) % 4], 7), x + s * br * 0.75 + (slump(r, i) - 0.5) * 0.08, y0 - q * l, FRAM + 0.34 + (s ? 0 : 0.05), [0, 0, 0], [1, 0.95, 0.75])); }
    }
    const gren = (h: number, v: number, r: number, f: string, z: number) => ror(Array.from({ length: 15 }, (_, i): [number, number, number] => [(i / 14) * 2 * (B + 2.5) - B - 2.5, h + Math.sin(i * 1.7 + n + v) * (0.7 + v * 0.3), z + Math.sin(i * 2.3 + v) * 0.17]), r, f, 44);
    del.push(gren(3.7, 0, 0.26, '#8a5f3a', framme(4.4) + 0.42), gren(3.5, 1.4, 0.16, '#a5774a', framme(4.4) + 0.36));
  } else {
    del.push(...strandkant(-B - 0.4, B + 0.4, DJUPT - djup, n, framme(djup) - FRAM));
    for (let i = 0; i < 9; i++) { const x = ((i + slump(i, n + 12)) / 9 - 0.5) * 2 * (B - 2), d = 1.4 + slump(i, n + 13) * Math.min(4, djup - 3.5); del.push(pa(blomma(0.6 + slump(i, 14) * 0.25, STORA[i % 3]), x, y(x) - d, framme(d) + 0.34, [0, 0, i])); }
  }
  return hacken(del, malade, 0.055);
}

/** En tät häck med ett runt hål i. Den är delad mitt i hålet, så att halvorna kan dra sig isär. Allt mäts från hålets mitt, `sida` pekar utåt. */
function tunnel(o: Hinder, n: number, sida: 1 | -1) {
  const hy = o.y + 0.2, rx = o.rx + 0.7, ry = o.ry + 0.9, B = 14 - sida * o.x, R = 3, TOPP = 17.5, BOTTEN = VATTEN - DJUPT, x = (u: number) => o.x + sida * u;
  const runt = (a: number, q = 1): P2 => [x(Math.cos(a) * rx * q), hy + Math.sin(a) * ry * q], fri = (u: number, y: number, luft: number) => Math.hypot(u / (rx + luft), (y - hy) / (ry + luft)) > 1;
  const del: G[] = [], malade: G[] = [], rader = [0, 2.9, 5.7, 8.4, 11, 13.5, 15.8].filter((d) => TOPP - d > VATTEN + 1.6), framme = (y: number) => FRAM + LAGER * (rader.filter((d) => TOPP - d > y - 0.7).length - 1);
  // Längst in är häcken mörk. Den syns bara i hålets kant, som därför får ett djup.
  const yttre = bulig(new THREE.Path().moveTo(0, TOPP - 2.4).lineTo(B - R - 0.8, TOPP - 2.8).quadraticCurveTo(B - 0.8, TOPP - 2.8, B - 0.8, TOPP - R - 2).lineTo(B - 0.8, BOTTEN), n + 20, 0.6), medsols = (p: P2[]) => (sida > 0 ? p : [...p].reverse());
  del.push(kropp(medsols([...yttre, [0, BOTTEN] as P2, [0, hy - ry] as P2, ...Array.from({ length: 17 }, (_, i): P2 => { const v = -P / 2 + ((i + 1) / 18) * P; return [Math.cos(v) * rx, hy + Math.sin(v) * ry]; }), [0, hy + ry] as P2].map(([u, y]): P2 => [x(u), y])), FRAM - LAGER, () => MORK));
  let ton = tonen(0, 0, 1);
  // Raderna uppifrån och ner. Varje rad står framför den förra, är lite bredare och är urtagen lite mer runt hålet.
  rader.forEach((d, k) => {
    const topp = TOPP - d, b = B - 0.5 + k * 0.25, vid = 0.12 + 0.2 * k, a = rx + vid, h = ry + vid, botten = k === rader.length - 1 ? BOTTEN : Math.max(BOTTEN, topp - HOJD - 0.4), z = FRAM + k * LAGER, bakom = ton;
    /** Hålets kant i den här raden vid höjden y, och vinkeln dit. */
    const vinkel = (y: number) => Math.asin(Math.max(-1, Math.min(1, (y - hy) / h))), oppen = (y: number) => a * Math.cos(vinkel(y));
    const u0 = Math.abs(topp - hy) < h ? oppen(topp) : 0, rand = bulig(new THREE.Path().moveTo(u0, topp).lineTo(b - R, topp - 0.6).quadraticCurveTo(b, topp - 0.6, b, topp - R).lineTo(b, botten), n + 20 + k * 13, k ? 0.5 : STEG)
      // Kanten går aldrig ner i hålet, för då delas ytan fel.
      .map(([u, y]): P2 => [u, topp > hy && u < a ? Math.max(y, hy + h * Math.sqrt(1 - (u / a) ** 2) + 0.15) : y]);
    const v0 = vinkel(botten), v1 = vinkel(topp - 0.45), ring = v1 - v0 < 0.05 ? [] : Array.from({ length: 15 }, (_, i): P2 => { const v = v0 + (i / 14) * (v1 - v0); return [Math.max(0, Math.cos(v) * a), hy + Math.sin(v) * h]; });
    const kant = rand.filter(([u, y]) => u < b - 0.8 && y > topp - 2.5), hojd = (u: number) => kant.reduce((p, q) => (Math.abs(q[0] - u) < Math.abs(p[0] - u) ? q : p))[1], den = tonen(k, topp, botten === BOTTEN ? Math.max(3.4, topp - BOTTEN) : HOJD);
    ton = den;
    del.push(kropp(medsols([...rand, [ring.length ? ring[0][0] : 0, botten] as P2, ...ring].map(([u, y]): P2 => [x(u), y])), z, den));
    if (k) { const s = kant.filter(([u, y]) => u < b - 1.4 && fri(u, y + 0.9, vid - 0.2) && fri(u, y + 0.2, vid - 0.2)).map(([u, y]): P2 => [x(u), y]).sort((p, q) => p[0] - q[0]); if (s.length > 1) malade.push(skuggan(s, 1, z - LAGER + 0.012, bakom, Math.abs(s[sida > 0 ? 0 : s.length - 1][0] - o.x) < 0.3 ? -sida : 0)); }
    // Löven sitter i kanten på varje rad, och de första ligger över skarven i mitten så att den inte syns.
    for (let i = 0, u = u0 ? u0 + 0.5 : 0; u < b - 0.9; i++, u += 1 + slump(i, n + k + 1) * 1.3) {
      const y = hojd(u) - 0.3 - slump(i, n + k + 2) * 0.3;
      if (fri(u, y + 0.3, 0.75 + vid)) malade.push(...kvist(x(u), y, 0.68 + slump(i, n + k + 4) * 0.36, P / 2 + (slump(i, n + k + 5) - 0.5) * 1.1, i + k, z, 3 + (i % 3)));
    }
    for (let i = 0, u = 0.9 + slump(k, n) * 0.8; u < b - 1.3; i++, u += 2.1 + slump(i, n + k + 21) * 1.6) {
      const y = hojd(u) - 1.45 - slump(i, n + k + 22) * 0.6;
      if (y > VATTEN + 0.8 && fri(u, y, 0.8 + vid)) malade.push(...kvist(x(u), y, 0.46 + slump(i, n + k + 24) * 0.2, P / 2 + (slump(i, n + k + 25) - 0.5) * 2.2, i + k + 2, z, 3));
    }
  });
  for (let i = 0; i < 7; i++) { const u = 1.6 + ((i + slump(i, n + 12)) / 7) * (B - 4), y = 1 + slump(i, n + 13 + sida) * (TOPP - 5); if (fri(u, y, 1.6)) del.push(pa(blomma(0.6 + slump(i, 14) * 0.25, STORA[i % 3]), x(u), y, framme(y) + 0.34, [0, 0, i])); }
  // Kransen sitter utanpå den rad som är längst fram vid hålet.
  const krans = framme(hy - ry) + 0.12;
  del.push(...strandkant(x(0.6), x(B + 0.4), VATTEN, n, framme(VATTEN) - FRAM), ror(Array.from({ length: 13 }, (_, i): [number, number, number] => [...runt(P / 2 - (i / 12) * P), krans]), 0.13, GULD, 24));
  for (let i = 0; i < 6; i++) { const [bx, by] = runt(P / 2 - ((i + 0.5) / 6) * P, 1.1); del.push(pa(blomma(0.44, i % 3 === 2 ? '#fff6e2' : GULD, i % 3 === 2 ? '#ffb52e' : '#e58a2e'), bx, by, krans + 0.15, [0, 0, i])); }
  return hacken(del, malade, 0.06);
}

/** Så många sekunder tar det för ett hinder att dra sig undan. Kameran kommer dit ungefär en sekund efter humlan. */
const RIDA = 0.7;
/** Allt humlan ska igenom. Så fort den är förbi drar sig hindret undan åt båda håll, som en ridå, annars skulle det skymma kameran. */
export function hindren(b: Varldsvy, h: Humla) {
  const forsta = b.bitar.length;
  const rida = (z: number, delar: { o: THREE.Object3D; x?: number; y?: number }[]) => {
    let tid = 0;
    b.uppdatera.push((_, dt) => {
      const q = b.v.humla;
      // Ridån tar fart och bromsar in. Med full fart på en gång hoppade häcken isär två meter i en enda bild.
      tid = Math.max(0, Math.min(1, tid + (q.framme || q.z < z - 0.9 ? dt : -dt) / RIDA));
      const f = tid * tid * (3 - 2 * tid);
      for (const { o, x = 0, y = 0 } of delar) o.position.set(x * f, y * f + (o.userData.y ?? 0), z);
    });
  };
  const pa_ = (o: THREE.Object3D, y: number, z: number) => ((o.userData.y = y), b.lagg(o, 0, y, z));
  h.hinder.forEach((o, n) => {
    const sidor = [-1, 1] as const;
    if (o.typ === 'solros') {
      rida(o.z, sidor.map((sida) => {
        const s: G[] = [];
        for (let x = -h.bredd - 5; x <= h.bredd + 5; x += 1.9) if ((x - o.x) * sida > o.rx + 0.9) s.push(...solros(x, 0, 7 + slump(x, n) * 6, Math.round(x + 20)));
        return { o: b.lagg(sak(ihop(s), 0.05), 0, 0, o.z), x: sida * 9 };
      }));
    } else if (o.typ === 'ranka') {
      const nere = o.y - o.ry - 0.4, uppe = o.y + o.ry + 0.4;
      rida(o.z, [{ o: pa_(gronska(h.bredd, -1, TAK - uppe, n + 3), uppe, o.z), y: 17 }, { o: pa_(gronska(h.bredd, 1, nere - VATTEN + DJUPT, n), nere, o.z), y: -17 }]);
    } else rida(o.z - 0.6, sidor.map((sida) => ({ o: b.lagg(tunnel(o, n, sida), 0, 0, o.z - 0.6), x: sida * 17 })));
  });
  for (let i = 0; i < 26; i++) {
    const z = h.z - 8 - i * 4.2, x = (i % 2 ? 1 : -1) * (h.bredd + 5 + slump(i, 7) * 9);
    b.lagg(sak(ihop(solros(0, 0, 5 + slump(i) * 9, i, 1.5)), 0.05), x, 0, z);
  }
  // Allt står i vattnet, där skuggorna ändå inte syns. Utan dem går flygturen fortare att rita.
  for (const q of b.bitar.slice(forsta)) q.g.traverse((o) => (o.castShadow = false));
}
