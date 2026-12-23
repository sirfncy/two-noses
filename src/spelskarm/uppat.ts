import * as THREE from 'three';
import type { Ubat } from '../regler/vraket';
import { YTAN } from '../varldar/korallrevet';
import { boll, farga, kantad, pa, sak, slump, svarv } from './former';
import { Flock, havsfarg, havskontur, ihav, samman } from './havsfarg';
import { Knippe } from './slangvy';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos } = Math;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };

/** En svarvad kant utan hörn: punkterna ligger på en mjuk kurva. */
const mjukt = (p: [number, number][], n: number) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.5).getPoints(n).map((q): [number, number] => [Math.max(0, q.x), q.y]);
/** En arm som smalnar av till en rund spets. Normalerna följer med runt spetsen, så att konturen sluter tätt. */
function arm(p: [number, number, number][], r = 0.06, n = 16, m = 7): THREE.BufferGeometry {
  const k = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), g = new THREE.TubeGeometry(k, n, r, m), q = g.attributes.position, nr = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), l = k.getLength();
  for (let i = 0; i <= n; i++) {
    // De sista ringarna ligger tätt, som halva en boll.
    const v = Math.max(0, i - n + 4) / 4 * (P / 2), f = i <= n - 4 ? (i / (n - 4)) * (1 - (r * 0.6) / l) : 1 - ((1 - sin(v)) * r * 0.6) / l, c = k.getPointAt(Math.min(1, f)), fram = k.getTangentAt(Math.min(1, f)), s = (1 - 0.4 * f) * cos(v);
    for (let j = 0; j <= m; j++) {
      const o = i * (m + 1) + j;
      a.fromBufferAttribute(nr, o).addScaledVector(fram, -a.dot(fram)).normalize();
      b.copy(c).addScaledVector(a, r * s);
      q.setXYZ(o, b.x, b.y, b.z);
      a.multiplyScalar(cos(v)).addScaledVector(fram, sin(v));
      nr.setXYZ(o, a.x, a.y, a.z);
    }
  }
  return farga(g, '#fff3ea');
}

