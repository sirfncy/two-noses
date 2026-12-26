import * as THREE from 'three';
import { INST } from '../installningar';
import { NOS, type Hajen } from '../regler/hajen';
import { kortast } from '../regler/simning';
import type { Handelse } from '../regler/varld';
import type { Bubbelrida } from './bubbelrida';
import type { Bubblor } from './bubblor';
import { sak } from './former';
import { Hajform, type Hajrorelse } from './hajform';
import { Flock, ihav } from './havsfarg';
import type { Hund } from './hund';
import { sjostjarna } from './korall';
import { Visare } from './pilar';
import type { Sandmoln } from './sandmoln';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const { sin, cos, PI, max, min, abs, exp } = Math, V3 = THREE.Vector3, J = INST.hav.haj;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };

/** Var hajen är i bilden, åt vilket håll den tittar och hur fort den simmar. */
interface Lage { x: number; y: number; z: number; kurs: number; lutning: number; fart: number }
/** Så mycket flyttas en skugga på botten för varje meter som något är högre upp. Solen står likadant i hela kapitlet. */
const SKUGGA = [14 / 34, -20 / 34] as const;
/**
 * Förvarningarna. Först glider bara en stor skugga över sanden, långt innan någon har sett hajen. Den andra gången går den ett varv runt hundarna, för då bär de en pärla som lyser.
 * Den tredje gången drar den förbi där rockan vilar. vid: så långt ska hundarna ha kommit, och bortom slut är det för sent.
 */
const VARNAR = [
  { vid: -13, slut: -30, tid: 6.6, hojd: 15, vag: [[-23, -31], [-9, -27], [4, -22], [23, -26]] },
  { vid: -127, slut: -146, tid: 9.5, hojd: 15, vag: [[23, -145], [9, -138], [-2, -131], [-8, -135], [-4, -142], [6, -141], [9, -132], [-4, -126], [-24, -132]] },
  { vid: -386, slut: -398, tid: 7, hojd: 15, vag: [[-24, -404], [-9, -400], [3, -396], [23, -402]] },
] as const;

/** Hajen i bild: hur den simmar, blänger, slukar, rapar och sitter fast. Var den är bestämmer reglerna. */
export class Hajvy {
  private form = new Hajform();
  private p = new V3(0, -50, 0);
  private r: Hajrorelse = { slag: 0.4, fas: 0, svang: 0, gap: 0, falld: 0, bula: 0, bulaVid: 0, nick: 0, bryn: -0.6, oga: 0.9, blick: [0, 0], skel: 0, kinder: 0 };
  private kurs = 0;
  private lutning = 0;
  private stjarna;
  private yrsel;
  private knappar = (['skall', 'klibb'] as const).map((vem) => new Handlingsknapp(vem, 0.5));
  private pilar = (['skall', 'klibb'] as const).map((vem) => new Visare(vem));
  private ring;
  private varnat: boolean[];
  private varning: { n: number; t: number; vag: THREE.CatmullRomCurve3 } | null = null;
  /** Hur hårt det skakar just nu, när den slår i något. */
  private skak = 0;
  /** Skuggan som fiskarna är rädda för: platsen på botten, och hur långt den når. */
  readonly skramd = new THREE.Vector4(0, 0, 0, 0);

  constructor(private vy: Varldsvy, private haj: Hajen, private bubblor: Bubblor, private moln: Sandmoln, private rida: Bubbelrida) {
    vy.rot.add(this.form.g);
    // Sjöstjärnan sätter sig på nosen. Den har alla fem armarna runt den, som en röd näsa.
    this.stjarna = ihav(sak(sjostjarna(0.5, '#ff7d5c'), 0.04), 0.04);
    this.stjarna.rotation.order = 'YXZ';
    this.yrsel = new Flock(sjostjarna(0.17, '#ffd24d').rotateX(PI / 2), 5, 0.03);
    this.yrsel.g.visible = false;
    vy.rot.add(this.stjarna, this.yrsel.g, ...this.knappar.map((q) => q.g), ...this.pilar.map((q) => q.g));
    this.ring = vy.ring(1.05, 'alla', 'flera', 0, 0.06, haj.p.springa.z - 1.55, J.klams.sparkar * 2);
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    this.varnat = VARNAR.map((q) => z < q.vid);
  }

