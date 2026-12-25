import * as THREE from 'three';
import { kanter, type Bana, type Block } from '../regler/bana';
import { kant } from '../regler/kusten';
import { angsblomma, blomform, boll, cyl, farga, ihop, malat, markfarg, markkontur, pa, piller, sak, skumfarg, slump, storblad, stra, utanSkugga, vajande, type Farg } from './former';
import { jordvagg } from './jordvagg';
import { vaxplats } from './stenmur';
import type { Pensel, Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, STRAN = ['#4da63a', '#6fc045', '#3f9a3c'], BLAD = ['#ff8fb5', '#b48cf2', '#7cc0ff', '#ff9a6b'], ANG = ['#fffdf4', '#ffd94a', '#ffb3cf', '#c9b3ff'], BUSK = ['#4a9d4a', '#62b04a', '#3d8f55'];
const gras = (x: number, z: number, h: number, i: number, y = 0) => pa(stra(h, (slump(i, 1) - 0.5) * h * 0.6, STRAN[i % 3], 0.16 + h * 0.03), x, y - 0.1, z, [0, slump(i) * 6, 0]);

/** Så långt marken går utanför banan på sidorna. Där går ingen, men öarna ska inte vara raka. Vågorna är olika till vänster och höger, så att öarna blir böjda. */
const sidan = (z: number, s: number) => 5.5 + 2 * Math.sin(z * 0.19 + s * 1.4) + 0.7 * Math.sin(z * 0.47 + s * 2) + 0.3 * Math.sin(z * 1.1 + s);
/** Markens kontur uppifrån, medurs från vänster fram. Där hundarna kan gå följer den exakt samma kurva som reglerna. */
function strand(b: Bana, q: Block, fri: { fram: boolean; bak: boolean }, ut: number) {
  const halv = q.b / 2, z0 = q.z + q.d / 2, z1 = q.z - q.d / 2, p: [number, number][] = [];
  const sida = (z: number, s: number) => s * (halv + sidan(z, s) + ut);
  /** Så långt fram eller bak på sidan börjar hörnet. */
  const hornet = (rikt: number, s: number) => { const h = q.horn?.[rikt > 0 ? (s > 0 ? 2 : 3) : s > 0 ? 1 : 0] ?? 0; return (rikt > 0 ? z0 : z1) - rikt * (h ? Math.min(h + 6.5, q.d / 2 - 0.6) : 5); };
  for (const [rikt, z, ja] of [[1, z0, fri.fram], [-1, z1, fri.bak]] as const) {
    const rad: [number, number][] = [], k = (x: number) => z + rikt * ((ja ? kant(b, z, x) : 0) + (ja ? ut : 0));
    const horn = (s: number) => {
      if (!ja) return [[sida(z, s), z]] as [number, number][];
      // Ett rundat hörn fortsätter snett utåt åt samma håll som stranden pekar där hundarna kan gå.
      const zs = hornet(rikt, s), a = [s * halv, k(s * halv)], brant = zs === z - rikt * 5 ? 0 : (k(s * halv) - k(s * (halv - 0.5))) * 1.4, d = [sida(zs, s), zs], c = [d[0], a[1] + rikt * Math.max(-Math.abs(a[1] - zs) * 0.9, Math.min(0, rikt * brant * (Math.abs(d[0]) - halv)))];
      return Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8, u = 1 - t; return [0, 1].map((n) => u * u * a[n] + 2 * u * t * c[n] + t * t * d[n]) as [number, number]; });
    };
    rad.push(...horn(-1));
    for (let x = -halv + 0.5; x < halv; x += 0.5) rad.push([x, k(x)]);
    rad.push(...horn(1).reverse());
    if (rikt > 0) {
      p.push(...rad);
      for (let y = hornet(1, 1) - 1; y > hornet(-1, 1) + 0.5; y -= 1) p.push([sida(y, 1), y]);
    } else {
      p.push(...rad.reverse());
      for (let y = Math.ceil(hornet(-1, -1) + 1); y < hornet(1, -1) - 0.5; y += 1) p.push([sida(y, -1), y]);
    }
  }
  return p;
}

