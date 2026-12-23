import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { KONTUR, marksno, SNO, snofarg, styrka } from './fjallfarg';
import { himlen, himmel, molnhav } from './fjallhimmel';
import { mellanljus, sattLjus, TOPPEN } from './fjalljus';
import { farga, glsl, hud, kontur, konturform, slump } from './former';
import { Manvag } from './halsduk';
import { mjuk } from './rymdform';
import { FONSTER, radie } from './raket';
import { avsno, snonat } from './snovy';
import type { Stoft } from './stoft';
import { BUKTER, drivfarg, FENA, PROFIL } from './toppdriva';

/**
 * Fjällets högsta topp, där raketresan börjar. Himlen, månen, molnhavet, vägen av norrsken och drivan är kapitel 6:s egna, så att det är samma plats som man just lämnade.
 */
type P3 = [number, number, number];
const { sin, cos, PI, max, min, hypot, exp, atan2 } = Math;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mellan = (a: number, b: number, f: number) => a + (b - a) * f;

/** Där raketen står, och åt vilket håll luckan vetter. */
export const PLATS = { x: 4.6, z: -1, vinkel: -0.56 };
/** Hur högt snön ligger. Mitt på toppen är den nästan platt. */
export const hojd = (x: number, z: number) => {
  const r = hypot(x * 0.92, z + 1), ut = max(0, r - 7);
  return -0.006 * r * r - 0.034 * ut * ut + (brus(x * 0.34, 1, z * 0.34) - 0.5) * 0.5 * mjuk((r - 2.4) / 4) * mjuk(hypot(x - PLATS.x, z - PLATS.z) / 5) + (brus(x * 1.1, 5, z * 0.7) - 0.5) * 0.05;
};

const C = new THREE.Color(), VIT = new THREE.Color('#ffffff'), SKUGGA = new THREE.Color(SNO.skugga), LJUSET = mellanljus(TOPPEN, TOPPEN, 0);
const kring = (a: number, b: number) => atan2(sin(a - b), cos(a - b)), puckel = (x: number, bred: number) => exp(-((x / bred) ** 2));
const KOL = 96, RAD = PROFIL.length;
/** Så långt bort är marken målad, så att norrskenet drar över den här platsen. */
const LANGT = [0, -400];

/** Hur långt raset har kommit på en höjd: 0 innan och 1 när snön är borta. */
export const slappt = (ras: number, v: number, y: number) => mjuk((y - (5.5 - ras * 7.4 + (brus(sin(v) * 1.7 + 3, 2, cos(v) * 1.7) - 0.5) * 1.5) + 0.25) / 0.95);

const KLUMPAR = 40;
interface Klump { p: THREE.Vector3; v: THREE.Vector3; snurr: number; s: number; t: number; ute: boolean; nere: number; kvar: boolean; y: number; vinkel: number; studs: number }