  /** Var hajen är i bilden. */
  get plats() {
    return this.form.g.position;
  }
  /** Vägen in för slangen till den som är svald: strax utanför tänderna, över läppen och in i munnen. */
  slangen(i: 0 | 1): THREE.Vector3[] | null {
    if (!this.haj.borta(i)) return null;
    const x = i ? 0.24 : -0.24;
    return [new V3(x, -0.4, 2.8), new V3(x, -0.3, 2.42), new V3(x * 0.8, -0.12, 1.3)].map((p) => this.form.g.localToWorld(p));
  }
  handelse(h: Handelse) {
    const { bubblor, moln, haj } = this, { x, y, z } = h, S = haj.p.springa.z;
    if (h.typ === 'hav:hugger') bubblor.moln(x, y, z, 14, 0.2, 2.4), (this.skak = 0.5);
    else if (h.typ === 'hav:utfall') bubblor.moln(x, y, z - 0.3, 22, 0.2, 2.6), (this.skak = 0.8);
    else if (h.typ === 'hav:rusar') bubblor.moln(x, y, z + 1.5, 16, 0.18, 1.6), moln.runt(x, 0.3, z + 2, 6, 1.6, 0.6);
    else if (h.typ === 'hav:takt') for (const o of this.vy.v.hundar) bubblor.moln(o.x, o.y + 0.4, o.z + 0.7, 5, 0.13, 0.8, 0.4);
    else if (h.typ === 'hav:smack' || h.typ === 'hav:bonk') bubblor.moln(x, y, z, 12, 0.16, 2), (this.skak = 1);
    else if (h.typ === 'hav:gulp') bubblor.moln(x, y, z, 8, 0.12, 1);
    else if (h.typ === 'hav:rapar') { for (let i = 0; i < 34; i++) bubblor.ny(x + (Math.random() - 0.5) * 1.4, y + (Math.random() - 0.4), z + i * 0.13, 0.12 + Math.random() * 0.4, 2.6, 0.9); }
    else if (h.typ === 'hav:klams') bubblor.moln(x, y, z + 0.4, 10, 0.12, 1), moln.runt(x, 0.3, z + 0.6, 5, 1.2, 0.5);
    else if (h.typ === 'hav:spark') bubblor.moln(x, y - 0.4, z + 1, 8, 0.12, 1.4);
    else if (h.typ === 'hav:plopp') bubblor.moln(x, y, z, 18, 0.17, 2.4);
    else if (h.typ === 'hav:hugg') { this.skak = 1.4; moln.runt(0, 0.4, S - 1.2, 9, 2.6, 0.7, 1.7); bubblor.moln(0, 1.8, S - 1.8, 16, 0.2, 2.6); }
    else if (h.typ === 'hav:klapp') bubblor.moln(x, y, z - 1, 5, 0.1, 1);
    else if (h.typ === 'hav:nyser') { for (let i = 0; i < 22; i++) bubblor.ny(x + (Math.random() - 0.5) * 1.2, y + (Math.random() - 0.5), z - i * 0.14, 0.05 + Math.random() * 0.12, 2.2, 0.6); this.skak = 0.8; }
  }

  /** Förvarningarna: var hajen är just nu, eller null när den inte syns till. */
  private varna(z: number, dt: number): Lage | null {
    if (!this.varning) {
      const n = VARNAR.findIndex((q, i) => !this.varnat[i] && z < q.vid);
      if (n < 0) return null;
      this.varnat[n] = true;
      const q = VARNAR[n], [sx, sz] = SKUGGA;
      if (z < q.slut) return null;
      this.varning = { n, t: 0, vag: new THREE.CatmullRomCurve3(q.vag.map(([a, b]) => new V3(a - sx * q.hojd, q.hojd || 4.7, b - sz * q.hojd))) };
    }
    const { n, vag } = this.varning, q = VARNAR[n], f = (this.varning.t += dt) / q.tid;
    if (f >= 1) return (this.varning = null);
    const p = vag.getPointAt(f), d = vag.getTangentAt(f);
    if (q.hojd) this.skramd.set(p.x + SKUGGA[0] * q.hojd, 0, p.z + SKUGGA[1] * q.hojd, 6.5);
    return { x: p.x, y: p.y + 0.2 * sin(f * 9), z: p.z, kurs: Math.atan2(d.x, d.z), lutning: 0, fart: vag.getLength() / q.tid };
  }

