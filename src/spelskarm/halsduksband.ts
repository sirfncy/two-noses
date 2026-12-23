import * as THREE from 'three';
import { HUNDAR } from '../karaktarer';
import { sak } from './former';
import { krage, tofsar, Tyg } from './halsduk';
import type { Hund } from './hund';
import { mjuk } from './rymdform';

/** Husses halsduk i raketresan, av samma stickade tyg som i kapitel 6: runt hundarnas halsar, mellan dem och fladdrande efter den som bär den. */
type V = THREE.Vector3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FRAMIFRAN = V3(0, 0.5, 0.87);
const N = 30, BIT = 0.086, HALV = 0.155, { sin, max, min, floor } = Math;

/** Tofsarna fortsätter där bandet slutar och hänger lite neråt, om inget är i vägen. `inat` är en punkt en bit in på bandet, och `sida` åt vilket håll det är brett. */
function satt(tofs: THREE.Group, ande: V, inat: V, sida: V, tungt = 0.8) {
  tofs.scale.set(0.8, 0.6, 0.8);
  const y = inat.clone().sub(ande).normalize().add(V3(0, tungt, 0)).normalize(), x = sida.clone().addScaledVector(y, -sida.dot(y)).normalize();
  tofs.position.copy(ande);
  tofs.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V3().crossVectors(x, y)));
}

