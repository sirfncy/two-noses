import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { KORG, iSkogen, mjukt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { boll, glsl, ihop, malatMaterial, pa, ring, sak, slump, utanSkugga } from './former';
import { HANDTAG, korgen } from './korgen';
import { klotfalt, mala, nat, ruta } from './mjuk';
import { tassmarke } from './ringar';
import { ihopLys, Klunga, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import { boklov, rotform, tvasidig, type G, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Jätteugglan. Hon sover mitt i vägen, sneglar när det prasslar, och lyfter till sist hundarna i en korg under sig. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), blanda = (a: number, b: number, f: number) => a + (b - a) * f;
/** Farten mot ett mål, oberoende av hur ofta det ritas. */
const mot = (nu: number, mal: number, takt: number, dt: number) => nu + (mal - nu) * (1 - Math.exp(-takt * dt));

// ---------- Fjäderdräkten ----------
/** Fjädrarna på kroppen: rundade och lagda som takpannor, med ett litet mörkt streck mitt på dem på magen. `dun` är var de slutar i mjukt dun: på stjärten, som man ser i flykten. */
const fjaderdrakt = (namn: string, dun: string) => malatMaterial(namn, `float dun=${dun},rak=1.-dun;
float rd=vQ.y*1.3+40.,ri=floor(rd),kl=atan(vQ.x,vQ.z)*6.6+mod(ri,2.)*.5,kx=fract(kl)-.5,ky=fract(rd)-.86*(.5-sqrt(max(0.,.25-kx*kx)))-.05;
float ljusare=smoothstep(.3,.02,ky)*step(0.,ky),skugga=(1.-smoothstep(0.,.2,-ky))*step(ky,0.),mage=smoothstep(.36,.46,dot(diffuseColor.rgb,vec3(.333)));
diffuseColor.rgb*=1.+rak*(mix(.42,.2,mage)*ljusare-mix(.5,.34,mage)*skugga);diffuseColor.rgb*=1.-rak*(1.-mage)*.16*step(.5,h3(vec3(floor(kl),ri,2.)));
float tuss=n3(vec3(vQ.x*2.6,vQ.y*1.1,vQ.z*2.6))*.6+n3(vQ*5.2)*.4;diffuseColor.rgb*=1.+dun*(.3+.16*smoothstep(.52,.6,tuss)-.2*smoothstep(.45,.38,tuss));
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#9a6f4a')},mage*rak*.7*(1.-smoothstep(.035,.07,abs(kx)+max(0.,.28-ky)*.12))*smoothstep(.12,.2,ky)*(1.-smoothstep(.42,.52,ky)));`);
const drakt = fjaderdrakt('ugglefjadrar', '0.'), kroppsdrakt = fjaderdrakt('ugglekropp', 'smoothstep(1.5,.7,vQ.y+(n3(vQ*2.2)-.5)*.9)');
const BRUN = '#a5713f', MORK = '#6d4a30', MAGE = '#ffdfa6', LJUS = '#d3a567', ANSIKTE = '#ffeccb';

/** En färg mellan två, i några få steg. */
const blandad = (a: string, b: string, f: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.round(f * 8) / 8).getHexString()}`;

const KROPP: Klot[] = [[[0, 2.75, 0], [0, 4.2, -0.05], 3.2, 2.95, 1.2], [[0, 5.2, 0], [0, 6.3, 0], 2.6, 2.1, 1.4], ...[-1, 1].map((s): Klot => [[s * 1.3, 1.5, 1.5], [s * 1.25, 1, 1.95], 1.25, 0.95, 0.9]), ...[-1, 1].map((s): Klot => [[s * 1.4, 0.55, -0.1], [s * 1.3, 0.3, 0.6], 1.55, 1.5, 0.9]), [[0, 0.42, -0.05], [0, 0.34, 0.45], 1.62, 1.55, 0.7]];
const HUVUD: Klot[] = [[[-1, 0.75, 0], [1, 0.75, 0], 2.2, 2.2, 1], ...[-1, 1].map((s): Klot => [[s * 1.2, 0.3, 0.7], [s * 1.2, 0.5, 0.75], 1.6, 1.55, 0.9])];
/** Ramen runt en mjuk form, med plats för att den buktar ut där delarna smälter ihop. */
const ram = (k: Klot[], m = 0.5): [P3, P3] => { const [a, b] = ruta(k, false); return [a.map((v) => v - m) as P3, b.map((v) => v + m) as P3]; };
const kroppsfalt = klotfalt(KROPP), huvudfalt = klotfalt(HUVUD);
/** Radien på kroppen åt ett håll. */
const bredd = (v: number, y: number) => { let r = 4.4; while (r > 0.2 && kroppsfalt(Math.sin(v) * r, y, Math.cos(v) * r) > 0) r -= 0.03; return r; };
/** Så långt fram ligger ansiktet i punkten x, y. */
const fram = (x: number, y: number) => { let z = 3.4; while (z > -1 && huvudfalt(x, y, z) > 0) z -= 0.02; return z; };

/** En skiva av strålande fjädrar runt ögat. Den följer huvudets form. */
function ansikte(s: number): G {
  const N = 44, R = [0, 0.5, 0.9, 1.25, 1.46, 1.56, 1.66], hoj = [0.16, 0.14, 0.12, 0.12, 0.16, 0.14, -0.05], cx = s * 1.2, cy = 0.5, farg = [new THREE.Color('#c08a54'), new THREE.Color('#dcb888'), new THREE.Color(ANSIKTE), new THREE.Color(ANSIKTE), new THREE.Color(ANSIKTE), new THREE.Color(MORK), new THREE.Color(MORK)], morkare = new THREE.Color('#e3c89c');
  const p = R.map((r, k) => Array.from({ length: N + 1 }, (_, j): P3 => { const a = (j / N) * 2 * P, x = cx + Math.cos(a) * r * (1 + 0.05 * Math.cos(a * 2)), y = cy + Math.sin(a) * r * 1.04; return [x, y, fram(x, y) + hoj[k]]; })), pos: number[] = [], col: number[] = [];
  for (let k = 0; k < R.length - 1; k++) for (let j = 0; j < N; j++) {
    const [a, b, c, d] = [p[k][j], p[k + 1][j], p[k][j + 1], p[k + 1][j + 1]];
    for (const [q, kk] of [[a, k], [b, k + 1], [c, k], [c, k], [b, k + 1], [d, k + 1]] as const) { pos.push(...q); const f = farg[kk].clone(); if (j % 2 && kk > 1 && kk < 5) f.lerp(morkare, 0.8); col.push(f.r, f.g, f.b); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** En fjäder med ränder på tvären. Roten är i origo, den pekar neråt och utsidan är mot +z. */
function fjader(): G {
  const N = 8, pos: number[] = [], col: number[] = [], b = (t: number) => 0.19 * Math.min(1, 0.6 + t * 1.3) * (t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)) : 1), p = (t: number, s: number, y: number): P3 => [s * b(t), -t, 0.05 * (1 - Math.abs(s)) + 0.09 * t * t + y * 0.016], farg = [BRUN, BRUN, '#83573a', BRUN, BRUN, '#83573a', LJUS, '#edcd96'].map((f) => new THREE.Color(f));
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) for (const y of [-1, 1]) {
    const a = p(i / N, 0, y), c = p((i + 1) / N, 0, y), d = p(i / N, s, 0), e = p((i + 1) / N, s, 0);
    pos.push(...(s * y > 0 ? [a, d, c, c, d, e] : [a, c, d, c, e, d]).flat());
    for (let k = 0; k < 6; k++) col.push(...farg[i].clone().multiplyScalar(s > 0 ? 1.08 : 0.94).toArray());
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** Bara läge, normal och färg, så att allt går att slå ihop. */
const rena = (g: G): G => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n); return g.index ? (g.toNonIndexed() as G) : g; };
/** En del av ett klot, vänd mot +z, i en enda färg. */
function kalott(r: number, v: number, f: string, n = 7): G {
  const q = new THREE.SphereGeometry(r, 32, n, 0, 2 * P, 0, v).rotateX(P / 2).toNonIndexed(), c = new THREE.Color(f).toArray();
  q.deleteAttribute('uv');
  return q.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: q.attributes.position.count * 3 }, (_, i) => c[i % 3]), 3));
}
/** Ett ögonlock: halva klotet, det övre eller det undre, lite mörkare vid kanten. */
function locket(r: number, tak: boolean): G {
  const q = new THREE.SphereGeometry(r, 36, 12, 0, 2 * P, 0, P / 2).toNonIndexed();
  if (!tak) q.rotateX(P);
  q.deleteAttribute('uv');
  const n = q.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) c.set(Math.abs(q.attributes.position.getY(i)) < 0.2 ? '#a9794a' : tak ? '#cfa56f' : '#dfbf8e').toArray(a, i * 3);
  return q.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
/** En klofot: tre tår framåt och svarta klor. */
function klofot(): G {
  const tar = [-0.42, 0, 0.42], lista: Klot[] = [[[0, 0.5, -0.3], [0, 0.34, 0.05], 0.42, 0.36, 0.3], ...tar.map((x): Klot => [[x * 0.5, 0.3, 0.1], [x * 1.7, 0.24, 0.95 - Math.abs(x) * 0.4], 0.27, 0.2, 0.16])];
  return ihop([mala(nat(klotfalt(lista), ram(lista, 0.15), 0.11), (_x, y) => (y > 0.36 ? '#eab25a' : '#d3913c')), ...tar.map((x) => { const d = Math.abs(x) * 0.4; return rotform([[x * 1.7, 0.3, 1.02 - d], [x * 1.8, 0.26, 1.24 - d], [x * 1.85, 0.02, 1.38 - d]], (t) => 0.12 * (1 - t * 0.85), { n: 5, sidor: 6, ton: '#43313c', mossa: 0 }); })].map(rena));
}

// ---------- Vingarna ----------
/** Fyra rader fjädrar på varje vinge, från täckarna närmast armen till de långa vingpennorna: antal, längd, bredd och höjd på kroppen när den är hopfälld. */
const RADER = [[8, 1.3, 1.5, 6.05], [10, 1.75, 1.7, 5.3], [12, 2.35, 2.2, 4.25], [14, 3.1, 2.9, 3.15]] as const, SPANN = 9.6;
interface Penna { s: number; rad: number; u: number; p0: THREE.Vector3; q0: THREE.Quaternion; langd: number; bred: number }
const bas = new THREE.Matrix4(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), e3 = new THREE.Vector3();
/** Vridningen som lägger fjäderns längd åt ett håll och dess utsida åt ett annat. */
const vridning = (dit: THREE.Vector3, ut: THREE.Vector3, q: THREE.Quaternion) => { e2.copy(dit).negate().normalize(); e3.copy(ut).addScaledVector(e2, -ut.dot(e2)).normalize(); e1.crossVectors(e2, e3); return q.setFromRotationMatrix(bas.makeBasis(e1, e2, e3)); };
function pennor(): Penna[] {
  const ut: Penna[] = [];
  for (const s of [-1, 1]) RADER.forEach(([n, l, b, y], rad) => {
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1), v = blanda(0.86, 2.5, u), hojd = y - 0.5 * u * u, r = bredd(v, hojd) + 0.1 + 0.075 * (3 - rad), r2 = bredd(v, Math.max(0.6, hojd - l * 0.8)) + 0.12 + 0.06 * (3 - rad), utat = new THREE.Vector3(s * Math.sin(v), 0, Math.cos(v)), p0 = utat.clone().multiplyScalar(r).setY(hojd), slut = utat.clone().multiplyScalar(r2).setY(hojd - l * 0.8);
      ut.push({ s, rad, u, p0, q0: vridning(slut.sub(p0), utat, new THREE.Quaternion()), langd: l * (rad === 3 ? 1 + 0.12 * u : 1), bred: b });
    }
  });
  return ut;
}

/** nu.fas och nu.slag är vingarnas takt och kraft, så att ljudet kan följa dem, och ogon är var ögonen sitter, det vänstra i bilden först. */
export interface Ugglan { korg: THREE.Object3D; ansiktet: THREE.Vector3; ogon: THREE.Vector3[]; nu: { readonly fas: number; readonly slag: number } }
export function jatteugglan(vy: Varldsvy, ljus: Sken, { stort, smatt }: Pensel): Ugglan {
  const s = iSkogen(vy.v), u = s.uggla, { x: UX, z: UZ, spar } = u.u, C0 = new THREE.Vector3(0, 3.6, 0), MITT = new THREE.Vector3(UX, 3.6, UZ);
  // Boet: en krans av kvistar och löv som hon sitter i.
  for (let k = 0; k < 15; k++) { const a = -2.3 + (k / 14) * 4.6, r = 4 + slump(k, 1) * 0.5, b = a + 0.55 + slump(k, 2) * 0.3, y = 0.16 + (k % 3) * 0.17; stort(UZ + 3, rotform([[UX + Math.sin(a) * r, y, UZ + Math.cos(a) * r], [UX + Math.sin((a + b) / 2) * (r + 0.25), y + 0.16, UZ + Math.cos((a + b) / 2) * (r + 0.25)], [UX + Math.sin(b) * r, y - 0.06, UZ + Math.cos(b) * r]], (t) => 0.17 - 0.09 * t, { n: 7, sidor: 6, fro: 400 + k, mossa: 0.25, ton: ['#8a7a6c', '#a08e7c', '#7a6f6a'][k % 3] })); }
  for (let k = 0; k < 60; k++) { const a = slump(k, 3) * 5.2 - 2.6, r = 3.4 + slump(k, 4) * 1.7; smatt(UZ + 3, tvasidig(boklov(0.55 + slump(k, 5) * 0.25, ['#c99a86', '#e6bf9f', '#a87d80'][k % 3], 0.25)).rotateX(slump(k, 6) * 0.7).rotateY(k * 1.7).translate(UX + Math.sin(a) * r, 0.1 + slump(k, 7) * 0.4, UZ + Math.cos(a) * r)); }

  // Kroppen och huvudet.
  const hel = new THREE.Group(), kroppen = new THREE.Group(), huvudet = new THREE.Group();
  const kroppsyta = mala(nat(kroppsfalt, ram(KROPP), 0.27), (x, y, z) => { const v = Math.abs(Math.atan2(x, z)); return blandad(BRUN, MAGE, Math.max(klam((1.06 - Math.max(0, y - 4.4) * 0.16 - v) * 6) * klam((6.4 - y) * 3), klam((1.45 - y) * 1.5))); });
  const huvudyta = mala(nat(huvudfalt, ram(HUVUD), 0.24), (x, y, z) => blandad(blandad(BRUN, '#8a5c38', klam((y - 1.9) * 2)), '#e8c793', klam((z - 0.7) * 3) * klam((2.35 - y) * 3) * klam((2.75 - Math.abs(x)) * 3)));
  kroppen.add(sak(kroppsyta, 0.085, kroppsdrakt));
  huvudet.add(sak(huvudyta, 0.085, drakt));
  huvudet.position.set(0, 6.1, 0.1);
  // Näbben, i två delar.
  const over: Klot[] = [[[0, 0.3, 2.35], [0, -0.1, 2.85], 0.46, 0.4, 0.25], [[0, -0.1, 2.85], [0, -0.78, 2.92], 0.38, 0.06, 0.25]], under: Klot[] = [[[0, -0.2, 2.5], [0, -0.55, 2.76], 0.3, 0.1, 0.15]], gap = new THREE.Group();
  huvudet.add(utanSkugga(sak(ihop([ansikte(-1), ansikte(1), rena(mala(nat(klotfalt(over), ram(over, 0.1), 0.085), (_x, y, z) => (y < -0.45 ? '#8a5a2a' : z > 2.95 ? '#ffd277' : '#f5a630')))]), 0.05)), gap);
  gap.add(utanSkugga(sak(mala(nat(klotfalt(under), ram(under, 0.1), 0.075), () => '#d5861f'), 0.045)));
  // Svalget syns bara när hon hoar.
  const svalg = utanSkugga(sak(boll(0.36, (_x, y) => (y < -0.12 ? '#c9605c' : '#5e2433'), 12), 0));
  svalg.position.set(0, -0.34, 2.4);
  huvudet.add(svalg);
  // Ögonen: ett klot med gyllene iris, och två lock som möts i en båge när hon sover.
  const ogon = [-1, 1].map((k) => {
    const r = 0.94, g = new THREE.Group(), klot = new THREE.Group(), upp = new THREE.Group(), ner = new THREE.Group();
    klot.add(new THREE.Mesh(vaken(ihopLys([lys(kalott(r, P, '#5a3a22', 16), 0), lys(kalott(r + 0.012, 1.12, '#e58a12'), 0.9), lys(kalott(r + 0.024, 1, '#ffc53a'), 1), lys(kalott(r + 0.036, 0.62, '#1b161c'), 0), lys(boll(0.17, '#ffffff', 10).scale(1, 1, 0.3).translate(-0.24, 0.3, r - 0.07), 1.4), lys(boll(0.08, '#ffffff', 8).scale(1, 1, 0.3).translate(0.24, -0.22, r - 0.02), 1.2)]), 1), lysmalat));
    const frans = (v: number) => rena(rotform([[Math.sin(v) * (r + 0.06), 0, Math.cos(v) * (r + 0.06)], [Math.sin(v) * (r + 0.2), -0.03, Math.cos(v) * (r + 0.2)], [Math.sin(v * 1.12) * (r + 0.32), 0.05, Math.cos(v * 1.12) * (r + 0.32)]], (t) => 0.045 * (1 - t * 0.8), { n: 4, sidor: 5, ton: '#35212c', mossa: 0 }));
    const lock = (tak: boolean) => utanSkugga(sak(ihop([locket(r + 0.11, tak), rena(pa(ring(r + 0.105, 0.055, '#35212c'), 0, 0, 0, [P / 2, 0, 0])), ...(tak ? [-0.7, -0.25, 0.25, 0.7].map(frans) : [])]), 0.045));
    upp.add(lock(true));
    ner.add(lock(false));
    g.add(klot, upp, ner);
    g.position.set(k * 1.2, 0.52, fram(k * 1.2, 0.52) - 0.34);
    huvudet.add(g);
    return { g, klot, upp, ner };
  });
  // Brynen och tofsarna.
  const pluff = (l: number, b: number, f: string) => {
    const g = pa(fjader(), 0, 0, 0, [P, 0, 0], [b, l, b]), a = g.attributes.color, c = new THREE.Color(f);
    for (let i = 0; i < a.count; i++) { const k = 0.82 + 0.4 * klam(g.attributes.position.getY(i) / l); a.setXYZ(i, c.r * k, c.g * k, c.b * k); }
    return g;
  };
  const tofsar = [-1, 1].map((k) => { const g = new THREE.Group(); g.add(utanSkugga(sak(ihop([[-0.34, 1.6, 2.1], [0.02, 2.5, 2.6], [0.34, 2, 2.3], [0.66, 1.3, 1.8]].map(([v, l, b], i) => pluff(l, b, i % 2 ? '#8a6242' : MORK).rotateZ(-k * v).translate(k * v * 0.5, 0, i * 0.05))), 0.06))); g.position.set(k * 1.85, 2.35, 0.35); huvudet.add(g); return g; });
  const bryn = [-1, 1].map((k) => { const g = new THREE.Group(); g.add(utanSkugga(sak(rotform([[0, 0.22, 0.12], [k * 0.45, 0.5, 0.1], [k * 1.05, 0.56, -0.14], [k * 1.75, 0.28, -0.6]], (t) => 0.27 * Math.sin(Math.min(1, t * 2.4 + 0.35) * P * 0.5) * (1 - t) ** 0.55 + 0.03, { n: 12, sidor: 8, ton: '#7a5233', mossa: 0 }), 0.05))); g.position.set(k * 0.36, 1.5, 2.5); huvudet.add(g); return g; });
  kroppen.add(huvudet);
  hel.add(kroppen);
  vy.rot.add(hel);

  // Fjädrarna i vingarna ritas ihop.
  // Stjärten är för sig, för skuggan av den gör dunet under den taggigt.
  const alla = pennor(), STJART = 9, penna = (f: string): Plats => ({ x: 0, y: 0, z: UZ, s: 1, vaken: 0, q: new THREE.Quaternion(), farg: new THREE.Color(f) }), fjadrar = alla.map((q) => penna(['#f0d9b4', '#ead0aa', '#ffffff', '#f2e2cc'][q.rad])), stjart = Array.from({ length: STJART }, () => penna('#ffffff')), klunga = new Klunga(vy, lys(fjader(), 0), fjadrar, 0.05, { skugga: true }), stjarten = new Klunga(vy, lys(fjader(), 0), stjart, 0.05), arm = new Strangar(vy, 2, 14, 9, () => new THREE.Color(BRUN), { kant: 0.06, skugga: false });
  const fotter = [-1, 1].map(() => { const g = utanSkugga(sak(klofot(), 0.05)); vy.rot.add(g); return g; });

  // Korgen som hundarna åker i, med lianerna som hon tar i.
  const korg = new THREE.Group();
  korg.add(sak(korgen(), 0.045));
  vy.rot.add(korg);
  const lianer = new Strangar(vy, 2, 26, 6, (_k, i, j) => new THREE.Color(['#5d8f7c', '#79ad8f'][(i + j) % 5 ? 0 : 1]), { kant: 0.035, skugga: false });

  // Ljuset: månen på henne, glöden i ögonen, och märkena i hundarnas färger.
  const korgljus = ljus.ny({ x: UX, y: 0, z: UZ, r: 0, gloria: 0, farg: '#ffe3b4', lampa: 9 }), manljus = ljus.ny({ x: UX, y: 7.5, z: UZ + 6.5, r: 0, gloria: 0, farg: '#ffe3b4', lampa: 12 }), blickar = [-1, 1].map(() => ljus.ny({ x: 0, y: 0, z: 0, r: 0, gloria: 1.7, farg: '#ffc53a' }));
  const TASS = { skall: '#2f8fe0', klibb: '#f2a91e' } as const, marken = spar.map(([x, z, vem], i) => ({ m: vy.lagg(new THREE.Mesh(vaken(lys(tassmarke(vem, 1.75), 0.9), 0), lysmalat), x, i < spar.length - 2 ? 0.045 : KORG.topp + 0.03, z), f: 0, syns: 0 })), skenen = { skall: ljus.ny({ x: 0, y: 1, z: 0, golv: 0.01, r: 2.1, gloria: 0, farg: TASS.skall }), klibb: ljus.ny({ x: 0, y: 1, z: 0, golv: 0.01, r: 2.1, gloria: 0, farg: TASS.klibb }) };

  const nu = { oro: 0, kikar: 0, oga: [0, 0], burr: 0, arg: 0, tofs: 0, yaw: 0, nick: 0, sned: 0, gap: 0, glad: 0, vinge: 0, fas: 0, slag: 0, oy: [0, 0], op: [0, 0], vid: 1 }, varlden = [new THREE.Vector3(UX - 1.2, 6.6, UZ + 3), new THREE.Vector3(UX + 1.2, 6.6, UZ + 3)], brynhojd = bryn[0].position.y, C = new THREE.Vector3(), R = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), ansiktet = new THREE.Vector3(UX, 6.6, UZ + 2.6);
  const vag = (t: number, tider: number[], varden: number[]) => { let k = 0; while (k < tider.length - 2 && t > tider[k + 1]) k++; return blanda(varden[k], varden[k + 1], mjukt(klam((t - tider[k]) / (tider[k + 1] - tider[k])))); };

  vy.uppdatera.push((t, dt) => {
    const [a, b] = vy.v.hundar, mz = (a.z + b.z) / 2, { lage } = u, syns = Math.abs(mz - UZ) < 95 || (lage === 'hemma' && u.t < 12 && mz < -380);
    for (const g of [hel, ...fotter, arm.g, korg, lianer.g]) g.visible = syns && !(lage === 'hemma' && u.t > 12 && g !== korg);
    const nasta = { skall: -1, klibb: -1 }, sista = u.grupper - 1;
    marken.forEach((m, i) => {
      // Den som står på tur ser sitt märke lysa. De andra märkena anas bara.
      const [, , vem, grupp] = spar[i], aktiv = u.aktiv(i), ihop = grupp === sista && u.nadd[i] && u.vilar;
      if (aktiv) nasta[vem] = i;
      m.f = mot(m.f, aktiv || ihop ? 1 : 0, 8, dt);
      // Märket växer fram på håll och krymper undan när någon har stått på det.
      const fram = !vy.film && u.vilar && (grupp === sista || !u.nadd[i]) && grupp >= u.tur - +(grupp === sista) && grupp <= u.tur + 1 && mz < u.u.zon + 26;
      m.syns = mot(m.syns, +fram, fram ? 3 : 9, dt);
      m.m.visible = m.syns > 0.02;
      vaken(m.m.geometry, Math.round((m.f * (0.85 + 0.15 * Math.sin(t * 4))) * 20) / 20);
      m.m.scale.setScalar(m.syns * (1 + 0.1 * m.f * Math.sin(t * 4)));
    });
    // Turen går över mjukt: det gamla skenet tonar ut där det är medan det nya tänds.
    for (const k of ['skall', 'klibb'] as const) {
      const n = nasta[k], min = n >= 0 && mz < u.u.zon + 22 && !vy.film;
      if (min) Object.assign(skenen[k], { x: spar[n][0], z: spar[n][1] });
      skenen[k].styrka = mot(skenen[k].styrka, min ? 0.75 + 0.1 * Math.sin(t * 4) : 0, 7, dt);
    }
    if (!syns) return void (klunga.g.visible = stjarten.g.visible = false);

    // ---- Vad hon gör just nu ----
    const nar = u.nar(vy.andel);
    let lock = 0, lockV = -1, lockH = -1, burr = 0, arg = 0, vrider = 7, tofs = 0, yaw = 0, nick = 0.16 + 0.035 * Math.sin(t * 1.5), sned = 0.05 * Math.sin(t * 0.4), gapar = 0, glad = 0, vinge = 0, slag = 0, takt = 0, pitch = 0, vrid = 0, rulla = 0;
    const titta = lage === 'vaknar' ? a : lage === 'hoar' ? (u.sedd ? b : a) : a.z < b.z ? a : b, andas = lage === 'varnar' || lage === 'tittar' ? 0.7 : Math.sin(t * (lage === 'sover' ? 1.5 : 2.2)), kaglor = u.kaglorna();
    C.copy(MITT);
    if (lage === 'sover') {
      // Ju oroligare hon är, desto mer glipar ena ögat och desto rakare står tofsarna.
      // Ett skall gör henne orolig på en gång. Då kikar hon en stund, så att det hinner synas innan hon somnar om.
      nu.kikar = u.oro - nu.oro > 0.3 ? 1 : Math.max(0, nu.kikar - dt / 1.3);
      nu.oro = u.oro;
      const oro = Math.max(u.oro, 0.7 * mjukt(klam(nu.kikar * 2.2)));
      // Vilket öga som glipar växlar.
      const glip = oro > 0.15 ? 0.12 + 0.3 * oro : 0, hoger = (u.tur + u.blick.typ.length) % 2;
      (lockV = hoger ? 0 : glip), (lockH = hoger ? glip : 0), (tofs = oro), (sned += (hoger ? -0.12 : 0.12) * oro), (nick -= 0.14 * oro);
    } else if (lage === 'varnar') {
      // Snarkningen tystnar, tofsarna reser sig, och ögat som ska titta börjar glipa.
      const k = u.t / u.varning, { typ } = u.blick, glip = typ === 'fint' ? 0.3 * Math.sin(P * klam((k - 0.15) / 0.8)) : k < 0.3 ? 0 : 0.1 + 0.22 * mjukt((k - 0.3) / 0.5);
      (lockV = typ === 'hoger' ? 0 : glip), (lockH = typ === 'vanster' || typ === 'fint' ? 0 : glip), (tofs = klam(k * 3) * (typ === 'fint' ? Math.sin(P * k) : 1)), (nick = 0.06);
      yaw = typ === 'fint' ? 0.12 * Math.sin(P * k) : (typ === 'vanster' ? u.mal[0] : typ === 'hoger' ? u.mal[1] : typ === 'svep' ? u.mal[0] : 0) * 0.8 * mjukt((k - 0.3) / 0.6);
      sned = (typ === 'vanster' ? 0.2 : typ === 'hoger' ? -0.2 : 0) * mjukt(k * 1.6) + (typ === 'fint' ? 0.1 * Math.sin(k * 9) : 0);
      gapar = typ === 'fint' ? 0.4 * Math.exp(-(((k - 0.55) / 0.14) ** 2)) : 0;
    } else if (lage === 'tittar') {
      const { typ, tid } = u.blick, opp = mjukt(klam(u.t / 0.12)) * mjukt(klam((tid - u.t) / 0.3)), glip = 0.95 * opp;
      (lockV = typ === 'hoger' ? 0 : glip), (lockH = typ === 'vanster' ? 0 : glip), (tofs = 0.4 + 0.6 * opp), (nick = 0.12), (vrider = 14);
      yaw = typ === 'bakat' ? P * u.runt() : typ === 'svep' ? (kaglor[0]?.a ?? 0) : (typ === 'vanster' ? u.mal[0] : typ === 'hoger' ? u.mal[1] : (u.mal[0] + u.mal[1]) / 2) * 0.9;
      sned = (typ === 'vanster' ? 0.26 : typ === 'hoger' ? -0.26 : 0) * opp;
    } else if (lage === 'hoar') {
      // Ögonen spärras upp, hon burrar upp sig och slår ut vingarna, och så kommer vindstöten.
      const k = u.t;
      (lock = 1.12), (tofs = 1), (arg = vag(k, [0, 0.2, 1.9, 2.6], [0, 1, 1, 0])), (burr = vag(k, [0, 0.35, 1.7, 2.6], [0, 1, 1, 0]));
      (yaw = Math.atan2(titta.x - UX, titta.z - UZ) * vag(k, [0, 0.2, 1.4, 2], [0, 1, 1, 0])), (nick = vag(k, [0, 0.35, 0.9, 1.15, 1.35, 2.2], [0.1, 0.1, -0.12, -0.16, 0.24, 0.1])), (vrider = 14);
      gapar = 2 * Math.exp(-(((k - 0.6) / 0.17) ** 2)) + 2.3 * Math.exp(-(((k - 1.2) / 0.26) ** 2));
      vinge = vag(k, [0.2, 0.75, 1.9, 2.65], [0, 1, 1, 0]);
      (slag = vag(k, [0.6, 0.95, 1.7, 2.2], [0, 1, 1, 0])), (takt = k > 0.75 && k < 2.2 ? 1.7 : 0);
      C.y += 0.75 * burr;
      rulla = k > 0.3 && k < 1.6 ? 0.02 * Math.sin(k * 44) : 0;
    } else if (lage === 'vaknar') {
      const k = nar.t;
      lock = vag(k, [0, 0.35, 0.8, 1.1, 1.25, 1.4, 1.55, 1.7, 5], [0, 0.35, 0.3, 1.1, 1.1, 0, 0, 1, 1]);
      (tofs = klam(k * 2)), (nick = vag(k, [0, 0.8, 2.6, 3.4, 5], [0.16, 0.24, 0.2, -0.22, 0.1])), (yaw = Math.atan2(-1.3, 7) * vag(k, [0, 0.8, 2.6, 3], [0, 1, 1, 0]));
      sned = vag(k, [0.9, 1.3, 1.9, 2.3, 2.9, 3.2], [0, 0.4, 0.4, -0.34, -0.34, 0]);
      gapar = Math.exp(-(((k - 2.05) / 0.16) ** 2)) + Math.exp(-(((k - 2.64) / 0.26) ** 2));
      glad = vag(k, [2.7, 3.1, 5], [0, 1, 0.7]);
      vinge = mjukt(klam((k - 2.95) / 0.75));
      (slag = vag(k, [3.6, 4, 5], [0.1, 0.55, 0.8])), (takt = k > 3.75 ? 1.5 : 0);
      const upp = mjukt(klam((k - 3.95) / 1.05));
      C.set(blanda(UX, nar.x, upp), blanda(3.6, KORG.lina + 0.3 + 3.3, upp) + 1.2 * Math.sin(upp * P) * 0.5, blanda(UZ, nar.z, upp));
      pitch = 0.4 * upp;
      rulla = k > 2.6 && k < 3 ? 0.035 * Math.sin(k * 60) : 0;
    } else {
      const k = lage === 'flyger' ? nar.t : nar.t + 19.6;
      (lock = 0.94), (tofs = 0.55), (glad = 0.55), (vinge = 1);
      // Hon tar i när hon lyfter och landar, och glidflyger däremellan.
      const sjunker = klam((nar.z + 341) / -18) * klam((k - 11) / 2) * klam((17 - k) / 2);
      (takt = vag(k, [0, 4, 6.5, 8.5, 10.5, 16, 17.2, 22], [1.45, 1.2, 0.85, 0.6, 0.35, 0.35, 1.3, 1.1])), (slag = vag(k, [0, 4, 7, 9, 10.5, 16, 17.2, 22], [0.85, 0.72, 0.5, 0.34, 0.06, 0.08, 0.75, 0.6]));
      vrid = P * mjukt(klam((k - 0.5) / 2.1));
      pitch = vag(k, [0, 1, 3, 16.6, 18.8, 19.6, 21], [0.4, 0.35, 1.12, 1.12, 0.35, 0.35, 1.1]) + sjunker * 0.12;
      rulla = -nar.gung.a * 0.5 * klam(k / 3);
      C.set(nar.x, nar.y + 0.3 + KORG.lina + 3.3, nar.z);
      if (lage === 'hemma') {
        // Hon släpper korgen, tar i och flyger rakt ut över havet, tills hon bara är en liten skugga i gryningen.
        const p = mjukVagen(klam((nar.t - 0.25) / 9.5)), q = mjukVagen(klam((nar.t + 0.05) / 9.5));
        C.set(p[0], p[1], p[2]);
        vrid = blanda(P, Math.atan2(q[0] - p[0], q[2] - p[2]), mjukt(klam(nar.t / 1.4)));
        if (vrid < 0) vrid += 2 * P;
        rulla = -0.3 * mjukt(klam((nar.t - 2) / 2));
      }
      nick = -pitch * 0.86;
      yaw = lage === 'flyger' ? 0.4 * Math.sin(k * 0.5) * klam(k - 2.4) : 0;
      // Mitt i flygturen vänder hon på huvudet och ser till att båda är med.
      const tillbaka = lage === 'flyger' ? Math.exp(-(((k - 9.4) / 0.9) ** 2)) : 0;
      (yaw -= tillbaka * 2.2), (nick += tillbaka * 0.5), (glad = Math.max(glad, tillbaka));
    }
    nu.oga[0] = mot(nu.oga[0], lockV < 0 ? lock : lockV, 16, dt);
    nu.oga[1] = mot(nu.oga[1], lockH < 0 ? lock : lockH, 16, dt);
    nu.burr = mot(nu.burr, burr, 14, dt);
    nu.arg = mot(nu.arg, arg, 14, dt);
    nu.tofs = mot(nu.tofs, tofs, 7, dt);
    nu.yaw = mot(nu.yaw, yaw, vrider, dt);
    nu.nick = mot(nu.nick, nick, 8, dt);
    nu.sned = mot(nu.sned, sned, 9, dt);
    nu.gap = mot(nu.gap, gapar, 22, dt);
    nu.glad = mot(nu.glad, glad, 6, dt);
    nu.slag = mot(nu.slag, slag, 5, dt);
    nu.fas += dt * 2 * P * takt;
    const lyft = -Math.sin(nu.fas) * nu.slag * 0.35;

    // ---- Kroppen ----
    R.setFromEuler(new THREE.Euler(pitch, vrid, rulla, 'YXZ'));
    const andning = 1 + 0.014 * andas * (1 - vinge * 0.6);
    C.y += lyft;
    hel.position.copy(C).sub(v1.copy(C0).applyQuaternion(R));
    hel.quaternion.copy(R);
    kroppen.scale.set((1 + 0.02 * andas * (1 - vinge)) * (1 + 0.24 * nu.burr), andning * (1 + 0.13 * nu.burr), (1 + 0.026 * andas * (1 - vinge)) * (1 + 0.2 * nu.burr));
    huvudet.rotation.set(nu.nick, nu.yaw, nu.sned, 'YXZ');
    gap.rotation.x = 0;
    gap.position.set(0, -0.4 * nu.gap, -0.06 * nu.gap);
    svalg.visible = nu.gap > 0.12;
    svalg.scale.set(0.95 + 0.2 * nu.gap, 0.3 + 0.72 * nu.gap, 0.8);
    svalg.position.set(0, -0.36 - 0.2 * nu.gap, 2.44);
    huvudet.scale.setScalar(1 + 0.02 * nu.gap + 0.06 * nu.burr);
    // Blicken följer den som är närmast, och när hon spanar tittar varje öga längs sin egen stråle.
    huvudet.updateWorldMatrix(true, false);
    ogon.forEach((q, i) => {
      const k = lage === 'varnar' || lage === 'tittar' ? (kaglor.length === 1 ? kaglor[0] : kaglor[i]) : undefined, l = k ? Math.max(8, Math.hypot(titta.x - k.x, titta.z - k.z)) : 0;
      k ? v1.set(k.x + Math.sin(k.a) * l, 0.4, k.z + Math.cos(k.a) * l) : v1.set(titta.x, titta.y + 0.6, titta.z);
      const lokal = huvudet.worldToLocal(v1);
      nu.oy[i] = mot(nu.oy[i], klam(Math.atan2(lokal.x - (i ? 1.2 : -1.2), lokal.z), -0.45, 0.45), 9, dt);
      nu.op[i] = mot(nu.op[i], klam(-Math.atan2(lokal.y - 0.5, Math.hypot(lokal.x, lokal.z)), -0.35, 0.5), 9, dt);
      const glipa = klam(nu.oga[i], 0, 1.15);
      q.klot.rotation.set(nu.op[i], nu.oy[i], 0, 'YXZ');
      q.klot.scale.setScalar(1 + 0.1 * nu.arg);
      q.upp.rotation.x = blanda(0.3, -1.12, klam(glipa, 0, 1.1)) + nu.glad * 0.12;
      q.ner.rotation.x = blanda(0.3, 1.22, klam(glipa * 1.1, 0, 1.1)) - nu.glad * 0.78 * klam(glipa);
      // Arg blir hon bara i brynen, och bara en kort stund.
      bryn[i].rotation.z = (i ? 1 : -1) * (0.16 * nu.tofs - 0.06 - 0.1 * (1 - klam(glipa)) + 0.34 * nu.arg);
      bryn[i].position.y = brynhojd - 0.1 * nu.arg;
      q.klot.visible = glipa > 0.05;
      tofsar[i].rotation.set(-0.5 * (1 - nu.tofs), 0, (i ? -1 : 1) * (0.95 - 0.85 * nu.tofs) + 0.05 * Math.sin(t * 1.1 + i) + (lage === 'sover' ? 0.12 * Math.max(0, Math.sin(t * 0.7 + i * 2) - 0.85) * Math.sin(t * 22) : lage === 'varnar' ? 0.1 * Math.exp(-nar.t * 3) * Math.sin(t * 24) : 0));
      varlden[i].set(0, 0, 0.95);
      q.g.localToWorld(varlden[i]);
      Object.assign(blickar[i], { x: varlden[i].x, y: varlden[i].y, z: varlden[i].z, gloria: 1.7 + 1.1 * nu.arg, styrka: (0.4 + 0.22 * nu.arg) * klam(glipa * 1.2) });
    });
    ansiktet.set(0, 0.3, 2.6);
    huvudet.localToWorld(ansiktet);
    Object.assign(manljus, { x: C.x, y: C.y + 3.6, z: C.z + 6.4, styrka: u.vilar || lage === 'hoar' || lage === 'vaknar' ? 0.62 : 0.4 });

    // ---- Vingarna ----
    const f = vinge, w = nu.fas, A = nu.slag, S = 24, armar = [-1, 1].map((sida) => {
      // Armen böjer sig i slaget: spetsen kommer efter.
      const p: { x: number; y: number; z: number; v: number }[] = [];
      let x = 2.1, z = -0.5;
      for (let i = 0; i <= S; i++) { const q = i / S, v = 0.12 + A * Math.sin(w) * 0.95 + q * A * 1.15 * Math.sin(w - 0.95) + rulla * sida * 0.1; p.push({ x: sida * x, y: 5.7 + 1.1 * Math.sin(q * P * 0.62) - 1.35 * q * q, z, v }); x += (Math.cos(v) * SPANN) / S; z -= (Math.sin(v) * SPANN) / S; }
      return p;
    });
    alla.forEach((pn, i) => {
      const { s: sida, rad, u: uu } = pn, plats = fjadrar[i], kd = klam(f * 1.35 - 0.35 * (1 - uu)), utbredd = armar[sida < 0 ? 0 : 1], q = klam(0.05 + uu * (rad === 3 ? 0.95 : rad === 2 ? 0.84 : rad === 1 ? 0.78 : 0.8)), m = utbredd[Math.round(q * S)], ps = 0.04 + (rad === 3 ? 1.35 : rad === 2 ? 1.15 : 0.9) * mjukt(klam((uu - 0.5) / 0.5)) ** 1.3;
      // Utåt i vingens riktning, och utsidan är vingens ovansida.
      v1.set(sida * Math.cos(m.v), 0, -Math.sin(m.v));
      v2.copy(v1).multiplyScalar(Math.sin(ps)).setY(-Math.cos(ps));
      v3.set(-sida * Math.sin(m.v), 0, -Math.cos(m.v));
      vridning(v2, v3, qa);
      qb.slerpQuaternions(pn.q0, qa, mjukt(kd));
      const k = mjukt(kd), px = blanda(pn.p0.x, m.x, k), py = blanda(pn.p0.y, m.y - [0.1, 0.3, 0.45, 0.5][rad] * 1, k) + 0.6 * Math.sin(k * P), pz = blanda(pn.p0.z, m.z + v3.z * 0.09 * (3 - rad), k);
      v1.set(px, py, pz).sub(C0).applyQuaternion(R).add(C);
      const ls = pn.langd * (1 + 0.28 * k * (rad === 3 ? 1 : 0.4));
      Object.assign(plats, { x: v1.x, y: v1.y, z: v1.z, s: pn.bred * (1 + 0.12 * k), hojd: ls / (pn.bred * (1 + 0.12 * k)) });
      plats.q!.copy(R).multiply(qb);
    });
    for (let i = 0; i < STJART; i++) {
      // I luften breder stjärten ut sig som en solfjäder och hänger ner över dunet. Den följer med i vingslagen och bromsar när hon landar.
      const n = i - (STJART - 1) / 2, plats = stjart[i], v = n * (0.07 + 0.105 * f), ut = v1.set(Math.sin(v), -Math.cos(v), -0.34 + f * (0.72 + 0.14 * Math.sin(w - 0.8) * A * 2 - 0.03 * n * n * 0.4));
      vridning(ut, v2.set(-Math.sin(v) * 0.5 * f, 0, -1), qa);
      v3.set(n * (0.16 + 0.05 * f), blanda(1.7, 1.55, f), -2.72 - 0.05 * (4 - Math.abs(n)) - 0.2 * f).sub(C0).applyQuaternion(R).add(C);
      Object.assign(plats, { x: v3.x, y: v3.y, z: v3.z, s: 2.5, hojd: blanda(0.72, 1.18, f) - Math.abs(n) * 0.035 });
      plats.q!.copy(R).multiply(qa);
    }
    [-1, 1].forEach((sida, n) => arm.satt(n, Array.from({ length: 14 }, (_, i): P3 => { const m = armar[n][Math.round((i / 13) * S * 0.92)], k = mjukt(f); v1.set(blanda(sida * (1.9 + 0.25 * Math.sin((i / 13) * P)), m.x, k), blanda(5.8 - (i / 13) * 3.4, m.y - 0.08, k), blanda(-0.2, m.z, k)).sub(C0).applyQuaternion(R).add(C); return [v1.x, v1.y, v1.z]; }), (i) => (0.62 - 0.46 * (i / 13)) * (i > 12 ? 0.3 : 1)));
    arm.klart();
    for (const k of [klunga, stjarten]) k.rita(C.z, {}, 40, 40);

    // ---- Fötterna, lianerna och korgen ----
    const L = u.vilar || lage === 'hoar', tagit = lage === 'vaknar' ? mjukt(klam((nar.t - 4) / 0.9)) : L ? 0 : 1, slappt = lage === 'hemma' ? mjukt(klam(nar.t / 0.5)) : 0;
    const v = u.plats(-1, nar), o = u.plats(1, nar), landat = lage === 'hemma', lutar = landat ? 0 : nar.gung.a, slut = u.u.flyg.at(-1)!;
    // Golvet är alltid precis under tassarna.
    landat ? korg.position.set(slut[1], KORG.topp, slut[3]) : korg.position.set((v[0] + o[0]) / 2, (v[1] + o[1]) / 2, (v[2] + o[2]) / 2);
    korg.rotation.set(0, 0, lutar);
    // I luften lyser månen på dem i korgen, så att de syns var hon än är.
    Object.assign(korgljus, { x: korg.position.x, y: korg.position.y + 1.3, z: korg.position.z + 1.6, styrka: lage === 'flyger' ? mjukt(klam(nar.t / 2)) * 0.8 : lage === 'hemma' ? 0.8 * (1 - mjukt(klam(nar.t / 2))) : 0 });
    fotter.forEach((g, i) => {
      const sida = i ? 1 : -1;
      // När hon sitter står fötterna på marken, och i luften håller de i lianerna.
      v1.set(sida * 0.75, 3.6 - 0.2, 3.05).sub(C0).applyQuaternion(R).add(C);
      v2.set(UX + sida * 1.25, 0.02, UZ + 3.05);
      // När hon burrar upp sig reser hon sig, men fötterna står kvar på marken.
      const iLuft = L ? 0 : klam((C.y - 3.7) * 1.4);
      g.position.lerpVectors(v2, v1, iLuft);
      if (iLuft > 0) g.quaternion.setFromEuler(new THREE.Euler(0.5 * iLuft, vrid, 0, 'YXZ'));
      else g.quaternion.setFromEuler(new THREE.Euler(0, sida * 0.2, 0));
      const fast: P3 = [korg.position.x + Math.cos(lutar) * sida * HANDTAG.x - Math.sin(lutar) * HANDTAG.y, korg.position.y + Math.sin(lutar) * sida * HANDTAG.x + Math.cos(lutar) * HANDTAG.y, korg.position.z];
      const klo: P3 = [g.position.x, g.position.y + 0.1, g.position.z + (vrid > 1.5 ? -0.25 : 0.25)], slak: P3 = L || lage === 'vaknar' ? [UX + sida * 1.4, 0.16, UZ + 4.3] : [fast[0] + sida * 0.7, 0.1, fast[2] + 1.8], ande: P3 = [0, 1, 2].map((k) => blanda(slak[k], klo[k], tagit * (1 - slappt))) as P3, str = tagit * (1 - slappt), hang = (1 - str) * 0.28;
      lianer.satt(i, mjukVag([fast, [blanda(fast[0], ande[0], 0.33) + sida * 0.35 * (1 - str), Math.max(0.09, blanda(fast[1], ande[1], 0.33) - hang), blanda(fast[2], ande[2], 0.33)], [blanda(fast[0], ande[0], 0.66) - sida * 0.25 * (1 - str), Math.max(0.09, blanda(fast[1], ande[1], 0.66) - hang), blanda(fast[2], ande[2], 0.66)], ande], 26).map((p) => (iLuft > 0 && str > 0.5 ? utanpa(p) : p)), () => 0.075);
    });
    lianer.klart();
  });
  /** När hon vänder sig i luften kommer klorna runt på andra sidan av magen. Då lägger sig lianen längs magen, i stället för att gå rakt igenom den. */
  function utanpa(p: P3): P3 {
    const e = 0.05;
    v1.set(...p).sub(C).applyQuaternion(qa.copy(R).invert()).add(C0);
    for (let n = 0; n < 3; n++) {
      const { x, y, z } = v1, d = kroppsfalt(x, y, z) - 0.12;
      if (d >= 0) break;
      v1.addScaledVector(v2.set(kroppsfalt(x + e, y, z) - kroppsfalt(x - e, y, z), kroppsfalt(x, y + e, z) - kroppsfalt(x, y - e, z), kroppsfalt(x, y, z + e) - kroppsfalt(x, y, z - e)).normalize(), -d);
    }
    v1.sub(C0).applyQuaternion(R).add(C);
    return [v1.x, v1.y, v1.z];
  }
  /** Vägen hem efter landningen, från 0 till 1. */
  function mjukVagen(k: number): P3 {
    const p = hemvag.getPoint(k);
    return [p.x, p.y, p.z];
  }
  return { korg, ansiktet, ogon: varlden, nu };
}
const [, HX, , HZ] = SKOGEN.uggla.flyg.at(-1)!;
const hemvag = new THREE.CatmullRomCurve3([[0, 0, 0], [1.4, 0.7, 10], [5.5, 0.6, 32], [11, 1.4, 58], [20, 3, 86], [33, 4.8, 112], [53, 6.4, 134], [80, 7.4, 148], [110, 8, 154]].map(([x, y, z]) => [HX + x, KORG.lina + 3.6 + y, HZ - z]).map((p) => new THREE.Vector3(...(p as P3))), false, 'centripetal');