  rita(t: number, dt: number, hundar: readonly Hund[]) {
    const { vy, haj, r, form, p } = this, { v } = vy, z = (v.hundar[0].z + v.hundar[1].z) / 2, S = haj.p.springa.z;
    this.skramd.w = 0;
    const varnar = vy.film ? null : this.varna(z, dt), L: Lage = varnar ?? haj, nere = z < haj.p.mynning + 22, syns = !!varnar || (nere && haj.z < z + 27 && haj.z > z - 66);
    form.g.visible = syns;
    // Den som är i magen syns inte. Ut ur gapet växer hunden fram, i stället för att stå där i full storlek i en enda bild.
    hundar.forEach((h, i) => {
      if (haj.borta(i as 0 | 1)) h.f.g.visible = h.m.visible = false;
      else if (haj.fas === 'slukar' || haj.tid < 0.5) h.f.g.visible = true;
      if (haj.fas === 'slukar' && haj.tid > J.slukar.rapar) h.f.g.scale.multiplyScalar(0.15 + 0.85 * mjuk((haj.tid - J.slukar.rapar) / 0.24));
    });
    this.knapparna(t, dt, hundar);
    if (!syns) return void (this.stjarna.visible = this.yrsel.g.visible = false);

    // ---------- Var den är ----------
    const hopp = p.distanceToSquared(new V3(L.x, L.y, L.z)) > 20, k = hopp ? 1 : 1 - exp(-dt * 26), forr = this.kurs;
    p.x += (L.x - p.x) * k;
    p.y += (L.y - p.y) * k;
    p.z += (L.z - p.z) * k;
    this.kurs = hopp ? L.kurs : kortast(this.kurs + kortast(L.kurs - this.kurs) * (1 - exp(-dt * 16)));
    this.lutning += (L.lutning - this.lutning) * (hopp ? 1 : min(1, dt * 10));
    const vrid = hopp ? 0 : kortast(this.kurs - forr) / max(dt, 1 / 240), mot = (nu: number, mal: number, f: number) => nu + (mal - nu) * (1 - exp(-dt * f));
    this.skak *= exp(-dt * 5);
    const fast = haj.fas === 'fast', T = haj.tid, U = J.ut, sitter = !varnar && fast;
    // Medan den sitter fast sliter den och drar, först vilt och sedan alltmer uppgivet.
    const sliter = sitter && T > U.hugg ? 0.12 + 0.9 * exp(-(T - U.hugg) * 0.9) : 0;
    form.g.position.set(p.x + this.skak * 0.09 * sin(t * 61), p.y + this.skak * 0.07 * sin(t * 53 + 1) + sliter * 0.05 * sin(t * 11), p.z + this.skak * 0.06 * sin(t * 47) + sliter * 0.1 * sin(t * 17));
    // Tror den inte på tutan ruskar den på huvudet.
    const ruskar = haj.misstror && haj.fart < 0.6 && !varnar ? 0.2 * sin(t * 10) : 0;
    form.g.rotation.set(-this.lutning + sliter * 0.05 * sin(t * 13), this.kurs + ruskar + sliter * 0.05 * sin(t * 10), -klam(vrid * 0.16, -0.3, 0.3) + sliter * 0.06 * sin(t * 9));

    // ---------- Hur den rör sig ----------
    r.svang = mot(r.svang, klam(vrid * 0.42, -1.1, 1.1), 7);
    r.slag = mot(r.slag, sitter ? 0.25 + sliter : 0.34 + 0.055 * L.fart, 6);
    r.fas += dt * (sitter ? 3 + 13 * sliter : 2.2 + L.fart * 1.15);
    const trangt = varnar ? 99 : min(...haj.p.hinder.map((q) => abs(haj.z - q.z)), abs(haj.z - S));
    r.falld = mot(r.falld, 1 - mjuk((trangt - 2.6) / 2.6), 7);
    if (varnar) Object.assign(r, { bryn: -0.6, oga: 0.9, blick: [0, 0], skel: 0, kinder: 0, bula: 0, gap: 0.05, nick: 0 });
    else this.minen(t, mot);
    form.rita(r);
    this.pynta(t, fast, hopp);
  }

