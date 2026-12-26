import { INST } from '../installningar';
import { BO, bon, drickplats, iBoet, SKAL, skalX, type Block, type Mal, type Moment } from './bana';
import { langsStranden } from './kusten';
import type { MaskinLage } from './maskiner';
import { inne } from './strand';
import type { Styrning } from './styrning';
import type { HundLage, TungLage, Varld } from './varld';

const K = INST.kompis;
const steg = (s: number) => Math.round(s / INST.steg);

/**
 * Datorstyrd medspelare, så att en person kan prova spelet själv.
 * Ger samma sorts styrning som en telefon och kan därför aldrig göra mer än en spelare.
 * Den gör sin egen del av varje moment när spelaren har kommit fram och hunnit se sig om, men leder aldrig vägen.
 */
export class Kompis {
  private springer = false;
  private settHopp: number | null = null;
  private settFormaga = 0;
  private hoppOm = -1;
  private formagaOm = -1;
  private hall = 0;
  private hangerMed = 0;
  private lugn = 0;
  private grav = 0;
  private vila = 0;
  /** Momentet kompisen har satt igång med, och hur länge spelaren har varit framme vid nästa. */
  private pagar = '';
  private vantat = 0;
  /** Momentet den gjorde något i senast, hur länge det höll på, och hur länge den står kvar nu när det är vännens tur. */
  private gjorde = '';
  private harMal = 0;
  private star = 0;
  private paus = 0;

  /** ledare: går vidare på egen hand. Bara för testerna, som låter två kompisar spela igenom världen. */
  constructor(private ledare = false, private tarExtra = false) {}

  las(v: Varld, i: 0 | 1): Styrning {
    const s = this.tank(v, i);
    if (!this.ledare && this.fastnat(v, i, s)) s.hamtas = true;
    return s;
  }

  /** Var den var när den började trampa på samma ställe, och hur många steg det har hållit på. */
  private ankare = { x: 0, z: 0 };
  private trampat = 0;
  /** Vägen runt det som är i vägen, när den har kört fast, och hur länge den har följt den. */
  private omvag: [x: number, z: number, y?: number][] = [];
  private omvagTid = 0;
  /** Vill framåt men kommer ingen vart, till exempel för att vattnet eller en häck är i vägen. Ingen spelare ska behöva vänta på den. */
  protected fastnat(v: Varld, i: 0 | 1, s: Styrning): boolean {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    if (jag.ombord || jag.bubbla || jag.fast || jag.knuffar || jag.dricker || v.egna.trampar?.(i) || Math.hypot(jag.x - this.ankare.x, jag.z - this.ankare.z) > K.fastnatInom) {
      this.ankare = { x: jag.x, z: jag.z };
      this.trampat = 0;
    } else if (Math.hypot(s.x, s.z) > 0.3) this.trampat++;
    if (this.trampat < steg(K.fastnatEfter) || Math.hypot(van.x - jag.x, van.z - jag.z) < 3) return false;
    this.trampat = 0;
    return true;
  }

