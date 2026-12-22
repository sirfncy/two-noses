import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Bana } from '../regler/bana';
import { banhojd } from '../regler/slade';
import { ELDEN, FJALL, GRANAR, HOJD, LYKTOR, STENAR } from '../varldar/norrskensfjallet';
import { kallt, KONTUR, marksno, snofarg } from './fjallfarg';
import { himlen, molnhav, NORRSKEN, styrka, toppar } from './fjallhimmel';
import { Marken, markbitar, type Slag } from './fjallmark';
import { driva, gran, klump, LYKTA, lyktglas, lyktstolpe } from './fjallvaxt';
import { glsl, kontur, pa, remsa, slump, tiden } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P2 = [number, number];
/** Vägen genom fjället, upptrampad i snön: visar vart man ska utan ord. */
const STIGAR: P2[][] = [
  [[0, 14], [0.4, 4], [-0.6, -6], [-1.4, -14], [-4, -21], [-5.2, -24.4]],
  [[6.4, -25], [6, -31], [3, -35.6], [0, -38.6]], [[-6.5, -34], [-5, -36.8], [0, -39]],
  [[0.6, -50], [1.2, -54], [-1.4, -58], [-4.6, -64], [-5, -69.6]],
  [[2.4, -75], [1, -79], [0, -85], [0, -92], [0, -96]], [[0, -105], [0, -110]], [[0, -126.4], [0, -131.4]], [[0, -135.4], [0, -138]],
  [[-0.4, -145.6], [0, -152], [0.4, -159], [0, -166]], [[0, -176], [0.6, -181], [1.6, -188]], [[4.6, -201.4], [4.8, -208.6]],
  [[0, -250.6], [0.4, -257], [0.6, -262]], [[0, -556], [0, -566], [0, -575]],
];
/** Varma ljus i kylan: var de är och hur långt skenet når på snön. */
export const LJUS: [x: number, y: number, z: number, r: number][] = [...LYKTOR.map(([x, y, z]): [number, number, number, number] => [x + LYKTA[0], y + 0.9, z, 4.2]), [ELDEN[0], ELDEN[1] + 0.4, ELDEN[2], 5.4]];

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const tillStig = (x: number, z: number) => {
  let d = 9;
  for (const s of STIGAR) for (let i = 1; i < s.length; i++) {
    const [ax, az] = s[i - 1], [bx, bz] = s[i], u = bx - ax, w = bz - az, t = klam(((x - ax) * u + (z - az) * w) / (u * u + w * w));
    d = Math.min(d, Math.hypot(x - ax - u * t, z - az - w * t));
  }
  return d;
};
const slag: Slag = (x, y, z, ny) => {
  const is = z > -147 ? 1 : z > -262 ? -1 + brus(x * 0.3, y * 0.3, z * 0.3) * 1.5 : z > -520 ? -1 : -0.8;
  const niva = z > -73.2 ? 4 : z < -165.5 && z > -176.5 ? 16.1 : z < -268 && z > -510 ? banhojd(FJALL.slade, z) + 0.05 : 99;
  const ner = niva > 90 ? 0 : klam((niva - y - 0.1) / (z < -268 ? 1.6 : 3.8), 0, 2);
  let varm = 0;
  for (const [lx, ly, lz, r] of LJUS) varm = Math.max(varm, 1 - Math.hypot(x - lx, (y - ly) * 1.2, z - lz) / r);
  return [is, ner, varm, ny > 0.6 && Math.abs(x) < 13 ? 1 - klam((tillStig(x, z) - 0.7) / 1.5) : 0];
};

/** Blank is: djupt blågrön med vita sprickor, frusna bubblor och ett och annat höstlöv, och norrskenet speglar sig i den. */
const blankis = kallt('fjallblank', `
float kn=vK+(n3(vP_*1.6)-.5)*.7;
vec3 V=normalize(vP_-cameraPosition);
vec2 rip=(vec2(n3(vec3(vP_.x*1.4,2.,vP_.z*.45)),n3(vec3(vP_.x*1.4,8.,vP_.z*.45)))-.5)*.2;
vec3 R=normalize(vec3(V.x+rip.x,-V.y+abs(rip.y),V.z));
float djup=n3(vec3(vP_.x*.24,1.,vP_.z*.24))*.65+n3(vec3(vP_.x*.9,4.,vP_.z*.6))*.35;
vec3 b_=mix(${glsl('#5fb6e4')},${glsl('#2a72b8')},smoothstep(.25,.75,djup));
b_=mix(b_,${glsl('#bfe9fa')},smoothstep(.6,.72,n3(vec3(vP_.x*.5+vP_.z*.32,6.,vP_.z*1.7)))*.4);
float s1=abs(n3(vec3(vP_.x*.42+vP_.z*.3,3.,vP_.z*.5-vP_.x*.12))-.5),s2=abs(n3(vec3(vP_.x*.9,13.,vP_.z*.8))-.5);
b_=mix(b_,vec3(.93,.99,1.),max(smoothstep(.016,.004,s1),smoothstep(.01,.002,s2)*.5)*.75);
vec3 bc=vP_*vec3(2.6,0.,2.6),bi=floor(bc);float bh=h3(bi);
b_=mix(b_,vec3(.9,.98,1.),step(.86,bh)*(1.-smoothstep(.1,.16,length(fract(bc).xz-vec2(.3+.4*h3(bi+3.),.3+.4*h3(bi+5.)))))*.6);
// Ett frostigt band längs kanten, där snön har blåst in.
b_=mix(${glsl('#e6f3ff')},b_,smoothstep(.1,.8,kn));
diffuseColor.rgb=b_;diffuseColor.a=smoothstep(-.08,.14,kn);
float fres=pow(1.-max(0.,-V.y),2.);
glod=(sken_(R)*.75+${glsl('#3f66b0')}*fres*.35)*smoothstep(.2,1.,kn)+b_*.1+vec3(.2,.5,.55)*vag_(vP_)*.6;`, {
  huvud: `varying vec3 vP_;varying float vK;uniform float skenstyrka;`, uniformer: { skenstyrka: styrka },
  horn: ['attribute float kant;varying vec3 vP_;varying float vK;\n', 'vP_=(modelMatrix*vec4(position,1.)).xyz;vK=kant;'],
}, NORRSKEN);
blankis.transparent = true;
blankis.depthWrite = false;

