import * as THREE from 'three';
import { INST } from '../../installningar';
import { bortom, rutan, skalen, type Stenrum } from '../../regler/djungel/stenarna';
import { HALL } from '../../regler/djungel/stenspar';
import { boll, cyl, farga, ihop, kantad, lada, pa, prick, ring, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { Visare } from '../pilar';
import { Ring, VEMFARG, tassmarke } from '../ringar';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { BERG, F } from './farg';
import { P, lian, mossten, ormbunke, skev, stenvagg, type G } from './vaxter';

const N = INST.dino.sten, LJUS = '#e9d7b4', FALT = '#d3bb94', SPAR = '#8d7466', DJUP = '#735c55', BLA = VEMFARG.skall, GUL = VEMFARG.klibb, VIT = '#fff6e2';
const UPP = new THREE.Vector3(0, 1, 0);

/** En rund, huggen sten med ett band för var hund runt magen: den stora lutar sig mot den och den lilla skäller loss den. Banden har prickar, så att man ser att den rullar. */
export function stenen(nr: number): G {
  const r = N.r, g = skev(farga(new THREE.IcosahedronGeometry(r * 0.97, 4), (x, y, z) => { const v = slump(Math.round(x * 5) + nr * 7, Math.round(y * 5) + Math.round(z * 5) * 3); return v > 0.72 ? BERG.mossa : v > 0.35 ? '#cdb795' : '#b89c80'; }), 0.03, nr);
  const band = (y0: number, y1: number, ut: number, f: string) => svarv([0, 0.5, 1].map((t): [number, number] => { const y = y0 + (y1 - y0) * t; return [Math.sqrt(r * r - y * y) + ut, y]; }), f, 30);
  return ihop([
    kantad(g), kantad(band(-0.44, 0.44, 0.005, VIT), 0), kantad(band(-0.38, -0.035, 0.018, GUL), 0), kantad(band(0.035, 0.38, 0.018, BLA), 0),
    ...[-1, 1].flatMap((s) => Array.from({ length: 11 }, (_, i) => { const a = ((i + s * 0.25) / 11) * P * 2, y = s * 0.207, n = new THREE.Vector3(Math.sin(a) * Math.sqrt(r * r - y * y), y, Math.cos(a) * Math.sqrt(r * r - y * y)).divideScalar(r); return kantad(prick(n.clone().multiplyScalar(r + 0.02), n, 0.07, VIT), 0); })),
    // En spiral på var sida, så att det syns åt vilket håll den snurrar.
    ...[-1, 1].map((s) => kantad(pa(ring(0.34, 0.045, '#8a6a58', P * 1.5, [4, 13]), 0, s * r * 0.95, 0, [P / 2, 0, 0]), 0)),
  ]);
}
/** Spåret mellan två rutor: en huggen ränna i golvet med ljusa kanter. */
function rannan(l: number): G[] {
  return [kantad(farga(new THREE.BoxGeometry(l, 0.03, 1.72), LJUS), 0), kantad(pa(farga(new THREE.BoxGeometry(l, 0.034, 1.42), SPAR), 0, 0.004, 0), 0), kantad(pa(farga(new THREE.BoxGeometry(l, 0.036, 0.7), DJUP), 0, 0.007, 0), 0)];
}
const rund = (): G[] => [kantad(cyl(0.86, 0.86, 0.03, LJUS, 20), 0), kantad(pa(cyl(0.71, 0.71, 0.034, SPAR, 20), 0, 0.004, 0), 0), kantad(pa(cyl(0.35, 0.35, 0.036, DJUP, 14), 0, 0.007, 0), 0)];
/** Skylten vid snöret: en sten och en pil som går tillbaka. */
const skylten = (): G => ihop([
  kantad(pa(cyl(0.11, 0.14, 2.7, F.bark, 9), 0, 1.35, 0)), kantad(pa(cyl(0.07, 0.07, 1.1, F.barkljus, 8), 0.45, 2.5, 0, [0, 0, P / 2])),
  kantad(pa(lada(1.24, 0.98, 0.12, F.barkljus, 0.14), -0.1, 1.72, 0.16)), kantad(pa(lada(1.06, 0.8, 0.06, '#f3e2bd', 0.12), -0.1, 1.72, 0.21), 0.4),
  kantad(pa(boll(0.17, '#b89c80', 14), 0.1, 1.62, 0.27, [0, 0, 0], [1, 1, 0.4]), 0.6), kantad(pa(ring(0.171, 0.034, GUL, P * 2, [5, 22]), 0.1, 1.62, 0.3), 0),
  // Pilen går i en båge bakåt över stenen.
  kantad(pa(ring(0.29, 0.045, '#6b4536', P * 1.05, [6, 22]), -0.1, 1.68, 0.27), 0), kantad(pa(farga(new THREE.ConeGeometry(0.12, 0.2, 3), '#6b4536'), -0.4, 1.62, 0.27, [0, 0, P]), 0),
]);
/** Veven: en blå ratt med fyra handtag på en stenfot. */
const ratten = (): G => ihop([kantad(ring(0.52, 0.09, BLA, P * 2, [8, 26]).rotateX(P / 2)), ...[0, 1].map((k) => kantad(pa(cyl(0.05, 0.05, 1.04, VIT, 7), 0, 0, 0, [P / 2, 0, (k * P) / 2 + 0.4]), 0.7)), ...[0, 1, 2, 3].map((k) => { const a = (k * P) / 2 + 0.4; return kantad(pa(boll(0.12, VIT, 10), Math.sin(a) * 0.52, 0.12, Math.cos(a) * 0.52), 0.8); }), kantad(pa(boll(0.15, F.gul, 12), 0, 0.06, 0), 0.8)]);

interface Rumsvy {
  r: Stenrum;
  stenar: THREE.Object3D[];
  pelare: { g: THREE.Object3D; platta: THREE.Object3D; parla: THREE.Object3D; vag: [number, number][]; langd: number; plats: Tassplats; tryckt: number; pa: number }[];
  skiva?: { g: THREE.Object3D; ratt: THREE.Object3D; parla: THREE.Object3D; vag: [number, number][]; langd: number; vrid: number; fart: number; knapp: ReturnType<typeof knappover> };
  skylt: THREE.Object3D;
  snore: THREE.Object3D;
  snoreknapp: ReturnType<typeof knappover>;
  drog: number;
  pil: Visare;
  nerpil: Visare;
}
/** Den inlagda blå linjen från plattan eller ratten till det som rör sig: först tvärs, sedan rakt fram. */
const linjen = ([x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number]): [number, number][] => [[x0, z0], [x1, z0], [x1, z1]];
const langden = (v: [number, number][]) => v.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - v[i][0], p[1] - v[i][1]), 0);
function langs(v: [number, number][], l: number): [number, number] {
  for (let i = 1; i < v.length; i++) { const d = Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); if (l <= d || i === v.length - 1) { const f = d ? klam(l / d) : 1; return [blanda(v[i - 1][0], v[i][0], f), blanda(v[i - 1][1], v[i][1], f)]; } l -= d; }
  return v[0];
}

