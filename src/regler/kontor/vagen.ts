import type { Mal } from '../bana';
import { klam, type I, type Lada, type P2, type Rum } from './grund';

/** Ett hinder sett uppifrån: en låda som kan vara vriden, eller en cirkel. b och d är halva bredden och djupet, c och s vridningen. */
interface Hinder { x: number; z: number; b: number; d: number; c: number; s: number; r: number }
const lada = (q: Lada): Hinder => ({ x: q.x, z: q.z, b: q.b / 2, d: q.d / 2, c: Math.cos(q.vrid ?? 0), s: Math.sin(q.vrid ?? 0), r: 0 });
const rund = (x: number, z: number, r: number): Hinder => ({ x, z, b: 0, d: 0, c: 1, s: 0, r });
/** Så långt är det från en punkt till hindret. 0 är inuti. */
const till = (q: Hinder, x: number, z: number) => {
  const dx = x - q.x, dz = z - q.z;
  return Math.max(0, Math.hypot(Math.max(0, Math.abs(dx * q.c - dz * q.s) - q.b), Math.max(0, Math.abs(dx * q.s + dz * q.c) - q.d)) - q.r);
};
/** Hur mycket luft hunden helst vill ha omkring sig, det minsta som fysiken kräver (`GLIPA` i varld.ts), och så hög den får stå för att räknas som på golvet. */
const LUFT = 0.2, MINST = 0.045, GOLV = 0.95;
/** Så långt från en strandkant håller sig vägen, i meter. Alldeles intill stannar hunden av sig själv för att inte ramla i. */
const STRAND = 0.3;
/** Så långt ut åt sidorna går den när den kliver upp på en strand. */
const UTE = 13;
/** Så här letar den, i tur och ordning: rutornas sida, luften omkring den, och så långt utanför hunden och målet den letar. I trånga fickor behövs små rutor. */
const SOK = [{ ruta: 0.45, luft: LUFT, ut: 9 }, { ruta: 0.45, luft: MINST, ut: 9 }, { ruta: 0.18, luft: MINST, ut: 4 }];

/**
 * Vägen runt väggar, skrivbord, pärmar och trappsteg. Kontoret är fullt av lådor, så det räcker inte att gå rakt mot målet.
 * Datorns hund går hit, och tassarna på golvet visar samma väg.
 */
export class Vagvisaren {
  /** Det som alltid står på samma plats, för var och en av hundarna. Under soffan kommer bara den lilla. */
  private fasta: [Hinder[], Hinder[]];
  /** Golven som hänger ihop, från närmast till längst bort. Vägen går aldrig ut över det som är emellan. */
  private golv: P2[] = [];
  /** Väggarna tvärs över, som `kompis.ts` själv letar öppningar i. */
  private vaggar: number[];
  private minne: [{ mal: { x: number; z: number }; punkter: P2[]; om: number } | null, { mal: { x: number; z: number }; punkter: P2[]; om: number } | null] = [null, null];

  /** rorliga: det som kan flytta på sig eller falla, som det är just nu. broar: det som går att gå på mellan två golv. */
  constructor(private r: Rum, private rorliga: () => Lada[], private broar: () => Lada[]) {
    const { bana, typer } = r.v;
    this.vaggar = [...new Set(bana.block.filter((b) => b.typ === 'mur').map((b) => b.z))];
    this.fasta = [0, 1].map((i) => bana.block
      .filter((b) => b.typ !== 'mark' && b.topp > 0.35 && b.topp - b.h < typer[i].kropp.hojd && !(b.typ === 'hal' && i === r.liten))
      .map((b) => (b.rund ? rund(b.x, b.z, b.b / 2) : lada(b)))) as [Hinder[], Hinder[]];
    for (const b of bana.block.filter((q) => q.typ === 'mark').sort((a, c) => c.z - a.z)) {
      const fram = b.z + b.d / 2, bak = b.z - b.d / 2, sist = this.golv[this.golv.length - 1];
      if (sist && Math.abs(sist[1] - fram) < 0.05) sist[1] = bak;
      else this.golv.push([fram, bak]);
    }
  }

