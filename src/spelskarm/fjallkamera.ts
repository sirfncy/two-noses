import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import { GONDOLMATT } from '../regler/gondolen';
import { banhojd, FLAMMAR } from '../regler/slade';
import type { P3 } from './mjuk';
import { Mjukstart } from './mjukstart';
import { storm } from './blastvy';
import { himmel } from './fjallhimmel';
import { dimma } from './former';
import type { Kronan } from './kronan';
import type { Varld } from '../regler/varld';
import type { Varldsvy } from './varldsvy';

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const V3 = THREE.Vector3;
/** Var molnen ligger. Åker kameran genom dem blir allt vitt en stund. */
const MOLNEN = 11.4;
/** I hoppet åker kameran med på höger sida: så långt från släden, så högt, och där släden är mitt i bilden. Kronan slår ut rakt bakom den. */
const BREDVID = { ut: 17, y: 30.4, z: -1102.6 }, KRONAN = [-Math.PI / 2, 0.235] as const;

/** Vilket läge kameran har, dess plats, vad den tittar på och hur snabbt den följer med. */
/** Rummet med blank is som hundarna är vid, så länge det inte är löst. */
export function blankrum(v: Varld) {
  const { blank } = v.egna as Fjallet, rum = blank.rum[blank.nasta()], [a, o] = v.hundar;
  return rum && Math.max(a.z, o.z) < rum.d.z + 7 && (a.z + o.z) / 2 > rum.b.slut - 9 ? rum : null;
}
interface Vinkel { namn: 'gubben' | 'kanten' | 'aker' | 'hoppar' | 'toppen' | 'vaggen' | 'vinschen' | 'himlen' | 'gropen' | 'djupet' | 'bjornen' | 'gondolen' | 'krasch' | 'platan' | 'kriget' | 'lavinen' | 'halsduken' | 'slutet' | 'sjon' | 'hem' | 'liften' | 'kanonen' | 'blanken'; lage: P3; mal: P3; f: number; vikt: number; fov?: number }
/** Så många sekunder tar det att gå över till ett läge. `spelet` är den vanliga kameran. */
const BYTE = { spelet: 1.9, gubben: 1.1, vaggen: 1.9, vinschen: 1.5, kanten: 1.3, aker: 1, hoppar: 1.25, toppen: 1.4, halsduken: 1.5, slutet: 2.2, himlen: 1.3, gropen: 1.2, djupet: 1.3, bjornen: 1.7, sjon: 1.5, hem: 1.6, gondolen: 1.5, krasch: 1.1, platan: 1.3, kriget: 1.3, lavinen: 1.2, liften: 1.8, kanonen: 1.7, blanken: 1.6 };
type Namn = keyof typeof BYTE;
/** Så långt framför kameran ligger punkten den tittar på när två lägen blandas. */
const BLICK = 20;
/** Klyftorna man kan ramla ner i: den främre och den bakre kanten, i z. */
const KLYFTOR = [[-17, -33.5], [-64, -73.2]];

/**
 * Byter mellan två kameror utan ryck. Den nya börjar gälla på en gång, men skillnaden mellan dem, och skillnaden i fart, läggs på och tonar ut till noll.
 * Allt räknas på samma sätt: platsen, punkten den tittar på och bildvinkeln.
 */
class Overgang {
  private namn: Namn = 'spelet';
  private ut: number[] | null = null;
  private ra: number[] = [];
  private fart: number[] = [];
  private d: number[] = [];
  private dv: number[] = [];
  private t = 9;
  private ny = false;
  borja() { this.ut = null; }
  /** Hur fort bilden rör sig just nu, så att det nya läget kan börja i samma fart. */
  get farten() { return this.ut ? this.fart : null; }
  steg(namn: Namn, ra: number[], dt: number) {
    const d = Math.max(dt, 1 / 240), fore = this.ut;
    if (!fore) (this.t = 9), (this.ny = false), (this.fart = ra.map(() => 0));
    else if (namn !== this.namn) (this.d = ra.map((q, i) => fore[i] + this.fart[i] * d - q)), (this.dv = ra.map(() => 0)), (this.t = 0), (this.ny = true);
    else {
      if (this.ny) (this.dv = ra.map((q, i) => this.fart[i] - (q - this.ra[i]) / d)), (this.ny = false);
      this.t += d;
    }
    this.namn = namn;
    this.ra = ra;
    const T = BYTE[namn], s = Math.min(1, this.t / T), a = 1 - s * s * s * (10 - 15 * s + 6 * s * s), b = T * (s - s * s * s * (6 - 8 * s + 3 * s * s));
    const ut = s < 1 ? ra.map((q, i) => q + this.d[i] * a + this.dv[i] * b) : ra;
    if (fore) this.fart = ut.map((q, i) => (q - fore[i]) / d);
    return (this.ut = ut);
  }
}

