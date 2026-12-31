import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Block } from '../regler/bana';
import { banhojd, BOJ, djupet, rannan, type Sladbana, type Spricka } from '../regler/slade';
import { FJALL } from '../varldar/norrskensfjallet';
import { BACKENS, backtopp } from './backmark';

/**
 * Fjällets mark: en enda mjuk yta, räknad ur samma block som reglerna, så att bilden alltid stämmer med var hundarna kan stå.
 * Varje avsats är en rund kudde av snö som hänger ut en bit över en vägg av is eller berg. Där två avsatser möts smälter de ihop.
 */
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mjukt = (a: number, b: number, x: number) => { const t = klam((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smaltupp = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const smalt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

type Yta4 = [x0: number, x1: number, z0: number, z1: number];
/** Bakom starten slutar hyllan i en rund kant över molnen. Den syns bara i scenen dit, där linbanan kommer upp. */
export const bakkant = (x: number) => 17.4 + (brus(x * 0.2, 3, 2) - 0.42) * 5 * mjukt(3, 9, Math.abs(x));
interface Skiva {
  rutor: Yta4[];
  /** Avståndet i sidled till kanten där det går att stå, minus innanför. */
  d(x: number, z: number): number;
  topp(x: number, z: number): number;
  /** Hur långt snön hänger ut, hur tjock den är och hur rund kanten är. */
  ut: number;
  tjock: number;
  rund: number;
  backe?: boolean;
  /** Hur mycket bredare den blir för varje meter neråt, som en fjälltopp ur molnen. */
  kon?: number;
}
/** Så långt ut åt sidorna marken fortsätter, utanför det som går att nå. */
const VIDD = 40, KANT = 13.9, HOGT = 19;
/** Så långt från mitten möts stränderna runt den varma källan. */
const KALLAN = 17;
/** Väggarna i istunnlarna: kanten de utgår från, och hur långt ut en hund når med hela kroppen. */
export const TUNNEL = { vagg: 14.6, nar: 13.9, fran: -92.6, till: -182.4 };
const rutavstand = ([x0, x1, z0, z1]: Yta4, x: number, z: number, r = 0) => {
  const u = Math.max(x0 - x, x - x1) + r, w = Math.max(z0 - z, z - z1) + r;
  return (u > 0 && w > 0 ? Math.hypot(u, w) : Math.max(u, w)) - r;
};

export class Marken {
  private fack = new Map<number, Skiva[]>();
  private backar: Skiva[] = [];
  private hal: [Yta4, y0: number, y1: number][] = [];
  private slade: Sladbana;
  private rad = { z: NaN, y: 0, sp: undefined as Spricka | undefined, r: 0, lang: 0, s: 0, h: 0 };

  constructor(block: Block[], slade: Sladbana) {
    this.slade = slade;
    const rundor: Block[] = [], plana = new Map<number, Yta4[]>(), lutar: { q: Block; r: Yta4 }[] = [];
    const ruta = (q: Block): Yta4 => {
      const langs = Math.abs(Math.sin(q.vrid ?? 0)) > 0.7, b = langs ? q.d : q.b, d = langs ? q.b : q.d;
      return [q.x - b / 2, q.x + b / 2, q.z - d / 2, q.z + d / 2];
    };
    for (const q of block) {
      // Dalen under lavinen hör till backens egen yta.
      if (q.typ !== 'osynlig' || (q.z < BACKENS[0] && q.z > BACKENS[1])) continue;
      const r = ruta(q), vidga = q.z > -184 || (q.z > -246 && q.z < -184);
      if (q.rund && block.some((k) => !k.rund && k.typ === 'osynlig' && k.slutt === undefined && k.topp === q.topp && k.h > 1 && Math.abs(k.x - q.x) < k.b / 2 + q.b / 2 && Math.abs(k.z - q.z) < k.d / 2 + q.d / 2)) {
        rundor.push(q);
        continue;
      }
      if (q.rund) {
        this.lagg({ rutor: [r], d: (x, z) => Math.hypot(x - q.x, z - q.z) - q.b / 2, topp: () => q.topp, ut: q.b < 5 ? 0.22 : 0.5, tjock: Math.min(1, q.h * 0.3), rund: q.b < 3 ? 0.4 : 0.55, kon: q.z < -246 && q.z > -366 ? 0.3 : 0 });
        continue;
      }
      // Det som når ut till kanten fortsätter utanför bilden.
      if (vidga && r[0] < -KANT) r[0] = -VIDD;
      if (vidga && r[1] > KANT) r[1] = VIDD;
      if (r[3] > 13) r[3] = 34;
      if (q.slutt !== undefined) { lutar.push({ q, r }); continue; }
      // En tunn skiva är taket över en nisch: marken fortsätter ovanpå och nischen gröps ur.
      if (q.h < 2) {
        const golv = block.find((k) => k !== q && k.typ === 'osynlig' && k.topp < q.topp - 1 && Math.abs(k.x - q.x) < 0.01 && Math.abs(k.z - q.z) < 0.01);
        if (golv) this.hal.push([[r[0], r[1], r[2], r[3] + 3], golv.topp, q.topp - q.h]);
      }
      // Där släden väntar breder fjället ut sig åt sidorna, med en ojämn kant mot molnen.
      if (q.z < -371 && q.z > -836 && q.b > 20) {
        const kant = (x: number) => mjukt(12.8, 24, Math.abs(x)) * (4.5 + brus(x * 0.23, 2, 1) * 6);
        // Krönet mot norrskensvägen är en bergsrygg: en rund topp åt höger, en axel åt vänster, och sedan sluttar den ner i molnen.
        const kron = q.topp > HOGT, sidan = (x: number, z: number) => {
          const u = Math.abs(x) - (kron ? 11.6 : 13.1), s = Math.sign(x), n = brus(x * 0.35, 5, z * 0.35) - 0.5;
          if (u <= 0) return 0;
          return kron ? (s > 0 ? mjukt(0, 6.5, u) * 3.1 - mjukt(5, 14, u) * 10 : mjukt(0, 3.6, u) * 1.3 - mjukt(2.4, 12, u) * 9) + mjukt(0.5, 3, u) * n * 1.5
            : mjukt(0, 7, u) * (2 + brus(z * 0.16, 9, s * 3) * 2.6) - mjukt(6.5, 15, u) * 7 + mjukt(0.6, 3, u) * n * 1.2;
        };
        // Där lavinen tar vid är backen plan. Snövallarna sjunker därför ner mot skarven, annars syns deras raka snittyta när kameran vänder sig om.
        const skarven = (z: number) => (Math.abs(r[2] - BACKENS[0]) < 2 ? mjukt(r[2] + 0.4, r[2] + 7, z) : 1);
        this.lagg({ rutor: [[-VIDD, VIDD, r[2], r[3]]], d: (x, z) => smaltupp(smaltupp(z - r[3] + kant(x), r[2] - z, 1), Math.abs(x) - 24.5 - brus(z * 0.24, 4, Math.sign(x)) * 5, 3), topp: (x, z) => q.topp + sidan(x, z) * skarven(z), ut: 0.5, tjock: 1.2, rund: 0.6, kon: 0.22 });
        continue;
      }
      const nyckel = Math.round(q.topp * 100);
      plana.set(nyckel, [...(plana.get(nyckel) ?? []), r]);
    }
    // Den varma källan ligger i en gryta: utanför det som går att nå möts de två stränderna, i en ojämn båge på var sida. Annars slutar vattnet rakt av i luften.
    const { kant: [kall0, kall1], y: strand } = FJALL.kanon;
    if (plana.has(Math.round(strand * 100))) {
      plana.get(Math.round(strand * 100))!.push([-VIDD, -KALLAN, kall1, kall0], [KALLAN, VIDD, kall1, kall0]);
      for (const [x, ner, r] of [[-KALLAN, 0.2, 2], [-KALLAN - 0.6, 0.74, 2.9], [KALLAN + 0.4, 0.34, 2.6], [KALLAN, 0.86, 1.8]]) rundor.push({ x, z: kall0 + (kall1 - kall0) * ner, topp: strand, b: r * 2, d: r * 2, h: 6, typ: 'osynlig', rund: true });
    }
    // Där två lika höga bitar möts läggs en bit över skarven, så att kanten inte rundas av där.
    const skarv = (a: Yta4, b: Yta4, in_ = 1.4): Yta4 | null => {
      const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[1], b[1]), z0 = Math.max(a[2], b[2]), z1 = Math.min(a[3], b[3]);
      if (x1 - x0 > 0.4 && Math.abs(z1 - z0) < 0.05) return [x0, x1, z0 - in_, z0 + in_];
      if (z1 - z0 > 0.4 && Math.abs(x1 - x0) < 0.05) return [x0 - in_, x0 + in_, z0, z1];
      return null;
    };
    for (const [nyckel, rutor] of plana) {
      const topp = nyckel / 100, alla = [...rutor], skarvar: Yta4[] = [], runda = rundor.filter((q) => Math.abs(q.topp - topp) < 0.01);
      rutor.forEach((a, i) => rutor.slice(i + 1).forEach((b) => { const s = skarv(a, b); if (s) skarvar.push(s); }));
      // Höga, smala väggar är isvallar med runda ryggar.
      for (const r of rutor) if (r[3] - r[2] < 1) alla.splice(alla.indexOf(r), 1), this.vall(r, topp);
      // Hörnen är runda, och buktar kanten ut i en rund bit smälter den ihop med resten.
      const d = (x: number, z: number) => {
        let d = 1e9;
        for (const r of alla) d = smalt(d, rutavstand(r, x, z, 1.1), 0.5);
        for (const r of skarvar) d = Math.min(d, rutavstand(r, x, z));
        for (const q of runda) d = smalt(d, Math.hypot(x - q.x, z - q.z) - q.b / 2, 0.9);
        return z > 9 ? smaltupp(d, z - bakkant(x), 1.4) : d;
      };
      if (alla.length) this.lagg({ rutor: [...alla, ...runda.map(ruta)], d, topp: (x, z) => topp + this.kanten(x, z, topp), ut: 0.42, tjock: 1.05, rund: 0.5, kon: Math.max(...alla.map((r) => r[3])) < -238 && Math.min(...alla.map((r) => r[2])) > -366 ? 0.26 : 0 });
    }
    for (const { q, r } of lutar) {
      const s = Math.sin(q.vrid ?? 0), k = Math.cos(q.vrid ?? 0), lag = Math.min(q.topp, q.slutt!), hog = Math.max(q.topp, q.slutt!), alla: Yta4[] = [r];
      const hojd = (x: number, z: number) => klam(q.topp + (q.slutt! - q.topp) * (0.5 - ((z - q.z) * k + (x - q.x) * s) / q.d), lag, hog);
      for (const [nyckel, rutor] of plana) if (Math.abs(nyckel / 100 - lag) < 0.05 || Math.abs(nyckel / 100 - hog) < 0.05) for (const p of rutor) { const m = skarv(r, p, 1); if (m && Math.abs(hojd((m[0] + m[1]) / 2, (m[2] + m[3]) / 2) - nyckel / 100) < 0.1) alla.push(m); }
      const skiva: Skiva = { rutor: alla, d: (x, z) => { let d = 1e9; for (const a of alla) d = Math.min(d, rutavstand(a, x, z)); return d; }, topp: (x, z) => hojd(x, z) + this.kanten(x, z, lag), ut: 0.3, tjock: 1, rund: 0.45, backe: true };
      this.lagg(skiva);
      this.backar.push(skiva);
    }
    // Klipporna på båda sidor om istunnlarna, med taket som har rasat in. Isen buktar in en bit framför kanten, och hundarna når ut till `TUNNEL.nar`: där nere får den aldrig stå närmare än så.
    for (const s of [-1, 1]) {
      const r: Yta4 = s < 0 ? [-VIDD, -TUNNEL.vagg, TUNNEL.till, TUNNEL.fran] : [TUNNEL.vagg, VIDD, TUNNEL.till, TUNNEL.fran];
      const inat = (z: number) => brus(z * 0.21, 3 + s, 1) * 1.1 - 0.4;
      this.lagg({ rutor: [r], d: (x, z) => rutavstand(r, x, z) + inat(z), topp: (x, z) => (z > -105 ? 10.5 : 12.8) + 5.6 + brus(x * 0.18, 7, z * 0.23) * 2.2 + Math.max(0, Math.abs(x) - 15) * 0.24, ut: 1.5, tjock: 1.9, rund: 0.9 });
    }
    this.lagg({ rutor: [[-VIDD, VIDD, BACKENS[1], BACKENS[0]]], d: (_, z) => Math.max(z - BACKENS[0], BACKENS[1] - z), topp: backtopp, ut: 0.2, tjock: 1.2, rund: 0.4 });
    // Dalen som släden åker genom.
    this.lagg({ rutor: [[-VIDD, VIDD, slade.hopp.fran[2] - 0.6, slade.hojd[0][0] + 2.5]], d: (x, z) => Math.max(z - slade.hojd[0][0] - 2.5, slade.hopp.fran[2] - 0.6 - z, z > -866 ? Math.abs(x) - 20 - mjukt(-832, -862, z) * 22 : -9), topp: (x, z) => this.dalen(x, z), ut: 0.4, tjock: 1.2, rund: 0.6 });
    // Den högsta toppen är en rund kulle som sluttar mjukt åt alla håll.
    const topp = block.find((q) => q.rund && q.b > 20);
    if (topp) this.lagg({ rutor: [[topp.x - 24, topp.x + 24, topp.z - 24, topp.z + 24]], d: (x, z) => Math.hypot(x - topp.x, z - topp.z) - 17.4 - brus(x * 0.2, 1, z * 0.2), topp: (x, z) => { const d = Math.max(0, Math.hypot(x - topp.x, z - topp.z) - topp.b / 2 + 0.4); return topp.topp - 0.02 - d * d * 0.075; }, ut: 0.6, tjock: 2, rund: 0.9 });
  }
  /** En vall av is tvärs över vägen, med höga axlar vid öppningen i mitten. */
  private vall(r: Yta4, topp: number) {
    const s = Math.abs(r[0]) > Math.abs(r[1]) ? -1 : 1, inne = s < 0 ? r[1] : r[0];
    this.lagg({ rutor: [r], d: (x, z) => rutavstand(r, x, z), topp: (x, z) => topp + 0.15 + (brus(x * 0.4, 2, z * 0.4) - 0.5) * 0.5 + 0.9 * Math.exp(-(((x - inne) * s - 1.2) ** 2) * 0.55) * (r[2] > -94 ? 1.3 : 0.55), ut: 0.34, tjock: 0.75, rund: 0.5 });
  }
  private lagg(s: Skiva) {
    const [z0, z1] = s.rutor.reduce(([a, b], r) => [Math.min(a, r[2]), Math.max(b, r[3])], [1e9, -1e9]);
    for (let k = Math.floor((z0 - 4) / 4); k <= Math.floor((z1 + 4) / 4); k++) this.fack.set(k, [...(this.fack.get(k) ?? []), s]);
  }
  /** Snövallarna på sidorna, utanför det som går att nå. De börjar mjukt vid kanten och är aldrig likadana. */
  private kanten(x: number, z: number, topp: number) {
    const u = Math.abs(x) - 13.1;
    if (u <= 0 || z < -183) return z < -183 && u > 0 ? Math.min(1.2, u * u * 0.09) * brus(x * 0.4, 4, z * 0.3) : 0;
    const vag = brus(z * 0.13, 9, Math.sign(x) * 3), stor = topp < 2 ? 5.5 : 3.1;
    return mjukt(0, 7.5, u) * (stor + vag * 2.4) + u * 0.07 + mjukt(0.6, 3, u) * (brus(x * 0.35, 5, z * 0.35) - 0.5) * 1.1;
  }
  /** Banan där släden åker: plan i mitten, med höga vallar och skog på sidorna. */
  private dalen(x: number, z: number) {
    const b = this.slade, q = this.rad;
    if (q.z !== z) {
      const hopp = mjukt(-1056, -1062, z);
      Object.assign(q, { z, y: banhojd(b, Math.max(z, -1057)), sp: b.sprickor.find((k) => Math.abs(k.z - z) < k.d / 2 + 1), r: rannan(b, z), lang: mjukt(0, 17, Math.min(b.ranna[0] + 9 - z, z - b.ranna[1] + 9)), s: mjukt(-983, -989, z) * mjukt(-1024, -1018, z), h: mjukt(-836, -858, z) * (1 - hopp * 0.75) });
    }
    const u = Math.abs(x), start = 6.7 + q.s * 5.5, ut = Math.max(0, u - start);
    const vall = mjukt(0, 7, ut) * (3.4 + brus(z * 0.11, 2, Math.sign(x) * 5) * 2.6) + ut * 0.12 + mjukt(0.5, 3, ut) * (brus(x * 0.3, 6, z * 0.3) - 0.5) * 1.4;
    return q.y + (q.sp ? this.sprickan(q.sp, x, z) : 0) * (1 - mjukt(8, 13, u)) + BOJ * smalt(u, 7.4 + (brus(z * 0.17, 4, Math.sign(x) * 3) - 0.5) * 1.8, 1.4) ** 2 * (q.r + (q.lang - q.r) * mjukt(6.6, 9.5, u)) + vall * q.h - (1 - q.h) * mjukt(9, 26, u) * 3.2 * mjukt(-834, -838, z);
  }
  /** Sprickorna ringlar sig som bäckar, men är raka mitt för ramperna. Längst ner är de smala och djupa. */
  private sprickan(q: Spricka, x: number, z: number) {
    const fri = Math.min(...q.granar.map((g) => Math.abs(x - g.ramp))) - q.b / 2, zz = z + (brus(x * 0.42, q.z, 3) - 0.5) * 2.4 * mjukt(0, 1.6, fri);
    return djupet(this.slade, zz) - 1.6 * (1 - mjukt(0.25, 1.05, Math.abs(q.z - zz)));
  }
  private skivor(z: number) {
    return this.fack.get(Math.floor(z / 4)) ?? [];
  }
  /** Höjden på marken, det översta man ser rakt uppifrån. */
  yta(x: number, z: number) {
    let y = -99;
    for (const s of this.skivor(z)) if (s.d(x, z) < 0.15) y = Math.max(y, s.topp(x, z));
    return y;
  }
  /** Allt som behövs för att räkna fältet i en pelare rakt upp. */
  pelare(x: number, z: number) {
    const nara: { d: number; t: number; s: Skiva }[] = [];
    let golv = -99, lagst = 99, hogst = -99, brant = 9;
    for (const s of this.backar) brant = Math.min(brant, s.d(x, z));
    for (const s of this.skivor(z)) {
      const d = s.d(x, z);
      if (d > 3.2) continue;
      const t = s.topp(x, z);
      nara.push({ d, t, s });
      if (d < 0) golv = Math.max(golv, t);
      lagst = Math.min(lagst, t);
      hogst = Math.max(hogst, t);
    }
    // Ingen kant hänger ut över en backe.
    const ut = klam((brant - 0.1) / 0.9), hal = this.hal.filter(([r]) => rutavstand(r, x, z) < 0.7);
    return { x, z, nara, golv, lagst, hogst, ut, hal };
  }
  falt(p: ReturnType<Marken['pelare']>, y: number) {
    let f = 1e9;
    const { x, z, golv } = p;
    for (const { d: d0, t, s } of p.nara) {
      const dy = y - t, r = s.rund;
      if (dy > 3) { f = Math.min(f, dy); continue; }
      let d = d0;
      if (d0 > -1.6 && dy < 0.6) {
        const snon = mjukt(-s.tjock - 0.45, -s.tjock + 0.15, dy), utat = s.backe ? 1 : p.ut;
        // Isen under snön är räfflad som ett fruset vattenfall, men bara högt upp, så att ingen hund hamnar i den.
        const over = golv > -90 ? y - golv : 9, fri = mjukt(0.9, 2.4, over);
        const is = dy < -0.3 ? 0.04 + (brus(x * 1.15, y * 0.28, z * 1.15) * 0.42 + brus(x * 0.4 + 9, y * 0.5, z * 0.4) * 0.35) * fri * Math.min(1, s.ut * 2.4) : 0;
        const nedat = s.kon && dy < -0.9 ? s.kon * (-dy - 0.9) * (0.35 + brus(x * 0.34, y * 0.42, z * 0.34) * 1.3) * mjukt(-245, -248, z) : 0;
        d = d0 - nedat - utat * (is + (s.ut * (0.2 + brus(x * 0.62, 1, z * 0.62) * 1.1 + brus(x * 1.7, 5, z * 1.7) * 0.35) - is) * snon);
      }
      const q1 = d + r, q2 = dy + r, b = Math.min(Math.max(q1, q2), 0) + Math.hypot(Math.max(q1, 0), Math.max(q2, 0)) - r;
      const k = d0 > 0 && t > golv + 0.3 ? 0.75 * mjukt(0.3, 1.5, t - golv) : 0;
      f = k ? smalt(f, b, k) : Math.min(f, b);
    }
    for (const [r, y0, y1] of p.hal) {
      const u = rutavstand(r, x, z) + 0.35, w = Math.max(y0 - y + 0.02, y - y1) + 0.35, b = Math.min(Math.max(u, w), 0) + Math.hypot(Math.max(u, 0), Math.max(w, 0)) - 0.35;
      f = Math.max(f, -b);
    }
    return f;
  }
}

/** Ett rutnät av pelare: tätt där man går och glesare långt ut. */
const RUTA = 0.36;
function kolumner() {
  const x: number[] = [];
  for (let k = 0; k <= 15.2; k += RUTA) x.push(k);
  for (let s = RUTA; x.at(-1)! < 31; ) x.push(x.at(-1)! + (s = Math.min(1.7, s * 1.16)));
  return [...x.slice(1).reverse().map((k) => -k), ...x];
}
const KANTER = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;

/** Vad varje hörn är gjort av: hur isigt, hur djupt ner, hur varmt och hur upptrampat. */
export type Slag = (x: number, y: number, z: number, ny: number) => [number, number, number, number];
/**
 * Bygger ytan mellan z0 (närmast) och z1 i bitar på `langd` meter. Grannbitarna räknas med lite överlapp, så att hörnen och riktningarna blir exakt desamma på båda sidor om en skarv.
 */
/** Gör linjen runt marken tunnare på vissa ställen, ända ner till ingenting. Skuggan är kvar. */
export function mattlinje(g: THREE.BufferGeometry, hur: (x: number, z: number) => number) {
  const p = g.attributes.position, n = g.attributes.normal, w = Float32Array.from({ length: p.count }, (_, i) => hur(p.getX(i), p.getZ(i)));
  if (w.some((q) => q < 1)) g.setAttribute('kontur', new THREE.BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => n.array[i] * w[Math.floor(i / 3)]), 3));
}
/** En bit av marken. `kanter` är bara det som lutar ordentligt: platta och mjukt kuperade bitar syns varken i konturen eller i skuggan. */
export interface Markbit { g: THREE.BufferGeometry; kanter: THREE.BufferGeometry; z: number; d: number }
export function markbitar(m: Marken, z0: number, z1: number, y0: number, langd: number, slag: Slag, ruta = RUTA): Markbit[] {
  const X = kolumner(), nx = X.length, ut: Markbit[] = [], alla = Math.round((z0 - z1) / ruta), per = Math.round(langd / ruta);
  for (let fran = 0; fran < alla; fran += per) {
    // Raderna går bortåt. Två extra på var sida behövs för riktningarna.
    const till = Math.min(alla, fran + per), nz = till - fran + 5, zv = (k: number) => z0 - (fran + k - 2) * ruta;
    const pelare = Array.from({ length: nx * nz }, (_, n) => m.pelare(X[n % nx], zv(Math.floor(n / nx))));
    const hogst = pelare.reduce((a, p) => Math.max(a, p.hogst), -99) + 1.6, ny = Math.ceil((hogst - y0) / ruta) + 1;
    const F = new Float32Array(nx * nz * ny).fill(1), lo = new Int16Array(nx * nz), hi = new Int16Array(nx * nz);
    pelare.forEach((p, n) => {
      // Långt under det lägsta är allt fast, och långt över det högsta är allt luft.
      const a = klam(Math.floor((p.lagst - 1.4 - y0) / ruta), 0, ny - 1), b = klam(Math.ceil((p.hogst + 1.2 - y0) / ruta), 0, ny - 1), fast = p.golv > -90;
      lo[n] = a;
      hi[n] = p.nara.length ? b : 0;
      for (let j = 0; j < a; j++) F[n * ny + j] = fast ? -1 : p.nara.length ? m.falt(p, y0 + j * ruta) : 1;
      if (p.nara.length) for (let j = a; j <= b; j++) F[n * ny + j] = m.falt(p, y0 + j * ruta);
    });
    const vid = new Int32Array(F.length).fill(-1), P: number[] = [], rad: number[] = [], c = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) {
      const n = k * nx + i, h = Math.max(hi[n], hi[n + 1], hi[n + nx], hi[n + nx + 1]);
      for (let j = 0; j < Math.min(ny - 1, h + 1); j++) {
        for (let q = 0; q < 8; q++) c[q] = F[(n + (q & 1) + (q >> 2) * nx) * ny + j + ((q >> 1) & 1)];
        let x = 0, y = 0, z = 0, antal = 0;
        for (const [a, b] of KANTER) if (c[a] < 0 !== c[b] < 0) {
          const t = c[a] / (c[a] - c[b]);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          antal++;
        }
        if (!antal) continue;
        vid[n * ny + j] = P.length / 3;
        P.push(X[i] + (X[i + 1] - X[i]) * (x / antal), y0 + (j + y / antal) * ruta, zv(k + z / antal));
        rad.push(k);
      }
    }
    const I: number[] = [], egen: boolean[] = [];
    // Bara fyrhörningar i den egna biten ritas, men alla räknas in i riktningarna.
    const fyr = (a: number, b: number, d: number, e: number, vand: boolean, k: number) => {
      if (a < 0 || b < 0 || d < 0 || e < 0) return;
      const min = k >= 2 && k < 2 + till - fran;
      if (vand) I.push(a, d, b, a, e, d);
      else I.push(a, b, d, a, d, e);
      egen.push(min, min);
    };
    for (let k = 1; k < nz - 1; k++) for (let i = 1; i < nx - 1; i++) {
      const n = k * nx + i;
      for (let j = 1; j < Math.min(ny - 1, Math.max(hi[n], hi[n + 1], hi[n + nx]) + 2); j++) {
        const a = F[n * ny + j] < 0, V = (di: number, dj: number, dk: number) => vid[(n - di - dk * nx) * ny + j - dj];
        // z går bortåt med raden, så alla varv är omvända mot det vanliga.
        if (a !== F[(n + 1) * ny + j] < 0) fyr(V(0, 1, 1), V(0, 0, 1), V(0, 0, 0), V(0, 1, 0), a, k);
        if (a !== F[n * ny + j + 1] < 0) fyr(V(1, 0, 1), V(1, 0, 0), V(0, 0, 0), V(0, 0, 1), a, k);
        if (a !== F[(n + nx) * ny + j] < 0) fyr(V(1, 1, 0), V(0, 1, 0), V(0, 0, 0), V(1, 0, 0), a, k);
      }
    }
    const N = new Float32Array(P.length);
    for (let q = 0; q < I.length; q += 3) {
      const [a, b, d] = [I[q] * 3, I[q + 1] * 3, I[q + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const h of [a, b, d]) (N[h] += x), (N[h + 1] += y), (N[h + 2] += z);
    }
    const nytt = new Int32Array(P.length / 3).fill(-1), pos: number[] = [], nor: number[] = [], slagen: number[] = [];
    let index: number[] = [];
    for (let q = 0; q < egen.length; q++) if (egen[q]) for (let h = 0; h < 3; h++) {
      const g = I[q * 3 + h];
      if (nytt[g] < 0) {
        nytt[g] = pos.length / 3;
        const [x, y, z] = [P[g * 3], P[g * 3 + 1], P[g * 3 + 2]], l = Math.hypot(N[g * 3], N[g * 3 + 1], N[g * 3 + 2]) || 1;
        pos.push(x, y, z);
        nor.push(N[g * 3] / l, N[g * 3 + 1] / l, N[g * 3 + 2] / l);
        slagen.push(...slag(x, y, z, N[g * 3 + 1] / l));
      }
      index.push(nytt[g]);
    }
    if (!index.length) continue;
    // Närmast först, så att bara de rader som syns behöver ritas.
    const langst = (q: number) => pos[index[q * 3] * 3 + 2] + pos[index[q * 3 + 1] * 3 + 2] + pos[index[q * 3 + 2] * 3 + 2];
    index = Array.from({ length: index.length / 3 }, (_, q) => [langst(q), q]).sort((p, q) => q[0] - p[0] || p[1] - q[1]).flatMap(([, q]) => [index[q * 3], index[q * 3 + 1], index[q * 3 + 2]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('kontur', g.attributes.normal);
    g.setAttribute('slag', new THREE.Float32BufferAttribute(slagen, 4));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    g.setIndex(index);
    const kanter = new THREE.BufferGeometry(), brant = (q: number) => nor[index[q] * 3 + 1] < 0.945;
    kanter.setAttribute('position', g.attributes.position).setAttribute('normal', g.attributes.normal).setAttribute('kontur', g.attributes.normal);
    kanter.setIndex(index.filter((_, q) => { const f = q - (q % 3); return brant(f) || brant(f + 1) || brant(f + 2); }));
    // Backen ner från krönet där vajern brister ligger precis längs med blicken. Där blev linjen flera tunna streck, så den tonar ut.
    mattlinje(kanter, (x, z) => (Math.abs(x) > 14 ? 1 : 1 - mjukt(-372.2, -372.8, z) * mjukt(-381.5, -380, z)));
    ut.push({ g, kanter, z: z0 - ((fran + till) / 2) * ruta, d: (till - fran) * ruta });
  }
  return ut;
}
