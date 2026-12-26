import * as THREE from 'three';

/** Stjärnor av guld som slungas ut i en båge, damm som rullar ut längs golvet och strålar bakom kronan. Allt är platta, målade ytor: ett ritanrop var, och bara medan det syns. */
const { sin, cos, min, max, PI } = Math, STJARNOR = 48, RINGAR = 5;
const slutet = '\n#include <colorspace_fragment>\n}';
interface Gnista { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; v: number; snurr: number; tid: number; liv: number }
interface Rullar { x: number; z: number; r: number; tid: number; liv: number; fro: number }

/** Många likadana rutor i ett anrop. Varje ruta har två rader med tal: `plats` (var och hur stor) och `drag` (resten). */
function rutor(antal: number, horn: string, yta: string, lager: number) {
  const g = new THREE.InstancedBufferGeometry(), ruta = new THREE.PlaneGeometry(2, 2), lista = () => new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4).setUsage(THREE.DynamicDrawUsage), plats = lista(), drag = lista();
  g.setIndex(ruta.index).setAttribute('position', ruta.attributes.position).setAttribute('plats', plats).setAttribute('drag', drag);
  g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 plats,drag;varying vec2 vP;varying vec2 vD;void main(){vP=position.xy;vD=drag.xy;' + horn + '}', fragmentShader: 'varying vec2 vP;varying vec2 vD;' + yta + slutet }));
  m.frustumCulled = false;
  m.renderOrder = lager;
  return { m, satt(rader: [number, number, number, number, number, number][]) {
    rader.forEach(([x, y, z, s, a, b], i) => { plats.setXYZW(i, x, y, z, s); drag.setXYZW(i, a, b, 0, 0); });
    g.instanceCount = rader.length;
    m.visible = rader.length > 0;
    plats.needsUpdate = drag.needsUpdate = true;
  } };
}

