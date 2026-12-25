import * as THREE from 'three';
import { kant } from '../regler/kusten';
import { PROPP, type MaskinLage } from '../regler/maskiner';
import { ankorna } from './ankor';
import { cyl, farga, hud, ihop, lada, malat, malatMaterial, pa, ring, ror, sak, slump, tiden, vattenmaterial } from './former';
import { band as halmband, fyrbal, halmfarg, intehalm, losa } from './halm';
import { jordhogen } from './jordhog';
import { plogstenar } from './plogstenar';
import { DIKE, HALV, kanal, kanalbotten, kanalbredd, kanaldjup, kanalyta, OPPEN, ritaKanal, UTLOPP, utlopp, YTA } from './kanal';
import { sten } from './klippor';
import { ljud } from './ljud';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P2 = [number, number];
type P3 = [number, number, number];
type Vid = (s: number) => P2;
type Strand = (x: number) => number;
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (a: number, b: number, v: number) => { const t = klam((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Så fort kanalen hinner ikapp när traktorn har kört vidare, i meter per sekund. */
const IKAPP = 9;

/**
 * Bevattningen: vattnet rinner från tanken genom ett rör till en liten damm. Därifrån plöjer hundarna en kanal över åkern,
 * vattnet följer efter, rinner ut i det torra diket och lyfter flotten.
 * Hela kanalen är en enda form. Varje hörn vet hur många meter in på vägen det ligger, och skuggspråket visar allt fram till plogen.
 */
export function bevattning(vy: Varldsvy, q: MaskinLage) {
  const { v } = vy, vid = q.kanal!.vid, bro = q.m.bro!, vat = { value: 0 }, kritan = { value: 0 }, forsar = { value: 0 }, ned = { value: new THREE.Vector2(...vid(0)) };
  // Den sista biten gräver vattnet själv, fram till dikets kant. Där vidgas kanalen som en liten vik.
  const strand = bro.z + bro.d / 2 - 0.2, L = q.kanal!.langd, [ex, ez] = vid(L), strandz: Strand = (x) => strand - kant(v.bana, strand, x), rand = strandz(ex), SLUT = L + Math.max(0, ez - rand);
  ritaKanal(vid, SLUT, strandz);
  utlopp.kalla.value.set(...vid(SLUT - 4));
  utlopp.jamn.value = q.dike;
  kanal.fram.value = q.klar ? SLUT + 2 : 0;

  // ---------- Jorden ----------
  const horn = (kod: string): [string, string] => [`attribute float bit;varying float vBit;${OPPEN}`, `vBit=bit;${kod}\n`];
  // Vallarna reser sig bakom plogen, och rännan sjunker ner. Det som inte är grävt ligger gömt under marken.
  const jord = new THREE.Mesh(rannan(vid, SLUT, strandz), malatMaterial('fara', 'float penna=n3(vec3(vBit*.9,vQ.y*9.,3.))*.6+n3(vec3(vBit*4.,vQ.y*22.,1.))*.4;diffuseColor.rgb*=.76+.46*penna;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.17),smoothstep(.62,.7,penna)*smoothstep(.12,.2,vQ.y)*.55);', {
    huvud: 'varying float vBit;\n', uniformer: { fram: kanal.fram, kslut: kanal.slut },
    horn: horn('float ut=bit+spets(kanalbredd(bit),bit),grav=smoothstep(0.,1.2,fram-ut),halt=oppen(bit);grav=grav*(2.-grav);transformed.y=position.y>.03?position.y*grav-.13*(1.-grav):position.y>0.?mix(-.06,position.y,step(.02,oppen(ut))):position.y*halt-.012;'),
  }));
  jord.receiveShadow = true;

  // ---------- Vattnet ----------
  const [rx, rz] = vid(0), [dx, dz] = riktning(vid, 0), backen = new THREE.Mesh(ihop([rannil(vid, SLUT, strandz), fall(ex, strandz, SLUT), stralen(rx, rz, dx, dz)]), vattenmaterial('rannil', `
if(vBit+vTvar*vTvar*.55>fram)discard;
// Vid mynningen glider mönstret över i dikets eget.
float ute=jamn*smoothstep(kslut-2.6,kslut-1.6,vBit),skumkvar=1.-jamn*smoothstep(kslut-2.1,kslut-1.5,vBit);
float flod=vBit-tid*2.2,s1=n3(vec3(flod*1.1,3.,vTvar*2.4)),s2=n3(vec3(flod*3.2,7.,vTvar*5.));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.96,1.),mix(smoothstep(.56,.7,s1*.7+s2*.3)*.75,utlopp(vQ.xz),ute));
float skum=smoothstep(.62,1.05,abs(vTvar)+s2*.35)*step(0.,vBit)+smoothstep(1.5,.2,fram-vBit+s2*.9)*forsar+(1.-smoothstep(.22,.62,length(vQ.xz-ned)+s1*.3))*step(-.9,vBit)+smoothstep(.5,.62,s2)*step(vBit,-1.)*.6;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.99,1.),clamp(skum,0.,1.)*.85*skumkvar);`, { huvud: 'varying float vBit,vTvar;uniform float fram,forsar,kslut;uniform vec2 ned;\n' + UTLOPP, uniformer: { fram: vat, forsar, ned, kslut: kanal.slut, ...utlopp }, horn: ['attribute float bit,tvar;varying float vBit,vTvar;\n', 'vBit=bit;vTvar=tvar;\n'] }));

  // ---------- Vägen dit vattnet ska ----------
  // Ljusa vinklar av krita pekar från dammen till diket, och då och då rinner en ljusblå våg längs dem.
  const vinklar = Array.from({ length: Math.floor((SLUT - 2.4) / 1.5) }, (_, i) => 1.9 + i * 1.5).map((s) => krita(vid, s));
  const linjen = new THREE.Mesh(ihop(vinklar), malatMaterial('krita', `float vag=1.-smoothstep(.0,3.2,abs(vBit-mod(tid*8.,${(SLUT + 16).toFixed(1)})));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.74,.93),vag);`, { huvud: 'varying float vBit;\n', uniformer: { fram: kritan }, horn: ['attribute float bit;varying float vBit;uniform float fram;\n', 'vBit=bit;transformed.y=mix(position.y,-.7,smoothstep(-.3,.3,fram-bit));\n'] }));

  const grupp = new THREE.Group();
  grupp.add(jord, backen, linjen, sak(ihop([...dammkant(rx, rz, dx, dz), ...roret(rx, rz, dx, dz)]), 0.045));
  vy.rot.add(grupp);
  const omr = q.m.omr;
  vy.bitar.push({ g: grupp, z: (omr[2] + omr[3]) / 2, d: omr[3] - omr[2] + 14 });
  flotten();
  ankorna(vy, q);
  jordhogen(vy, q);
  plogstenar(vy, q);

  let skvatt = 0, stank = 0, vadar = 0;
  const sank = [0, 0];
  vy.sank = (i) => sank[i];
  vy.uppdatera.push((_, dt) => {
    // Kanalen hinner ikapp plogen av sig själv, fram till jordhögen. När den är borta bryter vattnet igenom den sista biten.
    const mal = q.proppad && q.klar ? q.stopp + PROPP.r * 0.6 : q.klar ? SLUT + 2 : q.gravt;
    kanal.fram.value = Math.min(mal, kanal.fram.value + IKAPP * dt);
    // Kritan försvinner under traktorn.
    kritan.value = q.klar ? (q.proppad ? q.stopp : 1e4) : q.igang && q.f > 0 ? Math.max(q.gravt, q.f - 1.2) : 0.6;
    const vm = q.klar && q.vatten >= q.kanal!.langd - 0.01 ? SLUT + 4 : Math.max(1, Math.min(q.vatten, kanal.fram.value - 0.6));
    if (!vat.value) vat.value = vm;
    const fore = vat.value;
    vat.value += klam(vm - vat.value, -40 * dt, 8 * dt);
    // Vid jordhögen skvalpar det, för vattnet vill vidare.
    const damt = q.klar && q.proppad && vat.value > q.stopp - 0.1;
    forsar.value += ((vat.value - fore > 0.5 * dt ? 1 : damt ? 0.55 + Math.sin(tiden.value * 5) * 0.25 : 0) - forsar.value) * Math.min(1, dt * 4);
    vada(dt);
    utlopp.jamn.value = mjuk(0.86, 1, q.dike);
    // Det forsar där vattnet är på väg fram, och lite vid röret från tanken.
    const [h0, h1] = v.hundar, rornara = klam(1 - Math.hypot((h0.x + h1.x) / 2 - rx, (h0.z + h1.z) / 2 - rz) / 12);
    ljud.fors(grupp.visible ? Math.max(forsar.value, 0.45 * rornara) : 0);
    if (!grupp.visible) return;
    // Stänk där strålen landar i dammen, framför vattnet medan det rinner och där det faller ner i diket.
    if ((stank -= dt) < 0) {
      stank = 0.16;
      vy.puff(rx, YTA + 0.1, rz, Math.random() < 0.5 ? '#e4f9fd' : '#c3ebfa', 1, 1.5);
      if (q.klar && vat.value > SLUT + 1 && q.dike < 1) vy.puff(ex + (Math.random() - 0.5) * 2.6, ytan() + 0.15, rand - 1.1, '#e4f9fd', 2, 2.4);
    }
    if ((skvatt -= dt) > 0 || vat.value > SLUT || (forsar.value < 0.4 && !damt)) return;
    skvatt = damt ? 0.2 : 0.09;
    const [x, z] = vid(vat.value - (damt ? 0.7 : 0));
    vy.puff(x + (damt ? (Math.random() - 0.5) * 1.1 : 0), 0, z, Math.random() < 0.5 ? '#e4f9fd' : '#9fdcf5', 1, damt ? 2.4 : 1.8);
  });

  /** Hundarna går ner i kanalen och vadar över den, så att tassarna är i vattnet och inte ovanpå. */
  function vada(dt: number) {
    vadar -= dt;
    v.hundar.forEach((h, i) => {
      const { djup, s } = kanaldjup(h.x, h.z), nere = h.ombord || h.bubbla ? 0 : djup * 0.72 * klam(1 - h.y / 0.12);
      sank[i] += (nere - sank[i]) * Math.min(1, dt * 14);
      if (nere < 0.12 || vadar > 0 || s > vat.value || Math.hypot(h.vx, h.vz) < 1.5) return;
      vadar = 0.13;
      vy.puff(h.x, 0, h.z, '#d6f7ff', 3, 3);
      ljud.vada();
    });
  }
  function ytan() {
    return DIKE.torrt + (DIKE.fullt - DIKE.torrt) * q.dike;
  }
  const annars = vy.vattenyta;
  vy.vattenyta = (x, z) => (Math.abs(z - bro.z) < bro.d / 2 + 2 ? ytan() : annars(x, z));

  /** Flotten av halm ligger på sniskan på dikets botten och lyfts av vattnet. */
  function flotten() {
    const g = new THREE.Group(), balar: G[] = [], lost: G[] = [], { b, d } = bro, nx = Math.round(b / 2.6), nz = 4;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const n = i * 4 + k, bb = b / nx - 0.08, bd = d / nz - 0.1, h = 0.8, lagg = (g: G) => pa(g, (i - (nx - 1) / 2) * (b / nx), -h / 2 - slump(n, 3) * 0.03, (k - (nz - 1) / 2) * (d / nz), [0, (slump(n, 5) - 0.5) * 0.05, 0]);
      balar.push(lagg(fyrbal(bb, h, bd, n)), ...halmband(bb, h, bd).map((g) => intehalm(lagg(g))));
      lost.push(...losa(bb * 0.5, 0.1, n, 9).map((g) => lagg(g.translate(0, h / 2 - 0.05, 0))));
    }
    for (const s of nx > 1 ? [-1, 0, 1] : [-1, 1]) balar.push(intehalm(pa(cyl(0.26, 0.28, d + 0.9, (_x, y) => (Math.abs(y) > d / 2 + 0.4 ? '#e8c79a' : '#8a5a34'), 14), s * (b / 2 - 0.45), -1.02, 0, [P / 2, 0, 0])));
    for (const s of [-1, 1]) for (const t of [-1, 1]) balar.push(intehalm(pa(ring(0.33, 0.06, '#c8503a'), t * (b / 2 - 0.45), -1.02, s * (d / 2 + 0.1))));
    g.add(sak(ihop(balar), 0.045, halmfarg), new THREE.Mesh(ihop(lost), malat));
    vy.lagg(g, bro.x, bro.topp, bro.z);
    vy.bitar.at(-1)!.d = d + 2;
    // På botten vilar den på sina stockar. Den flyter upp så fort vattnet orkar bära den.
    const vilar = DIKE.botten + 1.3 - bro.topp, hojd = () => Math.max(vilar, ytan() - DIKE.fullt);
    let y = hojd(), lut = q.dike >= 1 ? 0 : 1, fart = 0;
    vy.uppdatera.push((t, dt) => {
      // Den kommer loss med ett litet ryck och guppar sedan.
      const mal = hojd(), loss = klam((mal - vilar) * 3);
      fart += ((mal - y) * 26 - fart * 6) * dt;
      y += fart * dt;
      lut += (1 - loss - lut) * Math.min(1, dt * 2.2);
      g.position.y = bro.topp + y + Math.sin(t * 1.5) * 0.025 * loss;
      g.rotation.set(-0.03 * lut + Math.sin(t * 1.1) * 0.006 * loss, 0.07 * lut, 0.085 * lut + Math.sin(t * 1.35) * 0.012 * loss);
    });
  }
}

/** Åt vilket håll vägen går, som en pil med längden ett. */
function riktning(vid: Vid, s: number): P2 {
  const [ax, az] = vid(s - 0.25), [bx, bz] = vid(s + 0.25), l = Math.hypot(bx - ax, bz - az) || 1;
  return [(bx - ax) / l, (bz - az) / l];
}
/** En yta längs vägen, där varje hörn vet hur långt in det ligger. Färgen är mjuk mellan hörnen. De sista metrarna viker sig efter strandlinjen. */
function langs(vid: Vid, bitar: number[], tvar: (s: number) => P2[], farg: (kol: number) => string, strandz: Strand) {
  const slut = kanal.slut.value, [ex, ez] = vid(slut), [ax, az] = riktning(vid, slut);
  const k = tvar(bitar[0]).length, rader = bitar.map((s): P3[] => { const [x, z] = vid(s), [dx, dz] = riktning(vid, s), t = mjuk(slut - 1.7, slut, s); return tvar(s).map(([u, y]) => [x - dz * u, y, z + dx * u + (strandz(ex - az * u) - ez - ax * u) * t]); });
  const g = hud(rader, false, false), c = new Float32Array(bitar.length * k * 3), b = new Float32Array(bitar.length * k), f = new THREE.Color();
  bitar.forEach((s, i) => { for (let j = 0; j < k; j++) (b[i * k + j] = s), f.set(farg(j)).toArray(c, (i * k + j) * 3); });
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3)).setAttribute('bit', new THREE.BufferAttribute(b, 1)).toNonIndexed();
}
const trappa = (fran: number, till: number, steg: number) => { const n = Math.ceil((till - fran) / steg); return Array.from({ length: n + 1 }, (_, i) => fran + ((till - fran) * i) / n); };
/** Dammen vid röret är rund. Bakom början smalnar kanalen av som en halvcirkel. */
const rundning = (s: number) => { const r = kanalbredd(0); return s >= 0 ? 1 : Math.sqrt(Math.max(0, 1 - (s / r) ** 2)); };
const BAKOM = -kanalbredd(0) + 0.02;

