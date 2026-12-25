import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/** Små ljusa korn som alltid är vända mot kameran: dammet i en solstråle, svansen efter solbollen och sanden som yr. Alla ritas i ett anrop. */
export class Korn {
  readonly g: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute;
  private f: THREE.InstancedBufferAttribute;
  private c = new THREE.Color();
  private nytt = false;
  /** `sken` lägger ljuset ovanpå det som finns, annars täcker kornen som målarfärg. */
  constructor(readonly antal: number, sken = true) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.f = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4).fill(1), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('plats', this.a).setAttribute('ton', this.f);
    g.instanceCount = antal;
    this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: sken ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 plats,ton;varying vec2 vU;varying vec4 vT;void main(){vU=position.xy;vT=ton;vec4 mv=modelViewMatrix*vec4(plats.xyz,1.);mv.xy+=position.xy*plats.w;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying vec2 vU;varying vec4 vT;void main(){float r=length(vU);if(r>1.||vT.a<.004)discard;${sken ? 'float d=1.-r;gl_FragColor=vec4(vT.rgb*vT.a*(d*d*.7+smoothstep(.42,.2,r)*.7),1.);' : 'gl_FragColor=vec4(vT.rgb,vT.a*smoothstep(1.,.82,r));'}
#include <colorspace_fragment>
}`,
    }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 6;
  }
  satt(i: number, x: number, y: number, z: number, r: number, farg?: string | THREE.Color, styrka = 1) {
    this.a.setXYZW(i, x, y, z, r);
    if (farg !== undefined) { const c = typeof farg === 'string' ? this.c.set(farg) : farg; this.f.setXYZW(i, c.r, c.g, c.b, styrka); }
    else this.f.setW(i, styrka);
    this.nytt = true;
  }
  /** Sist i varje bild. */
  klart() {
    if (!this.nytt) return;
    this.a.needsUpdate = this.f.needsUpdate = true;
    this.nytt = false;
  }
}
/** En rak stråle av solljus uppifrån, som en lång mjuk kil vänd mot kameran. `u.styrka` går från 0 till 1. */
export function strale(h: number, uppe: number, nere: number, farg = '#ffd988') {
  const u = { styrka: { value: 1 }, farg: { value: new THREE.Color(farg) }, tid: { value: 0 } };
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `varying vec2 vU;void main(){vU=vec2(position.x*2.,position.y);float b=mix(${nere.toFixed(2)},${uppe.toFixed(2)},position.y);vec3 o=(modelMatrix*vec4(0.,position.y*${h.toFixed(2)},0.,1.)).xyz,sid=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(o+sid*position.x*b,1.);}`,
    fragmentShader: `uniform float styrka,tid;uniform vec3 farg;varying vec2 vU;void main(){float k=max(0.,1.-abs(vU.x)),s=.75+.25*sin(vU.x*9.+tid*.6+sin(vU.x*23.)*.7);gl_FragColor=vec4(farg*styrka*k*sqrt(k)*s*smoothstep(0.,.12,vU.y)*(.45+.55*vU.y),1.);
#include <colorspace_fragment>
}`,
  }));
  g.frustumCulled = false;
  g.renderOrder = 6;
  return { g, u };
}
/** Sand som rinner i strålar rakt ner, alltid vända mot kameran. Alla ritas i ett anrop. */
export class Stralar {
  readonly g: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute;
  private b: THREE.InstancedBufferAttribute;
  /** `ton` gör sanden mörkare där det är mörkt runt om. */
  constructor(antal: number, ton = 1) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(antal * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('plats', this.a).setAttribute('hur', this.b);
    g.instanceCount = antal;
    this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden },
      vertexShader: 'attribute vec4 plats;attribute vec3 hur;varying vec3 vU;varying vec3 vB;void main(){float y=mix(plats.z,plats.y,position.y);vU=vec3(position.x,y,plats.x*3.7);vB=vec3(hur.y,hur.z,position.y);vec3 sid=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(vec3(plats.x,y,plats.w)+sid*position.x*hur.x*(1.+.45*(1.-position.y)),1.);}',
      fragmentShader: `${BRUS}uniform float tid;varying vec3 vU;varying vec3 vB;void main(){if(vB.x<.01)discard;float n=n3(vec3(vU.x*3.2,vU.y*1.1+tid*8.,vU.z))*.6+n3(vec3(vU.x*8.,vU.y*2.6+tid*13.,vU.z+4.))*.4,k=1.-abs(vU.x),a=smoothstep(.0,.34,k+(n-.5)*.42);
// Ett draperi är glesare och löses upp i båda ändar.
a*=mix(1.,smoothstep(.36,.62,n3(vec3(vU.x*2.4+vU.z,vU.y*.55+tid*4.4,vU.z))+.28*k)*smoothstep(1.,.72,vB.z)*smoothstep(0.,.12,vB.z),vB.y);
vec3 c=mix(vec3(.9,.55,.18),vec3(1.,.83,.45),n);c=mix(c,vec3(1.,.95,.72),smoothstep(.62,.8,n)*.7);gl_FragColor=vec4(c*${ton.toFixed(2)},a*min(1.,vB.x)*.94);
#include <colorspace_fragment>
}`,
    }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 4;
  }
  /** En stråle från `y1` ner till `y0`. `styrka` 0 gömmer den, och `glest` 1 gör den till ett draperi. */
  satt(i: number, x: number, y1: number, y0: number, z: number, bredd: number, styrka: number, glest = 0) {
    this.a.setXYZW(i, x, y1, Math.min(y0, y1), z);
    this.b.setXYZ(i, bredd, styrka, glest);
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
/** Ett band av ljus mellan två punkter, alltid vänt mot kameran. Bredden går från den första till den andra. */
export class Ljusband {
  readonly g: THREE.Mesh;
  private u = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, bredd: { value: new THREE.Vector2(0.1, 0.1) }, styrka: { value: 0 }, farg: { value: new THREE.Color() }, tid: tiden };
  constructor(farg = '#ffd988') {
    this.u.farg.value.set(farg);
    this.g = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 10).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'uniform vec3 a,b;uniform vec2 bredd;varying vec2 vU;void main(){vU=position.xy;vec3 p=mix(a,b,position.y),s=normalize(cross(normalize(b-a),cameraPosition-p));gl_Position=projectionMatrix*viewMatrix*vec4(p+s*position.x*mix(bredd.x,bredd.y,position.y),1.);}',
      fragmentShader: `uniform float styrka,tid;uniform vec3 farg;varying vec2 vU;void main(){float k=max(0.,1.-abs(vU.x));gl_FragColor=vec4(farg*styrka*(k*k*.6+smoothstep(.55,.95,k)*.75)*(.92+.08*sin(vU.y*26.-tid*8.)),1.);
#include <colorspace_fragment>
}`,
    }));
    this.g.frustumCulled = this.g.visible = false;
    this.g.renderOrder = 6;
  }
  satt(a: THREE.Vector3, b: THREE.Vector3, vid: number, till: number, styrka: number) {
    this.g.visible = styrka > 0.01;
    this.u.a.value.copy(a);
    this.u.b.value.copy(b);
    this.u.bredd.value.set(vid, till);
    this.u.styrka.value = styrka;
  }
}
