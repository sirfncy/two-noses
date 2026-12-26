import * as THREE from 'three';
import { AVSATS, KOLVAR, KUGGAR, LAS, LINOR } from '../../regler/kontor/laset';
import { SISTA } from '../../regler/kontor/trappan';
import { boll, brada, cyl, farga, glsl, ihop, lada, malat, malatMaterial, pa, prick, ring, ror, sak, svarv } from '../former';
import { Visare } from '../pilar';
import { tassmarke, VEMFARG } from '../ringar';
import { darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { dorrbild, HANGE } from './dorrvy';
import { P, type G, type V3 } from './form';
import { Stel } from './stel';

/**
 * Den sista dörrens lås. Utifrån är det en kista av mässing med ett nyckelhål som det lyser ur. När den lilla har krupit in öppnar sig framsidan, och då syns hela urverket i genomskärning:
 * tre kolvar på fjädrar, tre kugghjul att springa på och överst den tunga regeln. Varje lina går från sin kolv, upp genom taket, ut över en arm och ner till den stora.
 */
const { sin, cos, max, min, abs } = Math, GULD = '#f0b93f', LJUS = '#ffd877', MORK = '#a8702a', STAL = '#cdd5e2', SKUGG = '#5a3d52', INNER = '#8fbdb8', REP = '#f3e6c8';
/** Kistans framsida och baksida. Den sitter utanpå dörrbladet. */
const FRAM = -945.9, BAK = -946.72, MITT = (FRAM + BAK) / 2, TOPP = 12.68, BOTTEN = 8.12, X0 = LAS.x0 - 0.2, X1 = LAS.x1 + 0.2;
/** Nyckelhålet: rundningen och skåran under den. */
export const HALET = { x: LAS.hal, y: 9.34, r: 0.46, ner: 8.44 } as const;
/** Så långt en kolv lyfts, var knoppen hänger när kolven är uppe, och hur mycket högre den hänger när den är nere: i gången, och när kugghjulen har spänt linorna. */
const LYFT = 1.05, KNOPP = 6.75, HANG = [0.85, 1.55] as const;
/** Regeln: längd, var vänsteränden är när dörren är låst, höjd och hur långt den dras. */
const REGEL = { l: 6, x: -0.95, y: 11.95, z: -946.52, drag: 1.86 } as const;
const HJULY = LAS.hjul - 0.6, ARM = 12.98;

/** Märket på en kolv och på linans knopp: en rund prick, en ruta och en trekant. Den tjocka linan har en stång. */
function market(k: number, s: number, f = '#fff6e2'): G {
  if (k === 0) return cyl(0.5 * s, 0.5 * s, 0.1, f, 18).rotateX(P / 2);
  if (k === 1) return brada(0.82 * s, 0.82 * s, 0.1, f).rotateZ(P / 4);
  if (k === 2) return cyl(0.64 * s, 0.64 * s, 0.1, f, 3).rotateX(P / 2).rotateZ(P).translate(0, -0.08 * s, 0);
  return ihop([lada(1.25 * s, 0.42 * s, 0.1, f, 0.03), pa(lada(0.3 * s, 0.8 * s, 0.1, f, 0.03), -0.45 * s, 0, 0)]);
}
/** Ett kugghjul i bildens plan, med runda hål målade i skivan. */
function kugghjul(R: number, tander: number, d: number, f: string, hal = 5, ljus = LJUS, mork = MORK, skugg = SKUGG): G {
  const del: G[] = [pa(cyl(R - 0.09, R - 0.09, d, f, 30), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(R * 0.3, R * 0.3, d + 0.1, ljus, 18), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(R * 0.12, R * 0.12, d + 0.14, mork, 10), 0, 0, 0, [P / 2, 0, 0]), pa(ring(R - 0.15, 0.03, ljus, P * 2, [5, 30]), 0, 0, d / 2)];
  for (let i = 0; i < tander; i++) { const a = (i / tander) * P * 2; del.push(pa(brada(0.2, (R * 1.7) / tander, d * 0.92, f), cos(a) * (R - 0.09), sin(a) * (R - 0.09), 0, [0, 0, a])); }
  for (let i = 0; i < hal; i++) { const a = (i / hal) * P * 2 + 0.3; del.push(pa(cyl(R * 0.16, R * 0.16, 0.03, skugg, 14), cos(a) * R * 0.58, sin(a) * R * 0.58, d / 2, [P / 2, 0, 0])); }
  return ihop(del);
}
/** En kolv: huvudet som spärrar gången, stången mellan kugghjulen, och huvudet på våningen ovanför. Origo är där det nedre huvudet slutar. */
function kolven(k: number): G {
  const huvud = (y: number): G[] => [
    pa(svarv([[0, 0], [0.1, 0.01], [0.17, 0.07], [0.2, 0.18], [0.2, 0.72], [0.15, 0.82], [0, 0.82]], STAL, 18), 0, y, 0), pa(cyl(0.225, 0.225, 0.4, '#fff6e2', 18), 0, y + 0.46, 0), pa(cyl(0.235, 0.235, 0.32, VEMFARG.klibb, 18), 0, y + 0.46, 0), pa(market(k, 0.27), 0, y + 0.46, 0.225),
  ];
  return ihop([...huvud(0), pa(cyl(0.07, 0.07, 1.3, '#aab4c6', 10), 0, 1.4, 0), ...huvud(2.05)]);
}
/** En spiralfjäder, en enhet hög. Den trycks ihop i höjdled. */
const fjadern = (): G => ror(Array.from({ length: 57 }, (_, i): V3 => { const a = (i / 8) * P * 2; return [cos(a) * 0.17, i / 56, sin(a) * 0.17]; }), 0.034, '#e8edf5', 84, 5);
/** Haken som håller en kolv nere. Origo är där den vrider sig. */
const haken = (): G => ihop([pa(cyl(0.13, 0.13, 0.2, LJUS, 14), 0, 0, 0, [P / 2, 0, 0]), pa(lada(0.52, 0.15, 0.13, VEMFARG.skall, 0.05), -0.24, 0, 0), pa(lada(0.15, 0.3, 0.13, VEMFARG.skall, 0.05), -0.46, -0.1, 0), pa(lada(0.26, 0.13, 0.13, VEMFARG.skall, 0.05), 0.18, 0.05, 0, [0, 0, 0.5])]);
/** Spärren under regeln: en tung klack som går upp i hacket. Origo är där den vrider sig, till höger. */
const sparren = (): G => ihop([pa(cyl(0.17, 0.17, 0.3, LJUS, 16), 0, 0, 0, [P / 2, 0, 0]), pa(lada(0.78, 0.2, 0.22, VEMFARG.skall, 0.08), -0.36, 0, 0), pa(lada(0.24, 0.42, 0.22, VEMFARG.skall, 0.07), -0.66, 0.17, 0), pa(prick(new THREE.Vector3(), new THREE.Vector3(0, 0, 1), 0.07, '#fff6e2'), -0.36, 0, 0.12)]);
/** Regeln: en tung stång av stål med tre hack på undersidan. Origo är vänsteränden. */
function regeln(): G {
  const l = REGEL.l, del: G[] = [pa(lada(l, 0.46, 0.28, STAL, 0.1), l / 2, 0, 0), pa(ring(0.17, 0.055, GULD, P * 2, [7, 18]), -0.1, 0, 0), pa(lada(0.5, 0.54, 0.34, GULD, 0.1), 0.34, 0, 0), pa(lada(0.36, 0.54, 0.34, GULD, 0.1), l - 1.3, 0, 0)];
  for (const n of [0, 1, 2]) { const x = SPARR - 0.66 - REGEL.x + (n * REGEL.drag) / 3; del.push(pa(brada(0.3, 0.26, 0.3, SKUGG), x, -0.13, 0)); }
  return ihop(del);
}
const SPARR = 3.08;
/** Knoppen den stora drar i, med samma märke som kolven. */
const knoppen = (k: number, r: number): G => ihop([boll(r, VEMFARG.klibb, 18), pa(svarv([[r * 0.75, 0], [r * 0.6, 0.12], [0.09, 0.22], [0, 0.22]], '#fff6e2', 14), 0, r * 0.72, 0), pa(cyl(r * 0.8, r * 0.8, 0.14, '#fff6e2', 20), 0, 0, r * 0.86, [P / 2, 0, 0]), pa(market(k, r * 1.02, '#a8590f'), 0, 0, r * 0.98 + 0.05)]);
/** En arm som skjuts ut ur kistan i fyra led, med linan ovanpå. Origo är vid kistan, och den är en enhet lång. */
const armen = (r: number): G => ihop([...[0, 1, 2, 3].map((i) => pa(cyl(r * (1.35 - i * 0.2), r * (1.35 - i * 0.2), 0.26, i % 2 ? LJUS : GULD, 12), 0, -0.16, 0.13 + i * 0.245, [P / 2, 0, 0])), pa(cyl(0.04, 0.04, 1, REP, 6), 0, 0.13, 0.5, [P / 2, 0, 0])]);
const trissan = (r: number): G => ihop([pa(cyl(r, r, 0.12, GULD, 18), 0, 0, 0, [0, 0, P / 2]), pa(cyl(r * 0.45, r * 0.45, 0.18, MORK, 12), 0, 0, 0, [0, 0, P / 2]), ...[-1, 1].map((s) => pa(cyl(r * 1.12, r * 1.12, 0.03, LJUS, 18), s * 0.075, 0, 0, [0, 0, P / 2])), pa(lada(0.28, 0.12, 0.12, MORK, 0.04), 0, -r * 0.4, -0.02)]);

const o = new THREE.Object3D(), va = new THREE.Vector3(), vb = new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0), qv = new THREE.Quaternion();

