import * as THREE from 'three';
import { HALLEN, HINDER, PUSTAR, REMSOR, SKARM } from '../../regler/kontor/flygning';
import { MOBLER } from '../../varldar/kontoret';
import { boll, brada, cyl, dimma, farga, glsl, ihop, malatMaterial, pa, piller, ring, ror, sak, slump, storblad, svarv } from '../former';
import { manga } from '../gardsdjur';
import { hangd } from './dammen';
import { klam, mot, nara, type Del, type Scen } from './del';
import { bok, hurts, kloss, K, mugg, P, penna, stall, type G, type V3 } from './form';
import { REMSFARG } from './planvy';
import { Samling } from './samling';

/** Den stora hallen som de flyger genom: ett helt kontor långt där nere, lampor i taket, ett jätteskrivbord att flyga under, en tejprulle att flyga genom och en häck att flyga över. Till sist en dokumentförstörare med en hög remsor. */
const { sin, cos, abs } = Math, { z0, z1 } = HALLEN, ZM = (z0 + z1) / 2, D = z0 - z1, GOLV = -6.5, TAK = 12.3, BAGE = D / 12;
/** Var fläkttrummornas munnar sitter, en på var sida vid varje vindpust, och var de siktar. */
const MUNNAR = PUSTAR.flatMap((q) => [-1, 1].map((s) => ({ p: new THREE.Vector3(s * 5.7, 8, q.z - 4.6), mot: new THREE.Vector3(s * 0.5, 4.2, q.z + 5), s })));

