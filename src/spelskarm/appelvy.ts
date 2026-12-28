import * as THREE from 'three';
import { INST } from '../installningar';
import type { Klot } from '../karaktarer/typ';
import { brus } from '../karaktarer/pals';
import { appeltradet, GRISEN, KORGEN, TRADET, TRAGET, type Appeltradet } from '../regler/appeltradet';
import { appeltrad, flack, KRONA } from './bondgard';
import { boll, cyl, farga, ihop, lada, malat, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { kropp, manga, ogonen, rena } from './gardsdjur';
import { bubbelyta } from './hund';
import { spela } from './inspelat';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { ljud } from './ljud';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { tassmarke, VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import { staket, stolpe } from './vallvy';
import type { Pensel, Varldsvy } from './varldsvy';

/**
 * Äppelträdet och grisen på Traktoråkern: staketet med hålet där suggan sover, trädet som skakar, äpplena, korgen på den lillas rygg och tråget.
 * Allt som rör sig läses ur reglerna i `appeltradet.ts`.
 */
type G = THREE.BufferGeometry;
const P = Math.PI, SKALA = 1.62, HY = '#f8bcb0', MORK = '#94683f', TRA = ['#b98d5c', '#a67a4c', '#c79b69'], LJUS = '#fff6e0', BLA = VEMFARG.skall, { appel: A } = INST;
/** Så länge dröjer det innan tänderna har tag i korgen, i sekunder. */
const HUGGET = 0.15;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (f: number) => { const q = klam(f); return q * q * (3 - 2 * q); }, mellan = (a: number, b: number, f: number) => a + (b - a) * f;

// ---------- Formerna ----------
/** Suggans kropp, utan ben, huvud och öron. Tittar åt +z. Magen är lerig av att ligga i jorden. */
function suggan(): G {
  const lista: Klot[] = [
    [[0, 0.62, -0.46], [0, 0.64, 0.34], 0.46, 0.43, 0.2], [[0.15, 0.62, -0.58], [0.15, 0.62, -0.58], 0.34, 0.34, 0.16], [[0, 0.5, -0.14], [0, 0.48, 0.14], 0.47, 0.44, 0.2],
    [[0.2, 0.5, 0.42], [0.2, 0.42, 0.42], 0.22, 0.17, 0.12], [[0.23, 0.5, -0.52], [0.23, 0.42, -0.52], 0.25, 0.2, 0.12],
  ];
  const g = kropp(lista, 0.075, (x, y, z) => (y < 0.34 + (brus(x * 3 + 5, y * 3, z * 3) - 0.5) * 0.6 ? MORK : brus(x * 2.4, y * 2.4, z * 2.4 + 7) > 0.68 ? '#f2a096' : HY));
  const knorr = rena(ror(Array.from({ length: 15 }, (_, i): P3 => { const a = (i / 14) * 3.6 * P; return [Math.sin(a) * 0.075, 0.84 + Math.cos(a) * 0.075, -0.93 - i * 0.015]; }), 0.028, '#ef9a90', 30, 6));
  return ihop([g, knorr]);
}
/** Ett ben med origo i höften. */
const benet = (): G => ihop([rena(pa(cyl(0.15, 0.115, 0.3, '#f3aea2', 12), 0, -0.17, 0)), rena(pa(cyl(0.115, 0.135, 0.12, '#5b3f3a', 10), 0, -0.36, 0.012))]);
/** Huvudet har origo i nacken. Öronen och ögonen är egna delar. */
function huvudet(): G {
  const nos: Klot[] = [[[0, 0.03, 0.06], [0, -0.03, 0.34], 0.29, 0.21, 0.1], [[0.14, -0.07, 0.2], [0.14, -0.07, 0.2], 0.17, 0.17, 0.08], [[0, -0.04, 0.44], [0, -0.05, 0.56], 0.145, 0.145, 0.06]];
  return ihop([
    kropp(nos, 0.055, (x, y, z) => (z > 0.63 ? '#ee8f88' : brus(x * 3 + 2, y * 3, z * 3) > 0.7 ? '#f2a096' : HY)),
    ...[-1, 1].map((s) => rena(pa(boll(0.034, '#a3524c', 7), s * 0.055, -0.04, 0.7, [0, 0, 0], [0.8, 1.25, 0.5]), false)),
    rena(ror([[-0.13, -0.17, 0.42], [0, -0.23, 0.47], [0.13, -0.17, 0.42]], 0.016, '#a3524c', 8, 5), false), ...[-1, 1].map((s) => rena(pa(boll(0.07, '#f59a92', 8), s * 0.24, -0.06, 0.2, [0, s * 0.9, 0], [1, 0.8, 0.35]), false)),
  ]);
}
/** De stora hängande öronen, i ett stycke som fälls upp när hon vaknar. Origo där de sitter fast. */
const oronen = (): G => ihop([-1, 1].flatMap((s) => [rena(pa(boll(0.2, '#f0a298', 12), s * 0.23, -0.02, 0.15, [0.32, s * 0.35, -s * 0.38], [0.78, 0.22, 1.15])), rena(pa(boll(0.13, '#e58c84', 10), s * 0.235, -0.052, 0.17, [0.32, s * 0.35, -s * 0.38], [0.75, 0.2, 1.1]), false)]));
/** Slutna ögon: två bågar. */
const locken = (): G => ihop([-1, 1].map((s) => rena(ror([[s * 0.07, 0.125, 0.345], [s * 0.14, 0.08, 0.35], [s * 0.215, 0.11, 0.295]], 0.02, '#4a2c30', 6, 5), false)));
/** Ett äpple med skaft och ett blad. Origo i mitten. */
const applet = (): G => ihop([
  rena(svarv([[0, -0.15], [0.07, -0.18], [0.14, -0.14], [0.19, -0.02], [0.195, 0.07], [0.15, 0.155], [0.08, 0.17], [0, 0.12]], '#e23b2e', 14)), rena(pa(boll(0.06, '#ff8d72', 7), -0.1, 0.06, 0.13, [0, 0, 0], [0.8, 1.3, 0.5]), false),
  rena(ror([[0, 0.12, 0], [0.01, 0.2, 0], [0.04, 0.27, 0]], 0.02, '#6b4a2c', 4, 5), false), rena(pa(boll(0.085, '#79b44a', 7), 0.11, 0.23, 0, [0, 0, -0.5], [1.2, 0.3, 0.7]), false),
]);
/** Så sitter korgen på ryggen: lite mindre än på marken, långt bak och bakåtlutad, så att nacken går fri även när hunden tittar upp eller skäller. `vaja` är hur mycket den ger efter när huvudet böjs bakåt. */
const PA_RYGGEN = { z: -0.28, storlek: 0.7, lut: 0.24, vaja: 0.13 };
/** En flätad korg med ett blått band med prickar, och remmen som sitter runt magen på den som bär den. Remmen sitter framför korgen, där hunden är tjockast. Står korgen på marken är remmen under jorden. */
const korgen = (): G => {
  const { h, r } = KORGEN, vid = (y: number) => r * (0.76 + 0.2 * (y / h));
  return ihop([
    svarv([[0, 0.02], [vid(0) - 0.02, 0.02], [vid(h) - 0.03, h], [vid(h) - 0.07, h], [vid(0) - 0.07, 0.07], [0, 0.07]], '#8a5f38', 20),
    ...Array.from({ length: 5 }, (_, i) => { const y = 0.04 + i * 0.075; return i === 2 ? pa(cyl(vid(y) + 0.035, vid(y) + 0.025, 0.1, BLA, 24), 0, y + 0.005, 0) : pa(ring(vid(y), 0.042, TRA[i % 3], P * 2, [6, 22]), 0, y, 0, [P / 2, 0, 0]); }),
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * P * 2; return pa(boll(0.026, LJUS, 6), Math.cos(a) * (vid(0.19) + 0.035), 0.195, Math.sin(a) * (vid(0.19) + 0.035)); }),
    ...[-1, 1].map((s) => pa(ring(0.075, 0.022, TRA[1], P, [5, 12]), s * (r - 0.02), h - 0.01, 0, [0, P / 2, 0])), pa(ring(0.31, 0.045, BLA, P * 2, [5, 24]), 0, -0.32, 0.1, [PA_RYGGEN.lut, 0, 0], [1, 1, 1.6]),
  ]);
};
/** Tråget med halm i, och en plats på framsidan för varje äpple. */
function traget(): G[] {
  const { b, d, h } = TRAGET, tra = (i: number) => TRA[i % 3];
  return [
    ...[-1, 1].flatMap((s) => [pa(lada(b, h * 0.52, 0.09, tra(s + 1), 0.03), 0, h * 0.72, s * (d / 2 - 0.02), [s * 0.12, 0, 0]), pa(lada(b, h * 0.5, 0.09, tra(s + 3), 0.03), 0, h * 0.27, s * (d / 2 - 0.09), [s * 0.12, 0, 0]), pa(lada(0.12, h + 0.08, d + 0.04, '#8f653c', 0.03), s * (b / 2), h / 2, 0), pa(lada(0.24, 0.16, d + 0.24, '#8f653c', 0.04), s * (b / 2 - 0.25), 0.06, 0)]),
    pa(lada(b - 0.1, 0.1, d - 0.16, '#e6c469', 0.04), 0, h * 0.72, 0),
    ...Array.from({ length: 22 }, (_, i) => pa(cyl(0.014, 0.014, 0.42, ['#f2d680', '#d8b04c'][i % 2], 4), (slump(i, 1) - 0.5) * (b - 0.4), h * 0.8, (slump(i, 2) - 0.5) * (d - 0.3), [P / 2 + (slump(i, 3) - 0.5) * 0.4, 0, slump(i, 4) * P])),
  ];
}

