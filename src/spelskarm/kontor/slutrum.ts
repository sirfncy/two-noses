import * as THREE from 'three';
import { boll, brada, cyl, dimma, farga, glsl, ihop, kantad, lada, malat, pa, piller, ror, sak, slump, svarv, type Farg } from '../former';
import { bok, bulle, gem, hurts, K, kartong, kloss, mugg, P, PARMFARG, pappersboll, pappershog, parm, penna, skiva, stall, tejprulle, vaxt, type G, type V3 } from './form';
import { teckning, teckningsmaterial, type Teckning } from './teckningar';

/**
 * Rummet bakom den sista dörren, där familjen är. Måtten är människornas: dörren är 2,4 bred och 4,6 hög, och golvet mitt på tröskeln är origo med rummet åt −z.
 * Från början är det i samma skala som jättedörren. Medan hundarna springer in krymper det till vanlig storlek, se `slutet.ts`.
 */
const { sin, cos, max } = Math;
export const RUM = { halv: 7.5, djup: 15.4, h: 5.5, dorr: [2.44, 4.62] } as const;
/** Mattans mitt, där barnet ritar och alla möts. */
export const MATTAN = { x: 0, z: -9.6, r: 3.5 } as const;
/** Saker i kontorets skala, alltså sedda med hundögon, i människornas mått. */
const S = 1 / 3.2;
const jatte = (g: G, x: number, y: number, z: number, v = 0, s = 1) => stall(g, x, y, z, v, s * S);

/** Teckningarna på golvet: plats, vridning och vilken. Hela resan ligger runt barnet, och den sista är familjen. */
export const ARKEN: [Teckning, x: number, z: number, vrid: number, b: number][] = [
  ['tradgard', -2.35, -7.35, 0.28, 0.92], ['aker', -1.28, -6.72, 0.1, 0.92], ['skog', 1.5, -6.85, -0.16, 0.92], ['hav', 2.55, -7.5, -0.34, 0.92],
  ['fabrik', -3.05, -8.5, 0.5, 0.92], ['fjall', 3.1, -8.75, -0.5, 0.92], ['mane', 0.72, -6.25, 0.12, 0.92], ['familj', -0.35, -7.62, 0.05, 1.04],
];

/** En stol på hjul i vanlig storlek. */
function stol(f: string): G {
  const fot = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * P * 2; return ihop([pa(piller(0.045, 0.42, K.mork), sin(a) * 0.26, 0.16, cos(a) * 0.26, [P / 2, a, 0]), pa(boll(0.085, '#231a26', 8), sin(a) * 0.5, 0.085, cos(a) * 0.5)]); });
  return ihop([...fot, pa(cyl(0.06, 0.08, 0.7, K.metall, 12), 0, 0.5, 0), pa(svarv([[0, 0], [0.5, 0], [0.58, 0.05], [0.58, 0.13], [0.5, 0.19], [0, 0.17]], f, 26), 0, 0.84, 0), pa(ror([[0, 0.9, -0.42], [0, 1.15, -0.62], [0, 1.5, -0.6]], 0.05, K.mork, 8), 0, 0, 0), pa(lada(0.95, 0.85, 0.18, f, 0.24), 0, 1.72, -0.55, [0.08, 0, 0])]);
}
/** Ett skrivbord med rundade hörn och vita ben. */
const bord = (b: number, d: number, h = 1.5): G => ihop([pa(lada(b, 0.11, d, K.tra, 0.12), 0, h, 0), pa(lada(b - 0.3, 0.12, d - 0.3, K.tramork, 0.05), 0, h - 0.1, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => pa(cyl(0.075, 0.06, h, K.vit, 12), x * (b / 2 - 0.24), h / 2, z * (d / 2 - 0.22)))]);
/** En skärm på fot, med en himmelsblå bild. */
const skarm = (b: number, h: number): G => ihop([pa(lada(b, h, 0.12, K.mork, 0.1), 0, h / 2 + 0.3, 0), pa(lada(b - 0.14, h - 0.14, 0.05, '#8fd0ef', 0.05), 0, h / 2 + 0.3, 0.05), ...[0, 1, 2].map((i) => pa(boll(0.09 + i * 0.03, '#eaf7fd', 10), -b * 0.2 + i * 0.16, h * 0.62 + 0.3, 0.08, [0, 0, 0], [1.5, 0.8, 0.2])), pa(cyl(0.05, 0.05, 0.36, K.metall, 10), 0, 0.18, -0.02), pa(skiva(0.27, 0.05, K.metall, 22), 0, 0, 0)]);
/** En skrivbordslampa med rund skärm. Glödlampan ritas för sig, för den lyser. */
const bordslampa = (f: string): G => ihop([pa(skiva(0.2, 0.06, f, 22), 0, 0, 0), pa(ror([[0, 0.04, 0], [-0.05, 0.4, 0], [0.02, 0.72, 0], [0.2, 0.86, 0]], 0.03, K.vit, 12), 0, 0, 0), pa(svarv([[0.21, 0], [0.22, 0.02], [0.15, 0.2], [0.05, 0.27], [0, 0.27]], f, 22), 0.27, 0.68, 0, [0, 0, -0.35])]);

