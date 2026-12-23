import * as THREE from 'three';
import { INST } from '../../installningar';
import { BOKHYLLA, OVERHYLLA, PARMHYLLA, TRAPPAN, VAGN } from '../../regler/kontor/trappan';
import { boll, brada, cyl, ihop, lada, pa, piller, prick, ring, svarv } from '../former';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { darr, klam, knappover, lagg, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { liggparm } from './dominovy';
import { bok, K, kartong, P, type G, type V3 } from './form';
import { MARKEN } from './marken';
import { VAGG } from './snitt';
import { Stel } from './stel';

/** Trappan till handtaget. Allt står på hyllorna från början, och det syns vad varje sak ska bli: pärmarna och böckerna glider ner när hyllan lutar och någon skäller, och lådan rullar in på sin vagn. */
const { sin, cos } = Math, T = INST.kontor.trappa.faller, TRA = '#c98f5a', BP = TRAPPAN[2];
interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
const pose = (x: number, y: number, z: number, r: V3 = [0, 0, 0]): Pose => ({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)) });

/** En tjock sagobok på högkant med framsidan mot kameran: ryggen till vänster, sidor av guld och ett märke i en ram. */
function sagobok(b: number, h: number, d: number, f: string, rygg: string, marke: number, s: number): G {
  const GULD = '#f2c14e';
  return ihop([
    pa(lada(b, h, 0.2, f, 0.09), 0, h / 2, d / 2 - 0.1), pa(lada(b, h, 0.2, f, 0.09), 0, h / 2, -d / 2 + 0.1), pa(lada(0.24, h, d, rygg, 0.1), -b / 2 + 0.12, h / 2, 0), pa(brada(b - 0.36, h - 0.2, d - 0.3, '#fff0cf'), 0.02, h / 2, 0),
    ...[0.18, 0.5, 0.82].map((y) => pa(lada(0.3, 0.16, d - 0.1, GULD, 0.05), -b / 2 + 0.11, h * y, 0)),
    // En smal guldram med knoppar i hörnen.
    ...[-1, 1].flatMap((s2) => [pa(lada(b * 0.72, 0.07, 0.05, GULD, 0.02), 0.12, h / 2 + s2 * h * 0.41, d / 2 + 0.01), pa(lada(0.07, h * 0.82, 0.05, GULD, 0.02), 0.12 + s2 * b * 0.36, h / 2, d / 2 + 0.01), ...[-1, 1].map((q) => pa(boll(0.13, GULD, 10), 0.12 + s2 * b * 0.36, h / 2 + q * h * 0.41, d / 2 + 0.02, [0, 0, 0], [1, 1, 0.5]))]),
    ...MARKEN[marke]().map((g) => pa(g, 0.12, h * 0.52, d / 2 + 0.02, [0, 0, 0], [s, s, 1.2])),
  ]);
}
/** Lådan på vagnen. Den gula bården med prickar visar vem som kan knuffa den, och på högra sidan sitter en ögla att hålla fast i. */
function vagnen(): G {
  const { b, d, topp } = BP, h = topp - 0.86, y = 1.55, del: G[] = [
    pa(lada(b - 0.24, 0.24, d - 0.2, '#6f86b8', 0.1), 0, 0.72, 0), pa(kartong(b, h, d, 0, false), 0, 0.86, 0),
    pa(lada(b + 0.06, 0.6, d + 0.06, '#fff6e2', 0.12), 0, y, 0), pa(lada(b + 0.1, 0.46, d + 0.1, VEMFARG.klibb, 0.12), 0, y, 0),
    pa(ring(0.3, 0.09, VEMFARG.klibb, P * 2, [7, 24]), b / 2 + 0.2, 1.15, 0, [0.12, 0, 0]),
  ];
  for (let i = 0; i < 7; i++) del.push(prick(new THREE.Vector3((i / 6 - 0.5) * (b - 0.5), y, d / 2 + 0.06), new THREE.Vector3(0, 0, 1), 0.09, '#fff6e2'));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) del.push(prick(new THREE.Vector3(s * (b / 2 + 0.06), y, (i / 5 - 0.5) * (d - 0.5)), new THREE.Vector3(s, 0, 0), 0.09, '#fff6e2'));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) del.push(pa(piller(0.09, 0.36, K.metall), x * 1.15, 0.5, z * 0.95));
  return ihop(del);
}
const hjulet = (): G => ihop([pa(cyl(0.34, 0.34, 0.22, K.mork, 22), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(0.2, 0.2, 0.25, '#dfe5ee', 16), 0, 0, 0, [P / 2, 0, 0]), ...[0, 1, 2].map((i) => pa(brada(0.34, 0.06, 0.27, K.metall), 0, 0, 0, [0, 0, (i * P) / 3]))]);
/** Knoppen i änden av ett band som den stora drar i. */
const knoppen = (): G[] => [boll(0.26, VEMFARG.klibb, 18), pa(svarv([[0.2, 0], [0.15, 0.12], [0.08, 0.2], [0, 0.2]], '#fff6e2', 14), 0, 0.2, 0), ...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785, u = new THREE.Vector3(sin(a), i % 2 ? 0.4 : -0.4, cos(a)).normalize(); return prick(u.clone().multiplyScalar(0.26), u, 0.052, '#fff6e2'); })];

