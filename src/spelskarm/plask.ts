import * as THREE from 'three';
import { boll, BRUS, farga, glsl, hud, konturform, kontur, pa, skumfarg, slump, ihop } from './former';
import { ljud } from './ljud';
import type { Varldsvy } from './varldsvy';

type P3 = [number, number, number];
/** Vattenytan ligger på samma höjd nästan överallt. Traktoråkerns första dike är högre, se `vattenyta` i vyn. */
export const YTA = -1.15;
const P = Math.PI, FLIKAR = 9, DROPPAR = 14, RINGTID = 3.4;
/** Det som plaskar upp: kronans färger uppifrån och ner och på insidan, dropparna, linjen runt om och ringarna på ytan. */
interface Vatska { topp: string; mitt: string; botten: string; inne: string; droppe: [ljus: string, mellan: string, mork: string]; linje: string; ring: string; kant: string }
const VATTNET: Vatska = { topp: '#f2fcff', mitt: '#9fe0f6', botten: '#4db4e0', inne: '#d3f3fc', droppe: ['#ffffff', '#a9e5f8', '#6fcaec'], linje: '#2f8fc0', ring: '#effbff', kant: '#9adcf3' };
const GYTTJAN: Vatska = { topp: '#f0c59a', mitt: '#cf9468', botten: '#a96c48', inne: '#e2ae80', droppe: ['#f6d3ac', '#d29a6e', '#b07450'], linje: '#6d4230', ring: '#e8b98c', kant: '#9a6242' };
/** Vattnet i luften har sina egna färger rakt av, utan skuggor, som ytan det kommer ifrån. */
const vatten = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Vattenkronan: en skål med runda flikar som lutar utåt, och en droppe på väg att släppa från varje flik. Radien är 1 vid ytan. */
function krona(f: Vatska) {
  const BIT = 10, N = FLIKAR * BIT, hojd = (nr: number) => 0.52 + slump(nr % FLIKAR, 4) * 0.42, ut = (h: number) => 0.96 + 0.4 * h * h + 0.08 * h;
  const rad = (f: number, in_: number): P3[] => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 2 * P, flik = Math.sin(((i % BIT) / BIT) * P) ** 0.62, h = f * (0.3 + flik * hojd(Math.floor(i / BIT))), r = ut(h) - in_ * (0.15 - 0.06 * f) + (f === 1 ? 0.03 * (1 - 2 * in_) : 0);
    return [Math.cos(a) * r, h + (f === 1 ? 0.03 : 0), Math.sin(a) * r];
  });
  const topp = new THREE.Color(f.topp), mitt = new THREE.Color(f.mitt), botten = new THREE.Color(f.botten), inne = new THREE.Color(f.inne), c = new THREE.Color();
  const ton = (y: number) => (y < 0.4 ? c.copy(botten).lerp(mitt, y / 0.4) : c.copy(mitt).lerp(topp, Math.min(1, (y - 0.4) / 0.42)));
  const yttre = farga(hud([rad(0, 0), rad(0.3, 0), rad(0.6, 0), rad(0.86, 0), rad(1, 0), rad(1, 1)], true, false), (_x, y) => ton(y)), inre = farga(hud([rad(1, 1), rad(0.7, 1), rad(0.35, 1), rad(0, 1)], true, false), (_x, y) => ton(y).lerp(inne, 0.6));
  const droppar = Array.from({ length: FLIKAR }, (_, n) => { const a = ((n + 0.5) / FLIKAR) * 2 * P, h = 0.36 + hojd(n), r = ut(h) + 0.02; return pa(farga(new THREE.SphereGeometry(0.085 + slump(n, 8) * 0.05, 10, 8), (_x, y) => (y > 0.02 ? f.droppe[0] : f === VATTNET ? '#bfecfa' : f.droppe[1])), Math.cos(a) * r, h, Math.sin(a) * r); });
  return konturform(ihop([yttre, inre, ...droppar]));
}