  private tank(v: Varld, i: 0 | 1): Styrning {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    const s: Styrning = { x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    this.vila--;
    const egen = v.egna.kompis?.(i, s, this.ledare, this.tarExtra);
    if (egen) return egen;
    if (jag.ombord && v.humla.flyger) return this.flyg(v, i, s);
    if (jag.ombord && v.rull.rullar) return this.springOvanpa(v, i, s);
    const bat = jag.ombord && v.tunga.find((q) => q.t.id === jag.ombord);
    if (bat) return this.lutaSig(v, i, bat, s);
    const maskin = jag.ombord && van.ombord === jag.ombord && v.maskiner.find((q) => q.m.id === jag.ombord);
    if (maskin) return this.kora(v, i, maskin, s);
    const skal = this.torstig(v, i);
    if (skal) return this.gor(v, i, skal, s);
    if (!this.ledare && this.hjalpGrava(v, i, s)) return s;
    const m = this.valjMoment(v, i);
    const mal = m && (v.typer[i].formaga === 'skall' ? m.skall : m.klibb)(v, i);
    if (mal && (this.ledare || this.redo(m, !!van.ombord, Math.min(Math.hypot(van.x - mal.x, van.z - mal.z), Math.hypot(van.x - (m.x ?? 0), van.z - m.z))))) {
      this.settHopp = null;
      this.lugn = 0;
      this.harMal++;
      this.gjorde = m.id;
      return this.gor(v, i, this.ledare ? mal : this.sist(v, i, mal), s);
    }
    if (this.ledare || this.starKvar(m)) return s;
    return this.folj(v, i, s);
  }

  /** Klar med sin del, och nu är det vännens tur. Gick den direkt tillbaka till vännen skulle den fara fram och tillbaka över gränsen till sin plats, så den står kvar en stund. Händer det igen väntar den längre. */
  private starKvar(m: Moment | null) {
    if (this.harMal) {
      this.paus = this.harMal < steg(0.8) ? Math.min(Math.max(this.paus, steg(K.starKvar)) * 2, steg(K.starKvar * 8)) : steg(K.starKvar);
      this.star = this.paus;
      this.harMal = 0;
    }
    return this.star-- > 0 && m?.id === this.gjorde;
  }

  /** Hur länge spelaren har varit nära en skål som ingen har druckit ur, och hur länge till kompisen är sugen på att dricka med vännen. */
  private vidSkal = 0;
  private torst = 0;
  /** Skålen den själv drack ur senast. Den vänder inte tillbaka dit för att vännen dricker en gång till, annars lockar två kompisar tillbaka varandra om och om igen. */
  private druckit = -1;
  /** Till vattenskålen på samma ö, när spelaren just har druckit ur den eller har varit nära den en stund. */
  private torstig(v: Varld, i: 0 | 1): Mal | null {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1], pa = (b: Block, q: { x: number; z: number }) => inne(b, q.x, q.z) > 0;
    if (jag.dricker) this.druckit = jag.skal;
    this.torst = jag.dricker || van.skal === this.druckit ? 0 : van.dricker && jag.skal !== van.skal ? steg(K.torstig) : this.torst - 1;
    // Den som redan har kommit långt förbi en skål vänder inte tillbaka, för då kan det ha hunnit bli en häck emellan.
    const n = jag.ombord || jag.bubbla ? -1 : v.bana.skalar.findIndex((s, n) => s.z < jag.z + K.skalLangst && (n > v.skal || (this.torst > 0 && van.skal === n)) && jag.skal !== n && Math.abs(jag.y - s.y) < 1.2 && v.bana.block.some((b) => b.typ === 'mark' && pa(b, jag) && pa(b, { x: skalX(s), z: s.z })));
    if (n < 0) return (this.vidSkal = 0), null;
    const s = v.bana.skalar[n], x = skalX(s), avst = (q: { x: number; z: number }) => Math.hypot(q.x - x, q.z - s.z), r = v.typer[i].kropp.radie;
    this.vidSkal = avst(van) < K.skalNara ? this.vidSkal + 1 : 0;
    if (n <= v.skal ? avst(jag) > K.skalLangst : !this.ledare && this.vidSkal < steg(K.borjaEfter)) return null;
    // Den närmaste sidan, eller den andra om vännen redan står där.
    const upptagen = (p: number[]) => +(Math.hypot(p[0] - van.x, p[1] - van.z) < SKAL.uppe), langt = (p: number[]) => Math.hypot(p[0] - jag.x, p[1] - jag.z);
    const [bast] = [-1, 1].map((sida) => drickplats(s, sida, r)).sort((a, b) => upptagen(a) - upptagen(b) || langt(a) - langt(b));
    return { x: bast[0], z: bast[1], nara: 0.1 };
  }

