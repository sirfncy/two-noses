import * as THREE from 'three';
import { INST } from '../../installningar';
import { langs, LILLA, MUR, RATT, RORLILLA, RORSTORA, RORTILL, SPAKEN, STORA, VAXLAR } from '../../regler/kontor/rorpost';
import { boll, cyl, lada, pa, piller, ring, ror, slump, svarv, tiden } from '../former';
import type { Hund } from '../hund';
import { VEMFARG } from '../ringar';
import { klam, knappover, mot, nara, Tassplats, type Del, type Scen } from './del';
import { K, P, skiva, stall, type G, type V3 } from './form';
import { Samling } from './samling';
import { VAGG } from './snitt';

/** Rörposten: genomskinliga rör runt hela rummet, fläkten med sin ratt på muren, mätaren, och spaken med linan till luckan. */
const { sin, cos, max } = Math, R = 0.82, FRAM = MUR.z + MUR.d / 2, T = INST.kontor.rorpost, STAL = '#dfe5ee', MASSING = '#f0b84a';
/** Glaset: nästan inget mitt på, ljust längs kanterna, och ljusa strimmor som far fram när det suger. */
const glaset = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, sug: { value: 0 } },
  vertexShader: 'varying vec3 vN,vV;varying vec2 vU;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `varying vec3 vN,vV;varying vec2 vU;uniform float tid,sug;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV))),g=smoothstep(.86,.9,abs(n.x*-.5+n.y*.55+n.z*.67)),f=fract(vU.x*3.+vU.y*1.3-tid*1.4),s=smoothstep(.93,1.,f)*sug*smoothstep(.0,.2,k);
