import * as THREE from 'three';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { Klot } from '../karaktarer/typ';
import type { Krok, Simning } from '../regler/simning';
import type { Bubblor } from './bubblor';
import { boll, BRUS, cyl, ihop, kontur, konturform, malat, pa, ring } from './former';
import { havsmaterial, LJUS, vattnet } from './havsfarg';
import { YTAN } from '../varldar/korallrevet';
import type { Hund } from './hund';

const P = Math.PI;
const ROD = new THREE.Color('#f2543f'), BLEK = new THREE.Color('#ffb39c'), MASSING = new THREE.Color('#ffc933'), MORK = new THREE.Color('#d98f1f');
/** Slangen är tjock och tydlig ner till hundarna. Högre upp löses den upp i ljuset, så att den aldrig står mitt i det man ska se. `delningen` är höjden där den delar sig. */
const uppe = { delningen: { value: 0 } };
const slangfarg = havsmaterial('slang', `${LJUS}diffuseColor.a*=mix(1.,1.-.86*smoothstep(2.6,6.,vVarld.y-delningen),under);`, 'uniform float delningen;', uppe);
slangfarg.transparent = true;
/** Linjen runt den smalnar av och är borta innan slangen börjar blekna. */
const slanglinje = (() => {
  const vanlig = kontur(0.03), m = vanlig.clone(), smal = 'mix(1.,1.-smoothstep(1.6,3.,(modelMatrix*vec4(position,1.)).y-delningen),under)';
  m.uniforms = { ...vanlig.uniforms, ...uppe, under: vattnet.under };
  m.vertexShader = m.vertexShader.replace('varying float vD;', 'varying float vD,vS;uniform float delningen,under;').replace('kontur*kbredd*', `kontur*kbredd*${smal}*`).replace('vD=-mv.z;', `vD=-mv.z;vS=${smal};`);
  m.fragmentShader = m.fragmentShader.replace('varying float vD;', 'varying float vD,vS;').replace('{gl_FragColor', '{if(vS<.04)discard;gl_FragColor');
  if (!m.vertexShader.includes('vS=mix') || !m.fragmentShader.includes('discard')) throw new Error('Konturen i former.ts har ändrats. Se slanglinje i slangvy.ts.');
  return m;
})();
/** Hjälmen i figurens egna mått: glasets mitt och radie, och halsringens plats, lutning och radie. */
const HJALM: Record<string, { c: [number, number, number]; r: number; hals: [number, number, number]; lut: number; R: number }> = {
  liten: { c: [0, 1.4, 0.64], r: 0.82, hals: [0, 0.83, 0.34], lut: 0.42, R: 0.5 },
  stor: { c: [0, 1.95, 0.96], r: 0.86, hals: [0, 1.36, 0.68], lut: 0.42, R: 0.52 },
};

