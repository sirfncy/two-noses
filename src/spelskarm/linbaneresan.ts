import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import type { Varld } from '../regler/varld';
import { notform } from './ankomst';
import { styrka } from './fjallfarg';
import { himlen, himmel, molnhav } from './fjallhimmel';
import { type Ljus, mellanljus, NATT, sattLjus, SKYMNING } from './fjalljus';
import { isklang, klart, pomf, skenklang } from './fjallljud';
import { molntussar } from './fjallmoln';
import { KVALL as SKYMT } from './fabriksskymning';
import { ror, sak, slapp, slump, tiden, utanSkugga } from './former';
import { figur, Rorelse } from './hund';
import { runt, spela } from './inspelat';
import { akning, blanda, blanda3, klam, mellan, mjuk, type Nyckel, type P3 } from './kameravag';
import { Lastport } from './lastporten';
import { GODIS, GONDOL, imma, Linbana, vidd } from './linbana';
import { Linbaneankomst } from './linbaneankomst';
import { ljud } from './ljud';
import { midjan, Nystan, type Plats } from './repnystan';
import { Snofall } from './snofall';
import type { Resa, Vy } from './vy';

const P = Math.PI, V3 = THREE.Vector3;
const vrid = (till: number, fran: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));

/** När varje bild börjar, i sekunder: vid kassen på kajen, gondolen vid kanten, färden genom molnen, norrskenet och framme på hyllan. Från framme spelas den i kapitlets egen värld, se `linbaneankomst.ts`. */
const BILD = { port: -0.5, kaj: 2.8, fard: 8.5, sken: 14.6, framme: 18.6 };
/** Gondolen är mitt för kajen, och luckan stängs. */
const MITT = 5.6, STANGS = 6.45;
/** När var och en hoppar in i gondolen, och när den landar. */
export const HOPP = [[4.95, 5.42], [5.72, 6.16]] as const;
/** Den lilla rycker i repet, det ramlar ner över dem, de snurrar runt och sitter fast. */
const RYCK = 10.75, NER = 11.25, SNURR = 11.72, FAST = 13.4;
/** Så många varv de snurrar. */
const VARV = 3;

/** Så fort linbanan går, i meter per sekund: in mot kajen, sakta förbi den och sedan iväg upp mot fjället. */
const fart = (t: number) => blanda(blanda(4.6, 0.45, mjuk(t, 2.4, 4.8)), 8, mjuk(t, 6.4, 9.2));
const FARD = (() => { const ut = [0]; for (let i = 0; i < 1300; i++) ut.push(ut[i] + fart(i / 60) / 60); const noll = ut[Math.round(MITT * 60)]; return ut.map((q) => q - noll); })();
/** Var gondolen är längs linan vid tiden t. */
export const strackan = (t: number) => { const q = klam(t * 60, 0, FARD.length - 2), i = Math.floor(q); return blanda(FARD[i], FARD[i + 1], q - i); };

/** En kvart innan det blir mörkt nere vid fabriken, med samma dis som där kapitel 5 slutade. */
const KVALL: Ljus = { dis: SKYMT.dis, topp: '#5d74bd', glod: '#ffcfae', kvall: 1, luft: ['#dfe6ff', '#a9a6d6', 1.55], sol: ['#ffe0cf', 1.95], norrsken: 0, berg: ['#6f7fc4', '#efe6fa'], hav: ['#d9d0f0', 0], sjunk: 0 };

/** Kameran vid kassen, med porten och fabriken bakom. Den backar ut över kanten när hundarna kommer springande. */
const VID: Nyckel[] = [[-0.5, [-6.1, 1.3, -0.2], [-6.55, 1.25, 7]], [1.25, [-5.9, 1.25, -0.5], [-6.4, 1.2, 6.6]], [2.9, [-2.7, 1.5, -3.1], [-1.6, 0.85, 2.6]]];
/** Kameran på kajen: bakom hundarna, och sedan med blicken längs linan upp mot fjället. */
const KAJEN: Nyckel[] = [[2.8, [4.3, 2.3, 5.1], [-0.3, 1.2, 0.3]], [4.8, [4, 2.1, 4.9], [-0.35, 1, -0.7]], [6.5, [3.4, 2, 4.8], [0, 0.95, -1.6]], [7.3, [2.9, 2, 5.3], [0.8, 1.45, -3.6]], [8.6, [1.5, 2.1, 6.4], [1.9, 4.3, -16]]];
/** Över molnen, räknat från gondolen: nära först, och sedan får den åka ifrån kameran upp mot norrskenet. */
const OVER: Nyckel[] = [[14.6, [5, -0.2, 2.6], [0, 0, 0]], [15.9, [5.6, -1.4, 3.8], [-0.4, 0.55, -0.5]], [18.6, [13.5, -6.2, 15], [-3.2, 1.3, -3.4]]];

