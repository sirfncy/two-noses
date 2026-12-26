import * as THREE from 'three';
import { boll, cyl, dimma, farga, hud, ihop, kantad, pa, piller, ring, ror, sak } from './former';
import { klam, type P3 } from './kameravag';

/**
 * Fabrikens linbana upp i fjället. Gondolerna är runda karameller i sitt papper, med fönster runt om och en lucka som fälls ner under dem.
 * Linan är av lakrits och går runt en stor klubba. Scenen till Norrskensfjället använder den både nere vid lastporten och uppe på hyllan.
 */
const P = Math.PI, V3 = THREE.Vector3;
type G = THREE.BufferGeometry;
export const GODIS = { hallon: '#e8466a', rosa: '#ff9db8', gradde: '#fff3ea', rod: '#e23b4e', mint: '#a9e3cf', mintmork: '#6cc3ab', gul: '#ffd257', lila: '#b99af2', lakrits: '#4a3b57', kex: '#e6b273', sno: '#ffffff' } as const;

/** Gondolens mått från dess mitt: radien, golvet, fönstrets nederkant och överkant, linan ovanför och halva luckans bredd i radianer. */
export const GONDOL = { r: 1.5, golv: -0.74, karm: -0.44, tak: 0.94, lina: 2.72, lucka: P / 5 } as const;
/** Så långt från klubbans mitt linan går. */
export const SLINGA = 2.4;
const { r: R, golv, karm, tak, lina, lucka } = GONDOL;
/** Karamellens radie på höjden y. */
export const vidd = (y: number, r: number = R) => Math.sqrt(Math.max(0, r * r - y * y));

