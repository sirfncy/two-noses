import * as THREE from 'three';
import { INST } from '../installningar';
import { FLAGGAN } from '../varldar/manen';
import { boll, BRUS, cyl, farga, glsl, ihop, kantad, malat, malatMaterial, pa, piller, ring, ror, sak, slump, tiden } from './former';
import { kropp, manga, ogonen } from './gardsdjur';
import { mala, nat, type Falt, type P3 } from './mjuk';
import { Ring, tassmarke, VEMFARG } from './ringar';
import { CITRON, Jamn, klam, MAN, mjuk, mot, skenet, VITT, type Man } from './rymdform';
import { Handlingsknapp } from './symbol';

/** Det som lever och leker på månen: varelserna i hålen, blåset, osten, bollen och flaggan. */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, atan2, floor } = Math, I = INST.rymd;

/** En upphöjd kant runt ett hål, och mörkret i det. Ytan ligger strax ovanför marken. */
export const halet = (r: number, tjock: number, morkt = '#3a3862'): G[] => [
  kantad(pa(ring(r, tjock, MAN.ljus, PI * 2, [8, 30]), 0, 0.02, 0, [PI / 2, 0, 0], [1, 1, 0.8]), 1),
  kantad(pa(cyl(r, r, 0.05, morkt, 26), 0, 0.03, 0), 0), kantad(pa(cyl(r * 0.72, r * 0.72, 0.05, '#2a2850', 22), 0, 0.036, r * 0.06), 0),
];

