import * as THREE from 'three';
import { HAVET, MATKNAPP, PAPPERSKANT, REMSA, SKRIVARE } from '../../regler/kontor/papper';
import { MOBLER } from '../../varldar/kontoret';
import { boll, cyl, farga, ihop, lada, malatMaterial, pa, piller, prick, ring, slump, svarv } from '../former';
import { manga } from '../gardsdjur';
import { VEMFARG } from '../ringar';
import { hangd } from './dammen';
import { klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { kloss, bulle, K, knappform, mugg, P, skiva, stall, type G, type V3 } from './form';
import { Samling } from './samling';
import { TECKNING, teckningsbild } from './teckningar';

/** Godisfabrikens minne: skrivaren matar ut barnets teckning i jätteformat, som ett band över ett hav av bollar i karamellfärger. Bredvid står fikabordet. */
const { sin, cos } = Math, KARAMELL = ['#ff8fb8', '#ffd34d', '#8fe0b0', '#8accff', '#ffa45c', '#c9a2f5', '#ff7a7a'];
const FRAN = HAVET.z0 + 0.3, LANGD = HAVET.z0 - HAVET.z1 + 1.3;

/** Pappret som kommer ut. Det ligger på bollarna och gungar lite, och änden rullar ihop sig när ingen håller i den. */
function pappersband() {
  const nr = TECKNING.fabrik, u = { langd: { value: 1 }, krull: { value: 1 }, ark: { value: teckningsbild() } };
  const g = farga(new THREE.PlaneGeometry(REMSA.b, 1, 2, 72).rotateX(-P / 2).translate(0, 0, -0.5), '#ffffff');
  const m = new THREE.Mesh(g, malatMaterial('pappersband', `
float s=vS,fram=langd-s,kx=vQ.x/${REMSA.b.toFixed(2)}+.5,rad=fram/${(REMSA.b * 0.93).toFixed(3)},n=floor(rad);
vec3 f=vec3(1.,.985,.95);vec2 r=vec2(kx,fract(rad));
if(r.x>.045&&r.x<.955&&r.y>.045&&r.y<.955&&fram>.25){vec2 q=vec2((r.x-.045)/.91,1.-(r.y-.045)/.91);vec3 b=texture2D(ark,vec2((${nr % 4}.+q.x)/4.,1.-(${Math.floor(nr / 4)}.+1.-q.y)/2.)).rgb;
float t=mod(n,3.);f=t<.5?b:t<1.5?b.grb:b.brg;f=mix(f,vec3(1.,.985,.95),.12);}
if(!gl_FrontFacing)f=vec3(.95,.93,.9);
float kant=min(${(REMSA.b / 2).toFixed(2)}-abs(vQ.x),fram);diffuseColor.rgb=mix(vec3(.17,.13,.17),f,smoothstep(.028,.05,kant));`, {
    huvud: 'uniform sampler2D ark;uniform float langd;varying float vS;\n', uniformer: u,
    horn: ['uniform float langd,krull;varying float vS;\n', `vS=-position.z*langd;float s=vS,s0=langd-1.7*krull,uu=max(0.,s-s0),R=.46/max(krull,.001),a=uu/R;
transformed.z=-(min(s,s0)+R*sin(a));transformed.y=R*(1.-cos(a))+(.035*sin(s*2.1-tid*2.4)+.02*sin(s*3.7+tid*1.7+position.x))*smoothstep(0.,1.2,s)*(1.-.7*krull*smoothstep(s0-.5,s0,s));`],
  }));
  (m.material as THREE.Material).side = THREE.DoubleSide;
  m.frustumCulled = false;
  m.receiveShadow = true;
  return { m, u };
}

export function pappret({ vy, pensel, k, liten, stor }: Scen): Del {
  const zm = (HAVET.z0 + HAVET.z1) / 2, d = HAVET.z0 - HAVET.z1, S = new Samling(0.04);
  // ---------- Bollhavet: stora och små om vartannat, med en mörk botten under ----------
  const botten = new THREE.Mesh(new THREE.PlaneGeometry(31, d + 1.4).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#8a6f9c', fog: true }));
  botten.position.set(0, -1.02, zm);
  vy.rot.add(botten);
  vy.bitar.push({ g: botten, z: zm, d });
  const platser: [number, number, number][] = [];
  for (let r = 0, z = HAVET.z0 - 0.12; z > HAVET.z1 - 0.1; z -= 0.68, r++) for (let x = -14.4 + (r % 2) * 0.4; x < 14.6; x += 0.8) platser.push([x + (slump(platser.length, 1) - 0.5) * 0.34, z + (slump(platser.length, 2) - 0.5) * 0.3, slump(platser.length, 3)]);
  const N = platser.length, klot = new THREE.SphereGeometry(0.46, 10, 4, 0, P * 2, 0, P * 0.64), bollar = new THREE.InstancedMesh(farga(klot, (_x, y) => new THREE.Color(y > 0.2 ? '#ffffff' : '#e8e0ea')), malatMaterial('karameller', '', { huvud: '' }), N), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) bollar.setColorAt(i, c.set(KARAMELL[Math.floor(slump(i, 5) * 7)]));
  bollar.receiveShadow = true;
  bollar.frustumCulled = false;
  const linjer = manga(vy, klot, 1, 0.04).k, konturer = new THREE.InstancedMesh(linjer.geometry, linjer.material, N);
  konturer.instanceMatrix = bollar.instanceMatrix;
  konturer.frustumCulled = false;
  const hav = new THREE.Group();
  hav.add(bollar, konturer);
  vy.rot.add(hav);
  vy.bitar.push({ g: hav, z: zm, d });
  // Kanterna är mjuka kuddar i ljusa färger.
  for (const [z, fro] of [[HAVET.z0 + 0.36, 1], [HAVET.z1 - 0.36, 4]] as const) {
    const kudd: G[] = [];
    for (let x = -14.2, i = 0; x < 14.2; i++) { const b = 1.7 + slump(i, fro) * 0.8; kudd.push(pa(kloss(b - 0.04, 0.5, 0.84, ['#ffc2d8', '#fff1c4', '#c8f0d8', '#cfe6ff'][(i + fro) % 4], 0.22), x + b / 2, -0.19, z)); x += b; }
    pensel.stort(z, ...kudd);
  }

  // ---------- Skrivaren: låg i mitten, så att det går att kliva över valsarna ----------
  const V = MOBLER.skrivareV, H = MOBLER.skrivareH, valsar: THREE.Object3D[] = [], Z = SKRIVARE.z;
  pensel.stort(Z, pa(lada(5.6, 0.2, 1.5, '#8d97a8', 0.08), 0, 0.09, Z));
  for (const z of [-0.5, 0, 0.5]) {
    const v = S.sak(ihop([pa(piller(0.15, 5.1, '#4a4f60'), 0, 0, 0, [0, 0, P / 2]), ...Array.from({ length: 12 }, (_, i) => { const a = (i % 3) * 2.1, x = (Math.floor(i / 3) - 1.5) * 1.3; return prick(new THREE.Vector3(x, cos(a) * 0.155, sin(a) * 0.155), new THREE.Vector3(0, cos(a), sin(a)), 0.075, '#ffe45c'); })]), 0.03);
    v.position.set(0, 0.2, Z + z);
    vy.rot.add(v);
    valsar.push(v);
  }
  pensel.stort(Z, stall(lada(V.b, V.topp, V.d, '#f4f7fa', 0.26), V.x, V.topp / 2, Z), stall(lada(H.b, H.topp, H.d, '#f4f7fa', 0.26), H.x, H.topp / 2, Z), stall(lada(V.b + 0.06, 0.3, V.d + 0.06, '#5f7fb8', 0.12), V.x, 0.18, Z), stall(lada(H.b + 0.06, 0.3, H.d + 0.06, '#5f7fb8', 0.12), H.x, 0.18, Z),
    // Färgpatronerna: fyra glasburkar med bläck i karamellfärger.
    ...['#35b8e8', '#ff6fa8', '#ffd21f', '#4a4256'].flatMap((f, i) => [stall(cyl(0.17, 0.17, 0.3, f, 16), H.x - 0.6 + i * 0.4, H.topp + 0.13, Z - 0.2), stall(cyl(0.18, 0.18, 0.08, '#ffffff', 16), H.x - 0.6 + i * 0.4, H.topp + 0.31, Z - 0.2)]),
    // Skenan för skrivhuvudet, högt nog att gå under.
    ...[-2.75, 2.75].map((x) => pa(piller(0.11, 1.4, '#5f7fb8'), x, 1.6, Z - 0.45)), pa(piller(0.08, 5.7, K.metall), 0, 2.24, Z - 0.45, [0, 0, P / 2]));
  // Skrivhuvudet åker fram och tillbaka medan det skriver.
  const huvud = S.lagg(vy, [pa(lada(0.86, 0.5, 0.5, '#5f7fb8', 0.14), 0, 0, 0), pa(lada(0.3, 0.72, 0.16, K.metall, 0.05), 0, -0.45, 0), ...['#35b8e8', '#ff6fa8', '#ffd21f'].map((f, i) => pa(boll(0.09, f, 10), -0.24 + i * 0.24, 0.02, 0.26))], 2.2, 2.24, Z - 0.45);
  // Skrivarens ansikte: en liten skärm som sover, och ler med hela ansiktet när den får skriva.
  const skarmen = new THREE.Group(), ogon = S.sak(ihop([-1, 1].map((s) => pa(boll(0.13, '#ffe45c', 14), s * 0.3, 0, 0, [0, 0, 0], [1, 1.1, 0.35]))), 0), mun = S.sak(pa(ring(0.24, 0.05, '#ffe45c', P, [6, 18]), 0, 0, 0, [0, 0, P]), 0);
  skarmen.add(S.sak(lada(1.34, 0.86, 0.16, '#2b2f45', 0.16), 0.04), ogon, mun);
  ogon.position.set(0, 0.13, 0.1);
  mun.position.set(0, -0.06, 0.1);
  skarmen.position.set(V.x + 0.42, V.topp + 0.3, Z + 0.1);
  skarmen.rotation.x = -0.42;
  vy.rot.add(skarmen);
  // Knappen som ska hållas inne, stor och blå på framsidan.
  const knapp = S.sak(ihop([knappform(0.52, VEMFARG.skall), ...Array.from({ length: 7 }, (_, i) => pa(cyl(0.06, 0.06, 0.02, '#fff6e2', 10), sin(i * 0.9) * 0.34, 0.235, cos(i * 0.9) * 0.34))]), 0.045), KY = 0.72, KZ = Z + V.d / 2;
  knapp.rotation.x = P / 2 - 0.12;
  knapp.position.set(MATKNAPP.x, KY, KZ);
  vy.rot.add(knapp);
  pensel.stort(Z, pa(cyl(0.64, 0.68, 0.12, '#fff6e2', 28), MATKNAPP.x, KY, KZ + 0.02, [P / 2 - 0.12, 0, 0]));

  const band = pappersband();
  band.m.position.set(0, REMSA.y + 0.02, FRAN);
  vy.rot.add(band.m);
  vy.bitar.push({ g: band.m, z: zm, d: d + 4 });
  // Klämman i pappersänden har ett handtag i Kådas färg, och där tar svansen tag.
  const klamma = new THREE.Group();
  klamma.add(S.sak(ihop([pa(lada(1.5, 0.3, 0.34, VEMFARG.klibb, 0.09), 0, 0.06, 0), ...[-0.55, -0.2, 0.2, 0.55].map((x) => prick(new THREE.Vector3(x, 0.215, 0), new THREE.Vector3(0, 1, 0), 0.075, '#fff6e2')), ...[-0.4, 0, 0.4].map((x) => prick(new THREE.Vector3(x, 0.06, 0.175), new THREE.Vector3(0, 0, 1), 0.07, '#fff6e2')), pa(ring(0.34, 0.07, K.metall, P * 1.3, [8, 24]), 0, 0.52, -0.02, [0, 0, -P * 0.15])]), 0.04));
  vy.rot.add(klamma);
  vy.grepp.set('pappret', () => ({ p: [klamma.position.x, klamma.position.y + 0.55, klamma.position.z], r: 0.3, ut: 0.55 }));
  // Två häftstift, ett i varje färg, faller ner och spikar fast pappret när båda är över.
  const stift = [VEMFARG.skall, VEMFARG.klibb].map((f, i) => { const g = S.lagg(vy, [svarv([[0.26, 0.55], [0.3, 0.62], [0.2, 0.7], [0.15, 0.95], [0.24, 1.12], [0.24, 1.2], [0, 1.24]], f, 22), svarv([[0, 0.5], [0.3, 0.52], [0.26, 0.56]], f, 22), pa(cyl(0.035, 0.015, 0.6, K.metall, 8), 0, 0.26, 0)], i ? 1.45 : -1.45, 0, HAVET.z1 - 1); return g; });
  S.bygg(vy, (Z + HAVET.z1) / 2, Z - HAVET.z1 + 5);

  // ---------- Fikabordet, godisautomaten och originalet på sitt ställ ----------
  const B = MOBLER.fikabord, by = 1.2, steam: V3 = [B.x + 0.75, by + 1.25, B.z - 0.5];
  pensel.stort(B.z, stall(skiva(B.b / 2, 0.22, '#fffaf0', 40), B.x, by - 0.2, B.z), stall(cyl(0.24, 0.3, by - 0.2, K.metall, 16), B.x, by / 2 - 0.1, B.z), stall(skiva(0.95, 0.14, K.metall, 28), B.x, 0, B.z), stall(mugg(0.55, 1.05, K.bla, '#7a4a2b', '#fffaf0'), B.x + 0.75, by, B.z - 0.5, -0.5), stall(skiva(0.95, 0.08, '#cfe6ff', 32), B.x - 0.55, by, B.z + 0.5), stall(bulle(0.62), B.x - 0.6, by + 0.07, B.z + 0.5), stall(bulle(0.5), B.x - 0.35, by + 0.52, B.z + 0.36, 1.2));
  const G0 = MOBLER.godisautomat, gods: G[] = [pa(lada(G0.b, 5, G0.d, '#ff8fb0', 0.3), 0, 2.5, 0), pa(lada(G0.b - 0.5, 2.7, 0.2, '#6a4a78', 0.2), 0, 3.2, G0.d / 2 - 0.02), pa(lada(G0.b - 0.7, 0.6, 0.2, '#5a3d66', 0.2), 0, 0.85, G0.d / 2 + 0.01), pa(lada(G0.b + 0.1, 0.4, G0.d + 0.1, '#fff6e2', 0.14), 0, 4.95, 0), pa(cyl(0.28, 0.28, 0.16, '#ffe45c', 18), 0.95, 1.5, G0.d / 2 + 0.06, [P / 2, 0, 0])];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const f = KARAMELL[(r * 3 + i * 2) % 7], x = -0.84 + i * 0.56, y = 2.4 + r * 0.82; gods.push(pa(boll(0.21, f, 12), x, y, G0.d / 2 + 0.16), ...[-1, 1].map((s) => pa(farga(new THREE.ConeGeometry(0.13, 0.2, 7), f), x + s * 0.25, y, G0.d / 2 + 0.16, [0, 0, s * P / 2])), ...(i ? [] : [pa(lada(2.3, 0.06, 0.24, '#fff6e2', 0.03), 0, y - 0.25, G0.d / 2 + 0.14)])); }
  pensel.stort(G0.z, stall(ihop(gods), G0.x, 0, G0.z, 0.16));
  // Några karameller har rullat ut på golvet.
  pensel.stort(-182, ...[[-9.7, -182.2, 0], [-10.4, -181.3, 1], [-8.9, -183.6, 3]].map(([x, z, i]) => pa(ihop([boll(0.24, KARAMELL[i], 14), ...[-1, 1].map((s) => pa(farga(new THREE.ConeGeometry(0.16, 0.24, 8), KARAMELL[i]), s * 0.3, 0, 0, [0, 0, s * P / 2]))]), x, 0.23, z, [0, i * 1.3 + 0.4, 0.2])));
  const St = MOBLER.stall, bild = hangd('fabrik', 2.1, 0.03);
  bild.position.set(St.x, 3.1, St.z + 0.12);
  bild.rotation.set(-0.12, -0.12, 0);
  vy.rot.add(bild);
  vy.bitar.push({ g: bild, z: St.z });
  pensel.stort(St.z, stall(skiva(0.62, 0.14, K.mork, 26), St.x, 0, St.z), pa(piller(0.09, 1.6, K.metall), St.x, 0.75, St.z - 0.1), pa(lada(2.3, 2.26, 0.1, '#5f7fb8', 0.08), St.x, 2.03, St.z + 0.12, [-0.12, -0.12, 0]), pa(lada(0.8, 0.26, 0.26, K.metall, 0.08), St.x, 3.18, St.z - 0.02, [-0.12, -0.12, 0]));

  const tassE = new Tassplats(vy, 'skall', MATKNAPP.x, 0, KZ + 1.05, 'hall', 0.86), tassK = new Tassplats(vy, 'klibb', PAPPERSKANT.x + 0.3, 0, PAPPERSKANT.z - 1.15, 'hall', 1), overE = knappover(vy, 'skall', MATKNAPP.x, 2.75, KZ + 0.2), overK = knappover(vy, 'klibb', PAPPERSKANT.x, 2.1, PAPPERSKANT.z);
  let rull = 0, tryckt = 0, gladje = 0, krull = +!k.papper.klar, fast = k.papper.klar ? 9 : -1, anga = 0, skrivs = 0;
  const ringar: { x: number; z: number; t: number; s: number }[] = [], forr = [false, false];
  return { rita(_b, t, dt) {
    if (!nara(vy, HAVET.z0, HAVET.z1)) return;
    const q = k.papper, v = vy.v, matar = q.matar && q.ut < 1, L = LANGD * q.ut;
    // Valsarna snurrar åt samma håll som pappret går.
    const gang = matar ? 1 : q.ut > 0 && q.ut < 1 && !q.halls ? -1 : 0;
    rull += gang * dt * 26;
    valsar.forEach((g) => (g.rotation.x = -rull));
    band.m.visible = q.ut > 0.01;
    band.m.scale.z = 1;
    band.u.langd.value = L;
    krull = mot(krull, q.klar || q.halls ? 0.12 : 0.55 + 0.45 * (1 - q.ut), 5, dt);
    band.u.krull.value = Math.min(krull, L / 1.7);
    // Klämman sitter i änden, där pappret rullar sig.
    const kr = band.u.krull.value, R = 0.46 / Math.max(kr, 0.001), a = (1.7 * kr) / R, s0 = L - 1.7 * kr;
    klamma.visible = q.ut > 0.02;
    klamma.scale.setScalar(Math.max(0.01, mjuk(q.ut, 0.02, 0.1)));
    klamma.position.set(0, band.m.position.y + R * (1 - cos(a)) + 0.04, FRAN - (s0 + R * sin(a)) + 0.12);
    klamma.rotation.x = a + (q.halls ? sin(t * 9) * 0.05 : 0);
    skrivs = mot(skrivs, +matar, 6, dt);
    huvud.position.x = 2.2 * (1 - skrivs) + sin(t * 7.5) * 2.1 * skrivs;
    huvud.position.y = 2.24 + Math.abs(sin(t * 15)) * 0.03 * skrivs;
    gladje = mot(gladje, q.matar || q.klar ? 1 : 0, 7, dt);
    ogon.scale.y = 0.14 + 0.86 * gladje * (sin(t * 0.9) > 0.985 ? 0.1 : 1);
    mun.scale.set(0.55 + 0.45 * gladje, 0.12 + 0.88 * gladje, 1);
    skarmen.position.y = V.topp + 0.3 + Math.abs(sin(t * 12)) * 0.05 * skrivs;
    tryckt = mot(tryckt, +(q.matar && !q.klar), 16, dt);
    knapp.position.z = KZ - tryckt * 0.14 + (vy.lockar(MATKNAPP.x, KZ + 1, 4, (e) => e.formaga === 'skall') && !q.klar && !tryckt ? Math.max(0, sin(t * 5)) * 0.05 : 0);
    const vidE = Math.hypot(v.hundar[liten].x - MATKNAPP.x, v.hundar[liten].z - KZ - 0.9) < 1.2, vidK = Math.hypot(v.hundar[stor].x, v.hundar[stor].z - PAPPERSKANT.z) < 1.9;
    const behovsE = !q.klar && v.hundar[liten].z > HAVET.z0 && !q.halls, behovsK = !q.klar && q.ut > 0.98 && v.hundar[stor].z < HAVET.z1;
    tassE.rita(t, dt, behovsE, vidE, q.matar);
    overE.rita(t, dt, k.rorpost.klar && behovsE && !q.matar, vidE);
    tassK.rita(t, dt, behovsK, vidK, q.halls);
    overK.rita(t, dt, k.rorpost.klar && behovsK && !q.halls, vidK);
    // Häftstiften.
    if (q.klar && fast < 9) fast += dt;
    if (!q.klar) fast = -1;
    stift.forEach((g, i) => { const f = klam((fast - i * 0.16) / 0.42); g.visible = fast >= 0; g.scale.setScalar(Math.max(0.01, mjuk(fast - i * 0.16, 0, 0.14))); g.position.y = 6 * (1 - f) ** 1.6 * (f < 1 ? 1 : 0); g.rotation.z = f < 1 ? (i ? -1 : 1) * (1 - f) * 0.7 : sin((fast - i * 0.16 - 0.42) * 30) * Math.exp(-(fast - i * 0.16 - 0.42) * 6) * 0.35; });

    // Bollarna: de guppar, trycks ner under pappret och svallar när någon ramlar i.
    v.hundar.forEach((h, i) => { const i0 = h.z < HAVET.z0 && h.z > HAVET.z1 && h.y < -0.35; if (i0 && !forr[i]) ringar.push({ x: h.x, z: h.z, t: 0, s: 1 }); forr[i] = i0; });
    for (const r of ringar) r.t += dt;
    while (ringar.length && ringar[0].t > 2.6) ringar.shift();
    const zt = FRAN - L;
    for (let i = 0; i < N; i++) {
      const [x, z, f] = platser[i];
      let y = -0.42 + sin(t * 1.2 + x * 0.6 + z * 0.8) * 0.045 + (f - 0.5) * 0.36, ax = x, az = z;
      const under = klam((REMSA.b / 2 + 0.35 - Math.abs(x)) / 0.4) * klam((z - zt + 0.6) / 0.8);
      if (under > 0 && q.ut > 0.02) y -= under * (0.17 + (f - 0.5) * 0.3);
      for (const h of v.hundar) { const dx = x - h.x, dz = z - h.z, a2 = dx * dx + dz * dz; if (a2 < 4 && h.y < 0.4 && h.y > -2) { const n = 1 - Math.sqrt(a2) / 2; if (h.y < -0.2) (y += n * 0.2), (ax += (dx * n) * 0.7), (az += (dz * n) * 0.7); else if (under > 0) y -= n * 0.14; } }
      for (const r of ringar) { const a1 = Math.hypot(x - r.x, z - r.z), b = a1 - r.t * 6; y += Math.exp(-b * b * 1.1) * 0.62 * Math.exp(-r.t * 1.3) * r.s; }
      o.position.set(ax, y, az);
      o.scale.setScalar(0.86 + ((f * 7.3) % 1) * 0.3);
      o.updateMatrix();
      bollar.setMatrixAt(i, o.matrix);
    }
    bollar.instanceMatrix.needsUpdate = true;
    if ((anga -= dt) < 0) (anga = 0.55), vy.puff(...steam, '#ffffff', 1, 0.7);
  }, handelse(sc, h) {
    if (h.typ === 'kontor:bollhav') for (let i = 0; i < 12; i++) sc.varld?.kasta(h.x, 0, h.z, sin(i * 0.53) * 2.6, 4 + (i % 4) * 0.9, cos(i * 0.53) * 2.6, KARAMELL[i % 7], 0.3);
    if (h.typ === 'kontor:gem') { sc.stot(0.5); sc.varld?.puff(-1.45, 0.3, HAVET.z1 - 1, '#fffaf0', 7, 3); sc.varld?.puff(1.45, 0.3, HAVET.z1 - 1, '#fffaf0', 7, 3); }
  } };
}