/** En yta där varje smal bit har sin egen färg, så att ränderna får skarpa kanter. Raderna går uppifrån och ner. */
export function randig(rader: P3[][], farg: (bit: number, rad: number) => string, sluten = true): G {
  const g = hud(rader as [number, number, number][][], sluten, false), I = g.index!.count, bredd = sluten ? rader[0].length : rader[0].length - 1, c = new THREE.Color(), a = new Float32Array(I * 3), u = g.toNonIndexed();
  for (let i = 0; i < I; i++) { const ruta = Math.floor(i / 6); c.set(farg(ruta % bredd, Math.floor(ruta / bredd))).toArray(a, i * 3); }
  return u.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
/** Ett rör med ränder som går runt det, som en polkagris. */
export function polkaror(p: P3[], r: number, { farger = [GODIS.rod, GODIS.gradde] as readonly string[], n = 12, steg = 20, varv = 3 } = {}): G {
  const k = new THREE.CatmullRomCurve3(p.map((q) => new V3(...q))), ram = k.computeFrenetFrames(steg, false), rader: P3[][] = [], per = n / (farger.length * 2);
  const rad = (i: number, rr: number) => { const m = k.getPointAt(i / steg), N = ram.normals[i], B = ram.binormals[i]; rader.push(Array.from({ length: n }, (_, j): P3 => { const w = -(j / n + (varv * i) / steg) * 2 * P, c = Math.cos(w) * rr, s = Math.sin(w) * rr; return [m.x + N.x * c + B.x * s, m.y + N.y * c + B.y * s, m.z + N.z * c + B.z * s]; })); };
  rad(0, 0.001);
  for (let i = 0; i <= steg; i++) rad(i, r);
  rad(steg, 0.001);
  return randig(rader, (bit) => farger[Math.floor(bit / per) % farger.length]);
}

// ---------- Karamellen ----------
const SIDOR = 40, PER = 2 * P / SIDOR, LUCKBITAR = Math.round((2 * lucka) / PER);
/** Hörn k runt karamellen. De första bitarna är luckan, mitt för z+. */
const hornet = (k: number, y: number, r: number): P3 => { const v = k * PER - lucka; return [Math.sin(v) * r, y, Math.cos(v) * r]; };
const varvet = (y: number, r: number, fran = 0, till = SIDOR - 1) => Array.from({ length: till - fran + 1 }, (_, k) => hornet(fran + k, y, r));
/** Låt ytan vara en del av ett klot: riktningen är rakt ut, eller rakt in på insidan. */
function klotyta(g: G, ut: 1 | -1 = 1) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) / ut; n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); }
  return g;
}
const bagen = (v: number, y0: number, y1: number, r: number, n = 6): P3[] => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return [Math.sin(v) * vidd(y, r), y, Math.cos(v) * vidd(y, r)]; });
const runtom = (y: number, r: number, v0: number, v1: number, n: number): P3[] => Array.from({ length: n + 1 }, (_, i) => { const v = v0 + ((v1 - v0) * i) / n; return [Math.sin(v) * r, y, Math.cos(v) * r]; });
/** Det tvinnade papperet i ena änden: en smal hals och sedan en veckad solfjäder. */
function papper(farg: string, ljus: string, per = 3): G {
  const n = per * 18, rad = (x: number, r: number, veck: number): P3[] => Array.from({ length: n }, (_, k) => { const v = (k / n) * 2 * P, w = Math.cos(v * 9); return [x + w * veck, Math.cos(v) * r * (1 + w * veck * 0.5), -Math.sin(v) * r * (1 + w * veck * 0.5)]; });
  return randig([rad(1.4, 0.3, 0), rad(1.52, 0.16, 0), rad(1.64, 0.12, 0), rad(1.78, 0.2, 0.02), rad(2.02, 0.46, 0.06), rad(2.32, 0.74, 0.11), rad(2.36, 0.74, 0.11), rad(2.08, 0.42, 0.06), rad(1.84, 0.16, 0.02), rad(1.76, 0.01, 0)], (bit) => (Math.floor(bit / per) % 2 ? farg : ljus));
}
/** Hela karamellen utom luckan. `grov` är för dem som bara syns på håll, och de har luckan stängd. */
function skalet(farg: string, ram: string, grov = false): G[] {
  const ljus = GODIS.gradde, rand = (bit: number) => (Math.floor(bit / 2) % 2 ? ljus : farg), oppen = (bit: number) => rand(bit + LUCKBITAR), hojder = (y0: number, y1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => R * Math.sin(Math.asin(y0 / R) + ((Math.asin(y1 / R) - Math.asin(y0 / R)) * i) / n)), del: G[] = [];
  // Insidan får ingen kontur, annars syns den som svarta fläckar genom fönstren.
  const inne: G[] = [];
  const upp = grov ? 4 : 7;
  del.push(klotyta(randig(hojder(golv, -R, upp).map((y) => varvet(y, vidd(y))), rand)));
  if (grov) del.push(klotyta(randig(hojder(karm, golv, 2).map((y) => varvet(y, vidd(y))), rand)));
  else {
    del.push(klotyta(randig(hojder(karm, golv, 2).map((y) => varvet(y, vidd(y), LUCKBITAR, SIDOR)), oppen, false)));
    // Insidan: en ljus vägg, ett golv av kex och ett tak.
    inne.push(klotyta(randig(hojder(golv, karm, 2).map((y) => varvet(y, vidd(y, R - 0.09), LUCKBITAR, SIDOR)), () => '#ffdfe6', false), -1), klotyta(randig(hojder(tak, R - 0.1, 5).map((y) => varvet(y, vidd(y, R - 0.09))), () => '#ffe9d8'), -1));
    inne.push(farga(new THREE.CylinderGeometry(vidd(golv - 0.05) - 0.03, vidd(golv - 0.05) - 0.03, 0.05, 36).translate(0, golv - 0.025, 0), (x, _y, z) => (Math.abs(Math.hypot(x, z) - 0.92) < 0.05 ? '#c98d55' : GODIS.kex)));
  }
  del.push(klotyta(randig(hojder(R, tak, grov ? 4 : 6).map((y) => varvet(y, Math.max(0.001, vidd(y)))), rand)));
  // Snön på taket, med en flikig kant.
  const flik = (v: number) => 0.075 * Math.sin(v * 5 + 0.6) + 0.04 * Math.sin(v * 8 + 2), nsno = grov ? 16 : 40;
  const snon = farga(hud([0.02, 0.3, 0.52, 0.68, 0.755, 0.79].map((v, i) => Array.from({ length: nsno }, (_, k): [number, number, number] => { const a = (k / nsno) * 2 * P, w = v + flik(a) * [0, 0, 0.5, 1, 1, 1][i], rr = R + [0.15, 0.15, 0.145, 0.125, 0.07, -0.03][i]; return [Math.sin(a) * Math.sin(w) * rr, Math.cos(w) * rr, Math.cos(a) * Math.sin(w) * rr]; })), true, false), (x, y, z) => (Math.hypot(x, y, z) < R + 0.1 ? '#cfe0f7' : GODIS.sno));
  // Karmen, takfoten, stolparna och papperet.
  const sidor = grov ? 5 : 8, m = grov ? 14 : 34, rk = vidd(karm) - 0.02;
  if (grov) del.push(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(runtom(karm, rk, 0, 2 * P, 16).slice(0, -1).map((q) => new V3(...q)), true), 20, 0.055, sidor), ram));
  else {
    // Karmen följer öppningens kant ner till golvet och runt igen.
    const l = lucka + 0.02, vagg = [...runtom(karm, rk, l, 2 * P - l, 24), ...bagen(-l, karm - 0.1, golv + 0.06, R - 0.02, 2), ...runtom(golv + 0.01, vidd(golv) - 0.02, -lucka + 0.06, lucka - 0.06, 5), ...bagen(l, golv + 0.06, karm - 0.1, R - 0.02, 2)];
    del.push(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vagg.map((q) => new V3(...q)), true, 'centripetal'), 90, 0.052, sidor, true), ram));
  }
  del.push(farga(new THREE.TorusGeometry(vidd(tak) + 0.01, 0.068, sidor, m).rotateX(P / 2).translate(0, tak, 0), ram));
  for (const [v, r] of [[lucka + 0.02, 0.05], [-lucka - 0.02, 0.05], [P / 2, 0.075], [-P / 2, 0.075], [P * 0.8, 0.05], [-P * 0.8, 0.05]]) del.push(ror(bagen(v, karm, tak, R - 0.03) as [number, number, number][], r, ram, grov ? 4 : 8, sidor));
  del.push(papper(farg, ljus, grov ? 2 : 3), papper(farg, ljus, grov ? 2 : 3).rotateY(P));
  // Inuti sitter papperet fast med en rund knapp.
  for (const v of [-1, 1]) inne.push(pa(boll(0.31, ram, grov ? 10 : 18), v * 1.4, 0, 0, [0, 0, 0], [0.22, 1, 1]));
  // Kroken upp till linan, med två små trissor.
  del.push(pa(cyl(0.2, 0.26, 0.14, GODIS.lakrits, 14), 0, R + 0.08, 0), pa(cyl(0.055, 0.07, lina - R, GODIS.lakrits, 8), 0, (lina + R) / 2, 0), pa(piller(0.09, 0.42, GODIS.lakrits), 0, lina, 0, [0, 0, P / 2]));
  if (!grov) for (const s of [-1, 1]) del.push(pa(cyl(0.15, 0.15, 0.09, ram, 16), s * 0.24, lina + 0.13, 0, [P / 2, 0, 0]));
  const platt = (g: G) => { const u = g.index ? g.toNonIndexed() : g; u.deleteAttribute('uv'); return u; };
  return [...del.map((g) => kantad(platt(g), 1)), kantad(platt(snon), 0.7), ...inne.map((g) => kantad(platt(g), 0))];
}
/** Luckan: en bit av klotet strax utanför resten, med karm och en rand under fönstret. */
function luckan(farg: string, ram: string): G {
  const r = R + 0.1, bit = (rr: number, ut: 1 | -1) => { const h = [karm, (karm + golv) / 2, golv + 0.02]; return klotyta(randig((ut > 0 ? h : [...h].reverse()).map((y) => varvet(y, vidd(y, rr), 0, LUCKBITAR)), (k) => (Math.floor(k / 2) % 2 ? GODIS.gradde : farg), false), ut); };
  const v = lucka + 0.01, kant = [...runtom(golv + 0.02, vidd(golv + 0.02, r), -v + 0.05, v - 0.05, 5), ...bagen(v, golv + 0.12, tak - 0.12, r, 5), ...runtom(tak - 0.02, vidd(tak - 0.02, r), v - 0.05, -v + 0.05, 5), ...bagen(-v, tak - 0.12, golv + 0.12, r, 5)];
  return ihop([bit(r, 1), bit(r - 0.03, -1), farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kant.map((q) => new V3(...q)), true, 'centripetal'), 70, 0.05, 8, true), ram), ror(runtom(karm, vidd(karm, r), -v, v, 6) as [number, number, number][], 0.04, ram, 10, 7), pa(piller(0.045, 0.26, GODIS.gul), 0, karm - 0.14, vidd(karm - 0.14, r) + 0.05, [0, 0, P / 2])]);
}

