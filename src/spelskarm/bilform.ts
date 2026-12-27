import * as THREE from 'three';
import { INST } from '../installningar';
import { HJUL } from '../regler/manbilen';
import { boll, cyl, farga, glsl, hud, ihop, kantad, kontur, malat, malatMaterial, pa, piller, prick, ror, svarv } from './former';
import { GULD, KORALL, KRAM, MORK, STAL } from './landarvy';
import { mala, nat, type Falt } from './mjuk';
import { VEMFARG } from './ringar';
import { klam, MAN, mjuk, type P3 } from './rymdform';

/**
 * Månbilens former: den lätta ramen, näthjulen, Echos pall med tratten han skäller i, raketerna och solcellen som Kåda står på.
 * Solcellen är en solfjäder av åtta bitar. Den fälls ut när bilen rullar fram, och sedan bär Kåda den som ett tak.
 */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, sqrt, floor } = Math;

/** Höjden på golvet i bilen, och var saker sitter: i bilens egna mått, med −z framåt. */
export const BIL = { golv: 0.96, plattan: [0, 0.78] as const, pallen: [INST.rymd.bil.pallx, -1.02] as const, raket: [0.52, 0.8, 1.42] as P3, antenn: [0.5, 0.92, -0.42] as P3, tratt: [INST.rymd.bil.pallx, 2.32, -1.86] as P3, stolpe: [0, 2.16] as const };

/** Hjulet: ett nät av guldtråd mellan två fälgar, så glest att man ser rakt igenom det. Axeln går i x-led. */
export function hjulform(): G {
  const { r, b } = HJUL, halv = b / 2, ut = (x: number) => (r - 0.035) * (1 - 0.1 * (x / halv) ** 2), delar: G[] = [], N = 13;
  for (const x of [-halv, halv]) delar.push(kantad(farga(new THREE.TorusGeometry(ut(x), 0.045, 8, 34).rotateY(PI / 2).translate(x, 0, 0), STAL), 0.75));
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const v = (i / N) * 2 * PI;
    delar.push(kantad(ror([-1, -0.5, 0, 0.5, 1].map((q): P3 => { const a = v + (s * q * PI * 1.1) / N, R = ut(q * halv); return [q * halv, sin(a) * R, cos(a) * R]; }), 0.024, GULD, 6, 5), 0.4));
  }
  // Navet är en liten skål på utsidan, och ekrarna fjädrar i en mjuk båge.
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI, x = i % 2 ? halv * 0.86 : -halv * 0.86, till = (v: number, R: number, q: number): P3 => [q, sin(v) * R, cos(v) * R]; delar.push(kantad(ror([till(a, 0.1, 0), till(a + 0.24, r * 0.5, x * 0.5), till(a + 0.1, ut(x) - 0.02, x)], 0.028, KRAM, 8, 6), 0.5)); }
  delar.push(kantad(pa(svarv([[0, -0.13], [0.1, -0.12], [0.17, -0.05], [0.18, 0.05], [0.1, 0.12], [0, 0.13]], (_x, y) => (abs(y) > 0.09 ? GULD : KORALL), 20), 0, 0, 0, [0, 0, PI / 2]), 0.8));
  return ihop(delar);
}

/** Ramen: en låg, rundad släde som böjer upp nosen. Undersidan är inslagen i guldfolie. */
const mitten = (z: number) => 0.8 + 0.3 * klam((-z - 0.85) / 0.95) ** 2 + 0.05 * klam((z - 1) / 0.6) ** 2;
const bredden = (z: number) => 0.47 - 0.17 * mjuk((-z - 0.7) / 1) - 0.1 * mjuk((z - 0.9) / 0.7);
function ramen(): G {
  const falt: Falt = (x, y, z) => { const a = max(0, abs(x) - bredden(z)), b = max(0, abs(y - mitten(z)) - 0.045), c = max(0, abs(z + 0.03) - 1.5); return hypot(a, b, c) - 0.115; };
  return kantad(mala(nat(falt, [[-0.75, 0.55, -1.8], [0.75, 1.4, 1.75]], 0.062), (x, y, z) => {
    const h = y - mitten(z);
    if (h < -0.02) return (Math.floor(x * 9 + z * 3.1) + Math.floor(z * 6.3)) % 3 ? GULD : '#ffd069';
    if (h < 0.05) return KORALL;
    // Golvet har mörka räfflor som tassarna får fäste på.
    return abs(x) < bredden(z) - 0.08 && abs(((z * 5.2) % 1) + (z < 0 ? 1 : 0) - 0.5) < 0.16 && abs(z) < 1.2 ? '#d5cbbb' : KRAM;
  }));
}
/** En strålkastare med rund kåpa, som ett öga på skaft. */
const lampan = (s: number): G[] => {
  const p: P3 = [s * 0.42, 1.36, -1.72];
  return [
    kantad(ror([[s * 0.26, 1.02, -1.42], [s * 0.36, 1.12, -1.6], [p[0], p[1] - 0.12, p[2]]], 0.045, STAL, 10, 7), 0.8),
    kantad(pa(svarv([[0, -0.2], [0.1, -0.19], [0.2, -0.08], [0.235, 0.06], [0.225, 0.13], [0.18, 0.12], [0.15, 0.05], [0, 0.04]], (_x, y) => (y > 0.05 ? KORALL : KRAM), 24), ...p, [-PI / 2, 0, 0])),
  ];
};
/** Glasen i strålkastarna, som tänds. */
export const glasen = (): G => ihop([-1, 1].map((s) => pa(boll(0.17, '#ffffff', 16), s * 0.42, 1.36, -1.78, [0, 0, 0], [1, 1, 0.42])));

