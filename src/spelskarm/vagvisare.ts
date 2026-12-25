import * as THREE from 'three';
import { havet } from '../regler/havet';
import type { Krok } from '../regler/simning';
import { cyl, farga, ihop, malat, pa } from './former';
import { pilform, Visare } from './pilar';
import { tassmarke, VEMFARG } from './ringar';
import type { Varldsvy } from './varldsvy';

const VEM = ['skall', 'klibb'] as const, P = Math.PI;
type Vem = (typeof VEM)[number];
export interface Pilplats { x: number; z: number; /** Åt vilket håll den pekar: 0 är bort från kameran. */ hall: number; s: number }

/** Vridningen för en pil som ska peka åt det här hållet på marken. */
export const pilhall = (dx: number, dz: number) => Math.atan2(-dx, -dz);
/** Flera stora pilar på botten i en hunds färg, som visar vägen den ska simma. De ritas i ett anrop. */
export class Pilbage {
  private m;
  private syns = 0;
  private o = new THREE.Object3D();
  constructor(vy: Varldsvy, vem: Vem, private antal: number, s = 1.15) {
    this.m = new THREE.InstancedMesh(pilform(vem, s), malat, antal);
    this.m.frustumCulled = this.m.visible = false;
    vy.rot.add(this.m);
  }
  rita(dt: number, visa: boolean, vid: (k: number) => Pilplats) {
    const { m, o } = this;
    this.syns += (+visa - this.syns) * Math.min(1, dt * 7);
    m.visible = this.syns > 0.03;
    if (!m.visible) return;
    for (let k = 0; k < this.antal; k++) {
      const { x, z, hall, s } = vid(k);
      o.position.set(x, 0.07, z);
      o.rotation.y = hall;
      o.scale.setScalar(Math.max(0.001, s * this.syns));
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
}
/** Här börjar man: en stor tass i en rund ram, i hundens färg. */
export class Startmarke {
  private m;
  private syns = 0;
  constructor(vy: Varldsvy, vem: Vem) {
    this.m = new THREE.Mesh(ihop([pa(cyl(0.92, 0.92, 0.02, '#fffaf0', 36), 0, 0, 0), pa(cyl(0.85, 0.85, 0.02, VEMFARG[vem], 36), 0, 0.006, 0), pa(cyl(0.68, 0.68, 0.02, '#fffaf0', 32), 0, 0.012, 0), pa(farga(tassmarke(vem, 1.35), (_x, _y, _z) => VEMFARG[vem]), 0, 0.03, 0.03)]), malat);
    this.m.visible = false;
    this.m.receiveShadow = true;
    vy.rot.add(this.m);
  }
  rita(t: number, dt: number, visa: boolean, x: number, z: number, framme: boolean) {
    this.syns += (+visa - this.syns) * Math.min(1, dt * 8);
    this.m.visible = this.syns > 0.03;
    this.m.position.set(x, 0.05, z);
    this.m.scale.setScalar(this.syns * (framme ? 1.1 : 1 + Math.max(0, Math.sin(t * 3.6)) * 0.07));
  }
}

/**
 * Hur slangen ska användas: ett startmärke i varje hunds färg framför saken, och en båge av pilar förbi den på var sin sida, så att slangen lägger sig runt den.
 * När den sitter visar pilarna dit båda ska: framåt, eller runt i var sin halva av cirkeln. Ska de dra som en såg pekar bara pilen hos den som har turen, rakt utåt.
 */
export class Krokmarken {
  private pilar;
  private start;
  private sag;
  private lage = 0;
  constructor(private vy: Varldsvy, private k: Krok, private hall: 'fram' | 'runt' | 'sag', private tur = (_i: 0 | 1) => true) {
    this.pilar = VEM.map((f) => new Pilbage(vy, f, 4, 1.1));
    this.start = VEM.map((f) => new Startmarke(vy, f));
    this.sag = VEM.map((f) => new Visare(f));
    for (const q of this.sag) (q.g.visible = false), vy.rot.add(q.g);
  }
  rita(t: number, dt: number, visa: boolean) {
    const { vy, k } = this, { hundar, typer } = vy.v, { simning, revet } = havet(vy.v)!, sitter = simning.krok === k, nara = hundar.some((h) => Math.hypot(h.x - k.x, h.z - k.z) < 9), van = hundar[0].x <= hundar[1].x ? [-1, 1] : [1, -1];
    const syns = visa && !vy.film && nara, R = k.r + 1.65;
    this.lage = (this.lage + dt * 0.42) % 1;
    hundar.forEach((h, i) => {
      const n = VEM.indexOf(typer[i].formaga as 'skall'), sida = van[i];
      // Framför saken till vänster eller höger, och därifrån förbi den och en bit in bakom.
      const sx = k.x + sida * R, sz = k.z + 2.1, fore = h.z > k.z + 0.4;
      this.start[n].rita(t, dt, syns && !sitter && fore, sx, sz, Math.hypot(h.x - sx, h.z - sz) < 0.8);
      const f = (q: number) => (q / 4 + this.lage) % 1, blek = (q: number) => Math.min(1, 5 * Math.min(q, 1 - q));
      if (!sitter) return this.pilar[n].rita(dt, syns, (q) => {
        const u = f(q), l = u * 4.4;
        if (l < 2.4) return { x: sx, z: sz - 0.9 - l, hall: 0, s: blek(u) };
        const a = ((l - 2.4) / 2) * 1.2;
        return { x: k.x + sida * R * Math.cos(a), z: sz - 3.3 - R * 0.75 * Math.sin(a), hall: sida * a, s: blek(u) };
      });
      if (this.hall === 'sag') {
        this.pilar[n].rita(dt, false, () => ({ x: 0, z: 0, hall: 0, s: 0 }));
        this.sag[n].g.position.set(h.x + sida * 1.5, h.y + (typer[i].storlek === 'liten' ? 0.9 : 1.2), h.z + 0.3);
        this.sag[n].rita(t, dt, syns && this.tur(i as 0 | 1), (-sida * P) / 2);
        return;
      }
      if (this.hall === 'fram') return this.pilar[n].rita(dt, syns, (q) => ({ x: h.x, z: h.z - 1.3 - f(q) * 4, hall: 0, s: blek(f(q)) }));
      // Runt åt samma håll båda två: åt det håll någon redan simmar, annars motsols. Var och en har halva varvet framför sig.
      const spel = revet.spel!, r = [spel.runt(0), spel.runt(1)].find((q) => Math.abs(q) > 0.3), s = r ? Math.sign(r) : 1, bas = Math.atan2(h.z - k.z, h.x - k.x);
      this.pilar[n].rita(dt, syns, (q) => { const a = bas - s * (0.35 + f(q) * (P - 0.7)); return { x: k.x + Math.cos(a) * 2.45, z: k.z + Math.sin(a) * 2.45, hall: pilhall(Math.sin(a) * s, -Math.cos(a) * s), s: blek(f(q)) }; });
    });
    if (!sitter) this.sag.forEach((q) => q.rita(t, dt, false));
  }
}
