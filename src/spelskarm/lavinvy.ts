import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import type { Lavinhinder } from '../regler/lavinen';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { IS, SNO } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { driva, istapp, klump } from './fjallvaxt';
import { flackis } from './isflackvy';
import { bullform } from './lavinen';
import { farga, ihop, lada, ogat, pa, piller, ror, slump } from './former';
import type { P3 } from './mjuk';
import { VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, N = INST.fjall.lavin;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const TRA = '#a8714c', MORK = '#6e4531', BLA = VEMFARG.skall, GUL = VEMFARG.klibb;
/** Så långt ut åt sidorna hindren når, och var vimplarna och stolparna står. */
const HALV = 5.2, STOLPE = 5.75;
/** Lavinens rader av bullar: hur många och hur breda. */
const RADER = 5, BREDD = 17;

const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
const tra = (_x: number, y: number) => bland(MORK, TRA, 0.5 + y * 0.3);
/** En stock med randig bark och färgade band. */
const stocken = (l: number, r: number, band: [number, string][] = []): G => {
  const g = new THREE.CylinderGeometry(r, r * 1.04, l, 12, 34).rotateZ(P / 2);
  return farga(g, (x, y, z) => { const b = band.find(([bx]) => Math.abs(x - bx) < 0.24); return b ? b[1] : Math.abs(x) > l / 2 - 0.02 ? '#e6bf8d' : bland(MORK, TRA, 0.45 + (y / r) * 0.35 + Math.sin(x * 9 + z * 30) * 0.12); });
};
/** Bommen: en stock som vrids runt sin ena ände, med en tung sten som motvikt och Echos blå band. Den börjar i vridpunkten och pekar åt höger. */
const bomform = (l: number) => ihop([pa(stocken(l + 1.5, 0.13, [-l * 0.27, 0.4, l * 0.27, l * 0.44].map((x) => [x - 0.4, BLA])), l / 2 - 0.75, 0, 0), pa(klump(0.42, 0.42, 0.4, 5), -1.35, -0.05, 0)].map(kall));
/** Snön som tynger ner bommen. */
const bomsno = (l: number) => ihop([0.14, 0.33, 0.52, 0.71, 0.9].map((f, i) => kall(pa(driva(0.72 + slump(i, 3) * 0.25, 0.34 + slump(i, 4) * 0.16, 0.34, i + 60), l * f, 0.05, 0))));
/** Ett blad i porten: en grind av grova brädor som isen har frusit fast över. Den hänger i x = 0 och går åt höger. */
function grindblad(l: number, farg: string): G {
  const s: G[] = [];
  for (let k = 0; k < 4; k++) s.push(pa(lada(l, 0.3, 0.12, (x, _y, z) => bland(MORK, TRA, 0.5 + Math.sin(x * 5 + k * 2 + z * 8) * 0.2)), l / 2, 0.35 + k * 0.46, 0));
  for (const x of [0.2, l * 0.5, l - 0.2]) s.push(pa(lada(0.24, 1.95, 0.16, TRA), x, 1, 0.08));
  // Ett brett band i hundens färg på båda sidor.
  s.push(pa(lada(l - 0.5, 0.34, 0.06, farg), l / 2, 1.27, 0.16), pa(lada(l - 0.5, 0.34, 0.06, farg), l / 2, 1.27, -0.11));
  for (let k = 0; k < 5; k++) s.push(pa(klump(0.3 + slump(k, 1) * 0.22, 0.24 + slump(k, 2) * 0.2, 0.24, k + 9, true), 0.5 + (k / 4) * (l - 1), 0.25 + slump(k, 3) * 1.3, -0.12));
  for (let k = 0; k < 8; k++) s.push(pa(istapp(0.3 + slump(k, 4) * 0.35, 0.07, k), 0.35 + (k / 7) * (l - 0.7), 1.72, -0.12));
  return ihop(s.map(kall));
}
/** En vimpel på en käpp i hundens färg: här kommer något för dig. */
function vimpel(farg: string, sida: number): G[] {
  const d = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.95, -0.26), new THREE.Vector2(0, -0.56)]);
  return [pa(piller(0.05, 2.1, tra), 0, 1.02, 0), pa(farga(new THREE.ExtrudeGeometry(d, { depth: 0.04, bevelEnabled: false }), (x) => bland(farg, '#ffffff', x * 0.12)), 0, 2.02, -0.02, [0, sida < 0 ? P : 0, 0]), pa(driva(0.4, 0.2, 0.36, 7), 0, 0, 0)];
}
/** Muren som stoppar lavinen: staplad sten mellan grova stockar, med snö på krönet. */
function mur(sida: number): { g: G; x: number }[] {
  const s: { g: G; x: number }[] = [];
  for (let rad = 0; rad < 4; rad++) for (let k = 0; k < 8; k++) {
    const x = 6.4 + k * 1.35 + (rad % 2) * 0.6, n = rad * 8 + k + (sida < 0 ? 50 : 0);
    s.push({ x: x * sida, g: pa(klump(0.86, 0.62, 0.7, n), x * sida, 0.35 + rad * 0.86, (slump(n, 1) - 0.5) * 0.3, [0, slump(n, 2) * 6, 0]) });
  }
  for (let k = 0; k < 4; k++) s.push({ x: (6 + k * 3.2) * sida, g: pa(piller(0.26, 3.9, (_x, y) => bland(MORK, TRA, 0.5 + y * 0.1)), (6 + k * 3.2) * sida, 1.9, -0.62, [0.08, 0, 0]) });
  for (let k = 0; k < 6; k++) s.push({ x: (6.6 + k * 1.8) * sida, g: pa(driva(1.3, 0.5, 0.95, k + 31), (6.6 + k * 1.8) * sida, 3.42, 0) });
  return s;
}

