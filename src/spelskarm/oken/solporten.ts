import * as THREE from 'three';
import { OKEN } from '../../varldar/oknen';
import { boll, brada, BRUS, cyl, farga, ihop, kantad, pa, ring, ror, slump, svarv, tiden } from '../former';
import { Samling } from '../kontor/samling';
import { snitt } from '../kontor/snitt';
import { Stel } from '../kontor/stel';
import { Ring } from '../ringar';
import { darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN } from './farg';
import { P, platt, smalna, sten, stenar, tecken, tona, type G, type V3 } from './form';
import { flytta, skarm } from './stilla';

/**
 * Solporten: två höga torn med en ring av guld emellan, och solen mitt i ringen. En blå halva och en av guld glider in från var sitt torn.
 * När båda täcker solen blir det mörkt, sanden svalnar och stjärnorna kommer fram.
 */
const { z: MUR, b: B, sol: [SX, SY, SR], snacka: [NX, NZ], rep: [RX, RZ] } = OKEN.port, { sin, cos } = Math;
/** Hela porten är målad i ett eget material, som öppnar sig som ett hål i ett papper när kameran ska igenom efter hundarna. */
const PORT = snitt('diffuseColor.rgb*=1.06;', 'solporten');
/** Solen i ringen och skenet runt den. `tackt` är hur stor del som är täckt. */
const SKEN = `uniform float tid,tackt,mork;varying vec2 vP;
void main(){float r=length(vP),v=atan(vP.y,vP.x),R=${(SR - 0.16).toFixed(2)};
float str=n3(vec3(cos(v)*3.4,sin(v)*3.4,tid*.25))*.6+n3(vec3(cos(v)*9.,sin(v)*9.,tid*.4+3.))*.4;
vec3 c=mix(vec3(1.,.995,.93),vec3(1.,.84,.36),smoothstep(.2,1.,r/R+.12*(str-.5)));
float inne=1.-smoothstep(R-.04,R,r),ut=max(0.,r-R),dag=exp(-ut*(1.1-.35*str))*.62*(1.-tackt),natt=exp(-ut*(3.4-2.4*str))*.95*tackt*smoothstep(.2,.9,mork);
vec4 u=vec4(mix(vec3(1.,.93,.7),vec3(.86,.92,1.),tackt),dag+natt);
vec4 k=mix(u,vec4(c,1.),inne);k.a*=1.-smoothstep(4.6,6.2,r);
gl_FragColor=k;
#include <colorspace_fragment>
}`;
/** Tornens mitt, bredd och höjd, och hur långt en halva drar sig in i sitt torn. */
const TORN = { x: 6.05, b: 5.9, h: 11.9, d: 2.2 }, UNDAN = 5.1;

/** En stor snäcka som är hoprullad som ett öra, med öppningen mot den som skäller. */
function snacka(): G {
  const N = 40, M = 12, p: number[] = [], ix: number[] = [], c = new THREE.Vector3(), ut = new THREE.Vector3(), sid = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= N; i++) {
    const f = i / N, a = f * P * 3.6, R = 0.1 + 0.62 * f ** 1.5, r = (0.07 + 0.36 * f ** 1.4) * (1 + 0.42 * mjuk(f, 0.88, 1));
    ut.set(cos(a), sin(a), 0);
    c.copy(ut).multiplyScalar(R).setZ(0.24 * (1 - f));
    for (let j = 0; j < M; j++) { const v = (j / M) * P * 2; p.push(c.x + (ut.x * cos(v) + sid.x * sin(v)) * r, c.y + ut.y * cos(v) * r, c.z + sin(v) * r); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M), k = a + M, l = b + M; ix.push(a, k, b, k, l, b); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setIndex(ix);
  g.computeVertexNormals();
  return farga(g, (x, y) => { const f = Math.hypot(x, y); return f > 0.82 ? '#cfe6ff' : sin(Math.atan2(y, x) * 9) > 0.45 ? '#2f74cf' : '#4f9cf2'; });
}
/** En halvcirkel som går att skjuta in framför solen. `s` är -1 för den vänstra. */
const halva = (s: number, r: number, f: string, ljus: string): G => ihop([
  kantad(pa(platt((q) => { q.moveTo(0, -r); q.absarc(0, 0, r, -P / 2, P / 2, false); q.lineTo(0, -r); }, (_x, y) => (y > r * 0.5 ? ljus : f), 0.22, 24), 0, 0, -0.11, [0, s < 0 ? P : 0, 0])),
  ...[0.3, 0.62].map((k) => kantad(pa(ror(Array.from({ length: 11 }, (_, i): V3 => { const a = -P / 2 + 0.12 + (i / 10) * (P - 0.24); return [cos(a) * r * k * s, sin(a) * r * k, 0.14]; }), 0.05, ljus, 24, 5), 0, 0, 0), 0.4)),
  kantad(pa(tecken.tass(ljus), s * r * 0.72, -0.12, 0.13, [0, 0, 0], [1.5, 1.5, 1]), 0.4),
]);

