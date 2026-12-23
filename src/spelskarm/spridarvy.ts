import * as THREE from 'three';
import { KLAMMAN, slangen, SLANG, SPRIDAREN, spridare, VID_TASSEN } from '../regler/spridaren';
import { boll, BRUS, cyl, dimma, farga, ihop, lada, pa, ring, sak, slump, svarv, utanSkugga } from './former';
import { ljud } from './ljud';
import { Ring, VEMFARG } from './ringar';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';
import { platta } from './vattning';

/**
 * Vattenspridaren i Trädgården: solfjädern av vatten, slangen som går från kranen och runt till spridaren, plattan som klämmer åt den och ratten som den lilla springer på.
 * Allt som rör sig läses ur reglerna i `spridaren.ts`.
 */
const P = Math.PI, { kran: K, tass: T } = SPRIDAREN, ROD = '#d9533f', LJUS = '#f6ead2', KOPPAR = '#c98552', MORK = '#9c5f3a';
/** Vattnet lämnar röret så här högt över marken. */
const TOPP = 0.5;
const mot = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);
const klam = (x: number) => Math.max(0, Math.min(1, x));

/** Strålarna, från vänster till höger: hur långt var och en når och hur hög bågen är. */
const STRALAR = 15, langd = (u: number) => (u - 0.5) * 2 * 13.4, hojd = (u: number) => 4.1 - Math.abs(u - 0.5) ** 1.5 * 5.6;
/** Var vattnet i en stråle är. u är strålen, 0–1, q hur långt det har kommit, 0–1, och s hur hårt det sprutar. */
function strale(u: number, q: number, s: number, ut: THREE.Vector3) {
  const l = langd(u) * (0.12 + 0.88 * s) + (u - 0.5) * 1.3 * (1 - q), h = hojd(u) * s * s + 0.12;
  return ut.set(l * q + (u - 0.5) * 1.3 * (1 - q) * (1 - s), TOPP * (1 - q) + h * 4 * q * (1 - q), 0);
}

