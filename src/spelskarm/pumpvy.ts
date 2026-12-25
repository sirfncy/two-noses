import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { gravhogen, JORDEN, kransen, TIPPAD } from '../regler/hogar';
import type { MaskinLage } from '../regler/maskiner';
import { hogform } from './bygget';
import { pumpa } from './avsatser';
import { cyl, farga, hud, ihop, kantad, kontur, konturform, malat, pa, ror, sak, slump, storblad, stra } from './former';
import { halmfarg, liggande } from './halm';
import { sten } from './klippor';
import { Visare } from './pilar';
import { Halvor } from './pumphalvor';
import { Rok } from './rok';
import { Rep } from './slang';
import type { Pensel, Varldsvy } from './varldsvy';

/** Jättepumpan: nergrävd, framgrävd, dragen loss och ivägskjuten, rullande över lerfältet mellan höbalarna och till sist krossad mot ett träd. */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, f: number) => a + (b - a) * f;
const mot = (fran: number, till: number, k: number) => fran + (till - fran) * Math.min(1, k);

/** Pumpan ligger på sidan med skaftet åt höger, så att skårorna löper runt den när den rullar. R är radien och B halva bredden. */
export function jatteform(R: number, B: number): G {
  const c = new THREE.Color(), RIBB = 13, V = 104, M = 26;
  return farga(hud(Array.from({ length: V }, (_, i) => {
    const a = (i / V) * 2 * P, rib = Math.abs(Math.sin((a * RIBB) / 2)) ** 0.6;
    return Array.from({ length: M + 1 }, (_, k): P3 => {
      const v = (k / M) * P, ute = Math.sin(v) ** 0.66, r = R * ute * (1 - 0.075 * (1 - rib) * Math.min(1, ute * 1.3)), x = -Math.cos(v) * B * (1 - 0.3 * Math.max(0, 1 - ute * 2.2));
      return [x, Math.cos(a) * r, Math.sin(a) * r];
    });
  }), false, true), (x, y, z) => {
    const a = Math.atan2(z, y), rib = Math.abs(Math.sin((a * RIBB) / 2)), f = brus(x * 0.7, y * 0.7, z * 0.7), prick = brus(x * 3.4, y * 3.4, z * 3.4);
    return c.set(rib < 0.26 ? '#cf5a14' : prick > 0.72 ? '#ffd08a' : f > 0.58 ? '#ffab42' : f < 0.42 ? '#f08620' : '#ff9a2e');
  });
}
/** Skaftet med en lång ranka som slingrar sig, och ett par blad. Sitter på pumpans högra sida. */
export const skaft = (B: number): G => ihop([
  ror([[-0.3, 0, 0], [0.35, 0.02, 0], [0.85, 0.2, 0.04], [1.2, 0.62, 0.1], [1.25, 1.05, 0.2]], 0.34, '#5f9440', 18), pa(cyl(0.42, 0.95, 0.5, '#4d8a35', 11), 0.1, 0, 0, [0, 0, -P / 2]),
  ror(Array.from({ length: 26 }, (_, i): P3 => { const t = i / 25; return [0.5 + Math.sin(t * 9) * 0.35 * t, -0.1 - t * 1.3, 0.5 + t * 1.6 + Math.cos(t * 9) * 0.4 * t]; }), 0.07, '#6fa83f', 50),
  ...[0.4, 2.2, 4].map((v, i) => { const g = storblad(1.7 - i * 0.2, 0.9, ['#5f9a34', '#79b044', '#4f8a2f'][i]); g.deleteAttribute('vaj'); return pa(g, 0.2, 0, 0, [v, 0, -0.5]); }),
]).translate(B * 0.8, 0, 0);

