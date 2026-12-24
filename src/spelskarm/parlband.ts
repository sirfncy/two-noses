import * as THREE from 'three';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import type { Fard } from './fard';
import { boll } from './former';
import { Flock, havsmaterial, LJUS, parlljus } from './havsfarg';
import { PARLOR } from './parlfarg';
import type { Slangvy } from './slangvy';
import type { Munnen } from './snackor';

/**
 * Pärlorna. De ligger i snäckorna, flyger till slangen mellan hundarna och sitter där som ett halsband. Skenet från dem lyser upp botten, väcker porten och lockar hajen.
 * När hundarna har hoppat ner i ubåten rullar de in i lyktan, en i taget, och blir ljuset i den.
 */
const P = Math.PI, { sin } = Math, T = INST.hav.ubat.parlorna;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Hur stor en pärla är, och var på slangen den sitter: på vilken hunds gren och så många meter från delningen. */
const R = 0.27, PLATS: readonly [gren: number, langt: number][] = [[0, 0.66], [0, 0], [1, 0.66]];
/** Pärlemor: hundarnas ljus glider över ytan, med en vit glans snett uppifrån och en mjuk kant i en annan ton. */
const parlfarg = havsmaterial('parla', `vec3 pn=normalize(vNormal);float upp=dot(pn,normalize(vec3(-.4,.72,.56))),kant=1.-abs(pn.z);
diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.92,.86,.98),vec3(1.,.97,.93),smoothstep(-.1,.95,upp)*.62);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb.brg*.4+.62,smoothstep(.45,.95,kant)*.38);
totalEmissiveRadiance+=diffuseColor.rgb*.42+vec3(1.)*smoothstep(.93,.965,upp)*.5;
${LJUS}`);

export class Parlband {
  readonly g = new THREE.Group();
  /** Var varje pärla är just nu, i världen. */
  readonly plats = PLATS.map(() => new THREE.Vector3());
  private kulor = new Flock(boll(R, '#ffffff', 20), PLATS.length, 0.03, PARLOR, parlfarg);
  private sken: THREE.InstancedMesh;
  private styrka = new THREE.InstancedBufferAttribute(new Float32Array(PLATS.length), 1);
  /** Var pärlan var när den lossnade från slangen. */
  private slapp = PLATS.map(() => new THREE.Vector3());
  private mun = new THREE.Vector3();
  /** Blixten när ett öga i porten får syn på den, och när den landar i lyktan. */
  private blixt = PLATS.map(() => 0);
  private sett: boolean[];
  private ilykta = PLATS.map(() => false);
  private ljus = 0;

