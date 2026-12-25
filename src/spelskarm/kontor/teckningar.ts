import * as THREE from 'three';
import { slump } from '../former';

/** Barnets teckningar av hela resan, ritade med vaxkritor. En enda bild med åtta rutor, så att alla delar på ett material. */
export const TECKNING = { tradgard: 0, aker: 1, skog: 2, hav: 3, fabrik: 4, fjall: 5, mane: 6, familj: 7 } as const;
export type Teckning = keyof typeof TECKNING;
const R = 512;
type C = CanvasRenderingContext2D;
type P2 = [number, number];

/** Ett kritstreck: flera tunna drag som darrar lite, med korn i. */
function krita(c: C, p: P2[], farg: string, bredd: number, fro = 1) {
  c.strokeStyle = farg;
  c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 4; k++) {
    c.globalAlpha = 0.5;
    c.lineWidth = bredd * (0.45 + 0.5 * slump(k, fro));
    c.beginPath();
    p.forEach(([x, y], i) => { const dx = (slump(i, fro + k * 3) - 0.5) * bredd * 0.7, dy = (slump(i, fro + k * 5 + 1) - 0.5) * bredd * 0.7; if (i) c.lineTo(x + dx, y + dy); else c.moveTo(x + dx, y + dy); });
    c.stroke();
  }
  c.globalAlpha = 1;
}
/** Fyller en form med täta kritdrag på snedden, som ett barn gör. Lite utanför linjen är bara bra. */
function fyll(c: C, form: Path2D, farg: string, [x0, y0, x1, y1]: [number, number, number, number], tat = 9, fro = 1) {
  c.save();
  c.clip(form);
  c.strokeStyle = farg;
  c.lineCap = 'round';
  for (let i = 0, d = x0 - (y1 - y0); d < x1; d += tat, i++) {
    c.globalAlpha = 0.55 + slump(i, fro) * 0.3;
    c.lineWidth = tat * (0.9 + slump(i, fro + 2) * 0.7);
    c.beginPath();
    c.moveTo(d + slump(i, fro + 4) * 6, y1 + 4);
    c.lineTo(d + (y1 - y0) + slump(i, fro + 5) * 6, y0 - 4);
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;
}
const cirkel = (x: number, y: number, r: number, n = 18): P2[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * 6.4) * r * (1 + 0.05 * Math.sin(i * 2)), y + Math.sin((i / n) * 6.4) * r]);
const oval = (x: number, y: number, a: number, b: number, v = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, v, 0, 7); return p; };
const mangh = (...p: P2[]) => { const q = new Path2D(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); return q; };

