import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import { BRUS, glsl } from './former';

const RAD = INST.forma.radie;
/** Så länge vågen syns, i sekunder. */
const TID = 0.75;

/**
 * Förmågan som en mjuk våg av färg över marken. Den stannar precis där förmågan tar slut, lika långt för båda.
 * Kanten är vågig för skallet och droppformad för klibbet. Färg bär aldrig ensam betydelsen.
 */
export class Vagring {
  readonly g = new THREE.Group();
  private u = { gick: { value: 1 }, kvar: { value: 0 }, tid: { value: 0 } };
  private t = 9;
  private kvar = 0;

  constructor(k: Karaktar) {
    const yta = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * RAD + 1.4, 2 * RAD + 1.4).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `${BRUS}uniform float gick,kvar,tid;varying vec2 vP;
vec4 lagg(vec4 u,vec3 f,float a){return vec4(mix(u.rgb,f,a),u.a+a*(1.-u.a));}
void main(){
  float r=length(vP),v=atan(vP.y,vP.x),n=n3(vec3(vP*1.3,1.));
  float form=${k.form === 'vag' ? 'sin(v*12.)*.12' : '(abs(sin(v*7.))-.6)*.26'};
  float ut=1.-pow(1.-gick,3.),R=mix(.3,${(RAD - 0.1).toFixed(2)},ut),slut=1.-smoothstep(.45,1.,gick),q=r-R-form*ut;
  vec3 farg=${glsl(k.farg)},ljus=mix(farg,vec3(1.),.72);
  vec4 c=vec4(ljus,0.);
  // En bred, mjuk tvätt som är tätast ute vid kanten, och en smal ljus rand längst ut.
  float inne=1.-smoothstep(-.06,.06,q);
  c=lagg(c,mix(ljus,farg,.65),inne*smoothstep(-2.6,.1,q)*(.55+.35*n)*slut);
  c=lagg(c,vec3(1.,.98,.92),(1.-smoothstep(.04,.13,abs(q+.1)))*.9*slut);
  // Så länge klibbet hålls ligger gränsen kvar som en streckad ring.
  c=lagg(c,farg,(1.-smoothstep(.05,.1,abs(r-${(RAD - 0.12).toFixed(2)})))*smoothstep(-.1,.1,sin(v*30.+tid*1.5))*kvar*.85);
  if(c.a<.01)discard;
  gl_FragColor=c;
  #include <colorspace_fragment>
}`,
      }),
    );
    yta.position.y = 0.12;
    yta.renderOrder = 2;
    yta.frustumCulled = false;
    this.g.add(yta);
  }
  borja() {
    this.t = 0;
  }
  /** y är marken under hunden. */
  rita(x: number, y: number, z: number, haller: boolean, t: number, dt: number) {
    this.t += dt;
    const gick = Math.min(1, this.t / TID);
    this.kvar += ((haller ? 1 : 0) - this.kvar) * Math.min(1, dt * 10);
    this.g.visible = gick < 1 || this.kvar > 0.02;
    this.g.position.set(x, y, z);
    this.u.gick.value = gick;
    this.u.kvar.value = this.kvar;
    this.u.tid.value = t;
  }
}
