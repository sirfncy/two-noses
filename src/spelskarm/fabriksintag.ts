import * as THREE from 'three';
import { benform, boll, farga, hud, kontur, malat, malatMaterial, pa, svarv } from './former';
import { ettBand } from './fabriksband';
import { klam, P, polkaror, TON, virvel, type G, type P3 } from './fabriksform';
import type { Varldsvy } from './varldsvy';

/**
 * Vägen in i fabriken: ett löpande band genom en lucka med godisremsor. Den syns från kajen i scenen och inifrån när kapitlet börjar,
 * och därför är det samma former på båda ställena. Bandets sista bit ligger kvar bakom hundarna när de spelar.
 */
export const LUCKA = { /** Halva bredden, hur högt de raka sidorna går och hur högt valvet är ovanför dem. */ b: 1.52, sida: 1.95, valv: 1.25 } as const;
/** Bandet i kapitlet: var luckan står, var bandet slutar vid golvet och hur högt det ligger. */
export const INTAG = { z: 26, slut: 12.3, hojd: 0.8, b: 2.4 } as const;
/** Hur långt bandet i kapitlet har rullat. Bara scenen kör det. */
export const intaget = { gatt: 0 };

const valvet = (x: number) => LUCKA.sida + LUCKA.valv * Math.sqrt(Math.max(0, 1 - (x / LUCKA.b) ** 2));
/** Luckans kant, från golvet på ena sidan, upp över valvet och ner på den andra. */
const kanten = (z: number, r = 0): P3[] => [[-LUCKA.b - r, -0.2, z], [-LUCKA.b - r, 1, z], ...Array.from({ length: 9 }, (_, i): P3 => { const a = P - (i / 8) * P; return [Math.cos(a) * (LUCKA.b + r), LUCKA.sida + Math.sin(a) * (LUCKA.valv + r), z]; }), [LUCKA.b + r, 1, z], [LUCKA.b + r, -0.2, z]];

/** Porten runt luckan: höga kex med glasyr, en randig båge och en skylt med ett hundkex. Lika från båda sidorna. Står i origo, tvärs över x. */
export function luckport(): G[] {
  const g: G[] = [], n = 10, br = 0.78;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * br, topp = 3.3 + 2.9 * Math.sqrt(1 - (x / 4.4) ** 2) + (i % 2 ? 0.1 : -0.06), nere = Math.abs(x) < LUCKA.b + 0.1 ? valvet(x) - 0.12 : -1.8;
    g.push(
      pa(svarv([[0, 0], [0.96, 0], [1, 0.03], [1, 0.97], [0.96, 1], [0, 1]], (_x, y) => (y > 0.5 ? '#f0c98c' : '#e8ba78'), 16), x, nere, 0, [0, 0, 0], [br * 0.53, topp - nere, 0.44]),
      pa(svarv([[0, 0], [1, 0], [1.08, 0.4], [0.9, 0.86], [0, 1]], (_x, y) => (y > 0.7 ? '#fffdf6' : '#ffe9ee'), 16), x, topp - 0.2, 0, [0, 0, 0], [br * 0.56, 0.4 + (i % 3) * 0.12, 0.5]),
    );
  }
  // Insidan av valvet, och en polkagris runt öppningen på var sida.
  const [ut, in_] = [kanten(0.4), kanten(-0.4)];
  g.push(farga(hud([in_, ut], false, false), TON.rosamork), farga(hud([ut, in_], false, false), TON.rosamork));
  for (const s of [-1, 1]) {
    g.push(polkaror(kanten(s * 0.46, 0.08), 0.2, { sidor: 12, varv: 0.5 }));
    // Skylten: en rund karamell med ett kex, så att alla förstår vad som bakas här.
    const skylt = [pa(virvel(0.92, 0.3, { farger: ['#8fdcc0', '#fffaf0'], rander: 7, vrid: 0.5, n: 9 }), 0, 0, 0), pa(boll(0.66, '#fffaf0', 20), 0, 0, 0.1, [0, 0, 0], [1, 1, 0.2]), pa(benform('#c98146'), 0, 0, 0.25, [0, 0, 0.35], [1.7, 1.7, 1.2])];
    g.push(...skylt.map((q) => (s < 0 ? q.rotateY(P) : q).translate(0, 4.55, s * 0.52)));
  }
  return g;
}