/** En vägg med hål för fönster, i xy-planet med framsidan åt +z. Kanterna i hålen är rundade. */
function vaggform(b: number, h: number, hal: [x: number, y: number, b: number, h: number, r: number][], f: Farg, d = 0.3): G {
  const s = new THREE.Shape([[-b / 2, 0], [b / 2, 0], [b / 2, h], [-b / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, w, hh, r] of hal) s.holes.push(rundad(x, y, w, hh, r, new THREE.Path()));
  return farga(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d), f);
}
function rundad<T extends THREE.Path>(x: number, y: number, b: number, h: number, r: number, p: T): T {
  const [l, m, n, o] = [x - b / 2, y, x + b / 2, y + h];
  p.moveTo(l + r, m); p.lineTo(n - r, m); p.absarc(n - r, m + r, r, -P / 2, 0, false); p.lineTo(n, o - r); p.absarc(n - r, o - r, r, 0, P / 2, false); p.lineTo(l + r, o); p.absarc(l + r, o - r, r, P / 2, P, false); p.lineTo(l, m + r); p.absarc(l + r, m + r, r, P, P * 1.5, false);
  return p;
}
/** Fönstren på bortre väggen. */
const FONSTREN: [number, number, number, number, number][] = [-4.75, 0, 4.75].map((x) => [x, 1.05, 4.05, 3.55, 0.55]);
function karm([x, y, b, h, r]: (typeof FONSTREN)[number]): G {
  const s = rundad(x, y - 0.12, b + 0.3, h + 0.27, r + 0.12, new THREE.Shape());
  s.holes.push(rundad(x, y + 0.06, b - 0.1, h - 0.1, r - 0.04, new THREE.Path()));
  return ihop([farga(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 6 }), K.vit), pa(kloss(0.13, h - 0.05, 0.12, K.vit, 0.04), x, y + h / 2, 0.02), pa(kloss(b - 0.05, 0.11, 0.12, K.vit, 0.04), x, y + h * 0.64, 0.02), pa(lada(b + 0.55, 0.12, 0.5, K.vit, 0.05), x, y - 0.14, 0.16)]);
}

