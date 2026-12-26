import * as THREE from 'three';
import type { Bana, Block } from '../regler/bana';
import { kant } from '../regler/kusten';
import { daly, iGrop, type Daldata } from '../regler/dalen';
import { dimma, glsl, malatMaterial, slump } from './former';

/**
 * Månens mark: en enda sammanhängande yta med kratrar, klippan och kullarna utanför vägen. Inga kanter syns på sidorna.
 * Raderna följer kraternas kanter exakt, samma buktande kant som fysiken har, så att kanten syns där den är.
 */
const { sin, cos, abs, max, min, hypot, sign, exp, sqrt, ceil } = Math;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); }, mellan = (a: number, b: number, f: number) => a + (b - a) * f;
/** En rund krater i marken: plats, radie, djup, hur hög kanten är och en öppning mot kameran som saknar kant. */
export interface Krater { x: number; z: number; r: number; djup: number; kant: number; oppning?: number }
/** Djupet i kratrarna som går tvärs över vägen, och i de två djupa: hoppbanans spricka och den sist i dalen. */
const DJUP = 4.6, AVGRUND = 13;
/** En bit av marken. `sen` är hur den ser ut när en sten har slagit upp sin krater där. */
export interface Markbit { g: THREE.BufferGeometry; z: number; d: number; sen?: { fran: Float32Array[]; till: Float32Array[]; sten: number } }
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
  private oar: { fram: number; bak: number; topp: number; dold: boolean; dal?: boolean }[];
  /** Hur mycket av en ny krater i dalen som finns just nu. */
  hur: (sten: number) => number = () => 1;
  /** `ravin` är kanterna på hoppbanans spricka och hur mycket vägen blev längre där. */
  constructor(private b: Bana, private kratrar: Krater[], private dal: Daldata | null = null, private ravin: [fram: number, bak: number, langre: number] = [1, 0, 0]) {
    const mark = b.block.filter((q: Block) => q.typ === 'mark').sort((p, q) => q.z - p.z);
    this.oar = mark.map((q, i) => { const n = mark[i + 1], bak = q.z - q.d / 2; return { fram: q.z + q.d / 2, bak, topp: q.topp, dold: !!n && n.z + n.d / 2 > bak }; });
    // Dalen ligger mellan två öar. Den har inga kroppar, för där kör bara bilen.
    if (dal) this.oar.splice(this.oar.findIndex((o) => o.fram <= dal.bak), 0, { fram: dal.fram, bak: dal.slut, topp: dal.golv, dold: false, dal: true });
  }
  /** Kullarna och bergen utanför vägen, och små vågor i stoftet. Längst ut sjunker marken undan bakom bergen, så att slutet aldrig syns. */
  private sida(x: number, langs: number) {
    // Bredvid hoppbanan är de utdragna, så att allt före och efter den ser ut på sitt eget sätt.
    const [fram, bak, langre] = this.ravin, z = langs - langre * mjuk((langs - bak) / (fram - bak));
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
    return o && !o.dal ? this.relief(x, z) * this.fran(o, x, z) : 0;
  }
  /** Så högt marken ritas, eller null över en krater. */
  yta(x: number, z: number) {
    const o = this.oar.filter((q) => z <= q.fram && z >= q.bak).at(-1);
    return o ? (o.dal ? daly(this.dal!, x, z, this.hur) + this.sida(x, z) : o.topp + this.relief(x, z) * this.fran(o, x, z)) : null;
  }
  /** Botten av kratern som ligger under en punkt, eller null över mark och nära kraterns väggar. */
  botten(x: number, z: number) {
    const i = this.oar.findIndex((o, n) => this.oar[n + 1] && !o.dold && z < o.bak + 1 && z > this.oar[n + 1].fram - 1);
    if (i < 0 || min(this.kanten(i, -1, x) - z, z - this.kanten(i + 1, 1, x)) < 0.9) return null;
    return bottnen(x, z) - (this.djup(this.oar[i]) ? AVGRUND : DJUP);
  }
  /** Är det djupt efter ön? */
  private djup(o: { bak: number; dal?: boolean }) {
    return o.dal || o.bak === this.ravin[0];
  }
  private fran(o: { fram: number; bak: number }, x: number, z: number) {
    const i = this.oar.indexOf(o as never), f = i ? this.kanten(i, 1, x) - z : 9, k = z - this.kanten(i, -1, x);
    return mjuk((min(f, i === this.oar.length - 1 ? 9 : k) - 0.1) / 1.3);
  }
  /** Var kanten går vid ett visst x. Långt ut möts kraterns två sidor i en rund ände. */
  private kanten(i: number, s: 1 | -1, x: number): number {
    // Dalens nära kant är öns bortre.
    if (this.oar[i].dal && s > 0) return this.kanten(i - 1, -1, x);
    const o = this.oar[i], z0 = s > 0 ? o.fram : o.bak, granne = this.oar[i - s], a = abs(x);
    let z = z0 + s * kant(this.b, z0, klam(x, -14, 14));
    if (granne && a > 14 && !(s < 0 ? o.dold : granne.dold)) {
      const z1 = s > 0 ? granne.bak : granne.fram, mitt = (z0 + z1) / 2, bred = abs(z0 - z1), halv = max(23, 14 + bred * 0.9);
      z = mitt + (z - mitt) * sqrt(max(0, 1 - ((a - 14) / (halv - 14)) ** 2));
    }
    return z;
  }

  /** Hela ytan, delad i bitar längs vägen så att bara det som syns ritas. */
  bygg(): Markbit[] {
    type Rad = { z: number; y: number; k: number; m: number }[];
    const rader: Rad[] = [], nya: Rad[] = [], X = KOLUMNER, { oar, dal } = this, sist = oar.length - 1;
    const rad = (f: (x: number) => { z: number; y: number; k: number; m: number }) => rader.push(X.map(f));
    oar.forEach((o, i) => {
      if (o.dal) this.dalen(i, rad, (f) => (nya[rader.length] = X.map(f)));
      else {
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
      }
      const nasta = oar[i + 1], bak = (x: number) => this.kanten(i, -1, x);
      if (!nasta || nasta.dal) return;
      if (o.dold) {
        // Klippan rakt upp till platån, med en liten rasbrant vid foten.
        const upp = nasta.topp - o.topp;
        for (const [d, h, m] of [[1.5, 0.02, 0.1], [0.8, 0.07, 0.3], [0.42, 0.2, 0.55], [0.26, 0.42, 0.5], [0.16, 0.64, 0.42], [0.09, 0.84, 0.35], [0.04, 0.95, 0.3]] as const) rad((x) => { const z = this.kanten(i + 1, 1, x), v = 0.09 * sin(x * 2.1 + h * 5) + 0.06 * sin(x * 4.7 + h * 9); return { z: z + d + v * (h > 0.1 ? 1 : 0), y: o.topp + this.sida(x, z) + upp * h, k: (1 - h) * upp + 0.04, m }; });
        return;
      }
      // Ner i kratern och upp på andra sidan.
      const vagg: [number, number][] = [[0.05, 0.1], [0.14, 0.22], [0.32, 0.42], [0.62, 0.64], [1.1, 0.82], [1.8, 0.94]], bredd = bak(0) - this.kanten(i + 1, 1, 0), smal = this.djup(o) ? 2.4 : min(1, bredd / 5.4), DJUPT = this.djup(o) ? AVGRUND : DJUP, mitten = max(2, ceil((bredd - 3.6 * smal) / 1.1));
      const inne = (fA: (w: number) => number, djup: number) => rad((x) => {
        const a = bak(x), b = this.kanten(i + 1, 1, x), w = max(0, a - b), d = fA(w), z = a - d, f = w ? d / w : 0.5, hojd = mellan(o.dal ? daly(dal!, x, a) + this.sida(x, a) : o.topp + (abs(x) > 14 ? this.relief(x, a) : 0), nasta.topp + (abs(x) > 14 ? this.relief(x, b) : 0), mjuk(f)) - 0.13;
        const botten = bottnen(x, z), hur = klam(w / (bredd * 0.5)) * djup, hel = hojd + DJUPT * djup;
        return { z, y: hojd - hel * hur * 0.999 + (djup > 0.9 ? botten * hur : 0), k: min(d, w - d) + 0.02, m: hur };
      });
      vagg.forEach(([d, h]) => inne((w) => min(w / 2, d * smal * klam(w / 2)), h));
      for (let k = 1; k < mitten; k++) inne((w) => { const s = min(w / 2, 1.8 * smal * klam(w / 2)); return mellan(s, w - s, k / mitten); }, 1);
      [...vagg].reverse().forEach(([d, h]) => inne((w) => w - min(w / 2, d * smal * klam(w / 2)), h));
    });
    return this.dela(rader, nya);
  }
  /** Dalen: ner från kanten, över kullarna och genom kratrarna, fram till den djupa kratern. */
  private dalen(i: number, rad: (f: (x: number) => { z: number; y: number; k: number; m: number }) => void, ny: (f: (x: number) => { z: number; y: number; k: number; m: number }) => void) {
    const d = this.dal!, fram = (x: number) => this.kanten(i, 1, x), bak = (x: number) => this.kanten(i, -1, x), alla = [...d.gropar, ...d.nya];
    const punkt = (x: number, z: number, medNya: boolean, avst = 9) => { const [q, djup] = iGrop(d, x, z, medNya); return { z, y: daly(d, x, z, () => +medNya) + this.sida(x, z), k: max(q, -avst), m: q > 0 ? min(0.55, djup * 0.26) * mjuk(q / 1.9) : 0 }; };
    for (const [ut, h] of [[0.05, 0.1], [0.14, 0.22], [0.32, 0.42], [0.62, 0.64], [1.05, 0.84], [1.6, 0.97]]) rad((x) => { const a = fram(x), z = a - ut, topp = abs(x) > 14 ? this.relief(x, a) : 0, y = daly(d, x, z) + this.sida(x, z); return { z, y: mellan(topp - 0.13, y, h), k: 0.02 + ut * 0.2, m: 0.36 * klam((topp - y) / 2) * (1 - h) }; });
    for (let z = d.fram - 2.2; z > d.slut + 1.3; ) {
      const f = (medNya: boolean) => (x: number) => { const hit = fram(x), q = z > d.fram - 6 ? min(z, hit - 1.7) : z; return punkt(x, q, medNya, hit - q); };
      if (d.nya.some((g) => abs(z - g.z) < g.halv + 5)) ny(f(true));
      rad(f(false));
      z -= alla.some((g) => abs(abs(z - g.z) - g.halv) < 1.3) ? 0.32 : 0.62;
    }
    for (const ut of [1.1, 0.6, 0.28, 0.1, 0]) rad((x) => { const q = punkt(x, bak(x) + ut, true); return { ...q, k: -ut, y: q.y - 0.13 * (1 - sqrt(klam(ut / 0.3))) }; });
  }
  /** Ytans riktning räknas på hela marken, så att inga skarvar syns mellan bitarna. */
  private dela(rader: { z: number; y: number; k: number; m: number }[][], nya: { z: number; y: number; k: number; m: number }[][]): Markbit[] {
    const X = KOLUMNER, n = X.length, R = rader.length, N = this.riktningar(rader), ut: Markbit[] = [], sedan = rader.map((q, r) => nya[r] ?? q), N2 = this.riktningar(sedan);
    for (let r = 0; r < R - 1; ) {
      const z0 = rader[r][n >> 1].z;
      let s = r + 1;
      while (s < R - 1 && z0 - rader[s][n >> 1].z < 26) s++;
      const I: number[] = [];
      for (let q = 0; q < s - r; q++) for (let c = 0; c < n - 1; c++) { const i = q * n + c; I.push(i, i + 1, i + n, i + n, i + 1, i + n + 1); }
      const bild = (av: { z: number; y: number; k: number; m: number }[][], nor: Float32Array) => { const del = av.slice(r, s + 1); return [new Float32Array(del.flatMap((rad) => rad.flatMap((p, c) => [X[c], p.y, p.z]))), nor.slice(r * n * 3, (s + 1) * n * 3), new Float32Array(del.flatMap((rad) => rad.flatMap((p) => [p.k, p.m])))]; };
      const [P, Q, M] = bild(rader, N), g = new THREE.BufferGeometry(), andras = nya.slice(r, s + 1).some(Boolean);
      // Så mycket högre än vägen är kullarna bredvid den. Se `kullfarg`.
      const kant = [X.findIndex((x) => x > -13.6), X.findLastIndex((x) => x < 13.6)], lyft = new Float32Array(rader.slice(r, s + 1).flatMap((rad) => rad.map((p, c) => max(0, p.y - rad[max(kant[0], min(kant[1], c))].y))));
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)).setAttribute('normal', new THREE.BufferAttribute(Q, 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3)).setAttribute('man', new THREE.BufferAttribute(M, 2)).setAttribute('lyft', new THREE.BufferAttribute(lyft, 1)).setIndex(I);
      if (andras) for (const namn of ['position', 'normal', 'man']) (g.attributes[namn] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
      ut.push({ g, z: (z0 + rader[s][n >> 1].z) / 2, d: z0 - rader[s][n >> 1].z, ...(andras && { sen: { fran: [P, Q, M].map((q) => q.slice()), till: bild(sedan, N2), sten: this.dal!.nya[0].sten } }) });
      r = s;
    }
    return ut;
  }
  private riktningar(rader: { z: number; y: number }[][]) {
    const X = KOLUMNER, n = X.length, R = rader.length, N = new Float32Array(R * n * 3), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let r = 0; r < R; r++) for (let c = 0; c < n; c++) {
      const c0 = max(0, c - 1), c1 = min(n - 1, c + 1), r0 = max(0, r - 1), r1 = min(R - 1, r + 1), p = rader[r];
      a.set(X[c1] - X[c0], p[c1].y - p[c0].y, p[c1].z - p[c0].z);
      b.set(0, rader[r0][c].y - rader[r1][c].y, rader[r0][c].z - rader[r1][c].z);
      b.cross(a).normalize();
      if (b.y < 0) b.negate();
      b.toArray(N, (r * n + c) * 3);
    }
    return N;
  }
}