// ---------- Månvarelserna ----------
const LILA = '#c4a4f0', MAGE = '#f0e4ff';
/** En rund liten varelse med två spröt som lyser i topparna. */
export function varelsen(): G {
  const k = kropp([[[0, 0.1, 0], [0, 0.42, 0.02], 0.4, 0.36, 0.2], [[0.3, 0.2, 0.2], [0.36, 0.3, 0.26], 0.09, 0.08, 0.12]], 0.05, (x, y, z) => (z > 0.2 && y < 0.42 && abs(x) < 0.26 ? MAGE : y > 0.62 ? '#d8bffa' : LILA));
  const sprot = [-1, 1].flatMap((s) => [kantad(ror([[s * 0.13, 0.7, 0], [s * 0.19, 0.9, 0.02], [s * 0.27, 1.02, 0.05]], 0.03, '#a987de', 8, 6), 0.6), kantad(pa(boll(0.075, MAN.citron, 10), s * 0.28, 1.06, 0.05), 0.8)]);
  return ihop([k, ...sprot, ...ogonen(0.15, 0.5, 0.31, 0.092).map((g) => kantad(g, 0)), kantad(ror([[-0.06, 0.35, 0.4], [0, 0.325, 0.415], [0.06, 0.35, 0.4]], 0.014, '#6b3a5c', 6, 5), 0), ...[-1, 1].map((s) => kantad(pa(boll(0.06, '#ff9fc0', 8), s * 0.26, 0.4, 0.29, [0, s * 0.7, 0], [1.1, 0.7, 0.3]), 0))]);
}
/** De tittar upp ur sina hål, vänder sig mot hundarna och dyker ner när någon skäller. */
export function varelserna(m: Man, pensel: { stort: (z: number, ...g: G[]) => void }) {
  const { r, vy, mark } = m, platser = r.d.varelser, n = platser.length, { m: kropparna, k: kant } = manga(vy, varelsen(), n, 0.036);
  kropparna.frustumCulled = kant.frustumCulled = false;
  vy.rot.add(kropparna, kant);
  const hojder = platser.map(([x, z]) => mark.relief(x, z)), o = new THREE.Object3D(), lage = platser.map((_, i) => ({ trygg: slump(i, 1) * 3, y: 0, v: slump(i, 2) * 6, hopp: 0, vinka: slump(i, 3) * 5 }));
  platser.forEach(([x, z], i) => pensel.stort(z, ...halet(0.62, 0.17).map((g) => pa(g, x, hojder[i], z))));
  const krets = new Ring(1.15, 'skall', 'klick'), kretsen = new THREE.Group(), forst = r.d.blas.varelse;
  kretsen.add(krets.g);
  kretsen.position.set(platser[forst][0], hojder[forst] + 0.09, platser[forst][1]);
  vy.rot.add(kretsen);
  vy.uppdatera.push((t, dt) => {
    const mitt = (r.v.hundar[0].z + r.v.hundar[1].z) / 2, e = r.v.hundar[r.echo], k = r.v.hundar[r.kada];
    let antal = 0;
    platser.forEach(([x, z], i) => {
      const q = lage[i], h = r.v.hundar.reduce((a, b) => (hypot(a.x - x, a.z - z) < hypot(b.x - x, b.z - z) ? a : b)), d = hypot(h.x - x, h.z - z), radd = r.radda[i] > 0;
      if (z - mitt > 18 || mitt - z > 54) return;
      q.trygg = radd ? 0 : q.trygg + dt;
      // Först spröten, sedan ögonen, och till sist hela den lilla varelsen.
      const mal = radd ? -0.35 : q.trygg < 0.6 ? 0.06 : q.trygg < 1.3 ? 0.4 : 1;
      q.y = mot(q.y, mal, dt, radd ? 26 : 8);
      // Är någon lagom nära hoppar den till och vinkar med spröten.
      q.vinka -= dt;
      if (q.vinka < 0 && d < 10 && q.y > 0.95) (q.vinka = 2.4 + slump(i, floor(t)) * 3), (q.hopp = 1);
      q.hopp = max(0, q.hopp - dt * 1.5);
      const vid = d < 14 ? atan2(h.x - x, h.z - z) : sin(t * 0.3 + i * 2) * 1.2;
      q.v += atan2(sin(vid - q.v), cos(vid - q.v)) * min(1, dt * 5);
      const studs = q.hopp ? abs(sin(q.hopp * PI * 2)) * 0.34 : 0, s = 1 + sin(t * 2.2 + i) * 0.02, tryck = radd ? 1.14 : 1 - studs * 0.2;
      o.position.set(x, hojder[i] - 1.12 * (1 - q.y) + studs - 0.02, z);
      o.rotation.set(0.06 + sin(t * 1.4 + i) * 0.04, q.v, sin(t * 1.1 + i * 2) * 0.07);
      o.scale.set(s * tryck, (2 - s) / tryck, s * tryck);
      o.updateMatrix();
      kropparna.setMatrixAt(antal++, o.matrix);
    });
    kropparna.count = kant.count = antal;
    kropparna.visible = kant.visible = antal > 0;
    kropparna.instanceMatrix.needsUpdate = true;
    // Kåda står i blåset och Echo kan skrämma varelsen.
    const { x, z, topp } = r.d.blas, redo = hypot(k.x - x, k.z - z) < 1.3 && k.y < topp - 1, [vx, vz] = platser[forst];
    krets.rita(t, dt, { visa: !vy.film && !r.radda[forst] && k.y < topp - 1 && e.y < topp - 1 && hypot(e.x - vx, e.z - vz) < 12, nara: redo && hypot(e.x - vx, e.z - vz) < INST.forma.radie });
  });
}

