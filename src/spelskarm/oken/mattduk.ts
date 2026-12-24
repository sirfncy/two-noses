import * as THREE from 'three';
import { MATTMATT, rullen } from '../../regler/oken/mattan';
import { boll, glsl, ihop, kantad, kontur, malat, pa, svarv, utanSkugga } from '../former';
import { VEMFARG } from '../ringar';
import { Repen } from '../slang';
import { F, varmt } from './farg';
import { klam, P } from './form';

/**
 * Den flygande mattan som tyg: ett tunt ark som läggs om i varje bild, med fransar i båda ändar och en tofs i varje hörn.
 * Formen kommer utifrån. `punkt(u, x)` säger var tyget är u meter framför mitten och x av vägen ut åt höger, från -1 till 1.
 */
export type Dukpunkt = (u: number, x: number, ut: THREE.Vector3) => THREE.Vector3;
const { l: L, b: B, tjock: TJOCK } = MATTMATT, HALV = B / 2, NU = 46, NX = 11, TUNN = 0.07;

/** Mattan på golvet: den bakre delen ligger platt och resten är ihoprullad. Svaret är hur långt fram och hur högt upp punkten är. */
export function rulla(ut: number, u: number, andas = 0): [fram: number, upp: number] {
  const uc = L * (ut - 0.5), a = u - uc;
  if (a <= 0) return [u, TUNN];
  const r0 = rullen(ut).r * (1 + andas), t = TJOCK * (1 + andas), v = ((2 * P) / t) * (r0 - Math.sqrt(Math.max(0.004, r0 * r0 - (a * t) / P))), r = r0 - (t * v) / (2 * P);
  return [uc + r * Math.sin(v), TUNN + r0 - r * Math.cos(v)];
}

/** Hur vaken mattan är: guldtrådarna lyser upp när den vaknar. */
export const mattliv = { value: 0 };
const TASS = `float tassen(vec2 p){float d=length((p-vec2(0.,-.055))/vec2(1.18,.92))-.105;d=min(d,length(p-vec2(-.135,.045))-.043);d=min(d,length(p-vec2(-.05,.115))-.047);d=min(d,length(p-vec2(.05,.115))-.047);return min(d,length(p-vec2(.135,.045))-.043);}`;
/** Vävt i lapis, korall och turkos, med en sol i mitten och en tass i varje hunds färg där den sitter. */
const vav = varmt('okenmatta', `
float du=vDuk.x,dx=vDuk.y,ex=${HALV.toFixed(3)}-abs(dx),eu=${(L / 2).toFixed(3)}-abs(du),e=min(ex,eu),langs=ex<eu?du:dx,skugga=n3(vec3(dx*5.,du*5.,vDuk.z*7.)),trad=.93+.07*sin(du*150.)*sin(dx*150.),guldet=0.;
vec3 duk,guldf=${glsl('#f7b938')},lap=mix(${glsl('#27489f')},${glsl('#3d66c4')},skugga),kor=mix(${glsl('#dc5038')},${glsl('#f07a55')},skugga),tur=mix(${glsl('#249a98')},${glsl('#46c4ba')},skugga),grad=${glsl('#fff0d2')};
if(vDuk.z<.5){
if(e<.075)(duk=guldf),(guldet=1.);
else if(e<.11)duk=grad;
else if(e<.35){float t=abs(fract(langs/.23)-.5)*2.,h=(e-.11)/.24;bool tand=h<1.-t;duk=tand?guldf:lap;guldet=tand?1.:0.;if(length(vec2(fract(langs/.23+.5)-.5,(h-.66)*1.04))<.13)duk=grad;}
else if(e<.385)duk=grad;
else if(e<.5){float q=abs(fract(langs/.17)-.5)*.17+abs(e-.4425);duk=q<.042?lap:kor;}
else if(e<.535)(duk=guldf),(guldet=1.);
else{
vec2 k=vec2(dx,du)/.2;vec2 z=abs(fract(k)-.5);duk=z.x+z.y<.15?mix(tur,grad,.55):tur;
float r=length(vec2(dx,du)),v=atan(du,dx),stral=abs(fract(v/6.28318*14.)-.5)*2.;
if(r<.5)duk=lap;
if(r<.455&&r>.2&&(r-.2)/.255<1.-stral)(duk=guldf),(guldet=1.);
if(r>.455&&r<.485)duk=grad;
if(r<.2)duk=kor;if(r<.165)(duk=guldf),(guldet=1.);
// Platserna: den lilla längst fram och den stora längst bak.
for(int i=0;i<2;i++){vec2 q=vec2(dx,du)-(i==0?vec2(-.12,.95):vec2(.12,-.85));float a=length(q);vec3 egen=i==0?${glsl(VEMFARG.skall)}:${glsl(VEMFARG.klibb)};
if(a<.345)duk=grad;if(a<.315){duk=egen*(.92+.16*skugga);if(tassen(q/1.12)<0.)duk=mix(grad,egen,.12);}}
}
}else{
// Undersidan är mörkare, med sömmar av guldtråd.
duk=mix(${glsl('#8f2f3c')},${glsl('#b84a48')},skugga);vec2 k=vec2(dx+du,dx-du)/.36;vec2 z=abs(fract(k)-.5);float som=step(min(z.x,z.y),.035)*step(.35,fract((abs(z.x)<abs(z.y)?k.y:k.x)*7.));
duk=mix(duk,guldf,som*.85);if(e<.075)(duk=guldf),(guldet=1.);else if(e<.2)duk=lap;
}
duk*=trad*(.9+.2*skugga);
diffuseColor.rgb*=duk;
float vag=.75+.25*sin(tid*2.6-du*2.2+dx);
glod=duk*(.1+.16*liv)+guldf*guldet*liv*vag*.3;`, { huvud: `varying vec3 vDuk;uniform float liv;${TASS}`, uniformer: { liv: mattliv }, horn: ['attribute vec3 duk;varying vec3 vDuk;\n', 'vDuk=duk;\n'] });

