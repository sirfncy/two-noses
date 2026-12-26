import * as THREE from 'three';
import { INST } from '../../installningar';
import { HISS, IHOP, MANEN, UPP } from '../../regler/kontor/hissen';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boll, cyl, farga, ihop, kantad, lada, pa, piller, ring, ror, sak, svarv, utanSkugga } from '../former';
import { manga } from '../gardsdjur';
import type { Bilden } from '../kapitelvy';
import { VEMFARG } from '../ringar';
import { Handlingsknapp } from '../symbol';
import { darr, klam, mjuk, mot, Tassplats, type Del, type Scen } from './del';
import { glas, K, P, type G, type V3 } from './form';
import { sitt } from './pose';
import { skarm, snitt, snittsak } from './snitt';
import { utsikten, type Utsikt } from './utsikt';

/** Glashissen, den lugna stunden. I reglerna står den still. I bild är det allt utanför som sjunker: först ljusgården, sedan landskapet, och till sist kommer våningen ner och ställer sig framför. */
const { sin } = Math, X = HISS.b, FRAM = HISS.z + HISS.d, BAK = HISS.z - HISS.d, HOJD = 7.8, HELA = UPP.utsikt + UPP.vaning, DORR = 3;
/** En pärla för varje plats på resan, i platsens färg. */
const PARLOR = ['#8fd36a', '#ffc24a', '#7ff0e4', '#5cb4f0', '#ff9fc0', '#f4f8ff', '#ffe99a', '#f0b060', '#ff7a4a'], PLATSER = INST.kontor.hiss.plingar, N = PLATSER.length, SISTA = PLATSER[N - 1];
const [c0, c1, v0] = [new THREE.Color(), new THREE.Color(), new THREE.Vector3()];

