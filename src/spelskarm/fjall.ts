import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Bana } from '../regler/bana';
import { banhojd } from '../regler/slade';
import { ELDEN, FJALL, GRANAR, HOJD, ISKANTER, LYKTOR, STENAR } from '../varldar/norrskensfjallet';
import { kallt, KANT, KONTUR, marksno, snofarg, styrka } from './fjallfarg';
import { himlen, himmel, molnhav, NORRSKEN } from './fjallhimmel';
import { molntussar } from './fjallmoln';
import { BACKENS, backbitar } from './backmark';
import { BYLJUS } from './fjallbyn';
import { bakkant, Marken, markbitar, type Slag } from './fjallmark';
import { driva, gran, klump, LYKTA, lyktglas, lyktstolpe } from './fjallvaxt';
import { granskymd } from './fjallsikt';
import { glsl, kontur, pa, remsa, slump, tiden, utanSkugga } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P2 = [number, number];
/** Vägen genom fjället, upptrampad i snön: visar vart man ska utan ord. */
const STIGAR: P2[][] = [
  [[0, 14], [0.4, 4], [-0.6, -6], [-1.4, -14], [-4, -21], [-5.2, -24.4]],
  [[6.4, -25], [6, -31], [3, -35.6], [0, -38.6]], [[-6.5, -34], [-5, -36.8], [0, -39]],
  [[0.6, -50], [1.2, -54], [-1.4, -58], [-4.6, -64], [-5, -69.6]],
  [[2.4, -75], [1, -79], [0, -85], [0, -92], [0, -96]], [[0, -105], [0, -110]], [[0, -126.4], [0, -167.4]], [[0, -171.4], [0, -174]],
  [[-0.4, -181.6], [0, -188], [0.4, -195], [0.2, -203]], [[0, -227.5], [0, -234]], [[0, -244], [0.6, -249], [1.6, -256]], [[4.6, -269.4], [4.8, -276.6]],
  [[0, -376.6], [0.4, -383], [0.6, -388]], [[0, -1122], [0, -1132], [0, -1141]],
];
/** Varma ljus i kylan: var de är och hur långt skenet når på snön. */
export const LJUS: [x: number, y: number, z: number, r: number][] = [...LYKTOR.map(([x, y, z]): [number, number, number, number] => [x + LYKTA[0], y + 0.9, z, 4.2]), [ELDEN[0], ELDEN[1] + 0.4, ELDEN[2], 5.4], ...BYLJUS];

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const tillStig = (x: number, z: number) => {
  let d = 9;
  for (const s of STIGAR) for (let i = 1; i < s.length; i++) {
    const [ax, az] = s[i - 1], [bx, bz] = s[i], u = bx - ax, w = bz - az, t = klam(((x - ax) * u + (z - az) * w) / (u * u + w * w));
    d = Math.min(d, Math.hypot(x - ax - u * t, z - az - w * t));
  }
  return d;
};
const mjukt = (a: number, b: number, x: number) => { const t = klam((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Hur blå snön är på framsidan av den låga kanten, och en bit ut på marken nedanför. */
const kantskugga = (y: number, z: number) => (z < -327.4 ? 0 : Math.max(1.5 * mjukt(0.02, 0.3, y) * (1 - mjukt(0.75, 1.08, y)), y < 0.5 ? 0.85 * mjukt(-324.6, -326.2, z) : 0));
const slag: Slag = (x, y, z, ny) => {
  // Den låga snökanten före valven är bara snö, för berg i något så lågt blir en smal rand med taggar. Den är blå på framsidan och vid foten i stället.
  const kant = z < -324 && z > -329.5, is = z > -183 ? 1 : kant ? 0 : -1;
  const niva = z > -73.2 ? 4 : z < -233.5 && z > -244.5 ? 16.1 : z < -834 && z > -1076 ? banhojd(FJALL.slade, z) + 0.05 : 99;
  const ner = kant ? kantskugga(y - HOJD.I2, z) : niva > 90 ? 0 : klam((niva - y - 0.1) / (z < -834 ? 1.6 : 3.8), 0, 2);
  let varm = 0;
  for (const [lx, ly, lz, r] of LJUS) if (Math.abs(z - lz) < r) varm = Math.max(varm, 1 - Math.hypot(x - lx, (y - ly) * 1.2, z - lz) / r);
  return [is, ner, varm, ny > 0.6 && Math.abs(x) < 13 ? 1 - klam((tillStig(x, z) - 0.7) / 1.5) : 0];
};

/** Blank is: djupt blågrön med vita sprickor, frusna bubblor och ett och annat höstlöv, och norrskenet speglar sig i den. */
export const blankis = kallt('fjallblank', `
float kn=vK+(n3(vP_*1.6)-.5)*.7;
vec3 V=normalize(vP_-cameraPosition);
vec2 rip=(vec2(n3(vec3(vP_.x*1.4,2.,vP_.z*.45)),n3(vec3(vP_.x*1.4,8.,vP_.z*.45)))-.5)*.2;
vec3 R=normalize(vec3(V.x+rip.x,-V.y+abs(rip.y),V.z));
float djup=n3(vec3(vP_.x*.24,1.,vP_.z*.24))*.65+n3(vec3(vP_.x*.9,4.,vP_.z*.6))*.35;
vec3 b_=mix(${glsl('#5fb6e4')},${glsl('#2a72b8')},smoothstep(.25,.75,djup));
b_=mix(b_,${glsl('#bfe9fa')},smoothstep(.6,.72,n3(vec3(vP_.x*.5+vP_.z*.32,6.,vP_.z*1.7)))*.4);
float s1=abs(n3(vec3(vP_.x*.42+vP_.z*.3,3.,vP_.z*.5-vP_.x*.12))-.5),s2=abs(n3(vec3(vP_.x*.9,13.,vP_.z*.8))-.5);
// Sprickorna kommer i stråk, med lugn is emellan.
float strak=smoothstep(.46,.66,n3(vec3(vP_.x*.17+3.,5.,vP_.z*.21)));
b_=mix(b_,vec3(.93,.99,1.),max(smoothstep(.013,.004,s1),smoothstep(.008,.002,s2)*.5)*(.12+.58*strak));
vec3 bc=vP_*vec3(2.6,0.,2.6),bi=floor(bc);float bh=h3(bi);
b_=mix(b_,vec3(.9,.98,1.),step(.86,bh)*(1.-smoothstep(.1,.16,length(fract(bc).xz-vec2(.3+.4*h3(bi+3.),.3+.4*h3(bi+5.)))))*.6);
// Ett frostigt band längs kanten, där snön har blåst in.
b_=mix(${glsl('#e6f3ff')},b_,smoothstep(.1,.8,kn));
diffuseColor.rgb=b_;diffuseColor.a=smoothstep(-.08,.14,kn);
float fres=pow(1.-max(0.,-V.y),2.);
glod=(sken_(R)*.75+${glsl('#3f66b0')}*fres*.35)*smoothstep(.2,1.,kn)+b_*.1+vec3(.2,.5,.55)*vag_(vP_)*.6;`, {
  huvud: `varying vec3 vP_;varying float vK;uniform float skenstyrka;uniform vec2 utslag;`, uniformer: { skenstyrka: styrka, utslag: himmel.utslag },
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
  klar(vy: Varldsvy, kant = 0.045, skugga = true) {
    this.bitar.forEach((delar, n) => {
      const r = remsa(delar.sort((a, b) => b.z - a.z), (n + 1) * this.LANGD, kant, snofarg);
      const linje = r.g.children[1] as THREE.Mesh;
      linje.material = kontur(kant, KANT);
      if (!skugga) utanSkugga(r.g);
      vy.rot.add(r.g);
      const slut = n * this.LANGD - 3;
      vy.bitar.push({ ...r, z: (n + 0.5) * this.LANGD, d: this.LANGD, klipp: (fran, till, kontur, skugga, syns = fran) => { r.g.visible = slut < Math.min(fran, syns + 5); r.klipp(fran, till, kontur, skugga, syns); linje.visible = linje.geometry.drawRange.count > 0; } });
    });
    this.bitar.clear();
  }
}
/** Ritar bara trianglarna mellan två z. De ligger redan i ordning, närmast först. */
function rader(g: THREE.BufferGeometry) {
  const { index, attributes: { position: p } } = g, n = index!.count / 3, z = Float32Array.from({ length: n }, (_, q) => (p.getZ(index!.getX(q * 3)) + p.getZ(index!.getX(q * 3 + 1)) + p.getZ(index!.getX(q * 3 + 2))) / 3);
  // Den första triangeln som ligger längre bort än gränsen.
  const vid = (grans: number) => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (z[m] >= grans) a = m + 1; else b = m; } return a; };
  return (fran: number, till: number) => { const a = vid(fran + 0.6); const antal = Math.max(0, vid(till - 0.6) - a); g.setDrawRange(a * 3, antal * 3); return antal > 0; };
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

/** Fjällets sidor under den högsta toppen: ryggar och raviner som breder ut sig ner i molnen. */
function flanker(vy: Varldsvy, x0: number, z0: number) {
  const n = 96, rader = 15, P: number[] = [], S: number[] = [], I: number[] = [];
  for (let j = 0; j < rader; j++) for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * Math.PI * 2, k = j / (rader - 1), c = Math.cos(a), s = Math.sin(a);
    // Ryggarna ligger på samma plats hela vägen ner och blir större, så att det ser ut som ett berg.
    const rygg = 1 - Math.abs(brus(c * 2.3 + 4, 1.5, s * 2.3 + 4) * 2 - 1), smatt = brus(c * 6 + 9, k * 3, s * 6 + 9) - 0.5, r = 15.6 + k ** 0.9 * (22 + rygg * 15) + smatt * k * 6;
    P.push(x0 + c * r, 22.6 - k * 5.2 - k * k * 14 + (rygg - 0.5) * k * 5 + smatt * 1.6 * Math.min(1, k * 3), z0 + s * r);
    if (i && j) { const q = j * (n + 1) + i; I.push(q - n - 2, q - n - 1, q - 1, q - n - 1, q, q - 1); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setIndex(I);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) S.push(...slag(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N.getY(i)));
  g.setAttribute('slag', new THREE.Float32BufferAttribute(S, 4)).setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)).setAttribute('kontur', N);
  const m = new THREE.Mesh(g, marksno);
  m.receiveShadow = true;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: z0, d: 70 });
}