/** Glaset: nästan osynligt, med ljus kant och två penseldrag av glans. `imma` är två fläckar av andedräkt: plats och hur mycket. */
export const imma = [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)];
const glasfarg = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt, imma: { value: imma } },
  vertexShader: `varying vec3 vP,vN,vV;void main(){vP=position;
#ifdef USE_INSTANCING
mat4 q=modelViewMatrix*instanceMatrix;
#else
mat4 q=modelViewMatrix;
#endif
vec4 m=q*vec4(position,1.);vN=normalize(mat3(q)*normal);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec3 df;uniform float dn,dl;uniform vec4 imma[2];varying vec3 vP,vN,vV;
void main(){
  float k=1.-abs(dot(normalize(vN),normalize(vV))),s=vP.x*.75+vP.y*.9+vP.z*.12;
  float glans=smoothstep(.02,.0,abs(s-.62)-.1)*.3+smoothstep(.02,.0,abs(s-.36)-.03)*.24;
  float a=.045+.5*k*k*k+glans;vec3 f=vec3(.9,.97,1.);
  for(int i=0;i<2;i++){float d=length(vP-imma[i].xyz),w=imma[i].w,b=(1.-smoothstep(.1+.1*w,.16+.24*w,d))*min(1.,w*1.4);
    // Mitt i fläcken har nosen torkat bort imman.
    b*=smoothstep(.045,.085,d);a=max(a,b*.8);}
  float dis=smoothstep(dn,dl,length(vV));f=mix(f,df,dis);
  gl_FragColor=vec4(f,min(1.,a)*(1.-dis*.5));
  #include <colorspace_fragment>
}`,
});
function glaset(fran: number, till: number, r: number, sluten = false): G {
  const rader = Array.from({ length: 7 }, (_, i) => { const y = tak - ((tak - karm) * i) / 6; return varvet(y, vidd(y, r), fran, till); });
  return klotyta(hud(rader as [number, number, number][][], sluten, false));
}

