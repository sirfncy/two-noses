import * as THREE from 'three';
import { kant } from '../regler/bana';
import type { MaskinLage } from '../regler/maskiner';
import { boll, cyl, farga, hud, ihop, lada, malat, malatMaterial, pa, ring, sak, slump, vattenmaterial } from './former';
import { rormynning, vattentank } from './aker';
import { band as halmband, fyrbal, halmfarg, intehalm, losa } from './halm';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P2 = [number, number];
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Så långt bakom traktorns mitt vänder plogen upp jorden. */
const PLOG = 3.9;
/** Så fort fåran hinner ikapp när traktorn har kört vidare, i meter per sekund. */
const IKAPP = 9;

/**
 * Åkerns fåror: jorden reser sig bakom plogen, vattnet rinner efter genom hela rännan, ut i diket och lyfter flotten.
 * Alla fåror ligger i en enda form. Varje hörn vet hur många meter in på vägen det ligger, och skuggspråket visar allt fram till plogen.
 */
export function bevattning(vy: Varldsvy, q: MaskinLage) {
  const fram = { value: 0 }, vat = { value: 0 }, kritan = { value: 0 }, start: number[] = [];
  q.vagar.reduce((s, v) => (start.push(s), s + (v?.langd ?? 0)), 0);
  const sista = q.vagar.length - 1, bro = q.m.bro!, dike = bro.z + 5, delar: G[] = [], vatten: G[] = [], streck: G[] = [], fast: G[] = [];
  /** Den sista biten gräver vattnet själv, fram till diket. */
  const slut = q.vagar[sista]!, [ex] = slut.vid(slut.langd + 4), RANN = slut.vid(slut.langd)[1] - dike + kant(dike, ex);

  q.vagar.forEach((v, i) => {
    if (!v) return;
    const d = q.m.delar[i], upp = d.gor === 'plog' ? (d.upp ?? []) : [], L = v.langd + (i === sista ? RANN : 0.6);
    // Bitarna mellan gliporna, där grusvägen går över.
    const bitar: P2[] = [];
    let a = 0;
    for (const [f, t] of upp) (bitar.push([a, f + 0.2]), (a = t - 0.2));
    bitar.push([a, L]);
    // Där vägen korsar ligger en liten bro av plank. Där ska plogen vara uppe.
    for (const [f, t] of upp) fast.push(plankbro(v.vid, f - 0.1, t + 0.1));
    for (const [s0, s1] of bitar) {
      const f0 = s0 > 0 || i === 0, f1 = s1 < L;
      delar.push(faran(v.vid, s0, s1, start[i], f0, f1));
      vatten.push(rannil(v.vid, s0, s1, start[i]));
      for (let s = s0 + 0.5; s < Math.min(s1, v.langd) - 0.6; s += 1.7) streck.push(krita(v.vid, s, start[i]));
    }
  });
  // Där vattnet rinner ut över kanten.
  const [fx, fz] = [ex, dike - kant(dike, ex)];
  vatten.push(fall(fx, fz, start[sista] + slut.langd + RANN));

  const horn = (kod: string): [string, string] => ['attribute float bit;varying float vBit;uniform float fram;\n', `vBit=bit;${kod}\n`];
  const jord = new THREE.Mesh(ihop(delar), malatMaterial('fara', 'float penna=n3(vec3(vBit*.9,vQ.y*9.,3.))*.6+n3(vec3(vBit*4.,vQ.y*22.,1.))*.4;diffuseColor.rgb*=.74+.5*penna;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.17),smoothstep(.62,.7,penna)*smoothstep(.12,.2,vQ.y)*.55);', { huvud: 'varying float vBit;\n', uniformer: { fram }, horn: horn('float upp=smoothstep(0.,1.2,fram-bit);transformed.y=mix(-.4,position.y,upp*(2.-upp));') }));
  jord.receiveShadow = true;
  const backen = new THREE.Mesh(ihop(vatten), vattenmaterial('rannil', `
if(vBit+vTvar*vTvar*.55>fram)discard;
float flod=vBit-tid*2.2,s1=n3(vec3(flod*1.1,3.,vTvar*2.4)),s2=n3(vec3(flod*3.2,7.,vTvar*5.));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.96,1.),smoothstep(.56,.7,s1*.7+s2*.3)*.75);
float skum=smoothstep(.55,1.05,abs(vTvar)+s2*.35)+smoothstep(1.5,.2,fram-vBit+s2*.9)*step(fram,vSlut+90.);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.99,1.),clamp(skum,0.,1.)*.85);`, { huvud: 'varying float vBit,vTvar;uniform float fram;const float vSlut=1000.;\n', uniformer: { fram: vat }, horn: ['attribute float bit,tvar;varying float vBit,vTvar;\n', 'vBit=bit;vTvar=tvar;\n'] }));
  const linjen = new THREE.Mesh(ihop(streck), malatMaterial('krita', '', { uniformer: { fram: kritan }, horn: horn('transformed.y=mix(position.y,-.3,smoothstep(-.3,.3,fram-bit));') }));
  const grupp = new THREE.Group();
  grupp.add(jord, backen, linjen);
  // Tanken står utanför banan. Röret går ner i marken och kommer upp där den första fåran börjar.
  const [bx, bz] = q.vagar[0]!.vid(0), [bx2, bz2] = q.vagar[0]!.vid(0.5), borjan = pa(rormynning(0.42), bx - 0.15, 0, bz, [0, -Math.atan2(bz2 - bz, bx2 - bx), 0]);
  grupp.add(sak(ihop([...fast, borjan]), 0.04));
  vy.rot.add(grupp);
  const omr = q.m.omr;
  vy.bitar.push({ g: grupp, z: (omr[2] + omr[3]) / 2, d: omr[3] - omr[2] + 14 });
  vy.lagg(sak(vattentank(), 0.05), -15.2, 0, bz + 1.4);
  flotten();

  let skvatt = 0;
  vy.uppdatera.push((_, dt) => {
    const nu = q.nu, kor = q.del < q.vagar.length, plojt = kor ? start[q.del] + Math.max(0, q.f - PLOG) : q.faror;
    // Bakom en färdig del hinner fåran ikapp av sig själv.
    const mal = q.klar ? (q.vatten >= q.faror - 0.5 ? q.faror + RANN + 2 : q.faror) : plojt;
    fram.value = fram.value === 0 && q.klar ? mal : Math.min(mal, fram.value + IKAPP * dt);
    // Kritstrecken försvinner under traktorn.
    kritan.value = kor ? start[q.del] + (q.kopplad && q.igang ? q.f - (nu?.gor === 'plog' ? 1 : 0) : -1) : 1e4;
    if (q.del === 0 && q.f <= 0) kritan.value = -1;
    const rinner = q.klar && q.vatten >= q.faror - 0.01, vm = rinner ? q.faror + RANN + 4 : Math.min(q.vatten, fram.value - 1);
    vat.value = vat.value === 0 && q.klar ? vm : vat.value + klam(vm - vat.value, -40 * dt, 8 * dt);
    // Skvätt framför vattnet medan det rinner.
    skvatt -= dt;
    if (skvatt > 0 || vat.value > q.faror + RANN || vm - vat.value < 0.15 || !grupp.visible) return;
    skvatt = 0.09;
    const n = Math.max(0, start.findIndex((s, i) => vat.value < s + (q.vagar[i]?.langd ?? 0) + (i === sista ? RANN : 0))), [x, z] = q.vagar[n]!.vid(vat.value - start[n]);
    vy.puff(x, 0.15, z, Math.random() < 0.5 ? '#e4f9fd' : '#9fdcf5', 1, 1.8);
  });

  /** Flotten av halm ligger på sniskan i det torra diket och lyfts av vattnet. */
  function flotten() {
    const g = new THREE.Group(), balar: G[] = [], lost: G[] = [], { b, d } = bro, nx = 2, nz = 4;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const n = i * 4 + k, bb = b / nx - 0.08, bd = d / nz - 0.1, h = 0.8, lagg = (q: G) => pa(q, (i - (nx - 1) / 2) * (b / nx), -h / 2 - slump(n, 3) * 0.03, (k - (nz - 1) / 2) * (d / nz), [0, (slump(n, 5) - 0.5) * 0.05, 0]);
      balar.push(lagg(fyrbal(bb, h, bd, n)), ...halmband(bb, h, bd).map((q) => intehalm(lagg(q))));
      lost.push(...losa(bb * 0.5, 0.1, n, 9).map((q) => lagg(q.translate(0, h / 2 - 0.05, 0))));
    }
    for (const s of [-1, 0, 1]) balar.push(intehalm(pa(cyl(0.26, 0.28, d + 0.9, (_x, y) => (Math.abs(y) > d / 2 + 0.4 ? '#e8c79a' : '#8a5a34'), 14), s * (b / 2 - 0.5), -1.02, 0, [P / 2, 0, 0])));
    for (const s of [-1, 1]) for (const t of [-1, 1]) balar.push(intehalm(pa(ring(0.33, 0.06, '#c8503a'), t * (b / 2 - 0.5), -1.02, s * (d / 2 + 0.1))));
    g.add(sak(ihop(balar), 0.045, halmfarg), new THREE.Mesh(ihop(lost), malat));
    vy.lagg(g, bro.x, bro.topp, bro.z);
    vy.bitar.at(-1)!.d = d + 2;
    let y = q.dike >= 1 ? 0 : -0.62, lut = q.dike >= 1 ? 0 : 1, fart = 0;
    vy.uppdatera.push((t, dt) => {
      const lyft = klam((q.dike - 0.42) / 0.58), mal = -0.62 * (1 - lyft);
      // Den kommer loss med ett litet ryck och guppar sedan.
      fart += ((mal - y) * 26 - fart * 6) * dt;
      y += fart * dt;
      lut += ((lyft > 0.02 ? 0 : 1) - lut) * Math.min(1, dt * 2.2);
      const gupp = lyft >= 1 ? 1 : lyft * 0.6;
      g.position.y = bro.topp + y + Math.sin(t * 1.5) * 0.025 * gupp;
      g.rotation.set(-0.035 * lut + Math.sin(t * 1.1) * 0.006 * gupp, 0.05 * lut, 0.07 * lut + Math.sin(t * 1.35) * 0.012 * gupp);
    });
  }
}