/** Slöjan av fint vatten mellan strålarna, med en svag regnbåge i. */
function slojan() {
  const N = 40, M = 14, lage: number[] = [], vid: number[] = [], index: number[] = [], p = new THREE.Vector3();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    strale(i / N, j / M, 1, p);
    lage.push(p.x, p.y, 0);
    vid.push(i / N, j / M);
    if (i < N && j < M) { const a = i * (M + 1) + j, b = a + M + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(vid, 2)).setIndex(index);
  const u = { tid: { value: 0 }, styrka: { value: 1 }, dn: dimma.nara, dl: dimma.langt };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'varying vec2 vU,vP;varying float vD;void main(){vU=uv;vP=position.xy;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,styrka,dn,dl;varying vec2 vU,vP;varying float vD;
void main(){
  // Strimmor som följer med vattnet ut.
  float s=n3(vec3(vU.x*46.,vU.y*5.-tid*5.5,1.)),t=n3(vec3(vU.x*17.,vU.y*3.-tid*4.,7.));
  float a=smoothstep(.42,.8,s)*.5+smoothstep(.5,.8,t)*.26+.07;
  // Tunnast mitt i bågen, tätast där det lämnar röret och där det faller ner.
  a*=.55+.45*smoothstep(.0,.5,abs(vU.y-.5)*2.);
  vec3 f=mix(vec3(.72,.92,1.),vec3(1.),smoothstep(.45,.75,s));
  // Regnbågen står still i vattnet.
  float r=(length(vP-vec2(1.5,-3.2))-5.1)/1.15,b=smoothstep(0.,.18,r)*(1.-smoothstep(.82,1.,r));
  vec3 farg=clamp(vec3(abs(r*5.-3.2)-.9,1.8-abs(r*5.-2.4),1.9-abs(r*5.-.9)),0.,1.);
  f=mix(f,mix(farg,vec3(1.),.25),b*.62);
  a=max(a*(1.+b*.5),b*.3);
  // Det löses upp i stänk innan det når marken.
  a*=(1.-smoothstep(.8,.98,vU.y+(s-.5)*.12))*styrka*(1.-smoothstep(dn,dl,vD));
  if(a<.01)discard;
  gl_FragColor=vec4(f,min(a,.8));
  #include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 3;
  return { m, u };
}
/** Den blöta marken under vattnet: mörkare gräs och små pölar som ringar sig. Den torkar långsamt när kranen är stängd. */
function blott() {
  const u = { tid: { value: 0 }, vat: { value: 1 }, sprut: { value: 1 }, dn: dimma.nara, dl: dimma.langt };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 4.6).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,vat,sprut,dn,dl;varying vec2 vP;varying float vD;
void main(){
  float n=n3(vec3(vP*.7,3.)),m=n3(vec3(vP*2.1,9.)),kant=1.-smoothstep(.7,2.,abs(vP.y)+(n-.5)*1.7);
  float a=kant*.46,pol=smoothstep(.56,.6,n*.7+m*.3)*smoothstep(.35,.8,kant);
  vec3 f=vec3(.07,.24,.13);
  // Pölarna speglar himlen, och dropparna ger ringar i dem.
  vec2 c=floor(vP*1.3)+.5,o=vec2(h3(vec3(c,1.)),h3(vec3(c,2.)))-.5;
  float tur=fract(tid*1.1+h3(vec3(c,5.))),d=length(vP*1.3-c-o*.5),r=(1.-smoothstep(.0,.05,abs(d-tur*.5)))*(1.-tur)*sprut;
  f=mix(f,mix(vec3(.3,.66,.82),vec3(.62,.88,.96),m),pol);
  a=mix(a,.62,pol);
  f=mix(f,vec3(1.),r*pol);
  a*=smoothstep(0.,.8,vat+(kant-1.)*.5)*(1.-smoothstep(dn,dl,vD));
  if(a<.01)discard;
  gl_FragColor=vec4(f,a);
  #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 1;
  return { m, u };
}

/** Ratten sedd uppifrån: en tjock krans att springa på, fem ekrar och en spindel i mitten. Prickarna är i den lillas färg. */
const ratten = () => ihop([
  svarv([[K.r * 0.7, 0], [K.r, 0.02], [K.r * 1.05, 0.09], [K.r, 0.16], [K.r * 0.72, 0.16], [K.r * 0.66, 0.08], [K.r * 0.7, 0]], ROD, 36),
  ...Array.from({ length: 5 }, (_, i) => pa(lada(K.r * 0.78, 0.09, 0.17, ROD, 0.03).translate(K.r * 0.4, 0.08, 0), 0, 0, 0, [0, (i / 5) * P * 2, 0])),
  cyl(0.2, 0.24, 0.16, MORK, 16).translate(0, 0.09, 0), pa(boll(0.13, '#ffd257', 12), 0, 0.17, 0, [0, 0, 0], [1, 0.7, 1]),
  ...Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) / 10) * P * 2; return pa(boll(0.055, LJUS, 8), Math.cos(a) * K.r * 0.86, 0.16, Math.sin(a) * K.r * 0.86, [0, 0, 0], [1, 0.4, 1]); }),
]);