/** Varifrån noterna kommer och vart de når, vid kassen och vid linan. */
const NOTER: Record<'kassen' | 'linan', [P3, P3]> = { kassen: [[-4.4, 2.35, 2.4], [-6.1, 2.05, 6.6]], linan: [[2.6, 5.4, -9], [0.3, 1.75, -0.2]] };

const kurva = (...p: P3[]) => new THREE.CatmullRomCurve3(p.map((q) => new V3(...q)), false, 'centripetal');
/** De nosar på kassen tills husse visslar. Då tittar de upp mot fjället och springer till kanten: vart de är vända först och sedan, när de springer, när de är framme och vägen dit. */
const HOR = 0.62;
const UT = [
  { mot: 1.35, upp: 2.3, fran: 1.25, till: 3.1, k: kurva([-8.35, 0, 5.75], [-6.9, 0, 3.7], [-3.6, 0, 2.3], [0.7, 0, 1.75]) },
  { mot: -1.75, upp: -2.6, fran: 1.42, till: 3.25, k: kurva([-5.5, 0, 6.35], [-3.4, 0, 5.8], [-1.6, 0, 4.4], [-0.75, 0, 2.45]) },
];
/** I gondolens korg: där de landar när de hoppar in, och där de står med nosen mot rutan. */
const G = GONDOL.golv, LANDAR: P3[] = [[0.47, G, 0.05], [-0.36, G, -0.28]], RUTAN: P3[] = [[0.52, G, 0.78], [-0.46, G, 0.47]];
/** När de sitter fast sida vid sida: hur långt från varandra, och hur långt fram var och en står. */
export const BUNT = { isar: 0.365, fram: [0.7, 0.38] } as const;
/** Kroken i taket där repet hänger, och den lösa änden. */
const KROKEN: P3 = [0.08, 0.72, 0.42], ANDEN: P3 = [0.1, -0.12, 0.98];

/** Nosens plats i huvudet: punkten längst fram. Den som drar i repet gör det med munnen. */
function nosen(f: ReturnType<typeof figur>) {
  const p = new V3(), bast = new V3(0, 0, -9);
  f.g.updateWorldMatrix(true, true);
  f.huvud.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.kontur) return;
    const q = o.geometry.attributes.position;
    for (let i = 0; i < q.count; i += 3) if (o.localToWorld(p.fromBufferAttribute(q, i)).z > bast.z) bast.copy(p);
  });
  return f.huvud.worldToLocal(bast);
}
/** En krok i taket, av lakrits. */
const krokform = () => ror([[KROKEN[0], 1.34, KROKEN[2]], [KROKEN[0], 1.04, KROKEN[2]], [KROKEN[0], 0.95, KROKEN[2] + 0.08], [KROKEN[0], 0.97, KROKEN[2] + 0.19]], 0.03, GODIS.lakrits, 12, 7);

/**
 * Resan från Godisfabriken till Norrskensfjället, dryga tjugofem sekunder. Hundarna nosar på husses kasse på kajen utanför fabriken när de hör honom vissla uppe i fjället.
 * De hoppar in i en gondol på fabrikens linbana, som ser ut som en karamell. Den lilla kan inte låta bli repet som hänger i taket, och efter tre varv sitter de fast i varandra.
 * Då kommer gondolen upp ur molnen, och norrskenet slår ut över hela himlen. Slutet spelas uppe på hyllan, där kapitlet börjar.
 */