export function laset({ vy, k, liten, stor }: Scen): Del {
  const q = k.las, HH = vy.v.hundar, kista = new THREE.Group();
  kista.position.set(-HANGE.x, 0, -HANGE.z);
  dorrbild.nu!.blad.add(kista);
  // ---------- Kistan: ramen, och insidan som syns när framsidan öppnas ----------
  const h = TOPP - BOTTEN, y = (TOPP + BOTTEN) / 2, x = (X0 + X1) / 2, b = X1 - X0, d = FRAM - BAK, ram: G[] = [
    pa(lada(b, 0.24, d, GULD, 0.07), x, TOPP - 0.12, MITT), pa(lada(b, 0.23, d, GULD, 0.07), x, BOTTEN + 0.115, MITT), pa(lada(0.22, h, d, GULD, 0.07), X0 + 0.1, y, MITT), pa(lada(0.22, h, d, GULD, 0.07), X1 - 0.1, y, MITT),
    ...[-1, 1].flatMap((s) => [pa(lada(b + 0.24, 0.22, 0.14, LJUS, 0.06), x, y + s * (h / 2 - 0.05), FRAM), pa(lada(0.22, h + 0.2, 0.14, LJUS, 0.06), x + s * (b / 2 - 0.02), y, FRAM)]),
    ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [pa(cyl(0.27, 0.27, 0.16, GULD, 18), x + sx * (b / 2 - 0.03), y + sy * (h / 2 - 0.05), FRAM + 0.03, [P / 2, 0, 0]), pa(boll(0.13, LJUS, 12), x + sx * (b / 2 - 0.03), y + sy * (h / 2 - 0.05), FRAM + 0.12)])),
    ...KOLVAR.map((kx) => pa(cyl(0.16, 0.2, 0.14, MORK, 14), kx, TOPP + 0.05, -946.2)), pa(cyl(0.16, 0.2, 0.14, MORK, 14), LINOR.x[3], TOPP + 0.05, -946.2),
  ];
  const ramen = sak(ihop(ram), 0.045);
  // Regelns hål i högra väggen, och beslaget på karmen som den går in i.
  const inre = sak(ihop([
    pa(brada(b - 0.3, h - 0.3, 0.06, INNER), x, y, BAK + 0.03), pa(brada(b - 0.3, 0.05, d - 0.1, '#c98f4a'), x, LAS.golv - 0.02, MITT),
    // Kuggstången han klättrar i, längs vänsterväggen.
    pa(lada(0.12, 2.1, 0.5, MORK, 0.04), LAS.x0 + 0.05, 9.4, LAS.z), ...Array.from({ length: 11 }, (_, i) => pa(lada(0.17, 0.09, 0.44, LJUS, 0.03), LAS.x0 + 0.13, 8.5 + i * 0.18, LAS.z)),
    // Axlarna bakom kugghjulen, fästet till spärren och gejderna runt regeln.
    ...KUGGAR.map((gx) => pa(cyl(0.1, 0.1, 0.4, MORK, 10), gx, HJULY, BAK + 0.2, [P / 2, 0, 0])), ...[-0.3, 1.3].map((gx) => pa(lada(0.2, 0.74, 0.42, MORK, 0.06), gx, REGEL.y, REGEL.z)),
    pa(lada(0.24, 0.5, 0.3, MORK, 0.06), SPARR + 0.1, 11.42, REGEL.z), pa(cyl(0.12, 0.12, 0.16, GULD, 14), -2.96, REGEL.y, REGEL.z, [P / 2, 0, 0]),
  ]), 0.035);
  // Där inne lyser det varmt, från nyckelhålets andra sida.
  const glans = { value: 0 }, ljust = malatMaterial('lasinne', 'diffuseColor.rgb*=1.+glans;', { huvud: 'uniform float glans;\n', uniformer: { glans } });
  inre.traverse((m) => { m.castShadow = m.receiveShadow = false; if (!m.userData.kontur && m instanceof THREE.Mesh) m.material = ljust; });
  // Nyckelhålet på andra sidan. Därifrån lyser det, och det syns genom hålet även när låset är stängt.
  const glod = new THREE.Mesh(new THREE.ShapeGeometry(halform(0.72), 14), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false }));
  glod.position.set(HALET.x, HALET.y, BAK + 0.075);
  // Framsidan. Den öppnar sig från nyckelhålet, med en ljus kant som är riven som papper.
  const lucka = { value: 0 }, skiva = new THREE.Shape();
  skiva.moveTo(X0 + 0.1, BOTTEN + 0.1); skiva.lineTo(X1 - 0.1, BOTTEN + 0.1); skiva.lineTo(X1 - 0.1, TOPP - 0.1); skiva.lineTo(X0 + 0.1, TOPP - 0.1); skiva.closePath();
  const halet = new THREE.Path(halform(1).getPoints(16).map((p) => p.add(new THREE.Vector2(HALET.x, HALET.y))));
  skiva.holes.push(halet);
  const flat = new THREE.ExtrudeGeometry(skiva, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, FRAM - 0.13);
  const RX = -0.75, RY = 10.4, front = ihop([
    farga(flat, '#e2a935'), pa(ring(1.62, 0.09, LJUS, P * 2, [6, 44]), RX, RY, FRAM - 0.02), pa(ring(1.2, 0.05, MORK, P * 2, [5, 40]), RX, RY, FRAM - 0.02), pa(ring(0.42, 0.07, LJUS, P * 2, [6, 24]), RX, RY, FRAM - 0.01),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * P * 2; return pa(brada(0.3, 0.34, 0.08, LJUS), RX + cos(a) * 1.76, RY + sin(a) * 1.76, FRAM - 0.02, [0, 0, a]); }),
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * P * 2 + 0.2; return pa(brada(0.66, 0.12, 0.06, MORK), RX + cos(a) * 0.82, RY + sin(a) * 0.82, FRAM - 0.02, [0, 0, a]); }),
    // Beslaget runt nyckelhålet.
    ...ramenRunt(), ...[[2.72, 11.35], [2.72, 11.95], [1.75, 11.95], [-2.85, 8.75], [-2.85, 12.05]].map(([px, py]) => pa(boll(0.09, LJUS, 10), px, py, FRAM - 0.02, [0, 0, 0], [1, 1, 0.5])),
  ]);
  const frontfarg = malatMaterial('laslock', `float ro=length((vQ.xy-vec2(${HALET.x.toFixed(2)},${HALET.y.toFixed(2)}))*vec2(1.,1.2))+((n3(vQ*1.5)-.5)*.5+(n3(vQ*5.)-.5)*.16)*min(1.,lucka);
if(lucka>.02){if(ro<lucka)discard;diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#fffaf0')},1.-smoothstep(lucka+.07,lucka+.13,ro));}
`, { huvud: 'uniform float lucka;\n', uniformer: { lucka } });
  const lock = new THREE.Mesh(front, frontfarg);
  lock.receiveShadow = true;
  kista.add(ramen, inre, glod, lock);

  // ---------- Allt som rör sig ----------
  const I = { kolv: 0, fjader: 3, lina: 6, hjul: 9, bak: 12, oro: 16, sparr: 17, hak: 18, lucka: 20 } as const;
  const inne = new Stel(null, [
    ...[0, 1, 2].map(kolven), ...[0, 1, 2].map(fjadern), ...[0, 1, 2].map(() => cyl(0.04, 0.04, 1, REP, 6).translate(0, 0.5, 0)),
    ...['#f0b93f', '#e8a32c', '#f0b93f'].map((f) => kugghjul(0.62, 12, 0.5, f)),
    ...([[0.95, 18, 6], [0.5, 10, 4], [0.72, 14, 5], [0.42, 9, 4]] as const).map(([R, t, n]) => kugghjul(R, t, 0.1, '#7aa8a6', n, '#6b9896', '#6b9896', '#5f8a8a')),
    // Oron: ett tunt hjul med tre ekrar som slår fram och tillbaka.
    ihop([ring(0.44, 0.045, LJUS, P * 2, [6, 32]), ...[0, 1, 2].map((i) => pa(brada(0.86, 0.06, 0.05, LJUS), 0, 0, 0, [0, 0, (i * P) / 3])), pa(cyl(0.09, 0.09, 0.14, '#e63f52', 12), 0, 0, 0, [P / 2, 0, 0])]),
    sparren(), haken(), haken(),
    // Avsatsen under spärren, som är en lucka.
    ihop([pa(lada(0.84, 0.12, 0.66, LJUS, 0.05), -0.4, -0.06, 0), pa(cyl(0.08, 0.08, 0.7, MORK, 10), 0, -0.06, 0, [P / 2, 0, 0])]),
  ], 0, 0, 0.032);
  const U = { arm: 0, trissa: 4, lina: 8, knopp: 12, regel: 16, drag: 17, upp: 18 } as const, R3 = 0.36;
  const ute = new Stel(null, [
    ...[0, 1, 2, 3].map((n) => armen(n > 2 ? 0.15 : 0.12)), ...[0, 1, 2, 3].map((n) => trissan(n > 2 ? 0.22 : 0.18)), ...[0, 1, 2, 3].map((n) => cyl(n > 2 ? 0.075 : 0.045, n > 2 ? 0.075 : 0.045, 1, n > 2 ? '#e2c38f' : REP, 8).translate(0, 0.5, 0)),
    ...[0, 1, 2].map((n) => knoppen(n, 0.29)), knoppen(3, R3), regeln(), cyl(0.06, 0.06, 1, '#e2c38f', 8).translate(0, 0.5, 0), cyl(0.06, 0.06, 1, '#e2c38f', 8).translate(0, 0.5, 0),
  ], 0, 0, 0.038);
  kista.add(inne.g, ute.g);
  // Armarna sticker långt ut och skulle lägga breda skuggor tvärs över hela låset.
  ute.g.children[0].castShadow = false;
  inne.g.children[0].castShadow = false;
  (inne.g.children[0] as THREE.Mesh).material = ljust;

  // ---------- Det som visar vad var och en ska göra ----------
  const knopplats = [0, 1, 2, 3].map((n) => new THREE.Vector3(LINOR.x[n], 12, LINOR.z));
  [0, 1, 2].forEach((n) => vy.grepp.set(`lina${n}`, () => ({ p: knopplats[n].toArray(), r: 0.26, ut: 0.45 })));
  vy.grepp.set('regeln', () => ({ p: knopplats[3].toArray(), r: 0.32, ut: 0.45 }));
  const bt = SISTA.bok.topp, platser = [0, 1, 2, 3].map((n) => new Tassplats(vy, 'klibb', LINOR.x[n], bt, LINOR.stor, n > 2 ? 'klick' : 'hall', 0.74, 1.02));
  const hopp = new THREE.Mesh(tassmarke('skall', 0.9), malat), pil = new Visare('skall'), pilK = new Visare('klibb'), tryckL = knappover(vy, 'skall', 0, 0, 0, 0.42), tryckS = knappover(vy, 'klibb', 0, 0, 0, 0.5);
  vy.rot.add(pil.g, pilK.g, hopp);

  // Där inne är ringen på golvet dold av ramen. Därför har den lilla sin blå ring runt sig, med en ljus skiva i, så att den syns mot allt mörkt och brunt.
  const runtom = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { farg: { value: new THREE.Color(VEMFARG.skall) }, styrka: { value: 0 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 farg;uniform float styrka;varying vec2 vP;void main(){float d=length(vP),r=1.-smoothstep(.05,.085,abs(d-.92)),s=1.-smoothstep(.86,.93,d);vec3 f=mix(vec3(1.,.97,.86),farg,r);float a=max(r,s*.78)*styrka;if(a<.01)discard;gl_FragColor=vec4(f,a);\n#include <colorspace_fragment>\n}',
  }));
  runtom.visible = false;
  vy.rot.add(runtom);
  const hoj = [1, 1, 1, 1], fas = [0, 0, 0], syn = { fram: 0, lucka: 0, slag: 9, skram: 9, snurr: 0, hak: [0, 0] };
  /** En lina mellan två punkter. */
  const spann = (s: Stel, n: number, a: THREE.Vector3, c: THREE.Vector3) => { const l = va.copy(c).sub(a).length(); s.stall(n, a, qv.setFromUnitVectors(UPP, va.divideScalar(l || 1)), [1, max(0.001, l), 1]); };
  return {
    rita(bild, t, dt) {
      if (!nara(vy, -468, SISTA.z, 0, 14)) return;
      const L = HH[liten], S = HH[stor], uppe = HH.every((w) => w.y > 5.2), iLaset = q.inne;
      // Armarna skjuts ut när båda är nästan uppe, och åker in igen när låset är klart.
      syn.fram = klam(syn.fram + ((uppe || iLaset) && q.del < 5 ? dt / 1.1 : -dt / 0.7));
      syn.lucka = klam(syn.lucka + (iLaset ? dt / 0.75 : -dt / 0.6));
      syn.slag += dt;
      syn.skram += dt;
      lucka.value = syn.lucka <= 0 ? 0 : 0.5 + mjuk(syn.lucka) ** 1.3 * 7.6;
      const oppet = syn.lucka > 0;
      glans.value = 0.75 * mjuk(syn.lucka);
      // Ramen får inte skugga den lilla där inne, och hela dörren blir ljusare när låset står öppet.
      ramen.children[0].castShadow = !oppet;
      bild.luft.intensity += 0.32 * mjuk(syn.lucka);
      inne.g.visible = oppet;
      lock.visible = syn.lucka < 0.995;
      const skak = (abs(darr(syn.slag, 30, 5)) + abs(darr(syn.skram, 26, 6)) * 0.6 + (q.del === 4 ? 0.5 : 0)) * 0.03;
      kista.position.set(-HANGE.x + sin(t * 61) * skak, sin(t * 47) * skak, -HANGE.z);

      // ---------- Linorna, knopparna och armarna ----------
      const ut = mjuk(syn.fram, 0, 0.5), ner = klam((syn.fram - 0.42) / 0.58), studs = ner >= 1 ? 1 : 1 - (1 - ner) ** 2 * cos(ner * 9), spand = mot(hoj[3], q.del === 2 ? 1 : 0, 4, dt);
      hoj[3] = spand;
      const langd = 0.1 + ut * (LINOR.z + 0.12 - FRAM), zUt = FRAM + langd;
      for (const n of [0, 1, 2, 3]) {
        const lx = LINOR.x[n], kp = knopplats[n], drar = n < 3 ? q.hallen === n : q.ryck > 0;
        ute.stall(U.arm + n, [lx, ARM - 0.02, FRAM - 0.05], [0, 0, 0], [1, 1, langd + 0.05]);
        ute.stall(U.trissa + n, [lx, ARM - 0.05, zUt]);
        // Knoppen följer kolven: är kolven uppe hänger den lågt.
        const lyft = n < 3 ? q.lyft[n] : 0.35 + (q.ryck > 0 ? sin((1 - q.ryck / 0.4) * P) * 0.5 : 0), hang = n < 3 ? HANG[0] + (HANG[1] - HANG[0]) * spand : 0.9;
        const my = KNOPP + (1 - lyft) * hang, vila = ARM - 0.55, ky = vila + (my - vila) * klam(studs, 0, 1.15);
        // Håller hon i den är linan spänd snett ut mot svansen.
        kp.x = mot(kp.x, lx + (drar ? 0 : sin(t * 1.3 + n * 2) * 0.03 * ner), 14, dt);
        kp.y = drar ? mot(kp.y, ky, 26, dt) : ky + sin(t * 1.7 + n) * 0.02 * ner;
        kp.z = mot(kp.z, zUt + 0.1 + (drar ? 0.42 : 0), 16, dt);
        ute.stall(U.knopp + n, kp, [0, 0, drar ? sin(t * 31) * 0.05 : sin(t * 1.3 + n * 2) * 0.06]);
        spann(ute, U.lina + n, vb.set(kp.x, kp.y + (n > 2 ? R3 : 0.29) + 0.1, kp.z), o.position.set(lx, ARM + 0.08, zUt + 0.12));
      }
      // Regeln, och dess lina över trissan längst till vänster och upp genom taket.
      const rx = REGEL.x - q.regel * REGEL.drag + (q.del === 3 && q.slog[stor] < 0.3 ? -sin(q.slog[stor] * 10) * 0.07 : 0);
      ute.stall(U.regel, [rx, REGEL.y, REGEL.z]);
      spann(ute, U.drag, vb.set(-2.96, REGEL.y + 0.1, REGEL.z + 0.12), o.position.set(min(rx - 0.2, -2.7), REGEL.y, REGEL.z + 0.02));
      spann(ute, U.upp, vb.set(-2.98, REGEL.y + 0.05, REGEL.z + 0.12), o.position.set(LINOR.x[3], TOPP + 0.2, -946.2));
      ute.klart();

      // ---------- Urverket ----------
      if (oppet) {
        const fart = q.del === 2 ? q.drift * (2.6 + q.hack) : q.del === 4 ? 9 : 0.25;
        syn.snurr += fart * dt;
        for (const n of [0, 1, 2]) {
          const kx = KOLVAR[n], ly = q.lyft[n] * LYFT, tryck = q.under === n ? sin(t * 30) * 0.012 : 0, y0 = LAS.golv + 0.05 + ly + tryck;
          inne.stall(I.kolv + n, [kx, y0, -946.2]);
          const topp = y0 + 2.87, tak = TOPP - 0.24;
          inne.stall(I.fjader + n, [kx, topp, -946.2], [0, n, 0], [1, max(0.06, tak - topp), 1]);
          inne.stall(I.lina + n, [kx, topp - 0.05, -946.2], [0, 0, 0], [1, max(0.05, tak - topp + 0.05), 1]);
          // Hjulet han springer på snurrar bakåt under tassarna, och de andra med.
          fas[n] -= (q.del === 2 && q.hjul === n ? klam(L.vx / 5.5, -1, 1) * 9 * q.drift : fart * (n % 2 ? -1 : 1)) * dt;
          inne.stall(I.hjul + n, [KUGGAR[n], HJULY, -946.3], [0, 0, fas[n]]);
        }
        const s = syn.snurr;
        inne.stall(I.bak, [-0.95, 10.25, BAK + 0.12], [0, 0, s * 0.5]);
        inne.stall(I.bak + 1, [0.42, 10.6, BAK + 0.12], [0, 0, -s * 0.95 + 0.2]);
        inne.stall(I.bak + 2, [1.5, 11.0, BAK + 0.12], [0, 0, s * 0.66]);
        inne.stall(I.bak + 3, [-2.05, 11.15, BAK + 0.12], [0, 0, -s * 1.13]);
        inne.stall(I.oro, [-2.55, 11.55, BAK + 0.24], [0, 0, q.del === 3 ? sin(q.takt * P) * 1.5 : sin(t * 4.4) * 1.1]);
        // Haken släpper med ett snäpp och ligger sedan utfälld. Spärren slår upp en kort stund när han skäller, eller sitter kvar i hacket.
        [1, 2].forEach((n, i) => {
          syn.hak[i] = mot(syn.hak[i], q.last[n] ? 0 : 1, 18, dt);
          inne.stall(I.hak + i, [KOLVAR[n] + 0.52, 9.02 + min(0.08, q.lyft[n]) * (q.last[n] ? 1 : 0), -946.05], [0, 0, -syn.hak[i] * 1.35 + (q.last[n] ? darr(q.hakad[n], 30, 8) * 0.1 : 0)]);
        });
        const slapp = q.del === 4 ? 1 : q.slog[liten] < 0.42 && q.hack + (q.slog[liten] < 0.3 ? 0 : 1) > 0 ? sin(klam(q.slog[liten] / 0.42) * P) : 0;
        inne.stall(I.sparr, [SPARR, 11.48, REGEL.z + 0.12], [0, 0, slapp * 0.75]);
        inne.stall(I.lucka, [LAS.x1 - 0.02, LAS.hjul, LAS.z], [0, 0, q.del === 4 ? mjuk(q.ut, 0.72, 0.86) * 1.5 : 0]);
        inne.klart();
      }

      // ---------- Hundarna ----------
      const synlig = runtom.material.uniforms.styrka;
      synlig.value = mot(synlig.value, iLaset && q.del > 0 && q.del < 5 && L.z < FRAM - 0.1 ? 1 : 0, 8, dt);
      runtom.visible = synlig.value > 0.02;
      runtom.position.set(bild.hundar[liten].f.g.position.x, bild.hundar[liten].f.g.position.y + 0.42, BAK + 0.1);
      const f = bild.hundar[liten].f, W = bild.hundar[stor].f;
      if (q.klamd > 0) {
        // Kolven trycker ner honom, och svansen viftar bakom.
        f.g.scale.set(1.12, 0.58 + sin(t * 34) * 0.02, 1.08);
        f.svans.rotation.y += sin(t * 24) * 0.9;
        f.svans.rotation.x -= 0.5;
      } else if (f.g.scale.y !== 1) f.g.scale.setScalar(1);
      if (q.yr > 0) f.huvud.rotation.z += sin(t * 22) * 0.25;
      if (q.hallen >= 0 || q.ryck > 0) {
        // Hon tar i: bakdelen ner och darr i hela kroppen när fjädern börjar vinna.
        const trott = klam((q.hallit - 0.5) / 0.9);
        W.kropp.rotation.x -= 0.12;
        W.g.position.x += sin(t * 44) * 0.018 * trott;
        W.huvud.rotation.x += 0.14 + trott * 0.12;
      }

      // ---------- Märkena ----------
      const nasta = q.nasta, fri = q.klamd <= 0 && !k.bagar.pa[liten], vid = (n: number) => abs(S.x - LINOR.x[n]) < 0.8 && S.y > 5.9;
      platser.forEach((p, n) => p.rita(t, dt, syn.fram > 0.9 && q.del < 4 && (n < 3 ? nasta === n : q.del === 3), vid(n), n < 3 ? q.hallen === n : q.ryck > 0));
      hopp.visible = syn.fram > 0.6 && q.del === 0;
      if (hopp.visible) (hopp.position.set(LAS.hal - 0.12, SISTA.handtag.y + 0.03 - k.final.sankt, SISTA.handtag.z), hopp.scale.setScalar(1 + sin(t * 5) * 0.06));
      // Den blå pilen: in i nyckelhålet, åt vänster i gången, uppåt vid kuggstången och åt höger på kugghjulen när vägen är fri.
      const oppen = nasta >= 0 && q.lyft[nasta] > 0.75;
      let hall = P, visa = false;
      if (q.del === 0) (visa = syn.fram > 0.7 && !k.bagar.pa[liten]), pil.g.position.set(LAS.hal, 10.75, FRAM + 0.3);
      else if (q.del === 1 && fri) (visa = q.rum > 2 ? !q.klattrar : oppen), (hall = q.rum > 2 && L.x < -2.5 ? 0 : P / 2), pil.g.position.set(q.rum > 2 ? -2.5 : KOLVAR[nasta] + 0.05, q.rum > 2 ? 9.6 : 8.85, FRAM + 0.3);
      else if (q.del === 2 && fri) (visa = oppen), (hall = -P / 2), pil.g.position.set(KOLVAR[nasta] - 0.1, 11, FRAM + 0.3);
      pil.rita(t, dt, visa, hall);
      // Knappen med tassen: skäll loss haken eller spärren nu, och ta linan nu.
      const hak = q.del === 1 && fri && nasta > 0 && q.last[nasta] && L.x - KOLVAR[nasta] < 1.1;
      if (hak) tryckL.g.position.set(KOLVAR[nasta] + 0.55, 9.75, FRAM + 0.4); else if (q.del === 3) tryckL.g.position.set(AVSATS - 0.75, 11.05, FRAM + 0.4);
      tryckL.rita(t, dt, hak || (q.del === 3 && q.slog[liten] > 0.4), true);
      const tag = q.del === 2 && nasta >= 0 && q.nar(nasta) && q.hallen !== nasta && q.trott <= 0, dra = q.del === 1 && nasta >= 0 && !q.last[nasta] && L.x - KOLVAR[nasta] < 1.1 && q.hallen < 0 && fri, nn = q.del === 3 ? 3 : max(0, nasta);
      tryckS.g.position.set(LINOR.x[nn], knopplats[nn].y + 0.95, LINOR.z + 0.2);
      tryckS.rita(t, dt, (tag || dra || (q.del === 3 && q.ryck <= 0)) && vid(nn), true);
      // En gul pil till nästa lina när hon står fel.
      pilK.g.position.set(LINOR.x[nn], bt + 2.6, LINOR.stor + 0.2);
      pilK.rita(t, dt, iLaset && q.del < 4 && (nasta >= 0 || q.del === 3) && !vid(nn) && S.y > 5.9, P);
    },
    handelse(sc, e) {
      const varld = sc.varld, nr = e.nr ?? 0;
      if (e.typ === 'kontor:nyckelhal') varld?.puff(LAS.hal, 9.2, FRAM + 0.2, '#fff3c0', 7, 2);
      if (e.typ === 'kontor:kolvner') varld?.puff(e.x, e.y + 0.1, FRAM - 0.1, '#ffe9b0', 3, 1.3);
      if (e.typ === 'kontor:haken') for (let i = 0; i < 4; i++) varld?.kasta(e.x + 0.4, e.y, FRAM, 1 + i * 0.5, 2 + (i % 2), 1, '#ffe08a', 0.06);
      if (e.typ === 'kontor:klamd' || e.typ === 'kontor:klonk') { syn.skram = 0; for (let i = 0; i < 5; i++) varld?.kasta(e.x, e.y + 0.4, FRAM, sin(i * 2.5) * 2.4, 2.4 + (i % 3) * 0.6, 0.6, i % 2 ? '#ffe45c' : '#fffaf0', 0.08); }
      if (e.typ === 'kontor:kugg') varld?.puff(e.x, e.y, FRAM - 0.1, '#ffe9b0', 3, 1.2);
      if (e.typ === 'kontor:lastdorr') { syn.skram = 0; sc.stot(0.2); }
      if (e.typ === 'kontor:regeln') { syn.slag = 0; sc.stot(0.35 + nr * 0.1); varld?.puff(3.75, REGEL.y, FRAM, '#ffe9b0', 8, 2.4); for (let i = 0; i < 5; i++) varld?.kasta(3.7, REGEL.y, FRAM, -2 + i, 1.5 + (i % 3), 1.2, '#ffd35c', 0.07); }
      if (e.typ === 'kontor:lasupp') { sc.stot(0.7); for (let i = 0; i < 16; i++) varld?.kasta(-2.6 + i * 0.36, 10 + (i % 4) * 0.5, FRAM, sin(i * 1.9) * 2.4, 2.5 + (i % 4), 1.6 + (i % 3) * 0.5, i % 3 ? '#ffd35c' : '#cdd5e2', 0.09); }
      if (e.typ === 'kontor:plopput') varld?.puff(LAS.hal, 9.2, FRAM + 0.3, '#fff3c0', 9, 3);
    },
  };
}

/** Formen på nyckelhålet, med rundningens mitt i origo. */
function halform(s: number): THREE.Shape {
  const q = new THREE.Shape(), { r } = HALET, ner = HALET.y - HALET.ner, a = 0.42;
  q.absarc(0, 0, r * s, -P / 2 + a, (P * 3) / 2 - a, false);
  q.lineTo(-0.33 * s, -ner * s); q.lineTo(0.33 * s, -ner * s);
  q.closePath();
  return q;
}
/** Beslaget runt nyckelhålet: en krage som följer formen. */
function ramenRunt(): G[] {
  const punkter = halform(1.2).getPoints(18).map((p): V3 => [p.x + HALET.x, p.y + HALET.y + 0.02, FRAM - 0.02]);
  return [ror([...punkter, punkter[0]], 0.075, LJUS, 60, 7)];
}
