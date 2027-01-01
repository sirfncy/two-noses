import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { BRUS, farga, glsl, ihop, kantad, pa, ror, slump, tiden, utanSkugga } from '../former';
import { Samling } from '../kontor/samling';
import { Stilla } from '../oken/stilla';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { flod, stelnat, VULKAN, vulkansten } from './farg';
import { skalv } from './jaktvy';
import { LAVAYTA } from './mark';
import { mossten, P, type G } from './vaxter';

const N = INST.dino.fors, ROR = 6.1;
/** En sexkantig pelare av svalnad lava, som orgelpipor. Runt hörnen är den mörk, och nere vid lavan lyser den av sig själv i sitt material. */
const pipa = (x: number, z: number, r: number, h: number, n: number): G => kantad(pa(farga(new THREE.CylinderGeometry(r * 0.96, r, h, 6, 1).toNonIndexed(), (_x, y) => (y > h / 2 - 0.02 ? (n % 3 ? '#a08a98' : '#8d7585') : n % 2 ? VULKAN.mellan : '#5a465e')), x, h / 2 - 1.4, z, [0, 0.3 + n, 0]), 0.8);
/** En klunga pipor tätt ihop, högst i mitten. */
export const pipor = (r: number, h: number, fro: number, antal = 7): G => ihop(Array.from({ length: antal }, (_, i) => {
  const a = i ? ((i - 1) / (antal - 1)) * P * 2 + fro : 0, l = i ? r * 0.62 : 0;
  return pipa(Math.sin(a) * l, Math.cos(a) * l, r * (i ? 0.4 : 0.5), 1.4 + h * (i ? 0.45 + slump(i, fro) * 0.45 : 1), i + fro * 3);
}));
/** Den långa ihåliga stammen som är full av vatten. Den hänger tvärs över forsen i två lianer. */
const rannan = (l: number): { ho: G; vatten: G } => {
  const R = 0.95, bark = (x: number, y: number, z: number) => (brus(x * 0.7, y * 3, z * 3) > 0.56 ? '#7fae4b' : brus(x * 1.6, y * 5, z * 5) > 0.55 ? '#a87450' : '#8a5a40');
  const skal = (r: number, inat: boolean): G => {
    const rader = 12, steg = 12, p: number[] = [], i: number[] = [];
    for (let a = 0; a <= rader; a++) for (let b = 0; b <= steg; b++) { const v = P + (a / rader) * P; p.push((b / steg - 0.5) * l, Math.sin(v) * r, Math.cos(v) * r); if (a < rader && b < steg) { const q = a * (steg + 1) + b; i.push(...(!inat ? [q, q + 1, q + steg + 1, q + 1, q + steg + 2, q + steg + 1] : [q, q + steg + 1, q + 1, q + 1, q + steg + 1, q + steg + 2])); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const lapp = (z: number): G => pa(farga(new THREE.BoxGeometry(l, 0.1, 0.2), '#d9a878'), 0, 0.02, z);
  const gavel = (x: number): G => pa(farga(new THREE.CylinderGeometry(R, R, 0.16, 18, 1, false, -P / 2, P).rotateX(P / 2).rotateY(P / 2), (_x, y, z) => (Math.hypot(y, z) > R * 0.8 ? '#8a5a40' : Math.sin(Math.hypot(y, z) * 20) > 0 ? '#e0b184' : '#c99466')), x, 0, 0);
  return {
    ho: ihop([kantad(farga(skal(R, false), bark)), kantad(farga(skal(R * 0.8, true), '#6b4636'), 0), kantad(lapp(R * 0.9), 0.5), kantad(lapp(-R * 0.9), 0.5), kantad(gavel(l / 2)), kantad(gavel(-l / 2)),
      ...[-1, 1].map((s) => kantad(farga(pa(new THREE.TorusGeometry(R + 0.09, 0.12, 6, 18), s * l * 0.36, 0, 0, [0, P / 2, 0]), '#6fa84a'), 0.5))]),
    vatten: pa(farga(new THREE.PlaneGeometry(l - 0.3, R * 1.56, 16, 2).rotateX(-P / 2), (x, _y, z) => (Math.sin(x * 1.7 + Math.sin(z * 3) * 2) > 0.82 ? '#e6fbff' : '#4cc3ee')), 0, -0.12, 0),
  };
};
/** Vattnet som faller: en ridå med ljusa strimmor. Den fylls uppifrån och tunnas ut uppifrån. */
const rida = () => {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, fall: { value: 0 }, slut: { value: 0 }, genom: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*1.3)*.12;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: BRUS + `uniform float tid,fall,slut,genom;varying vec2 vU;void main(){float y=1.-vU.y,s=n3(vec3(vU.x*34.,y*2.2-tid*5.,1.)),f=n3(vec3(vU.x*90.,y*5.-tid*9.,5.)),kant=n3(vec3(vU.x*22.,3.,tid*2.))*.16;
if(y>fall+kant-.08||y<slut-kant)discard;
vec3 c=mix(${glsl('#3fb4e6')},${glsl('#dff8ff')},smoothstep(.42,.7,s*.7+f*.4));c=mix(c,vec3(1.),smoothstep(.12,.0,abs(y-fall-kant+.1))*.8);
gl_FragColor=vec4(c,(.62+.3*s)*(1.-genom*(.92-.34*smoothstep(.55,.75,s)))*smoothstep(.0,.03,vU.x)*smoothstep(1.,.97,vU.x));
#include <colorspace_fragment>
}` });
  return m;
};
/** Glöden i stenen: sprickor som lyser mer ju varmare den är, och en kant som brinner. */
const glod = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { tid: tiden, varme: { value: 0 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: BRUS + `uniform float tid,varme;varying vec2 vP;void main(){
float r=length(vP),a=n3(vec3(vP*.9,2.)),b=n3(vec3(vP*2.6,6.)),sp=abs(a-.5)*2.+abs(b-.5)*.5,puls=.86+.14*sin(tid*3.+a*8.);
float in_=smoothstep(1.02,.35,varme),brett=mix(.03,.34,varme*varme),sprick=(1.-smoothstep(brett*.4,brett,sp))*smoothstep(in_*.9,in_*.9+.25,r+.18*b);
float kant=smoothstep(1.-.34*varme-.05,1.,r+(b-.5)*.12);
float g=max(sprick,kant)*smoothstep(.02,.3,varme);
vec3 c=mix(${glsl('#ff5a22')},${glsl('#ffd65a')},smoothstep(.35,.95,g*puls*(.55+varme*.6)));
gl_FragColor=vec4(c*puls+vec3(.12,.03,0.)*varme,g*(.55+.45*varme));
#include <colorspace_fragment>
}` });
/** Vågen av lava: en rygg tvärs över forsen, ljusast i toppen. */
const vagen = (b: number): G => {
  const nx = 48, nz = 10, p: number[] = [], f: number[] = [], i: number[] = [], c = new THREE.Color();
  for (let x = 0; x <= nx; x++) for (let z = 0; z <= nz; z++) {
    const u = (x / nx - 0.5) * 2, v = z / nz, h = Math.sin(v * P) ** 1.4 * (0.82 + 0.3 * brus(x * 0.45, 2, 5)) * (1 - u ** 8);
    p.push(u * b, h * 1.12, (0.5 - v) * 2.3 + Math.sin(x * 0.5) * 0.14);
    c.set('#ef4a22').lerp(new THREE.Color('#ff9a2e'), klam(h * 1.7)).lerp(new THREE.Color('#fff0a0'), klam((h - 0.72) * 4));
    f.push(c.r, c.g, c.b);
    if (x < nx && z < nz) { const q = x * (nz + 1) + z; i.push(q, q + nz + 1, q + 1, q + 1, q + nz + 1, q + nz + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
  g.setIndex(i);
  return g;
};

/** Lavaforsen: flotten av sten som glöder och krymper, pelarna, vågorna, klumparna från vulkanen och stammarna med vatten. */
export function forsen(s: Scen): Del {
  const { vy, d, liten, stor } = s, { fors: F } = d, D = F.d, H = vy.v.hundar, R0 = N.r[0], sam = new Samling(0.05);
  // ---------- Det som står still ----------
  const sten = new Stilla(vulkansten);
  D.hinder.forEach((q, k) => { if (q.typ === 'pelare') q.x.forEach((x, n) => sten.lagg(pipor(N.pelare, 3.1 + slump(k, n) * 0.9, k * 3 + n), x, LAVAYTA, F.zVid(k))); });
  // Väggarna på sidorna: pipor i trappor, högre utåt. De börjar en bit från stranden och slutar före vulkanen.
  for (let z = D.z0 - 7, k = 0; z > D.z1 + 3; z -= 5.2, k++) for (const sida of [-1, 1]) {
    const r = (n: number) => slump(k * 2 + +(sida > 0), n + 60);
    if (r(1) > 0.2) sten.lagg(pipor(1.7 + r(2) * 0.8, 1 + r(3) * 1.6, k * 7 + sida, 6), sida * (12.8 + r(4) * 1.6), LAVAYTA, z + r(5) * 2);
    sten.lagg(pipor(2.6 + r(6), 3.4 + r(7) * 3.4, k * 5 + sida + 40, 6), sida * (17.4 + r(8) * 2.4), LAVAYTA, z + r(9) * 3);
  }
  sten.bygg(vy);
  // ---------- Flotten ----------
  const basalt = (x: number, y: number, z: number) => { const r = Math.hypot(x, z); return y < -0.08 ? VULKAN.mork : r > R0 * 0.94 ? '#8a7682' : '#5b4a60'; };
  // Ovansidan är lagd av sexkantiga pipor som har gått av på samma höjd, med mörka fogar.
  const brickor: G[] = [], S = 0.62;
  for (let q = -4; q <= 4; q++) for (let k = -4; k <= 4; k++) {
    const x = S * 1.74 * (q + k / 2), z = S * 1.51 * k, ut = Math.hypot(x, z), f = slump(q + 9, k + 9);
    if (ut < R0 - 0.5) brickor.push(kantad(pa(farga(new THREE.CircleGeometry(S * 0.94, 6).rotateX(-P / 2).toNonIndexed(), f > 0.7 ? '#b39ea8' : f > 0.35 ? '#96838f' : '#83707e'), x, 0.012, z, [0, P / 6, 0]), 0));
  }
  const flotte = new THREE.Group(), platta = sam.sak([kantad(farga(new THREE.CylinderGeometry(R0, R0 * 0.84, 0.7, 40, 1).translate(0, -0.35, 0).toNonIndexed(), basalt)), ...brickor]), glodm = glod();
  const g1 = new THREE.CircleGeometry(1, 48).rotateX(-P / 2), glodyta_ = new THREE.Mesh(g1, glodm);
  glodyta_.position.y = 0.03;
  glodyta_.scale.set(R0, 1, R0);
  // I formen är radien 1, så att skuggaren kan räkna från kanten.
  const skiva = new THREE.Group();
  skiva.add(platta, glodyta_);
  flotte.add(skiva);
  vy.rot.add(flotte);
  // Bitarna när den spricker.
  const bitar = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * P * 2, q = sam.sak(kantad(farga(new THREE.CylinderGeometry(0.95, 0.8, 0.55, 5, 1).toNonIndexed(), (x, y, z) => (y > 0.2 ? '#8d7585' : Math.abs(x) + Math.abs(z) > 0.8 ? '#ff8a3a' : VULKAN.mork)))); q.position.set(Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9); q.visible = false; vy.rot.add(q); return q; });
  const klumpar = [0, 1, 2].map(() => { const q = sam.sak(kantad(farga(mossten(0.62, 0.78, 3), (x, y, z) => (brus(x * 3, y * 3, z * 3) > 0.52 ? '#ffb03a' : brus(x * 5, y * 5, z * 5) > 0.5 ? '#ff6a2a' : '#5a3048')))); q.visible = false; vy.rot.add(q); return q; });
  // ---------- Stammarna med vatten ----------
  const kannor = D.hinder.flatMap((q, k) => {
    if (q.typ !== 'vatten') return [];
    const { ho, vatten } = rannan(19), g = sam.lagg(vy, ho, 0, ROR, F.zVid(k)), yta = sam.sak(kantad(vatten, 0)), lian = [-1, 1].map((n) => { const l = sam.sak(kantad(ror([[0, 0, 0], [0.12, 4, 0.05], [0, 9, 0]], 0.1, '#6fa84a', 8, 6), 0.6)); vy.rot.add(l); l.position.set(n * 19 * 0.36, ROR + 0.9, F.zVid(k)); return l; });
    g.add(yta);
    return [{ k, g, yta, lian, upp: 0, tipp: 0 }];
  });
  sam.bygg(vy, (D.z0 + D.z1) / 2, D.z0 - D.z1 + 30);
  const ridam = rida(), fall = new THREE.Mesh(new THREE.PlaneGeometry(18, 1, 24, 1), ridam);
  fall.visible = false;
  vy.rot.add(fall);
  const vagfarg = new THREE.MeshBasicMaterial({ vertexColors: true }), vagform = vagen(14), vagor = [0, 1].map(() => { const g = new THREE.Mesh(vagform, vagfarg); g.visible = false; vy.rot.add(g); return g; });
  const varning = new THREE.MeshBasicMaterial({ color: '#ff3d1e', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), ringar = klumpar.map(() => { const g = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 30).rotateX(-P / 2), varning); g.visible = false; vy.rot.add(g); return g; });
  utanSkugga(flotte.children[0].children[1]);
  // ---------- Knappar och tassar ----------
  const tassar = [new Tassplats(vy, 'skall', 0, 0, 0, null, 1, 1.25), new Tassplats(vy, 'klibb', 0, 0, 0, null, 1, 1.25)], skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.8), dragknapp = knappover(vy, 'klibb', 0, 0, 0, 0.7);
  let lut = 0, stig = 0, kast = 9, hal = 9, sida = 0, fradga = 0, ros = 0;
  const halen = { x: 0, z: 0 };
  return {
    rita(bild, t, dt) {
      const vid = nara(vy, D.z0, D.z1, 34, 20), T = F.tid, z = F.z;
      // Lavan rinner åt samma håll som de åker, fortast när de är ute i forsen.
      flod.value += dt * (F.lage === 'far' ? 2.6 + F.fart * 0.35 : 1.4) * +vid;
      fall.visible = false;
      vagor.forEach((q) => (q.visible = false));
      klumpar.forEach((q, n) => { q.visible = false; ringar[n].visible = false; });
      flotte.visible = vid && !(F.lage === 'framme' && T > 2.4);
      if (!vid) { skallknapp.rita(t, dt, false); dragknapp.rita(t, dt, false); bitar.forEach((q) => (q.visible = false)); return; }
      kast += dt; hal += dt;
      // ---------- Stenen ----------
      const spricker = F.lage === 'spricker', upp = spricker ? mjuk(T, N.kastas * 0.45, N.kastas * 0.8) : 1, ner = F.lage === 'framme' ? mjuk(T, 0.5, 2.2) : 0;
      stig = blanda(-1.7, 0, upp) - ner * 1.6;
      lut = mot(lut, klam(F.vikt[0] * 0.05 + F.vikt[1] * 0.085, -0.12, 0.12) * +(F.lage === 'far'), 5, dt);
      const skak = F.lage === 'lossnar' ? Math.sin(t * 34) * 0.05 * (1 - mjuk(T, 0.5, 1)) : 0, r = F.r;
      flotte.position.set(F.x + skak, N.topp + stig + Math.sin(t * 2.1) * 0.025, z);
      flotte.rotation.set(Math.sin(t * 1.7) * 0.012 + darr(kast, 12, 3) * 0.06, 0, -lut);
      skiva.scale.set(r / R0, 1, r / R0);
      glodm.uniforms.varme.value = mot(glodm.uniforms.varme.value, F.lage === 'framme' ? 0.2 : F.varme, 6, dt);
      stelnat.value[0].set(F.x, z, r + 0.5, vid && stig > -0.5 ? 0.999 : 0);
      bitar.forEach((q, i) => {
        const a = (i / 7) * P * 2 + 0.3, e = hal;
        q.visible = e < 1.6;
        if (q.visible) q.position.set(halen.x + Math.sin(a) * (1.7 + e * 4.4), 0.1 + e * 3.4 - e * e * 5, halen.z + Math.cos(a) * (1.7 + e * 4.4)), q.rotation.set(e * 3 * Math.cos(a), a, -e * 3 * Math.sin(a));
      });
      // Runt kanten fräser det, mer ju varmare den är.
      if ((ros -= dt) < 0 && F.lage === 'far') { ros = 0.16 - 0.1 * F.varme; const a = Math.random() * P * 2; vy.puff(F.x + Math.sin(a) * r, 0.1, z + Math.cos(a) * r, F.varme > 0.55 ? '#ffc04a' : '#ff8a3a', 1, 2.2 + F.varme * 2); }
      // ---------- Hundarna: de går omkring på stenen ----------
      if (F.far) for (const i of [0, 1] as const) {
        const q = F.pa[i], luft = F.luft[i] >= 0 || spricker;
        bild.hundar[i].hallning = { ...bild.hundar[i].hallning, fart: luft ? 0 : Math.min(1, Math.hypot(q.vx, q.vz) / 6), luft, vy: H[i].vy, haller: false };
        if (F.svedd[i] < 1.5 && Math.random() < dt * 22) vy.puff(H[i].x, H[i].y + 0.4, H[i].z + 0.4, '#6d6068', 1, 1.6);
      }
      // ---------- Pelarna: de närmaste har svalnad sten runt foten ----------
      let nr = 1;
      D.hinder.forEach((q, k) => { if (q.typ === 'pelare') for (const x of q.x) if (nr < 5 && q.s - F.s > -9 && q.s - F.s < 40) stelnat.value[nr++].set(x, F.zVid(k), 1.9, 0.999); });
      for (; nr < 5; nr++) stelnat.value[nr].w = 0;
      // ---------- Vågorna ----------
      let vn = 0;
      D.hinder.forEach((q, k) => {
        if (q.typ !== 'vag' || vn > 1) return;
        const bort = q.s - F.s;
        if (bort < -9 || bort > 46) return;
        const g = vagor[vn++], h = mjuk(bort, 46, 34) * mjuk(bort, -9, -3);
        g.visible = true;
        g.position.set(Math.sin(t * 1.3 + k) * 0.5, LAVAYTA - 0.06, F.zVid(k));
        g.scale.set(1, h * (0.94 + 0.08 * Math.sin(t * 5 + k)), 1);
        if (Math.random() < dt * 14) vy.puff((Math.random() - 0.5) * 20, 0.5, F.zVid(k), '#ffd65a', 1, 3);
      });
      // ---------- Klumparna ----------
      let kn = 0, narm = -1;
      F.klumpar.forEach((m, k) => {
        if (kn > 2 || m.lage === 'vantar' || m.lage === 'borta') return;
        const g = klumpar[kn], ring = ringar[kn++], x = F.x + m.x, zz = z + m.z;
        g.visible = true;
        if (m.lage === 'kommer') {
          const e = klam(m.tid / N.varnar), o = 1 - e;
          g.position.set(x + o * 5, N.topp + o * 13 * (0.4 + 0.6 * o) - 0.02, zz - o * 11);
          g.rotation.set(t * 7, 0, t * 5);
          ring.visible = true;
          ring.position.set(x, N.topp + 0.03, zz);
          ring.scale.setScalar(blanda(1.7, 0.95, e) + Math.sin(t * 9) * 0.04);
          if (Math.random() < dt * 40) vy.puff(g.position.x, g.position.y + 0.3, g.position.z, '#ff9a3c', 1, 1.6);
        } else {
          const ut = m.lage === 'flyger' ? m.tid : 0;
          g.position.set(x, N.topp - 0.02 + (ut ? Math.sin(klam(ut / 0.75) * P) * 1.1 - ut * 0.9 : Math.abs(darr(m.tid, 16, 7)) * 0.35), zz);
          g.rotation.set(0, k, -ut * m.ut * 7);
          if (m.lage === 'brinner') { narm = k; if (Math.random() < dt * 26) vy.puff(x + (Math.random() - 0.5) * 0.5, 0.7, zz + (Math.random() - 0.5) * 0.4, Math.random() < 0.4 ? '#ffe07a' : '#ff7a2c', 1, 2.6); }
        }
      });
      // ---------- Vattnet ----------
      let skallk = -1;
      kannor.forEach((q) => {
        const bort = D.hinder[q.k].s - F.s, v = F.vatten[q.k], rinner = v >= 0, zz = F.zVid(q.k), klar = bort < -2.5 || (rinner && v > 2.6);
        q.tipp = mot(q.tipp, +(rinner && !klar), rinner ? 7 : 3, dt);
        // Tom är den lätt, och då åker den upp i lianerna.
        q.upp = mot(q.upp, +klar, klar ? 2.2 : 6, dt);
        const y = ROR + q.upp * 9 + Math.sin(t * 1.1 + q.k) * 0.06;
        q.g.position.set(0, y, zz);
        q.g.rotation.x = q.tipp * 1.75 + (rinner || klar ? 0 : Math.sin(t * (bort < 26 ? 5 : 1.4)) * 0.035);
        q.yta.visible = !rinner || v < 0.25;
        q.lian.forEach((l) => (l.position.y = y + 0.9));
        if (rinner && v < 3.4) {
          const h = ROR - LAVAYTA;
          fall.visible = true;
          fall.position.set(0, LAVAYTA + h / 2, zz + 0.95);
          fall.scale.y = h;
          ridam.uniforms.fall.value = klam((v - 0.12) / 0.42) * 1.15;
          // När de åker in under det hamnar det mellan dem och kameran. Då tunnas det ut, så att de syns hela vägen.
          ridam.uniforms.genom.value = mjuk((zz + 3 - F.z) / 3.2);
          ridam.uniforms.slut.value = klam((v - 2.5) / 0.6) * 1.15;
          if ((fradga -= dt) < 0 && v > 0.5 && v < 2.8) { fradga = 0.05; vy.puff((Math.random() - 0.5) * 17, 0, zz + 0.9, '#f3f6f4', 1, 3); }
        }
        if (skallk < 0 && !rinner && bort > 0.4 && bort < 24) skallk = q.k;
      });
      // ---------- Det som säger vad de ska göra ----------
      const kan = F.kannan();
      if (skallk >= 0) skallknapp.g.position.set(klam(F.x, -5, 5), ROR + 0.4, F.zVid(skallk) + 1.4);
      skallknapp.rita(t, dt, skallk >= 0 && F.lage === 'far', kan === skallk);
      if (narm >= 0) { const m = F.klumpar[narm]; dragknapp.g.position.set(F.x + m.x, 2.1, z + m.z); }
      dragknapp.rita(t, dt, narm >= 0, F.klumpen(stor) === narm);
      // Tassar på stenen: ställ er här, så svänger den dit det är fritt.
      const nasta = F.nasta, bort = F.mal() - F.x, svang = F.lage === 'far' && !!nasta && nasta.bort < N.syns && Math.abs(bort) > 0.7;
      if (svang) sida = Math.sign(bort);
      ([liten, stor] as const).forEach((i, n) => {
        const vantar = F.lage === 'vantar', q = tassar[n];
        q.g.position.set(F.x + (vantar ? (n ? 1.4 : -1.4) : sida * r * 0.62), N.topp + 0.05, z + (vantar ? 0 : n ? -r * 0.3 : r * 0.3));
        q.rita(t, dt, vantar ? d.jakt.lage === 'framme' : svang, Math.hypot(H[i].x - q.g.position.x, H[i].z - q.g.position.z) < 0.9);
      });
    },
    handelse(_v, h) {
      const p = (f: string, n: number, u: number, y = 0.2) => vy.puff(h.x, h.y + y, h.z, f, n, u);
      if (h.typ === 'dino:flotten') { skalv.nu = 0.7; for (let i = 0; i < 10; i++) vy.puff(Math.sin(i) * R0, 0, h.z + Math.cos(i) * R0, i % 2 ? '#ffb347' : '#8d7585', 2, 4); }
      if (h.typ === 'dino:stoter') (skalv.nu = 1), (kast = 0), p('#ffd65a', 16, 7), p('#8d7585', 10, 5);
      if (h.typ === 'dino:klumpduns') (skalv.nu = 0.6), (kast = 0), p('#ffb347', 12, 6);
      if (h.typ === 'dino:puttar') p('#ffd65a', 8, 5);
      if (h.typ === 'dino:klumpplask') p('#ff8a3a', 14, 6);
      if (h.typ === 'dino:svedd') p('#ff9a3c', 16, 7), p('#6d6068', 6, 4, 0.6);
      if (h.typ === 'dino:kannan') p('#dff8ff', 10, 5);
      if (h.typ === 'dino:fraser') { kast = 0; for (let i = 0; i < 14; i++) vy.puff(h.x + Math.sin(i * 2.4) * (0.6 + (i % 4) * 0.75), 0.3, h.z + Math.cos(i * 2.4) * (0.6 + (i % 4) * 0.75), i % 3 ? '#f3f6f4' : '#aee6ff', 2, 4.5); }
      if (h.typ === 'dino:spricker') (skalv.nu = 1), (hal = 0), (halen.x = h.x), (halen.z = h.z), p('#ffd65a', 26, 10), p('#ff7a2c', 18, 7);
      if (h.typ === 'dino:iland') (skalv.nu = 0.8), (kast = 0), p('#8d7585', 14, 5);
    },
  };
}
