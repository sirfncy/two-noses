import * as THREE from 'three';
import { NISCH, SNORANDEN, SNORE } from '../../regler/kontor/gomt';
import { DAMMSUGARE, KOPIATOR } from '../../regler/kontor/hyss';
import { MOBLER } from '../../varldar/kontoret';
import { benform, boll, cyl, farga, ihop, kantad, lada, malat, malatMaterial, pa, piller, prick, ring, slump, svarv } from '../former';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { Tamp } from '../tamp';
import { darr, klam, lagg, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { K, P, stall, vaxt, type G } from './form';
import { arkivet, skylten } from './kopiavy';
import { Samling } from './samling';
import { skarm } from './snitt';

/** Ljusgården mellan ballongerna och hissen: fönsternischen med persiennen, kopiatorn, robotdammsugaren och träden i sina krukor. */
const { sin, cos } = Math;

/** Kopian: hunden underifrån, som när man lägger sig på en glasskiva. Fyra tassar, magen och en nos som har tryckts platt. Den lilla till vänster och den stora till höger. */
function kopiebild() {
  const c = document.createElement('canvas'), R = 256;
  c.width = R * 2;
  c.height = R;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fffdf6';
  x.fillRect(0, 0, R * 2, R);
  for (const stor of [false, true]) {
    const x0 = stor ? R * 1.5 : R * 0.5, s = stor ? 1.08 : 0.86, mork = stor ? '#3f4668' : '#8a6b62', ljus = stor ? '#f2d9c4' : '#f6e3d2';
    const oval = (a: number, b: number, r1: number, r2: number, f: string, v = 0) => { x.fillStyle = f; x.beginPath(); x.ellipse(x0 + a * s, R * 0.52 + b * s, r1 * s, r2 * s, v, 0, 7); x.fill(); };
    // Raster runt om, som på en riktig kopia.
    for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(95,125,170,.16)'; x.beginPath(); x.arc(x0 + (slump(i, 1) - 0.5) * R * 0.94, slump(i, 2) * R, 2 + slump(i, 3) * 4, 0, 7); x.fill(); }
    oval(0, 24, 46, 64, mork);
    oval(0, 26, 30, 50, ljus);
    for (const a of [-1, 1]) for (const [b, r] of [[-22, 0.5], [74, 0.25]] as const) {
      oval(a * 58, b, 20, 26, mork, a * r);
      oval(a * 60, b + 3, 9, 8, '#f39bb0');
      for (const k of [-1, 0, 1]) oval(a * 60 + k * 9, b - 11 + Math.abs(k) * 3, 4, 5, '#f39bb0');
    }
    oval(0, -58, 40, 34, mork);
    for (const a of [-1, 1]) oval(a * 38, -62, 13, 24, stor ? '#c9763d' : '#6b4230', a * -0.5);
    oval(0, -48, 23, 19, ljus);
    oval(0, -54, 12, 8, '#241d26');
    for (const a of [-1, 1]) oval(a * 20, -66, 5, 6, '#241d26');
    x.strokeStyle = '#241d26';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(x0 - 7 * s, R * 0.52 - 42 * s, 7 * s, 0.2, 2.8);
    x.arc(x0 + 7 * s, R * 0.52 - 42 * s, 7 * s, 0.3, 2.9);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function garden({ vy, pensel, k, stor }: Scen): Del {
  // ---------- Träden i sina krukor ----------
  const kruka = (q: { x: number; z: number; b: number }, h: number, fro: number, f: string) => stall(vaxt(q.b * 0.44, h, 7, f, ['#7cc070', '#93cf7e', '#69b072'], fro), q.x, 0, q.z);
  // De och skylten över kopiatorn kan stå framför en hund, så de har titthål. Allt ihop är en enda sak.
  const luckan: G[] = [];
  arkivet(() => {}, (...q) => luckan.push(...q));
  skarm(vy, -342, 13, [kruka(MOBLER.kruka1, 4.4, 2, '#fffaf0'), kruka(MOBLER.kruka2, 3.5, 5, '#f2c14e'), ...skylten(), ...luckan]);

  // ---------- Fönsternischen: en liten koja med dyna, rund glugg och persienn ----------
  const N = NISCH, zF = N.z + N.d / 2 + 0.16, zB = N.z - N.d / 2 - 0.16, xH = N.x + N.b / 2 - 0.1, HO = 4.5, xm = N.x - 0.35, B = N.b + 0.75;
  const vagg = (hal: boolean): G => {
    const f = new THREE.Shape(), b = B / 2, r = 0.5;
    f.moveTo(-b, 0); f.lineTo(b, 0); f.lineTo(b, HO - r); f.quadraticCurveTo(b, HO, b - r, HO); f.lineTo(-b, HO); f.closePath();
    if (hal) { const h = new THREE.Path(); h.absarc(0.25, 2.5, 0.82, 0, 7, true); f.holes.push(h); }
    return farga(new THREE.ExtrudeGeometry(f, { depth: 0.24, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 22 }).translate(0, 0, -0.12), '#f6e7cc');
  };
  skarm(vy, zF, 1, [pa(vagg(true), xm, 0, zF), pa(ring(0.84, 0.11, '#c98f5a', P * 2, [8, 34]), xm + 0.25, 2.5, zF + 0.12), pa(lada(B + 0.1, 0.95, 0.12, '#8fb4d6', 0.05), xm, 0.48, zF + 0.18), pa(lada(B + 0.1, 0.12, 0.2, '#fffaf0', 0.05), xm, 0.98, zF + 0.18), ...[0, 1, 2, 3].map((i) => pa(boll(0.13, [K.gul, K.rosa, K.mint, K.gul][i], 10), xm - 1.35 + i * 0.9, 3.85, zF + 0.16, [0, 0, 0], [1, 1, 0.5])),
    pa(vagg(false), xm, 0, zB), pa(lada(N.b, N.topp - 0.1, N.d, '#c98f5a', 0.12), N.x, (N.topp - 0.1) / 2, N.z), pa(lada(N.b - 0.2, 0.26, N.d - 0.16, '#5b8cc4', 0.13), N.x, N.topp - 0.11, N.z), ...[-1, 0, 1].map((i) => pa(cyl(0.09, 0.09, 0.03, '#fff6e2', 12), N.x + 0.7, N.topp + 0.02, N.z + i * 0.9)),
    // Kuddar, och en bokhylla av luft: två böcker som någon har glömt.
    pa(boll(0.62, K.gul, 16), N.x - 1.1, N.topp + 0.4, N.z - 1, [0, 0.4, 0.5], [1, 0.8, 0.4]), pa(boll(0.55, '#ff9fb8', 16), N.x - 1.15, N.topp + 0.36, N.z + 1.05, [0.2, -0.5, 0.5], [1, 0.8, 0.42]),
    // Taket: randigt tyg som hänger ut lite över öppningen.
    ...Array.from({ length: 6 }, (_, i) => pa(cyl(0.36, 0.36, B + 0.5, i % 2 ? '#fffaf0' : '#3f7fc4', 14), xm + 0.12, HO + 0.04, zF - 0.32 - i * 0.6, [0, 0, P / 2 + 0.06]))], 0.05);
  // Benet skymtar genom gluggen, så länge persiennen är nere. Sedan är det det riktiga som syns.
  const lockbete = lagg(vy, benform('#f2b71f'), N.x - 0.4, N.topp + 0.75, N.z + 0.2, { kant: 0.05 });
  lockbete.scale.setScalar(1.7);
  // Persiennen: smala spjälor i två färger som samlas i en bunt längst upp.
  const SP = 15, spjal = kantad(pa(lada(0.07, 0.25, N.d - 0.12, '#ffffff', 0.03), 0, 0, 0)), pers = new THREE.InstancedMesh(spjal, malat, SP), o = new THREE.Object3D(), c = new THREE.Color();
  pers.castShadow = true;
  pers.frustumCulled = false;
  for (let i = 0; i < SP; i++) pers.setColorAt(i, c.set(i % 2 ? '#fff3d6' : '#7fb0dd'));
  vy.rot.add(pers);
  vy.bitar.push({ g: pers, z: N.z });
  const list = lagg(vy, [lada(0.16, 0.16, N.d - 0.05, '#c98f5a', 0.06), ...[-1, 1].map((s) => pa(boll(0.13, K.gul, 10), 0, 0, s * (N.d / 2 - 0.02)))], xH, N.topp, N.z, { kant: 0.035 });
  // Snöret går över en trissa på en stolpe, och slutar i en knopp med gula prickar.
  pensel.stort(SNORE.z, pa(piller(0.09, 4.6, '#c98f5a'), SNORE.x - 0.5, 2.3, SNORE.z - 0.9), pa(boll(0.18, K.gul, 12), SNORE.x - 0.5, 4.72, SNORE.z - 0.9), pa(ring(0.16, 0.06, '#c3cad6', P * 2, [6, 16]), SNORE.x - 0.25, 4.45, SNORE.z - 0.55, [0, 0.7, 0]), pa(svarv([[0.42, 0], [0.42, 0.08], [0.12, 0.2], [0, 0.2]], '#c98f5a', 20), SNORE.x - 0.5, 0, SNORE.z - 0.9));
  const snore = [new Rep(0.045, 8), new Rep(0.045, 10)];
  snore.forEach((q) => { vy.rot.add(q.g); vy.bitar.push({ g: q.g, z: SNORE.z }); });
  const knopp = lagg(vy, [boll(0.24, VEMFARG.klibb, 18), ...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785, u = new THREE.Vector3(sin(a), i % 2 ? 0.45 : -0.35, cos(a)).normalize(); return prick(u.clone().multiplyScalar(0.24), u, 0.05, '#fff6e2'); })], SNORE.x, 0.9, SNORE.z, { kant: 0.04 });
  // Under knoppen hänger änden som den stora tar i munnen.
  const tampen = new Tamp(vy, 'klibb', SNORANDEN, 0.05), tassS = new Tassplats(vy, 'klibb', SNORANDEN[0] - 0.4, 0, SNORANDEN[2] + 0.15, 'hall', 0.95);

  // ---------- Kopiatorn ----------
  const [kx, , kz] = KOPIATOR.glas, topp = KOPIATOR.glas[1];
  pensel.stort(kz, stall(ihop([pa(lada(3.6, 0.86, 2.8, '#f4f1ea', 0.22), 0, 0.5, 0), pa(lada(3.68, 0.3, 2.88, '#6f9fd0', 0.12), 0, 0.42, 0), pa(lada(3.5, 0.16, 2.7, '#fffaf0', 0.07), 0, topp - 0.1, 0), pa(lada(3.0, 0.1, 0.16, '#cfd6e2', 0.04), 0.1, 0.72, 1.42), ...[0, 1].map((i) => pa(lada(1.4, 0.08, 0.05, '#4d7fb4', 0.03), -0.85 + i * 1.75, 0.42, 1.46)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => pa(cyl(0.16, 0.2, 0.16, K.mork, 12), a * 1.45, 0.06, b * 1.05))),
    // Locket står uppfällt bakom.
    pa(lada(3.4, 0.22, 2.3, '#f4f1ea', 0.1), 0, topp + 1.15, -1.32, [P / 2 - 0.22, 0, 0]), pa(lada(2.9, 0.06, 1.8, '#dfe5ee', 0.03), 0, topp + 1.12, -1.17, [P / 2 - 0.22, 0, 0]),
    // Brickan där bilderna kommer ut.
    pa(lada(1.9, 0.08, 0.9, '#cfd6e2', 0.04), 0.1, 0.56, 1.8, [0.3, 0, 0])]), kx, 0, kz));
  const skiva = new THREE.Mesh(farga(new THREE.PlaneGeometry(3, 2.2).rotateX(-P / 2), '#ffffff'), malatMaterial('kopiatorglas', `vec2 q=vQ.xz;float d=max(abs(q.x)-1.42,abs(q.y)-1.02);vec3 f=mix(${'vec3(.22,.36,.46)'},${'vec3(.36,.56,.66)'},n3(vec3(q*1.4,1.)));f=mix(f,vec3(.86,.93,.96),smoothstep(-.05,.0,d));f+=.1*smoothstep(.03,.0,abs(fract((q.x+q.y)*.5)-.4)-.05);diffuseColor.rgb=f;`));
  skiva.position.set(kx, topp + 0.012, kz);
  skiva.receiveShadow = true;
  const svep = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 2.1).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#e8fff4', transparent: true, depthWrite: false })), sken = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float s;varying vec2 u;void main(){float a=(1.-abs(u.x-.5)*2.)*(1.-u.y);gl_FragColor=vec4(.86,1.,.93,a*a*s*.75);\n#include <colorspace_fragment>\n}' }));
  const lampa = new THREE.Group();
  lampa.add(svep, sken);
  sken.position.y = 0.85;
  vy.rot.add(skiva, lampa);
  vy.bitar.push({ g: skiva, z: kz }, { g: lampa, z: kz });
  const [bx, bz] = KOPIATOR.knapp;
  lagg(vy, [cyl(0.42, 0.5, 0.86, '#f4f1ea', 24)], bx + 0.98, 0.43, bz, { kant: 0.045 });
  const halv = (f: string, s: number) => pa(farga(new THREE.CylinderGeometry(0.33, 0.35, 0.14, 24, 1, false, s, P), f), 0, 0.07, 0), knapp = lagg(vy, [halv(VEMFARG.skall, P), halv(VEMFARG.klibb, 0), pa(cyl(0.1, 0.1, 0.02, '#fff6e2', 14), 0, 0.15, 0), ...[0, 1, 2, 3].map((i) => pa(cyl(0.05, 0.05, 0.02, '#fff6e2', 10), sin(i * 0.62 - 0.93) * 0.2, 0.15, -cos(i * 0.62 - 0.93) * 0.2))], bx + 0.98, 0.86, bz, { kant: 0.035 });
  // Den ena lägger sig på glaset och den andra trycker, så ringen runt knappen har färgen på den som inte ligger där.
  const ringK = (['skall', 'klibb'] as const).map((vem) => vy.ring(0.9, vem, 'klick', bx, 0.05, bz)), ringG = (['skall', 'klibb', 'alla'] as const).map((vem) => vy.ring(0.95, vem, 'klick', KOPIATOR.upp[0], 0.05, KOPIATOR.upp[1]));
  // Bilderna: de glider ut på brickan, seglar ner och lägger sig i en solfjäder på golvet.
  const mat = malatMaterial('kopior', 'diffuseColor.rgb=texture2D(kopior,vKo).rgb;', { huvud: 'uniform sampler2D kopior;varying vec2 vKo;\n', uniformer: { kopior: { value: kopiebild() } }, horn: ['varying vec2 vKo;\n', 'vKo=uv;'] });
  mat.side = THREE.DoubleSide;
  const former = [0, 1].map((n) => { const g = new THREE.PlaneGeometry(1.35, 1.35, 6, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) + n) / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); return g.rotateX(-P / 2); }), blad = Array.from({ length: 6 }, () => { const g = new THREE.Group(), m = new THREE.Mesh(former[0], mat); m.castShadow = m.receiveShadow = true; g.add(m); g.visible = false; vy.rot.add(g); vy.bitar.push({ g, z: kz + 2 }); return { g, m, sedan: 99 }; });

  // ---------- Robotdammsugaren ----------
  const R = DAMMSUGARE.r, robot = new THREE.Group(), D = new Samling(0.045), kropp = D.sak(ihop([svarv([[R, 0.08], [R, 0.28], [R * 0.94, 0.38], [R * 0.86, 0.42], [0, 0.42]], '#fffaf0', 44), pa(ring(R, 0.085, '#3f7fc4', P * 2, [8, 44]), 0, 0.2, 0, [P / 2, 0, 0]), pa(cyl(R * 0.66, R * 0.66, 0.012, '#dfeaf5', 34), 0, 0.424, 0), pa(ring(R * 0.66, 0.03, K.gul, P * 2, [5, 40]), 0, 0.426, 0, [P / 2, 0, 0]),
    // Ansiktet är en liten skärm i framkanten.
    pa(lada(1.05, 0.34, 0.3, '#2b2638', 0.14), 0, 0.3, R * 0.9, [-0.25, 0, 0]), pa(piller(0.03, 0.4, '#8d94a8'), -0.5, 0.6, -R * 0.62, [0, 0, 0.18]), pa(boll(0.09, K.rod, 12), -0.54, 0.82, -R * 0.62)]), 0.045);
  const ogon = [-1, 1].map((s) => { const m = new THREE.Mesh(farga(new THREE.CircleGeometry(0.095, 18), '#9df0ff'), new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.set(s * 0.24, 0.335, R * 0.9 + 0.165); m.rotation.x = -0.25; return m; });
  const borste = D.sak(ihop([0, 1, 2].map((i) => pa(piller(0.03, 0.5, K.gul), sin(i * 2.094) * 0.22, 0, cos(i * 2.094) * 0.22, [P / 2, i * 2.094, 0]))), 0.02);
  borste.position.set(R * 0.78, 0.07, R * 0.62);
  robot.add(kropp, ...ogon, borste);
  vy.rot.add(robot);
  vy.bitar.push({ g: robot, z: DAMMSUGARE.z, d: 12 });
  D.bygg(vy, DAMMSUGARE.z, 12);

  let pk = 0, visade = -1, tryck = 9, puffar = 0, dunk = 9;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  return { rita(bild, t, dt) {
    if (!nara(vy, -331, -366, 30)) return;
    const q = k.gomt, h = k.hyss, H = vy.v.hundar;
    // Persiennen: spjälorna samlas uppifrån och ner, och vickar till när den slår upp eller ner.
    pk = mot(pk, q.persienn, 16, dt);
    for (let i = 0; i < SP; i++) {
      const nere = HO - 0.3 - (i + 0.5) * ((HO - 0.35 - N.topp) / SP), uppe = HO - 0.22 - i * 0.055;
      o.position.set(xH + sin(i * 1.7) * 0.01, nere + (uppe - nere) * pk, N.z);
      o.rotation.set(0, 0, -0.5 * (1 - pk) + sin(t * 2 + i * 0.4) * 0.03 * (1 - pk) + (pk > 0.02 && pk < 0.98 ? sin(t * 30 + i) * 0.09 : 0));
      o.scale.set(1, 1 - pk * 0.75, 1);
      o.updateMatrix();
      pers.setMatrixAt(i, o.matrix);
    }
    pers.instanceMatrix.needsUpdate = true;
    list.position.y = N.topp + 0.06 + (HO - 1.12 - N.topp) * pk;
    lockbete.visible = !vy.v.ben.has(1) && pk < 0.4;
    lockbete.rotation.set(0.2, t * 1.1, 0.35);
    lockbete.position.y = N.topp + 0.75 + sin(t * 2) * 0.08;
    const drar = H[stor].fast === 'persiennsnoret';
    knopp.position.set(SNORE.x + pk * 0.5, 1.15 - pk * 0.55 + (drar ? sin(t * 17) * 0.015 : sin(t * 1.7) * 0.02), SNORE.z + pk * 0.25);
    snore[0].satt(a.set(xH, HO - 0.12, zF - 0.1), b.set(SNORE.x - 0.25, 4.55, SNORE.z - 0.55), 0.05);
    snore[1].satt(b, knopp.position, (1 - pk) * 0.04);
    tampen.rita(t, dt, knopp.position, drar ? stor : null);
    tassS.rita(t, dt, !vy.v.ben.has(1), vy.lockar(SNORANDEN[0] - 0.4, SNORANDEN[2] + 0.15, 1.4), drar);

    // Kopiatorn: ljuset sveper under den som ligger där, och sedan kommer bilden.
    tryck += dt;
    const ks = h.kopierar, f = klam(ks / 1.25), pa_ = +(ks < 1.3) * mjuk(ks, 0, 0.12) * (1 - mjuk(ks, 1.12, 1.3));
    lampa.visible = pa_ > 0.01;
    // Den som ligger på glaset trycker ner magen och tittar in i ljuset.
    if (h.pagglas >= 0) bild.hundar[h.pagglas].hallning = { ligger: 1, titta: { sida: sin(t * 0.8) * 0.4, upp: -0.3 } };
    lampa.position.set(kx - 1.35 + f * 2.7, topp + 0.03, kz);
    (svep.material as THREE.MeshBasicMaterial).opacity = pa_ * 0.95;
    (sken.material as THREE.ShaderMaterial).uniforms.s.value = pa_;
    knapp.position.y = 0.86 - (tryck < 0.16 ? 0.07 : 0);
    ringK.forEach((r, i) => r.rita(t, dt, { visa: h.pagglas === 1 - i, nara: Math.hypot(H[i].x - bx, H[i].z - bz) < 1.1 }));
    // Så länge de behöver byta storlek säger färgen vems tur det är.
    const tur = k.kopian.klar ? 2 : k.kopian.tur < 0 ? -1 : k.kopian.tur === stor ? 1 : 0;
    ringG.forEach((r, n) => r.rita(t, dt, { visa: h.pagglas < 0 && n === tur && vy.lockar(...KOPIATOR.upp, tur < 2 ? 14 : 5), nara: H.some((q) => Math.hypot(q.x - KOPIATOR.upp[0], q.z - KOPIATOR.upp[1]) < 1.2) }));
    if (h.kopior.length && (visade < 0 || h.kopierar < visade - 1e-3)) { const p = blad[puffar++ % 6]; p.sedan = 0; p.m.geometry = former[h.kopior[h.kopior.length - 1] === stor ? 1 : 0]; }
    visade = h.kopior.length ? h.kopierar : -1;
    blad.forEach((p, i) => {
      p.sedan += dt;
      p.g.visible = p.sedan > 1 && p.sedan < 90;
      if (!p.g.visible) return;
      const u = mjuk(p.sedan, 1, 1.7), n = mjuk(p.sedan, 1.6, 2.9), vx = kx - 1.5 + i * 0.75, vz = kz + 3.4 + (i % 2) * 0.55;
      p.g.position.set(kx + 0.1 + (vx - kx - 0.1) * n + sin(n * P * 2) * 0.4, 0.66 + 0.3 * sin(n * P) - (0.66 - 0.035 - i * 0.004) * n, kz + 0.9 + u * 0.95 + (vz - kz - 1.85) * n);
      p.g.rotation.set(0.3 * (1 - n) + sin(n * P * 2) * 0.35, (i - 2.5) * 0.17 * n, sin(n * P * 3) * 0.3 * (1 - n));
    });

    // Dammsugaren kör runt, blinkar och kniper ihop ögonen när den slår i.
    const d = h.damm;
    dunk += dt;
    robot.position.set(d.x, darr(dunk, 26, 8) * 0.03 * +(dunk < 0.5), d.z);
    robot.rotation.set(0, d.vinkel, sin(t * 23) * 0.004);
    borste.rotation.y = t * 9;
    const knip = dunk < 0.7 ? 0.16 : (t * 0.37) % 1 < 0.04 ? 0.12 : 1, glad = d.pa[0] || d.pa[1];
    ogon.forEach((m, i) => (m.scale.set(1, knip * (glad ? 0.72 : 1), 1), (m.position.x = (i ? 1 : -1) * 0.24 + sin(t * 0.9) * 0.05)));
  }, handelse(sc, h) {
    if (h.typ === 'kontor:dammduns') { dunk = 0; for (let i = 0; i < 5; i++) sc.varld?.kasta(h.x, 0.3, h.z, sin(i * 1.3) * 1.4, 1.2 + (i % 2), cos(i * 1.3) * 1.4, '#d9d3e4', 0.13); }
    if (h.typ === 'kontor:kopierar' || h.typ === 'kontor:nix') tryck = 0;
    if (h.typ === 'kontor:persienn') sc.varld?.puff(NISCH.x + 1.8, h.nr ? 4 : 1.2, NISCH.z, '#fff6e2', 5, 1.4);
  } };
}
