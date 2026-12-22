import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { boll, cyl, ihop, lada, pa, piller, ring, sak } from './former';
import { figur, Rorelse } from './hund';
import { ljud } from './ljud';
import { husse, matte, type Person } from './manniskor';

const P = Math.PI;
/** 0 före a, 1 efter b, mjukt däremellan. */
const mjuk = (t: number, a: number, b: number) => {
  const f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
};

/** Hundluckan: hålets bredd och höjd. Kåda ska få plats med öronen. */
const LUCKA = { b: 1.7, h: 2 };
/** Vägen ut: en i taget mitt genom dörröppningen, och sedan sida vid sida på gången. */
interface Vag { kurva: THREE.CatmullRomCurve3; langd: number; fran: number; till: number; sida: 1 | -1 }
const vag = (fran: number, till: number, sida: 1 | -1, ...p: [number, number][]): Vag => {
  const kurva = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  return { kurva, langd: kurva.getLength(), fran, till, sida };
};
const UT = {
  husse: vag(6.2, 8.9, 1, [-0.8, -0.75], [-0.28, -1.65], [0, -2.7], [-0.02, -4.7], [-0.5, -6.4]),
  matte: vag(7.5, 9.8, -1, [0.66, -0.3], [0.28, -1.8], [0.1, -3.2], [0.15, -4.4], [0.6, -5.3]),
};

/** När hunden springer iväg mot luckan, i sekunder: Kåda först. */
const IVAG = [17.1, 16.4];
/** Öppningen, 19 sekunder: husse och matte går ut och stänger dörren. Hundarna lägger sig en stund, reser sig och springer ut genom luckan. */
export class Oppning {
  static readonly langd = 19.05;
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  t = 0;
  readonly dorr = new THREE.Group();
  readonly lucka: THREE.Group;
  private sving = { v: 0, fart: 0 };
  private bil;
  readonly hundar;
  readonly husse: Person;
  readonly matte: Person;
  private gjort = new Set<string>();

