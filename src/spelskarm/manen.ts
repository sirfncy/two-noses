import * as THREE from 'three';
import type { Bana, Block } from '../regler/bana';
import { virveltal, type Rymd } from '../regler/rymd';
import type { Varld } from '../regler/varld';
import { INST } from '../installningar';
import { BERGET, DALEN, KLIPPAN, KRATERN, MELLAN, RAKET, RAVINEN, RINGEN, START } from '../varldar/manen';
import { ihop, kantad, pa, sak, slump } from './former';
import { doften, type Doftvyn } from './doftvy';
import { berget, hogstenarna } from './bergvy';
import { bergen } from './manberg';
import { hoppbanan } from './hoppvy';
import { Solcell } from './bilform';
import { dalen } from './dalvy';
import type { Bilden, Kapitelvy } from './kapitelvy';
import { locket } from './lockvy';
import { manbilen } from './manbilvy';
import { krafterna } from './kraftvy';
import { landaren, stovelspar } from './landarvy';
import { LANDSKAP } from './landskap';
import { blaset, bollen, flaggan, osten, varelserna } from './manliv';
import { kullfarg, Manmark, type Krater } from './manmark';
import { nat, smalt, type Falt } from './mjuk';
import { bron, ljusstenarna, tefatet } from './overfart';
import { planeten } from './planetvy';
import { Raket } from './raket';
import { regnet } from './regnvy';
import { Jamn, Gnistor, klam, Lampa, malad, manssten, manton, mellan, mjuk, mot, utanFot, type Man } from './rymdform';
import { Jorden, stjarnor, stjarnstraket } from './rymdhimmel';
import { bilsurr, flykten, manstass, rymdljud, snark } from './rymdljud';
import { stjarnan } from './stjarnvy';
import { Avtryck, Stoft } from './stoft';
import { skallringarna, stenarna, stjarnbarnen, svansarna } from './svavvy';
import { ungarna } from './ungvy';
import { virvlarna } from './virveln';
import type { Pensel, Varldsvy } from './varldsvy';

/** Kapitel 7 i bild: marken, himlen och allt som svävar. Varje pussel ritas i en egen fil, och den här håller ihop dem. */
type G = THREE.BufferGeometry;
const { sin, cos, abs, max, min, hypot, atan2, sqrt } = Math;

/** Kratrarna som bara syns: den stora runt stjärnan, den låga på den mörka sidan och små som hundarna springer genom. */
const KRATRAR: Krater[] = [
  { x: KRATERN.x, z: KRATERN.z, r: KRATERN.r + 0.25, djup: 0, kant: 3.6, oppning: KRATERN.oppning },
  { x: RINGEN.x, z: RINGEN.z, r: 12.6, djup: 0, kant: 1.5, oppning: 0.95 },
  ...([
    [7.4, START - 4.4, 2.6], [-11.6, START + 3.4, 2.4], [-11.2, START - 25, 3.6], [12, START - 24, 2.7], [-11.8, START - 43, 2.9], [-5.2, 33, 1.9], [9.8, 17.6, 2.6], [-9.8, 19.4, 2],
    [-7.6, 3, 2.4], [8.6, -11.8, 2.7], [-6.4, -13.2, 1.8],
    [-7.4, -55.6, 2], [6.6, -61.8, 2.3], [-8.4, -115.4, 2.4], [8.8, -118.4, 1.8], [-7.8, -146.4, 3], [8.4, -140, 2.5], [9.6, -150.2, 2],
    [7.4, -224.4, 2.1], [-6.2, -226.6, 2.3], [-9.6, -267, 2.2], [9.4, -269.4, 2.8],
    [-6.4, -411.6, 2.1], [7.2, -412.6, 2.5],
  ] as [number, number, number][]).map(([x, z, r]) => ({ x, z, r, djup: 0.16 + r * 0.09, kant: 0.1 + r * 0.05 })),
];

