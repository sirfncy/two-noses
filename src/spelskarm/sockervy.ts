import * as THREE from 'three';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import type { Fabriken } from '../regler/fabriken';
import { HJUL, handtaget, stolpar, type Hammardata } from '../regler/sockret';
import { oron } from './chokladhund';
import { fjader, klam, mjuk, P, polkapinne, polkaror, Skara, synsVid, TON, virvel, type G, type P3 } from './fabriksform';
import { boll, brada, cyl, farga, hud, ihop, kantad, lada, pa, piller, ring, ror, slump, svarv } from './former';
import type { Hund } from './hund';
import { VEMFARG } from './ringar';
import { Repen } from './slang';
import { Handlingsknapp } from './symbol';
import type { Pensel, Varldsvy } from './varldsvy';

/** Sockerruset i bild: vikterna som krossar sockertopparna, faten, klibbet som droppar på bandet, bron av rån och det som syns på den som har ätit. */
const BLA = VEMFARG.skall, GUL = VEMFARG.klibb, V3 = THREE.Vector3, F = INST.fabrik.socker;
/** Bordets höjd, faten och hur högt klibbet droppar från. */
const BORD = 0.55, FATET = { liten: 0.4, stor: 0.56 } as const, PIP = 1.46;
/** Måtten på sockertoppen och vikten: radie och höjd. */
const TOPP = [{ r: 0.62, h: 0.95 }, { r: 1.02, h: 1.5 }] as const, VIKT = [1, 1.4] as const, VIKTH = 0.95;
const Q = new THREE.Quaternion(), Z = new THREE.Quaternion(), M = new THREE.Matrix4(), FRAM = new V3(0, 0, 1);
const STROSSEL = [TON.rod, TON.gradde, '#ffd257', TON.gron, '#57a8ee', '#ff8fb4', TON.lila];

