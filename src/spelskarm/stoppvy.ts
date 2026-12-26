import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import type { IsbitLage } from '../regler/isblock';
import type { HogLage, TappLage } from '../regler/isstopp';
import type { Handelse } from '../regler/varld';
import { HOJD, STUBBEN } from '../varldar/norrskensfjallet';
import type { Kallpensel } from './fjall';
import { IS, klumpfarg, SNO } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { driva, svarva } from './fjallvaxt';
import { farga, ihop, pa, slump } from './former';
import { klotfalt, mala, nat, type P3 } from './mjuk';
import { Visare } from './pilar';
import { isen, isform, kedja } from './repvy';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, T = INST.fjall.isstopp.tapp, V3 = THREE.Vector3;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Där drevet blåser in: vid vilket block, var det börjar, hur brett det är och hur långt åt sidorna. */
const DREVEN = [{ id: 'kroken', z: -121.2, b: 3, sida: 0 }, { id: 'stora', z: -182.4, b: 2.4, sida: 3.7 }];
/** Så stor del av tappen som är ovanför isen när den står. Resten har huggit sig ner. */
export const OVAN = 0.92;
/** Tappen: tjock vid roten och med valkar, som en riktig istapp. Origo är i isen där den hugger fast. */
export function tappform(l: number): G {
  const n = 26, ljus = new THREE.Color(IS.ljus), mork = new THREE.Color(IS.mellan), p = Array.from({ length: n + 1 }, (_, i): [number, number] => { const u = i / n; return [Math.max(0.002, 0.44 * u ** 0.74 * (1 + 0.075 * Math.sin(u * 25 + 1))), (u - 1 + OVAN) * l]; });
  return farga(svarva([...p, [0.3, OVAN * l + 0.05], [0.001, OVAN * l + 0.07]], IS.ljus, 16), (x, y, z) => mork.clone().lerp(ljus, klam(0.25 + (y / l) * 0.6 + Math.sin(y * 23 + 1) * 0.16 - x * 0.5 + z * 0.3)));
}
/** En hög med lös snö: några mjuka klumpar som har blåst ihop, vita och runda så att de inte ser ut som stenar. En enhet bred och hög. */
export function snohog(): G {
  const g = nat(klotfalt([[[0, 0.12, 0], [0.04, 0.5, -0.02], 0.62, 0.36, 0.2], [[-0.5, 0.02, 0.26], [-0.46, 0.16, 0.24], 0.36, 0.28, 0.16], [[0.5, 0.04, 0.2], [0.44, 0.24, 0.14], 0.36, 0.28, 0.16], [[0.1, 0, 0.55], [0.08, 0.1, 0.5], 0.34, 0.24, 0.16], [[-0.2, 0.04, -0.5], [-0.2, 0.26, -0.42], 0.36, 0.26, 0.16], [[0.42, 0, -0.42], [0.4, 0.1, -0.4], 0.32, 0.24, 0.16]]), [[-1.05, -0.24, -1.05], [1.05, 1.05, 1.05]], 0.1), skugga = new THREE.Color(SNO.mellan), ljus = new THREE.Color('#ffffff');
  return mala(g, (_x, y) => `#${skugga.clone().lerp(ljus, klam(0.35 + y * 1.5)).getHexString()}`);
}

