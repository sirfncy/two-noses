import * as THREE from 'three';
import { SAKERNA } from '../regler/doften';
import { INST } from '../installningar';
import { glsl, ihop, kantad, malat, ror, sak, tiden } from './former';
import type { Hund } from './hund';
import { Ring, tassmarke } from './ringar';
import { Band, BLATT, CITRON, GULT, Jamn, klam, kurvan, mellan, mjuk, mot, skenet, tick, VITT, type Man, type P3 } from './rymdform';
import { Jorden } from './rymdhimmel';
import { brostjarna } from './rymdljud';
import { byggMugg, FORMER, HUSSE } from './sakerna';
import type { Stjarnvyn } from './stjarnvy';
import { Ljusringar, Stjarnbarn } from './svavvy';
import { Handlingsknapp } from './symbol';

/**
 * Doften av hemma i bild. Kåda ligger ner, Echo lägger tassen på hans, och stjärnbarnen kommer med kassen under paraplyet.
 * Varje sak tänder sin plats i ringen. När muggen öppnas syns doften som varma stråk, och när visslingen svarar ritar stjärnan en bro av stjärnor till jorden.
 */
const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math, { rymd: { doft: I } } = INST, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UPP = V(0, 1, 0);
const VARMT = new THREE.Color('#ffb066'), PERSIKA = new THREE.Color('#ffd9a8'), ROSA = new THREE.Color('#ff9f9a');
/** Muggen är lagom stor mot de andra sakerna i ringen. Alla hittade saker visas dessutom i skalan 1,35. */
const MUGG = 0.78, SKALA = 1.35 * MUGG;

// ---------- Hundarnas ställningar ----------
/** Bakdelen på marken och framtassarna kvar. Läggs på när hunden redan har fått sin vanliga hållning. */
export function sitter({ f }: Pick<Hund, 'f'>, s: number) {
  if (s <= 0) return;
  f.kropp.rotation.x -= 0.5 * s;
  f.kropp.position.y += 0.03 * s;
  f.huvud.rotation.x += 0.42 * s;
  f.svans.rotation.x += 0.55 * s;
  for (const { m, fram } of f.ben) if (fram < 0) {
    const y0 = (m.userData.y ??= m.position.y) as number;
    m.rotation.x = mellan(m.rotation.x, -1.32, s);
    m.position.y = mellan(m.position.y, y0 * 0.62, s);
  }
}
const spets = new WeakMap<THREE.Mesh, THREE.Vector3>();
/** Tassens undersida, längst ut på benet. */
const tassen = (m: THREE.Mesh) => {
  let p = spets.get(m);
  if (!p) m.geometry.computeBoundingBox(), spets.set(m, (p = V(0, m.geometry.boundingBox!.min.y, 0)));
  return p;
};
/** Den enas framtass på den andras. Benet riktas dit och sträcks precis så långt som det behövs. */
export function tassPa(a: Hund, b: Hund, w: number, lyft = 0) {
  const m = a.f.ben.find((q) => q.fram > 0 && q.sida > 0)!.m, mal = b.f.ben.find((q) => q.fram > 0 && q.sida < 0)!.m;
  m.rotation.y = m.rotation.z = 0;
  m.scale.y = 1;
  if (w <= 0) return;
  b.f.g.updateWorldMatrix(true, true);
  a.f.g.updateWorldMatrix(true, true);
  const p = mal.localToWorld(tassen(mal).clone()), l = -tassen(m).y;
  p.y += 0.12 + lyft;
  m.parent!.worldToLocal(p).sub(m.position);
  const q = Q().setFromUnitVectors(V(0, -1, 0), p.clone().normalize());
  m.scale.y = mellan(1, klam(p.length() / l, 0.8, 1.5), w);
  m.quaternion.slerp(q, w);
}

// ---------- Ringen av ljus ----------
/** Ringen på marken med sex platser i hundarnas färger. Den tänds bit för bit, och muggen i mitten sist. */
function golvet(m: Man) {
  const { d } = m.r.doften, S = 4.4, u = { tid: tiden, R: { value: d.r }, styrka: { value: 0 }, varm: { value: 0 }, tand: { value: [0, 0, 0, 0, 0, 0] }, mugg: { value: new THREE.Vector2() } }, g = new THREE.PlaneGeometry(S * 2, S * 2, 56, 56).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, m.mark.under(d.x + p.getX(i), d.z + p.getZ(i)) + 0.045);
  const yta = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float tid,R,styrka,varm;uniform float tand[6];uniform vec2 mugg;varying vec2 vP;