// ---------- I världen ----------
class Akerbild {
  private q: Appeltradet;
  private rot = new THREE.Group();
  private gris = new THREE.Group();
  private bal = new THREE.Group();
  private huvud = new THREE.Group();
  private oron: THREE.Object3D;
  private ogon: THREE.Mesh;
  private lock: THREE.Mesh;
  private bubbla = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), bubbelyta);
  private ben;
  private trad: THREE.Object3D;
  private applen;
  private marken: THREE.InstancedMesh;
  private korg: THREE.Object3D;
  private ringar;
  private pil = new Visare('skall');
  private knapp = new Handlingsknapp('skall', 0.8);
  /** Hur långt korgen har kommit från marken upp på ryggen, 0–1, och varifrån. */
  private uppe = 0;
  /** Var varje äpple i korgen kom ifrån, och hur länge sedan. */
  private fangade: { fran: THREE.Vector3; tid: number }[] = [];
  /** Äpplena i tråget, och hur länge hon har ätit. */
  private itraget = 0;
  private atit = 0;
  private gick = 0;
  private sag = -1;
  private spratt = 0;
  private forrSkak = 9;
  private forrVaken: number;

  constructor(private vy: Varldsvy, { stort, smatt }: Pensel) {
    const q = (this.q = appeltradet(vy.v)), z = GRISEN.z, B = GRISEN.hal / 2 + 0.16;
    this.forrVaken = q.gris.vaken;
    // ---------- Det som står still ----------
    stort(z, ...staket([-16.4, z], [-B, z], 11, false), ...staket([B, z], [16.2, z], 12).slice(2), ...[-1, 1].flatMap((s) => stolpe(2.55, 0.19, '#d8453a', '#fff3dc', 14).map((g) => pa(g, s * B, 0, z))));
    // Grinden har hon gått rakt igenom. Bitarna ligger kvar i den upptrampade jorden.
    const jord = new THREE.Mesh(ihop([farga(flack([-1.7, 1.9, z - 1.1, z + 1.3], 0.7, 0.012, 5), '#c39a68'), farga(flack([-1.2, 1.5, z - 0.7, z + 0.9], 0.5, 0.018, 9), '#8d6238')]), malat);
    jord.receiveShadow = true;
    vy.rot.add(jord);
    vy.bitar.push({ g: jord, z, d: 4 });
    stort(z + 1.5, ...([[-1.55, 1.55, 0.5, 1.1], [-0.4, 1.95, -0.25, 0.8], [1.9, 1.35, 0.9, 1.2], [1.2, 1.9, 2.7, 0.7]] as const).map(([x, dz, v, l], i) => pa(lada(l, 0.07, 0.19, ['#fff3dc', '#d8453a'][i % 2], 0.02), x, 0.035, z + dz, [0, v, 0])));
    stort(TRAGET.z, ...traget().map((g) => pa(g, TRAGET.x, 0, TRAGET.z)));
    for (let i = 0; i < 14; i++) { const a = slump(i, 5) * P * 2, r = 0.5 + slump(i, 6) * 1.6; smatt(TRADET.z, pa(boll(0.09, ['#79b44a', '#a9d264', '#d8c24a'][i % 3], 5), TRADET.x + Math.cos(a) * r, 0.02, TRADET.z + Math.sin(a) * r, [0, i, 0], [1.4, 0.2, 0.8])); }

    // ---------- Trädet ----------
    // Fler äpplen på sidan mot kameran, så att det syns vad det är för ett träd.
    const fram = ([[-1.75, 3.55, 1.05], [-1.15, 4.25, 1.2], [-0.45, 3.2, 1.98], [0.35, 4.05, 1.62], [0.95, 3.35, 1.75], [1.7, 4.1, 1.25], [1.95, 3.3, 0.95], [-0.25, 5.05, 1.3], [0.85, 5.1, 1.05], [-1.9, 4.45, 0.7], [-1.15, 3.1, 1.15]] as const).map(([x, y, z], i) => pa(boll(0.19, i % 4 ? '#e23b2e' : '#f0573a', 10), x, y, z, [0, 0, 0], [1, 0.92, 1]));
    this.trad = vy.lagg(sak(ihop([...appeltrad().slice(0, -3), ...fram]), 0.05), TRADET.x, 0, TRADET.z);
    vy.skymmare.push({ x: TRADET.x, z: TRADET.z, ...KRONA });
    vy.bitar.at(-1)!.d = 4;

    // ---------- Suggan ----------
    const o = (g: G) => utanSkugga(sak(g, 0.034));
    this.oron = o(oronen());
    this.oron.position.set(0, 0.2, 0.06);
    this.ogon = new THREE.Mesh(ihop(ogonen(0.155, 0.135, 0.31, 0.078)), malat);
    this.lock = new THREE.Mesh(locken(), malat);
    this.bubbla.position.set(0.07, -0.03, 0.72);
    this.bubbla.renderOrder = 3;
    this.huvud.add(sak(huvudet(), 0.034), this.oron, this.ogon, this.lock, this.bubbla);
    this.bal.add(sak(suggan(), 0.036), this.huvud);
    this.gris.scale.setScalar(SKALA);
    this.gris.add(this.bal);
    this.ben = manga(vy, benet(), 4, 0.034);

    // ---------- Äpplena, märkena där de landar och korgen ----------
    this.applen = manga(vy, applet(), 24, 0.03);
    this.applen.m.setColorAt(0, new THREE.Color('#ffffff'));
    this.marken = new THREE.InstancedMesh(tassmarke('skall', 1.35), malat, 4);
    this.korg = utanSkugga(sak(korgen(), 0.03));
    this.korg.name = 'korgen';
    this.rot.add(this.gris, this.ben.m, this.ben.k, this.applen.m, this.applen.k, this.marken, this.korg);
    this.ben.m.castShadow = false;
    for (const m of [this.ben.m, this.ben.k, this.applen.m, this.applen.k, this.marken]) m.frustumCulled = false;
    this.marken.receiveShadow = true;
    vy.lagg(this.rot, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: GRISEN.z, d: 5 });

    this.ringar = { trad: vy.ring(1.4, 'klibb', 'klick', TRADET.x, 0.05, TRADET.z), korg: vy.ring(0.72, 'skall', 'klick', KORGEN.x, 0.05, KORGEN.z), trag: vy.ring(1.75, 'skall', 'klick', TRAGET.x, 0.05, TRAGET.z) };
    vy.lagg(this.pil.g, TRAGET.x, 2.2, TRAGET.z);
    vy.lagg(this.knapp.g, TRAGET.x, 1.9, TRAGET.z);
    this.uppe = q.bar === null ? 0 : 1;
    if (q.klar) this.atit = 99;
  }

  private o = new THREE.Object3D();
  private p = new THREE.Vector3();
  private m = new THREE.Matrix4();
  private farg = new THREE.Color();

  rita({ hundar }: Bilden, t: number, dt: number) {
    // När hundarna har gått vidare ligger allt det här bakom kameran.
    if (this.vy.v.hundar.every((h) => h.z < GRISEN.z - 11)) this.rot.visible = this.trad.visible = false;
    if (!this.rot.visible) return;
    this.sug(t, dt);
    this.tradet(t);
    this.korgen(hundar, dt);
    this.applena(t, dt);
    const { q, vy, ringar: r } = this, visa = !q.klar && !vy.film, liten = (k: { storlek: string }) => k.storlek === 'liten';
    r.trad.rita(t, dt, { visa: visa && !q.full, nara: vy.lockar(TRADET.x, TRADET.z, A.nara + 0.6, (k) => !liten(k)) });
    r.korg.rita(t, dt, { visa: visa && q.bar === null, nara: vy.lockar(q.korg.x, q.korg.z, 3, liten) });
    const framme = vy.lockar(TRAGET.x, TRAGET.z, A.vidTraget, liten), dit = visa && q.full && !q.tommer;
    r.trag.rita(t, dt, { visa: dit, nara: framme });
    this.pil.rita(t, dt, dit && !framme);
    this.knapp.rita(t, dt, dit && framme);
  }

  /** Hon sover med huvudet mot marken, vaknar av lukten, reser sig, lunkar till tråget och äter. */
  private sug(t: number, dt: number) {
    const { q, vy, gris: r, bal, huvud } = this, g = q.gris, s = 1 - mjuk(g.upp), nara = klam(1 - (Math.min(...vy.v.hundar.map((h) => Math.hypot(h.x - g.x, h.z - g.z))) - 5) / 11);
    const andas = Math.sin(t * 1.7), sover = g.vaken <= 0;
    r.position.set(g.x, 0, g.z);
    r.rotation.y = g.v;
    // Magen gungar till när någon studsar på den.
    const gung = g.studs * Math.sin(g.studs * 34) * 0.22;
    this.gick += g.fart * dt * 3.1;
    const gar = klam(g.fart / A.gar), bob = Math.abs(Math.sin(this.gick)) * 0.045 * gar;
    bal.position.y = -0.27 * s + bob;
    bal.rotation.set(0, 0, -0.3 * s + Math.sin(this.gick) * 0.05 * gar);
    bal.scale.set(1 + s * (0.02 * andas + gung), 1 + s * (0.045 * andas - gung * 1.3), 1);

    // Huvudet: ner i jorden, upp och vädra, rakt fram, och till sist ner i tråget.
    const vadrar = sover ? 0 : mjuk((g.vaken - 0.25) * 3) * (1 - mjuk(g.upp)), ater = mjuk(g.ater), tuggar = ater * (this.itraget > 0 || this.atit > 90 ? 1 : 0.4);
    huvud.position.set(0, 0.72 - 0.1 * s, 0.5);
    huvud.rotation.set((sover ? 0.42 + 0.03 * andas : 0) + vadrar * (-0.42 + 0.12 * Math.sin(t * 13)) + ater * (0.78 + 0.13 * Math.sin(t * 8.5) * tuggar) + bob * 1.4, -0.75 * s * (vadrar ? 0.8 : 1) + Math.sin(this.gick * 0.5) * 0.06 * gar, s * (1 - vadrar) * 0.18);
    this.oron.rotation.x = 0.28 * (1 - mjuk(g.vaken * 2)) - 0.8 * mjuk(g.vaken * 2) + 0.16 * Math.abs(Math.sin(this.gick)) * gar + 0.1 * vadrar * Math.sin(t * 17) + (sover && Math.sin(t * 0.9) > 0.96 ? 0.2 * Math.sin(t * 40) : 0);
    const blund = g.vaken < 0.3 || (ater > 0.9 && Math.sin(t * 0.7) > 0.2);
    this.lock.visible = blund;
    this.ogon.visible = !blund;
    // Bubblan ur trynet växer när hon andas ut och spricker när hon vaknar.
    const stor = sover ? 0.05 + 0.19 * (0.5 - 0.5 * andas) : 0;
    this.bubbla.visible = stor > 0;
    this.bubbla.scale.setScalar(Math.max(0.001, stor));
    this.bubbla.position.z = 0.71 + stor * 0.8;
    if (!sover && this.forrVaken <= 0) {
      const p = this.bubbla.getWorldPosition(this.p);
      vy.puff(p.x, p.y, p.z, '#e4f9fd', 5, 1.6);
    }
    this.forrVaken = g.vaken;

    r.updateMatrixWorld(true);
    for (let i = 0; i < 4; i++) {
      const fram = i > 1, sida = i % 2 ? 1 : -1, o = this.o;
      // Hakan vilar på frambenen när hon sover.
      o.position.set(sida * (fram ? mellan(0.21, 0.07, s) : 0.21), 0.42 + bob * 0.5 - (fram ? 0.27 : 0.17) * s, fram ? 0.44 : -0.52);
      // Hopfällda längs marken när hon ligger, och två och två i takt när hon går.
      o.rotation.set(-1.42 * s + Math.sin(this.gick + (i === 0 || i === 3 ? 0 : P)) * 0.62 * gar, 0, sida * (fram ? 0.1 : 0.35) * s);
      o.scale.setScalar(1);
      o.updateMatrix();
      this.ben.m.setMatrixAt(i, this.m.multiplyMatrices(r.matrixWorld, o.matrix));
    }
    this.ben.m.instanceMatrix.needsUpdate = true;

    // Snarkningarna, stegen och tuggandet.
    const varv = Math.floor((t * 1.7 + P / 2) / (2 * P));
    if (sover && nara > 0.02 && varv !== this.sag) spela('snark', { nr: varv % 2, styrka: 0.34 * nara, fart: 1.2, slump: 0.03 });
    this.sag = varv;
    if (gar > 0.3 && Math.sin(this.gick) * Math.sin(this.gick - g.fart * dt * 3.1) < 0) ljud.tass('jord', false, 0.55 * nara), vy.puff(g.x, 0.1, g.z, '#b98a5c', 2, 1);
    if (g.ater >= 1 && this.itraget > 0 && this.atit < 90) {
      const forr = Math.floor(this.atit / 0.85);
      this.atit += dt;
      if (Math.floor(this.atit / 0.85) === forr) return;
      this.itraget--;
      ljud.mums();
      vy.puff(TRAGET.x + (this.itraget - 2) * 0.36, 0.85, TRAGET.z, '#fff3c9', 4, 1.6);
    }
  }

  private tradet(t: number) {
    const { q, vy, trad } = this, k = Math.exp(-q.skak * 3.6) * (q.skak < 2 ? 1 : 0);
    trad.rotation.set(Math.sin(q.skak * 24) * 0.05 * k, 0, Math.cos(q.skak * 21) * 0.045 * k * (q.skak > 0 ? 1 : 0) + Math.sin(t * 0.9) * 0.004);
    trad.scale.set(1 + 0.03 * k * Math.sin(q.skak * 30), 1 - 0.03 * k * Math.sin(q.skak * 30), 1);
    if (q.skak < this.forrSkak) {
      for (let i = 0; i < 9; i++) { const a = slump(i, Math.floor(t * 7)) * P * 2; vy.kasta(TRADET.x + Math.cos(a) * 1.7, 2.9 + slump(i, 8) * 1.4, TRADET.z + Math.sin(a) * 1.7 + 0.6, Math.cos(a) * 1.6, 0.6, Math.sin(a) * 1.6 + 0.6, ['#79b44a', '#a9d264', '#4f8f3a'][i % 3], 0.9); }
      vy.puff(TRADET.x, 0.9, TRADET.z + 0.6, '#c9a883', 4, 1.3);
    }
    this.forrSkak = q.skak;
  }

  /** På marken eller på ryggen. Hunden hugger i kanten med tänderna, och först när de har slagit ihop (`HUGGET`) slänger den upp korgen. */
  private korgen(hundar: Bilden['hundar'], dt: number) {
    const { q, korg } = this, bar = q.bar;
    this.hugget = bar === null ? 0 : this.hugget + dt;
    this.uppe = klam(this.uppe + (bar === null ? -dt : this.hugget > HUGGET ? dt : 0) / 0.32);
    const f = mjuk(this.uppe), vem = bar ?? this.sist, h = hundar[vem].f;
    this.sist = vem;
    korg.position.set(q.korg.x, 0, q.korg.z);
    korg.rotation.set(0, 0.4, 0);
    if (f > 0) {
      h.g.updateMatrixWorld();
      const tipp = q.tommer ? Math.sin(klam(q.tommer / A.tommer) * P) * 0.95 : 0;
      h.g.localToWorld(this.p.set(0, KORGEN.rygg, PA_RYGGEN.z - (Math.max(0, -0.1 - h.huvud.rotation.x) + tipp * 0.7) * PA_RYGGEN.vaja));
      korg.position.lerp(this.p, f).y += Math.sin(f * P) * 0.5;
      korg.rotation.set(h.g.rotation.x + tipp - PA_RYGGEN.lut * f, mellan(0.4, h.g.rotation.y, f), h.g.rotation.z, 'YXZ');
    }
    korg.scale.setScalar(mellan(1, PA_RYGGEN.storlek, f));
    korg.updateMatrixWorld();
  }
  private sist: 0 | 1 = 0;
  private hugget = 0;

  private applena(t: number, dt: number) {
    const { q, vy, applen: { m }, o, p } = this;
    let n = 0;
    for (const w of this.marke) w.kvar = false;
    const satt = (x: number, y: number, z: number, s = 1, vrid = 0, lut = 0, dov = 1, platt = 1) => {
      o.position.set(x, y, z);
      o.rotation.set(lut, vrid, lut * 0.6);
      o.scale.set(s, s, s * platt);
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n++, this.farg.setScalar(dov));
    };
    // De nya i korgen flyger ner i den.
    const nya = q.applen.filter((a) => a.lage === 'korg');
    while (this.fangade.length < q.antal) { const a = nya.at(-(q.antal - this.fangade.length)); this.fangade.push({ fran: new THREE.Vector3(a?.x ?? q.korg.x, a?.y ?? 0.5, a?.z ?? q.korg.z), tid: a ? 0 : 9 }); }
    if (!q.antal && this.fangade.length && !q.tommer) (this.fangade.length = 0), q.klar && ((this.itraget = A.antal), (this.atit = 0));
    this.fangade.forEach((a, i) => {
      a.tid += dt;
      const lager = i > 2 ? 1 : 0, v = (i / (lager ? 2 : 3)) * P * 2 + i, r = lager ? 0.1 : 0.15;
      this.korg.localToWorld(p.set(Math.cos(v) * r, 0.24 + lager * 0.17, Math.sin(v) * r));
      const f = mjuk(a.tid / 0.16), u = klam((q.tommer - 0.12 - i * 0.07) / 0.34), x = mellan(a.fran.x, p.x, f), y = mellan(a.fran.y, p.y, f), z = mellan(a.fran.z, p.z, f), [tx, ty, tz] = this.plats(i);
      satt(mellan(x, tx, u), mellan(y, ty, u) + Math.sin(u * P) * 0.75, mellan(z, tz, u), mellan(1, 0.57, Math.max(f - u, 0)), i * 1.7, u * 5);
    });
    for (const a of q.applen) {
      if (a.lage === 'korg') continue;
      const hanger = a.lage === 'faller' && a.tid < A.darrar, w = hanger ? klam(a.tid / A.darrar) : 0;
      if (a.tid < 0) { satt(a.x, a.y, a.z); continue; }
      satt(a.x + (hanger ? Math.sin(t * 46) * 0.05 * w : 0), a.y + (a.lage === 'faller' ? a.vy * INST.steg * (1 - vy.andel) : 0), a.z, 1, a.dit[0] * 3, a.lage === 'mark' ? 0.5 + (a.x + a.z) * 2.2 : hanger ? Math.sin(t * 40) * 0.25 * w : a.tid * 1.6);
      if (a.lage !== 'faller') continue;
      // En tass i den lillas färg växer fram där äpplet kommer att landa.
      const f = klam(a.tid / (A.darrar + 0.9)), ledig = this.marke.find((k) => k.vem === a) ?? this.marke.find((k) => !k.s);
      if (ledig) Object.assign(ledig, { vem: a, kvar: true, x: TRADET.x + a.dit[0], z: TRADET.z + a.dit[1], s: Math.max(0.001, mjuk(f * 3) * (1.25 - 0.25 * f)) });
    }
    // När äpplet är taget eller har landat krymper tassen bort, den försvinner aldrig i en enda bild.
    let tass = 0;
    for (const w of this.marke) {
      if (!w.kvar) (w.vem = null), (w.s = Math.max(0, w.s - dt / 0.16));
      if (!w.s) continue;
      o.position.set(w.x, 0.035, w.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(w.s, 1, w.s);
      o.updateMatrix();
      this.marken.setMatrixAt(tass++, o.matrix);
    }
    for (let i = 0; i < this.itraget; i++) satt(...this.plats(i), 0.9, i * 2.1, 0.3);
    // Ett äpple i trä på tråget för varje som behövs. De tänds när äpplena hamnar i korgen.
    const tanda = q.klar ? A.antal : q.antal;
    this.spratt = Math.max(0, this.spratt - dt * 3);
    if (tanda > this.tanda) this.spratt = 1;
    this.tanda = tanda;
    for (let i = 0; i < A.antal; i++) { const ny = i === tanda - 1 ? this.spratt : 0; satt(TRAGET.x + (i - (A.antal - 1) / 2) * 0.44, 0.36 + Math.abs(Math.sin(ny * P)) * 0.12, TRAGET.z + TRAGET.d / 2 + 0.03, 0.86 + ny * 0.3, 0, 0, i < tanda ? 1.08 : 0.3, 0.35); }
    m.count = this.applen.k.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    this.marken.count = tass;
    this.marken.instanceMatrix.needsUpdate = true;
  }
  /** Tassarna där äpplena landar: vilket äpple de hör till och hur stora de är just nu. */
  private marke = Array.from({ length: 4 }, () => ({ vem: null as object | null, kvar: false, x: 0, z: 0, s: 0 }));
  private tanda = 0;
  /** Var äpple nummer i ligger i tråget. */
  private plats(i: number): [number, number, number] {
    return [TRAGET.x + (i - 2) * 0.4, 0.6 + (i % 2) * 0.05, TRAGET.z + (i % 2 ? 0.1 : -0.1)];
  }
}

const bilder = new WeakMap<Varldsvy, Akerbild>();
export const akervyn: Kapitelvy = {
  bygg: (vy, _b, pensel) => void bilder.set(vy, new Akerbild(vy, pensel)),
  rita: (vy, bild, t, dt) => bilder.get(vy)?.rita(bild, t, dt),
};
