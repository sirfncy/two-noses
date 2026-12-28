import * as THREE from 'three';
import { type Ankarliften, type Lifthinder, LIFTMATT, linan, stolparna } from '../regler/ankarliften';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { SNO } from './fjallfarg';
import { Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { driva, istapp, klump } from './fjallvaxt';
import { farga, ihop, lada, pa, piller, ring, ror, slump } from './former';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';
import { stock } from './vinschvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, M = LIFTMATT;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mot = (a: number, b: number, f: number) => a + (b - a) * f;
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const ROD = '#cf5642', GRADDE = '#f3e5cd', JARN = '#4f587a', LJUSJARN = '#8f9ac0', TRA = '#b97f52', MORK = '#6e4531', /** Det kalla ljuset gör gult till beige, därför är skyltarnas färger starkare än ringarnas. */
  BLA = '#2b7df2', GUL = '#ffa800';
const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
/** Så långt är det mellan byglarna på linan, och så långt framför hundarna deras egen sitter fast. */
const EMELLAN = 17, FORE = 2.5;
/** De tomma byglarna på väg ner hänger längs med linan. Tvärs över spåret kom de mellan kameran och den stora. */
const LANGS = 1.3;

/** Bygeln: en stock att luta sig mot, och ett rör upp till trumman där snöret rullas in. Mitten av stocken är noll. */
function bygelform(): G {
  const l = M.bygel, band = (x: number) => (Math.abs(Math.abs(x) - l / 2) < 0.34 ? ROD : bland(MORK, TRA, 0.75 + Math.sin(x * 11) * 0.12));
  return ihop([
    pa(farga(new THREE.CylinderGeometry(0.095, 0.095, l, 12, 26).rotateZ(P / 2), (x) => band(x)), 0, 0, 0),
    ...[-1, 1].map((s) => pa(farga(new THREE.SphereGeometry(0.13, 12, 9), ROD), (s * l) / 2, 0, 0)),
    pa(piller(0.055, 1.1, LJUSJARN), 0, 0.55, 0), pa(ring(0.12, 0.05, JARN), 0, 0, 0, [0, P / 2, 0]), pa(farga(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 16), JARN), 0, 1.16, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12), ROD), 0, 1.16, 0, [P / 2, 0, 0]),
  ].map(kall));
}
/** Ett liggande hjul som linan går runt. */
const vandhjul = (): G => ihop([
  pa(ring(M.hjul - 0.08, 0.1, ROD), 0, 0, 0, [P / 2, 0, 0]), pa(ring(M.hjul * 0.72, 0.045, GRADDE), 0, 0, 0, [P / 2, 0, 0]), pa(farga(new THREE.CylinderGeometry(0.17, 0.2, 0.34, 14), JARN), 0, 0, 0),
  ...Array.from({ length: 6 }, (_, k) => pa(lada(M.hjul * 2 - 0.3, 0.07, 0.1, k % 2 ? GRADDE : ROD), 0, 0, 0, [0, (k / 6) * P, 0])).slice(0, 3),
].map(kall));
/** En mast med snö på: foten, armen in över spåret och de små hjulen som linan ligger på. `sida` är vilken sida den står på. De längs vägen står längre ut än skyltarna, så att de inte skymmer dem. */
function mast(sida: number, fast: boolean): G[] {
  const h = fast ? M.station : M.lina, x = sida * (M.stolpe + (fast ? 0 : 0.8)), in_ = sida > 0 ? -0.2 : M.retur + 0.35, rand = (_x: number, y: number) => (y > 0.9 && y < 1.5 ? GRADDE : y > 0.35 && y < 2.05 ? ROD : bland(JARN, LJUSJARN, 0.35));
  return [
    pa(farga(new THREE.CylinderGeometry(0.15, 0.2, h + 0.35, 14, 14).translate(0, h / 2 + 0.02, 0), rand), x, 0, 0), stock([x, h + 0.1, 0], [in_, h + 0.1, 0], 0.1, LJUSJARN), stock([x, h - 0.95, 0], [mot(x, in_, 0.45), h + 0.06, 0], 0.06, JARN),
    ...[0, M.retur].flatMap((lx) => [-0.24, 0.24].map((z) => pa(farga(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 14), (px, _y, pz) => (Math.hypot(px, pz) > 0.1 ? JARN : GRADDE)), lx, h - 0.14, z, [0, 0, P / 2]))),
    ...[0, M.retur].map((lx) => pa(lada(0.06, 0.2, 0.62, JARN), lx + 0.09, h, 0)),
    pa(driva(0.72, 0.38, 0.66, 4), x, 0, 0), pa(driva(0.24, 0.16, 0.24, 7), x, h + 0.2, 0), ...[0.3, 0.7].map((f, i) => pa(driva(0.36, 0.13, 0.13, i + 9), mot(x, in_, f), h + 0.17, 0)),
  ].map(kall);
}
/** Maskinhuset i dalen: röda brädor, ett fönster som lyser, tak med snö och en skorsten. */
function hus(): G[] {
  const s: G[] = [];
  for (let k = 0; k < 9; k++) for (const [x, z, v] of [[-1.05 + k * 0.262, 1, 0], [-1.05 + k * 0.262, -1, 0], [-1.13, -0.96 + k * 0.24, 1], [1.13, -0.96 + k * 0.24, 1]] as const) s.push(pa(lada(v ? 0.08 : 0.25, 1.9, v ? 0.23 : 0.08, (_x, y) => bland('#a83f34', ROD, 0.4 + y * 0.35 + (k % 3) * 0.14)), x, 0.95, z));
  for (const x of [-1.13, 1.13]) for (const z of [-1, 1]) s.push(pa(lada(0.16, 1.98, 0.16, GRADDE), x, 0.97, z));
  // Taket är två fall med tjock snö på.
  for (const q of [-1, 1]) s.push(pa(lada(1.62, 0.1, 2.5, MORK), q * 0.66, 2.24, 0, [0, 0, -q * 0.55]), pa(farga(new THREE.SphereGeometry(1, 18, 10).scale(0.86, 0.2, 1.3), (_x, y) => bland(SNO.mellan, '#ffffff', 0.7 + y * 3)), q * 0.64, 2.36, 0, [0, 0, -q * 0.55]));
  for (const z of [-1, 1]) s.push(pa(farga(new THREE.CylinderGeometry(0, 1.2, 0.74, 3).rotateY(P / 2).scale(1, 1, 0.06), '#b5483c'), 0, 2.2, z));
  s.push(pa(farga(new THREE.SphereGeometry(0.5, 16, 8).scale(0.7, 0.5, 2.4), '#ffffff'), 0, 2.68, 0));
  // Fönstret och dörren vetter mot spåret.
  s.push(pa(lada(0.06, 0.72, 0.72, GRADDE), -1.18, 1.2, 0.3), pa(lada(0.06, 0.54, 0.54, '#ffe09a'), -1.2, 1.2, 0.3), pa(lada(0.07, 0.56, 0.06, GRADDE), -1.21, 1.2, 0.3), pa(lada(0.07, 0.06, 0.56, GRADDE), -1.21, 1.2, 0.3));
  s.push(pa(piller(0.13, 1.1, JARN), 0.55, 2.7, -0.5), pa(farga(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 14), JARN), 0.55, 3.26, -0.5), pa(driva(1.5, 0.4, 0.6, 21), 0, 0, 1.1), pa(driva(0.6, 0.35, 1.3, 22), 1.2, 0, 0));
  return s.map(kall);
}

