import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { TungLage } from '../regler/varld';
import { boll, farga, hud, ihop, kontur, konturform, malat, pa, prick, ror, sak, slump } from './former';
import { sten } from './klippor';
import { ljud } from './ljud';
import { Ring, VEMFARG } from './ringar';
import type { Varldsvy } from './varldsvy';

/**
 * Jättesnigeln i Trädgården. Skalet är ett stelt hjul som rullar, tippar och sjunker ner. Kroppen är ett mjukt skinn som läggs om i varje bild,
 * så att den kan krypa in i skalet, sträcka på sig och mumsa på salladen.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
/** En ring av kroppen: var mitten är, halva bredden och halva höjden. */
type Rad = [x: number, y: number, z: number, b: number, h: number];
const P = Math.PI, V3 = THREE.Vector3, UPP = new V3(0, 1, 0), VIT = '#fff6e2', JORD = ['#9a6a3e', '#6b4326', '#7f5230'];
const klam = (v: number) => Math.max(0, Math.min(1, v)), mjuk = (v: number) => { const t = klam(v); return t * t * (3 - 2 * t); };

// ---------- Skalet ----------
/** Ett rör som är hoprullat i VARV varv. Varje varv är VAX gånger större än det innanför. Mynningen ligger åt +x och pekar åt +y, och skalets axel är z. */
const VARV = 3.9, SLUT = VARV * 2 * P, VAX = 1.68, K = 0.285, R = 1.36, TJOCK = 0.97, YTTRE = R / (1 + K);
const storlek = (a: number) => YTTRE * VAX ** ((a - SLUT) / (2 * P));
/** Sista biten vidgas röret inåt, så att mynningen blir rund. */
const vidgning = (a: number) => mjuk((a - SLUT + 2) / 2);
const potens = (v: number) => Math.sign(v) * Math.abs(v) ** 0.88;
/** En punkt på skalet: a är hur långt in i spiralen, f var runt röret (0 = ytterst) och s hur mycket röret är uppblåst just där. */
function punkt(a: number, f: number, s = 1, ut = new V3()) {
  const r = storlek(a), k = (K + 0.1 * vidgning(a)) * r, mitt = r * (1 + K) - k, d = mitt + k * s * potens(Math.cos(f)), v = a - SLUT;
  return ut.set(Math.cos(v) * d, Math.sin(v) * d, (TJOCK - (0.17 * r) / YTTRE + 0.08 * vidgning(a)) * s * potens(Math.sin(f)));
}
/** Bandet ligger ytterst runt det sista varvet, i färgen för den som kan rulla skalet. */
const BAND = 0.24, KANT = 0.31, BANDET = [SLUT - 2 * P + 1.1, SLUT - 0.42];
function skalform(): G {
  const profil: [f: number, farg: 'skal' | 'kant' | 'band'][] = [
    ...[-180, -150, -122, -98, -78, -56, -36].map((g): [number, 'skal'] => [(g * P) / 180, 'skal']), [-KANT, 'skal'], [-KANT, 'kant'], [-BAND, 'kant'], [-BAND, 'band'], [0, 'band'], [BAND, 'band'], [BAND, 'kant'], [KANT, 'kant'], [KANT, 'skal'],
    ...[36, 56, 78, 98, 122, 150, 180].map((g): [number, 'skal'] => [(g * P) / 180, 'skal']),
  ];
  const M = profil.length, N = 112, lage: number[] = [], normal: number[] = [], linje: number[] = [], farg: number[] = [], index: number[] = [];
  const p = new V3(), u = new V3(), v = new V3(), c = new THREE.Color(), d = new THREE.Color(), bas = new THREE.Color('#dd5f80'), inre = new THREE.Color('#ff9d7a'), mork = new THREE.Color('#8d2f55'), strimma = new THREE.Color('#ffe9cf'), gul = new THREE.Color(VEMFARG.klibb), vit = new THREE.Color(VIT);
  for (let i = 0; i <= N; i++) {
    const u0 = i / N, a = 1 + (SLUT - 0.24 - 1) * u0 * (1.45 - 0.45 * u0), sista = a > BANDET[0] && a < BANDET[1];
    profil.forEach(([f, del], j) => {
      punkt(a, f, 1, p);
      u.subVectors(punkt(a + 0.02, f), punkt(a - 0.02, f));
      v.subVectors(punkt(a, f + 0.03), punkt(a, f - 0.03));
      u.cross(v).normalize();
      if (u.dot(v.set(Math.cos(a - SLUT) * Math.cos(f), Math.sin(a - SLUT) * Math.cos(f), Math.sin(f))) < 0) u.negate();
      lage.push(p.x, p.y, p.z);
      normal.push(u.x, u.y, u.z);
      // Tunnare linje nere i skårorna än runt hela skalet.
      const tunn = 1 - 0.72 * mjuk((Math.abs(f) - 1.25) / 0.5);
      linje.push(u.x * tunn, u.y * tunn, u.z * tunn);
      const fint = brus(p.x * 5 + 3, p.y * 5, p.z * 5), g = Math.abs(f);
      if (sista && del !== 'skal') c.copy(del === 'band' ? gul : vit).multiplyScalar(0.96 + 0.08 * fint);
      else {
        // Mörkt i skåran mellan varven, en ljus strimma längs åsen och tunna ränder där skalet har vuxit.
        c.copy(bas).lerp(inre, klam(1.15 - (1.2 * storlek(a)) / YTTRE)).lerp(mork, mjuk((g - 1.85) / 0.7) * 0.9 + 0.16 * mjuk((0.9 - g) / 0.6));
        c.lerp(strimma, 0.85 * mjuk(1 - Math.abs(g - 1.42) / 0.36));
        if (Math.sin(a * 17 + 2 * brus(p.x * 2, p.y * 2, p.z * 2 + 9)) > 0.72) c.lerp(mork, 0.22);
        c.lerp(d.set(fint > 0.5 ? '#ffd9d0' : '#a03a60'), Math.abs(fint - 0.5) * 0.36);
      }
      farg.push(c.r, c.g, c.b);
      if (i < N && j < M - 1 && profil[j + 1][0] !== f) { const q = i * M + j; index.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); }
    });
  }
  const ror_ = new THREE.BufferGeometry();
  for (const [namn, v] of [['position', lage], ['normal', normal], ['kontur', linje], ['color', farg]] as const) ror_.setAttribute(namn, new THREE.Float32BufferAttribute(v, 3));
  ror_.setIndex(index);
  // Läppen runt mynningen buktar ut och viker sig in i mörkret.
  const lapp: [a: number, s: number, f: string][] = [
    [-0.4, 1, '#dd5f80'], [-0.24, 1.03, '#dd5f80'], [-0.13, 1.12, '#ee93a0'], [-0.05, 1.19, '#ffdcc6'], [0.05, 1.21, VIT], [0.13, 1.15, VIT], [0.15, 1.06, VIT], [0.11, 0.98, '#fbe3cb'], [0.02, 0.92, '#c98a8c'], [-0.1, 0.88, '#5b2a40'], [-0.26, 0.85, '#411c2e'], [-0.52, 0.78, '#341528'], [-0.66, 0.4, '#2f1424'], [-0.68, 0.01, '#2f1424'],
  ];
  const krans = hud(lapp.map(([a, s]) => Array.from({ length: 28 }, (_, j): P3 => punkt(SLUT + a, (j / 28) * 2 * P, s).toArray())), true, false), nr = krans.attributes.position.count / lapp.length, ton = new THREE.Float32BufferAttribute(krans.attributes.position.count * 3, 3);
  for (let i = 0; i < krans.attributes.position.count; i++) c.set(lapp[Math.floor(i / nr)][2]).toArray(ton.array as Float32Array, i * 3);
  krans.setAttribute('color', ton);
  const prickar = Array.from({ length: 10 }, (_, i) => { const a = BANDET[0] + ((i + 0.5) / 10) * (BANDET[1] - BANDET[0]), q = punkt(a, 0), n = new V3(Math.cos(a - SLUT), Math.sin(a - SLUT), 0); return prick(q.addScaledVector(n, -0.004), n, 0.092, VIT, 14); });
  // Knoppen i mitten, på båda sidor.
  const knopp = [-1, 1].map((s) => pa(boll(0.2, (_x, _y, z) => (z * s > 0.12 ? '#ffe9cf' : '#ff9d7a'), 12), 0, 0, s * TJOCK * 0.92, [0, 0, 0], [1, 1, 0.7]));
  return ihop([ror_.toNonIndexed(), ...[krans.toNonIndexed(), ...knopp, ...prickar].map(konturform)]);
}
/** Mitten av mynningen. */
const MYNNING = (() => { const a = punkt(SLUT - 0.1, 0), b = punkt(SLUT - 0.1, P); return a.lerp(b, 0.5); })();
/** Punkterna som kan nå marken när skalet ligger, rullar eller tippar. */
const STOD = Array.from({ length: 44 }, (_, i) => SLUT - 0.02 - (i / 44) * 2 * P).flatMap((a) => [0, 0.35, 0.75, 1.15, 1.5].flatMap((f) => [f, -f].map((g) => punkt(a, g))));

