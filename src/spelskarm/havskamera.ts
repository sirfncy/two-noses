import * as THREE from 'three';
import { INST } from '../installningar';
import type { Hajen } from '../regler/hajen';
import type { Varld } from '../regler/varld';
import type { Bubbelrida } from './bubbelrida';
import { dimma } from './former';
import { vattnet } from './havsfarg';
import type { Bilden, Kapitelvy } from './kapitelvy';
import type { Varldsvy } from './varldsvy';

const { max, min, sin, exp } = Math, V3 = THREE.Vector3, J = INST.hav.haj;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); }, mjukast = (v: number) => { const q = klam(v); return q * q * q * (10 - 15 * q + 6 * q * q); }, mix = (a: number, b: number, f: number) => a + (b - a) * f;

/**
 * Spelets kamera nere i ravinen. När hajen smyger ligger den lite högre än annars, och när luren har låtit backar den så att hajen syns bakom hundarna.
 * I jakten backar den och går upp, så att man hela tiden ser hur nära den är. null: som i resten av havet.
 */
export function ravinkamera(v: Varld, haj: Hajen): ReturnType<NonNullable<Kapitelvy['kamera']>> {
  const [a, b] = v.hundar, z = (a.z + b.z) / 2, { mynning, springa, start } = haj.p;
  if (z > mynning + 9) return null;
  // Tillbaka vid jaktens början redan innan bubblorna har täckt bilden.
  // `lang` är hur långt efter hajen är, utöver det vanliga. Då backar kameran mer, så att den alltid är med i bilden. Den får aldrig komma upp genom ytan.
  const jakt = (x: number, mz: number, lang = 0) => { const bort = 8 + 0.65 * lang; return { x, y: 0.4, z: mz + 3.4 + 0.8 * lang, bort, titt: -0.4, hojd: min(0.97, 20.4 / (12.5 + bort)), mer: 9 + 0.6 * lang }; };
  if (haj.fas === 'slukar') return haj.tid > J.slukar.grimas ? jakt(0, start - 1.5) : jakt(((a.x + b.x) / 2) * 0.6, haj.z - 4);
  if (haj.fas === 'jagar') return jakt(((a.x + b.x) / 2) * 0.6, z, klam(haj.z - z - 7.5, 0, 19));
  if (haj.klar || haj.fas === 'klams') {
    // Norr om springan är muren i vägen för den vanliga vinkeln. Där står kameran nästan rakt ovanför, och sänks när hundarna simmar vidare.
    const kvar = mjuk((z - (springa.z - 10.5)) / 5);
    return kvar > 0 ? { y: 0.4, z: z + 0.6 * kvar, titt: 0.7, hojd: 0.72 + 0.62 * kvar, bort: 1 + 1.5 * kvar } : null;
  }
  // Hajen är söder om dem med nosen i tratten: då får den plats i underkanten.
  const bakom = haj.lockad >= 0 ? 1 : mjuk((haj.z - z - 1) / 6) * 0.75, in_ = mjuk((mynning + 9 - z) / 9);
  return { y: 0.4, z: z + bakom * 8.5 - 1.2 * (1 - bakom) * in_, titt: mix(1.1, 0.5, in_), bort: in_ * 1.6 + bakom * 8, hojd: mix(0.68, 0.76, in_) + 0.15 * bakom, mer: 4 * in_ + 4 * bakom };
}

