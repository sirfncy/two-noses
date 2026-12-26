import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, farga, hud, ihop, konturform, pa, ror, sak, slump } from './former';
import { Flock, ihav, samman } from './havsfarg';
import { grenkorall, hjarnkorall } from './korall';
import type { Sandmoln } from './sandmoln';
import { PARLOR } from './parlfarg';
import type { Varldsvy } from './varldsvy';

/**
 * Porten: en jättelik mussla som står på högkant i kanjonen och sover. Skalen möts i en vågig söm mitt på vägen, och räfflorna går ut från gångjärnen nere vid väggarna.
 * Den har tre ögon, ett i färgen på varje pärla. Lyser pärlan i närheten öppnas ögat. För varje pärla som far in i sitt öga knakar porten till och går upp på glänt, och efter den tredje slår den upp sig som två dörrar, inåt längs kanjonens sidor.
 */
type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Från mitten ut till gångjärnen, hur högt skalen går, hur mycket de buktar, hur långt de öppnas och hur mycket längre de viks när kameran ska förbi. */
export const PORT = { ut: 3.5, hojd: 7.5, bukt: 0.92, vid: 1.5, undan: 0.95 };
const { ut: W, hojd: H, bukt: BUKT } = PORT;
/** Sömmen mellan skalen: hur långt från mitten den är på varje höjd. */
const sommen = (y: number) => 0.3 * sin(y * 2.3 + 0.7);
const RAFFLOR = 9, NAV: [number, number] = [0.2, 0.75];
/** Ögonens plats, i portens mått: x, y, radie och vilket skal de sitter på. */
export const OGON: { x: number; y: number; r: number; s: -1 | 1 }[] = [{ x: -1.95, y: 4.35, r: 0.5, s: -1 }, { x: 0.1, y: 6.05, r: 0.56, s: -1 }, { x: 1.95, y: 4.35, r: 0.5, s: 1 }];

/** En rund bit av ett klot, vänd framåt. */
const kalott = (r: number, vid: number, f: string) => farga(new THREE.SphereGeometry(r, 26, 5, 0, 2 * P, 0, vid).rotateX(P / 2), f);
/** Hur långt en punkt är från skalets gångjärn. */
const ute = (s: -1 | 1, x: number) => W - s * x;
/** Ett skal, i portens mått: x från mitten och y höjden. */
function skalet(s: -1 | 1) {
  const kant = (y: number) => W - s * sommen(y), topp = (u: number) => H - 1.15 * (1 - sin(klam(u / W) * P * 0.5)) + 0.14 * cos(u * 5), inne = (u: number, y: number) => u < kant(y) && y < topp(u) && y > -0.3 && u > -0.02;
  const N = 64, K = 9, a0 = -0.24, a1 = P / 2 + 0.09, langst = (a: number) => { let t = 0.2; while (t < 9 && inne(NAV[0] + cos(a) * t, NAV[1] + sin(a) * t)) t += 0.04; return t; };
  /** Hur långt fram skalet är: det buktar mest en bit från gångjärnet, med räfflor ut till kanten. */
  const fram = (a: number, rho: number) => BUKT * sin(P * klam(rho) ** 0.66) ** 0.8 + 0.1 * cos(((a - a0) / (a1 - a0)) * RAFFLOR * 2 * P) * Math.sqrt(rho) * (1 - 0.35 * rho) + 0.13;
  const D = Array.from({ length: N + 1 }, (_, i) => langst(a0 + ((a1 - a0) * i) / N));
  const vid = (u: number, y: number) => { const a = Math.atan2(y - NAV[1], u - NAV[0]), i = klam((a - a0) / (a1 - a0)) * N, d = D[Math.floor(i)] + (D[Math.min(N, Math.floor(i) + 1)] - D[Math.floor(i)]) * (i % 1); return fram(a, Math.hypot(u - NAV[0], y - NAV[1]) / d); };
  const punkt = (i: number, rho: number, bak: boolean): P3 => { const a = a0 + ((a1 - a0) * i) / N, u = NAV[0] + cos(a) * D[i] * rho, y = NAV[1] + sin(a) * D[i] * rho, f = fram(a, rho), tjock = Math.min(1, i / 2, (N - i) / 2, 0.15 + rho * 3); return [s * (W - u), y, bak ? f - (f * 0.28 + 0.26) * tjock : f]; };
  const rader = Array.from({ length: N + 1 }, (_, i) => [...Array.from({ length: K + 1 }, (_, k) => punkt(i, k / K, false)), ...Array.from({ length: 4 }, (_, k) => punkt(i, 0.985 * (1 - k / 3), true))]);
  const c = new THREE.Color(), bas = [new THREE.Color('#f3a9bd'), new THREE.Color('#ffdccb'), new THREE.Color('#c97fa6'), new THREE.Color('#b9709f')];
  const g = farga(hud(s < 0 ? [...rader].reverse() : rader, false, false), (x, y) => {
    const u = ute(s, x), a = Math.atan2(y - NAV[1], u - NAV[0]), v = (a - a0) / (a1 - a0), rho = Math.hypot(u - NAV[0], y - NAV[1]) / (D[Math.round(klam(v) * N)] || 1), rand = cos(v * RAFFLOR * 2 * P);
    // Ljusa ryggar och mörka fåror, och årsringar som följer kanten.
    c.copy(bas[0]).lerp(bas[1], mjuk((rand + 0.15) * 1.1)).lerp(bas[2], 0.75 * mjuk((-0.35 - rand) * 2.4)).lerp(bas[2], 0.42 * mjuk((sin(rho * 21 + brus(u, y, 1) * 2) - 0.45) * 2.4)).lerp(bas[3], 0.75 * mjuk(1 - rho * 4.2));
    return c.lerp(new THREE.Color('#7fb79a'), 0.5 * mjuk((brus(u * 0.9 + 5, y * 0.9, s) - 0.6) * 5) * mjuk(1 - y / 5));
  });
  // Vid gångjärnet möts alla räfflor. Där är linjen smal, annars blir det en svart klump.
  konturform(g);
  const p = g.attributes.position, l = g.attributes.kontur;
  for (let i = 0; i < p.count; i++) { const k = 0.2 + 0.8 * mjuk(Math.hypot(ute(s, p.getX(i)) - NAV[0], p.getY(i) - NAV[1]) / 2.4); l.setXYZ(i, l.getX(i) * k, l.getY(i) * k, l.getZ(i) * k); }
  return { g, vid };
}