/** Stoftet: silvergrått i breda penseldrag, med små målade kratrar, en ljus kant och ett tunt mörkt streck där det bär av neråt. */
const STOFT = `
float drag=n3(vec3(vQ.x*.32+vQ.z*.14,3.+vQ.y*.4,vQ.z*1.2))*.6+n3(vec3(vQ.x*1.3,7.,vQ.z*3.1))*.4;
vec3 yta=mix(${glsl('#a9acc6')},${glsl('#cfd2e3')},smoothstep(.2,.78,n3(vec3(vQ.xz*.15,5.).xzy)*.62+drag*.38));
// Stora mörka hav av stelnad lava, som på den riktiga månen, med en kant av penseldrag.
float hav=smoothstep(.5,.6,n3(vec3(vQ.x*.055+7.,4.,vQ.z*.04))*.8+drag*.2);
yta=mix(yta,yta*vec3(.74,.77,.92),hav);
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
// Några unga nedslag har kastat ut ljust stoft i tunna strålar.
vec2 ruta=floor(vQ.xz/19.),sla=vQ.xz-(ruta+.5+.5*(vec2(h3(vec3(ruta,1.)),h3(vec3(ruta,2.)))-.5))*19.;
float bort=length(sla),R1=.5+.4*h3(vec3(ruta,4.));
if(bort<R1*6.5&&h3(vec3(ruta,6.))>.3){float q=bort/R1,v=atan(sla.y,sla.x),hel=plan*langt,s=dot(sla/max(.01,bort),sol),stral=n3(vec3(cos(v)*4.6+ruta.x*3.,sin(v)*4.6+ruta.y*3.,q*.12))*.75+n3(vec3(cos(v)*11.,sin(v)*11.,q*.5))*.25;
yta=mix(yta,${glsl('#f1f2fb')},smoothstep(.54,.64,stral-q*.012)*smoothstep(6.5,2.2,q)*step(1.,q)*.8*hel);
yta=mix(yta,${glsl('#f4f5fd')},smoothstep(1.7,1.05,q)*step(1.,q)*.75*hel);
yta=mix(yta,mix(${glsl('#b9bcd4')},${glsl('#6f7196')},smoothstep(-.2,.6,s)*smoothstep(.2,.9,q)),(1.-smoothstep(.95,1.,q))*hel);
yta=mix(yta,${glsl('#5d5f80')},smoothstep(.09/R1,.02/R1,abs(q-1.))*.55*hel);}
yta=mix(yta,${glsl('#eceef9')},smoothstep(-.62,-.2,vMan.x)*(1.-vMan.y)*.75);
if(vMan.x>0.&&vMan.y>0.){
vec3 grop=mix(${glsl('#8d8fb0')},${glsl('#4d4b7d')},smoothstep(.12,.7,vMan.y));
grop=mix(grop,${glsl('#312f63')},smoothstep(.62,1.,vMan.y));
grop*=.9+.22*n3(vec3(vQ.x*.9,vQ.y*2.6,vQ.z*.9));
// Lager i väggen, och längst ner en älv av stjärnstoft som sakta rinner fram. Det är den som bär upp den som ramlar.
float nere=smoothstep(.78,1.,vMan.y),lager=n3(vec3(vQ.x*.12,vQ.y*1.9+n3(vec3(vQ.x*.3,2.,vQ.z*.3))*1.6,vQ.z*.12));
grop=mix(grop,grop*vec3(1.3,1.28,1.36),smoothstep(.52,.6,lager)*(1.-nere)*.8);
float alv=n3(vec3(vQ.x*.13+tid*.05,3.+tid*.012,vQ.z*.34))*.62+n3(vec3(vQ.x*.4+tid*.09,9.,vQ.z*.95))*.38;
grop=mix(grop,${glsl('#5a55a6')},smoothstep(.42,.62,alv)*nere*(.75+.25*smoothstep(-7.,-11.,vQ.y)));
grop=mix(grop,${glsl('#9a90dc')},smoothstep(.58,.74,alv)*nere*(.62+.3*smoothstep(-7.,-11.,vQ.y)));
grop+=vec3(.95,.88,.7)*smoothstep(.87,.95,n3(vec3(vQ.x*4.6+tid*.1,1.+tid*.12,vQ.z*4.6)))*nere*.5;
yta=mix(yta,grop,smoothstep(.0,.06,vMan.x)*smoothstep(.0,.08,vMan.y));
}
yta=mix(yta,${glsl('#34305a')},(1.-smoothstep(.035,.07,abs(vMan.x-.05)))*.85);
diffuseColor.rgb=yta;
// Ljuset delas i tre toner. På en jämn sluttning blir gränsen mellan två av dem en rak linje, därför följer den penseldragen.
vec3 vMjuk=vNormal+(viewMatrix*vec4((drag-.5)*.34,0.,0.,0.)).xyz;
#define vNormal vMjuk`, HUVUD = 'varying vec2 vMan;\n';
export const manfarg = malatMaterial('man', STOFT, { huvud: HUVUD, horn: ['attribute vec2 man;' + HUVUD, 'vMan=man;'] });
/** Marken i kapitlet. Kullarna bredvid vägen reser sig mjukt ur mörkret längst bort, annars dyker de upp en hel bit i taget som svarta kilar framför horisonten. */
export const kullfarg = malatMaterial('manmark', STOFT, { huvud: HUVUD, uniformer: { bort: dimma.langt }, horn: ['attribute vec2 man;attribute float lyft;uniform float bort;' + HUVUD, 'vMan=man;transformed.y-=lyft*smoothstep(bort-10.,bort-1.5,-(modelViewMatrix*vec4(position,1.)).z);'] });
/** Alltid samma små skillnader mellan sakerna. */
export const olika = (n: number, k: number, fran: number, till: number) => fran + slump(n, k) * (till - fran);
export { cos, klam, mellan, mjuk };