/** Allt på bilen som sitter still: ramen, tratten, raketerna, lamporna och stötfångaren. */
export function stommen(): G {
  const [rx, ry, rz] = BIL.raket, [tx, ty, tz] = BIL.tratt, till = (g: G, k = 1) => kantad(g, k), delar: G[] = [ramen()];
  for (const s of [-1, 1]) {
    delar.push(...lampan(s));
    // Raketen: en liten tunna med blått band, fastspänd mot ramen, och en tratt bakåt.
    const vrid: P3 = [PI / 2 + 0.16, 0, 0];
    delar.push(till(pa(svarv([[0, -0.36], [0.1, -0.34], [0.165, -0.2], [0.175, 0.12], [0.13, 0.24], [0, 0.25]], (_x, y) => (abs(y + 0.03) < 0.075 ? VEMFARG.skall : KRAM), 20), s * rx, ry, rz - 0.18, vrid)));
    delar.push(till(pa(svarv([[0.05, 0], [0.1, 0.02], [0.14, 0.14], [0.2, 0.27], [0.165, 0.27], [0.1, 0.12], [0, 0.1]], (_x, y) => (y > 0.2 ? VEMFARG.skall : MORK), 20), s * rx, ry - 0.035, rz + 0.03, vrid), 0.8));
    delar.push(till(ror([[s * 0.2, 0.86, rz - 0.2], [s * (rx - 0.05), ry + 0.1, rz - 0.2], [s * (rx + 0.02), ry + 0.17, rz - 0.2]], 0.04, STAL, 8, 6), 0.7));
    // Handtagen på sidorna, där de tar tag när de hoppar upp.
    delar.push(till(ror([[s * 0.5, 0.86, -0.62], [s * 0.72, 0.98, -0.5], [s * 0.72, 0.98, 0], [s * 0.5, 0.86, 0.14]], 0.036, KORALL, 16, 7), 0.7));
  }
  // Stötfångaren längst fram böjer sig som ett leende.
  delar.push(till(ror([[-0.46, 1.06, -1.62], [-0.3, 0.92, -1.86], [0, 0.86, -1.94], [0.3, 0.92, -1.86], [0.46, 1.06, -1.62]], 0.055, STAL, 24, 9), 0.9));
  // Tratten framför Echo. Skallet går in här och vidare i kablarna till raketerna.
  delar.push(till(ror([[tx * 0.7, 1.08, -1.5], [tx, 1.5, -1.82], [tx, 2, -2], [tx, ty - 0.05, tz - 0.12]], 0.05, STAL, 18, 8), 0.8));
  delar.push(till(pa(svarv([[0, -0.12], [0.055, -0.1], [0.08, 0], [0.13, 0.1], [0.23, 0.19], [0.27, 0.2], [0.21, 0.14], [0.1, 0.06], [0, 0.04]], (x, _y, z) => (hypot(x, z) > 0.215 ? MAN.vit : VEMFARG.skall), 24), tx, ty, tz, [PI / 2 - 0.35, 0, 0])));
  // Stolpen med det gula bandet bakom Kåda: där håller han fast med svansen.
  const [sx, sz] = BIL.stolpe;
  delar.push(till(ror([[sx, 0.86, 1.44], [sx, 0.9, 1.92], [sx, 1.14, sz - 0.02], [sx, 1.74, sz]], 0.055, STAL, 18, 8), 0.8), till(boll(0.105, MAN.vit, 14).translate(sx, 1.8, sz), 0.8), till(cyl(0.085, 0.085, 0.24, VEMFARG.klibb, 16).translate(sx, 1.56, sz), 0.7));
  for (let i = 0; i < 5; i++) { const a = i * 1.2566, n = new THREE.Vector3(sin(a), 0, cos(a)); delar.push(kantad(prick(n.clone().multiplyScalar(0.085).add(new THREE.Vector3(sx, 1.56, sz)), n, 0.026, MAN.vit), 0)); }
  // Fästet för antennen och en liten hopspänd packning som någon glömde.
  const [ax, ay, az] = BIL.antenn;
  delar.push(till(cyl(0.055, 0.085, 0.14, MORK, 12).translate(ax, ay, az), 0.7));
  delar.push(till(pa(piller(0.13, 0.42, '#7fb6a8'), -0.34, 1.06, -0.36, [PI / 2, 0, 0.1]), 0.9), ...[-0.5, -0.22].map((z) => till(farga(new THREE.TorusGeometry(0.135, 0.02, 6, 20).translate(-0.34, 1.06, z), KORALL), 0.4)));
  return ihop(delar);
}
/** De två blå kablarna från tratten, längs ramens kanter och in i var sin raket. */
export function kablarna(puls: { value: number }) {
  const [rx, ry, rz] = BIL.raket, form = ihop([-1, 1].map((s) => kantad(ror([[s * 0.03, 1.5, -1.76], [s * 0.2, 1.24, -1.42], [s * 0.4, 1.02, -1.05], [s * 0.53, 0.96, -0.4], [s * 0.56, 0.93, 0.4], [s * 0.54, 0.95, 0.95], [s * rx, ry + 0.13, rz - 0.3]], 0.034, VEMFARG.skall, 40, 7), 0.7)));
  return { form, material: malatMaterial('bilkabel', `float gang=exp(-pow((vQ.z-puls)*2.1,2.));diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#d8f0ff')},clamp(gang*1.3,0.,1.));totalEmissiveRadiance+=${glsl('#7cc4ff')}*gang*1.2;`, { huvud: 'uniform float puls;\n', uniformer: { puls } }) };
}
/** Echos runda dyna på sin fjäder. Origo är där tassarna är. */
export function dynan(): G {
  return ihop([
    kantad(svarv([[0, -0.2], [0.2, -0.2], [0.34, -0.16], [0.4, -0.08], [0.37, -0.015], [0.2, 0], [0, 0]], VEMFARG.skall, 28)),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI, n = new THREE.Vector3(sin(a), 0, cos(a)); return kantad(prick(n.clone().multiplyScalar(0.398).setY(-0.09), n, 0.034, MAN.vit), 0); }),
    kantad(svarv([[0, -0.29], [0.14, -0.29], [0.24, -0.23], [0.22, -0.18], [0, -0.18]], STAL, 22), 0.8),
  ]);
}
/** En spiralfjäder, en meter hög och med radien ett. Den dras ut på höjden, så tråden är platt från början och konturen tunn uppåt. */
export function fjadern(): G {
  const n = 72, varv = 4, g = farga(ror(Array.from({ length: n + 1 }, (_, i): P3 => { const f = i / n, a = f * varv * 2 * PI, r = 1 - 0.1 * cos(f * 2 * PI); return [sin(a) * r, 0, cos(a) * r]; }), 0.15, STAL, 110, 6), '#b9bdd2'), p = g.attributes.position, k = kantad(g), v = k.attributes.kontur;
  for (let i = 0; i < p.count; i++) {
    // Röret är 111 ringar med lika många hörn. Var ring lyfts till sin plats i spiralen.
    const f = floor(i / (p.count / 111)) / 110;
    p.setY(i, p.getY(i) * 0.3 + 0.06 + f * 0.88);
    v.setY(i, v.getY(i) * 0.3);
  }
  return k;
}