/** Det som är i vägen för isblocken: istappen som den lilla skäller ner, snöhögarna som den sprätter undan och stubben av is i hörnet. */
export class Stoppvy {
  private f: Fjallet;
  private tapp;
  private hogar: Narflock;
  /** Hur hög varje hög är i bild. */
  private hoghojd = new WeakMap<HogLage, number>();
  private pil = new Visare('skall');
  private drev = 0;
  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    this.f = vy.v.egna as Fjallet;
    const { isen: is } = this.f, nr = is.tappar.findIndex(Boolean), q = is.tappar[nr]!, { x, z, rot, l, ring: [rx, rz], y } = q.d, g = isen(tappform(l), 0.045);
    // Kroken växer upp ur kanten på väggen bakom och böjer sig ut över rännan, som en våg som frös till is. Stubben i hörnet är av samma is.
    const krok = isform(kedja([[3.7, rot - 1.3, z - 1.75, 0.62], [3.25, rot - 0.35, z - 1.6, 0.52], [2.7, rot + 0.3, z - 1.1, 0.42], [2, rot + 0.52, z - 0.5, 0.36], [x, rot + 0.24, z, 0.33]], 0.42), [[0.7, rot - 2.1, z - 2.6], [4.6, rot + 1.2, z + 0.6]], 0.13);
    const { x: sx, y: sy, z: sz, h: sh } = STUBBEN, stubbe = isform(kedja([[sx, sy - 0.3, sz, 0.72], [sx, sy + sh * 0.45, sz + 0.02, 0.6], [sx - 0.08, sy + sh * 0.72, sz, 0.4]], 0.35), [[sx - 1.1, sy - 0.5, sz - 1.1], [sx + 1.1, sy + sh + 0.5, sz + 1.1]], 0.13);
    vy.lagg(isen(ihop([krok, stubbe]), 0.05), 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: (z + sz) / 2, d: 9 });
    vy.rot.add(g, this.pil.g);
    this.tapp = { q, block: is.block[nr], g, ring: paSno(vy.ring(1.05, 'skall', 'klick', rx, y + 0.05, rz)), nara: 0 };
    this.hogar = new Narflock(vy, [{ g: snohog(), kant: 0.035, material: klumpfarg }], is.hogar.reduce((n, h) => n + h.length, 0));
    kall.lagg(sz, pa(driva(1.05, 0.2, 0.9, 78), sx - 0.15, sy, sz + 0.1));
  }

  handelse(h: Handelse) {
    const { rok, klumpar, vy } = this;
    const runt = (n: number, r: number, fart: number, s: number, liv: number, upp = 0.1, a = 0.7) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 1); rok.puff([h.x + Math.sin(v) * r, h.y + upp, h.z + Math.cos(v) * r], [Math.sin(v) * fart, 0.4 + slump(k, 2) * 0.7, Math.cos(v) * fart], s * (0.8 + slump(k, 3) * 0.5), liv, a, 2.1); } };
    const kasta = (n: number, langt: number, hojd: number, s: number, is: boolean, sida = 1, fran = 0.2) => { for (let k = 0; k < n; k++) { const v = slump(k, 5) * 2 * P, l = langt * (0.45 + slump(k, 6) * 0.75); klumpar.kasta([h.x + Math.sin(v) * fran, h.y + 0.15, h.z + Math.cos(v) * fran], [h.x + Math.sin(v) * l * sida, h.y - 0.25, h.z + Math.cos(v) * l], hojd * (0.5 + slump(k, 7)), 0.45 + slump(k, 8) * 0.3, s * (0.6 + slump(k, 9) * 0.8), 0, is, undefined, is); } };
    if (h.typ === 'fjall:tappen') runt(7, 0.25, 0.7, 0.2, 0.7, 0.05), kasta(4, 0.7, 0.2, 0.07, false);
    if (h.typ === 'fjall:tappstar') runt(12, 0.3, 2.3, 0.3, 0.7), kasta(12, 1.5, 0.9, 0.11, true), vy.puff(h.x, h.y + 0.3, h.z, '#dff5ff', 14, 4);
    if (h.typ === 'fjall:tappslag') runt(9, 0.4, 2, 0.28, 0.7), kasta(7, 1.6, 1, 0.1, true), vy.puff(h.x, h.y + 0.3, h.z, '#8dffcf', 12, 4);
    if (h.typ === 'fjall:tappkross') runt(10, 0.3, 2, 0.3, 0.8), kasta(17, 2.2, 0.8, 0.17, true, 1, 0.5), vy.puff(h.x, h.y + 0.2, h.z, '#dff5ff', 12, 4);
    if (h.typ === 'fjall:tappklar') vy.puff(h.x, h.y - 0.9, h.z + 0.3, '#dff5ff', 9, 2);
    if (h.typ === 'fjall:hogen') runt(12, 0.35, 2.6, 0.34, 0.8), kasta(15, 2.1, 0.9, 0.17, false, 1.25, 0.35);
    if (h.typ === 'fjall:trampar') runt(7, 0.5, 1.1, 0.24, 0.6), kasta(4, 0.9, 0.3, 0.09, false, 1, 0.4);
    if (h.typ === 'fjall:plums') runt(12, 0.6, 1.6, 0.36, 0.9), kasta(9, 1.4, 0.8, 0.13, false, 1, 0.5);
    if (h.typ === 'fjall:horn') runt(12, 0.4, 1.9, 0.3, 0.8, -0.2), kasta(6, 1.3, 0.8, 0.1, true), vy.puff(h.x, h.y + 0.3, h.z, '#ffffff', 10, 4);
    if (h.typ === 'fjall:hoppsan') runt(6, 0.2, 1.4, 0.2, 0.5);
  }

  /** Höll någon på att bli träffad skakar den bara. Annars faller den, står, välter, går i bitar och växer ut igen. */
  private ritaTappen(q: TappLage, block: IsbitLage, t: number, dt: number) {
    const { vy } = this, { x, y, z, rot, l } = q.d, { g, ring } = this.tapp, liten = vy.v.hundar[vy.v.med('skall')], hangande = rot - OVAN * l, syns = z < Narflock.fram + 4 && z > Narflock.bak;
    const vid = Math.hypot(liten.x - q.d.ring[0], liten.z - q.d.ring[1]) < 1.7 && Math.abs(liten.y - y) < 1.4;
    ring.rita(t, dt, { visa: syns && !vy.film && !block.klar && q.lage === 'hanger' && liten.z < -92 && liten.y < y + 1.4, nara: vid });
    this.tapp.nara += ((vid && q.lage === 'hanger' ? 1 : 0) - this.tapp.nara) * Math.min(1, dt * 5);
    g.visible = syns;
    if (!syns) return;
    const dar = Math.sin(t * 52) * q.skak * q.skak;
    let hojd = y, lutar = 0, s = 1;
    if (q.lage === 'hanger') (hojd = hangande), (lutar = dar * 0.05 + Math.sin(t * 6.3) * 0.022 * this.tapp.nara);
    else if (q.lage === 'faller') hojd = hangande + (y - hangande) * klam(q.tid / T.faller) ** 2;
    else if (q.lage === 'vaxer') (s = 0.08 + 0.92 * klam(q.tid / T.vaxer) ** 0.8), (hojd = rot - OVAN * l * s);
    // Den vickar mer och mer innan den välter, så att det syns att tiden håller på att gå ut.
    else if (q.lage === 'valter') lutar = -0.1 - 1.35 * klam(q.tid / T.valter) ** 2;
    else lutar = dar * 0.06 + (q.lage === 'star' ? Math.sin(t * 13) * 0.075 * klam(1 - q.kvar / 1.1) : 0);
    // Hängande svänger den från roten, och stående från spetsen.
    const upp = q.lage === 'hanger' ? OVAN * l : 0;
    g.position.set(x + Math.sin(lutar) * upp, hojd + upp * (1 - Math.cos(lutar)), z);
    g.rotation.z = lutar;
    g.scale.setScalar(s);
  }

  private ritaHogarna(t: number, dt: number) {
    const { vy } = this, { isen: is } = this.f, liten = vy.v.hundar[vy.v.med('skall')], o = new THREE.Matrix4(), q = new THREE.Quaternion(), upp = new V3(0, 1, 0);
    let nasta: HogLage | null = null, narmast = 0;
    this.hogar.borja();
    is.hogar.forEach((hogar, n) => {
      // Åt vilket håll blocket ska härnäst: tvärs över isen eller in mot väggen.
      const b = is.block[n], tvars = Math.abs(b.x - b.d.mal.x) > 0.3 ? Math.sign(b.d.mal.x - b.x) : 0, langt = (h: HogLage) => (tvars ? (h.d.x - b.x) * tvars : b.z - h.d.z);
      hogar.forEach((h, k) => {
        // Den som blir bortgrävd rasar ihop, den försvinner inte i ett enda steg.
        const { x, z, r } = h.d, f = Math.max(h.f, (this.hoghojd.get(h) ?? 0) - dt / 0.16), s = r * (0.5 + 0.5 * Math.min(1, f * 1.6)) * (1.32 - 0.14 * f);
        this.hoghojd.set(h, f);
        if (f > 0.03) this.hogar.lagg(z, o.compose(new V3(x, h.y, z), q.setFromAxisAngle(upp, k * 2.1 + 0.4), new V3(s * (1 + h.skak * 0.12), 0.78 * f * (1 - 0.22 * Math.sin(h.skak * 9) * h.skak), s * (1 + h.skak * 0.12))));
        const mot = b.klar || b.ror || !h.stoppar || (tvars ? Math.abs(z - b.z) > 1.5 : Math.abs(x - b.x) > 1.5) ? 0 : langt(h);
        if (mot > 0.3 && (!nasta || mot < narmast)) (nasta = h), (narmast = mot);
      });
    });
    this.hogar.klar();
    // Pilen visar den lilla vilken hög som är i vägen just nu.
    const h = nasta as HogLage | null, visa = !!h && !vy.film && Math.abs(liten.y - h.y) < 1.4 && liten.z > h.d.z - 6 && Math.hypot(liten.x - h.d.x, liten.z - h.d.z) > 1.2;
    if (h) this.pil.g.position.set(h.d.x, h.y + 1.55, h.d.z);
    this.pil.rita(t, dt, visa);
    // Drevet blåser över isen mot hundarna och lägger dit ny snö i rännan.
    this.drev -= dt;
    if (this.drev > 0) return;
    this.drev = 0.05;
    const rum = DREVEN.find((q) => !is.hitta(q.id).klar && vy.v.hundar.some((d) => d.z < q.z + 15 && d.z > q.z - 2 && Math.abs(d.y - HOJD.R2) < 1.6));
    if (!rum) return;
    const k = Math.floor(t * 40), a: P3 = [(slump(k, 1) - 0.5) * rum.b + (rum.sida ? (k % 2 ? 1 : -1) * rum.sida : 0), HOJD.R2 + 0.1 + slump(k, 2) * 0.12, rum.z + slump(k, 3) * 2];
    this.rok.puff(a, [(slump(k, 4) - 0.5) * 0.7, 0.06, 4.6 + slump(k, 5) * 2.4], 0.2 + slump(k, 6) * 0.16, 1.2 + slump(k, 7) * 0.7, 0.62, 1.9);
  }

  rita(t: number, dt: number) {
    this.ritaTappen(this.tapp.q, this.tapp.block, t, dt);
    this.ritaHogarna(t, dt);
  }
}
