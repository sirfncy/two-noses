import * as THREE from 'three';
import type { StamLage } from '../regler/klattring';
import { iSkogen } from '../regler/skogen';
import { bokradie, SKOGEN } from '../varldar/bokskogen';
import { broarna } from './broarna';
import { benform, boll, hud, sak, slump } from './former';
import { Flytt } from './mjukstart';
import { Handlingsknapp } from './symbol';
import { Ring, tassmarke } from './ringar';
import { ihopLys, Klunga, LJUS, lys, lysmalat, vaken, type Plats, type Sken } from './skogsljus';
import { fargaMed, rotform, tjocktlov, type P3 } from './skogsform';
import type { Pensel, Varldsvy } from './varldsvy';

/** Bärnstenen i barken, som tänds av ett skall, märkena där man börjar klättra, och knoppen högst upp på den ihåliga boken. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** En klump bärnsten: en stor droppe som har stelnat på väg ner längs barken, med ett litet löv som fastnade för länge sedan. */
export function klump() {
  const c = new THREE.Color(), kant = new THREE.Color('#b8590f'), mitt = new THREE.Color('#ee8f1c'), ljus = new THREE.Color('#ffc548');
  const droppe = (r: number, h: number, n: number) => fargaMed(hud(Array.from({ length: n }, (_, i) => { const a = -(i / n) * 2 * P; return ([[0.02, 0.62], [0.2, 0.55], [0.42, 0.36], [0.72, 0.08], [0.95, -0.2], [1, -0.42], [0.86, -0.68], [0.5, -0.86], [0.02, -0.92]] as const).map(([x, y]): P3 => [Math.sin(a) * x * r * (1 + 0.04 * Math.sin(a * 3 + r * 9)), y * h, Math.cos(a) * x * r * 0.74]); })), (x, y, z) => c.copy(kant).lerp(mitt, klam(z / r / 0.5)).lerp(ljus, klam(0.55 - (y / h) * 0.9 - (Math.abs(x) / r) * 0.75) * klam(z / r / 0.4)));
  return ihopLys([
    lys(droppe(0.36, 0.62, 18), 1), lys(droppe(0.085, 0.16, 8).translate(0.05, -0.72, 0), 1), lys(droppe(0.055, 0.1, 7).translate(0.02, -0.93, 0), 1),
    lys(boll(0.05, '#fff3c4', 7).scale(0.75, 2.1, 0.5).rotateZ(-0.34).translate(-0.15, 0.05, 0.235), 1), lys(boll(0.024, '#fff3c4', 6).translate(-0.215, -0.17, 0.215), 1),
    lys(tjocktlov(0.24, '#a34d0c', 0.1).rotateX(P / 2).rotateZ(0.9).translate(0.09, -0.16, 0.262), 0.8),
  ]);
}

/** Var klumpen sitter i barken vid varje grepp, och åt vilket håll den är vänd. */
function klumparna(q: StamLage): { p: P3; vrid: number }[] {
  const boken = q.s.id === 'boken', [mx, mz] = boken ? SKOGEN.BOKEN.mitt : [SKOGEN.ROTSTAM.x, SKOGEN.ROTSTAM.z];
  // Klumpen sitter där nosen är när den klättrar, så att tassarna tar tag strax under.
  return q.s.grepp.map(([x, y, z]) => { const a = Math.atan2(x - mx, z - mz), h = y + 1.35, r = boken ? bokradie(h, a) : 1.3 - h * 0.035; return { p: [mx + Math.sin(a) * r, h, mz + Math.cos(a) * r], vrid: a }; });
}