// ---------- Solcellen ----------
export const SOLCELL = { r: 1.25, bitar: 8, tjock: 0.07 };
/** En tårtbit av solcellen: ovansidan ligger på noll, och kanten är gul med vita prickar eftersom det är Kåda som använder den. */
function tartbit(): G {
  const { r: R, bitar, tjock: t } = SOLCELL, halv = PI / bitar - 0.004, A = 7, N = 7, inne = 0.012;
  const rad = (y: number, in_: number) => Array.from({ length: N }, (_, i) => { const q = inne + ((R - inne - in_) * i) / (N - 1); return Array.from({ length: A }, (_2, k): P3 => { const a = (-1 + (2 * k) / (A - 1)) * (halv - (in_ * 0.5) / max(0.5, q)); return [sin(a) * q, y, cos(a) * q]; }); });
  const topp = rad(0, 0.018), botten = rad(-t, 0.03).map((q) => [...q].reverse());
  const runt = (y: number, in_: number): P3[] => { const v = rad(y, in_); return [...v[0], ...v.slice(1, -1).map((q) => q[A - 1]), ...[...v[N - 1]].reverse(), ...v.slice(1, -1).reverse().map((q) => q[0])]; };
  const g = [hud(topp, false, false), hud(botten, false, false), hud([runt(-t, 0.03), runt(-t * 0.7, 0), runt(-t * 0.35, 0), runt(0, 0.018)], true, false)].map((q) => farga(q, '#ffffff'));
  const k = kantad(ihop(g)), v = k.attributes.kontur, p = k.attributes.position;
  // Mot grannen är konturen tunn. Bara den yttre kanten har full tjocklek.
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = hypot(x, z) || 1, ut = (v.getX(i) * x + v.getZ(i) * z) / r, tunn = 0.2 * mjuk(r / 0.3); v.setXYZ(i, (x / r) * ut + (v.getX(i) - (x / r) * ut) * tunn, v.getY(i) * (r > R - 0.12 || v.getY(i) < 0 ? 1 : 0.2), (z / r) * ut + (v.getZ(i) - (z / r) * ut) * tunn); }
  return k;
}
/** När den är ett tak skjuts en yttre ring ut runt om. Så mycket större blir den då. */
export const TAKET = 1.55;
/** Solcellen. På bilen ligger den ihop, och när Kåda bär den som tak är den utskjuten och genomskinlig, så att hundarna under syns. */
export class Solcell {
  readonly g = new THREE.Group();
  /** Hur utfälld den är, från 0 till 1, hur långt den yttre ringen är utskjuten och hur genomskinlig den är. */
  ut = 1;
  stor = 0;
  readonly glas = { value: 0 };
  /** Fjädern under den, i bilens egen grupp. Den följer med när solcellen lossnar. */
  fjader: { m: THREE.InstancedMesh; i: THREE.Group } | null = null;
  private m: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  private sist = '';
  constructor() {
    const form = tartbit(), material = malatMaterial('solcell', `float r=length(vQ.xz),a=atan(vQ.x,vQ.z),ovan=step(-.02,vQ.y),rand=smoothstep(1.075,1.095,r);
vec2 c=vec2(a/.2618+.5,(r-.17)/.225),f=abs(fract(c)-.5);vec2 bred=vec2(.018/max(.12,r*.2618),.018/.225);
float linje=max(smoothstep(.5-bred.x*1.6,.5-bred.x*.7,f.x),smoothstep(.5-bred.y*1.6,.5-bred.y*.7,f.y)),blank=smoothstep(.1,.0,abs(fract(vQ.x*.9-vQ.z*.7+.2)-.5)-.12);
vec3 cell=mix(${glsl('#2447a3')},${glsl('#3f78dd')},h3(vec3(floor(c),3.))*.55+n3(vQ*3.)*.45)+vec3(.07,.12,.2)*blank;
vec3 ytan=mix(cell,${glsl('#c9dcff')},linje);
float pr=smoothstep(.036,.028,length(vec2((fract(a/.2618+.5)-.5)*.2618*1.17,r-1.17)));
vec3 band=mix(${glsl(VEMFARG.klibb)},${glsl(MAN.vit)},pr);
ytan=mix(ytan,band,rand);ytan=mix(ytan,${glsl(STAL)},smoothstep(.24,.22,r));
vec3 under=mix(${glsl('#c9852a')},${glsl('#ffd069')},smoothstep(.35,.6,h3(floor(vQ*vec3(9.,1.,9.)))*.6+n3(vQ*6.)*.5));under=mix(under,${glsl(VEMFARG.klibb)},rand);
diffuseColor.rgb=mix(under,ytan,ovan);diffuseColor.a=mix(1.,mix(.42,1.,max(rand,linje*.8*ovan)),glas);`, { huvud: 'uniform float glas;\n', uniformer: { glas: this.glas } });
    material.transparent = true;
    this.m = new THREE.InstancedMesh(form, material, SOLCELL.bitar * 2);
    const k = new THREE.InstancedMesh(form, kontur(0.045), SOLCELL.bitar * 2);
    k.instanceMatrix = this.m.instanceMatrix;
    this.m.castShadow = this.m.receiveShadow = true;
    this.m.frustumCulled = k.frustumCulled = false;
    this.g.add(this.m, k);
    this.falla();
  }
  /** Bitarna ligger i en trave och vrids ut på sina platser. Den yttre ringen ligger gömd under den inre. */
  falla() {
    const nu = `${this.ut} ${this.stor}`;
    if (this.sist === nu) return;
    this.sist = nu;
    const { bitar } = SOLCELL, { o } = this;
    for (let i = 0; i < bitar * 2; i++) {
      const n = i % bitar, yttre = i >= bitar, plats = n < bitar / 2 ? -n : n - bitar / 2 + 1, f = mjuk(this.ut), stor = yttre ? (this.stor > 0.01 ? 0.98 + (TAKET - 0.98) * this.stor : 0.0001) : 1;
      o.position.y = -(1 - min(1, this.ut * 1.02)) * 0.05 * n - (yttre ? 0.03 : 0);
      o.rotation.y = (plats + (yttre ? 0.5 * this.stor : 0)) * f * ((2 * PI) / bitar);
      o.scale.set(stor, 1, stor);
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
  /** Som tak kastar den ingen skugga, för då skulle hundarna under den bli mörka. */
  skugga(har: boolean) {
    this.m.castShadow = har;
  }
  /** Ställer fjädern under solcellen, så lång. */
  fjadra(langd: number) {
    if (!this.fjader) return;
    const { m, i } = this.fjader, { o } = this;
    this.g.updateMatrixWorld(true);
    i.updateMatrixWorld(true);
    o.position.set(0, -0.08 - langd, 0);
    o.rotation.y = 0;
    o.scale.set(0.33, langd, 0.33);
    o.updateMatrix();
    m.setMatrixAt(0, INV.copy(i.matrixWorld).invert().multiply(this.g.matrixWorld).multiply(o.matrix));
    m.instanceMatrix.needsUpdate = true;
  }
}
const INV = new THREE.Matrix4();

// ---------- Det som sträcks mellan två punkter ----------
/** Raka stänger i ett enda ritanrop. Var och en går från en punkt till en annan, i sin egen färg. */
export class Stanger {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  private d = new THREE.Vector3();
  constructor(farger: string[]) {
    const form = farga(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), '#ffffff'), n = farger.length;
    this.m = new THREE.InstancedMesh(form, malat, n);
    const k = new THREE.InstancedMesh(kantad(form), kontur(0.5), n);
    k.instanceMatrix = this.m.instanceMatrix;
    farger.forEach((f, i) => this.m.setColorAt(i, new THREE.Color(f)));
    this.m.castShadow = true;
    this.m.frustumCulled = k.frustumCulled = false;
    this.g.add(this.m, k);
  }
  satt(i: number, a: THREE.Vector3, b: THREE.Vector3, r: number) {
    this.d.subVectors(b, a);
    const l = this.d.length() || 1e-4;
    this.o.position.copy(a);
    this.o.quaternion.setFromUnitVectors(UPP, this.d.divideScalar(l));
    this.o.scale.set(r, l, r);
    this.o.updateMatrix();
    this.m.setMatrixAt(i, this.o.matrix);
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const UPP = new THREE.Vector3(0, 1, 0);
/** Vimpeln överst på antennen: en mjuk trekant med en stjärna. */
export const vimpeln = (): G => {
  const rad = (s: number): P3[] => Array.from({ length: 9 }, (_, i) => { const f = i / 8; return [f * 0.62, (s * 0.17) * sqrt(max(0, 1 - f)) + 0.02 * sin(f * 7), 0.04 * sin(f * 8)]; });
  const g = farga(hud([rad(1), rad(0), rad(-1)], false, false), (x) => (x < 0.12 ? KRAM : KORALL)), g2 = farga(hud([rad(-1), rad(0), rad(1)], false, false), (x) => (x < 0.12 ? KRAM : KORALL));
  return ihop([kantad(g, 0.4), kantad(g2, 0.4), kantad(boll(0.075, GULD, 12).translate(0, 0.2, 0), 0.7)]);
};