/** Bygger marken och allt som står på den, och svarar på hur högt den ligger. `kall` är penseln för det som står still. Den stängs när hela kapitlet är byggt. */
export function bygg(vy: Varldsvy, b: Bana) {
  const m = new Marken(b.block, FJALL.slade), linje = kontur(0.05, KONTUR), kall = new Kallpensel(), bakom = new Kallpensel(), plattor: { g: THREE.Object3D; bort: number }[] = [];
  const bitar = [[24, -92.4, -2, 39, 0.36], [-91.8, -186.4, 6, 30, 0.36], [-185.8, BACKENS[0] - 1, 9.2, 40, 0.42], [BACKENS[1] + 1, -834.4, 9.2, 40, 0.42], [-833.8, -1076, -6, 41, 0.52], [-1112, -1154, 19.4, 42, 0.42]].flatMap(([z0, z1, y0, langd, ruta]) => markbitar(m, z0, z1, y0, langd, slag, ruta));
  for (const { g, kanter, z, d } of [...bitar, ...backbitar(slag)]) {
    const f = new THREE.Mesh(g, marksno), k = new THREE.Mesh(kanter, linje), inre = new THREE.Group(), grupp = new THREE.Group();
    f.receiveShadow = k.castShadow = true;
    inre.add(f, k);
    grupp.add(inre);
    vy.rot.add(grupp);
    plattor.push({ g: grupp, bort: z - d / 2 });
    // Öarna på norrskensvägen syns långt bortifrån, som blå skuggor mot molnen. Inifrån tunnlarna syns de inte.
    const o = z < -186 && z > BACKENS[0], ytan = rader(g), kanten = rader(kanter), nu = { fran: 0, skugga: 0, syns: 0, kontur: 0 };
    k.onBeforeShadow = () => kanten(nu.fran, nu.skugga);
    k.onAfterShadow = () => kanten(nu.syns, nu.kontur);
    // Bara raderna från bildens nederkant till dimman ritas. Det som ligger nedanför bilden kastar ändå skugga in i den.
    vy.bitar.push({ g: grupp, z, d: d + (o ? 98 : 0.6), klipp: (fran, till, kontur, skugga, syns = fran) => {
      const langst = o ? -1165 : till;
      inre.visible = (!o || fran < -172 || z + d / 2 > till);
      Object.assign(nu, { fran, syns, skugga: o ? langst : Math.max(till, skugga), kontur: o ? langst : Math.max(till, kontur) });
      f.visible = ytan(syns, langst);
      // Ligger allt nedanför bilden räcker det med skuggan från det som är närmast.
      k.visible = kanten(Math.min(fran, syns + 5), nu.skugga);
      kanten(syns, nu.kontur);
    } });
  }
  for (const q of FJALL.is) isyta(vy, q);

  // ---------- Granar på vallarna ----------
  const tathet = (z: number) => (z > -92 ? 0.62 : z < -836 && z > -1071 ? 0.8 : 0);
  /** Där stammarna står, så att renarna kan springa mellan dem. */
  const stammar: [x: number, z: number][] = GRANAR.map(([x, , z]) => [x, z]);
  /** Den lägsta marken under stammen. Där marken lutar svävar annars ena sidan av foten. */
  const foten = (x: number, z: number) => Math.min(...[[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([dx, dz]) => m.yta(x + dx, z + dz)));
  for (let z = 18; z > -1071; z -= 2.1) for (const s of [-1, 1]) for (const rad of [0, 1, 2]) {
    const n = Math.round(z * 10) + s * 7 + rad * 131;
    if (slump(n, 1) > tathet(z) * (rad ? (rad > 1 && z < -836 ? 0.55 : 0.75) : 1)) continue;
    const ut = z < -836 ? (Math.abs(z + 1003) < 19 ? 14.6 : 10.8) : 15.2, x = s * (ut + rad * 3.6 + slump(n, 2) * 2.6), zz = z + slump(n, 3) * 1.8, h = (3.4 + slump(n, 4) * 2.6) * (rad ? 1.1 : 0.95);
    if (z < -836 && FJALL.slade.sprickor.some((q) => q.granar.some(({ gran: [gx, gz] }) => Math.hypot(gx - x, gz - zz) < 3))) continue;
    if (z > 11 && zz > bakkant(x) - 1.6) continue;
    stammar.push([x, zz]);
    // I dalen kastar bara de främsta skugga på banan.
    (rad && z < -836 ? bakom : kall).lagg(zz, ...gran(h, Math.abs(n), rad ? 3 : h > 5 ? 5 : 4, rad > 0).map((g) => pa(g, x, foten(x, zz) - 0.12, zz, [(slump(n, 5) - 0.5) * 0.08, slump(n, 6) * 6, (slump(n, 7) - 0.5) * 0.1])));
  }
  bakom.klar(vy, 0.045, false);
  // Klippan med stjärnans guldben står mellan kameran och platsen bakom den.
  vy.skymmare.push({ x: -8.5, z: -266.5, r: 2, botten: HOJD.I2, topp: HOJD.STJARN });
  // Den som står tätt bakom en vall av is ser man annars inte alls. Snön buktar upp en bit över kanten.
  for (const [z, halv, topp, hojd] of ISKANTER) for (let x = halv + 0.4; x < 14; x += 0.7) for (const s of [-1, 1]) vy.skymmare.push({ x: s * x, z: z - 0.35, r: 0.42, botten: topp, topp: topp + hojd + 0.35 });
  GRANAR.forEach(([x, y, z, h], i) => { vy.skymmare.push(...granskymd(x, y, z, h)); kall.lagg(z, ...gran(h, i + 40).map((g) => pa(g, x, y - 0.08, z, [0, i, 0])), pa(driva(1.05, 0.26, 0.95, i), x, y, z)); });
  STENAR.forEach(([x, y, z, r], i) => { kall.lagg(z, pa(klump(r * 1.15, r * 1.2, r, i + 3, z > -176), x, y + r * 0.1, z, [0, i * 1.7, 0]), pa(driva(r * 1.7, r * 0.34, r * 1.3, i + 9), x + 0.1, y, z + 0.25)); });
  for (const [z0, z1] of [[14, -90], [-184, -207], [-224.6, -232]]) for (let z = z0; z > z1; z -= 5.3) for (const s of [-1, 1]) {
    // Utanför det som går att nå, så att ingen kan stå inuti en av dem.
    const n = Math.round(z * 7) + s, b = 1.2 + slump(n, 3), x = s * (13.9 + b * 1.15 + slump(n, 1) * 1.2), y = m.yta(x, z);
    if (y > -50 && slump(n, 2) > 0.35) kall.lagg(z, pa(driva(b, 0.5 + slump(n, 4) * 0.35, 0.9 + slump(n, 5) * 0.6, n), x, y - 0.1, z, [0, slump(n, 6) * 3, 0]));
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
  himlen(vy);
  molnhav(vy, -176, -444, HOJD.R3 - 5.4, (z) => (z > -182.5 ? 20 : z < -388 ? 13 : 0));
  molnhav(vy, -714, -866, HOJD.R3 - 5.4, () => 13);
  const toppmoln = molnhav(vy, -1071, -1174, HOJD.R3 - 5.4);
  // Tussarna ligger tätt runt öarnas fötter och glesare längre ut.
  const tussar: [number, number, number, number][] = [];
  const runt = (x: number, z: number, rx: number, rz: number, antal: number, nr: number) => { for (let i = 0; i < antal; i++) { const a = (i / antal) * Math.PI * 2 + slump(nr, i) * 0.8, s = 1.9 + slump(nr, i + 40) * 1.9; tussar.push([x + Math.cos(a) * (rx + s * 0.5), 10.6 + slump(nr, i + 20) * 0.8, z + Math.sin(a) * (rz + s * 0.4), s]); } };
  runt(0, -251, 8.4, 5, 9, 1);
  runt(4.5, -273, 5.2, 5.4, 9, 2);
  runt(-8.5, -266.5, 3.4, 3.4, 7, 3);
  runt(0, -294.5, 4.6, 4.6, 8, 4);
  // Inga runt den varma källan: där stack de upp ur vattnet.
  const [k0, k1] = FJALL.kanon.kant;
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = -188 - (i / 46) * 104; if (z > k0 + 2 || z < k1 - 2) tussar.push([s * (13 + slump(i, 51) * 26), 10.4 + slump(i, 52) * 0.9, z, 2.4 + slump(i, 53) * 3.2]); }
  for (let i = 0; i < 9; i++) tussar.push([(i - 4) * 5.4 + slump(i, 61) * 2, 10.6 + slump(i, 62), -373 - Math.abs(i - 4) * 0.4 + slump(i, 63) * 2, 2.6 + slump(i, 64) * 1.6]);
  molntussar(vy, tussar, true);
  molntussar(vy, Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2 + slump(i, 71), r = 21 + slump(i, 72) * 32; return [Math.cos(a) * r, 10.4 + slump(i, 73) * 1.4, -1133 + Math.sin(a) * r, 2.8 + slump(i, 74) * 3.6]; }));
  flanker(vy, 0, -1133);
  // Drivor på båda sidor om luckan där släden åker ner, så att kanten inte är rak.
  for (const [x, b, h] of [[-3.9, 1.5, 0.62], [-6.4, 2.1, 1.05], [-9.3, 1.9, 0.8], [-12, 2.4, 1.2], [4.6, 1.6, 0.7], [7.3, 2.3, 1.15], [10.4, 1.9, 0.75], [12.9, 2.3, 1.1]]) kall.lagg(-834.3, pa(driva(b, h, 1.15, Math.round(x * 7) + 268), x, m.yta(x, -834.3) - 0.1, -834.3));
  // En vägg av moln bakom hoppbacken, som släden flyger rakt igenom.
  molntussar(vy, Array.from({ length: 39 }, (_, i) => { const rad = Math.floor(i / 13); return [((i % 13) - 6 + (rad % 2) * 0.5) * 4.7 + slump(i, 81) * 2.4, 0.6 + rad * 4 + slump(i, 82) * 1.5, -1081.5 - slump(i, 83) * 4 - rad * 1.6, 4.6 + slump(i, 84) * 2.2]; }));
  let egna = false;
  vy.uppdatera.push(() => {
    if (egna) return;
    egna = true;
    // Himlen, de runda kullarna och skyarna hör till de andra kapitlen. Här finns allt det i en egen målning.
    vy.fjarran.children.slice(-3).forEach((g) => (g.visible = false));
  });
  /** Marken som ligger helt bakom kameran, som här kan stå mycket längre fram än i de andra kapitlen, behöver inte ritas. */
  const dolj = (kamera: number) => { for (const q of plattor) if (q.bort > kamera) q.g.visible = false; };
  return { m, kall, toppmoln, dolj, stammar };
}
