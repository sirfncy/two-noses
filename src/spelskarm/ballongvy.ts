import * as THREE from 'three';
import type { Havet } from '../regler/havet';
import { INST } from '../installningar';
import { blasform } from './blasfisk';
import type { Bubblor } from './bubblor';
import { havsfarg, havskontur } from './havsfarg';
import { tassmarke } from './ringar';
import { malat } from './former';
import { Knippe } from './slangvy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const { sin, cos } = Math;
const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
const N = 16;

/** Den stora blåsfisken som lyfter hundarna över kammen. Ett tångsnöre hänger ner från den, som på en ballong, och där håller den stora fast sig. */
export function ballongfisken(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const q = hav.revet.ballong;
  if (!q) return;
  const { x, z } = q.p, fisk = new THREE.Group(), form = blasform(5), GRON = new THREE.Color('#5fbf7a'), LJUS = new THREE.Color('#8fdc8f'), GUL = new THREE.Color('#f2a91e'), VIT = new THREE.Color('#fff4dc');
  fisk.add(form.inre);
  // Snöret är av tång. Där man håller är det gult med ljusa ränder.
  const snore = new Knippe([N], 7, (_, i) => (i > N - 6 ? (i % 2 ? VIT : GUL) : i % 2 ? GRON : LJUS), havsfarg, havskontur(0.03)), led = Array.from({ length: N }, () => new THREE.Vector3());
  vy.rot.add(fisk, snore.g);
  const markt = new THREE.Mesh(tassmarke('klibb', 1.4), malat), knapp = new Handlingsknapp('skall'), blas = vy.ring(2.15, 'skall', 'klick', x, 0.05, z), hall = vy.ring(1.05, 'klibb', 'hall', x, 0.07, z);
  markt.receiveShadow = true;
  vy.lagg(markt, x, 0.06, z);
  vy.rot.add(knapp.g);
  const plats = new THREE.Vector3(q.x, q.y, q.z), forr = plats.clone(), slut = new THREE.Vector3(), vill = new THREE.Vector3(), pyste = new THREE.Vector3(), rot = new THREE.Vector3();
  let upp = 0, fart = 0, slapp = 9, pys = q.pys, lut = 0;
  slut.set(q.x, q.y - INST.hav.pussel.ballongUnder, q.z);
  vy.grepp.set('ballongen', () => ({ p: [slut.x, slut.y + 0.16, slut.z], r: 0.11, ut: 0.34 }));
  vy.uppdatera.push((t, dt) => {
    const nara = Math.abs(vy.v.hundar[0].z - z) < 42 || Math.abs(q.z - z) > 1;
    fisk.visible = snore.g.visible = nara && !hav.ubat?.framme;
    if (!fisk.visible) return knapp.rita(t, dt, false);
    // Den sväller med en studs när den blir skrämd, och krymper sakta igen.
    const mal = q.pys < 9 && q.pys < INST.hav.pussel.ballongHem ? Math.max(0, 1 - q.pys * 1.6) : q.stor, h = Math.min(dt, 0.04);
    fart += ((mal - upp) * 170 - fart * 11) * h;
    upp += fart * h;
    if (q.pys < pys) (slapp = 0), pyste.copy(plats);
    pys = q.pys;
    slapp += dt;
    if (slapp < 2.4) {
      // Luften går ur: den far runt som en ballong, i allt större svängar, och bubblorna sprutar.
      const f = slapp / 2.4, a = f * 17;
      plats.set(pyste.x + cos(a) * (1 + f * 4.4) - 1, pyste.y + 1 + sin(a * 1.4) * 1.3 + f * 2.4, pyste.z - 1 + sin(a) * (1 + f * 2.4) + f * 7);
      if (Math.random() < 0.8) bubblor.ny(plats.x, plats.y, plats.z, 0.07 + Math.random() * 0.16, 1);
    } else {
      vill.set(q.x, q.y + 0.42 * Math.max(0, upp) + sin(t * 1.3) * 0.09, q.z);
      plats.lerp(vill, Math.min(1, dt * (q.haller ? 9 : 2.6)));
    }
    const vx = (plats.x - forr.x) / Math.max(dt, 0.001), vz = (plats.z - forr.z) / Math.max(dt, 0.001);
    forr.copy(plats);
    fisk.position.copy(plats);
    lut += (Math.max(-0.5, Math.min(0.5, -vz * 0.08)) - lut) * Math.min(1, dt * 5);
    fisk.rotation.set(slapp < 2.4 ? sin(slapp * 15) * 0.6 : 0.14 + lut * 0.5, slapp < 2.4 ? Math.atan2(vx, vz) : 0.22 * sin(t * 0.6), slapp < 2.4 ? sin(slapp * 12) * 0.9 : sin(t * 1.5) * 0.06);
    form.rita(t, 0.62 + 0.66 * Math.max(0, upp), Math.max(0, upp), q.haller ? 26 : slapp < 2.4 ? 34 : 8);
    // Snöret släpar efter, och är sträckt när någon hänger i det.
    rot.copy(plats).add(new THREE.Vector3(0, -(0.5 + 0.62 * Math.max(0, upp)), 0.1));
    vill.set(slapp < 2.4 ? rot.x - vx * 0.12 : q.x, slapp < 2.4 ? rot.y - 0.9 : q.y - INST.hav.pussel.ballongUnder, slapp < 2.4 ? rot.z - vz * 0.12 : q.z);
    slut.lerp(vill, Math.min(1, dt * (q.haller ? 24 : 6)));
    // Ett slakt snöre är aldrig längre än så här, hur fort fisken än far i väg.
    if (!q.haller) { const l = slut.distanceTo(rot); if (l > 1.5) slut.sub(rot).multiplyScalar(1.5 / l).add(rot); }
    const spand = q.haller ? 0 : 0.16;
    led.forEach((p, i) => { const f = i / (N - 1); p.lerpVectors(rot, slut, f); p.x += sin(t * 1.8 + f * 5) * spand * sin(f * Math.PI); p.z += cos(t * 1.4 + f * 4) * spand * sin(f * Math.PI); });
    snore.satt(0, led, (i) => (i > N - 6 ? 0.1 : 0.05 + 0.02 * (i % 2)) * (i === N - 1 ? 0.45 : 1));
    const [a, b] = [vy.v.hundar[vy.v.med('skall')], vy.v.hundar[vy.v.med('klibb')]], hemma = q.hemma && Math.abs(q.z - z) < 1, behovs = q.hemma && q.stor < 0.42 && !hav.ubat?.ombord(0) && a.z > q.p.till, avst = Math.hypot(a.x - q.x, a.z - q.z);
    markt.visible = hemma && !q.haller && b.z > z - 6;
    blas.rita(t, dt, { visa: hemma && a.z > z - 6 && avst < 15 && !q.haller, nara: behovs && avst < INST.forma.radie });
    hall.rita(t, dt, { visa: hemma && b.z > z - 6 && Math.hypot(b.x - x, b.z - z) < 15, nara: Math.hypot(b.x - x, b.z - z) < 2.4, haller: q.haller });
    knapp.g.position.set(plats.x, plats.y + 1.5 + 0.9 * Math.max(0, upp) + 0.5 * mjuk(1 - q.stor), plats.z + 0.4);
    knapp.rita(t, dt, behovs && avst < 11 && (q.haller || hemma), avst < INST.forma.radie);
  });
}