void main(){
  float r=length(vP),v=atan(vP.x,vP.y),k=mod(-(v+${(PI / 6).toFixed(5)})/${(PI / 3).toFixed(5)},6.);
  int i0=int(floor(k)),i1=i0==5?0:i0+1;
  float ljus=mix(tand[i0],tand[i1],smoothstep(.1,.9,fract(k)));
  // Själva ringen: en mjuk linje där ljuset vandrar, och ett sken på båda sidor.
  float d=abs(r-R),linje=1.-smoothstep(.05,.1,d),sken=exp(-d*d*9.),vand=.82+.18*sin(k*9.-tid*2.2);
  vec3 gul=mix(${glsl('#ffc933')},${glsl('#fff3a8')},linje*.5*ljus);
  float a=(linje*(.3+.65*ljus)+sken*(.05+.42*ljus))*vand;
  vec3 f=gul;
  // Marken innanför blir varmare för varje sak.
  float inne=(1.-smoothstep(R*.2,R+.5,r))*varm*.5;
  f=mix(f,${glsl('#ffb45a')},inne*(1.-a)/max(.001,a+inne));a=max(a,inne);
  for(int n=0;n<6;n++){
    float w=-${(PI / 6).toFixed(5)}-float(n)*${(PI / 3).toFixed(5)},e=length(vP-R*vec2(sin(w),cos(w))),t=tand[n];
    vec3 egen=n%2==0?${glsl('#5db0ff')}:${glsl('#ffc02e')};
    float skiva=1.-smoothstep(.74,.8,e),kant=smoothstep(.6,.66,e)*skiva;
    a=mix(a,mix(.2+.42*t,.72+.28*t,kant),skiva);f=mix(f,mix(egen,${glsl('#ffffff')},(1.-smoothstep(0.,.75,e))*t*.55+kant*t*.2),skiva);
    a+=exp(-e*e*1.6)*t*.24*(1.-skiva);
  }
  // Mitten hör till båda: blått till vänster och gult till höger.
  float mitt=1.-smoothstep(.92,.98,r),mkant=smoothstep(.8,.86,r)*mitt,sida=smoothstep(-.03,.03,vP.x),mt=mix(mugg.x,mugg.y,sida);
  a=mix(a,mix(.12+.4*mt,.5+.5*mt,mkant),mitt);f=mix(f,mix(${glsl('#5db0ff')},${glsl('#ffc02e')},sida),mitt);
  gl_FragColor=vec4(f,min(1.,a)*styrka*(1.-smoothstep(${(S - 0.7).toFixed(2)},${S.toFixed(2)},r)));
  #include <colorspace_fragment>
}`,
  }));
  yta.renderOrder = 1;
  m.vy.lagg(yta, d.x, 0, d.z);
  return u;
}

/** Ett mjukt mörker runt om i bilden, så att bara hundarna syns tydligt när någon är ledsen. */
class Morker {
  readonly m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private p = V();
  constructor() {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { styrka: { value: 0 }, mitt: { value: new THREE.Vector2() }, form: { value: 1 } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform float styrka,form;uniform vec2 mitt;varying vec2 vP;void main(){float r=length((vP-mitt)*vec2(form,1.));gl_FragColor=vec4(${glsl('#0b0a20')},styrka*(.12+.88*smoothstep(.3,1.55,r)));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 6;
    this.m.visible = false;
  }
  rita(styrka: number, runt: THREE.Vector3, kam: THREE.PerspectiveCamera) {
    this.m.visible = styrka > 0.01;
    if (!this.m.visible) return;
    const { uniforms: u } = this.m.material;
    this.p.copy(runt).project(kam);
    u.styrka.value = styrka;
    u.mitt.value.set(this.p.x, this.p.y);
    u.form.value = kam.aspect;
  }
}

// ---------- Bron av stjärnor ----------
/** En rund, mjuk stjärna att kliva på. */
function stegstjarna(): THREE.BufferGeometry {
  const s = new THREE.Shape(), N = 60, R = (a: number) => 0.68 + 0.32 * (0.5 + 0.5 * cos(5 * a)) ** 1.2;
  for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * PI; s[i ? 'lineTo' : 'moveTo'](sin(a) * R(a) * 0.86, cos(a) * R(a) * 0.86); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.13, bevelSegments: 4, curveSegments: 1, steps: 1 }).translate(0, 0, -0.08).rotateX(-PI / 2);
}
class Stjarnbro {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private k: THREE.InstancedMesh;
  private o = new THREE.Object3D();
  constructor(readonly n: number) {
    const form = stegstjarna(), nr = new Float32Array(n).map((_, i) => i);
    form.setAttribute('nr', new THREE.InstancedBufferAttribute(nr, 1));
    // Ingen dimma: bron syns hela vägen ner till jorden.
    const vert = (kant: number) => `attribute float nr;varying vec3 vN;varying float vY,vNr;void main(){vNr=nr;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position+normal*${kant.toFixed(3)},1.);}`;
    this.m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
      uniforms: { tid: tiden }, vertexShader: vert(0),
      fragmentShader: `uniform float tid;varying vec3 vN;varying float vY,vNr;void main(){float l=smoothstep(-.1,.35,dot(normalize(vN),normalize(vec3(-.4,.8,.45)))),v=.5+.5*sin(vNr*.45-tid*3.2);
gl_FragColor=vec4(mix(${glsl('#f0a92c')},mix(${glsl('#ffe45c')},${glsl('#fffbd8')},v*v*v*.75),l),1.);
#include <colorspace_fragment>
}`,
    }), n);
    this.k = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: vert(0.06), fragmentShader: `varying vec3 vN;varying float vY,vNr;void main(){gl_FragColor=vec4(${glsl('#4a2f25')},1.);
#include <colorspace_fragment>
}` }), n);
    this.k.instanceMatrix = this.m.instanceMatrix;
    this.m.frustumCulled = this.k.frustumCulled = false;
    this.g.add(this.m, this.k);
  }
  /** kurva är bronens väg, fram hur långt stjärnan har ritat den och t sekunder för hela världen. */
  rita(kurva: THREE.CatmullRomCurve3, fram: number, t: number, kam: THREE.Vector3) {
    const { o, n } = this, p = V(), ut = V(), runt = Q();
    let antal = 0;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), nar = (fram - f) * 9;
      if (nar <= 0) break;
      kurva.getPointAt(f, p);
      const s = min(1, nar * 2.2), stud = s < 1 ? 1.25 * s * s * (3 - 2 * s) : 1 + 0.25 * Math.exp(-(nar - 0.45) * 5) * cos((nar - 0.45) * 15);
      o.position.copy(p);
      o.position.y += sin(t * 1.5 - i * 0.55) * 0.07;
      // Ovansidan lutar mot den som tittar, så att det syns att det är stjärnor.
      ut.copy(kam).sub(p).normalize().multiplyScalar(1.5).add(UPP);
      ut.x += sin(t * 1.3 + i * 0.7) * 0.08;
      o.quaternion.setFromUnitVectors(UPP, ut.normalize()).multiply(runt.setFromAxisAngle(UPP, i * 1.1 + sin(t * 0.7 + i) * 0.15));
      o.scale.setScalar(max(0.001, stud) * mellan(0.72, 1.9, f ** 1.3));
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
      antal = i + 1;
    }
    this.m.count = this.k.count = antal;
    this.g.visible = antal > 0;
    this.m.instanceMatrix.needsUpdate = true;
  }
}
/** Ett litet hus av ljusprickar, som en stjärnbild: väggar, tak, skorsten, dörr och ett fönster som lyser. Måtten är i meter runt mitten av golvet. */
const HUSET: { p: [number, number]; f: THREE.Color; s: number }[] = (() => {
  const ut: { p: [number, number]; f: THREE.Color; s: number }[] = [], linje = (a: [number, number], b: [number, number], n: number, f = CITRON, s = 0.25) => { for (let i = 0; i < n; i++) ut.push({ p: [mellan(a[0], b[0], i / n), mellan(a[1], b[1], i / n)], f, s }); };
  linje([-0.95, 0], [-0.95, 0.95], 7), linje([-0.95, 0.95], [-1.2, 0.8], 2), linje([-1.2, 0.8], [0, 1.95], 11), linje([0, 1.95], [1.2, 0.8], 11), linje([1.2, 0.8], [0.95, 0.95], 2), linje([0.95, 0.95], [0.95, 0], 7), linje([0.95, 0], [-0.95, 0], 13);
  linje([0.5, 1.5], [0.5, 2.05], 4), linje([0.5, 2.05], [0.78, 2.05], 2), linje([0.78, 2.05], [0.78, 1.26], 5);
  linje([-0.55, 0.02], [-0.55, 0.72], 5, PERSIKA), linje([-0.55, 0.72], [-0.1, 0.72], 3, PERSIKA), linje([-0.1, 0.72], [-0.1, 0], 5, PERSIKA);
  for (const x of [0.32, 0.5, 0.68]) for (const y of [0.42, 0.6, 0.78]) ut.push({ p: [x, y], f: GULT, s: 0.34 });
  return ut;
})();

// ---------- Allt tillsammans ----------
/** Var varje sak sitter i kassen: plats, storlek och vad som är upp. Paraplyet är för sig, se `rakt`. */
const I_KASSEN = {
  handske: { p: V(-0.26, 0.88, 0.02), s: 0.5, q: Q().setFromUnitVectors(V(sin(PI + 0.5), 0, cos(PI + 0.5)), V(-0.22, 1, 0.12).normalize()) },
  stovel: { p: V(0.21, 0.7, -0.02), s: 0.55, q: Q().setFromEuler(new THREE.Euler(0.06, 0.3, -0.2)) },
  mossa: { p: V(-0.05, 0.8, 0.09), s: 0.5, q: Q().setFromEuler(new THREE.Euler(0.3, 0.2, 0.1)) },
};
type Ikassen = { p: THREE.Vector3; s: number; q: THREE.Quaternion };
/** Paraplyet ligger ner i sin egen form. Här vrids det så att skaftet står i kassen och duken är rakt ovanför, så att den kan segla ner under det. */
function rakt(g: THREE.Object3D): Ikassen {
  const m = new THREE.Matrix4(), p = V(), q = Q();
  for (let n = g; n.children.length === 1; ) (n = n.children[0]).updateMatrix(), m.multiply(n.matrix);
  m.decompose(p, q, V());
  q.invert().premultiply(Q().setFromEuler(new THREE.Euler(0, 0, 0.14)));
  return { p: V(0.02, 1.84, -0.04).sub(p.applyQuaternion(q)), s: 1, q };
}
/** Halsduken knuten om kassen, med två ändar som hänger. */
function knuten() {
  // Den följer kassens rundade sidor hela vägen runt.
  const runt = Array.from({ length: 40 }, (_, i): P3 => { const a = (i / 39) * 2 * PI, k = (abs(sin(a)) ** 3.2 + abs(cos(a)) ** 3.2) ** (-1 / 3.2); return [sin(a) * k * 0.5, 0.64 + 0.05 * sin(a * 2), cos(a) * k * 0.305]; }), del: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) del.push(kantad(ror(runt.slice(i * 3, i * 3 + 4), 0.07, i % 2 ? HUSSE.bla : HUSSE.vit, 6, 10), 0.8));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const v = (y: number): P3 => [s * (0.05 + y * 0.2) + 0.1, 0.62 - y, 0.36 + 0.05 * sin(y * 5)]; del.push(kantad(ror([v(i * 0.12), v(i * 0.12 + 0.06), v(i * 0.12 + 0.125)], 0.07, i % 2 ? HUSSE.vit : HUSSE.bla, 4, 10), 0.8)); }
  return sak(ihop(del), 0.03);
}

export interface Doftvyn { mugg: THREE.Object3D; /** Hur varmt ljuset är, 0 till 1. */ varme: number }
export function doften(m: Man, stjarna: Stjarnvyn, jord: Jorden): Doftvyn {
  const { vy, r, gnistor, stoft } = m, { doften: q } = r, { d } = q, { echo, kada } = r, { form, lock, topp } = byggMugg(), ut: Doftvyn = { mugg: new THREE.Group().add(form), varme: 0 }, golv = golvet(m), morker = new Morker();
  let dunkel = 0;
  form.scale.setScalar(MUGG);
  vy.rot.add(morker.m);
  const [kx, kz] = d.kasse, tingen = SAKERNA.map((namn) => { const g = new THREE.Group(); g.add(FORMER[namn]()); g.visible = false; vy.rot.add(g); return g; }), kassen = tingen[4], knut = knuten(), sitterI: Record<number, Ikassen> = { 0: I_KASSEN.handske, 1: I_KASSEN.stovel, 2: I_KASSEN.mossa, 3: rakt(tingen[3]) };
  kassen.children[0].add(knut);
  knut.rotation.y = -0.35;
  const barn = [0.5, 0.42].map((s, i) => { const b = new Stjarnbarn(s, 40 + i, true); b.g.visible = false; vy.rot.add(b.g); return b; }), tradar = [0, 1].map(() => { const b = new Band(14, 0.8); b.m.visible = false; vy.rot.add(b.m); return b; });
  // Platsen intill den stora, och den plats där nästa sak ska ligga.
  const [lx, lz] = d.ligger[1], intill = new THREE.Mesh(tassmarke('skall', 1.5), malat), har = [new THREE.Mesh(tassmarke('skall', 1.35), malat), new THREE.Mesh(tassmarke('klibb', 1.35), malat)];
  vy.lagg(intill, lx, 0.05, lz + 0.1);
  har.forEach((h) => { vy.lagg(h, d.x, 0.06, d.z); h.visible = false; });
  const platsring = [new Ring(0.98, 'skall', 'klick'), new Ring(0.98, 'klibb', 'klick')], muggring = new Ring(1.3, 'alla', 'klick'), knappar = [new Handlingsknapp('skall', 0.44), new Handlingsknapp('klibb', 0.44)];
  vy.rot.add(...platsring.map((n) => n.g), muggring.g, ...knappar.map((n) => n.g));
  muggring.g.position.set(d.x, 0.075, d.z);
  const lyster = skenet('#ffb45a', 5.4, 0), lu = (lyster.material as THREE.ShaderMaterial).uniforms.styrka;
  lyster.position.set(d.x, 1.1, d.z);
  vy.rot.add(lyster);
  // Doften: ett stråk till var och en, och ett som stiger mot himlen.
  const strak = [0, 1, 2].map((i) => { const b = new Band(44, i === 2 ? 0.7 : 0.95, 0.55); b.m.visible = false; vy.rot.add(b.m); return b; });
  const bla = new Ljusringar(8), gula = new Ljusringar(16, ['#e08a10', '#ffc94a', '#fffbe6']), bro = new Stjarnbro(48);
  vy.rot.add(bla.m, gula.m, bro.g);
  bro.g.visible = false;
  const jamn = new Jamn(r, () => [...q.svavar]), a = V(), b = V(), c = V(), w2 = V(), tryckt = V(1.35, 1.35, 1.35), w = Q(), fran = tingen.map(() => ({ q: Q(), s: 1 })), nosar = [V(), V()], stad = V();
  const farger = [BLATT, GULT] as const, tur = (n: number) => (n % 2 ? kada : echo), smuts = '#c9ccde';
  let forr = q.lage, sitt = 0, tass = 0, lockar = 0, klarTid = 0, lagt = q.lagd.map((n) => n >= 0), puls = 0, landat = false, lyft = 0, brolang = 0;
  const nosande = [0, 0], knapphojd = [2.35, 2.35], tassvaxt = [0, 0], ylplats = [0, 1].map(() => Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, v: 0 })));
  /** Där saken sitter i kassen just nu. */
  const iKassen = (n: number) => {
    const k = sitterI[n];
    if (!k) return null;
    return { p: a.copy(k.p).multiply(kassen.scale).applyQuaternion(kassen.quaternion).add(kassen.position).clone(), q: kassen.quaternion.clone().multiply(k.q), s: k.s * min(1, kassen.scale.x) };
  };
  m.efter.push(({ hundar, kam }, t, dt) => {
    const h = r.v.hundar, { lage, nr, ur, lagd } = q, nara = min(...h.map((n) => abs(n.z - d.z))) < 44, klar = r.v.klar, borjat = lage !== 'fore', saker = lage === 'saker' || lage === 'mugg' || lage === 'doft';
    klarTid = klar ? klarTid + dt : 0;
    if (lage !== forr) {
      // Det första ylet: nosen mot himlen, och ringar av ljus som ingen svarar på.
      if (lage === 'tyst') hundar.forEach((n) => n.yla());
      if (lage === 'doft') puls = 1, gnistor.skur([d.x, 1.7, d.z], 46, 3.4, 0.36, PERSIKA, 2.2);
      if (lage === 'fore') lagt = lagt.map(() => false), (landat = false);
      forr = lage;
    }
    puls = max(0, puls - dt * 0.7);
    const ledsen = lage === 'tyst' ? mjuk((q.t - 1.7) / 1.2) : lage === 'ledsen' ? 1 : lage === 'trost' ? 1 - mjuk(q.tass / 1.6) : 0, antal = lagd.filter((n) => n >= 0).length;
    dunkel = mot(dunkel, ledsen, dt, 2.6);
    morker.rita(dunkel * 0.8, a.set((h[0].x + h[1].x) / 2, 0.6, (h[0].z + h[1].z) / 2), kam);
    ut.varme = mot(ut.varme, lage === 'doft' ? 1 : saker ? 0.1 + antal * 0.07 : 0, dt, 1.8);
    if (!nara) {
      for (const n of [...tingen, ...barn.map((x) => x.g), ...tradar.map((x) => x.m), ...strak.map((x) => x.m), ...platsring.map((x) => x.g), muggring.g, ...har, intill, lyster]) n.visible = false;
      return;
    }

    // ---- Ställningarna ----
    const stor = hundar[kada], liten = hundar[echo], framme = lage === 'trost' && hypot(h[echo].x - lx, h[echo].z - lz) < 0.12;
    sitt = mot(sitt, framme && q.tass < I.trost - 0.55 ? 1 : 0, dt, 8);
    tass = mot(tass, lage === 'trost' && q.tass >= 0 && q.tass < I.trost - 0.75 ? 1 : 0, dt, 9);
    lyft = lage === 'trost' && q.tass >= 0 ? sin(klam(q.tass / 0.42) * PI) * 0.16 : 0;
    if (q.ligger > 0.01) {
      const sorg = lage === 'trost' && q.tass > 0.5 ? 1 - mjuk((q.tass - 0.5) / 0.7) : 1, suck = q.suck < 1.2 ? sin((q.suck / 1.2) * PI) : 0, mott = mjuk((q.tass - 0.5) / 0.5);
      // Hakan vilar på tassarna. När tassen kommer lyfter den blicken mot vännen.
      stor.hallning = { ...stor.hallning, ligger: mjuk(q.ligger), titta: { sida: lage === 'trost' ? -0.85 * mott : 0.12 * sin(t * 0.4), upp: -0.5 * sorg - 0.1 * suck + 0.12 * mott }, nosar: 0 };
      stor.f.ogon.scale.y *= 1 - 0.45 * sorg * mjuk(q.ligger);
      stor.f.kropp.scale.y = 1 + 0.02 * sin(t * 1.5) + 0.07 * suck;
      if (q.suck < dt * 1.5) stoft.puff(a.set(h[kada].x - 0.5, 0.18, h[kada].z + 0.95), [-0.7, 0.3, 1], 0.26, 1.6, smuts);
    } else stor.f.kropp.scale.y = 1;
    sitter(liten, sitt);
    tassPa(liten, stor, tass, lyft);
    // De nosar på muggen i början och när locket har öppnats. Däremellan lyfter de nosen mjukt.
    hundar.forEach((n, i) => {
      const lugn = hypot(h[i].vx, h[i].vz) < 0.1 && h[i].paMarken;
      nosande[i] = mot(nosande[i], lugn && (borjat ? lage === 'doft' && !klar : n.nosar) ? 1 : 0, dt, 6);
      if (borjat) n.hallning = { ...n.hallning, nosar: nosande[i] * (0.75 + (lage === 'doft' ? 0.2 * sin(q.t * 1.3 + i * 2) * mjuk(q.t) : 0)) };
    });
    if (sitt > 0.05) liten.hallning = { ...liten.hallning, titta: { sida: 0.55 * sitt, upp: -0.12 } };
    if (klarTid > 2.6) hundar.forEach((n, i) => { const e = h[i], v = atan2(-26 - e.x, -60) - e.vinkel; n.hallning = { ...n.hallning, titta: { sida: atan2(sin(v), cos(v)), upp: 0.32 } }; });
    // Platsen intill den stora andas mjukt tills någon ställer sig där.
    lockar = mot(lockar, lage === 'ledsen' ? 1 : 0, dt, 5);
    intill.visible = lockar > 0.02;
    intill.scale.setScalar(max(0.01, lockar) * (1 + 0.07 * sin(t * 3.4)));

    // ---- Ylet syns ----
    const ylT = lage === 'tyst' ? q.t : klar ? klarTid : 9;
    if (ylT < 4.6) h.forEach((e, i) => {
      for (let k = 0; k < 4; k++) {
        const n = ylT - 0.3 - k * 0.42, liv = klar ? 2.4 : 2.7, p = ylplats[i][k];
        // Ringen fortsätter rakt fram även när hunden vänder sig.
        if (n <= 0) Object.assign(p, { x: e.x, y: e.y, z: e.z, v: e.vinkel });
        if (n <= 0 || n > liv) continue;
        const f = n / liv, l = i === echo ? 0.75 : 1.1;
        (i === echo ? bla : gula).lagg(a.set(p.x + sin(p.v) * (0.45 + n * 0.5), p.y + l + n * (klar ? 2.7 : 2.1), p.z + cos(p.v) * (0.45 + n * 0.5)), b.set(sin(p.v) * 0.22, 1, cos(p.v) * 0.22).normalize(), 0.24 + n * 0.36, (1 - f) ** 1.4 * 0.95);
      }
    });
    // Svaret kommer från jorden: gyllene ringar som blir mindre ju närmare de är.
    jord.g.updateWorldMatrix(true, false);
    stad.copy(Jorden.STAD).multiplyScalar(jord.r).applyMatrix4(jord.g.matrixWorld);
    if (klar && klarTid > 1.5 && klarTid < 5) for (let k = 0; k < 4; k++) {
      const n = (klarTid - 1.5 - k * 0.32) / 1.5;
      if (n <= 0 || n >= 1) continue;
      a.set(d.x, 1.6, d.z + 1.2).lerp(b.copy(stad).sub(a).normalize().multiplyScalar(34).add(a), (1 - n) ** 1.15);
      gula.lagg(a, c.copy(b).sub(V(d.x, 1.6, d.z)).normalize(), 0.5 + (1 - n) * 2.4, mjuk(n * 5) * (1 - mjuk((n - 0.82) / 0.18)));
      gnistor.lagg(a.x, a.y, a.z, 1.1, PERSIKA, 0.8 * sin(n * PI));
    }
    bla.klart();
    gula.klart();

    // ---- Kassen seglar ner under paraplyet, med ett stjärnbarn på var sida ----
    const flygTid = lage === 'trost' ? klam((q.tass - 0.35) / (I.trost - 0.55)) : saker ? 1 : 0, uppe = 1 - flygTid, kasseMed = lage === 'trost' ? q.tass > 0.35 : saker;
    kassen.visible = kasseMed;
    if (nr <= 4 && lagd[4] < 0 && !(lage === 'saker' && nr === 4)) {
      const sv = sin(t * 1.7) * uppe;
      kassen.position.set(kx + 9 * uppe ** 1.25 + sin(uppe * 5) * 1.1 * uppe, 9.5 * uppe ** 1.35, kz - 8 * uppe ** 1.2);
      kassen.quaternion.setFromEuler(new THREE.Euler(0.12 * sv, sin(uppe * 4) * 0.7, 0.2 * sv + 0.12 * uppe));
      const duns = lage === 'saker' && nr === 0 ? max(0, 1 - q.t / 0.45) : 0, plopp = lage === 'saker' && ur < 0.42 ? sin((ur / 0.42) * PI) : 0, tryck = 0.16 * sin(duns * PI) - 0.13 * plopp;
      kassen.scale.set(1 + tryck * 0.6, 1 - tryck, 1 + tryck * 0.6);
    }
    if (saker && !landat) {
      landat = true;
      for (let i = 0; i < 9; i++) { const v = (i / 9) * 2 * PI; stoft.puff(a.set(kx + cos(v) * 0.6, 0.15, kz + sin(v) * 0.5), [cos(v) * 1.5, 0.45, sin(v) * 1.3], 0.3, 2.2, smuts); }
    }
    barn.forEach((n, i) => {
      n.g.visible = kasseMed;
      tradar[i].m.visible = kasseMed && lage === 'trost';
      if (!kasseMed) return;
      const s = i ? 1 : -1, slappt = saker ? mjuk(q.lage === 'saker' && nr === 0 ? q.t / 1.2 : 1) : 0, v = t * 0.7 + i * PI;
      b.set(kassen.position.x + s * 1.35, kassen.position.y + 2.05 + 0.1 * sin(t * 2 + i), kassen.position.z + 0.1);
      // När sakerna läggs ut svävar de ovanför och tittar på, och följer den sak som är på väg.
      c.set(d.x + sin(v) * 3.9, 3.1 + 0.3 * sin(t * 1.2 + i * 2), d.z - 1.6 + cos(v) * 1.1);
      // När visslingen svarar glider de ut åt var sin sida och ger plats.
      if (klar) c.lerp(w2.set(d.x + s * 4.7, 2.1 + 0.3 * sin(t * 1.6 + i * 2), d.z + 0.4), mjuk(klarTid / 1.5));
      if (n.g.userData.ny !== true) n.g.position.copy(b), (n.g.userData.ny = true);
      n.g.position.lerp(b.lerp(c, slappt), lage === 'trost' ? 1 : min(1, dt * 4));
      n.g.rotation.set(0, klam(-n.g.position.x * 0.12, -0.6, 0.6), sin(t * 2 + i) * 0.13 - s * 0.1 * (1 - slappt));
      n.rita(t, dt, true);
      if (tradar[i].m.visible) {
        const topp = a.set(s * 0.86, 1.86 + s * 0.12, -0.04).applyQuaternion(kassen.quaternion).add(kassen.position), mitt = topp.clone().lerp(n.g.position, 0.5).add(V(0, -0.12, 0));
        tradar[i].satt(kurvan([n.g.position.clone(), mitt, topp.clone()], 14), () => 0.075, () => [CITRON, 0.9], kam.position);
        gnistor.skicka([n.g.position.x, n.g.position.y - 0.3, n.g.position.z], [0, -0.3, 0], 0.24, CITRON, 1);
      }
    });
    if (!kasseMed) barn.forEach((n) => (n.g.userData.ny = false));

    // ---- Sakerna ----
    const svavar = jamn.lage(vy.andel) as P3;
    // Knuten på kassen lossnar, och halsduken växer ur den.
    const lossar = !saker ? 0 : nr > 5 || lagd[5] >= 0 ? 1 : nr === 5 ? mjuk(ur / 0.3) : 0;
    knut.visible = lossar < 1;
    knut.scale.setScalar(1 - 0.85 * lossar);
    tingen.forEach((g, n) => {
      const la = lagd[n], nu = lage === 'saker' && nr === n, [px, pz] = q.plats(n), egen = farger[n % 2];
      if (n !== 4) g.visible = kasseMed && (n < 4 || la >= 0 || (nu && ur > 0));
      if (la >= 0) {
        const f = klam(la / I.lagg), e = mjuk(f), stud = la > I.lagg ? Math.exp(-(la - I.lagg) * 7) * sin((la - I.lagg) * 24) * 0.16 : 0;
        a.set(...q.franPlats[n]);
        g.position.set(mellan(a.x, px, e), mellan(a.y - 0.45, 0, e) + sin(f * PI) * 0.4, mellan(a.z, pz, e));
        g.quaternion.copy(fran[n].q).slerp(w.identity(), e);
        g.scale.set(1 + stud * 0.6, 1 - stud, 1 + stud * 0.6);
        if (la > I.lagg && !lagt[n]) {
          lagt[n] = true;
          gnistor.skur([px, 0.5, pz], 22, 2.6, 0.32, egen, 1.7);
          for (let i = 0; i < 7; i++) { const v = (i / 7) * 2 * PI + n; stoft.puff(a.set(px + cos(v) * 0.6, 0.1, pz + sin(v) * 0.6), [cos(v) * 1.1, 0.3, sin(v) * 1.1], 0.2, 1.8, smuts); }
        }
        return;
      }
      if (nu && ur > 0) {
        // Upp ur kassen, växer till sin riktiga storlek och svävar till den vars tur det är.
        const hem = n === 4 ? null : iKassen(n), f = mjuk(ur / 0.95), vagg = w.setFromEuler(new THREE.Euler(0.1 * sin(t * 1.6), 0.35 * sin(t * 0.8), 0.13 * sin(t * 1.9))), s0 = hem?.s ?? (n === 5 ? 0.62 : 1);
        a.set(svavar[0], svavar[1] - 0.45, svavar[2]);
        if (hem) g.position.copy(hem.p).lerp(a, f), g.quaternion.copy(hem.q).slerp(vagg, f);
        else if (n === 4) g.position.set(kx, 0, kz).lerp(a, f), g.quaternion.identity().slerp(vagg, f), g.scale.setScalar(1);
        else b.set(0, 0.55 * kassen.scale.y, 0.1).applyQuaternion(kassen.quaternion).add(kassen.position), g.position.copy(b).lerp(a, f), g.quaternion.copy(vagg);
        g.position.y += sin(f * PI) * 0.5;
        if (n !== 4) g.scale.setScalar(mellan(s0, 1, f) * (n === 5 ? mellan(0.2, 1, lossar) : 1));
        fran[n].q.copy(g.quaternion);
        if (Math.random() < dt * 26) gnistor.skicka([g.position.x + (Math.random() - 0.5) * 0.9, g.position.y + Math.random() * 0.8, g.position.z + 0.2], [0, -0.35, 0.1], 0.24, Math.random() > 0.4 ? egen : VITT, 1.3);
        return;
      }
      const hem = n < 4 && kasseMed ? iKassen(n) : null;
      if (hem) g.position.copy(hem.p), g.quaternion.copy(hem.q), g.scale.setScalar(hem.s);
    });

    // ---- Ringen, platserna och knapparna ----
    golv.styrka.value = mot(golv.styrka.value, saker ? 1 : lage === 'trost' && q.tass > 1.4 ? 0.6 : 0, dt, 3);
    golv.varm.value = ut.varme;
    lagd.forEach((n, i) => (golv.tand.value[i] = mot(golv.tand.value[i], n > I.lagg * 0.9 ? 1 : 0, dt, 5)));
    golv.mugg.value.set(mot(golv.mugg.value.x, +q.mugg[echo], dt, 6), mot(golv.mugg.value.y, +q.mugg[kada], dt, 6));
    const vem = tur(nr), [nx, nz] = nr < 6 ? q.plats(nr) : [0, 0], redo = lage === 'saker' && ur > I.ur * 0.55, vid = redo && hypot(h[vem].x - nx, h[vem].z - nz) < 1.9;
    platsring.forEach((n, i) => {
      const min_ = lage === 'saker' && (i ? kada : echo) === vem;
      if (min_) n.g.position.set(nx, 0.08, nz), har[i].position.set(nx, 0.07, nz);
      tassvaxt[i] = mot(tassvaxt[i], min_ ? 1 : 0, dt, 11);
      har[i].visible = tassvaxt[i] > 0.02;
      har[i].scale.setScalar(max(0.01, tassvaxt[i]));
      n.rita(t, dt, { visa: min_ && redo, nara: vid });
      const tryck = (min_ && vid) || (lage === 'mugg' && !q.mugg[i ? kada : echo] && hypot(h[i ? kada : echo].x - d.x, h[i ? kada : echo].z - d.z) < 3.3), e = h[i ? kada : echo], hog = r.v.typer[i ? kada : echo].kropp.hojd;
      knapphojd[i] = mot(knapphojd[i], lage === 'mugg' ? 0.95 : 2.35, dt, 9);
      knappar[i].g.position.set(e.x, e.y + hog + knapphojd[i], e.z);
      knappar[i].rita(t, dt, tryck);
    });
    muggring.rita(t, dt, { visa: lage === 'mugg', nara: true, fyllt: [+q.mugg[echo], +q.mugg[kada]] });

    // ---- Muggen ----
    // Den trycks ihop i takt med ringarna. Takten växer fram och klingar av mjukt.
    const hel = ut.mugg.parent!.scale;
    hel.copy(tryckt.lerp(hel, 1 - Math.exp(-dt * 13)));
    const lyfter = q.mugg.filter(Boolean).length, oppen = lage === 'doft' ? 1 + 0.16 * Math.exp(-q.t * 4) * cos(q.t * 13) : lyfter ? 0.13 + 0.03 * sin(t * 17) : 0;
    lock.rotation.x = mot(lock.rotation.x, -1.95 * oppen, dt, lage === 'doft' ? 16 : 9);
    lu.value = mot(lu.value, lage === 'doft' ? 0.62 + 0.05 * sin(t * 2) + puls * 0.4 : saker ? 0.12 + antal * 0.035 : r.v.sakHittad ? 0.1 : 0.3 + 0.08 * sin(t * 2.2), dt, 3);
    if (borjat || r.v.sakHittad) m.lampa.vid([d.x, 1.9, d.z + 0.4], ut.varme * 0.95);
    else m.lampa.vid([d.x, 1.6, d.z + 0.6], 0.28);
    const mun = c.set(d.x, topp * SKALA + 0.05, d.z).clone(), doftT = lage === 'doft' ? q.t : 0;
    if (lyfter && Math.random() < dt * (lage === 'doft' ? 20 : 7)) gnistor.skicka([mun.x + (Math.random() - 0.5) * 0.7, mun.y, mun.z], [(Math.random() - 0.5) * 0.7, 1.3, (Math.random() - 0.5) * 0.5], 0.3, Math.random() > 0.5 ? PERSIKA : VARMT, 1.9);
    strak.forEach((n, i) => {
      n.m.visible = doftT > 0.1 && klarTid < 4.5;
      if (!n.m.visible) return;
      const vaxer = mjuk((doftT - 0.15 - i * 0.12) / 1.7), bort = 1 - mjuk((klarTid - 2.6) / 1.8), sv = t * 0.9 + i * 2;
      let vag: THREE.Vector3[];
      if (i < 2) {
        // Runt nosen och upp över huvudet.
        const x = hundar[i], s = i ? 1 : -1;
        x.f.g.updateWorldMatrix(true, true);
        nosar[i].lerp(x.f.huvud.localToWorld(b.set(0, -0.1, 0.75)), doftT < 0.3 ? 1 : min(1, dt * 6));
        const p = nosar[i], ner = V(0, 0, 0).subVectors(p, mun).setY(0).normalize(), tv = V(ner.z, 0, -ner.x);
        const k = (fr: number, si: number, y: number) => p.clone().addScaledVector(ner, fr).addScaledVector(tv, si * s).add(V(0, y, 0));
        vag = [mun.clone(), mun.clone().add(V(s * 0.12, 0.65 + 0.08 * sin(sv), 0.05)), mun.clone().lerp(p, 0.5).add(V(0, 0.75 + 0.1 * sin(sv * 1.3), 0)), k(-0.2, 0.1, 0.1 + 0.05 * sin(sv * 1.7)), k(0.25, 0.46, 0.06), k(0.85, 0.3, 0.42 + 0.06 * sin(sv)), k(0.75, -0.42, 0.78), k(0.1, -0.35, 1.12 + 0.08 * sin(sv)), k(0.3, 0.2, 1.75 + 0.1 * sin(sv * 1.2))];
      } else vag = Array.from({ length: 7 }, (_, k) => { const f = k / 6, v = f * 5.5 - t * 0.6; return mun.clone().add(V(sin(v) * 0.42 * f + sin(sv + f * 3) * 0.12, f * 2.3, cos(v) * 0.3 * f)); });
      n.satt(kurvan(vag, 44), (f) => (i === 2 ? 0.22 + 0.3 * f : 0.15 + 0.1 * sin(f * PI)) * (0.85 + 0.15 * sin(f * 17 - t * 3)), (f) => [a2(f, i), mjuk((vaxer * 1.08 - f) / 0.08) * mjuk(f / 0.05) * (1 - mjuk((f - 0.72) / 0.28)) * 0.8 * bort], kam.position);
    });
    // Glittret ur muggen lägger sig som en stjärnbild: ett litet hus där det lyser.
    if (doftT > 0.6 && klarTid < 5) HUSET.forEach(({ p: [x, y], f, s }, i) => {
      const n = mjuk((doftT - 0.7 - i * 0.011) / 1.25), iv = mjuk((klarTid - 2.4 - i * 0.012) / 1.8), hx = d.x + x * 1.3, hy = 3.1 + y * 1.3 + 0.06 * sin(t * 1.3), hz = d.z - 1.2;
      if (n <= 0 || iv >= 1) return;
      a.set(mellan(mun.x + sin(n * 7 + i) * 0.5 * (1 - n), hx, n), mellan(mun.y, hy, n), mellan(mun.z, hz, n));
      if (iv) a.lerp(b.copy(stad).sub(a).normalize().multiplyScalar(26).add(a), iv * iv);
      gnistor.lagg(a.x, a.y, a.z, s * 1.3 * (1 - iv * 0.4), f, n * (1 - iv) * (0.82 + 0.18 * sin(t * 3 + i * 0.7)));
    });
    if (lage === 'doft' && !klar) for (const [n, la] of lagd.entries()) if (la > 0 && Math.random() < dt * 3) { const [x, z] = q.plats(n); gnistor.skicka([x, 0.7, z], [(d.x - x) * 0.5, 0.9, (d.z - z) * 0.5], 0.28, n % 2 ? GULT : BLATT, 2.2); }

    // ---- Stjärnan kommer tillbaka och ritar bron ----
    jord.stad.value = mot(jord.stad.value, klarTid > 1.2 ? 1.25 : 0.25, dt, 1.5);
    if (!klar) return void ((stjarna.styr = null), (bro.g.visible = false));
    const [ix, iy, iz] = r.d.stjarna.himmel, start = V(d.x + 6.4, 0.5, d.z - 10.9), kurva = new THREE.CatmullRomCurve3([start, V(8.6, 2.6, d.z - 19), V(6, 7.4, d.z - 37), V(-6, 14.6, d.z - 65), V(-23, 18, d.z - 98), stad.clone()], false, 'centripetal');
    const ner = mjuk((klarTid - 0.7) / 1.6), dit = mjuk((klarTid - 2.5) / 0.8), ritar = klam((klarTid - 3.3) / 4.4), fram = ritar * ritar * (1.7 - 0.7 * ritar);
    a.set(ix, iy, iz).lerp(b.set(d.x - 0.4, 4.7 + 0.15 * sin(t * 2), d.z - 6.4), ner);
    a.x += sin(ner * PI) * 3.4;
    a.lerp(b.copy(start).add(V(0, 1.7, 0)), dit);
    if (ritar > 0) kurva.getPointAt(min(1, fram), a), (a.y += 1.7 * (1 - fram));
    if (klarTid > 0.7) stjarna.styr = { p: [a.x, a.y, a.z], vand: mellan(0.12 * sin(t * 1.4), -0.5, mjuk(ritar * 6)), min: klarTid < 3 && klarTid > 1.9 ? 'gapar' : 'glad', humor: { vinkar: mellan(1, 0.5, mjuk((klarTid - 2.9) / 0.6)), strack: 0.35 + 0.35 * sin(t * 7) * (1 - dit) }, blick: [0, -0.06], svans: 1 };
    bro.rita(kurva, fram, t, kam.position);
    // Var tredje stjärna klingar till när den tänds.
    const ny = Math.floor((fram * bro.n) / 3);
    if (ny > brolang && ny <= brolang + 2) brostjarna(brolang);
    brolang = ny;
    if (ritar > 0 && ritar < 1 && tick(t, dt)) for (let i = 0; i < 2; i++) gnistor.skicka([a.x + (Math.random() - 0.5), a.y - 1.4, a.z], [(Math.random() - 0.5) * 1.5, -0.6, 1], 0.4, i ? CITRON : VITT, 1.8);
  });
  const blandad = new THREE.Color(), a2 = (f: number, i: number) => blandad.copy(VARMT).lerp(i === 1 ? PERSIKA : ROSA, 0.5 + 0.5 * sin(f * 6 + i)).lerp(PERSIKA, f * 0.6);
  return ut;
}