export class Linbaneresan implements Resa {
  readonly scen = new THREE.Scene();
  readonly kam = new THREE.PerspectiveCamera(36, 1, 0.1, 420);
  t: number = BILD.port;
  readonly hundar;
  readonly bana = new Linbana([0, 3.52, -4.15], 0.5, false, { langd: 170, stang: 9, avstand: 20, fram: 6, bak: 3 });
  private sol = new THREE.DirectionalLight('#ffe0cf', 1.95);
  private luft = new THREE.HemisphereLight('#dfe6ff', '#a9a6d6', 1.55);
  private port = new Lastport();
  private himmel = new THREE.Group();
  private hav = new THREE.Group();
  private moln = new THREE.Group();
  private snon = new THREE.Group();
  private sno: Snofall;
  readonly nystan: Nystan;
  private noter = [0, 1, 2].map(() => utanSkugga(notform()));
  private gjort = new Set<string>();
  /** Hundarnas platser i korgen just nu, för repet. */
  private platser: Plats[] = [{ x: 0, y: G, z: 0, vinkel: 0 }, { x: 0, y: G, z: 0, vinkel: 0 }];
  private forrFart = 0;
  private fram: Linbaneankomst | null = null;

  constructor(karaktarer: readonly [Karaktar, Karaktar], varld?: Varld, vy?: Vy) {
    const s = this.scen, sol = this.sol;
    s.fog = new THREE.Fog(KVALL.dis, 24, 130);
    s.add(this.luft, sol, sol.target, this.port.g, this.bana.g, this.himmel, this.hav, this.moln, this.snon, ...this.noter);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.bias = -0.0008;
    sol.shadow.normalBias = 0.05;
    Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
    this.noter.forEach((n) => n.traverse((o) => (o.receiveShadow = false)));
    himlen({ fjarran: this.himmel });
    this.sno = new Snofall({ rot: this.snon });
    // Molnhavet ligger där gondolen kommer upp, och tussarna gömmer linan där den försvinner.
    molnhav({ rot: this.hav, bitar: [] }, -26, -210, 20.6);
    const [, , mz] = this.bana.mitten(strackan(BILD.sken)), [, my] = this.bana.mitten(strackan(BILD.sken));
    molntussar({ rot: this.moln, bitar: [] }, [
      ...Array.from({ length: 13 }, (_, i): [number, number, number, number] => [2.4 + (slump(i, 1) - 0.5) * 15, my + (slump(i, 2) - 0.62) * 7, mz - 5 - slump(i, 3) * 11, 4.6 + slump(i, 4) * 3.4]),
      // De här glider förbi bakom gondolen på vägen upp.
      ...Array.from({ length: 11 }, (_, i): [number, number, number, number] => { const z = blanda(-16, mz + 6, i / 10); return [-11 - slump(i, 5) * 9, 2 - z * 0.42 + (slump(i, 6) - 0.5) * 9, z, 2.4 + slump(i, 7) * 2.6]; }),
    ]);
    // Torn av moln på andra sidan linan, så att man ser hur högt upp de är.
    molntussar({ rot: this.hav, bitar: [] }, [
      ...Array.from({ length: 14 }, (_, i): [number, number, number, number] => [-3 - i * 2.3 - slump(i, 21) * 3, 21.4 + slump(i, 22) * 1.1, -41 - (i * 7.3) % 26, 2.6 + slump(i, 24) * 2]),
      ...Array.from({ length: 16 }, (_, i): [number, number, number, number] => [-10 - slump(i, 11) * 42, 22.6 + slump(i, 12) * 2.4, -48 - slump(i, 13) * 44, 4 + slump(i, 14) * 4.5]),
      ...Array.from({ length: 13 }, (_, i): [number, number, number, number] => [8 - slump(i, 15) * 74, 24.5 + slump(i, 16) * 4, -104 - slump(i, 17) * 40, 7.5 + slump(i, 18) * 6]),
    ]);
    this.hundar = karaktarer.map((k, i) => {
      const f = figur(k), rorelse = new Rorelse(f, k.ansikte.oron === 'hangande', i);
      s.add(f.g);
      rorelse.tass = (kraft) => this.t < STANGS + 1.4 && ljud.tass(this.t > HOPP[i][1] ? 'tra' : 'sno', k.storlek === 'liten', kraft * 0.8);
      return { f, ror: rorelse, nos: nosen(f), inne: false, vinkel: UT[i].mot, fran: new V3() };
    });
    const midjor = this.hundar.map((d) => midjan(d.f));
    this.nystan = new Nystan(midjor);
    this.bana.gondol.korg.add(this.nystan.g, utanSkugga(sak(krokform(), 0.025)));
    if (varld && vy) this.fram = new Linbaneankomst(varld, vy.varld!, midjor, (i) => vy.skallar(i));
  }