/** Kameran när hajen har tagit någon, och i springan. Då har den egna platser, och bakom bubblorna byter den tillbaka till spelets vanliga. */
export class Hajkamera {
  private lage = new V3();
  private mal = new V3();
  constructor(private rida: Bubbelrida) {}
  /** `plats` är där hajen ritades. */
  rita(vy: Varldsvy, kam: THREE.PerspectiveCamera, haj: Hajen, plats: THREE.Vector3, t: number, dt: number) {
    const T = haj.tid, smal = max(1, 1.35 / kam.aspect), M = J.slukar, S = haj.p.springa.z;
    let vikt = 0;
    if (!vy.film && haj.fas === 'slukar' && T < M.om) {
      // Ner framför hajen, så att man ser vad den tycker om det den har i munnen.
      vikt = mjukast(T / 0.62);
      const nara = mjuk((T - 0.2) / 1.2);
      this.lage.set(plats.x * 0.4 + 0.7, plats.y + mix(4, 2.7, nara), plats.z + mix(11, 8.6, nara) * smal);
      this.mal.set(plats.x, plats.y + 0.15 + 0.5 * nara, plats.z + 1);
    } else if (!vy.film && (haj.fas === 'klams' || (haj.fas === 'fast' && T < J.ut.tittar))) {
      // Från andra sidan: två nosar i springan, och gapet som kommer närmare bakom dem. På en skärm i 4:3 står kameran längre bort, annars hamnar den ena hunden utanför.
      vikt = 1;
      const ute = haj.fas === 'fast' ? mjuk(T / 1.1) : 0, fram = haj.fas === 'klams' ? klam(T / haj.klamTid) : 1, skak = haj.fas === 'fast' ? 0.16 * exp(-max(0, T - J.ut.hugg) * 5) * (T > J.ut.hugg ? 1 : 0) : 0;
      this.lage.set(mix(-0.9, -1.9, ute), mix(2.9, 2.5, ute) + skak * sin(t * 47), S - mix(8.4 - 1.2 * fram, 11.6, ute) * max(1, 1.72 / kam.aspect));
      this.mal.set(mix(0, 0.35, ute), mix(1.65, 1.6, ute), S + 0.4);
    }
    // Till springan byts platsen med ett klipp, och tillbaka bakom bubblorna. Bara till hajens mage åker den dit.
    if (vikt > 0) {
      const fram = new V3(0, 0, -20).applyQuaternion(kam.quaternion).add(kam.position), egen = this.mal.clone().sub(this.lage).setLength(20).add(this.lage);
      kam.position.lerp(this.lage, vikt);
      kam.lookAt(fram.lerp(egen, vikt));
      kam.updateMatrixWorld();
    }
    this.rida.rita(dt, kam.aspect);
  }
}

const DIS = new THREE.Color('#1c4b8f'), TOPP = '#081c45', SOL = new THREE.Color('#9fd0ff'), HIMMEL = new THREE.Color('#7fb4e8'), MARK = new THREE.Color('#3a4f8c');
/** Mörkret i ravinen: vattnet blir djupt blått, solen når knappt ner och pärlorna lyser upp runt hundarna. Uppe i lagunen är allt som vanligt. */
export class Djupljus {
  /** Mörkt vatten framför himlen och kullarna, som annars lyser för starkt. */
  private kupol: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private forr: { dis: THREE.Color } | null = null;
  private d = -1;
  constructor(vy: Varldsvy) {
    this.kupol = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { df: dimma.farg, topp: { value: new THREE.Color(TOPP) }, d: { value: 0 } },
      vertexShader: 'varying float vH;void main(){vH=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 df,topp;uniform float d;varying float vH;void main(){gl_FragColor=vec4(mix(df,topp,smoothstep(-.02,.5,vH)),d);\n#include <colorspace_fragment>\n}',
    }));
    // Först av allt genomskinligt, så att bubblorna och ljuset syns framför den.
    this.kupol.renderOrder = -1;
    this.kupol.frustumCulled = false;
    this.kupol.visible = false;
    vy.rot.add(this.kupol);
  }
  rita({ scen, kam, sol, luft }: Bilden, haj: Hajen, z: number, uppe: boolean, dt: number) {
    const { mynning, springa } = haj.p, dis = scen.fog as THREE.Fog;
    this.forr ??= { dis: dis.color.clone() };
    // Mörkret kommer medan de simmar in i ravinen, och ljusnar igen på andra sidan springan.
    const mal = uppe ? 0 : mjuk((mynning + 7 - z) / 9) * (1 - mjuk((springa.z - 3 - z) / 11));
    this.d = this.d < 0 ? mal : this.d + (mal - this.d) * min(1, dt * 2.5);
    if (uppe) this.d = 0;
    const { d } = this;
    vattnet.djupt.value = d;
    this.kupol.visible = d > 0.01;
    this.kupol.position.copy(kam.position);
    this.kupol.material.uniforms.d.value = d;
    if (uppe) return;
    dis.color.copy(this.forr.dis).lerp(DIS, d);
    dimma.farg.value.copy(dis.color);
    // Ytan sätter tillbaka ljuset i varje bild, så här behöver det bara tonas. Solen byter färg men inte styrka, annars blir hundarna fulla av skuggstreck. Mörkret ligger i det som är målat under vattnet.
    const fore = sol.color.r + sol.color.g + sol.color.b;
    sol.color.lerp(SOL, 0.6 * d);
    sol.intensity *= fore / (sol.color.r + sol.color.g + sol.color.b);
    luft.color.lerp(HIMMEL, 0.7 * d);
    luft.groundColor.lerp(MARK, 0.7 * d);
    luft.intensity *= 1 - 0.12 * d;
  }
}