export function jattepumpan(vy: Varldsvy, pensel: Pensel) {
  const { v } = vy, b = v.bana.rull;
  if (!b) return;
  const q = v.rull, R = b.r, B = R * 0.93, g = new THREE.Group(), klot = new THREE.Group(), drag = v.maskin(b.efter);
  klot.add(sak(jatteform(R, B), 0.09));
  g.add(klot);
  const stjalk = new THREE.Group();
  stjalk.add(sak(skaft(B), 0.05));
  klot.add(stjalk);
  vy.lagg(g, q.x, R, q.z);
  const bit = vy.bitar.at(-1)!, rok = new Rok(), halvor = new Halvor(R, B, skaft(B));
  bit.d = 14;
  vy.lagg(halvor.g, b.vila[0], 0, b.vila[1]);
  vy.bitar.at(-1)!.d = 12;
  const rander = fartrander(R, B);
  vy.rot.add(rok.m, rander.m);
  balarna(vy, b);
  gropen(vy, drag);
  landet(vy, pensel);

  hjalpen(vy);

  // Repet mellan traktorn och pumpan.
  const rep = new Rep(), fast = new THREE.Vector3(), krok = new THREE.Vector3();
  vy.lagg(rep.g, 0, 0, 0);
  const repbit = vy.bitar.at(-1)!;
  Object.assign(repbit, { z: b.z, d: 16 });
  // Jorden som pumpan trycker upp runt sig följer med den hela vägen upp ur gropen. En torva med gräs ligger kvar på toppen tills traktorn rycker loss den.
  const KRAGE = 3.5, krage = new THREE.Group(), torva = new THREE.Group(), jordton = (_x: number, y: number) => (y > 0.36 ? '#a8713f' : y > 0.16 ? '#8f5c33' : '#6b4226');
  krage.add(sak(ihop(Array.from({ length: 24 }, (_, i) => { const a = ((i + slump(i, 41) * 0.5) / 24) * 2 * P, s = 0.72 + slump(i, 42) * 0.5, r = KRAGE + 0.1 + slump(i, 43) * 0.3; return hogform(s, 0.45 + slump(i, 44) * 0.42, i + 3, jordton).translate(Math.sin(a) * r, -0.06, Math.cos(a) * r); })), 0.045));
  torva.add(sak(ihop([hogform(1.95, 0.86, 4, (_x, y) => (y > 0.66 ? '#a8713f' : '#8a5a34')).translate(0, R - 0.56, 0), hogform(0.75, 0.42, 9, (_x, y) => (y > 0.16 ? '#8fb85a' : '#6f9a48')).translate(-0.35, R + 0.08, 0.3), ...Array.from({ length: 9 }, (_, i) => { const g = stra(0.5 + slump(i, 51) * 0.3, (slump(i, 52) - 0.5) * 0.5, i % 2 ? '#7fb04a' : '#95c45c', 0.075); g.deleteAttribute('vaj'); return pa(g, -0.35 + (slump(i, 53) - 0.5) * 0.8, R + 0.34, 0.3 + (slump(i, 54) - 0.5) * 0.7, [0, i, 0]); })]), 0.04));
  klot.add(torva);
  vy.lagg(krage, q.x, 0, q.z);
  const kragbit = vy.bitar.at(-1)!;
  let lz = q.z, lut = 0, sida = 0, stank = 0, spant = 0, hopp = 0, sist = q.undan, ligger = drag.klar ? 0 : 1, smula = 0, slagen = q.small, vingel = 0;
  vy.uppdatera.push((t, dt) => {
    const f = vy.andel, x = mix(q.forr.x, q.x, f), y = mix(q.forr.y, q.y, f), z = mix(q.forr.z, q.z, f), dz = z - lz;
    lz = z;
    bit.z = z;
    // Den rullar precis så långt som den flyttar sig.
    const vinkel = -mix(q.forr.rullat, q.rullat, f) / R;
    const fart = dt ? Math.min(12, Math.abs(dz) / dt) : 0;
    lut = mot(lut, klam(q.sida * 0.02, -0.12, 0.12), dt * 5);
    sida = mot(sida, klam(q.sida * 0.03, -0.18, 0.18), dt * 5);
    // Den smäller in i trädet och går itu. Löven yr ner från kronan.
    if (q.undan === 1 && sist < 1) {
      halvor.krock(vinkel);
      for (let i = 0; i < 30; i++) vy.puff(b.vila[0] + (slump(i, 1) - 0.5) * 10, 6.5 + slump(i, 2) * 4, b.vila[1] - R + (slump(i, 3) - 0.5) * 6, i % 2 ? '#8abb58' : '#5c9c4e', 1, 1.4);
    }
    sist = q.undan;
    g.visible &&= q.undan < 1;
    halvor.g.visible &&= q.undan === 1;
    if (halvor.g.visible && dt) halvor.satt(q.krasch);
    // Smällen från grävmaskinen: den plattas till där skopan träffar.
    if (q.small > slagen + 0.5) hopp = 1;
    slagen = q.small;
    hopp = Math.max(0, hopp - dt * 1.6);
    const gupp = q.rullar ? Math.abs(Math.sin(vinkel * 6.5)) * 0.1 : 0, ryck = drag.nu && drag.f > 0.02 && !drag.klar ? Math.sin(t * 30) * 0.02 : 0;
    g.position.set(x, R + y + gupp + ryck, z);
    jorden(x, y, z, dt);
    // Drar de åt var sitt håll vinglar den.
    vingel = mot(vingel, q.rullar && q.vill[0] * q.vill[1] < 0 ? 1 : 0, dt * 6);
    const v0 = Math.sin(t * 11) * 0.055 * vingel;
    g.rotation.set(0, -sida - q.vinkel, v0 - lut + (q.rullar || q.undan > 0 ? 0 : 0.06));
    klot.rotation.x = vinkel;
    klot.scale.set(1 + hopp * 0.05, 1 - Math.sin(hopp * P) * 0.05, 1 + hopp * 0.05);
    // Leran sprutar bakom den.
    stank -= dt;
    if (fart > 1.5 && stank < 0 && q.rullar && z > b.slut + 6) {
      stank = 0.06;
      const sx = x + (slump(t, 1) - 0.5) * B * 1.3, pz = z + 1.6;
      vy.puff(sx, 0.2, pz, slump(t, 2) > 0.4 ? '#7a4c2c' : '#a9764a', 1, 4);
      if (slump(t, 3) > 0.6) rok.puff(new THREE.Vector3(sx, 0.3, pz + 0.6), [0, 0.5, 1.4], 0.4, 0.9, '#b98a5a');
    }
    rok.steg(dt);
    // Fartränderna kommer med smällen och tonar bort när den rullar i vanlig takt.
    rander.u.kraft.value = mot(rander.u.kraft.value, q.rullar ? Math.min(1, q.small * 1.7) : 0, dt * 9);
    rander.m.visible = rander.u.kraft.value > 0.03;
    rander.u.tid.value = t;
    rander.u.mitt.value.copy(g.position);
    // Repet syns när traktorn är igång och sitter fast tills pumpan är loss.
    const drar = !drag.klar && drag.igang;
    spant = mot(spant, drar && v.hundar.every((h) => h.ombord === drag.m.id) ? 1 : 0, dt * 5);
    rep.g.visible &&= !drag.klar && v.vaken(drag);
    if (rep.g.visible) {
      const [kx, kz] = drag.nos(-3.15), c = R + y, h = Math.max(c < 0 ? 0.75 : 1.1, c * 0.42);
      krok.set(kx, 1.2, kz);
      // Repet sitter på pumpans framsida, en bit ovanför jorden.
      fast.set(x, h, z + Math.sqrt(Math.max(0, R * R - (h - c) ** 2)) * 0.97);
      rep.satt(krok, fast, 0.9 * (1 - spant) + 0.06);
    }
  });

  /** Jordkragen ligger precis där pumpan går ner i marken, så att den alltid ser ut att sitta i jorden. */
  function jorden(x: number, y: number, z: number, dt: number) {
    const snitt = drag.klar ? 0 : Math.sqrt(Math.max(0, 1 - ((R + y) / R) ** 2)), ror = !drag.klar && drag.igang && (drag.f > 0.02 || drag.del > 0);
    krage.visible &&= snitt > 0.05;
    kragbit.z = z;
    krage.position.set(x, 0, z);
    krage.scale.set((B * snitt) / KRAGE + 0.02, 0.55 + 0.5 * snitt + (ror ? 0.25 : 0), (R * snitt) / KRAGE + 0.02);
    // Torvan glider av när traktorn börjar rycka.
    ligger = mot(ligger, ror || drag.klar ? 0 : 1, dt * 2.2);
    torva.visible = ligger > 0.02;
    torva.scale.set(1, 1, 1).multiplyScalar(0.55 + 0.45 * ligger);
    if (!ror || !krage.visible || (smula -= dt) > 0) return;
    smula = 0.07;
    const a = Math.random() * 2 * P, ut = 0.96;
    vy.puff(x + Math.sin(a) * B * snitt * ut, 0.35, z + Math.cos(a) * R * snitt * ut, Math.random() < 0.6 ? '#7a4c2b' : '#a8713f', 2, 3.4);
    if (ligger > 0.1) vy.puff(x - 0.35 + (Math.random() - 0.5) * 2, 2 * R + y, z + 1.2, Math.random() < 0.4 ? '#7fb04a' : '#8a5a34', 2, 2.6);
  }
}