  get skylt() {
    return !!this.ankomst?.skylt;
  }
  /** Från hyllan spelas resan i kapitlets egen värld, så att den slutar utan klipp. */
  get ankomst() {
    return this.kor ? this.fram : null;
  }
  get slut() {
    return this.kor && (!this.fram || this.fram.slut);
  }
  get kor() {
    return this.t >= BILD.framme;
  }
  hoppa(helt = false) {
    this.t = Math.max(this.t, BILD.framme);
    this.fram?.hoppa(helt);
  }

  steg(dt: number, bredd: number, hojd: number) {
    const t = (this.t += dt);
    if (this.kor) return void this.fram?.steg(dt);
    tiden.value = t;
    this.gondolen(t, dt);
    this.hundarna(t, dt);
    this.repet(t);
    this.vadret(t);
    this.kameran(t, bredd / hojd);
    this.sno.rita(this.kam, 0, t, dt, t < BILD.sken ? 0.42 + 0.4 * mjuk(t, 7, 12) : 0);
    // Visslingen syns också: tre noter som kommer uppifrån fjället, först till kassen och sedan längs linan.
    this.noter.forEach((n, i) => {
      const vid = t < BILD.kaj, f = klam((t - (vid ? HOR - 0.1 : 2.35) - i * 0.26) / (vid ? 1.5 : 2.1)), [fran, mot] = vid ? NOTER.kassen : NOTER.linan;
      n.visible = f > 0 && f < 1;
      n.position.set(blanda(fran[0], mot[0] + (i - 1) * 0.7, f) + Math.sin(t * 2.4 + i) * 0.16, blanda(fran[1], mot[1], f * (2 - f)) + Math.sin(t * 5 + i * 2) * 0.12, blanda(fran[2], mot[2], f));
      n.rotation.set(0, vid ? P - 0.4 : 0.5, Math.sin(t * 4 + i) * 0.22);
      n.scale.setScalar((vid ? 0.85 : 1.3) * mjuk(f, 0, 0.14) * (1 - mjuk(f, 0.8, 1)) + 0.001);
    });
    // Bara det som kan synas ritas.
    this.port.g.visible = t < BILD.fard;
    this.port.inat.visible = t < BILD.kaj;
    this.port.utat.visible = this.bana.g.visible = t >= BILD.kaj;
    this.moln.visible = t >= BILD.kaj && t < BILD.sken;
    this.hav.visible = t >= BILD.sken;
    this.ljuden(t);
  }

  private gondolen(t: number, dt: number) {
    const { bana } = this, { gondol } = bana, nu = fart(t), okar = dt ? (nu - this.forrFart) / dt : 0;
    this.forrFart = nu;
    bana.s = strackan(t);
    gondol.oppen = mjuk(t, 4.3, 4.85) * (1 - mjuk(t, STANGS, STANGS + 0.5));
    // Den lilla landar lätt, och den stora så att hela karamellen niger.
    this.en('landar0', HOPP[0][1], () => gondol.knuff(0.05, -0.2, 0.5));
    this.en('landar1', HOPP[1][1], () => gondol.knuff(0.12, -0.95, 1.7, 0.1));
    this.en('ryck', RYCK + 0.32, () => gondol.knuff(0.3, -0.3, 0.6));
    this.en('flopp', NER + 0.1, () => gondol.knuff(-0.2, 0.2, 0.7));
    this.en('boing', FAST, () => gondol.knuff(0.4, -1.5, 1.1, 0.2));
    const snurr = mellan(t, SNURR, FAST, 0.4), vind = mjuk(t, 7, 9) * (1 - mjuk(t, BILD.sken, BILD.sken + 2) * 0.6);
    gondol.steg(dt, -okar * 0.075 + Math.sin(t * 1.35) * 0.035 * vind + Math.sin(t * 13) * 0.16 * snurr, Math.sin(t * 1.05 + 1) * 0.045 * vind + Math.cos(t * 13) * 0.16 * snurr, Math.sin(t * 0.8) * 0.05 * vind + Math.sin(t * 9) * 0.1 * snurr);
    bana.satt(t);
    bana.g.updateMatrixWorld(true);
  }

