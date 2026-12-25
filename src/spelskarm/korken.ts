import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { HUNDAR } from '../karaktarer';
import type { Havet } from '../regler/havet';
import { SNORET } from '../regler/revet';
import type { Bubblor } from './bubblor';
import { Forankring } from './forankring';
import { boll, BRUS, cyl, farga, ihop, pa, ring, ror, sak, slump, svarv } from './former';
import { ihav } from './havsfarg';
import { sten } from './klippor';
import { hjarnkorall } from './korall';
import type { Sandmoln } from './sandmoln';
import { Slang } from './slang';
import { Pilbage, pilhall, Startmarke } from './vagvisare';
import type { Varldsvy } from './varldsvy';

const P = Math.PI;

/** En klocka av mässing med röd rosett. Den hänger i sin topp, i origo. */
const klocka = () => ihop([
  svarv([[0, -0.3], [0.2, -0.4], [0.29, -0.52], [0.345, -0.52], [0.34, -0.47], [0.25, -0.36], [0.215, -0.22], [0.16, -0.06], [0.07, 0.02], [0, 0.02]], (x, y, z) => (y > -0.12 && y < -0.05 ? '#e0901f' : y < -0.46 ? '#ffe08a' : Math.hypot(x, z) < 0.2 && y < -0.25 ? '#8a4f14' : '#ffc933'), 18),
  ...[-1, 1].map((s) => pa(boll(0.1, '#f2543f', 8), s * 0.11, 0.05, 0.02, [0, 0, s * 0.5], [1.25, 0.75, 0.5])), pa(boll(0.055, '#c9392a', 7), 0, 0.05, 0.05),
]);

