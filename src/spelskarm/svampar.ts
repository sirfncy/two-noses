import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen, type Hatt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import type { Bilden } from './kapitelvy';
import { benform, boll, dimma, glsl, hud, kantad, pa, prick, sak, slump, tiden } from './former';
import { Handlingsknapp } from './symbol';
import { tassmarke } from './ringar';
import { ihopLys, Klunga, LJUS, lys, lysmalat, lysmaterial, type Kalla, type Plats, type Sken, vaket, vaken } from './skogsljus';
import { fargaMed, type G, type P3 } from './skogsform';
import type { Varldsvy } from './varldsvy';

/** Svamparna i bokskogen: de som sover tills Echo skäller, de som växer i Kådas päls, och alla små som lyser upp när hundarna går förbi. */
const P = Math.PI, { skog: S } = INST;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
type Ton = [mitt: string, hatt: string, kant: string];
export const TURKOS: Ton = ['#a6fff0', '#4ff0dc', '#1fb8b4'], GUL: Ton = ['#fff0b0', '#ffc24a', '#e88a28'], STARKGUL: Ton = ['#ffee3a', '#ffcf00', '#ff9200'];

interface Svamp { kupol?: number; platt?: number; langd?: number; stam?: [topp: number, fot: number]; ton?: Ton; prickar?: number; varv?: number; fro?: number; fot?: string; prick?: string; boj?: number; /** Färre hörn, för de allra minsta. */ enkel?: boolean }
/**
 * En svamp i ett stycke: foten, skivorna under och hatten. Ovansidan ligger i höjden 0, och måtten är andelar av radien.
 * `platt` är hur platt den är uppe: 2 är en halvboll, och 4 går att stå på.
 */
export function svampform(r: number, { kupol = 0.32, platt = 3.4, langd = 1.7, stam = [0.2, 0.27], ton = TURKOS, prickar = 7, varv = 24, fro = 1, fot = '#7fc7c2', prick: prickton = LJUS.prick, boj = 0, enkel = false }: Svamp = {}): G {
  const [mitt, hatt, kant] = ton.map((f) => new THREE.Color(f)), c = new THREE.Color(), skiva = [new THREE.Color('#fff2df'), new THREE.Color('#bfe9dc')], ben = new THREE.Color(LJUS.fot), nere = new THREE.Color(fot);
  const topp = (x: number) => -kupol + kupol * (1 - Math.min(1, x) ** platt) ** (1 / platt);
  const profil: [number, number][] = [
    [stam[1], -langd], [stam[1] * 0.86, -langd * 0.82], [stam[0] * 1.02, -langd * 0.5], [stam[0], -kupol * 0.86], [0.46, -kupol * 0.84], [0.8, -kupol * 1.02], [0.95, -kupol * 1.1], [1, -kupol * 0.96],
    ...[0.2, 0.4, 0.58, 0.76, 0.9].map((u): [number, number] => { const x = Math.cos(u * P * 0.5); return [x, topp(x)]; }), [0.001, 0],
  ].filter((_, i) => !enkel || ![1, 5, 6, 9, 11].includes(i)) as [number, number][];
  const ojamn = (a: number) => 1 + 0.05 * Math.sin(a * 2 + fro) + 0.03 * Math.sin(a * 3 + fro * 2.3) + 0.018 * Math.sin(a * 5 + fro);
  const g = fargaMed(hud(Array.from({ length: varv }, (_, i) => {
    const a = (i / varv) * 2 * P;
    return profil.map(([x, y], k): P3 => { const u = r * x * (x > 0.3 && k > 3 ? ojamn(a) : 1), n = Math.max(0, -y - kupol) / langd; return [Math.sin(a) * u + boj * r * n * n, y * r, Math.cos(a) * u]; });
  })), (x, y, z, _nx, ny) => {
    const d = Math.hypot(x, z) / r;
    if (y < -kupol * r * 0.8 && d < 0.4) return c.copy(ben).lerp(nere, klam((-y / r - kupol) / langd * 1.3));
    if (ny < -0.1) return c.copy(skiva[Math.round((Math.atan2(x, z) / (2 * P)) * varv + varv) % 2]);
    return d < 0.55 ? c.copy(mitt).lerp(hatt, klam(d / 0.55) ** 1.4) : c.copy(hatt).lerp(kant, klam((d - 0.55) / 0.45) ** 1.6);
  });
  lys(g, (x, y, z) => { const d = Math.hypot(x, z) / r; return y < -kupol * r * 1.02 && d < 0.42 ? 0.5 * Math.exp((y / r + kupol) * 1.4) : y < -kupol * r * 0.95 && d < 0.94 ? 1.25 : 0.86; });
  // Prickarna har ingen kontur. Med en ring runt sig ser de ut som ögon.
  const del = [kantad(g)];
  for (let i = 0; i < prickar; i++) {
    const a = (i / prickar) * 2 * P + slump(fro, i) * 0.7, x = i % 3 ? 0.56 + slump(fro, i + 4) * 0.28 : 0.2 + slump(fro, i + 9) * 0.18, e = 0.01, lut = (topp(x + e) - topp(x - e)) / (2 * e);
    del.push(lys(kantad(prick(new THREE.Vector3(Math.sin(a) * x * r, topp(x) * r, Math.cos(a) * x * r), new THREE.Vector3(-Math.sin(a) * lut, 1, -Math.cos(a) * lut).normalize(), r * (0.07 + slump(fro, i + 2) * 0.055), prickton, enkel ? 4 : 9), 0), 1.15));
  }
  return ihopLys(del);
}

