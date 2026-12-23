/**
 * Vägen genom mörkret och labyrinten: ett rutnät över en bit av banan. Datorns hund, de små svamparna som svarar på skallet och eldflugorna som visar vägen läser samma svar.
 * Testerna frågar det om det alltid finns en väg framåt.
 */
export type P2 = readonly [x: number, z: number];
/** En låda eller en cirkel sedd uppifrån, som `Block` och `rund` i banan. */
export interface Sten { x: number; z: number; b?: number; d?: number; vrid?: number; r?: number }

/** Så långt är det från en punkt till det som står i vägen. 0 är inuti. */
export function till(q: Sten, x: number, z: number) {
  const dx = x - q.x, dz = z - q.z;
  if (q.r !== undefined) return Math.max(0, Math.hypot(dx, dz) - q.r);
  const c = Math.cos(q.vrid ?? 0), s = Math.sin(q.vrid ?? 0);
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - q.b! / 2), Math.max(0, Math.abs(dx * s + dz * c) - q.d! / 2));
}

export class Vagnat {
  readonly nx: number;
  readonly nz: number;
  /** Fria rutor just nu. */
  private fria: Uint8Array;
  private kartor = new Map<number, Int16Array>();
  /** Ändras varje gång något har flyttat sig. */
  private senast = '';

  /** z0 är närmast kameran och z1 längst fram. hinder: det som står i vägen just nu, och nyckel: ett kort svar på om något har ändrats. */
  constructor(readonly x0: number, readonly x1: number, readonly z0: number, readonly z1: number, private hinder: () => Sten[], private nyckel: () => string, private luft = 0.6, readonly ruta = 0.5) {
    this.nx = Math.floor((x1 - x0) / ruta) + 1;
    this.nz = Math.floor((z0 - z1) / ruta) + 1;
    this.fria = new Uint8Array(this.nx * this.nz);
  }
  inne(x: number, z: number) {
    return x > this.x0 - 0.3 && x < this.x1 + 0.3 && z < this.z0 + 0.3 && z > this.z1 - 0.3;
  }
  plats(n: number): [number, number] {
    return [this.x0 + (n % this.nx) * this.ruta, this.z0 - Math.floor(n / this.nx) * this.ruta];
  }
  private ruta_(x: number, z: number) {
    const c = Math.max(0, Math.min(this.nx - 1, Math.round((x - this.x0) / this.ruta))), r = Math.max(0, Math.min(this.nz - 1, Math.round((this.z0 - z) / this.ruta)));
    return c + r * this.nx;
  }
  /** Räknar om rutorna om något har flyttat sig. */
  private farskt() {
    const nu = this.nyckel();
    if (nu === this.senast) return;
    this.senast = nu;
    this.kartor.clear();
    this.fria.fill(1);
    for (const q of this.hinder()) {
      const R = (q.r ?? Math.hypot(q.b!, q.d!) / 2) + this.luft, c0 = Math.max(0, Math.ceil((q.x - R - this.x0) / this.ruta)), c1 = Math.min(this.nx - 1, Math.floor((q.x + R - this.x0) / this.ruta)), r0 = Math.max(0, Math.ceil((this.z0 - q.z - R) / this.ruta)), r1 = Math.min(this.nz - 1, Math.floor((this.z0 - q.z + R) / this.ruta));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (till(q, this.x0 + c * this.ruta, this.z0 - r * this.ruta) < this.luft) this.fria[c + r * this.nx] = 0;
    }
  }
  /** Närmaste fria ruta. */
  private fri(x: number, z: number) {
    const n = this.ruta_(x, z);
    if (this.fria[n]) return n;
    const c = n % this.nx, r = Math.floor(n / this.nx);
    for (let R = 1; R < 6; R++) {
      let bast = -1, minst = Infinity;
      for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== R || c + a < 0 || c + a >= this.nx || r + b < 0 || r + b >= this.nz) continue;
        const m = n + a + b * this.nx, [px, pz] = this.plats(m), d = Math.hypot(px - x, pz - z);
        if (this.fria[m] && d < minst) (minst = d), (bast = m);
      }
      if (bast >= 0) return bast;
    }
    return n;
  }
  /** Antal steg till målet från varje ruta, eller -1 där det inte går att komma fram. */
  private karta(mal: number) {
    let k = this.kartor.get(mal);
    if (k) return k;
    if (this.kartor.size > 24) this.kartor.clear();
    k = new Int16Array(this.nx * this.nz).fill(-1);
    const ko = [mal];
    k[mal] = 0;
    for (let q = 0; q < ko.length; q++) {
      const n = ko[q], c = n % this.nx, r = Math.floor(n / this.nx);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const m = n + a + b * this.nx;
        if (c + a < 0 || c + a >= this.nx || r + b < 0 || r + b >= this.nz || k[m] >= 0 || !this.fria[m]) continue;
        k[m] = k[n] + 1;
        ko.push(m);
      }
    }
    this.kartor.set(mal, k);
    return k;
  }
  /** Så långt är det att gå, i meter, eller null när det inte finns någon väg. */
  langd(x: number, z: number, mal: P2) {
    this.farskt();
    const n = this.karta(this.fri(...mal))[this.fri(x, z)];
    return n < 0 ? null : n * this.ruta;
  }
  /** Går det att gå rakt? */
  rakt(ax: number, az: number, bx: number, bz: number) {
    this.farskt();
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    // Den första biten räknas inte: står hunden redan tätt intill något får den gå därifrån.
    for (let k = 1; k <= n; k++) if (!this.fria[this.ruta_(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)] && k * 0.3 > 0.5) return false;
    return true;
  }
  /** Hela vägen, ruta för ruta. Tom när det inte finns någon. */
  vagen(x: number, z: number, mal: P2): [number, number][] {
    this.farskt();
    const k = this.karta(this.fri(...mal)), ut: [number, number][] = [];
    let n = this.fri(x, z);
    if (k[n] < 0) return ut;
    let hit = 0;
    while (k[n] > 0) {
      const c = n % this.nx, r = Math.floor(n / this.nx), nasta: [number, number][] = [];
      for (const [d, a, b] of [[0, 1, 0], [1, -1, 0], [2, 0, 1], [3, 0, -1]] as const) {
        const m = n + a + b * this.nx;
        if (c + a >= 0 && c + a < this.nx && r + b >= 0 && r + b < this.nz && k[m] === k[n] - 1) nasta.push([d, m]);
      }
      // Sväng så ofta det går, så att vägen blir en diagonal och inte en trappa med långa sidor.
      const [d, m] = nasta.find(([q]) => q !== hit) ?? nasta[0];
      hit = d;
      n = m;
      ut.push(this.plats(n));
    }
    return ut;
  }
  /** Nästa ställe att gå till: så långt fram på vägen som det går att gå rakt. null: det finns ingen väg. */
  nasta(x: number, z: number, mal: P2): [number, number] | null {
    if (this.rakt(x, z, ...mal)) return [mal[0], mal[1]];
    const v = this.vagen(x, z, mal);
    if (!v.length) return null;
    let bast = v[0];
    for (let n = Math.min(v.length - 1, 26); n > 0; n--) if (this.rakt(x, z, ...v[n])) { bast = v[n]; break; }
    return bast;
  }
  /** Det finns en väg, och platsen är inte inuti något. */
  ledig(x: number, z: number) {
    this.farskt();
    return !!this.fria[this.ruta_(x, z)];
  }
}