  private hundarna(t: number, dt: number) {
    const { korg } = this.bana.gondol, steg = Math.max(dt, 1e-3);
    // Hur långt de har snurrat, och hur fast de sitter ihop.
    const varv = VARV * 2 * P * mjuk(t, SNURR, FAST - 0.05), ihop = mjuk(t, NER + 0.15, SNURR + 0.25), fast = mjuk(t, FAST - 0.3, FAST);
    this.hundar.forEach((d, i) => {
      const { f, ror } = d, forr = f.g.position.clone(), [hopp0, hopp1] = HOPP[i], ut = UT[i], s = i ? -1 : 1;
      const p = new V3();
      let mal = d.vinkel, tag = 12, springer = false, vy = 0;
      if (t < hopp0) {
        // Ute på kajen: fram till kanten, och sedan sats.
        const f0 = klam((t - ut.fran) / (ut.till - ut.fran)), u = f0 < 0.6 ? f0 * 1.28 : 0.768 + 0.232 * (1 - (1 - (f0 - 0.6) / 0.4) ** 2);
        p.copy(ut.k.getPointAt(klam(u)));
        const r = ut.k.getTangentAt(klam(u));
        springer = f0 > 0 && f0 < 0.94;
        mal = springer ? Math.atan2(r.x, r.z) : f0 > 0 ? P : t < HOR + 0.12 + i * 0.16 ? ut.mot : ut.upp;
        tag = f0 > 0 ? 12 : 9;
        // Den stora tar sats, för hon tänker göra det i ett enda kliv.
        const sats = i ? mjuk(t, hopp0 - 0.42, hopp0) : mjuk(t, hopp0 - 0.5, hopp0 - 0.05);
        if (f0 >= 1) {
          p.lerp(new V3(i ? -0.2 : -0.1, 0, i ? 1.15 : 0.95), sats);
          springer = sats > 0.05 && sats < 0.98;
          mal = P;
        }
      } else {
        if (!d.inne) {
          // Från och med hoppet gungar hunden med i korgen.
          korg.attach(f.g);
          f.g.rotation.set(0, d.vinkel - this.bana.gondol.g.rotation.y, 0);
          d.vinkel = f.g.rotation.y;
          forr.copy(f.g.position);
          d.inne = true;
          d.fran.copy(forr);
        }
        const q = klam((t - hopp0) / (hopp1 - hopp0)), fran = d.fran, land = LANDAR[i], ruta = RUTAN[i];
        if (q < 1) {
          p.copy(fran).lerp(new V3(...land), q);
          p.y = blanda(fran.y, G, q) + (i ? 0.14 : 0.42) * 4 * q * (1 - q);
          vy = (p.y - forr.y) / steg;
          mal = P;
        } else {
          // Vänd om och ställ dig vid rutan.
          const v = mjuk(t, hopp1 + 0.12, hopp1 + 0.62), fram = mjuk(t, hopp1 + 0.45, hopp1 + 1);
          p.set(...blanda3(land, ruta, fram));
          mal = P + (i ? 1 : -1) * P * v;
          tag = 40;
          springer = v > 0.02 && fram < 0.95;
          if (t > NER) {
            // Runt, runt, runt, sida vid sida, tills repet är slut.
            const fram2 = blanda(blanda(ruta[2], 0, ihop), BUNT.fram[i], fast), sida = blanda(blanda(ruta[0], s * 0.47, ihop), s * BUNT.isar, mjuk(t, SNURR, FAST)), c = Math.cos(varv), si = Math.sin(varv);
            p.set(sida * c + fram2 * si, G, -sida * si + fram2 * c);
            mal = varv;
            tag = 400;
            springer = t > SNURR - 0.05 && t < FAST - 0.1;
          }
        }
      }
      const luft = t >= hopp0 && t < hopp1;
      const sv = vrid(mal, d.vinkel) * Math.min(1, dt * tag);
      d.vinkel += sv;
      f.g.position.copy(p);
      f.g.rotation.y = d.vinkel;
      const langd = Math.hypot(p.x - forr.x, p.z - forr.z) / steg, snurrar = t > SNURR && t < FAST;
      // Blicken: upp mot visslingen, på gondolen, ut genom rutan, på repet och till sist upp mot norrskenet.
      const [sida, upp] = this.blicken(t, i);
      const { studs, strack } = ror.steg({
        fart: springer ? (snurrar ? 0.9 : Math.min(1, langd / 5.2 + 0.25)) : 0, vy: luft ? vy : 0, luft, svang: snurrar ? 0 : (sv / steg) * 0.5,
        ligger: Math.max(i ? 0 : mellan(t, hopp0 - 0.24, hopp0, 0.1) * 0.35, mellan(t, NER + 0.1, NER + 0.4, 0.12) * 0.25), skakar: i ? 0 : mellan(t, RYCK, RYCK + 0.42, 0.12) * 0.7,
        titta: springer && !snurrar ? null : { sida, upp }, bar: (!i && t > RYCK - 0.1 && t < NER) || t > BILD.sken + 0.5 || (t > FAST && t < BILD.sken),
      }, dt);
      f.g.position.y += springer ? studs : 0;
      f.g.scale.set(1 / Math.sqrt(strack), strack, 1 / Math.sqrt(strack));
      // Kinden plattas ut mot rutan när de slungas dit.
      const platt = mjuk(t, FAST - 0.06, FAST + 0.05) * (1 - mjuk(t, BILD.sken, BILD.sken + 0.4));
      f.huvud.scale.set(1 + platt * 0.1, 1 - platt * 0.03, 1 - platt * 0.16);
      this.platser[i] = { x: f.g.position.x, y: f.g.position.y, z: f.g.position.z, vinkel: d.vinkel };
    });
    // Andedräkten på rutan, i takt med att de andas.
    const [e, k] = this.hundar, vidRutan = (a: number) => mjuk(t, a, a + 0.8) * (1 - mjuk(t, RYCK - 0.2, RYCK + 0.6)), igen = mjuk(t, FAST + 0.02, FAST + 0.5);
    [e, k].forEach((d, i) => {
      const n = korg.worldToLocal(d.f.huvud.localToWorld(d.nos.clone())), andas = 0.62 + 0.3 * Math.sin(t * (i ? 2.4 : 3.3) + i), l = Math.hypot(n.x, n.z) || 1, rr = vidd(klam(n.y, -1, 1), GONDOL.r + 0.06);
      const w = Math.max(vidRutan(HOPP[i][1] + 1) * andas * 0.62, igen * (0.3 + 0.1 * Math.sin(t * 5 + i)));
      imma[i].set((n.x / l) * rr, n.y, (n.z / l) * rr, l > 0.9 ? w : 0);
    });
  }
  /** Vart de tittar, i radianer från nosens riktning: åt sidan och uppåt. */
  private blicken(t: number, i: number): [number, number] {
    const till = (a: number, b: number) => mjuk(t, a, b);
    if (t < HOPP[i][0]) {
      const h = this.hundar[i].f.g.position, m = this.bana.gondol.g.position, dx = m.x - h.x, dz = m.z - 4.15 - h.z, ser = till(3.5, 4);
      // Först i kassen, sedan upp mot visslingen, och när de har kommit fram på gondolen.
      const hor = till(HOR + i * 0.16, HOR + 0.35 + i * 0.16), vid = blanda(i ? 0.12 + 0.1 * Math.sin(t * 7) : -0.3 + 0.12 * Math.sin(t * 9), 0.62, hor);
      return [blanda(blanda(0, i ? -0.45 : 0.6, hor), vrid(Math.atan2(dx, dz), P), ser), blanda(vid, 0.06, ser)];
    }
    if (t > BILD.sken) return [i ? 0.8 : 0.55, 0.5];
    if (t > FAST) return [i ? 0.75 : -0.75, 0.1];
    if (t > SNURR) return [0, 0];
    // Den lilla får syn på änden som dinglar, och den stora ser vad som håller på att hända.
    const rep = till(9.7, 10.2) * (1 - till(NER, NER + 0.2));
    if (t > NER + 0.05) return [i ? 0.8 : -0.8, i ? -0.25 : 0.25];
    return i ? [blanda(0.3 * Math.sin(t * 0.9), 0.6, till(RYCK - 0.1, RYCK + 0.2)), blanda(0.22, 0.1, till(RYCK, RYCK + 0.2))] : [blanda(0.25 + 0.3 * Math.sin(t * 1.1), -0.62, rep), blanda(0.3, 0.12, rep)];
  }