export function spridaren(vy: Varldsvy) {
  const q = spridare(vy.v);
  // ---------- Slangen ----------
  const N = 84, S = 12, rod = new THREE.Color(ROD), ljus = new THREE.Color(LJUS), slang = new Slang(N, S, (_i, j) => (j % 6 < 1.5 ? rod : ljus), 0.032);
  const mitt = Array.from({ length: N }, (_, i) => { const [x, z] = slangen(i / (N - 1)); return new THREE.Vector3(x, 0, z); }), KL = VID_TASSEN;
  // Den ligger på marken, men går upp i kranen i ena änden och i spridaren i den andra.
  const upp = (s: number) => 0.2 * klam(1 - s / 0.05) + 0.16 * klam(1 - (1 - s) / 0.035);
  const sg = vy.lagg(utanSkugga(slang.g), 0, 0, 0);
  Object.assign(vy.bitar.at(-1)!, { z: SPRIDAREN.z, d: 14 });
  let klump = 2;

  // ---------- Plattan över slangen ----------
  const skiva = vy.lagg(platta(KLAMMAN.r, 'klibb'), T.x, 0, T.z), TJOCK = 0.5;
  skiva.scale.y = TJOCK;

  // ---------- Kranen med ratten ----------
  const flytta = (g: THREE.BufferGeometry, p: { x: number; z: number }) => g.translate(p.x, 0, p.z - SPRIDAREN.z);
  vy.lagg(utanSkugga(sak(ihop([flytta(ihop([
    svarv([[0, -0.1], [0.62, -0.1], [0.66, 0.04], [0.5, 0.12], [0.42, 0.26], [0.3, 0.34], [0, 0.36]], KOPPAR, 28),
    // Pipen som slangen sitter på, med en slangklämma.
    pa(cyl(0.2, 0.2, 0.62, KOPPAR, 16), 0.5, 0.2, -0.05, [0, 0, P / 2]), pa(ring(0.2, 0.05, '#ffd257'), 0.72, 0.2, -0.05, [0, P / 2, 0]),
    // Bandet med prickar i den lillas färg säger vems den är.
    pa(cyl(0.45, 0.52, 0.11, VEMFARG.skall, 26), 0, 0.17, 0), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * P * 2; return pa(boll(0.035, LJUS, 7), Math.cos(a) * 0.495, 0.17, Math.sin(a) * 0.495); }),
  ]), K), flytta(ihop([
    // Spridaren: två medar, två gavlar och röret med hålen emellan.
    ...[-1, 1].flatMap((s) => [pa(lada(0.16, 0.12, 1, '#5f8f6d', 0.05), s * 0.78, 0.05, 0), pa(cyl(0.09, 0.15, 0.4, '#5f8f6d', 12), s * 0.78, 0.24, 0), pa(boll(0.14, '#ffd257', 12), s * 0.8, 0.45, 0)]),
    pa(cyl(0.06, 0.06, 1.5, '#4c7558', 8), 0, 0.1, 0.36, [0, 0, P / 2]), pa(cyl(0.12, 0.12, 0.34, KOPPAR, 12), 0, 0.18, 0.42, [P / 2, 0, 0]),
    pa(cyl(0.12, 0.12, 1.44, LJUS, 14), 0, 0.42, 0, [0, 0, P / 2]), ...Array.from({ length: 9 }, (_, i) => pa(boll(0.036, '#3d7ea8', 6), (i - 4) * 0.15, 0.535, 0)),
  ]), SPRIDAREN)]))), 0, 0, SPRIDAREN.z);
  vy.bitar.at(-1)!.d = 12;
  const ratt = vy.lagg(utanSkugga(sak(ratten(), 0.032)), K.x, K.hojd - 0.16, K.z);
  const ringen = new Ring(1.45, 'skall', 'klick');
  vy.lagg(ringen.g, K.x, 0.05, K.z);

  // ---------- Vattnet ----------
  const sloja = slojan(), blot = blott(), fram = new THREE.Group();
  fram.add(sloja.m);
  vy.lagg(fram, SPRIDAREN.x, 0, SPRIDAREN.z);
  vy.bitar.at(-1)!.d = 12;
  vy.lagg(blot.m, SPRIDAREN.x, 0.035, SPRIDAREN.z);
  const PER = 13, D = STRALAR * PER, droppar = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(0.075, 6, 5), '#ffffff'), new THREE.MeshBasicMaterial({ color: '#fff' }), D);
  for (let i = 0; i < D; i++) droppar.setColorAt(i, new THREE.Color(['#bfeaff', '#eefbff', '#93d8f7'][i % 3]));
  droppar.frustumCulled = false;
  fram.add(droppar);

  const o = new THREE.Object3D(), har = new THREE.Vector3(), sedan = new THREE.Vector3(), m = new THREE.Matrix4();
  let s = q.sprut, vat = q.klar ? 0 : 1, stank = 0, sista = q.klam, tryck = 0;
  if (q.klar) blot.m.visible = false;
  vy.uppdatera.push((t, dt) => {
    s = mot(s, q.sprut, dt * 14);
    vat = Math.max(0, Math.min(1, vat + (q.sprut > 0.3 ? dt * 1.5 : -dt / (q.klar ? 9 : 24))));
    if (!sg.visible) return;
    // Klumpen av vatten som far fram genom slangen när den stora kliver av.
    if (sista >= 1 && q.klam < 1 && !q.klar && q.bula > 0.1) (klump = VID_TASSEN), (tryck = q.bula);
    sista = q.klam;
    klump += dt / 0.7;
    tryck = Math.max(0, tryck - dt * 0.45);
    const rinner = q.sprut > 0.5 ? 1 : 0, bula = q.bula * (1 + 0.1 * Math.sin(t * 11));
    slang.satt(mitt.map((p, i) => {
      const f = i / (N - 1), r = SLANG.r + (f < KL ? 0.2 * bula * Math.exp(-(((f - KL + 0.085) / 0.045) ** 2)) : 0), klamd = Math.exp(-(((f - KL) / 0.022) ** 2)) * q.klam;
      p.y = SLANG.y + (r - SLANG.r) * 0.8 - klamd * 0.02 + upp(f);
      return p;
    }), (i) => {
      const f = i / (N - 1), bak = q.bula * 0.25 * klam((KL - f) * 30);
      return (SLANG.r * (1 + bak + 0.05 * rinner * Math.sin(f * 60 - t * 13)) + 0.2 * bula * Math.exp(-(((f - KL + 0.085) / 0.045) ** 2)) + 0.13 * Math.exp(-(((f - klump) / 0.04) ** 2))) * (1 - 0.5 * q.klam * Math.exp(-(((f - KL) / 0.022) ** 2)));
    });
    skiva.position.y = q.plattan - 0.16 * TJOCK;
    skiva.rotation.z = q.bula * 0.05 * Math.sin(t * 13);

    ratt.rotation.y = -q.varv * P * 2;
    ratt.position.y = mot(ratt.position.y, K.hojd - 0.16 - (q.klar ? 0.05 : 0), dt * 6);
    const nara = vy.lockar(K.x, K.z, K.r + 1.7, (k) => k.storlek === 'liten');
    ringen.rita(t, dt, { visa: !q.klar && q.pa === null, nara });
    ratt.rotation.z = nara && !q.klar && q.pa === null ? Math.sin(t * 9) * 0.03 : 0;

    // Vattnet gungar sakta fram och tillbaka.
    const gung = Math.sin(t * 1.5) * 0.09 * s;
    fram.rotation.x = gung;
    fram.position.y = TOPP * (1 - Math.cos(gung));
    sloja.m.visible = droppar.visible = s > 0.02;
    blot.m.visible = vat > 0.01;
    Object.assign(blot.u.tid, { value: t }), (blot.u.vat.value = vat), (blot.u.sprut.value = s);
    if (s <= 0.02) return;
    const hart = s * (1 + tryck * 0.35);
    sloja.u.tid.value = t;
    sloja.u.styrka.value = Math.min(1, s * 1.1);
    sloja.m.scale.set(0.12 + 0.88 * s, Math.max(0.05, hart * hart), 1);
    for (let i = 0; i < D; i++) {
      const u = ((i % STRALAR) + 0.5) / STRALAR, f = (t * 0.95 + Math.floor(i / STRALAR) / PER + slump(i % STRALAR, 3)) % 1, k = (0.7 + slump(i, 2) * 0.7) * (0.8 + f * 0.5);
      o.position.copy(strale(u, f, hart, har));
      o.position.z = (slump(i, 5) - 0.5) * 0.5 * f;
      o.lookAt(strale(u, f + 0.03, hart, sedan).setZ(o.position.z).applyMatrix4(fram.matrixWorld));
      o.scale.set(k, k, k * 2.3);
      o.updateMatrix();
      droppar.setMatrixAt(i, m.copy(o.matrix));
    }
    droppar.instanceMatrix.needsUpdate = true;
    // Det stänker där vattnet landar.
    if (s > 0.6 && (stank -= dt) < 0) {
      stank = 0.07;
      const n = Math.floor(t * 40), u = slump(n, 1);
      vy.puff(SPRIDAREN.x + langd(u) * s, 0.1, SPRIDAREN.z + (slump(n, 2) - 0.5) * 0.9, '#e4f9fd', 1, 1.9);
    }
    const nr = Math.min(...vy.v.hundar.map((h) => Math.abs(h.z - SPRIDAREN.z)));
    if (nr < 16) ljud.fors(s * klam(1 - (nr - 3) / 13) * 0.55);
  });
  // En blöt hund ruskar på sig så att det stänker.
  let droppe = 0;
  vy.uppdatera.push((t, dt) => {
    if ((droppe -= dt) > 0) return;
    droppe = 0.045;
    vy.v.hundar.forEach((h, i) => {
      if (!(q.blot[i] > 0) || Math.abs(h.z - SPRIDAREN.z) > 9) return;
      const a = slump(Math.floor(t * 50), i) * 7;
      vy.kasta(h.x + Math.cos(a) * 0.3, h.y + 0.55, h.z + Math.sin(a) * 0.3, Math.cos(a) * 3.2, 2.2 + slump(i, Math.floor(t * 50)) * 1.6, Math.sin(a) * 3.2, i ? '#e4f9fd' : '#bfeaff', 0.8);
    });
  });
}
