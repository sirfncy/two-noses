import * as THREE from 'three';
import { INST } from '../installningar';
import { type Blankis, type Rumlage } from '../regler/blankisen';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { SNO } from './fjallfarg';
import { bagskymd } from './fjallsikt';
import { driva, klump, svarva } from './fjallvaxt';
import { farga, ihop, pa, piller, ring, ror, slump } from './former';
import { flackis } from './isflackvy';
import { kristallerna } from './iskristall';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { isen, isform, kedja } from './repvy';
import { OVAN, tappform } from './stoppvy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, N = INST.fjall.blank, R = N.ruta, BLA = '#2b7df2', ROD = '#cf5642', GRADDE = '#f3e5cd', TRA = '#b97f52', MORK = '#6e4531';
/** Hur lång en istapp är och hur högt upp roten sitter. Den stora ska kunna glida under. */
const TAPP = 1.9, ROT = 3.45;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));

/** Isen i ett rum. Frosten ligger längs kanten och svagt mellan rutorna, så att det går att räkna ut var man stannar. */
function isgolv({ b, d }: Rumlage, y: number): G {
  // Fyra bitar per ruta, tätast vid linjerna.
  const dela = (n: number) => [-0.12, ...Array.from({ length: n }, (_, i) => [i, i + 0.13, i + 0.5, i + 0.87]).flat(), n, n + 0.12], X = dela(b.w), Z = dela(b.h), Pn: number[] = [], K: number[] = [], I: number[] = [];
  Z.forEach((r, j) => X.forEach((c, i) => {
    const kant = Math.min(c, b.w - c, r, b.h - r) * R, linje = Math.min(Math.abs(c - Math.round(c)), Math.abs(r - Math.round(r))) * R;
    Pn.push((c - b.w / 2) * R, y + 0.03, d.z - r * R);
    K.push(kant < 0.02 ? kant * 0.6 : 0.34 + Math.min(0.9, linje * 1.1));
    if (i && j) { const a = j * X.length + i; I.push(a - X.length - 1, a - X.length, a - 1, a - X.length, a, a - 1); }
  }));
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Pn, 3)).setAttribute('kant', new THREE.Float32BufferAttribute(K, 1)).setIndex(I);
  g.computeVertexNormals();
  return g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(Pn.length).fill(1), 3));
}
/** En sten på den blanka isen: blå och violett berg i lager, med en mössa av snö som har runnit ner olika långt. */
function stenform(nr: number): G {
  const varm = slump(nr, 31), grund = bland('#5b6fb8', '#7a68b0', varm), ljus = bland('#8fb4ea', '#a99ee6', varm), hex = (c: THREE.Color) => `#${c.getHexString()}`, [a, b] = [hex(grund), hex(ljus)];
  return farga(klump(1.02, 0.92, 0.98, nr, true), (x, y, z) => {
    const v = Math.atan2(z, x), kant = 0.3 + Math.sin(v * 3 + nr) * 0.07 + Math.sin(v * 7 + nr * 2) * 0.045, t = y / 0.92, lager = 0.5 + 0.5 * Math.sin((y + Math.sin(v * 2 + nr) * 0.08) * 17);
    return t > kant ? bland(SNO.mellan, '#ffffff', (t - kant) * 6) : bland('#3d4a92', a, (t + 0.55) * 1.5).lerp(new THREE.Color(b), lager * 0.45 * klam(t + 0.75));
  });
}
/** Curlingstenen: rund och tung, med ett rött handtag. Origo är på isen. */
const curlingform = (): G => ihop([
  svarva([[0.001, 0.02], [0.4, 0.02], [0.68, 0.12], [0.76, 0.26], [0.76, 0.36], [0.68, 0.5], [0.4, 0.58], [0.001, 0.6]], (_x, y) => (Math.abs(y - 0.31) < 0.075 ? '#eef4fb' : bland('#4f4a5c', '#9d95a3', y * 1.6)), 30),
  pa(farga(new THREE.CylinderGeometry(0.34, 0.36, 0.06, 24), ROD), 0, 0.6, 0),
  ror([[0, 0.6, 0.2], [0, 0.82, 0.2], [0, 0.86, 0.02], [0, 0.84, -0.3]], 0.075, ROD, 16, 10),
].map(kall));
/** Det låga valvet: fyra ben av is som möts högst upp. Den lilla får plats under, åt alla håll. */
function valvform(x: number, y: number, z: number): G {
  const b = R / 2 - 0.22, ben = (sx: number, sz: number): [number, number, number, number][] => [[x + sx * b, y - 0.3, z + sz * b, 0.3], [x + sx * b * 0.94, y + 0.62, z + sz * b * 0.94, 0.25], [x + sx * b * 0.55, y + 1.14, z + sz * b * 0.55, 0.23], [x, y + 1.32, z, 0.25]];
  return isform([[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([a, c]) => kedja(ben(a, c), 0.22)), [[x - b - 0.6, y - 0.4, z - b - 0.6], [x + b + 0.6, y + 1.8, z + b + 0.6]], 0.115);
}

/** Den blanka isen för två: rummen, stenarna, istapparna, curlingstenen och pilen som växer fram när det tar stopp. */
export class Blankisvy {
  private tappar: { g: THREE.Group; ring: ReturnType<Varldsvy['ring']>; rum: number; nr: number }[] = [];
  private curling: Narflock;
  private pilar = { skall: new Visare('skall'), klibb: new Visare('klibb') };
  private knapp = new Handlingsknapp('skall', 0.8, 40);
  private dags = [0, 0];
  constructor(private vy: Varldsvy, pensel: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const { q } = this, { y } = q.plan;
    q.rum.forEach((rum, k) => {
      const { b, d } = rum, mitt = (d.z + b.slut) / 2, golv = new THREE.Mesh(isgolv(rum, y), flackis);
      golv.receiveShadow = true;
      golv.renderOrder = -1;
      vy.rot.add(golv);
      vy.bitar.push({ g: golv, z: mitt, d: d.z - b.slut + 1 });
      const plats = (n: number): [number, number] => [b.x(n % b.w), b.z(Math.floor(n / b.w))];
      b.stenar.forEach((n) => { const [x, z] = plats(n), nr = n + k * 50; pensel.lagg(z, pa(stenform(nr), x, y + 0.36, z, [0, n, 0]), pa(driva(1.2, 0.2, 1.1, nr + 5), x + 0.06, y, z + 0.1), pa(klump(0.3, 0.24, 0.28, nr + 9, true), x + (n % 2 ? 0.86 : -0.86), y + 0.06, z + 0.66)); });
      // Isen som inte går att flytta på: armarna som istapparna hänger i, och valvet.
      const is = [...b.valv.map((n) => { const [x, z] = plats(n); return valvform(x, y, z); }), ...rum.tappar.map(({ x, z }) => {
        const s = Math.sign(x), rot = y + ROT;
        const arm: [number, number, number, number][] = [[s * 11, y + 0.7, z - 0.7, 0.85], [s * 10.2, y + 2.3, z - 0.5, 0.66], [s * 9.3, rot + 0.2, z - 0.2, 0.5], [s * 8.2, rot + 0.52, z, 0.4], [x, rot + 0.24, z, 0.34]];
        vy.skymmare.push(...bagskymd(arm));
        return isform(kedja(arm, 0.42), [[Math.min(s * 12.2, x - 0.6), y - 0.2, z - 1.8], [Math.max(s * 12.2, x + 0.6), rot + 1.3, z + 0.9]], 0.15);
      })];
      if (is.length) {
        vy.lagg(isen(ihop(is), 0.045), 0, 0, 0);
        Object.assign(vy.bitar.at(-1)!, { z: mitt, d: d.z - b.slut + 2 });
      }
      b.valv.forEach((n) => { const [x, z] = plats(n); pensel.lagg(z, pa(kall(ring(0.27, 0.055, BLA)), x, y + 1.3, z, [P / 2, 0, 0]), pa(driva(0.36, 0.16, 0.36, n), x, y + 1.5, z)); });
      rum.tappar.forEach((t, nr) => { const g = isen(tappform(TAPP), 0.045); vy.rot.add(g); this.tappar.push({ g, ring: paSno(vy.ring(1.02, 'skall', 'klick', t.x, y + 0.06, t.z)), rum: k, nr }); });
      // Två vimplar visar var man kommer ut.
      const ut = b.x(d.ut);
      for (const s of [-1, 1]) {
        const x = ut + s * 1.42, z = b.slut - 0.3, f = new THREE.Shape([[0, 0], [0.62, -0.2], [0, -0.42]].map(([a, c]) => new THREE.Vector2(a * s, c)));
        pensel.lagg(z, pa(kall(piller(0.06, 2.2, (_x, h) => bland(MORK, TRA, 0.6 + h * 0.2))), x, y + 1.1, z), pa(kall(farga(new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: false }), s < 0 ? ROD : GRADDE)), x, y + 2.12, z), pa(driva(0.4, 0.3, 0.36, k * 3 + s), x, y + 0.98, z));
      }
      // Spåret som curlingstenen har nött, med en vall av snö i var ände.
      if (rum.curling) for (const s of [-1, 1]) pensel.lagg(rum.curling.z, pa(driva(0.7, 0.62, 1.15, 40 + s), s * (b.w * R * 0.5 + 0.35), y, rum.curling.z));
    });
    kristallerna(vy, pensel);
    this.curling = new Narflock(vy, [{ g: curlingform(), kant: 0.04 }], q.rum.length);
    vy.rot.add(this.pilar.skall.g, this.pilar.klibb.g, this.knapp.g);
  }
  private get q(): Blankis { return (this.vy.v.egna as Fjallet).blank; }

  handelse(h: Handelse) {
    const runt = (n: number, r: number, fart: number, s: number, upp = 0.1) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 1); this.rok.puff([h.x + Math.sin(v) * r, h.y + upp, h.z + Math.cos(v) * r], [Math.sin(v) * fart, 0.4 + slump(k, 2) * 0.7, Math.cos(v) * fart], s * (0.8 + slump(k, 3) * 0.5), 0.7, 0.55, 2.2, 1.4); } };
    const flisor = (n: number, langt: number, hojd: number) => { for (let k = 0; k < n; k++) { const v = slump(k, 5) * 2 * P, l = langt * (0.45 + slump(k, 6) * 0.75); this.klumpar.kasta([h.x + Math.sin(v) * 0.2, h.y + 0.15, h.z + Math.cos(v) * 0.2], [h.x + Math.sin(v) * l, h.y - 0.05, h.z + Math.cos(v) * l], hojd, 0.6, 0.07 + slump(k, 7) * 0.08); } };
    if (h.typ === 'fjall:tarstopp') runt(6, 0.4, 1.3, 0.2);
    if (h.typ === 'fjall:motvannen') runt(8, 0.4, 1.5, 0.22), this.vy.puff(h.x, h.y + 0.6, h.z, '#ffffff', 6, 2.4);
    if (h.typ === 'fjall:tappenstar') runt(12, 0.3, 2.3, 0.3), flisor(12, 1.5, 0.9), this.vy.puff(h.x, h.y + 0.3, h.z, '#dff5ff', 14, 4);
    if (h.typ === 'fjall:tappenfaller') flisor(5, 0.8, 0.3);
    if (h.typ === 'fjall:stenknuff') runt(10, 0.4, 2, 0.28), this.vy.puff(h.x, h.y + 0.3, h.z, '#ffffff', 10, 3);
    if (h.typ === 'fjall:stensnur') runt(5, 0.5, 0.9, 0.2);
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { v, film } = vy, { y } = q.plan, k = q.nasta(), [e, s] = [v.med('skall'), v.med('klibb')], liten = v.hundar[e];
    for (const { g, ring: r, rum, nr } of this.tappar) {
      const p = q.rum[rum].tappar[nr], syns = p.z < Narflock.fram + 4 && p.z > Narflock.bak, vid = Math.hypot(liten.x - p.x, liten.z - p.z) < INST.forma.radie, hang = y + ROT - OVAN * TAPP;
      g.visible = syns;
      r.rita(t, dt, { visa: syns && !film && rum === k && !p.faller && liten.z < q.rum[rum].d.z + 1, nara: vid });
      if (!syns) continue;
      const lutar = Math.sin(t * 52) * p.skakar * p.skakar * 0.06 * (1 - p.ner) + (vid && !p.faller ? Math.sin(t * 6.3) * 0.02 : 0), upp = OVAN * TAPP * (1 - p.ner);
      g.position.set(p.x + Math.sin(lutar) * upp, hang + (y - hang) * p.ner * p.ner, p.z);
      g.rotation.z = lutar;
    }
    this.curling.borja();
    for (const { curling: c } of q.rum) if (c) this.curling.lagg(c.z, new THREE.Matrix4().makeRotationY(c.vrid).setPosition(c.x, y + 0.03, c.z));
    this.curling.klar();
    // Snöröken efter den som glider.
    v.hundar.forEach((h, i) => {
      const p = q.pa[i];
      if (!p || p.hall < 0 || (this.dags[i] -= dt) > 0) return;
      this.dags[i] = 0.05;
      const bak = v.typer[i].kropp.radie * 1.3, f = Math.hypot(h.vx, h.vz) || 1, n = Math.sin(h.x * 91 + h.z * 57);
      this.rok.puff([h.x - (h.vx / f) * bak - (h.vz / f) * n * bak * 0.6, h.y + 0.05, h.z - (h.vz / f) * bak + (h.vx / f) * n * bak * 0.6], [h.vx * 0.12, 0.45 + Math.abs(n) * 0.4, h.vz * 0.12], 0.08 + Math.abs(n) * 0.05, 0.45, 0.5, 2, 1.6);
    });
    // Pilen: vems tur det är och åt vilket håll.
    const led = film ? null : q.ledtrad(), HALL = [0, P, -P / 2, P / 2];
    ([['skall', e], ['klibb', s]] as const).forEach(([vem, i]) => {
      const drag = led?.drag.hund === i && led.drag.typ !== 'skall' ? led.drag : null, h = v.hundar[i];
      if (drag) {
        const { b, d } = q.rum[led!.rum], [dx, dz] = [[0, -1], [0, 1], [1, 0], [-1, 0]][drag.hall];
        const p: P3 = drag.typ === 'in' ? [b.x(drag.kol), y + 1, d.z - 0.4] : drag.typ === 'ater' ? [b.x(d.ut), y + 1, b.slut + 0.6] : [h.x + dx * 1.7, y + 0.9, h.z + dz * 1.7];
        this.pilar[vem].g.position.set(...p);
      }
      this.pilar[vem].rita(t, dt, !!drag, drag ? HALL[drag.hall] : undefined);
    });
    this.knapp.g.position.set(liten.x, liten.y + 1.75, liten.z);
    this.knapp.rita(t, dt, led?.drag.typ === 'skall');
  }
}