/** Isen på en av banorna, lite vågig i kanten. */
function isyta(vy: Varldsvy, { yta: [x0, x1, z0, z1], y, r, sno }: (typeof FJALL.is)[number]) {
  const ut = r ? 0.25 : 0.55, a0 = r ? x0 - 0.8 : -15.4, a1 = r ? x1 + 0.8 : 15.4, b0 = z0 - (r ? 0.8 : 0.9), b1 = z1 + (r ? 0.8 : 0.9), s = 0.55, nx = Math.ceil((a1 - a0) / s) + 1, nz = Math.ceil((b1 - b0) / s) + 1;
  const P: number[] = [], K: number[] = [], I: number[] = [], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = a0 + ((a1 - a0) * i) / (nx - 1), z = b0 + ((b1 - b0) * j) / (nz - 1), n = (brus(x * 0.45, y, z * 0.45) - 0.5) * 0.9;
    P.push(x, y + 0.02, z);
    // Där snön ligger kvar är det ett hål i isen.
    const flack = Math.min(9, ...sno.map(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) - sr * 1.12 + n * 0.3));
    K.push(Math.min(flack, r ? r + ut - Math.hypot(x - mx, z - mz) + n * 0.5 : Math.min(z - z0, z1 - z) + ut + n));
    if (i && j) { const q = j * nx + i; I.push(q - nx - 1, q - 1, q - nx, q - nx, q - 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => +(i % 3 === 1)), 3)).setAttribute('kant', new THREE.Float32BufferAttribute(K, 1));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)).setIndex(I);
  const m = new THREE.Mesh(g, blankis);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: mz, d: b1 - b0 });
}

/** Samlar det som står still och slår ihop det i bitar om 30 meter, med det kalla materialet. */
export class Kallpensel {
  private bitar = new Map<number, { z: number; g: G }[]>();
  readonly LANGD = 30;
  lagg(z: number, ...g: G[]) {
    const n = Math.floor(z / this.LANGD);
    this.bitar.set(n, [...(this.bitar.get(n) ?? []), ...g.map((q) => ({ z, g: (q.index ? q.toNonIndexed() : q).deleteAttribute('uv') }))]);
  }
  klar(vy: Varldsvy, kant = 0.045) {
    this.bitar.forEach((delar, n) => {
      const r = remsa(delar.sort((a, b) => b.z - a.z), (n + 1) * this.LANGD, kant, snofarg);
      vy.rot.add(r.g);
      vy.bitar.push({ ...r, z: (n + 0.5) * this.LANGD, d: this.LANGD });
    });
  }
}
/** Ett varmt sken runt en lykta eller en eld, alltid vänt mot kameran. */
export function varmtsken(antal: number) {
  const g = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden },
    vertexShader: 'uniform float tid;varying vec2 vP;varying float vL;void main(){vP=position.xy*2.;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);vL=.92+.05*sin(tid*2.3+instanceMatrix[3].x)+.03*sin(tid*5.1+instanceMatrix[3].z);gl_Position=projectionMatrix*(m+vec4(position.xy*s,.3,0.));}',
    fragmentShader: 'varying vec2 vP;varying float vL;void main(){float r=length(vP);float k=(exp(-r*r*5.)*.42+exp(-r*r*34.)*.5)*vL*(1.-smoothstep(.75,1.,r));gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.,.86,.55),exp(-r*r*22.)),k);\n#include <colorspace_fragment>\n}',
  }), antal);
  g.frustumCulled = false;
  return g;
}