/** Den lösa halsduken: en kedja av punkter som drar varandra, klädd med tyget. */
export class Halsduksband {
  readonly g = new THREE.Group();
  readonly p = Array.from({ length: N }, () => V3());
  private forr = this.p.map((q) => q.clone());
  /** Åt vilket håll bandet är brett vid varje punkt. */
  private bredd = this.p.map(() => V3(0, 1, 0));
  private tyg = new Tyg(11, 0);
  private tofs = [0, 1].map(() => sak(tofsar(), 0.022));
  /** Hur fritt den hänger vid varje punkt, 0–1. På marken ligger den nästan platt. */
  private fritt = this.p.map(() => 0);
  constructor() {
    this.g.add(this.tyg.g, ...this.tofs);
  }
  /** Lägger hela halsduken på en gång, från den som bär den och bakåt. */
  lagg(fran: V, at: V) {
    this.p.forEach((q, i) => this.forr[i].copy(q.copy(fran).addScaledVector(at, i * BIT)));
    this.fritt.fill(1);
    this.klad([true, false]);
  }
  /** Hänger den mellan två hundar. */
  hang(a: V, b: V, golv: (x: number, z: number) => number) {
    this.p.forEach((q, i) => { const s = i / (N - 1); this.forr[i].copy(q.lerpVectors(a, b, s).setY(q.y - 0.5 * 4 * s * (1 - s))); });
    for (let i = 0; i < 40; i++) this.steg([a, b], 1 / 60, 0, golv);
  }
  /** Lägger den längs en egen väg, från 0 till 1. `sida` är åt vilket håll den är bred, om den ligger platt mot något. */
  forma(f: (s: number) => readonly [number, number, number], sida?: V) {
    this.p.forEach((q, i) => q.set(...f(i / (N - 1))));
    this.fritt.fill(1);
    this.klad([false, false], sida);
  }
  /** Änden far iväg när den som bar den skakar sig loss. */
  kasta(ande: 0 | 1, fart: V) {
    for (let i = 0; i < 9; i++) { const n = ande ? N - 1 - i : i; this.forr[n].copy(this.p[n]).addScaledVector(fart, -(1 - i / 9) / 120); }
  }
  /** `ander` är var ändarna hålls, om någon gör det. `golv` säger var marken är, och `forbi` flyttar det som annars skulle gå genom något. `slapp` är hur fort den slutar fara iväg, 0–1. */
  steg(ander: readonly [V | null, V | null], dt: number, t: number, golv: (x: number, z: number) => number, forbi?: (q: V) => void, slapp = 0) {
    const { p, forr } = this, v = V3(), [forst, sist] = ander, fast = (i: number) => (i ? i === N - 1 && !!sist : !!forst), vind = forst && !sist ? 0.27 : 0.6;
    for (let kvar = min(dt, 0.1); kvar > 1e-5; kvar -= 1 / 120) {
      const h = min(kvar, 1 / 120);
      p.forEach((q, i) => {
        if (fast(i)) return;
        v.subVectors(q, forr[i]).multiplyScalar(0.985);
        v.x *= 1 - 0.1 * slapp;
        v.z *= 1 - 0.1 * slapp;
        if (v.y > 0) v.y *= 1 - 0.16 * slapp;
        // Det som ligger på snön ligger still.
        if (q.y < golv(q.x, q.z) + 0.09) v.multiplyScalar(0.8);
        forr[i].copy(q);
        q.add(v);
        q.y -= 6.5 * h * h;
        // Fladdret växer utåt den fria änden.
        const fladder = 0.9 * h * h * (forst && !sist ? i * vind : vind);
        q.x += sin(t * 13 + i * 0.7) * fladder;
        q.y += sin(t * 11 + i * 0.55) * fladder;
      });
      for (let varv = 0; varv < 6; varv++) {
        if (forst) p[0].copy(forst);
        if (sist) p[N - 1].copy(sist);
        for (let i = 1; i < N; i++) {
          v.subVectors(p[i], p[i - 1]);
          const l = v.length() || 1, k = (l - BIT) / l, a = fast(i - 1), b = fast(i);
          if (!b) p[i].addScaledVector(v, -k * (a ? 1 : 0.5));
          if (!a) p[i - 1].addScaledVector(v, k * (b ? 1 : 0.5));
        }
      }
      p.forEach((q, i) => {
        if (fast(i)) return;
        // Det som knuffas åt sidan får ingen egen fart av det.
        if (forbi && i > 1) v.copy(q), forbi(q), forr[i].add(v.subVectors(q, v));
        const y = golv(q.x, q.z) + 0.07;
        if (q.y < y) (forr[i].y += y - q.y), (q.y = y);
      });
    }
    this.fritt = p.map((q) => mjuk((q.y - golv(q.x, q.z) - 0.1) / 0.3));
    this.klad([!!forst, !!sist]);
  }
  /** Klär kedjan med tyget. I de ändar som någon håller i syns inga tofsar. */
  private klad(halls: readonly [boolean, boolean], sida?: V) {
    const { p, bredd } = this, t = V3(), w = V3(), mot = V3();
    p.forEach((_, i) => {
      t.subVectors(p[min(N - 1, i + 1)], p[max(0, i - 1)]).normalize();
      // Den platta sidan är vänd mot kameran när den hänger, och mer uppåt när den ligger på marken.
      mot.set(0, 0.85, 0.53).lerp(FRAMIFRAN, this.fritt[i]);
      w.crossVectors(t, mot);
      if (sida) w.copy(sida);
      // Den vrider sig lite i taget, så att bandet aldrig slår runt.
      if (i && w.dot(bredd[i - 1]) < 0) w.negate();
      bredd[i].copy(w.normalize());
    });
    const smal = (s: number) => 0.55 + 0.45 * mjuk(s / 0.07);
    this.tyg.satt((s, c, tvars) => {
      const f = s * (N - 1), i = min(N - 2, floor(f)), u = f - i, [a, b, d, e] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(N - 1, i + 2)]], u2 = u * u, u3 = u2 * u;
      c.set(0, 0, 0).addScaledVector(a, -0.5 * u3 + u2 - 0.5 * u).addScaledVector(b, 1.5 * u3 - 2.5 * u2 + 1).addScaledVector(d, -1.5 * u3 + 2 * u2 + 0.5 * u).addScaledVector(e, 0.5 * u3 - 0.5 * u2);
      tvars.lerpVectors(bredd[i], bredd[i + 1], u);
      return HALV * (halls[0] ? smal(s) : 1) * (halls[1] ? smal(1 - s) : 1);
    }, 0.045);
    this.tofs.forEach((q, k) => {
      const n = k ? N - 1 : 0;
      q.visible = !halls[k];
      satt(q, p[n], p[k ? N - 3 : 2], bredd[n], sida ? 0 : 0.8 * this.fritt[n]);
    });
  }
}