  /** Nästa ställe att gå till, eller null när det bara är att gå rakt. */
  vag(i: I, mal: { x: number; z: number }): Mal | null {
    const { v } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], golv = this.golv.find(([a, b]) => mal.z <= a && mal.z >= b), kropp = v.typer[i].kropp.radie;
    if (!golv || h.y > GOLV || h.ombord || h.bubbla) return null;
    if (h.z > golv[0] || h.z < golv[1]) {
      const at = h.z > golv[0] ? 1 : -1, bortre = at > 0 ? golv[0] : golv[1], bro = this.broar().find((b) => Math.abs(b.z - bortre) < b.d / 2);
      let strand: P2 = [bortre, bortre - at * 0.4];
      if (bro) {
        if (this.golv.some(([a, b]) => h.z <= a && h.z >= b) || Math.abs(h.x - bro.x) < bro.b / 2) return this.overBron(i, bro, bortre, at, kropp);
        // Bredvid bron, mellan golven: först upp på närmaste strand.
        [strand] = this.golv.flatMap(([a, b]): P2[] => [[a, a - 0.4], [b, b + 0.4]]).sort((p, q) => Math.abs(p[0] - h.z) - Math.abs(q[0] - h.z));
      }
      // Stranden buktar. Ute på en udde är det vatten åt sidorna, så då går den först rakt inåt land. Även den som hänger i kanten. Intill ytterväggen går den snett ut från den, annars tar den i.
      return h.paMarken && h.y > -0.7 && h.y < 0.06 && Math.abs(h.z - strand[0]) < 1.9 ? { x: klam(h.x, -UTE, UTE), z: strand[1], nara: 0.1 } : null;
    }
    // Ända ut till ytterväggen, så att den hittar ut även ur en springa längs den.
    const kant = v.bana.bredd / 2 - kropp - MINST;
    // En vän som står stilla, kanske med svansen runt något, går den runt.
    const star = Math.hypot(van.vx, van.vz) < 0.3 && Math.abs(van.y - h.y) < 0.8 ? [rund(van.x, van.z, v.typer[i ? 0 : 1].kropp.radie)] : [];
    const z0 = Math.max(golv[1], Math.min(h.z, mal.z) - 9), z1 = Math.min(golv[0], Math.max(h.z, mal.z) + 9), nu = (luft: number) => [...this.fasta[i], ...this.rorliga().map(lada), ...v.runt().map((q) => rund(...q)), ...star].flatMap((q) => {
      const rackvidd = Math.hypot(q.b, q.d) + q.r;
      if (q.z - rackvidd > z1 || q.z + rackvidd < z0) return [];
      // Det den ska upp på är inte i vägen.
      const mitt = till(q, h.x, h.z), malet = till(q, mal.x, mal.z);
      return mitt && malet ? [{ q, r: kropp + luft, mitt, malet, rackvidd }] : [];
    });
    // Står den redan tätt intill något får den gå därifrån, och är målet tätt intill får den gå dit. Men bara där, annars tror den att den kommer igenom springor längre bort.
    const ledig = (p: ReturnType<typeof nu>[number], x: number, z: number) => till(p.q, x, z) >= Math.min(p.r, p.mitt - 0.02 + Math.hypot(x - h.x, z - h.z) * 0.5, p.malet - 0.02 + Math.hypot(x - mal.x, z - mal.z) * 0.5);
    const hinder = nu(LUFT), fri = (ax: number, az: number, bx: number, bz: number) => {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, n = Math.ceil(Math.sqrt(l2) / 0.25);
      return hinder.every((p) => {
        const t = klam(((p.q.x - ax) * dx + (p.q.z - az) * dz) / l2, 0, 1);
        if (Math.hypot(ax + dx * t - p.q.x, az + dz * t - p.q.z) > p.rackvidd + p.r) return true;
        for (let k = 0; k <= n; k++) if (!ledig(p, ax + (dx * k) / n, az + (dz * k) / n)) return false;
        return true;
      });
    };
    if (fri(h.x, h.z, mal.x, mal.z)) return (this.minne[i] = null);
    let q = this.minne[i];
    if (!q || q.om-- <= 0 || Math.hypot(q.mal.x - mal.x, q.mal.z - mal.z) > 0.6) {
      let punkter: P2[] = [];
      for (const o of SOK) {
        const hin = nu(o.luft);
        punkter = this.sok(h, mal, kant, o.ruta, Math.max(golv[1] + STRAND, Math.min(h.z, mal.z) - o.ut), Math.min(golv[0] - STRAND, Math.max(h.z, mal.z) + o.ut), (x, z) => hin.every((p) => ledig(p, x, z)));
        if (punkter.length) break;
      }
      if (!punkter.length) punkter = this.rymligare(h, hinder.map((p) => p.q), kant, kropp + 0.1);
      q = this.minne[i] = { mal: { x: mal.x, z: mal.z }, punkter, om: 30 };
    }
    if (!q.punkter.length) return null;
    let n = q.punkter.length - 1;
    while (n > 0 && !fri(h.x, h.z, ...q.punkter[n])) n--;
    // Är en vägg emellan visar den bara vägen fram till den, och alldeles intill bara nästa steg. Annars tror hunden att den ska igenom väggen och går till närmaste hörnet av öppningen, och där kan två hundar stå och trycka mot varandra.
    const dx = q.punkter[n][0] - h.x, dz = q.punkter[n][1] - h.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, ...this.vaggar.map((z) => { const kvar = Math.abs(z - h.z); return kvar < 0.95 ? 0.85 / l : (z - h.z) * (h.z + dz - z) >= 0 ? (kvar - 0.1) / Math.abs(dz) : 1; }));
    return { x: h.x + dx * k, z: h.z + dz * k, nara: 0.08 };
  }

  /** Till golvet på andra sidan en bro: först till hitre änden, och sedan rakt över utan att komma för nära sidorna. Hunden står på ett golv eller på bron. */
  private overBron(i: I, bro: Lada, kant: number, at: number, kropp: number): Mal {
    const h = this.r.v.hundar[i], halv = bro.b / 2 - kropp - LUFT, x = klam(h.x, bro.x - halv, bro.x + halv), hit = bro.z + (at * bro.d) / 2;
    if (Math.abs(h.x - bro.x) < bro.b / 2 && (hit - h.z) * at > -0.2) return { x, z: kant - at * 0.5, nara: 0.1 };
    const start = { x, z: hit + at * 0.1 };
    return this.vag(i, start) ?? { ...start, nara: 0.1 };
  }

  /** Klämd mellan två saker som nästan möts, som två brickor i dominon: ut åt det håll där det blir rymligare. Springan vidgas bara lite för varje steg, så den provar tätt mellan riktningarna. */
  private rymligare(h: { x: number; z: number }, hinder: Hinder[], kant: number, trangt: number): P2[] {
    const luft = (x: number, z: number) => (Math.abs(x) > kant ? 0 : Math.min(9, ...hinder.map((q) => till(q, x, z))));
    let bast = luft(h.x, h.z), ut: P2[] = [];
    if (bast > trangt) return ut;
    for (let n = 0; n < 90; n++) {
      const a = (n / 90) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), l = Math.min(...[0.2, 0.4, 0.6].map((d) => luft(h.x + dx * d, h.z + dz * d)));
      if (l > bast) (bast = l), (ut = [[h.x + dx * 0.6, h.z + dz * 0.6]]);
    }
    return ut;
  }

  /** Vågor på ett rutnät, från målet och utåt tills de når hunden. Svaret är rutorna från hunden till målet. */
  private sok(h: { x: number; z: number }, mal: { x: number; z: number }, kant: number, R: number, z0: number, z1: number, ledig: (x: number, z: number) => boolean): P2[] {
    const nx = Math.floor((2 * kant) / R) + 1, nz = Math.floor((z1 - z0) / R) + 1;
    const ruta = (x: number, z: number) => klam(Math.round((x + kant) / R), 0, nx - 1) + nx * klam(Math.round((z - z0) / R), 0, nz - 1), plats = (n: number): P2 => [(n % nx) * R - kant, z0 + Math.floor(n / nx) * R];
    const slut = ruta(h.x, h.z), start = ruta(mal.x, mal.z), fran = new Int32Array(nx * nz).fill(-1), ko = [start];
    fran[start] = start;
    /** Fritt hela steget. Annars hoppar den över det smalaste stället i en springa. */
    const steget = (a: P2, b: P2, bitar: number) => { for (let k = 1; k <= bitar; k++) if (!ledig(a[0] + ((b[0] - a[0]) * k) / (bitar + 1), a[1] + ((b[1] - a[1]) * k) / (bitar + 1))) return false; return true; };
    for (let k = 0; k < ko.length && fran[slut] < 0; k++) {
      const n = ko[k], c = n % nx, r = Math.floor(n / nx);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const m = n + a + b * nx;
        if (c + a < 0 || c + a >= nx || r + b < 0 || r + b >= nz || fran[m] >= 0 || !(m === slut ? steget(plats(n), [h.x, h.z], 4) : ledig(...plats(m)) && steget(plats(n), plats(m), 1))) continue;
        fran[m] = n;
        ko.push(m);
      }
    }
    if (fran[slut] < 0) return [];
    const ut: P2[] = [];
    for (let n = fran[slut]; n !== start; n = fran[n]) ut.push(plats(n));
    return [...ut, [mal.x, mal.z]];
  }
}