/** En av hundarna, från sidan: en stor och en liten, i sina riktiga färger och med var sitt halsband. */
function hund(c: C, x: number, y: number, s: number, stor: boolean, at = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s * at, s);
  const M = stor ? '#3a2d35' : '#6b4230', V = '#fff6e6', B = '#c9763d', H = stor ? '#f2a91e' : '#2f8fe0';
  for (const bx of [-30, -16, 14, 28]) krita(c, [[bx, 18], [bx, 46]], bx < 0 ? M : V, 11, bx);
  fyll(c, oval(0, 6, 44, 24), M, [-46, -20, 46, 32], 7, 2);
  fyll(c, oval(20, 12, 20, 16), V, [0, -6, 42, 30], 6, 3);
  krita(c, stor ? [[-42, 0], [-60, -22], [-52, -40]] : [[-40, 0], [-50, -14]], M, 9, 4);
  fyll(c, oval(46, -24, 25, 22), M, [18, -50, 74, 2], 7, 5);
  fyll(c, oval(60, -17, 15, 11), V, [44, -30, 78, -4], 5, 6);
  fyll(c, oval(34, -38, 9, 13, 0.4), B, [22, -54, 46, -22], 5, 7);
  krita(c, [[26, -6], [44, 2]], H, 9, 8);
  c.fillStyle = '#1b161c';
  c.beginPath(); c.arc(50, -28, 4, 0, 7); c.arc(74, -20, 5, 0, 7); c.fill();
  krita(c, [[72, -10], [66, -6], [60, -8]], '#1b161c', 3, 9);
  c.restore();
}
function sol(c: C, x: number, y: number, r: number, f = '#ffc21f') {
  fyll(c, oval(x, y, r, r), f, [x - r, y - r, x + r, y + r], 8, 11);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; krita(c, [[x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25], [x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75]], f, 9, i); }
}
const gras = (c: C, y: number, f: string) => { fyll(c, mangh([0, y], [R, y - 14], [R, R], [0, R]), f, [0, y - 14, R, R], 12, 21); for (let i = 0; i < 17; i++) krita(c, [[i * 31 + 8, y + 12], [i * 31 + 12, y - 22 - slump(i, 3) * 20]], f, 7, i); };
function blomma(c: C, x: number, y: number, r: number, f: string) {
  krita(c, [[x, y], [x + 4, y + r * 3.2]], '#3f9a3c', 8, x);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; fyll(c, oval(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.55, r * 0.55), f, [x - r * 2, y - r * 2, x + r * 2, y + r * 2], 6, i); }
  fyll(c, oval(x, y, r * 0.5, r * 0.5), '#ffc933', [x - r, y - r, x + r, y + r], 5, 3);
}
const MOTIV: Record<Teckning, (c: C) => void> = {
  tradgard(c) {
    sol(c, 420, 90, 40);
    gras(c, 350, '#6fbf4b');
    blomma(c, 90, 180, 40, '#6c9dff');
    blomma(c, 200, 230, 34, '#ffad2b');
    // Humlan.
    fyll(c, oval(330, 170, 46, 32), '#ffc933', [280, 130, 380, 206], 7, 2);
    for (const x of [312, 338, 362]) krita(c, [[x, 142], [x - 2, 198]], '#2b1c29', 10, x);
    krita(c, cirkel(318, 122, 20), '#8fc4ea', 6, 5);
    krita(c, cirkel(350, 118, 22), '#8fc4ea', 6, 6);
    hund(c, 330, 370, 1.15, true);
    hund(c, 170, 400, 0.85, false);
  },
  aker(c) {
    sol(c, 80, 80, 36);
    fyll(c, mangh([0, 330], [R, 310], [R, R], [0, R]), '#c08a4e', [0, 300, R, R], 12, 4);
    for (let i = 0; i < 6; i++) krita(c, [[20 + i * 90, 350], [i * 100 - 20, 500]], '#8a5a34', 8, i);
    fyll(c, mangh([170, 180], [330, 180], [345, 290], [150, 290]), '#e63f52', [140, 170, 350, 300], 8, 5);
    fyll(c, mangh([300, 90], [400, 90], [410, 190], [300, 190]), '#e63f52', [290, 80, 420, 200], 8, 6);
    fyll(c, mangh([316, 106], [386, 106], [390, 170], [316, 170]), '#a9d8ee', [310, 100, 396, 176], 8, 7);
    for (const [x, r] of [[200, 48], [370, 74]] as const) (fyll(c, oval(x, 330, r, r), '#3a3540', [x - r, 330 - r, x + r, 330 + r], 8, x), fyll(c, oval(x, 330, r * 0.45, r * 0.45), '#ffc933', [x - r, 330 - r, x + r, 330 + r], 6, x));
    hund(c, 340, 140, 0.72, true);
    hund(c, 110, 440, 0.8, false);
  },
  skog(c) {
    c.fillStyle = '#3b3566'; c.globalAlpha = 0.9; c.fillRect(0, 0, R, R); c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) krita(c, [[50 + i * 105, 20], [44 + i * 108, 400]], '#6d5a7a', 26, i);
    for (const [x, y, s, f] of [[110, 330, 1, '#5fe0d8'], [380, 300, 1.3, '#ff9fd0'], [250, 370, 0.8, '#ffe45c']] as const) {
      krita(c, [[x, y], [x, y + 70 * s]], '#fff0d0', 22 * s, x);
      fyll(c, mangh([x - 66 * s, y], [x - 40 * s, y - 50 * s], [x + 40 * s, y - 50 * s], [x + 66 * s, y]), f, [x - 70 * s, y - 60 * s, x + 70 * s, y + 6], 7, y);
    }
    for (let i = 0; i < 16; i++) { c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(slump(i, 1) * R, slump(i, 2) * 300, 4 + slump(i, 3) * 6, 0, 7); c.fill(); }
    hund(c, 300, 430, 1, true);
    hund(c, 150, 446, 0.78, false);
  },
  hav(c) {
    fyll(c, mangh([0, 60], [R, 40], [R, R], [0, R]), '#5cb8dc', [0, 30, R, R], 13, 2);
    for (let i = 0; i < 3; i++) krita(c, Array.from({ length: 14 }, (_, k): P2 => [k * 40, 54 + i * 8 + Math.sin(k * 1.6) * 12]), '#eefaff', 7, i);
    // Ubåten med en hund i varje kupol: gul med orange mage, lampa i nosen och periskop.
    for (const [x, y, r, f, h] of [[196, 164, 44, '#8a5a3c', 17], [322, 156, 58, '#3a2d35', 24]] as const) {
      fyll(c, oval(x, y, r, r), '#e3f6ff', [x - r, y - r, x + r, y + r], 7, x);
      krita(c, cirkel(x, y, r), '#fffaf0', 7, x);
      fyll(c, oval(x, y + 10, h * 1.15, h), f, [x - h * 1.2, y + 10 - h, x + h * 1.2, y + 10 + h], 5, x + 1);
      fyll(c, oval(x - h * 0.3, y + 17, h * 0.6, h * 0.46), '#fff6e6', [x - h, y, x + h, y + 34], 4, x + 2);
      for (const o of [-1, 1]) (krita(c, [[x + o * h * 0.9, y - 2], [x + o * h * 1.25, y + 12]], f, 9, x + o), (c.fillStyle = '#1b161c'), c.beginPath(), c.arc(x - h * 0.3 + o * h * 0.42, y + 5, 3.4, 0, 7), c.fill());
      c.beginPath(); c.arc(x - h * 0.34, y + 13, 4, 0, 7); c.fill();
    }
    const mage = new Path2D();
    mage.ellipse(262, 238, 146, 70, 0, 0.3, Math.PI - 0.3);
    fyll(c, oval(262, 238, 146, 70), '#ffc933', [114, 166, 410, 310], 8, 3);
    fyll(c, mage, '#e0701c', [114, 240, 410, 312], 8, 4);
    krita(c, [[148, 206], [244, 204]], '#e0701c', 9, 5);
    krita(c, [[258, 202], [386, 208]], '#e0701c', 9, 6);
    krita(c, [[392, 204], [398, 138], [368, 132]], '#e0701c', 13, 7);
    for (const x of [188, 262, 336]) (fyll(c, oval(x, 236, 19, 19), '#33405f', [x - 20, 216, x + 20, 256], 5, x), krita(c, cirkel(x, 236, 21), '#ffe9a8', 7, x));
    fyll(c, oval(108, 232, 17, 23), '#fff3b0', [90, 208, 126, 256], 5, 8);
    krita(c, [[404, 238], [438, 212], [438, 264], [404, 238]], '#e0701c', 10, 9);
    for (const [x, y, f] of [[90, 380, '#ff8f4d'], [420, 400, '#ff9fd0']] as const) (fyll(c, oval(x, y, 44, 24), f, [x - 46, y - 26, x + 46, y + 26], 6, x), fyll(c, mangh([x - 40, y], [x - 74, y - 24], [x - 74, y + 24]), f, [x - 76, y - 26, x - 36, y + 26], 6, y));
    for (let i = 0; i < 9; i++) krita(c, cirkel(440 + slump(i, 4) * 40, 300 - i * 28, 7 + slump(i, 5) * 9), '#eefaff', 4, i);
    hund(c, 200, 440, 0.8, false);
    hund(c, 330, 450, 0.95, true);
  },
  fabrik(c) {
    fyll(c, mangh([0, 0], [R, 0], [R, 330], [0, 330]), '#ffd9e6', [0, 0, R, 330], 15, 1);
    for (const x of [70, 420]) (krita(c, [[x, 330], [x, 170]], K_VIT, 20, x), krita(c, cirkel(x, 120, 52), '#ff6f9c', 16, x), krita(c, cirkel(x, 120, 28), '#ff6f9c', 14, x + 1), krita(c, cirkel(x, 120, 10), '#ff6f9c', 12, x + 2));
    fyll(c, mangh([0, 330], [R, 330], [R, 380], [0, 380]), '#8b93a3', [0, 330, R, 380], 9, 3);
    for (const [x, f] of [[120, '#e63f52'], [220, '#8fe0b0'], [330, '#ffe45c'], [430, '#7cc0ff']] as const) (fyll(c, oval(x, 306, 32, 26), f, [x - 34, 278, x + 34, 334], 6, x), krita(c, [[x - 30, 306], [x - 52, 290], [x - 50, 322], [x - 30, 306]], f, 8, x), krita(c, [[x + 30, 306], [x + 52, 290], [x + 50, 322], [x + 30, 306]], f, 8, x));
    hund(c, 250, 210, 0.9, true);
    hund(c, 250, 450, 0.85, false);
  },
  fjall(c) {
    c.fillStyle = '#23305c'; c.globalAlpha = 0.92; c.fillRect(0, 0, R, R); c.globalAlpha = 1;
    for (const [y, f] of [[70, '#6df0b0'], [110, '#5fd8e8'], [150, '#c78cf2']] as const) krita(c, Array.from({ length: 14 }, (_, k): P2 => [k * 40, y + Math.sin(k * 0.9 + y) * 34]), f, 26, y);
    fyll(c, mangh([20, 380], [170, 190], [300, 380]), '#dfeaf6', [10, 180, 310, 390], 10, 2);
    fyll(c, mangh([220, 390], [390, 170], [520, 390]), '#f6fbff', [210, 160, 520, 400], 10, 3);
    fyll(c, mangh([0, 370], [R, 380], [R, R], [0, R]), '#f6fbff', [0, 360, R, R], 13, 4);
    krita(c, [[190, 420], [260, 446], [330, 424]], '#d9a066', 9, 3);
    hund(c, 130, 430, 0.8, false);
    hund(c, 390, 420, 1, true, -1);
  },
  mane(c) {
    c.fillStyle = '#1d1a3c'; c.globalAlpha = 0.94; c.fillRect(0, 0, R, R); c.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(slump(i, 1) * R, slump(i, 2) * 330, 3 + slump(i, 3) * 5, 0, 7); c.fill(); }
    fyll(c, oval(256, 560, 330, 190), '#d9dbe8', [0, 360, R, R], 12, 2);
    for (const [x, y, r] of [[110, 440, 30], [400, 460, 36], [280, 480, 22]] as const) krita(c, cirkel(x, y, r), '#a9abc4', 8, x);
    fyll(c, mangh([350, 330], [350, 190], [390, 120], [430, 190], [430, 330]), '#f4f4fa', [340, 110, 440, 340], 8, 3);
    fyll(c, mangh([354, 190], [390, 116], [428, 190]), '#e63f52', [350, 110, 432, 192], 7, 4);
    fyll(c, mangh([350, 280], [310, 350], [350, 340]), '#e63f52', [306, 276, 352, 352], 7, 5);
    fyll(c, mangh([430, 280], [470, 350], [430, 340]), '#e63f52', [428, 276, 474, 352], 7, 6);
    krita(c, cirkel(390, 230, 20), '#ffc933', 9, 7);
    fyll(c, oval(90, 100, 46, 46), '#5cb8dc', [40, 50, 140, 150], 8, 8);
    hund(c, 230, 330, 0.95, true);
    hund(c, 120, 290, 0.75, false);
  },
  familj(c) {
    gras(c, 400, '#8fd06a');
    const person = (x: number, h: number, f: string, har: string, b: number) => {
      const y = 420 - h;
      krita(c, [[x - b * 0.4, 420], [x - b * 0.3, 420 - h * 0.4]], '#4a5b8c', b * 0.42, x);
      krita(c, [[x + b * 0.4, 420], [x + b * 0.3, 420 - h * 0.4]], '#4a5b8c', b * 0.42, x + 1);
      fyll(c, mangh([x - b * 0.6, y + h * 0.3], [x + b * 0.6, y + h * 0.3], [x + b * 0.75, y + h * 0.68], [x - b * 0.75, y + h * 0.68]), f, [x - b, y + h * 0.28, x + b, y + h * 0.7], 7, x);
      krita(c, [[x - b * 0.6, y + h * 0.36], [x - b * 1.15, y + h * 0.62]], f, b * 0.3, x + 2);
      krita(c, [[x + b * 0.6, y + h * 0.36], [x + b * 1.15, y + h * 0.62]], f, b * 0.3, x + 3);
      fyll(c, oval(x, y + h * 0.16, h * 0.13, h * 0.14), '#f6c9a0', [x - h * 0.2, y, x + h * 0.2, y + h * 0.32], 6, x + 4);
      krita(c, Array.from({ length: 9 }, (_, i): P2 => { const a = P_ + (i / 8) * P_; return [x + Math.cos(a) * h * 0.14, y + h * 0.13 + Math.sin(a) * h * 0.13]; }), har, h * 0.07, x + 5);
      c.fillStyle = '#1b161c'; c.beginPath(); c.arc(x - h * 0.05, y + h * 0.15, 4, 0, 7); c.arc(x + h * 0.05, y + h * 0.15, 4, 0, 7); c.fill();
      krita(c, [[x - h * 0.06, y + h * 0.2], [x, y + h * 0.235], [x + h * 0.06, y + h * 0.2]], '#c2434f', 5, x + 6);
    };
    person(110, 300, '#2f6fb0', '#6b4230', 44);
    person(410, 270, '#ff8a3c', '#8a5a34', 40);
    person(262, 180, '#ffe45c', '#c9925a', 30);
    // Ett hjärta över barnet.
    fyll(c, new Path2D('M262 130 C230 90 190 120 215 155 C230 175 250 190 262 205 C274 190 294 175 309 155 C334 120 294 90 262 130Z'), '#e63f52', [190, 90, 330, 210], 6, 9);
    hund(c, 190, 440, 0.7, false);
    hund(c, 340, 440, 0.85, true, -1);
  },
};
const P_ = Math.PI, K_VIT = '#fffaf0';