  constructor(private hav: Havet, private munnar: readonly Munnen[], private bubblor: Bubblor) {
    this.sett = [...hav.revet.ogon];
    const yta = new THREE.PlaneGeometry(2, 2).setAttribute('styrka', this.styrka);
    this.sken = new THREE.InstancedMesh(yta, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float styrka;varying vec2 vU;varying vec4 vF;void main(){vU=position.xy;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);vF=vec4(instanceColor,styrka*smoothstep(3.,7.,-mv.z));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying vec2 vU;varying vec4 vF;void main(){float d=length(vU),a=pow(max(0.,1.-d),2.4)*vF.a;gl_FragColor=vec4(mix(vF.rgb,vec3(1.,.95,.9),.35*a),a);
#include <colorspace_fragment>
}`,
    }), PLATS.length);
    PARLOR.forEach((f, i) => this.sken.setColorAt(i, new THREE.Color(f)));
    this.sken.frustumCulled = false;
    this.sken.renderOrder = 4;
    this.g.add(this.kulor.g, this.sken);
  }

  /** Ropa på den när slangen och ubåten har ritats, för pärlorna sitter fast i dem. */
  rita(slang: Slangvy, fard: Fard | null, t: number, dt: number) {
    const { revet, ubat } = this.hav, m = new THREE.Matrix4(), farg = new THREE.Color(), mitt = new THREE.Vector3(), start = !ubat || ubat.fas === 'vantar' ? -1 : ubat.fas === 'start' ? ubat.tid : 99;
    let n = 0, burna = 0;
    revet.snackor.forEach((q, i) => {
      const p = this.plats[i], [gren, langt] = PLATS[i], till = INST.hav.pussel.parlaTid, gap = this.munnar[i](this.mun);
      let s = 1, glod = 0;
      if (!q.tagen) {
        // I snäckan: den syns och lyser genom glipan.
        if (gap < 0.1 || Math.abs(this.hav.v.hundar[0].z - q.z) > 50) return;
        p.copy(this.mun);
        s = 1.05;
        glod = 0.5 * mjuk((gap - 0.1) / 0.3);
      } else {
        const f = klam(q.tid / till), e = mjuk(f), I = start < 0 ? -1 : (start - T.fran - i * T.mellan) / T.tid;
        if (start < 0) {
          slang.langs(gren, langt, R, p);
          if (f < 1) p.lerpVectors(this.mun, p.clone(), e), (p.y += sin(f * P) * 1.9);
          this.slapp[i].copy(p);
          if (f < 1 && Math.random() < 0.5) this.bubblor.ny(p.x, p.y, p.z, 0.05 + Math.random() * 0.06, 0.4);
        } else if (I < 0) {
          // Slangen far upp mot ytan. Pärlorna hänger kvar i vattnet och väntar på sin tur.
          p.copy(this.slapp[i]).y += sin(start * 3 + i) * 0.12;
        } else if (fard) {
          // Ner längs en båge, in i lyktan. Där inne är de mindre, så att alla tre får plats.
          const k = mjuk(I);
          fard.form.iLyktan(i, p);
          if (I < 1) p.lerpVectors(this.slapp[i], p.clone(), k), (p.y += sin(klam(I) * P) * 0.7), (p.z += sin(klam(I) * P) * 1.2);
          if (I >= 1 && !this.ilykta[i]) (this.ilykta[i] = true), start < 90 && ((this.blixt[i] = 1), this.bubblor.moln(p.x, p.y, p.z + 0.3, 5, 0.08, 0.9));
          s = 1 - 0.5 * mjuk((I - 0.55) / 0.45);
          if (!fard.form.g.visible) return;
        }
        s *= 1 + 0.3 * sin(f * P);
        glod = 0.52 + 0.08 * sin(t * 2 + i * 1.7) + 0.5 * sin(f * P);
        if (revet.ogon[i] && !this.sett[i]) (this.sett[i] = true), (this.blixt[i] = 1);
        burna += e;
        mitt.addScaledVector(p, e);
      }
      this.blixt[i] = Math.max(0, this.blixt[i] - dt * 0.9);
      const b = this.blixt[i] ** 2;
      s *= 1 + 0.35 * b;
      this.kulor.m.setMatrixAt(n, m.makeScale(s, s, s).setPosition(p));
      this.kulor.m.setColorAt(n, farg.set(PARLOR[i]));
      const S = (1.25 + 1.5 * b) * (0.6 + 0.4 * s);
      this.sken.setMatrixAt(n, m.makeScale(S, S, S).setPosition(p.x, p.y, p.z + 0.1));
      this.sken.setColorAt(n, farg);
      this.styrka.setX(n++, glod + b);
    });
    this.kulor.klar(n);
    this.kulor.m.instanceColor!.needsUpdate = true;
    this.sken.count = n;
    this.sken.visible = n > 0;
    this.styrka.needsUpdate = this.sken.instanceMatrix.needsUpdate = this.sken.instanceColor!.needsUpdate = true;
    // Ett enda ljus för alla, mitt emellan dem. Tre lyser starkare än en, och i lyktan tar lampan över.
    const styrka = burna ? (0.42 + 0.19 * burna) * (0.94 + 0.06 * sin(t * 2.1)) * (start > 90 ? 0.4 : 1) + Math.max(...this.blixt) * 0.4 : 0;
    this.ljus += (styrka - this.ljus) * Math.min(1, dt * 5);
    if (burna) mitt.divideScalar(burna), parlljus.parl.value.set(mitt.x, mitt.y - 0.4, mitt.z, this.ljus);
    else parlljus.parl.value.w = 0;
  }
}