// ---------- Formerna ----------
/** Vikten: tung lakrits med ett gult band och en ögla upptill. Står i origo. */
const viktform = () => ihop([
  svarv([[0, 0], [0.62, 0], [0.7, 0.05], [0.69, 0.12], [0.655, 0.27], [0.67, 0.275], [0.645, 0.4], [0.625, 0.405], [0.54, 0.66], [0.5, 0.72], [0.4, 0.75], [0.395, 0.755], [0, 0.76]], (x, y, z) => (y > 0.272 && y < 0.402 ? GUL : y > 0.752 || (y < 0.06 && Math.hypot(x, z) > 0.65) ? '#6d5a72' : TON.lakrits), 30),
  pa(cyl(0.1, 0.16, 0.08, '#6d5a72', 14), 0, 0.78, 0), pa(ring(0.15, 0.055, TON.gradde), 0, 0.86, 0),
]);
/** Axeln: en polkagris med det stora hjulet över vikten i origo och det lilla över handtaget, `l` meter bort längs x. */
const axelform = (r: number, l: number) => {
  const hjul = (x: number, R: number, b: number) => [pa(cyl(R, R, b, TON.lakrits, 20), x, 0, 0, [0, 0, P / 2]), ...[-1, 1].map((s) => pa(virvel(R * 1.36, 0.1, { rander: 4, vrid: 0.7, n: 6 }).rotateY((s * P) / 2), x + s * (b / 2 + 0.04), 0, 0))];
  return ihop([polkaror([[-r - 0.62, 0, 0], [l + 0.45, 0, 0]], 0.1, { rander: 2, varv: 0.55, sidor: 12 }), ...hjul(0, HJUL.stort, 0.24), ...hjul(l, HJUL.litet, 0.18)]);
};
/** Handtaget: en gul stång med en kula nertill, så att svansen inte glider av. Repet sitter i öglan upptill, i origo. */
const handtagsform = () => ihop([pa(cyl(0.095, 0.095, 0.62, (_x, y) => (Math.abs(y) < 0.09 ? TON.gradde : GUL), 12), 0, -0.42, 0), pa(boll(0.19, GUL, 14), 0, -0.76, 0), pa(boll(0.13, '#ffd277', 12), 0, -0.1, 0), pa(ring(0.09, 0.035, TON.gradde), 0, 0.03, 0)]);
/** Sockertoppen i sitt papper. Det är blått om den lilla äter den, och delat i båda färgerna om båda behövs. */
function toppform({ r, h }: (typeof TOPP)[number], stor: boolean): G {
  const N = 44, profil: [number, number][] = [[0, 0], [r * 0.96, 0], [r, h * 0.05], [r * 0.95, h * 0.2], [r * 0.8, h * 0.45], [r * 0.58, h * 0.7], [r * 0.38, h * 0.88], [r * 0.24, h * 0.965], [r * 0.1, h * 0.995], [0, h]];
  const papper = (f: number, ut: number, vag: number) => Array.from({ length: N }, (_, i): P3 => { const a = (i / N) * 2 * P, y = h * (f + vag * (i % 4 < 2 ? 1 : -1)), ro = r * (1.02 - 0.42 * (y / h) - 0.14 * (y / h) ** 2) + ut; return [Math.cos(a) * ro, y, Math.sin(a) * ro]; });
  return ihop([
    svarv(profil, (x, y, z) => (slump(Math.round(x * 9), Math.round(y * 9 + z * 9)) > 0.72 ? '#e6eefb' : '#ffffff'), 30),
    farga(hud([papper(0.02, 0.02, 0), papper(0.12, 0.045, 0), papper(0.3, 0.045, 0), papper(0.47, 0.05, 0.022), papper(0.47, 0.02, 0.022)], true, false), (x, y) => { const vem = stor && x > 0 ? 1 : 0; return y > h * 0.1 && y < h * 0.16 ? TON.gradde : vem ? (y > h * 0.4 ? '#ffd277' : GUL) : y > h * 0.4 ? '#7dbdf5' : BLA; }),
  ]);
}
/** Sprickorna i den stora toppen, från spetsen och neråt. Trianglarna ligger uppifrån och ner, så att de kan flyta ihop nerifrån. */
function sprickform({ r, h }: (typeof TOPP)[number]) {
  const ut = (a: number, y: number): P3 => { const f = y / h, ro = r * (f < 0.2 ? 0.98 - 0.15 * f : 0.95 - (f - 0.2) * 0.72 - Math.max(0, f - 0.7) * 0.55) + 0.02; return [Math.cos(a) * ro, y, Math.sin(a) * ro]; };
  const g = ihop(Array.from({ length: 7 }, (_, i) => {
    const a0 = (i / 7) * 2 * P + 0.3, langst = 0.12 + slump(i, 3) * 0.26, led = 6, vag = Array.from({ length: led }, (_q, k): P3 => ut(a0 + (k % 2 ? 0.2 : -0.16) * (0.5 + slump(i, k)), h * (0.97 - (0.97 - langst) * (k / (led - 1)))));
    const gren = vag[2 + (i % 2)], g1 = ut(a0 + 0.52, h * (0.44 - 0.1 * (i % 3)));
    return ihop([ror(vag, 0.034, BLA, 12, 5), ror([gren, ut(a0 + 0.34, (gren[1] + g1[1]) / 2 + 0.04), g1], 0.026, BLA, 5, 5)]);
  })), y = g.attributes.position;
  return g.setIndex(Array.from({ length: y.count / 3 }, (_, n) => n * 3).sort((p, q) => y.getY(q) - y.getY(p)).flatMap((n) => [n, n + 1, n + 2]));
}
/** Högen som blir kvar när den stora toppen har gått sönder. */
const hogform = () => ihop([
  svarv([[0, 0], [1.1, 0], [1.02, 0.1], [0.72, 0.3], [0.4, 0.46], [0, 0.53]], (x, _y, z) => (slump(Math.round(x * 8), Math.round(z * 8)) > 0.7 ? '#dfe9f8' : '#ffffff'), 24),
  ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, q = 0.95 * Math.sqrt((i + 0.5) / 13), s = 0.2 + slump(i, 7) * 0.14; return pa(lada(s, s, s, i % 5 ? '#ffffff' : i % 2 ? '#7dbdf5' : '#ffd277', 0.04), Math.cos(a) * q, 0.5 - q * 0.42, Math.sin(a) * q, [slump(i) * 1.2, i, slump(i, 2)]); }),
]);
/** En sockerbit med ett band i hundens färg. Mitten i origo. */
const bitform = (farg: string) => ihop([lada(0.4, 0.4, 0.4, (x, y, z) => (slump(Math.round(x * 14), Math.round(y * 14 + z * 30)) > 0.75 ? '#e6eefb' : '#ffffff'), 0.07), brada(0.43, 0.13, 0.43, farg)]);
/** Fatet på sin fot, i hundens färg. */
const fatform = (h: number, farg: string, ljus: string) => svarv([[0, 0], [0.3, 0], [0.32, 0.05], [0.16, 0.12], [0.1, h * 0.5], [0.14, h - 0.12], [0.44, h - 0.05], [0.56, h + 0.05], [0.55, h + 0.085], [0.4, h], [0, h - 0.02]], (x, y, z) => { const q = Math.hypot(x, z); return q > 0.5 ? TON.gradde : y > h - 0.06 && q < 0.42 ? ljus : farg; }, 28);
/** Ett halvt rån: två tunna skivor med rutor och rosa grädde emellan. Ovansidan är i höjd med golvet, och mitten i sidled i origo. */
function ranform(b: number, d: number): G {
  const nx = 4, nz = 4, bjalk = 0.085, T = 0.05;
  return ihop([
    kantad(pa(brada(b, 0.09, d, '#d69c55'), 0, -T - 0.045, 0)), kantad(pa(brada(b - 0.1, 0.09, d - 0.1, '#ff9fb8'), 0, -T - 0.13, 0), 0), kantad(pa(brada(b, 0.08, d, '#c98a45'), 0, -T - 0.21, 0)),
    ...Array.from({ length: nx + 1 }, (_, i) => kantad(pa(brada(bjalk, T, d, '#f2cd8f'), -b / 2 + bjalk / 2 + ((b - bjalk) * i) / nx, -T / 2, 0), 0)), ...Array.from({ length: nz + 1 }, (_, i) => kantad(pa(brada(b, T * 0.98, bjalk, '#ecc283'), 0, -T / 2, -d / 2 + bjalk / 2 + ((d - bjalk) * i) / nz), 0)),
  ]);
}
/** En liten stjärna med fyra spetsar, som ett blänk. Tittar åt +z. */
const blankform = () => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * P, r = i % 2 ? 0.26 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return farga(new THREE.ShapeGeometry(s), '#fffbe0'); };

