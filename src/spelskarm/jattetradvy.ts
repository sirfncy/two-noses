import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen } from '../regler/skogen';
import { mjuk } from '../regler/skogsmorker';
import { HJARTAT, HJARTKROK, INNE, KANT, kanten, KLYKAN, ROTBEN, TRAD } from '../varldar/jattetradet';
import { andetaget } from './andetaget';
import { klump } from './barnsten';
import { boll, hud, ihop, kontur, konturform, malatMaterial, pa, slump } from './former';
import { halva } from './hackar';
import { rotvall } from './nattgangen';
import { blomma } from './rotter';
import { bark, barkoga, fargaMed, MOSSA, rotform, tjocktlov, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, LJUS, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import { LJUSVAG, medLjus, vagor } from './skogsmorkret';
import { mjukVag, Strangar } from './strangar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

/**
 * Det sovande jätteträdet i bild. Stammen är öppen mot kameran som ett dockhus, så att man ser den lilla inne i den och den stora på kanten av bark.
 * Lyktans ljus räknas ut i alla tre riktningarna här, så att bara den våning som hon har kommit till lyser. När hjärtknoppen slår ut går en våg av guld genom barken och kronan.
 */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), T = INST.skog.trad;
/** Så högt upp sitter hjärtknoppens blad fast. */
const KNOPP = 17.2;
const HJARTA = new THREE.Vector3(HJARTAT.x, HJARTAT.y + 0.6, HJARTAT.z);

// ---------- Ljuset ----------
const lampa = { value: new THREE.Vector3(0, 0, -470) }, rost = { value: 0 }, hojt = { value: 0 }, vakt = { value: -9 }, hjarta = { value: HJARTA };
const HUVUD = `varying float vGlod;varying vec2 vPlats;varying vec3 vVarld;uniform vec3 hjarta;uniform float rost,hojt,vakt;\n#define vRum vPlats\n${LJUSVAG}`;
const HORN: [string, string] = ['attribute float glod;uniform vec3 lampa;varying float vGlod;varying vec2 vPlats;varying vec3 vVarld;\n', `vGlod=glod;vec4 tw=vec4(transformed,1.);
#ifdef USE_INSTANCING
tw=instanceMatrix*tw;
#endif
tw=modelMatrix*tw;vVarld=tw.xyz;vPlats=vec2(lampa.x+length(tw.xyz-lampa)*.72,lampa.z);`];
// Vågen från skallet, våningarna som redan har fått ljus, och till sist guldet från hjärtat.
const KOD = `vec2 sv=skallsken(vVarld.xz)*(1.-smoothstep(3.5,7.,abs(vVarld.y-rost)));float langt=distance(vVarld,hjarta),guld=1.-smoothstep(vakt-7.,vakt,langt),front=exp(-pow((langt-vakt)*.42,2.))*step(0.,vakt);
vec3 gf=mix(vec3(.1,.62,.5),vec3(1.,.74,.3),guld);float gl=vGlod*max(max(sv.x*.92,.42*(1.-smoothstep(hojt-1.4,hojt+.4,vVarld.y))),guld*.85);
outgoingLight=mix(outgoingLight,(diffuseColor.rgb*.3+gf)*(.7+.5*akv),min(.92,gl))+gf*sv.y*(.06+.5*vGlod)+vec3(1.,.8,.4)*front*(.25+.6*vGlod);`;
const uniformer = { vagor, lampa, rost, hojt, vakt, hjarta };
const tradljus = medLjus(malatMaterial('tradljus', '', { huvud: HUVUD, uniformer, horn: HORN }), KOD);
/** Kronan är blågrå i sömnen och får sin färg när vågen kommer. */
const kronljus = medLjus(malatMaterial('kronljus', 'diffuseColor.rgb*=mix(vec3(.5,.62,.8),vec3(1.25,1.2,.9),1.-smoothstep(vakt-6.,vakt,distance(vVarld,hjarta)));', { huvud: HUVUD, uniformer, horn: HORN }), KOD.replace('.42*(1.-smoothstep(hojt-1.4,hojt+.4,vVarld.y))', '0.').replace('guld*.85', 'guld*.5'));

// ---------- Stammen ----------
const barken = (y: number, sida: -1 | 1): P3 => { const [x, h, z] = kanten(y, sida); return [x, h, z]; };
const MX = TRAD.x, MZ = TRAD.z, A0 = 0.7, A1 = 2 * P - 0.7;
/** Utsidan av stammen vid höjden y och vinkeln a, från mitten. */
const ute = (y: number, a: number) => 5.05 - 0.066 * y + 1.5 * Math.exp(-y * 1.1) * (0.6 + 0.4 * Math.sin(a * 8 + 0.6)) + 0.16 * Math.sin(a * 7 + y * 0.16) + 0.08 * Math.sin(a * 13 - y * 0.3);
/** Insidan: en rundad håla. u går från höger kant, bakom och till vänster kant. */
const insida = (u: number, y: number): P3 => { const b = ((94 + u * 172) / 180) * P, s = Math.sin(b), c = Math.cos(b), v = 0.05 * Math.sin(y * 1.3 + u * 9) + 0.04 * Math.sin(y * 0.7 - u * 14); return [Math.sign(s) * Math.abs(s) ** 0.62 * (2.74 + v), y, -485.2 + Math.sign(c) * Math.abs(c) ** 0.62 * (2.42 + v)]; };

