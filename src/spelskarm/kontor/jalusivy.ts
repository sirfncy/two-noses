import * as THREE from 'three';
import { INST } from '../../installningar';
import { BAND, HANDTAGET, HYLLAN, JALUSI, KOPPEN, SPARREN } from '../../regler/kontor/jalusin';
import { boll, cyl, glsl, ihop, lada, malatMaterial, pa, piller, ring, slump } from '../former';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { darr, knappover, mot, nara, Tassplats, vaxer, type Del, type Scen } from './del';
import { K, kartong, P, pappershog, penna, stall, vaxt, type G } from './form';
import { koppen } from './kaffevy';
import { Samling } from './samling';
import { skarm } from './snitt';

/** Den andra halvan av finalen: godsbandet som går åt fel håll, handtaget som bara en jätte når och jalusin som faller igen. */
const { sin, abs } = Math, B = BAND.b / 2, L = BAND.z0 - BAND.z1, MITT = (BAND.z0 + BAND.z1) / 2, RAM = '#5d6884', GULD = '#e9b44c', LAMELL = 11;
export function jalusin({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.jalusin, u = { gatt: { value: 0 } };
  // Bandet: mörkt gummi med ljusa vinklar som pekar åt det håll det går.
  const band = new THREE.Mesh(lada(BAND.b, 0.12, L + 0.3, '#ffffff', 0.03), malatMaterial('godsband', `
{vec2 p=vRum;float z=p.y-gatt,s=fract(z/.42);vec3 f=mix(${glsl('#5a6178')},${glsl('#6a728b')},step(.5,s));f*=.94+.12*n3(vec3(p.x*4.,z*4.,1.));
float v=fract((z+abs(p.x)*.8)/3.);f=mix(f,${glsl('#ffd35c')},smoothstep(.0,.02,v)*(1.-smoothstep(.17,.19,v))*step(abs(p.x),1.5));f=mix(f,${glsl('#3c4154')},step(${(B - 0.16).toFixed(2)},abs(p.x)));diffuseColor.rgb=f;}`, { huvud: 'uniform float gatt;\n', uniformer: u }));
  band.receiveShadow = true;
  band.position.set(0, 0, MITT);
  vy.rot.add(band);
  vy.bitar.push({ g: band, z: MITT, d: L });
  for (const [z, f] of [[BAND.z0 + 0.12, GULD], [BAND.z1 - 0.1, GULD]] as const) pensel.stort(z, pa(lada(BAND.b + 0.5, 0.16, 0.34, f, 0.06), 0, 0.01, z));
  // Räckena, disken framför och allt gods som står bakom den.
  for (const s of [-1, 1]) {
    pensel.stort(MITT, pa(lada(0.24, 0.95, L + 0.9, '#a9c3da', 0.08), s * (B + 0.15), 0.48, MITT), pa(lada(0.34, 0.16, L + 1.1, K.mork, 0.07), s * (B + 0.15), 1.02, MITT));
    const bred = 14 - B - 0.2, x = s * (B + 0.2 + bred / 2), zd = BAND.z0 + 0.4;
    pensel.stort(zd, pa(lada(bred, 1.15, 0.5, '#d8a56c', 0.1), x, 0.57, zd), pa(lada(bred + 0.06, 0.18, 0.8, '#fff6e2', 0.07), x, 1.2, zd), ...[0, 1, 2, 3].map((i) => pa(lada(bred / 4 - 0.4, 0.62, 0.1, i % 2 ? '#c98f5a' : '#e2b98a', 0.05), x - bred / 2 + (bred / 4) * (i + 0.5), 0.56, zd + 0.25)));
    for (let i = 0; i < 9; i++) {
      const n = i + (s > 0 ? 20 : 0), px = s * (B + 1.7 + (i % 3) * 3.6 + slump(n) * 0.7), pz = BAND.z0 - 1.9 - Math.floor(i / 3) * 3.9 - slump(n, 2);
      pensel.stort(pz, n % 5 === 4 ? stall(vaxt(0.6, 2.4, 9, [K.vit, K.gul, K.himmel][n % 3], undefined, n), px, 0, pz) : n % 5 === 2 ? stall(pappershog(1.5, 1.1, 1.2, n), px, 0, pz, slump(n, 3)) : stall(kartong(1.7 + slump(n, 4) * 0.6, 1.2 + slump(n, 5) * 0.8, 1.6, n, false), px, 0, pz, (slump(n, 6) - 0.5) * 0.7));
    }
  }
  // Väggen med hålet, och lådan där jalusin rullas upp.
  const H = 5.4, bv = 14 - B, zv = JALUSI.z, vagg: G[] = [...[-1, 1].flatMap((s) => [pa(lada(bv, H, 0.5, '#ecd9bd', 0.08), s * (B + bv / 2), H / 2, zv), pa(lada(bv, 1.1, 0.58, '#8fa9c4', 0.08), s * (B + bv / 2), 0.55, zv), pa(lada(0.34, JALUSI.h + 0.1, 0.8, RAM, 0.09), s * (B + 0.1), JALUSI.h / 2, zv)]), pa(lada(28, 0.3, 0.7, '#fffaf0', 0.1), 0, H, zv), pa(lada(BAND.b + 1, 1.2, 1.1, RAM, 0.24), 0, JALUSI.h + 0.55, zv + 0.1), ...[-1.4, 0, 1.4].map((x) => pa(boll(0.13, GULD, 10), x, JALUSI.h + 0.6, zv + 0.66))];
  // Pennorna på hyllan ovanför hör ihop med väggen, så att titthålet går genom dem också när hundarna har kommit förbi.
  vagg.push(...['#7fd0a8', '#ffc42e'].map((f, i) => pa(penna(BAND.b - 0.3, 0.2, f), i ? 0.12 : -0.1, HYLLAN.y, HYLLAN.z - 0.42 * (i + 1))));
  skarm(vy, zv, 2.4, vagg, 0.05);
  const s = new Samling(0.045);
  const lameller = Array.from({ length: LAMELL }, (_, i) => s.lagg(vy, [lada(BAND.b, JALUSI.h / LAMELL + 0.02, 0.14, i % 2 ? '#c9d3df' : '#b3c0cf', 0.05), ...(i === 0 ? [pa(lada(BAND.b, 0.2, 0.26, K.rod, 0.07), 0, -0.08, 0), pa(ring(0.2, 0.06, K.mork), 0, 0.12, 0.14)] : [])], 0, 0, zv));
  // Handtaget på sin höga stolpe, och repet genom trissorna fram till lådan.
  const X = HANDTAGET.x, zs = BAND.z0 + 0.4, trissa = (x: number, y: number, z: number) => pa(ihop([cyl(0.26, 0.26, 0.13, GULD, 20), pa(cyl(0.09, 0.09, 0.22, K.mork, 12), 0, 0, 0)]), x, y, z, [0, 0, P / 2]), T1 = [X, 4.3, zs + 0.15] as const, T2 = [X, 4.6, zv + 0.75] as const, T3 = [-B + 0.2, JALUSI.h + 0.55, zv + 0.75] as const;
  pensel.stort(zs, pa(lada(0.34, 3.4, 0.34, RAM, 0.1), X, 2.9, zs - 0.1), pa(lada(0.7, 0.24, 0.6, RAM, 0.08), X, 4.5, zs), trissa(...T1));
  pensel.stort(zv, pa(piller(0.1, 0.9, RAM), X, 4.6, zv + 0.45, [P / 2, 0, 0]), trissa(...T2));
  const handtag = s.lagg(vy, [pa(piller(0.11, 1.1, VEMFARG.klibb), 0, 0, 0, [0, 0, P / 2]), ...[-1, 1].map((v) => pa(piller(0.045, 0.62, K.metall), v * 0.24, 0.27, 0, [0, 0, v * 0.86])), pa(boll(0.12, K.metall, 10), 0, 0.5, 0)], X, HANDTAGET.y, zs + 0.4);
  // Spärren på andra sidan: en blå spak med en vajer upp till lådan.
  pensel.stort(SPARREN.z, pa(cyl(0.5, 0.6, 0.24, RAM, 24), SPARREN.x + 2.9, 0.12, SPARREN.z), pa(piller(0.12, 1, RAM), SPARREN.x + 2.9, 0.7, SPARREN.z));
  const spak = s.lagg(vy, [pa(piller(0.09, 0.9, K.metall), 0, 0.45, 0), pa(boll(0.24, VEMFARG.skall, 16), 0, 0.98, 0), pa(cyl(0.2, 0.2, 0.3, GULD, 16), 0, 0, 0, [P / 2, 0, 0])], SPARREN.x + 2.9, 1.2, SPARREN.z);
  // Pennorna som bandet skakar ner från hyllan ovanför jalusin. De ligger tvärs över hela bandet, så det går bara att hoppa.
  const pennor = ['#ffc42e', '#7fd0a8', '#ff8f7a'].map((f) => s.lagg(vy, penna(BAND.b - 0.3, INST.kontor.jalusin.pennor.tjock / 2, f), 0, -9, HYLLAN.z, 0.04));
  s.bygg(vy, MITT, L + 16);
  pensel.stort(KOPPEN.z, pa(cyl(0.7, 0.8, 0.12, '#d8a56c', 26), KOPPEN.x, 0.04, KOPPEN.z), stall(koppen(K.gul), KOPPEN.x, 0.08, KOPPEN.z));
  const rep = Array.from({ length: 4 }, () => { const r = new Rep(0.05, 14); vy.rot.add(r.g); vy.bitar.push({ g: r.g, z: MITT, d: L + 6 }); return r; });
  vy.grepp.set('jalusin', () => ({ p: handtag.position.toArray(), r: 0.12, ut: 0.35 }));

  const hall = new Tassplats(vy, 'klibb', X, 0, HANDTAGET.z + 2.1, 'hall', 1.15, 1.5), start = new Tassplats(vy, 'skall', 0, 0, BAND.z0 + 1.1), kopp = knappover(vy, 'skall', KOPPEN.x, 1.6, KOPPEN.z, 0.6), skall = new Tassplats(vy, 'skall', SPARREN.x + 1.6, 0, SPARREN.z + 0.4, 'klick');
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let ner = 0, vinkel = +q.klar, oppen = q.oppen;
  return { rita(_, t, dt) {
    if (!nara(vy, BAND.z0 + 6, SPARREN.z - 4)) return void ((hall.g.visible = start.g.visible = skall.g.visible = false), (kopp.g.visible = false));
    hall.g.visible = start.g.visible = skall.g.visible = true;
    const D = vy.v.hundar, E = D[liten], haller = D[stor].fast === 'jalusin', jatte = vy.v.typer[stor].kropp.hojd > 1.7, laddad = k.krafter.kaffe[liten];
    u.gatt.value = q.stracka % 1260;
    ner = mot(ner, +haller, 14, dt);
    handtag.position.set(X, HANDTAGET.y - 0.45 * ner + (haller ? 0 : sin(t * 2.2) * 0.02), zs + 0.4);
    // Lamellerna åker upp i lådan en efter en. När spärren slår om rullas den upp fort, men aldrig i ett enda ryck.
    oppen += Math.max(-7 * dt, Math.min(7 * dt, q.oppen - oppen));
    const skak = q.duns < 0.6 ? darr(q.duns, 40, 7) * 0.12 : 0, hojd = JALUSI.h / LAMELL, upp = oppen * (JALUSI.h - 0.1);
    lameller.forEach((m, i) => { const y = hojd * (i + 0.5) + upp; m.position.set(0, Math.min(y, JALUSI.h + 0.4), zv + skak * sin((y / JALUSI.h) * P)); });
    pennor.forEach((m, i) => { const p = q.pennor[i]; m.visible = p.pa; m.scale.setScalar(Math.max(0.01, vaxer(p.ny / 0.22))); m.position.set(0, p.y, p.z); m.rotation.set(p.ny < 0.5 ? (0.5 - p.ny) * 5 : 0, 0, p.ny < 0.75 ? sin(p.ny * 26) * 0.05 * (0.75 - p.ny) : 0); });
    rep[0].satt(a.copy(handtag.position).setY(handtag.position.y + 0.55), b.set(...T1), 0);
    rep[1].satt(a.set(...T1), b.set(...T2), 0.5 * (1 - ner));
    rep[2].satt(a.set(...T2), b.set(...T3), 0.12 * (1 - ner));
    vinkel = mot(vinkel, +q.klar, 9, dt);
    spak.rotation.z = -0.75 + vinkel * 1.5;
    rep[3].satt(a.set(SPARREN.x + 2.9 - sin(spak.rotation.z) * 0.98, 1.2 + 0.96 * Math.cos(spak.rotation.z), SPARREN.z), b.set(B - 0.2, JALUSI.h + 0.5, zv - 0.3), 0.3 * (1 - vinkel));
    const snart = k.blacket.klar && !q.klar && k.blacket.behov < 0;
    hall.rita(t, dt, snart && jatte, abs(D[stor].x - X) < 1.4 && abs(D[stor].z - HANDTAGET.z - 2.1) < 1.4, haller, q.oppen);
    start.rita(t, dt, snart && laddad > 2 && E.z > BAND.z0, abs(E.x) < 1.2 && abs(E.z - BAND.z0 - 1.1) < 1.2);
    skall.rita(t, dt, !q.klar && E.z < zv, E.z < zv);
    kopp.rita(t, dt, snart && laddad <= 2 && E.z > BAND.z0, Math.hypot(E.x - KOPPEN.x, E.z - KOPPEN.z) < 1.4);
  }, handelse(vy_, h) {
    const w = vy_.varld;
    if (!w) return;
    if (h.typ === 'kontor:jalusiduns') { vy_.stot(0.4); w.puff(h.x, 0.7, h.z + 0.6, '#ffffff', 7, 2.2); }
    if (h.typ === 'kontor:snubblar') { vy_.stot(0.2); w.puff(h.x, 0.4, h.z, '#ffffff', 6, 1.6); }
    if (h.typ === 'kontor:penna') w.puff(0, 0.1, h.z, '#cfc7bb', 3, 1);
    if (h.typ === 'kontor:jalusiner') w.puff(0, 0.1, h.z + 0.4, '#cfc7bb', 4, 1.2);
    if (h.typ === 'kontor:sparren') for (let i = 0; i < 12; i++) w.kasta((slump(i) - 0.5) * 4, 3, h.z + 3, (slump(i, 2) - 0.5) * 3, 2 + slump(i, 3) * 3, (slump(i, 4) - 0.5) * 3, [VEMFARG.skall, VEMFARG.klibb, '#fffdf6'][i % 3], 1);
  } };
}