/** Bygger marken och allt som står på den, och svarar på hur högt den ligger. `kall` är penseln för det som står still. Den stängs när hela kapitlet är byggt. */
export function bygg(vy: Varldsvy, b: Bana) {
  const m = new Marken(b.block, FJALL.slade), linje = kontur(0.05, KONTUR), kall = new Kallpensel();
  for (const [z0, z1, y0, langd, ruta] of [[24, -92.4, -2, 38, 0.36], [-91.8, -150.4, 6, 29, 0.36], [-149.8, -268.4, 7, 40, 0.36], [-267.8, -510, -6, 40, 0.46], [-544, -590, 8, 46, 0.42]]) for (const { g, z, d } of markbitar(m, z0, z1, y0, langd, slag, ruta)) {
    const f = new THREE.Mesh(g, marksno), k = new THREE.Mesh(g, linje), grupp = new THREE.Group();
    f.receiveShadow = f.castShadow = true;
    grupp.add(f, k);
    vy.rot.add(grupp);
    vy.bitar.push({ g: grupp, z, d: d + 0.6 });
  }
  for (const q of FJALL.is) isyta(vy, q);

  // ---------- Granar på vallarna ----------
  const tathet = (z: number) => (z > -92 ? 0.62 : z < -270 && z > -505 ? 0.8 : 0);
  for (let z = 18; z > -505; z -= 2.1) for (const s of [-1, 1]) for (const rad of [0, 1, 2]) {
    const n = Math.round(z * 10) + s * 7 + rad * 131;
    if (slump(n, 1) > tathet(z) * (rad ? 0.75 : 1)) continue;
    const ut = z < -270 ? (Math.abs(z + 437) < 19 ? 14.6 : 10.8) : 15.2, x = s * (ut + rad * 3.6 + slump(n, 2) * 2.6), zz = z + slump(n, 3) * 1.8, h = (3.4 + slump(n, 4) * 2.6) * (rad ? 1.1 : 0.95);
    if (z < -270 && FJALL.slade.sprickor.some((q) => q.granar.some(({ gran: [gx, gz] }) => Math.hypot(gx - x, gz - zz) < 3))) continue;
    kall.lagg(zz, ...gran(h, Math.abs(n), rad ? 3 : h > 5 ? 5 : 4, rad > 0).map((g) => pa(g, x, m.yta(x, zz) - 0.12, zz, [(slump(n, 5) - 0.5) * 0.08, slump(n, 6) * 6, (slump(n, 7) - 0.5) * 0.1])));
  }
  GRANAR.forEach(([x, y, z, h], i) => { kall.lagg(z, ...gran(h, i + 40).map((g) => pa(g, x, y - 0.08, z, [0, i, 0])), pa(driva(1.05, 0.26, 0.95, i), x, y, z)); });
  STENAR.forEach(([x, y, z, r], i) => { kall.lagg(z, pa(klump(r * 1.15, r * 1.2, r, i + 3, z > -140), x, y + r * 0.1, z, [0, i * 1.7, 0]), pa(driva(r * 1.7, r * 0.34, r * 1.3, i + 9), x + 0.1, y, z + 0.25)); });
  for (const [z0, z1] of [[14, -90], [-148, -164]]) for (let z = z0; z > z1; z -= 5.3) for (const s of [-1, 1]) {
    const n = Math.round(z * 7) + s, x = s * (13.6 + slump(n, 1) * 1.4), y = m.yta(x, z);
    if (y > -50 && slump(n, 2) > 0.35) kall.lagg(z, pa(driva(1.2 + slump(n, 3), 0.5 + slump(n, 4) * 0.35, 0.9 + slump(n, 5) * 0.6, n), x, y - 0.1, z, [0, slump(n, 6) * 3, 0]));
  }

  // ---------- Lyktor ----------
  const glas = new THREE.InstancedMesh(lyktglas(), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#fff0c8' }), LYKTOR.length), sken = varmtsken(LYKTOR.length), M = new THREE.Matrix4();
  LYKTOR.forEach(([x, y, z], i) => {
    const vrid = slump(i, 9) * 0.5 - 0.25, c = Math.cos(vrid), t = Math.sin(vrid);
    kall.lagg(z, ...lyktstolpe(i).map((g) => pa(g, x, y, z, [0, vrid, 0])), pa(driva(0.62, 0.22, 0.55, i + 70), x, y, z));
    const lx = x + LYKTA[0] * c + LYKTA[2] * t, lz = z - LYKTA[0] * t + LYKTA[2] * c;
    glas.setMatrixAt(i, M.makeTranslation(lx, y + LYKTA[1], lz));
    sken.setMatrixAt(i, M.makeScale(3.4, 3.4, 3.4).setPosition(lx, y + LYKTA[1], lz));
  });
  glas.frustumCulled = false;
  vy.rot.add(glas, sken);

  // ---------- Himlen ----------
  toppar(vy);
  himlen(vy);
  molnhav(vy, -140, -300, HOJD.R3 - 5.4, (z) => (z > -146.5 ? 20 : z < -262 ? 13 : 0));
  molnhav(vy, -505, -640, HOJD.R3 - 5.4);
  let egna = false;
  vy.uppdatera.push(() => {
    if (egna) return;
    egna = true;
    // De runda kullarna och skyarna hör till de andra kapitlen. Här är det fjäll i stället.
    vy.fjarran.children.slice(-2).forEach((g) => (g.visible = false));
  });
  return { m, kall };
}