gl_FragColor=vec4(mix(vec3(.66,.88,.95),vec3(1.),max(g,s)),.05+.5*smoothstep(.45,.95,k)+.22*g+.4*s);
#include <colorspace_fragment>
}`,
});
/** Hunden i röret: med nosen dit den åker, benen utåt och öronen bakåt. */
const upp = new THREE.Vector3();
function flyga(h: Hund, t: number, lut: number, liten: boolean, vinkel: number, snurr: number, mitt: THREE.Vector3) {
  for (const { m, fram, sida } of h.f.ben) m.rotation.x = -fram * 1.05 + sin(t * 13 + sida + fram) * 0.13;
  const g = h.f.g;
  g.rotation.set(-lut, vinkel, snurr);
  // Den hänger mitt i röret, hur den än lutar.
  g.position.copy(mitt).sub(upp.set(0, liten ? 0.4 : 0.6, 0).applyEuler(g.rotation));
}

export function rorposten({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.rorpost, S = new Samling(0.045), Z = MUR.z, H = MUR.h, vagar = [langs(RORLILLA, 110), langs(RORSTORA, 110), langs(RORTILL, 26)];
  // ---------- Rören ----------
  const ringar: G[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Object3D();
  vagar.forEach((v, n) => {
    const kurva = new THREE.CatmullRomCurve3(v.filter((_, i) => i % 3 === 0 || i === v.length - 1).map((p) => new THREE.Vector3(...p))), r = n === 1 ? R + 0.1 : n ? 0.62 : R - 0.06, m = new THREE.Mesh(new THREE.TubeGeometry(kurva, n === 2 ? 26 : 96, r, 18), glaset), farg = n === 1 ? VEMFARG.klibb : VEMFARG.skall;
    m.renderOrder = 3;
    vy.rot.add(m);
    vy.bitar.push({ g: m, z: n === 2 ? -173 : -168, d: n === 2 ? 5 : 26 });
    // En ring av stål var sjunde meter, och en i hundens färg i varje ände.
    const antal = n === 2 ? 3 : 10;
    for (let i = 0; i <= antal; i++) {
      const s = i / antal, p = kurva.getPointAt(s), d = kurva.getTangentAt(s), ande = !i || i === antal;
      o.position.copy(p);
      o.lookAt(a.copy(p).add(d));
      o.updateMatrix();
      ringar.push((ande ? ring(r + 0.05, 0.1, farg, P * 2, [8, 30]) : ring(r + 0.02, 0.045, STAL, P * 2, [6, 26])).applyMatrix4(o.matrix));
    }
  });
  // När hundarna har landat på andra sidan muren är ringarna mellan dem och kameran. Därför försvinner de då.
  for (const g of ringar) g.userData.slapps = true;
  pensel.smatt(-166, ...ringar);
  // Trattarna där man sugs in.
  const tratt = (r: number, f: string): G => svarv([[r + 0.02, 0.34], [r + 0.08, 0.2], [r + 0.2, 0], [r + 0.27, 0.05], [r + 0.14, 0.26], [r + 0.1, 0.4]], f, 36);
  pensel.stort(LILLA.z, stall(tratt(0.62, VEMFARG.skall), LILLA.x, LILLA.y - 0.1, LILLA.z), stall(tratt(R + 0.1, VEMFARG.klibb), STORA.x, STORA.y - 0.1, STORA.z));
  // ---------- Fläkten på muren: ratten som den lilla springer på, axeln, kuggarna och propellern bakom galler ----------
  const FX = -1.25, FY = H + 1.05, FZ = Z - 0.1;
  pensel.stort(Z,
    // Stagen som håller rören uppe. De sitter i väggarna, som är 9,4 m höga, och sträcker sig upp till de rör som ligger högre.
    ...([[-13.8, 9.2, -160, -10.55, 11.4, -160], [-13.8, 8.3, -166, -10.8, 8.2, -166], [13.8, 9.2, -160, 10.75, 10.8, -160], [13.8, 9.2, -166, 11.05, 9.85, -166]] as const).map(([x, y, z, x2, y2, z2]) => ror([[x, y, z], [(x + x2) / 2, (y + y2) / 2 + 0.05, (z + z2) / 2], [x2, y2, z2]], 0.09, STAL, 8, 8)));
  // Kameran ser över muren när de har landat på andra sidan. Därför tunnas allt som står på den ut framför dem: fläkten, skivan den står på, ratten och kuggarna.
  const flakt = new Samling(0.045);
  flakt.lagg(vy, [
    pa(lada(4.6, 0.16, 2, '#4d9fb4', 0.07), -0.4, H + 0.06, Z), pa(cyl(0.3, 0.36, 0.2, K.mork, 20), RATT.x, H + 0.2, RATT.z),
    pa(ring(0.86, 0.2, '#f6fafb', P * 2, [12, 36]), FX, FY, FZ + 0.1), pa(cyl(0.86, 0.86, 0.5, '#31566a', 32), FX, FY, FZ - 0.25, [P / 2, 0, 0]), pa(lada(1.3, 0.4, 0.9, '#f6fafb', 0.12), FX, H + 0.22, FZ),
    ...[0, 1, 2].map((i) => pa(piller(0.03, 1.62, STAL), FX, FY, FZ + 0.32, [0, 0, (i * P) / 3])),
    // Luften går från fläkten in i den storas rör.
    pa(ror([[FX - 0.5, FY, FZ - 0.3], [-2.3, FY + 0.1, -174.6], [STORA.x, 4.7, -173.2], [STORA.x, 4.9, -172]], 0.3, '#8fd3e0', 24, 14), 0, 0, 0), pa(ring(0.36, 0.09, STAL, P * 2, [6, 20]), STORA.x, 4.9, -172.05),
    // Ventilen som pyser.
    pa(cyl(0.11, 0.11, 0.5, MASSING, 14), FX - 0.35, FY + 0.95, FZ - 0.2), pa(cyl(0.2, 0.2, 0.1, MASSING, 16), FX - 0.35, FY + 1.2, FZ - 0.2),
  ], 0, 0, 0);
  const ratten = flakt.lagg(vy, [skiva(RATT.r, 0.16, VEMFARG.skall, 40), pa(cyl(0.7, 0.7, 0.05, '#e8f3fc', 34), 0, 0.17, 0), ...Array.from({ length: 12 }, (_, i) => { const v = (i / 12) * P * 2; return stall(lada(0.1, 0.05, 0.34, '#ffffff', 0.02), sin(v) * 0.8, 0.18, cos(v) * 0.8, v); })], RATT.x, RATT.y - 0.18, RATT.z);
  const propeller = flakt.lagg(vy, [pa(boll(0.17, MASSING, 14), 0, 0, 0.1), ...[0, 1, 2, 3].map((i) => pa(boll(0.3, i % 2 ? '#ffffff' : '#a6dff0', 12), cos((i * P) / 2) * 0.42, sin((i * P) / 2) * 0.42, 0, [0.35, 0, (i * P) / 2], [1.25, 0.62, 0.16]))], FX, FY, FZ + 0.14);
  // Remmen mellan ratten och fläkten är två kugghjul som griper i varandra.
  const kuggar = [0.34, 0.34].map((r, i) => flakt.lagg(vy, [cyl(r, r, 0.12, i ? STAL : MASSING, 20), ...Array.from({ length: 10 }, (_, j) => stall(lada(0.13, 0.12, 0.12, i ? STAL : MASSING, 0.03), sin((j * P) / 5) * r, 0, cos((j * P) / 5) * r, (j * P) / 5))], i ? -0.42 : RATT.x - 0.36, H + 0.24, Z + 0.86));
  // ---------- Mätaren på murens framsida ----------
  const MX = 0.15, MY = 2, MZ = FRAM + 0.24;
  pensel.stort(FRAM, pa(cyl(0.98, 0.98, 0.2, MASSING, 40), MX, MY, MZ, [P / 2, 0, 0]), pa(cyl(0.86, 0.86, 0.05, '#fffaf0', 40), MX, MY, MZ + 0.11, [P / 2, 0, 0]),
    ...Array.from({ length: 13 }, (_, i) => { const f = i / 12, v = P * 0.75 - f * P * 1.5; return pa(lada(f >= T.topp ? 0.2 : 0.09, 0.2, 0.04, f >= T.topp ? '#3fb56b' : '#c4cedb', 0.02), MX + sin(-v) * 0.66, MY + cos(v) * 0.66, MZ + 0.14, [0, 0, v]); }),
    ror([[MX + 0.6, MY + 0.8, MZ], [MX + 0.75, H + 0.1, FRAM + 0.3], [RATT.x, H + 0.35, FRAM + 0.05], [RATT.x, H + 0.2, Z + 0.6]], 0.07, MASSING, 20, 8));
  const visare = S.lagg(vy, [pa(piller(0.05, 0.62, K.rod), 0, 0.26, 0), pa(boll(0.12, K.mork, 14), 0, 0, 0.02)], MX, MY, MZ + 0.2, 0.025);
  // ---------- Spaken, linan längs golvet och luckan ----------
  S.lagg(vy, [skiva(0.62, 0.2, '#fff6e2', 30), pa(skiva(0.5, 0.26, VEMFARG.klibb, 28), 0, 0.14, 0), pa(lada(0.5, 0.34, 0.5, K.metall, 0.1), 0, 0.42, 0)], SPAKEN.x, 0, SPAKEN.z);
  const stang = S.lagg(vy, [pa(piller(0.13, 1.35, '#e8ecf2'), 0, 0.72, 0), pa(boll(0.33, VEMFARG.klibb, 20), 0, 1.62, 0)], SPAKEN.x, 0.34, SPAKEN.z);
  vy.grepp.set('spaken', () => ({ p: b.set(0, 0.44, 0).applyEuler(stang.rotation).add(stang.position).toArray() as V3, r: 0.15, ut: 0.45 }));
  pensel.stort(SPAKEN.z, ror([[SPAKEN.x, 0.3, SPAKEN.z - 0.4], [SPAKEN.x - 0.4, 0.09, SPAKEN.z - 1.2], [LILLA.x + 1.5, 0.09, FRAM + 0.7], [LILLA.x + 0.95, 0.12, FRAM + 0.55], [LILLA.x + 0.9, 0.9, FRAM + 0.4], [LILLA.x + 0.85, LILLA.y + 0.5, LILLA.z - 0.35]], 0.075, VEMFARG.klibb, 46, 8), pa(lada(0.3, 0.3, 0.34, K.metall, 0.08), LILLA.x + 0.76, LILLA.y + 0.36, LILLA.z - 0.1));
  const luckan = [-1, 1].map((s) => S.lagg(vy, [pa(cyl(0.6, 0.6, 0.06, STAL, 26), s * -0.3, 0, 0, [0, 0, 0], [0.5, 1, 1]), pa(boll(0.07, VEMFARG.klibb, 10), s * -0.1, -0.05, 0)], LILLA.x + s * 0.6, LILLA.y + 0.12, LILLA.z));
  // Kapslarna: en ring framför och en bakom hunden, i hundens färg.
  const kapslar = [0, 1].map((i) => { const f = i === stor ? VEMFARG.klibb : VEMFARG.skall, r = i === stor ? R - 0.06 : R - 0.2; return [-1, 1].map((s) => S.lagg(vy, [pa(ring(r, 0.09, f, P * 2, [8, 30]), 0, 0, 0), pa(ring(r - 0.03, 0.05, '#ffffff', P * 2, [6, 26]), 0, 0, s * 0.13)], 0, -9, 0)); });
  // Luckorna tvärs över rören. Linan till var och en går inne i vännens rör, har vännens färg och slutar i luckans gångjärn.
  const luckor = VAXLAR.map((w, n) => {
    const egen = vagar[w.stors ? 1 : 0], vans = vagar[w.stors ? 0 : 1], farg = w.stors ? VEMFARG.skall : VEMFARG.klibb, r = (w.stors ? R + 0.1 : R - 0.06) - 0.05, vid = Math.round(w.vid * 109), p = new THREE.Vector3(...egen[vid]), m = S.lagg(vy, [
      pa(cyl(r, r, 0.12, farg, 34), 0, -r, 0, [P / 2, 0, 0]), pa(cyl(r * 0.62, r * 0.62, 0.17, '#ffffff', 30), 0, -r, 0, [P / 2, 0, 0]), pa(cyl(r * 0.36, r * 0.36, 0.2, farg, 24), 0, -r, 0, [P / 2, 0, 0]), pa(piller(0.09, r * 1.1, MASSING), 0, 0.03, 0, [0, 0, P / 2])], ...egen[vid]);
    m.lookAt(a.copy(p).add(b.set(...egen[vid + 1]).sub(new THREE.Vector3(...egen[vid - 1]))));
    m.translateY(r);
    const start = Math.round((w.vid - T.lucka.nar / T.fard) * 109), lina = vans.slice(start, vid).filter((_, i, l) => i % 3 === 0 || i === l.length - 1).map(([x, y, z]): V3 => [x, y + 0.36, z]);
    pensel.smatt(-166, ror([...lina, m.position.toArray() as V3], 0.055, farg, 40, 7), ring(0.16, 0.06, MASSING, P * 2, [6, 16]).translate(...lina[0]));
    return { m, bas: m.quaternion.clone(), vem: w.stors ? liten : stor, knapp: knappover(vy, w.stors ? 'skall' : 'klibb', p.x, p.y, p.z, 0.55), skak: 9 + n };
  });
  const xaxel = new THREE.Vector3(1, 0, 0), vrid = new THREE.Quaternion();
  // Där man landar ligger två mjuka mattor.
  for (const [x, f] of [[-2.6, VEMFARG.klibb], [2.7, VEMFARG.skall]] as const) pensel.stort(-179.9, stall(skiva(1.5, 0.09, '#4d9fb4', 40), x, 0, -179.9), stall(skiva(1.15, 0.12, '#fff6e2', 36), x, 0, -179.9), stall(skiva(0.8, 0.15, f, 32), x, 0, -179.9));
  S.bygg(vy, -172, 26);
  flakt.bygg(vy, Z, 5, VAGG);

  const plats = [new Tassplats(vy, 'skall', LILLA.x, 0, LILLA.z, null, 0.9, 1.1), new Tassplats(vy, 'klibb', STORA.x, 0, STORA.z, null, 1, 1.3)], spakring = new Tassplats(vy, 'klibb', SPAKEN.x - 1, 0, SPAKEN.z + 0.7, 'hall', 1), knapp = [knappover(vy, 'klibb', SPAKEN.x, 3.35, SPAKEN.z), knappover(vy, 'klibb', STORA.x - 1.6, 2.6, STORA.z + 0.6)];
  let drag = 0, mat = 0, bak = 0;
  return { rita(bild, t, dt) {
    if (!nara(vy, -146, -190)) return;
    const v = vy.v, KH = v.hundar[stor], kor = q.plats[0] === 'roret' || q.plats[1] === 'roret';
    glaset.uniforms.sug.value = mot(glaset.uniforms.sug.value as number, kor ? 1 : max(q.lucka * 0.5, q.sug), 6, dt);
    const drar = KH.fast === 'spaken', vidS = Math.hypot(KH.x - SPAKEN.x, KH.z - SPAKEN.z) < 2, forst = !q.klar && !q.plats[liten] && q.farden[liten] < 0;
    drag = mot(drag, drar ? 0.52 : forst && vy.lockar(SPAKEN.x, SPAKEN.z, 4.5, (e) => e.formaga === 'klibb') ? sin(t * 5) * 0.1 : 0, 12, dt);
    const rikt = Math.atan2(KH.x - SPAKEN.x, KH.z - SPAKEN.z);
    stang.rotation.set(cos(rikt) * drag, 0, -sin(rikt) * drag);
    luckan.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * q.lucka * 1.35));
    ratten.rotation.y = q.varv * 0.9;
    propeller.rotation.z = -q.varv * 1.7;
    kuggar.forEach((m, i) => (m.rotation.y = (i ? -1 : 1) * q.varv * 1.6));
    mat = mot(mat, kor ? 1 : q.sug, 14, dt);
    visare.rotation.z = P * 0.75 - mat * P * 1.5 + (mat > 0.7 ? sin(t * 38) * 0.05 * (1 + q.over * 2) : 0);
    plats[0].rita(t, dt, forst, q.lucka > 0);
    plats[1].rita(t, dt, !q.klar && q.plats[liten] === 'ratten' && !q.plats[stor], false);
    spakring.rita(t, dt, forst, vidS, drar);
    knapp[0].rita(t, dt, forst && !drar, vidS);
    knapp[1].rita(t, dt, q.plats[stor] === 'fast' && q.gron, true);
    luckor.forEach((l, n) => {
      l.skak += dt;
      l.m.quaternion.copy(l.bas).multiply(vrid.setFromAxisAngle(xaxel, -1.45 * q.oppen[n] + (l.skak < 0.6 ? sin(l.skak * 40) * 0.12 * (0.6 - l.skak) : 0)));
      // Knappen åker med hunden som ska dra, på den sida där den inte skymmer vännen.
      const h = vy.v.hundar[l.vem];
      l.knapp.g.position.set(h.x + (l.vem === stor ? 1.9 : 0), h.y + (l.vem === stor ? 0.6 : 1.75), h.z);
      l.knapp.rita(t, dt, q.oppnar >= 0 && q.vaxel === n, true);
    });
    for (const i of [0, 1] as const) {
      const p = q.plats[i], h = bild.hundar[i], w = v.hundar[i], kaps = kapslar[i];
      // I röret lutar hunden framåt och bakåt i sin egen riktning.
      h.f.g.rotation.order = p === 'roret' || p === 'upp' ? 'YXZ' : 'XYZ';
      if (p === 'fast') {
        // Nosen är i röret och baken utanför, med svansen och benen i luften.
        h.f.g.position.set(STORA.x, w.y + 0.98, STORA.z + 0.62);
        h.f.g.rotation.set(-P / 2, 0, 0);
        const spr = q.sprattel[i] > 0 ? 1 : 0.28;
        for (const { m, fram, sida } of h.f.ben) m.rotation.x = sin(t * (spr > 0.5 ? 26 : 5) + sida * fram * 1.5) * 0.75 * spr - fram * 0.3;
        h.f.g.rotation.z = sin(t * (spr > 0.5 ? 21 : 3)) * 0.12 * (0.4 + spr);
        h.f.g.scale.y *= 1 + q.sug * 0.05;
      }
      if (p === 'roret' || p === 'upp') {
        const f = vagar[p === 'upp' ? 2 : i === liten ? 0 : 1], s = klam(q.farden[i], 0, 1) * (f.length - 1), n = Math.min(f.length - 2, Math.floor(s));
        a.set(...f[n]), b.set(...f[n + 1]).sub(a).normalize();
        a.addScaledVector(b, (s - n) * a.distanceTo(o.position.set(...f[n + 1])));
        flyga(h, t, Math.asin(klam(b.y, -1, 1)), i === liten, w.vinkel, w.snurr, a);
        kaps.forEach((m, j) => { m.position.copy(a).addScaledVector(b, (j ? 1 : -1) * (i === liten ? 0.72 : 1.05)); m.lookAt(o.position.copy(m.position).add(b)); m.scale.setScalar(p === 'roret' ? klam(q.farden[i] * 26, 0.01, 1) * klam((1 - q.farden[i]) * 26, 0.01, 1) : 0.001); });
      } else kaps.forEach((m) => m.scale.setScalar(0.001));
    }
    // Ångan ur ventilen.
    bak -= dt;
    if ((q.pyser > 0 || q.over > 0.45) && bak < 0) { bak = q.pyser > 0 ? 0.05 : 0.16; vy.kasta(FX - 0.35, FY + 1.35, FZ - 0.2, (slump(t * 60) - 0.5) * 2.4, 3 + slump(t * 47) * 2, 0.6, '#ffffff', q.pyser > 0 ? 0.6 : 0.3); }
  }, handelse(sc, h) {
    const w = sc.varld;
    if (!w) return;
    if (h.typ === 'kontor:plopp') { w.puff(h.x, h.y, h.z, '#dff4fb', 12, 3.8); for (let i = 0; i < 9; i++) w.kasta(h.x, h.y, h.z, sin(i * 0.7) * 3.4, 2.4 + (i % 3), cos(i * 0.7) * 3.4, i % 2 ? '#a6ecf0' : '#ffffff', 0.7); }
    if (h.typ === 'kontor:sugs' || h.typ === 'kontor:korkar') w.puff(h.x, 0.3, h.z, '#ffffff', 10, 3);
    if (h.typ === 'kontor:luckduns') { luckor[Math.min(VAXLAR.length - 1, q.vaxel)].skak = 0; sc.stot(0.25); w.puff(h.x, h.y, h.z, '#ffffff', 12, 3); }
    if (h.typ === 'kontor:luckforbi') for (let i = 0; i < 12; i++) w.kasta(h.x, h.y, h.z, sin(i * 0.52) * 3.4, 1 + (i % 3), cos(i * 0.52) * 3.4, i % 2 ? '#fff6e2' : h.hund === stor ? VEMFARG.skall : VEMFARG.klibb, 0.7);
    if (h.typ === 'kontor:enbit' || h.typ === 'kontor:ploppupp') { sc.stot(h.typ === 'kontor:enbit' ? 0.15 : 0.4); for (let i = 0; i < 12; i++) w.kasta(h.x, h.y, h.z, sin(i * 0.52) * 3.6, 0.5 + (i % 3) * 1.2, cos(i * 0.52) * 3.6, i % 2 ? VEMFARG.klibb : '#ffffff', 0.8); }
  } };
}