// ---------- Kroppen ----------
/** Ett skinn av flera rör i samma form. Rören läggs om i varje bild, med `ring`. */
class Skinn {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage: Float32Array;
  private start: number[] = [];
  constructor(private delar: { n: number; m: number; farg: (i: number, v: number) => THREE.Color }[], kant: number) {
    let antal = 0;
    const index: number[] = [];
    for (const { n, m } of delar) {
      this.start.push(antal);
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = antal + i * m + j, b = antal + i * m + ((j + 1) % m); index.push(a, b, a + m, a + m, b, b + m); }
      antal += n * m;
    }
    this.lage = new Float32Array(antal * 3);
    const farg = new Float32Array(antal * 3), nr = new THREE.BufferAttribute(new Float32Array(antal * 3), 3);
    delar.forEach(({ n, m, farg: f }, d) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f(i, (j / m) * 2 * P).toArray(farg, (this.start[d] + i * m + j) * 3); });
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(farg, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, malat), linje = new THREE.Mesh(this.geo, kontur(kant));
    kropp.castShadow = kropp.receiveShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  /** Ring i i rör d: mitten, åt sidan och uppåt, halva bredden och halva höjden. Inget hamnar under golvet. */
  ring(d: number, i: number, p: THREE.Vector3, sida: THREE.Vector3, upp: THREE.Vector3, b: number, h: number, golv = -9) {
    const { m } = this.delar[d], bas = (this.start[d] + i * m) * 3;
    for (let j = 0; j < m; j++) {
      const v = (j / m) * 2 * P, c = Math.cos(v) * b, s = Math.sin(v) * h;
      this.lage[bas + j * 3] = p.x + sida.x * c + upp.x * s;
      this.lage[bas + j * 3 + 1] = Math.max(golv, p.y + sida.y * c + upp.y * s);
      this.lage[bas + j * 3 + 2] = p.z + sida.z * c + upp.z * s;
    }
  }
  punkt(d: number, i: number, j: number, p: THREE.Vector3) {
    p.toArray(this.lage, (this.start[d] + i * this.delar[d].m + j) * 3);
  }
  klar() {
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}
/** Mjukt genom raderna, t från 0 till antalet rader minus ett. */
function langs(rader: Rad[], t: number, ut: Rad) {
  const i = Math.max(0, Math.min(rader.length - 2, Math.floor(t))), u = Math.max(0, Math.min(1, t - i)), [a, b, c, d] = [rader[Math.max(0, i - 1)], rader[i], rader[i + 1], rader[Math.min(rader.length - 1, i + 2)]];
  for (let k = 0; k < 5; k++) ut[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u);
  return ut;
}