/** Glas: hjälmarna, och den stora bubblan i scenen dit. */
export const glas = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: `${BRUS}varying vec3 vN,vV;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
// Nästan osynligt i mitten, med en tjock ljus kant och två glansfläckar som på en burk.
vec3 f=mix(vec3(.66,.9,1.),vec3(1.),smoothstep(.55,.85,k));float a=.1+.22*smoothstep(.35,.7,k)+.5*smoothstep(.62,.8,k);
// Ytterst samma mörka linje som på allt annat.
float linje=smoothstep(.86,.9,k);f=mix(f,vec3(.03,.06,.09),linje);a=mix(a,.85,linje);
vec2 q=(n.xy-vec2(-.46,.46))*mat2(.72,.69,-.69,.72);
float g=1.-smoothstep(.8,1.,length(q/vec2(.12,.3))),h=1.-smoothstep(.7,1.,length((n.xy-vec2(-.16,.72))/vec2(.09,.05))),s=1.-smoothstep(.6,1.,length((n.xy-vec2(.55,-.42))/vec2(.07,.13)));
f=mix(f,vec3(1.),max(g,h));a=max(a,max(max(g,h)*.92,s*.5));gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
});

/** Hundens egen färg på hjälmens ring och på slangen fram till den, så att man alltid ser vem som är vem, även mitt ute i vattnet. */
const ton = (k: Karaktar, mot: string, hur: number) => new THREE.Color(k.farg).lerp(new THREE.Color(mot), hur);
/** En rund glasburk med en ring om halsen i hundens färg och ett fäste för slangen. Sitter på huvudet och följer med när det rör sig. */
export function hjalm(k: Karaktar) {
  const FARG = `#${ton(k, '#ffffff', 0.12).getHexString()}`, SKUGGA = `#${ton(k, '#2b1c29', 0.3).getHexString()}`, SKRUV = `#${ton(k, '#ffffff', 0.72).getHexString()}`;
  const { c, r, hals, lut, R } = HJALM[k.storlek], g = new THREE.Group(), n = k.figur.nacke, kula = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), glas);
  kula.position.set(...c);
  kula.renderOrder = 5;
  // Fästet sitter snett bakåt uppe på hjälmen.
  const ut = new THREE.Vector3(0, 0.86, -0.52).normalize(), fot = new THREE.Vector3(...c).addScaledVector(ut, r), vrid = Math.atan2(ut.z, ut.y);
  const metall = konturform(ihop([
    pa(ring(R, 0.085, FARG), ...hals, [P / 2 + lut, 0, 0], [1, 1, 1.25]),
    pa(ring(R * 1.02, 0.045, SKUGGA), hals[0], hals[1] - 0.09, hals[2] - 0.06, [P / 2 + lut, 0, 0]),
    // Skruvar runt ringen.
    ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * 2 * P + 0.3, x = Math.sin(a) * (R + 0.05), z = Math.cos(a) * (R + 0.05); return pa(boll(0.052, SKRUV, 8), hals[0] + x, hals[1] - z * Math.sin(lut) + 0.05, hals[2] + z * Math.cos(lut) + 0.03); }),
    pa(cyl(0.13, 0.17, 0.12, FARG, 14), fot.x, fot.y, fot.z, [vrid, 0, 0]),
    pa(cyl(0.085, 0.1, 0.2, SKUGGA, 12), fot.x, fot.y + ut.y * 0.12, fot.z + ut.z * 0.12, [vrid, 0, 0]),
  ]));
  const m = new THREE.Mesh(metall, malat);
  m.castShadow = true;
  const linje = new THREE.Mesh(metall, kontur(0.035)), topp = new THREE.Object3D(), mun = new THREE.Object3D(), lock = new THREE.Group();
  topp.position.copy(fot).addScaledVector(ut, 0.2);
  mun.position.set(c[0], c[1] + r * 0.8, c[2] - r * 0.1);
  lock.matrixAutoUpdate = false;
  lock.add(kula, topp, mun);
  g.add(m, linje, lock);
  // Fästet följer med glaset, men ligger i samma form som ringen så att hela hjälmen ritas på en gång.
  const delar = ['position', 'normal', 'kontur'].map((n) => ({ a: (metall.attributes[n] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage), bas: Float32Array.from(metall.attributes[n].array) })), v = new THREE.Vector3();
  const uppe = Array.from({ length: metall.attributes.position.count }, (_, i) => i).filter((i) => delar[0].bas[i * 3 + 1] > c[1] + r * 0.4);
  /** Ringen lutar bakåt mot axlarna, så att den inte tar i skålen när hunden böjer sig ner. */
  const luta = (hur: number) => {
    const mitt = new THREE.Vector3(...hals);
    g.rotation.x = -0.34 * hur;
    g.position.copy(mitt).applyEuler(g.rotation).negate().add(mitt).add(new THREE.Vector3(-n[0], -n[1] + 0.05 * hur, -n[2] - 0.07 * hur));
    g.updateMatrixWorld(true);
  };
  /** Flyttar glaset med sitt fäste, i hjälmens egna mått. */
  const lyft = (till: THREE.Matrix4) => {
    lock.matrix.copy(till);
    lock.updateMatrixWorld(true);
    delar.forEach(({ a, bas }, k) => {
      for (const i of uppe) (v.fromArray(bas, i * 3), k ? v.transformDirection(till) : v.applyMatrix4(till), a.setXYZ(i, v.x, v.y, v.z));
      a.needsUpdate = true;
    });
  };
  g.position.set(-n[0], -n[1], -n[2]);
  // Glasets mitt och halsringen, räknat från huvudets led.
  const fran = (q: readonly [number, number, number]) => new THREE.Vector3(q[0] - n[0], q[1] - n[1], q[2] - n[2]);
  return { g, topp, mun, kula, lyft, luta, skala: k.figur.skala, mitt: fran(c), hals: fran(hals), lut };
}
export type Hjalm = ReturnType<typeof hjalm>;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Slangens omväg runt glaset: åt vilket håll (längs axeln, och bakåt) och hur mycket av den som syns. Under noll betyder att den inte har börjat. */
export interface Omvag { x: number; y: number; hur: number }
export const ingen = (): Omvag => ({ x: 0, y: 0, hur: -1 });
/** Hundens axel från sida till sida, som den slår kullerbyttor runt. */
export const tvaren = (vinkel: number) => new THREE.Vector3(Math.cos(vinkel), 0, -Math.sin(vinkel));
/**
 * Lägger till slangens sista bit in till hjälmen: rakt ut ur fästet och sedan i en båge åt det håll den kommer ifrån, så att den aldrig viks.
 * Sitter fästet på andra sidan glaset flyttas vägen dit, så att slangen går runt i stället för rakt igenom: åt det håll den kommer ifrån, och helst längs axeln. Med `minst` 1 gör den det redan innan det behövs.
 * `val` minns omvägen, så att den kommer mjukt.
 */