export function hissen({ vy, k, liten, stor }: Scen): Del {
  // ---------- Väggen i ljusgården, med bågfönster ut mot trädgården ----------
  const vagg: G[] = [], ram = K.vit;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const x = s * (7.3 + i * 4.6), b = 3.7;
      vagg.push(pa(lada(4.7, 0.95, 0.62, '#dfe8ef', 0.12), x, 0.47, FRAM), pa(lada(4.7, 3, 0.5, '#dfe8ef', 0.12), x, 8, FRAM), pa(ring(b / 2, 0.16, ram, P, [7, 26]), x, 4.7, FRAM + 0.1), pa(lada(0.16, 5.6, 0.24, ram, 0.05), x, 3.7, FRAM + 0.05), pa(lada(b, 0.16, 0.24, ram, 0.05), x, 3, FRAM + 0.05), pa(lada(b, 0.16, 0.24, ram, 0.05), x, 4.7, FRAM + 0.05));
      // Hörnen ovanför bågen.
      for (const q of [-1, 1]) { const f = new THREE.Shape([new THREE.Vector2(0, 0)]); f.moveTo(q * b / 2, 0); f.lineTo(q * (b / 2 + 0.5), 0); f.lineTo(q * (b / 2 + 0.5), 1.95); f.lineTo(0, 1.95); f.absarc(0, 0, b / 2, P / 2, q > 0 ? 0 : P, q > 0); vagg.push(pa(farga(new THREE.ExtrudeGeometry(f, { depth: 0.4, bevelEnabled: false, curveSegments: 14 }), '#dfe8ef'), x, 4.7, FRAM - 0.2)); }
    }
    for (const x of [5.05, 9.6, 13.9]) vagg.push(pa(lada(0.7, 9.4, 0.8, '#eef3f6', 0.16), s * x, 4.7, FRAM));
    // Buskar precis utanför.
    for (let i = 0; i < 5; i++) vagg.push(pa(boll(0.9 + (i % 3) * 0.22, ['#7fae52', '#93bf5e', '#6d9f54'][i % 3], 12), s * (5.9 + i * 1.9), 0.5, FRAM - 1.6 - (i % 2) * 0.8, [0, i, 0], [1.2, 0.95, 1]));
  }
  // Ett eget stycke, så att den är borta när de är uppe och kameran åker fram genom hissen.
  skarm(vy, FRAM, 1, vagg);
  // Balken ovanför ingången för sig: kameran står utanför, och på väg upp skulle den sjunka rakt genom bilden framför hundarna.
  const balk = skarm(vy, FRAM, 1, [pa(lada(10.6, 1.5, 0.8, '#eef3f6', 0.2), 0, 8.7, FRAM)]);

  // ---------- Korgen ----------
  const korg = new THREE.Group(), fast = new THREE.Group(), GULD = '#e9b44c';
  const golv: G[] = [pa(lada(X * 2, 0.5, HISS.d * 2 - 0.05, '#fff3dc', 0.2), 0, -0.21, HISS.z), pa(lada(X * 2 - 0.7, 0.06, HISS.d * 2 - 0.75, '#c98f5a', 0.03), 0, 0.045, HISS.z), pa(ring(3.05, 0.09, GULD, P * 2, [5, 60]), 0, 0.075, HISS.z, [P / 2, 0, 0], [1.2, 1, 0.3]), pa(ring(2.75, 0.05, '#fff3dc', P * 2, [5, 60]), 0, 0.075, HISS.z, [P / 2, 0, 0], [1.2, 1, 0.3])], stolpar: G[] = [];
  for (const s of [-1, 1]) {
    for (const [x, z] of [[X - 0.08, FRAM - 0.1], [X - 0.08, BAK + 0.1]] as const) stolpar.push(pa(piller(0.1, HOJD, '#fffaf0'), s * x, HOJD / 2, z), pa(boll(0.17, GULD, 12), s * x, 0.12, z));
    stolpar.push(ror([[s * (X - 0.24), 1.35, FRAM - 0.5], [s * (X - 0.24), 1.35, HISS.z], [s * (X - 0.24), 1.35, BAK + 0.5]] as V3[], 0.075, GULD, 12, 8), ...[-3, 0, 3].map((z) => pa(piller(0.05, 0.3, GULD), s * (X - 0.12), 1.35, HISS.z + z, [0, 0, P / 2])));
  }
  stolpar.push(...[FRAM - 0.1, BAK + 0.1].map((z) => pa(lada(X * 2, 0.24, 0.24, '#fffaf0', 0.08), 0, HOJD, z)), ...[-1, 1].map((s) => pa(lada(0.24, 0.24, HISS.d * 2, '#fffaf0', 0.08), s * (X - 0.08), HOJD, HISS.z)));
  golv.push(...[HISS.plattor.liten, HISS.plattor.stor].map(([x, z]) => pa(ring(HISS.r + 0.1, 0.07, '#fff3dc', P * 2, [6, 40]), x, 0.09, z, [P / 2, 0, 0])));
  // Stolparna och väggen rivs upp när de har gått ut genom dem, för då står kameran på fel sida. Golvet är alltid helt.
  const VAGGSNITT = snitt();
  fast.add(sak(ihop(golv), 0.04), snittsak(ihop(stolpar), 0.04, VAGGSNITT));
  // Glaset: allt som sitter fast är en form, och de fyra dörrarna är likadana.
  const ruta = glas(0.34, '#ffe9d6'), klart = ruta.opacity, rutor: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    rutor.push(new THREE.PlaneGeometry(HISS.d * 2, HOJD).rotateY(P / 2).translate(s * X, HOJD / 2, HISS.z));
    for (const z of [FRAM, BAK]) rutor.push(new THREE.PlaneGeometry(X - DORR, HOJD).translate((s * (X + DORR)) / 2, HOJD / 2, z));
  }
  const glaset = new THREE.Mesh(mergeGeometries(rutor), ruta), dorrglas = new THREE.InstancedMesh(new THREE.PlaneGeometry(DORR, HOJD).translate(0, HOJD / 2, 0), ruta, 4), list = manga(vy, kantad(pa(lada(DORR, 0.16, 0.1, GULD, 0.05), 0, 0.12, 0)), 4, 0.03);
  glaset.renderOrder = dorrglas.renderOrder = 6;
  list.m.castShadow = false;
  for (const m of [dorrglas, list.m, list.k]) m.frustumCulled = false;
  fast.add(glaset);
  korg.add(dorrglas, list.m, list.k);
  // Plattorna: var sin, i hundens färg, med en krans av små prickar.
  const plattor = ([['skall', HISS.plattor.liten], ['klibb', HISS.plattor.stor]] as const).map(([vem, [x, z]]) => {
    const g = sak(ihop([svarv([[HISS.r, 0], [HISS.r, 0.08], [HISS.r * 0.9, 0.13], [0, 0.13]], VEMFARG[vem], 38), ...Array.from({ length: 12 }, (_, i) => pa(cyl(0.055, 0.055, 0.03, '#fff6e2', 9), sin(i * 0.5236) * 0.8, 0.13, Math.cos(i * 0.5236) * 0.8))]), 0.04);
    g.position.set(x, 0.05, z);
    korg.add(g);
    // Knappen svävar över den som ska tända nästa plats på resan. Den följer med korgen upp.
    const knapp = new Handlingsknapp(vem, 0.62);
    korg.add(knapp.g);
    return { g, tass: new Tassplats(vy, vem, x, 0.19, z, null, 0.8, 1.1), knapp, farg: new THREE.Color(VEMFARG[vem]) };
  });
  // Pärlorna på stolpen tänds en i taget, en för varje plats.
  const parlor = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(0.155, 18, 12), (_x, y) => c0.set('#ffffff').multiplyScalar(0.86 + 0.14 * klam(y * 5 + 0.3))), new THREE.MeshBasicMaterial({ vertexColors: true }), N), parlkant = new THREE.InstancedMesh(new THREE.SphereGeometry(0.187, 18, 12), new THREE.MeshBasicMaterial({ color: '#2b2138', side: THREE.BackSide }), N), o = new THREE.Object3D();
  // Färgerna finns från början, så att kortet gör i ordning rätt material redan när kapitlet byggs.
  for (let i = 0; i < N; i++) parlor.setColorAt(i, c0.set('#ffffff'));
  parlor.frustumCulled = parlkant.frustumCulled = false;
  for (let i = 0; i < N; i++) parlor.setColorAt(i, c0.set('#8a7f94'));
  korg.add(fast, parlor, parlkant);
  vy.rot.add(korg);

  // ---------- Våningen där uppe: golvet runt schaktet, väggen och dörrarna till korridoren ----------
  const vaning = new THREE.Group(), V = 12.5, TRA = '#c58a55', VAGG = '#e7d3b8', W: G[] = [], zv = BAK - 0.42;
  for (const s of [-1, 1]) {
    W.push(pa(lada(9.3, 0.9, 9, TRA, 0.14), s * 9.4, -0.43, HISS.z - 0.1), pa(lada(11, V, 0.5, VAGG, 0.1), s * (DORR + 5.5), V / 2, zv), pa(lada(11, 1.9, 0.6, '#8fa9c4', 0.1), s * (DORR + 5.5), 0.95, zv), pa(lada(11, 0.18, 0.74, '#fffaf0', 0.06), s * (DORR + 5.5), 1.95, zv), pa(lada(11, 0.44, 0.7, '#fffaf0', 0.08), s * (DORR + 5.5), 0.22, zv), pa(lada(0.5, 6.4, 0.76, '#fffaf0', 0.14), s * (DORR + 0.2), 3.2, zv),
      // En lampett på var sida.
      pa(cyl(0.2, 0.5, 0.36, GULD, 16), s * 5.4, 4.12, zv + 0.62), pa(piller(0.07, 0.6, GULD), s * 5.4, 4, zv + 0.4, [P / 2, 0, 0]));
  }
  W.push(pa(lada(DORR * 2 + 1.2, V - 6.3, 0.56, VAGG, 0.1), 0, 6.3 + (V - 6.3) / 2, zv), pa(lada(DORR * 2 + 1.5, 0.5, 0.8, '#fffaf0', 0.14), 0, 6.5, zv));
  vaning.add(snittsak(ihop(W), 0.05, VAGGSNITT));
  // Ovanför dörrarna: en solfjäder av glas med en ruta, för varje plats.
  const sol: G[] = Array.from({ length: N }, (_, i) => { const a = P - (i + 0.5) * (P / N), f = new THREE.Shape(); f.absarc(0, 0, 1.95, a - 0.148, a + 0.148, false); f.absarc(0, 0, 0.7, a + 0.12, a - 0.12, true); f.closePath(); return pa(farga(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 8 }), PARLOR[i]), 0, 6.9, zv + 0.3); });
  vaning.add(utanSkugga(snittsak(ihop([...sol, pa(boll(0.42, GULD, 16), 0, 6.95, zv + 0.32, [0, 0, 0], [1, 1, 0.5])]), 0.035, VAGGSNITT)));
  // Det som lyser: lampetterna, och ljuset i dörrarnas runda fönster.
  const lampor: THREE.Mesh[] = [], lyser = (g: G) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })); lampor.push(m); return m; };
  vaning.add(lyser(ihop([-1, 1].flatMap((s) => [pa(boll(0.42, '#ffeeb4', 18), s * 5.4, 4.6, zv + 0.62)]))));
  // Skenet runt dem tonar ut mjukt över väggen, som runt lamporna i korridoren.
  const sken = new THREE.Mesh(mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(5, 5).translate(s * 5.4, 4.6, zv + 0.5))), new THREE.ShaderMaterial({
    uniforms: { kvar: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float kvar;varying vec2 vP;void main(){float a=max(0.,1.-length(vP));gl_FragColor=vec4(1.,.8,.46,a*a*.85*kvar);}',
  }));
  lampor.push(sken);
  vaning.add(sken);
  const blad = [-1, 1].map((s) => {
    const g = snittsak(ihop([pa(lada(DORR, 6.1, 0.22, '#3f6fa8', 0.1), 0, 3.05, 0), pa(ring(0.82, 0.12, GULD, P * 2, [7, 30]), 0, 3.9, 0.12), pa(lada(DORR - 0.7, 1.5, 0.08, '#5b8cc4', 0.05), 0, 1.35, 0.1), pa(piller(0.08, 1.2, GULD), -s * (DORR / 2 - 0.34), 2.6, 0.22)]), 0.04, VAGGSNITT);
    g.add(lyser(pa(cyl(0.76, 0.76, 0.05, '#ffe2a0', 28), 0, 3.9, 0.11, [P / 2, 0, 0])));
    vaning.add(g);
    return g;
  });
  vy.rot.add(vaning);

  // ---------- Utsikten byggs med resten av kapitlet och är gömd tills de är på väg dit ----------
  const utsikt: Utsikt = utsikten();
  utsikt.g.position.z = BAK - 0.5;
  utsikt.g.visible = false;
  vy.rot.add(utsikt.g);
  const vagfarg = new THREE.Color('#fff7da');
  let w = 0, vag = -1, sedan: number[] = Array(N).fill(9), sitter = [0, 0], still = [0, 0], far = false, ljus = 0;
  const egna = new Set<THREE.Object3D>();
  plattor.forEach((p) => egna.add(p.tass.g));
  const ljuset = (b: Bilden, q: number, kv: number) => {
    // Kvällssolen kommer snett framifrån, så att hundarna får en ljus kant och långa skuggor mot kameran.
    b.sol.position.lerp(v0.copy(b.sol.target.position).add(new THREE.Vector3(-25, 15 - kv * 4, -15)), q);
    b.sol.color.lerp(c0.set('#ffb878').lerp(c1.set('#e9a0b8'), kv), q);
    b.sol.intensity += (2.5 - kv * 0.9 - b.sol.intensity) * q;
    b.luft.color.lerp(c0.set('#ffe3cc').lerp(c1.set('#c4b8f2'), kv), q);
    b.luft.groundColor.lerp(c0.set('#c59aa6').lerp(c1.set('#7a6699'), kv), q);
    b.luft.intensity += (1.42 - kv * 0.2 - b.luft.intensity) * q;
  };
  return { rita(b, t, dt) {
    const q = k.hiss, H = vy.v.hundar, mitt = (H[0].z + H[1].z) / 2, nara = mitt < -325 && mitt > -396, uppe = q.klar;
    const lyft = q.aker ? q.lyft : 0, syns = nara && !uppe && mitt < -331;
    korg.visible = nara;
    vaning.visible = nara && (uppe || HELA - lyft < 11);
    utsikt.g.visible = syns;
    vy.fjarran.visible = !syns && mitt > BAK;
    if (far !== syns) (far = syns), (b.kam.far = syns ? 5000 : 400), b.kam.updateProjectionMatrix();
    // Allt utanför sjunker. Korgen står kvar.
    vy.rot.position.y = -lyft;
    if (!nara) return;
    const forbi = mjuk(-mitt, -zv + 0.4, -zv + 5.4);
    VAGGSNITT.iris.value.set((H[0].x + H[1].x) / 2, 1.5, mitt - 1.5, forbi * 15);
    // Det som inte får något hål bleknar eller krymper i stället, innan kameran far igenom det.
    const kvar = 1 - mjuk(forbi, 0.08, 0.3);
    for (const m of [...lampor, glaset, dorrglas, list.m, list.k, parlor, parlkant]) m.visible = kvar > 0.01;
    for (const m of lampor) if (m.material instanceof THREE.ShaderMaterial) m.material.uniforms.kvar.value = kvar; else (m.material as THREE.MeshBasicMaterial).opacity = kvar;
    ruta.opacity = klart * kvar;
    korg.position.y = lyft;
    vaning.position.y = uppe ? 0 : HELA;
    for (const a of vy.bitar) if (!egna.has(a.g) && (uppe ? a.z > BAK && a.z < -214 : a.z < BAK - 0.2)) a.g.visible = false;
    if (lyft > 0.02) balk.visible = false;
    const tid = q.aker ? q.tid : 0, kv = mjuk(tid, 5, PLATSER[MANEN]), P0 = PLATSER.slice(0, MANEN + 1);
    w = q.aker && tid < SISTA + 2.2 ? mot(w, 1, 1.4, dt) : mot(w, 0, 1.6, dt);
    if (w > 0.005) ljuset(b, w, kv);
    if (syns) {
      vag = vag < 0 ? -1 : vag > 1.4 ? -1 : vag + dt / 2.1;
      // Ljusen längs vägen är framme vid en plats precis när den vaknar.
      const n = P0.findIndex((x) => tid < x), i = n < 0 ? 7 : n, a = i ? P0[i - 1] : 1.4;
      ljus = i >= 7 ? 7 : i + klam((tid - a) / (P0[i] - a));
      utsikt.rita(t, dt, { vaken: PLATSER.map((x) => mjuk(tid, x - 0.2, x + 1.9)), kvall: kv, mane: mjuk(tid, 13, 18.1), ljus: Math.max(0, ljus - 1), vag, vagfarg, upp: lyft, hela: q.aker });
    }

    // Dörrarna: in stängs de framifrån, ut öppnas de med våningens egna.
    const ut = 1 - mjuk(q.ut), glipa = [1 - (uppe ? 1 : mjuk(q.in)), uppe ? ut : 0];
    for (let i = 0; i < 4; i++) {
      o.position.set((i % 2 ? 1 : -1) * (DORR / 2 + DORR * 0.98 * glipa[i >> 1]), 0.02, i < 2 ? FRAM - 0.12 : BAK + 0.14);
      o.scale.set(1, kvar, 1);
      o.updateMatrix();
      dorrglas.setMatrixAt(i, o.matrix);
      list.m.setMatrixAt(i, o.matrix);
    }
    dorrglas.instanceMatrix.needsUpdate = list.m.instanceMatrix.needsUpdate = true;
    blad.forEach((g, i) => g.position.set((i ? 1 : -1) * (DORR / 2 + DORR * 1.02 * (uppe ? ut : 0)), 0.02, zv + 0.42));
    ([liten, stor] as const).forEach((i, n) => {
      const p = plattor[n], pa_ = q.pa[i] || q.aker, [x, z] = q.platta(i), vid = Math.hypot(H[i].x - x, H[i].z - z) < HISS.r;
      p.g.position.y = mot(p.g.position.y, vid || pa_ ? 0.0 : 0.05, 12, dt);
      p.tass.rita(t, dt, !q.aker && !uppe, vid, vid);
      p.tass.g.position.y = p.g.position.y + 0.15 + (q.aker ? 0 : 0);
      const h = H[i], tur = q.tur(i);
      p.knapp.g.position.set(h.x, h.y + (n ? 2.35 : 1.8), h.z);
      p.knapp.rita(t, dt, tur);
      // Den som står still sätter sig och tittar ut.
      const ror = Math.hypot(h.vx, h.vz) > 0.4;
      still[i] = ror || !q.aker ? 0 : still[i] + dt;
      sitter[i] = mot(sitter[i], still[i] > 0.7 && tid < 24.8 ? 1 : 0, still[i] > 0.7 ? 3.4 : 9, dt);
      if (sitter[i] > 0.01) {
        sitt(b.hundar[i], sitter[i]);
        // De ser mot det som just har tänts, och en gång på varandra.
        const pa2 = tid > 16.4 && tid < 17.5, sida = pa2 ? (i === liten ? -1 : 1) * 0.8 : [0.25, -0.2, 0.35, -0.3, 0.1, 0.25, -0.35][Math.min(6, Math.max(0, Math.floor(ljus)))];
        b.hundar[i].hallning.titta = { sida, upp: pa2 ? 0 : 0.16 };
      }
    });
    for (let i = 0; i < N; i++) {
      sedan[i] = q.aker && tid >= PLATSER[i] ? tid - PLATSER[i] : -1;
      const pa_ = uppe ? 1 : sedan[i] < 0 ? 0 : mjuk(sedan[i], 0, 0.35), s0 = (0.82 + 0.18 * pa_) * (1 + darr(sedan[i], 16, 4) * 0.35 * +(sedan[i] >= 0));
      // Den som står på tur har färgen på hunden som ska trycka. Månen och vulkanen är bådas och får sin egen färg redan då.
      const tur = i === q.tanda ? (q.tur(liten) ? 1 : 0) + (q.tur(stor) ? 2 : 0) : 0, s = s0 * (tur ? 1.12 + 0.1 * sin(t * 5) : 1);
      o.position.set(X - 0.1, 1.75 + i * 0.36, BAK + 0.32);
      o.scale.setScalar(s * kvar);
      o.updateMatrix();
      parlor.setMatrixAt(i, o.matrix);
      parlkant.setMatrixAt(i, o.matrix);
      parlor.setColorAt(i, tur ? c0.copy(IHOP.includes(i) ? c1.set(PARLOR[i]) : plattor[tur - 1].farg) : c0.set('#8a7f94').lerp(c1.set(PARLOR[i]), pa_));
    }
    parlor.instanceMatrix.needsUpdate = parlkant.instanceMatrix.needsUpdate = parlor.instanceColor!.needsUpdate = true;
  }, handelse(_, h) {
    // Varje tryck uppe i hissen går som en våg av ljus längs resan, i hundens färg.
    if (!k.hiss.aker || (h.typ !== 'kontor:tand' && (vag >= 0 || (h.typ !== 'skall' && h.typ !== 'klibb')))) return;
    vag = 0;
    if (h.hund !== undefined) vagfarg.copy(plattor[h.hund === liten ? 0 : 1].farg).lerp(c0.set('#ffffff'), 0.25);
  } };
}
