import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/** Solen: en rund kärna med eld som rinner, och strålar runt om. */
const SOLEN = `${BRUS}uniform float tid,het,puls;varying vec2 vU;
void main(){float r=length(vU)*2.6,v=atan(vU.y,vU.x);
float s=n3(vec3(cos(v)*2.6,sin(v)*2.6,tid*.7))*.6+n3(vec3(cos(v)*7.,sin(v)*7.,tid*1.1+4.))*.4;
vec2 q=vU*2.6;float e=n3(vec3(q*2.1+vec2(0.,-tid*.5),tid*.6))*.65+n3(vec3(q*5.,tid))*.35;
vec3 k=mix(vec3(1.,.99,.88),vec3(1.,.83,.34),smoothstep(.25,.75,e*.7+r*.42));k=mix(k,vec3(1.,.62,.16),smoothstep(.72,1.,r)*.55);
float inne=1.-smoothstep(.97,1.02,r),ut=max(0.,r-1.),glod=exp(-ut*(3.4-1.7*s*het))*(.55+.45*het)+puls*exp(-ut*1.6)*.6;
float str=smoothstep(.62,.8,s)*exp(-ut*1.9)*het;
vec4 c=vec4(mix(vec3(1.,.8,.36),k,inne),max(inne,min(1.,(glod*.8+str*.5)*(1.-smoothstep(1.7,2.5,r)))));
if(c.a<.004)discard;gl_FragColor=c;
#include <colorspace_fragment>
}`;
const VAG = 'varying vec2 vU;void main(){vU=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*m;}';
/** En liten sol som alltid är vänd mot kameran: solbollen i salen, och gnistorna som följer med hundarna efteråt. */
export class Solboll {
  readonly g: THREE.Mesh;
  private u = { tid: tiden, het: { value: 0 }, puls: { value: 0 } };
  constructor() {
    this.g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: VAG, fragmentShader: SOLEN }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 7;
  }
  /** `r` är radien på kärnan, `het` hur långt strålarna når och `puls` ett sken som slår ut när den träffas. */
  satt(r: number, het: number, puls = 0) {
    this.g.visible = r > 0.01;
    this.g.scale.setScalar(Math.max(0.001, r * 2.6));
    this.u.het.value = het;
    this.u.puls.value = puls;
  }
}