  constructor(karaktarer: readonly [Karaktar, Karaktar]) {
    const s = this.scen;
    s.background = new THREE.Color('#a6e3f2');
    s.add(new THREE.HemisphereLight('#ffffff', '#d9b58c', 1.8));
    const sol = new THREE.DirectionalLight('#fff0d6', 2);
    sol.position.set(4, 9, 7);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.bias = -0.001;
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    s.add(sol);
    // Hallen: smörgula väggar, tegelröd matta, turkos list. Dörröppningen är 2,4 bred och 4,6 hög.
    const vagg = '#ffe08f', list = '#1f7f8c';
    const hall = sak(ihop([
      pa(lada(18, 0.3, 12, '#c98f56'), 0, -0.15, 1.6), ...Array.from({ length: 11 }, (_, i) => pa(lada(18, 0.02, 0.05, '#a5703c'), 0, 0.005, -3.4 + i)),
      pa(lada(7.8, 8, 0.3, vagg), -5.1, 4, -4), pa(lada(7.8, 8, 0.3, vagg), 5.1, 4, -4), pa(lada(2.4, 3.4, 0.3, vagg), 0, 6.3, -4),
      pa(lada(0.3, 8, 11, '#fbd273'), -8.6, 4, 1.4), pa(lada(0.3, 8, 11, '#fbd273'), 8.6, 4, 1.4),
      pa(lada(7.8, 0.4, 0.1, list), -5.1, 0.2, -3.8), pa(lada(7.8, 0.4, 0.1, list), 5.1, 0.2, -3.8),
      ...[-1.32, 1.32].map((x) => pa(lada(0.24, 4.8, 0.5, list), x, 2.4, -3.95)), pa(lada(2.9, 0.26, 0.5, list), 0, 4.7, -3.95),
      pa(cyl(2.5, 2.5, 0.04, '#d8452f', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]), pa(cyl(2, 2, 0.05, '#f0745b', 40), 0, 0.03, 1, [0, 0, 0], [1.3, 1, 0.8]),
    ]), 0);
    // Väggarna kastar ingen skugga: hallen ska vara ljus och solen ska nå trädgården utanför.
    hall.children[0].castShadow = false;
    s.add(hall, sak(ihop([
      // Bänken, krokarna, en tavla med ett hundben och ett fönster
      pa(lada(3, 0.2, 1.1, '#a5763f'), 4.8, 1.15, -2.9), ...[3.6, 6].map((x) => pa(lada(0.2, 1.1, 0.9, '#8a5f30'), x, 0.55, -2.9)),
      pa(lada(2.6, 0.18, 0.1, '#8a5f30'), -4.4, 3.7, -3.78), ...[-5.3, -4.4, -3.5].map((x) => pa(boll(0.13, '#ffc933', 8), x, 3.6, -3.65)),
      pa(piller(0.35, 1.1, '#1f7f8c'), -5.3, 2.8, -3.6, [0, 0, 0], [1, 1, 0.4]),
      pa(lada(1.9, 1.5, 0.1, '#8a5f30'), 5, 3.9, -3.8), pa(lada(1.6, 1.2, 0.1, '#fffaf0'), 5, 3.9, -3.76), pa(piller(0.12, 0.6, '#f2a91e'), 5, 3.9, -3.68, [0, 0, P / 2]), ...[[-0.38, 0.13], [-0.38, -0.13], [0.38, 0.13], [0.38, -0.13]].map(([x, y]) => pa(boll(0.17, '#f2a91e', 8), 5 + x, 3.9 + y, -3.68)),
    ]), 0.03));
    // Trädgården och bilen utanför
    s.add(sak(ihop([pa(lada(70, 0.2, 40, '#98d65c'), 0, -0.25, -24.2), pa(lada(3, 0.05, 20, '#ecd9ad'), 0, -0.12, -14), ...Array.from({ length: 12 }, (_, i) => pa(boll(2.6, i % 2 ? '#6fc045' : '#4da63a', 10), -22 + i * 4, 1, -34 - (i % 3) * 2))]), 0));
    this.bil = sak(ihop([pa(lada(4.4, 1.1, 2, '#e8453c'), 0, 0.95, 0), pa(lada(2.4, 0.95, 1.8, '#e8453c'), -0.2, 1.9, 0), pa(lada(2.1, 0.65, 1.86, '#d6f7ff'), -0.2, 1.95, 0), ...[-1.3, 1.3].flatMap((x) => [-1, 1].map((z) => pa(cyl(0.48, 0.48, 0.3, '#2b2229', 16), x, 0.45, z, [P / 2, 0, 0]))), pa(boll(0.2, '#fff2c4', 8), 2.2, 1, 0.65)]));
    s.add(this.bil);
    // Dörren svänger på gångjärnen till vänster. Nere sitter hundluckan.
    this.dorr.position.set(-1.2, 0, -3.95);
    this.dorr.add(sak(ihop([
      pa(lada(2.4, 4.6 - LUCKA.h, 0.16, '#d8452f'), 1.2, (4.6 + LUCKA.h) / 2, 0), ...[0, 1].map((k) => pa(lada(1.2 - LUCKA.b / 2, LUCKA.h + 0.1, 0.16, '#d8452f'), k ? 1.8 + LUCKA.b / 4 : 0.6 - LUCKA.b / 4, LUCKA.h / 2, 0)),
      pa(lada(1.3, 0.62, 0.2, '#f0745b'), 1.2, 2.6, 0), pa(cyl(0.45, 0.45, 0.22, '#d6f7ff', 24), 1.2, 3.65, 0, [P / 2, 0, 0]), pa(ring(0.47, 0.07, '#ffc933'), 1.2, 3.65, 0.1), pa(boll(0.14, '#ffc933', 10), 2.15, 2.3, 0.16),
    ]), 0.03));
    this.lucka = new THREE.Group();
    // En tass på luckan visar vems dörr det är.
    this.lucka.add(sak(ihop([pa(lada(LUCKA.b - 0.08, LUCKA.h - 0.08, 0.08, '#ffc933'), 0, -LUCKA.h / 2 + 0.02, 0), ...[-1, 1].flatMap((s) => [pa(boll(0.2, '#d8892b', 14), 0, -1.08, s * 0.045, [0, 0, 0], [1.25, 1, 0.12]), ...[[-0.3, 0.2], [-0.11, 0.36], [0.11, 0.36], [0.3, 0.2]].map(([x, y]) => pa(boll(0.1, '#d8892b', 10), x, y - 1.06, s * 0.045, [0, 0, 0], [0.85, 1.1, 0.2]))])]), 0.025));
    this.lucka.position.set(1.2, LUCKA.h, 0);
    this.dorr.add(this.lucka);
    s.add(this.dorr);
    this.husse = husse();
    this.matte = matte();
    s.add(this.husse.g, this.matte.g);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k);
      f.g.scale.setScalar(1.15);
      s.add(f.g);
      return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i) };
    });
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    f();
  }
  /** Luckan hänger i överkanten. En hund trycker upp den framför sig, den vilar mot ryggen och gungar igen efteråt. */
  private gunga(dt: number) {
    const s = this.sving, p = new THREE.Vector3(), zd = this.dorr.position.z;
    let minst = -9;
    for (const { f } of this.hundar) {
      if (!f.g.visible || Math.abs(f.g.position.z - zd) > LUCKA.h + 1.6) continue;
      f.g.updateWorldMatrix(true, true);
      f.g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.kontur || !o.castShadow) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i += 5) {
          p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          const ut = zd - p.z, ner = LUCKA.h - p.y, avst = Math.hypot(ut, ner);
          if (avst < LUCKA.h + 0.1) minst = Math.max(minst, Math.atan2(ut, ner) + 0.12 / Math.max(0.35, avst));
        }
      });
    }
    for (let kvar = Math.min(dt, 0.1); kvar > 0; kvar -= 1 / 120) {
      const h = Math.min(kvar, 1 / 120);
      s.fart += (-34 * Math.sin(s.v) - 2.6 * s.fart) * h;
      s.v += s.fart * h;
    }
    if (s.v < minst) {
      s.fart = Math.max(s.fart, 0);
      s.v = minst;
    }
    this.lucka.rotation.x = s.v;
  }
  get slut() {
    return this.t >= Oppning.langd;
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt), { husse, matte } = this;
    const ut = mjuk(t, 10.3, 11.3);
    // De klappar hundarna, går ut en i taget, vänder sig om och vinkar. Sedan stängs dörren.
    const satt = (p: Person, v: Vag, pat: number, vinkarm: 0 | 1) => {
      const gick = mjuk(t, v.fran, v.till), i = gick > 0 && gick < 1 ? Math.min(1, (t - v.fran) * 3, (v.till - t) * 3) : 0, steg = gick * v.langd * 3.6;
      const { x, z } = v.kurva.getPointAt(gick), r = v.kurva.getTangentAt(gick);
      // Vänder sig åt samma håll hela vägen: först mot dörren, sedan ett halvt varv till.
      const mot = (((Math.atan2(r.x, r.z) * v.sida) % (2 * P)) + 2 * P) % (2 * P);
      const klapp = mjuk(t, pat, pat + 0.5) * (1 - mjuk(t, pat + 1.9, pat + 2.3)), vand = mjuk(t, v.fran - 0.45, v.fran + 0.25), om = mjuk(t, v.till - 0.2, v.till + 0.45);
      p.g.position.set(x, Math.abs(Math.sin(steg)) * 0.05 * i, z);
      p.g.rotation.y = v.sida * (vand * (mot + (2 * P - mot) * om) - klapp * 0.55);
      const vink = mjuk(t, v.till + 0.1, v.till + 0.5), svang = Math.sin(steg) * i;
      p.ben.forEach((b, n) => (b.rotation.x = (n ? -1 : 1) * svang * 0.5));
      p.over.rotation.x = 0.55 * klapp + Math.sin(t * 1.7) * 0.012;
      p.huvud.rotation.set(-0.2 * klapp + Math.sin(t * 2.1 + v.sida) * 0.03, Math.sin(t * 0.9 + v.sida) * 0.1 * (1 - i), Math.sin(t * 1.3) * 0.04 + vink * 0.08 * v.sida);
      p.armar.forEach((a, n) => {
        const s = n ? 1 : -1, v2 = n === vinkarm ? vink : 0, k2 = n === (v.sida > 0 ? 0 : 1) ? klapp : 0;
        a.rotation.set((n ? 1 : -1) * svang * 0.45 - k2 * (0.75 + Math.sin(t * 9) * 0.12), 0, s * (0.1 + v2 * (2.55 + Math.sin(t * 9) * 0.25)));
      });
    };
    satt(husse, UT.husse, 1, 1);
    satt(matte, UT.matte, 3.6, 1);
    this.dorr.rotation.y = -1.9 * (1 - ut) + Math.sin(Math.max(0, t - 11.3) * 30) * 0.012 * Math.max(0, 1 - (t - 11.3) * 3) * (t > 11.3 ? 1 : 0);
    const ivag = Math.max(0, t - 12);
    this.bil.position.set(6.5 + ivag * ivag * 3, 0, -13);
    husse.g.visible = matte.g.visible = t < 11.7;

    // Hundarna: klappas, tittar efter dem, lägger sig ner en stund, reser sig och springer ut genom luckan.
    this.hundar.forEach(({ f, ror }, i) => {
      const x = i ? 1.95 : -1.85, iv = IVAG[i], sen = i ? 0 : 0.25;
      // De vänder sig mot varandra, lägger sig och reser sig, och vänder sig sedan mot luckan.
      const dit = mjuk(t, 11.9 + sen, 12.7 + sen), hem = mjuk(t, iv - 0.75, iv - 0.05), vrid = dit * (1 - hem);
      const ligger = mjuk(t, 12.7 + sen, 13.4 + sen) * (1 - mjuk(t, iv - 1.35, iv - 0.75));
      // En i taget, Kåda först: snett in mot mitten av luckan och sedan rakt ut.
      const l = Math.max(0, Math.min(1, (t - iv) / 1.5)), z = (q: number) => 1.4 - 10.4 * q * q * (1.5 - 0.5 * q), vagX = (q: number) => x * (1 - mjuk(-z(q), -1.2, 1.9));
      const mot = Math.atan2(vagX(l + 0.01) - vagX(l), z(l + 0.01) - z(l));
      f.g.position.set(vagX(l), 0, z(l));
      const still = P + (i ? 1 : -1) * (0.15 + vrid * 1.65);
      f.g.rotation.y = still + Math.atan2(Math.sin(mot - still), Math.cos(mot - still)) * mjuk(l, 0, 0.12);
      // De följer den som pratar med blicken och sedan dörren. Liggande tittar de sig omkring.
      const mal = t < 4.1 ? husse.g.position : t < 10 ? matte.g.position : this.dorr.position;
      const upp = t < 9.8 ? 2.6 : 1.4, dx = mal.x - f.g.position.x, dz = mal.z - f.g.position.z, v = Math.atan2(dx, dz) - f.g.rotation.y;
      const springer = l > 0 && l < 1, vander = (dit > 0 && dit < 1) || (hem > 0 && hem < 1);
      ror.steg({ fart: springer ? 1 : vander ? 0.35 : 0, ligger, titta: springer || ligger > 0.2 ? null : { sida: Math.atan2(Math.sin(v), Math.cos(v)), upp: Math.atan2(upp - 1.4, Math.hypot(dx, dz)) } }, dt);
      f.g.visible = l < 1;
    });
    this.gunga(dt);

    // Kameran: hallen, lite närmare när hundarna vilar, och sedan efter dem mot luckan.
    const vila = mjuk(t, 12.2, 14.2) * (1 - mjuk(t, 15.6, 16.6)), nara = mjuk(t, 16.45, 18.25), bort = Math.max(1, 1.5 / (bredd / hojd));
    this.kam.aspect = bredd / hojd;
    this.kam.position.set(0, 3.6 - nara * 1.6 - vila * 0.5, (10 - vila * 1.6 - nara * 4.2) * bort);
    this.kam.lookAt(0, 1.9 - nara * 0.9 - vila * 0.7, -2.5 + vila * 1.5);
    this.kam.clearViewOffset();
    this.kam.updateProjectionMatrix();

    this.en('husse', 1.6, () => ljud.prat(130, 7));
    this.en('matte', 4.2, () => ljud.prat(240, 11));
    [6.4, 6.9, 7.4, 7.9, 8.4].forEach((s) => this.en(`steg${s}`, s, ljud.steg));
    this.en('dorr', 11.2, () => ljud.duns(0.9));
    this.en('las', 11.45, ljud.klick);
    this.en('bil', 12, ljud.bil);
    this.en('skall', 16, () => (ljud.skall(false), this.hundar[1].ror.skall()));
    if (this.sving.v > 0.15) this.en('lucka', 16.4, ljud.klick);
  }
  stang() {
    this.scen.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
  }
}