/** En ö som svävar: platt ovanpå och rundad under, som en gammal tand. */
function svavo(r: number, djup: number, nr: number): G {
  const falt: Falt = (x, y, z) => {
    const a = hypot(x, z), v = atan2(z, x), R = r * (1 + 0.035 * sin(v * 3 + nr) + 0.025 * sin(v * 5 + nr * 2)), f = klam(-y / djup), smal = R * (1 - f ** 1.7) + 0.12 * sin(v * 4 + y * 3 + nr) * f;
    return max(a - smal, y + 0.02 * (1 - klam(a / R)), -y - djup) + 0.14 * (1 - klam(abs(y) / 0.2)) * mjuk((a / R - 0.88) / 0.12);
  };
  return malad(nat(falt, [[-r - 0.4, -djup - 0.3, -r - 0.4], [r + 0.4, 0.3, r + 0.4]], 0.15), (x, y, z) => manton(y > -0.14 ? (hypot(x, z) > r * 0.86 ? -0.5 : 0.12) : 0.45 - (y / djup) * 1.5, x, y, z, new THREE.Color()));
}
/** En brant, knölig kulle med en krater högst upp. Midjan är smalare än toppen, som på en sten som har nötts av stoft, och knölarna växer ihop med den. Foten är inte bredare än kroppen i reglerna, så att ingen går in i den. */
function kulle(r: number, h: number, nr: number): G {
  const knolar = Array.from({ length: 14 }, (_, i) => { const a = i * 2.4 + nr, f = 0.12 + ((i * 5) % 14) / 14 * 0.86, s = 0.17 + slump(i, nr + 3) * 0.16, ut = 1.02 - s - 0.1 * sin(f * 3.1); return [cos(a) * r * ut, -h * f, sin(a) * r * ut, r * s] as const; });
  const falt: Falt = (x, y, z) => {
    const a = hypot(x, z), v = atan2(z, x), f = klam(-y / h), R = r * (1 - 0.2 * sin(min(1, f * 1.12) * Math.PI) ** 1.3 + 0.05 * sin(v * 3 + nr + f * 2) * mjuk(f * 5) + 0.035 * sin(v * 5 - f * 7 + nr * 2) * mjuk(f * 5) - 0.03);
    // Överkanten är rund, och mitten sjunker in en aning.
    const over = max(0, y + 0.42);
    let d = max(a - R + 0.42 - sqrt(max(0, 0.1764 - over * over)), y - 0.06 * mjuk((a / r - 0.5) / 0.2) + 0.05);
    for (const [kx, ky, kz, kr] of knolar) d = smalt(d, hypot(x - kx, y - ky, z - kz) - kr, 0.7);
    return max(d, -y - h - 0.4);
  };
  const g = utanFot(malad(nat(falt, [[-r * 1.75, -h - 0.6, -r * 1.75], [r * 1.75, 0.4, r * 1.75]], 0.15), (x, y, z) => { const a = hypot(x, z) / r; return manton(y > -0.2 ? (a > 0.66 ? -0.6 : 1.1) : -0.1 - (y / h) * 1.05, x, y, z, new THREE.Color()); }), -h + 0.1, -h + 1.5);
  // Ovanpå är den nästan platt. Där skulle konturen sticka upp i svarta strimmor, så linjen går bara runt kanten. Bort från kameran börjar den längre in, för där är det den höjda kanten som syns mot himlen.
  const p = g.attributes.position, k = g.attributes.kontur;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > -0.2) { const f = mjuk((hypot(p.getX(i), p.getZ(i)) / r - 0.8 + 0.3 * mjuk(-p.getZ(i) / r - 0.1)) / 0.14); k.setXYZ(i, k.getX(i) * f, k.getY(i) * f, k.getZ(i) * f); }
  return g;
}

/** Porten ner till dalen: en stor båge av månsten som vädret aldrig har rört. Benen står utanför bilens väg, och under bågen är det högt i tak. */
const PORTEN = { z: DALEN.fram - 9.5, halv: 12.8, hojd: 12.4 };
function porten(): G {
  const led = Array.from({ length: 27 }, (_, i) => {
    const v = -0.32 + (i / 26) * (Math.PI + 0.64), c = cos(v), h = sin(v);
    return { x: -c * PORTEN.halv * (1 + 0.05 * sin(i * 1.3)), y: h * PORTEN.hojd + 0.5 * sin(i * 0.9), z: 1.1 * sin(i * 0.55 + 0.6), r: 1.55 + 1.5 * abs(c) ** 2.4 + 0.24 * sin(i * 2.1) };
  });
  // Några block hänger kvar där bågen är som tunnast, och små stenar har rasat ner vid fötterna.
  const block = Array.from({ length: 12 }, (_, i) => { const q = led[2 + ((i * 7) % 23)], a = i * 2.4; return { x: q.x + cos(a) * q.r * 0.75, y: q.y + sin(a * 1.7) * q.r * 0.6, z: q.z + sin(a) * q.r * 0.8, r: 0.55 + slump(i, 91) * 0.6 }; });
  const falt: Falt = (x, y, z) => {
    let d = 99;
    for (let i = 0; i < led.length - 1; i++) {
      const p = led[i], q = led[i + 1], bx = q.x - p.x, by = q.y - p.y, bz = q.z - p.z, f = klam(((x - p.x) * bx + (y - p.y) * by + (z - p.z) * bz) / (bx * bx + by * by + bz * bz));
      d = min(d, hypot(x - p.x - bx * f, y - p.y - by * f, (z - p.z - bz * f) * 1.12) - mellan(p.r, q.r, f));
    }
    for (const b of block) d = smalt(d, hypot(x - b.x, y - b.y, z - b.z) - b.r, 0.8);
    return d + 0.13 * sin(x * 1.3 + y * 0.7) * sin(y * 1.1 - z * 1.4) + 0.05 * sin(x * 3.1 - y * 2.3 + z * 2);
  };
  return malad(nat(falt, [[-18, -5.5, -5], [18, 16, 5]], 0.5), (x, y, z) => manton(0.55 - (y / PORTEN.hojd) * 0.85 + 0.22 * sin(x * 0.5 + z), x * 0.5, y * 0.5, z * 0.5, new THREE.Color()));
}