export function solporten({ vy, o, liten, stor, fast }: Scen): Del {
  const q = o.port, H = vy.v.hundar, rorligt = new Samling(), mur: G[] = [], bygg = (g: G, x: number, y: number, z: number) => { mur.push(flytta(kantad(g), x, y, z)); };
  // ---------- Muren och tornen ----------
  for (const s of [-1, 1]) {
    // Tornet lutar inåt uppåt. På framsidan är det fönster i lapis, och överst en rad med guld.
    const t = TORN, kropp = smalna(sten(t.b, t.h, t.d, s + 4, [STEN.ljus, '#eebb84'], 0.16), t.h, 0.8), vid = (y: number) => 1 - 0.2 * (y / t.h);
    bygg(kropp, s * t.x, 0, MUR - 0.25);
    bygg(ihop([
      kantad(pa(sten(t.b + 0.3, 0.55, t.d + 0.36, 3, [STEN.mellan, '#e0aa78'], 0.12), 0, 0, 0)), kantad(pa(sten(t.b * 0.8 + 0.7, 0.5, t.d * 0.8 + 0.6, 5, ['#fff4dc', STEN.mellan], 0.12), 0, t.h - 0.25, 0)),
      ...[0, 1, 2, 3].map((i) => kantad(pa(sten(0.72, 0.62, t.d * 0.74, i + 8, ['#fff4dc', STEN.mellan], 0.12), -1.95 + i * 1.3, t.h + 0.24, 0))),
      ...([[1.1, 0.34, F.lapis], [1.45, 0.12, F.korall], [t.h - 1.35, 0.3, F.turkos], [t.h - 1.05, 0.14, F.korall]] as const).map(([y, h, f]) => kantad(pa(brada(t.b * vid(y) + 0.07, h, t.d * vid(y) + 0.07, f), 0, y, 0), 0.4)),
    ]), s * t.x, 0, MUR - 0.25);
    // Fyra blå lampor på det vänstra tornet: en för varje skall. På det högra går guldrepet upp till en trissa.
    const z = MUR - 0.25 + (t.d / 2) * 0.92;
    bygg(ihop([['oga', 3.1, 1.9], ['vag', 4.2, 1.7], ['sol', 5.4, 1.9], ['fisk', 6.7, 1.7], ['oga', 7.9, 1.6]].map(([namn, y, k], i) => kantad(pa(tecken[namn as 'sol']([F.lapis, F.turkos, F.korall][(i + (s > 0 ? 1 : 0)) % 3]), 0, y as number, -(y as number) * 0.018, [0, 0, 0], [(k as number) * s, k as number, 1]), 0.35))), s * (t.x + 1.35), 0, z + 0.05);
    // Muren utåt sidorna, lägre och med avrundade krön.
    for (let i = 0; i < 4; i++) { const x = s * (t.x + t.b / 2 + 0.75 + i * 1.72), h = 6 - i * 0.12 - slump(i, s) * 0.2; bygg(sten(1.68, h, 1.2, i * 3 + s, [STEN.ljus, '#eab883'], 0.2), x, 0, MUR), bygg(sten(1.2, 0.42, 1.0, i + 2, ['#fff4dc', STEN.mellan], 0.16), x, h - 0.04, MUR); }
  }
  // Överliggaren som ringen står på.
  bygg(sten(7.1, 1.25, 1.7, 7, [STEN.ljus, '#eebb84'], 0.16), 0, 4.62, MUR - 0.1);
  bygg(ihop([kantad(pa(brada(7.2, 0.16, 1.78, F.lapis), 0, 4.95, 0), 0.4), ...[-1.6, 0, 1.6].map((x, i) => kantad(pa(tecken.tass(i === 1 ? F.guld : i ? F.korall : F.turkos), x, 5.38, 0.83, [0, 0, 0], [1.15, 1.15, 1]), 0.4))]), 0, 0, MUR - 0.1);
  bygg(ihop([
    kantad(ring(SR, 0.24, F.guld, P * 2, [12, 56])), kantad(ring(SR + 0.34, 0.07, F.guldljus, P * 2, [8, 56])),
    ...Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * P * 2 + P / 18; return kantad(pa(farga(new THREE.ConeGeometry(0.2, i % 2 ? 0.62 : 0.95, 6), tona(F.guld, F.guldljus, -0.4, 0.4)), cos(a) * (SR + (i % 2 ? 0.72 : 0.9)), sin(a) * (SR + (i % 2 ? 0.72 : 0.9)), 0, [0, 0, a - P / 2], [1, 1, 0.5])); }),
  ]), SX, SY, MUR);
  bygg(ihop([-1, 1].map((s) => kantad(pa(cyl(0.16, 0.24, 0.7, F.guld, 12), s * 1.5, 0, 0, [0, 0, -s * 0.35])))), 0, 6.05, MUR);
  // Skenorna som halvorna glider på.
  bygg(ihop([-1, 1].flatMap((s) => [SY - 1.7, SY + 1.7].map((y) => kantad(pa(farga(new THREE.CylinderGeometry(0.055, 0.055, 2.6, 8).rotateZ(P / 2), F.guldmork), s * 3.4, y, 0), 0.6)))), 0, 0, MUR - 0.42);



  // ---------- Det som rör sig ----------
  const blahalva = rorligt.lagg(vy, halva(-1, SR - 0.2, '#2f74d6', '#9fd0ff'), SX, SY, MUR - 0.42), gulhalva = rorligt.lagg(vy, halva(1, SR - 0.2, F.guld, F.guldljus), SX, SY, MUR - 0.42);
  // Dörrarna i guld, som glider isär in bakom tornen.
  const dorrar = [-1, 1].map((s) => rorligt.lagg(vy, [
    kantad(pa(farga(new THREE.BoxGeometry(B / 2 + 0.1, 4.55, 0.3, 1, 1, 1), tona(F.guldmork, F.guld, -2.2, 2)), 0, 2.27, 0)),
    ...[0.7, 2.2, 3.7].map((y) => kantad(pa(brada(B / 2 - 0.3, 0.16, 0.12, F.guldljus), 0, y, 0.2), 0.5)), ...[-0.95, 0.95].map((x) => kantad(pa(brada(0.16, 4.1, 0.12, F.guldljus), x, 2.27, 0.2), 0.5)),
    ...Array.from({ length: 6 }, (_, i) => kantad(pa(boll(0.12, F.guldljus, 9), -0.48 + (i % 2) * 0.96, 1.45 + Math.floor(i / 2) * 0.0 + Math.floor(i / 2) * 1.5 - 0.75, 0.2), 0.6)),
  ], s * B / 4, 0, MUR - 0.55)), tecknet = rorligt.lagg(vy, [kantad(pa(tecken.sol(F.lapis), 0, 0, 0, [0, 0, 0], [2.6, 2.6, 1.6]), 0.5)], 0, 2.9, MUR - 0.36);
  // Snäckan på sin fot, och röret som bär ljudet till tornet.
  const ora = rorligt.lagg(vy, kantad(snacka()), NX - 0.35, 1.32, NZ - 1.75);
  ora.rotation.set(0, 0.25, 0);
  fast.sten.lagg(svarv([[0.01, 0], [0.62, 0], [0.58, 0.16], [0.36, 0.3], [0.28, 0.62], [0.4, 0.74], [0.01, 0.74]], tona('#e6b27c', STEN.ljus, 0, 0.7), 20), NX - 0.35, 0, NZ - 1.75);
  const LJUS: V3[] = [0, 1, 2, 3].map((i) => [-TORN.x + 0.2, 3.1 + i * 1.75, MUR - 0.25 + (TORN.d / 2) * (1 - 0.017 * (3.1 + i * 1.75)) + 0.1]);
  fast.sten.lagg(ihop([kantad(ror([[NX - 0.35, 0.95, NZ - 2.1], [NX - 0.3, 0.9, NZ - 2.8], [-TORN.x + 0.2, 1.1, MUR + 1.05], [-TORN.x + 0.2, 2.2, MUR + 0.98], [-TORN.x + 0.2, 5.5, MUR + 0.82], [-TORN.x + 0.2, 8.6, MUR + 0.72]], 0.09, '#4f9cf2', 40, 8)), ...LJUS.map(([x, y, z]) => kantad(pa(cyl(0.44, 0.48, 0.16, '#2b5aa8', 20), x, y, z, [P / 2, 0, 0])))]), 0, 0, 0);
  const lampor = new Stel(vy, LJUS.map(() => kantad(farga(new THREE.SphereGeometry(0.32, 16, 10).scale(1, 1, 0.5), '#8cc6ff'))), MUR, 6);
  // Repet: från ett handtag nere vid platsen, över en trissa och in till halvan av guld.
  const TX = TORN.x - 0.2, TZ = MUR + 1.15, trissa = rorligt.lagg(vy, [kantad(ring(0.42, 0.1, F.guld, P * 2, [8, 24])), kantad(pa(cyl(0.12, 0.12, 0.3, F.guldmork, 12), 0, 0, 0, [P / 2, 0, 0])), ...[0, 1, 2].map((i) => kantad(pa(brada(0.09, 0.78, 0.08, F.guldmork), 0, 0, 0, [0, 0, (i / 3) * P]), 0.6))], TX, SY + 0.3, TZ);
  const handtag = rorligt.lagg(vy, [kantad(pa(ring(0.27, 0.075, F.vit, P * 2, [8, 22]), 0, 0, 0)), ...[0, 1, 2].map((i) => kantad(pa(cyl(0.075, 0.09, 0.1, i % 2 ? F.vit : F.guld, 10), 0, -0.34 - i * 0.09, 0))), kantad(pa(cyl(0.06, 0.15, 0.3, F.guld, 10), 0, -0.72, 0))], RX, 1.4, RZ - 1.3);
  const repbit = [0, 1].map(() => rorligt.lagg(vy, kantad(farga(new THREE.CylinderGeometry(0.065, 0.065, 1, 8, 12).translate(0, 0.5, 0), (_x, y) => (Math.round(y * 12) % 2 ? '#ffd76a' : '#e0a336'))), 0, 0, 0));
  rorligt.bygg(vy, MUR, 12, PORT);
  skarm(vy, MUR, 12, mur, 0.05, PORT);
  // Solen som lyser genom ringen.
  const skenu = { tid: tiden, tackt: { value: 0 }, mork: { value: 0 } }, skiva = new THREE.Mesh(new THREE.CircleGeometry(6.3, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: skenu, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: BRUS + SKEN }));
  skiva.renderOrder = 6;
  vy.lagg(skiva, SX, SY, MUR - 0.7);
  vy.grepp.set('halvmanen', () => ({ p: [handtag.position.x, handtag.position.y - 0.2, handtag.position.z], r: 0.12, ut: 0.5 }));
  const blaring = new Tassplats(vy, 'skall', NX + 0.1, 0.03, NZ, 'flera', 1.05, 1.3, 4), gulring = new Tassplats(vy, 'klibb', RX - 0.1, 0.03, RZ, 'hall', 1.05);

  // ---------- Natten ----------
  // Stenarna där man väntar, med en ring för båda när solen har kommit tillbaka: ropa tillbaka mörkret ihop.
  const vila = OKEN.hetta.stenar.slice(1), ringar = vila.map(([x, z, r]) => { const g = new THREE.Group(), i = new Ring(r + 0.35, 'alla', 'klick'); g.add(i.g); vy.lagg(g, x, 0.07, z); return i; });
  vila.forEach(([x, z, r], i) => { fast.sval.lagg(svarv([[0.01, -0.3], [r * 0.98, -0.3], [r, -0.05], [r * 0.93, 0.03], [r * 0.8, 0.055], [0.01, 0.06]], tona('#7f90c4', '#ccd6ec', -0.2, 0.05), 30), x, 0, z).lagg(stenar(2, 0.42, i), x + (x > 0 ? r + 0.35 : -r - 0.35), 0, z - 0.4); });
  // Blommor som bara slår ut när det är mörkt.
  const blomplats = Array.from({ length: 26 }, (_, i): [number, number, number] => { const s = i % 2 ? 1 : -1, z = -55 - (i / 26) * 28 - slump(i, 2); return i < 18 ? [s * (10.2 + slump(i) * 3), z, 0.8 + slump(i, 5) * 0.5] : [vila[i % 4][0] + s * (1.9 + slump(i) * 0.3), vila[i % 4][1] + (slump(i, 7) - 0.5) * 2, 0.7]; });
  const blommor = new Stel(vy, blomplats.map((_p, i) => ihop([
    kantad(ror([[0, 0, 0], [0.04, 0.22, 0], [0, 0.46, 0.02]], 0.028, '#4f9a5c', 6, 5), 0.5), ...[0, 1, 2, 3, 4].map((k) => kantad(pa(farga(new THREE.SphereGeometry(0.17, 8, 6), (_x, y) => (y > 0.06 ? ['#fff', '#ffe3f2', '#dfe6ff'][i % 3] : ['#ffb7de', '#c7a6ff', '#8fc3ff'][i % 3])), sin((k / 5) * P * 2) * 0.17, 0.52, cos((k / 5) * P * 2) * 0.17, [cos((k / 5) * P * 2) * 0.9, 0, -sin((k / 5) * P * 2) * 0.9], [0.62, 1.25, 0.4]), 0.45)), kantad(pa(boll(0.075, '#ffe58a', 8), 0, 0.55, 0), 0.5),
  ])), -70, 32), q3 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), upp = new THREE.Vector3(0, 1, 0);
  let ut = 0, slog = 9, blax = 1, gulx = 1, oppet = o.port.oppen ? 1 : 0;
  const mellan = (led: THREE.Object3D, p: V3, r: V3) => { a.set(...p); b.set(...r); led.position.copy(a); led.scale.set(1, a.distanceTo(b), 1); led.quaternion.setFromUnitVectors(upp, q3.subVectors(b, a).normalize()); };

  return {
    rita(_b, t, dt) {
      if (!nara(vy, -36, -90, 30, 6)) return;
      const L = H[liten], S = H[stor];
      slog += dt;
      // Halvorna: den blå går ett hack i taget, den av guld följer repet.
      blax = mot(blax, 1 - q.bla / 4, 14, dt);
      gulx = mot(gulx, 1 - q.gul, 18, dt);
      blahalva.position.x = SX - UNDAN * blax;
      gulhalva.position.x = SX + UNDAN * gulx;
      blahalva.rotation.z = darr(slog, 26, 6) * 0.05;
      const stangd = !q.oppen;
      oppet = mot(oppet, q.oppen ? 1 : 0, q.oppen ? 5.5 : 20, dt);
      dorrar.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (B / 4 + oppet * (B / 2 + 0.15)); d.visible = oppet < 0.995; });
      tecknet.scale.setScalar(Math.max(0.001, 1 - oppet * 1.6));
      LJUS.forEach(([x, y, z], i) => { const pa_ = klam(q.bla - i), k = 0.25 + 0.75 * pa_ + (i === Math.floor(q.bla) - 1 ? darr(slog, 24, 7) * 0.2 : 0); lampor.stall(i, [x, y, z + 0.08], [0, 0, 0], [k, k, k]); });
      lampor.klart();
      // Snäckan lyssnar, och studsar till för varje skall.
      const lyssnar = stangd && Math.hypot(L.x - NX, L.z - NZ) < 7;
      ora.scale.setScalar(1 + darr(slog, 24, 6) * 0.18 + (lyssnar ? Math.max(0, sin(t * 4.4)) * 0.03 : 0));
      blaring.rita(t, dt, stangd && !!nara(vy, NZ + 2, NZ - 6, 14, 4), Math.hypot(L.x - NX, L.z - NZ) < 2.4, false, q.bla);
      gulring.rita(t, dt, stangd && !!nara(vy, NZ + 2, NZ - 6, 14, 4), Math.hypot(S.x - RX, S.z - RZ) < 2.3, S.fast === 'halvmanen');
      // Repet är spänt när den stora drar.
      ut = mot(ut, q.haller ? 1 : q.gul, 9, dt);
      const hx = RX - 0.05 + sin(t * 1.4) * 0.05 * (1 - ut), hy = 2.0 - ut * 0.95, hz = RZ - 1.5 + ut * 0.55;
      handtag.position.set(hx, hy, hz);
      handtag.rotation.set(-ut * 0.5, 0, 0);
      mellan(repbit[0], [hx, hy + 0.27, hz], [TX + 0.42, SY + 0.3, TZ]);
      mellan(repbit[1], [TX - 0.35, SY + 0.12, TZ], [gulhalva.position.x + 0.2, SY + 0.1, MUR - 0.15]);
      trissa.rotation.z = gulx * 9;
      // Kameran följer med igenom: hålet växer när hundarna har gått under ringen.
      const mz = (L.z + S.z) / 2, inne = mjuk(mz, MUR - 0.5, MUR - 6);
      PORT.iris.value.set((L.x + S.x) / 2, 0.8, mz, inne * 16);
      skiva.visible = mz > MUR - 3.5;
      skenu.tackt.value = Math.min(q.bla / 4, q.gul);
      skenu.mork.value = o.sol.mork;
      // Bakom porten: blommorna slår ut i mörkret, och stenarna visar att båda behövs om solen är tillbaka.
      const M = o.sol.mork;
      blomplats.forEach(([x, z, k], i) => { const f = klam(M * 1.6 - slump(i, 4) * 0.6); blommor.stall(i, [x, -0.12, z], [sin(t * 1.3 + i) * 0.05, i, sin(t + i * 2) * 0.05], [k * (0.42 + 0.7 * f), k * (0.55 + 0.55 * f), k * (0.42 + 0.7 * f)]); });
      blommor.klart();
      const igen = !!q.oppen && !q.kvar && M < 0.3 && !q.over && H.every((h) => h.z < MUR - 1);
      vila.forEach(([x, z, r], i) => { const har = H.some((h) => Math.hypot(h.x - x, h.z - z) < r); ringar[i].rita(t, dt, { visa: igen && har, nara: true }); });
    },
    handelse(_v, h) {
      if (h.typ === 'oken:hack') (slog = 0), vy.puff(...LJUS[klam((h.nr ?? 1) - 1, 0, 3)], '#bfe0ff', 7, 2.6);
      if (h.typ === 'oken:glider') slog = 9;
      if (h.typ === 'oken:formorkelse') vy.puff(SX, SY, MUR + 0.4, '#ffe58a', 22, 6);
      if (h.typ === 'oken:solport') vy.puff(0, 1, MUR + 0.6, '#ffd9a0', 16, 4);
    },
  };
}
