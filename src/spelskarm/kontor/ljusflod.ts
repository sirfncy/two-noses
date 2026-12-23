import * as THREE from 'three';
import { BRUS, glsl, slump, tiden } from '../former';
import { RUM } from './slutrum';

/**
 * Ljuset som väller ut när den sista dörren går upp: breda strålar som växer fram genom springan och ett sken kring karmen.
 * Allt räknas i rummets mått från tröskeln. Dörrbladet står i vägen, så strålarna kommer en efter en från handtagets sida medan det svänger undan.
 */
const [BRED, HOG] = RUM.dorr, HALV = BRED / 2, ANTAL = 15;
/** Solen i fönstret längst in. Därifrån strålar allt. */
const SOL = new THREE.Vector3(0.75, 2.5, -9), V = THREE.Vector3;
/** Hur mycket av ljuset som kommer förbi dörrbladet vid x i öppningen: 0 bakom bladet, 1 fritt. Bladet sitter till vänster och svänger inåt. */
const FORBI = `uniform float vinkel;
float forbi(float x){vec2 kant=vec2(${(-HALV).toFixed(3)}+${BRED.toFixed(3)}*cos(vinkel),-${BRED.toFixed(3)}*sin(vinkel));float r=mix(x,${SOL.x.toFixed(3)},kant.y/${SOL.z.toFixed(3)});return smoothstep(kant.x-.04,kant.x+.3,r);}
`;

/** `styrka` är skenet i öppningen och `stral` strålarna, från 0 till 1. */
export interface Ljusflod { g: THREE.Group; rita(vinkel: number, styrka: number, stral: number): void }
export function ljusfloden(): Ljusflod {
  const g = new THREE.Group(), vinkel = { value: 0 }, styrka = { value: 0 }, stral = { value: 0 };
  // ---------- Strålarna ----------
  const plats: number[] = [], uv: number[] = [], fran: number[] = [], nr: number[] = [], index: number[] = [], AXEL = new V(-0.1, 0.12, 1).normalize();
  for (let i = 0; i < ANTAL; i++) {
    // Jämnt spridda runt öppningens kant och en bit in, aldrig två lika.
    const v = ((i + 0.2 + slump(i, 3) * 0.6) / ANTAL) * 2 * Math.PI, ut = 0.55 + slump(i, 5) * 0.42, a = new V(Math.cos(v) * HALV * ut, HOG * 0.52 + Math.sin(v) * HOG * 0.48 * ut, 0.2);
    const mot = a.clone().sub(SOL).normalize(), sida = new V().crossVectors(AXEL, mot).normalize(), l = 3.2 + slump(i, 7) * 2.6, b = 0.1 + slump(i, 9) * 0.16, slut = a.clone().addScaledVector(mot, l);
    for (const [p, w, u, s] of [[a, b, 0, -1], [a, b, 0, 1], [slut, b * 3.4, 1, -1], [slut, b * 3.4, 1, 1]] as const) {
      const q = p.clone().addScaledVector(sida, w * s);
      plats.push(q.x, q.y, q.z); uv.push(s, u); fran.push(a.x); nr.push(i);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', new THREE.Float32BufferAttribute(plats, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setAttribute('fran', new THREE.Float32BufferAttribute(fran, 1)).setAttribute('nr', new THREE.Float32BufferAttribute(nr, 1)).setIndex(index);
  const ljus = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as const;
  const stralar = new THREE.Mesh(f, new THREE.ShaderMaterial({
    ...ljus, uniforms: { vinkel, styrka: stral, tid: tiden },
    vertexShader: `${FORBI}uniform float tid;attribute float fran,nr;varying vec2 vP;varying float vS;
void main(){vec4 m=modelViewMatrix*vec4(position,1.);vP=uv;vS=forbi(fran)*(.72+.28*sin(tid*(.7+fract(nr*.37)*.6)+nr*2.4))*smoothstep(.8,5.,-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float styrka;varying vec2 vP;varying float vS;
void main(){float a=pow(max(0.,1.-abs(vP.x)),1.35)*pow(max(0.,1.-vP.y),1.5)*smoothstep(0.,.05,vP.y)*vS*styrka;if(a<.003)discard;gl_FragColor=vec4(${glsl('#ffa45c')}*a*.42,1.);
#include <colorspace_fragment>
}`,
  }));
  // ---------- Skenet runt öppningen ----------
  const sken = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).translate(0, 3.6, 0.24), new THREE.ShaderMaterial({
    ...ljus, uniforms: { vinkel, styrka },
    vertexShader: `${FORBI}varying vec2 vP;varying float vV;void main(){vP=position.xy;vV=${(-HALV).toFixed(3)}+${BRED.toFixed(3)}*cos(vinkel)*(1.+.24*sin(vinkel));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${BRUS}uniform float styrka;varying vec2 vP;varying float vV;
void main(){vec2 q=max(vec2(vV-vP.x,vP.y-${HOG.toFixed(2)}),vec2(vP.x-${HALV.toFixed(3)},-vP.y));float ut=length(max(q,0.)),inne=min(max(q.x,q.y),0.);
// Dörrbladet får nästan inget, så att det står mörkt mot allt det ljusa.
float a=exp(-ut*1.35)*exp(inne*5.)*exp(-max(vV-vP.x,0.)*2.2)*(.86+.14*n3(vec3(vP*1.7,1.)))*styrka*smoothstep(4.4,2.6,ut);if(a<.004)discard;gl_FragColor=vec4(${glsl('#ff9a50')}*a*.6,1.);
#include <colorspace_fragment>
}`,
  }));
  stralar.renderOrder = 6;
  sken.renderOrder = 5;
  for (const m of [stralar, sken]) (m.frustumCulled = false), g.add(m);
  return { g, rita(v, s, r) { vinkel.value = v; styrka.value = s; stral.value = r; g.visible = s > 0.002; stralar.visible = r > 0.002; } };
}
