import * as THREE from 'three';
import { INST } from '../../installningar';
import { brus } from '../../karaktarer/pals';
import { boll, farga, ihop, kantad, kontur, pa, ring, ror, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { Taktring } from '../oken/taktring';
import { Repen } from '../slang';
import { VEMFARG } from '../ringar';
import { blanda, klam, knappover, mjuk, mot, nara, raknar, type Del, type Scen } from './del';
import { blink, blunda, oga, ogonlock, SKINN, type Skinn } from './dinos';
import { mjukdjur } from '../oken/form';
import { Stilla } from '../oken/stilla';
import { BERG, GRON, klippfarg } from './farg';
import { Flygare } from './flygarna';
import { RAVIN, RAVINDJUP } from './mark';
import { ungen } from './ungvy';
import { lian, lov, mossten, P, type G, type V3 } from './vaxter';

const N = INST.dino.odla;
/** Ett stycke av vingen: tunn hud mellan fingret i framkanten och kroppen. */
const hudbit = (p: [number, number][], k: number, farg: string, kant: string, finger: [number, number][]): G => ihop([
  kantad(farga(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x * k, y))), { depth: 0.05, bevelEnabled: false }).rotateX(-P / 2), (_x, _y, z) => (z > 0.1 ? kant : farg)), 0.8),
  kantad(ror(finger.map(([x, y]) => [x * k, 0.04, -y] as V3), 0.085, kant, 8, 7), 0.8),
]);
interface Odla { g: THREE.Group; kropp: THREE.Object3D; huvud: THREE.Object3D; kake: THREE.Object3D; lock: THREE.Object3D[]; inre: THREE.Object3D[]; yttre: THREE.Object3D[]; ben: THREE.Object3D[] }
/** En stor, snäll flygödla att sitta på. Den tittar åt +z i sitt eget rum, och kroppens mitt är i noll. */
function flygodla(s: Samling, p: Skinn, vem: 'skall' | 'klibb'): Odla {
  const g = new THREE.Group(), kropp = s.sak([
    mjukdjur([[[0, 0, -0.5], [0, 0.02, 0.5], 0.5, 0.56, 0.3], [[0, 0.06, 0.8], [0, 0.34, 1.2], 0.34, 0.27, 0.25], [[0, -0.04, -0.9], [0, -0.02, -1.25], 0.3, 0.13, 0.25]], 0.17, (_x, y, z) => (y < -0.16 ? p.mage : Math.sin(z * 5.4) > 0.55 && y > 0.1 ? p.mork : y > 0.24 ? p.mellan : p.ljus)),
    // Halsduken i hundens färg, så att man ser vems den är.
    kantad(pa(ring(0.36, 0.1, VEMFARG[vem], P * 2, [7, 18]), 0, 0.17, 0.98, [-0.7, 0, 0]), 0.8), kantad(pa(farga(new THREE.ConeGeometry(0.2, 0.5, 7), VEMFARG[vem]), 0.24, 0.1, 0.74, [-2.2, 0, 0.5], [1, 1, 0.35]), 0.7),
  ]);
  const huvud = s.sak([
    kantad(boll(0.36, p.ljus, 14)), ...[-1, 1].flatMap((k) => [...oga(k * 0.24, 0.1, 0.16, 0.135, k * 0.95, 0.1, [10, 8]), kantad(pa(boll(0.08, p.kind, 7), k * 0.27, -0.1, 0.22, [0, k * 0.9, 0], [1, 0.7, 0.35]), 0)]),
    kantad(pa(farga(new THREE.ConeGeometry(0.2, 1.05, 10), (_x, y) => (y > 0.25 ? '#f08a4b' : '#ffd873')), 0, 0, 0.72, [P / 2 + 0.06, 0, 0], [1, 1, 0.72])),
    kantad(pa(farga(new THREE.ConeGeometry(0.17, 0.95, 8), (_x, y) => (y > 0 ? p.mork : p.mellan)), 0, 0.42, -0.5, [-1.05, 0, 0], [0.55, 1, 1])),
  ]);
  const kake = s.sak([kantad(pa(farga(new THREE.ConeGeometry(0.13, 0.82, 8), '#ffe39a'), 0, 0, 0.41, [P / 2, 0, 0], [1, 1, 0.5]), 0.8)]);
  kake.position.set(0, -0.16, 0.24);
  huvud.position.set(0, 0.52, 1.32);
  const lock = [-1, 1].map((k) => { const l = s.sak(ogonlock(0.135, p.mellan)); l.rotation.order = 'YXZ'; l.position.set(k * 0.24, 0.1, 0.16); l.rotation.y = k * 0.95; return l; });
  huvud.add(kake, ...lock);
  const inre = [-1, 1].map((k) => { const w = s.sak(hudbit([[0, 0.42], [0.55, 0.62], [1.15, 0.5], [1.15, -0.42], [0.5, -0.5], [0, -0.62]], k, p.mellan, p.mork, [[0, 0.42], [0.55, 0.62], [1.17, 0.5]])); w.position.set(k * 0.36, 0.2, 0.1); return w; });
  const yttre = [-1, 1].map((k, i) => { const w = s.sak(hudbit([[0, 0.5], [0.7, 0.42], [1.6, -0.35], [0.95, -0.28], [0.7, -0.62], [0.35, -0.4], [0, -0.42]], k, p.ljus, p.mork, [[0, 0.5], [0.7, 0.42], [1.62, -0.36]])); w.position.set(k * 1.15, 0, 0); inre[i].add(w); return w; });
  const ben = [-1, 1].map((k) => { const b = s.sak([kantad(ror([[0, 0, 0], [0, -0.28, 0.06], [0, -0.52, 0]], 0.09, p.mork, 6, 7)), ...[-1, 0, 1].map((q) => kantad(ror([[0, -0.52, 0], [q * 0.13, -0.6, 0.2]], 0.055, '#ffd873', 3, 6), 0.7))]); b.position.set(k * 0.24, -0.24, -0.34); return b; });
  g.add(kropp, huvud, ...inre, ...ben);
  return { g, kropp, huvud, kake, lock, inre, yttre, ben };
}
/** En klase frukter: tre runda och ett blad, med mitten i noll. */
const klase = (): G => ihop([...([[-0.2, 0, 0.05], [0.2, -0.04, 0.08], [0, -0.26, -0.06]] as const).map(([x, y, z], i) => kantad(pa(boll(0.24, (_a, b) => (b > 0.08 ? '#ff9f43' : i % 2 ? '#ff6f61' : '#ff7f50'), 12), x, y, z))), kantad(pa(boll(0.22, GRON.gras, 8), 0.1, 0.2, 0, [0, 0, 0.5], [1.5, 0.25, 0.7]), 0.7)]);
/** En smal pelare av sten. Den är precis så hög att lianen tar i den, så att den inte skymmer kastet när de är förbi. */
const pelaren = (fro: number): G => ihop([
  kantad(svarv([[1.5, 0], [1.15, 3], [0.95, 7], [0.8, 11], [0.95, 13.6], [1.15, 15.2], [0.9, 16.2], [0, 16.5]], (x, y, z) => (y > 15.4 ? BERG.mossa : Math.sin(y * 2.2 + Math.sin(x * 2 + fro) + z) > 0.72 ? BERG.mork : Math.sin(y * 1.1 + fro) > 0 ? BERG.mellan : BERG.ljus), 16)),
  pa(lov(0.75, fro + 8, 0.5, undefined, 1), 0.5, 16.3, 0.1), lian([-0.9, 15.4, 0.7], [-1, 9.5, 0.75], 0, 0.06, 5, fro),
]);