/** En rund skylt i hundens färg med en pil som säger vad den ska göra: upp är hoppa, ner är ducka och åt sidan är att svänga över till vännen. */
export function skylt(farg: string, vinkel: number, fot = 1.7): G[] {
  const d = new THREE.Shape([[-0.15, -0.3], [0.15, -0.3], [0.15, 0.02], [0.33, 0.02], [0, 0.36], [-0.33, 0.02], [-0.15, 0.02]].map(([x, y]) => new THREE.Vector2(x, y))), y = fot + 0.3;
  return [
    pa(piller(0.06, fot + 0.1, (_x, h) => bland(MORK, TRA, 0.6 + h * 0.2)), 0, fot / 2, 0), pa(farga(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 26), GRADDE), 0, y, 0, [P / 2, 0, 0]), pa(ring(0.54, 0.06, farg), 0, y, 0.03),
    pa(farga(new THREE.ExtrudeGeometry(d, { depth: 0.05, bevelEnabled: false }), farg), 0, y, 0.04, [0, 0, vinkel]), pa(driva(0.4, 0.13, 0.12, 11), 0, y + 0.5, 0), pa(driva(0.42, 0.24, 0.38, 8), 0, -0.02, 0),
  ].map(kall);
}
/** Guppet: en slät våg av hårt packad snö tvärs över båda spåren. */
const gupp = (): G[] => [pa(driva(2.75, 0.34, 0.95, 31), 0, -0.02, 0), pa(driva(1.2, 0.28, 0.75, 32), -2, 0, 0.1), pa(driva(1.1, 0.26, 0.7, 33), 2.1, 0, -0.1)].map(kall);
/** Grenen kommer in från sidan, tung av snö, och slutar precis före bygelns rör. Den hänger så lågt att hunden måste ducka, och bandet har hundens färg. Origo är stammens fot. */
const GRENFOT = 3.5, GRENHOJD = [0.98, 1.24];
function gren(sida: number): G[] {
  const h = GRENHOJD[sida < 0 ? 0 : 1], farg = sida < 0 ? BLA : GUL, bark = (_x: number, y: number, z: number) => bland(MORK, TRA, 0.45 + Math.sin(y * 9 + z * 20) * 0.2), ut = GRENFOT - 0.42, p: P3[] = [[0, h + 0.85, 0], [-ut * 0.3, h + 0.62, 0.03], [-ut * 0.65, h + 0.3, -0.02], [-ut, h + 0.14, 0.02]];
  return [
    ror(p, 0.12, bark, 16, 8), ror([[-ut * 0.42, h + 0.5, 0], [-ut * 0.62, h + 0.75, 0.12], [-ut * 0.74, h + 1.05, 0.16]], 0.05, bark, 8, 6), ror([[-ut * 0.7, h + 0.27, 0], [-ut * 0.84, h + 0.5, -0.14], [-ut * 0.9, h + 0.74, -0.2]], 0.045, bark, 8, 6),
    pa(farga(new THREE.CylinderGeometry(0.17, 0.17, 0.44, 12), farg), -ut * 0.86, h + 0.21, 0, [0, 0, P / 2 - 0.2]),
    ...[0.14, 0.36, 0.56, 0.74, 0.95].map((f, k) => pa(driva(0.42 + slump(k, 6) * 0.14, 0.24, 0.24, k + 40), -ut * f, h + 0.86 - 0.72 * f + (f > 0.9 ? 0.08 : 0.04), 0)), ...[0.3, 0.52, 0.72].map((f, k) => pa(istapp(0.2 + slump(k, 8) * 0.12, 0.05, k), -ut * f, h + 0.74 - 0.72 * f, 0)),
  ].map((g) => kall(sida > 0 ? g : pa(g, 0, 0, 0, [0, P, 0])));
}
/** Stammen som grenen sitter på: en gammal björk med snö i klykan. */
const stammen = (sida: number): G[] => {
  const h = GRENHOJD[sida < 0 ? 0 : 1] + 0.85;
  return [ror([[0, -0.3, 0], [sida * 0.08, h * 0.5, 0], [0, h, 0], [sida * 0.35, h + 1.2, -0.1], [sida * 0.5, h + 2.1, -0.15]], 0.19, (_x, y) => (Math.sin(y * 13) > 0.72 ? '#4b4358' : bland('#d9d3df', '#fbf7f2', 0.5 + Math.sin(y * 5) * 0.4)), 18, 10), pa(driva(0.62, 0.34, 0.58, 14), 0, 0, 0), pa(driva(0.34, 0.2, 0.3, 15), 0, h + 0.1, 0), ror([[sida * 0.2, h + 0.7, 0], [sida * 0.9, h + 1.3, 0.1], [sida * 1.3, h + 1.7, 0.1]], 0.06, '#e6e0e8', 8, 6)].map(kall);
};
/** Stolpen mitt i spåret är en låg slalomkäpp med tjock vaddering i hundens färg. Bygeln viker ner den när den åker över. Skylten står bredvid spåret, så att inget skymmer hunden. Origo är leden vid marken. */
const hinderstolpe = (sida: number): G[] => {
  const farg = sida < 0 ? BLA : GUL;
  return [pa(farga(new THREE.CylinderGeometry(0.22, 0.24, 1.1, 16, 6), (_x, y) => (Math.abs(y) > 0.42 || Math.abs(y) < 0.1 ? GRADDE : farg)), 0, 0.68, 0), pa(farga(new THREE.SphereGeometry(0.22, 16, 8, 0, 2 * P, 0, P / 2), GRADDE), 0, 1.23, 0), pa(piller(0.09, 0.3, JARN), 0, 0.1, 0)].map(kall);
};