/** En ställning: kroppens rader från svansen till nosen, och var den försvinner in i skalet. */
interface Stallning { rader: Rad[]; in: number }
const RINGAR = 52, HUVUD = 10;
/** Vilken rad ring nummer i hör till. De ligger tätare fram mot huvudet, som är rundast. */
const radvid = (i: number) => { const u = i / (RINGAR - 1); return 13 * u * (1.4 - 0.4 * u); }, HUVUDRING = Array.from({ length: RINGAR }, (_, i) => i).reduce((a, i) => (Math.abs(radvid(i) - HUVUD) < Math.abs(radvid(a) - HUVUD) ? i : a), 0);
/** Mantelns ringar: hur långt ut ur mynningen och hur mycket av den de fyller. */
const MANTEL = [[-0.2, 0.94], [-0.03, 0.93], [0.1, 0.84], [0.2, 0.6], [0.25, 0.3], [0.26, 0.01]] as const;

/** Ett salladshuvud: tre skålar av krusiga blad utanpå varandra, med en rund kärna i mitten. Foten i origo. */
function salladsform(): G {
  const c = new THREE.Color(), mork = new THREE.Color('#5d9c37'), bas = new THREE.Color('#8ccb45'), ljus = new THREE.Color('#dcf08b'), nerv = new THREE.Color('#eef6c0');
  // Upp längs utsidan, över kanten och ner på insidan: hur långt ut och hur högt.
  const PROFIL = [[0.3, 0], [0.72, 0.16], [0.93, 0.44], [0.98, 0.74], [1.14, 1], [1.08, 1.04], [0.9, 0.78], [0.82, 0.46], [0.55, 0.2], [0.02, 0.12]];
  const skal = (r: number, h: number, blad: number, v: number) => {
    const n = 40, kant = (a: number) => 1 - Math.abs(Math.sin((a * blad) / 2 + v)) ** 6;
    const g = hud(PROFIL.map(([kr, kh]) => Array.from({ length: n }, (_, j): P3 => {
      // Bladen möts i en skåra, och kanten krusar sig mer ju högre upp den är.
      const a = (j / n) * 2 * P, krus = kh ** 2 * (0.055 * Math.sin(a * 13 + v * 5) + 0.16 * (kant(a) - 0.75)), d = r * kr * (1 + krus);
      return [Math.cos(a) * d, h * kh * (1 + 0.09 * kh * Math.sin(a * 13 + v * 5 + 1.4) + 0.14 * kh * (kant(a) - 0.75)), Math.sin(a) * d];
    })), true, false);
    return farga(g, (x, y, z) => {
      const a = Math.atan2(z, x), u = klam(y / h);
      return c.copy(mork).lerp(bas, mjuk(u * 1.7)).lerp(ljus, mjuk((u - 0.5) / 0.55) * 0.85).lerp(nerv, Math.abs(Math.cos((a * blad) / 2 + v)) < 0.13 && u < 0.86 ? 0.6 : 0);
    });
  };
  return ihop([skal(0.62, 0.36, 5, 0.3), skal(0.45, 0.5, 4, 1.1), skal(0.29, 0.58, 3, 0.2), pa(boll(0.17, '#e6f5a4', 10), 0, 0.4, 0, [0, 0, 0], [1, 1.1, 1])]);
}
/** Var salladen växer, räknat från skalets plats, och hur stor den är. */
const SALLAD: [x: number, z: number, storlek: number][] = [[2.15, 2.62, 0.92], [3.4, 1.95, 1.05], [3.5, 3.15, 0.86], [4.6, 2.5, 1]], LANDET = [3.35, 2.5];