const [m0, m1, m2] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()], ETT = new THREE.Vector3(1, 1, 1), [pv, qv, av, bv] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
/** Allt på en lös hyllplan följer med när den lutar över konsolens ände, vid (x, y). */
const lutning = (x: number, y: number, v: number) => m1.makeTranslation(x, y, 0).multiply(m2.makeRotationZ(v)).multiply(m2.makeTranslation(-x, -y, 0));

export function trappan({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.final, V = PARMHYLLA, B = BOKHYLLA, O = OVERHYLLA;
  // ---------- Hyllorna: konsoler på väggen och lösa plan ----------
  const konsol = (s: number, y: number, z: number, l: number) => [pa(lada(l, 0.3, 0.36, '#fffaf0', 0.1), s * (14 - l / 2), y - 0.42, z), pa(lada(0.34, l * 0.62, 0.36, '#fffaf0', 0.1), s * 13.8, y - 0.4 - l * 0.3, z), pa(piller(0.13, l * 0.82, '#fffaf0'), s * (14 - l * 0.34), y - 0.4 - l * 0.26, z, [0, 0, s * 0.92])];
  pensel.stort(V.z, ...[-1.25, 1.25].flatMap((d) => konsol(-1, V.y, V.z + d, 4.4)));
  pensel.stort(B.z, ...[-1.05, 1.05].flatMap((d) => konsol(1, B.y, B.z + d, 5)), pa(lada(6.4, 0.28, 3.3, TRA, 0.1), 10.9, B.y - 0.14, B.z));
  pensel.stort(O.z, ...[-1.7, 1.7].flatMap((d) => konsol(-1, O.y, O.z + d, 5.6)));

  // ---------- Allt som rör sig i ett enda ritanrop ----------
  const N = { planV: 0, planO: 1, parm: 2, bok: 5, saga: 8, vagn: 10, hjul: 11 } as const;
  const stel = new Stel(vy, [
    pa(lada(6, 0.28, 4, TRA, 0.1), 0, -0.14, 0), pa(lada(7.2, 0.3, 5.4, TRA, 0.1), 0, -0.15, 0),
    liggparm(4, 1.1, 3, '#e8604c'), liggparm(3.8, 1.1, 2.8, '#8a62b8'), liggparm(3.8, 1.1, 2.8, '#ffc933'),
    bok(3.8, 1.5, 2.7, '#3f7fc4'), bok(3.7, 1.4, 2.6, '#ff8a3c'), bok(3.8, 1.5, 2.7, '#3f9a7a'),
    sagobok(3.8, TRAPPAN[4].topp, 2.7, '#5a56a8', '#484489', 6, 2.3), sagobok(5, TRAPPAN[5].topp, 3.4, '#c2475c', '#9c3549', 7, 3),
    vagnen(), ...[0, 1, 2, 3].map(hjulet),
  ], -407, 26, 0.05, VAGG);
  // Var var och en står från början, var den landar och när den släpper och landar.
  interface Fall { nr: number; fran: Pose; till: Pose; t0: number; t1: number; hopp: number; hylla: 'V' | 'B' | 'O' }
  const S = TRAPPAN, FALL: Fall[] = [
    { nr: 2, fran: pose(-8.35, V.y + 2, V.z + 0.25, [0, 0, P / 2]), till: pose(S[0].x, 0, S[0].z), t0: 0.05, t1: T.parmar[0], hopp: 0.8, hylla: 'V' },
    { nr: 3, fran: pose(-9.55, V.y + 1.9, V.z + 0.1, [0, 0, P / 2]), till: pose(S[1].x + 0.12, 0, S[1].z, [0, 0.03, 0]), t0: 0.16, t1: T.parmar[0] + 0.17, hopp: 0.9, hylla: 'V' },
    { nr: 4, fran: pose(-10.75, V.y + 1.9, V.z, [0, 0, P / 2]), till: pose(S[1].x, 1.1, S[1].z, [0, -0.02, 0]), t0: 0.3, t1: T.parmar[1], hopp: 1, hylla: 'V' },
    { nr: 5, fran: pose(8.15, B.y + 1.9, B.z + 0.1, [0, 0, -P / 2]), till: pose(S[3].x - 0.06, 0, S[3].z, [0, 0.04, 0]), t0: 0.04, t1: T.bocker[0] - 0.32, hopp: 0.7, hylla: 'B' },
    { nr: 6, fran: pose(9.75, B.y + 1.85, B.z, [0, 0, -P / 2]), till: pose(S[3].x + 0.08, 1.5, S[3].z, [0, -0.05, 0]), t0: 0.14, t1: T.bocker[0] - 0.15, hopp: 0.9, hylla: 'B' },
    { nr: 7, fran: pose(11.25, B.y + 1.9, B.z + 0.05, [0, 0, -P / 2]), till: pose(S[3].x, 2.9, S[3].z), t0: 0.24, t1: T.bocker[0], hopp: 1.1, hylla: 'B' },
    { nr: 8, fran: pose(-8.3, O.y, O.z + 0.2, [0, P / 2, 0]), till: pose(S[4].x, 0, S[4].z), t0: 0.1, t1: T.overst[0], hopp: 0.6, hylla: 'O' },
    { nr: 9, fran: pose(-11.5, O.y, O.z, [0, P / 2, 0]), till: pose(S[5].x, 0, S[5].z), t0: 0.34, t1: T.overst[1], hopp: 0.8, hylla: 'O' },
  ];
  // Märket på golvet där lådan ska stå.
  const m = BP.b / 2 - 0.1, n = BP.d / 2 - 0.1, plats = lagg(vy, [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [pa(lada(0.9, 0.03, 0.17, '#ffd35c', 0.01), sx * (m - 0.36), 0.02, sz * n), pa(lada(0.17, 0.03, 0.9, '#ffd35c', 0.01), sx * m, 0.02, sz * (n - 0.36))])), BP.x, 0, BP.z, { kant: 0, skugga: false });

  // ---------- Banden, knopparna och ringarna ----------
  const band = [new Rep(0.06, 10), new Rep(0.05, 6), new Rep(0.05, 6)], knopp = [lagg(vy, knoppen(), V.band[0], 1, V.band[1], { kant: 0.04 }), lagg(vy, knoppen(), O.band[0], 4.3, O.band[1], { kant: 0.04 })];
  band.forEach((r, i) => { vy.rot.add(r.g); vy.bitar.push({ g: r.g, z: i ? O.z + 3 : V.z, d: 8 }); });
  vy.grepp.set('hyllbandet', () => ({ p: knopp[0].position.toArray(), r: 0.22, ut: 0.5 }));
  vy.grepp.set('overbandet', () => ({ p: knopp[1].position.toArray(), r: 0.22, ut: 0.5 }));
  vy.grepp.set('vagnen', () => ({ p: [q.vagn.x + BP.b / 2 + 0.24, 0.95, q.vagn.z], r: 0.24, ut: 0.45 }));
  const tassV = new Tassplats(vy, 'klibb', V.band[0] + 1.3, 0, V.band[1] + 0.6, 'hall', 0.95), tassB = new Tassplats(vy, 'klibb', BP.x + BP.b / 2 + 1.1, 0, BP.z, 'hall', 0.95), tassO = new Tassplats(vy, 'klibb', BP.x - 0.7, BP.topp, BP.z - 0.2, 'hall', 0.8, 1.1), tassL = new Tassplats(vy, 'skall', BP.x - 0.4, BP.topp, BP.z, null, 0.8, 1.1);
  const knapp = [knappover(vy, 'skall', -5.3, V.y + 1.6, V.z + 2.4, 1.1), knappover(vy, 'skall', 5.4, B.y + 0.9, B.z + 2, 1.15), knappover(vy, 'skall', -4.6, O.y + 1.2, O.z + 3, 1.15)];
  const pil = new Visare('klibb');
  vy.rot.add(pil.g);

  const vick = [9, 9, 9];
  const drag = [0, 0];
  const start: Record<'V' | 'O', number> = { V: 0.3, O: 0.3 };
  return {
    rita(_b, t, dt) {
      if (!nara(vy, -396, -422, 46, 10)) return;
      const H = vy.v.hundar, S1 = H[stor], L1 = H[liten];
      vick.forEach((v, i) => (vick[i] = v + dt));
      // Hyllorna lutar när bandet dras, och studsar tillbaka när det som stod där har glidit ner.
      drag[0] = mot(drag[0], q.lutad, 18, dt);
      drag[1] = mot(drag[1], q.lutadOver, 18, dt);
      const VV = -(drag[0] * 0.3) - darr(vick[0], 26, 6) * 0.05, OV = -(drag[1] * 0.27) - darr(vick[2], 26, 6) * 0.045, BV = darr(vick[1], 26, 6) * 0.05;
      stel.satt(N.planV, m0.copy(lutning(-9.7, V.y, VV)).multiply(m2.makeTranslation(-10.9, V.y, V.z)));
      stel.satt(N.planO, m0.copy(lutning(-8.6, O.y, OV)).multiply(m2.makeTranslation(-10.3, O.y, O.z)));
      if (q.parmar < 0) start.V = VV;
      if (q.overst < 0) start.O = OV;
      for (const f of FALL) {
        const s = f.hylla === 'V' ? q.parmar : f.hylla === 'B' ? q.bocker : q.overst, tid = s - f.t0;
        // På hyllan: följ med när den lutar, och glid lite mot kanten.
        const v = f.hylla === 'V' ? (s < 0 ? VV : start.V) : f.hylla === 'O' ? (s < 0 ? OV : start.O) : s < 0 ? BV : 0;
        const [x, y] = f.hylla === 'V' ? [-9.7, V.y] : f.hylla === 'O' ? [-8.6, O.y] : [8.6, B.y];
        m0.copy(lutning(x, y, v)).multiply(m2.compose(f.fran.p, f.fran.q, ETT));
        if (s < 0 || tid <= 0) { stel.satt(f.nr, m0); continue; }
        m0.decompose(pv, qv, av);
        const u = klam(tid / (f.t1 - f.t0)), sedan = s > 9 ? 9 : s - f.t1, e = u < 1 ? u * (0.35 + 0.65 * u) : 1;
        // En båge ner till platsen, och en liten studs när den slår i.
        const y0 = pv.y + (f.till.p.y - pv.y) * u * u + f.hopp * 4 * u * (1 - u) * 0.5 + (sedan > 0 && sedan < 1 ? Math.abs(sin(sedan * 13)) * Math.exp(-sedan * 9) * 0.32 : 0);
        pv.set(pv.x + (f.till.p.x - pv.x) * e, y0, pv.z + (f.till.p.z - pv.z) * mjuk(u, 0.2, 0.95));
        qv.slerp(f.till.q, mjuk(u, 0.05, 0.94));
        if (sedan > 0 && sedan < 1.2) qv.multiply(new THREE.Quaternion().setFromAxisAngle(av.set(0, 0, 1), darr(sedan, 20, 7) * 0.05));
        stel.satt(f.nr, m0.compose(pv, qv, ETT));
      }
      // Vagnen rullar, och hjulen snurrar med.
      const w = q.vagn, gung = w.halls ? sin(t * 9) * 0.004 : 0;
      stel.satt(N.vagn, m0.makeRotationZ(gung).setPosition(w.x, 0, w.z));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], i) => stel.satt(N.hjul + i, m0.makeRotationZ(((VAGN.x - w.x) / 0.34)).setPosition(w.x + sx * 1.15, 0.34, w.z + sz * 0.98)));
      stel.klart();
      plats.visible &&= !w.inne && q.ylat;

      // Bandet hänger från hyllans hörn. När hon drar är det spänt ända till svansen.
      const drarV = S1.fast === 'hyllbandet', drarO = S1.fast === 'overbandet';
      av.set(-8.05, V.y - 0.2, V.z + 1.85).applyMatrix4(lutning(-9.7, V.y, VV));
      bv.set(av.x + 0.35 + sin(t * 1.3) * 0.05, 1.15 + sin(t * 1.9) * 0.03, V.z + 2.4);
      if (q.parmar < 0) bv.lerp(pv.set(V.band[0] + 0.1, 0.78, V.band[1] + 0.12), klam(drag[0] * 1.5));
      knopp[0].position.lerp(bv, Math.min(1, dt * 14));
      band[0].satt(av, knopp[0].position, (1 - drag[0]) * 0.12);
      // Det övre går upp över en trissa i taket, och därifrån till hyllans inre kant.
      knopp[1].position.y = mot(knopp[1].position.y, 4.35 - drag[1] * 0.75 + sin(t * 1.7) * 0.03, 14, dt);
      knopp[1].position.x = O.band[0] + sin(t * 1.1) * 0.04 * (1 - drag[1]);
      band[1].satt(av.set(O.band[0], 19, O.band[1]), knopp[1].position, 0);
      band[2].satt(av.set(-13.4, 19, O.z + 2.3), bv.set(-13.4, O.y, O.z + 2.3).applyMatrix4(lutning(-8.6, O.y, OV)), 0);

      const naraV = H.some((h) => h.z < V.band[1] + 14) && q.ylat && q.parmar < 0, klarV = q.parmar > 1.2;
      tassV.rita(t, dt, naraV, vy.lockar(V.band[0] + 1.3, V.band[1] + 0.6, 1.5), drarV);
      tassB.rita(t, dt, w.inne && q.bocker < 0, vy.lockar(BP.x + BP.b / 2 + 1.1, BP.z, 1.5), w.halls);
      tassL.rita(t, dt, w.inne && q.bocker < 0, L1.y > 2.8, false);
      tassO.rita(t, dt, q.bocker > 1 && q.overst < 0, S1.y > 2.8, drarO);
      knapp[0].rita(t, dt, q.parmar < 0 && drag[0] > 0.6, true);
      knapp[1].rita(t, dt, q.bocker < 0 && w.inne && w.halls && L1.y > 2.8, true);
      knapp[2].rita(t, dt, q.overst < 0 && drag[1] > 0.6 && L1.y > 2.8, true);
      // En pil visar åt vilket håll lådan ska, så länge ingen knuffar den.
      pil.g.position.set(w.x - 0.4, 4.4, w.z);
      pil.rita(t, dt, klarV && !w.inne && q.bocker < 0 && !S1.knuffar && Math.hypot(S1.x - w.x, S1.z - w.z) < 9, P / 2);
    },
    handelse(sc, h) {
      const { x, y, z } = h, nr = h.nr ?? 0, varld = sc.varld;
      if (h.typ === 'kontor:vickar') { vick[nr] = 0; varld?.puff([-7.6, 7.6, -6.7][nr], y + 0.2, z + 1.6, '#efe4d0', 4, 1.4); }
      if (h.typ === 'kontor:parmar' || h.typ === 'kontor:bocker') {
        vick[h.typ === 'kontor:parmar' ? 0 : nr ? 2 : 1] = 0;
        for (let i = 0; i < 10; i++) varld?.kasta((x < 0 ? -8 : 8) + sin(i * 2.4), y + 1.5, z + cos(i * 2.4) * 1.4, (x < 0 ? 1 : -1) * (1.5 + (i % 4)), 2 + (i % 3) * 1.4, cos(i * 1.7) * 1.6, i % 2 ? '#fffaf0' : '#dfe9f4', 0.12);
      }
      if (h.typ === 'kontor:steget') { sc.stot(0.35 + nr * 0.07); varld?.puff(x, 0.2, z + 1.2, '#e9dcc6', 10, 3); varld?.puff(x, y, z, '#fff6e6', 4, 1.6); }
      if (h.typ === 'kontor:vagninne') { sc.stot(0.25); varld?.puff(BP.x - 1.6, 0.2, z, '#e9dcc6', 7, 2); }
    },
  };
}
