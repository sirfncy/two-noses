import * as THREE from 'three';
import { storm } from './blastvy';
import type { Varldsvy } from './varldsvy';

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Hur mycket det snöar vid varje z, hur fort det faller och hur mycket det blåser i sidled. */
const VADER: [z: number, mangd: number, fall: number, vind: number][] = [[14, 0.55, 1.1, 0.5], [-60, 0.6, 1.1, 0.6], [-92, 0.16, 0.7, 0.1], [-146, 0.14, 0.6, 0.1], [-160, 0.22, 0.35, 0.25], [-303, 0.26, 0.4, 0.35], [-320, 0.7, 1.3, 1.2], [-358, 0.45, 1.4, 1], [-558, 0.4, 1.2, 0.6], [-748, 0.6, 1.2, 1], [-798, 0.75, 1.5, 1], [-1003, 0.55, 1.4, 0.8], [-1013, 0.12, 0.6, 0.3], [-1038, 0, 0.5, 0.2]];
const LADA = new THREE.Vector3(34, 20, 34), ANTAL = 330;

/** Snö som faller runt kameran. Flingorna slår om i kanten av en låda som följer med, så det räcker med ett ritanrop. */
export class Snofall {
  private m: THREE.Mesh;
  private u = { flytt: { value: new THREE.Vector3() }, mitt: { value: new THREE.Vector3() }, lada: { value: LADA }, mangd: { value: 0 }, tid: { value: 0 }, storm };
  constructor(vy: Pick<Varldsvy, 'rot'>) {
    const g = new THREE.InstancedBufferGeometry(), fro = new Float32Array(ANTAL * 4).map(() => Math.random());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('fro', new THREE.InstancedBufferAttribute(fro, 4));
    g.instanceCount = ANTAL;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 fro;uniform vec3 flytt,mitt,lada;uniform float mangd,tid,storm;varying vec2 vP;varying float vA;
void main(){vP=position.xy;vec3 p=fro.xyz*lada+flytt*(.75+fro.w*.5)+vec3(sin(tid*(.6+fro.x)+fro.y*20.)*.5,0.,cos(tid*(.5+fro.z)+fro.x*20.)*.5);
p=mod(p-mitt+lada*.5,lada)-lada*.5+mitt;vec4 m=viewMatrix*vec4(p,1.);float s=(.035+.05*fro.w*fro.w)*step(fract(fro.w*7.3+fro.x),mangd);
vec3 k=abs(p-mitt)/lada*2.;vA=(1.-smoothstep(.7,1.,max(k.x,max(k.y,k.z))))*smoothstep(1.5,4.,-m.z);
// I storm dras flingorna ut till streck längs vinden.
vec2 w=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xy+vec2(1e-4));m.xy+=(vec2(w.y,-w.x)*position.x+w*position.y*(1.+storm*5.))*s;gl_Position=projectionMatrix*m;}`,
      fragmentShader: 'varying vec2 vP;varying float vA;void main(){float a=(1.-smoothstep(.25,1.,length(vP)))*vA*.9;if(a<.01)discard;gl_FragColor=vec4(.96,.98,1.,a);\n#include <colorspace_fragment>\n}',
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 6;
    vy.rot.add(this.m);
  }
  /** `mangd` är hur mycket det snöar. Utan den bestämmer platsen i kapitlet. */
  rita(kam: THREE.PerspectiveCamera, z: number, t: number, dt: number, mangd?: number) {
    let i = VADER.findIndex(([p]) => z > p);
    if (i < 0) i = VADER.length;
    const a = VADER[Math.max(0, i - 1)], b = VADER[Math.min(VADER.length - 1, i)], f = a === b ? 0 : klam((a[0] - z) / (a[0] - b[0])), v = (k: 1 | 2 | 3) => a[k] + (b[k] - a[k]) * f, u = this.u;
    u.mangd.value += (Math.max(mangd ?? v(1), storm.value) - u.mangd.value) * Math.min(1, dt * 1.5);
    u.tid.value = t;
    u.flytt.value.x += v(3) * dt;
    u.flytt.value.y -= v(2) * dt;
    u.flytt.value.z += storm.value * 13 * dt;
    u.mitt.value.copy(new THREE.Vector3(0, 0, -15).applyQuaternion(kam.quaternion)).add(kam.position);
    this.m.visible = u.mangd.value > 0.01;
  }
}
