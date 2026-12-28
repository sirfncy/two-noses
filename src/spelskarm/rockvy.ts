import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Rockaplan } from '../regler/rockan';
import type { Bubblor } from './bubblor';
import { boll, cyl, farga, ihop, pa, ror, sak, slump } from './former';
import { Flock, havsfarg, havskontur, ihav, type Havspensel } from './havsfarg';
import { BERG, bordkorall, grenkorall, kelp, KORALL, rorsvamp, solfjader } from './korall';
import { sten } from './klippor';
import { tassmarke } from './ringar';
import type { Sandmoln } from './sandmoln';
import { Spranget } from './spranget';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos, min, max, abs, exp } = Math, R = INST.hav.rocka;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Valven i dalen, från mitten till stenarnas mitt: åt sidorna och uppåt. */
const VALV = { ut: 8, upp: 12.4 };
const VEM = ['skall', 'klibb'] as const, SIDA = [-1, 1] as const;

/** Halva bredden på en bit av rockan, från nosen (0) till svansroten (1). Vingarna är bredast en bit bakom huvudet. */
const vid = (s: number) => (s < 0.42 ? 0.75 + 2.85 * Math.pow(s / 0.42, 1.15) : 0.16 + 3.44 * Math.pow((1 - s) / 0.58, 1.7));
const LANGD = 3.7, RADER = 26, VARV = 40, BRED = 3.6;
/** En punkt på den platta kroppen i vila: x åt sidan, y uppåt och z bakåt. */
function vila(i: number, j: number): [number, number, number] {
  const s = i / (RADER - 1), v = (j / VARV) * 2 * P, w = vid(s), c = cos(v), x = Math.sign(c) * Math.pow(abs(c), 0.8) * w, slut = Math.sqrt(max(0, sin(min(1, s * 7) * P * 0.5))) * Math.sqrt(max(0, min(1, (1 - s) * 9)));
  const tjock = (0.44 * exp(-((x / 0.95) ** 2)) + 0.075) * (0.25 + 0.75 * slut), y = Math.sign(sin(v)) * tjock * min(1, abs(sin(v)) * 2.6);
  return [x, y * (y > 0 ? 1 : 0.8), (s - 0.46) * LANGD + 0.75 * Math.pow(abs(x) / BRED, 1.6)];
}

