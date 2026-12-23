import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { BRUS } from './former';

const PER = 20, STEG = 0.72, TAKT = 0.15, LIV = 2.3, VILA = 0.8, LANGST = 11;

/** Ett tassavtryck, målat för hand: rött = avtrycket, grönt = färgen innanför den ljusa kanten. */
function avtryck() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const rita = (skala: number, farg: string) => {
    x.fillStyle = farg;
    x.beginPath();
    // Trampdynan är bred nertill, med en mjuk topp.
    x.moveTo(128, 122 - 10 * skala);
    x.bezierCurveTo(166 + 8 * skala, 118 - 6 * skala, 190 + 10 * skala, 176, 172 + 8 * skala, 200 + 6 * skala);
    x.bezierCurveTo(158, 218 + 8 * skala, 142, 202 + 8 * skala, 128, 203 + 8 * skala);
    x.bezierCurveTo(114, 202 + 8 * skala, 98, 218 + 8 * skala, 84 - 8 * skala, 200 + 6 * skala);
    x.bezierCurveTo(66 - 10 * skala, 176, 90 - 8 * skala, 118 - 6 * skala, 128, 122 - 10 * skala);
    x.fill();
    for (const [tx, ty, r, v] of [[62, 118, 19, -0.42], [101, 74, 21, -0.14], [155, 74, 21, 0.14], [194, 118, 19, 0.42]]) {
      x.beginPath();
      x.ellipse(tx, ty, r + 7 * skala, r * 1.36 + 7 * skala, v, 0, 7);
      x.fill();
    }
  };
  x.fillStyle = '#000';
  x.fillRect(0, 0, 256, 256);
  x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(2px)';
  rita(1.2, '#f00');
  x.filter = 'blur(3px)';
  rita(0, '#0f0');
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** Vägen som tassarna går: från hunden och sedan genom varje punkt, med höjden där. */
export interface Linje { fran: [x: number, y: number, z: number]; vag: [x: number, z: number, y: number][] }
/** Vägen räknas ut först när en ny rad tassar börjar gå. */
type Linjen = (() => Linje) | null;
/** Hur högt marken ligger under en punkt nära höjden y. null där tassarna inte kan gå, som över vatten. */
export type Mark = (hund: number, x: number, z: number, y: number) => number | null;
interface Gang { punkter: [x: number, z: number, y: number][]; n: number; nasta: number }

/**
 * Doftspåret: tassar som trycks ner en i taget, vänster och höger, som om en osynlig hund gick före och visade vägen.
 * Varje avtryck ligger stilla på marken och bleknar i sin egen takt.
 */
class Rad {
  readonly mesh: THREE.InstancedMesh;
  private data = new THREE.InstancedBufferAttribute(new Float32Array(PER * 2), 2);
  private fodd = Array.from({ length: PER }, () => -99);
  private gang: Gang | null = null;
  private plats = 0;

  constructor(k: Karaktar, tass: THREE.Texture, private nr: number) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.setAttribute('data', this.data);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tass: { value: tass }, farg: { value: new THREE.Color(k.farg) } },
      vertexShader: 'attribute vec2 data;varying vec2 vU;varying vec2 vD;varying vec3 vP;void main(){vU=uv;vD=data;vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}',
      fragmentShader: `${BRUS}uniform sampler2D tass;uniform vec3 farg;varying vec2 vU;varying vec2 vD;varying vec3 vP;
void main(){
  vec3 t=texture2D(tass,vU).rgb;
  float n=n3(vP*9.),ut=smoothstep(.25,.6,t.r),inne=smoothstep(.3,.7,t.g);
  // Ljus kant runt om och en tätare färg i mitten, ojämn som vattenfärg. Avtrycket lyser till när tassen sätts ner.
  vec3 f=mix(vec3(1.,.985,.93),mix(farg,farg*.72,smoothstep(.35,.75,n)*.55),inne);
  f=mix(f,vec3(1.),vD.y*.6);
  // Färgen torkar bort fläckvis när spåret bleknar.
  float a=ut*mix(.82,.95,inne)*smoothstep(0.,.45,vD.x*1.45-n*.45);
  if(a<.01)discard;
  gl_FragColor=vec4(f,a);
  #include <colorspace_fragment>
}`,
    }), PER);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }

  rita(linjen: Linjen, t: number, mark: Mark) {
    if (!linjen) this.gang = null;
    else if (!this.gang || (this.gang.nasta < t && !Number.isFinite(this.gang.n))) {
      const { fran: [x, y, z], vag } = linjen();
      this.gang = { punkter: [[x, z, y], ...vag], n: 0, nasta: t };
    }
    const g = this.gang;
    if (g && g.nasta <= t && Number.isFinite(g.n)) {
      // Så långt längs vägen är nästa tass, och åt vilket håll går det där?
      const f = 0.75 + g.n * STEG;
      let k = 1, kvar = f, bit = 0;
      while (k < g.punkter.length && kvar > (bit = Math.hypot(g.punkter[k][0] - g.punkter[k - 1][0], g.punkter[k][1] - g.punkter[k - 1][1]))) (kvar -= bit), k++;
      if (k >= g.punkter.length || f > LANGST) Object.assign(g, { n: Infinity, nasta: t + VILA });
      else {
        const [ax, az, ay] = g.punkter[k - 1], [bx, bz] = g.punkter[Math.min(g.punkter.length - 1, k + 1)], [cx, cz, cy] = g.punkter[k], hel = Math.hypot(bx - ax, bz - az) || 1;
        const s = g.n % 2 ? 1 : -1, ux = (bx - ax) / hel, uz = (bz - az) / hel, d = new THREE.Object3D(), x = ax + ((cx - ax) * kvar) / bit - uz * s * 0.26, z = az + ((cz - az) * kvar) / bit + ux * s * 0.26, y = mark(this.nr, x, z, Math.max(ay, cy));
        // Över vatten och hål syns ingen tass.
        if (y !== null) {
          d.position.set(x, y + 0.05 + this.plats * 0.0005, z);
          d.rotation.y = Math.atan2(ux, uz) + Math.PI - s * 0.16;
          d.scale.setScalar(0.82);
          d.updateMatrix();
          this.mesh.setMatrixAt(this.plats, d.matrix);
          this.mesh.instanceMatrix.needsUpdate = true;
          this.fodd[this.plats] = t;
          this.plats = (this.plats + 1) % PER;
        }
        g.n++;
        g.nasta = t + TAKT;
      }
    }
    let nagon = false;
    this.fodd.forEach((fodd, i) => {
      const a = t - fodd, syns = a < LIV ? Math.min(1, a / 0.09) * (1 - Math.max(0, (a - LIV * 0.45) / (LIV * 0.55))) : 0;
      nagon ||= syns > 0;
      this.data.setXY(i, syns, Math.max(0, 1 - a / 0.35));
    });
    this.data.needsUpdate = true;
    this.mesh.visible = nagon;
  }
}
export class Doftspar {
  readonly g = new THREE.Group();
  private rader: Rad[];
  constructor(karaktarer: readonly Karaktar[]) {
    const tass = avtryck();
    this.rader = karaktarer.map((k, i) => new Rad(k, tass, i));
    this.g.add(...this.rader.map((r) => r.mesh));
  }
  rita(linjer: Linjen[], t: number, mark: Mark) {
    this.rader.forEach((r, i) => r.rita(linjer[i] ?? null, t, mark));
  }
}