/** Pilarna uppe på pumpan: spring framåt, och styr åt samma håll som vännen eller mot öppningen. */
function hjalpen(vy: Varldsvy) {
  const { v } = vy, b = v.bana.rull!, q = v.rull, visare = v.typer.map((k) => { const p = new Visare(k.formaga); vy.rot.add(p.g); return p; }), stilla = [0, 0], osams = [0, 0];
  vy.uppdatera.push((t, dt) => visare.forEach((p, i) => {
    const h = v.hundar[i], sida = i ? 1 : -1, van = q.vill[i ? 0 : 1], jag = q.vill[i];
    stilla[i] = h.ombord === 'rullen' && q.rullar && !q.springer[i] ? stilla[i] + dt : 0;
    // Vill vännen åt ett håll och den här inte är med på det svänger pumpan knappt.
    osams[i] = q.rullar && Math.abs(van) > 0.5 && van * jag < 0.2 ? osams[i] + dt : 0;
    p.g.position.set(h.x + sida * 0.5, h.y + 2.4, h.z);
    const glugg = b.hinder.find((o) => o.z < q.z), fast = q.fastnat > 0.25 && glugg, ensam = osams[i] > 0.3 && Math.abs(jag) < 0.5;
    p.rita(t, dt, !!fast || ensam || stilla[i] > 1.2, fast ? (glugg!.x < q.x ? P / 2 : -P / 2) : ensam ? (van < 0 ? P / 2 : -P / 2) : 0);
  }));
}

