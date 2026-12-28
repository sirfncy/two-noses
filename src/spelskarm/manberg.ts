import * as THREE from 'three';
import { BRUS, dimma, glsl, slump } from './former';
import { klam, mjuk } from './rymdform';

/**
 * Bergen vid månens horisont: gamla nötta toppar som solen lyser på från vänster, i en ring runt bilden.
 * Foten och skuggorna har diset färg, så att allt som skymtar längst bort i mörkret går ihop med dem.
 */
const { sin, cos, abs, hypot, atan2, exp } = Math;
/** Var ringen börjar och slutar, räknat från bildens mitt, och hur långt åt sidorna den når. Jorden hänger strax bakom. */
const NARA = 104, BORT = 142, RUNT = 1.3, MITT = 123;
interface Berg { u: number; v: number; bred: number; djup: number; hojd: number; nr: number; krater: boolean }
/** Lägre mitt fram, där himlen ska vara lugn, och en dal framför jorden. */
const tak = (u: number) => 1 - 0.62 * exp(-(((u + 43) / 16) ** 2)) - 0.42 * exp(-(((u - 6) / 24) ** 2));
const BERGEN: Berg[] = [[117, 23, 4.6, 17], [133, 28, 12.5, 23]].flatMap(([v, glest, hojd, bred], rad) =>
  Array.from({ length: Math.ceil(330 / glest) }, (_, i) => {
    const nr = rad * 40 + i, u = -165 + (i + 0.5 + (slump(nr, 1) - 0.5) * 0.7) * glest;
    return { u, v: v + (slump(nr, 2) - 0.5) * 5, bred: bred * (0.75 + slump(nr, 3) * 0.6), djup: 9 + slump(nr, 5) * 4, hojd: hojd * (0.55 + slump(nr, 4) * 0.75) * tak(u), nr, krater: !rad && slump(nr, 6) > 0.62 };
  }));
const mjukast = (a: number, b: number, k: number) => { const f = klam(0.5 + (a - b) / (2 * k)); return b + (a - b) * f + k * f * (1 - f); };
function hojden(u: number, v: number) {
  let y = 0;
  for (const b of BERGEN) {
    const du = (u - b.u) / b.bred, dv = (v - b.v) / b.djup;
    if (abs(du) > 1.4 || abs(dv) > 1.4) continue;
    const a = atan2(dv, du), d = hypot(du, dv) / (1 + 0.15 * sin(a * 3 + b.nr) + 0.09 * sin(a * 5 + b.nr * 2.3) + 0.05 * sin(a * 8 + b.nr));
    if (d >= 1) continue;
    // De flesta är runda toppar med åsar ner åt sidorna. Några är kratrar, med en låg kant runt om.
    y = mjukast(y, b.krater ? b.hojd * 0.8 * exp(-(((d - 0.66) / 0.17) ** 2)) : b.hojd * (1 - d * d) ** 1.35 * (1 + 0.1 * sin(a * 6 + b.nr * 3 + d * 5) * mjuk(d * 3)), 0.5);
  }
  return y - 9 * mjuk((NARA + 9 - v) / 9);
}

/** `varme` är 0 till 1 när det doftar hemma, och `morkt` 0 till 1 på månens mörka sida. `skum` tonar ner bergen i diset där något stort skymtar framför dem, annars ser det ut som ett svart hål. `fot` är hur högt de börjar synas, räknat som höjden genom avståndet: högre när en platå i diset står framför dem, annars slutar de i en rak kant mot den. */
export function bergen() {
  const varme = { value: 0 }, morkt = { value: 0 }, skum = { value: 0 }, fot = { value: 0 }, n = 260, rader = 30, lage: number[] = [], index: number[] = [];
  for (let r = 0; r <= rader; r++) for (let k = 0; k <= n; k++) {
    const a = (k / n - 0.5) * 2 * RUNT, v = NARA + ((BORT - NARA) * r) / rader;
    lage.push(sin(a) * v, hojden(a * MITT, v), -cos(a) * v);
    if (r && k) { const i = r * (n + 1) + k; index.push(i - n - 2, i - n - 1, i - 1, i - 1, i - n - 1, i); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { df: dimma.farg, varme, morkt, skum, fot },
    vertexShader: 'varying vec3 vP,vN;varying float vHojd;void main(){vP=position;vN=normal;vec3 w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vHojd=w.y/length(w.xz)+max(cameraPosition.y,0.)/105.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}uniform vec3 df;uniform float varme,morkt,skum,fot;varying vec3 vP,vN;varying float vHojd;
void main(){float drag=n3(vec3(vP.x*.2+vP.y*.35,vP.y*.6,vP.z*.2))*.62+n3(vP*vec3(.8,1.7,.8))*.38-.5;
float l=dot(normalize(vN),normalize(vec3(-.78,.46,.42)))+drag*.22,hog=smoothstep(-7.,9.5,vP.y);
vec3 f=mix(df,${glsl('#26244a')},hog*.7);
f=mix(f,mix(${glsl('#3f3c69')},${glsl('#80586f')},varme*.55),smoothstep(.2,.3,l)*hog);
f=mix(f,mix(${glsl('#67648f')},${glsl('#d79e84')},varme*.7),smoothstep(.55,.64,l)*hog*(.9-.3*morkt*(1.-varme)));
// Foten tonar ut strax ovanför den mörka marken, hur högt kameran än står. Annars blir det en rak kant där.
gl_FragColor=vec4(mix(df,f,smoothstep(fot,fot+.055,vHojd)*(1.-skum)),1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  return { m, varme, morkt, skum, fot };
}