/** Något som svänger efter med tröghet, som en gunga. */
class Gung {
  x = 0;
  v = 0;
  constructor(private styv: number, private broms: number) {}
  steg(mal: number, dt: number) {
    for (let kvar = Math.min(dt, 0.1); kvar > 1e-6; kvar -= 1 / 120) { const h = Math.min(kvar, 1 / 120); this.v += ((mal - this.x) * this.styv - this.v * this.broms) * h; this.x += this.v * h; }
    return this.x;
  }
}

/** Gondolen som hundarna åker i. `g` hänger i linan och `korg` är karamellens mitt: det som läggs där gungar med. */
export class Gondol {
  readonly g = new THREE.Group();
  readonly korg = new THREE.Group();
  /** 0 är stängd och 1 är öppen. Då ligger luckan under karamellen. */
  oppen = 0;
  private svang = new THREE.Group();
  private lucka = new THREE.Group();
  private fram = new Gung(16, 1.5);
  private sida = new Gung(13, 1.3);
  private ner = new Gung(150, 9);
  private vrid = new Gung(22, 2.6);
  constructor() {
    const glas = (g: G) => { const m = new THREE.Mesh(g, glasfarg); m.renderOrder = 4; return m; };
    const kropp = sak(ihop(skalet(GODIS.rosa, GODIS.hallon)), 0.045);
    // Taket ska inte göra det mörkt för hundarna.
    kropp.traverse((o) => (o.castShadow = false));
    this.lucka.add(sak(luckan(GODIS.rosa, GODIS.hallon), 0.04), glas(glaset(0, LUCKBITAR, R + 0.085)));
    this.lucka.traverse((o) => (o.castShadow = false));
    const lampa = new THREE.Mesh(boll(0.13, '#fff1c4', 14), new THREE.MeshBasicMaterial({ color: '#fff1c4' }));
    lampa.position.y = 1.22;
    this.korg.add(kropp, this.lucka, glas(glaset(LUCKBITAR, SIDOR, R - 0.02)), lampa);
    this.korg.position.y = -lina;
    this.svang.add(this.korg);
    this.g.add(this.svang);
  }
  /** En stöt: framåt, utåt och neråt i radianer och meter per sekund, och ett vrid. */
  knuff(fram: number, sida: number, ner = 0, vrid = 0) {
    this.fram.v += fram;
    this.sida.v += sida;
    this.ner.v += ner;
    this.vrid.v += vrid;
  }
  /** Tyngden drar gondolen mot `fram` och `sida`, och där hänger den när allt har lugnat sig. */
  steg(dt: number, fram = 0, sida = 0, vrid = 0) {
    this.svang.rotation.set(this.sida.steg(sida, dt), this.vrid.steg(vrid, dt), this.fram.steg(fram, dt));
    this.svang.position.y = -this.ner.steg(0, dt);
    this.lucka.rotation.x = this.oppen * 1.95;
  }
}