// ---------- Blåset ----------
/** Vind som syns: ljusa stråk som far uppåt i en pelare. */
export class Pelare {
  readonly g: THREE.Mesh<G, THREE.ShaderMaterial>;
  private styrka = 0;
  constructor(r0: number, r1: number, h: number, snurr: number) {
    this.g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28, 8, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, styrka: { value: 0 }, snurr: { value: snurr } },
      vertexShader: 'varying vec2 vU;varying float vM;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vM=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}',
      fragmentShader: `${BRUS}uniform float tid,styrka,snurr;varying vec2 vU;varying float vM;
void main(){float v=vU.x+vU.y*snurr*.45-tid*snurr*.5;vec3 p=vec3(cos(v*6.2832)*2.6,vU.y*1.3-tid*3.2,sin(v*6.2832)*2.6);
float s=smoothstep(.5,.72,n3(p*vec3(1.6,.8,1.6)))+smoothstep(.62,.8,n3(p*vec3(3.4,1.1,3.4)))*.6;
float a=s*smoothstep(0.,.1,vU.y)*pow(max(0.,1.-vU.y),.8)*smoothstep(.05,.6,vM)*styrka*.75;if(a<.01)discard;
gl_FragColor=vec4(mix(${glsl('#dfe3ff')},vec3(1.),s*.4),min(.9,a));
#include <colorspace_fragment>
}`,
    }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 3;
  }
  rita(dt: number, styrka: number, upp = 9, ner = 3) {
    this.styrka = mot(this.styrka, styrka, dt, styrka > this.styrka ? upp : ner);
    this.g.visible = this.styrka > 0.02;
    this.g.material.uniforms.styrka.value = this.styrka;
  }
}
/** Hålet som det blåser ur. Små hål visar vägen dit från varelsen, och det pyser ur dem i tur och ordning. */
export function blaset(m: Man, pensel: { stort: (z: number, ...g: G[]) => void }) {
  const { r, vy, mark, stoft, gnistor } = m, { x, z, varelse, topp } = r.d.blas, [vx, vz] = r.d.varelser[varelse], y0 = mark.relief(x, z);
  pensel.stort(z, ...halet(1.24, 0.24).map((g) => pa(g, x, y0, z)));
  const sma = Array.from({ length: 6 }, (_, i): P3 => { const f = (i + 1) / 7.6, sx = vx + (x - vx) * f, sz = vz + (z - vz) * f - sin(f * PI) * 0.7; return [sx, mark.relief(sx, sz), sz]; });
  sma.forEach(([sx, sy, sz], i) => pensel.stort(sz, ...halet(0.2 + (i % 2) * 0.05, 0.075).map((g) => pa(g, sx, sy, sz))));
  const tass = vy.lagg(new THREE.Mesh(tassmarke('klibb', 2.1), malat), x, y0 + 0.075, z), pelare = new Pelare(1.05, 1.7, topp + 3, 0.5);
  tass.receiveShadow = true;
  vy.lagg(pelare.g, x, 0, z);
  let forr = 0, pys = 9, liten = 0;
  const p = new THREE.Vector3();
  vy.uppdatera.push((t, dt) => {
    const k = r.v.hundar[r.kada], blaser = r.blaser > 0 || r.bars.some(Boolean);
    if (r.blaser > forr) pys = 0;
    forr = r.blaser;
    const fore = pys;
    pys += dt;
    sma.forEach(([sx, sy, sz], i) => { const n = i * 0.028; if (fore <= n && pys > n) stoft.puff(p.set(sx, sy + 0.1, sz), [0, 3.2, 0], 0.3, 0.8, '#eceef9'); });
    pelare.rita(dt, blaser ? 1 : 0, 16, 2.6);
    tass.scale.setScalar(k.y < topp - 1 && hypot(k.x - x, k.z - z) > 1.2 && hypot(k.x - x, k.z - z) < 9 ? 1 + sin(t * 5) * 0.08 : 1);
    if ((liten -= dt) > 0) return;
    const nr = floor(t * 60), a = slump(nr, 1) * 7, q = slump(nr, 2);
    if (pys < 0.75) {
      liten = 0.02;
      stoft.puff(p.set(x + cos(a) * q, 0.2 + q, z + sin(a) * q), [cos(a) * 1.6, 9 + q * 6, sin(a) * 1.6], 0.34 + q * 0.3, 1.1 + q * 0.5, q > 0.5 ? '#eceef9' : '#cfd2e6');
      gnistor.skicka([x + cos(a) * q, 0.4, z + sin(a) * q], [cos(a) * 1.4, 11 + q * 5, sin(a) * 1.4], 0.26, VITT, 1.5);
    } else if (tass.visible) {
      // Det pyser lite hela tiden, så att det märks att luften kommer därifrån.
      liten = 0.42;
      stoft.puff(p.set(x + cos(a) * q * 0.8, 0.15, z + sin(a) * q * 0.8), [0, 0.9, 0], 0.13 + q * 0.12, 1.7, '#dfe2f2');
    }
  });
}

