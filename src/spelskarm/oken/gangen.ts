import * as THREE from 'three';
import type { Mattan } from '../../regler/oken/mattan';
import { farga, glsl, hud, ihop, kantad, kontur, malat, pa, ring, ror, svarv, utanSkugga } from '../former';
import { klam, mjuk } from './del';
import { F, guldfarg, varmt } from './farg';
import { P, type G, type V3 } from './form';
import { Lagor } from './lagor';
import type { Ram } from './ram';
import { flytta } from './stilla';
import { LJUS, LJUSHUVUD, sken, tempelpelare } from './tempel';

/**
 * Gångarna inne i pyramiden som mattan flyger genom, och schaktet rakt upp till taket. Allt byggs längs mattans väg: golv, väggar med målningar, valv med stjärnor, revben, facklor och draperier.
 * Vägen går runt och upp inne i samma pyramid, så gångarna ligger om varandra i bilden. Därför visas bara den man är i och den som kommer sedan.
 */
/** Golvet under mattan, väggarnas höjd, valvets höjd ovanför dem, och hur bred gången är från mitten: vanlig, i pelarsalarna, i de trånga gångarna och i porten in till dem. */
export const GANG = { golv: 1.9, vagg: 4.1, valv: 2, bred: 3.8, sal: 6, trang: 2, port: 1.05, runt: 3, mynning: 10.7 };
const yMitt = 0.5;