const tofsform = () => ihop([
  kantad(pa(boll(0.082, '#ffffff', 12), 0, -0.02, 0), 0.7),
  kantad(svarv([[0.02, -0.43], [0.13, -0.42], [0.142, -0.36], [0.105, -0.2], [0.07, -0.1], [0.03, -0.07]], (x, y, z) => (y > -0.115 ? '#fff0d2' : Math.sin(Math.atan2(z, x) * 11) > 0 ? '#ffffff' : '#d9d3e6'), 22), 0.7),
]);
const [A, C, N, D, E] = Array.from({ length: 5 }, () => new THREE.Vector3()), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), NER = new THREE.Vector3(0, -1, 0), ETT = new THREE.Vector3(1, 1, 1);

export class Mattduk {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private p = new Float32Array(NU * NX * 2 * 3);
  private n = new Float32Array(NU * NX * 2 * 3);
  private k = new Float32Array(NU * NX * 2 * 3);
  private frans = new THREE.BufferGeometry();
  private fp: Float32Array;
  private tofs: THREE.InstancedMesh;
  private tofskant: THREE.InstancedMesh;
  private snoren = new Repen(40, 0.026);
  private hang = Array.from({ length: 4 }, () => new THREE.Vector3(0, -1, 0));
  constructor() {
    const { geo } = this, duk = new Float32Array(NU * NX * 2 * 3), I: number[] = [], i2 = (j: number, i: number, sida: number) => (sida * NU + j) * NX + i;
    for (let sida = 0; sida < 2; sida++) for (let j = 0; j < NU; j++) for (let i = 0; i < NX; i++) {
      duk.set([L * (j / (NU - 1) - 0.5), HALV * ((2 * i) / (NX - 1) - 1), sida], i2(j, i, sida) * 3);
      if (!i || !j) continue;
      const [a, b, c, d] = [i2(j - 1, i - 1, sida), i2(j - 1, i, sida), i2(j, i - 1, sida), i2(j, i, sida)];
      if (sida) I.push(a, c, b, b, c, d);
      else I.push(a, b, c, c, b, d);
    }
    // Kanten runt om, så att tyget har en tjocklek.
    const kant = (a: number, b: number, c: number, d: number) => I.push(a, c, b, b, c, d);
    for (let j = 1; j < NU; j++) kant(i2(j, 0, 0), i2(j - 1, 0, 0), i2(j, 0, 1), i2(j - 1, 0, 1)), kant(i2(j - 1, NX - 1, 0), i2(j, NX - 1, 0), i2(j - 1, NX - 1, 1), i2(j, NX - 1, 1));
    for (let i = 1; i < NX; i++) kant(i2(0, i - 1, 0), i2(0, i, 0), i2(0, i - 1, 1), i2(0, i, 1)), kant(i2(NU - 1, i, 0), i2(NU - 1, i - 1, 0), i2(NU - 1, i, 1), i2(NU - 1, i - 1, 1));
    const dyn = (a: Float32Array) => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', dyn(this.p)).setAttribute('normal', dyn(this.n)).setAttribute('kontur', dyn(this.k)).setAttribute('duk', new THREE.BufferAttribute(duk, 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(duk.length).fill(1), 3)).setIndex(I);
    const m = new THREE.Mesh(geo, vav), linje = new THREE.Mesh(geo, kontur(0.035));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = linje.frustumCulled = false;
    linje.userData.kontur = true;
    // Fransarna: smala remsor, tre punkter långa.
    const F0 = 26, fi: number[] = [], fc: number[] = [], c = new THREE.Color();
    for (let q = 0; q < F0 * 2; q++) { for (let r = 0; r < 3; r++) { c.set(q % 3 ? '#fff0d2' : '#f7b938'); fc.push(c.r, c.g, c.b, c.r, c.g, c.b); if (r) { const o = q * 6 + r * 2; fi.push(o - 2, o - 1, o, o, o - 1, o + 1); } } }
    this.fp = new Float32Array(F0 * 2 * 6 * 3);
    this.frans.setAttribute('position', dyn(this.fp)).setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)).setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: this.fp.length }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)).setIndex(fi);
    const fr = new THREE.Mesh(this.frans, fransfarg);
    fr.frustumCulled = false;
    // Tofsarna: den blå och den gula sitter baktill, där hundarna drar.
    const form = tofsform();
    this.tofs = new THREE.InstancedMesh(form, malat, 4);
    this.tofskant = new THREE.InstancedMesh(form, kontur(0.03), 4);
    this.tofskant.instanceMatrix = this.tofs.instanceMatrix;
    this.tofs.frustumCulled = this.tofskant.frustumCulled = false;
    this.tofskant.userData.kontur = true;
    [VEMFARG.skall, VEMFARG.klibb, F.guld, F.guld].forEach((f, i) => (this.tofs.setMatrixAt(i, M.identity()), this.tofs.setColorAt(i, c.set(f))));
    this.g.add(m, linje, utanSkugga(fr), this.tofs, this.tofskant, this.snoren.g);
  }
  /**
   * Lägger om hela tyget. `tofsar` är var de fyra tofsarna hänger, i ordningen bak till vänster och höger, fram till vänster och höger. Utan plats hänger de fritt och släpar efter i `vind`.
   * `rullad` är sant när framkanten ligger inne i rullen, och då syns varken fransarna eller tofsarna där.
   */
  satt(punkt: Dukpunkt, t: number, dt: number, vind: THREE.Vector3, { tofsar, rullad = false }: { tofsar?: (THREE.Vector3 | null)[]; rullad?: boolean } = {}) {
    const { p, n, k } = this, bak = NU * NX * 3, i3 = (j: number, i: number) => (j * NX + i) * 3;
    for (let j = 0; j < NU; j++) for (let i = 0; i < NX; i++) punkt(L * (j / (NU - 1) - 0.5), (2 * i) / (NX - 1) - 1, A).toArray(p, i3(j, i));
    for (let j = 0; j < NU; j++) for (let i = 0; i < NX; i++) {
      const o = i3(j, i), j0 = i3(Math.max(0, j - 1), i), j1 = i3(Math.min(NU - 1, j + 1), i), h0 = i3(j, Math.max(0, i - 1)), h1 = i3(j, Math.min(NX - 1, i + 1));
      D.set(p[j1] - p[j0], p[j1 + 1] - p[j0 + 1], p[j1 + 2] - p[j0 + 2]);
      E.set(p[h1] - p[h0], p[h1 + 1] - p[h0 + 1], p[h1 + 2] - p[h0 + 2]);
      N.crossVectors(E, D).normalize();
      D.normalize().multiplyScalar(j ? (j === NU - 1 ? 1 : 0) : -1);
      E.normalize().multiplyScalar(i ? (i === NX - 1 ? 1 : 0) : -1);
      N.toArray(n, o);
      C.copy(N).add(D).add(E).normalize().toArray(k, o);
      C.copy(N).negate().toArray(n, bak + o);
      C.add(D).add(E).normalize().toArray(k, bak + o);
      p[bak + o] = p[o] - N.x * TUNN;
      p[bak + o + 1] = p[o + 1] - N.y * TUNN;
      p[bak + o + 2] = p[o + 2] - N.z * TUNN;
    }
    for (const a of ['position', 'normal', 'kontur']) this.geo.attributes[a].needsUpdate = true;
    // ---------- Fransarna ----------
    const antal = this.fp.length / 36;
    for (let q = 0; q < antal * 2; q++) {
      const fram = q >= antal, x = (((q % antal) + 0.5) / antal) * 2 - 1, u = (fram ? 1 : -1) * (L / 2 - 0.02), s = fram && rullad ? 0 : 1;
      punkt(u, x, A);
      punkt(u * 0.94, x, C);
      D.subVectors(A, C).normalize();
      punkt(u, klam(x + 0.05, -1, 1), E).sub(punkt(u, klam(x - 0.05, -1, 1), N)).normalize().multiplyScalar(0.022 * s);
      for (let r = 0; r < 3; r++) {
        const l = r * 0.115 * s, fl = r * 0.03 * s * Math.sin(t * 13 + q * 1.9);
        for (const sida of [0, 1]) {
          const o = (q * 6 + r * 2 + sida) * 3, kk = sida ? 1 : -1;
          this.fp[o] = A.x + D.x * l + vind.x * r * 0.04 * s + E.x * kk;
          this.fp[o + 1] = A.y + D.y * l + vind.y * r * 0.04 * s + E.y * kk + fl - r * r * 0.012 - TUNN / 2;
          this.fp[o + 2] = A.z + D.z * l + vind.z * r * 0.04 * s + E.z * kk;
        }
      }
    }
    this.frans.attributes.position.needsUpdate = true;
    // ---------- Tofsarna ----------
    this.snoren.borja();
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 1 : -1, u = i < 2 ? -L / 2 : L / 2, dold = i > 1 && rullad, lagd = tofsar?.[i] ?? null, h = this.hang[i];
      punkt(u, x, A);
      A.addScaledVector(NER, TUNN / 2);
      if (lagd) {
        // Snöret går från hörnet till tofsen på golvet.
        C.subVectors(lagd, A);
        this.snoren.lagg(A, D.copy(lagd), 0.02);
        h.copy(C).normalize();
        A.copy(lagd).addScaledVector(h, -0.02);
      } else {
        D.copy(vind).multiplyScalar(1.1).add(NER).addScaledVector(E.set(Math.sin(t * 9 + i * 2), Math.sin(t * 7.3 + i), Math.cos(t * 8 + i)), 0.16).normalize();
        h.lerp(D, Math.min(1, dt * 9)).normalize();
        C.copy(A).addScaledVector(h, 0.11);
        if (!dold) this.snoren.lagg(A, D.copy(C), 0);
        A.copy(C);
      }
      this.tofs.setMatrixAt(i, M.compose(A, Q.setFromUnitVectors(NER, h), dold ? E.set(0, 0, 0) : ETT));
    }
    this.snoren.klar();
    this.tofs.instanceMatrix.needsUpdate = true;
  }
}
const fransfarg = (() => { const m = malat.clone(); m.onBeforeCompile = malat.onBeforeCompile; m.customProgramCacheKey = () => 'okenfrans'; m.side = THREE.DoubleSide; return m; })();