/** Knoppen på bokens kant. Den lutar sig ut över hålet efter ljuset, slår ut när det lyser där nerifrån och har guldbenet i sig. */
function knoppen(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const { bok } = iSkogen(vy.v), { knopp: [x, y, z] } = bok.d, [mx, mz] = SKOGEN.BOKEN.mitt, ut = Math.atan2(x - mx, z - mz), sx = Math.sin(ut), sz = Math.cos(ut), rot: P3 = [mx + sx * 1.55, y - 0.95, mz + sz * 1.55];
  stort(z, rotform([rot, [rot[0] + sx * 0.12, y - 0.62, rot[2] + sz * 0.12], [x + sx * 0.4, y - 0.36, z + sz * 0.4], [x, y - 0.3, z]], (t) => 0.1 - 0.03 * t, { n: 12, sidor: 7, ton: '#5f9d80', mossa: 0, fro: 5 }), ...[0, 1, 2].map((k) => tjocktlov(0.62, k % 2 ? '#3f8f72' : '#4fa27a', 0.24, 0.3).translate(0, 0, 0.26).rotateX(-0.35).rotateY(ut + 2 + k * 1.3).translate(rot[0] + sx * 0.1, y - 0.72, rot[2] + sz * 0.1)));
  const blad = tjocktlov(0.78, '#ffd98a', 0.34, 0.42, 7).translate(0, 0, 0.39).rotateX(-P / 2), p = blad.attributes.position, c = blad.attributes.color, topp = new THREE.Color('#ff9fc0'), bas = new THREE.Color('#fff0c4'), f = new THREE.Color();
  for (let i = 0; i < p.count; i++) f.lerpColors(bas, topp, Math.min(1, p.getY(i) / 0.62)).toArray(c.array as Float32Array, i * 3);
  const N = 9, platser: Plats[] = Array.from({ length: N }, () => ({ x, y: y - 0.3, z, s: 1, vaken: 0, q: new THREE.Quaternion() })), klunga = new Klunga(vy, lys(blad, 0.95), platser, 0.03, { skugga: true });
  const kalla = ljus.ny({ x, y: y + 0.1, z, r: 1, gloria: 1.6, bak: true, farg: '#ffd98a', lampa: 4 }), e = new THREE.Euler(0, 0, 0, 'YXZ');
  // Benet sticker upp ur den slutna knoppen, så att man ser vad som väntar.
  const ben = vy.lagg(sak(benform('#ffd257'), 0.03), x, y + 0.42, z);
  ben.scale.setScalar(2.6);
  let o = 0, v = 0;
  vy.uppdatera.push((t, dt) => {
    const zz = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    v += ((bok.oppen - o) * 60 - v * 9) * dt;
    o += v * dt;
    platser.forEach((q, i) => { const inre = i % 3 === 2, a = (i / N) * 2 * P + ut; q.s = (inre ? 0.8 : 1) * (0.84 + 0.16 * o); q.q!.setFromEuler(e.set(0.1 + (inre ? 0.62 : 1.05) * o + 0.03 * Math.sin(t * 1.4 + i) * (1 - o), a, 0)); q.vaken = 0.22 + 0.78 * Math.max(0, Math.min(1, o)); });
    klunga.rita(zz);
    ben.visible = !vy.v.ben.has(bok.d.ben) && bok.oppen <= 0.6;
    ben.rotation.set(0.12 * Math.sin(t * 1.3), ut, P / 2 - 0.25 + 0.05 * Math.sin(t * 1.7));
    kalla.styrka = 0.6 * Math.max(0, o);
  });
}