// ---------- Osten ----------
const OST = ['#e2b23c', '#ffd765', '#fff0a8'];
/** Stenen som är av ost. Under skorpan är den gul, och när alla har ätit sina tuggor är det en månskära kvar. */
function ostform(bett: number, r: number): G {
  // Skäran: en rund ost där en stor tugga är borta. De två första tar varsin kant.
  const tuggor: [number, number, number, number][] = ([[0.95, 0.62, 0.5, 0.52], [1.02, -0.1, 0.42, 0.58], [0.8, -0.72, 0.4, 0.5]] as [number, number, number, number][]).slice(0, min(3, bett)).map(([x, y, z, q]) => [x * r, y * r, z * r, q * r]);
  const hal = Array.from({ length: 13 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 13, a = i * 2.4 + 0.6, s = Math.sqrt(1 - y * y); return [cos(a) * s * r, y * r, sin(a) * s * r, r * (0.13 + slump(i, 6) * 0.13)] as const; });
  const hel = (x: number, y: number, z: number) => hypot(x, y, z) - r * (1 + 0.02 * sin(x * 5) * cos(y * 6));
  const skara = (x: number, y: number, z: number) => max(hypot(x, y, z * 1.35) - r * 1.02, -(hypot(x - r * 0.62, y - r * 0.2, z * 0.9) - r * 0.86));
  const falt: Falt = (x, y, z) => {
    let d = bett > 3 ? skara(x, y, z) : hel(x, y, z);
    for (const [hx, hy, hz, hr] of hal) d = max(d, -(hypot(x - hx, y - hy, z - hz) - hr * (bett > 3 ? 0.7 : 1)));
    for (const [hx, hy, hz, hr] of tuggor) if (bett < 4) d = max(d, -(hypot(x - hx, y - hy, z - hz) - hr));
    return d;
  };
  const R = r * 1.12;
  return mala(nat(falt, [[-R, -R, -R], [R, R, R]], 0.075), (x, y, z) => { const inne = bett > 3 || hel(x, y, z) < -0.035 * r; return inne ? (y > r * 0.25 ? OST[2] : y > -r * 0.5 ? OST[1] : OST[0]) : y > r * 0.35 ? '#e6e2d2' : y > -r * 0.45 ? '#cfcbc0' : '#a7a29f'; });
}
export function osten(m: Man) {
  const { r, vy, mark, gnistor } = m, { x, z, r: R } = r.d.ost, y0 = mark.relief(x, z), former = [0, 1, 2, 3, 4].map((n) => new THREE.Group().add(sak(ostform(n, R), 0.05))), g = vy.lagg(new THREE.Group(), x, 0, z), inre = new THREE.Group(), sken = skenet('#ffe27a', 5, 0);
  inre.add(sken, ...former);
  g.add(inre);
  const krets = vy.ring(R + 0.6, 'alla', 'flera', x, y0 + 0.07, z, I.hyss.ost * 2), knappar = (['skall', 'klibb'] as const).map((v) => { const k = new Handlingsknapp(v, 0.62); vy.rot.add(k.g); return k; });
  const u = (sken.material as THREE.ShaderMaterial).uniforms.styrka;
  let sett = r.ost.klar ? 4 : r.ost.bett[0] + r.ost.bett[1], ryck = 0, klar = 0;
  vy.uppdatera.push((t, dt) => {
    const [a, b] = r.ost.bett, n = min(4, a + b);
    if (n !== sett) {
      sett = n;
      ryck = 1;
      const lagg = n > 3 ? 34 : 12;
      for (let i = 0; i < lagg; i++) vy.kasta(x + (slump(i, n) - 0.5) * 0.9, 1 + slump(i, 3) * 0.8, z + 0.4 + (slump(i, 4) - 0.5) * 0.8, (slump(i, 5) - 0.5) * 5, 2 + slump(i, 6) * 3.4, (slump(i, 7) - 0.3) * 4, n > 3 && i % 2 ? '#cfcbc0' : OST[i % 3], 0.5 + slump(i, 8) * 0.6);
      if (n > 3) gnistor.skur([x, 1.4, z], 40, 5, 0.42, CITRON, 2);
    }
    former.forEach((f, i) => (f.visible = i === n));
    ryck = max(0, ryck - dt * 2.4);
    klar = mot(klar, r.ost.klar ? 1 : 0, dt, 1.6);
    const h = r.v.hundar, nara = (i: number) => hypot(h[i].x - x, h[i].z - z) < R + 1 && h[i].y < 0.6, lockar = !r.ost.klar && vy.lockar(x, z, 6);
    // Osten vaggar när någon är nära. Skäran svävar upp, lyser och snurrar sakta.
    inre.position.y = y0 + R * 0.93 + klar * (1.3 + sin(t * 1.1) * 0.12);
    inre.rotation.set(0, klar * (sin(t * 0.6) * 0.5) + (r.ost.klar ? (1 - klar) * 5 : 0.35), (lockar ? sin(t * 7) * 0.035 : 0) + sin(ryck * 16) * 0.12 * ryck - klar * 0.42);
    inre.scale.setScalar(1 + sin(ryck * PI) * 0.12);
    u.value = klar * (0.5 + 0.06 * sin(t * 2));
    krets.rita(t, dt, { visa: !r.ost.klar && vy.lockar(x, z, 9), nara: nara(0) || nara(1), fyllt: r.echo === 0 ? [a, b] : [b, a] });
    knappar.forEach((k, i) => {
      const hund = i ? r.kada : r.echo;
      k.g.position.set(x + (i ? 0.75 : -0.75), R * 2 + 1.1, z);
      k.rita(t, dt, !vy.film && nara(hund) && r.ost.bett[hund] < I.hyss.ost && !r.ost.klar);
    });
  });
}

