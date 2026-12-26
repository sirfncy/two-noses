import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import { varmtsken, type Kallpensel } from './fjall';
import { isfargen } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import type { Hund } from './hund';
import { paSno } from './fjalltecken';
import { driva, svarva } from './fjallvaxt';
import { boll, cyl, ihop, malat, pa, piller, ring, sak, slump } from './former';

import { Visare } from './pilar';
import { isform, repfarg, R_REP } from './repvy';
import { Slang } from './slang';
import type { Varldsvy } from './varldsvy';

const V3 = THREE.Vector3, P = Math.PI, TRA = '#a8714c', MORK = '#6e4531', ROD = '#d8433f', CREME = '#fff1d6', STAL = '#9aa6c9', CHOKLAD = '#6b3a22';
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Så högt upp termosen hänger i sin axel, och hur långt från axeln pipen och öglan för remmen sitter. */
const AXEL = 1.24, PIP = 0.98, OGLA = 0.62;

/** Den varma pälsen: den glöder i orange, mest ute i kanterna där värmen strålar ut. */
const varmpalsen = (varme = { value: 0 }) => {
  const m = malat.clone();
  m.onBeforeCompile = (s, r) => {
    malat.onBeforeCompile(s, r);
    Object.assign(s.uniforms, { varme });
    s.fragmentShader = 'uniform float varme;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float varmkant=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.6);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.5,.16),varme*(.08+.5*varmkant));
totalEmissiveRadiance+=vec3(1.,.3,.04)*varme*(.1+1.05*varmkant);`);
  };
  m.customProgramCacheKey = () => 'malat-varmpals';
  return m;
};

/** Termosen som hänger i sin ställning, muggen under den, isen runt släden och repet runt pålen. */
export class Termosvy {
  private termos = new THREE.Group();
  private varme = { value: 0 };
  private pals = varmpalsen(this.varme);
  private delar: THREE.Mesh[] | null = null;
  private sken = varmtsken(2);
  private is: Narflock;
  private rem = new Slang(14, 7, (i, j) => new THREE.Color((i + j) % 4 ? '#8a5638' : '#a86f48'), 0.02);
  private rep = new Slang(30, 7, repfarg, 0.024);
  private strale = new Slang(8, 7, () => new THREE.Color(CHOKLAD), 0.02);
  private yta: THREE.Mesh;
  private dra;
  private drick;
  private slapa;
  private pil = new Visare('skall');
  private remtag = new V3();
  private reptag = new V3();
  private anga = 0;
  /** Strålen: hur långt den har runnit fram, och hur långt slutet av den har hunnit. */
  private rann = [0, 0];
  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const { d } = this.q, [tx, ty, tz] = d.termos, [mx, my, mz] = d.mugg, [px, py, pz] = d.pale;
    // Ställningen: två stolpar av björk med en slå mellan, och en låg stock som muggen står på.
    vy.lagg(sak(ihop([
      ...[-1, 1].flatMap((s) => [pa(cyl(0.075, 0.095, 1.95, TRA, 10), 0, 0.9, s * 0.56, [s * -0.06, 0, 0]), pa(boll(0.1, MORK, 10), 0, 1.86, s * 0.5)]),
      pa(piller(0.045, 1.1, MORK), 0, AXEL, 0, [P / 2, 0, 0]), pa(piller(0.05, 0.98, TRA), 0, 1.74, 0, [P / 2, 0, 0]),
    ]), 0.032), tx, ty, tz);
    Object.assign(vy.bitar.at(-1)!, { z: tz, d: 3 });
    vy.lagg(sak(ihop([
      svarva([[0.001, 0.02], [0.2, 0.02], [0.235, 0.06], [0.25, 0.38], [0.265, 0.42], [0.235, 0.42], [0.215, 0.36], [0.2, 0.1], [0.001, 0.09]], '#4f86c9', 20), pa(ring(0.11, 0.032, '#4f86c9'), 0, 0.23, 0.29, [0, P / 2, 0]),
    ]), 0.026), mx, my, mz);
    Object.assign(vy.bitar.at(-1)!, { z: mz, d: 2 });
    this.yta = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.03, 18), new THREE.MeshBasicMaterial({ color: '#7d4527' }));
    this.termos.add(sak(ihop([
      svarva([[0.001, -0.7], [0.27, -0.7], [0.31, -0.64], [0.31, 0.42], [0.27, 0.56], [0.17, 0.66], [0.16, 0.8]], ROD, 20), svarva([[0.316, -0.3], [0.324, -0.26], [0.324, 0.02], [0.316, 0.06]], CREME, 20),
      svarva([[0.15, 0.74], [0.185, 0.78], [0.175, 0.94], [0.12, PIP], [0.001, PIP]], STAL, 16), pa(ring(0.33, 0.035, STAL), 0, 0, 0, [P / 2, 0, 0]), pa(ring(0.075, 0.03, STAL), -0.36, -OGLA, 0, [P / 2, 0, 0]),
    ]), 0.032));
    this.termos.position.set(tx, ty + AXEL, tz);
    vy.rot.add(this.termos, this.yta, this.sken, this.rem.g, this.rep.g, this.strale.g, this.pil.g);
    kall.lagg(pz, pa(cyl(0.12, 0.15, 1.15, TRA, 10), px, py + 0.4, pz, [0, 0, -0.07]), pa(driva(0.18, 0.12, 0.18, 21), px + 0.03, py + 0.95, pz), pa(driva(0.42, 0.18, 0.36, 22), px, py, pz));
    kall.lagg(tz, pa(driva(0.5, 0.24, 0.4, 23), tx, ty, tz - 0.62), pa(driva(0.44, 0.2, 0.36, 24), tx - 0.05, ty, tz + 0.62), pa(driva(0.42, 0.07, 0.42, 25), mx, my, mz));
    const klump = isform([[[0, 0.1, 0], [0.08, 0.5, 0], 0.62, 0.4, 0.2], [[-0.45, 0, 0.25], [-0.4, 0.3, 0.2], 0.38, 0.24, 0.16], [[0.42, 0, -0.2], [0.46, 0.38, -0.16], 0.36, 0.2, 0.16], [[0.2, 0, 0.46], [0.18, 0.2, 0.42], 0.32, 0.22, 0.16]], [[-1.1, -0.3, -1], [1.1, 1.2, 1]], 0.11);
    this.is = new Narflock(vy, [{ g: klump, kant: 0.04, material: isfargen }], d.is.length);
    this.remtag.set(d.rem[0] + 0.75, d.rem[1] + 0.12, d.rem[2]);
    this.reptag.set(...this.repvila());
    this.dra = paSno(vy.ring(1.05, 'klibb', 'hall', d.rem[0], d.rem[1] + 0.05, d.rem[2]));
    this.drick = paSno(vy.ring(0.9, 'skall', 'klick', mx + 0.8, my + 0.05, mz + 0.3));
    this.slapa = paSno(vy.ring(1.05, 'klibb', 'hall', d.rep[0], d.rep[1] + 0.05, d.rep[2]));
    vy.grepp.set('termos', () => ({ p: [this.remtag.x, this.remtag.y, this.remtag.z], r: 0.05, ut: 0.25 }));
    vy.grepp.set('sladrep', () => ({ p: [this.reptag.x, this.reptag.y, this.reptag.z], r: 0.07, ut: 0.25 }));
    // Ett gömt prov av den varma pälsen, så att materialet är klart från början.
    const prov = new THREE.Mesh(new THREE.BoxGeometry(), varmpalsen());
    prov.visible = false;
    prov.castShadow = prov.receiveShadow = true;
    vy.rot.add(prov);
  }
  private get q() { return (this.vy.v.egna as Fjallet).choklad; }
  /** Repets ände på marken: framför nosen på den som ställer sig där. */
  private repvila(): [number, number, number] {
    const { rep, pale } = this.q.d, x = pale[0] - rep[0], z = pale[2] - rep[2], l = Math.hypot(x, z);
    return [rep[0] + (x / l) * 0.8, rep[1] + 0.1, rep[2] + (z / l) * 0.8];
  }

  handelse(h: Handelse) {
    const { rok } = this.hundarna, runt = (n: number, r: number, fart: number, s: number, liv: number, varm = 0, upp = 0.8) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 1); rok.puff([h.x + Math.sin(v) * r, h.y, h.z + Math.cos(v) * r], [Math.sin(v) * fart, upp + slump(k, 2) * 0.6, Math.cos(v) * fart], s, liv, 0.6, 2.2, 0, varm); } };
    if (h.typ === 'fjall:varm') runt(14, 0.3, 1.6, 0.26, 0.9, 0.7), this.vy.puff(h.x, h.y + 0.3, h.z, '#ffb45a', 8, 1.5);
    if (h.typ === 'fjall:svalnat') runt(8, 0.3, 0.7, 0.22, 0.9);
    if (h.typ === 'fjall:tinar') runt(10, 0.4, 0.8, 0.3, 1, 0.25, 1.4), this.vy.puff(h.x, h.y + 0.2, h.z, '#bfe9ff', 12, 3);
    if (h.typ === 'fjall:fryser') runt(6, 0.4, 0.5, 0.18, 0.6), this.vy.puff(h.x, h.y + 0.3, h.z, '#dff5ff', 8, 2);
    if (h.typ === 'fjall:slappt') { runt(16, 0.9, 2, 0.32, 0.8); for (let k = 0; k < 9; k++) { const v = slump(k, 1) * 2 * P, l = 0.8 + slump(k, 2); this.klumpar.kasta([h.x + Math.sin(v) * 0.7, h.y, h.z + Math.cos(v) * 0.7], [h.x + Math.sin(v) * (0.7 + l), h.y - 0.4, h.z + Math.cos(v) * (0.7 + l)], 0.6, 0.5, 0.12, 0, true); } }
    if (h.typ === 'fjall:klarslade') runt(10, 0.8, 1.6, 0.26, 0.7);
  }

  /** Den lilla lånar den varma pälsen så länge den glöder. */
  private glod(hundar: readonly Hund[], t: number, dt: number) {
    const { q, vy } = this, i = vy.v.med('skall'), h = vy.v.hundar[i], hund = hundar[i], hur = q.varm > 0 ? q.glod : 0, o = new THREE.Matrix4();
    this.varme.value += (hur - this.varme.value) * Math.min(1, dt * 9);
    const w = this.varme.value;
    if (hund && (w > 0.02 || this.delar)) {
      if (!this.delar) {
        this.delar = [];
        const { g, ogon, gap } = hund.f;
        g.traverse((m) => { if ((m as THREE.Mesh).material === malat && m !== ogon && m !== gap) this.delar!.push(m as THREE.Mesh); });
      }
      for (const m of this.delar) m.material = w > 0.02 ? this.pals : malat;
      if (w <= 0.02) this.delar = null;
    }
    const s = Math.max(1e-4, w * (3.1 + Math.sin(t * 6) * 0.12));
    this.sken.setMatrixAt(0, o.makeScale(s, s, s).setPosition(h.x, h.y + 0.1, h.z + 0.1));
    // Ett svagt sken också över den fulla muggen.
    const m = Math.max(1e-4, q.mugg >= 1 ? 1.5 : 0);
    this.sken.setMatrixAt(1, o.makeScale(m, m, m).setPosition(q.d.mugg[0], q.d.mugg[1] + 0.5, q.d.mugg[2]));
    this.sken.instanceMatrix.needsUpdate = true;
    this.anga -= dt;
    if (this.anga > 0) return;
    this.anga = 0.09;
    const { rok } = this.hundarna, [mx, my, mz] = q.d.mugg, r = () => Math.random() - 0.5;
    if (w > 0.1) rok.puff([h.x + r() * 0.5, h.y + 0.35, h.z + r() * 0.6], [r() * 0.4 + h.vx * 0.2, 0.9, r() * 0.4 + h.vz * 0.2], 0.13, 0.8, 0.42 * w, 2.2, 0, 0.35);
    if (q.mugg > 0.4 && Math.random() < 0.6) rok.puff([mx + r() * 0.2, my + 0.45, mz + r() * 0.2], [r() * 0.15, 0.55, 0], 0.1, 1.2, 0.5, 2.4, 0, 0.25);
    q.d.is.forEach(([x, z, k], n) => { if (q.varm > 0 && q.is[n] < 0.98 && Math.hypot(h.x - x, h.z - z) < k + 1) rok.puff([x + r() * 0.7, q.d.rep[1] + 0.3, z + r() * 0.7], [r() * 0.3, 1.2, r() * 0.3], 0.2, 0.9, 0.55, 2.2); });
  }

  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { q, vy } = this, { d } = q, { film, v } = vy, nara = d.termos[2] > Narflock.bak - 3 && d.termos[2] < Narflock.fram + 6 && v.hundar.some((h) => h.z < -233.5), [tx, ty, tz] = d.termos, [mx, my, mz] = d.mugg, S = v.hundar[v.med('klibb')], L = v.hundar[v.med('skall')];
    for (const g of [this.termos, this.rem.g, this.sken]) g.visible = nara;
    this.rep.g.visible = nara && !(q.klar && (v.egna as Fjallet).slade.lage !== 'vantar');
    this.glod(hundar, t, dt);
    const o = new THREE.Matrix4(), Q = new THREE.Quaternion();
    this.is.borja();
    d.is.forEach(([x, z, r], k) => {
      const s = q.is[k];
      // Den blir lägre och bredare när den smälter, och är till slut bara en pöl.
      if (s > 0.02 || !q.klar) this.is.lagg(z, o.compose(new V3(x, d.rep[1] - 0.06, z), Q.setFromAxisAngle(new V3(0, 1, 0), k * 2.4), new V3(r * (1.62 - 0.12 * s), r * (0.12 + 1.45 * s), r * (1.62 - 0.12 * s))));
    });
    this.is.klar();
    if (!nara) return void (this.yta.visible = this.strale.g.visible = false);

    // Termosen: den som drar i remmen drar undan botten, så att pipen sänker sig över muggen.
    const a = -mjukt(q.tippad) * 1.86 + Math.sin(t * 1.5) * 0.02 * (1 - q.tippad), haller = q.drar('termos');
    this.termos.rotation.z = a;
    const ogla = new V3(tx + Math.cos(a) * -0.44 + Math.sin(a) * OGLA, ty + AXEL + Math.sin(a) * -0.44 - Math.cos(a) * OGLA, tz);
    this.remtag.lerp(haller ? vy.munnar[v.med('klibb')] : new V3(d.rem[0] + 0.8, d.rem[1] + 0.1, d.rem[2]), Math.min(1, dt * (haller ? 24 : 10)));
    this.rem.satt(Array.from({ length: 14 }, (_, k) => { const f = k / 13, p = new V3().lerpVectors(ogla, this.remtag, f); p.y = Math.max(ty + 0.06, p.y - (haller ? 0.05 : 0.5) * 4 * f * (1 - f)); return p; }), (k) => (k > 11 ? 0.075 : 0.045));
    // Chokladen rinner i en båge från pipen ner i muggen.
    const rinner = q.tippad >= 1 && q.mugg < 1, pip = new V3(tx - Math.sin(a) * PIP, ty + AXEL + Math.cos(a) * PIP, tz);
    // Den rinner ut ur pipen och ner i muggen, och det sista rinner efter.
    const R = this.rann;
    if (rinner) (R[0] = Math.min(1, R[0] + dt / 0.16)), (R[1] = 0);
    else if ((R[1] = Math.min(1, R[1] + dt / 0.16)) >= R[0]) R[0] = R[1] = 0;
    this.strale.g.visible = R[0] - R[1] > 0.02;
    if (this.strale.g.visible) this.strale.satt(Array.from({ length: 8 }, (_, k) => { const f = R[1] + ((R[0] - R[1]) * k) / 7; return new V3(pip.x + (mx - pip.x) * f, pip.y + (my + 0.12 - pip.y) * f * f, tz + (mz - tz) * f); }), (k) => 0.05 - k * 0.002 + Math.sin(t * 30 + k) * 0.004);
    this.yta.visible = q.mugg > 0.03;
    this.yta.position.set(mx, my + 0.12 + 0.24 * q.mugg, mz);

    // Repet: från slädens nos, runt pålen och ut till den som ska dra. När släden glider blir det slakt.
    const slade = (v.egna as Fjallet).slade, drar = q.drar('sladrep'), [px, py, pz] = d.pale, nos = new V3(slade.x + 0.3, py + 0.34, slade.z - 1.5), spant = drar && !q.loss;
    this.reptag.lerp(drar ? vy.munnar[v.med('klibb')] : new V3(...this.repvila()), Math.min(1, dt * (drar ? 24 : 10)));
    const till = this.reptag, bana: THREE.Vector3[] = [], runt = 0.2, a0 = Math.atan2(nos.x - px, nos.z - pz), a1 = Math.atan2(till.x - px, till.z - pz);
    const hang = (p: THREE.Vector3, b: THREE.Vector3, n: number, slak: number) => { for (let k = 0; k < n; k++) { const f = k / n, m = new V3().lerpVectors(p, b, f); m.y = Math.max(py + 0.06, m.y - slak * 4 * f * (1 - f)); bana.push(m); } };
    // Runt utsidan av pålen, på sidan bort från släden.
    const start = a0 - 1.45, slut = a1 + 1.45 - 2 * P, varv = (f: number) => { const w = start + (slut - start) * f; return new V3(px + Math.sin(w) * runt, py + 0.36, pz + Math.cos(w) * runt); }, darr = spant ? Math.sin(t * 44) * 0.012 : 0;
    hang(nos, varv(0), 11, spant ? 0 : 0.2 + 0.2 * q.loss);
    for (let k = 0; k < 8; k++) bana.push(varv(k / 7));
    hang(varv(1), till, 10, spant ? 0 : 0.2);
    bana.push(till.clone());
    this.rep.satt(bana.map((p, k) => (k ? p.setY(p.y + darr * (k % 2 ? 1 : -1)) : p)), (k) => (k > 27 ? 0.11 : R_REP * 0.85));

    const gora = !film && !q.klar && v.hundar.every((h) => h.z < d.termos[2] + 4.5) && !q.loss;
    const vid = (h: typeof S, x: number, z: number) => Math.hypot(h.x - x, h.z - z) < 1.6;
    this.dra.rita(t, dt, { visa: gora && q.mugg < 1 && !q.varm, nara: vid(S, d.rem[0], d.rem[2]), haller });
    this.drick.rita(t, dt, { visa: gora && q.mugg >= 1, nara: vid(L, mx, mz) });
    this.slapa.rita(t, dt, { visa: gora && (q.varm > 0 || q.mjuk || drar), nara: vid(S, d.rep[0], d.rep[2]), haller: drar });
    // Pilen visar den lilla vilken klump som är hårdast just nu.
    const n = q.is.reduce((b, s, k) => (s >= 0.3 && (b < 0 || s > q.is[b] + 0.25) ? k : b), -1), [ix, iz] = d.is[Math.max(0, n)];
    this.pil.g.position.set(ix, d.rep[1] + 1.9, iz);
    this.pil.rita(t, dt, gora && q.varm > 0 && n >= 0);
  }
}