/** En lian som ligger över kanten på en mossig sten (`mossten` med samma mått) och hänger ner längs sidan, åt höger eller vänster (`sida`). */
function overkanten(r: number, h: number, fro: number, sida: number, ner: number, n: number): G {
  // Samma form som stenens, så att lianen vilar på den hela vägen.
  const pa_ = (a: number): V3 => { const x = Math.cos(a) * sida, y = Math.sin(a), k = 1 + (brus(x * 1.5 + fro, y * 1.5, 1.5 * 0.12) - 0.5) * 0.5; return [x * k * r * 1.02, (y * k * 0.5 + 0.42) * h + 0.05, 0.12 * k * r]; };
  const vag: V3[] = [1.15, 0.95, 0.7, 0.45, 0.22].map(pa_), [x, y, z] = vag[vag.length - 1];
  // Den växer ut ur stenen, så att ingen ände sticker upp i luften.
  vag[0][0] *= 0.6; vag[0][1] -= h * 0.12;
  for (let i = 1; i < 4; i++) vag.push([x + sida * 0.12 * i, y - (ner * i) / 3, z + Math.sin(i * 2 + n) * 0.12]);
  return ihop([kantad(ror(vag, 0.09, '#6fa84a', 16, 5), 0.6), ...vag.slice(1).map(([a, b, c], i) => kantad(pa(boll(0.24, i % 2 ? GRON.gras : GRON.mellan, 6), a + sida * 0.08, b - 0.1, c + (i % 2 ? 0.16 : -0.14), [slump(i, n + 2), i, 0.6], [0.62, 1.2, 0.26]), 0.4))]);
}