/** Jätterockan: en enda mjuk kropp som läggs om i varje bild, så att vingarna slår hela vägen ut. */
class Rockform {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage = new Float32Array(RADER * VARV * 3);
  private bas: [number, number, number][] = [];
  private ogon: THREE.Object3D;
  private svans: THREE.Object3D[] = [];
  constructor() {
    const farg = new Float32Array(this.lage.length), index: number[] = [], nr = new THREE.BufferAttribute(new Float32Array(this.lage.length), 3).setUsage(THREE.DynamicDrawUsage), RYGG = new THREE.Color('#3b5fc4'), MORK = new THREE.Color('#2b3f94'), LJUS = new THREE.Color('#6f9bf0'), MAGE = new THREE.Color('#fff1d6'), VIT = new THREE.Color('#e9f6ff'), c = new THREE.Color();
    for (let i = 0; i < RADER; i++) for (let j = 0; j < VARV; j++) {
      const p = vila(i, j), k = i * VARV + j;
      this.bas.push(p);
      const [x, y, z] = p;
      c.copy(RYGG).lerp(LJUS, mjuk(1 - abs(x) / 1.5) * 0.5).lerp(MORK, mjuk((abs(x) - 2.2) / 1.2));
      // Prickar på vingarna, lika på båda sidor.
      if (brus(abs(x) * 1.9 + 5, 2, z * 1.9) > 0.63 && abs(x) > 0.9) c.copy(VIT);
      if (y < -0.012) c.copy(MAGE);
      c.toArray(farg, k * 3);
      if (i < RADER - 1) { const a = k, b = i * VARV + ((j + 1) % VARV); index.push(a, b, a + VARV, b, b + VARV, a + VARV); }
    }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(farg, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, havsfarg), linje = new THREE.Mesh(this.geo, havskontur(0.05));
    linje.userData.kontur = true;
    kropp.castShadow = kropp.receiveShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    // Ögonen sitter på knölar på huvudets sidor, med blanka ögonlock, och framför munnen de två hornen som den styr maten med.
    this.ogon = ihav(sak(ihop([-1, 1].flatMap((s) => [
      pa(boll(0.3, '#3b5fc4', 16), s * 0.8, 0.12, -1.42), pa(boll(0.225, '#ffffff', 16), s * 0.95, 0.19, -1.5), pa(boll(0.125, '#1c1430', 12), s * 1.13, 0.21, -1.56), pa(boll(0.04, '#ffffff', 7), s * 1.22, 0.3, -1.56),
      ror([[s * 0.62, 0, -1.5], [s * 0.74, 0.02, -1.95], [s * 0.6, -0.06, -2.3], [s * 0.36, -0.14, -2.42]], 0.13, (_x, y) => (y > -0.1 ? '#3b5fc4' : '#fff1d6'), 14, 9),
    ])), 0.04), 0.04);
    let forr: THREE.Object3D = this.g;
    // Svansen: smala leder på rad. Roten är en tjock knöl som fyller hela öppningen där kroppen slutar.
    for (let k = 0; k < 7; k++) {
      const led = pa(cyl(0.12 - k * 0.013, 0.105 - k * 0.013, 0.56, k % 2 ? '#6f9bf0' : '#3b5fc4', 9), 0, 0, 0.25, [P / 2, 0, 0]);
      const g = ihav(sak(k ? led : ihop([led, pa(boll(0.23, '#3b5fc4', 14), 0, 0, 0.06, [0, 0, 0], [1, 0.86, 1.35])]), 0.03), 0.03);
      g.position.z = k ? 0.5 : 1.88;
      forr.add(g);
      this.svans.push((forr = g));
    }
    this.g.add(kropp, linje, this.ogon);
  }
  /** slag är hur stora vingslagen är, fas var i slaget den är och hang hur mycket vingarna hänger. */
  rita(fas: number, slag: number, hang: number, t: number, nick = 0) {
    this.bas.forEach(([x, y, z], k) => {
      const u = abs(x) / BRED, lyft = slag * Math.pow(u, 1.5) * sin(fas - u * 1.5) + 0.1 * slag * -sin(fas) - hang * Math.pow(u, 1.3);
      this.lage[k * 3] = x * (1 - 0.12 * abs(slag * sin(fas - u) * u) - 0.05 * u * hang);
      this.lage[k * 3 + 1] = y + lyft;
      this.lage[k * 3 + 2] = z + 0.12 * slag * u * cos(fas - u);
    });
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    // Svansen hänger kvar där kroppen kom ifrån när den dyker eller stiger, så att den aldrig sticker upp framför hundarna.
    this.svans.forEach((g, i) => g.rotation.set(0.1 * sin(fas * 0.5 - i * 0.7) + (i ? 0 : 0.05 * hang) - (i < 3 ? nick * 0.38 : 0), 0.16 * sin(t * 1.4 - i * 0.6), 0));
  }
}

