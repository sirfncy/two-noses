import * as THREE from 'three';
import { ARMAR } from '../regler/tittut';
import type { Ubat } from '../regler/vraket';
import { havskontur, havsmaterial } from './havsfarg';
import { Ring } from './ringar';
import { Knippe } from './slangvy';
import type { Vrakmorker } from './vrakmorker';

/**
 * Bläckfiskens tre armar runt dörren till kaptenens hytt. De håller i dörrens kant, och en i taget sträcker sig fram mot ubåten med en lysande spets.
 * Runt spetsen sitter den blå ringen: lys här. Får den ljus på sig slinker armen in genom springan.
 */
const P = Math.PI, { sin } = Math, LED = 13;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Där armarna kommer runt dörrens kant, i vrakets mått. */
const KANT = [10.1, 8.7, 7.2] as const, U0 = -6;

/** Armarna lyser svagt av sig själva, annars syns de inte i mörkret. */
const sjalvlysande = havsmaterial('vrakarm', 'diffuseColor.rgb*=vec3(1.25,1.12,1.35);');

export class Armvy {
  private armar: Knippe;
  private rad = ARMAR.map(() => Array.from({ length: LED }, () => new THREE.Vector3()));
  private sken: THREE.InstancedMesh;
  private ring: Ring;
  private tass = new THREE.Vector3();
  /** Den som senast var framme. Det är den som puttar. */
  private forra = -1;
  /** iMorkret får platsen och styrkan för ljuset längs den arm som är framme, i världen. */
  constructor(private vrak: THREE.Group, private u: Ubat, private iMorkret: Vrakmorker['arm']) {
    const c = new THREE.Color(), LILA = new THREE.Color('#9a63d6'), ROSA = new THREE.Color('#ffc9e6'), SPETS = new THREE.Color('#8ff0ff');
    this.armar = new Knippe(ARMAR.map(() => LED), 8, (_, i, j) => (i > LED - 3 ? SPETS : j === 3 || j === 4 ? ROSA : (i * 3 + j * 5) % 11 < 2 ? c.set('#7d47bd').clone() : LILA), sjalvlysande, havskontur(0.035));
    // Glansen runt spetsen syns också när det är svart.
    this.sken = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vU;varying float vA;void main(){vU=position.xy;vA=instanceMatrix[0].x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;varying float vA;void main(){float r=length(vU),a=pow(max(0.,1.-r),2.2)*min(1.,vA*1.1);gl_FragColor=vec4(vec3(.42,.86,1.)*a*.75,1.);
#include <colorspace_fragment>
}`,
    }), ARMAR.length);
    this.sken.frustumCulled = false;
    this.sken.renderOrder = 6.8;
    this.ring = new Ring(0.62, 'skall', 'hall');
    this.ring.g.rotation.x = P / 2;
    this.ring.g.renderOrder = 7;
    (this.ring.g.material as THREE.Material).depthTest = false;
    vrak.add(this.armar.g, this.sken, this.ring.g);
  }
  rita(t: number, dt: number) {
    const { u, armar, sken } = this, q = u.tittut, syns = u.fas === 'vraket' && u.v > 5 && u.u < 6 && q.slappt.some((s) => s < 0.7), m = new THREE.Matrix4();
    armar.g.visible = sken.visible = syns;
    this.iMorkret.styrka = 0;
    if (!syns) return void this.ring.rita(t, dt, { visa: false, nara: false });
    let visa = false;
    ARMAR.forEach((mal, i) => {
      const borta = q.slappt[i] < 0 ? 0 : mjuk(q.slappt[i] / 0.45), fram = mjuk(q.fram[i]), lyst = i === q.ute && q.lyst > 0, putt = i === this.forra && q.puttade < 0.3 ? sin((q.puttade / 0.3) * P) * 1.5 : 0;
      // Spetsen: hopkrupen runt kanten, eller framme och vinkar.
      const vink = sin(t * 5.2 + i * 2) * 0.14 * fram, hem: [number, number, number] = [U0 + 0.55, KANT[i] + 0.35 * sin(t * 1.3 + i), 1.55];
      const x = hem[0] + (mal.u - hem[0]) * fram - 2.6 * borta + putt, y = hem[1] + (mal.v + vink - hem[1]) * fram, z = hem[2] + (0.95 - hem[2]) * fram;
      this.rad[i].forEach((p, k) => {
        const f = k / (LED - 1), g = 1 - f, a = g * g * g, b = 3 * g * g * f, c = 3 * g * f * f, d = f * f * f;
        // Från rummet bakom, ut runt dörrens framkant och vidare mot spetsen.
        p.set(a * (U0 - 1.6) + b * (U0 - 0.9 - borta) + c * (U0 + 0.4 - 1.8 * borta) + d * x, a * (KANT[i] - 0.5) + b * KANT[i] + c * (KANT[i] + (y - KANT[i]) * 0.35) + d * y, a * 0.2 + b * 2.5 + c * 2.3 + d * z);
        p.y += sin(f * 9 - t * 4 + i) * 0.1 * fram * sin(f * P);
        if (lyst) p.y += sin(t * 60 + k) * 0.03;
      });
      const smal = 1 - borta;
      armar.satt(i, this.rad[i], (k) => (0.24 * (1 - k / (LED + 1.5)) + 0.04 + (k === LED - 1 ? 0.03 : 0)) * Math.max(0.02, smal));
      const s = fram * (1.15 + 0.12 * sin(t * 6)) * (1 - borta);
      sken.setMatrixAt(i, m.makeScale(Math.max(s, 1e-3), Math.max(s, 1e-3), 1).setPosition(x, y, z + 0.2));
      if (i === q.ute) this.forra = i;
      if (i === q.ute) (visa = fram > 0.25), this.tass.set(x, y, z + 0.3);
    });
    sken.instanceMatrix.needsUpdate = true;
    if (visa) this.ring.g.position.copy(this.tass);
    if (this.forra >= 0) {
      const { rot, spets } = this.iMorkret, rad = this.rad[this.forra];
      this.vrak.localToWorld(rot.copy(rad[LED - 7])), this.vrak.localToWorld(spets.copy(rad[LED - 1]));
      this.iMorkret.styrka = mjuk(q.fram[this.forra]);
    }
    this.ring.rita(t, dt, { visa, nara: true, haller: visa && q.lyst > 0 });
  }
  /** Hur mycket dörren står på glänt: lite mer för varje arm som har släppt, och den rycker till när ubåten trycker på. */
  get glant() {
    const { tittut: q } = this.u, n = q.slappt.filter((s) => s > 0.15).length;
    return n && q.kvar ? n * 0.05 + 0.04 * Math.exp(-Math.min(...q.slappt.filter((s) => s >= 0)) * 4) : 0;
  }
}
