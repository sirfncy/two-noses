import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import { banhojd } from '../regler/slade';
import type { P3 } from './mjuk';
import { storm } from './blastvy';
import { himmel } from './fjallhimmel';
import { dimma } from './former';
import type { Varldsvy } from './varldsvy';

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const V3 = THREE.Vector3;
/** Var molnen ligger. Åker kameran genom dem blir allt vitt en stund. */
const MOLNEN = 11.4;
/** Så långt åt sidan månen står medan släden flyger förbi den, och hur stor den är. */
const FLYKT = 0.86, STOR = 0.21;

/** Kamerans plats, vad den tittar på och hur snabbt den följer med. */
interface Vinkel { lage: P3; mal: P3; f: number; vikt: number; fov?: number }

/**
 * Spelets vanliga kamera tittar ner på hundarna. Här får vissa ställen en egen: på norrskensvägen ligger den lågt, så att himlen och nästa ö syns, den åker med släden, och den ser hoppet från sidan mot månen.
 * Platsen räknas om efter den vanliga kameran och tonar över från den, utan klipp.
 */
export class Fjallkamera {
  private lage = new V3();
  private mal = new V3();
  private har = false;
  private vikt = 0;
  private fov = 36;
  private blick = new THREE.PerspectiveCamera();
  /** Hur mycket motljus det är just nu: 1 är en ren siluett. */
  motljus = 0;

  private valj(vy: Varldsvy, slade: THREE.Vector3, smal: number): Vinkel | null {
    const { v } = vy, S = (v.egna as Fjallet).slade, [a, o] = v.hundar, x = (a.x + o.x) / 2, z = (a.z + o.z) / 2, isar = Math.hypot(a.x - o.x, (a.z - o.z) * 1.2);
    if (vy.film) return null;
    // På kanten står kameran snett bakom, så att man ser hur släden vickar och hur långt ner det är.
    if (S.lage === 'vickar') return { lage: [slade.x + 6.2, S.d.y + 3.9, slade.z + 10.4 * smal], mal: [slade.x - 0.5, S.d.y + 0.5, slade.z - 2.6], f: 3, vikt: mjukt(S.tid / 0.9) };
    if (S.lage === 'aker') {
      const { x: sx, z: sz } = slade, gy = banhojd(S.d, sz), bakom = banhojd(S.d, sz + 8), ivag = mjukt((S.tid - 0.2) / 2.2), hal = sz < S.d.sjo[0] && sz > S.d.sjo[1] ? Math.sin(klam((S.d.sjo[0] - sz) / (S.d.sjo[0] - S.d.sjo[1])) * Math.PI) : 0, kvar = sz - S.d.hopp.fran[2], sats = mjukt(1 - kvar / 16);
      // Först lågt bakom släden, så att kanten och molnen syns. Sedan högre, med lavinen i underkanten. På isen kommer den närmare.
      const bort = mot(14.5, 19, ivag) * smal * (1 - hal * 0.14) - sats * 2, upp = mot(6.2, 11, ivag) * (1 - hal * 0.22) - sats * 4;
      return { lage: [sx * 0.5, bakom + upp, sz + bort], mal: [sx * 0.68, gy + mot(1.6, -0.1, ivag) + hal * 0.7 + sats * 5, sz - 7], f: 5.5, vikt: 1, fov: 36 + klam((S.fart - 8) / 6) * 6 };
    }
    if (S.lage === 'hoppar') {
      const f = S.tid / S.d.hopp.tid, sida = mjukt((f - 0.06) / 0.34) * (1 - mjukt((f - 0.72) / 0.28)), { x: sx, y: sy, z: sz } = slade;
      // Bredvid och lite under, så att släden flyger rakt över månen.
      const efter: P3 = [sx * 0.5, sy + mot(6, 5.4, f), sz + 15 * smal], bredvid: P3 = [-18.5 * smal, 22.5, -519], m1: P3 = [sx, sy + 1.6, sz - 6], m2: P3 = [sx * 0.6, mot(sy, 31, 0.35) + 0.4, sz - 0.5];
      return { lage: efter.map((q, k) => mot(q, bredvid[k], sida)) as P3, mal: m1.map((q, k) => mot(q, m2[k], sida)) as P3, f: 6, vikt: 1, fov: 38 - sida * 7 };
    }
    // Uppe på toppen ligger kameran lågt, med månen rakt fram.
    if (z < -540) {
      const bort = (15.5 + Math.max(0, isar - 5) * 0.8) * smal, lugn = S.lage === 'landar' ? 3 : 2.2;
      return { lage: [x * 0.7, S.d.slut[1] + 4.5, z + bort], mal: [x * 0.85, S.d.slut[1] + 2.9, z - 4], f: lugn, vikt: 1 };
    }
    // Vid isväggen backar kameran, så att man ser både golvet, hyllan och kanten högst upp.
    if (z < -61 && z > -76.4 && Math.min(a.y, o.y) < 9.6) {
      const bort = (19.5 + Math.max(0, isar - 9) * 0.6) * smal;
      return { lage: [x * 0.6, 13, -72 + bort], mal: [x * 0.72, 7.1, -73.4], f: 2.2, vikt: 1 };
    }
    // I blåsten ser den ner på hundarna. När det mojnar sänker den sig, och himlen kommer fram.
    const vikt = mjukt((-151 - z) / 9) * (1 - mjukt((-240 - z) / 9)) * (1 - mjukt(storm.value * 1.1));
    if (vikt <= 0) return null;
    // Den som ramlar bärs upp av ett moln. Kameran följer inte med ända ner.
    const hog = Math.max(a.y, o.y), y = Math.max(Math.min(a.y, o.y), hog - 2.6), grop = v.hundar.find((h) => !h.ombord && h.paMarken && h.y < 13 && h.z < -166 && h.z > -176.5);
    if (grop) return { lage: [grop.x * 0.8, 28, grop.z + 11.5], mal: [grop.x * 0.9, 13, grop.z - 1], f: 2.4, vikt };
    const bort = (17 + Math.max(0, isar - 5) * 0.8) * smal;
    return { lage: [x * 0.8, y + 5.7 + bort * 0.035, z + bort], mal: [x * 0.9, y + 3.5, z - 3.5], f: 3, vikt };
  }