  /** Repet: först i en ring på kroken, sedan i luften, och till sist tre varv runt dem båda. */
  private repet(t: number) {
    const { nystan } = this, { korg } = this.bana.gondol, e = this.hundar[0];
    const slak = Math.sin(t * 2.6) * 0.07, nos = korg.worldToLocal(e.f.huvud.localToWorld(e.nos.clone())), tar = mjuk(t, RYCK - 0.16, RYCK), drar = mellan(t, RYCK + 0.05, RYCK + 0.4, 0.14);
    const ande = blanda3([ANDEN[0] + slak, ANDEN[1], ANDEN[2] + slak * 0.4], [nos.x, nos.y, nos.z], tar);
    const hanger = nystan.ring([KROKEN[0] - drar * 0.03, KROKEN[1] - drar * 0.05, KROKEN[2] + 0.1], { r: 0.25, slut: ande });
    if (t < RYCK + 0.3) return nystan.satt(hanger);
    // Så långt repet är hoplindat. Sista varvet drar det åt så att det sitter.
    const f = mjuk(t, SNURR, FAST), los = 1 - mjuk(t, SNURR + 0.1, FAST), lag = nystan.runt(this.platser, { varv: 1.15 + 2.05 * f, vidd: 0.17 * los, ner: 0.3 * los, rum: (y) => vidd(klam(y, G, 1.2), GONDOL.r - 0.09) - 0.1, fas: -VARV * 2 * P * f + VARV * 2 * P * mjuk(t, SNURR, FAST - 0.05) + P });
    nystan.satt(hanger, lag, mjuk(t, RYCK + 0.3, NER + 0.22), 0.5, 0.12);
  }

