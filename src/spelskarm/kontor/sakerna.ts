import * as THREE from 'three';
import { boll, cyl, hud, ihop, kantad, pa, piller, prick, ring, ror, sak, svarv } from '../former';
import { byggHandske } from '../handske';
import { byggStovel } from '../stovel';
import { blanda } from '../kameravag';
import { delad, P, type G, type V3 } from './form';

/**
 * Sakerna som familjen har tappat på vägen, en från varje kapitel. Husses är blå och vita, mattes är orange med vita prickar.
 * De är i människornas storlek, alltså så att de passar på husse och matte i öppningen. Har ett kapitel en egen form av samma sak är det bara att byta ut den i `SAK`.
 */
const { sin, cos, floor } = Math;
export const HUSSES = { bla: '#2a62a8', vit: '#fffaf0', mork: '#1f3f68' } as const, MATTES = { orange: '#f07a1c', mork: '#d85f12', tra: '#a9693a', vit: '#fffaf0' } as const;
/** En profil med dubbla rader vid varje rand, så att ränderna får skarpa kanter. */
const randigt = (r: (f: number) => number, h: number, rander: number, y0 = 0): [number, number][] => Array.from({ length: rander }, (_, i) => [0.001, 0.25, 0.5, 0.75, 0.999].map((q): [number, number] => { const f = (i + q) / rander; return [r(f), y0 + h * f]; })).flat();

/**
 * Mössan, i samma form som den som låg i skogen: stickad i sneda ränder, med toppen fallen åt sidan och en tofs av garn. Kanten vilar i y = 0 och passar runt husses huvud.
 * Den riktiga har ett eget material för maskorna. Här ritas den ihop med familjen, så ränderna ligger i hörnens färger.
 */
export const mossan = delad((): THREE.Object3D => {
  const S = 0.57, BLA = '#2a6cc4', VIT = HUSSES.vit, MORK = '#1f4c86', V = 34, c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), sida = new THREE.Vector3(1, 0, 0);
  const stickat = (vag: V3[], ts: readonly (readonly [t: number, farg: string])[], r: (t: number, v: number) => number): G => {
    const k = new THREE.CatmullRomCurve3(vag.map((p) => new THREE.Vector3(...p))), f: number[] = [];
    const rader = ts.map(([t, farg]) => { const p = k.getPointAt(t), T = k.getTangentAt(t); a.copy(sida).addScaledVector(T, -sida.dot(T)).normalize(); b.crossVectors(T, a); return Array.from({ length: V + 1 }, (_, j): V3 => { const v = -(j / V) * 2 * P, q = r(t, v), [x, y] = [cos(v) * q, sin(v) * q]; f.push(...c.set(farg).toArray()); return [p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y]; }); });
    const g = hud(rader, false, false);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(f), 3)).deleteAttribute('uv');
    return kantad(g);
  };
  // Där två ränder möts ligger två rader på samma plats, en i varje färg, så att kanten blir skarp.
  const granser = [0, ...Array.from({ length: 9 }, (_, i) => (i + 0.7) / 9.2), 1], rander = granser.slice(1).flatMap((t1, i) => [granser[i], (granser[i] + t1) / 2, t1].map((t) => [t, i % 2 ? VIT : BLA] as const));
  const kulle = stickat([[0, 0.12, 0], [0, 0.55, 0], [0.05, 0.98, 0.02], [0.26, 1.3, 0.05], [0.56, 1.36, 0.1], [0.8, 1.2, 0.16]], rander, (t) => 0.88 * Math.min(1, 0.93 + t * 0.4) * (1 - Math.max(0, t - 0.34) ** 1.35 * 1.62));
  const kant = stickat([[0, 0.02, 0], [0, 0.16, 0], [0, 0.32, 0], [0, 0.47, 0]], [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((t) => [t, MORK] as const), (t, v) => (0.94 + 0.07 * Math.max(0, sin(t * P)) ** 0.5) * (1 + 0.02 * cos(v * 17)));
  const tofs = Array.from({ length: 46 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 46, r = Math.sqrt(1 - y * y), v = i * 2.4, ut = new THREE.Vector3(cos(v) * r, y, sin(v) * r); return kantad(boll(0.062, i % 5 ? VIT : '#6f9bd6', 6).scale(1, 2.5, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ut)).translate(0.98 + ut.x * 0.27, 0.98 + ut.y * 0.27, 0.2 + ut.z * 0.27) as G, 0.8); });
  return sak(ihop([kulle, kant, ...tofs, kantad(pa(boll(0.27, '#dfe8f4', 10), 0.98, 0.98, 0.2), 0)].map((q) => q.scale(S, S, S))), 0.03);
});