  /** Vad den tänker syns i ögonen, brynen och kinderna. */
  private minen(t: number, mot: (nu: number, mal: number, f: number) => number) {
    const { haj, r, vy } = this, T = haj.tid, M = J.slukar, { hundar } = vy.v;
    let bryn = -0.55, oga = 0.88, bx = 0.6 * sin(t * 0.7) * sin(t * 0.31 + 1), by = -0.35, skel = 0, kinder = 0, bula = 0, vid = 0, nick = haj.gap * 0.34, fort = 9;
    // Blicken på en hund.
    const pa = (i: number) => { const h = hundar[i], dx = h.x - haj.x, dz = h.z - haj.z, l = Math.hypot(dx, dz) || 1; bx = klam(((dx * cos(haj.kurs) - dz * sin(haj.kurs)) / l) * 1.6, -1, 1); by = klam((h.y - haj.y - 0.6) * 0.5, -1, 0.6); };
    if (haj.fas === 'smyger') {
      if (haj.iTratten) (bryn = 0.5), (oga = 1), (skel = 1), (by = 0), (kinder = 0.25 + 0.2 * sin(t * 7)), (nick = 0.05 * sin(t * 9));
      else if (haj.nosar) (bryn = -0.25), (oga = 0.55), (skel = 0.3), (by = -0.7), (nick = 0.1 + 0.07 * max(0, sin(t * 11)));
      else if (haj.misstror && haj.fart < 2) (bryn = -0.75), (oga = 0.5), (by = 0);
      else if (haj.lockad >= 0) (bryn = 0.7), (oga = 1.1);
      if (haj.syn > 0.02) pa(hundar[0].z > hundar[1].z ? 1 : 0), (oga = 0.9 + 0.35 * haj.syn), (bryn = -0.3 - 0.7 * haj.syn);
    } else if (haj.fas === 'hugger' || haj.fas === 'jagar' || haj.fas === 'klams') {
      pa(haj.bytet);
      bryn = -1;
      oga = 1;
      if (haj.fas === 'jagar' && haj.yr > 0) {
        // Yr i huvudet: pupillerna går runt åt var sitt håll.
        const a = t * 11;
        (bx = cos(a) * 0.95), (by = sin(a) * 0.95), (bryn = 0.9), (oga = 1.15), (skel = 0.35), (fort = 30);
      }
    } else if (haj.fas === 'slukar') {
      if (T < M.svalj) (bryn = -1), (oga = 1);
      else if (T < M.grimas) (bryn = 0.1), (oga = 0.12), (kinder = 1 - mjuk((T - M.svalj) / 0.3)); // Mums.
      else if (T < M.rapar) (bryn = 1), (oga = 1.25), (skel = 0.7), (by = 0.3), (kinder = 1.35 * mjuk((T - M.grimas - 0.2) / 0.4)), (nick = -0.06 + 0.03 * sin(t * 37));
      else (bryn = 0.8), (oga = 0.07), (nick = 0.5);
      // Bulan åker ner till magen, bökar omkring och far upp igen.
      const ner = mjuk((T - M.svalj) / 0.36), upp = mjuk((T - M.rapar + 0.3) / 0.3), inne = T > M.svalj - 0.05 && T < M.rapar + 0.05 ? 1 : 0;
      bula = inne * (0.34 + 0.07 * ner * (1 - upp) * sin(t * 31));
      vid = 1.5 - 2.9 * ner + 2.9 * upp + 0.16 * ner * (1 - upp) * sin(t * 23);
      fort = 16;
    } else {
      const U = J.ut;
      (bryn = T < U.stjarna ? -1 : 0.55), (oga = 1.05), pa(T < 2 ? 0 : hundar[0].z > hundar[1].z ? 0 : 1);
      if (T > U.stjarna - 0.15) (skel = 1), (bx = 0), (by = 0.7);
      // Det kittlar. Först drar den in luft, och sedan nyser den så att allt blir bubblor.
      const sug = mjuk((T - U.nyser + 0.6) / 0.5);
      if (T > U.nyser - 0.6 && T < U.nyser) (oga = 1 - 0.75 * sug), (nick = 0.2 + 0.3 * sug + 0.03 * sin(t * 40)), (kinder = 0.7 * sug), (bryn = 1);
      if (T >= U.nyser && T < U.nyser + 0.35) (oga = 0.05), (nick = -0.15), (kinder = 0), (fort = 30);
      if (T > U.nyser + 2) (skel = 0.8 + 0.2 * sin(t * 0.6)), (oga = 0.75 + 0.2 * sin(t * 0.45));
    }
    // Den blinkar ibland.
    if (haj.fas !== 'slukar' && (t * 0.31) % 1 < 0.035) oga *= 0.1;
    r.bryn = mot(r.bryn, bryn, fort);
    r.oga = mot(r.oga, oga, 22);
    r.blick = [mot(r.blick[0], bx, fort), mot(r.blick[1], by, fort)];
    r.skel = mot(r.skel, skel, 8);
    r.kinder = mot(r.kinder, kinder, 20);
    r.gap = mot(r.gap, haj.gap, 30);
    r.nick = mot(r.nick, nick, 22);
    r.bula = mot(r.bula, bula, 24);
    r.bulaVid = r.bula < 0.03 ? vid : mot(r.bulaVid, vid, 30);
  }