// ---------- Trådarna av ljus ----------
interface Trad { u: { front: { value: number }; kvar: { value: number } }; g: THREE.Object3D }
/** Mycelet mellan klocksvampen och hattarna. Ett skall skickar ut ljuset i trådarna, och det går att följa med blicken. */
function tradar(vy: Varldsvy, bitar: { fran: Hatt | { x: number; z: number }; till: Hatt; bort: number }[], hojd: (x: number, z: number) => number, fro: number): Trad {
  const pos: number[] = [], data: number[] = [], index: number[] = [];
  const band = (p: P3[], bredd: (t: number) => number, bort: number) => {
    let l = 0;
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1, w = bredd(i / (p.length - 1)), n = pos.length / 3;
      if (i) l += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]);
      for (const s of [-1, 1]) pos.push(q[0] - (dz / d) * w * s, q[1], q[2] + (dx / d) * w * s), data.push(bort + l, s);
      if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
    });
  };
  bitar.forEach(({ fran, till, bort }, k) => {
    const dx = till.x - fran.x, dz = till.z - fran.z, l = Math.hypot(dx, dz), n = Math.max(6, Math.ceil(l / 0.32)), nx = -dz / l, nz = dx / l;
    const vid = (t: number, s: number): P3 => { const v = (Math.sin(t * P) * (Math.sin(t * 5 + k * 2 + s) * 0.5 + Math.sin(t * 11 + k + s * 2) * 0.16)) * Math.min(1.4, l * 0.16), x = fran.x + dx * t + nx * v, z = fran.z + dz * t + nz * v; return [x, hojd(x, z), z]; };
    band(Array.from({ length: n + 1 }, (_, i) => vid(i / n, fro)), (t) => 0.075 * (1 - 0.35 * t), bort);
    // Fina trådar som grenar ut sig och tar slut i mossan.
    for (let q = 0; q < Math.max(1, Math.round(l / 1.6)); q++) {
      const t0 = (q + 0.5) / Math.max(1, Math.round(l / 1.6)), [x, , z] = vid(t0, fro), s = q % 2 ? 1 : -1, a = Math.atan2(dx, dz) + s * (0.6 + slump(k, q) * 0.5), L = 0.7 + slump(k, q + 5) * 0.9;
      band(Array.from({ length: 6 }, (_, i): P3 => { const d = (i / 5) * L, v = a - s * (i / 5) * 0.7, px = x + Math.sin(v) * d, pz = z + Math.cos(v) * d; return [px, hojd(px, pz), pz]; }), (t) => 0.045 * (1 - t), bort + t0 * l);
    }
  });
  const u = { tid: tiden, front: { value: 0 }, kvar: { value: 0 }, dn: dimma.nara, dl: dimma.langt }, g = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('data', new THREE.Float32BufferAttribute(data, 2)).setIndex(index), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec2 data;varying vec2 vB;varying float vD;void main(){vB=data;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float tid,front,kvar,dn,dl;varying vec2 vB;varying float vD;
void main(){float k=1.-abs(vB.y),bakom=front-vB.x,tand=smoothstep(0.,.5,bakom)*kvar,huvud=exp(-abs(bakom-.35)*1.6)*kvar,puls=.72+.28*sin(vB.x*2.4-tid*9.);
vec3 f=mix(${glsl('#7fc9c4')},mix(${glsl('#5ff5e2')},${glsl('#f2fffb')},smoothstep(.35,.9,k)),max(tand,huvud));
float a=smoothstep(0.,.55,k)*max(.2,max(tand*puls,huvud*1.4));gl_FragColor=vec4(f,min(1.,a)*(1.-smoothstep(dn,dl,vD)));
#include <colorspace_fragment>
}`,
  }));
  g.geometry.computeBoundingSphere();
  vy.rot.add(g);
  const zs = pos.filter((_, i) => i % 3 === 2);
  vy.bitar.push({ g, z: (Math.min(...zs) + Math.max(...zs)) / 2, d: Math.max(...zs) - Math.min(...zs) });
  return { u, g };
}

// ---------- Klocksvamparna ----------
/** Klockan i ett stycke, med fästet i origo: tunn uppe, veckad och vid nere, och mörkare på utsidan. */
function klockform(r: number, h: number): G {
  const V = 32, ut = new THREE.Color('#36d6c9'), upp = new THREE.Color('#1a9aa0'), rand = new THREE.Color('#d8fff6'), inne = new THREE.Color('#fff4d6'), c = new THREE.Color();
  const profil: [number, number][] = [[0.02, -0.16], [0.4, -0.3], [0.62, -0.62], [0.78, -0.9], [0.95, -1.02], [1.02, -1.04], [0.96, -0.97], [0.76, -0.8], [0.64, -0.55], [0.5, -0.28], [0.3, -0.09], [0.1, -0.01], [0.001, 0]];
  const g = fargaMed(hud(Array.from({ length: V }, (_, i) => { const a = (i / V) * 2 * P, veck = i % 4 === 0 ? 1 : i % 2 ? 0.4 : -0.6; return profil.map(([x, y]): P3 => { const u = x * r * (1 + 0.05 * veck * Math.max(0, -y)), l = -y > 0.88 ? 0.05 * veck : 0; return [Math.sin(a) * u, (y - l) * h, Math.cos(a) * u]; }); })), (x, y, z, nx, ny, nz) => {
    const t = -y / h, utat = nx * x + nz * z;
    if (utat < 0 || (ny < -0.6 && t < 0.99)) return c.copy(inne);
    return t > 0.93 ? c.copy(rand) : c.copy(upp).lerp(ut, klam(t * 1.25));
  });
  lys(g, (_x, y) => 0.5 + klam(-y / h) * 0.75);
  const prickar = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4 + 0.5, t = 0.2 + (i / 15) * 0.62, d = (0.4 + t * 0.4) * r; return lys(prick(new THREE.Vector3(Math.sin(a) * d, -t * h, Math.cos(a) * d), new THREE.Vector3(Math.sin(a), 0.55, Math.cos(a)).normalize(), r * (0.045 + slump(i, 3) * 0.07), LJUS.prick, 8), 1.15); });
  // Kläppen: en droppe av ljus.
  return ihopLys([g, ...prickar, lys(pa(boll(r * 0.2, '#fffbe6', 12), 0, -h * 1.12, 0, [0, 0, 0], [1, 1.25, 1]), 1.5), lys(pa(boll(r * 0.04, '#fff2df', 6), 0, -h * 0.65, 0, [0, 0, 0], [1, 9, 1]), 0.8)]);
}
/** Klockorna på en stjälk var: var foten står, höjden, klockans storlek och åt vilket håll den hänger. */
const KLOCKOR = [[0, 0, 2.5, 0.62, 1], [-0.95, 0.35, 1.5, 0.4, -1], [0.75, 0.6, 1.05, 0.3, 1]] as const;
/** Tre klockor på böjda stjälkar vid varje klocksvamp. Skallet får dem att svänga och lysa. */
function klocksvampar(vy: Varldsvy, ljus: Sken, alla: { plats: [number, number]; kvar: () => number; visa: () => boolean }[]) {
  const platser: Plats[] = alla.flatMap(({ plats: [x, z] }) => KLOCKOR.map(([sx, sz, h, r, vand]): Plats => ({ x: x + sx + vand * r * 1.12, y: h - 0.06, z: z + sz + 0.12, s: r, vrid: 0, vaken: 0 }))), klockor = new Klunga(vy, klockform(1, 1.53), platser, 0.08, { skugga: true });
  const lagen = alla.map(({ plats: [x, z], kvar, visa }, nr) => {
    const form = vaken(ihopLys([
      ...KLOCKOR.map(([sx, sz, h, r, vand]) => lys(fargaStam([[sx, -0.1, sz], [sx - vand * 0.12, h * 0.35, sz], [sx - vand * 0.08, h * 0.68, sz + 0.02], [sx + vand * r * 0.22, h * 0.93, sz + 0.06], [sx + vand * r * 0.72, h * 1.0, sz + 0.1], [sx + vand * r * 1.08, h * 0.955, sz + 0.12]], 0.2 * r), (_x, y) => 0.55 * klam(y / h) ** 2)),
      ...Array.from({ length: 10 }, (_, i) => pa(boll(0.2 + slump(i) * 0.12, i % 2 ? '#4a9c80' : '#3a8069', 9), Math.sin(i * 0.65) * (0.4 + slump(i, 2) * 0.6), 0, 0.15 + Math.cos(i * 0.65) * 0.42, [0, i, 0], [1.3, 0.6, 1])),
    ]), 0);
    vy.lagg(sak(form, 0.045, lysmalat), x, 0, z);
    return { x, z, kvar, visa, form, kalla: ljus.ny({ x: x + 0.4, y: 1.7, z: z + 0.3, golv: 0, r: 3.4, gloria: 2.3, farg: LJUS.svamp, lampa: 8 }), ring: vy.ring(1.75, 'skall', 'klick', x, 0.06, z + 0.2), v: 0, sving: 0, fart: 0, fore: 0, nr };
  });
  vy.uppdatera.push((t, dt) => {
    for (const q of lagen) {
      const k = q.kvar();
      if (k > q.fore + 0.5) q.fart += 7.5;
      q.fore = k;
      // Den lyser hela tiden lite, så att man hittar den, och slocknar i tre steg.
      const mal = k > 1.2 ? 1 : k > 0.6 ? 0.75 : k > 0 ? 0.5 : 0.24 + 0.05 * Math.sin(t * 1.3);
      q.v += (mal - q.v) * Math.min(1, dt * (mal > q.v ? 16 : 7));
      q.fart += (-q.sving * 60 - q.fart * 1.7) * dt;
      q.sving += q.fart * dt;
      const nara = vy.lockar(q.x, q.z, INST.forma.radie, (h) => h.formaga === 'skall');
      KLOCKOR.forEach(([, , , , vand], n) => {
        const p = platser[q.nr * KLOCKOR.length + n];
        p.rull = q.sving * vand * (1 - n * 0.12) + Math.sin(t * 1.4 + n * 2) * (nara && !k ? 0.09 : 0.035);
        p.luta = Math.sin(t * 1.1 + n) * 0.03 + q.sving * 0.25;
        p.vaken = q.v * (1 + 0.1 * Math.sin(t * 5 + n));
      });
      vaken(q.form, q.v);
      q.kalla.styrka = q.v * 0.52;
      q.ring.rita(t, dt, { visa: q.visa() && k < 0.35, nara });
    }
    klockor.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2);
  });
}
const fargaStam = (p: P3[], r: number): G => {
  const kurva = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), c = new THREE.Color(), a = new THREE.Color('#6fb7ae'), b = new THREE.Color('#fff2df');
  const g = new THREE.TubeGeometry(kurva, 18, r, 9), h = Math.max(...p.map((q) => q[1])), u = g.attributes.position, mitt = new THREE.Vector3();
  // Tjockast nere.
  for (let i = 0; i <= 18; i++) { kurva.getPointAt(i / 18, mitt); const s = 1.45 - 0.75 * (i / 18); for (let k = 0; k <= 9; k++) { const n = i * 10 + k; u.setXYZ(n, mitt.x + (u.getX(n) - mitt.x) * s, mitt.y + (u.getY(n) - mitt.y) * s, mitt.z + (u.getZ(n) - mitt.z) * s); } }
  g.computeVertexNormals();
  return fargaMed(g, (_x, y) => c.copy(a).lerp(b, klam(y / h)));
};

// ---------- Allt på plats ----------
/** Stigarna, hissarna och bädden. */
export function stigarna(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), { STRAND } = SKOGEN;
  // Alla hattar i samma ritanrop.
  const alla = s.stigar.flatMap((q) => q.hattar), platser: Plats[] = alla.map((k, i) => ({ x: k.h.x, y: k.h.sover, z: k.h.z, s: k.h.r, vrid: i * 1.7, hojd: 1, vaken: 0 }));
  const hattar = new Klunga(vy, svampform(1, { prickar: 7, langd: 2.9 }), platser, 0.05);
  const kallor = alla.map((k) => ljus.ny({ x: k.h.x, y: 0, z: k.h.z, golv: k.iVatten ? -1.13 : 0, r: k.h.r * (k.iVatten ? 1.7 : 1.9), gloria: k.h.r * (k.iVatten ? 1.35 : 1.75), bak: true, farg: LJUS.svamp, lampa: k.iVatten ? 1.2 : 2.2 }));
  const tradarna = s.stigar.map((q, nr) => {
    const { klocka, badd } = q.s;
    if (!klocka) return null;
    const pa_ = (_x: number, z: number) => (nr === 1 && z < STRAND.kant + 0.1 && z > STRAND.over ? Math.max(-1.12, 0.03 - Math.max(0, STRAND.kant + 0.1 - z) * 2.6) : 0.03);
    return tradar(vy, q.s.hattar.map((h) => { const fran = h.efter === undefined ? null : q.hattar[h.efter]; return { fran: fran ? fran.h : badd ? { x: badd[0], z: badd[1] } : { x: klocka[0], z: klocka[1] }, till: h, bort: fran?.bort ?? q.tillBadden }; }).concat(badd ? [{ fran: { x: klocka[0], z: klocka[1] }, till: { ...q.s.hattar[0], x: badd[0], z: badd[1] }, bort: 0 }] : []), pa_, nr * 3 + 1);
  });
  vy.uppdatera.push((t) => {
    const z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2;
    alla.forEach((k, i) => {
      const q = platser[i], n = k.niva;
      q.y = k.y;
      // På land ligger den platt i mossan tills den reser sig.
      q.hojd = k.iVatten ? 1 : k.h.mjuk ? Math.max(1, k.h.topp / (2.9 * k.h.r)) * (0.94 + 0.06 * n) : 0.34 + 0.66 * n;
      q.vaken = Math.max(k.iVatten ? 0.06 : 0.16, n ** 1.5) * (1 + 0.06 * Math.sin(t * 4 + i));
      kallor[i].y = k.y + 0.1;
      kallor[i].styrka = n * n * (k.iVatten ? 0.24 : 0.5);
    });
    hattar.rita(z);
    s.stigar.forEach((q, nr) => {
      const u = tradarna[nr]?.u;
      if (!u) return;
      u.front.value = q.kvar > 0 ? (S.vaken - q.kvar) * S.ljusfart : 0;
      u.kvar.value = q.kvar > 1.2 ? 1 : q.kvar > 0.6 ? 0.7 : q.kvar > 0 ? 0.4 : 0;
    });
  });
  klocksvampar(vy, ljus, s.stigar.flatMap((q, nr) => (q.s.klocka ? [{ plats: q.s.klocka, kvar: () => q.kvar, visa: () => (nr ? vy.v.hundar.some((h) => h.z > STRAND.kant) : !s.lian.oppen) }] : [])));
  badden(vy, ljus);
}

/** Bädden: små gula svampar som bara växer i klibbig päls. De står som ett stort avtryck av Kådas tass, mitt i vägen. Går hon in i det när de är vakna rullar hon sig, och de följer med. */
function badden(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), stig = s.stigar.find((q) => q.s.badd)!, [x, z, r] = stig.s.badd!;
  // Avtrycket är samma tass som visar vägen i hela spelet. Runt trampdynan och de fyra tårna växer svamparna: mitten, bredden, djupet och hur många.
  const DEL = [[0, 0.26, 0.42, 0.33, 13], [-0.72, -0.28, 0.11, 0.15, 3], [-0.27, -0.7, 0.12, 0.17, 3], [0.27, -0.7, 0.12, 0.17, 3], [0.72, -0.28, 0.11, 0.15, 3]] as const;
  const platser: Plats[] = DEL.flatMap(([dx, dz, b, d, antal], del) => Array.from({ length: antal }, (_, k): Plats => { const i = del * 20 + k, a = k * (del ? 2.09 : 2.4) + del, u = Math.sqrt((k + 0.4) / antal); return { x: x + (dx + Math.sin(a) * u * b) * r, y: 0.17 + slump(i, 4) * 0.12, z: z + (dz + Math.cos(a) * u * d) * r, s: 0.125 + slump(i, 3) * 0.05, vrid: i, vaken: 0 }; })), storlek = platser.map((q) => q.s);
  const alla = new Klunga(vy, svampform(1, { kupol: 0.85, platt: 2.2, langd: 2.4, stam: [0.24, 0.3], ton: GUL, prickar: 5, varv: 12, fot: '#8a9a7a' }), platser, 0.14), avtryck = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('klibb', r * 2), 0.9), 0), lysmalat), x, 0.03, z);
  const kalla = ljus.ny({ x, y: 0.4, z, golv: 0, r: r * 1.8, gloria: 1.6, farg: LJUS.kada, lampa: 4 });
  let v = 0;
  const kvar = platser.map(() => 1);
  vy.uppdatera.push((t, dt) => {
    // Ljuset rinner i tråden från klocksvampen och når hit först. Sedan är bädden vaken tills någon har rullat sig i den.
    const vaknar = stig.vackt && !s.ljus && (!stig.kvar || (S.vaken - stig.kvar) * S.ljusfart > stig.tillBadden), mal = vaknar ? 1 : 0.3, k = vy.v.hundar[vy.v.med('klibb')];
    v += (mal - v) * Math.min(1, dt * (mal > v ? 9 : 3));
    platser.forEach((q, i) => {
      // De som fastnar i pälsen är borta sedan, och några nya knoppar står kvar.
      const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz), mosad = s.rullar > 0 && d < 1.2, viker = s.rullar > 0 ? 0 : klam(1.1 - d) * 0.9;
      kvar[i] += ((mosad ? 0.25 : s.ljus && i % 3 ? 0 : 1) - kvar[i]) * Math.min(1, dt * (mosad ? 12 : 1.5));
      q.s = storlek[i] * (0.3 + 0.7 * kvar[i]) * (1 + 0.07 * v * Math.sin(t * 5 + i));
      // De viker undan för den som går där.
      q.luta = (dz / (d || 1)) * viker;
      q.rull = (-dx / (d || 1)) * viker;
      q.vaken = v;
    });
    vaken(avtryck.geometry, Math.round(v * 20) / 20);
    alla.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2);
    kalla.styrka = v * (s.ljus ? 0.35 : 0.8);
  });
}

/** Var svamparna sitter i pälsen: från nacken och bakåt, och en mellan öronen. Den siste som somnar sitter mitt på ryggen. */
const I_PALSEN: [x: number, z: number, storlek: number, huvud?: boolean][] = [[0.01, -0.09, 1.15], [0.07, -0.02, 0.86, true], [-0.21, 0.15, 1], [0.22, -0.34, 1], [0.21, 0.11, 0.92], [-0.22, -0.3, 0.96], [0, 0.36, 0.8]];
/** Ren, stark färg utan akvarellens gräddton, så att den lyser både mot den vita och den svarta pälsen. */
const starkt = (() => {
  const m = lysmaterial('palsljus'), bas = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    bas.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vColor.rgb*(.94+.14*akv)+vColor.rgb*kantljus*.4,min(1.,vGlod*1.2));\n#include <opaque_fragment>');
  };
  return m;
})();
/** Svamparna i Kådas päls: stora, gula och klart lysande, så att det syns direkt vem som bär ljuset. De studsar lite i varje steg, och somnar en efter en när ljuset tar slut. */
export function palsen(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), i = vy.v.med('klibb'), platser: (Plats & { fot: THREE.Vector3; huvud: boolean; st: number; vak: number; fodd: number })[] = [];
  const marken: Kalla = ljus.ny({ x: 0, y: 0, z: 0, golv: 0, r: S.ljus, gloria: 0, farg: LJUS.kada, lampa: 5 }), runt: Kalla = ljus.ny({ x: 0, y: 0, z: 0, r: 0, gloria: 2.3, bak: true, farg: '#ffb800' });
  let klunga: Klunga | null = null, gang = 0, vaken_ = s.lyser ? 1 : 0;
  vy.uppdatera.push((t, dt) => {
    const h = vy.v.hundar[i], mal = s.lyser ? 0.3 + (0.7 * s.palsen) / S.pals.antal : 0;
    vaken_ += (mal - vaken_) * Math.min(1, dt * 4);
    // I luften skulle det lysa upp ugglans mage mer än något annat.
    const styrka = vaken_ * (h.ombord === 'ugglan' ? 0.35 : 1) * (1 + 0.07 * Math.sin(t * 2.2));
    Object.assign(marken, { x: h.x, y: h.y + 1.9, z: h.z, golv: (vy.v.under(i) ?? -1.13) + 0.01, styrka: styrka * 0.24 });
    Object.assign(runt, { x: h.x, y: h.y + 0.95, z: h.z, mark: vy.v.under(i) ?? -1.13, styrka: styrka * 0.85 });
  });
  let fore = -1;
  return (bild: Bilden, t: number) => {
    const { kropp, huvud } = bild.hundar[i].f, h = vy.v.hundar[i], dt = fore < 0 ? 0 : Math.min(0.1, Math.max(0, t - fore));
    fore = t;
    if (!klunga) {
      const under = new THREE.Vector3(0, -1, 0), strale = new THREE.Raycaster();
      // Fäst där pälsen är: rakt ner från ovan, tills strålen träffar den.
      for (const [dx, dz, st, pa_] of I_PALSEN) {
        const del = (pa_ ? huvud : kropp).children[0] as THREE.Mesh, box = new THREE.Box3().setFromBufferAttribute(del.geometry.attributes.position as THREE.BufferAttribute), matt = box.getSize(new THREE.Vector3()), mitt = box.getCenter(new THREE.Vector3()), mesh = new THREE.Mesh(del.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
        const o = new THREE.Vector3(mitt.x + dx * matt.x * 1.1, box.max.y + 1, pa_ ? -0.02 : mitt.z + dz * matt.z * 0.78);
        strale.set(o, under);
        const [traff] = strale.intersectObject(mesh);
        mesh.material.dispose();
        if (!traff) continue;
        const klar = s.ljus ? 9 : 0;
        platser.push({ x: 0, y: 0, z: 0, s: 0, vaken: 1, q: new THREE.Quaternion(), fot: new THREE.Vector3(o.x, traff.point.y + del.position.y - 0.02, o.z), huvud: !!pa_, st: 0.205 * st, luta: pa_ ? -0.15 : dz * 0.45, rull: -dx * 1.7, vak: 1, fodd: klar });
      }
      klunga = new Klunga(vy, svampform(1, { kupol: 0.8, platt: 2.3, langd: 1.3, stam: [0.3, 0.38], ton: STARKGUL, prickar: 6, varv: 16, fot: '#ffb52e', prick: '#fffbd8' }).translate(0, 1.02, 0) as G, platser, 0.17, { material: starkt });
      klunga.g.matrixAutoUpdate = false;
    }
    const fart = Math.hypot(h.vx, h.vz), springer = h.paMarken ? Math.min(1, fart / 5) : 0, e = new THREE.Euler(), egen = new THREE.Quaternion();
    gang += fart * dt * 2.1;
    huvud.updateMatrix();
    platser.forEach((q, n) => {
      const lyser = n < s.palsen;
      q.fodd = s.ljus ? q.fodd + dt : 0;
      q.vak += ((lyser ? 1 : 0) - q.vak) * Math.min(1, dt * (lyser ? 9 : 4));
      const k = klam((q.fodd - n * 0.07) / 0.3), vaxt = k < 1 ? k * (1 + Math.sin(k * P) * 0.6) : 1, takt = Math.sin(gang + n * 1.9), stuts = springer * (0.5 + 0.5 * takt);
      q.s = q.st * vaxt * (0.5 + 0.5 * q.vak) * (1 + 0.06 * q.vak * Math.sin(t * 2.6 + n * 1.3));
      q.hojd = 1 + springer * takt * 0.16 + (h.paMarken ? 0 : klam(h.vy * 0.03, -0.18, 0.18));
      q.vaken = q.vak * (1 + 0.1 * Math.sin(t * 2.6 + n * 1.3));
      const v = q.fot.clone();
      v.y += stuts * 0.045;
      egen.setFromEuler(e.set((q.luta ?? 0) - springer * 0.12, n * 1.7, (q.rull ?? 0)));
      if (q.huvud) v.applyMatrix4(huvud.matrix), q.q!.copy(huvud.quaternion).multiply(egen);
      else q.q!.copy(egen);
      Object.assign(q, { x: v.x, y: v.y, z: v.z });
    });
    // De följer kroppen men hör till världen, så att de inte följer med till nästa kapitel.
    kropp.updateWorldMatrix(true, false);
    klunga.g.matrix.copy(kropp.matrixWorld);
    klunga.rita(0);
  };
}

/** De gula och blå tecknen på svampen under lianen: här ska Kåda stå, och här trycker man. */
export function hisstecknet(vy: Varldsvy) {
  const s = iSkogen(vy.v), { lian } = s, k = s.stigar[lian.l.stig].hattar[lian.l.hatt], tass = vy.lagg(new THREE.Mesh(tassmarke('klibb', 1.7), lysmalat), k.h.x, 0, k.h.z + 0.1), knapp = new Handlingsknapp('klibb', 0.8);
  vaken(lys(tass.geometry, 0), 0);
  vy.lagg(knapp.g, k.h.x, 4.4, k.h.z + 0.3);
  vy.uppdatera.push((t, dt) => {
    const h = vy.v.hundar[vy.v.med('klibb')], uppe = s.narLianen(h);
    tass.visible = lian.tid < 0 && !lian.klar && !vy.film;
    tass.position.y = k.y + 0.05;
    tass.scale.setScalar(1 + (Math.hypot(h.x - k.h.x, h.z - k.h.z) > 1.2 ? Math.max(0, Math.sin(t * 4)) * 0.12 : 0));
    knapp.g.position.y = lian.y + 0.5;
    knapp.rita(t, dt, lian.tid < 0 && !lian.klar && k.niva > 0.3 && !vy.film, uppe);
  });
}

// ---------- De små ----------
/** Klungor av små svampar längs stigen och vid stammarna. Några lyser alltid svagt, och alla vaknar av ett skall och av ljuset i pälsen. De som står vid en öppning (`jamt`) lyser hela tiden, så att man ser vart vägen går. */
export function smasvampar(vy: Varldsvy, ljus: Sken, platser: [x: number, z: number, s: number, y?: number, jamt?: number][]) {
  const s = iSkogen(vy.v), form = ihopLys(([[0, 0, 0.19, 2.1, 0.85], [0.27, 0.1, 0.13, 1.7, 0.7], [-0.22, 0.13, 0.145, 2.3, 0.95], [0.06, 0.3, 0.09, 1.5, 0.8]] as const).map(([x, z, r, langd, kupol], i) => svampform(r, { kupol, platt: 2.1, langd, stam: [0.2, 0.28], prickar: i ? 2 : 4, varv: i ? 8 : 10, fro: i * 2 + 1, boj: x * 0.4, enkel: true }).translate(x, r * langd - 0.02, z)));
  const alla: Plats[] = platser.map(([x, z, st, y = 0], i) => ({ x, y, z, s: st, vrid: (i * 2.3) % 1.6 - 0.8, vaken: 0 })), klunga = new Klunga(vy, form, alla, 0.03);
  const kallor = alla.map((q) => ljus.ny({ x: q.x, y: q.y + 0.42 * q.s, z: q.z + 0.1, golv: q.y ? undefined : 0, r: 1.1 * q.s, gloria: 0.62 * q.s, farg: LJUS.svamp })), bas = alla.map((_, i) => platser[i][4] ?? (slump(i, 3) < 0.55 ? 0.34 + slump(i, 4) * 0.2 : 0.07)), v = alla.map((_, i) => bas[i]);
  const skall = vy.v.med('skall'), klibb = vy.v.med('klibb');
  let antal = vy.v.hundar[skall].antalFormaga, vag = { x: 0, z: 0, t: 99 };
  vy.uppdatera.push((t, dt) => {
    const h = vy.v.hundar[skall], k = vy.v.hundar[klibb], z = (h.z + k.z) / 2;
    vag.t += dt;
    if (h.antalFormaga !== antal) (antal = h.antalFormaga), (vag = { x: h.x, z: h.z, t: 0 });
    alla.forEach((q, i) => {
      if (Math.abs(q.z - z) > 60) return;
      // Skallet går som en ring genom mossan. Efter ett par sekunder somnar de i tre steg.
      const d = Math.hypot(q.x - vag.x, q.z - vag.z), sen = vag.t - d / 15, av = d < INST.forma.radie + 1.5 && sen > 0 ? (sen < 2.2 ? 1 : sen < 2.8 ? 0.7 : sen < 3.4 ? 0.4 : 0) : 0, pals = s.lyser ? klam((S.ljus + 1 - Math.hypot(q.x - k.x, q.z - k.z)) / 1.6) : 0, mal = Math.max(bas[i] * (1 + 0.18 * Math.sin(t * 0.9 + i * 1.7)), av, pals * 0.85);
      v[i] += (mal - v[i]) * Math.min(1, dt * (mal > v[i] ? 14 : 4));
      const vak = vaket(q.x, q.z);
      q.vaken = v[i] * vak;
      // De sträcker på sig när de vaknar.
      q.hojd = 0.86 + 0.16 * q.vaken + (v[i] > bas[i] + 0.1 ? 0.03 * Math.sin(t * 7 + i) : 0);
      kallor[i].styrka = v[i] * vak * (0.62 - 0.34 * pals);
    });
    klunga.rita(z);
  });
}

// ---------- Svampar som svarar ----------
/** Små bleka svampar som sover i mörkret och svarar på skallet där den rätta vägen går. `nu` säger om de hör till vägen just nu. */
export function svarssvampar(vy: Varldsvy, ljus: Sken, platser: { x: number; z: number; s?: number; nu?: () => boolean; vaken?: () => number }[]) {
  const { ljuset } = iSkogen(vy.v), ton: Svamp['ton'] = ['#eafff4', '#8ff5cf', '#3fcfae'], form = ihopLys(([[0, 0, 0.2, 1.7, 0.95], [0.25, 0.12, 0.13, 1.5, 0.8], [-0.2, 0.16, 0.12, 1.9, 1]] as const).map(([x, z, r, langd, kupol], i) => svampform(r, { kupol, platt: 2.1, langd, stam: [0.24, 0.32], ton, prickar: 2, varv: 11, fro: i * 3 + 20, boj: x * 0.4, enkel: true }).translate(x, r * langd - 0.02, z)));
  const alla: Plats[] = platser.map((q, i) => ({ x: q.x, y: 0, z: q.z, s: (q.s ?? 1) * (1 + slump(i, 6) * 0.25), vrid: slump(i, 7) * 6, vaken: 0 })), klunga = new Klunga(vy, form, alla, 0.03), kallor = alla.map((q) => ljus.ny({ x: q.x, y: 0.42 * q.s, z: q.z + 0.1, golv: 0.01, r: 1.15 * q.s, gloria: 0.75 * q.s, farg: '#7ff7c8', fri: true }));
  vy.uppdatera.push((t, dt) => {
    const z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2;
    alla.forEach((q, i) => {
      if (Math.abs(q.z - z) > 60) return;
      const p = platser[i], mal = Math.max(p.vaken?.() ?? 0, p.nu?.() === false ? 0 : ljuset.skalljus(q.x, q.z));
      q.vaken += (mal - q.vaken) * Math.min(1, dt * (mal > q.vaken ? 16 : 6));
      q.hojd = 0.8 + 0.25 * q.vaken + (q.vaken > 0.4 ? 0.03 * Math.sin(t * 7 + i) : 0);
      kallor[i].styrka = q.vaken * 0.42;
    });
    klunga.rita(z, {}, 36, 12);
  });
}

// ---------- Röksvamparna ----------
/** Så hög är en röksvamp med radien 1. */
const HATTTOPP = 1.52;
/** Runda vita bollar. Springer någon på dem puffar de ut ett moln av lysande damm. */
export function roksvampar(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), c = new THREE.Color(), vit = new THREE.Color('#e9f1ec'), gra = new THREE.Color('#9fb7bd'), hal = new THREE.Color('#5c6b78');
  const form = lys(fargaMed(hud(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * P; return ([[0.34, -0.06], [0.42, 0.12], [0.72, 0.34], [0.95, 0.68], [0.98, 0.98], [0.8, 1.3], [0.45, 1.5], [0.2, 1.57], [0.15, 1.64], [0.09, 1.58], [0.001, 1.5]] as const).map(([x, y]): P3 => { const u = x * (1 + 0.035 * Math.sin(a * 3 + y * 3)); return [Math.sin(a) * u, y, Math.cos(a) * u]; }); })), (x, y, z) => (y > 1.45 && Math.hypot(x, z) < 0.17 ? hal : c.copy(gra).lerp(vit, klam(y / 1.1)))), 0.75);
  // Sist kommer de två stora framför lövvallen, som man hoppar på.
  const { puffar, vall } = SKOGEN, sma = puffar.length, storlek = [...puffar.map((q) => q[2]), ...vall.bollar.map((q) => q[2])], alla: Plats[] = [...puffar, ...vall.bollar].map(([x, z, r], i) => ({ x, y: 0, z, s: r, vrid: i, vaken: 0 })), klunga = new Klunga(vy, form, alla, 0.05, { skugga: true }), moln = alla.map((q) => ljus.ny({ x: q.x, y: q.s * 1.6, z: q.z, golv: 0, r: 1, gloria: 1, farg: '#c9fff2' }));
  vy.uppdatera.push((t) => {
    alla.forEach((q, i) => {
      const stor = i - sma, p = stor < 0 ? s.puffar[i] : s.vall.tid[stor], fjader = p < 1.4 ? Math.exp(-p * 3.2) * Math.cos(p * 17) : 0, nara = vy.lockar(q.x, q.z, 2.6, () => true) && p > 2.2;
      // Den trycks ihop, puffar och sväller upp igen.
      q.hojd = 1 - 0.5 * fjader + (nara ? 0.04 * Math.sin(t * 6 + i) : 0);
      q.s = storlek[i] * (1 + 0.2 * fjader);
      if (stor >= 0) (q.hojd = s.vall.y[stor] / (HATTTOPP * q.s) + (nara && !s.vall.klar ? 0.05 * Math.sin(t * 6 + i) : 0));
      q.vaken = 0.14 + Math.exp(-p * 1.4) * 0.95;
      const m = moln[i], ut = 1 - Math.exp(-p * 2.4);
      // De två stora ligger tätt, och deras ljus får inte blända.
      m.styrka = p < 2.6 ? (stor < 0 ? 0.85 : 0.3) * (1 - p / 2.6) ** 1.3 : 0.1;
      m.gloria = p < 2.6 ? 0.6 + ut * 2.5 : 0.7;
      m.r = p < 2.6 ? 0.8 + ut * 2.3 : 0.9;
      m.y = q.s * 1.6 + (p < 2.6 ? ut * 1.3 : 0);
    });
    klunga.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2);
  });
}

// ---------- Tonsvamparna ----------
export const TONFARG = ['#5ff7dd', '#62d5ff', '#7fb0ff', '#a497ff', '#cf8bff', '#ff93e6'];
/** Sex svampar i en båge, från turkost till rosa. Var och en har sin ton, och låter när någon landar på den. */
export function tonsvampar(vy: Varldsvy, ljus: Sken) {
  const s = iSkogen(vy.v), form = svampform(1, { kupol: 0.34, platt: 3.2, langd: 0.56, stam: [0.42, 0.5], ton: ['#ffffff', '#eef4ff', '#aebcda'], prickar: 6, varv: 22, fot: '#cfd8e6' });
  const alla: Plats[] = SKOGEN.toner.map((q, i) => ({ x: q.x, y: 0.45, z: q.z, s: q.r, vrid: i * 1.3, farg: new THREE.Color(TONFARG[i % 6]), vaken: 0 })), klunga = new Klunga(vy, form, alla, 0.055, { skugga: true });
  const kallor = alla.map((q, i) => ljus.ny({ x: q.x, y: 0.7, z: q.z, golv: 0, r: 1.6, gloria: 1.5, farg: TONFARG[i % 6], lampa: 2 })), ringar = alla.map((q, i) => ljus.ny({ x: q.x, y: 0, z: q.z, golv: 0.01, r: 1, gloria: 0, farg: TONFARG[i % 6] }));
  vy.uppdatera.push((t) => {
    const lockar = vy.lockar(8.5, -214, 7, () => true);
    alla.forEach((q, i) => {
      const p = s.toner[i], fjader = p < 1.6 ? Math.exp(-p * 3.4) * Math.cos(p * 19) : 0;
      // En i taget glimmar till, så att man ser att de hör ihop.
      const vagen = lockar ? Math.max(0, Math.cos(t * 1.6 - i * 0.55)) ** 10 : 0;
      q.hojd = 1 - 0.4 * fjader + vagen * 0.05;
      q.y = 0.45 * q.hojd;
      q.s = SKOGEN.toner[i].r * (1 + 0.1 * fjader);
      q.vaken = 0.5 + 0.18 * vagen + Math.exp(-p * 1.5) * 0.9;
      kallor[i].styrka = 0.26 + vagen * 0.2 + Math.exp(-p * 1.6) * 0.8;
      ringar[i].r = 0.9 + 3.4 * (1 - Math.exp(-p * 1.9));
      ringar[i].styrka = p < 2 ? 0.7 * (1 - p / 2) ** 2 : 0;
    });
    klunga.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2);
  });
}

// ---------- Paraplysvampen ----------
/** Ett ihopfällt paraply med ett guldben under. När båda har studsat på den ihop slår den upp, med skivorna glödande på undersidan. */
export function paraplyet(vy: Varldsvy, ljus: Sken) {
  const { x, z, r, topp } = SKOGEN.paraply, s = iSkogen(vy.v), V = 36, R = 12, g = vy.lagg(new THREE.Group(), x, 0, z), RIBB = 12;
  // Hattens profil från mitten och ut: ihopfälld, halvvägs och uppslagen. Rimman vänder sig utåt i en båge.
  const ihop_ = (u: number): [number, number] => [r * (u < 0.62 ? u / 0.62 : 1 + 0.05 * Math.sin(((u - 0.62) / 0.38) * P)) * (u < 0.62 ? 1 : 1 - 0.06 * ((u - 0.62) / 0.38)), u < 0.62 ? topp - 0.22 * (u / 0.62) ** 5 : topp - 0.22 - ((u - 0.62) / 0.38) * (topp - 0.3)];
  const halv = (u: number): [number, number] => [2.6 * u, 2.5 - 0.35 * u ** 3], uppe = (u: number): [number, number] => [2.45 * Math.sin(u * 1.42) / Math.sin(1.42), 3.5 - 0.95 * (1 - Math.cos(u * 1.42))];
  const index: number[] = [], N = V * (R + 1), kula = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), col = new Float32Array(N * 2 * 3), glod = new Float32Array(N * 2), c = new THREE.Color(), hatten = ['#ffe9b8', '#ff9f6b', '#e0607f'].map((f) => new THREE.Color(f)), under = ['#fff2df', '#ffd7a3'].map((f) => new THREE.Color(f));
  for (let i = 0; i < V; i++) for (let k = 0; k < R; k++) { const a = i * (R + 1) + k, b = ((i + 1) % V) * (R + 1) + k; index.push(a, a + 1, b, b, a + 1, b + 1); index.push(N + a, N + b, N + a + 1, N + b, N + b + 1, N + a + 1); }
  // Kanten håller ihop ovansidan och undersidan.
  for (let i = 0; i < V; i++) { const a = i * (R + 1) + R, b = ((i + 1) % V) * (R + 1) + R; index.push(a, N + a, b, b, N + a, N + b); }
  for (let i = 0; i < V; i++) for (let k = 0; k <= R; k++) {
    const n = i * (R + 1) + k, u = k / R, veck = Math.cos((i / V) * RIBB * 2 * P);
    c.copy(hatten[0]).lerp(hatten[1], klam(u * 1.7)).lerp(hatten[2], klam(u * 1.6 - 0.7)).multiplyScalar(veck < -0.4 && u > 0.2 ? 0.9 : 1).toArray(col, n * 3);
    c.copy(under[i % 2]).toArray(col, (N + n) * 3);
    glod[n] = 0.8;
    glod[N + n] = 1.25;
  }
  // Konturen följer ytans riktning, som ändras i varje bild.
  const nr = new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3);
  kula.setIndex(index).setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(col, 3)).setAttribute('glod', new THREE.BufferAttribute(glod, 1));
  vaken(kula, 0.4);
  const forma = (f: number, tryck: number) => {
    // f går förbi 1 och fjädrar tillbaka.
    const w = 1 - f, B = (a: number, b: number, d: number) => w * w * a + 2 * w * f * b + f * f * d;
    for (let i = 0; i < V; i++) {
      const a = (i / V) * 2 * P, veck = Math.cos(a * RIBB), sx = Math.sin(a), sz = Math.cos(a);
      for (let k = 0; k <= R; k++) {
        const u = k / R, [r0, y0] = ihop_(u), [r1, y1] = halv(u), [r2, y2] = uppe(u), djup = (0.075 * w + 0.03) * veck * Math.min(1, u * 1.6), rr = Math.max(0, B(r0, r1, r2) + djup * (u > 0.5 ? 1 : 0.4)) * (1 + 0.1 * tryck * u), y = B(y0, y1, y2) * (1 - 0.26 * tryck) + 0.05 * veck * u * u * f, n = (i * (R + 1) + k) * 3;
        pos[n] = sx * rr; pos[n + 1] = y; pos[n + 2] = sz * rr;
        pos[N * 3 + n] = sx * rr * 0.985; pos[N * 3 + n + 1] = y - 0.09 * (1 - u * 0.7); pos[N * 3 + n + 2] = sz * rr * 0.985;
      }
    }
    kula.attributes.position.needsUpdate = true;
    kula.computeVertexNormals();
  };
  const hatt = sak(kula, 0.055, lysmalat), prickar = ihopLys(Array.from({ length: 13 }, (_, i) => lys(boll(0.1 + slump(i, 6) * 0.07, '#fff6df', 9), 1.1))), prick0 = Float32Array.from(prickar.attributes.position.array), per = prickar.attributes.position.count / 13;
  // Prickarna följer hatten när den ändrar form.
  const prickMesh = new THREE.Mesh(vaken(prickar, 0.4), lysmalat), prickPlats = Array.from({ length: 13 }, (_, i) => { const u = i < 4 ? 0.22 : 0.45 + slump(i, 8) * 0.16; return [Math.round((slump(i, 2) * 0.6 + i / 13) * V) % V, Math.round(u * R)] as const; });
  const stam = sak(vaken(lys(pa(fargaStam([[0, -0.1, 0], [0.05, 0.9, 0], [-0.04, 2, 0.02], [0, 2.9, 0]], 0.2), 0, 0, 0), (_x, y) => klam(y / 2.6) * 0.5), 0.6), 0.045, lysmalat), krage = sak(vaken(lys(pa(boll(0.36, '#ffe2c0', 14), 0, 0, 0, [0, 0, 0], [1, 0.32, 1]), 0.6), 0.5), 0.04, lysmalat);
  // Benet är inklämt under kanten och sticker ut, tills hatten slår upp.
  const ben = sak(benform('#ffd257'), 0.03);
  ben.scale.setScalar(2.6);
  ben.position.set(0.55, 0.42, r + 0.12);
  g.add(hatt, prickMesh, stam, krage, ben);
  const kalla = ljus.ny({ x, y: 1, z, golv: 0.02, r: 2.6, gloria: 2.2, farg: '#ffb98a', lampa: 5 }), ring = vy.ring(1.05, 'alla', 'hall', x, topp + 0.05, z), skall = vy.v.med('skall');
  let form = -1, f = 0, fart = 0;
  vy.uppdatera.push((t, dt) => {
    const q = s.paraply, nu = vy.v.stegNr * INST.steg, sen = nu - Math.max(...q.studs), slag = q.oppen > 0;
    // En fjäder: hatten far förbi, vrängs lite och faller på plats.
    const antal = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < antal; i++) (fart += ((slag ? 1 : 0) - f) * 210 * (dt / antal) - fart * 9 * (dt / antal)), (f += fart * (dt / antal));
    const nara = vy.lockar(x, z, 5, () => true) && !slag, tryck = sen < 1.2 && !slag ? Math.exp(-sen * 5) * Math.cos(sen * 16) : 0, ny = f + tryck * 7 + (nara ? Math.sin(t * 4.5) * 0.0001 : 0) + (nara ? 1e-4 : 0);
    if (Math.abs(ny - form) > 1e-5) {
      form = ny;
      forma(f, tryck + (nara ? 0.05 * Math.max(0, Math.sin(t * 4.5)) : 0));
      const p = prickar.attributes.position as THREE.BufferAttribute;
      prickPlats.forEach(([i, k], n) => { const m = (i * (R + 1) + k) * 3; for (let v = n * per; v < (n + 1) * per; v++) p.setXYZ(v, prick0[v * 3] + pos[m], prick0[v * 3 + 1] * 0.4 + pos[m + 1] + 0.01, prick0[v * 3 + 2] + pos[m + 2]); });
      p.needsUpdate = true;
    }
    const v = 0.42 + 0.5 * klam(f) + (sen < 1 ? Math.exp(-sen * 3) * 0.6 : 0) + 0.04 * Math.sin(t * 2);
    vaken(kula, v), vaken(prickar, v);
    ben.visible = !vy.v.ben.has(2) && q.oppen < 0.4;
    ben.rotation.set(-0.35, -1.25, 0.12 + (nara ? 0.06 * Math.sin(t * 4.5) : 0));
    // Foten växer upp ur marken när hatten far upp.
    stam.scale.y = klam(0.3 + f * 0.7, 0.3, 1.1);
    krage.position.y = 1.75 * klam(f, 0.1, 1.1);
    krage.visible = f > 0.2;
    kalla.styrka = v * 0.62;
    kalla.y = 1 + 1.4 * klam(f);
    const pa_ = q.studs.map((n) => (nu - n < 0.75 ? 1 : 0));
    ring.g.position.y = pos[1] - topp;
    ring.rita(t, dt, { visa: !slag && !vy.film, nara, haller: pa_.some(Boolean), fyllt: skall === 0 ? [pa_[0], pa_[1]] : [pa_[1], pa_[0]] });
  });
}