export function kattglans(rot: THREE.Object3D) {
  const stjarnor: Gnista[] = [], ringar: Rullar[] = [];
  let nr = 0;
  const slump = () => { const x = sin(++nr * 127.1) * 43758.5453; return x - Math.floor(x); };
  const guld = rutor(STJARNOR, 'float c=cos(drag.x),s=sin(drag.x);vec4 m=modelViewMatrix*vec4(plats.xyz,1.);m.xy+=mat2(c,s,-s,c)*position.xy*plats.w;gl_Position=projectionMatrix*m;', `
float udd(vec2 p,float r,float rf){vec2 k=vec2(.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(k,p),0.)*k;k.x=-k.x;p-=2.*max(dot(k,p),0.)*k;p.x=abs(p.x);p.y-=r;vec2 b=rf*vec2(.587785,.809017)-vec2(0.,1.);float h=clamp(dot(p,b)/dot(b,b),0.,r);return length(p-b*h)*sign(p.y*b.x-p.x*b.y);}
void main(){float d=udd(vP,.6,.52)-.1,a=1.-smoothstep(.13,.18,d);if(a<.02)discard;
vec3 f=mix(vec3(1.,.5,.05),vec3(1.,.86,.4),smoothstep(-.45,.35,vP.y+.35*vP.x));f=mix(f,vec3(1.,.95,.75),vD.y*.28);
gl_FragColor=vec4(mix(f,vec3(.035,.018,.05),smoothstep(.02,.06,d)),a);`, 6);
  const damm = rutor(RINGAR, 'gl_Position=projectionMatrix*modelViewMatrix*vec4(plats.xyz+vec3(position.x,0.,-position.y)*plats.w,1.);', `
float tuss(float n,float r,float a,float q){float k=mod(n,q),h=fract(sin(k*12.98+vD.y+q)*4375.85),g=fract(h*57.3),w=(n+.5+(h-.5)*.9)/q*6.28318-3.14159;return length(vP-vec2(cos(w),sin(w))*(r+(g-.5)*.16))-mix(.12,.03,a)*(.45+.95*h);}
float rad(float r,float a,float q){float n=floor((atan(vP.y,vP.x)+3.14159)/6.28318*q);return min(tuss(n,r,a,q),min(tuss(n-1.,r,a,q),tuss(n+1.,r,a,q)));}
void main(){float a=vD.x,r=mix(.2,.84,1.-pow(1.-a,2.6)),d=min(rad(r,a,23.),rad(r*.9,a,17.)),bort=1.-smoothstep(.35,1.,a),k=(1.-smoothstep(-.01,.012,d))*.8,dis=smoothstep(r-.45,r,length(vP))*(1.-smoothstep(r,r+.1,length(vP)))*.3;
k=max(k,dis)*bort;if(k<.015)discard;gl_FragColor=vec4(mix(vec3(.95,.74,.5),vec3(.62,.36,.24),smoothstep(-.03,-.008,d)*step(d,.012)),k);`, 3);
  const u = { farg: { value: new THREE.Color('#ffc845') }, styrka: { value: 0 }, r: { value: 9 }, bak: { value: 0 }, t: { value: 0 } };
  const stralar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'uniform float r,bak;varying vec2 vP;void main(){vP=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xyz*=1.+bak/length(m.xyz);m.xy+=position.xy*r;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 farg;uniform float styrka,t;varying vec2 vP;void main(){float l=length(vP),a=atan(vP.y,vP.x),f=max(0.,1.-l);
float s=smoothstep(.35,.6,.5+.5*sin(a*9.+t*.45))*.6+smoothstep(.45,.75,.5+.5*sin(a*5.-t*.3+1.))*.45;gl_FragColor=vec4(farg*styrka*(s*f*f*.9+f*f*f*.5)*smoothstep(-.6,.1,vP.y),1.);` + slutet,
  }));
  stralar.frustumCulled = false;
  stralar.renderOrder = 4;
  rot.add(guld.m, damm.m, stralar);
  return {
    stralar, u,
    /** Slungar ut `n` stjärnor från en punkt. */
    stjarnor(x: number, y: number, z: number, n: number, fart: number, stor = 1) {
      for (let i = 0; i < n; i++) {
        if (stjarnor.length >= STJARNOR) stjarnor.shift();
        const v = ((i + slump() * 0.7) / n) * PI * 2, f = fart * (0.6 + 0.6 * slump());
        stjarnor.push({ x, y, z, vx: cos(v) * f, vy: fart * (0.35 + 0.8 * slump()), vz: sin(v) * f * 0.55 + 1.5, s: (0.26 + 0.24 * slump()) * stor, v: slump() * 6, snurr: (slump() - 0.5) * 9, tid: 0, liv: 0.85 + 0.5 * slump() });
      }
    },
    /** En ring av damm som rullar ut längs golvet, som mest `r` meter från mitten. */
    damm(x: number, z: number, r: number, liv = 0.75) { if (ringar.length >= RINGAR) ringar.shift(); ringar.push({ x, z, r, tid: 0, liv, fro: slump() * 40 }); },
    rita(t: number, dt: number) {
      u.t.value = t;
      stralar.visible = u.styrka.value > 0.01;
      for (const g of stjarnor) {
        g.tid += dt; g.vy -= 13 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.v += g.snurr * dt;
        if (g.y < 0.3 && g.vy < 0) (g.y = 0.3), (g.vy *= -0.45), (g.vx *= 0.7), (g.vz *= 0.7);
      }
      for (const q of ringar) q.tid += dt;
      for (const l of [stjarnor, ringar]) for (let i = l.length - 1; i >= 0; i--) if (l[i].tid >= l[i].liv) l.splice(i, 1);
      guld.satt(stjarnor.map((g, i) => [g.x, g.y, g.z, g.s * min(1, g.tid * 9 + 0.2) * min(1, max(0, (g.liv - g.tid) * 3.2)), g.v, (i % 3) / 2]));
      damm.satt(ringar.map((q) => [q.x, 0.13, q.z, q.r, q.tid / q.liv, q.fro]));
    },
  };
}
