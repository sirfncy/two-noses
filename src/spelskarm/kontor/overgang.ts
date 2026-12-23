import * as THREE from 'three';

/** En mjuk slöja i en enda färg över hela bilden, för övergångarna mellan slutets delar. Den stänger utifrån och in, och öppnar sig från mitten. */
export class Dis {
  readonly m: THREE.Mesh;
  private u = { farg: { value: new THREE.Color() }, tack: { value: 0 }, form: { value: 1.78 } };
  constructor() {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform vec3 farg;uniform float tack,form;varying vec2 vP;
void main(){float r=length(vP*vec2(form,1.))/length(vec2(form,1.)),h=mix(1.5,-.45,tack);gl_FragColor=vec4(farg,smoothstep(h-.45,h+.45,r));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 80;
    this.m.visible = false;
  }
  /** `tack` är hur mycket som täcks: 0 är inget och 1 är allt. */
  rita(tack: number, farg: THREE.ColorRepresentation, form = innerWidth / innerHeight) {
    this.m.visible = tack > 0.001;
    this.u.tack.value = tack;
    this.u.farg.value.set(farg);
    this.u.form.value = form;
  }
}
/** Morgonljuset i det runda fönstret. Kameran åker in i det utifrån och kommer ut i hallen. */
export const MORGONLJUS = '#cdfaff';