/** Hur bred gången är s meter in på vägen, och hur mycket den har blivit ett runt schakt. */
export class Gangmatt {
  private salar: [number, number][];
  constructor(private m: Mattan) {
    const { ben, hornen } = m.vag;
    this.salar = m.hinder.filter((h) => h.typ === 'pelare').map((h) => h.ben).filter((b, i, a) => a.indexOf(b) === i && m.hinder.filter((h) => h.typ === 'pelare' && h.ben === b).length > 1).map((b) => [ben[b] + 2, hornen[b].fran - 3.4]);
  }
  bredd(s: number): number {
    let b = GANG.bred;
    for (const [a, z] of this.salar) b += (GANG.sal - GANG.bred) * mjuk(s, a, a + 2.4) * mjuk(s, z, z - 2.4);
    for (const [a, z] of this.m.trangt) {
      b += (GANG.trang - b) * mjuk(s, a - 2.6, a - 0.4) * mjuk(s, z + 2.4, z + 0.2);
      b += (GANG.port - b) * mjuk(Math.abs(s - a - 3.2), 0.85, 0.3);
    }
    return b;
  }
  /** Sant där väggarna är raka och lika breda en bit framåt. */
  jamn(s: number, l = 3) {
    for (let q = s; q <= s + l; q += 0.25) if (Math.abs(this.bredd(q) - this.bredd(s)) > 0.004) return false;
    return !this.m.vag.hornen.some((h) => s + l > h.fran - 0.2 && s < h.till + 0.2) && s + l < this.m.vag.upp - 9.4;
  }
  schakt(s: number) {
    return mjuk(s, this.m.vag.upp - 9, this.m.vag.upp - 1.5);
  }
}
type Remsa = { typ: 0 | 1 | 2; p: (B: number) => [x: number, y: number, q: number][]; v: [number, number] };
const lin = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
/** Tvärsnittet, medurs sett bakifrån: golvet från höger till vänster, upp för vänstra väggen, över valvet och ner för den högra. `v` är vinklarna i det runda schaktet. */
const REMSOR: Remsa[] = [
  { typ: 0, p: (B) => lin(1, -1, 6).map((x) => [x * B, -GANG.golv, x * B]), v: [-0.25 * P, -0.75 * P] },
  { typ: 1, p: (B) => lin(0, 1, 5).map((h) => [-B, h * GANG.vagg - GANG.golv, h * GANG.vagg]), v: [-0.75 * P, -1.12 * P] },
  { typ: 2, p: (B) => lin(P, 0, 13).map((v) => [Math.cos(v) * B, GANG.vagg - GANG.golv + Math.sin(v) * GANG.valv, Math.cos(v)]), v: [-1.12 * P, -1.88 * P] },
  { typ: 1, p: (B) => lin(1, 0, 5).map((h) => [B, h * GANG.vagg - GANG.golv, h * GANG.vagg]), v: [-1.88 * P, -2.25 * P] },
];
/** Målningen i gångarna. `gang` är platsen tvärs över ytan, vilken yta det är, meter längs vägen och hur bred gången är. */
const gangfarg = varmt('okengang', `
vec3 W=vQ,Nn=normalize(cross(dFdx(W),dFdy(W)));float typ=floor(vG.y+.3),rt=clamp((vG.y-typ)/.4,0.,1.),q=vG.x,s=vG.z,blank=0.,punkt=length(fwidth(vG.xz));
float b1=n3(vec3(s*.8,q*1.3+typ*9.,2.)),b2=n3(vec3(s*3.4,q*4.1+typ*5.,6.)),sl=smoothstep(.34,.5,n3(vec3(s*.6,q*.9,4.+typ))*.75+b2*.25);vec3 tf,guldf=${glsl('#f6b93c')},lap=mix(${glsl('#27418f')},${glsl('#3b5cb8')},b1),kor=mix(${glsl('#e2603f')},${glsl('#ef8059')},b2),tur=mix(${glsl('#2aa8a4')},${glsl('#57cfc2')},b2);float guld=0.;
{float h=typ<.5?q+20.:typ>1.5?q*4.6+30.:q,rad=floor(h/1.02),fy=fract(h/1.02),ax=(s+rad*1.1+h3(vec3(rad,3.,1.))*.8)/2.3,ko=floor(ax),fx=fract(ax),ka=min(min(fx,1.-fx)*2.3,min(fy,1.-fy)*1.02)+(b2-.5)*.06,to=h3(vec3(ko,rad,7.));
tf=mix(${glsl('#b98352')},${glsl('#e6b47c')},to*.55+b1*.45)*(.9+.2*b2);tf=mix(tf*vec3(.6,.5,.55),tf,smoothstep(.012,.07,ka));}
if(typ>2.5){
// Revbenen: ljus sten med en målad list och guldkanter.
tf=mix(${glsl('#d9a468')},${glsl('#f6cf95')},b1)*(.9+.2*b2);float a=abs(q);vec3 bf=fract(s*.9)<.5?lap:tur;if(a<.52)tf=mix(tf,bf,.9*sl);if(a>.52&&a<.68)(tf=guldf),(guld=1.);if(a>.93)tf*=.45;
}else if(rt>.5){
// Schaktet: ringar av guld och lapis som far förbi på vägen upp.
float r=fract(s/3.2);if(r<.05||(r>.17&&r<.2))(tf=mix(tf,guldf,sl)),(guld=sl);else if(r<.17)tf=mix(tf,lap,sl);
}else if(typ<.5){
// Golvet: en löpare med spetsar som pekar framåt.
float ab=abs(q),g=1.-smoothstep(1.5,1.54,ab+(b2-.5)*.05),sp=fract((s+ab*.85)/1.7);vec3 gf=sp<.44?lap:sp<.53?guldf:tur;float gu=step(1.28,ab)+step(.44,sp)*step(sp,.53);if(ab>1.28)gf=guldf;
tf=mix(tf*.86,gf*(.86+.28*b2),g*(.35+.65*sl));guld=min(gu,1.)*g*sl;blank=.7*g;
}else if(typ<1.5){
// Väggen: band nertill, papyrus på mitten och en list med solar upptill, slitna av tiden.
vec3 bf=tf;float h=q,m=1.;
// Muren över en lucka: bar sten med en list av solar längs öppningen.
if(h>6.){float v=h-16.;m=step(.04,v)*step(v,.78);float r=length(vec2((fract(s/.62)-.5)*.62,v-.45));bf=v<.16||v>.68||r<.16?guldf:r<.2?kor:lap;guld=v<.16||v>.68||r<.16?1.:0.;}
else if(h<.42)bf=lap;else if(h<.52||(h>.95&&h<1.05)||(h>3.42&&h<3.52)||h>3.98)(bf=guldf),(guld=1.);
else if(h<.95){float t=abs(fract(s/.8)-.5)*2.;bf=t<1.-(h-.52)/.43?kor:tur;}
else if(h>3.52){float r=length(vec2((fract(s/.62)-.5)*.62,h-3.75));bf=r<.15?guldf:r<.19?kor:lap;guld=r<.15?1.:0.;}
else{float u=(fract(s/1.55)-.5)*1.55,v=h-1.05,lut=u-.09*sin(v*2.+floor(s/1.55)*2.4),bl=length(vec2(abs(lut)-.17,v-.62-abs(lut)*.8)/vec2(.055,.36));m=0.;
if(abs(lut)<.032&&v<1.42)(bf=mix(tur,vec3(.2,.5,.3),.35)),(m=.85);
if(bl<1.)(bf=mix(tur,vec3(.3,.6,.35),.4)),(m=.8);
float kr=v-1.4;if(kr>0.&&kr<.62&&abs(lut)<.05+kr*.85-kr*kr*.5){// Strålarna är smala. Långt bort och i farten flyter de ihop i stället för att flimra.
float vw=.02+4.*punkt/length(vec2(lut,kr+.12));m=.92;bf=kr>.5?guldf:mix(kor,tur,mix(smoothstep(.28+vw,.28-vw,abs(fract(atan(lut,kr+.12)*5.)-.5)),.56,smoothstep(.12,.4,vw)));}}
tf=mix(tf,bf*(.88+.24*b2),sl*m);guld*=sl*m;
}else{
// Valvet: natthimlen, med stjärnor i guld.
vec2 k=vec2(s/1.05,q*3.1);float rad=floor(k.y);k.x+=.5*mod(rad,2.);vec2 id=floor(k),p=(fract(k)-.5)*vec2(1.,1.25);float st=h3(vec3(id,3.));p/=.75+.5*st;
float d=pow(abs(p.x),.62)+pow(abs(p.y),.62);tf=mix(mix(${glsl('#1f2f7c')},${glsl('#314fae')},b1),tf,(1.-sl)*.35)*(.86+.28*b2);
if(d<.62&&st>.16)(tf=guldf),(guld=.8+.6*sin(tid*1.6+st*40.));
}
glod+=guldf*vec3(.24,.19,.1)*max(guld,0.);
diffuseColor.rgb*=tf;`, { huvud: `varying vec4 vG;${LJUSHUVUD}`, uniformer: { sken: sken.ljus }, horn: ['attribute vec4 gang;varying vec4 vG;\n', 'vG=gang;\n'] }, LJUS('vQ'));

