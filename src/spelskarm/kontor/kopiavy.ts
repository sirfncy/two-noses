import * as THREE from 'three';
import { KOPIATOR } from '../../regler/kontor/hyss';
import { ARKIV, KASSAN, KOPIERING, LUCKAN } from '../../regler/kontor/kopian';
import { boll, brada, cyl, farga, ihop, lada, pa, piller, prick, ring, slump, svarv } from '../former';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { darr, lagg, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { GLAS, K, kartong, lapp, P, pappershog, stall, vaxt, type G, type V3 } from './form';
import { Samling } from './samling';

/** Väggen av arkivskåp med den lilla luckan och glasgången, och kassaskåpet på sin räls. Repet från ringen går hela vägen upp över skåpen till bommen. */
const { sin, cos, abs } = Math, BLA = VEMFARG.skall, GUL = VEMFARG.klibb, TOPP = ARKIV.h, GULV = '#e9b44c';
const FARG = ['#7fa9d8', '#e8a08c', '#9fcbb4', '#e9c477', '#b5a4d6'];
/** Ett arkivskåp med fyra lådor. En av dem är öppen en bit, med papper som sticker upp. */
const skap = (b: number, n: number): G[] => {
  const f = FARG[n % 5], lh = (TOPP - 0.3) / 4, oppen = n % 3 === 1 ? 1 + (n % 2) : -1;
  return [pa(lada(b - 0.04, TOPP, ARKIV.d, f, 0.09), 0, TOPP / 2, 0), ...[0, 1, 2, 3].flatMap((i) => {
    const y = 0.2 + lh * (i + 0.5), ut = i === oppen ? 0.42 : 0, z = ARKIV.d / 2 + 0.03 + ut;
    return [pa(lada(b * 0.86, lh * 0.88, 0.1 + ut, i % 2 ? '#fff6e2' : '#f6ead0', 0.05), 0, y, z - ut / 2), pa(piller(0.035, b * 0.26, K.mork), 0, y - 0.05, z + 0.12, [0, 0, P / 2]), pa(brada(b * 0.32, 0.13, 0.02, f), 0, y + 0.14, z + 0.06),
      ...(ut ? [0, 1, 2].map((q) => pa(brada(b * 0.7, 0.3, 0.03, ['#ffffff', '#ffe45c', '#a9d8ee'][q]), 0.03 * q, y + lh * 0.5, z - 0.08 - q * 0.1, [0.14 - q * 0.05, 0, 0.03 * q])) : [])];
  })];
};
/** En hund i siluett för skylten: en prick med öron, liten eller stor. */
export const hundprick = (r: number, f: string): G[] => [pa(cyl(r, r, 0.05, f, 26), 0, 0, 0, [P / 2, 0, 0]), ...[-1, 1].map((s) => pa(cyl(r * 0.42, r * 0.3, 0.05, f, 16), s * r * 0.82, r * 0.72, -0.004, [P / 2, 0, 0])), ...[-1, 1].map((s) => pa(cyl(r * 0.12, r * 0.12, 0.05, K.mork, 10), s * r * 0.36, r * 0.12, 0.012, [P / 2, 0, 0])), pa(cyl(r * 0.19, r * 0.19, 0.05, K.mork, 12), 0, -r * 0.26, 0.012, [P / 2, 0, 0])];

const SKYLTZ = KOPIATOR.z - 2.1;
/** Skylten över kopiatorn: den lilla blir stor och den stora liten. Ritas ihop med krukorna i `gardvy.ts`. */
export function skylten(): G[] {
  const sx = KOPIATOR.x, sz = SKYLTZ;
  return [...[-1.4, 1.4].map((x) => pa(piller(0.08, 4, K.metall), sx + x, 2, sz)), pa(lada(3.9, 1.7, 0.14, K.bla, 0.16), sx, 4.4, sz), pa(lada(3.66, 1.46, 0.14, '#fffaf0', 0.12), sx, 4.4, sz + 0.03),
    ...([[0.4, 0.15, 0.34, BLA], [-0.36, 0.34, 0.15, GUL]] as const).flatMap(([y, fran, till, f]) => [...hundprick(fran, f).map((g) => pa(g, sx - 1.15, 4.4 + y, sz + 0.12)), pa(lada(0.7, 0.11, 0.05, K.mork, 0.02), sx - 0.1, 4.4 + y, sz + 0.12), pa(new THREE.ConeGeometry(0.17, 0.26, 3).toNonIndexed(), sx + 0.36, 4.4 + y, sz + 0.12, [0, 0, -P / 2]), ...hundprick(till, f).map((g) => pa(g, sx + 1.15, 4.4 + y, sz + 0.12))].map((g) => (g.attributes.color ? g : farga(g, K.mork))))];
}

/** Väggen av arkivskåp. De närmast luckan (`nara`) får ett titthål, annars syns den stora inte när hon håller i ringen där inne och kameran står långt bort. De ritas ihop med krukorna och skylten i `gardvy.ts`. */
export function arkivet(stort: (...g: G[]) => void, nara: (...g: G[]) => void) {
  // Skåpen, i tre stycken med luckan och kassaskåpets öppning emellan.
  const zv = ARKIV.z, stalls = (x: number, ...g: G[]) => (Math.abs(x - LUCKAN.x) < 4.2 ? nara : stort)(...g);
  let n = 0;
  for (const [a, b] of [[-14, LUCKAN.x - LUCKAN.b / 2], [LUCKAN.x + LUCKAN.b / 2, KASSAN.x - KASSAN.b / 2 - 0.1], [KASSAN.x + KASSAN.b / 2 + 0.1, 14]]) {
    const antal = Math.round((b - a) / 1.45), br = (b - a) / antal;
    for (let i = 0; i < antal; i++, n++) {
      const x = a + br * (i + 0.5);
      stalls(x, ...skap(br, n).map((g) => pa(g, x, 0, zv)));
      if (n % 5 === 0) stalls(x, stall(kartong(0.9, 0.55, 0.8, n), x, TOPP, zv - 0.05));
      if (n % 5 === 2) stalls(x, stall(pappershog(0.8, 0.4, 0.7, n), x, TOPP, zv));
      if (n % 7 === 4) stalls(x, stall(vaxt(0.24, 1, 7, FARG[(n + 2) % 5], undefined, n), x, TOPP, zv));
    }
  }
  // Luckan: en gul ram, lagom stor för den som är liten.
  const h = LUCKAN.tak, hb = LUCKAN.b / 2, zf = zv + ARKIV.d / 2;
  nara(pa(lada(LUCKAN.b, TOPP - h, ARKIV.d - 0.1, '#7fa9d8', 0.06), LUCKAN.x, (TOPP + h) / 2, zv), pa(lada(LUCKAN.b * 0.86, 0.5, 0.1, '#fff6e2', 0.05), LUCKAN.x, 2.02, zf), pa(piller(0.035, 0.4, K.mork), LUCKAN.x, 1.98, zf + 0.12, [0, 0, P / 2]),
    ...[-1, 1].map((s) => pa(lada(0.16, h + 0.16, 0.2, GUL, 0.06), LUCKAN.x + s * (hb - 0.02), (h + 0.16) / 2, zf + 0.04)), pa(lada(LUCKAN.b + 0.12, 0.2, 0.2, GUL, 0.06), LUCKAN.x, h + 0.08, zf + 0.04), ...hundprick(0.17, GUL).map((g) => pa(g, LUCKAN.x, h + 0.44, zf + 0.1)));
}

export function kopian({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.kopian, zv = ARKIV.z, h = LUCKAN.tak, hb = LUCKAN.b / 2;
  arkivet((...g) => pensel.stort(zv, ...g), () => {});
  // Glasgången: låga rutor i vita lister, så att hon syns hela tiden men inte får plats att växa.
  const z0 = zv - ARKIV.d / 2, l = z0 - LUCKAN.slut, zm = (z0 + LUCKAN.slut) / 2, tak = h + 0.1;
  pensel.stort(zm, ...[-1, 1].flatMap((s) => [pa(lada(0.13, 0.13, l, K.vit, 0.05), LUCKAN.x + s * (hb + 0.08), tak, zm), pa(lada(0.13, 0.12, l, K.vit, 0.05), LUCKAN.x + s * (hb + 0.08), 0.06, zm), ...[0, 1, 2].map((i) => pa(lada(0.13, tak, 0.13, K.vit, 0.05), LUCKAN.x + s * (hb + 0.08), tak / 2, z0 - 0.1 - (i * (l - 0.2)) / 2))]),
    pa(lada(LUCKAN.b + 0.4, tak + 0.1, 0.24, '#5d6884', 0.08), LUCKAN.x, (tak + 0.1) / 2, LUCKAN.slut - 0.12), pa(ring(0.13, 0.05, K.metall, P * 2, [6, 16]), LUCKAN.x, KOPIERING.y + 0.1, LUCKAN.slut + 0.03, [P / 2, 0, 0]));
  const rutor = new THREE.Mesh(ihop([pa(new THREE.PlaneGeometry(LUCKAN.b, l).rotateX(-P / 2), LUCKAN.x, tak + 0.03, zm), ...[-1, 1].map((s) => pa(new THREE.PlaneGeometry(l, tak).rotateY(P / 2), LUCKAN.x + s * (hb + 0.08), tak / 2, zm))].map((g) => farga(g, '#ffffff'))), GLAS);
  rutor.renderOrder = 6;
  vy.rot.add(rutor);
  vy.bitar.push({ g: rutor, z: zm, d: l });
  // Rälsen, och bommens stolpar på var sin sida om den.
  const kz = (KASSAN.z0 + KASSAN.z1) / 2, kl = KASSAN.z0 - KASSAN.z1 + KASSAN.d + 0.5, stolpe = KASSAN.b / 2 + 0.34;
  pensel.stort(kz, ...[-1, 1].map((s) => pa(lada(0.2, 0.07, kl, K.metall, 0.03), KASSAN.x + s * 0.95, 0.035, kz)), ...Array.from({ length: 8 }, (_, i) => pa(lada(2.5, 0.04, 0.24, '#9c7650', 0.02), KASSAN.x, 0.02, KASSAN.z0 + 0.8 - (i * (kl - 0.6)) / 7)),
    ...[-1, 1].flatMap((s) => [pa(lada(0.26, 3.2, 0.3, '#5d6884', 0.08), KASSAN.x + s * stolpe, 1.6, KASSAN.bom), pa(boll(0.2, GULV, 14), KASSAN.x + s * stolpe, 3.3, KASSAN.bom)]), pa(lada(stolpe * 2, 0.18, 0.22, '#5d6884', 0.07), KASSAN.x, 3.1, KASSAN.bom));
  const s = new Samling(0.045);
  const bom = s.lagg(vy, [lada(KASSAN.b + 0.5, 0.42, 0.24, '#fff6e2', 0.1), ...[-2, -1, 0, 1, 2].map((i) => pa(lada(0.32, 0.44, 0.26, K.rod, 0.05), i * 0.66, 0, 0))], KASSAN.x, 0.7, KASSAN.bom);
  // Kassaskåpet: tjock dörr, ratt med ekrar, gångjärn och bandet i den lillas färg med ett stort märke på.
  const D = KASSAN.d / 2, kassa = s.lagg(vy, [pa(lada(KASSAN.b, KASSAN.h - 0.2, KASSAN.d, '#4f6b72', 0.2), 0, KASSAN.h / 2 + 0.1, 0), pa(lada(KASSAN.b - 0.4, KASSAN.h - 0.62, 0.16, '#64848c', 0.14), 0, KASSAN.h / 2 + 0.24, D + 0.04), ...[-1, 1].map((i) => pa(piller(0.1, 0.4, GULV), -KASSAN.b / 2 + 0.26, KASSAN.h / 2 + 0.24 + i * 0.5, D + 0.1)),
    pa(lada(KASSAN.b + 0.06, 0.34, KASSAN.d + 0.06, '#fff6e2', 0.08), 0, 0.42, 0), pa(lada(KASSAN.b + 0.1, 0.25, KASSAN.d + 0.1, BLA, 0.07), 0, 0.42, 0), ...Array.from({ length: 7 }, (_, i) => prick(new THREE.Vector3((i - 3) * 0.4, 0.42, D + 0.055), new THREE.Vector3(0, 0, 1), 0.06, '#fff6e2')),
    ...[-0.95, 0.95].flatMap((x) => [-0.75, 0.75].map((z) => pa(cyl(0.17, 0.17, 0.16, K.mork, 16), x, 0.17, z, [0, 0, P / 2]))), pa(lada(1.5, 0.1, 1.1, '#64848c', 0.05), 0, KASSAN.h + 0.02, 0), ...hundprick(0.3, BLA).map((g) => pa(g, 0.78, 1.72, D + 0.15))], KASSAN.x, 0, q.z);
  const ratt = s.lagg(vy, [pa(ring(0.34, 0.06, GULV, P * 2, [7, 26]), 0, 0, 0), ...[0, 1, 2].map((i) => pa(piller(0.045, 0.78, GULV), 0, 0, 0, [0, 0, (i * P) / 3])), pa(boll(0.13, K.metall, 12), 0, 0, 0.05)], KASSAN.x - 0.4, 1.28, q.z + D + 0.24);
  const ringen = s.lagg(vy, [pa(ring(0.2, 0.065, GUL, P * 2, [7, 22]), 0, 0, 0)], KOPIERING.x, KOPIERING.y, KOPIERING.z);
  s.bygg(vy, zv - 2, 22);
  vy.grepp.set('kopieringen', () => ({ p: ringen.position.toArray(), r: 0.18, ut: 0.3 }));
  // Repet: från ringen upp längs gavelns stolpe, över en trissa på väggen, längs skåpen och ner till bommen.
  const T1: V3 = [LUCKAN.x, 3, LUCKAN.slut - 0.12], T2: V3 = [LUCKAN.x, 3.05, zv - 0.2], T3: V3 = [KASSAN.x - 0.9, 3.35, zv - 0.4], trissa = (p: V3) => pa(ihop([cyl(0.24, 0.24, 0.12, GULV, 20), pa(cyl(0.09, 0.09, 0.2, K.mork, 12), 0, 0, 0)]), p[0], p[1], p[2], [P / 2, 0, 0]);
  pensel.stort(zm, pa(piller(0.09, 2.3, '#5d6884'), T1[0], 2.05, T1[2] - 0.08), trissa(T1), pa(piller(0.09, 0.8, '#5d6884'), T2[0], 2.75, T2[2] - 0.12), trissa(T2), pa(piller(0.09, 1.1, '#5d6884'), T3[0] - 0.9, 2.9, T3[2]), pa(piller(0.09, 1, '#5d6884'), T3[0] - 0.4, 3.4, T3[2], [0, 0, P / 2]), trissa(T3));
  const rep = Array.from({ length: 4 }, () => { const r = new Rep(0.05, 12); vy.rot.add(r.g); vy.bitar.push({ g: r.g, z: zv, d: 14 }); return r; });
  pensel.smatt(SKYLTZ, pa(lapp(0.5, K.lapp), KOPIATOR.x - 3.2, 0.02, SKYLTZ + 1.2, [0, 0.4, 0]));

  const inTass = new Tassplats(vy, 'klibb', LUCKAN.x, 0, zv + 1.5, null, 0.8, 1), dra = new Tassplats(vy, 'klibb', KOPIERING.x, 0, KOPIERING.z + 0.75, 'hall', 0.62, 0.7), knuff = new Tassplats(vy, 'skall', KASSAN.x, 0, zv + 1.9, null);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), blixt = lagg(vy, [svarv([[0, 0], [1, 0], [1, 0.03], [0, 0.03]], '#fffdf0', 30)], 0, 0, 0, { kant: 0, skugga: false });
  let bomy = 0.7, sken = 9;
  return { rita(_, t, dt) {
    const H = vy.v.hundar, arstor = vy.v.typer[liten].storlek === 'stor', arliten = vy.v.typer[stor].storlek === 'liten', haller = H[stor].fast === 'kopieringen', till = !q.klar && q.tur < 0;
    if (!nara(vy, zv + 10, KASSAN.z1 - 4)) return void ((blixt.visible = false), [inTass, dra, knuff].forEach((m) => (m.g.visible = false)));
    [inTass, dra, knuff].forEach((m) => (m.g.visible = true));
    bomy = mot(bomy, 0.7 + q.bom * 1.95, 14, dt);
    bom.position.y = bomy + (q.tog < 0.5 ? darr(q.tog, 34, 7) * 0.05 : 0);
    const skak = q.tog < 0.6 ? darr(q.tog, 40, 7) * 0.05 : 0;
    kassa.position.set(KASSAN.x + skak, abs(skak) * 0.3, q.z);
    kassa.rotation.x = -q.fart * 0.012 * (1 + sin(t * 21) * 0.4);
    ratt.position.set(KASSAN.x - 0.4 + skak, 1.28, q.z + D + 0.24);
    ratt.rotation.z = -q.rullat * 1.6 + sin(t * 1.3) * 0.04;
    ringen.position.set(KOPIERING.x, KOPIERING.y, KOPIERING.z + 0.32 * q.bom * +!q.vilar + sin(t * 2) * 0.01);
    rep[0].satt(a.copy(ringen.position).setY(ringen.position.y + 0.18), b.set(LUCKAN.x, KOPIERING.y + 0.1, LUCKAN.slut), 0.04 * (1 - q.bom));
    rep[1].satt(a.set(...T1), b.set(...T2), 0.08 * (1 - q.bom));
    rep[2].satt(a.set(...T2), b.set(...T3), 0.25 * (1 - q.bom));
    rep[3].satt(a.set(...T3), b.set(KASSAN.x - 0.9, bomy + 0.2, KASSAN.bom + 0.1), 0);
    inTass.rita(t, dt, till && arliten && !q.vilar && !q.iGangen(H[stor]), Math.hypot(H[stor].x - LUCKAN.x, H[stor].z - zv - 1.5) < 0.8);
    dra.rita(t, dt, till && arliten && !q.vilar, H[stor].z < zv - 2 && q.iGangen(H[stor]), haller, q.bom);
    knuff.rita(t, dt, till && arstor && q.rullat < 0.4, Math.hypot(H[liten].x - KASSAN.x, H[liten].z - zv - 1.9) < 1.4);
    sken += dt;
    blixt.visible = sken < 0.5;
    blixt.scale.setScalar(Math.max(0.01, (0.4 + sken * 4.5) * (1 - mjuk(sken, 0.3, 0.5))));
    blixt.position.y = KOPIATOR.glas[1] + 0.1 + sken * 1.4;
  }, handelse(vy_, h_) {
    const w = vy_.varld;
    if (!w) return;
    if (h_.typ === 'kontor:vaxer' || h_.typ === 'kontor:krymper') { sken = 0; blixt.position.set(h_.x, 0, h_.z); w.puff(h_.x, h_.y, h_.z, h_.typ === 'kontor:vaxer' ? '#cfe6ff' : '#ffeebc', 12, 2.6); for (let i = 0; i < 10; i++) w.kasta(h_.x, h_.y, h_.z, sin(i * 2.4) * 3, 3 + slump(i) * 3, cos(i * 2.4) * 3, i % 2 ? '#fffdf6' : '#a9d8ee', 1); }
    if (h_.typ === 'kontor:kassatrog') w.puff(KASSAN.x, 0.2, q.z + D, '#cfc7bb', 4, 1.4);
    if (h_.typ === 'kontor:kassaframme') { vy_.stot(0.5); w.puff(KASSAN.x, 0.3, q.z - D, '#cfc7bb', 9, 2.4); }
  } };
}