/** Bordet, stolparna och lagren som axeln snurrar i. */
function bordet(q: Hammardata): G[] {
  const { x, z, r, h } = q;
  return [
    pa(svarv([[0, 0], [r * 0.9, 0], [r * 0.98, 0.06], [r * 0.98, 0.16], [r * 0.9, 0.2], [r * 0.9, 0.34], [r, 0.4], [r, BORD - 0.06], [r * 0.95, BORD], [0, BORD]], (a, y, c) => { const ro = Math.hypot(a, c); return y > BORD - 0.02 && ro < r * 0.95 ? (ro < r * 0.78 ? '#e9dfe6' : TON.gradde) : y > 0.38 || y < 0.18 ? TON.rosamork : TON.gradde; }, 34), x, 0, z),
    // Några korn som har hamnat på golvet.
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.05 + slump(i, r) * 0.7, d = r + 0.2 + slump(i, 4) * 0.45, s = 0.13 + slump(i, 8) * 0.09; return pa(lada(s, s, s, i % 2 ? '#ffffff' : '#eef3fc', 0.03), x + Math.cos(a) * d, s / 2, z + Math.sin(a) * d, [0, i, 0]); }),
    ...stolpar(q).flatMap(([sx, sz]) => [pa(polkapinne(h, 0.15, { andar: false }), sx, 0, sz), pa(svarv([[0, 0], [0.4, 0], [0.42, 0.08], [0.3, 0.2], [0.19, 0.24], [0, 0.24]], TON.mint, 20), sx, 0, sz), pa(ring(0.17, 0.09, TON.gradde), sx, h, sz, [0, P / 2, 0])]),
  ];
}
/**
 * Tunnan med klibb. Röret går ner över golvets kant och ut bredvid bandet, och under det till andra sidan. På var sida böjer sig ett rör in över bandet, med en pip längst ut.
 * De är låga, så att ingen hund skyms bakom dem.
 */