function stammen(): G[] {
  const V = 54, del: G[] = [], topp = (a: number) => 12.5 + 3.6 * mjuk((a - P) / 0.8) + 0.3 * Math.sin(a * 6), c = new THREE.Color(), djup = new THREE.Color('#4a3f45'), tra = new THREE.Color('#8d7462'), ljus = new THREE.Color('#b8977a');
  const skal = hud(Array.from({ length: V + 1 }, (_, i): P3[] => {
    const u = i / V, a = A0 + u * (A1 - A0), H = topp(a), rad: P3[] = Array.from({ length: 19 }, (_, k): P3 => { const y = -0.3 + (H + 0.3) * (k / 18) ** 1.2, r = ute(y, a); return [MX + Math.sin(a) * r, y, MZ + Math.cos(a) * r]; });
    const [ix, , iz] = insida(u, H), r = ute(H, a);
    rad.push([(MX + Math.sin(a) * r + ix) / 2, H + 0.12, (MZ + Math.cos(a) * r + iz) / 2]);
    for (let k = 0; k <= 16; k++) rad.push(insida(u, H - 0.05 - (H + 0.1) * (k / 16)));
    return rad;
  }), false, false);
  del.push(lys(fargaMed(skal, (x, y, z, _nx, ny) => {
    const inne = Math.abs(x) < 2.86 && z > -487.75 && z < -484.6;
    if (inne) { const ring = Math.sin(x * 5 + Math.sin(y * 0.8) * 1.2 + z * 3); return c.copy(tra).lerp(ljus, klam(ring * 0.5 + 0.2)).lerp(djup, klam(0.55 - y * 0.12) + (ring < -0.8 ? 0.4 : 0)); }
    return bark(x, y, z, ny, 31, '#8f9fa6', klam(0.7 - y * 0.12, 0.16));
  }), 0));
  // Kanterna av bark på båda sidor om öppningen. Den högra är tjock och jämn, för där klättrar den stora.
  const flans = (y: number) => KANT * (1 + 0.6 * Math.exp(-Math.max(0, y + 0.3) * 2));
  del.push(lys(rotform([-0.4, 0.5, 2, 4, 6, 8, 10, 11.6, 12.7].map((y) => barken(y, 1)), (t) => flans(-0.4 + t * 13.1), { n: 46, sidor: 14, fro: 301, ton: '#9aa8ad', mossa: 0.22 }), 0));
  del.push(lys(rotform([...[-0.4, 0.5, 2, 4, 6, 8, 10, 11.6].map((y) => barken(y, -1)), [-3.05, 13.4, -486.1], [-3.3, 15.5, -487.4], [-4.2, 18.6, -489]], (t) => flans(-0.4 + t * 19) * (1 - 0.35 * t), { n: 52, sidor: 12, fro: 302, ton: '#93a2a8', mossa: 0.3 }), 0));
  // De två stora stammarna som den delar sig i, och grenen som hjärtknoppen hänger i.
  del.push(lys(rotform([[-1.9, 8.5, -490.2], [-2.7, 12.5, -490.3], [-4, 17, -490.6], [-6, 21, -491], [-8.6, 25, -491.4]], (t) => 2.5 - 2 * t, { n: 26, sidor: 14, fro: 303, ton: '#8f9fa6', mossa: 0.2 }), 0));
  del.push(lys(rotform([[2, 8.5, -491], [3.6, 13, -491.3], [5.6, 17, -491.4], [8, 21, -491.2], [11, 24, -491]], (t) => 2.1 - 1.7 * t, { n: 24, sidor: 12, fro: 304, ton: '#8f9fa6', mossa: 0.2 }), 0));
  del.push(lys(rotform([[-4.2, 16.4, -490], [-2.2, 18.2, -488.9], [0.4, 18.5, -487.9], [2.5, 17.95, HJARTAT.z], [4.6, 17.5, -487.7], [6.4, 17.4, -489.6], [7, 18.6, -491.2]], (t) => 0.62 - 0.32 * Math.sin(t * P), { n: 34, sidor: 9, fro: 305, ton: '#93a2a8', mossa: 0.45 }), 0));
  // Knoppen hänger en bit ner på ett kort skaft, så att bladen får plats under grenen när de slår ut.
  del.push(lys(rotform([[HJARTAT.x - 0.08, 17.85, HJARTAT.z], [HJARTAT.x + 0.03, 17.5, HJARTAT.z], [HJARTAT.x, KNOPP - 0.08, HJARTAT.z]], (t) => 0.17 - 0.05 * t, { n: 6, sidor: 7, fro: 306, ton: '#93a2a8', mossa: 0.3 }), 0));
  for (const [i, p] of ([[[-5.4, 20, -491], [-9, 22.4, -488], [-13, 23, -486]], [[7, 19.4, -491.2], [11, 20.4, -487.6], [14, 20.6, -485]], [[-3.6, 16.4, -491.4], [-7, 17.4, -495], [-9.6, 16, -498.5]], [[5.4, 17, -492], [8, 18, -495.4], [10, 16.4, -498.6]], [[-3.6, 16, -489.6], [-8, 18.4, -486], [-11, 18.6, -483]]] as P3[][]).entries()) del.push(lys(rotform(p, (t) => 0.85 - 0.62 * t, { n: 12, sidor: 7, fro: 310 + i, ton: '#8f9fa6', mossa: 0.3 }), 0));
  // Golvet i klykan: en tuva av mossa där den stora stammen en gång bröts av. Den når ut i hörnen, lika långt som det går att gå.
  const g = [[0.02, 0.03], [0.6, 0.03], [1.2, 0.02], [1.75, 0], [2.08, -0.05], [2.2, -0.2], [2.1, -0.42], [1.5, -0.56], [0.8, -0.62], [0.02, -0.64]];
  del.push(lys(fargaMed(hud(Array.from({ length: 30 }, (_, i) => { const a = -(i / 30) * 2 * P; const ut = (Math.cos(a) ** 4 + Math.sin(a) ** 4) ** -0.25; return g.map(([r, y]): P3 => { const q = r * ut * (1.01 + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 1)); return [KLYKAN.x + Math.sin(a) * q, KLYKAN.y + y, KLYKAN.z + Math.cos(a) * q]; }); })), (x, y, z) => (y > KLYKAN.y - 0.12 ? c.set(MOSSA[slump(Math.round(x * 3), Math.round(z * 3)) > 0.5 ? 1 : 0]) : c.set('#7d6a5c'))), 0));
  for (const [x, y, z, s] of [[-3.3, 5.4, -484.24, 0.24], [-3.05, 9.3, -484.55, 0.2], [-3.4, 2.2, -484.2, 0.17]] as const) del.push(...barkoga(x, y, z, s).map((q) => lys(q, 0)));
  return del;
}
/** Rötterna runt om. När stammen inte ritas är de `laga`: då dyker de ner i marken också inåt, annars ser man ändarna som avsågade runda skivor. */
function rotter(laga = false): G[] {
  const del: G[] = [];
  ROTBEN.forEach(([grader, l, r], i) => {
    const a = (grader / 180) * P, vid = (ut: number, y: number, v = 0): P3 => [MX + Math.sin(a + v) * ut, y, MZ + Math.cos(a + v) * ut], b = TRAD.r - 0.4, s = i % 2 ? 0.05 : -0.05;
    const inat: P3[] = laga ? [vid(b - 0.6, -r * 1.1), vid(b + l * 0.1, -r * 0.25), vid(b + l * 0.42, r * 0.12, s), vid(b + l * 0.72, r * 0.05, -s)] : [vid(b - 1.2, r * 2.6), vid(b - 0.1, r * 1.5), vid(b + l * 0.42, r * 0.72, s), vid(b + l * 0.72, r * 0.31, -s)];
    del.push(lys(rotform([...inat, vid(b + l, -r * 0.2, s * 2), vid(b + l * 1.1, -0.6, s * 3)], (t) => r * (laga ? 0.72 - 0.47 * t : 1.05 - 0.8 * t), { n: 18, sidor: 10, fro: 320 + i, ton: '#8f9fa6', mossa: 0.4 }), 0.1));
  });
  return del;
}
/** Tröskeln med det lilla hålet, blommorna som säger vem som får plats och ådrorna i väggen. */
function foten(): G[] {
  const del: G[] = [], z = INNE.z + INNE.d / 2 + 0.4;
  del.push(...rotvall([-3.1, z], [-0.78, z], 41, 1.16, 0.34), ...rotvall([0.78, z], [3.1, z], 42, 1.16, 0.34));
  del.push(lys(rotform([[-1.05, -0.2, z + 0.12], [-0.86, 0.62, z + 0.16], [-0.5, 1.12, z + 0.2], [0, 1.28, z + 0.2], [0.5, 1.12, z + 0.2], [0.86, 0.62, z + 0.16], [1.05, -0.2, z + 0.12]], () => 0.17, { n: 24, sidor: 8, fro: 330, mossa: 0.3 }), 0.35));
  const bla = (_z: number, ...g: G[]) => { for (const q of g) del.push(lys(q, 0.8)); };
  for (let i = 1; i < 12; i++) { const u = i / 12, v = (u - 0.5) * P; blomma(bla, z, Math.sin(v) * 0.98, 0.32 + 0.98 * Math.cos(v) ** 0.8, z + 0.4, 0.1 + (i % 3) * 0.02, i, 0); }
  // Ådrorna i väggen, som savan stiger i. De tänds våning för våning.
  for (let i = 0; i < 9; i++) {
    const u0 = 0.14 + (i / 8) * 0.72, p = Array.from({ length: 9 }, (_, k): P3 => { const y = 0.05 + k * 1.55, [x, , zz] = insida(klam(u0 + 0.05 * Math.sin(k * 1.1 + i * 2.3), 0.08, 0.92), y); return [x * 0.985, y, zz + 0.05]; });
    del.push(lys(rotform(p, (t) => (0.085 - 0.045 * t) * (i % 2 ? 1 : 0.7), { n: 26, sidor: 5, fro: 340 + i, ton: '#9fc9c4', mossa: 0 }), 1));
  }
  return del;
}
/** Hyllan: en ticka som växer ut ur väggen. Origo är där den sitter fast, ovansidan är plan och undersidan lyser. */
function hyllform(): G {
  const M = 17, rad = (k: number, y: number, buk = 0): P3[] => Array.from({ length: M }, (_, i) => { const v = (i / (M - 1) - 0.5) * P, vag = 1 + 0.025 * Math.sin(i * 2.1) * k; return [-0.35 + (0.35 + 2.3 * Math.abs(Math.cos(v)) ** 0.5 * vag) * k, y - buk * Math.cos(v), 1.17 * Math.sign(v) * Math.abs(Math.sin(v)) ** 0.8 * k * vag]; });
  const band = ['#f6e7c8', '#d8b48a', '#8fd6c4', '#efd9b0', '#c99b74', '#f6ecd6'], c = new THREE.Color();
  const g = hud([rad(0.04, 0), rad(0.3, 0), rad(0.5, 0), rad(0.66, 0), rad(0.8, 0), rad(0.92, -0.01), rad(1, -0.07), rad(0.99, -0.15), rad(0.88, -0.2, 0.05), rad(0.6, -0.26, 0.12), rad(0.3, -0.36, 0.14), rad(0.04, -0.5)].reverse(), false, false);
  const del = [lys(fargaMed(g, (x, y, z, _nx, ny) => (ny < -0.2 || y < -0.17 ? c.set('#8ffbe9') : c.set(band[Math.floor(klam(Math.hypot((x + 0.35) / 2.65, z / 1.17)) * 5.6)]))), (_x, y) => (y < -0.17 ? 1 : 0.3))];
  // Skivorna under hatten.
  for (let i = 0; i < 9; i++) { const v = ((i - 4) / 4.6) * 1.35; del.push(lys(rotform([[0, -0.4, 0.1 * v], [1, -0.3, 0.55 * v], [2.05 * Math.cos(v * 0.8), -0.18, 0.95 * Math.sin(v)]], (t) => 0.05 - 0.025 * t, { n: 6, sidor: 4, ton: '#d4fff8', mossa: 0, fro: i }), 1)); }
  return ihopLys(del);
}
/** En lövklase i kronan: en mörk kärna och löv som pekar ut och neråt. */
function klase(): [G, G] {
  const TON = ['#4f9f5c', '#7cc05a', '#3f8a5c', '#a6d468', '#5cae62'], del: G[] = [lys(boll(0.78, (_x, y) => (y > 0 ? '#3f8a5c' : '#2c6a50'), 9).scale(1, 0.8, 1), 0.1)], n = new THREE.Vector3(), m = new THREE.Matrix4(), s = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < 44; i++) {
    const y = 1 - ((i + 0.5) / 44) * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y), l = 0.46 + slump(i, 51) * 0.2;
    n.set(Math.cos(a) * r, y, Math.sin(a) * r);
    d.set(Math.cos(a + 0.5), -0.7 - 0.4 * slump(i, 52), Math.sin(a + 0.5)).addScaledVector(n, 0.55).normalize();
    n.addScaledVector(d, -n.dot(d)).normalize();
    s.crossVectors(n, d);
    m.makeBasis(s, n, d).setPosition(Math.cos(a) * r * 0.78 + d.x * l * 0.3, y * 0.62 + d.y * l * 0.3, Math.sin(a) * r * 0.78 + d.z * l * 0.3);
    del.push(lys(tjocktlov(l, TON[i % 5], 0.16, 0.38, 3).applyMatrix4(m), 0.25 + 0.75 * slump(i, 53)));
  }
  const karna = del.shift()!, hel = konturform(ihopLys(del));
  return [ihop([konturform(karna.toNonIndexed()), halva(hel, false)]), halva(hel, true)];
}
/** Var klasarna sitter: runt hela kronan, men med luft framför hjärtat. De sista hänger ner bakom trädet och ramar in havet. */
function klasplatser(): { x: number; y: number; z: number; s: number }[] {
  const ut: { x: number; y: number; z: number; s: number }[] = [], N = 74;
  for (let i = 0; i < N; i++) {
    const v = 1 - ((i + 0.5) / N) * 1.72, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - v * v)), x = 0.6 + Math.cos(a) * r * 14.5, y = 21.4 + v * 7.2, z = -490 + Math.sin(a) * r * 8.6;
    if (z > -488.6 && x > -3.4 && x < 8.6 && y < 20.4) continue;
    ut.push({ x, y, z, s: 2.5 + slump(i, 60) * 1.3 });
  }
  for (const [x, y, z, s] of [[-9.6, 13.4, -498.4, 2.4], [-7.4, 14.8, -497, 2.6], [9.8, 13.8, -498.4, 2.5], [7.4, 15, -496.6, 2.6], [-11.8, 11.6, -499.4, 1.9], [12, 12, -499.2, 1.9], [-4.4, 15.6, -497.4, 2.2], [3.8, 15.8, -497.4, 2.2], [-12.6, 17.4, -484, 2.6], [13.6, 19, -484.4, 2.5]] as const) ut.push({ x, y, z, s });
  return ut;
}

