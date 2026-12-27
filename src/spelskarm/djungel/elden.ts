import * as THREE from 'three';
import { BRUS, boll, farga, glsl, ihop, kantad, pa, ror, slump, tiden } from '../former';
import { snitt, snittsak } from '../kontor/snitt';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';
import { P, type G } from './vaxter';

/** Så fort sprider sig elden åt båda hållen, i meter per sekund, och så länge brinner gräset på ett ställe innan det är borta. */
const SPRIDS = 11, BRINNER = 0.62;
/** Halva bredden och höjden på väggen av torrt gräs. */
const [HALV, HOJD] = [14.2, 2.9];

/** Ett strå som smalnar av och böjer sig åt sidan. */
function stra(l: number, r: number, lutx: number, lutz: number, f: string): G {
  const g = new THREE.CylinderGeometry(r * 0.18, r, l, 3, 3, true).translate(0, l / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / l; p.setX(i, p.getX(i) + lutx * h * h * l); p.setZ(i, p.getZ(i) + lutz * h * h * l); p.setY(i, p.getY(i) * (1 - 0.22 * (lutx * lutx + lutz * lutz) * h)); }
  g.computeVertexNormals();
  return farga(g, (_x, y) => (y < l * 0.3 ? '#a97b3e' : f));
}
/** Torrt elefantgräs: höga gula tuvor med vippor, och några bruna kvistar emellan. Det ser torrt ut, till skillnad från de gröna snåren vid gejsrarna. */
function torrgras(fro: number): G {
  const d: G[] = [], n = 36;
  for (let i = 0; i < n; i++) {
    const x = -HALV + 0.3 + ((HALV * 2 - 0.6) * i) / (n - 1), z = (slump(i, fro) - 0.5) * 0.7, hog = HOJD * (0.78 + 0.26 * slump(i, fro + 1));
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * P * 2 + i, ut = 0.12 + slump(i * 7 + k, fro + 2) * 0.38, l = hog * (0.6 + 0.42 * slump(i * 7 + k, fro + 3)), f = ['#efcf84', '#dfb565', '#f6dd9c', '#cf9f52'][(i + k) % 4];
      d.push(kantad(pa(stra(l, 0.125, Math.cos(a) * ut, Math.sin(a) * ut * 0.7, f), x + Math.cos(a) * 0.16, 0, z + Math.sin(a) * 0.14), 0.62));
      if (k % 4 === 0) d.push(kantad(pa(boll(0.13, '#fbeec2', 5), x + Math.cos(a) * (0.16 + ut * l), l * (1 - 0.22 * ut * ut), z + Math.sin(a) * (0.14 + ut * 0.7 * l), [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.7], [0.8, 2.3, 0.8]), 0.6));
    }
    if (i % 3 === 1) d.push(kantad(ror([[x, 0, z], [x + (slump(i, 3) - 0.5) * 1.4, hog * 0.45, 0.3], [x + (slump(i, 4) - 0.5) * 2.2, hog * 0.86, z]], 0.06, '#8d6238', 4, 4), 0.6));
  }
  return ihop(d);
}

/** Lågor som tungor: `tunga` är hur hög den är på varje ställe, och färgen går från ljusgult vid roten till rött i spetsen, med en mörk kant som är ritad. */
const TUNGOR = `float tunga(float x,float y,float s,float fart){float v=(n3(vec3(x*.7,y*.75-tid*fart,s*9.))-.5)*1.5*smoothstep(0.,2.4,y),r=x*s+v*s,c=floor(r);r=abs(fract(r)-.5)*2.;return (.5+.5*n3(vec3(c*5.7,tid*2.6,s*4.)))*(1.-pow(r,1.7));}
vec3 flamfarg(float q,float lager){vec3 c=mix(${glsl('#fff3b0')},${glsl('#ffc93a')},smoothstep(.24,.3,q));c=mix(c,${glsl('#ff8a1c')},smoothstep(.48,.55,q));c=mix(c,${glsl('#f2501a')},smoothstep(.74,.8,q));return mix(c,${glsl('#8e1f10')},smoothstep(.93,.965,q))*(1.-.08*lager);}`;


