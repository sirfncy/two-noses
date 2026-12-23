import * as THREE from 'three';
import { boll, BRUS, cyl, farga, glsl, hud, ihop, kantad, kontur, malat, malatMaterial, pa, piller, sak, svarv, tiden } from './former';
import { mala, nat, smalt } from './mjuk';
import { klam, mellan, skenet } from './rymdform';

/**
 * Raketen: knubbig och rund som en leksak, vit med röd nos och tre röda fenor. Den står på marken med mitten i origo, och fönstret och luckan vetter mot +z.
 * Fönstret och luckan är riktiga hål i skalet, så att det varma ljuset inifrån syns och nosar kan tryckas mot glaset.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const { sin, cos, PI, abs, max, min, hypot, sqrt, sign, asin } = Math;
const VIT = '#f4f4fa', ROD = '#e63f52', MORKROD = '#c12f47', GUL = '#ffc933', STAL = '#6d7290';

/** Skalets radie på varje höjd: bukigt nedtill och runt upp mot nosen. */
const PUNKTER = new THREE.SplineCurve([[0.56, 0.6], [0.73, 0.8], [0.87, 1.15], [0.95, 1.65], [0.945, 2.15], [0.885, 2.65], [0.775, 3.1], [0.62, 3.5], [0.43, 3.85], [0.26, 4.12], [0.12, 4.3], [0, 4.36]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(88);
export const radie = (y: number) => {
  const i = PUNKTER.findIndex((p) => p.y > y);
  if (i <= 0) return i ? 0 : PUNKTER[0].x;
  const a = PUNKTER[i - 1], b = PUNKTER[i];
  return mellan(a.x, b.x, (y - a.y) / (b.y - a.y));
};
/** Fönstret och luckan: mitten i höjdled och hur stora de är. Luckan är en fyrkant med mycket runda hörn. */
export const FONSTER = { y: 2.64, r: 0.42 }, LUCKA = { y: 1.52, b: 0.43, h: 0.55, rund: 3.4 };
const framsida = (x: number, y: number) => sqrt(max(0, radie(y) ** 2 - x * x));
/** En punkt på luckans kant, från mitten (0) till kanten (1). */
const luckkant = (v: number, s: number): [number, number] => { const c = cos(v), q = sin(v), e = 2 / LUCKA.rund; return [sign(c) * abs(c) ** e * LUCKA.b * s, LUCKA.y + sign(q) * abs(q) ** e * LUCKA.h * s]; };

const skalfarg = malatMaterial('raketskal', `if(vQ.z>0.){vec2 q=abs(vQ.xy-vec2(0.,${LUCKA.y}))/vec2(${LUCKA.b},${LUCKA.h});if(length(vQ.xy-vec2(0.,${FONSTER.y}))<${FONSTER.r + 0.03}||pow(q.x,${LUCKA.rund})+pow(q.y,${LUCKA.rund})<1.)discard;}`);

/** En fena: en rund skiva som sitter mitt på skalet och slutar i en fot. x är utåt. */
function fena(): G {
  const kapsel = (x: number, y: number, [ax, ay, r1]: P3, [bx, by, r2]: P3) => { const dx = bx - ax, dy = by - ay, f = klam(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return hypot(x - ax - dx * f, y - ay - dy * f) - mellan(r1, r2, f); };
  const falt = (x: number, y: number, z: number) => {
    const d = smalt(smalt(kapsel(x, y, [0.66, 1.62, 0.16], [1.06, 1.02, 0.26]), kapsel(x, y, [1.06, 1.02, 0.26], [1.32, 0.17, 0.16]), 0.1), kapsel(x, y, [0.62, 0.95, 0.3], [1.02, 0.78, 0.22]), 0.16), a = d + 0.08, b = abs(z) - 0.02;
    // Inne i skalet syns den inte.
    return max(hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - 0.08, radie(y) - 0.045 - x);
  };
  return mala(nat(falt, [[0.2, -0.1, -0.2], [1.6, 1.95, 0.2]], 0.052), (x, y) => (y < 0.24 ? VIT : x + y * 0.5 < 1.12 ? MORKROD : ROD));
}
/** En rund ring runt fönstret, som en krage med nitar. */
function krage(): G[] {
  const r = FONSTER.r, z = radie(FONSTER.y) - 0.2, form = svarv([[r + 0.17, 0], [r + 0.16, 0.22], [r + 0.11, 0.29], [r + 0.05, 0.29], [r, 0.22], [r, 0]], GUL, 44);
  return [kantad(pa(form, 0, FONSTER.y, z, [PI / 2, 0, 0])), ...Array.from({ length: 10 }, (_, i) => { const v = (i / 10) * 2 * PI + 0.3; return kantad(pa(boll(0.028, '#d98a1c', 8), sin(v) * (r + 0.085), FONSTER.y + cos(v) * (r + 0.085), z + 0.29), 0); })];
}
/** Luckan: en bit av skalet, vit utanpå och varmt gul inuti, med tre list att sätta tassarna på. */
function luckform(): G {
  const N = 40, rader: P3[][] = [], farg: string[] = [];
  for (const [s, ut] of [[0.001, 1], [0.4, 1], [0.74, 1], [0.93, 1], [0.985, 0.6], [0.985, 0], [0.9, 0], [0.4, 0], [0.001, 0]] as const) {
    rader.push(Array.from({ length: N }, (_, k): P3 => { const [x, y] = luckkant((k / N) * 2 * PI, s); return [x, y - NEDRE, framsida(x, y) - FRAM - 0.055 + ut * 0.07]; }));
    farg.push(ut > 0.5 ? VIT : '#f6c06a');
  }
  const g = hud(rader, true, false), a = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  rader.forEach((rad, i) => rad.forEach((_, k) => c.set(farg[i]).toArray(a, (i * N + k) * 3)));
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const list = [0.3, 0.55, 0.8].map((y) => kantad(pa(piller(0.028, 0.42, '#d98a1c'), 0, y, framsida(0, y + NEDRE) - FRAM - 0.075, [0, 0, PI / 2]), 0.6));
  const ratt = kantad(pa(farga(new THREE.TorusGeometry(0.1, 0.026, 8, 22), GUL), 0, 0.62, framsida(0, NEDRE + 0.62) - FRAM + 0.055, [-0.06, 0, 0]), 0.7), nav = kantad(pa(boll(0.04, '#d98a1c', 10), 0, 0.62, framsida(0, NEDRE + 0.62) - FRAM + 0.05), 0.5);
  return ihop([kantad(g), ...list, ratt, nav]);
}
/** Gångjärnet sitter i luckans nederkant. */
const NEDRE = LUCKA.y - LUCKA.h, FRAM = framsida(0, NEDRE);

/** Hur raketen ser ut just nu. */
export interface Raketlage { /** Luckan: 0 är stängd och 1 vilar den mot marken. */ oppen?: number; /** Elden ur motorn, 0 till 1. */ eld?: number; /** Hoptryckt (över 0) eller utsträckt (under 0). */ tryck?: number; /** Hur mycket den skakar. */ skak?: number; /** Lampan där inne, 0 till 1. */ lampa?: number }

export class Raket {
  readonly g = new THREE.Group();
  /** Allt som trycks ihop, skakar och lutar. Vrider sig runt foten. */
  readonly kropp = new THREE.Group();
  readonly lucka = new THREE.Group();
  /** Imma på glaset från två nosar, och norrskenets ljus som glider förbi. */
  readonly imma = { value: [new THREE.Vector4(), new THREE.Vector4()] };
  readonly norrsken = { value: 0 };
  readonly glas: THREE.Mesh;
  private inne: THREE.MeshBasicMaterial[] = [];
  private eld = new THREE.Group();
  private kraft = { value: 0 };
  private glod = skenet('#ff9a3c', 3.4, 0);
  constructor() {
    const skal = svarv(PUNKTER.map((p): [number, number] => [p.x, p.y]), (_x, y) => (y < 0.87 ? ROD : y < 0.93 ? GUL : y > 3.36 ? ROD : y > 3.29 ? GUL : VIT), 60);
    const nit = (y: number, n: number, r = 0.026) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 2 * PI).filter((v) => y > 3 || cos(v) < 0.8).map((v) => kantad(pa(boll(r, '#c9cbe0', 7), sin(v) * (radie(y) + 0.004), y, cos(v) * (radie(y) + 0.004)), 0));
    const ram = kantad(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 36 }, (_, k) => { const [x, y] = luckkant((k / 36) * 2 * PI, 1.05); return new THREE.Vector3(x, y, framsida(x, y) + 0.01); }), true), 72, 0.055, 9, true), ROD));
    const munstycke = kantad(svarv([[0.42, 0.14], [0.49, 0.16], [0.49, 0.23], [0.4, 0.4], [0.35, 0.68]], (_x, y) => (y < 0.24 ? '#8f94b2' : STAL), 30));
    const topp = [kantad(pa(cyl(0.03, 0.045, 0.16, STAL, 10), 0, 4.42, 0)), kantad(pa(boll(0.095, GUL, 14), 0, 4.55, 0))];
    const delar = [...[PI, PI / 3, -PI / 3].map((v) => kantad(fena().rotateY(v - PI / 2))), ...krage(), ram, munstycke, ...topp, ...nit(1.02, 18), ...nit(3.18, 14)];
    const yta = new THREE.Mesh(skal, skalfarg), rest = new THREE.Mesh(ihop(delar), malat), kant = new THREE.Mesh(ihop([kantad(skal.clone()), ...delar]), kontur(0.045));
    for (const m of [yta, rest]) m.castShadow = m.receiveShadow = true;
    // Inuti är det varmt och ljust, med ett golv i höjd med luckans kant.
    const inne = farga(new THREE.LatheGeometry(PUNKTER.filter((p) => p.y > 0.9 && p.y < 3.6).map((p) => new THREE.Vector2(p.x * 0.93, p.y)), 28), (_x, y) => (y < 1.5 ? '#e8a656' : y < 2.6 ? '#ffd894' : '#f0b265')), golv = farga(new THREE.CircleGeometry(0.86, 24).rotateX(-PI / 2).translate(0, NEDRE - 0.01, 0), '#b9763a');
    // Två säten i hundarnas färger skymtar längst in, och tre små lampor.
    const dyna = (x: number, y: number, z: number, s: number, ljus: string, mork: string) => [farga(new THREE.SphereGeometry(1, 18, 12), (_x, h) => (h > 0.1 ? ljus : mork)).scale(0.27 * s, 0.33 * s, 0.13).translate(x, y + 0.2 * s, z), farga(new THREE.SphereGeometry(1, 18, 10), (_x, h) => (h > 0 ? ljus : mork)).scale(0.28 * s, 0.11, 0.24).translate(x, y - 0.06, z + 0.17)];
    const inrett = [...dyna(-0.31, 1.22, -0.56, 0.95, '#5aa9ec', '#2f7fc8'), ...dyna(0.32, 1.26, -0.54, 1.12, '#f7bf4c', '#d18e18'), ...[-0.2, 0, 0.2].map((x) => farga(new THREE.SphereGeometry(0.05, 10, 8).translate(x, 1.86, -0.86), '#fff3b0'))];
    const inre = new THREE.Mesh(inne, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })), botten = new THREE.Mesh(ihop([golv, ...inrett]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.inne = [inre.material, botten.material];
    this.glas = new THREE.Mesh(new THREE.SphereGeometry(1.36, 28, 6, 0, PI * 2, 0, asin((FONSTER.r + 0.01) / 1.36)).translate(0, -1.36, 0).rotateX(PI / 2).translate(0, FONSTER.y, radie(FONSTER.y) + 0.07), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { imma: this.imma, norr: this.norrsken, tid: tiden },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform vec4 imma[2];uniform float norr,tid;varying vec2 vP;
void main(){vec2 q=(vP-vec2(0.,${FONSTER.y}))/${FONSTER.r};float r=length(q),a=.1+.34*smoothstep(.62,1.,r);vec3 f=${glsl('#8fe0ff')};
float band=smoothstep(.1,.16,q.x*.8+q.y+.12)*(1.-smoothstep(.3,.36,q.x*.8+q.y+.12))+.7*smoothstep(.44,.48,q.x*.8+q.y+.12)*(1.-smoothstep(.55,.6,q.x*.8+q.y+.12));
a=mix(a,.5,band*.5*(1.-smoothstep(.8,.95,r)));f=mix(f,vec3(1.),band*.8);
float sken=n3(vec3(q.x*1.6,q.y*.9-tid*2.2,tid*.6));f=mix(f,mix(${glsl('#5dffb0')},${glsl('#b58cff')},smoothstep(.3,.7,n3(vec3(q*1.3,tid*.5)))),norr*.8);a+=norr*.42*smoothstep(.4,.75,sken);
for(int i=0;i<2;i++){float d=length(vP-imma[i].xy)+(n3(vec3(vP*9.,float(i)))-.5)*.06,m=imma[i].w*(1.-smoothstep(imma[i].z*.55,imma[i].z,d));f=mix(f,vec3(.95,.98,1.),m);a=max(a,m*.62);}
gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }));
    this.glas.renderOrder = 2;
    const [doft, dorr] = [sak(luckform(), 0.036), this.lucka];
    dorr.position.set(0, NEDRE, FRAM);
    dorr.add(doft);
    // Elden: en droppe som fladdrar, ljusast i mitten.
    const lagor = new THREE.Mesh(new THREE.LatheGeometry([[0.001, -1], [0.1, -0.84], [0.22, -0.6], [0.33, -0.34], [0.36, -0.14], [0.3, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 22), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, kraft: this.kraft },
      vertexShader: `${BRUS}uniform float tid,kraft;varying float vK,vY;void main(){vec3 p=position;float n=-p.y;p.y*=(.4+2.*kraft)*(1.+.24*sin(tid*31.)+.16*sin(tid*47.+1.));p.xz*=(.75+.35*kraft)*(1.+n*.5*(n3(vec3(p.x*4.,p.y*2.+tid*9.,p.z*4.))-.5));p.x+=n*n*.14*sin(tid*23.);
vec4 mv=modelViewMatrix*vec4(p,1.);vK=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));vY=n;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float kraft;varying float vK,vY;void main(){float k=vK*(1.15-vY*.75);vec3 f=mix(${glsl('#ff6a2a')},${glsl('#ffb52e')},smoothstep(.2,.38,k));f=mix(f,${glsl('#fff3b8')},smoothstep(.55,.7,k));gl_FragColor=vec4(f,min(1.,kraft*4.)*(1.-smoothstep(.72,1.,vY))*.95);
#include <colorspace_fragment>
}`,
    }));
    lagor.frustumCulled = false;
    this.eld.add(lagor, this.glod);
    this.eld.position.y = 0.2;
    this.kropp.add(kant, yta, rest, inre, botten, dorr, this.glas, this.eld);
    this.g.add(this.kropp);
    this.rita(0, {});
  }
  rita(t: number, { oppen = 0, eld = 0, tryck = 0, skak = 0, lampa = 1 }: Raketlage) {
    for (const m of this.inne) m.color.setRGB(0.16 + 0.84 * lampa, 0.2 + 0.8 * lampa, 0.36 + 0.64 * lampa);
    const { kropp } = this, k = 1 - tryck * 0.2;
    kropp.scale.set(1 / sqrt(k), k, 1 / sqrt(k));
    kropp.rotation.z = sin(t * 61) * 0.011 * skak;
    kropp.rotation.x = sin(t * 53 + 1) * 0.009 * skak;
    kropp.position.set(sin(t * 71) * 0.016 * skak, abs(sin(t * 47)) * 0.03 * skak, 0);
    this.lucka.rotation.x = oppen * 2.52;
    this.eld.visible = eld > 0.01;
    this.kraft.value = eld;
    (this.glod.material as THREE.ShaderMaterial).uniforms.styrka.value = eld * 0.8;
  }
}