  /** Spelaren ska hinna se pusslet först, men sitter den redan på maskinen kommer kompisen efter direkt. Har de väl börjat får de vara längre ifrån varandra. */
  private redo(m: Moment, uppe: boolean, avst: number) {
    if (this.pagar === m.id) {
      if (avst > Math.max(K.narvaro, m.nara ?? 0)) this.pagar = '';
    } else {
      this.vantat = avst < (m.nara ?? K.borjaNara) ? this.vantat + (m.direkt || uppe ? steg(K.borjaEfter) + 1 : 1) : 0;
      if (this.vantat > steg(K.borjaEfter)) (this.pagar = m.id), (this.vantat = 0);
    }
    return this.pagar === m.id;
  }

  /** Där det är trångt, på blommor, stenar, morötter och snigelns skal, går spelaren först och kompisen efter när det är ledigt. */
  private sist(v: Varld, i: 0 | 1, mal: Mal): Mal {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    const trangt = [
      ...v.blommor.filter((q) => !q.b.tulpan && !q.b.rot).map((q) => ({ x: q.b.x + q.dx, z: q.b.z, r: q.b.r })),
      ...v.tunga.filter((q) => q.klar && q.t.blir === 'sten' && !q.t.farja).map((q) => ({ x: q.x, z: q.z, r: q.t.r })),
      ...v.morotter.map((q) => q.m),
      ...v.tunga.filter((q) => q.snigel && q.klar).map((q) => ({ x: q.x, z: q.z, r: q.t.r })),
    ].find((q) => Math.hypot(mal.x - q.x, mal.z - q.z) < q.r * 0.8);
    return trangt && !mal.gor && van.z > trangt.z - trangt.r ? { x: jag.x, z: jag.z } : mal;
  }

  /** Vägen genom öppningen i en häck, om det står en mellan hunden och dit den ska. */
  private runt<T extends { x: number; z: number }>(v: Varld, i: 0 | 1, mal: T): T | { x: number; z: number; nara: number } {
    // Den som redan står vid målet, som mitt i öppningen för att knuffa, ska inte backa ut och gå runt.
    if (Math.hypot(mal.x - v.hundar[i].x, mal.z - v.hundar[i].z) < 0.9) return mal;
    const jag = v.hundar[i], hall = Math.sign(mal.z - jag.z), r = v.typer[i].kropp.radie + 0.1, stang = (q: { x: number; b: number }) => [q.x - q.b / 2, q.x + q.b / 2];
    const hackar = v.bana.block.filter((b) => b.topp >= 4 && (b.typ === 'mur' || (b.typ === 'hal' && v.typer[i].storlek === 'stor')));
    // Först när hela hunden har kommit ut på andra sidan är häcken inte i vägen längre.
    const z = hackar.filter((q) => (q.z - jag.z) * hall > -(q.d / 2 + v.typer[i].kropp.radie + 0.04) && (mal.z - q.z) * hall > 0.4).map((b) => b.z).sort((a, b) => (a - b) * hall)[0];
    if (z === undefined) return mal;
    const fyllt = [...hackar.filter((b) => b.z === z), ...v.portar.filter((p) => !p.oppen && p.p.block.z === z).map((p) => p.p.block), ...v.vallningar.filter((q) => !q.klar && q.v.vag.z === z).map((q) => q.v.vag)].map(stang).sort((a, b) => a[0] - b[0]);
    const halv = v.bana.bredd / 2, hal: [number, number][] = [];
    let x = -halv;
    for (const [a, b] of [...fyllt, [halv, halv]]) {
      if (a - x > 2 * r) hal.push([x + r, a - r]);
      x = Math.max(x, b);
    }
    if (!hal.length) return mal;
    const rakt = jag.x + (mal.x - jag.x) * Math.max(0, Math.min(1, (z - jag.z) / (mal.z - jag.z)));
    const plats = hal.map(([a, b]) => Math.max(a, Math.min(b, rakt))).sort((a, b) => Math.abs(a - rakt) - Math.abs(b - rakt))[0];
    const fore = Math.max(...hackar.filter((b) => b.z === z).map((b) => b.d)) / 2 + r + 0.15;
    if (plats === rakt && Math.abs(jag.z - z) > fore + 0.3) return mal;
    // Ställ dig mitt för öppningen, och gå sedan rakt igenom.
    return Math.abs(jag.x - plats) < 0.2 || (z - jag.z) * hall < 0.5 ? { x: plats, z: z + hall * (fore + 0.6), nara: 0.1 } : { x: plats, z: z - hall * fore, nara: 0.1 };
  }

