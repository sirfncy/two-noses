import * as THREE from 'three';
import type { Fabriken } from '../regler/fabriken';
import { klam, mjuk } from './fabriksform';
import type { Hund } from './hund';
import type { Varldsvy } from './varldsvy';

/** Hundarnas ställningar i chokladkanan: den lilla åker på magen och den stora på rumpan. I repet spjärnar hon emot med bakbenen, och i sjön simmar båda. */
const V3 = THREE.Vector3, Q = new THREE.Quaternion(), mot = (a: number, b: number, f: number) => a + (b - a) * f;
type Typ = '' | 'mage' | 'rumpa' | 'repet' | 'simmar' | 'luften' | 'handen';

/** Vrider hela hunden runt en punkt i världen. */
export function kring({ f }: Hund, p: THREE.Vector3, axel: THREE.Vector3, a: number) {
  Q.setFromAxisAngle(axel, a);
  f.g.position.sub(p).applyQuaternion(Q).add(p);
  f.g.quaternion.premultiply(Q);
}
/** Ställer benen: x framåt och bakåt, z utåt och ner hur mycket de dras upp mot kroppen. */
export function ben({ f }: Hund, w: number, mal: (fram: number, sida: number) => { x: number; z?: number; ner?: number }) {
  for (const { m, fram, sida } of f.ben) {
    const q = mal(fram, sida), y0 = m.userData.y as number;
    m.rotation.x = mot(m.rotation.x, q.x, w);
    m.rotation.z = mot(m.rotation.z, (q.z ?? 0) * sida, w);
    m.position.y = mot(m.position.y, y0 + (0.19 - y0) * (q.ner ?? 0), w);
  }
}
/** Öronen: ut åt sidorna och bak, i radianer. */
export function oron({ f }: Hund, w: number, ut: number, bak: number, t: number, fladder = 0.1) {
  f.oron.forEach(({ m, sida }, i) => {
    m.rotation.z = mot(m.rotation.z, sida * (ut + Math.sin(t * 23 + i * 1.7) * fladder), w);
    m.rotation.x = mot(m.rotation.x, bak + Math.sin(t * 19 + i * 2.3) * fladder, w);
  });
}
/** Öppen mun, från 0 till 1. */
export function glad({ f }: Hund, hur: number) {
  if (hur < 0.12) return;
  f.gap.visible = true;
  f.gap.scale.set(0.8 + hur * 0.2, 0.25 + hur * 0.95, 0.9);
}

export class Chokladhundar {
  private lage: { typ: Typ; w: number }[] = [{ typ: '', w: 0 }, { typ: '', w: 0 }];
  constructor(private f: Fabriken) {}