/** Så nära den ihåliga boken är den stora när knappen kommer fram, i meter. */
const NARA_BOKEN = 3.2;
/** Bärnstenen, vägarna över klyftorna och märkena där hundarna ska stå. */
export function barnstenen(vy: Varldsvy, ljus: Sken, pensel: Pensel) {
  const s = iSkogen(vy.v), form = klump(), fasta = [s.rot.klatt, s.bok.klatt], alla = fasta.flatMap((q) => klumparna(q).map((k, n) => ({ q, n, ...k })));
  const platser: Plats[] = alla.map(({ p: [x, y, z], vrid }) => ({ x, y, z, s: 1, vrid, luta: -0.05, rull: (slump(x, y) - 0.5) * 0.3, vaken: 0 })), klunga = new Klunga(vy, form.clone(), platser, 0.045, { skugga: true }), nyss = alla.map(() => 9);
  const kallor = alla.map(({ p: [x, y, z], vrid }) => ljus.ny({ x: x + Math.sin(vrid) * 0.4, y, z: z + Math.cos(vrid) * 0.4, r: 1, gloria: 1.15, farg: LJUS.kada, lampa: 2.2 }));
  broarna(vy, ljus, pensel, form);
  knoppen(vy, ljus, pensel);
  const marken = s.stammar.map((q) => {
    const [fx, fz] = q.s.fot, inne = q.s.inne, knapp = new Handlingsknapp('klibb', 0.8), skall = new Handlingsknapp('skall', 0.7), tass = new THREE.Mesh(vaken(lys(tassmarke('skall', 1.6), 0), 0), lysmalat), under = new Ring(0.85, 'skall', 'klick'), [ux, uz] = inne ?? q.s.under[0] ?? [fx, fz];
    vy.lagg(knapp.g, fx, 2.1, fz + 0.3);
    vy.rot.add(skall.g, tass, under.g);
    return { q, inne, fot: vy.ring(0.95, 'klibb', 'hall', fx, 0.05, fz), under, knapp, skall, tass, plats: new Flytt(9), x: ux, z: uz };
  });
  vy.uppdatera.push((t, dt) => {
    const [e, k] = [vy.v.hundar[vy.v.med('skall')], vy.v.hundar[vy.v.med('klibb')]], z = (e.z + k.z) / 2;
    alla.forEach(({ q, n }, i) => {
      const m = platser[i], tand = q.lyst(n) && !q.klar, fore = m.vaken;
      nyss[i] = tand && fore < 0.2 ? 0 : nyss[i] + dt;
      m.vaken += ((tand ? (n ? 0.95 : 0.7) + 0.08 * Math.sin(t * 3 + i) : 0) - m.vaken) * Math.min(1, dt * (tand ? 14 : 5));
      m.s = 1 + 0.35 * Math.exp(-nyss[i] * 5) * Math.cos(nyss[i] * 18);
      kallor[i].styrka = m.vaken * 0.36;
    });
    klunga.rita(z);
    for (const m of marken) {
      const { q } = m, last = q.sist, uppe = s.gangar.some((g) => g.pa[vy.v.med('klibb')]), borjan = q.ledig && !uppe && !(m.inne && vy.v.ben.has(s.bok.d.ben)) && !vy.film, vantar = q.fas === 'sitter' && q.pa < last && !q.lyst(q.pa + 1), [fx, fz] = q.s.fot, langt = Math.hypot(k.x - fx, k.z - fz), vid = langt < 1.5;
      // Den ihåliga boken är ett sidospår: på håll drar bara benet i toppen, annars ser det ut som vägen vidare.
      m.fot.rita(t, dt, { visa: borjan && (!m.inne || langt < NARA_BOKEN + 0.8), nara: langt < 5, haller: q.fas === 'upp' });
      m.knapp.rita(t, dt, borjan && langt < (m.inne ? NARA_BOKEN : 7), vid);
      const [ux, uz] = m.inne ? [m.inne[0], SKOGEN.BOKEN.z + 2.6] : q.s.under[0] ?? q.s.fot, framme = m.inne ? Math.hypot(e.x - m.inne[0], e.z - m.inne[1]) < m.inne[2] : Math.hypot(e.x - ux, e.z - uz) < 1.3;
      // I den ihåliga boken behövs skallet också när den stora har kommit fram till knoppen.
      const kant = m.inne ? s.bok.gang.pa[vy.v.med('klibb')] : null, ropar = vantar || (!!kant && !kant.sprang && s.bok.oppen < 0.3 && !vy.v.ben.has(s.bok.d.ben));
      m.x = ux;
      m.z = uz;
      m.under.g.position.set(m.x, 0.05, m.z);
      m.plats.steg(dt, ropar && !(m.inne && framme), { x: m.x, y: 0.06, z: m.z });
      m.tass.position.copy(m.plats.har);
      m.tass.scale.setScalar(Math.max(0.001, m.plats.syns));
      m.under.rita(t, dt, { visa: ropar && !(m.inne && framme), nara: framme });
      m.tass.visible = m.plats.syns > 0.04;
      m.skall.g.position.set(m.x, m.inne ? 2.3 : 1.75, m.inne ? SKOGEN.BOKEN.z + 2.2 : m.z);
      m.skall.rita(t, dt, ropar, framme);
    }
  });
  // Den ihåliga boken lyser inifrån: genom hålet i roten och upp ur toppen.
  const boken = s.stam('boken'), [bx, bz] = SKOGEN.BOKEN.mitt, inne = [ljus.ny({ x: bx, y: 0.6, z: bz + 2.4, golv: 0.01, r: 2.1, gloria: 1.5, farg: LJUS.kada, lampa: 5 }), ljus.ny({ x: bx, y: 6.6, z: bz, r: 1, gloria: 2.6, bak: true, mark: 5.6, farg: LJUS.kada, lampa: 5 })];
  vy.uppdatera.push((_, dt) => { for (const k of inne) k.styrka += ((boken.lyser > 0.6 ? 0.75 : boken.lyser > 0 ? 0.4 : 0) - k.styrka) * Math.min(1, dt * 8); });
}