/** En ö i Trädgården: gräs ovanpå jorden, skum vid stranden och allt som växer på den. */
export function tradgardsmark(vy: Varldsvy, b: Bana, q: Block, i: number, { stort: in_, smatt }: Pensel) {
  const z0 = q.z + q.d / 2, z1 = q.z - q.d / 2, fri = kanter(b, q);
  const lager = (ut: number, y: number, h: number, farg: Farg) =>
    pa(farga(new THREE.ExtrudeGeometry(new THREE.Shape(strand(b, q, fri, ut).map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }), farg), 0, y, 0, [-P / 2, 0, 0]);
  // Gräset ligger som en matta ovanpå jorden, och längst ner skummar vattnet mot stranden.
  const jord = lager(-0.15, q.topp - q.h, q.h - 0.4, (_x, _y, z) => (z > 0.5 ? '#b98149' : '#7a4c33')), skum = new THREE.Mesh(ihop([lager(1.3, -1.2, 0.07, '#8fdaf0'), lager(0.55, -1.2, 0.1, '#e4f9fd')]), skumfarg);
  const g = new THREE.Group();
  const matta = lager(0, q.topp - 0.4, 0.4, '#8fcf55');
  g.add(utanSkugga(sak(matta, 0, markfarg)), markkontur(matta, 0.09), utanSkugga(sak(jord, 0)), skum);
  vy.rot.add(g);
  vy.bitar.push({ g, z: q.z, d: q.d });
  // Ligger ön högre än den före syns jorden som en vägg.
  const fore = b.block.find((p) => p.typ === 'mark' && p.topp < q.topp - 1 && Math.abs(p.z - p.d / 2 - z0) < 0.1);
  if (fore) jordvagg(b, q, fore.topp, { stort: in_, smatt } as Pensel);
  // På muren och i den lösa jorden växer inget, och på gräsbanken står allt lite högre upp.
  const vax = vaxplats(b);
  // Vid stranden är hörnen rundade, så där växer inget längs sidan.
  const torrt = (z: number) => !(fri.fram && z > z0 - 3) && !(fri.bak && z < z1 + 3);
  for (let z = z0 - 0.4, n = 0; z > z1; z -= 0.55, n++)
    if (torrt(z))
      for (const s of [-1, 1]) for (const r of [0, 1]) in_(z, gras(s * (q.b / 2 + 0.7 + r * 1.6 + slump(n, r) * 0.8), z, 3 + slump(n, 4 + r + s) * 4.5, n * 3 + r, q.topp + (vax(99, z) ?? 0)));
  // Små tuvor av tunna strån, utan kontur så att marken förblir lugn.
  for (let n = 0; n < q.d * 1.1; n++) {
    const z = z1 + slump(n, i) * q.d, x = (slump(n, 9 + i) < 0.5 ? -1 : 1) * (3.4 + slump(n, 8) * 10), y = vax(x, z);
    if (y === null) continue;
    smatt(z, ...[-1, 0, 1, 2].map((k) => pa(stra(0.45 + slump(n, k + 20) * 0.45, k * 0.16, STRAN[(n + k + 3) % 3], 0.06), x + k * 0.1, q.topp + y - 0.02, z + slump(k, n) * 0.16, [0, slump(n, 3), 0])));
  }
  // Ängsblommor i klungor, småsten längs stigen och stora blad, svampar och vass i kanten.
  for (let n = 0; n < q.d * 0.45; n++) {
    const z = z1 + 1.5 + slump(n, i + 30) * (q.d - 3), s = slump(n, i + 31) < 0.5 ? -1 : 1, x = s * (3.6 + slump(n, i + 32) * (q.b / 2 - 4)), f = ANG[Math.floor(slump(n, i + 33) * 4)], y = vax(x, z);
    if (y === null) continue;
    for (let k = 0; k < 4; k++) smatt(z, pa(angsblomma(0.22 + slump(n, k) * 0.25, f), x + (slump(k, n) - 0.5) * 1.5, q.topp + y, z + (slump(k, n + 9) - 0.5) * 1.3, [0, slump(n, k) * 6, 0]));
  }
  for (let n = 0; n < q.d * 0.7; n++) {
    const z = z1 + 2 + slump(n, i + 40) * (q.d - 4), s = n % 2 ? 1 : -1, st = 0.07 + slump(n, i + 41) * 0.13, x = Math.sin(z * 0.2) * 0.7 + s * (1.45 + slump(n, 42) * 0.8), y = vax(x, z);
    if (y !== null) smatt(z, pa(boll(st, n % 3 ? '#cfc6b4' : '#b3a894', 7), x, q.topp + y, z, [0, n, 0], [1.3, 0.6, 1]));
  }
  for (let n = 0; n < q.d / 5; n++) {
    const z = z1 + (n + 0.3 + slump(n, i + 50) * 0.4) * 5, s = n % 2 ? -1 : 1, x = s * (q.b / 2 - 0.1 + slump(n, 51) * 0.5);
    if (z > z0 || !torrt(z) || vax(x, z)) continue;
    if (n % 3 < 2) for (let k = 0; k < 5; k++) in_(z, pa(storblad(1.5 + slump(n, k + 52) * 1.1, 0.55, BUSK[(n + k) % 3]), x, q.topp - 0.1, z, [0, k * 1.26 + n, 0]));
    else for (let k = 0; k < 3; k++) {
      const h = 0.7 + slump(n, k + 60) * 0.9, xk = s * (q.b / 2 + h * 0.52 + k * 0.42), zk = z + (k - 1) * 0.6;
      in_(z, pa(cyl(h * 0.13, h * 0.2, h, '#fbeed6', 10), xk, q.topp + h / 2 - 0.05, zk), pa(boll(h * 0.55, (_x, y) => (y > 0 ? '#f0b46a' : '#fff1d8'), 14), xk, q.topp + h * 0.92, zk, [0, 0, 0], [1, 0.6, 1]));
    }
  }
  for (const [ja, z, rikt] of [[fri.fram, z0, 1], [fri.bak, z1, -1]] as const) if (ja) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const x = s * (q.b / 2 + 0.6 + slump(k, z) * 3.4), zk = z - rikt * (slump(k, z + 3) * 1.6 - 1.4 - Math.min(0, kant(b, z, s * (q.b / 2 - 1)))), h = 2.6 + slump(k, z + 6) * 1.8;
    in_(z - rikt, pa(stra(h * 0.9, 0.5 * s, STRAN[k % 3], 0.13), x + 0.2, -1.3, zk + 0.1), vajande(ihop([pa(cyl(0.035, 0.05, h, '#5f9a3f', 5), 0, h / 2, 0), pa(piller(0.12, 0.42, '#8a5a34'), 0, h, 0)]), h, 0.03).translate(x, -1.3, zk));
    if (k < 3) in_(z - rikt, pa(boll(0.4 + slump(k, z + 8) * 0.35, k % 2 ? '#aba596' : '#c0b9a8', 10), x + s, -1.15, z + rikt * (0.9 + slump(k, z + 9) + Math.min(0, kant(b, z, s * (q.b / 2 - 1)))), [0, k, 0], [1.3, 0.7, 1]));
  }
  for (let n = 0; n < q.d / 6; n++) {
    const z = z1 + (n + 0.5) * 6, s = n % 2 ? 1 : -1, h = 4 + slump(n, i + 5) * 5, x = s * (q.b / 2 + 0.4), f = BLAD[(n + i) % 4];
    if (z < z0 && torrt(z)) in_(z, pa(blomform(h, 2 + slump(n, 3) * 1.2, f), x, q.topp + (vax(x, z) ?? 0), z, [0, -s * 0.3, 0]));
  }
}

