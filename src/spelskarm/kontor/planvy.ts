import * as THREE from 'three';
import { FOT } from '../../regler/kontor/flakten';
import { fritt, HINDER, KROPP, SATE, UPP } from '../../regler/kontor/flygning';
import { ARKET, VECK, VINGE } from '../../regler/kontor/vikning';
import { INST } from '../../installningar';
import { ihop, pa, piller } from '../former';
import { manga } from '../gardsdjur';
import { Visare } from '../pilar';
import { VEMFARG } from '../ringar';
import { Jattearket } from './arket';
import { darr, fjader, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { P } from './form';
import { sitt } from './pose';

/** Pappersflygplanet: arket som sitter fast på fläktens baksida, singlar ner, viks av hundarna, nyses iväg genom hallen och landar med nosen i en hög pappersremsor. Hallen ritas i `hallvy.ts`. */
const { sin, cos, abs, hypot, exp } = Math, V = INST.kontor.vika, L = ARKET.d / 2, STREK = 10, DRAG = 18;

export function planet({ vy, k, liten, stor }: Scen): Del {
  const ark = new Jattearket(), g = ark.g;
  vy.rot.add(g);
  // ---------- Tecknen: tassar att ställa sig på, knappar att trycka på och strecket som den lilla springer längs ----------
  const [v0, v1] = VECK, tE = [new Tassplats(vy, 'skall', v0.fran[0], 0.05, v0.fran[1], null, 0.86), new Tassplats(vy, 'skall', v1.fran[0], 0.05, v1.fran[1] + 0.12, 'klick', 0.86), new Tassplats(vy, 'skall', ...pa3(VINGE.liten), 'hall', 0.8)], tK = [new Tassplats(vy, 'klibb', v0.tynger[0], 0.05, v0.tynger[1], 'hall', 1), new Tassplats(vy, 'klibb', v1.tynger[0], 0.05, v1.tynger[1], 'hall', 1), new Tassplats(vy, 'klibb', ...pa3(VINGE.stor), 'hall', 0.95)];
  const upp = [new Tassplats(vy, 'skall', ...pa3(UPP.liten), 'klick', 0.86), new Tassplats(vy, 'klibb', ...pa3(UPP.stor), 'klick', 1)], over = [knappover(vy, 'skall', 0, 2.2, 0), knappover(vy, 'klibb', 0, 2.8, 0)], hit = new Visare('skall');
  vy.rot.add(hit.g);
  const strek = manga(vy, ihop([pa(piller(0.1, 0.24, '#fffaf0'), 0, 0, 0, [P / 2, 0, 0], [1, 1, 0.3]), pa(piller(0.065, 0.24, VEMFARG.skall), 0, 0.02, 0, [P / 2, 0, 0], [1, 1, 0.3])]), STREK, 0.018), sg = new THREE.Group();
  strek.m.castShadow = false;
  strek.m.frustumCulled = strek.k.frustumCulled = false;
  sg.add(strek.m, strek.k);
  vy.rot.add(sg);
  vy.bitar.push({ g: sg, z: ARKET.z, d: ARKET.d });
  // I luften visar pilarna i var sin färg vem som styr åt vilket håll.
  const styr = [new Visare('skall'), new Visare('skall'), new Visare('klibb'), new Visare('klibb')];
  for (const q of styr) vy.rot.add(q.g);
  // ---------- Fartstrecken runt planet ----------
  const drag = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 2.6).rotateX(-P / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), DRAG);
  drag.frustumCulled = false;
  drag.renderOrder = 3;
  vy.rot.add(drag);
  const luft = Array.from({ length: DRAG }, (_, i) => ({ x: (((i * 7) % 17) / 8.5 - 1) * 6.4, y: ((i * 5) % 11) / 11 * 6 - 1.6, z: -((i * 11) % 20) + 7, s: 0.6 + ((i * 3) % 5) / 6 }));

  const o = new THREE.Object3D(), p = new THREE.Vector3();
  let form = k.flyg.klar ? 0.2 : k.vikning.klar ? 1 : 0, flex = 0, vind = 0, varv = 0;
  return { rita(b, t, dt) {
    const q = k.vikning, f = k.flyg, F = k.flakt, v = vy.v, z = f.klar || f.fas !== 'star' ? f.z : ARKET.z;
    const syns = nara(vy, z + 8, z - 8, 52, 34);
    g.visible = syns;
    if (!syns) { drag.visible = sg.visible = false; for (const s of styr) s.g.visible = false; return; }
    const H = b.hundar[liten].f.g, K = b.hundar[stor].f.g, flyger = f.fas === 'flyger' || f.fas === 'dyker';
    // ---------- Var arket är och hur det buktar ----------
    let bukt: ((u: number, w: number) => number) | undefined;
    if (q.slappt < 0 || q.slappt < V.singlar) {
      const s = klam(q.slappt / V.singlar), e = mjuk(s), kvar = 1 - s, rx = (P / 2) * (1 - mjuk(s, 0, 0.72)) + sin(s * 11) * 0.2 * kvar * Math.min(1, s * 4);
      g.rotation.set(rx, 0, sin(s * 8.5) * 0.3 * kvar);
      g.position.set(sin(s * 7) * 1.1 * kvar, 0.04 + (L + 0.12) * abs(sin(rx)) + 0.5 * sin(s * P) * kvar, FOT.z - 0.45 + (ARKET.z - FOT.z + 0.45) * e);
      const fast = q.slappt < 0 ? 1 : exp(-q.slappt * 9), fladder = q.slappt < 0 ? 0.25 + F.fart : 0.6 * kvar;
      // Fläkten suger fast det: motorn och foten trycker ut det, och kanterna fladdrar.
      bukt = (u, w) => { const r = hypot(u, w - 4.75), ut = Math.max(0, r - 1.8); return (-0.88 * exp(-((r / 0.75) ** 2)) - 0.8 * exp(-((u / 1.1) ** 2)) * mjuk(w, 6.3, 7.2) - ut * ut * 0.05) * fast + sin(t * 17 + u * 1.9 + w * 1.4) * ut * 0.07 * fladder + sin(w * 0.8 + s * 9) * 0.32 * kvar * (1 - fast); };
      form = 0;
    } else if (!q.klar) {
      g.position.set(ARKET.x, 0.035, ARKET.z);
      g.rotation.set(0, 0, 0);
      // Pappret slår till när vecket fjädrar tillbaka, och reser sig lite i kanterna annars.
      const slag = darr(q.fladdrat, 16, 4), upp1 = q.nr === 2 ? 0 : 0.05;
      bukt = (u, w) => upp1 * (abs(u) / 3.2) ** 4 * (1 + 0.5 * sin(t * 2 + w)) + slag * 0.24 * abs(sin(u * 0.9 + w * 0.7)) * (hypot(u, w - 3) / 4);
      form = mot(form, 0.62 * q.vingar, 14, dt);
    } else {
      // Det reser sig med en liten svikt, och står sedan på kölen.
      // Efter landningen är det platt och skrynkligt.
      const slut = f.klar || (f.fas === 'fast' && f.tid > 0.1);
      form = q.rest < V.reser ? 0.62 + 0.38 * fjader(q.rest / V.reser, 2.6) : mot(form, slut ? 0.2 : 1, slut ? 9 : 6, dt);
      const e = v.hundar[liten].ombord === 'planet' && (f.fas === 'andas' || flyger) ? H.position : null;
      if (e) {
        // Planet följer hundens ritade plats, som är utjämnad mellan stegen.
        const [sx, sy, sz] = SATE.liten, [cr, sr, cn, sn] = [cos(f.roll), sin(f.roll), cos(f.nos), sin(f.nos)], y = sy * cn - sz * sn, zz = sz * cn + sy * sn;
        g.position.set(e.x - sx * cr + y * sr, e.y - y * cr - sx * sr, e.z - zz);
      } else g.position.set(f.x, f.y + (f.fas === 'star' ? 0.035 : 0), f.z);
      g.rotation.set(f.nos, 0, f.roll);
      const tyngd = f.fas === 'star' ? +f.sitter[0] + +f.sitter[1] : 0;
      if (tyngd) g.position.y -= 0.01 * tyngd;
    }
    // Vingspetsarna viker sig uppåt när det bär uppåt, och darrar i vinden.
    const skakar = f.i_pusten ? 1 : f.fas === 'andas' ? klam(f.tid - 1) : 0;
    flex = mot(flex, flyger ? klam(-f.vy * 0.06 + 0.12, -0.25, 0.4) : 0, 5, dt);
    ark.forma({ veck: q.veck, form, bukt, skrynk: Math.min(f.krockar, 5) * 0.7 + (f.klar || f.fas === 'fast' ? 1.5 : 0), flex: flex + sin(t * (skakar ? 27 : 5)) * (0.015 + 0.07 * skakar) * +flyger + darr(f.krockat, 18, 4) * 0.4 + (f.fas === 'fast' ? darr(f.tid, 20, 3) * 0.7 : 0) });

    // ---------- Hundarna i planet: de sitter i vecket, lutar med det och får fartvind i öronen ----------
    b.hundar.forEach((h, i) => {
      if (v.hundar[i].ombord !== 'planet') return;
      const s = f.fas === 'fast' ? 0 : 0.85, lilla = i === liten, w = flyger ? klam(f.fart / 5, 0, 1.6) + 0.8 * +f.i_pusten : skakar;
      h.f.g.rotation.x += f.fas === 'fast' ? -1.15 : f.nos;
      h.f.g.rotation.z -= f.roll;
      sitt(h, s);
      if (lilla) h.f.huvud.rotation.x -= klam(f.vy * 0.07, -0.3, 0.3);
      else (h.f.g.position.x += klam(f.vx * 0.045, -0.26, 0.26)), (h.f.g.rotation.z -= klam(f.vx * 0.05, -0.28, 0.28));
      for (const { m, sida } of h.f.oron) (m.rotation.x -= w * (0.5 + sin(t * 24 + sida) * 0.2)), (m.rotation.z += sida * w * 0.3);
      if (f.fas === 'fast') { for (const { m, fram, sida } of h.f.ben) m.rotation.x = fram * 0.4 + sin(t * 22 + sida * 2 + fram) * 0.5; h.f.svans.rotation.z = sin(t * 19 + i) * 0.7; }
    });

    // ---------- Fartvinden och pustarna ----------
    vind = mot(vind, f.fas === 'flyger' ? (f.i_pusten ? 1 : 0.55 + klam(f.fart - 5, 0, 5) * 0.1) : f.fas === 'andas' ? klam(f.tid - 1) * 0.5 : 0, 4, dt);
    drag.visible = vind > 0.03;
    if (drag.visible) {
      varv += dt * (f.i_pusten ? 26 : 9 + abs(f.fart) * 1.6) * (f.fas === 'andas' ? -1 : 1);
      luft.forEach((e, i) => {
        const l = (((e.z + varv * e.s) % 24) + 24) % 24 - 15;
        o.position.set(g.position.x + e.x * (f.i_pusten ? 0.55 : 1), Math.max(0.3, g.position.y + e.y + 1), g.position.z + l);
        o.scale.set(1, 1, vind * e.s * (f.i_pusten ? 1.7 : 1) * sin(((l + 15) / 24) * P));
        o.updateMatrix();
        drag.setMatrixAt(i, o.matrix);
      });
      drag.instanceMatrix.needsUpdate = true;
    }

    // ---------- Vad de ska göra ----------
    const n = q.ligger ? q.nr : 9, vidE = q.vid(liten), vidK = q.vid(stor), springer = n < 2 && q.tynger && (n === 0 || q.kvar > 0);
    tE.forEach((m, i) => m.rita(t, dt, n === i && !springer && !(i === 2 && q.haller[liten]), vidE, q.haller[liten]));
    tK.forEach((m, i) => m.rita(t, dt, n === i, vidK, i < 2 ? q.tynger : q.haller[stor]));
    // Strecket: ett ljus löper längs det åt det håll han ska. Det han har sprungit förbi är redan vikt.
    sg.visible = n < 2;
    if (n < 2) {
      const { fran, till } = VECK[n], v0 = Math.atan2(till[0] - fran[0], till[1] - fran[1]);
      for (let i = 0; i < STREK; i++) {
        const s = (i + 0.5) / STREK, ljus = klam(1 - abs(((t * (springer ? 1.5 : 0.7)) % 1.35) - 0.15 - s) * 5);
        o.position.set(fran[0] + (till[0] - fran[0]) * s, 0.075 + ljus * 0.05, fran[1] + (till[1] - fran[1]) * s);
        o.rotation.set(0, v0, 0);
        o.scale.setScalar(s < q.veck[n] + 0.04 ? 0.001 : (springer ? 1.15 : 0.9) + ljus * 0.55);
        o.updateMatrix();
        strek.m.setMatrixAt(i, o.matrix);
      }
      strek.m.instanceMatrix.needsUpdate = true;
      hit.g.position.set(till[0], 1.5, till[1]);
    }
    hit.rita(t, dt, springer);
    // Knapparna: vid trycken som ska komma i samma ögonblick visas båda, och de trycks in i takt.
    const redo = q.klar && q.rest > V.reser && f.fas === 'star';
    upp.forEach((m, i) => { const h = i ? stor : liten, d = hypot(v.hundar[h].x - (i ? UPP.stor : UPP.liten)[0], v.hundar[h].z - (i ? UPP.stor : UPP.liten)[1]); m.rita(t, dt, redo && !f.sitter[h], d < 1.5); });
    over.forEach((m, i) => {
      const h = i ? stor : liten, G = i ? K : H, x = v.hundar[h], vid = q.vid(h), kvar = !f.sitter[h] && redo;
      const visa = (n === 0 && i === 1 && !q.tynger) || (n === 1 && !q.kvar && vid) || (n === 2 && !q.haller[h]) || kvar || (!i && f.redoAttFlyga && x.ombord === 'planet') || f.i_pusten;
      if (n < 3 && !f.i_pusten) { const [ax, az] = n === 2 ? (i ? VINGE.stor : VINGE.liten) : i ? VECK[n].tynger : VECK[n].fran; p.set(ax, i ? 2.7 : 2.1, az); } else if (kvar) { const [ax, az] = i ? UPP.stor : UPP.liten; p.set(ax, i ? 2.7 : 2.1, az); } else p.set(G.position.x, G.position.y + (i ? 2.1 : 1.75), G.position.z);
      m.g.position.copy(p);
      m.rita(t, dt, visa, vid || f.i_pusten || f.sitter[h] || (kvar && hypot(x.x - p.x, x.z - p.z) < 1.5));
    });
    // Styrpilarna: båda hållen precis när de har lyft, och sedan bara när planet är på väg rakt mot något.
    const borjan = f.fas === 'flyger' && f.tid > 0.7 && f.tid < 4.6, nasta = HINDER.find((h) => f.z + KROPP.l > h.z - h.d / 2 && f.z - KROPP.l - 7.5 < h.z + h.d / 2), [lx, ly] = nasta ? fritt(nasta, f.x, f.y) : [f.x, f.y], fel = f.fas === 'flyger' && !borjan && !f.i_pusten, dy = ly - f.y, dx = lx - f.x, G = g.position;
    const pil = (i: number, visa: boolean, hall: number, x: number, y: number, zz: number) => { styr[i].g.position.set(G.x + x, G.y + y, G.z + zz); styr[i].rita(t, dt, visa, hall); };
    pil(0, borjan || (fel && dy > 0.35), 0, 0, 2.9, -4.2);
    pil(1, borjan || (fel && dy < -0.35), P, 0, -1.2, -4.6);
    pil(2, borjan || (fel && dx < -0.35), P / 2, -3.9, 0.7, 0.8);
    pil(3, borjan || (fel && dx > 0.35), -P / 2, 3.9, 0.7, 0.8);
  }, handelse(sc, h) {
    const W = sc.varld, bitar = (n: number, x: number, y: number, z: number, fart: number) => { for (let i = 0; i < n; i++) W?.kasta(x, y, z, sin(i * 2.4) * fart, 1 + (i % 4) * fart * 0.4, cos(i * 2.4) * fart, i % 5 ? '#fffaf0' : '#cfe0ef', 0.1); };
    if (h.typ === 'kontor:dunsar') W?.puff(h.x, 0.1, h.z, '#ffffff', 7, 2);
    if (h.typ === 'kontor:vecket') { const { fran, till } = VECK[h.nr ?? 0]; for (let i = 0; i < 9; i++) W?.puff(fran[0] + ((till[0] - fran[0]) * i) / 8, 0.12, fran[1] + ((till[1] - fran[1]) * i) / 8, '#ffffff', 2, 1.4); sc.stot(0.14); }
    if (h.typ === 'kontor:planet') { W?.puff(-2.4, 0.2, ARKET.z + 1, '#ffffff', 9, 3); W?.puff(2.4, 0.2, ARKET.z + 1, '#ffffff', 9, 3); sc.stot(0.2); }
    if (h.typ === 'kontor:nyser') { for (let i = 0; i < 26; i++) W?.kasta(sin(i * 2.1) * 1.2, 2.6 + cos(i * 1.7), FOT.z - 1.2, sin(i * 2.4) * 2.6, cos(i * 1.9) * 2.2, -9 - (i % 5) * 1.4, i % 4 ? '#ffffff' : '#cfe9f6', 0.15); sc.stot(0.5); }
    if (h.typ === 'kontor:krock') bitar(9, h.x, h.y, h.z, 2.2), sc.stot(0.35);
    if (h.typ === 'kontor:hallemot') { for (let i = 0; i < 12; i++) W?.kasta(h.x + sin(i * 0.52) * 1.4, h.y, h.z - 1, sin(i * 0.52) * 4, cos(i * 0.52) * 3.4, 1, i % 2 ? VEMFARG.skall : VEMFARG.klibb, 0.13); sc.stot(0.25); }
    if (h.typ === 'kontor:bortblast') bitar(7, h.x, h.y, h.z, 2.6), sc.stot(0.25);
    if (h.typ === 'kontor:nosdyk') { for (let i = 0; i < 44; i++) W?.kasta(h.x + sin(i * 2.4) * 1.1, 0.8, h.z + cos(i * 2.4) * 1.1, sin(i * 2.4) * (2 + (i % 4)), 3.5 + (i % 6), cos(i * 2.4) * (2 + (i % 3)), REMSFARG[i % 5], 0.13); sc.stot(0.6); }
    if (h.typ === 'kontor:plopploss') { for (let i = 0; i < 18; i++) W?.kasta(h.x, h.y, h.z, sin(i * 2.4) * 2.4, 3 + (i % 4), cos(i * 2.4) * 2.4, REMSFARG[i % 5], 0.12); }
  } };
}
/** Pappersremsorna i högen som planet dyker ner i. */
export const REMSFARG = ['#fffaf0', '#ffb6cb', '#ffe07a', '#a5dcf2', '#aee6b9'];
function pa3([x, z]: readonly [number, number]): [number, number, number] { return [x, 0, z]; }
