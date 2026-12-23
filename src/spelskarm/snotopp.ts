import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { farga, glsl, hud, ihop, kontur, konturform, malatMaterial, slump } from './former';
import { mjuk } from './rymdform';
import { FONSTER, radie } from './raket';
import type { Stoft } from './stoft';

/** Fjällets högsta topp, där raketresan börjar: snökullen, molnen långt där nere och raketen som har snöat över. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, abs, max, min, hypot, exp, atan2 } = Math;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mellan = (a: number, b: number, f: number) => a + (b - a) * f;
const SNO = { ljus: '#f6fbff', mellan: '#dbe8fa', skugga: '#abc4ec' }, LINJE = '#3f5f9c';

/** Där raketen står, och åt vilket håll luckan vetter. */
export const PLATS = { x: 4.6, z: -1, vinkel: -0.56 };
/** Hur högt snön ligger. Mitt på toppen är den nästan platt. */
export const hojd = (x: number, z: number) => {
  const r = hypot(x * 0.92, z + 1), ut = max(0, r - 7);
  return -0.006 * r * r - 0.034 * ut * ut + (brus(x * 0.34, 1, z * 0.34) - 0.5) * 0.5 * mjuk((r - 2.4) / 4) * mjuk(hypot(x - PLATS.x, z - PLATS.z) / 5) + (brus(x * 1.1, 5, z * 0.7) - 0.5) * 0.05;
};

/** Snön skiftar i blått i stället för gult, har mjuka skuggor och glittrar till här och där. */
const mjukramp = (() => {
  const n = 64, d = new Uint8Array(n);
  for (let i = 0; i < n; i++) d[i] = Math.round(255 * (0.42 + 0.58 * mjuk((i / (n - 1) - 0.4) / 0.5)));
  const r = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
  r.minFilter = r.magFilter = THREE.LinearFilter;
  r.needsUpdate = true;
  return r;
})();
export const snofarg = (() => {
  const m = malatMaterial('snotopp', `float sv=n3(vec3(vQ.x*.32+vQ.z*.1,3.+vQ.y*.4,vQ.z*.75))*.6+n3(vec3(vQ.x*1.2,7.+vQ.y,vQ.z*2.6))*.4;
diffuseColor.rgb*=mix(vec3(.84,.9,1.),vec3(1.03,1.03,1.02),smoothstep(.28,.62,sv));
vec3 gc=vQ*4.2,gi=floor(gc);float gh=h3(gi),gd=length(fract(gc)-vec3(.3+.4*h3(gi+7.),.3+.4*h3(gi+3.),.3+.4*h3(gi+13.)));
totalEmissiveRadiance+=vec3(.5,.56,.62)*step(.9,gh)*(1.-smoothstep(.05,.12,gd))*(.5+.5*sin(tid*(1.+gh*2.)+gh*90.));`), fore = m.onBeforeCompile;
  m.gradientMap = mjukramp;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('vec3(1.,.93,.78)', 'vec3(.9,.96,1.)').replace('(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck)', '(1.-smoothstep(.16,.44,lit))*.34*smoothstep(.1,.6,streck)');
  };
  return m;
})();

/** Fjällen runt omkring: blå sten med snö på allt som inte är för brant. */
const fjallfarg = (() => {
  const m = malatMaterial('snofjall', `float fb=n3(vec3(vQ.x*.11,vQ.y*.07,vQ.z*.11)),ft=n3(vQ*vec3(.42,.2,.42)),fs=vQ.y*.085+(fb-.5)*2.6+(ft-.5)*.9+.55;
vec3 sten=mix(${glsl('#4a66b4')},${glsl('#6d89d0')},smoothstep(.3,.7,n3(vQ*vec3(.5,.13,.5))));diffuseColor.rgb=mix(sten,mix(${glsl('#c4d6f8')},${glsl('#eef5ff')},smoothstep(.3,.7,ft)),smoothstep(-.05,.05,fs));`), fore = m.onBeforeCompile;
  m.gradientMap = mjukramp;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('vec3(1.,.93,.78)', 'vec3(.9,.96,1.)').replace('(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck)', '0.');
  };
  return m;
})();

const C = new THREE.Color(), [LJUS, MELLAN, SKUGGA] = [SNO.ljus, SNO.mellan, SNO.skugga].map((f) => new THREE.Color(f));
const snoton = (f: number, ut = new THREE.Color()) => (f < 0.5 ? ut.lerpColors(LJUS, MELLAN, klam(f * 2)) : ut.lerpColors(MELLAN, SKUGGA, klam(f * 2 - 1)));