  /** Körs efter att hundarna har ställt sig som vanligt. */
  rita(vy: Varldsvy, hundar: readonly Hund[], t: number, dt: number) {
    const K = this.f.kanan;
    hundar.forEach((hund, i) => {
      const a = K.akare[i], h = vy.v.hundar[i], q = this.lage[i], d = hund.f, { hojd } = vy.v.typer[i].kropp, stor = vy.v.typer[i].formaga === 'klibb';
      const luften = a.lage === 'hoppar' || a.lage === 'plums' || a.lage === 'ut' || (a.lage === 'ranna' && a.upp > 0.05);
      hund.hallning = luften ? { luft: true, vy: h.vy, haller: false } : a.lage === 'av' ? {} : { haller: false };
      hund.ring.g.scale.setScalar(1);
      // I rännan far skallet genom röret, och under den finns ingen mark för vågen.
      if (a.lage === 'ranna') hund.ring.g.visible = false;
      const typ: Typ = a.lage === 'ranna' ? (a.rep >= 0 ? 'repet' : stor ? 'rumpa' : 'mage') : a.lage === 'sjo' ? 'simmar' : a.lage === 'ut' ? 'luften' : a.lage === 'hand' ? 'handen' : '';
      if (typ && typ !== q.typ) (q.typ = typ), (q.w = Math.min(q.w, 0.4));
      q.w = typ ? Math.min(1, q.w + dt * 7) : Math.max(0, q.w - dt * 7);
      const w = mjuk(q.w);
      if (w <= 0) return;
      const nos = d.g.rotation.y, hoger = new V3(Math.cos(nos), 0, -Math.sin(nos)), fram = new V3(Math.sin(nos), 0, Math.cos(nos)), bas = d.g.position.clone(), plan = Math.max(1, Math.hypot(h.vx, h.vz)), ned = klam(Math.atan2(-h.vy, plan), -0.7, 0.7) * +(a.upp < 0.05), lutar = klam(a.vw * 0.09, -0.35, 0.35), mage = d.kropp.userData.mage as number;
      // I kurvorna lutar de sig inåt, och uppåt kanten lutar rännan.
      const vagg = (lutar + a.w * 0.16) * w;
      switch (q.typ) {
        case 'mage':
          d.kropp.position.y -= mage * w * 0.86;
          d.kropp.rotation.x = mot(d.kropp.rotation.x, -0.1, w);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.16 - a.studs * 0.4, w);
          kring(hund, bas, hoger, ned * w);
          kring(hund, bas, fram, vagg);
          ben(hund, w, (f_, sida) => ({ x: f_ > 0 ? -1.42 + Math.sin(t * 13 + sida) * 0.07 : 1.4 + Math.sin(t * 11 + sida * 2) * 0.09, z: 0.22, ner: 1 }));
          oron(hund, w, 0.45, -0.55, t, 0.14);
          glad(hund, w * 0.8);
          break;
        case 'rumpa': {
          // Tillbakalutad med alla fyra tassarna i vädret.
          d.kropp.position.y -= mage * w * 0.8;
          const bak = d.g.localToWorld(new V3(0, 0.1, -hojd * 0.4));
          kring(hund, bas, hoger, ned * w);
          kring(hund, bak, hoger, (-0.62 + Math.sin(t * 5.1) * 0.04 + a.studs * 0.4) * w);
          kring(hund, bas, fram, vagg);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.42, w);
          ben(hund, w, (f_, sida) => ({ x: f_ > 0 ? -0.95 + Math.sin(t * 7 + sida * 2) * 0.16 : -1.25 + Math.sin(t * 8.5 + sida) * 0.1, z: f_ > 0 ? 0.32 : 0.4, ner: f_ > 0 ? 0.1 : 0.7 }));
          oron(hund, w, 0.6, -0.4, t, 0.12);
          glad(hund, w);
          break;
        }
        case 'repet': {
          // Svansen har tag i repet. Hon lutar sig bakåt mot draget och plöjer med alla fyra tassarna.
          const rot = d.svans.getWorldPosition(new V3());
          kring(hund, rot, hoger, (ned * 0.5 - 0.3 + Math.sin(t * 17) * 0.018) * w);
          kring(hund, bas, fram, vagg * 0.5);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.2, w);
          ben(hund, w, (f_, sida) => ({ x: (f_ > 0 ? -0.75 : -0.55) + Math.sin(t * 21 + sida * f_) * 0.05, z: 0.3 }));
          oron(hund, w, 0.3, -0.25, t, 0.08);
          break;
        }
        case 'simmar': {
          // Rumpan sitter i munkens hål, framtassarna vilar på glasyren och huvudet sticker upp.
          const guppar = Math.exp(-a.t * 3.2) * Math.cos(a.t * 11) * 0.3;
          // Vågen från skallet och draget stannar i sjön.
          hund.ring.g.scale.setScalar(0.4);
          d.g.position.y -= (hojd * 0.3 + guppar) * w;
          bas.copy(d.g.position);
          kring(hund, d.g.localToWorld(new V3(0, hojd * 0.4, 0)), hoger, (-0.95 + Math.sin(t * 2.6 + i * 2) * 0.05) * w);
          kring(hund, bas, fram, (0.1 + Math.sin(t * 3.1 + i) * 0.05) * w);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.72, w);
          ben(hund, w, (f_, sida) => ({ x: f_ > 0 ? -0.5 + Math.sin(t * 6 + sida * 2) * 0.12 : 0.2 + Math.sin(t * 9 + sida) * 0.4, z: f_ > 0 ? 0.5 : 0.2, ner: f_ > 0 ? 0 : 0.6 }));
          oron(hund, w, 0.6, -0.2, t, 0.06);
          glad(hund, w * 0.6);
          break;
        }
        case 'luften':
          ben(hund, w, (f_, sida) => ({ x: (f_ > 0 ? -1.1 : 1) + Math.sin(t * 10 + sida * f_) * 0.25, z: 0.45 }));
          oron(hund, w, 0.9, -0.3, t, 0.2);
          glad(hund, w);
          break;
        case 'handen': {
          // Uppe i handen kryper de ihop lite och kikar över kanten.
          const upp = klam(h.y / 6);
          d.kropp.position.y -= mage * w * 0.22 * upp;
          d.huvud.rotation.x += (0.3 + Math.sin(t * 1.3 + i * 2) * 0.12) * upp * w;
          d.huvud.rotation.y += Math.sin(t * 1.1 + i * 2.4) * 0.4 * upp * w;
          ben(hund, w * upp, (f_) => ({ x: f_ * -0.2, z: 0.28, ner: 0.1 }));
          break;
        }
      }
    });
  }
}