let karta: THREE.Texture | null = null;
/** Alla teckningarna i en enda bild, fyra i bredd och två rader. Ritas en gång. */
export function teckningsbild() {
  if (karta) return karta;
  // I testerna finns inget att rita på.
  if (typeof document === 'undefined') return (karta = new THREE.Texture());
  const duk = document.createElement('canvas');
  duk.width = R * 4;
  duk.height = R * 2;
  const c = duk.getContext('2d')!;
  for (const [namn, nr] of Object.entries(TECKNING)) {
    c.save();
    c.translate((nr % 4) * R, Math.floor(nr / 4) * R);
    c.beginPath(); c.rect(0, 0, R, R); c.clip();
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, R, R);
    c.beginPath(); c.rect(22, 22, R - 44, R - 44); c.clip();
    MOTIV[namn as Teckning](c);
    c.restore();
  }
  // Papprets korn, så att kritan ser torr ut.
  const bild = c.getImageData(0, 0, duk.width, duk.height), d = bild.data;
  for (let i = 0; i < d.length; i += 4) { const k = (((i * 2654435761) >>> 0) % 97) / 97; if (k > 0.8) (d[i] += (255 - d[i]) * 0.35), (d[i + 1] += (250 - d[i + 1]) * 0.35), (d[i + 2] += (240 - d[i + 2]) * 0.35); }
  c.putImageData(bild, 0, 0);
  karta = new THREE.CanvasTexture(duk);
  karta.colorSpace = THREE.SRGBColorSpace;
  karta.anisotropy = 8;
  return karta;
}
let papper: THREE.MeshToonMaterial | null = null;
export const teckningsmaterial = () => (papper ??= new THREE.MeshToonMaterial({ map: teckningsbild(), side: THREE.DoubleSide }));
/** Ett ark med en av teckningarna, b brett, upprätt mot kameran och med överkanten i origo. Nederkanten krullar sig lite. */
export function teckning(vilken: Teckning, b: number, krull = 0.12): THREE.BufferGeometry {
  const nr = TECKNING[vilken], g = new THREE.PlaneGeometry(b, b, 1, 6).translate(0, -b / 2, 0), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, ((nr % 4) + uv.getX(i)) / 4, 1 - (Math.floor(nr / 4) + 1 - uv.getY(i)) / 2);
    p.setZ(i, (p.getY(i) / b) ** 2 * b * krull);
  }
  g.computeVertexNormals();
  return g;
}
/** Den stora tavlan av kartong: en traktor från sidan, med det lilla framhjulet till vänster och det stora bakhjulet till höger. Hjulen sitter där hålen kommer. */
export function ritaTavla(b: number, h: number, hal: readonly { x: number; y: number; r: number }[]): THREE.CanvasTexture {
  const duk = document.createElement('canvas'), S = 1216, s = S / b;
  duk.width = S;
  duk.height = Math.round(h * s);
  const c = duk.getContext('2d')!, X = (x: number) => (x + b / 2) * s, Y = (y: number) => (h - y) * s, p = (...q: P2[]) => mangh(...q.map(([x, y]): P2 => [X(x), Y(y)])), ram = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [X(x0), Y(y1), X(x1), Y(y0)];
  c.fillStyle = '#d8a873';
  c.fillRect(0, 0, S, duk.height);
  // Kartongens veck och små prickar.
  for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? '#cf9c65' : '#e2b684'; c.fillRect(slump(i, 1) * S, slump(i, 2) * duk.height, 20 + slump(i, 3) * 50, 3); }
  fyll(c, p([-3.7, 0.12], [3.7, 0.12], [3.7, 0.62], [-3.7, 0.5]), '#6fbf4b', ram(-3.7, 0.1, 3.7, 0.64), 16, 3);
  for (let i = 0; i < 26; i++) krita(c, [[X(-3.6 + i * 0.285), Y(0.4)], [X(-3.54 + i * 0.285), Y(0.72 + slump(i, 4) * 0.22)]], '#4d9f3c', 11, i);
  fyll(c, oval(X(-3.05), Y(3.3), 0.42 * s, 0.42 * s), '#ffc21f', ram(-3.5, 2.85, -2.6, 3.75), 12, 11);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; krita(c, [[X(-3.05 + Math.cos(a) * 0.52), Y(3.3 + Math.sin(a) * 0.52)], [X(-3.05 + Math.cos(a) * 0.7), Y(3.3 + Math.sin(a) * 0.7)]], '#ffc21f', 13, i); }
  // Huven, hytten, taket och avgasröret med rökmoln.
  const R0 = '#e63f52';
  fyll(c, p([-2.85, 1.35], [-2.75, 2.35], [0.35, 2.5], [0.5, 1.25]), R0, ram(-2.9, 1.2, 0.6, 2.6), 13, 5);
  fyll(c, p([0.2, 1.2], [0.3, 2.45], [3.3, 2.5], [3.35, 1.6]), R0, ram(0.1, 1.1, 3.4, 2.6), 13, 6);
  fyll(c, p([0.55, 2.4], [0.8, 3.45], [2.9, 3.45], [3.05, 2.4]), '#a9d8ee', ram(0.5, 2.3, 3.1, 3.5), 13, 7);
  krita(c, [[X(0.55), Y(2.4)], [X(0.8), Y(3.45)]], '#3a3540', 15, 8);
  krita(c, [[X(3.05), Y(2.4)], [X(2.9), Y(3.45)]], '#3a3540', 15, 9);
  krita(c, [[X(0.45), Y(3.52)], [X(3.2), Y(3.52)]], R0, 34, 10);
  krita(c, [[X(-1.35), Y(2.4)], [X(-1.35), Y(3.1)]], '#3a3540', 24, 12);
  for (const [x, y, r] of [[-1.2, 3.45, 0.2], [-0.8, 3.65, 0.16], [-0.45, 3.5, 0.12]] as const) krita(c, cirkel(X(x), Y(y), r * s), '#fffaf0', 11, x * 10);
  krita(c, [[X(-2.8), Y(1.9)], [X(-2.2), Y(1.9)]], '#ffe07a', 26, 13);
  for (const x of [-0.9, -0.55, -0.2]) krita(c, [[X(x), Y(1.65)], [X(x), Y(2.2)]], '#a82a40', 11, x * 7);
  // Hundarna sitter i hytten, så klart.
  hund(c, X(1.75), Y(2.72), 1.05, true);
  // Hjulen, där hålen kommer.
  for (const q of hal) {
    fyll(c, oval(X(q.x), Y(q.y), q.r * s, q.r * s), '#3a3540', ram(q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r), 13, 14);
    krita(c, cirkel(X(q.x), Y(q.y), (q.r + 0.03) * s, 30), '#2a232d', 15, 15);
    fyll(c, oval(X(q.x), Y(q.y), q.r * 0.5 * s, q.r * 0.5 * s), '#ffc933', ram(q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r), 12, 16);
    krita(c, cirkel(X(q.x), Y(q.y), q.r * 0.52 * s, 20), '#c98a1a', 8, 17);
  }
  const t = new THREE.CanvasTexture(duk);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Skrivarens största ark, `b` gånger `d` meter med nosen överst: barnets teckning av ett pappersflygplan med hundarna i. I hörnen visar streckade linjer var det ska vikas. */
