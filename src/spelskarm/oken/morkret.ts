import * as THREE from 'three';

/** Ögon som lyser i mörkret, två och två, alltid vända mot kameran. De lyser av sig själva och göms bara av det som står framför. */
export class Ogon {
  readonly g: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute;
  private b: THREE.InstancedBufferAttribute;
  constructor(readonly antal: number) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('plats', this.a).setAttribute('hur', this.b);
    g.instanceCount = antal;
    this.g = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 plats,hur;varying vec2 vU;varying vec4 vH;varying float vD;void main(){vU=position.xy*vec2(1.25,.8);vH=hur;vec4 mv=viewMatrix*vec4(plats.xyz,1.);vD=-mv.z;mv.xy+=vU*plats.w*step(.01,hur.x);gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying vec2 vU;varying vec4 vH;varying float vD;void main(){if(vH.x<.01)discard;
vec2 p=vec2(abs(vU.x)-.5,vU.y);p.y+=p.x*p.x*.35;float o=.42*min(1.,vH.x),d=length(p/vec2(.36,o));
vec3 c=vH.w<.5?vec3(.86,1.,.36):vH.w<1.5?vec3(1.,.74,.22):vH.w<2.5?vec3(.55,.85,1.):vec3(1.,.95,.8);
vec2 q=vec2(vU.x-sign(vU.x)*.5,vU.y)-vH.yz*vec2(.16,.12);float pu=length(q/vec2(vH.w>1.5?.2:.13,.24)),gl=length(q-vec2(-.06,.09));
c=mix(c,vec3(.08,.03,.1),1.-smoothstep(.86,1.02,pu));c=mix(c,vec3(1.),1.-smoothstep(.05,.08,gl));
float a=1.-smoothstep(.9,1.,d),sk=exp(-max(0.,d-1.)*3.6)*.32*min(1.,vH.x*1.6);
gl_FragColor=vec4(mix(vec3(1.,.8,.35),c,a),max(a,sk)*(1.-smoothstep(24.,34.,vD)));
#include <colorspace_fragment>
}`,
    }));
    this.g.frustumCulled = false;
    this.g.renderOrder = 6;
  }
  /** `oppet` är hur mycket de blundar inte, från 0 till 1. `ton` är 0 gulgrön, 1 bärnsten, 2 blå och 3 ljus. */
  satt(i: number, p: THREE.Vector3, r: number, oppet: number, bx: number, by: number, ton: number) {
    this.a.setXYZW(i, p.x, p.y, p.z, r);
    this.b.setXYZW(i, oppet, bx, by, ton);
  }
  klart() {
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
}

/** Ljus som tar över hela bilden, när man kommer ut ur mörkret rakt i solen. */
export function blandning() {
  const u = { styrka: { value: 0 } }, g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform float styrka;varying vec2 vU;void main(){float d=length(vU*vec2(.8,1.)-vec2(0.,.25));gl_FragColor=vec4(mix(vec3(1.,.98,.9),vec3(1.,.86,.55),smoothstep(.2,1.4,d)),clamp(styrka*1.5-smoothstep(.1,1.5,d)*(1.-styrka)*.9,0.,.97));\n#include <colorspace_fragment>\n}',
  }));
  g.frustumCulled = false;
  g.renderOrder = 60;
  g.visible = false;
  return { g, satt(v: number) { u.styrka.value = v; g.visible = v > 0.012; } };
}
/** Dagsljuset i slutet av grottan: en skiva av ljus som är starkast upptill. */
export function dagsljus(b: number, h: number) {
  const u = { styrka: { value: 0 } }, g = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float styrka;varying vec2 vU;void main(){vec2 p=(vU-vec2(.5,.52))*2.;float d=length(p*vec2(1.,.9));gl_FragColor=vec4(mix(vec3(1.,.985,.9),vec3(1.,.8,.42),smoothstep(.1,1.05,d)),styrka*(1.-smoothstep(.72,1.08,d)));\n#include <colorspace_fragment>\n}',
  }));
  g.renderOrder = 6;
  return { g, u };
}