export function inTill(h: Hjalm, vag: THREE.Vector3[], axel: THREE.Vector3, val: Omvag, dt: number, minst = 0) {
  const r = 0.2, rakt = 0.14;
  const c = h.kula.getWorldPosition(new THREE.Vector3()), till = h.topp.getWorldPosition(new THREE.Vector3()), R = (h.kula.geometry as THREE.SphereGeometry).parameters.radius * h.skala;
  const nacke = till.clone().sub(c).normalize(), ut = till.clone().addScaledVector(nacke, rakt), D = vag[0], sist = vag.length - 1;
  const mal = Math.max(minst, 1 - mjuk((new THREE.Line3(ut, vag[sist]).closestPointToPoint(c, true, new THREE.Vector3()).distanceTo(c) - R * 0.8) / (R * 0.2 + 0.2)));
  const d = D.clone().sub(c), bak = nacke.clone().cross(axel).normalize(), x = klam(axel.dot(d) / 0.6, -1, 1), y = Math.sqrt(1 - x * x) * klam(bak.dot(d) / 0.3, -1, 1), m = val.hur < 0 ? 1 : Math.min(1, dt * 14);
  val.x += (x - val.x) * m;
  val.y += (y - val.y) * m;
  val.hur += (mal - val.hur) * m;
  if (val.hur > 0.001) {
    const langd = (R + 0.22) / Math.max(1e-3, Math.hypot(val.x, val.y)), bredvid = c.clone().addScaledVector(axel, val.x * langd).addScaledVector(bak, val.y * langd);
    for (let k = 1; k <= sist; k++) vag[k].lerp(D.clone().lerp(bredvid, k / sist), val.hur);
  }
  // Punkterna i bågen ligger lika tätt hur mycket den än böjer sig.
  const sida = vag[sist].clone().sub(ut).normalize(), langs = klam(sida.dot(nacke), -1, 1), hela = Math.acos(langs);
  sida.addScaledVector(nacke, -langs).normalize();
  const vid = (s: number) => { const v = Math.min(s / r, hela), kvar = s - r * v; return ut.clone().addScaledVector(nacke, r * Math.sin(v) + kvar * Math.cos(v)).addScaledVector(sida, r * (1 - Math.cos(v)) + kvar * Math.sin(v)); };
  vag.push(vid(r * 2.4), vid(r * 1.6), vid(r * 0.8), ut, till);
}
export interface Kapsel { a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number }
/** Svansen i sina egna mått, som den är formad i hund.ts. */
const SVANS: Klot[] = [[[0, 0, 0], [0, 0.3, -0.26], 0.12, 0.19, 0], [[0, 0.3, -0.26], [0, 0.62, -0.2], 0.19, 0.07, 0]];
/** Hundens kropp, svansen och glaset på huvudet, i världen. */
export function hindren({ f }: Hund, { figur }: Karaktar, h: Hjalm): Kapsel[] {
  const hoft = figur.framben[0][0][1], c = h.kula.getWorldPosition(new THREE.Vector3()), R = (h.kula.geometry as THREE.SphereGeometry).parameters.radius * h.skala;
  const klot = (del: THREE.Object3D, [a, b, ra, rb]: Klot, s: number, upp: number, skala: number): Kapsel => {
    const [p, q] = [a, b].map(([x, y, z]) => del.localToWorld(new THREE.Vector3(x * s, y - upp, z)));
    return { a: p, b: q, ra: (ra + 0.03) * skala, rb: (rb + 0.03) * skala };
  };
  return [
    ...figur.kropp.flatMap((q) => (q[0][0] ? [1, -1] : [1]).map((s) => klot(f.kropp, q, s, hoft, figur.skala))),
    ...(f.svans.visible ? SVANS.map((q) => klot(f.svans, q, 1, 0, figur.skala * figur.svans.skala)) : []),
    { a: c, b: c, ra: R, rb: R },
  ];
}
const TMP = [new THREE.Vector3(), new THREE.Vector3()];
/** Flyttar en punkt ut ur det den har hamnat i. */
function utanfor(p: THREE.Vector3, hinder: readonly Kapsel[], luft: number) {
  const [q, l] = TMP;
  let tog = false;
  for (const { a, b, ra, rb } of hinder) {
    const t = klam(q.subVectors(p, a).dot(l.subVectors(b, a)) / Math.max(1e-6, l.lengthSq())), R = ra + (rb - ra) * t + luft;
    q.copy(a).addScaledVector(l, t);
    const d = q.distanceTo(p);
    if (d < R) p.sub(q).multiplyScalar(R / Math.max(d, 1e-4)).add(q), (tog = true);
  }
  return tog;
}
/** Rundar av böjarna, så att slangen aldrig viks, och lägger det som har hamnat i en hund eller ett glas utanpå. */
export function undvik(punkter: THREE.Vector3[], hinder: Kapsel[], tjock = 0.075) {
  const q = new THREE.Vector3(), l = new THREE.Vector3();
  for (let varv = 0; varv < 10; varv++) for (let i = 2; i < punkter.length - 4; i++) punkter[i].lerp(q.addVectors(punkter[i - 1], punkter[i + 1]).multiplyScalar(0.5), 0.6);
  for (let varv = 0; varv < 2; varv++) for (let i = 3; i < punkter.length; i++) for (const { a, b, ra, rb } of hinder) {
    const p = punkter[i], t = klam(q.subVectors(p, a).dot(l.subVectors(b, a)) / Math.max(1e-6, l.lengthSq())), R = ra + (rb - ra) * t + tjock;
    q.copy(a).addScaledVector(l, t);
    const d = q.distanceTo(p);
    if (d < R) p.sub(q).multiplyScalar(R / Math.max(d, 1e-4)).add(q);
  }
}