/** Flygödlorna: ravinen, den som bär var hund, lianen mellan dem och allt som är i vägen. */
export function flygodlorna(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, R = d.odla, D = R.d, H = vy.v.hundar, [z0, z1] = RAVIN, hund = [liten, stor] as const, langd = z0 - z1;
  // Ravinens väggar, med avsatser, mossa och lianer.
  const klippor = new Stilla(klippfarg);
  for (let k = 0, zz = z0 - 3; zz > z1 + 1; k++, zz -= 7.4) for (const q of [-1, 1]) {
    const z = Math.max(zz, z1 + 6.6);
    const r = (n: number) => slump(k * 2 + (q > 0 ? 1 : 0), n + 60), h = 16 + r(1) * 7;
    klippor.lagg(mossten(5.6, h, k * 3 + q), q * (16.6 + r(2) * 1.2), RAVINDJUP, z);
    if (k % 2 === 0) klippor.lagg(mossten(2.7, 5 + r(3) * 7, k * 5 + q), q * (12.2 + r(4)), RAVINDJUP, z - 3.4);
    if (k % 2) fast.pynt.lagg(overkanten(5.6, h, k * 3 + q, -q, 4 + r(4) * 3, k), q * (16.6 + r(2) * 1.2), RAVINDJUP, z);
    if (k % 4 === 0) klippor.lagg(mossten(1.4 + r(6), 2 + r(7) * 2, k), q * (6 + r(8) * 4), RAVINDJUP, z);
  }
  const sam = new Samling(0.05), odlor = [flygodla(sam, SKINN.unglang, 'skall'), flygodla(sam, SKINN.sma3, 'klibb')];
  odlor.forEach((q) => vy.rot.add(q.g));
  // Stenarna som ska rubbas är målade som klipporna.
  const block = new Samling(0.05), stenar = D.hinder.map((q, k) => {
    if (q.typ !== 'sten') return null;
    for (const e of [-1, 1]) klippor.lagg(mossten(2.3, 18, k + e), e * 6.15, RAVINDJUP, q.z - 0.2), klippor.lagg(mossten(3.6, 16.4, k * 5 + e), e * 10.6, RAVINDJUP, q.z - 0.6);
    const m = block.sak([pa(mossten(3.35, 6.6, k * 3 + 1), 0, -3.3, 0)]);
    vy.rot.add(m);
    return { m, q, t: R.rojt[k] ? 9 : -1 };
  });
  D.hinder.forEach((q, k) => { if (q.typ === 'pelare') klippor.lagg(pelaren(k), 0, RAVINDJUP, q.z); });
  klippor.bygg(vy);
  const frukter = D.hinder.flatMap((q, k) => {
    if (q.typ !== 'frukt') return [];
    // Lianen över ravinen som stjälken hänger i.
    // Den går ända in bland träden på båda sidor, så att den aldrig slutar i luften.
    const over = (x: number) => 3.4 * (x / 34) ** 2 - 1.1;
    fast.stort.lagg(ihop([lian([-34, over(34), 0], [34, over(34), 0], 3.4, 0.13, 20, k), lian([q.x, over(q.x) + 0.05, 0], [q.x, -10.5, 0], 0, 0.055, 7, k + 4)]), 0, 16.8, q.z);
    const m = sam.sak(klase());
    vy.rot.add(m);
    return [{ m, q, k, tagen: R.rojt[k] === 1 ? 9 : 0, fran: new THREE.Vector3(q.x, 6.1, q.z) }];
  });
  const bo = sam.sak([kantad(pa(ring(1.15, 0.34, (x, y, z) => (Math.sin(Math.atan2(z, x) * 13 + y * 9) > 0.1 ? '#c79a5e' : '#9a6b40'), P * 2, [8, 26]), 0, 0.3, 0, [P / 2, 0, 0])), kantad(pa(boll(1.1, '#e8cf8f', 14), 0, 0.16, 0, [0, 0, 0], [1, 0.16, 1]), 0), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7; return kantad(ror([[Math.cos(a) * 1.1, 0.5, Math.sin(a) * 1.1], [Math.cos(a + 0.5) * 1.6, 0.42 + (i % 3) * 0.12, Math.sin(a + 0.5) * 1.6]], 0.06, i % 2 ? '#d9b074' : '#8a5a3a', 2, 5), 0.6); })]);
  bo.position.set(D.bo[0], 0, D.bo[1]);
  vy.rot.add(bo);
  sam.bygg(vy, (z0 + z1) / 2, langd + 30);
  block.bygg(vy, (z0 + z1) / 2, langd, { material: klippfarg, kontur: (b) => kontur(b), iris: { value: new THREE.Vector4() } });
  const ungar = new Flygare(vy, 3, D.bo[1], 6), rep = new Repen(60, 0.085);
  vy.rot.add(rep.g);
  vy.bitar.push({ g: rep.g, z: (z0 + z1) / 2, d: langd + 20 });
  const knappar = (['skall', 'klibb'] as const).map((v) => knappover(vy, v, 0, 0, 0, 0.72)), ringar = (['skall', 'klibb'] as const).map((v) => { const q = new Taktring(0.62, v); q.g.rotation.x = P / 2; q.g.renderOrder = 8; vy.rot.add(q.g); return q; }), sitt = (['skall', 'klibb'] as const).map((v, n) => knappover(vy, v, D.sitt[n][0], 2.9, D.sitt[n][2], 0.72));
  const mun = [new THREE.Vector3(), new THREE.Vector3()], p = Array.from({ length: 13 }, () => new THREE.Vector3()), hang = new THREE.Vector3(), v = new THREE.Vector3(), lut = [0, 0], vinge = [0, 0], fel = [0, 0];
  let jubel = +(R.lage === 'klar'), traff = 0, mums = 0, ungenMed = false, slut = R.lage === 'klar' ? 9 : 0;
  /** Hur långt var och en har vänt sig mot boet, och var lianen var när de landade. */
  const vant = [+(R.lage === 'klar'), +(R.lage === 'klar')], sista = p.map(() => new THREE.Vector3());
  /** Hur långt runt stenen lianen ligger, och var stenen är. Far stenen iväg rätar den ut sig, i stället för att byta plats på en gång. */
  let runt = 0, stenz = 0, slappt = 9, sistN = -1;
  const sist = frukter.map(() => new THREE.Vector3(D.bo[0], 1.9, D.bo[1]));
  /** Lianens punkter just nu. Var och en räknas ut ur vad reglerna säger, så att den aldrig hoppar. */
  function lianen(t: number, dt: number) {
    const [a, b] = mun, q = R.hinder;
    if (R.bada) {
      const bort = a.distanceTo(b), svacka = Math.sqrt(Math.max(0, (N.spand * 1.12) ** 2 - bort * bort)) * 0.45 + 0.08, stolpe = R.fastnat > 0 && q ? Math.sin(klam(R.fastnat / N.fastnar) * P) : 0;
      if (q?.typ === 'sten' && R.hakad > 0) stenz = q.z;
      runt = Math.max(q?.typ === 'sten' ? mjuk(R.hakad) : 0, runt - dt * 4.5);
      (slappt = 0), (sistN = -1);
      p.forEach((u, i) => {
        const f = i / 12;
        u.lerpVectors(a, b, f).y -= 4 * svacka * f * (1 - f) * (1 - runt);
        if (stolpe) u.z = blanda(u.z, Math.max(u.z, q!.z + 1), stolpe * Math.sin(f * P));
        // Runt stenen: från den enas mun, bakom den och fram till den andras.
        if (runt) { const w = (f - 0.5) * 3.5, r = Math.min(1, Math.min(f, 1 - f) * 6); v.set(Math.sin(w) * 3.6, 6.1 + Math.sin(t * 2) * 0.02, stenz - Math.cos(w) * 3.5 + Math.sin((R.rycker / N.rycker) * P) * 0.5); u.lerp(v, runt * r); }
      });
      return;
    }
    // Den ena håller och resten hänger ner från hennes mun, tills den kastas över i en båge.
    const n = R.haller[0] ? 0 : 1, m = mun[n], c = mun[n ? 0 : 1], sida = n ? -1 : 1, f = R.kast < 0 ? 0 : klam(R.kast / R.kasttid, 0, 1.25);
    v.set(m.x + sida * (0.7 + Math.sin(t * 2.4) * 0.45), m.y - 3.5, m.z + 0.9 + Math.sin(t * 1.9) * 0.2);
    if (f > 0) v.lerp(c, f), (v.y += Math.sin(Math.min(1, f) * P) * 1.5 + (f > 1 ? -(f - 1) * 8 : 0));
    // Den lösa änden börjar i munnen som släppte, och svingar ner därifrån.
    if (!slappt || (sistN >= 0 && n !== sistN)) hang.copy(c), (slappt = 0);
    sistN = n;
    slappt += dt;
    hang.lerp(v, blanda(0.06, 0.35, mjuk(slappt, 0, 0.6)) + 0.65 * mjuk(f, 0, 0.12));
    p.forEach((u, i) => { const g = (n ? 12 - i : i) / 12; u.lerpVectors(m, hang, g); u.y -= Math.sin(g * P) * 0.9 * (R.kast < 0 ? 0.15 : 1 - Math.min(1, f) * 0.7); });
  }
  return {
    rita(bild, t, dt) {
      if (!nara(vy, z0, z1, 40, 34)) return void ungar.syns(false);
      const flyger = R.lage === 'flyger', nu = R.hinder;
      odlor.forEach((q, n) => {
        const o = R.odlor[n], i = hund[n], luft = klam((o.y - 0.75) / 2.2), kan = R.kan(n as 0 | 1);
        lut[n] = mot(lut[n], klam(o.vx / N.sida, -1, 1), 7, dt);
        vinge[n] += dt * (flyger ? 7.5 + (R.fart < 2 ? 4 : 0) + (R.rycker > 0 ? 7 : 0) + (o.y < 3.5 ? 4 : 0) : 1.6);
        const slag = Math.sin(vinge[n] + n * 0.9), hem = 1 - luft;
        q.g.position.set(o.x, o.y, o.z);
        vant[n] = raknar(vant[n], R.lage === 'klar' && luft < 0.02, dt, 0.6);
        q.g.rotation.set(-0.06 * luft + (R.rycker > 0 ? -0.35 * Math.sin((R.rycker / N.rycker) * P) : 0), R.lage === 'klar' ? P + (n ? 0.7 : -0.7) * mjuk(vant[n]) : P, lut[n] * 0.42 * luft, 'YXZ');
        q.kropp.position.y = -slag * 0.05 * luft;
        q.huvud.rotation.set(-0.1 + Math.sin(t * 1.3 + n) * 0.05 + slag * 0.04 * luft, Math.sin(t * 0.6 + n * 2) * 0.22 * (1 - luft * 0.5), 0);
        q.kake.rotation.x = 0.06 + (R.rycker > 0 ? 0.35 : 0) + Math.max(0, Math.sin(t * 0.9 + n * 3) - 0.9) * 2;
        blunda(q, R.rycker > 0 ? 0.75 : blink(t, n * 0.4));
        q.inre.forEach((w, k) => { const e = k ? 1 : -1; w.rotation.set(0, e * hem * 0.9, e * (luft * (0.12 + slag * 0.5) - hem * 0.25), 'YXZ'); });
        q.yttre.forEach((w, k) => { const e = k ? 1 : -1; w.rotation.set(0, e * hem * 1.5, e * luft * (-0.12 + Math.sin(vinge[n] + n * 0.9 - 0.7) * 0.45), 'YXZ'); });
        q.ben.forEach((w) => w.rotation.set(luft * 1.25 + slag * 0.06 * luft, 0, 0));
        if (H[i].ombord === 'odla') bild.hundar[i].hallning = { ...(R.haller[n] && { bar: true }), titta: { sida: kan === 'fanga' ? (n ? -0.7 : 0.7) : 0, upp: 0.05 } };
        mun[n].copy(vy.munnar[i]);
        // Medan ingen sitter på väntar lianen på marken mellan dem.
        if (H[i].ombord !== 'odla') mun[n].set(blanda(D.sitt[n][0], 0, 0.62), 0.12, D.sitt[n][2] + 1.3);
        knappar[n].g.position.set(o.x, o.y + 2.75, o.z);
        fel[n] = mot(fel[n], 0, 3, dt);
        knappar[n].rita(t, dt, !!kan && kan !== 'fanga', true);
        sitt[n].rita(t, dt, R.lage === 'vantar' && !R.pa[n], R.handling(H[i], i) !== null);
        ringar[n].g.position.set(o.x, o.y + 2.7, o.z);
        ringar[n].rita(dt, kan === 'fanga', kan === 'fanga' ? klam(R.kast / R.kasttid) : 0, traff);
      });
      traff = mot(traff, 0, 4, dt);
      // Ungen hoppar upp bakom den stora och åker med.
      const med = flyger || (R.lage === 'vantar' && R.pa[1]);
      if (ungen && med !== ungenMed) (ungenMed = med), ungen.hoppa(), (ungen.plats = med ? (ut) => (odlor[1].g.localToWorld(ut.set(0, 0.02, -1.2)), P + lut[1] * 0.2) : null);
      // Framme följer lianen med frukterna ner i boet.
      if (R.lage === 'klar') {
        if (!slut) p.forEach((u, i) => sista[i].copy(u));
        slut += dt;
        p.forEach((u, i) => u.lerpVectors(sista[i], v.set(D.bo[0], 0.4, D.bo[1]), mjuk(slut, 0, 0.6)));
      } else lianen(t, dt);
      rep.borja();
      if (slut < 0.6) for (let i = 0; i < 12; i++) rep.lagg(p[i], p[i + 1], 0);
      rep.klar();
      let hanger = 0;
      frukter.forEach((q, n) => {
        const r = R.rojt[q.k];
        if (r !== 1) return void (q.m.position.copy(q.fran), (q.m.position.x += Math.sin(t * 1.4 + n) * 0.05), q.m.rotation.set(0, n, Math.sin(t * 1.4 + n) * 0.06), q.m.scale.setScalar(1 + (nu === q.q ? 0.08 + Math.sin(t * 5) * 0.05 : 0)));
        q.tagen += dt;
        const f = 0.34 + (hanger++ % 4) * 0.11, k = Math.min(11, Math.floor(f * 12)), fall = mjuk(klam(q.tagen / 0.35)), ibo = R.lage === 'klar' ? mjuk(klam((mums - n * 0.09) / 0.65)) : 0;
        v.lerpVectors(p[k], p[k + 1], f * 12 - k).y -= 0.3;
        q.m.position.lerpVectors(q.fran, v, fall);
        // Framme kastas frukterna från lianen ner i boet, en efter en.
        if (R.lage === 'klar') q.m.position.set(D.bo[0] + Math.cos(n * 1.7) * 0.5, 0.52, D.bo[1] + Math.sin(n * 1.7) * 0.5).lerp(sist[n], 1 - ibo).y += Math.sin(ibo * P) * 1.6;
        else sist[n].copy(q.m.position);
        q.m.rotation.set(0, n, Math.sin(t * 3 + n) * 0.2 * (1 - ibo));
        q.m.scale.setScalar(0.85);
      });
      if (R.lage === 'klar') mums += dt;
      stenar.forEach((q, k) => {
        if (!q) return;
        const n = R.nu === k ? R.ryckt : 0, ryck = R.nu === k && R.rycker > 0 ? Math.sin((R.rycker / N.rycker) * P) : 0;
        if (q.t >= 0) q.t += dt;
        const f = Math.max(0, q.t);
        // Först vickar den, sedan tippar den ut mot kameran och faller ner i forsen.
        q.m.visible = f < 3;
        q.m.position.set(0, 5.4 - Math.min(16, 7.5 * f * f), q.q.z + n * 0.22 + ryck * 0.35 + mjuk(klam(f / 0.7)) * 1.7);
        q.m.rotation.set(n * 0.05 + ryck * 0.12 + f * 1.1, 0, Math.sin(t * 24) * 0.02 * ryck);
      });
      ungar.syns(true);
      jubel = raknar(jubel, R.lage === 'klar', dt, 0.4);
      for (let n = 0; n < 3; n++) { const a = n * 2.1 + 0.5, glad = blanda(Math.max(0, Math.sin(t * 2 + n * 2)) * 0.4, Math.abs(Math.sin(t * 6 + n * 2)), mjuk(jubel)); ungar.stall(n, D.bo[0] + Math.cos(a) * 0.62, 0.72 + glad * 0.18, D.bo[1] + Math.sin(a) * 0.62, blanda(0.9 + Math.sin(t + n) * 0.3, a + P, mjuk(jubel)), glad * 0.5, t, 1.15); }
    },
    handelse(_v, h) {
      if (h.typ === 'dino:frukt') vy.puff(h.x, h.y, h.z, '#ffb347', 9, 4);
      if (h.typ === 'dino:stenryck') vy.puff(-3, h.y + 1, h.z + 1, '#d8c3a0', 9, 4), vy.puff(3, h.y + 1, h.z + 1, '#d8c3a0', 9, 4);
      if (h.typ === 'dino:portensten') { for (const x of [-3, 0, 3]) vy.puff(x, h.y, h.z + 1, '#d8c3a0', 12, 6); stenar.forEach((q) => { if (q && q.q.z === h.z) q.t = 0; }); }
      if (h.typ === 'dino:lianpelare') vy.puff(0, h.y + 1, h.z + 1, '#b2d862', 12, 5);
      if (h.typ === 'dino:lianfangad') (traff = 1), vy.puff(h.x, h.y + 0.6, h.z - 0.6, '#ffe48a', 9, 4);
      if (h.typ === 'dino:fruktibo') vy.puff(h.x, 1, h.z, '#ffb347', 12, 5);
    },
  };
}