  /** `slade` är där släden ritades. */
  rita(vy: Varldsvy, kam: THREE.PerspectiveCamera, slade: THREE.Vector3, dt: number) {
    const q = this.valj(vy, slade, Math.max(1, 1.35 / kam.aspect)), S = (vy.v.egna as Fjallet).slade;
    this.vikt += ((q?.vikt ?? 0) - this.vikt) * Math.min(1, dt * (q ? 9 : 2.4));
    if (q) {
      const f = this.har ? 1 - Math.exp(-q.f * dt) : 1;
      if (!this.har) this.lage.copy(kam.position), this.mal.copy(new V3(0, 0, -20).applyQuaternion(kam.quaternion).add(kam.position));
      this.har = true;
      this.lage.lerp(new V3(...q.lage), f);
      this.mal.lerp(new V3(...q.mal), f);
      this.fov += ((q.fov ?? 36) - this.fov) * Math.min(1, dt * 3);
    } else if (this.vikt < 0.01) this.har = false;
    if (this.vikt > 0.001 && this.har) {
      this.blick.position.copy(this.lage);
      this.blick.lookAt(this.mal);
      kam.position.lerp(this.lage, this.vikt);
      kam.quaternion.slerp(this.blick.quaternion, this.vikt);
      kam.fov = mot(kam.fov, this.fov, this.vikt);
      kam.updateProjectionMatrix();
      kam.updateMatrixWorld();
    }
    // Månen går upp när släden hoppar. Under hoppet står den åt sidan, och sedan rakt bakom toppen.
    const flyger = S.lage === 'hoppar', f = flyger ? S.tid / S.d.hopp.tid : 0, uppe = slade.z < S.d.hopp.fran[2] - 0.5 || vy.v.hundar.some((h) => h.z < -540);
    const rikt = new V3(0, 0, -1).applyQuaternion(kam.quaternion), az = Math.atan2(rikt.x, -rikt.z), vid = klam(az / FLYKT);
    const el = mot(0.05, 0.4, mjukt(vid));
    himmel.mane.value.set(Math.sin(FLYKT * vid) * Math.cos(el), Math.sin(el), -Math.cos(FLYKT * vid) * Math.cos(el), uppe ? STOR : 0);
    this.motljus = flyger ? mjukt((f - 0.2) / 0.16) * (1 - mjukt((f - 0.66) / 0.16)) : 0;
    // Genom molnen: allt blir vitt en kort stund.
    const inne = S.lage === 'aker' || flyger ? Math.exp(-(((kam.position.y - MOLNEN) / 1.7) ** 2)) * +(slade.z > -300 || slade.z < -506) : 0;
    this.molnen = inne;
    this.langst = Math.max(...vy.v.hundar.map((h) => kam.position.distanceTo(new V3(h.x, h.y, h.z))));
  }
  /** Så långt är det från kameran till den hund som är längst bort. */
  private langst = 15;
  /** Hur mycket kameran är inne i molnen, från 0 till 1. */
  molnen = 0;
  /** Gör ljuset till motljus och låter dimman sluta sig i molnen. Anropas sist, när scenens ljus är satt. */
  ljuset(sol: THREE.DirectionalLight, luft: THREE.HemisphereLight, scen: THREE.Scene) {
    sol.intensity *= 1 - 0.93 * this.motljus;
    luft.intensity *= 1 - 0.8 * this.motljus;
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
    const m = mjukt(this.molnen * 1.3), vit = new THREE.Color('#b9caf4');
    scen.fog.color.lerp(vit, m);
    dimma.farg.value.copy(scen.fog.color);
    scen.fog.near = dimma.nara.value = mot(scen.fog.near, 0.5, m);
    scen.fog.far = dimma.langt.value = mot(scen.fog.far, 13, m);
  }
}