/** Paraplyet från stranden: orange med stora vita prickar och krok av trä. Toppen är i origo och skaftet går rakt ner. `oppna(0)` är hopfällt och `oppna(1)` uppfällt. */
export class Paraply {
  static readonly langd = 2;
  readonly g = new THREE.Group();
  private tak: THREE.Object3D;
  constructor() {
    const R = 1.3, H = 0.56, ribb = (a: number) => Math.abs(sin(a * 4)), yta = (s: number, a: number, in_ = 0): V3 => { const r = R * s * (1 - 0.06 * ribb(a) * s * s); return [cos(a) * r, -H * s ** 2.05 + 0.06 * ribb(a) * s * s - in_, sin(a) * r]; };
    const duk = (in_: number, farg: (a: number) => string, vand: boolean): G => {
      const N = 48, M = 9, g = hud(Array.from({ length: M + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j): V3 => yta(Math.max(0.001, i / M), ((vand ? j : N - j) / N) * 2 * P, in_))), false, false), f = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
      for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) c.set(farg(((vand ? j : N - j) / N) * 8)).toArray(f, (i * (N + 1) + j) * 3);
      g.setAttribute('color', new THREE.BufferAttribute(f, 3)).deleteAttribute('uv');
      return kantad(g, in_ ? 0 : 1);
    };
    const prickar = ([[0.24, 4, 0.115, 0.25], [0.52, 8, 0.14, 0.5], [0.83, 12, 0.15, 0.25]] as const).flatMap(([s, antal, stor, fram]) => Array.from({ length: antal }, (_, i) => { const a = ((i + fram) / antal) * 2 * P, p = new THREE.Vector3(...yta(s, a)), n = new THREE.Vector3(cos(a) * s * 0.9, 1, sin(a) * s * 0.9).normalize(); return kantad(prick(p.addScaledVector(n, 0.008), n, stor, MATTES.vit, 12), 0); }));
    this.tak = sak(ihop([duk(0, (a) => (Math.abs(a - Math.round(a)) < 0.05 ? MATTES.mork : MATTES.orange), false), duk(0.035, () => MATTES.mork, true), ...prickar]), 0.03);
    const krok: V3[] = [[0, -1.62, 0], [0, -1.84, 0], [0.05, -1.97, 0], [0.18, -2.02, 0], [0.3, -1.94, 0], [0.32, -1.82, 0]];
    this.g.add(this.tak, sak(ihop([kantad(pa(cyl(0.032, 0.032, 1.7, '#e9edf2', 10), 0, -0.8, 0)), kantad(ror(krok, 0.06, MATTES.tra, 16, 10)), kantad(pa(ring(0.062, 0.022, '#ffc933'), 0, -1.63, 0, [P / 2, 0, 0]), 0.6), kantad(pa(piller(0.04, 0.12, MATTES.tra), 0, 0.06, 0))]), 0.026));
  }
  oppna(f: number) {
    this.tak.scale.set(blanda(0.13, 1, f), blanda(2.15, 1, f), blanda(0.13, 1, f));
  }
}