/** Dalen som rockan bär dem genom: två höga valv av sten, resterna av ett tredje, skogen av kelp och stora bordskoraller, långt ner under vägen upp mot ljuset. */
export function dalen(pensel: Havspensel, p: Rockaplan) {
  const vid_ = (d: number) => p.z - d, N = 15;
  // Valven är högre än kameran, som följer med under dem. Där rockan börjar stiga skulle ett valv hamna mellan kameran och hundarna, så av det sista står bara fötterna kvar.
  [...p.valv, p.rasat].forEach((d, n) => {
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * P, z = vid_(d) + (slump(k, d) - 0.5) * 0.6, s = 1.2 + 0.3 * slump(k, 3 + d) + 0.35 * abs(cos(a)), helt = n < p.valv.length;
      if (!helt && sin(a) > 0.45) continue;
      pensel.stort(z, pa(sten(s, k + d, BERG[(k + n * 3) % 4]), cos(a) * VALV.ut, sin(a) * VALV.upp, z, [0, k, a], [1, 1, 0.9]));
      if (k % 3 === 1 && sin(a) < 0.95) pensel.stort(z, pa([grenkorall, rorsvamp, solfjader][k % 2](1, KORALL[(k + n * 3) % 6], k), cos(a) * (VALV.ut + s * 0.6), sin(a) * VALV.upp + s * 0.75, z));
    }
  });
  for (let k = 0; k < 40; k++) {
    const s = k % 2 ? 1 : -1, d = 20 + k * 2.9 + slump(k, 2) * 2, x = s * (7.4 + slump(k, 4) * 3.6), z = vid_(d);
    if (d > 128) continue;
    if (k % 5 === 0) pensel.stort(z, pa(bordkorall(1.7 + slump(k, 5), 1.6 + 1.4 * slump(k, 6), k, KORALL[k % 6]), x, 0, z));
    else pensel.stort(z, pa(kelp(5 + slump(k, 7) * 5, k), x, 0, z, [0, k, 0]));
  }
}