/** En stig att följa: en mjuk kurva genom några punkter. Säger hur långt fram på den något är, och var man är s meter fram. */
export class Led {
  readonly p: P2[] = [];
  private l: number[] = [];
  constructor(n: readonly P2[]) {
    const q = (i: number) => n[Math.max(0, Math.min(n.length - 1, i))];
    for (let i = 0; i < n.length - 1; i++) {
      const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], steg = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.3));
      for (let k = i ? 1 : 0; k <= steg; k++) {
        const t = k / steg, v = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        this.p.push([v(0), v(1)]);
      }
    }
    this.p.forEach(([x, z], i) => this.l.push(i ? this.l[i - 1] + Math.hypot(x - this.p[i - 1][0], z - this.p[i - 1][1]) : 0));
  }
  get langd() {
    return this.l.at(-1)!;
  }
  /** Så många meter från början är den närmaste platsen på stigen, och så långt är det dit. */
  vid(x: number, z: number): [fram: number, bredvid: number] {
    let basta: [number, number] = [0, Infinity];
    for (let i = 1; i < this.p.length; i++) {
      const [ax, az] = this.p[i - 1], dx = this.p[i][0] - ax, dz = this.p[i][1] - az, l2 = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - dx * f, z - az - dz * f);
      if (d < basta[1]) basta = [this.l[i - 1] + (this.l[i] - this.l[i - 1]) * f, d];
    }
    return basta;
  }
  pa(s: number): P2 {
    let i = 1;
    while (i < this.p.length - 1 && this.l[i] < s) i++;
    const f = Math.max(0, Math.min(1, (s - this.l[i - 1]) / (this.l[i] - this.l[i - 1] || 1))), [ax, az] = this.p[i - 1], [bx, bz] = this.p[i];
    return [ax + (bx - ax) * f, az + (bz - az) * f];
  }
}
