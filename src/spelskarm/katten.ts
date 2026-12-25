import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { boll, cyl, ihop, pa, ror, sak, utanSkugga } from './former';
import { kropp, rena } from './gardsdjur';
import type { Varldsvy } from './varldsvy';

/** Gårdens katt. Den sitter högst upp på något, tittar på hundarna och svänger på svansen. Skäller någon, eller kommer för nära, skjuter den rygg, hoppar ner på baksidan och dyker strax upp på nästa höga ställe. Den är bara för ögat. */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), narmare = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
const mjuk = (v: number) => { const t = klam(v); return t * t * (3 - 2 * t); };
/** Dit den går, i ordning. Hit når ingen hund. */
const PLATSER: [x: number, y: number, z: number][] = [[-5.5, 2.2, -22.9], [6, 2.2, -38.6], [-6.6, 2.2, -49.2]];
const SKALL = 10, NARA = 3.4, TID = { skrams: 0.5, ner: 0.45, borta: 1.7, upp: 0.42 };
const PALS = '#9a93a3', RAND = '#635c70', VIT = '#fff7ec', ROSA = '#f0a0a4';

/** Kroppen när den sitter, med tassarna framför sig. Tittar åt +z. */
function sittande() {
  const lista: Klot[] = [
    [[0.05, 0.19, -0.12], [0, 0.44, 0.0], 0.2, 0.15, 0.05], [[0, 0.34, 0.05], [0, 0.55, 0.06], 0.145, 0.105, 0.06], [[0.15, 0.13, -0.05], [0.17, 0.08, 0.09], 0.12, 0.075, 0.05],
    [[0.07, 0.34, 0.12], [0.072, 0.06, 0.2], 0.058, 0.05, 0.04], [[0.072, 0.045, 0.2], [0.072, 0.04, 0.26], 0.054, 0.05, 0.02], [[0.18, 0.045, 0.12], [0.185, 0.04, 0.21], 0.052, 0.048, 0.02],
  ];
  return kropp(lista, 0.048, (x, y, z) => (y < 0.075 && z > 0.08 ? VIT : z > 0.13 && Math.abs(x) < 0.12 && y > 0.2 ? VIT : z < 0.06 && Math.sin(y * 34 - Math.abs(x) * 9) > 0.45 ? RAND : PALS));
}
/** Huvudet har origo i nacken. */
function huvudet() {
  const lista: Klot[] = [[[0.03, 0.14, 0.03], [0.03, 0.14, 0.06], 0.165, 0.16, 0.05], [[0.085, 0.09, 0.09], [0.085, 0.09, 0.1], 0.1, 0.1, 0.06], [[0.05, 0.075, 0.15], [0.05, 0.075, 0.155], 0.07, 0.07, 0.05]];
  const g = kropp(lista, 0.044, (x, y, z) => (z > 0.1 && y < 0.11 ? VIT : y > 0.2 && z < 0.2 && Math.abs(Math.sin(x * 30)) > 0.72 ? RAND : Math.abs(x) > 0.13 && Math.sin(y * 46) > 0.4 ? RAND : PALS));
  const oron = [-1, 1].flatMap((s) => [rena(pa(cyl(0.004, 0.082, 0.18, PALS, 9), s * 0.13, 0.305, 0.02, [0, 0, -s * 0.34], [1, 1, 0.55])), rena(pa(cyl(0.002, 0.05, 0.12, ROSA, 7), s * 0.127, 0.29, 0.052, [0.06, 0, -s * 0.34], [1, 1, 0.4]), false)]);
  const ogon = [-1, 1].flatMap((s) => [pa(boll(0.056, '#b9dc62', 11), s * 0.09, 0.165, 0.183, [0, s * 0.4, 0], [0.95, 1.1, 0.5]), pa(boll(0.036, '#1b161c', 9), s * 0.094, 0.165, 0.206, [0, s * 0.4, 0], [0.62, 1.25, 0.5]), pa(boll(0.013, '#ffffff', 5), s * 0.08, 0.19, 0.223)]);
  const nos = [pa(boll(0.02, '#e8828a', 7), 0, 0.112, 0.224, [0, 0, 0], [1.25, 0.8, 0.8]), ror([[-0.045, 0.062, 0.212], [-0.02, 0.05, 0.226], [0, 0.076, 0.228], [0.02, 0.05, 0.226], [0.045, 0.062, 0.212]], 0.0075, '#5a4450', 8, 4)];
  return ihop([g, ...oron, ...[...ogon, ...nos].map((q) => rena(q, false))]);
}
/** Svansen ligger längs det den sitter på och hänger ner framför. Origo är där den börjar. */
function svansen() {
  const p: [number, number, number][] = [[0, 0, 0], [0.16, -0.01, 0.06], [0.25, -0.02, 0.28], [0.26, -0.1, 0.56], [0.2, -0.28, 0.8], [0.12, -0.4, 0.9]];
  const bitar = p.slice(1).map((_, i) => rena(ror(p.slice(0, i + 2).slice(-3), 0.052 - i * 0.002, i % 2 ? RAND : PALS, 6, 7)));
  return ihop([...bitar, rena(boll(0.056, RAND, 9).translate(0.12, -0.4, 0.9))]);
}

