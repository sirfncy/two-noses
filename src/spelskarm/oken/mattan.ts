import * as THREE from 'three';
import { INST } from '../../installningar';
import { MATTMATT, MATTSITS, STAVEN, VILAR } from '../../regler/oken/mattan';
import { OKEN, PYRAMID } from '../../varldar/oknen';
import { brada, BRUS, cyl, dimma, farga, glsl, ihop, kantad, kontur, malat, pa, ring, sak, slump, utanSkugga } from '../former';
import { Stel } from '../kontor/stel';
import { VEMFARG, Ring } from '../ringar';
import { Visare } from '../pilar';
import { Handlingsknapp } from '../symbol';
import { darr, fjader, klam, knappover, mjuk, mot, Tassplats, type Del, type Scen } from './del';
import { F, STEN, varmt } from './farg';
import { kruka, P, tecken, type G } from './form';
import { GANG, Gangar, krokplats, LUCKA, stallt } from './gangen';
import { Korn, Stralar } from './korn';
import { Mattduk, mattliv, rulla } from './mattduk';
import { gnistor, HAL } from './pyramiden';
import { nyttlage, Ram } from './ram';
import { flytta } from './stilla';
import { LJUS, LJUSHUVUD, lys, sken, tempelpelare } from './tempel';

/**
 * Den flygande mattan i bild: hur den sover, vaknar och skakar av sig dammet, flygturen genom gångarna, upp genom schaktet och i en stor båge över toppen, och hur den till sist lägger sig att vila på taket.
 * Reglerna säger var mattan är längs sin väg, hur långt ut åt sidan, hur mycket den lutar och hur ihopvikt den är. Tyget, hundarnas platser på det och kameran räknas ut härifrån.
 */
const { sin, cos, abs, min, max, sqrt, exp, PI } = Math, HALV = MATTMATT.b / 2, G0 = PYRAMID.golv, V = THREE.Vector3;
/** Den runda stenen framför hålet, med solens tecken. */
const stendorr = (): G => ihop([
  kantad(pa(farga(new THREE.CylinderGeometry(HAL.r + 0.28, HAL.r + 0.28, 0.5, 56).rotateX(P / 2), (x, y) => (Math.hypot(x, y) > 3.0 ? STEN.mork : '#d9a86e')), 0, 0, 0)),
  ...([[2.72, 0.09, F.guld], [1.5, 0.08, F.guld]] as const).map(([r, t, f]) => kantad(pa(ring(r, t, f, P * 2, [6, 56]), 0, 0, 0.26), 0.6)),
  kantad(pa(farga(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 40).rotateX(P / 2), F.guld), 0, 0, 0.28), 0.8), kantad(pa(farga(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 36).rotateX(P / 2), F.guldljus), 0, 0, 0.36), 0.6),
  ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(i % 2 ? 0.16 : 0.2, i % 2 ? 0.62 : 0.9, 4), i % 2 ? F.korall : F.lapis), sin(a) * (i % 2 ? 1.95 : 2.05), cos(a) * (i % 2 ? 1.95 : 2.05), 0.27, [0, 0, -a], [1, 1, 0.3]), 0.6); }),
]);
/** En dörrhalva i blått med en halv sol. Gångjärnet sitter i x = 0 och halvan går åt höger. */
function dorrhalva(sida: 1 | -1): G {
  const b = LUCKA.b - 0.03, h = LUCKA.h - 0.04, d: G[] = [];
  for (let i = 0; i < 5; i++) d.push(kantad(pa(farga(brada(b / 5 - 0.015, h, 0.12, '#fff'), i % 2 ? '#2f56b5' : '#3a66c9'), (i + 0.5) * (b / 5), h / 2, 0), 0.7));
  for (const y of [0.42, h - 0.42]) d.push(kantad(pa(farga(brada(b - 0.06, 0.24, 0.2, '#fff'), F.guld), b / 2, y, 0), 0.7));
  d.push(kantad(pa(farga(brada(0.12, h, 0.2, '#fff'), F.guldmork), 0.08, h / 2, 0), 0.7));
  // Halva solen: hela solen syns när båda halvorna är stängda.
  const skiva = (r: number, z: number, f: string) => farga(new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -r).absarc(0, 0, r, -P / 2, P / 2, true).lineTo(0, -r), { depth: z, bevelEnabled: false, curveSegments: 18 }), f);
  d.push(kantad(pa(skiva(0.98, 0.1, F.korall), b, h / 2, 0.05), 0.7), kantad(pa(skiva(0.78, 0.16, F.guld), b, h / 2, 0.05), 0.7), kantad(pa(skiva(0.46, 0.2, F.guldljus), b, h / 2, 0.05), 0.5));
  const g = ihop(d);
  return sida > 0 ? g : flytta(g, 0, 0, 0, [0, P, 0]);
}
/** Regeln som håller ihop halvorna: den hänger löst i ett blått snöre och hoppar av när någon skäller. */
const regel = (): G => ihop([kantad(pa(farga(brada(1.7, 0.2, 0.16, '#fff'), F.guldljus), 0, 0, 0)), ...[-1, 1].map((s) => kantad(pa(cyl(0.14, 0.14, 0.2, F.guldmork, 10), s * 0.85, 0, 0, [P / 2, 0, 0]), 0.7)), kantad(pa(farga(brada(0.34, 0.3, 0.2, '#fff'), VEMFARG.skall), 0, 0, 0.02), 0.7)]);
/** Pelaren mitt i vägen, med bådas färger på bandet i höjd med mattan. */
const PELARE = 0.32;
const hinderpelare = (): G => ihop([tempelpelare(6.1, 0.29), kantad(pa(farga(new THREE.CylinderGeometry(0.37, 0.37, 0.95, 24), (x) => (x < 0 ? VEMFARG.skall : VEMFARG.klibb)), 0, 2.35, 0), 0.7), ...[1.83, 2.87].map((y) => kantad(pa(farga(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 24), F.guld), 0, y, 0), 0.6))]);
const sockel = (): G => ihop([kantad(pa(cyl(0.3, 0.36, 0.2, STEN.mork, 16), 0, 0.1, 0)), kantad(pa(cyl(0.2, 0.24, 1.3, STEN.mellan, 16), 0, 0.8, 0)), kantad(pa(cyl(0.38, 0.24, 0.2, F.guld, 18), 0, 1.5, 0)), kantad(pa(tecken.vag(F.lapis), 0, 0.85, 0.2, [0, 0, P / 2], [1, 1, 1]), 0.4)]);