/** Hur en hund tar plats längs ryggen, räknat i dess egen höjd: från svansen till nosen. Uppmätt på figurerna. */
const hundtopp = (langs: number, h: number) => (langs > 0.75 * h || langs < -0.8 * h ? -99 : langs > 0.06 * h ? 1.24 * h : langs > -0.6 * h ? 1.0 * h : 0.94 * h);
export interface Igenom { x: number; y: number; z: number; /** Hundens höjd. */ h: number }

/** Inifrån ligger luckan i skugga, så där lyser formerna lite av sig själva. */
export const lampljus = malatMaterial('fabrikens-lampljus', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.46,.42);');
/** Remsorna som hänger i luckan. De viker undan för den som åker in, släpar över ryggen och svänger tillbaka. */
const BAND = 7, SIDOR = 8, ANTAL = 9, /** Ringar på varje remsa: två per färg, och två som stänger den nertill. */ RAD = BAND * 2 + 2;
export class Remsor {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage = new Float32Array(ANTAL * RAD * SIDOR * 3);
  private rikt = new Float32Array(ANTAL * RAD * SIDOR * 3);
  private alla;
  /** bandet är höjden där remsorna slutar. */
  constructor(bandet: number, material: THREE.Material = malat) {
    const f: number[] = [], index: number[] = [], c = new THREE.Color(), par = [[TON.rod, '#fff6ee'], ['#ff9bb3', '#fff6ee'], ['#62c9a6', '#fff6ee']];
    this.alla = Array.from({ length: ANTAL }, (_, j) => { const x = ((j - (ANTAL - 1) / 2) / ANTAL) * 2 * LUCKA.b * 0.97, topp = valvet(x) + 0.05; return { x, topp, l: topp - bandet - 0.07 - (j % 2) * 0.05, a: 0, v: 0, sida: 0 }; });
    for (let j = 0; j < ANTAL; j++) for (let i = 0; i < RAD; i++) for (let k = 0; k < SIDOR; k++) {
      c.set(par[j % 3][Math.min(BAND - 1, i >> 1) % 2]).toArray(f, f.length);
      const a = (j * RAD + i) * SIDOR, b = a + SIDOR, m = (k + 1) % SIDOR;
      if (i < RAD - 1) index.push(a + k, a + m, b + k, b + k, a + m, b + m);
    }
    const nr = new THREE.BufferAttribute(this.rikt, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.Float32BufferAttribute(f, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, material), linje = new THREE.Mesh(this.geo, kontur(0.04));
    kropp.castShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    linje.userData.kontur = true;
    this.g.add(kropp, linje);
    this.steg(0, []);
  }
  /** Mitten av remsan en bit f ner, när den är böjd så här mycket. Plus är inåt fabriken, mot -z. */
  private punkt(q: { x: number; topp: number; l: number; sida: number }, a: number, i: number): P3 {
    let y = q.topp, z = 0;
    for (let k = 0; k < i; k++) { const v = a * 2 * Math.min(1, (k + 0.5) / (BAND * 0.62)); y -= (Math.cos(v) * q.l) / BAND; z -= (Math.sin(v) * q.l) / BAND; }
    return [q.x + q.sida * (i / BAND) ** 2, y, z];
  }
  /** Är remsan inne i någon hund med den här böjningen? */
  private skar(q: (typeof this.alla)[number], a: number, igenom: Igenom[], djup = 0.06) {
    for (let i = 2; i <= BAND; i++) {
      const [x, y, z] = this.punkt(q, a, i);
      for (const h of igenom) if (Math.abs(x - h.x) < 0.2 + h.h * 0.15 + 0.1 && y - 0.13 + djup < h.y + hundtopp(h.z - z, h.h)) return true;
    }
    return false;
  }
  /** Platserna räknas från luckans mitt. Hundarna åker mot -z med nosen först. */
  steg(dt: number, igenom: Igenom[]) {
    const v = new THREE.Vector3(), fram = new THREE.Vector3(), sida = new THREE.Vector3(1, 0, 0), upp = new THREE.Vector3();
    this.alla.forEach((q, j) => {
      const h = Math.min(dt, 1 / 30);
      q.v += (-46 * q.a - 3.4 * q.v) * h;
      q.a += q.v * h;
      // Ligger någon i vägen viks den så lite som behövs för att gå fri.
      let minst = -1;
      if (igenom.length) for (let a = 0; a <= 1.001; a += 1 / 24) { if (!this.skar(q, a, igenom)) break; minst = a + 1 / 24; }
      if (minst > q.a && minst >= 0) (q.v = klam((minst - q.a) / Math.max(h, 1e-3), 0, 7)), (q.a = minst);
      const p = Array.from({ length: BAND + 1 }, (_, i) => this.punkt(q, q.a, i));
      for (let i = 0; i < RAD; i++) {
        // Varje färg har två ringar, så att gränsen blir skarp. De två sista stänger änden.
        const slut = i >= BAND * 2, m = Math.min(BAND, (i + 1) >> 1), [x, y, z] = p[m], f = p[Math.min(BAND, m + 1)], b = p[Math.max(0, m - 1)], r = i === RAD - 1 ? 0 : 0.14 * (m === 0 ? 0.7 : m === BAND ? 0.82 : 1);
        fram.set(f[0] - b[0], f[1] - b[1], f[2] - b[2]).normalize();
        upp.crossVectors(fram, sida).normalize();
        for (let k = 0; k < SIDOR; k++) {
          const w = (k / SIDOR) * 2 * P, o = ((j * RAD + i) * SIDOR + k) * 3;
          v.set(0, 0, 0).addScaledVector(sida, Math.cos(w)).addScaledVector(upp, Math.sin(w));
          this.lage[o] = x + v.x * r + (slut ? fram.x * 0.03 : 0);
          this.lage[o + 1] = y + v.y * r + (slut ? fram.y * 0.03 : 0);
          this.lage[o + 2] = z + v.z * r + (slut ? fram.z * 0.03 : 0);
          (slut ? fram : v).toArray(this.rikt, o);
        }
      }
    });
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
  /** Avståndet från en punkt till närmaste remsa. Minus är inne i den. */
  avstand(p: THREE.Vector3) {
    let minst = 9;
    for (const q of this.alla) for (let i = 1; i <= BAND; i++) { const [x, y, z] = this.punkt(q, q.a, i); minst = Math.min(minst, Math.hypot(p.x - x, p.y - y, p.z - z) - 0.14); }
    return minst;
  }
  /** Hur mycket remsorna rör sig just nu, för ljudet. */
  get fart() {
    return Math.max(...this.alla.map((q) => Math.abs(q.v)));
  }
}

/** Bandets bit bakom starten. Den ritas när hundarna är i närheten. */
export function intagsvy(vy: Varldsvy) {
  const band = ettBand({ x: 0, b: INTAG.b, fran: [INTAG.z + 3, INTAG.hojd], till: [INTAG.slut, INTAG.hojd] });
  vy.rot.add(band.g);
  vy.bitar.push({ g: band.g, z: (INTAG.z + INTAG.slut) / 2, d: (INTAG.z - INTAG.slut) / 2 + 3 });
  intaget.gatt = 0;
  vy.uppdatera.push(() => band.rulla(intaget.gatt));
}