/** Kanalen: en ränna med sluttande väggar mellan två vallar av uppvänd jord, och en tecknad kant ytterst och vid vattnet. */
function rannan(vid: Vid, slut: number, strandz: Strand) {
  const FARG = ['#2f1a12', '#94623a', '#bd8754', '#8a5a34', '#3a2115', '#3a2115', '#5d3a22', '#7a4c2b'];
  const v = (s: number, r: number) => 0.82 + 0.3 * Math.sin(s * 3.1 + r * 2.4) * Math.sin(s * 1.27 + r) + 0.22 * slump(Math.round(s * 5), r + 2);
  // Runt dammen ligger det ingen vall, och mot stranden smalnar den av tills den är borta.
  const kvar = (s: number) => 1 - mjuk(slut - 2.7, slut - 0.7, s), vall = (s: number) => mjuk(1, 2.2, s) * kvar(s);
  const bitar = [...trappa(BAKOM, 0, 0.12).slice(0, -1), ...trappa(0, slut + 0.02, 0.2)];
  const g = langs(vid, bitar, (s) => {
    const w = kanalbredd(s) * rundning(s), h = Math.max(0.16 * kvar(s), vall(s)), b = 0.12 + 0.88 * kvar(s), yta = kanalyta(s), botten = kanalbotten(s);
    const sida = (r: number): P2[] => [[r * (w + 0.075 + (0.525 + 0.08 * v(s, r)) * b), -0.02], [r * (w + 0.075 + (0.385 + 0.08 * v(s, r)) * b), 0.018 + (0.014 + 0.06 * v(s, r) * h) * b], [r * (w + 0.075 + 0.215 * b), 0.018 + (0.016 + 0.25 * v(s, r + 0.4) * h) * b], [r * (w + 0.075 + 0.055 * b), 0.018 + (0.016 + 0.19 * v(s, r + 0.8) * h) * b], [r * (w + 0.075), 0.016], [r * (w - 0.02), 0.014], [r * Math.max(0, w - 0.08), yta - 0.03], [r * Math.max(0, w - 0.27), botten + 0.03]];
    return [...sida(1), [0, botten], ...sida(-1).reverse()] as P2[];
  }, (k) => FARG[Math.min(k, 16 - k)] ?? '#6b4226', strandz);
  // Jordklumpar som har rullat åt sidan, som små runda kokor.
  const klump: G[] = [];
  for (let s = 1.6; s < slut - 2; s += 0.34) for (const r of [-1, 1]) {
    if (slump(s, r) < 0.35 || vall(s) < 0.6) continue;
    const [x, z] = vid(s), [dx, dz] = riktning(vid, s), ut = slump(s, r + 3) ** 1.6, u = r * (HALV + 0.22 + ut * 0.9), R = 0.05 + slump(r, s) * 0.08 * (1.3 - ut);
    const q = pa(farga(new THREE.IcosahedronGeometry(R, 0), (_x, y) => (y > R * 0.3 ? '#b98350' : y > -R * 0.4 ? '#8a5a34' : '#4f3020')), x - dz * u, Math.abs(u) < HALV + 0.4 ? 0.24 - (Math.abs(u) - HALV - 0.22) * 0.5 : R * 0.6, z + dx * u, [s, s * 2, 0], [1.25, 0.8, 1]);
    klump.push(q.setAttribute('bit', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(s), 1)));
  }
  return ihop([g, ...klump]);
}
/** Vattenytan i kanalen, precis lika bred som plogen. */
function rannil(vid: Vid, slut: number, strandz: Strand) {
  const g = langs(vid, [...trappa(BAKOM, 0, 0.12).slice(0, -1), ...trappa(0, slut - 3.6, 0.3).slice(0, -1), ...trappa(slut - 3.6, slut + 0.02, 0.15)], (s) => { const b = Math.max(0.01, kanalbredd(s) * rundning(s) - 0.055), y = kanalyta(s); return [[b, y], [b * 0.4, y + 0.01], [-b * 0.4, y + 0.01], [-b, y]]; }, () => '#fff', strandz);
  return tvars(g, 4);
}
/** Från åkerns kant och ner på dikets botten, lika brett som mynningen. */
function fall(x: number, strandz: Strand, start: number) {
  const b = kanalbredd(start) - 0.055, ner = Array.from({ length: 12 }, (_, i): P3[] => { const t = i / 11; return [b, b * 0.4, -b * 0.4, -b].map((u) => [x + u * (1 - t * 0.1), kanalyta(start) + 0.005 - t * t * 2.05, strandz(x + u) + 0.02 - t * 1.05]); });
  const g = hud(ner, false, false), n = g.attributes.position.count;
  g.setAttribute('bit', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => start + Math.floor(i / 4) * 0.22), 1));
  return tvars(farga(g, '#fff'), 4);
}
/** Så långt från dammens mitt mynnar röret, och hur högt. */
const MYNNING = { ut: 0.82, y: 0.78, r: 0.27 };
/** Strålen ur röret, i en båge ner i dammen. */
function stralen(x: number, z: number, dx: number, dz: number) {
  const P0 = [-MYNNING.ut - 0.1, MYNNING.y], rad: P3[][] = Array.from({ length: 10 }, (_, i) => {
    const t = i / 9, ut = P0[0] + t * 0.86, y = P0[1] - 0.12 * t - 0.76 * t * t, lut = Math.atan2(-0.12 - 1.52 * t, 0.86), r = 0.2 - 0.03 * t;
    return Array.from({ length: 9 }, (_, k): P3 => { const a = (k / 8) * 2 * P, u = Math.sin(a) * r, h = Math.cos(a) * r; return [x + dx * (ut - h * Math.sin(lut)) - dz * u, y + h * Math.cos(lut), z + dz * (ut - h * Math.sin(lut)) + dx * u]; });
  });
  const g = hud(rad, false, false), n = g.attributes.position.count;
  g.setAttribute('bit', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => -3.4 + Math.floor(i / 9) * 0.2), 1));
  g.setAttribute('tvar', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => Math.sin(((i % 9) / 8) * 2 * P) * 0.5), 1));
  return farga(g, '#fff');
}
/** -1 vid ena kanten och 1 vid den andra. Kommer ur ordningen som `hud` lägger hörnen i. */
function tvars(g: G, k: number) {
  const n = g.attributes.position.count, a = new Float32Array(n), ordning = [0, 0, 1, 1, 0, 1];
  // Varje ruta är två trianglar: (a, b, c) och (c, b, d), där c och d ligger en kolumn längre in.
  for (let i = 0; i < n; i++) { const kol = Math.floor(i / 6) % (k - 1); a[i] = ((kol + ordning[i % 6]) / (k - 1)) * 2 - 1; }
  return g.setAttribute('tvar', new THREE.BufferAttribute(a, 1));
}
/** En vinkel av krita som pekar dit vattnet ska. */
function krita(vid: Vid, s0: number) {
  const U = [-0.42, -0.21, 0, 0.21, 0.42], rad = (ut: number) => U.map((u): P3 => { const s = s0 + ut + 0.42 * (1 - Math.abs(u) / 0.42), [x, z] = vid(s), [dx, dz] = riktning(vid, s); return [x + dz * u, 0.03, z - dx * u]; });
  const g = farga(hud([rad(0), rad(0.27)], false, false), '#fffaf0');
  return g.setAttribute('bit', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(s0), 1));
}
/** Runda stenar runt dammen, utom där kanalen går ut. */
function dammkant(x: number, z: number, dx: number, dz: number): G[] {
  const bort = Math.atan2(-dx, -dz);
  return Array.from({ length: 11 }, (_, i) => { const a = bort + ((i - 5) / 5) * 2.05, r = kanalbredd(0) + 0.3 + slump(i, 2) * 0.08, s = 0.25 + slump(i, 4) * 0.1; return pa(sten(s, i, ['#b9b3a6', '#a7a2ad', '#c9bda8'][i % 3]), x + Math.sin(a) * r, 0.05, z + Math.cos(a) * r, [0, i, 0], [1.15, 0.8, 1]); });
}
/** Vattentanken på ben, och ett enda tjockt rör hela vägen därifrån till dammen. */
function roret(x: number, z: number, dx: number, dz: number): G[] {
  const TANK = 5.5, STAL = '#c3cedb', MORK = '#76859a', plats = (ut: number, y: number, u = 0): P3 => [x + dx * ut - dz * u, y, z + dz * ut + dx * u], v = Math.atan2(dx, dz);
  const { ut, y, r } = MYNNING, bana: P3[] = [plats(-TANK + 0.7, 3), plats(-TANK + 1.45, 2.95), plats(-TANK + 1.9, 2.5), plats(-TANK + 1.95, 1.5), plats(-TANK + 2.25, 0.98), plats(-TANK + 2.9, y + 0.06), plats(-ut - 0.8, y + 0.03), plats(-ut, y)];
  const tank = plats(-TANK, 0), skarv = (p: P3, rot: P3) => pa(cyl(r + 0.09, r + 0.09, 0.16, MORK, 18), ...p, rot);
  return [
    ...[-1, 1].flatMap((s) => [-1, 1].map((t) => pa(cyl(0.12, 0.15, 2.4, '#8a5a34', 10), tank[0] + s * 0.85, 1.15, tank[2] + t * 0.85, [t * 0.08, 0, -s * 0.08]))), pa(lada(2.3, 0.2, 2.3, '#a5713f', 0.05), tank[0], 2.35, tank[2]),
    ...[
      cyl(1.22, 1.16, 2.3, (x, y, z) => (Math.abs(y) > 0.98 ? '#2f6fb0' : Math.sin(Math.atan2(z, x) * 12) > 0 ? '#4a9bd8' : '#3d8ccb'), 28).translate(0, 3.6, 0), ...[-0.7, 0.7].map((y) => pa(ring(1.21, 0.06, '#2f6fb0'), 0, 3.6 + y, 0, [P / 2, 0, 0])), pa(cyl(0.1, 1.3, 0.55, '#e8453c', 28), 0, 5, 0),
    ].map((g) => g.translate(tank[0], 0, tank[2])),
    ror(bana, r, STAL, 60, 16),
    // Skarvarna, en ratt som är vriden på och en krage runt den mörka mynningen.
    skarv(bana[1], [0, v, P / 2]), skarv(plats(-TANK + 1.95, 1.75), [0, 0, 0]), ...[-2.5, -1.7].map((s) => skarv(plats(s, y + 0.05), [P / 2, v, 0])),
    pa(farga(new THREE.TorusGeometry(r + 0.02, 0.075, 10, 24), MORK), ...bana[7], [0, v, 0]), pa(cyl(r - 0.02, r - 0.02, 0.04, '#2f4a63', 20), ...plats(-ut - 0.03, y), [P / 2, v, 0]),
    pa(cyl(0.05, 0.05, 0.3, MORK, 8), ...plats(-TANK + 1.45, 3.35)), pa(ring(0.24, 0.05, '#e8453c'), ...plats(-TANK + 1.45, 3.5), [P / 2, 0, 0]), pa(lada(0.46, 0.05, 0.05, '#e8453c', 0.02), ...plats(-TANK + 1.45, 3.5)),
    // Två träbockar bär upp röret.
    ...[-2.95, -1.35].flatMap((s) => [-1, 1].map((k) => { const p = plats(s, 0.32, k * 0.2); return pa(cyl(0.06, 0.07, 0.95, '#8a5a34', 8), ...p, [k * 0.42 * -dx, 0, k * 0.42 * -dz]); })),
  ];
}
