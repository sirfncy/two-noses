import * as THREE from 'three';
import { INST } from '../../installningar';
import { ARK, HALSLAG, PAPPER, PARMARNA } from '../../regler/kontor/halslag';
import { MOBLER } from '../../varldar/kontoret';
import { brada, cyl, farga, ihop, lada, pa, piller, ring, slump, svarv } from '../former';
import { Uppstig } from '../pilar';
import { darr, fjader, klam, knappover, mjuk, nara, type Del, type Scen } from './del';
import { kloss, bok, K, mugg, P, parm, penna, stall, tejprulle, type G } from './form';
import { Samling } from './samling';
import { skarm } from './snitt';
import { ritaTavla } from './teckningar';

/** Åkerns minne: hålslagaren som en maskin för två. Den rullar på pennor, slår hål i två pappersbanor och till sist i en tavla av kartong. */
const { sin, cos } = Math, ROD = '#e63f52', H = 4.7;

/** En bana av datorpapper: randig, med små hål längs kanterna. Den är vikt som ett dragspel och rasar ihop i en trave när den släpper. */
class Bana {
  readonly g = new THREE.Group();
  private form;
  private m;
  private u = { hal: { value: 0 } };
  private n = 16;
  private forr = -2;
  constructor(readonly z: number, b: number) {
    const n = this.n, lage: number[] = [], uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) lage.push((s * b) / 2, H * (1 - i / n), 0), uv.push((s * b) / 2, H * (1 - i / n));
    for (let i = 0; i < n; i++) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    this.form = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
    this.form.computeVertexNormals();
    const mat = new THREE.MeshToonMaterial({ side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.hal = this.u.hal;
      s.vertexShader = 'varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;');
      s.fragmentShader = 'uniform float hal;varying vec2 vU;\n' + s.fragmentShader.replace('#include <color_fragment>', `
float kant=${(b / 2).toFixed(2)}-abs(vU.x);
if(length(vec2(kant-.22,mod(vU.y,.42)-.21))<.085)discard;
if(hal>.5&&(length(vU-vec2(${PAPPER.hal[0].x.toFixed(2)},1.4))<.8||length(vU-vec2(${PAPPER.hal[1].x.toFixed(2)},1.4))<.8))discard;
diffuseColor.rgb=mix(vec3(.985,.97,.93),vec3(.72,.87,.93),step(.5,fract(vU.y/.98))*.8);
if(kant<.44)diffuseColor.rgb=mix(vec3(.985,.97,.93),vec3(.62,.6,.66),1.-smoothstep(.012,.03,abs(kant-.44)));
float r=min(length(vU-vec2(${PAPPER.hal[0].x.toFixed(2)},1.4)),length(vU-vec2(${PAPPER.hal[1].x.toFixed(2)},1.4)));
if(hal<.5){float a=atan(vU.y-1.4,abs(vU.x)-2.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.5,.68),(1.-smoothstep(.02,.045,abs(r-.8)))*step(.5,fract(a*3.)));}
if(kant<.05)diffuseColor.rgb*=.35;`);
    };
    mat.customProgramCacheKey = () => 'datorpapper';
    this.m = new THREE.Mesh(this.form, mat);
    this.m.castShadow = this.m.receiveShadow = true;
    this.g.add(this.m);
    this.g.position.z = z;
  }
  /** `sedan` är tiden sedan slaget, eller −1 om den hänger kvar. */
  rita(sedan: number, t: number) {
    this.u.hal.value = +(sedan >= 0);
    if (sedan > 1.4 && this.forr > 1.4) return;
    this.forr = sedan;
    const p = this.form.attributes.position, n = this.n;
    // Den släpper uppifrån och faller rakt ner, medan vecken lägger sig ovanpå varandra.
    const f = sedan < 0.12 ? 0 : klam((sedan - 0.12) / 0.62) ** 2, skalv = sedan >= 0 ? darr(sedan, 40, 6) * 0.14 : 0;
    for (let i = 0; i <= n; i++) {
      const upp = 1 - i / n, h = H * upp, fallen = Math.min(h, H * (1 - f)), y = Math.max(fallen, 0.03 + (n - i) * 0.017), hopfalld = mjuk((h - fallen) / 0.9), veck = (i % 2 ? 1 : -1) * 0.27 * hopfalld;
      const bukt = (1 - hopfalld) * (sin(t * 1.4 + i * 0.3) * 0.03 * (1 - upp) + skalv * sin(upp * P));
      for (const s of [0, 1]) p.setY(i * 2 + s, y), p.setZ(i * 2 + s, veck - bukt);
    }
    p.needsUpdate = true;
    this.form.computeVertexNormals();
  }
}