/** Ankarliften upp för fjället. */
export class Liftvy {
  private byglar: Narflock;
  private snoren: Narflock;
  private hjulen: Narflock;
  private ringar;
  private knappar = { skall: new Handlingsknapp('skall', 0.8, 30), klibb: new Handlingsknapp('klibb', 0.8, 30) };
  private gick = 0;
  /** Grenarna gungar när någon slår i dem, och snön som ligger på dem rasar. */
  private grenar: [Narflock, Narflock];
  private small: Record<string, number> = {};
  /** När de har åkt förbi är grenen lättad från sin snö och fjädrar upp, och slalomkäppen reser sig igen en bit bakom dem. Läge och fart. */
  private upp: Record<string, [number, number]> = {};
  private kappar: [Narflock, Narflock];
  private pilar = [new Visare('skall'), new Visare('klibb')];
  /** Vinden: långa smala stråk av snö som far tvärs över spåret. Var och en har sin plats i leden, och hur stark byn är nu. */
  private strak: Narflock;
  private blast = 0;
  /** Hur långt bygeln har svingat upp till linan sedan hundarna släppte den, 0–1. */
  private slappt = -1;
  private hall = 1;
  private vagen = 0;
  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, pensel: Kallpensel, private rok: Snorok) {
    const { d } = this.q;
    this.byglar = new Narflock(vy, [{ g: bygelform(), kant: 0.04 }], 16);
    this.snoren = new Narflock(vy, [{ g: farga(new THREE.CylinderGeometry(0.026, 0.026, 1, 6).translate(0, 0.5, 0), JARN), kant: 0 }], 16);
    this.hjulen = new Narflock(vy, [{ g: vandhjul(), kant: 0.045 }], 2);
    this.grenar = [-1, 1].map((s) => new Narflock(vy, [{ g: ihop(gren(s)), kant: 0.035 }], 8)) as [Narflock, Narflock];
    this.kappar = [-1, 1].map((s) => new Narflock(vy, [{ g: ihop(hinderstolpe(s)), kant: 0.035 }], 4)) as [Narflock, Narflock];
    this.strak = new Narflock(vy, [{ g: farga(new THREE.SphereGeometry(1, 10, 6), '#ffffff'), kant: 0.024, linje: '#7288c8', skugga: false }], 34);
    d.hinder.forEach((q) => this.hinder(q, pensel));
    for (const k of [this.knappar.skall, this.knappar.klibb, ...this.pilar]) vy.rot.add(k.g);
    this.ringar = (['skall', 'klibb'] as const).map((vem) => { const [x, z] = this.q.plats(vy.v.med(vem) as 0 | 1); return paSno(vy.ring(0.72, vem, 'klick', x, this.q.hojd(z) + 0.05, z)); });
    // ---------- Masterna, linan och husen ----------
    const punkter = stolparna(d);
    punkter.forEach(({ z, sida, fast }) => pensel.lagg(z, ...mast(sida, fast).map((g) => pa(g, d.x, this.q.hojd(z), z))));
    for (const lx of [0, M.retur]) for (let i = 1; i < punkter.length; i++) {
      const [a, b] = [punkter[i - 1].z, punkter[i].z], n = 7, p = Array.from({ length: n + 1 }, (_, k): P3 => { const z = mot(a, b, k / n); return [d.x + lx, linan(d, z), z]; });
      pensel.lagg((a + b) / 2, kall(ror(p, 0.03, '#4a5376', 14, 6)));
    }
    const [hx, hz] = M.hus, hy = this.q.hojd(d.bas + hz);
    pensel.lagg(d.bas + hz, ...hus().map((g) => pa(g, d.x + hx, hy, d.bas + hz)));
    // Röret från maskinen till hjulet: det är den som drar.
    pensel.lagg(d.bas + hz, kall(ror([[d.x + hx - 0.6, hy + 2.1, d.bas + hz + 0.4], [d.x + hx - 1.7, hy + M.station + 0.1, d.bas + M.nere - 0.3], [d.x + M.stolpe, hy + M.station + 0.1, d.bas + M.nere]], 0.09, (_x, y) => (Math.sin(y * 9) > 0 ? JARN : LJUSJARN), 20, 9)));
    // ---------- Två spår i snön, där tassarna går ----------
    for (const s of [-1, 1]) for (let z = d.bas + 1.4; z > d.topp + 0.5; z -= 6) {
      const rader: P3[][] = [], till = Math.max(d.topp + 0.5, z - 6.05);
      for (let k = 0; k <= 9; k++) { const zz = mot(z, till, k / 9); rader.push([-0.27, -0.1, 0.1, 0.27].map((u, j): P3 => { const x = d.x + s + u + Math.sin(zz * 0.31) * 0.05; return [x, this.yta(x, zz) + (j === 1 || j === 2 ? 0.02 : 0.05), zz]; })); }
      pensel.lagg((z + till) / 2, this.spar(rader));
    }
  }
  private get q(): Ankarliften { return (this.vy.v.egna as Fjallet).lift; }
  /** Det som kommer emot dem, och skyltarna bredvid som säger vad man ska göra. */
  private hinder(q: Lifthinder, pensel: Kallpensel) {
    const { d } = this.q, lagg = (x: number, g: G[], z = q.z) => pensel.lagg(q.z, ...g.map((k) => pa(k, d.x + x, this.yta(d.x + x, z), z)));
    if (q.typ === 'stolpe') return lagg(q.sida! * 1.02, [kall(pa(klump(0.5, 0.26, 0.44, 3), 0.05, 0, 0))]), lagg(q.sida! * 3.1, skylt(q.sida! < 0 ? BLA : GUL, q.sida! < 0 ? -P / 2 : P / 2, 1.25), q.z + 0.25);
    if (q.typ === 'gupp') lagg(0, gupp());
    else for (const s of [-1, 1]) lagg(s * GRENFOT, stammen(s));
    for (const s of [-1, 1]) lagg(s * (q.typ === 'gupp' ? 3.1 : 4.5), skylt(s < 0 ? BLA : GUL, q.typ === 'gupp' ? 0 : P, q.typ === 'gupp' ? 1.25 : 1.6), q.z + 0.25);
  }
  /** Ett blankt skidspår, blåare i mitten. */
  private spar(rader: P3[][]): G {
    const Q: number[] = [], C: number[] = [], f = ['#dfeafb', '#a9c2ea', '#a9c2ea', '#dfeafb'].map((q) => new THREE.Color(q));
    for (let i = 1; i < rader.length; i++) for (let j = 1; j < 4; j++) for (const [r, k] of [[i - 1, j - 1], [i - 1, j], [i, j - 1], [i - 1, j], [i, j], [i, j - 1]]) Q.push(...rader[r][k]), C.push(...f[k].toArray());
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  }

  handelse(h: Handelse) {
    const { d } = this.q, runt = (n: number, r: number, upp: number, y = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P; this.rok.puff([h.x + Math.sin(a) * 0.2, h.y + y, h.z + Math.cos(a) * 0.2], [Math.sin(a) * r, upp, Math.cos(a) * r], 0.2, 0.6, 0.5, 2, 1.4); } };
    if (h.typ === 'fjall:smack' || h.typ === 'fjall:undergren') {
      // Snön rasar från grenen, mest om någon slog i den.
      const q = d.hinder.reduce((a, b) => (Math.abs(b.z - h.z) < Math.abs(a.z - h.z) ? b : a)), slog = h.typ === 'fjall:smack', sidor = slog ? [h.hund === this.vy.v.med('skall') ? -1 : 1] : [-1, 1];
      for (const s of sidor) {
        this.small[`${q.z}${s}`] = slog ? 1 : 0.3;
        for (let i = 0; i < (slog ? 9 : 6); i++) this.rok.puff([d.x + s * (0.6 + i * 0.28), this.q.hojd(q.z) + 1.5, q.z], [s * 0.2, 0.4 - (i % 3) * 0.5, 0.6], slog ? 0.24 : 0.14, 0.9, 0.55, 1.6, 2.2);
      }
    }
    if (h.typ === 'fjall:guppar' || h.typ === 'fjall:stolpen') runt(9, 1.7, 1.2);
    if (h.typ === 'fjall:liftduns') runt(5, 1, 0.5);
    if (h.typ === 'fjall:valter') runt(16, 2.4, 1.7, 0.3);
    if (h.typ === 'fjall:bygeln') for (let i = 0; i < 6; i++) this.rok.puff([h.x, h.y - 0.4, h.z], [Math.sin(i) * 1.1, 0.7, Math.cos(i) * 1.1], 0.18, 0.5, 0.5, 2, 1.2);
  }

  /** Ritar en bygel som hänger i linan vid `zg`. `mitt` är stockens mitt, `lut` hur mycket den lutar och `vrid` hur mycket den har vridit sig runt röret. */
  private bygel(lx: number, zg: number, mitt: THREE.Vector3, lut: number, vrid = 0) {
    const fast = new V3(this.q.d.x + lx, linan(this.q.d, zg), zg), upp = fast.clone().sub(mitt), l = upp.length(), o = new THREE.Matrix4(), y = upp.clone().divideScalar(l);
    const x = new V3(Math.cos(lut) * Math.cos(vrid), -Math.sin(lut), -Math.cos(lut) * Math.sin(vrid)), z = new V3().crossVectors(x, y).normalize();
    // Röret pekar mot linan, och stocken lutar för sig.
    this.byglar.lagg(mitt.z, o.makeBasis(x, y.clone(), z).setPosition(mitt));
    const fran = mitt.clone().addScaledVector(y, 1.2), kvar = Math.max(0.05, l - 1.2);
    this.snoren.lagg(mitt.z, new THREE.Matrix4().compose(fran, new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), y), new V3(1, kvar, 1)));
  }

  /** En fjäder mot 0 eller 1 som svänger lite över. */
  private fjadrar(id: string, mal: number, dt: number, styv: number, broms: number) {
    const f = (this.upp[id] ??= [mal, 0]);
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) { const d = Math.min(kvar, 1 / 120); f[1] += ((mal - f[0]) * styv - f[1] * broms) * d; f[0] += f[1] * d; }
    return f[0];
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { d } = q, { andel, film, v } = vy, z = mot(q.forrZ, q.z, andel), nara = !film && v.hundar.some((h) => h.z < d.bas + 34 && h.z > d.topp - 30);
    const flockar = [this.byglar, this.snoren, this.hjulen, ...this.grenar, ...this.kappar, this.strak];
    flockar.forEach((f) => f.borja());
    if (nara) {
      for (const h of d.hinder) if (h.typ === 'gren') [-1, 1].forEach((s, n) => {
        const id = `${h.z}${s}`, slog = (this.small[id] = Math.max(0, (this.small[id] ?? 0) - dt * 0.55)), x = d.x + s * GRENFOT, forbi = q.lage !== 'vantar' && z < h.z - 0.4 ? 1 : 0, a = -s * 0.5 * this.fjadrar(id, forbi, dt, 60, 7) + Math.sin(t * 1.1 + h.z + s) * 0.012 + Math.sin((1 - slog) * 26) * slog * slog * 0.22;
        this.grenar[n].lagg(h.z, new THREE.Matrix4().makeRotationZ(a).setPosition(x, q.hojd(h.z), h.z));
      });
      for (const h of d.hinder) if (h.typ === 'stolpe') {
        // Bygeln ligger en halv meter bakom hundarna. Den viker ner käppen framåt, och en bit bakom dem reser den sig igen.
        const ner = q.lage !== 'framme' && z + 0.75 < h.z && z + 5.5 > h.z, s = h.sida!, x = d.x + s * 1.02, a = Math.max(-1.42, -1.42 * this.fjadrar(`${h.z}`, ner ? 1 : 0, dt, ner ? 900 : 90, ner ? 46 : 5));
        this.kappar[s < 0 ? 0 : 1].lagg(h.z, new THREE.Matrix4().makeRotationX(a).setPosition(x, this.yta(x, h.z) + 0.06, h.z));
      }
      // Vindbyarna syns som stråk av snö som far tvärs över spåret, redan innan de kommer fram.
      const by = q.lage === 'aker' ? d.byar.find(([a, b]) => z < a + 10 && z > b) : undefined;
      if (by && this.blast < 0.05) this.hall = Math.sign(by[2]);
      const at = by && Math.sign(by[2]) === this.hall ? 1 : 0;
      this.blast += (at - this.blast) * Math.min(1, dt * 9);
      this.vagen += dt * 15;
      if (this.blast > 0.03) for (let i = 0; i < 34; i++) {
        const u = (slump(i, 3) * 15 + this.vagen * (0.8 + slump(i, 5) * 0.5)) % 15, x = this.hall * (u - 7.5), zz = z + 4 - ((slump(i, 7) * 21 + z * -1) % 21), ut = Math.sin((u / 15) * P);
        this.strak.lagg(zz, new THREE.Matrix4().makeScale((0.55 + slump(i, 9) * 0.6) * ut * this.blast, 0.055 * this.blast, 0.055 * this.blast).setPosition(d.x + x, q.hojd(zz) + 0.25 + slump(i, 11) * 2.3 + Math.sin(u * 0.9 + i) * 0.12, zz));
      }
      const lut = mot(q.forrLut, q.lut, andel), x = d.x + mot(q.forrX, q.x, andel), pa_ = q.lage !== 'framme';
      // De tomma byglarna hänger högt, på väg upp till vänster och ner till höger.
      const gung = (k: number) => Math.sin(t * 1.4 + k * 1.9) * 0.09, tom = (k: number, zg: number) => new V3(d.x + gung(k), linan(d, zg) - 1.75, zg + 0.25 + gung(k + 3));
      // Den som hundarna släpper svingar upp dit. Den hoppar aldrig.
      this.slappt = pa_ ? 0 : this.slappt < 0 ? 1 : Math.min(1, this.slappt + dt / 0.7);
      const upp_ = this.slappt * this.slappt * (3 - 2 * this.slappt), hallen = new V3(x, q.hojd(z) + 0.52 + (q.lage === 'vantar' ? Math.sin(t * 1.7) * 0.02 : 0), z + 0.55);
      if (this.slappt < 1) this.bygel(0, z - FORE, hallen.lerp(tom(0, z - FORE), upp_), mot(lut, gung(0) * 0.4, upp_));
      for (let k = -8; k <= 8; k++) {
        const upp = z - FORE + k * EMELLAN, ner = d.topp + d.bas - z + k * EMELLAN + 5;
        if (k !== 0 || this.slappt >= 1) if (upp < d.bas + M.nere - 1 && upp > d.topp + M.uppe + 1) this.bygel(0, upp, tom(k, upp), gung(k) * 0.4);
        if (ner < d.bas + M.nere - 1 && ner > d.topp + M.uppe + 1) this.bygel(M.retur, ner, new V3(d.x + M.retur + gung(k), linan(d, ner) - 1.75, ner - 0.2 + gung(k + 5)), gung(k) * 0.4, LANGS + gung(k + 2));
      }
      // Hjulen snurrar precis så fort som linan går.
      for (const zz of [d.bas + M.nere, d.topp + M.uppe]) this.hjulen.lagg(zz, new THREE.Matrix4().makeRotationY((z - d.bas) / M.hjul).setPosition(d.x + M.retur / 2, this.q.hojd(zz) + M.station - 0.2, zz));
      // Skorstenen puffar när maskinen går.
      this.gick += dt * (q.lage === 'aker' ? 3.4 : 0.5);
      if (this.gick > 1) { this.gick = 0; const [hx, hz] = M.hus; this.rok.puff([d.x + hx + 0.55, q.hojd(d.bas) + 3.4, d.bas + hz - 0.5], [0.25, 1.1, 0.1], 0.2, 1.8, 0.5, 2.8); }
    }
    for (const [n, vem] of (['skall', 'klibb'] as const).entries()) {
      const i = v.med(vem) as 0 | 1, h = v.hundar[i], [x, pz] = q.plats(i), visa = !film && q.lage === 'vantar' && h.ombord !== d.id, l = Math.hypot(h.x - x, h.z - pz), fram = q.framfor;
      this.ringar[n].rita(t, dt, { visa: visa && nara, nara: l < 1.3 });
      // På väg upp sitter knappen över hunden som ska hålla den nere: under en gren, när vännen svänger över och när bygeln håller på att tippa.
      const nu = !film && q.lage === 'aker' && !q.upp[n] && (Math.abs(q.lut) > 0.3 || (!!fram && ((fram.q.typ === 'gren' && fram.om < 1.05) || (fram.q.typ === 'stolpe' && fram.om < 1.1 && (fram.q.sida === 1 ? 1 : 0) !== n)))), K = this.knappar[vem];
      if (q.lage === 'vantar') K.g.position.set(x, q.hojd(pz) + 1.75, pz + 0.55);
      else K.g.position.set(d.x + mot(q.forrX, q.x, andel) - d.x + (n ? 1 : -1) * q.ut[n], q.hojd(z) + (n ? 2.45 : 2.1), z);
      K.rita(t, dt, (visa && l < 5) || nu, visa ? l < 1.3 : q.ner[n] > 0.5);
      // I vinden pekar en pil åt det håll hunden ska flytta sig för att bygeln ska bli rak.
      const by = q.vinden(q.z - 4), pil = this.pilar[n], dit = (n ? 1 : -1) * (q.jamnt(n, by) - q.ut[n]);
      pil.g.position.copy(K.g.position).y += 0.15;
      pil.rita(t, dt, !film && !nu && q.lage === 'aker' && Math.abs(by) > 0.45 && Math.abs(dit) > 0.22 && Math.sign(dit) === -Math.sign(by), dit > 0 ? -P / 2 : P / 2);
    }
    flockar.forEach((f) => f.klar());
  }
}
