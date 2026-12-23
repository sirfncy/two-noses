import * as THREE from 'three';
import { kant, type Bana, type Block } from '../regler/bana';
import { glsl, malatMaterial, slump } from './former';

/**
 * Månens mark: en enda sammanhängande yta med kratrar, klippan och kullarna utanför vägen. Inga kanter syns på sidorna.
 * Raderna följer kraternas kanter exakt, samma buktande kant som fysiken har, så att kanten syns där den är.
 */
const { sin, cos, abs, max, min, hypot, sign, exp, sqrt, ceil } = Math;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); }, mellan = (a: number, b: number, f: number) => a + (b - a) * f;
/** En rund krater i marken: plats, radie, djup, hur hög kanten är och en öppning mot kameran som saknar kant. */
export interface Krater { x: number; z: number; r: number; djup: number; kant: number; oppning?: number }
/** Djupet i kratrarna som går tvärs över vägen. */
const DJUP = 4.6;
/** Ojämnheterna på kratrarnas botten. */
const bottnen = (x: number, z: number) => 0.35 * sin(x * 0.5 + z * 0.7) + 0.25 * sin(x * 0.23 - z * 0.31);

/** Var i sidled hörnen ligger: tätt på vägen och glest långt ut. */
const KOLUMNER = (() => {
  const h: number[] = [0];
  for (let x = 0.45; x < 13.6; x += 0.45) h.push(x);
  for (let x = 14.2, d = 0.8; x < 78; x += d, d *= 1.22) h.push(x);
  return [...h.slice(1).reverse().map((x) => -x), ...h];
})();

export class Manmark {
  private oar: { fram: number; bak: number; topp: number; dold: boolean }[];
  constructor(b: Bana, private kratrar: Krater[]) {
    const mark = b.block.filter((q: Block) => q.typ === 'mark').sort((p, q) => q.z - p.z);
    this.oar = mark.map((q, i) => { const n = mark[i + 1], bak = q.z - q.d / 2; return { fram: q.z + q.d / 2, bak, topp: q.topp, dold: !!n && n.z + n.d / 2 > bak }; });
  }
  /** Kullarna och bergen utanför vägen, och små vågor i stoftet. Längst ut sjunker marken undan bakom bergen, så att slutet aldrig syns. */
  private sida(x: number, z: number) {
    const a = abs(x), s = sign(x) * 3.7, ut = mjuk((a - 13.6) / 9);
    const dyn = 0.9 + sin(z * 0.13 + s) * 0.7 + sin(z * 0.31 + x * 0.2) * 0.35, berg = mjuk((a - 24) / 22) * (4.4 + sin(z * 0.061 + s * 2) * 3 + abs(sin(z * 0.17 + s)) * 2.2), slut = mjuk((a - 54) / 22);
    return ut * max(0.15, dyn) + berg * (1 - slut) - 9 * slut * slut + 0.045 * sin(x * 0.7 + z * 0.4) * sin(z * 0.55 - x * 0.2);
  }
  /** Kratrarna och deras kanter. */
  private gropar(x: number, z: number) {
    let y = 0;
    for (const k of this.kratrar) {
      const dx = x - k.x, dz = z - k.z, d = hypot(dx, dz) / k.r;
      if (d > 2) continue;
      const gap = k.oppning ? mjuk((abs(Math.atan2(dx, dz)) - k.oppning) / 0.3) : 1;
      y += k.kant * gap * (d < 1.12 ? mjuk((d - 0.9) / 0.22) : exp(-(((d - 1.12) / 0.34) ** 2))) - k.djup * mjuk((1 - d) / 0.45);
    }
    return y;
  }
  /** Hur mycket marken höjer och sänker sig, utöver sin vanliga höjd. */
  relief(x: number, z: number) {
    return this.sida(x, z) + this.gropar(x, z);
  }
  /** Relieften där en hund går, mjukt noll vid kanterna. */
  under(x: number, z: number) {
    const o = this.oar.find((q) => z <= q.fram && z >= q.bak);
    return o ? this.relief(x, z) * this.fran(o, x, z) : 0;
  }
  /** Så högt marken ritas, eller null över en krater. */
  yta(x: number, z: number) {
    const o = this.oar.filter((q) => z <= q.fram && z >= q.bak).at(-1);
    return o ? o.topp + this.relief(x, z) * this.fran(o, x, z) : null;
  }
  /** Botten av kratern som ligger under en punkt, eller null över mark och nära kraterns väggar. */
  botten(x: number, z: number) {
    const i = this.oar.findIndex((o, n) => this.oar[n + 1] && !o.dold && z < o.bak + 1 && z > this.oar[n + 1].fram - 1);
    if (i < 0 || min(this.kanten(i, -1, x) - z, z - this.kanten(i + 1, 1, x)) < 0.9) return null;
    return bottnen(x, z) - DJUP;
  }
  private fran(o: { fram: number; bak: number }, x: number, z: number) {
    const i = this.oar.indexOf(o as never), f = i ? this.kanten(i, 1, x) - z : 9, k = z - this.kanten(i, -1, x);
    return mjuk((min(f, i === this.oar.length - 1 ? 9 : k) - 0.1) / 1.3);
  }
  /** Var kanten går vid ett visst x. Långt ut möts kraterns två sidor i en rund ände. */
  private kanten(i: number, s: 1 | -1, x: number) {
    const o = this.oar[i], z0 = s > 0 ? o.fram : o.bak, granne = this.oar[i - s], a = abs(x);
    let z = z0 + s * kant(z0, klam(x, -14, 14));
    if (granne && a > 14 && !(s < 0 ? o.dold : granne.dold)) {
      const z1 = s > 0 ? granne.bak : granne.fram, mitt = (z0 + z1) / 2, bred = abs(z0 - z1), halv = max(23, 14 + bred * 0.9);
      z = mitt + (z - mitt) * sqrt(max(0, 1 - ((a - 14) / (halv - 14)) ** 2));
    }
    return z;
  }

