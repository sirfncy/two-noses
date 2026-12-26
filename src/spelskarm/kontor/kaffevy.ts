import * as THREE from 'three';
import { BIT, BITAR, KEXET, KOPPAR, KORKEN, KRANEN, MASKINEN, SJON } from '../../regler/kontor/kaffet';
import { boll, cyl, glsl, ihop, lada, malatMaterial, pa, piller, ring, ror, slump, svarv, utanSkugga } from '../former';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { knappover, lagg, mot, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { K, mugg, P, stall, type G, type V3 } from './form';
import { Samling } from './samling';

/** Fikarummet: en stor gammal kaffemaskin som inte kan sluta rinna, och sjön den har gjort av golvet. */
const { sin, cos } = Math, MITT = (SJON.z0 + SJON.z1) / 2, LANGD = SJON.z0 - SJON.z1;
/** Pipen går i en båge från maskinen ut över den första sockerbiten. Ventilen sitter där den lämnar maskinen. */
const VENTIL: V3 = [-6.7, 3.5, -145.9], PIP: V3 = [BITAR[0].x, 4, BITAR[0].z];

export function kaffet({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.kaffe, u = { tomd: { value: 0 }, oro: { value: 1 } };
  // Golvet på botten: kakel med fläckar kvar.
  const golv = new THREE.Mesh(lada(29.4, 0.3, LANGD + 0.6, '#ffffff', 0.02), malatMaterial('kaffegolv', `
{vec2 p=vRum/1.35,c=floor(p),e=abs(fract(p)-.5);vec3 f=mix(${glsl('#efe3cc')},${glsl('#9fc4bd')},mod(c.x+c.y,2.));f*=.95+.1*n3(vec3(vRum*2.,3.));f=mix(f,${glsl('#b79f82')},smoothstep(.455,.48,max(e.x,e.y)));
f=mix(f,${glsl('#a9794f')},smoothstep(.56,.6,n3(vec3(vRum*.55,7.)))*.55);diffuseColor.rgb=f;}`));
  golv.receiveShadow = true;
  golv.position.set(0, SJON.golv - 0.15, MITT);
  // Kaffet: mörkt, med ljust skum i virvlar. När korken är ur dras allt runt mot brunnen.
  const yta = new THREE.Mesh(new THREE.PlaneGeometry(29.4, LANGD + 0.3, 1, 1).rotateX(-P / 2).toNonIndexed(), malatMaterial('kaffesjo', `
{vec2 p=vRum,b=p-vec2(${KORKEN.x.toFixed(1)},${KORKEN.z.toFixed(1)});float l=length(b),a=tomd*5./(1.+l*.35);b=mat2(cos(a),-sin(a),sin(a),cos(a))*b;p=b+vec2(${KORKEN.x.toFixed(1)},${KORKEN.z.toFixed(1)});
float t=tid*(.12+.2*oro),v=n3(vec3(p*.42+vec2(t,-t*.6),t*.5)),w=n3(vec3(p*1.1+v*2.4+vec2(-t,t),4.));
vec3 f=mix(${glsl('#6a3d22')},${glsl('#7d4b2a')},smoothstep(.45,.5,v));f=mix(f,${glsl('#93603a')},smoothstep(.64,.67,w));f=mix(f,${glsl('#d9ac74')},smoothstep(.77,.795,w));
float k=min(${SJON.z0.toFixed(1)}-vRum.y,vRum.y-(${SJON.z1.toFixed(1)}));f=mix(f,${glsl('#ecd0a2')},1.-smoothstep(.3,.36,k+.35*n3(vec3(vRum.x*1.3,tid*.3,5.))));
vec2 s=vRum-vec2(${PIP[0].toFixed(1)},${PIP[2].toFixed(1)});float d=length(s),r=fract(d*.5-tid*.9);f=mix(f,${glsl('#e6bf8a')},(1.-smoothstep(.06,.1,abs(r-.5)))*(1.-smoothstep(1.,4.6,d))*oro);
float g=length(vRum-vec2(${KORKEN.x.toFixed(1)},${KORKEN.z.toFixed(1)})),h=fract(g*.6+atan(b.y,b.x)*.32+tid*1.4);f=mix(f,${glsl('#e6bf8a')},(1.-smoothstep(.1,.16,abs(h-.5)))*(1.-smoothstep(1.5,7.,g))*step(.01,tomd));
diffuseColor.rgb=f;}`, { huvud: 'uniform float tomd,oro;\n', uniformer: u }));
  yta.receiveShadow = true;
  const sjo = new THREE.Group();
  sjo.add(golv, yta);
  vy.rot.add(sjo);
  vy.bitar.push({ g: sjo, z: MITT, d: LANGD });
  // Listen runt om, av rundade kakelplattor.
  for (const [z, fro] of [[SJON.z0 + 0.3, 3], [SJON.z1 - 0.3, 5]] as const) {
    const d: G[] = [];
    for (let x = -14.5, i = 0; x < 14.5; i++) { const b = 1.5 + slump(i, fro) * 0.5; d.push(pa(lada(b - 0.05, 0.2, 0.62, i % 2 ? '#fffaf0' : '#e2574c', 0.09), x + b / 2, 0.01, z)); x += b; }
    pensel.stort(z, ...d);
  }
  pensel.stort(KORKEN.z, stall(ihop([pa(cyl(0.95, 0.95, 0.06, K.metall, 30), 0, 0, 0), pa(ring(0.95, 0.09, '#6f7888'), 0, 0.03, 0, [P / 2, 0, 0]), pa(cyl(0.62, 0.62, 0.05, '#2b2430', 26), 0, 0.02, 0)]), KORKEN.x, SJON.golv + 0.02, KORKEN.z));

  // ---------- Maskinen ----------
  const M = MASKINEN, rod = '#e2574c', krom = '#c9d3df';
  pensel.stort(M.z,
    pa(lada(M.b, 0.5, M.d, '#5d6884', 0.2), M.x, 0.3, M.z), pa(lada(M.b - 0.3, 1.9, M.d - 0.9, rod, 0.4), M.x, 1.5, M.z - 0.35), pa(lada(M.b, 1.7, M.d, rod, 0.5), M.x, 3.4, M.z), pa(lada(M.b - 0.5, 0.24, 0.1, '#fff6e2', 0.05), M.x, 2.85, M.z + M.d / 2 + 0.02),
    pa(lada(M.b - 1, 0.16, 1.2, krom, 0.06), M.x, 0.62, M.z + 1), ...[-1.5, 0, 1.5].map((x) => pa(ihop([cyl(0.34, 0.26, 0.4, krom, 18), pa(piller(0.06, 0.5, K.mork), 0, -0.02, 0.5, [P / 2, 0, 0])]), M.x + x, 2.35, M.z + 1.1)),
    stall(mugg(0.42, 0.62, K.himmel), M.x - 1.5, 0.7, M.z + 1), stall(mugg(0.42, 0.62, K.gul), M.x + 1.5, 0.7, M.z + 1),
    // Kupolen med örnen har blivit en kupol med en boll, och räcket runt om håller kopparna på plats.
    pa(svarv([[1.15, 0], [1.2, 0.1], [1.05, 0.55], [0.6, 0.9], [0.2, 1], [0, 1]], '#e9b44c', 30), M.x - 0.7, 4.22, M.z - 0.2), pa(boll(0.24, krom, 14), M.x - 0.7, 5.32, M.z - 0.2),
    ...[-2.2, -1.1, 1.1, 2.2].map((x) => pa(piller(0.05, 0.36, krom), M.x + x, 4.42, M.z + 1.3)), pa(piller(0.06, M.b - 0.5, krom), M.x, 4.64, M.z + 1.3, [0, 0, P / 2]),
    pa(cyl(0.72, 0.72, 0.16, krom, 30), M.x + 1.4, 3.75, M.z + M.d / 2 + 0.04, [P / 2, 0, 0]), pa(cyl(0.6, 0.6, 0.2, '#fffaf0', 30), M.x + 1.4, 3.75, M.z + M.d / 2 + 0.05, [P / 2, 0, 0]),
    ...Array.from({ length: 7 }, (_, i) => { const a = -2 + i * 0.66; return pa(piller(0.03, 0.09, i > 4 ? K.rod : '#5d6884'), M.x + 1.4 + sin(a) * 0.46, 3.75 + cos(a) * 0.46, M.z + M.d / 2 + 0.16, [0, 0, -a]); }),
    pa(ror([[M.x + 2.2, 3.4, VENTIL[2]], VENTIL, [-6, 4.3, -147.4], [-4.6, 4.9, -149.8], [-3, 4.95, -151.4], [PIP[0], 4.6, PIP[2]], PIP], 0.24, krom, 46, 12), 0, 0, 0), pa(ring(0.27, 0.07, '#e9b44c'), PIP[0], PIP[1], PIP[2], [P / 2, 0, 0]),
  );
  // Väggen bakom: en hylla med kaffeburkar och koppar, och en skylt med en kopp.
  const vagg = 13.75, hylla: G[] = [pa(lada(0.8, 0.16, 11, '#d8a56c', 0.06), vagg - 0.3, 3, MITT), pa(lada(0.14, 2.6, 3.4, '#5d6884', 0.12), vagg, 5.4, MITT), pa(lada(0.14, 2.3, 3.1, '#fff6e2', 0.1), vagg - 0.06, 5.4, MITT), pa(cyl(0.62, 0.42, 0.12, K.rod, 24), vagg - 0.16, 5.3, MITT, [0, 0, P / 2], [1, 1, 1])];
  for (let i = 0; i < 11; i++) hylla.push(i % 3 === 2 ? stall(mugg(0.3, 0.44, [K.himmel, K.gul, K.mint][i % 4 % 3]), vagg - 0.35, 3.08, MITT - 4.9 + i * 0.97) : pa(ihop([cyl(0.36, 0.36, 0.86, ['#e2574c', '#9fc4bd', '#e9b44c'][i % 3], 20), pa(cyl(0.38, 0.38, 0.12, '#fff6e2', 20), 0, 0.48, 0), pa(cyl(0.37, 0.37, 0.3, '#fff6e2', 20), 0, -0.05, 0)]), vagg - 0.35, 3.52, MITT - 4.9 + i * 0.97));
  pensel.stort(MITT, ...hylla);
  // Handtaget på sin stolpe, med ett rep upp till ventilens arm.
  const s = new Samling(0.045);
  pensel.stort(KRANEN.z, pa(cyl(0.34, 0.42, 0.2, '#5d6884', 20), KRANEN.x, 0.1, KRANEN.z), pa(piller(0.1, 1.2, krom), KRANEN.x, 0.75, KRANEN.z), pa(ring(0.18, 0.06, krom), KRANEN.x, 1.5, KRANEN.z, [0, P / 2, 0]));
  const arm = s.lagg(vy, [pa(piller(0.09, 0.9, K.mork), 0, 0.5, 0), pa(boll(0.2, VEMFARG.klibb, 14), 0, 1.02, 0), pa(cyl(0.34, 0.34, 0.3, '#e9b44c', 18), 0, 0, 0, [P / 2, 0, 0])], ...VENTIL);
  const visare = s.lagg(vy, [pa(piller(0.045, 0.36, K.rod), 0, 0.2, 0), pa(cyl(0.09, 0.09, 0.08, K.mork, 12), 0, 0, 0, [P / 2, 0, 0])], M.x + 1.4, 3.75, M.z + M.d / 2 + 0.22, 0.02);
  const lock = s.lagg(vy, [pa(svarv([[0.32, 0], [0.34, 0.12], [0.2, 0.26], [0, 0.28]], krom, 18), 0, 0, 0), pa(boll(0.1, K.mork, 10), 0, 0.34, 0)], M.x + 1.2, 4.26, M.z - 0.4);
  const ringen = s.lagg(vy, [pa(ring(0.3, 0.085, VEMFARG.klibb), 0, 0, 0)], KRANEN.x, 1.1, KRANEN.z + 0.2);
  // Sockerbitarna, kexet och de små bitarna som bara guppar.
  const socker = (b: number) => ihop([lada(b, b * 0.5, b, '#fffdf6', b * 0.12), ...Array.from({ length: 12 }, (_, i) => pa(boll(b * 0.035, i % 3 ? '#e9e2d6' : '#ffffff', 6), (slump(i, 1) - 0.5) * b * 0.86, b * 0.25, (slump(i, 2) - 0.5) * b * 0.86))]);
  const bitsyn = q.bitar.map((d) => +(d.upp > 0.15));
  const bitar = BITAR.map((b) => s.lagg(vy, socker(1.6), b.x, 0, b.z)), sma = Array.from({ length: 7 }, (_, i) => s.lagg(vy, socker(0.42 + slump(i, 3) * 0.3), (i % 2 ? 1 : -1) * (4.4 + slump(i, 4) * 8), 0, SJON.z0 - 2 - slump(i, 5) * (LANGD - 4), 0.03));
  const kex = s.lagg(vy, [svarv([[0, -0.2], [KEXET.r - 0.1, -0.2], [KEXET.r, -0.1], [KEXET.r, 0.04], [KEXET.r - 0.1, 0.12], [0, 0.12]], (x, y, z) => (y > 0.1 ? '#e0a862' : Math.hypot(x, z) > KEXET.r - 0.05 ? '#c98a45' : '#d79b55'), 40), pa(ring(KEXET.r * 0.78, 0.05, '#c98a45', P * 2, [5, 36]), 0, 0.12, 0, [P / 2, 0, 0]),
    ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 13) * KEXET.r * 0.7; return pa(cyl(0.055, 0.055, 0.03, '#9c6530', 8), sin(a) * r, 0.125, cos(a) * r); }), stall(koppen(K.himmel), KOPPAR[1].x - KEXET.x, 0.12, KOPPAR[1].z - KEXET.z)], KEXET.x, 0, KEXET.z);
  pensel.stort(KOPPAR[0].z, stall(koppen(K.gul), KOPPAR[0].x, 0, KOPPAR[0].z));
  const kork = s.lagg(vy, [svarv([[0, -0.5], [0.52, -0.5], [0.62, 0.45], [0.56, 0.55], [0, 0.55]], '#d3a06a', 26), ...Array.from({ length: 9 }, (_, i) => pa(boll(0.05, '#a87443', 6), sin(i * 2.1) * 0.55, -0.2 + slump(i) * 0.5, cos(i * 2.1) * 0.55)), pa(ring(0.24, 0.06, VEMFARG.skall), 0, 0.66, 0)], KORKEN.x, 0, KORKEN.z);
  s.bygg(vy, MITT, LANGD + 10);
  const rep = new Rep(0.05, 20);
  utanSkugga(rep.g);
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: KRANEN.z, d: 6 });
  // Strålen, som smalnar av när ventilen stängs.
  const strale = lagg(vy, [svarv([[0.24, 0], [0.2, -1], [0.24, -2.6], [0.34, -PIP[1] + 0.1], [0, -PIP[1] + 0.1]].reverse() as [number, number][], (_x, y, z) => (sin(z * 9 + y * 2) > 0.5 ? '#8a5530' : '#6a3d22'), 16)], ...PIP, { kant: 0.03, skugga: false });
  const plask = Array.from({ length: 6 }, () => lagg(vy, boll(0.17, '#a8703f', 9), PIP[0], 0, PIP[2], { kant: 0.025, skugga: false }));

  const hall = new Tassplats(vy, 'klibb', KRANEN.x + 1.3, 0, KRANEN.z - 0.4, 'hall'), tass = new Tassplats(vy, 'skall', BITAR[0].x, 0, SJON.z0 + 0.95), skall = new Tassplats(vy, 'skall', KORKEN.x - 2.4, 0, SJON.z1 - 0.7, 'klick');
  const knappar = KOPPAR.map((p) => knappover(vy, 'skall', p.x, p.y + 1.75, p.z, 0.6)), pil = new Visare('skall');
  pil.g.position.set(0, 2.2, BITAR[1].z);
  vy.rot.add(pil.g);
  vy.grepp.set('kaffekranen', () => ({ p: ringen.position.toArray(), r: 0.24, ut: 0.4 }));
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let ner = 0, bort = 0, rinn = 1;
  return { rita(_, t, dt) {
    if (!nara(vy, SJON.z0 + 8, SJON.z1 - 6)) return void ((hall.g.visible = tass.g.visible = skall.g.visible = pil.g.visible = false), knappar.forEach((n) => (n.g.visible = false)));
    const H = vy.v.hundar, haller = H[stor].fast === 'kaffekranen', L = H[liten], laddad = k.krafter.kaffe[liten], iSjon = L.z < SJON.z0 && L.z > SJON.z1;
    u.tomd.value = q.tomd;
    rinn = mot(rinn, q.rinner, 14, dt);
    u.oro.value = rinn;
    yta.position.set(0, q.yta - 0.02 + sin(t * 1.7) * 0.015, MITT);
    yta.visible = q.tomd < 0.75;
    // Handtaget, repet, armen, visaren och locket som hoppar när trycket är högt.
    ner = mot(ner, +haller, 14, dt);
    ringen.position.set(KRANEN.x + 0.25 * ner, 1.1 - 0.55 * ner, KRANEN.z + 0.2);
    ringen.rotation.y = P / 2;
    arm.rotation.z = 0.7 - 1.7 * (1 - rinn) - (q.pyser > 0 ? sin(t * 40) * 0.12 : 0);
    a.set(VENTIL[0] - sin(arm.rotation.z) * 1.02, VENTIL[1] + cos(arm.rotation.z) * 1.02, VENTIL[2]);
    rep.satt(a, b.copy(ringen.position).setY(ringen.position.y + 0.28), 0.12 * (1 - ner));
    visare.rotation.z = 2 - q.tryck * 4 + (q.tryck > 0.6 ? sin(t * 26) * 0.09 : 0);
    lock.position.y = 4.26 + (q.pyser > 0 ? 0.35 + Math.abs(sin(t * 30)) * 0.12 : q.tryck > 0.55 ? Math.abs(sin(t * 24)) * 0.1 * q.tryck : 0);
    lock.rotation.z = q.pyser > 0 ? sin(t * 21) * 0.25 : 0;
    strale.visible = rinn > 0.03;
    strale.scale.set(rinn * (1 + sin(t * 17) * 0.05), 1, rinn * (1 + cos(t * 15) * 0.05));
    plask.forEach((m, i) => { const f = (t * 1.9 + i / 6) % 1, v = i * 2.3; m.visible = rinn > 0.2; m.position.set(PIP[0] + sin(v) * (0.3 + f * 1.3), Math.sin(f * P) * 0.8, PIP[2] + cos(v) * (0.3 + f * 1.3)); m.scale.setScalar(rinn * (1.1 - f * 0.6)); });
    // Det som flyter.
    q.bitar.forEach((d, i) => {
      const under = i ? 0 : rinn * 0.34, gung = 0.03 + rinn * 0.06;
      // En ny bit växer fram ur kaffet, och det sista av den gamla smälter bort.
      bitsyn[i] = raknar(bitsyn[i], d.upp > 0.15 && q.tomd < 0.6, dt, 0.3, 0.16);
      bitar[i].visible = bitsyn[i] > 0.02;
      bitar[i].position.set(d.x, BIT.topp - 0.4 - under - (1 - d.upp) * 0.45 - q.tomd * 0.4 + sin(t * 2.3 + i) * gung * (1 - ner), BITAR[i].z);
      bitar[i].rotation.set(sin(t * 1.9 + i) * gung, 0.2 + i * 0.5, cos(t * 1.6 + i) * gung);
      bitar[i].scale.set(0.55 + 0.45 * d.upp, 0.3 + 0.7 * d.upp, 0.55 + 0.45 * d.upp).multiplyScalar(Math.max(0.01, vaxer(bitsyn[i])));
    });
    sma.forEach((m, i) => { m.visible = q.tomd < 0.7; m.position.y = q.yta + 0.02 + sin(t * 1.5 + i * 2) * 0.05; m.rotation.set(sin(t + i) * 0.14, i + t * 0.1, cos(t * 1.2 + i) * 0.14); });
    kex.position.y = KEXET.topp - 0.12 - q.tomd * 0.4;
    // Korken rycker för varje skall, och far till väders.
    bort = q.klar ? q.sedan : 0;
    kork.position.set(KORKEN.x + bort * 1.4, 0.1 + q.kork * 0.16 + (q.klar ? 13 * bort - 11 * bort * bort : sin(t * 2) * 0.02), KORKEN.z);
    kork.rotation.set(bort * 7, 0, q.kork * 0.2 + bort * 4);
    kork.visible = bort < 1.4;

    const vill = !q.klar && laddad <= 1.2, nast = iSjon && q.natt ? 1 : 0;
    hall.g.visible = tass.g.visible = skall.g.visible = true;
    hall.rita(t, dt, !q.klar, H[stor].x < KRANEN.x + 2.2 && Math.abs(H[stor].z - KRANEN.z) < 1.4, haller, q.tryck);
    tass.rita(t, dt, !q.klar && laddad > 1.2 && !iSjon && L.z > SJON.z0, Math.abs(L.z - SJON.z0) < 1.2);
    skall.rita(t, dt, !q.klar && L.z < SJON.z1, L.z < SJON.z1);
    knappar.forEach((n, i) => { const p = KOPPAR[i], d = Math.hypot(L.x - p.x, L.z - p.z); n.rita(t, dt, vill && nast === i && d < 9 && q.tomd < 0.1, d < 1.4); });
    // Pilen pekar ner på nästa bit när den ligger still och går att nå.
    pil.g.position.x = q.bitar[1].x;
    pil.rita(t, dt, !q.klar && q.natt && q.lugnt && q.bitar[1].upp > 0.9 && Math.abs(q.bitar[1].x) < 2.8 && iSjon, P);
  }, handelse(vy_, h) {
    const w = vy_.varld;
    if (!w) return;
    if (h.typ === 'kontor:ventil') for (let i = 0; i < 4; i++) w.puff(M.x + 1.2, 4.8 + i * 0.3, M.z, '#ffffff', 5, 2.4);
    if (h.typ === 'kontor:kaffeplums') { w.puff(h.x, 0.2, h.z, '#c98f55', 8, 2); for (let i = 0; i < 12; i++) w.kasta(h.x, 0.1, h.z, (slump(i) - 0.5) * 5, 3 + slump(i, 2) * 4, (slump(i, 3) - 0.5) * 5, i % 3 ? '#7d4b2a' : '#e6bf8a', 1); }
    if (h.typ === 'kontor:sockerbit') w.puff(h.x, 0.2, h.z, '#fffdf6', 4, 1);
    if (h.typ === 'kontor:korkflyger') { vy_.stot(0.6); w.puff(h.x, 0.4, h.z, '#e6bf8a', 10, 3); }
  } };
}
/** En liten espressokopp på fat med en skvätt kvar. */
export const koppen = (f: string): G => ihop([svarv([[0, 0], [0.42, 0], [0.62, 0.08], [0.64, 0.12], [0.4, 0.08], [0, 0.08]], '#fffaf0', 28), pa(mugg(0.34, 0.4, f), 0, 0.07, 0)]);