/** Halsduken runt en hunds hals: två varv, en knut på bringan och en ände som hänger. */
export class Runthalsen {
  /** Änden som hänger. Den ligger löst i scenen, resten sitter på hunden. */
  readonly g = new THREE.Group();
  private k: ReturnType<typeof krage>;
  private hang = new Tyg(3, 1);
  private tofs = sak(tofsar(), 0.022);
  private hals: V;
  /** Hur änden släpar efter när hunden springer. */
  private slap = V3();
  private forr?: V;
  constructor(f: Hund['f'], private nr: 0 | 1) {
    const { y, z } = HUNDAR[nr].figur.halsband;
    this.k = krage({ f }, nr);
    this.hals = V3(0, y, z);
    this.g.add(this.hang.g, this.tofs);
  }
  get mitten(): V {
    return this.k.kropp.localToWorld(this.hals.clone());
  }
  /** Stället på halsduken som är närmast den andra hunden. Där börjar bandet mellan dem. */
  fast(mot: V): V {
    const q = this.k.kropp.worldToLocal(mot.clone()).sub(this.hals).normalize(), p = this.k.geo.attributes.position, ut = V3(), a = V3();
    let bast = -9, antal = 0;
    for (let i = 0; i < p.count; i += 2) bast = max(bast, a.fromBufferAttribute(p, i).sub(this.hals).dot(q));
    for (let i = 0; i < p.count; i += 2) if (a.fromBufferAttribute(p, i).sub(this.hals).dot(q) > bast - 0.05) ut.add(a), antal++;
    return this.k.kropp.localToWorld(ut.multiplyScalar(0.94 / antal).add(this.hals));
  }
  /** `los` är hur mycket den har skakats loss: 0 sitter den, och vid 1 är den borta. */
  rita(t: number, dt: number, los: number, syns = true) {
    const { k, hang, tofs, hals, nr, slap } = this, s = 1 + 0.4 * los, lang = (nr ? 0.6 : 0.36) * (1 - mjuk(los * 2.5));
    k.g.visible = syns && los < 1;
    k.geo.setDrawRange(0, floor((k.antal * (1 - los)) / 3) * 3);
    k.g.scale.setScalar(s);
    k.g.position.copy(hals).multiplyScalar(1 - s);
    k.k.visible = los < 0.15;
    this.g.visible = syns && lang > 0.02;
    if (!this.g.visible) return;
    const topp = k.kropp.localToWorld(k.knut.clone()), fram = V3(0, 0, 1).transformDirection(k.kropp.matrixWorld).setY(0).normalize(), sida = V3(fram.z, 0, -fram.x);
    const v = this.forr && dt ? topp.clone().sub(this.forr).multiplyScalar(-0.1 / dt).clampLength(0, 0.45) : V3();
    slap.lerp(v, min(1, dt * 9));
    this.forr = topp.clone();
    const punkt = (u: number, c: V) => c.copy(topp).addScaledVector(slap, u * u).addScaledVector(fram, 0.05 + 0.1 * u * lang).addScaledVector(sida, (0.13 * u * u + sin(t * 3.3 - u * 3 + nr * 2) * 0.05 * u) * lang).setY(topp.y - lang * u * (1 - 0.1 * u));
    hang.satt((u, c, tvars) => (punkt(u, c), tvars.copy(sida).addScaledVector(fram, 0.12), 0.135));
    satt(tofs, punkt(1, V3()), punkt(0.88, V3()), sida);
  }
}