/** Spöna med klockorna. Benet är kläppen. Från toppen går ett snöre ner till ringen som den stora drar i, och den blå ringen visar var den lilla ska skälla. */
export function spona(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const N = 13, M = 16, form = klocka(), farger = ['#7fe0c4', '#ff8fc0', '#ffb03b'], { v } = vy;
  const klockor = hav.revet.spon.map((q, i) => {
    const bas = new THREE.Color(farger[i % 3]), ljus = bas.clone().lerp(new THREE.Color('#fff'), 0.45), s = new Slang(N, 7, (k) => (k % 2 ? ljus : bas), 0.032), g = ihav(sak(form.clone(), 0.032), 0.032), { p } = q;
    // Snöret: tvinnat i den storas gula och vitt, med en mässingsring i änden.
    const gul = new THREE.Color(HUNDAR[1].farg), vit = new THREE.Color('#fff4d6'), snore = new Slang(M, 6, (k) => (k % 2 ? vit : gul), 0.026), ogla = ihav(sak(ihop([pa(ring(0.26, 0.07, '#ffc933'), 0, -0.24, 0), pa(boll(0.09, '#e0901f', 8), 0, 0.03, 0)]), 0.032), 0.032);
    for (const r of [s, snore]) {
      r.g.children[1].userData.kontur = true;
      ihav(r.g, 0.03);
      vy.lagg(r.g, 0, 0, 0);
      vy.bitar[vy.bitar.length - 1].z = p.z;
    }
    vy.lagg(g, p.x, p.h, p.z);
    vy.lagg(ogla, p.x + p.at * SNORET, 0.6, p.z);
    vy.lagg(ihav(sak(ihop([hjarnkorall(0.34, farger[(i + 1) % 3], i), pa(boll(0.13, farger[i % 3], 8), 0, 0.28, 0)]), 0.04), 0.04), p.x, -0.02, p.z);
    const drag = vy.ring(0.85, 'klibb', 'hall', p.x + p.at * (SNORET + 0.8), 0.05, p.z), skall = vy.ring(0.8, 'skall', 'klick', q.under[0], 0.05, p.z);
    vy.grepp.set(`spo${i}`, () => ({ p: ogla.position.clone().add(new THREE.Vector3(0, -0.3, 0)).toArray(), r: 0.12, ut: 0.36 }));
    const mitt = Array.from({ length: N }, () => new THREE.Vector3()), rep = Array.from({ length: M }, () => new THREE.Vector3()), topp = new THREE.Vector3(), slut = new THREE.Vector3();
    let gung = 0, gfart = 0, forr = 0, ringt = q.ringt, tid = 9;
    vy.uppdatera.push((t, dt) => {
      if (!g.visible) return;
      const vaj = Math.sin(t * 1.2 + i * 2) * 0.1 * (1 - q.ner), [tx, ty, tz] = q.topp(), stor = v.hundar[v.med('klibb')], liten = v.hundar[v.med('skall')], klar = q.tom || q.ben.tid >= 0;
      topp.set(tx + vaj, ty, tz);
      // Spöet reser sig rakt ur korallen och böjer sig mer ju högre upp.
      for (let k = 0; k < N; k++) { const f = k / (N - 1), b = f ** 2.1, h = p.h * (f - 0.12 * q.ner * Math.sin(f * P)); mitt[k].set(p.x + (topp.x - p.x) * b, 0.1 + (h - 0.1) + (topp.y - p.h) * f ** 3, p.z + (topp.z - p.z) * b); }
      s.satt(mitt, (k) => 0.11 - 0.05 * (k / (N - 1)));
      const acc = (topp.x - forr) / Math.max(dt, 0.004);
      forr = topp.x;
      gfart += (-gung * 60 - gfart * 2.2 - acc * 1.4) * Math.min(dt, 0.05);
      gung += gfart * Math.min(dt, 0.05);
      gung = Math.max(-0.7, Math.min(0.7, gung));
      if (q.ringt !== ringt) (ringt = q.ringt), (tid = 0), (gfart += 9), bubblor.moln(topp.x, topp.y - 0.4, topp.z, 9, 0.1, 1.2);
      tid += dt;
      g.position.copy(topp);
      g.rotation.set(0, 0, gung);
      g.scale.setScalar(1.15 * (1 + 0.16 * Math.exp(-tid * 5) * Math.sin(tid * 30)));
      // Ringen hänger strax ovanför sanden. Drar den stora i den följer den med svansen.
      const haller = stor.fast === `spo${i}`, dx = stor.x - (p.x + p.at * SNORET), l = Math.abs(dx) || 1;
      slut.set(p.x + p.at * SNORET + (haller ? (dx / l) * Math.max(0, l - 0.95) : Math.sin(t * 0.9 + i) * 0.06), haller ? 0.95 : 0.72 + Math.sin(t * 1.3 + i) * 0.05, p.z + (haller ? (stor.z - p.z) * 0.6 : 0));
      ogla.position.lerp(slut, Math.min(1, dt * 12));
      ogla.rotation.z += ((haller ? (p.at * P) / 2.6 : 0) - ogla.rotation.z) * Math.min(1, dt * 12);
      rep.forEach((r, k) => { const f = k / (M - 1); r.lerpVectors(topp, ogla.position, f).y -= Math.sin(f * P) * 0.5 * (1 - q.ner); });
      snore.satt(rep, () => 0.045);
      const nara = (h: { x: number; z: number }, x: number, d: number) => Math.hypot(h.x - x, h.z - p.z) < d;
      drag.rita(t, dt, { visa: !klar && !vy.film && nara(stor, p.x, 11), nara: nara(stor, p.x + p.at * (SNORET + 0.8), 2.4), haller });
      skall.rita(t, dt, { visa: !klar && !vy.film && nara(liten, p.x, 11), nara: nara(liten, q.under[0], 1.7) && q.ner > 0.7, haller: false });
    });
    return { q, g, get gung() { return gung; } };
  });
  return (n: number): [number, number, number] | null => {
    const k = klockor.find(({ q }) => q.p.godis === n);
    if (!k) return null;
    const { g, gung, q } = k;
    if (q.ben.tid >= 0) return [q.under[0], q.ben.y, q.p.z];
    return [g.position.x + Math.sin(gung) * 0.62, g.position.y - 0.66, g.position.z];
  };
}

