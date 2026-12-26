import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import type { IsbitLage } from '../regler/isblock';
import type { Handelse } from '../regler/varld';
import { ELDEN, FJALL, HOJD, STUBBEN } from '../varldar/norrskensfjallet';
import { varmtsken, type Kallpensel } from './fjall';
import { isfargen, isgenom, KONTUR, NORR } from './fjallfarg';
import { Narflock, type Klumpar } from './fjallflock';
import type { Snorok } from './fjallhund';
import { fyrkant, Golvram, Golvtass, paSno } from './fjalltecken';
import { driva, istapp, klump, svarva } from './fjallvaxt';
import { benform, BRUS, cyl, farga, glsl, hud, ihop, kontur, malat, pa, prick, ring, sak, slump, tiden, utanSkugga } from './former';
import type { Falt, P3 } from './mjuk';
import { Visare } from './pilar';
import { isen, isform, isnat, kedja, R_REP, repfarg } from './repvy';
import { halvor, type Vem } from './ringar';
import { Slang } from './slang';
import { Stoppvy } from './stoppvy';
import { tvapil } from './tvapil';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, V3 = THREE.Vector3, VIT = '#fffaf0', KROKEN = STUBBEN.z;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mot = (a: number, b: number, f: number) => a + (b - a) * f, mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };

