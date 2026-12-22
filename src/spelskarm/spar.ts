import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { BRUS } from './former';

const PER = 20, STEG = 0.72, TAKT = 0.15, LIV = 2.3, VILA = 0.8, LANGST = 11;

/** Ett tassavtryck, målat för hand: rött = avtrycket, grönt = den ljusa kanten i pälsfärgens ton, blått = spelarens form i trampdynan. */
function avtryck(form: Karaktar['form']) {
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
  x.filter = 'blur(1px)';
  x.strokeStyle = x.fillStyle = '#00f';
  x.lineWidth = 9;
  x.lineCap = 'round';
  x.beginPath();
  if (form === 'vag') {
    for (let i = 0; i <= 40; i++) x.lineTo(102 + i * 1.3, 168 + Math.sin((i / 40) * Math.PI * 4) * 8);
    x.stroke();
  } else {
    x.moveTo(128, 142);
    x.bezierCurveTo(136, 160, 146, 168, 146, 178);
    x.arc(128, 178, 18, 0, Math.PI);
    x.bezierCurveTo(110, 168, 120, 160, 128, 142);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export interface Linje { fran: [number, number, number]; till: [number, number] }
interface Gang { fran: [number, number, number]; till: [number, number]; n: number; nasta: number }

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

  constructor(k: Karaktar) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    g.setAttribute('data', this.data);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tass: { value: avtryck(k.form) }, farg: { value: new THREE.Color(k.farg) } },
      vertexShader: 'attribute vec2 data;varying vec2 vU;varying vec2 vD;varying vec3 vP;void main(){vU=uv;vD=data;vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*modelViewMatrix*p;}',
      fragmentShader: `${BRUS}uniform sampler2D tass;uniform vec3 farg;varying vec2 vU;varying vec2 vD;varying vec3 vP;
void main(){
  vec3 t=texture2D(tass,vU).rgb;
  float n=n3(vP*9.),ut=smoothstep(.25,.6,t.r),inne=smoothstep(.3,.7,t.g);
  // Ljus kant runt om och en tätare färg i mitten, ojämn som vattenfärg. Avtrycket lyser till när tassen sätts ner.
  vec3 f=mix(vec3(1.,.985,.93),mix(farg,farg*.72,smoothstep(.35,.75,n)*.55),inne);
  f=mix(f,vec3(1.,.985,.93),smoothstep(.3,.7,t.b)*inne*.85);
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

  rita(l: Linje | null, t: number) {
    if (!l) this.gang = null;
    else if (!this.gang || (this.gang.nasta < t && !Number.isFinite(this.gang.n))) this.gang = { fran: [...l.fran], till: [...l.till], n: 0, nasta: t };
    const g = this.gang;
    if (g && g.nasta <= t && Number.isFinite(g.n)) {
      const dx = g.till[0] - g.fran[0], dz = g.till[1] - g.fran[2], langd = Math.min(LANGST, Math.hypot(dx, dz)), f = 0.75 + g.n * STEG, hel = Math.hypot(dx, dz) || 1;
      if (f > langd) Object.assign(g, { n: Infinity, nasta: t + VILA });
      else {
        const s = g.n % 2 ? 1 : -1, ux = dx / hel, uz = dz / hel, d = new THREE.Object3D();
        d.position.set(g.fran[0] + ux * f - uz * s * 0.26, g.fran[1] + 0.05 + this.plats * 0.0005, g.fran[2] + uz * f + ux * s * 0.26);
        d.rotation.y = Math.atan2(ux, uz) + Math.PI - s * 0.16;
        d.scale.setScalar(0.82);
        d.updateMatrix();
        this.mesh.setMatrixAt(this.plats, d.matrix);
        this.mesh.instanceMatrix.needsUpdate = true;
        this.fodd[this.plats] = t;
        this.plats = (this.plats + 1) % PER;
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
    this.rader = karaktarer.map((k) => new Rad(k));
    this.g.add(...this.rader.map((r) => r.mesh));
  }
  rita(linjer: (Linje | null)[], t: number) {
    this.rader.forEach((r, i) => r.rita(linjer[i] ?? null, t));
  }
}