/** Bubblor som strömmar uppåt i en pelare och sedan framåt över muren, och ljuset i den. */
class Bubbelpelare {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private ljus;
  private N = 96;
  constructor(bubblor: Bubblor, private R: number, private topp: number, private fram: number) {
    this.m = new THREE.InstancedMesh(bubblor.g.geometry, bubblor.g.material, this.N);
    this.m.frustumCulled = false;
    this.m.renderOrder = 4;
    const punkter = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...this.vid(i / 8, 0, 0))), rorform = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkter), 26, R * 0.92, 16);
    this.ljus = { tid: { value: 0 }, vaxt: { value: 0 } };
    const ljus = new THREE.Mesh(rorform, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.ljus,
      vertexShader: 'varying vec2 vU;varying vec3 vN,vV,vP;void main(){vU=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: `${BRUS}uniform float tid,vaxt;varying vec2 vU;varying vec3 vN,vV,vP;
void main(){vec2 k=vec2(cos(vU.y*6.28319),sin(vU.y*6.28319));float m=abs(dot(normalize(vN),normalize(vV))),s=n3(vec3(k*3.5,vU.x*7.-tid*1.6)),r=n3(vec3(k*8.,vU.x*16.-tid*2.6));
float a=(.1+.3*smoothstep(.45,.8,s)+.24*smoothstep(.6,.8,r))*smoothstep(0.,.75,m)*smoothstep(vaxt,vaxt-.14,vU.x)*(1.-smoothstep(.72,1.,vU.x));
gl_FragColor=vec4(mix(vec3(.6,.9,.98),vec3(1.),smoothstep(.55,.85,s)),a);
#include <colorspace_fragment>
}`,
    }));
    ljus.renderOrder = 3;
    this.g.add(this.m, ljus);
  }
  /** Vägen: rakt upp, och sedan i en båge framåt. */
  private vid(f: number, x: number, z: number): [number, number, number] {
    const q = f < 0.6 ? f / 0.6 : 1, v = Math.max(0, (f - 0.6) / 0.4), y = q * this.topp + Math.sin(v * P * 0.7) * 1.4;
    return [x * (0.35 + 0.65 * Math.min(1, f * 2.2)), y, z * (0.35 + 0.65 * Math.min(1, f * 2.2)) - this.fram * v * v * (1.6 - 0.6 * v)];
  }
  rita(t: number, tid: number) {
    // `bitar` har redan gömt den på långt håll.
    this.g.visible &&= tid > 0;
    if (!this.g.visible) return;
    this.ljus.tid.value = t;
    this.ljus.vaxt.value = Math.min(1.2, tid * 0.7);
    const o = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < this.N; i++) {
      const f = (t * (0.3 + slump(i, 1) * 0.12) + slump(i, 2)) % 1;
      if (f > tid * 0.62) continue;
      const a = slump(i, 3) * 6.3 + t * (0.6 + slump(i, 4)), r = this.R * 0.9 * Math.sqrt(slump(i, 5)), [x, y, z] = this.vid(f, Math.cos(a) * r, Math.sin(a) * r), s = (0.06 + slump(i, 6) ** 2 * 0.26) * Math.min(1, f * 9) * Math.min(1, (1 - f) * 6), platt = 1 + Math.sin(t * 9 + i) * 0.1;
      this.m.setMatrixAt(n++, o.makeScale(s * platt, s / platt, s * platt).setPosition(x, y, z));
    }
    this.m.count = n;
    this.m.instanceMatrix.needsUpdate = true;
  }
}

/** En champagnekork: smal midja, rak hatt med platt ovansida, och en vriden mässingstråd runt midjan där slangen får tag. */
function champagnekork() {
  const form = svarv([[0, -0.5], [0.66, -0.5], [0.66, -0.1], [0.58, 0.3], [0.5, 0.62], [0.52, 0.84], [0.74, 0.96], [0.93, 1.08], [1, 1.24], [1.02, 1.42], [1.02, 1.58], [1.01, 1.74], [0.98, 1.9], [0.86, 2.02], [0.62, 2.05], [0.34, 2.05], [0, 2.05]], (a, b, c) => {
    // Pressade korn i tre toner, med mörka porer.
    const korn = brus(a * 3.4 + 3, b * 3.8, c * 3.4), por = brus(a * 7.5, b * 9 + 5, c * 7.5);
    return por > 0.7 ? '#6f3a14' : korn > 0.62 ? '#ffc27c' : korn < 0.4 ? '#c9742f' : '#ef9c4e';
  }, 34);
  const tvinnad = Array.from({ length: 25 }, (_, i): [number, number, number] => { const v = (i / 24) * 2 * P; return [Math.cos(v) * 0.6, 0.72 + Math.sin(v * 6) * 0.05, Math.sin(v) * 0.6]; });
  return ihop([form, ror(tvinnad, 0.07, '#ffc933', 60, 6), pa(farga(new THREE.TorusGeometry(0.2, 0.06, 6, 16), '#ffc933'), 0.05, 0.6, 0.74, [0.5, 0, 0.3])]);
}

/** Korken som snörs åt av slangen: den vanliga formen, och hur den ändras medan midjan blir smalare. */
class Snorkork {
  readonly g = ihav(sak(champagnekork(), 0.05));
  private delar: { p: THREE.BufferAttribute; bas: Float32Array }[] = [];
  private nu = -1;
  constructor() {
    this.g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position as THREE.BufferAttribute;
      if (this.delar.some((q) => q.p === p)) return;
      p.setUsage(THREE.DynamicDrawUsage);
      this.delar.push({ p, bas: Float32Array.from(p.array) });
    });
  }
  /** s är hur hårt den är åtsnörd, 0 till 1. Det som kläms ur midjan hamnar i hatten. */
  snor(s: number) {
    if (Math.abs(s - this.nu) < 0.002) return;
    this.nu = s;
    for (const { p, bas } of this.delar) {
      const a = p.array as Float32Array;
      for (let i = 0; i < a.length; i += 3) {
        const y = bas[i + 1], midja = Math.exp(-(((y - 0.6) / 0.27) ** 2)), hatt = Math.max(0, Math.min(1, (y - 0.85) / 0.4)), k = 1 - 0.4 * s * midja + 0.16 * s * hatt;
        a[i] = bas[i] * k;
        a[i + 1] = y + 0.2 * s * hatt;
        a[i + 2] = bas[i + 2] * k;
      }
      p.needsUpdate = true;
    }
  }
}
/** Korken i botten. Den darrar och läcker bubblor, och när den lossnar far den till väders. */
export function korken(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.propp;
  if (!q) return;
  const { x, z, pelare, ring } = q.p, { v } = vy, liten = v.med('skall') as 0 | 1;
  const form = new Snorkork(), kork = vy.lagg(form.g, x, 0, z), fast = new Forankring(vy, 'proppen', ring.x, ring.z, q.p);
  // Pilarna som jagar varandra runt korken, åt det håll som den lilla ska simma.
  const pilar = new Pilbage(vy, 'skall', 5, 1.15), start = new Startmarke(vy, 'skall');
  // Källan: en ring av stenar runt ett mörkt hål.
  vy.lagg(ihav(sak(ihop([...Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 2 * P + slump(k, 1) * 0.3, r = 0.24 + slump(k, 2) * 0.17; return pa(sten(r, k, ['#8b7bb0', '#6d74ac', '#a79ccc'][k % 3]), Math.cos(a) * 1.16, r * 0.3, Math.sin(a) * 1.16, [0, k, 0], [1.25, 0.85, 1]); }), pa(cyl(0.98, 1.02, 0.03, '#23324f', 24), 0, 0.02, 0)]), 0.045), 0.045), x, 0, z);
  const pelaren = new Bubbelpelare(bubblor, pelare.r, pelare.topp, pelare.fram);
  vy.lagg(pelaren.g, x, 0, z);
  let bubbla = 0, sett = q.borta, s = 0, varv = 0, upp = 0, ufart = 0;
  vy.uppdatera.push((t, dt) => {
    const h = v.hundar[liten], van = v.hundar[liten ? 0 : 1], nara = Math.hypot(h.x - x, h.z - z), fritt = !hav.revet.draken?.nu, snurr = !q.borta && fritt && !vy.film && Math.min(nara, Math.hypot(van.x - x, van.z - z)) < 9;
    // Märkena syns först när strömmarna framför är borta.
    fast.rita(t, dt, !q.borta && fritt);
    // Hela varvet är pilar i den lillas färg. De ligger stilla tills den stora håller emot, och då far de runt.
    const at = q.lindat > 0.3 ? q.at : 1;
    varv += dt * (q.haller ? 1.5 : 0) * at;
    pilar.rita(dt, snurr, (k) => { const a = -varv - ((k * 2 * P) / 5) * at; return { x: x + Math.cos(a) * 2, z: z + Math.sin(a) * 2, hall: pilhall(Math.sin(a) * at, -Math.cos(a) * at), s: q.haller ? 1 + 0.08 * Math.sin(t * 5 - k) : 0.8 }; });
    start.rita(t, dt, snurr && !q.haller && q.lindat < 0.3, x + 2, z + 1.4, Math.hypot(h.x - x - 2, h.z - z - 1.4) < 0.8);
    pelaren.rita(t, q.borta ? q.tid : 0);
    if (!q.borta) {
      // Otålig: då och då rycker den till, och mer ju hårdare de drar.
      const puls = Math.max(0, Math.sin(t * 2.3)) ** 8;
      s += (q.snord - s) * Math.min(1, dt * 10);
      form.snor(s);
      const skak = 0.012 + puls * 0.035 + s * 0.05;
      // För varje halvt varv hoppar den upp ett snäpp ur hålet.
      const halva = Math.floor((q.lindat + 0.05) / P);
      ufart += ((halva * 0.16 - upp) * 260 - ufart * 13) * Math.min(dt, 0.03);
      upp += ufart * Math.min(dt, 0.03);
      kork.position.set(x + Math.sin(t * 47) * skak * 0.5, upp + puls * 0.05 + Math.abs(Math.sin(t * 31)) * skak * 0.5, z);
      kork.rotation.set(Math.sin(t * 37) * skak, 0, Math.sin(t * 41 + 1) * skak);
      if ((bubbla -= dt * (1 + puls * 5 + s * 12)) < 0) {
        bubbla = 0.22;
        const a = Math.random() * 2 * P;
        bubblor.ny(x + Math.cos(a) * 0.75, 0.25, z + Math.sin(a) * 0.75, 0.05 + Math.random() * 0.08, 0.4);
      }
      return;
    }
    if (!sett) {
      sett = true;
      bubblor.moln(x, 0.8, z, 46, 0.32, 3.4, 2.4);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * P; moln.puff(new THREE.Vector3(x + Math.cos(a) * 0.9, 0.3, z + Math.sin(a) * 0.9), [Math.cos(a) * 3, 0.9, Math.sin(a) * 3], 0.7, 1.5); }
    }
    const f = q.tid;
    kork.visible = f < 1.9;
    if (!kork.visible) return;
    // Lite snett inåt, så att den far bakom hundarna och inte genom dem.
    kork.position.set(x + Math.sin(f * 6) * 0.4 * f, 0.6 + 17 * f * (1 - 0.16 * f), z - 2.2 * (1 - Math.exp(-f * 9)));
    // Hatten tippar bakåt, bort från den som simmar bredvid.
    kork.rotation.set(-f * 4.3, f * 2, f * 0.6);
    form.snor(Math.exp(-f * 5) * Math.cos(f * 26));
    kork.scale.set(1 - 0.18 * Math.exp(-f * 7), 1 + 0.45 * Math.exp(-f * 7), 1 - 0.18 * Math.exp(-f * 7));
    if (Math.random() < 0.8) bubblor.ny(kork.position.x, kork.position.y - 1, kork.position.z, 0.08 + Math.random() * 0.14, 0.7);
  });
}