  /** Hela ytan, delad i bitar längs vägen så att bara det som syns ritas. */
  bygg(): { g: THREE.BufferGeometry; z: number; d: number }[] {
    type Rad = { z: number; y: number; k: number; m: number }[];
    const rader: Rad[] = [], X = KOLUMNER, { oar } = this, sist = oar.length - 1;
    const rad = (f: (x: number) => { z: number; y: number; k: number; m: number }) => rader.push(X.map(f));
    oar.forEach((o, i) => {
      const fram = (x: number) => (i ? this.kanten(i, 1, x) : o.fram + 24), bak = (x: number) => (i === sist ? o.bak - 60 : this.kanten(i, -1, x));
      // Kanten är rundad och aningen upphöjd. Sedan ligger raderna tätt ner till den andra kanten.
      const nara = [0, 0.1, 0.28, 0.6, 1.1], langd = fram(0) - bak(0), n = ceil((langd - 2.2) / 0.52);
      const steg: ((x: number) => [z: number, avst: number])[] = [
        ...(i ? nara.map((d) => (x: number): [number, number] => [fram(x) - d, d]) : [(x: number): [number, number] => [fram(x), 9]]),
        ...Array.from({ length: n - 1 }, (_, k) => (x: number): [number, number] => { const a = i ? 1.1 : 0, b = i === sist ? 0 : 1.1, z0 = fram(x) - a, z1 = bak(x) + b, f = (k + 1) / n; return [mellan(z0, z1, f), min(i ? a + (z0 - z1) * f : 9, i === sist ? 9 : b + (z0 - z1) * (1 - f))]; }),
        ...(i === sist ? [(x: number): [number, number] => [bak(x), 9]] : o.dold ? [] : [...nara].reverse().map((d) => (x: number): [number, number] => [bak(x) + d, d])),
      ];
      const upphojd = (d: number) => (d < 0.3 ? mellan(-0.13, 0.05, sqrt(klam(d / 0.3))) : 0.05 + 0.05 * exp(-(((d - 0.6) / 0.35) ** 2)) - 0.05 * mjuk((d - 0.7) / 0.9));
      for (const s of steg) rad((x) => { const [z, d] = s(x); return { z, k: -max(0, d), m: 0, y: o.topp + this.relief(x, z) * (abs(x) > 14 ? 1 : mjuk((d - 0.1) / 1.3)) + upphojd(d) }; });
      const nasta = oar[i + 1];
      if (!nasta) return;
      if (o.dold) {
        // Klippan rakt upp till platån, med en liten rasbrant vid foten.
        const upp = nasta.topp - o.topp;
        for (const [d, h, m] of [[1.5, 0.02, 0.1], [0.8, 0.07, 0.3], [0.42, 0.2, 0.55], [0.26, 0.42, 0.5], [0.16, 0.64, 0.42], [0.09, 0.84, 0.35], [0.04, 0.95, 0.3]] as const) rad((x) => { const z = this.kanten(i + 1, 1, x), v = 0.09 * sin(x * 2.1 + h * 5) + 0.06 * sin(x * 4.7 + h * 9); return { z: z + d + v * (h > 0.1 ? 1 : 0), y: o.topp + this.sida(x, z) + upp * h, k: (1 - h) * upp + 0.04, m }; });
        return;
      }
      // Ner i kratern och upp på andra sidan.
      const vagg: [number, number][] = [[0.05, 0.1], [0.14, 0.22], [0.32, 0.42], [0.62, 0.64], [1.1, 0.82], [1.8, 0.94]], bredd = bak(0) - this.kanten(i + 1, 1, 0), smal = min(1, bredd / 5.4), mitten = max(2, ceil((bredd - 3.6 * smal) / 1.1));
      const inne = (fA: (w: number) => number, djup: number) => rad((x) => {
        const a = bak(x), b = this.kanten(i + 1, 1, x), w = max(0, a - b), d = fA(w), z = a - d, f = w ? d / w : 0.5, hojd = mellan(o.topp + (abs(x) > 14 ? this.relief(x, a) : 0), nasta.topp + (abs(x) > 14 ? this.relief(x, b) : 0), mjuk(f)) - 0.13;
        const botten = bottnen(x, z), hur = klam(w / (bredd * 0.5)) * djup, hel = hojd + DJUP * djup;
        return { z, y: hojd - hel * hur * 0.999 + (djup > 0.9 ? botten * hur : 0), k: min(d, w - d) + 0.02, m: hur };
      });
      vagg.forEach(([d, h]) => inne((w) => min(w / 2, d * smal * klam(w / 2)), h));
      for (let k = 1; k < mitten; k++) inne((w) => { const s = min(w / 2, 1.8 * smal * klam(w / 2)); return mellan(s, w - s, k / mitten); }, 1);
      [...vagg].reverse().forEach(([d, h]) => inne((w) => w - min(w / 2, d * smal * klam(w / 2)), h));
    });
    return this.dela(rader);
  }
  /** Ytans riktning räknas på hela marken, så att inga skarvar syns mellan bitarna. */
  private dela(rader: { z: number; y: number; k: number; m: number }[][]) {
    const X = KOLUMNER, n = X.length, R = rader.length, N = new Float32Array(R * n * 3), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let r = 0; r < R; r++) for (let c = 0; c < n; c++) {
      const c0 = max(0, c - 1), c1 = min(n - 1, c + 1), r0 = max(0, r - 1), r1 = min(R - 1, r + 1), p = rader[r];
      a.set(X[c1] - X[c0], p[c1].y - p[c0].y, p[c1].z - p[c0].z);
      b.set(0, rader[r0][c].y - rader[r1][c].y, rader[r0][c].z - rader[r1][c].z);
      b.cross(a).normalize();
      if (b.y < 0) b.negate();
      b.toArray(N, (r * n + c) * 3);
    }
    const ut: { g: THREE.BufferGeometry; z: number; d: number }[] = [];
    for (let r = 0; r < R - 1; ) {
      const z0 = rader[r][n >> 1].z;
      let s = r + 1;
      while (s < R - 1 && z0 - rader[s][n >> 1].z < 26) s++;
      const antal = (s - r + 1) * n, P = new Float32Array(antal * 3), M = new Float32Array(antal * 2), F = new Float32Array(antal * 3).fill(1), I: number[] = [];
      for (let q = r; q <= s; q++) for (let c = 0; c < n; c++) {
        const p = rader[q][c], i = (q - r) * n + c;
        P.set([X[c], p.y, p.z], i * 3);
        M.set([p.k, p.m], i * 2);
        if (q < s && c < n - 1) I.push(i, i + 1, i + n, i + n, i + 1, i + n + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)).setAttribute('normal', new THREE.BufferAttribute(N.slice(r * n * 3, (s + 1) * n * 3), 3)).setAttribute('color', new THREE.BufferAttribute(F, 3)).setAttribute('man', new THREE.BufferAttribute(M, 2)).setIndex(I);
      ut.push({ g, z: (z0 + rader[s][n >> 1].z) / 2, d: z0 - rader[s][n >> 1].z });
      r = s;
    }
    return ut;
  }
}