/** Rader av höbalar med öppningar, och lösa balar som går sönder när pumpan rullar över dem. */
function balarna(vy: Varldsvy, b: NonNullable<Varldsvy['v']['bana']['rull']>) {
  const r = 1.45, B = 2.7, plats: { x: number; y: number; z: number; v: number; n: number }[] = [], ut = b.r + 0.9;
  b.hinder.slice(1).forEach((h, k) => {
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const x = h.x + s * (h.rx + ut + B / 2 + i * (B + 0.1));
      if (Math.abs(x) > 20) continue;
      plats.push({ x, y: r, z: h.z + (slump(i, k) - 0.5) * 0.3, v: (slump(i, k + 3) - 0.5) * 0.12, n: -1 });
      if (i % 3 !== 1) plats.push({ x: x + s * 0.5, y: r * 2.86, z: h.z + (slump(i, k + 7) - 0.5) * 0.4, v: (slump(i, k + 5) - 0.5) * 0.2, n: -1 });
    }
  });
  b.kross.forEach(([x, z], n) => plats.push({ x, y: r, z, v: slump(n, 2) * 3, n }));
  // Snörena behöver varken linje eller skugga, så konturen har en egen form och kastar skuggan.
  const form = liggande(r, B, 3), utan = konturform(liggande(r, B, 3, false)), bitar = new Map<number, typeof plats>();
  for (const p of plats) { const k = Math.floor(p.z / 30); bitar.set(k, [...(bitar.get(k) ?? []), p]); }
  const o = new THREE.Object3D(), krossad = vy.v.rull.krossat;
  bitar.forEach((lista, k) => {
    const m = new THREE.InstancedMesh(form, halmfarg, lista.length), kant = new THREE.InstancedMesh(utan, kontur(0.055), lista.length), g = new THREE.Group(), platt: number[] = lista.map((p) => (p.n >= 0 && krossad.has(p.n) ? 1 : 0));
    kant.instanceMatrix = m.instanceMatrix;
    m.receiveShadow = kant.castShadow = true;
    g.add(m, kant);
    vy.rot.add(g);
    vy.bitar.push({ g, z: (k + 0.5) * 30, d: 36 });
    const satt = (i: number) => {
      const p = lista[i], f = platt[i], s = f * f * (3 - 2 * f);
      o.position.set(p.x, mix(p.y, 0.16, s), p.z);
      o.rotation.set(slump(i, k) * 6 * (1 - s), p.v, 0);
      o.scale.set(1 + s * 0.35, 1 - s * 0.88, 1 + s * 0.5);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    };
    lista.forEach((_, i) => satt(i));
    m.computeBoundingSphere();
    kant.boundingSphere = m.boundingSphere;
    vy.uppdatera.push((_, dt) => {
      if (!g.visible) return;
      let andrad = false;
      lista.forEach((p, i) => {
        if (p.n < 0 || platt[i] >= 1 || !krossad.has(p.n)) return;
        if (!platt[i]) for (let j = 0; j < 14; j++) vy.puff(p.x + (slump(j, 1) - 0.5) * 2.4, 0.6 + slump(j, 2), p.z + (slump(j, 3) - 0.5) * 2, j % 2 ? '#f4cd6b' : '#d8a03c', 1, 6);
        platt[i] = Math.min(1, platt[i] + dt * 5);
        satt(i);
        andrad = true;
      });
      if (andrad) m.instanceMatrix.needsUpdate = true;
    });
  });
}