export class Snotopp {
  readonly g = new THREE.Group();
  /** Drivan, klumparna och allt annat som följer med raketens plats. */
  private driva = new THREE.Group();
  private yta = new THREE.BufferGeometry();
  /** Marken, hur hög den är och hur högt snön lägger sig när den har rasat. */
  private kulle: THREE.BufferGeometry;
  private grund: Float32Array;
  private vall: Float32Array;
  private snon: THREE.Mesh[];
  private lage = new Float32Array(KOL * RAD * 3);
  private klumpar: Klump[] = [];
  private m: THREE.InstancedMesh;
  private blot: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private forr = -1;
  /** Hur tjock drivans kontur är i varje hörn. Det som har rasat ligger som resten av marken, utan kontur. */
  private tjock = new Float32Array(KOL * RAD);
  /** Rutan är mörk tills lampan tänds, som i kapitel 6. */
  private rutan: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  /** Snön på fönstrets nederkant och ovanpå fenan. Den ligger kvar tills raset kommer dit. */
  private kanter: { g: THREE.Group; v: number; y: number }[];
  /** Himlen med månen, norrskenet och bergen vid horisonten. Den följer med kameran. */
  readonly fjarran = new THREE.Group();
  private vag = new THREE.Group();
  constructor(private stoft: Stoft) {
    // ---------- Kullen ----------
    // Rutnätet utgår från raketen, för där lägger sig snön som rasar i en låg vall runt fenorna.
    const rader = Array.from({ length: 56 }, (_, i): P3[] => { const r = 0.02 + (i / 55) ** 1.4 * 29; return Array.from({ length: 96 }, (_, k): P3 => { const v = (k / 96) * 2 * PI, x = PLATS.x + sin(v) * r, z = PLATS.z + cos(v) * r; return [x, hojd(x, z), z]; }); });
    const p = (this.kulle = hud(rader, true, false)).attributes.position, slag = new Float32Array(p.count * 4), vit = new Float32Array(p.count * 3).fill(1);
    this.grund = new Float32Array(p.count);
    this.vall = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)], r = hypot(x - PLATS.x, z - PLATS.z), v = atan2(x - PLATS.x, z - PLATS.z) - PLATS.vinkel;
      slag[i * 4 + 1] = 0.3 * brus(x * 0.4, 3, z * 0.55);
      this.grund[i] = p.getY(i);
      this.vall[i] = 0.42 * (1 - klam((r - 1.05) / 2.45)) ** 1.4 * (0.6 + brus(sin(v) * 2.6, 4, cos(v) * 2.6) * 0.9) * (1 - 0.94 * puckel(kring(v, 0), 0.62));
      p.setXYZ(i, x + LANGT[0], this.grund[i], z + LANGT[1]);
    }
    this.kulle.setAttribute('color', new THREE.BufferAttribute(vit, 3)).setAttribute('slag', new THREE.BufferAttribute(slag, 4));
    const mark = new THREE.Mesh(this.kulle, marksno);
    mark.position.set(-LANGT[0], 0, -LANGT[1]);
    mark.receiveShadow = true;
    mark.frustumCulled = false;
    himlen({ fjarran: this.fjarran });
    molnhav({ rot: this.g, bitar: [] }, 30, -78, -13.3);
    // Vägen av norrsken börjar bakom kullen och slingrar sig upp mot månen. Den lyser redan när scenen börjar.
    new Manvag({ rot: this.vag }, [0, -1.9, -7.1]).rita(9, true, true);
    this.vag.rotation.y = -0.2;
    // Långt borta smalnar den av.
    const band = (this.vag.children[0] as THREE.Mesh).geometry.attributes.position, RADER = band.count / 9, q0 = new THREE.Vector3(), q1 = new THREE.Vector3();
    for (let i = 0; i < RADER; i++) { q0.fromBufferAttribute(band, i * 9 + 4); for (let j = 0; j < 9; j++) band.setXYZ(i * 9 + j, ...q1.fromBufferAttribute(band, i * 9 + j).lerp(q0, 1 - mjuk((1 - i / (RADER - 1)) / 0.4)).toArray()); }
    // ---------- Drivan ----------
    const index: number[] = [];
    for (let i = 0; i < RAD - 1; i++) for (let k = 0; k < KOL; k++) { const a = i * KOL + k, b = a + KOL, c = i * KOL + ((k + 1) % KOL), d = c + KOL; index.push(a, b, c, c, b, d); }
    this.yta.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(KOL * RAD * 3), 3)).setAttribute('kontur', new THREE.BufferAttribute(new Float32Array(KOL * RAD * 3), 3)).setIndex(index);
    const snon = new THREE.Mesh(this.yta, drivfarg), kant = new THREE.Mesh(this.yta, kontur(0.045, KONTUR));
    snon.castShadow = snon.receiveShadow = true;
    snon.frustumCulled = kant.frustumCulled = false;
    this.snon = [snon, kant];
    // Klumparna som lossnar, knöliga och lite platta.
    const klump = new THREE.IcosahedronGeometry(1, 3), q = klump.attributes.position;
    for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)], r = 0.78 + brus(x * 1.6 + 5, y * 1.6, z * 1.6) * 0.5; q.setXYZ(i, x * r, y * r * 0.74, z * r); }
    klump.computeVertexNormals();
    farga(klump, (_x, y) => (y > 0.1 ? SNO.ljus : y > -0.35 ? SNO.mellan : SNO.skugga));
    this.m = new THREE.InstancedMesh(klump, snofarg, KLUMPAR);
    const kk = new THREE.InstancedMesh(konturform(klump), kontur(0.09, KONTUR), KLUMPAR);
    kk.instanceMatrix = this.m.instanceMatrix;
    this.m.castShadow = true;
    this.m.frustumCulled = kk.frustumCulled = false;
    for (let i = 0; i < KLUMPAR; i++) {
      // De två första är små och faller från spetsen, innan allt annat släpper.
      const tidig = i < 2, y = tidig ? 4.35 : 0.9 + slump(i, 1) * 3.5, vinkel = tidig ? [0.35, -0.75][i] : i * 2.4 + slump(i, 2);
      // Ingen blir liggande där hundarna springer.
      const dit = kring(vinkel, 0), ivagen = dit > -1.3 && dit < 0.35;
      this.klumpar.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), snurr: 2 + slump(i, 3) * 5, s: tidig ? [0.2, 0.27][i] : 0.13 + slump(i, 4) ** 2 * 0.3, t: 0, ute: false, nere: 0, kvar: slump(i, 5) > 0.55 && !ivagen, y, vinkel, studs: 0 });
    }
    // Där raketen har värmt upp marken: blöt, mörk sten med en smältande kant.
    this.blot = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40).rotateX(-PI / 2).translate(0, 0.05, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { r: { value: 0 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float r;varying vec2 vP;void main(){float a=atan(vP.x,vP.y),d=length(vP)+.12*sin(a*5.+1.)+.07*sin(a*9.),k=1.-smoothstep(r-.1,r,d);if(k<.01)discard;vec3 f=mix(${glsl('#4a5684')},${glsl('#7f8fc0')},smoothstep(r-.5,r-.1,d));gl_FragColor=vec4(f,k);
#include <colorspace_fragment>
}`,
    }));
    const { y: fy, r: fr } = FONSTER, fz = radie(fy) - 0.2, under = (v: number): P3 => [sin(v) * (fr + 0.07), fy - cos(v) * (fr + 0.05), fz + 0.25], ovan = (x: number, h: number): P3 => [sin(FENA) * x, h, cos(FENA) * x];
    this.rutan = new THREE.Mesh(farga(new THREE.RingGeometry(0.001, fr + 0.02, 40, 10), (_x, h) => (h < -0.1 ? '#1f2d63' : '#2d4384')).translate(0, fy, fz + 0.23), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    this.rutan.renderOrder = 1;
    this.kanter = [
      { g: avsno(snonat([[under(-0.75), under(-0.35), 0.05, 0.1, 0.06], [under(-0.35), under(0.2), 0.1, 0.115, 0.06], [under(0.2), under(0.7), 0.115, 0.045, 0.06]], [[-0.7, fy - 0.75, fz], [0.7, fy - 0.1, fz + 0.55]], 0.05), 0.04, drivfarg), v: 0, y: 2.15 },
      { g: avsno(snonat([[ovan(0.95, 1.86), ovan(1.24, 1.62), 0.2, 0.15, 0.08], [ovan(1.24, 1.62), ovan(1.5, 1.24), 0.15, 0.09, 0.08], [ovan(1.5, 1.24), ovan(1.62, 0.98), 0.09, 0.05, 0.06]], [[0.4, 0.8, 0], [1.75, 2.2, 1.2]], 0.06), 0.04, drivfarg), v: FENA, y: 1.5 },
    ];
    this.driva.add(snon, kant, this.m, kk, this.blot, this.rutan, ...this.kanter.map((k) => k.g));
    this.driva.position.set(PLATS.x, hojd(PLATS.x, PLATS.z), PLATS.z);
    this.driva.rotation.y = PLATS.vinkel;
    this.g.add(this.fjarran, mark, this.vag, this.driva);
    this.rita(0, 0, 0, [9, 9], 0, 0);
  }
  /** ras är hur mycket av snön som har släppt, smalt hur mycket av den som är kvar runt foten har smält, forst när de två första klumparna faller och lampa hur ljust det är i fönstret. */
  rita(t: number, dt: number, ras: number, forst: readonly [number, number], smalt: number, lampa: number) {
    const lage = ras + smalt * 2;
    if (lage !== this.forr) {
      if (ras < 1 || this.forr < 1) this.ytan(ras);
      // Snön som rasar lägger sig, och sedan smälter den.
      const p = this.kulle.attributes.position, upp = mjuk((ras - 0.5) / 0.5) * (1 - smalt);
      for (let i = 0; i < p.count; i++) p.setY(i, this.grund[i] + this.vall[i] * upp);
      p.needsUpdate = true;
      this.kulle.computeVertexNormals();
    }
    for (const m of this.snon) m.visible = ras < 1;
    this.forr = lage;
    this.blot.material.uniforms.r.value = smalt * 3.1;
    this.blot.visible = smalt > 0;
    this.rutan.material.opacity = 1 - lampa;
    this.rutan.visible = lampa < 1;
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
      // De växer fram ur drivan när de lossnar.
      const bort = mjuk(k.t / 0.12) * (k.kvar ? 1 - smalt : 1 - mjuk((k.nere - 0.05) / 0.3)), platt = k.nere ? 0.62 : 1;
      o.position.copy(k.p);
      o.rotation.set(k.nere ? 0.2 : k.t * k.snurr, i, k.nere ? 0.1 : k.t * k.snurr * 0.4);
      o.scale.set(k.s * bort, k.s * bort * platt, k.s * bort);
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
  /** Himlen och ljuset på toppen. `sken` är hur starkt norrskenet är, och `mane` åt vilket håll månen står och hur stor den är. */
  ljuset(bild: Parameters<typeof sattLjus>[0], sken: number, mane: THREE.Vector4) {
    sattLjus(bild, LJUSET);
    styrka.value = sken;
    himmel.mane.value.copy(mane);
    himmel.dolj.value = 0;
  }
  /** Drivans yta. Formen är densamma som i `toppdriva.ts` när lite av snön har rasat från fönstret. */
  private ytan(ras: number) {
    const { lage } = this, farg = this.yta.attributes.color, [vs, vc] = [sin(PLATS.vinkel), cos(PLATS.vinkel)], bas = hojd(PLATS.x, PLATS.z);
    PROFIL.forEach(({ x: r0, y: y0 }, i) => {
      const h = klam(y0 / 4.84), nere = mjuk((1.9 - y0) / 1.4), lut = 0.1 * h ** 3, kjol = i / (RAD - 1), fot = mjuk((0.5 - y0) / 0.5);
      for (let k = 0; k < KOL; k++) {
        const v = (k / KOL) * 2 * PI, s = sin(v), c = cos(v), kulle = (brus(s * 1.3 + 7, y0 * 0.8, c * 1.3) - 0.5) * 0.36;
        let r = r0 * (1 + kulle * mjuk(r0 / 0.5)) + sin(v * 3 + y0 * 1.3) * 0.045 * mjuk(r0 / 0.6), skugga = 0;
        // Två av fenorna buktar ut snön, och runt den tredje har den rasat.
        for (const q of BUKTER) r += 0.42 * nere * puckel(kring(v, q), 0.3) * (1 - mjuk((0.3 - y0) / 0.5) * 0.5);
        r -= (r - 1.02) * 0.9 * mjuk((2 - y0) / 0.5) * mjuk((y0 - 0.02) / 0.4) * puckel(kring(v, FENA), 0.34);
        // Framför fönstret är det ett hål med en mjuk kant. Det är grundare nertill, så att luckan under inte syns.
        const dy = y0 - FONSTER.y, d = hypot(s * r, dy < 0 ? dy * 1.5 : dy) / 0.63, w = c > 0 ? mjuk((1.32 - d) / 0.5) : 0;
        if (c > 0) (r = mellan(r + 0.08 * puckel(d - 1.5, 0.3), min(r, 0.74), w)), (skugga = w * 0.5);
        let x = s * r + lut * 0.8, z = c * r - lut * 0.4, y = y0 + kulle * 0.5 * mjuk(r0 / 1.2) * (1 - fot);
        y += fot * (hojd(PLATS.x + x * vc + z * vs, PLATS.z - x * vs + z * vc) - bas);
        const f = ras ? slappt(ras, v, y0) : 0, mitt = f * (1 - f) * 4;
        if (f) {
          // Det övre glider ner längs raketen, och det nedre sjunker ihop. Vallen som blir kvar hör till marken.
          const ner = mjuk((y0 + 0.06) / 0.81), r1 = mellan(r * 0.8, 0.34, ner) + mitt * 0.2, y1 = mellan(-0.35, 0.8, ner) - mitt * 0.12;
          x = mellan(x, s * r1, f);
          y = mellan(y, y1, f);
          z = mellan(z, c * r1, f);
        }
        this.tjock[i * KOL + k] = (1 - f) * (1 - mjuk((kjol - 0.85) / 0.1));
        const n = (i * KOL + k) * 3;
        lage[n] = x;
        lage[n + 1] = y;
        lage[n + 2] = z;
        C.copy(VIT).lerp(SKUGGA, klam(0.16 - kulle * 1.3 + skugga * (1 - f) + (1 - h) * 0.12 + mitt * 0.2 + mjuk((0.55 - y) / 0.6) * 0.5)).toArray(farg.array, n);
      }
    });
    this.yta.attributes.position.needsUpdate = farg.needsUpdate = true;
    this.yta.computeVertexNormals();
    const normal = this.yta.attributes.normal, linje = this.yta.attributes.kontur;
    this.tjock.forEach((w, n) => linje.setXYZ(n, normal.getX(n) * w, normal.getY(n) * w, normal.getZ(n) * w));
    linje.needsUpdate = true;
    // Det som ligger löst på kanterna faller med.
    for (const { g, v, y } of this.kanter) {
      const f = slappt(ras, v, y);
      g.visible = f < 0.98;
      g.position.set(sin(v) * 0.4 * f, -1.5 * f * f, cos(v) * 0.4 * f);
    }
  }
}