export function halslagaren({ vy, k, liten, stor }: Scen): Del {
  const { b, d } = HALSLAG, g = new THREE.Group(), skanken = new THREE.Group(), S = new Samling(0.045);
  // Kroppen: en tung platta, ett runt hus framtill och två hylsor där kolvarna kommer ut.
  g.add(S.sak(ihop([
    pa(lada(b, 0.42, d, K.mork, 0.18), 0, 0.72, 0), pa(lada(b - 0.4, 0.16, d - 0.3, '#5a5266', 0.07), 0, 0.98, 0), pa(lada(b - 0.7, 1.2, 1.25, ROD, 0.45), 0, 1.4, -1.32), pa(lada(b - 1.6, 0.14, 0.6, '#ff8d86', 0.06), 0, 1.94, -1.2),
    ...PAPPER.hal.map((q) => pa(svarv([[0.62, 0], [0.98, 0], [1.02, 0.08], [1.02, 0.42], [0.92, 0.5], [0.8, 0.5], [0.76, 0.3], [0.62, 0.3]], K.metall, 32), q.x, 1.4, -1.86, [-P / 2, 0, 0])),
    ...[-1, 1].map((s) => pa(cyl(0.3, 0.3, 0.2, K.gul, 20), s * (b / 2 - 0.32), 1.62, -1.32, [0, 0, P / 2])),
    // Mätaren på sidan, med en randig linjal.
    pa(lada(2.4, 0.12, 0.34, K.lapp, 0.05), -b / 2 - 0.4, 1.0, 1.1), ...Array.from({ length: 8 }, (_, i) => pa(brada(0.035, 0.02, i % 2 ? 0.14 : 0.24, K.mork), -b / 2 - 1.42 + i * 0.26, 1.075, 1.15)),
  ]), 0.05));
  // Kolvarna skjuter ut genom hylsorna.
  const kolv = S.sak(ihop(PAPPER.hal.map((q) => ihop([pa(cyl(0.76, 0.76, 1.5, '#dfe5ec', 32), q.x, 1.4, 0, [P / 2, 0, 0]), pa(ring(0.68, 0.06, '#8b95a8'), q.x, 1.4, -0.75)]))), 0.04);
  g.add(kolv);
  // Skänkeln som de sitter på, med gångjärnet framme vid huset och var sin rund dyna.
  skanken.position.set(0, HALSLAG.h - 0.16, -0.75);
  const dyna = (x: number, f: string, f2: string): G[] => [pa(svarv([[0, 0], [0.86, 0], [0.98, 0.08], [0.98, 0.2], [0.86, 0.28], [0, 0.24]], f, 34), x, 0.06, 1.5), pa(svarv([[0.84, 0.29], [0.96, 0.21], [0.98, 0.21], [0.88, 0.31]], f2, 34), x, 0.06, 1.5), pa(cyl(0.14, 0.14, 0.05, f2, 14), x, 0.33, 1.5)];
  skanken.add(S.sak(ihop([pa(lada(b - 0.9, 0.3, 2.9, ROD, 0.14), 0, -0.04, 1.35), pa(lada(b - 1.5, 0.34, 0.5, '#c22f45', 0.14), 0, -0.05, 2.65), ...dyna(-1.75, '#4f97dd', '#bfe0fb'), ...dyna(1.75, '#ffc42e', '#fff0b8')]), 0.045));
  g.add(skanken);
  // Den rullar på tre pennor.
  const pennor = [K.gul, '#7fd0a8', '#8cbce8'].map((f) => S.sak(penna(b + 1.5, 0.27, f), 0.04));
  g.add(...pennor);
  vy.rot.add(g);
  vy.bitar.push({ g, z: -112, d: 12 });
  // Pappersbanorna hänger i en ställning mellan traven till vänster och traven till höger.
  const banor = ARK.z.map((z) => { const q = new Bana(z, ARK.b - 0.5); vy.rot.add(q.g); vy.bitar.push({ g: q.g, z }); return q; }), klam_: G[] = [], bommar: G[] = [], P0 = -ARK.b / 2 - 0.2;
  for (const z of ARK.z) bommar.push(pa(piller(0.085, ARK.b + 0.7, K.metall), 0, H + 0.24, z, [0, 0, P / 2]), ...[-2.7, 0, 2.7].flatMap((x) => [pa(lada(0.46, 0.36, 0.16, K.mork, 0.06), x, H + 0.12, z), pa(ring(0.11, 0.03, K.metall), x - 0.12, H + 0.38, z), pa(ring(0.11, 0.03, K.metall), x + 0.12, H + 0.38, z)]));
  for (const s of [-1, 1]) klam_.push(pa(lada(0.34, H + 0.8, 4.4, K.vit, 0.12), s * (ARK.b / 2 + 0.2), H + 0.1, -114.7, [0, 0, 0], [1, 0.12, 1]), ...ARK.z.map((z) => pa(cyl(0.17, 0.2, H + 0.4, K.vit, 14), s * (ARK.b / 2 + 0.2), (H + 0.4) / 2, z)));
  // Stängerna med klämmorna fälls upp som bommar när tavlan har fallit. Då är vägen fri, och inget skymmer.
  const bom = S.sak(ihop(bommar).translate(-P0, -H - 0.24, 114.6), 0.05);
  bom.position.set(P0, H + 0.24, -114.6);
  vy.rot.add(bom);
  let uppfalld = +k.halslag.klar;
  // Pärmarna i öppningen, så att ingen kilar in sig bredvid maskinen.
  PARMARNA.z.forEach((z, n) => { for (const s of [-1, 1]) klam_.push(...[0, 1, 2].map((i) => stall(parm(0.54, 2.5 - ((i + n) % 3) * 0.16, 0.66, [K.gron, K.bla, K.gul, K.rosa][(i + n + (s > 0 ? 1 : 0)) % 4]), s * PARMARNA.x, 0, z + (i - 1) * 0.56, (-s * P) / 2))); });
  // Travarna: paket med papper i glada omslag, med lite av varje ovanpå.
  for (const [n, s] of [['traveV', -1], ['traveH', 1]] as const) {
    const q = MOBLER[n], delar: G[] = [], lager = s < 0 ? 5 : 4, h = q.topp / lager;
    for (let i = 0; i < lager; i++) {
      let x = q.x - q.b / 2;
      const antal = 2 + (i % 2), fel = slump(i, s) * 0.3;
      for (let j = 0; j < antal; j++) { const l = q.b / antal; delar.push(stall(ihop([pa(kloss(l - 0.08, h - 0.05, q.d - fel, ['#4f97dd', '#fff3dc', '#ff9f7a', '#8fd0b0', '#ffd257'][(i * 2 + j + (s > 0 ? 1 : 0)) % 5], 0.09), 0, h / 2, 0), pa(lada((l - 0.08) * 0.46, h * 0.52, 0.06, '#fffaf0', 0.05), 0, h / 2, (q.d - fel) / 2 + 0.01), pa(lada((l - 0.08) * 0.3, h * 0.12, 0.03, i % 2 ? K.rod : K.bla, 0.03), 0, h * 0.5, (q.d - fel) / 2 + 0.05)]), x + l / 2, i * h, q.z)); x += l; }
    }
    klam_.push(...delar);
    if (s < 0) klam_.push(stall(tejprulle(0.95, 0.7), q.x + 1.2, q.topp, q.z + 0.5, 0.5), stall(bok(2.4, 0.42, 1.7, K.gron), q.x - 2.4, q.topp, q.z + 0.2, 0.2), stall(bok(2.2, 0.36, 1.6, K.rosa), q.x - 2.3, q.topp + 0.42, q.z + 0.2, -0.1));
    else klam_.push(stall(mugg(0.62, 1.05, '#ff9f8a', '#6b4230'), q.x - 1.6, q.topp, q.z + 0.4, 0.6), stall(bok(2.3, 0.4, 1.7, K.bla), q.x + 1.7, q.topp, q.z + 0.1, -0.15));
  }
  // Bakom travarna går det att gå, så de får titthål.
  skarm(vy, -115.3, 7, klam_);
  // Tavlan: barnets traktor, målad direkt på kartongen. Hålen kommer mitt i hjulen.
  const tavla = new THREE.Group(), form = new THREE.Shape([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2((x * PAPPER.b) / 2, y * PAPPER.h)));
  const skiva = (hal: boolean) => { const s = form.clone(); if (hal) s.holes.push(...PAPPER.hal.map((q) => new THREE.Path().absarc(q.x, q.y, q.r, 0, P * 2, true) as THREE.Path)); const e = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 30 }); return farga(e.translate(0, 0, -0.08), '#d8a873'); };
  const [hel, slagen] = [skiva(false), skiva(true)].map((q) => { const s = S.sak(q, 0.06); tavla.add(s); return s; });
  const bilden = new THREE.MeshToonMaterial({ map: ritaTavla(PAPPER.b, PAPPER.h, PAPPER.hal), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const yta = (hal: boolean) => { const s = form.clone(); if (hal) s.holes.push(...PAPPER.hal.map((q) => new THREE.Path().absarc(q.x, q.y, q.r + 0.01, 0, P * 2, true) as THREE.Path)); const e = new THREE.ShapeGeometry(s, 30), p = e.attributes.position, uv = e.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / PAPPER.b + 0.5, p.getY(i) / PAPPER.h); const m = new THREE.Mesh(e.translate(0, 0, 0.09), bilden); m.receiveShadow = true; return m; };
  hel.add(yta(false));
  slagen.add(yta(true));
  // Foten på baksidan, som ett ställ.
  tavla.add(S.sak(ihop([-2.8, 2.8].map((x) => pa(lada(0.24, 2.6, 0.12, '#b98a58', 0.05), x, 1.3, -0.5, [0.32, 0, 0]))), 0.045));
  tavla.position.set(0, 0, PAPPER.z);
  vy.rot.add(tavla);
  vy.bitar.push({ g: tavla, z: PAPPER.z, d: 6 });
  // Hjulen som slås ut rullar iväg och lägger sig ner.
  const hjul = PAPPER.hal.map((q) => { const w = new THREE.Group(), v = new THREE.Group(), s = S.sak(farga(new THREE.CylinderGeometry(q.r - 0.03, q.r - 0.03, 0.16, 30).rotateX(P / 2), '#d8a873'), 0.045), e = new THREE.CircleGeometry(q.r - 0.04, 30), p = e.attributes.position, uv = e.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + q.x) / PAPPER.b + 0.5, (p.getY(i) + q.y) / PAPPER.h); v.add(s, new THREE.Mesh(e.translate(0, 0, 0.09), bilden)); w.add(v); vy.rot.add(w); vy.bitar.push({ g: w, z: PAPPER.z, d: 6 }); return { w, v, q }; });

  S.bygg(vy, -112, 18);
  const upp = [new Uppstig(vy.rot, 'skall'), new Uppstig(vy.rot, 'klibb')], over = [knappover(vy, 'skall', 0, 0, 0), knappover(vy, 'klibb', 0, 0, 0)];
  let rull = 0, forrZ = k.halslag.z, tid = [9, 9];
  if (!k.halslag.klar) tid = [-1, -1];
  let hjulT = k.halslag.klar ? 9 : -1;
  return { rita(_b, t, dt) {
    if (!nara(vy, -105, -124)) return;
    const q = k.halslag, v = vy.v;
    g.position.z = q.z;
    rull += (forrZ - q.z) / 0.27;
    forrZ = q.z;
    pennor.forEach((p, i) => { p.position.set(0, 0.29, (i - 1) * 1.5); p.rotation.x = -rull * 0.5 + i; });
    // Skänkeln lutar åt den som trycker, och går ner helt när båda gör det.
    const [a, c] = [mjuk(q.tryck[liten] / 0.3), mjuk(q.tryck[stor] / 0.3)], sats = q.klar && q.sedan > 0.3 ? darr(q.sedan - 0.3, 14, 4) * 0.4 : 0;
    skanken.rotation.x = 0.33 * q.slag - 0.42 * q.dragen + 0.05 * (a + c) - sats;
    skanken.rotation.z = (a - c) * 0.07;
    g.rotation.x = q.plats.includes('skanken') ? darr(q.sedan, 26, 7) * -0.03 : 0;
    kolv.position.z = -1.35 - q.slag * 1.35;
    banor.forEach((e, i) => { tid[i] = q.slagna > i ? (tid[i] < 0 ? 0 : tid[i] + dt) : -1; e.rita(tid[i], t); });
    [liten, stor].forEach((i, n) => {
      const sitter = q.plats[i] === 'skanken', [ux, uz] = q.uppstig(i), h = v.hundar[i], nar = Math.hypot(h.x - ux, h.z - uz) < 1.3;
      upp[n].rita(t, dt, q.redo && i === q.slar && !sitter && !h.ombord && h.z < -100 ? [ux, uz] : null, nar);
      const [x, y, z] = q.sits(i), redo = sitter && q.redo && q.dragen >= INST.kontor.hamster.topp;
      over[n].g.position.set(x, y + (n ? 2.35 : 1.95), z);
      over[n].rita(t, dt, redo && !q.tryck[i], true);
    });
    // Tavlan står, darrar till när hålen kommer, lutar sig och faller.
    const slagenNu = q.slagna > 2;
    hel.visible = !slagenNu;
    slagen.visible = slagenNu;
    tavla.rotation.x = -(P / 2) * q.tavla + (slagenNu && q.tavla < 0.02 ? darr(q.sedan, 24, 3) * 0.05 : 0);
    tavla.position.y = 0.09 * q.tavla;
    uppfalld = q.tavla >= 1 ? Math.min(1, uppfalld + dt / 0.75) : 0;
    bom.rotation.z = fjader(uppfalld, 1.2) * 1.42;
    hjulT = q.klar ? (hjulT < 0 ? 0 : hjulT + dt) : -1;
    hjul.forEach(({ w, v: hv, q: e }, i) => {
      w.visible = hjulT >= 0;
      if (hjulT < 0) return;
      // Ut genom hålet, ett par studsar, en sväng åt sidan och till sist runt, runt tills det ligger ner.
      const s = i ? 1 : -1, f = mjuk(hjulT, 0, 1.5), l = klam((hjulT - 1.15) / 1.3), rullat = f * 5.6, vinkel = s * (0.15 + f * 1.15);
      w.position.set(e.x + s * f ** 2 * (4.4 - Math.abs(e.x)), 0, PAPPER.z - 0.2 - sin(f * P * 0.5) * (i ? 3.9 : 4.6));
      const ner = mjuk(l) * (P / 2 - 0.04), r = e.r;
      w.position.y = Math.max(0.1, r * cos(ner)) + Math.max(0, (e.y - r) * (1 - hjulT * 3)) + Math.abs(sin(hjulT * 9)) * 0.35 * Math.exp(-hjulT * 3);
      w.rotation.set(0, vinkel + P / 2 * f, 0);
      hv.rotation.set(-ner, 0, 0);
      hv.rotation.order = 'YXZ';
      hv.rotation.y = l > 0 && l < 1 ? sin(l * l * 22) * 0.25 * (1 - l) : 0;
      (hv.children[0] as THREE.Object3D).rotation.z = (hv.children[1] as THREE.Object3D).rotation.z = -s * rullat / r * (1 - l * 0.3);
    });
  }, handelse(sc, h) {
    const v = sc.varld;
    if (h.typ === 'kontor:hal') {
      sc.stot(0.55 + (h.nr ?? 0) * 0.2);
      // Konfetti ur båda hålen.
      const fg = (h.nr ?? 0) < 2 ? ['#fffaf0', '#bfe0ee', '#fffaf0'] : ['#d8a873', '#ffc933', '#e63f52'];
      for (const e of PAPPER.hal) for (let i = 0; i < 9; i++) v?.kasta(e.x + (slump(i, 1) - 0.5) * 0.9, 1.4 + (slump(i, 2) - 0.5) * 0.9, h.z - 0.3, (slump(i, 3) - 0.5) * 5, 2 + slump(i, 4) * 3.4, -2.4 - slump(i, 5) * 3.6, fg[i % 3], 1.1 + slump(i, 6) * 0.8);
    }
    if (h.typ === 'kontor:framme') sc.stot(0.12);
    if (h.typ === 'kontor:tavla') {
      sc.stot(0.9);
      for (let i = 0; i < 9; i++) v?.puff((i - 4) * 0.95, 0.2, PAPPER.z - PAPPER.h, '#efe6d6', 3, 2.6);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v?.puff(s * (PAPPER.b / 2 + 0.2), 0.2, PAPPER.z - 0.6 - i * 1.3, '#efe6d6', 3, 2.4);
    }
  } };
}