const plats = (ram: Ram, s: number, x: number, y: number): V3 => { const { p, h, u } = ram.vid(s); return [p.x + h.x * x + u.x * y, p.y + h.y * x + u.y * y, p.z + h.z * x + u.z * y]; };
/** Flera ytor som delar material: `rader` är hörnen och `gang` det som målningen läser. */
function yta(rader: V3[][], gang: number[][]): G {
  const g = hud(rader, false, false);
  return farga2(g.setAttribute('gang', new THREE.Float32BufferAttribute(gang.flat(), 4)));
}
const farga2 = (g: G) => g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));

/** Tvärsnittet s meter in: varje remsas punkter i världen, och det som målningen läser. */
function snittet(ram: Ram, matt: Gangmatt, s: number) {
  const B = matt.bredd(s), r = matt.schakt(s);
  return REMSOR.map(({ typ, p, v }) => {
    const rad = p(B);
    return rad.map(([x, y, q], i): { p: V3; g: number[] } => {
      const a = v[0] + ((v[1] - v[0]) * i) / (rad.length - 1), cx = Math.cos(a) * GANG.runt, cy = yMitt + Math.sin(a) * GANG.runt;
      return { p: plats(ram, s, x + (cx - x) * r, y + (cy - y) * r), g: [q, typ + 0.4 * r, s, B] };
    });
  });
}
/** Ett revben: en båge av sten som sticker ut lite från väggarna och valvet. Mattan ser bara den sida som är vänd mot den. */
function revben(ram: Ram, matt: Gangmatt, s: number): G[] {
  const B = matt.bredd(s), r = matt.schakt(s), ute: V3[] = [], inne: V3[] = [], langre: V3[] = [], ga: number[][] = [], gb: number[][] = [], gc: number[][] = [], tjock = 0.32, djup = 0.55;
  let l = 0, forr: [number, number] | null = null;
  for (const { typ, p, v } of REMSOR) {
    if (!typ && r < 0.5) continue;
    p(B).forEach(([x, y], i, rad) => {
      const a = v[0] + ((v[1] - v[0]) * i) / (rad.length - 1), sx = r > 0.5 ? Math.cos(a) * GANG.runt : x, sy = r > 0.5 ? yMitt + Math.sin(a) * GANG.runt : y, my = r > 0.5 ? yMitt : 0.6, dx = -sx, dy = my - sy, dl = Math.hypot(dx, dy), vagg = typ === 1 && r < 0.5;
      const ix = sx + (vagg ? Math.sign(-sx) * tjock : (dx / dl) * tjock), iy = sy + (vagg ? 0 : (dy / dl) * tjock);
      if (forr) l += Math.hypot(sx - forr[0], sy - forr[1]);
      forr = [sx, sy];
      ute.push(plats(ram, s, sx, sy));
      inne.push(plats(ram, s, ix, iy));
      langre.push(plats(ram, s + djup, ix, iy));
      ga.push([-1, 3, l, B]); gb.push([1, 3, l, B]); gc.push([-1, 3, l, B]);
    });
  }
  return [yta([ute, inne], [...ga, ...gb]), yta([inne, langre], [...gc, ...gb])];
}
/** Muren ovanför en lucka. Öppningen är rak, så att dörrhalvorna får plats att svänga ut längs väggarna. */
export const LUCKA = { b: 3.42, h: 4.05 };
function mur(ram: Ram, matt: Gangmatt, s: number): G {
  const B = matt.bredd(s), ute: V3[] = [], inne: V3[] = [], a: number[][] = [], b: number[][] = [];
  for (const { typ, p } of REMSOR.slice(1)) for (const [x, y] of p(B)) {
    const ix = Math.max(-LUCKA.b, Math.min(LUCKA.b, x)), iy = typ === 1 ? y : LUCKA.h - GANG.golv;
    ute.push(plats(ram, s, x, y)), inne.push(plats(ram, s, ix, iy));
    a.push([y + GANG.golv + 12, 1, x + 50, B]), b.push([iy + GANG.golv + 12, 1, ix + 50, B]);
  }
  return yta([ute, inne], [...a, ...b]);
}
/** Kanten under golvet där gången börjar, så att inget mörkt syns i det runda hålet. */
function troskel(ram: Ram, matt: Gangmatt, s: number): G {
  const B = matt.bredd(s) + 0.6, hojder = [-GANG.golv - 2.6, -GANG.golv - 1.3, -GANG.golv];
  return yta([-B, B].map((x) => hojder.map((y) => plats(ram, s, x, y))), [-B, B].flatMap((x) => hojder.map((y) => [y + GANG.golv + 12, 1, x + 50, B])));
}

