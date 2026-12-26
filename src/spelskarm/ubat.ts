import * as THREE from 'three';
import { boll, BRUS, cyl, farga, kantad, pa, prick, ring, ror, sak, svarv, tiden } from './former';
import { ihav, samman } from './havsfarg';

/**
 * Ubåten: gul och rund som en leksak, fem meter lång, med två glaskupoler i rad, periskop, propeller och en lampa som åker på en räls runt hela båten.
 * Nosen pekar åt +z och mitten ligger i origo. Den lilla sitter i den främre kupolen. Formen vet inget om reglerna, så den går att använda i vilken scen som helst.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const GUL = '#ffc933', ORANGE = '#e0701c', MORK = '#143a52', KRAM = '#fff2cc';
/** Kupolernas mitt och radie: den lillas först. */
export const KUPOL = [{ y: 0.72, z: 1.12, r: 0.66 }, { y: 0.78, z: -0.52, r: 0.86 }] as const;
/** Rälsen som lampan åker på: halva längden, halva höjden och hur högt mitten sitter. */
const RALS = { l: 2.72, h: 1.46, y: 0.22 };
/** Skrovets radie z meter framför mitten. */
const radie = (z: number) => { const q = z > 0.2 ? (z - 0.2) / 2.24 : (0.2 - z) / 2.7; return z > 0.2 ? Math.max(0, 1 - q ** 2.5) ** 0.56 : Math.max(0.03, 1 - q ** 1.8) ** 0.85; };

const glas = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: `varying vec3 vN,vV;void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
vec3 f=mix(vec3(.7,.93,1.),vec3(1.),smoothstep(.55,.85,k));float a=.08+.2*smoothstep(.35,.7,k)+.5*smoothstep(.62,.8,k),linje=smoothstep(.88,.92,k);f=mix(f,vec3(.03,.06,.09),linje);a=mix(a,.85,linje);
vec2 q=(n.xy-vec2(-.42,.5))*mat2(.72,.69,-.69,.72);float g=1.-smoothstep(.8,1.,length(q/vec2(.13,.34))),h=1.-smoothstep(.7,1.,length((n.xy-vec2(-.1,.76))/vec2(.1,.05)));
f=mix(f,vec3(1.),max(g,h));a=max(a,max(g,h)*.9);gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
});
/** Ljuskäglan från lampan: en mjuk solfjäder med strimmor och damm i. */
const KAGLA = { langd: 9.5, halv: 0.3 };
const ljuset = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tid: tiden, styrka: { value: 1 }, tak: { value: 1e3 } },
  // Under vattnet tonar ljuset ut strax före ytan, `tak`, så att det aldrig slutar i ett rakt streck.
  vertexShader: 'uniform float tak;varying vec2 vU;varying float vT;void main(){vU=uv;vT=tak-(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float tid,styrka;varying vec2 vU;varying float vT;void main(){float r=vU.x,k=abs(vU.y*2.-1.);
float a=(1.-smoothstep(.45,1.,k))*pow(1.-r,1.15)*(.8+.35*n3(vec3(vU.y*9.,tid*.3,2.)))+pow(n3(vec3(r*26.-tid*.5,vU.y*17.,tid*.25)),7.)*.9*(1.-k)*(1.-r);
gl_FragColor=vec4(vec3(1.,.93,.62)*a*.62*styrka*smoothstep(0.,.05,r)*smoothstep(.1,3.2,vT),1.);
#include <colorspace_fragment>
}`,
});
const solfjader = () => {
  const n = 14, p: number[] = [], uv: number[] = [], i: number[] = [];
  for (let a = 0; a <= n; a++) for (const r of [0, 1]) { const v = (a / n - 0.5) * 2 * KAGLA.halv, l = 0.12 + r * KAGLA.langd; p.push(cos(v) * l, sin(v) * l + (a / n - 0.5) * 0.36 * (1 - r), 0); uv.push(r, a / n); }
  for (let a = 0; a < n; a++) i.push(a * 2, a * 2 + 1, a * 2 + 2, a * 2 + 2, a * 2 + 1, a * 2 + 3);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(i);
};