function klibbkranen({ x, z, r, h }: { x: number; z: number; r: number; h: number }, { x: mitt, b, till: [kant] }: { x: number; b: number; till: [number, number] }, dz: number): G[] {
  const ut = b / 2 + 0.66, T = PIP + 0.42, KLIBB = '#e6448a', { sida } = F.dropp;
  const rinn = [0.4, 1.25, 2.3, 4.4].map((a, i) => { const l = 0.45 + slump(i, 5) * 0.5; return pa(boll(0.13, KLIBB, 10), x + Math.cos(a) * r, h - 0.1 - l / 2, z + Math.sin(a) * r, [0, 0, 0], [1, l * 3.6, 0.8]); });
  const krage = (px: number, py: number, pz: number, rot: P3 = [0, 0, 0], R = 0.2) => pa(cyl(R, R, 0.13, TON.gradde, 14), px, py, pz, rot);
  return [
    pa(svarv([[0, 0], [r * 0.84, 0], [r * 0.95, h * 0.2], [r, h * 0.5], [r * 0.95, h * 0.8], [r * 0.86, h * 0.96], [r * 0.6, h], [0, h]], (_a, y) => (y > h * 0.9 ? KLIBB : Math.abs(y / h - 0.5) < 0.12 ? '#f3a9bb' : '#e58ba0'), 28), x, 0, z), ...[0.22, 0.78].map((f) => pa(ring(r * 0.965, 0.06, TON.gradde), x, h * f, z, [P / 2, 0, 0])), ...rinn,
    ror([[x, 0.34, z + r * 0.7], [x, 0.34, kant + 0.2], [x + 0.08, 0.02, kant + 0.42], [x + 0.5, -0.42, kant + 0.42], [mitt - ut - 0.8, -0.42, kant + 0.42], [mitt - ut - 0.1, -0.41, kant + 0.7], [mitt - ut, -0.4, kant + 1.4], [mitt - ut, -0.4, dz]], 0.14, KLIBB, 48, 10),
    ror([[mitt - ut, -0.72, dz], [mitt - ut + 0.12, -0.82, dz], [mitt, -0.83, dz], [mitt + ut - 0.12, -0.82, dz], [mitt + ut, -0.72, dz]], 0.12, KLIBB, 24, 8),
    krage(x, 0.34, z + r + 0.02, [P / 2, 0, 0], 0.23), krage((x + mitt - ut) / 2, -0.42, kant + 0.42, [0, 0, P / 2]), krage(mitt - ut, -0.4, (kant + dz) / 2 + 0.3, [P / 2, 0, 0]),
    ...[-1, 1].flatMap((s) => {
      const px = mitt + s * ut, nx = mitt + s * sida;
      return [
        ror([[px, -0.76, dz], [px, 0.5, dz], [px, T - 0.5, dz], [px - s * 0.14, T - 0.13, dz], [px - s * 0.5, T, dz], [nx + s * 0.42, T, dz], [nx + s * 0.1, T - 0.08, dz], [nx, PIP + 0.12, dz]], 0.12, KLIBB, 34, 10),
        krage(px, -0.4, dz, [0, 0, 0], 0.22), krage(px, 0.62, dz), pa(cyl(0.07, 0.07, 0.62, TON.gradde, 8), px - s * 0.34, -0.12, dz, [0, 0, P / 2]),
        pa(svarv([[0.15, 0], [0.22, 0.02], [0.22, 0.1], [0.16, 0.28], [0.15, 0.36]], (_a, y) => (y < 0.12 ? '#ffb7d3' : TON.gradde), 16), nx, PIP - 0.04, dz), pa(cyl(0.14, 0.14, 0.03, '#b92467', 12), nx, PIP, dz),
      ];
    }),
  ];
}

