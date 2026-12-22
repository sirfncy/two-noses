import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { Simning } from '../regler/simning';
import type { Bubblor } from './bubblor';
import { boll, BRUS, cyl, ihop, kontur, konturform, malat, pa, ring } from './former';
import { YTAN } from '../varldar/korallrevet';
import type { Hund } from './hund';

const P = Math.PI;
const ROD = new THREE.Color('#f2543f'), LJUS = new THREE.Color('#ffb39c'), MASSING = new THREE.Color('#ffc933'), MORK = new THREE.Color('#d98f1f');
/** Så lång är varje gren från delningen till hjälmen. */
export const GREN = 2.7;
/** Hjälmen i figurens egna mått: glasets mitt och radie, och halsringens plats, lutning och radie. */
const HJALM: Record<string, { c: [number, number, number]; r: number; hals: [number, number, number]; lut: number; R: number }> = {
  liten: { c: [0, 1.4, 0.64], r: 0.82, hals: [0, 0.83, 0.34], lut: 0.42, R: 0.5 },
  stor: { c: [0, 1.95, 0.96], r: 0.86, hals: [0, 1.36, 0.68], lut: 0.42, R: 0.52 },
};

/** Glas: hjälmarna, och den stora bubblan i scenen dit. */
export const glas = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: `${BRUS}varying vec3 vN,vV;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
// Nästan osynligt i mitten, med en tjock ljus kant och två glansfläckar som på en burk.
vec3 f=mix(vec3(.66,.9,1.),vec3(1.),smoothstep(.55,.85,k));float a=.1+.22*smoothstep(.35,.7,k)+.5*smoothstep(.62,.8,k);
// Ytterst samma mörka linje som på allt annat.
float linje=smoothstep(.86,.9,k);f=mix(f,vec3(.03,.06,.09),linje);a=mix(a,.85,linje);
vec2 q=(n.xy-vec2(-.46,.46))*mat2(.72,.69,-.69,.72);
float g=1.-smoothstep(.8,1.,length(q/vec2(.12,.3))),h=1.-smoothstep(.7,1.,length((n.xy-vec2(-.16,.72))/vec2(.09,.05))),s=1.-smoothstep(.6,1.,length((n.xy-vec2(.55,-.42))/vec2(.07,.13)));
f=mix(f,vec3(1.),max(g,h));a=max(a,max(max(g,h)*.92,s*.5));gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
});

/** En rund glasburk med mässingsring om halsen och ett fäste för slangen. Sitter på huvudet och följer med när det rör sig. */
export function hjalm(k: Karaktar) {
  const { c, r, hals, lut, R } = HJALM[k.storlek], g = new THREE.Group(), n = k.figur.nacke, kula = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), glas);
  kula.position.set(...c);
  kula.renderOrder = 5;
  // Fästet sitter snett bakåt uppe på hjälmen.
  const ut = new THREE.Vector3(0, 0.86, -0.52).normalize(), fot = new THREE.Vector3(...c).addScaledVector(ut, r), vrid = Math.atan2(ut.z, ut.y);
  const metall = konturform(ihop([
    pa(ring(R, 0.085, '#ffc933'), ...hals, [P / 2 + lut, 0, 0], [1, 1, 1.25]),
    pa(ring(R * 1.02, 0.045, '#e0901f'), hals[0], hals[1] - 0.09, hals[2] - 0.06, [P / 2 + lut, 0, 0]),
    // Skruvar runt ringen.
    ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * 2 * P + 0.3, x = Math.sin(a) * (R + 0.05), z = Math.cos(a) * (R + 0.05); return pa(boll(0.052, '#fff2b8', 8), hals[0] + x, hals[1] - z * Math.sin(lut) + 0.05, hals[2] + z * Math.cos(lut) + 0.03); }),
    pa(cyl(0.13, 0.17, 0.12, '#ffc933', 14), fot.x, fot.y, fot.z, [vrid, 0, 0]),
    pa(cyl(0.085, 0.1, 0.2, '#e0901f', 12), fot.x, fot.y + ut.y * 0.12, fot.z + ut.z * 0.12, [vrid, 0, 0]),
  ]));
  const m = new THREE.Mesh(metall, malat);
  m.castShadow = true;
  const linje = new THREE.Mesh(metall, kontur(0.035)), topp = new THREE.Object3D(), mun = new THREE.Object3D(), lock = new THREE.Group();
  topp.position.copy(fot).addScaledVector(ut, 0.2);
  mun.position.set(c[0], c[1] + r * 0.8, c[2] - r * 0.1);
  lock.matrixAutoUpdate = false;
  lock.add(kula, topp, mun);
  g.add(m, linje, lock);
  // Fästet följer med glaset, men ligger i samma form som ringen så att hela hjälmen ritas på en gång.
  const delar = ['position', 'normal', 'kontur'].map((n) => ({ a: metall.attributes[n], bas: Float32Array.from(metall.attributes[n].array) })), v = new THREE.Vector3();
  const uppe = Array.from({ length: metall.attributes.position.count }, (_, i) => i).filter((i) => delar[0].bas[i * 3 + 1] > c[1] + r * 0.4);
  /** Ringen lutar bakåt mot axlarna, så att den inte tar i skålen när hunden böjer sig ner. */
  const luta = (hur: number) => {
    const mitt = new THREE.Vector3(...hals);
    g.rotation.x = -0.34 * hur;
    g.position.copy(mitt).applyEuler(g.rotation).negate().add(mitt).add(new THREE.Vector3(-n[0], -n[1] + 0.05 * hur, -n[2] - 0.07 * hur));
    g.updateMatrixWorld(true);
  };
  /** Flyttar glaset med sitt fäste, i hjälmens egna mått. */
  const lyft = (till: THREE.Matrix4) => {
    lock.matrix.copy(till);
    lock.updateMatrixWorld(true);
    delar.forEach(({ a, bas }, k) => {
      for (const i of uppe) (v.fromArray(bas, i * 3), k ? v.transformDirection(till) : v.applyMatrix4(till), a.setXYZ(i, v.x, v.y, v.z));
      a.needsUpdate = true;
    });
  };
  g.position.set(-n[0], -n[1], -n[2]);
  // Glasets mitt och halsringen, räknat från huvudets led.
  const fran = (q: readonly [number, number, number]) => new THREE.Vector3(q[0] - n[0], q[1] - n[1], q[2] - n[2]);
  return { g, topp, mun, kula, lyft, luta, skala: k.figur.skala, mitt: fran(c), hals: fran(hals), lut };
}
export type Hjalm = ReturnType<typeof hjalm>;

/** Flera rör i samma form, så att hela slangen är ett enda föremål. */
export class Knippe {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private normal: Float32Array;
  constructor(private ringar: number[], private m: number, farg: (ror: number, i: number, j: number) => THREE.Color, material: THREE.Material = malat, linjen: THREE.Material = kontur(0.03)) {
    const n = ringar.reduce((a, b) => a + b, 0), f = new Float32Array(n * m * 3), index: number[] = [];
    let o = 0;
    ringar.forEach((antal, ror) => {
      for (let i = 0; i < antal; i++, o++) for (let j = 0; j < m; j++) {
        farg(ror, i, j).toArray(f, (o * m + j) * 3);
        if (i < antal - 1) index.push(o * m + j, o * m + ((j + 1) % m), (o + 1) * m + j, (o + 1) * m + j, o * m + ((j + 1) % m), (o + 1) * m + ((j + 1) % m));
      }
    });
    this.lage = new Float32Array(n * m * 3);
    this.normal = new Float32Array(n * m * 3);
    const nr = new THREE.BufferAttribute(this.normal, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(f, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, material), linje = new THREE.Mesh(this.geo, linjen);
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  satt(ror: number, mitt: THREE.Vector3[], r: (i: number) => number) {
    const { m } = this, bas = this.ringar.slice(0, ror).reduce((a, b) => a + b, 0), fram = new THREE.Vector3(), a = new THREE.Vector3(0.02, 0.01, 1), b = new THREE.Vector3(), q = new THREE.Vector3(), n = mitt.length;
    mitt.forEach((p, i) => {
      fram.subVectors(mitt[Math.min(n - 1, i + 1)], mitt[Math.max(0, i - 1)]).normalize();
      a.addScaledVector(fram, -a.dot(fram)).normalize();
      b.crossVectors(fram, a);
      for (let j = 0; j < m; j++) {
        const v = (j / m) * 2 * P, o = ((bas + i) * m + j) * 3;
        q.set(0, 0, 0).addScaledVector(a, Math.cos(v)).addScaledVector(b, Math.sin(v)).toArray(this.normal, o);
        q.multiplyScalar(r(i)).add(p).toArray(this.lage, o);
      }
    });
    for (const namn of ['position', 'normal']) this.geo.attributes[namn].needsUpdate = true;
  }
}

const STAM = 96, GR = 30, HOGT = 26;
/** Runt räfflad slang: varannan ring är ljusare, och närmast fästena är den av mässing. */
export const rand = (i: number, n: number, bada: boolean) => (i < 3 || (bada && i > n - 4) ? (i % 2 ? MASSING : MORK) : i % 2 ? LJUS : ROD);

/**
 * Luftslangen: från ytan ner till delningen av mässing strax ovanför hundarna, och därifrån en gren till varje hjälm.
 * Den flyter uppåt, släpar efter när hundarna simmar och sträcks när de är långt ifrån varandra.
 */
export class Slangvy {
  readonly g = new THREE.Group();
  readonly hjalmar: [Hjalm, Hjalm];
  /** Delningens plats, och farten den har. */
  readonly delning = new THREE.Vector3();
  private fart = new THREE.Vector3();
  private knippe: Knippe;
  private stam: THREE.Vector3[] = [];
  private ut = Array.from({ length: STAM }, () => new THREE.Vector3());
  private grenar = [0, 1].map(() => Array.from({ length: GR }, () => new THREE.Vector3()));
  private forsta = true;
  private andas = [0.4, 1.5];
  /** Sekunder sedan hjälmarna ploppade av och for upp med slangen. -1 är på hundarna. */
  av = -1;
  /** 0 = slangen går rakt upp, 1 = den går ut framför vraket först. */
  fram = 0;
  /** Mitten på luftbubblorna runt vattenskålarna. Där inne lyfter glaset av sig självt och hänger i slangen, så att hunden kan dricka. */
  luft: THREE.Vector3[] = [];
  /** Glaset lyfter, eller sätter sig på plats igen. */
  vidLyft = (_i: number, _upp: boolean) => {};
  private uppe = [0, 0];
  private inne = [false, false];
  private lossat: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];

  constructor(private hundar: readonly Hund[], karaktarer: readonly Karaktar[], private bubblor: Bubblor) {
    this.hjalmar = [hjalm(karaktarer[0]), hjalm(karaktarer[1])];
    this.knippe = new Knippe([STAM, GR, GR], 9, (ror, i) => (ror ? rand(i, GR, true) : i < 9 ? (i < 2 || i === 6 ? MORK : MASSING) : i % 2 ? LJUS : ROD));
    this.g.add(this.knippe.g);
    hundar.forEach((h, i) => h.f.huvud.add(this.hjalmar[i].g));
  }
  /** Var slangen sitter på hjälmen, i världen. */
  private faste(i: number) {
    return this.hjalmar[i].topp.getWorldPosition(new THREE.Vector3());
  }

  private glaset(t: number, dt: number) {
    this.hundar.forEach(({ f }, i) => {
      const h = this.hjalmar[i], { c, r } = HJALM[i ? 'stor' : 'liten'], G = h.g.matrixWorld, mitt = f.huvud.localToWorld(h.mitt.clone()), inne = this.av < 0 && this.luft.some((p) => p.distanceTo(mitt) < INST.hav.luft.r - 0.45);
      if (inne !== this.inne[i]) this.vidLyft(i, (this.inne[i] = inne));
      if (!inne && !this.uppe[i]) return;
      const o = this.uppe[i] + (+inne - this.uppe[i]) * (1 - Math.exp(-dt * (inne ? 20 : 13)));
      this.uppe[i] = !inne && o < 0.004 ? 0 : o;
      h.luta(this.uppe[i]);
      const till = new THREE.Matrix4();
      if (this.uppe[i]) {
        // Rakt upp över huvudet, vänt som hunden, och där gungar det i slangen.
        const p = new THREE.Vector3(), q = new THREE.Quaternion(), sk = new THREE.Vector3(), nos = f.g.rotation.y;
        G.decompose(p, q, sk);
        q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 2.3 + i) * 0.1, nos, Math.sin(t * 1.9 + i * 2) * 0.12, 'YXZ')), o);
        mitt.lerp(new THREE.Vector3(mitt.x - Math.sin(nos) * r * sk.y * 0.5, mitt.y + r * sk.y * 1.85 + Math.sin(t * 3 + i) * 0.03, mitt.z - Math.cos(nos) * r * sk.y * 0.5), o);
        till.compose(p.set(0, 0, 0), q, sk);
        till.setPosition(mitt.sub(new THREE.Vector3(...c).applyMatrix4(till)));
        till.premultiply(G.clone().invert());
      }
      h.lyft(till);
    });
  }

  /** Hjälmarna glider av och följer med slangen upp till ytan. direkt är när de redan är borta. */
  lossa(direkt = false) {
    if (this.av >= 0) return;
    this.av = direkt ? 99 : 0;
    this.glaset(0, 9);
    this.hjalmar.forEach(({ g }) => {
      g.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sk = new THREE.Vector3();
      g.matrixWorld.decompose(p, q, sk);
      this.lossat.push({ p, q });
      this.g.add(g);
      g.scale.copy(sk);
    });
  }

  rita(s: Simning | null, t: number, dt: number) {
    if (this.av >= 0) {
      this.av += dt;
      this.g.visible = this.av < 3.2;
      if (!this.g.visible) return;
      this.hjalmar.forEach(({ g }, i) => { const { p, q } = this.lossat[i], f = Math.max(0, this.av - i * 0.22), y = 0.5 * Math.min(1, f * 4) + 2.6 * f * f; g.position.set(p.x + Math.sin(f * 5 + i) * 0.12, p.y + y, p.z + 3.4 * Math.min(1, f / 0.8) ** 2); g.quaternion.copy(q); g.rotateX(Math.sin(f * 6) * 0.2); });
    }
    this.hundar.forEach((h) => h.f.g.updateMatrixWorld(true));
    this.glaset(t, dt);
    const f = [this.faste(0), this.faste(1)], isar = f[0].distanceTo(f[1]), krok = s?.krok ?? null, mal = new THREE.Vector3();
    let vinklar: [number, number, number] | null = null;
    if (krok) {
      const a = Math.atan2(this.hundar[0].f.g.position.z - krok.z, this.hundar[0].f.g.position.x - krok.x), mitt = a + s!.varv / 2;
      vinklar = [a, mitt, a + s!.varv];
      mal.set(krok.x + Math.cos(mitt) * (krok.r + 0.1), (krok.y[0] + krok.y[1]) / 2, krok.z + Math.sin(mitt) * (krok.r + 0.1));
    } else {
      // Grenarna är lika långa hela tiden: ju längre isär, desto lägre hänger delningen.
      mal.lerpVectors(f[0], f[1], 0.5).y += Math.max(0.35, Math.sqrt(Math.max(0, GREN ** 2 - (isar / 2) ** 2)) * 0.8);
      mal.x += Math.sin(t * 0.9) * 0.08;
      mal.y += Math.sin(t * 1.3) * 0.06;
      mal.z += this.fram * 3.4;
    }
    if (this.forsta) (this.delning.copy(mal), this.fart.set(0, 0, 0));
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120), k = krok ? 260 : 60, broms = krok ? 26 : 9;
      this.fart.addScaledVector(mal.clone().sub(this.delning), k * h).multiplyScalar(Math.exp(-broms * h));
      this.delning.addScaledVector(this.fart, h);
    }
    const D = this.delning;
    // Stammen uppåt: varje led följer den under, lite för sent.
    const LED = 14, steg = HOGT / LED;
    for (let i = 0; i <= LED; i++) {
      const under = i ? this.stam[i - 1] : D, p = (this.stam[i] ??= new THREE.Vector3(D.x, D.y + i * steg, D.z));
      if (this.forsta || !i) p.set(D.x, D.y + i * steg, D.z);
      else {
        const m = Math.min(1, dt * 7);
        p.x += (under.x + Math.sin(t * 0.7 + i * 0.6) * 0.09 - p.x) * m;
        p.z += (under.z + Math.cos(t * 0.6 + i * 0.5) * 0.07 - p.z) * m;
        p.y = under.y + steg;
      }
    }
    this.forsta = false;
    const kurva = new THREE.CatmullRomCurve3(this.stam);
    // Tätare med ringar längst ner, där man ser den. Den tar slut strax ovanför ytan.
    const langd = Math.max(0.02, Math.min(1, (YTAN + 1.5 - D.y) / HOGT));
    this.ut.forEach((p, i) => kurva.getPoint(Math.min(langd, (i / (STAM - 1)) ** 1.75), p));
    this.knippe.satt(0, this.ut, (i) => (i < 6 ? [0.03, 0.15, 0.19, 0.19, 0.15, 0.11][i] : i < 9 ? 0.125 : 0.078 + (i % 2 ? 0.014 : 0)));
    f.forEach((till, i) => {
      const rad = this.grenar[i], nacke = till.clone().sub(this.hjalmar[i].kula.getWorldPosition(new THREE.Vector3())).normalize(), p: THREE.Vector3[] = [D.clone()];
      if (krok && vinklar) {
        const [a, mitt, b] = vinklar, sida = Math.sign(b - a), egen = i ? b : a, d = Math.hypot(this.hundar[i].f.g.position.x - krok.x, this.hundar[i].f.g.position.z - krok.z), rakt = egen + (i ? -1 : 1) * sida * Math.acos(Math.min(1, krok.r / Math.max(krok.r, d)));
        // Runt kroken tills slangen går rakt mot hunden.
        const n = 7, y = (krok.y[0] + krok.y[1]) / 2;
        if ((i ? rakt - mitt : mitt - rakt) * sida > 0) for (let q = 1; q <= n; q++) { const v = mitt + ((rakt - mitt) * q) / n; p.push(new THREE.Vector3(krok.x + Math.cos(v) * (krok.r + 0.09), y + (q / n) * 0.03, krok.z + Math.sin(v) * (krok.r + 0.09))); }
      } else p.push(D.clone().lerp(till, 0.3).add(new THREE.Vector3((till.x - D.x) * 0.16, -0.12, (till.z - D.z) * 0.16)));
      p.push(till.clone().addScaledVector(nacke, 0.34), till);
      const c = new THREE.CatmullRomCurve3(p, false, 'centripetal');
      c.arcLengthDivisions = 60;
      rad.forEach((q, k) => c.getPointAt(k / (GR - 1), q));
      this.knippe.satt(i + 1, rad, (k) => (k < 3 ? 0.13 - k * 0.012 : k > GR - 4 ? 0.085 : 0.056 + (k % 2 ? 0.012 : 0)));
    });
    // De andas: då och då en klunga bubblor ur hjälmen.
    this.andas.forEach((q, i) => {
      if ((this.andas[i] = q - dt) > 0 || !dt || this.inne[i]) return;
      this.andas[i] = 1.7 + Math.random() * 1.6;
      const p = this.hjalmar[i].mun.getWorldPosition(new THREE.Vector3());
      this.bubblor.moln(p.x, p.y, p.z, 5, 0.1, 0.4);
    });
  }
  /** Hundarna har flyttats. Då följer slangen med på en gång. */
  nollstall() {
    this.forsta = true;
  }
  /** Släpper bubblor ur hjälmen: vid simtag och skall. */
  puffa(i: number, n: number, r = 0.1) {
    if (this.inne[i]) return;
    const p = this.hjalmar[i].mun.getWorldPosition(new THREE.Vector3());
    this.bubblor.moln(p.x, p.y, p.z, n, r, 0.7);
  }
  stang() {
    this.hundar.forEach((h, i) => h.f.huvud.remove(this.hjalmar[i].g));
  }
}