  /** In i och ut ur ett bo genom hålet. Den stora väntar utanför. */
  private genomHalet<T extends { x: number; z: number }>(v: Varld, i: 0 | 1, mal: T): T | { x: number; z: number; nara: number } {
    const jag = v.hundar[i], h = bon(v.bana).find((b) => iBoet(jag, b) !== iBoet(mal, b));
    if (!h) return mal;
    const rakt = Math.abs(jag.x - h.x) < 0.16, fore = { x: h.x, z: h.z + 1.3, nara: 0.1 }, inne = { x: h.x, z: h.z - 1.1, nara: 0.1 };
    if (iBoet(jag, h)) return rakt ? fore : inne;
    if (v.typer[i].storlek === 'stor') return { ...fore, z: h.z + 1.8, nara: 0.5 };
    // Bakom boet: gå runt på den sida som är närmast banans mitt.
    const sida = h.x + (h.x > 0 ? -3.2 : 3.2), iDorren = Math.abs(jag.x - h.x) < 0.7 && jag.z > h.z - 0.5;
    if (jag.z < h.z + 0.4 && !iDorren) return Math.abs(jag.x - h.x) < 2.8 ? { x: sida, z: jag.z, nara: 0.1 } : { x: sida, z: h.z + 1.3, nara: 0.1 };
    return rakt ? inne : fore;
  }

