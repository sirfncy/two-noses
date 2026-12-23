import * as THREE from 'three';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { BRUS, dimma, malat, slump, tiden } from './former';
import { LJUSNAT } from './havsfarg';
import { tassmarke } from './ringar';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos } = Math;
const FARG = ['#ff9fd2', '#b9a0ff', '#ffc4a0', '#8fe6e0'];

/** En manet med klockan 1 i radie och toppen i origo. arm säger hur långt ut på en tråd punkten sitter, och 0 är klockan. */
export function manetform() {
  const lage: number[] = [], normal: number[] = [], arm: number[] = [], index: number[] = [];
  const V = 26, prof: [number, number, number, number][] = [
    [0, 0, 0, 1], [0.3, -0.035, 0.16, 0.98], [0.58, -0.13, 0.4, 0.9], [0.8, -0.27, 0.7, 0.7], [0.94, -0.43, 0.95, 0.3], [1, -0.56, 1, -0.05], [0.95, -0.63, 0.5, -0.85],
    [0.84, -0.55, -0.6, -0.7], [0.6, -0.36, -0.6, -0.8], [0, -0.22, 0, -1],
  ];
  prof.forEach(([r, y, nr, ny]) => { for (let i = 0; i <= V; i++) { const a = (i / V) * 2 * P; lage.push(cos(a) * r, y, sin(a) * r); normal.push(cos(a) * nr, ny, sin(a) * nr); arm.push(0); } });
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < V; i++) { const a = k * (V + 1) + i, b = a + V + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  // Trådarna: smala rör från kanten, och bredare krusiga band från mitten.
  const N = 9;
  const trad = (x: number, z: number, y: number, langd: number, bredd: number, platt: number, vrid: number) => {
    const S = 4, bas = lage.length / 3;
    for (let i = 0; i <= N; i++) for (let j = 0; j < S; j++) {
      const l = i / N, a = (j / S) * 2 * P + vrid, r = bredd * (1 - l * 0.8) * (platt < 1 ? 0.8 + 0.4 * sin(i * 2.1) : 1);
      lage.push(x * (1 + l * 0.25) + cos(a) * r, y - l * langd, z * (1 + l * 0.25) + sin(a) * r * platt);
      normal.push(cos(a), 0.2, sin(a));
      arm.push(0.02 + 0.98 * l);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = bas + i * S + j, b = bas + i * S + ((j + 1) % S); index.push(a, a + S, b, b, a + S, b + S); }
  };
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * P; trad(cos(a) * 0.86, sin(a) * 0.86, -0.56, 1.5 + slump(k, 1) * 0.8, 0.045, 1, a); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * 2 * P + 0.4; trad(cos(a) * 0.24, sin(a) * 0.24, -0.3, 1.25 + slump(k, 2) * 0.3, 0.15, 0.3, a); }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)).setAttribute('arm', new THREE.Float32BufferAttribute(arm, 1)).setIndex(index);
  return g as THREE.BufferGeometry;
}
const RORELSE = `float slag=.5+.5*sin(tid*1.9+liv.x),st=liv.z*exp(-liv.y*3.)*cos(liv.y*12.);vec3 p=position;
if(arm<=0.){float k=smoothstep(.2,1.,length(p.xz));p.xz*=1.-.14*slag*k+.17*st*k;p.y*=1.+.16*slag-.5*st;p.y+=k*.045*sin(atan(p.z,p.x)*8.+tid*2.+liv.x)-.3*max(0.,st);}
else{p.xz*=1.-.14*slag*(1.-arm)+.17*st;p.y+=-.09*slag-.3*max(0.,st);p.x+=arm*(.26*sin(tid*1.5+liv.x-arm*5.+p.z*3.)+.5*liv.w);p.z+=arm*.22*cos(tid*1.3+liv.x*1.3-arm*4.+p.x*3.);}
vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
// Trådarna lägger sig på sanden i stället för att gå igenom den.
if(arm>0.&&w.y<.06){float u=.06-w.y;w.xz+=normalize(p.xz+vec2(.001,.002))*u*.5;w.y=.06+.03*sin(u*5.+tid*1.5);}`;

