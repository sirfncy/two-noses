import * as THREE from 'three';
import { INST } from '../../installningar';
import { boll, cyl, ihop, kantad, lada, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { skarm, VAGG } from '../kontor/snitt';
import { Taktring } from '../oken/taktring';
import { VEMFARG } from '../ringar';
import { Repen } from '../slang';
import { Tamp } from '../tamp';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { SKINN, smadino } from './dinos';
import { BERG, F } from './farg';
import { Springare } from './rittvy';
import { P, lov, mosskant, ormbunke, skev, stenvagg, type G, type V3 } from './vaxter';

const N = INST.dino.rov, UPP = 2.5, BUR = 2.3, TOPP = 5.5;
const bark = (x: number, y: number, z: number) => (Math.sin(x * 2.3 + Math.sin(z * 5 + y * 4) * 1.4) > 0.72 ? F.barkmork : Math.sin(x * 1.1 + z * 3) > 0.8 ? '#8da04e' : F.bark);
/** En ihålig stam, halvt nere i marken, med munnen uppåt i ena änden. `l` är längden och `s` åt vilket håll munnen är. */
function stammen(l: number, s: 1 | -1): G[] {
  const v: V3[] = [[-s * l, -0.36, 0], [-s * l * 0.6, -0.36, 0.05], [-s * 2.4, -0.36, 0], [-s * 1.1, -0.2, 0], [-s * 0.35, 0.16, 0], [s * 0.1, 0.5, 0]];
  const d: G[] = [kantad(ror(v, 0.58, bark, Math.round(l * 2.4), 14)), kantad(pa(ring(0.56, 0.13, '#d3a869'), s * 0.12, 0.54, 0, [0, (s * P) / 2, 0.75 * s])), kantad(pa(cyl(0.52, 0.52, 0.03, '#3a2233', 18), s * 0.14, 0.56, 0, [0, 0, -s * 0.82]), 0)];
  // Kvisthålen som ljudet syns i när det far förbi.
  for (let x = 2.4; x < l - 0.6; x += 1.9) d.push(kantad(pa(ring(0.2, 0.06, '#d3a869', P * 2, [6, 16]), -s * x, 0.225, 0, [P / 2, 0, 0]), 0.6), kantad(pa(cyl(0.19, 0.19, 0.02, '#3a2233', 14), -s * x, 0.225, 0), 0));
  return d;
}
/** Buren: böjda bambustänger som en klocka, med två ringar och en knopp att hänga i. */
function buren(): G {
  const d: G[] = [], n = 11, r = N.r - 0.1;
  for (let i = 0; i < n; i++) { const a = (i / n) * P * 2, [c, s] = [Math.cos(a), Math.sin(a)]; d.push(kantad(ror([[c * r, 0, s * r], [c * r * 1.03, BUR * 0.55, s * r * 1.03], [c * r * 0.7, BUR * 0.9, s * r * 0.7], [c * 0.1, BUR * 1.05, s * 0.1]], 0.085, (_x, y) => (Math.sin(y * 9 + i) > 0.75 ? '#8f9f45' : '#d8bd62'), 9, 7), 0.8)); }
  for (const [y, k] of [[0.1, 1], [BUR * 0.55, 1.03]] as const) d.push(kantad(pa(ring(r * k, 0.1, '#b98f4c', P * 2, [7, 30]), 0, y, 0, [P / 2, 0, 0]), 0.8));
  d.push(kantad(pa(boll(0.26, '#c8553d', 12), 0, BUR * 1.08, 0), 0.8), kantad(pa(ring(0.16, 0.05, '#ecd9a6', P * 2, [6, 14]), 0, BUR * 1.08 + 0.36, 0), 0.6));
  return ihop(d);
}
/** Så hög är muren, och rälsen som porten hänger i. Muren är låg, så att hundarna syns bakom den. */
const MUR = 2.7, RALS = 3.25;
/** Rovödlorna och de tre burarna: de ihåliga stammarna, träden som burarna hänger i, porten av stockar och brädan som öppnar den. */
export function rovodlorna(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, R = d.rov, D = R.d, H = vy.v.hundar, [px, pz, halv] = D.port, [bx, bz] = D.brada;
  const sam = new Samling(0.045), djur = new Samling(0.036), odlor = [SKINN.rov, SKINN.rov2, SKINN.rov3].map((p) => smadino(djur, p)), gar = odlor.map((q, n) => new Springare(q, n + 3, 0.95));
  odlor.forEach((q) => vy.rot.add(q.g));
  djur.bygg(vy, pz + 4, 60);
  // Stammarna och träden står mellan kameran och hundarna, så de öppnar ett titthål.
  const hoga: G[] = D.stammar.map(({ fran: [x, z], till: [t] }) => ihop(stammen(Math.abs(t - x) + 0.4, Math.sign(x) as 1 | -1)).translate(x, 0, z));
  for (const { plats: [x, z] } of D.burar) fast.pynt.lagg(ihop([kantad(pa(ring(0.62, 0.17, '#a9794c'), 0, 0.05, 0, [P / 2, 0, 0]), 0.8), kantad(pa(cyl(0.6, 0.6, 0.05, '#3a2233', 20), 0, 0.03, 0), 0)]), x, 0, z);
  // Träden böjer sig in över var sin bur, med en krona överst.
  const toppar = D.burar.map(({ plats: [x, z], trad: [tx, tz] }, n) => {
    const dx = x - tx, dz = z - tz;
    hoga.push(ihop([kantad(ror([[0, -0.2, 0], [-dx * 0.12, 1.6, -dz * 0.12], [dx * 0.12, 3.7, dz * 0.1], [dx * 0.6, 5.1, dz * 0.6], [dx * 1.08, TOPP, dz * 1.08]], 0.27, (_x, y) => (Math.sin(y * 7) > 0.5 ? '#8a6a48' : '#b08a5a'), 18, 10)), kantad(pa(boll(0.5, F.barkmork, 10), 0, 0, 0, [0, 0, 0], [1.2, 0.7, 1.2]))]).translate(tx, 0, tz), ormbunke(1.05, n * 3 + 2, 7).translate(x + dx * 0.1, TOPP + 0.05, z + dz * 0.1));
    return { hjul: new THREE.Vector3(x, TOPP - 0.2, z), gren: new THREE.Vector3(tx + dx * 0.25, 4, tz + dz * 0.25) };
  });
  skarm(vy, pz + 13, 26, hoga, 0.05);
  const bur = D.burar.map(({ plats: [x, z] }) => sam.lagg(vy, buren(), x, 0, z));
  // Porten av stockar hänger i en räls och glider undan bakom muren. Brädan drar den dit, över hjulet på stolpen.
  const stockar: G[] = Array.from({ length: 7 }, (_, i) => kantad(pa(cyl(0.29, 0.3, 2.85 + slump(i, 2) * 0.14, i % 2 ? '#c49862' : '#b5864f', 12), (i - 3) * 0.6, 1.46, 0)));
  const port = sam.lagg(vy, [...stockar, ...[0.75, 2.2].map((y) => kantad(pa(cyl(0.16, 0.16, halv * 2 + 0.2, '#8a6240', 10), 0, y, 0.33, [0, 0, P / 2]), 0.8)), ...[-1.5, 1.5].map((x) => kantad(pa(cyl(0.2, 0.2, 0.2, '#d9a65c', 16), x, RALS - 0.06, 0, [P / 2, 0, 0]), 0.7))], px, 0, pz - 0.75);
  const hjul = sam.lagg(vy, [kantad(pa(cyl(0.5, 0.5, 0.22, '#d9a65c', 24), 0, 0, 0, [P / 2, 0, 0])), kantad(pa(cyl(0.2, 0.2, 0.4, '#b5764a', 18), 0, 0, 0.12, [P / 2, 0, 0])), ...[0, 1, 2].map((i) => kantad(pa(lada(0.84, 0.1, 0.06, '#a8743f', 0.03), 0, 0, 0.13, [0, 0, (i * P) / 3]), 0.5))], bx - 0.5, RALS + 0.45, pz - 0.2);
  const brada = sam.lagg(vy, [kantad(lada(2.3, 0.16, 0.85, '#d9a65c', 0.06)), ...[-1, 1].map((k) => kantad(pa(ring(0.13, 0.04, '#ecd9a6', P * 2, [6, 12]), k * 0.98, 0.16, 0), 0.5))], bx, 1.5, bz);
  sam.bygg(vy, pz + 9, 40, VAGG);
  const f: [string, string, string] = [BERG.mork, BERG.mellan, BERG.mossa];
  // Muren, rälsen bakom den på tre stolpar och stolpen med hjulet öppnar ett titthål när någon är bakom dem.
  const mur: G[] = ([[-26, px - halv, 2], [px + halv, 26, 7]] as const).flatMap(([a, b, n]) => [stenvagg(b - a - 1.2, MUR, n * 11, f, 1.15).translate((a + b) / 2, 0, pz + 0.5), kantad(pa(skev(lada(b - a, MUR - 0.1, 0.5, BERG.mellan, 0.14), 0.03, n), (a + b) / 2, MUR / 2 - 0.05, pz + 0.1)), mosskant(b - a, n * 5).translate((a + b) / 2, MUR, pz + 0.55)]);
  for (const k of [-1, 1]) mur.push(kantad(cyl(0.36, 0.42, 3.3, (_x, y) => (Math.sin(y * 5) > 0.7 ? F.barkmork : F.bark), 12)).translate(px + k * (halv + 0.35), 1.65, pz + 0.35));
  mur.push(kantad(pa(cyl(0.13, 0.13, 9.4, '#8a6240', 12), px + 2.3, RALS + 0.24, pz - 0.75, [0, 0, P / 2])));
  for (const x of [px - 2.35, px + halv + 0.35, px + 6.9]) mur.push(kantad(cyl(0.17, 0.2, RALS + 0.4, F.bark, 10)).translate(x, (RALS + 0.4) / 2, pz - 1.05));
  mur.push(kantad(cyl(0.2, 0.26, RALS + 0.5, F.bark, 10)).translate(bx - 0.5, (RALS + 0.5) / 2, pz - 0.42));
  skarm(vy, pz + 0.4, 5, mur, 0.05);
  for (const [x, z, r] of [[-12.6, -638.4, 1.5], [12.7, -651.6, 1.6], [-12.4, -657.8, 1.4], [11.8, -659.6, 1.3]] as const) fast.pynt.lagg(lov(r, Math.round(x + z), 0.8), x, 0, z);
  // Allt som visar vem som gör vad.
  const rep = new Repen(210, 0.05), tampar = D.burar.flatMap(({ rep: r }) => (r ? [new Tamp(vy, 'klibb', [r[0], 0, r[1]])] : [])), slapp = D.slapp.map(([x, z], n) => new Tamp(vy, n ? 'skall' : 'klibb', [x, 0, z]));
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: pz + 9, d: 34 });
  const haller = D.burar.flatMap(({ rep: r }) => (r ? [new Tassplats(vy, 'klibb', r[0] + Math.sign(r[0]) * 0.35, 0, r[1] + 0.1, 'hall', 0.95)] : [])), rops = D.stammar.map(({ fran: [x, z] }, n) => new Tassplats(vy, n === 2 ? 'klibb' : 'skall', x + Math.sign(x) * 0.8, 0, z, 'klick', 0.95)), slapps = D.slapp.map(([x, z], n) => new Tassplats(vy, n ? 'skall' : 'klibb', x, 0, z, 'klick', 0.95));
  const knappS = knappover(vy, 'klibb', 0, 0, 0, 0.76), knappL = knappover(vy, 'skall', 0, 0, 0, 0.76), takt = new Taktring(N.r + 0.1, 'klibb'), taktb = new Taktring(N.r + 0.1, 'alla');
  vy.rot.add(takt.g, taktb.g);
  /** Ropet: tre ringar runt stammen, i färgen på den som ropade. */
  const ringform = ihop([0, 1, 2].map((i) => pa(ring(0.86 - i * 0.12, 0.075 - i * 0.012, '#ffffff', P * 2, [8, 30]), -i * 0.42, 0, 0, [0, P / 2, 0])));
  const ringar = [0, 1].map(() => { const m = new THREE.Mesh(ringform, new THREE.MeshBasicMaterial({ color: VEMFARG.skall })); m.visible = false; vy.rot.add(m); return m; });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), smal = [9, 9, 9], bradsmal = { t: 9 };
  let miss = 9, uppb = 1.5;
  return {
    rita(bild, t, dt) {
      if (!nara(vy, D.stammar[0].fran[1] + 6, D.foljer, 34, 26)) return;
      miss += dt; bradsmal.t += dt;
      const n = R.fangna, nu = R.nu, F1 = R.odlor[Math.min(2, n)];
      // Buren gungar lite när den hänger, och studsar till när den landar.
      bur.forEach((g, k) => {
        smal[k] += dt;
        const y = mjuk(R.bur[k]), [x, z] = D.burar[k].plats, inne = R.odlor[k].lage === 'fast', oro = inne ? Math.max(0, Math.sin(t * 2.2 + k * 2)) * 0.03 : 0;
        g.position.set(x, y * UPP + Math.abs(darr(smal[k], 20, 6)) * 0.14, z);
        g.rotation.set(Math.sin(t * 1.7 + k) * 0.05 * y, 0, Math.sin(t * 1.3 + k * 2) * 0.05 * y + Math.sin(t * 19) * (oro + 0.05 * +(k === 2 && n === 2 && R.rop.length > 0)));
      });
      rep.borja();
      toppar.forEach(({ hjul: h, gren }, k) => {
        rep.lagg(h, a.copy(bur[k].position).setY(bur[k].position.y + BUR * 1.08 + 0.42), 0);
        rep.lagg(h, gren, 0);
        // Repet från buren till taket över de två ändarna, som släpper ut dem allihop.
        rep.lagg(gren, b.set(px + (k - 1) * 0.9, 3.35, pz + 0.7), 0.5);
      });
      // Brädan sjunker en tredjedel för var och en, och porten går upp i det stora hjulet.
      uppb = mot(uppb, 1.5 - 0.42 * R.pa, 10, dt);
      brada.position.y = uppb + darr(bradsmal.t, 16, 4) * 0.12 + Math.sin(t * 1.4) * 0.02;
      brada.rotation.z = Math.sin(t * 1.1) * 0.03 + darr(bradsmal.t, 11, 3) * 0.08;
      port.position.x = px + R.port * 4.5;
      hjul.rotation.z = -R.port * 8;
      for (const k of [-0.98, 0.98]) rep.lagg(b.set(bx, RALS + 0.5, pz + 0.75), a.set(bx + k, brada.position.y + 0.2, bz), 0);
      rep.lagg(b, a.set(bx, RALS + 0.95, pz - 0.05), 0);
      rep.lagg(b.set(bx - 0.5, RALS - 0.05, pz - 0.1), a.set(Math.min(bx - 0.6, port.position.x + 2.1), 2.3, pz - 0.5), 0);
      rep.klar();
      tampar.forEach((q, k) => q.rita(t, dt, toppar[k].gren, H[stor].fast === `bur${k}` ? stor : null));
      slapp.forEach((q, k) => { const i = k ? liten : stor, drar = R.ihop.sedan[i] < 0.35 && R.fangna > 2; q.rita(t, dt, a.set(px + (k ? 0.9 : -0.9), 3.35, pz + 0.7), drar ? i : null); });
      // Rovödlorna. Den som lyssnar står still med huvudet högt, och den som nosar har nosen i hålet.
      R.odlor.forEach((q, k) => {
        const g = odlor[k];
        g.g.visible = q.lage !== 'borta' || Math.abs(q.x) < 14;
        if (!g.g.visible) return;
        const pabrada = q.lage === 'fri' && !!q.uppe, bort = q.lage === 'fri' && !pabrada && R.ute > N.hoppar[k] - 0.42 ? klam((R.ute - N.hoppar[k] + 0.42) / 0.42) : 0;
        const y = pabrada ? brada.position.y + 0.08 : bort ? Math.sin(bort * P * 0.72) * 2.1 : 0, lek = q.lage === 'leker' ? Math.abs(Math.sin(t * 5 + k * 2)) * 0.16 : q.lage === 'fast' || pabrada ? Math.abs(Math.sin(t * 6 + k * 2)) * (pabrada ? 0.22 : 0.1) : 0;
        const i = q.lage === 'slickar' && R.slickar !== null ? H[R.slickar] : null, vinkel = q.lage === 'fast' || pabrada ? Math.atan2((H[0].x + H[1].x) / 2 - q.x, (H[0].z + H[1].z) / 2 - q.z) : i ? Math.atan2(i.x - q.x, i.z - q.z) : q.vinkel;
        let dv = vinkel - g.g.rotation.y; dv = Math.atan2(Math.sin(dv), Math.cos(dv));
        gar[k].rita(q.x, y, q.z, g.g.rotation.y + dv * Math.min(1, dt * 14), t, dt, lek);
        g.g.scale.setScalar(1.22);
        if (q.lage === 'nosar') (g.huvud.rotation.x = 0.75 + Math.sin(t * 14) * 0.1), (g.kropp.rotation.x = 0.4);
        if (q.lage === 'lyssnar') (g.huvud.rotation.x = -0.5), (g.huvud.rotation.y = Math.sin(t * 7) * 0.7), (g.huvud.rotation.z = Math.sin(t * 5) * 0.3);
        if (q.lage === 'fast') g.huvud.rotation.z = Math.sin(t * 1.6 + k) * 0.25;
      });
      // Ropen på väg genom stammarna.
      ringar.forEach((m, k) => {
        const r = R.rop[k];
        m.visible = !!r;
        if (!r) return;
        const { fran: [x, z], till: [tx] } = D.stammar[r.stam], s0 = Math.sign(tx - x), f = klam(r.f), xx = blanda(x, tx, f), upp = mjuk(1 - Math.abs(xx - x) / 1.4) * 0.6;
        m.position.set(xx, 0.05 + upp, z);
        // Ropet växer ur munnen och tonar ut i andra änden.
        m.scale.set(s0, 1, 1).multiplyScalar(Math.max(0.01, (1 + Math.sin(t * 40) * 0.05) * mjuk(f, -0.02, 0.14) * (1 - mjuk(f, 0.84, 1))));
        (m.material as THREE.MeshBasicMaterial).color.set(VEMFARG[r.vem]);
        bild.hundar[r.vem === 'skall' ? liten : stor].hallning.titta = { sida: 0, upp: -0.05 };
      });
      // Var de ska stå och när de ska trycka.
      haller.forEach((q, k) => q.rita(t, dt, nu && n === k, vy.lockar(D.burar[k].rep![0], D.burar[k].rep![1], 1.6), R.haller));
      const plats = H.map((h, i) => R.stam(h, i as 0 | 1)), lugn = R.lugn, igen = n === 2 && F1.lage === 'nosar' && !R.rop.length;
      rops.forEach((q, k) => q.rita(t, dt, nu && (k < 2 ? k === n : n === 2), plats[k === 2 ? stor : liten] === k));
      slapps.forEach((q, k) => q.rita(t, dt, R.allaInne, R.vidRepet(H[k ? liten : stor], k ? liten : stor)));
      const redo = n < 2 ? lugn && R.bur[n] > 0.9 : n === 2 ? lugn || igen : false, vidL = plats[liten] >= 0, vidS = plats[stor] >= 0;
      const sl = n > 2 ? D.slapp[1] : D.stammar[n === 2 ? 3 : n]?.fran ?? D.slapp[1], ss = n > 2 ? D.slapp[0] : D.stammar[2].fran;
      knappL.g.position.set(sl[0] + (n > 2 ? 0 : Math.sign(sl[0]) * 0.8), 2, sl[1]);
      knappL.rita(t, dt, (nu && redo && vidL && (n < 2 || vidS)) || (R.allaInne && R.vidRepet(H[liten], liten)), true);
      knappS.g.position.set(ss[0] + (n > 2 ? 0 : Math.sign(ss[0]) * 0.8), 2.2, ss[1]);
      knappS.rita(t, dt, (nu && n === 2 && redo && vidS && vidL) || (R.allaInne && R.vidRepet(H[stor], stor)), true);
      // Ringen runt buren krymper ihop när den första är på väg in, och är full när det är dags.
      const B = D.burar[Math.min(2, n)].plats, l = Math.hypot(F1.x - B[0], F1.z - B[1]), fas = F1.lage === 'nosar' ? 1 : klam(1 - l / 7);
      takt.g.position.set(B[0], 0.1, B[1]);
      taktb.g.position.copy(takt.g.position);
      const pagar = F1.lage === 'rusar' || F1.lage === 'lyssnar' || F1.lage === 'nosar';
      takt.rita(dt, nu && n < 2 && R.haller && pagar, fas);
      taktb.rita(dt, nu && n === 2 && pagar, fas);
    },
    handelse(_v, h) {
      const damm = '#d9c8a4';
      if (h.typ === 'dino:burenfaller') (smal[h.nr ?? 0] = 0), vy.puff(h.x, 0.2, h.z, damm, 16, 5);
      if (h.typ === 'dino:iburen') vy.puff(h.x, 1.6, h.z, '#ffe48a', 14, 5);
      if (h.typ === 'dino:ekot') vy.puff(h.x, 0.5, h.z, '#ffffff', 10, 4);
      if (h.typ === 'dino:slick') vy.puff(h.x, h.y, h.z, '#9fe0ff', 12, 4);
      if (h.typ === 'dino:bradan') (bradsmal.t = 0), vy.puff(h.x, 0.9, h.z, damm, 8, 3);
      if (h.typ === 'dino:portenuppe') for (const k of [-1, 0, 1]) vy.puff(h.x + k * 1.2, 0.3, h.z, damm, 10, 4);
      if (h.typ === 'dino:rovmiss') miss = 0;
    },
  };
}
