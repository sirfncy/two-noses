import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/** Små lågor i tre toner, som fladdrar i sin skuggare. Alla ritas i ett anrop och är alltid vända mot kameran. */
const LAGA = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden },
  vertexShader: `uniform float tid;attribute vec4 plats;attribute vec2 hur;varying vec2 vU;varying vec3 vS;
void main(){vU=position.xy;vS=vec3(plats.w,plats.x*3.1+plats.z,hur.y);vec4 mv=viewMatrix*vec4(plats.xyz,1.);mv.xy+=position.xy*vec2(.7,1.04)*(.4+.6*plats.w)*hur.x;gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `${BRUS}uniform float tid;varying vec2 vU;varying vec3 vS;
void main(){vec2 p=vU;float f=n3(vec3(p.x*2.4+vS.y,p.y*2.6-tid*3.4,vS.y))-.5;p.x+=f*.5*smoothstep(-.6,.9,p.y);float h=.5+.5*p.y,b=.62*sqrt(max(0.,h))*pow(max(0.,1.-h),.62)*1.9,d=abs(p.x)/max(b,.001);
if(vS.x<.02||h<=0.||d>1.)discard;
vec3 c=mix(vec3(1.,.93,.58),vec3(1.,.62,.09),smoothstep(.12,.52,d*.9+h*.42));c=mix(c,vec3(1.,.27,.035),smoothstep(.5,.9,d*.86+h*.34));
// Den som snart slocknar är röd och glöder mest vid roten.
c=mix(c,mix(vec3(1.,.55,.2),vec3(.82,.13,.07),smoothstep(.1,.8,h+d*.3)),vS.z);
gl_FragColor=vec4(c,smoothstep(1.,.86,d)*smoothstep(0.,.2,vS.x));
#include <colorspace_fragment>
}`,
});
export class Lagor {
  readonly g: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute;
  private h: THREE.InstancedBufferAttribute;
  /** `storlek` är hur stora lågorna är från början. */
  constructor(platser: [number, number, number][], storlek = 1) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(Float32Array.from(platser.flatMap((p) => [...p, 0])), 4).setUsage(THREE.DynamicDrawUsage);
    this.h = new THREE.InstancedBufferAttribute(Float32Array.from(platser.flatMap(() => [storlek, 0])), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('plats', this.a).setAttribute('hur', this.h);
    g.instanceCount = platser.length;
    this.g = new THREE.Mesh(g, LAGA());
    this.g.frustumCulled = false;
    this.g.renderOrder = 7;
  }
  /** Hur hög lågan är, från 0 till 1, och hur röd den är. */
  satt(i: number, styrka: number, rod = 0) {
    if (this.a.getW(i) === styrka && this.h.getY(i) === rod) return;
    this.a.setW(i, styrka);
    this.h.setY(i, rod);
    this.a.needsUpdate = this.h.needsUpdate = true;
  }
  /** Flyttar en låga som någon bär. */
  flytta(i: number, p: THREE.Vector3, storlek: number) {
    this.a.setXYZ(i, p.x, p.y, p.z);
    this.h.setX(i, storlek);
    this.a.needsUpdate = this.h.needsUpdate = true;
  }
}