/** Ringarna på ytan, målade med bred pensel som spricker upp ju längre ut de kommer. */
function ringyta(f: Vatska) {
  const uniformer = { alder: { value: 0 }, kraft: { value: 1 } }, m = new THREE.MeshBasicMaterial({ color: f.ring });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniformer);
    s.vertexShader = 'varying vec2 vP;varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xz;vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = BRUS + 'uniform float alder,kraft;varying vec2 vP;varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float r=length(vP)+(n3(vec3(vW.x*1.3,1.,vW.z*1.3))-.5)*.34,ljus=0.,bla=0.;
float drag=n3(vec3(vW.x*2.1,alder*.3,vW.z*3.4));
for(int k=0;k<4;k++){
float t=alder-float(k)*.34,liv=1.-t/2.3;
if(t<0.||liv<=0.)continue;
float R=(.9+3.1*t*(1.-.17*t))*mix(1.,kraft,.7),b=(.05+.2*liv*liv)*kraft,d=abs(r-R);
if(drag<.2+liv*.75){ljus=max(ljus,1.-step(b,d));bla=max(bla,1.-step(b+.13,d-.05));}
}
float skum=1.-step(min(1.,alder*7.)*1.5*kraft,r);
if(skum>.5&&n3(vec3(vW.x*2.4,alder*1.3,vW.z*2.4))<.86-alder*.62)ljus=1.;
if(max(ljus,bla)<.5)discard;
diffuseColor.rgb=mix(${glsl(f.kant)},diffuseColor.rgb,ljus);`);
  };
  m.customProgramCacheKey = () => 'ringyta' + f.kant;
  return { m, uniformer };
}

/** Ett plask i vattnet: en krona som slår upp, stora droppar och ringar som går ut över ytan. */
export class Plask {
  private g = new THREE.Group();
  private krona = new THREE.Group();
  private ring: THREE.Mesh;
  private yta;
  private droppar: THREE.InstancedMesh;
  private kant: THREE.InstancedMesh;
  private dropp = Array.from({ length: DROPPAR }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 0 }));
  private d = new THREE.Object3D();
  private tid = 9;
  private kraft = 1;

  constructor(f: Vatska = VATTNET) {
    this.yta = ringyta(f);
    const form = krona(f), droppe = konturform(pa(boll(0.15, (x, y) => f.droppe[y - x * 0.7 > 0.07 ? 0 : y > -0.06 ? 1 : 2], 10), 0, 0, 0, [0, 0, 0], [1, 1.4, 1]));
    this.krona.add(new THREE.Mesh(form, vatten), new THREE.Mesh(form, kontur(0.03, f.linje)));
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(17, 17).rotateX(-P / 2), this.yta.m);
    this.ring.position.y = 0.03;
    this.droppar = new THREE.InstancedMesh(droppe, vatten, DROPPAR);
    this.kant = new THREE.InstancedMesh(droppe, kontur(0.024, f.linje), DROPPAR);
    this.kant.instanceMatrix = this.droppar.instanceMatrix;
    this.droppar.frustumCulled = this.kant.frustumCulled = false;
    this.g.add(this.krona, this.ring, this.droppar, this.kant);
    this.g.position.y = YTA;
    this.g.visible = false;
  }
  get ledig() {
    return this.tid > RINGTID;
  }
  get bild() {
    return this.g;
  }

  /** `kraft` är hur stort det är: 1 för en hund, mer för en sten. */
  slag(x: number, z: number, kraft: number, hog = true, yta = YTA) {
    Object.assign(this, { tid: 0, kraft });
    this.g.position.set(x, yta, z);
    this.g.visible = true;
    this.krona.visible = hog;
    this.krona.rotation.y = slump(Math.round(x * 10), 5) * 6;
    this.yta.uniformer.kraft.value = kraft;
    this.dropp.forEach((q, i) => {
      const a = (i / DROPPAR) * 2 * P + slump(i, 7) * 0.5, ut = (1.1 + slump(i, 3) * 2.3) * Math.sqrt(kraft), f = i % 3 ? 1 : 0.45;
      Object.assign(q, { x: Math.cos(a) * kraft * 0.7 * f, y: 0.1, z: Math.sin(a) * kraft * 0.7 * f, vx: Math.cos(a) * ut * f, vz: Math.sin(a) * ut * f, vy: (4.2 + slump(i, 9) * 3.6 + (i % 3 ? 0 : 1.6)) * Math.sqrt(kraft), s: hog ? (0.6 + slump(i, 11) * 0.8) * Math.sqrt(kraft) : 0 });
    });
  }

  rita(dt: number) {
    if (this.ledig) return;
    this.tid += dt;
    if (this.ledig) return void (this.g.visible = false);
    this.yta.uniformer.alder.value = this.tid;
    // Kronan slår upp snabbt, hänger kvar ett ögonblick och faller tillbaka.
    const u = this.tid / 0.85, h = u < 1 ? Math.sin(P * u ** 0.55) : 0, k = this.kraft;
    this.krona.visible &&= u < 1;
    this.krona.scale.set(k * (0.8 + 0.55 * Math.min(1, u) ** 0.6), Math.max(0.001, h * k * 1.15), k * (0.8 + 0.55 * Math.min(1, u) ** 0.6));
    this.dropp.forEach((q, i) => {
      q.vy -= 15 * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      // Droppen är avlång åt det håll den far, och slås platt när den når ytan.
      this.d.position.set(q.x, q.y, q.z);
      this.d.rotation.set(Math.atan2(q.vz, Math.abs(q.vy) + 1) * 0.8, 0, -Math.atan2(q.vx, Math.abs(q.vy) + 1) * 0.8);
      this.d.scale.setScalar(q.y > -0.3 ? q.s : 0);
      this.d.updateMatrix();
      this.droppar.setMatrixAt(i, this.d.matrix);
    });
    this.droppar.instanceMatrix.needsUpdate = true;
    // Ringarna på ytan håller på mycket längre än dropparna.
    this.droppar.visible = this.kant.visible = this.dropp.some((q) => q.y > -0.3);
  }
}

/** Skummet runt något som sticker upp ur vattnet, likadant som vid stranden. */
export function skumkrans(r: number, nr = 0) {
  const lager = (in_: number, ut: number, y: number, f: string) => {
    const N = 40, rad = (R: number, olik: number): P3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, q = R + olik * (Math.sin(a * 5 + nr) * 0.6 + Math.sin(a * 9 + nr * 2.3) * 0.4); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
    return farga(hud([rad(ut, 0.09), rad(in_, 0)], true, false), f);
  };
  return new THREE.Mesh(ihop([lager(r * 0.7, r + 0.62, 0.02, '#8fdaf0'), lager(r * 0.7, r + 0.24, 0.04, '#e4f9fd')]), skumfarg);
}

/** Vattnet porlar när hundarna är nära en strand, och mest när de är ute på det. Ett torrt dike är tyst. */
export function porlet(vy: Varldsvy) {
  const marker = vy.v.bana.block.filter((q) => q.typ === 'mark').sort((a, b) => b.z - a.z), sund: [fran: number, till: number][] = [];
  marker.forEach((q, i) => {
    const nasta = marker[i + 1], fran = q.z - q.d / 2, till = nasta && nasta.z + nasta.d / 2;
    if (nasta && fran - till > 1) sund.push([fran, till]);
  });
  vy.uppdatera.push(() => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    let bort = 10;
    for (const [fran, till] of sund) if (vy.vattenyta(0, (fran + till) / 2) > YTA - 0.3) bort = Math.min(bort, z > fran ? z - fran : z < till ? till - z : 0);
    ljud.porla((1 - bort / 10) ** 1.5);
  });
}

/** Banans plask. Två räcker: hundarna kan ramla i samtidigt. Finns det gyttja i banan (`gyttja` i vyn) har den två egna. */
export function plasken(vy: Varldsvy) {
  const vatten = [new Plask(), new Plask()], lera = vy.gyttja ? [new Plask(GYTTJAN), new Plask(GYTTJAN)] : [], alla = [...vatten, ...lera];
  for (const q of alla) vy.rot.add(q.bild);
  vy.uppdatera.push((_, dt) => alla.forEach((q) => q.rita(dt)));
  return (x: number, z: number, kraft: number, hog = true) => { const de = vy.gyttja?.(z) ? lera : vatten; (de.find((q) => q.ledig) ?? de[0]).slag(x, z, kraft, hog, vy.vattenyta(x, z)); };
}