/** Kvällen utanför: solen på väg ner bakom taken, och ett moln i samma färg som en persika. Allt lyser av sig självt. `dis` är hur mycket av ljuset från dörren som ligger framför, från 0 till 1. */
function kvallen(dis: { value: number }): THREE.Mesh {
  const NER = new THREE.Color('#ffd98f'), MITT = new THREE.Color('#ff9d78'), UPP = new THREE.Color('#9384c6'), c = new THREE.Color();
  const himmel = farga(new THREE.PlaneGeometry(44, 20, 1, 16), (_x, y) => { const f = (y + 10) / 20; return f < 0.46 ? c.copy(NER).lerp(MITT, max(0, (f - 0.24) / 0.22)) : c.copy(MITT).lerp(UPP, Math.min(1, (f - 0.46) / 0.34)); });
  const del: G[] = [pa(himmel, 0, 4, -9)];
  for (const [r, f] of [[2.5, '#ffd58c'], [1.75, '#ffe4a6'], [1.1, '#fff8dc']] as const) del.push(pa(farga(new THREE.CircleGeometry(r, 36), f), 2.6, 2.7, -8.9 + (2.5 - r) * 0.04));
  for (const [x, y, s] of [[-6.5, 5.6, 1.1], [-2.4, 4.3, 0.8], [6.8, 5.2, 1]] as const) for (const [dx, dy, r] of [[0, 0, 1], [0.95, -0.12, 0.72], [-1, -0.16, 0.66], [1.7, -0.3, 0.42]] as const) del.push(pa(farga(new THREE.CircleGeometry(r * s, 24), '#ffc4a4'), x + dx * s * 1.2, y + dy * s, -8.7, [0, 0, 0], [1.5, 0.52, 1]));
  // Taken: en lila rad längst bort och en mörkare framför, med små varma fönster.
  for (const [rad, z, f] of [[0, -8.3, '#b184a8'], [1, -7.4, '#77619a']] as const) for (let i = 0; i < 17; i++) {
    const b = 1.9 + slump(i, rad + 3) * 1.2, h = 1.3 + slump(i, rad) * 1.8 - rad * 0.5, x = -20 + i * 2.45 + rad * 0.9;
    del.push(pa(brada(b, 8, 0.02, f), x, h - 4, z));
    if (slump(i, rad + 7) > 0.42) del.push(pa(farga(new THREE.CircleGeometry(b * 0.62, 3), f), x, h + b * 0.2, z, [0, 0, P / 2], [0.62, 0.95, 1]));
    if (rad) for (let k = 0; k < 5; k++) if (slump(i * 5 + k, 9) > 0.45) del.push(pa(brada(0.17, 0.24, 0.02, '#ffe08a'), x + ((k % 3) - 1) * b * 0.27, h - 0.45 - Math.floor(k / 3) * 0.55, z + 0.03));
  }
  const m = new THREE.Mesh(ihop(del), new THREE.ShaderMaterial({
    uniforms: { dis, farg: dimma.farg },
    vertexShader: 'attribute vec3 color;varying vec3 vF;void main(){vF=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 farg;uniform float dis;varying vec3 vF;void main(){gl_FragColor=vec4(mix(vF,farg,dis),1.);
#include <colorspace_fragment>
}`,
  }));
  m.position.z = -RUM.djup;
  return m;
}

export interface Slutrummet {
  g: THREE.Group;
  /** Solen på golvet, och hur starkt den lyser. */
  sol: { value: number };
  /** Hur mycket av kvällen utanför som göms av ljuset när dörren går upp. */
  dis: { value: number };
}
/** Taket och väggarna är vända bort från solen, men rummet är fullt av kvällsljus. De får ljuset rakt på sig, och färgen säger i stället vilken yta det är. */
const MOT_SOLEN = new THREE.Vector3(-14, 34, 20).normalize();
function ljusa(g: G): G {
  const n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const [x, y, z] = [n.getX(i), n.getY(i), n.getZ(i)], in_ = Math.min(1, max(0, -p.getZ(i) / RUM.djup)), upp = Math.min(1, max(0, p.getY(i) / RUM.h));
    // Varmast längst in, vid fönstren, och lite djupare upp mot taket.
    const k = (y < -0.5 ? 0.9 : x > 0.5 ? 0.9 : x < -0.5 ? 0.97 : z > 0.5 ? 0.92 : 0.95) * (0.9 + 0.12 * in_) * (1.03 - 0.1 * upp * upp);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * (0.975 + 0.02 * in_), c.getZ(i) * k * (0.93 + 0.04 * (1 - in_)));
    n.setXYZ(i, MOT_SOLEN.x, MOT_SOLEN.y, MOT_SOLEN.z);
  }
  return g;
}
export function slutrummet(): Slutrummet {
  const g = new THREE.Group(), { halv: B, djup: D, h: H, dorr: [db, dh] } = RUM;
  // ---------- Golvet, väggarna och taket ----------
  const VAGG = '#f0dcc0', PANEL = '#8fb0cc', golvet: G[] = [], skal: G[] = [], BR = 0.46;
  for (let i = 0; i < Math.ceil((2 * B) / BR); i++) for (let k = -1; k < 6; k++) {
    const l = 3.1, z = 0.4 - k * l - (i % 3) * 1.03, z0 = Math.min(0.02, z), z1 = max(-D, z - l);
    if (z1 < z0 - 0.02) golvet.push(pa(brada(BR - 0.025, 0.08, z0 - z1 - 0.025, ['#d9a469', '#cf9759', '#e2b27a', '#d6a066'][Math.floor(slump(i + 2, k + 3) * 4)]), -B + (i + 0.5) * BR, -0.04, (z0 + z1) / 2));
  }
  golvet.push(pa(brada(2 * B, 0.04, D, '#a86f3c'), 0, -0.075, -D / 2));
  skal.push(pa(vaggform(2 * B + 0.6, H, FONSTREN, (_x, y) => (y < 0.62 ? PANEL : VAGG)), 0, 0, -D), pa(vaggform(2 * B + 0.6, H, [], VAGG), 0, 0, 0, [0, P, 0]));
  for (const s of [-1, 1]) skal.push(pa(brada(0.3, H, D, VAGG), s * (B + 0.15), H / 2, -D / 2), pa(brada(0.34, 0.62, D, PANEL), s * (B + 0.15), 0.31, -D / 2));
  skal.push(pa(brada(2 * B + 0.6, 0.3, D + 0.4, '#fbf1df'), 0, H + 0.15, -D / 2));
  // Dörrhålet: väggen mot korridoren är bara en ram runt öppningen.
  skal.splice(skal.length - 6, 1, ...[-1, 1].map((s) => pa(brada(B - db / 2 + 0.3, H, 0.24, VAGG), s * (B / 2 + db / 4 + 0.15), H / 2, -0.12)), pa(brada(db, H - dh, 0.24, VAGG), 0, (H + dh) / 2, -0.12));
  const golv = new THREE.Mesh(ihop(golvet.map((q) => q.index ? q.toNonIndexed() : q)), malat), vaggar = new THREE.Mesh(ljusa(ihop(skal.map((q) => q.index ? q.toNonIndexed() : q))), malat);
  golv.receiveShadow = true;
  // ---------- Listerna, fönstren och möblerna ----------
  const fasta: G[] = [...FONSTREN.map((q) => pa(karm(q), 0, 0, -D)), pa(kloss(2 * B, 0.16, 0.12, K.vit, 0.04), 0, 0.08, -D + 0.05), pa(kloss(2 * B, 0.06, 0.08, K.vit, 0.03), 0, 0.64, -D + 0.04)];
  for (const s of [-1, 1]) fasta.push(pa(kloss(0.12, 0.16, D, K.vit, 0.04), s * (B - 0.05), 0.08, -D / 2), pa(kloss(0.08, 0.06, D, K.vit, 0.03), s * (B - 0.04), 0.64, -D / 2), pa(kloss(0.26, dh + 0.1, 0.4, K.vit, 0.06), s * (db / 2 + 0.14), dh / 2, -0.1));
  fasta.push(pa(kloss(db + 0.8, 0.32, 0.44, K.vit, 0.06), 0, dh + 0.18, -0.1));
  // Taklisten, så att man ser var väggarna slutar.
  fasta.push(pa(kloss(2 * B, 0.2, 0.18, K.vit, 0.05), 0, H - 0.08, -D + 0.08), ...[-1, 1].map((s) => pa(kloss(0.18, 0.2, D, K.vit, 0.05), s * (B - 0.08), H - 0.08, -D / 2)));
  const mobler: G[] = [
    // Vänster: ett skrivbord med skärm, lampa, pärmar och hurts. Höger: ett bord med böcker, växt och en hylla.
    stall(ihop([bord(3.5, 1.55), stall(skarm(1.35, 0.85), -0.5, 1.55, -0.3, 0.2), stall(bordslampa(K.gul), 0.85, 1.55, -0.25, -0.5), pa(lada(0.95, 0.05, 0.34, K.vit, 0.04), -0.45, 1.59, 0.35), jatte(mugg(0.42, 0.75, '#3f7fe0'), 0.35, 1.55, 0.35), stall(hurts(1.9 * S, 4.2 * S, 3.6 * S), 1.15, 0, 0.1), ...[0, 1, 2, 3].map((i) => jatte(parm(0.95, 3, 2.2, PARMFARG[i]), 1.18 + i * 0.135 - 0.2, 1.55, -0.38, 0, 0.42 / S * 0.7 * S * 1.05))]), -5.1, 0, -8.6, 0.42),
    stall(ihop([bord(3.2, 1.5), stall(skarm(1.1, 0.75), 0.55, 1.55, -0.3, -0.25), ...[0, 1, 2].map((i) => jatte(bok(2.4 - i * 0.3, 0.42, 1.8, [K.gron, K.rod, K.bla][i]), -0.75, 1.55 + i * 0.13, -0.15, 0.2 - i * 0.25)), jatte(tejprulle(0.6, 0.55), -0.2, 1.55 + 0.6 * S, 0.35, 0.6), stall(vaxt(0.24, 0.7, 7, K.rosa, undefined, 3), 1.25, 1.55, -0.35)]), 5.3, 0, -7.3, -0.5),
    stall(stol('#2f6fb0'), -3.75, 0, -7.35, 2.5), stall(stol('#ffc933'), 3.55, 0, -5.35, -2.4), stall(stol('#ff8a5c'), -3.35, 0, -3.9, 1.9),
    // Hyllan med pärmar längs höger vägg.
    ...[0.7, 1.75, 2.8].flatMap((y, rad) => [pa(lada(0.9, 0.09, 3.6, K.tra, 0.04), B - 0.5, y, -11.4), ...Array.from({ length: 8 }, (_, i) => (slump(i, rad + 21) > 0.2 ? pa(lada(0.62, 0.8, 0.3, PARMFARG[(i * 2 + rad) % 6], 0.05), B - 0.5, y + 0.45, -9.95 - i * 0.4, [slump(i, rad) > 0.86 ? 0.16 : 0, 0, 0]) : pappershogLiten(B - 0.5, y + 0.05, -9.95 - i * 0.4)))]),
    ...[-1, 1].map((s) => pa(lada(0.85, 3.2, 0.1, K.tramork, 0.04), B - 0.5, 1.6, -11.4 + s * 1.82)),
    stall(vaxt(0.55, 2, 9, '#ffc933', undefined, 1), -6.4, 0, -13.9), stall(vaxt(0.48, 1.7, 8, K.vit, undefined, 5), 6.3, 0, -14.1), stall(vaxt(0.4, 1.25, 7, K.bla, undefined, 8), -6.6, 0, -4.4),
    pa(svarv([[0, 0], [0.33, 0], [0.42, 0.85], [0.45, 0.88], [0.4, 0.87], [0.31, 0.06], [0, 0.06]], K.metall, 26), 3.1, 0, -3.2), ...[0, 1, 2].map((i) => pa(pappersboll(0.17, i), 3.1 + (i - 1) * 0.17, 0.78 + (i % 2) * 0.12, -3.2 + (i % 2) * 0.12)),
  ];
  // Mattan: ringar i kontorets färger.
  const matta: G[] = ([[MATTAN.r, 0.03, K.bla], [MATTAN.r - 0.28, 0.034, '#f3e6cf'], [MATTAN.r - 0.62, 0.038, '#8fc4e0'], [MATTAN.r - 1.5, 0.042, '#f2c468'], [MATTAN.r - 2.35, 0.046, '#f3e6cf']] as const).map(([r, h, f], i) => kantad(pa(skiva(r, h, f, 56), MATTAN.x, 0, MATTAN.z), i ? 0 : 1));
  // Allt som ligger på golvet där de springer in. Sett med hundögon är det stockar, tunnor och bänkar. Sedan blir det kritor, muggar och pennor.
  const KRITA = [K.rod, K.gul, K.gron, K.bla, K.rosa, K.orange, '#8a62b8'], smatt: G[] = [];
  const krita = (x: number, z: number, v: number, f: string) => pa(ihop([pa(cyl(0.05, 0.05, 0.34, f, 10), 0, 0, 0, [0, 0, P / 2]), pa(cyl(0.052, 0.052, 0.2, K.vit, 10), -0.02, 0, 0, [0, 0, P / 2]), pa(cyl(0.012, 0.045, 0.09, f, 10), 0.21, 0, 0, [0, 0, -P / 2])]), x, 0.05, z, [0, v, 0]);
  for (const [i, [x, z, v]] of ([[-1.05, -3.3, 0.5], [1.15, -4.15, -0.7], [-1.35, -5.0, 1.2], [1.9, -6.15, 0.3], [-1.95, -6.25, -0.4], [0.35, -7.0, 0.9], [-0.95, -7.35, 0.2]] as const).entries()) smatt.push(krita(x, z, v, KRITA[i]));
  smatt.push(
    jatte(penna(3.4, 0.2, K.gul), 1.5, 0.2 * S, -2.7, 0.35), jatte(tejprulle(1.05, 0.95), -1.72, 1.05 * S, -2.8, 0.5), jatte(mugg(0.8, 1.5, K.rosa, '#7a4a2b', K.vit), 1.75, 0, -5.05, -0.6), jatte(gem(1.1, K.metall), -0.75, 0.02, -4.4, 0.8), jatte(gem(1.1, K.rosa), 0.95, 0.02, -5.7, -0.4),
    pa(pappersboll(0.2, 4), 0.95, 0.19, -3.35), pa(pappersboll(0.16, 7), -1.5, 0.15, -5.75), jatte(bulle(1.15), 2.35, 0.05, -4.2), pa(skiva(0.5, 0.05, K.vit, 26), 2.35, 0, -4.2), jatte(kartong(2.6, 1.9, 2.1, 1), -2.85, 0, -2.6, 0.5),
  );
  const saker = sak(ihop([...fasta, ...mobler, ...matta, ...smatt].map((q) => kantad(q))), 0.03);
  // ---------- Teckningarna ----------
  const ark = new THREE.Mesh(ihop(ARKEN.map(([vilken, x, z, v, b]) => { const q = teckning(vilken, b, 0.02); return pa(q.index ? q.toNonIndexed() as G : q as G, x, 0.056, z - b / 2, [-P / 2, 0, v]); })), teckningsmaterial());
  ark.receiveShadow = true;
  // ---------- Det som lyser ----------
  const lysande: G[] = [], lampor: V3[] = [[-3.4, 4.25, -8.2], [3.2, 4.4, -10.6], [0.2, 4.55, -4.4]];
  const skarmar = lampor.flatMap(([x, y, z], i) => [pa(svarv([[0.62, 0], [0.64, 0.03], [0.5, 0.36], [0.16, 0.56], [0, 0.57]], [K.gul, '#ff8a5c', '#8accff'][i], 28), x, y, z), pa(cyl(0.02, 0.02, H - y - 0.5, K.mork, 6), x, (H + y + 0.5) / 2, z)]);
  for (const [x, y, z] of lampor) lysande.push(pa(boll(0.24, '#fff6d8', 14), x, y + 0.06, z));
  const skymd = sak(ihop(skarmar), 0.03), glod = new THREE.Mesh(ihop(lysande), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  skymd.traverse((q) => (q.castShadow = false));
  const sol = { value: 1 }, dis = { value: 0 };
  const flack = new THREE.Mesh(ihop(FONSTREN.map(([, , b]) => farga(new THREE.PlaneGeometry(b - 0.2, 6.6, 1, 1).rotateX(-P / 2), '#ffffff')).map((q, i) => {
    // Ljuset från fönstren faller snett in över golvet.
    const a = q.attributes.position;
    for (let k = 0; k < a.count; k++) { const f = (a.getZ(k) + 3.3) / 6.6; a.setXYZ(k, a.getX(k) * (1 + f * 0.12) + FONSTREN[i][0] - f * 1.7, 0.05, -D + 0.4 + f * 6.6); }
    return q.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: a.count }, (_, k) => [((k === 0 || k === 2 || k === 5) ? 0 : 1), 0]).flat(), 2)) as G;
  })), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sol, langd: { value: 6.6 }, bort: { value: -D + 0.4 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float sol,langd,bort;varying vec3 vP;void main(){float f=(vP.z-bort)/langd,x=(vP.x+f*1.7)/(1.+f*.12)/4.75,u=abs(fract(x+.5)-.5)*4.75,h=f/.36;
float a=smoothstep(2.02,1.86,u)*smoothstep(.06,.12,u)*(1.-smoothstep(.72,1.,f))*smoothstep(0.,.04,f)*(1.-.8*(smoothstep(.62,.635,f)-smoothstep(.655,.67,f)));gl_FragColor=vec4(${glsl('#ff9a45')}*a*.2*sol,1.);
#include <colorspace_fragment>
}`,
  }));
  flack.renderOrder = 2;
  g.add(golv, vaggar, saker, ark, skymd, glod, flack, kvallen(dis));
  return { g, sol, dis };
}
/** Några papper i en hög på en hylla. */
const pappershogLiten = (x: number, y: number, z: number): G => jatte(pappershog(1.6, 0.5, 1.1, z), x, y, z, 0.1);
