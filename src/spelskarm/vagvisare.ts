import * as THREE from 'three';
import type { Krok } from '../regler/simning';
import { havet } from '../regler/havet';
import { malat } from './former';
import { pilform, Visare } from './pilar';
import { tassmarke } from './ringar';
import type { Varldsvy } from './varldsvy';

const VEM = ['skall', 'klibb'] as const;
/**
 * Hur slangen ska användas: en tass i varje hunds färg på var sin sida, lite förbi saken, så att slangen lägger sig runt den.
 * När den sitter pekar pilarna dit båda ska dra: uppåt, framåt eller runt. Ska de dra som en såg pekar bara pilen hos den som har turen, rakt utåt.
 */
export class Krokmarken {
  private tassar;
  private upp;
  private platta;
  private syns = [0, 0];
  private drar = [0, 0];
  constructor(private vy: Varldsvy, private k: Krok, private hall: 'upp' | 'fram' | 'runt' | 'sag', private tur = (_i: 0 | 1) => true) {
    this.tassar = VEM.map((f) => new THREE.Mesh(tassmarke(f, 1.35), malat));
    this.upp = VEM.map((f) => new Visare(f));
    this.platta = VEM.map((f) => new THREE.Mesh(pilform(f, 1.25), malat));
    for (const g of [...this.tassar, ...this.platta, ...this.upp.map((q) => q.g)]) (g.visible = false), vy.rot.add(g);
    for (const g of this.tassar) g.receiveShadow = true;
  }
  rita(t: number, dt: number, visa: boolean) {
    const { vy, k } = this, { hundar, typer } = vy.v, { simning } = havet(vy.v)!, sitter = simning.krok === k, nara = hundar.every((h) => Math.hypot(h.x - k.x, h.z - k.z) < 9), van = hundar[0].x <= hundar[1].x ? [-1, 1] : [1, -1];
    hundar.forEach((h, i) => {
      const n = VEM.indexOf(typer[i].formaga as 'skall'), tass = this.tassar[n], pil = this.platta[n], x = k.x + van[i] * (k.r + 1.6), z = k.z - 1.1, framme = Math.hypot(h.x - x, h.z - z) < 0.7;
      this.syns[i] += ((visa && !vy.film && nara && !sitter ? 1 : 0) - this.syns[i]) * Math.min(1, dt * 8);
      tass.visible = this.syns[i] > 0.03;
      tass.position.set(x, 0.05, z);
      tass.scale.setScalar(this.syns[i] * (framme ? 1.12 : 1 + Math.max(0, Math.sin(t * 3.6)) * 0.08));
      const pekar = visa && !vy.film && sitter;
      if (this.hall === 'sag') {
        this.upp[n].g.position.set(h.x + van[i] * 1.5, h.y + (typer[i].storlek === 'liten' ? 0.9 : 1.2), h.z + 0.3);
        this.upp[n].rita(t, dt, pekar && this.tur(i as 0 | 1), (-van[i] * Math.PI) / 2);
        return;
      }
      this.drar[i] += ((pekar && this.hall !== 'upp' ? 1 : 0) - this.drar[i]) * Math.min(1, dt * 7);
      // En på var sin sida, så att de aldrig hamnar framför varandra.
      this.upp[n].g.position.set(h.x + van[i] * 0.8, h.y + (typer[i].storlek === 'liten' ? 2.5 : 3), h.z);
      this.upp[n].rita(t, dt, pekar && this.hall === 'upp', 0);
      pil.visible = this.drar[i] > 0.03;
      if (!pil.visible) return;
      const steg = (t * 1.1) % 1, blek = Math.sin(steg * Math.PI);
      if (this.hall === 'fram') {
        pil.position.set(h.x, 0.07, h.z - 1.5 - steg * 0.9);
        pil.rotation.y = 0;
      } else {
        // Runt åt samma håll båda två: åt det håll någon redan simmar, annars motsols.
        const spel = havet(vy.v)!.revet.spel!, r = [spel.runt(0), spel.runt(1)].find((q) => Math.abs(q) > 0.3), s = r ? Math.sign(r) : 1, a = Math.atan2(h.z - k.z, h.x - k.x) - s * (0.55 + steg * 0.4), R = 2.4;
        pil.position.set(k.x + Math.cos(a) * R, 0.07, k.z + Math.sin(a) * R);
        // Tangenten: spetsen pekar åt det håll hunden ska simma.
        pil.rotation.y = Math.atan2(-Math.sin(a) * s, Math.cos(a) * s) + Math.PI;
      }
      pil.scale.setScalar(this.drar[i] * (0.65 + 0.5 * blek));
    });
  }
}