/** En kontorslampa i sin sladd. Origo är fästet i taket, `h` är hur långt ner skärmens mitt hänger. */
const skarmen = (h: number, f: string): G => pa(ihop([
  farga(new THREE.LatheGeometry([[0.14, 0.62], [0.2, 0.5], [0.42, 0.34], [0.86, -0.12], [SKARM, -0.44], [SKARM - 0.02, -0.52], [SKARM - 0.09, -0.46], [0.76, -0.12], [0.34, 0.24], [0, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 26), (x, y, z) => (Math.hypot(x, z) < SKARM * 0.99 && y < 0.36 && Math.hypot(x, z) < 0.42 + (0.34 - y) * 0.76 ? '#fff0bd' : f)),
  pa(boll(0.3, '#fff8d8', 14), 0, -0.2, 0), pa(cyl(0.12, 0.16, 0.24, K.mork, 12), 0, 0.68, 0), pa(ring(SKARM, 0.05, '#fffaf0', P * 2, [6, 26]), 0, -0.47, 0, [P / 2, 0, 0]),
]), 0, -h, 0);
const ballong = (): G => ihop([farga(new THREE.SphereGeometry(1, 20, 13).applyMatrix4(new THREE.Matrix4().makeScale(0.94, 1.08, 0.94)), (_x, y) => new THREE.Color('#ffffff').multiplyScalar(0.84 + 0.16 * klam(y + 0.7))), pa(farga(new THREE.ConeGeometry(0.14, 0.2, 10), '#e0dbe6'), 0, -1.13, 0), pa(boll(0.2, '#ffffff', 10), -0.42, 0.55, 0.62, [0.5, -0.5, 0.5], [0.55, 1, 0.3])]);
/** En trädkrona som är mjuk som ett moln. */
const krona = (): G => ihop([[0, 0, 0, 1], [0.7, -0.12, 0.3, 0.68], [-0.72, -0.05, 0.2, 0.7], [0.1, 0.05, -0.75, 0.66], [-0.25, -0.16, 0.78, 0.6], [0.42, 0.42, 0.1, 0.6], [-0.38, 0.4, -0.25, 0.58]].map(([x, y, z, r]) => pa(farga(new THREE.IcosahedronGeometry(r, r > 0.9 ? 2 : 1), (_x, h) => new THREE.Color('#ffffff').multiplyScalar(0.72 + 0.28 * klam((h + r) / (1.7 * r)))), x, y, z)));
const LOV = ['#7cc070', '#93cf7e', '#69b072', '#a9d88a', '#f7b9cf', '#7cc070', '#ffd3de'];

export function hallen({ vy, pensel, k }: Scen): Del {
  const o = new THREE.Object3D(), grupp = (z: number, d: number, ...del: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...del); vy.rot.add(g); vy.bitar.push({ g, z, d }); return g; };
  const satt = (m: THREE.InstancedMesh, i: number) => { o.updateMatrix(); m.setMatrixAt(i, o.matrix); };

  // ---------- Golvet långt där nere, med ett helt kontor på ----------
  const matta = new THREE.Mesh(farga(new THREE.PlaneGeometry(31, D + 1).rotateX(-P / 2), '#7fa3c4'), malatMaterial('hallgolv', `
vec2 p=vRum;float v1=n3(vec3(p.x*.11,2.,p.y*.11)),v2=n3(vec3(p.x*.26+4.,5.,p.y*.26)),v=abs(p.x-sin(p.y*.13)*1.8);
vec3 f=mix(${glsl('#6f97bd')},${glsl('#8fb3d1')},smoothstep(.46,.53,v1));f=mix(f,${glsl('#e2c48e')},smoothstep(.62,.66,v2)*.7);f=mix(f,${glsl('#f3dfb8')},1.-smoothstep(1.9,2.05,v));
diffuseColor.rgb=f*mix(vec3(1.),vec3(1.12,1.02,.86),smoothstep(-10.,8.,p.x));`));
  matta.position.set(0, GOLV, ZM);
  grupp(ZM, D, matta);
  const upptaget = (x: number, z: number) => HINDER.some((h) => h.typ !== 'lampa' && z < h.z + h.d / 2 + 2.6 && z > h.z - h.d / 2 - 2.6 && (h.typ !== 'bord' || abs(x) > 4.6));
  const platser = Array.from({ length: 17 * 4 }, (_, i) => ({ x: [-10.6, -5.2, 5.2, 10.6][i % 4] + (slump(i, 1) - 0.5) * 0.7, z: -243 - Math.floor(i / 4) * 5 + (i % 2) * 1.6, v: (slump(i, 2) - 0.5) * 0.3 })).filter((q) => q.z > z1 + 8 && !upptaget(q.x, q.z));
  const bord = manga(vy, ihop([pa(kloss(3.7, 0.18, 1.8, '#f6dfb6', 0.06), 0, 1.66, 0), ...[-1, 1].map((s) => pa(brada(0.14, 1.6, 1.5, '#fffaf0'), s * 1.6, 0.8, 0)), pa(kloss(1.7, 1.06, 0.14, '#3a3540', 0.05), 0.25, 2.5, -0.5), pa(brada(1.5, 0.86, 0.02, '#a9e4f7'), 0.25, 2.5, -0.42), pa(cyl(0.12, 0.3, 0.3, '#3a3540', 8), 0.25, 1.88, -0.5), pa(brada(1.1, 0.06, 0.4, '#e8edf2'), 0.2, 1.79, 0.25), pa(cyl(0.16, 0.14, 0.3, '#ff9fb8', 9), -1.2, 1.9, 0.1), pa(brada(0.6, 0.12, 0.8, '#ffe45c'), 1.35, 1.82, 0.1, [0, 0.3, 0])]), platser.length, 0.05);
  const stolar = manga(vy, ihop([pa(boll(0.62, '#ffffff', 10), 0, 1.15, 0, [0, 0, 0], [1, 0.3, 1]), pa(boll(0.62, '#ffffff', 10), 0, 1.95, 0.5, [0.2, 0, 0], [1, 0.95, 0.26]), pa(cyl(0.08, 0.08, 0.9, '#6b7486', 6), 0, 0.6, 0), pa(cyl(0.5, 0.56, 0.12, '#6b7486', 8), 0, 0.14, 0)]), platser.length, 0.05, [K.rod, K.gul, K.mint, K.orange, K.rosa, '#8a9be0']);
  platser.forEach((q, i) => {
    o.position.set(q.x, GOLV, q.z); o.rotation.set(0, q.v, 0); o.scale.setScalar(1); satt(bord.m, i);
    o.position.set(q.x + (slump(i, 4) - 0.5) * 1.2, GOLV, q.z + 1.7); o.rotation.set(0, (slump(i, 5) - 0.5) * 1.9, 0); satt(stolar.m, i);
  });
  for (const q of [bord, stolar]) { q.m.castShadow = false; q.m.frustumCulled = q.k.frustumCulled = false; grupp(ZM, D, q.m, q.k); }

  // ---------- Väggarna under fönstren, taket, bjälkarna och ventilationstrummorna ----------
  for (let i = 0; i < 12; i++) {
    const m = z0 - (i + 0.5) * BAGE;
    for (const s of [-1, 1]) {
      pensel.smatt(m, pa(brada(0.7, -GOLV, BAGE + 0.02, i % 2 ? '#b4c9db' : '#a9c0d5'), s * 14.4, GOLV / 2, m));
      pensel.stort(m, pa(kloss(1, 0.5, BAGE + 0.04, '#fffaf0', 0.08), s * 14.3, -0.12, m), pa(kloss(0.9, 0.34, BAGE + 0.04, '#7d9fbd', 0.06), s * 14.35, GOLV + 0.17, m), pa(kloss(0.5, -GOLV - 0.5, 0.6, '#eef3f6', 0.1), s * 14.1, GOLV / 2, m + BAGE / 2),
        pa(cyl(0.55, 0.55, BAGE - 0.2, '#b4c6d4', 14), s * 9.9, 11.1, m, [P / 2, 0, 0]), pa(ring(0.6, 0.09, '#e8eff4', P * 2, [6, 18]), s * 9.9, 11.1, m + BAGE / 2), ...[-1.4, 1.4].map((d) => pa(cyl(0.05, 0.05, 1.1, K.metall, 6), s * 9.9, 12, m + d * 1.6)),
        // Väggen ovanför fönstren, med en list i skarven.
        pa(brada(0.6, TAK - 9, BAGE + 0.02, i % 2 ? '#dfe7ec' : '#d5e0e8'), s * 14.4, 9.2 + (TAK - 9) / 2, m), pa(kloss(0.7, 0.3, BAGE + 0.04, '#fffaf0', 0.08), s * 14.25, 9.45, m));
    }
    pensel.smatt(m, pa(brada(28.8, 0.24, BAGE + 0.02, i % 2 ? '#f0dfc4' : '#ecd8ba'), 0, TAK + 0.62, m));
    pensel.stort(m, pa(kloss(28.8, 0.62, 0.8, '#fffaf0', 0.14), 0, TAK + 0.3, m + BAGE / 2));
  }
  pensel.stort(z1, pa(kloss(28.8, 0.62, 0.8, '#fffaf0', 0.14), 0, TAK + 0.3, z1));
  for (const [i, { p, mot: m, s }] of MUNNAR.entries()) {
    const r = m.clone().sub(p).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), r), b = p.clone().addScaledVector(r, -1.2), f = i % 2 ? K.mint : '#ff9fb8';
    pensel.stort(p.z, ror([[s * 9.9, 11.1, p.z - 2.6], [s * 9, 10.9, p.z - 2.5], [s * 7.6, 10, p.z - 2.1], b.toArray() as V3, p.toArray() as V3], 0.62, '#b4c6d4', 18, 12),
      svarv([[0.6, -0.5], [0.72, -0.3], [1.12, 0.3], [1.2, 0.42], [1.1, 0.46], [0.66, -0.2], [0, -0.24]], (x, y) => (Math.hypot(x) < 0.7 && y > -0.3 ? '#4a5a72' : y > 0.28 ? '#fffaf0' : f), 24).applyQuaternion(q).translate(p.x, p.y, p.z), ring(0.66, 0.1, '#e8eff4', P * 2, [6, 18]).rotateX(P / 2).applyQuaternion(q).translate(b.x, b.y, b.z));
  }
  // Banden i munnarna: de hänger rakt ner, och står rakt ut när det blåser.
  const BA = 6, bandform = farga(new THREE.PlaneGeometry(0.17, 1.9, 1, 7).translate(0, -0.95, 0), '#ffffff'), bp = bandform.attributes.position;
  for (let i = 0; i < bp.count; i++) bp.setZ(i, sin(bp.getY(i) * 3.4) * 0.09 * -bp.getY(i));
  bandform.computeVertexNormals();
  const band = new THREE.InstancedMesh(bandform, malatMaterial('ventband'), MUNNAR.length * BA);
  (band.material as THREE.Material).side = THREE.DoubleSide;
  band.frustumCulled = false;
  for (let i = 0; i < band.count; i++) band.setColorAt(i, new THREE.Color(['#ff7f9a', '#fffaf0', '#7fd0a8'][i % 3]));
  grupp((PUSTAR[0].z + PUSTAR[1].z) / 2 - 4.6, 28, band);

  // ---------- Lamporna ----------
  const S = new Samling(0.04), lampor = [...HINDER.flatMap((h, nr) => (h.typ === 'lampa' ? [{ x: h.x, y: h.y, z: h.z, f: nr ? '#7fd0b0' : '#ff9a5c', nr }] : [])), ...([[-11.3, 5.8, -235.5, '#ff9fb8'], [11.3, 5.2, -245, '#ffd34d'], [-11.3, 5.2, -251, '#7fd0b0'], [11.3, 5.9, -260, '#ff9a5c'], [-11.3, 5.6, -291.5, '#ffd34d'], [11.3, 5.2, -295, '#ff9fb8'], [-11.3, 5.4, -313, '#ff9a5c'], [11.3, 5.6, -323, '#7fd0b0']] as const).map(([x, y, z, f]) => ({ x, y, z, f, nr: -1 }))].map((q, i) => {
    const h = TAK - q.y, skarm = S.sak(skarmen(h, q.f)), sladd = S.sak(pa(cyl(0.045, 0.045, h - 0.7, '#4a4256', 6), 0, -(h - 0.7) / 2, 0), 0.02);
    for (const g of [skarm, sladd]) (g.position.set(q.x, TAK, q.z), vy.rot.add(g));
    pensel.smatt(q.z, pa(cyl(0.3, 0.36, 0.14, '#fffaf0', 14), q.x, TAK - 0.02, q.z));
    return { ...q, skarm, sladd, sv: 0, sx: 0, fas: i * 1.7, undan: 0 };
  });
  S.bygg(vy, -279, 100);

  // ---------- Skrivbordet: en hurts på var sida, och en öppning med sladdar i taket ----------
  const B = HINDER.find((h) => h.typ === 'bord')!, bx = B.typ === 'bord' ? B.x : 0, halv = B.typ === 'bord' ? B.halv + 0.25 : 0, under = B.typ === 'bord' ? B.under + 0.15 : 0, topp = under + 0.8, vb = bx - halv + 13.9, hb = 13.9 - (bx + halv);
  pensel.stort(B.z, pa(kloss(27.8, 0.8, B.d + 0.5, '#d99f63', 0.3), 0, under + 0.4, B.z), pa(kloss(27.9, 0.16, 0.2, '#f0c48c', 0.06), 0, under + 0.62, B.z + B.d / 2 + 0.24),
    stall(hurts(vb, under - GOLV, B.d - 0.5, '#f4efe6'), -13.9 + vb / 2, GOLV, B.z), stall(hurts(hb, under - GOLV, B.d - 0.5, '#e7f0f4'), 13.9 - hb / 2, GOLV, B.z),
    // Skärmen, tangentbordet, muggen, pennorna och böckerna ovanpå.
    pa(kloss(8.6, 3.7, 0.5, '#fffaf0', 0.3), 3.4, topp + 2.35, B.z - 2.6), pa(kloss(8, 3.1, 0.12, '#79c4e6', 0.12), 3.4, topp + 2.4, B.z - 2.32), pa(kloss(2.6, 0.3, 1.9, '#e2e8ee', 0.12), 3.4, topp + 0.15, B.z - 2.6), pa(cyl(0.3, 0.34, 0.8, '#e2e8ee', 14), 3.4, topp + 0.5, B.z - 2.7),
    ...[[-2.6, 0.9, 2.4, 0.5, '#ffe28a'], [0, 1.2, 1.4, 1.1, '#ff9fb8'], [2.4, 0.7, 2.2, 0.8, '#8fe0b0']].map(([x, y, b, h, f]) => pa(kloss(b as number, h as number, 0.06, f as string, 0.08), 3.4 + (x as number), topp + 1.6 + (y as number), B.z - 2.24)),
    pa(kloss(5.6, 0.34, 2, '#fffaf0', 0.14), 3.2, topp + 0.17, B.z + 1.6), ...Array.from({ length: 27 }, (_, i) => pa(kloss(0.5, 0.2, 0.46, i % 7 === 3 ? '#ffb347' : '#cfdae4', 0.08), 0.86 + (i % 9) * 0.585, topp + 0.4, B.z + 1.05 + Math.floor(i / 9) * 0.55)),
    stall(mugg(1.2, 2.2, '#ff7f86', '#7a4a2b', '#fffaf0'), -4.4, topp, B.z + 1.4, 0.5), stall(svarv([[1.02, 0], [1.1, 0.1], [1.1, 2.1], [1, 2.16], [0.94, 0.3], [0, 0.3]], '#4f86c6', 24), -8.9, topp, B.z - 0.6), ...[K.gul, K.rod, K.gron, K.orange].map((f, i) => pa(penna(3.6, 0.2, f), -8.9 + sin(i * 1.7) * 0.45, topp + 2.1, B.z - 0.6 + cos(i * 1.7) * 0.45, [cos(i) * 0.22, 0, P / 2 + sin(i * 2) * 0.24])),
    stall(bok(4.2, 0.7, 2.9, K.gron), 10.6, topp, B.z - 0.8, 0.2), stall(bok(3.8, 0.6, 2.6, K.gul), 10.5, topp + 0.7, B.z - 0.8, -0.12),
    // Undersidan: en skena och sladdar som hänger i bågar, ut mot sidorna där ingen flyger. De kommer ut ur hurtsarna, så att inga ändar syns.
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => ror([[bx + s * (halv + 0.3), under - 0.3 - i * 0.4, B.z + 3 - i * 2.6], [bx + s * (halv - 1 - i * 0.2), under - 0.62 + i * 0.05, B.z + 2.4 - i * 2.6], [bx + s * (halv - 2.4), under - 0.05, B.z + 1.8 - i * 2.6]] as V3[], 0.1, ['#ff9a5c', '#3a3540', '#fffaf0'][i], 14, 6))));

  // ---------- Tejprullen på högkant, på en hög böcker ----------
  const R = HINDER.find((h) => h.typ === 'rulle')!;
  if (R.typ === 'rulle') {
    const yttre = 5.35, tejp = (p: [number, number][], f: string, n: number) => farga(new THREE.LatheGeometry([...p, p[0]].map(([x, y]) => new THREE.Vector2(x, y)), n).rotateX(P / 2), f), h = R.d / 2, ner = R.y - yttre, t = (ner - GOLV) / 3;
    pensel.stort(R.z, tejp([[R.r + 0.42, -h], [yttre - 0.12, -h], [yttre, -h + 0.14], [yttre, h - 0.14], [yttre - 0.12, h], [R.r + 0.42, h]], '#f4d98f', 48).translate(R.x, R.y, R.z), tejp([[R.r, -h + 0.16], [R.r + 0.46, -h + 0.16], [R.r + 0.46, h - 0.16], [R.r, h - 0.16]], '#5b93cf', 44).translate(R.x, R.y, R.z),
      ...[4.55, 4.82, 5.08].map((r) => pa(ring(r, 0.03, '#d9b565', P * 2, [5, 48]), R.x, R.y, R.z + h + 0.005)),
      // En bit tejp som har släppt och krullar sig.
      pa(farga(new THREE.BoxGeometry(2.5, 0.07, R.d - 0.3, 8, 1, 1).translate(1.25, 0, 0), '#ffe9ad'), R.x - 1.4, R.y + yttre - 0.1, R.z, [0, 0, 0.26]),
      ...[[9.6, K.rod, 0.08], [8.8, '#fffaf0', -0.1], [8, K.gron, 0.05]].map(([b, f, v], i) => stall(bok(b as number, t, R.d + 1.8 - i * 0.3, f as string), R.x, GOLV + i * t, R.z, v as number)), ...[-1, 1].map((s) => pa(kloss(1.1, 1.1, R.d, '#c98f5a', 0.2), R.x + s * 2.6, ner + 0.42, R.z, [0, 0, s * 0.42])));
  }

  // ---------- Häcken i sin låda, och trädkronorna vid kanterna som är mjuka att falla i ----------
  const H = HINDER.find((h) => h.typ === 'hack')!;
  if (H.typ === 'hack') pensel.stort(H.z, pa(kloss(28.4, 1.5, H.d, '#c98f5a', 0.2), 0, 0.6, H.z), pa(kloss(28.4, 0.2, H.d + 0.3, '#e4b27c', 0.08), 0, 1.36, H.z), pa(brada(28.4, -GOLV, H.d - 0.7, '#dfe8ef'), 0, GOLV / 2, H.z), ...Array.from({ length: 9 }, (_, i) => pa(kloss(0.34, -GOLV, 0.2, '#fffaf0', 0.06), -13 + i * 3.25, GOLV / 2, H.z + H.d / 2 - 0.3)));
  const G0 = krona(), lovet = (platser: { x: number; y: number; z: number; s: number; v: number }[], z: number, d: number, farger = LOV) => { const q = manga(vy, G0, platser.length, 0.06, farger); q.m.frustumCulled = q.k.frustumCulled = false; q.m.castShadow = false; grupp(z, d, q.m, q.k); return { q, platser }; };
  const kanten = (z: number, s: number, rader: number, fro: number) => Array.from({ length: rader * 11 }, (_, i) => { const rad = i % rader, x = -14.5 + (Math.floor(i / rader) + (rad % 2) * 0.5) * 2.75 + (slump(i, fro) - 0.5) * 0.6; return { x, y: -2 - slump(i, fro + 1) * 0.5, z: z - s * (1.2 + rad * 2.5) + (slump(i, fro + 2) - 0.5) * 0.7, s: 1.45 + slump(i, fro + 3) * 0.35, v: slump(i, fro + 4) * 6 }; });
  const gront = [lovet(kanten(z0, 1, 4, 1), z0 - 5, 11), lovet(kanten(z1, -1, 3, 11), z1 + 4, 9), lovet(Array.from({ length: 28 }, (_, i) => ({ x: -13.6 + (i % 14) * 2.1 + (slump(i, 21) - 0.5) * 0.5, y: i < 14 ? 1.95 : 3.12, z: H.z + (i % 2 ? 0.45 : -0.45), s: 1.16 + slump(i, 22) * 0.14, v: slump(i, 23) * 6 })), H.z, 4, ['#6cb877', '#7cc070', '#93cf7e', '#5faa6c', '#7cc070', '#ffb9cd', '#8ccf86'])];
  // Stammarna under kronorna, och de vitmålade kanterna med murgröna som hänger ner.
  for (const [z, s, n] of [[z0, 1, 5], [z1, -1, 4]] as const) for (let i = 0; i < n * 2; i++) pensel.smatt(z - s * 3, pa(cyl(0.28, 0.4, 4.4, '#8a6448', 8), -12.6 + (i * 25.2) / (n * 2 - 1), GOLV + 2.1, z - s * (2.4 + (i % 2) * 4.6)));
  for (const [z, s] of [[z0 + 0.3, 1], [z1 - 0.3, -1]] as const) {
    const kant: G[] = [];
    for (let i = 0; i < 9; i++) kant.push(pa(kloss(3.24, 0.5, 0.62, i % 2 ? '#fffaf0' : '#eef0ee', 0.14), -12.96 + i * 3.24, -0.19, z));
    for (let i = 0; i < 17; i++) { const x = -13.6 + i * 1.6 + slump(i, 7 + s) * 1.1, l = 0.4 + slump(i, 8 + s) ** 2 * 1.9, n = 2 + Math.round(l * 3); kant.push(ror([[x, 0.05, z - s * 0.1], [x + 0.06, 0.02, z - s * 0.42], [x + sin(i) * 0.12, -l * 0.6, z - s * 0.5], [x + sin(i * 2) * 0.16, -l, z - s * 0.48]] as V3[], 0.04, '#4f9a5c', 8, 5), ...Array.from({ length: n }, (_, j) => { const q = (j + 0.4) / n; return pa(storblad(0.26 + slump(j, i) * 0.2, 0.3, (i + j) % 3 ? '#6cb877' : '#8ccf86', [4, 3]), x + sin(i + q * 5) * 0.12, -l * q + 0.08, z - s * 0.5, [s > 0 ? 2.2 : 1.1, (slump(j, i + 3) - 0.5) * 2.4, (j % 2 ? 1 : -1) * 0.9]); })); }
    pensel.stort(z, ...kant, pa(brada(28.6, -GOLV, 0.5, '#a9c0d5'), 0, GOLV / 2, z + s * 0.1));
  }

  // ---------- Solstrålarna genom fönstren ----------
  const stralar: G[] = [];
  for (let i = 0; i < 6; i++) { const z = z0 - 5 - i * 16.4, g = new THREE.BufferGeometry(), b = 4.6; g.setAttribute('position', new THREE.Float32BufferAttribute([-14, 9.2, z, -14, 9.2, z - b, 6.5, GOLV, z - 7, 6.5, GOLV, z - 7 - b], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)).setIndex([0, 1, 2, 2, 1, 3]); stralar.push(g); }
  const stral = new THREE.Mesh(ihop(stralar), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { dn: dimma.nara, dl: dimma.langt }, vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vU;varying float vD;uniform float dn,dl;void main(){float a=smoothstep(0.,.16,vU.x)*(1.-smoothstep(.84,1.,vU.x))*(1.-vU.y)*smoothstep(0.,.12,vU.y)*(.72+.28*step(.5,fract(vU.x*2.+.25)));gl_FragColor=vec4(vec3(1.,.8,.46)*a*.2*(1.-smoothstep(dn,dl,vD))*smoothstep(2.,8.,vD),1.);}` }));
  stral.renderOrder = 4;
  stral.frustumCulled = false;
  grupp(ZM, D, stral);

  // ---------- Månens minne: ballonger som driver omkring, och tre som bär barnets teckning av månen ----------
  const NB = 13, FB = ['#ffe45c', '#ff9fc0', '#8accff', '#c9a2f5', '#ff9a5c', '#8fe0b0', '#ff7f86', '#ffd1e0', '#a8e4f5', '#e8ecf8'], bal = manga(vy, ballong(), NB, 0.045, FB), snoren = new THREE.InstancedMesh(farga(new THREE.CylinderGeometry(0.022, 0.022, 1, 5).translate(0, -0.5, 0), '#fffaf0'), new THREE.MeshBasicMaterial({ color: '#5a4f60' }), NB);
  bal.m.frustumCulled = bal.k.frustumCulled = snoren.frustumCulled = false;
  const TAVLA = new THREE.Vector3(3, 4.4, -311.5), luft = Array.from({ length: NB }, (_, i) => { const tre = i < 3, hem = tre ? new THREE.Vector3(TAVLA.x + (i - 1) * 0.95, TAVLA.y + 1.5 + (i === 1 ? 0.42 : 0), TAVLA.z) : new THREE.Vector3((slump(i, 61) - 0.5) * 15, 1.6 + slump(i, 62) * 6, -305.5 - (i - 3) * 1.25); return { hem, p: hem.clone(), v: new THREE.Vector3(), r: tre ? 0.62 : 0.72 + slump(i, 63) * 0.34, tre }; });
  const bild = hangd('mane', 2.1, 0.02), pinne = sak(ihop([pa(piller(0.06, 2.2, '#b9783f'), 0, 0.04, 0, [0, 0, P / 2]), ...[-1.16, 1.16].map((x) => pa(boll(0.1, K.gul, 10), x, 0.04, 0))]), 0.035), tavla = grupp(TAVLA.z, 4, bild, pinne);
  grupp(-311, 16, bal.m, bal.k, snoren);

  // ---------- Landningen: dokumentförstöraren och högen av remsor ----------
  const F = MOBLER.forstorare, RE = 150, remsa = farga(new THREE.PlaneGeometry(0.13, 1.5, 1, 9).translate(0, 0, 0), '#ffffff'), rp = remsa.attributes.position;
  for (let i = 0; i < rp.count; i++) { const l = rp.getY(i), a = l * 3.1; rp.setY(i, sin(a) * 0.2 + l * 0.34); rp.setZ(i, cos(a) * 0.2); }
  remsa.computeVertexNormals();
  const remsor = new THREE.InstancedMesh(remsa, malatMaterial('pappersremsor'), RE);
  (remsor.material as THREE.Material).side = THREE.DoubleSide;
  remsor.receiveShadow = true;
  remsor.frustumCulled = false;
  for (let i = 0; i < RE; i++) {
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / RE), rand = i > RE * 0.82;
    o.position.set(REMSOR.x + sin(a) * r * (REMSOR.r + (rand ? 0.9 * slump(i, 71) : -0.1)), rand ? 0.1 : (1 - r * r) * 0.95 + 0.08, REMSOR.z + cos(a) * r * (REMSOR.r + (rand ? 0.9 * slump(i, 72) : -0.1)));
    o.rotation.set(slump(i, 73) * 6, slump(i, 74) * 6, slump(i, 75) * 6);
    o.scale.setScalar(0.85 + slump(i, 76) * 0.5);
    satt(remsor, i);
    remsor.setColorAt(i, new THREE.Color(REMSFARG[i % 5]));
  }
  grupp(REMSOR.z, 6, remsor);
  pensel.stort(REMSOR.z, pa(farga(new THREE.SphereGeometry(1, 26, 12, 0, P * 2, 0, P / 2), '#f3ece0'), REMSOR.x, -0.02, REMSOR.z, [0, 0, 0], [REMSOR.r * 0.98, 0.94, REMSOR.r * 0.98]),
    pa(kloss(F.b, 2.4, F.d, '#8da2b8', 0.24), F.x, 1.3, F.z), pa(kloss(F.b + 0.2, 0.95, F.d + 0.2, '#3f4a63', 0.26), F.x, 2.95, F.z), pa(kloss(F.b * 0.74, 0.12, 0.34, '#1f2433', 0.05), F.x, 3.42, F.z), pa(kloss(F.b * 0.7, 1.5, 0.08, '#cfe0ec', 0.1), F.x, 1.3, F.z + F.d / 2 + 0.02), pa(cyl(0.16, 0.16, 0.1, '#7fe08a', 14), F.x + F.b * 0.32, 2.98, F.z + F.d / 2 + 0.12, [P / 2, 0, 0]), ...[-0.6, -0.2, 0.2].map((x) => pa(kloss(0.24, 0.1, 0.06, '#8da2b8', 0.03), F.x + x, 2.98, F.z + F.d / 2 + 0.13)),
    pa(kloss(F.b * 0.62, 1.5, 0.05, '#fffaf0', 0.02), F.x, 3.95, F.z, [-0.12, 0, 0.03]), ...[-1, 1].flatMap((s) => [-1, 1].map((d) => pa(boll(0.17, K.mork, 10), F.x + s * F.b * 0.4, 0.14, F.z + d * F.d * 0.38))));

  const dir = new THREE.Vector3(), ner = new THREE.Vector3(0, -1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), blas = PUSTAR.map(() => 0), c = new THREE.Vector3();
  return { rita(b, t, dt) {
    if (!nara(vy, z0 + 20, z1 - 6, 34, 20)) return;
    const f = k.flyg, kz = b.kam.position.z, flyger = f.fas === 'flyger' || f.fas === 'dyker';
    // Lamporna gungar lite, och far iväg när planet tar i dem. Sladden smalnar av när kameran passerar, så att den inte klipper genom bilden.
    for (const q of lampor) {
      if (q.nr >= 0 && f.krockat < dt * 1.5 && abs(f.z - q.z) < 6) (q.sv += 2.6), (q.sx += (q.x - f.x) * 0.5);
      const vx = q.skarm.rotation.x, vz = q.skarm.rotation.z;
      // Draget efter planet får den att svänga ut åt sidan, så att den inte skymmer hundarna när kameran kommer efter.
      const drag = q.nr >= 0 ? klam((9.5 - abs(kz - q.z - 3)) / 4) * 0.42 * (q.x < 0 ? -1 : 1) : 0;
      q.undan = mot(q.undan, drag, 2.6, dt);
      q.sv += (-vx * 9 - q.sv * 0.7 + sin(t * 0.9 + q.fas) * 0.12) * dt;
      q.sx += ((q.undan - vz) * 14 - q.sx * 2.4 + cos(t * 0.8 + q.fas) * 0.12) * dt;
      q.skarm.rotation.set(vx + q.sv * dt, 0, vz + q.sx * dt);
      q.sladd.rotation.copy(q.skarm.rotation);
      const s = klam((kz - q.z - 3) / 4, 0.001, 1);
      q.sladd.scale.set(s, 1, s);
    }
    // Banden i trummorna.
    PUSTAR.forEach((q, i) => { const pa = f.fas === 'flyger' && f.pust === i && f.z < q.z + 9; blas[i] = mot(blas[i], f.i_pusten && f.pust === i ? 1 : pa ? 0.45 : 0.06, 5, dt); });
    MUNNAR.forEach(({ p, mot: m }, i) => {
      const w = blas[i >> 1];
      dir.copy(m).sub(p).normalize();
      qa.setFromUnitVectors(ner, dir);
      for (let j = 0; j < BA; j++) {
        const a = (j / BA) * P * 2;
        o.position.set(p.x + cos(a) * 0.86, p.y + sin(a) * 0.7, p.z).addScaledVector(dir, 0.4);
        o.quaternion.identity().slerp(qa, klam(w * 1.05 + sin(t * (9 + j * 2) + j * 2) * 0.1 * w)).multiply(qb.setFromAxisAngle(c.set(1, 0, 0), sin(t * (15 + j) + j * 3) * 0.22 * w + sin(t * 1.3 + j) * 0.05));
        o.scale.set(1, 1 + 0.25 * w, 1);
        o.updateMatrix();
        band.setMatrixAt(i * BA + j, o.matrix);
      }
    });
    band.instanceMatrix.needsUpdate = true;
    // Ballongerna knuffas undan av planet och driver tillbaka.
    luft.forEach((q, i) => {
      c.set(f.x, f.y + 0.8, f.z).sub(q.p);
      const d = c.length();
      if (flyger && d < 4) q.v.addScaledVector(c, (-(4 - d) / d) * dt * 16);
      c.copy(q.hem).setY(q.hem.y + sin(t * 0.9 + i * 1.7) * 0.22).sub(q.p);
      q.v.addScaledVector(c, dt * 0.8).multiplyScalar(Math.exp(-dt * 1.1));
      q.p.addScaledVector(q.v, dt);
    });
    c.copy(luft[0].p).add(luft[1].p).add(luft[2].p).multiplyScalar(1 / 3).y -= 1.75;
    tavla.position.copy(c);
    tavla.rotation.set(luft[1].v.z * 0.08, -0.1 + sin(t * 0.6) * 0.1, -luft[1].v.x * 0.08);
    luft.forEach((q, i) => {
      o.position.copy(q.p);
      o.quaternion.identity();
      o.rotation.set(klam(q.v.z * 0.1, -0.6, 0.6), 0, klam(-q.v.x * 0.1, -0.6, 0.6));
      o.scale.setScalar(q.r);
      satt(bal.m, i);
      const fast = q.tre ? c.set(tavla.position.x + (i - 1) * 0.8, tavla.position.y + 0.05, tavla.position.z) : c.set(q.p.x - q.v.x * 0.5 + sin(t + i) * 0.2, q.p.y - q.r * 1.2 - 1.7, q.p.z - q.v.z * 0.5);
      dir.set(q.p.x, q.p.y - q.r * 1.15, q.p.z);
      o.position.copy(dir);
      o.scale.set(1, dir.distanceTo(fast), 1);
      o.quaternion.setFromUnitVectors(ner, fast.sub(dir).normalize());
      satt(snoren, i);
    });
    bal.m.instanceMatrix.needsUpdate = snoren.instanceMatrix.needsUpdate = true;
    for (const { q, platser } of gront) {
      platser.forEach((e, i) => { o.position.set(e.x + sin(t * 0.8 + e.v) * 0.08, e.y + sin(t * 0.6 + e.v) * 0.06, e.z); o.rotation.set(0, e.v, sin(t * 0.7 + i) * 0.03); o.scale.set(e.s, e.s * 0.86, e.s); satt(q.m, i); });
      q.m.instanceMatrix.needsUpdate = true;
    }
  }, handelse(sc, h) {
    if (h.typ === 'kontor:bollhav' && h.z < z0) for (let i = 0; i < 12; i++) sc.varld?.kasta(h.x, -0.6, h.z, sin(i * 0.53) * 2.4, 4 + (i % 4), cos(i * 0.53) * 2.4, LOV[i % 5], 0.17);
  } };
}