/** Tygkassen: randig och mjuk, öppen upptill, med två handtag. Botten i y = 0. */
export const KASSE = { b: 1.3, h: 1.12, d: 0.72, grepp: 1.62 } as const;
export const kassen = delad((): THREE.Object3D => {
  const { b, h, d } = KASSE, N = 40, MORK = '#14253d', oval = (w: number, dj: number, y: number, bukt = 0): V3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P, c = cos(a), s = sin(a), k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3); return [c * k * w, y + bukt * (c * c - 0.5), s * k * dj]; });
  const bredd = (f: number) => (b / 2) * (0.86 + 0.14 * sin(Math.min(1, f * 1.5) * P * 0.5)), djup = (f: number) => (d / 2) * (0.86 + 0.2 * sin(f * P) - 0.1 * f), rader: V3[][] = [oval(0.02, 0.02, 0.005), oval(b * 0.36, d * 0.36, 0.01)];
  const farger: string[] = [HUSSES.mork, HUSSES.mork], RANDER = 7;
  for (let i = 0; i < RANDER; i++) for (const q of [0.002, 0.5, 0.998]) { const f = (i + q) / RANDER; rader.push(oval(bredd(f), djup(f), 0.05 + (h - 0.05) * f, 0.1 * f * f)); farger.push(i === RANDER - 1 ? HUSSES.mork : i % 2 ? HUSSES.bla : HUSSES.vit); }
  for (const [k, y] of [[0.95, h - 0.005], [0.9, h - 0.03], [0.86, h * 0.62], [0.02, h * 0.56]] as const) { rader.push(oval((b / 2) * k, (d / 2) * k * 0.95, y, y > h * 0.9 ? 0.1 : 0.02)); farger.push(k > 0.92 ? HUSSES.mork : MORK); }
  const tyg = hud(rader, true, false), f = new Float32Array(tyg.attributes.position.count * 3), c = new THREE.Color(), rad = tyg.attributes.position.count / rader.length;
  rader.forEach((_, i) => { c.set(farger[i]); for (let j = 0; j < rad; j++) c.toArray(f, (i * rad + j) * 3); });
  tyg.setAttribute('color', new THREE.BufferAttribute(f, 3)).deleteAttribute('uv');
  const tag = [-1, 1].map((s) => kantad(ror([[-0.32, h * 0.72, s * d * 0.5], [-0.33, h, s * d * 0.45], [-0.24, h + 0.42, s * 0.16], [0, h + 0.56, s * 0.1], [0.24, h + 0.42, s * 0.16], [0.33, h, s * d * 0.45], [0.32, h * 0.72, s * d * 0.5]], 0.05, HUSSES.mork, 26, 8), 0.9));
  // Vita knappar där handtagen sitter fast.
  const knappar = [-1, 1].flatMap((s) => [-0.32, 0.32].map((x) => kantad(pa(boll(0.062, HUSSES.vit, 9), x, h * 0.75, s * d * 0.51, [0, 0, 0], [1, 1, 0.5]), 0.7)));
  return sak(ihop([kantad(tyg), ...tag, ...knappar]), 0.034);
});

/** Ett stickat band med ränder och fransar i ena änden, längs en väg. */
function band(vag: V3[], halv: number, tjock: number, rander: number, upp: V3, frans = true): G[] {
  const k = new THREE.CatmullRomCurve3(vag.map((p) => new THREE.Vector3(...p))), N = rander * 4, M = 10, u = new THREE.Vector3(...upp), farger: string[] = [];
  const tvar = (s: number) => { const t = k.getTangentAt(s), w = new THREE.Vector3().crossVectors(u, t).normalize(); return { p: k.getPointAt(s), t, w, n: new THREE.Vector3().crossVectors(t, w) }; };
  const rader = Array.from({ length: N + rander }, (_, i) => { const r = floor(i / 5), q = [0.002, 0.25, 0.5, 0.75, 0.998][i % 5], { p, w, n } = tvar(Math.min(1, (r + q) / rander)); farger.push(r % 2 ? HUSSES.vit : HUSSES.bla); return Array.from({ length: M + 1 }, (_, j): V3 => { const a = -(j / M) * 2 * P, x = cos(a) * halv, y = sin(a) * tjock; return [p.x + w.x * x + n.x * y, p.y + w.y * x + n.y * y, p.z + w.z * x + n.z * y]; }); });
  const g = hud(rader, false, false), f = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
  rader.forEach((r, i) => { c.set(farger[i]); r.forEach((_, j) => c.toArray(f, (i * (M + 1) + j) * 3)); });
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)).deleteAttribute('uv');
  const { p, t, w } = tvar(1);
  return [kantad(g), ...(frans ? Array.from({ length: 5 }, (_, i) => { const a = p.clone().addScaledVector(w, (i - 2) * halv * 0.42), b = a.clone().addScaledVector(t, 0.13 + (i % 2) * 0.03); return kantad(ror([a.toArray() as V3, b.toArray() as V3], tjock * 0.55, i % 2 ? HUSSES.vit : HUSSES.bla, 2, 6), 0.6); }) : [])];
}
/** Halsduken som den sitter på husse: ett varv runt halsen och två ändar som hänger på bröstet. Halsens mitt i origo. */
export function halsduken(): THREE.Object3D {
  const varv = Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * P * 1.04; return [sin(a) * 0.3, 0.02 + cos(a) * -0.05 + i * 0.004, cos(a) * 0.29]; });
  return sak(ihop([...band(varv, 0.1, 0.085, 11, [0.02, 1, 0.01], false), ...band([[0.06, 0, 0.3], [0.13, -0.18, 0.4], [0.17, -0.5, 0.43], [0.2, -0.86, 0.43]], 0.125, 0.045, 7, [0, 0.1, 1]), ...band([[0.02, 0, 0.31], [-0.07, -0.16, 0.41], [-0.1, -0.4, 0.44], [-0.13, -0.62, 0.45]], 0.125, 0.045, 5, [0, 0.1, 1])]), 0.026);
}
/** Halsduken hoprullad och slängd över kanten, som den ligger i kassen eller på marken. */
export const halsdukLost = delad((): THREE.Object3D => sak(ihop([...band([[-0.5, 0.1, 0.22], [-0.2, 0.12, -0.24], [0.2, 0.13, -0.2], [0.34, 0.16, 0.14], [0, 0.22, 0.24], [-0.2, 0.26, 0], [0.1, 0.24, -0.12], [0.5, 0.12, 0.1], [0.72, 0.08, 0.4]], 0.15, 0.055, 15, [0, 1, 0.02])]), 0.026));