/** Driven snö runt raketen, från spetsen till foten: radien och höjden. */
const DRIVAN = new THREE.SplineCurve([[0, 4.8], [0.13, 4.76], [0.26, 4.5], [0.5, 4.05], [0.84, 3.45], [1.06, 2.85], [1.2, 2.25], [1.33, 1.65], [1.52, 1.12], [1.8, 0.62], [2.2, 0.27], [2.75, 0.07], [3.5, -0.06]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(44);
const KOL = 72, RAD = DRIVAN.length;
/** Där den röda fenan och en bit av fönstret sticker fram, räknat från luckans håll. */
const HAL = [{ v: 0.33, y: FONSTER.y - 0.2, r: 0.42, djup: 0.42 }, { v: PI / 3 - 0.02, y: 1.02, r: 0.4, djup: 0.62 }];

/** Hur långt raset har kommit på en höjd: 0 innan och 1 när snön är borta. */
export const slappt = (ras: number, v: number, y: number) => mjuk((y - (5.5 - ras * 6.4 + (brus(sin(v) * 1.7 + 3, 2, cos(v) * 1.7) - 0.5) * 1.5) + 0.25) / 0.95);

const KLUMPAR = 40;
interface Klump { p: THREE.Vector3; v: THREE.Vector3; snurr: number; s: number; t: number; ute: boolean; nere: number; kvar: boolean; y: number; vinkel: number; studs: number }

export class Snotopp {
  readonly g = new THREE.Group();
  /** Drivan, klumparna och allt annat som följer med raketens plats. */
  private driva = new THREE.Group();
  private yta = new THREE.BufferGeometry();
  private lage = new Float32Array(KOL * RAD * 3);
  private klumpar: Klump[] = [];
  private m: THREE.InstancedMesh;
  private blot: THREE.Mesh<G, THREE.ShaderMaterial>;
  private forr = -1;
  constructor(private stoft: Stoft) {
    // ---------- Kullen ----------
    const rader = Array.from({ length: 40 }, (_, i): P3[] => { const r = 0.02 + (i / 39) ** 1.25 * 24; return Array.from({ length: 96 }, (_, k): P3 => { const v = (k / 96) * 2 * PI, x = sin(v) * r, z = cos(v) * r - 1; return [x, hojd(x, z), z]; }); });
    const kulle = hud(rader, true, false), p = kulle.attributes.position, farg = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); snoton(brus(x * 0.4, 3, z * 0.55) * 0.75 + max(0, hypot(x, z) - 9) * 0.06, C).toArray(farg, i * 3); }
    kulle.setAttribute('color', new THREE.BufferAttribute(farg, 3));
    const mark = new THREE.Mesh(kulle, snofarg);
    mark.receiveShadow = true;
    // ---------- Molnen under toppen, och några toppar som sticker upp ur dem ----------
    const moln: G[] = [], fjall: G[] = [];
    for (let i = 0; i < 70; i++) {
      const v = i * 2.4, r = 24 + (i / 70) * 96, s = 5 + slump(i, 1) * 6 + r * 0.07;
      moln.push(farga(new THREE.SphereGeometry(1, 14, 9).scale(s * 1.5, s * 0.42, s).translate(sin(v) * r, -13 - slump(i, 2) * 2.4 - r * 0.035, cos(v) * r), (_x, y) => (y > -12.4 - r * 0.035 ? '#a9bdf0' : y > -14 - r * 0.035 ? '#7f97da' : '#5a72bc')));
    }
    ([[-70, -70, 21, 1], [-40, -98, 30, 2], [20, -112, 23, 3], [62, -80, 27, 4], [100, -34, 23, 5], [-104, -24, 27, 6], [-12, -128, 19, 7]] as const).forEach(([x, z, h, nr]) => {
      const varv = 64, topp = Array.from({ length: 34 }, (_, i): P3[] => {
        const f = i / 33;
        return Array.from({ length: varv }, (_, k): P3 => {
          // Ryggar som löper ner från toppen och delar sig, med en mjuk rundning högst upp.
          const a = (k / varv) * 2 * PI, rygg = brus(sin(a) * 1.6 + nr * 3, f * 0.9, cos(a) * 1.6) - 0.5, liten = brus(sin(a) * 4.2 + nr, f * 2.6 + 5, cos(a) * 4.2) - 0.5, r = h * 1.25 * f * (1 + rygg * 0.9 * mjuk(f * 3) + liten * 0.3 * mjuk(f * 4)) + 0.02;
          return [x + sin(a) * r, h * (1.05 - hypot(f, 0.05)) ** 1.12 - 13 + (rygg * 2 + liten) * f * 2.2, z + cos(a) * r];
        });
      });
      fjall.push(farga(hud(topp, true, false), '#ffffff'));
    });
    const langtbort = new THREE.MeshBasicMaterial({ vertexColors: true });
    // ---------- Drivan ----------
    const index: number[] = [];
    for (let i = 0; i < RAD - 1; i++) for (let k = 0; k < KOL; k++) { const a = i * KOL + k, b = a + KOL, c = i * KOL + ((k + 1) % KOL), d = c + KOL; index.push(a, b, c, c, b, d); }
    this.yta.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(KOL * RAD * 3), 3)).setIndex(index);
    const snon = new THREE.Mesh(this.yta, snofarg), kant = new THREE.Mesh(this.yta, kontur(0.045, LINJE));
    snon.castShadow = snon.receiveShadow = true;
    snon.frustumCulled = kant.frustumCulled = false;
    // Klumparna som lossnar, knöliga och lite platta.
    const klump = new THREE.IcosahedronGeometry(1, 3), q = klump.attributes.position;
    for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)], r = 0.78 + brus(x * 1.6 + 5, y * 1.6, z * 1.6) * 0.5; q.setXYZ(i, x * r, y * r * 0.74, z * r); }
    klump.computeVertexNormals();
    farga(klump, (_x, y) => (y > 0.1 ? SNO.ljus : y > -0.35 ? SNO.mellan : SNO.skugga));
    this.m = new THREE.InstancedMesh(klump, snofarg, KLUMPAR);
    const kk = new THREE.InstancedMesh(konturform(klump), kontur(0.09, LINJE), KLUMPAR);
    kk.instanceMatrix = this.m.instanceMatrix;
    this.m.castShadow = true;
    this.m.frustumCulled = kk.frustumCulled = false;
    for (let i = 0; i < KLUMPAR; i++) {
      // De två första är små och faller från spetsen, innan allt annat släpper.
      const tidig = i < 2, y = tidig ? 4.35 : 0.9 + slump(i, 1) * 3.5, vinkel = tidig ? [0.35, -0.75][i] : i * 2.4 + slump(i, 2);
      this.klumpar.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), snurr: 2 + slump(i, 3) * 5, s: tidig ? [0.2, 0.27][i] : 0.13 + slump(i, 4) ** 2 * 0.3, t: 0, ute: false, nere: 0, kvar: slump(i, 5) > 0.55, y, vinkel, studs: 0 });
    }
    // Där raketen har värmt upp marken: blöt, mörk sten med en smältande kant.
    this.blot = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40).rotateX(-PI / 2).translate(0, 0.05, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { r: { value: 0 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float r;varying vec2 vP;void main(){float a=atan(vP.x,vP.y),d=length(vP)+.12*sin(a*5.+1.)+.07*sin(a*9.),k=1.-smoothstep(r-.1,r,d);if(k<.01)discard;vec3 f=mix(${glsl('#4a5684')},${glsl('#7f8fc0')},smoothstep(r-.5,r-.1,d));gl_FragColor=vec4(f,k);
#include <colorspace_fragment>
}`,
    }));
    this.driva.add(snon, kant, this.m, kk, this.blot);
    this.driva.position.set(PLATS.x, hojd(PLATS.x, PLATS.z), PLATS.z);
    this.driva.rotation.y = PLATS.vinkel;
    this.g.add(mark, new THREE.Mesh(ihop(moln), langtbort), new THREE.Mesh(ihop(fjall), fjallfarg), this.driva);
    this.rita(0, 0, 0, [9, 9], 0);
  }
  /** ras är hur mycket av snön som har släppt, smalt hur mycket av den som är kvar runt foten har smält, och forst när de två första klumparna faller. */
  rita(t: number, dt: number, ras: number, forst: readonly [number, number], smalt: number) {
    const lage = ras + smalt * 2;
    if (lage !== this.forr) this.ytan(ras, smalt);
    this.forr = lage;
    this.blot.material.uniforms.r.value = smalt * 3.1;
    this.blot.visible = smalt > 0;
    const o = new THREE.Object3D(), [sx, sz] = [sin(PLATS.vinkel), cos(PLATS.vinkel)];
    this.klumpar.forEach((k, i) => {
      // Innan den första faller sitter alla på sin plats.
      if (t < forst[0]) (k.ute = false), (k.t = k.nere = k.studs = 0);
      if (!k.ute && (i < 2 ? t >= forst[i] : ras > 0 && slappt(ras, k.vinkel, k.y) > 0.3)) {
        k.ute = true;
        const r = i < 2 ? 0.42 : radie(k.y) + 0.24, ut = i < 2 ? 1.5 : 1 + slump(i, 6) * 1.6;
        k.p.set(sin(k.vinkel) * r, k.y, cos(k.vinkel) * r);
        k.v.set(sin(k.vinkel) * ut, i < 2 ? 0.6 : -0.6 - slump(i, 7), cos(k.vinkel) * ut);
      }
      if (!k.ute) return void this.m.setMatrixAt(i, o.matrix.makeScale(0, 0, 0));
      k.t += dt;
      if (k.nere) k.nere += dt;
      else {
        k.v.y -= 9 * dt;
        k.p.addScaledVector(k.v, dt);
        // Marken, räknad i drivans egna mått.
        const x = PLATS.x + k.p.x * sz + k.p.z * sx, z = PLATS.z - k.p.x * sx + k.p.z * sz, golv = hojd(x, z) - this.driva.position.y + k.s * 0.3;
        if (k.p.y < golv && k.v.y < 0) {
          k.p.y = golv;
          for (let n = 0; n < 3; n++) this.stoft.puff(new THREE.Vector3(x, golv + this.driva.position.y, z), [sin(n * 2.1 + i) * 1.2, 0.7, cos(n * 2.1 + i) * 1.2], k.s * (1 + n * 0.3), 0.8, '#eef5ff');
          if (k.studs++ < 1 && k.s < 0.3) k.v.set(k.v.x * 0.6, 1.3, k.v.z * 0.6);
          else k.nere = 1e-4;
        }
      }
      const bort = k.kvar ? 1 - smalt : 1 - mjuk((k.nere - 0.05) / 0.3), platt = k.nere ? 0.62 : 1;
      o.position.copy(k.p);
      o.rotation.set(k.nere ? 0.2 : k.t * k.snurr, i, k.nere ? 0.1 : k.t * k.snurr * 0.4);
      o.scale.set(k.s * bort, k.s * bort * platt, k.s * bort);
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
  private ytan(ras: number, smalt: number) {
    const { lage } = this, farg = this.yta.attributes.color;
    for (let i = 0; i < RAD; i++) for (let k = 0; k < KOL; k++) {
      const v = (k / KOL) * 2 * PI, y0 = DRIVAN[i].y, kjol = i / (RAD - 1), knol = (brus(sin(v) * 1.9 + 7, y0 * 1.15, cos(v) * 1.9) - 0.5) * 0.36 + (brus(sin(v) * 4.6, y0 * 2.6 + 9, cos(v) * 4.6) - 0.5) * 0.12;
      let r = DRIVAN[i].x * (1 + knol * mjuk(DRIVAN[i].x / 0.5)), y = y0 + knol * 0.3 * mjuk(kjol * 3);
      for (const h of HAL) r -= h.djup * exp(-(((atan2(sin(v - h.v), cos(v - h.v)) * DRIVAN[i].x) / h.r) ** 2) - ((y0 - h.y) / h.r) ** 2);
      const f = ras ? slappt(ras, v, y0) : 0, mitt = f * (1 - f) * 4, lucka = 1 - 0.94 * exp(-((atan2(sin(v), cos(v)) / 0.62) ** 2));
      // Det övre glider ner längs raketen och försvinner in under resten. Det nedre blir liggande som en låg vall runt fenorna.
      const ner = y0 > 0.75 ? 1 : mjuk((y0 + 0.06) / 0.81), qr = 1.05 + (kjol - 0.6) * 6.2, qy = (0.42 * (1 - klam((qr - 1.05) / 2.45)) ** 1.4 * (0.6 + brus(sin(v) * 2.6, 4, cos(v) * 2.6) * 0.9) * lucka + 0.02) * (1 - smalt) - smalt * 0.3 - 0.05 * mjuk((qr - 3) / 0.5);
      const r1 = mellan(max(1.05, qr), 0.34, ner), y1 = mellan(qy, 0.8 - 1.6 * mjuk(smalt * 2.4), ner);
      r = mellan(r, r1, f) + mitt * 0.2;
      y = mellan(y, y1, f) - mitt * 0.12;
      if (smalt) y -= smalt * 0.4 * (1 - ner), r += smalt * 0.3;
      const n = (i * KOL + k) * 3;
      lage[n] = sin(v) * r;
      lage[n + 1] = y;
      lage[n + 2] = cos(v) * r;
      snoton(0.34 + knol * -1.6 + mitt * 0.25 + (abs(y) < 0.3 ? 0.1 : 0), C).toArray(farg.array, n);
    }
    this.yta.attributes.position.needsUpdate = farg.needsUpdate = true;
    this.yta.computeVertexNormals();
    this.yta.setAttribute('kontur', this.yta.attributes.normal);
  }
}