  /** Ljuset går från kväll till natt medan de åker, och i molnet syns ingenting. */
  private vadret(t: number) {
    const s = this.scen, ner = t < 9.4 ? mellanljus(KVALL, SKYMNING, mjuk(t, 5.5, 9.4) * 0.75) : mellanljus(KVALL, SKYMNING, 0.75 + 0.25 * mjuk(t, 9.4, 11)), natt = mellanljus(SKYMNING, NATT, t < BILD.sken ? mjuk(t, 10.5, 14) * 0.55 : 1), bl = mjuk(t, 10, 11.5);
    sattLjus({ scen: s, sol: this.sol, luft: this.luft }, t < BILD.sken ? ner.map((q, k) => q + (natt[k] - q) * bl) : natt);
    const i_ = t < BILD.sken ? mjuk(t, 13.85, 14.56) : 1 - mjuk(t, BILD.sken + 0.05, BILD.sken + 1), fog = s.fog as THREE.Fog;
    fog.color.lerp(new THREE.Color(t < BILD.sken ? '#cfdaf6' : '#b9c9f2'), i_);
    fog.near = blanda(24, 0.4, i_);
    fog.far = blanda(130, 5.2, i_ ** 0.5);
    himmel.dolj.value = i_;
    himmel.hav.value = t < BILD.sken ? 0 : 1;
    // Norrskenet slår ut från fjället och över hela himlen.
    styrka.value = t < BILD.sken ? 0 : 1.2;
    himmel.utslag.value.set(-0.9, t < BILD.sken ? 9 : 2.9 * mjuk(t, BILD.sken + 0.75, BILD.sken + 3.1));
    this.himmel.position.copy(this.kam.position);
  }

  private kameran(t: number, form: number) {
    const k = this.kam, bort = Math.max(1, 1.5 / form), g = this.bana.mitten() as [number, number, number], f = (a: number, b: number) => mjuk(t, a, b);
    const satt = (p: P3, m: P3, sol: P3, mitt: P3, vid = 36) => {
      k.fov = vid;
      // På en smal skärm backar kameran från det den tittar på.
      k.position.set(m[0] + (p[0] - m[0]) * bort, m[1] + (p[1] - m[1]) * bort, m[2] + (p[2] - m[2]) * bort);
      k.lookAt(...m);
      this.sol.target.position.set(...mitt);
      this.sol.position.set(mitt[0] + sol[0], mitt[1] + sol[1], mitt[2] + sol[2]);
    };
    const vid = (d: P3): P3 => [g[0] + d[0], g[1] + d[1], g[2] + d[2]];
    if (t < BILD.kaj) satt(...akning(VID, t), [-9, 15, -12], [-4.5, 0, 4]);
    else if (t < BILD.fard) satt(...akning(KAJEN, t), [8, 16, 9], [0, 0, -1]);
    else if (t < BILD.sken) satt(vid(blanda3(blanda3([5.7, 0.35, 0.9], [4.35, 0.12, 0.15], f(8.5, 10.6)), [4.9, 0.22, -0.3], f(11.2, 12.8))), vid(blanda3([0, -0.05, 0.35], [0, -0.1, 0], f(8.5, 10.6))), [9, 13, 7], g);
    else { const [p, m] = akning(OVER, t); satt(vid(p), vid(m), [9, 13, 7], g, blanda(36, 46, f(15.8, 18.4))); }
    k.aspect = form;
    k.updateProjectionMatrix();
  }