  private vag: { mal: { x: number; z: number }; punkter: [number, number][]; om: number } | null = null;
  /** Runt maskiner, silon, träd och annat runt som står mellan hunden och dit den ska. */
  private forbi<T extends { x: number; z: number }>(v: Varld, i: 0 | 1, mal: T): T | { x: number; z: number; nara: number } {
    const jag = v.hundar[i], inat = langsStranden(v.bana, jag, mal);
    if (inat) return inat;
    // På marken är morötterna i vägen. Uppe på dem är de en trappa.
    const hoga: [number, number, number][] = jag.y < 0.4 ? v.morotter.filter((q) => q.vuxen > 0 || q.m.hur === 'grav').map((q) => [q.m.x, q.m.z, q.m.r]) : [];
    const runda = bon(v.bana).filter((b) => !iBoet(jag, b) && !iBoet(mal, b)).map((b): [number, number, number] => [b.x, b.z - BO.r, BO.r + BO.tjock / 2]);
    const hinder = [...v.runt(), ...hoga, ...runda].flatMap(([x, z, r]): [number, number, number][] => {
      const R = r + v.typer[i].kropp.radie + 0.2;
      // Det den ska fram till är inte i vägen, och står den redan tätt intill får den gå därifrån.
      return Math.hypot(mal.x - x, mal.z - z) < R ? [] : [[x, z, Math.min(R, Math.hypot(jag.x - x, jag.z - z) - 0.05)]];
    });
    const fri = (x0: number, z0: number, x1: number, z1: number) => {
      const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
      return hinder.every(([x, z, r]) => { const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2)); return Math.hypot(x0 + dx * t - x, z0 + dz * t - z) >= r; });
    };
    if (fri(jag.x, jag.z, mal.x, mal.z)) return (this.vag = null), mal;
    let q = this.vag;
    if (!q || q.om-- <= 0 || Math.hypot(q.mal.x - mal.x, q.mal.z - mal.z) > 0.8) q = this.vag = { mal: { x: mal.x, z: mal.z }, punkter: this.sokVag(v, i, mal, hinder), om: 30 };
    const nasta = [...q.punkter].reverse().find(([x, z]) => fri(jag.x, jag.z, x, z)) ?? q.punkter[0];
    return nasta ? { x: nasta[0], z: nasta[1], nara: 0.05 } : mal;
  }
  /** Vågor på ett rutnät, från målet och utåt tills de når hunden. */
  private sokVag(v: Varld, i: 0 | 1, mal: { x: number; z: number }, hinder: [number, number, number][]): [number, number][] {
    const jag = v.hundar[i], R = 0.6, kant = v.bana.bredd / 2 - 0.7, x0 = Math.max(-kant, Math.min(jag.x, mal.x) - 8), z0 = Math.min(jag.z, mal.z) - 8;
    const nx = Math.ceil((Math.min(kant, Math.max(jag.x, mal.x) + 8) - x0) / R) + 1, nz = Math.ceil((Math.max(jag.z, mal.z) + 8 - z0) / R) + 1;
    const ruta = (x: number, z: number) => Math.max(0, Math.min(nx - 1, Math.round((x - x0) / R))) + nx * Math.max(0, Math.min(nz - 1, Math.round((z - z0) / R)));
    const plats = (n: number): [number, number] => [x0 + (n % nx) * R, z0 + Math.floor(n / nx) * R], slut = ruta(jag.x, jag.z), start = ruta(mal.x, mal.z);
    const fran = new Int32Array(nx * nz).fill(-1), ko = [start];
    fran[start] = start;
    for (let k = 0; k < ko.length && fran[slut] < 0; k++) {
      const n = ko[k], c = n % nx, r = Math.floor(n / nx);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const m = n + a + b * nx;
        if (c + a < 0 || c + a >= nx || r + b < 0 || r + b >= nz || fran[m] >= 0) continue;
        const [x, z] = plats(m);
        if (m !== slut && (hinder.some(([hx, hz, h]) => Math.hypot(x - hx, z - hz) < h) || v.egna.vagg?.(i, x, z))) continue;
        fran[m] = n;
        ko.push(m);
      }
    }
    const ut: [number, number][] = [];
    for (let n = slut; fran[n] >= 0 && n !== start && ut.length < 400; n = fran[n]) ut.push(plats(fran[n]));
    return ut;
  }

  private valjMoment(v: Varld, i: 0 | 1): Moment | null {
    const van = v.hundar[i ? 0 : 1];
    const nu = v.moment();
    for (const m of v.bana.moment) {
      if (!m.extra || m.klar(v)) continue;
      const nara = Math.hypot(van.x - (m.x ?? 0), van.z - m.z) < 5.5;
      // Ett sidospår görs bara när spelaren har gått dit, eller i testet när banan har kommit så långt.
      if (this.ledare ? this.tarExtra && nu !== null && Math.abs(nu.z - m.z) < 14 && nu.z < m.z + 5 : nara) return m;
    }
    return nu;
  }

  /** Har den trampat en stund på samma ställe letar den efter en väg som faktiskt går, och följer den. Den som leder i testerna klarar sig utan. */
  private runtHindret(v: Varld, i: 0 | 1, hit: Mal): Mal | null {
    const jag = v.hundar[i];
    if (this.ledare) return null;
    if (this.trampat === steg(K.letarEfter) || (this.trampat && this.trampat % steg(K.letarEfter * 3) === 0)) (this.omvag = v.omvag(i, hit) ?? []), (this.omvagTid = steg(4));
    while (this.omvag.length && Math.hypot(this.omvag[0][0] - jag.x, this.omvag[0][1] - jag.z) < 0.3) this.omvag.shift();
    // Ligger vägen långt härifrån är den gammal: hunden har åkt eller gått vidare på något annat sätt sedan dess.
    if (this.omvagTid-- <= 0 || jag.ombord || jag.bubbla || (this.omvag.length && Math.hypot(this.omvag[0][0] - jag.x, this.omvag[0][1] - jag.z) > 3)) this.omvag = [];
    return this.omvag.length ? { x: this.omvag[0][0], z: this.omvag[0][1], nara: 0.05 } : null;
  }

  private gor(v: Varld, i: 0 | 1, hit: Mal, s: Styrning): Styrning {
    const mal: Mal = this.runtHindret(v, i, hit) ?? this.forbi(v, i, this.genomHalet(v, i, this.runt(v, i, v.egna.vag?.(i, hit) ?? hit))), jag = v.hundar[i], dx = mal.x - jag.x, dz = mal.z - jag.z, d = Math.hypot(dx, dz);
    const framme = d < (mal.nara ?? 0.8);
    if (mal.gor === 'knuffa' && framme && mal.mot) {
      // Tryck framåt och håll dig mitt bakom.
      const [rx, rz] = mal.mot, ur = ((mal.sidled ?? 0.6) - 0.6) * (dz * rx - dx * rz);
      s.x = rx + dx * 0.6 - rz * ur;
      s.z = rz + dz * 0.6 + rx * ur;
    } else if (!framme) {
      const f = Math.min(1, 0.25 + d / 1.6);
      s.x = (dx / d) * f;
      s.z = (dz / d) * f;
    }
    if (framme && mal.gor === 'skall' && this.vila <= 0) {
      s.formaga = 1;
      this.vila = steg(v.handling(i).typ === 'grav' ? K.gravPaus : INST.skallPaus + 0.3);
    }
    if (framme && mal.gor === 'hall') s.hallerFormaga = true;
    // Så långt ifrån vännen som de får vara står den still och väntar, i stället för att springa på stället.
    // Men bara om målet ligger ännu längre bort. Går vägen dit först en bit bakåt, som när den ska ställa sig framför en öppning, måste den få gå, annars står den där för alltid.
    const van = v.hundar[i ? 0 : 1], ux = jag.x - van.x, uz = jag.z - van.z, isar = Math.hypot(ux, uz), langre = Math.hypot(hit.x - van.x, hit.z - van.z) > isar;
    if (!this.ledare && !van.ombord && !jag.ombord && isar > INST.isarMax - 0.6 && langre && s.x * ux + s.z * uz > 0.75 * Math.hypot(s.x, s.z) * isar) s.x = s.z = 0;
    return s;
  }

  private flyg(v: Varld, i: 0 | 1, s: Styrning): Styrning {
    const q = v.humla, n = v.bana.humla!.hinder.find((h) => h.z < q.z + 0.5);
    if (!n) return s;
    if (v.typer[i].formaga === 'skall') s.x = n.rx > 50 ? 0 : Math.max(-1, Math.min(1, (n.x - q.x) * 1.2));
    else s.z = n.ry > 50 ? 0 : -Math.max(-1, Math.min(1, (n.y - q.y) * 1.2));
    return s;
  }

  /** Ombord på en maskin: håll kursen, eller sköt redskapet. */
  private kora(v: Varld, i: 0 | 1, q: MaskinLage, s: Styrning): Styrning {
    if (q.byter > 0 || q.klar || q.m.sjalv) return s;
    const mal = q.mal(), nos = q.nos();
    // Guldbenet som bara redskapet når. Den som sköter redskapet hjälper till när de är nära, men bara testet kör dit själv.
    const ben = v.bana.ben.find((b, n) => b.med && !v.ben.has(n) && (b.med === 'plog') === (q.m.typ === 'traktor') && Math.abs(b.z - q.z) < 14);
    const nara = ben && (ben.med === 'plog' ? Math.hypot(ben.x - q.x, ben.z - q.z) < 6.5 : Math.hypot(ben.x - nos[0], ben.z - nos[1]) < 4.5);
    const dit = ben && this.tarExtra && (nara || ben.med !== 'plog') ? [ben.x, ben.z] : mal.dit;
    return q.styr(q.kor === i, { dit: [dit[0], dit[1]], nere: nara ? ben.med === 'plog' : mal.nere });
  }
  /** Ovanpå pumpan: spring framåt och sikta på nästa öppning. Styr spelaren hänger kompisen med åt samma håll, en kort stund efter. */
  private springOvanpa(v: Varld, i: 0 | 1, s: Styrning): Styrning {
    const q = v.rull, van = v.hundar[i ? 0 : 1], n = v.bana.rull!.hinder.find((h) => h.z < q.z - 1), vill = q.vill[i ? 0 : 1];
    s.z = -1;
    if (n) s.x = Math.max(-1, Math.min(1, (n.x - q.x) * 0.9));
    if (!this.ledare && van.ombord) {
      this.hangerMed += (vill - this.hangerMed) * 0.14;
      s.x = Math.abs(this.hangerMed) > 0.12 || q.fastnat === 0 ? Math.max(-1, Math.min(1, this.hangerMed * 1.15)) : s.x;
    }
    // Datorn springer inte fortare än den man spelar med.
    if (!this.ledare && van.ombord && !v.rull.springer[i ? 0 : 1] && q.fart > INST.rull.fart[1]) s.z = 0;
    return s;
  }

  /** I båten: luta sig mot nästa ben. Styr spelaren hänger kompisen med åt samma håll, en kort stund efter. */
  private lutaSig(v: Varld, i: 0 | 1, q: TungLage, s: Styrning): Styrning {
    const klam = (x: number) => Math.max(-1, Math.min(1, x)), framfor = v.bana.godis.filter((g, n) => !v.godis.has(n) && g.y < 2.5 && g.z < q.z - 0.4 && g.z > q.z - 9 && Math.abs(g.x - q.x) < 8);
    const nasta = framfor.length ? framfor.reduce((a, b) => (b.z > a.z ? b : a)) : null;
    s.x = klam((nasta ? nasta.x - q.x : -q.bat.sida) * 0.8);
    if (this.ledare) return s;
    this.hangerMed += (q.bat.vill[i ? 0 : 1] - this.hangerMed) * 0.14;
    if (Math.abs(this.hangerMed) > 0.12) s.x = klam(this.hangerMed * 1.15);
    return s;
  }

  /** Hur många tag vännen hade tagit när den började gå, och hur länge den har varit på väg till en hög. */
  private settGrav = 0;
  private gravVag = 0;
  /** Har vännen börjat gräva? Då kommer den och gräver sin halva på en gång, men den börjar aldrig själv. */
  private hjalpGrava(v: Varld, i: 0 | 1, s: Styrning): boolean {
    const d = i ? 0 : 1, van = v.hundar[d], H = INST.handling;
    if (van.antalGrav !== this.settGrav) (this.settGrav = van.antalGrav), (this.gravVag = 0);
    const hogar = [...v.jord.filter((j) => !j.klar).map((j) => ({ x: j.x, z: j.z, tag: j.tag, antal: H.tag })), ...v.morotter.filter((q) => q.vuxen < 1).map((q) => ({ x: q.m.x, z: q.m.z, tag: q.tag, antal: H.morotTag }))];
    const hog = hogar.find((q) => q.tag[d] > 0 && q.tag[i] < q.antal && Math.hypot(q.x - van.x, q.z - van.z) < (q.tag[d] < q.antal ? K.gravNara : K.gravKvar));
    if (!hog || this.gravVag > steg(K.gravGerSig)) return false;
    const gor = v.handling(i);
    this.lugn = 0;
    if (gor.typ !== 'grav' || gor.x !== hog.x || gor.z !== hog.z) {
      this.gravVag++;
      this.gor(v, i, { x: hog.x + (i ? 0.6 : -0.6), z: hog.z, nara: 0.1 }, s);
    } else if (this.grav-- <= 0) {
      s.formaga = 1;
      this.grav = steg(K.gravPaus);
    }
    return true;
  }

  /** Finns det mark hela varvet runt vännen? Annars slutar skuttet i vattnet. Den tittar efter en gång, innan den springer. */
  private plats = false;
  private platsRunt(v: Varld, i: 0 | 1, van: HundLage, titta: boolean) {
    if (titta) this.plats = [0, 1, 2, 3, 4, 5, 6, 7].every((n) => {
      const a = (n * Math.PI) / 4, y = v.golvet(i, van.x + Math.sin(a) * (K.hyssRadie + 0.5), van.z + Math.cos(a) * (K.hyssRadie + 0.5), van.y);
      return y !== null && Math.abs(y - van.y) < 0.5;
    });
    return this.plats;
  }

  /** Var hunden stod när den senast kom någonstans på väg tillbaka till vännen, hur länge sedan det är, och var vännen var när den gav upp. */
  private aterVag = { x: 0, z: 0, steg: 0, van: null as { x: number; z: number } | null };
  /** Är hunden längre fram än vännen och kommer inte tillbaka? Då står den still tills vännen har rört på sig ordentligt. */
  private vantarHar(jag: HundLage, van: HundLage): boolean {
    const q = this.aterVag;
    if (q.van) {
      if (jag.z < van.z - 3 && Math.hypot(van.x - q.van.x, van.z - q.van.z) < K.vantarHar) return true;
      q.van = null;
      q.steg = 0;
    }
    if (jag.z > van.z - 3 || Math.hypot(jag.x - q.x, jag.z - q.z) > 0.4) return (q.x = jag.x), (q.z = jag.z), (q.steg = 0), false;
    if (++q.steg > steg(K.gerUpp)) q.van = { x: van.x, z: van.z };
    return !!q.van;
  }

  private folj(v: Varld, i: 0 | 1, s: Styrning): Styrning {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    // Härmar kompisen en liten stund efteråt, som ett syskon.
    if (this.settHopp !== null) {
      if (van.antalHopp > this.settHopp) this.hoppOm = steg(K.harmaHopp);
      if (van.antalFormaga > this.settFormaga) this.formagaOm = steg(K.harmaFormaga);
    }
    const nagotHande = this.settHopp !== van.antalHopp || this.settFormaga !== van.antalFormaga || Math.hypot(van.vx, van.vz) > 0.5;
    this.settHopp = van.antalHopp;
    this.settFormaga = van.antalFormaga;
    this.lugn = nagotHande ? 0 : this.lugn + 1;
    if (nagotHande) this.plats = false;

    const dx = van.x - jag.x, dz = van.z - jag.z, d = Math.hypot(dx, dz) || 1;
    // Hyss när vännen står still: ett varv runt i full fart, med ett skutt på vägen.
    const hyss = this.lugn - steg(K.hyssEfter);
    const varv = hyss >= 0 && Math.abs(van.y - jag.y) < 0.5 ? hyss % steg(K.hyssPaus + K.hyssTid) : Infinity;
    const egen = v.egna.folj?.(i);
    if (egen) [s.x, s.z] = egen;
    else if (varv < steg(K.hyssTid) && this.platsRunt(v, i, van, varv === 0)) {
      const inat = (d - K.hyssRadie) * 0.8;
      s.x = (-dz + dx * inat) / d;
      s.z = (dx + dz * inat) / d;
      if (varv === steg(K.hyssTid / 2)) s.hopp = 1;
      this.springer = false;
    } else {
      if (d > K.foljFran) this.springer = true;
      if (d < K.stannaVid) this.springer = false;
      const bro = this.springer && v.egna.vag?.(i, van);
      if (bro) return this.gor(v, i, bro, s);
      const fart = this.springer ? Math.min(1, 0.35 + (d - K.stannaVid) / 2.5) : d < K.gorPlats ? -0.5 : 0;
      const dit = this.springer ? this.forbi(v, i, this.genomHalet(v, i, this.runt(v, i, van))) : van, tx = dit.x - jag.x, tz = dit.z - jag.z, l = Math.hypot(tx, tz) || 1;
      // Den som redan är längre fram och inte kommer tillbaka, för att det är vatten emellan, väntar där den är.
      if (this.springer && this.vantarHar(jag, van)) return s;
      s.x = (tx / l) * fart;
      s.z = (tz / l) * fart;
    }

    if (this.hoppOm-- === 0) s.hopp = 1;
    if (this.formagaOm-- === 0) {
      s.formaga = 1;
      this.hall = steg(0.7);
    }
    s.hallerFormaga = this.hall-- > 0;
    return s;
  }
}