/** Sanden som rinner efter dem: den far framåt i strimmor. */
const flodfarg = varmt('okenflod', `
vec3 W=vQ,Nn=normalize(cross(dFdx(W),dFdy(W)));float blank=0.;
float fa=n3(vec3(vF.y*2.2,(vF.x-tid*5.5)*.55,1.)),fb=n3(vec3(vF.y*6.,(vF.x-tid*7.5)*1.3,4.)),fc=n3(vec3(vF.y*13.,(vF.x-tid*8.)*3.1,9.));
vec3 sand=mix(${glsl('#d98f4e')},${glsl('#ffcf83')},smoothstep(.25,.75,fa*.6+fb*.4));sand=mix(sand,${glsl('#fff0bd')},smoothstep(.62,.78,fc*.5+fb*.5)*.7);
sand=mix(sand,${glsl('#fff3c8')},smoothstep(1.3,.1,vF.z)*.6);
diffuseColor.rgb*=sand;glod=sand*.09;`, { huvud: `varying vec3 vF;${LJUSHUVUD}`, uniformer: { sken: sken.ljus }, horn: ['attribute vec3 flod;varying vec3 vF;\n', 'vF=flod;\n'] }, LJUS('vQ'));
/** Långt upp i schaktet syns kvällshimlen som en ljus skiva. Den bleknar när kameran närmar sig den. */
const HIMMELSHAL = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { syns: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float syns;varying vec2 vU;void main(){float r=length(vU)/3.,n=n3(vec3(vU*.7,3.));vec3 c=mix(${glsl('#ffe7a8')},${glsl('#ff9f6b')},smoothstep(-.4,1.1,vU.y*.25+n*.6));gl_FragColor=vec4(c,syns*smoothstep(1.02,.96,r));
#include <colorspace_fragment>
}`,
});

export function mattan({ vy, o, liten, stor }: Scen): Del {
  const M = o.matta, H = vy.v.hundar, D = OKEN.matta, ram = new Ram(M.vag), gang = new Gangar(ram, M), duk = new Mattduk(), upp = M.vag.upp, N = INST.oken.matta;
  duk.g.visible = gang.g.visible = false;
  vy.rot.add(gang.g, duk.g);
  // ---------- Kammaren: dörren och platserna vid tofsarna ----------
  const dorr = sak(stendorr(), 0.05);
  utanSkugga(dorr);
  dorr.position.set(0, HAL.y, PYRAMID.kammare - 0.9);
  vy.rot.add(dorr);
  vy.bitar.push({ g: dorr, z: PYRAMID.kammare - 1, d: 3 });
  const tofsplats = D.tofsar.map(([x, z]) => new V(x, G0 + 0.16, z)), tassar = (['skall', 'klibb'] as const).map((vem, i) => new Tassplats(vy, vem, D.tofsar[i][0], G0, D.tofsar[i][1], 'flera', 0.86, 1.05, N.drag)), knappar = (['skall', 'klibb'] as const).map((vem, i) => knappover(vy, vem, D.tofsar[i][0], G0 + 2.35, D.tofsar[i][1], 0.6));
  const ryck = [9, 9];

  // ---------- Hindren ----------
  const losa: { n: number; hur: 'kruka' | 'v' | 'h' | 'regel' }[] = [], former: G[] = [], pelarplatser: THREE.Matrix4[] = [], sockelplatser: THREE.Matrix4[] = [];
  M.hinder.forEach((h, n) => {
    if (h.typ === 'kruka') (losa.push({ n, hur: 'kruka' }), former.push(kantad(flytta(kruka(0.44, 1.0, F.lapis, F.guldljus, n % 2 ? 'tand' : 'vag'), 0, 0, 0))), sockelplatser.push(stallt(ram, h.s, h.sida, -GANG.golv)));
    else if (h.typ === 'lucka') (losa.push({ n, hur: 'v' }, { n, hur: 'h' }, { n, hur: 'regel' }), former.push(dorrhalva(1), dorrhalva(-1), regel()));
    else pelarplatser.push(stallt(ram, h.s, h.sida, -GANG.golv));
  });
  const stel = new Stel(null, former, 0, 0, 0.045);
  utanSkugga(stel.g);
  const rad = (form: G, platser: THREE.Matrix4[]) => {
    const g = new THREE.Group(), a = new THREE.InstancedMesh(form, malat, platser.length), b = new THREE.InstancedMesh(form, kontur(0.045), platser.length);
    platser.forEach((m, i) => a.setMatrixAt(i, m));
    b.instanceMatrix = a.instanceMatrix;
    a.frustumCulled = b.frustumCulled = false;
    b.userData.kontur = true;
    return utanSkugga(g.add(a, b));
  };
  const fasta = new THREE.Group().add(stel.g, rad(hinderpelare(), pelarplatser), rad(sockel(), sockelplatser));
  vy.rot.add(fasta);

  // ---------- Ringar, knappar och pilar i luften ----------
  const blaring = new Ring(1.02, 'skall', 'klick'), gulring = new Ring(0.55, 'klibb', 'klick'), blaknapp = new Handlingsknapp('skall', 0.5, 60), gulknapp = new Handlingsknapp('klibb', 0.56, 60), upat = [new Visare('skall'), new Visare('klibb')], atsidan = [new Visare('skall'), new Visare('klibb')];
  const luften = new THREE.Group().add(blaring.g, gulring.g, blaknapp.g, gulknapp.g, ...upat.map((q) => q.g), ...atsidan.map((q) => q.g));
  vy.rot.add(luften);
  /** Hindret och kroken som tecknen sitter vid just nu. */
  let blavid = -1, gulvid = -1;
  const krokar = M.vag.hornen.map((_, n) => krokplats(ram, M, n));
  krokar.forEach((p, n) => vy.grepp.set('krok' + n, () => ({ p: [p.x, p.y, p.z], r: 0.055, ut: 0.34, vand: M.vag.hornen[n].hall < 0 })));

  // ---------- Sanden efter dem ----------
  const SJ = 30, SI = 9, flod = new THREE.BufferGeometry(), fp = new Float32Array(SJ * SI * 3), fa = new Float32Array(SJ * SI * 3), fi: number[] = [];
  for (let j = 1; j < SJ; j++) for (let i = 1; i < SI; i++) { const a = j * SI + i; fi.push(a - SI - 1, a - 1, a - SI, a - SI, a - 1, a); }
  flod.setAttribute('position', new THREE.BufferAttribute(fp, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('flod', new THREE.BufferAttribute(fa, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: fp.length }, (_, i) => +(i % 3 === 1)), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(fp.length).fill(1), 3)).setIndex(fi);
  const floden = new THREE.Mesh(flod, flodfarg), stralar = new Stralar(8, 0.62), korn = new Korn(64);
  floden.frustumCulled = false;
  floden.receiveShadow = true;
  floden.visible = false;
  vy.rot.add(floden, stralar.g, korn.g);
  const himmelshal = new THREE.Mesh(new THREE.CircleGeometry(3.02, 40).rotateX(P / 2), HIMMELSHAL);
  himmelshal.position.set(D.upp[1][0], PYRAMID.tak + 0.3, D.upp[1][2]);
  himmelshal.renderOrder = 6;
  vy.rot.add(himmelshal);

  // ---------- Tygets form ----------
  let s = 0, sida = 0, lut = 0, vikt = 0, tiden = 0, skak = 0, svaj = 0, forra = 0, sandfram = -20, flyg = 0, uppat = 0;
  const lage = nyttlage(), mitten = nyttlage(), pelarna = M.hinder.filter((h) => h.typ === 'pelare'), golvet = new V(), luftp = new V(), platser = [MATTSITS.skall, MATTSITS.klibb] as const, hal = (u: number, a: number) => platser.reduce((y, [x, f]) => y - 0.055 * exp(-((u - f) ** 2 + (a - x) ** 2) / 0.1), 0);
  /** Vågorna går bakåt genom tyget, och framkanten böjer sig uppåt. */
  const vag = (u: number, x: number, styrka: number) => { const bak = 0.5 - u / MATTMATT.l; return sin(u * 2.7 + tiden * 10.5 + x * 0.5) * (0.03 + 0.075 * bak) * (0.8 + 0.7 * x * x) * styrka + (u > 1.2 ? (u - 1.2) ** 2 * 0.85 : 0) + (skak ? sin(u * 3.3 + tiden * 17) * 0.3 * skak : 0); };
  /** Tyget i flykten: punkten u meter framför mitten och x av vägen ut åt höger. */
  const flygpunkt = (u: number, x: number, ut: THREE.Vector3) => {
    const si = s + u, q = ram.vid(si, lage), a = x * HALV, inne = si > GANG.mynning && si < upp - 6, B = inne ? gang.bredd(si) - 0.09 : 9, trang = Math.acos(klam((B - abs(sida)) / HALV, 0.36, 1)), v = max(vikt * 1.16, trang);
    let X = a * cos(v), Y = abs(a) * sin(v) + vag(u, x, 1 - 0.6 * vikt) + hal(u, a) + STAVEN(u, vikt);
    [X, Y] = [X * cos(lut) + Y * sin(lut), Y * cos(lut) - X * sin(lut)];
    X += sida + svaj * u;
    // Tyget viker sig runt en pelare i stället för att gå igenom den, och kröker sig uppåt mot väggarna.
    for (const p of pelarna) {
      const d = p.s - si, r = PELARE + 0.12;
      if (abs(d) >= r) continue;
      const kant = sqrt(r * r - d * d), hall = sida + svaj * (p.s - s) >= p.sida ? 1 : -1, over = (p.sida + hall * kant - X) * hall;
      if (over > 0) (X += hall * over * 1.02), (Y += over * 0.55);
    }
    const ute = abs(X) - B;
    if (ute > 0) (X -= Math.sign(X) * ute), (Y += ute * 0.7);
    return ut.copy(q.p).addScaledVector(q.h, X).addScaledVector(q.u, Y);
  };
  // Vilan på taket.
  const slut = ram.vid(M.vag.langd), [vx, vz, vv] = D.vila, vilp = new V(vx, PYRAMID.tak, vz), vilt = new V(sin(vv), 0, cos(vv)), ft = new V(), fh = new V(), UPP = new V(0, 1, 0);
  let punkt: (u: number, x: number, ut: THREE.Vector3) => THREE.Vector3 = flygpunkt;
  const sovande = (u: number, x: number, ut: THREE.Vector3) => { const [f, y] = rulla(M.rull, u, 0.02 + 0.02 * sin(tiden * 1.9)); return ut.set(x * HALV, G0 + y - 0.02 + 0.012 * sin(u * 5 + x * 3), D.plats[2] - f); };
  const vaknar = (u: number, x: number, ut: THREE.Vector3) => { sovande(u, x, golvet); flygpunkt(u, x, luftp); return ut.lerpVectors(golvet, luftp, flyg); };
  const landad = (u: number, x: number, ut: THREE.Vector3) => {
    // Den glider åt sidan, lägger sig ner med en suck och rullar ihop sig till hälften. Den ger sig av i samma ögonblick som hundarna hoppar av, annars skymmer den den som springer till skålen.
    const T = M.tid, a = mjuk(T, 0, 1.5), ner = mjuk(T, 1.7, 2.5), rull = 1 - (1 - VILAR) * mjuk(T, 3.1, 4.6), andas = 0.025 * sin(tiden * 1.7) * mjuk(T, 4.4, 5);
    ft.copy(slut.t).setY(0).normalize().lerp(vilt, a).normalize();
    fh.crossVectors(ft, UPP);
    const [fr, y] = rulla(rull, u, andas), h = (0.32 + 0.22 * sin(a * PI)) * (1 - ner) + vag(u, x, 1) * (1 - ner) + y * ner - 0.02 * ner;
    return ut.copy(slut.p).setY(PYRAMID.tak).lerp(vilp, a).addScaledVector(ft, u + (fr - u) * ner).addScaledVector(fh, x * HALV).addScaledVector(UPP, h);
  };

  // ---------- Kameran ----------
  const oga = new V(), dit = new V(), ku = new V(), kq = new THREE.Quaternion(), km = new THREE.Matrix4(), vanligp = new V(), vanligq = new THREE.Quaternion(), lagen = [nyttlage(), nyttlage(), nyttlage()], RX = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), 0.62), RING = new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), PI / 2);
  let skakning = 0, sedd = 0, hemat = 9;
  const luckor = M.hinder.filter((h) => h.typ === 'lucka').map((h) => h.s);
  const kamera = (kam: THREE.PerspectiveCamera, bild: Parameters<NonNullable<Del['rita']>>[0], t: number, dt: number) => {
    // Kvar i sin egen bana en stund efter landningen, och sedan mjukt över till den vanliga kameran.
    const med = M.lage === 'flyger' ? mjuk(M.tid, 0, 1.5) : M.framme ? 1 - mjuk(M.tid, 0.15, 1.9) : 0;
    if (M.lage === 'flyger') hemat = 0;
    else hemat += dt;
    if (med < 0.001) return;
    const smal = max(1, (1.6 * kam.aspect ** -1)), bak = (8.1 + 0.8 * (smal - 1) * 4), ks = s - bak, [a, b, c] = lagen;
    sedd = mot(sedd, sida, 3.2, dt);
    ram.vid(ks, a);
    ram.vid(s + 3.2, b);
    ram.vid(s - bak * 0.4, c);
    const schakt = mjuk(ks, upp - 9, upp + 1), trangt = 1 - 0.45 * vikt;
    // Öppningen i en lucka är lägre än kameran, så den duckar under karmen.
    const duck = luckor.reduce((q, l) => max(q, mjuk(ks - l, -5, -0.6) * (1 - mjuk(ks - l, 0.6, 5))), 0);
    oga.copy(a.p).addScaledVector(a.u, (2.35 - 0.9 * schakt - 0.95 * duck)).addScaledVector(a.h, sedd * 0.5 * trangt * (1 - schakt));
    dit.copy(b.p).addScaledVector(b.u, 0.35 * (1 - schakt)).addScaledVector(b.h, sedd * 0.75);
    ku.copy(c.u).addScaledVector(c.h, 0.16 * lut);
    // Ut ur toppen: kameran far ut åt sidan och ser hela bågen mot solnedgången.
    const vid = M.framme ? 1 : mjuk(ks, upp + 10.5, upp + 29), mitt = duk.g.visible ? punkt(0, 0, luftp) : slut.p;
    if (vid > 0) {
      oga.lerp(golvet.set(1.2 + mitt.x * 0.16, PYRAMID.tak + 5.6, D.upp[2][2] + 21 * smal), vid);
      dit.lerp(golvet.set(mitt.x * 0.66, PYRAMID.tak + 2.4 + (mitt.y - PYRAMID.tak) * 0.6, mitt.z * 0.5 - 524 * 0.5), vid);
      ku.lerp(UPP, vid);
    }
    skakning *= exp(-dt * 5.5);
    oga.y += sin(t * 41) * 0.09 * skakning;
    oga.x += sin(t * 33 + 1) * 0.06 * skakning;
    km.lookAt(oga, dit, ku.normalize());
    kq.setFromRotationMatrix(km);
    vanligp.copy(kam.position);
    vanligq.copy(kam.quaternion);
    kam.position.lerpVectors(vanligp, oga, med);
    kam.quaternion.slerpQuaternions(vanligq, kq, med);
    kam.fov += (46 - 8 * vid - kam.fov) * med;
    kam.updateProjectionMatrix();
    kam.updateMatrixWorld();
    // Dimman hör till gången, inte till den vanliga kameran.
    const dis = bild.scen.fog as THREE.Fog, n = 15 + 40 * vid, l = 52 + 150 * vid;
    dimma.nara.value = dis.near += (n - dis.near) * med;
    dimma.langt.value = dis.far += (l - dis.far) * med;
  };

  const q0 = new THREE.Quaternion(), A = new V(), B1 = new V(), C1 = new V(), mb = new THREE.Matrix4(), m1 = new THREE.Matrix4(), NOLL = new THREE.Matrix4().makeScale(0, 0, 0), fart = new V();
  const kliv = [0, 1].map(() => ({ pa: 0, p: new V(), ut: new V(), sist: new THREE.Quaternion() }));
  let forratid = 0, gangljus = 0, eldljus = 0;
  return {
    handelse(_v, h) {
      const p = 'x' in h ? (h as { x: number; y: number; z: number }) : { x: 0, y: 0, z: 0 };
      if (h.typ === 'oken:tofs') ryck[h.hund === liten ? 0 : 1] = 0;
      if (h.typ === 'oken:rullar') for (const x of [-1, 0, 1]) vy.puff(x, G0 + 0.3, D.plats[2] + 1.4, '#e9c58d', 5, 2.6);
      if (h.typ === 'oken:vaknar') for (let i = 0; i < 7; i++) vy.puff(-1.2 + i * 0.4, G0 + 0.4 + slump(i) * 0.5, D.plats[2] + 1.6 - i * 0.5, i % 2 ? '#f2d6a2' : '#d9ad74', 5, 4);
      if (h.typ === 'oken:kruka' || (h.typ === 'oken:studs' && h.nr === 5)) for (let i = 0; i < 13; i++) vy.kasta(p.x, p.y, p.z, (slump(i, 1) - 0.5) * 7, 2 + slump(i, 2) * 4, (slump(i, 3) - 0.5) * 7, ['#2f56b5', '#5f8ae0', '#ffc53d', '#ffe58a'][i % 4], 1.1 + slump(i, 4) * 0.8);
      if (h.typ === 'oken:studs') skakning = max(skakning, 0.5 + (h.nr ?? 5) * 0.08), vy.puff(p.x, p.y, p.z, '#f2d6a2', 8, 3.4);
      if (h.typ === 'oken:slungas' || h.typ === 'oken:lyfter' || h.typ === 'oken:ratar') for (let i = 0; i < 9; i++) vy.kasta(p.x, p.y, p.z, (slump(i, 5) - 0.5) * 5, 1 + slump(i, 6) * 3, (slump(i, 7) - 0.5) * 5, i % 2 ? '#ffd46a' : '#fff0b0', 0.8);
    },
    rita(bild, t, dt) {
      const L = (a: number, b: number) => a + (b - a) * vy.andel, nara = M.lage !== 'rullad' || H.some((h) => h.z < -444), flyger = M.lage === 'flyger';
      tiden = t;
      ryck[0] += dt; ryck[1] += dt;
      const sover = M.lage === 'rullad', vid = H.every((h, i) => M.vidTofs(h, i as 0 | 1));
      tassar.forEach((q, n) => { const i = n ? stor : liten, dar = M.vidTofs(H[i], i); q.rita(t, dt, sover && nara, dar, false, M.drag); knappar[n].rita(t, dt, sover && dar, vid); });
      duk.g.visible = nara;
      if (!nara) { gang.g.visible = fasta.visible = luften.visible = floden.visible = stralar.g.visible = korn.g.visible = himmelshal.visible = false; mattliv.value = 0; return; }
      s = L(M.forr.s, M.s); sida = L(M.forr.sida, M.sida); lut = L(M.forr.lut, M.lut); vikt = L(M.forr.vikt, M.vikt);
      const inne = (flyger && s < upp + 34) || M.lage === 'skakar', uppe = flyger && s > upp - 3;
      skak = M.lage === 'skakar' ? sin(PI * klam(M.tid / 1.45)) : 0;
      flyg = M.svavar;
      uppat = mot(uppat, uppe ? 1 : 0, 4, dt);
      svaj = mot(svaj, klam((sida - forra) / max(dt, 0.004) / max(4, M.fart), -0.35, 0.35) * 0.7, 9, dt);
      forra = sida;
      mattliv.value = mot(mattliv.value, sover ? 0.12 * M.drag : M.framme ? 0.45 : 1, 2.5, dt);
      punkt = sover ? sovande : M.lage === 'skakar' ? vaknar : M.framme ? landad : flygpunkt;
      ram.vid(s, mitten);
      if (flyger) fart.copy(mitten.t).multiplyScalar(-1.9);
      else fart.set(0, 0, 0);
      // Tofsarna baktill ligger på golvet där hundarna drar, tills den lyfter.
      const lagda = sover ? tofsplats.map((p, i) => luftp.copy(p).clone().add(new V((i ? 1 : -1) * 0.16 * darr(ryck[i], 18, 6), 0.05 * abs(darr(ryck[i], 18, 6)), 0.34 * max(0, darr(ryck[i], 14, 5))))) : undefined;
      duk.satt(punkt, t, dt, fart, { tofsar: lagda, rullad: sover || (M.framme && M.tid > 3.1) });

      // ---------- Hundarna följer tyget ----------
      for (const i of [0, 1] as const) {
        const h = H[i], f = bild.hundar[i].f, k = kliv[i];
        // När de landar på den och när de hoppar av går det mjukt mellan reglernas plats och platsen på tyget.
        k.p.copy(f.g.position);
        if (h.ombord !== 'matta' || sover) {
          if (k.pa > 0) (k.pa = max(0, k.pa - dt / 0.3)), f.g.position.addScaledVector(k.ut, mjuk(k.pa)), f.g.quaternion.slerp(k.sist, mjuk(k.pa));
          continue;
        }
        k.pa = min(1, k.pa + dt / 0.3);
        const [x, fr] = MATTSITS[vy.v.typer[i].formaga as 'skall' | 'klibb'], xx = (x / HALV) * (1 - vikt * 0.6), hopp = M.hopp[i][0];
        punkt(fr, xx, A);
        B1.copy(punkt(fr + 0.3, xx, B1)).sub(punkt(fr - 0.3, xx, C1)).normalize();
        // Hon som håller i kroken står kvar rakt upp, så att svansen sitter fast i rumpan.
        const haller = !!h.fast;
        C1.copy(mitten.u).addScaledVector(mitten.h, sin(lut) * (haller ? 0.25 : 0.9)).normalize();
        C1.addScaledVector(B1, -C1.dot(B1)).normalize();
        fh.crossVectors(C1, B1);
        q0.setFromRotationMatrix(mb.makeBasis(fh, C1, B1));
        f.g.position.lerp(A.addScaledVector(C1, 0.03 + hopp), mjuk(k.pa));
        f.g.quaternion.slerp(q0, mjuk(k.pa));
        k.ut.copy(f.g.position).sub(k.p);
        k.sist.copy(f.g.quaternion);
        const skrubb = min(1, 0.3 + 0.45 * uppat + (i === stor ? 0.7 * vikt : 0));
        bild.hundar[i].hallning = { ...bild.hundar[i].hallning, luft: hopp > 0.05, vy: hopp > 0.05 ? M.hopp[i][1] : 0, ligger: hopp > 0.05 ? 0 : skrubb, titta: haller ? { sida: -0.7 * (M.vag.hornen[max(0, M.hornet(0))]?.hall ?? 1), upp: 0.25 } : { sida: klam(-lut * 0.8, -0.5, 0.5), upp: 0.05 } };
        // Svansen räknas ut igen, från rumpan på den lutande mattan. Den går rakt upp först, och sedan över ryggen till kroken.
        const lang = bild.hundar[i]['svans'], grepp = haller && vy.grepp.get(h.fast)?.();
        if (lang && grepp) (f.g.updateMatrixWorld(true), lang.rita(f.svans.getWorldPosition(fh), golvet.copy(B1).multiplyScalar(-0.3).add(C1), grepp, t, 0));
        // Öronen fladdrar bakåt i vinden.
        f.oron.forEach(({ m }, k) => { m.rotation.x -= (0.75 + 0.2 * sin(t * 19 + k * 2 + i)) * klam(M.fart / N.fart); });
      }
      // ---------- Det runt omkring ----------
      gang.rita(s, 11, inne);
      fasta.visible = luften.visible = inne;
      stralar.g.visible = korn.g.visible = floden.visible = inne && s < upp + 6;
      himmelshal.visible = flyger && s > upp - 16 && s < upp + 34;
      HIMMELSHAL.uniforms.syns.value = 1 - mjuk(s, upp + 3, upp + 9);
      // Den runda stenen rullar åt sidan när mattan vaknar.
      const x = 7.4 * (sover ? 0 : M.lage === 'skakar' ? mjuk(M.tid, 0.25, 1.55) : 1);
      dorr.position.x = x;
      dorr.rotation.z = -x / (HAL.r + 0.28);
      if (sover || M.framme) dorr.visible &&= sover;
      kamera(bild.kam, bild, t, dt);
      if (!inne) { forratid = gangljus = eldljus = 0; return; }
      forratid += dt;

      // ---------- Hindren ----------
      losa.forEach(({ n, hur }, i) => {
        const h = M.hinder[n], T = M.sonder[n], syns = h.s > s - 14 && h.s < s + 62;
        if (!syns || (hur === 'kruka' && T > 0) || (hur === 'regel' && T > 0.7)) return stel.satt(i, NOLL);
        if (hur === 'kruka') return stel.satt(i, stallt(ram, h.s, h.sida, -0.28, n));
        if (hur === 'regel') { m1.copy(stallt(ram, h.s - 0.24, T * 0.6, LUCKA.h / 2 - GANG.golv - 0.9 - 5.5 * T * T)); return stel.satt(i, m1.multiply(mb.makeRotationZ(0.06 * sin(t * 3 + n) + T * 5))); }
        const v = T ? fjader(klam(T / 0.42), 1.1) * 1.6 : 0.012 * sin(t * 2 + n);
        stel.satt(i, stallt(ram, h.s, hur === 'v' ? -LUCKA.b : LUCKA.b, -GANG.golv, hur === 'v' ? v : -v));
      });
      stel.klart();

      // ---------- Det som visar vad man ska göra ----------
      const kam = bild.kam, blatt = M.hinder.findIndex((h, n) => h.typ !== 'pelare' && !M.sonder[n] && h.s > s + 1.4), b = M.hinder[blatt], kn = M.vag.hornen.findIndex((q, n) => D.krokar.includes(n) && !M.krokad[n] && s < q.fran + 1.4);
      // Tecknen bleknar där de är innan de visar sig vid nästa hinder. De hoppar aldrig dit.
      if (!blaknapp.g.visible && !blaring.g.visible) blavid = blatt;
      if (!gulknapp.g.visible && !gulring.g.visible) gulvid = kn;
      const bv = M.hinder[blavid], sb = blavid === blatt && !!b && flyger && b.s < s + 24;
      if (bv) { blaring.g.position.set(...gang.vid(bv.s - 0.6, bv.sida, bv.typ === 'lucka' ? 0.13 : 0.2)); blaknapp.g.position.set(...gang.vid(bv.s - 0.7, bv.sida, bv.typ === 'lucka' ? 1.7 : 1.45)); }
      blaring.g.quaternion.copy(kam.quaternion).multiply(RING);
      blaring.rita(t, dt, { visa: sb, nara: sb && b.s < s + N.skall });
      blaknapp.g.quaternion.copy(kam.quaternion).multiply(RX);
      blaknapp.rita(t, dt, sb && b.s < s + N.skall + 2, b?.s < s + N.skall);
      const k = krokar[gulvid], sk = kn >= 0 && gulvid === kn && flyger && M.vag.hornen[kn].fran < s + 17, na = sk && M.hornet(N.krok * M.lugnet.marginal) === kn;
      if (k) (gulring.g.position.copy(k), gulknapp.g.position.copy(k).addScaledVector(mitten.u, 0.98));
      gulring.g.quaternion.copy(kam.quaternion).multiply(RING);
      gulring.rita(t, dt, { visa: sk, nara: na });
      gulknapp.g.quaternion.copy(kam.quaternion).multiply(RX);
      gulknapp.rita(t, dt, sk, na);
      // Två pilar visar åt vilket håll man lutar sig förbi pelaren, och uppåt när man ska hoppa ihop.
      const pn = pelarna.find((h) => h.s > s + 1.5), sp = !!pn && flyger && pn.s < s + 21, hall = pn ? -Math.sign(pn.sida) : 1;
      atsidan.forEach((q, i) => {
        if (pn) q.g.position.set(...gang.vid(pn.s - 0.4, pn.sida + hall * (1.35 + i * 1.15), 0.35));
        q.g.quaternion.copy(kam.quaternion).multiply(RX);
        q.rita(t, dt, sp && abs(sida - pn.sida) < N.traff + 0.5, hall > 0 ? -PI / 2 : PI / 2);
      });
      upat.forEach((q, i) => {
        // Bredvid varandra ovanför den lilla, så att ingen av dem skymmer hundarna.
        q.g.position.copy(bild.hundar[liten].f.g.position).addScaledVector(mitten.u, 1.75).addScaledVector(mitten.h, i ? 0.62 : -0.62);
        q.g.quaternion.copy(kam.quaternion).multiply(RX);
        q.rita(t, dt, flyger && vikt > 0.68, 0);
      });

      // ---------- Ljuset, sanden och dammet ----------
      for (const i of [0, 1]) { gnistor[i].hem = i ? hemma[1] : hemma[0]; punkt(1.62, i ? 0.92 : -0.92, hemma[i]).addScaledVector(mitten.u, 0.42); if (flyger) gnistor[i].p.copy(hemma[i]); }
      const [lx, ly, lz] = gang.vid(s + 3.5, 0, 1.2), natt = 1 - mjuk(s, upp + 4, upp + 12);
      // Ljuset i gången tänds mjukt när stenen rullar undan.
      gangljus = mot(gangljus, flyger ? 1.15 : 0.5, 4, dt);
      eldljus = mot(eldljus, 0.8, 4, dt);
      lys(0, lx, ly, lz, gangljus * natt, 15);
      gang.nara.forEach((p, n) => lys(3 + n, p.x, p.y, p.z, eldljus * natt * (0.93 + 0.08 * sin(t * 9 + n * 2))));
      if (!floden.visible) return;
      const mal = flyger ? s + 5 - (M.sand - 4.5) * 0.9 : -17 + 11 * mjuk(M.tid, 0.2, 1.6);
      sandfram = forratid < 0.1 ? mal : mot(sandfram, mal, 5, dt);
      const fram = min(sandfram, upp - 9), bakom = s - 13;
      for (let j = 0; j < SJ; j++) {
        const d = max(0, fram - bakom) * (j / (SJ - 1)) ** 1.6, sj = fram - d, ute = sj < GANG.mynning - 0.2, B = ute ? min(3.1 + (GANG.mynning - sj) * 0.8, 9) : gang.bredd(sj) - 0.05;
        for (let i = 0; i < SI; i++) {
          const x = (2 * i) / (SI - 1) - 1, h = (0.12 + 0.5 * (1 - exp(-d / 1.1)) + 0.4 * x * x * (1 - exp(-d / 2))) * (0.85 + 0.2 * sin(sj * 1.9 - t * 7 + x * 3)) * (d < 0.02 ? 0 : 1), o3 = (j * SI + i) * 3, [px, py, pz] = gang.vid(sj, x * B, -GANG.golv + h);
          fp[o3] = px; fp[o3 + 1] = ute ? G0 + h : py; fp[o3 + 2] = pz + sin(x * 9 + t * 3) * 0.1;
          fa[o3] = sj; fa[o3 + 1] = x * B; fa[o3 + 2] = d;
        }
      }
      flod.attributes.position.needsUpdate = flod.attributes.flod.needsUpdate = true;
      flod.computeVertexNormals();
      for (let i = 0; i < 8; i++) {
        // Strålar av sand ur springorna i valvet. De tar turer längs vägen.
        const n = Math.ceil((s - 9) / 6.4) + i, sn = n * 6.4 + slump(n, 3) * 3, aktiv = n > 2 && slump(n, 8) > 0.35 && sn < upp - 8 && gang.matt.jamn(sn, 0.4), xs = (slump(n, 1) > 0.5 ? 1 : -1) * (gang.bredd(sn) - 0.75), [px, py, pz] = gang.vid(sn, xs, 0);
        stralar.satt(i, px, py + 3.4, py - GANG.golv - 0.1, pz, 0.2 + slump(n, 5) * 0.16, aktiv ? mjuk(s + 30 - sn, 0, 5) : 0, 0.75);
      }
      for (let i = 0; i < 64; i++) {
        const n = Math.ceil((s - 9 - i * 0.62) / 39.68), sn = n * 39.68 + i * 0.62, x1 = (slump(i, n) - 0.5) * 2 * (gang.bredd(sn) - 0.4), y1 = -1.3 + slump(i, n + 3) * 4.4;
        const [px, py, pz] = gang.vid(sn, x1, y1);
        korn.satt(i, px, py, pz, 0.035 + 0.04 * slump(i, 9), '#ffdf94', 0.8 * mjuk(s + 30 - sn, 0, 6) * (0.6 + 0.4 * sin(t * 3 + i)));
      }
      korn.klart();
    },
  };
}
const hemma = [new THREE.Vector3(), new THREE.Vector3()];