  private en(namn: string, vid: number, f: () => void) {
    if (this.t < vid || this.gjort.has(namn)) return;
    this.gjort.add(namn);
    // Det som hoppades över ska inte låta i efterhand.
    if (this.t - vid < 0.4) f();
  }
  private ljuden(t: number) {
    const [liten, stor] = this.hundar, sista = t > BILD.framme - 0.6 ? 0.4 : 1;
    // Vinden, och linbanan som surrar och tickar.
    runt('miljo-vind', (0.12 + 0.1 * mjuk(t, 7, 10) + 0.08 * mjuk(t, 13.4, 14.4) * (1 - mjuk(t, 14.8, 16))) * sista);
    runt('surr', (0.05 + 0.05 * mjuk(t, 6.5, 9)) * (1 - 0.6 * mjuk(t, 9, 10)) * sista, 0.6 + 0.25 * mjuk(t, 6.5, 9.4));
    this.en('kassen', -0.2, () => [0, 0.3].forEach((om) => ljud.snus(om)));
    this.en('vissling', HOR - 0.12, () => ljud.vissling(0, 0.8));
    this.en('igen', 2.45, () => ljud.vissling(0, 0.6));
    this.en('skall1', 3.42, () => (ljud.skall(true), liten.ror.skall()));
    this.en('skall2', 3.84, () => (ljud.skall(false), stor.ror.skall()));
    this.en('lucka', 4.35, () => spela('lucka', { styrka: 0.4 }) || ljud.duns(0.2, 'tra-duns'));
    this.en('hopp0', HOPP[0][0], () => spela('svep', { styrka: 0.2, fart: 1.2 }));
    this.en('i0', HOPP[0][1], () => ljud.duns(0.16, 'tra-duns'));
    this.en('hopp1', HOPP[1][0], () => spela('svep', { styrka: 0.34, fart: 0.8 }));
    this.en('i1', HOPP[1][1], () => (ljud.duns(0.55, 'tra-duns'), spela('gnissel', { styrka: 0.22, om: 0.12, fart: 0.8 })));
    this.en('stangs', STANGS + 0.42, () => (spela('dorr', { styrka: 0.4 }) || ljud.duns(0.2, 'tra-duns'), ljud.klick()));
    // Gondolerna som kommer emot susar förbi.
    [9.3, 10.5, 11.5, 12.5].forEach((a, i) => this.en(`mote${i}`, a, () => spela('svep', { styrka: 0.1, fart: 0.55, pan: 0.3 })));
    this.en('nos', 8.9, () => [0, 0.24, 0.5].forEach((om) => ljud.snus(om)));
    this.en('drar', RYCK, () => (spela('rep-knak', { styrka: 0.4 }), spela('svep', { styrka: 0.24, om: 0.25 })));
    this.en('flopp', NER + 0.1, () => (spela('klafs', { styrka: 0.14, fart: 0.7 }), ljud.duns(0.24, 'tra-duns')));
    for (let i = 0; i < 9; i++) this.en(`runt${i}`, SNURR + 0.15 + i * 0.155, () => (ljud.tass('tra', i % 2 === 0, 1), i % 3 === 0 && spela('svep', { styrka: 0.2, fart: 0.9 + i * 0.05 })));
    this.en('boing', FAST - 0.02, () => (spela('rep-knak', { styrka: 0.6, fart: 1.2 }), spela('studs', { styrka: 0.5, fart: 0.8 }), pomf(1)));
    this.en('gnissel', FAST + 0.16, () => spela('gnissel', { styrka: 0.2, fart: 1.5 }));
    // Över molnen: det blir tyst, och så breder ackordet ut sig med norrskenet.
    this.en('upp', BILD.sken + 0.05, () => spela('svep', { styrka: 0.4, fart: 0.45 }));
    this.en('sken', BILD.sken + 0.7, () => [0, 2, 3, 5, 7, 8, 10].forEach((k, i) => (skenklang(k - 5, 0.13, i * 0.26, 3.2, 0.35), i > 2 && isklang(k - 3, 0.035, 0.1 + i * 0.26))));
    this.en('klart', BILD.sken + 2.7, () => klart(0, 1, 0.06));
  }
  stang() {
    this.fram?.stang();
    imma.forEach((q) => q.set(0, 0, 0, 0));
    himmel.utslag.value.set(0, 9);
    himmel.dolj.value = 0;
    slapp(this.scen);
  }
}