/**
 * Spelets vanliga kamera tittar ner på hundarna. Här får vissa ställen en egen: på norrskensvägen ligger den lågt, så att himlen och nästa ö syns, den åker med släden, och den ser hoppet från sidan, över molnen och mot norrskenet.
 * Platsen räknas om efter den vanliga kameran och tonar över från den, utan klipp.
 */
export class Fjallkamera {
  private start = [new Mjukstart(), new Mjukstart()];
  private lage = new V3();
  private mal = new V3();
  private fov = 36;
  private namn: Namn = 'spelet';
  private over = new Overgang();
  /** Hur långt runt hundarna kameran har gått i lavinen: 1 är mitt framför dem. */
  vand = 0;
  /** Hur mycket motljus det är just nu: 1 är en ren siluett. */
  motljus = 0;

  private valj(vy: Varldsvy, slade: THREE.Vector3, aspect: number): Vinkel | null {
    const smal = Math.max(1, 1.35 / aspect), { v } = vy, S = (v.egna as Fjallet).slade, [a, o] = v.hundar, x = (a.x + o.x) / 2, z = (a.z + o.z) / 2, isar = Math.hypot(a.x - o.x, (a.z - o.z) * 1.2);
    if (vy.film) return null;
    // På kanten står kameran snett bakom, så att man ser hur släden vickar och hur långt ner det är.
    if (S.lage === 'vickar') return { namn: 'kanten', lage: [slade.x + 6.2, S.d.y + 3.9, slade.z + 10.4 * smal], mal: [slade.x - 0.5, S.d.y + 0.5, slade.z - 2.6], f: 3, vikt: 1 };
    if (S.lage === 'aker') {
      const { x: sx, z: sz } = slade, gy = banhojd(S.d, sz), bakom = banhojd(S.d, sz + 8), ivag = mjukt((S.tid - 0.1) / 1.7), hal = sz < S.d.sjo[0] && sz > S.d.sjo[1] ? Math.sin(klam((S.d.sjo[0] - sz) / (S.d.sjo[0] - S.d.sjo[1])) * Math.PI) : 0, kvar = sz - S.d.hopp.fran[2], sats = mjukt(1 - kvar / 16);
      // Först lågt bakom släden, så att kanten och molnen syns. Sedan högre, med lavinen i underkanten. På isen kommer den närmare.
      const bort = mot(14.5, 19, ivag) * smal * (1 - hal * 0.14) - sats * 2, upp = mot(8.4, 11, ivag) * (1 - hal * 0.22) - sats * 4;
      return { namn: 'aker', lage: [sx * 0.5, bakom + upp, sz + bort], mal: [sx * 0.68, gy + mot(1.6, -0.1, ivag) + hal * 0.7 + sats * 5, sz - 7], f: 5.5, vikt: 1, fov: 36 + klam((S.fart - 8) / 6) * 6 };
    }
    if (S.lage === 'hoppar') {
      const f = S.tid / S.d.hopp.tid, sida = mjukt((f - 0.08) / 0.26) * (1 - mjukt((f - 0.8) / 0.2)), { x: sx, y: sy, z: sz } = slade, { ut, y, z: mitt } = BREDVID;
      // Först bakom, upp genom molnen. Sedan bredvid, rakt från sidan: molnhavet i nederkanten, och släden som sakta glider åt höger och stiger upp i ljuset.
      const z_ = mitt + (sz - mitt) * 0.55, efter: P3 = [sx * 0.5, sy + mot(6, 5.4, f), sz + 15 * smal], bredvid: P3 = [ut * smal, y, z_], m1: P3 = [sx, sy + 1.6, sz - 6], m2: P3 = [0, y + 2.3 * smal, z_];
      return { namn: 'hoppar', lage: efter.map((q, k) => mot(q, bredvid[k], sida)) as P3, mal: m1.map((q, k) => mot(q, m2[k], sida)) as P3, f: 6, vikt: 1, fov: 38 - sida * 3 };
    }
    // Lavinen: kameran går runt hundarna och springer före dem, baklänges, så att snön syns bakom dem.
    const { lavin, lift } = v.egna as Fjallet;
    if (this.vand > 0.001) {
      const zz = mot(lavin.forrZ, lavin.z, vy.andel), f = mjukt(this.vand), w = Math.PI * f, bort = mot(12.5, 15.5, f) * smal, kz = zz + Math.cos(w) * bort, mark = Math.max(lavin.hojd(kz), lavin.hojd(zz) - 3), sida = Math.sin(w);
      // När snön släpper är den låg, så att raset tornar upp sig. Sedan stiger den, så att hundarna syns över det som är i vägen.
      const upp = mot(mot(8.5, lavin.lage === 'rasar' ? 5.2 : 8.2, f), 9.2, sida), blick = lavin.lage === 'rasar' ? 5.5 : 1.4;
      return { namn: 'lavinen', lage: [x * 0.4 + sida * bort * 0.92, mot(lavin.hojd(zz), mark, f) + upp, kz], mal: [x * 0.6, lavin.hojd(zz) + mot(0.9, blick, f), zz + mot(-3.2, 2.5, f)], f: 9, vikt: 1, fov: mot(36, 43, f) };
    }
    // I liften åker kameran bakom dem, strax över linan och till vänster om den, så att det som kommer syns i god tid och ingen bjälke går framför hundarna.
    if (lift.lage === 'aker' || lift.lage === 'kanar') {
      const zz = mot(lift.forrZ, lift.z, vy.andel), hx = mot(lift.forrX, lift.x, vy.andel), kz = zz + 10.6 * smal;
      return { namn: 'liften', lage: [hx * 0.5 - 2.4, lift.hojd(zz) + 6.9, kz], mal: [hx * 0.7 - 0.3, lift.hojd(zz - 5) + 0.4, zz - 5], f: 7, vikt: 1 };
    }
    // När de drar i halsduken är kameran nära, så att man ser vad de får upp. Efter ylet backar den och ställer sig så att hundarna och halsduken ryms hela under slutets skylt, med norrskenet ovanför.
    const { halsduk: H } = v.egna as Fjallet, [hx, hy, hz] = H.plats;
    if (this.ylat > 0.35) return { namn: 'slutet', lage: [hx + 0.6, hy + 4.8, hz + 15.4 * smal], mal: [hx + 0.6, hy + 4.8 - 0.55 * smal, hz + 5 * smal], f: 2.6, vikt: 1 };
    if (H.dragen > 0) return { namn: 'halsduken', lage: [hx, hy + 3.3, hz + 11 * smal], mal: [hx, hy + 1.25, hz], f: 2.6, vikt: 1 };
    // Uppe på toppen ligger kameran lågt, med bergen och norrskenet rakt fram.
    if (z < -1106) {
      // Går någon ut på sluttningen runt toppen tittar den lägre och backar, så att båda är kvar i bilden.
      const ner = Math.min(3, Math.max(0, S.d.slut[1] - 0.3 - Math.min(a.y, o.y))), bort = (15.5 + Math.max(0, isar - 5) * 0.8 + ner * 1.2) * smal, lugn = S.lage === 'landar' ? 3 : 2.2;
      return { namn: 'toppen', lage: [x * 0.7, S.d.slut[1] + 4.5, z + bort], mal: [x * 0.85, S.d.slut[1] + 2.9 - ner * 0.6, z - 4], f: lugn, vikt: 1 };
    }
    // Snögubben får tillbaka sitt huvud: kameran tittar dit en kort stund.
    const { kulan } = v.egna as Fjallet, { x: gx, z: gz } = kulan.d.kropp;
    if (kulan.lost && kulan.hem < 2.7 && Math.max(a.z, o.z) < kulan.d.bort + 2) return { namn: 'gubben', lage: [mot(x, gx, 0.3), kulan.d.y + 9.4, Math.max(z, gz + 1) + 14.5 * smal], mal: [mot(x, gx, 0.5), kulan.d.y + 2.6, mot(z, gz, 0.5) - 0.5], f: 3, vikt: 1 };
    // Vid isväggen väntar kameran tills båda är nära. Medan den lilla vevar är den så nära den kan: båda hundarna och nästa istunga ska rymmas.
    const { vinsch } = v.egna as Fjallet, L = v.med('skall'), liten = v.hundar[L], stor = v.hundar[1 - L], kvar = this.namn === 'vaggen' || this.namn === 'vinschen' ? 1.2 : 0;
    const vidVaggen = z < -61 + kvar && z > -76.4 - kvar && Math.max(a.z, o.z) < -59.5 + kvar && Math.min(a.y, o.y) < 9.6 + kvar * 0.3;
    if (vidVaggen && vinsch.hakad && !vinsch.klar() && vinsch.paHyllan(liten)) {
      const ner = Math.min(stor.y, liten.y) - 1, topp = Math.min(13.7, Math.max(stor.y + 4.3, 10.9)), v0 = Math.min(stor.x, liten.x, -0.6) - 1.5, h0 = Math.max(liten.x, 7.6) + 1.3, bort = Math.max(topp - ner, (h0 - v0) / aspect) / 0.605;
      // Hänger den stora långt ner står kameran så högt att den ser över kanten framför klyftan.
      const over = stor.y + (Math.max(0, 5.2 - stor.y) / 6.7) * bort;
      return { namn: 'vinschen', lage: [mot(v0, h0, 0.5), Math.max(mot(ner, topp, 0.5) + 2.6, over), -70.6 + bort], mal: [mot(v0, h0, 0.5), mot(ner, topp, 0.5), -71.6], f: 2.4, vikt: 1 };
    }
    // Den som har ramlat ner i någon av klyftorna syns hela vägen upp igen, fast kanten är hög.
    const { rep } = v.egna as Fjallet, nere = v.hundar.find((h, i) => !h.ombord && (h.y < 2.6 || (h.y < 5 && (rep.faller[i] !== null || (h.z < -66 && h.x > -1.5 && h.x < 5.1)))) && KLYFTOR.some(([fram, bak]) => h.z < fram && h.z > bak));
    // Står vännen högst uppe på isväggen måste hela höjden rymmas i bilden.
    if (nere && Math.max(a.y, o.y) > 8) return { namn: 'djupet', lage: [x * 0.8, 17.5, -72 + 25.5 * smal], mal: [x * 0.86, 6.2, -72], f: 2.6, vikt: 1 };
    if (nere) return { namn: 'gropen', lage: [mot(x, nere.x, 0.5) * 0.85, 17.5 + isar * 0.3, nere.z + (10.5 + isar * 0.25) * smal], mal: [mot(x, nere.x, 0.5) * 0.92, 2, nere.z - 1.6], f: 2.6, vikt: 1 };
    // Vid isväggen backar kameran, så att man ser både golvet, hyllan och kanten högst upp.
    if (vidVaggen) {
      const bort = (19.5 + Math.max(0, isar - 9) * 0.6) * smal;
      return { namn: 'vaggen', lage: [x * 0.6, 13, -72 + bort], mal: [x * 0.72, 7.1, -73.4], f: 2.2, vikt: 1 };
    }
    // Gondolen ses snett bakifrån, så att man ser båda hundarna, isen på vajern och hur djupt det är under dem.
    const { gondolen, bjornen, ungen } = v.egna as Fjallet, { lage: G, pose, forr } = gondolen;
    if (G === 'rullar' || G === 'drar' || G === 'faller') {
      const [gx, gy, gz] = gondolen.punkt(gondolen.gatt), y = gy - GONDOLMATT.lina;
      return { namn: 'gondolen', lage: [gx + 5.4, y + 3.7, gz + 9.8 * smal], mal: [gx + 0.15, y + 2.35, gz - 2.4], f: 3.2, vikt: 1 };
    }
    if (G === 'aker' || G === 'tippar') {
      const [gx, gy, gz] = pose.p.map((q, k) => mot(forr.p[k], q, vy.andel));
      return { namn: 'krasch', lage: [gx * 0.7 + 2.4, gy + 7.6, gz + 11.5 * smal], mal: [gx * 0.9 + 0.2, gy + 0.8, gz - 1], f: 4, vikt: 1 };
    }
    // Snöbollskriget: båda vallarna syns hela tiden, och kameran står still. Den ser ner brant, så att bågen vid isväggen inte är i vägen.
    const { krig } = v.egna as Fjallet;
    if (krig.lage !== 'vantar') {
      const [kx, ky, kz] = krig.d.mitt, bort = Math.max(14.5, 9 / (0.325 * aspect));
      return { namn: 'kriget', lage: [kx, ky + bort * 0.82, kz + bort * 0.58], mal: [kx, ky + 0.4, kz - 0.7], f: 2.6, vikt: 1 };
    }
    // Genom hålet i vallen och bort till släden är kameran nära och högt upp, innanför linbanans stolpe.
    const { rulle } = v.egna as Fjallet;
    const uppe = z > lavin.d.start - 1 || z < lift.d.topp + 2;
    if (rulle.klar && uppe && S.lage === 'vantar' && Math.max(a.z, o.z) < rulle.d.vall.fram + 3.5) {
      const bort = (9.4 + Math.max(0, isar - 6) * 0.7) * smal;
      return { namn: 'platan', lage: [x * 0.9, rulle.d.vall.y + 6.9 + (bort - 9.4) * 0.45, z + bort], mal: [x * 0.94, rulle.d.vall.y + 0.5, z - 2.2], f: 2.6, vikt: 1 };
    }
    // På den blanka isen syns hela rummet först, så att man kan räkna ut var man stannar. Den kommer närmare när hundarna har kommit längre in, och ser hela tiden det som är kvar.
    const rum = blankrum(v);
    if (rum) {
      // Från tre meter snö framför isen till en bit bakom den bortre väggen, i 52 graders lutning.
      const { y } = (v.egna as Fjallet).blank.plan, fram = rum.d.z + 3, bak = rum.b.slut - 5, nu = klam(Math.max(a.z, o.z) + 4.5, mot(bak, fram, 0.64), fram), nara = (fram - nu) / (fram - bak) / 0.36, kx = x * mot(0.12, 0.6, nara);
      const ut = Math.max(Math.abs(a.x - kx), Math.abs(o.x - kx)) + 1.5, hojd = Math.max(((nu - bak) / 1.119) * smal, ut / (0.374 * aspect)), kz = nu + hojd * 0.364;
      return { namn: 'blanken', lage: [kx, y + hojd, kz], mal: [kx, y, kz - hojd * 0.781], f: 1.8, vikt: 1 };
    }
    // Vid snökanonen syns hela trappan och båda stränderna, även när hundarna är på var sin sida.
    const { kanon } = v.egna as Fjallet;
    if (!kanon.klar && Math.max(a.z, o.z) < kanon.d.kant[0] + 7.5 && z > kanon.d.kant[1] - 5) {
      const [k0, k1] = kanon.d.kant, y = kanon.d.y, isar_ = klam((Math.abs(a.z - o.z) - 12) / 9);
      return { namn: 'kanonen', lage: [x * 0.12, y + 13.6 + isar_ * 1.6, k0 + 15.5 * smal - isar_ * 1.2], mal: [x * 0.1, y - 2.2, (k0 + k1) / 2 + 2.4 - isar_ * 3], f: 2.2, vikt: 1 };
    }
    // Hos björnen ligger den högt, så att ljuset och skuggorna bakom isblocken syns. När hon jagar är den längre bak, med henne mellan sig och hundarna.
    if (!bjornen.lost && z < -270.5 && z > -366 && Math.max(a.z, o.z) < -266) {
      const jagar = bjornen.forbi(), bred = Math.abs(a.x - o.x) / 2 + 2, bort = Math.max(jagar ? 17.5 : 15.5, bred / (0.325 * aspect)), bak = Math.max(a.z, o.z) + Math.min(2.8, Math.abs(a.z - o.z) * 0.28), y = bjornen.d.y;
      return { namn: 'bjornen', lage: [x * 0.55, y + (jagar ? 8.4 : 10.4), Math.max(z + bort, bak + 11)], mal: [x * 0.62, y + 0.7, z - (jagar ? 3 : 5.2)], f: 2.6, vikt: 1 };
    }
    // Vid sjön ser man ner på isen, så att sprickorna och rännan syns. På vägen hem ligger den lägre, och när mamman slår sönder muren syns hela hon.
    const U = ungen.d;
    if (bjornen.lost && !ungen.klar && Math.max(a.z, o.z) < U.strand[0] + 5 && z > U.mur.z - 4) {
      const iland = ungen.unge.lage !== 'flaket', slut = ungen.hemtid > 0, isar_ = Math.abs(a.z - o.z), bred = Math.abs(a.x - o.x) / 2 + 2.2, bort = Math.max(iland ? 12.5 : 13.5, bred / (0.325 * aspect), isar_ * 0.75 + 8);
      if (slut) return { namn: 'hem', lage: [0.7, U.y + 9.4, U.hem[1] + 11.5], mal: [0.8, U.y + 0.9, U.hem[1] - 1.4], f: 2.4, vikt: 1 };
      // Den som knuffar flaket är närmast kameran. Bildens nederkant når `z + bort * 0.367` på isen, så bilden flyttas bakåt tills hela hunden och flaket ryms ovanför den.
      const zz = z + Math.max(0, Math.max(a.z, o.z, iland ? -999 : ungen.flak.z) + 2.4 - (z + bort * (iland ? 0.42 : 0.367)));
      return { namn: iland ? 'hem' : 'sjon', lage: [x * 0.6, U.y + bort * (iland ? 0.6 : 0.82), zz + bort * (iland ? 1 : 0.86)], mal: [x * 0.72, U.y + 0.2, zz - (iland ? 2.6 : 2)], f: 2.6, vikt: 1 };
    }
    // I blåsten ser den ner på hundarna. När det mojnar sänker den sig, och himlen kommer fram.
    const vikt = mjukt((-187 - z) / 9) * (1 - mjukt((-366 - z) / 9)) * (1 - mjukt(storm.value * 1.1));
    if (vikt <= 0) return null;
    // Den som ramlar bärs upp av ett moln. Kameran följer inte med ända ner.
    const hog = Math.max(a.y, o.y), y = Math.max(Math.min(a.y, o.y), hog - 2.6), grop = v.hundar.find((h) => !h.ombord && h.paMarken && h.y < 13 && h.z < -234 && h.z > -244.5);
    if (grop) return { namn: 'gropen', lage: [grop.x * 0.8, 28, grop.z + 11.5], mal: [grop.x * 0.9, 13, grop.z - 1], f: 2.4, vikt };
    const bort = (17 + Math.max(0, isar - 5) * 0.8) * smal;
    // Snön vid det sista valvet är högre än hundarna. Därför ser kameran ner bakom den tills båda har gått en bit därifrån.
    const forbi = U.valv[1] - Math.max(a.z, o.z), ner = mjukt((forbi + 8) / 3) * mjukt((8 - forbi) / 3), avst = Math.max(11.5 * smal, 8 + isar * 0.9);
    return { namn: 'himlen', lage: [x * 0.8, y + mot(5.7 + bort * 0.035, avst * 1.02, ner), z + mot(bort, avst * 0.84, ner)], mal: [x * 0.9, y + mot(3.5, 0.6, ner), z - mot(3.5, 1.6, ner)], f: 3, vikt };
  }