/** Lyktmaneterna på vägen upp. De är mörka och håller om sitt godis. När lampan har lyst på dem en stund tänds de, släpper det och stiger. */
export class Lyktmaneter {
  private klocka: Flock;
  private sken: THREE.InstancedMesh;
  private tand: number[];
  private upp: number[];
  constructor(vy: Varldsvy, private u: Ubat) {
    const { luftgodis } = u.plan, n = luftgodis.length, c = new THREE.Color();
    const klocka = svarv(mjukt([[0, 0.4], [0.36, 0.35], [0.55, 0.12], [0.6, -0.1], [0.68, -0.17], [0.73, -0.05], [0.66, 0.28], [0.44, 0.55], [0.18, 0.67], [0, 0.69]], 20), (x, y, z) => {
      const a = Math.atan2(z, x), r = Math.hypot(x, z);
      return c.set(y > 0.16 && r < 0.56 && y < 0.42 ? '#ffe9d2' : r > 0.6 && y < 0.02 ? '#ffffff' : Math.abs(sin(a * 4)) > 0.86 ? '#ffffff' : '#fbeaf0');
    }, 32);
    const armar = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * P, x = cos(a) * 0.62, z = sin(a) * 0.62, l = 0.5 + (i % 2) * 0.35; return kantad(arm([[x, -0.1, z], [x * 1.12, -0.12 - l * 0.4, z * 1.12], [x * 0.9, -0.12 - l * 0.8, z * 0.9], [x * 1.15, -0.12 - l * 1.15, z * 1.15]]), 0.7); });
    this.klocka = new Flock(samman([klocka, ...armar]), n, 0.035, ['#ffffff']);
    this.sken = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vU;varying vec3 vF;void main(){vU=position.xy;vF=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;varying vec3 vF;void main(){float r=length(vU);gl_FragColor=vec4(vF*pow(max(0.,1.-r),2.2),1.);
#include <colorspace_fragment>
}`,
    }), n);
    this.sken.frustumCulled = false;
    this.sken.renderOrder = 3;
    for (let i = 0; i < n; i++) this.sken.setColorAt(i, c.setScalar(0));
    // Gömda tills ubåten är på väg upp.
    this.klocka.g.visible = this.sken.visible = false;
    vy.rot.add(this.klocka.g, this.sken);
    this.tand = u.lyktor.map((q) => +(q >= 1));
    this.upp = u.lyktor.map((q) => (q >= 1 ? 99 : 0));
  }
  rita(t: number, dt: number, ovan: boolean) {
    const { u } = this, syns = !ovan && (u.fas === 'upp' || (u.fas === 'vraket' && u.punkt > 12) || u.fas === 'ytan');
    this.klocka.g.visible = this.sken.visible = syns;
    if (!syns) return;
    const o = new THREE.Object3D(), dov = new THREE.Color('#5a68b4'), ljus = new THREE.Color('#ffd27a').multiplyScalar(2.1), c = new THREE.Color();
    let n = 0;
    u.plan.luftgodis.forEach((g, k) => {
      if (!g.lykta) return;
      const klar = u.lyktor[k] >= 1, q = (this.tand[k] += ((klar ? 1 : u.lyktor[k] * 0.75) - this.tand[k]) * Math.min(1, dt * 7));
      if (klar) this.upp[k] += dt;
      const f = this.upp[k], puls = sin(t * (2 + q * 2) + k * 2), lyft = mjuk(f / 0.5) * 0.7 + Math.max(0, f - 0.4) * 1.15;
      // De samlas strax under ytan, som lyktor i ett tak.
      o.position.set(g.x + sin(t * 0.7 + k) * 0.12 + sin(f * 2) * 0.3 * mjuk(f), Math.min(YTAN - 1.5 + sin(t * 1.3 + k) * 0.15, g.y + 0.2 + sin(t * 1.1 + k * 2) * 0.12 + lyft), g.z);
      o.rotation.set(0.12 + sin(t * 0.9 + k) * 0.08, t * 0.3 + f * 1.5, sin(t * 0.8 + k * 3) * 0.12);
      // Mörk: ihopfälld runt godiset. Tänd: öppen som ett paraply.
      o.scale.set(0.84 + q * 0.34 - puls * 0.05, 1.12 - q * 0.14 + puls * 0.07, 0.84 + q * 0.34 - puls * 0.05).multiplyScalar(1.12);
      o.updateMatrix();
      this.klocka.m.setMatrixAt(n, o.matrix);
      this.klocka.m.setColorAt(n, c.copy(dov).lerp(ljus, q));
      // Skenet ligger bakom klockan, så att det aldrig skär i den.
      o.position.y += 0.1;
      o.position.z -= 1.1;
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(2 + q * 1.8 + puls * 0.15);
      o.updateMatrix();
      this.sken.setMatrixAt(n, o.matrix);
      this.sken.setColorAt(n++, c.set('#ff9c2e').multiplyScalar((0.05 + q * 0.4) * (1 - 0.85 * mjuk((o.position.y - 12) / 9))));
    });
    this.klocka.klar(n);
    this.sken.count = n;
    this.sken.instanceMatrix.needsUpdate = true;
    if (this.sken.instanceColor) this.sken.instanceColor.needsUpdate = true;
    if (this.klocka.m.instanceColor) this.klocka.m.instanceColor.needsUpdate = true;
  }
}

/** Så många ringar är valens kropp byggd av. */
const VAL = 40;
/** Valen. Den glider förbi bakom ubåten på väg upp, tittar på hundarna och blinkar långsamt. */
export class Valen {
  /** Hur långt bak på kroppen ring nummer i sitter, från nosen till stjärten. */
  private static langs = (i: number) => (i / (VAL - 1)) ** 1.55;
  readonly g = new THREE.Group();
  /** Sekunder sedan ubåten kom ut ur vraket. */
  private tid = 0;
  private kropp: Knippe;
  private oga: THREE.Object3D;
  private lock: THREE.Object3D;
  private fenor: THREE.Object3D[];
  private stjart: THREE.Object3D;
  private led = Array.from({ length: VAL }, () => new THREE.Vector3());
  constructor(rot: THREE.Object3D, private u: Ubat) {
    const N = this.led.length, M = 30, blatt = ['#4c86b8', '#437aac', '#5791c2'].map((f) => new THREE.Color(f)), ljus = new THREE.Color('#eef6f2'), fara = new THREE.Color('#a9cbd8'), prick = new THREE.Color('#9cc6de'), mun = new THREE.Color('#22384f');
    this.kropp = new Knippe([N], M, (_, i, j) => {
      const v = (j / M) * 2 * P, upp = sin(v), f = Valen.langs(i);
      // Munnen går i en lång båge upp mot ögat. Under den är hakan vit och räfflad.
      const kant = -0.12 + 0.34 * mjuk((0.27 - f) / 0.2) - 0.5 * mjuk((f - 0.3) / 0.4);
      if (f < 0.25 && Math.abs(upp - kant) < 0.075) return mun;
      if (upp < kant) return f < 0.62 && j % 2 ? fara : ljus;
      return slump(i * 3 + 1, j) > 0.94 ? prick : blatt[(i + Math.floor(j / 3)) % 3];
    }, havsfarg, havskontur(0.07));
    const c = new THREE.Color(), del = (g: THREE.BufferGeometry, kant = 0.06) => ihav(sak(g, kant) as THREE.Group, kant);
    this.oga = new THREE.Group();
    this.oga.add(del(samman([pa(boll(0.27, '#2c5d88', 14), 0, 0, -0.1, [0, 0, 0], [1.25, 1.1, 0.7]), pa(boll(0.19, '#15131a', 12), 0, 0, 0.07, [0, 0, 0], [1, 1, 0.6]), kantad(pa(boll(0.065, '#ffffff', 8), 0.06, 0.07, 0.17), 0)]), 0.035));
    this.lock = del(pa(farga(new THREE.SphereGeometry(0.27, 14, 8, 0, 2 * P, 0, P / 2), '#437aac'), 0, 0, 0, [0, 0, 0], [1.2, 1, 0.9]), 0.03);
    this.oga.add(this.lock);
    const fena = () => { const g = new THREE.SphereGeometry(0.5, 18, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getX(i) + 0.5; p.setXYZ(i, q * 4.4, p.getY(i) * 0.34 * (1.2 - q * 0.8), p.getZ(i) * (1.5 - q * 0.7) + q * q * 1.3); } g.computeVertexNormals(); return farga(g, (x, y) => c.set(y < -0.02 ? '#eef6f2' : x > 3.8 ? '#8fc0dc' : '#437aac')); };
    this.fenor = [1, -1].map(() => { const g = new THREE.Group(); g.add(del(fena())); return g; });
    const flik = () => { const g = new THREE.SphereGeometry(0.5, 18, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getX(i) + 0.5; p.setXYZ(i, q * 2.7, p.getY(i) * 0.36 * (1.2 - q * 0.85), p.getZ(i) * (1.5 - q * 0.75) + q * q * 1.25); } g.computeVertexNormals(); return farga(g, (_x, y) => c.set(y < -0.02 ? '#cfe4ea' : '#437aac')); };
    this.stjart = new THREE.Group();
    this.stjart.add(del(samman([pa(flik(), 0, 0, 0, [0, -P / 2, 0]), pa(flik().applyMatrix4(new THREE.Matrix4()), 0, 0, 0, [P, P / 2, 0])])));
    this.g.add(this.kropp.g, this.oga, ...this.fenor, this.stjart);
    this.g.visible = false;
    rot.add(this.g);
  }
  rita(t: number, dt: number, ovan: boolean) {
    const { u, led, g } = this;
    // Kommer ubåten upp tidigare simmar valen vidare tills bilden är ovanför ytan.
    this.tid = !ovan && (u.fas === 'upp' || (u.fas === 'ytan' && this.tid > 0)) ? this.tid + dt : 0;
    const f = (this.tid - 1.1) / 11.2;
    g.visible = f > 0 && f < 1;
    if (!g.visible) return;
    const N = led.length, L = 16, x0 = 27 - f * 66, y0 = 8 + f * 13 + sin(f * P) * 1.6, z0 = -279.4 - sin(f * P) * 1.1, vag = (s: number) => sin(t * 1.25 - s * 3.4) * (0.12 + 1.15 * s * s);
    led.forEach((p, i) => { const s = Valen.langs(i); p.set(x0 + s * L, y0 - s * L * 0.2 + vag(s), z0 + sin(f * P * 2 + s) * 0.5); });
    const r = (s: number) => 2.35 * Math.sqrt(Math.max(0, 1 - ((0.3 - Math.min(0.3, s)) / 0.3) ** 2.4)) * (1 - 0.86 * mjuk((s - 0.28) / 0.72));
    this.kropp.satt(0, led, (i) => Math.max(0.002, r(Valen.langs(i)) * (i === N - 1 ? 0 : 1)));
    const vid = (s: number) => led[Math.round(s ** (1 / 1.55) * (N - 1))];
    this.oga.position.copy(vid(0.24)).add(new THREE.Vector3(0, 0.12, r(0.24) * 0.985));
    this.oga.rotation.set(0, 0.12, 0.2);
    // Den blinkar långsamt, precis när den är mitt i bilden.
    const blink = Math.max(mjuk(1 - Math.abs(f - 0.46) / 0.035), mjuk(1 - Math.abs(f - 0.62) / 0.03));
    this.lock.rotation.x = -1.2 + blink * 2.1;
    this.fenor.forEach((q, i) => { const s = i ? -1 : 1; q.position.copy(vid(0.34)).add(new THREE.Vector3(0, -0.9, s * r(0.34) * 0.8)); q.rotation.set(0, 0, 0); q.rotation.order = 'YXZ'; q.rotation.y = -s * (P / 2) + s * 0.35; q.rotation.z = -0.55 + sin(t * 1.1 + 0.6) * 0.32; });
    const a = led[N - 1], b = led[N - 4];
    this.stjart.position.copy(led[N - 2]);
    this.stjart.rotation.set(0, 0, Math.atan2(a.y - b.y, a.x - b.x));
  }
}