type Vag = (s: number) => P2;
/** Mitten, höger om vägen och hur många meter in. */
function rader(vid: Vag, s0: number, s1: number, tvar: (s: number) => P2[], steg = 0.4) {
  const n = Math.max(2, Math.ceil((s1 - s0) / steg)), ut: [number, number, number][][] = [], bit: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, [x, z] = vid(s), [ax, az] = vid(Math.max(0, s - 0.25)), [bx, bz] = vid(s + 0.25), l = Math.hypot(bx - ax, bz - az) || 1, hx = -(bz - az) / l, hz = (bx - ax) / l;
    ut.push(tvar(s).map(([u, y]) => [x + hx * u, y, z + hz * u]));
    bit.push(s);
  }
  return { ut, bit };
}
/** En yta genom raderna, där varje hörn vet hur långt in det ligger. Färgen är mjuk mellan hörnen. */
function band(vid: Vag, s0: number, s1: number, start: number, tvar: (s: number) => P2[], farg: (kol: number, s: number) => string, steg?: number) {
  const { ut, bit } = rader(vid, s0, s1, tvar, steg), k = ut[0].length, g = hud(ut, false, false), c = new Float32Array(ut.length * k * 3), b = new Float32Array(ut.length * k), f = new THREE.Color();
  for (let i = 0; i < ut.length; i++) for (let j = 0; j < k; j++) {
    b[i * k + j] = start + bit[i];
    f.set(farg(j, bit[i])).toArray(c, (i * k + j) * 3);
  }
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3)).setAttribute('bit', new THREE.BufferAttribute(b, 1)).toNonIndexed();
}
/** Fåran: en mörk ränna mellan två vallar av uppvänd jord, med en tecknad kant ytterst. */
function faran(vid: Vag, s0: number, s1: number, start: number, f0: boolean, f1: boolean) {
  const FARG = ['#2f1a12', '#4f3020', '#8a5a34', '#b27c4a', '#7a4c2b', '#3f2416', '#38200f'], n = FARG.length - 1;
  const g = band(vid, s0, s1, start, (s) => {
    // Vallarna är knöliga och smalnar av i ändarna.
    const anda = Math.min(f0 ? klam((s - s0 + 0.25) / 0.7) : 1, f1 ? klam((s1 - s + 0.25) / 0.7) : 1), v = (r: number) => 0.82 + 0.3 * Math.sin(s * 3.1 + r * 2.4) * Math.sin(s * 1.27 + r) + 0.22 * slump(Math.round(s * 5), r + 2);
    const sida = (r: number): P2[] => [[r * (1.2 + 0.09 * v(r)), -0.03], [r * (1.12 + 0.09 * v(r)), 0.012], [r * 1, 0.2 * v(r) * anda + 0.01], [r * 0.8, 0.31 * v(r + 0.4) * anda + 0.01], [r * 0.6, 0.18 * v(r + 0.8) * anda + 0.01], [r * 0.48, 0.028]];
    return [...sida(1), [0, 0.02], ...sida(-1).reverse()] as P2[];
  }, (k) => FARG[k <= n ? k : 2 * n - k], 0.2);
  // Jordklumpar som har rullat åt sidan, som små runda kokor.
  const klump: G[] = [];
  for (let s = s0 + 0.2; s < s1; s += 0.34) for (const r of [-1, 1]) {
    if (slump(s, r) < 0.35) continue;
    const [x, z] = vid(s), [x2, z2] = vid(s + 0.3), l = Math.hypot(x2 - x, z2 - z) || 1, ut = slump(s, r + 3) ** 1.6, u = r * (0.86 + ut * 0.9), R = 0.05 + slump(r, s) * 0.08 * (1.3 - ut);
    const q = pa(farga(new THREE.IcosahedronGeometry(R, 0), (_x, y) => (y > R * 0.3 ? '#b98350' : y > -R * 0.4 ? '#8a5a34' : '#4f3020')), x - ((z2 - z) / l) * u, Math.abs(u) < 1.12 ? 0.24 - (Math.abs(u) - 0.86) * 0.5 : R * 0.5, z + ((x2 - x) / l) * u, [s, s * 2, 0], [1.25, 0.8, 1]);
    klump.push(q.setAttribute('bit', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(start + s), 1)));
  }
  return ihop([g, ...klump]);
}
/** Vattnet i rännan. */
function rannil(vid: Vag, s0: number, s1: number, start: number) {
  const g = band(vid, s0, s1, start, (s) => { const b = 0.5 + 0.05 * Math.sin(s * 2.3); return [[b, 0.075], [b * 0.4, 0.085], [-b * 0.4, 0.085], [-b, 0.075]]; }, () => '#fff', 0.3);
  return tvars(g, 4);
}
/** Från åkerns kant och ner i diket. */
function fall(x: number, z: number, start: number) {
  const ner = Array.from({ length: 9 }, (_, i): [number, number, number][] => { const t = i / 8; return [0.5, 0.2, -0.2, -0.5].map((u) => [x + u * (1 + t * 0.5), 0.08 - t * t * 1.5, z + 0.1 - t * 0.85]); });
  const g = hud(ner, false, false), n = g.attributes.position.count;
  g.setAttribute('bit', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => start + Math.floor(i / 4) * 0.22), 1));
  return tvars(farga(g, '#fff'), 4);
}
/** -1 vid ena kanten och 1 vid den andra. Kommer ur ordningen som `hud` lägger hörnen i. */
function tvars(g: G, k: number) {
  const n = g.attributes.position.count, a = new Float32Array(n), ordning = [0, 0, 1, 1, 0, 1];
  // Varje ruta är två trianglar: (a, b, c) och (c, b, d), där c och d ligger en kolumn längre in.
  for (let i = 0; i < n; i++) { const kol = Math.floor(i / 6) % (k - 1); a[i] = (((kol + ordning[i % 6]) / (k - 1)) * 2 - 1) * 1; }
  return g.setAttribute('tvar', new THREE.BufferAttribute(a, 1));
}
/** Ett kort streck av krita: här ska fåran gå. */
function krita(vid: Vag, s: number, start: number) {
  const g = band(vid, s, s + 0.85, start, () => [[0.13, 0.03], [-0.13, 0.03]], () => '#fff6dc', 0.3);
  return g;
}
/** En låg bro av plank tvärs över fåran, med gula stolpar i hörnen. Vattnet rinner in under den. */
function plankbro(vid: Vag, s0: number, s1: number): G {
  const [x0, z0] = vid(s0), [x1, z1] = vid(s1), l = Math.hypot(x1 - x0, z1 - z0), v = Math.atan2(x1 - x0, z1 - z0), n = Math.round(l / 0.42), del: G[] = [];
  for (let i = 0; i < n; i++) del.push(pa(lada(3.5 + slump(i, 3) * 0.24, 0.13, l / n - 0.05, ['#d9a566', '#c98d52', '#e0b073'][i % 3], 0.04), (slump(i, 5) - 0.5) * 0.12, 0.04 + slump(i, 7) * 0.02, ((i + 0.5) / n - 0.5) * l, [0, (slump(i, 1) - 0.5) * 0.03, 0]));
  for (const s of [-1, 1]) {
    del.push(pa(cyl(0.11, 0.11, l + 0.3, '#8a5a34', 10), s * 1.86, 0.1, 0, [P / 2, 0, 0]));
    // Det mörka hålet där fåran går in.
    del.push(pa(farga(new THREE.CircleGeometry(0.62, 20, 0, P).scale(1, 0.42, 1), '#24140e'), 0, 0.02, s * (l / 2 + 0.02), [0, s < 0 ? P : 0, 0]));
    for (const t of [-1, 1]) del.push(pa(cyl(0.1, 0.12, 0.62, '#8a5a34', 10), s * 1.86, 0.28, t * (l / 2 - 0.05)), pa(cyl(0.12, 0.12, 0.16, '#ffc21f', 10), s * 1.86, 0.56, t * (l / 2 - 0.05)), pa(boll(0.11, '#ffd65c', 10), s * 1.86, 0.64, t * (l / 2 - 0.05), [0, 0, 0], [1, 0.6, 1]));
  }
  return pa(ihop(del), (x0 + x1) / 2, 0, (z0 + z1) / 2, [0, v, 0]);
}