/** Gräsmattan mellan husets dörr och banans början. Syns bara när öppningens kamera åker ut. */
export function grasmattan({ gard, rot }: Varldsvy, { zMax: z, bredd }: Bana) {
  // Mattan går in under banans egen mark, så att skarven och stranden inte syns.
  const matta = farga(new THREE.PlaneGeometry(70, 34, 1, 34).rotateX(-P / 2).translate(0, 0, z + 14), '#8fcf55'), a = matta.attributes.position;
  for (let i = 0; i < a.count; i++) a.setY(i, Math.max(-0.05, Math.min(0.1, (a.getZ(i) - z + 2.5) * 0.08)));
  const mark = new THREE.Mesh(matta, markfarg), vaxer: G[] = [], sma: G[] = [], h = bredd / 2;
  mark.receiveShadow = true;
  for (let n = 0; n < 30; n++) for (const s of [-1, 1]) {
    const zn = z - 2 + n * 0.55;
    for (const r of [0, 1, 2]) vaxer.push(gras(s * (h - 2.4 + r * 1.5 + slump(n, r + s) * 0.9), zn, 2.2 + slump(n, 4 + r + s) * 3.6 + r, n * 3 + r, 0.1));
    if (n % 5 === 2) vaxer.push(pa(blomform(2.6 + slump(n, s) * 2.6, 1.7 + slump(n, 3) * 0.9, BLAD[(n + (s > 0 ? 2 : 0)) % 4]), s * (h - 3.2), 0.1, zn, [0, -s * 0.3, 0]));
    if (n % 2) sma.push(...[-1, 0, 1].map((k) => pa(stra(0.4 + slump(n, k + 20) * 0.4, k * 0.16, STRAN[(n + k + 3) % 3], 0.06), s * (3 + slump(n, s + 7) * 6) + k * 0.1, 0.08, zn)));
  }
  gard.add(mark, sak(ihop(vaxer), 0.05), new THREE.Mesh(ihop(sma), malat));
  gard.visible = false;
  rot.add(gard);
}