export function jattetradet(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), { trad } = s, { d, klatt } = trad, [sk, kl] = [vy.v.med('skall'), vy.v.med('klibb')], hem = new THREE.Vector3(MX, 0, MZ);
  // ---------- Det som står still ----------
  const hel = (delar: G[], kant: number) => {
    const form = konturform(ihopLys(delar).translate(-hem.x, 0, -hem.z)), m = new THREE.Mesh(form, tradljus), g = new THREE.Group();
    m.castShadow = m.receiveShadow = true;
    g.add(m, new THREE.Mesh(form, kontur(kant)));
    g.position.copy(hem);
    vy.rot.add(g);
    vy.bitar.push({ g, z: MZ, d: 14 });
    delar.length = 0;
    return g;
  };
  const stam = hel([...stammen(), ...foten()], 0.055);
  const rotben = hel(rotter(), 0.055), lagaben = hel(rotter(true), 0.055);
  // ---------- Hyllorna ----------
  const hyllor = new THREE.InstancedMesh(konturform(hyllform()), tradljus, d.hyllor.length), hyllkant = new THREE.InstancedMesh(hyllor.geometry, kontur(0.04), d.hyllor.length), o = new THREE.Object3D(), fart = d.hyllor.map(() => 0), lage = [...trad.ute];
  hyllkant.instanceMatrix = hyllor.instanceMatrix;
  hyllor.castShadow = hyllor.receiveShadow = true;
  hyllor.frustumCulled = hyllkant.frustumCulled = false;
  o.rotation.order = 'YXZ';
  const kropp = new THREE.Group();
  kropp.add(hyllor, hyllkant);
  // ---------- Kronan ----------
  const plats = klasplatser(), [over, under] = klase(), krona = new THREE.InstancedMesh(over, kronljus, plats.length), kronkant = new THREE.InstancedMesh(under, kontur(0.022), plats.length);
  kronkant.instanceMatrix = krona.instanceMatrix;
  krona.castShadow = true;
  krona.frustumCulled = kronkant.frustumCulled = false;
  krona.count = kronkant.count = 0;
  vy.rot.add(kropp, krona, kronkant);
  // ---------- Greppen på kanten ----------
  const grepp: Plats[] = d.stam.grepp.map(([, y], n) => { const h = Math.min(y + 1.35, 12.1), [x, , z] = kanten(h, 1); const v = (n % 2 ? 1 : -1) * (0.3 + 0.16 * slump(n, 72)); return { x: x + Math.sin(v) * KANT, y: h + (slump(n, 73) - 0.5) * 0.2, z: z + Math.cos(v) * KANT * 0.99, s: 0.68 + 0.16 * slump(n, 74), vrid: v, luta: -0.07, rull: -v * 0.5, vaken: 0 }; }), droppar = new Klunga(vy, klump(), grepp, 0.045, { skugga: true }), nyss = grepp.map(() => 9), matt = grepp.map((q) => q.s);
  const sken = grepp.map((q) => ljus.ny({ x: q.x, y: q.y, z: q.z + 0.4, r: 1, gloria: 1.15, farg: LJUS.kada, lampa: 2, fri: true }));
  // ---------- Hålet i barken, där trädet andas ----------
  const [hx, hy, hz] = [kanten(6.35, 1)[0] - 0.1, 6.35, kanten(6.35, 1)[2] + KANT * 0.93], hal = new THREE.Mesh(konturform(ihopLys([lys(pa(boll(0.34, '#241c28', 14), 0, 0, 0, [0, 0, 0], [0.9, 1.2, 0.3]), 0), lys(rotform(Array.from({ length: 13 }, (_, i): P3 => [Math.sin((i / 12) * 2 * P) * 0.36, Math.cos((i / 12) * 2 * P) * 0.46, 0.04]), () => 0.1, { n: 24, sidor: 6, fro: 350, mossa: 0.2 }), 0.5)])), tradljus);
  hal.position.set(hx, hy, hz);
  kropp.add(hal);
  // ---------- Hjärtknoppen och repet ----------
  const N = 14, blad = lys(tjocktlov(2.1, '#ffcf7a', 0.3, 0.36, 7).translate(0, 0, 1.05).rotateX(P / 2), 0.95), bp = blad.attributes.position, bc = blad.attributes.color, rosa = new THREE.Color('#ff9f8a'), gul = new THREE.Color('#ffe9a8'), f = new THREE.Color();
  for (let i = 0; i < bp.count; i++) f.lerpColors(gul, rosa, klam(-bp.getY(i) / 2)).toArray(bc.array as Float32Array, i * 3);
  const bladen: Plats[] = Array.from({ length: N }, () => ({ x: HJARTAT.x, y: KNOPP, z: HJARTAT.z, s: 1, vaken: 0, q: new THREE.Quaternion() })), knopp = new Klunga(vy, blad, bladen, 0.035, { skugga: true }), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const karna = ljus.ny({ x: HJARTAT.x, y: HJARTAT.y, z: HJARTAT.z, r: 1, gloria: 3, bak: true, farg: '#ffd98a', lampa: 9, fri: true }), krokljus = ljus.ny({ x: HJARTKROK.x, y: HJARTKROK.y + 0.9, z: HJARTKROK.z, r: 1, gloria: 0.8, farg: LJUS.kada, fri: true });
  const rep = new Strangar(vy, 3, 30, 7, (_k, i, j) => new THREE.Color((i + j) % 4 ? '#c7ab84' : '#a98a63'), { kant: 0.032 });
  let ogla: P3 = [d.ogla.x, 14.2, d.ogla.z], oppen = trad.lyft, drag = 0, stilla = 0;
  vy.grepp.set(d.ogla.id, () => ({ p: ogla, r: 0.09, ut: 0.4 }));
  // ---------- Andetaget och eldflugorna ----------
  andetaget(vy, ljus, trad, sk);
  const M = 14, prickar = Array.from({ length: M }, (_, i) => ljus.ny({ x: 0, y: 0, z: 0, r: 1, gloria: 0.3 + 0.2 * slump(i, 80), farg: i % 3 ? '#c9fff4' : LJUS.eld, fri: true }));
  // ---------- Löven som de seglar ner på ----------
  const loven = [0, 1].map((i) => { const m = new THREE.Mesh(vaken(konturform(lys(tjocktlov(2.7, i ? '#f0b13e' : '#e5c64a', 0.2, 0.36, 7), 0.4)), 1), lysmalat), g = new THREE.Group(); g.add(m, new THREE.Mesh(m.geometry, kontur(0.045))); vy.rot.add(g); return g; });
  const lovvinkel = [P, P], lovstor = [0, 0];
  // ---------- Så här gör man ----------
  const [fx, fz] = d.stam.fot, fotring = vy.ring(0.95, 'klibb', 'hall', fx, 0.05, fz), dragring = vy.ring(0.8, 'klibb', 'hall', d.ogla.sta[0], KLYKAN.y + 0.06, d.ogla.sta[1]), stor = new Handlingsknapp('klibb', 0.8), liten = new Handlingsknapp('skall', 0.7);
  vy.lagg(stor.g, fx, 2.3, fz);
  vy.rot.add(liten.g);

  vy.uppdatera.push((t, dt) => {
    const [h0, h1] = vy.v.hundar, zm = (h0.z + h1.z) / 2, nara = zm < d.glanta + 46, klar = trad.fas === 'klar', vaknar = trad.fas === 'vaknar', e_ = vy.hundpa[sk], k = vy.v.hundar[kl], { lykta } = trad;
    // Kameran flyger ner genom kronan. Just när löven täcker nästan hela bilden sjunker stammen undan, för sedan åker kameran rakt igenom den, och där nere är rötterna kvar.
    const dolt = klar || (vaknar && trad.t > 9.08), sjunker = vaknar ? -24 * Math.min(1, Math.max(0, (trad.t - 8.9) / 0.18)) ** 2 : 0;
    for (const [q, bort] of [[stam, dolt], [rotben, dolt], [lagaben, !dolt]] as const) (q.userData.dolt = bort), bort && (q.visible = false);
    for (const q of [kropp, krona, kronkant, droppar.g, knopp.g, rep.g]) q.visible = nara;
    // Kronan göms av dimman tills man är halvvägs genom labyrinten.
    krona.visible = kronkant.visible = zm < d.glanta + 30;
    if (!nara) { fotring.rita(t, dt, { visa: false, nara: false }); dragring.rita(t, dt, { visa: false, nara: false }); stor.rita(t, dt, false, false); liten.rita(t, dt, false, false); for (const q of [...sken, ...prickar, karna, krokljus]) q.styrka = 0; loven.forEach((q) => (q.visible = false)); return; }
    kropp.visible = !dolt;
    for (const q of [stam, rotben, kropp, knopp.g, rep.g, droppar.g]) q.position.y = sjunker;
    lampa.value.set(lykta.x, lykta.y, lykta.z);
    rost.value = e_.y + 0.5;
    hojt.value += ((trad.hogst < 0 ? -2 : trad.hojden(Math.min(trad.hogst, d.hyllor.length)) + 1.1) - hojt.value) * Math.min(1, dt * 2.5);
    vakt.value = klar ? 99 : vaknar ? 3 + trad.t * 13 : -9;
    // Trädet andas: hela stammen sväller lite.
    const [inn, haller, ut] = T.andas, a = trad.andas, luft = trad.fas !== 'sover' ? 0 : a < inn ? mjuk(a / inn) : a < inn + haller ? 1 : 1 - mjuk((a - inn - haller) / ut), sval = 1 + 0.007 * luft;
    stam.scale.set(sval, 1, sval);
    // Hyllorna faller ut med ett litet studs och hänger annars längs väggen.
    d.hyllor.forEach((q, n) => {
      const hoger = q.x > 0, langd = 2.6 - (Math.abs(q.x) - q.b / 2);
      fart[n] += ((trad.ute[n] - lage[n]) * 210 - fart[n] * 17) * Math.min(dt, 0.03);
      lage[n] += fart[n] * Math.min(dt, 0.03);
      const u = lage[n], star = trad.senast === n && !trad.fangad ? 0.035 : 0;
      o.position.set(d.inne.x + (hoger ? 2.62 : -2.62), q.y, d.inne.z);
      o.rotation.set(0, hoger ? P : 0, -(1 - u) * 1.42 - star + 0.006 * Math.sin(t * 1.3 + n));
      o.scale.set((langd / 2.3) * (0.5 + 0.5 * klam(u, 0, 1.2)), 0.7 + 0.3 * u, 0.55 + 0.45 * klam(u, 0, 1.1));
      o.updateMatrix();
      hyllor.setMatrixAt(n, o.matrix);
    });
    hyllor.instanceMatrix.needsUpdate = true;
    // Greppen lyser en stund, och pulserar lugnt innan de slocknar.
    grepp.forEach((q, n) => {
      const pa_ = trad.fas === 'sover' && klatt.lyst(n), snart = n > klatt.hogst && n > 0 && klatt.lyser < 1.4, fore = q.vaken;
      nyss[n] = pa_ && fore < 0.2 ? 0 : nyss[n] + dt;
      q.vaken += ((pa_ ? (n <= klatt.hogst && n > 0 ? 0.5 : 0.95) * (snart ? 0.62 + 0.3 * Math.sin(t * 11) : 1) : vaknar ? 0.9 : 0) - q.vaken) * Math.min(1, dt * (pa_ ? 14 : 5));
      q.s = matt[n] * (1 + 0.35 * Math.exp(-nyss[n] * 5) * Math.cos(nyss[n] * 18));
      sken[n].styrka = dolt ? 0 : q.vaken * 0.34;
    });
    droppar.rita(zm);
    droppar.g.visible &&= !dolt;
    // Knoppen öppnar sig när lyktan åker upp i den, och slår ut helt när allt vaknar.
    const vill = vaknar || klar ? 1.2 : 0.62 * mjuk(trad.lyft) + (trad.gasp < 1.1 ? 0.22 * Math.sin((trad.gasp / 1.1) * P) : 0);
    oppen += (vill - oppen) * Math.min(1, dt * (vaknar ? 2.6 : 5));
    bladen.forEach((q, i) => { const inre = i % 2, v = (i / N) * 2 * P; q.q!.setFromEuler(e.set(0.12 + inre * 0.05 + oppen * (inre ? 0.72 : 1.05) + 0.02 * Math.sin(t * 1.5 + i), v, 0)); q.s = (inre ? 0.86 : 1) * (0.86 + 0.18 * oppen); q.vaken = klam(0.1 + 0.9 * trad.lyft + (vaknar ? 1 : 0)); });
    knopp.rita(zm);
    knopp.g.visible &&= !dolt;
    karna.styrka = dolt ? 0 : vaknar ? 1.1 + 2.2 * Math.exp(-Math.max(0, trad.t - 0.25) * 2.4) : 0.55 * trad.lyft;
    karna.gloria = vaknar ? 3 + 5 * mjuk(trad.t / 1.2) : 3;
    krokljus.styrka = trad.uppe && !trad.hanger && trad.fas === 'sover' ? 0.7 + 0.25 * Math.sin(t * 3.4) : 0;
    // Repet från kroken upp över grenen och ner till öglan.
    drag += ((trad.drar ? 1 : 0) - drag) * Math.min(1, dt * 9);
    const lyft = mjuk(trad.lyft) * d.lyfter, ky = HJARTKROK.y + 0.84 + lyft, lockar = trad.hanger && !trad.drar ? 0.05 * Math.sin(t * 5) : 0;
    ogla = [d.ogla.x - 0.12 * drag, 14.25 - lyft * 0.62 - 0.1 * drag + lockar, d.ogla.z + 0.3 * drag];
    rep.satt(0, mjukVag([[HJARTKROK.x, ky, HJARTKROK.z], [HJARTKROK.x + 0.02, (ky + 18) / 2, HJARTKROK.z], [HJARTKROK.x + 0.12, 18.12, HJARTKROK.z], [HJARTKROK.x + 0.7, 18.34, HJARTKROK.z - 0.05], [3.7, 18.2, -487.45], [4.2, 17.7, -487.5], [d.ogla.x, 16.4, d.ogla.z], [ogla[0], ogla[1] + 0.3, ogla[2]]], 30), () => 0.055);
    rep.satt(1, Array.from({ length: 30 }, (_, i): P3 => { const v = (i / 29) * 2 * P; return [ogla[0] + Math.sin(v) * 0.24, ogla[1] + Math.cos(v) * 0.3, ogla[2] + 0.04 * Math.sin(v * 2)]; }), () => 0.065);
    rep.satt(2, mjukVag([[HJARTKROK.x, ky + 0.25, HJARTKROK.z], [HJARTKROK.x + 0.05, ky + 0.02, HJARTKROK.z + 0.02], [HJARTKROK.x, ky - 0.1, HJARTKROK.z], [HJARTKROK.x - 0.14, ky - 0.04, HJARTKROK.z], [HJARTKROK.x - 0.18, ky + 0.12, HJARTKROK.z]], 30), (i) => 0.06 - 0.001 * i);
    rep.klart();
    rep.g.visible &&= !dolt;
    // Prickarna: ut genom hålet, eller rakt upp genom stammen när hon täpper till det. Den som ramlar får dem runt sig.
    prickar.forEach((q, i) => {
      const u = (t * (0.7 + 0.25 * slump(i, 81)) + i / M) % 1;
      if (trad.fangad) return void Object.assign(q, { x: e_.x + Math.sin(t * 6 + i * 2.4) * 0.65, y: e_.y + 0.4 + 0.45 * Math.sin(t * 4 + i * 1.7), z: e_.z + Math.cos(t * 6 + i * 2.4) * 0.65, styrka: 0.95 });
      if (trad.fas !== 'sover' || trad.vind <= 0.02) return void (q.styrka *= Math.max(0, 1 - dt * 7));
      const uppat = trad.tackt > 0.5;
      Object.assign(q, uppat ? { x: Math.sin(i * 2.4 + u * 3) * 1.9, y: 3.6 + u * 6.6, z: d.inne.z + Math.cos(i * 1.7) * 0.9 } : { x: hx + 0.25 * Math.sin(i * 2.4) * (1 + 3 * u) - 0.6 * u, y: hy + 0.2 * Math.cos(i * 3.1) * (1 + 2 * u) + 0.7 * u, z: hz + 0.2 + 3.2 * u });
      q.styrka = trad.vind * Math.sin(u * P) * (uppat ? 0.95 : 0.7);
    });
    loven.forEach((q, i) => {
      const h = vy.v.hundar[i];
      const seglar = h.ombord === 'lovet' && vaknar;
      // När de har landat krymper lövet bort under tassarna.
      lovstor[i] += (+seglar - lovstor[i]) * Math.min(1, dt * 13);
      q.visible = lovstor[i] > 0.03;
      q.scale.setScalar(lovstor[i]);
      if (!seglar) return void (lovvinkel[i] = h.vinkel);
      lovvinkel[i] += Math.atan2(Math.sin(h.vinkel - lovvinkel[i]), Math.cos(h.vinkel - lovvinkel[i])) * Math.min(1, dt * 9);
      q.position.set(vy.hundpa[i].x, vy.hundpa[i].y - 0.1, vy.hundpa[i].z);
      q.rotation.set(0.12 * Math.sin(t * 2.3 + i), lovvinkel[i] + P + 0.1 * Math.sin(t * 1.7), 0.16 * Math.sin(t * 2 + i * 2));
    });
    // Ringarna och knapparna.
    const vidFoten = trad.fas === 'sover' && !trad.uppe && !klatt.fas && lykta.lage === 'bars' && zm < d.glanta + 2, vidOglan = trad.hanger && trad.fas === 'sover', nf = Math.hypot(k.x - fx, k.z - fz), no = Math.hypot(k.x - d.ogla.sta[0], k.z - d.ogla.sta[1]);
    fotring.rita(t, dt, { visa: vidFoten, nara: nf < 5, haller: false });
    dragring.rita(t, dt, { visa: vidOglan, nara: no < 4, haller: trad.drar });
    // Hänger hon kvar fast nästa grepp lyser visar knappen vid det att hon ska hålla den inne.
    stilla = trad.fas === 'sover' && klatt.fas === 'sitter' && klatt.pa < klatt.sist && klatt.lyst(klatt.pa + 1) && !klatt.vill ? stilla + dt : 0;
    const vidare = stilla > 0.7, [gx, gy, gz] = d.stam.grepp[Math.min(klatt.sist, klatt.pa + 1)];
    vidOglan ? stor.g.position.set(d.ogla.x + 0.1, 15.3, d.ogla.z + 0.4) : vidare ? stor.g.position.set(gx + 0.2, gy + 1.1, gz + 0.9) : stor.g.position.set(fx, 2.5, fz + 0.2);
    stor.rita(t, dt, (vidFoten && nf < 7) || vidare || (vidOglan && !trad.drar), vidOglan || vidare || nf < 1.2);
    const ropar = trad.fas === 'sover' && ((trad.morkt >= 0 && (trad.inne(e_) || Math.hypot(e_.x - d.x, e_.z - d.inne.z) < 5) && (klatt.fas === 'sitter' || nf < 2.4)) || (trad.senast >= d.hyllor.length && trad.lyft > 0.92));
    liten.g.position.set(e_.x, e_.y + 1.6, e_.z + 0.2);
    liten.rita(t, dt, ropar && !trad.flyger && !trad.fangad, true);
  });
  // Klasarna ritas när kameran står på sin plats: de som är för nära viker undan för den.
  let ritat = 0, syns = 0;
  const bild = new THREE.Frustum(), runt = new THREE.Sphere();
  // De klasar som är i bild ligger först i listan. Resten, som hela kronan när man är nere i gläntan, kastar bara skugga.
  krona.onBeforeShadow = () => void (krona.count = plats.length);
  krona.onAfterShadow = () => void (krona.count = syns);
  return (kam: THREE.Camera) => {
    if (!krona.visible) return;
    kam.updateMatrixWorld();
    bild.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert()));
    let sist = plats.length;
    syns = 0;
    const t = ritat++, { x, y, z } = kam.position;
    plats.forEach((q, n) => {
      const b = 1 + 0.02 * Math.sin(t * 0.02 + n), bort = klam((Math.hypot(q.x - x, q.y - y, q.z - z) - q.s * 1.3) / 5), v = klam((vakt.value - Math.hypot(q.x - HJARTA.x, q.y - HJARTA.y, q.z - HJARTA.z)) / 4), fram = trad.fas === 'klar' && q.z > z - 3 ? 0 : 1;
      o.position.set(q.x, q.y + 0.4 * Math.sin(v * P), q.z);
      o.rotation.set(0.1 * Math.sin(n), n * 1.7, 0.1 * Math.cos(n * 2));
      o.scale.setScalar(q.s * b * bort * fram * (1 + 0.16 * Math.sin(v * P)));
      o.updateMatrix();
      krona.setMatrixAt(o.scale.x > 0 && bild.intersectsSphere(runt.set(o.position, o.scale.x * 1.5)) ? syns++ : --sist, o.matrix);
    });
    krona.count = kronkant.count = syns;
    krona.instanceMatrix.needsUpdate = true;
    krona.castShadow = trad.fas === 'sover' && y < 22 && z < d.glanta + 12;
  };
}