export function ritaArket(b: number, d: number): THREE.CanvasTexture {
  const duk = document.createElement('canvas'), W = 768, s = W / b, H = Math.round(d * s), M = '#35507a', B = '#4f86c6';
  duk.width = W;
  duk.height = H;
  const c = duk.getContext('2d')!;
  c.fillStyle = '#fffaf0';
  c.fillRect(0, 0, W, H);
  // Breda bleka ränder, som på gammalt skrivarpapper, och hål längs kanterna.
  for (let i = 0; i < d / 0.8; i += 2) { c.fillStyle = '#e4f1f3'; c.fillRect(0, i * 0.8 * s, W, 0.8 * s); }
  for (const x of [0.2, b - 0.2]) for (let y = 0.2; y < d; y += 0.4) { c.fillStyle = '#9db3c9'; c.beginPath(); c.arc(x * s, y * s, 0.075 * s, 0, 7); c.fill(); }
  c.setLineDash([9, 8]);
  c.strokeStyle = '#c3d3de';
  c.lineWidth = 3;
  for (const x of [0.42, b - 0.42]) { c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, H); c.stroke(); }
  // Hjälplinjerna: var hörnen viks, och vingarna.
  c.setLineDash([26, 17]);
  c.strokeStyle = '#a9bfd6';
  c.lineWidth = 8;
  for (const q of [-1, 1]) { c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2 + (q * W) / 2, W / 2); c.stroke(); }
  c.setLineDash([]);
  // Solen, molnen och slingan som planet har flugit.
  sol(c, 0.21 * W, 0.86 * H, 40);
  for (const [x, y, r] of [[0.75, 0.5, 30], [0.81, 0.485, 38], [0.87, 0.505, 28], [0.62, 0.89, 26], [0.68, 0.875, 34], [0.74, 0.895, 24]] as const) fyll(c, oval(x * W, y * H, r, r * 0.8), '#bfe0ee', [x * W - r, y * H - r, x * W + r, y * H + r], 8, r);
  for (let i = 0; i < 12; i++) { const a = i / 12, x = (0.1 + 0.2 * a) * W, y = (0.8 - 0.13 * a + 0.03 * Math.sin(a * 9)) * H; krita(c, [[x, y], [x + 11, y - 8]], '#ff9fb8', 9, i); }
  // Planet, snett från sidan med nosen uppåt höger: den bortre vingen, kölen och den närmaste vingen.
  const X = (x: number) => (0.5 + x) * W, Y = (y: number) => (0.655 + y) * H, p = (...q: P2[]) => mangh(...q.map(([x, y]): P2 => [X(x), Y(y)])), linje = (...q: P2[]) => krita(c, q.map(([x, y]): P2 => [X(x), Y(y)]), M, 9, q.length * 3);
  fyll(c, p([-0.27, -0.045], [0.34, -0.1], [-0.13, 0.03]), '#dcebf7', [X(-0.3), Y(-0.12), X(0.36), Y(0.06)], 9, 3);
  hund(c, X(-0.075), Y(-0.045), 1.28, true);
  hund(c, X(0.105), Y(-0.062), 0.86, false);
  fyll(c, p([-0.13, 0.03], [0.34, -0.1], [-0.1, 0.125]), B, [X(-0.15), Y(-0.12), X(0.36), Y(0.14)], 9, 5);
  fyll(c, p([-0.32, 0.075], [-0.13, 0.03], [0.34, -0.1], [-0.08, 0.075]), '#f4fbff', [X(-0.34), Y(-0.12), X(0.36), Y(0.1)], 9, 7);
  linje([-0.27, -0.045], [0.34, -0.1], [-0.1, 0.125], [-0.13, 0.03]);
  linje([-0.32, 0.075], [-0.13, 0.03], [0.34, -0.1], [-0.08, 0.075], [-0.32, 0.075]);
  linje([-0.27, -0.045], [-0.13, 0.03]);
  const t = new THREE.CanvasTexture(duk);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
