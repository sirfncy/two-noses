import * as THREE from 'three';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, BRUS, hud, kantad, lada, malat, pa, ring, ror, sak, slump } from './former';
import { Flock, havsfarg, havskontur, ihav, samman } from './havsfarg';
import { tassmarke, VEMFARG } from './ringar';
import type { Sandmoln } from './sandmoln';
import { Knippe } from './slangvy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Roddbåtens halva längd och halva bredd. */
const L = 2.95, B = 1.2;
const bredd = (s: number) => B * Math.max(0, 1 - Math.abs(s) ** 2.8) ** 0.62, rand = (s: number) => 1 + 0.3 * Math.abs(s) ** 2.4, kol = (s: number) => 0.62 * Math.abs(s) ** 3.4;

/** En gammal roddbåt med köl, bord, tofter och två åror. Den står på sin köl i origo och är spetsig i båda ändar. Ändarna är målade i hundarnas färger. */
export function batform(): THREE.BufferGeometry {
  const N = 28, M = 13, rader: P3[][] = [], c = new THREE.Color(), BORD = ['#fff0d2', '#f3dcb2'], TRA = '#b0703c', MORK = '#7a4a26';
  for (let i = 0; i <= N; i++) {
    const s = -1 + (2 * i) / N, w = bredd(s), rad: P3[] = [];
    // Utsidan från ena relingen till den andra, och sedan insidan tillbaka. Varje bord ligger lite utanför nästa.
    for (const tjock of [0, 0.085]) for (let k = 0; k < M; k++) {
      const v = (tjock ? 1 - k / (M - 1) : k / (M - 1)) * P - P / 2, b = Math.max(0.004, w - tjock * Math.min(1, w * 3)), bord = tjock ? 0 : (k % 2) * 0.02, y0 = kol(s) + tjock;
      rad.push([s * (L - tjock), y0 + (rand(s) - y0) * (1 - cos(v) ** 0.8), Math.sign(sin(v)) * Math.abs(sin(v)) ** 0.72 * (b + bord)]);
    }
    rader.push(rad);
  }
  const skrov = hud(rader, true, false), n = skrov.attributes.position, f: number[] = [];
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i), k = i % (2 * M), ute = k < M, r = rand(x / L) - y;
    if (!ute) c.set(k % 2 ? '#ffc98a' : '#f2b472');
    else if (Math.abs(x) > 1.95 && Math.abs(x) < 2.42) c.set(VEMFARG[x < 0 ? 'skall' : 'klibb']);
    else c.set(r < 0.2 ? '#ef5a48' : Math.abs(z) < 0.12 ? MORK : BORD[k % 2]);
    f.push(c.r, c.g, c.b);
  }
  const ut = skrov.setAttribute('color', new THREE.Float32BufferAttribute(f, 3)), reling = (sida: number) => ror(Array.from({ length: 21 }, (_, i): P3 => { const s = -1 + i / 10; return [s * L, rand(s) + 0.01, sida * (bredd(s) + 0.01)]; }), 0.075, TRA, 44, 7);
  // Prickarna i banden, som på allt annat som hundarna kan flytta.
  const prickar = [-1, 1].flatMap((e) => [-0.72, -0.36, 0, 0.36, 0.72].map((v) => { const s = (e * 2.185) / L, a = v * P * 0.5, w = bredd(s), y0 = kol(s); return kantad(pa(boll(0.085, '#fffaf0', 8), s * L, y0 + (rand(s) - y0) * (1 - cos(a) ** 0.8) - 0.0, Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.72 * (w + 0.02)), 0); }));
  return samman([
    ut, reling(1), reling(-1), ...prickar,
    ...[-1.45, 0, 1.45].map((x) => pa(lada(0.46, 0.08, 2 * bredd(x / L) * 0.97, '#d99b5c', 0.035), x, 0.62, 0)),
    ror([[-L * 0.98, 1.25, 0], [-2.6, 0.42, 0], [-1.6, -0.03, 0], [0, -0.06, 0], [1.6, -0.03, 0], [2.6, 0.42, 0], [L * 0.98, 1.25, 0]], 0.075, MORK, 30, 6),
    // Årorna ligger på tofterna, en åt varje håll.
    ...[-1, 1].flatMap((e) => [ror([[e * 2.2, 0.8, e * 0.3], [0, 0.74, e * 0.36], [-e * 1.2, 0.74, e * 0.4]], 0.05, '#e9c188', 8, 7), pa(boll(0.5, (x) => c.set(Math.abs(x) > 0.24 ? '#ef5a48' : '#e9c188'), 12), -e * 1.62, 0.76, e * 0.42, [0, 0, 0], [1.1, 0.11, 0.42])]),
    ...[-1, 1].flatMap((e) => [-0.62, 0.62].map((x) => pa(ring(0.1, 0.032, '#ffc933'), x, 1.13, e * bredd(x / L), [0, P / 2, 0]))),
  ]);
}