/** Facklan på väggen: en hand av guld som håller en skål. */
const fackelform = (): G => ihop([
  kantad(svarv([[0.01, 0.0], [0.05, 0.02], [0.07, 0.3], [0.1, 0.42], [0.2, 0.5], [0.24, 0.58], [0.19, 0.58], [0.01, 0.52]], (_x, y) => (y > 0.55 ? F.guldljus : y > 0.28 && y < 0.36 ? F.lapis : F.guld), 14), 0.8),
  kantad(pa(ror([[0, 0.12, 0], [0, 0.06, 0.2], [0, 0.16, 0.36]], 0.035, F.guldmork, 8, 6), 0, 0, 0), 0.7), kantad(pa(farga(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14).rotateX(P / 2), F.guld), 0, 0.16, 0.37), 0.7),
]);
/** Kroken i innerhörnet: ett bockhorn av guld med en ring som den storas svans kan ta tag i. Det sticker ut från pelaren och slutar i x = 0. */
const krokform = (): G => ihop([
  kantad(pa(farga(new THREE.CylinderGeometry(0.34, 0.4, 0.16, 20).rotateZ(P / 2), F.guld), 1.45, -0.1, 0)), kantad(pa(farga(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 18).rotateZ(P / 2), F.lapis), 1.35, -0.1, 0), 0.6),
  kantad(ror([[1.42, -0.1, 0], [1.05, 0.16, 0], [0.55, 0.32, 0], [0.12, 0.3, 0], [0, 0.17, 0]], 0.085, (x) => (Math.floor(x * 7) % 2 ? F.guld : F.guldljus), 26, 10)),
  kantad(pa(ring(0.2, 0.055, (x, y) => (Math.abs(Math.atan2(y, x)) > 2.2 || Math.abs(Math.atan2(y, x)) < 0.9 ? '#ffae2b' : F.guld), P * 2, [8, 26]), 0, -0.06, 0, [0, P / 2, 0])),
]);
/** Var ringen på kroken sitter: så långt in från vägens mitt, och så högt över den. */
export const KROK = { in: 2.3, upp: 1.85 };
export const krokplats = (ram: Ram, m: Mattan, n: number): THREE.Vector3 => { const q = m.vag.hornen[n], [x, y, z] = plats(ram, (q.fran + q.till) / 2, q.hall * KROK.in, KROK.upp); return new THREE.Vector3(x, y - 0.2, z); };

