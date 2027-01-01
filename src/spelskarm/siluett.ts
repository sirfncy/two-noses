import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { BRUS, dimma, tiden } from './former';
import type { Hund } from './hund';
import { VEMFARG } from './ringar';

/** Så mycket närmare kameran, i meter, måste något vara för att räknas som i vägen. Annars syns siluetten genom gräset och snön som tassarna står i. */
const FRAMFOR = { liten: 1.1, stor: 1.5 } as const;
/** Efter himlen, som ritas sist av det som är tätt. Hundarna kommer direkt efter siluetterna. */
const ORDNING = 20;
/** Hur mycket av hundens färg som syns genom det som är i vägen. */
const STYRKA = 0.62;

/**
 * Hamnar en hund bakom en sten, en mur eller en maskin syns den ändå, som en platt siluett i sin egen färg. Det gäller i alla kapitel och för allt som står i vägen, så ingen tappar bort sin hund.
 * Siluetten är en enda form som följer kroppens delar, och den kostar ett ritanrop för varje hund. Den ligger på ett enda djup, så att benen inte lyser igenom kroppen. En hund som skyms av den andra får ingen siluett.
 */
export class Siluett {
  readonly g: THREE.Mesh;
  private delar: THREE.Mesh[];
  private readonly mitt = new THREE.Vector3();

  constructor(k: Karaktar, private hund: Hund, nr: number) {
    const { f } = hund;
    this.delar = [f.kropp.children[0], f.huvud.children[0], f.svans, ...f.oron.map((q) => q.m), ...f.ben.map((q) => q.m)] as THREE.Mesh[];
    const p: number[] = [], del: number[] = [], index: number[] = [];
    this.delar.forEach((m, n) => {
      const g = (m.geometry.userData.grov ?? m.geometry) as THREE.BufferGeometry, a = g.attributes.position, bas = p.length / 3;
      for (let i = 0; i < a.count; i++) p.push(a.getX(i), a.getY(i), a.getZ(i)), del.push(n);
      if (g.index) for (let i = 0; i < g.index.count; i++) index.push(bas + g.index.getX(i));
      else for (let i = 0; i < a.count; i++) index.push(bas + i);
    });
    const form = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setAttribute('del', new THREE.Float32BufferAttribute(del, 1)).setIndex(index);
    const material = new THREE.ShaderMaterial({
      // Den räknas som tät, fast den blandas med det som finns under. Då ritas den efter allt som kan skymma men före hundarna, och syns aldrig genom vännen.
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      depthFunc: THREE.GreaterDepth, depthWrite: false, side: THREE.DoubleSide, fog: false,
      // Varje bildpunkt färgas bara en gång, även där flera delar av kroppen ligger bakom varandra.
      stencilWrite: true, stencilRef: nr + 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
      uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt, delar: { value: this.delar.map(() => new THREE.Matrix4()) }, farg: { value: new THREE.Color(VEMFARG[k.formaga]) }, mitten: { value: this.mitt }, fram: { value: FRAMFOR[k.storlek] } },
      vertexShader: `uniform mat4 delar[${this.delar.length}];uniform vec3 mitten;uniform float fram;attribute float del;varying float vD;varying vec3 vV;
void main(){vec4 v=delar[int(del+.5)]*vec4(position,1.);vV=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;
vD=max(.8,-(viewMatrix*vec4(mitten,1.)).z-fram);vec4 d=projectionMatrix*vec4(0.,0.,-vD,1.);gl_Position.z=d.z/d.w*gl_Position.w;}`,
      fragmentShader: `${BRUS}uniform vec3 farg;uniform float dn,dl;varying float vD;varying vec3 vV;
void main(){gl_FragColor=vec4(farg*(.9+.2*n3(vV*5.)),${STYRKA}*(1.-smoothstep(dn,dl,vD)));
#include <colorspace_fragment>
}`,
    });
    this.g = new THREE.Mesh(form, material);
    this.g.frustumCulled = false;
    this.g.renderOrder = ORDNING;
    f.g.traverse((o) => (o instanceof THREE.Mesh) && (o.renderOrder = ORDNING + 1));
    // Först här står alla delar där de ska vara i bilden.
    this.g.onBeforeRender = () => {
      this.delar.forEach((m, n) => (material.uniforms.delar.value[n] as THREE.Matrix4).copy(m.matrixWorld));
      this.mitt.setFromMatrixPosition(f.kropp.matrixWorld);
      material.uniforms.fram.value = (this.rider ? 4 : FRAMFOR[k.storlek]) * Math.max(1, f.g.scale.y);
      material.uniformsNeedUpdate = true;
    };
  }

  /** Rider hunden på något får det skymma benen, för den sitter ju på det. Då räknas bara det som är långt framför. */
  private rider = false;
  /** I en scen, och när hunden själv inte finns i bild, syns den inte heller genom något. */
  rita(av: boolean, rider: boolean) {
    this.rider = rider;
    this.g.visible = !av && this.hund.f.g.visible;
  }
}