export function katten(vy: Varldsvy) {
  const g = new THREE.Group(), kropp_ = new THREE.Group(), hals = new THREE.Group(), svans = new THREE.Group(), { v } = vy, mitt = () => (v.hundar[0].z + v.hundar[1].z) / 2;
  kropp_.add(sak(sittande(), 0.026));
  hals.position.set(0, 0.58, 0.05);
  hals.rotation.order = 'YXZ';
  hals.add(utanSkugga(sak(huvudet(), 0.026)));
  svans.position.set(0.05, 0.07, -0.24);
  svans.add(utanSkugga(sak(svansen(), 0.022)));
  kropp_.add(hals, svans);
  kropp_.scale.setScalar(1.3);
  g.add(kropp_);
  vy.rot.add(g);
  const skallare = v.hundar[v.med('skall')];
  let n = 0, lage: 'sitter' | keyof typeof TID = 'sitter', tid = 9, sett = skallare.antalFormaga, vrid = 0, nick = 0, tvatt = 4;
  // Den som fortsätter längre fram möter katten längre fram.
  while (n < PLATSER.length - 1 && PLATSER[n][2] > mitt() - 4) n++;
  const hojd = (t: number, h: number) => 4 * h * t * (1 - t);
  vy.uppdatera.push((t, dt) => {
    const skall = skallare.antalFormaga !== sett, [x, , z] = PLATSER[n], fjarran = Math.abs(z - mitt());
    sett = skallare.antalFormaga;
    tid += dt;
    const nara = v.hundar.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)), avst = Math.hypot(nara.x - x, nara.z - z);
    const byt = (till: typeof lage) => ((lage = till), (tid = 0));
    if (lage === 'sitter') {
      if (avst < (nara.ombord ? NARA + 1.4 : NARA) || (skall && Math.hypot(skallare.x - x, skallare.z - z) < SKALL)) byt('skrams');
      // Har hundarna gått förbi springer den i förväg.
      else if (n < PLATSER.length - 1 && z > mitt() + 9) n++;
    } else if (lage === 'skrams' && tid > TID.skrams) byt('ner');
    else if (lage === 'ner' && tid > TID.ner) byt('borta');
    else if (lage === 'borta' && tid > TID.borta) {
      const nasta = PLATSER[n + 1];
      if (nasta && nasta[2] > mitt() - 26) (n += 1), byt('upp');
      else if (tid > 5 && avst > 6) byt('upp');
    } else if (lage === 'upp' && tid > TID.upp) byt('sitter');
    // Räknas ut sist: den som just har dykt ner bakom får inte synas en bild till där uppe.
    g.visible = fjarran < 46 && lage !== 'borta' && !v.rull.rullar;
    if (!g.visible) return;
    const [px, py, pz] = PLATSER[n], framat = Math.atan2(-px * 0.35, 5);
    let hopp = 0, bak = 0, ner = 0, rygg = 0, landar = 0, lut = 0, lang = 0;
    if (lage === 'skrams') rygg = mjuk(tid / 0.1) * (1 - mjuk((tid - TID.skrams + 0.1) / 0.1));
    if (lage === 'ner') { const f = tid / TID.ner; (ner = f * f), (bak = f), (hopp = hojd(f, 0.7)), (lang = Math.sin(f * P)), (lut = -0.55 * Math.cos(f * P)); }
    if (lage === 'upp') { const f = tid / TID.upp; (ner = (1 - f) ** 2), (bak = 1 - f), (hopp = hojd(f, 0.55)), (lang = Math.sin(f * P)), (lut = -0.5 * (1 - f)); }
    if (lage === 'sitter' && tid < 0.35) landar = Math.sin((tid / 0.35) * P) * 0.14;
    // Den vänder sig om i luften och sträcker ut sig.
    const vand = lage === 'ner' ? mjuk(tid / 0.16) * P : 0;
    g.position.set(px, py - ner * (py - 0.3) + hopp + rygg * 0.05, pz + 0.18 - bak * 1.7);
    g.rotation.set(lut, framat + vand, 0, 'YXZ');
    const darr = rygg * Math.sin(t * 60) * 0.012;
    kropp_.scale.set(1.3 * (1 - rygg * 0.12 + landar * 0.6 + darr), 1.3 * (1 + rygg * 0.22 - landar - lang * 0.22), 1.3 * (1 - rygg * 0.1 + landar * 0.4 + lang * 0.45));
    // Huvudet följer den hund som är närmast. När ingen är i närheten tvättar den sig.
    tvatt -= dt;
    if (tvatt < -2.4) tvatt = 5 + Math.random() * 6;
    const tvattar = lage === 'sitter' && avst > 7 && tvatt < 0, sida = narmare(Math.atan2(nara.x - px, nara.z - pz) - framat);
    const malVrid = tvattar ? 0.55 : klam(sida, -1.25, 1.25), malNick = tvattar ? 0.62 + Math.sin(t * 8) * 0.12 : klam(Math.atan2(py + 0.8 - nara.y, avst + 1), 0, 0.75) * 0.75 - rygg * 0.2;
    vrid += (malVrid - vrid) * Math.min(1, dt * 6);
    nick += (malNick - nick) * Math.min(1, dt * 9);
    hals.rotation.set(nick, vrid, tvattar ? 0.25 : Math.sin(t * 0.7) * 0.06);
    hals.position.y = 0.58 - rygg * 0.1;
    // Svansen svänger lugnt. Blir den rädd står den rakt upp och är tjock.
    const upp = lage === 'skrams' ? rygg : lage === 'sitter' ? 0 : 0.6;
    svans.rotation.set(-upp * 2.1, Math.sin(t * 1.5) * 0.16 * (1 - upp) - upp * 0.25, Math.sin(t * 1.5 + 0.8) * 0.05);
    svans.scale.set(1 + upp * 0.7, 1 + upp * 0.5, 1 - upp * 0.1);
  });
}