/** De tre väggarna av torrt gräs och elden som äter upp dem. Den tar fart där den lilla träffade, sprider sig åt båda hållen och lämnar bara aska. */
export class Torrgras {
  /** För varje vägg: var den tändes och för hur länge sedan. Under noll är den orörd. */
  private eld = [0, 1, 2].map(() => ({ value: new THREE.Vector4(0, -1, 0, 0) }));
  private vaggar: THREE.Group[];
  private flammor: THREE.Mesh;
  private glod = 0;
  constructor(private vy: Varldsvy, private snar: number[]) {
    const [a, b] = [(snar[0] + snar[1]) / 2, (snar[1] + snar[2]) / 2].map((z) => z.toFixed(1)), uniformer = { e0: this.eld[0], e1: this.eld[1], e2: this.eld[2] };
    // Sekunder sedan elden kom till den här punkten. Under noll har den inte kommit än.
    const huvud = `uniform vec4 e0,e1,e2;
float kom(vec3 p){vec4 e=p.z>${a}?e0:p.z>${b}?e1:e2;return e.y<0.?-1.:e.y-(abs(p.x-e.x)+(n3(p*vec3(1.5,1.1,1.5))-.5)*2.2)/${SPRIDS.toFixed(1)};}
`;
    const q = snitt(`float kv=kom(vV),kol=smoothstep(.02,.24,kv),rand=smoothstep(${(BRINNER * 0.45).toFixed(2)},${BRINNER.toFixed(2)},kv+.3*(n3(vV*3.6)-.5));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#3a2a26')},kol);diffuseColor.rgb+=vec3(2.2,.62,.08)*max(rand,smoothstep(-.12,.03,kv)*(1.-smoothstep(.03,.2,kv)));`, 'torrgras', { oppet: `if(kom(vV)+.3*(n3(vV*3.6)-.5)>${BRINNER.toFixed(2)})discard;\n`, huvud, uniformer });
    this.vaggar = snar.map((z, n) => { const g = snittsak(torrgras(n * 7 + 3), 0.05, q); g.position.set(0, 0, z); vy.rot.add(g); vy.bitar.push({ g, z }); return g; });
    // Lågorna: tre skivor efter varandra vid varje vägg, alla i ett ritanrop, och skenet på marken.
    const skivor = snar.flatMap((z) => [0.8, 0.15, -0.6].map((dz, k) => { const g = new THREE.PlaneGeometry(HALV * 2 + 1.6, 6.4).translate(0, 3.2, z + dz); g.setAttribute('lager', new THREE.Float32BufferAttribute(Array(4).fill(k), 1)); return g; }));
    skivor.push(...snar.map((z) => { const g = new THREE.PlaneGeometry(HALV * 2 + 1.6, 7).rotateX(-P / 2).translate(0, 0.05, z); g.setAttribute('lager', new THREE.Float32BufferAttribute(Array(4).fill(9), 1)); return g; }));
    this.flammor = new THREE.Mesh(ihop(skivor), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, ...uniformer },
      vertexShader: 'attribute float lager;varying float vL;varying vec3 vV;void main(){vL=lager;vec4 q=modelMatrix*vec4(position,1.);vV=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `${BRUS}uniform float tid;varying float vL;varying vec3 vV;${huvud}
${TUNGOR}
void main(){float z0=vV.z>${a}?${snar[0].toFixed(1)}:vV.z>${b}?${snar[1].toFixed(1)}:${snar[2].toFixed(1)},k=kom(vec3(vV.x,0.,z0)),H=smoothstep(-.05,.2,k)*(1.-smoothstep(.42,1.05,k));
if(H<.02)discard;
if(vL>8.){float s=1.-abs(vV.z-z0)/3.5;gl_FragColor=vec4(vec3(1.,.42,.06)*H*s*s*.75,0.);
#include <colorspace_fragment>
gl_FragColor.a=H*s*.12;return;}
float x=vV.x+vL*3.7,y=vV.y,topp=max(max(tunga(x,y,.52,2.1),.82*tunga(x+7.3,y,.93,2.9))*(4.7-.5*vL),1.05)*H,q=y/topp;if(q>1.||topp<.5)discard;
gl_FragColor=vec4(flamfarg(q,vL),.96*smoothstep(0.,.4,y));
#include <colorspace_fragment>
}`,
    }));
    this.flammor.renderOrder = 7;
    this.flammor.visible = false;
    this.flammor.frustumCulled = false;
    vy.rot.add(this.flammor);
  }
  tand(n: number, x: number) {
    this.eld[n].value.set(klam(x, -6, 6), 0, 0, 0);
  }
  /** `brunnet` är hur långt det har brunnit i reglerna. Är det klart utan att ha brunnit i bild är väggen borta från början. */
  rita(brunnet: number[], dt: number) {
    let brinner = false;
    this.snar.forEach((z, n) => {
      const e = this.eld[n].value, g = this.vaggar[n];
      if (e.y >= 0) e.y += dt;
      const slut = (HALV + 8) / SPRIDS + BRINNER;
      g.visible &&= brunnet[n] < 1 || (e.y >= 0 && e.y < slut);
      // Skuggan försvinner när gräset i mitten har gjort det, och långt bort syns den inte.
      for (const m of g.children) m.castShadow = e.y < 0.5 && this.vy.v.hundar.some((h) => Math.abs(h.z - z) < 12);
      if (e.y < 0 || e.y > slut) return;
      brinner = true;
      if ((this.glod -= dt) > 0) return;
      this.glod = 0.035;
      // Gnistor och rök stiger där elden är just nu.
      const ut = Math.min(HALV, Math.max(0, e.y - 0.1) * SPRIDS * (0.4 + 0.6 * Math.random())), x = klam(e.x + (Math.random() < 0.5 ? -1 : 1) * ut, -HALV, HALV), rok = Math.random() < 0.4;
      this.vy.kasta(x, 1.4 + Math.random() * 1.6, z + (Math.random() - 0.5), (Math.random() - 0.5) * 1.4, 3.4 + Math.random() * 3, (Math.random() - 0.5), rok ? '#6a5d5c' : Math.random() < 0.5 ? '#ffb13d' : '#ff6a22', rok ? 1.5 : 0.55);
    });
    this.flammor.visible = brinner;
  }
}
/** Elden ur munnen: en kvast som skjuter fram, breder ut sig och släpper vid munnen till sist. */
export class Eldkvast {
  readonly g: THREE.Mesh;
  private u = { tid: tiden, e: { value: 9 } };
  constructor(vy: Varldsvy, langd: number) {
    // Tre skivor genom samma mitt, så att den ser rund ut från alla håll.
    const skivor = [0, 1, 2].map((k) => { const g = new THREE.PlaneGeometry(2, 1, 1, 1).translate(0, 0.5, 0).rotateX(P / 2); g.setAttribute('lager', new THREE.Float32BufferAttribute(Array(4).fill(k), 1)); return g.scale(1.45, 1, langd).rotateZ((k * P) / 3); });
    this.g = new THREE.Mesh(ihop(skivor), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'attribute float lager;varying float vL;varying vec2 vU;void main(){vL=lager;vU=vec2(uv.x*2.-1.,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,e;varying float vL;varying vec2 vU;
${TUNGOR}
void main(){float l=vU.y,fram=min(1.,e*7.),bak=max(0.,(e-.34)*4.2),b=(.1+.86*pow(l,.75))*smoothstep(0.,.05,l);
float n=n3(vec3(vU.x*2.6+vL*4.,l*4.2-tid*9.,vL*3.))*.65+n3(vec3(vU.x*6.+vL*4.,l*9.-tid*15.,vL))*.35;
float q=max(abs(vU.x)/b+(n-.5)*.75*(.35+l),(l/fram-.72)*2.6+(n-.5)*1.3);if(l<bak+(n-.5)*.3||q>1.)discard;
gl_FragColor=vec4(flamfarg(clamp(q*.72+l*.34,0.,1.),0.),.95);
#include <colorspace_fragment>
}`,
    }));
    this.g.renderOrder = 8;
    this.g.visible = false;
    vy.rot.add(this.g);
  }
  /** `e` är sekunder sedan den började. */
  rita(e: number, mun: THREE.Vector3, vinkel: number) {
    this.g.visible = e < 0.62;
    if (!this.g.visible) return;
    this.u.e.value = e;
    this.g.position.copy(mun);
    this.g.rotation.set(-0.04, vinkel, 0, 'YXZ');
  }
}