/** Draperiet i ytterkanten av ett hörn: tyg i veck med guldkant. */
function draperi(ram: Ram, m: Mattan, n: number, f: readonly [string, string]): G {
  const { fran, till, hall } = m.vag.hornen[n], nx = 46, ny = 9, rader: V3[][] = [], vaj: number[] = [], topp = 2.05;
  for (let j = 0; j < ny; j++) {
    const w = j / (ny - 1), rad: V3[] = [];
    for (let i = 0; i < nx; i++) {
      const a = i / (nx - 1), veck = Math.sin(a * 44) * 0.11 * (0.35 + 0.65 * w), lang = 2.7 - 0.42 * Math.abs(Math.sin(a * P * 3));
      rad.push(plats(ram, fran - 0.6 + a * (till - fran + 1.2), -hall * (GANG.bred - 0.24 + veck - 0.1), topp - w * lang));
      vaj.push(w * w * 0.2);
    }
    rader.push(hall > 0 ? rad : rad.reverse());
  }
  const g = hud(rader, false, false), c = new THREE.Color(), farg: number[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const kant = j > ny - 2 || !j; c.set(kant ? F.guld : Math.floor((i / nx) * 12) % 2 ? f[0] : f[1]); farg.push(c.r, c.g, c.b); }
  return g.setAttribute('color', new THREE.Float32BufferAttribute(farg, 3)).setAttribute('vaj', new THREE.Float32BufferAttribute(vaj, 1));
}
const tyg = (() => { const m = malat.clone(); m.onBeforeCompile = malat.onBeforeCompile; m.customProgramCacheKey = () => 'okentyg'; m.side = THREE.DoubleSide; return m; })();

/** Många likadana saker i ett anrop, med egna linjer. */
function rad(form: G, platser: THREE.Matrix4[], material: THREE.Material, kant = 0.04): THREE.Group {
  const g = new THREE.Group(), a = new THREE.InstancedMesh(form, material, platser.length), b = new THREE.InstancedMesh(form, kontur(kant), platser.length);
  platser.forEach((m, i) => a.setMatrixAt(i, m));
  b.instanceMatrix = a.instanceMatrix;
  a.frustumCulled = b.frustumCulled = false;
  b.userData.kontur = true;
  return utanSkugga(g.add(a, b));
}
/** En plats längs vägen som en vridning: x åt höger, y uppåt och z bakåt. */
export function stallt(ram: Ram, s: number, x: number, y: number, vrid = 0, skala = 1): THREE.Matrix4 {
  const { h, u, t } = ram.vid(s), m = new THREE.Matrix4().makeBasis(h, u, t.clone().negate());
  return m.setPosition(...plats(ram, s, x, y)).multiply(new THREE.Matrix4().makeRotationY(vrid)).scale(new THREE.Vector3(skala, skala, skala));
}