const vyer = new WeakMap<Varldsvy, Man>(), dofter = new WeakMap<Varldsvy, Doftvyn>(), raketer = new WeakMap<Varldsvy, Raket>(), steg = new WeakMap<Varldsvy, number>(), flyter = new WeakMap<Varldsvy, [number, number]>(), horisonter = new WeakMap<Varldsvy, ReturnType<typeof bergen>>();
/** Muggen i den värld som byggdes senast. Den hämtas av `sak`, strax efter att marken är klar. */
let muggen: THREE.Object3D;
export const manen = (vy: Varldsvy) => vyer.get(vy)!;
/** Raketen i kapitlet, som scenen före landar med. */
export const raketen = (vy: Varldsvy) => raketer.get(vy)!;

function bygg(vy: Varldsvy, b: Bana, pensel: Pensel) {
  const r = vy.v.egna as Rymd, mark = new Manmark(b, KRATRAR, r.d.bil.dal, [RAVINEN.fram, RAVINEN.bak, RAVINEN.langre]), stoft = new Stoft(170), m: Man = { vy, r, mark, gnistor: new Gnistor(), stoft, spar: new Avtryck(mark, stoft, stovelspar(mark)), lampa: new Lampa(), golv: new Jamn(r, () => ([0, 1] as const).map((i) => vy.v.under(i) ?? -99)), lock: new Solcell(), efter: [] };
  vyer.set(vy, m);
  mark.hur = (sten) => mjuk(r.bilen.slog[sten] / 0.25);
  const bitar = mark.bygg();
  for (const { g, z, d } of bitar) {
    const yta = new THREE.Mesh(g, kullfarg);
    yta.receiveShadow = true;
    vy.rot.add(yta);
    vy.bitar.push({ g: yta, z, d });
  }
  const topp = (z: number) => b.block.find((q) => q.typ === 'mark' && abs(z - q.z) < q.d / 2)?.topp ?? 0;
  vy.sank = (i) => { const h = vy.v.hundar[i]; return h.ombord ? 0 : -mark.under(h.x, h.z) * klam(1 - (h.y - topp(h.z)) / 1.6); };
  // Himlen: stjärnstråket längst bort, stjärnorna och jorden till vänster.
  // Jorden hänger bakom alla kullar, i en svacka mellan dem.
  const jord = new Jorden(10.6);
  jord.g.position.set(-54, 11.6, -150);
  const horisont = bergen();
  horisonter.set(vy, horisont);
  vy.fjarran.add(stjarnstraket(166), stjarnor(900, 164, true), jord.g, horisont.m);
  stenarna(m);
  skallringarna(m);
  stjarnbarnen(m);
  svansarna(m);
  varelserna(m, pensel);
  blaset(m, pensel);
  osten(m);
  bollen(m);
  flaggan(m);
  landaren(m);
  dalen(m, bitar);
  manbilen(m);
  locket(m);
  hogstenarna(m);
  berget(m);
  ungarna(m, pensel);
  regnet(m);
  virvlarna(m);
  hoppbanan(m);
  bron(m);
  tefatet(m);
  ljusstenarna(m);
  krafterna(m);
  const planet = planeten(m), doft = doften(m, stjarnan(m), jord);
  dofter.set(vy, doft);
  muggen = doft.mugg;
  vy.egenplats = (vad, n) => {
    if (vad === 'ben') return n === r.d.hangben.nr ? r.hangbenet() : planet.ben();
    const q = b.godis[n];
    return [q.x, q.y, q.z];
  };
  // Raketen som de kom med står kvar, med luckan öppen och ljuset tänt.
  const raket = new Raket();
  raketer.set(vy, raket);
  raket.g.rotation.y = RAKET.vinkel;
  raket.rita(0, { oppen: 1 });
  vy.lagg(raket.g, RAKET.x, 0, RAKET.z);
  vy.lagg(sak(porten(), 0.07), 0, DALEN.golv, PORTEN.z);
  // Det som i andra kapitel är små bollar som faller är här stoft och glitter som svävar iväg.
  vy.puff = (x, y, z, farg, n = 8, kraft = 3) => {
    const f = new THREE.Color(farg);
    if (min(f.r, f.g, f.b) > 0.6) for (let i = 0; i < min(n, 9); i++) m.stoft.puff(new THREE.Vector3(x, y, z), [sin(i * 2.4) * kraft * 0.4, kraft * (0.1 + slump(i, n) * 0.25), cos(i * 2.4) * kraft * 0.4], 0.2 + slump(i, 4) * 0.14, 0.9, '#e6e9f6');
    else m.gnistor.skur([x, y, z], n * 2, kraft * 0.8, 0.34, f, 1.3);
  };
  vy.rot.add(m.spar.m, m.gnistor.m, m.stoft.m, m.lampa.m, m.lock.g);
}

function block(vy: Varldsvy, q: Block, _nr: number, _pensel: Pensel) {
  if (q.typ !== 'hylla') return true;
  if (q.z === MELLAN.z) {
    const smasten = Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + 0.5, r = MELLAN.r * (0.9 + slump(i, 3) * 0.6); return kantad(pa(manssten(0.16 + slump(i, 5) * 0.22, i + 20, { grovt: 0.14 }), cos(a) * r, -1.7 - slump(i, 4) * 1.5, sin(a) * r)); });
    vy.lagg(sak(ihop([kantad(svavo(MELLAN.r + 0.08, 2.7, 2)), ...smasten]), 0.055), q.x, q.topp, q.z);
  } else vy.lagg(sak(kulle(q.b / 2, q.topp - KLIPPAN.topp, q.x), 0.055), q.x, q.topp, q.z);
  return true;
}