function skrov(): G {
  const rad: [number, number][] = Array.from({ length: 33 }, (_, i) => { const z = -2.42 + (4.86 * i) / 32; return [i && i < 32 ? radie(z) : 0, z]; }), c = new THREE.Color();
  const sida = (z: number, s: number, upp: number): [THREE.Vector3, THREE.Vector3] => { const r = radie(z), n = new THREE.Vector3(s * cos(upp), sin(upp), 0); return [new THREE.Vector3(n.x * r, n.y * r * 0.94, z), n]; };
  const delar: G[] = [
    // Efter vridningen blir svarvens z till minus y: magen är orange, med en ljus rand mot det gula.
    svarv(rad, (_x, z, d) => { const y = -d, v = y + 0.3 + sin(z * 2.2) * 0.05; return c.set(v < -0.05 ? ORANGE : v < 0.04 ? KRAM : GUL); }, 34).rotateX(P / 2).scale(1, 0.94, 1),
    pa(ring(radie(1.98) + 0.02, 0.085, ORANGE), 0, 0, 1.98, [0, 0, 0], [1, 0.94, 1.2]), pa(ring(radie(-1.6) + 0.02, 0.075, ORANGE), 0, 0, -1.6, [0, 0, 0], [1, 0.94, 1.2]),
    ...KUPOL.flatMap((k) => [pa(ring(k.r + 0.03, 0.1, ORANGE), 0, k.y - 0.02, k.z, [P / 2, 0, 0], [1, 1, 1.15]), pa(ring(k.r + 0.05, 0.045, KRAM), 0, k.y - 0.14, k.z, [P / 2, 0, 0])]),
    // Runda fönster med mässing om, tre på varje sida.
    ...[-1, 1].flatMap((s) => [1.28, 0.32, -0.66].flatMap((z) => { const [p, n] = sida(z, s, 0.02), vrid = Math.atan2(n.x, 0.0001) + s * (z > 1 ? -0.28 : z < 0 ? 0.12 : 0); return [pa(ring(0.24, 0.065, '#ffe08a'), p.x, p.y, p.z, [0, vrid, 0]), kantad(pa(boll(0.23, MORK, 12), p.x - s * 0.03, p.y, p.z, [0, vrid, 0], [1, 1, 0.3]), 0), kantad(pa(boll(0.055, '#e6fbff', 7), p.x + s * 0.04, p.y + 0.09, p.z + 0.08, [0, vrid, 0], [1, 1, 0.4]), 0)]; })),
    // Nitar längs två skarvar.
    ...[0.82, -1.22].flatMap((z) => [-1, 1].flatMap((s) => [-0.72, -0.4, 0.42, 0.75].map((a) => { const [p, n] = sida(z, s, a); return kantad(prick(p, n, 0.045, KRAM, 6), 0); }))),
    // Stjärtfenorna: fyra runda blad.
    ...[0, 1, 2, 3].map((i) => pa(farga(new THREE.SphereGeometry(0.5, 12, 8).scale(0.11, 1, 0.62).translate(0, 0.52, 0), (_x, y) => c.set(y > 0.78 ? KRAM : ORANGE)), 0, 0, -2.02, [0, 0, (i * P) / 2 + P / 4])),
  ];
  // Rälsen, med fyra fästen in till skrovet.
  const p = (a: number): P3 => [0, RALS.y + sin(a) * RALS.h, cos(a) * RALS.l], n = 40;
  delar.push(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n }, (_, i) => new THREE.Vector3(...p((i / n) * 2 * P))), true), 72, 0.045, 7, true), '#d98f1f'));
  for (const [a, y, z] of [[0, 0, 2.2], [P, 0, -2.2], [-1.2, -0.7, 0.9], [-1.95, -0.7, -0.9]] as const) delar.push(ror([p(a), [0, (p(a)[1] + y) / 2, (p(a)[2] + z) / 2], [0, y, z]], 0.05, '#d98f1f', 3, 6));
  return samman(delar);
}
/** Hur ubåten har det just nu. */
export interface Ubatslage {
  /** Fart framåt i meter per sekund, och hur mycket nosen pekar uppåt. */
  fart: number;
  lutning: number;
  /** Lampans riktning i världen: 0 är åt höger och plus är uppåt. null är släckt. */
  lampa: number | null; styrka?: number;
  /** Hur öppna kupolerna är, den lillas först. */
  oppen: readonly [number, number];
}
export class Ubatsform {
  readonly g = new THREE.Group();
  /** Allt som lutar med båten. */
  readonly kropp = new THREE.Group();
  readonly kagla = new THREE.Mesh(solfjader(), ljuset());
  /** Var ljuset kommer ifrån, i världen. */
  readonly ljus = new THREE.Vector3();
  private propeller: THREE.Group;
  private periskop: THREE.Group;
  private fenor: THREE.Group[];
  private kupoler: THREE.Group[];
  private lykta: THREE.Group;
  private snurr = 0;
  private plats = 0;
  /** Åt vilket håll lampan pekar. Är den släckt vrider den sig hem i lugn takt. */
  private riktad = 0;
  private tand = 0;

