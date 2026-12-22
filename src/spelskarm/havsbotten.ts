import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { farga, glsl, malatMaterial } from './former';

/** Solljuset som bryts i ytan och ritar ett nät av ljus på allt under vattnet. */
export const LJUSNAT = `float nat(vec3 q){vec2 p=q.xz+q.y*.35;float a=n3(vec3(p*.42+vec2(tid*.16,tid*.07),tid*.12)),b=n3(vec3(p*.5-vec2(tid*.09,-tid*.13)+7.,tid*.14+4.));
float r=1.-abs(a*2.-1.),s=1.-abs(b*2.-1.),k=max(pow(r,7.),pow(s,7.))*.55+pow(r*s,3.)*.9;return clamp(k,0.,1.4);}
`;
/** Allt målat under vattnet: som vanligt, men med ljusnätet ovanpå. */
export const havsfarg = malatMaterial('hav', `diffuseColor.rgb*=.94+.42*nat(vQ);`, { huvud: LJUSNAT });
/** Sanden: vågiga åsar från dyningen, ljusa och mörka fläckar och ljusnätet. */
export const sandfarg = malatMaterial('sand', `
float bred=n3(vec3(vQ.xz*.11,2.).xzy),as=vQ.z*2.1+sin(vQ.x*.55+n3(vec3(vQ.xz*.35,1.).xzy)*5.)*1.1+n3(vec3(vQ.xz*.9,3.).xzy)*2.2;
float vag=sin(as),korn=n3(vec3(vQ.x*5.,1.,vQ.z*5.));
vec3 sand=mix(${glsl('#e8b765')},${glsl('#fbd98c')},smoothstep(.25,.75,bred*.7+korn*.3));
float var_=smoothstep(.3,.6,n3(vec3(vQ.xz*.13,9.).xzy));
sand=mix(sand,${glsl('#b98243')},smoothstep(.0,-.7,vag)*.55*var_);
sand=mix(sand,${glsl('#ffeebb')},smoothstep(.5,.9,vag)*.6*var_);
// Längre ut åt sidorna övergår sanden i blågrön skugga.
sand=mix(sand,${glsl('#5fa39a')},smoothstep(12.,26.,abs(vQ.x)+n3(vQ*.3)*5.)*.75);
diffuseColor.rgb=sand*(.86+.5*nat(vQ));`, { huvud: LJUSNAT });

/** Bottens höjd i bilden. Där hundarna går är den platt, och åt sidorna reser den sig till sluttningar. */
export function bottenhojd(x: number, z: number, halv: number) {
  const ut = Math.max(0, Math.abs(x) - halv - 0.5), knol = Math.sin(z * 0.21 + Math.sign(x)) * 0.8 + Math.sin(z * 0.47 + x * 0.2) * 0.5;
  return ut === 0 ? 0 : Math.min(11, ut * 0.42 + ut * ut * 0.02) * (1 + knol * 0.16) + Math.sin(x * 0.9 + z * 0.6) * Math.min(0.5, ut * 0.1);
}
export function havsbotten(b: Bana, fran: number, till: number) {
  const L = fran - till, g = new THREE.PlaneGeometry(76, L, 60, Math.round(L / 1.6)).rotateX(-Math.PI / 2).translate(0, 0, (fran + till) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bottenhojd(p.getX(i), p.getZ(i), b.bredd / 2) - 0.01);
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#f0d9a0'), sandfarg);
  m.receiveShadow = true;
  return m;
}
