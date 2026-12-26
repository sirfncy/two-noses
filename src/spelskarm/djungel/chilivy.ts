import * as THREE from 'three';
import { INST } from '../../installningar';
import { boll, cyl, farga, ihop, kantad, pa, ror, slump, tiden } from '../former';
import { Samling } from '../kontor/samling';
import { Kraftglans } from '../oken/krafter';
import { Lagor } from '../oken/lagor';
import { VEMFARG } from '../ringar';
import { blanda, darr, klam, knappover, mjuk, nara, raknar, Tassplats, vaxer, type Del, type Scen } from './del';
import { skarm, titthal } from '../kontor/snitt';
import { snar } from './aggvy';
import { F, GRON } from './farg';
import { mossten, ormbunke, P, type G, type V3 } from './vaxter';

const N = INST.dino.chili;
/** Vatten som faller eller sprutar: vita och blågröna stråk, med ett titthål när en hund är bakom det. `delad` öppnar en lucka i mitten, och `mangd` är hur mycket det är. */
export function strom(ner: number, ljus = '#f2fffb', mork = '#5cc4c0') {
  const u = { tid: tiden, delad: { value: 0 }, mangd: { value: 1 }, ner: { value: ner }, a: { value: new THREE.Color(ljus) }, b: { value: new THREE.Color(mork) }, ...titthal.uniformer() };
  return { u, m: new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'varying vec2 vU;varying vec3 vV;void main(){vU=uv;vec4 q=modelMatrix*vec4(position,1.);vV=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `${titthal.huvud}uniform float tid,delad,mangd,ner;uniform vec3 a,b;varying vec2 vU;
void main(){${titthal.oppet}float x=abs(vU.x-.5)*2.,lucka=delad*.72,h=smoothstep(lucka-.04,lucka+.1,x+smoothstep(.45,.62,vU.y)*2.);
float s=n3(vec3(vU.x*9.,vU.y*1.6+tid*ner,2.)),t=n3(vec3(vU.x*26.,vU.y*3.4+tid*ner*1.7,7.));
vec3 c=mix(b,a,smoothstep(.36,.64,s*.6+t*.5));c=mix(c,vec3(1.),smoothstep(.16,.0,vU.y)*.8);
float o=(.62+.34*smoothstep(.4,.6,t))*h*smoothstep(1.,.93,x)*step(vU.y,mangd+.12*(t-.5));if(o<.02)discard;gl_FragColor=vec4(c,o);
#include <colorspace_fragment>
}`,
  }) };
}
/** Chilibusken: stam, blad och röda frukter i toppen. Den böjer sig kring foten. */
function busken(): { stam: G; frukt: G } {
  const d: G[] = [kantad(pa(boll(0.5, F.barkmork, 10), 0, -0.1, 0, [0, 0, 0], [1.2, 0.7, 1.2])), kantad(ror([[0, 0, 0], [0.1, 1, 0.05], [-0.04, 2, 0], [0.05, 2.7, 0]], 0.17, (x, y) => (Math.sin(y * 9 + x * 4) > 0.4 ? '#5f8f3c' : '#86b84f'), 12, 9)), kantad(pa(cyl(0.225, 0.225, 0.34, VEMFARG.klibb, 12), 0.09, 0.86, 0.04), 0.8)];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.2 + (i / 9) * 1.5; d.push(kantad(pa(boll(0.5, i % 2 ? GRON.gras : GRON.ljus, 9), Math.cos(a) * 0.52, y, Math.sin(a) * 0.52, [0.2, -a, -0.5], [1.15, 0.12, 0.5]), 0.6)); }
  const chili = (x: number, y: number, z: number, v: number): G[] => [kantad(pa(farga(new THREE.ConeGeometry(0.17, 0.8, 9, 3).rotateX(P), (_x, h) => (h > 0.32 ? '#ff5a3a' : h < -0.26 ? '#ff8a3a' : '#ec3a2c')), x, y - 0.4, z, [0.16, v, 0.1])), kantad(pa(boll(0.17, '#ec3a2c', 9), x, y, z), 0.8), kantad(pa(cyl(0.02, 0.09, 0.14, '#5f9a3c', 6), x, y + 0.06, z), 0.6)];
  return { stam: ihop(d), frukt: ihop([...chili(0.05, 2.75, 0.24, 0), ...chili(-0.24, 2.7, -0.1, 2), ...chili(0.3, 2.66, -0.1, 4)]) };
}
/** En jätteblomma med ett runt ansikte, som nyser när den kittlas. */
function nysblomma(): { stjalk: G; huvud: G } {
  const h: G[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * P * 2; h.push(kantad(pa(boll(0.62, i % 2 ? '#ff9ec4' : '#ff83b2', 10), Math.cos(a) * 0.86, Math.sin(a) * 0.86, -0.12, [0, 0, a], [1, 0.62, 0.22]))); }
  h.push(kantad(pa(boll(0.62, '#ffd766', 16), 0, 0, 0.05, [0, 0, 0], [1, 1, 0.55])), kantad(pa(boll(0.17, '#ff9f4f', 10), 0, -0.02, 0.42), 0.8), ...[-1, 1].flatMap((k) => [kantad(pa(boll(0.11, '#3a2233', 9), k * 0.24, 0.17, 0.35, [0, 0, 0], [0.8, 1.2, 0.6]), 0), kantad(pa(boll(0.09, '#ff9f8a', 8), k * 0.36, -0.08, 0.3, [0, 0, 0], [1.2, 0.7, 0.5]), 0)]), kantad(ror([[-0.16, -0.24, 0.34], [0, -0.3, 0.37], [0.16, -0.24, 0.34]], 0.025, '#8a4a3a', 6, 5), 0));
  return { stjalk: ihop([kantad(ror([[0, 0, 0], [0.12, 0.7, 0], [-0.03, 1.45, 0]], 0.13, GRON.gras, 8, 8)), ...[-1, 1].map((k) => kantad(pa(boll(0.6, GRON.mellan, 10), k * 0.5, 0.3, 0, [0, 0, k * 0.6], [1, 0.14, 0.5]), 0.7))]), huvud: ihop(h) };
}
/** Grottan bakom vattenfallet, jättebladet, chilibuskarna, riset, gejsrarna och blommorna som nyser. */
export function chilin(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, { fall, chili, noje } = d, H = vy.v.hundar, V = fall.d, C = chili.d;
  const S = (g: G, x: number, y: number, z: number, v: number | V3 = 0) => fast.stort.lagg(g, x, y, z, v);
  // Grottan är öppen åt sidan, så att det stora benet syns, men rötterna släpper inte in någon där.
  for (const [x, z, r, h] of [[10.6, V.z + 2.2, 0.62, 5], [14.6, V.z + 2, 1.5, 5.4], [10.8, V.z - 2.3, 0.9, 5.2], [13, V.z - 2.5, 1.3, 5.6], [15.6, V.z - 1.6, 1.6, 6.2], [16, V.z + 0.6, 1.4, 5.6]] as const) S(mossten(r, h, Math.round(x * 10 + z)), x, 0, z);
  S(pa(mossten(2.7, 1.5, 8), 0, 0, 0, [0, 0, 0], [1.2, 1, 1.15]), 13.4, 4.5, V.z - 0.1);
  S(ihop([mossten(0.55, 0.9, 4), pa(mossten(0.45, 0.7, 6), 0.9, 0, 0.1), pa(mossten(0.5, 0.8, 7), 1.7, 0, 0)]), 11.6, 0, V.z + 2.3);
  S(ihop([0, 1, 2, 3].map((i) => kantad(ror([[i * 0.62, 4.6, 0], [i * 0.62 + 0.16, 2.6, 0.16], [i * 0.62 - 0.1, 0, 0]], 0.075, i % 2 ? F.bark : '#7f9c4b', 8, 6), 0.7))), 11.5, 0, V.z + 2.25);
  for (const [x, z, r] of [[9.4, V.z + 3, 1.2], [9.6, V.z - 3.2, 1.4], [13, V.z + 3.4, 1.5]] as const) fast.pynt.lagg(ormbunke(r, Math.round(z), 8), x, 0, z);
  const vatten = strom(1.5), duk = new THREE.Mesh(new THREE.PlaneGeometry(V.b * 2 + 0.7, 4.7, 1, 1).translate(0, 2.35, 0).rotateY(-P / 2), vatten.m), topp = new THREE.Mesh(new THREE.PlaneGeometry(V.b * 2 + 0.5, 1.5).rotateX(-P / 2 + 0.12).rotateY(-P / 2), strom(1.1).m);
  duk.position.set(V.x, 0, V.z);
  topp.position.set(V.x + 0.7, 4.78, V.z);
  duk.renderOrder = topp.renderOrder = 6;
  const falla = new THREE.Group();
  falla.add(duk, topp);
  vy.rot.add(falla);
  vy.bitar.push({ g: falla, z: V.z, d: 4 });
  // Allt som böjer sig.
  const sam = new Samling(0.045), bladet = new THREE.Group(), [lx, lz] = V.blad, dit = Math.atan2(V.x + 0.5 - lx, V.z - lz);
  // En skål med både ut- och insida, för hundarna ser det bakifrån.
  const skal = new THREE.SphereGeometry(1, 20, 14), skalp = skal.attributes.position;
  for (let i = 0; i < skalp.count; i++) if (skalp.getY(i) < 0) skalp.setY(i, skalp.getY(i) * -0.72);
  skal.computeVertexNormals();
  const jatteblad = pa(farga(skal, (x, _y, z) => (Math.abs(x) < 0.05 ? '#e4f3a4' : Math.abs(((Math.abs(x) * 4 + z * 3 + 9) % 1) - 0.5) > 0.43 ? '#9bd463' : '#5fb350')), 0, 3.2, 0, [P / 2 - 0.2, 0, 0], [1.75, 0.34, 2]);
  bladet.add(sam.sak([kantad(ror([[0, 0, 0], [0, 0.9, -0.06], [0, 1.7, 0.02]], 0.17, (_x, y) => (Math.sin(y * 12) > 0.6 ? '#5c9447' : '#83bb55'), 10, 9)), kantad(pa(cyl(0.21, 0.21, 0.34, VEMFARG.klibb, 12), 0, 0.72, -0.03), 0.8), kantad(jatteblad)]));
  bladet.position.set(lx, 0, lz);
  bladet.rotation.order = 'YXZ';
  bladet.rotation.y = dit;
  vy.rot.add(bladet);
  const buskar = C.buskar.map((b) => { const q = busken(), g = sam.sak(q.stam), f = sam.sak(q.frukt); g.add(f); g.position.set(b.x, 0, b.z); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(b.frukt[1] - b.z, -(b.frukt[0] - b.x)); vy.rot.add(g); return { g, f }; });
  const ris = C.snar.map((z, n) => sam.lagg(vy, snar(28, 3, n + 20, true), 0, 0, z));
  const hal = C.gejsrar.map(([x, z], n) => { S(ihop([kantad(pa(farga(new THREE.TorusGeometry(0.86, 0.3, 8, 20).rotateX(P / 2), (_x, y) => (y > 0.12 ? '#ffe3b0' : n ? '#e8935c' : '#d98a62')), 0, 0.02, 0, [0, 0, 0], [1, 0.62, 1])), kantad(pa(cyl(0.62, 0.62, 0.06, '#5b8f8f', 18), 0, 0.03, 0), 0)]), x, 0, z); return sam.lagg(vy, kantad(farga(new THREE.SphereGeometry(0.6, 16, 8, 0, P * 2, 0, P / 2).scale(1, 0.6, 1), '#c9f4ee')), x, 0.04, z); });
  const vida = new Samling(0.045), blommor = noje.d.blommor.map(([x, z]) => { const q = nysblomma(), g = vida.lagg(vy, q.stjalk, x, 0, z), h = vida.sak(q.huvud); h.position.set(0, 1.75, 0.05); g.add(h); return { g, h }; });
  sam.bygg(vy, -659, 90);
  // Blommorna som nyser står längs hela vägen.
  vida.bygg(vy, -408, 856);
  // Snåren med den trånga öppningen vid varje gejser.
  for (const [k, [, z]] of C.gejsrar.entries()) skarm(vy, z, 4, [-1, 1].map((q) => snar(24, 3, k * 5 + q + 30).translate(q * 13.1, 0, z)), 0.055);
  const stralar = C.gejsrar.map(([x, z]) => { const q = strom(-2.6), m = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.5, 1, 18, 1, true).translate(0, 0.5, 0), q.m), g = new THREE.Group(); m.renderOrder = 6; g.add(m); g.position.set(x, 0.1, z); vy.rot.add(g); vy.bitar.push({ g, z }); return { g, m, u: q.u }; });
  const sitt = C.gejsrar.map(([x, z]) => new Tassplats(vy, 'klibb', x, 0.32, z, 'hall', 1.15, 0.9)), fruktknapp = C.buskar.map((b) => knappover(vy, 'skall', b.frukt[0], 2.5, b.frukt[1], 0.7)), hallknapp = C.buskar.map((b) => knappover(vy, 'klibb', b.x, 4.2, b.z, 0.74)), bladknapp = knappover(vy, 'klibb', lx, 4.4, lz, 0.7);
  const eld = new Lagor(Array.from({ length: 30 }, () => [0, -50, 0]), 1), glans = new Kraftglans(vy, '#ff6a26', '#ffd65a', 0.55);
  vy.rot.add(eld.g);
  vy.grepp.set('jattebladet', () => ({ p: [lx, 0.72, lz], r: 0.2, ut: 0.4 }));
  C.buskar.forEach((b, n) => vy.grepp.set('chili' + n, () => ({ p: [b.x, 0.86, b.z], r: 0.21, ut: 0.4 })));
  const v = new THREE.Vector3();
  let bubb = 0;
  const mogen = C.buskar.map((_b, n) => +(chili.tom[n] <= 0));
  return {
    rita(bild, t, dt) {
      const L = H[liten], G = H[stor], f = bild.hundar[liten].f;
      glans.rita(bild.hundar[liten], L, chili.styrka, chili.kvar / chili.hel, t, dt);
      if (chili.kvar > 0) {
        // Röda kinder och ånga ur öronen.
        if ((bubb -= dt) < 0) (bubb = 0.16), vy.puff(L.x, L.y + 0.95, L.z, '#ffe9d8', 1, 1.4);
        bild.hundar[liten].hallning.titta = { sida: 0, upp: 0.08 };
      }
      noje.nos.forEach((q, n) => {
        const { g, h } = blommor[n], [x, z] = noje.d.blommor[n];
        if (Math.abs(z - L.z) > 40 && Math.abs(z - G.z) > 40) return;
        // Den drar in luft, blundar och nyser så att bladen fladdrar.
        const drar = q < 0.7 ? mjuk(q / 0.7) : 0, nys = q >= 0.7 ? darr(q - 0.7, 18, 3) : 0;
        h.rotation.set(-0.5 * drar + nys * 0.8 - 0.12, clampv(Math.atan2(L.x - x, L.z - z)) * 0.6, Math.sin(t * 1.2 + n) * 0.08);
        h.scale.setScalar(1 + drar * 0.24 - Math.abs(nys) * 0.12);
        g.rotation.z = Math.sin(t * 0.9 + n) * 0.05;
      });
      if (!nara(vy, -618, -693, 34, 22)) return;
      vatten.u.delad.value = mjuk(fall.bojt);
      bladet.rotation.x = blanda(-0.12 + Math.sin(t * 1.3) * 0.03, 0.98, mjuk(fall.bojt));
      bladknapp.rita(t, dt, !fall.haller && !vy.v.ben.has(V.ben) && Math.hypot(G.x - lx, G.z - lz) < 7, Math.hypot(G.x - lx, G.z - lz) < 3);
      C.buskar.forEach((b, n) => {
        const q = buskar[n], e = mjuk(chili.bojd[n]), aktiv = !chili.klar && (n === 0 ? chili.nasta < 2 : chili.nasta === 2);
        q.g.rotation.z = blanda(0.12 + Math.sin(t * 1.5 + n) * 0.03, 1.36, e);
        mogen[n] = raknar(mogen[n], chili.tom[n] <= 0, dt, 0.5, 0.12);
        q.f.visible = mogen[n] > 0.02;
        q.f.scale.setScalar(Math.max(0.01, vaxer(mogen[n])));
        hallknapp[n].rita(t, dt, aktiv && chili.bojd[n] < 0.1 && chili.kvar <= 0 && Math.hypot(G.x - b.x, G.z - b.z) < 9, Math.hypot(G.x - b.x, G.z - b.z) < 3);
        fruktknapp[n].rita(t, dt, chili.bojd[n] > 0.85 && chili.tom[n] <= 0 && chili.kvar < N.mer, Math.hypot(L.x - b.frukt[0], L.z - b.frukt[1]) < 1.6);
      });
      for (let i = 0; i < 30; i++) eld.satt(i, 0);
      ris.forEach((q, n) => {
        const b = chili.brunnet[n];
        q.visible = b < 1;
        q.scale.set(1, 1 - mjuk(b, 0.25, 1) * 0.94, 1);
        if (chili.brinner[n] && b < 1) for (let i = 0; i < 16; i++) { const x = (i - 7.5) * 1.65; eld.flytta(i, v.set(x, 0.7 + (1 - b) * 1.5 * slump(i, 3), C.snar[n] + 0.5), 1.5); eld.satt(i, klam(1 - Math.abs(Math.abs(x) - b * 14) / 7) * (1 - mjuk(b, 0.8, 1)), b * 0.4); }
      });
      // Lågan ur munnen växer med avståndet.
      if (chili.eld < 0.42) {
        f.g.updateMatrixWorld(true);
        const e = chili.eld / 0.42;
        for (let i = 0; i < 14; i++) {
          const q = (i / 14 + e * 0.9) % 1, l = q * N.eld * Math.min(1, e * 2.4);
          f.huvud.localToWorld(v.set(0, f.gap.position.y, f.gap.position.z + 0.12));
          v.x += Math.sin(L.vinkel) * l + Math.sin(i * 5) * 0.12 * l * 0.6;
          v.z += Math.cos(L.vinkel) * l;
          v.y += l * 0.05 + Math.sin(i * 3 + t * 20) * 0.05 * l;
          eld.flytta(16 + i, v, 0.34 + l * 0.2);
          eld.satt(16 + i, 1 - mjuk(e, 0.55, 1), q * 0.5);
        }
        bild.hundar[liten].hallning.svang = 0.1;
      }
      stralar.forEach((q, n) => {
        const k = chili.sprutar[n], [x, z] = C.gejsrar[n], tryck = noje.tryck[n];
        q.g.visible = k > 0.03;
        // När båda har kommit förbi sjunker strålen, annars står den mellan kameran och dem.
        const h = (3.3 + Math.sin(t * 7 + n) * 0.25 + Math.sin(t * 3.1) * 0.2) * k * (1 - 0.86 * mjuk(z - Math.max(L.z, G.z), -0.2, 1));
        // Smalnar av när den tar slut, annars ligger en rund skiva kvar och försvinner på en gång.
        const smal = Math.max(0.01, mjuk(k, 0.02, 0.3));
        q.m.scale.set(smal * (1 + 0.1 * Math.sin(t * 9)), Math.max(0.05, h), smal * (1 + 0.1 * Math.cos(t * 8)));
        // Kronan i toppen.
        const topp2 = hal[n];
        topp2.position.set(x, 0.05 + h * 0.97, z);
        topp2.scale.set(1.5 + 0.12 * Math.sin(t * 11), 0.9 + 0.2 * Math.sin(t * 8 + 1), 1.5 + 0.12 * Math.cos(t * 10)).multiplyScalar(0.35 + 0.65 * k);
        if (tryck > 0) { const pafloden = bild.hundar[stor].f.g; pafloden.position.y += 0.1 + Math.sin(t * 38) * 0.035 * tryck; }
        sitt[n].rita(t, dt, !chili.klar && chili.nasta <= n + 1 && G.z < -669, k < 0.5, k < 0.5);
      });
      eld.g.visible = chili.eld < 0.42 || chili.brinner.some((b, n) => b && chili.brunnet[n] < 1);
    },
    handelse(_v, h) {
      if (h.typ === 'dino:nyser') for (let i = 0; i < 4; i++) vy.puff(h.x + (i - 1.5) * 0.8, h.y + 0.3, h.z + 1, ['#ffe27a', '#ffb6d2', '#fff6d8', '#ffd05a'][i], 9, 5);
      if (h.typ === 'dino:aska') for (let i = 0; i < 16; i++) vy.puff((Math.random() - 0.5) * 23, 0.3 + Math.random() * 1.1, h.z + (Math.random() - 0.5) * 1.2, ['#6f625e', '#b9a79a', '#ff9a3c'][i % 3], 2, 2 + Math.random() * 2);
      if (h.typ === 'dino:slackt') vy.puff(h.x, h.y + 0.4, h.z, '#eafaf6', 14, 4);
      if (h.typ === 'dino:chili') vy.puff(h.x, h.y + 0.3, h.z, '#ff7a3a', 12, 4);
      if (h.typ === 'dino:raket') vy.puff(h.x, 0.3, h.z, '#d5f7f2', 24, 9);
    },
  };
}
const clampv = (a: number) => Math.max(-1, Math.min(1, a));