/** Vattnet i en gejser: en pelare som slår ut i toppen och faller ner runt om, som en fontän. */
export class Gejser {
  readonly g = new THREE.Group();
  private u = { tid: tiden, k: { value: 1 } };
  private pelare: THREE.Mesh;
  private droppe = 0;
  constructor(private vy: Varldsvy, private x: number, private z: number) {
    const linje = new THREE.SplineCurve([[0.36, 0], [0.27, 0.22], [0.25, 0.5], [0.3, 0.76], [0.46, 0.94], [0.78, 1], [1.06, 0.9], [1.24, 0.68], [1.34, 0.4], [1.38, 0.12]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(26);
    this.pelare = new THREE.Mesh(new THREE.LatheGeometry(linje, 26), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `${BRUS}uniform float tid;varying vec2 vU;varying float vR;void main(){vU=uv;vec3 p=position;float n=n3(vec3(uv.x*9.,uv.y*3.-tid*2.2,1.))-.5;p.xz*=1.+n*.34*smoothstep(.2,1.,uv.y);p.y+=n*.12*smoothstep(.3,.6,uv.y);vec3 no=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(p,1.);vR=abs(dot(no,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `${BRUS}uniform float tid,k;varying vec2 vU;varying float vR;
void main(){float v=vU.y,s=n3(vec3(vU.x*15.,v*3.4-tid*2.6,2.)),t=n3(vec3(vU.x*34.,v*8.-tid*4.4,7.)),n=s*.6+t*.4;
// Pelaren är tät. Det som faller spricker upp i strimmor och droppar.
float hal=smoothstep(.5,1.02,v)*.62;if(n<hal||n<1.-k*1.4)discard;
vec3 c=mix(${glsl('#6fd0d6')},${glsl('#b9f0ee')},smoothstep(.4,.52,n));c=mix(c,vec3(1.),smoothstep(.56,.62,n+.22*smoothstep(.42,.56,v)*(1.-smoothstep(.62,.8,v))+.3*(1.-smoothstep(.0,.12,v))));
c=mix(c,${glsl('#3f9fb0')},(1.-smoothstep(.1,.26,vR))*(1.-smoothstep(.3,.5,v))*.7);
gl_FragColor=vec4(c,.93-.3*smoothstep(.55,1.,v));
#include <colorspace_fragment>
}`,
    }));
    this.pelare.renderOrder = 6;
    this.g.add(this.pelare);
    this.g.position.set(x, 0.12, z);
    vy.rot.add(this.g);
    vy.bitar.push({ g: this.g, z });
  }
  /** `h` är hur högt den når och `k` hur mycket den sprutar, 0–1. `sitter` är när någon sitter på den: då pyser det åt sidorna. */
  rita(h: number, k: number, sitter: boolean, t: number, dt: number) {
    this.g.visible &&= k > 0.02;
    this.u.k.value = k;
    const vid = mjuk(k, 0.02, 0.5) * (0.62 + 0.38 * klam(h / 3));
    this.pelare.scale.set(vid * (1 + 0.04 * Math.sin(t * 9)), Math.max(0.04, h), vid * (1 + 0.04 * Math.cos(t * 8)));
    if ((this.droppe -= dt) > 0 || !this.vy.v.hundar.some((q) => Math.abs(q.z - this.z) < 16)) return;
    this.droppe = sitter ? 0.07 : 0.09;
    const a = Math.random() * P * 2, c = Math.cos(a), s = Math.sin(a);
    if (sitter) this.vy.kasta(this.x + c * 0.8, 0.35, this.z + s * 0.8, c * 3, 1.5 + Math.random(), s * 3, Math.random() < 0.5 ? '#ffffff' : '#a8ebe8', 0.5);
    else if (h > 1) this.vy.kasta(this.x + c * 0.7, h, this.z + s * 0.7, c * 1.7, 1.4 + Math.random() * 1.6, s * 1.7, Math.random() < 0.5 ? '#ffffff' : '#a8ebe8', 0.6);
  }
}
/** En blöt fläck på marken runt gejsern. */
export function pol(r: number, fro: number): G {
  const g = new THREE.CircleGeometry(r, 30).rotateX(-P / 2), p = g.attributes.position;
  for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.16 * Math.sin(a * 3 + fro) + 0.09 * Math.sin(a * 5 + fro * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  return kantad(farga(g, '#86c9bd'), 0);
}