/** Ett isblock med runda hörn och lite buktiga sidor. Botten i origo. */
const blockfalt = (b: number, h: number, nr: number): Falt => {
  const r = b * 0.16, a = b / 2 - r, c = h / 2 - r;
  return (x, y, z) => {
    const qx = Math.abs(x) - a, qy = Math.abs(y - h / 2) - c, qz = Math.abs(z) - a;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r + (brus(x * 1.5 + nr * 4, y * 1.5, z * 1.5) - 0.5) * 0.1;
  };
};
/** Bandet med prickar runt ett block, i färgen på den som orkar knuffa det. */
function bandet(b: number, y: number, halv: number, vem: Vem): G {
  const n = 88, p = fyrkant(b / 2, b * 0.17, n), [v, h] = halvor(vem), ut = 0.05;
  const lager = (y0: number, y1: number, d: number, f: (x: number) => string) => farga(hud(p.map(([x, z, nx, nz]): P3[] => [[y0, d - 0.07], [y0, d], [(y0 + y1) / 2, d + 0.008], [y1, d], [y1, d - 0.07]].map(([yy, dd]) => [x + nx * dd, yy, z + nz * dd]))), (x) => f(x));
  const prickar = Array.from({ length: 12 }, (_, i) => { const [x, z, nx, nz] = p[Math.round((i + 0.5) * (n / 12)) % n], m = new V3(nx, 0, nz); return prick(new V3(x, y, z).addScaledVector(m, ut + 0.025), m, halv * 0.42, VIT, 9); });
  return ihop([lager(y - halv - 0.05, y + halv + 0.05, ut, () => VIT), lager(y - halv, y + halv, ut + 0.014, (x) => (x < 0 ? v : h)), ...prickar].map((g) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv')));
}

/** Var man ska stå vid varje block: den som knuffar, den som är stopp, och märket där blocket passar. */
const PLATSER: Record<string, { tryck: [number, number, Vem]; stopp?: [number, number, Vem]; mal: [number, number]; hall: number }> = {
  stoppet: { tryck: [-8.2, -103.8, 'klibb'], mal: [0, -103.8], hall: -P / 2 },
  // I hörnet ställer sig den stora bakom blocket och den lilla framför det.
  kroken: { tryck: [8.6, KROKEN, 'klibb'], stopp: [0, -112.6, 'skall'], mal: [0, KROKEN], hall: P / 2 },
  benbiten: { tryck: [8.7, -169.4, 'skall'], stopp: [-4, -169.4, 'klibb'], mal: [-2.6, -169.4], hall: P / 2 },
  stora: { tryck: [-9.1, -180.2, 'klibb'], mal: [-1.1, -180.2], hall: -P / 2 },
  lilla: { tryck: [8.8, -180.2, 'skall'], mal: [0.95, -180.2], hall: P / 2 },
};
interface Blockvy { q: IsbitLage; g: THREE.Group; is: THREE.Object3D; ben: THREE.Object3D | null; pol: THREE.Mesh | null; tass: Golvtass; tass2: Golvtass | null; tass3: Golvtass | null; ram: Golvram; pil: Visare; /** Ligger pilen på blockets kant, som i hörnet? */ kant: boolean; vagt: number }

/** Lågan: tre lager som fladdrar, alltid vända mot kameran. */
function lagan() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2).translate(0, 1.0, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*length(modelMatrix[0].xyz);m.z+=.25;gl_Position=projectionMatrix*m;}',
    fragmentShader: `${BRUS}uniform float tid;varying vec2 vP;
float laga(vec2 p,float H,float W,float s){float y=p.y/H;float n=(n3(vec3(p.x*2.1+s,p.y*1.9-tid*1.7,s))-.5)*.75+(n3(vec3(p.x*4.6,p.y*3.4-tid*2.6,s+4.))-.5)*.3;
return abs(p.x+n*clamp(p.y,0.,1.5)*.62)-W*sqrt(clamp(y*5.+.35,0.,1.))*pow(max(0.,1.-y),.75);}
void main(){vec2 p=vP;float a=laga(p,1.75,.56,1.),b=laga(p,1.25,.4,1.),c=laga(p,.8,.24,1.);
float aa=.02,m=1.-smoothstep(-aa,aa,a);if(p.y<-.02||m<.01)discard;
vec3 f=mix(${glsl('#e8452c')},${glsl('#ff9a2a')},1.-smoothstep(-aa,aa,b));f=mix(f,${glsl('#ffeb9c')},1.-smoothstep(-aa,aa,c));
gl_FragColor=vec4(f*1.08,m);
#include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 3;
  return m;
}

/** Sprickorna i proppen, i tre omgångar. Varje omgång växer utåt från repet. */
function sprickor(falt: Falt, nr: number): G {
  const djup = (x: number, y: number) => { let z = 2.4; while (z > -1 && falt(x, y, z) > 0) z -= 0.02; return z; };
  const steg = 9, del: { r: number; g: G }[] = [];
  for (let k = 0; k < 4; k++) {
    let v = (k / 4) * 2 * P + nr * 0.62 + slump(nr, k) * 0.5, x = Math.cos(v) * 0.16, y = Math.sin(v) * 0.16;
    for (let i = 0; i < steg; i++) {
      const w = v + (slump(k * 7 + i, nr) - 0.5) * 1.5, l = 0.16 + slump(i, k + nr * 3) * 0.1, nx = x + Math.cos(w) * l, ny = y + Math.sin(w) * l, bred = 0.075 * (1 - (i / steg) * 0.75);
      const kv = (b: number, ut: number, f: string) => { const [ox, oy] = [-Math.sin(w) * b, Math.cos(w) * b], h: P3[] = [[x + ox, y + oy, 0], [x - ox, y - oy, 0], [nx - ox * 0.85, ny - oy * 0.85, 0], [nx + ox * 0.85, ny + oy * 0.85, 0]].map(([a, c]) => [a, c, djup(a, c) + ut]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([h[0], h[1], h[2], h[0], h[2], h[3]].flat(), 3)); return farga(g, f); };
      del.push({ r: i, g: kv(bred, 0.012, '#ffffff') }, { r: i + 0.5, g: kv(bred * 0.5, 0.02, '#2f6fc0') });
      [x, y, v] = [nx, ny, v + (w - v) * 0.25];
    }
  }
  const g = new THREE.BufferGeometry(), alla = del.sort((a, b) => a.r - b.r);
  for (const namn of ['position', 'color']) g.setAttribute(namn, new THREE.Float32BufferAttribute(alla.flatMap((q) => [...q.g.attributes[namn].array]), 3));
  return g;
}

/** Istunnlarna: proppen, isblocken som glider, istapparna som spelar och elden där guldbenet tinar. */
export class Isvy {
  private f: Fjallet;
  private block: Blockvy[];
  private propp;
  private tappar: Narflock;
  private tappfarg: THREE.InstancedBufferAttribute;
  private gnistor = 0;
  private stoppen: Stoppvy;

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    this.f = vy.v.egna as Fjallet;
    this.stoppen = new Stoppvy(vy, kall, klumpar, rok);
    this.block = this.f.isen.block.map((q, nr) => this.byggBlock(q, nr));
    this.propp = this.byggProppen();

    // Istapparna hänger under en våg av is som frös mitt i ett språng.
    const { klockor } = FJALL, y0 = HOJD.R2 + 2.75;
    const vag = isen(isform(kedja([[-15.2, y0 - 1.4, -167.2, 1.5], [-13.6, y0 + 0.5, -166.4, 0.78], [-11.6, y0 + 0.42, -166, 0.5], [-9, y0 + 0.36, -166.55, 0.44], [-6.6, y0 + 0.3, -166.15, 0.36], [-4.9, y0 + 0.02, -165.5, 0.24], [-4.5, y0 - 0.3, -165.3, 0.13]], 0.5), [[-15.6, y0 - 3, -169.4], [-3.9, y0 + 1.7, -164.4]], 0.16));
    vy.lagg(vag, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: -166.4, d: 5 });
    this.tappar = new Narflock(vy, [{ g: istapp(1, 0.2, 3), kant: 0.036, material: isfargen }], klockor.length);
    this.tappfarg = this.tappar.farga();

    // Elden.
    const [ex, ey, ez] = ELDEN, tra = (y: number) => new THREE.Color('#5b3a33').lerp(new THREE.Color('#a8714c'), klam(0.35 + y * 1.4 + (brus(y * 9, 1, 2) - 0.5) * 0.5));
    kall.lagg(ez, ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * P + 0.2; return pa(klump(0.2, 0.17, 0.17, i + 60), ex + Math.sin(a) * 0.62, ey + 0.05, ez + Math.cos(a) * 0.56, [0, a, 0]); }),
      ...[0.5, 1.6, 2.7].map((a, i) => pa(farga(cyl(0.075, 0.09, 0.95, '#8a5a3c', 9), (_x, y) => tra(y)), ex, ey + 0.17 + i * 0.05, ez, [P / 2 - 0.22, a, 0])), pa(driva(1.5, 0.1, 1.3, 90), ex, ey - 0.02, ez));
    const laga = lagan(), sken = varmtsken(1);
    vy.lagg(laga, ex, ey + 0.16, ez);
    sken.setMatrixAt(0, new THREE.Matrix4().makeScale(7.5, 7.5, 7.5).setPosition(ex, ey + 0.8, ez + 0.2));
    vy.lagg(sken, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: ez, d: 8 });
    // Husses mugg står kvar bredvid, och det ryker fortfarande ur den.
    const mugg = sak(ihop([farga(svarva([[0.001, 0.02], [0.13, 0.02], [0.15, 0.06], [0.15, 0.3], [0.165, 0.32], [0.13, 0.32], [0.125, 0.24], [0.001, 0.24]], '#fffaf0', 22), (x, y, z) => (Math.hypot(x, z) < 0.128 && y > 0.1 ? '#6b4230' : Math.floor(y / 0.062) % 2 ? '#2a62a8' : '#fffaf0')), pa(ring(0.08, 0.024, '#2a62a8'), 0.18, 0.17, 0)]), 0.022);
    mugg.scale.setScalar(1.5);
    vy.lagg(mugg, ex - 1.5, ey, ez + 0.1);
  }

  private byggBlock(q: IsbitLage, nr: number): Blockvy {
    const { vy } = this, { b, h, vem, id, y } = q.d, plats = PLATSER[id], g = new THREE.Group(), inlagt = q.d.blir === 'smalter', form = isnat(blockfalt(b, h, nr), [[-b / 2 - 0.2, -0.2, -b / 2 - 0.2], [b / 2 + 0.2, h + 0.2, b / 2 + 0.2]], 0.13);
    const is = inlagt ? new THREE.Group() : isen(form, 0.055), band = new THREE.Mesh(bandet(b, h * 0.5, Math.min(0.17, h * 0.14), vem), malat);
    if (inlagt) {
      const m = new THREE.Mesh(form, isgenom);
      m.castShadow = true;
      m.renderOrder = 2;
      is.add(m, new THREE.Mesh(form, kontur(0.055, KONTUR)));
    }
    is.add(band);
    g.add(is);
    let ben: THREE.Object3D | null = null, pol: THREE.Mesh | null = null;
    if (inlagt) {
      ben = sak(benform('#ffd257'), 0.03);
      g.add(ben);
      pol = new THREE.Mesh(farga(new THREE.CircleGeometry(1.25, 34).rotateX(-P / 2), '#cfeefa'), new THREE.MeshBasicMaterial({ color: '#cdeeff', transparent: true, opacity: 0.55, depthWrite: false }));
      pol.renderOrder = 1;
      g.add(pol);
    }
    vy.rot.add(g);
    const [tx, tz, tv] = plats.tryck, pil = vem === 'alla' ? tvapil() : new Visare(vem);
    vy.rot.add(pil.g);
    return { q, g, is, ben, pol, tass: new Golvtass(vy, tv, tx, y, tz), tass2: plats.stopp ? new Golvtass(vy, plats.stopp[2], plats.stopp[0], y, plats.stopp[1]) : null, tass3: id === 'kroken' ? new Golvtass(vy, 'klibb', 0, y, KROKEN + 2) : null, ram: new Golvram(vy, b, plats.mal[0], y, plats.mal[1]), pil, kant: false, vagt: 0 };
  }

  private byggProppen() {
    const { vy } = this, { mitt: [mx, my, mz], anda: [ax, ay, az], id, slag, glipa: { fore } } = this.f.propp.d;
    const falt: Falt = (x, y, z) => Math.hypot(x / 2.3, (y - 0.15) / 1.95, z / 1.45) * 1.7 - 1.7 + (brus(x * 1.1 + 3, y * 1.1, z * 1.1) - 0.5) * 0.34 + (brus(x * 3, y * 3, z * 3) - 0.5) * 0.07;
    const g = new THREE.Group(), kork = isen(isnat(falt, [[-2.8, -2.1, -1.9], [2.8, 2.5, 1.9]], 0.15), 0.06), slang = new Slang(26, 7, repfarg, 0.024), ogla = sak(ihop([pa(ring(0.17, 0.06, '#e63f52'), 0, 0, 0.16, [P / 2, 0, 0]), pa(ring(0.075, 0.05, '#a8263c'), 0, 0, 0, [0, P / 2, 0])]), 0.026);
    const knop = sak(ihop([pa(ring(0.2, 0.075, '#e63f52'), 0, 0, 0), pa(ring(0.13, 0.07, '#a8263c'), 0, 0, 0.09, [0.3, 0, 0])]), 0.026), sprick = Array.from({ length: slag }, (_, n) => new THREE.Mesh(sprickor(falt, n), malat));
    let fram = 2.4;
    while (falt(0, 0.1, fram) > 0) fram -= 0.02;
    knop.position.set(0, 0.1, fram);
    g.add(kork, knop, ...sprick);
    vy.rot.add(g, slang.g, utanSkugga(ogla));
    vy.grepp.set(id, () => ({ p: [ax, ay + 0.42, az], r: 0.1, ut: 0.34 }));
    const skuggar: THREE.Object3D[] = [];
    for (const m of [g, slang.g]) m.traverse((d) => d.castShadow && skuggar.push(d));
    return { skuggar, g, slang, ogla, sprick, tid: sprick.map(() => 9), fram, hall: paSno(vy.ring(0.95, 'klibb', 'hall', ax, ay + 0.05, az + 0.9)), skall: paSno(vy.ring(1, 'skall', 'flera', fore[0], fore[1] + 0.05, fore[2], slag)), bak: new V3(ax, ay + 0.1, az), framre: new V3(mx, my + 0.1, mz + fram), brast: this.f.propp.ut > 0, lyft: 0 };
  }

  handelse(h: Handelse) {
    this.stoppen.handelse(h);
    const { rok, vy, klumpar } = this, runt = (n: number, r: number, fart: number, s: number, liv: number, hojd = 0.15, a = 0.7) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 1); rok.puff([h.x + Math.sin(v) * r, h.y + hojd, h.z + Math.cos(v) * r], [Math.sin(v) * fart, 0.5 + slump(k, 2) * 0.7, Math.cos(v) * fart], s * (0.8 + slump(k, 3) * 0.5), liv, a, 2.1); } };
    const skarvor = (n: number, langt: number, hojd: number, s: number) => { for (let k = 0; k < n; k++) { const v = slump(k, 5) * 2 * P, l = langt * (0.4 + slump(k, 6)); klumpar.kasta([h.x, h.y + 0.3, h.z], [h.x + Math.sin(v) * l, h.y - 0.3, h.z + Math.cos(v) * l], hojd * (0.5 + slump(k, 7)), 0.5 + slump(k, 8) * 0.3, s * (0.6 + slump(k, 9) * 0.8), 0, true); } };
    if (h.typ === 'fjall:knuff') runt(4, 0.2, 1, 0.16, 0.5, -0.3);
    if (h.typ === 'fjall:stopp') runt(7, 0.35, 2, 0.24, 0.6), vy.puff(h.x, h.y + 0.3, h.z, '#ffffff', 7, 3);
    if (h.typ === 'fjall:studs') runt(10, 0.5, 2.2, 0.36, 0.9), vy.puff(h.x, h.y + 0.5, h.z, '#ffffff', 10, 4);
    if (h.typ === 'fjall:fast') runt(14, 1.3, 1.6, 0.3, 0.9, -0.4), vy.puff(h.x, h.y + 0.5, h.z, '#8dffcf', 16, 4);
    if (h.typ === 'fjall:krock') skarvor(16, 2.6, 1.5, 0.15), runt(10, 0.4, 2.8, 0.36, 0.8), vy.puff(h.x, h.y + 0.4, h.z, '#dff5ff', 18, 5);
    if (h.typ === 'fjall:kil') { const y = h.y; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) rok.puff([h.x + s * 1.3 + (slump(k, 1) - 0.5), y + 0.05, h.z + (slump(k, 2) - 0.5) * 4.6], [s * 1.2, 1.3 + slump(k, 3), 0], 0.34, 1, 0.75, 2.2); vy.puff(h.x, y + 0.2, h.z, '#ffffff', 20, 5); }
    if (h.typ === 'fjall:smalt') vy.puff(h.x, h.y + 0.6, h.z, '#ffd257', 20, 5), vy.puff(h.x, h.y + 0.4, h.z, '#cfeefa', 14, 4);
    if (h.typ === 'fjall:spricker' && h.nr) (this.propp.tid[h.nr - 1] = 0), skarvor(7, 3, 1.2, 0.11), vy.puff(h.x, h.y + 0.2, h.z + 1.6, '#dff5ff', 12, 4);
    if (h.typ === 'fjall:darrar') h.z > -100 ? runt(6, 1.7, 0.6, 0.2, 0.6, 1.2) : runt(5, 0.3, 0.5, 0.16, 0.6, 0.7);
    if (h.typ === 'fjall:klocka') { const [x, y, z] = FJALL.klockor[h.nr ?? 0], f = NORR[(h.nr ?? 0) % NORR.length]; vy.puff(x, y - 0.2, z + 0.2, f[0], 5, 2.4), vy.puff(x, y - 0.2, z + 0.2, f[1], 3, 1.8); }
  }

  /** Proppen flyger ur som korken ur en flaska, i tusen bitar. */
  private pang([x, y, z]: P3) {
    const { rok, klumpar, vy } = this;
    // De stora bitarna ligger först precis där proppen var och far utåt därifrån.
    for (let k = 0; k < 15; k++) {
      const r = 1.42 * Math.sqrt((k + 0.4) / 15), a = k * 2.4, dx = Math.cos(a) * r, v = dx * 0.6 + (slump(k, 1) - 0.5) * 0.5, l = 3 + slump(k, 2) * 8;
      klumpar.kasta([x + dx, y + 0.1 + Math.sin(a) * r * 0.9, z + 0.75 - r * 0.3], [x + Math.sin(v) * l, y - 1.55, z + 1 + Math.cos(v) * l], 1 + Math.sin(a) * 0.5 + slump(k, 5) * 2.2, 0.65 + slump(k, 6) * 0.5, 0.5 + slump(k, 7) * 0.18, 0, true, undefined, true);
    }
    for (let k = 15; k < 46; k++) {
      const v = (slump(k, 1) - 0.5) * 2.1, l = 3 + slump(k, 2) * 9.5;
      klumpar.kasta([x + (slump(k, 3) - 0.5) * 3, y + (slump(k, 4) - 0.4) * 2.6, z + 0.6], [x + Math.sin(v) * l, y - 1.55, z + 1 + Math.cos(v) * l], 1.2 + slump(k, 5) * 2.6, 0.6 + slump(k, 6) * 0.55, 0.1 + slump(k, 7) * 0.14, 0, true);
    }
    for (let k = 0; k < 26; k++) { const v = (slump(k, 8) - 0.5) * 2.2, s = 3 + slump(k, 9) * 7; rok.puff([x + (slump(k, 10) - 0.5) * 2.6, y - 0.8 + slump(k, 11) * 2, z + 0.4], [Math.sin(v) * s, 0.6 + slump(k, 12) * 2, Math.cos(v) * s], 0.55 + slump(k, 13) * 0.5, 0.9 + slump(k, 14) * 0.7, 0.8, 2.4); }
    vy.puff(x, y, z + 1, '#ffffff', 40, 9);
    vy.puff(x, y, z + 1, '#a8dcf6', 26, 7);
  }

  rita(t: number, dt: number) {
    const { vy, f } = this, { hundar } = vy.v;
    for (const b of this.block) this.ritaBlock(b, t, dt);
    this.stoppen.rita(t, dt);
    this.ritaProppen(t, dt);
    // Istapparna svänger och lyser när de klingar.
    const o = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    this.tappar.borja();
    FJALL.klockor.forEach(([x, , z], n) => {
      const s = f.klang[n], l = 1.22 - n * 0.11, sving = Math.exp(-s * 1.5) * Math.sin(s * 12) * 0.3 + Math.sin(t * 0.8 + n) * 0.012, lyser = Math.exp(-s * 1.7), nyans = new THREE.Color(NORR[n % NORR.length][n % 2]);
      o.compose(new V3(x, HOJD.R2 + 2.78 + (n > 4 ? -0.1 : 0), z), q.setFromEuler(e.set(sving, n * 1.7, sving * 0.7)), new V3(1 - n * 0.06, l, 1 - n * 0.06));
      this.tappar.lagg(z, o);
      c.set('#ffffff').lerp(nyans, 0.35 + lyser * 0.4).multiplyScalar(1 + lyser * 1.1).toArray(this.tappfarg.array as Float32Array, n * 3);
    });
    this.tappfarg.needsUpdate = true;
    this.tappar.klar();
    // Elden sprakar till ibland.
    const [ex, ey, ez] = ELDEN, nara = hundar.some((h) => Math.abs(h.z - ez) < 22);
    if (!nara) return;
    this.gnistor -= dt;
    if (this.gnistor < 0) {
      this.gnistor = 0.35 + slump(Math.floor(t * 10)) * 0.9;
      const s = slump(Math.floor(t * 10), 2) - 0.5;
      vy.kasta(ex + s * 0.3, ey + 0.7, ez + 0.2, s * 1.6, 2.6 + s, 0.4, '#ffb347', 0.05);
      this.rok.puff([ex + s * 0.3, ey + 1.5, ez], [s * 0.3 + 0.15, 0.9, 0], 0.22, 2.2, 0.22, 2.6);
      this.rok.puff([ex - 1.5, ey + 0.5, ez + 0.1], [0.05, 0.35, 0], 0.08, 1.6, 0.4, 2.4);
    }
  }

  private ritaBlock(b: Blockvy, t: number, dt: number) {
    const { q, g, is } = b, { d } = q, { vy } = this, a = vy.andel, x = mot(q.forr.x, q.x, a), z = mot(q.forr.z, q.z, a), f = mot(q.forr.f, q.f, a), { hundar } = vy.v;
    g.visible = d.z < Narflock.fram + 4 && d.z > Narflock.bak;
    const langt = b.tass3 ? 13 : 3, har = g.visible && !vy.film && !q.klar && hundar.some((h) => h.z > d.z - langt && h.z < d.z + 12 && Math.abs(h.y - d.y) < 1.4), plats = PLATSER[d.id], horn = !!b.tass3 && !q.ror && Math.abs(q.x) < 0.3, hemma = !q.ror && Math.hypot(q.x - d.x, q.z - d.z) < 0.2, pa_ = (p: readonly [number, number, ...unknown[]] | undefined, r = 1.15) => !p || hundar.some((h) => Math.hypot(h.x - p[0], h.z - p[1]) < r);
    // Pilen kommer när det går att knuffa: när vännen är på sin plats, eller när snön framför är borta.
    const tapp = this.f.isen.tapp(q), hogar = this.f.isen.hogarna(q), fritt = tapp ? tapp.star || (tapp.lage === 'hanger' && pa_(tapp.d.ring, 2.2)) : b.tass3 ? !hogar.some((h) => h.stoppar && !h.d.drev) : pa_(plats.stopp) && !hogar.some((h) => h.stoppar && (h.d.x - q.x) * (d.mal.x - q.x) > 0);
    b.ram.rita(t, dt, har && !horn);
    b.tass.rita(t, dt, har && hemma);
    b.tass2?.rita(t, dt, har && (b.tass3 ? horn && q.z > KROKEN - 1 : true));
    if (b.tass3) b.tass3.m.position.z = q.z + 2;
    b.tass3?.rita(t, dt, har && horn);
    // I hörnet ligger pilen på blockets närmaste kant, så att den lilla syns framför det.
    const visa = har && (horn ? pa_([0, q.z + 2], 1.4) && hundar.some((h) => h.z < q.z - 1.4 && Math.abs(h.x) < 2.4) : hemma && pa_(plats.tryck, 1.4) && fritt);
    // Den som bleknar bort ligger kvar där den var. Blocket kan ha börjat glida.
    if (visa) b.kant = horn;
    b.pil.g.position.set(x, d.y + d.h + (b.kant ? 0.3 : 0.95), z + (b.kant ? 0.75 : 0.1));
    b.pil.rita(t, dt, visa, b.kant ? 0 : plats.hall);
    if (!g.visible) return;
    // Det skakar till när det stannar, och buktar när det trycks mot vallen.
    const s = q.skak, dar = Math.sin(t * 46) * 0.03 * s, ner = d.blir === 'kil' ? mjukt(f) * (d.h - 0.06) : 0;
    g.position.set(x + q.bukt[0] + dar, d.y - ner, z + q.bukt[1]);
    is.rotation.set(d.blir === 'kil' && f > 0 && f < 1 ? Math.sin(f * P) * 0.12 : 0, 0, dar * 0.7);
    is.scale.set(1 + s * 0.035, 1 - s * 0.05, 1 + s * 0.035);
    if (q.ror) {
      b.vagt += Math.hypot(q.vx, q.vz) * dt;
      if (b.vagt > 0.42) {
        b.vagt = 0;
        const l = Math.hypot(q.vx, q.vz), [dx, dz] = [q.vx / l, q.vz / l], k = slump(Math.floor(t * 60)) - 0.5;
        for (const sida of [-1, 1]) this.rok.puff([x - dx * d.b * 0.5 + dz * sida * d.b * 0.42, d.y + 0.08, z - dz * d.b * 0.5 + dx * sida * d.b * 0.42], [-dx * 0.8 + dz * sida, 0.55 + k * 0.4, -dz * 0.8 + dx * sida], 0.2, 0.6, 0.6, 2.2);
      }
    }
    if (!b.ben || !b.pol) return;
    // Isen smälter ner till en pöl och benet blir fritt.
    const kvar = 1 - mjukt(f), borta = f >= 1;
    is.visible = !borta;
    is.scale.set((1 + f * 0.12) * (1 + s * 0.035), Math.max(0.05, kvar * 0.93 + 0.07), (1 + f * 0.12) * (1 + s * 0.035));
    b.ben.visible = !vy.v.finns('ben', 1);
    b.ben.scale.setScalar(2.3 + 0.3 * f);
    b.ben.position.y = mot(0.74, 0.8 + Math.sin(t * 1.6) * 0.15, mjukt(f * 1.4 - 0.4));
    const varv = 2 * P;
    b.ben.rotation.set(0, mot(0.35, (t * 1.6) % varv, mjukt(f * 1.4 - 0.4)), 0.3 * (1 - mjukt(f * 2)));
    b.pol.visible = f > 0.02;
    b.pol.position.y = 0.035;
    b.pol.scale.setScalar(mjukt(f * 1.2) * (1 + Math.sin(t * 2) * 0.01));
    if (q.klar && f < 1 && slump(Math.floor(t * 22)) > 0.72) this.rok.puff([x + (slump(Math.floor(t * 50)) - 0.5) * 1.4, d.y + 0.7 * kvar + 0.2, z + 0.3], [0, 1.1, 0], 0.2, 1.1, 0.5, 2.4);
  }

  private ritaProppen(t: number, dt: number) {
    const { vy } = this, p = this.f.propp, q = this.propp, { mitt: [mx, my, mz], anda: [ax, ay, az] } = p.d, [i, j] = [vy.v.med('skall'), vy.v.med('klibb')], liten = vy.v.hundar[i], stor = vy.v.hundar[j], haller = stor.fast === p.d.id;
    if (p.ut && !q.brast) (q.brast = true), this.pang([mx, my, mz]);
    const syns = mz < Narflock.fram + 8 && mz > Narflock.bak;
    q.g.visible = syns && !p.ut;
    q.slang.g.visible = q.ogla.visible = syns;
    // På håll, nerifrån isväggen, syns ingen skugga härifrån.
    for (const m of q.skuggar) m.castShadow = vy.v.hundar.some((h) => h.z < -76);
    const har = syns && !vy.film && !p.ut && Math.abs(stor.y - ay) < 1.4;
    q.hall.rita(t, dt, { visa: har && stor.z < -78, nara: Math.hypot(stor.x - ax, stor.z - az) < 1.6, haller });
    q.skall.rita(t, dt, { visa: har && liten.z < -78, nara: p.inne > 0 || (p.spant > 0.55 && Math.hypot(liten.x - p.d.glipa.fore[0], liten.z - p.d.glipa.fore[2]) < 1.5), fyllt: p.slag });
    if (!syns) return;
    const dar = Math.sin(t * 58) * 0.06 * p.skak, ut = p.spant * 0.1 + p.slag * 0.05;
    // När den stora drar lyfter proppen på ena sidan, och där blir det en glipa. Den lilla som gräver där inne får den att skaka.
    const lyft = mjukt(p.glipa);
    q.g.position.set(mx + dar - lyft * 0.12, my + lyft * 0.17, mz + ut);
    q.g.rotation.set(p.spant * 0.03, 0, dar * 0.4 + lyft * 0.15);
    q.sprick.forEach((m, n) => {
      q.tid[n] += dt;
      const andel = n < p.slag ? klam(q.tid[n] / 0.22) : 0, antal = (m.geometry.index ?? m.geometry.attributes.position).count;
      m.visible = andel > 0;
      m.geometry.setDrawRange(0, Math.ceil((antal * andel) / 3) * 3);
    });
    // Repet: löst på snön, eller spänt mellan svansen och proppen. Efteråt ligger det kvar där det föll.
    q.lyft += ((haller ? 1 : 0) - q.lyft) * Math.min(1, dt * 12);
    const golv = ay + R_REP, fall = p.ut ? klam(p.ut / 0.7) : 0, A = q.framre, B = q.bak, n = q.slang.n;
    if (!p.ut) A.set(mx + dar, my + 0.1, mz + ut + q.fram + 0.05), B.set(ax, mot(golv, ay + 0.42, q.lyft), az);
    else A.lerp(new V3(mx + 1.5, golv, mz + 5.2), Math.min(1, dt * 5)), B.lerp(new V3(ax - 0.7, golv, az + 2.6), Math.min(1, dt * 5));
    const slak = p.ut ? fall : 1 - p.spant;
    q.slang.satt(Array.from({ length: n }, (_, k) => {
      const u = k / (n - 1), v = new V3().lerpVectors(A, B, u);
      v.y = Math.max(golv, v.y - 4 * u * (1 - u) * 1.5 * slak + (p.spant > 0.5 && !p.ut ? Math.sin(t * 70 + k) * 0.012 * p.skak : 0));
      v.x += Math.sin(u * 9 + (p.ut ? 1 : 0)) * 0.42 * slak * (1 - u * 0.3) * mjukt(u * 4) * mjukt((1 - u) * 4);
      return v;
    }), (k) => R_REP * (0.94 + 0.1 * Math.abs(Math.sin(k * 1.7))));
    q.ogla.position.copy(B);
    q.ogla.rotation.x = -0.9 * q.lyft;
  }
}