  /** `slade` är där släden ritades. */
  rita(vy: Varldsvy, kam: THREE.PerspectiveCamera, slade: THREE.Vector3, kronan: Kronan, dt: number) {
    const { lavin } = vy.v.egna as Fjallet, runt = lavin.pagar && lavin.lage !== 'stannar' && !vy.film && !(lavin.lage === 'rasar' && lavin.tid < 0.25);
    this.vand = vy.film ? 0 : klam(this.vand + (runt ? dt / 1.9 : -dt / 1.5));
    this.ylat = vy.v.klar ? this.ylat + dt : 0;
    const q = this.valj(vy, slade, kam.aspect), S = (vy.v.egna as Fjallet).slade;
    const { over } = this, fram = new V3(0, 0, -BLICK).applyQuaternion(kam.quaternion).add(kam.position), namn = q?.namn ?? 'spelet';
    let ra = [...kam.position.toArray(), ...fram.toArray(), kam.fov];
    if (q) {
      const fov = q.fov ?? 36;
      if (namn !== this.namn) {
        // Det nya läget släpar efter precis så mycket som farten kräver.
        const v = over.farten ?? ra.map(() => 0);
        this.lage.set(...q.lage).addScaledVector(new V3(v[0], v[1], v[2]), -1 / q.f);
        this.mal.set(...q.mal).addScaledVector(new V3(v[0], v[1], v[2]), -1 / q.f);
        for (const s of this.start) s.borja(v[0], v[1], v[2]);
        this.fov = fov;
      } else {
        const f = 1 - Math.exp(-q.f * dt);
        // Flyttar sig målet långt på en gång, som när vinschen är klar, tar kameran fart i stället för att rycka till.
        this.start[0].steg(this.lage, new V3(...q.lage), f, dt);
        this.start[1].steg(this.mal, new V3(...q.mal), f, dt);
        this.fov += (fov - this.fov) * Math.min(1, dt * 3);
      }
      const egen = [...this.lage.toArray(), ...this.mal.clone().sub(this.lage).setLength(BLICK).add(this.lage).toArray(), this.fov];
      ra = ra.map((n, k) => mot(n, egen[k], q.vikt));
    }
    this.namn = namn;
    if (vy.film) over.borja();
    else {
      const n = over.steg(namn, ra, dt);
      kam.position.set(n[0], n[1], n[2]);
      kam.lookAt(n[3], n[4], n[5]);
      kam.fov = n[6];
      // Den här vyn är redan gjord för skylten. Bildens egen lutning räknar på en annan kamera och skulle trycka ner hundarna under kanten.
      if (namn === 'slutet' && kam.view) kam.view.offsetY = kam.userData.rak ?? 0;
      kam.updateProjectionMatrix();
      kam.updateMatrixWorld();
    }
    // Hoppet: när släden kommer upp ur molnen mörknar himlen. Högst upp flammar norrskenet upp bakom den (`fjall:flammar`), och hundarna blir svarta mot ljuset.
    const flyger = S.lage === 'hoppar', f = flyger ? S.tid / S.d.hopp.tid : 0;
    if (flyger && f < FLAMMAR) kronan.andas(...KRONAN, (FLAMMAR - f) * S.d.hopp.tid);
    himmel.mane.value.w = 0;
    this.motljus = flyger ? mjukt((f - 0.24) / 0.14) * (1 - mjukt((f - 0.78) / 0.17)) : 0;
    // Genom molnen: allt blir vitt en kort stund.
    const inne = S.lage === 'aker' || flyger ? Math.exp(-(((kam.position.y - MOLNEN) / 1.7) ** 2)) * +(slade.z > -866 || slade.z < -1072) : lavin.lage === 'vitt' && lavin.avst < 2 ? 1 : 0;
    this.molnen += (inne - this.molnen) * Math.min(1, dt * (lavin.lage === 'vitt' ? 14 : 6));
    this.langst = Math.max(...vy.v.hundar.map((h) => kam.position.distanceTo(new V3(h.x, h.y, h.z))));
  }
  /** Sekunder sedan de ylade på toppen. */
  private ylat = 0;
  /** Så långt är det från kameran till den hund som är längst bort. */
  private langst = 15;
  /** Hur mycket kameran är inne i molnen, från 0 till 1. */
  molnen = 0;
  /** Kronan slår ut: bakom släden i hoppet, och rakt fram när de ylar på toppen. */
  sla(kronan: Kronan, yl: boolean) {
    if (yl) kronan.sla(0, 0.17, 3.4);
    else kronan.sla(...KRONAN, 2.3);
  }
  /** Gör ljuset till motljus och låter dimman sluta sig i molnen. Anropas sist, när scenens ljus är satt. */
  ljuset(sol: THREE.DirectionalLight, luft: THREE.HemisphereLight, scen: THREE.Scene) {
    sol.intensity *= 1 - 0.97 * this.motljus;
    luft.intensity *= 1 - 0.89 * this.motljus;
    himmel.dolj.value = this.molnen;
    // Snöröken gör luften tjock på håll, men aldrig där hundarna är.
    if (storm.value > 0.004 && scen.fog instanceof THREE.Fog) {
      const s = mjukt(storm.value), nara = Math.max(15.5, this.langst + 1);
      scen.fog.color.lerp(new THREE.Color('#a9c0ee'), s * 0.8);
      dimma.farg.value.copy(scen.fog.color);
      scen.fog.near = dimma.nara.value = mot(scen.fog.near, nara, s);
      scen.fog.far = dimma.langt.value = mot(scen.fog.far, nara + 16.5, s);
    }
    if (this.molnen < 0.004 || !(scen.fog instanceof THREE.Fog)) return;
    const m = mjukt(this.molnen), vit = new THREE.Color('#b9caf4');
    scen.fog.color.lerp(vit, m);
    dimma.farg.value.copy(scen.fog.color);
    scen.fog.near = dimma.nara.value = mot(scen.fog.near, 0.5, m);
    scen.fog.far = dimma.langt.value = mot(scen.fog.far, 13, m);
  }
}
