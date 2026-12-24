import * as THREE from 'three';
import { INST } from '../../installningar';
import { MULE, paRyggen } from '../../regler/oken/rygg';
import { MUR, OKEN } from '../../varldar/oknen';
import { boll, cyl, farga, ihop, kantad, pa, ring, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { Visare } from '../pilar';
import { darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { P, tona, type G, type V3 } from './form';
import { kamelen, Ridkamel } from './kameler';

const { sin, cos } = Math, DADEL = ['#8f3d1c', '#b85a24', '#7a2f1b', '#cf7a35'];
/** En klase dadlar som hänger rakt ner. Origo är i stjälken, där svansen eller munnen håller. */
export function dadelklase(k = 1): G {
  const ut: G[] = [kantad(pa(cyl(0.022, 0.03, 0.42, '#d6a24a', 7), 0, -0.1, 0), 0.5), kantad(pa(ring(0.035, 0.02, '#f0c469', P * 2, [6, 12]), 0, 0.12, 0, [P / 2, 0, 0]), 0.4)];
  for (let i = 0; i < 26; i++) {
    const f = i / 25, a = i * 2.4, r = (0.07 + 0.16 * Math.sin(P * (0.16 + f * 0.8))) * k;
    ut.push(kantad(pa(boll(0.072 * k, DADEL[i % 4], 6), sin(a) * r, -0.16 - f * 0.46 * k, cos(a) * r, [0.3 * cos(a), 0, -0.3 * sin(a)], [0.86, 1.32, 0.86]), 0.55));
  }
  return ihop(ut);
}
/** En flätad korg med dadlar i. */
export function korg(r = 0.42, h = 0.44): G {
  const ut: G[] = [kantad(svarv([[0.01, 0], [r * 0.72, 0], [r * 0.8, 0.04], [r * 0.96, h * 0.5], [r, h], [r * 0.9, h], [r * 0.84, h * 0.6], [0.01, h * 0.55]], tona('#a4662f', '#dba358', 0, h), 24))];
  for (let k = 0; k < 4; k++) ut.push(kantad(pa(ring(r * (0.8 + 0.18 * (k / 3)), 0.03, k % 2 ? '#e9bb72' : '#b6763a', P * 2, [6, 26]), 0, 0.06 + (k / 3) * (h - 0.06), 0, [P / 2, 0, 0]), 0.5));
  for (let i = 0; i < 16; i++) ut.push(kantad(pa(boll(0.075, DADEL[i % 4], 7), sin(i * 2.4) * r * 0.62 * Math.sqrt(i / 16), h * 0.94 + 0.05 * slump(i, 2), cos(i * 2.4) * r * 0.62 * Math.sqrt(i / 16), [i, i * 2, 0], [0.86, 1.3, 0.86]), 0.5));
  return ihop(ut);
}

/** De två kamelerna som ligger och tuggar: den vid palmen, som vill ha dadlar och gärna blir kliad, och den vid hyllan, som reser sig när någon skäller. */
export function vilkamelerna(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.vilar, oas = o.oas, H = vy.v.hundar, { dadel, hylla } = OKEN.vila;
  const djurA = new Samling(0.045), djurB = new Samling(0.045), K = [new Ridkamel(kamelen(djurA, 2, dadel.k), q.djur[0]), new Ridkamel(kamelen(djurB, 3, hylla.k), q.djur[1])];
  for (const k of K) vy.rot.add(k.b.g);
  const [bx, bz] = dadel.korg, klase = djurA.lagg(vy, dadelklase(1.05), bx, 0.9, bz), spott = djurA.lagg(vy, kantad(boll(0.13, '#eaf3c8', 8), 0.6), 0, -9, 0);
  djurA.bygg(vy, dadel.z, 8);
  djurB.bygg(vy, hylla.z, 6);
  fast.pynt.lagg(korg(), bx, 0, bz, 0.4);
  // Snörena som benen i palmen hänger i.
  vy.v.bana.godis.forEach((g) => { if (g.y > 3.5 && !g.egen && Math.abs(g.z - dadel.z) < 3) fast.pynt.lagg(kantad(farga(new THREE.CylinderGeometry(0.014, 0.014, 0.75, 5), '#d9b574'), 0.3), g.x, g.y + 0.5, g.z); });
  const p = new THREE.Vector3(bx, 0.95, bz), vid = new THREE.Vector3(), fran = new THREE.Vector3();
  vy.grepp.set('dadel', () => ({ p: [p.x, p.y + 0.06, p.z] as const, r: 0.03, ut: 0.12 }));

  const [kx, kz] = OKEN.oas.kamel, knapp = [knappover(vy, 'skall', kx, 2.75, kz, 0.66), knappover(vy, 'klibb', kx, 2.75, kz, 0.66)];
  const ta = new Tassplats(vy, 'klibb', bx - 0.8, 0.02, bz + 0.3), hall = knappover(vy, 'klibb', bx, 2.1, bz, 0.7), ropa = knappover(vy, 'skall', hylla.x + sin(hylla.vinkel) * 2, 3, hylla.z + cos(hylla.vinkel) * 2, 0.74);
  const hit = [new Visare('skall'), new Visare('klibb')];
  for (const v of hit) vy.rot.add(v.g);
  const blick = [0, 0], nick = [0, 0], stot = [9, 9];
  let nojd = 0;

  return {
    rita(_bild, t, dt) {
      if (!nara(vy, -186, -236, 34, 14)) return;
      const L = H[liten], S = H[stor], till = (n: number, h: typeof L) => Math.hypot(h.x - q.djur[n].x, h.z - q.djur[n].z);
      // ---------- Kamelerna ----------
      nojd = mot(nojd, oas.kliar < 1.6 ? 1 : 0, 6, dt);
      const rap = klam(oas.rap / 0.18) * (1 - mjuk(oas.rap, 0.75, 1.2));
      K.forEach((k, n) => {
        const nar = Math.min(till(n, L), till(n, S)), ligger = 1 - q.f[n], ute = o.ritt.pa.some((r) => r?.kamel === n && r.u > 1), ryck = klam(1 - q.hort[n] / 0.5) * (n ? 1 : 0.5);
        stot[n] += dt;
        blick[n] = mot(blick[n], nar < 5 ? 1 : 0, 3, dt);
        nick[n] = mot(nick[n], q.haller() && !n ? 1 : 0, 5, dt);
        const spottar = q.spott < 0.5 && till(n, H[q.pa]) < 6 ? sin(klam(q.spott / 0.5) * P) : 0, slapp = n ? 0 : 1;
        // När någon är ute på halsen skelar den upp mot nosen och håller sig alldeles still.
        k.rita(vy, {
          tugg: t * (1 + nojd * 0.3 * slapp + nick[n] * 0.9) + 5 + n * 3, lock: 0.82 - blick[n] * 0.5 + nojd * 0.5 * slapp * ligger - ryck * 0.6 - rap * slapp - (ute ? 0.4 : 0) + klam(1 - stot[n] / 0.6) * 0.5,
          nick: (0.1 - blick[n] * 0.12) * ligger - nojd * 0.25 * slapp * ligger - rap * 0.35 * slapp - ryck * 0.3 - spottar * 0.45 + nick[n] * 0.12 * sin(t * 5), kliar: n ? 0 : Math.exp(-oas.kliar * 2.4), rap: Math.max(rap * slapp, spottar * 0.9, klam(1 - stot[n] / 0.8) * 0.5),
        });
        if (!n) k.b.ben[1].under.rotation.x -= Math.abs(sin(t * 17)) * 0.9 * nojd * (oas.kliar < 0.9 ? 1 : 0);
        k.b.g.scale.setScalar(q.djur[n].k * (1 + (n ? 0 : darr(oas.rap, 16, 4) * 0.05)));
      });

      // ---------- Dadlarna: från korgen upp i luften, precis framför nosen ----------
      const f = mjuk(q.dadlar), [nx, ny, nz] = paRyggen(q.djur[0], MULE + 0.3);
      vid.set(blandat(bx, nx - 0.28, f), blandat(0.95, ny + 0.62, f) + sin(f * P) * 0.5, blandat(bz, nz + 0.12, f));
      p.copy(vid);
      klase.position.copy(p);
      klase.rotation.set(sin(t * 2.6) * 0.09 * f, 0, sin(t * 2.1 + 1) * 0.11 * f);
      const pa_ = q.ryttare(0), lag = q.f[0] < 0.08;
      ta.rita(t, dt, Math.hypot(S.x - bx, S.z - bz) < 7.5 && !q.haller(), Math.hypot(S.x - bx, S.z - bz) < INST.oken.vila.korg);
      hall.g.position.set(bx, 2.15, bz);
      hall.rita(t, dt, pa_ === liten && !q.haller() && Math.hypot(S.x - bx, S.z - bz) < 9, Math.hypot(S.x - bx, S.z - bz) < INST.oken.vila.korg);
      // Pilen visar vem som ska upp på ryggen.
      const upp = (n: number, vem: number, h: typeof L, kvar: boolean) => { const [x, y, z] = paRyggen(q.djur[n], 0); hit[vem].g.position.set(x, y + 1.25 + sin(t * 3) * 0.08, z); hit[vem].rita(t, dt, kvar && q.ryttare(n) === null && q.f[n] < 0.1 && till(n, h) < 6.5 && !h.bubbla, P); };
      const kvar = (z: number) => vy.v.bana.godis.some((g, n) => !g.egen && g.y > 3.4 && Math.abs(g.z - z) < 3 && !vy.v.godis.has(n));
      upp(0, 0, L, kvar(dadel.z));
      upp(1, 1, S, kvar(hylla.z));
      ropa.rita(t, dt, q.ryttare(1) === stor && q.ork[1] < 0.5 && till(1, L) < 9, till(1, L) < INST.oken.vila.hor);
      // Den som står där utan att vilja något annat kan klia den.
      const narmast = [liten, stor].map((i) => (H[i].y < 1.6 && !H[i].ombord ? Math.hypot(H[i].x - kx, H[i].z - kz) : 99)), vem = narmast[0] <= narmast[1] ? 0 : 1;
      knapp.forEach((k, n) => k.rita(t, dt, n === vem && narmast[n] < 2.4 && lag && q.kliar && oas.rap > 2, narmast[n] < 2.1));

      // ---------- Spottloskan ----------
      const u = q.spott / 0.35, h = H[q.pa];
      if (q.spott < dt * 1.5) { const n = till(0, h) < till(1, h) ? 0 : 1, [x, y, z] = paRyggen(q.djur[n], 1.9); fran.set(x, y + 0.7 * (1 - q.f[n]), z); }
      spott.position.set(blandat(fran.x, h.x, u), blandat(fran.y, h.y + 0.7, u) + sin(klam(u) * P) * 0.7, blandat(fran.z, h.z, u));
      spott.scale.setScalar(u < 1 ? 1 + sin(t * 40) * 0.15 : 0.001);
    },
    handelse(_v, h) {
      if (h.typ === 'oken:kliar') vy.puff(h.x - 0.4, 1.1, h.z + 0.4, '#e8b98c', 6, 2.4);
      else if (h.typ === 'oken:rapar') for (const k of [-0.25, 0, 0.25]) vy.puff(h.x - 2, 1.75, h.z + k, '#b9d27c', 7, 3.4);
      else if (h.typ === 'oken:rygg' && h.nr! < 2) { stot[h.nr!] = 0; vy.puff(h.x, h.y - 0.1, h.z, '#f3d9b0', h.hund === stor ? 9 : 4, h.hund === stor ? 3 : 1.8); }
      else if (h.typ === 'oken:vilreser' || h.typ === 'oken:villigger') { const k = q.djur[h.nr!]; for (const u of [-0.8, 0.8]) vy.puff(k.x + sin(k.vinkel) * u, 0.15, k.z + cos(k.vinkel) * u, '#ffe0b0', 6, 2.2); }
      else if (h.typ === 'oken:blot') vy.puff(h.x, h.y, h.z, '#eaf3c8', 14, 3.6);
    },
  };
}
const blandat = (a: number, b: number, f: number) => a + (b - a) * klam(f);
export type { V3 };
/** Hyllans mått, för den som bygger muren. */
export const HYLLA = MUR.hylla;