/** Stoftet: silvergrått i breda penseldrag, med små målade kratrar, en ljus kant och ett tunt mörkt streck där det bär av neråt. */
export const manfarg = malatMaterial('man', `
float drag=n3(vec3(vQ.x*.32+vQ.z*.14,3.+vQ.y*.4,vQ.z*1.2))*.6+n3(vec3(vQ.x*1.3,7.,vQ.z*3.1))*.4;
vec3 yta=mix(${glsl('#a9acc6')},${glsl('#cfd2e3')},smoothstep(.2,.78,n3(vec3(vQ.xz*.15,5.).xzy)*.62+drag*.38));
float plan=1.-smoothstep(.02,.2,vMan.y),langt=smoothstep(.5,1.2,-vMan.x);
vec2 sol=vec2(-.78,.62);
for(int i=0;i<2;i++)for(int j=0;j<2;j++){
  vec2 id=floor(vQ.xz/2.9-.5)+vec2(float(i),float(j));
  float h=h3(vec3(id,3.)),h2=h3(vec3(id,8.)),R=.16+.78*h*h;
  vec2 q=vQ.xz-(id+.5+.62*(vec2(h2,h3(vec3(id,5.)))-.5))*2.9;
  // Utanför kanten syns inget av kratern.
  if(h2<.3||plan*langt<=0.||dot(q,q)>R*R*2.05)continue;
  float d=length(q)/R*(1.+.09*sin(atan(q.y,q.x)*3.+h*20.)),s=dot(q/max(.001,length(q)),sol),finns=step(.3,h2)*plan*langt;
  yta=mix(yta,${glsl('#8487a6')},finns*(1.-smoothstep(.9,1.,d))*(.34+.5*smoothstep(-.2,.75,s)*smoothstep(.25,.95,d)));
  yta=mix(yta,${glsl('#eef0fa')},finns*smoothstep(1.3,1.08,d)*smoothstep(.96,1.04,d)*(.3+.6*smoothstep(-.5,.6,-s)));
  yta=mix(yta,${glsl('#5d5f80')},finns*smoothstep(.09/R,.02/R,abs(d-1.))*.5*step(.3,R));
}
yta=mix(yta,${glsl('#eceef9')},smoothstep(-.62,-.2,vMan.x)*(1.-vMan.y)*.75);
if(vMan.x>0.&&vMan.y>0.){
vec3 grop=mix(${glsl('#8d8fb0')},${glsl('#4d4b7d')},smoothstep(.12,.7,vMan.y));
grop=mix(grop,${glsl('#312f63')},smoothstep(.62,1.,vMan.y));
grop*=.9+.22*n3(vec3(vQ.x*.9,vQ.y*2.6,vQ.z*.9));
grop+=vec3(.95,.86,.5)*smoothstep(.9,.97,n3(vec3(vQ.x*2.9,1.+tid*.12,vQ.z*2.9)))*smoothstep(.8,1.,vMan.y)*.3;
yta=mix(yta,grop,smoothstep(.0,.06,vMan.x)*smoothstep(.0,.08,vMan.y));
}
yta=mix(yta,${glsl('#34305a')},(1.-smoothstep(.035,.07,abs(vMan.x-.05)))*.85);
diffuseColor.rgb=yta;`, { huvud: 'varying vec2 vMan;\n', horn: ['attribute vec2 man;varying vec2 vMan;\n', 'vMan=man;'] });
/** Alltid samma små skillnader mellan sakerna. */
export const olika = (n: number, k: number, fran: number, till: number) => fran + slump(n, k) * (till - fran);
export { cos, klam, mellan, mjuk };