  /** kla gör föremålen klara för världen de ska vara i. Under vattnet får de ljusnätet. tom är en lykta utan ljus: ett mörkt hål bakom glas, där pärlorna får plats. */
  constructor(private rot: THREE.Object3D, kla: (g: THREE.Group, bredd: number) => THREE.Group = ihav, tom = false) {
    const c = new THREE.Color(), del = (g: G, x: number, y: number, z: number, bredd = 0.035) => { const h = new THREE.Group(); h.add(kla(sak(g, bredd) as THREE.Group, bredd)); h.position.set(x, y, z); this.kropp.add(h); return h; };
    this.kropp.add(kla(sak(skrov(), 0.045) as THREE.Group, 0.045));
    this.propeller = del(samman([boll(0.17, KRAM, 12), pa(cyl(0.12, 0.2, 0.3, ORANGE, 12), 0, 0, 0.16, [P / 2, 0, 0]), ...[0, 1, 2].map((i) => pa(farga(new THREE.SphereGeometry(0.5, 11, 7).scale(0.34, 0.78, 0.09).translate(0, 0.46, 0).rotateY(0.6), (_x, y) => c.set(y > 0.62 ? KRAM : ORANGE)), 0, 0, 0, [0, 0, (i * 2 * P) / 3]))]), 0, 0, -2.56);
    this.periskop = del(samman([ror([[0, -0.3, 0], [0, 0.35, 0], [0, 0.62, 0.03], [0, 0.74, 0.18], [0, 0.75, 0.34]], 0.085, ORANGE, 14, 9), pa(ring(0.12, 0.045, KRAM), 0, 0.75, 0.36), kantad(pa(boll(0.11, '#bff2ff', 10), 0, 0.75, 0.36, [0, 0, 0], [1, 1, 0.4]), 0), pa(ring(0.13, 0.04, KRAM), 0, 0.02, 0, [P / 2, 0, 0])]), 0, 0.82, -1.42);
    this.fenor = [-1, 1].map((s) => del(pa(farga(new THREE.SphereGeometry(0.5, 12, 8).scale(1, 0.13, 0.62), (x) => c.set(x * s > 0.3 ? KRAM : ORANGE)), s * 0.36, 0, 0), s * 0.86, -0.34, 0.72));
    // Kupolerna fälls bakåt runt ringens bakkant.
    this.kupoler = KUPOL.map((k) => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(k.r, 34, 20, 0, 2 * P, 0, P * 0.56), glas); m.position.set(0, 0, k.r); m.renderOrder = 6; h.add(m); h.position.set(0, k.y, k.z - k.r); this.kropp.add(h); return h; });
    // Lampan: en hink av mässing med varmt glas, på en liten vagn som håller i rälsen.
    this.lykta = new THREE.Group();
    this.lykta.add(kla(sak(samman([
      pa(svarv([[0, -0.26], [0.13, -0.25], [0.2, -0.12], [0.29, 0.16], [0.31, 0.24]], (_x, y) => c.set(y > 0.12 ? KRAM : ORANGE), 18), 0.22, 0, 0, [0, 0, -P / 2]), kantad(pa(boll(tom ? 0.3 : 0.27, tom ? '#1c3550' : '#fff7c4', 12), tom ? 0.3 : 0.44, 0, 0, [0, 0, 0], [0.35, 1, 1]), 0), pa(ring(0.12, 0.05, '#8593b0'), -0.02, 0, 0, [0, 0, 0]),
    ]), 0.035) as THREE.Group, 0.035));
    if (tom) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 10, 0, 2 * P, 0, P * 0.5).rotateZ(-P / 2), glas); m.position.x = 0.44; m.renderOrder = 6; this.lykta.add(m); this.lykta.scale.setScalar(1.35); }
    this.kagla.renderOrder = 4;
    this.kagla.frustumCulled = false;
    this.g.rotation.order = 'YXZ';
    this.g.add(this.kropp);
    rot.add(this.g, this.lykta, this.kagla);
  }
  /** Hur starkt lampan lyser just nu, 0 till 1. */
  get ljusstyrka() {
    return this.tand;
  }
  /** En pärlas plats i lyktan, i världen. */
  iLyktan(n: number, ut: THREE.Vector3) {
    const a = (n / 3) * 2 * P + 0.5;
    this.lykta.updateWorldMatrix(true, false);
    return this.lykta.localToWorld(ut.set(0.47, sin(a) * 0.135, cos(a) * 0.135));
  }
  /** Höjden där vattnet tar slut. */
  set tak(y: number) {
    (this.kagla.material as THREE.ShaderMaterial).uniforms.tak.value = y;
  }
  visa(v: boolean) {
    this.g.visible = this.lykta.visible = v;
    this.kagla.visible = v && this.tand > 0.02;
  }
  /** Ställ `g` där båten är och ropa sedan på den här. */
  rita(t: number, dt: number, q: Ubatslage) {
    this.g.rotation.x = -q.lutning;
    this.snurr += dt * (1.5 + Math.abs(q.fart) * 5) * (q.fart < -0.2 ? -1 : 1);
    this.propeller.rotation.z = this.snurr;
    this.periskop.rotation.y = sin(t * 0.7) * 1.1 + sin(t * 1.9) * 0.3;
    this.fenor.forEach((f, i) => (f.rotation.set(-q.lutning * 0.7 + sin(t * 1.6) * 0.08, 0, (i ? 1 : -1) * sin(t * 2.3) * 0.14)));
    this.kupoler.forEach((k, i) => (k.rotation.x = -q.oppen[i] * 1.95));
    this.g.updateMatrixWorld(true);
    // Lampan glider längs rälsen till den punkt som ligger åt rätt håll.
    // När båten vänder går den upp över ryggen, så att den aldrig byter ände i ett enda ryck.
    const sida = sin(this.g.rotation.y), hall = sida < 0 ? -1 : 1, hem = hall > 0 ? 0 : P, a = (this.riktad = q.lampa ?? this.riktad + Math.atan2(sin(hem - this.riktad), cos(hem - this.riktad)) * Math.min(1, dt * 5)), l = q.lutning, dx = cos(a) * hall, dy = sin(a), fram = dx * cos(l) + dy * sin(l), upp = dy * cos(l) - dx * sin(l), over = q.lampa === null ? 0 : 1 - Math.abs(sida), mal = Math.atan2(upp / RALS.h + 1.2 * over, (fram * (1 - over)) / RALS.l);
    this.plats += Math.atan2(sin(mal - this.plats), cos(mal - this.plats)) * Math.min(1, dt * 13);
    this.tand += ((q.lampa === null ? 0 : 1) - this.tand) * Math.min(1, dt * 4);
    this.lykta.position.copy(this.kropp.localToWorld(new THREE.Vector3(0, RALS.y + sin(this.plats) * RALS.h, cos(this.plats) * RALS.l)));
    this.rot.worldToLocal(this.lykta.position);
    this.lykta.rotation.z = a;
    this.ljus.copy(this.lykta.position).add(new THREE.Vector3(cos(a) * 0.5, sin(a) * 0.5, 0).multiplyScalar(this.lykta.scale.x));
    this.kagla.position.copy(this.ljus);
    this.kagla.rotation.z = a;
    (this.kagla.material as THREE.ShaderMaterial).uniforms.styrka.value = this.tand * (q.styrka ?? 1);
    this.kagla.visible = this.g.visible && this.tand > 0.02;
  }
}