/** Ruinen med stenarna i spår: golvet, de runda stenarna, pelarna, skivan, snöret och skålarna i vattnet. */
export function ruinen(s: Scen): Del {
  const { vy, d, liten, fast } = s, S = d.sten, H = vy.v.hundar;
  const rum = S.rum.map((q, nr): Rumsvy => {
    const { r } = q, sam = new Samling(0.055), djup = bortom(r), golv = (x: number, z: number, b: number, dj: number) => fast.pynt.lagg(kantad(farga(new THREE.BoxGeometry(b, 0.024, dj), FALT), 0), x, 0.004, z);
    // Golvet av stora plattor, lite olika ljusa, precis där spåren går.
    const kol = r.spar.flat().map((p) => p[0]), rad = r.spar.flat().map((p) => p[1]), x0 = rutan(r, [Math.min(...kol), 0])[0] - 1.5, x1 = rutan(r, [Math.max(...kol), 0])[0] + 1.5, z1 = rutan(r, [0, Math.max(...rad)])[1] + 1.45, z0 = r.kant + 0.12;
    golv((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);
    for (let x = x0, k = 0; x < x1 - 0.4; k++, x += (x1 - x0) / Math.round((x1 - x0) / 2.3)) for (let z = z0, j = 0; z < z1 - 0.4; j++, z += (z1 - z0) / Math.round((z1 - z0) / 2.3)) {
      const b = (x1 - x0) / Math.round((x1 - x0) / 2.3), dj = (z1 - z0) / Math.round((z1 - z0) / 2.3), t = slump(k * 7 + j, nr + 3);
      fast.pynt.lagg(kantad(farga(new THREE.BoxGeometry(b - 0.12, 0.026, dj - 0.12), t > 0.66 ? '#dfcba6' : t > 0.3 ? '#d8c19a' : '#c9b18b'), 0), x + b / 2, 0.008, z + dj / 2);
    }
    // Rännorna. Den som leder ut går ända till kanten.
    for (const [a, b] of r.spar) {
      const [ax, az] = rutan(r, a), [bx, bz0] = rutan(r, b), langst = a[1] < 0, az2 = langst ? r.kant + 0.05 : az, l = Math.hypot(bx - ax, bz0 - az2);
      fast.pynt.lagg(ihop(rannan(l)), (ax + bx) / 2, 0.028 + (ax === bx ? 0.002 : 0), (az2 + bz0) / 2, ax === bx ? P / 2 : 0);
    }
    const noder = new Map<string, [number, number]>();
    for (const [a, b] of r.spar) for (const p of [a, b]) if (p[1] >= 0) noder.set(p.join(), rutan(r, p));
    for (const [x, z] of noder.values()) fast.pynt.lagg(ihop(rund()), x, 0.031, z);
    // Utloppet: två låga stenar vid kanten, och skålarna i vattnet som väntar på stenarna.
    const [ux] = skalen(r, 0);
    for (const k of [-1, 1]) fast.stort.lagg(mossten(0.42, 0.62, nr * 5 + k), ux + k * 1.35, 0, r.kant + 0.35);
    r.stenar.forEach((_, k) => { const [x, z] = skalen(r, k); fast.pynt.lagg(ihop(Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * P * 2; return kantad(pa(mossten(0.27, 0.62, i + k * 3, undefined, 1), Math.sin(a) * 1.24, -0.4, Math.cos(a) * 1.24), 0.8); })), x, -1.1, z); });
    // Pelarna från förr längs sidorna: några hela och några som har fallit.
    for (const sida of [-1, 1]) for (let k = 0; k < 3; k++) {
      const x = sida * (12.7 + (k % 2) * 0.5), z = r.kant + 1.4 + k * 4.4, h = [4.6, 2.2, 3.4][(k + nr + (sida > 0 ? 1 : 0)) % 3];
      fast.stort.lagg(ihop([kantad(pa(skev(cyl(0.62, 0.72, h, FALT, 12), 0.05, k + nr), 0, h / 2, 0)), kantad(pa(lada(1.7, 0.24, 1.7, BERG.ljus, 0.1), 0, 0.12, 0)), ...(h > 3 ? [kantad(pa(lada(1.7, 0.24, 1.7, BERG.ljus, 0.1), 0, h + 0.1, 0))] : []), ...[0.3, 0.6].map((q) => kantad(pa(ring(0.68, 0.05, BERG.mossa, P * 2, [4, 12]), 0, h * q, 0, [P / 2, 0, 0]), 0))]), x, 0, z);
      fast.pynt.lagg(ormbunke(0.9, k + nr * 3, 5), x - sida * 1.1, 0, z + 0.7);
    }
    fast.stort.lagg(stenvagg(4.2, 1.1, nr * 11 + 2, [BERG.mork, BERG.ljus, BERG.mossa]), -12.4, 0, r.kant + 10.6, 0.3);
    fast.pynt.lagg(lian([-13, 5, 0], [-12.6, 1.2, 0.4], 0.6, 0.08, 7, nr), 0, 0, r.kant + 1.4);
    // Det blå inlagda: från plattan till pelaren, från ratten till skivan.
    const inlagd = (v: [number, number][]) => v.slice(1).forEach((p, i) => { const [ax, az] = v[i], l = Math.hypot(p[0] - ax, p[1] - az); if (l > 0.05) for (const [b, f, y] of [[0.36, VIT, 0], [0.22, BLA, 0.004]] as const) fast.pynt.lagg(kantad(farga(new THREE.BoxGeometry(ax === p[0] ? b : l + b, 0.02, ax === p[0] ? l + b : b), f), 0), (ax + p[0]) / 2, 0.022 + y, (az + p[1]) / 2); });
    const lagg = (g: G | G[], x: number, y: number, z: number) => sam.lagg(vy, g, x, y, z), parla = () => lagg([kantad(boll(0.17, '#bfe6ff', 12), 0.7)], 0, -9, r.kant);
    const pelare = r.pelare.map((p, k) => {
      const [x, z] = rutan(r, p), pl = r.plattor[k], v = linjen(pl, [x, z]);
      inlagd(v);
      fast.pynt.lagg(ihop([kantad(ring(0.72, 0.09, BLA, P * 2, [6, 28]).rotateX(P / 2), 0.5)]), x, 0.05, z);
      const g = lagg([kantad(pa(skev(cyl(0.58, 0.62, N.stolpe + 0.1, FALT, 16), 0.03, k), 0, -N.stolpe / 2, 0)), kantad(pa(cyl(0.6, 0.6, 0.16, BLA, 20), 0, 0.01, 0)), kantad(pa(tassmarke('skall', 0.7), 0, 0.11, 0), 0)], x, 0, z);
      const platta = lagg([kantad(cyl(0.98, 1.08, 0.2, BERG.ljus, 24)), kantad(pa(cyl(0.84, 0.84, 0.08, BLA, 24), 0, 0.11, 0), 0.5)], pl[0], 0.02, pl[1]);
      return { g, platta, parla: parla(), vag: v, langd: langden(v), plats: new Tassplats(vy, 'skall', pl[0], 0.14, pl[1], 'hall', 1.05, 1.1), tryckt: 0, pa: 0 };
    });
    let skiva: Rumsvy['skiva'];
    if (r.skiva && r.vev) {
      // Linjen börjar under rattens fot, så att man ser att den hör dit.
      const [x, z] = rutan(r, r.skiva.ruta), v: [number, number][] = [[r.vev[0], r.vev[1] - 0.7], ...linjen(r.vev, [x, z])], R = N.ruta / 2;
      inlagd(v);
      // Två bågar i skivan, en på var sida om den höga listen: så går stenen runt hörnet.
      const bagen = (k: number) => kantad(pa(farga(new THREE.RingGeometry(R - 0.42, R + 0.42, 20, 1, k ? P / 2 : -P / 2, P / 2).rotateX(-P / 2), SPAR), k ? R : -R, 0.075, k ? R : -R), 0);
      const skydd = (g2: G) => { const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getZ(i)); if (l > 1.05) p.setX(i, (p.getX(i) / l) * 1.05), p.setZ(i, (p.getZ(i) / l) * 1.05); } return g2; };
      const g = lagg([kantad(cyl(1.14, 1.2, 0.09, LJUS, 34)), skydd(bagen(0)), skydd(bagen(1)), kantad(pa(lada(1.7, 0.16, 0.2, BLA, 0.06), 0, 0.12, 0, [0, P / 4, 0]), 0.6)], x, 0.045, z);
      fast.stort.lagg(ihop([kantad(pa(skev(cyl(0.34, 0.46, 0.74, BERG.ljus, 12), 0.04, 5), 0, 0.37, 0)), kantad(pa(cyl(0.4, 0.4, 0.12, FALT, 14), 0, 0.76, 0))]), r.vev[0], 0, r.vev[1] - 0.95);
      const ratt = lagg(ratten(), r.vev[0], 0.94, r.vev[1] - 0.95);
      skiva = { g, ratt, parla: parla(), vag: v, langd: langden(v), vrid: q.vand, fart: 9, knapp: knappover(vy, 'skall', r.vev[0], 2.3, r.vev[1] - 0.95, 0.7) };
    }
    const skylt = lagg(skylten(), r.snore[0] - 0.5, 0, r.snore[1] - 0.7), snore = lagg([kantad(pa(cyl(0.05, 0.05, 1.5, '#ecd9a6', 7), 0, -0.75, 0), 0.7), kantad(pa(boll(0.15, BLA, 12), 0, -1.5, 0), 0.8), kantad(pa(farga(new THREE.ConeGeometry(0.14, 0.34, 9), '#8cc4f2'), 0, -1.74, 0), 0.7)], r.snore[0] + 0.35, 2.5, r.snore[1] - 0.7);
    const stenar = q.stenar.map((st, n) => { const g = lagg(stenen(n + nr * 3), st.x, st.y, st.z); g.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), P / 2).premultiply(new THREE.Quaternion().setFromAxisAngle(UPP, n * 0.6 + 0.5)); return g; });
    sam.bygg(vy, (r.kant + 13 + djup) / 2, r.kant + 13 - djup);
    const [pil, nerpil] = [new Visare('klibb'), new Visare('skall')];
    vy.rot.add(pil.g, nerpil.g);
    return { r, stenar, pelare, skiva, skylt, snore, snoreknapp: knappover(vy, 'skall', r.snore[0], 3.3, r.snore[1] - 0.4, 0.7), drog: 9, pil, nerpil };
  });
  // Ringen runt stenen som vaggar och knappen över den lilla: skäll nu. En av varje räcker, för bara en sten i taget kan vagga.
  const skallring = new Ring(1.5, 'skall', 'klick'), skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.72);
  vy.rot.add(skallring.g);
  let vagga = 0;
  const forr = S.rum.map((q) => q.stenar.map((st) => ({ x: st.x, z: st.z }))), axel = new THREE.Vector3(), vrid = new THREE.Quaternion(), mork = new THREE.Vector3();
  let rullar = 0;
  return {
    rita(_bild, t, dt) {
      const vagg = S.vaggar, vst = vagg && S.nu!.stenar[vagg.n], el = vy.hundpa[liten], hors = !!vst && Math.hypot(vst.x - H[liten].x, vst.z - H[liten].z) < INST.forma.radie;
      vagga = mot(vagga, +!!vagg, vagg ? 9 : 14, dt);
      if (vst) skallring.g.position.set(vst.x, 0.07, vst.z);
      skallring.rita(t, dt, { visa: !!vagg, nara: hors });
      skallknapp.g.position.set(el.x, el.y + 2, el.z);
      skallknapp.rita(t, dt, hors, true);
      rum.forEach((w, nr) => {
        const q = S.rum[nr], { r } = w;
        if (!nara(vy, r.kant + 12, bortom(r), 40, 20)) return;
        const har = S.nu === q, led = har ? S.ledtrad : null;
        w.stenar.forEach((g, n) => {
          // Lutar sig den stora mot den vaggar den fram och tillbaka i sin grop, och rullar lite på samma gång.
          const st = q.stenar[n], f = forr[nr][n], gung = har && vagg?.n === n ? vagga * (0.07 + 0.08 * Math.sin(vagg.tid * 7)) : 0, [hx, hz] = gung ? HALL[vagg!.hall] : [0, 0], sx = st.x + hx * gung, sz = st.z + hz * gung;
          const dx = sx - f.x, dz = sz - f.z, l = Math.hypot(dx, dz);
          if (l > 1e-4 && l < 3) g.quaternion.premultiply(vrid.setFromAxisAngle(axel.set(dz / l, 0, -dx / l), l / N.r));
          (f.x = sx), (f.z = sz);
          // I vattnet guppar den aldrig: den ligger fast i sin skål. Den som ska flyttas härnäst vickar lite.
          const vick = led?.typ === 'sten' && led.n === n ? Math.sin(t * 7) * 0.05 * (Math.sin(t * 1.7) > 0 ? 1 : 0) : 0;
          g.position.set(sx + vick, st.y, sz + vick * 0.4);
          rullar = Math.max(rullar, st.till ? st.fart : 0);
        });
        w.pelare.forEach((p, k) => {
          const pq = q.pelare[k], [x, z] = rutan(r, r.pelare[k]), star = pq.kvar > 0;
          p.g.position.set(x, 0.06 + pq.uppe * N.stolpe, z);
          p.tryckt = mot(p.tryckt, +star, 16, dt);
          p.platta.position.y = 0.02 - p.tryckt * 0.09;
          // Pärlan rinner längs linjen när någon ställer sig på plattan.
          p.pa = klam(p.pa + (star ? dt / 0.2 : -dt / 0.35));
          const [px, pz] = langs(p.vag, p.pa * p.langd);
          p.parla.position.set(px, p.pa > 0.02 && p.pa < 0.98 ? 0.12 : -3, pz);
          const visa = har && !q.klar && !q.rullar, tips = S.ledplatta === k;
          p.plats.rita(t, dt, visa, Math.hypot(H[liten].x - r.plattor[k][0], H[liten].z - r.plattor[k][1]) < 2.2 || tips, star);
          w.nerpil.g.position.set(r.plattor[k][0], 2.1, r.plattor[k][1]);
          w.nerpil.rita(t, dt, tips && !star);
        });
        if (w.skiva) {
          const k = w.skiva, v = r.vev!, da = Math.hypot(H[liten].x - v[0], H[liten].z - v[1]) < 2.6;
          k.fart += dt;
          k.vrid = mot(k.vrid, q.vand, 9, dt);
          k.g.rotation.y = k.vrid * (P / 2);
          k.ratt.rotation.y = k.vrid * P + (led?.typ === 'skiva' ? Math.sin(t * 7) * 0.14 : 0);
          const f = klam(k.fart / 0.22), [px, pz] = langs(k.vag, f * k.langd);
          k.parla.position.set(px, f < 1 ? 0.12 : -3, pz);
          k.knapp.rita(t, dt, har && !q.rullar && (da || led?.typ === 'skiva'), da);
        }
        w.drog += dt;
        const drag = mjuk(w.drog, 0, 0.12) * (1 - mjuk(w.drog, 0.3, 0.5)), vid = Math.hypot(H[liten].x - r.snore[0], H[liten].z - r.snore[1]) < 2.6, tips = led?.typ === 'snore';
        if (drag > 0.02) {
          // Snöret följer med munnen så länge den biter.
          mork.copy(vy.munnar[liten]).sub(w.snore.position);
          const l = mork.length();
          w.snore.quaternion.setFromUnitVectors(UPP, mork.multiplyScalar(-1 / l)).slerp(vrid.identity(), 1 - drag);
          w.snore.scale.y = blanda(1, klam(l / 1.5, 0.6, 1.7), drag);
        } else w.snore.scale.y = 1, w.snore.rotation.set(Math.sin(t * 1.3) * 0.05 + darr(w.drog - 0.5, 11, 3) * 0.4 * +(w.drog > 0.5), 0, Math.sin(t * 1.1 + 1) * 0.06 + (tips ? Math.sin(t * 7) * 0.12 : 0));
        w.skylt.rotation.z = darr(w.drog, 20, 6) * 0.06 * +(w.drog < 2);
        w.snoreknapp.rita(t, dt, har && !q.orord && !q.rullar && (vid || tips), vid);
        // Sist av allt en pil som visar åt vilket håll stenen ska.
        const n = led?.typ === 'sten' && led.hall >= 0 ? led.n : -1;
        if (n >= 0 && led?.typ === 'sten') { const [dx, dz] = HALL[led.hall], st = q.stenar[n]; w.pil.g.position.set(st.x + dx * 1.3, 2.5, st.z + dz * 1.3); w.pil.rita(t, dt, true, [-P / 2, P / 2, P, 0][led.hall]); } else w.pil.rita(t, dt, false);
      });
      rullar *= 1 - Math.min(1, dt * 6);
    },
    handelse(_v, h) {
      const damm = '#d9c8a4', w = rum.find((q) => h.z < q.r.kant + 14 && h.z > bortom(q.r) - 1);
      if (h.typ === 'dino:snoret' && w) w.drog = 0;
      if (h.typ === 'dino:skivan' && w?.skiva) w.skiva.fart = 0;
      if (h.typ === 'dino:stenstopp' || h.typ === 'dino:stenratt') vy.puff(h.x, 0.25, h.z, damm, h.typ === 'dino:stenratt' ? 16 : 9, 4);
      if (h.typ === 'dino:stenloss') vy.puff(h.x, 0.3, h.z, '#bfe6ff', 12, 4);
      if (h.typ === 'dino:stenrull') vy.puff(h.x, 0.2, h.z, damm, 8, 3);
      if (h.typ === 'dino:pelaren') vy.puff(h.x, 0.2, h.z, '#cfe6f5', 12, 4);
      if (h.typ === 'dino:stenhem') vy.puff(h.x, 0.15, h.z, damm, 10, 4);
      if (h.typ === 'dino:stenstuds') vy.puff(h.x, -0.2, h.z, '#e6fbff', 14, 5);
      if (h.typ === 'dino:stenplask') vy.puff(h.x, -0.6, h.z, '#e6fbff', 30, 8);
      if (h.typ === 'dino:stenbro') for (const [k] of (w?.stenar ?? []).entries()) { const [x, z] = skalen(w!.r, k); vy.puff(x, 0.6, z, k % 2 ? '#ffe27a' : '#fff6da', 14, 5); }
      if (h.typ === 'dino:stenpek') vy.puff(h.x, 1.6, h.z, '#bfe6ff', 8, 3);
    },
  };
}