// ---------- Banan ----------
const KVART = (P * SLINGA) / 2;
/** Så högt linan har kommit l meter från klubban. Den lämnar stationen plant och stiger sedan jämnt. */
const stigning = (l: number, stiger: number) => (l > 0 ? stiger * (l - 3 + 3 * Math.exp(-l / 3)) : 0);
/** Var linan är, i meter från klubbans mitt. s är 0 mitt för kajen, minus på väg in och plus på väg ut. `vand` är stationen där uppe, som har sin kaj åt andra hållet. */
export function slingan(s: number, stiger: number, vand = false): { p: P3; vinkel: number } {
  const v = klam(s / SLINGA, -P / 2, P / 2), l = Math.max(0, Math.abs(s) - KVART), t = vand ? -1 : 1;
  return { p: [Math.sin(v) * SLINGA * t, stigning(l, stiger), (Math.cos(v) * SLINGA - l) * t], vinkel: v + (vand ? P : 0) };
}
/** Klubban som linan går runt: en stor virvel i rött och vitt med snö ovanpå, på en polkagrisstång. */
function klubban(): G {
  const r = [0.01, 0.5, 1, 1.5, 1.95, 2.18, 2.28, 2.3, 2.28, 2.18, 1.95, 1.5, 1, 0.5, 0.01], y = [0.2, 0.2, 0.2, 0.2, 0.2, 0.17, 0.1, 0, -0.1, -0.17, -0.2, -0.2, -0.2, -0.2, -0.2], n = 32;
  return randig(r.map((q, i) => Array.from({ length: n }, (_, k): P3 => { const v = (k / n) * 2 * P + q * 1.05; return [Math.sin(v) * q, y[i], Math.cos(v) * q]; })), (bit) => [GODIS.rod, GODIS.gradde, GODIS.rosa, GODIS.gradde][Math.floor(bit / 2) % 4]);
}

/** De andra gondolerna, i tre färger. De är likadana, så varje färg är ett enda ritanrop. */
class Raden {
  readonly g = new THREE.Group();
  private sorter;
  private glas: THREE.InstancedMesh;
  constructor(antal: number) {
    const per = Math.ceil(antal / 3) + 1, farger = [[GODIS.mint, GODIS.mintmork], [GODIS.gul, '#f09a3e'], [GODIS.lila, '#7f62cf']];
    this.sorter = farger.map(([f, ram]) => {
      const form = sak(ihop(skalet(f, ram, true)), 0.055), [kropp, kant] = form.children.map((m) => { const q = m as THREE.Mesh, i = new THREE.InstancedMesh(q.geometry, q.material as THREE.Material, per); i.frustumCulled = false; this.g.add(i); return i; });
      return { kropp, kant };
    });
    this.glas = new THREE.InstancedMesh(glaset(0, SIDOR, R - 0.02), glasfarg, per * 3);
    this.glas.renderOrder = 4;
    this.glas.frustumCulled = false;
    this.g.add(this.glas);
  }
  /** Varje gondol har ett nummer, och numret bestämmer färgen. */
  satt(platser: [nr: number, m: THREE.Matrix4][]) {
    this.sorter.forEach(({ kropp, kant }, k) => {
      const mina = platser.filter(([nr]) => ((nr % 3) + 3) % 3 === k);
      kropp.count = kant.count = Math.min(mina.length, kropp.instanceMatrix.count);
      for (let i = 0; i < kropp.count; i++) { kropp.setMatrixAt(i, mina[i][1]); kant.setMatrixAt(i, mina[i][1]); }
      kropp.instanceMatrix.needsUpdate = kant.instanceMatrix.needsUpdate = true;
    });
    this.glas.count = Math.min(platser.length, this.glas.instanceMatrix.count);
    for (let i = 0; i < this.glas.count; i++) this.glas.setMatrixAt(i, platser[i][1]);
    this.glas.instanceMatrix.needsUpdate = true;
  }
}