/** Luften under båten: en silvrig ficka som växer och vobblar. */
const luften = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: `${BRUS}varying vec3 vN,vV;void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV))),g=1.-smoothstep(.12,.24,length((n.xy-vec2(-.42,.36))*vec2(1.,1.6)));
vec3 f=mix(vec3(.55,.86,1.),vec3(1.),smoothstep(.3,.8,k));float a=.4+.5*smoothstep(.3,.75,k);a=max(a,g*.95);f=mix(f,vec3(1.),g);f=mix(f,vec3(.03,.1,.16),smoothstep(.9,.95,k)*.75);gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
});

/** Nätet som är spänt över öppningen: rutor av rep. Båten sitter fast i det och drar upp det som en gardin. */
const ROR = 9, RAD = 14, TOPP = 7.1, MITT = 2.5;
/** Kantrepet längs varje sida, och märlorna i berget som det är knutet i: på vilken rad, och hur många ringar varje knut har. */
const FASTA = [2, 6, 10], KNUT = 7;

/** Roddbåten som ligger upp och ner och håller fast nätet i öppningen. */
export function roddbaten(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const q = hav.revet.bat;
  if (!q) return;
  const { x, z, ut } = q.p, bat = vy.lagg(new THREE.Group(), x, MITT, z), lut = new THREE.Group(), form = ihav(sak(batform(), 0.045), 0.045);
  // Upp och ner, lutad så att man ser in under den.
  form.rotation.x = P - 0.9;
  form.position.set(0, 0.62, -0.42);
  lut.add(form);
  bat.add(lut);
  // En repögla runt varje ände håller den fast i nätet.
  for (const e of [-1, 1]) lut.add(ihav(sak(samman([pa(ring(1.16, 0.06, '#d8b98a', 2 * P, [6, 26]), e * 1.15, 0.12, -0.25, [0, P / 2, 0], [1, 0.82, 1]), pa(boll(0.13, '#c9a26b', 8), e * 1.15, 1.02, -0.6)]), 0.035), 0.035));
  const fickor = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), luften()); m.renderOrder = 3; m.scale.setScalar(0.001); lut.add(m); return m; });
  const nat = new Knippe([...Array.from({ length: ROR + 2 }, () => RAD), ...Array.from({ length: 2 * FASTA.length }, () => KNUT)], 5, (_, i) => new THREE.Color(i % 2 ? '#e2c597' : '#cfae7c'), havsfarg, havskontur(0.026));
  vy.lagg(nat.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z;
  const kant = [0, 1].map(() => Array.from({ length: RAD }, () => new THREE.Vector3())), knutar = Array.from({ length: 2 * FASTA.length }, () => Array.from({ length: KNUT }, () => new THREE.Vector3())), v2 = new THREE.Vector3();
  // Märlorna av järn sitter i klippan på var sida om öppningen.
  const marlor = [-1, 1].flatMap((s) => FASTA.map((j) => new THREE.Vector3(x + s * 3.82, (j / (RAD - 1)) * TOPP + 0.12, z - 0.42)));
  vy.lagg(ihav(sak(samman(marlor.map((m) => pa(ring(0.15, 0.045, '#ffc933'), m.x, m.y, m.z, [0, 0.5, 0]))), 0.03), 0.03), 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z;
  const punkter = Array.from({ length: ROR }, () => Array.from({ length: RAD }, () => new THREE.Vector3())), korkar = new Flock(boll(0.24, '#ffffff', 12), 14, 0.035, ['#ffffff']), o = new THREE.Object3D(), c = new THREE.Color();
  vy.lagg(korkar.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = z;
  // Här ska var och en stå: en tass på sanden, en ring med en bit för varje tryck och knappen.
  const platser = ([0, 1] as const).map((n) => {
    const vem = n ? 'klibb' as const : 'skall' as const, px = x + (n ? ut : -ut), pz = z + 1.7, g = new THREE.Group(), knapp = new Handlingsknapp(vem, 0.8), m = new THREE.Mesh(tassmarke(vem, 1.5), malat);
    m.receiveShadow = true;
    g.add(m);
    vy.lagg(g, px, 0.07, pz);
    // Knappen sitter utanför båtens ände, bredvid vägen dit. Rakt ovanför platsen hamnar den på hunden som simmar in över stenarna.
    vy.lagg(knapp.g, px + (n ? 1.5 : -1.5), 4.6, pz);
    knapp.g.name = 'batknapp';
    return { g, knapp, ring: vy.ring(1.15, vem, 'flera', px, 0.06, pz, INST.hav.pussel.batPustar), px, pz, mal: new THREE.Vector3(), forr: 9, vobbel: 0, syns: q.loss ? 0 : 1, luft: q.luft[n] };
  });
  let borta = q.loss, ryck = 0, fria = q.fri;
  const rad = (t: number) => {
    // Raderna nedanför båten hänger i den, och de ovanför trycks ihop tills nätets överkant lossnar.
    const by = MITT + q.y, s0 = MITT / TOPP;
    for (let i = 0; i < ROR; i++) for (let j = 0; j < RAD; j++) {
      const s = j / (RAD - 1), y = s < s0 ? Math.max(s * TOPP, by - (s0 - s) * TOPP * 1.03) : by + ((s - s0) / (1 - s0)) * Math.max(0.35, TOPP - by), hop = Math.max(0, 1 - (TOPP - by) / (TOPP - MITT)), a = s > s0 ? hop : 0, los = Math.max(0, y - s * TOPP);
      const smal = 1 - 0.55 * mjuk(Math.max(los - 0.6, by > TOPP ? 2 : 0) / 5), dx = 6 / (ROR - 1);
      punkter[i][j].set(x + ((i - (ROR - 1) / 2) * dx + ((i + j) % 2 ? 0.5 : -0.5) * dx * 0.98) * smal, y + 0.03, z - 0.75 + sin(s * P) * 0.35 + sin(t * 1.1 + i * 0.8 + s * 4) * 0.07 + (j % 2 ? 1 : -1) * 0.34 * a + 0.1 * los * sin(t * 2.2 + i));
    }
    punkter.forEach((p, i) => nat.satt(i, p, () => 0.055));
    // Kantrepet går genom de yttersta maskorna, och knutarna binder det vid märlorna i berget. När båten river loss nätet hänger de kvar.
    [-1, 1].forEach((s, n) => {
      kant[n].forEach((p, j) => { const a = punkter[s < 0 ? 0 : ROR - 1][j], b = punkter[s < 0 ? 1 : ROR - 2][j], ute = (s < 0) === (j % 2 === 0) ? 0.5 : 1.5; p.copy(a).x += (a.x - b.x) * (ute - 0.5) * 0.98; });
      nat.satt(ROR + n, kant[n], () => 0.075);
      FASTA.forEach((j, k) => {
        const m = marlor[n * FASTA.length + k], rep = knutar[n * FASTA.length + k], slapp = mjuk(kant[n][j].distanceTo(m) - 1.4), y = m.y - 0.75;
        rep.forEach((p, i) => { const f = i / (KNUT - 1); p.lerpVectors(m, kant[n][j], f).lerp(v2.set(m.x - s * 0.12 * sin(f * 3 + t * 1.4 + k), m.y + (y - m.y) * f, m.z + 0.12), slapp); });
        nat.satt(ROR + 2 + n * FASTA.length + k, rep, () => 0.06);
      });
    });
    for (let k = 0; k < 14; k++) {
      const upp = k < 7, i = upp ? k + 1 : k - 6, p = punkter[i][upp ? RAD - 1 : 0];
      o.position.copy(p);
      o.position.y += upp ? 0.1 : 0.06;
      o.rotation.set(k, k * 2, 0.4);
      o.scale.setScalar(upp ? 1 : 0.85).multiply(new THREE.Vector3(1, upp ? 0.8 : 0.72, 1));
      o.updateMatrix();
      korkar.m.setMatrixAt(k, o.matrix);
      korkar.m.setColorAt(k, c.set(upp ? (k % 2 ? '#ffd23f' : '#ff7d5c') : k % 2 ? '#8b86a8' : '#a39dbd'));
    }
    if (korkar.m.instanceColor) korkar.m.instanceColor.needsUpdate = true;
    korkar.klar(14);
  };
  rad(0);
  const v = new THREE.Vector3();
  vy.uppdatera.push((t, dt) => {
    const nara = Math.abs(vy.v.hundar[0].z - z) < 40, uppe = q.y > 16;
    bat.children[0].visible = nat.g.visible = korkar.g.visible = nara && !uppe;
    if (!nara) return;
    const klar = q.loss;
    ryck = Math.max(0, ryck - dt * 2.4);
    bat.position.set(x + sin(t * 33) * 0.05 * ryck, MITT + q.y + sin(t * 0.9) * 0.04 * +!klar, z);
    // Den vaggar när den är fri, precis som en löv som faller åt fel håll.
    lut.rotation.set(klar ? sin(q.tid * 2.1) * 0.16 * mjuk(q.tid) : 0, 0, -q.lutning + (klar ? sin(q.tid * 2.7) * 0.12 * mjuk(q.tid) : 0));
    if (!uppe) rad(t);
    platser.forEach((p, n) => {
      const e = n ? 1 : -1, i = vy.v.typer[0].formaga === (n ? 'klibb' : 'skall') ? 0 : 1, h = vy.v.hundar[i], pa_ = q.kan(h, i as 0 | 1), l = q.luft[n];
      p.syns += (+!klar - p.syns) * Math.min(1, dt * 9);
      p.g.visible &&= p.syns > 0.03;
      p.g.scale.setScalar(p.syns);
      p.ring.rita(t, dt, { visa: !klar && Math.abs(h.z - z) < 16, nara: pa_, fyllt: l * INST.hav.pussel.batPustar });
      // Den som är klar ser sin knapp slockna, så att det syns vem som är kvar.
      // Knappen kommer fram först när hunden har simmat över stenarna och är på väg ner, annars far den förbi rakt framför den.
      p.knapp.rita(t, dt, !klar && Math.hypot(h.x - p.px, h.z - p.pz) < (h.y < 3.4 ? 11 : 3) && l < 0.99, pa_);
      p.mal.set(e * 1.65, 0.3, 0.35).applyMatrix4(lut.matrixWorld);
      if (q.pust[n] < p.forr) {
        const f: P3 = [h.x, h.y + (n ? 1.75 : 1.2), h.z - 0.35];
        for (let k = 0; k < 9; k++) bubblor.till(f[0] + (slump(k, n) - 0.5) * 0.5, f[1] + slump(n, k) * 0.3, f[2], p.mal, 0.07 + slump(k, 3) * 0.13, 0.28 + k * 0.035);
        p.vobbel = 1;
      }
      p.forr = q.pust[n];
      p.vobbel *= Math.exp(-dt * 3.4);
      p.luft += (l - p.luft) * Math.min(1, dt * 9);
      const m = fickor[n], s = Math.max(0.001, Math.sqrt(p.luft)) * (1 + 0.16 * p.vobbel * sin(t * 21)), pl = 1 - 0.13 * p.vobbel * sin(t * 21) + 0.03 * sin(t * 3 + n);
      m.visible = p.luft > 0.01;
      m.scale.set(1.3 * s, 0.56 * s * pl, 0.82 * s);
      m.position.set(e * (1.6 - 0.12 * p.luft), 0.44 - 0.2 * s, 0.3);
      if (q.rinner[n] || (klar && q.tid > 0.5 && q.y < 9 && Math.random() < 0.6)) { v.set(e * 2.7, 0.1, 0.4).applyMatrix4(lut.matrixWorld); bubblor.ny(v.x, v.y, v.z, 0.06 + Math.random() * 0.14, 0.8); }
    });
    if (klar && !borta) {
      borta = true;
      ryck = 1;
      for (const e of [-1, 1]) bubblor.moln(x + e * 1.8, MITT, z + 0.8, 16, 0.2, 2.2);
      moln.runt(x, 0.25, z - 0.6, 12, 2.2, 0.7);
    }
    if (q.fri && !fria) {
      fria = true;
      for (let k = 0; k < 5; k++) moln.runt(x + (k - 2) * 1.4, 0.2, z - 0.7, 3, 0.9, 0.5);
    }
  });
}
