import * as THREE from 'three';
import { brus } from '../../karaktarer/pals';
import { boll, cyl, farga, ihop, kantad, pa, ror, slump, utanSkugga } from '../former';
import type { Hund } from '../hund';
import { Samling } from '../kontor/samling';
import { skarm, snitt } from '../kontor/snitt';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, GRON } from './farg';
import { nackrosblad } from './langhalsvy';
import { jatteblomma, lian, lov, P } from './vaxter';

const a = new THREE.Vector3(), b = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), TILL = new THREE.Vector3();
/** Vinkeln som får hunden att hänga i framtassarna, och i svansen. */
const I_TASSARNA = -1.28, I_SVANSEN = 1.42;
/** Mitt emellan framtassarna, i världen. */
export function framtassar(hund: Hund, ut: THREE.Vector3) {
  hund.f.g.updateMatrixWorld(true);
  const [p, q] = hund.f.ben.filter((l) => l.fram > 0);
  return ut.set(0, -0.42, 0).applyMatrix4(p.m.matrixWorld).add(a.set(0, -0.42, 0).applyMatrix4(q.m.matrixWorld)).multiplyScalar(0.5);
}
/** Hänger hunden så att framtassarna hamnar i `till`. `sving` är hur mycket kroppen släpar efter. */
export function hangTassar(hund: Hund, till: THREE.Vector3, sving: number, t: number) {
  const { f } = hund;
  f.g.quaternion.setFromEuler(E.set(0, P, 0)).multiply(Q.setFromEuler(E.set(I_TASSARNA - sving, 0, Math.sin(t * 2.1) * 0.06)));
  // Framtassarna sträcks upp om lianen, och bakbenen dinglar.
  f.ben.forEach((l) => { l.m.rotation.x = l.fram > 0 ? -1.15 : 0.35 - sving * 0.8 + Math.sin(t * 5 + l.sida) * 0.16; });
  framtassar(hund, b);
  f.g.position.add(TILL.copy(till).sub(b));
  f.g.updateMatrixWorld(true);
}
/** Hänger hunden upp och ner i svansen, med rumpan i `till`. `strack` sträcker ut framtassarna efter vännen. */
export function hangSvans(hund: Hund, till: THREE.Vector3, sving: number, strack: number, t: number) {
  const { f } = hund;
  f.g.quaternion.setFromEuler(E.set(0, P, 0)).multiply(Q.setFromEuler(E.set(I_SVANSEN - sving - strack * 0.35, 0, Math.sin(t * 1.7) * 0.05)));
  f.ben.forEach((l) => { l.m.rotation.x = l.fram > 0 ? -0.5 - strack * 0.75 + Math.sin(t * 4 + l.sida) * 0.1 * (1 - strack) : 0.5 + Math.sin(t * 3 + l.sida) * 0.1; });
  f.oron.forEach(({ m }) => { m.rotation.x -= 1.1 + sving * 0.9; });
  f.g.updateMatrixWorld(true);
  f.svans.getWorldPosition(b);
  f.g.position.add(TILL.copy(till).sub(b));
  f.g.updateMatrixWorld(true);
  // Svansen räknas ut igen, från rumpan upp runt lianen.
  const lang = hund['svans'], [x, y, z] = [till.x, till.y + 0.62, till.z + sving * 0.4];
  if (lang) lang.rita(f.svans.getWorldPosition(b), a.set(0, 1, 0), { p: [x, y, z], r: 0.11, ut: 0.16 }, t, 0);
}
/** Där den långa kvisten med knoppen växer ut ur stammen, räknat från knoppen. */
const FASTE = [5.7, -0.5, -1] as const;
/** Lianerna över gyttjan: grenarna de hänger i, knopparna man griper i, och bladen som studsar tillbaka den som släpper för tidigt. */
export function lianerna(s: Scen): Del {
  const { vy, d, liten, stor } = s, LUFT = snitt('', 'djungelgren'), { lian: L } = d, D = L.d, H = vy.v.hundar, sam = new Samling(0.045);
  // Den extra öppningen är öppen från början. Stängs den inte blir det ett hål i grenen rakt framför kameran.
  LUFT.iris.value.w = 0;
  // Grova grenar tvärs över ravinen, från jätteträden på var sin sida. Ingen lian hänger i luften.
  const farg = (x: number, y: number, z: number) => (y > 0.1 && brus(x * 0.7, 3, z) > 0.52 ? '#93c455' : brus(x * 0.9, y * 3, z * 3) > 0.55 ? F.barkmork : F.bark);
  /** En gren som sviktar upp: `ox`, `oy` är där den sitter fast i trädet, och `at` åt vilket håll den sträcker sig därifrån. */
  interface Gren { g: THREE.Object3D; z: number; upp: number; ox: number; oy: number; at: number }
  /** Vrider en gren `v` radianer uppåt runt fästet, så att den aldrig lossnar från trädet. */
  const svikta = ({ g, ox, oy, at }: Gren, v: number) => { const r = at * v, c = Math.cos(r), s_ = Math.sin(r); g.rotation.z = r; g.position.set(ox - ox * c + oy * s_, oy - ox * s_ - oy * c, 0); };
  /** Så mycket högre hamnar platsen x på grenen. */
  const upphojd = ({ ox, at }: Gren, v: number, x: number) => Math.sin(v) * (x - ox) * at;
  const LYFT = 0.4, grenar: Gren[] = [];
  for (const [k, z] of [...new Set(D.lianer.map((q) => q.z))].entries()) {
    const har = D.lianer.filter((q) => q.z === z), y = Math.max(...har.map((q) => q.y)) + 0.35, sida = k % 2 ? 1 : -1, slut = har.length > 1 ? 9 : 6;
    // Grenen är smal, så att den inte täcker överkanten när den är närmast kameran. Den rivs upp i ett titthål där den skymmer en hund.
    grenar.push({ z, upp: 0, ox: -sida * 25, oy: y + 3.4, at: sida, g: skarm(vy, z, 4, [ihop([
      kantad(ror([[-sida * 25, y + 3.4, 0], [-sida * 13, y + 1.1, 0.3], [-sida * 3, y + 0.06, 0], [sida * 5, y + 0.12, -0.1], [sida * slut, y + 1.2, 0.2]], 0.19, farg, 26, 7)),
      ...[-19, -13.5].map((x, i) => pa(lov(1 + (i % 2) * 0.4, i + k * 3, 0.55), sida * x, y + 2, 0.2)), pa(lov(0.55, k * 3 + 2, 0.5), sida * slut, y + 1.4, 0.2),
      // Små lianer som bara hänger där. De hör till grenen och följer med när den sviktar.
      ...[0, 1, 2, 3, 4, 5].map((i) => pa(lian([0, 0, 0], [0.2, -2.6 - slump(i, k) * 3.4, 0], 0, 0.06, 6, i + k * 7), -sida * (8 + i * 2.6), y + 0.6 + i * 0.22, 0.2)),
      ...har.map((q) => kantad(ror([[q.x - 0.25, y, 0.32], [q.x, y + 0.42, 0], [q.x + 0.2, y - 0.02, -0.34], [q.x - 0.1, y - 0.38, 0], [q.x - 0.25, y, 0.3]], 0.13, GRON.gras, 12, 7))),
    ]).translate(0, 0, z)], 0.05, LUFT) });
  }
  // Knoppen som håller den sista lianen, i en egen kvist.
  const [kx, ky, kz] = D.knopp;
  // Trädet står med rötterna i stranden, där det finns mark även i viken. Stammen står alltid kvar, och bara den långa kvisten sviktar.
  skarm(vy, kz - 1.8, 3, [ihop([
    kantad(ror([[7.1, -ky - 0.3, -2], [6.85, -ky + 1.6, -1.8], [6.3, -ky + 2.9, -1.35], [FASTE[0], FASTE[1], FASTE[2]], [4.9, FASTE[1] + 1.1, -0.9]], 0.26, F.bark, 14, 8)), pa(lov(0.85, 11, 0.7), 5, FASTE[1] + 1.3, -0.9), ...[0, 1, 2, 3].map((i) => kantad(ror([[7.05, -ky + 0.75, -1.95], [7.1 + Math.cos(i * 1.7) * 0.42, -ky + 0.25, -2 + Math.sin(i * 1.7) * 0.42], [7.1 + Math.cos(i * 1.7) * 0.85, -ky - 0.12, -2 + Math.sin(i * 1.7) * 0.85]], 0.12, F.barkmork, 6, 6), 0.8)), pa(lov(0.6, 8, 0.7), 6.5, FASTE[1] - 0.5, -0.7)]).translate(kx, ky, kz)], 0.05, LUFT);
  const kvisten: Gren = { z: kz, upp: 0, ox: kx + FASTE[0], oy: ky + FASTE[1], at: -1, g: skarm(vy, kz, 4, [ihop([kantad(ror([[FASTE[0], FASTE[1], FASTE[2]], [3.9, 0.42, -0.3], [2, 0.55, 0], [0.2, 0.45, 0]], 0.2, F.bark, 12, 8)), pa(lov(0.8, 5, 0.7), 3.4, 0.9, 0)]).translate(kx, ky, kz)], 0.05, LUFT) };
  const knopp = sam.lagg(vy, [kantad(pa(farga(new THREE.SphereGeometry(0.46, 14, 10).scale(1, 1.25, 1), (_x, y) => (y > 0.2 ? '#8fd0ff' : VEMFARG.skall)), 0, 0, 0)), ...[0, 1, 2, 3].map((i) => kantad(pa(boll(0.24, GRON.gras, 7), Math.sin(i * 1.57) * 0.24, 0.44, Math.cos(i * 1.57) * 0.24, [0.5, i * 1.57, 0], [0.6, 0.3, 1.2]), 0.5))], kx, ky, kz);
  // Lianerna själva: mjuka slangar med en knopp i hundens färg där man griper.
  const ljus = new THREE.Color('#a5d45c'), mitt = new THREE.Color('#79b446'), mork = new THREE.Color('#4c8a3a');
  const slangar = D.lianer.map((q, n) => {
    const tjock = q.vem === 'bada' ? 0.17 : 0.11, sl = new Slang(12, 7, (i, j) => ((i * 2 + j + n) % 5 === 0 ? mork : (i + j) % 3 ? mitt : ljus), 0.035), punkter = Array.from({ length: 12 }, () => new THREE.Vector3());
    vy.rot.add(utanSkugga(sl.g));
    vy.bitar.push({ g: sl.g, z: q.z, d: 14 });
    const grepp = (q.vem === 'bada' ? (['skall', 'klibb'] as const) : [q.vem === 'liten' ? ('skall' as const) : ('klibb' as const)]).map((vem) => {
      const g = sam.sak([kantad(pa(cyl(tjock + 0.075, tjock + 0.075, 0.5, VEMFARG[vem], 12), 0, 0, 0)), ...[-1, 1].map((k) => kantad(pa(cyl(tjock + 0.1, tjock + 0.1, 0.07, '#fff3d6', 12), 0, k * 0.25, 0), 0.6)), ...[0, 1, 2, 3].map((i) => kantad(pa(boll(0.28, i % 2 ? GRON.gras : GRON.ljus, 7), Math.sin(i * 1.57) * 0.24, 0.42, Math.cos(i * 1.57) * 0.24, [0.6, i * 1.57, 0], [0.55, 0.16, 1.25]), 0.5))]);
      vy.rot.add(g);
      return { g, vem };
    }), topp = sam.sak([pa(jatteblomma(0.06, 0.3, n % 2 ? F.gul : F.rosa, F.vit, 5, 0.6), 0, -0.1, 0, [P, 0, 0])]);
    vy.rot.add(topp);
    return { sl, punkter, tjock, grepp, topp, slap: 0, bort: 0 };
  });
  const bladen = [0, 1].map(() => { const g = sam.sak(nackrosblad(1.9, 1)); vy.rot.add(g); return g; });
  sam.bygg(vy, -726, 80);
  const knappar = D.lianer.slice(0, 5).map((q) => [q.vem === 'stor' ? null : knappover(vy, 'skall', 0, 0, 0, 0.7), q.vem === 'liten' ? null : knappover(vy, 'klibb', 0, 0, 0, 0.7)]), skallknapp = knappover(vy, 'skall', kx, ky - 1.3, kz + 0.4, 0.7);
  // Märkena där de kommer att landa. De fylls när farten räcker.
  const marken = [new Tassplats(vy, 'skall', -1, 0, 0, 'hall', 1, 1.1), new Tassplats(vy, 'klibb', 1, 0, 0, 'hall', 1.1, 1.2)];
  const lera = [{ x: 0, z: -50, t: 9 }, { x: 0, z: -50, t: 9 }];
  let strack = 0, los = 0;
  // Den som hänger i nästa lian gungar tillbaka över gränsen. Då ska det som redan är på väg upp inte komma ner igen.
  const forbi = (z: number, redan: boolean) => H.every((h) => h.z < z || (redan && !!h.ombord));
  return {
    rita(bild, t, dt) {
      lera.forEach((q) => (q.t += dt));
      if (!nara(vy, -690, -763, 40, 22)) return;
      strack = mot(strack, +(L.stracker || L.fangad), 9, dt);
      // Den lossade lianen väntar in den stora innan den svingar ut. Så länge guppar den, så att det syns att skallet hjälpte.
      los = mot(los, L.lossad && !L.l[5].pa.length && !L.l[5].w ? 0.1 : 0, 5, dt);
      // Grenen sviktar upp ur bilden när båda har släppt den och är förbi, aldrig medan någon hänger i den. Lianerna följer med, annars hänger de kvar i luften.
      for (const q of grenar) (q.upp = mot(q.upp, +(D.lianer.every((p, n) => p.z !== q.z || !L.l[n].pa.length) && forbi(q.z - 6.5, q.upp > 0)), 1.6, dt)), svikta(q, q.upp * LYFT);
      slangar.forEach((q, n) => {
        const p = D.lianer[n], l = L.l[n], tom = !l.pa.length, gren = grenar.find((g) => g.z === p.z)!, lyft = upphojd(gren, gren.upp * LYFT, p.x);
        q.slap = mot(q.slap, klam(l.w * 0.32, -0.6, 0.6), 7, dt);
        // När båda har kommit förbi drar den ihop sig upp mot grenen, så att den inte hänger framför kameran.
        q.bort = mot(q.bort, +(tom && forbi(p.z - 6, q.bort > 0)), 3, dt);
        q.sl.g.visible &&= q.bort < 0.97;
        const vaj = (tom ? Math.sin(t * 1.1 + n * 1.7) * 0.03 : 0) + (n === 5 ? Math.sin(t * 4.2) * los : 0);
        // Mitten av lianen kommer lite efter änden, så att den kröker sig.
        q.punkter.forEach((u, i) => { const k = i / 11, v = l.v + vaj * k - q.slap * 0.34 * Math.sin(k * P) * (tom ? 0.4 : 1), r = (p.l + 0.5) * k * (1 - q.bort); u.set(p.x + Math.sin(k * 9 + n) * 0.05, p.y + lyft + 0.3 - Math.cos(v) * r, p.z + Math.sin(v) * r); });
        q.sl.satt(q.punkter, (i) => q.tjock * (1.25 - 0.35 * (i / 11)) + (i % 3 === 0 ? 0.016 : 0));
        const vinkel = l.v + vaj;
        q.grepp.forEach((g, k) => { const [x, y, z] = L.ande(n, q.grepp.length > 1 && !k ? 1.7 : 0.12, vinkel); g.g.position.set(x, y + lyft + q.bort * p.l, z); g.g.visible = q.bort < 0.5; const kvar = Math.max(0.01, 1 - mjuk(q.bort, 0.22, 0.5)); g.g.rotation.x = -vinkel; const vill = !L.klar && knappar[n]?.[g.vem === 'skall' ? 0 : 1] && !l.pa.includes(g.vem === 'skall' ? liten : stor); g.g.scale.setScalar(kvar * (1 + (vill ? 0.07 + 0.07 * Math.sin(t * 4 + n) : 0))); });
        q.topp.position.copy(q.punkter[11]);
        q.topp.visible = q.bort < 0.5;
        q.topp.scale.setScalar(Math.max(0.01, 1 - mjuk(q.bort, 0.22, 0.5)));
        q.topp.rotation.x = -vinkel;
        knappar[n]?.forEach((k, e) => {
          if (!k) return;
          const i = e ? stor : liten, h = H[i], [x, y, z] = L.ande(n, p.vem === 'bada' && !e ? 1.7 : 0.1);
          k.g.position.set(x, y + 1, z + 0.3);
          k.rita(t, dt, !L.klar && !L.over[i] && !l.pa.includes(i) && !h.ombord && h.z > p.z && h.z < p.z + 13, Math.hypot(h.x - x, h.z - z) < 3.2);
        });
      });
      // Den sista lianen är fastbunden i knoppen tills den lilla skäller.
      knopp.scale.setScalar(L.lossad ? 0.7 : 1 + 0.06 * Math.sin(t * 4));
      knopp.rotation.z = L.lossad ? 0 : Math.sin(t * 2.2) * 0.08;
      // När båda är förbi sviktar kvisten upp ur bilden, så att den inte skymmer den stora dinosaurien.
      const v = 1.05 * mjuk(kz - Math.max(H[0].z, H[1].z), -8, 4);
      svikta(kvisten, v);
      knopp.position.set(kvisten.ox + (kx - kvisten.ox) * Math.cos(v) + (ky - kvisten.oy) * Math.sin(v), kvisten.oy + (kvisten.ox - kx) * Math.sin(v) + (ky - kvisten.oy) * Math.cos(v), kz);
      skallknapp.rita(t, dt, !L.lossad && L.over[liten], Math.hypot(H[liten].x - kx, H[liten].z - kz) < 6);
      for (const i of [liten, stor]) {
        const h = H[i], hund = bild.hundar[i], n = L.nr(i);
        const m = marken[i === liten ? 0 : 1], plan = n >= 0 ? D.plan[[1, 1, 2, 3, 3, 3][n]] : null, ok = n >= 0 && L.l[n].w < 0 && L.nar(n, i);
        if (plan) m.g.position.set(n === 2 ? (i === liten ? -1.2 : 1.2) : D.lianer[n].x, 0.04, plan.z0 - 1.3);
        m.rita(t, dt, !!plan && n !== 3 && !(n === 4 && !L.fangad && !L.over[liten]), ok, ok);
        if (h.ombord === 'lian' && n >= 0) {
          const tva = D.lianer[n].vem === 'bada' && i === liten, [x, y, z] = L.ande(n, tva ? 1.55 : 0.05);
          hund.hallning.fart = 0;
          // Reglerna stannar mellan stegen, så hunden följer lianen och inte sin egen kropp.
          if (i === liten) hangTassar(hund, TILLP.set(x, y, z + 0.12), slangar[n].slap * 1.3 - L.l[n].v * 0.35, t);
          else hangSvans(hund, TILLP.set(x, y - 0.5, z), slangar[n].slap * 1.2 - L.l[n].v * 0.4, strack, t);
        } else if (h.ombord === 'fangad') {
          const S = bild.hundar[stor];
          if (stor > liten) { const nr = L.nr(stor); if (nr >= 0) { const [x, y, z] = L.ande(nr, 0.05); hangSvans(S, TILLP.set(x, y - 0.5, z), slangar[nr].slap * 1.2 - L.l[nr].v * 0.4, 1, t); } }
          hangTassar(hund, framtassar(S, TILLP), slangar[4].slap * 1.6, t);
        }
      }
      bladen.forEach((g, k) => { const q = lera[k], e = q.t; g.visible = e < 1.6; g.position.set(q.x, -1.2 + Math.min(1, e * 7) * 0.45 - Math.max(0, darr(e, 11, 3)) * 0.5 - Math.max(0, e - 0.9) * 1.2, q.z); g.rotation.set(Math.sin(e * 9) * 0.1 * Math.exp(-e * 2), k, 0); });
    },
    handelse(_v, h) {
      if (h.typ === 'dino:lera') { const q = lera[h.hund ?? 0]; Object.assign(q, { x: h.x, z: h.z, t: 0 }); vy.puff(h.x, -0.6, h.z, '#b9785a', 20, 6); vy.puff(h.x, -0.4, h.z, '#e3a878', 8, 4); }
      if (h.typ === 'dino:lossad') vy.puff(h.x, h.y, h.z, '#8fd0ff', 14, 5);
      if (h.typ === 'dino:fangar') vy.puff(h.x, h.y, h.z, '#fff3d6', 14, 5);
      if (h.typ === 'dino:slapper' && h.y > 1) vy.puff(h.x, h.y + 1, h.z, '#b7de6a', 5, 3);
    },
  };
}
const TILLP = new THREE.Vector3();