/** Så många av gondolerna på andra sidan som finns åt vart håll från den man möter just nu. */
const MOTE = 3;
/** En station med sin klubba, linan åt båda håll och alla gondoler som hänger i den. */
export class Linbana {
  readonly g = new THREE.Group();
  readonly gondol = new Gondol();
  /** Så många meter den röda gondolen har kvar till kajen, eller har åkt från den. */
  s = 0;
  private klubba: THREE.Group;
  private rad: Raden;
  private alla: [number, THREE.Matrix4][] = [];
  /** `mitt` är klubbans mitt, `stiger` hur brant linan är, `langd` hur lång den är och `avstand` hur tätt gondolerna hänger. */
  constructor(private mitt: P3, private stiger: number, private vand: boolean, private o: { langd: number; stang: number; avstand?: number; fram?: number; bak?: number }) {
    const { langd, stang, fram = 4, bak = 4 } = o, vag: THREE.Vector3[] = [];
    for (let s = -langd - KVART; s <= langd + KVART + 0.01; ) { vag.push(new V3(...slingan(s, stiger, vand).p)); s += Math.abs(s) < KVART + 9 ? 0.6 : 7; }
    // Delas linan lika långt överallt blir bitarna runt klubban så långa att de skär in i kanten. Därför följer den punkterna, som ligger tätt där.
    const kurva = new THREE.CatmullRomCurve3(vag);
    kurva.getUtoTmapping = (u) => u;
    this.klubba = sak(klubban(), 0.05);
    this.klubba.add(sak(farga(new THREE.SphereGeometry(2.02, 26, 6, 0, 2 * P, 0, P / 2).scale(1, 0.17, 1).translate(0, 0.17, 0), (_x, y) => (y < 0.24 ? '#d5e4f8' : GODIS.sno)), 0.04));
    this.rad = new Raden(fram + bak + 2 * MOTE + 1);
    this.g.add(this.klubba, this.rad.g, this.gondol.g, sak(ihop([farga(new THREE.TubeGeometry(kurva, vag.length * 2, 0.05, 5), GODIS.lakrits)]), 0.02), sak(ihop([polkaror([[0, -stang, 0], [0, -stang * 0.5, 0], [0, 0.42, 0]], 0.24, { steg: Math.round(stang * 3), varv: stang * 0.42, n: 12 }), pa(boll(0.36, '#fff3c0', 16), 0, 0.72, 0), pa(boll(0.37, GODIS.sno, 14), 0, 0.92, 0, [0, 0, 0], [1, 0.45, 1]), pa(ring(0.28, 0.07, GODIS.hallon), 0, 0.42, 0, [P / 2, 0, 0])]), 0.045));
    this.g.position.set(...mitt);
    this.satt();
  }
  /** Ställer allt efter `s`. Gondolerna gungar lite av sig själva med tiden `t`. */
  satt(t = 0) {
    const { langd, avstand = 13, fram = 4, bak = 4 } = this.o, plats = (s: number) => slingan(s, this.stiger, this.vand), har = plats(this.s), alla: [number, THREE.Matrix4][] = [], mote = Math.round((-2 * this.s) / avstand);
    this.gondol.g.position.set(...har.p);
    this.gondol.g.rotation.y = har.vinkel;
    this.klubba.rotation.y = this.s / SLINGA;
    // De som hänger närmast på samma lina, och de som kommer emot på den andra.
    for (const k of new Set([...Array.from({ length: fram + bak + 1 }, (_, i) => i - bak), ...Array.from({ length: 2 * MOTE + 1 }, (_, i) => mote + i - MOTE)])) {
      const s = this.s + k * avstand;
      if (!k || Math.abs(s) > langd + KVART) continue;
      const q = plats(s), gung = new THREE.Euler(Math.sin(t * 1.3 + k * 2.1) * 0.05, q.vinkel, Math.sin(t * 1.7 + k) * 0.06, 'YXZ');
      alla.push([k, new THREE.Matrix4().compose(new V3(...q.p), new THREE.Quaternion().setFromEuler(gung), new V3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -lina, 0))]);
    }
    this.alla = alla;
    this.rad.satt(alla);
  }
  /** Ritar bara de gondoler som kameran ser. Kallas när den står på sin plats för bilden. */
  bara(kam: THREE.PerspectiveCamera) {
    kam.updateMatrixWorld();
    this.g.updateMatrixWorld();
    const ser = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
    this.rad.satt(this.alla.filter(([, m]) => ser.intersectsSphere(new THREE.Sphere(new V3().applyMatrix4(m).applyMatrix4(this.g.matrixWorld), R + lina))));
  }
  /** Mitten av karamellen när den hänger stilla, i världens mått. */
  mitten(s = this.s): P3 {
    const { p } = slingan(s, this.stiger, this.vand);
    return [this.mitt[0] + p[0], this.mitt[1] + p[1] - lina, this.mitt[2] + p[2]];
  }
}