/** Flera högar i en enda form, så att de ritas på en gång. Var och en sjunker ihop för sig, och då skrivs bara dess egna hörn om. */
function samlade(vy: Varldsvy, tag: { x: number; z: number; form: G; kvar: () => number }[]) {
  const form = ihop(tag.map((q) => q.form.clone())), p = (form.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage), zm = tag.reduce((n, q) => n + q.z, 0) / tag.length;
  let fran = 0;
  const hogar = tag.map((q) => { const o = { q, fran, bas: Float32Array.from(q.form.attributes.position.array), s: q.kvar() }; fran += o.bas.length / 3; return o; });
  const lagg = ({ q, fran, bas, s }: (typeof hogar)[number]) => {
    const b = 0.6 + 0.4 * s, h = s > 0.02 ? s : -1;
    for (let i = 0; i < bas.length / 3; i++) p.setXYZ(fran + i, q.x + bas[i * 3] * b, bas[i * 3 + 1] * h - 0.04, q.z - zm + bas[i * 3 + 2] * b);
    p.needsUpdate = true;
  };
  hogar.forEach(lagg);
  vy.lagg(sak(form, 0.055), 0, 0, zm);
  vy.bitar.at(-1)!.d = 8;
  vy.uppdatera.push((_, dt) => hogar.forEach((o) => { const s = mot(o.s, o.q.kvar(), dt * 5); if (s !== o.s) { o.s = s; lagg(o); } }));
}