/** Rockan i bild: hur den sover, simmar och hoppar, tassmärkena på ryggen, knapparna före hoppet och vattnet som stänker. */
export function rockan(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.rockan;
  if (!q) return;
  const { p } = q, form = new Rockform(), luta = new THREE.Group(), marken = SIDA.map((s, i) => { const m = new THREE.Mesh(tassmarke(VEM[i], 0.95), havsfarg); m.position.set(s * R.isar, R.rygg + 0.03, 0.15); return m; });
  luta.rotation.order = 'YXZ';
  luta.add(form.g, ...marken);
  vy.rot.add(luta);
  const ringar = VEM.map((vem, i) => vy.ring(1, vem, 'klick', p.x + SIDA[i] * 2.5, 0.08, p.z + 0.2)), knappar = VEM.map((vem) => new Handlingsknapp(vem, 0.72));
  vy.rot.add(...knappar.map((k) => k.g));
  // Stänket när den bryter ytan: droppar i en krona.
  const N = 54, stank = new Flock(farga(new THREE.IcosahedronGeometry(1, 1), '#e9fbff'), N, 0), fart = Array.from({ length: N }, () => new THREE.Vector3()), plats = Array.from({ length: N }, () => new THREE.Vector3(0, -99, 0)), o = new THREE.Object3D();
  stank.m.castShadow = false;
  vy.rot.add(stank.g);
  const sprang = new Spranget(vy, q);
  let fas = 0, ute = false, kvar = 0, slag = 0.25, hang = 0.3, lut = 0, nick = 0, bubbla = 0, upp = q.fas === 'klar' ? 99 : 0;
  const plaska = (x: number, z: number, kraft: number) => {
    kvar = 1.8;
    plats.forEach((v, k) => { const a = (k / N) * 2 * P * 3, r = 0.6 + 1.6 * slump(k, 1); v.set(x + cos(a) * r, p.yta, z + sin(a) * r); fart[k].set(cos(a) * (1.4 + 2.4 * slump(k, 2)), (4 + 5.5 * slump(k, 3)) * kraft, sin(a) * (1.4 + 2.2 * slump(k, 4)) - 2); });
  };
  vy.uppdatera.push((t, dt) => {
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, simmar = q.fas === 'simmar';
    if (q.fas === 'klar') upp += dt;
    // När de har hoppat av vinkar den med vingen och simmar i väg uppåt.
    luta.visible = upp < 9 && mitt < p.z + 60 && !hav.ubat?.ombord(0);
    if ((kvar -= dt) > 0) {
      plats.forEach((v, k) => { fart[k].y -= 13 * dt; v.addScaledVector(fart[k], dt); o.position.copy(v); o.rotation.set(0, 0, 0); o.scale.setScalar(v.y < p.yta - 0.3 && fart[k].y < 0 ? 0.001 : (0.09 + 0.17 * slump(k, 5)) * min(1, kvar * 3)); o.updateMatrix(); stank.m.setMatrixAt(k, o.matrix); });
      stank.klar();
    } else stank.g.visible = false;
    if (!luta.visible) return void knappar.forEach((k) => k.rita(t, dt, false));
    if (q.hoppar !== ute) (ute = q.hoppar), plaska(q.x, q.z, ute ? 1 : 1.25);
    const vaken = simmar || upp > 0, glider = q.hoppar || (simmar && q.vy < -3), mal = !vaken ? 0.05 : glider ? 0.22 : simmar && q.vy > 3 ? 0.95 : 0.62;
    slag += (mal - slag) * min(1, dt * 4);
    hang += ((vaken ? (glider ? -0.25 : 0) : 0.36) - hang) * min(1, dt * 3);
    fas += dt * (vaken ? (glider ? 2.4 : simmar && q.vy > 3 ? 7.5 : 4) : 1.1);
    form.rita(fas, slag, hang, t, nick);
    const mjukt = min(1, dt * 7);
    lut += ((q.fas === 'klar' ? 0.35 * sin(upp * 5) * exp(-upp * 0.5) : q.lut) - lut) * mjukt;
    nick += ((simmar ? Math.atan2(q.vy, max(3, q.fart)) * 0.85 : upp > 0 ? 0.5 * mjuk((upp - 0.8) / 1.5) : 0) - nick) * mjukt;
    sprang.rita(dt, lut, slag * sin(fas));
    // Först sjunker den undan, så att hundarna kommer av. Sedan svänger den i väg åt sidan och uppåt.
    const bort = max(0, upp - 0.9);
    luta.position.set(q.x + 1.7 * bort * bort, q.y + (upp > 0 ? 0.7 * bort * bort - 0.6 * mjuk(upp / 0.5) : vaken ? 0.05 * sin(t * 2) : 0), q.z - 1.6 * bort);
    luta.rotation.set(nick, upp > 0 ? -0.9 * mjuk((upp - 0.8) / 1.6) : -q.vx * 0.05, -lut);
    marken.forEach((m, i) => (m.visible = q.fas === 'vantar' && !q.pa[vy.v.med(VEM[i])]));
    ringar.forEach((r, i) => { const nr = vy.v.med(VEM[i]), h = vy.v.hundar[nr], bort = Math.hypot(h.x - p.x, h.z - p.z); r.rita(t, dt, { visa: q.fas === 'vantar' && !q.pa[nr] && bort < 13, nara: bort < R.nara }); });
    knappar.forEach((k, i) => {
      const nr = vy.v.med(VEM[i]) as 0 | 1, h = vy.v.hundar[nr], hopp = simmar && !q.sats[nr] && q.d > p.hopp[0] - p.sats - 1 && q.d < p.hopp[0], ombord = q.fas === 'vantar' && !q.pa[nr] && Math.hypot(h.x - p.x, h.z - p.z) < R.nara + 3;
      k.g.position.set(hopp ? h.x + SIDA[i] * 0.75 : p.x + SIDA[i] * 1.6, (hopp ? h.y : q.y) + 1.9, (hopp ? h.z : p.z) + 0.2);
      k.rita(t, dt, hopp || ombord, hopp || q.kan(h, nr));
    });
    if (simmar && !q.hoppar && (bubbla -= dt) < 0) {
      bubbla = 0.05;
      const s = Math.random() < 0.5 ? -1 : 1;
      bubblor.ny(q.x + s * (2.6 + Math.random()), q.y + 0.1, q.z + 1.2, 0.06 + Math.random() * 0.13, 0.4);
    }
    if (simmar && q.tid < 1.3 && q.tid > 0.6 && Math.random() < 0.5) moln.runt(q.x, 0.1, q.z, 5, 1.6, 0.8);
  });
}