/** Bilden ligger lägre än vanligt, så att himlen syns och höjden på hoppen märks. */
type Lage = Omit<NonNullable<ReturnType<NonNullable<Kapitelvy['kamera']>>>, 'mer'>;
/** Vad kameran ska titta på just nu, med ett namn på läget. */
function utsikten(v: Varld): [vad: string, lage: Lage] {
  const r = v.egna as Rymd, { planet: p } = r;
  // På planeten syns den rakt från sidan, med båda hundarna i bild.
  // Redan när de går fram till den ligger kameran rätt, så att hela hoppet syns.
  const vid = v.hundar.every((h) => h.z < p.d.pa[0][1] + 5.5 && h.z > p.z);
  if ((p.nr === 0 && p.kom >= 1 && (vid || p.sprang.some(Boolean) || p.pa.some(Boolean))) || (p.nr === 1 && p.resa < 0.25)) return ['hoppet', { x: 0.6, y: 1.2, z: p.d.z[0] + 0.6, bort: 5.6, hojd: 0.17, titt: 1.15 }];
  // Hundarna är små mot planeten, så kameran går så nära som den kan utan att någon hund, tapp eller pil hamnar utanför: det som är högst upp och längst ner bestämmer.
  if (p.pa.some(Boolean) || p.sprang.some(Boolean)) {
    const [o, u] = v.hundar, R = INST.rymd.planet.r, tappar = (sida: 0 | 1) => p.d.tappar.map((w, n) => Math.cos(w) * (R + p.tapp[n][sida] + (n === p.pussel && n !== 1 ? 1.75 : 0.35)));
    const ut = (tecken: 1 | -1) => min(6.6, max(R + 0.75, ...v.hundar.map((h) => (h.y - p.y) * tecken + 1.4), ...tappar(tecken > 0 ? 0 : 1))), upp = ut(1), ner = ut(-1);
    const a = max(13.4, (upp + ner) / 2 / (HALVA * 0.94)), mitt = p.y + (upp - ner) / 2;
    return ['planet', { x: p.x, y: mitt - 1.5, z: p.z, bort: a - 12.5 - 0.75 * max(0, hypot(o.x - u.x, (o.z - u.z) * 1.5) - 6), hojd: 0.055 + 1.5 / a, titt: 0.42 }];
  }
  const { stjarnan: q, landaren: l } = r, k = q.d.krater, [a, b] = v.hundar, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  // Vid månlandaren syns både den, parabolen och himlen med jorden och satelliten.
  if (l.lage !== 'klar' && max(a.z, b.z) < l.d.z + 9 && min(a.z, b.z) > l.d.z - 9) return ['landaren', { x: 0.4, y: 0, z: l.d.z + max(2.4, max(a.z, b.z) - l.d.z - 4.4), bort: 3, hojd: 0.31, titt: 2.45 }];
  // Månbilen: kameran ligger så högt att Echo syns över Kåda, och långt fram syns kratrarna och stenarna som faller.
  const { bilen: c } = r, D = c.d.dal, nar = v.hundar.some((h) => h.ombord === c.d.id) || max(hypot(a.x - c.x, a.z - c.z), hypot(b.x - c.x, b.z - c.z)) < 11;
  if (c.lage === 'vantar' && l.lage === 'klar' && nar) return ['vid bilen', { x: c.x + mx * 0.3, y: 0, z: c.z + 1.6, bort: 1.4, hojd: 0.4, titt: 2 }];
  if (c.lage === 'kor') {
    // Faller den ner i den djupa kratern tittar kameran efter den, och följer med när virveln bär upp den.
    // Virveln bär den bakåt fortare än kameran hinner med, så den siktar dit bilen är om en liten stund.
    const mark = c.mark(c.x, c.z), [, by, bz] = c.virvel ? c.iVirveln(c.virvel.t + 0.34, c.virvel.fran) : [0, c.y, c.z], nere = (D.golv - by) / 5;
    if (c.virvel || (!c.bage && mark === null)) return ['bilen nere', { x: c.x * 0.8, y: by * 0.85, z: bz + 0.6, bort: 4.4, hojd: mellan(0.5, 0.85, klam(nere)), titt: mellan(1.8, 0.7, klam(nere)) }];
    // Kameran släpar efter i farten, så den siktar en bit framför.
    // Dunsar den ner i en liten krater tittar den ner efter den, annars hamnar hjulen under bildens kant.
    const golv = max(D.golv, mark ?? D.golv), grop = c.bage || mark === null ? 0 : klam((D.golv - mark) / 1.6), stort = c.bage?.stor ? sin(klam(c.bage.f * 1.15) * Math.PI) : 0, regn = mjuk((D.bak + 172 - c.z) / 26) * mjuk((c.z - D.bak) / 20);
    return ['bilen', { x: c.x * 0.8, y: golv + (c.y - golv) * mellan(mellan(0.42, 1, grop), 0.74, stort), z: c.z - c.u * 0.25 + 0.4 - 2.6 * stort, bort: 2.4 + 4.6 * stort, hojd: mellan(0.47, 0.4, max(regn * 0.6, stort)), titt: 2.5 + 0.7 * regn - 0.6 * stort - 1.5 * grop }];
  }
  if (c.lage === 'stannar' || (c.lage === 'klar' && c.t < 0.9)) return ['bilen stannar', { x: c.d.slut.x * 0.45, y: 0, z: c.d.slut.z + 2.4, bort: 2.6, hojd: 0.42, titt: 2 }];
  // Stenregnet till fots: himlen syns högt över taket, och sist både jättestenen och sprickan i berget. Efteråt går kameran med in genom öppningen.
  const { regnet: w } = r, { berg: B } = w.d;
  if (w.lage === 'final' || w.lage === 'klyvs' || (w.lage === 'klar' && w.t < 1.4)) return ['jättestenen', { x: mellan(mx, w.slaget[0], 0.4) * 0.7, y: 0, z: max(w.slaget[1] + 2.4, mz + 0.6), bort: 6.4, hojd: 0.34, titt: 3.5 }];
  if (w.lage === 'lyfter' || w.lage === 'bar') return ['stenregnet', { x: mx * 0.85, bort: 4.2, hojd: 0.47, titt: 2.1 }];
  if (w.lage === 'klar' && mz < B.fram + 3 && mz > B.bak - 15) return ['öppningen', { x: mx * 0.4, bort: -1.4, hojd: 0.6, titt: 0.9 }];
  // Hoppbanan: kameran ligger högre, så att det syns var stenarna är, och följer Echo och vagnen. Faller någon ner i djupet lutar den sig fram och sjunker en bit, och när virveln bär upp hunden stiger den igen.
  const { hopp: o } = r, { d: { kant }, vagn } = o;
  if (!o.klar && a.z < kant[0] + 9 && b.z < kant[0] + 9 && min(a.z, b.z) > kant[1] - 6) {
    const e = v.hundar[r.echo], natt = o.natt >= 0 && o.natt < o.antal ? o.stenar[o.natt] : null, ez = r.virvel[r.echo] && natt && o.over(e) ? natt.z : e.z, f = mjuk((kant[0] + 9 - max(a.z, b.z)) / 8), bars = !!r.virvel[r.echo], djup = bars ? 1 : mjuk((-0.8 - min(a.y, b.y)) / 4.2), foll = bars && virveltal(r.virvel[r.echo]!).upp < 0.2 ? 3 : 0;
    return [bars ? 'hoppbanan, bärs' : 'hoppbanan', { x: mellan(mx, 0.9, 0.55), y: 0.2 * f - foll, z: mellan(mz, min(ez, vagn.z + 2.4) * 0.5 + max(ez - 3, vagn.z) * 0.5, f), bort: 2.3 + 0.6 * djup, hojd: mellan(0.56, 0.72, djup), titt: mellan(1.35, bars ? -1.2 : 0, djup) }];
  }
  // Trillar någon ner i en krater lutar sig kameran fram och tittar efter den.
  const [nere, bada] = v.hundar.filter((h) => !h.ombord && h.y < -0.6);
  if (nere) { const f = klam((-0.6 - (bada ? max(a.y, b.y) : nere.y)) / 2); return [bada ? 'båda nere' : nere === a ? 'nere' : 'nere, den andra', { y: -1.5 * f, z: mellan(mz, bada ? mz : nere.z, 0.5) + 1.5 * f, bort: 2 + f, hojd: mellan(0.44, 0.75, f), titt: mellan(1.9, 0.6, f) }]; }
  // Krafterna: vippan med det sovande barnet högt ovanför, skalet ute över kratern och fyrens stjärnor.
  const { krafter: kr } = r, ec = v.hundar[r.echo], flyger = kr.flyg[r.echo]?.typ;
  if (!r.vakna.has(kr.d.barn.lykta) && [a, b].every((h) => h.y > KLIPPAN.topp - 1 && h.z < 1.5)) return ['vippan', { x: mx * 0.35, y: KLIPPAN.topp, z: max(-4.4, mz + 1), bort: 5.6, hojd: 0.26, titt: 3.5 }];
  if (!r.vakna.has(kr.d.skal.lykta) && mz < RAVINEN.bak - 34 && mz > -170) return ['skalet', { x: mx * 0.4 - 0.8, y: 0, z: max(mz, kr.d.kant.kada + 0.6), bort: 1.6, hojd: 0.36, titt: 1.9 }];
  if (flyger === 'fyr') return ['fyren flyger', { x: ec.x * 0.7, y: max(0, ec.y - 2.6), z: ec.z + 0.4, bort: 2.8, hojd: 0.32, titt: 2 }];
  if (!kr.fyrklar && r.stjarnan.lage === 'klar' && max(a.z, b.z) < -415 && mz > -430) return ['fyren', { x: mx * 0.4, y: 0, z: -420.4, bort: 5.6, hojd: 0.33, titt: 3.1 }];
  // I kratern syns hela stjärnan och stenen högt över den.
  if (q.lage !== 'klar' && q.lage !== 'flyger' && q.lage !== 'satter' && min(hypot(a.x - k.x, a.z - k.z), hypot(b.x - k.x, b.z - k.z)) < k.r + 0.5) return ['krater', { x: mx * 0.5, y: 0, z: max(k.z + 3, min(k.z + 6.5, mz)), bort: 4.6, hojd: 0.5, titt: 2.5 }];
  // Under resan genom rymden syns stjärnan, hundarna under den och bergen långt där nere.
  if (q.lage === 'flyger' || q.lage === 'satter') return ['flykten', { x: q.x * 0.9, y: max(0, q.y - 3.9), z: q.z + 0.6 - q.fart * 0.12, bort: 5 + 0.22 * q.fart, hojd: 0.3, titt: 1.5 }];
  // Den lugna stunden ses på nära håll. Sedan syns hela ringen, och till sist himlen med jorden.
  const { doften: { lage } } = r, stor = v.hundar[r.kada], liten = v.hundar[r.echo];
  if (v.klar) return ['himlen', { x: -1.4, y: 0, z: RINGEN.z + 0.6, bort: 3, hojd: 0.3, titt: 3 }];
  if (lage === 'tyst' || lage === 'ledsen' || lage === 'trost') return ['lugnt', { x: mellan(stor.x, liten.x, 0.42), y: 0, z: mellan(stor.z, max(stor.z - 4, liten.z), 0.3) - 0.4, bort: -4.6, hojd: 0.3, titt: 0.1 }];
  if (lage === 'saker') return ['ringen', { x: 0.6, y: 0, z: RINGEN.z + 1.3, bort: -0.5, hojd: 0.5, titt: 0.6 }];
  if (lage === 'doft') return ['doften', { x: 0, y: 0, z: RINGEN.z + 1.2, bort: -1.6, hojd: 0.33, titt: 1.7 }];
  return ['', { bort: 2, hojd: 0.44, titt: 1.9 }];
}
/** Så mycket av bildens halva höjd och bredd får någon stå ifrån mitten. */
const KANT = 0.86, HALVA = Math.tan((18 * Math.PI) / 180);
/** Går den ena iväg åt ett annat håll än vännen backar kameran, så att båda alltid är kvar i bilden. Den som trillar följs bara en bit, virveln kommer strax. */
function iBild(v: Varld, l: Required<Lage>) {
  const [p, q] = v.hundar, a = 12.5 + l.bort + 0.75 * max(0, hypot(p.x - q.x, (p.z - q.z) * 1.5) - 6), upp = l.y + a * l.hojd, ner = atan2(upp - l.y - 0.9 - l.titt, a + 3.2), nedre = Math.tan(max(0.1, ner + Math.atan(KANT * HALVA)));
  const bak = max(0, ...v.hundar.map((h) => h.z + (upp - max(h.y, -1.5)) / nedre - l.z - a));
  l.z += min(bak, 11);
  // Åt sidorna räcker det att den går lite längre bort.
  l.bort += min(6, max(0, ...v.hundar.map((h) => (abs(h.x - l.x) / (HALVA * 1.78 * KANT) - (l.z + a - h.z) * cos(ner) - (upp - h.y) * sin(ner)) * 0.8)));
}
/** Byter kameran läge glider den dit i stället för att rycka till. */
const kameror = new WeakMap<Varld, { vad: string; fran: Required<Lage>; nu: Required<Lage>; sen: number }>();
/** Så mycket längre bort än vanligt det syns. Den gamla landaren och porten ska synas redan från raketen, berget som spärrar vägen från fältets början och bergen i rymden från stjärnans krater. */
const sikten = (z: number) => 18 * mjuk((z - 452) / 14) + 12 * mjuk((z + 312) / 8) * mjuk((-250 - z) / 14) + 24 * mjuk((z - DALEN.bak + 8) / 14) + 18 * mjuk((DALEN.bak + 4 - z) / 10) * mjuk((z - BERGET.bak - 7.2) / 12);
function kamera(v: Varld): Lage & { mer: number } {
  const [vad, mal] = utsikten(v), { antal } = v.egna as Rymd, [a, b] = v.hundar;
  const hel = { x: (a.x + b.x) * 0.4, y: max(0, min(a.y, b.y)), z: (a.z + b.z) / 2, bort: 0, hojd: 0.68, titt: 0, ...mal }, q = kameror.get(v) ?? { vad, fran: hel, nu: hel, sen: -1e3 };
  if (q.vad !== vad) Object.assign(q, { vad, fran: q.nu, sen: antal });
  const f = mjuk((antal - q.sen) / 48), ut = (n: keyof Lage) => mellan(q.fran[n], hel[n], f);
  q.nu = f < 1 ? { x: ut('x'), y: ut('y'), z: ut('z'), bort: ut('bort'), hojd: ut('hojd'), titt: ut('titt') } : hel;
  kameror.set(v, q);
  if (!v.klar) iBild(v, (q.nu = { ...q.nu }));
  return { ...q.nu, mer: sikten((a.z + b.z) / 2) };
}
/** Musiken hörs knappt när ingen har svarat. Den växer med varje sak och slår ut när visslingen kommer. */
function musik(v: Varld): number {
  const { doften: q } = v.egna as Rymd;
  if (v.klar || q.lage === 'fore') return 1;
  return { tyst: mellan(1, INST.rymd.doft.tystMusik, mjuk(q.t / 1.3)), ledsen: INST.rymd.doft.tystMusik, trost: 0.14, saker: 0.2 + q.antal * 0.05 + (q.hel >= 0 ? 0.08 : 0), doft: 0.6 }[q.lage];
}