/** Husses termosmugg, med lock, öra och ränder. Botten i y = 0. */
export const muggen = delad((): THREE.Object3D => {
  const H = 0.62, r = (f: number) => 0.215 + 0.03 * f;
  const kropp = svarv([[0.19, 0], [0.215, 0.02], ...randigt(r, H - 0.08, 5, 0.04), [0.25, H - 0.03], [0.24, H], [0, H]], (_x, y) => (y < 0.04 || y > H - 0.04 ? HUSSES.mork : floor(((y - 0.04) / (H - 0.08)) * 5) % 2 ? HUSSES.vit : HUSSES.bla), 28);
  const lock = svarv([[0.265, H], [0.272, H + 0.03], [0.255, H + 0.08], [0.1, H + 0.115], [0, H + 0.12]], (_x, y) => (y > H + 0.09 ? '#2a5288' : HUSSES.mork), 28);
  return sak(ihop([kantad(kropp), kantad(lock), kantad(pa(boll(0.045, HUSSES.vit, 10), 0, H + 0.13, 0.03), 0.7), kantad(pa(piller(0.038, 0.06, HUSSES.vit), 0, H + 0.13, -0.12, [-0.3, 0, 0]), 0.7), kantad(ror([[0.22, H * 0.78, 0], [0.36, H * 0.8, 0], [0.43, H * 0.64, 0], [0.43, H * 0.42, 0], [0.34, H * 0.26, 0], [0.2, H * 0.28, 0]], 0.036, HUSSES.mork, 22, 9), 0.8)]), 0.026);
});

/** En sak som är skalad till människornas storlek, med mitten eller foten i origo. */
const lagom = (o: THREE.Object3D, s: number, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => { const g = new THREE.Group(); o.scale.setScalar(s); o.position.set(...p); o.rotation.set(...rot); g.add(o); return g; };
/** Husses handske med muddens kant i origo och fingrarna uppåt, och hans stövel med hälen i origo och tån åt +z. */
export const SAK = {
  handske: delad(() => lagom(byggHandske(), 0.3, [0, 0, 0.066], [-P / 2, 0, 0])),
  stovel: delad(() => lagom(byggStovel(), 0.4)),
  mossa: () => lagom(mossan(), 1),
  halsduk: () => lagom(halsdukLost(), 1),
  mugg: () => lagom(muggen(), 1),
} as const;

/** Ringen som skuggan under en sak: en mörk oval som tonar ut. */
export function skuggflack(r: number, styrka = 0.34): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { styrka: { value: styrka } }, vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float styrka;varying vec2 vP;void main(){float a=(1.-smoothstep(.45,1.,length(vP)))*styrka;if(a<.01)discard;gl_FragColor=vec4(.05,.03,.12,a);}`,
  }));
  m.renderOrder = 1;
  return m;
}
