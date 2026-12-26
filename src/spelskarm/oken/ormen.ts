import * as THREE from 'three';
import type { Ton } from '../../regler/oken/ormen';
import { INST } from '../../installningar';
import { kurva } from '../../regler/fjallvagar';
import { OKEN } from '../../varldar/oknen';
import { boll, cyl, farga, glsl, hud, kantad, kontur, pa, piller, prick, ring, ror, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { baggen } from './bollen';
import { blanda, darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, varmt } from './farg';
import { mjukdjur, P, tecken, tona, type G, type V3 } from './form';
import { skarm } from './stilla';
import { snitt } from '../kontor/snitt';
import { Taktring } from './taktring';

/** Den sömniga ormen: hon ligger i en korg stor som ett hus, reser sig ett stycke för varje vers och blir till sist en trappa. Skalbaggen hoppar från ton till ton på hennes mage. */
const { sin, cos, abs, sqrt, exp } = Math, D = OKEN.orm, [KX, KZ] = D.korg, N = INST.oken.orm;
const HY = { ljus: '#b295ec', mellan: '#9270d8', mork: '#6746b0', mage: '#fff1cf', rosa: '#ffb0c4' };
/** Så långt isär sitter tonerna på magen, och så högt upp börjar de. */
const TONSTEG = 1.08, FORSTA = 1.5;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- Kroppen ----------
const skinn = varmt('okenorm', `
float os=vL.x,oa=vL.y,on=n3(vec3(os*1.7,oa*2.2,1.))-.5;
vec3 oh=mix(${glsl(HY.ljus)},${glsl(HY.mellan)},smoothstep(.5,1.7,oa+on*.6));
float ord=abs(fract(os/2.4)-.5)*2.,od=oa-(1.12-1.3*ord)+on*.14,sd=length(vec2((fract(os/2.4+.5)-.5)*2.4,(oa-1.32)*.85));
oh=mix(oh,${glsl('#d9c8ff')},1.-smoothstep(.17,.21,sd+on*.05));
oh=mix(oh,${glsl(HY.rosa)},1.-smoothstep(-.03,.03,od));
oh=mix(oh,${glsl(F.guld)},1.-smoothstep(.05,.1,abs(od-.04)));
vec3 om=mix(${glsl(HY.mage)},${glsl('#efcf92')},smoothstep(.34,.5,abs(fract(os/.5)-.5)+on*.05));
oh=mix(oh,om,smoothstep(1.98,2.04,oa+on*.1));
oh=mix(oh,${glsl(HY.mork)},(1.-smoothstep(.03,.075,abs(oa+on*.1-2.)))*.85);
diffuseColor.rgb=oh;
glod=oh*smoothstep(1.9,2.1,oa)*.2;`, { huvud: 'varying vec2 vL;', horn: ['attribute vec2 lang;varying vec2 vL;\n', 'vL=lang;\n'] });
{
  // Färgen följer med kroppen när den rör sig, i stället för att ligga kvar i rummet.
  const fore = skinn.onBeforeCompile;
  skinn.onBeforeCompile = (s, r) => { fore.call(skinn, s, r); s.vertexShader = s.vertexShader.replace('vQ=position;', 'vQ=vec3(lang.x,cos(lang.y)*.8,sin(lang.y)*.8);'); };
}
/** Ett rör som läggs om i varje bild. Varje ring vet åt vilket håll ryggen är, så att magen alltid är där den ska. */
class Kropp {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private normal: Float32Array;
  constructor(readonly n: number, private m: number, langd: number) {
    const lang = new Float32Array(n * m * 2), index: number[] = [];
    this.lage = new Float32Array(n * m * 3);
    this.normal = new Float32Array(n * m * 3);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      lang[(i * m + j) * 2] = (i / (n - 1)) * langd;
      lang[(i * m + j) * 2 + 1] = abs((j / m) * 2 - 1) * P;
      const j1 = (j + 1) % m;
      if (i < n - 1) index.push(i * m + j, i * m + j1, (i + 1) * m + j, (i + 1) * m + j, i * m + j1, (i + 1) * m + j1);
    }
    const nr = new THREE.BufferAttribute(this.normal, 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('lang', new THREE.BufferAttribute(lang, 2)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * m * 3).fill(1), 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, skinn), linje = new THREE.Mesh(this.geo, kontur(0.055));
    kropp.castShadow = kropp.receiveShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  satt(mitt: THREE.Vector3[], rygg: THREE.Vector3[], bred: Float32Array, tjock: Float32Array) {
    const { n, m, lage, normal } = this, fram = v3(), a = v3(), b = v3();
    for (let i = 0, q = 0; i < n; i++) {
      fram.subVectors(mitt[Math.min(n - 1, i + 1)], mitt[Math.max(0, i - 1)]).normalize();
      a.copy(rygg[i]).addScaledVector(fram, -rygg[i].dot(fram)).normalize();
      b.crossVectors(fram, a);
      const p = mitt[i], rx = bred[i], ry = tjock[i];
      for (let j = 0; j < m; j++, q += 3) {
        const v = (j / m) * 2 * P - P, c = cos(v), s = sin(v), nx = a.x * c / ry + b.x * s / rx, ny = a.y * c / ry + b.y * s / rx, nz = a.z * c / ry + b.z * s / rx, l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
        normal[q] = nx / l; normal[q + 1] = ny / l; normal[q + 2] = nz / l;
        lage[q] = p.x + a.x * c * ry + b.x * s * rx; lage[q + 1] = p.y + a.y * c * ry + b.y * s * rx; lage[q + 2] = p.z + a.z * c * ry + b.z * s * rx;
      }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
/** Trappan som kroppen till sist lägger sig i, som punkter med lika långt mellan sig från huvudet till svansen. `f` är var på hundarnas väg punkten är, och den gungar som reglerna säger. */
function trappan(n: number, rad: (s: number, langd: number) => number) {
  // Från huvudet uppe vid hyllan, ner längs muren och ut på vägen som hundarna går. Sist spetsen, nere i sanden.
  const fram: V3[] = [[5.1, 11.5, KZ - 5.5], [4.9, 10.2, KZ - 5.65], [4.1, 9.35, KZ - 5.7], [2.9, 9.1, KZ - 5.7], [1.6, 9.08, KZ - 5.6]], grov: { p: THREE.Vector3; f: number }[] = [];
  for (let k = 0; k < 40; k++) grov.push({ p: v3(...kurva([...fram, kurva(D.vag, 0.955)], k / 40)), f: 1 });
  for (let k = 0; k <= 260; k++) { const f = 0.955 * (1 - k / 260); grov.push({ p: v3(...kurva(D.vag, f)), f }); }
  grov.push({ p: v3(-6.75, -0.12, -306.9), f: 0 }, { p: v3(-7.1, -0.4, -306.1), f: 0 });
  const langs = [0];
  for (let k = 1; k < grov.length; k++) langs.push(langs[k - 1] + grov[k].p.distanceTo(grov[k - 1].p));
  const langd = langs.at(-1)!, p: THREE.Vector3[] = [], f: number[] = [], upp: THREE.Vector3[] = [];
  for (let i = 0, k = 1; i < n; i++) {
    const s = (i / (n - 1)) * langd;
    while (k < grov.length - 1 && langs[k] < s) k++;
    const u = klam((s - langs[k - 1]) / (langs[k] - langs[k - 1] || 1));
    p.push(grov[k - 1].p.clone().lerp(grov[k].p, u));
    f.push(grov[k - 1].f + (grov[k].f - grov[k - 1].f) * u);
  }
  // Hundarna går på ryggen, så mitten av kroppen ligger en radie längre ner.
  const ut = p.map((q, i) => {
    const t = p[Math.min(n - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), u = v3(0, 1, 0).addScaledVector(t, -t.y).normalize(), s = (i / (n - 1)) * langd;
    // Halsen reser sig, och då är ryggen bakåt i stället.
    const res = 1 - mjuk(klam((s - 0.6) / 2.4));
    upp.push(u.clone().lerp(v3(0.2, 0.1, -1), res).normalize());
    return q.clone().addScaledVector(u, -rad(s, langd) * (1 - res));
  });
  return { p: ut, f, upp, langd };
}

// ---------- Huvudet ----------
function huvudet(s: Samling) {
  const g = new THREE.Group(), glad = (q: G, t = 1) => kantad(q, t);
  const skalle = s.sak([
    mjukdjur([[[0, 0.1, -0.28], [0, 0.12, 0.12], 0.9, 0.88, 0.22], [[0, 0, 0.55], [0, -0.03, 0.92], 0.5, 0.44, 0.24], [[0.36, -0.02, 0.5], [0.3, -0.06, 0.84], 0.46, 0.43, 0.2], [[0.47, 0.6, 0.4], [0.47, 0.62, 0.26], 0.32, 0.32, 0.16]], 0.125,
      (x, y, z) => (y < -0.2 && z > -0.1 ? HY.mage : y > 0.55 && abs(x) < 0.4 - abs(z + 0.25) * 0.62 ? HY.rosa : y > 0.55 && abs(x) < 0.52 - abs(z + 0.25) * 0.62 ? F.guld : y > 0.34 ? HY.ljus : HY.mellan)),
    ...[-1, 1].flatMap((x) => [
      glad(pa(boll(0.36, '#fffdf4', 18), x * 0.5, 0.74, 0.55, [0, x * 0.2, 0], [0.95, 1.08, 0.9]), 0.8), glad(pa(boll(0.245, '#f6b73a', 14), x * 0.525, 0.72, 0.68, [0, x * 0.2, 0], [0.92, 1.05, 0.82]), 0), glad(pa(boll(0.19, '#20131b', 14), x * 0.53, 0.71, 0.78, [0, x * 0.2, 0], [0.86, 1.12, 0.7]), 0),
      glad(pa(boll(0.062, '#fffdf4', 8), x * 0.53 - 0.07, 0.82, 0.9), 0), glad(pa(boll(0.032, '#fffdf4', 6), x * 0.53 + 0.07, 0.65, 0.91), 0),
      glad(prick(v3(x * 0.2, 0.2, 1.33), v3(x * 0.35, 0.45, 1).normalize(), 0.055, HY.mork), 0), glad(prick(v3(x * 0.78, 0.12, 0.74), v3(x, 0.15, 0.6).normalize(), 0.17, '#ff93ad'), 0),
    ]),
    // Diademet, med en rubin mitt i pannan.
    glad(ror([[-0.86, 0.42, -0.1], [-0.6, 0.86, -0.02], [0, 1.03, 0.16], [0.6, 0.86, -0.02], [0.86, 0.42, -0.1]], 0.065, F.guld, 26, 8), 0.7), glad(pa(cyl(0.2, 0.2, 0.1, F.guld, 16), 0, 1.03, 0.27, [P / 2 - 0.55, 0, 0]), 0.7), glad(pa(boll(0.14, F.rod, 12), 0, 1.07, 0.32, [0, 0, 0], [1, 1, 0.7]), 0.6),
  ]);
  g.add(skalle);
  const kake = s.sak([
    mjukdjur([[[0, -0.18, 0], [0, -0.2, 0.6], 0.46, 0.4, 0.2], [[0.26, -0.18, 0.42], [0.2, -0.2, 0.72], 0.4, 0.34, 0.2]], 0.125, (_x, y) => (y > -0.12 ? '#b8405a' : HY.mage)),
    glad(pa(boll(0.3, '#ff8c9f', 12), 0, 0.09, 0.5, [0, 0, 0], [0.95, 0.42, 1.35]), 0.3),
  ]);
  kake.position.set(0, -0.16, 0);
  g.add(kake);
  const lock = [-1, 1].map((x) => {
    const l = s.sak([glad(farga(new THREE.SphereGeometry(0.405, 20, 8, 0, P * 2, 0, P / 2).scale(0.96, 1.08, 0.93), HY.mellan), 0.7), glad(ror([[-0.37, 0, 0.13], [-0.2, 0, 0.35], [0, 0, 0.4], [0.2, 0, 0.35], [0.37, 0, 0.13]], 0.032, HY.mork, 14, 6), 0)]);
    l.rotation.order = 'YXZ';
    l.position.set(x * 0.5, 0.75, 0.53);
    g.add(l);
    return l;
  });
  const tunga = s.sak([glad(ror([[0, 0, 0], [0, -0.02, 0.3], [0, 0.04, 0.5]], 0.05, F.korall, 8, 6), 0.6), ...[-1, 1].map((x) => glad(ror([[0, 0.03, 0.48], [x * 0.07, 0.08, 0.62], [x * 0.17, 0.08, 0.72]], 0.038, F.korall, 7, 6), 0.6))]);
  tunga.position.set(0, -0.2, 1.12);
  g.add(tunga);
  return { g, kake, lock, tunga };
}

// ---------- Korgen, snäckan och strängen ----------
/** Korgen är flätad och har en låg kant framtill, som i en hundkorg. Där sticker huvudet ut när hon sover, och där går trappan ner. */
function korgen(): G[] {
  const ut: G[] = [], R = (y: number) => 4.42 - 0.5 * Math.pow(abs(y / 2.6 - 0.66) / 0.66, 2.4), n = 96;
  for (let i = 0; i < 9; i++) {
    const y = 0.15 + i * 0.29, r = 0.165, g = new THREE.TorusGeometry(R(y), r, 6, n).rotateX(P / 2), p = g.attributes.position, malad = i === 5 || i === 6;
    for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getX(k), p.getZ(k)), l = Math.hypot(p.getX(k), p.getZ(k)), q = (l + 0.075 * (sin(a * 16 + i * P) > 0 ? 1 : -1) * Math.min(1, abs(sin(a * 16)) * 1.8)) / l; p.setXYZ(k, p.getX(k) * q, p.getY(k) + y, p.getZ(k) * q); }
    g.computeVertexNormals();
    ut.push(kantad(farga(g, (x, _y, z) => { const u = Math.floor((Math.atan2(x, z) / (P * 2)) * 32 + i * 0.5 + 64) % 2; return malad ? (u ? F.korall : '#fff0d0') : u ? '#dba45c' : '#edc27e'; }), 0.7));
  }
  for (let i = 0; i < 32; i++) { const a = ((i + 0.25) / 32) * P * 2; ut.push(kantad(pa(ror([[0, 0, R(0) + 0.13], [0, 1.2, R(1.2) + 0.16], [0, 2.6, R(2.6) + 0.1]], 0.075, '#b87a3e', 6, 5), 0, 0, 0, [0, a, 0]), 0.45)); }
  ut.push(kantad(pa(farga(new THREE.TorusGeometry(R(2.6), 0.25, 8, n), '#c98a48'), 0, 2.68, 0, [P / 2, 0, 0])));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * P * 2; ut.push(kantad(pa(farga(new THREE.TorusGeometry(0.27, 0.06, 5, 10), i % 5 ? '#e6b878' : F.turkos), sin(a) * R(2.6), 2.68, cos(a) * R(2.6), [0, a + P / 2 + 0.5, 0]), 0.4)); }
  // Insidan och botten, med en mjuk kudde.
  ut.push(kantad(farga(new THREE.LatheGeometry([[0.01, 0.35], [3.5, 0.4], [3.95, 0.7], [4.12, 1.6], [3.98, 2.6]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48), tona('#7b4a2c', '#b07a44', 0.4, 2.6)), 0), kantad(svarv([[0.01, 0.3], [3.4, 0.35], [3.75, 0.62], [3.3, 0.9], [0.01, 0.8]], (x, _y, z) => (Math.floor((Math.atan2(x, z) / (P * 2)) * 12 + 12) % 2 ? '#d85f6f' : '#f08a86'), 36), 0.5));
  for (const g of ut) {
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { let da = Math.atan2(p.getX(k), p.getZ(k)) + 0.42; if (da > P) da -= P * 2; if (p.getY(k) > 0.95 || Math.hypot(p.getX(k), p.getZ(k)) > 3.6) p.setY(k, p.getY(k) * (1 - 0.54 * mjuk(klam((1.5 - abs(da)) / 0.75)))); }
  }
  // Handtagen på sidorna.
  for (const x of [-1, 1]) ut.push(kantad(ror([[x * 4.3, 2.3, -1.5], [x * 4.95, 3.1, -1.35], [x * 5.05, 3.3, -0.7], [x * 4.95, 3.1, -0.05], [x * 4.3, 2.3, 0.1]], 0.15, '#c98a48', 22, 8)));
  return ut;
}
/** Locket som är lutat mot muren. */
function locket(): G[] {
  const ut: G[] = [];
  for (let i = 0; i < 9; i++) { const R = 0.62 + i * 0.44; ut.push(kantad(pa(farga(new THREE.TorusGeometry(R, 0.24, 6, 26 + i * 5), (x, y) => { const u = Math.floor((Math.atan2(x, y) / (P * 2)) * (10 + i * 3) + i * 0.5 + 64) % 2; return i === 5 || i === 6 ? (u ? F.turkos : '#fff0d0') : u ? '#dba45c' : '#edc27e'; }), 0, 0, 0.62 - i * 0.075), 0.6)); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * P * 2; ut.push(kantad(ror([[sin(a) * 0.5, cos(a) * 0.5, 0.88], [sin(a) * 2.4, cos(a) * 2.4, 0.58], [sin(a) * 4.25, cos(a) * 4.25, 0.2]], 0.07, '#b87a3e', 7, 5), 0.45)); }
  ut.push(kantad(pa(boll(0.46, F.guld, 16), 0, 0, 1.0, [0, 0, 0], [1, 1, 0.8])), kantad(pa(cyl(4.3, 4.3, 0.12, '#b07a44', 40), 0, 0, 0.05, [P / 2, 0, 0]), 0.6));
  return ut;
}
/** En stor snäcka att skälla i. Öppningen är vänd mot +z. */
function snackan(): G[] {
  const rader: V3[][] = [], n = 46, varv = 2.35;
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = exp((t - 1) * 2.5), a = (t - 1) * varv * P * 2, R = 0.56 * k, r = 0.47 * k * (1 + 0.35 * mjuk((t - 0.93) / 0.07)), fram = mjuk((t - 0.9) / 0.1) * 0.3, my = -cos(a) * R, mz = sin(a) * R + fram, ny = -cos(a), nz = sin(a), ax = -0.62 * (1 - k);
    rader.push(Array.from({ length: 18 }, (_, j): V3 => { const v = (j / 18) * P * 2, u = 1 + 0.045 * (j % 2); return [ax + cos(v) * r * u, my + ny * sin(v) * r * u, mz + nz * sin(v) * r * u]; }));
  }
  const inne: V3[][] = [0, 1, 2].map((q) => rader[n].map(([x, y, z]): V3 => { const c = [rader[n].reduce((a, b) => a + b[0], 0) / 18, rader[n].reduce((a, b) => a + b[1], 0) / 18]; const k = [0.9, 0.7, 0.05][q]; return [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k, z - [0.0, 0.22, 0.4][q]]; }));
  const skal = farga(hud(rader, true, false), (x, y, z) => (sin(Math.atan2(z, -y) * 7 + x * 6) > 0.45 ? '#f58f86' : '#ffe9d2')), gap = farga(hud([rader[n], ...inne], true, false), (_x, _y, z) => (z > 0.24 ? '#ffe0d2' : z > 0.02 ? '#ffa49c' : '#c9566f'));
  return [kantad(skal.translate(0, 1.16, 0)), kantad(gap.translate(0, 1.16, 0), 0.4), kantad(svarv([[0.01, 0], [0.7, 0], [0.74, 0.12], [0.62, 0.2], [0.01, 0.2]], '#eebf8a', 22))];
}
/** Instrumentet med en enda sträng: en kalebass med böjd hals. Strängen ritas för sig, så att den kan darra. */
const strangspelet = (): G[] => [
  kantad(svarv([[0.01, 0], [0.42, 0], [0.7, 0.18], [0.76, 0.46], [0.6, 0.78], [0.36, 0.96], [0.3, 1.1], [0.01, 1.1]], (_x, y) => (y > 0.36 && y < 0.5 ? F.guld : y > 0.86 ? F.lapis : '#e79a3f'), 26)),
  kantad(ror([[0, 0.9, -0.05], [0, 1.9, -0.16], [0, 2.65, -0.02], [0, 3.02, 0.42], [0, 2.94, 0.78]], 0.13, '#8a5530', 24, 9)), ...[1.45, 2.05].map((y) => kantad(pa(cyl(0.17, 0.17, 0.12, F.guld, 14), 0, y, -0.14), 0.6)), kantad(pa(boll(0.17, F.guld, 12), 0, 2.94, 0.8), 0.8),
  kantad(pa(cyl(0.05, 0.05, 0.5, '#8a5530', 8), 0.0, 2.55, 0.02, [0, 0, P / 2]), 0.6), ...[-1, 1].map((x) => kantad(pa(boll(0.09, F.korall, 8), x * 0.27, 2.55, 0.02), 0.6)), kantad(pa(boll(0.12, F.guld, 10), 0, 0.42, 0.74), 0.7),
];
/** En ton i form av en knapp: den som ska trycka ser sin färg, och båda färgerna betyder båda. */
function tonknapp(vem: Ton, tand: boolean): G[] {
  const f = vem === 'gul' ? VEMFARG.klibb : VEMFARG.skall, h = vem === 'bla' ? VEMFARG.skall : VEMFARG.klibb, blek = (q: string) => (tand ? q : `#${new THREE.Color(q).lerp(new THREE.Color('#fff4dc'), 0.36).getHexString()}`);
  const halva = (start: number, farg: string) => kantad(farga(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 14, 1, false, start, P).rotateX(P / 2), blek(farg)), 0);
  return [halva(P, f), halva(0, h), kantad(ring(0.46, tand ? 0.095 : 0.07, tand ? F.guld : '#fffaf0', P * 2, [7, 30]), 0.8), kantad(pa(tecken.tass('#fffaf0'), 0, 0, 0.07, [0, 0, 0], [1, 1, 1]), 0)];
}
/** En liten not som flyger. */
const noten = (f: string): G[] => [kantad(pa(boll(0.17, f, 10), -0.05, 0, 0, [0, 0, 0.35], [1.15, 0.85, 0.7]), 0.8), kantad(pa(piller(0.035, 0.42, f), 0.1, 0.26, 0), 0.6), kantad(ror([[0.1, 0.5, 0], [0.24, 0.42, 0], [0.27, 0.27, 0]], 0.045, f, 7, 6), 0.6)];

export function ormen(s: Scen): Del {
  const { vy, o, liten, stor } = s, q = o.orm, H = vy.v.hundar, saker = new Samling(0.05);
  skarm(vy, KZ, 10, korgen().map((g) => pa(g, KX, 0, KZ)), 0.05, snitt('', 'ormkorg'));
  skarm(vy, KZ - 5.6, 3, locket().map((g) => pa(g, 9.4, 4.32, KZ - 6.1, [-0.13, 0, 0.3])), 0.05, snitt('', 'ormlock'));
  s.fast.sten.lagg(pa(cyl(1.0, 1.1, 0.06, '#f0cb98', 24), 0, 0, 0), D.strang[0], 0, D.strang[1]);

  // Kroppen: 0 är huvudet, och svansen är sist.
  const AN = 158, rad = (l: number, langd: number) => { const k = klam((l - (langd - 17)) / 17); return (0.62 + 0.24 * mjuk(l / 2.6)) * (1 - 0.93 * Math.pow(k, 1.7)); };
  const tr = trappan(AN, rad), ds = tr.langd / (AN - 1), kropp = new Kropp(AN, 18, tr.langd);
  vy.rot.add(kropp.g);
  vy.bitar.push({ g: kropp.g, z: KZ - 2, d: 12 });
  const mitt = Array.from({ length: AN }, () => v3()), rygg = Array.from({ length: AN }, () => v3(0, 1, 0)), bred = new Float32Array(AN), tjock = new Float32Array(AN);
  const huv = huvudet(saker), bag = baggen(saker), bubbla = saker.sak(kantad(boll(0.4, '#dff4ff', 16), 0.6)), not = [saker.sak(noten(VEMFARG.skall)), saker.sak(noten(VEMFARG.klibb))], sang = Array.from({ length: 5 }, (_, i) => saker.sak(noten([HY.rosa, '#fff3c4', '#c9b2ff', '#bdf0e6', HY.rosa][i])));
  vy.rot.add(huv.g, bag.g, bubbla, ...not, ...sang);
  const snacka = saker.lagg(vy, snackan(), D.liten[0], 0, D.liten[1] - 1.78);
  saker.lagg(vy, strangspelet(), D.strang[0], 0, D.strang[1]);
  snacka.rotation.y = -0.55;
  // Strängen är två halvor som böjer sig på mitten.
  const STR = [0.44, 2.9], SZ = D.strang[1] + 0.78, halvor = [saker.sak(kantad(piller(0.035, (STR[1] - STR[0]) / 2 + 0.04, '#fff6dc').translate(0, (STR[1] - STR[0]) / 4, 0), 0.6)), saker.sak(kantad(piller(0.035, (STR[1] - STR[0]) / 2 + 0.04, '#fff6dc').translate(0, -(STR[1] - STR[0]) / 4, 0), 0.6))];
  halvor[0].position.set(D.strang[0], STR[0], SZ);
  halvor[1].position.set(D.strang[0], STR[1], SZ);
  vy.rot.add(...halvor);
  vy.grepp.set('strangen', () => ({ p: [D.strang[0], 1.12, SZ], r: 0.05, ut: 0.05 }));
  // Tonerna: åtta platser, och på varje plats en knapp för varje sort, släckt och tänd.
  const SORT: Ton[] = ['bla', 'gul', 'bada'], toner = Array.from({ length: 8 }, () => { const g = new THREE.Group(), k = SORT.map((v) => [saker.sak(tonknapp(v, false)), saker.sak(tonknapp(v, true))]); k.flat().forEach((b) => g.add(b)); vy.rot.add(g); return { g, k, stor: 0, fart: 0, sedan: 9, tand: false }; });
  // Det lilla runt korgen ritas först när man är så nära att det inte är helt i diset.
  saker.bygg(vy, KZ - 4, 10);
  const takt = SORT.map((v) => [0, 1].map(() => { const r = new Taktring(0.6, v === 'bla' ? 'skall' : v === 'gul' ? 'klibb' : 'alla'), g = new THREE.Group(); r.g.rotation.x = P / 2; g.add(r.g); vy.rot.add(g); return { r, g }; }));
  const mark = ([[liten, D.liten, 'skall'], [stor, D.stor, 'klibb']] as const).map(([i, [x, z], vem]) => { const r = new Taktring(1.05, vem); vy.lagg(r.g, x, 0.07, z); return { i, r, tass: new Tassplats(vy, vem, x, 0.03, z), vem }; });
  const pilar = [new Visare('skall'), new Visare('klibb')];
  vy.rot.add(...pilar.map((p) => p.g));
  pilar.forEach((p, n) => p.g.position.set(D.vag[0][0] + (n ? 0.62 : -0.62), 2.3, D.vag[0][2] - 0.5));

  let vaken = 0, L = 6.1, kl = q.uppe && q.tid > 5 ? 1.7 : 0, gap = 0, huva = 0, blund = [1, 1], tunga = 0, strang = 9, skall = 9, falsk = 9, svar = 9, klar = false;
  const sikt = v3(0, -0.1, 1), upp = v3(0, 1, 0), mal = v3(), mal2 = v3(), X = v3(), M = new THREE.Matrix4(), flyg = [{ t: 9, k: 0 }, { t: 9, k: 0 }], bagpos = v3(2.3, 2.1, KZ + 4.0), topplut = v3();
  /** Punkten på magen, `h` meter upp från korgen. */
  const pamagen = (h: number, ut: number, p: THREE.Vector3, n?: THREE.Vector3) => { const u = klam((L - h) / ds, 0, AN - 2), i = Math.floor(u), f = u - i; p.copy(mitt[i]).lerp(mitt[i + 1], f); X.copy(rygg[i]).lerp(rygg[i + 1], f).normalize(); n?.copy(X).negate(); return p.addScaledVector(X, -(tjock[i] + ut)); };

  /** Lägger ut hela kroppen: sovande i korgen, dansande eller som trappa, och allt däremellan. */
  function lagg(t: number) {
    const slag = q.tid / q.takt, dans = q.lage === 'spelar' ? sin(slag * P) : sin(t * 1.6), i0 = Math.min(AN - 1, Math.floor(L / ds));
    // Halsen är en våg som är lika lång hur den än böjer sig: vinkeln svänger, och punkterna läggs ut en efter en från korgen.
    let x = 0, y = 1.55, h = L - i0 * ds, medel = 0;
    for (let i = i0; i >= 0; i--) {
      if (i < i0) h += ds;
      const mh = h - (i < i0 ? ds : h) / 2, steg = i < i0 ? ds : h, a = (1.02 * sin((mh / 6.3) * P * 2 - 0.5) + 0.16 * dans * (mh / L)) * mjuk(mh / 1.5) * (0.12 + 0.88 * mjuk((L - mh) / 2.8));
      x += sin(a) * steg; y += cos(a) * steg;
      medel += x;
      mitt[i].set(x, y, KZ + 2.1 - 0.1 * h + 0.85 * Math.pow(h / L, 5));
      rygg[i].set(0, 0, -1).lerp(topplut.set(0, 1, 0), 1 - mjuk(h / 1.2));
    }
    medel /= i0 + 1;
    for (let i = 0; i <= i0; i++) mitt[i].x -= medel * mjuk((L - i * ds) / 2.5);
    for (let i = i0 + 1; i < AN; i++) {
      // Resten ligger hoprullad i korgen: ett stort varv ytterst och sedan ett mindre innanför.
      const u = i * ds - L, r = 3.05 - 1.6 * mjuk((u - 17) / 5), a = u < 19 ? -u / 3.05 : -19 / 3.05 - (u - 19) / 1.7, ned = mjuk(u / 2.2);
      mitt[i].set(sin(a) * r * ned, (1.55 - u) * (1 - ned) + ned * (1.72 - 0.9 * mjuk((u - 26) / 9)), KZ + 2.1 * (1 - ned) + cos(a) * r * ned);
      rygg[i].set(0, 1, 0);
    }
    // Sover: huvudet ligger på den låga kanten.
    const sov = 1 - mjuk(vaken);
    if (sov > 0.002) for (let i = 0; i < AN; i++) {
      const l = i * ds, and = sin(t * 1.1) * 0.05;
      if (l < 4.2) { const p = kurva(SOVER, l / 4.2); mal.set(p[0], p[1] + and * (1 - l / 4.2), p[2]); } else { const u = l - 4.2, r = 3.05 - 1.6 * mjuk((u - 16) / 5), a = -0.66 - (u < 18 ? u / 3.05 : 18 / 3.05 + (u - 18) / 1.7); mal.set(sin(a) * r, 1.72 - 0.9 * mjuk((u - 25) / 9) + and * 0.5, KZ + cos(a) * r); }
      mitt[i].lerp(mal, sov);
      rygg[i].lerp(topplut.set(0, 1, 0), sov).normalize();
    }
    if (kl > 0) for (let i = 0; i < AN; i++) {
      const k = mjuk(klam(kl * 1.5 - (i / AN) * 0.9)), y0 = tr.p[i].y + rad(i * ds, tr.langd), f = tr.f[i];
      if (k <= 0) continue;
      mal.copy(tr.p[i]);
      mal.x += q.gung(y0, t) * (i * ds < 6 ? 1 : mjuk(klam((1 - f) / 0.12)));
      mitt[i].lerp(mal, k).y += sin(k * P) * (f < 0.3 ? 2.9 : 1.2);
      rygg[i].lerp(tr.upp[i], k).normalize();
    }
    for (let i = 0; i < AN; i++) {
      const l = i * ds, r = rad(l, tr.langd), hv = huva * exp(-((l - 1.75) ** 2) / 0.9);
      tjock[i] = r * (1 - 0.22 * hv) * (1 + 0.025 * sin(l * 1.3 - t * 2.2));
      bred[i] = r * (1 + 0.6 * hv);
    }
    kropp.satt(mitt, rygg, bred, tjock);
  }
  kropp.g.visible = true;
  lagg(0);

  return {
    rita(_b, t, dt) {
      if (!nara(vy, KZ + 12, KZ - 8, 44, 18)) { pilar.forEach((p) => (p.g.visible = false)); return; }
      strang += dt; skall += dt; falsk += dt; svar += dt;
      const slut = q.vers >= D.verser.length, spelar = q.lage === 'spelar', vers = q.lage === 'svarar' ? q.vers - 1 : Math.min(q.vers, D.verser.length - 1), rad_ = D.verser[vers], b = q.stannat >= 0 && spelar ? q.stannat : q.tid / q.takt, gasp = q.lage === 'gaspar' ? sin(klam(q.tid / N.gasp) * P) : 0;
      vaken = mot(vaken, q.lage === 'sover' && !slut ? 0 : 1, q.lage === 'sover' ? 1.4 : 3.2, dt);
      L = mot(L, 6.1 + 7.1 * Math.min(q.rest, 0.61) - gasp * 0.5, 4, dt);
      if (slut && (q.uppe || q.tid > 0.45)) kl = Math.min(1.7, kl + dt / 1.15);
      huva = mot(huva, slut ? 0.35 : vaken * (0.62 + 0.4 * vers + 0.25 * sin(b * P)), 5, dt);
      lagg(t);

      // Huvudet: sover med hakan på kanten, vaggar i takt, och tittar på dem som går på henne.
      const star = kl > 0.8 ? 1 : 0, p0 = mitt[0];
      if (star) { const [a, c] = H; mal.set((a.x + c.x) / 2, (a.y + c.y) / 2 + 0.6, (a.z + c.z) / 2).sub(p0).normalize(); mal.z = Math.max(mal.z, 0.55); mal.y = klam(mal.y, -0.6, 0.1); }
      else if (vaken < 0.4) mal.set(0.2, -0.16, 1);
      else mal.set(spelar ? (rad_[klam(Math.ceil(b), 0, rad_.length - 1)] === 'bla' ? -0.34 : 0.34) : 0, -0.3 + gasp * 0.75, 1);
      sikt.lerp(mal.normalize(), Math.min(1, dt * 5)).normalize();
      topplut.set(vaken < 0.4 ? -0.16 : sin((spelar ? b : t * 0.5) * P) * 0.16 + (falsk < 0.5 ? darr(falsk, 30, 6) * 0.4 : 0), 1, 0);
      upp.lerp(topplut, Math.min(1, dt * 7)).normalize();
      X.crossVectors(upp, sikt).normalize();
      mal.crossVectors(sikt, X);
      M.makeBasis(X, mal, sikt);
      huv.g.quaternion.setFromRotationMatrix(M);
      huv.g.position.copy(p0).addScaledVector(sikt, 0.18).addScaledVector(mal, 0.12);
      const sjunger = q.lage === 'svarar' ? 0.35 + 0.35 * sin(q.tid * 19) : 0, slag = spelar ? Math.max(0, 1 - abs(b - Math.round(b)) * 5) : 0;
      gap = mot(gap, Math.max(gasp * 1.05, sjunger, vaken < 0.3 ? 0.1 + 0.08 * sin(t * 1.1) : slag * 0.12, falsk < 0.4 ? 0.2 : 0), 16, dt);
      huv.kake.rotation.x = gap * 0.75;
      const vink = star && Math.min(...H.map((h) => Math.hypot(h.x - 1, h.z - KZ + 7))) < 5 ? klam(sin(t * 1.5) * 6 - 4.4) : 0, tung = vaken < 0.5 ? 1 : q.lage === 'svarar' ? 0.1 : gasp > 0.25 ? 1 : slut ? 0.18 : 0.56 - 0.24 * vers, blink = sin(t * 0.9 + 1) > 0.985 ? 1 : 0;
      blund = blund.map((v, n) => mot(v, Math.max(tung, blink, n ? vink : 0), 13, dt));
      huv.lock.forEach((l, n) => l.rotation.set(-0.35 + blund[n] * 1.62, (n ? 1 : -1) * 0.16, (n ? -1 : 1) * 0.12 * (1 - blund[n])));
      tunga = mot(tunga, sin(t * 0.8) > 0.93 && gasp < 0.1 && vaken > 0.6 ? 1 : 0, 14, dt);
      huv.tunga.visible = tunga > 0.04;
      huv.tunga.scale.set(1, 1, 0.15 + tunga);
      huv.tunga.rotation.x = sin(t * 34) * 0.22 * tunga;
      // Sömnbubblan andas med henne och spricker när hon vaknar.
      const and = 0.5 + 0.5 * sin(t * 1.1);
      bubbla.visible = vaken < 0.3;
      if (bubbla.visible) { mal2.set(0.26, 0.12, 1.36).applyQuaternion(huv.g.quaternion).add(huv.g.position); const r = 0.25 + and * 0.95; bubbla.position.copy(mal2).addScaledVector(sikt, r * 0.36); bubbla.scale.setScalar(r * (1 - vaken * 3)); }

      // Tonerna sitter på magen och poppar fram en efter en medan skalbaggen räknar in.
      toner.forEach((k, n) => {
        const finns = n < rad_.length && (spelar ? b > -1.7 + n * 0.12 : q.lage === 'gaspar' || (q.lage === 'svarar' && q.tid < (kl > 0 ? 0.3 : 0.75) + n * 0.03)) && vaken > 0.5, tand = finns ? q.lage === 'svarar' || (rad_[n] === 'bada' ? q.klang[n] === 3 : !!q.klang[n]) : k.tand;
        // De behåller sin färg medan de krymper bort.
        k.tand = tand;
        k.sedan += dt;
        k.fart += ((finns ? (tand ? 1.06 : 0.94) : 0) - k.stor) * 190 * dt - k.fart * 15 * dt;
        k.stor = Math.max(0, k.stor + k.fart * dt);
        k.g.visible = k.stor > 0.03;
        if (!k.g.visible) return;
        const hopp = q.lage === 'svarar' ? Math.max(0, 1 - abs(q.tid - 0.1 - n * 0.09) * 9) * 0.3 : 0;
        pamagen(FORSTA + n * TONSTEG, 0.03, k.g.position, mal);
        k.g.quaternion.setFromUnitVectors(mal2.set(0, 0, 1), mal);
        k.g.rotateZ(sin(t * 2 + n) * 0.06);
        k.g.scale.setScalar(k.stor + hopp + Math.max(0, 0.35 - k.sedan) * 0.9);
        k.k.forEach((par, m) => { par[0].visible = SORT[m] === rad_[n] && !tand; par[1].visible = SORT[m] === rad_[n] && tand; });
      });
      // Ringen krymper in mot nästa ton, både på magen och runt den hund som ska spela den.
      const nasta = klam(Math.ceil(b - 0.22), 0, rad_.length - 1);
      takt.forEach((par, m) => par.forEach(({ r, g }, k) => {
        const n = nasta % 2 === k ? nasta : nasta - 1, min = spelar && n >= 0 && rad_[n] === SORT[m];
        if (min) { pamagen(FORSTA + n * TONSTEG, 0.14, g.position, mal); g.quaternion.setFromUnitVectors(mal2.set(0, 0, 1), mal); }
        r.rita(dt, min && b > n - 1.05 && b < n + 0.3, 1 - (n - b), toner[Math.max(0, n)].sedan);
      }));
      for (const { i, r, tass, vem } of mark) {
        const h = H[i], [x, z] = vem === 'skall' ? D.liten : D.stor, pa_ = Math.hypot(h.x - x, h.z - z) < 1.7, egen = vem === 'skall' ? 'bla' : 'gul', n = rad_.findIndex((v, k) => (v === egen || v === 'bada') && k > b - 0.22 && !(q.klang[k] & (vem === 'skall' ? 1 : 2)));
        r.rita(dt, spelar && n >= 0 && b > n - 1.05, 1 - (n - b), vem === 'skall' ? skall : strang);
        tass.rita(t, dt, !slut && !pa_ && !spelar, pa_);
      }

      // Skalbaggen landar på varje ton precis när den ska spelas.
      const plats = (n: number, p: THREE.Vector3) => (n < 0 ? pamagen(0.62, 0.1, p) : pamagen(FORSTA + Math.min(n, rad_.length - 1) * TONSTEG, 0.16, p));
      let hoj = 0;
      if (star || (q.lage === 'svarar' && q.tid > 0.5) || (slut && !star)) { mal2.set(0, 1.12, 0.05).applyQuaternion(huv.g.quaternion).add(huv.g.position); hoj = abs(sin(t * 5)) * 0.12; }
      else if (spelar) { const n = Math.max(-1, Math.floor(b)), u = b < -1 ? b + 2 : b - Math.floor(b), hopp = b < -1 ? 0 : mjuk(klam((u - 0.12) / 0.88)); plats(b < -1 ? -1 : n, mal2); plats(b < -1 ? -1 : n + 1, mal); mal2.lerp(mal, hopp); hoj = sin(klam((u - 0.12) / 0.88) * P) * 0.42; }
      else if (q.lage === 'gaspar') plats(-1, mal2);
      else { mal2.set(2.35, 1.62, KZ + 3.9); hoj = Math.max(0, sin(t * 6)) * 0.16; }
      bagpos.lerp(mal2, Math.min(1, dt * (spelar ? 40 : 6)));
      bag.g.position.copy(bagpos);
      bag.g.position.y += hoj - (spelar || q.lage === 'gaspar' ? 0.26 : 0);
      bag.g.position.z += hoj * 0.6;
      bag.g.scale.setScalar(spelar || q.lage === 'gaspar' ? 0.68 : 0.85);
      bag.g.rotation.y = spelar ? 0 : 0.3 * sin(t * 0.8);
      bag.kropp.scale.set(1, 1 + hoj * 0.5 - (spelar ? Math.max(0, 0.12 - abs(b - Math.round(b))) * 2.2 : 0), 1);
      bag.kropp.rotation.set(-0.1, 0, sin(t * 6) * 0.05);
      for (const { b: ben, x, i } of bag.ben) ben.rotation.set(0, 0, i === 0 ? x * (0.4 + 0.5 * sin(t * 11 + x)) : 0);
      for (const { v, x } of bag.vingar) v.rotation.set(0, 0, x * (hoj > 0.06 ? 0.25 + sin(t * 47) * 0.7 : -0.35)), v.scale.setScalar(hoj > 0.06 ? 0.8 : 0.25);

      // Snäckan sväller av skallet, strängen darrar, och en not flyger till tonen som klingade.
      const sv = darr(skall, 16, 5) * 0.14, dr = strang < 1.6 ? sin(strang * 46) * exp(-strang * 3.6) * 0.17 : 0;
      snacka.scale.set(1 + sv, 1 - sv * 0.6, 1 + sv);
      halvor[0].rotation.z = -Math.atan(dr / 1.23);
      halvor[1].rotation.z = Math.atan(dr / 1.23);
      flyg.forEach((f, n) => {
        f.t += dt;
        not[n].visible = f.t < 0.3;
        if (!not[n].visible) return;
        const u = f.t / 0.3;
        pamagen(FORSTA + f.k * TONSTEG, 0.2, mal);
        mal2.set(n ? D.strang[0] : D.liten[0], 1.4, (n ? SZ : D.liten[1] - 1.2)).lerp(mal, u).y += sin(u * P) * 0.8;
        not[n].position.copy(mal2);
        not[n].scale.setScalar(1.5 - u * 0.5);
      });
      sang.forEach((n, i) => {
        const u = svar - i * 0.17;
        n.visible = u > 0 && u < 1.5;
        if (!n.visible) return;
        mal2.set((i - 2) * 0.5, -0.1 + u * 1.5, 1.4 + u * 1.3).applyQuaternion(huv.g.quaternion).add(huv.g.position);
        n.position.copy(mal2);
        n.position.x += sin(u * 5 + i) * 0.25;
        n.rotation.z = sin(u * 6 + i) * 0.4;
        n.scale.setScalar(blanda(0.4, 1.7, mjuk(u / 0.4)) * (1 - mjuk((u - 1.05) / 0.45)));
      });
      // Klart: svansen ligger där de ska gå upp.
      const nere = q.uppe && q.tid > 1.2 && H.every((h) => h.y < 1.2);
      pilar.forEach((p) => { p.g.visible = true; p.rita(t, dt, nere, 0); });
      if (!klar && slut && kl > 1.05) { klar = true; if (q.tid < 5) for (const [x, y, z] of [[-6.4, 0.2, -308.4], [-4.4, 1.6, -312.2], [-7, 0.1, -307]]) vy.puff(x, y, z, '#f6cf98', 9, 3); }
    },
    handelse(_v, h) {
      if (h.typ === 'oken:strang') strang = 0;
      if (h.typ === 'skall' && h.hund === liten) skall = 0;
      if (h.typ === 'oken:falsk') falsk = 0;
      if (h.typ === 'oken:svar') svar = 0;
      if (h.typ === 'oken:raknar') for (const n of [0, 1]) flyg[n].t = 9;
      if (h.typ === 'oken:ton') {
        const fore = D.verser.slice(0, q.lage === 'svarar' ? q.vers - 1 : q.vers).reduce((a, r) => a + r.length, 0), k = klam((h.nr ?? 0) - fore, 0, 7), n = h.hund === liten ? 0 : 1;
        toner[k].sedan = 0;
        flyg[n].t = 0;
        flyg[n].k = k;
        pamagen(FORSTA + k * TONSTEG, 0.3, mal);
        vy.puff(mal.x, mal.y, mal.z, n ? '#ffd873' : '#a9d4ff', 7, 2.6);
      }
      if (h.typ === 'oken:trappa') vy.puff(KX, 2.4, KZ + 3, '#f6cf98', 16, 4.5);
      if (h.typ === 'oken:avorm') vy.puff(h.x, h.y, h.z, '#ffe3ae', 5, 2);
    },
  };
}
/** Från huvudet på den låga kanten och bakåt ner i korgen. */
const SOVER: V3[] = [[0.35, 2.02, KZ + 4.75], [0.3, 2.12, KZ + 3.9], [-0.15, 2.5, KZ + 3.05], [-0.9, 2.3, KZ + 2.62], [-1.87, 1.72, KZ + 2.41]];