/** Genomskinligt gelé med blad, prickar och en mörk linje ytterst. Alla maneter i kapitlet målas med det. glod är hur tända de är inifrån, från 0 till 1. */
export const manetmaterial = () => new THREE.ShaderMaterial({
  transparent: true, side: THREE.DoubleSide, uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt, df: dimma.farg },
  vertexShader: `uniform float tid;attribute float arm;attribute vec4 liv;attribute float glod;varying vec3 vN,vV,vL,vF,vQ;varying float vA,vD,vG,vO;
void main(){${RORELSE}vO=glod;
vec4 mv=viewMatrix*w;vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);vD=-mv.z;vL=position;vQ=w.xyz;vA=arm;vF=instanceColor;vG=liv.z*exp(-liv.y*2.2);gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `${BRUS}uniform float tid,dn,dl;uniform vec3 df;varying vec3 vN,vV,vL,vF,vQ;varying float vA,vD,vG,vO;
${LJUSNAT}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float k=1.-abs(dot(n,normalize(vV))),r=length(vL.xz),v=atan(vL.z,vL.x);
vec3 ljus=mix(vF,vec3(1.,.98,.95),.62),mork=vF*vF*vec3(.72,.66,.82),f=mix(mork,vF,smoothstep(-.5,.35,n.y+.25));float a=.74,linje=0.;
if(vA<=0.){
  f=mix(f,ljus,smoothstep(.35,.95,n.y)*.35);
  // Fyra blad mitt på klockan, strålar mot kanten och en rad ljusa prickar.
  vec2 q=abs(vec2(vL.x+vL.z,vL.x-vL.z))*.7071;float blad=length(q-vec2(q.x>q.y?.3:.0,q.x>q.y?.0:.3));
  f=mix(f,mork,smoothstep(.2,.17,blad)*.75);f=mix(f,ljus,smoothstep(.03,.0,abs(blad-.17))*.8);
  f=mix(f,ljus,smoothstep(.75,.98,cos(v*13.))*smoothstep(.45,.6,r)*smoothstep(.98,.85,r)*.5);
  f=mix(f,ljus,smoothstep(.9,.93,r)*.8);
  a=mix(.7,.96,smoothstep(.3,.8,k));
  // Samma mörka linje ytterst som på allt annat.
  linje=smoothstep(.8,.87,k)*step(.2,r);f=mix(f,vec3(.14,.06,.16),linje);a=mix(a,.95,linje);
}else{f=mix(vF,ljus,vA);a=.8*(1.-vA*.45);f=mix(f,vec3(.2,.1,.24),smoothstep(.72,.95,k)*.5);}
f*=.95+.35*nat(vQ);f+=(ljus*.55+.1)*vG;
// Tänd inifrån: varmast mitt i klockan, och ljus ut i trådarna.
float inne=vA<=0.?1.-smoothstep(.1,1.05,r)*.55:.75-vA*.45;f=mix(f,f*.45+vec3(1.,.86,.52)*inne*1.05,vO*.8*(1.-linje));a=mix(a,min(1.,a*1.12),vO);
float bort=smoothstep(dn,dl,vD);f=mix(f,df,bort);
gl_FragColor=vec4(f,a*(1.-bort*.85)*smoothstep(3.,6.5,vD));
#include <colorspace_fragment>
}`,
});

/** Alla maneter i ett ritanrop: de man studsar på och de som driver förbi uppe i vattnet. De pulserar, och den som blir landad på plattas till och lyser upp. */
export function maneterna(vy: Varldsvy, hav: Havet, bubblor: Bubblor, driver: readonly (readonly [number, number, number, number])[]) {
  const { maneter } = hav.revet, n = maneter.length + driver.length, form = manetform(), liv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  form.setAttribute('liv', liv).setAttribute('glod', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  const m = new THREE.InstancedMesh(form, manetmaterial(), n);
  m.frustumCulled = false;
  m.castShadow = true;
  m.renderOrder = 2;
  const o = new THREE.Matrix4(), dit = new THREE.Vector3(), vrid = new THREE.Quaternion(), stor = new THREE.Vector3(), led = new THREE.Euler();
  const farg = Array.from({ length: n }, (_, i) => new THREE.Color(FARG[i === maneter.length - 1 ? 0 : (i + 1) % 4]));
  farg.forEach((f, i) => m.setColorAt(i, f));
  vy.rot.add(m);
  // På den stora ligger tassar: här ska båda upp.
  const stora = maneter.at(-1), tass = new THREE.Mesh(tassmarke('alla', 1.5), malat);
  vy.rot.add(tass);
  let syns = 0;
  const sett = maneter.map((q) => q.tid), alla = [...maneter.map((q) => q.p.z), ...driver.map((q) => q[2])], [bort, fram] = [Math.min(...alla) - 16, Math.max(...alla) + 46];
  vy.uppdatera.push((t, dt) => {
    // Bara de som är framför kameran och inte för långt bort ritas.
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    m.visible = mitt > bort && mitt < fram;
    if (!m.visible) return void (tass.visible = false);
    let antal = 0;
    const satt = (i: number, z: number, puls: number, tid: number, hart: number, drag: number) => {
      if (z > mitt + 15 || z < mitt - 48) return;
      m.setMatrixAt(antal, o);
      m.setColorAt(antal, farg[i]);
      liv.setXYZW(antal++, puls, tid, hart, drag);
    };
    maneter.forEach((q, i) => {
      if (q.tid < sett[i]) bubblor.moln(q.p.x, q.y + 0.2, q.p.z, 10, 0.13, 2.2);
      sett[i] = q.tid;
      o.compose(dit.set(q.p.x, q.y, q.p.z), vrid.setFromEuler(led.set(sin(t * 0.7 + i) * 0.05, i, cos(t * 0.6 + i) * 0.05)), stor.setScalar(q.p.r));
      satt(i, q.p.z, i * 2.1, Math.min(9, q.tid), q.hart, 0);
    });
    driver.forEach(([x, y, z, r], k) => {
      const i = maneter.length + k, f = t * 0.09 + k * 1.7, slag = sin(t * 1.9 + k * 1.3 - 0.8);
      o.compose(dit.set(x + sin(f) * 2.2, y + sin(f * 1.7) * 1.3 + slag * 0.14, z + cos(f * 0.8) * 2), vrid.setFromEuler(led.set(cos(f) * 0.22, k, sin(f * 1.3) * 0.25)), stor.setScalar(r));
      satt(i, z, k * 1.3, 9, 0, sin(f) * 0.5);
    });
    m.count = antal;
    m.instanceMatrix.needsUpdate = liv.needsUpdate = m.instanceColor!.needsUpdate = true;
    if (!stora) return;
    const { hundar } = vy.v, visa = !vy.film && hundar.some((h) => Math.hypot(h.x - stora.p.x, h.z - stora.p.z) < 11) && hundar.some((h) => h.y < 6 && h.z > stora.p.z - 5) && stora.tid > 0.6;
    syns += ((visa ? 1 : 0) - syns) * Math.min(1, dt * 8);
    tass.visible = syns > 0.03;
    tass.position.set(stora.p.x, stora.y + 0.1 + 0.05 * sin(t * 1.9 + (maneter.length - 1) * 2.1) * stora.p.r * 0.2, stora.p.z + 0.1);
    tass.scale.setScalar(syns * (1 + 0.06 * sin(t * 3.4)));
  });
}