/** Jorden runt pumpan. Den sjunker undan för varje tag med grävaren, och kvar blir en grop. */
function gropen(vy: Varldsvy, drag: MaskinLage) {
  const b = vy.v.bana.rull!, [x, z] = b.grop, lyft = drag.m.efter ? vy.v.maskin(drag.m.efter) : null, gravare = lyft?.m.efter ? vy.v.maskin(lyft.m.efter) : null;
  if (!lyft || !gravare) return;
  const jord = (_x: number, y: number, r = 1) => (y > r * 0.3 ? '#a8713f' : '#7a4c2b'), g = vy.lagg(new THREE.Group(), x, 0, z), fasta: G[] = [];
  for (const q of kransen(b)) fasta.push(hogform(q.r, q.h, q.fro, (px, y) => jord(px, y, q.r)).translate(q.x - x, -0.05, q.z - z));
  for (let i = 0; i < 9; i++) { const a = slump(i, 5) * 2 * P; fasta.push(pa(sten(0.2 + slump(i, 6) * 0.25, i, '#a99a86'), Math.sin(a) * (b.r + 1.7), 0.1, Math.cos(a) * (b.r + 1.4))); }
  vy.bitar.at(-1)!.d = 16;
  // Jorden som täcker pumpan: en hög för varje tag med grävmaskinen och hjullastaren. För varje hög som försvinner syns mer av den.
  const tag = [gravare, lyft].flatMap((q) => q.m.delar.flatMap((d, i) => (d.gor === 'grav' || d.gor === 'lasta' ? [{ x: d.x, z: d.z, form: hogform(JORDEN.r, JORDEN.h, i + 3 + (q === lyft ? 6 : 0), (px, y) => jord(px, y, 2.4)), kvar: () => (q.klar || q.del > i ? 0 : 1) }] : [])));
  samlade(vy, tag);
  // Hålen ligger där hela tiden, men syns först när högen ovanpå är borta.
  g.add(sak(ihop([...fasta.map((q) => kantad(q)), ...tag.map((q) => kantad(farga(new THREE.CircleGeometry(1.8, 34).rotateX(-P / 2), '#4a2c1b').translate(q.x - x, 0.035, q.z - z), 0))]), 0.055), new THREE.Mesh(pa(farga(new THREE.CircleGeometry(b.r + 1.1, 44).rotateX(-P / 2), '#4a2c1b'), 0, 0.03, 0), malat));
  // Jorden hamnar i två högar vid sidan om: grävmaskinens växer medan den gräver, och hjullastarens när den tippar.
  const tipp = lyft.m.delar.find((d) => d.gor === 'tippa') as { x: number; z: number }, hogar = [{ q: gravare, ...gravhogen(gravare) }, { q: lyft, x: tipp.x, z: tipp.z }];
  hogar.forEach(({ q, x: hx, z: hz }, n) => {
    const over = vy.lagg(sak(hogform(TIPPAD.r, TIPPAD.h, 8 + n, (px, y) => jord(px, y, 1.6)), 0.055), hx, -0.05, hz), mal = () => (q.klar ? 1 : n ? 0 : q.del / q.m.delar.length);
    let s = mal();
    vy.uppdatera.push((_, dt) => {
      s = mot(s, mal(), dt * 3);
      over.visible &&= s > 0.02;
      over.scale.setScalar(Math.max(0.01, s));
    });
  });
}

