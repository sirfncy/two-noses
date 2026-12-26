import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { BRUS, glsl, tiden } from './former';
import type { Hund } from './hund';

/**
 * Hundens ring när den simmar. På botten står den i ringen som vanligt, men när den lyfter följer ringen med, tätt under tassarna, som en glödande simring i dess färg.
 * Kvar på botten blir bara en liten mjuk skugga, så att man ser vad den är ovanför.
 */
export class Simring {
  readonly m: THREE.Mesh;
  private u = { hur: { value: 0 }, tid: tiden };
  constructor(private hund: Hund, k: Karaktar) {
    const s = k.kropp.radie * 5;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float hur,tid;varying vec2 vP;
void main(){float r=length(vP)/${(k.kropp.radie * 1.62).toFixed(3)},v=atan(vP.y,vP.x);
// Kanten vaggar lite, som allt annat i vattnet.
r*=1.+.035*sin(v*3.+tid*2.1)+.02*sin(v*5.-tid*2.7);
float ring=smoothstep(.8,.84,r)*(1.-smoothstep(1.,1.04,r)),ljus=smoothstep(.77,.8,r)*(1.-smoothstep(.83,.86,r)),glod=smoothstep(.45,.95,r)*(1.-smoothstep(1.,1.5,r));
vec3 f=mix(${glsl(k.farg)}*1.06,vec3(1.),ljus*.55);
float a=max(ring,glod*glod*.42)*hur;if(a<.01)discard;
gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }));
    this.m.renderOrder = 2;
    this.m.position.y = -0.04;
    hund.f.g.add(this.m);
  }
  /** sim är hur mycket den simmar, från 0 på botten till 1. Slår den en kullerbytta tonar ringen bort, för den ska ligga under tassarna. I en scen syns den inte alls. */
  rita(sim: number, film = false) {
    const m = this.hund.m.material as THREE.MeshBasicMaterial, { x, z } = this.hund.f.g.quaternion, upp = 1 - 2 * (x * x + z * z), hur = film ? 0 : sim * Math.max(0, Math.min(1, (upp - 0.45) / 0.3));
    this.u.hur.value = hur;
    this.m.visible = hur > 0.01;
    m.opacity = 1 - 0.55 * sim;
    if (sim > 0.01) this.hund.m.scale.multiplyScalar(1 - 0.35 * sim);
  }
}