export class Gangar {
  readonly g = new THREE.Group();
  readonly matt: Gangmatt;
  private stycken: { fran: number; till: number; g: THREE.Object3D }[] = [];
  private facklor: { s: number; p: THREE.Vector3 }[] = [];
  private lagor: Lagor;
  /** Facklorna närmast, som bilden får ljus av. */
  readonly nara: THREE.Vector3[] = [];
  constructor(private ram: Ram, m: Mattan) {
    const { vag } = m, matt = (this.matt = new Gangmatt(m)), slut = vag.upp + 10.6;
    const snitt = [GANG.mynning, ...vag.hornen.map((h) => (h.fran + h.till) / 2), slut], fackelplatser: THREE.Matrix4[] = [], pelare: THREE.Matrix4[] = [];
    for (let k = 0; k + 1 < snitt.length; k++) {
      const [a, b] = [snitt[k], snitt[k + 1]], rader: number[] = [a], delar: G[] = [];
      // Raka bitar behöver bara några få tvärsnitt.
      for (let s = a; s < b - 0.05; ) rader.push((s = Math.min(b, s + (matt.jamn(s, 3) ? 3 : matt.jamn(s, 1.2) ? 1.2 : 0.36))));
      const alla = rader.map((s) => snittet(ram, matt, s));
      REMSOR.forEach((_, i) => delar.push(yta(alla.map((r) => r[i].map((q) => q.p)), alla.flatMap((r) => r[i].map((q) => q.g)))));
      const { fran, till } = { fran: k ? vag.hornen[k - 1].till : GANG.mynning + 1, till: k < vag.hornen.length ? vag.hornen[k].fran : vag.upp - 9.4 };
      for (let s = fran + 0.4; s < till; s += 6) if (matt.jamn(s, 0.6)) delar.push(...revben(ram, matt, s));
      if (k + 2 === snitt.length) for (let s = vag.upp + 3.2; s < slut - 1; s += 3.2) delar.push(...revben(ram, matt, s));
      for (const h of m.hinder) if (h.typ === 'lucka' && h.ben === k) delar.push(mur(ram, matt, h.s - 0.24));
      if (!k) delar.push(troskel(ram, matt, a));
      const tub = new THREE.Mesh(ihop(delar), gangfarg), g = new THREE.Group().add(tub);
      if (k < vag.hornen.length) {
        const d = new THREE.Mesh(draperi(ram, m, k, k % 2 ? ['#e2553f', '#f47f55'] : ['#23918f', '#3dbab1']), tyg);
        g.add(d);
        if (m.d.krokar.includes(k)) {
          const q = vag.hornen[k], mitt = (q.fran + q.till) / 2, krok = new THREE.Mesh(kantad(krokform()), guldfarg), linje = new THREE.Mesh(krok.geometry, kontur(0.04));
          linje.userData.kontur = true;
          for (const o of [krok, linje]) stallt(ram, mitt, q.hall * KROK.in, KROK.upp, q.hall > 0 ? 0 : P).decompose(o.position, o.quaternion, o.scale), g.add(o);
        }
      }
      utanSkugga(g);
      this.g.add(g);
      this.stycken.push({ fran: a, till: b, g });
      // Facklorna turas om på väggarna. I de trånga gångarna finns det inte plats för några.
      for (let s = fran + 3.4, i = k; s < till - 1; s += 7.5, i++) {
        if (!matt.jamn(s - 0.6, 1.2) || m.trangt.some(([f, t]) => s > f - 3 && s < t + 3) || m.hinder.some((h) => h.typ === 'lucka' && Math.abs(h.s - s) < 4.6)) continue;
        const sida = i % 2 ? 1 : -1, x = sida * (matt.bredd(s) - 0.4);
        fackelplatser.push(stallt(ram, s, x, 0.35, (-sida * P) / 2 + P));
        this.facklor.push({ s, p: new THREE.Vector3(...plats(ram, s, x, 1.25)) });
      }
      // Pelarraderna i de stora salarna.
      for (let s = fran + 1; s < till; s += 4.6) if (matt.bredd(s) > GANG.sal - 0.05) for (const x of [-4.8, 4.8]) pelare.push(stallt(ram, s, x, -GANG.golv));
    }
    this.g.add(rad(kantad(flytta(fackelform(), 0, 0, 0)), fackelplatser, guldfarg), rad(tempelpelare(5.35, 0.42), pelare, malat, 0.05));
    this.lagor = new Lagor(this.facklor.map(({ p }): V3 => [p.x, p.y, p.z]), 0.5);
    this.facklor.forEach((_, i) => this.lagor.satt(i, 1));
    this.g.add(this.lagor.g);
  }
  /** `s` är var mattan är och `bak` hur långt bakom den kameran är. */
  rita(s: number, bak: number, syns: boolean) {
    this.g.visible = syns;
    if (!syns) return;
    for (const q of this.stycken) q.g.visible = q.till > s - bak - 2 && q.fran < s + 50;
    this.nara.length = 0;
    for (const q of this.facklor) if (q.s > s - 5 && this.nara.length < 2) this.nara.push(q.p);
  }
  /** Alla ytor, till provet som mäter att de är vända inåt. */
  get tuber() {
    return this.stycken.map((q) => ({ ...q, form: (q.g.children[0] as THREE.Mesh).geometry as G }));
  }
  bredd(s: number) {
    return klam(this.matt.bredd(s), 0, 9);
  }
  /** Platsen s meter in, x åt höger och y uppåt. */
  vid(s: number, x: number, y: number): V3 {
    return plats(this.ram, s, x, y);
  }
}