export function musselporten(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const { revet } = hav, q = revet.plan.port;
  if (!q) return;
  // Stolparna på sidorna är gammal korall, som skalen har vuxit fast vid.
  const korall = (x: number, y: number, z: number) => (brus(x * 1.6, y * 1.6, z * 1.6) > 0.56 ? '#ffb39c' : '#ff7d73');
  vy.lagg(ihav(sak(samman([-1, 1].flatMap((s) => [
    ror([[s * (W + 0.3), -0.3, -0.1], [s * (W + 0.42), 2.4, 0], [s * (W + 0.26), 4.8, 0.05], [s * (W + 0.4), 7.3, 0]], 0.42, korall, 16, 11), pa(boll(0.5, korall, 14), s * (W + 0.4), 7.35, 0),
    pa(hjarnkorall(0.72, '#ffb03b', s + 3), s * (W - 0.2), 0.34, 0.62), pa(hjarnkorall(0.4, '#ff8fc0', s + 5), s * (W + 0.05), 2.9, 0.5), pa(hjarnkorall(0.34, '#7fe0c4', s + 9), s * (W + 0.15), 5.6, 0.48),
    pa(grenkorall(0.85, s < 0 ? '#ffd84d' : '#b48cf2', s + 12), s * (W + 0.5), 7.6, 0.1),
  ])), 0.05)), q.x, 0, q.z);
  const dorrar = ([-1, 1] as const).map((s) => {
    const { g, vid } = skalet(s), led = new THREE.Group(), delar: G[] = [g];
    // Manteln: en blå läpp som kikar ut längs sömmen, med ljusa prickar.
    const lapp = Array.from({ length: 30 }, (_, i): P3 => { const y = 0.1 + (i / 29) * (H - 0.75); return [sommen(y) + s * (0.1 + 0.07 * sin(y * 7.1 + s)), y, 0.2 + 0.07 * sin(y * 5.3 + s * 2)]; });
    delar.push(farga(ror(lapp, 0.17, '#fff', 58, 8), (x, y, z) => (brus(x * 7, y * 5, z * 7) > 0.66 ? '#c9fff2' : brus(x * 2, y * 2.4, z) > 0.5 ? '#35c4cc' : '#2599b8')));
    for (const [i, o] of OGON.entries()) if (o.s === s) {
      const z = vid(ute(s, o.x), o.y) + 0.12;
      // Ögat: vitan, en iris i pärlans färg och en stor pupill som tittar ner mot vägen.
      delar.push(pa(ihop([boll(o.r, '#fffaf4', 20), ...([[1.012, 0.76, '#5b3a58'], [1.024, 0.68, PARLOR[i]], [1.036, 0.5, new THREE.Color(PARLOR[i]).lerp(new THREE.Color('#fff'), 0.4).getStyle()], [1.05, 0.33, '#241826']] as const).map(([k, vid_, f]) => kalott(o.r * k, vid_, f))]), o.x, o.y, z, [0.3, -0.1 * Math.sign(o.x), 0]), pa(boll(o.r * 0.17, '#ffffff', 8), o.x + o.r * 0.26, o.y + o.r * 0.22, z + o.r * 0.92));
    }
    // Några havstulpaner nere vid gångjärnet.
    for (let k = 0; k < 4; k++) { const u = 0.7 + slump(k, s + 4) * 1.7, y = 0.7 + slump(k, s + 7) * 1.5; delar.push(pa(boll(0.12 + slump(k, 9) * 0.07, '#f3ead8', 8), s * (W - u), y, vid(u, y) + 0.02, [0, 0, 0], [1, 1, 0.7])); }
    // Skalet svänger runt sin kant vid väggen.
    const form = ihav(sak(samman(delar), 0.05));
    form.position.x = -s * W;
    led.add(form);
    vy.lagg(led, q.x + s * W, 0, q.z);
    return { s, led, vid };
  });
  // Ögonlocken: halva klot som fälls upp och in i skalet.
  const lock = new Flock(farga(new THREE.SphereGeometry(1.13, 22, 12, 0, 2 * P, 0, P / 2).rotateX(P / 2), (x, y, z) => (z < 0.16 ? '#8f5a92' : brus(x * 3, y * 3, z * 3) > 0.55 ? '#ffc6cf' : '#f3a9bd')), OGON.length, 0.05);
  vy.lagg(lock.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = q.z;
  const oppna = OGON.map((_, i) => (revet.ogon[i] ? 1 : 0)), fart = OGON.map(() => 0), o = new THREE.Object3D(), inne = new THREE.Object3D();
  o.add(inne);
  let vinkel = revet.oppen >= 1 ? 1 : 0, vfart = 0, slog = revet.oppen >= 1, blas = 1, sett = 0;
  vy.uppdatera.push((t, dt) => {
    if (!dorrar[0].led.visible) return;
    // Varje pärla som landar får den att spricka upp en bit till.
    const h = Math.min(dt, 0.04), ljuset = revet.portljus, landat = ljuset ? ljuset.inne.filter((s) => s >= INST.hav.portljus.flyger * 0.9).length : 0, mal = Math.max(mjuk(revet.oppen), landat * 0.045);
    if (landat > sett && revet.oppen < 1) (vfart += 0.55), bubblor.moln(q.x + sommen(3.4), 3.2, q.z + 0.6, 9, 0.16, 1.1), moln.runt(q.x, 0.2, q.z + 0.5, 6, 1.4, 0.5);
    sett = landat;
    vfart += ((mal - vinkel) * 34 - vfart * 9) * h;
    vinkel += vfart * h;
    // Den andas i sömnen, och ruskar på sig när den vaknar.
    const vaken = revet.oppen > 0 && revet.oppen < 1 ? 1 : 0, sover = revet.oppen > 0 ? 0 : 1, andas = 0.012 * sover * (1 + sin(t * 1.1)) + 0.012 * vaken * sin(t * 26);
    // Kameran är tio meter efter hundarna. När den själv ska igenom viker sig skalen in bakom väggarna, annars täcker de en stor del av bilden.
    const undan = PORT.undan * vinkel * mjuk((q.z + 0.5 - (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2) / 5);
    for (const { s, led } of dorrar) led.rotation.y = -s * (PORT.vid * vinkel + andas + undan);
    OGON.forEach((q_, i) => {
      const vaknat = revet.ogon[i] ? 1 : 0, blink = vaknat && sin(t * 0.83 + i * 2.1) > 0.985 ? 1 : 0;
      fart[i] += ((vaknat * (1 - blink) - oppna[i]) * 120 - fart[i] * 13) * h;
      oppna[i] += fart[i] * h;
      const d = dorrar[q_.s < 0 ? 0 : 1], z = d.vid(ute(q_.s, q_.x), q_.y) + 0.12;
      d.led.updateMatrix();
      o.position.set(q_.x - q_.s * W, q_.y, z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(q_.r);
      inne.rotation.x = 0.34 - 2.5 * klam(oppna[i], -0.06, 1.05) + 0.03 * sin(t * 1.1 + i) * (1 - vaknat);
      o.updateMatrixWorld(true);
      lock.m.setMatrixAt(i, inne.matrixWorld.premultiply(d.led.matrix));
    });
    lock.klar();
    if (sover && (blas -= dt) < 0) (blas = 2.6 + sin(t) * 0.8), bubblor.moln(q.x + sommen(3.4), 3.4, q.z + 0.5, 4, 0.12, 0.3);
    if (vinkel > 0.93 && !slog) (slog = true), [-1, 1].forEach((s) => moln.runt(q.x + s * 3, 0.2, q.z - 2.6, 7, 1.3, 0.6)), bubblor.moln(q.x, 3, q.z - 1, 26, 0.2, 2.4, 1.4);
  });
}