// ---------- Bollen ----------
export function bollen(m: Man) {
  const { r, vy, stoft } = m, { boll: b } = r, R = b.r, form = farga(new THREE.SphereGeometry(R, 36, 24), (x, y, z) => { const a = ((atan2(z, x) / (PI * 2)) * 6 + 6) % 2; return abs(y) > R * 0.93 ? '#ffd9b0' : a < 1 ? '#e63f52' : '#f4f4fa'; });
  const g = vy.lagg(sak(form, 0.045), b.x, b.y, b.z), bit = vy.bitar.at(-1)!, jamn = new Jamn(r, () => [b.x, b.y, b.z]), axel = new THREE.Vector3(), runt = new THREE.Quaternion(), p = new THREE.Vector3();
  let tryck = 0, forr = b.vy;
  vy.uppdatera.push((_, dt) => {
    const [x, y, z] = jamn.lage(vy.andel);
    bit.z = z;
    g.position.set(x, y + m.mark.under(x, z), z);
    const fart = hypot(b.vx, b.vz);
    if (fart > 0.05) g.quaternion.premultiply(runt.setFromAxisAngle(axel.set(b.vz / fart, 0, -b.vx / fart), (fart * dt) / R));
    if (forr < -0.6 && b.vy > 0) (tryck = 1), stoft.puff(p.set(x, 0.1, z), [0, 0.6, 0], 0.4, 1.2, '#dfe2f2');
    forr = b.vy;
    tryck = max(0, tryck - dt * 3);
    const s = 1 - sin(tryck * PI) * 0.16;
    g.scale.set(1 / Math.sqrt(s), 1 / Math.sqrt(s), 1 / Math.sqrt(s));
  });
}