const VARMSOL = new THREE.Color('#ffc98a'), VARMLUFT = new THREE.Color('#ffdcb8'), SOLEN = new THREE.Vector3(-21, 24, 12);
/** På månens mörka sida är himlen svagare, och när det doftar hemma blir ljuset varmt. Solen får aldrig bli mycket svagare, för då läggs skuggans penselstreck överallt. */
function ljuset(vy: Varldsvy, { sol, luft }: Bilden) {
  const { luft: [upp, , styrka], sol: [farg, sken] } = LANDSKAP.rymd, { varme } = dofter.get(vy)!, z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, morkt = mjuk((-404 - z) / 36);
  sol.intensity = sken * (1 - 0.08 * morkt) * (1 + 0.36 * varme);
  sol.color.set(farg).lerp(VARMSOL, varme * 0.6);
  luft.intensity = styrka * (1 - 0.42 * morkt) * (1 + 0.4 * varme);
  luft.color.set(upp).lerp(VARMLUFT, varme * 0.5);
  // Bergen vid horisonten får samma ljus.
  const horisont = horisonter.get(vy)!;
  horisont.varme.value = varme;
  horisont.morkt.value = morkt;
  // Så länge planeten, stenarna runt den eller bergen bakom stjärnans krater bara skymtar i diset går bergen bakom ner i samma mörker, annars syns de som svarta hål. När planeten är framme och under färden kommer de fram igen, men svagt, för längst bort finns det alltid något som bara skymtar.
  const planeten = mjuk((-98 - z) / 20) * mjuk((z + 190) / 24) * (1 - 0.5 * mjuk((vy.v.egna as Rymd).planet.kom)), kratern = mjuk((-229 - z) / 11) * (0.6 + 0.4 * mjuk((z + 318) / 14)) * mjuk((z + 404) / 16);
  horisont.skum.value = max(planeten, kratern);
  // Klippan efter stenregnet är platt ovanpå och syns inte alls i diset. Då börjar bergen ovanför den.
  const { y: ky, z: kz } = vy.kamera!.position, platan = (KLIPPAN.topp - ky) / max(1, kz - KLIPPAN.slut) + max(ky, 0) / 105 + 0.012;
  horisont.fot.value = max(0, platan) * mjuk((KLIPPAN.z + 100 - kz) / 12) * mjuk((kz - KLIPPAN.slut - 40) / 16);
  // Solen står lägre än på jorden, så att allt får långa, hårda skuggor.
  sol.position.copy(sol.target.position).add(SOLEN);
}
function rita(vy: Varldsvy, bild: Bilden, t: number, dt: number) {
  const m = manen(vy);
  ljuset(vy, bild);
  // Månen har inga moln, och bergen i `manberg.ts` står där de andra kapitlens papperskullar är.
  for (const n of [-1, -2]) vy.fjarran.children.at(n)!.visible = false;
  const flyt = flyter.get(vy) ?? [0, 0];
  flyter.set(vy, flyt);
  // Den som flyger med svansen i bandet av ljus sträcker ut benen, med rumpan före.
  bild.hundar.forEach((h, i) => {
    const l = m.r.v.hundar[i], hanger = l.ombord === 'stjarna';
    const skutt = m.r.planet.sprang[i], far = m.r.krafter.flyg[i as 0 | 1]?.typ;
    // Inför hoppet upp på planeten kryper den ihop.
    h.hallning = l.ombord === m.r.bro.d.id ? { luft: true, vy: 2.4 } : hanger ? { luft: true, vy: 0.4 } : far === 'komet' || far === 'fyr' ? { luft: true, vy: 1.6 } : skutt?.del === 'sats' ? { ligger: 0.62 * sin(klam(skutt.t / INST.rymd.planet.skutt.sats) * Math.PI * 0.62), fart: 0 } : {};
    // Den som simmar i luften eller hänger under stjärnan trampar med tassarna.
    if (hanger || m.r.simmar[i as 0 | 1]) for (const { m: ben, fram, sida } of h.f.ben) ben.rotation.x = sin(t * (hanger ? 6.5 : 15) + (sida * fram > 0 ? 0 : Math.PI) + i) * (hanger ? 0.5 : 0.85) - fram * 0.25;
    // Öronen och svansen flyter efter. De lyfter sakta i luften och sjunker först en stund efter landningen.
    const iLuften = hanger || !l.paMarken, n = (flyt[i] = mot(flyt[i], iLuften ? 1 : 0, dt, iLuften ? 3.4 : 1.7)), mycket = m.r.v.typer[i].storlek === 'liten' ? n : n * 0.6;
    for (const { m: ora, sida } of h.f.oron) (ora.rotation.z += sida * mycket * (0.6 + 0.2 * sin(t * 2.7 + i * 2 + sida))), (ora.rotation.x += mycket * 0.2 * sin(t * 2.1 + i + sida * 0.8));
    h.f.svans.rotation.y = mellan(h.f.svans.rotation.y, sin(t * 2.6 + i * 2) * 0.6, n * 0.7);
    h.f.svans.rotation.x += n * 0.24 * sin(t * 1.9 + i);
  });
  // Skallet syns som en ring i luften, så den vanliga vågen på marken behövs inte. Över en krater finns ingen mark för någon av dem.
  bild.hundar.forEach((h, i) => { if (i === m.r.echo || m.r.planet.pa[i] || vy.v.hundar[i].ombord) h.ring.g.visible = false; if (m.r.planet.sprang[i]) h.m.visible = false; });
  // Står hunden på något som rör sig följer ringen med lika jämnt.
  const golv = m.golv.lage(vy.andel), nu = m.golv.lage(1);
  bild.hundar.forEach((h, i) => { if (abs(golv[i] - nu[i]) < 0.2) h.m.position.y += golv[i] - nu[i]; });
  // Över en krater ligger ringen under hunden på kraterns botten.
  bild.hundar.forEach((h, i) => {
    const { x, z } = h.f.g.position, y = m.r.v.hundar[i].ombord || m.r.v.under(i as 0 | 1) !== null ? null : m.mark.botten(x, z);
    if (y !== null) h.m.position.y = y + 0.12;
    else if (m.r.v.hundar[i].y < -0.3) h.m.visible = false;
  });
  // Tiden i reglerna. Den står stilla i paus, och då ska inget nytt låta.
  const { v, stjarnan: q, antal } = m.r, tid = klam((antal - (steg.get(vy) ?? antal)) * INST.steg, 0, 0.1);
  if (!steg.has(vy)) bild.hundar.forEach((h, i) => (h.tass = (styrka) => manstass(v.typer[i].storlek === 'liten', styrka)));
  steg.set(vy, antal);
  if (q.lage === 'flyger' && tid) flykten(tid, q.phi, q.om);
  const { bilen: bil } = m.r;
  if (tid && ['ut', 'kor', 'stannar'].includes(bil.lage)) bilsurr(klam(bil.u / INST.rymd.bil.max), bil.luft || !!bil.bage);
  snark(tid, q.lage === 'ligger' && !q.vaken ? klam(1.4 - hypot(q.x - v.hundar[0].x, q.z - v.hundar[0].z) / 24) : 0);
  m.spar.rita(bild, dt, (i) => { const h = v.hundar[i]; return h.paMarken && !h.ombord && !m.r.planet.pa[i] && m.r.hopp.pa[i] < 0 && h.y < (h.z < KLIPPAN.z && h.z > KLIPPAN.slut ? KLIPPAN.topp : 0) + 0.07; }, (i) => v.typer[i].storlek === 'stor', (i) => hypot(v.hundar[i].vx, v.hundar[i].vz));
  for (const f of m.efter) f(bild, t, dt);
  // Över en spricka finns ingen mark att lägga ringen på, och då skulle den sväva i tomma luften.
  bild.hundar.forEach((h, i) => { if (v.hundar[i].lutar === undefined && v.under(i as 0 | 1) === null) h.m.visible = false; });
  m.stoft.steg(dt);
  m.lampa.klart(dt);
  m.gnistor.klart(dt);
}