/** Fartränder efter smällen: breda ljusa penseldrag med mörk kant som släpar efter pumpan, ut mot kameran. Allt i ett ritanrop, och bredsidan är alltid vänd mot bilden. */
function fartrander(R: number, B: number) {
  const N = 20, g = new THREE.InstancedBufferGeometry(), bas = new THREE.PlaneGeometry(1, 2, 14, 1).translate(0.5, 0, 0), rand = new Float32Array(N * 4), u = { tid: { value: 0 }, kraft: { value: 0 }, mitt: { value: new THREE.Vector3() } };
  g.setIndex(bas.index);
  g.setAttribute('position', bas.attributes.position);
  // Runt sidorna och över ryggen, men inte där hundarna står.
  for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, v = -0.62 + ((i >> 1) / (N / 2 - 1)) * 1.72; rand.set([Math.cos(v) * s, Math.sin(v), (i * 0.618) % 1, 4.5 + slump(i, 61) * 4], i * 4); }
  g.setAttribute('rand', new THREE.InstancedBufferAttribute(rand, 4));
  g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 rand;uniform float tid,kraft;uniform vec3 mitt;varying vec2 vU;varying float vK;
void main(){float f=fract(tid*1.7+rand.z),ut=1.1+.3*fract(rand.z*7.3);vU=position.xy;vK=kraft*min(1.,sin(3.1416*f)*1.7);
vec4 mv=modelViewMatrix*vec4(mitt+vec3(rand.x*${B.toFixed(2)}*ut,rand.y*${R.toFixed(2)}*ut,-.6+f*3.2+position.x*rand.w*(.55+.45*kraft)),1.);
vec3 langs=normalize((modelViewMatrix*vec4(0.,0.,1.,0.)).xyz);mv.xyz+=normalize(cross(langs,normalize(mv.xyz)))*position.y*(.15+.09*fract(rand.z*3.7));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 vU;varying float vK;
void main(){float form=smoothstep(0.,.1,vU.x)*pow(1.-vU.x,.75),d=abs(vU.y)/max(.04,form);if(d>1.||vK<.02)discard;
gl_FragColor=vec4(mix(vec3(1.,.99,.95),vec3(.42,.25,.12),smoothstep(.56,.74,d)),vK*mix(.96,.62,smoothstep(.56,.74,d))*(1.-smoothstep(.86,1.,d)));
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  return { m, u };
}

/** Pumplandet på sidorna: vanliga pumpor, rankor och stora blad. */
function landet(vy: Varldsvy, { vaxt, stort, smatt }: Pensel) {
  const b = vy.v.bana, slut = b.rull!.slut;
  for (let z = -244, n = 0; z > slut - 4; z -= 2.6, n++) for (const s of [-1, 1]) {
    const x = s * (b.bredd / 2 + 1.2 + slump(n, s) * 2.4), R = 0.5 + slump(n, s + 3) * 0.75;
    if (n % 3 !== 2) { const p = pumpa(R, n * 2 + s), lagg = (g: G) => g.translate(x, 0, z); vaxt(z, { stort: p.stort.map(lagg), smatt: p.smatt.map(lagg) }); }
    // Rankan slingrar sig vidare till nästa.
    stort(z, ror(Array.from({ length: 8 }, (_, i): P3 => [x + Math.sin(i * 1.3 + n) * 0.6 + s * i * 0.12, 0.08 + 0.1 * Math.abs(Math.sin(i * 1.9)), z - i * 0.42]), 0.06, '#5f9440', 14, 5));
    for (let k = 0; k < 4; k++) { const g = storblad(0.8 + slump(k, n) * 0.6, 0.55, ['#5f9a34', '#79b044', '#4f8a2f'][k % 3], [7, 5]); g.deleteAttribute('vaj'); stort(z, pa(g, x + (slump(k, n + 5) - 0.5) * 3, 0, z + (slump(k, n + 6) - 0.5) * 2.4, [0, slump(k, n) * 6, 0])); }
    for (let k = 0; k < 3; k++) { const px = x + s * (3 + slump(k, n + 9) * 14), pz = z + slump(k, n) * 2; if (n % 2 === 0) smatt(z, pa(stra(0.6, 0.2, '#7fa83c', 0.09), px, 0, pz, [0, k, 0])); if (k === 0 && n % 2) { const p = pumpa(0.55 + slump(n, 4) * 0.6, n); smatt(z, ...p.stort.slice(0, 1).map((g) => g.translate(px, 0, pz))); } }
  }
}