export function sockervy(vy: Varldsvy, f: Fabriken, { stort }: Pensel) {
  const S = f.sockret, { hammare, dropp, bro } = S.d, { b: band } = S.bandet, bit = (bro.fran - bro.till) / bro.antal, E = vy.v.med('skall'), K = vy.v.med('klibb'), typer = vy.v.typer, mittz = (hammare[0].z + bro.till) / 2;
  const farg = (vem: 'liten' | 'stor') => (typer.find((k) => k.storlek === vem)!.formaga === 'skall' ? { vem: 'skall', f: BLA, l: '#cfe7fb' } : { vem: 'klibb', f: GUL, l: '#ffe7ad' }) as { vem: 'skall' | 'klibb'; f: string; l: string };
  for (const q of hammare) {
    stort(q.z, ...bordet(q));
    for (const k of q.fat) stort(k.z, pa(fatform(FATET[k.vem], farg(k.vem).f, farg(k.vem).l), k.x, 0, k.z));
  }
  stort(dropp.z, ...klibbkranen(dropp.tunna, band, dropp.z));
  // Två snören av lakrits bär rånen, från kant till kant. De sitter i en gul och en blå knopp på varje sida.
  for (const s of [-1, 1]) {
    const x = bro.x + s * (bro.b / 2 - 0.42);
    stort((bro.fran + bro.till) / 2, ror([[x, -0.36, bro.fran + 0.3], [x, -0.42, (bro.fran + bro.till) / 2], [x, -0.36, bro.till - 0.3]], 0.075, TON.lakrits, 30, 8));
    for (const z of [bro.fran + 0.45, bro.till - 0.45]) stort(z, pa(cyl(0.16, 0.2, 0.55, TON.gradde, 14), bro.x + s * (bro.b / 2 + 0.3), 0.27, z), pa(boll(0.24, s < 0 ? BLA : GUL, 14), bro.x + s * (bro.b / 2 + 0.3), 0.66, z), ror([[bro.x + s * (bro.b / 2 + 0.3), 0.4, z], [bro.x + s * (bro.b / 2 + 0.05), 0.12, z + (z > -230 ? -0.4 : 0.4)], [x, -0.36, z + (z > -230 ? -0.75 : 0.75)]], 0.06, TON.lakrits, 8, 7));
  }

  // ---------- Det som rör sig ----------
  const L = Math.abs(hammare[0].rep - hammare[0].x), r0 = hammare[0].r;
  const axlar = new Skara(vy, axelform(r0, L), 2), vikter = new Skara(vy, viktform(), 2, { kant: 0.045 }), handtag = new Skara(vy, handtagsform(), 2, { kant: 0.035, skugga: false }), rep = new Repen(46, 0.05);
  vy.rot.add(rep.g);
  const toppar = TOPP.map((q, i) => new Skara(vy, toppform(q, !!i), 1)), hogen = new Skara(vy, hogform(), 1), skarvor = new Skara(vy, farga(new THREE.IcosahedronGeometry(1, 0), (x, y) => (x + y > 0.3 ? '#ffffff' : '#dbe7f8')), 34, { kant: 0.025, skugga: false });
  const sprickor = new THREE.Mesh(sprickform(TOPP[1]), new THREE.MeshBasicMaterial({ vertexColors: true })), hel = sprickor.geometry.index!.count;
  sprickor.position.set(hammare[1].x, BORD, hammare[1].z);
  sprickor.visible = false;
  vy.rot.add(sprickor);
  const bitar = { skall: new Skara(vy, bitform(BLA), 2, { kant: 0.03 }), klibb: new Skara(vy, bitform(GUL), 1, { kant: 0.03 }) };
  const droppar = new Skara(vy, boll(1, (_x, y) => (y > 0.45 ? '#ffb7d3' : '#ff5c9e'), 14), 5, { kant: 0.03 });
  const ranen = new Skara(vy, ranform(bro.b / 2 - 0.02, bit - 0.07), bro.antal * 2, { kant: 0.035 });
  const strossel = new Skara(vy, piller(0.05, 0.13, '#ffffff'), 90, { kant: 0.014, skugga: false, farger: true }), blank = new Skara(vy, blankform(), 6, { kant: 0, skugga: false, material: new THREE.MeshBasicMaterial({ vertexColors: true }) });

  const lage = S.hammare.map((q, i) => ({ q, i, y: BORD + TOPP[i].h, v: 0, hand: vy.ring(1.15, 'klibb', 'hall', q.d.rep, 0.05, handtaget(q.d)[1]) }));
  /** Vikten hänger i det stora hjulet och handtaget i det lilla, så handtaget går hälften så långt åt andra hållet. */
  const drag = (h: Hammardata, y: number) => (h.stor ? 2.35 : 2.3) - (y - BORD) * (HJUL.litet / HJUL.stort);
  for (const l of lage) vy.grepp.set(l.q.d.id, () => { const [x, z] = handtaget(l.q.d); return { p: [x, drag(l.q.d, l.y) - 0.42, z], r: 0.1, ut: 0.55 }; });
  const spranga = vy.ring(hammare[1].r + 0.45, 'skall', 'klick', hammare[1].x, 0.05, hammare[1].z), knapp = new Handlingsknapp('skall', 0.8, 34);
  // Den sitter framför bordet, så att både vikten och toppen syns.
  knapp.g.position.set(hammare[1].x, 0.95, hammare[1].z + hammare[1].r + 0.75);
  vy.rot.add(knapp.g);
  // Knappen över varje fat syns när det ligger en bit där.
  const faten = S.faten.map((q, n) => { const { vem } = farg(q.d.vem), k = new Handlingsknapp(vem, 0.62, 34); k.g.position.set(q.d.x, 1.75, q.d.z); vy.rot.add(k.g); return { q, n, vem, k, i: vem === 'skall' ? E : K }; });
  const A = new V3(), B = new V3();

  /** Vikten, axeln, repen och toppen i en av hammarna. */
  const rita = (l: (typeof lage)[number], dt: number) => {
    const { q, i } = l, { d } = q, topp = TOPP[i], s = VIKT[i], hogst = d.h - 0.62 - VIKTH * s, sida = Math.sign(d.rep - d.x), axel = d.z - HJUL.stort;
    // Den lilla toppen kläms ihop under vikten. Den stora håller emot och sjunker bara en aning.
    const vila = BORD + (q.hog ? 0.42 : q.faller && !d.stor ? 0.02 : q.topp * topp.h * 0.985), mal = vila + (hogst - vila) * q.lyft - (d.stor && !q.hog && q.slag < 0.3 ? 0.1 * Math.sin(q.slag * 30) * Math.exp(-q.slag * 12) : 0);
    if (l.y > mal + 0.01 && !q.faller) (l.v -= 60 * dt), (l.y = Math.max(mal, l.y + l.v * dt));
    else (l.y = mal), (l.v = 0);
    vikter.satt(d.x, l.y, d.z, [0, 0.2, 0], s);
    axlar.satt(d.x, d.h, axel, [(l.y / HJUL.stort) * -sida, sida < 0 ? P : 0, 0], [Math.abs(d.rep - d.x) / L, 1, 1]);
    const hy = drag(d, l.y), hz = axel - HJUL.litet;
    handtag.satt(d.rep, hy, hz);
    rep.lagg(A.set(d.x, d.h, d.z), B.set(d.x, l.y + 0.86 * s, d.z), 0);
    rep.lagg(A.set(d.rep, d.h, hz), B.set(d.rep, hy + 0.05, hz), 0);
    const hojd = Math.min(q.topp * topp.h, l.y - BORD + 0.015);
    if (!q.hog && q.topp > 0.02 && hojd > 0.03) {
      // En ny topp kommer upp genom bordet och lyfter vikten.
      const plattad = klam(hojd / topp.h, 0.05), kross = q.faller && !d.stor;
      toppar[i].satt(d.x, kross ? BORD : BORD - (1 - q.topp) * topp.h, d.z, [0, 0, 0], kross ? [1 + (1 - plattad) * 0.35, plattad, 1 + (1 - plattad) * 0.35] : 1);
    }
    if (q.hog) hogen.satt(d.x, BORD, d.z, [0, 0.4, 0], [1, fjader(klam(q.sonder * 3)), 1]);
    // Skärvorna far ut åt alla håll, studsar en gång och smälter bort.
    if (q.sonder < 1.1) for (let n = 0; n < (d.stor ? 22 : 12); n++) {
      const a = n * 2.4 + i, ut = 2.2 + slump(n, 3) * 3.4, upp = 2.6 + slump(n, 5) * 3.6, t = q.sonder, y0 = BORD + 0.3 + slump(n, 7) * topp.h * 0.6, ned = (upp + Math.sqrt(upp * upp + 40 * y0)) / 20, y = t < ned ? y0 + upp * t - 10 * t * t : Math.max(0.05, 1.6 * (t - ned) - 10 * (t - ned) ** 2), st = (d.stor ? 0.19 : 0.13) * (0.6 + slump(n, 9) * 0.8) * (1 - mjuk(t, 0.7, 1.1));
      if (st > 0.01) skarvor.satt(d.x + Math.cos(a) * (0.3 + ut * Math.min(t, ned + 0.2)), y, d.z + Math.sin(a) * (0.3 + ut * Math.min(t, ned + 0.2)), [t * 9 + n, n, t * 7], [st, st * 0.75, st]);
    }
  };

  vy.uppdatera.push((t, dt) => {
    const syns = synsVid(vy, mittz, 60, 44);
    for (const k of [axlar, vikter, handtag, ...toppar, hogen, skarvor, bitar.skall, bitar.klibb, droppar, ranen]) k.borja();
    rep.borja();
    const { klar: over, fart } = S.bandet, [liten, stor] = [E, K].map((i) => vy.v.hundar[i]), [forsta, andra] = S.hammare;
    if (syns) for (const l of lage) if (synsVid(vy, l.q.d.z, 40, 16)) rita(l, dt);
    // Handtagens ringar: den första när vännen behöver en bit, och den andra tills toppen är krossad.
    const behovs = [!over && forsta.fat[0].lage === 'tomt' && !S.rus[E] && !S.ater[E] && !S.overBandet(liten), !andra.hog && !S.klar];
    lage.forEach((l, i) => l.hand.rita(t, dt, { visa: behovs[i] && !vy.film, nara: vy.lockar(l.q.d.rep, handtaget(l.q.d)[1], 3, (k) => k.formaga === 'klibb'), haller: stor.fast === l.q.d.id }));
    // Knappen över den stora toppen gungar medan vikten är på väg, och när den spricker är det nu.
    const nu = andra.spricka > 0, snart = (nu || andra.lyft > 0.2) && !vy.film;
    knapp.rita(t, dt, snart, nu);
    spranga.rita(t, dt, { visa: snart, nara: nu, haller: false });
    sprickor.visible = nu;
    if (nu) sprickor.geometry.setDrawRange(0, Math.ceil((hel / 3) * Math.min(klam(andra.slag * 14), klam((andra.spricka / F.sprucken) * 1.5))) * 3);

    // ---------- Bitarna på faten ----------
    for (const { q, n, vem, k, i } of faten) {
      const h = S.hammare.find((p) => p.fat.includes(q))!.d, fy = FATET[q.d.vem] + 0.21, lust = vy.lockar(q.d.x, q.d.z, 3, (p) => p.formaga === vem) ? 1 : 0;
      // Det som ligger kvar på faten ritas inte när hundarna är långt därifrån.
      if (!synsVid(vy, q.d.z, 70, 40)) { k.rita(t, dt, false, false); continue; }
      if (q.lage === 'flyger') { const v = q.t, y0 = BORD + 0.5; bitar[vem].satt(h.x + (q.d.x - h.x) * v, y0 + (fy - y0) * v + 9 * v * (1 - v), h.z + (q.d.z - h.z) * v, [v * 11, v * 7, 0], 0.7 + 0.3 * v); }
      else if (q.lage === 'ligger') { const hopp = Math.max(0, 0.3 - q.t) * 0.6 * Math.abs(Math.sin(q.t * 21)) + lust * Math.abs(Math.sin(t * 4.5)) * 0.07; bitar[vem].satt(q.d.x, fy + hopp, q.d.z, [0, 0.5 + Math.sin(t * 1.7) * 0.25 * lust, 0]); }
      const hand = vy.v.handling(i);
      k.rita(t, dt, q.lage === 'ligger' && !vy.film && !S.klar, hand?.typ === 'egen' && hand.id === `socker${n}`);
    }

    // ---------- Klibbet som droppar ----------
    if (synsVid(vy, dropp.z, 46, 16)) {
      if (!over && fart < -1 && S.tills < 0.9) { const s = mjuk(1 - S.tills / 0.9); droppar.satt(band.x - S.sida * F.dropp.sida, PIP - 0.1 - s * 0.16, dropp.z, [0, 0, 0], [0.24 * s, 0.32 * s, 0.24 * s]); }
      for (const q of S.droppar) if (q.fall < 1) droppar.satt(q.flack.x, PIP - 0.28 - (PIP - 0.4) * q.fall ** 2, dropp.z, [0, 0, 0], [0.27, 0.36 + q.fall * 0.2, 0.27]);
    }

    // ---------- Rånen ----------
    const { fas, front } = S;
    if (synsVid(vy, (bro.fran + bro.till) / 2, 50, 28)) S.ran.forEach((q, n) => {
      const mal = bro.fran - (n + 0.5) * bit, halv = bro.b / 4;
      // Nya rån kommer glidande längs snörena från golvets kant.
      const in_ = q.ligger ? 1 - (1 - klam(q.t / 0.32)) ** 2 : 1, z = bro.fran + 1.4 + (mal - bro.fran - 1.4) * in_, darr = q.ligger && fas.nu === 'rasar' ? mjuk(front + 4.5, n * bit, (n + 2) * bit) : 0;
      for (const s of [-1, 1]) {
        if (q.ligger) { ranen.satt(bro.x + s * halv, -0.01 - darr * 0.05 * (1 + Math.sin(t * 31 + n * 2 + s)), z, [Math.sin(t * 27 + n + s) * 0.03 * darr, 0, s * (0.05 * darr + Math.sin(t * 37 + n * 3) * 0.02 * darr)]); continue; }
        // Den går av på mitten, svänger ner runt snöret och plumsar i chokladen.
        const a = Math.min(1.25, (q.t / 0.2) ** 2 * 0.9) + Math.max(0, q.t - 0.2) * (1.2 + slump(n, s) * 1.5), fall = Math.max(0, q.t - 0.13), arm = halv - 0.42, y = Math.max(-1.02 - Math.max(0, q.t - 0.55) * 0.5, -12 * fall * fall), kvar = 1 - mjuk(q.t, 0.6, 1.05);
        if (kvar > 0.02) ranen.satt(bro.x + s * (halv + arm - Math.cos(a) * arm + fall * 0.9), y - Math.sin(Math.min(a, 1.5)) * arm * (1 - klam(fall * 2)), mal - fall * (slump(n, 4) - 0.5) * 2, [fall * (slump(n, s + 3) - 0.5) * 5, 0, s * a], kvar);
      }
    });
    for (const k of [axlar, vikter, handtag, ...toppar, hogen, skarvor, bitar.skall, bitar.klibb, droppar, ranen]) k.klar();
    rep.klar();
  });

  // ---------- Den som har rus i benen ----------
  const spar: { p: THREE.Vector3; v: THREE.Vector3; t: number; f: number }[] = [], sist = [new V3(), new V3()], matt = [0, 0];
  let nasta = 0;
  /** Strösslet runt hunden är klockan: ett korn i taget försvinner. Bakom den ligger ett spår, och ögonen glittrar. */
  return (hundar: readonly Hund[], t: number, dt: number, kam: THREE.Camera) => {
    strossel.borja();
    blank.borja();
    hundar.forEach((hund, i) => {
      const h = vy.v.hundar[i], kvar = S.rus[i], ater = S.ater[i], liten = typer[i].storlek === 'liten', d = hund.f, R = liten ? 0.64 : 0.9, y = h.y + (liten ? 0.55 : 0.8);
      if (ater) hund.hallning = { ...hund.hallning, dricker: { kropp: 0.1, huvud: 0.34 + Math.abs(Math.sin(ater.t * 21)) * 0.2, tunga: 0 } };
      const borjar = kvar > 0 && matt[i] < 0.01;
      matt[i] += ((kvar > 0 ? 1 : 0) - matt[i]) * Math.min(1, dt * 9);
      if (kvar <= 0) return void ((matt[i] = 0), sist[i].set(h.x, y, h.z));
      const korn = (p: THREE.Vector3, ut: number, upp: number) => { spar[nasta++ % 70] = { p, v: new V3((Math.random() - 0.5) * ut, upp * (0.35 + Math.random() * 0.65), (Math.random() - 0.5) * ut), t: 0, f: nasta % STROSSEL.length }; };
      if (borjar) for (let n = 0; n < 24; n++) korn(new V3(h.x, y, h.z), 9, 5);
      const fart = Math.hypot(h.vx, h.vz) / INST.steg, gar = klam(Math.hypot(h.vx, h.vz) / 5);
      // Benen går dubbelt så fort, öronen ligger bakåt och tungan hänger ute.
      hund.hallning = { ...hund.hallning, ...(h.paMarken && gar > 0.2 ? { fart: 2 * gar } : {}), bar: true };
      oron(hund, matt[i] * gar, liten ? 0.2 : 0.35, -0.85, t, 0.16);
      const N = 11, antal = Math.ceil((kvar / S.hela[i]) * N);
      for (let n = 0; n < antal; n++) {
        const sista = n === antal - 1 ? klam(((kvar / S.hela[i]) * N - n) * 3) : 1, a = t * 5.2 + (n / N) * 2 * P, w = Math.sin(a * 2 + n) * 0.12;
        strossel.satt(h.x + Math.cos(a) * R, y + w + Math.sin(t * 3 + n * 1.7) * 0.12, h.z + Math.sin(a) * R, [P / 2 + w * 3, -a, n], matt[i] * sista * (liten ? 1.15 : 1.4), STROSSEL[n % STROSSEL.length]);
      }
      // Ett korn för varje bit väg, så att spåret är lika tätt hur fort bilden än går.
      A.set(h.x, y, h.z);
      const vag = A.distanceTo(sist[i]);
      if (fart > 0 && vag > 0.16 && vag < 3) {
        for (let s = 0; s < vag; s += 0.3) korn(new V3().lerpVectors(sist[i], A, s / vag).add(B.set((Math.random() - 0.5) * R, (Math.random() - 0.7) * 0.5, (Math.random() - 0.5) * 0.3)), 1.6, 2.4);
        sist[i].copy(A);
      }
      d.g.updateMatrixWorld(true);
      const [ex, , ez] = HUNDAR[i].figur.ogon.plats, s = (0.12 + 0.04 * Math.sin(t * 9)) * matt[i] * (liten ? 1 : 1.25);
      for (const sida of [-1, 1]) blank.matris(M.compose(A.set(sida * (ex + 0.03), 0.06, ez + 0.13).applyMatrix4(d.ogon.matrixWorld), Q.copy(kam.quaternion).multiply(Z.setFromAxisAngle(FRAM, t * 1.6 * sida)), B.setScalar(s)));
    });
    for (const q of spar) {
      if (!q || q.t > 0.75) continue;
      q.t += dt;
      q.v.y -= 7 * dt;
      q.p.addScaledVector(q.v, dt);
      strossel.satt(q.p.x, q.p.y, q.p.z, [q.t * 6 + q.f, q.f * 2, q.t * 4], 1.15 * (1 - mjuk(q.t, 0.35, 0.75)), STROSSEL[q.f]);
    }
    strossel.klar();
    blank.klar();
  };
}