/** Den lösa jorden vid murens fot, med märket där skalet passar och salladen bredvid. */
function badden(b: Varldsvy, q: TungLage, [x, z]: [number, number]) {
  const r = q.t.r, g = b.lagg(new THREE.Group(), x, 0, z), oval = (R0: number, y: number, f: string, dx = 0, dz = 0, sx = 1, sz = 1) => {
    // Kanten är ojämn, som när någon har grävt.
    const c = new THREE.CircleGeometry(1, 40).rotateX(-P / 2), p = c.attributes.position;
    for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = R0 * (1 + 0.05 * Math.sin(a * 5 + R0) + 0.035 * Math.sin(a * 9 + dx)); p.setXYZ(i, p.getX(i) * k * sx, 0, p.getZ(i) * k * sz); }
    return pa(farga(c, f), dx, y, dz);
  };
  g.add(new THREE.Mesh(ihop([oval(1.5, 0.018, JORD[0], LANDET[0], LANDET[1], 1.42, 0.98), oval(r * 1.42, 0.02, JORD[0]), oval(1.36, 0.028, JORD[2], LANDET[0], LANDET[1], 1.42, 0.98), oval(r * 1.24, 0.032, JORD[1]), oval(r * 1.08, 0.044, JORD[2])]), malat));
  const stenar = Array.from({ length: 15 }, (_, i) => { const a = 1.3 + (i / 14) * (2 * P - 1.15), s = 0.12 + slump(i, 3) * 0.08; return pa(sten(s, i, i % 3 ? '#cfc6b4' : '#b3a894'), Math.cos(a) * r * 1.45, s * 0.3, Math.sin(a) * r * 1.45, [0, i, 0], [1.25, 0.8, 1]); });
  const smul = Array.from({ length: 16 }, (_, i) => { const a = slump(i, 20) * 2 * P, d = r * (0.3 + slump(i, 21)); return pa(boll(0.05 + slump(i, 22) * 0.06, i % 2 ? '#8a5a36' : '#5f3b20', 6), Math.cos(a) * d + (i % 4 ? 0 : LANDET[0]), 0.05, Math.sin(a) * d + (i % 4 ? 0 : LANDET[1]), [0, i, 0], [1.3, 0.7, 1]); });
  g.add(sak(ihop(stenar), 0.03), new THREE.Mesh(ihop(smul), malat));
  const platt = (a: number, c: number, y: number, f: string) => farga(new THREE.RingGeometry(a, c, 40).rotateX(-P / 2).translate(0, y, 0), f);
  const markt = new THREE.Mesh(ihop([platt(r * 0.42, r * 0.84, 0.056, VIT), platt(r * 0.46, r * 0.8, 0.064, VEMFARG.klibb), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * P; return prick(new V3(Math.sin(a) * r * 0.63, 0.064, Math.cos(a) * r * 0.63), UPP, 0.08, VIT); })]), malat);
  // Jorden som trycks upp runt skalet när det sjunker ner.
  const vall = sak(ihop(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * P + slump(i, 30) * 0.12, s = 0.2 + slump(i, 31) * 0.2, d = r * (1.0 + slump(i, 32) * 0.16); return pa(sten(s, i + 40, ['#8a5a36', '#7a4c2c', '#9a6a3e'][i % 3]), Math.cos(a) * d, s * 0.22, Math.sin(a) * d, [0, i, 0], [1.35, 0.85, 1.1]); })), 0.035);
  g.add(markt, vall);
  vall.visible = false;
  let vill = 0, mark_ = 1;
  b.uppdatera.push((t, dt) => {
    const s = q.snigel!, nara = !q.last && (q.knuffas || Math.hypot(q.vx, q.vz) > 0.3) && Math.hypot(q.x - x, q.z - z) < 9;
    vill += ((nara ? 1 : 0) - vill) * Math.min(1, dt * 5);
    mark_ = Math.max(0, Math.min(1, mark_ + (q.last ? -dt * 4 : dt * 4)));
    markt.visible = mark_ > 0.01;
    markt.scale.setScalar(mark_ * (1 + vill * (0.07 + Math.sin(t * 6) * 0.1)));
    vall.visible = s.sjunk > 0.3;
    const upp = mjuk((s.sjunk - 0.3) / 0.6);
    vall.scale.set(0.86 + 0.14 * upp, upp, 0.86 + 0.14 * upp);
  });

  // Salladen: mjuk, så en hund som springer igenom den trycker ner bladen ett ögonblick.
  const form = konturform(salladsform()), m = new THREE.InstancedMesh(form, malat, SALLAD.length), k = new THREE.InstancedMesh(form, kontur(0.03), SALLAD.length), d = new THREE.Object3D(), fjader = SALLAD.map(() => ({ x: 0, v: 0 }));
  k.instanceMatrix = m.instanceMatrix;
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = k.frustumCulled = false;
  g.add(m, k);
  b.uppdatera.push((t, dt) => {
    SALLAD.forEach(([sx, sz, s], i) => {
      const f = fjader[i], tryckt = b.v.hundar.some((h) => h.y < 0.6 && Math.hypot(h.x - x - sx, h.z - z - sz) < 0.75) ? 0.55 : 0;
      f.v += ((tryckt - f.x) * 160 - f.v * 13) * Math.min(dt, 0.03);
      f.x += f.v * Math.min(dt, 0.03);
      d.position.set(sx, 0.02, sz);
      d.rotation.set(0, i * 1.9 + Math.sin(t * 1.1 + i) * 0.03, 0);
      d.scale.set(s * (1 + f.x * 0.45), s * (1 - f.x), s * (1 + f.x * 0.45));
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  /** Snigeln tar en tugga: det närmaste huvudet hoppar till. */
  return () => (fjader[0].v += 2.6);
}

export function jattesnigeln(b: Varldsvy, q: TungLage) {
  const s = q.snigel!, { huvud, topp } = q.t.snigel!, tugga = badden(b, q, q.t.plats!);
  const g = b.lagg(new THREE.Group(), q.x, 0, q.z), bit = b.bitar.at(-1)!;
  const skal = sak(skalform(), 0.06);
  g.add(skal);

  // ---------- Skalets lägen ----------
  const yaw = Math.atan2(huvud[0], huvud[1]), FRAM = new V3(Math.sin(yaw), 0, Math.cos(yaw)), SIDA = new V3().crossVectors(UPP, FRAM), Z = new V3(0, 0, 1), tq = new THREE.Quaternion(), tv = new V3(), tm = new THREE.Matrix4();
  /** Skalet står på högkant längs kroppen. var_ är var mynningen sitter (0 = längst fram, uppåt räknat) och lut hur mycket det lutar bort från kameran. */
  const staende = (var_: number, lut: number) => new THREE.Quaternion().setFromAxisAngle(FRAM, -lut).multiply(new THREE.Quaternion().setFromRotationMatrix(tm.makeBasis(FRAM, UPP, new V3().crossVectors(FRAM, UPP)))).multiply(new THREE.Quaternion().setFromAxisAngle(Z, var_));
  const UTE = staende(-1.35, 0.4), INNE = staende(-0.62, 0.22);
  /** Liggande, med spiralen uppåt. Mynningen är framtill och pekar åt höger. */
  const LIGGER = new THREE.Quaternion().setFromRotationMatrix(tm.makeBasis(new V3(0.36, 0, 0.933), new V3(0.933, 0, -0.36), UPP));
  /** Så lågt når skalet under sin mitt när det är vridet så här. */
  const stod = (v: THREE.Quaternion) => { const { x, y, z, w } = v, a = 2 * (x * y + w * z), c = 1 - 2 * (x * x + z * z), d = 2 * (y * z - w * x); let l = 0; for (const p of STOD) l = Math.min(l, a * p.x + c * p.y + d * p.z); return -l; };
  const vrid = s.sjunk > 0 ? LIGGER.clone() : UTE.clone();

  // ---------- Kroppen ----------
  const ute: Stallning = { in: 4.4, rader: ([
    [-2.4, 0.02, 0.02, 0.02], [-1.95, 0.1, 0.2, 0.1], [-1.45, 0.17, 0.37, 0.17], [-0.85, 0.26, 0.52, 0.27], [-0.2, 0.36, 0.64, 0.38], [0.42, 0.41, 0.68, 0.44], [0.95, 0.47, 0.62, 0.44],
    [1.33, 0.72, 0.52, 0.42], [1.52, 1.07, 0.47, 0.41], [1.66, 1.4, 0.52, 0.47], [1.92, 1.63, 0.61, 0.53], [2.2, 1.765, 0.545, 0.475], [2.41, 1.865, 0.36, 0.31], [2.51, 1.91, 0.001, 0.001],
  ] as [number, number, number, number][]).map(([f, y, w, h]): Rad => [FRAM.x * f, y, FRAM.z * f, w, h]) };
  /** Hemma vid salladen: halsen svänger ut ur mynningen och upp, och huvudet ser ut över salladen. Huvudet är som ute, fast LITEN gånger så stort. */
  const LITEN = 0.92, hemma: Stallning = { in: 0, rader: ([
    [-0.21, 0.42, 0.9, 0.3, 0.36], [0.02, 0.42, 0.93, 0.33, 0.38], [0.25, 0.43, 0.91, 0.35, 0.4], [0.48, 0.46, 0.86, 0.36, 0.41], [0.72, 0.53, 0.82, 0.37, 0.41], [0.95, 0.64, 0.84, 0.375, 0.4], [1.16, 0.77, 0.92, 0.385, 0.39],
    [1.32, 0.88, 1.02, 0.41, 0.4], [1.44, 0.93, 1.13, 0.478, 0.432], [1.54, 0.965, 1.26, 0.53, 0.465], [1.62, 1.0, 1.4, 0.561, 0.488], [1.734, 1.094, 1.645, 0.501, 0.437], [1.819, 1.164, 1.828, 0.331, 0.285], [1.859, 1.197, 1.914, 0.001, 0.001],
  ] as Rad[]) };
  const hy = new THREE.Color('#ffd6b0'), rygg = new THREE.Color('#f3a985'), flack = new THREE.Color('#dd8068'), sula = new THREE.Color('#fff1da'), mantel = new THREE.Color('#f7b795'), c = new THREE.Color();
  const skinn = new Skinn([
    { n: RINGAR, m: 22, farg: (i, v) => {
      const u = Math.sin(v), f = brus(radvid(i) * 2.05 + 4, Math.cos(v) * 2.1 + 7, u * 1.6), fram = klam(radvid(i) - 9.2);
      c.copy(hy).lerp(rygg, mjuk((u - 0.1) / 0.8) * 0.75 * (1 - fram * 0.7)).lerp(sula, mjuk((-u - 0.25) / 0.35));
      if (u > -0.2 && f > 0.6) c.lerp(flack, 0.6 * (1 - fram * 0.6));
      return c;
    } },
    // Ögonskaften, och manteln som fyller mynningen så länge snigeln är ute.
    ...[0, 1].map(() => ({ n: 9, m: 9, farg: (i: number) => c.copy(hy).lerp(rygg, i / 9) })),
    { n: MANTEL.length, m: 20, farg: (i: number) => c.copy(rygg).lerp(mantel, i / 3) },
  ], 0.045);
  g.add(skinn.g);
  // Ögonen är likadana och delar på ett ritanrop, och ögonlocken på ett till.
  const oga = konturform(ihop([boll(0.27, '#fffdf6', 18), pa(boll(0.165, '#2b1c29', 14), 0, 0, 0.17, [0, 0, 0], [1, 1.06, 0.68]), pa(boll(0.055, '#ffffff', 7), 0.065, 0.075, 0.265), pa(boll(0.028, '#ffffff', 6), -0.055, -0.06, 0.27)]));
  const ogon = new THREE.InstancedMesh(oga, malat, 2), ogonkant = new THREE.InstancedMesh(oga, kontur(0.042), 2);
  ogonkant.instanceMatrix = ogon.instanceMatrix;
  const lock = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(0.288, 16, 8, 0, 2 * P, 0, P * 0.47), (_x, y) => c.copy(hy).lerp(rygg, klam(y * 2.6))), malat, 2);
  for (const m of [ogon, ogonkant, lock]) (m.frustumCulled = false), g.add(m);
  ogon.castShadow = true;
  // Ansiktet ligger an mot huvudets yta: leendet är nedre delen av en ring runt nosen, med kinderna i var sin ände. Origo är mitt i huvudet, med nosen åt +z.
  const pa_huvudet = (() => {
    const mitt = langs(ute.rader, HUVUD, [0, 0, 0, 0, 0]), nos = langs(ute.rader, 12.4, [0, 0, 0, 0, 0]), f = new V3(nos[0] - mitt[0], nos[1] - mitt[1], nos[2] - mitt[2]).normalize(), u = new V3().crossVectors(f, new V3().crossVectors(UPP, f).normalize());
    return (t: number, v: number, ut = 0.012): P3 => {
      const r = langs(ute.rader, t, [0, 0, 0, 0, 0]), d = new V3(r[0] - mitt[0], r[1] - mitt[1], r[2] - mitt[2]);
      return [Math.cos(v) * (r[3] + ut), d.dot(u) + Math.sin(v) * (r[4] + ut), d.dot(f) + ut];
    };
  })();
  const leende = Array.from({ length: 15 }, (_, i) => { const q = i / 7 - 1; return pa_huvudet(11.52 - 0.12 * q * q, -P / 2 + q * 1.12); });
  const ansikte = new THREE.Mesh(ihop([
    ror(leende, 0.03, '#8d3648', 26, 6), ...[leende[0], leende[14]].map((p) => pa(boll(0.05, '#8d3648', 8), ...p)),
    ...[-1, 1].map((k) => { const p = new V3(...pa_huvudet(11.05, -P / 2 + k * 1.62, 0)); return prick(p, p.clone().normalize(), 0.13, '#ff9a92', 12); }),
  ]), malat);
  g.add(ansikte);
  const ring = new Ring(1.75, 'skall', 'klick');
  ring.g.position.set(huvud[0] * 0.78, 0.09, huvud[1] * 0.8);
  g.add(ring.g);

  // ---------- Rörelserna ----------
  const bas = Array.from({ length: RINGAR }, (): Rad => [0, 0, 0, 0, 0]), punkter = bas.map(() => new V3()), fram = new V3(), sida = new V3(), upp = new V3(), HF = new V3(), HS = new V3(), HU = new V3(), HP = new V3(), rot = new V3(), spets = new V3(), mal = new V3(), p = new V3(), d = new THREE.Object3D(), blickar = [new THREE.Quaternion(), new THREE.Quaternion()], varld = new V3();
  /** Mjuka fjädrar: hur skalet gungar, hur långt ögonen är ute och hur mycket huvudet har dragit sig undan. */
  const fjader = (w: number, z: number) => ({ x: 0, v: 0, steg(till: number, dt: number) { for (let n = 0; n < 2; n++) { this.v += ((till - this.x) * w * w - 2 * z * w * this.v) * (dt / 2); this.x += (this.v * dt) / 2; } return this.x; } });
  const gung = fjader(15, 0.2), skaft = fjader(11, 0.42), vand = fjader(5, 0.8), lyft = fjader(20, 0.55);
  skaft.x = s.inne > 0.5 ? 0 : 1;
  lyft.x = s.inne > 0.5 ? 0 : 1;
  let lx = q.x, lz = q.z, rullat = false, stilla = 0, varInne = s.inne, varSjunk = s.sjunk, fran: { v0: number; p0: number; spinn: number; hall: number } | null = null, gomd = s.sjunk >= 1 ? 0 : 1, mumsar = 0, tuggor = 0, blund = 0, kisar = 0, tittar = 0, gick = 0;
  const luta = new THREE.Quaternion(), axel = new V3(), skrapa = new V3();

  b.uppdatera.push((t, rått) => {
    const dt = Math.min(rått, 0.04), dx = q.x - lx, dz = q.z - lz, plan = Math.hypot(dx, dz);
    (lx = q.x), (lz = q.z);
    bit.z = q.z;
    g.position.set(q.x, 0, q.z);
    const hemma_ = s.sjunk >= 1, ut = 1 - s.inne;
    // Reglerna säger hur långt in den är. Ögonen försvinner först och kroppen sist, och tvärtom på väg ut.
    const kropp = mjuk((s.inne - 0.16) / 0.74), nere = mjuk((s.inne - 0.62) / 0.38) ** 2;

    // ---------- Skalet ----------
    if (varInne < 1 && s.inne >= 1) (gung.v = 5.5), (rullat = false), (stilla = 0);
    varInne = s.inne;
    stilla = plan > 1e-4 ? 0 : stilla + dt;
    let hojd: number;
    if (s.sjunk > 0) {
      if (varSjunk <= 0 || (!fran && s.sjunk < 1)) {
        // Den tippar som ett mynt som snurrar färdigt: axeln går runt i en allt mindre cirkel tills den pekar rakt upp.
        axel.set(0, 0, 1).applyQuaternion(vrid);
        const p0 = Math.acos(Math.max(-1, Math.min(1, axel.y))), v0 = Math.atan2(axel.z, axel.x);
        luta.setFromAxisAngle(tv.set(Math.sin(v0), 0, -Math.cos(v0)), p0).multiply(LIGGER).invert().multiply(vrid);
        fran = { v0, p0, spinn: 2 * Math.atan2(luta.z, luta.w), hall: Math.sign(dx || 0.5) };
        if (fran.spinn > P) fran.spinn -= 2 * P;
        if (fran.spinn < -P) fran.spinn += 2 * P;
      }
      if (fran && s.sjunk < 1) {
        const u = s.sjunk, lut = fran.p0 * (1 - mjuk(u * 1.12)) ** 1.1, v = fran.v0 + fran.hall * 7.4 * u * (1 - 0.35 * u);
        vrid.setFromAxisAngle(tv.set(Math.sin(v), 0, -Math.cos(v)), lut).multiply(LIGGER).multiply(tq.setFromAxisAngle(Z, fran.spinn * (1 - mjuk(u * 1.3))));
      } else vrid.copy(LIGGER);
      const slutet = topp - TJOCK * 0.99, sjunker = mjuk((s.sjunk - 0.22) / 0.78);
      hojd = stod(vrid) * (1 - sjunker) + slutet * sjunker;
      // En duns när det lägger sig, och ett litet gung när någon landar på det.
      if (varSjunk < 1 && hemma_) gung.v = 1.6;
    } else {
      if (plan > 1e-5) {
        // Det rullar som ett hjul: runt axeln tvärs över färden, som samtidigt vrids rätt. Det vinglar lite, som ett däck någon knuffar på.
        rullat = true;
        gick += plan;
        vrid.premultiply(tq.setFromAxisAngle(axel.set(dz / plan, 0, -dx / plan), plan / 1.2));
        skrapa.set(0, 0, 1).applyQuaternion(vrid);
        if (skrapa.dot(axel) < 0) axel.negate();
        const vingel = Math.min(1, plan / dt / 2) * 0.24;
        axel.y += Math.sin(gick * 2.1) * vingel;
        axel.addScaledVector(tv.set(dx / plan, 0, dz / plan), Math.cos(gick * 2.1) * vingel * 0.7).normalize();
        vrid.premultiply(tq.identity().slerp(luta.setFromUnitVectors(skrapa, axel), 1 - Math.exp(-plan * 1.9)));
      } else if (!s.radd || !rullat) vrid.slerp(!s.radd || s.inne < 1 ? luta.copy(UTE).slerp(INNE, nere) : INNE, 1 - Math.exp(-dt * (s.radd ? 16 : 5)));
      if (!s.radd && ut > 0.4) rullat = false;
      vrid.normalize();
      hojd = stod(vrid) + lyft.steg(1 - nere, dt) * (0.27 + Math.sin(t * 1.9) * 0.012);
    }
    varSjunk = s.sjunk;
    // Fastsugen: Kåda trycker på, och snigeln kniper ihop ögonen och håller emot.
    const trycker = b.v.hundar.reduce((a, h) => (Math.hypot(a.x - q.x, a.z - q.z) < Math.hypot(h.x - q.x, h.z - q.z) ? a : h)), tl = Math.hypot(q.x - trycker.x, q.z - trycker.z) || 1;
    const emot = Math.exp(-s.haller * 4) * Math.sin(s.haller * 21) * 0.085 * ut, gungar = gung.steg(0, dt) + (s.radd && !hemma_ && b.lockar(q.x, q.z, q.t.r + 1.8, (k) => k.storlek === 'stor') && plan < 1e-4 && stilla > 1.2 ? Math.max(0, Math.sin(t * 5)) * 0.05 : 0);
    skal.quaternion.copy(vrid).premultiply(tq.setFromAxisAngle(axel.set((q.z - trycker.z) / tl, 0, -(q.x - trycker.x) / tl), emot + gungar * (hemma_ ? 0.25 : 1)));
    skal.position.set(((q.x - trycker.x) / tl) * emot * 0.9, hojd, ((q.z - trycker.z) / tl) * emot * 0.9);

    // ---------- Kroppen ----------
    // Hemma duckar den när någon kommer nära huvudet eller landar på skalet.
    const nara = hemma_ && b.v.hundar.some((h) => Math.hypot(h.x - q.x - 1.7, h.z - q.z - 1.6) < 1.45 || Math.hypot(h.x - q.x - 0.9, h.z - q.z - 0.9) < 0.95 || (h.y > topp - 0.25 && Math.hypot(h.x - q.x, h.z - q.z) < 1.7));
    if (hemma_) gomd += ((nara ? 1 : 0) - gomd) * Math.min(1, dt * (nara ? 13 : 2.4));
    const st = hemma_ ? hemma : ute, indragen = hemma_ ? gomd : kropp, syns = indragen < 0.97 && (hemma_ || s.sjunk === 0);
    skinn.g.visible = ansikte.visible = syns;
    if (hemma_ && syns && gomd < 0.05) {
      // Tre tuggor och en paus, om och om igen.
      mumsar += dt;
      if (mumsar > (tuggor % 4 === 3 ? 1.5 : 0.52)) (mumsar = 0), tuggor++, tuggor % 4 && b.lockar(q.x, q.z, 13) && (tugga(), ljud.mums(), b.puff(q.x + 2.1, 0.55, q.z + 2.35, tuggor % 2 ? '#b7e05e' : '#8cc63f', 4, 1.7));
    }
    const nick = hemma_ && tuggor % 4 !== 3 ? Math.sin(Math.min(1, mumsar / 0.44) * P) * 0.24 : 0;
    // Huvudet vrids efter den hund som är närmast.
    const mot = Math.atan2(trycker.x - q.x - HP.x, trycker.z - q.z - HP.z), rakt = Math.atan2(HF.x, HF.z) - vand.x, skillnad = Math.atan2(Math.sin(mot - rakt), Math.cos(mot - rakt));
    vand.steg(hemma_ ? 0 : Math.max(-0.42, Math.min(0.42, skillnad * 0.5)) * ut, dt);
    if (syns) {
      const inne = 1 - indragen;
      for (let i = 0; i < RINGAR; i++) {
        const s0 = radvid(i), r = langs(st.rader, st.in + (s0 - st.in) * inne, bas[i]), eg = langs(st.rader, s0, [0, 0, 0, 0, 0]);
        // Bredden följer med inåt, så att huvudet syns som en knöl hela vägen in.
        const k = 1 - 0.45 * indragen * indragen;
        r[3] = eg[3] * k;
        r[4] = eg[4] * k;
        const f = mjuk((s0 - 6.4) / 3.2) * inne;
        if (!hemma_) {
          const a = vand.x * f, x = r[0] - FRAM.x * 1.1, z = r[2] - FRAM.z * 1.1;
          r[0] = FRAM.x * 1.1 + x * Math.cos(a) + z * Math.sin(a) + SIDA.x * Math.sin(t * 0.9) * 0.05 * f;
          r[2] = FRAM.z * 1.1 - x * Math.sin(a) + z * Math.cos(a) + SIDA.z * Math.sin(t * 0.9) * 0.05 * f;
          r[1] += (Math.sin(t * 1.9 - 0.6) * 0.035 - Math.abs(emot) * 1.4) * f;
          // Vågor som går längs foten.
          r[3] *= 1 + 0.045 * Math.sin(s0 * 3.1 + t * 3.2) * (1 - f);
          r[4] *= 1 + 0.03 * Math.sin(t * 1.9) * (1 - f);
        } else (r[1] -= nick * (1 + Math.max(0, s0 - HUVUD) * 0.62) * f), (r[0] += nick * 0.25 * f), (r[2] += nick * 0.5 * f);
        punkter[i].set(r[0], r[1], r[2]);
      }
      for (let i = 0; i < RINGAR; i++) {
        fram.subVectors(punkter[Math.min(RINGAR - 1, i + 1)], punkter[Math.max(0, i - 1)]);
        if (fram.lengthSq() < 1e-8) fram.copy(FRAM);
        fram.normalize();
        sida.crossVectors(UPP, fram);
        if (sida.lengthSq() < 0.02) sida.copy(SIDA);
        sida.normalize();
        upp.crossVectors(fram, sida);
        skinn.ring(0, i, punkter[i], sida, upp, bas[i][3], bas[i][4], 0.015);
        if (i === HUVUDRING) (HP.copy(punkter[i])), HF.copy(fram), HS.copy(sida), HU.copy(upp);
      }
      MANTEL.forEach(([a, k], i) => { for (let j = 0; j < 20; j++) skinn.punkt(3, i, j, punkt(SLUT + a - indragen * 0.5, (-j / 20) * 2 * P, k * (1 - 0.1 * indragen), p).applyQuaternion(skal.quaternion).add(skal.position)); });
      const huv = 1 - 0.45 * indragen * indragen;
      ansikte.position.copy(HP);
      ansikte.quaternion.setFromRotationMatrix(tm.makeBasis(HS, HU, HF));
      ansikte.scale.setScalar(huv * (hemma_ ? LITEN : 1));
    }

    // ---------- Ögonen ----------
    // De far rakt upp av förvåning precis när någon skäller, och drar sedan ihop sig.
    const hapen = s.radd && s.inne < 0.16 ? 1.28 : 1, uppe = skaft.steg(hemma_ ? (gomd > 0.3 ? 0 : 0.78) : s.radd ? (s.inne < 0.16 ? hapen : 0) : ut > 0.55 ? 1 : 0, dt);
    if ((blund -= dt) < 0) blund = 2.2 + slump(Math.floor(t * 7), 3) * 3.4;
    kisar += ((!hemma_ && s.haller < 0.5 && !s.radd ? 0.86 : 0) - kisar) * Math.min(1, dt * 16);
    // Inne i skalet blinkar två ögon i mörkret, när det har legat stilla ett tag.
    tittar = Math.max(0, Math.min(1, tittar + (s.radd && s.redo && !hemma_ && s.sjunk === 0 && stilla > 1.6 ? dt * 5 : -dt * 9)));
    const hund = (i: number) => b.v.hundar[i] ?? trycker, blink = blund < 0.16 ? Math.sin((blund / 0.16) * P) : 0;
    for (const i of [0, 1]) {
      const sidan = i ? 1 : -1;
      let storlek_ = 1, lockat = Math.max(blink, kisar);
      if (syns) {
        const k = (1 - 0.45 * indragen * indragen) * (hemma_ ? LITEN : 1), grov = k * klam(uppe * 4 - 0.1);
        rot.copy(HP).addScaledVector(HS, sidan * 0.23 * k).addScaledVector(HU, 0.34 * k).addScaledVector(HF, 0.1 * k);
        const l = Math.max(0.02, uppe) * (hemma_ ? 0.95 : 1.12), gunga_ = Math.sin(t * 1.4 + i * 1.7) * 0.07 + (i ? 1 : -1) * emot * 0.6;
        spets.copy(rot).addScaledVector(UPP, l).addScaledVector(HS, sidan * (0.2 * l + 0.06) + gunga_ * l).addScaledVector(HF, 0.1 * l + Math.cos(t * 1.1 + i) * 0.04 * l);
        // Skaftet: rakt upp ur huvudet och sedan ut åt sidan.
        for (let n = 0; n < 9; n++) {
          const u = n / 8;
          p.copy(rot).addScaledVector(UPP, l * u).addScaledVector(tv.subVectors(spets, rot).addScaledVector(UPP, -l), u * u);
          skinn.ring(1 + i, n, p, HS, sida.crossVectors(HS, UPP).negate(), n === 8 ? 0.001 : (0.13 - 0.045 * u) * grov, n === 8 ? 0.001 : (0.13 - 0.045 * u) * grov);
        }
        storlek_ = hapen > 1 ? 1.12 : Math.min(1, 0.35 + uppe * 0.8);
        if (indragen > 0.6) storlek_ *= klam((0.97 - indragen) / 0.37);
      } else {
        spets.copy(MYNNING);
        spets.z += sidan * 0.27;
        spets.y -= 0.06;
        spets.applyQuaternion(skal.quaternion).add(skal.position);
        storlek_ = tittar * 0.78;
        lockat = Math.max(1 - mjuk(tittar * 1.4 - 0.4), blink);
      }
      // Vart ögat tittar: på var sin hund, på salladen när den äter.
      const h = hund(i);
      varld.set(h.x - q.x, h.y + 0.6, h.z - q.z);
      if (hemma_ && (i ? Math.hypot(varld.x, varld.z) > 14 : tuggor % 4 !== 3)) varld.set(2.3, 0.2, 3.2);
      mal.subVectors(varld, spets).normalize();
      // Aldrig längre bakåt än att pupillen syns från hundarnas håll.
      mal.z = Math.max(mal.z, hemma_ ? 0.35 : -0.15);
      if (!syns) mal.lerp(tv.set(0, 1, 0).applyQuaternion(skal.quaternion), 0.55);
      mal.normalize();
      tm.lookAt(mal, tv.set(0, 0, 0), UPP);
      blickar[i].slerp(tq.setFromRotationMatrix(tm), 1 - Math.exp(-dt * 7));
      d.position.copy(spets);
      d.quaternion.copy(blickar[i]);
      d.scale.setScalar(Math.max(0.001, storlek_));
      d.updateMatrix();
      ogon.setMatrixAt(i, d.matrix);
      // Locket ligger fällt bakåt och dras ner över ögat när det blinkar.
      d.quaternion.multiply(tq.setFromAxisAngle(axel.set(1, 0, 0), -1.2 + lockat * 2.3));
      d.updateMatrix();
      lock.setMatrixAt(i, d.matrix);
    }
    ogon.instanceMatrix.needsUpdate = lock.instanceMatrix.needsUpdate = true;
    ogon.visible = ogonkant.visible = lock.visible = syns || tittar > 0.01;
    if (syns) skinn.klar();

    const echo = b.v.hundar.find((_, i) => b.v.typer[i].formaga === 'skall');
    ring.rita(t, dt, { visa: !b.film && !s.radd && s.inne < 0.05 && !q.last, nara: !!echo && Math.hypot(echo.x - q.x, echo.z - q.z) < INST.forma.radie + q.t.r });
  });
}