  /** Stjärnorna runt huvudet när den är yr, och sjöstjärnan på nosen. */
  private pynta(t: number, fast: boolean, hopp: boolean) {
    const { haj, form, stjarna, yrsel, r } = this, U = J.ut, T = haj.tid, yr = haj.fas === 'jagar' ? klam(haj.yr * 3) : fast ? klam((T - U.hugg) * 5) * klam((U.stjarna - 0.2 - T) * 4) : 0;
    yrsel.g.visible = yr > 0.02;
    if (yr > 0.02) {
      const o = new THREE.Object3D();
      for (let i = 0; i < 5; i++) {
        const a = t * 4.6 + (i / 5) * 2 * PI;
        // Vid springan syns den från andra sidan, och där är nosen allt som sticker ut.
        o.position.set(form.g.position.x + cos(a) * (fast ? 0.75 : 1.2), form.g.position.y + (fast ? 1.35 : 1.9) + 0.12 * sin(a * 2), form.g.position.z + (fast ? -1.7 : 0.9 * cos(haj.kurs)) + sin(a) * (fast ? 0.45 : 1.2));
        o.rotation.set(0, t * 3 + i, 0.4 * sin(a));
        o.scale.setScalar(yr);
        o.updateMatrix();
        yrsel.m.setMatrixAt(i, o.matrix);
      }
      yrsel.klar();
    }
    stjarna.visible = fast && T > U.stjarna - 1;
    if (!stjarna.visible) return;
    // Den singlar ner och sätter sig på nosen. Sedan följer den med i allt nosen gör.
    const f = hopp && T > 9 ? 1 : klam((T - U.stjarna + 1) / 1), fall = 1 - f, nos = new V3(0, 0.86 + 0.75 * r.nick, NOS - 0.3).applyEuler(form.g.rotation).add(form.g.position), nys = klam((T - U.nyser) * 6) * exp(-max(0, T - U.nyser) * 3);
    stjarna.position.set(nos.x + 0.8 * fall * sin(fall * 7), nos.y + 4.4 * fall ** 1.4 + 0.12 * nys, nos.z - 0.5 * fall);
    stjarna.rotation.set(-0.62 - r.nick * 0.6 + 0.5 * fall * sin(fall * 9), fall * 5 + 0.1 * sin(t * 1.4), 0.35 * nys * sin(t * 30));
    const platt = f < 1 ? 1 : 1 - 0.35 * exp(-(T - U.stjarna) * 7) * cos((T - U.stjarna) * 20);
    stjarna.scale.set(2 - platt, platt, 2 - platt);
  }

  /** Knapparna i springan, och pilarna som säger simma i jakten. Båda visar samma takt för båda hundarna. */
  private knapparna(t: number, dt: number, hundar: readonly Hund[]) {
    const { haj, vy } = this, klams = haj.fas === 'klams' && !vy.film, jagar = haj.fas === 'jagar' && !vy.film, undan = jagar && haj.utfall >= 0, simma = jagar && haj.tid < 5 && haj.takt < 2;
    // Behövs det färre sparkar är ringen redan delvis fylld.
    const n = haj.sparkar + J.klams.sparkar - haj.kravs;
    this.ring.rita(t, dt, { visa: klams, nara: true, fyllt: [n, n] });
    this.knappar.forEach((q, n) => {
      const h = hundar[vy.v.med(n ? 'klibb' : 'skall')], p = h.f.g.position;
      // Bredvid springan, var och en på sin sida. Kameran är på andra sidan, så knappen vänds om.
      q.g.position.set(Math.sign(p.x) * 1.62, 1.5, haj.p.springa.z - 1.9);
      q.g.rotation.y = PI;
      q.rita(t, dt, klams && haj.tid > J.klams.in * 0.6, true);
      const pil = this.pilar[n];
      // När hajen siktar pekar pilen ut åt sidan, bort från linjen som den ska rusa längs.
      const sida = haj.undan(vy.v.med(n ? 'klibb' : 'skall') as 0 | 1);
      if (undan) pil.g.position.set(p.x + 1.5 * sida, p.y + 0.7, p.z);
      else pil.g.position.set(p.x + (n ? 0.2 : -0.2), p.y + (n ? 2.5 : 2.1), p.z - 0.4);
      pil.rita(t, dt, undan || simma, undan ? (-sida * PI) / 2 : 0);
    });
  }

  /** Vad ridån av bubblor ska göra. */
  rider() {
    const { haj, rida } = this, T = haj.tid, M = J.slukar, U = J.ut;
    if (haj.fas === 'slukar') { if (T >= M.om - 0.3 && T < M.om) rida.borja('rap'); if (T >= M.om && T < M.om + 0.1) rida.tack(); }
    if (haj.fas === 'fast') { if (T >= U.tittar - 0.3 && T < U.tittar) rida.borja('nys'); if (T >= U.tittar && T < U.tittar + 0.1) rida.tack(); }
  }
}