// ---------- Flaggan ----------
/** En flagga med en tass i båda hundarnas färger. En pinne håller ut den, för här blåser det aldrig. Den fladdrar när någon springer förbi. */
export function flaggan(m: Man) {
  const { r, vy, mark } = m, { x, z } = FLAGGAN, B = 1.7, H = 1.12, TOPP = 2.9, bx = 18, by = 10;
  const duk = new THREE.PlaneGeometry(B, H, bx, by).translate(B / 2, 0, 0), bas = Float32Array.from(duk.attributes.position.array), farg = new Float32Array(duk.attributes.position.count * 3).fill(1);
  duk.setAttribute('color', new THREE.BufferAttribute(farg, 3)).deleteAttribute('uv');
  const tass = [[0, -0.12, 0.25, 0.21], [-0.29, 0.1, 0.095, 0.125], [-0.11, 0.27, 0.105, 0.14], [0.11, 0.27, 0.105, 0.14], [0.29, 0.1, 0.095, 0.125]].map(([px, py, a, b]) => `d=min(d,length((q-vec2(${px},${py}))/vec2(${a},${b}))-1.);`).join('');
  const tyg = malatMaterial('flagga', `vec2 q=vec2(vQ.x-${(B / 2).toFixed(2)},vQ.y);float d=9.;${tass}
vec3 yta=mix(${glsl(MAN.vit)},${glsl('#ffe9c9')},smoothstep(.3,.7,n3(vQ*3.))*.5);
yta=mix(yta,${glsl('#e63f52')},smoothstep(${(H / 2 - 0.13).toFixed(2)},${(H / 2 - 0.115).toFixed(2)},abs(vQ.y)));
yta=mix(yta,${glsl('#3a220d')},1.-smoothstep(.12,.2,d));
yta=mix(yta,mix(${glsl(VEMFARG.skall)},${glsl(VEMFARG.klibb)},smoothstep(-.012,.012,q.x)),1.-smoothstep(-.03,.03,d));
diffuseColor.rgb=yta;`);
  tyg.side = THREE.DoubleSide;
  const g = vy.lagg(new THREE.Group(), x, mark.relief(x, z), z), vifta = new THREE.Group(), dukm = new THREE.Mesh(duk, tyg);
  dukm.castShadow = true;
  dukm.position.set(0.05, TOPP - H / 2 - 0.05, 0);
  vifta.add(dukm);
  g.add(sak(ihop([
    kantad(pa(cyl(0.045, 0.055, TOPP + 0.1, '#f4f4fa', 12), 0, TOPP / 2, 0)), kantad(pa(boll(0.1, '#ffc933', 14), 0, TOPP + 0.12, 0)), kantad(pa(piller(0.028, B, '#f4f4fa'), B / 2, TOPP, 0, [0, 0, PI / 2]), 0.7),
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return kantad(pa(boll(0.17 + slump(i, 2) * 0.09, i % 2 ? MAN.yta : MAN.ljus, 10), cos(a) * 0.2, 0.05, sin(a) * 0.2, [0, a, 0], [1.1, 0.7, 1])); }),
  ]), 0.035), vifta);
  let fart = 0, sett = r.v.hundar[r.echo].antalFormaga;
  const nara = [9, 9];
  vy.uppdatera.push((t, dt) => {
    if (!g.visible) return;
    const e = r.v.hundar[r.echo];
    if (e.antalFormaga !== sett) (sett = e.antalFormaga), hypot(e.x - x, e.z - z) < 7 && (fart = 1);
    r.v.hundar.forEach((h, i) => { const d = hypot(h.x - x - 0.6, h.z - z); if (d < 2.4 && nara[i] >= 2.4) fart = max(fart, klam(hypot(h.vx, h.vz) / 7)); nara[i] = d; });
    fart = max(0.12, fart * Math.exp(-dt * 0.75));
    const p = duk.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = bas[i * 3] / B, q = mjuk(f * 1.4); p.setZ(i, (sin(f * 7 - t * (2 + fart * 9)) * 0.17 + sin(f * 11 + bas[i * 3 + 1] * 3 - t * 5) * 0.06) * q * (0.25 + fart)); p.setY(i, bas[i * 3 + 1] - q * 0.06 * klam((H / 2 - bas[i * 3 + 1]) / H)); }
    p.needsUpdate = true;
    duk.computeVertexNormals();
    vifta.rotation.y = sin(t * 0.8) * 0.05 + sin(t * 6) * 0.1 * (fart - 0.12);
  });
}