/** Allt som händer hörs på månens sätt, och det tunga känns i bilden. */
const handelse: NonNullable<Kapitelvy['handelse']> = (vy, h, liten) => {
  const { hundar: [a, b] } = vy.varld!.v;
  if (h.typ === 'rymd:stiger') vy.stot(0.35);
  if (h.typ === 'rymd:landar') vy.stot(0.25);
  if (h.typ === 'rymd:stampar') vy.stot(0.55);
  if (h.typ === 'rymd:skalspricker') vy.stot(0.4);
  if (h.typ === 'rymd:rampduns') vy.stot(0.3);
  if (h.typ === 'rymd:bilduns') vy.stot(h.nr ? 0.14 : 0.36);
  if (h.typ === 'rymd:bilgrop' || h.typ === 'rymd:nedslag') vy.stot(0.3);
  if (h.typ === 'rymd:bilkrock' || h.typ === 'rymd:rampupp') vy.stot(0.5);
  if (h.typ === 'rymd:jatten' || h.typ === 'rymd:klyvs') vy.stot(1.2);
  if (h.typ === 'rymd:gong') vy.stot((h.nr ?? 0) > 2 ? 0.55 : 0.2);
  if (h.typ === 'rymd:platt' || h.typ === 'rymd:spricka') vy.stot(0.45);
  if (h.typ === 'rymd:jatteduns') vy.stot(0.8);
  return rymdljud(h, liten, (h.x - (a.x + b.x) / 2) / 12);
};

export const manvyn: Kapitelvy = {
  egenLuft: true, slutEfter: 8.4, bygg, block, kamera, rita, musik, handelse,
  // Stegen på månlandaren är av metall, och under tassarna yr det grått stoft.
  underlag: () => 'sten',
  sak: () => ({ form: muggen, vrid: 0.5 }),
  ylring: (v) => ['fore', 'doft'].includes((v.egna as Rymd).doften.lage),
};

