import * as THREE from 'three';
import { BRUS, tiden } from '../former';

/**
 * Ljuset från tidsmaskinen på taket: strålar som stiger ur hålet medan kabinen är på väg upp, och ett varmt sken som faller ut över golvet när dörren går upp.
 * `ur` och `ut` är hur starkt de lyser, från 0 till 1. De tonas alltid in och ut, så att inget blinkar.
 */
export function tidsljus(x: number, y: number, z: number, r: number) {
  const ur = { value: 0 }, ut = { value: 0 }, g = new THREE.Group();
  const lage = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending } as const, horn = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const pelare = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.42, r * 0.97, 6.2, 48, 1, true).translate(0, 3.1, 0), new THREE.ShaderMaterial({
    ...lage, uniforms: { tid: tiden, styrka: ur },
    // Mot sidorna, där man ser längs ytan, tunnas strålarna ut. Annars får ljuset en kant som en hink.
    vertexShader: 'varying vec2 vU;varying float vK;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vec2 n=normalize(position.xz),m=normalize(cameraPosition.xz-modelMatrix[3].xz);vK=abs(dot(n,m));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `${BRUS}uniform float tid,styrka;varying vec2 vU;varying float vK;void main(){float a=vU.x*6.2832;vec2 q=vec2(cos(a),sin(a));float s=n3(vec3(q*4.2,tid*.28))*.62+n3(vec3(q*11.,tid*.4+4.))*.38,k=smoothstep(.3,.78,s),h=pow(1.-vU.y,1.7);
gl_FragColor=vec4(mix(vec3(1.,.58,.22),vec3(1.,.86,.52),h)*(.12+k*.88)*h*styrka*smoothstep(.0,.75,vK)*.4,1.);
#include <colorspace_fragment>
}`,
  }));
  // Skenet på golvet är en solfjäder: smal vid dörren och bred längst ut.
  const matta = new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2), p = matta.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getZ(i) + 0.5; p.setXYZ(i, p.getX(i) * (2.1 + u * 5), 0.035, r * 0.94 + u * 5.6); }
  const sken = new THREE.Mesh(matta, new THREE.ShaderMaterial({
    ...lage, uniforms: { tid: tiden, styrka: ut }, vertexShader: horn,
    fragmentShader: `${BRUS}uniform float tid,styrka;varying vec2 vU;void main(){float x=abs(vU.x-.5)*2.,l=1.-vU.y,f=(1.-smoothstep(.45,1.,x))*(1.-smoothstep(.12,1.,l))*smoothstep(0.,.05,l);
f*=.86+.14*n3(vec3(vU*vec2(5.,2.),tid*.5));gl_FragColor=vec4(mix(vec3(1.,.72,.3),vec3(1.,.45,.16),l)*f*styrka*.6,1.);
#include <colorspace_fragment>
}`,
  }));
  for (const m of [pelare, sken]) { m.position.set(x, y, z); m.renderOrder = 6; m.frustumCulled = false; g.add(m); }
  return { g, rita(uppat: number, utat: number) { ur.value = uppat; ut.value = utat; pelare.visible = uppat > 0.004; sken.visible = utat > 0.004; } };
}
