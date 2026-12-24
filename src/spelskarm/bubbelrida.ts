import * as THREE from 'three';
import { glsl } from './former';

/** Så lång tid tar det för bubblorna att täcka bilden, och att flyta bort igen. */
export const FYLLS = 0.3, BORT = 0.8;
/** Bubblornas toner: gröngul när hajen rapar, och ljust blå när den nyser. */
const TONER = { rap: ['#8fcf8a', '#d8f0a6'], nys: ['#6fc6e0', '#d6f6f4'] } as const;
const SPALTER = 7, RADER = 4;

const mala = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { f: { value: 0 }, form: { value: 1.78 }, mork: { value: new THREE.Color() }, ljus: { value: new THREE.Color() } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  // Bubblorna sitter i ett ojämnt rutnät, så att de alltid täcker hela bilden när alla är stora.
  fragmentShader: `uniform float f,form;uniform vec3 mork,ljus;varying vec2 vU;
float slumpen(float n){return fract(sin(n*91.7+3.1)*4375.5);}
void main(){
vec2 p=vec2((vU.x-.5)*form,vU.y-.5),cell=vec2(form/${(SPALTER - 1).toFixed(1)},1./${(RADER - 1).toFixed(1)});vec3 farg=vec3(0.);float syns=0.;
for(int i=0;i<${SPALTER * RADER};i++){
float n=float(i),a=slumpen(n),b=slumpen(n+40.),x=mod(n*5.,${SPALTER.toFixed(1)}),y=mod(floor(n*5./${SPALTER.toFixed(1)}),${RADER.toFixed(1)});
vec2 c=vec2((x/${(SPALTER - 1).toFixed(1)}-.5)*form,y/${(RADER - 1).toFixed(1)}-.5)+(vec2(a,b)-.5)*cell*.34;
float stor=length(cell)*(.78+.2*b),in_=smoothstep(0.,1.,clamp((f*1.5-(c.y+.5)*.36-a*.14)/.62,0.,1.)),ut_=clamp((f-1.)*1.7-a*.45-(c.y+.5)*-.12,0.,1.);
float r=stor*in_*(1.-ut_*ut_);
c.y+=(f-1.)*step(1.,f)*(.35+.5*b)-(1.-in_)*.3;c.x+=.03*sin(f*5.+n);
float d=length(p-c)-r;
if(d<0.&&r>.004){
vec2 q=(p-c)/r;
farg=mix(mork,ljus,smoothstep(-.9,.9,q.y*.8-q.x*.35+(a-.5)*.7));
farg=mix(farg,vec3(1.),smoothstep(.2,.14,length((q-vec2(-.42,.46))*vec2(1.,1.5)))*.92);
farg=mix(farg,vec3(1.),smoothstep(.09,.05,length(q-vec2(-.18,.68)))*.92);
farg=mix(${glsl('#1f3a55')},farg,smoothstep(-.006,-.0095,d));
syns=1.;}
}
if(syns<.5)discard;
gl_FragColor=vec4(farg,1.);
#include <colorspace_fragment>
}`,
});

/**
 * Stora bubblor som far upp och täcker hela bilden, och sedan flyter bort. Bakom dem kan kameran byta plats.
 * Den finns från början, så att ingen ny färg behöver göras i ordning mitt i spelet.
 */
export class Bubbelrida {
  readonly m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mala());
  private f = 9;
  constructor() {
    this.m.frustumCulled = false;
    this.m.renderOrder = 60;
    this.m.visible = false;
    this.farg('rap');
  }
  private farg(vad: keyof typeof TONER) {
    this.m.material.uniforms.mork.value.set(TONER[vad][0]);
    this.m.material.uniforms.ljus.value.set(TONER[vad][1]);
  }
  /** Bubblorna börjar stiga. */
  borja(vad: keyof typeof TONER) {
    if (this.f < 1) return;
    this.f = 0;
    this.farg(vad);
  }
  /** Nu måste de täcka hela bilden. */
  tack() {
    if (this.f < 1) this.f = 1;
  }
  get tacker() {
    return this.f >= 1 && this.f < 1.05;
  }
  rita(dt: number, form: number) {
    if (this.f <= 2) this.f += dt / (this.f < 1 ? FYLLS : BORT);
    this.m.visible = this.f < 2;
    this.m.material.uniforms.f.value = this.f;
    this.m.material.uniforms.form.value = form;
  }
}