/** Flera rör i samma form, så att hela slangen är ett enda föremål. */
export class Knippe {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private normal: Float32Array;
  constructor(private ringar: number[], private m: number, farg: (ror: number, i: number, j: number) => THREE.Color, material: THREE.Material = malat, linjen: THREE.Material = kontur(0.03)) {
    const n = ringar.reduce((a, b) => a + b, 0), f = new Float32Array(n * m * 3), index: number[] = [];
    let o = 0;
    ringar.forEach((antal, ror) => {
      for (let i = 0; i < antal; i++, o++) for (let j = 0; j < m; j++) {
        farg(ror, i, j).toArray(f, (o * m + j) * 3);
        if (i < antal - 1) index.push(o * m + j, o * m + ((j + 1) % m), (o + 1) * m + j, (o + 1) * m + j, o * m + ((j + 1) % m), (o + 1) * m + ((j + 1) % m));
      }
    });
    this.lage = new Float32Array(n * m * 3);
    this.normal = new Float32Array(n * m * 3);
    const nr = new THREE.BufferAttribute(this.normal, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(f, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, material), linje = new THREE.Mesh(this.geo, linjen);
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  /** De första ringarna, `rund` stycken, är en kula: där pekar normalerna även utåt längs röret, så att linjen går hela vägen runt. */
  satt(ror: number, mitt: THREE.Vector3[], r: (i: number) => number, rund = 0) {
    const { m } = this, bas = this.ringar.slice(0, ror).reduce((a, b) => a + b, 0), fram = new THREE.Vector3(), a = new THREE.Vector3(0.02, 0.01, 1), b = new THREE.Vector3(), q = new THREE.Vector3(), ut = new THREE.Vector3(), n = mitt.length;
    mitt.forEach((p, i) => {
      fram.subVectors(mitt[Math.min(n - 1, i + 1)], mitt[Math.max(0, i - 1)]).normalize();
      a.addScaledVector(fram, -a.dot(fram)).normalize();
      b.crossVectors(fram, a);
      const lut = i < rund ? klam((r(i + 1) - r(Math.max(0, i - 1))) / Math.max(1e-4, mitt[i + 1].distanceTo(mitt[Math.max(0, i - 1)])), -4, 4) : 0;
      for (let j = 0; j < m; j++) {
        const v = (j / m) * 2 * P, o = ((bas + i) * m + j) * 3;
        ut.set(0, 0, 0).addScaledVector(a, Math.cos(v)).addScaledVector(b, Math.sin(v));
        q.copy(p).addScaledVector(ut, r(i)).toArray(this.lage, o);
        (lut ? ut.addScaledVector(fram, -lut).normalize() : ut).toArray(this.normal, o);
      }
    });
    for (const namn of ['position', 'normal']) this.geo.attributes[namn].needsUpdate = true;
  }
}

/** DRIFT är hur mycket slangen lutar åt sidan på vägen upp, i meter per meter. */
const STAM = 110, GR = 46, HOGT = 26, DRIFT = 0.4;
/** Slangen runt en krok: antal ringar, hur tätt de ligger, hur mycket varje varv sjunker, och hur högt över tassarna delningen hänger. */
const SLINGA = 170, TATT = 0.075, VARVHOJD = 0.17, MAGE = 0.62;
/** När slangen släpper något den låg runt: sekunder upp till kanten, sekunder över den, och hur långt ovanför och utanför den går. */
const AV = { upp: 0.3, over: 0.4, hojd: 0.75, ut: 0.25 };
/** Delningen: en rund kula av mässing där stammen och grenarna möts, så att inga öppna ändar syns, och en krage. Hur långt från mitten varje ring ligger, och hur tjock den är. */
const KULA = Array.from({ length: 9 }, (_, i) => (i < 6 ? [-Math.cos(0.12 + i * 0.5) * 0.19, Math.sin(0.12 + i * 0.5) * 0.19] : [0.21 + (i - 6) * 0.06, 0.125]));
/** Stammen, räknat från delningen: `vid` ger punkten på den så långt bort. Slangen är räfflad, så varannan ring är ljusare. */
export function delningen(punkter: THREE.Vector3[], vid: (langd: number) => THREE.Vector3) {
  const D = vid(0).clone(), ut = vid(0.2).clone().sub(D).normalize();
  KULA.forEach(([d], i) => (i < 6 ? punkter[i].copy(D).addScaledVector(ut, d) : punkter[i].copy(vid(d))));
}
export const RUND = 6;
export const stamfarg = (i: number) => (i < 9 ? (i === 6 || i === 7 ? MORK : MASSING) : i % 2 ? BLEK : ROD);
export const stamtjock = (i: number, r: number, ribba: number) => (i < 9 ? KULA[i][1] : r + (i % 2 ? ribba : 0));

/** Grenen till en hjälm, i hundens färg: tätare ringar än stammen, så att böjen blir rund, men lika breda ränder. Mässing vid delningen. */
export function gren(k: Karaktar, n: number) {
  const mork = ton(k, '#2b1c29', 0.22), ljus = ton(k, '#ffffff', 0.62), farg = ton(k, '#ffffff', 0.08);
  return (i: number) => (i < 5 ? (i % 2 ? MASSING : MORK) : i > n - 5 ? (i % 2 ? farg : mork) : (i >> 1) % 2 ? ljus : farg);
}
export const grentjock = (i: number, n: number) => (i < 5 ? 0.13 - i * 0.008 : i > n - 5 ? 0.085 : 0.056 + ((i >> 1) % 2 ? 0.012 : 0));

/**
 * Luftslangen: från ytan ända ner till delningen av mässing mellan hundarnas magar, och därifrån en kort gren till varje hjälm.
 * Den släpar efter när hundarna simmar och sträcks när de är långt ifrån varandra. Går den runt något ligger den tjocka slangen där, varv på varv, och grenarna är spända åt var sitt håll.
 */
export class Slangvy {
  readonly g = new THREE.Group();
  readonly hjalmar: [Hjalm, Hjalm];
  /** Delningens plats, och farten den har. */
  readonly delning = new THREE.Vector3();
  private fart = new THREE.Vector3();
  private knippe: Knippe;
  private stam: THREE.Vector3[] = [];
  private ut = Array.from({ length: STAM }, () => new THREE.Vector3());
  private slinga = Array.from({ length: SLINGA }, () => new THREE.Vector3());
  private grenar = [0, 1].map(() => Array.from({ length: GR }, () => new THREE.Vector3()));
  private val = [ingen(), ingen()];
  private forsta = true;
  /** Det slangen ligger runt, eller just nu glider av. lindad är hur långt upp den måste för att komma loss, och t sekunderna sedan den släppte. */
  private runt: { x: number; z: number; y: [number, number]; mitt: number; r: number; varv: number; lindad: number; t: number; hatt?: Krok['hatt'] } | null = null;
  private andas = [0.4, 1.5];
  /** Sekunder sedan hjälmarna ploppade av och for upp med slangen. -1 är på hundarna. */
  av = -1;
  /** Den som är svald av hajen har slangen in mellan tänderna: vägen dit, utifrån och in. Annars null. */
  svald: (THREE.Vector3[] | null)[] = [null, null];
  private gapet: { p: THREE.Vector3[]; in_: number }[] = [{ p: [], in_: 0 }, { p: [], in_: 0 }];
  /** 0 = slangen går rakt upp, 1 = den går ut framför vraket först. */
  fram = 0;
  /** Hundarna är ovanför vattnet: slangen släpar efter dem ner i det. 0 till 1. */
  slap = 0;
  /** Hundarna är på var sin sida om något lågt, och då går grenarna över det. 0 till 1. */
  over = 0;
  /** Den lilla svävar som en drake: då delar sig slangen strax ovanför den stora, och grenen till den lilla är draksnöret. 0 till 1. */
  drake = 0;
  /** Hit har den stora dragit ner kulan med svansen, när den gör det. */
  greppad: { x: number; y: number; z: number } | null = null;
  /** Mitten på luftbubblorna runt vattenskålarna. Där inne lyfter glaset av sig självt och hänger i slangen, så att hunden kan dricka. */
  luft: THREE.Vector3[] = [];
  /** Glaset lyfter, eller sätter sig på plats igen. */
  vidLyft = (_i: number, _upp: boolean) => {};
  private uppe = [0, 0];
  private inne = [false, false];
  private lossat: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];

  constructor(private hundar: readonly Hund[], private karaktarer: readonly Karaktar[], private bubblor: Bubblor) {
    this.hjalmar = [hjalm(karaktarer[0]), hjalm(karaktarer[1])];
    const grenar = karaktarer.map((k) => gren(k, GR));
    this.knippe = new Knippe([STAM, GR, GR, SLINGA], 12, (ror, i) => (ror === 3 ? (i % 2 ? BLEK : ROD) : ror ? grenar[ror - 1](i) : stamfarg(i)), slangfarg, slanglinje);
    this.g.add(this.knippe.g);
    hundar.forEach((h, i) => h.f.huvud.add(this.hjalmar[i].g));
  }
  /** Var slangen sitter på hjälmen, i världen. */
  private faste(i: number) {
    return this.hjalmar[i].topp.getWorldPosition(new THREE.Vector3());
  }

  private glaset(t: number, dt: number) {
    this.hundar.forEach(({ f }, i) => {
      const h = this.hjalmar[i], { c, r } = HJALM[i ? 'stor' : 'liten'], G = h.g.matrixWorld, mitt = f.huvud.localToWorld(h.mitt.clone()), inne = this.av < 0 && this.luft.some((p) => p.distanceTo(mitt) < INST.hav.luft.r - 0.45);
      if (inne !== this.inne[i]) this.vidLyft(i, (this.inne[i] = inne));
      if (!inne && !this.uppe[i]) return;
      const o = this.uppe[i] + (+inne - this.uppe[i]) * (1 - Math.exp(-dt * (inne ? 20 : 13)));
      this.uppe[i] = !inne && o < 0.004 ? 0 : o;
      h.luta(this.uppe[i]);
      const till = new THREE.Matrix4();
      if (this.uppe[i]) {
        // Rakt upp över huvudet, vänt som hunden, och där gungar det i slangen.
        const p = new THREE.Vector3(), q = new THREE.Quaternion(), sk = new THREE.Vector3(), nos = f.g.rotation.y;
        G.decompose(p, q, sk);
        q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 2.3 + i) * 0.1, nos, Math.sin(t * 1.9 + i * 2) * 0.12, 'YXZ')), o);
        mitt.lerp(new THREE.Vector3(mitt.x - Math.sin(nos) * r * sk.y * 0.5, mitt.y + r * sk.y * 1.85 + Math.sin(t * 3 + i) * 0.03, mitt.z - Math.cos(nos) * r * sk.y * 0.5), o);
        till.compose(p.set(0, 0, 0), q, sk);
        till.setPosition(mitt.sub(new THREE.Vector3(...c).applyMatrix4(till)));
        till.premultiply(G.clone().invert());
      }
      h.lyft(till);
    });
  }

  /** Hjälmarna glider av och följer med slangen upp till ytan. direkt är när de redan är borta. */
  lossa(direkt = false) {
    if (this.av >= 0) return;
    this.av = direkt ? 99 : 0;
    this.glaset(0, 9);
    this.hjalmar.forEach(({ g }) => {
      g.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sk = new THREE.Vector3();
      g.matrixWorld.decompose(p, q, sk);
      this.lossat.push({ p, q });
      this.g.add(g);
      g.scale.copy(sk);
    });
  }

  rita(s: Simning | null, t: number, dt: number) {
    if (this.av >= 0) {
      this.av += dt;
      this.g.visible = this.av < 3.2;
      if (!this.g.visible) return;
      this.hjalmar.forEach(({ g }, i) => { const { p, q } = this.lossat[i], f = Math.max(0, this.av - i * 0.22), y = 0.5 * Math.min(1, f * 4) + 2.6 * f * f; g.position.set(p.x + Math.sin(f * 5 + i) * 0.12, p.y + y, p.z + 3.4 * Math.min(1, f / 0.8) ** 2); g.quaternion.copy(q); g.rotateX(Math.sin(f * 6) * 0.2); });
    }
    this.hundar.forEach((h) => h.f.g.updateMatrixWorld(true));
    this.glaset(t, dt);
    const f = [this.faste(0), this.faste(1)], krok = s?.krok, mal = new THREE.Vector3(), hinder = this.av < 0 ? this.hundar.flatMap((h, i) => hindren(h, this.karaktarer[i], this.hjalmar[i])) : [];
    // Mitt emellan magarna. Är de tätt ihop hänger den strax bakom dem.
    const [m0, m1] = this.hundar.map((h) => h.f.g.position), isar = m0.distanceTo(m1);
    mal.lerpVectors(m0, m1, 0.5 + (this.karaktarer[1].storlek === 'stor' ? 0.38 : -0.38) * this.drake).y += this.drake * 0.45 + MAGE + Math.sin(t * 1.3) * 0.04 + this.fram * 1.8 + this.over * 0.55;
    mal.x += Math.sin(t * 0.9) * 0.05;
    mal.z += 0.45 * (1 - mjuk((isar - 1) / 1.6)) + this.fram * 3.4;
    if (!this.fram) utanfor(mal, hinder, 0.3);
    const { greppad } = this;
    if (greppad) mal.set(greppad.x, greppad.y + 0.5, greppad.z);
    // Ligger slangen runt något går den dit i stället. Släpper den glider den först upp längs kanten och sedan över den, aldrig rakt igenom.
    if (krok) this.runt = { x: krok.x, z: krok.z, y: krok.y, mitt: krok.ligger ?? (krok.y[0] + krok.y[1]) / 2, r: krok.r, hatt: krok.hatt, varv: s.varv + Math.sign(s.varv) * 2 * P * Math.max(0, Math.round((P + (krok.lindat ?? 0) - Math.abs(s.varv)) / (2 * P))), lindad: klam(s.runt / 0.6), t: 0 };
    else if (this.runt && (this.runt.t += dt) > AV.upp + AV.over) this.runt = null;
    const K = this.runt, upp = K ? mjuk(K.t / AV.upp) * K.lindad : 0, av = K ? mjuk((K.t - AV.upp * K.lindad) / AV.over) : 1, vinkel = [0, 0];
    /** En punkt på slangen runt kroken. */
    const vid = (v: number, y = 0) => { const { x, z, r, mitt, y: [, y1] } = K!, ut = r + 0.1 + AV.ut * upp; return new THREE.Vector3(x + Math.cos(v) * ut, mitt + (y1 - mitt + AV.hojd) * upp + y, z + Math.sin(v) * ut); };
    /** Där slangen lämnar kroken och går rakt mot hunden, som en vinkel från mitten, och hur lång den raka biten är. */
    const rakt = (i: number) => { const { g } = this.hundar[i].f, d = Math.max(K!.r, Math.hypot(g.position.x - K!.x, g.position.z - K!.z)); return { v: Math.max(0, Math.abs(K!.varv) / 2 - Math.acos(K!.r / d)), l: Math.sqrt(d * d - K!.r * K!.r) }; };
    let delas = 0;
    if (K) {
      this.hundar.forEach(({ f: { g } }, i) => (vinkel[i] = Math.atan2(g.position.z - K.z, g.position.x - K.x)));
      const nu = vinkel[1] - vinkel[0], skillnad = nu - K.varv;
      K.varv += Math.atan2(Math.sin(skillnad), Math.cos(skillnad));
      vinkel[1] = vinkel[0] + K.varv;
      // Slangen glider runt kroken: simmar den ena ut följer delningen med åt det hållet, så att grenarna alltid är lika långa.
      const [p, q] = [rakt(0), rakt(1)];
      delas = vinkel[0] + K.varv / 2 + Math.sign(K.varv) * klam(((q.v - p.v) * K.r + q.l - p.l) / (2 * K.r), -p.v, q.v);
      mal.lerp(vid(delas), 1 - av);
    }
    if (this.forsta) (this.delning.copy(mal), this.fart.set(0, 0, 0));
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120), k = K ? 260 : greppad ? 130 : 60, broms = K ? 26 : greppad ? 17 : 9;
      this.fart.addScaledVector(mal.clone().sub(this.delning), k * h).multiplyScalar(Math.exp(-broms * h));
      this.delning.addScaledVector(this.fart, h);
    }
    const D = this.delning;
    if (!K && !this.fram) utanfor(D, hinder, 0.2);
    // Stammen uppåt: varje led följer den under, lite för sent. Strömmen drar den åt sidan, så att den inte står mitt i bilden.
    const LED = 14, steg = HOGT / LED, drift = (i: number) => steg * DRIFT * Math.min(1, i / 2.5);
    for (let i = 0; i <= LED; i++) {
      const under = i ? this.stam[i - 1] : D, p = (this.stam[i] ??= new THREE.Vector3());
      if (this.forsta || !i) p.set(under.x + (i ? drift(i) : 0), D.y + i * steg, D.z);
      else {
        const m = Math.min(1, dt * 7);
        p.x += (under.x + drift(i) + Math.sin(t * 0.7 + i * 0.6) * 0.09 - p.x) * m;
        p.z += (under.z + Math.cos(t * 0.6 + i * 0.5) * 0.07 - p.z) * m;
        p.y = under.y + steg * (1 - 1.55 * this.slap);
        p.z += (under.z + steg * 0.75 - p.z) * this.slap;
      }
    }
    this.forsta = false;
    uppe.delningen.value = D.y;
    const kurva = new THREE.CatmullRomCurve3(this.stam);
    // Tätare med ringar längst ner, där man ser den. Den tar slut strax ovanför ytan. Hackar bilden när rockan hoppar är mitten kvar under ytan, och då får längden inte bli negativ.
    const langd = this.slap > 0.5 ? Math.max(0.02, Math.min(0.9, (D.y - YTAN + 3) / (HOGT * 0.55))) : Math.max(0.02, Math.min(1, (YTAN + 1.5 - D.y) / HOGT));
    this.ut.forEach((p, i) => kurva.getPoint(Math.min(langd, (i / (STAM - 1)) ** 1.75), p));
    const q = new THREE.Vector3();
    delningen(this.ut, (d) => kurva.getPoint(Math.min(langd, d / HOGT), q));
    // Stammen går ner mellan hundarna, aldrig genom dem, och utanför det som sticker ut ovanför varvet.
    const hatt = K?.hatt ? { a: new THREE.Vector3(K.x, K.hatt.y, K.z), b: new THREE.Vector3(K.x, K.hatt.y + 0.05, K.z), ra: K.hatt.r * (1 - av), rb: K.hatt.r * (1 - av) } : null;
    const pelare = K ? { a: new THREE.Vector3(K.x, K.y[0], K.z), b: new THREE.Vector3(K.x, K.y[1], K.z), ra: K.r * (1 - av), rb: K.r * (1 - av) } : null;
    this.vidsidan([...hinder, ...(pelare ? [pelare] : []), ...(hatt ? [hatt] : [])], D.y);
    this.knippe.satt(0, this.ut, (i) => stamtjock(i, 0.078, 0.014), RUND);
    const tjock = K ? K.r - (K.r + 0.08) * av : 0, stolpe = K && { a: new THREE.Vector3(K.x, K.y[0], K.z), b: new THREE.Vector3(K.x, K.y[1], K.z), ra: tjock, rb: tjock };
    /** Så långt ligger slangen an åt var hund, som en vinkel från delningen. */
    const langs = [0, 1].map((i) => { if (!K) return 0; const hall = (i ? 1 : -1) * Math.sign(K.varv); return Math.max(0, rakt(i).v - (delas - vinkel[0] - K.varv / 2) * hall) * hall; });
    const pa_ = (v: number) => vid(delas + v, (v / (2 * P)) * VARVHOJD * Math.sign(langs[1] - langs[0] || 1)).lerp(D, av);
    // Varvet av den tjocka slangen, från den ena hundens gren till den andras. De ringar som blir över ligger i änden.
    const tal = K ? Math.min(SLINGA - 1, Math.max(1, Math.ceil((Math.abs(langs[1] - langs[0]) * (K.r + 0.1)) / TATT))) : 0;
    this.slinga.forEach((p, k) => (K ? p.copy(pa_(langs[0] + (langs[1] - langs[0]) * Math.min(1, k / tal))) : p.copy(D)));
    this.knippe.satt(3, this.slinga, (k) => 0.082 + (k % 2 ? 0.014 : 0));
    f.forEach((till, i) => {
      const rad = this.grenar[i], p: THREE.Vector3[] = [K ? pa_(langs[i]) : D.clone()];
      p.push(p[0].clone().lerp(till, 0.4).add(new THREE.Vector3((till.x - D.x) * 0.1, K ? 0 : -0.1, (till.z - D.z) * 0.1)));
      inTill(this.hjalmar[i], p, tvaren(this.hundar[i].f.g.rotation.y), this.val[i], dt);
      const c = new THREE.CatmullRomCurve3(p, false, 'centripetal');
      c.arcLengthDivisions = 60;
      rad.forEach((q, k) => c.getPointAt(k / (GR - 1), q));
      undvik(rad, [...hinder, ...(stolpe ? [stolpe] : []), ...(hatt ? [hatt] : [])]);
      const mun = this.svald[i], gap = this.gapet[i];
      if (mun) gap.p = mun;
      gap.in_ += (+!!mun - gap.in_) * Math.min(1, dt * 16);
      if (gap.in_ > 0.01) {
        // Som en spagetti: den hänger i en båge från delningen och in över läppen.
        const s = new THREE.CatmullRomCurve3([D.clone(), D.clone().lerp(gap.p[0], 0.55).add(new THREE.Vector3(0, -0.22 - 0.1 * i, 0)), ...gap.p], false, 'centripetal'), q = new THREE.Vector3();
        s.arcLengthDivisions = 60;
        rad.forEach((r, k) => r.lerp(s.getPointAt(k / (GR - 1), q), gap.in_));
      }
      this.knippe.satt(i + 1, rad, (k) => grentjock(k, GR));
    });
    // De andas: då och då en klunga bubblor ur hjälmen.
    this.andas.forEach((q, i) => {
      if ((this.andas[i] = q - dt) > 0 || !dt || this.inne[i]) return;
      this.andas[i] = 1.7 + Math.random() * 1.6;
      const p = this.hjalmar[i].mun.getWorldPosition(new THREE.Vector3());
      this.bubblor.moln(p.x, p.y, p.z, 5, 0.1, 0.4);
    });
  }
  /** Flyttar stammen ut ur det som står i vägen och rundar av den efteråt. */
  private vidsidan(hinder: Kapsel[], y: number) {
    const { ut } = this, q = new THREE.Vector3();
    let tog = false;
    const knuffa = () => { for (let i = 9; i < STAM && ut[i].y < y + 3.2; i++) tog = utanfor(ut[i], hinder, 0.11) || tog; };
    knuffa();
    if (!tog) return;
    for (let varv = 0; varv < 14; varv++) for (let i = 9; i < STAM - 1 && ut[i].y < y + 4.5; i++) ut[i].lerp(q.addVectors(ut[i - 1], ut[i + 1]).multiplyScalar(0.5), 0.6);
    knuffa();
  }
  /** En plats på stammen, så många meter från delningen. Där hänger det som är trätt på slangen. */
  uppat(d: number, ut: THREE.Vector3) {
    ut.copy(this.ut[8]);
    for (let k = 9, kvar = d; k < STAM && kvar > 0; k++) {
      const l = this.ut[k].distanceTo(this.ut[k - 1]);
      ut.lerpVectors(this.ut[k - 1], this.ut[k], Math.min(1, kvar / Math.max(l, 1e-4)));
      kvar -= l;
    }
    return ut;
  }
  /** Hundarna har flyttats. Då följer slangen med på en gång. */
  nollstall() {
    this.forsta = true;
    this.runt = null;
    this.val = [ingen(), ingen()];
  }
  /** Släpper bubblor ur hjälmen: vid simtag och skall. */
  puffa(i: number, n: number, r = 0.1) {
    if (this.inne[i]) return;
    const p = this.hjalmar[i].mun.getWorldPosition(new THREE.Vector3());
    this.bubblor.moln(p.x, p.y, p.z, n, r, 0.7);
  }
  stang() {
    this.hundar.forEach((h, i) => h.f.huvud.remove(this.hjalmar[i].g));
  }
}