/** Lavinen som hundarna springer undan: hindren i backen, snön som rullar efter och knapparna som visar vems tur det är. */
export class Lavinvy {
  private bitar: Narflock;
  private bommar: Narflock;
  private last: Narflock;
  private tappar: Narflock;
  private blad: Narflock[];
  private vag: Narflock;
  private hogar: Narflock;
  private knappar = { skall: new Handlingsknapp('skall', 0.95, 30), klibb: new Handlingsknapp('klibb', 0.95, 30) };
  private ringen;
  /** Sekunder sedan varje hinder gav efter. */
  private borta: number[];
  private rull = 0;
  private hojd = 0;
  /** Hur mycket som ligger kvar över hundarna när de sticker upp ur snön. */
  private over = 0;
  private skakat = 0;

  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, pensel: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const { d } = this.q, [bx, by, bz] = d.bom, l = HALV * 2 + 0.5;
    this.borta = d.hinder.map(() => 9);
    const flock = (g: G, antal: number, kant = 0.045, skugga = true) => new Narflock(vy, [{ g, kant, skugga }], antal);
    this.bitar = flock(klump(0.9, 0.86, 0.62, 3, true), 34);
    this.bommar = flock(bomform(l), 5);
    this.last = flock(bomsno(l), 5, 0.035);
    this.tappar = flock(istapp(1.9, 0.27, 2), 20);
    this.blad = [flock(grindblad(HALV, GUL), 3), flock(grindblad(HALV, BLA), 3)];
    this.vag = flock(bullform(), RADER * BREDD, 0.05, false);
    this.hogar = flock(driva(1, 1, 1, 12), 6, 0.035, false);
    for (const k of [this.knappar.skall, this.knappar.klibb]) vy.rot.add(k.g);
    this.ringen = paSno(vy.ring(1.15, 'skall', 'klick', bx, by + 0.05, bz + 0.9));
    this.byggBommen(pensel);
    this.byggBacken(pensel);
    // ---------- Blank is tvärs över backen ----------
    for (const [a, b] of d.is) {
      const g = new THREE.Mesh(this.isband(a, b), flackis);
      g.receiveShadow = true;
      g.renderOrder = -1;
      vy.rot.add(g);
      vy.bitar.push({ g, z: (a + b) / 2, d: a - b });
    }
  }
  private get q() { return (this.vy.v.egna as Fjallet).lavin; }
  /** Höjden mitt i backen. */
  private d(z: number) { return this.q.hojd(z); }
  /** Vilken sida bommen har sin vridpunkt på. */
  private sidan(k: number) { return k % 3 === 1 ? 1 : -1; }

  /** Bommen på platån, med stolpar, rep och vimplar ut åt båda sidor. */
  private byggBommen(pensel: Kallpensel) {
    const [bx, by, bz] = this.q.d.bom, halv = N.bom / 2, stolpar = [halv + 0.35, halv + 3.4, halv + 6.8, halv + 10.4];
    for (const s of [-1, 1]) {
      stolpar.forEach((x, i) => pensel.lagg(bz, ...[pa(piller(0.13, i ? 1.35 : 1.75, tra), 0, i ? 0.62 : 0.82, 0), pa(driva(0.55, 0.3, 0.5, i + 3), 0, 0, 0), pa(driva(0.24, 0.16, 0.24, i), 0, i ? 1.36 : 1.76, 0)].map((g) => pa(kall(g), bx + x * s, by, bz))));
      for (let i = 1; i < stolpar.length; i++) {
        const [a, b] = [stolpar[i - 1], stolpar[i]], p = (f: number): P3 => [bx + mot(a, b, f) * s, by + 1.2 - Math.sin(f * P) * 0.24, bz];
        pensel.lagg(bz, kall(ror([0, 0.25, 0.5, 0.75, 1].map(p), 0.035, '#d5524a', 12, 6)));
        [0.2, 0.4, 0.6, 0.8].forEach((f, k) => {
          const [x, y] = p(f), v = new THREE.Shape([new THREE.Vector2(-0.17, 0), new THREE.Vector2(0.17, 0), new THREE.Vector2(0, -0.42)]);
          pensel.lagg(bz, kall(pa(farga(new THREE.ExtrudeGeometry(v, { depth: 0.02, bevelEnabled: false }), (i + k) % 2 ? '#f3e5cd' : '#d5524a'), x, y - 0.02, bz - 0.01)));
        });
      }
    }
  }
  /** Det som står still runt hindren: stenar, vimplar, bommarnas stolpar, valven av is och muren längst ner. */
  private byggBacken(pensel: Kallpensel) {
    const { d } = this.q;
    d.hinder.forEach((q, k) => {
      const y = this.d(q.z), farger = q.typ === 'vagg' ? [GUL, GUL] : q.typ === 'port' ? [GUL, BLA] : [BLA, BLA];
      if (q.typ === 'sten') return pensel.lagg(q.z, kall(pa(klump(0.86, 1.05, 0.8, k + 20), q.x!, y + 0.25, q.z)), kall(pa(driva(1.3, 0.42, 1.05, k), q.x! + 0.1, y, q.z + 0.35)));
      if (q.typ === 'spricka') return;
      const ut = STOLPE + (q.typ === 'tappar' ? 1.2 : 0.35), bak = q.typ === 'tappar' ? 0.35 : 0.5;
      if (q.z !== d.mur) [-1, 1].forEach((s, i) => pensel.lagg(q.z, ...vimpel(farger[i], s).map((g) => kall(pa(g, s * ut, this.yta(s * ut, q.z) - 0.05, q.z - bak)))));
      if (q.typ === 'bom') for (const u of [-1, 1]) for (const dz of u === this.sidan(k) ? [0.32, -0.32] : [0]) pensel.lagg(q.z, kall(pa(piller(0.2, 1.2, tra), u * (HALV + 0.25), y + 0.55, q.z + dz)));
      if (q.typ === 'tappar') {
        // Ett valv av is: två pelare och en båge däremellan.
        const p: P3[] = [[-STOLPE - 0.4, y - 0.3, q.z], [-STOLPE + 0.1, y + 2, q.z], [-3.2, y + 3.35, q.z], [0, y + 3.6, q.z], [3.2, y + 3.35, q.z], [STOLPE - 0.1, y + 2, q.z], [STOLPE + 0.4, y - 0.3, q.z]];
        pensel.lagg(q.z, kall(ror(p, 0.44, (x, h, z) => (h > y + 3.55 || Math.sin(x * 3 + h * 5 + z) > 0.7 ? SNO.ljus : bland(IS.mork, IS.mellan, 0.4 + Math.sin(h * 4 + x) * 0.4)), 26, 9)), ...[-2.9, -1, 1.1, 3].map((x, i) => kall(pa(driva(1.25, 0.42, 0.6, i + k), x, y + 3.86 - Math.abs(x) * 0.1, q.z))));
      }
    });
    const my = this.d(d.mur);
    for (const s of [-1, 1]) for (const { g, x } of mur(s)) pensel.lagg(d.mur, kall(pa(g, 0, my + Math.max(0, this.yta(x, d.mur) - my) * 0.5, d.mur)));
  }
  /** Isen följer marken, med en mjuk kant där snön har blåst in. */
  private isband(a: number, b: number): G {
    const nx = 26, nz = Math.ceil((a - b + 0.6) / 0.4), Q: number[] = [], K: number[] = [], I: number[] = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * 13.4, z = a + 0.3 - (j / nz) * (a - b + 0.6), u = 5.9 - Math.abs(x) + Math.sin(z * 1.9 + x) * 0.3;
      Q.push(x, this.yta(x, z) + 0.035, z);
      K.push(Math.min(u, a - z + 0.18 + Math.sin(x * 1.3) * 0.16, z - b + 0.18 + Math.cos(x * 1.1) * 0.16));
      if (i && j) { const q = j * (nx + 1) + i; I.push(q - nx - 2, q - nx - 1, q - 1, q - nx - 1, q, q - 1); }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)).setAttribute('kant', new THREE.Float32BufferAttribute(K, 1)).setIndex(I);
    g.computeVertexNormals();
    return g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(Q.length).fill(1), 3));
  }

  handelse(h: Handelse) {
    const { d } = this.q, { rok, klumpar } = this, k = h.nr;
    if (h.typ === 'fjall:bommen') for (let i = 0; i < 16; i++) {
      // Snön far av när bommen slår upp.
      const x = h.x + (i / 15 - 0.5) * (k === undefined ? N.bom : HALV * 2), y = h.y + (k === undefined ? 1 : 0.1);
      klumpar.kasta([x, y, h.z], [x + (slump(i, 1) - 0.5) * 1.6, y - 1, h.z + (slump(i, 2) - 0.5) * 3], 0.8 + slump(i, 3) * 0.9, 0.7, 0.13 + slump(i, 4) * 0.13);
      if (i % 2) rok.puff([x, y, h.z], [(slump(i, 5) - 0.5) * 2, 1.2, (slump(i, 6) - 0.5) * 2], 0.34, 0.7, 0.6, 2, 1.5);
    }
    if (h.typ === 'fjall:vaggen' || h.typ === 'fjall:porten') for (let i = 0; i < 20; i++) {
      const x = (slump(i, 1) - 0.5) * 8, y = h.y + slump(i, 2) * 0.8;
      klumpar.kasta([x, y, h.z], [x * 1.5 + (slump(i, 3) - 0.5) * 2, h.y - 1.4, h.z - 2 - slump(i, 4) * 5], 1 + slump(i, 5) * 1.6, 0.7 + slump(i, 6) * 0.4, 0.16 + slump(i, 7) * 0.2, 0, true, undefined, true);
      if (i % 2) rok.puff([x, y, h.z], [(slump(i, 5) - 0.5) * 3, 1.4, -2.5], 0.5, 0.8, 0.65, 2.2, 1.4);
    }
    if (h.typ === 'fjall:tappregn') for (let i = 0; i < 18; i++) {
      const x = (i / 17 - 0.5) * 9;
      klumpar.kasta([x, h.y - 0.7, h.z], [x + (slump(i, 1) - 0.5) * 2, h.y - 1, h.z + (slump(i, 2) - 0.5) * 3], 0.5 + slump(i, 3) * 0.5, 0.5, 0.1 + slump(i, 4) * 0.13, 0.24, true, undefined, true);
    }
    if (h.typ === 'fjall:gravfram') this.over = 1;
    // Snön vräks bakåt: fronten sprutar uppåt och bort från hundarna, tvärs över hela backen.
    if (h.typ === 'fjall:hejdas') for (let i = 0; i < 30; i++) {
      const x = ((i + slump(i, 1)) / 30 - 0.5) * HALV * 2.1, y = h.y + 1.4 + slump(i, 2) * 2.2;
      klumpar.kasta([x, y, h.z - 0.6], [x + (slump(i, 3) - 0.5) * 3, h.y + 1.5, h.z + 3 + slump(i, 4) * 4], 2 + slump(i, 5) * 2.4, 0.8 + slump(i, 6) * 0.4, 0.2 + slump(i, 7) * 0.26, 0, true, undefined, true);
      if (i % 2) rok.puff([x, y, h.z - 0.8], [(slump(i, 5) - 0.5) * 3, 3.4 + slump(i, 6) * 2, 4], 0.8 + slump(i, 7) * 0.5, 0.9, 0.75, 2.4, 1.2);
    }
    if (k !== undefined && ['fjall:bommen', 'fjall:vaggen', 'fjall:porten', 'fjall:tappregn'].includes(h.typ)) this.borta[k] = 0;
    if (h.typ === 'fjall:snubblar') for (let i = 0; i < 9; i++) rok.puff([h.x, h.y, h.z], [Math.sin(i * 0.7) * 1.8, 1 + (i % 3) * 0.4, Math.cos(i * 0.7) * 1.8 - 2], 0.3, 0.7, 0.7, 2, 1);
    if (h.typ === 'fjall:muren') for (let i = 0; i < 26; i++) rok.puff([(slump(i, 1) - 0.5) * 20, this.d(d.mur) + 2 + slump(i, 2) * 2, d.mur + 2], [(slump(i, 3) - 0.5) * 3, 3 + slump(i, 4) * 3, -2.5 - slump(i, 5) * 2], 1 + slump(i, 6), 1.5 + slump(i, 7), 0.8, 2, 1.6);
  }

  /** `vand` är hur långt runt hundarna kameran har gått: 1 är mitt framför dem. */
  rita(t: number, dt: number, vand: number) {
    const { q, vy } = this, { d } = q, { andel, film, v } = vy, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    const nara = !film && v.hundar.some((h) => h.z < d.start + 40 && h.z > d.slut - 30), z = mot(q.forrZ, q.z, andel);
    const flockar = [this.bitar, this.bommar, this.last, this.tappar, ...this.blad, this.vag, this.hogar];
    flockar.forEach((f) => f.borja());
    this.borta.forEach((_, k) => (this.borta[k] = q.tagna[k] ? this.borta[k] + dt : 0));
    const L = v.hundar[v.med('skall')], [bx, by, bz] = d.bom;
    this.ringen.rita(t, dt, { visa: !film && q.lage === 'vantar' && nara && L.z < d.start + 13, nara: Math.hypot(L.x - bx, L.z - bz) < INST.forma.radie - 0.4 });
    if (nara) {
      // Bommen uppe på platån är en likadan, men kortare.
      this.bommen(-N.bom / 2 - 0.35 + bx, by + 1, bz, 1, q.bom, 0.56, t);
      const langst = z - 26, narmast = z + q.avst + 1;
      d.hinder.forEach((h, k) => { if (h.z > langst && h.z < narmast + 3) this.hindret(h, k, t); });
      this.snon(z, t, dt);
    }
    // ---------- Vems tur är det? ----------
    const nu = q.lage === 'springer' ? d.hinder.findIndex((h, k) => !q.tagna[k] && ['vagg', 'bom', 'tappar', 'port'].includes(h.typ) && h.z < z + 1) : -1, h = d.hinder[nu];
    for (const [vem, typer] of [['skall', ['bom', 'tappar', 'port']], ['klibb', ['vagg', 'port']]] as const) {
      const K = this.knappar[vem], visa = !!h && (typer as readonly string[]).includes(h.typ) && h.z > z - 15;
// Över hunden som ska trycka: på hindret skymmer den hundarna när de är nära.
      const i = v.med(vem), hz = z - q.fram[i];
      if (visa) K.g.position.set(q.sida[i], this.d(hz) + v.hundar[i].y - q.hojd(hz) + (i ? 3.35 : 2.85), hz);
      K.g.rotation.y = P * vand;
      K.rita(t, dt, visa, visa && q.dags(nu));
    }
    this.snohogarna(z, dt, o, Q, e);
    if (nara && q.lage === 'vitt' && q.avst < 2) this.iSnon(dt);
    flockar.forEach((f) => f.klar());
  }
  /** Snön som ligger kvar över dem när de sticker upp huvudena, och som de skakar av sig. */
  private snohogarna(z: number, dt: number, o: THREE.Matrix4, Q: THREE.Quaternion, e: THREE.Euler) {
    const { q } = this, { v } = this.vy;
    if (q.lage === 'vitt') (this.over = q.tackt), (this.vy.utanSiluett = true);
    else if (q.lage === 'skakar') this.over = 1 - mjukt((q.skakat - 0.55) / 0.25);
    else this.over = Math.max(0, this.over - dt * 3);
    if (this.over > 0.02) for (const i of [0, 1] as const) {
      const hz = z - q.fram[i], y = this.yta(q.sida[i], hz), s = v.typer[i].kropp.radie * 3.1;
      this.hogar.lagg(hz, o.compose(new V3(q.sida[i], y - 0.06, hz), Q.setFromEuler(e.set(0, i * 2, 0)), new V3(s, 0.42 * v.typer[i].kropp.hojd * this.over + 0.02, s * 0.9)));
    }
    const forr = this.skakat;
    this.skakat = q.skakat;
    if (q.skakat <= 0.6 || forr > 0.6) return;
    for (const i of [0, 1] as const) for (let k = 0; k < 12; k++) {
      const hz = z - q.fram[i], y = this.d(hz) + 0.4, a = (k / 12) * 2 * P;
      this.klumpar.kasta([q.sida[i], y, hz], [q.sida[i] + Math.sin(a) * (1 + slump(k, 1)), y - 0.4, hz + Math.cos(a) * (1 + slump(k, 2))], 0.9, 0.7, 0.14 + slump(k, 3) * 0.12);
      this.rok.puff([q.sida[i], y, hz], [Math.sin(a) * 1.6, 1.2, Math.cos(a) * 1.6], 0.35, 0.7, 0.6, 2, 1.4);
    }
  }
  /** Mitt i snön: klumpar och rök far förbi kameran, så att det vita rör sig. */
  private iSnon(dt: number) {
    const { x, y, z } = ogat;
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 26) {
      const sx = x + (Math.random() - 0.5) * 9, ut = 6 + Math.random() * 3.5, sy = y + 0.6 - Math.random() * 3.4;
      this.klumpar.kasta([sx, sy, z + ut], [sx + (Math.random() - 0.5) * 3, sy - 2.6 - Math.random(), z + ut - 2.6], 0.5 + Math.random() * 0.8, 0.55 + Math.random() * 0.3, 0.12 + Math.random() * 0.3);
    }
    if (Math.random() < dt * 16) this.rok.puff([x + (Math.random() - 0.5) * 9, y - 1 - Math.random() * 2.5, z + 6 + Math.random() * 3], [(Math.random() - 0.5) * 3, 0.6, -2.4], 0.9 + Math.random() * 0.8, 0.8, 0.6, 2, 0.6);
  }
  private bommen(x: number, y: number, z: number, sida: number, upp: number, lang: number, t: number) {
    const o = new THREE.Matrix4(), gung = upp <= 0 ? Math.sin(t * 2.4) * 0.012 : 0, e = new THREE.Euler(0, sida < 0 ? P : 0, mjukt(upp) * 1.3 + gung, 'YXZ');
    this.bommar.lagg(z, o.compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(e), new V3(lang, 1, 1)));
    // Snön på bommen rasar av när den slår upp.
    const kvar = 1 - klam((upp - 0.04) / 0.45);
    if (kvar > 0.02) this.last.lagg(z, o.scale(new V3(1, kvar, 0.4 + 0.6 * kvar)));
  }
  private hindret(h: Lavinhinder, k: number, t: number) {
    const { q } = this, y = this.d(h.z), borta = q.tagna[k] ? this.borta[k] : -1, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    if (h.typ === 'bom') return this.bommen(this.sidan(k) * (HALV + 0.25), y + 1.02, h.z, -this.sidan(k), q.upp[k], 1, t);
    if (h.typ === 'vagg') for (let rad = 0; rad < 2; rad++) for (let i = 0; i < 8; i++) {
      // Blocken flyger iväg åt sidorna, och sjunker sedan ner i snön. Rakt fram hamnar de mellan kameran och hundarna.
      const n = rad * 8 + i + k * 20, x0 = (i - 3.5) * 1.32 + (rad ? 0.35 : 0) + (slump(n, 1) - 0.5) * 0.2, y0 = y + 0.42 + rad * 0.84, f = Math.max(0, borta), ut = (x0 < 0 ? -1 : 1) * (3.4 + slump(n, 2) * 3.4) + x0 * 0.5;
      if (borta > 1.3) continue;
      const x = x0 + ut * f, z = h.z - f * (3 + slump(n, 3) * 4), mark = this.yta(x, z) + 0.1, yy = Math.max(mark, y0 + f * (2.4 + slump(n, 4) * 2.6) - 8.5 * f * f), s = 1 - mjukt((f - 0.75) / 0.55);
      this.bitar.lagg(z, o.compose(new V3(x, yy, z), Q.setFromEuler(e.set(f * (5 + slump(n, 5) * 5), slump(n, 6) * 6, f * 4 * (slump(n, 7) - 0.5))), new V3(s, s, s)));
    }
    if (h.typ === 'tappar') for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 1.06 + (slump(i, k) - 0.5) * 0.4, topp = y + 3.5 - Math.abs(x) * 0.12, f = Math.max(0, borta - slump(i, 9) * 0.08), fall = 9 * f * f, l = 0.75 + slump(i, k + 3) * 0.4;
      if (topp - fall - l * 1.9 < y - 0.9) continue;
      this.tappar.lagg(h.z, o.compose(new V3(x, topp - fall, h.z), Q.setFromEuler(e.set(0, i, borta < 0 ? Math.sin(t * 5 + i * 2) * 0.035 : 0)), new V3(l, l, l)));
    }
    if (h.typ === 'port') {
      // Bladen slår upp åt det håll hundarna springer. Den sista porten slår igen efter dem, precis före snön.
      const igen = h.z === q.d.mur && (q.lage === 'stannar' || q.lage === 'framme') ? mjukt((q.lage === 'framme' ? 9 : q.tid) / 0.32) : 0, v = (borta < 0 ? 0 : mjukt(borta / 0.3)) * (1 - igen) * 1.75;
      for (const [i, s] of [-1, 1].entries()) this.blad[i].lagg(h.z, o.compose(new V3(s * (HALV + 0.1), y, h.z), Q.setFromEuler(e.set(0, s < 0 ? v : P - v, 0)), new V3(1, 1, 1)));
    }
  }
  /** Vågen av snö: bullar som rullar över varandra, rök och klumpar som studsar före. */
  private snon(z: number, t: number, dt: number) {
    const { q } = this, { andel } = this.vy, stannat = q.lage === 'stannar' || q.lage === 'framme', igang = q.pagar && !(q.lage === 'vitt' && q.avst < -4) && !(q.lage === 'rasar' && q.tid < 0.7);
    const lever = q.lage === 'framme' ? klam(1 - q.tid / 1.6) : 1;
    this.hojd += ((igang || stannat ? lever : 0) - this.hojd) * Math.min(1, dt * (q.lage === 'rasar' ? 2.2 : 7));
    if (this.hojd < 0.03) return;
    const front = z + mot(q.forrAvst, q.avst, andel), H = this.hojd, fart = stannat ? 0.3 : 1, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler();
    this.rull += dt * (4.4 + q.fart * 0.4) * fart;
    for (let r = 0; r < RADER; r++) for (let i = 0; i < BREDD; i++) {
      const n = r * BREDD + i, x = (i - (BREDD - 1) / 2) * 1.36 + (slump(n, 1) - 0.5) * 0.8 + (r % 2) * 0.6, fas = slump(n, 2) * 6.3, a = this.rull * (0.85 + slump(n, 3) * 0.3) + fas;
      const zz = front + 0.7 + r * 1.05 + Math.cos(a) * 0.4 - Math.cos(x * 0.3) * 0.8 + Math.sin(t * 2.3 + i) * 0.35, stor = (0.72 + slump(n, 4) * 0.5 + r * 0.16) * (0.4 + 0.6 * H), y = this.yta(x, zz) + (0.15 + r * 0.52) * H + Math.sin(a) * 0.45 * H + stor * 0.4;
      this.vag.lagg(zz, o.compose(new V3(x, y, zz), Q.setFromEuler(e.set(-a, fas, slump(n, 6))), new V3(stor, stor * 0.92, stor)));
    }
    for (let k = 0; k < 4; k++) if (Math.random() < dt * 32 * H * fart) {
      const x = (Math.random() - 0.5) * 21, zz = front + 1.5 + Math.random() * 4;
      this.rok.puff([x, this.yta(x, zz) + 1.4 + Math.random() * 2.2, zz], [(Math.random() - 0.5) * 2, 1.6 + Math.random() * 2, -q.fart * 0.7], 1 + Math.random() * 1.1, 1.1 + Math.random() * 0.6, 0.6, 1.9);
    }
    if (Math.random() < dt * 12 * fart) { const x = (Math.random() - 0.5) * 15, zz = front - 0.2; this.klumpar.kasta([x, this.yta(x, zz) + 1.2, zz], [x + (Math.random() - 0.5) * 3, this.yta(x, zz - 6), zz - 5 - q.fart * 0.6 - Math.random() * 3], 1.2 + Math.random(), 0.8 + Math.random() * 0.3, 0.16 + Math.random() * 0.26); }
  }
}
